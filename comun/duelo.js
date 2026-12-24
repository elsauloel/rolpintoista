/* comun/duelo.js — Ataque paso a paso en vivo entre atacante y defensor (etapas 1 a 5: contacto, defensa, Parry, Bloqueo, crítico, daño y efectos del golpe; 1 contra 1).
   Diseño: docs/ataque-paso-a-paso.md. Idea del dueño, 2026-09-26.

   Un duelo es un documento de Firestore (campanas/<partida>/duelos/<id>) que los dos lados ven y escriben en vivo:
     {estado: 'esperando'|'empate'|'resuelto'|'cancelado', fase: 'contacto'|'bloqueo'|'critico'|'dano'|'efectos'|'fin',
      atacante:{ref,tipo,nombre,uid,tokenId}, defensor:{…}, ataque:{tipo,armaId,armaNombre,tipoDado},
      defensa: {modo:'evasion'|'parry', itemId, itemNombre, costo}|null,      ← la elige el defensor A CIEGAS (antes de ver el PdG)
      pdg, eva (la tirada de defensa: Evasión o Parry), fuerza (Fuerza del golpe), bloqueo: {total,formula,rolls,mod}|null,
      critDatos:{frecuente,potente,resistencia}|null (lo anota cada lado al tirar: el atacante su Crítico frecuente/potente, el defensor su Resistencia a crítico al Tipo),
      crit:{rango,diferencia,nivel,dados,critico,d20,mejor,mult}|null,
      dano:{crudo,formula,rolls,mod,reclamado,aplicado,mult,golpe,ignoraDef,mitad,defensa,recibido,absorbido,hpAntes,hpDespues,manual}|null,
      efectos:[{nombre,caras,exitos,dado,detalle,stacks,requiereDano,res:{dado,exito,extra}|null,omitido,motivo,aplicar:''|'pedido'|'pedido-gm'|'pedido-mapa'|'pedido-lados'|'en-curso',aplicado,nota}]|null,
      contacto:{gana,dif,desempate,moneda}|null, bloq:{…}|null, empate:{par:'contacto'|'bloqueo', moneda?}|null,
      resultado: 'pego'|'fallo'|'bloqueado'|'mitad'|null, contra: id del contraataque|null, contraDe, creado, creadoPor}
   Pasos: 1 declaración → 2 contacto (PdG contra Evasión o Parry) → si el Parry gana, 3 Bloqueo (Fuerza del golpe contra Bloqueo):
     · Evasión: gana el atacante → «pegó»; gana el defensor → «falló».
     · Parry: gana el atacante → el Parry falló y «pegó»; gana el defensor → Bloqueo: si el defensor lo gana, «bloqueado» (se anula el golpe y puede
       contraatacar); si lo pierde, «mitad» (pasa la mitad del daño, redondeada para arriba, y el objeto con el que bloqueó pierde 1 de durabilidad).
   CRÍTICO (etapa 3, `comun/critico.js`): si el golpe pega, se compara PdG − la tirada de defensa (Evasión o Parry) con el rango del crítico (Tipo del arma − Crítico
   frecuente, + la Resistencia a crítico del defensor, 2026-11-04): nivel N; se tiran N d20 y el mejor da el multiplicador (×2 / ×3 / ×4, con Crítico potente).
   El crítico ignora la Defensa.
   DAÑO (etapa 4): si el golpe pega (o pasa la mitad), el atacante tira el daño de su arma (sin los efectos del golpe: son la etapa 5). Crítico: daño × multiplicador, derecho a
   la vida (sin restar la Defensa). Sin crítico: daño − Defensa. «Pasa la mitad»: (daño − Defensa) ÷ 2, redondeado para arriba. El HP lo baja el mapa del GM
   (`escuchar({aplicar})`: reutiliza «Recibe daño» del mapa, con Invulnerable y Escudo mágico) y el resultado queda en el duelo.
   EFECTOS DEL GOLPE (etapa 5, dueño 2026-09-26): los efectos del arma (Lisiado 25 %, Envenenar…) se tiran UNO POR UNO como momentos propios (dado a la vista y «¡FUNCIONÓ!» /
   «No funcionó»); si funcionan, un botón «Aplicar» los pone sobre el defensor (lo ejecuta el mapa del GM). Los que necesitan daño (Envenenar, Veneno severo, Sangrado, Drena
   vida, Lisiado) no entran si el golpe no hizo daño; Demora, Aturdir, Derribar, Prende fuego y Rompe armadura entran aunque no pase el daño.
   EMPATE (regla del dueño): si empatan y solo UNA de las dos tiradas lleva un «+» fijo, gana la que NO lo lleva; si las dos (o ninguna), par o impar.
   TODOS los conectados ven el cuadro (se abre solo); se puede minimizar («⚔ Ver duelo»). Cada uno solo ve los botones que le tocan.

   Cada lado tira con SU propio código (ficha o gm-tools). La página define window.DUELO_HOOKS = {
     soy(lado), atacar(duelo), opcionesDefensa(duelo) → [{modo, itemId, etiqueta, costo, motivoNo}], defender(duelo, modo, itemId),
     fuerza(duelo), bloquear(duelo), armaContra(duelo) → {armaId, armaNombre, tipoDado} }
   y `registrarTirada` dispara 'tirada-registrada' (detail: {origen, r}), de donde el duelo recoge cada resultado.
   En el MAPA no hay hooks: `escuchar({relay})` recibe la función que le manda un mensaje (`duelo-opciones`, `duelo-tirar`, `duelo-contra`) al iframe
   de la ficha (o de las Acciones del creep) del dueño; el iframe lo ejecuta y escribe el resultado él mismo en Firestore.
   Elegir el objetivo: dentro del mapa (iframe) con un clic en el token (`duelo-elegir-objetivo`); en una página suelta, de una lista.
   El GM (o el dueño) puede tirar «a mano» por quien no responde.
   Depende de sesion.js (fbDb, fbUsuario, fbMiembro, fbRutaCampana) y de las globals esc, num, fmt, toast, formulaParaValor de cada herramienta. */
const Duelo = (() => {
  /* 🔒 El daño nace «reclamado» por LIBRE (2026-11-05, segunda tanda de pruebas): una pantalla vieja del mapa del GM, abierta en otro mapa y sin
     recargar, solo reclama un daño con `reclamado` vacío —con LIBRE lo saltea— y lo dejaba «el token ya no está en el mapa». Las de ahora lo
     toman igual, y además solo la que ve a los dos (`veLados`). */
  const LIBRE = 'libre';
  const tomado = dano => !!(dano && dano.reclamado && dano.reclamado !== LIBRE);
  const MAPA_PRINCIPAL = '_principal';
  const VIGENCIA_MS = 30 * 60 * 1000;      // un duelo sin resolver deja de avisar a los 30 minutos
  const AUTOABRIR_MS = 60 * 1000;          // el cuadro se abre solo si el duelo es de hace menos de un minuto
  // 🏁 (2026-11-18, dueño: «que una vez que un duelo esté terminado, a los 10 segundos se cierre solo… siempre que se pueda reabrir desde la Mesa»):
  // la tira de un duelo terminado se va a los 10 s, y el cuadro terminado se cierra solo a los 10 s (AUTOCIERRE_MS) salvo que lo toquen.
  // ⏸ (2026-11-28, dueño, la B: «que los duelos no se cierren solos, para poder usar enyetar»): 20 s en vez de 10, y si esta pantalla tiene algo para usar
  // sobre ese duelo (lo que ofrece la fila «⚡ Entre tiradas»: Enyetar, el Golpe de suerte, la Moneda / WC…), no se cierra solo hasta que lo use o lo deje pasar.
  // 🗕 (2026-12-04, dueño: «en el momento que el duelo está completamente resuelto y solo queda apretar Listo, que se minimice automáticamente, que el
  // cartelito de abajo diga duelo resuelto, cliquear para ver el detalle, y la cruz para cerrarlo; con un countdown… si no lo cierran, se cierra solo»;
  // 30 s, para todos los duelos; el que espera porque se puede usar algo, P383, sigue abierto): el cuadro terminado se repliega solo a la tira de abajo
  // (`MIN_TRAS_MS` después, para ver el resultado), que cuenta los 30 s. Abrirlo desde la tira lo deja abierto (se cierra a mano).
  // (2026-12-04, dueño: «que no se minimice de inmediato, sino que tarde 5 o 10 segundos… una animación suave, lenta, que muestre que el menú no se
  // cerró, sino que se minimizó… en el caso de que alguien caiga al aplicar el daño, ahí sí se minimiza de manera inmediata»): 8 s, o 0,4 s si el golpe lo
  // dejó en 0 (`cayoEnDano`); baja despacio a la tira (`bajarALaTira`) y la cuenta de 30 s arranca recién ahí.
  const RESUELTO_VISIBLE_MS = 42 * 1000;
  const AUTOCIERRE_MS = 30 * 1000;
  const MIN_TRAS_MS = 8000;
  const MIN_CAIDA_MS = 400;
  const BAJAR_MS = 1500, BAJAR_RAPIDO_MS = 650;
  let autoCierre = null;   // {id, hasta, quieto, espera, timer, tic} — la cuenta del cuadro terminado que está a la vista (espera = el motivo para no cerrarse)
  const usoFila = new Set();   // duelos en los que esta pantalla ya usó algo de la fila: después de eso se cierra solo como cualquiera
  // ⏳ (2026-11-28, P383 ✅, dueño: «ponele un tope de 90 segundos»): el que espera porque puede usar algo, a los 90 s desde que el duelo terminó (o desde que
  // se volvió a resolver) se cierra solo igual, también minimizado. La cuenta se ve en el cartel de espera.
  const ESPERA_TOPE_MS = 90 * 1000;
  const NOMBRE_ATAQUE = {normal: 'Ataque', oportunidad: 'Ataque de oportunidad', contra: 'Contraataque'};
  const CAMPOS_ESCRIBIBLES = ['estado', 'fase', 'defensa', 'pdg', 'eva', 'fuerza', 'bloqueo', 'contacto', 'bloq', 'resultado', 'empate', 'critDatos', 'crit', 'dano', 'efectos', 'rerollUsado', 'resumido'];

  let actual = null;         // {id, dato, baja, min} — el duelo abierto (o minimizado) en el cuadro
  let revelado = {};         // id:clave → true: ya se animó en esta pestaña
  let manual = {};           // clave → valor tipeado a mano
  const otroValorAbierto = new Set();   // ✍ «Otro valor» del «💔 Aplicar el daño» abierto, por duelo (2026-11-06)
  const manualAbierto = new Set();   // ✍ «Elegir manualmente» abierto en un paso ('duelo:campo', 2026-10-15)
  let descartados = new Set();
  let autoAbiertos = new Set();
  let chips = new Map();
  let listaCargada = false;
  let listaDuelos = [];
  let todosDuelos = [];   // 🙈 (2026-11-22, P263) también los que esta pantalla no tiene que ver: los lleva por detrás (la pantalla del GM)
  const ocultosInfo = new Map();   // id de un duelo oculto → {desde, ficha} para marcar sus líneas de la Mesa
  let escuchando = null;
  let cfgEscuchar = {};
  let esperaTiro = null;     // {id, campo, re, defensa}
  const tirosPedidos = new Map(), tirosSalidos = new Map();   // 🖱 'duelo:campo' → cuándo se pidió / cuándo salió la tirada (contra el doble toque, 2026-12-13)
  let pendienteSuelto = null;
  let opciones = {};         // id → opciones de defensa del defensor (las pide al iframe o a los hooks)
  let opcionesPedidas = new Set();
  let aplicando = new Set();
  // Un golpe BLOQUEADO (anulado) que esta pantalla vio resolverse (no los que ya estaban al entrar): cfgEscuchar.bloqueado(d), solo el GM
  // (2026-10-06, el Empujón de los escudos). La primera tanda del listener se marca sin avisar.
  const bloqueadoAvisado = new Set(), desarmadoAvisado = new Set();
  // Un ataque con «termina el turno» (Degollar, 2026-10-10) que esta pantalla vio resolverse: cfgEscuchar.terminaTurno(d), solo el GM.
  const terminaAvisado = new Set();
  let terminaPrimera = true;
  // 🏹 Una flecha especial que erró (2026-10-09): cfgEscuchar.flechaErrada(d), en la pantalla de quien disparó (no los que ya estaban al entrar).
  const flechaAvisada = new Set();
  const remachaAvisada = new Set();
  const disparoAvisado = new Set();
  let disparoPrimera = true;
  const contactoAvisado = new Set();   // 🔄 contactoGanado (2026-11-07)
  let contactoPrimera = true;
  const intercambioAvisado = new Set();   // 🔀 intercambioListo (Intercambio arcano, 2026-11-18)
  let intercambioPrimera = true;
  const pdgEspAvisado = new Set();   // 🔮 el Orbe del custodio (2026-10-18)
  let pdgEspPrimera = true;
  const resistidaAvisada = new Set();   // 🔮 el Contrahechizo (2026-10-18)
  let resistidaPrimera = true;
  let flechaPrimera = true;
  // 🪵 Un dodge roll de Tronco de huída en un golpe directo (2026-10-10): cfgEscuchar.dodgeLibre(d), en la pantalla de quien esquivó.
  const dodgeLibreAvisado = new Set();
  let dodgeLibrePrimera = true;
  const evasionAvisada = new Set();   // 👣🦎 el Paso atrás / Escurridizo: cfgEscuchar.evasionGanada(d), una vez por duelo
  let evasionPrimera = true;
  let bloqueadoPrimera = true, desarmadoPrimera = true;
  let grupoAvisado = new Set();   // ids de sub-duelos de área ya avisados a cfgEscuchar.grupoResuelto (no avisar dos veces)
  const grupoCanceladoAvisado = new Set();   // …y a cfgEscuchar.grupoCancelado (2026-10-25)
  let dodgeActivos = new Set();   // ids de duelos con fase 'dodge' ya avisados a cfgEscuchar.dodgeEmpieza (para saber cuándo avisar dodgeTermina)
  const retener = on => { window.DUELO_RETENER = !!on; if(on) setTimeout(() => { window.DUELO_RETENER = false; }, 20000); };   // la Mesa no publica la tirada mientras está prendido   // duelos cuyo daño está aplicando esta pestaña (GM)

  const hooks = () => (typeof window !== 'undefined' && window.DUELO_HOOKS) || null;
  const yo = () => (typeof fbUsuario !== 'undefined' && fbUsuario ? fbUsuario.uid : '');
  const soyGM = () => !!(typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm);
  const enIframe = () => window.parent !== window;
  const disponible = () => !!(typeof fbDb !== 'undefined' && fbDb && typeof fbUsuario !== 'undefined' && fbUsuario && typeof fbMiembro !== 'undefined' && fbMiembro);
  const col = () => fbDb.collection(fbRutaCampana('duelos'));
  const _esc = s => (typeof esc === 'function' ? esc(s) : String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])));
  const _fmt = n => (typeof fmt === 'function' ? fmt(n) : String(n));
  const _toast = m => { if(typeof toast === 'function') toast(m); };
  const _num = v => (typeof num === 'function' ? num(v) : Number(v) || 0);
  const abierto = d => d.estado === 'esperando' || d.estado === 'empate';

  /* ---------- estilos ---------- */
  function inyectarCss(){
    if(document.getElementById('duelo-css')) return;
    const s = document.createElement('style');
    s.id = 'duelo-css';
    s.textContent = `
#duelo-fondo,#duelo-fondo-sale{position:fixed;inset:0;z-index:99000;background:rgba(6,8,14,.78);display:flex;align-items:center;justify-content:center;padding:12px;font-family:inherit}
#duelo-fondo-sale{pointer-events:none}
/* El pulso va ENCIMA del cuadro (2026-11-05, dueño: «primero un pequeño pulso en el token… después se despliega el menú; y cuando se repliega, vuelve a aparecer ese pulso»). */
.duelo-pulso{position:fixed;z-index:99990;width:0;height:0;pointer-events:none}
.duelo-pulso::before,.duelo-pulso::after{content:'';position:absolute;left:-34px;top:-34px;width:68px;height:68px;border-radius:50%;border:3px solid #e3a85a;box-shadow:0 0 18px rgba(227,168,90,.8);animation:duelo-pulso 1s ease-out both}
.duelo-pulso::after{animation-delay:.25s;border-color:#fff3d6}
@keyframes duelo-pulso{0%{transform:scale(.35);opacity:1}100%{transform:scale(1.6);opacity:0}}
#duelo-fondo.min{display:none}
.duelo-caja{background:#151a26;color:#e9ecf4;border:1px solid #39435c;border-radius:16px;width:min(880px,100%);max-height:96vh;overflow:auto;box-shadow:0 18px 60px rgba(0,0,0,.6)}
.duelo-interpuesto{margin:0 0 12px;padding:10px 14px;border-radius:10px;background:rgba(227,168,90,.14);border:1px solid #e3a85a;color:#ffe2b0;font-weight:700;text-align:center}
.duelo-por-ojo{background:rgba(216,82,75,.16);border:1px dashed #D8524B;color:#ffd0c8}
.duelo-solo-vos{background:rgba(126,87,194,.18);border:1px dashed #9b7fe0;color:#e6dcff}
.duelo-solo-cuenta{margin-top:5px;font-weight:700;color:#ffd25a}.duelo-solo-cuenta[hidden]{display:none}
.duelo-cab{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #2b3347;font-weight:800;font-size:18px;letter-spacing:.03em}
.duelo-cab .bt{display:flex;gap:6px}
.duelo-cab button{background:#232b40;border:0;color:#c7cee2;font-size:16px;cursor:pointer;border-radius:8px;padding:4px 10px}
.duelo-cab button:hover{background:#2d3854}
.duelo-cuerpo{padding:16px 18px;display:flex;flex-direction:column;gap:16px}
.duelo-vs{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:stretch}
.duelo-lado{background:#1d2335;border:1px solid #2f3852;border-radius:12px;padding:12px 14px;min-width:0}
.duelo-lado.atq{border-color:#a5485a}.duelo-lado.def{border-color:#4a78b8}
.duelo-lado .rol{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#9aa4bd}
.duelo-lado .nom{font-size:22px;font-weight:800;margin-top:2px;overflow-wrap:anywhere}
.duelo-lado .sub{font-size:13px;color:#aab3ca;margin-top:2px}
.duelo-vs .vs{align-self:center;font-weight:800;color:#c9a24a;font-size:26px}
.duelo-paso{background:#1a2030;border:1px solid #2b3347;border-radius:12px;padding:12px 14px}
.duelo-paso h4{margin:0 0 10px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#9aa4bd;font-weight:600}
.duelo-paso h4 .n{display:inline-block;background:#2b3347;color:#e9ecf4;border-radius:50%;width:20px;height:20px;line-height:20px;text-align:center;margin-right:6px;font-size:11px}
.duelo-tiros{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.duelo-tiro{background:#12172a;border:1px dashed #39435c;border-radius:12px;padding:12px;text-align:center;min-height:150px;display:flex;flex-direction:column;justify-content:center;gap:8px}
.duelo-tiro .que{font-size:12px;color:#9aa4bd;text-transform:uppercase;letter-spacing:.06em}
.duelo-tiro .espera{color:#8b95b0;font-style:italic;font-size:14px}
.duelo-tiro .listo{color:#7fd08c;font-weight:800;font-size:17px}
.duelo-tiro .num{font-size:64px;font-weight:900;line-height:1}
.duelo-tiro .det{font-size:12px;color:#aab3ca}
.duelo-tiro .duelo-espalda{align-self:center;font-size:13px;font-weight:700;color:#ffd9a0;background:rgba(180,90,30,.28);border:1px solid #c9772e;border-radius:8px;padding:3px 10px}
.duelo-tiro .duelo-sigilo{align-self:center;font-size:18px;font-weight:800;color:#ff9a94;background:rgba(200,40,40,.24);border:1px solid #e5484d;border-radius:8px;padding:5px 14px;line-height:1.25}
.duelo-tiro .duelo-sigilo small{display:block;font-size:13px;font-weight:700;color:#ffc9c5}
.duelo-tiro button,.duelo-pie button,.duelo-man button{background:#2d6cdf;color:#fff;border:0;border-radius:10px;padding:11px 14px;font-size:15px;font-weight:700;cursor:pointer}
.duelo-tiro button:disabled{opacity:.45;cursor:default}
.duelo-tiro button.sec,.duelo-pie button.sec{background:#2b3347;color:#d5dbec}
.duelo-opc{display:flex;flex-direction:column;gap:6px}
.duelo-opc small{display:block;font-weight:500;font-size:11px;opacity:.85}
.duelo-mod-temp{display:inline-block;color:#ff7b72;background:#2a0f14;border:1px solid #ff6b61;border-radius:6px;padding:0 5px;margin-left:2px;font-weight:800;line-height:1.3}
.duelo-opc small.duelo-info{font-size:13px;font-weight:700;opacity:1;color:#dfe8ff;margin-top:2px}
.duelo-opc button.no-puede{background:#2a2f3d;border:1px dashed #6b7590;color:#9aa3b8;cursor:not-allowed;opacity:1}
.duelo-opc button.no-puede .no-puede-txt{display:block;font-size:13px;font-weight:800;color:#ffb4a8;margin-bottom:2px;letter-spacing:.02em}
.duelo-opc button.no-puede small{opacity:.9}
.duelo-man{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap}
.duelo-manual{margin-top:8px;font-size:12px;color:#9aa3b8}
.duelo-texto{position:fixed;left:14px;top:90px;width:min(270px,22vw);max-height:70vh;overflow:auto;background:rgba(21,26,38,.97);border:1px solid #39435c;border-left:3px solid #c98545;border-radius:10px;padding:10px 12px;color:#e9ecf4;font-size:13px;line-height:1.45;box-shadow:0 8px 24px rgba(0,0,0,.5);z-index:2}
.duelo-texto b.t{display:block;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#c98545;margin-bottom:6px}
#duelo-fondo.min .duelo-texto{display:none}
/* 📜 En el duelo, el texto va adentro del menú, arriba de los pasos, y queda fijo al bajar (N38, dueño, 2026-12-24). Brilla fuerte 3 s y queda el borde. */
.duelo-que{position:sticky;top:0;z-index:4;padding:14px 18px 0;background:#151a26}
.duelo-que-caja{border:2px solid #e3a85a;border-radius:12px;background:#2a2627;padding:10px 14px;font-size:15.5px;line-height:1.45;box-shadow:0 0 8px rgba(227,168,90,.25)}
.duelo-que b.t{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#e3a85a;margin-bottom:4px}
.duelo-que-txt{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.duelo-que.abierto .duelo-que-txt{display:block;max-height:34vh;overflow:auto}
.duelo-que-mas{display:block;margin:4px 0 0 auto;background:none;border:0;color:#e3a85a;font:inherit;font-size:13px;font-weight:700;cursor:pointer;padding:0}
.duelo-que-mas[hidden]{display:none}
.duelo-que-caja.brilla{animation:duelo-que-brillo 3s ease-in-out both}
@keyframes duelo-que-brillo{0%,33%,66%{box-shadow:0 0 6px rgba(227,168,90,.35)}16%,50%,83%{box-shadow:0 0 28px 3px rgba(255,205,120,.95)}100%{box-shadow:0 0 8px rgba(227,168,90,.25)}}
@media (prefers-reduced-motion: reduce){.duelo-que-caja.brilla{animation:none}}
.duelo-texto details.tec{margin-top:8px;font-size:12px;color:#9aa3b8}
.duelo-texto details.tec summary{cursor:pointer;color:#c98545}
.duelo-manual .tg{display:inline-flex;gap:5px;align-items:center;cursor:pointer;float:right}
.duelo-manual .tg input{width:auto}
.duelo-mcaja{clear:both;margin-top:6px;padding:8px;border:1px dashed #39435c;border-radius:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center}
.duelo-mcaja input[type=text],.duelo-mcaja input[type=number],.duelo-mcaja select{background:#0e1220;color:#fff;border:1px solid #39435c;border-radius:6px;padding:7px;text-align:center}
.duelo-mcaja input[type=text]{width:150px}
.duelo-mcaja .mdef{width:100%;display:flex;gap:10px;flex-wrap:wrap;justify-content:center;color:#cfd6e6}
.duelo-mcaja .mdef label{display:inline-flex;gap:4px;align-items:center}
.duelo-mcaja .mdef input{width:auto}
.duelo-mcaja button{background:#2d6cdf;color:#fff;border:0;border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer}
.duelo-mcaja .det{width:100%;text-align:center}
.duelo-man input,.duelo-man select{background:#0e1220;color:#fff;border:1px solid #39435c;border-radius:6px;padding:7px;text-align:center}
.duelo-man input{width:70px}
.duelo-mini{margin-top:10px;text-align:center;font-size:14px;font-weight:700;color:#cfd6ea}
.duelo-mini.g{color:#8fe3a9}.duelo-mini.r{color:#f1a1ad}
.duelo-veredicto{border-radius:14px;padding:18px;text-align:center;font-weight:900;letter-spacing:.04em}
.duelo-veredicto .grande{font-size:48px;line-height:1.1}
.duelo-veredicto .chico{font-size:14px;font-weight:500;letter-spacing:0;margin-top:6px;opacity:.92}
.duelo-veredicto.pego{background:linear-gradient(180deg,#1f5a34,#173f27);border:2px solid #4fce7c;color:#c9f5d6}
.duelo-veredicto.fallo{background:linear-gradient(180deg,#5a2530,#3d181f);border:2px solid #d95a6e;color:#fbd0d7}
.duelo-veredicto.bloqueado{background:linear-gradient(180deg,#1f3f5a,#172c3d);border:2px solid #5aa7e8;color:#cfe6fb}
.duelo-veredicto.mitad{background:linear-gradient(180deg,#5a4a1f,#3d3317);border:2px solid #d9b45a;color:#f8ecc6}
.duelo-veredicto.duelo-yeta .grande{font-size:22px;line-height:1.25}
.duelo-veredicto.duelo-yeta{background:linear-gradient(180deg,#3a1d57,#1f0f33);border:2px solid #a96bff;color:#eadbff;animation:duelo-yeta-late 2.4s ease-in-out infinite}
@keyframes duelo-yeta-late{0%,100%{box-shadow:0 0 0 rgba(169,107,255,0)}50%{box-shadow:0 0 18px rgba(169,107,255,.55)}}
@media (prefers-reduced-motion: reduce){.duelo-veredicto.duelo-yeta{animation:none}}
/* 😈 La maldición adentro del cuadro (A3) y el aviso de lo que pasó con la pausa */
.duelo-yeta-sub{margin:14px 0 2px;padding:12px;border-radius:12px;background:rgba(10,6,22,.55);border:1px solid #7d52c4;text-align:left;font-weight:500;letter-spacing:0}
.duelo-yeta-sub h5{margin:0 0 8px;font-size:14px;color:#e2cfff;font-weight:800}
.duelo-yeta-sub .duelo-tiros{margin:0}
.duelo-yeta-aviso{margin:12px 0;padding:9px 12px;border-radius:10px;background:rgba(169,107,255,.12);border:1px solid #8a5fd0;color:#e6d7ff;font-size:13.5px;font-weight:600}
.duelo-yeta-aviso.tiempo{background:rgba(255,190,60,.12);border-color:#d9a43a;color:#ffe6ad}
/* ⚡ La fila de botones entre tiradas (A2): el espacio se divide en un botón por opción */
.duelo-fila{margin:12px 0;padding:10px 10px 8px;border-radius:12px;background:#101a2e;border:1px solid #3a5a8c}
.duelo-fila-tit{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#9fc0ef;margin:0 2px 8px}
.duelo-fila-tit span{font-weight:500;letter-spacing:0;text-transform:none;color:#8a9bbb}
.duelo-fila-bts{display:flex;gap:8px;flex-wrap:wrap}
.duelo-fila-bts button{flex:1 1 0;min-width:140px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:9px 8px;border-radius:10px;background:#1b2b48;border:1px solid #4f78b8;color:#e6eefc;font-size:14px;cursor:pointer}
.duelo-fila-bts button:hover:not([disabled]){background:#24395f;border-color:#79a6ee}
.duelo-fila-bts button small{font-size:11.5px;font-weight:500;opacity:.85;text-align:center}
.duelo-fila-bts button[disabled]{opacity:.5;cursor:default}
.duelo-fila.ajena{border-style:dashed;padding:6px}
.duelo-fila-abrir{width:100%;background:transparent;border:0;color:#9fc0ef;font-size:13px;font-weight:700;cursor:pointer;padding:4px}
.duelo-fila-abrir small{font-weight:500;opacity:.8}
.duelo-fila-cerrar{background:transparent;border:1px solid #3a5a8c;color:#9fc0ef;border-radius:6px;padding:0 6px;cursor:pointer;font-size:12px}
.duelo-veredicto.empate{background:linear-gradient(180deg,#5a4a1f,#3d3317);border:2px solid #d9b45a;color:#f8ecc6}
.duelo-ef{background:#12172a;border:1px solid #2f3852;border-radius:10px;padding:10px 12px;margin-bottom:8px}
.duelo-ef-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:16px}
.duelo-ef-prob{font-size:12px;color:#ffd25a;border:1px solid #ffd25a;border-radius:99px;padding:1px 10px}
.duelo-ef button{margin-top:8px;background:#2d6cdf;color:#fff;border:0;border-radius:10px;padding:10px 14px;font-size:15px;font-weight:700;cursor:pointer}
.duelo-ef button:disabled{opacity:.5}
.duelo-ef-res{margin-top:8px;padding:10px 12px;border-radius:10px;font-weight:900;font-size:22px}
.duelo-ef-res span{font-size:13px;font-weight:500}
.duelo-ef-res.ok{background:rgba(79,206,124,.16);color:#8fe3a9;border:1px solid #4fce7c}
.duelo-ef-res.no{background:rgba(154,134,126,.14);color:#9aa4bd;border:1px solid #39435c;text-decoration:none}
.duelo-ef-res.nuevo{animation:duelo-golpe .55s cubic-bezier(.2,1.6,.4,1) both}
.duelo-ef-tablero table{width:100%;border-collapse:collapse;font-size:14px}
.duelo-ef-tablero th{text-align:left;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#8d97ad;padding:2px 6px 6px}
.duelo-ef-tablero td{padding:7px 6px;border-top:1px solid #2f3852;vertical-align:middle}
.duelo-ef-tablero .hint{color:#ffd25a;font-size:12px}
.duelo-ef-tablero .ok{color:#8fe3a9;font-weight:800}
.duelo-ef-tablero .no{color:#9aa4bd;font-weight:700}
.duelo-dado{display:inline-block;min-width:28px;text-align:center;font-size:18px;padding:2px 6px;border-radius:8px;background:#1d2a4a;border:1px solid #5aa7e8;color:#fff}
.duelo-dado.nuevo{animation:duelo-golpe .55s cubic-bezier(.2,1.6,.4,1) both}
.duelo-dado.ok{font-size:26px;min-width:40px;padding:4px 8px;background:radial-gradient(circle at 50% 35%,#7a5a12,#3d2c08);border:2px solid #ffd25a;color:#fff6d8;box-shadow:0 0 14px rgba(255,190,60,.75);animation:duelo-brillo 1.4s ease-in-out infinite}
.duelo-dado.ok.nuevo{animation:duelo-golpe .55s cubic-bezier(.2,1.6,.4,1) both,duelo-brillo 1.4s ease-in-out .55s infinite}
.duelo-funciono{font-size:15px;letter-spacing:.03em;text-shadow:0 0 10px rgba(79,206,124,.7)}
.duelo-funciono.nuevo{display:inline-block;animation:duelo-golpe .55s cubic-bezier(.2,1.6,.4,1) .15s both}
@keyframes duelo-brillo{0%,100%{box-shadow:0 0 8px rgba(255,190,60,.55)}50%{box-shadow:0 0 22px rgba(255,190,60,1),0 0 4px #fff inset}}
.duelo-cuenta{margin:10px auto 0;max-width:420px;border-radius:12px;padding:10px 12px;background:rgba(0,0,0,.28);border:1px solid #39435c;text-align:left}
.duelo-cuenta-tit{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#9fb6e8;margin-bottom:6px}
.duelo-cuenta-fila{display:grid;grid-template-columns:18px 1fr auto;gap:8px;align-items:baseline;padding:3px 0;font-size:14px;color:#e6ebf7}
.duelo-cuenta-fila .s{font-weight:900;text-align:center;color:#8e98b4}
.duelo-cuenta-fila .v{font-weight:900;font-size:16px;font-variant-numeric:tabular-nums}
.duelo-cuenta-fila small{display:block;font-size:11px;color:#8e98b4;font-weight:600}
.duelo-cuenta-fila.resta .s,.duelo-cuenta-fila.resta .v{color:#ff8a8a}
.duelo-cuenta-fila.suma .s,.duelo-cuenta-fila.suma .v{color:#8fe3a9}
.duelo-cuenta-fila.sub{border-top:1px dashed #39435c;color:#cfd6ea}
.duelo-cuenta-fila.nota .t{font-size:12px;color:#ffd25a;font-weight:700}
.duelo-cuenta-fila.final{border-top:2px solid #cfd6ea;margin-top:2px;padding-top:6px}
.duelo-cuenta-fila.final .t{font-weight:900;text-transform:uppercase;letter-spacing:.04em}
.duelo-cuenta-fila.final .v{font-size:22px;color:#ff5a5a}
.duelo-danobox{margin-top:10px;text-align:center;border-radius:12px;padding:14px;background:rgba(0,0,0,.25);border:1px solid #39435c}
.duelo-danobox.crit{border-color:#ff5a5a;background:radial-gradient(circle at 50% 30%,rgba(120,20,20,.55),rgba(40,8,8,.6))}
.duelo-danonum{font-size:96px;font-weight:900;line-height:1;animation:duelo-num .6s ease-out both}
.duelo-danonum.rojo{color:#ff4d4d;text-shadow:0 0 24px rgba(255,60,60,.7)}
.duelo-danonum.inv{font-size:40px;color:#9ad0ff}
.duelo-danosub{font-size:14px;color:#cfd6ea;margin-top:4px}
.duelo-danosub.rojo{font-size:26px;font-weight:900;letter-spacing:.12em;color:#ff4d4d}
.duelo-danotiro{margin-top:10px;display:flex;align-items:center;justify-content:center;gap:10px 16px;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:rgba(45,108,223,.12);border:1px solid #2d6cdf}
.duelo-danotiro .t{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#9fb6e8}
.duelo-danotiro .n{font-size:46px;font-weight:900;line-height:1;color:#fff;text-shadow:0 0 14px rgba(120,170,255,.45)}
.duelo-danotiro .dados{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.duelo-dadito{min-width:30px;height:30px;padding:0 6px;border-radius:8px;background:#e8ecf7;color:#14182a;font-weight:900;font-size:16px;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.4)}
.duelo-dadito.mod{background:transparent;color:#e8ecf7;border:1px dashed #7d8ab0;box-shadow:none}
.duelo-danotiro .f{width:100%;text-align:center;font-size:12px;color:#8e98b4;margin-top:-2px}
#duelo-fondo [data-dano-tirar],#duelo-fondo [data-critico]{background:#2d6cdf;color:#fff;border:2px solid #8db3ff;border-radius:12px;padding:14px 28px;font-size:18px;font-weight:800;cursor:pointer;box-shadow:0 4px 16px rgba(45,108,223,.5)}
#duelo-fondo [data-dano-tirar]:hover,#duelo-fondo [data-critico]:hover{background:#3b7bf0}
#duelo-fondo .bt-lupa.duelo-lupa{display:inline-flex;position:static;width:auto;height:auto;margin-left:8px;padding:2px 7px;vertical-align:middle;font-size:14px;opacity:1;filter:none;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.5);border-radius:6px}
#duelo-fondo .bt-lupa.duelo-lupa:hover{background:rgba(255,255,255,.2)}
#lupa-pop{z-index:100050}
#duelo-fondo .duelo-costo-ayuda{position:relative;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;margin-left:4px;border-radius:50%;border:1px solid currentColor;font:700 10px/1 "Space Mono",monospace;cursor:help;vertical-align:middle;opacity:.8}
#duelo-fondo .duelo-costo-ayuda:hover,#duelo-fondo .duelo-costo-ayuda:focus{opacity:1;outline:none;background:rgba(255,255,255,.12)}
#duelo-fondo .duelo-costo-ayuda:hover::after,#duelo-fondo .duelo-costo-ayuda:focus::after{content:attr(data-txt);position:absolute;left:50%;top:22px;transform:translateX(-50%);z-index:5;width:max-content;max-width:300px;white-space:pre-line;text-align:left;background:#1d1712;color:#EDE3D6;border:1px solid #E0A458;border-radius:6px;padding:8px 10px;font:12.5px/1.45 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5)}
#duelo-fondo [data-dano-tirar]:disabled,#duelo-fondo [data-critico]:disabled{opacity:.5;cursor:default}
#duelo-fondo [data-salvaje-tirar]{background:#6b46c9;color:#fff;border:2px solid #b9a2ff;border-radius:12px;padding:14px 28px;font-size:18px;font-weight:800;cursor:pointer;box-shadow:0 4px 16px rgba(107,70,201,.5)}
#duelo-fondo [data-salvaje-tirar]:hover{background:#7d58dd}
#duelo-fondo [data-salvaje-tirar]:disabled{opacity:.5;cursor:default}
#duelo-fondo [data-dano-aceptar]{background:#a3263a;color:#fff;border:2px solid #f08a9a;border-radius:12px;padding:14px 28px;font-size:18px;font-weight:800;cursor:pointer;box-shadow:0 4px 16px rgba(163,38,58,.5)}
#duelo-fondo [data-dano-aceptar].sec{font-size:14px;padding:8px 16px}
#duelo-fondo [data-dano-aceptar]:hover{background:#bd3046}
#duelo-fondo [data-dano-aceptar]:disabled{opacity:.5;cursor:default}
.duelo-crit-titulo{text-align:center;font-size:30px;font-weight:900;letter-spacing:.04em;padding:10px 0 4px}
.duelo-crit-titulo.no{color:#9aa4bd}
.duelo-crit-titulo.posible{color:#ffd25a}
.duelo-crit-titulo.si{color:#ffd25a;text-shadow:0 0 14px rgba(255,190,60,.7)}
.duelo-crit-explica{text-align:center;font-size:13px;color:#aab3ca;line-height:1.5;margin-bottom:6px}
.duelo-crit-viz{margin:8px 0 4px}
.duelo-crit-viz-tit{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#9aa4bd;margin:8px 0 5px}
.duelo-crit-viz-tit:first-child{margin-top:0}
.duelo-crit-fila{display:flex;flex-wrap:wrap;align-items:center}
.duelo-crit-cinco{display:flex;gap:2px;margin:0 7px 4px 0}
/* El marco del rango (2026-11-05, dueño: «un pequeño recuadro, finito, sutil, que agrupe la cantidad de cuadritos que son el valor final del rango»; y
   el mismo marco en cada grupo de la tirada que hace un nivel: «este es el valor y esta es la cantidad de veces que salió»). */
.duelo-crit-cinco.marco{gap:2px;padding:2px;border:1px solid rgba(255,210,90,.55);border-radius:6px;margin-right:6px;box-shadow:0 0 0 1px rgba(255,210,90,.08) inset}
.duelo-crit-ref .marco-mini{display:inline-block;width:22px;height:14px;border:1px solid rgba(255,210,90,.55);border-radius:4px;flex:none}
.duelo-crit-cuad{width:20px;height:20px;border-radius:4px;background:#1d2335;border:1px solid #39435c;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;color:#9aa4bd;flex:none;position:relative}
.duelo-crit-cuad.frec{background:#1f6b3a;border-color:#5fd08a;color:#e6ffee}
.duelo-crit-cuad.frec.perdido{opacity:.35;text-decoration:line-through}   /* el frecuente que se pierde por el mínimo de 2 (2026-11-05) */
.duelo-crit-cuad svg{width:72%;height:72%;display:block}
.duelo-crit-cuad.mira{color:#c9a24a}
.duelo-crit-cuad.eva{background:#3b1820;border-color:#d95a6e;color:#ffe3e7}
.duelo-crit-cuad.activo{background:#2d6cdf;border-color:#8db3ff;color:#fff}
.duelo-crit-cuad.suelto{background:#12172a;border-color:#2b3347;color:#565f78}
.duelo-crit-cuad.debil{background:#3a1f4a;border-color:#c58cff;color:#e6ccff;font-size:11px;line-height:1;display:flex;align-items:center;justify-content:center}   /* 💢 el ícono del estado Punto débil (dueño, 2026-11-05: «¿no le podríamos buscar algún emoji?») */
.duelo-crit-cuad.res{background:#3a2f12;border-color:#ffd25a;color:#ffd25a;font-weight:900;font-size:10px;display:flex;align-items:center;justify-content:center}
.duelo-crit-cuad.anulado{background:#2d6cdf;border-color:#8db3ff}
.duelo-crit-cuad.anulado::after{content:'';position:absolute;inset:0;border-radius:3px;background:linear-gradient(135deg,transparent 44%,#ffd25a 47%,#ffd25a 53%,transparent 56%)}
.duelo-crit-leyenda{display:flex;flex-wrap:wrap;gap:5px 16px;margin-top:6px}
.duelo-crit-ref{display:flex;align-items:center;gap:6px;font-size:11.5px;color:#9aa4bd}
.duelo-crit-ref .duelo-crit-cuad{width:16px;height:16px;font-size:7px}
.duelo-d20s{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center;margin:12px 0 8px}
.duelo-d20{width:44px;height:44px;border-radius:10px;background:#12172a;border:1px solid #39435c;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;color:#9aa4bd;position:relative}
.duelo-d20.nuevo{animation:duelo-d20in .45s cubic-bezier(.2,1.6,.4,1) both}
.duelo-d20.elegido{color:#e6ebf7;border-color:#8e98b4}   /* ×1: el dado que valió, sin brillo (dueño: «si es menos de 7, el dado queda normal») */
.duelo-d20.mejor{width:58px;height:58px;font-size:28px;color:#fff3c9;background:radial-gradient(circle,#8a5a12,#4a2a08);border:2px solid #ffd25a;z-index:1;box-shadow:0 0 18px rgba(255,190,60,.7)}
.duelo-d20.mejor::before,.duelo-d20.mejor::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:2px solid #ffd25a;opacity:0;pointer-events:none;animation:duelo-onda 1.8s ease-out infinite}
.duelo-d20.mejor::after{animation-delay:.9s}
@keyframes duelo-onda{0%{transform:scale(.7);opacity:.95}100%{transform:scale(2.6);opacity:0}}
@keyframes duelo-d20in{0%{transform:scale(0) rotate(-180deg);opacity:0}100%{transform:none;opacity:1}}
/* 🎲 El d20 rueda en el cuadro y el resultado pega según lo que salió (2026-11-05, dueño: «esa animación es importante porque le da suspenso… si es
   menos de 7, el dado queda normal; doble daño, un efecto que lo resalte un poco; mayor impacto para triple y mucho más impacto para el cuádruple») */
.duelo-d20.rueda{color:#fff;border-color:#8db3ff;background:#1b2440;animation:duelo-d20rueda .18s linear infinite}
@keyframes duelo-d20rueda{0%{transform:rotate(-8deg) scale(1)}50%{transform:rotate(8deg) scale(1.08)}100%{transform:rotate(-8deg) scale(1)}}
.duelo-paso.crit-fx2 .duelo-crit-titulo{animation:duelo-fx2 1.1s ease-out both}
.duelo-paso.crit-fx2 .duelo-d20.mejor{animation:duelo-d20in .45s cubic-bezier(.2,1.6,.4,1) both,duelo-fx2brillo 1.2s ease-out .3s 2}
@keyframes duelo-fx2{0%{transform:scale(.6);opacity:0;text-shadow:none}50%{transform:scale(1.15);opacity:1;text-shadow:0 0 18px #ffd25a}100%{transform:none;text-shadow:0 0 6px rgba(255,210,90,.5)}}
@keyframes duelo-fx2brillo{0%,100%{box-shadow:0 0 18px rgba(255,190,60,.7)}50%{box-shadow:0 0 34px 6px rgba(255,210,90,.95)}}
.duelo-paso.crit-fx3{animation:duelo-sacudon .5s ease-out .15s both;position:relative}
.duelo-paso.crit-fx3 .duelo-crit-titulo{animation:duelo-fx3 1.2s cubic-bezier(.2,1.6,.4,1) both;color:#ffb35a}
.duelo-paso.crit-fx3 .duelo-d20.mejor{animation:duelo-d20in .45s cubic-bezier(.2,1.6,.4,1) both,duelo-fx3brillo .9s ease-out .35s 3;border-color:#ff9a3c}
.duelo-paso.crit-fx3::after{content:'';position:absolute;left:50%;top:40%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:4px solid #ff9a3c;pointer-events:none;animation:duelo-onda3 1s ease-out .2s both}
@keyframes duelo-fx3{0%{transform:scale(.3) rotate(-6deg);opacity:0}60%{transform:scale(1.3) rotate(2deg);opacity:1;text-shadow:0 0 24px #ff9a3c}100%{transform:none;text-shadow:0 0 10px rgba(255,154,60,.6)}}
@keyframes duelo-fx3brillo{0%,100%{box-shadow:0 0 18px rgba(255,140,40,.7)}50%{box-shadow:0 0 44px 10px rgba(255,120,30,.95)}}
@keyframes duelo-onda3{0%{transform:scale(.2);opacity:1}100%{transform:scale(14);opacity:0}}
@keyframes duelo-sacudon{0%,100%{transform:none}20%{transform:translate(-6px,2px)}40%{transform:translate(5px,-3px)}60%{transform:translate(-4px,2px)}80%{transform:translate(2px,-1px)}}
.duelo-paso.crit-fx4{animation:duelo-sacudon4 .8s ease-out .1s both;position:relative}
.duelo-paso.crit-fx4 .duelo-crit-titulo{animation:duelo-fx4 1.6s cubic-bezier(.2,1.6,.4,1) both;color:#ff5a4a;font-size:1.35em}
.duelo-paso.crit-fx4 .duelo-d20.mejor{animation:duelo-d20in .45s cubic-bezier(.2,1.6,.4,1) both,duelo-fx4brillo .7s ease-out .3s 5;border-color:#ff5a4a;background:radial-gradient(circle,#c0301e,#4a0a08)}
.duelo-paso.crit-fx4::before{content:'';position:absolute;inset:-40px;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 40%,rgba(255,90,60,.35) 0 6deg,transparent 6deg 18deg);animation:duelo-rayos 1.8s ease-out both}
.duelo-paso.crit-fx4::after{content:'';position:absolute;left:50%;top:40%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:6px solid #ff5a4a;pointer-events:none;animation:duelo-onda3 1.1s ease-out .15s both}
#duelo-fondo.crit-flash::after{content:'';position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle,rgba(255,240,200,.95),rgba(255,90,60,.5) 40%,transparent 75%);animation:duelo-flash .9s ease-out both;z-index:5}
@keyframes duelo-flash{0%{opacity:0}15%{opacity:1}100%{opacity:0}}
@keyframes duelo-fx4{0%{transform:scale(.2) rotate(-12deg);opacity:0}40%{transform:scale(1.6) rotate(4deg);opacity:1;text-shadow:0 0 40px #ff5a4a,0 0 80px #ffd25a}70%{transform:scale(.95)}100%{transform:none;text-shadow:0 0 14px rgba(255,90,74,.8)}}
@keyframes duelo-fx4brillo{0%,100%{box-shadow:0 0 22px rgba(255,90,60,.8)}50%{box-shadow:0 0 60px 16px rgba(255,90,40,1)}}
@keyframes duelo-rayos{0%{opacity:0;transform:rotate(0) scale(.6)}25%{opacity:1}100%{opacity:0;transform:rotate(40deg) scale(1.3)}}
@keyframes duelo-sacudon4{0%,100%{transform:none}10%{transform:translate(-12px,4px) rotate(-1deg)}25%{transform:translate(11px,-6px) rotate(1deg)}40%{transform:translate(-9px,5px)}55%{transform:translate(7px,-3px)}70%{transform:translate(-4px,2px)}85%{transform:translate(2px,-1px)}}
@media (prefers-reduced-motion: reduce){.duelo-paso[class*="crit-fx"],.duelo-paso[class*="crit-fx"] *{animation-duration:.01s!important}}
.duelo-fin{text-align:center;border:2px solid #8db3ff;background:linear-gradient(180deg,#1b2a4a,#131c33);border-radius:14px;padding:16px 14px}
.duelo-fin .grande{font-size:34px;font-weight:900;letter-spacing:.06em;color:#dbe7ff}
.duelo-fin .chico{font-size:13px;color:#aab3ca;margin:4px 0 12px}
.duelo-aceptar{background:#2d6cdf;color:#fff;border:2px solid #8db3ff;border-radius:12px;padding:13px 34px;font-size:18px;font-weight:800;cursor:pointer;animation:duelo-boton 1.2s ease-in-out infinite alternate}   /* 🤺 el Aceptar del desarme (2026-10-22): un botón de verdad, que titila */
.duelo-aceptar:disabled{animation:none;opacity:.6;cursor:default}
.duelo-fin button{background:#2d6cdf;color:#fff;border:2px solid #8db3ff;border-radius:12px;padding:13px 30px;font-size:18px;font-weight:800;cursor:pointer;box-shadow:0 4px 16px rgba(45,108,223,.5)}
.duelo-fin .duelo-espera{color:#ffd25a;font-size:14px;font-weight:700}
.duelo-fin .duelo-espera button{padding:6px 16px;font-size:14px;margin-left:6px;background:#39435c;border-color:#aab3ca;box-shadow:none;animation:none}
.duelo-fin.nuevo{animation:duelo-golpe .55s cubic-bezier(.2,1.6,.4,1) both}
.duelo-tabla{width:100%;border-collapse:collapse;margin:8px 0 0;font-size:14px}
.duelo-tabla th{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#9aa4bd;text-align:left;padding:4px 8px}
.duelo-tabla td{padding:6px 8px;border-top:1px solid #2b3347}
.duelo-tabla tr.mod td{color:#ffd25a}
.duelo-tabla tr.gano td{background:rgba(255,210,90,.18);font-weight:800;color:#fff3c9}
.duelo-veredicto.critico{background:radial-gradient(circle at 50% 30%,#8a5a12,#4a2a08 70%);border:3px solid #ffd25a;color:#fff3c9;box-shadow:0 0 40px rgba(255,190,60,.55),inset 0 0 30px rgba(255,210,90,.25)}
.duelo-veredicto.critico .grande{font-size:64px;letter-spacing:.06em;text-shadow:0 0 18px #ffb400,0 3px 0 #7a4a00}
.duelo-veredicto.critico .mult{font-size:34px;font-weight:900;color:#ffd25a;margin-top:2px}
.duelo-veredicto.critico .chispas{font-size:26px}
.duelo-veredicto.critico.nuevo{animation:duelo-golpe .55s cubic-bezier(.2,1.6,.4,1) both}
/* El latido va en el paso en curso (el que espera una acción), no en el veredicto. */
.duelo-paso.activo{border-color:#6fa8ff;animation:duelo-latido 1.4s ease-in-out infinite alternate}
.duelo-paso.activo h4{color:#cfe0ff}
/* El botón que hay que apretar ahora brilla y late. */
.duelo-tiro button:not(.sec):not(:disabled),.duelo-ef button:not(:disabled),.duelo-contra button:not(.sec):not(:disabled),.duelo-pie button:not(.sec):not(:disabled),.duelo-fin button:not(:disabled),.duelo-par button{animation:duelo-boton 1.2s ease-in-out infinite alternate}
@keyframes duelo-boton{0%{box-shadow:0 0 4px rgba(90,150,255,.3);filter:brightness(1)}100%{box-shadow:0 0 22px 4px rgba(110,170,255,.95);filter:brightness(1.25)}}
.viva,.duelo-nota.viva,.espera.duelo-reroll{position:fixed;right:22px;bottom:22px;z-index:99100;background:#3a2f12;color:#ffe9a8;border:2px solid #d9b45a;border-radius:16px;padding:12px 18px;font-size:17px;font-weight:800;cursor:pointer;box-shadow:0 8px 30px rgba(0,0,0,.6),0 0 22px rgba(255,190,60,.55);animation:duelo-latido 1.6s ease-in-out infinite alternate;text-align:center}
.duelo-reroll small{display:block;font-size:11.5px;font-weight:500;opacity:.9}
#duelo-fondo.min .duelo-reroll{display:none}
.duelo-reroll-fila{position:fixed;right:22px;bottom:22px;z-index:99100;display:flex;gap:10px;align-items:flex-end}
.duelo-reroll-fila .duelo-reroll{position:static}
.duelo-reroll.wildcard{background:#1d2347;color:#dfe4ff;border-color:#8f9cff;box-shadow:0 8px 30px rgba(0,0,0,.6),0 0 22px rgba(130,140,255,.55)}
#duelo-fondo.min .duelo-reroll-fila{display:none}
.duelo-flash{margin-top:8px;display:flex;flex-direction:column;gap:6px;align-items:stretch}
.duelo-flash button.flash{background:#3a2f12;color:#ffe9a8;border:1px solid #d9b45a;font-size:14px}
.duelo-flash button.flash small{display:block;font-weight:500;font-size:11px;opacity:.85}
.duelo-flash button.flash.on{background:#8a5a12;box-shadow:0 0 16px rgba(255,190,60,.7)}
.duelo-flash button.flash:disabled{opacity:.45}
.viva{display:block;margin:6px auto;padding:10px 14px;border-radius:10px;color:#dfeaff!important;font-style:normal!important;font-weight:700;background:rgba(80,140,255,.14);border:1px solid rgba(110,170,255,.5);animation:duelo-latido 1.4s ease-in-out infinite alternate}
.duelo-paso.activo h4 .n{background:#2d6cdf}
@keyframes duelo-latido{0%{box-shadow:0 0 6px rgba(80,140,255,.25),inset 0 0 8px rgba(80,140,255,.06)}100%{box-shadow:0 0 30px rgba(80,150,255,.75),inset 0 0 22px rgba(80,150,255,.22)}}
.duelo-veredicto.nuevo{animation:duelo-golpe .55s cubic-bezier(.2,1.6,.4,1) both}
.duelo-motivo{margin-top:10px;background:rgba(0,0,0,.28);border-radius:10px;padding:10px 12px;font-size:15px;font-weight:600;letter-spacing:0}
.duelo-par{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:10px;font-size:15px;font-weight:600;letter-spacing:0}
.duelo-par button,.duelo-contra button{background:#c9a24a;color:#1b1608;border:0;border-radius:10px;padding:10px 18px;font-size:16px;font-weight:800;cursor:pointer}
.duelo-par button:disabled{opacity:.5}
.duelo-contra{margin-top:12px}
.duelo-tiro.nuevo .num{animation:duelo-num .6s ease-out both}
@keyframes duelo-golpe{0%{transform:scale(.3);opacity:0}70%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
@keyframes duelo-num{0%{transform:scale(2.4);opacity:0}100%{transform:scale(1);opacity:1}}
.duelo-pie{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.duelo-nota{font-size:12px;color:#8b95b0}
.duelo-lista{display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto}
.duelo-lista button{background:#1d2335;color:#e9ecf4;border:1px solid #39435c;border-radius:8px;padding:9px 12px;text-align:left;cursor:pointer;font-size:14px;display:flex;justify-content:space-between;gap:8px}
.duelo-lista button:hover{border-color:#6b8fd6}
.duelo-lista .tag{font-size:11px;color:#9aa4bd}
#duelo-avisos{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:98000;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none}
.duelo-chip{pointer-events:auto;display:inline-flex;align-items:center;background:#3b1820;color:#ffe3e7;border:2px solid #d95a6e;border-radius:999px;padding:0;font-size:14px;font-weight:700;box-shadow:0 8px 30px rgba(0,0,0,.5);animation:duelo-chip .5s ease-out both;overflow:hidden}
.duelo-chip-txt{background:none;border:0;color:inherit;font:inherit;padding:9px 10px 9px 16px;cursor:pointer;text-align:left}
.duelo-chip-x{background:none;border:0;border-left:1px solid rgba(255,255,255,.18);color:inherit;font:inherit;font-size:13px;padding:9px 13px;cursor:pointer;opacity:.75}
.duelo-chip-x:hover{opacity:1;background:rgba(255,255,255,.1)}
.duelo-chip.res{background:#173f27;border-color:#4fce7c;color:#c9f5d6}
@keyframes duelo-chip{0%{transform:translateY(30px) scale(.9);opacity:0}100%{transform:none;opacity:1}}
@media(max-width:600px){.duelo-tiros{grid-template-columns:1fr}.duelo-vs{grid-template-columns:1fr}.duelo-vs .vs{display:none}}
`;
    document.head.appendChild(s);
  }

  function fondo(){
    inyectarCss();
    let f = document.getElementById('duelo-fondo');
    if(!f){
      f = document.createElement('div');
      f.id = 'duelo-fondo';
      document.body.appendChild(f);
    }
    return f;
  }
  function quitarFondo(){
    const f = document.getElementById('duelo-fondo');
    if(f) f.remove();
  }
  function avisarPagina(){ window.dispatchEvent(new Event('ep-cerrado')); }   // la Botonera/Acciones del mapa se fijan si quedó algo abierto

  function cerrar(){
    if(autoCierre && (!actual || autoCierre.id === actual.id)) autoCierreParar();
    const otroToken = actual && actual.otroToken;
    if(actual){
      descartados.add(actual.id);
      if(actual.baja) actual.baja();
    }
    actual = null;
    manual = {};
    { const f = document.getElementById('duelo-fondo'); if(f && actual === null && f.dataset.entro) animarSalida(f, otroToken); else quitarFondo(); }   // 🎬 vuelve a su token
    dibujarChips();
    avisarPagina();
  }
  /* ✕ con el duelo en curso (2026-10-28, dueño: «un jugador, en lugar de apretar minimizar, apretó la X de cerrar y quedamos sin saber qué hacer; tuve que
     cancelar el duelo y resolverlo a mano. Cuando un duelo está sucediendo, se tiene que poder minimizar o cancelar, pero no cerrar»): cerrar lo
     descartaba en esa pantalla (sin el botón «Ver duelo» y sin los pedidos de tirada). Mientras sigue vivo, la ✕ minimiza; el «Cerrar» vuelve al terminar. */
  const enCurso = d => !!d && d.estado !== 'resuelto' && d.estado !== 'cancelado';
  function cerrarOMinimizar(){
    if(actual && (!actual.dato || enCurso(actual.dato))){ if(actual.dato) minimizar(); else _toast('El duelo todavía está cargando: minimizalo cuando aparezca'); return; }
    cerrar();
  }
  function minimizar(){
    const f = document.getElementById('duelo-fondo');
    if(!actual || !f) return;
    actual.min = true;
    f.classList.add('min');
    dibujarChips();
    avisarPagina();
  }
  /* 🪝 Apartar el cuadro de ESTE duelo mientras pasa algo en el mapa (2026-11-04: la animación del gancho de Arrastrar quedaba tapada por el cuadro):
     si está abierto (no minimizado), se minimiza `ms` milisegundos y vuelve solo, salvo que mientras tanto lo hayan abierto o cerrado a mano. */
  // (2026-11-05, dueño: «el menú del duelo hace un blink out que lo hace parecer casi un bug… debe replegarse a su token con una animación suave… y
  // cuando termine todo, volver a desplegarse desde el token con una animación suave»): se repliega volando a su token y vuelve a nacer desde ahí.
  // `ms` cuenta desde que se llama. → cuánto tarda en replegarse (para que quien lo llama espere antes de lo suyo); 0 si no había nada que apartar.
  // `ms` > 0: vuelve solo a los `ms` (contados desde que se llama); sin `ms` (o 0), queda apartado hasta `volverApartado(id)`.
  function apartar(id, ms){
    const f = document.getElementById('duelo-fondo');
    if(!actual || actual.id !== id || !f || actual.min || f.classList.contains('min')) return 0;
    const yo = actual, p = origenDe(actual.otroToken), poco = pocoMovimiento();
    const dur = poco || typeof f.animate !== 'function' ? 0 : ANIM_CERRAR + 120;
    yo.apartado = true;
    if(dur){
      f.style.transformOrigin = puntoOrigen(f, p);
      f.style.pointerEvents = 'none';
      const an = f.animate([{transform: 'scale(1)', opacity: 1}, {transform: p ? 'scale(.04)' : 'scale(.85)', opacity: 0}], {duration: dur, easing: 'cubic-bezier(.45,0,.6,1)', fill: 'forwards'});
      an.onfinish = () => { if(actual === yo) minimizar(); an.cancel(); f.style.pointerEvents = ''; f.style.transformOrigin = ''; pulsoEn(p); };
    }else minimizar();
    if(Number(ms) > 0) setTimeout(() => volverApartado(id), Math.max(300, Math.min(20000, Number(ms))));
    return dur || 1;
  }
  /* 🗕 Bajar a la tira de abajo (2026-12-04): el cuadro se achica despacio hacia la tira (no vuela a su token ni se apaga de golpe) y, al llegar, la tira
     de ese duelo brilla dos veces: se ve que se minimizó, no que se cerró. `rapido`: cuando alguien cayó (para dejar ver la animación de la caída).
     → cuánto tarda (0 si no había nada que bajar). */
  function bajarALaTira(id, rapido){
    const f = document.getElementById('duelo-fondo');
    if(!actual || actual.id !== id || !f || actual.min || f.classList.contains('min')) return 0;
    const yo = actual, poco = pocoMovimiento();
    yo.apartado = true;
    const brillo = () => {
      const ch = chips.get(id);
      if(!ch || poco || typeof ch.animate !== 'function') return;
      ch.animate([{transform: 'translateY(14px) scale(.9)', opacity: 0}, {transform: 'translateY(-3px) scale(1.06)', opacity: 1, offset: .55}, {transform: 'none', opacity: 1}],
        {duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)'});
      ch.animate([{boxShadow: '0 0 0 0 rgba(255,214,120,.0)'}, {boxShadow: '0 0 22px 6px rgba(255,214,120,.85)'}, {boxShadow: '0 0 0 0 rgba(255,214,120,.0)'}],
        {duration: 900, delay: 380, iterations: 2, easing: 'ease-in-out'});
    };
    if(poco || typeof f.animate !== 'function'){ minimizar(); brillo(); return 1; }
    const dur = rapido ? BAJAR_RAPIDO_MS : BAJAR_MS;
    const r = f.getBoundingClientRect();
    f.style.transformOrigin = `${Math.round(window.innerWidth / 2 - r.left)}px ${Math.round(window.innerHeight - 26 - r.top)}px`;
    f.style.pointerEvents = 'none';
    const an = f.animate([{transform: 'scale(1)', opacity: 1, filter: 'blur(0)'}, {transform: 'scale(.6)', opacity: .95, filter: 'blur(0)', offset: .5},
      {transform: 'scale(.14, .05)', opacity: .7, filter: 'blur(1px)', offset: .88}, {transform: 'scale(.1, .03)', opacity: 0, filter: 'blur(2px)'}],
      {duration: dur, easing: 'cubic-bezier(.55,.05,.35,1)', fill: 'forwards'});
    an.onfinish = () => { if(actual === yo) minimizar(); an.cancel(); f.style.pointerEvents = ''; f.style.transformOrigin = ''; brillo(); };
    return dur;
  }
  // El que se apartó vuelve a nacer desde su token (si nadie lo abrió, cerró o cambió mientras tanto).
  function volverApartado(id){
    if(!actual || actual.id !== id || !actual.apartado) return;
    actual.apartado = false;
    if(!actual.min) return;
    // 🗕 terminado y contando (2026-12-04): no vuelve a abrirse, queda en la tira con su cuenta.
    if(autoCierre && autoCierre.id === id && !autoCierre.quieto && !autoCierre.espera){ autoCierreEnTira(autoCierre); return; }
    const f2 = document.getElementById('duelo-fondo');
    actual.min = false;
    if(f2) f2.classList.remove('min');
    dibujarChips();
    avisarPagina();
    if(!f2 || pocoMovimiento() || typeof f2.animate !== 'function') return;
    const p2 = origenDe(actual.otroToken);
    f2.style.transformOrigin = puntoOrigen(f2, p2);
    f2.style.pointerEvents = 'none';
    if(p2) pulsoEn(p2);
    const an2 = f2.animate([{transform: p2 ? 'scale(.04)' : 'scale(.85)', opacity: 0}, {transform: 'scale(1)', opacity: 1}],
      {duration: ANIM_ABRIR + 200, delay: p2 ? 450 : 0, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards'});
    an2.onfinish = an2.oncancel = () => { f2.style.pointerEvents = ''; f2.style.transformOrigin = ''; };
  }
  document.addEventListener('keydown', e => {
    if(e.key !== 'Escape') return;
    const f = document.getElementById('duelo-fondo');
    if(!f || f.classList.contains('min')) return;
    e.stopPropagation();
    if(actual) minimizar(); else quitarFondo();
  }, true);

  /* ---------- elegir el objetivo ---------- */
  // cfg = {yo:{ref,tipo,nombre}, ataque:{tipo,armaId,armaNombre,tipoDado}, suelto: fn()} — `suelto` hace el ataque de siempre, sin objetivo.
  function elegirObjetivo(cfg){
    if(!disponible()){ if(cfg.suelto) cfg.suelto(); return; }
    if(enIframe()){
      pendienteSuelto = cfg.suelto || null;
      window.parent.postMessage({tipo: 'duelo-elegir-objetivo', yo: cfg.yo, ataque: cfg.ataque, conSuelto: !!cfg.suelto}, location.origin);
      return;
    }
    // Un hechizo de área (Paso 4/7 del casteo) necesita la geometría del mapa (marcar el centro, calcular quién
    // queda adentro): sin el mapa abierto no hay forma de resolverlo — ni siquiera la lista de "a quién apunta".
    if(cfg.ataque && cfg.ataque.hab && (cfg.ataque.hab.objetivo === 'area' || cfg.ataque.hab.objetivo === 'onda' || cfg.ataque.hab.objetivo === 'cono' || cfg.ataque.hab.objetivo === 'linea')){ _toast('Las habilidades de área se lanzan desde el mapa (abrilo para ejecutar esta habilidad)'); return; }
    // Sobre uno mismo (bug real, 2026-09-29 — reportado con Blindaje ejecutado desde la ficha suelta, fuera del
    // mapa): el mapa ya tenía este atajo (dueloElegirObjetivoMapa), pero acá faltaba — sin él, elegirObjetivoLista
    // mostraba "¿A quién atacás?" con la lista de TODOS los demás tokens (ni siquiera incluye el propio, porque
    // la lista se arma filtrando `!propio(t)`), así que una habilidad "a uno mismo" no tenía forma de aplicarse
    // sobre quien la usó — solo sobre quien se eligiera por error.
    if(cfg.ataque && cfg.ataque.hab && cfg.ataque.hab.objetivo === 'uno mismo'){ elegirObjetivoUnoMismo(cfg); return; }
    elegirObjetivoLista(cfg);
  }

  async function elegirObjetivoUnoMismo(cfg){
    let lista = [];
    try{ lista = await tokensDelMapa(); }catch(err){ console.error('Duelo: no se pudieron leer los tokens', err); }
    const mio = lista.find(t => t.fichaId === cfg.yo.ref && t.tipo === cfg.yo.tipo);
    if(!mio){ _toast('No encontré tu token en el mapa: abrilo para ejecutar esta habilidad'); return; }
    try{ await crear(cfg, mio, mio.id); }
    catch(err){
      console.error('Duelo: no se pudo crear', err);
      _toast(err && err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore (duelos)' : 'No se pudo abrir el duelo: ' + (err.message || err));
    }
  }

  /* 🐝 Lo que dice debajo del nombre (2026-11-30, cola: debajo de la Abeja de prueba decía «personaje»): un objeto, un creep, una invocación (ref
     `fichaId~invId`) «invocación de <dueño>» (o «invocación», si no se sabe el dueño) o un personaje. `o` = {tipo, ref | fichaId, objeto?, invDe?}. */
  const esRefInvocacion = ref => String(ref || '').includes('~');
  function tipoTxt(o, dueno){
    if(!o) return 'personaje';
    if(o.objeto) return '📦 objeto';
    if(o.tipo === 'creep') return 'creep';
    if(esRefInvocacion(o.ref !== undefined ? o.ref : o.fichaId)){
      const n = String(dueno !== undefined ? dueno : (o.invDe || '')).trim();
      return n ? `invocación de ${n}` : 'invocación';
    }
    return 'personaje';
  }
  // El nombre del dueño de una invocación (`fichaId~invId`): el token de su personaje en el mapa (el mapa lo sabe sin leer: window.dueloDuenoInv,
  // vtt-hexgrid/js/13; fuera del mapa, de la lista de tokens). '' si no está.
  const duenoInvDeLista = (ref, lista) => { const base = String(ref || '').split('~')[0]; const t = (lista || []).find(x => x && x.tipo !== 'creep' && String(x.fichaId || '') === base); return t ? String(t.nombre || '') : ''; };
  async function duenoInvNombre(ref){
    if(!esRefInvocacion(ref)) return '';
    try{ if(typeof window !== 'undefined' && typeof window.dueloDuenoInv === 'function'){ const n = window.dueloDuenoInv(ref); if(n) return String(n); } }catch(e){}
    try{ return duenoInvDeLista(ref, await tokensDelMapa()); }catch(e){ return ''; }
  }

  async function tokensDelMapa(){
    let mapaId = MAPA_PRINCIPAL;
    try{
      const a = await fbDb.doc(fbRutaCampana('mapa/activo')).get();
      if(a.exists && a.data().mapaId) mapaId = a.data().mapaId;
    }catch(e){ /* sin mapa activo: el principal */ }
    const c = mapaId === MAPA_PRINCIPAL ? fbDb.collection(fbRutaCampana('tokens')) : fbDb.collection(fbRutaCampana(`mapas/${mapaId}/tokens`));
    const snap = await c.get();
    return snap.docs.map(d => ({id: d.id, ...d.data()})).filter(t => !t.oculto || soyGM());
  }

  /* ⚔ Reglas del Contraataque (dueño, 2026-11-05): ya no hay contraataque libre tras un Bloqueo exitoso. Con la HABILIDAD Contraataque
     (`defensa.contraEsquiva`): al ganar la Evasión o el Parry (sin necesidad del Bloqueo), si lo alcanza, con +2 a la PdG (`ataque.contraHab`).
     Con la PASIVA «Devolver gentileza» (`defensa.contraPasiva`): solo si ganó el Parry y el Bloqueo («bloqueado»), lo de un primer ataque, sin bonus.
     Si se dan las dos tras un Parry y un Bloqueo, va por la pasiva (no gasta la habilidad). */
  const contraPorPasiva = d => !!(d && !d.hab && d.resultado === 'bloqueado' && d.defensa && d.defensa.contraPasiva);
  const contraPrePendiente = d => !!(d && !d.hab && d.fase === 'bloqueo' && d.defensa && d.defensa.contraPre === 'pregunta' && !d.fuerza && !d.bloqueo && !d.contra);
  // (2026-11-11) Tras un Parry ganado, la habilidad se pregunta antes del Bloqueo (`defensa.contraPre`): respondida esa pregunta, no se vuelve a ofrecer.
  const contraPorHab = d => !!(d && !d.hab && d.defensa && d.defensa.contraEsquiva && !d.defensa.contraPre && !contraPorPasiva(d)
    && (d.resultado === 'fallo' || ((d.resultado === 'mitad' || d.resultado === 'bloqueado') && (d.defensa.modo === 'parry' || d.defensa.modo === 'parrydist'))));
  // ⚔ Contraataque (Warrior, 2026-10-13): ¿el que esquiva alcanza con su arma a quien lo atacó? Se mide al elegir la Evasión (antes de
  // tirar), con los tokens del mapa activo. Sin los dos tokens (la ficha suelta, otro mapa), no se frena: decide la mesa.
  const distHex = (a, b) => {
    const cubo = c => { const q = _num(c.col), r = _num(c.fila) - (q - (q & 1)) / 2; return {q, r, s: -q - r}; };
    const A = cubo(a), B = cubo(b);
    return (Math.abs(A.q - B.q) + Math.abs(A.r - B.r) + Math.abs(A.s - B.s)) / 2;
  };
  // ⚔ Solo cuerpo a cuerpo (dueño, 2026-11-27): el ataque recibido tiene que ser cuerpo a cuerpo y se contesta con un arma cuerpo a cuerpo
  // (Combatiente.motivoSinContra). Vale para la habilidad Contraataque y para Devolver gentileza. '' = se puede.
  const motivoContra = (d, arma) => typeof Combatiente !== 'undefined' && Combatiente.motivoSinContra ? Combatiente.motivoSinContra(d, arma) : '';
  // La pasiva Devolver gentileza en la defensa: {contraPasiva: true}, o {contraPasivaNo: motivo} si no se puede (para decirlo en el cuadro).
  function pasivaContra(d, h){
    if(d.hab || !h || !h.contraPasiva || !h.contraPasiva(d)) return {};
    const m = motivoContra(d, (h.armaContra && h.armaContra(d)) || {});
    return m ? {contraPasivaNo: m} : {contraPasiva: true};
  }
  async function alcanceContra(d, h, defensa){   // `defensa`: la que se está eligiendo (el arma del Parry a distancia sale de ahí)
    const arma = (h.armaContra && h.armaContra(defensa ? {...d, defensa} : d)) || {};
    const motivo = motivoContra(d, arma);
    if(motivo) return {contraAlcanza: false, contraMotivo: motivo};
    const alcance = Math.max(1, _num(arma.alcance) || 1);
    try{
      const toks = await tokensDelMapa();
      const a = toks.find(t => t.id === d.atacante.tokenId), b = toks.find(t => t.id === d.defensor.tokenId);
      if(!a || !b) return {contraAlcanza: true, contraAlcance: alcance};
      const dist = distHex(a, b);
      return {contraAlcanza: dist <= alcance, contraDist: dist, contraAlcance: alcance};
    }catch(e){ return {contraAlcanza: true, contraAlcance: alcance}; }
  }

  async function elegirObjetivoLista(cfg){
    const f = fondo();
    f.classList.remove('min');
    f.innerHTML = `<div class="duelo-caja"><div class="duelo-cab"><span>⚔ ¿A quién atacás?</span><div class="bt"><button type="button" data-x>✕</button></div></div>
      <div class="duelo-cuerpo"><div class="duelo-nota">Cargando los tokens del mapa…</div></div></div>`;
    f.querySelector('[data-x]').onclick = () => quitarFondo();
    let lista = [];
    try{ lista = await tokensDelMapa(); }catch(err){ console.error('Duelo: no se pudieron leer los tokens', err); }
    const propio = t => t.fichaId === cfg.yo.ref && t.tipo === cfg.yo.tipo;
    const sinVida = t => typeof TokensAuto !== 'undefined' && TokensAuto.sueltoSinVida(t);   // 📦 un token suelto sin vida no se ataca (2026-11-25)
    const objetivos = lista.filter(t => !propio(t) && !sinVida(t)).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
    const cuerpo = f.querySelector('.duelo-cuerpo');
    cuerpo.innerHTML = `<div class="duelo-nota">${_esc(cfg.ataque.habNombre || NOMBRE_ATAQUE[cfg.ataque.tipo] || 'Ataque')}${cfg.ataque.armaNombre ? ' con ' + _esc(cfg.ataque.armaNombre) : ''}. Elegí el token al que va dirigido:</div>
      <div class="duelo-lista">${objetivos.length ? objetivos.map(t => `<button type="button" data-tok="${_esc(t.id)}"><span>${_esc(t.nombre)}</span><span class="tag">${_esc(tipoTxt({tipo: t.tipo, fichaId: t.fichaId, objeto: typeof TokensAuto !== 'undefined' && TokensAuto.sueltoVida(t)}, duenoInvDeLista(t.fichaId, lista)))}</span></button>`).join('') : '<div class="duelo-nota">No hay otros tokens en el mapa.</div>'}</div>
      <div class="duelo-pie">${cfg.suelto ? '<button type="button" class="sec" data-suelto>Sin objetivo · tirada suelta</button>' : ''}<button type="button" class="sec" data-cancelar>Cancelar</button></div>`;
    cuerpo.querySelector('[data-cancelar]').onclick = () => quitarFondo();
    const bs = cuerpo.querySelector('[data-suelto]');
    if(bs) bs.onclick = () => { quitarFondo(); cfg.suelto(); };
    cuerpo.querySelector('.duelo-lista').addEventListener('click', async e => {
      const b = e.target.closest('[data-tok]');
      if(!b) return;
      const t = objetivos.find(x => x.id === b.dataset.tok);
      if(!t) return;
      b.disabled = true;
      const mio = lista.find(x => x.fichaId === cfg.yo.ref && x.tipo === cfg.yo.tipo);
      try{
        quitarFondo();
        await crear(cfg, t, mio ? mio.id : '');
      }catch(err){
        console.error('Duelo: no se pudo crear', err);
        _toast(err && err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore (duelos)' : 'No se pudo abrir el duelo: ' + (err.message || err));
      }
    });
  }

  /* «Por la espalda» (2026-10-03, pedido del dueño): el mapa avisa (`cfg.espalda`) si el atacante está en el punto ciego del defensor (la
     misma cuña ciega de la visión) y está EN SIGILO y el ataque trae el bono de su arma o habilidad (`cfg.ataque.espalda` = {pdg, fijo, critpot}). Queda en
     `ataque.porLaEspalda` y `ataque.espalda`, y se suma acá mismo, igual para todos: el PdG al guardarlo, el daño fijo al guardar el daño y el
     Crítico potente al evaluar el crítico. */
  function limpiarEspalda(e){
    const o = {pdg: Math.max(0, Math.round(_num(e && e.pdg))), fijo: Math.max(0, Math.round(_num(e && e.fijo))), critpot: Math.max(0, Math.round(_num(e && e.critpot)))};
    return (o.pdg || o.fijo || o.critpot) ? o : null;
  }
  const espaldaTxt = e => [e.pdg ? `+${e.pdg} PdG` : '', e.fijo ? `+${e.fijo} de daño` : '', e.critpot ? `+${e.critpot} Crítico potente` : ''].filter(Boolean).join(', ');
  const limpiarTiroBono = t => {
    const c = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(_num(v))));
    const o = {pdg: c(t.pdg, -6, 10), crit: c(t.crit, 0, 5), critpot: c(t.critpot, 0, 6), fijo: c(t.fijo, -10, 10), ignora: c(t.ignora, 0, 5)};   // fijo negativo: la caída (2026-10-11)
    Object.keys(o).forEach(k => { if(!o[k]) delete o[k]; });
    if(/^\d?d\d{1,2}$/.test(String(t.dado || ''))) o.dado = String(t.dado);   // el primer disparo del combate: +1 dado (2026-10-11)
    if(!Object.keys(o).length && !/tiro alto/.test(String(t.motivo || ''))) return null;   // 🏹 el tiro alto queda a la vista aunque otro bono lo compense (2026-10-28)
    o.motivo = txtCorto(t.motivo || 'el tiro', 60);
    return o;
  };
  // Los efectos de una flecha: como los de un arma (con daño mágico, «solo si es crítico» y un estado armado en `spec`).
  // El daño elemental en palabras (2026-10-09, dueño: «2d4 eléctrico», que no se confunda con el rayo): «eléctrico» y «tóxico» son adjetivos.
  const esAdjMag = n => /^(rayo|el[eé]ctric|t[oó]xic)/i.test(String(n || ''));
  const adjMag = n => /^t/i.test(String(n || '')) ? 'tóxico' : 'eléctrico';
  const magCorto = e => esAdjMag(e.nombre) ? `+${e.dado} ${adjMag(e.nombre)}` : `+${e.dado} de ${String(e.nombre).toLowerCase()}`;
  // La Perfora (2026-10-10): N puntos del golpe pasan siempre. Si mandó, «14 − Defensa 16 (pasan 1 por la Perfora) = 1».
  /* 🧮 La cuenta del daño (2026-10-28, dueño: «decía 19 de daño y el siguiente paso mostraba 0… tiene que haber una instancia intermedia súper clara que
     dice 19 de daño menos X de defensa menos 8 de blindaje»): `dano.cuenta` la arma el mapa al aplicar (js/13), un renglón por cosa —{s: '' | '+' | '−' |
     '×' | '÷' | '=', txt, v, nota, f (el final)}—. En la Mesa, en una línea: «19 − Defensa 11 − Blindaje (escudo) 8 = 0 a la vida». */
  const tieneCuenta = dn => !!(dn && Array.isArray(dn.cuenta) && dn.cuenta.length);
  /* 🔥 El número de la resistencia de quien recibe el daño, solo para su bando (P297, dueño, 2026-11-23: «me gustaría que el equipo rival no vea el
     número, pero que sí diga resistente al fuego… pero que no diga cuánto»). `danoSinRes(dn)`: una copia del daño sin ese número (el renglón de la
     resistencia queda «− Resistencia al fuego» sin valor, con la nota de que lo ve su bando; `freno` y el `resEl` del elemental, sin el número); el
     resultado final sigue a la vista. La usan el cuadro (si la pantalla es del bando rival: el GM ante un personaje, un jugador ante un creep,
     `Combatiente.verResDe`) y la Mesa (la ven todos: siempre sin el número). */
  const resSinN = t => (typeof Combatiente !== 'undefined' && Combatiente.resSinNumero ? Combatiente.resSinNumero(t) : t);
  const esFilaRes = c => !!(c && c.s === '−' && (c.res || /^(Resistencia (al|a lo|a la|eléctrica)|Res\. )/.test(String(c.txt || ''))));
  const NOTA_RES = 'cuánto, lo ve su bando';
  function danoSinRes(dn){
    if(!dn || typeof dn !== 'object') return dn;
    const o = {...dn};
    if(Array.isArray(dn.cuenta)) o.cuenta = dn.cuenta.map(c => {
      if(!esFilaRes(c)) return c && c.nota ? {...c, nota: resSinN(c.nota)} : c;
      const f = {...c, txt: resSinN(c.txt), nota: NOTA_RES, oculto: 1};
      if(_num(c.v) < 0) f.neg = 1;
      delete f.v;
      return f;
    });
    if(dn.freno) o.freno = resSinN(dn.freno);
    if(dn.magico && typeof dn.magico === 'object'){ o.magico = {...dn.magico}; if(dn.magico.resEl) o.magico.resEl = resSinN(dn.magico.resEl); if(dn.magico.frenos) o.magico.frenos = resSinN(dn.magico.frenos);
      if(Array.isArray(dn.magico.partes)) o.magico.partes = dn.magico.partes.map(p => ({...p, ...(p.resEl ? {resEl: resSinN(p.resEl)} : {}), ...(p.frenos ? {frenos: resSinN(p.frenos)} : {})})); }
    return o;
  }
  /* 💍 El equipo de quien pega, solo para su bando (2026-12-18, dueño: «muestra que tiene un anillo de ácido. Me gustaría que no lo muestre. A lo sumo
     que agrupe… "otros modificadores: +n"… Si fuera un modificador de un skill que se jugó, sí»): los renglones con `eq` (los marca el mapa, js/13: los
     anillos, la Botella) se juntan en uno, «otros modificadores», para el bando rival de quien pega (un jugador ante un creep) y en la Mesa. */
  function danoSinEquipo(dn){
    if(dn && dn.magico){   // lo que se le sumó al daño de elemento (N15)
      const junto = p => (p && p.mas || []).length ? {...p, mas: [{txt: 'otros modificadores', v: p.mas.reduce((a, x) => a + _num(x.v), 0)}]} : p;
      dn = {...dn, magico: {...junto(dn.magico), ...(Array.isArray(dn.magico.partes) ? {partes: dn.magico.partes.map(junto)} : {})}};
    }
    if(!dn || !Array.isArray(dn.cuenta) || !dn.cuenta.some(c => c && c.eq)) return dn;
    const cuenta = [];
    dn.cuenta.forEach(c => {
      if(!(c && c.eq)) return cuenta.push(c);
      const ant = cuenta[cuenta.length - 1];
      if(ant && ant.eqJunto) ant.v = _num(ant.v) + _num(c.v);
      else cuenta.push({s: '+', txt: 'otros modificadores', v: _num(c.v), eqJunto: 1});
    });
    return {...dn, cuenta};
  }
  const eqTapar = d => !!(d && d.atacante && typeof Combatiente !== 'undefined' && Combatiente.verResDe && !Combatiente.verResDe(soyGM(), d.atacante.tipo));
  const eqTaparMesa = d => !!(d && d.atacante && d.atacante.tipo === 'creep');
  const resTapar = d => !!(d && d.defensor && typeof Combatiente !== 'undefined' && Combatiente.verResDe && !Combatiente.verResDe(soyGM(), d.defensor.tipo));
  /* 🧮 La vista previa de la cuenta (2026-11-04): una por duelo y tirada de daño (si cambia el daño, el crítico o la Defensa a mano, se vuelve a pedir).
     Solo en la pantalla que puede aplicarlo (el defensor o el GM) y si el mapa da el gancho; si no, el cuadro queda como antes. */
  const previas = new Map();
  function previaDe(d){
    if(!cfgEscuchar || typeof cfgEscuchar.previa !== 'function' || !d || !d.dano || !(esMio(d.defensor) || soyGM())) return null;
    const dn = d.dano, clave = [d.id, dn.crudo, (dn.rolls || []).join('.'), d.crit && d.crit.mult, d.resultado, dn.defensaManual, dn.magico && dn.magico.total, dn.salvaje && dn.salvaje.d].join('|');
    let p = previas.get(d.id);
    if(p && p.clave === clave) return p;
    p = {clave, listo: false, dato: null};
    previas.set(d.id, p);
    Promise.resolve().then(() => cfgEscuchar.previa(d)).then(x => { p.dato = x || null; }).catch(err => { console.error('La vista previa del daño:', err); p.dato = null; })
      .finally(() => { p.listo = true; if(previas.get(d.id) === p && actual && actual.dato && actual.dato.id === d.id) dibujar(); });
    return p;
  }
  const cuentaTxt = dn => {
    if(!tieneCuenta(dn)) return '';
    let t = '';
    dn.cuenta.forEach((c, i) => {
      const v = c.v === undefined ? null : _num(c.v);
      if(i === 0){ t = `${_fmt(v)}`; return; }
      if(c.s === '−' && c.oculto) t += ` ${c.neg ? '+' : '−'} ${c.txt}`;   // 🔥 (P297) la resistencia, sin el número
      else if(c.s === '−' && v) t += ` ${v < 0 ? '+' : '−'} ${c.txt} ${_fmt(Math.abs(v))}`;
      else if(c.s === '+' && v) t += ` + ${c.txt} ${_fmt(v)}`;
      else if(c.s === '×') t += ` ×${_fmt(v)}`;
      else if(c.s === '÷') t += ` ÷${_fmt(v)}`;
      else if(c.f) t += ` = ${_fmt(v)} a la vida`;
      else if(c.s === '' && c.txt) t += ` (${c.txt})`;
    });
    return t;
  };
  /* 🔥 El daño del arma especial (ácido, fuego…), adentro de la cuenta (2026-11-04, dueño: «el daño del arma especial debería mostrarse en la ecuación
     general del daño»): lo que entró del golpe pasa a ser un subtotal, se suma el elemental (con su resistencia o su × si los tuvo) y el final es el total. */
  const cuentaConMag = dn => {
    if(!magJunto(dn) || dn.invulnerable) return dn.cuenta;
    const filas = [];
    dn.cuenta.forEach(c => {
      if(!c.f) return filas.push(c);
      const ant = filas[filas.length - 1];   // «pasa la Defensa 8» y «del golpe, a la vida 8» dicen lo mismo: queda uno
      if(ant && ant.s === '=' && _num(ant.v) === _num(c.v)) filas[filas.length - 1] = {...ant, txt: `${ant.txt} (del golpe, a la vida)`};
      else filas.push({s: '=', txt: 'del golpe, a la vida', v: c.v});
    });
    magYa(dn.magico).forEach(m => {   // cada elemento, por su lado (N15)
      const tipo = String(m.tipo || '').toLowerCase(), tot = _num(m.total), rec = entroDn(m), mas = m.mas || [];
      filas.push({s: '+', txt: `${magIcono(m.tipo)} ${magTitulo(m.tipo)}`, v: tot, nota: `${m.formula || ''}${magMult(m)} · directo: no lo frena la Defensa`.replace(/^ · /, '')});
      mas.forEach(x => filas.push({s: '+', txt: x.txt, v: x.v}));
      if(rec !== tot || mas.length || _num(m.mult) > 1 || m.resEl || m.frenos || _num(m.salvajeMult) > 1) filas.push({s: '=', txt: `el ${tipo}, a la vida`, v: rec, nota: [_num(m.mult) > 1 ? `×${String(_num(m.mult)).replace('.', ',')}, para arriba` : '',
        _num(m.salvajeMult) > 1 ? `🔮 ${m.salvajeNombre || 'Orbe salvaje'} ×${_fmt(m.salvajeMult)}` : '', m.resEl ? `− ${m.resEl}` : '', m.frenos ? `− ${m.frenos}` : ''].filter(Boolean).join(' · ')});
    });
    filas.push({s: '=', txt: 'entra a la vida', v: entroDn(dn) + entroDn(dn.magico), f: 1});
    return filas;
  };
  function cuentaHtml(dn){
    if(!tieneCuenta(dn)) return '';
    const filas = cuentaConMag(dn).map(c => {
      const v = c.v === undefined ? null : _num(c.v);
      const signo = c.s === '−' && (v < 0 || c.neg) ? '+' : c.s;
      const val = v === null ? '' : c.s === '×' ? '×' + _fmt(v) : c.s === '÷' ? '÷' + _fmt(v) : _fmt(Math.abs(v));
      const cls = c.f ? 'final' : c.s === '=' ? 'sub' : c.s === '−' ? 'resta' : c.s === '+' ? 'suma' : c.s === '' && v === null ? 'nota' : '';
      return `<div class="duelo-cuenta-fila ${cls}"><span class="s">${signo === '×' || signo === '÷' ? '' : _esc(signo)}</span><span class="t">${_esc(c.txt)}${c.nota ? `<small>${_esc(c.nota)}</small>` : ''}</span><span class="v">${val}</span></div>`;
    }).join('');
    return `<div class="duelo-cuenta"><div class="duelo-cuenta-tit">🧮 La cuenta del daño</div>${filas}</div>`;
  }
  const defTxt = dn => _num(dn.perfora) ? `Defensa ${_num(dn.defensa)} (pasa${_num(dn.perfora) > 1 ? 'n' : ''} ${_num(dn.perfora)} por la Perfora)` : `Defensa ${_num(dn.defensa)}`;
  const magTitulo = tipo => esAdjMag(tipo) && !/ y /.test(String(tipo)) ? `Daño ${adjMag(tipo)}` : `Daño de ${tipo}`;
  // El ícono y el «× 1,5» del daño elemental de un arma (2026-10-23, probando el PdG a mano con el Arma ígnea: salía ⚡ en el fuego y «3 → recibió 5» sin explicar).
  const magIcono = tipo => ({fuego: '🔥', hielo: '❄️', rayo: '⚡', toxico: '☠️', acido: '🧪', luz: '☀️', siniestro: '🌑'})[typeof Combatiente !== 'undefined' && Combatiente.elementoDe ? Combatiente.elementoDe(tipo) : ''] || '✨';
  const magMult = m => _num(m && m.mult) > 1 ? ` × ${String(_num(m.mult)).replace('.', ',')}` : '';
  // 🔥 (2026-11-04) El elemental del arma junto al golpe, en una línea: solo si ya se aplicó con su vida de antes y después.
  const magJunto = dn => !!(dn && dn.magico && dn.magico.recibido !== undefined && dn.magico.hpDespues !== undefined);
  /* ❤ La Vida extra se muestra como vida (dueño, 2026-11-18: «tiene que decir que entró 4 de daño, tu vida pasó de X a Y, y el resultado final Y/(tu
     máximo real)… Bizzante debería mostrar 100/35»): lo que entró cuenta lo que se llevó la Vida extra (`vidaAbs`) y la vida se muestra con la extra
     encima, sobre el máximo real (`extraAntes`, `extraDespues`, `hpMax`, los arma el mapa: js/13, resolverGolpe en js/10). */
  const entroDn = x => _num(x && x.recibido) + _num(x && x.vidaAbs);
  const vidaDn = (hp, extra, max) => { const t = Math.max(0, _num(hp) + Math.max(0, _num(extra))); return _num(max) > 0 ? `${_fmt(t)}/${_fmt(max)}` : _fmt(t); };
  const vidaAntesDn = x => vidaDn(x.hpAntes, x.extraAntes, x.hpMax);
  const vidaFinDn = x => magJunto(x) && !x.invulnerable ? vidaDn(x.magico.hpDespues, x.magico.extraDespues !== undefined ? x.magico.extraDespues : x.extraDespues, x.magico.hpMax || x.hpMax) : vidaDn(x.hpDespues, x.extraDespues, x.hpMax);
  const vidaCambioDn = x => `${vidaAntesDn(x)} → ${vidaFinDn(x)}`;
  // 🏹 La flecha gastada (la copia del ítem, en texto) y el No2 que cobró: si el duelo se cancela antes de tirar, vuelve (devolverSiToca).
  const flechaVuelve = v => {
    if(!v || !v.item || typeof v.item !== 'object') return {};
    let item = '';
    try{ item = JSON.stringify(v.item); }catch(err){ return {}; }
    return item.length <= 6000 ? {vuelve: {item, no2: Math.max(0, Math.min(20, Math.round(_num(v.no2))))}} : {};
  };
  const limpiarEfectosFlecha = lista => (Array.isArray(lista) ? lista : []).filter(e => e && e.nombre).slice(0, 6).map(e => {
    const o = {nombre: txtCorto(e.nombre, 40), caras: Math.max(1, Math.round(_num(e.caras)) || 1), exitos: Math.max(1, Math.round(_num(e.exitos)) || 1), dado: txtCorto(e.dado, 20), detalle: txtCorto(e.detalle, 200)};
    if(_num(e.stacks) > 0) o.stacks = Math.round(_num(e.stacks));
    if(_num(e.turnos) > 0) o.turnos = Math.round(_num(e.turnos));
    if(e.danoMagico) o.danoMagico = true;
    if(e.soloCritico) o.soloCritico = true;
    if(typeof e.requiereDano === 'boolean') o.requiereDano = e.requiereDano;   // la envenenada: su veneno entra aunque la armadura pare el golpe
    const sp = e.spec && e.spec.nombre ? limpiarSpec(e.spec) : null;
    if(sp) o.spec = sp;
    return o;
  });
  const tiroTxt = t => [t.pdg ? `${t.pdg > 0 ? '+' : '−'}${_fmt(Math.abs(t.pdg))} PdG` : '', t.crit ? `Crítico frecuente +${_fmt(t.crit)}` : '', t.critpot ? `Crítico potente +${_fmt(t.critpot)}` : '',
    t.fijo ? `${t.fijo > 0 ? '+' : '−'}${_fmt(Math.abs(t.fijo))} de daño` : '', t.dado ? `+${t.dado} de daño` : '', t.ignora ? `ignora ${_fmt(t.ignora)} de Resistencia a crítico` : ''].filter(Boolean).join(', ');
  /* ↩ Lo que cobró una habilidad antes de su duelo (P233, dueño 2026-10-29: «me parece bien que preguntes si se cobra o no»). La pantalla que la
     ejecuta lo anota (`pagoHab(ref, {habId, nombre, no2, sp, hp, cd})`, cd = el cooldown que tenía antes, o −1 si no cambió) y el duelo que crea
     enseguida lo lleva (`ataque.pagoHab`): si se cancela y no cuenta, quien maneja al atacante lo devuelve (gancho `devolverHab`). */
  const pagosHab = new Map();
  function pagoHab(ref, pago){ if(!ref) return; if(pago) pagosHab.set(String(ref), {...pago, cuando: Date.now()}); else pagosHab.delete(String(ref)); }
  // ↩ Lo cobrado que todavía no llevó ningún duelo (se canceló la elección del objetivo, 2026-11-04): lo devuelve y lo borra; null si no hay o es viejo.
  function pagoHabTomar(ref, maxMs){ if(!ref) return null; const p = pagosHab.get(String(ref)); pagosHab.delete(String(ref)); return p && Date.now() - _num(p.cuando) <= (maxMs || 10 * 60000) ? p : null; }
  const pagoHabTxt = p => [_num(p.no2) > 0 ? `${_fmt(_num(p.no2))} No2` : '', _num(p.sp) > 0 ? `${_fmt(_num(p.sp))} SP` : '', _num(p.hp) > 0 ? `${_fmt(_num(p.hp))} de vida` : '',
    _num(p.cd) >= 0 ? 'su cooldown' : '', _num(p.ataque) > 0 ? 'su ataque del turno' : ''].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' y $1');   // ⚔ (2026-11-29) la que cuesta «como un ataque»
  // tokDef = un token del mapa ({id, nombre, tipo, fichaId, duenoUid}); miTokenId = el token del atacante (o ''); contraDe = id del duelo que se contraataca.
  async function crear(cfg, tokDef, miTokenId, contraDe){
    const ctlYo = cfg.yo.control || (cfg.yo.tipo === 'creep' && cfgEscuchar.creepControl ? cfgEscuchar.creepControl(cfg.yo.ref) : '');   // 🧠 Control Mental (P476)
    // 📦 Un token suelto (un objeto, 2026-11-25): sin vida no se lo puede atacar (la última puerta: los caminos que eligen objetivo ya no lo ofrecen);
    // con vida, el duelo lo lleva marcado (`defensor.objeto`): contra un objeto no hay crítico (P306 b). El mapa da el token completo
    // (`window.dueloTokenDe`, vtt-hexgrid/js/13); fuera del mapa, `tokDef` ya es el documento entero (tokensDelMapa).
    const TA = typeof TokensAuto !== 'undefined' ? TokensAuto : null;
    let tokObj = tokDef;
    try{ if(typeof window !== 'undefined' && typeof window.dueloTokenDe === 'function') tokObj = window.dueloTokenDe(tokDef) || tokDef; }catch(e){ tokObj = tokDef; }
    const esObjeto = !!(TA && TA.sueltoVida(tokObj));
    if(TA && tokObj && tokObj.id && TA.sueltoSinVida(tokObj) && (!cfg.ataque.hab || cfg.ataque.hab.objetivo !== 'uno mismo')){
      const e = new Error(TA.SIN_VIDA_TXT(String(tokObj.nombre || tokDef.nombre || ''))); e.code = 'sin-vida'; throw e;
    }
    const hab = limpiarHab(cfg.ataque.hab);
    const invDe = esRefInvocacion(tokDef.fichaId) ? String(await duenoInvNombre(tokDef.fichaId)).slice(0, 40) : '';
    const textoAtq = txtCorto((hab && hab.detalle) || cfg.ataque.habDetalle || cfg.ataque.armaDetalle || '', 600);   // 📜 el recuadro de la izquierda (2026-10-15)
    const inicial = {
      estado: 'esperando', fase: 'contacto',
      atacante: {ref: String(cfg.yo.ref), tipo: cfg.yo.tipo, nombre: String(cfg.yo.nombre || '').slice(0, 40), uid: cfg.yo.uid || yo(), tokenId: miTokenId || '', ...(ctlYo ? {control: String(ctlYo).slice(0, 80)} : {})},   // 🧠 un creep con Control Mental: su lado lo maneja quien lo controla (P476)
      defensor: {ref: String(tokDef.fichaId || ''), tipo: tokDef.tipo, nombre: String(tokDef.nombre || '').slice(0, 40), uid: String(tokDef.duenoUid || ''), tokenId: tokDef.id, ...(esObjeto ? {objeto: true} : {}), ...(invDe ? {invDe} : {})},   // 🐝 «invocación de …» (tipoTxt)
      ataque: hab ? {tipo: 'habilidad', armaId: '', armaNombre: hab.nombre, tipoDado: _num(hab.critTipo), rango: true,
          ...(cfg.ataque.secundario ? {secundario: true} : {}),   // 🌵🪞 ni Espinas ni Espejo (un daño que no es un golpe: tanda 2 de docs/auditoria-tiradas.md)
          ...(cfg.ataque.danoSuelto ? {danoSuelto: true} : {})}   // 🎲 un daño suelto (la Varita inestable, el virote que estalla, la mordida; 2026-11-10): sin los bonos de quien lo «causa» (Botella, anillos, Orbe salvaje, Sed de sangre)
        : cfg.ataque.tipo === 'habilidad-arma' ? {tipo: 'habilidad-arma', habNombre: txtCorto(cfg.ataque.habNombre, 60), armaId: String(cfg.ataque.armaId || ''), armaNombre: String(cfg.ataque.armaNombre || '').slice(0, 60), tipoDado: _num(cfg.ataque.tipoDado), rango: !!cfg.ataque.rango,
          sinParry: !!cfg.ataque.sinParry, mods: {pdg: _num(cfg.ataque.mods && cfg.ataque.mods.pdg), fuerza: _num(cfg.ataque.mods && cfg.ataque.mods.fuerza), dados: Math.max(0, Math.round(_num(cfg.ataque.mods && cfg.ataque.mods.dados))), fijo: _num(cfg.ataque.mods && cfg.ataque.mods.fijo), ignoraResistCrit: Math.max(0, Math.round(_num(cfg.ataque.mods && cfg.ataque.mods.ignoraResistCrit))),
            critBono: Math.max(0, Math.round(_num(cfg.ataque.mods && cfg.ataque.mods.critBono))), critpotBono: Math.max(0, Math.round(_num(cfg.ataque.mods && cfg.ataque.mods.critpotBono))),
            ...(cfg.ataque.mods && /^\d{1,2}d\d{1,3}$/i.test(String(cfg.ataque.mods.dadoExtra || '')) ? {dadoExtra: String(cfg.ataque.mods.dadoExtra).toLowerCase()} : {})}, efectos: limpiarEfectos(cfg.ataque.efectos),
          ...(cfg.ataque.terminaTurno ? {terminaTurno: true} : {}), ...(cfg.ataque.soloCritico ? {soloCritico: true} : {}),   // Degollar: al resolverse, el mapa del GM le termina el turno
          // ⚔🛡 El Choque pesado (2026-10-27, vtt-hexgrid/js/78): lo que hace el mapa al resolverse (el Dos al hilo, Arrastrar, el derribo de la Carga) y el escudo con que pega.
          ...(cfg.ataque.sien ? {sien: true} : {}),   // 🔨 Golpe en la sien (2026-11-10, vtt-hexgrid/js/78)
          ...(cfg.ataque.repite ? {repite: true} : {}),   // 🐛 Doble mordida (2026-12-11, vtt-hexgrid/js/78)
          ...(cfg.ataque.sigue ? {sigue: true} : {}), ...(_num(cfg.ataque.arrastra) > 0 ? {arrastra: Math.min(5, Math.round(_num(cfg.ataque.arrastra)))} : {}), ...(_num(cfg.ataque.deseq) > 0 ? {deseq: Math.min(6, Math.round(_num(cfg.ataque.deseq)))} : {}),
          ...(_num(cfg.ataque.derriba) > 0 ? {derriba: Math.min(8, Math.round(_num(cfg.ataque.derriba)))} : {}),
          ...(cfg.ataque.escudoGolpe ? {escudoGolpe: {nombre: txtCorto(cfg.ataque.escudoGolpe.nombre, 60), peso: Math.max(0, Math.min(20, Math.round(_num(cfg.ataque.escudoGolpe.peso))))}} : {}),
          // Proyectil perforante (2026-10-13): `perforante` = al terminar, el mapa de quien disparó sigue al que está detrás (js/42);
          // `sinEfectos` = ese segundo golpe, sin los efectos especiales (ni del arma, ni de la flecha, ni del crítico).
          ...(cfg.ataque.perforante ? {perforante: Math.max(1, Math.round(_num(cfg.ataque.perforante)) || 1)} : {}), ...(cfg.ataque.perfVia ? {perfVia: cfg.ataque.perfVia, habPerfNombre: String(cfg.ataque.habPerfNombre || '')} : {}), ...(cfg.ataque.sinEfectos ? {sinEfectos: true} : {}),
          ...(cfg.ataque.secundario ? {secundario: true} : {}),   // 🌵🪞 el rebote o el que siguió de largo: ni Espinas ni Espejo (dueño, 2026-11-08)
          ...(cfg.ataque.armaCreepId ? {armaCreepId: String(cfg.ataque.armaCreepId).slice(0, 80)} : {}),   // ⚔⚔ con cuál de sus dos armas ataca el creep (2026-11-03)
          ...(_num(cfg.ataque.rafaga) > 1 ? {rafaga: Math.min(3, Math.round(_num(cfg.ataque.rafaga)))} : {}),   // 🗡 Ráfaga de cortes (2026-10-21)
          ...(cfg.ataque.efectosNota ? {efectosNota: txtCorto(cfg.ataque.efectosNota, 200)} : {}),
          // ⚡ Critical Matters (2026-09-29): efectos/nota que solo cuentan si el golpe es crítico (ver
          // entrarCritico/efectosHtml) — mismo saneo que los de siempre, adentro de un campo aparte.
          ...(cfg.ataque.critico ? {critico: {
            ...(cfg.ataque.critico.efectos && cfg.ataque.critico.efectos.length ? {efectos: limpiarEfectos(cfg.ataque.critico.efectos)} : {}),
            ...(cfg.ataque.critico.efectosNota ? {efectosNota: txtCorto(cfg.ataque.critico.efectosNota, 200)} : {}),
          }} : {})}
        : {tipo: cfg.ataque.tipo, armaId: String(cfg.ataque.armaId || ''), armaNombre: String(cfg.ataque.armaNombre || '').slice(0, 60), tipoDado: _num(cfg.ataque.tipoDado), rango: !!cfg.ataque.rango, ...(cfg.ataque.fueraTurno ? {fueraTurno: true} : {}), ...(cfg.ataque.tipo === 'contra' && cfg.ataque.contraHab ? {contraHab: true} : {}),
          ...(cfg.ataque.armaCreepId ? {armaCreepId: String(cfg.ataque.armaCreepId).slice(0, 80)} : {})},   // ⚔ el contraataque de un creep con su otra arma (2026-11-27)
      defensa: null, pdg: null, eva: null, fuerza: null, bloqueo: null, contacto: null, bloq: null, empate: null, resultado: null, critDatos: null, crit: null, dano: null, efectos: null, contra: null,
      contraDe: contraDe || '',
      creadoPor: yo(),
      creado: firebase.firestore.FieldValue.serverTimestamp(),
    };
    if(textoAtq && inicial.ataque) inicial.ataque.texto = textoAtq;
    { const ph = pagosHab.get(String(cfg.yo.ref)), nomDuelo = String((hab && hab.nombre) || cfg.ataque.habNombre || '');   // ↩ lo que ya cobró la habilidad (P233)
      if(ph && inicial.ataque && (hab || cfg.ataque.tipo === 'habilidad-arma') && Date.now() - ph.cuando < 600000 && (!ph.nombre || nomDuelo.startsWith(String(ph.nombre)))){
        pagosHab.delete(String(cfg.yo.ref));
        const n = v => Math.max(0, Math.min(99, Math.round(_num(v))));
        inicial.ataque.pagoHab = {habId: txtCorto(ph.habId, 40), nombre: txtCorto(ph.nombre, 60), no2: n(ph.no2), sp: n(ph.sp), hp: n(ph.hp), cd: _num(ph.cd) >= 0 ? n(ph.cd) : -1, ...(_num(ph.ataque) > 0 ? {ataque: 1, armaId: txtCorto(ph.armaId || '', 60)} : {})};
      } }
    // 🤺 Con un arma natural (garras, colmillos): no se le puede desarmar (dueño, 2026-10-22); lo dice la pantalla que crea el duelo (js/62).
    try{ if(!hab && inicial.ataque && typeof window.dueloArmaNatural === 'function' && await window.dueloArmaNatural(cfg.yo, cfg.ataque)) inicial.ataque.natural = true; }catch(e){}   // (una invocación: se lee su ficha)
    // Hechizo de área (dicho por el dueño, 2026-09-27): el casteador tira su PdG.Esp/PdG UNA SOLA VEZ para toda la
    // cascada; cada objetivo tira su Evasión individualmente contra esa MISMA tirada. `cfg.pdgCompartido` (la tirada
    // ya resuelta del primer objetivo) llega precargada acá, así que este sub-duelo arranca con el contacto ya
    // "medio hecho" — nada más pide la Evasión de este objetivo (mismo camino que cuando un lado tira antes que el otro).
    if(cfg.pdgCompartido) inicial.pdg = limpiarTiro(sinCarancho(cfg.pdgCompartido));   // (sin el Ojo de carancho del primero: cada objetivo suma el suyo, más abajo)
    // 🎯 Con la misma tirada viaja el crítico de quien ataca (2026-11-09, cola de pruebas 9: la Flecha que atraviesa perdía el Ojo crítico en el
    // segundo objetivo, porque el Crítico frecuente/potente lo anota el atacante al tirar el PdG y acá no se vuelve a tirar). La Resistencia a crítico
    // es del nuevo defensor: esa no se copia.
    if(cfg.pdgCompartido && cfg.critCompartido && typeof cfg.critCompartido === 'object'){
      const cc = {}; for(const [k, v] of Object.entries(cfg.critCompartido)) if(k !== 'resistencia' && Number.isFinite(Number(v))) cc[k] = Math.max(-20, Math.min(20, Math.round(Number(v))));
      if(Object.keys(cc).length) inicial.critDatos = cc;
    }
    // Embestida (piernas, 2026-10-06): el mapa la calcula (`cfg.embestida`, PdG) y se suma al PdG al guardarlo, como por la espalda.
    if(_num(cfg.embestida) > 0 && !hab) inicial.ataque.embestida = Math.min(10, Math.round(_num(cfg.embestida)));
    // 🐝 Táctica de enjambre (2026-11-20, dueño: «+1 a la pdg por cada aliado adyacente»): solo los ataques con arma (también el contraataque y el de
    // oportunidad: todos nacen acá). Lo calcula el mapa (`enjambreDeToken`, vtt-hexgrid/js/65) con el token de quien ataca, en este momento; se suma al
    // PdG al guardarlo, como la embestida. Con la tirada compartida (el tiro que sigue de largo) ya viene sumado. Fuera del mapa no hay función: no suma.
    if(!hab && !cfg.pdgCompartido && !cfg.ataque.danoSuelto){
      let enj = cfg.enjambre;
      if(enj === undefined && miTokenId && typeof enjambreDeToken === 'function'){ try{ enj = enjambreDeToken(miTokenId); }catch(err){ console.error('No se pudo contar el enjambre:', err); } }
      if(enj && _num(enj.pdg) > 0) inicial.ataque.enjambre = {pdg: Math.min(30, Math.round(_num(enj.pdg))), n: Math.min(30, Math.max(1, Math.round(_num(enj.n))))};
    }
    // 🛡 Aguante de trinchera (2026-11-20, dueño: «+1 la defensa y +1 la defensa especial por cada enemigo adyacente»): la pasiva de quien DEFIENDE. El
    // mapa la cuenta (`trincheraDeToken`, vtt-hexgrid/js/65) y acá queda solo para decirlo en el cuadro: la suma la hace el mapa al aplicar el daño (js/10),
    // contando de nuevo en ese momento. Si esta pantalla no puede saberlo (un jugador contra un creep), no se dice acá: sale en la cuenta del daño.
    if(tokDef && tokDef.id && typeof trincheraDeToken === 'function' && (!hab || hab.dano) && !cfg.ataque.danoSuelto){
      try{ const tr = trincheraDeToken(tokDef.id, miTokenId); if(tr && _num(tr.def) > 0) inicial.ataque.trinchera = {def: Math.min(30, Math.round(_num(tr.def))), n: Math.min(30, Math.max(1, Math.round(_num(tr.n))))}; }
      catch(err){ console.error('No se pudo contar el Aguante de trinchera:', err); }
    }
    // Anillos (2026-10-06): Pulso quieto / Foco (`quieto`, al PdG o al PdG.Esp de quien ataca) y Primera sangre (`primeraSangre`, al daño si pega).
    if(_num(cfg.quieto) > 0) inicial.ataque.quieto = Math.min(10, Math.round(_num(cfg.quieto)));
    if(_num(cfg.quietoDano) > 0) inicial.ataque.quietoDano = Math.min(10, Math.round(_num(cfg.quietoDano)));   // 💍 los Buenos de Puntería Certera (daño) y Foco Arcano (Ef.Esp)
    if(cfg.quietoQue) inicial.ataque.quietoQue = txtCorto(cfg.quietoQue, 40);   // 🧘 qué lo da: «foco», «concentración» o las dos (P485)
    if(cfg.quietoNo) inicial.ataque.quietoNo = txtCorto(cfg.quietoNo, 200);   // 🎯 lo de «no te moviste» que NO suma y por qué (P271: «es la ronda 1 del combate…»)
    if(_num(cfg.primeraSangre) > 0 && !hab) inicial.ataque.primeraSangre = Math.min(10, Math.round(_num(cfg.primeraSangre)));
    // El bono del tiro (2026-10-09, arcos; docs/rework-armas-rango.md): lo calcula el mapa al elegir el objetivo — la distancia ideal del arco
    // (PdG, Crítico frecuente / potente, daño fijo, ignora Resistencia) y el tiro alto (PdG −2). `motivo` es lo que se lee («distancia ideal»).
    // Perfora N del arma (2026-10-10, las ballestas): viaja en el ataque; el mapa la suma a la de la flecha o el virote al aplicar el daño.
    if(_num(cfg.ataque.perfora) > 0 && !hab){
      // Una ráfaga (2026-10-21, dueño: «perfora cada uno de los golpes»): cada corte asegura su Perfora, así que pasan al menos N × cortes.
      const rf = Math.max(1, Math.min(3, Math.round(_num(cfg.ataque.rafaga)) || 1)), pc = Math.min(5, Math.round(_num(cfg.ataque.perfora)));
      inicial.ataque.perfora = Math.min(15, pc * rf);
      if(rf > 1) inicial.ataque.perforaCorte = pc;
    }
    if(cfg.ataque.maestria && !hab) inicial.ataque.maestria = txtCorto(cfg.ataque.maestria, 160);   // ⚔ lo que le suman las maestrías a este ataque, en palabras (2026-11-20; los números ya van en las tiradas)
    if(_num(cfg.espaldaPdg) > 0 && _num(cfg.ataque.espaldaMas) > 0 && !hab && !cfg.espalda) inicial.ataque.espaldaMas = Math.min(3, Math.round(_num(cfg.ataque.espaldaMas)));   // (ya viene adentro de espaldaPdg: es para decirlo)
    if(_num(cfg.ataque.alejarse) > 0 && !hab) inicial.ataque.alejarse = Math.min(4, Math.round(_num(cfg.ataque.alejarse)));   // 💨 Picar y alejarse (2026-10-21)
    if(cfg.ataque.atraviesaEscudos && !hab) inicial.ataque.atraviesaEscudos = true;
    if(cfg.ataque.cambiaLugar && !hab) inicial.ataque.cambiaLugar = true;   // 🔄 Cambiar de lugar (2026-11-07): si pega, el mapa del GM los cambia de lugar (vtt-hexgrid/js/107)
    if(Array.isArray(cfg.ataque.rompeEscudo) && cfg.ataque.rompeEscudo.length && !hab)   // 🛡 Romper armadura del arma de rango: si lo paran con un escudo (el mapa, js/26)
      inicial.ataque.rompeEscudo = cfg.ataque.rompeEscudo.slice(0, 3).map(e => ({nombre: txtCorto(e.nombre || 'Rompe armadura', 40), caras: Math.max(1, Math.min(20, Math.round(_num(e.caras)) || 1)), exitos: Math.max(1, Math.min(20, Math.round(_num(e.exitos)) || 1)), stacks: Math.max(1, Math.min(5, Math.round(_num(e.stacks)) || 1))}));
    if(cfg.ataque.puntaDiamante && !hab) inicial.ataque.puntaDiamante = true;   // contra Defensa 10 o más, Perfora +2 (el mapa, 2026-10-11)
    if(cfg.ataque.remachadora && !hab) inicial.ataque.remachadora = true;   // golpes seguidos al mismo blanco, Perfora +1 cada uno (el mapa del GM)   // si lo paran con escudo, el escudo se abolla (el mapa, js/26)
    const tiro = cfg.tiro && !hab ? limpiarTiroBono(cfg.tiro) : null;
    if(tiro) inicial.ataque.tiro = tiro;
    // 🏹 La flecha especial del disparo (2026-10-09): sus efectos al golpear (siempre, sin %) se suman a los del arco al tirar el daño, y su
    // Perfora (N puntos del golpe pasan siempre la Defensa) lo aplica el mapa con el daño. Sus bonos de PdG / crítico ya vienen en `tiro`.
    if(cfg.flecha && !hab && cfg.flecha.nombre) inicial.ataque.flecha = {nombre: txtCorto(cfg.flecha.nombre, 60), efectos: limpiarEfectosFlecha(cfg.flecha.efectos),
      ...(_num(cfg.flecha.perfora) > 0 ? {perfora: Math.min(5, Math.round(_num(cfg.flecha.perfora)))} : {}),
      // Lo que hace en el mapa (2026-10-10, virotes): humo, luz, explota (el dado de fuego), clava (contra una pared detrás), rebota (si falla).
      ...(cfg.flecha.humo ? {humo: true} : {}), ...(cfg.flecha.luz ? {luz: true} : {}), ...(cfg.flecha.explota ? {explota: txtCorto(cfg.flecha.explota, 12)} : {}),
      ...(cfg.flecha.clava ? {clava: true} : {}), ...(cfg.flecha.rebota ? {rebota: true} : {}),
      ...(cfg.flecha.recuperable ? {recuperable: true} : {}), ...(cfg.flecha.sinDano ? {sinDano: true} : {}),   // virote recuperable (el arma) y el de red (2026-10-11)
      ...flechaVuelve(cfg.flecha.vuelve),   // la flecha gastada y su No2, por si el duelo se cancela (2026-10-28)
      // ⚡ El salto (relámpago, tormenta): a cuántos más salta, si lleva el daño eléctrico (la mitad cada vez) y el % de Parálisis de cada salto.
      ...(cfg.flecha.salto ? {salto: {saltos: Math.min(4, Math.max(1, Math.round(_num(cfg.flecha.salto.saltos)) || 1)), dano: !!cfg.flecha.salto.dano,
        paralisis: (Array.isArray(cfg.flecha.salto.paralisis) ? cfg.flecha.salto.paralisis : []).slice(0, 4).map(v => Math.min(100, Math.max(0, Math.round(_num(v)))))}} : {})};
    if(cfg.espalda && !hab){
      inicial.ataque.porLaEspalda = true;
      const be = limpiarEspalda(cfg.ataque.espalda);
      if(be) inicial.ataque.espalda = be;
    }
    // 🗡 Ataque por la espalda, regla general (2026-10-15, dueño: «simplemente es un +1 a la pdg»; Pasos silenciosos, +1 más): lo calcula el mapa
    // (quien ataca está en la cuña ciega del defensor, sin hacer falta sigilo) y se suma al PdG al guardarlo, junto con el bono del arma si hay.
    // 😱 Miedo / Pánico (2026-10-18; −2 desde el 2026-11-01): quien ataca le tiene miedo al defensor: −N PdG (o PdG.Esp) y −N al daño (común o especial), con arma o con habilidad.
    if(_num(cfg.miedo) > 0) inicial.ataque.miedo = Math.min(3, Math.round(_num(cfg.miedo)));
    if(_num(cfg.miedo) > 0 && cfg.malviaje) inicial.ataque.malviaje = true;   // 🌺 el −N viene del Malviaje de floripondio: «malviajando» (2026-11-03)
    if(_num(cfg.mosquitos) > 0 && (!hab || (hab.tira && ['pdg', 'pdgmg'].includes(hab.tira.stat)))) inicial.ataque.mosquitos = Math.min(3, Math.round(_num(cfg.mosquitos)));   // 🦟 ataca desde adentro de una Nube de mosquitos rival (2026-12-07): −N al PdG
    if(_num(cfg.presa) > 0) inicial.ataque.presa = Math.min(5, Math.round(_num(cfg.presa)));   // 🎯 el defensor es la Presa (2026-10-21): +2 al daño
    // 🚩 Bajo el estandarte (2026-10-24, el Estandarte de guerra del Support; lo calcula el mapa, vtt-hexgrid/js/73): +N al PdG (o PdG.Esp) y +N al daño.
    if(cfg.estandarte && (_num(cfg.estandarte.pdg) > 0 || _num(cfg.estandarte.dano) > 0)) inicial.ataque.estandarte = {pdg: Math.min(10, Math.max(0, Math.round(_num(cfg.estandarte.pdg)))), dano: Math.min(20, Math.max(0, Math.round(_num(cfg.estandarte.dano))))};
    // 🦅 Ojo de carancho (2026-11-07): el defensor tiene algún estado malo y quien ataca tiene la pasiva: +N al PdG o al PdG.Esp (lo calcula el mapa; con el arma o con una habilidad que tire cualquiera de los dos; dueño, 2026-11-07: «armas y hechizos»).
    if(_num(cfg.carancho) > 0 && (!hab || (hab.tira && ['pdg', 'pdgmg'].includes(hab.tira.stat)))) inicial.ataque.carancho = Math.min(3, Math.round(_num(cfg.carancho)));
    // 💀 Huele la muerte (2026-12-17, el Cóndor maldito): el defensor tiene la mitad de la vida o menos: +N solo a la PdG.Esp (lo calcula el mapa).
    if(_num(cfg.huele) > 0 && hab && hab.tira && hab.tira.stat === 'pdgmg') inicial.ataque.huele = Math.min(5, Math.round(_num(cfg.huele)));
    if(inicial.pdg && _num(inicial.ataque.huele) > 0){ const k = inicial.ataque.huele, p0 = inicial.pdg; inicial.pdg = {...p0, total: p0.total + k, mod: p0.mod + k, formula: `${p0.formula} +${k} Huele la muerte`.slice(0, 90)}; }
    if(inicial.pdg && _num(inicial.ataque.carancho) > 0){ const k = inicial.ataque.carancho, p0 = inicial.pdg; inicial.pdg = {...p0, total: p0.total + k, mod: p0.mod + k, formula: `${p0.formula} +${k} Ojo de carancho`.slice(0, 90)}; }   // la tirada compartida de un área, contra este objetivo
    if(_num(cfg.espaldaPdg) > 0 && !hab){ inicial.ataque.porLaEspalda = true; inicial.ataque.espaldaPdg = Math.min(5, Math.round(_num(cfg.espaldaPdg))); if(cfg.pasoLigero) inicial.ataque.pasoLigero = true; }   // 🥷 (2026-12-09) para decir cuánto es del Paso ligero
    // 🐈‍⬛ Sobre alguien de su mismo bando (personajes con personajes, creeps con creeps), sin tirada (Echar la mufa, 2026-11-05).
    if(hab && hab.aliadoDirecto && (inicial.atacante.tipo === 'creep') === (inicial.defensor.tipo === 'creep')) hab.sinOposicion = true;
    if(hab){
      inicial.hab = hab;   // (la regla de Firestore tiene que conocer el campo `hab`)
      if(hab.soloDodge && cfg.grupo){ inicial.fase = 'dodge'; inicial.estado = 'esperando'; inicial.contacto = {gana: 'defensor', dif: 0, soloDodge: true}; }   // la Tormenta arcana: directo al dodge roll
      else if(hab.sinOposicion){ inicial.resultado = 'pego'; entrarHab(inicial); }   // sin oposición: el cuadro se abre directo en los efectos
    }
    /* 🥷 Desde el sigilo (N12, dueño, 2026-12-22: «siempre saca uno el que esquiva un ataque de alguien que está en sigilo»): la Evasión del que recibe
       queda en 1 sin tirar, venga de donde venga; por la espalda, además, los bonos de siempre (se suman). De lejos (con rango o con una habilidad, a
       más de 1 casillero), la PdG de quien ataca se divide a la mitad (provisorio: P489). Lo dice el mapa (`sigiloDeAtaque`, js/13), así vale para todo
       ataque, nazca donde nazca. Las áreas (`grupo` de una habilidad) no cambian. */
    if(miTokenId && typeof sigiloDeAtaque === 'function' && !(hab && (cfg.grupo || hab.sinOposicion || !contraEsquiva(hab)))){
      try{
        const sg = sigiloDeAtaque(miTokenId, inicial.defensor.tokenId, {...cfg.ataque, hab, rango: !!(cfg.ataque.rango || cfg.flecha)});
        if(sg){ inicial.ataque.sorpresa = true; if(sg.lejos && (!hab || (hab.tira && ['pdg', 'pdgmg'].includes(hab.tira.stat)))) inicial.ataque.sorpresaLejos = true; }
      }catch(err){ console.error('No se pudo ver si ataca desde el sigilo:', err); }
    }
    if(cfg.grupo) inicial.grupo = limpiarGrupo(cfg.grupo);   // hechizo de área (Paso 4/7): ata este sub-duelo a la cascada (docs/reglas-casteo.md §1.3)
    const ref = await col().add(inicial);
    if(veoOculto({...inicial, id: ref.id})){   // 🙈 (P263) el de un escondido no se le abre a la pantalla del GM que lo crea si no lo ve
      autoAbiertos.add(ref.id);
      const pa = esDueloYeta(inicial) ? yetaPadreDe({...inicial, id: ref.id}) : null;   // 😈 una maldición va adentro del duelo en pausa (A3)
      if(!enIframe()) abrir(pa ? pa.id : ref.id);   // adentro de un iframe del mapa el cuadro no se abre: lo abre el mapa (y el de todos)
    }
    return ref.id;
  }

  /* ---------- habilidades dirigidas (2026-09-27, docs/duelo-de-habilidades.md) ----------
     El mismo duelo sirve para una habilidad con objetivo: `hab` describe la contienda.
       hab = {nombre, objetivo: 'enemigo'|'aliado'|'uno mismo',
              tira: {stat, etq, bono}|null,                       ← lo que tira quien la usa (PdG.Esp, Fuerza…)
              contra: [{modo, stat, etq}],                        ← lo que puede tirar el objetivo (elige a ciegas si hay más de una); [] = sin oposición
              dano: {formula, tipo, ignoraDef}|null,              ← daño de la habilidad (el mágico ignora la Defensa y no critica)
              efectos: [{nombre, caras, exitos, dado, detalle, stacks, spec, cura}],
              sinOposicion: bool}
     Con oposición: la tirada de quien la usa va en `pdg` y la del objetivo en `eva` (mismas fases y mismo empate que el ataque); si gana quien la usa, sigue el daño (si tiene) y
     los efectos; si no, «se resistió». Sin oposición (buffs, curas): el cuadro se abre directo en los efectos, con su botón «Aplicar». */
  const nombreAtq = d => d.hab ? d.hab.nombre : (d.ataque.tipo === 'habilidad-arma' && d.ataque.habNombre ? d.ataque.habNombre : (NOMBRE_ATAQUE[d.ataque.tipo] || 'Ataque'));
  // Ataque con un arma hecho con una habilidad (Golpe brutal, Carga, Takle…): lo que la habilidad le suma al ataque, en palabras.
  // 🛡 Aguante de trinchera (2026-11-20): lo que suma quien defiende por los enemigos que tiene pegados, para la declaración (ataque o habilidad).
  const trincheraDueloTxt = d => d.ataque && d.ataque.trinchera && _num(d.ataque.trinchera.def) > 0 ? _esc(`${typeof Combatiente !== 'undefined' && Combatiente.trincheraTxt ? Combatiente.trincheraTxt(d.ataque.trinchera) : '🛡 Aguante de trinchera +' + _fmt(d.ataque.trinchera.def)} — ${d.defensor.nombre} suma eso a su Defensa y a su Defensa especial`) : '';
  // 🙈 `publico` (2026-12-17, dueño: «el duelo le muestra a los jugadores todos los detalles y las pasivas de los creeps… los jugadores no deberían
  // tener tanta información»): solo lo de la situación (por la espalda, el miedo, la nube, el estandarte, el desarme, que no se puede parrear); lo
  // que sale del creep (sus bonos, maestrías, pasivas, flechas) queda para el GM. Ver `modsPublico`.
  const sigiloTxt = d => d.ataque && d.ataque.sorpresa ? `🥷 desde el sigilo: Evasión 1${d.ataque.sorpresaLejos ? ' y, de lejos, la PdG a la mitad' : ''}` : '';
  const modsTxt = (d, publico) => {
    const m = (d.ataque && d.ataque.mods) || {}, t = [], priv = x => ({priv: x});
    if(_num(m.pdg)) t.push(priv(`${_num(m.pdg) > 0 ? '+' : ''}${_fmt(m.pdg)} PdG`));
    if(_num(m.dados)) t.push(priv(`+${_fmt(m.dados)} dado${_num(m.dados) === 1 ? '' : 's'} de daño`));
    if(m.dadoExtra) t.push(priv(`+${_esc(m.dadoExtra)} de daño`));
    if(_num(m.fijo)) t.push(priv(`${_num(m.fijo) > 0 ? '+' : ''}${_fmt(m.fijo)} de daño fijo`));
    if(_num(m.critBono)) t.push(priv(`Crítico frecuente +${_fmt(m.critBono)}`));   // los arreglos de crítico de una habilidad, a la vista (2026-10-21, Zarpazo)
    if(_num(m.critpotBono)) t.push(priv(`Crítico potente +${_fmt(m.critpotBono)}`));
    if(_num(m.ignoraResistCrit)) t.push(priv(`ignora ${_fmt(m.ignoraResistCrit)} de Res. a crítico`));
    if(d.ataque && d.ataque.sinParry) t.push('no se puede parrear');
    if(sigiloTxt(d)) t.push(sigiloTxt(d));
    if(d.ataque && d.ataque.porLaEspalda){
      const pe = [_num(d.ataque.espaldaPdg) > 0 ? `+${_fmt(d.ataque.espaldaPdg)} PdG${[d.ataque.pasoLigero ? '1 por Paso ligero' : '', _num(d.ataque.espaldaMas) > 0 ? `${_fmt(d.ataque.espaldaMas)} por la Maestría en armas punzantes` : ''].filter(Boolean).map(x => ` (${x})`).join('')}` : '', d.ataque.espalda ? espaldaTxt(d.ataque.espalda) : ''].filter(Boolean).join(', ');
      t.push(`🗡 por la espalda${pe ? ': ' + pe : ''}`);
    }
    if(d.ataque && _num(d.ataque.huele) > 0) t.push(priv(`💀 +${_fmt(d.ataque.huele)} Huele la muerte (el rival tiene la mitad de la vida o menos)`));
    if(d.ataque && _num(d.ataque.carancho) > 0) t.push(priv(`🦅 +${_fmt(d.ataque.carancho)} Ojo de carancho (el rival tiene un estado malo)`));
    if(d.ataque && _num(d.ataque.presa) > 0) t.push(priv(`🎯 contra la presa: +${_fmt(d.ataque.presa)} al daño`));
    if(d.ataque && d.ataque.desarme) t.push(`🤺 ${d.ataque.desarme.quien || ''} intenta desarmar (si gana el Bloqueo, el otro pierde lo que tiene en la mano)`);
    if(d.ataque && _num(d.ataque.mosquitos) > 0) t.push(`🦟 adentro de la Nube de mosquitos: −${_fmt(d.ataque.mosquitos)} PdG`);
    if(d.ataque && _num(d.ataque.miedo) > 0) t.push(`${d.ataque.malviaje ? '🌺 malviajando' : '😱 con miedo'}: −${_fmt(d.ataque.miedo)} PdG y −${_fmt(d.ataque.miedo)} de daño`);
    if(d.ataque && d.ataque.estandarte) t.push(`🚩 bajo el estandarte: +${_fmt(_num(d.ataque.estandarte.pdg))} ${d.hab ? 'PdG.Esp' : 'PdG'} y +${_fmt(_num(d.ataque.estandarte.dano))} de daño`);
    if(d.ataque && _num(d.ataque.embestida) > 0) t.push(priv(`🐂 embestida: +${_fmt(d.ataque.embestida)} PdG`));
    if(trincheraDueloTxt(d)) t.push(trincheraDueloTxt(d));
    if(d.ataque && d.ataque.maestria) t.push(priv(_esc(String(d.ataque.maestria))));   // ⚔ las maestrías (2026-11-20)
    if(d.ataque && d.ataque.enjambre && _num(d.ataque.enjambre.pdg) > 0) t.push(priv(typeof Combatiente !== 'undefined' && Combatiente.enjambreTxt ? Combatiente.enjambreTxt(d.ataque.enjambre) : `🐝 Táctica de enjambre +${_fmt(d.ataque.enjambre.pdg)}`));
    if(d.ataque && _num(d.ataque.quieto) > 0) t.push(priv(`${d.ataque.quietoQue === 'concentración' ? '🧘' : '💍'} ${d.hab ? (d.ataque.quietoQue ? _esc(String(d.ataque.quietoQue)) : 'foco') : 'puntería certera'}: +${_fmt(d.ataque.quieto)} ${d.hab ? 'PdG.Esp' : 'PdG'}${_num(d.ataque.quietoDano) > 0 ? ` y +${_fmt(d.ataque.quietoDano)} ${d.hab ? 'Ef.Esp' : 'de daño'}` : ''}`));
    if(d.ataque && d.ataque.quietoNo) t.push(priv(_esc(String(d.ataque.quietoNo))));   // 🎯 lo que no suma y por qué (lo arma el mapa, vtt-hexgrid/js/126)
    if(d.ataque && _num(d.ataque.primeraSangre) > 0) t.push(priv(`💍 primera sangre: +${_fmt(d.ataque.primeraSangre)} de daño si pega`));
    if(d.ataque && d.ataque.tiro) t.push(priv(`🏹 ${d.ataque.tiro.motivo}: ${tiroTxt(d.ataque.tiro)}`));
    if(d.ataque && _num(d.ataque.rafaga) > 1) t.push(priv(`🗡 ${_fmt(d.ataque.rafaga)} cortes: los efectos del arma se tiran ${_fmt(d.ataque.rafaga)} veces`));
    if(d.ataque && _num(d.ataque.perforaCorte) > 0) t.push(priv(`Perfora ${_fmt(d.ataque.perforaCorte)} en cada corte (pasan al menos ${_fmt(d.ataque.perfora)})`));
    else if(d.ataque && _num(d.ataque.perfora) > 0) t.push(priv(`perfora ${_fmt(d.ataque.perfora)}`));   // la Perfora del arma y de la habilidad (2026-10-10; sin «(el arma)» desde el 2026-10-21: puede venir de la habilidad); se suma a la del virote
    if(d.ataque && d.ataque.flecha) t.push(priv(`🏹 ${d.ataque.flecha.nombre}${(d.ataque.flecha.efectos || []).length ? ': ' + d.ataque.flecha.efectos.map(e => e.danoMagico ? magCorto(e) : e.nombre).join(', ') : ''}${d.ataque.flecha.perfora ? ` · perfora ${d.ataque.flecha.perfora}` : ''}`));
    return t.filter(x => !publico || typeof x === 'string').map(x => typeof x === 'string' ? x : x.priv).join(' · ');
  };
  // ¿Esta pantalla ve solo lo público de quien ataca? Un creep, para un jugador que no lo maneja.
  const modsPublico = d => !!(d && d.atacante && d.atacante.tipo === 'creep' && !soyGM() && !esMio(d.atacante));
  const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // 🙈 (2026-12-18, dueño: «Está bien que los jugadores vean el detalle de cada bono y cómo se calcula de sus propias tiradas o las de su
  // propio equipo, pero no las tiradas del máster. El máster sí puede ver el detalle de todas»): la tirada de un creep, para un jugador que
  // no lo maneja, va sin desglose (solo el número). La línea de la Mesa la esconde comun/mesa.js (mesaDetalleOculto).
  const desgloseOculto = lado => !!(lado && lado.tipo === 'creep' && !soyGM() && !esMio(lado));
  const txtCorto = (v, n) => String(v === undefined || v === null ? '' : v).trim().slice(0, n);
  function limpiarSpec(s){
    if(!s || !s.nombre) return null;
    const o = {nombre: txtCorto(s.nombre, 40)};
    if(s.turnos !== undefined && s.turnos !== null) o.turnos = Math.max(0, Math.round(_num(s.turnos)));
    if(Array.isArray(s.mods) && s.mods.length) o.mods = s.mods.slice(0, 8).map(m => ({stat: txtCorto(m.stat, 20), val: _num(m.val)})).filter(m => m.stat);
    if(_num(s.hp)) o.hp = _num(s.hp);
    if(s.polaridad === 'buff' || s.polaridad === 'debuff') o.polaridad = s.polaridad;
    if(_num(s.stacks)) o.stacks = Math.max(1, Math.round(_num(s.stacks)));
    // Escudo (2026-09-28, pedido del dueño): un efecto de la habilidad puede dar una vida extra (Blindaje,
    // Barrera…) en vez de (o además de) un debuff — ver EstadosAplicar.BUFFS y el paso «Efectos» del 🎯.
    if(_num(s.escudoMagico)) o.escudoMagico = Math.max(0, Math.round(_num(s.escudoMagico)));
    // 🔓 Cómo se suelta (2026-10-20, la Red Nerubian: Fuerza contra el Ef.Esp de quien la tiró, al empezar cada turno).
    if(s.soltar && typeof Combatiente !== 'undefined' && Combatiente.soltarNorm(s.soltar)) o.soltar = Combatiente.soltarNorm(s.soltar);
    if(s.provocaDe){ o.provocaDe = txtCorto(s.provocaDe, 80); o.provocaDeNombre = txtCorto(s.provocaDeNombre, 40); }   // 😤 Provocado por quién (Tirar la bronca, 2026-10-26)
    if(s.miedoDe){ o.miedoDe = txtCorto(s.miedoDe, 80); o.miedoDeNombre = txtCorto(s.miedoDeNombre, 40); }   // 😱 Miedo de quién (el aura espeluznante en el cuadro del duelo, 2026-11-10)
    if(s.golpeDado && typeof Combatiente !== 'undefined' && Combatiente.armaDadoNorm && Combatiente.armaDadoNorm(s.golpeDado)) o.golpeDado = Combatiente.armaDadoNorm(s.golpeDado);   // 🎲 el dado del Arma elemental (2026-12-05)
    if(_num(s.modsVal) > 0) o.modsVal = Math.min(20, Math.round(_num(s.modsVal)));   // ⬆ nivel 2 del Support (P470): el número de cada bono
    if(typeof s.detalle === 'string' && /^⬆/.test(s.detalle)) o.detalle = txtCorto(s.detalle, 200);
    if(s.item) o.item = txtCorto(s.item, 64);   // 🛡 la pieza puntual de una Armadura rota (el escudo que paró el disparo; tanda 3 de docs/auditoria-tiradas.md, 2026-11-10)
    return o;
  }
  // 💨 La tabla «según la tirada» de un efecto (los Pedos Tóxicos, 2026-11-09, vtt-hexgrid/js/112): desde N → un estado, o «cae» (la vida a 0).
  const porTiradaDe = e => { const t = e && e.porTirada && typeof Combatiente !== 'undefined' && Combatiente.porTiradaNorm ? Combatiente.porTiradaNorm(e.porTirada) : []; return t.length ? t : null; };
  // Lo que sale en el dado de un efecto con tabla: funciona si alcanza algún renglón, y el estado es el de ese renglón.
  function porTiradaResolver(ef, r){
    // 🎲 El dado del cuadro es el natural (ningún bono lo toca): el renglón «20 natural» de los Pedos (dueño, 2026-11-09) mira solo ese.
    const fila = Combatiente.efectoPorTirada(ef.porTirada, r.dado, r.dado);
    r.exito = !!fila;
    if(fila){ ef.spec = fila.muere ? {nombre: 'Muerte', caer: true, muere: true} : fila.caer ? {nombre: 'Desmayo', caer: true} : {...fila.estado}; r.txt = String((fila.natural ? `${r.dado} natural: ` : '') + Combatiente.porTiradaFilaTxt(fila)).slice(0, 60); }
  }
  function limpiarEfectos(lista){
    return (Array.isArray(lista) ? lista : []).slice(0, 8).map(e => ({
      nombre: txtCorto(e.nombre, 40), caras: Math.max(1, Math.round(_num(e.caras)) || 1), exitos: Math.max(1, Math.round(_num(e.exitos)) || 1), dado: txtCorto(e.dado, 20),
      detalle: txtCorto(e.detalle, 200), stacks: Math.max(0, Math.round(_num(e.stacks))), spec: limpiarSpec(e.spec), cura: Math.max(0, Math.round(_num(e.cura))),
      ...(e.no2 !== undefined ? {no2: Math.max(0, Math.round(_num(e.no2))), no2Dif: !!e.no2Dif, no2Sentado: !!e.no2Sentado, ...(Math.round(_num(e.no2DifCada)) > 1 ? {no2DifCada: Math.round(_num(e.no2DifCada))} : {})} : {}),
      ...(e.purga ? {purga: true, ...(_num(e.purgaN) > 1 ? {purgaN: Math.min(5, Math.round(_num(e.purgaN)))} : {})} : {}),   // la purga (2026-10-07)
      ...(e.disipar ? {disipar: true} : {}),   // 🧿 Disipar (2026-10-25)
      ...(e.anula ? {anula: true} : {}),   // 🚫 Anulación (2026-11-01)
      ...(e.controlMental ? {controlMental: true, ...(_num(e.controlNo2Mas) > 0 ? {controlNo2Mas: Math.min(9, Math.round(_num(e.controlNo2Mas)))} : {})} : {}),   // 🧠 Control Mental (P476): si entra, quien lo lanzó maneja al creep (vtt-hexgrid/js/164)
      ...(e.firme ? {firme: true} : {}),   // 🦶 Inamovible (2026-11-12): si entra, no lo mueven (lo lee quien lo empuja; no pone ningún estado)
      ...(e.tolera && e.tolera.stat ? {tolera: {stat: txtCorto(e.tolera.stat, 20), contra: txtCorto(e.tolera.contra || 'dmgesp', 20), valor: Math.round(_num(e.tolera.valor))}} : {}),   // 🧪 lo tolera con un stat (la Espina tóxica, 2026-11-03)
      ...(_num(e.bajaCd) > 0 ? {bajaCd: Math.min(6, Math.round(_num(e.bajaCd)))} : {}),   // 🥁 Redoble de tambores (2026-10-25)
      ...(_num(e.spRecupera) > 0 ? {spRecupera: Math.min(20, Math.round(_num(e.spRecupera)))} : {}),   // 🔋 Pila pila (2026-11-01)
      ...(_num(e.vuela) > 0 ? {vuela: Math.min(6, Math.round(_num(e.vuela)))} : {}),   // el arma vuela N casillas (la Varita del desarme)
      ...(e.tele ? {tele: true} : {}),   // 🔮 Telekinesis (P438): el arma queda flotando bajo el control de quien la lanzó (vtt-hexgrid/js/147)
      ...(_num(e.empuja) > 0 ? {empuja: Math.min(6, Math.round(_num(e.empuja)))} : {}),   // lo empuja N casillas (2026-10-08)
      ...(_num(e.veces) > 1 ? {veces: Math.min(5, Math.round(_num(e.veces)))} : {}),   // 🫳 el Bolsillo ajeno de nivel 2 (P466)
      ...(_num(e.marcaNivel) > 1 ? {marcaNivel: Math.min(2, Math.round(_num(e.marcaNivel)))} : {}),   // 🎯 Marcar de nivel 2 (P469)
      ...(_num(e.oroX) > 1 ? {oroX: Math.min(5, Math.round(_num(e.oroX)))} : {}),
      ...(_num(e.trae) > 0 ? {trae: Math.min(6, Math.round(_num(e.trae)))} : {}), ...(_num(e.deseq) > 0 ? {deseq: Math.min(6, Math.round(_num(e.deseq)))} : {}),   // 🪝 el gancho de Arrastrar: lo trae hasta pegado (2026-11-04)
      ...(e.clava ? {clava: {turnos: Math.min(6, Math.max(1, Math.round(_num(e.clava.turnos)) || 3))}} : {}),   // 📌 Clavar a la pared (2026-10-26)
      ...(typeof e.requiereDano === 'boolean' ? {requiereDano: e.requiereDano} : {}),   // 🛡 solo si el golpe hizo daño (el Golpe de escudo, 2026-10-27)
      ...(porTiradaDe(e) ? {porTirada: porTiradaDe(e)} : {}),   // 💨 el 1d20 de los Pedos Tóxicos (2026-11-09): lo que deja según lo que salga
    })).filter(e => e.nombre);
  }
  // Grupo de un hechizo de área (Paso 4/7 del casteo): ata este sub-duelo a la cascada de `campanas/<id>/areas/<grupoId>`
  // — solo lo que hace falta para dibujar/anunciar acá (el resto vive en el doc de `areas`). `indice`/`total` son 1-based.
  function limpiarGrupo(g){
    if(!g || !g.id) return null;
    return {id: txtCorto(g.id, 40), indice: Math.max(1, Math.round(_num(g.indice)) || 1), total: Math.max(1, Math.round(_num(g.total)) || 1), ...(g.oculto ? {oculto: true} : {}),
      ...(g.oculto && g.atq ? {atq: true} : {})};   // 🥷 (2026-11-29, P394) el golpe del Barrido / Remolino a un escondido: lo de quien ataca lo tira solo su pantalla (atqOcultoRevisar)
  }
  // Una tirada ya resuelta ({total, formula, rolls, mod}) que llega de afuera (ej. la PdG compartida de un hechizo de
  // área): mismo saneo que guardarTiro le hace a una tirada recién tirada, para no confiar ciego en lo que llega.
  function limpiarTiro(r){
    if(!r) return null;
    return {total: Math.round(_num(r.total)), formula: txtCorto(r.formula, 60), rolls: (Array.isArray(r.rolls) ? r.rolls : []).slice(0, 20).map(_num), mod: _num(r.mod)};
  }
  // 🦅 La tirada compartida de un área (o de un tiro que atraviesa) llega con el Ojo de carancho del primer objetivo: se le saca, y cada uno suma el suyo.
  function sinCarancho(p){
    const mh = p && / \+(\d+) Huele la muerte/.exec(String(p.formula || ''));   // 💀 (2026-12-17) lo mismo con Huele la muerte
    if(mh){ const k = Number(mh[1]) || 0; p = {...p, total: p.total - k, mod: _num(p.mod) - k, formula: String(p.formula).replace(mh[0], '')}; }
    const mm = p && / \+(\d+) Ojo de carancho/.exec(String(p.formula || ''));
    if(!mm) return p;
    const k = Number(mm[1]) || 0;
    return {...p, total: p.total - k, mod: _num(p.mod) - k, formula: String(p.formula).replace(mm[0], '')};
  }
  // ☄ Un daño ya tirado (una sola vez para todos los de un área: el Meteoro, dueño 2026-11-18: «la tirada de daño debería ser una sola, y después se
  // calcula cuánto daño le pasó a cada afectado de acuerdo a sus resistencias»): {crudo, formula, rolls, extra?: {total, formula, rolls}}.
  function limpiarYaTirado(y){
    const n = v => Math.max(0, Math.min(999, Math.round(_num(v)))), rs = a => (Array.isArray(a) ? a : []).slice(0, 20).map(_num);
    const ex = y.extra && typeof y.extra === 'object' ? {total: n(y.extra.total), formula: txtCorto(y.extra.formula || '', 40), rolls: rs(y.extra.rolls)} : null;
    return {crudo: n(y.crudo), formula: txtCorto(y.formula || '', 60), rolls: rs(y.rolls), ...(ex ? {extra: ex} : {})};
  }
  function limpiarHab(h){
    if(!h || !h.nombre) return null;
    // Tirada personalizada (2026-09-27): la fórmula ya viene resuelta (X sustituida) desde quien la crea.
    const t = h.tira && h.tira.formula ? {formula: txtCorto(h.tira.formula, 60), etq: txtCorto(h.tira.etq || 'Tirada', 30)}
      : h.tira && h.tira.stat ? {stat: txtCorto(h.tira.stat, 20), etq: txtCorto(h.tira.etq || h.tira.stat, 30), bono: _num(h.tira.bono), ...(_num(h.tira.min) > 0 ? {min: _num(h.tira.min)} : {})} : null;   // min: el mínimo de calidad de un pergamino
    const contra = (Array.isArray(h.contra) ? h.contra : []).slice(0, 4)
      .map(c => c && c.formula ? {modo: txtCorto(c.modo || 'f', 20), formula: txtCorto(c.formula, 60), etq: txtCorto(c.etq || 'Resistencia', 30)}   // fórmula propia (2026-10-15)
        : ({modo: txtCorto(c.modo || c.stat, 20), stat: txtCorto(c.stat || c.modo, 20), etq: txtCorto(c.etq || c.stat || c.modo, 30), ...(_num(c.bono) ? {bono: Math.round(_num(c.bono))} : {})})).filter(c => c.stat || c.formula);
    const dano = h.dano && (String(h.dano.formula || '').trim() || h.dano.diferencia) ? {formula: txtCorto(h.dano.formula, 40), tipo: txtCorto(h.dano.tipo || 'arcano', 20), ignoraDef: h.dano.ignoraDef !== false,
      ...(h.dano.trueDamage ? {trueDamage: true} : h.dano.directo ? {directo: true} : {}),   // dueño, 2026-10-07 (P169)
      ...(_num(h.dano.mult) > 1 ? {mult: Math.min(4, _num(h.dano.mult))} : {}), ...(h.dano.carga ? {carga: txtCorto(h.dano.carga, 20)} : {}),   // ✨ Carga Elemental (2026-10-13)
      ...(h.dano.porDano && typeof Combatiente !== 'undefined' && Combatiente.porDanoNorm(h.dano.porDano) ? {porDano: Combatiente.porDanoNorm(h.dano.porDano)} : {}),
      ...(_num(h.dano.identidadTurnos) > 0 ? {identidadTurnos: Math.min(9, Math.round(_num(h.dano.identidadTurnos)))} : {}),   // 🌑 la Carga siniestra (2026-10-31)
      ...(_num(h.dano.suela) > 0 ? {suela: Math.min(20, Math.round(_num(h.dano.suela)))} : {}),   // 👢 Suela gruesa: el daño de una zona del piso (2026-11-19, vtt-hexgrid/js/08)
      ...(h.dano.sinIdentidad ? {sinIdentidad: true} : {}),   // 🪱 la Sanguijuela: siniestro, pero sin Herida sombría (dueño, 2026-11-03)
      ...(_num(h.dano.luzSanadora) > 0 ? {luzSanadora: Math.min(100, Math.round(_num(h.dano.luzSanadora)))} : {}),   // ☀ Luz sanadora (2026-10-31)
      ...(h.dano.extra && String(h.dano.extra.formula || '').trim() ? {extra: {formula: txtCorto(h.dano.extra.formula, 20), tipo: txtCorto(h.dano.extra.tipo || 'fuego', 20)}} : {}),   // ☄ un segundo daño de otro tipo (el Meteoro, 2026-10-24: 4d6 físico + 2d6 de fuego)
      ...(_num(h.dano.perfora) > 0 ? {perfora: Math.min(5, Math.round(_num(h.dano.perfora)))} : {}),   // 🗡 la Perfora del arma (2026-10-27)
      ...(h.dano.yaTirado && typeof h.dano.yaTirado === 'object' ? {yaTirado: limpiarYaTirado(h.dano.yaTirado)} : {}),   // ☄ el daño ya tirado UNA vez para todos (el Meteoro, 2026-11-18)
      ...(h.dano.diferencia ? {diferencia: true} : {}), ...(h.dano.drena ? {drena: true, drenaTope: Math.max(0, Math.round(_num(h.dano.drenaTope))), ...(_num(h.dano.drenaPct) > 0 && _num(h.dano.drenaPct) < 100 ? {drenaPct: Math.round(_num(h.dano.drenaPct))} : {})} : {})} : null;
    const efectos = limpiarEfectos(h.efectos);
    const objetivo = ['enemigo', 'aliado', 'cualquiera', 'uno mismo', 'area', 'onda', 'cono', 'linea'].includes(h.objetivo) ? h.objetivo : 'enemigo';   // cualquiera: aliado o enemigo (2026-10-15)
    return {nombre: txtCorto(h.nombre, 60), objetivo, tira: t, contra, dano, efectos, sinOposicion: !(t && contra.length),
      // 🔮 Con Bloqueo (2026-12-01, Telekinesis: el arma flotando ataca): si el objetivo para con Parry, sigue el Bloqueo como en un ataque; lo que
      // tira quien la usa contra el Bloqueo es esta fórmula (el Ef.Esp del mago, en lugar de la Fuerza).
      ...(h.conBloqueo && String(h.conBloqueo.formula || '').trim() ? {conBloqueo: {formula: txtCorto(h.conBloqueo.formula, 40), etq: txtCorto(h.conBloqueo.etq || 'Ef.Esp', 20)}} : {}),
      ...(h.danoSiempre && dano && t && contra.length ? {danoSiempre: true} : {}),   // ⚡ el daño entra siempre; la tirada es solo para los estados (Zap)
      ...((objetivo === 'onda' || objetivo === 'cono') && h.dodge ? {dodge: true} : {}),
      ...((objetivo === 'onda' || objetivo === 'cono') && h.dodgeConEva ? {dodgeConEva: true} : {}),   // 🦶 el dodge roll solo si se defendió con la Evasión (el Pisotón)
      ...(objetivo === 'onda' && h.conVista ? {conVista: true} : {}),
      ...(objetivo === 'onda' && h.giro ? {giro: true} : {}),   // 🌀 el Barrido: un giro con el arma, sí devuelve Espinas (dueño, 2026-11-08)   // la luz: solo a los que ve (los sólidos la tapan)
      ...((objetivo === 'aliado' || objetivo === 'cualquiera') && h.conmigo ? {conmigo: true} : {}),   // un aliado o uno mismo (Heal, 2026-10-11; «cualquiera»: el Escudo elemental, 2026-11-09)
      ...(objetivo === 'cualquiera' && h.aliadoDirecto ? {aliadoDirecto: true} : {}),   // 🐈‍⬛ a un aliado le entra directo; un rival se resiste (Echar la mufa, 2026-11-05)
      ...(h.intercambia && ['enemigo', 'aliado', 'cualquiera'].includes(objetivo) ? {intercambia: true} : {}),   // 🔀 Intercambio arcano (2026-11-18): si entra, el mapa del GM los cambia de lugar
      ...(h.zonaQueda ? {zonaQueda: {turnos: Math.min(6, Math.max(1, Math.round(_num(h.zonaQueda.turnos)) || 1)), nombre: txtCorto(h.zonaQueda.nombre || '', 40),
        ...(h.zonaQueda.dano ? {dano: txtCorto(h.zonaQueda.dano, 12)} : {}), ...(h.zonaQueda.tipoDano ? {tipoDano: txtCorto(h.zonaQueda.tipoDano, 20)} : {}),
        ...(h.zonaQueda.estado ? {estado: {nombre: txtCorto(h.zonaQueda.estado.nombre || '', 40), ...(h.zonaQueda.estado.turnos ? {turnos: _num(h.zonaQueda.estado.turnos)} : {})}} : {}),
        ...(['piso', 'ambos'].includes(h.zonaQueda.altura) ? {altura: h.zonaQueda.altura} : {}),   // dónde está lo que deja (2026-10-07)
        ...(h.zonaQueda.contra ? {contra: txtCorto(h.zonaQueda.contra, 12)} : {}), ...(h.zonaQueda.tira ? {tira: txtCorto(h.zonaQueda.tira, 12), tiraValor: _num(h.zonaQueda.tiraValor)} : {}),
        ...(h.zonaQueda.color ? {color: txtCorto(h.zonaQueda.color, 7)} : {}),
        // Cuándo afecta y a quién (2026-10-15, editor de la Ejecución): por defecto, en cada turno a quien sigue adentro, no a cada paso, a todos.
        ...(h.zonaQueda.enMantenimiento === false ? {enMantenimiento: false} : {}), ...(h.zonaQueda.cadaPaso ? {cadaPaso: true} : {}),
        ...(h.zonaQueda.soloRivales ? {soloRivales: true} : {}),
        ...(h.zonaQueda.directo ? {directo: true} : {})}} : {}),   // lo que deja en el suelo (bola de fuego, ventisca); directo: sin la Defensa especial (la molotov, 2026-12-04)
      ...(h.menosDistancia ? {menosDistancia: true} : {}),   // −1 por casillero después del primero (pelea cercana)
      // Tormenta arcana (2026-10-13): sin tirada, cada sub-duelo arranca en el dodge roll; `cuenta` = cuántos proyectiles le tocaron a cada token.
      ...(h.soloDodge ? {soloDodge: true} : {}), ...(h.sinDodge ? {sinDodge: true} : {}), ...(h.empatePierde ? {empatePierde: true} : {}), ...(h.empateGana ? {empateGana: true} : {}),   // empate: gana quien la usa (Tolerar un efecto: hay que superarlo, 2026-11-10)   // 🪝 empate: gana el objetivo (el gancho de Arrastrar, 2026-11-04)   // (un área sin dodge roll: la Luz cegadora)
      ...(h.tiraCadaUno ? {tiraCadaUno: true} : {}), ...(h.zonaId ? {zonaId: txtCorto(h.zonaId, 40)} : {}),   // 💨 una zona con duelo por token (js/112): quien la creó tira de nuevo contra cada uno
      ...(h.zonaId && Number.isFinite(Number(h.mant)) && Number(h.mant) > 0 ? {mant: Math.round(Number(h.mant))} : {}),   // 💨 (P295, 2026-11-25) la tanda del Mantenimiento N (los Pedos): una tirada nueva de quien la creó, para todos
      ...(h.dadosEstilo && /^[a-z_]{1,20}$/.test(String(h.dadosEstilo)) ? {dadosEstilo: String(h.dadosEstilo)} : {}),   // 🔥 los dados 3D de esta tirada con un estilo fijo (el fuego del Meteoro: 'fire', 2026-11-18)
      ...(h.meteoro ? {meteoro: true} : {}),   // ☄ el Meteoro (2026-10-24): cae del cielo, solo se esquiva con el dodge roll
      ...(h.meteoro && h.rayo ? {rayo: true} : {}),   // ⚡ Llamar al rayo (2026-12-15): el Meteoro, pero un rayo
      ...(h.meteoro && h.estalla ? {estalla: {tipo: txtCorto(h.estalla.tipo || '', 12), icono: txtCorto(h.estalla.icono || '💥', 4)}} : {}),
      ...(h.meteoro && h.estalla && _num(h.explotaPdg) > 0 ? {explotaPdg: Math.min(60, Math.round(_num(h.explotaPdg)))} : {}),   // 💥 su tirada contra la Evasión (2026-12-17)   // 💥 Explota al morir (2026-12-17, comun/explota-morir.js): la secuencia del Meteoro
      // 🌩 La ronda de a uno (2026-11-13, dueño; vtt-hexgrid/js/118): `soloTirada` = una tirada de quien la usa que no es daño (los proyectiles de la
      // Tormenta: «🎲 Tirar los proyectiles · 1d20»; queda en `dano.crudo` y el duelo termina ahí, sin aplicar nada); `esquiva` = el «¿Esquiva?» de un
      // objetivo (directo a la fase dodge, con Sí / No; sin daño: el daño viene después, de a uno).
      ...(h.soloTirada ? {soloTirada: {etq: txtCorto((h.soloTirada && h.soloTirada.etq) || 'Tirada', 30)}} : {}), ...(h.esquiva ? {esquiva: true} : {}),
      ...(h.tormenta ? {tormenta: {proyectiles: txtCorto(h.tormenta.proyectiles || '1d20', 12), cada: txtCorto(h.tormenta.cada || '1d4', 12),
        ...(h.tormenta.cuenta && typeof h.tormenta.cuenta === 'object' ? {cuenta: Object.fromEntries(Object.entries(h.tormenta.cuenta).slice(0, 40).map(([k, v]) => [txtCorto(k, 40), Math.max(0, Math.min(40, Math.round(_num(v))))]))} : {}),
        ...(_num(h.tormenta.total) > 0 ? {total: Math.round(_num(h.tormenta.total))} : {})}} : {}),
      ...(h.reparte ? {reparte: {cada: txtCorto(h.reparte.cada || '1d4', 12), total: Math.min(6, Math.max(2, Math.round(_num(h.reparte.total)) || 2))}} : {}),   // misiles de a uno (Varita de misiles)
      ...(h.menosPorOrden ? {menosPorOrden: true} : {}), ...(h.despeja ? {despeja: true} : {}), ...(h.anula ? {anula: true} : {}), ...(h.anulaDirigida ? {anulaDirigida: true} : {}), ...(h.anulaTodas ? {anulaTodas: true} : {}), ...(Number.isFinite(Number(h.anulaValor)) && h.anulaValor !== undefined ? {anulaValor: _num(h.anulaValor)} : {}),   // el láser largo · el vendaval · 🚫 la Anulación
      ...(h.destello ? {destello: {nombre: txtCorto(h.destello.nombre || 'Marcado', 30), turnos: Math.min(9, Math.max(1, Math.round(_num(h.destello.turnos)) || 2))}} : {}),   // ☀ el destello (Luz para los suyos, 2026-10-26)
      ...(h.riesgo ? {riesgo: {si: Math.min(20, Math.max(1, Math.round(_num(h.riesgo.si)) || 1)), dano: txtCorto(h.riesgo.dano || '2d4', 12), ...(h.riesgo.porCada ? {porCada: true} : {})}} : {}),   // la inestable
      ...(h.atrae ? {atrae: {casillas: Math.min(6, Math.max(1, Math.round(_num(h.atrae.casillas)) || 2)), contra: txtCorto(h.atrae.contra || 'fue', 12), tiraValor: _num(h.atrae.tiraValor)}} : {}),   // el gancho
      ...(_num(h.critTipo) ? {critTipo: Math.min(12, Math.max(1, Math.round(_num(h.critTipo))))} : {}),   // lo físico invocado critica como su Tipo
      ...(/^[a-z]{1,12}$/.test(String(h.anim || '')) ? {anim: String(h.anim)} : {}),   // 🌱 su dibujo en el mapa (la Raíz Tentacular, vtt js/153)
      ...(objetivo === 'linea' ? {largo: Math.min(12, Math.max(1, Math.round(_num(h.largo)) || 4))} : {}),
      ...(h.cadena ? {cadena: {saltos: Math.min(6, Math.max(1, Math.round(_num(h.cadena.saltos)) || 2)), rango: Math.min(6, Math.max(1, Math.round(_num(h.cadena.rango)) || 3)), ...(h.cadena.efectos ? {efectos: true} : {}), ...(Array.isArray(h.cadena.paralisis) ? {paralisis: h.cadena.paralisis.slice(0, 6).map(x => Math.max(0, Math.min(100, Math.round(_num(x)) || 0)))} : {})}} : {}),   // rayo en cadena (2026-10-05); `paralisis`: el % de cada salto (Zap, 2026-10-25)
      ...(h.detalle ? {detalle: txtCorto(h.detalle, 600)} : {}),   // el texto de la habilidad (el recuadro de la izquierda, 2026-10-15)
      ...(h.efectoLibre ? {efectoLibre: txtCorto(h.efectoLibre, 200)} : {}),
      ...(h.efectosNota ? {efectosNota: txtCorto(h.efectosNota, 200)} : {}),
      // «Otro»: se resiste con algo que no está en la lista de stats — texto libre para que la mesa lo
      // aplique a mano (2026-09-28, pedido del dueño). No cambia sinOposicion (sigue abriéndose directo en
      // los efectos): es solo un recordatorio visible.
      ...(h.contraOtro ? {contraOtro: txtCorto(h.contraOtro, 120)} : {})};
  }
  const etqTira = d => (d.hab && d.hab.tira ? d.hab.tira.etq : 'PdG');
  const selModoHtml = d => d.hab ? (d.hab.contra || []).map(c => `<option value="${_esc(c.modo)}">${_esc(c.etq)}</option>`).join('') : `<option value="evasion">${Combatiente.contraDisparo(d) ? Combatiente.ESQUIVAR_TXT : 'Evasión'}</option>${d.ataque && d.ataque.sinParry ? '' : `<option value="parry">${Combatiente.contraDisparo(d) ? Combatiente.PONER_ESCUDO_TXT : 'Parry'}</option>`}`;   // a mano, sin Parry si el golpe no se deja parrear; contra un proyectil, «Esquivar (Agilidad)» y «Poner escudo»
  const etqContra = d => {
    if(d.hab){
      const c = d.defensa ? (d.hab.contra || []).find(x => x.modo === d.defensa.modo) : null;
      return c ? c.etq : ((d.hab.contra || []).length === 1 ? d.hab.contra[0].etq : 'Defensa');
    }
    return d.defensa && d.defensa.modo === 'parry' ? 'Parry' : d.defensa && d.defensa.modo === 'parrydist' ? 'Parry a distancia (Evasión)' : 'Evasión';
  };
  // Las opciones de defensa de una habilidad: lo que el objetivo puede tirar contra ella (un botón por cada stat de `contra`).
  // Parry (2026-09-29, pedido del dueño: "cajas individuales, ante el posible caso de algún skill que no se pueda
  // parriar") sale como una caja más, PERO respeta la misma regla que un ataque normal — sin arma ni escudo
  // equipado no hay Parry (P121): si el objetivo no puede parriar ahora, esa caja no se ofrece, aunque la
  // habilidad la tenga marcada. `hk.puedeParry(d)` es opcional (compatibilidad hacia atrás: sin el hook, se ofrece
  // igual — hoy solo lo define ficha.html/gm-tools.html).
  function opcionesHab(d, h){
    const hk = h || hooks();
    const contra = (d.hab && d.hab.contra) || [];
    const ops = contra
      .filter(c => c.stat !== 'parry' || !hk || !hk.puedeParry || hk.puedeParry(d))
      .map(c => ({modo: c.modo, stat: c.stat || '', itemId: '', itemNombre: '', etiqueta: `🛡 ${c.etq}`, costo: 0, motivoNo: '',
        info: c.formula ? [`${c.etq} 🎲 ${c.formula}`] : hk && hk.habValor ? [`${c.etq} 🎲 ${hk.habValor(d, 'defensor', c.stat) || '—'}${_num(c.bono) ? ` ${_num(c.bono) > 0 ? '+' : ''}${_num(c.bono)}` : ''}`] : []}));
    // 🚫 Una habilidad que se esquiva pero no se parrea (la Red): el Parry se ve apagado, con el motivo, si el objetivo tiene con qué parrear (2026-10-29).
    if(contra.some(c => c.stat === 'eva') && !contra.some(c => c.stat === 'parry') && hk && hk.puedeParry && hk.puedeParry(d))
      if(!(d.ataque && d.ataque.sorpresa)) ops.push(Combatiente.parryApagado({modo: 'parry', stat: 'parry', itemId: '', itemNombre: '', etiqueta: '🛡 Parry', costo: 0, info: []}, `${d.hab.nombre || 'esta habilidad'} se esquiva, no se parrea`));
    if(d.ataque && d.ataque.sorpresa) return ops.map(o => o.stat === 'eva' ? {...o, info: ['🥷 No lo viste venir: tu Evasión vale 1, sin tirar']} : o);
    return ops;
  }
  // Pasa a lo que sigue cuando quien usa la habilidad ganó la contienda (o no había): daño, efectos o fin.
  function entrarHab(m){
    // Daño «la diferencia» (2026-10-02, Drenar Vida): no se tira — es lo que quien la usa le ganó a la resistencia. Queda listo para
    // que el GM lo aplique, como si ya lo hubiera tirado.
    if(m.hab && m.hab.dano && m.hab.dano.diferencia){
      const dif = Math.max(0, Math.round(_num(m.contacto && m.contacto.dif)));
      m.dano = {crudo: dif, formula: 'la diferencia', rolls: [], mod: 0, reclamado: LIBRE, aplicado: false};
      m.efectos = aguaParalisis(m, normalizarEfectos(m.hab.efectos));
      entrarDano(m);
      return;
    }
    // ☄ El daño ya tirado una vez para todos (el Meteoro): queda listo para aplicar, con lo de cada uno (Defensa, resistencias) al aplicarlo.
    if(m.hab && m.hab.dano && m.hab.dano.yaTirado){
      const y = m.hab.dano.yaTirado;
      m.dano = {crudo: Math.max(0, Math.round(_num(y.crudo))), formula: String(y.formula || '').slice(0, 60), rolls: (y.rolls || []).map(_num), mod: 0, reclamado: LIBRE, aplicado: false, compartido: true};
      if(y.extra && m.hab.dano.extra) m.dano.magico = {tipo: String(m.hab.dano.extra.tipo || 'fuego').slice(0, 20), total: Math.max(0, Math.round(_num(y.extra.total))), formula: String(y.extra.formula || '').slice(0, 60), rolls: (y.extra.rolls || []).map(_num)};
      sumarModsDelObjetivo(m);   // 💥 la tirada es la misma para todos; lo de cada objetivo (la Presa, el miedo…) se suma acá
      if(m.contacto && m.contacto.resistioEstado) m.efectos = aguaParalisis(m, normalizarEfectos(m.hab.efectos)).map(ef => ({...ef, omitido: true, motivo: `lo resistió (${etqContra(m)})`}));
      else
      m.efectos = aguaParalisis(m, normalizarEfectos(m.hab.efectos));
      entrarDano(m);
      return;
    }
    if(m.hab && m.hab.dano){ entrarDano(m); return; }
    const efs = objetoSinEstados(m, normalizarEfectos(m.hab ? m.hab.efectos : []));
    if(efs.length && !efs.every(efectoResuelto)){ m.efectos = efs; m.fase = 'efectos'; m.estado = 'esperando'; }
    else if(efs.length){ m.efectos = efs; m.fase = 'fin'; m.estado = 'resuelto'; }
    else{ m.fase = 'fin'; m.estado = 'resuelto'; }
  }

  /* ---------- las reglas del duelo (puras, sobre el documento) ---------- */
  // 🥷 ¿Esta habilidad se puede esquivar? · ¿a este duelo le toca la Evasión en 1 sin tirar? (si la habilidad deja resistir también con otra cosa
  // —Res.CC, Res.Mt…—, el objetivo elige: solo la Evasión queda en 1) · ¿esta defensa es un esquive (o un Parry)?
  const contraEsquiva = hab => !!(hab && (hab.contra || []).some(c => c && c.stat === 'eva'));
  const evaFija = m => !!(m && m.ataque && m.ataque.sorpresa && (!m.hab || (contraEsquiva(m.hab) && m.hab.contra.every(c => c.stat === 'eva' || c.stat === 'parry'))));
  const defensaEsquiva = (m, defensa) => !m.hab || evaFija(m) || !!(m.hab.contra || []).find(c => c && defensa && c.modo === defensa.modo && c.stat === 'eva');
  // La PdG de lejos desde el sigilo: la mitad de TODO lo que sumó (para abajo, mínimo 1).
  const NOTA_SIGILO = '÷2 (de lejos, desde el sigilo)';
  const pdgDeSigilo = t => ({...t, total: Math.max(1, Math.floor(_num(t.total) / 2)), formula: `${String(t.formula || '').slice(0, 88 - NOTA_SIGILO.length)} ${NOTA_SIGILO}`});
  // Compara dos tiradas (a = del atacante, b = del defensor). Devuelve {gana, dif, desempate} o {empate: true}.
  function resolverPar(a, b){
    const dif = a.total - b.total;
    if(dif > 0) return {gana: 'atacante', dif};
    if(dif < 0) return {gana: 'defensor', dif};
    const masA = _num(a.mod) > 0, masB = _num(b.mod) > 0;
    if(masA !== masB) return {gana: masA ? 'defensor' : 'atacante', dif: 0, desempate: 'mas1'};
    return {empate: true};
  }

  // Aplica el resultado de un par de tiradas al documento `m` (una copia), y avanza de fase.
  // El golpe pasa (entero o a la mitad): sigue el daño.
  function entrarDano(m){ m.fase = 'dano'; m.estado = 'esperando'; }

  function cerrarPar(m, par, r){
    const info = {gana: r.gana, dif: r.dif, desempate: r.desempate || null, moneda: r.moneda || null};
    // 🪵 Tronco de huída (2026-10-10): la Evasión que gana con ese Flash da dodge roll — en un área que no lo daba (cono, onda), la fase
    // dodge de siempre; en un golpe directo, esquivó igual y además puede moverse (`contacto.dodgeLibre`: lo ofrece el mapa de quien esquivó).
    const tronco = par === 'contacto' && r.gana === 'defensor' && !!(m.eva && m.eva.dodge) && !(m.defensa && m.defensa.modo === 'parry');
    m.empate = null;
    m.estado = 'esperando';
    if(par === 'contacto' && m.hab){   // habilidad dirigida: gana quien la usa → sigue; gana el objetivo → se resistió
      m.contacto = info;
      if(r.gana === 'atacante'){ m.resultado = 'pego'; if(m.hab.critTipo && m.hab.dano) entrarCritico(m); else entrarHab(m); }   // lo físico invocado (estaca, canto rodado) critica
      // ⚡ El daño entra siempre (`danoSiempre`, Zap, 2026-10-25, dueño: «no se esquiva: el daño pasa y se tira resistencia especial para intentar
      // resistir el estado»): si gana el objetivo, el daño sigue igual y solo se salva de los estados (quedan omitidos al tirar el daño).
      else if(m.hab.danoSiempre && m.hab.dano){ m.resultado = 'pego'; m.contacto.resistioEstado = true; entrarHab(m); }
      else if(m.hab.conBloqueo && m.defensa && m.defensa.modo === 'parry'){ m.fase = 'bloqueo'; m.estado = 'esperando'; }   // 🔮 el Parry paró: sigue el Bloqueo
      else if(m.grupo && m.hab.objetivo !== 'enemigo' && !m.hab.sinDodge && ((m.hab.objetivo !== 'onda' && m.hab.objetivo !== 'cono') || m.hab.dodge || tronco || (m.hab.dodgeConEva && m.defensa && m.defensa.modo === 'eva'))){   // (dos misiles repartidos: sin dodge)   // (una onda solo si deja dodge: `hab.dodge`, Daño en área)   // hechizo de área (Paso 4 del casteo): ganar la Evasión no termina el duelo, gana el DERECHO a un dodge roll (la onda alrededor de quien la usa no da dodge: no hay a dónde salir)
        m.fase = 'dodge'; m.estado = 'esperando';
      }
      else{ m.resultado = 'fallo'; m.fase = 'fin'; m.estado = 'resuelto'; if(tronco){ m.contacto.dodgeLibre = true; if(_num(m.eva.dodgeN) > 0) m.contacto.dodgeN = _num(m.eva.dodgeN); } }
      return;
    }
    if(par === 'contacto'){
      m.contacto = info;
      // Un disparo parado con escudo (dueño, 2026-10-09): no hay Bloqueo — parar con escudo es como esquivar (cuesta el No2 del Parry): queda parado.
      // 🏹 Parry a distancia (Shooter, 2026-10-12, dueño): Evasión contra el PdG; si gana, cuenta como un Parry ganado (sin Bloqueo: puede contraatacar).
      // Con un arco, antes del contraataque, el dodge roll: alejarse 1 casillero pagando sus No2 (`dodgeArco`; con ballesta no hace falta).
      if(m.defensa && m.defensa.modo === 'parrydist' && r.gana === 'defensor'){ m.resultado = 'bloqueado'; m.fase = 'fin'; m.estado = 'resuelto'; if(m.defensa.arco){ m.contacto.dodgeLibre = true; m.contacto.dodgeArco = true; } }
      else if(m.defensa && m.defensa.modo === 'parry' && r.gana === 'defensor' && typeof Combatiente !== 'undefined' && Combatiente.contraDisparo(m)){ m.resultado = 'bloqueado'; m.fase = 'fin'; m.estado = 'resuelto'; }
      else if(m.defensa && m.defensa.modo === 'parry' && r.gana === 'defensor'){
        m.fase = 'bloqueo';   // el Parry paró el PdG: sigue el Bloqueo
        // ⚔ Contraataque ANTES del Bloqueo (dueño, 2026-11-11): con la habilidad, al ganar el Parry se pregunta primero «¿contraatacás?». Sí → no se
        // tira el Bloqueo y el golpe queda parado del todo (sin daño), y se abre el contraataque; No → el Bloqueo de siempre. Si no lo alcanza, no se pregunta.
        if(m.defensa.contraEsquiva && m.defensa.contraAlcanza !== false) m.defensa = {...m.defensa, contraPre: 'pregunta'};
      }
      else if(r.gana === 'atacante'){ m.resultado = 'pego'; entrarCritico(m); }   // el golpe pega: ¿es crítico?
      else{ m.resultado = 'fallo'; m.fase = 'fin'; m.estado = 'resuelto'; if(tronco){ m.contacto.dodgeLibre = true; if(_num(m.eva.dodgeN) > 0) m.contacto.dodgeN = _num(m.eva.dodgeN); } }
    }else{
      m.bloq = info;
      // 🤺 Desarmar (2026-10-21): si gana quien lo activó, el otro pierde lo que tenía en la mano (lo hace el mapa del GM, gancho `desarmado`) y
      // eso reemplaza el resultado de siempre (sin la mitad del daño ni el contraataque).
      if(m.ataque && m.ataque.desarme && r.gana === m.ataque.desarme.lado){ m.resultado = 'desarmado'; m.fase = 'fin'; m.estado = 'resuelto'; return; }
      m.resultado = r.gana === 'defensor' ? 'bloqueado' : 'mitad';
      if(m.resultado === 'mitad'){ if(m.hab) entrarHab(m); else entrarDano(m); }   // (🔮 una habilidad con Bloqueo: su daño y sus efectos)
      else{ m.fase = 'fin'; m.estado = 'resuelto'; }
    }
  }

  // El golpe pegó (por Evasión o por un Parry perdido): se evalúa el crítico con la misma regla, contra la tirada de defensa que se usó.
  function entrarCritico(m){
    // 🛡 El Golpe de escudo nunca es crítico (dueño, 2026-11-10: «digamos que no puede ser golpe crítico»): pasa directo al daño.
    if(m.ataque && m.ataque.escudoGolpe){ m.crit = null; entrarDano(m); return; }
    const dd = m.critDatos || {};
    // "Ignora Resistencia a crítico" (2026-09-27, pedido del dueño): una habilidad tipo "ataque con mi arma, con
    // arreglos" (Golpe brutal y similares, duelo.arma.ignoraResistCrit) le resta puntos a la Resistencia del
    // defensor antes de calcular el crítico — a la vista en la cuenta y en los cuadraditos, como cualquier otra.
    const tb = (m.ataque && m.ataque.tiro) || {};   // el bono del tiro (distancia ideal del arco)
    const ignora = _num(m.ataque && m.ataque.mods && m.ataque.mods.ignoraResistCrit) + _num(dd.ignora) + _num(tb.ignora);   // + lo que ignora el arma (statsCritico)
    const resBase = _num(dd.resistencia);   // puede ser negativa (Punto débil, 2026-11-05); el «Ignora» viejo solo baja la positiva hasta 0
    const resistencia = resBase > 0 ? Math.max(0, resBase - ignora) : resBase;
    // Crítico frecuente/potente "solo esta tirada" (2026-09-29, pedido del dueño — Lisiar: el bono no puede
    // quedar como un estado de al menos 1 turno, que podría alcanzar a un ataque posterior). A diferencia de
    // un Efecto sobre uno mismo (que sí deja un estado real), esto se suma acá nomás, para ESTE golpe: no
    // escribe nada en la ficha ni en S.efectos.
    const frecuente = _num(dd.frecuente) + _num(m.ataque && m.ataque.mods && m.ataque.mods.critBono) + _num(tb.crit);
    const potente = _num(dd.potente) + _num(m.ataque && m.ataque.mods && m.ataque.mods.critpotBono) + _num(tb.critpot) + _num(m.ataque && m.ataque.espalda && m.ataque.espalda.critpot);   // + por la espalda
    let e = null;
    if(typeof Critico !== 'undefined' && m.pdg && m.eva){
      e = Critico.evaluar({pdg: m.pdg.total, eva: m.eva.total, tipo: m.ataque.tipoDado, frecuente, potente, resistencia});
    }
    // 🛡 Blindado (dueño, 2026-10-20: «la anulación del crítico debería estar automatizada»): un golpe que iba a ser crítico entra como uno normal.
    if(e && e.critico && dd.blindado) e = {...e, critico: false, blindado: true};
    // 📦 Contra un objeto no hay crítico (P306 b, dueño 2026-11-23): el golpe entra con su daño normal (y entero: el objeto no tiene Defensa).
    if(e && e.critico && m.defensor && m.defensor.objeto) e = {...e, critico: false, objeto: true};
    if(e && e.critico){
      const d20extra = Math.max(0, Math.round(_num(dd.d20)));   // el arma tira N d20 más en el crítico (2026-10-03)
      m.crit = {rango: e.rango, diferencia: e.diferencia, nivel: e.nivel, dados: e.dados + d20extra, critico: true, frecuente, potente, resistencia, d20: null, mejor: 0, mult: 1, ...(d20extra ? {d20extra} : {})};
      m.fase = 'critico';
      m.estado = 'esperando';
    }else{
      m.crit = e ? {rango: e.rango, diferencia: e.diferencia, nivel: e.nivel, dados: e.dados, critico: false, frecuente, potente, resistencia, d20: null, mejor: 0, mult: 1, ...(e.blindado ? {blindado: true} : {}), ...(e.objeto ? {objeto: true} : {})} : null;
      // 🎯 Headshot (Shooter, 2026-10-12): «falla si no es crítico» — pegó, pero sin crítico no hace nada.
      if(m.ataque && m.ataque.soloCritico){ m.crit = {...(m.crit || {}), critico: false, soloCritico: true}; m.resultado = 'fallo'; m.fase = 'fin'; m.estado = 'resuelto'; return; }
      entrarDano(m);
    }
  }

  // Tira los d20 del crítico (los tira el atacante o el GM): el mejor da el multiplicador.
  // `aMano` (2026-10-17, dueño: «cada uno de los pasos del duelo deben tener la alternativa de tirarla a mano»): los d20 escritos (uno o varios).
  async function tirarCritico(id, aMano){
    const ref = col().doc(id);
    let anuncio = '', publicar = null;
    await fbDb.runTransaction(async tx => {
      anuncio = ''; publicar = null;
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado !== 'esperando' || m.fase !== 'critico' || !m.crit || m.crit.d20 || yetaFrena(m, 'critico')) return;   // 😈 en pausa por Enyetar
      const man = Array.isArray(aMano) ? aMano.map(x => Math.max(1, Math.min(20, Math.round(_num(x))))).filter(x => x >= 1).slice(0, 10) : [];
      const n = man.length || Math.max(1, _num(m.crit.dados));
      const rolls = man.length ? man : Array.from({length: n}, () => 1 + Math.floor(Math.random() * 20));
      // Supercrítico (2026-09-30): dos o más 20 naturales suman sus ×4 (Critico.resultadoD20).
      const res = Critico.resultadoD20 ? Critico.resultadoD20(rolls, m.crit.potente) : {mejor: Math.max(...rolls), mult: Critico.multiplicador(Math.max(...rolls), m.crit.potente)};
      const mejor = res.mejor, mult = res.mult;
      m.crit = {...m.crit, d20: rolls, mejor, mult, ...(res.supercritico ? {supercritico: res.veintes} : {})};
      entrarDano(m);
      tx.update(ref, cambiosDe(m));
      const NOMBRE_MULT = {1: 'sin multiplicador: el d20 no alcanzó a multiplicar', 2: 'doble daño', 3: 'triple daño', 4: 'cuádruple daño'};
      publicar = {origen: `${m.atacante.nombre} · Crítico (${n}d20${man.length ? ', a mano' : ''})`, r: {formula: `${n}d20${man.length ? ' (manual)' : ''}`, rolls, mod: 0, total: mejor, destacar: 'crit:' + Math.min(99, Math.round(_num(mult))), ...quienDeLado(m.atacante)}};
      anuncio = res.supercritico
        ? `🌟 ¡SUPERCRÍTICO! ${m.atacante.nombre} contra ${m.defensor.nombre}: ${res.veintes} veintes naturales, ×${mult}, ignora la Defensa`
        : `💥 ¡CRÍTICO! ${m.atacante.nombre} contra ${m.defensor.nombre}: ×${mult} (${NOMBRE_MULT[mult]}), ignora la Defensa`;
    });
    if(publicar && typeof mesaPublicar === 'function'){ try{ mesaPublicar(publicar.origen, conOculta(id, publicar.r)); }catch(err){} }
    anunciarMesa(anuncio, id);
  }

  // Si ya están las dos tiradas del par de la fase, lo resuelve (o abre el desempate).
  function avanzar(m){
    let par = null, a = null, b = null;
    if(m.fase === 'contacto' && m.pdg && m.eva){ par = 'contacto'; a = m.pdg; b = m.eva; }
    else if(m.fase === 'bloqueo' && m.fuerza && m.bloqueo){ par = 'bloqueo'; a = m.fuerza; b = m.bloqueo; }
    if(!par) return null;
    let r = resolverPar(a, b);
    // 🪝 Una habilidad con `empatePierde` (el gancho de Arrastrar, dueño 2026-11-04: «empate: no engancha»): en el contacto, empate = gana el objetivo.
    if(par === 'contacto' && m.hab && m.hab.empatePierde && a.total === b.total) r = {gana: 'defensor', dif: 0, desempate: 'empatePierde'};
    else if(par === 'contacto' && m.hab && m.hab.empateGana && a.total === b.total) r = {gana: 'atacante', dif: 0, desempate: 'empatePierde'};   // (mismo texto: «el empate lo gana…»)
    if(r.empate){ m.estado = 'empate'; m.empate = {par}; return null; }
    cerrarPar(m, par, r);
    return r.desempate === 'mas1' || r.desempate === 'empatePierde' ? textoDesempate(m, par, r) : null;
  }

  const nombresPar = (m, par) => par === 'contacto'
    ? [`${etqTira(m)} de ${m.atacante.nombre}`, `${etqContra(m)} de ${m.defensor.nombre}`, m.pdg, m.eva]
    : [`Fuerza del golpe de ${m.atacante.nombre}`, `Bloqueo de ${m.defensor.nombre}`, m.fuerza, m.bloqueo];

  function textoDesempate(m, par, r){
    const [na, nb, ta, tb] = nombresPar(m, par);
    const ganador = r.gana === 'atacante' ? m.atacante.nombre : m.defensor.nombre;
    if(r.desempate === 'mas1'){
      const conMas = r.gana === 'atacante' ? nb : na;
      return `⚖ Empate (${ta.total} a ${tb.total}) entre ${na} y ${nb}: gana ${ganador} porque ${conMas} llevaba un «+» fijo y la otra no`;
    }
    if(r.desempate === 'empatePierde') return `⚖ Empate (${ta.total} a ${tb.total}) entre ${na} y ${nb}: en ${m.hab && m.hab.nombre || 'esta habilidad'}, el empate lo gana ${ganador}`;
    if(r.desempate === 'ppt') return `⚖ Empate (${ta.total} a ${tb.total}) entre ${na} y ${nb}: se jugó ✊ piedra, papel o tijera → gana ${ganador}`;
    const mo = r.moneda;
    const quien = mo.quien === 'atacante' ? m.atacante.nombre : m.defensor.nombre;
    return `⚖ Empate (${ta.total} a ${tb.total}) entre ${na} y ${nb}, las dos con «+» fijo o ninguna: ${quien} eligió ${mo.eleccion}, salió ${mo.resultado} (${mo.resultado % 2 === 0 ? 'par' : 'impar'}) → gana ${ganador}`;
  }

  async function anunciarMesa(texto, id){
    if(!texto) return;
    const oc = id ? ocultaMesa(id, 'recordatorio') : null;
    try{
      await fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: yo(), jugador: fbMiembro.nombre, quien: '', origen: texto.slice(0, 200), formula: '', rolls: [], mod: 0, total: 0,
        desde: oc ? oc.desde : 'recordatorio', ...(oc ? {ficha: oc.ficha} : {}), cuando: firebase.firestore.FieldValue.serverTimestamp(),
      });
    }catch(err){ console.error('Duelo: no se pudo anunciar en la Mesa', err); }
  }

  const cambiosDe = m => { const c = {}; CAMPOS_ESCRIBIBLES.forEach(k => { c[k] = m[k] === undefined ? null : m[k]; }); return c; };

  // Anota la tirada de `campo` ('pdg'|'eva'|'fuerza'|'bloqueo'); si ya está el otro del par, lo resuelve en la misma transacción.
  async function guardarTiro(id, campo, r, defensa, extra){
    const tiro = {total: campo === 'eva' ? Math.max(1, Math.round(_num(r.total))) : Math.round(_num(r.total)), formula: String(r.formula || '').slice(0, 60), rolls: (r.rolls || []).slice(0, 20).map(_num), mod: _num(r.mod),
      ...(r.nota ? {nota: String(r.nota).slice(0, 60)} : {}), ...(r.dodge ? {dodge: true, ...(_num(r.dodgeN) > 0 ? {dodgeN: Math.round(_num(r.dodgeN))} : {})} : {}), ...(r.paso ? {paso: true} : {}), ...(r.base && tieneDados(r.base) ? {base: String(r.base).slice(0, 40)} : {})};   // (dodge: un Flash con dodge roll, Tronco de huída) · lo que se sumó a la tirada (2026-10-04: «+2 contra oportunidad»): se ve en el cuadro y en la Mesa
    const fase = (campo === 'pdg' || campo === 'eva') ? 'contacto' : 'bloqueo';
    const ref = col().doc(id);
    let anuncio = '', par = null;
    await fbDb.runTransaction(async tx => {
      anuncio = ''; par = null;
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado !== 'esperando' || m.fase !== fase || m[campo]) return;   // ya resuelto, otra fase o ya tiró
      if((campo === 'fuerza' || campo === 'bloqueo') && yetaFrena(m, campo)) return;   // 😈 en pausa por Enyetar (la yeta es sobre el contacto)
      m[campo] = tiro;
      // 🗡 Lo sorprendieron por la espalda desde el sigilo (2026-09-26 / 2026-10-30, dueño): su defensa vale 1, tire lo que tire.
      // Desde el 2026-12-22 (N12), venga de donde venga y sin tirar (`sigiloEvaRevisar`); acá, por si igual llega una tirada.
      if(campo === 'eva' && m.ataque && m.ataque.sorpresa && defensaEsquiva(m, defensa)) m.eva = {total: 1, formula: '1', rolls: [], mod: 0, nota: 'no lo vio venir'};
      const be = campo === 'pdg' && m.ataque && m.ataque.espalda;   // por la espalda: el PdG del arma o la habilidad
      if(be && be.pdg) m.pdg = {...tiro, total: tiro.total + be.pdg, mod: tiro.mod + be.pdg, formula: `${tiro.formula} +${be.pdg} por la espalda`.slice(0, 90)};
      const bep = campo === 'pdg' && m.ataque ? _num(m.ataque.espaldaPdg) : 0;   // 🗡 ataque por la espalda (la regla general, 2026-10-15)
      if(bep > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total + bep, mod: p0.mod + bep, formula: `${p0.formula} +${bep} por la espalda`.slice(0, 90)}; }
      // 🗡 (2026-12-09, dueño: «que esté de alguna manera resaltado, que diga por la espalda +2 PdG, en el detalle del resultado») lo que sumó, aparte
      const espT = (be && be.pdg ? _num(be.pdg) : 0) + bep;
      if(espT > 0) m.pdg = {...m.pdg, espaldaPdg: espT, ...(bep > 0 && m.ataque.pasoLigero ? {pasoLigero: 1} : {})};
      const cca = campo === 'pdg' && m.ataque ? _num(m.ataque.carancho) : 0;   // 🦅 Ojo de carancho: el defensor tiene algún estado malo
      if(cca > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total + cca, mod: p0.mod + cca, formula: `${p0.formula} +${cca} Ojo de carancho`.slice(0, 90)}; }
      const hue = campo === 'pdg' && m.ataque ? _num(m.ataque.huele) : 0;   // 💀 Huele la muerte: el defensor tiene la mitad de la vida o menos
      if(hue > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total + hue, mod: p0.mod + hue, formula: `${p0.formula} +${hue} Huele la muerte`.slice(0, 90)}; }
      const emb = campo === 'pdg' && m.ataque ? _num(m.ataque.embestida) : 0;   // la Embestida de las piernas
      if(emb > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total + emb, mod: p0.mod + emb, formula: `${p0.formula} +${emb} embestida`.slice(0, 60)}; }
      const enj = campo === 'pdg' && m.ataque && m.ataque.enjambre ? _num(m.ataque.enjambre.pdg) : 0;   // 🐝 Táctica de enjambre: los aliados pegados a quien ataca
      if(enj > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total + enj, mod: p0.mod + enj, formula: `${p0.formula} +${enj} enjambre`.slice(0, 90)}; }
      const qto = campo === 'pdg' && m.ataque ? _num(m.ataque.quieto) : 0;   // Pulso quieto / Foco (anillos)
      if(qto > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total + qto, mod: p0.mod + qto, formula: `${p0.formula} +${qto} quieto`.slice(0, 60)}; }
      const mosq = campo === 'pdg' && m.ataque ? _num(m.ataque.mosquitos) : 0;   // 🦟 lo pican los mosquitos: −N al PdG
      if(mosq > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total - mosq, mod: p0.mod - mosq, formula: `${p0.formula} −${mosq} mosquitos`.slice(0, 90)}; }
      const mie = campo === 'pdg' && m.ataque ? _num(m.ataque.miedo) : 0;   // 😱 le tiene miedo al defensor
      if(mie > 0){ const p0 = m.pdg; m.pdg = {...p0, total: Math.max(0, p0.total - mie), mod: p0.mod - mie, formula: `${p0.formula} −${mie} ${m.ataque.malviaje ? 'malviaje' : 'miedo'}`.slice(0, 60)}; }
      const esd = campo === 'pdg' && m.ataque && m.ataque.estandarte ? _num(m.ataque.estandarte.pdg) : 0;   // 🚩 bajo el estandarte
      if(esd > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total + esd, mod: p0.mod + esd, formula: `${p0.formula} +${esd} estandarte`.slice(0, 60)}; }
      const tpd = campo === 'pdg' && m.ataque && m.ataque.tiro ? _num(m.ataque.tiro.pdg) : 0;   // el bono del tiro: distancia ideal (+) o tiro alto (−2)
      if(tpd){ const p0 = m.pdg; m.pdg = {...p0, total: Math.max(0, p0.total + tpd), mod: p0.mod + tpd, formula: `${p0.formula} ${tpd > 0 ? '+' : '−'}${Math.abs(tpd)} ${m.ataque.tiro.motivo}`.slice(0, 90)}; }
      else if(campo === 'pdg' && m.ataque && m.ataque.tiro && /tiro alto/.test(String(m.ataque.tiro.motivo || ''))){ const p0 = m.pdg; m.pdg = {...p0, formula: `${p0.formula} ±0 (${m.ataque.tiro.motivo})`.slice(0, 90)}; }
      const cpd = campo === 'pdg' && extra ? Math.round(_num(extra.cargaPdg)) : 0;   // 👁 lo que una carga suma a la Probabilidad de Golpe (Ojo de asesino, 2026-10-26)
      if(cpd > 0){ const p0 = m.pdg; m.pdg = {...p0, total: p0.total + cpd, mod: p0.mod + cpd, formula: `${p0.formula} +${cpd} ${extra.cargaPdgNombre || 'carga'}`.slice(0, 60)}; }
      if(campo === 'pdg' && m.ataque && m.ataque.sorpresaLejos) m.pdg = pdgDeSigilo(m.pdg);   // 🥷 de lejos desde el sigilo: la mitad de todo (N12)
      if(campo === 'eva' && defensa) m.defensa = defensa;
      if(extra && (campo === 'pdg' || campo === 'eva')){ const {cargaPdg, cargaPdgNombre, ...cd} = extra; m.critDatos = {...(m.critDatos || {}), ...cd}; }   // Crítico frecuente/potente del atacante; Resistencia a crítico del defensor
      anuncio = avanzar(m) || '';
      tx.update(ref, cambiosDe(m));
      // Tiraron los dos: las dos tiradas van juntas a la Mesa (con los dados), como cierre del suspenso.
      const a = fase === 'contacto' ? m.pdg : m.fuerza, b = fase === 'contacto' ? m.eva : m.bloqueo;
      if(a && b){
        const nb = fase === 'contacto' ? etqContra(m) : 'Bloqueo';
        const notaDe = t => t && t.nota ? ` (${t.nota})` : '';
        par = [{origen: `${m.atacante.nombre} · ${fase === 'contacto' ? etqTira(m) : 'Fuerza del golpe'}${notaDe(a)}`, r: a, lado: m.atacante}, {origen: `${m.defensor.nombre} · ${nb}${notaDe(b)}`, r: b, lado: m.defensor}];
      }
    });
    // Las dos tiradas se publican a la vez para que los dos juegos de dados 3D rueden juntos.
    if(par && typeof mesaPublicar === 'function'){ await Promise.all(par.map(x => { try{ return mesaPublicar(x.origen, conOculta(id, {formula: x.r.formula, rolls: x.r.rolls, mod: x.r.mod, total: x.r.total, ...quienDeLado(x.lado)})); }catch(err){ return null; } })); }
    anunciarMesa(anuncio, id);
  }

  // Resuelve el dodge roll de un hechizo de área (Paso 4/7 del casteo): `logroSalir` lo decide quien lo pide
  // (el mapa lo calcula solo comparando la posición actual del token con el centro/radio del grupo; sin mapa,
  // el GM lo puede marcar a mano — "ayuda, no bloquea"). Si logró salir, el duelo termina sin efecto ("SE
  // RESISTIÓ"); si sigue adentro (perdió la Evasión, no se movió, no le alcanzó, Inmovilizado…), NO hay
  // término medio (regla 4e): sigue como si hubiera perdido el contacto, con el efecto completo.
  // 🏹 Parry a distancia con arco (2026-10-12): el dodge roll ya se hizo → aparece el contraataque.
  async function marcarDodgeArco(id){
    const ref = col().doc(id);
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const c = doc.data().contacto;
      if(!c || !c.dodgeArco || c.dodgeHecho) return;
      tx.update(ref, {contacto: {...c, dodgeHecho: true}});
    });
  }
  // `caido` (😵 2026-11-14): el defensor está caído — no esquiva y el área no lo alcanza (un caído es un cuerpo, P225): el duelo termina sin efecto.
  async function resolverDodge(id, logroSalir, caido){
    const ref = col().doc(id);
    let anuncio = '';
    await fbDb.runTransaction(async tx => {
      anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado !== 'esperando' || m.fase !== 'dodge') return;
      if(caido){ m.resultado = 'fallo'; m.fase = 'fin'; m.estado = 'resuelto'; m.contacto = {...(m.contacto || {}), caido: true}; anuncio = `💀 ${m.defensor.nombre} está caído: no esquiva y ${m.hab && m.hab.nombre ? m.hab.nombre : 'el área'} no lo alcanza`; }
      else if(logroSalir){ m.resultado = 'fallo'; m.fase = 'fin'; m.estado = 'resuelto'; anuncio = `🏃 ${m.defensor.nombre} logró salir del área de ${m.hab.nombre}: esquivó`; }
      else{ m.resultado = 'pego'; entrarHab(m); anuncio = m.hab && m.hab.esquiva ? `${m.hab.rayo ? '⚡' : m.hab.estalla ? (m.hab.estalla.icono || '💥') : m.hab.meteoro ? '☄' : '🌩'} ${m.defensor.nombre} sigue adentro del área de ${m.hab.nombre}` : `🏃 ${m.defensor.nombre} no logró salir del área de ${m.hab.nombre}: efecto completo`; }
      tx.update(ref, cambiosDe(m));
    });
    anunciarMesa(anuncio, id);
  }

  /* ---------- efectos del golpe ---------- */
  // Efectos que SOLO entran si el golpe hizo daño (decidido por el dueño, 2026-09-26). El resto entra aunque la armadura absorba todo. Un efecto puede traer `requiereDano` propio.
  const EFECTOS_CON_DANO = ['envenenar', 'veneno severo', 'sangrado', 'drena vida', 'lisiado', 'rengo', 'herida sombría', 'herida sombria'];
  const requiereDanoDe = ef => (typeof ef.requiereDano === 'boolean') ? ef.requiereDano : EFECTOS_CON_DANO.includes(String(ef.nombre || '').trim().toLowerCase());
  const siempreEf = ef => _num(ef.caras) <= 1 || _num(ef.exitos) >= _num(ef.caras);
  const pctEf = ef => Math.round(_num(ef.exitos) / Math.max(1, _num(ef.caras)) * 100);
  const necesitaTiradaEf = ef => !siempreEf(ef) || !!ef.dado;

  // Del efecto del arma al estado que se le pone al defensor (null = a mano: no hay estado que lo represente).
  function specDeEfecto(ef){
    if(ef.spec && ef.spec.nombre) return ef.spec;   // habilidades: el estado ya viene armado
    if(_num(ef.cura) > 0) return {nombre: 'Curación', cura: Math.round(_num(ef.cura))};   // habilidades: cura sobre el objetivo
    if(ef.no2 !== undefined) return {nombre: 'Pierde No2', no2: Math.max(0, Math.round(_num(ef.no2))), no2Dif: !!ef.no2Dif, no2Sentado: !!ef.no2Sentado, ...(Math.round(_num(ef.no2DifCada)) > 1 ? {no2DifCada: Math.round(_num(ef.no2DifCada))} : {})};   // Sonic Boom
    if(_num(ef.bajaCd) > 0) return {nombre: 'Baja cooldowns', bajaCd: Math.round(_num(ef.bajaCd)), ...(_num(ef.spRecupera) > 0 ? {spRecupera: Math.round(_num(ef.spRecupera))} : {})};   // 🥁 Redoble de tambores (2026-10-25): el mapa le baja los cooldowns
    if(ef.firme) return {nombre: 'No se mueve', firme: true};
    if(ef.controlMental) return {nombre: 'Control mental', controlMental: true, ...(_num(ef.controlNo2Mas) > 0 ? {controlNo2Mas: Math.round(_num(ef.controlNo2Mas))} : {})};   // 🧠 (P476): no es un estado; el mapa arranca el control (vtt-hexgrid/js/164)   // 🦶 Inamovible (2026-11-12): el «Aplicar» solo lo confirma; lo lee quien lo empuja (js/21)
    if(ef.anula) return {nombre: 'Anulación', anula: true};   // 🚫 Anulación (2026-11-01; 2026-11-02: UNO, el que elige quien la usa)
    if(ef.disipar) return {nombre: 'Disipar', disipar: true};   // 🧿 Disipar (2026-10-25): quien lo usa elige qué estado bueno le saca
    if(ef.purga) return {nombre: 'Purga', purga: true, ...(_num(ef.purgaN) > 1 ? {purgaN: Math.min(5, Math.round(_num(ef.purgaN)))} : {})};   // la purga (2026-10-07): el mapa saca el estado malo más reciente
    if(_num(ef.trae) > 0) return {nombre: 'Gancho', trae: Math.round(_num(ef.trae)), ...(_num(ef.deseq) > 0 ? {deseq: Math.round(_num(ef.deseq))} : {})};   // 🪝 Arrastrar (2026-11-04): el mapa del GM lo arrastra
    const n = String(ef.nombre || '').trim().toLowerCase();
    const st = Math.max(0, Math.round(_num(ef.stacks)));
    const tu = Math.max(0, Math.round(_num(ef.turnos)));   // turnos puestos en el efecto del arma (ej. Sangrado 2 turnos); 0 = los del estado
    const conTurnos = sp => sp && tu ? {...sp, turnos: tu} : sp;
    return conTurnos(specArma(n, st, ef));
  }
  const SANGRADO_ARMA_TURNOS = 2;
  const esDrenaEf = ef => /^drena(r)?\s+vida$/i.test(String((ef && ef.nombre) || '').trim());
  const esSangradoEf = ef => /^(sangrado|primera sangre)$/i.test(String((ef.spec && ef.spec.nombre) || ef.nombre || '').trim());
  // El Sangrado con turnos pasa a permanente (le saca los turnos, al efecto y a su estado ya armado).
  function sangradoPermanente(ef){
    if(!esSangradoEf(ef) || ef.permanente) return ef;
    const {turnos, ...r} = ef;
    if(r.spec){ const {turnos: t2, ...sp} = r.spec; r.spec = sp; }
    if(!r.spec) r.permanente = true;   // el de un arma: si no, quedaría con los 2 turnos estándar
    return {...r, detalle: `${r.detalle ? r.detalle + ' ' : ''}(Fue crítico: el Sangrado queda permanente.)`.slice(0, 200)};
  }
  function specArma(n, st, ef){
    if(n === 'rompe armadura' || n === 'arruina armadura' || n === 'media armadura') return {nombre: 'Armadura rota', stacks: Math.max(1, st)};
    // Sangrado de un arma (regla del dueño, 2026-10-03): 2 de daño por turno durante SANGRADO_ARMA_TURNOS (2), salvo que el arma diga otros turnos
    // o «permanente»; con un golpe crítico, permanente (sangradoPermanente). Con más stacks si el arma lo dice.
    if(n === 'sangrado' || n === 'primera sangre') return {nombre: 'Sangrado', ...(st ? {stacks: st} : {}), ...(ef.permanente ? {} : {turnos: _num(ef.turnos) > 0 ? Math.round(_num(ef.turnos)) : SANGRADO_ARMA_TURNOS})};
    if(n === 'rengo') return {nombre: 'Rengo'};   // Rengo en armas (2026-10-03)
    if(n === 'parálisis' || n === 'paralisis') return {nombre: 'Parálisis', turnos: 1};   // el Arma eléctrica (2026-10-21)
    if(n === 'envenenar' || n === 'veneno severo') return (n === 'veneno severo' || /severo/i.test(ef.detalle || '')) ? {nombre: 'Veneno severo'} : (st ? {nombre: 'Veneno', stacks: st} : {nombre: 'Veneno'});
    if(n === 'lisiado') return {nombre: 'Lisiado'};
    if(n === 'herida sombría' || n === 'herida sombria') return {nombre: 'Herida sombría', turnos: 2};   // 🦇 el Mordisco del Murciélago (dueño, 2026-12-08): 2 turnos
    if(n === 'expuesto') return {nombre: 'Expuesto', turnos: 1};   // Exponer (arcos, 2026-10-11)
    if(n === 'pajaritos') return {nombre: 'Pajaritos'};
    if(n === 'aturdir') return {nombre: 'Stun'};
    if(n === 'derribar') return {nombre: 'Sentado'};
    if(n === 'demora' || n === 'knockdown') return {nombre: 'Demora'};   // baja 1 lugar en el orden de turnos: lo hace el mapa (`aplicaDemora`)
    return null;
  }

  // Los efectos al golpear del arma de quien ataca; en una ráfaga (`ataque.rafaga` = N cortes), N veces, cada uno con su «Corte k».
  function efectosArmaDe(d, h){
    const ea = h && h.efectosArma ? (h.efectosArma(d) || []) : [];
    if(h && h.golpePego) Promise.resolve().then(() => h.golpePego(d)).catch(err => console.error('Arma elemental: no se pudo gastar el golpe', err));   // 🔥 se va a tirar el daño: el golpe entró (N22)
    const n = Math.max(1, Math.min(3, Math.round(_num(d.ataque && d.ataque.rafaga)) || 1));
    return n === 1 ? ea : Array.from({length: n}, (_, i) => ea.map(e => ({...e, detalle: `Corte ${i + 1}${e.detalle ? ': ' + e.detalle : ''}`.slice(0, 200)}))).flat();
  }
  // Los efectos que trae el arma, en el formato del duelo (los manda la página del atacante al tirar el daño).
  function normalizarEfectos(lista){
    // «Ignora N de Res. crítico» no es un efecto sobre el golpeado: ya se usó al calcular el crítico (2026-10-03).
    return (Array.isArray(lista) ? lista : []).filter(e => !(typeof Combatiente !== 'undefined' && Combatiente.esEfectoIgnora(e))).slice(0, 12).map(e => {   // 12: una ráfaga los repite
      let caras = Math.max(1, Math.round(_num(e.caras)) || 1), exitos = Math.min(caras, Math.max(1, Math.round(_num(e.exitos)) || 1));
      if(caras === 3){ caras = 6; exitos *= 2; }   // un d3 se tira con d6 (dueño, 2026-10-05: «tirar d3 es feo»): 33 % = 5 o 6
      const o = {nombre: String(e.nombre || '').trim().slice(0, 40), caras, exitos, dado: String(e.dado || '').trim().slice(0, 20), detalle: String(e.detalle || '').trim().slice(0, 200), stacks: Math.max(0, Math.round(_num(e.stacks)))};
      if(_num(e.turnos) > 0) o.turnos = Math.round(_num(e.turnos));
      if(e.permanente) o.permanente = true;
      if(e.spec && e.spec.nombre) o.spec = e.spec;
      if(_num(e.cura) > 0) o.cura = Math.round(_num(e.cura));
      if(e.no2 !== undefined){ o.no2 = Math.max(0, Math.round(_num(e.no2))); o.no2Dif = !!e.no2Dif; o.no2Sentado = !!e.no2Sentado; if(Math.round(_num(e.no2DifCada)) > 1) o.no2DifCada = Math.round(_num(e.no2DifCada)); }
      if(e.purga){ o.purga = true; if(_num(e.purgaN) > 1) o.purgaN = Math.min(5, Math.round(_num(e.purgaN))); }   // la purga (2026-10-07); ⬆ cuántos estados (P470)
      if(e.disipar) o.disipar = true;   // 🧿 Disipar (2026-10-25)
      if(e.anula) o.anula = true;   // 🚫 Anulación (2026-11-01)
      if(e.controlMental){ o.controlMental = true; if(_num(e.controlNo2Mas) > 0) o.controlNo2Mas = Math.min(9, Math.round(_num(e.controlNo2Mas))); }   // (+N No2 al empezar: el nivel 2)   // 🧠 Control Mental (P476, vtt-hexgrid/js/164)
      if(e.firme) o.firme = true;   // 🦶 Inamovible (2026-11-12)
      if(e.tolera && e.tolera.stat) o.tolera = {stat: String(e.tolera.stat).slice(0, 20), contra: String(e.tolera.contra || 'dmgesp').slice(0, 20), valor: Math.round(_num(e.tolera.valor))};   // 🧪 lo tolera con un stat (la Espina tóxica, 2026-11-03)
      if(_num(e.bajaCd) > 0) o.bajaCd = Math.min(6, Math.round(_num(e.bajaCd)));   // 🥁 Redoble de tambores (2026-10-25)
      if(_num(e.spRecupera) > 0) o.spRecupera = Math.min(20, Math.round(_num(e.spRecupera)));   // 🔋 Pila pila (2026-11-01)
      if(_num(e.vuela) > 0) o.vuela = Math.min(6, Math.round(_num(e.vuela)));   // el arma vuela N casillas (la Expelliarmus, 2026-10-07)
      if(e.tele) o.tele = true;   // 🔮 Telekinesis (P438)
      if(_num(e.empuja) > 0) o.empuja = Math.min(6, Math.round(_num(e.empuja)));   // lo empuja N casillas (2026-10-08)
      if(_num(e.veces) > 1) o.veces = Math.min(5, Math.round(_num(e.veces)));   // 🫳 el Bolsillo ajeno de nivel 2 (P466): roba N unidades
      if(_num(e.oroX) > 1) o.oroX = Math.min(5, Math.round(_num(e.oroX)));   // 💰 y el oro por N
      if(_num(e.marcaNivel) > 1) o.marcaNivel = Math.min(2, Math.round(_num(e.marcaNivel)));   // 🎯 Marcar de nivel 2 (P469)
      if(_num(e.trae) > 0) o.trae = Math.min(6, Math.round(_num(e.trae)));
      if(_num(e.deseq) > 0) o.deseq = Math.min(6, Math.round(_num(e.deseq)));   // 🫨 el Desequilibrado de Arrastrar de nivel 2 (−3; P467)   // 🪝 el gancho de Arrastrar (2026-11-04): entra siempre y lo aplica solo la pantalla del GM, sin botón
      if(e.clava) o.clava = {turnos: Math.min(6, Math.max(1, Math.round(_num(e.clava.turnos)) || 3))};   // 📌 Clavar a la pared (2026-10-26)
      if(e.seguroCritico && caras > 1) o.seguroCritico = true;
      if(porTiradaDe(e)) o.porTirada = porTiradaDe(e);   // 💨 (2026-11-09)
      if(e.soloCritico) o.soloCritico = true;
      o.requiereDano = requiereDanoDe(e);
      o.res = null; o.omitido = false; o.motivo = ''; o.aplicar = o.trae ? 'pedido-lados' : '';   // 🪝 (2026-11-05: 'pedido-mapa', que las pantallas viejas no conocen y no toman)
      o.aplicado = false; o.nota = '';
      return o;
    }).filter(e => e.nombre);
  }

  const efectoResuelto = ef => ef.omitido || ef.aplicado || (ef.res && !ef.res.exito);
  // Si ya no queda ningún efecto por resolver, el duelo termina.
  function cerrarSiListo(m){
    if(m.fase !== 'efectos') return;
    if((m.efectos || []).every(efectoResuelto)){ m.fase = 'fin'; m.estado = 'resuelto'; }
  }

  // El atacante (o el GM) tira el dado de un efecto: el dado a la vista, «funcionó» o «no funcionó».
  // `aMano` = {exito} (2026-10-17): el resultado elegido a mano, sin tirar el dado (el dado extra de daño, si funciona, se tira igual).
  async function tirarEfecto(id, i, aMano){
    const ref = col().doc(id);
    let publicar = null, anuncio = '';
    await fbDb.runTransaction(async tx => {
      publicar = null; anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      const ef = (m.efectos || [])[i];
      if(m.fase !== 'efectos' || !ef || ef.res || ef.omitido || yetaFrena(m, 'efectos')) return;
      const r = {dado: 0, exito: true, extra: null};
      if(aMano){ r.exito = !!aMano.exito; r.manual = true; }
      else if(!siempreEf(ef)){
        r.dado = 1 + Math.floor(Math.random() * ef.caras);
        r.exito = r.dado >= ef.caras - ef.exitos + 1;
        if(ef.porTirada) porTiradaResolver(ef, r);
      }
      if(r.exito && ef.dado && typeof tirarDados === 'function'){
        const x = tirarDados(ef.dado);
        if(x) r.extra = {formula: x.formula, total: x.total, rolls: (x.rolls || []).slice(0, 10)};
      }
      ef.res = r;
      m.efectos = m.efectos.map((e, k) => k === i ? ef : e);
      cerrarSiListo(m);
      tx.update(ref, cambiosDe(m));
      if(aMano){ anuncio = `✍ ${ef.nombre} de ${m.atacante.nombre} sobre ${m.defensor.nombre}, a mano: ${r.exito ? 'funcionó' : 'no funcionó'}`; return; }
      if(!siempreEf(ef)) publicar = {origen: `${m.atacante.nombre} · ${ef.nombre} ${pctEf(ef)}%`, r: {formula: `1d${ef.caras}`, rolls: [r.dado], mod: 0, total: r.dado, ...(r.exito ? {destacar: 'idx:0'} : ef.porTirada ? {destacar: 'crit:1'} : {}), ...quienDeLado(m.atacante)}};   // 😞 el 1d20 con tabla (Pedos/Nube) que no alcanzó ningún renglón: la carita triste del dado (dueño, 2026-11-09)
      anuncio = r.exito ? `✔ ${ef.nombre}${siempreEf(ef) ? '' : ' (' + pctEf(ef) + '%)'} de ${m.atacante.nombre} sobre ${m.defensor.nombre}: ${siempreEf(ef) ? '' : 'salió ' + r.dado + ' → '}${r.txt ? r.txt : '¡FUNCIONÓ!'}${r.extra ? ' · ' + ef.dado + ' = ' + r.extra.total : ''}`
        : `✘ ${ef.nombre} (${pctEf(ef)}%) de ${m.atacante.nombre} sobre ${m.defensor.nombre}: salió ${r.dado} → no funcionó`;
    });
    if(publicar && typeof mesaPublicar === 'function'){ try{ mesaPublicar(publicar.origen, conOculta(id, publicar.r)); }catch(err){} }
    anunciarMesa(anuncio, id);
  }

  /* Todos los efectos con dado, juntos (2026-10-04, pedido del dueño: «para que pegar con un arma no sea una eternidad»): un solo botón tira un
     dado por cada efecto que lo necesite; la Mesa recibe UNA tirada con todos los dados y una línea con lo que funcionó y lo que no; el cuadro
     muestra el tablero (qué dado va con qué efecto, con qué número funciona, qué salió). */
  /* 💧 El agua y el rayo (2026-10-17, dueño): quien está parado en un charco (el mapa: `enAgua`, vtt-hexgrid/js/50) tiene el doble de chance
     de quedar Paralizado. Solo donde la pantalla sabe del mapa; en la ficha suelta o GM Tools queda igual. */
  // 📦 Un objeto (token suelto con vida) no recibe estados (P306, 2026-11-25): los efectos que dejan un estado o curan quedan omitidos, a la vista.
  function objetoSinEstados(m, efs){
    if(!(m && m.defensor && m.defensor.objeto)) return efs;
    // Un estado (con su spec, o por el nombre de un estado de la lista), una cura o No2; no lo que mueve (empuja, trae, vuela, clava) ni lo que trae
    // su propio daño (`dado`).
    const esEstado = ef => !!(ef.spec || ef.cura || ef.no2 !== undefined
      || (typeof EstadosAplicar !== 'undefined' && EstadosAplicar.presetPorNombre && EstadosAplicar.presetPorNombre(ef.nombre)));
    return (efs || []).map(ef => ef && !ef.omitido && !ef.dado && !ef.empuja && !ef.trae && !ef.vuela && !ef.clava && esEstado(ef)
      ? {...ef, omitido: true, motivo: '📦 es un objeto: no recibe estados'} : ef);
  }
  function aguaParalisis(m, efs0){
    const efs = objetoSinEstados(m, efs0);
    let t = null;
    try{ t = typeof enAgua === 'function' && typeof tokens !== 'undefined' && m.defensor ? tokens.get(m.defensor.tokenId) : null; }catch(err){ t = null; }
    if(!t || !enAgua(t)) return efs;
    return (efs || []).map(ef => ef && ef.nombre === 'Parálisis' && _num(ef.caras) > _num(ef.exitos)
      ? {...ef, exitos: Math.min(_num(ef.caras), _num(ef.exitos) * 2), detalle: `${ef.detalle ? ef.detalle + ' ' : ''}(💧 en el agua: el doble de chance.)`.slice(0, 200)} : ef);
  }
  async function tirarEfectos(id){
    const ref = col().doc(id);
    let publicar = null, anuncio = '';
    await fbDb.runTransaction(async tx => {
      publicar = null; anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.fase !== 'efectos' || yetaFrena(m, 'efectos')) return;
      const dados = [], partes = [];
      m.efectos = (m.efectos || []).map(e => {
        if(!e || e.res || e.omitido || !necesitaTiradaEf(e)) return e;
        const ef = {...e}, r = {dado: 0, exito: true, extra: null};
        if(!siempreEf(ef)){
          r.dado = 1 + Math.floor(Math.random() * ef.caras);
          r.exito = r.dado >= ef.caras - ef.exitos + 1;
          if(ef.porTirada) porTiradaResolver(ef, r);
          dados.push({caras: ef.caras, dado: r.dado, exito: r.exito, tabla: !!ef.porTirada});
        }
        if(r.exito && ef.dado && typeof tirarDados === 'function'){
          const x = tirarDados(ef.dado);
          if(x) r.extra = {formula: x.formula, total: x.total, rolls: (x.rolls || []).slice(0, 10)};
        }
        ef.res = r;
        partes.push(`${r.exito ? '✔' : '✘'} ${ef.nombre}${siempreEf(ef) ? '' : ` ${pctEf(ef)} % (salió ${r.dado} en d${ef.caras})`}${r.txt ? ' → ' + r.txt : ''}${r.extra ? ` · ${ef.dado} = ${r.extra.total}` : ''}`);
        return ef;
      });
      if(!partes.length) return;
      cerrarSiListo(m);
      tx.update(ref, cambiosDe(m));
      // Los dados que funcionaron brillan en 3D como el d20 del crítico (2026-10-04, dueño): `destacar: 'idx:…'`.
      const ok = dados.map((x, k) => x.exito ? k : -1).filter(k => k >= 0);
      if(dados.length) publicar = {origen: `${m.atacante.nombre} · Efectos del golpe`, r: {formula: dados.map(x => `1d${x.caras}`).join('+'), rolls: dados.map(x => x.dado), mod: 0, total: dados.reduce((a, x) => a + x.dado, 0),
        ...(ok.length ? {destacar: 'idx:' + ok.join(',')} : dados.length === 1 && dados[0].tabla ? {destacar: 'crit:1'} : {}), ...quienDeLado(m.atacante)}};   // 😞 (2026-11-09)
      anuncio = `🎲 Efectos de ${m.atacante.nombre} sobre ${m.defensor.nombre}: ${partes.join(' · ')}`;
    });
    if(publicar && typeof mesaPublicar === 'function'){ try{ mesaPublicar(publicar.origen, conOculta(id, publicar.r)); }catch(err){} }
    anunciarMesa(anuncio, id);
  }

  // Pedir «Aplicar» (lo ejecuta el mapa del GM) o dar por hecho uno que se hace a mano.
  // ✔ Pedir que se aplique el efecto `i` (el botón «✔ Aplicar … sobre …», o solo, por el reloj). → true si se pidió.
  // 🚫 (2026-11-02) Antes de pedir la aplicación, la pantalla de quien lo usa puede elegir algo (la Anulación: qué estado mágico le saca):
  // cfgEscuchar.antesDeAplicar(d, ef) → cambios extra para el efecto ({anulaElegido}), {} si no hay nada que elegir, o null si se canceló.
  async function efAplicarPedir(d, i, auto){
    let extra = {};
    if(cfgEscuchar.antesDeAplicar) try{ extra = await cfgEscuchar.antesDeAplicar(d, (d.efectos || [])[i]); }catch(err){ console.error(err); extra = {}; }
    if(extra === null) return false;
    // 🧪 Lo que suma quien lo usa (los stacks de veneno de más del Anillo del pantano o los Guantes del envenenador; la cura de más de Manos de
    // curandero) se calcula ACÁ, en la pantalla de quien lo usa, y viaja con el pedido (2026-11-07). Quien lo aplique usa estos números.
    const ef0 = (d.efectos || [])[i], sp0 = ef0 ? specDeEfecto(ef0) : null, congelado = {};
    if(sp0){
      try{ if(cfgEscuchar.stacksExtra && /veneno/i.test(String(sp0.nombre || ''))) congelado.stacksExtra = Math.max(0, Math.round(_num(cfgEscuchar.stacksExtra(d, sp0)))); }catch(err){}
      try{ if(cfgEscuchar.curaExtra && (sp0.cura || _num(sp0.hp) > 0 || _num(sp0.hpTurno) > 0)) congelado.curaExtra = Math.max(0, Math.round(_num(cfgEscuchar.curaExtra(d, sp0)))); }catch(err){}
      try{ if(cfgEscuchar.extraEfecto) Object.assign(congelado, cfgEscuchar.extraEfecto(d, sp0) || {}); }catch(err){}   // 🕊 las pasivas del Support (P486)
    }
    // Desde la segunda tanda de pruebas (2026-11-05) todo efecto se pide como 'pedido-lados': lo toma la pantalla que ve a los dos.
    try{ await marcarEfecto(d.id, i, {...congelado, ...(extra || {}), aplicar: 'pedido-lados'}, auto); return true; }
    catch(err){ console.error(err); _toast('No se pudo pedir la aplicación'); return false; }
  }
  /* ⏱ El «✔ Aplicar» se aprieta solo (2026-12-17, dueño: «me olvidé de apretar estos botones en un duelo, y se veían los duelos minimizados desde los
     jugadores sin poder hacer mucho… deberían apretarse solos pasada cierta cantidad de segundos»): EF_AUTO_MS después de que esta pantalla vio el
     botón por primera vez, en la de quien maneja al que lo usa (el GM, si es un creep); la del GM, si ataca un personaje, espera EF_AUTO_GM_MS (por
     si el jugador no está). El botón muestra la cuenta. Con la Anulación (hay que elegir), no: sigue esperando el clic. Solo una pantalla lo pide:
     `marcarEfecto(…, soloLibre)` no pisa un pedido que ya está. */
  const EF_AUTO_MS = 12000, EF_AUTO_GM_MS = 25000;
  const efAuto = new Map();   // `${id}:${i}` → {hasta, timer}
  function efAutoArmar(d, i, b){
    const ef = (d.efectos || [])[i];
    if(!ef || ef.aplicar || ef.aplicado || ef.anula || (ef.spec && ef.spec.anula)) return;
    const mio = esMio(d.atacante) || (d.atacante && d.atacante.tipo === 'creep' && soyGM());
    if(!mio && !soyGM()) return;
    const clave = d.id + ':' + i;
    let a = efAuto.get(clave);
    if(!a){
      a = {hasta: Date.now() + (mio ? EF_AUTO_MS : EF_AUTO_GM_MS)};
      a.timer = setTimeout(() => {
        const dd = actual && actual.id === d.id ? actual.dato : null, e = dd && (dd.efectos || [])[i];
        if(!dd || dd.fase !== 'efectos' || !e || e.aplicar || e.aplicado) return;
        efAplicarPedir(dd, i, true);
      }, a.hasta - Date.now());
      efAuto.set(clave, a);
    }
    const txt = b.textContent, pinta = () => { if(!b.isConnected || b.disabled) return clearInterval(t); const q = Math.max(0, Math.ceil((a.hasta - Date.now()) / 1000)); b.textContent = `${txt} · solo en ${q} s`; };
    const t = setInterval(pinta, 500); pinta();
  }
  async function marcarEfecto(id, i, cambios, soloLibre){
    const ref = col().doc(id);
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      const ef = (m.efectos || [])[i];
      if(m.fase !== 'efectos' || !ef || ef.aplicado || (soloLibre && ef.aplicar) || (cambios && cambios.aplicar && yetaFrena(m, 'efectos'))) return;
      m.efectos = m.efectos.map((e, k) => k === i ? {...e, ...cambios} : e);
      cerrarSiListo(m);
      tx.update(ref, cambiosDe(m));
    });
  }
  async function terminarEfectos(id){
    const ref = col().doc(id);
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.fase !== 'efectos' || yetaFrena(m, 'efectos')) return;
      m.fase = 'fin'; m.estado = 'resuelto';
      tx.update(ref, cambiosDe(m));
    });
  }

  // Lo que el daño suma o resta según ESTE objetivo y ESTE ataque (por la espalda, Primera sangre, miedo, la Presa, el estandarte, la distancia del tiro).
  // Va sobre m.dano ya tirado; lo usan guardarDano y el daño compartido de un área (💥 2026-11-18).
  function sumarModsDelObjetivo(m){
    const be = m.ataque && m.ataque.espalda;   // por la espalda: el daño fijo del arma o la habilidad
    if(be && be.fijo) m.dano = {...m.dano, crudo: m.dano.crudo + be.fijo, mod: m.dano.mod + be.fijo, formula: `${m.dano.formula} +${be.fijo} espalda`.slice(0, 60)};
    const ps = m.ataque ? _num(m.ataque.primeraSangre) : 0;   // Primera sangre (anillo): el daño de su primer ataque del combate
    if(ps > 0) m.dano = {...m.dano, crudo: m.dano.crudo + ps, mod: m.dano.mod + ps, formula: `${m.dano.formula} +${ps} primera sangre`.slice(0, 60)};
    const qd = m.ataque ? _num(m.ataque.quietoDano) : 0;   // 💍 quieto: el daño (Puntería Certera) o el Ef.Esp (Foco Arcano) de los Buenos
    if(qd > 0) m.dano = {...m.dano, crudo: m.dano.crudo + qd, mod: m.dano.mod + qd, formula: `${m.dano.formula} +${qd} ${m.hab ? 'foco' : 'puntería'}`.slice(0, 60)};
    const mied = m.ataque ? _num(m.ataque.miedo) : 0;   // 😱 le tiene miedo al defensor: −N al daño
    if(mied > 0) m.dano = {...m.dano, crudo: Math.max(0, m.dano.crudo - mied), mod: m.dano.mod - mied, formula: `${m.dano.formula} −${mied} ${m.ataque.malviaje ? 'malviaje' : 'miedo'}`.slice(0, 60)};
    const prs = m.ataque ? _num(m.ataque.presa) : 0;   // 🎯 contra la presa: +2 al daño
    if(prs > 0) m.dano = {...m.dano, crudo: m.dano.crudo + prs, mod: m.dano.mod + prs, formula: `${m.dano.formula} +${prs} presa`.slice(0, 60)};
    const esdd = m.ataque && m.ataque.estandarte ? _num(m.ataque.estandarte.dano) : 0;   // 🚩 bajo el estandarte: +5 al daño
    if(esdd > 0) m.dano = {...m.dano, crudo: m.dano.crudo + esdd, mod: m.dano.mod + esdd, formula: `${m.dano.formula} +${esdd} estandarte`.slice(0, 60)};
    const tf = m.ataque && m.ataque.tiro ? _num(m.ataque.tiro.fijo) : 0;   // el bono del tiro: daño fijo de la distancia ideal (o la caída, negativo)
    if(tf) m.dano = {...m.dano, crudo: Math.max(0, m.dano.crudo + tf), mod: m.dano.mod + tf, formula: `${m.dano.formula} ${tf > 0 ? '+' : '−'}${Math.abs(tf)} ${m.ataque.tiro.motivo}`.slice(0, 60)};
  }
  // El atacante tiró el daño de su arma.
  async function guardarDano(id, r, efectos, o){
    const ref = col().doc(id);
    let mFinal = null;
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado !== 'esperando' || m.fase !== 'dano' || m.dano || yetaFrena(m, 'dano')) return;   // 😈 en pausa por Enyetar
      m.dano = {crudo: Math.max(0, Math.round(_num(r.total))), formula: String(r.formula || '').slice(0, 60), rolls: (r.rolls || []).slice(0, 20).map(_num), mod: _num(r.mod), reclamado: LIBRE, aplicado: false};
      if(m.hab && m.hab.soloTirada){ m.dano.aplicado = true; m.dano.cuenta = true; m.resultado = 'pego'; m.fase = 'fin'; m.estado = 'resuelto'; mFinal = m; tx.update(ref, cambiosDe(m)); return; }   // 🌩 no es daño: es la cuenta (js/118)
      if(o && o.defensaManual !== undefined && o.defensaManual !== null) m.dano.defensaManual = o.defensaManual === 'no' ? 'no' : Math.max(0, Math.round(_num(o.defensaManual)));   // ✍ (2026-10-15)
      m.dano.tiroBase = {total: m.dano.crudo, formula: m.dano.formula, rolls: m.dano.rolls, mod: m.dano.mod};   // 💥 lo tirado, sin lo de este objetivo (para compartirlo en un área)
      sumarModsDelObjetivo(m);
      const td = m.ataque && m.ataque.tiro && m.ataque.tiro.dado && typeof tirarDados === 'function' ? tirarDados(m.ataque.tiro.dado) : null;   // el primer disparo del combate: +1 dado
      if(td) m.dano = {...m.dano, crudo: m.dano.crudo + _num(td.total), rolls: [...m.dano.rolls, ...(td.rolls || []).map(_num)].slice(0, 20), formula: `${m.dano.formula} +${m.ataque.tiro.dado} (${_num(td.total)})`.slice(0, 60)};
      if(m.ataque && m.ataque.flecha && m.ataque.flecha.sinDano) m.dano = {...m.dano, crudo: 0, formula: `${m.ataque.flecha.nombre}: sin daño`.slice(0, 60)};   // el virote de red (2026-10-11)
      const critGolpe = !!(m.crit && m.crit.critico);
      let crudos = m.hab ? m.hab.efectos : efectos;
      if(m.ataque && m.ataque.sinEfectos) crudos = [];   // el segundo golpe del Proyectil perforante: los efectos se pierden después del primero
      if(!m.hab && m.ataque && m.ataque.flecha && Array.isArray(m.ataque.flecha.efectos)) crudos = [...(Array.isArray(crudos) ? crudos : []), ...m.ataque.flecha.efectos];   // 🏹 la flecha especial
      if(!m.hab){
        // ⚡ Critical Matters de un arma (2026-10-03): el efecto con `soloCritico` entra solo si el golpe fue crítico.
        crudos = (Array.isArray(crudos) ? crudos : []).filter(e => !(e && e.soloCritico) || critGolpe);
        // Drena vida de un arma (2026-10-03, regla del dueño): quien ataca se cura un % (`drenaPct`, 50 si no dice) de la vida que el golpe le
        // sacó de verdad al defensor (lo que frena la armadura no cuenta). No es un estado sobre el golpeado: lo aplica el mapa con el daño.
        const drenas = crudos.filter(esDrenaEf);
        if(drenas.length){ m.dano.drenaPct = Math.min(100, drenas.reduce((a, e) => a + (_num(e.drenaPct) > 0 ? _num(e.drenaPct) : 50), 0)); crudos = crudos.filter(e => !esDrenaEf(e)); }
        // Daño mágico de un arma (2026-10-03, rayo / hielo): se tira acá, ignora la Defensa (resta la Defensa especial) y queda AFUERA del
        // multiplicador del crítico (regla del dueño). Lo aplica el mapa junto con el daño.
        const magicos = crudos.filter(e => e && e.danoMagico && e.dado);
        if(magicos.length && typeof tirarDados === 'function'){
          // 🔥❄⚡ En su propia tirada (dueño, 2026-11-18: «sí», como el Meteoro): acá ya NO se tira; queda pendiente (`magicoPend`) y quien atacó la
          // tira aparte, con su botón y los dados de su elemento (tirarMagico/guardarMagico). Hasta entonces el daño no se aplica.
          const forms = magicos.filter(magDadoOk);
          if(forms.length) m.dano.magico = magicoDeEfectos(magicos);
          crudos = crudos.filter(e => !(e && e.danoMagico));
        }
      }
      // ☄ El segundo daño de una habilidad (el Meteoro: 2d6 de fuego además de los 4d6 físicos): se tira acá y lo aplica el mapa como el daño
      // elemental de un arma (directo a la vida, menos la resistencia a su elemento).
      const ext = m.hab && m.hab.dano && m.hab.dano.extra;
      if(ext && ext.formula && typeof tirarDados === 'function'){ const r2 = tirarDados(ext.formula); if(r2) m.dano.magico = {tipo: String(ext.tipo || 'fuego').slice(0, 20), total: Math.max(0, Math.round(_num(r2.total))), formula: String(r2.formula || ext.formula).slice(0, 60), rolls: (r2.rolls || []).slice(0, 12).map(_num)}; }
      m.efectos = aguaParalisis(m, normalizarEfectos(crudos));
      if(m.hab && m.contacto && m.contacto.resistioEstado) m.efectos = m.efectos.map(ef => ({...ef, omitido: true, motivo: `lo resistió (${etqContra(m)})`}));   // ⚡ danoSiempre: el daño entró, el estado no
      // «Seguro si es crítico» (2026-10-03): un efecto con porcentaje que, si el golpe fue crítico, entra sin tirar.
      if(m.crit && m.crit.critico) m.efectos = m.efectos.map(ef => ef.seguroCritico ? {...ef, caras: 1, exitos: 1, detalle: `${ef.detalle ? ef.detalle + ' ' : ''}(Fue crítico: entra seguro.)`.slice(0, 200)} : ef);
      // Regla del dueño (2026-10-03), característica del Sangrado: si entra con un golpe CRÍTICO de arma es permanente, aunque diga turnos —
      // venga del arma o de la habilidad con la que se atacó (Ejecución «con tu arma», Critical Matters…). Solo hay crítico con un arma.
      if(m.crit && m.crit.critico) m.efectos = m.efectos.map(sangradoPermanente);
      // (La regla «un golpe crítico no rompe armadura» se sacó el 2026-10-23, dueño: «eso se borra». Un crítico rompe armadura como cualquier golpe.)
      // 🔮 El Orbe salvaje (2026-11-04 con el daño; desde el 2026-11-19, dueño: «la solución sería que esta tirada no fuera automática»): solo con daño
      // especial (el de una habilidad que ignora la Defensa, o el elemental del arma). Si quien ataca lo lleva (cfgEscuchar.orbeSalvajeTipo, el mapa),
      // queda pendiente (`dano.salvaje.pend`): su 1d6 es su propio paso en el cuadro (tirarSalvaje) y recién después se aplica el daño.
      const especial = (m.hab && m.hab.dano && m.hab.dano.ignoraDef && m.resultado === 'pego') || (m.dano.magico && !m.dano.magico.pend && _num(m.dano.magico.total) > 0);
      if(especial) salvajePendiente(m);
      tx.update(ref, cambiosDe(m));
    });
  }
  // ¿Lleva un Orbe salvaje quien ataca? → deja `dano.salvaje = {pend, nombre, domado}` (el d6 lo tira después quien maneja al atacante).
  function salvajePendiente(m){
    if(typeof cfgEscuchar.orbeSalvajeTipo !== 'function' || !m.dano || m.dano.salvaje) return;
    try{ const t = cfgEscuchar.orbeSalvajeTipo(m); if(t && t.tipo) m.dano.salvaje = {pend: true, nombre: String(t.nombre || 'Orbe salvaje').slice(0, 40), ...(t.tipo === 'domado' ? {domado: true} : {})}; }
    catch(err){ console.error('Duelo: el Orbe salvaje', err); }
  }

  /* 🔥⚡ Más de un daño de elemento en el mismo golpe (N15, dueño, 2026-12-23): los del mismo elemento se juntan en uno (el anillo suma una vez); con
     elementos distintos se tiran juntos y cada uno va por su lado (`partes`: su anillo, su resistencia, lo suyo: ×1,5, Escarcha, el salto…).
       magicoDeEfectos(efectos con dado) → {tipo, total, formula, rolls, pend, …lo suyo} o, con varios elementos, {…, partes: [{tipo, formula, …lo suyo}]}
       partesMag(magico) → [{tipo, formula, total, …}]: lo que sacó cada uno (los dados van en el orden de la fórmula). */
  const magDadoOk = e => !!String((e && e.dado) || '').trim() && (typeof parseDados !== 'function' || !!parseDados(e.dado));
  function magicoDeEfectos(magicos){
    const grupos = new Map();
    magicos.filter(magDadoOk).forEach(e => {
      const n = String(e.nombre || 'mágico'), el = (typeof Combatiente !== 'undefined' && Combatiente.elementoDe && Combatiente.elementoDe(n)) || n.toLowerCase();
      if(!grupos.has(el)) grupos.set(el, []);
      grupos.get(el).push(e);
    });
    const partes = [...grupos.values()].map(es => {
      const o = {tipo: String(es[0].nombre || 'mágico').slice(0, 20), formula: es.map(e => String(e.dado).trim()).join('+').slice(0, 60)};
      const con = f => es.find(f);   // lo de su elemento (Arma elemental, 2026-10-21)
      const mu = con(e => _num(e.mult) > 1), pd = con(e => e.porDano && e.porDano.estado), it = con(e => _num(e.identidadTurnos) > 0), ls = con(e => _num(e.luzSanadora) > 0);
      if(mu) o.mult = Math.min(3, _num(mu.mult));
      if(pd) o.porDano = (typeof Combatiente !== 'undefined' && Combatiente.porDanoNorm && Combatiente.porDanoNorm(pd.porDano))
        || {estado: String(pd.porDano.estado).slice(0, 40), cada: Math.max(1, Math.round(_num(pd.porDano.cada)) || 1), ...(pd.porDano.mas1 ? {mas1: true} : {})};   // con su mínimo, tope y turnos (2026-10-31)
      if(con(e => e.cadena)) o.cadena = true;
      if(it) o.identidadTurnos = Math.min(9, Math.round(_num(it.identidadTurnos)));   // 🌑 Arma siniestra: Herida sombría 2 turnos
      if(ls) o.luzSanadora = Math.min(100, Math.round(_num(ls.luzSanadora)));   // ☀ Arma luminosa: Luz sanadora (2026-10-31)
      return o;
    });
    if(!partes.length) return null;
    return partes.length === 1 ? {...partes[0], total: 0, rolls: [], pend: true}
      : {tipo: partes.map(p => p.tipo).join(' y ').slice(0, 60), total: 0, formula: partes.map(p => p.formula).join('+').slice(0, 60), rolls: [], pend: true, partes};
  }
  function partesMag(mg){
    if(!mg) return [];
    if(!Array.isArray(mg.partes) || !mg.partes.length) return [mg];
    const rolls = (mg.rolls || []).map(_num);
    let i = 0;
    const ps = mg.partes.map(p => {
      const x = typeof parseDados === 'function' ? parseDados(p.formula) : null, n = x ? x.dados.reduce((a, d) => a + d.n, 0) : 0;
      const suyos = rolls.slice(i, i + n); i += n;
      return {...p, rolls: suyos, total: Math.max(0, suyos.reduce((a, b) => a + b, 0) + _num(x && x.mod))};
    });
    const dif = _num(mg.total) - ps.reduce((a, p) => a + p.total, 0);   // un total corregido a mano: la diferencia, al primero
    if(dif) ps[0].total = Math.max(0, ps[0].total + dif);
    return ps;
  }
  // «4 + 2 (Anillo de chispa) × 1,5 − Res. = 6»: `mas` = lo que se le sumó (el anillo, la Afinidad, la Botella; lo anota el mapa).
  const magSuma = p => { const t = `${_fmt(_num(p.total))}${(p.mas || []).map(x => ` + ${_fmt(_num(x.v))} (${x.txt})`).join('')}`; return (p.mas || []).length && _num(p.mult) > 1 ? `(${t})${magMult(p)}` : t + magMult(p); };
  const magYa = mg => Array.isArray(mg.partes) && mg.partes.length && mg.partes[0].recibido !== undefined ? mg.partes : [mg];   // las partes ya aplicadas
  const magLinea = mg => magYa(mg).map(p => `${magIcono(p.tipo)} ${String(p.tipo).toLowerCase()} ${magSuma(p)}${p.resEl ? ` − ${p.resEl}` : ''} = ${entroDn(p)} directo`).join(' · ');

  /* 🔥❄⚡ El daño de elemento de un arma, en su propia tirada (dueño, 2026-11-18): quien atacó (o el GM por él) toca «🔥 Tirar el daño de fuego (1d6)»;
     se tira con los dados 3D del color del elemento (MAGICO_DADOS: los juegos de la librería), va a la Mesa en su línea y, con los dados quietos, queda
     en `dano.magico` (sin `pend`). Recién ahí se aplica el daño (aceptar / reclamar / la vista previa esperan: `magPend`). El Orbe salvaje, que depende
     de que haya daño especial, se tira en este momento. */
  const MAGICO_DADOS = {fuego: 'fire', hielo: 'ice', rayo: 'lightning', acido: 'acid', toxico: 'poison', luz: 'radiant', siniestro: 'necrotic'};
  const magPend = dn => !!(dn && dn.magico && dn.magico.pend);
  const magEstilo = tipo => MAGICO_DADOS[typeof Combatiente !== 'undefined' && Combatiente.elementoDe ? Combatiente.elementoDe(tipo) : ''] || 'force';
  let magicoTirando = '';
  async function tirarMagico(d){
    if(!d || !magPend(d.dano) || magicoTirando === d.id) return;
    const mg = d.dano.magico, r = typeof tirarDados === 'function' ? tirarDados(mg.formula) : null;
    if(!r){ _toast('La fórmula del daño de ' + mg.tipo + ' no es válida: ' + mg.formula); return; }
    magicoTirando = d.id;
    try{
      window.DUELO_RETENER = false;
      if(typeof mesaPublicar === 'function') await mesaPublicar(`${d.atacante.nombre} · ${magTitulo(mg.tipo)}`, {...r, quien: d.atacante.nombre, estiloDados: JSON.stringify({c: magEstilo(mg.tipo)}),
        ...(d.atacante.tipo === 'creep' ? {desde: 'gm'} : {})}).catch(() => {});
      await new Promise(res => esperarDados(res));
      await guardarMagico(d.id, r);
    }catch(err){ console.error('Duelo: el daño de elemento', err); _toast('No se pudo anotar el daño de ' + mg.tipo); }
    finally{ magicoTirando = ''; }
  }
  async function guardarMagico(id, r){
    const ref = col().doc(id);
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.fase !== 'dano' || !m.dano || !magPend(m.dano) || yetaFrena(m, 'dano')) return;
      const {pend, ...resto} = m.dano.magico;
      m.dano = {...m.dano, magico: {...resto, total: Math.max(0, Math.round(_num(r.total))), formula: String(r.formula || resto.formula || '').slice(0, 60), rolls: (r.rolls || []).slice(0, 12).map(_num)}};
      if(_num(m.dano.magico.total) > 0) salvajePendiente(m);
      tx.update(ref, cambiosDe(m));
    });
  }

  /* 🔮 El d6 del Orbe salvaje, a la vista (2026-11-19, dueño: «la solución sería que esta tirada no fuera automática»): su propio paso en el cuadro, como
     el daño de elemento. Quien maneja al atacante (o el GM por él) toca «🔮 Orbe salvaje · 🎲 Tirar 1d6» o lo elige a mano; el dado rueda (Mesa, dados
     3D) y, quieto, queda en `dano.salvaje` = {d, mult, propio, nombre} (Combatiente.orbeSalvaje: 6 → ×2, el domado ×3; 1 → le entra también a quien
     atacó; 2–5 nada). Recién ahí se aplica el daño (aceptar / reclamar / la vista previa esperan: `salvPend`). */
  const salvPend = dn => !!(dn && dn.salvaje && dn.salvaje.pend);
  const danoPend = dn => magPend(dn) || salvPend(dn);
  let salvajeTirando = '';
  async function tirarSalvaje(d, aMano){
    if(!d || !d.dano || !salvPend(d.dano) || salvajeTirando === d.id) return;
    const sv = d.dano.salvaje;
    let r = null;
    if(aMano !== undefined && aMano !== null){
      const txt = String(aMano).trim().replace(/\s+/g, '');
      if(/^\d+$/.test(txt)){ const n = parseInt(txt, 10); if(n >= 1 && n <= 6) r = {formula: '1d6 (manual)', rolls: [n], mod: 0, total: n}; }
      if(!r){ _toast('Escribí un número del 1 al 6'); return false; }
    }else r = typeof tirarDados === 'function' ? tirarDados('1d6') : null;
    if(!r){ _toast('No se pudo tirar el 1d6 del ' + sv.nombre); return false; }
    salvajeTirando = d.id;
    try{
      window.DUELO_RETENER = false;
      if(typeof mesaPublicar === 'function') await mesaPublicar(`${d.atacante.nombre} · 🔮 ${sv.nombre}${r.formula.includes('manual') ? ' (manual)' : ''}`, conOculta(d.id, {...r, quien: d.atacante.nombre,
        ...(d.atacante.tipo === 'creep' ? {desde: 'gm'} : {})})).catch(() => {});   // 🙈 (P320) contra un escondido, marcada como el resto de su duelo
      await new Promise(res => esperarDados(res));
      const dado = Math.max(1, Math.min(6, Math.round(_num(r.total))));
      const x = typeof Combatiente !== 'undefined' && Combatiente.orbeSalvaje ? Combatiente.orbeSalvaje({orbeSalvaje: sv.domado ? 'domado' : true}, dado)
        : {propio: dado === 1, mult: dado === 6 ? (sv.domado ? 3 : 2) : 1};
      const fin = {d: dado, mult: _num(x.mult) || 1, propio: !!x.propio, nombre: sv.nombre, ...(sv.domado ? {domado: true} : {}), ...(r.formula.includes('manual') ? {manual: true} : {})};
      let mFinal = null;
      const ref = col().doc(d.id);
      await fbDb.runTransaction(async tx => {
        mFinal = null;
        const doc = await tx.get(ref);
        if(!doc.exists) return;
        const m = {...doc.data()};
        if(m.fase !== 'dano' || !m.dano || !salvPend(m.dano)) return;
        m.dano = {...m.dano, salvaje: fin};
        mFinal = m;
        tx.update(ref, cambiosDe(m));
      });
      if(mFinal && typeof cfgEscuchar.orbeSalvajeAnunciar === 'function') try{ cfgEscuchar.orbeSalvajeAnunciar(mFinal, fin, {sinDados: true}); }catch(err){}
      return true;
    }catch(err){ console.error('Duelo: el Orbe salvaje', err); _toast('No se pudo anotar el ' + sv.nombre); return false; }
    finally{ salvajeTirando = ''; }
  }

  // Los efectos que la habilidad le suma al golpe (2026-10-10, Tajear): los de siempre y, si fue crítico, los de ⚡ Critical Matters. Uno de
  // Critical Matters con el mismo nombre que uno de siempre lo REEMPLAZA («de una manera si no es crítico, más intensa si lo es»): Tajear deja
  // Sangrado 3 o, con crítico, Sangrado 5; Lisiar, Lesión −1 o −2. Lo que no se repite se suma, como antes.
  function efectosDeHabilidad(d){
    const normales = (d.ataque && d.ataque.efectos) || [];
    const crit = (d.crit && d.crit.critico && d.ataque && d.ataque.critico && d.ataque.critico.efectos) || [];
    const clave = e => String((e && (e.nombre || (e.spec && e.spec.nombre))) || '').trim().toLowerCase();
    const reemplaza = new Set(crit.map(clave).filter(Boolean));
    return [...normales.filter(e => !reemplaza.has(clave(e))), ...crit];
  }

  /* ---------- resumen final en la Mesa ---------- */
  // Un renglón por cosa que pasó, para la línea de reporte de la Mesa.
  function lineasResumen(d){
    const L = [];
    const arma = d.ataque.armaNombre ? 'con ' + d.ataque.armaNombre : 'sin arma';
    if(d.hab) L.push(`${d.atacante.nombre} → ${d.defensor.nombre} · ✨ ${d.hab.nombre}${d.hab.sinOposicion ? '' : ' (' + etqTira(d) + ' contra ' + etqContra(d) + ')'}`);
    else L.push(`${d.atacante.nombre} → ${d.defensor.nombre} · ${nombreAtq(d)} ${arma} (Tipo ${_fmt(_num(d.ataque.tipoDado))})${modsTxt(d, d.atacante && d.atacante.tipo === 'creep') ? ' · ' + modsTxt(d, d.atacante && d.atacante.tipo === 'creep') : ''}`);   // 🙈 la Mesa la ven todos: de un creep, solo lo público
    const defNom = d.defensa && d.defensa.modo === 'parry' ? 'Parry' + (d.defensa.itemNombre ? ' con ' + d.defensa.itemNombre : '') : d.defensa && d.defensa.modo === 'parrydist' ? 'Parry a distancia' + (d.defensa.itemNombre ? ' con ' + d.defensa.itemNombre : '') : 'Evasión';
    if(d.hab){
      if(d.pdg && d.eva) L.push(`${etqTira(d)} ${d.pdg.total} contra ${etqContra(d)} ${d.eva.total} → ${d.contacto && d.contacto.gana === 'atacante' ? 'funcionó' : 'se resistió'}${d.contacto && d.contacto.desempate ? ' (por desempate)' : ''}`);
    }
    else if(d.pdg && d.eva) L.push(`Contacto: PdG ${d.pdg.total} contra ${defNom} ${d.eva.total} → ${d.contacto && d.contacto.gana === 'atacante' ? 'pegó' : 'el defensor ganó'}${d.contacto && d.contacto.desempate ? ' (por desempate)' : ''}`);
    if(d.fuerza && d.bloqueo) L.push(`Bloqueo: Fuerza del golpe ${d.fuerza.total} contra Bloqueo ${d.bloqueo.total} → ${d.bloq && d.bloq.gana === 'defensor' ? 'bloqueado' : 'no alcanzó'}${d.bloq && d.bloq.desempate ? ' (por desempate)' : ''}`);
    if(d.crit && d.crit.critico) L.push(`¡Crítico ×${d.crit.mult}!${d.crit.mult > 1 ? '' : ' (el d20 no alcanzó a multiplicar, pero ignora la Defensa)'} (d20: ${(d.crit.d20 || []).join(', ')})`);
    else if(d.crit && d.crit.objeto) L.push('📦 Contra un objeto no hay crítico');   // (2026-11-25, P306 b)
    const dn = (eqTaparMesa(d) ? danoSinEquipo : x => x)(danoSinRes(d.dano));   // (la Mesa la ven todos: sin el número de la resistencia de quien lo recibe, P297)
    let juntoMag = false;   // 🔥 el elemental ya fue en la línea del daño
    if(dn && dn.aplicado){
      const crit = d.resultado === 'pego' && d.crit && d.crit.critico;
      if(dn.invulnerable) L.push('Daño: era Invulnerable, no hizo nada');
      else if(tieneCuenta(dn) && !dn.manual && magJunto(dn) && (juntoMag = true)) L.push(`Daño: ${d.ataque.armaNombre || 'el golpe'} ${cuentaTxt(dn)} · ${magLinea(dn.magico)} · total ${_fmt(entroDn(dn) + entroDn(dn.magico))} (vida ${vidaCambioDn(dn)})`);   // 🔥 (2026-11-04)
      else if(tieneCuenta(dn) && !dn.manual) L.push(`Daño: ${cuentaTxt(dn)} (vida ${vidaCambioDn(dn)})`);
      else if(d.hab && dn.ignoraDef && !dn.manual) L.push(`Daño ${d.hab.dano ? d.hab.dano.tipo : 'mágico'}: ${dn.golpe} directo a la vida${dn.cargaMult ? ` (${dn.cargaMult})` : ''}${dn.freno ? ` (lo frenan: ${dn.freno})` : ''} (vida ${vidaCambioDn(dn)})`);
      else if(dn.manual) L.push(`Daño: ${dn.golpe} (se aplicó a mano)`);
      else if(crit) L.push(`Daño: ${dn.crudo} × ${dn.mult} = ${dn.golpe} derecho a la vida (vida ${vidaCambioDn(dn)})`);
      else if(dn.mitad) L.push(`Daño: pasó la mitad → ${entroDn(dn)} (vida ${vidaCambioDn(dn)})`);
      else if(magJunto(dn) && (juntoMag = true)) L.push(`Daño: ${d.ataque.armaNombre || 'el golpe'} ${dn.crudo} − ${defTxt(dn)}${dn.freno ? ` − ${dn.freno}` : ''} = ${entroDn(dn)} · ${magLinea(dn.magico)} · total ${_fmt(entroDn(dn) + entroDn(dn.magico))} (vida ${vidaCambioDn(dn)})`);   // 🔥 el golpe y el elemental en UNA línea que cierra (dueño, 2026-11-04)
      else L.push(`Daño: ${dn.crudo} − ${defTxt(dn)}${dn.freno ? ` − ${dn.freno}` : ''} = ${entroDn(dn)} (vida ${vidaCambioDn(dn)})`);
    }
    if(juntoMag) L.push(`   (${magIcono(dn.magico.tipo)} ${dn.magico.formula}: ignora la Defensa, sin multiplicar por crítico)`);
    else if(dn && dn.magico) L.push(`${magTitulo(dn.magico.tipo)}: ${magYa(dn.magico).map(magSuma).join(' y ')} (${dn.magico.formula}; ignora la Defensa, sin multiplicar${dn.magico.resEl ? `; − ${dn.magico.resEl}` : ''})${dn.magico.recibido !== undefined ? ` → recibió ${entroDn(dn.magico)}` : ''}${dn.magico.hpDespues !== undefined ? ` (vida ${vidaDn(dn.magico.hpAntes, dn.magico.extraAntes, dn.magico.hpMax || dn.hpMax)} → ${vidaDn(dn.magico.hpDespues, dn.magico.extraDespues, dn.magico.hpMax || dn.hpMax)})` : ''}`);
    if(dn && dn.porDano) L.push(`${dn.porDano.estado} ×${dn.porDano.stacks} (por ${dn.porDano.entro} de daño)${dn.porDano.manual ? ' (a mano)' : ''}`);
    if(dn && dn.luzSanadora) L.push(`☀ Luz sanadora (${_num(dn.luzSanadora.pct)} %): ${dn.luzSanadora.quien || d.atacante.nombre} se cura ${dn.luzSanadora.monto}${dn.luzSanadora.manual ? ` (a mano${dn.luzSanadora.motivo ? ': ' + dn.luzSanadora.motivo : ''})` : dn.luzSanadora.hpAntes !== undefined && dn.luzSanadora.hpAntes !== null ? ` (${dn.luzSanadora.hpAntes} → ${dn.luzSanadora.hpDespues} HP)` : ''}`);
    if(dn && dn.drena) L.push(`Drena: ${dn.drena.quien || d.atacante.nombre} se cura ${dn.drena.monto}${dn.drena.manual ? ` (a mano${dn.drena.motivo ? ': ' + dn.drena.motivo : ''})` : `${dn.drena.hpAntes !== undefined && dn.drena.hpAntes !== null ? ` (${dn.drena.hpAntes} → ${dn.drena.hpDespues} HP)` : ''}${_num(dn.drena.excedente) ? ` · Vida extra ${dn.drena.excedente}` : ''}${dn.drena.nota ? ' · ' + dn.drena.nota : ''}`}`);
    if(dn && dn.espinas) L.push(`Espinas: ${dn.espinas.quien || d.atacante.nombre} recibe ${dn.espinas.monto} de daño devuelto${dn.espinas.manual ? ' (a mano)' : dn.espinas.hpAntes !== undefined && dn.espinas.hpAntes !== null ? ` (${dn.espinas.hpAntes} → ${dn.espinas.hpDespues} HP)` : ''}`);
    if(dn && dn.espejo) L.push(`Espejo: ${dn.espejo.quien || d.atacante.nombre} recibe ${dn.espejo.monto} de daño especial devuelto${dn.espejo.manual ? ' (a mano)' : dn.espejo.hpAntes !== undefined && dn.espejo.hpAntes !== null ? ` (${dn.espejo.hpAntes} → ${dn.espejo.hpDespues} HP)` : ''}`);
    if(d.resultado === 'mitad') L.push(`Durabilidad: ${d.defensa && d.defensa.itemNombre ? d.defensa.itemNombre : 'el objeto que bloqueó'} pierde 1 punto`);
    (d.efectos || []).forEach(ef => {
      if(ef.omitido) L.push(`— ${ef.nombre}: no entró (${ef.motivo || 'sin daño'})`);
      else if(ef.res && !ef.res.exito) L.push(`✘ ${ef.nombre} (${pctEf(ef)} %): no funcionó`);
      else if(ef.aplicado) L.push(`✔ ${ef.nombre}${siempreEf(ef) ? '' : ' (' + pctEf(ef) + ' %)'}: aplicado${ef.nota ? ' · ' + ef.nota : ''}`);
      else L.push(`? ${ef.nombre}: quedó sin resolver`);
    });
    const fin = d.contacto && d.contacto.caido ? `${d.defensor.nombre} está caído: no esquiva y el área no lo alcanza` : d.hab ? {pego: 'La habilidad funcionó', fallo: 'El objetivo la resistió'}[d.resultado] : {pego: 'El golpe pegó', fallo: 'El golpe falló', bloqueado: 'El golpe fue bloqueado', mitad: 'Pasó la mitad del daño', desarmado: `${d.ataque && d.ataque.desarme && d.ataque.desarme.quien ? d.ataque.desarme.quien : 'Lo'} desarmó al otro`}[d.resultado];
    if(fin) L.push(`Resultado: ${fin}`);
    return L;
  }

  /* 📜 Lo que pasó, en una frase (dueño, 2026-10-28: «cuando se termina un duelo, en la Mesa debe aparecer un resumen muy breve del outcome: "fulano le hizo
     Tiro a la rodilla a mengano. Le bajó X de daño y quedó rengo", o "... mengano esquivó". Ahí mismo, un botón "ver detalle del duelo" con el paso a paso»).
     La frase va en `texto` de la línea de la Mesa; el paso a paso (lineasResumen), en `formula`, plegado (comun/mesa.js). */
  function fraseResumen(d){
    const A = d.atacante.nombre, D = d.defensor.nombre;
    const que = d.hab ? `le hizo ${d.hab.nombre} a ${D}` : d.ataque.tipo === 'habilidad-arma' && d.ataque.habNombre ? `le hizo ${d.ataque.habNombre} a ${D}`
      : `atacó a ${D}${d.ataque.armaNombre ? ` con ${d.ataque.armaNombre}` : ''}`;
    const parry = d.defensa && (d.defensa.modo === 'parry' || d.defensa.modo === 'parrydist');
    const conItem = d.defensa && d.defensa.itemNombre ? ` con ${d.defensa.itemNombre}` : '';
    let fin = '';
    if(d.resultado === 'fallo') fin = d.hab ? `${D} lo resistió.` : parry ? `${D} lo paró${conItem}.` : `${D} esquivó.`;
    else if(d.resultado === 'bloqueado') fin = `${D} lo bloqueó${conItem}.`;
    else if(d.resultado === 'desarmado') fin = `${d.ataque && d.ataque.desarme && d.ataque.desarme.quien ? d.ataque.desarme.quien : D} desarmó al otro.`;
    else if(d.resultado === 'pego' || d.resultado === 'mitad'){
      const dn = d.dano || {}, partes = [];
      if(d.crit && d.crit.critico) partes.push(`¡Crítico ×${_fmt(d.crit.mult)}!`);
      if(d.resultado === 'mitad') partes.push('Pasó la mitad del golpe.');
      if(dn.invulnerable) partes.push(`${D} era invulnerable: no le hizo nada.`);
      else if(dn.aplicado){
        const entro = _num(dn.recibido) + _num(dn.vidaAbs) + (dn.magico ? _num(dn.magico.recibido) : 0);
        const hpFin = magJunto(dn) ? dn.magico.hpDespues : dn.hpDespues;   // 🔥 con el elemental del arma, la vida al final de los dos (2026-11-04)
        if(dn.manual) partes.push(`Le hizo ${_fmt(_num(dn.golpe))} de daño (a mano).`);
        else if(_num(hpFin) <= 0 && _num(dn.hpAntes) > 0 && entro > _num(dn.hpAntes)) partes.push(`Le hizo ${_fmt(entro)} de daño y ${D} ${d.defensor && d.defensor.objeto ? 'se rompió' : 'cayó'}.`);   // más que la vida que tenía (dueño, 2026-11-03: decía «le bajó 18» con 6 de vida)
        else{
          // 🔥 (2026-11-23) lo que lo frenó, de la cuenta del daño («Resistencia al fuego»…): antes decía siempre «la armadura o el escudo».
          const frenos = [...new Set((Array.isArray(dn.cuenta) ? dn.cuenta : []).filter(x => x && x.s === '−' && x.txt).map(x => String(x.txt)))];
          partes.push(entro > 0 ? `Le bajó ${_fmt(entro)} de vida.` : frenos.length ? `No le hizo daño (lo frenó: ${frenos.join(', ')}).` : (d.hab && d.hab.dano && d.hab.dano.diferencia && _num(dn.crudo) <= 0) ? 'No le hizo daño (empate: la diferencia es 0).' : 'No le hizo daño (lo frenaron la armadura o el escudo).');   // 🦟 (2026-12-07) el daño «la diferencia» en un empate
          if(_num(hpFin) <= 0 && _num(dn.hpAntes) > 0) partes.push(`${D} ${d.defensor && d.defensor.objeto ? 'se rompió 💥' : 'cayó'}.`);   // 📦 un objeto se rompe (2026-11-25)
        }
      }
      if((d.efectos || []).some(ef => ef && _num(ef.trae) > 0 && ef.aplicado && !ef.omitido && !ef.sinEfecto)) partes.push('Lo enganchó y lo arrastró hasta dejarlo pegado.');   // 🪝 Arrastrar (2026-11-04)
      if((d.efectos || []).some(ef => ef && ef.firme && ef.aplicado && !ef.omitido && !ef.sinEfecto)) partes.push('¡Inamovible! No lo mueven.');   // 🦶 (2026-11-12)
      // (2026-11-09, cola de pruebas 9: el efecto que frenó el Invulnerable —nota «no entró: …»— no cuenta como que «quedó con»: se dice aparte)
      const noEntro = ef => /^no entró/i.test(String(ef.nota || ''));
      // ✨ La purga y la cura no son estados (2026-11-19, Purificar del Protector: decía «Quedó con Purga, Curación»): se cuenta lo que hicieron.
      const esPurga = ef => !!(ef && (ef.purga || (ef.spec && ef.spec.purga))), esCura = ef => !!(ef && (_num(ef.cura) > 0 || (ef.spec && ef.spec.cura))), esRoboEf = ef => !!ef && /^robo$/i.test(String((ef.spec && ef.spec.nombre) || ef.nombre || '').trim()), noEstado = ef => esPurga(ef) || esCura(ef) || esRoboEf(ef);   // 🫳 el Robo tampoco (2026-12-04: decía «Quedó con Robo»)
      const est = (d.efectos || []).filter(ef => ef && ef.aplicado && !ef.omitido && !ef.sinEfecto && !noEntro(ef) && !(_num(ef.trae) > 0) && !ef.firme && !noEstado(ef)).map(ef => (ef.spec && ef.spec.nombre) || ef.nombre).filter(Boolean);   // el estado que quedó (Rompe armadura → «Armadura rota», 2026-11-03)
      if(est.length) partes.push(`Quedó con ${est.join(', ')}.`);
      (d.efectos || []).filter(ef => ef && ef.aplicado && !ef.omitido && noEstado(ef)).forEach(ef => {
        const nota = String(ef.nota || '').trim();
        if(esRoboEf(ef)){ partes.push(nota ? `${nota.charAt(0).toUpperCase()}${nota.slice(1)}.` : 'Le robó algo.'); return; }
        if(esPurga(ef)) partes.push(nota ? `${nota.charAt(0).toUpperCase()}${nota.slice(1)}.` : 'Le sacó el estado malo más reciente.');
        else partes.push(/^\+/.test(nota) ? `Lo curó ${nota}.` : nota ? `Curación: ${nota}.` : `Lo curó ${_fmt(_num(ef.cura) || _num(ef.spec && ef.spec.cura))}.`);
      });
      const frenados = (d.efectos || []).filter(ef => ef && ef.aplicado && !ef.omitido && noEntro(ef)).map(ef => (ef.spec && ef.spec.nombre) || ef.nombre).filter(Boolean);
      if(frenados.length) partes.push(`No le entró ${frenados.join(', ')} (${String((d.efectos.find(ef => ef && noEntro(ef)) || {}).nota).replace(/^no entró:\s*/i, '').replace(/\s*\(.*$/, '')}).`);
      // 🎲 Una chance que no salió (tanda 3 de docs/auditoria-tiradas.md, 2026-11-10: el duelo de chances decía «Funcionó» aunque el dado fallara)
      const noSalio = (d.efectos || []).filter(ef => ef && ef.res && !ef.res.exito && !ef.omitido).map(ef => ef.nombre).filter(Boolean);
      if(!partes.length && noSalio.length) partes.push(`No le entró ${noSalio.join(', ')}: no salió en el dado.`);
      if(!partes.length) partes.push(d.hab ? 'Funcionó.' : 'Le pegó.');
      fin = partes.join(' ');
    }
    return `${A} ${que}.${fin ? ' ' + fin : ''}`.slice(0, 300);
  }
  // Cuando un duelo termina, quien lo creó publica UNA línea de resumen en la Mesa (se «reclama» con `resumido`).
  async function publicarResumenSiCorresponde(d){
    const kRes = d.id + ':resumen' + (generacion(d) ? '#' + generacion(d) : '');
    if(d.estado !== 'resuelto' || d.resumido || d.creadoPor !== yo() || aplicando.has(kRes)) return;
    if(d.hab && (d.hab.soloTirada || d.hab.esquiva)) return;   // 🌩 la cuenta de proyectiles y el «¿Esquiva?» (js/118): ya los cuenta la Mesa con su línea
    aplicando.add(kRes);
    const ref = col().doc(d.id);
    let datos = null;
    try{
      await fbDb.runTransaction(async tx => {
        datos = null;
        const doc = await tx.get(ref);
        if(!doc.exists) return;
        const m = {id: d.id, ...doc.data()};
        if(m.resumido || m.estado !== 'resuelto') return;
        tx.update(ref, {resumido: true});
        datos = m;
      });
      if(datos){
        const linea = await fbDb.collection(fbRutaCampana('tiradas')).add({
          uid: yo(), jugador: fbMiembro.nombre, quien: '', origen: `⚔ Resumen del duelo · ${datos.atacante.nombre} → ${datos.defensor.nombre}`,
          formula: lineasResumen(datos).join('\n').slice(0, 900), texto: fraseResumen(datos), rolls: [], mod: 0, total: 0,
          ...((esOculto(datos) && ocultaMesa(datos.id, 'reporte', datos)) || {desde: 'reporte'}),   // 🙈 un duelo oculto: solo lo ve el bando del escondido
          cuando: firebase.firestore.FieldValue.serverTimestamp(),
        });
        // ↩ (parte B) qué línea de la Mesa es la de este resultado: si después se deshace con Enyetar, esa es la que se tacha.
        try{ await ref.update({'ataque.resumenMesa': linea.id}); }catch(err){ console.error('Duelo: no se pudo anotar la línea del resumen', err); }
      }
    }catch(err){ console.error('Duelo: no se pudo publicar el resumen', err); }
  }

  // Reclamar un pedido de «Aplicar» para que, con varias pestañas del GM, solo una lo ejecute.
  async function reclamarEfecto(id, i){
    const ref = col().doc(id);
    let mio = false;
    await fbDb.runTransaction(async tx => {
      mio = false;
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      const ef = (m.efectos || [])[i];
      if(!ef || ef.aplicado || yetaFrena(m, 'efectos') || (ef.aplicar !== 'pedido' && ef.aplicar !== 'pedido-gm' && ef.aplicar !== 'pedido-mapa' && ef.aplicar !== 'pedido-lados')) return;
      m.efectos = m.efectos.map((e, k) => k === i ? {...e, aplicar: 'en-curso'} : e);
      tx.update(ref, cambiosDe(m));
      mio = true;
    });
    return mio;
  }

  /* 💔 Un clic antes de recibir el daño (2026-10-17, dueño: «si en un ataque pasa el daño, el duelo debe tener la instancia de pasó tanto daño,
     menos tu armadura, apretá aplicar daño… tiene que haber una instancia donde el jugador hace un clic antes de recibir daño automatizado»):
     si el que recibe es un personaje o una invocación, el GM no aplica el daño hasta que su dueño (o quien tiene 🎮 su control) toca
     «💔 Aplicar el daño» (`dano.aceptado`); si el jugador no está, el GM lo hace «por él». Desde el 2026-10-22 también a un creep (dueño, después
     de la sesión en «El origen de las especies»: «como GM, parrié con un creep, el bloqueo falló y pasó la mitad del daño, pero nunca me apareció
     el anuncio "te entró X daño — aplicar"»): el GM lo aplica con su clic. */
  const pideAceptar = d => !!(d && d.defensor);
  // ✍ El botón chico «Otro valor» y, abierto, el campo con lo que sugiere el duelo ya escrito (lo que entra a la vida).
  function otroValorHtml(d, sugerido){
    const sug = Math.max(0, Math.round(_num(sugerido)));
    if(!otroValorAbierto.has(d.id)) return ` <button type="button" class="sec" data-dano-otro data-sug="${sug}" style="font-size:13px;padding:6px 12px;margin-left:6px">✍ Otro valor</button>`;
    return `<div class="duelo-man" style="justify-content:center;margin-top:8px">✍ Le entra a la vida: <input type="number" min="0" data-dano-valor value="${_esc(manual['otro:' + d.id] !== undefined ? manual['otro:' + d.id] : String(sug))}" style="width:70px">`
      + ` <button type="button" data-dano-valor-ok data-sug="${sug}">Aplicar este valor</button> <button type="button" class="sec" data-dano-otro-no>✕</button></div>`
      + `<div class="duelo-nota" style="margin-top:4px">El duelo sugiere ${_fmt(sug)}. Lo que escribas entra directo a la vida (sin restar Defensa ni escudos); lo que depende del daño se calcula con ese número.</div>`;
  }
  /* ✍ «Otro valor» (2026-11-06, dueño: «la instancia de aplicar el daño… la opción de aplicar a mano un valor diferente al que te sugiere el
     duelo»): `aMano = {valor, sugerido}` = lo que ENTRA A LA VIDA, tal cual (el mapa no le resta nada; lo que depende del daño se calcula con eso). */
  async function aceptarDano(id, valor, sugerido){
    const ref = col().doc(id);
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.fase !== 'dano' || !m.dano || m.dano.aplicado || m.dano.aceptado || danoPend(m.dano) || yetaFrena(m, 'dano')) return;
      m.dano = {...m.dano, aceptado: yo(), ...(valor !== undefined && valor !== null ? {aMano: {valor: Math.max(0, Math.round(_num(valor))), sugerido: Math.max(0, Math.round(_num(sugerido)))}} : {})};
      tx.update(ref, cambiosDe(m));
    });
  }
  // El GM (en el mapa) aplica el daño al HP: primero se «reclama» para que, con varias pestañas del GM, solo una lo aplique.
  async function reclamarAplicacion(id){
    const ref = col().doc(id);
    let mio = false;
    await fbDb.runTransaction(async tx => {
      mio = false;
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.fase !== 'dano' || !m.dano || m.dano.aplicado || tomado(m.dano) || danoPend(m.dano) || yetaFrena(m, 'dano')) return;
      if(pideAceptar(m) && !m.dano.aceptado) return;   // 💔 espera el OK de quien lo recibe
      m.dano = {...m.dano, reclamado: yo()};
      tx.update(ref, cambiosDe(m));
      mio = true;
    });
    return mio;
  }
  async function guardarAplicacion(id, info){
    const ref = col().doc(id);
    let anuncio = '', delatado = false;
    await fbDb.runTransaction(async tx => {
      anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.fase !== 'dano' || !m.dano || m.dano.aplicado) return;
      m.dano = {...m.dano, ...info, aplicado: true};
      delatado = delatadoEn(m);
      // ¿El golpe hizo daño? Los efectos que lo necesitan no entran si la armadura lo absorbió todo.
      const dn0 = m.dano;
      // 🛡/❤ (P227, dueño, 2026-10-27): lo que se lleva la Vida extra es daño (es vida); lo que se come un escudo, no (es el escudo).
      const hizoDano = dn0.invulnerable ? false : dn0.manual ? _num(dn0.golpe) > 0 : (_num(dn0.recibido) + _num(dn0.vidaAbs)) > 0;
      const sinDanoPor = _num(dn0.absorbido) > _num(dn0.vidaAbs) ? 'el golpe no hizo daño (lo frenaron la armadura y el escudo)' : 'el golpe no hizo daño (la armadura lo absorbió)';
      m.efectos = (m.efectos || []).map(ef => (ef.requiereDano && !hizoDano) ? {...ef, omitido: true, motivo: dn0.invulnerable ? 'era Invulnerable: el golpe no hizo nada' : sinDanoPor} : ef);
      if((m.efectos || []).length){ m.fase = 'efectos'; m.estado = 'esperando'; cerrarSiListo(m); }
      else{ m.fase = 'fin'; m.estado = 'resuelto'; }
      tx.update(ref, cambiosDe(m));
      const dn = (eqTaparMesa(m) ? danoSinEquipo : x => x)(danoSinRes(m.dano)), crit = m.resultado === 'pego' && m.crit && m.crit.critico;   // (la Mesa: sin el número de su resistencia, P297)
      anuncio = dn.manual ? `⚔ ${m.atacante.nombre} le pegó a ${m.defensor.nombre}${crit ? ' con crítico ×' + m.crit.mult : ''}: ${dn.golpe} de daño (aplicalo a mano)`
        : dn.invulnerable ? `⚔ ${m.atacante.nombre} → ${m.defensor.nombre}: Invulnerable, el golpe no hizo nada`
        : dn.aMano ? `✍ ${m.atacante.nombre} → ${m.defensor.nombre}: se aplicó a mano: ${_fmt(dn.aMano.valor)} de daño (el duelo sugería ${_fmt(dn.aMano.sugerido)}) (vida ${vidaCambioDn(dn)})`
        : tieneCuenta(dn) ? `${crit ? '💥' : dn.mitad ? '⚠' : '⚔'} ${m.atacante.nombre} → ${m.defensor.nombre}: ${cuentaTxt(dn)} (vida ${vidaCambioDn(dn)})`
        : crit ? `💥 ${m.atacante.nombre} → ${m.defensor.nombre}: ${dn.golpe} de daño (×${m.crit.mult}) derecho a la vida (vida ${vidaCambioDn(dn)})`
        : dn.mitad ? `⚠ ${m.atacante.nombre} → ${m.defensor.nombre}: pasó la mitad: ${entroDn(dn)} de daño (vida ${vidaCambioDn(dn)})`
        // El daño especial (ignora la Defensa): lo que lo frena va en `freno` (Defensa especial, Res. elemental) — no se repite como «Defensa» (2026-10-07).
        : dn.ignoraDef ? `⚔ ${m.atacante.nombre} → ${m.defensor.nombre}: ${dn.crudo}${dn.cargaMult ? ` (${dn.cargaMult})` : ''}${dn.freno ? ` − ${dn.freno}` : ''} = ${entroDn(dn)} de daño, directo a la vida (vida ${vidaCambioDn(dn)})`
        : `⚔ ${m.atacante.nombre} → ${m.defensor.nombre}: ${dn.crudo} − ${defTxt(dn)}${dn.freno ? ` − ${dn.freno}` : ''} = ${entroDn(dn)} de daño (vida ${vidaCambioDn(dn)})`;
      if(m.crit && m.crit.objeto) anuncio += ' · 📦 contra un objeto no hay crítico';   // (P306 b, 2026-11-25)
      if(_num(dn.ensana) > 0 && !dn.manual && !dn.aMano) anuncio += ` · 🦡 Ensañamiento: +${_num(dn.ensana)} al daño (tiene un estado negativo)`;   // (el Tejón de las cumbres, 2026-12-15; js/65)
      if(magJunto(dn) && !dn.manual && !dn.invulnerable && !dn.aMano) anuncio += ` · ${magIcono(dn.magico.tipo)} + ${dn.magico.recibido} de ${String(dn.magico.tipo).toLowerCase()} directo = ${_fmt(entroDn(dn) + entroDn(dn.magico))} en total (vida ${vidaCambioDn(dn)})`;   // 🔥 el elemental del arma en la misma cuenta (2026-11-04)
      if(_num(dn.mitiMiti) > 0 && !dn.manual && !tieneCuenta(dn)) anuncio += ` · 🛡 ${dn.mitiMitiNombre || 'su protector'} se llevó ${_num(dn.mitiMiti)} (${dn.mitiMitiTxt || 'Miti-Miti'})`;   // Miti-Miti (Tanque, 2026-10-11): lo que se llevó el protector
    });
    anunciarMesa(anuncio, delatado ? null : id);   // 🕶 si el golpe lo delató, la cuenta del daño ya va a la vista
  }

  // Empate con «+» en las dos (o en ninguna): el primero que elige par o impar decide; se tira un d6 y gana el que acierta.
  // La moneda rueda en 3D como cualquier otra tirada del duelo (regla del dueño, 2026-09-27): se publica en la Mesa
  // y `nReveal` (ver más abajo) hace que el cuadro espere a que el dado quede quieto antes de mostrar quién ganó.
  async function elegirParidad(id, quien, eleccion){
    const ref = col().doc(id);
    let anuncio = '', publicar = null;
    await fbDb.runTransaction(async tx => {
      anuncio = ''; publicar = null;
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado !== 'empate' || !m.empate || m.empate.moneda || yetaFrena(m, 'desempate')) return;   // ya lo eligió el otro (o 😈 en pausa por Enyetar)
      const par = m.empate.par;
      const resultado = 1 + Math.floor(Math.random() * 6);
      const esPar = resultado % 2 === 0;
      const acierta = (eleccion === 'par') === esPar;
      const gana = acierta ? quien : (quien === 'atacante' ? 'defensor' : 'atacante');
      const r = {gana, dif: 0, desempate: 'moneda', moneda: {quien, eleccion, resultado}};
      cerrarPar(m, par, r);
      anuncio = textoDesempate(m, par, r);
      tx.update(ref, cambiosDe(m));
      const quienTiro = quien === 'atacante' ? m.atacante.nombre : m.defensor.nombre;
      publicar = {origen: `${quienTiro} · Empate: ${eleccion}`, r: {formula: '1d6', rolls: [resultado], mod: 0, total: resultado}};
    });
    if(publicar && typeof mesaPublicar === 'function'){ try{ mesaPublicar(publicar.origen, conOculta(id, publicar.r)); }catch(err){} }
    anunciarMesa(anuncio, id);
  }

  /* ✊ O con piedra, papel o tijera (dueño, 2026-10-30: «que te ofrezca ese mismo método o piedra, papel o tijera; el primero que haga el clic
     determine si se resuelve de una forma o de la otra»): crea el juego (comun/ppt.js) en la misma transacción y lo anota en `empate.ppt`; cuando
     termina, `resolverPpt` cierra el empate (a = atacante, b = defensor). Cualquier pantalla que vea el duelo vigila el juego (`vigilarPpt`), así
     se resuelve aunque quien eligió se haya ido; la transacción no lo hace dos veces. Si se cancela, el empate vuelve a ofrecer los dos métodos. */
  const pptPosible = d => typeof PPT !== 'undefined' && PPT.docNuevo && d.atacante && d.defensor && d.atacante.uid && d.defensor.uid && d.atacante.uid !== d.defensor.uid;
  async function elegirPpt(id){
    const ref = col().doc(id);
    let pptId = null, error = '';
    await fbDb.runTransaction(async tx => {
      pptId = null; error = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado !== 'empate' || !m.empate || m.empate.moneda || m.empate.ppt || yetaFrena(m, 'desempate')) return;   // ya lo eligió el otro (o 😈 en pausa por Enyetar)
      if(!pptPosible(m)){ error = 'Los dos lados son de la misma persona: desempatá con par o impar'; return; }
      const r = PPT.ref();
      tx.set(r, PPT.docNuevo({a: {uid: m.atacante.uid, nombre: m.atacante.nombre}, b: {uid: m.defensor.uid, nombre: m.defensor.nombre},
        motivo: {tipo: 'libre', texto: `desempate del duelo: ${m.atacante.nombre} contra ${m.defensor.nombre}`}}));
      tx.update(ref, {empate: {...m.empate, ppt: r.id}});
      pptId = r.id;
    });
    if(error){ _toast(error); return; }
    if(pptId){
      anunciarMesa(`⚖ Empate en el duelo: se desempata con ✊ piedra, papel o tijera`, id);
      vigilarPpt(id, pptId);
    }
  }
  const pptVigilados = new Set();
  function vigilarPpt(dueloId, pptId){
    if(!pptId || pptVigilados.has(pptId) || typeof PPT === 'undefined' || !PPT.esperar) return;
    pptVigilados.add(pptId);
    PPT.esperar(pptId).then(({ganador}) => resolverPpt(dueloId, pptId, ganador)).catch(err => console.error('Desempate con piedra, papel o tijera:', err));
  }
  async function resolverPpt(id, pptId, ganador){
    const ref = col().doc(id);
    let anuncio = '';
    await fbDb.runTransaction(async tx => {
      anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado !== 'empate' || !m.empate || m.empate.ppt !== pptId) return;   // ya resuelto
      const par = m.empate.par;
      if(ganador !== 'a' && ganador !== 'b'){ tx.update(ref, {empate: {par}}); return; }   // se canceló: vuelve a elegir
      const r = {gana: ganador === 'a' ? 'atacante' : 'defensor', dif: 0, desempate: 'ppt'};
      cerrarPar(m, par, r);
      anuncio = textoDesempate(m, par, r);
      tx.update(ref, cambiosDe(m));
    });
    anunciarMesa(anuncio, id);
  }

  /* ---------- 🎬 El cuadro nace del token y vuelve a él (dueño, 2026-11-03: «al abrirse un duelo… desde el token del personaje o creep con el
     que estás teniendo un duelo, se abra el duelo, algo chiquitito que se va agrandando… cuando se termina, se anime eso que vuelve a ese token»;
     en un área, cada duelo sale del token de su objetivo). El token «del otro», según quién mira: el que ataca (o quien lo controla) ve nacer el
     cuadro del defensor; el defensor, del atacante; el GM y los que miran, del defensor. La página dice dónde está ese token en pantalla con
     window.dueloOrigenPantalla(tokenId) → {x, y} o null (el mapa: null si no se ve —oculto, niebla, sigilo— o está fuera de la pantalla); sin eso,
     nace del centro. Con «reducir movimiento», solo un fundido. ---------- */
  // Un poco más lento (2026-11-05, dueño: «lo haría un poquito apenas más lento») y con el pulso antes de abrir y después de cerrar.
  // El pulso con su momento (2026-11-05, dueño, probando el Remolino: «primero el pulso; cuando termina, se despliega… se repliega, el pulso, y pasa al
  // siguiente»): dura ~1,25 s (dos anillos de 1 s, el segundo a los 0,25 s); el cuadro crece cuando el pulso ya se apaga.
  const ANIM_ABRIR = 520, ANIM_CERRAR = 420, ANIM_PAUSA = 200, PULSO_ANTES = 1150, PULSO_DESPUES = 1250;
  let esperarAbrirHasta = 0;   // en una cascada, el nuevo espera a que el anterior termine de volver a su token
  const pocoMovimiento = () => { try{ return menosAnimaciones(); }catch(e){ return false; } };
  function ladoDelOtro(d){
    if(!d) return null;
    if(esMio(d.atacante)) return d.defensor || null;
    if(esMio(d.defensor)) return d.atacante || null;
    return d.defensor || null;
  }
  function origenDe(tokenId){
    if(!tokenId || typeof window.dueloOrigenPantalla !== 'function') return null;
    try{ const p = window.dueloOrigenPantalla(tokenId); return p && isFinite(p.x) && isFinite(p.y) ? {x: p.x, y: p.y} : null; }catch(e){ return null; }
  }
  // De dónde sale / adónde vuelve: transform-origin en el punto del token (relativo al cuadro, que ocupa toda la pantalla).
  function puntoOrigen(f, p){
    const r = f.getBoundingClientRect();
    return p ? `${Math.round(p.x - r.left)}px ${Math.round(p.y - r.top)}px` : '50% 50%';
  }
  function pulsoEn(p){
    if(!p || pocoMovimiento()) return;
    const el = document.createElement('div');
    el.className = 'duelo-pulso';
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }
  function animarEntrada(f, tokenId){
    if(!f || f.dataset.entro) return;
    f.dataset.entro = '1';
    const arrancar = () => {
      if(!f.isConnected) return;
      const p = origenDe(tokenId);
      f.style.opacity = ''; f.style.pointerEvents = '';
      if(typeof f.animate !== 'function'){ return; }
      if(pocoMovimiento()){ f.animate([{opacity: 0}, {opacity: 1}], {duration: 180, easing: 'ease-out'}); return; }
      f.style.transformOrigin = puntoOrigen(f, p);
      f.style.pointerEvents = 'none';   // que un clic no caiga en el cuadro mientras crece
      // Primero el pulso en el token; recién después el cuadro se despliega desde ahí (invisible mientras tanto).
      const espera = p ? PULSO_ANTES : 0;
      if(p){ pulsoEn(p); f.style.opacity = '0'; }
      const an = f.animate([{transform: p ? 'scale(.04)' : 'scale(.85)', opacity: 0}, {transform: 'scale(1)', opacity: 1}],
        {duration: ANIM_ABRIR, delay: espera, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards'});
      f.style.opacity = '';
      an.onfinish = an.oncancel = () => { f.style.pointerEvents = ''; f.style.transformOrigin = ''; };
    };
    const falta = esperarAbrirHasta - performance.now();
    if(falta > 0) setTimeout(arrancar, falta); else arrancar();
  }
  // Saca el cuadro animándolo de vuelta a su token. Se le cambia el id para que el próximo duelo arme el suyo sin pisarse.
  function animarSalida(f, tokenId){
    if(!f) return false;
    if(f.classList.contains('min') || typeof f.animate !== 'function' || !f.dataset.entro){ f.remove(); return false; }
    f.id = 'duelo-fondo-sale';
    f.querySelectorAll('button,input,select,textarea').forEach(b => { b.disabled = true; });
    const p = origenDe(tokenId);
    const poco = pocoMovimiento();
    const dur = poco ? 160 : ANIM_CERRAR;
    let an;
    if(poco) an = f.animate([{opacity: 1}, {opacity: 0}], {duration: dur, easing: 'ease-in', fill: 'forwards'});
    else {
      f.style.transformOrigin = puntoOrigen(f, p);
      an = f.animate([{transform: 'scale(1)', opacity: 1}, {transform: p ? 'scale(.04)' : 'scale(.85)', opacity: 0}], {duration: dur, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards'});
    }
    an.onfinish = an.oncancel = () => { f.remove(); if(!poco) pulsoEn(p); };   // al replegarse sobre el token, el pulso otra vez
    setTimeout(() => { if(f.isConnected) f.remove(); }, dur + 400);
    esperarAbrirHasta = performance.now() + dur + (poco ? 60 : ANIM_PAUSA + (p ? PULSO_DESPUES : 0));
    return true;
  }

  /* 🛡 El defensor cambió con el duelo abierto (Interponerse, vtt-hexgrid/js/78; dueño, 2026-11-03: «se cierra el duelo anterior y se abre un duelo
     nuevo para que sea claro visualmente»). Es el mismo duelo por dentro (la tirada del atacante sigue), pero en todas las pantallas el cuadro vuelve
     volando al token del que defendía, una pausa (el salto del que se interpone) y nace de nuevo desde su token. Sin cuadro a la vista (minimizado,
     o todavía sin aparecer), solo se actualiza. */
  const ANIM_SALTO = 260;
  function cambioDeDefensor(tokViejo, tokNuevo){
    if(!actual) return;
    { const o = ladoDelOtro(actual.dato); actual.otroToken = (o && o.tokenId) || ''; }
    const f = document.getElementById('duelo-fondo');
    if(!f || !f.dataset.entro || f.classList.contains('min')) return;
    if(!animarSalida(f, tokViejo)) return;
    if(!pocoMovimiento()) esperarAbrirHasta += ANIM_SALTO;
    const f2 = fondo();
    f2.classList.remove('min');
    f2.style.opacity = '0'; f2.style.pointerEvents = 'none';
    f2.innerHTML = '<div class="duelo-caja"><div class="duelo-cab"><span>⚔ Duelo</span><div class="bt"><button type="button" data-min title="Minimizar">—</button></div></div><div class="duelo-cuerpo"><div class="duelo-nota">…</div></div></div>';
    f2.querySelector('[data-min]').onclick = minimizar;
    animarEntrada(f2, tokNuevo || actual.otroToken);
  }

  /* ---------- el cuadro del duelo ---------- */
  function abrir(id){
    if(!disponible()) return;
    descartados.delete(id);
    if(actual && actual.id === id){
      if(actual.min && autoCierre && autoCierre.id === id && !autoCierre.espera){ autoCierreQuieto(); actual.apartado = false; }   // 🗕 lo abrió desde la tira: queda abierto
      actual.min = false;
      const f0 = document.getElementById('duelo-fondo');
      if(f0) f0.classList.remove('min');
      dibujarChips();
      return;
    }
    if(actual && actual.baja) actual.baja();
    { const viejo = document.getElementById('duelo-fondo'); if(viejo) animarSalida(viejo, actual && actual.otroToken); }   // 🎬 el anterior vuelve a su token
    actual = null;
    const f = fondo();
    f.classList.remove('min');
    f.style.opacity = '0'; f.style.pointerEvents = 'none';   // 🎬 aparece recién cuando llega el duelo, desde el token del otro
    setTimeout(() => { if(f.isConnected && !f.dataset.entro) animarEntrada(f, actual && actual.id === id ? actual.otroToken : ''); }, 900);   // si tarda, desde el centro
    f.innerHTML = '<div class="duelo-caja"><div class="duelo-cab"><span>⚔ Duelo</span><div class="bt"><button type="button" data-min title="Minimizar">—</button></div></div><div class="duelo-cuerpo"><div class="duelo-nota">Abriendo…</div></div></div>';
    f.querySelector('[data-min]').onclick = minimizar;
    actual = {id, dato: null, baja: null, min: false};
    actual.baja = col().doc(id).onSnapshot(doc => {
      if(!doc.exists){ _toast('Ese duelo ya no existe'); cerrar(); return; }
      if(!actual || actual.id !== id) return;
      actual.dato = {id, ...doc.data()};
      // 😈 El duelo de una maldición que va adentro de otro (A3): en vez de su cuadro, el del duelo en pausa (ahí se tira).
      { const pa = esDueloYeta(actual.dato) ? yetaPadreDe(actual.dato) : null; if(pa){ const pid = pa.id; setTimeout(() => abrir(pid), 0); return; } }
      if(!actual.otroToken){ const o = ladoDelOtro(actual.dato); actual.otroToken = (o && o.tokenId) || ''; }
      // 🛡 Cambió el defensor (Interponerse): el cuadro vuelve al que defendía y sale de nuevo del que se interpuso, como un duelo nuevo.
      { const defTok = String((actual.dato.defensor && actual.dato.defensor.tokenId) || '');
        if(actual.defTok === undefined) actual.defTok = defTok;
        else if(defTok !== actual.defTok){ const viejo = actual.defTok; actual.defTok = defTok; cambioDeDefensor(viejo, defTok); } }
      { const f1 = document.getElementById('duelo-fondo'); if(f1 && !f1.dataset.entro) animarEntrada(f1, actual.otroToken); }
      // Primero ruedan los dados 3D y, cuando quedan a la vista, se muestra el resultado en el cuadro (no antes).
      const nRev = nReveal(actual.dato);
      if(actual.nRev === undefined){ actual.nRev = nRev; if(actual.dato.crit && actual.dato.crit.d20) revelado[id + ':d20'] = true; dibujar(); return; }   // al abrir un duelo que ya está avanzado no se espera nada (ni rueda el d20 de nuevo)
      if(nRev > actual.nRev && typeof dadosActivos === 'function' && dadosActivos() && !document.hidden){
        if(!actual.reteniendo){
          actual.reteniendo = true;
          esperarDados(() => { if(!actual || actual.id !== id) return; actual.reteniendo = false; actual.nRev = nReveal(actual.dato); dibujar(); });
        }
        return;
      }
      if(!actual.reteniendo){ actual.nRev = nRev; dibujar(); }
    }, err => { console.error('Duelo: error escuchando', err); _toast('No se pudo seguir el duelo'); });
    dibujarChips();
  }

  // 🎮 Si el GM tomó el control de un personaje (2026-09-30), su lado lo maneja quien lo controla, no su dueño. Lo avisa la
  // página: el mapa con cfg.controlDe(lado), la ficha suelta con el hook controlDe(lado) → uid de quien lo controla, o ''.
  const controlDe = lado => (cfgEscuchar.controlDe && cfgEscuchar.controlDe(lado)) || (hooks() && hooks().controlDe && hooks().controlDe(lado)) || '';
  const esMio = lado => { if(!lado) return false; const c = controlDe(lado); return c ? c === yo() : lado.uid === yo(); };
  // ¿Puede esta pestaña tirar por ese lado con su propio código (o pidiéndolo al iframe)?
  const puedoTirarYo = lado => esMio(lado) && !!(cfgEscuchar.relay || (hooks() && hooks().soy && hooks().soy(lado)));
  const puedoAMano = (lado, d) => soyGM() || esMio(lado) || porOcultoAtq(d);
  /* 🙈 Un área que alcanza a alguien que el bando atacante NO ve (2026-11-22, P263; dueño: «no se debería abrir el duelo para el atacante. Al
     personaje en sigilo sí se le debe ofrecer la oportunidad de esquivar… y si lo logra, todo eso debería pasar desapercibido por el equipo rival»):
     el mapa lo lanza como un área aparte con `grupo.oculto` (vtt-hexgrid/js/13), con la tirada de quien la lanzó ya hecha. Ese duelo solo lo ve quien
     maneja al escondido (su jugador, el GM si es un creep, el GM con 👁 Revelar) o quien lo esté viendo (`cfg.veOculto`); las demás pantallas no lo
     abren, no lo nombran ni lo cuentan en la Crónica, y sus líneas de la Mesa van marcadas `oculta-pj` / `oculta-creep` (las ve solo su bando).
     Quien maneja al escondido hace también lo que le tocaría al atacante (los efectos), y si nadie lo resuelve en OCULTO_MS, la pantalla del GM lo
     resuelve sola (revisarOcultos). */
  const esOculto = d => !!(d && d.grupo && d.grupo.oculto);
  /* ⏳ El duelo de la tanda del Mantenimiento de una zona (los Pedos Tóxicos; P295, dueño, 2026-11-25: «cada afectado resiste en su momento»): cada uno
     resiste en su pantalla, y si no contesta en OCULTO_MS (40 s) lo hace la pantalla del GM por él, como en el duelo oculto (revisarOcultos). */
  const venceSolo = d => esOculto(d) || !!(d && d.grupo && d.hab && d.hab.zonaId && _num(d.hab.mant) > 0);
  // 🕶 El escondido de un duelo oculto se delató con el golpe (el mapa lo deja en `dano.delatado`, vtt-hexgrid/js/13): lo que sigue va sin marca.
  const delatadoEn = d => !!(d && d.dano && d.dano.delatado);
  function veoOcultoAhora(d){
    if(esMio(d.defensor)) return true;
    if(cfgEscuchar.veOculto){ try{ return !!cfgEscuchar.veOculto(d); }catch(err){ return false; } }
    return soyGM() && d.defensor && d.defensor.tipo === 'creep';   // (sin mapa: la ficha suelta y GM Tools)
  }
  // Lo que esta pantalla no vio mientras pasaba, no lo ve después aunque el escondido quede a la vista (visto probándolo: el creep perdió el sigilo
  // y aparecían los botones «🛡 Falló…» de los duelos de antes). Mientras sigue en curso, sí (el GM que prende 👁 Revelar lo oculto).
  const ocultoNoVisto = new Set();
  function veoOculto(d){
    if(!esOculto(d)) return true;
    if(!veoOcultoAhora(d)){ if(d.id) ocultoNoVisto.add(d.id); return false; }
    return !(d.id && ocultoNoVisto.has(d.id) && d.estado !== 'esperando' && d.estado !== 'empate');
  }
  const porOcultoAtq = d => !!(d && esOculto(d) && esMio(d.defensor));   // quien maneja al escondido hace lo del atacante
  // 👁 El GM prendió o apagó «Revelar lo oculto» (2026-11-24): la lista se vuelve a mirar al toque (antes esperaba al próximo cambio de un duelo).
  // Al apagarlo, el duelo oculto que tenía abierto se cierra (sigue en curso: lo resuelve quien maneja al escondido).
  function refiltrarOcultos(){
    listaDuelos = todosDuelos.filter(veoOculto);
    if(actual && actual.dato && esOculto(actual.dato) && !listaDuelos.some(d => d.id === actual.id)){ cerrar(); return; }
    if(actual && actual.dato && esOculto(actual.dato)) dibujar();
    dibujarChips();
  }
  // ¿Lo ve solo porque el GM está revelando lo oculto? (para el 👁 del cuadro y de su botón)
  const ocultoPorOjo = d => !!(esOculto(d) && !esMio(d.defensor) && cfgEscuchar.veOcultoPorOjo && (() => { try{ return cfgEscuchar.veOcultoPorOjo(d); }catch(err){ return false; } })());
  /* 🥷 El cartel del duelo aparte, solo para quien maneja al escondido (2026-11-29, dueño: «que se le comunique al usuario: tirá para esquivar, este
     duelo lo ves solo vos, <rival> no sabe…»): todo duelo con `grupo.oculto` (áreas, ondas, conos, líneas, el Barrido). El texto: NoVisto.cartelDueloOculto. */
  function ocultoCartelHtml(d){
    if(!esOculto(d) || !esMio(d.defensor) || typeof NoVisto === 'undefined' || !NoVisto.cartelDueloOculto) return '';
    if(ocultoPorOjo(d)) return '';
    const c = d.hab && (d.hab.contra || [])[0];
    const aTirar = d.estado === 'esperando' && d.fase === 'contacto' && !d.eva;
    const resiste = c && !/^(eva|evasion|parry)$/i.test(String(c.stat || c.modo || ''));
    const tirar = !aTirar ? '' : !d.hab ? 'defenderte' : resiste ? 'resistir' : 'esquivar';
    const txt = NoVisto.cartelDueloOculto({rival: d.atacante && d.atacante.nombre, escondido: d.defensor.nombre, creep: d.defensor.tipo === 'creep',
      tirar, etq: c ? c.etq : '', revela: !!d.grupo.atq});
    const cuenta = ocultoCuentaTxtDe(d, Date.now());   // ⏱ (P421 ✅) cuánto falta para que se tire solo; ocultoCuentaTick lo pone al día cada segundo
    return `<div class="duelo-interpuesto duelo-solo-vos" data-solo-vos>${_esc(txt)}<div class="duelo-solo-cuenta" data-solo-cuenta="${_esc(d.id)}"${cuenta ? '' : ' hidden'}>${_esc(cuenta)}</div></div>`;
  }
  const ocultoATirar = d => !!d && d.estado === 'esperando' && d.fase === 'contacto' && !d.eva;
  // La marca de la Mesa de un duelo oculto: `oculta-<pj|creep>:<desde de siempre>` y la ficha del escondido (vtt-hexgrid/js/29 la filtra).
  function ocultaMesa(id, desde, d){
    const info = ocultosInfo.get(id) || (d && esOculto(d) ? {tipo: d.defensor && d.defensor.tipo === 'creep' ? 'creep' : 'pj', ficha: String((d.defensor && (d.defensor.ref || d.defensor.fichaId)) || '')} : null);
    if(!info || info.delatado || delatadoEn(d)) return null;   // 🕶 se delató con el golpe: desde ahí, a la vista de todos (cola, 2026-11-24)
    return {desde: `oculta-${info.tipo}:${desde || 'mapa'}`.slice(0, 40), ficha: info.ficha.slice(0, 80)};
  }
  function conOculta(id, r){
    const oc = ocultaMesa(id, r && r.desde === 'gm' ? 'gm' : 'mapa');
    return oc ? {...r, desde: oc.desde, ficha: oc.ficha} : r;
  }

  // Envía un pedido al dueño del lado: en el mapa, al iframe; en una página suelta, se ejecuta acá.
  // Paso 4, etapa 3c-4c (2026-10-01): el mapa puede contestar él mismo por un lado (el personaje de su Botonera nueva) con
  // cfg.hooksLocal(lado) → los mismos ganchos de la ficha (comun/ficha-duelo.js), sin pasar por el marco.
  // hooksLocal puede devolver una promesa (2026-10-02: el mapa tiene que cargar al personaje la primera vez): se espera; si termina
  // en null, va por el camino de siempre.
  function enviar(lado, msg){
    const hl = cfgEscuchar.hooksLocal ? cfgEscuchar.hooksLocal(lado) : null;
    const otro = () => { if(cfgEscuchar.relay) cfgEscuchar.relay(lado, msg); else ejecutar(msg); };
    if(hl && typeof hl.then === 'function'){ hl.then(h => h ? ejecutar(msg, h) : otro(), err => { console.error('Duelo: hooksLocal', err); otro(); }); return; }
    if(hl){ ejecutar(msg, hl); return; }
    otro();
  }

  let opcionesFalla = {};   // id → true: las opciones no llegaron (tardaron demasiado o la ficha/Acciones no respondió)
  function pedirOpciones(d){
    // Si la pestaña ya sabe calcularlas sola (el mapa del GM con un creep), no hace falta esperar a un iframe. Se prueba en cada dibujo
    // (2026-10-05): recién cargada la página, los datos del creep llegan un momento después — apenas están, las opciones aparecen solas.
    if(cfgEscuchar.opcionesLocal){
      let ops = null;
      try{ ops = cfgEscuchar.opcionesLocal(d); }catch(err){ console.error('Duelo: opcionesLocal', err); }
      if(ops){ opcionesPedidas.add(d.id); recibirOpciones(d.id, ops); return; }
    }
    if(opcionesPedidas.has(d.id)) return;
    opcionesPedidas.add(d.id);
    delete opcionesFalla[d.id];
    enviar(d.defensor, {tipo: 'duelo-opciones', id: d.id});
    setTimeout(() => { if(!opciones[d.id]){ opcionesFalla[d.id] = true; if(actual && actual.id === d.id && actual.dato) dibujar(); } }, 12000);
  }
  // 🛡 Cambió quien defiende (Interponerse, 2026-10-27, vtt-hexgrid/js/78): las opciones de defensa guardadas eran las del otro.
  function olvidarOpciones(id){
    opcionesPedidas.delete(id); delete opcionesFalla[id]; delete opciones[id];
    ['eva', 'bloqueo'].forEach(c => { const k = id + ':' + c; delete flashOps[k]; delete flashSel[k]; flashPedidas.delete(k); });   // (y sus Flash: eran los del otro, probado en el mapa)
    if(actual && actual.id === id && actual.dato) dibujar();
  }
  function recibirOpciones(id, ops){
    if(Array.isArray(ops)){ opciones[id] = ops; delete opcionesFalla[id]; }
    else opcionesFalla[id] = true;   // el dueño contestó que no puede (no es su personaje, etc.)
    if(actual && actual.id === id && actual.dato) dibujar();
  }

  /* ---------- Reacciones Flash dentro del duelo (2026-09-27, docs/duelo-de-habilidades.md §10) ----------
     Una habilidad Flash (`duelo.modo === 'flash'`, `duelo.flash = {en: ['pdg','eva','parry','bloqueo','fuerza','dano'], bono}`) se puede usar ANTES de una tirada del duelo (regla de Flash:
     se declara antes de tirar, nunca después de ver el resultado; no cuesta No2, solo los SP de la habilidad). En cada caja de tirada, quien tira ve un botón por cada Flash que le sirve;
     lo marca y, al tirar, la página del dueño cobra los SP (`flashUsar`) y el bono se suma a esa tirada (queda en su fórmula: «+2 ⚡»). Una vez por tirada. */
  /* ---------- Qué dado tira cada botón, y su 🔍 (2026-10-08, dueño: «que se diga qué dado va a ser, ej. "Tirar PdG · 1d10", con la lupita
     para ver el detalle de origen; lo mismo para cada tirada») ----------
     La página de quien tira contesta con el gancho `vista(d, campo, modo)` → {formula, titulo, html} (html: el desglose del 🔍, armado con los
     ladrillos de comun/lupa.js). campo: 'pdg' | 'fuerza' | 'bloqueo' | 'dano'; para las opciones de defensa, 'eva' | 'parry' | 'contra' (el stat
     con que se resiste una habilidad, en `modo`). Sin el gancho, el botón queda como siempre. */
  let vistas = {};        // 'duelo:campo' → {formula, titulo, html} | null (no hay)
  let vistasPedidas = new Set();
  let lupaDueloLista = false;
  const ladoDeCampo = (d, campo) => (campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor;
  function pedirVista(d, campo){
    const k = d.id + ':' + campo;
    if(vistasPedidas.has(k)) return;
    vistasPedidas.add(k);
    enviar(ladoDeCampo(d, campo), {tipo: 'duelo-vista', id: d.id, campo});
    setTimeout(() => { if(vistas[k] === undefined) vistas[k] = null; }, 6000);
  }
  function recibirVista(id, campo, v){
    vistas[id + ':' + campo] = v && typeof v === 'object' ? v : null;
    if(actual && actual.id === id && actual.dato) dibujar();
  }
  function lupaDuelo(k, v){
    if(!v || !v.html || typeof lupaBotonHtml !== 'function') return '';
    if(!lupaDueloLista && typeof lupaRegistrar === 'function'){
      lupaDueloLista = true;
      // Al desglose de la página se le suma «Esta tirada»: los dados que se tiran de verdad (con los bonos del duelo y las mitades).
      lupaRegistrar('duelo|', clave => {
        const x = vistas[clave.slice(6)];
        if(!x) return {titulo: '', html: ''};
        const f = String(x.formula || '');
        const esta = f && typeof lupaSeccion === 'function' ? lupaSeccion('Esta tirada', lupaFila('Se tira', _esc(f))
          + (f.includes('÷2') ? lupaNota('÷2: un estado (Pajaritos, Lisiado, Parálisis o Sentado) parte el resultado a la mitad, para abajo.') : '')) : '';
        return {titulo: x.titulo || 'De dónde sale', html: (x.html || '') + esta};
      });
    }
    return lupaBotonHtml('duelo|' + k, 'duelo-lupa');
  }
  // «descuenta 2 No2» con un «?» que al pasar el mouse dice de dónde sale (2026-10-08, dueño). Sin el dato de la página, el texto de siempre.
  function costoAtaqueHtml(d){
    const v = vistas[d.id + ':pdg'], c = v && v.costo;
    if(!c) return '<div class="det">descuenta los No2 del ataque</div>';
    if(!c.no2) return `<div class="det">${_esc((c.lineas || [])[0] || 'no descuenta No2')}</div>`;
    return `<div class="det">descuenta <b>${_fmt(c.no2)} No2</b> <span class="duelo-costo-ayuda" tabindex="0" data-txt="${_esc((c.lineas || []).join('\n'))}">?</span></div>`;
  }
  // Lo que se suma al texto del botón: « · 1d10» y el 🔍.
  // ÷2 ×2 (2026-12-18, dueño: «la tirada base se muestra en blanco pero el ÷2 en rojo, con algún recuadro que destaque que es por un modificador
  // temporal»): lo que parte o multiplica la tirada por un estado (Pajaritos, Lisiado, Afortunado…) va en su cajita roja.
  const formulaModHtml = f => _esc(f).replace(/\s*([÷×]\s*\d+)/g, ' <span class="duelo-mod-temp" title="Modificador temporal: viene de un estado">$1</span>');
  function vistaBoton(d, campo){
    const k = d.id + ':' + campo;
    if(vistas[k] === undefined){ pedirVista(d, campo); return ''; }
    const v = vistas[k];
    return v ? `${v.formula ? ` · ${formulaModHtml(v.formula)}` : ''}${lupaDuelo(k, v)}` : '';
  }
  // Las opciones de defensa con su 🔍 (y, en una habilidad, el dado que tiraría con cada stat).
  function conVistas(d, ops, h){
    if(!Array.isArray(ops) || !h || typeof h.vista !== 'function') return ops;
    return ops.map(o => {
      let v = null;
      try{ v = d.hab ? h.vista(d, 'contra', o.stat) : h.vista(d, o.modo === 'evasion' ? 'eva' : o.modo, o.itemId); }catch(err){ console.error('Duelo: vista', err); }
      if(!v) return o;
      const r = {...o, lupa: {titulo: v.titulo || '', html: v.html || '', formula: v.formula || ''}};
      if(d.hab && v.formula) r.info = [`${String(o.etiqueta || '').replace(/^🛡 /, '')} 🎲 ${v.formula}`];
      return r;
    });
  }
  let flashOps = {};      // 'duelo:campo' → opciones que calculó la página del que tira ([] = ninguna)
  let flashSel = {};      // 'duelo:campo' → habId marcado
  let flashPedidas = new Set();
  function pedirFlash(d, campo){
    const k = d.id + ':' + campo;
    if(flashPedidas.has(k)) return;
    flashPedidas.add(k);
    const lado = (campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor;
    // Un creep sin Flash para esta tirada: el mapa del GM ya lo sabe y contesta solo, sin cargar GM Tools (P135, 2026-09-30).
    if(lado.tipo === 'creep' && cfgEscuchar.flashLocal){
      let ops = null;
      try{ ops = cfgEscuchar.flashLocal(d, campo, lado); }catch(err){ console.error('Duelo: flashLocal', err); }
      if(ops){ flashOps[k] = ops; return; }
    }
    enviar(lado, {tipo: 'duelo-flash', id: d.id, campo});
    setTimeout(() => { if(flashOps[k] === undefined) flashOps[k] = []; }, 6000);
  }
  function recibirFlash(id, campo, ops){
    flashOps[id + ':' + campo] = Array.isArray(ops) ? ops : [];
    if(actual && actual.id === id && actual.dato) dibujar();
  }
  const ETQ_FLASH = {pdg: 'la tirada de ataque (PdG)', eva: 'Evasión', parry: 'Parry', bloqueo: 'Bloqueo', fuerza: 'Fuerza del golpe', dano: 'el daño'};
  function flashHtml(d, campo){
    const k = d.id + ':' + campo;
    if(flashOps[k] === undefined){ pedirFlash(d, campo); return ''; }
    const ops = flashOps[k];
    if(!ops.length) return '';
    return `<div class="duelo-flash"><div class="det">⚡ Flash (se declara antes de tirar · no cuesta No2):</div>${ops.map(o => {   // costoTxt: lo que cuesta (un creep: cooldown); si no, SP
      const on = flashSel[k] === o.habId;
      const vale = (o.en || []).map(e => ETQ_FLASH[e] || e).join(', ');
      return `<button type="button" class="flash${on ? ' on' : ''}" data-flash="${_esc(campo)}:${_esc(o.habId)}"${o.motivoNo ? ' disabled' : ''} title="Vale para: ${_esc(vale)}">${on ? '✔ ' : ''}⚡ ${_esc(o.nombre)} +${_fmt(o.bono)}<small>${o.costoTxt ? _esc(o.costoTxt) : _fmt(o.costoSp) + ' SP'}${campo === 'eva' && (o.en || []).length ? ' · vale con ' + _esc((o.en || []).filter(e => e === 'eva' || e === 'parry').map(e => ETQ_FLASH[e]).join(' o ')) : ''}${o.dodge ? ' · si ganás, dodge roll' : ''}${o.motivoNo ? ' · ' + _esc(o.motivoNo) : ''}</small></button>`;
    }).join('')}</div>`;
  }

  const ETIQ = {pdg: 'PdG', eva: 'Defensa', fuerza: 'Fuerza del golpe', bloqueo: 'Bloqueo', dano: 'Daño'};
  /* ---------- Re-roll dentro del duelo (2026-09-27, dueño; docs/reroll.md) ----------
     Con una Moneda Re-Roll (cinturón: 1 No2; mochila: 2 No2) se puede volver a hacer «la última tirada que hiciste». En el duelo eso es REABRIR esa tirada: se borra y quien la hizo la
     vuelve a tirar con el botón de siempre (dados 3D, mismo empate). Solo se puede mientras no pasó a una etapa posterior con tiradas (Bloqueo, crítico, daño) ni se aplicó daño ni
     efectos. El botón flotante 🪙 del cuadro lo ve quien tiene una moneda y puede reabrir alguna de sus tiradas; la página del dueño cobra los No2, tira la moneda (par se conserva,
     impar se rompe) y reabre. */
  // `tipo` (2026-11-27, A2/A3): lo que está usando la pausa del duelo ('enyetar', 'moneda', 'polilla'…). Mientras hay una pausa encima, la tirada
  // queda CONGELADA (dueño: «primero se resuelve enyetar, y sobre esa misma tirada se puede aplicar otra cosa una vez resuelta»): solo la puede cambiar
  // lo que pausó el duelo.
  function puedeReabrir(m, campo, tipo){
    if(!m || m.estado === 'cancelado') return false;
    if(enYeta(m) && yetaTipo(m) !== tipo) return false;
    if(campo === 'eva' && evaFija(m)) return false;   // 🥷 no hubo tirada: no hay nada que repetir (N12)
    if(m.rerollUsado && m.rerollUsado[campo]) return false;   // una moneda por tirada: esta ya usó la suya
    // 🪙 El daño ya tirado de un duelo en curso (P368 3, dueño 2026-11-27: «la moneda de reroll… reemplaza una tirada por otra. Entonces, cualquier
    // tirada puede ser reemplazada por otra»): mientras no se aplicó (ni lo tomó nadie para aplicarlo), se borra y se vuelve a tirar.
    if(campo === 'dano' || esDanoAparte(campo)){
      const dn = m.dano;
      return !!(dn && tiroDe(m, campo) && !dn.aplicado && !tomado(dn) && !(m.efectos || []).some(e => e && (e.res || e.aplicado || e.aplicar)));
    }
    if(m.dano) return false;
    if((m.efectos || []).some(e => e && (e.res || e.aplicado || e.aplicar))) return false;
    const critHecho = !!(m.crit && m.crit.d20);
    if(campo === 'critico') return critHecho;
    if(campo === 'pdg' || campo === 'eva') return !!m[campo] && !m.fuerza && !m.bloqueo && !critHecho;
    if(campo === 'fuerza' || campo === 'bloqueo') return !!m[campo] && !critHecho;
    return false;
  }
  // La última tirada que hizo ese lado que todavía se puede reabrir (la más avanzada primero).
  const campoReabrible = (m, lado) => (lado === 'atacante' ? ['salvaje', 'magico', 'dano', 'critico', 'fuerza', 'pdg'] : ['bloqueo', 'eva']).find(c => puedeReabrir(m, c)) || null;
  const etqAparte = (d, c) => c === 'magico' ? `daño de ${((d.dano || {}).magico || {}).tipo || 'elemento'}` : `d6 del ${((d.dano || {}).salvaje || {}).nombre || 'Orbe salvaje'}`;
  const etqCampo = (d, c) => esDanoAparte(c) ? etqAparte(d, c) : c === 'pdg' ? etqTira(d) : c === 'eva' ? etqContra(d) : c === 'critico' ? 'd20 del crítico' : c === 'dano' ? 'daño' : ETIQ[c];
  // Cómo se nombra en una lista («Daño de Warrior · Hachero (14)»).
  const etqLista = (d, c) => esDanoAparte(c) ? (s => s.charAt(0).toUpperCase() + s.slice(1))(etqAparte(d, c)) : c === 'critico' ? 'D20 del crítico' : c === 'dano' ? 'Daño' : etqCampo(d, c);
  /* 😈 ENYETAR C (2026-11-27, dueño: «puede que la persona quiera rerolear no necesariamente la tirada de probabilidad de golpe, sino la tirada de daño…
     del último duelo tenés estas tiradas, ¿cuál querés enyetar?»): TODAS las tiradas de cada lado, también el daño y los d20 del crítico.
     · `tiroDe(m, campo)` → {total, formula, rolls, mod} de esa tirada (el daño: el total con lo de este objetivo; los d20 del crítico: el mejor);
     · `tiradasDeLado(m, lado)` → los campos con tirada de ese lado (el atacante: PdG, Fuerza, d20 del crítico, daño; el defensor: Evasión, Bloqueo);
     · `puedeCambiar(m, campo, tipo)` → esa tirada todavía se puede cambiar sin deshacer nada (el daño: tirado y sin aplicar; los d20: sin daño aplicado);
     · `repetirTotal(t0, rolls, campo)` → el total de los dados nuevos con las MISMAS reglas que la tirada de antes: el «÷2» de un estado (para abajo,
       mínimo 1, antes de lo que se sumó después: la Polilla, el Empower), la Evasión que nunca baja de 1 y el daño que no baja de 0. */
  // 🔥 'magico' (el 1d6 de elemento del arma) y 🔮 'salvaje' (el d6 del Orbe salvaje), tiradas aparte (P368 2, dueño 2026-11-27: «la tirada de elemento
  // y del orbe salvaje también»): viven adentro del daño (`dano.magico`, `dano.salvaje`), son del atacante y se cambian como el daño (sin aplicar).
  const CAMPOS_LADO = {atacante: ['pdg', 'fuerza', 'critico', 'dano', 'magico', 'salvaje'], defensor: ['eva', 'bloqueo']};
  const esDanoAparte = c => c === 'magico' || c === 'salvaje';
  const tieneDados = f => /\d*d\d+/.test(String(f || ''));
  function tiroDe(m, campo){
    if(!m) return null;
    if(campo === 'critico'){
      const c = m.crit;
      return c && c.critico && Array.isArray(c.d20) && c.d20.length ? {total: _num(c.mejor), formula: `${c.d20.length}d20${c.marca ? ' ' + c.marca : ''}`, rolls: c.d20.map(_num), mod: 0} : null;
    }
    if(campo === 'magico'){
      const mg = m.dano && m.dano.magico;
      if(!mg || mg.pend || !Array.isArray(mg.rolls) || !mg.rolls.length || !tieneDados(mg.formula)) return null;
      const rolls = mg.rolls.map(_num);
      return {total: _num(mg.total), formula: String(mg.formula || ''), rolls, mod: _num(mg.total) - rolls.reduce((a, b) => a + b, 0)};
    }
    if(campo === 'salvaje'){
      const sv = m.dano && m.dano.salvaje;
      if(!sv || sv.pend || !_num(sv.d)) return null;
      return {total: _num(sv.d), formula: `1d6${sv.marca ? ' ' + sv.marca : ''}`, rolls: [_num(sv.d)], mod: 0};
    }
    if(campo === 'dano'){
      const dn = m.dano;
      if(!dn || dn.cuenta === true || dn.compartido || (m.hab && m.hab.soloTirada) || !tieneDados((dn.tiroBase && dn.tiroBase.formula) || dn.formula)) return null;
      return {total: _num(dn.crudo), formula: String(dn.formula || ''), rolls: (dn.rolls || []).map(_num), mod: _num(dn.mod)};
    }
    const t = m[campo];
    return t && (campo === 'pdg' || campo === 'eva' || campo === 'fuerza' || campo === 'bloqueo') ? t : null;
  }
  const tiradasDeLado = (m, lado) => (CAMPOS_LADO[lado] || []).filter(c => !!tiroDe(m, c) && !(c === 'eva' && evaFija(m)));   // (🥷 la Evasión 1 de quien no lo vio venir no es una tirada)
  function repetirTotal(t0, rolls, campo){
    const f = String((t0 && t0.formula) || ''), mit = (f.match(/÷2/g) || []).length;
    const suma = (rolls || []).reduce((a, b) => a + _num(b), 0);
    let t = suma + _num(t0 && t0.mod);
    if(mit){
      const post = [...f.slice(f.lastIndexOf('÷2')).matchAll(/\+(\d+)\s*(?:🦋|💪)/gu)].reduce((a, x) => a + _num(x[1]), 0);
      t -= post;
      for(let i = 0; i < mit; i++) t = Math.max(1, Math.floor(t / 2));
      t += post;
    }
    if(campo === 'eva') return Math.max(1, t);
    if(campo === 'dano') return Math.max(0, t);
    return t;
  }
  function puedeCambiar(m, campo, tipo){
    if(campo === 'pdg' || campo === 'eva' || campo === 'fuerza' || campo === 'bloqueo') return puedeReabrir({...(m || {}), rerollUsado: null}, campo, tipo);
    if(!m || m.estado === 'cancelado' || !tiroDe(m, campo) || (enYeta(m) && yetaTipo(m) !== tipo)) return false;
    if((m.efectos || []).some(e => e && (e.res || e.aplicado || e.aplicar))) return false;
    const dn = m.dano;
    return !dn || (!dn.aplicado && !tomado(dn));
  }
  // ↩ Al deshacer el daño o los d20 del crítico: el daño vuelve a como lo dejó quien lo tiró (sin lo que anotó al aplicarse) y los efectos, sin tirar.
  const DANO_BASE = ['crudo', 'formula', 'rolls', 'mod', 'tiroBase', 'drenaPct', 'defensaManual', 'magico', 'salvaje', 'compartido'];
  const MAGICO_BASE = ['tipo', 'total', 'formula', 'rolls', 'pend', 'mult', 'porDano', 'cadena', 'identidadTurnos', 'luzSanadora', 'partes'];
  function danoBase(dn){
    const o = {};
    DANO_BASE.forEach(k => { if(dn && dn[k] !== undefined) o[k] = dn[k]; });
    if(o.magico){ const mg = {}; MAGICO_BASE.forEach(k => { if(o.magico[k] !== undefined) mg[k] = o.magico[k]; });
      if(mg.partes) mg.partes = mg.partes.map(p => Object.fromEntries(MAGICO_BASE.filter(k => p[k] !== undefined && k !== 'total' && k !== 'rolls').map(k => [k, p[k]]))); o.magico = mg; }
    return {...o, reclamado: LIBRE, aplicado: false};
  }
  function efectosReset(efs){
    if(!Array.isArray(efs)) return efs || null;
    return efs.map(e => {
      if(!e) return e;
      const {res, aplicado, aplicar, nota, sinEfecto, ...r} = e;
      if(r.omitido && /no hizo daño|Invulnerable/.test(String(r.motivo || ''))){ delete r.omitido; delete r.motivo; }
      return r;
    });
  }
  // El daño tirado vuelve a esperar a que lo acepten y lo apliquen (lo que se cambia antes de aplicarlo: la tirada nueva de daño o de los d20).
  function danoSinAceptar(dn){ if(!dn) return dn; const {aceptado, aMano, ...r} = dn; return {...r, reclamado: LIBRE}; }
  async function reabrir(id, campo, con){   // `con`: 'wildcard' | 'moneda' (lo que dice la Mesa; 2026-10-20: con la carta decía «Moneda»)
    const ref = col().doc(id);
    let ok = false, anuncio = '';
    await fbDb.runTransaction(async tx => {
      ok = false; anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      const quien = campoDeLado(campo) === 'atacante' ? m.atacante.nombre : m.defensor.nombre;
      // ↩ Enyetar C (P366 2): la moneda sobre el último duelo terminado. Acá solo queda anotado que se usó (la página cobra la moneda o la carta);
      // la pantalla del GM deshace lo que dejó el duelo y lo vuelve a esa tirada (`reabrirDeshecho`), que se vuelve a tirar (vale la segunda).
      if(monedaDeshace(m, campo)){
        tx.update(ref, {'ataque.yeta.listo': true, 'ataque.yeta.con': con === 'wildcard' ? 'wildcard' : 'moneda'});
        ok = true;
        anuncio = '';   // 🪙 (2026-12-04, «un solo cartel»): lo dice la línea «↩ Deshecho por 🃏 Re-roll con una wildcard…» de la pantalla del GM (js/138)
        return;
      }
      if(!puedeReabrir(m, campo, 'moneda')) return;
      const conPausa = enYeta(m);   // ⏸ la pausa de la fila (A2): la moneda la levanta al usarse
      m.rerollUsado = {...(m.rerollUsado || {}), [campo]: true};
      limpiarParaReabrir(m, campo);
      const upd = cambiosDe(m);
      if(m.resumido) upd.resumido = false;   // el resumen final se vuelve a publicar cuando termine
      if(conPausa) Object.assign(upd, yetaFin(m, 'gano', {motivo: con === 'wildcard' ? 'usó una wildcard' : 'usó una Moneda Re-Roll'}));
      tx.update(ref, upd);
      ok = true;
      anuncio = con === 'wildcard' ? `🃏 ${quien} usó una wildcard: vuelve a tirar ${etqCampo(m, campo)}` : `🪙 ${quien} usó una Moneda Re-Roll: vuelve a tirar ${etqCampo(m, campo)}`;
    });
    if(ok) anunciarMesa(anuncio, id);
    return ok;
  }
  // Borra esa tirada para que quien la hizo la vuelva a tirar con su botón (la Moneda Re-Roll, la WildCard).
  function limpiarParaReabrir(m, campo){
    if(campo === 'magico'){   // 🔥 el daño de elemento vuelve a esperar su botón (y el Orbe salvaje, que depende de él, también)
      const {total, rolls, ...mg} = m.dano.magico;
      const sv = m.dano.salvaje;
      m.dano = {...danoSinAceptar(m.dano), magico: {...mg, formula: String(mg.formula || '').replace(/\s*[🐈🍀]/gu, ''), pend: true}};
      if(sv) m.dano.salvaje = {pend: true, nombre: sv.nombre, ...(sv.domado ? {domado: true} : {})};
      m.efectos = null; m.fase = 'dano';
    }
    else if(campo === 'salvaje'){ const sv = m.dano.salvaje; m.dano = {...danoSinAceptar(m.dano), salvaje: {pend: true, nombre: sv.nombre, ...(sv.domado ? {domado: true} : {})}}; m.efectos = null; m.fase = 'dano'; }
    else if(campo === 'dano'){ m.dano = null; m.efectos = null; m.fase = 'dano'; }
    else if(campo === 'critico'){ const {supercritico, marca, ...c} = m.crit || {}; m.crit = {...c, d20: null, mejor: 0, mult: 1}; m.fase = 'critico'; }
    else if(campo === 'fuerza' || campo === 'bloqueo'){ m[campo] = null; m.bloq = null; m.empate = null; m.resultado = null; m.crit = null; m.fase = 'bloqueo'; }
    else{
      m[campo] = null; if(campo === 'eva') m.defensa = null;
      m.contacto = null; m.bloq = null; m.empate = null; m.resultado = null; m.crit = null; m.fase = 'contacto';
      if(m.hab) m.efectos = null;
    }
    m.estado = 'esperando';
  }
  // ↩ ¿Este duelo terminado espera la moneda (o la carta) de quien hizo esa tirada, para deshacerse? (la pausa ya puesta, sin usar todavía)
  /* ↩ ¿Se puede deshacer este duelo? Terminado, o (P368 1, dueño 2026-11-27: «sí, se puede deshacer mientras están tirando los efectos») ya con el daño
     (o algún efecto) aplicado y tirando los efectos. */
  const deshacible = x => !!(x && (x.estado === 'resuelto' || (x.estado === 'esperando' && x.fase === 'efectos' && ((x.dano && x.dano.aplicado) || (x.efectos || []).some(e => e && e.aplicado)))));
  const monedaDeshace = (m, campo) => !!(m && deshacible(m) && enYeta(m) && yetaTipo(m) === 'moneda' && m.ataque.yeta.deshacer && m.ataque.yeta.campo === campo && !m.ataque.yeta.listo);
  /* ↩ La moneda o la carta sobre el último duelo terminado, ya cobradas: lo que dejó el duelo ya lo devolvió la pantalla del GM (js/138); acá el duelo
     vuelve a esa tirada, que se borra para volver a tirarla con el botón de siempre (vale la segunda). → {campo, etq, antes} o null. */
  async function reabrirDeshecho(id, campo){
    const ref = col().doc(id);
    let res = null, anuncio = '';
    await fbDb.runTransaction(async tx => {
      res = null; anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()}, y = m.ataque && m.ataque.yeta;
      if(!enYeta(m) || yetaTipo(m) !== 'moneda' || !y.deshacer || y.campo !== campo || !deshacible(m)) return;
      const t0 = tiroDe(m, campo) || {}, etq = etqCampo(m, campo);
      if(esDanoAparte(campo)) deshacerLimpiar(m, campo);   // (el daño queda, sin aplicar: se vuelve a tirar solo esa parte)
      else if(campo !== 'dano' && campo !== 'critico') deshacerLimpiar(m, campo);
      else{ m.dano = null; m.efectos = null; }
      m.rerollUsado = {...(m.rerollUsado || {}), [campo]: true};
      m.resumido = false;
      limpiarParaReabrir(m, campo);
      const upd = cambiosDe(m);
      Object.assign(upd, yetaFin(m, 'gano', {motivo: y.con === 'wildcard' ? 'usó una wildcard' : 'usó una Moneda Re-Roll'}));
      Object.assign(upd, {'ataque.previo': firebase.firestore.FieldValue.delete(), 'ataque.deshechos': firebase.firestore.FieldValue.arrayUnion({por: txtCorto(y.porNombre, 40),
        campo, modo: y.deshacer.modo === 'mano' ? 'mano' : 'auto', antes: _num(t0.total), cuando: Date.now()})});
      tx.update(ref, upd);
      res = {campo, etq, antes: _num(t0.total)};
      anuncio = '';   // (🪙 2026-12-04: ya lo dice la línea «↩ Deshecho…» de js/138: «vuelve a su PdG (era 10: se vuelve a tirar y vale la segunda)»)
    });
    if(anuncio) anunciarMesa(anuncio, id);
    return res;
  }
  // ↩ La pantalla del GM toma una pausa lista para deshacer (el Golpe de suerte ya pagado, la moneda ya usada): una sola pantalla. → true si es suya.
  async function yetaReclamar(id){
    const ref = col().doc(id);
    let mio = false;
    await fbDb.runTransaction(async tx => {
      mio = false;
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = doc.data();
      if(!enYeta(m) || !m.ataque.yeta.deshacer || m.ataque.yeta.listo !== true) return;
      tx.update(ref, {'ataque.yeta.listo': String(yo() || 'gm')});
      mio = true;
    });
    return mio;
  }
  /* 🦋 Polilla mística dentro del duelo (dueño, 2026-10-08: «yo saco 7, el rival 8, perdí; uso la polilla: 9 contra 8, se tiene que revertir el
     resultado»): le suma +n a la última tirada que hizo ese lado (la Fuerza del golpe o el Bloqueo si ya se llegó ahí; si no, el PdG o la defensa)
     y vuelve a resolver ese paso con el número nuevo — puede dar vuelta quién ganó. Vale mientras el paso se pueda reabrir (como la Moneda: antes
     de los d20 del crítico, del daño y de aplicar efectos). lado: 'atacante' | 'defensor'. → {campo, etq, antes, ahora, contra, resultado} o null. */
  const campoPolilla = (m, lado, tipo) => (lado === 'atacante' ? ['fuerza', 'pdg'] : ['bloqueo', 'eva']).find(c => m && m[c] && puedeReabrir({...m, rerollUsado: null}, c, tipo)) || null;
  // Con una tirada cambiada (Polilla, Empower, Enyetar), el paso vuelve a resolverse desde ahí.
  // ↩ Parte B: lo que vino después de esa tirada se borra (el duelo ya terminado vuelve a esa tirada).
  function deshacerLimpiar(m, campo){
    if(campo === 'dano' || campo === 'critico' || esDanoAparte(campo)){   // (Enyetar C) el contacto queda; el daño, sin aplicar; los efectos, sin tirar
      if(m.dano) m.dano = danoBase(m.dano);
      m.efectos = efectosReset(m.efectos);
      m.fase = 'dano'; m.estado = 'esperando'; m.resumido = false;
      return;
    }
    m.dano = null; m.crit = null; m.efectos = null; m.resultado = null;
    if(campo === 'pdg' || campo === 'eva'){ m.fuerza = null; m.bloqueo = null; m.bloq = null; }
    m.resumido = false;
  }
  function reabrirPaso(m, campo){
    if(campo === 'fuerza' || campo === 'bloqueo'){ m.bloq = null; m.empate = null; m.resultado = null; m.crit = null; m.fase = 'bloqueo'; }
    else{ m.contacto = null; m.bloq = null; m.empate = null; m.resultado = null; m.crit = null; m.fase = 'contacto'; if(m.hab) m.efectos = null; }
    m.estado = 'esperando';
  }
  /* 😈 La pausa de Enyetar (2026-11-27, P363 parte A, dueño: «el duelo espera solo cuando alguien elige Enyetar»).
     Al elegir una tirada en la lista del 🐈‍⬛, el duelo de esa tirada queda EN PAUSA (`ataque.yeta`, adentro de `ataque`: no hace falta una regla nueva):
     {por, porNombre, a, aNombre, lado, campo, etq, uid, desde}. Mientras dura no se tira el daño, los d20 del crítico, los efectos, el Bloqueo (si la
     yeta es sobre el contacto) ni el desempate, y los ganchos de «se resolvió» (la cascada de un área, termina el turno…) esperan. La levanta:
     · la maldición que gana: `enyetarTirada(id, lado, 'peor', {campo, yeta: true})` repite ESA tirada y saca la pausa en la misma transacción;
     · `yetaSeguir(id, motivo)`: la maldición perdió, se canceló, no se llegó a echar, o el GM (o quien la echó) tocó «▶ Seguir sin la yeta».
     Cada fin queda en `ataque.yetaHist` ([{por, a, lado, campo, resultado, motivo, antes, nueva, ahora, cuando}], para la parte B). */
  const enYeta = m => !!(m && m.ataque && m.ataque.yeta && m.estado !== 'cancelado');
  /* ⏸ La pausa, para todos (2026-11-27, A2; dueño: «si alguien tira enyetar, rerroll, etc., el duelo se pausa hasta que se resuelva»): la misma
     `ataque.yeta`, con `tipo` = lo que se está usando (sin tipo = Enyetar, como en la parte A). Lo de cada tipo: el ícono y cómo se dice. */
  const PAUSA_TIPOS = {
    enyetar: {icono: '😈', hace: 'le está echando la yeta a', que: 'la yeta'},
    maldeojo: {icono: '🧿', hace: 'le está echando el mal de ojo a', que: 'el mal de ojo'},
    reroll: {icono: '🧚', hace: 'le está dando un Golpe de suerte a', que: 'el Golpe de suerte'},
    moneda: {icono: '🪙', hace: 'está usando un Re-roll (WC-Moneda) sobre', que: 'el Re-roll (WC-Moneda)'},
    polilla: {icono: '🦋', hace: 'está usando la Polilla mística sobre', que: 'la Polilla'},
    impulso: {icono: '💍', hace: 'está usando su anillo sobre', que: 'el anillo'},   // 💍 los anillos de impulso (2026-12-02, P365 6)
    empower: {icono: '💪', hace: 'le está dando Empower a', que: 'el Empower'},
  };
  const yetaTipo = m => (m && m.ataque && m.ataque.yeta && PAUSA_TIPOS[m.ataque.yeta.tipo] ? m.ataque.yeta.tipo : 'enyetar');
  const pausaInfo = y => PAUSA_TIPOS[(y && y.tipo) || 'enyetar'] || PAUSA_TIPOS.enyetar;
  const campoDeLado = c => (c === 'pdg' || c === 'fuerza' || c === 'critico' || c === 'dano' || esDanoAparte(c)) ? 'atacante' : 'defensor';
  // ¿La pausa frena esta acción? 'critico' | 'dano' | 'efectos' | 'desempate' | 'fuerza' | 'bloqueo' (estos dos, solo si la yeta es sobre el contacto).
  function yetaFrena(m, que){
    if(!enYeta(m)) return false;
    if(que === 'fuerza' || que === 'bloqueo') return ['pdg', 'eva'].includes(m.ataque.yeta.campo) || yetaTipo(m) === 'empower';   // 💪 el Empower es para la tirada que sigue: espera también el Bloqueo
    return ['critico', 'dano', 'efectos', 'desempate'].includes(que);
  }
  function yetaFin(m, resultado, extra){
    const y = m.ataque.yeta || {};
    const hijo = (extra && extra.hijo) || y.hijo || '';   // 😈 el duelo de la maldición (A3: se dibuja adentro de este cuadro y no tiene cuadro propio)
    const h = {por: String(y.por || ''), porNombre: txtCorto(y.porNombre, 40), a: String(y.a || ''), aNombre: txtCorto(y.aNombre, 40), lado: y.lado || '', campo: y.campo || '',
      tipo: yetaTipo(m), etq: txtCorto(y.etq, 40), ...(hijo ? {hijo: String(hijo)} : {}), ...(y.deshacer ? {deshacer: true} : {}),
      resultado, motivo: txtCorto(extra && extra.motivo, 80), cuando: Date.now(), ...(extra && extra.ahora !== undefined ? {antes: _num(extra.antes), nueva: _num(extra.nueva), ahora: _num(extra.ahora)} : {})};
    return {'ataque.yeta': firebase.firestore.FieldValue.delete(), 'ataque.yetaHist': firebase.firestore.FieldValue.arrayUnion(h)};
  }
  // Poner la pausa sobre la tirada elegida. → true si quedó (la tirada todavía se puede cambiar y no había otra yeta encima).
  async function yetaPausar(id, y){
    const ref = col().doc(id);
    let ok = false, anuncio = '';
    await fbDb.runTransaction(async tx => {
      ok = false;
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado === 'cancelado' || enYeta(m) || !m.ataque) return;
      const tipo = PAUSA_TIPOS[y.tipo] ? y.tipo : 'enyetar', P = PAUSA_TIPOS[tipo];
      // Qué tirada: la que se puede cambiar (Enyetar, Mal de ojo, Re-roll, la Polilla); la moneda, la que se puede reabrir (también los d20 del
      // crítico); el Empower no cambia una tirada hecha: es para la que sigue (sin campo).
      let etq = '';
      if(tipo === 'empower') etq = 'su próxima tirada';
      else if(y.deshacer){   // ↩ parte B: el último duelo terminado; si la maldición gana (o al usar el Golpe de suerte o la moneda: Enyetar C), se deshace lo que dejó y se vuelve a resolver
        const t = y.campo && tiroDe(m, y.campo), marca = tipo === 'reroll' ? '🍀' : tipo === 'enyetar' ? '🐈' : '';
        if(!['enyetar', 'reroll', 'moneda'].includes(tipo) || !deshacible(m) || !t || campoDeLado(y.campo) !== y.lado || (marca && String(t.formula || '').includes(marca))) return;
        if(tipo === 'moneda' && m.rerollUsado && m.rerollUsado[y.campo]) return;   // una moneda por tirada
        etq = etqCampo(m, y.campo);
      }
      else if(tipo === 'moneda'){ if(!y.campo || !puedeReabrir(m, y.campo)) return; etq = etqCampo(m, y.campo); }
      else if((tipo === 'enyetar' || tipo === 'reroll') && y.campo){   // 😈 Enyetar C: la tirada elegida, cualquiera que todavía se pueda cambiar (también el daño y los d20)
        const t = tiroDe(m, y.campo);
        if(!t || campoDeLado(y.campo) !== y.lado || !puedeCambiar(m, y.campo) || !parListo(m, y.campo) || String(t.formula || '').includes(tipo === 'reroll' ? '🍀' : '🐈')) return;
        etq = etqCampo(m, y.campo);
      }
      else{
        const s = tiradaSumable(m, y.lado);
        if(!s || s.campo !== y.campo || (tipo === 'reroll' ? s.afortunada : s.enyetada)) return;
        etq = s.etq;
      }
      tx.update(ref, {'ataque.yeta': {tipo, por: String(y.por || ''), porNombre: txtCorto(y.porNombre, 40), a: String(y.a || ''), aNombre: txtCorto(y.aNombre, 40),
        lado: y.lado || '', campo: y.campo || '', etq: txtCorto(etq, 40), uid: yo(), desde: firebase.firestore.FieldValue.serverTimestamp(),   // (la hora del servidor: se compara con la del duelo de la maldición)
        ...(y.deshacer ? {deshacer: {modo: y.deshacer.modo === 'mano' ? 'mano' : 'auto', mano: (y.deshacer.mano || []).slice(0, 14).map(t => txtCorto(t, 160))}} : {})}});
      ok = true;
      if(y.deshacer){
        anuncio = tipo === 'reroll' ? `🧚 ${y.porNombre || 'Alguien'} le da un Golpe de suerte a ${y.aNombre || 'un aliado'} sobre el duelo que ya terminó (${etq}): se deshace lo que dejó ese duelo y se vuelve a resolver`
          // 🪙 (dueño, 2026-12-04: «un solo cartel en la Mesa»): la moneda sobre el duelo que terminó no se anuncia acá; lo dice `reabrir` al pagarla, con qué pagó.
          : tipo === 'moneda' ? ''
          : `${P.icono} ${y.porNombre || 'Alguien'} le echa la yeta a ${y.aNombre || 'su rival'} sobre el duelo que ya terminó (${etq}): si gana, se deshace lo que dejó ese duelo y se vuelve a resolver`;
        return;
      }
      anuncio = String(y.por) && String(y.por) === String(y.a) ? `${P.icono} ${y.porNombre || 'Alguien'} usa ${P.que} sobre su ${etq}: el duelo espera`   // (la Polilla o la moneda propias)
        : `${P.icono} ${y.porNombre || 'Alguien'} ${P.hace} ${y.aNombre || 'su rival'} (${etq}): el duelo espera`;
    });
    if(ok) anunciarMesa(anuncio, id);
    return ok;
  }
  async function yetaSeguir(id, motivo, resultado){
    const ref = col().doc(id);
    let ok = false, anuncio = '';
    await fbDb.runTransaction(async tx => {
      ok = false;
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(!enYeta(m)) return;
      tx.update(ref, yetaFin(m, resultado || 'seguir', {motivo}));
      ok = true;
      anuncio = resultado === 'gano' ? '' : `▶ El duelo sigue sin ${pausaInfo(m.ataque.yeta).que}${motivo ? ': ' + motivo : ''}`;   // (lo que sí se usó, como el Empower, ya dejó su línea)
    });
    if(ok && anuncio) anunciarMesa(anuncio, id);
    return ok;
  }
  // 🧿 Anotar algo en la pausa (el Mal de ojo ya echado: el jugador tiene su cartel; desde ahí espera a que repita la tirada).
  async function yetaMarcar(id, cambios){
    const ref = col().doc(id);
    let ok = false;
    await fbDb.runTransaction(async tx => {
      ok = false;
      const doc = await tx.get(ref);
      if(!doc.exists || !enYeta(doc.data())) return;
      const upd = {};
      Object.keys(cambios || {}).forEach(k => { if(/^[a-z]{1,12}$/i.test(k)) upd['ataque.yeta.' + k] = cambios[k]; });
      if(Object.keys(upd).length){ tx.update(ref, upd); ok = true; }
    });
    return ok;
  }
  /* El duelo de la maldición que corresponde a una pausa: un duelo de habilidad (Enyetar o Mal de ojo) de quien la echó contra el de la tirada, creado
     después de la pausa (las dos horas son del servidor; 1 s de margen). Pura: recibe la lista de duelos. */
  const esDueloYeta = x => !!(x && x.hab && (x.hab.efectos || []).some(e => e && /^(enyetar|mal de ojo)$/i.test(String(e.nombre || (e.spec && e.spec.nombre) || '').trim())));
  const msDe = ts => ts && ts.toMillis ? ts.toMillis() : (typeof ts === 'number' ? ts : 0);
  function dueloDeLaYeta(y, duelos, excepto){
    if(!y) return null;
    return (duelos || []).filter(x => x && x.id !== excepto && esDueloYeta(x) && x.atacante && x.defensor && String(x.atacante.tokenId) === String(y.por)
      && String(x.defensor.tokenId) === String(y.a) && (!msDe(x.creado) || msDe(x.creado) >= msDe(y.desde) - 1000))
      .sort((a, b) => msDe(b.creado) - msDe(a.creado))[0] || null;
  }
  /* Qué hacer con una pausa, mirando su maldición (pura): {accion: 'esperar'|'seguir', motivo, visto}.
     `visto` = ya se había visto su duelo antes (si ahora no está, se canceló). `ahora` = Date.now(). */
  const YETA_SIN_DUELO_MS = 60 * 1000, YETA_APLICADA_MS = 5000;
  function yetaQueHacer(d, duelos, visto, ahora){
    const y = d && d.ataque && d.ataque.yeta;
    if(!y) return {accion: 'nada'};
    if(!msDe(y.desde)) return {accion: 'esperar'};   // todavía sin la hora del servidor
    const tipo = PAUSA_TIPOS[y.tipo] ? y.tipo : 'enyetar';
    // ⏸ Lo demás de la fila (A2): lo resuelve quien lo usa, en segundos; si en 60 s no pasó nada, el duelo sigue (con su aviso). El Mal de ojo, una vez
    // echado (`echado`: el jugador ya tiene su cartel para repetir la tirada), espera a que la repita (el GM y quien lo echó tienen «▶ Seguir»).
    if(tipo !== 'enyetar'){
      // ↩ Enyetar C: el Golpe de suerte (pagado) o la moneda (usada) sobre el último duelo terminado → la pantalla del GM lo deshace.
      if(y.deshacer && y.listo === true) return {accion: 'deshacer'};
      if(y.deshacer && y.listo) return {accion: 'esperar'};   // (ya lo tomó una pantalla del GM)
      if(tipo === 'maldeojo' && y.echado) return {accion: 'esperar'};
      if(ahora - msDe(y.desde) > YETA_SIN_DUELO_MS) return {accion: 'seguir', resultado: 'tiempo', motivo: `no se llegó a usar ${PAUSA_TIPOS[tipo].que} en 60 s`};
      return {accion: 'esperar'};
    }
    const h = dueloDeLaYeta(y, duelos, d.id);
    if(!h){
      if(visto) return {accion: 'seguir', motivo: 'se canceló la maldición'};
      if(ahora - msDe(y.desde) > YETA_SIN_DUELO_MS) return {accion: 'seguir', resultado: 'tiempo', motivo: 'no se llegó a echar la maldición en 60 s'};
      return {accion: 'esperar'};
    }
    if(h.estado === 'cancelado') return {accion: 'seguir', motivo: 'se canceló la maldición', visto: true};
    if(h.estado === 'resuelto' && h.resultado !== 'pego') return {accion: 'seguir', motivo: `${y.aNombre || 'el rival'} resistió la maldición`, resultado: 'perdio', visto: true};
    if(h.estado === 'resuelto' && (h.efectos || []).length && (h.efectos || []).every(e => e && (e.aplicado || e.omitido))){
      const t = msDe(h.creado);
      return {accion: 'esperarAplicada', motivo: 'la maldición se resolvió a mano', visto: true, h: h.id, desde: t};
    }
    return {accion: 'esperar', visto: true};
  }
  const yetaVistos = new Set(), yetaAplicadaDesde = new Map(), yetaLiberando = new Set();
  function yetaRevisarTodos(){
    if(!soyGM() || !todosDuelos.length) return;
    const ahora = Date.now();
    todosDuelos.forEach(d => {
      if(!enYeta(d) || yetaLiberando.has(d.id)) return;
      const k = d.id + ':' + msDe(d.ataque.yeta.desde);   // cada pausa es otra (un mismo duelo puede tener varias, de a una)
      const r = yetaQueHacer(d, todosDuelos, yetaVistos.has(k), ahora);
      if(r.visto) yetaVistos.add(k);
      if(r.accion === 'deshacer'){   // ↩ (Enyetar C) lo hace el mapa del GM (js/138): devuelve lo que dejó el duelo y lo vuelve a esa tirada
        yetaLiberando.add(d.id);
        Promise.resolve(typeof cfgEscuchar.deshacerPausa === 'function' ? cfgEscuchar.deshacerPausa(d) : yetaSeguir(d.id, 'esta pantalla no sabe deshacer el duelo'))
          .catch(err => console.error('Deshacer: no se pudo', err)).finally(() => setTimeout(() => yetaLiberando.delete(d.id), 3000));
        return;
      }
      let seguir = r.accion === 'seguir';
      if(r.accion === 'esperarAplicada'){   // la maldición ganó y su efecto ya no se va a aplicar solo (✋ a mano): unos segundos y sigue
        if(!yetaAplicadaDesde.has(k)) yetaAplicadaDesde.set(k, ahora);
        seguir = ahora - yetaAplicadaDesde.get(k) > YETA_APLICADA_MS;
      }
      if(!seguir) return;
      yetaLiberando.add(d.id);
      yetaSeguir(d.id, r.motivo, r.resultado).catch(err => console.error('Enyetar: no se pudo seguir el duelo', err)).finally(() => setTimeout(() => yetaLiberando.delete(d.id), 3000));
    });
  }
  /* 🐈‍⬛ La lista del Enyetar (y del Mal de ojo), pura (2026-11-27, P363): las tiradas que todavía se pueden cambiar, de los duelos recientes, también las de
     habilidades (la tirada de un Rayo mágico, la resistencia de un objetivo). Una por lado de cada duelo; afuera los cancelados, los que ya tienen una
     yeta encima, la tirada que ya está enyetada y los duelos de la propia maldición.
     o = {esRival(tokenId), alcanza(tokenId) (rango y vista), nombreDe?(tokenId), reciente(creado), incluirCerrados}.
     `incluirCerrados` (parte B, 2026-11-27): suma la última tirada de cada lado del ÚLTIMO duelo terminado (`ultimoTerminado`; dueño: «te tiene que
     poder permitir reabrir el último duelo concluido»), marcada `cerrado: true` (se deshace lo que dejó y se vuelve a resolver). */
  function tiradasEnyetables(duelos, o){
    o = o || {};
    const lista = [];
    const ult = o.incluirCerrados ? ultimoTerminado(duelos) : null;
    (duelos || []).forEach(x => {
      if(!x || x.estado === 'cancelado' || enYeta(x) || esDueloYeta(x) || (o.reciente && !o.reciente(x.creado))) return;
      ['atacante', 'defensor'].forEach(lado => {
        const p = x[lado];
        if(!p || !p.tokenId || (o.esRival && !o.esRival(p.tokenId)) || (o.alcanza && !o.alcanza(p.tokenId))) return;
        const otro = x[lado === 'atacante' ? 'defensor' : 'atacante'] || {};
        const base = {tokenId: p.tokenId, nombre: p.nombre || (o.nombreDe ? o.nombreDe(p.tokenId) : '') || '?', contra: otro.nombre || 'el otro', dueloId: x.id, lado, ref: p.ref || '', hab: x.hab ? (x.hab.nombre || 'una habilidad') : '', terminado: x.estado === 'resuelto'};
        if(o.todas){   // 😈 Enyetar C: todas las tiradas de ese lado (las que todavía se pueden cambiar y, del último duelo terminado, todas)
          const marca = o.marca || '🐈', esUlt = !!(ult && x.id === ult.id && deshacible(x));
          tiradasDeLado(x, lado).forEach(c => {
            const t = tiroDe(x, c);
            if(String(t.formula || '').includes(marca) || (o.sinUsadas && x.rerollUsado && x.rerollUsado[c])) return;
            const cambia = puedeCambiar(x, c) && parListo(x, c) && !(esUlt && o.soloDeshacer);   // (la moneda del último duelo: siempre deshaciendo)
            if(!cambia && !esUlt) return;
            lista.push({...base, campo: c, etq: etqLista(x, c), total: _num(t.total), rolls: t.rolls || [], ...(cambia ? {} : {cerrado: true})});
          });
          return;
        }
        const s = tiradaSumable(x, lado);
        if(s){ if(!s.enyetada) lista.push({...base, campo: s.campo, etq: s.etq, total: s.total, rolls: (x[s.campo] && x[s.campo].rolls) || []}); return; }
        if(!ult || x.id !== ult.id || !deshacible(x)) return;
        const c = (lado === 'atacante' ? ['fuerza', 'pdg'] : ['bloqueo', 'eva']).find(k => x[k]);
        if(c && !String(x[c].formula || '').includes('🐈')) lista.push({...base, campo: c, etq: etqCampo(x, c), total: _num(x[c].total), rolls: x[c].rolls || [], cerrado: true});
      });
    });
    return lista;
  }
  /* ↩ ENYETAR, PARTE B (2026-11-27, dueño: «te tiene que poder permitir reabrir el último duelo concluido»; P363 B). Lo puro, acá; lo que escribe en
     las fichas y los creeps lo hace la pantalla del GM (vtt-hexgrid/js/138-deshacer-duelo.js), porque es la que aplicó el daño.
     · `ultimoTerminado(duelos)`: el duelo terminado más nuevo (por su hora de creación), sin contar los de la maldición ni los de solo una tirada.
     · `deshacerPlan(d, {hayDefensor})` → {puede, motivo, auto: [renglones], mano: [renglones], cayo}: lo que se devuelve solo y lo que hay que revisar a mano,
       en palabras, para el cartel de confirmación (y la Mesa).
     · `vidaPerdida(dn)`, `deshacerVida({antes, final, actual, max})` (por diferencia: una cura del medio se respeta; si cayó y volvió, la vida de antes),
       `deshacerAtacante(dn)` (lo que ganó o perdió quien pegó: Espinas, Espejo, Drena, Luz sanadora) y `deshacerEstados(previos, actuales, aplicados)`
       (los que puso el duelo vuelven a como estaban; los que se fueron —escudos gastados, los que saca caer o volver— vuelven).
     · `ataque.previo` (lo anota la pantalla del GM antes de aplicar el primer daño o efecto: cómo estaba quien lo recibe) y `ataque.deshechos` (cada vez
       que se deshizo: {por, campo, modo, cuando}); `generacion(d)` = cuántas veces se deshizo (para que la pantalla del GM vuelva a aplicar). */
  const esTerminable = x => !!(x && deshacible(x) && !esDueloYeta(x) && !(x.hab && (x.hab.soloTirada || x.hab.esquiva)));
  function ultimoTerminado(duelos){
    let mejor = null;
    (duelos || []).forEach(x => { if(esTerminable(x) && (!mejor || msDe(x.creado) > msDe(mejor.creado))) mejor = x; });
    return mejor;
  }
  const generacion = d => ((d && d.ataque && d.ataque.deshechos) || []).length;
  const nomEfecto = e => { try{ const sp = specDeEfecto(e || {}); return String((sp && sp.nombre) || (e && e.nombre) || '').trim(); }catch(err){ return String((e && e.nombre) || '').trim(); } };
  function vidaPerdida(dn){
    if(!dn || dn.hpAntes === undefined || dn.hpAntes === null) return 0;
    const fin = magJunto(dn) && !dn.invulnerable ? dn.magico.hpDespues : dn.hpDespues;
    return Math.max(0, _num(dn.hpAntes) - _num(fin));
  }
  const vidaFinal = dn => dn ? _num(magJunto(dn) && !dn.invulnerable ? dn.magico.hpDespues : dn.hpDespues) : 0;
  const cayoEnDano = dn => !!(dn && dn.hpAntes !== undefined && dn.hpAntes !== null && _num(dn.hpAntes) > 0 && vidaFinal(dn) <= 0);
  // La vida al deshacer (pura). Por diferencia: lo que le sacó el golpe vuelve sobre la vida de ahora (si se curó en el medio, eso queda). Si el golpe lo
  // dejó en 0 y ahora tiene vida (volvió con el Ankh, la Llama de Fénix, el Pacto), vuelve a la vida que tenía antes del golpe.
  function deshacerVida(o){
    const antes = _num(o.antes), fin = _num(o.final), ahora = _num(o.actual), max = _num(o.max);
    const tope = v => max > 0 ? Math.min(max, v) : v;
    if(antes > 0 && fin <= 0 && ahora > 0) return tope(antes);
    return Math.max(0, tope(ahora + Math.max(0, antes - fin)));
  }
  // Lo que cambió la vida de quien pegó (pura): + lo que le sacaron las Espinas y el Espejo, − lo que se curó con Drena y la Luz sanadora.
  function deshacerAtacante(dn){
    if(!dn) return {delta: 0, partes: []};
    const dif = x => x && !x.manual && x.hpAntes !== undefined && x.hpAntes !== null ? _num(x.hpDespues) - _num(x.hpAntes) : 0;
    const partes = [['Espinas', dn.espinas], ['Espejo', dn.espejo], ['Drena', dn.drena], ['Luz sanadora', dn.luzSanadora]]
      .map(([n, x]) => ({n, v: -dif(x)})).filter(p => p.v);
    return {delta: partes.reduce((a, p) => a + p.v, 0), partes};
  }
  const estClave = e => String((e && e.nombre) || '').trim().toLowerCase();
  const esEscudoEst = e => !!(e && (e.escudoMagico !== undefined || e.escudo !== undefined || e.absorbePct !== undefined));
  /* Los estados al deshacer (pura). `previos` = cómo estaba antes del duelo; `actuales` = ahora; `aplicados` = los nombres que puso el duelo.
     · uno que puso el duelo: si ya lo tenía, vuelve a como estaba (los stacks de antes); si no, se va;
     · un escudo (Vida extra, Escudo especial, Armadura arcana…) que el golpe gastó: vuelve a como estaba;
     · uno que tenía y ya no está (lo gastó el golpe, se fue al caer o al volver de la muerte): vuelve.
     Lo demás (lo que pasó por otro lado) queda como está. → {estados, sacados: [nombres], vuelven: [nombres]} */
  function deshacerEstados(previos, actuales, aplicados){
    const prev = (Array.isArray(previos) ? previos : []).filter(Boolean), act = (Array.isArray(actuales) ? actuales : []).filter(Boolean);
    const ap = new Set((aplicados || []).map(n => String(n || '').trim().toLowerCase()).filter(Boolean));
    const porNombre = new Map(prev.map(e => [estClave(e), e]));
    const sacados = [], vuelven = [], vistos = new Set();
    const estados = [];
    act.forEach(e => {
      const k = estClave(e), p = porNombre.get(k);
      vistos.add(k);
      if(ap.has(k)){ if(p){ estados.push(structuredClone(p)); if(JSON.stringify(p) !== JSON.stringify(e)) vuelven.push(e.nombre); } else sacados.push(e.nombre); return; }
      if(p && esEscudoEst(p) && JSON.stringify(p) !== JSON.stringify(e)){ estados.push(structuredClone(p)); vuelven.push(e.nombre); return; }
      estados.push(e);
    });
    prev.forEach(p => { const k = estClave(p); if(!vistos.has(k)){ estados.push(structuredClone(p)); vuelven.push(p.nombre); } });
    return {estados, sacados, vuelven};
  }
  // Los nombres de los estados que dejó el duelo (los efectos aplicados, el estado por daño, la marca de la luz o lo siniestro).
  function estadosDelDuelo(d){
    const l = ((d && d.efectos) || []).filter(e => e && e.aplicado && !e.sinEfecto && !/^no entró|inmune/i.test(String(e.nota || ''))).map(nomEfecto);
    const dn = d && d.dano;
    if(dn && dn.porDano && dn.porDano.nombre) l.push(String(dn.porDano.nombre));
    if(dn && (dn.recibido > 0 || (dn.magico && dn.magico.recibido > 0))) l.push('Marcado', 'Herida sombría');
    return [...new Set(l.filter(Boolean))];
  }
  const EF_ORDEN = /^(demora|al final del orden|sube en el orden|toque de carga)$/i, EF_SIN_ESTADO = /^(curación|pierde no2|baja cooldowns|no se mueve|anulación)$/i;
  function deshacerPlan(d, o){
    o = o || {};
    const auto = [], mano = [];
    if(!d || !deshacible(d)) return {puede: false, motivo: 'ese duelo todavía no terminó', auto, mano};
    if(o.hayDefensor === false) return {puede: false, motivo: `${(d.defensor && d.defensor.nombre) || 'quien lo recibió'} ya no está en el mapa: no hay a quién devolverle nada`, auto, mano};
    if(d.defensor && d.defensor.objeto) return {puede: false, motivo: 'era un objeto del mapa: su vida no se puede devolver sola', auto, mano};
    const dn = d.dano, A = d.atacante.nombre || 'quien pegó', D = d.defensor.nombre || 'quien lo recibió';
    const previo = !!(d.ataque && d.ataque.previo);
    const cayo = cayoEnDano(dn);
    if(dn){
      if(dn.manual && (dn.hpAntes === undefined || dn.hpAntes === null)) mano.push(`la vida de ${D}: el daño quedó para aplicar a mano`);
      else if(vidaPerdida(dn) > 0) auto.push(`la vida que perdió ${D} (${_fmt(vidaPerdida(dn))}), sobre la que tiene ahora`);
      if(cayo) auto.push(`${D} había caído: si volvió (Ankh, Llama de Fénix, Pacto o Anillo del último aliento), se le devuelve lo que gastó y queda con la vida de antes del golpe`);
      if(_num(dn.vidaAbs) > 0 || _num(dn.absorbido) > 0) (previo ? auto : mano).push(`los escudos o la Vida extra que gastó ${D}`);
      deshacerAtacante(dn).partes.forEach(p => auto.push(`${p.v > 0 ? `la vida que perdió ${A}` : `la vida que se curó ${A}`} por ${p.n} (${_fmt(Math.abs(p.v))})`));
      ['espinas', 'espejo', 'drena', 'luzSanadora'].forEach(k => { if(dn[k] && dn[k].manual) mano.push(`lo de ${k === 'luzSanadora' ? 'la Luz sanadora' : k === 'drena' ? 'Drena' : k === 'espejo' ? 'el Espejo' : 'las Espinas'} de ${A} (había quedado a mano)`); });
      if(dn.drena && _num(dn.drena.excedente) > 0) mano.push(`la Vida extra que ganó ${A} con el drenaje (${_fmt(dn.drena.excedente)})`);
      if(dn.desgaste) auto.push(`1 de durabilidad de ${dn.desgaste}`);
      if(_num(dn.mitiMiti) > 0) mano.push(`lo que se llevó el ${dn.mitiMitiTxt || 'Miti-Miti'}${dn.mitiMitiNombre ? ` de ${dn.mitiMitiNombre}` : ''} (${_fmt(dn.mitiMiti)})`);
      if((d.hab && d.hab.cadena) || (dn.magico && partesMag(dn.magico).some(p => p.cadena)) || (d.ataque && d.ataque.flecha && d.ataque.flecha.salto)) mano.push('el rayo que saltó a otros (sus duelos quedan como están)');
      if(d.ataque && d.ataque.flecha && (d.ataque.flecha.humo || d.ataque.flecha.luz || d.ataque.flecha.explota || d.ataque.flecha.clava)) mano.push('lo que dejó el virote en el mapa (humo, luz, la explosión o la flecha clavada)');
      if(cayo && !(d.ataque && d.ataque.danoSuelto)) mano.push(`si ${A} subió en el orden de turnos por Sed de sangre`);
    }
    const efs = ((d.efectos || []).filter(e => e && e.aplicado && !e.sinEfecto));
    const estados = [], raros = [];
    efs.forEach(e => {
      const n = nomEfecto(e);
      if(_num(e.empuja) > 0 || _num(e.trae) > 0) raros.push(_num(e.trae) > 0 ? 'lo que lo arrastró (el gancho)' : 'el empujón');
      else if(EF_ORDEN.test(n)) raros.push(`el orden de turnos (${n})`);
      else if(/^desarm/i.test(n)) raros.push('el arma que quedó en el piso');
      else if(/^curación$/i.test(n)) auto.push(`la cura que le dio a ${D}`);
      else if(EF_SIN_ESTADO.test(n)) raros.push(n);
      else if(n) estados.push(n);
    });
    if(dn && dn.porDano && dn.porDano.nombre) estados.push(String(dn.porDano.nombre));
    if(estados.length) (previo ? auto : mano).push(`los estados que le puso a ${D} (${[...new Set(estados)].join(', ')})${previo ? '' : ': este duelo no anotó cómo estaba antes'}`);
    raros.forEach(r => mano.push(r));
    if(d.hab && d.hab.atrae) mano.push('lo que lo atrajo (el token se movió)');
    if(d.ataque && d.ataque.cambiaLugar) mano.push('el cambio de lugar');
    if(d.contacto && d.contacto.dodgeLibre) mano.push('el dodge roll (el token se movió)');
    if(d.ataque && d.ataque.terminaTurno) mano.push('«termina el turno» (el turno ya pasó)');
    if(d.contra) mano.push('el contraataque (es otro duelo y queda como está)');
    if(d.grupo) mano.push('el área: los demás objetivos de la cascada quedan como están');
    return {puede: true, auto, mano, cayo};
  }
  /* 🐈‍⬛ Enyetar (Debuffer, 2026-10-12, dueño): esa misma tirada de ese lado se repite (los mismos dados, con el mismo «+») y queda la más baja;
     el duelo se vuelve a resolver (un empate, con la regla de siempre). Una vez por tirada (queda 🐈 en su fórmula).
     modo 'mejor' (🧚 Golpe de suerte, Support, el reverso): queda la más alta (y la marca es 🍀). Cada una, una vez por tirada.
     → {campo, etq, antes, nueva, ahora, contra, dados, rolls, rollsAntes, nuevaQueda} o null (no se puede: ya siguió, o ya la tenía). */
  // o.campo (2026-11-27, P363 A): EXACTAMENTE esa tirada (la que se eligió en la lista del 🐈‍⬛), no «la última que se pueda cambiar»; con o.yeta, en la
  // misma transacción se levanta la pausa del duelo («😈 X le está echando la yeta…») y queda anotada en `ataque.yetaHist`.
  async function enyetarTirada(id, lado, modo, o){
    o = o || {};
    const mejor = modo === 'mejor', marca = mejor ? '🍀' : '🐈';
    // ⬆ Golpe de suerte de nivel 2 (P470, 2026-12-13): a la que queda (la mejor) le suma `o.bono` (+1). En las tiradas del contacto y del Bloqueo, y en el daño.
    // 🐈‍⬛ Enyetar de nivel 2 (P472, 2026-12-13): a la que queda (la peor) le resta `o.castigo` (−1).
    const bono = mejor ? Math.max(0, Math.min(5, Math.round(_num(o.bono)))) : -Math.max(0, Math.min(5, Math.round(_num(o.castigo))));
    const bonoTxt = bono > 0 ? ` +${bono}` : bono < 0 ? ` −${-bono}` : '';
    const ref = col().doc(id);
    let res = null, anuncio = '', tiro = null;
    await fbDb.runTransaction(async tx => {
      res = null; anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      const tipoP = o.yeta && enYeta(m) && yetaTipo(m) === (o.tipo || 'enyetar') ? yetaTipo(m) : undefined;   // la pausa que la tirada repetida levanta (Enyetar, Mal de ojo, Re-roll): solo la suya
      // ↩ Parte B: la yeta sobre el último duelo terminado. Lo que dejó ya lo devolvió la pantalla del GM (js/138): acá se borra lo que vino después de
      // esa tirada (el daño, el crítico, los efectos, el Bloqueo si es sobre el contacto) y el duelo se vuelve a resolver desde ahí.
      // ↩ Enyetar C: también el Golpe de suerte sobre el último duelo terminado (la misma pausa con `deshacer`, tipo 'reroll').
      const desh = tipoP && deshacible(m) && m.ataque && m.ataque.yeta && m.ataque.yeta.deshacer ? m.ataque.yeta.deshacer : null;
      if(o.deshacer && !desh) return;
      if(desh) deshacerLimpiar(m, o.campo);
      // (con la pausa de deshacer, la tirada ya se validó al ponerla: lo de después se acaba de borrar)
      const campo = o.campo ? (campoDeLado(o.campo) === lado && tiroDe(m, o.campo) && (desh || puedeCambiar(m, o.campo, tipoP)) ? o.campo : null) : campoPolilla(m, lado, tipoP);
      if(!campo) return;
      const t0 = tiroDe(m, campo) || {}, otro = {pdg: 'eva', eva: 'pdg', fuerza: 'bloqueo', bloqueo: 'fuerza'}[campo];
      if(String(t0.formula || '').includes(marca)) return;
      const tb = esDanoAparte(campo) ? t0 : campo === 'dano' ? (m.dano.tiroBase || {total: m.dano.crudo, formula: m.dano.formula, rolls: m.dano.rolls, mod: m.dano.mod}) : t0;   // el daño: lo que se tiró, sin lo de este objetivo
      // 🏹 P446 (dueño, 2026-12-03: «A»): el dado de más del daño (el primer disparo de la ballesta, los «+N dados» de los arcos: `ataque.tiro.dado`,
      // sumado al tirar el daño, después de los del arma) es parte de la misma tirada: también se repite.
      const nbase = (Array.isArray(tb.rolls) ? tb.rolls : []).length;
      const dadosExtra = campo === 'dano' && m.ataque && m.ataque.tiro && m.ataque.tiro.dado ? String(m.ataque.tiro.dado).match(/\d*d\d+/g) || [] : [];
      const nExtra = dadosExtra.reduce((a, dd) => a + Math.min(20, Math.max(1, _num(dd.split('d')[0]) || 1)), 0);
      const conExtra = nExtra > 0 && (m.dano.rolls || []).length >= nbase + nExtra;
      const extraAntes = conExtra ? (m.dano.rolls || []).slice(nbase, nbase + nExtra).map(_num) : [];
      // 🎲 P444 (a): la tirada se escribió a mano con un número (sin dados): se tiran los de la estadística que se anotaron (`base`).
      const aManoBase = !esDanoAparte(campo) && campo !== 'critico' && campo !== 'dano' && !tieneDados(t0.formula) && tieneDados(t0.base) ? String(t0.base) : '';
      if(!tiro && aManoBase){
        const r = tiroDeFormulaVista(aManoBase);
        // (lo que se le sumó después al número escrito, «12 (manual) +1 espalda»: se le suma igual a la nueva)
        const n0 = /^(-?\d+) \(manual\)/.exec(String(t0.formula || '')), post = n0 && !/÷2/.test(String(t0.formula)) ? _num(t0.total) - _num(n0[1]) : 0;
        const fPost = post ? String(t0.formula).slice(n0[0].length).trim() : '';
        if(r) tiro = {rolls: (r.rolls || []).map(_num), dados: (String(aManoBase).match(/\d*d\d+/g) || []).join('+'), nExtra: 0, totalBase: _num(r.total) + post, formulaBase: `${r.formula}${fPost ? ' ' + fPost : ''}`};
      }
      if(!tiro){   // se tira una sola vez aunque la transacción se repita
        const dados = campo === 'critico' ? [`${t0.rolls.length}d20`] : [...(String(tb.formula || '').match(/\d*d\d+/g) || []), ...(conExtra ? dadosExtra : [])], rolls = [];
        dados.forEach(dd => { const [c, f] = dd.split('d'); for(let i = 0; i < Math.min(20, Math.max(1, _num(c) || 1)); i++) rolls.push(1 + Math.floor(Math.random() * Math.max(1, _num(f)))); });
        tiro = {rolls, dados: dados.join('+'), nExtra: conExtra ? nExtra : 0};
      }
      const rollsBase = tiro.nExtra ? tiro.rolls.slice(0, tiro.rolls.length - tiro.nExtra) : tiro.rolls, extraNuevo = tiro.nExtra ? tiro.rolls.slice(-tiro.nExtra) : [];
      let nueva, queda, ahora;
      if(campo === 'critico'){
        // 💥 los d20 del crítico: el multiplicador sale de los nuevos (Critico.resultadoD20, con el Crítico potente y el supercrítico); queda el peor (o el mejor).
        const c0 = m.crit, r = typeof Critico !== 'undefined' && Critico.resultadoD20 ? Critico.resultadoD20(tiro.rolls, c0.potente) : {mejor: Math.max(...tiro.rolls), mult: _num(c0.mult)};
        nueva = _num(r.mejor);
        const dm = _num(r.mult) - _num(c0.mult), dd = nueva - _num(c0.mejor);
        queda = mejor ? (dm > 0 || (dm === 0 && dd > 0)) : (dm < 0 || (dm === 0 && dd < 0));
        const {supercritico, ...c1} = c0;
        m.crit = queda ? {...c1, d20: tiro.rolls, mejor: nueva, mult: _num(r.mult), ...(r.supercritico ? {supercritico: r.veintes} : {}), marca: `${c0.marca || ''}${marca}`}
          : {...c0, marca: `${c0.marca || ''}${marca}`};
        ahora = _num(m.crit.mejor);
        if(m.dano && !desh) m.dano = danoSinAceptar(m.dano);   // el daño ya tirado se vuelve a aceptar con el multiplicador nuevo
        m.fase = 'dano'; m.estado = 'esperando';
      }else if(campo === 'magico'){
        // 🔥 el daño de elemento: los mismos dados, con lo mismo que se le sumó; no baja de 0.
        nueva = repetirTotal(t0, tiro.rolls, 'dano');
        queda = mejor ? nueva > _num(t0.total) : nueva < _num(t0.total);
        const dn = desh ? m.dano : danoSinAceptar(m.dano), mg = dn.magico;
        m.dano = {...dn, magico: {...mg, ...(queda ? {total: nueva, rolls: tiro.rolls.slice(0, 12)} : {}), formula: `${mg.formula || ''} ${marca}`.slice(0, 60)}};
        ahora = _num(m.dano.magico.total);
        m.fase = 'dano'; m.estado = 'esperando';
      }else if(campo === 'salvaje'){
        // 🔮 el d6 del Orbe salvaje: el multiplicador (o que le entre a quien atacó) sale del dado nuevo (Combatiente.orbeSalvaje).
        nueva = Math.max(1, Math.min(6, _num(tiro.rolls[0]) || 1));
        queda = mejor ? nueva > _num(t0.total) : nueva < _num(t0.total);
        const dn = desh ? m.dano : danoSinAceptar(m.dano), sv = dn.salvaje;
        const x = queda ? (typeof Combatiente !== 'undefined' && Combatiente.orbeSalvaje ? Combatiente.orbeSalvaje({orbeSalvaje: sv.domado ? 'domado' : true}, nueva)
          : {propio: nueva === 1, mult: nueva === 6 ? (sv.domado ? 3 : 2) : 1}) : null;
        m.dano = {...dn, salvaje: {...sv, ...(x ? {d: nueva, mult: _num(x.mult) || 1, propio: !!x.propio} : {}), marca: `${sv.marca || ''}${marca}`}};
        ahora = _num(m.dano.salvaje.d);
        m.fase = 'dano'; m.estado = 'esperando';
      }else if(campo === 'dano'){
        // 🎲 el daño: los mismos dados, con lo mismo que se le sumó (la espalda, la presa, el estandarte…); no baja de 0.
        const suma = l => l.reduce((x, y) => x + _num(y), 0);
        const base = repetirTotal(tb, rollsBase, 'dano'), extra = _num(m.dano.crudo) - _num(tb.total) - suma(extraAntes) + suma(extraNuevo);
        nueva = Math.max(0, base + extra);
        queda = mejor ? nueva > _num(t0.total) : nueva < _num(t0.total);
        const dn = desh ? m.dano : danoSinAceptar(m.dano), nb = (tb.rolls || []).length + (tiro.nExtra || 0);
        let fo = String(dn.formula || '');
        if(queda && tiro.nExtra) fo = fo.replace(`+${m.ataque.tiro.dado} (${suma(extraAntes)})`, `+${m.ataque.tiro.dado} (${suma(extraNuevo)})`);   // 🏹 el dado de más, con lo nuevo
        m.dano = {...dn, ...(queda ? {crudo: nueva, rolls: [...tiro.rolls, ...(dn.rolls || []).slice(nb)].slice(0, 20).map(_num), tiroBase: {...tb, total: base, rolls: rollsBase}} : {}),
          formula: `${fo} ${marca}${bonoTxt}`.slice(0, 60)};
        if(bono) m.dano.crudo = Math.max(0, _num(m.dano.crudo) + bono);
        ahora = _num(m.dano.crudo);
        m.fase = 'dano'; m.estado = 'esperando';
      }else{
        nueva = tiro.formulaBase ? (campo === 'eva' ? Math.max(1, tiro.totalBase) : campo === 'pdg' && m.ataque && m.ataque.sorpresaLejos ? Math.max(1, Math.floor(tiro.totalBase / 2)) : tiro.totalBase) : repetirTotal(t0, tiro.rolls, campo);   // (el «÷2» y la Evasión mínima 1, como la tirada de antes)
        queda = mejor ? nueva > _num(t0.total) : nueva < _num(t0.total);
        const conBase = queda && tiro.formulaBase;   // (a mano con un número: si queda la nueva, quedan los dados de la estadística)
        m[campo] = {...t0, ...(queda ? {total: nueva, rolls: tiro.rolls} : {}), ...(conBase ? {mod: nueva - tiro.rolls.reduce((a, b) => a + b, 0)} : {}),
          formula: `${conBase ? tiro.formulaBase : t0.formula || ''} ${marca}${bonoTxt}`.slice(0, 60)};
        if(bono) m[campo] = {...m[campo], total: _num(m[campo].total) + bono, mod: _num(m[campo].mod) + bono};
        ahora = _num(m[campo].total);
        reabrirPaso(m, campo);
        anuncio = avanzar(m) || '';
      }
      const upd = cambiosDe(m);
      if(m.resumido) upd.resumido = false;
      if(tipoP) Object.assign(upd, yetaFin(m, 'gano', {antes: _num(t0.total), nueva, ahora, hijo: o.hijo}));
      if(desh) Object.assign(upd, {'ataque.previo': firebase.firestore.FieldValue.delete(), 'ataque.deshechos': firebase.firestore.FieldValue.arrayUnion({por: txtCorto(m.ataque.yeta.porNombre, 40),
        campo, modo: desh.modo === 'mano' ? 'mano' : 'auto', antes: _num(t0.total), ahora, cuando: Date.now()})});
      tx.update(ref, upd);
      res = {campo, etq: etqCampo(m, campo), antes: _num(t0.total), nueva, ahora, contra: otro && m[otro] ? _num(m[otro].total) : null,
        dados: tiro.dados, rolls: tiro.rolls, rollsAntes: [...(Array.isArray(tb.rolls) ? tb.rolls : []), ...(tiro.nExtra ? extraAntes : [])].map(_num), mod: _num(tb.mod), nuevaQueda: queda};
    });
    if(anuncio) anunciarMesa(anuncio, id);
    return res;
  }
  // usa (2026-10-12, Empower): el nombre de lo que suma, para el aviso del empate (por defecto, la Polilla).
  // o.pausa (2026-11-27, A2): el tipo de la pausa que pidió esta suma (la Polilla desde la fila del duelo): esa tirada se puede tocar y la pausa se levanta.
  async function sumarATirada(id, lado, n, marca, usa = 'la Polilla', o){
    o = o || {};
    const ref = col().doc(id);
    let res = null, anuncio = '';
    await fbDb.runTransaction(async tx => {
      res = null; anuncio = '';
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      const conPausa = !!(o.pausa && enYeta(m) && yetaTipo(m) === o.pausa);
      const campo = campoPolilla(m, lado, conPausa ? o.pausa : undefined);
      if(!campo) return;
      const t0 = m[campo], otro = {pdg: 'eva', eva: 'pdg', fuerza: 'bloqueo', bloqueo: 'fuerza'}[campo];
      m[campo] = {...t0, total: _num(t0.total) + n, mod: _num(t0.mod) + n, formula: `${t0.formula || ''} +${n}${marca ? ' ' + marca : ''}`.slice(0, 60)};
      reabrirPaso(m, campo);
      // Si con el +n queda empatado, pierde quien usó la Polilla (dueño, 2026-10-08): no hay desempate.
      const par = campo === 'fuerza' || campo === 'bloqueo' ? 'bloqueo' : 'contacto';
      const pa = par === 'contacto' ? m.pdg : m.fuerza, pb = par === 'contacto' ? m.eva : m.bloqueo;
      if(pa && pb && resolverPar(pa, pb).empate){
        const gana = lado === 'atacante' ? 'defensor' : 'atacante';
        cerrarPar(m, par, {gana, dif: 0, desempate: o.desempate || 'polilla'});
        anuncio = `⚖ Empate (${_num(pa.total)} a ${_num(pb.total)}) después de ${usa}: gana ${gana === 'atacante' ? m.atacante.nombre : m.defensor.nombre} (quien usa ${usa} pierde los empates)`;
      }
      else anuncio = avanzar(m) || '';
      const upd = cambiosDe(m);
      if(m.resumido) upd.resumido = false;   // el resumen final se vuelve a publicar cuando termine
      if(conPausa) Object.assign(upd, yetaFin(m, 'gano', {motivo: `usó ${usa}`, antes: _num(t0.total), nueva: _num(t0.total) + n, ahora: m[campo].total}));
      tx.update(ref, upd);
      res = {campo, etq: etqCampo(m, campo), antes: _num(t0.total), ahora: m[campo].total, contra: m[otro] ? _num(m[otro].total) : null, empate: /quien usa /.test(anuncio),
        resultado: m.estado === 'empate' ? 'empate' : (m.resultado || (m.contacto && m.contacto.gana) || '')};
    });
    if(anuncio) anunciarMesa(anuncio, id);
    return res;
  }
  // 💪 Empower (2026-10-12): la tirada de ese lado a la que todavía se le puede sumar (la misma que la Polilla) y cuántos Empower ya lleva.
  function tiradaSumable(m, lado, tipo){
    const c = campoPolilla(m, lado, tipo);
    if(!c) return null;
    const t = m[c] || {};
    return {campo: c, etq: etqCampo(m, c), total: _num(t.total), empowers: (String(t.formula || '').match(/💪/gu) || []).length, enyetada: String(t.formula || '').includes('🐈'), afortunada: String(t.formula || '').includes('🍀')};
  }
  let rerollInfo = {}, rerollPedidas = new Set();
  function ladoMio(d){ return puedoTirarYo(d.atacante) ? 'atacante' : puedoTirarYo(d.defensor) ? 'defensor' : ''; }
  function pedirRerollInfo(d, lado){
    const k = d.id + ':' + lado;
    if(rerollPedidas.has(k)) return;
    rerollPedidas.add(k);
    const l = d[lado];
    if(l.tipo === 'creep' || String(l.ref || '').includes('~')){ rerollInfo[k] = {disponible: false}; return; }
    enviar(l, {tipo: 'duelo-reroll-info', id: d.id, lado});
    setTimeout(() => { if(rerollInfo[k] === undefined) rerollInfo[k] = {disponible: false}; }, 6000);
  }
  function recibirRerollInfo(id, lado, info){
    rerollInfo[id + ':' + lado] = info || {disponible: false};
    if(actual && actual.id === id && actual.dato) dibujar();
  }
  /* ⚡ La fila de botones entre tiradas (2026-11-27, A2; dueño, con un boceto: «que los botones aparezcan en el menú, entre tiradas, siempre que vengan al
     caso… ese espacio dividiéndose en botones por cada opción disponible… polilla · enyetar · re-roll (WC-MONEDA)… si alguien tira enyetar, rerroll,
     etc., el duelo se pausa hasta que se resuelva»). Un botón por cada cosa que QUIEN MIRA puede usar sobre una tirada de este duelo que todavía se
     puede cambiar (y cuyo par ya se tiró: así no se adelanta ningún número secreto). Lo de cada pantalla lo da `cfg.opcionesFila(d)` (el mapa: la
     Polilla, Enyetar, el Re-roll del Support, el Mal de ojo, el Empower) y lo usa `cfg.usarFila(d, opcion)`; el «Re-roll (WC-Moneda)» lo arma acá
     (la Moneda Re-Roll y la 🃏 WildCard del personaje propio, `rerollInfo`). En un duelo propio la fila va abierta; en uno ajeno, plegada en
     «⚡ Tenés algo para usar acá». Con el duelo en pausa no hay fila: la tirada está congelada (A3). */
  const filaAbierta = new Set();
  // ¿Ya está la tirada de los dos en ese par? (los d20 del crítico: ya se tiraron)
  const parListo = (d, campo) => (campo === 'dano' || esDanoAparte(campo)) ? !!d.dano : campo === 'critico' ? !!(d.crit && d.crit.d20) : (campo === 'pdg' || campo === 'eva') ? !!(d.pdg && d.eva) : !!(d.fuerza && d.bloqueo);
  function filaMoneda(d){
    const lado = ladoMio(d);
    if(!lado) return null;
    const campo = campoReabrible(d, lado);
    if(!campo || !parListo(d, campo)) return null;
    const k = d.id + ':' + lado;
    if(rerollInfo[k] === undefined){ pedirRerollInfo(d, lado); return null; }
    const info = rerollInfo[k];
    if(!info.disponible) return null;
    const conMoneda = info.moneda !== false, w = Math.max(0, Math.round(_num(info.wildcards)));
    if(!conMoneda && !w) return null;
    const etq = etqCampo(d, campo), con = [...(w ? ['wildcard'] : []), ...(conMoneda ? ['moneda'] : [])];
    return {clave: 'moneda', icono: '🪙', txt: 'Re-roll (WC-Moneda)', sub: `volver a tirar tu ${etq}${con.length > 1 ? ' · elegís cuál' : con[0] === 'wildcard' ? ` · 🃏 WildCard (te quedan ${w})` : ' · Moneda Re-Roll'}`,
      lado, campo, con, w, donde: info.donde || ''};
  }
  // ↩ Enyetar C (P366 2): en el último duelo terminado, la moneda o la carta sobre cualquier tirada propia (se deshace lo que dejó y se vuelve a tirar).
  function filaMonedaDeshacer(d){
    const lado = ladoMio(d);
    if(!lado) return [];
    const k = d.id + ':' + lado;
    if(rerollInfo[k] === undefined){ pedirRerollInfo(d, lado); return []; }
    const info = rerollInfo[k];
    if(!info.disponible) return [];
    const conMoneda = info.moneda !== false, w = Math.max(0, Math.round(_num(info.wildcards)));
    if(!conMoneda && !w) return [];
    const con = [...(w ? ['wildcard'] : []), ...(conMoneda ? ['moneda'] : [])];
    return tiradasDeLado(d, lado).filter(c => !(d.rerollUsado && d.rerollUsado[c])).map(c => ({clave: 'moneda', cerrado: true, icono: '↩', txt: 'Re-roll (WC-Moneda) y deshacer',
      sub: `tu ${etqCampo(d, c)} (${_fmt(_num(tiroDe(d, c).total))}) · ${con.length > 1 ? 'elegís con qué' : con[0] === 'wildcard' ? `🃏 WildCard (te quedan ${w})` : 'Moneda Re-Roll'}`,
      titulo: 'El duelo ya terminó: se deshace lo que dejó y volvés a tirar esa tirada (vale la segunda). Antes te muestra qué se deshace.',
      lado, campo: c, etq: etqCampo(d, c), total: _num(tiroDe(d, c).total), con, w, donde: info.donde || '', tokenId: (d[lado] || {}).tokenId, nombre: (d[lado] || {}).nombre}));
  }
  /* ↩ La moneda o la carta sobre el último duelo terminado, ya confirmada (js/138 mostró qué se deshace): con las dos, pregunta con cuál; pone la pausa
     con `deshacer` y le pide a la página del personaje que la use (cobra la moneda o la carta y avisa: `reabrir`). La pantalla del GM hace el resto. */
  async function monedaDeshacer(d, o){
    let con = (o.con || [])[0] || 'moneda';
    if((o.con || []).length > 1 && typeof Confirmar !== 'undefined' && Confirmar.elegir){
      con = await Confirmar.elegir(`¿Con qué volvés a tirar tu ${etqCampo(d, o.campo)}?`, {titulo: 'Re-roll (WC-Moneda)', icono: '🪙', no: 'Cancelar', opciones: [
        {valor: 'wildcard', texto: '🃏 WildCard', detalle: `se gasta siempre · te quedan ${_fmt(o.w)}`},
        {valor: 'moneda', texto: '🪙 Moneda Re-Roll', detalle: `${o.donde ? `en ${o.donde} · ` : ''}después se tira la moneda: par se conserva, impar se rompe`}]});
      if(!con) return false;
    }
    const l = d[o.lado] || {};
    const ok = await yetaPausar(d.id, {tipo: 'moneda', lado: o.lado, campo: o.campo, por: l.tokenId, porNombre: l.nombre, a: l.tokenId, aNombre: l.nombre, deshacer: {modo: o.modo, mano: o.mano || []}});
    if(!ok){ _toast('Esa tirada ya no se puede repetir'); return false; }
    enviar(l, {tipo: 'duelo-reroll', id: d.id, campo: o.campo, con});
    delete rerollInfo[d.id + ':' + o.lado]; rerollPedidas.delete(d.id + ':' + o.lado);
    setTimeout(() => { const x = todosDuelos.find(z => z.id === d.id); if(x && enYeta(x) && yetaTipo(x) === 'moneda' && !x.ataque.yeta.listo && x.ataque.yeta.uid === yo()) yetaSeguir(d.id, 'no se llegó a usar el Re-roll').catch(() => {}); }, 20000);
    return true;
  }
  // ↩ El último duelo terminado de los que ve esta pantalla (parte B): su fila ofrece Enyetar (deshacer y volver a resolver).
  const ultimoTerminadoAhora = () => ((ultimoTerminado(todosDuelos.length ? todosDuelos : listaDuelos) || {}).id || '');
  function filaOpciones(d){
    if(!d || d.estado === 'cancelado' || enYeta(d)) return [];
    // (Enyetar C) un daño tirado y todavía sin aplicar se puede enyetar: lo que cierra la fila es el daño aplicado (o tomado) y los efectos tirados.
    const cerrado = !!(d.dano && (d.dano.aplicado || tomado(d.dano))) || (d.efectos || []).some(e => e && (e.aplicado || e.res));
    const ultimo = deshacible(d) && ultimoTerminadoAhora() === d.id;
    if(cerrado && !ultimo) return [];
    let ops = [];
    try{ ops = (cfgEscuchar.opcionesFila ? cfgEscuchar.opcionesFila(d) : []) || []; }catch(err){ console.error('Duelo: las opciones de la fila', err); ops = []; }
    if(cerrado) ops = ops.filter(o => o && (o.clave === 'enyetar' || (o.clave === 'reroll' && o.cerrado)));   // ↩ el último duelo terminado: Enyetar, el Golpe de suerte y la moneda
    const mon = cerrado ? (ultimo ? filaMonedaDeshacer(d) : []) : [filaMoneda(d)].filter(Boolean);
    return [...ops, ...mon];
  }
  const esPropio = d => esMio(d.atacante) || esMio(d.defensor) || (soyGM() && ((d.atacante && d.atacante.tipo === 'creep') || (d.defensor && d.defensor.tipo === 'creep')));
  function filaHtml(d, ops){
    if(!ops.length) return '';
    const propio = esPropio(d), abierta = propio || filaAbierta.has(d.id) || !!(autoCierre && autoCierre.id === d.id && autoCierre.espera);   // ⏳ esperando que la use: la fila, abierta (P383)
    // 😈 (2026-12-18, dueño: «en ningún lado aparece la opción de enyetar»): plegada, dice QUÉ podés usar (antes solo «Tenés algo para usar acá (1)»).
    const nombres = [...new Set(ops.map(o => `${o.icono || '⚡'} ${o.txt}`))].join(' · ');
    if(!abierta) return `<div class="duelo-fila ajena"><button type="button" class="duelo-fila-abrir" data-fila-abrir title="Tocá para ver sobre qué tirada de este duelo lo podés usar">⚡ Podés usar acá: <b>${_esc(nombres)}</b> <small>· tocá para verlo</small></button></div>`;
    return `<div class="duelo-fila${propio ? '' : ' ajena'}"><div class="duelo-fila-tit">⚡ Entre tiradas${propio ? '' : ' · <button type="button" class="duelo-fila-cerrar" data-fila-cerrar title="Plegar">▴</button>'}<span>tocá uno y el duelo espera hasta que se resuelva</span></div>
      <div class="duelo-fila-bts">${ops.map((o, i) => `<button type="button" data-fila="${i}"${o.motivoNo ? ' disabled' : ''} title="${_esc(o.titulo || o.sub || '')}"><b>${_esc(o.icono || '⚡')} ${_esc(o.txt)}</b>${o.sub ? `<small>${_esc(o.sub)}</small>` : ''}${o.motivoNo ? `<small>${_esc(o.motivoNo)}</small>` : ''}</button>`).join('')}</div></div>`;
  }
  async function filaUsarMoneda(d, o){
    let con = o.con[0];
    if(o.con.length > 1 && typeof Confirmar !== 'undefined' && Confirmar.elegir){
      con = await Confirmar.elegir(`¿Con qué volvés a tirar tu ${etqCampo(d, o.campo)}?`, {titulo: 'Re-roll (WC-Moneda)', icono: '🪙', no: 'Cancelar', opciones: [
        {valor: 'wildcard', texto: '🃏 WildCard', detalle: `se gasta siempre · te quedan ${_fmt(o.w)}`},
        {valor: 'moneda', texto: '🪙 Moneda Re-Roll', detalle: `${o.donde ? `en ${o.donde} · ` : ''}después se tira la moneda: par se conserva, impar se rompe`}]});
      if(!con) return false;
    }
    const l = d[o.lado] || {};
    const ok = await yetaPausar(d.id, {tipo: 'moneda', lado: o.lado, campo: o.campo, por: l.tokenId, porNombre: l.nombre, a: l.tokenId, aNombre: l.nombre});
    if(!ok){ _toast('Esa tirada ya no se puede repetir'); return false; }
    enviar(l, {tipo: 'duelo-reroll', id: d.id, campo: o.campo, con});
    delete rerollInfo[d.id + ':' + o.lado]; rerollPedidas.delete(d.id + ':' + o.lado);
    // Si la página del personaje no llegó a usarla (no tenía la moneda, falló), el duelo no queda trabado.
    setTimeout(() => { const x = todosDuelos.find(z => z.id === d.id); if(x && enYeta(x) && yetaTipo(x) === 'moneda' && x.ataque.yeta.uid === yo()) yetaSeguir(d.id, 'no se llegó a usar el Re-roll').catch(() => {}); }, 15000);
    return true;
  }

  const nombreDefensa = d => d.hab ? etqContra(d) : d.defensa ? (d.defensa.modo === 'parry' ? 'Parry' + (d.defensa.itemNombre ? ' · ' + d.defensa.itemNombre : '') : d.defensa.modo === 'parrydist' ? '🏹 Parry a distancia' + (d.defensa.itemNombre ? ' · ' + d.defensa.itemNombre : '') : 'Evasión') : 'Defensa';

  // 🗡 «Por la espalda +2 PdG» resaltado debajo de la tirada de PdG (2026-12-09).
  const espaldaResalteHtml = t => t && _num(t.espaldaPdg) > 0
    ? `<div class="duelo-espalda">🗡 Por la espalda +${_fmt(t.espaldaPdg)} PdG${_num(t.pasoLigero) ? ' (1 por Paso ligero)' : ''}</div>` : '';
  function numerosHtml(tiro, esNuevo, que, quien, lado){
    return `<div class="duelo-tiro${esNuevo ? ' nuevo' : ''}"><div class="que">${_esc(que)}${tiro.nota ? ' (' + _esc(tiro.nota) + ')' : ''} · ${_esc(quien)}</div><div class="num">${_fmt(tiro.total)}</div>${desgloseOculto(lado) ? '' : `<div class="det">${_esc(tiro.formula || '')}${tiro.rolls && tiro.rolls.length ? ' → ' + tiro.rolls.join(' + ') : ''}${_num(tiro.mod) ? ' ' + (_num(tiro.mod) > 0 ? '+' : '−') + ' ' + Math.abs(_num(tiro.mod)) : ''}</div>${espaldaResalteHtml(tiro)}`}</div>`;
  }

  /* ✍ Elegir manualmente (2026-10-15, dueño: «el duelo termina siendo un poco encorsetado: en cada instancia, además de los botones automatizados,
     en algún rincón un elegir manualmente con un recuadro para tipear una tirada custom»). En cada paso que esta pantalla puede tirar (la suya, o a
     mano por otro): una fórmula de dados («1d10+3», se tira) o un número (es el resultado). En el daño, además, cuánta Defensa resta: la del
     defensor, nada u otro número (`dano.defensaManual`, lo usa el mapa al aplicar). El PdG de un ataque paga lo mismo que el botón (desde el 2026-10-21, `pagarManual`). */
  function manualHtml(d, campo){
    const k = d.id + ':' + campo, abierto = manualAbierto.has(k);
    const tg = `<label class="tg" title="Pasar de lo automático a una tirada que escribís vos"><input type="checkbox" data-mtg="${campo}"${abierto ? ' checked' : ''}> ✍ Elegir manualmente</label>`;
    if(!abierto) return `<div class="duelo-manual">${tg}</div>`;
    const dOpM0 = (campo === 'fuerza' || campo === 'bloqueo') && !(d.ataque && d.ataque.desarme) && typeof window.dueloDesarmeOpcion === 'function'
      ? window.dueloDesarmeOpcion(d, campo === 'fuerza' ? 'atacante' : 'defensor') : null, dOpM = dOpM0 && !dOpM0.apagado ? dOpM0 : null;   // apagada (cooldown): no va en el desplegable   // 🤺 a mano también se elige si es para desarmar (2026-10-22)
    const sel = campo === 'eva' ? `<select data-mmodo>${selModoHtml(d)}</select>`
      : dOpM ? `<select data-mdesarme>${campo === 'fuerza' ? '<option value="">⚔ Pegar: pasar el bloqueo</option>' : '<option value="">🛡 Bloquear el golpe</option>'}<option value="1">🤺 Desarmar (${_esc(dOpM.costo || '')})</option></select>` : '';
    const dm = manual['mdef:' + d.id] || 'auto';
    const def = campo === 'dano' ? `<div class="mdef">Defensa: <label><input type="radio" name="mdef-${d.id}" value="auto" data-mdef${dm === 'auto' ? ' checked' : ''}> la del defensor</label>
      <label><input type="radio" name="mdef-${d.id}" value="no" data-mdef${dm === 'no' ? ' checked' : ''}> no resta</label>
      <label><input type="radio" name="mdef-${d.id}" value="num" data-mdef${dm === 'num' ? ' checked' : ''}> otra: <input type="number" min="0" data-mdefn style="width:64px" value="${_esc(manual['mdefn:' + d.id] || '')}"></label></div>` : '';
    return `<div class="duelo-manual">${tg}<div class="duelo-mcaja">${sel}<input type="text" data-mtirada="${campo}" placeholder="1d10+3 o un número" value="${_esc(manual['m:' + k] || '')}"><button type="button" data-musar="${campo}">✔ Usar esta tirada</button>${def}
      <div class="det">Una fórmula de dados (se tira) o un número (es el resultado).${campo === 'pdg' && !d.hab && !(d.ataque && d.ataque.tipo === 'habilidad-arma') ? ' Paga el ataque igual que el botón (sus No2).' : ''}</div></div></div>`;
  }
  // El crítico a mano: los d20 que salieron (uno o varios), escritos.
  function manualCriticoHtml(d){
    const k = d.id + ':critico', abierto = manualAbierto.has(k);
    const tg = `<label class="tg" title="Escribir los d20 en vez de tirarlos"><input type="checkbox" data-mtg="critico"${abierto ? ' checked' : ''}> ✍ Elegir manualmente</label>`;
    if(!abierto) return `<div class="duelo-manual">${tg}</div>`;
    return `<div class="duelo-manual">${tg}<div class="duelo-mcaja"><input type="text" data-critman placeholder="los d20: 18, o 12 19" value="${_esc(manual['crit:' + d.id] || '')}"><button type="button" data-critusar>✔ Usar</button>
      <div class="det">El mejor d20 decide el multiplicador, como siempre (dos 20 naturales: supercrítico).</div></div></div>`;
  }
  // Los efectos a mano: para cada uno que falta, «funcionó» o «no funcionó».
  function manualEfectosHtml(d, efs){
    const k = d.id + ':efectos', abierto = manualAbierto.has(k);
    const tg = `<label class="tg" title="Decidir a mano si cada efecto funciona"><input type="checkbox" data-mtg="efectos"${abierto ? ' checked' : ''}> ✍ Elegir manualmente</label>`;
    if(!abierto) return `<div class="duelo-manual">${tg}</div>`;
    const filas = efs.map((ef, i) => [ef, i]).filter(([ef]) => !ef.res && !ef.omitido && necesitaTiradaEf(ef))
      .map(([ef, i]) => `<div class="duelo-mcaja"><b>${_esc(ef.nombre)}</b> <button type="button" data-efman="${i}:1">✔ Funcionó</button> <button type="button" class="sec" data-efman="${i}:0">✘ No funcionó</button></div>`).join('');
    return `<div class="duelo-manual">${tg}${filas}<div class="det">Sin tirar el dado. Si el efecto trae daño propio, ese se tira igual.</div></div>`;
  }
  /* 🤺 Desarmar (2026-10-21): en el paso del Bloqueo, quien todavía no tiró su parte (el atacante su Fuerza del golpe, el defensor su Bloqueo) lo
     activa con Flash. La tirada es la misma; si gana, el resultado es «desarmado» (cerrarPar). → true si quedó marcado. */
  async function marcarDesarme(id, lado, info){
    const ref = col().doc(id);
    let ok = false;
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(!doc.exists) return;
      const m = {...doc.data()};
      if(m.estado !== 'esperando' || m.fase !== 'bloqueo' || (m.ataque && m.ataque.desarme) || m.hab || !m.ataque) return;
      if(lado === 'atacante' ? m.fuerza : m.bloqueo) return;
      // adentro de `ataque` (las reglas de Firestore no dejan campos nuevos en el duelo)
      tx.update(ref, {'ataque.desarme': {lado: lado === 'atacante' ? 'atacante' : 'defensor', nombre: txtCorto((info && info.nombre) || 'Desarmar', 40), quien: txtCorto((info && info.quien) || '', 40)}});
      ok = true;
    });
    return ok;
  }
  /* ✍ El PdG a mano cumple las mismas reglas que el del botón (dueño, 2026-10-21): antes de anotarlo, la página de quien ataca paga el ataque
     (No2, Sentado, sin No2, el conteo de ataques) y gasta lo que suma al golpe (óleos, Arma envenenada, Arma elemental), sin tirar el dado:
     el gancho `pagarManual(d)` de FichaDuelo, CreepDuelo e InvDuelo. → false si se canceló (no se anota nada). */
  async function pagarManual(d){
    let h = null;
    try{
      if(cfgEscuchar.hooksLocal){ h = cfgEscuchar.hooksLocal(d.atacante); if(h && typeof h.then === 'function') h = await h; }
      const H = hooks();
      if(!h && H && H.soy && H.soy(d.atacante)) h = H;
      if(h && h.pagarManual) return (await h.pagarManual(d)) !== false;
    }catch(err){ console.error('Duelo: pagar el PdG a mano', err); }
    return true;
  }
  /* ✍ Una tirada escrita a mano lleva igual los datos del crítico de su lado (2026-10-20, probando el Blindado en el mapa: a mano se perdían):
     el Crítico frecuente y potente de quien ataca; la Resistencia a crítico y el Blindado de quien defiende. Solo si esta pantalla maneja ese lado. */
  async function extraManual(d, campo){
    if(campo !== 'pdg' && campo !== 'eva') return null;
    const lado = campo === 'pdg' ? d.atacante : d.defensor;
    let h = null;
    try{
      if(cfgEscuchar.hooksLocal){ h = cfgEscuchar.hooksLocal(lado); if(h && typeof h.then === 'function') h = await h; }
      const H = typeof window !== 'undefined' ? window.DUELO_HOOKS : null;
      if(!h && H && H.soy && H.soy(lado)) h = H;
      if(!h) return null;
      if(campo === 'pdg') return !d.hab && h.statsCritico ? h.statsCritico(d) || null : null;
      return (!d.hab || d.hab.critTipo) && h.resistenciaCritico ? {resistencia: _num(h.resistenciaCritico(d)), ...(h.blindado && h.blindado(d) ? {blindado: true} : {})} : null;
    }catch(err){ console.error('Duelo: los datos del crítico de una tirada a mano', err); return null; }
  }
  // ⚔ El Contraataque también con la defensa escrita a mano o tirada por quien no está (2026-10-27, probando el del creep en el mapa: así no se
  // ofrecía): si la pantalla que maneja al defensor dice que esa defensa da contraataque, se anota como con el botón.
  async function defensaConContra(d, defensa){
    if(!defensa || d.hab) return defensa;
    try{
      let h = null;
      if(cfgEscuchar.hooksLocal){ h = cfgEscuchar.hooksLocal(d.defensor); if(h && typeof h.then === 'function') h = await h; }
      const H = hooks();
      if(!h && H && H.soy && H.soy(d.defensor)) h = H;
      const op = h && h.opcionesDefensa ? (h.opcionesDefensa(d) || []).find(o => o.modo === defensa.modo && o.contraEsquiva) : null;
      const conPas = pasivaContra(d, h);   // ⚔ Devolver gentileza, solo cuerpo a cuerpo (2026-11-27)
      return op ? {...defensa, contraEsquiva: true, ...(op.contraTiro ? {contraTiro: true} : {}), ...(await alcanceContra(d, h, op.contraTiro ? defensa : null)), ...conPas} : {...defensa, ...conPas};
    }catch(err){ console.error('Duelo: el contraataque de una defensa a mano', err); return defensa; }
  }
  // Los dados que tiraría el botón de ese paso (la 🔍 que mandó la página del que tira): «1d8+1», «1d6+2 ÷2»; '' si no se sabe.
  function formulaDelBoton(d, campo, modo){
    let f = '';
    if(campo === 'eva'){
      const ops = opciones[d.id] || [], o = ops.find(x => x && x.modo === (modo || 'evasion')) || (d.hab ? ops[0] : null);
      f = o && o.lupa ? o.lupa.formula : '';
    }else{ const v = vistas[d.id + ':' + campo]; f = v ? v.formula : ''; }
    f = String(f || '').trim();
    return tieneDados(f) ? f.slice(0, 40) : '';
  }
  async function usarManual(d, campo, raiz){   // raiz: dónde buscar los campos (el paso de la maldición de una yeta, A3); si no, el documento
    raiz = raiz || document;
    const k = d.id + ':' + campo;
    const input = raiz.querySelector(`[data-mtirada="${campo}"]`);
    const txt = String(input ? input.value : '').trim().replace(/\s+/g, '');
    let r = null;
    if(/^-?\d+$/.test(txt)){
      const n = parseInt(txt, 10);
      // 🎲 P444 (a) (dueño, 2026-12-04): un número suelto no tiene dados. Se anotan los de la estadística (los del botón: «1d8+1» de la Fuerza
      // del Warrior), para que el Enyetar, el Golpe de suerte o el Mal de ojo, al repetir esta tirada, tiren esos dados y no el mismo número.
      const selM = campo === 'eva' ? raiz.querySelector('[data-mmodo]') : null;
      const base = formulaDelBoton(d, campo, selM ? selM.value : '');
      r = {formula: String(n), rolls: [], mod: n, total: n, ...(base ? {base} : {})};
    }
    else if(txt && typeof tirarDados === 'function') r = tirarDados(txt);
    if(!r){ _toast('Escribí una fórmula de dados (1d10+3) o un número'); return; }
    r = {...r, formula: `${r.formula || txt} (manual)`.slice(0, 60)};
    const lado = (campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor;
    const selModo = raiz.querySelector('[data-mmodo]');
    const modo = campo === 'eva' && selModo ? selModo.value : 'evasion';
    const defensa = campo === 'eva' ? await defensaConContra(d, {modo, itemId: '', itemNombre: '', costo: 0}) : null;   // ⚔ (2026-10-27)
    const cHab = d.hab && campo === 'eva' ? (d.hab.contra.find(x => x.modo === modo) || d.hab.contra[0]) : null;
    const etiqueta = campo === 'eva' ? (cHab ? cHab.etq : (modo === 'parry' ? 'Parry' : 'Evasión')) : (campo === 'pdg' && d.hab) ? etqTira(d) : (campo === 'dano' ? 'Daño' : ETIQ[campo]);
    manualAbierto.delete(k);
    if(campo === 'dano'){
      const sel = document.querySelector(`[name="mdef-${d.id}"]:checked`), n = document.querySelector('[data-mdefn]');
      const defensaManual = sel && sel.value === 'no' ? 'no' : sel && sel.value === 'num' ? Math.max(0, Math.round(_num(n && n.value))) : null;
      // Los efectos al golpear del arma (si esta pantalla maneja al atacante) y los de la habilidad, como en el daño de siempre.
      let efectos = [];
      // (2026-10-21, probando la Ráfaga en el mapa: a mano se perdían los efectos del arma de un creep) — los ganchos locales del mapa primero.
      try{
        let h = null;
        if(cfgEscuchar.hooksLocal){ h = cfgEscuchar.hooksLocal(d.atacante); if(h && typeof h.then === 'function') h = await h; }
        const H = hooks();
        if(!h && H && H.soy && H.soy(d.atacante)) h = H;
        if(!d.hab && h && h.efectosArma) efectos = efectosArmaDe(d, h);
      }catch(err){}
      if(!d.hab) efectos = [...efectos, ...efectosDeHabilidad(d)];
      r = await flashManual(d, campo, r, lado, '');   // ⚡ (2026-11-08) el Flash marcado también vale con la tirada escrita a mano
      if(typeof mesaPublicar === 'function'){ try{ mesaPublicar(`${lado.nombre} · ${etiqueta} (manual)`, conOculta(d.id, r)); }catch(err){} }
      guardarDano(d.id, r, efectos, {defensaManual}).catch(err => { console.error(err); _toast('No se pudo anotar la tirada en el duelo'); });
      return;
    }
    if(campo === 'pdg' && !d.hab && !(await pagarManual(d))) return;   // las mismas reglas que el botón
    // 🤺 Elegido «Desarmar» en el desplegable: primero se paga y se marca (lo mismo que el botón 🤺), después va la tirada escrita.
    const selDes = (campo === 'fuerza' || campo === 'bloqueo') ? document.querySelector('[data-mdesarme]') : null;
    if(selDes && selDes.value === '1'){
      let ok = false;
      try{ ok = typeof window.dueloDesarmar === 'function' && await window.dueloDesarmar(d.id, campo === 'fuerza' ? 'atacante' : 'defensor'); }catch(err){ console.error('Desarmar:', err); }
      if(!ok){ manualAbierto.add(k); dibujar(); return; }
    }
    r = await flashManual(d, campo, r, lado, campo === 'eva' ? modo : '');   // ⚡ (2026-11-08) el Flash marcado también vale con la tirada escrita a mano
    guardarTiro(d.id, campo, r, defensa, await extraManual(d, campo)).catch(err => { console.error(err); _toast('No se pudo anotar la tirada en el duelo'); });
  }
  /* ⚡ El Flash marcado con la tirada escrita a mano (cola de pruebas 4, 2026-11-08: el Hachero marcó «Arte de la guerra +3», eligió el PdG a mano
     y el +3 no se sumó ni se cobró). Lo mismo que con el botón de tirar: la página del que tira cobra el Flash (flashUsar) y el bono se suma a la
     tirada escrita. Si esta página no maneja a ese lado, avisa y sigue sin el Flash. */
  async function flashManual(d, campo, r, lado, modo){
    const k = d.id + ':' + campo, habId = flashSel[k];
    if(!habId) return r;
    delete flashSel[k]; delete flashOps[k]; flashPedidas.delete(k);
    let h = null;
    try{
      if(cfgEscuchar.hooksLocal){ h = cfgEscuchar.hooksLocal(lado); if(h && typeof h.then === 'function') h = await h; }
      const H = hooks();
      if(!h && H && H.soy && H.soy(lado)) h = H;
    }catch(err){ h = null; }
    if(!h || !h.flashUsar){ _toast('El Flash no se pudo cobrar desde esta pantalla: se anota la tirada sin él'); return r; }
    let flash = null;
    try{ flash = await h.flashUsar(d, campo, modo || '', habId); }catch(err){ console.error('Duelo: Flash con tirada a mano', err); }
    if(!flash || !_num(flash.bono)){ if(!flash) _toast('No se usó el Flash: se anota la tirada sin él'); return r; }
    anunciarMesa(`⚡ ${flash.etq || 'Flash'}: +${_num(flash.bono)} a ${ETQ_FLASH[campo === 'eva' ? 'eva' : campo] || 'la tirada'} (${flash.quien || 'un jugador'})`);
    return {...r, mod: _num(r.mod) + _num(flash.bono), total: _num(r.total) + _num(flash.bono), formula: String(r.formula || '') + ` +${_num(flash.bono)} ⚡`,
      ...(flash.dodge && campo === 'eva' ? {dodge: true, ...(_num(flash.dodgeN) > 0 ? {dodgeN: Math.round(_num(flash.dodgeN))} : {})} : {})};
  }

  // El «?» que explica Esquivar, Parry y Bloqueo (comun/modificadores-tirada.js; si la página no lo carga, no aparece).
  const ayudaDefensa = clave => typeof ModTirada !== 'undefined' && ModTirada.ayuda ? ModTirada.ayuda(clave).replace('class="bt-ayuda"', 'class="bt-ayuda en-linea"') : '';

  // Una caja de tirada. campo: 'pdg'|'eva'|'fuerza'|'bloqueo'.
  function cajaHtml(d, campo, otro, esNuevo){
    const esAtq = campo === 'pdg' || campo === 'fuerza';
    const lado = esAtq ? d.atacante : d.defensor;
    const tiro = d[campo];
    const fase = (campo === 'pdg' || campo === 'eva') ? 'contacto' : 'bloqueo';
    const ladoN = esAtq ? 'atacante' : 'defensor';
    const desarma = fase === 'bloqueo' && d.ataque && d.ataque.desarme && d.ataque.desarme.lado === ladoN;   // 🤺 esta tirada vale como Desarmar
    const etiqueta = campo === 'eva' ? nombreDefensa(d) : (campo === 'pdg' && d.hab) ? etqTira(d) : desarma ? `🤺 Desarmar (${ETIQ[campo]})` : ETIQ[campo];
    const parCompleto = !!(tiro && d[otro]);
    // 💨 Una zona con duelo por token (los Pedos, la Nube tóxica; dueño, 2026-11-09: «la tirada debe ser la misma para todos. Tira Ef.Esp una sola
    // vez»): quien la creó tira una vez y ese valor vale en el duelo de cada uno (y en los de quien entra después o sigue adentro). Se ve a la vista.
    const unaParaTodos = campo === 'pdg' && tiro && d.grupo && d.hab && d.hab.zonaId;
    if(unaParaTodos){
      const linea = `${etqTira(d)} de ${lado.nombre}: ${_fmt(tiro.total)} (una tirada para todos)`;
      return `<div class="duelo-tiro${esNuevo && parCompleto ? ' nuevo' : ''}"><div class="que">${_esc(linea)}</div><div class="num">${_fmt(tiro.total)}</div>${desgloseOculto(lado) ? '' : `<div class="det">${_esc(tiro.formula || '')}${tiro.rolls && tiro.rolls.length ? ' → ' + tiro.rolls.join(' + ') : ''}</div>`}</div>`;
    }
    if(parCompleto) return numerosHtml(tiro, esNuevo, etiqueta, lado.nombre, lado);
    // 🥷 (N12) a la vista desde el primer momento: no hay tirada que esperar
    if(campo === 'eva' && evaFija(d) && (tiro || (d.estado === 'esperando' && d.fase === fase))) return `<div class="duelo-tiro"><div class="que">Evasión · ${_esc(lado.nombre)}</div><div class="num" style="font-size:52px">1</div><div class="duelo-sigilo">🥷 ¡No lo vio venir!<small>Evasión 1, sin tirar</small></div></div>`;
    if(tiro){
      // Quien tiró ve SU propia tirada mientras espera al otro (para el resto queda secreta hasta que tiren los dos).
      const propia = esMio(lado)
        ? `<div class="num" style="font-size:52px">${_fmt(tiro.total)}</div><div class="det">tu tirada · ${_esc(tiro.formula || '')}${tiro.rolls && tiro.rolls.length ? ' → ' + tiro.rolls.join(' + ') : ''}${_num(tiro.mod) ? ' ' + (_num(tiro.mod) > 0 ? '+' : '−') + ' ' + Math.abs(_num(tiro.mod)) : ''}</div><div class="det">🔒 los demás no la ven hasta que tiren los dos</div>`
        : `<div class="listo">✔ ${_esc(lado.nombre)} ya tiró <b>${_esc((!desgloseOculto(lado) && tiro.formula) || 'los dados')}</b></div><div class="det">el resultado se muestra cuando tiren los dos</div>`;
      return `<div class="duelo-tiro"><div class="que">${_esc(etiqueta)} · ${_esc(lado.nombre)}</div>${propia}</div>`;
    }
    const vivo = d.estado === 'esperando' && d.fase === fase;
    if(!vivo) return `<div class="duelo-tiro"><div class="que">${_esc(etiqueta)} · ${_esc(lado.nombre)}</div><div class="espera">no llegó a tirar</div></div>`;
    const quien = _esc(lado.nombre);
    let cuerpo;
    // 🤺 Desarmar (2026-10-22): ¿puedo elegirlo acá? (dOp) ¿o el otro ya lo eligió contra mí? (quiereDesarmarme)
    const dOp0 = (campo === 'fuerza' || campo === 'bloqueo') && !(d.ataque && d.ataque.desarme) && typeof window.dueloDesarmeOpcion === 'function' ? window.dueloDesarmeOpcion(d, ladoN) : null;
    const dOp = dOp0 && !dOp0.apagado ? dOp0 : null, dOpApagado = dOp0 && dOp0.apagado ? dOp0 : null;   // apagada: el botón se ve, sin poder tocarlo (2026-10-22, dueño)
    const quiereDesarmarme = fase === 'bloqueo' && !!(d.ataque && d.ataque.desarme) && d.ataque.desarme.lado !== ladoN;
    if(puedoTirarYo(lado)){
      if(campo === 'eva'){
        if(!opciones[d.id] && !opcionesFalla[d.id]) pedirOpciones(d);   // (si esta pestaña las calcula sola, ya quedan acá mismo)
        const ops = opciones[d.id];
        if(!ops && opcionesFalla[d.id]){
          cuerpo = `<div class="espera">No llegaron tus opciones de defensa (la ficha o las Acciones no respondieron).</div>${window.DUELO_MOTIVO ? `<div class="det">${_esc(window.DUELO_MOTIVO)}</div>` : ''}<button type="button" class="sec" data-reintentar-def>↻ Reintentar</button>
            <div class="duelo-man"><input type="number" min="1" data-manual="eva" placeholder="valor" value="${_esc(manual.eva || '')}"><select data-manual-modo>${selModoHtml(d)}</select><button type="button" class="sec" data-tirarpor="eva">🎲 Tirar a mano</button></div>`;
        }
        else if(!ops){ setTimeout(() => { if(actual && actual.id === d.id && actual.dato && !opciones[d.id]) dibujar(); }, 2000);   // vuelve a mirar hasta que lleguen
          cuerpo = '<div class="espera">cargando tus opciones de defensa… <span class="det">(la primera vez puede tardar unos segundos)</span></div>'; }
        else cuerpo = `<div class="det">Elegí cómo te defendés (antes de ver el PdG):</div><div class="duelo-opc">${ops.map((o, i) => /^🚫/.test(o.motivoNo || '') ? `<button type="button" class="no-puede" disabled title="${_esc(o.motivoNo.replace(/^🚫\s*/, ''))}"><span class="no-puede-txt">🚫 ${_esc((o.motivoNo.match(/^🚫\s*([^:]+)/) || [])[1] || 'No se puede')}</span>${_esc(o.etiqueta)}<small>${_esc(o.motivoNo.replace(/^🚫\s*[^:]+:\s*/, ''))}</small></button>` : `<button type="button" data-def="${i}"${o.motivoNo ? ' disabled' : ''}>${_esc(o.etiqueta)}${ayudaDefensa(o.modo === 'evasion' ? 'eva' : o.modo)}${o.lupa ? lupaDuelo(d.id + ':op' + i, (vistas[d.id + ':op' + i] = o.lupa)) : ''}${o.costo ? `<small>${o.costoTxt ? _esc(o.costoTxt) : _fmt(o.costo) + ' No2'}</small>` : ''}${(o.info || []).map(t => `<small class="duelo-info">${formulaModHtml(t)}</small>`).join('')}${o.motivoNo ? `<small>${_esc(o.motivoNo)}</small>` : ''}${o.reglaNo2 ? `<small class="duelo-info" style="color:#ffb3b3">⚖ La regla dice que no (en ${_fmt(o.reglaNo2.nitros)} No2): tocalo para decidir</small>` : ''}</button>`).join('')}</div>`;
      }else{
        const txt = campo === 'pdg' ? (d.hab ? `🎲 Tirar ${_esc(etqTira(d))}` : '🎲 Pagar y tirar PdG') : desarma ? `🎲 Tirar Desarmar (tu ${campo === 'fuerza' ? 'Fuerza del golpe' : 'Bloqueo'})`
          : dOp ? (campo === 'fuerza' ? '⚔ Pegar: pasar el bloqueo (Fuerza del golpe)' : '🛡 Bloquear el golpe')
          : quiereDesarmarme ? (campo === 'fuerza' ? '⚔ Pegar (contra el desarme)' : '🛡 Bloquear el desarme')
          : campo === 'fuerza' ? '🎲 Tirar Fuerza del golpe' : `🎲 Tirar Bloqueo${d.defensa && d.defensa.itemNombre ? ' · ' + _esc(d.defensa.itemNombre) : ''}`;
        cuerpo = `<button type="button" data-tirar="${campo}">${txt}${d.hab && campo === 'pdg' && d.hab.tira && d.hab.tira.formula ? ` · ${formulaModHtml(d.hab.tira.formula)}` : vistaBoton(d, campo)}${campo === 'bloqueo' ? ayudaDefensa('bloqueo') : ''}</button>${campo === 'pdg' && !d.hab ? costoAtaqueHtml(d) : ''}`;
      }
      // «Fulanito intenta desarmarte» / «…intenta quitarte el arma» (dueño, 2026-10-22): solo para que lo sepa; la tirada es la misma.
      if(quiereDesarmarme){
        const dsA = d.ataque.desarme, quien = dsA.quien || d[dsA.lado].nombre;
        const item = ladoN === 'defensor' ? ((d.defensa && d.defensa.itemNombre) || 'lo que tenés en la mano') : (d.ataque.armaNombre || 'tu arma');
        const titulo = ladoN === 'defensor' ? `🤺 ${quien} intenta desarmarte` : `🤺 ${quien} intenta quitarte el arma`;
        cuerpo = `<div class="duelo-desarme-aviso" style="margin:0 0 8px;padding:8px 10px;border:1px solid #ffd25a;border-radius:8px;background:rgba(255,210,90,.10);color:#ffd25a;font-weight:700">${_esc(titulo)}</div><div class="det" style="margin:-2px 0 8px">Si no ganás esta tirada, se te cae ${_esc(item)} (sale volando 2 casillas). La tirada es la de siempre: tu ${ladoN === 'defensor' ? 'Bloqueo' : 'Fuerza del golpe'}.</div>` + cuerpo;
        const kAv = d.id + ':desarme-aviso';
        if(!revelado[kAv]){ revelado[kAv] = true; _toast(titulo); }
      }
      // 🤺 Desarmar (dueño, 2026-10-22): no se declara en el turno; se elige acá, en el Bloqueo que sigue a un Parry ganado, EN VEZ de pegar
      // (quien ataca) o de bloquear (quien defiende, si paró con el arma). Quién puede y cuánto cuesta lo dice el mapa (js/62); el botón paga, marca y tira.
      if(dOp) cuerpo += `<div class="det" style="margin-top:8px">${campo === 'fuerza' ? 'o, en vez de pegar:' : 'o, en vez de bloquear:'}</div><button type="button" class="sec" data-desarmar="${campo}" title="${_esc(dOp.titulo || '')}">🤺 Desarmar a ${_esc(d[esAtq ? 'defensor' : 'atacante'].nombre)} · ${_esc(dOp.costo || '')}</button>`;
      else if(dOpApagado) cuerpo += `<div class="det" style="margin-top:8px">${campo === 'fuerza' ? 'o, en vez de pegar:' : 'o, en vez de bloquear:'}</div><button type="button" class="sec" disabled style="opacity:.5;cursor:not-allowed" title="Ahora no se puede: ${_esc(dOpApagado.apagado)}">🤺 Desarmar · ${_esc(dOpApagado.apagado)}</button>`;
      cuerpo += flashHtml(d, campo) + manualHtml(d, campo);
    }else if(puedoAMano(lado, d)){
      const selModo = campo === 'eva' ? `<select data-manual-modo>${selModoHtml(d)}</select>` : '';
      cuerpo = `<div class="espera duelo-nota">esperando que ${quien} tire…</div>
        <div class="duelo-man">${selModo}<input type="number" min="1" data-manual="${campo}" placeholder="valor" value="${_esc(manual[campo] || '')}"><button type="button" class="sec" data-tirarpor="${campo}">🎲 Tirar a mano</button></div>
        <div class="det">${soyGM() ? 'como GM, tirás por él' : 'tirás vos'}: escribí el valor del stat y se tira con dados</div>${manualHtml(d, campo)}`;
    }else{
      cuerpo = `<div class="espera duelo-nota">esperando que ${quien} tire…</div>`;
    }
    return `<div class="duelo-tiro"><div class="que">${_esc(etiqueta)} · ${quien}</div>${cuerpo}</div>`;
  }

  /* 🤺 El resultado de un desarme espera a su ruleta (2026-10-22, dueño: «si gana el desarme, el duelo se minimiza, se muestra la animación, el duelo
     se vuelve a ver, se muestra el resultado y aparece Terminar duelo»): mientras gira, el cuadro dice «🤺 …»; cuando la ruleta termina, el mapa
     llama a desarmeListo(id) y el cuadro vuelve con «¡DESARMADO!». Si la ruleta no llega (sin la pantalla del GM), a los 15 s se muestra igual. */
  const DESARME_ESPERA_MS = 15000, desarmeVisto = new Map(), desarmeHecho = new Set();
  // Antes de la ruleta, el cartel «Fulanito desarmó a Menganito» con Aceptar (`ataque.desarme.aceptado`), atacando o defendiendo (dueño, 2026-10-22).
  const desarmeEsperaAceptar = d => !!(d && d.ataque && d.ataque.desarme && !d.ataque.desarme.aceptado);
  function desarmePendiente(d){
    if(!d || d.estado !== 'resuelto' || d.resultado !== 'desarmado' || desarmeHecho.has(d.id)) return false;
    if(desarmeEsperaAceptar(d)) return true;   // sin plazo: espera el Aceptar
    const clave = d.id + (d.ataque.desarme.aceptado ? ':ok' : '');
    if(!desarmeVisto.has(clave)){
      desarmeVisto.set(clave, Date.now());
      setTimeout(() => { if(actual && actual.id === d.id) dibujar(); }, DESARME_ESPERA_MS + 100);
    }
    return Date.now() - desarmeVisto.get(clave) < DESARME_ESPERA_MS;
  }
  async function desarmeAceptar(id){
    try{ await col().doc(id).update({'ataque.desarme.aceptado': true}); }catch(err){ console.error('Desarmar: no se pudo aceptar', err); _toast('No se pudo: probá de nuevo'); }
  }
  function desarmeListo(id){
    desarmeHecho.add(id);
    abrir(id);
    if(actual && actual.id === id && actual.dato) dibujar();
  }
  // 🤺 El desarme en juego, dicho en el paso 3 (2026-10-22, dueño: «¿se vio en algún lado que la tirada es para un desarme?»).
  // ⚔ Contraataque antes del Bloqueo (dueño, 2026-11-11): la pregunta, en el lugar del paso del Bloqueo, mientras se decide.
  function contraPreHtml(d){
    const propio = esMio(d.defensor);
    if(!(propio || soyGM())) return `<div class="duelo-mini">⚔ ${_esc(d.defensor.nombre)} paró el golpe y está decidiendo si contraataca…</div>`;
    return `<div class="duelo-contra"><div class="duelo-nota" style="margin-bottom:8px">⚔ ${propio ? 'Paraste el golpe' : _esc(d.defensor.nombre) + ' paró el golpe'}${d.defensa.itemNombre ? ' con ' + _esc(d.defensa.itemNombre) : ''}: <b>¿${propio ? 'contraatacás' : 'contraataca'} a ${_esc(d.atacante.nombre)}?</b> Con el Contraataque no se tira el Bloqueo: el golpe queda parado del todo y ${propio ? 'contestás' : 'contesta'} con +2 a la Probabilidad de Golpe. Si no, sigue el Bloqueo.</div>`
      + `<button type="button" data-contrapre>Sí, contraatacar${propio ? '' : ' (por ' + _esc(d.defensor.nombre) + ')'}</button> <button type="button" class="sec" data-contrapre-no>No, tirar el Bloqueo</button></div>`;
  }
  function desarmeAvisoHtml(d){
    const ds = d.ataque && d.ataque.desarme;
    if(!ds) return '';
    const quien = ds.lado === 'atacante' ? d.atacante.nombre : d.defensor.nombre, victima = ds.lado === 'atacante' ? d.defensor.nombre : d.atacante.nombre;
    const pierde = ds.lado === 'atacante' ? ((d.defensa && d.defensa.itemNombre) || 'lo que tiene en la mano') : (d.ataque.armaNombre || 'su arma');
    return `<div class="det" style="margin:-2px 0 8px;color:#ffd25a">Si gana ${_esc(quien)}, a ${_esc(victima)} se le cae ${_esc(pierde)} (sale volando 2 casillas). Si no, lo de siempre.</div>`;
  }
  // Línea corta con quién ganó un par ya resuelto.
  function miniHtml(d, par){
    const info = par === 'contacto' ? d.contacto : d.bloq;
    if(!info) return '';
    const a = par === 'contacto' ? d.pdg : d.fuerza, b = par === 'contacto' ? d.eva : d.bloqueo;
    const [na, nb] = nombresPar(d, par);
    const gano = info.gana === 'atacante' ? na : nb;
    return `<div class="duelo-mini ${info.gana === 'atacante' ? 'r' : 'g'}">${a.total} contra ${b.total} · gana ${_esc(gano)}${info.desempate ? ' (desempate)' : ''}</div>`;
  }

  function empateHtml(d, esNuevo){
    const par = d.empate.par;
    const [na, nb, ta, tb] = nombresPar(d, par);
    const lados = [['atacante', d.atacante], ['defensor', d.defensor]].filter(([, l]) => puedoAMano(l, d));
    if(d.empate.ppt){   // ✊ eligieron piedra, papel o tijera (2026-10-30): se espera el juego
      vigilarPpt(d.id, d.empate.ppt);
      return `<div class="duelo-veredicto empate${esNuevo ? ' nuevo' : ''}"><div class="grande">⚖ ¡EMPATE!</div><div class="chico">${_esc(na)} ${ta.total} · ${_esc(nb)} ${tb.total} — se desempata con ✊ piedra, papel o tijera</div>
        <div class="chico">esperando que ${_esc(d.atacante.nombre)} y ${_esc(d.defensor.nombre)} jueguen…</div>
        <div class="duelo-par"><button type="button" data-ppt-ver="${_esc(d.empate.ppt)}">✊ Ver el juego</button></div></div>`;
    }
    const ppt = pptPosible(d);
    return `<div class="duelo-veredicto empate${esNuevo ? ' nuevo' : ''}"><div class="grande">⚖ ¡EMPATE!</div><div class="chico">${_esc(na)} ${ta.total} · ${_esc(nb)} ${tb.total} — las dos llevan «+» fijo (o ninguna): se desempata con par o impar${ppt ? ' o con piedra, papel o tijera' : ''}</div>
      ${lados.length ? lados.map(([q, l]) => `<div class="duelo-par"><span>${_esc(l.nombre)} (${q}) elige:</span><button type="button" data-par="${q}:par">Par</button><button type="button" data-par="${q}:impar">Impar</button>${ppt ? `<button type="button" data-ppt-elegir="${q}">✊ Piedra, papel o tijera</button>` : ''}</div>`).join('') : `<div class="chico">esperando que uno de los dos elija cómo desempatar…</div>`}
      <div class="chico">${ppt ? 'el primero que elige decide cómo se desempata: con par o impar se tira un dado y gana el que acierta; con piedra, papel o tijera juegan los dos' : 'el primero que elige decide: se tira un dado y gana el que acierta'}</div></div>`;
  }

  function veredictoHtml(d, esNuevo){
    const nuevo = esNuevo ? ' nuevo' : '';
    const motivos = [];
    [d.contacto, d.bloq].forEach((info, i) => {
      if(!info || !info.desempate) return;
      const par = i === 0 ? 'contacto' : 'bloqueo';
      const [na, nb, ta, tb] = nombresPar(d, par);
      const ganador = info.gana === 'atacante' ? d.atacante.nombre : d.defensor.nombre;
      if(info.desempate === 'mas1') motivos.push(`Se resolvió el empate (${_esc(par === 'contacto' ? 'contacto' : 'Bloqueo')}): gana ${_esc(ganador)} porque la otra tirada llevaba un «+» fijo y ella no.`);
      else if(info.desempate === 'empatePierde') motivos.push(`Empate: en ${_esc((d.hab && d.hab.nombre) || 'esta habilidad')} el empate lo gana ${_esc(ganador)}.`);
      else if(info.desempate === 'impulso') motivos.push(`Empate después del 💍 anillo: gana ${_esc(ganador)} (quien usa el anillo pierde los empates).`);
      else if(info.desempate === 'polilla') motivos.push(`Empate después de la 🦋 Polilla mística: gana ${_esc(ganador)} (quien usa la Polilla pierde los empates).`);
      else if(info.desempate === 'ppt') motivos.push(`Se resolvió el empate (${par === 'contacto' ? 'contacto' : 'Bloqueo'}) con ✊ piedra, papel o tijera: gana ${_esc(ganador)}.`);
      else if(info.moneda) motivos.push(`Se resolvió el empate (${par === 'contacto' ? 'contacto' : 'Bloqueo'}) con par o impar: ${_esc(info.moneda.quien === 'atacante' ? d.atacante.nombre : d.defensor.nombre)} eligió ${info.moneda.eleccion}, salió ${info.moneda.resultado} (${info.moneda.resultado % 2 === 0 ? 'par' : 'impar'}) → gana ${_esc(ganador)}.`);
    });
    const mot = motivos.map(t => `<div class="duelo-motivo">⚖ ${t}</div>`).join('');
    const item = d.defensa && d.defensa.itemNombre ? d.defensa.itemNombre : 'el objeto con el que bloqueó';
    const dgD = d.dano && d.dano.desgasteDur && d.dano.desgasteDur.nombre ? d.dano.desgasteDur : null;   // 🔧 «de N a N−1» (2026-11-11)
    const disparoParado = d.resultado === 'bloqueado' && !d.bloq && !(d.defensa && d.defensa.modo === 'parrydist') && typeof Combatiente !== 'undefined' && Combatiente.contraDisparo(d);
    const interceptado = d.resultado === 'bloqueado' && d.defensa && d.defensa.modo === 'parrydist';
    // Efecto que la skill no puede automatizar del todo (2026-09-27, pedido del dueño — "Pasos personalizados"
    // del 🎯): texto libre + la diferencia entre las dos tiradas, si hubo contienda, para resolverlo a mano.
    const efectoLibre = d.hab && d.hab.efectoLibre
      ? `<div class="duelo-motivo">✋ ${_esc(d.hab.efectoLibre)}${d.contacto ? ` <b>(diferencia: ${_fmt(Math.abs(_num(d.contacto.dif)))})</b>` : ''}</div>` : '';
    let caja;
    if(d.contacto && d.contacto.caido) caja = `<div class="duelo-veredicto fallo${nuevo}"><div class="grande">💀 CAÍDO</div><div class="chico">${_esc(d.defensor.nombre)} está caído: no esquiva y ${_esc((d.hab && d.hab.nombre) || 'el área')} no lo alcanza</div></div>`;   // 😵 (2026-11-14)
    else if(d.hab && d.hab.esquiva) caja = d.resultado === 'fallo' ? `<div class="duelo-veredicto fallo${nuevo}"><div class="grande">🏃 SALIÓ DEL ÁREA</div><div class="chico">${_esc(d.defensor.nombre)} esquivó: ${_esc(d.hab.nombre)} no le llega</div></div>`
      : `<div class="duelo-veredicto pego${nuevo}"><div class="grande">${d.hab.rayo ? '⚡' : d.hab.estalla ? (d.hab.estalla.icono || '💥') : d.hab.meteoro ? '☄' : '🌩'} SIGUE ADENTRO</div><div class="chico">${_esc(d.defensor.nombre)} queda en el área de ${_esc(d.hab.nombre)}</div></div>`;
    else if(d.hab && d.hab.soloTirada && !d.dano) caja = '';
    else if(d.hab && d.hab.soloTirada) caja = `<div class="duelo-veredicto pego${nuevo}"><div class="grande">${d.hab.dadosEstilo === 'fire' ? '🔥' : d.hab.rayo ? '⚡' : d.hab.estalla ? (d.hab.estalla.icono || '💥') : d.hab.meteoro ? '☄' : '🌩'} ${_fmt(d.dano.crudo)} ${_esc(String(d.hab.soloTirada.etq || '').toUpperCase())}</div><div class="chico">${_esc(d.hab.nombre)} de ${_esc(d.atacante.nombre)}</div></div>`;
    else if(esMordidaSang(d) && d.resultado === 'pego') caja = '';   // 🪱 (N25) ya lo dice su cartel, arriba
    else if(d.hab && d.resultado === 'pego' && d.hab.sinOposicion) caja = `<div class="duelo-veredicto pego${nuevo}"><div class="grande">✨ ${_esc(d.hab.nombre.toUpperCase())}</div><div class="chico">${_esc(d.atacante.nombre)} → ${_esc(d.defensor.nombre)} · ${d.hab.dano ? 'no se puede esquivar: el daño entra (si tiene resistencia, ya está restada)' : 'sin tirada de por medio: se aplica'}</div>${efectoLibre}</div>`;   // (cola 2026-11-23: decía «no hay nada que resistir» aunque la cuenta restaba la resistencia al fuego)
    else if(d.hab && d.resultado === 'pego' && d.contacto && d.contacto.resistioEstado) caja = `<div class="duelo-veredicto pego${nuevo}"><div class="grande">⚡ EL DAÑO ENTRA</div><div class="chico">${_esc(d.defensor.nombre)} resistió los estados de ${_esc(d.hab.nombre)} (${_esc(etqContra(d))}), pero no se esquiva: el daño pasa igual</div>${mot}${efectoLibre}</div>`;
    else if(d.hab && d.resultado === 'pego') caja = `<div class="duelo-veredicto pego${nuevo}"><div class="grande">✨ ¡FUNCIONÓ!</div><div class="chico">${_esc(d.hab.nombre)} de ${_esc(d.atacante.nombre)} venció la ${_esc(etqContra(d))} de ${_esc(d.defensor.nombre)}</div>${mot}${efectoLibre}</div>`;
    else if(d.hab && d.resultado === 'fallo') caja = `<div class="duelo-veredicto fallo${nuevo}"><div class="grande">🛡 SE RESISTIÓ</div><div class="chico">${_esc(d.defensor.nombre)} resistió ${_esc(d.hab.nombre)} (${_esc(etqContra(d))})</div>${mot}</div>`;
    else if(d.resultado === 'pego' && d.crit && d.crit.critico){
      const porParry = d.defensa && d.defensa.modo === 'parry';
      caja = `<div class="duelo-veredicto critico${nuevo}"><div class="chispas">✨ 💥 ✨</div><div class="grande">${d.crit.supercritico ? '¡SUPERCRÍTICO!' : '¡CRÍTICO!'}</div><div class="mult">×${d.crit.mult} · ${NOMBRE_MULT[d.crit.mult] || `${d.crit.supercritico} VEINTES NATURALES`}</div><div class="chico">${porParry ? 'El Parry no alcanzó y ' : ''}${d.crit.mult > 1 ? 'el golpe ignora la Defensa: todo el daño se multiplica y va derecho a la vida' : 'es crítico aunque el d20 no multiplique: el golpe ignora la Defensa y va derecho a la vida (daño ×1)'}</div>${mot}</div>`;
    }else if(d.resultado === 'pego'){
      const porParry = d.defensa && d.defensa.modo === 'parry';
      caja = `<div class="duelo-veredicto pego${nuevo}"><div class="grande">⚔ ¡PEGÓ!</div><div class="chico">${porParry ? 'El Parry no alcanzó: el golpe entra completo' : 'El golpe entra completo'}</div>${mot}</div>`;
    }else if(d.resultado === 'fallo' && d.crit && d.crit.soloCritico){
      caja = `<div class="duelo-veredicto fallo${nuevo}"><div class="grande">🎯 SIN CRÍTICO</div><div class="chico">Pegó, pero no fue crítico: ${_esc(d.ataque.habNombre || 'el disparo')} no hace nada (solo vale si es crítico)</div>${mot}</div>`;
    }else if(d.resultado === 'fallo' && d.defensa && d.defensa.contraPre === 'si'){
      caja = `<div class="duelo-veredicto bloqueado${nuevo}"><div class="grande">🛡 ¡PARADO!</div><div class="chico">${_esc(d.defensor.nombre)} paró el golpe${d.defensa.itemNombre ? ' con ' + _esc(d.defensa.itemNombre) : ''} y aprovecha para contestar: no hay Bloqueo y no recibe daño</div>${mot}</div>`;
    }else if(d.resultado === 'fallo'){
      caja = `<div class="duelo-veredicto fallo${nuevo}"><div class="grande">🛡 FALLÓ</div><div class="chico">${_esc(d.defensor.nombre)} lo esquivó</div>${mot}</div>`;
    }else if(interceptado){
      caja = `<div class="duelo-veredicto bloqueado${nuevo}"><div class="grande">🏹 ¡INTERCEPTADO!</div><div class="chico">${_esc(d.defensor.nombre)} lo paró con un disparo (Parry a distancia): el golpe queda anulado</div>${mot}</div>`;
    }else if(d.resultado === 'bloqueado' && disparoParado){
      // 🛡 La flecha quedó clavada (2026-11-11): el escudo pierde 1 de durabilidad (lo anota el mapa del GM en `defensa.clavada`).
      const cl = d.defensa && d.defensa.clavada;
      const clTxt = cl ? `<div class="duelo-motivo">🛡 La flecha quedó clavada: ${_esc(cl.nombre || 'el escudo')} pierde 1 punto de durabilidad${cl.antes !== undefined ? `: de ${_fmt(cl.antes)} a ${_fmt(cl.despues)} (de ${_fmt(cl.max)})` : ''}</div>` : '';
      caja = `<div class="duelo-veredicto bloqueado${nuevo}"><div class="grande">🛡 ¡PARADO!</div><div class="chico">${_esc(d.defensor.nombre)} paró el disparo con el escudo: queda anulado</div>${clTxt}${mot}</div>`;
    }else if(d.resultado === 'bloqueado'){
      const desFalloA = d.ataque && d.ataque.desarme && d.ataque.desarme.lado === 'atacante';   // 🤺 quiso desarmar atacando y no le salió (2026-10-22)
      caja = `<div class="duelo-veredicto bloqueado${nuevo}">${desFalloA ? `<div class="chico" style="color:#ffd25a;font-weight:700;margin-bottom:4px">🤺 ${_esc(d.atacante.nombre)} intentó desarmar a ${_esc(d.defensor.nombre)}, pero falló</div>` : ''}<div class="grande">🛡 ¡BLOQUEADO!</div><div class="chico">El golpe queda anulado</div>${mot}</div>`;
    }else if(d.resultado === 'desarmado'){
      const ds = (d.ataque && d.ataque.desarme) || {}, quien = ds.lado === 'atacante' ? d.atacante.nombre : d.defensor.nombre, otro = ds.lado === 'atacante' ? d.defensor.nombre : d.atacante.nombre;
      const obj = ds.lado === 'atacante' ? (d.defensa && d.defensa.itemNombre) || 'lo que tenía en la mano' : (d.ataque && d.ataque.armaNombre) || 'su arma';
      caja = `<div class="duelo-veredicto bloqueado${nuevo}"><div class="grande">🤺 ¡DESARMADO!</div><div class="chico">${_esc(quien)} le saca ${_esc(obj)} a ${_esc(otro)}: sale volando 2 casillas</div>${mot}</div>`;
    }else if(d.resultado === 'mitad'){
      const desFallo = d.ataque && d.ataque.desarme && d.ataque.desarme.lado === 'defensor';   // 🤺 quiso desarmar defendiendo y no le salió
      caja = `<div class="duelo-veredicto mitad${nuevo}">${desFallo ? `<div class="chico" style="color:#ffd25a;font-weight:700;margin-bottom:4px">🤺 ${_esc(d.defensor.nombre)} intentó desarmar a ${_esc(d.atacante.nombre)}, pero falló</div>` : ''}<div class="grande">⚠ PASA LA MITAD</div><div class="chico">${desFallo ? 'No bloqueó el golpe: ' : 'Paró el golpe pero no lo frenó del todo: '}pasa la mitad del daño (redondeada para arriba)</div>
        ${d.defensor.tipo !== 'creep' && !String(d.defensor.ref || '').includes('~') ? `<div class="duelo-motivo">🔧 ${_esc(dgD ? dgD.nombre : item)} pierde 1 punto de durabilidad${dgD ? `: de ${_fmt(dgD.antes)} a ${_fmt(dgD.despues)} (de ${_fmt(dgD.max)})` : ''}${d.dano && d.dano.desgaste ? ' <span style="font-weight:400">(ya se le descontó en su ficha · la Defensa no baja)</span>' : ''}</div>` : ''}${mot}</div>`;   // 🔧 solo los personajes tienen durabilidad (2026-11-11: a un creep le decía que perdía durabilidad)
    }else return '';
    // Contraataque (regla del dueño, 2026-10-01, P139): solo después de un Parry Y un Bloqueo exitosos — eso es «bloqueado». El paso
    // siguiente es una pregunta, Sí o No: con Sí se abre un duelo nuevo con los papeles al revés (quien defendía ataca). `contra`:
    // el id de ese duelo, 'no' si decidió no contraatacar, vacío mientras decide.
    // Un disparo parado con escudo no da contraataque (dueño, 2026-10-09): no hubo Bloqueo y el tirador está lejos.
    let contra = '';
    const faltaDodgeArco = !!(d.contacto && d.contacto.dodgeArco && !d.contacto.dodgeHecho);   // 🏹 con arco: primero el dodge roll
    if(contraPorPasiva(d) && !d.contra && !disparoParado && faltaDodgeArco)
      contra = `<div class="duelo-mini">🏹 Con el arco, para contraatacar ${esMio(d.defensor) ? 'primero hacé' : _esc(d.defensor.nombre) + ' primero hace'} el dodge roll: alejarse 1 casillero de ${_esc(d.atacante.nombre)} (pagando sus No2).</div>`;
    else if(contraPorPasiva(d) && !d.contra && !disparoParado){
      const propio = esMio(d.defensor);
      if(propio || soyGM()) contra = `<div class="duelo-contra"><div class="duelo-nota" style="margin-bottom:8px">⚔ ${propio ? 'Ganaste' : _esc(d.defensor.nombre) + ' ganó'} ${interceptado ? 'el Parry a distancia' : 'el Parry y el Bloqueo'}: <b>¿${propio ? 'contraatacás' : 'contraataca'} a ${_esc(d.atacante.nombre)}?</b> (Devolver gentileza)<br><span style="opacity:.8">Cuesta lo de un primer ataque con su arma y se abre un duelo nuevo con los papeles al revés.</span></div>`
        + `<button type="button" data-contra>Sí, contraatacar${propio ? '' : ' (por ' + _esc(d.defensor.nombre) + ')'}</button> <button type="button" class="sec" data-contra-no>No</button></div>`;
      else contra = `<div class="duelo-mini">⚔ ${_esc(d.defensor.nombre)} puede contraatacar: está decidiendo…</div>`;
    }
    else if(contraPorHab(d) && !d.contra && !faltaDodgeArco){   // (el creep, también tras ganar el Parry, 2026-10-27)
      // ⚔ Contraataque (Warrior, 2026-10-13, dueño): esquivó con la Evasión → puede contestar, si lo alcanza: 2 SP + el No2 de un primer ataque.
      const propio = esMio(d.defensor);
      if(!d.defensa.contraAlcanza && d.defensa.contraMotivo) contra = `<div class="duelo-mini">⚔ ${_esc(d.defensor.nombre)} no puede contraatacar: ${_esc(d.defensa.contraMotivo)}</div>`;
      else if(!d.defensa.contraAlcanza) contra = `<div class="duelo-mini">⚔ ${_esc(d.defensor.nombre)} esquivó, pero no alcanza a ${_esc(d.atacante.nombre)} para contraatacar (distancia ${_fmt(d.defensa.contraDist)}, su alcance ${_fmt(d.defensa.contraAlcance)})</div>`;
      else if(propio || soyGM()) contra = d.defensa.contraTiro ? `<div class="duelo-contra"><div class="duelo-nota" style="margin-bottom:8px">🏹 ${propio ? 'Interceptaste' : _esc(d.defensor.nombre) + ' interceptó'} el golpe: <b>¿${propio ? 'le disparás' : 'le dispara'} a ${_esc(d.atacante.nombre)}?</b> (Parry a distancia)<br><span style="opacity:.8">Ya está pago con la habilidad: solo el No2 de un disparo con ${_esc(d.defensa.itemNombre || 'su arma')}; se abre un duelo nuevo con los papeles al revés.</span></div>`
          + `<button type="button" data-contra>Sí, disparar${propio ? '' : ' (por ' + _esc(d.defensor.nombre) + ')'}</button> <button type="button" class="sec" data-contra-no>No</button></div>`
        : `<div class="duelo-contra"><div class="duelo-nota" style="margin-bottom:8px">⚔ ${d.resultado === 'mitad' ? _esc(d.defensor.nombre) + ' ganó el Parry' : propio ? 'Esquivaste' : _esc(d.defensor.nombre) + ' esquivó'}: <b>¿${propio ? 'contraatacás' : 'contraataca'} a ${_esc(d.atacante.nombre)}?</b> (Contraataque)<br><span style="opacity:.8">${d.defensor.tipo === 'creep' ? 'Cuesta su Contraataque (Flash: en turno ajeno, con SP el doble de SP; con turnos de espera, un 50 % más de espera)' : String(d.defensor.ref || '').includes('~') ? 'Cuesta su Contraataque (Flash en turno ajeno: con turnos de espera, un 50 % más de espera)' : 'Cuesta 2 SP'} y lo de un primer ataque con su arma; se abre un duelo nuevo con los papeles al revés.</span></div>`
        + `<button type="button" data-contra>Sí, contraatacar${propio ? '' : ' (por ' + _esc(d.defensor.nombre) + ')'}</button> <button type="button" class="sec" data-contra-no>No</button></div>`;
      else contra = `<div class="duelo-mini">⚔ ${_esc(d.defensor.nombre)} puede contraatacar: está decidiendo…</div>`;
    }
    else if(!d.hab && d.resultado === 'bloqueado' && d.defensa && d.defensa.contraPasivaNo && !d.contra && !disparoParado)   // ⚔ (2026-11-27)
      contra = `<div class="duelo-mini">⚔ ${_esc(d.defensor.nombre)} no puede contraatacar con Devolver gentileza: ${_esc(d.defensa.contraPasivaNo)}</div>`;
    else if(d.contra === 'no') contra = `<div class="duelo-mini">${_esc(d.defensor.nombre)} decidió no contraatacar</div>`;
    else if(d.contra) contra = `<div class="duelo-mini">⚔ ${_esc(d.defensor.nombre)} contraatacó: hay otro duelo abierto</div>`;
    return caja + contra;
  }

  const NOMBRE_MULT = {1: 'SIN MULTIPLICADOR', 2: 'DOBLE DAÑO', 3: 'TRIPLE DAÑO', 4: 'CUÁDRUPLE DAÑO'};
  // El NIVEL del crítico (cuántos d20 se tiran) da el título antes de tirar: 1 = crítico, 2 = doble crítico, 3 = triple crítico… Después de tirar, el mejor d20 da el multiplicador del DAÑO (doble daño, triple daño…).
  const tituloNivel = n => n <= 1 ? '¡ES CRÍTICO!' : n === 2 ? '¡ES DOBLE CRÍTICO!' : n === 3 ? '¡ES TRIPLE CRÍTICO!' : n === 4 ? '¡ES CUÁDRUPLE CRÍTICO!' : `¡ES CRÍTICO DE NIVEL ${n}!`;

  // Paso 6 · Efectos del golpe: cada efecto es un momento propio (dado a la vista, «funcionó», «Aplicar»).
  // 😈 El cartel de la pausa de Enyetar (P363 A), con la salida a mano «▶ Seguir sin la yeta» para el GM y para quien la echó.
  // 😈 El cartel de la pausa (P363 A; para todo lo de la fila desde A2), con la salida a mano «▶ Seguir» para el GM y para quien la puso.
  // A3 (dueño, 2026-11-27: «ensamblar la tirada del enyetar dentro del mismo duelo, no tener que minimizar un menú para abrir otro»): la maldición
  // (PdG.Esp de quien la echa contra Res.Esp del dueño de la tirada) se tira ACÁ, como un paso más, con sus botones de siempre; su duelo no tiene
  // cuadro propio (`yetaHijoDe` / `yetaPadreDe`).
  function yetaHtml(d){
    const y = (d.ataque && d.ataque.yeta) || {}, P = pausaInfo(y), tipo = yetaTipo(d);
    const puedo = soyGM() || (y.uid && y.uid === yo());
    const quien = _esc(y.porNombre || 'Alguien'), aQuien = _esc(y.aNombre || 'su rival'), etq = _esc(y.etq || 'tirada');
    let chico, sub = '';
    if(tipo === 'enyetar' && y.deshacer){   // ↩ parte B: sobre el último duelo terminado
      chico = `Sobre su ${etq}, en este duelo que ya terminó. Primero la maldición: PdG.Esp de ${quien} contra Res.Esp de ${aQuien}. Si gana, se deshace lo que dejó este duelo${y.deshacer.modo === 'mano' ? ' (a mano: no se toca la vida ni los estados)' : ' (la vida, los estados…)'} y ${aQuien} repite su ${etq} y se queda con la peor; después se vuelve a resolver. Si no, queda como estaba.`;
      sub = yetaSubHtml(d, y);
    }
    else if(tipo === 'enyetar' && y.repetir){   // 🎲 la maldición entró: el dueño de la tirada la repite con su botón (2026-12-18)
      const lado = d[y.lado], mio = esMio(lado);
      chico = `¡La maldición entró! ${aQuien} tiene que volver a tirar su ${etq} y quedarse con la peor.`;
      sub = (mio || soyGM()) ? `<div style="margin-top:12px"><button type="button" data-yeta-repetir>${mio ? `🎲 Tirar ${etq}` : `🎲 Tirar ${etq} por ${aQuien}`}</button></div>`
        : `<div class="duelo-nota">Esperando que ${aQuien} vuelva a tirar…</div>`;
    }
    else if(tipo === 'enyetar'){
      chico = `Sobre su ${etq}, que queda congelada hasta que se resuelva. Primero la maldición: PdG.Esp de ${quien} contra Res.Esp de ${aQuien}. Si gana, ${aQuien} repite su ${etq} y se queda con la peor; si no, el duelo sigue como estaba.`;
      sub = yetaSubHtml(d, y);
    }
    else if((tipo === 'reroll' || tipo === 'moneda') && y.deshacer){   // ↩ Enyetar C: el Golpe de suerte o la moneda sobre el último duelo terminado
      const a = y.deshacer.modo === 'mano' ? ' (a mano: no se toca la vida ni los estados)' : ' (la vida, los estados…)';
      chico = tipo === 'reroll'
        ? `Sobre la ${etq} de ${aQuien}, en este duelo que ya terminó. ${y.listo ? 'Ya se pagó: se' : `Cuando ${quien} lo pague, se`} deshace lo que dejó este duelo${a}, ${aQuien} repite su ${etq} y se queda con la mejor; después se vuelve a resolver.`
        : `Sobre su ${etq}, en este duelo que ya terminó. ${y.listo ? 'Ya la usó: se' : 'Cuando la use, se'} deshace lo que dejó este duelo${a} y ${quien} vuelve a tirar su ${etq} (vale la segunda); después se vuelve a resolver.`;
    }
    else if(tipo === 'maldeojo') chico = y.echado ? `${aQuien} tiene que volver a tirar su ${etq} y quedarse con la peor (le llegó el cartel). El duelo espera.` : `Sobre su ${etq}, que queda congelada. El duelo espera.`;
    else if(tipo === 'empower') chico = `+3 a ${aQuien} para su próxima tirada. El duelo espera a que se pague.`;
    else chico = `Sobre ${['moneda', 'polilla', 'impulso'].includes(tipo) ? 'su' : 'la'} ${etq}${['moneda', 'polilla', 'impulso'].includes(tipo) ? '' : ` de ${aQuien}`}. El duelo espera a que se resuelva.`;
    const seguir = tipo === 'enyetar' ? '▶ Seguir sin la yeta' : `▶ Seguir sin ${P.que}`;
    return `<div class="duelo-veredicto mitad duelo-yeta"><div class="grande">${P.icono} ${quien} ${_esc(P.hace)} ${aQuien}…</div>
      <div class="chico">${chico}</div>${sub}
      ${puedo ? `<div style="margin-top:12px"><button type="button" class="sec" data-yeta-seguir title="Por si se trabó: el duelo sigue como estaba">${seguir}</button></div>` : ''}</div>`;
  }
  // El duelo de la maldición de una pausa de Enyetar (o null), y al revés: el duelo en pausa al que pertenece un duelo de maldición.
  const yetaHijoDe = d => enYeta(d) && yetaTipo(d) === 'enyetar' ? dueloDeLaYeta(d.ataque.yeta, todosDuelos, d.id) : null;
  function yetaPadreDe(h){
    if(!h || !esDueloYeta(h)) return null;
    return todosDuelos.find(d => d.id !== h.id && enYeta(d) && yetaTipo(d) === 'enyetar' && d.ataque.yeta.por === String((h.atacante || {}).tokenId)
      && d.ataque.yeta.a === String((h.defensor || {}).tokenId) && (!msDe(h.creado) || !msDe(d.ataque.yeta.desde) || msDe(h.creado) >= msDe(d.ataque.yeta.desde) - 1000)) || null;
  }
  // Los duelos de maldición que ya terminaron adentro de otro (quedan en el `yetaHist` de su duelo): tampoco tienen botón propio.
  function yetaHijosCerrados(){
    const s = new Set();
    todosDuelos.forEach(d => ((d.ataque && d.ataque.yetaHist) || []).forEach(h => { if(h && h.hijo) s.add(String(h.hijo)); }));
    return s;
  }
  const esHijoDeYeta = h => !!h && esDueloYeta(h) && (!!yetaPadreDe(h) || yetaHijosCerrados().has(h.id));
  // Los botones del paso de la maldición llevan otros nombres (data-y…) para que no se mezclen con los del duelo de afuera.
  const renombrarSub = html => String(html || '').replace(/data-(tirar|def|tirarpor|mtg|musar|flash|reintentar-def|par|ppt-elegir)=/g, 'data-y$1=').replace(/data-reintentar-def(?=[ >])/g, 'data-yreintentar-def');
  function yetaSubHtml(d, y){
    const h = yetaHijoDe(d);
    if(!h){
      const mia = y.uid && y.uid === yo();
      return `<div class="duelo-yeta-sub"><div class="duelo-nota">${mia ? '😈 Confirmá la maldición en el cartel (¿es tu turno?): después se tira acá mismo.' : `esperando que ${_esc(y.porNombre || 'quien la echa')} eche la maldición…`}</div></div>`;
    }
    const tit = `<h5>😈 La maldición: ${_esc(etqTira(h))} de ${_esc(h.atacante.nombre)} contra ${_esc(etqContra(h))} de ${_esc(h.defensor.nombre)}</h5>`;
    const listo = !!(h.pdg && h.eva), k = h.id + ':ycont';
    if(!listo) delete revelado[k];
    if(listo && !revelado[k]){
      revelado[k] = 'espera';
      esperarDados(() => { revelado[k] = true; if(actual && actual.dato && actual.dato.id === d.id) dibujar(); });
    }
    if(listo && revelado[k] === 'espera') return `<div class="duelo-yeta-sub" data-ysub="${_esc(h.id)}">${tit}<div class="duelo-nota">🎲 tiraron los dos…</div></div>`;
    let res = '';
    if(h.estado === 'empate' && h.empate) res = empateHtml(h, false);
    else if(h.contacto && h.contacto.gana === 'atacante') res = `<div class="duelo-mini r">😈 ¡La maldición entra! ${_esc(h.defensor.nombre)} tiene que volver a tirar su ${_esc(y.etq || 'tirada')} y quedarse con la peor.</div>`;
    else if(h.contacto && h.contacto.gana) res = `<div class="duelo-mini g">✘ ${_esc(h.defensor.nombre)} resistió la maldición: el duelo sigue como estaba.</div>`;
    else if(h.estado === 'cancelado') res = '<div class="duelo-mini g">Se canceló la maldición.</div>';
    const nuevo = listo && revelado[k] === true && !revelado[k + ':visto'];
    if(listo) revelado[k + ':visto'] = true;
    return `<div class="duelo-yeta-sub" data-ysub="${_esc(h.id)}">${tit}<div class="duelo-tiros">${renombrarSub(cajaHtml(h, 'pdg', 'eva', nuevo) + cajaHtml(h, 'eva', 'pdg', nuevo))}</div>${renombrarSub(res)}</div>`;
  }
  // Los botones del paso de la maldición (los mismos que los del duelo, contra el duelo de la maldición).
  function yetaSubConectar(f){
    const caja = f.querySelector('[data-ysub]');
    if(!caja) return;
    const h = todosDuelos.find(x => x.id === caja.dataset.ysub);
    if(!h) return;
    caja.querySelectorAll('[data-ytirar]').forEach(b => b.onclick = () => {
      const campo = b.dataset.ytirar;
      b.disabled = true; b.textContent = 'Tirando…';
      enviar(campo === 'pdg' ? h.atacante : h.defensor, {tipo: 'duelo-tirar', id: h.id, campo, flash: flashSel[h.id + ':' + campo] || ''});
      setTimeout(() => { if(actual && actual.dato) dibujar(); }, 8000);
    });
    caja.querySelectorAll('[data-ydef]').forEach(b => b.onclick = () => {
      const o = (opciones[h.id] || [])[Number(b.dataset.ydef)];
      if(!o) return;
      caja.querySelectorAll('[data-ydef]').forEach(x => x.disabled = true);
      enviar(h.defensor, {tipo: 'duelo-tirar', id: h.id, campo: 'eva', modo: o.modo, itemId: o.itemId || '', flash: flashSel[h.id + ':eva'] || ''});
      setTimeout(() => { if(actual && actual.dato){ opcionesPedidas.delete(h.id); dibujar(); } }, 8000);
    });
    caja.querySelectorAll('[data-yflash]').forEach(b => b.onclick = () => { const [campo, habId] = b.dataset.yflash.split(':'), kk = h.id + ':' + campo; flashSel[kk] = flashSel[kk] === habId ? '' : habId; dibujar(); });
    caja.querySelectorAll('[data-ytirarpor]').forEach(b => b.onclick = () => tirarPorAusente(h, b.dataset.ytirarpor, caja));
    caja.querySelectorAll('[data-ymtg]').forEach(c => c.onchange = () => { const kk = h.id + ':' + c.dataset.ymtg; if(c.checked) manualAbierto.add(kk); else manualAbierto.delete(kk); dibujar(); });
    caja.querySelectorAll('[data-ymusar]').forEach(b => b.onclick = () => usarManual(h, b.dataset.ymusar, caja));
    const brd = caja.querySelector('[data-yreintentar-def]');
    if(brd) brd.onclick = () => { opcionesPedidas.delete(h.id); delete opcionesFalla[h.id]; delete opciones[h.id]; dibujar(); };
    caja.querySelectorAll('[data-ypar]').forEach(b => b.onclick = () => { const [q, e] = b.dataset.ypar.split(':'); caja.querySelectorAll('[data-ypar]').forEach(x => x.disabled = true); elegirParidad(h.id, q, e).catch(err => { console.error(err); _toast('No se pudo tirar el desempate'); }); });
    caja.querySelectorAll('[data-yppt-elegir]').forEach(b => b.onclick = () => { b.disabled = true; elegirPpt(h.id).catch(err => console.error(err)); });
  }
  /* 😈 La maldición ganó: quien la echó pide aplicar su efecto («Enyetar» → la pantalla del GM repite la tirada en este duelo), sin tener que abrir el
     duelo de la maldición (no tiene cuadro propio). Una vez por duelo; si esta pantalla no es la de quien la echó, no hace nada. */
  const yetaAplicando = new Set();
  function yetaAplicarHijo(h){
    if(!h || h.fase !== 'efectos' || yetaAplicando.has(h.id) || !(esMio(h.atacante) || (soyGM() && h.atacante.tipo === 'creep' && !h.atacante.control))) return;
    const i = (h.efectos || []).findIndex(e => e && /^(enyetar|mal de ojo)$/i.test(String(e.nombre || '').trim()) && !e.aplicado && !e.aplicar && (siempreEf(e) || (e.res && e.res.exito)));
    if(i < 0) return;
    yetaAplicando.add(h.id);
    marcarEfecto(h.id, i, {aplicar: 'pedido-lados'}).catch(err => { console.error('Enyetar: no se pudo pedir la repetición', err); yetaAplicando.delete(h.id); });
  }
  /* ⏱ Qué pasó con la última pausa (A3, dueño: «avisando lo que pasó para que no sea confuso», en el cuadro del duelo y no solo en la Mesa): un cartel chico
     durante un minuto y medio después de que terminó. */
  const YETA_AVISO_MS = 90 * 1000;
  function yetaAvisoTxt(h){
    const P = PAUSA_TIPOS[h.tipo] || PAUSA_TIPOS.enyetar, quien = h.porNombre || 'Alguien', a = h.aNombre || 'el rival', etq = h.etq || 'tirada';
    if(h.resultado === 'tiempo') return `${P.icono} ${quien} no llegó a usar ${P.que} a tiempo (60 s): el duelo siguió solo, como estaba.`;
    if(h.resultado === 'perdio') return `${P.icono} ${a} resistió la maldición de ${quien}: su ${etq} quedó como estaba.`;
    if(h.resultado === 'gano'){
      if(h.tipo === 'empower') return `💪 ${quien} le dio Empower a ${a}: +3 a su próxima tirada.`;
      if(h.tipo === 'moneda') return `🪙 ${quien} ${h.motivo || 'usó un Re-roll'}: vuelve a tirar su ${etq}.${h.deshacer ? ' ↩ Se deshizo lo que había dejado el duelo y se vuelve a resolver (en la Mesa, lo que quedó para revisar a mano).' : ''}`;
      const num = h.ahora !== undefined ? `: ${_fmt(h.antes)} → queda ${_fmt(h.ahora)}` : '';
      if(h.tipo === 'impulso') return `💍 ${quien} ${h.motivo || 'usó su anillo'} en su ${etq}${num}.`;
      return h.tipo === 'polilla' ? `🦋 ${quien} usó la Polilla mística en su ${etq}${num}.` : `${P.icono} ${a} repitió su ${etq}${h.ahora !== undefined ? `: ${_fmt(h.antes)} y ${_fmt(h.nueva)} → queda ${_fmt(h.ahora)}` : ''}.${h.deshacer ? ' ↩ Se deshizo lo que había dejado el duelo y se vuelve a resolver (en la Mesa, lo que quedó para revisar a mano).' : ''}`;
    }
    return `${P.icono} El duelo siguió sin ${P.que}${h.motivo ? ': ' + h.motivo : ''}.`;
  }
  function yetaAvisoHtml(d){
    if(enYeta(d)) return '';
    const hs = (d.ataque && d.ataque.yetaHist) || [], h = hs[hs.length - 1];
    if(!h || !h.cuando || Date.now() - _num(h.cuando) > YETA_AVISO_MS) return '';
    const k = d.id + ':yaviso:' + h.cuando;
    if(!revelado[k]){ revelado[k] = true; setTimeout(() => { if(actual && actual.dato && actual.dato.id === d.id) dibujar(); }, YETA_AVISO_MS + 500); }
    return `<div class="duelo-yeta-aviso${h.resultado === 'tiempo' ? ' tiempo' : ''}">${_esc(yetaAvisoTxt(h))}</div>`;
  }
  function efectosHtml(d){
    const efs = d.efectos || [];
    // Efecto personalizado (2026-09-27, pedido del dueño — mismo criterio que `efectoLibre` en el veredicto):
    // texto libre, sin tirada ni botón «Aplicar», se muestra igual haya o no efectos automáticos.
    const nota = (d.hab && d.hab.efectosNota) || (d.ataque && d.ataque.efectosNota) || '';
    // ⚡ Critical Matters (2026-09-29, pedido del dueño — Lisiar): el texto libre de "si es crítico" solo se
    // muestra cuando el golpe SALIÓ crítico — d.crit ya está resuelto a esta altura (se evalúa antes del daño).
    const notaCritico = (d.crit && d.crit.critico && d.ataque && d.ataque.critico && d.ataque.critico.efectosNota) || '';
    // «Se resiste con» a mano (2026-09-28): la habilidad tira igual pero no hay stat automático que la resista.
    const contraOtro = (d.hab && d.hab.contraOtro) || '';
    if(!efs.length && !nota && !notaCritico && !contraOtro) return '';
    const puedeAtq = esMio(d.atacante) || soyGM() || porOcultoAtq(d);
    // El tablero de los dados (2026-10-04): una fila por efecto que se tira — su dado, con qué número funciona y qué salió.
    const conDado = efs.map((ef, i) => [ef, i]).filter(([ef]) => !siempreEf(ef));
    const faltan = efs.filter(ef => !ef.res && !ef.omitido && necesitaTiradaEf(ef));
    const fila = ([ef, i]) => {
      const clave = d.id + ':efd' + i, nuevo = ef.res && !revelado[clave];
      if(ef.res) revelado[clave] = true;
      const desde = ef.caras - ef.exitos + 1;
      const dadoTxt = ef.res && ef.res.manual ? '✍' : ef.res ? _fmt(ef.res.dado) : '';   // ✍ elegido a mano
      const res = ef.omitido ? `<span class="no">no entra</span>` : !ef.res ? '<span class="espera">—</span>'
        : ef.res.exito ? `<b class="duelo-dado ok${nuevo ? ' nuevo' : ''}">${dadoTxt}</b> <span class="ok duelo-funciono${nuevo ? ' nuevo' : ''}">${ef.res.txt ? '→ ' + _esc(ef.res.txt) : '¡FUNCIONÓ!'}</span>`
        : `<b class="duelo-dado${nuevo ? ' nuevo' : ''}">${dadoTxt}</b> <span class="no">✘ no funcionó</span>`;
      return `<tr><td>🎲 d${_fmt(ef.caras)}</td><td><b>${nombreEfGlo(ef.nombre)}</b> <span class="hint">${pctEf(ef)} %</span></td><td>${desde === ef.caras ? _fmt(desde) : `${_fmt(desde)}–${_fmt(ef.caras)}`}</td><td>${res}</td></tr>`;
    };
    // Mientras el daño espera su «💔 Aplicar el daño» (fase 'dano'), los efectos no se pueden tirar todavía: antes los botones se veían y no
    // hacían nada (2026-10-20, probado en el mapa). Se avisa en su lugar.
    const esperaDano = d.fase === 'dano' && faltan.length;
    const tablero = conDado.length ? `<div class="duelo-ef duelo-ef-tablero"><table><thead><tr><th>Dado</th><th>Efecto</th><th>Funciona con</th><th>Salió</th></tr></thead><tbody>${conDado.map(fila).join('')}</tbody></table>
      ${esperaDano ? `<div class="espera duelo-nota">Primero se aplica el daño (💔 arriba); después se tiran los efectos.</div>` : faltan.length ? (puedeAtq ? `<button type="button" data-ef-tirar-todos>🎲 Tirar ${faltan.length === 1 ? 'el efecto' : 'los efectos'} (${faltan.map(ef => siempreEf(ef) ? _esc(ef.dado) : '1d' + _fmt(ef.caras)).join(' · ')})</button>`
        : `<div class="espera duelo-nota">esperando que ${_esc(d.atacante.nombre)} tire los efectos…</div>`) : ''}${faltan.length && puedeAtq && !esperaDano ? manualEfectosHtml(d, efs) : ''}</div>` : '';
    const cards = efs.map((ef, i) => {
      if(!siempreEf(ef) && !(ef.res && ef.res.exito && !ef.omitido && !ef.aplicado) && !ef.aplicado) return '';   // en el tablero: sin tirar, falló o no entra
      const clave = d.id + ':ef' + i;
      const nuevo = ef.res && !revelado[clave];
      if(ef.res) revelado[clave] = true;
      const prob = siempreEf(ef) ? 'siempre' : `${pctEf(ef)} % (${ef.exitos > 1 ? (ef.caras - ef.exitos + 1) + '–' : ''}${ef.caras} en d${ef.caras})`;   // «17 % (6 en d6)»
      const spec = specDeEfecto(ef);
      let estado;
      if(ef.omitido) estado = `<div class="duelo-ef-res no">✘ No entra: ${_esc(ef.motivo || 'el golpe no hizo daño')}</div>`;
      else if(ef.aplicado && ef.sinEfecto) estado = `<div class="duelo-ef-res no">✘ Sin efecto${ef.nota ? ' · ' + _esc(ef.nota) : ''}</div>`;   // (Rompe armadura a quien no tiene armadura, 2026-10-29)
      else if(ef.aplicado) estado = `<div class="duelo-ef-res ok">✔ Aplicado${ef.nota ? ' · ' + _esc(ef.nota) : ''}</div>`;
      else if(ef.res && !ef.res.exito) estado = `<div class="duelo-ef-res no${nuevo ? ' nuevo' : ''}">✘ No funcionó <span>(${ef.res.manual ? '✍ a mano' : `salió ${_fmt(ef.res.dado)} en 1d${_fmt(ef.caras)}`})</span></div>`;
      else if(ef.res || (!necesitaTiradaEf(ef) && siempreEf(ef))){
        const cab = ef.res ? `<div class="duelo-ef-res ok${nuevo ? ' nuevo' : ''}">✔ ${ef.res.txt ? '→ ' + _esc(ef.res.txt) : '¡FUNCIONÓ!'} ${siempreEf(ef) ? '' : `<span>(${ef.res.manual ? '✍ a mano' : `salió ${_fmt(ef.res.dado)} en 1d${_fmt(ef.caras)}`})</span>`}${ef.res && ef.res.extra ? ` <span>· ${_esc(ef.dado)} = <b>${_fmt(ef.res.extra.total)}</b></span>` : ''}</div>` : `<div class="duelo-ef-res ok">Entra siempre</div>`;
        let acc;
        if(ef.aplicar === 'pedido' || ef.aplicar === 'pedido-gm' || ef.aplicar === 'pedido-mapa' || ef.aplicar === 'pedido-lados' || ef.aplicar === 'en-curso') acc = `<div class="duelo-nota">Aplicando sobre ${_esc(spec && spec.nombre === 'Desafiante' ? d.atacante.nombre : d.defensor.nombre)}…</div>`;
        else if(!puedeAtq) acc = `<div class="duelo-nota">esperando que ${_esc(d.atacante.nombre)} lo aplique…</div>`;
        // ⏳ Mientras el daño no termina de aplicarse (fase 'dano'), el pedido no entra (marcarEfecto solo lo toma en 'efectos'): antes el botón
        // ya estaba y apretarlo no hacía nada (2026-12-08, prueba del Mordisco del Murciélago desde la pantalla del GM). Ahora espera al daño.
        else if(d.fase !== 'efectos') acc = `<div class="duelo-nota">⏳ Se aplica cuando termine de aplicarse el daño…</div>`;
        else if(spec){
          // Los stacks de más que suma quien atacó (Guantes del envenenador, 2026-10-05): el botón ya dice cuántos van a llegar.
          let extra = 0;
          try{ extra = cfgEscuchar.stacksExtra ? Math.max(0, Math.round(_num(cfgEscuchar.stacksExtra(d, spec)))) : 0; }catch(err){ extra = 0; }
          const pre = ((typeof EstadosAplicar !== 'undefined' && EstadosAplicar.DEBUFFS) || []).find(x => x.nombre === spec.nombre) || {};
          const base = Math.max(1, _num(spec.stacks) || _num(pre.stacks) || 1);
          let curaExtra = 0;   // 💚 Manos de curandero (2026-11-06): el botón ya dice la cura con lo suyo
          const regen = !spec.cura && (_num(spec.hp) > 0 || _num(spec.hpTurno) > 0);   // (una cura por turno: el Bálsamo)
          try{ curaExtra = (spec.cura || regen) && cfgEscuchar.curaExtra ? Math.max(0, Math.round(_num(cfgEscuchar.curaExtra(d, spec)))) : 0; }catch(err){ curaExtra = 0; }
          const txt = extra ? `${spec.nombre} ×${base + extra} (${base} + ${extra} del envenenador)` : curaExtra && spec.cura ? `Curación de ${spec.cura} + ${curaExtra} HP (Manos de curandero)`
            : curaExtra ? `${EstadosAplicarTexto(spec, ef)} + ${curaExtra} por turno de Manos de curandero` : EstadosAplicarTexto(spec, ef);
          const quien = spec.nombre === 'Desafiante' ? d.atacante.nombre : d.defensor.nombre;   // 😤 el Desafiante es de quien provoca (2026-10-27)
          acc = `<button type="button" data-ef-aplicar="${i}">✔ Aplicar ${_esc(txt)} sobre ${_esc(quien)}</button>`;
        }
        else acc = `<div class="duelo-nota">✋ A mano: ${_esc(ef.detalle || 'aplicalo vos, no hay un estado automático para este efecto')}</div><button type="button" data-ef-mano="${i}">Listo, lo apliqué a mano</button>`;
        estado = cab + acc;
      }
      else if(puedeAtq && !conDado.length) estado = `<button type="button" data-ef-tirar="${i}">🎲 Tirar ${siempreEf(ef) ? _esc(ef.dado) : '1d' + _fmt(ef.caras)}</button><div class="duelo-nota">${siempreEf(ef) ? '' : 'de ' + _fmt(ef.caras - ef.exitos + 1) + (ef.exitos > 1 ? ' a ' + _fmt(ef.caras) : '') + ' funciona · '}${ef.requiereDano ? 'necesita que el golpe haga daño' : 'entra aunque no pase el daño'}</div>`;
      else estado = `<div class="espera duelo-nota">esperando que ${_esc(d.atacante.nombre)} tire…</div>`;
      return `<div class="duelo-ef"><div class="duelo-ef-top"><b>${nombreEfGlo(ef.nombre)}</b><span class="duelo-ef-prob">${_esc(prob)}</span></div>${ef.detalle ? `<div class="duelo-nota">${_esc(ef.detalle)}</div>` : ''}${estado}</div>`;
    }).join('');
    const contraCard = contraOtro ? `<div class="duelo-ef"><div class="duelo-nota">✋ Se resiste con: ${_esc(contraOtro)}</div></div>` : '';
    const notaCard = contraCard + (nota ? `<div class="duelo-ef"><div class="duelo-nota">✋ <b>A mano:</b> ${_esc(nota)}</div></div>` : '')
      + (notaCritico ? `<div class="duelo-ef"><div class="duelo-nota">⚡ Crítico: ${_esc(notaCritico)}</div></div>` : '');
    const pendiente = d.fase === 'efectos' && efs.length;
    return `<div class="duelo-paso"><h4><span class="n">${d.hab ? (d.hab.sinOposicion ? 2 : d.hab.dano ? 4 : 3) : 6}</span>${d.hab ? 'Efectos de la habilidad' : 'Efectos del golpe'}</h4>${notaCard}${tablero}${cards}${pendiente && puedeAtq ? '<div class="duelo-pie" style="margin-top:8px"><button type="button" class="sec" data-ef-terminar>Terminar sin resolver los que faltan</button></div>' : ''}</div>`;
  }
  /* ¿A nombre de quién va a la Mesa la tirada de un lado del duelo? (2026-11-03: la publica la pantalla del que tira segundo; la PdG de un creep
     salía con el nombre de la cuenta del jugador que defendía, «Jugador 1»). Un creep va como las de GM Tools (rojo); un personaje, con su nombre. */
  /* Un personaje de otro (2026-11-03, dueño: salía «Prueba Uno (Jugador 2)»: el nombre de la cuenta de quien publica): va con el nombre de su dueño
     si esta pantalla lo conoce (el mapa: `miembros`); si no, sin la cuenta entre paréntesis (jugador = el personaje), nunca con la ajena. */
  const jugadorDeLado = l => {
    if(!l || !l.uid || typeof fbUsuario === 'undefined' || !fbUsuario || l.uid === fbUsuario.uid) return {};
    try{ const m = typeof miembros !== 'undefined' && miembros && miembros.get ? miembros.get(l.uid) : null; if(m && m.nombre) return {jugador: String(m.nombre)}; }catch(e){}
    return {jugador: String(l.nombre)};
  };
  /* Un creep (2026-11-03, prueba de humo: salía «Escudero (Jugador 1)» cuando la publicaba la pantalla del jugador): con la cuenta del GM entre
     paréntesis, como las tiradas de GM Tools; si esta pantalla no la conoce, sin cuenta. */
  const jugadorGM = () => {
    if(typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm) return {};
    try{ const m = typeof miembros !== 'undefined' && miembros && miembros.values ? [...miembros.values()].find(x => x && x.gm) : null; if(m && m.nombre) return {jugador: String(m.nombre)}; }catch(e){}
    return null;
  };
  const quienDeLado = l => !l || !l.nombre ? {} : l.tipo === 'creep' ? {quien: String(l.nombre), desde: 'gm', ...(jugadorGM() || {jugador: String(l.nombre)})} : {quien: String(l.nombre), ...jugadorDeLado(l)};
  // 📖 El nombre del efecto con su globo al pasar el mouse, si el glosario lo conoce (dueño, 2026-12-22: «el estado debería tener hover»).
  const nombreEfGlo = n => {
    try{ if(typeof Glosario !== 'undefined' && Glosario.def && Glosario.def(n)) return `<span class="glo" tabindex="0" data-glo="${_esc(Glosario.def(n).titulo)}">${_esc(n)}</span>`; }catch(e){}
    return _esc(n);
  };
  const EstadosAplicarTexto = (spec, ef) => spec.cura ? `Curación de ${spec.cura} HP` : (typeof EstadosAplicar !== 'undefined' ? EstadosAplicar.texto(spec) : spec.nombre + (spec.stacks > 1 ? ` ×${spec.stacks}` : ''));   // EstadosAplicar.texto ya dice «×N» (2026-11-03: salía «Armadura rota ×2 ×2»)

  // Paso 5 · Daño: la tirada del arma, la cuenta y, cuando el GM lo aplica, el número grande y la vida.
  function danoHtml(d){
    const dn = (eqTapar(d) ? danoSinEquipo : x => x)(resTapar(d) ? danoSinRes(d.dano) : d.dano);   // 🔥 (P297) el bando rival de quien lo recibe, sin el número de su resistencia
    // 🌩 Una tirada que no es daño (los proyectiles de la Tormenta, js/118): el botón de quien la usa y, ya tirada, el número grande.
    if(d.hab && d.hab.soloTirada){
      const etq = d.hab.soloTirada.etq || 'Tirada', f = d.hab.dano ? d.hab.dano.formula : '';
      let cuerpo;
      if(dn) cuerpo = `<div class="duelo-danobox"><div class="duelo-danonum">${_fmt(dn.crudo)}</div><div class="duelo-danosub">${_esc(etq)}${f ? ` (${_esc(f)}${(dn.rolls || []).length ? ': ' + (dn.rolls || []).map(_fmt).join(' + ') : ''})` : ''}</div></div>`;
      else if(esMio(d.atacante) && (cfgEscuchar.relay || (hooks() && hooks().soy && hooks().soy(d.atacante)))) cuerpo = `<div style="text-align:center"><button type="button" data-dano-tirar>${d.hab.dadosEstilo === 'fire' ? '🔥' : '🎲'} Tirar ${_esc(etq.toLowerCase())} · ${_esc(f)}</button></div>${manualHtml(d, 'dano')}`;
      else if(puedoAMano(d.atacante, d)) cuerpo = `<div class="espera duelo-nota" style="text-align:center">esperando que ${_esc(d.atacante.nombre)} tire ${_esc(etq.toLowerCase())}…</div>
        <div class="duelo-man"><input type="number" min="0" data-manual="dano" placeholder="${_esc(etq.toLowerCase())}" value="${_esc(manual.dano || '')}"><button type="button" class="sec" data-tirarpor="dano">🎲 Tirar a mano</button></div>${manualHtml(d, 'dano')}`;
      else cuerpo = `<div class="espera duelo-nota" style="text-align:center">esperando que ${_esc(d.atacante.nombre)} tire ${_esc(etq.toLowerCase())}…</div>`;
      return `<div class="duelo-paso"><h4><span class="n">2</span>${_esc(etq)}</h4>${cuerpo}</div>`;
    }
    const crit = d.resultado === 'pego' && d.crit && d.crit.critico;
    const mult = crit ? d.crit.mult : 1;
    const arma = d.ataque.armaNombre ? ` · ${_esc(d.ataque.armaNombre)}` : '';
    let cuerpo;
    if(!dn){
      const soyAtq = esMio(d.atacante) && (cfgEscuchar.relay || (hooks() && hooks().soy && hooks().soy(d.atacante)));
      if(soyAtq) cuerpo = `<div style="text-align:center"><button type="button" data-dano-tirar>${esMordidaSang(d) ? `🎲 Tirar ${_esc(d.hab.dano.formula)}` : `🎲 Tirar el daño${arma}`}${esMordidaSang(d) ? '' : d.hab ? (d.hab.dano && d.hab.dano.formula ? ` · ${_esc(d.hab.dano.formula)}${d.hab.dano.extra && d.hab.dano.extra.formula ? ` + ${_esc(d.hab.dano.extra.formula)} de ${_esc(d.hab.dano.extra.tipo || 'fuego')}` : ''}` : '') : vistaBoton(d, 'dano')}</button>${flashHtml(d, 'dano')}<div class="duelo-nota" style="margin-top:6px">${crit ? `Es crítico: todo el daño se multiplica ×${mult} y va derecho a la vida (no se resta la Defensa).` : d.defensor && d.defensor.objeto ? '📦 Es un objeto: no tiene Defensa, el golpe entra entero a su vida.' : d.resultado === 'mitad' ? 'Pasa la mitad: (daño − Defensa) ÷ 2, redondeado para arriba.' : (d.hab && d.hab.dano && d.hab.dano.ignoraDef ? `Daño ${_esc(d.hab.dano.tipo)}: ignora la Defensa, no critica y va derecho a la vida.` : 'Se le resta la Defensa del defensor.')}</div></div>${manualHtml(d, 'dano')}`;
      else if(puedoAMano(d.atacante, d)) cuerpo = `<div class="espera duelo-nota" style="text-align:center">esperando que ${_esc(d.atacante.nombre)} tire el daño…</div>
        <div class="duelo-man"><input type="number" min="1" data-manual="dano" placeholder="daño" value="${_esc(manual.dano || '')}"><button type="button" class="sec" data-tirarpor="dano">🎲 Tirar a mano</button></div>${manualHtml(d, 'dano')}`;
      else cuerpo = `<div class="espera duelo-nota" style="text-align:center">esperando que ${_esc(d.atacante.nombre)} tire el daño…</div>`;
    }else{
      const defMan = dn.defensaManual === 'no' ? ' · ✍ sin restar Defensa' : dn.defensaManual !== undefined && dn.defensaManual !== null ? ` · ✍ Defensa ${_fmt(_num(dn.defensaManual))} (a mano)` : '';
      // La tirada, a la vista (2026-10-24, dueño: «en el paso 5 se ve muy poco clara la tirada y el resultado del daño»): el total grande y cada dado.
      const dados = (dn.rolls || []).map(r => `<span class="duelo-dadito">${_esc(String(r))}</span>`).join('')
        + (_num(dn.mod) ? `<span class="duelo-dadito mod">${_num(dn.mod) > 0 ? '+' : '−'}${_fmt(Math.abs(_num(dn.mod)))}</span>` : '');
      const tiro = `<div class="duelo-danotiro"><span class="t">🎲 Daño${arma}${defMan}</span><span class="n">${_fmt(dn.crudo)}</span>${dados ? `<span class="dados">${dados}</span>` : ''}<span class="f">${desgloseOculto(d.atacante) ? '' : _esc(dn.formula || '')}</span></div>`;
      // 🔥❄⚡ El daño de elemento, pendiente: su propio paso, con el botón de quien atacó (o del GM por él) — el resto espera (2026-11-18).
      if(magPend(dn) && !dn.aplicado){
        const mg = dn.magico, ic = magIcono(mg.tipo), tit = magTitulo(mg.tipo);
        const puede = (esMio(d.atacante) && (cfgEscuchar.relay || (hooks() && hooks().soy && hooks().soy(d.atacante)))) || puedoAMano(d.atacante);
        const porOtro = !esMio(d.atacante) && puedoAMano(d.atacante, d) ? ` por ${_esc(d.atacante.nombre)}` : '';
        const boton = puede ? `<div style="text-align:center;margin-top:10px"><button type="button" data-dano-tirar data-magico-tirar>${ic} Tirar el ${_esc(tit.toLowerCase())}${porOtro} · ${_esc(mg.formula)}</button></div>`
          : `<div class="espera duelo-nota" style="text-align:center">esperando que ${_esc(d.atacante.nombre)} tire el ${_esc(tit.toLowerCase())}…</div>`;
        cuerpo = tiro + `<div class="duelo-danotiro" style="border-color:#e3a85a"><span class="t">${ic} ${_esc(tit)}${mg.mult ? ` ×${_fmt(mg.mult)}` : ''}</span><span class="f">${_esc(mg.formula)} · directo: no lo frena la Defensa ni se multiplica; sí la resistencia a ese elemento</span></div>` + boton;
        return `<div class="duelo-paso"><h4><span class="n">5</span>Daño</h4>${cuerpo}</div>`;
      }
      // 🔮 El d6 del Orbe salvaje, pendiente: su propio paso, con el botón de quien maneja al atacante (o del GM por él) — el daño espera (2026-11-19).
      if(salvPend(dn) && !dn.aplicado){
        const sv = dn.salvaje;
        const puede = (esMio(d.atacante) && (cfgEscuchar.relay || (hooks() && hooks().soy && hooks().soy(d.atacante)))) || puedoAMano(d.atacante);
        const porOtro = !esMio(d.atacante) && puedoAMano(d.atacante, d) ? ` por ${_esc(d.atacante.nombre)}` : '';
        const mgYa = dn.magico ? `<div class="duelo-mini" style="color:#9cc7ff">${magIcono(dn.magico.tipo)} ${_esc(magTitulo(dn.magico.tipo))}: <b>${_fmt(dn.magico.total)}</b> (${_esc(dn.magico.formula || '')})${_esc(magMult(dn.magico))}</div>` : '';
        const k = d.id + ':salvaje', abierto = manualAbierto.has(k);
        const man = puede ? `<div class="duelo-manual"><label class="tg" title="Escribir el número del d6 en vez de tirarlo"><input type="checkbox" data-mtg="salvaje"${abierto ? ' checked' : ''}> ✍ Elegir manualmente</label>${abierto
          ? `<div class="duelo-mcaja"><input type="number" min="1" max="6" data-salvman placeholder="1 a 6" value="${_esc(manual['salv:' + d.id] || '')}"><button type="button" data-salvusar>✔ Usar este número</button><div class="det">El d6 rueda igual y cae en ese número.</div></div>` : ''}</div>` : '';
        const boton = puede ? `<div style="text-align:center;margin-top:10px"><button type="button" data-salvaje-tirar>🔮 ${_esc(sv.nombre)}${porOtro} · 🎲 Tirar 1d6</button></div>${man}`
          : `<div class="espera duelo-nota" style="text-align:center">esperando que ${_esc(d.atacante.nombre)} tire el 1d6 del ${_esc(sv.nombre)}…</div>`;
        cuerpo = tiro + mgYa + `<div class="duelo-danotiro" style="border-color:#a98bff"><span class="t">🔮 ${_esc(sv.nombre)}</span><span class="f">${_esc(d.atacante.nombre)} lo lleva: con daño especial, 1d6 · con 6, el daño especial sale ${sv.domado ? 'triple (×3)' : 'doble (×2)'} · con 1, lo que le entre a ${_esc(d.defensor.nombre)} le entra también a ${_esc(d.atacante.nombre)} · del 2 al 5, nada</span></div>` + boton;
        return `<div class="duelo-paso"><h4><span class="n">5</span>Daño</h4>${cuerpo}</div>`;
      }
      // ☄ El segundo daño (el fuego del Meteoro, o el elemental de un arma), a la vista también antes de aplicarlo (2026-10-24: no se veía hasta el final).
      const mgAntes = dn.magico ? `<div class="duelo-mini" style="color:#9cc7ff">${magIcono(dn.magico.tipo)} ${_esc(magTitulo(dn.magico.tipo))}: <b>${_fmt(dn.magico.total)}</b> (${_esc(dn.magico.formula || '')})${_esc(magMult(dn.magico))} · directo: no lo frena la Defensa ni se multiplica; sí la resistencia a ese elemento</div>` : '';
      const svTxt = dn.salvaje && !dn.salvaje.pend ? `<div class="duelo-mini" style="color:#c9b8ff">🔮 ${_esc(dn.salvaje.nombre)} (1d6 → ${_fmt(dn.salvaje.d)}${dn.salvaje.manual ? ', a mano' : ''}): ${_num(dn.salvaje.mult) > 1 ? `el daño especial sale ${_num(dn.salvaje.mult) === 3 ? 'triple' : 'doble'}` : dn.salvaje.propio ? `lo que le entre a ${_esc(d.defensor.nombre)} le entra también a ${_esc(d.atacante.nombre)}` : 'no pasa nada'}</div>` : '';
      if(!dn.aplicado && pideAceptar(d) && !dn.aceptado){
        // 💔 Lo que pasó, antes de descontarlo: «tanto de daño, menos tu Defensa» y el botón (el dueño) o la espera (el resto; el GM, «por él»).
        const ignora = d.hab && d.hab.dano && d.hab.dano.ignoraDef;
        const suyo = esMio(d.defensor), tu = suyo ? 'tu' : 'su';
        // El resultado con el número grande, como después de aplicarlo (2026-10-24, dueño: «destacarlo un poco mejor»).
        const fuerte = crit || ignora, total = crit ? dn.crudo * mult : dn.crudo;
        const objeto = !!(d.defensor && d.defensor.objeto);   // 📦 un objeto: no tiene Defensa (2026-11-25)
        const que = crit ? `Crítico ×${mult} (${_fmt(dn.crudo)} × ${mult}): no se resta ${tu} Defensa.`
          : objeto ? 'de daño: es un objeto, sin Defensa: entra entero a su vida.'
          : ignora && d.hab.dano.trueDamage ? `de daño ${_esc(d.hab.dano.tipo || 'especial')}: True Damage, no lo frena nada.`
          : ignora && d.hab.dano.directo ? `de daño ${_esc(d.hab.dano.tipo || 'especial')}, directo: no lo frena ${tu} Defensa especial (sí ${tu}s resistencias a ese elemento, ${suyo ? 'si tenés' : 'si tiene'}).`   // (2026-10-24: Ráfaga arcana decía que la frenaba)
          : ignora ? `de daño ${_esc(d.hab.dano.tipo || 'especial')} (lo frenan ${tu} Defensa especial y ${tu}s resistencias, ${suyo ? 'si tenés' : 'si tiene'}).`
          : d.resultado === 'mitad' ? `Pasa la mitad: (${_fmt(dn.crudo)} − ${tu} Defensa) ÷ 2, redondeado para arriba.`
          : `de daño, menos ${tu} Defensa.`;
        // 🧮 (2026-10-28) Que se sepa que no es lo que entra: lo frenan la Defensa y lo demás, y al aplicarlo se ve la cuenta completa.
        const frenan = (ignora && d.hab.dano.trueDamage) || objeto ? '' : `<div class="duelo-danosub" style="font-size:12px;color:#9fb6e8;margin-top:6px">Esto es lo que tiró: antes de llegar a la vida lo ${crit ? 'frenan solo' : ignora ? 'frenan la Defensa especial, las resistencias' : 'frena la Defensa'}${crit ? (suyo ? ' tus escudos o tu Vida extra, si tenés' : ' sus escudos o su Vida extra, si tiene') : (suyo ? ' (y tus escudos o tu Vida extra, si tenés)' : ' (y sus escudos o su Vida extra, si tiene)')}. Al aplicarlo se ve la cuenta, renglón por renglón.</div>`;
        // 🧮 La cuenta ANTES de aplicar (2026-11-04, dueño: «el cuadro de la cuenta del daño debe aparecer antes del botón aplicar el daño; al aplicar uno
        // ya debe saber cuánto va a ser»): la pide al mapa (cfgEscuchar.previa: la misma cuenta, sin escribir) la pantalla que puede aplicarlo.
        const pv = previaDe(d);
        const conPrevia = pv && pv.listo && pv.dato && tieneCuenta(pv.dato) && !pv.dato.manual;
        const pvd = conPrevia ? (eqTapar(d) ? danoSinEquipo : x => x)(resTapar(d) ? danoSinRes(pv.dato) : pv.dato) : null, pvTotal = pvd ? entroDn(pvd) + (magJunto(pvd) ? entroDn(pvd.magico) : 0) : 0;
        cuerpo = tiro + svTxt + (conPrevia
          ? `<div class="duelo-danobox${fuerte ? ' crit' : ''}"><div class="duelo-danonum${fuerte ? ' rojo' : ''}" style="font-size:72px">${_fmt(pvTotal)}</div><div class="duelo-danosub" style="font-size:14px">de daño ${suyo ? 'te va a entrar a la vida' : `le va a entrar a la vida a ${_esc(d.defensor.nombre)}`}${magJunto(pvd) ? ` (${_fmt(entroDn(pvd))} del golpe + ${magIcono(pvd.magico.tipo)} ${_fmt(entroDn(pvd.magico))} de ${_esc(String(pvd.magico.tipo).toLowerCase())})` : ''}</div></div>${cuentaHtml(pvd)}<div class="duelo-mini">${_esc(d.defensor.nombre)}: vida <b>${vidaAntesDn(pvd)}</b> → <b>${vidaFinDn(pvd)}</b></div>`
          : `<div class="duelo-danobox${fuerte ? ' crit' : ''}"><div class="duelo-danonum${fuerte ? ' rojo' : ''}" style="font-size:72px">${_fmt(total)}</div>${fuerte ? '<div class="duelo-danosub rojo" style="font-size:20px">DERECHO A LA VIDA</div>' : ''}<div class="duelo-danosub" style="font-size:14px">${que}</div>${pv && !pv.listo ? '<div class="duelo-danosub" style="font-size:12px;color:#9fb6e8;margin-top:6px">🧮 Calculando la cuenta…</div>' : frenan}</div>${mgAntes}`)
          + (suyo ? `<div style="text-align:center;margin-top:8px"><button type="button" data-dano-aceptar>💔 Aplicar el daño</button>${otroValorHtml(d, conPrevia ? pvTotal : total)}<div class="duelo-nota" style="margin-top:6px">⚙ Al tocarlo se descuenta solo de tu vida (y se ve cómo queda).</div></div>`
            : `<div class="espera duelo-nota" style="text-align:center">esperando que ${_esc(d.defensor.nombre)} aplique el daño…</div>${soyGM() ? `<div style="text-align:center;margin-top:6px"><button type="button" class="sec" data-dano-aceptar>💔 Aplicar por ${_esc(d.defensor.nombre)}</button>${otroValorHtml(d, conPrevia ? pvTotal : total)}</div>` : ''}`);
      }else if(!dn.aplicado){
        cuerpo = tiro + `<div class="duelo-mini">${crit ? `×${mult} = <b>${_fmt(dn.crudo * mult)}</b> derecho a la vida…` : 'Calculando lo que pasa con la Defensa…'}</div>${mgAntes}
          <div class="duelo-nota" style="text-align:center">${soyGM() ? 'Aplicando el daño al HP…' : 'El GM aplica el daño al HP.'}</div>
          ${soyGM() ? `<div class="duelo-man"><input type="number" min="0" data-manual="recibido" placeholder="daño recibido" value="${_esc(manual.recibido || '')}"><button type="button" class="sec" data-aplicar-mano>Ya lo apliqué a mano</button></div>` : ''}`;
      }else{
        const golpe = _num(dn.golpe);
        let grande;
        if(dn.invulnerable) grande = `<div class="duelo-danonum inv">INVULNERABLE</div><div class="duelo-danosub">El golpe no hizo nada</div>`;
        else if(dn.manual) grande = `<div class="duelo-danonum">${_fmt(golpe)}</div><div class="duelo-danosub">de daño — <b>aplicalo a mano</b> (${_esc(dn.motivoManual || 'no se pudo aplicar solo')})</div>`;
        else if(dn.aMano) grande = `<div class="duelo-danonum">${_fmt(entroDn(dn))}</div><div class="duelo-danosub">de daño entró a la vida de ${_esc(d.defensor.nombre)} · <b>✍ se aplicó a mano</b> (el duelo sugería ${_fmt(dn.aMano.sugerido)})</div>`;
        // 🧮 Con la cuenta: el número grande es lo que entró a la vida; cómo se llegó, abajo, renglón por renglón.
        else if(tieneCuenta(dn) && magJunto(dn)) grande = `<div class="duelo-danonum${dn.ignoraDef ? ' rojo' : ''}">${_fmt(entroDn(dn) + entroDn(dn.magico))}</div><div class="duelo-danosub">de daño entró a la vida de ${_esc(d.defensor.nombre)} (${_fmt(entroDn(dn))} del golpe + ${magIcono(dn.magico.tipo)} ${_fmt(entroDn(dn.magico))} de ${_esc(String(dn.magico.tipo).toLowerCase())})</div>`;   // 🔥 (2026-11-04) el total
        else if(tieneCuenta(dn)) grande = `<div class="duelo-danonum${dn.ignoraDef ? ' rojo' : ''}">${_fmt(entroDn(dn))}</div><div class="duelo-danosub">de daño entró a la vida de ${_esc(d.defensor.nombre)}</div>`;
        // (una habilidad física que sale crítica va por el renglón del crítico, el de abajo)
        else if(dn.ignoraDef && d.hab && !(d.crit && d.crit.critico)) grande = `<div class="duelo-danonum rojo">${_fmt(golpe)}</div><div class="duelo-danosub rojo">DERECHO A LA VIDA</div><div class="duelo-danosub">daño ${_esc(d.hab.dano ? d.hab.dano.tipo : 'mágico')}${dn.cargaMult ? ` · ${_esc(dn.cargaMult)}` : ''} · ignora la Defensa y no critica${dn.freno ? ` · lo frenan: ${_esc(dn.freno)} → entran ${_fmt(_num(dn.recibido) + _num(dn.absorbido))}` : ''}</div>`;
        else if(dn.ignoraDef) grande = `<div class="duelo-danonum rojo">${_fmt(golpe)}</div><div class="duelo-danosub rojo">DERECHO A LA VIDA</div><div class="duelo-danosub">${_fmt(dn.crudo)} × ${_fmt(dn.mult)} · el crítico ignora la Defensa</div>`;
        else if(dn.mitad) grande = `<div class="duelo-danonum">${_fmt(entroDn(dn))}</div><div class="duelo-danosub">de daño (la mitad de ${_fmt(dn.crudo)} − Defensa ${_fmt(dn.defensa)}, redondeada para arriba${dn.freno ? `; además − ${_esc(dn.freno)}` : ''})</div>`;
        else grande = `<div class="duelo-danonum">${_fmt(entroDn(dn))}</div><div class="duelo-danosub">de daño (${_fmt(dn.crudo)} − ${_esc(defTxt(dn))}${dn.freno ? ` − ${_esc(dn.freno)}` : ''})</div>`;
        const conCuenta = tieneCuenta(dn) && !dn.manual;
        const vida = dn.hpAntes !== undefined && dn.hpAntes !== null && dn.hpDespues !== undefined && dn.hpDespues !== null
          ? conCuenta ? `<div class="duelo-mini">${_esc(d.defensor.nombre)}: vida <b>${vidaAntesDn(dn)}</b> → <b>${vidaFinDn(dn)}</b></div>`
          : `<div class="duelo-mini">${_esc(d.defensor.nombre)}: vida <b>${vidaAntesDn(dn)}</b> → <b>${vidaFinDn(dn)}</b>${_num(dn.absorbido) - _num(dn.vidaAbs) > 0 ? ` · el escudo absorbió ${_fmt(_num(dn.absorbido) - _num(dn.vidaAbs))}` : ''}${_num(dn.mitiMiti) > 0 ? ` · 🛡 ${_esc(dn.mitiMitiNombre || 'su protector')} se llevó ${_fmt(dn.mitiMiti)} (${_esc(dn.mitiMitiTxt || 'Miti-Miti')})` : ''}</div>` : '';
        const esp = dn.espinas ? `<div class="duelo-mini" style="color:#8fe3a9">🌵 Espinas: ${_esc(dn.espinas.quien || d.atacante.nombre)} recibe <b>${_fmt(dn.espinas.monto)}</b> de daño devuelto (${dn.espinas.frac === 2 ? 'la mitad' : '1/4'} del daño del golpe, directo a la vida)${dn.espinas.manual ? ' — <b>aplicalo a mano</b>' + (dn.espinas.motivo ? ' (' + _esc(dn.espinas.motivo) + ')' : '') : (dn.espinas.hpAntes !== undefined && dn.espinas.hpAntes !== null ? ` · ${_fmt(dn.espinas.hpAntes)} → ${_fmt(dn.espinas.hpDespues)} HP` : '')}</div>` : '';
        const ej = dn.espejo ? `<div class="duelo-mini" style="color:#c9b8ff">🪞 Espejo: ${_esc(dn.espejo.quien || d.atacante.nombre)} recibe <b>${_fmt(dn.espejo.monto)}</b> de daño devuelto (1/4 del daño especial, directo a la vida)${dn.espejo.manual ? ' — <b>aplicalo a mano</b>' + (dn.espejo.motivo ? ' (' + _esc(dn.espejo.motivo) + ')' : '') : (dn.espejo.hpAntes !== undefined && dn.espejo.hpAntes !== null ? ` · ${_fmt(dn.espejo.hpAntes)} → ${_fmt(dn.espejo.hpDespues)} HP` : '')}</div>` : '';
        const ls = dn.luzSanadora ? `<div class="duelo-mini" style="color:#8fe3a9">☀ Luz sanadora (${_fmt(dn.luzSanadora.pct)} %): ${_esc(dn.luzSanadora.quien || d.atacante.nombre)} se cura <b>${_fmt(dn.luzSanadora.monto)}</b>${dn.luzSanadora.manual ? ' — <b>aplicalo a mano</b>' + (dn.luzSanadora.motivo ? ' (' + _esc(dn.luzSanadora.motivo) + ')' : '') : (dn.luzSanadora.hpAntes !== undefined && dn.luzSanadora.hpAntes !== null ? ` · ${_fmt(dn.luzSanadora.hpAntes)} → ${_fmt(dn.luzSanadora.hpDespues)} HP` : '')}</div>` : '';
        const dr = dn.drena ? `<div class="duelo-mini" style="color:#8fe3a9">🩸 Drena: ${_esc(dn.drena.quien || d.atacante.nombre)} se cura <b>${_fmt(dn.drena.monto)}</b>${dn.drena.manual ? ' — <b>aplicalo a mano</b>' + (dn.drena.motivo ? ' (' + _esc(dn.drena.motivo) + ')' : '') : `${dn.drena.hpAntes !== undefined && dn.drena.hpAntes !== null ? ` · ${_fmt(dn.drena.hpAntes)} → ${_fmt(dn.drena.hpDespues)} HP` : ''}${_num(dn.drena.excedente) ? ` · Vida extra ${_fmt(dn.drena.excedente)}` : ''}${dn.drena.nota ? ' · ' + _esc(dn.drena.nota) : ''}`}</div>` : '';
        const magEnCuenta = conCuenta && magJunto(dn) && !dn.invulnerable;   // 🔥 (2026-11-04) ya está en la cuenta: sin la línea suelta ni el «En total»
        const mg = dn.magico && !magEnCuenta ? `<div class="duelo-mini" style="color:#9cc7ff">${magIcono(dn.magico.tipo)} ${_esc(magTitulo(dn.magico.tipo))}: <b>${_fmt(dn.magico.total)}</b> (${_esc(dn.magico.formula || '')})${_esc(magMult(dn.magico))} · ignora la Defensa, sin multiplicar${dn.magico.resEl ? ` · − ${_esc(dn.magico.resEl)}` : ''}${dn.magico.recibido !== undefined ? ` · recibió <b>${_fmt(entroDn(dn.magico))}</b>` : ''}${dn.magico.hpDespues !== undefined ? ` · vida ${vidaDn(dn.magico.hpAntes, dn.magico.extraAntes, dn.magico.hpMax || dn.hpMax)} → ${vidaDn(dn.magico.hpDespues, dn.magico.extraDespues, dn.magico.hpMax || dn.hpMax)}` : ''}</div>` : '';
        const pd = dn.porDano ? `<div class="duelo-mini" style="color:#9cc7ff">✨ ${_esc(dn.porDano.estado)} ×${_fmt(dn.porDano.stacks)} (por ${_fmt(dn.porDano.entro)} de daño${dn.porDano.regla ? ': ' + _esc(dn.porDano.regla) : ''})${dn.porDano.nota ? ' · ' + _esc(dn.porDano.nota) : ''}${dn.porDano.manual ? ' — <b>aplicalo a mano</b>' : ''}</div>` : '';
        const tot = magJunto(dn) && !dn.manual && !dn.invulnerable && !magEnCuenta ? `<div class="duelo-mini" style="font-weight:700">🧮 En total: ${_fmt(entroDn(dn))} del golpe + ${magIcono(dn.magico.tipo)} ${_fmt(entroDn(dn.magico))} de ${_esc(String(dn.magico.tipo).toLowerCase())} = <b>${_fmt(entroDn(dn) + entroDn(dn.magico))}</b> · ${_esc(d.defensor.nombre)}: vida ${vidaCambioDn(dn)}</div>` : '';   // 🔥 (2026-11-04) que cierre la cuenta
        cuerpo = tiro + `<div class="duelo-danobox${dn.ignoraDef ? ' crit' : ''}">${grande}</div>${conCuenta && !dn.invulnerable ? cuentaHtml(dn) : ''}${vida}${mg}${tot}${pd}${esp}${ej}${dr}${ls}`;
      }
    }
    return `<div class="duelo-paso"><h4><span class="n">5</span>Daño</h4>${cuerpo}</div>`;
  }
  // Tabla de valores del d20 para el multiplicador, a la vista ANTES de tirar. Si hay Crítico potente, dice cuánto se movió cada umbral y por qué.
  function tablaCriticoHtml(c, d, mejor){
    const P = Math.max(0, Math.round(_num(c.potente)));
    const u = Critico.umbrales(P), b = Critico.umbrales(0);
    const filas = [['×2', 'DOBLE DAÑO', b.doble, u.doble, P, 1], ['×3', 'TRIPLE DAÑO', b.triple, u.triple, Math.floor(P / 2), 2], ['×4', 'CUÁDRUPLE DAÑO', b.cuadruple, u.cuadruple, Math.floor(P / 3), 3]];
    const gano = mejor ? (mejor >= u.cuadruple ? 2 : mejor >= u.triple ? 1 : mejor >= u.doble ? 0 : -1) : -2;
    const cambia = P > 0;
    const razones = cambia ? `<div class="duelo-nota" style="margin-top:6px">🔧 <b>Tabla modificada:</b> ${_esc(d.atacante.nombre)} tiene <b>Crítico potente ${_fmt(P)}</b>${_num(c.potente) ? ' (de su equipo, habilidades o estados)' : ''}. Cada punto baja <b>1</b> el número del doble daño (hasta un mínimo de 1), <b>1 cada 2 puntos</b> el del triple y <b>1 cada 3 puntos</b> el del cuádruple. Por eso: doble ${b.doble} → <b>${u.doble}</b>${P >= 2 ? `, triple ${b.triple} → <b>${u.triple}</b>` : ''}${P >= 3 ? `, cuádruple ${b.cuadruple} → <b>${u.cuadruple}</b>` : ''}.</div>` : `<div class="duelo-nota" style="margin-top:6px">Tabla base (sin Crítico potente).</div>`;
    return `<table class="duelo-tabla"><thead><tr><th>Multiplicador</th><th>Sale con el mejor d20 de…</th>${cambia ? '<th>Base</th>' : ''}</tr></thead><tbody>
      ${filas.map((f, i) => `<tr class="${gano === i ? 'gano' : ''}${f[3] !== f[2] ? ' mod' : ''}"><td>${f[0]} · ${f[1]}</td><td><b>${f[3] >= 20 && i === 2 ? '20' : i === 0 && f[3] <= 1 ? 'siempre' : f[3] + ' o más'}</b>${f[3] !== f[2] ? ' ✎' : ''}</td>${cambia ? `<td>${f[2] >= 20 && i === 2 ? '20' : f[2] + ' o más'}</td>` : ''}</tr>`).join('')}
      ${u.doble > 1 ? `<tr class="${gano === -1 ? 'gano' : ''}"><td>×1 · sin multiplicador</td><td>menos de ${u.doble}</td>${cambia ? `<td>menos de ${b.doble}</td>` : ''}</tr>` : ''}</tbody></table>${razones}`;   // con el doble seguro (potente 6+), la fila ×1 no puede salir (2026-11-05)
  }

  // Paso 4 · Crítico: la cuenta, los d20 y (si sale) la celebración.
  // Fase 'dodge' (Paso 4/7 del casteo, hechizo de área): el defensor ganó la Evasión y tiene el derecho a moverse
  // hasta 2 casilleros para intentar salir del área. El movimiento en sí no pasa por acá (ya cuesta No2 arrastrando
  // el token, como siempre): esto solo espera a que alguien diga "ya elegí" y revisa si logró salir.
  function dodgeHtml(d, nuevo){
    const puedeMapa = !!(cfgEscuchar && cfgEscuchar.chequearDodge);
    const puedeAMano = esMio(d.defensor) || soyGM();
    // 🌩 «¿Esquiva?» de a uno (2026-11-13, dueño: «la ronda de "¿esquiva?" sí/no, uno por uno a los afectados»; vtt-hexgrid/js/118). Sí = el dodge
    // roll de siempre (se arrastra el token, paga sus No2; al soltarlo se revisa si salió); No = se queda adentro.
    if(d.hab && d.hab.esquiva){
      const que = d.hab.rayo ? '⚡ ¡CAE EL RAYO!' : d.hab.estalla ? `${d.hab.estalla.icono || '💥'} ¡EXPLOTA!` : d.hab.meteoro ? '☄ ¡CAE EL METEORO!' : d.hab.tormenta ? '🌩 ¡SE VIENE LA TORMENTA!' : `🏃 ${_esc(String(d.hab.nombre || '').toUpperCase())}`;
      const suyo = esMio(d.defensor);
      return `<div class="duelo-veredicto pego${nuevo ? ' nuevo' : ''}">
        <div class="grande">${que}</div>
        <div class="chico">${suyo ? '¿Esquivás?' : `¿${_esc(d.defensor.nombre)} esquiva?`} Esquivar es el <b>dodge roll</b>: hasta 2 casilleros, arrastrando el token (paga sus No2). Si sale del área, no le cae nada; si sigue adentro, ${d.hab.rayo ? 'le cae el rayo' : d.hab.estalla ? 'le pega la explosión' : d.hab.meteoro ? 'le cae el meteoro' : 'puede tocarle algún proyectil'}.</div>
        ${puedeAMano ? `<div class="duelo-pie" style="justify-content:center;margin-top:10px"><button type="button" data-dodge-si>🏃 Sí, esquiva${suyo ? '' : ` (por ${_esc(d.defensor.nombre)})`}</button><button type="button" class="sec" data-dodge-manual="0">✋ No, se queda</button></div>
          ${soyGM() && !suyo ? '<div class="duelo-pie" style="justify-content:center;margin-top:4px"><button type="button" class="sec" data-dodge-manual="1">✔ A mano: ya salió</button></div>' : ''}`
          : `<div class="espera duelo-nota" style="text-align:center">esperando que ${_esc(d.defensor.nombre)} decida…</div>`}
      </div>`;
    }
    const tormenta = d.hab && d.hab.soloDodge;   // Tormenta arcana: no hubo tirada, el dodge roll es la única salida
    const meteoro = tormenta && d.hab.meteoro;   // ☄ el Meteoro
    return `<div class="duelo-veredicto pego${nuevo ? ' nuevo' : ''}">
      <div class="grande">${meteoro && d.hab.rayo ? '⚡ ¡CAE EL RAYO!' : meteoro && d.hab.estalla ? `${d.hab.estalla.icono || '💥'} ¡EXPLOTA!` : meteoro ? '☄ ¡CAE EL METEORO!' : tormenta ? '🌩 ¡CAE LA TORMENTA!' : '🏃 ¡GANÓ LA EVASIÓN!'}</div>
      ${meteoro && d.hab.rayo && d.hab.dano ? `<div class="chico">Si ${_esc(d.defensor.nombre)} sigue adentro le tocan <b>${_esc(d.hab.dano.formula)}</b> de daño eléctrico (lo frenan la Defensa especial y su resistencia eléctrica) y puede quedar paralizado.</div>`
        : meteoro && d.hab.dano ? `<div class="chico">Si ${_esc(d.defensor.nombre)} sigue adentro le tocan <b>${_esc(d.hab.dano.formula)}</b> de daño físico (lo frena la Defensa)${d.hab.dano.extra ? ` y <b>${_esc(d.hab.dano.extra.formula)}</b> de ${_esc(d.hab.dano.extra.tipo)} (directo, menos su resistencia)` : ''}.</div>`
        : tormenta && d.hab.dano ? `<div class="chico">A ${_esc(d.defensor.nombre)} le tocan <b>${_esc(d.hab.dano.formula)}</b> de daño arcano, directo a la vida, si sigue adentro.</div>` : ''}
      <div class="chico">${_esc(d.defensor.nombre)} tiene derecho a un <b>dodge roll</b>: hasta 2 casilleros, arrastrando el token en el mapa (ya cuesta No2 solo, con Rengo/Inmovilizado de siempre). Si logra salir del área, no recibe nada; si sigue adentro por cualquier motivo, recibe el efecto completo — no hay término medio.</div>
      ${puedeMapa ? '<div class="duelo-contra" style="text-align:center;margin-top:10px"><button type="button" data-dodge-resolver>▶ Ya se movió (o decidió no hacerlo): revisar</button></div>' : ''}
      ${puedeAMano ? `<div class="duelo-nota" style="margin:8px 0 4px">${puedeMapa ? 'O a mano, si ya sabés el resultado:' : 'Se revisa mejor desde el mapa. A mano:'}</div>
        <div class="duelo-pie" style="justify-content:center"><button type="button" class="sec" data-dodge-manual="1">✔ Logró esquivar</button><button type="button" class="sec" data-dodge-manual="0">✘ Sigue adentro</button></div>` : ''}
      ${!puedeMapa && !puedeAMano ? '<div class="duelo-nota">esperando que se resuelva el dodge roll…</div>' : ''}
    </div>`;
  }
  // Cuadraditos del crítico (2026-09-27, pedido del dueño — hacer visible la cuenta abstracta de PdG/Evasión/Tipo/
  // rango/resistencia). Arriba, el Tipo del arma en cuadrados: los que se pierden por Crítico frecuente quedan
  // atenuados, el resto (el rango real) queda entero. Abajo, la tirada de PdG completa (no la diferencia — el
  // dueño pidió ver el total real): lo que se come la Evasión/Parry en rojo con una «E», y lo que queda se agrupa
  // de a «rango» — cada grupo entero es un nivel de crítico (azul); la Resistencia a crítico agranda el rango (cuadraditos «R»; el Punto débil lo achica, «💢»); antes los que anulaba quedaban
  // tachados cuadradito por cuadradito (no con una línea por encima de todo el grupo); lo que sobra sin llegar a
  // un grupo entero queda gris, suelto. Las dos filas se reordenan de a 5 (pedido del dueño, para contar de un
  // vistazo) y abajo hay una leyenda con lo que significa cada color/símbolo.
  // La resistencia en los textos (2026-11-05, dueño: corregir lo que encontró la revisión): positiva, «+ Resistencia a crítico N»; negativa (Punto
  // débil), «− 💢 Punto débil N».
  const resCritTxt = r => { const x = Math.round(_num(r)); return x > 0 ? ` + Resistencia a crítico ${_fmt(x)}` : x < 0 ? ` − 💢 Punto débil ${_fmt(-x)}` : ''; };
  function criticoVizHtml(d){
    const c = d.crit;
    const tipo = Math.max(1, Math.round(_num(d.ataque.tipoDado)));
    const rango = Math.max(1, Math.round(_num(c.rango)));
    const evaTotal = Math.max(0, Math.round(_num(d.eva.total)));
    const pdgTotal = Math.max(0, Math.round(_num(d.pdg.total)));
    const nivel = Math.max(0, Math.round(_num(c.nivel)));
    const nombreDef2 = d.defensa && d.defensa.modo === 'parry' ? 'Parry' : 'Evasión';
    const cuad = (cls, txt) => `<div class="duelo-crit-cuad ${cls || ''}">${txt || ''}</div>`;
    // Agrupados de a 5 (pedido del dueño, para contar fácil de un vistazo) — el hueco extra cada 5 es solo
    // visual, no cambia nada del cálculo (el color/tachado de cada cuadradito ya dice lo que corresponde).
    const deA5 = arr => { const out = []; for(let i = 0; i < arr.length; i += 5) out.push(`<div class="duelo-crit-cinco">${arr.slice(i, i + 5).join('')}</div>`); return out.join(''); };

    // Fila del Rango: los cuadraditos que resta el Crítico frecuente van en verde con una «F» (pedido del dueño).
    // 🛡 La Resistencia a crítico (2026-11-04, dueño) suma cuadraditos «R» al rango; el frecuente los descuenta uno a uno (mínimo 2 al final).
    // 🎯 Punto débil (2026-11-05): con resistencia negativa, los últimos cuadraditos del Tipo van en violeta con 💢 (el ícono del estado): achican el rango.
    const resistencia = Math.round(_num(c.resistencia)), resPos = Math.max(0, resistencia), debil = Math.max(0, -resistencia);
    const nFrec = Math.max(0, tipo + resistencia - rango);
    // El frecuente que choca con el mínimo de 2 (2026-11-05): se dibuja atenuado, al final de la fila, y la leyenda lo dice.
    const frecTotal = Math.max(nFrec, Math.round(_num(c.frecuente))), frecPerdido = frecTotal - nFrec;
    // Los que quedan llevan la mira (dueño, 2026-10-12: «los recuadros vacíos podrían estar con el ícono de la mira, el círculo con las cuatro rayitas»).
    const MIRA = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8" cy="8" r="4.6"/><path d="M8 1v3.2M8 11.8V15M1 8h3.2M11.8 8H15"/></svg>';
    // El rango final (las miras y las «R») va junto y enmarcado (2026-11-05, dueño); lo que lo achica (F, 💢) queda afuera, antes.
    const nMira = Math.max(0, tipo - nFrec - debil);
    const marco = arr => `<div class="duelo-crit-cinco marco" title="Rango del crítico: ${_fmt(rango)}">${arr.join('')}</div>`;
    const filaTipo = deA5(Array.from({length: nFrec}, () => cuad('frec', 'F'))) + deA5(Array.from({length: debil}, () => cuad('debil', '💢')))
      + marco([...Array.from({length: nMira}, () => cuad('mira', MIRA)), ...Array.from({length: resPos}, () => cuad('res', 'R'))])
      + deA5(Array.from({length: frecPerdido}, () => cuad('frec perdido', 'F')));

    // La tirada, agrupada de a «rango» (2026-09-28, el dueño volvió a este agrupado en vez de a 5: cada grupo
    // entero es un nivel de crítico, así se cuentan de un vistazo). Primero lo que come la Evasión/Parry (rojo,
    // «E», de a 5 porque no es un nivel); los grupos que anula la Resistencia quedan tachados cuadradito por
    // cuadradito.
    const grupos = [];
    const nEva = Math.min(evaTotal, pdgTotal);
    for(let i = 0; i < nEva; i += 5) grupos.push(Array.from({length: Math.min(5, nEva - i)}, () => cuad('eva', 'E')));
    let quedan = Math.max(0, pdgTotal - evaTotal), huboSuelto = false;
    while(quedan >= rango){
      grupos.push(Object.assign(Array.from({length: rango}, () => cuad('activo')), {marco: true}));
      quedan -= rango;
    }
    if(quedan > 0){ huboSuelto = true; grupos.push(Array.from({length: quedan}, () => cuad('suelto'))); }
    const filaTirada = grupos.map(g => `<div class="duelo-crit-cinco${g.marco ? ' marco' : ''}">${g.join('')}</div>`).join('');

    const leyenda = [
      `${cuad('mira', MIRA)}<span>= el rango del crítico: cuántos puntos de diferencia hacen falta para cada nivel</span>`,
      frecTotal ? `${cuad('frec', 'F')}<span>= Crítico frecuente (${_fmt(frecTotal)}): se resta del Tipo y achica el rango</span>` : '',
      frecPerdido ? `${cuad('frec perdido', 'F')}<span>= ${frecPerdido > 1 ? `${_fmt(frecPerdido)} puntos de frecuente se pierden` : '1 punto de frecuente se pierde'} por el mínimo de 2</span>` : '',
      evaTotal ? `${cuad('eva', 'E')}<span>= tirada de ${_esc(nombreDef2)}</span>` : '',
      `${cuad('activo')}<span>= cuenta para un nivel de crítico</span>`,
      `<span class="marco-mini"></span><span>= el rango: arriba, su valor final; abajo, cada vez que tu tirada lo completa (un nivel de crítico)</span>`,
      resPos ? `${cuad('res', 'R')}<span>= Resistencia a crítico del defensor (Tipo ${_fmt(tipo)} ×${_fmt(resPos)}): agranda el rango</span>` : '',
      debil ? `${cuad('debil', '💢')}<span>= Punto débil del defensor (−${_fmt(debil)}): achica el rango</span>` : '',
      huboSuelto ? `${cuad('suelto')}<span>= no llega a completar un nivel</span>` : '',
    ].filter(Boolean).map(t => `<div class="duelo-crit-ref">${t}</div>`).join('');

    return `<div class="duelo-crit-viz">
      <div class="duelo-crit-viz-tit">Rango del crítico: Tipo ${_fmt(tipo)}${frecTotal ? ` − Crítico frecuente ${_fmt(frecTotal)}` : ''}${resCritTxt(resistencia)}${tipo !== rango || frecTotal || resistencia ? ` = ${_fmt(rango)}${frecPerdido ? ' (mínimo 2)' : ''}` : ''}</div>
      <div class="duelo-crit-fila">${filaTipo}</div>
      <div class="duelo-crit-viz-tit">Tu tirada: PdG ${_fmt(pdgTotal)}${evaTotal ? ` − ${_esc(nombreDef2)} ${_fmt(evaTotal)}` : ''}</div>
      <div class="duelo-crit-fila">${filaTirada}</div>
      <div class="duelo-crit-leyenda">${leyenda}</div>
    </div>`;
  }
  function criticoHtml(d){
    const c = d.crit;
    const nombreDef = d.defensa && d.defensa.modo === 'parry' ? 'Parry' : 'Evasión';
    const cuenta = `PdG ${_fmt(d.pdg.total)} − ${nombreDef} ${_fmt(d.eva.total)} = ${_fmt(c.diferencia)} · rango del crítico ${_fmt(c.rango)} (Tipo ${_fmt(_num(d.ataque.tipoDado))}${_num(c.frecuente) ? ' − Crít. frecuente ' + _fmt(c.frecuente) : ''}${resCritTxt(c.resistencia)}) → nivel ${_fmt(c.nivel)}`;
    // Lo primero que se lee es el veredicto en grande; la cuenta que lo explica va debajo, en renglones.
    const titulo = (clase, txt) => `<div class="duelo-crit-titulo ${clase}">${txt}</div>`;
    const explica = lineas => `<div class="duelo-crit-explica">${lineas.map(l => `<div>${_esc(l)}</div>`).join('')}</div>`;
    const ignoraResistCrit = _num(d.ataque && d.ataque.mods && d.ataque.mods.ignoraResistCrit);
    const critBono = _num(d.ataque && d.ataque.mods && d.ataque.mods.critBono);
    const critpotBono = _num(d.ataque && d.ataque.mods && d.ataque.mods.critpotBono);
    const nombreHab = d.hab ? d.hab.nombre : d.ataque.habNombre || 'Esta habilidad';
    const lCuenta = [`PdG ${_fmt(d.pdg.total)} − ${nombreDef} ${_fmt(d.eva.total)} = ${_fmt(c.diferencia)} de diferencia`,
      `Rango del crítico: ${_fmt(c.rango)} (Tipo ${_fmt(_num(d.ataque.tipoDado))}${_num(c.frecuente) ? ' − Crítico frecuente ' + _fmt(c.frecuente) : ''}${resCritTxt(c.resistencia)}${_num(d.ataque.tipoDado) - _num(c.frecuente) + _num(c.resistencia) < 2 ? ', mínimo 2' : ''})`,
      ...(ignoraResistCrit ? [`${_esc(nombreHab)} ignora ${_fmt(ignoraResistCrit)} de Resistencia a crítico del defensor.`] : []),
      ...(critBono ? [`${_esc(nombreHab)} suma +${_fmt(critBono)} a tu Crítico frecuente, solo en esta tirada.`] : []),
      ...(critpotBono ? [`${_esc(nombreHab)} suma +${_fmt(critpotBono)} a tu Crítico potente, solo en esta tirada.`] : []),
      ...(d.ataque && d.ataque.tiro && (d.ataque.tiro.crit || d.ataque.tiro.critpot || d.ataque.tiro.ignora) ? [`🏹 ${_esc(d.ataque.tiro.motivo)}: ${_esc(tiroTxt(d.ataque.tiro))}.`] : []),
      ...(_num(d.critDatos && d.critDatos.ignora) ? [`${_esc(d.ataque.armaNombre || 'El arma')} ignora ${_fmt(d.critDatos.ignora)} de Resistencia a crítico del defensor.`] : []),
      ...(_num(c.d20extra) ? [`${_esc(d.ataque.armaNombre || 'El arma')} tira ${_fmt(c.d20extra)} d20 más en el crítico.`] : []),
      ...(_num(d.ataque && d.ataque.espalda && d.ataque.espalda.critpot) ? [`Por la espalda: +${_fmt(d.ataque.espalda.critpot)} a tu Crítico potente.`] : []),
      `Nivel del crítico: ${_fmt(c.nivel)}`];
    let cuerpo;
    const viz = criticoVizHtml(d);
    if(!c.critico){
      cuerpo = titulo('no', c.objeto ? '📦 SIN CRÍTICO: ES UN OBJETO' : c.blindado ? '🛡 CRÍTICO ANULADO' : '✘ NO ES CRÍTICO')
        + explica([c.objeto ? `📦 Contra un objeto no hay crítico: ${(d.defensor && d.defensor.nombre) || 'el objeto'} recibe el golpe con su daño normal (entero: no tiene Defensa).`
          : c.blindado ? `🛡 ${(d.defensor && d.defensor.nombre) || 'El defensor'} tiene Blindado: el golpe iba a ser crítico, pero entra como uno normal.`
          : `La diferencia (${_fmt(c.diferencia)}) no alcanza el rango del crítico (${_fmt(c.rango)}${_num(c.resistencia) > 0 ? `, que la Resistencia a crítico del defensor sube ${_fmt(c.resistencia)}` : _num(c.resistencia) < 0 ? `, que el 💢 Punto débil del defensor baja ${_fmt(-_num(c.resistencia))}` : ''}).`, ...lCuenta])
        + viz;
    }else if(!c.d20){
      const puede = esMio(d.atacante) || soyGM() || porOcultoAtq(d);
      cuerpo = titulo('posible', '💥 ' + tituloNivel(_num(c.dados)))
        + explica([`Ya es crítico y el golpe ignora la Defensa. Se tiran ${_fmt(c.dados)} d20 y el mejor decide cuánto se multiplica el daño.`, ...lCuenta])
        + viz
        + tablaCriticoHtml(c, d, 0)
        + `<div class="duelo-contra" style="text-align:center">${puede ? `<button type="button" data-critico>🎲 Tirar ${_fmt(c.dados)} d20</button>` : `<div class="espera duelo-nota">esperando que ${_esc(d.atacante.nombre)} tire el crítico…</div>`}</div>`
        + (puede ? manualCriticoHtml(d) : '');
    }else if(!revelado[d.id + ':d20'] || revelado[d.id + ':d20'] === 'rueda'){
      // 🎲 Primero ruedan en el cuadro (suspenso, haya o no dados 3D) y recién después el resultado, con su efecto (2026-11-05, dueño).
      if(!revelado[d.id + ':d20']){
        revelado[d.id + ':d20'] = 'rueda';
        const t0 = Date.now(), DUR = 1300;
        const tic = () => {
          const els = document.querySelectorAll('#duelo-fondo .duelo-d20.rueda');
          els.forEach(e => { e.textContent = String(1 + Math.floor(Math.random() * 20)); });
          const k = (Date.now() - t0) / DUR;
          if(k < 1) setTimeout(tic, 50 + 220 * k * k);   // cada vez más lento
          else{ revelado[d.id + ':d20'] = 'fx'; if(actual && actual.dato && actual.dato.id === d.id) dibujar(); }
        };
        setTimeout(tic, 30);
      }
      cuerpo = titulo('posible', `🎲 Tirando ${c.d20.length > 1 ? `${_fmt(c.d20.length)} d20` : 'el d20'}…`)
        + `<div class="duelo-d20s">${c.d20.map(() => `<div class="duelo-d20 rueda">${_fmt(1 + Math.floor(Math.random() * 20))}</div>`).join('')}</div>`
        + viz + tablaCriticoHtml(c, d, 0);
    }else{
      // Los d20 como fichas: el más alto destaca con ondas concéntricas.
      const nuevoD20 = revelado[d.id + ':d20'] === 'fx'; revelado[d.id + ':d20'] = true;
      // 💥 El efecto según lo que salió: ×1 nada, ×2 un brillo, ×3 sacudón y onda, ×4 (y el supercrítico) destello, rayos y sacudón fuerte.
      if(nuevoD20){ const nivel = c.supercritico || _num(c.mult) >= 4 ? 4 : _num(c.mult); fxCritico = nivel >= 2 ? nivel : 0; }
      const iMejor = c.d20.indexOf(c.mejor);
      const fichas = `<div class="duelo-d20s">${c.d20.map((x, i) => `<div class="duelo-d20${(c.supercritico ? x === 20 : i === iMejor && _num(c.mult) > 1) ? ' mejor' : i === iMejor ? ' elegido' : ''}${nuevoD20 ? ' nuevo' : ''}" style="animation-delay:${(i * 0.12).toFixed(2)}s">${_fmt(x)}</div>`).join('')}</div>`;
      cuerpo = titulo('si', c.supercritico ? `🌟 ¡SUPERCRÍTICO! ×${_fmt(c.mult)} · ${_fmt(c.supercritico)} VEINTES NATURALES` : `💥 ¡CRÍTICO! ×${_fmt(c.mult)} · ${NOMBRE_MULT[c.mult]}`)
        + fichas
        + explica([c.supercritico
            ? `d20: salieron ${_fmt(c.supercritico)} veintes naturales. Supercrítico: cada 20 vale ×4 y se suman (${Array(c.supercritico).fill('×4').join(' + ')} = ×${_fmt(c.mult)}), sin importar umbrales ni modificadores.`
            : `d20: el mejor fue ${_fmt(c.mejor)}${c.mult > 1 ? '' : ': no alcanza a multiplicar, pero SIGUE siendo crítico y el golpe ignora la Defensa'}.`, ...lCuenta])
        + viz
        + tablaCriticoHtml(c, d, c.mejor);
    }
    const fx = fxCritico; fxCritico = 0;
    if(fx === 4) setTimeout(() => { const f = document.getElementById('duelo-fondo'); if(f){ f.classList.remove('crit-flash'); void f.offsetWidth; f.classList.add('crit-flash'); setTimeout(() => f.classList.remove('crit-flash'), 1000); } }, 60);
    return `<div class="duelo-paso${fx ? ` crit-fx${fx}` : ''}"><h4><span class="n">4</span>Crítico</h4>${cuerpo}</div>`;
  }
  let fxCritico = 0;   // (lo pone el render del resultado nuevo del d20; lo consume el return)

  // Cuántas revelaciones con dados tiene el duelo (el contacto, el Bloqueo, la moneda de un empate, los d20 del crítico,
  // el daño y cada efecto tirado): el cuadro espera a los dados 3D en cada una. La moneda es su propia revelación,
  // aparte de la de contacto/Bloqueo (que ya contaron al llegar las dos tiradas parejas) — así el cuadro también
  // espera a que el d6 quede quieto antes de mostrar quién ganó el empate (2026-09-27, pedido del dueño).
  const nReveal = d => (d.pdg && d.eva ? 1 : 0) + (d.fuerza && d.bloqueo ? 1 : 0)
    + ((d.contacto && d.contacto.moneda) || (d.bloq && d.bloq.moneda) ? 1 : 0)
    + (d.crit && d.crit.d20 ? 1 : 0) + (d.dano ? 1 : 0) + (d.efectos || []).filter(e => e && e.res && !siempreEf(e)).length;

  // Espera a que los dados 3D rueden y queden quietos (o un máximo, por si no hay animación) y llama a cb.
  function esperarDados(cb){
    let hecho = false, empezo = typeof dados !== 'undefined' && dados.rodando > 0, tMax, tMin;   // si los dados ya están rodando, no hace falta esperar a que «empiecen»
    const t0 = Date.now();
    const fin = () => {
      if(hecho) return;
      hecho = true;
      window.removeEventListener('dados-inicio', ini); window.removeEventListener('dados-quietos', quietos);
      clearTimeout(tMax); clearTimeout(tMin);
      setTimeout(cb, 400);   // un instante para verlos quietos
    };
    const ini = () => { empezo = true; };
    const quietos = () => { if(empezo) fin(); };
    window.addEventListener('dados-inicio', ini);
    window.addEventListener('dados-quietos', quietos);
    tMin = setTimeout(() => { if(!empezo) fin(); }, 2200);   // los dados no llegaron a empezar: no se espera más
    tMax = setTimeout(fin, 7000);
  }

  /* 🏁 La cuenta del cierre solo (2026-11-18). Arranca únicamente si el duelo terminó mientras esta pantalla lo miraba (hace menos de 15 s): uno viejo
     reabierto desde la Mesa («🔍 Ver detalle del duelo») para revisarlo no se cierra solo. Tocar el cuadro lo deja abierto; minimizado, igual se cierra.
     ⏸ (2026-11-28, P383) `motivo` = lo que esta pantalla puede usar sobre el duelo (`motivoEspera` de las opciones de la fila): mientras haya, la cuenta
     queda parada y el cuadro dice «Esperando: podés usar…» con «Dejar pasar»; si deja de haber, vuelve a contar 20 s. Después de usar algo de la fila
     (`usoFila`), el duelo vuelto a resolver cuenta sus 20 s aunque haya pasado más tiempo y ya no espera. */
  /* 🪱 La mordida de la Sanguijuela (js/119; N25, 2026-12-24, dueño: «el D6 lo tira el caster; que aparezca un cartel: la sanguijuela muerde, tirá el
     dado de 6»): en lugar de la «Declaración», el cartel con lo que pasa y qué hacer. El resto del cuadro es el de siempre. */
  const esMordidaSang = d => !!(d && d.hab && d.hab.dano && /^🪱 La sanguijuela muerde/.test(String(d.hab.nombre || '')));
  function mordidaSangHtml(d){
    const caras = (String(d.hab.dano.formula || '').match(/d(\d+)/i) || [])[1] || '6', soyAtq = esMio(d.atacante), A = _esc(d.atacante.nombre), B = _esc(d.defensor.nombre);
    const que = d.dano ? '' : soyAtq ? `<div style="font-size:20px;font-weight:800;color:#ffd0d6;margin-top:8px">Tirá el dado de ${caras}</div>` : `<div style="font-size:15px;color:#e8b9c0;margin-top:8px">${A} tira el dado de ${caras}</div>`;
    return `<div class="duelo-paso" data-mordida-sang style="text-align:center;border-color:#a8324a;background:linear-gradient(180deg,#3a1119,#1d1016)"><div style="font-size:52px;line-height:1.1">🪱</div>
      <div style="font-size:24px;font-weight:900;color:#ff8c9c">La sanguijuela muerde a ${B}</div>${que}
      <div class="duelo-nota" style="margin-top:8px">La puso ${A}: se cura la mitad de lo que entre.</div></div>`;
  }
  const MIN_SANG_MS = 4500;   // la mordida baja antes que un duelo común: después viene el intento de arrancarla
  function autoCierreContar(a){
    clearTimeout(a.timer); clearInterval(a.tic); clearTimeout(a.minTimer);
    a.hasta = Date.now() + AUTOCIERRE_MS;
    a.timer = setTimeout(() => { if(autoCierre === a && !a.quieto && !a.espera){ autoCierreParar(); if(actual && actual.id === a.id) cerrar(); } }, AUTOCIERRE_MS);
    // 🗕 baja sola a la tira de abajo (2026-12-04): a los 8 s, o enseguida si el golpe lo dejó en 0
    const cayo = !!(actual && actual.id === a.id && actual.dato && cayoEnDano(actual.dato.dano));
    const espera = a.enTira ? 0 : (cayo ? MIN_CAIDA_MS : actual && actual.id === a.id && esMordidaSang(actual.dato) ? MIN_SANG_MS : MIN_TRAS_MS);
    a.minHasta = Date.now() + espera;
    if(!a.enTira) a.minTimer = setTimeout(() => {
      if(autoCierre !== a || a.quieto || a.espera) return;
      if(actual && actual.id === a.id && !actual.min){ a.solo = true; const ms = bajarALaTira(a.id, cayo); setTimeout(() => { if(autoCierre === a && !a.quieto) autoCierreEnTira(a); }, ms); }
      else if(actual && actual.id === a.id && actual.min){ actual.apartado = false; autoCierreEnTira(a); }   // ya estaba en la tira (cayó: lo bajó la caída)
    }, espera);
    const tic = () => {
      if(autoCierre !== a || a.quieto || a.espera) return;
      const el = document.querySelector('#duelo-fondo [data-autocierre]');
      if(el) el.textContent = autoCierreTxt(a);
      const ch = chips.get(a.id), bt = ch && ch.querySelector('.duelo-chip-txt');
      if(bt && ch._txtBase) bt.textContent = ch._txtBase + resueltoCuentaChip(ch._duelo, Date.now());   // (la misma cuenta que el reloj de las tiras)
    };
    a.tic = setInterval(tic, 500);
    setTimeout(tic, 0);
  }
  function autoCierreArmar(d, terminado, motivo){
    if(!terminado){ if(autoCierre && autoCierre.id === d.id) autoCierreParar(); return; }
    motivo = usoFila.has(d.id) ? '' : (motivo || '');
    if(autoCierre && autoCierre.id === d.id){
      const a = autoCierre;
      if(a.quieto || a.espera === motivo) return;
      if(motivo){ const yaEsperaba = !!a.espera; clearTimeout(a.timer); clearInterval(a.tic); a.espera = motivo; if(!yaEsperaba) esperaContar(a); }
      else { a.espera = ''; clearInterval(a.espTic); autoCierreContar(a); }
      return;
    }
    if(autoCierre) autoCierreParar();
    const desde = resueltoDesde.get(d.id);
    if(d.estado === 'resuelto' && !usoFila.has(d.id) && !(desde && Date.now() - desde < 15000)) return;
    const a = {id: d.id, hasta: Date.now() + AUTOCIERRE_MS, quieto: false, espera: motivo, espDesde: desde || Date.now()};
    autoCierre = a;
    if(!motivo) autoCierreContar(a); else esperaContar(a);
  }
  /* ⏳ El tope de la espera (P383): cuenta desde que esta pantalla vio el duelo resuelto (`resueltoDesde`, que se borra mientras está en pausa por la yeta
     y vuelve a arrancar al resolverse de nuevo). Mientras no hay desde dónde contar (en pausa), no cuenta. Cada medio segundo pone al día el cartel y, al
     llegar a 0, cierra el cuadro (abierto o minimizado). */
  function esperaBase(a){
    if(resueltoDesde.has(a.id)) return (a.espDesde = resueltoDesde.get(a.id));
    const dd = actual && actual.id === a.id ? actual.dato : null;
    if(dd && ((dd.estado !== 'resuelto' && dd.estado !== 'cancelado') || enYeta(dd))) return null;
    return a.espDesde;
  }
  function esperaContar(a){
    clearInterval(a.espTic);
    const tic = () => {
      if(autoCierre !== a || !a.espera){ clearInterval(a.espTic); return; }
      const q = esperaQueda(esperaBase(a), Date.now());
      const el = document.querySelector('#duelo-fondo [data-espera-txt]');
      if(el) el.textContent = esperaTxt(a.espera, q);
      if(q === 0){ autoCierreParar(); if(actual && actual.id === a.id) cerrar(); }
    };
    a.espTic = setInterval(tic, 500);
  }
  // Ya en la tira: los 30 s cuentan desde acá.
  function autoCierreEnTira(a){
    if(a.enTira) return;
    a.enTira = true;
    clearTimeout(a.timer);
    a.hasta = Date.now() + AUTOCIERRE_MS;
    a.timer = setTimeout(() => { if(autoCierre === a && !a.quieto && !a.espera){ autoCierreParar(); if(actual && actual.id === a.id) cerrar(); } }, AUTOCIERRE_MS);
  }
  function autoCierreParar(){ if(!autoCierre) return; clearTimeout(autoCierre.timer); clearInterval(autoCierre.tic); clearInterval(autoCierre.espTic); clearTimeout(autoCierre.minTimer); autoCierre = null; }
  function autoCierreQuieto(){
    if(!autoCierre || autoCierre.quieto || autoCierre.espera) return;
    autoCierre.quieto = true; clearTimeout(autoCierre.timer); clearInterval(autoCierre.tic); clearTimeout(autoCierre.minTimer);
    const el = document.querySelector('#duelo-fondo [data-autocierre]');
    if(el) el.textContent = 'Queda abierto: cerralo cuando quieras.';
  }
  const autoCierreTxt = a => !a.enTira ? `Se minimiza en ${Math.max(0, Math.ceil(((a.minHasta || 0) - Date.now()) / 1000))} s · tocá el cuadro para dejarlo abierto` : `Se cierra solo en ${Math.max(0, Math.ceil((a.hasta - Date.now()) / 1000))} s · tocá el cuadro para dejarlo abierto (se vuelve a abrir desde la Mesa)`;
  function autoCierreHtml(d){
    if(!autoCierre || autoCierre.id !== d.id) return '';
    if(autoCierre.espera && !autoCierre.quieto) return `<div class="chico duelo-espera" data-espera style="margin:10px 0 0"><span data-espera-txt>${_esc(esperaTxt(autoCierre.espera, esperaQueda(esperaBase(autoCierre), Date.now())))}</span> · <button type="button" class="sec" data-dejar-pasar title="No uso nada: cerrá el cuadro (se vuelve a abrir desde la Mesa)">Dejar pasar</button></div>`;
    return `<div class="chico" data-autocierre style="margin:10px 0 0">${_esc(autoCierre.quieto ? 'Queda abierto: cerralo cuando quieras.' : autoCierreTxt(autoCierre))}</div>`;
  }
  /* ⏸ Por qué esta pantalla no deja cerrarse solo un duelo terminado (P383): lo que la fila le ofrece que cambia una tirada de ESE duelo. El Empower no
     cuenta (es para la próxima tirada, no para este duelo). → '' o «podés usar 😈 Enyetar» / «podés usar 😈 Enyetar o 🧚 Golpe de suerte». */
  /* ⏳ Puras (P383, el tope): cuánto le queda a la espera (`desde` = cuándo terminó o se volvió a resolver; null = en pausa, no cuenta → null) y el texto
     del cartel («⏳ Esperando: podés usar 😈 Enyetar (arriba, en «⚡ Entre tiradas») · se cierra en 45 s»). */
  function esperaQueda(desde, ahora, tope){
    if(desde == null || !isFinite(desde)) return null;
    return Math.max(0, desde + (tope == null ? ESPERA_TOPE_MS : tope) - ahora);
  }
  function esperaTxt(motivo, quedaMs){
    const base = `⏳ Esperando: ${motivo} (arriba, en «⚡ Entre tiradas»)`;
    return quedaMs == null ? base : `${base} · se cierra en ${Math.ceil(quedaMs / 1000)} s`;
  }
  const ESPERA_NOMBRE = {enyetar: '😈 Enyetar', reroll: '🧚 Golpe de suerte', moneda: '🪙 Re-roll (WC-Moneda)', polilla: '🦋 la Polilla', impulso: '💍 el anillo', maldeojo: '🧿 Mal de ojo'};
  function motivoEspera(ops){
    const vistos = [];
    (ops || []).forEach(o => { const n = o && !o.motivoNo && ESPERA_NOMBRE[o.clave]; if(n && !vistos.includes(n)) vistos.push(n); });
    if(!vistos.length) return '';
    return 'podés usar ' + (vistos.length === 1 ? vistos[0] : vistos.slice(0, -1).join(', ') + ' o ' + vistos[vistos.length - 1]);
  }
  const queVisto = new Map();   // id del duelo → {t0: cuándo se vio por primera vez, abierto: «ver más»} (se redibuja con cada cambio: el brillo sigue donde iba)
  function queHaceDibujar(f, d){
    const cuerpo = f.querySelector('.duelo-cuerpo'), caja = f.querySelector('.duelo-caja');
    if(!cuerpo || !caja) return;
    // Con el menú minimizado el brillo todavía no empezó a contar: arranca cuando se lo ve.
    const min = f.classList.contains('min'), v = queVisto.get(d.id) || {t0: 0, abierto: false};
    if(!v.t0 && !min) v.t0 = Date.now() + 700;   // (el menú tarda eso en desplegarse desde el token)
    queVisto.set(d.id, v);
    // Solo la descripción, con sus globos (P361: las notas ⚙ / ✋ que hayan quedado pegadas son del detalle).
    const pt = typeof ItemCorto !== 'undefined' && ItemCorto.partes ? ItemCorto.partes(d.ataque.texto) : {hace: d.ataque.texto};
    const x = document.createElement('div'), pasaron = v.t0 ? Date.now() - v.t0 : 0;
    x.className = 'duelo-que' + (v.abierto ? ' abierto' : '');
    x.innerHTML = `<div class="duelo-que-caja${!min && pasaron < 3000 ? ' brilla' : ''}" style="animation-delay:${-pasaron}ms"><b class="t">📜 ${_esc(nombreAtq(d))}</b><div class="duelo-que-txt">${typeof Glosario !== 'undefined' && Glosario.marcar ? Glosario.marcar(pt.hace) : _esc(pt.hace)}</div>
      <button type="button" class="duelo-que-mas" hidden></button></div>`;
    cuerpo.before(x);
    const txt = x.querySelector('.duelo-que-txt'), mas = x.querySelector('.duelo-que-mas');
    const medir = () => {
      x.classList.remove('abierto');
      const largo = txt.scrollHeight > txt.clientHeight + 2;
      x.classList.toggle('abierto', largo && v.abierto);
      mas.hidden = !largo; mas.textContent = v.abierto ? 'ver menos ▴' : 'ver más ▾';
      caja.style.scrollPaddingTop = (x.offsetHeight + 8) + 'px';
    };
    mas.onclick = () => { v.abierto = !v.abierto; medir(); };
    medir();
    // Se dibujó minimizado: al verse (o al cambiar de ancho) se mide y, la primera vez, brilla.
    if(typeof ResizeObserver !== 'undefined'){
      let ancho = x.offsetWidth;
      new ResizeObserver(() => {
        if(x.offsetWidth === ancho || !x.offsetWidth) return;
        ancho = x.offsetWidth; medir();
        if(!v.t0){ v.t0 = Date.now(); const c = x.querySelector('.duelo-que-caja'); c.style.animationDelay = '0ms'; c.classList.add('brilla'); }
      }).observe(x);
    }
  }
  function dibujar(){
    const d = actual && actual.dato;
    const f = document.getElementById('duelo-fondo');
    if(!d || !f || actual.reteniendo) return;
    f.querySelectorAll('[data-manual]').forEach(i => { manual[i.dataset.manual] = i.value; });   // conservar lo tipeado a mano
    f.querySelectorAll('[data-mtirada]').forEach(i => { manual['m:' + d.id + ':' + i.dataset.mtirada] = i.value; });   // ✍ lo escrito en «Elegir manualmente»
    f.querySelectorAll('[data-salvman]').forEach(i => { manual['salv:' + d.id] = i.value; });   // 🔮 el d6 del Orbe, a mano
    { const sm = f.querySelector(`[name="mdef-${d.id}"]:checked`), nm = f.querySelector('[data-mdefn]'); if(sm) manual['mdef:' + d.id] = sm.value; if(nm) manual['mdefn:' + d.id] = nm.value; }
    const nombreAtaque = nombreAtq(d);
    const nuevaClave = k => { const c = d.id + ':' + k; const nuevo = !revelado[c]; revelado[c] = true; return nuevo; };
    const contactoListo = !!(d.pdg && d.eva), bloqueoListo = !!(d.fuerza && d.bloqueo);
    if(!contactoListo) delete revelado[d.id + ':contacto'];   // tras un re-roll, el nuevo resultado vuelve a animarse
    if(!bloqueoListo) delete revelado[d.id + ':bloqueo'];
    if(!d.resultado) delete revelado[d.id + ':resultado'];
    if(!(d.crit && d.crit.d20)) delete revelado[d.id + ':d20'];
    const nuevoContacto = contactoListo ? nuevaClave('contacto') : false;
    const nuevoBloqueo = bloqueoListo ? nuevaClave('bloqueo') : false;
    let cierre = '';
    const desarmando = desarmePendiente(d);
    const pausaYeta = enYeta(d);   // 😈 en pausa por Enyetar (P363 A): el cartel, y nada de lo que sigue
    if(pausaYeta) cierre = yetaHtml(d);
    else if(desarmando && desarmeEsperaAceptar(d)){
      const ds = d.ataque.desarme, quien = d[ds.lado], otro = d[ds.lado === 'atacante' ? 'defensor' : 'atacante'];
      const item = ds.lado === 'atacante' ? ((d.defensa && d.defensa.itemNombre) || 'lo que tenía en la mano') : (d.ataque.armaNombre || 'su arma');
      const puedo = esMio(quien) || soyGM();
      cierre = `<div class="duelo-veredicto bloqueado"><div class="grande">🤺 ¡${_esc(quien.nombre)} desarmó a ${_esc(otro.nombre)}!</div><div class="chico">${_esc(otro.nombre)} pierde ${_esc(item)}: sale volando 2 casillas</div>
        ${puedo ? `<div style="margin-top:14px"><button type="button" class="duelo-aceptar" data-desarme-aceptar>${esMio(quien) ? '✔ Aceptar' : `✔ Aceptar por ${_esc(quien.nombre)}`}</button><div class="chico" style="margin-top:6px;opacity:.85">Al aceptar, el arma sale volando (mirá el mapa)</div></div>` : `<div class="chico" style="margin-top:6px">esperando que ${_esc(quien.nombre)} acepte…</div>`}</div>`;
    }
    else if(desarmando) cierre = `<div class="duelo-veredicto bloqueado"><div class="grande">🤺 …</div><div class="chico">Mirá el mapa: ${_esc(d.ataque.desarme.quien || '')} desarma, el arma sale volando</div></div>`;
    else if(d.estado === 'empate' && d.empate) cierre = empateHtml(d, nuevaClave('empate' + d.empate.par));
    else if(d.estado === 'cancelado' && d.resultado === 'a-mano') cierre = `<div class="duelo-veredicto mitad"><div class="grande">✋ Terminado a mano</div><div class="chico">Lo que faltaba se resuelve con tiradas a mano en la Mesa</div></div>`;
    else if(d.resultado && (d.estado === 'resuelto' || d.fase === 'dano' || d.fase === 'efectos')) cierre = veredictoHtml(d, nuevaClave('resultado'));
    else if(d.estado === 'cancelado') cierre = `<div class="duelo-veredicto fallo"><div class="chico">${d.hab ? 'Cancelado' : 'Duelo cancelado'}</div></div>`;
    // Fin: cuando ya no queda ninguna reacción, un cartel claro y un botón para cerrarlo. «Duelo» es solo para el
    // combate cuerpo a cuerpo de siempre (PdG contra Evasión) — una habilidad (d.hab) usa un texto genérico, para
    // no llamarle "duelo" a un buff sobre uno mismo o un aliado (2026-09-29, pedido del dueño).
    // 🏁 Mientras se pregunta «¿Contraatacás?» (el Contraataque o Devolver gentileza), todavía queda una reacción: sin el cartel de fin (dueño,
    // 2026-11-18: «sacalo»; confundía ver «FIN DEL DUELO · Ya no queda ninguna reacción» debajo de la pregunta).
    const esperaContra = pausaYeta || /data-contra[ >]|está decidiendo…/.test(cierre || '');
    const nuevoFin = d.estado === 'resuelto' && !desarmando && !esperaContra && !revelado[d.id + ':fin'];
    if(d.estado === 'resuelto' && !desarmando && !esperaContra) revelado[d.id + ':fin'] = true;
    const terminado = (d.estado === 'resuelto' && !desarmando && !esperaContra) || d.estado === 'cancelado';
    const filaOps = filaOpciones(d);   // ⚡ la fila entre tiradas (A2)
    autoCierreArmar(d, terminado, motivoEspera(filaOps));   // ⏸ con algo para usar, no se cierra solo (P383)
    const cuentaHtml = autoCierreHtml(d);
    const finHtml = d.estado === 'resuelto' && !desarmando && !esperaContra
      ? `<div class="duelo-fin${nuevoFin ? ' nuevo' : ''}"><div class="grande">🏁 ${d.hab ? 'LISTO' : 'FIN DEL DUELO'}</div><div class="chico">Ya no queda ninguna reacción por resolver.</div><button type="button" data-fin-duelo>${d.hab ? 'Listo, cerrar' : 'Terminar duelo'}</button>${cuentaHtml}</div>`
      : d.estado === 'cancelado' ? `<div class="duelo-fin"><div class="grande">🏁 ${d.resultado === 'a-mano' ? 'TERMINADO A MANO' : d.hab ? 'CANCELADO' : 'DUELO CANCELADO'}</div><button type="button" data-fin-duelo>${d.hab ? 'Cerrar' : 'Terminar duelo'}</button>${cuentaHtml}</div>` : '';
    const puedoCancelar = abierto(d) && (soyGM() || d.creadoPor === yo());
    const min = f.classList.contains('min');
    const cajaAntes = f.querySelector('.duelo-caja'), scrollAntes = cajaAntes ? cajaAntes.scrollTop : 0;   // al redibujar no se pierde dónde estaba
    const mostrarBloqueo = (d.fase === 'bloqueo' || !!d.bloq || (d.estado === 'empate' && d.empate && d.empate.par === 'bloqueo') || !!d.fuerza) && !yetaFrena(d, 'fuerza');
    f.innerHTML = `<div class="duelo-caja">
      <div class="duelo-cab"><span>${d.hab ? '✨' : '⚔'} ${_esc(nombreAtaque)}</span><div class="bt"><button type="button" data-min title="Minimizar (queda el botón «${d.hab ? 'Ver ejecución' : 'Ver duelo'}»)">—</button>${enCurso(d) ? '' : '<button type="button" data-x title="Cerrar">✕</button>'}</div></div>
      <div class="duelo-cuerpo">
        ${ocultoPorOjo(d) ? `<div class="duelo-interpuesto duelo-por-ojo">👁 Lo ves porque estás revelando lo oculto: <b>${_esc(d.defensor.nombre)}</b> está escondido y este duelo lo ve solo su bando. Si hace falta, lo podés resolver a mano (✋).</div>` : ''}
        ${ocultoCartelHtml(d)}
        ${d.defensor && d.defensor.interpuesto ? `<div class="duelo-interpuesto">🛡 Ahora le pega a <b>${_esc(d.defensor.nombre)}</b>: se interpuso${d.defensor.interpuesto.aliado ? ` por ${_esc(d.defensor.interpuesto.aliado)}` : ''}</div>` : ''}
        ${esMordidaSang(d) ? mordidaSangHtml(d) : `<div class="duelo-paso"><h4><span class="n">1</span>Declaración</h4>
          <div class="duelo-vs">
            <div class="duelo-lado atq"><div class="rol">${d.hab ? 'Usa la habilidad' : 'Ataca'}</div><div class="nom">${_esc(d.atacante.nombre)}</div><div class="sub">${d.hab ? _esc(d.hab.nombre) + (d.hab.tira ? ' · tira ' + _esc(d.hab.tira.etq) : '') + (!modsPublico(d) && _num(d.ataque && d.ataque.carancho) > 0 ? ` · 🦅 +${_fmt(d.ataque.carancho)} Ojo de carancho (el rival tiene un estado malo)` : '') + (!modsPublico(d) && _num(d.ataque && d.ataque.quieto) > 0 ? ` · 💍 Foco: +${_fmt(d.ataque.quieto)} ${_esc((d.hab.tira && d.hab.tira.etq) || 'PdG.Esp')}` : '') + (sigiloTxt(d) ? ' · ' + _esc(sigiloTxt(d)) : '') + (trincheraDueloTxt(d) ? ' · ' + trincheraDueloTxt(d) : '') : (d.ataque.armaNombre ? 'con ' + _esc(d.ataque.armaNombre) : 'sin arma') + ' · Tipo ' + _fmt(_num(d.ataque.tipoDado)) + (modsTxt(d, modsPublico(d)) ? ' · ' + (typeof Glosario !== 'undefined' ? Glosario.marcar(modsTxt(d, modsPublico(d))) : _esc(modsTxt(d, modsPublico(d)))) : '')}</div></div>
            <div class="vs">VS</div>
            <div class="duelo-lado def"><div class="rol">${d.hab ? (d.hab.sinOposicion ? 'Objetivo' : 'Se resiste') : 'Defiende'}</div><div class="nom">${_esc(d.defensor.nombre)}</div><div class="sub">${_esc(tipoTxt(d.defensor))}${d.defensa ? ' · ' + _esc(nombreDefensa(d)) : ''}</div></div>
          </div></div>`}
        ${d.hab && d.hab.sinOposicion ? '' : `<div class="duelo-paso"><h4><span class="n">2</span>${d.hab ? '' : 'Contacto: '}${_esc(etqTira(d))} contra ${d.defensa || (d.hab && d.hab.contra.length === 1) ? _esc(etqContra(d)) : evaFija(d) ? 'Evasión' : 'la defensa que elija'}</h4>
          <div class="duelo-tiros">${cajaHtml(d, 'pdg', 'eva', nuevoContacto)}${cajaHtml(d, 'eva', 'pdg', nuevoContacto)}</div>
          ${miniHtml(d, 'contacto')}
        </div>`}
        ${mostrarBloqueo ? `<div class="duelo-paso"><h4><span class="n">3</span>${d.ataque && d.ataque.desarme ? '🤺 Desarmar: ' : 'Bloqueo: '}Fuerza del golpe contra Bloqueo</h4>${desarmeAvisoHtml(d)}
          ${contraPrePendiente(d) ? contraPreHtml(d) : `<div class="duelo-tiros">${cajaHtml(d, 'fuerza', 'bloqueo', nuevoBloqueo)}${cajaHtml(d, 'bloqueo', 'fuerza', nuevoBloqueo)}</div>
          ${miniHtml(d, 'bloqueo')}`}
        </div>` : ''}
        ${d.fase === 'dodge' ? dodgeHtml(d, nuevaClave('dodge')) : ''}
        ${filaHtml(d, filaOps)}${yetaAvisoHtml(d)}
        ${d.crit && !pausaYeta ? criticoHtml(d) : ''}
        ${(d.fase === 'dano' || d.dano) && !pausaYeta ? danoHtml(d) : ''}
        ${pausaYeta ? '' : efectosHtml(d)}
        ${cierre}
        ${finHtml}
        <div class="duelo-pie">
          ${puedoCancelar ? `<button type="button" class="sec" data-amanoduelo title="Corta ${d.hab ? 'la ejecución' : 'el duelo'} donde está: lo que falta se resuelve con tiradas a mano en la Mesa">✋ Terminar a mano</button>` : ''}
          ${puedoCancelar ? `<button type="button" class="sec" data-cancelarduelo>Cancelar${d.hab ? '' : ' duelo'}</button>` : ''}
          <button type="button" class="sec" data-min2>Minimizar</button>
          ${enCurso(d) ? '' : '<button type="button" class="sec" data-x2>Cerrar</button>'}
        </div>
      </div></div>`;
    if(min) f.classList.add('min');
    // 📜 El texto de la habilidad o del arma (2026-10-15, dueño: «para saber qué está sucediendo y qué debería suceder»). Desde el 2026-12-24 (N38) va
    // adentro del menú, arriba de los pasos y fijo al bajar, con tres renglones y «ver más». Viaja en `ataque.texto` (lo arma crear()).
    if(d.ataque && d.ataque.texto) queHaceDibujar(f, d);
    // El paso en curso (el último que aparece, mientras el duelo siga abierto) late para llamar la atención.
    if(d.estado !== 'resuelto' && d.estado !== 'cancelado'){
      const pasos = f.querySelectorAll('.duelo-paso');
      if(pasos.length > 1) pasos[pasos.length - 1].classList.add('activo');
    }
    // Scroll: si cambió el paso en curso (o el duelo terminó) se enfoca ese recuadro; si solo se actualizó algo del mismo paso, se queda donde estaba.
    const caja = f.querySelector('.duelo-caja');
    if(caja){
      const clave = d.id + '|' + f.querySelectorAll('.duelo-paso').length + '|' + d.fase + '|' + d.estado + '|' + (d.empate ? d.empate.par : '');
      const cambio = f.dataset.pasoClave !== clave;
      f.dataset.pasoClave = clave;
      if(!cambio) caja.scrollTop = scrollAntes;
      else{
        const objetivo = f.querySelector('.duelo-paso.activo') || f.querySelector('.duelo-fin');
        if(objetivo) caja.scrollTop += objetivo.getBoundingClientRect().top - caja.getBoundingClientRect().top - Math.max(70, ((f.querySelector('.duelo-que') || {}).offsetHeight || 0) + 12);
      }
    }
    f.querySelector('[data-min]').onclick = minimizar;
    f.querySelector('[data-min2]').onclick = minimizar;
    const bx = f.querySelector('[data-x]'), bx2 = f.querySelector('[data-x2]');   // (solo con el duelo terminado: en curso, minimizar o cancelar)
    if(bx) bx.onclick = cerrarOMinimizar;
    if(bx2) bx2.onclick = cerrarOMinimizar;
    const bc = f.querySelector('[data-cancelarduelo]');
    if(bc) bc.onclick = () => cancelarDuelo(d);
    const bm = f.querySelector('[data-amanoduelo]');
    if(bm) bm.onclick = () => terminarAMano(d);
    // Un duelo cancelado se cierra solo en todas las pantallas (2026-10-13, dueño: quedaban abiertos «Duelo cancelado» en los mapas de los demás
    // esperando un «Terminar duelo»): se ve 4 segundos y se va. Si en el medio se abrió otro duelo, no lo toca.
    if(d.estado === 'cancelado' && f.dataset.autocierre !== d.id){
      f.dataset.autocierre = d.id;
      setTimeout(() => { if(actual && actual.id === d.id && actual.dato && actual.dato.estado === 'cancelado') cerrar(); }, 4000);
    }
    const bDodgeResolver = f.querySelector('[data-dodge-resolver]');
    if(bDodgeResolver) bDodgeResolver.onclick = () => {
      bDodgeResolver.disabled = true;
      let adentro = true;
      try{ adentro = !!cfgEscuchar.chequearDodge(d); }catch(err){ console.error('Duelo: chequearDodge', err); }
      resolverDodge(d.id, !adentro).catch(err => { console.error(err); _toast('No se pudo resolver el dodge roll'); bDodgeResolver.disabled = false; });
    };
    const bDodgeSi = f.querySelector('[data-dodge-si]');
    if(bDodgeSi) bDodgeSi.onclick = () => {   // 🌩 «Sí, esquiva»: el cuadro se aparta y el mapa muestra el cartel para arrastrar el token (js/13 dodgeSi)
      minimizar();
      if(typeof cfgEscuchar.dodgeSi === 'function') try{ cfgEscuchar.dodgeSi(d); }catch(err){ console.error('Duelo: dodgeSi', err); }
    };
    f.querySelectorAll('[data-dodge-manual]').forEach(b => b.onclick = () => {
      f.querySelectorAll('[data-dodge-manual]').forEach(x => x.disabled = true);
      resolverDodge(d.id, b.dataset.dodgeManual === '1').catch(err => { console.error(err); _toast('No se pudo resolver el dodge roll'); });
    });
    f.querySelectorAll('[data-par]').forEach(b => b.onclick = () => {
      const [q, e] = b.dataset.par.split(':');
      f.querySelectorAll('[data-par]').forEach(x => x.disabled = true);
      elegirParidad(d.id, q, e).catch(err => { console.error(err); _toast('No se pudo tirar el desempate'); });
    });
    f.querySelectorAll('[data-ppt-elegir]').forEach(b => b.onclick = () => {
      f.querySelectorAll('[data-par], [data-ppt-elegir]').forEach(x => x.disabled = true);
      elegirPpt(d.id).catch(err => { console.error(err); _toast('No se pudo empezar el piedra, papel o tijera' + (err && err.code === 'permission-denied' ? ' (sin permiso)' : '')); });
    });
    f.querySelectorAll('[data-ppt-ver]').forEach(b => b.onclick = () => { if(typeof PPT !== 'undefined') PPT.mostrar(b.dataset.pptVer); });
    f.querySelectorAll('[data-tirar]').forEach(b => b.onclick = () => {
      const campo = b.dataset.tirar;
      b.disabled = true; b.textContent = 'Tirando…';
      enviar(campo === 'pdg' || campo === 'fuerza' ? d.atacante : d.defensor, {tipo: 'duelo-tirar', id: d.id, campo, flash: flashSel[d.id + ':' + campo] || ''});
      setTimeout(() => { if(actual && actual.dato && !actual.dato[campo]) dibujar(); }, 8000);
    });
    f.querySelectorAll('[data-desarme-aceptar]').forEach(b => b.onclick = () => { b.disabled = true; desarmeAceptar(d.id); });
    f.querySelectorAll('[data-desarmar]').forEach(b => b.onclick = async () => {   // 🤺 elegir Desarmar y tirar (js/62 cobra y lo marca)
      const campo = b.dataset.desarmar, lado = campo === 'fuerza' ? 'atacante' : 'defensor';
      f.querySelectorAll('[data-desarmar],[data-tirar]').forEach(x => x.disabled = true);
      let ok = false;
      try{ ok = typeof window.dueloDesarmar === 'function' && await window.dueloDesarmar(d.id, lado); }catch(err){ console.error('Desarmar:', err); }
      if(!ok){ dibujar(); return; }
      enviar(d[lado], {tipo: 'duelo-tirar', id: d.id, campo, flash: ''});
      setTimeout(() => { if(actual && actual.dato && !actual.dato[campo]) dibujar(); }, 8000);
    });
    f.querySelectorAll('[data-def]').forEach(b => b.onclick = async () => {
      const o = (opciones[d.id] || [])[Number(b.dataset.def)];
      if(!o) return;
      // ⚖ Ya en No2 negativos (2026-11-03, dueño): «la regla dice que no podés hacerlo» — respetarla o hacerlo igual (con la mesa).
      let forzarNo2 = false;
      if(o.reglaNo2 && typeof Combatiente !== 'undefined' && Combatiente.reglaNo2){
        if(!(await Combatiente.reglaNo2(o.reglaNo2))) return;
        forzarNo2 = true;
      }
      f.querySelectorAll('[data-def]').forEach(x => x.disabled = true);
      enviar(d.defensor, {tipo: 'duelo-tirar', id: d.id, campo: 'eva', modo: o.modo, itemId: o.itemId || '', flash: flashSel[d.id + ':eva'] || '', ...(forzarNo2 ? {forzarNo2: true} : {})});
      setTimeout(() => { if(actual && actual.dato && !actual.dato.eva){ opcionesPedidas.delete(d.id); dibujar(); } }, 8000);
    });
    f.querySelectorAll('[data-flash]').forEach(b => b.onclick = () => {   // marcar o desmarcar el Flash de esta tirada
      const [campo, habId] = b.dataset.flash.split(':'), k = d.id + ':' + campo;
      flashSel[k] = flashSel[k] === habId ? '' : habId;
      dibujar();
    });
    f.querySelectorAll('[data-tirarpor]').forEach(b => b.onclick = () => tirarPorAusente(d, b.dataset.tirarpor));
    f.querySelectorAll('[data-mtg]').forEach(c => c.onchange = () => { const k = d.id + ':' + c.dataset.mtg; if(c.checked) manualAbierto.add(k); else manualAbierto.delete(k); dibujar(); });   // ✍
    f.querySelectorAll('[data-musar]').forEach(b => b.onclick = () => usarManual(d, b.dataset.musar));
    // ✍ El crítico y los efectos a mano (2026-10-17).
    const bcm = f.querySelector('[data-critusar]');
    if(bcm) bcm.onclick = () => {
      const inp = f.querySelector('[data-critman]'), txt = String(inp ? inp.value : '');
      const tiros = (txt.match(/\d+/g) || []).map(Number).filter(n => n >= 1 && n <= 20);
      if(!tiros.length){ _toast('Escribí los d20 que salieron (de 1 a 20)'); return; }
      manual['crit:' + d.id] = txt; manualAbierto.delete(d.id + ':critico'); bcm.disabled = true;
      tirarCritico(d.id, tiros).catch(err => { console.error(err); _toast('No se pudo anotar el crítico'); });
    };
    f.querySelectorAll('[data-efman]').forEach(b => b.onclick = () => {
      const [i, ok] = String(b.dataset.efman).split(':');
      b.disabled = true;
      tirarEfecto(d.id, Number(i), {exito: ok === '1'}).catch(err => { console.error(err); _toast('No se pudo anotar el efecto'); });
    });
    f.querySelectorAll('[data-mdef]').forEach(rb => rb.onchange = () => { manual['mdef:' + d.id] = rb.value; });
    const brd = f.querySelector('[data-reintentar-def]');
    if(brd) brd.onclick = () => { opcionesPedidas.delete(d.id); delete opcionesFalla[d.id]; delete opciones[d.id]; dibujar(); };
    const btt = f.querySelector('[data-ef-tirar-todos]');
    if(btt) btt.onclick = () => { btt.disabled = true; btt.textContent = 'Tirando…'; tirarEfectos(d.id).catch(err => { console.error(err); _toast('No se pudieron tirar los efectos'); }); };
    f.querySelectorAll('[data-ef-tirar]').forEach(b => b.onclick = () => { b.disabled = true; b.textContent = 'Tirando…'; tirarEfecto(d.id, Number(b.dataset.efTirar)).catch(err => { console.error(err); _toast('No se pudo tirar el efecto'); }); });
    // 🚫 (2026-11-02) Antes de pedir la aplicación, la pantalla de quien lo usa puede elegir algo (la Anulación: qué estado mágico le saca):
    // cfgEscuchar.antesDeAplicar(d, ef) → cambios extra para el efecto ({anulaElegido}), {} si no hay nada que elegir, o null si se canceló.
    f.querySelectorAll('[data-ef-aplicar]').forEach(b => {
      b.onclick = () => { b.disabled = true; efAplicarPedir(d, Number(b.dataset.efAplicar)).then(ok => { if(!ok && b.isConnected) b.disabled = false; }); };
      efAutoArmar(d, Number(b.dataset.efAplicar), b);   // ⏱ se aprieta solo (2026-12-17)
    });
    f.querySelectorAll('[data-ef-mano]').forEach(b => b.onclick = () => { b.disabled = true; marcarEfecto(d.id, Number(b.dataset.efMano), {aplicado: true, aplicar: '', nota: 'a mano'}).catch(err => console.error(err)); });
    const bft = f.querySelector('[data-ef-terminar]');
    if(bft) bft.onclick = () => terminarEfectos(d.id).catch(err => console.error(err));
    const bsv = f.querySelector('[data-salvaje-tirar]');   // 🔮 el d6 del Orbe salvaje (2026-11-19)
    if(bsv) bsv.onclick = () => { bsv.disabled = true; bsv.textContent = 'Tirando…'; tirarSalvaje(d).finally(() => { if(bsv.isConnected) bsv.disabled = false; }); };
    const bsu = f.querySelector('[data-salvusar]');
    if(bsu) bsu.onclick = () => { const inp = f.querySelector('[data-salvman]'), v = inp ? inp.value : ''; manual['salv:' + d.id] = v; bsu.disabled = true;
      tirarSalvaje(d, v).then(ok => { if(ok) manualAbierto.delete(d.id + ':salvaje'); }).finally(() => { if(bsu.isConnected) bsu.disabled = false; }); };
    const bmg = f.querySelector('[data-magico-tirar]');
    if(bmg) bmg.onclick = () => { bmg.disabled = true; bmg.textContent = 'Tirando…'; tirarMagico(d).finally(() => { if(bmg.isConnected) bmg.disabled = false; }); };
    const bdt = bmg ? null : f.querySelector('[data-dano-tirar]');
    if(bdt) bdt.onclick = () => { bdt.disabled = true; bdt.textContent = 'Tirando…'; enviar(d.atacante, {tipo: 'duelo-tirar', id: d.id, campo: 'dano', flash: flashSel[d.id + ':dano'] || ''}); setTimeout(() => { if(actual && actual.dato && !actual.dato.dano) dibujar(); }, 8000); };
    const bac = f.querySelector('[data-dano-aceptar]');
    if(bac) bac.onclick = () => { bac.disabled = true; bac.textContent = 'Aplicando…'; aceptarDano(d.id).catch(err => { console.error(err); _toast('No se pudo aplicar el daño'); bac.disabled = false; }); };
    const bot = f.querySelector('[data-dano-otro]');
    if(bot) bot.onclick = () => { otroValorAbierto.add(d.id); dibujar(); setTimeout(() => { const i = document.querySelector('#duelo-fondo [data-dano-valor]'); if(i){ i.focus(); i.select(); } }, 30); };
    const bon = f.querySelector('[data-dano-otro-no]');
    if(bon) bon.onclick = () => { otroValorAbierto.delete(d.id); delete manual['otro:' + d.id]; dibujar(); };
    const biv = f.querySelector('[data-dano-valor]');
    if(biv) biv.oninput = () => { manual['otro:' + d.id] = biv.value; };
    const bok = f.querySelector('[data-dano-valor-ok]');
    if(bok) bok.onclick = () => {
      const txt = String((biv && biv.value) || '').trim();
      if(!/^\d+$/.test(txt)){ _toast('Escribí un número entero (0 o más)'); return; }
      bok.disabled = true; bok.textContent = 'Aplicando…';
      aceptarDano(d.id, Number(txt), _num(bok.dataset.sug)).then(() => { otroValorAbierto.delete(d.id); delete manual['otro:' + d.id]; })
        .catch(err => { console.error(err); _toast('No se pudo aplicar el daño'); bok.disabled = false; });
    };
    const bam = f.querySelector('[data-aplicar-mano]');
    if(bam) bam.onclick = () => { const v = Math.max(0, Math.round(_num((f.querySelector('[data-manual="recibido"]') || {}).value))); guardarAplicacion(d.id, {manual: true, golpe: v, recibido: v, mult: 1, crudo: d.dano.crudo, motivoManual: 'lo aplicó el GM a mano'}).catch(err => console.error(err)); };
    const bcr = f.querySelector('[data-critico]');
    if(bcr) bcr.onclick = () => { bcr.disabled = true; bcr.textContent = 'Tirando…'; tirarCritico(d.id).catch(err => { console.error(err); _toast('No se pudo tirar el crítico'); }); };
    f.querySelectorAll('[data-reroll]').forEach(brr => brr.onclick = () => {
      const [lado, campo, con] = brr.dataset.reroll.split(':');
      f.querySelectorAll('[data-reroll]').forEach(x => { x.disabled = true; });
      enviar(d[lado], {tipo: 'duelo-reroll', id: d.id, campo, ...(con ? {con} : {})});
      delete rerollInfo[d.id + ':' + lado]; rerollPedidas.delete(d.id + ':' + lado);
      setTimeout(() => { if(actual && actual.dato) dibujar(); }, 4000);
    });
    // ⚡ La fila entre tiradas (A2): cada botón pausa el duelo y hace lo suyo.
    f.querySelectorAll('[data-fila]').forEach(b => b.onclick = async () => {
      const o = filaOps[Number(b.dataset.fila)];
      if(!o) return;
      f.querySelectorAll('[data-fila]').forEach(x => { x.disabled = true; });
      let ok = false;
      try{ ok = o.clave === 'moneda' && !o.cerrado ? await filaUsarMoneda(d, o) : !!(cfgEscuchar.usarFila && await cfgEscuchar.usarFila(d, o)); }
      catch(err){ console.error('Duelo: la fila', err); _toast('No se pudo usar: ' + (err.message || err)); }
      if(ok) usoFila.add(d.id);   // ⏸ ya lo usó: al volver a terminar, se cierra solo como cualquiera (P383)
      if(!ok && actual && actual.dato) dibujar();
    });
    const bfa = f.querySelector('[data-fila-abrir]');
    if(bfa) bfa.onclick = () => { filaAbierta.add(d.id); dibujar(); };
    const bfc = f.querySelector('[data-fila-cerrar]');
    if(bfc) bfc.onclick = () => { filaAbierta.delete(d.id); dibujar(); };
    yetaSubConectar(f);   // 😈 el paso de la maldición, adentro de este cuadro (A3)
    const byr = f.querySelector('[data-yeta-repetir]');
    if(byr) byr.onclick = async () => {
      byr.disabled = true; byr.textContent = 'Tirando…';
      let ok = false;
      try{
        if(cfgEscuchar.yetaRepetir) ok = await cfgEscuchar.yetaRepetir(d);
        else{ const y = d.ataque.yeta, rp = y.repetir || {}; ok = !!(await enyetarTirada(d.id, y.lado, 'peor', {campo: y.campo, yeta: true, ...(rp.hijo ? {hijo: rp.hijo} : {}), ...(rp.castigo ? {castigo: rp.castigo} : {})})); }
      }catch(err){ console.error(err); }
      if(!ok){ _toast('No se pudo repetir la tirada'); byr.disabled = false; dibujar(); }
    };
    const bys = f.querySelector('[data-yeta-seguir]');
    if(bys) bys.onclick = () => { bys.disabled = true; bys.textContent = 'Siguiendo…'; yetaSeguir(d.id, soyGM() ? 'lo decidió el GM' : `${(d.ataque.yeta || {}).porNombre || 'quien la usaba'} lo dejó`)
      .then(ok => { if(!ok) dibujar(); }).catch(err => { console.error(err); _toast('No se pudo seguir el duelo'); bys.disabled = false; }); };
    const bfin = f.querySelector('[data-fin-duelo]');
    { const bdp = f.querySelector('[data-dejar-pasar]'); if(bdp) bdp.onclick = () => { usoFila.add(d.id); cerrar(); }; }   // ⏸ «Dejar pasar» (P383)
    { const caja = f.querySelector('.duelo-caja'); if(caja && autoCierre && autoCierre.id === d.id && !autoCierre.quieto && !autoCierre.espera) caja.addEventListener('pointerdown', ev => { if(!ev.target.closest('[data-fin-duelo]')) autoCierreQuieto(); }, {once: true}); }
    if(bfin){ bfin.onclick = cerrar; if(nuevoFin){ try{ bfin.scrollIntoView({behavior: 'smooth', block: 'nearest'}); }catch(err){} } }
    const bcon = f.querySelector('[data-contra]');
    if(bcon) bcon.onclick = () => { bcon.disabled = true; enviar(d.defensor, {tipo: 'duelo-contra', id: d.id}); };
    const bcp = f.querySelector('[data-contrapre]');
    if(bcp) bcp.onclick = () => { bcp.disabled = true; enviar(d.defensor, {tipo: 'duelo-contra', id: d.id, pre: true}); };
    const bcpNo = f.querySelector('[data-contrapre-no]');
    if(bcpNo) bcpNo.onclick = () => {
      bcpNo.disabled = true;
      col().doc(d.id).update({'defensa.contraPre': 'no'}).catch(err => { console.error('Duelo: no se pudo anotar «no contraatacar»', err); bcpNo.disabled = false; _toast('No se pudo anotar la respuesta: probá de nuevo'); });
    };
    const bconNo = f.querySelector('[data-contra-no]');
    if(bconNo) bconNo.onclick = () => {
      bconNo.disabled = true;
      col().doc(d.id).update({contra: 'no'}).catch(err => { console.error('Duelo: no se pudo anotar «no contraatacar»', err); bconNo.disabled = false; _toast('No se pudo anotar la respuesta: probá de nuevo'); });
    };
  }

  /* ---------- las tiradas: lo que corre en la página del dueño (iframe del mapa o página suelta) ---------- */
  const RE_CAMPO = {pdg: /pdg/i, eva: /evasi|parry/i, fuerza: /fuerza/i, bloqueo: /bloqueo/i, dano: /da[ñn]o/i};

  async function ejecutar(m, hk){
    const h = hk || hooks();
    if(!h || !disponible()) return;
    try{
      const doc = await col().doc(m.id).get();
      if(!doc.exists) return;
      const d = {id: m.id, ...doc.data()};
      if(m.tipo === 'duelo-opciones'){
        const ops = conVistas(d, (h.soy && h.soy(d.defensor)) ? (d.hab ? opcionesHab(d, h) : Combatiente.nombresContraDisparo(Combatiente.sinParryDelAtaque((h.opcionesDefensa ? h.opcionesDefensa(d) : []) || [], d), d)) : null, h);   // null = este personaje/creep no es el mío
        if(enIframe()) window.parent.postMessage({tipo: 'duelo-opciones-res', id: d.id, opciones: ops}, location.origin);
        else recibirOpciones(d.id, ops);
        return;
      }
      if(m.tipo === 'duelo-reroll-info'){   // ¿tengo una moneda de re-roll?
        const lado = m.lado === 'defensor' ? d.defensor : d.atacante;
        const info = (h.soy && h.soy(lado) && h.rerollInfo) ? (h.rerollInfo(d) || {disponible: false}) : {disponible: false};
        if(enIframe()) window.parent.postMessage({tipo: 'duelo-reroll-info-res', id: d.id, lado: m.lado, info}, location.origin);
        else recibirRerollInfo(d.id, m.lado, info);
        return;
      }
      if(m.tipo === 'duelo-reroll'){   // usar la moneda: verifica, cobra, reabre la tirada y tira la moneda
        const lado = campoDeLado(m.campo) === 'atacante' ? d.atacante : d.defensor;
        let vale = puedeReabrir(d, m.campo, 'moneda') || monedaDeshace(d, m.campo);
        if(!vale){   // (la pausa recién puesta puede no haber llegado todavía a la copia de esta pantalla: se lee de nuevo, del servidor)
          await new Promise(r => setTimeout(r, 700));
          try{ const d2 = await col().doc(m.id).get({source: 'server'}); if(d2.exists){ Object.assign(d, d2.data()); vale = puedeReabrir(d, m.campo, 'moneda') || monedaDeshace(d, m.campo); } }catch(err){}
        }
        // (2026-12-04, probando el deshacer con la wildcard: 2 de 5 veces salía «ya no se puede repetir» sin gastar nada; un segundo intento a los 1,5 s)
        const listo = () => !!(h.soy && h.soy(lado) && h.rerollUsar) && vale;
        if(!listo()){
          await new Promise(r => setTimeout(r, 1500));
          try{ const d3 = await col().doc(m.id).get({source: 'server'}); if(d3.exists){ Object.assign(d, d3.data()); vale = puedeReabrir(d, m.campo, 'moneda') || monedaDeshace(d, m.campo); } }catch(err){}
        }
        if(!listo()){ console.warn('Duelo: la moneda no se pudo usar', JSON.stringify({soy: !!(h.soy && h.soy(lado)), usar: !!h.rerollUsar, vale, yeta: !!(d.ataque && d.ataque.yeta), estado: d.estado})); _toast('Esa tirada ya no se puede repetir'); return; }   // (↩ o sobre el último duelo terminado: Enyetar C)
        await h.rerollUsar(d, m.campo, m.con === 'wildcard' ? 'wildcard' : m.con === 'moneda' ? 'moneda' : undefined);
        return;
      }
      if(m.tipo === 'duelo-vista'){   // ¿qué dado tirás en esta tirada, y de dónde sale? (2026-10-08)
        const lado = ladoDeCampo(d, m.campo);
        let v = null;
        try{ v = (h.soy && h.soy(lado) && typeof h.vista === 'function') ? (h.vista(d, m.campo) || null) : null; }catch(err){ console.error('Duelo: vista', err); }
        if(enIframe()) window.parent.postMessage({tipo: 'duelo-vista-res', id: d.id, campo: m.campo, vista: v}, location.origin);
        else recibirVista(d.id, m.campo, v);
        return;
      }
      if(m.tipo === 'duelo-flash'){   // ¿qué Flash tengo para esta tirada?
        const lado = (m.campo === 'pdg' || m.campo === 'fuerza' || m.campo === 'dano') ? d.atacante : d.defensor;
        const ops = (h.soy && h.soy(lado) && h.flashOpciones) ? (h.flashOpciones(d, m.campo) || []) : [];
        if(enIframe()) window.parent.postMessage({tipo: 'duelo-flash-res', id: d.id, campo: m.campo, opciones: ops}, location.origin);
        else recibirFlash(d.id, m.campo, ops);
        return;
      }
      if(m.tipo === 'duelo-contra' && m.pre){   // ⚔ Contraataque antes del Bloqueo (2026-11-11): Sí → golpe parado sin daño + el contraataque
        if(!h.soy || !h.soy(d.defensor) || !h.armaContra || !contraPrePendiente(d)) return;
        const arma = h.armaContra(d) || {};
        const sinC = motivoContra(d, arma);   // ⚔ solo cuerpo a cuerpo (2026-11-27)
        if(sinC){ _toast('No se puede contraatacar: ' + sinC); return; }
        const err = h.contraEsquivaPagar ? await h.contraEsquivaPagar(d, arma) : 'esta página no sabe cobrar el Contraataque';
        if(err){ _toast('No se pudo contraatacar: ' + err); return; }
        if(h.contraPreparar) await h.contraPreparar(d, arma);   // ⚔ un creep con la otra arma: esa queda en la mano (2026-11-27)
        const tok = {id: d.atacante.tokenId, nombre: d.atacante.nombre, tipo: d.atacante.tipo, fichaId: d.atacante.ref, duenoUid: d.atacante.uid};
        await col().doc(d.id).update({'defensa.contraPre': 'si', resultado: 'fallo', fase: 'fin', estado: 'resuelto'});
        const nid = await crear({yo: {ref: d.defensor.ref, tipo: d.defensor.tipo, nombre: d.defensor.nombre}, ataque: {tipo: 'contra', armaId: arma.armaId || '', armaNombre: arma.armaNombre || '', tipoDado: arma.tipoDado || 8, ...(arma.tiro ? {rango: true} : {contraHab: true}), ...(arma.armaCreepId ? {armaCreepId: arma.armaCreepId} : {}), ...(arma.maestria ? {maestria: arma.maestria} : {})}}, tok, d.defensor.tokenId, d.id);
        if(nid) await col().doc(d.id).update({contra: nid});
        return;
      }
      if(m.tipo === 'duelo-contra'){
        const porPasiva = contraPorPasiva(d), alEsquivar = contraPorHab(d) && d.defensa.contraAlcanza;   // ⚔ reglas del 2026-11-05   // ⚔ Contraataque (Warrior; el creep, también tras el Parry)
        if(!h.soy || !h.soy(d.defensor) || !h.armaContra || (!porPasiva && !alEsquivar) || d.contra || (d.contacto && d.contacto.dodgeArco && !d.contacto.dodgeHecho)) return;
        const arma = h.armaContra(d) || {};
        const sinC = motivoContra(d, arma);   // ⚔ solo cuerpo a cuerpo (2026-11-27)
        if(sinC){ _toast('No se puede contraatacar: ' + sinC); return; }
        if(alEsquivar){
          const err = h.contraEsquivaPagar ? await h.contraEsquivaPagar(d, arma) : 'esta página no sabe cobrar el Contraataque';
          if(err){ _toast('No se pudo contraatacar: ' + err); return; }
        }
        if(h.contraPreparar) await h.contraPreparar(d, arma);   // ⚔ un creep con la otra arma: esa queda en la mano (2026-11-27)
        const tok = {id: d.atacante.tokenId, nombre: d.atacante.nombre, tipo: d.atacante.tipo, fichaId: d.atacante.ref, duenoUid: d.atacante.uid};
        const nid = await crear({yo: {ref: d.defensor.ref, tipo: d.defensor.tipo, nombre: d.defensor.nombre}, ataque: {tipo: 'contra', armaId: arma.armaId || '', armaNombre: arma.armaNombre || '', tipoDado: arma.tipoDado || 8, ...(arma.armaCreepId ? {armaCreepId: arma.armaCreepId} : {}), ...(alEsquivar && !arma.tiro ? {contraHab: true} : {}), ...(arma.tiro ? {rango: true} : {}), ...(arma.maestria ? {maestria: arma.maestria} : {})}}, tok, d.defensor.tokenId, d.id);
        await col().doc(d.id).update({contra: nid});
        return;
      }
      if(m.tipo !== 'duelo-tirar') return;
      const campo = m.campo;
      const lado = (campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor;
      const fase = (campo === 'pdg' || campo === 'eva') ? 'contacto' : campo === 'dano' ? 'dano' : 'bloqueo';
      if(!h.soy || !h.soy(lado) || d[campo] || d.estado !== 'esperando' || d.fase !== fase) return;
      if((campo === 'fuerza' || campo === 'bloqueo') && contraPrePendiente(d)) return;   // ⚔ primero se responde «¿contraatacás?» (2026-11-11)
      // 🖱 Dos toques seguidos al mismo botón (2026-12-13): mientras los dados ruedan el duelo todavía no anotó la primera tirada y la segunda
      // cobraba de nuevo (un contraataque pagó dos veces sus No2). La misma tirada del mismo duelo no se pide otra vez mientras se espera esa
      // tirada (hasta 8 s, por si se canceló a medias) ni hasta que el duelo anote la que ya salió (hasta 20 s).
      const claveTiro = d.id + ':' + campo, desde = Date.now() - (tirosPedidos.get(claveTiro) || 0), salio = Date.now() - (tirosSalidos.get(claveTiro) || 0);
      if(desde < 3000 || salio < 20000 || (desde < 8000 && esperaTiro && esperaTiro.id === d.id && esperaTiro.campo === campo)) return;
      tirosPedidos.set(claveTiro, Date.now());
      if(!hk) document.querySelectorAll('.scrim.open').forEach(s => s.classList.remove('open'));   // sin la Botonera abierta debajo
      let defensa = null;
      if(campo === 'eva'){
        if(m.forzarNo2 && typeof Combatiente !== 'undefined' && Combatiente.permitirNo2Negativo) Combatiente.permitirNo2Negativo();   // ⚖ «Hacerlo igual» (2026-11-03)
        const op = (d.hab ? opcionesHab(d, h) : (h.opcionesDefensa ? h.opcionesDefensa(d) : [])).find(o => o.modo === m.modo && (o.itemId || '') === (m.itemId || ''));
        if(!op || op.motivoNo || (op.reglaNo2 && !m.forzarNo2)) return;
        defensa = {modo: op.modo, itemId: op.itemId || '', itemNombre: op.itemNombre || '', costo: _num(op.costo), ...(op.arco ? {arco: true} : {}), ...(op.escudo ? {escudo: true} : {}), ...(op.natural ? {natural: true} : {})};   // (escudo, natural: para Desarmar, 2026-10-22)
        if(op.contraEsquiva && !d.hab) defensa = {...defensa, contraEsquiva: true, ...(op.contraTiro ? {contraTiro: true} : {}), ...(await alcanceContra(d, h, op.contraTiro ? defensa : null))};   // ⚔ Contraataque (Warrior) · 🏹 el disparo del Parry a distancia
        if(!d.hab) defensa = {...defensa, ...pasivaContra(d, h)};   // ⚔ Devolver gentileza (2026-11-05; solo cuerpo a cuerpo, 2026-11-27)
      }
      let extra = null;
      if(!d.hab && campo === 'pdg' && h.statsCritico) extra = h.statsCritico(d) || null;
      if((!d.hab || d.hab.critTipo) && campo === 'eva' && h.resistenciaCritico) extra = {resistencia: _num(h.resistenciaCritico(d)),
        ...(h.blindado && h.blindado(d) ? {blindado: true} : {})};   // (una habilidad física con crítico, también) · 🛡 Blindado (2026-10-20)
      // ⚡ Critical Matters (2026-09-29): a esta altura (el daño se tira después del crítico, ver entrarCritico)
      // d.crit ya está resuelto — si el golpe salió crítico, los efectos de duelo.critico.efectos se suman a
      // los de siempre (arma + habilidad), mismo mecanismo de "recordar y tirar" que ya usan efectosArma/efectos.
      if(campo === 'dano') extra = {efectos: d.hab ? [] : [...efectosArmaDe(d, h), ...efectosDeHabilidad(d)]};
      if(campo !== 'dano') retener(true);   // el PdG / Evasión / Parry / Fuerza / Bloqueo se muestran juntos cuando tiran los dos (elegir la defensa es a ciegas)
      let re = campo === 'eva' ? (m.modo === 'parry' ? /parry/i : /evasi/i) : RE_CAMPO[campo];
      if(d.hab && campo === 'pdg') re = new RegExp(escRe(etqTira(d)), 'i');
      if(d.hab && campo === 'eva'){ const c = d.hab.contra.find(x => x.modo === m.modo); re = new RegExp(escRe(c ? c.etq : m.modo), 'i'); }
      let flash = null;   // Flash marcado: la página cobra los SP y el bono se suma a la tirada cuando llegue
      if(m.flash && h.flashUsar){
        // flashUsar puede preguntar algo antes de cobrar (un creep: «¿es su turno?», P136) — se espera la respuesta; dentro
        // del mapa, el cartel hace que se muestre la ventana de esta página.
        const pedido = h.flashUsar(d, campo, m.modo || '', m.flash);
        setTimeout(avisarMapaUi, 120);
        flash = (await pedido) || null;
        if(!flash) _toast('No se usó el Flash: se tira sin él');
        delete flashOps[d.id + ':' + campo]; flashPedidas.delete(d.id + ':' + campo);
      }
      esperaTiro = {id: d.id, campo, re, defensa, extra, flash};
      if(d.hab && (campo === 'pdg' || campo === 'eva')){
        if(h.habTirar) h.habTirar(d, campo === 'pdg' ? 'atacante' : 'defensor', m.modo);
        else{ esperaTiro = null; retener(false); _toast('Esta página no sabe tirar habilidades'); }
      }
      else if(d.hab && campo === 'dano') tirarDanoHab(d, h);
      else if(d.hab && campo === 'fuerza'){   // 🔮 una habilidad con Bloqueo: quien la usa tira su fórmula (el Ef.Esp del mago) contra el Bloqueo
        const r = d.hab.conBloqueo && typeof tirarDados === 'function' ? tirarDados(d.hab.conBloqueo.formula) : null;
        if(r && h.registrarTirada) h.registrarTirada(`Fuerza · ${d.hab.nombre} (${d.hab.conBloqueo.etq})`, r, d);
        else{ esperaTiro = null; retener(false); _toast('No se pudo tirar contra el Bloqueo: usá «Elegir manualmente»'); }
      }
      else if(campo === 'pdg') h.atacar(d);
      else if(campo === 'eva') h.defender(d, m.modo, m.itemId || '');
      else if(campo === 'fuerza') h.fuerza(d);
      else if(campo === 'dano') h.dano(d);
      else h.bloquear(d);
      setTimeout(avisarMapaUi, 350);
    }catch(err){
      console.error('Duelo: no se pudo ejecutar el pedido', err);
      tirosPedidos.clear();   // que se pueda volver a intentar
      esperaTiro = null;
      retener(false);
      _toast('No se pudo tirar: ' + (err.message || err));
      avisarMapaUi();
    }
  }

  window.addEventListener('tirada-registrada', e => {
    if(!esperaTiro) return;
    const det = e.detail || {}, r = det.r || {};
    if(!esperaTiro.re.test(String(det.origen || ''))) return;
    const {id, campo, defensa, extra, flash} = esperaTiro;
    esperaTiro = null;
    tirosSalidos.set(id + ':' + campo, Date.now());   // 🖱 hasta que el duelo la anote, otro toque no cobra de nuevo
    retener(false);
    let rr = r;
    // Una Evasión contra oportunidad / contra contraataque (2026-10-04): la página la etiqueta «Evasión (+2 contra oportunidad)»; el duelo guarda esa nota.
    const notaEsp = String(det.origen || '').match(/\(([+−-]\s*\d+\s+(?:contra |Pasos de baile)[^)]*)\)/);   // y Pasos de baile
    if(notaEsp) rr = {...r, nota: notaEsp[1]};
    // 👣 El Paso atrás (2026-11-07): la Evasión que lo sumó lo anota en el duelo; si gana, el mapa de quien esquivó pregunta «¿Paso atrás?» (js/107).
    if(campo === 'eva' && (r.estados || []).some(e => e && e.n === 'Paso atrás')) rr = {...rr, paso: true};
    if(flash && _num(flash.bono)){   // el Flash suma un «+» fijo a la tirada (y cuenta como tal en el desempate)
      rr = {...r, mod: _num(r.mod) + _num(flash.bono), total: _num(r.total) + _num(flash.bono), formula: String(r.formula || '') + ` +${_num(flash.bono)} ⚡`,
        ...(flash.dodge && campo === 'eva' ? {dodge: true, ...(_num(flash.dodgeN) > 0 ? {dodgeN: Math.round(_num(flash.dodgeN))} : {})} : {})};   // Tronco de huída (2026-10-10): si gana la Evasión, dodge roll
      anunciarMesa(`⚡ ${flash.etq || 'Flash'}: +${_num(flash.bono)} a ${ETQ_FLASH[campo === 'eva' ? 'eva' : campo] || 'la tirada'} (${flash.quien || 'un jugador'})`);
    }
    (campo === 'dano' ? guardarDano(id, rr, extra && extra.efectos) : guardarTiro(id, campo, rr, defensa, extra)).catch(err => { console.error('Duelo: no se pudo guardar la tirada', err); tirosSalidos.delete(id + ':' + campo); _toast('No se pudo anotar la tirada en el duelo'); })
      .then(() => avisarMapaUi());
  });

  // Adentro de un iframe del mapa: le cuenta si hay algún cartelito abierto (Nitros, sobrepeso…) que el jugador tiene que ver, o si ya puede esconderse.
  function avisarMapaUi(){
    if(!enIframe()) return;
    const abiertoUi = !!document.querySelector('.scrim.open, .pap-fondo, #ct-fondo');
    window.parent.postMessage({tipo: abiertoUi ? 'duelo-ui-visible' : 'botonera-cerrada'}, location.origin);
  }

  window.addEventListener('message', e => {
    if(e.origin !== location.origin || !e.data) return;
    const m = e.data;
    if(m.tipo === 'duelo-suelto' && pendienteSuelto){   // el mapa: «Sin objetivo · tirada suelta»
      const f = pendienteSuelto; pendienteSuelto = null;
      f();
      return;
    }
    if(m.tipo === 'duelo-cancelado'){ pendienteSuelto = null; return; }
    if(m.tipo === 'duelo-opciones' || m.tipo === 'duelo-tirar' || m.tipo === 'duelo-contra' || m.tipo === 'duelo-flash' || m.tipo === 'duelo-reroll-info' || m.tipo === 'duelo-reroll') ejecutar(m);
  });

  // A mano: el GM (o el dueño) escribe el valor del stat y se tira con dados.
  async function tirarPorAusente(d, campo, raiz){
    raiz = raiz || document;
    const input = raiz.querySelector(`[data-manual="${campo}"]`);
    const valor = Math.round(_num(input ? input.value : manual[campo]));
    const f = typeof formulaParaValor === 'function' ? formulaParaValor(valor) : null;
    if(!f){ _toast('Escribí el valor del stat (un número mayor que 0)'); return; }
    const rolls = f.combo.map(x => 1 + Math.floor(Math.random() * x));
    const total = rolls.reduce((a, b) => a + b, 0) + f.mod;
    const lado = (campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor;
    const selModo = raiz.querySelector('[data-manual-modo]');
    const modo = campo === 'eva' && selModo ? selModo.value : 'evasion';
    const defensa = campo === 'eva' ? await defensaConContra(d, {modo, itemId: '', itemNombre: '', costo: 0}) : null;   // ⚔ (2026-10-27)
    const cHab = d.hab && campo === 'eva' ? (d.hab.contra.find(x => x.modo === modo) || d.hab.contra[0]) : null;
    const etiqueta = campo === 'eva' ? (cHab ? cHab.etq : (modo === 'parry' ? 'Parry' : 'Evasión')) : (campo === 'pdg' && d.hab) ? etqTira(d) : ETIQ[campo];
    const r = {formula: f.formula, rolls, mod: f.mod, total};
    if(campo === 'dano' && typeof mesaPublicar === 'function'){ try{ mesaPublicar(`${lado.nombre} · ${etiqueta} (a mano)`, conOculta(d.id, r)); }catch(err){} }   // las tiradas de un par se publican juntas cuando tiran los dos
    if(campo === 'pdg' && !d.hab && !(await pagarManual(d))) return;   // las mismas reglas que el botón (2026-10-21)
    (campo === 'dano' ? guardarDano(d.id, r) : guardarTiro(d.id, campo, r, defensa, await extraManual(d, campo))).catch(err => { console.error(err); _toast('No se pudo anotar la tirada en el duelo'); });
  }

  // El daño de una habilidad: la fórmula que dejó la habilidad (ya con lo que suma el que la usa), tirada por quien la usa.
  function tirarDanoHab(d, h){
    const f = d.hab && d.hab.dano ? d.hab.dano.formula : '';
    const r = f && typeof tirarDados === 'function' ? tirarDados(f) : null;
    if(!r){ esperaTiro = null; retener(false); _toast('La fórmula de daño de la habilidad no es válida: ' + f); return; }
    const reg = (h && h.registrarTirada) || (typeof registrarTirada === 'function' ? registrarTirada : null);
    if(d.hab.dadosEstilo) r.estiloDados = JSON.stringify({c: d.hab.dadosEstilo});   // 🔥 dados de fuego (el Meteoro)
    if(reg) reg(`Daño · ${d.hab.nombre}`, r, d);
    else{ esperaTiro = null; retener(false); _toast('Esta pantalla no sabe publicar el daño de la habilidad: tiralo a mano'); }   // nunca callado
  }

  /* ---------- lo que se ve de un duelo que esta pantalla no tiene abierto (P151, dueño 2026-10-03: «las dos») ----------
     Cada paso que ya pasó (contacto, Bloqueo, crítico, daño, efectos, fin) se revela en esta pantalla recién cuando los dados 3D quedan
     quietos («primero los dados, después el resultado»): el botón «Ver duelo» dice en qué va y, si el cuadro no está abierto acá,
     `cfg.paso(d, nuevos, todos)` (el mapa) lo cuenta en la Crónica. Solo lo público: el daño que recibió, no la vida que le queda. */
  const pasosVistos = new Map();       // id → Set de claves ya reveladas en esta pantalla
  const pasosEnEspera = new Set();     // 'id:clave' esperando a los dados
  const resueltoDesde = new Map();     // id → cuándo esta pantalla lo vio resolverse (el botón queda un rato)
  let pasosListo = false;              // el primer aviso: lo que ya había pasado no se anuncia
  function pasosDe(d){
    const P = [];
    const g = d.contacto && d.contacto.gana;
    if(d.pdg && d.eva && g){
      const desemp = d.contacto.desempate ? ' (desempate)' : '';
      if(d.hab) P.push({clave: 'contacto', dados: 1, txt: `${etqTira(d)} ${d.pdg.total} contra ${etqContra(d)} ${d.eva.total} → ${g === 'atacante' ? 'funcionó' : 'se resistió'}${desemp}`});
      else{
        const parry = d.defensa && d.defensa.modo === 'parry';
        P.push({clave: 'contacto', dados: 1, txt: `PdG ${d.pdg.total} contra ${parry ? 'Parry' : 'Evasión'} ${d.eva.total} → ${g === 'atacante' ? 'pegó' : parry ? 'lo frena el Parry' : 'falló'}${desemp}`});
      }
    }
    if(d.fuerza && d.bloqueo && d.bloq && d.bloq.gana) P.push({clave: 'bloqueo', dados: 1, txt: `Fuerza ${d.fuerza.total} contra Bloqueo ${d.bloqueo.total} → ${d.bloq.gana === 'defensor' ? 'bloqueó' : 'pasa la mitad'}`});
    if(d.crit && d.crit.d20 && d.crit.critico) P.push({clave: 'critico', dados: 1, txt: `${_num(d.crit.supercritico) >= 2 ? '¡SUPERCRÍTICO' : '¡Crítico'} ×${d.crit.mult}!`});
    const dn = d.dano;
    if(dn && dn.aplicado){
      const n = dn.recibido !== undefined && dn.recibido !== null ? dn.recibido : dn.golpe;
      P.push({clave: 'dano', txt: dn.invulnerable ? `${d.defensor.nombre} es Invulnerable: no le hace nada`
        : dn.manual ? `Daño ${_num(dn.golpe)} (se aplica a mano)` : `${d.defensor.nombre} recibe ${_num(n)} de daño`});
      if(dn.magico && dn.magico.recibido !== undefined) P.push({clave: 'magico', txt: `…y ${_num(dn.magico.recibido)} de ${magTitulo(dn.magico.tipo).replace(/^Daño /, 'daño ')}`});
      if(dn.luzSanadora && !dn.luzSanadora.manual) P.push({clave: 'luzsanadora', txt: `☀ ${dn.luzSanadora.quien || d.atacante.nombre} se cura ${_num(dn.luzSanadora.monto)} (Luz sanadora)`});
      if(dn.drena && !dn.drena.manual) P.push({clave: 'drena', txt: `${dn.drena.quien || d.atacante.nombre} se cura ${_num(dn.drena.monto)}`});
      if(dn.espinas) P.push({clave: 'espinas', txt: `Espinas: ${dn.espinas.quien || d.atacante.nombre} recibe ${_num(dn.espinas.monto)}`});
      if(dn.espejo) P.push({clave: 'espejo', txt: `Espejo: ${dn.espejo.quien || d.atacante.nombre} recibe ${_num(dn.espejo.monto)}`});
    }
    (d.efectos || []).forEach((ef, i) => {
      if(ef.omitido) P.push({clave: 'ef' + i, txt: `${ef.nombre}: no entra`});
      else if(ef.res) P.push({clave: 'ef' + i, dados: siempreEf(ef) ? 0 : 1, txt: `${ef.nombre}: ${ef.res.exito ? 'funcionó' : 'no funcionó'}`});
    });
    if(d.estado === 'resuelto'){
      const fin = d.contacto && d.contacto.caido ? `${d.defensor.nombre} está caído: no esquiva y el área no lo alcanza` : d.hab ? {pego: 'La habilidad funcionó', fallo: 'El objetivo la resistió'}[d.resultado]
        : {pego: 'El golpe pegó', fallo: 'El golpe falló', bloqueado: 'El golpe fue bloqueado', mitad: 'Pasó la mitad del daño'}[d.resultado];
      P.push({clave: 'fin', txt: `🏁 ${fin || 'Terminó'}`});
    }
    return P;
  }
  const pasosRevelados = d => { const v = pasosVistos.get(d.id); return v ? pasosDe(d).filter(p => v.has(p.clave)) : []; };
  function revisarPasos(){
    const ahora = Date.now();
    listaDuelos.forEach(d => {
      // ⏳ (P383) un duelo en pausa por la yeta (Enyetar, Golpe de suerte, Moneda…) vuelve a contar desde que se resuelve de nuevo: así también se cierra solo
      if(d.estado !== 'resuelto' || enYeta(d)) resueltoDesde.delete(d.id);
      else if(!resueltoDesde.has(d.id)) resueltoDesde.set(d.id, pasosListo ? ahora : (d.creado && d.creado.toMillis ? d.creado.toMillis() : ahora));
      let vistos = pasosVistos.get(d.id);
      if(!vistos){ vistos = new Set(); pasosVistos.set(d.id, vistos); }
      const nuevos = pasosDe(d).filter(p => !vistos.has(p.clave) && !pasosEnEspera.has(d.id + ':' + p.clave));
      if(!nuevos.length) return;
      const grande = actual && actual.id === d.id && !actual.min;
      if(!pasosListo || grande || descartados.has(d.id)){ nuevos.forEach(p => vistos.add(p.clave)); return; }   // ya se ve en el cuadro (o no interesa)
      nuevos.forEach(p => pasosEnEspera.add(d.id + ':' + p.clave));
      const revelar = () => {
        nuevos.forEach(p => { vistos.add(p.clave); pasosEnEspera.delete(d.id + ':' + p.clave); });
        const dd = listaDuelos.find(x => x.id === d.id) || d;
        dibujarChips();
        if(cfgEscuchar.paso && !(actual && actual.id === d.id && !actual.min)){
          try{ cfgEscuchar.paso(dd, nuevos, pasosRevelados(dd)); }catch(err){ console.error('Duelo: paso', err); }
        }
      };
      if(nuevos.some(p => p.dados) && !document.hidden) esperarDados(revelar); else revelar();   // oculta: no hay dados que esperar
    });
    pasosListo = true;
  }

  /* ---------- botones «Ver duelo» y apertura automática ---------- */
  function contenedorAvisos(){
    inyectarCss();
    let c = document.getElementById('duelo-avisos');
    if(!c){
      c = document.createElement('div'); c.id = 'duelo-avisos'; document.body.appendChild(c);
      // Lo que ocupan los botones de los duelos minimizados, para que el cartel de abajo (el dodge roll…) se suba encima y no quede tapado
      // (dueño, 2026-10-22: «probemos subiendo el cartel»; comun/aviso-combate.js usa --duelo-avisos-alto).
      const medir = () => { const h = c.childElementCount ? Math.ceil(c.getBoundingClientRect().height) + 10 : 0; document.documentElement.style.setProperty('--duelo-avisos-alto', h + 'px'); };
      if(typeof ResizeObserver === 'function') new ResizeObserver(medir).observe(c);
      new MutationObserver(medir).observe(c, {childList: true});
      medir();
    }
    return c;
  }

  let chipsTimer = null;
  /* ⏳ La cuenta de la tira de un duelo terminado (2026-12-18, dueño: «el duelo terminado… debería cerrarse automáticamente pasado cierto tiempo, y te
     debería mostrar el conteo de segundos en esta notificación verde»): « · se cierra en N s» en TODA tira de un duelo resuelto, también la de un duelo
     ajeno que esta pantalla solo miró. Si lo baja el cierre solo de esta pantalla, cuenta hasta ese cierre; si no, hasta que la tira se va
     (`RESUELTO_VISIBLE_MS` desde que se resolvió). Un reloj de 1 s la pone al día (y redibuja cuando le toca irse). */
  function resueltoCuentaChip(d, ahora){
    if(!d || d.estado !== 'resuelto' || enYeta(d) || !resueltoDesde.has(d.id)) return '';
    const a = autoCierre && autoCierre.id === d.id ? autoCierre : null;
    if(a && a.espera) return '';
    const hasta = a && a.enTira && !a.quieto ? Math.min(a.hasta, resueltoDesde.get(d.id) + RESUELTO_VISIBLE_MS) : resueltoDesde.get(d.id) + RESUELTO_VISIBLE_MS;
    return ` · se cierra en ${Math.max(0, Math.ceil((hasta - ahora) / 1000))} s`;
  }
  setInterval(() => {
    const ahora = Date.now();
    chips.forEach(ch => {
      const d = ch._duelo, b = ch.querySelector('.duelo-chip-txt');
      if(!d || !b || ch._txtBase == null || d.estado !== 'resuelto') return;
      const t = ch._txtBase + ocultoCuentaChipDe(d, ahora) + resueltoCuentaChip(d, ahora);
      if(b.textContent !== t) b.textContent = t;
    });
  }, 1000);
  function dibujarChips(){
    const mostrar = new Map();
    const ahora = Date.now();
    const hijosCerrados = yetaHijosCerrados();
    listaDuelos.forEach(d => {
      if(descartados.has(d.id)) return;
      if(esDueloYeta(d) && (hijosCerrados.has(d.id) || yetaPadreDe(d))) return;   // 😈 la maldición va adentro del cuadro del otro duelo (A3)
      const t = d.creado && d.creado.toMillis ? d.creado.toMillis() : ahora;
      if(abierto(d) && ahora - t > VIGENCIA_MS) return;
      if(d.estado === 'resuelto' && !enYeta(d) && ahora - (resueltoDesde.get(d.id) || t) > RESUELTO_VISIBLE_MS) return;   // a contar desde que se resolvió
      if(d.estado === 'cancelado') return;
      const abiertoAhora = actual && actual.id === d.id && !actual.min;
      if(abiertoAhora) return;
      mostrar.set(d.id, d);
    });
    if(actual && actual.min && actual.dato && !mostrar.has(actual.id)) mostrar.set(actual.id, actual.dato);
    [...chips.keys()].forEach(id => { if(!mostrar.has(id)){ chips.get(id).remove(); chips.delete(id); } });
    { // 🏁 una tira de un duelo terminado se va sola: volver a mirar cuando le toque irse (2026-11-18)
      let prox = Infinity;
      mostrar.forEach(d => { if(d.estado === 'resuelto' && resueltoDesde.has(d.id)) prox = Math.min(prox, resueltoDesde.get(d.id) + RESUELTO_VISIBLE_MS - ahora); });
      if(prox < Infinity){ clearTimeout(chipsTimer); chipsTimer = setTimeout(dibujarChips, Math.max(200, prox + 150)); }
    }
    const RES = {pego: '⚔ Pegó', fallo: '🛡 Falló', bloqueado: '🛡 Bloqueó', mitad: '⚠ Pasó la mitad'};
    const critico = d => d.resultado === 'pego' && d.crit && d.crit.critico;
    mostrar.forEach((d, id) => {
      const ult = pasosRevelados(d).filter(p => p.clave !== 'fin').pop();   // en qué va (lo ya revelado en esta pantalla)
      const txt = d.estado === 'resuelto'
        ? (d.hab && d.hab.soloTirada && d.dano ? `${d.hab.rayo ? '⚡' : d.hab.estalla ? (d.hab.estalla.icono || '💥') : d.hab.meteoro ? '☄' : '🌩'} ${d.hab.nombre}: ${_fmt(d.dano.crudo)} ${String(d.hab.soloTirada.etq || '').toLowerCase()} · ver`
          : d.contacto && d.contacto.caido ? `💀 ${d.defensor.nombre}: caído, el área no lo alcanza · ver`
          : d.hab && d.hab.esquiva ? `${d.resultado === 'fallo' ? '🏃' : '🌩'} ${d.defensor.nombre}: ${d.resultado === 'fallo' ? 'salió del área' : 'sigue adentro'} · ver`
          : d.hab && d.hab.sinOposicion && d.resultado === 'pego' ? `✨ ${d.atacante.nombre} le dio ${d.hab.nombre} a ${d.defensor.nombre} · ver`   // un buff o una cura (2026-10-25: decía «Pegó»)
          : `${critico(d) ? '💥 ¡CRÍTICO ×' + d.crit.mult + '!' : (RES[d.resultado] || 'Resuelto')}: ${d.atacante.nombre} → ${d.defensor.nombre} · ver`)
        : d.fase === 'critico' ? `💥 Crítico: ${d.atacante.nombre} → ${d.defensor.nombre} · tirar d20`
        : d.fase === 'dodge' ? (d.hab && d.hab.esquiva ? `🏃 ¿${d.defensor.nombre} esquiva? · ${d.hab.nombre}` : `🏃 Dodge roll: ${d.defensor.nombre} vs. ${d.hab ? d.hab.nombre : 'área'}`)
        : d.estado === 'empate' ? `⚖ Empate: ${d.atacante.nombre} → ${d.defensor.nombre} · elegir par o impar`
        : ult ? `${d.hab ? '✨' : '⚔'} ${d.atacante.nombre} → ${d.defensor.nombre} · ${ult.txt}`
        : d.hab ? `✨ Ver ejecución: ${d.atacante.nombre} → ${d.defensor.nombre}` : `⚔ Ver duelo: ${d.atacante.nombre} → ${d.defensor.nombre}`;
      let el = chips.get(id);
      if(!el){
        // ✕ en la tira (2026-11-05, dueño: «quiero que este menú minimizado tenga un botón X para cerrarlo»): ver `chipCerrar`.
        el = document.createElement('div');
        el.innerHTML = '<button type="button" class="duelo-chip-txt"></button><button type="button" class="duelo-chip-x" aria-label="Cerrar">✕</button>';
        el.querySelector('.duelo-chip-txt').onclick = () => abrir(id);
        el.querySelector('.duelo-chip-x').onclick = e => { e.stopPropagation(); chipCerrar(el._duelo || {id}); };
        contenedorAvisos().appendChild(el);
        chips.set(id, el);
      }
      el._duelo = d;
      const btxt = el.querySelector('.duelo-chip-txt'), bx = el.querySelector('.duelo-chip-x');
      // Mientras un paso espera a los dados, el botón no lo adelanta (ni el «💥 Crítico» que viene después).
      if(btxt.textContent && [...pasosEnEspera].some(k => k.startsWith(id + ':'))) return;
      el.className = 'duelo-chip' + (d.estado === 'resuelto' ? ' res' : '');
      el._txtBase = (ocultoPorOjo(d) ? '👁 ' : '') + (d.estado === 'resuelto' ? txt.replace(/ · ver$/, ' · duelo resuelto: clic para ver el detalle') : txt);   // 👁 lo ve solo porque el GM revela lo oculto
      btxt.textContent = el._txtBase + ocultoCuentaChipDe(d, ahora) + resueltoCuentaChip(d, ahora);   // ⏱ (P421) · ⏳ (2026-12-18) la cuenta del terminado la cuenta del duelo aparte, en corto (ocultoCuentaTick la pone al día)
      btxt.title = d.hab ? 'Ver la ejecución' : 'Ver el duelo';
      bx.title = enCurso(d) ? (d.hab ? 'Cancelar la ejecución' : 'Cancelar el duelo') : (d.hab ? 'Cerrar' : 'Terminar duelo');
    });
    // Hook opcional (2026-09-27, pedido del dueño): el mapa lo usa para hacer latir en el
    // lienzo a los dos tokens de cada duelo que quedó minimizado/de fondo para esta pantalla —
    // así se entiende entre quiénes hay acción sin reabrir el cuadro grande. No rompe ficha ni
    // gm-tools, que no lo definen.
    if(typeof dueloParesActivos === 'function'){
      dueloParesActivos([...mostrar.values()]
        .filter(d => d.estado !== 'resuelto')
        .map(d => ({id: d.id, atacanteTokenId: d.atacante && d.atacante.tokenId, defensorTokenId: d.defensor && d.defensor.tokenId, fase: d.fase})));
    }
  }

  // cfg.opcionesLocal(duelo) → opciones de defensa o null (el mapa del GM las calcula solo para un creep, sin cargar las Acciones).
  // cfg.aplicarEfecto(duelo, efecto) → {nota, manual?} (solo el mapa del GM): pone el estado del efecto sobre el defensor.
  // cfg.aplicaSolo(duelo, efecto) → bool (opcional, 2026-10-11): qué efectos reclama esta pantalla; sin él, todos los que puede. La ficha suelta solo los de
  // su personaje (antes, con dos personajes del mismo jugador, la ficha de uno reclamaba el efecto del otro y lo dejaba «a mano»).
  // cfg.aplicar(duelo) → info (solo el mapa del GM): aplica el daño al HP del defensor y devuelve lo que pasó.
  // cfg.relay(lado, mensaje) (el mapa): cómo mandarle un pedido al iframe de la ficha o de las Acciones del dueño de ese lado.
  /* Cancelar un duelo (2026-10-15, dueño: «alguien puso atacar, se abrió el duelo, pusimos cancelar duelo, el ataque no se ejecutó, y la
     siguiente vez le cobraba los No2 de un segundo ataque»): si el ataque ya se pagó, pregunta si cuenta y explica que es para los No2. Si no
     cuenta, el duelo queda con `resultado: 'devolver'` y la pantalla que maneja al atacante le devuelve los No2 y descuenta el ataque
     (`devolverSiToca`, con el gancho `devolverAtaque` de FichaDuelo, CreepDuelo e InvDuelo); queda `resultado: 'devuelto'`. */
  /* ✋ Terminar a mano (dueño, 2026-10-29: «interrumpe el duelo hasta ahí y te permite terminar de resolverlo con tiradas manuales»): corta el duelo donde
     está (queda cancelado, con `resultado: 'a-mano'`, y se cierra en todas las pantallas) y el resto se resuelve con la Mesa. No devuelve nada: lo pagado
     y lo aplicado quedan como están. */
  async function terminarAMano(d){
    const txt = `Esto interrumpe ${d.hab ? 'la ejecución' : 'el duelo'} hasta acá: lo que falta lo terminan de resolver con tiradas a mano en la Mesa. Lo que ya se pagó o se aplicó queda como está.`;
    const ok = typeof Confirmar !== 'undefined' && Confirmar.preguntar ? await Confirmar.preguntar(txt, {titulo: 'Terminar a mano', icono: '✋', si: 'Aceptar', no: 'Cancelar'}) : confirm(txt);
    if(!ok) return;
    try{ await col().doc(d.id).update({estado: 'cancelado', resultado: 'a-mano'}); }
    catch(err){ console.error('No se pudo terminar el duelo a mano:', err); _toast('No se pudo terminar a mano'); return; }
    const que = d.hab ? (d.hab.nombre || 'la habilidad') : 'el duelo';
    if(typeof mesaLinea === 'function') mesaLinea(`✋ ${(d.atacante && d.atacante.nombre) || '¿?'} → ${(d.defensor && d.defensor.nombre) || '¿?'}: ${que} se terminó a mano; lo que falta se resuelve con la Mesa`, 'recordatorio');
  }
  /* ✕ de la tira del duelo minimizado (2026-11-05, dueño: «si el duelo ya está terminado, que sea lo mismo que terminar duelo. Si está en curso, que avise
     que estás cancelando el duelo, con las notificaciones pertinentes»). Terminado: lo mismo que «Terminar duelo» (se cierra en esta pantalla).
     En curso: solo quien lo empezó o el GM (como el botón Cancelar del cuadro); pregunta, y si sigue, `cancelarDuelo` (con lo de devolver lo pagado),
     la línea en la Mesa y el cuadro que se cierra solo en todas las pantallas. Los demás: un aviso de que no lo pueden cancelar. */
  async function chipCerrar(d){
    if(!d || !d.id) return;
    if(!enCurso(d)){
      if(actual && actual.id === d.id) cerrar();
      else { descartados.add(d.id); dibujarChips(); avisarPagina(); }
      return;
    }
    if(!(soyGM() || d.creadoPor === yo())){ _toast(`${d.hab ? 'La ejecución' : 'El duelo'} sigue en curso: solo quien ${d.hab ? 'la' : 'lo'} empezó o el GM ${d.hab ? 'la' : 'lo'} puede cancelar`); return; }
    const que = d.hab ? `la ejecución de ${d.hab.nombre || 'la habilidad'}` : 'el duelo';
    const txt = `⚠ ${que.charAt(0).toUpperCase() + que.slice(1)} entre ${(d.atacante && d.atacante.nombre) || '¿?'} y ${(d.defensor && d.defensor.nombre) || '¿?'} todavía está en curso.\n\nSi lo cerrás, se cancela para toda la mesa: lo que falta no se resuelve. ¿Cancelarlo?`;
    const ok = typeof Confirmar !== 'undefined' && Confirmar.preguntar ? await Confirmar.preguntar(txt, {titulo: d.hab ? 'Cancelar la ejecución' : 'Cancelar el duelo', icono: '✖', si: 'Sí, cancelarlo', no: 'Volver'}) : confirm(txt);
    if(!ok) return;
    await cancelarDuelo(d);
  }
  async function cancelarDuelo(d){
    const a = d.ataque || {}, especial = a.tipo === 'oportunidad' || a.tipo === 'contra';
    const pagado = !d.hab && a.tipo && a.tipo !== 'habilidad-arma' && d.pdg;
    const conFlecha = !!(a.flecha && a.flecha.vuelve), yFlecha = conFlecha ? ` y ${a.flecha.nombre || 'la flecha'}` : '';
    let devolver = false;
    // ↩ Una habilidad que ya cobró (P233): ¿cuenta como usada? Si no, se le devuelve lo que pagó y el cooldown.
    const ph = a.pagoHab && pagoHabTxt(a.pagoHab) ? a.pagoHab : null;
    if(ph && !pagado && typeof Confirmar !== 'undefined' && Confirmar.elegir){
      const quien = (d.atacante && d.atacante.nombre) || 'Quien la usó', que = pagoHabTxt(ph);
      const r = await Confirmar.elegir(`${quien} ya pagó ${ph.nombre || 'la habilidad'} (${que}). ¿Cuenta como usada?`, {titulo: 'Cancelar', icono: '↩', no: 'Volver',
        opciones: [{valor: 'no', texto: 'No cuenta', detalle: `se le devuelve ${que}${yFlecha}`}, {valor: 'si', texto: 'Sí, cuenta como usada', detalle: 'lo pagado queda pagado'}]});
      if(r === null || r === undefined) return;
      devolver = r === 'no';
    }
    if(pagado && typeof Confirmar !== 'undefined' && Confirmar.elegir){
      const quien = (d.atacante && d.atacante.nombre) || 'El atacante';
      const r = await Confirmar.elegir(especial
        ? `${quien} ya pagó los No2 de este ${a.tipo === 'contra' ? 'contraataque' : 'ataque de oportunidad'}. ¿Se los devolvemos?`
        : `${quien} ya pagó este ataque. ¿Cuenta como un ataque hecho?\n\nEs para calcular los No2: en un turno, el primer ataque con un arma cuesta la mitad de su Tipo y los siguientes, el Tipo completo. Si no cuenta, se le devuelven los No2 que pagó y su próximo ataque vuelve a costar como si no hubiera atacado.`,
        {titulo: 'Cancelar el duelo', icono: '⚔', no: 'Volver al duelo', opciones: especial
          ? [{valor: 'no', texto: `Sí, devolverle los No2${yFlecha}`}, {valor: 'si', texto: 'No, ya los gastó'}]
          : [{valor: 'no', texto: 'No cuenta', detalle: `se le devuelven los No2${yFlecha}`}, {valor: 'si', texto: 'Sí, cuenta como ataque', detalle: 'el próximo cuesta como un segundo ataque'}]});
      if(r === null || r === undefined) return;
      devolver = r === 'no';
    }
    // 🏹 La flecha especial (2026-10-28, dueño): se gasta al armar el duelo; si se cancela antes de tirar el PdG (o el ataque no cuenta), vuelve.
    const flecha = conFlecha && (!d.pdg || devolver);
    try{ await col().doc(d.id).update({estado: 'cancelado', ...(devolver ? {resultado: 'devolver'} : flecha ? {resultado: 'devolver-flecha'} : {})}); }
    catch(err){ console.error(err); _toast('No se pudo cancelar'); return false; }
    // 📣 Que la mesa se entere (2026-11-05): quién lo canceló y entre quiénes era.
    const que = d.hab ? (d.hab.nombre || 'la habilidad') : 'el duelo';
    if(typeof mesaLinea === 'function') try{ mesaLinea(`✖ ${soyGM() ? 'El GM' : (d.atacante && d.atacante.nombre) || 'Alguien'} canceló ${que}: ${(d.atacante && d.atacante.nombre) || '¿?'} → ${(d.defensor && d.defensor.nombre) || '¿?'}`, 'recordatorio'); }catch(e){}
    return true;
  }
  const devolviendo = new Set(), devolverIntentos = new Map();
  async function devolverSiToca(d){
    const soloFlecha = d.resultado === 'devolver-flecha', conFlecha = !!(d.ataque && d.ataque.flecha && d.ataque.flecha.vuelve);
    const conPagoHab = !soloFlecha && !!(d.ataque && d.ataque.pagoHab);   // ↩ una habilidad que no cuenta (P233)
    if(devolviendo.has(d.id) || !(d.resultado === 'devolver' || soloFlecha) || !d.atacante) return;
    let hk = null;
    try{
      if(cfgEscuchar.hooksLocal){ hk = cfgEscuchar.hooksLocal(d.atacante); if(hk && typeof hk.then === 'function') hk = await hk; }
      const H = typeof window !== 'undefined' ? window.DUELO_HOOKS : null;
      if(!hk && H && H.soy && H.soy(d.atacante)) hk = H;
    }catch(err){ console.error('Duelo: ¿quién devuelve el ataque?', err); }
    if(!hk || !(soloFlecha ? hk.devolverFlecha : conPagoHab ? hk.devolverHab : hk.devolverAtaque)){
      // Recién cargada la página, el atacante puede no estar leído todavía (un creep del mapa): se reintenta un rato (2026-10-23).
      const n = (devolverIntentos.get(d.id) || 0) + 1;
      devolverIntentos.set(d.id, n);
      if(n <= 6) setTimeout(() => devolverSiToca(d), 2500);
      return;
    }
    devolviendo.add(d.id);
    try{
      const ref = col().doc(d.id);
      // La pantalla ve «devolver» antes de que el servidor lo tenga (escritura propia pendiente) y la transacción lee el servidor: si todavía no
      // llegó, espera y reintenta (2026-10-23: antes devolvía «no» y el duelo quedaba sin devolver para siempre).
      let ok = false;
      for(let i = 0; i < 8; i++){
        const r = await fbDb.runTransaction(async tx => {
          const s = await tx.get(ref);
          if(!s.exists) return 'no';
          const x = s.data().resultado;
          if(x === d.resultado){ tx.update(ref, {resultado: 'devuelto'}); return 'si'; }
          return x === 'devuelto' ? 'no' : 'espera';
        });
        if(r === 'si'){ ok = true; break; }
        if(r === 'no') break;
        await new Promise(res => setTimeout(res, 600));
      }
      if(!ok){ devolviendo.delete(d.id); return; }
      const queHab = conPagoHab ? String((await hk.devolverHab(d)) || '') : '';
      const costo = soloFlecha || conPagoHab ? 0 : _num(await hk.devolverAtaque(d));
      const no2Flecha = conFlecha && hk.devolverFlecha ? _num(await hk.devolverFlecha(d)) : 0, flechaVolvio = conFlecha && !!hk.devolverFlecha;
      const total = costo + no2Flecha, deNo2 = total ? ` — se le devolvieron ${total} No2` : '';
      const nomFlecha = flechaVolvio ? (d.ataque.flecha.nombre || 'la flecha') : '';
      const txt = soloFlecha
        ? `↩ ${d.atacante.nombre}: el duelo se canceló antes de tirar — ${nomFlecha} vuelve${no2Flecha ? ` y se le devolvieron ${no2Flecha} No2` : ''}`
        : conPagoHab ? `↩ ${d.atacante.nombre}: ${d.ataque.pagoHab.nombre || 'la habilidad'} no cuenta como usada${queHab ? ` — se le devolvió ${queHab.replace(/, ([^,]*)$/, ' y $1')}` : ''}${no2Flecha ? ` y ${no2Flecha} No2 de la flecha` : ''}${flechaVolvio ? ` · ${nomFlecha} vuelve` : ''}`
        : `↩ ${d.atacante.nombre}: el duelo cancelado no cuenta como ataque${deNo2}${flechaVolvio ? ` · ${nomFlecha} vuelve` : ''}`;
      if(typeof toast === 'function') toast(txt);
      if(typeof mesaLinea === 'function') mesaLinea(txt, 'recordatorio');
    }catch(err){ console.error('No se pudo devolver el ataque:', err); devolviendo.delete(d.id); }
  }

  function escuchar(cfg){
    if(escuchando || !disponible()) return;
    cfgEscuchar = cfg || {};
    col().where('resultado', 'in', ['devolver', 'devolver-flecha']).onSnapshot(snap => snap.docs.forEach(doc => devolverSiToca({id: doc.id, ...doc.data()})),
      err => console.error('Error escuchando los duelos a devolver:', err));
    /* Lo primero que llega puede venir de la memoria de la página, con solo los duelos que otra escucha ya había traído (el Desarmar del mapa:
       los abiertos). Si eso contaba como «lo que ya había pasado», los demás, al llegar del servidor, parecían recién resueltos: al abrir el mapa
       aparecían todos los duelos del día en botones y en la Crónica, y los avisos de «la primera vez no» (el Empujón, termina el turno, la flecha
       que erra, el desarme…) podían repetirse con duelos viejos (2026-10-23). Hasta que contesta el servidor, no se toma nada. (Con los cambios
       de origen: si el servidor confirma lo mismo que la memoria, igual hay que enterarse.) */
    let servidorVisto = false; listaCargada = false;
    escuchando = col().where('estado', 'in', ['esperando', 'empate', 'resuelto']).onSnapshot({includeMetadataChanges: true}, snap => {
      if(snap.metadata.fromCache && !servidorVisto) return;
      servidorVisto = true; listaCargada = true;
      todosDuelos = snap.docs.map(doc => ({id: doc.id, ...doc.data()}));
      todosDuelos.forEach(d => { if(esOculto(d)) ocultosInfo.set(d.id, {tipo: d.defensor && d.defensor.tipo === 'creep' ? 'creep' : 'pj', ficha: String((d.defensor && (d.defensor.ref || d.defensor.fichaId)) || ''), delatado: delatadoEn(d)}); });
      listaDuelos = todosDuelos.filter(veoOculto);   // 🙈 lo que esta pantalla no tiene que ver, ni se abre ni se cuenta (P263)
      const ahora = Date.now();
      // Un duelo nuevo se abre solo para todos los conectados; si ya hay otro abierto y sin resolver, queda el botón.
      listaDuelos.forEach(d => {
        if(d.estado !== 'esperando' || descartados.has(d.id) || autoAbiertos.has(d.id)) return;
        const t = d.creado && d.creado.toMillis ? d.creado.toMillis() : ahora;
        if(ahora - t > AUTOABRIR_MS) return;
        autoAbiertos.add(d.id);
        // 😈 Una maldición nueva adentro de otro duelo (A3): se abre (o se queda) el duelo en pausa, que es donde se tira.
        const pa = esDueloYeta(d) ? yetaPadreDe(d) : null;
        if(pa){ if(!actual || actual.id !== pa.id || actual.min) abrir(pa.id); return; }
        if(!actual || (actual.dato && (actual.dato.estado === 'resuelto' || actual.dato.estado === 'cancelado'))) abrir(d.id);
        // 🏃 (2026-11-14) Con el cuadro de otro duelo minimizado (el «¿Esquiva?» mientras se arrastra el token del dodge roll), un duelo nuevo donde esta
        // pantalla tiene que hacer algo (el ataque de oportunidad que le cae a quien esquiva) se abre igual: si no, quedaba en un botón abajo y nadie lo veía.
        else if(actual.min && (esMio(d.defensor) || esMio(d.atacante))) abrir(d.id);
        // 🥷 (2026-11-29, P394) El duelo aparte de MI escondido (el Barrido que le pega mientras se ve el golpe a otro): se abre igual, es su tirada.
        else if(esOculto(d) && esMio(d.defensor) && !(actual.dato && esMio(actual.dato.defensor))) abrir(d.id);
      });
      revisarPasos();
      dibujarChips();
      // 😈 El paso de la maldición se dibuja en el cuadro del duelo en pausa: con cada cambio de la maldición, se vuelve a dibujar (A3). Y si ganó,
      // quien la echó pide su efecto solo (no hay otro cuadro donde tocar «Aplicar»).
      todosDuelos.forEach(x => { if(esDueloYeta(x) && yetaPadreDe(x)) yetaAplicarHijo(x); });
      if(actual && actual.dato && enYeta(actual.dato) && yetaTipo(actual.dato) === 'enyetar' && !actual.reteniendo && !actual.min){
        const h = yetaHijoDe(actual.dato), firma = h ? [h.id, h.estado, h.fase, !!h.pdg, !!h.eva, h.empate ? 1 : 0].join('|') : '';
        if(firma !== actual.yetaFirma){ actual.yetaFirma = firma; dibujar(); }
      }
      // 😈 Un duelo en pausa por Enyetar (P363 A) todavía no «se resolvió»: el resumen, la cascada del área, termina el turno y los demás avisos esperan
      // a que siga (lo que le pase a la tirada elegida puede darlo vuelta).
      const listaH = listaDuelos.filter(x => !enYeta(x)), todosH = todosDuelos.filter(x => !enYeta(x));
      yetaRevisarTodos();
      todosH.forEach(publicarResumenSiCorresponde);   // el resumen final en la Mesa (también el de un duelo oculto, marcado)
      atqOcultoRevisar();   // 🥷 el Barrido a un escondido: lo de quien ataca, desde su pantalla (P394)
      sigiloEvaRevisar();   // 🥷 (N12)
      marcarEsperaOcultos();   // ⏱ (P321)
      ocultoResueltoRevisar(todosH);
      // Hechizo de área (Paso 4/7 del casteo): un sub-duelo con `grupo` que se resolvió — el mapa (GM) avanza la cascada
      // al siguiente objetivo o cierra el grupo si era el último.
      if(cfgEscuchar.grupoResuelto && soyGM()){
        todosH.forEach(d => {
          if(!d.grupo || d.estado !== 'resuelto' || grupoAvisado.has(d.id)) return;
          grupoAvisado.add(d.id);
          try{ cfgEscuchar.grupoResuelto(d); }catch(err){ console.error('Duelo: grupoResuelto', err); }
        });
      }
      // …y si se canceló (2026-10-25, dueño: «arreglá lo del duelo cancelado y la marca en el mapa»): el mapa cierra lo que faltaba del área. Un duelo
      // cancelado sale de esta escucha (solo trae los que esperan o se resolvieron): se mira el que se fue y, si era de un área, se lee cómo quedó.
      if(cfgEscuchar.grupoCancelado && soyGM()){
        snap.docChanges().forEach(ch => {
          const x = ch.type === 'removed' ? ch.doc.data() : null;
          if(!x || !x.grupo || grupoCanceladoAvisado.has(ch.doc.id)) return;
          col().doc(ch.doc.id).get().then(doc => {
            if(!doc.exists || doc.data().estado !== 'cancelado' || grupoCanceladoAvisado.has(doc.id)) return;
            grupoCanceladoAvisado.add(doc.id);
            cfgEscuchar.grupoCancelado({id: doc.id, ...doc.data()});
          }).catch(err => console.error('Duelo: grupoCancelado', err));
        });
      }
      if(cfgEscuchar.desarmado && soyGM()){   // 🤺 Desarmar (2026-10-21): el arma o el escudo al piso (el mapa del GM)
        listaH.forEach(d => {
          if(d.estado !== 'resuelto' || d.resultado !== 'desarmado' || desarmadoAvisado.has(d.id)) return;
          desarmadoAvisado.add(d.id);
          if(!desarmadoPrimera) try{ cfgEscuchar.desarmado(d); }catch(err){ console.error('Duelo: desarmado', err); }
        });
      }
      desarmadoPrimera = false;
      if(cfgEscuchar.bloqueado && soyGM()){
        listaH.forEach(d => {
          if(d.estado !== 'resuelto' || d.resultado !== 'bloqueado' || bloqueadoAvisado.has(d.id)) return;
          bloqueadoAvisado.add(d.id);
          if(!bloqueadoPrimera) try{ cfgEscuchar.bloqueado(d); }catch(err){ console.error('Duelo: bloqueado', err); }
        });
      }
      bloqueadoPrimera = false;
      if(cfgEscuchar.terminaTurno && soyGM()){
        listaH.forEach(d => {
          if(d.estado !== 'resuelto' || !d.ataque || !d.ataque.terminaTurno || terminaAvisado.has(d.id)) return;
          terminaAvisado.add(d.id);
          if(!terminaPrimera) try{ cfgEscuchar.terminaTurno(d); }catch(err){ console.error('Duelo: terminaTurno', err); }
        });
      }
      terminaPrimera = false;
      if(cfgEscuchar.dodgeLibre){
        listaH.forEach(d => {
          if(d.estado !== 'resuelto' || !d.contacto || !d.contacto.dodgeLibre || dodgeLibreAvisado.has(d.id)) return;
          dodgeLibreAvisado.add(d.id);
          if(!dodgeLibrePrimera && (esMio(d.defensor) || (soyGM() && d.defensor && d.defensor.tipo === 'creep'))) try{ cfgEscuchar.dodgeLibre(d); }catch(err){ console.error('Duelo: dodgeLibre', err); }
        });
      }
      dodgeLibrePrimera = false;
      // 👣🦎 Ganó la Evasión (2026-11-07: el Paso atrás y la pasiva Escurridizo): en la pantalla de quien esquivó, el mapa decide si ofrece el paso (js/107).
      if(cfgEscuchar.evasionGanada){
        listaH.forEach(d => {
          if(d.estado !== 'resuelto' || d.resultado !== 'fallo' || !d.contacto || d.contacto.gana !== 'defensor' || !d.eva || evasionAvisada.has(d.id)) return;
          if(d.defensa && d.defensa.modo && !/^(eva|evasion)$/.test(d.defensa.modo)) return;   // (parar con Parry o con escudo no es esquivar)
          evasionAvisada.add(d.id);
          if(!evasionPrimera) try{ cfgEscuchar.evasionGanada(d); }   // (quién lo recibe lo decide el mapa: quien maneja ese token, también con el 🎮 control)
          catch(err){ console.error('Duelo: evasionGanada', err); }
        });
      }
      evasionPrimera = false;
      if(cfgEscuchar.flechaErrada){
        listaH.forEach(d => {
          if(d.estado !== 'resuelto' || !d.ataque || !d.ataque.flecha || !['fallo', 'bloqueado'].includes(d.resultado) || flechaAvisada.has(d.id)) return;
          flechaAvisada.add(d.id);
          if(!flechaPrimera && esMio(d.atacante)) try{ cfgEscuchar.flechaErrada(d); }catch(err){ console.error('Duelo: flechaErrada', err); }
        });
      }
      flechaPrimera = false;
      if(cfgEscuchar.pdgEspGanado){   // 🔮 ganó una tirada de PdG.Esp (el Orbe del custodio, 2026-10-18), en la pantalla de quien la tiró
        // 🙈 (P320, 2026-11-24) también contra un escondido (todosDuelos): lo de quien la lanzó pasa igual; su texto no nombra al otro.
        todosH.forEach(d => {
          if(!d.contacto || d.contacto.gana !== 'atacante' || !d.hab || !d.hab.tira || d.hab.tira.stat !== 'pdgmg' || pdgEspAvisado.has(d.id)) return;
          pdgEspAvisado.add(d.id);
          if(!pdgEspPrimera && (esMio(d.atacante) || (soyGM() && d.atacante && d.atacante.tipo === 'creep' && !d.atacante.control))) try{ cfgEscuchar.pdgEspGanado(d); }catch(err){ console.error('Duelo: pdgEspGanado', err); }
        });
        pdgEspPrimera = false;
      }
      if(cfgEscuchar.habResistida && soyGM()){   // 🙈 también los duelos ocultos (P320; js/130 marca lo que nombra al escondido) · 🔮 el defensor le ganó la Res.Esp a una habilidad (el Contrahechizo, 2026-10-18): la pantalla del GM
        todosH.forEach(d => {
          if(!d.contacto || d.contacto.gana !== 'defensor' || !d.hab || resistidaAvisada.has(d.id)) return;
          resistidaAvisada.add(d.id);
          if(!resistidaPrimera) try{ cfgEscuchar.habResistida(d); }catch(err){ console.error('Duelo: habResistida', err); }
        });
        resistidaPrimera = false;
      }
      if(cfgEscuchar.disparoResuelto){   // 🏹 un ataque que terminó, en la pantalla de quien atacó (Lectura del viento, Racha, Encadenar; 2026-10-11)
        listaH.forEach(d => {
          if(d.estado !== 'resuelto' || !d.ataque || d.hab || disparoAvisado.has(d.id)) return;
          disparoAvisado.add(d.id);
          if(!disparoPrimera && (esMio(d.atacante) || (soyGM() && d.atacante && d.atacante.tipo === 'creep' && !d.atacante.control))) try{ cfgEscuchar.disparoResuelto(d); }catch(err){ console.error('Duelo: disparoResuelto', err); }
        });
        disparoPrimera = false;
      }
      if(cfgEscuchar.contactoGanado && soyGM()){   // 🔄 un ataque que acaba de pegar (ganó el contacto), antes del daño: la pantalla del GM (Cambiar de lugar, 2026-11-07)
        listaH.forEach(d => {
          if(!d.contacto || d.contacto.gana !== 'atacante' || !d.ataque || d.hab || d.estado === 'cancelado' || contactoAvisado.has(d.id)) return;
          contactoAvisado.add(d.id);
          if(!contactoPrimera) try{ cfgEscuchar.contactoGanado(d); }catch(err){ console.error('Duelo: contactoGanado', err); }
        });
        contactoPrimera = false;
      }
      if(cfgEscuchar.intercambioListo && soyGM()){   // 🔀 una habilidad que cambia de lugar (Intercambio arcano, 2026-11-18): entró (a un aliado, sin tirada; a un rival, ganó la contienda) → la pantalla del GM los cambia
        listaH.forEach(d => {
          if(!d.hab || !d.hab.intercambia || d.resultado !== 'pego' || d.estado === 'cancelado' || intercambioAvisado.has(d.id)) return;
          intercambioAvisado.add(d.id);
          if(!intercambioPrimera) try{ cfgEscuchar.intercambioListo(d); }catch(err){ console.error('Duelo: intercambioListo', err); }
        });
        intercambioPrimera = false;
      }
      if(cfgEscuchar.remachadoraErro && soyGM()){   // 🎯 la Remachadora (2026-10-11): errar o que la bloqueen vuelve la cuenta a 0
        listaH.forEach(d => {
          if(d.estado !== 'resuelto' || !d.ataque || !d.ataque.remachadora || !['fallo', 'bloqueado'].includes(d.resultado) || remachaAvisada.has(d.id)) return;
          remachaAvisada.add(d.id);
          try{ cfgEscuchar.remachadoraErro(d); }catch(err){ console.error('Duelo: remachadoraErro', err); }
        });
      }
      // Fase 'dodge' de un hechizo de área (pedido del dueño, 2026-09-27): avisa cuando un duelo ENTRA y cuando SALE
      // de la fase (se resolvió, moviéndose o declinando) — el mapa usa esto para minimizar/reabrir el cuadro solo y
      // mostrar un cartel de "no me quiero mover" mientras le toca decidir a quien defiende (o al GM).
      if(cfgEscuchar.dodgeEmpieza || cfgEscuchar.dodgeTermina){
        const enDodgeAhora = new Map(listaDuelos.filter(d => d.fase === 'dodge' && d.estado === 'esperando').map(d => [d.id, d]));
        enDodgeAhora.forEach((d, id) => {
          if(dodgeActivos.has(id)) return;
          dodgeActivos.add(id);
          if(cfgEscuchar.dodgeEmpieza) try{ cfgEscuchar.dodgeEmpieza(d); }catch(err){ console.error('Duelo: dodgeEmpieza', err); }
        });
        [...dodgeActivos].forEach(id => {
          if(enDodgeAhora.has(id)) return;
          dodgeActivos.delete(id);
          const d = listaDuelos.find(x => x.id === id) || {id};
          if(cfgEscuchar.dodgeTermina) try{ cfgEscuchar.dodgeTermina(d); }catch(err){ console.error('Duelo: dodgeTermina', err); }
        });
      }
      // El GM (en el mapa) aplica el daño al HP apenas el atacante lo tira.
      if(cfgEscuchar.aplicar && soyGM()){
        todosH.forEach(d => {
          const kAp = d.id + (generacion(d) ? '#' + generacion(d) : '');   // ↩ (parte B) un duelo deshecho se vuelve a aplicar
          if(d.fase !== 'dano' || !d.dano || d.dano.aplicado || tomado(d.dano) || danoPend(d.dano) || aplicando.has(kAp)) return;
          if(pideAceptar(d) && !d.dano.aceptado) return;   // 💔 el personaje que lo recibe todavía no tocó «Aplicar el daño»
          // 👀 (2026-11-05, segunda tanda de pruebas) una pantalla del GM en OTRO mapa tampoco reclama el daño: lo dejaba «el token ya no está en el mapa».
          if(cfgEscuchar.veLados && !cfgEscuchar.veLados(d)) return;
          aplicando.add(kAp);
          reclamarAplicacion(d.id).then(async mio => {
            if(!mio) return;
            let info;
            try{ info = await cfgEscuchar.aplicar(d); }
            catch(err){ console.error('Duelo: no se pudo aplicar el daño', err); info = {manual: true, motivoManual: 'no se pudo aplicar solo'}; }
            const crit = d.resultado === 'pego' && d.crit && d.crit.critico;
            await guardarAplicacion(d.id, {golpe: 0, ...info});
          }).catch(err => console.error('Duelo: error al aplicar el daño', err));
        });
      }
      // El GM (en el mapa) aplica los efectos que el atacante pidió («Aplicar») — y, desde el 2026-09-29, también
      // uno mismo cuando el efecto es sobre su propio personaje (`esMio(d.defensor)`, ej. Blindaje): antes esto
      // dependía SIEMPRE de que el GM tuviera el mapa abierto y conectado, así que un buff sobre uno mismo se
      // quedaba en «Aplicando…» para siempre si nadie más estaba mirando. Escribir la propia ficha nunca
      // necesita permiso de nadie más, así que no hace falta esperar al GM para eso puntual.
      if(cfgEscuchar.aplicarEfecto){
        todosH.forEach(d => {
          if(d.fase !== 'efectos' || !(soyGM() || esMio(d.defensor))) return;
          (d.efectos || []).forEach((ef, i) => {
            const clave = d.id + ':' + i + (generacion(d) ? '#' + generacion(d) : '');
            // 'pedido-gm' (🪝 el gancho de Arrastrar, 2026-11-04): pedido desde el principio, sin botón, y solo lo toma la pantalla del GM (una con este
            // código: una pestaña vieja, que solo conoce 'pedido', no lo reclama y lo deja «a mano»).
            // 'pedido-mapa' (2026-11-05): lo mismo, pero con un nombre que las pestañas viejas no conocen — una ficha del GM abierta desde antes tomaba
            // 'pedido-gm', no sabía arrastrar y lo dejaba «a mano» sin moverlo (visto en Claude · pruebas). Solo lo toma el mapa del GM (`aplicaDemora`).
            // 'pedido-lados' (2026-11-05, segunda tanda de pruebas): lo mismo que 'pedido-mapa', con otro nombre — una pestaña del mapa del GM cargada
            // entre el 'pedido-mapa' y el `veLados` (en otro mapa, sin esos tokens) lo tomaba y dejaba el Toque de carga o el gancho «a mano».
            if((ef.aplicar !== 'pedido' && ef.aplicar !== 'pedido-lados' && !((ef.aplicar === 'pedido-gm' || ef.aplicar === 'pedido-mapa') && soyGM())) || ef.aplicado || aplicando.has(clave)) return;
            if(_num(ef.trae) > 0 && ef.aplicar === 'pedido-lados' && !soyGM()) return;   // 🪝 el gancho, solo el mapa del GM
            if(cfgEscuchar.aplicaSolo && !soyGM() && !cfgEscuchar.aplicaSolo(d, ef)) return;
            // 👀 Una pantalla del GM que mira OTRO mapa no lo reclama (2026-11-05, visto probando Arrastrar en Claude · pruebas: otra pestaña del GM, en
            // otro mapa, tomaba el gancho y lo dejaba «uno de los dos ya no está en el mapa: traelo a mano»). Lo toma la que ve a los dos.
            if(cfgEscuchar.veLados && !cfgEscuchar.veLados(d)) return;
            const sp = specDeEfecto(ef);
            if(sp && sp.nombre === 'Demora' && !cfgEscuchar.aplicaDemora) return;   // el orden de turnos lo mueve el mapa
            if(_num(ef.trae) > 0 && !cfgEscuchar.aplicaDemora) return;   // 🪝 el gancho también (2026-11-05: la ficha o GM Tools de un GM lo reclamaban, no sabían arrastrar y quedaba «a mano», sin animación)
            aplicando.add(clave);
            reclamarEfecto(d.id, i).then(async mio => {
              if(!mio) return;
              let info;
              try{ info = await cfgEscuchar.aplicarEfecto(d, ef); }
              catch(err){ console.error('Duelo: no se pudo aplicar el efecto', err); info = {manual: true, nota: 'no se pudo aplicar solo: hacelo a mano'}; }
              await marcarEfecto(d.id, i, {aplicado: true, aplicar: '', nota: String(info.nota || (info.manual ? 'a mano' : '')).slice(0, 120), ...(info.sinEfecto ? {sinEfecto: true} : {})});
            }).catch(err => console.error('Duelo: error al aplicar el efecto', err));
          });
        });
      }
    }, err => console.error('Duelo: error escuchando los duelos', err));
    if(soyGM()) setInterval(revisarOcultos, 5000);
    setInterval(ocultoCuentaTick, 1000);   // ⏱ (P421 ✅) la cuenta del cartel del duelo aparte, en la pantalla de quien maneja al escondido
    if(cfgEscuchar.veOculto) setInterval(marcarEsperaOcultos, 3000);   // ⏱ (P321) la marca «estoy con otro duelo», desde el mapa de quien maneja al escondido
    if(soyGM()) setInterval(() => { try{ yetaRevisarTodos(); }catch(err){ console.error('Enyetar: revisar las pausas', err); } }, 3000);   // 😈 las pausas que quedaron sin maldición   // 🙈 lo que quedó esperando en un duelo oculto, pasado OCULTO_MS
    limpiarViejos();
  }

  /* 🙈 Un duelo oculto no frena a nadie (2026-11-22, dueño: «si el que está escondido tarda en hacer su tirada, el juego se frenaría… habría que
     encontrar alguna forma creativa de resolver eso»): el bando atacante nunca lo espera (corre aparte, ver vtt-hexgrid/js/13), y si quien maneja al
     escondido no hace lo que le toca en OCULTO_MS (no está, o no contesta), la pantalla del GM lo hace por él con la regla de siempre: tira su
     resistencia con el valor de su stat (`cfg.valorOculto(d, stat)`, el mismo de una tirada a mano), no se mueve en el dodge roll, acepta el daño,
     tira y aplica los efectos. Antes de eso, el GM con 👁 Revelar lo oculto lo ve y lo puede resolver a mano. */
  const OCULTO_MS = 40 * 1000;
  const OCULTO_SIGUE_MS = 4000;
  const ocultoVisto = new Map();   // id → {firma, desde, hecho, tomado}
  /* El reloj de un duelo oculto (2026-11-24, cola de pruebas: con clics, cada paso esperaba otros 40 s —tirar, aceptar el daño, los efectos—
     y el empujón llegaba a los 2 minutos y medio). Cada paso nuevo arranca sus 40 s; pero si la pantalla del GM ya lo tomó una vez (nadie
     contestaba), los pasos que siguen van enseguida (OCULTO_SIGUE_MS, lo justo para que rueden los dados): «pasado eso, lo hace por él» (P287). */
  function ocultoReloj(v, firma, ahora){
    if(v && v.firma === firma) return v;
    const tomado = !!(v && (v.hecho || v.tomado));
    return {firma, desde: tomado ? ahora - OCULTO_MS + OCULTO_SIGUE_MS : ahora, hecho: false, tomado,
      primero: v ? v.primero : undefined, latidoVal: v ? v.latidoVal : undefined, latidoVisto: v ? v.latidoVisto : undefined};
  }
  /* ⏱ Los 40 s esperan mientras quien maneja al escondido resuelve otro duelo (2026-11-29, P321 ✅, dueño: «la recomendación»: cuentan recién cuando
     se le abre el del escondido; pasados 2–3 minutos, se resuelve solo igual). Quien maneja al escondido lo sabe en SU pantalla (el mapa): si tiene a
     la vista otro duelo suyo sin terminar, o tiene otro duelo propio (a la vista de todos) sin terminar, y el del escondido no está a la vista, marca
     en el duelo `grupo.espera = {uid, ocupado: true, latido}` y lo repite cada ESPERA_LATIDO_MS; al quedar libre (o al abrir el del escondido) marca
     `ocupado: false`. La pantalla del GM, con su propio reloj (no compara horas de dos compus): mientras el latido sigue llegando (lo vio cambiar hace
     menos de ESPERA_VIGENTE_MS) y dice ocupado, los 40 s no corren; al soltarse, arrancan de cero. Sin ninguna pantalla que marque (el jugador no
     tiene el mapa abierto), los 40 s de siempre. Tope: a los OCULTO_TOPE_MS (3 min) de creado el duelo, se resuelve solo igual. */
  const OCULTO_TOPE_MS = 3 * 60 * 1000;
  const ESPERA_LATIDO_MS = 10000, ESPERA_VIGENTE_MS = 30000;
  // Pura: ¿esta pantalla está ocupada con otro duelo propio? (d = el duelo del escondido; vista = el id del duelo a la vista acá, o null; mio(lado))
  function ocultoOcupado(d, duelos, vista, mio){
    if(!d || vista === d.id) return false;
    const pend = x => !!x && x.id !== d.id && (x.estado === 'esperando' || x.estado === 'empate');
    const propio = x => !!(mio(x.defensor) || mio(x.atacante));
    const lista = Array.isArray(duelos) ? duelos : [];
    if(vista){ const x = lista.find(y => y && y.id === vista); if(pend(x) && propio(x)) return true; }
    return lista.some(x => pend(x) && !esOculto(x) && propio(x));
  }
  // Pura: la cuenta del GM. o = {desde, primero, ahora, ocupado, latidoHace, tomado} → {vence, desde, por: 'tope'|'ocupado'|'plazo'}.
  function ocultoPlazo(o){
    const ahora = _num(o.ahora), desde = _num(o.desde), primero = o.primero == null ? ahora : _num(o.primero);
    if(ahora - primero >= OCULTO_TOPE_MS) return {vence: ahora - desde >= OCULTO_SIGUE_MS, desde, por: 'tope'};
    if(!o.tomado && o.ocupado && _num(o.latidoHace) < ESPERA_VIGENTE_MS) return {vence: false, desde: ahora, por: 'ocupado'};
    return {vence: ahora - desde >= OCULTO_MS, desde, por: 'plazo'};
  }
  /* ⏱ La cuenta a la vista (2026-11-30, P421 ✅, dueño: «sí, hacer lo que sugerís»): el cartel del duelo aparte, en la pantalla de quien maneja al
     escondido, dice «⏱ Si no tirás, en N s se tira solo por vos» (o «⏸ Esperando: terminá el otro duelo»). Es la MISMA cuenta del GM (ocultoPlazo, con
     ocultoReloj y firmaOculto): esta pantalla la lleva con su propio reloj (los dos arrancan con el mismo cambio del duelo; puede haber unos segundos
     de diferencia, lo que tarda en llegar el cambio y la vuelta de 5 s del GM). Lo «ocupado» lo sabe acá mismo (ocultoOcupado, solo con el mapa:
     `cfg.veOculto`, como la marca); en la pantalla del GM (un creep escondido) usa su propio reloj, el que decide.
     Pura: ocultoQueda(o) (o = lo mismo que ocultoPlazo) → {ms (lo que falta; null si espera), por, topeMs (lo que falta para el tope de 3 min), desde}. */
  function ocultoQueda(o){
    const p = ocultoPlazo(o);
    const ahora = _num(o.ahora), primero = o.primero == null ? ahora : _num(o.primero), el = ahora - _num(p.desde);
    const topeMs = Math.max(0, OCULTO_TOPE_MS - (ahora - primero));
    if(p.por === 'ocupado') return {ms: null, por: p.por, topeMs, desde: p.desde};
    if(p.por === 'tope') return {ms: Math.max(0, OCULTO_SIGUE_MS - el), por: p.por, topeMs, desde: p.desde};
    return {ms: Math.max(0, Math.min(OCULTO_MS - el, Math.max(topeMs, OCULTO_SIGUE_MS - el))), por: p.por, topeMs, desde: p.desde};
  }
  const cuentaVisto = new Map();   // id → el reloj de esta pantalla (la misma forma que ocultoVisto)
  function ocultoCuentaDe(d, ahora){
    if(!esOculto(d) || !enCurso(d) || enYeta(d) || !esMio(d.defensor) || ocultoPorOjo(d)) return null;
    const esp = d.grupo.espera && typeof d.grupo.espera === 'object' ? d.grupo.espera : null;
    const g = soyGM() ? ocultoVisto.get(d.id) : null;
    if(g && g.firma === firmaOculto(d)){   // la pantalla del GM: su reloj, el que decide
      if(g.hecho) return {ms: 0, por: 'plazo', topeMs: 0, desde: g.desde};
      return ocultoQueda({desde: g.desde, primero: g.primero, ahora, ocupado: !!(esp && esp.ocupado), latidoHace: g.latidoVisto == null ? Infinity : ahora - g.latidoVisto, tomado: g.tomado});
    }
    const v = ocultoReloj(cuentaVisto.get(d.id), firmaOculto(d), ahora);
    cuentaVisto.set(d.id, v);
    if(v.primero == null) v.primero = d.creado && d.creado.toMillis ? Math.min(ahora, d.creado.toMillis()) : ahora;
    const vista = actual && (!actual.min || actual.apartado) ? actual.id : null;
    const ocupado = !!cfgEscuchar.veOculto && ocultoOcupado(d, todosDuelos, vista, esMio);
    const q = ocultoQueda({desde: v.desde, primero: v.primero, ahora, ocupado, latidoHace: 0, tomado: v.tomado});
    v.desde = q.desde;
    return q;
  }
  const ocultoCuentaTxtDe = (d, ahora) => { const q = ocultoCuentaDe(d, ahora); return q && typeof NoVisto !== 'undefined' && NoVisto.cuentaOcultoTxt ? NoVisto.cuentaOcultoTxt({...q, aTirar: ocultoATirar(d)}) : ''; };
  const ocultoCuentaChipDe = (d, ahora) => { const q = ocultoCuentaDe(d, ahora); return q && typeof NoVisto !== 'undefined' && NoVisto.cuentaOcultoChip ? NoVisto.cuentaOcultoChip(q) : ''; };
  function ocultoCuentaTick(){
    const ahora = Date.now();
    [...cuentaVisto.keys()].forEach(id => { if(!todosDuelos.some(d => d.id === id && enCurso(d))) cuentaVisto.delete(id); });
    todosDuelos.forEach(d => { if(esOculto(d) && enCurso(d) && esMio(d.defensor)) ocultoCuentaDe(d, ahora); });   // el reloj corre aunque no se vea
    document.querySelectorAll('[data-solo-cuenta]').forEach(el => {
      const d = todosDuelos.find(x => x.id === el.dataset.soloCuenta) || (actual && actual.id === el.dataset.soloCuenta ? actual.dato : null);
      const t = d ? ocultoCuentaTxtDe(d, ahora) : '';
      if(el.textContent !== t) el.textContent = t;
      el.hidden = !t;
    });
    chips.forEach(ch => {
      const d = ch._duelo, b = ch.querySelector('.duelo-chip-txt');
      if(!d || !b || ch._txtBase == null || !esOculto(d) || !esMio(d.defensor)) return;
      const t = ch._txtBase + ocultoCuentaChipDe(d, ahora) + resueltoCuentaChip(d, ahora);
      if(b.textContent !== t) b.textContent = t;
    });
  }
  // La marca, desde la pantalla de quien maneja al escondido (solo el mapa: `cfg.veOculto`). Escribe solo al cambiar, y el latido mientras está ocupada.
  const esperaEscrita = new Map();   // id → {ocupado, t}
  function marcarEsperaOcultos(){
    if(!cfgEscuchar.veOculto || !disponible()) return;
    const ahora = Date.now(), vista = actual && (!actual.min || actual.apartado) ? actual.id : null;
    for(const d of todosDuelos){
      if(!esOculto(d) || !enCurso(d) || !esMio(d.defensor)) continue;
      const ocupado = ocultoOcupado(d, todosDuelos, vista, esMio);
      const prev = esperaEscrita.get(d.id);
      if(!prev && !ocupado) continue;   // nunca estuvo ocupada: el GM cuenta como siempre
      if(prev && prev.ocupado === ocupado && (!ocupado || ahora - prev.t < ESPERA_LATIDO_MS)) continue;
      esperaEscrita.set(d.id, {ocupado, t: ahora});
      col().doc(d.id).update({'grupo.espera': {uid: String(yo() || '').slice(0, 128), ocupado, latido: ahora}})
        .catch(err => { esperaEscrita.delete(d.id); console.error('Duelo: no se pudo marcar la espera del duelo oculto', err); });
    }
  }
  function firmaOculto(d){
    return [d.estado, d.fase, d.pdg ? 1 : 0, d.eva ? 1 : 0, d.empate && d.empate.moneda ? 1 : 0, d.dano ? (d.dano.aceptado ? 2 : 1) : 0,
      (d.efectos || []).map(e => `${e.res ? 1 : 0}${e.aplicado ? 1 : 0}${e.aplicar || ''}`).join('.')].join('|');
  }
  async function revisarOcultos(){
    const ahora = Date.now();
    for(const d of todosDuelos){
      if(!venceSolo(d) || d.estado === 'resuelto' || d.estado === 'cancelado' || enYeta(d)){ ocultoVisto.delete(d.id); continue; }   // (😈 en pausa por Enyetar: espera)
      const f = firmaOculto(d);
      const v = ocultoReloj(ocultoVisto.get(d.id), f, ahora);
      ocultoVisto.set(d.id, v);
      if(v.hecho) continue;
      if(v.primero == null) v.primero = d.creado && d.creado.toMillis ? Math.min(ahora, d.creado.toMillis()) : ahora;
      // ⏱ (P321) ¿quien maneja al escondido está resolviendo otro duelo? El latido se mide con el reloj de esta pantalla.
      const esp = esOculto(d) && d.grupo.espera && typeof d.grupo.espera === 'object' ? d.grupo.espera : null;
      if(esp && esp.latido !== v.latidoVal){ v.latidoVal = esp.latido; v.latidoVisto = ahora; }
      const p = ocultoPlazo({desde: v.desde, primero: v.primero, ahora, ocupado: !!(esp && esp.ocupado), latidoHace: v.latidoVisto == null ? Infinity : ahora - v.latidoVisto, tomado: v.tomado});
      v.desde = p.desde;
      if(!p.vence) continue;
      if(cfgEscuchar.veLados && !cfgEscuchar.veLados(d)) continue;   // lo lleva la pantalla del GM que está en ese mapa
      v.hecho = true;
      try{ await resolverOcultoSolo(d); }catch(err){ console.error('Duelo: no se pudo resolver solo el duelo oculto', err); }
    }
  }
  /* 🥷 El golpe del Barrido / Remolino a un escondido (2026-11-29, P391 y P394, dueño: «está bien que le peguen, e inclusive si le pegan se revela.
     Si esquiva no se revela»; el duelo aparte, «sí»). Es un ataque con el arma de verdad (Evasión o Parry, Bloqueo, crítico, los efectos del arma),
     pero en un duelo aparte (`grupo.oculto` + `grupo.atq`): quien ataca no lo ve, así que lo suyo (el PdG, la Fuerza del golpe, los d20 del crítico,
     el daño y el daño de elemento) lo tira SU pantalla sola, sin mostrarlo, con los mismos ganchos de siempre (`vista`: la misma cuenta que el botón).
     El escondido tira lo suyo en su cuadro. Si la pantalla de quien ataca no está, lo suyo lo hace quien maneja al escondido a mano (✋) o la del GM a
     los 40 s (resolverOcultoSolo). Las tiradas de quien ataca no van a la Mesa salvo el daño (marcado: lo ve el bando del escondido). */
  const atqOcultoHecho = new Set();
  function atqOcultoCampo(d){
    if(!esOculto(d) || !d.grupo.atq || d.hab || d.creadoPor !== yo() || d.estado !== 'esperando' || enYeta(d)) return '';
    if(d.fase === 'contacto' && !d.pdg) return 'pdg';
    if(d.fase === 'bloqueo' && !d.fuerza && !contraPrePendiente(d)) return 'fuerza';
    if(d.fase === 'critico' && d.crit && !d.crit.d20) return 'critico';
    if(d.fase === 'dano' && !d.dano) return 'dano';
    if(d.fase === 'dano' && magPend(d.dano)) return 'magico';
    if(d.fase === 'dano' && salvPend(d.dano)) return 'salvaje';
    return '';
  }
  // Una fórmula de la vista («1d8+2 ÷2», «2d6 + 3», o un número suelto) → la tirada, con las mitades.
  function tiroDeFormulaVista(f){
    const txt = String(f || '');
    const mitades = (txt.match(/÷2/g) || []).length;
    let base = txt.replace(/\s*÷2/g, '').trim();
    let r = /d/i.test(base) && typeof tirarDados === 'function' ? tirarDados(base) : null;
    if(!r){ const v = Math.round(_num(base)); r = v > 0 ? tiroDeValor(v) : null; }
    if(!r) return null;
    let total = _num(r.total);
    for(let i = 0; i < mitades; i++) total = Math.max(1, Math.floor(total / 2));
    return {...r, total, formula: `${r.formula || base}${' ÷2'.repeat(mitades)}`.slice(0, 60)};
  }
  async function atqOcultoHooks(lado){
    let h = cfgEscuchar.hooksLocal ? cfgEscuchar.hooksLocal(lado) : null;
    if(h && typeof h.then === 'function'){ try{ h = await h; }catch(err){ h = null; } }
    return h || hooks();
  }
  async function atqOcultoTirar(d, campo){
    if(campo === 'critico'){ await tirarCritico(d.id); return; }
    if(campo === 'magico'){ const r = typeof tirarDados === 'function' ? tirarDados(d.dano.magico.formula) : null; if(r) await guardarMagico(d.id, r); return; }
    if(campo === 'salvaje'){ await tirarSalvaje(d); return; }
    const h = await atqOcultoHooks(d.atacante);
    const v = h && typeof h.vista === 'function' ? h.vista(d, campo) : null;
    const r = v && v.formula ? tiroDeFormulaVista(v.formula) : null;
    if(!r){ console.error('Barrido contra un escondido: no se pudo armar la tirada de', campo, v); return; }
    if(campo === 'pdg'){ await guardarTiro(d.id, 'pdg', r, null, h.statsCritico ? (h.statsCritico(d) || null) : null); return; }
    if(campo === 'fuerza'){ await guardarTiro(d.id, 'fuerza', r, null, null); return; }
    if(typeof mesaPublicar === 'function'){ try{ mesaPublicar(`${d.atacante.nombre} · Daño`, conOculta(d.id, {...r, ...(d.atacante.tipo === 'creep' ? {desde: 'gm'} : {})})); }catch(err){} }
    await guardarDano(d.id, r, [...efectosArmaDe(d, h), ...efectosDeHabilidad(d)]);
  }
  function atqOcultoRevisar(){
    for(const d of todosDuelos){
      const campo = atqOcultoCampo(d);
      if(!campo) continue;
      const k = d.id + ':' + campo + ':' + (campo === 'critico' ? 'c' : '');
      if(atqOcultoHecho.has(k)) continue;
      atqOcultoHecho.add(k);
      // (el duelo recién creado por esta misma pantalla llega primero de la memoria local: hasta que el servidor lo tiene, la transacción no lo
      // encuentra y no anota nada. Se espera a que esté y se vuelve a mirar.)
      col().doc(d.id).get({source: 'server'}).then(doc => {
        const x = doc.exists ? {id: doc.id, ...doc.data()} : null;
        if(!x || atqOcultoCampo(x) !== campo){ setTimeout(() => { atqOcultoHecho.delete(k); atqOcultoRevisar(); }, 1200); return; }
        return atqOcultoTirar(x, campo);
      }).catch(err => { console.error('Barrido contra un escondido: la tirada de quien ataca', err); setTimeout(() => { atqOcultoHecho.delete(k); atqOcultoRevisar(); }, 4000); });
    }
  }
  // 🥷 Un duelo aparte que terminó: el mapa revela al escondido si el golpe le entró (cfg.ocultoResuelto). Lo que ya estaba resuelto al abrir no cuenta.
  const ocultoResAvisado = new Set();
  let ocultoResPrimera = true;
  function ocultoResueltoRevisar(lista){
    const nuevos = lista.filter(d => esOculto(d) && d.grupo.atq && d.estado === 'resuelto' && !ocultoResAvisado.has(d.id));
    nuevos.forEach(d => ocultoResAvisado.add(d.id));
    if(ocultoResPrimera){ ocultoResPrimera = false; return; }
    if(cfgEscuchar.ocultoResuelto) nuevos.forEach(d => { try{ cfgEscuchar.ocultoResuelto(d); }catch(err){ console.error('Duelo: ocultoResuelto', err); } });
  }
  /* 🥷 La Evasión 1 de quien no lo vio venir (N12, 2026-12-22): la anota sola la pantalla de quien defiende (con su Resistencia a crítico y su Blindado,
     que solo sabe ella) o la del GM por un creep. Si no llega (nadie conectado), un rato después la anota la del GM o la de quien ataca, y los datos del crítico
     los completa la pantalla de quien defiende apenas los tiene (`sigiloCritFalta`), mientras no se hayan tirado los d20 ni el daño. */
  const SIGILO_EVA_MS = 6000, sigiloEvaDesde = new Map(), sigiloEvaVa = new Set();
  const sigiloCritFalta = m => !!(evaFija(m) && m.eva && !enYeta(m) && (!m.hab || m.hab.critTipo) && !(m.critDatos && m.critDatos.resistencia !== undefined)
    && m.estado === 'esperando' && !m.dano && !(m.crit && m.crit.d20) && ['contacto', 'critico', 'dano'].includes(m.fase));
  // Puro: el duelo con los datos que faltaban; si el golpe ya pegó, el crítico se vuelve a calcular con ellos.
  function sigiloCritCompletar(m, extra){
    m.critDatos = {...(m.critDatos || {}), ...extra};
    if(m.fase !== 'contacto' && m.resultado === 'pego'){ m.crit = null; entrarCritico(m); }
    return m;
  }
  async function sigiloCritPedir(d){
    const extra = await extraManual(d, 'eva');
    if(!extra) return false;
    const ref = col().doc(d.id);
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(doc.exists && sigiloCritFalta(doc.data())) tx.update(ref, cambiosDe(sigiloCritCompletar({...doc.data()}, extra)));
    });
    return true;
  }
  const sigiloCritVa = new Map();
  function sigiloEvaRevisar(){
    for(const d of todosDuelos){
      if(sigiloCritFalta(d) && (esMio(d.defensor) || (soyGM() && d.defensor.tipo === 'creep')) && (sigiloCritVa.get(d.id) || 0) < 20){   // (hasta unos 30 s)
        sigiloCritVa.set(d.id, (sigiloCritVa.get(d.id) || 0) + 1);
        sigiloCritPedir(d).catch(err => { console.error('No se pudieron completar los datos del crítico (sigilo):', err); return false; })
          .then(ok => { if(!ok) setTimeout(sigiloEvaRevisar, 1500); });
        continue;
      }
      if(!evaFija(d) || d.eva || d.estado !== 'esperando' || d.fase !== 'contacto' || enYeta(d) || sigiloEvaVa.has(d.id)) continue;
      if(!sigiloEvaDesde.has(d.id)) sigiloEvaDesde.set(d.id, Date.now());
      const van = Date.now() - sigiloEvaDesde.get(d.id), dueno = esMio(d.defensor) || (soyGM() && d.defensor.tipo === 'creep');
      if(!dueno && !(van >= SIGILO_EVA_MS + 2000 && (soyGM() || d.creadoPor === yo()))) continue;
      sigiloEvaVa.add(d.id);
      (async () => {
        let ok = false;
        try{
          // (el duelo recién creado por esta misma pantalla llega primero de la memoria local: se espera a que el servidor lo tenga)
          const doc = await col().doc(d.id).get({source: 'server'});
          const extra = doc.exists ? await extraManual(d, 'eva') : null;
          if(doc.exists && (extra || (d.hab && !d.hab.critTipo) || van >= SIGILO_EVA_MS)){
            const c = d.hab ? d.hab.contra.find(x => x.stat === 'eva') : null;
            await guardarTiro(d.id, 'eva', {total: 1, formula: '1', rolls: [], mod: 0}, {modo: c ? c.modo : 'evasion', itemId: '', itemNombre: '', costo: 0}, extra);
            ok = true;
          }
        }catch(err){ console.error('No se pudo anotar la Evasión 1 (sigilo):', err); }
        if(!ok) setTimeout(() => { sigiloEvaVa.delete(d.id); sigiloEvaRevisar(); }, 1000);
        else setTimeout(() => sigiloEvaVa.delete(d.id), 5000);
      })();
    }
    if(todosDuelos.some(d => evaFija(d) && !d.eva && d.estado === 'esperando' && d.fase === 'contacto' && !sigiloEvaVa.has(d.id))) setTimeout(sigiloEvaRevisar, 1500);
  }
  // Una tirada con el valor de un stat (como «🎲 Tirar a mano»), sin nada en pantalla.
  function tiroDeValor(valor){
    const f = typeof formulaParaValor === 'function' ? formulaParaValor(Math.max(1, Math.round(_num(valor)))) : null;
    if(!f) return null;
    const rolls = f.combo.map(x => 1 + Math.floor(Math.random() * x));
    return {formula: `${f.formula} (solo: no contestó)`.slice(0, 60), rolls, mod: f.mod, total: rolls.reduce((a, b) => a + b, 0) + f.mod};
  }
  async function resolverOcultoSolo(d){
    const valor = (lado, stat) => { try{ return cfgEscuchar.valorOculto ? _num(cfgEscuchar.valorOculto(d, lado, stat)) : 0; }catch(err){ return 0; } };
    if(d.estado === 'empate'){ await elegirParidad(d.id, 'defensor', Math.random() < 0.5 ? 'par' : 'impar'); return; }
    if(d.fase === 'contacto'){
      if(!d.pdg && !d.hab && d.grupo && d.grupo.atq){ const r = tiroDeValor(valor('atacante', 'pdg')); if(r) await guardarTiro(d.id, 'pdg', r, null, null); }   // 🥷 (P394)
      else if(!d.pdg && d.hab && d.hab.tira && d.hab.tira.stat){ const r = tiroDeValor(valor('atacante', d.hab.tira.stat) + _num(d.hab.tira.bono)); if(r) await guardarTiro(d.id, 'pdg', r, null, null); }
      // (la tirada de quien creó la zona, con su fórmula: la de los Pedos en el Mantenimiento, si no la tiró en 40 s)
      else if(!d.pdg && d.hab && d.hab.tira && d.hab.tira.formula && typeof tirarDados === 'function'){ const r = tirarDados(d.hab.tira.formula); if(r) await guardarTiro(d.id, 'pdg', {...r, formula: `${r.formula || d.hab.tira.formula} (solo: no contestó)`.slice(0, 60)}, null, null); }
      if(!d.eva){
        const c = d.hab && (d.hab.contra || [])[0];
        const r = c && c.formula && typeof tirarDados === 'function' ? tirarDados(c.formula) : tiroDeValor((c ? valor('defensor', c.stat || c.modo) : valor('defensor', 'eva')) + _num(c && c.bono));
        if(r) await guardarTiro(d.id, 'eva', r, {modo: (c && c.modo) || 'evasion', itemId: '', itemNombre: '', costo: 0}, null);
      }
      return;
    }
    if(d.fase === 'dodge'){ await resolverDodge(d.id, cfgEscuchar.chequearDodge ? !cfgEscuchar.chequearDodge(d) : false); return; }
    // 🥷 (P394) el golpe con arma de un duelo aparte (el Barrido): si nadie tiró, el Parry ganado sigue con el Bloqueo y el crítico con sus d20
    if(d.fase === 'bloqueo' && !d.hab){
      if(contraPrePendiente(d)){ await col().doc(d.id).update({'defensa.contraPre': 'no'}); return; }
      if(!d.fuerza){ const r = tiroDeValor(valor('atacante', 'fue')); if(r) await guardarTiro(d.id, 'fuerza', r, null, null); }
      if(!d.bloqueo){ const r = tiroDeValor(valor('defensor', 'bloqueo')); if(r) await guardarTiro(d.id, 'bloqueo', r, null, null); }
      return;
    }
    if(d.fase === 'critico' && d.crit && !d.crit.d20){ await tirarCritico(d.id); return; }
    if(d.fase === 'dano' && d.dano && !d.dano.aceptado && !d.dano.aplicado){ await aceptarDano(d.id); return; }
    if(d.fase === 'efectos'){
      const efs = d.efectos || [];
      if(efs.some(e => e && !e.res && !e.omitido && necesitaTiradaEf(e))){ await tirarEfectos(d.id); return; }
      for(let i = 0; i < efs.length; i++){
        const e = efs[i];
        if(!e || efectoResuelto(e) || e.aplicar) continue;
        await marcarEfecto(d.id, i, specDeEfecto(e) ? {aplicar: 'pedido-lados'} : {aplicado: true, aplicar: '', nota: 'a mano'});
      }
      // (cuando se aplican todos, el duelo se cierra solo: cerrarSiListo)
    }
  }

  async function limpiarViejos(){
    if(!soyGM()) return;
    try{
      const corte = firebase.firestore.Timestamp.fromMillis(Date.now() - 24 * 3600 * 1000);
      const snap = await col().where('creado', '<', corte).limit(30).get();
      await Promise.all(snap.docs.map(d => d.ref.delete()));
    }catch(e){ /* sin permiso o sin reglas nuevas: no pasa nada */ }
  }

  const abiertoId = () => actual && !actual.min ? actual.id : null;
  // ¿Ya llegó la primera lista del servidor? Hasta entonces `lista()` está vacía: quien anima «lo nuevo» no puede tomarla como «lo que ya había».
  const cargada = () => listaCargada;
  const lista = () => listaDuelos.slice();   // 🌱 los duelos que esta pantalla ve (el mapa dibuja la Raíz Tentacular: vtt js/153, 2026-12-06)
  const abiertoDato = () => actual && !actual.min ? actual.dato || null : null;   // 🎬 su documento (el mapa encuadra a los dos tokens: vtt js/155, 2026-12-06)   // ⏬ el duelo abierto (no minimizado) en esta pantalla (la Demora animada, 2026-11-04)
  return {refiltrarOcultos, cargada, magicoDeEfectos, partesMag, magLinea, cuentaConMag, danoSinEquipo, evaFija, pdgDeSigilo, sigiloCritFalta, sigiloCritCompletar, ocultoOcupado, abiertoDato, lista, ocultoPlazo, ocultoQueda, OCULTO_MS, OCULTO_SIGUE_MS, OCULTO_TOPE_MS, motivoEspera, esperaQueda, esperaTxt, ESPERA_TOPE_MS, cerrarPar, contraPorHab, contraPrePendiente, contraPreHtml, criticoVizHtml, tablaCriticoHtml, abiertoId, textoEfecto: EstadosAplicarTexto, quienDeLado, pagoHab, pagoHabTomar, fraseResumen, danoSinRes, danoSinEquipo, cuentaTxt, cuentaHtml, olvidarOpciones, desarmeListo, marcarDesarme, marcarDodgeArco, tiradaSumable, enyetarTirada, enYeta, yetaFrena, yetaPausar, yetaSeguir, yetaMarcar, yetaTipo, parListo, yetaAvisoTxt, esHijoDeYeta, filaOpciones, yetaQueHacer, dueloDeLaYeta, tiradasEnyetables, etqCampo, tiroDe, tiradasDeLado, puedeCambiar, repetirTotal, danoBase, efectosReset, reabrirDeshecho, yetaReclamar, monedaDeshacer, monedaDeshace, ultimoTerminado, ultimoTerminadoAhora, deshacible, deshacerPlan, deshacerVida, deshacerAtacante, deshacerEstados, estadosDelDuelo, vidaPerdida, generacion, estilos: inyectarCss, nombreEfGlo, esperarDados, limpiarEspalda, guardarDano, guardarMagico, entrarCritico, efectosDeHabilidad, reabrir, puedeReabrir, recibirRerollInfo, recibirFlash, recibirVista, conVistas, sumarATirada, opcionesHab, disponible, elegirObjetivo, crear, abrir, cerrar, minimizar, apartar, bajarALaTira, volverApartado, escuchar, recibirOpciones, specDeEfecto, resolverDodge, limpiarHab, pasosDe, tipoTxt};
})();
