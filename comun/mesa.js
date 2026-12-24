/* =========================================================
   MESA — tiradas compartidas en vivo (Firebase)
   Compartido por la ficha, gm-tools y el mapa (antes estaba copiado en
   los tres). Todas las tiradas pasan por mesaPublicar(), que las guarda
   en campanas/<partida>/tiradas; la Mesa muestra las últimas de todos al
   instante. Sin internet las tiradas funcionan igual, solo que no se
   comparten. Ver docs/workflow-firebase.md.

   Cada herramienta define, en su propio script:
   - MESA_DESDE: 'ficha' | 'gm' | 'mapa' (se guarda en cada tirada).
   - mesaQuien(origen): quién tira (el personaje, el creep o '').
     Si el origen empieza con "<quien> · ", ese prefijo se saca del origen
     (gm-tools arma "<creep> · Bloqueo").
   - MESA_AVISAR_SIN_SESION (opcional): avisar si se tira sin haber
     entrado a la partida (el mapa).
   La ficha y gm-tools usan la cajita flotante: mesaIniciar(alEntrar)
   la arma, entra a la partida y después llama a alEntrar(). El mapa
   tiene su propia Mesa en el HTML y solo usa mesaPublicar/mesaEscuchar.
   Usa $, esc, fmt, num y toast de cada herramienta.
   ========================================================= */

const MESA_MAX = 30;

let mesaIdsVistos = null;
let mesaNuevasEst = MesaNuevas.nuevo();   // qué llegó después de abrir la pantalla (comun/mesa-nuevas.js): solo eso se anima y se avisa
let mesaAnimadas = new Set();   // tiradas cuyo dado 3D ya se lanzó (la Mesa espera a que queden quietos antes de mostrar el resultado)
let mesaRetenida = null;         // {snap, fin}: la última lista de tiradas, esperando a los dados
// La tirada REAL (no una línea de sistema) más reciente del usuario actual, entre las que trae
// la Mesa ahora mismo — la usa, por ejemplo, la Polilla mística (2026-09-27) para saber a qué
// tirada sumarle el +2 desde una pantalla que no tiene su propio historial de tiradas (el mapa).
let mesaMiUltima = null;

function mesaEstado(texto){
  const el = document.getElementById('mesa-estado');
  if(el) el.textContent = texto;
}

// Descripción de la habilidad que se está ejecutando: viaja con su tirada,
// para que sea una sola línea en la Mesa y no dos.
let mesaTextoPendiente = '';
// Una línea de texto en la Mesa, sin dados (2026-10-05): los anuncios del sistema (usar un consumible, el Saque rápido, la Retirada…).
// quien (opcional, 2026-10-09): de quién es (un creep: el mapa de cada jugador decide si la ve, ver mesaFiltrar).
async function mesaLinea(texto, desde, quien){
  if(typeof fbDb === 'undefined' || !fbDb || !fbUsuario || !fbMiembro) return;
  mesaAntes(`${quien || ''} ${texto || ''}`);
  // 🙈 (P320, 2026-11-24) mientras el mapa aplica lo de un golpe a alguien escondido, la línea va marcada como las de su duelo (vtt-hexgrid/js/130).
  const marca = typeof window !== 'undefined' && typeof window.mesaLineaMarca === 'function' ? window.mesaLineaMarca(desde || 'recordatorio') : null;
  try{
    await fbDb.collection(fbRutaCampana('tiradas')).add({uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: String(quien || '').slice(0, 60), origen: String(texto || '').slice(0, 400),
      formula: '', rolls: [], mod: 0, total: 0, desde: marca ? marca.desde : (desde || 'recordatorio'), ...(marca && marca.ficha ? {ficha: marca.ficha} : {}), cuando: firebase.firestore.FieldValue.serverTimestamp()});
  }catch(err){ console.error('No se pudo anotar en la Mesa:', err); }
}
function mesaConTexto(detalle){ mesaTextoPendiente = String(detalle || '').slice(0, 300); }
// Lo que la pantalla tenga para escribir ANTES de una línea o tirada propia (2026-10-24, el mapa: el aviso «fuera de turno», que espera a que
// la acción de verdad ocurra). Va primero porque Firestore ordena por la hora de llegada.
function mesaAntes(texto){
  if(typeof window === 'undefined' || typeof window.mesaAntesDePublicar !== 'function') return;
  try{ window.mesaAntesDePublicar(String(texto || '')); }catch(e){ console.error(e); }
}

// Devuelve el id de la tirada en la Mesa (o undefined si no se publicó). r.quien: quién tira, si la herramienta no lo sabe por el
// origen (el mapa, cuando tira por un personaje). La `ficha` del personaje (r.ficha, o mesaFicha(origen) si la herramienta la
// define) viaja con la tirada: de ahí salen "mis últimas tiradas" de la Moneda Re-Roll y la Polilla (comun/tiradas-propias.js, P138).
async function mesaPublicar(origen, r){
  // Duelo (comun/duelo.js): el PdG, la Evasión, el Parry, la Fuerza del golpe y el Bloqueo de un duelo se publican juntos cuando tiran los dos (elegir la defensa es a ciegas).
  if(window.DUELO_RETENER) return;
  if(!fbDb || !fbUsuario || !fbMiembro){
    if(typeof MESA_AVISAR_SIN_SESION !== 'undefined' && MESA_AVISAR_SIN_SESION) toast('Entrá a la mesa para tirar');
    return;
  }
  mesaAntes(`${r.quien || ''} ${origen || ''}`);
  // 🙈 (P320) lo mismo que `mesaLinea`: una tirada que sale mientras el mapa aplica lo de un golpe a alguien escondido, marcada.
  if(!/^(sin)?oculta-/.test(String(r.desde || '')) && typeof window.mesaLineaMarca === 'function'){
    const marca = window.mesaLineaMarca(r.desde === 'gm' ? 'gm' : 'mapa');
    if(marca) r = {...r, desde: marca.desde, ficha: marca.ficha};
  }
  const texto = mesaTextoPendiente;
  mesaTextoPendiente = '';
  const quien = String(r.quien || mesaQuien(origen) || '');
  const ficha = String(r.ficha || (typeof mesaFicha === 'function' ? mesaFicha(origen) : '') || '').slice(0, 80);
  let origenTxt = String(origen || '');
  if(quien && origenTxt.startsWith(quien + ' · ')) origenTxt = origenTxt.slice(quien.length + 3);
  const doc = {
    uid: fbUsuario.uid,
    jugador: String(r.jugador || fbMiembro.nombre).slice(0, 60),   // r.jugador (2026-11-03): la tirada de un personaje ajeno en el duelo, con su dueño
    quien,
    origen: origenTxt,
    formula: String(r.formula || ''),
    rolls: (r.rolls || []).slice(0, 100),
    mod: num(r.mod),
    total: num(r.total),
    // r.desde = 'gm': la tirada de un creep que publica el mapa (Acciones nuevas, paso 4 etapa 4c): se pinta como las de GM Tools.
    desde: r.desde === 'gm' ? 'gm' : /^(sin)?oculta-(pj|creep):[a-z-]{1,20}$/.test(String(r.desde || '')) ? r.desde : MESA_DESDE,   // 🙈 (P263) una línea de un duelo oculto
    cuando: firebase.firestore.FieldValue.serverTimestamp(),
  };
  // Estilo de dados de quien tira (comun/dados3d.js): los demás lo ven con su color.
  // r.estiloDados (2026-11-18, el Meteoro: «a los dados del daño de fuego, algún efecto ígneo»): un estilo fijo para esta tirada ({c:'fire'}…), en vez del de quien tira.
  const estilo = r.estiloDados ? String(r.estiloDados).slice(0, 300) : (typeof dadosEstiloTxt === 'function' ? dadosEstiloTxt() : '');
  // Estados que afectaron esta tirada (r.estados = [{n, p:'buff'|'debuff'}], lo arma cada herramienta al tirar):
  // se pintan en la Mesa, verde los buffs y rojo los debuffs (mesaFilaContenido).
  const estados = Array.isArray(r.estados) && r.estados.length
    ? r.estados.slice(0, 8).map(e => ({
        n: String((e && (e.n || e.nombre)) || '').slice(0, 40),
        p: (e && (e.p || e.polaridad)) === 'buff' ? 'buff' : (e && (e.p || e.polaridad)) === 'debuff' ? 'debuff' : 'otro',
      })).filter(e => e.n)
    : [];
  // Afortunado (2026-09-24): la otra tirada, la descartada, viaja aparte para que la Mesa y los dados 3D muestren las DOS.
  // r.ventaja = {rolls, total, elegido}: los dados y el total de la descartada, y el total de la elegida (antes de mitades/bonos).
  const ventaja = r.ventaja && Array.isArray(r.ventaja.rolls)
    ? {rolls: r.ventaja.rolls.slice(0, 100).map(num), total: num(r.ventaja.total), elegido: num(r.ventaja.elegido)} : null;
  // Reglas viejas (no conocen "ventaja", "estados", "estilo" o "texto"): se reintenta quitando campos de a uno, la tirada sale igual.
  const extras = [['texto', texto], ['estilo', estilo], ['estados', estados.length ? estados : null], ['ventaja', ventaja], ['destacar', /^((malo:)?(max|idx:\d{1,2}(,\d{1,2}){0,19})|crit:\d{1,2})$/.test(String(r.destacar || '')) ? r.destacar : ''], ['ficha', ficha]].filter(x => x[1]);   // destacar: 'max' = los dados 3D hacen brillar el más alto (crítico); 'idx:0,2' = esos dados (los efectos que funcionaron, 2026-10-04)
  const intentos = [];
  for(let n = extras.length; n >= 0; n--) intentos.push({...doc, ...Object.fromEntries(extras.slice(0, n))});
  let err = null;
  for(const d of intentos){
    try{
      const ref = await fbDb.collection(fbRutaCampana('tiradas')).add({...d, cuando: firebase.firestore.FieldValue.serverTimestamp()});
      // 💪 Lo que se gasta con una tirada (Empower, 2026-10-22): la pantalla que lo sepa hacer (el mapa, js/37) mira los estados que la afectaron.
      if(typeof window !== 'undefined' && typeof window.mesaTrasPublicar === 'function'){ try{ window.mesaTrasPublicar({...doc, estados, ficha}, r); }catch(e){ console.error(e); } }
      return ref.id;
    }catch(e){
      err = e;
      if(e.code !== 'permission-denied') break;
    }
  }
  {
    console.error('No se pudo publicar la tirada en la mesa:', err);
    toast('La tirada no se pudo compartir con la mesa');
  }
}

// Color del nombre en la Mesa: dorado las propias, verde las de aliados,
// rojo las de creeps (desde gm-tools con un creep), blanco las neutras
// (tiradas libres sin personaje de otros) y lila el pase de turno.
function mesaClaseQuien(t){
  if(t.desde === 'mantenimiento') return 'mesa-q-turno';
  if(t.desde === 'gm' && t.quien) return 'mesa-q-creep';
  if(fbUsuario && t.uid === fbUsuario.uid) return 'mesa-q-propia';
  return t.quien ? 'mesa-q-aliado' : 'mesa-q-neutra';
}

// Contenido de una fila de tirada normal (no las líneas del sistema ni las
// de efectos al golpear, que arman lo suyo aparte): lo usa cada fila de
// #mesa-cuerpo y, si existe, el resumen de la última tirada (#mesa-resumen,
// lo único que se ve con la cajita achicada — ver mesaRender más abajo).
// 🙈 (2026-12-18, dueño) Las tiradas del GM (GM Tools y los creeps: desde 'gm', o 'oculta-…:gm' en un duelo oculto) se ven sin desglose
// para los jugadores: solo el número. El GM ve el detalle de todas. (No se mira quién la publicó: en un duelo las dos tiradas
// las sube quien tira último, a veces el jugador.)
function mesaDetalleOculto(t){
  const delGM = t && (t.desde === 'gm' || /:gm$/.test(String(t.desde || '')));
  const soyGMmesa = typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm;
  return !!(delGM && !soyGMmesa);
}

function mesaFilaContenido(t){
  const quien = t.quien || t.jugador || '?';
  const usuario = t.quien && t.jugador && t.quien !== t.jugador ? ` <span class="mesa-usuario">(${esc(t.jugador)})</span>` : '';
  const mod = num(t.mod) ? ` ${t.mod > 0 ? '+' : ''}${fmt(num(t.mod))}` : '';
  // Estados activos que afectaron esta tirada (comun/mesa.js los pinta; cada herramienta arma la lista al tirar):
  // verde = buff, rojo = debuff.
  const estados = Array.isArray(t.estados) ? t.estados.filter(e => e && e.n) : [];
  const estadosHtml = estados.length
    ? `<div class="mesa-estados">Afectada por ${estados.map(e => `<span class="mesa-${e.p === 'buff' || e.p === 'debuff' ? e.p : 'otro'}">${esc(e.n)}</span>`).join(', ')}</div>`
    : '';
  return `<span class="mesa-total">${fmt(num(t.total))}</span>` +
    `<span class="mesa-quien ${mesaClaseQuien(t)}">${esc(quien)}</span>${usuario} ${esc(t.origen)}` +
    (mesaDetalleOculto(t) ? '' : t.ventaja && Array.isArray(t.ventaja.rolls)
      ? `<div class="mesa-detalle" style="line-height:1.7">🍀 <b>Afortunado</b>: tiró dos veces y se queda con la mejor<br>` +
        `<span style="background:rgba(80,180,90,.28);border:1px solid #58b45f;border-radius:4px;padding:1px 6px">✔ ${esc(t.formula)} [${esc((t.rolls || []).join(', '))}]${esc(mod)} = <b>${fmt(num(t.ventaja.elegido))}</b></span> ` +
        `<span style="opacity:.6;text-decoration:line-through;border:1px dashed #888;border-radius:4px;padding:1px 6px">✘ [${esc(t.ventaja.rolls.join(', '))}]${esc(mod)} = ${fmt(num(t.ventaja.total))}</span></div>`
      : `<div class="mesa-detalle">${esc(t.formula)} [${esc((t.rolls || []).join(', '))}]${esc(mod)}</div>`) +
    estadosHtml +
    (t.texto ? `<div class="mesa-texto">${typeof Glosario !== 'undefined' ? Glosario.marcar(t.texto) : esc(t.texto)}</div>` : '');   // con los globos del glosario (2026-10-10)
}

// Ruta del PNG del ojo, relativa a este script (así sirve desde cualquier herramienta).
const MESA_OJO_URL = (() => { try{ return document.currentScript && document.currentScript.src ? new URL('ojo.png', document.currentScript.src).href : ''; }catch(e){ return ''; } })();
if(MESA_OJO_URL){ try{ new Image().src = MESA_OJO_URL; }catch(e){} }   // se precarga para que aparezca de golpe
// Alerta del ojo del GM (revela lo que estaba oculto): línea roja en la
// Mesa y, en todas las pantallas, un destello rojo con el ojo (comun/ojo.png)
// que aparece de golpe y a 1–2 segundos se apaga con fade.
// Estilos de las filas rojas de la Mesa y del destello: se ponen apenas se dibuja la Mesa,
// no solo cuando llega la alerta, para que las filas viejas del historial también se vean rojas.
function mesaAlertaEstilos(){
  if(!document.getElementById('mesa-alerta-css')){
    const st = document.createElement('style');
    st.id = 'mesa-alerta-css';
    st.textContent =
      '.mesa-tirada.mesa-alerta{background:rgba(160,20,20,.9)!important;color:#fff!important;border:1px solid #ff6a6a!important}' +
      '.mesa-tirada.mesa-recompensa{background:rgba(22,110,52,.92)!important;color:#fff!important;border:1px solid #5fd38a!important}' +
      '.mesa-tirada.mesa-recompensa .mesa-quien,.mesa-tirada.mesa-recompensa .mesa-detalle{color:#fff!important}' +
      '.mesa-tirada.mesa-alerta .mesa-quien,.mesa-tirada.mesa-alerta .mesa-detalle{color:#fff!important}' +
      '#alerta-ojo{position:fixed;inset:0;z-index:99999;pointer-events:none;display:flex;align-items:center;justify-content:center;' +
        'background:radial-gradient(ellipse at center,rgba(200,20,20,.35) 0%,rgba(150,0,0,.6) 60%,rgba(90,0,0,.8) 100%);opacity:1;transition:opacity 1.3s ease-out}' +
      '#alerta-ojo img{width:min(85vw,1000px);max-height:80vh;object-fit:contain;filter:drop-shadow(0 0 40px rgba(255,60,30,.85))}' +
      '#alerta-ojo span{font-size:min(55vmin,420px);line-height:1;filter:drop-shadow(0 0 30px rgba(255,60,30,.9))}' +
      '#alerta-ojo.apagar{opacity:0}' +
      '.mesa-duelo-frase{font-weight:700;line-height:1.35}' +
      // 🔍 «Ver detalle del duelo» como botón (dueño, 2026-11-03: «que se vea como un botón, con un reborde y un fondo más claro») que abre un recuadro
      '.mesa-duelo-btn{display:inline-block;cursor:pointer;font:inherit;font-size:12px;font-weight:700;margin-top:5px;padding:3px 10px;color:inherit;' +
        'border:1px solid currentColor;border-radius:6px;background:rgba(255,255,255,.14)}' +
      '.mesa-duelo-btn:hover{background:rgba(255,255,255,.26)}' +
      '#mesa-duelo-pop{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px}' +
      '#mesa-duelo-pop .caja{background:#211a16;color:#efe6da;border:1px solid #6b5443;border-top:3px solid #d9963c;border-radius:10px;' +
        'width:min(560px,100%);max-height:calc(100vh - 60px);display:flex;flex-direction:column;box-shadow:0 12px 40px rgba(0,0,0,.6);font-family:inherit}' +
      '#mesa-duelo-pop header{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #4a3b30}' +
      '#mesa-duelo-pop header h3{margin:0;font-size:15px;flex:1}' +
      '#mesa-duelo-pop .x{background:none;border:1px solid #6b5443;color:#efe6da;border-radius:6px;cursor:pointer;font-size:14px;padding:2px 9px}' +
      '#mesa-duelo-pop .frase{padding:12px 16px 4px;font-weight:700;line-height:1.4}' +
      '#mesa-duelo-pop .lineas{padding:6px 16px 12px;overflow:auto}' +
      '#mesa-duelo-pop .lineas div{padding:6px 0;border-bottom:1px dashed #4a3b30;line-height:1.4;font-size:13.5px}' +
      '#mesa-duelo-pop .lineas div:last-child{border-bottom:none}' +
      '#mesa-duelo-pop footer{padding:10px 16px;border-top:1px solid #4a3b30;text-align:right}' +
      '#mesa-duelo-pop footer button{background:#d9963c;color:#1d1714;border:none;border-radius:6px;padding:7px 18px;font-weight:700;cursor:pointer;font:inherit}';
    document.head.appendChild(st);
  }
}

function mesaAlertaOjo(){
  mesaAlertaEstilos();
  document.getElementById('alerta-ojo')?.remove();
  const capa = document.createElement('div');
  capa.id = 'alerta-ojo';
  // El ojo es un PNG con fondo transparente (comun/ojo.png); si no carga, queda el emoji.
  capa.innerHTML = MESA_OJO_URL ? '<img alt="" src="' + MESA_OJO_URL + '">' : '<span>👁</span>';
  const imgOjo = capa.querySelector('img');
  if(imgOjo) imgOjo.onerror = () => { capa.innerHTML = '<span>👁</span>'; };
  document.body.appendChild(capa);
  setTimeout(() => capa.classList.add('apagar'), 1100);
  setTimeout(() => capa.remove(), 2600);
}

// Número de turno en la cabecera de la Mesa flotante (lo pone la herramienta que lo sabe:
// la ficha y gm-tools). Se guarda por si la Mesa se arma después.
let mesaTurnoActual = null;
function mesaPonerTurno(n){
  mesaTurnoActual = n;
  const el = document.getElementById('mesa-turno');
  if(el) el.textContent = n ? 'T' + n : '';
}

// Líneas del sistema: no son una tirada real (ni la propia ni la de nadie), así que no cuentan
// como "la última tirada" para el resaltado verde ni para mesaMiUltima (Polilla mística).
const MESA_DESDE_SISTEMA = ["mantenimiento", "recordatorio", "habilidad", "efecto", "efecto-gm", "alerta", "alerta-roja", "recompensa", "reporte", "incierta", "incierta-pj", "incierta-creep", "mensaje", "publico"];

// 🔍 El recuadro con el detalle de un duelo (2026-11-03, dueño): título, la frase y el paso a paso; se cierra con Aceptar, la ✕, Esc o un clic afuera.
function mesaDueloDetalle(origen, frase, lineas){
  const viejo = document.getElementById('mesa-duelo-pop'); if(viejo) viejo.remove();
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const pop = document.createElement('div');
  pop.id = 'mesa-duelo-pop';
  pop.innerHTML = `<div class="caja" role="dialog" aria-modal="true"><header><h3>${e(origen.replace(/^⚔ Resumen del duelo · /, '⚔ Duelo: '))}</h3><button type="button" class="x" title="Cerrar">✕</button></header>` +
    `${frase ? `<div class="frase">${e(frase)}</div>` : ''}<div class="lineas">${(lineas || []).map(l => `<div>${e(l)}</div>`).join('') || '<div>Sin detalle.</div>'}</div>` +
    `<footer><button type="button" class="ok">Aceptar</button></footer></div>`;
  const cerrar = () => { pop.remove(); document.removeEventListener('keydown', tecla, true); };
  const tecla = ev => { if(ev.key === 'Escape'){ ev.stopPropagation(); ev.preventDefault(); cerrar(); } };
  pop.addEventListener('click', ev => { if(ev.target === pop || ev.target.closest('.x, .ok')) cerrar(); });
  document.addEventListener('keydown', tecla, true);
  document.body.appendChild(pop);
  const ok = pop.querySelector('.ok'); if(ok) ok.focus();
}
// ¿Esta línea llegó después de abrir la pantalla? (MesaNuevas, con lo que trajo Firebase antes del filtro de cada pantalla). Un mensaje
// secreto (no viene de las tiradas) sigue con el criterio de siempre: no estaba en lo que ya se dibujó.
function mesaEsNueva(d){
  if(mesaIdsVistos !== null && mesaIdsVistos.has(d.id)) return false;
  if(d._mensaje && !mesaNuevasEst.conocidos.has(d.id)) return mesaIdsVistos !== null;
  return MesaNuevas.esNueva(mesaNuevasEst, d.id, Date.now());
}
function mesaRender(docs){
  mesaAlertaEstilos();
  const cuerpo = $('#mesa-cuerpo');
  const primeraVez = mesaIdsVistos === null;
  const nuevasIds = new Set(docs.filter(mesaEsNueva).map(d => d.id));
  // La última tirada (no las líneas del sistema) va con fondo verde.
  const ultima = docs.find(d => !MESA_DESDE_SISTEMA.includes(d.data().desde));
  const ultimaId = ultima ? ultima.id : null;
  // La última tirada REAL propia (ver mesaMiUltima más arriba): mismo criterio, pero además uid.
  if(fbUsuario){
    const mia = docs.find(d => { const t = d.data(); return t.uid === fbUsuario.uid && !MESA_DESDE_SISTEMA.includes(t.desde); });
    mesaMiUltima = mia ? mia.data({serverTimestamps: 'estimate'}) : null;
    if(typeof renderPolillaBoton === 'function') renderPolillaBoton();
  }
  // Resumen de esa misma última tirada: solo existe en la Mesa flotante
  // (ficha y gm-tools) — es lo que se ve con la cajita achicada, ver CSS de
  // #mesa-resumen en cada herramienta.
  const resumen = document.getElementById('mesa-resumen');
  if(resumen){
    resumen.classList.toggle('con-tirada', !!ultima);
    resumen.innerHTML = ultima
      ? mesaFilaContenido(ultima.data({serverTimestamps: 'estimate'}))
      : '<div class="mesa-vacia">Todavía nadie tiró.</div>';
  }
  let hayAjena = false;
  cuerpo.innerHTML = docs.length ? '' : '<div class="mesa-vacia">Todavía nadie tiró.</div>';
  docs.forEach(d => {
    const t = d.data({serverTimestamps: 'estimate'});
    const nueva = nuevasIds.has(d.id);
    if(nueva && fbUsuario && t.uid !== fbUsuario.uid) hayAjena = true;
    // 🕊️ Un mensaje secreto que ME llegó (comun/mensajes.js, 2026-11-22): solo en mi Mesa, con su color y su brillo; tocarlo abre la conversación.
    // Desde el 2026-11-24 (P285) también los que mandé yo (otro tono, sin brillo) y los 📣 a todo el grupo (los ven todos; vienen entre las tiradas).
    if(t.desde === 'mensaje' || t.desde === 'publico'){
      const yoUid = fbUsuario ? fbUsuario.uid : '';
      const mio = t.desde === 'publico' ? t.uid === yoUid : t.de === yoUid;
      if(nueva && !mio) hayAjena = true;
      const div = document.createElement('div');
      div.className = 'mesa-tirada mesa-sistema ' + (t.desde === 'publico' ? 'mesa-publico' : 'mesa-mensaje' + (mio ? ' mesa-mensaje-mio' : '')) + (nueva ? ' nueva' : '');
      div.title = t.desde === 'publico' ? 'Mensaje a todo el grupo: tocá para abrir la conversación del grupo' : 'Mensaje secreto: tocá para abrir la conversación y responder';
      div.innerHTML = t.desde === 'publico' ? Mensajes.publicoHtml(t, yoUid) : Mensajes.mesaHtml(t, yoUid);
      // 👥 La conversación del mensaje (de a dos o el chat de grupo, 2026-11-29: Mensajes.claveDe).
      div.addEventListener('click', () => Mensajes.abrirConversacion(t.desde === 'publico' ? Mensajes.GRUPO : (Mensajes.claveDe(t, yoUid) || (mio ? (t.para || [])[0] : t.de))));
      if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
      cuerpo.appendChild(div);
      return;
    }
    // Efectos al golpear de un arma: línea resaltada (comun/efectos-golpe.js).
    if(EfectosGolpe.esLineaMesa(t)){
      const div = document.createElement('div');
      div.className = 'mesa-tirada mesa-efecto' + (nueva ? ' nueva' : '');
      div.innerHTML = EfectosGolpe.mesaHtml(t, t.desde === 'efecto-gm' ? 'mesa-q-creep' : mesaClaseQuien(t));
      if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
      cuerpo.appendChild(div);
      return;
    }
    // Alerta del ojo del GM: línea roja bien evidente y el destello en pantalla.
    if(t.desde === 'alerta'){
      const div = document.createElement('div');
      div.className = 'mesa-tirada mesa-sistema mesa-alerta' + (nueva ? ' nueva' : '');
      div.innerHTML = `<span class="mesa-quien">👁 ${esc(t.origen)}</span>${t.formula ? `<div class="mesa-detalle">${esc(t.formula)}</div>` : ''}`;
      if(nueva){ setTimeout(() => div.classList.remove('nueva'), 1500); mesaAlertaOjo(); }
      cuerpo.appendChild(div);
      return;
    }
    // 🎭 Acción incierta (2026-10-09, vtt-hexgrid/js/29): lo que hace alguien que no se ve (o el detalle para su bando, ej. una trampa).
    if(String(t.desde || '').startsWith('incierta')){
      const div = document.createElement('div');
      div.className = 'mesa-tirada mesa-sistema mesa-incierta' + (nueva ? ' nueva' : '');
      div.style.cssText = 'border-left:3px solid #8A5CC2;background:rgba(138,92,194,.10)';
      div.innerHTML = `<span class="mesa-quien">${esc(t.origen)}</span>${t.formula ? `<div class="mesa-detalle">${esc(t.formula)}</div>` : ''}`;
      if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
      cuerpo.appendChild(div);
      return;
    }
    // Recompensas del combate: línea verde que queda verde (XP, DDE y despojos que se cargaron a cada uno).
    if(t.desde === 'recompensa'){
      const div = document.createElement('div');
      div.className = 'mesa-tirada mesa-sistema mesa-recompensa' + (nueva ? ' nueva' : '');
      div.innerHTML = `<span class="mesa-quien">${esc(t.origen)}</span>${t.formula ? `<div class="mesa-detalle">${esc(t.formula)}</div>` : ''}`;
      if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
      cuerpo.appendChild(div);
      return;
    }
    // Alerta roja de la mesa (ej. una acción hecha sin No2 suficientes, o un
    // personaje en sigilo que entró en Mover libre): línea roja, sin el destello del ojo.
    if(t.desde === 'alerta-roja'){
      const div = document.createElement('div');
      div.className = 'mesa-tirada mesa-sistema mesa-alerta' + (nueva ? ' nueva' : '');
      div.innerHTML = `<span class="mesa-quien">${esc(t.origen)}</span>${t.formula ? `<div class="mesa-detalle">${esc(t.formula)}</div>` : ''}`;
      if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
      cuerpo.appendChild(div);
      return;
    }
    // Reporte del Mantenimiento de un personaje (2026-09-24): qué le pasó en el pase de turno (veneno, regeneración, estados
    // que se terminan…). `origen` = título, `formula` = una línea por renglón.
    if(t.desde === 'reporte'){
      const div = document.createElement('div');
      div.className = 'mesa-tirada mesa-sistema mesa-turno' + (nueva ? ' nueva' : '');
      const lineas = String(t.formula || '').split('\n').filter(Boolean);
      // ⚔ El final de un duelo (2026-10-28, dueño): la frase de lo que pasó a la vista y el paso a paso plegado, con «🔍 Ver detalle del duelo».
      if(t.texto && /^⚔ Resumen del duelo/.test(String(t.origen || ''))){
        div.classList.add('mesa-duelo-fin');
        // ↩ (Enyetar parte B, 2026-11-27): un resultado deshecho queda tachado, con el motivo («↩ cambiado por 😈 Enyetar de X»).
        div.innerHTML = (t.deshecha ? `<div class="mesa-duelo-frase" style="text-decoration:line-through;opacity:.6">⚔ ${esc(t.texto)}</div><div class="mesa-detalle" style="color:#c9a5ff">${esc(t.deshecha)}</div>`
          : `<div class="mesa-duelo-frase">⚔ ${esc(t.texto)}</div>`) +
          `<button type="button" class="mesa-duelo-btn">🔍 Ver detalle del duelo</button>`;
        // 🔍 El detalle se abre en un recuadro (dueño, 2026-11-03: «que se abra como un recuadro… que no quede ahí en la Mesa, queda muy poco claro»).
        div.querySelector('.mesa-duelo-btn').addEventListener('click', ev => { ev.stopPropagation(); mesaDueloDetalle(String(t.origen || ''), String(t.texto || ''), lineas); });
        if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
        cuerpo.appendChild(div);
        return;
      }
      div.innerHTML = `<span class="mesa-quien mesa-q-turno">⟳ ${esc(t.quien || t.jugador || '?')}</span> <span class="mesa-usuario">${esc(t.origen)}</span>` +
        lineas.map(l => `<div class="mesa-detalle">${esc(l)}</div>`).join('');
      if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
      cuerpo.appendChild(div);
      return;
    }
    // Líneas del sistema (no son tiradas): pase de turno y recordatorios.
    if(t.desde === 'mantenimiento' || t.desde === 'recordatorio' || t.desde === 'habilidad'){
      const div = document.createElement('div');
      div.className = 'mesa-tirada mesa-sistema' + (t.desde === 'mantenimiento' ? ' mesa-turno' : '') + (nueva ? ' nueva' : '');
      div.innerHTML = t.desde === 'mantenimiento'
        ? `<span class="mesa-quien mesa-q-turno">⟳ ${esc(t.origen)}</span><div class="mesa-detalle">Pasó el turno</div>`
        : `<span class="mesa-quien ${mesaClaseQuien(t)}">${esc(t.quien || t.jugador || '?')}</span>${t.quien && t.jugador && t.quien !== t.jugador ? ` <span class="mesa-usuario">(${esc(t.jugador)})</span>` : ''} ${t.desde === "habilidad" ? "⚡" : "🔔"} ${esc(t.origen)}${t.desde === "habilidad"
            ? `<div class="mesa-texto">${t.formula ? esc(t.formula) : "(esta habilidad no tiene descripción cargada)"}</div>`
            : (t.formula ? `<div class="mesa-detalle">${esc(t.formula)}</div>` : "")}`;
      if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
      cuerpo.appendChild(div);
      return;
    }
    const div = document.createElement('div');
    div.className = 'mesa-tirada' + (d.id === ultimaId ? ' ultima' : '') + (nueva ? ' nueva' : '');
    div.innerHTML = t.deshecha ? `<div style="text-decoration:line-through;opacity:.6">${mesaFilaContenido(t)}</div><div class="mesa-detalle" style="color:#c9a5ff">${esc(t.deshecha)}</div>` : mesaFilaContenido(t);
    if(nueva) setTimeout(() => div.classList.remove('nueva'), 1500);
    cuerpo.appendChild(div);
  });
  mesaIdsVistos = new Set(docs.map(d => d.id));
  docs.forEach(d => MesaNuevas.mostrada(mesaNuevasEst, d.id));
  // Aviso opcional a la herramienta de que llegaron tiradas nuevas (el mapa lo
  // usa para cerrar el "giro gratis" cuando alguien hace algo).
  if(!primeraVez && typeof mesaAlAccionNueva === 'function'){
    const nuevas = docs.filter(d => nuevasIds.has(d.id) && !d._mensaje);   // 🕊️ un mensaje secreto no es una acción
    if(nuevas.length) mesaAlAccionNueva(nuevas);
  }
  // Lo que llegó de esta misma pantalla (2026-10-24: el mapa suelta ahí el aviso «fuera de turno» de una acción que escribió en la Mesa por su cuenta).
  if(!primeraVez && typeof window !== 'undefined' && typeof window.mesaLlegaronMias === 'function' && fbUsuario){
    const mias = docs.filter(d => nuevasIds.has(d.id) && !d._mensaje && d.data().uid === fbUsuario.uid).map(d => d.data());
    if(mias.length){ try{ window.mesaLlegaronMias(mias); }catch(e){ console.error(e); } }
  }
  // Dados 3D para las tiradas nuevas, de la más vieja a la más nueva.
  if(!primeraVez && typeof dadosAnimarTirada === 'function'){
    docs.filter(d => nuevasIds.has(d.id) && !d._mensaje && !mesaAnimadas.has(d.id)).reverse().forEach(d => dadosAnimarTirada(d.data()));
  }
  // Cajita flotante achicada: avisa que llegó una tirada de otro.
  const mesa = document.getElementById('mesa');
  if(hayAjena && mesa && mesa.classList.contains('colapsada')) mesa.classList.add('aviso');
}

/* Primero los dados, después el resultado (dueño, 2026-09-26, para todo el juego): cuando llega una tirada que se va a animar en 3D, la Mesa lanza los dados
   enseguida pero NO muestra la línea hasta que quedan quietos (máximo 7 segundos; sin espera si las animaciones están apagadas o la pestaña está oculta). */
let mesaUltimoSnap = null;
/* 🙈 Las líneas de un duelo oculto (comun/duelo.js, P263, 2026-11-22): `desde = 'oculta-<pj|creep>:<desde de siempre>'` y `ficha` = el escondido.
   Las ve solo su bando (el mapa lo decide mejor: vtt-hexgrid/js/29 mesaFiltrar, mirando si esta pantalla lo ve); sin mapa, un personaje escondido
   solo lo ven los jugadores y un creep escondido solo el GM. `mesaOcultaParte(t)` → {tipo, desde} o null; `mesaOcultaDoc(d, desde)` = la línea con su desde. */
/* 🙈 `sinoculta-<pj|creep>:<desde>` (P311, 2026-11-26) es la otra cara, como `datos.sinEscondido` de los momentos: la versión para los que NO lo
   ven («Alguien clava un tótem…»); quien lo ve lee la marcada `oculta-…`, con el nombre. `mesaOcultaParte` → {tipo, desde, sin: true}. */
function mesaOcultaParte(t){
  const m = /^(sin)?oculta-(pj|creep):(.+)$/.exec(String((t && t.desde) || ''));
  return m ? (m[1] ? {tipo: m[2], desde: m[3], sin: true} : {tipo: m[2], desde: m[3]}) : null;
}
function mesaOcultaDoc(d, desde){
  const t = d.data({serverTimestamps: 'estimate'}), x = {...t, desde};
  return {id: d.id, data: () => x};
}
function mesaOcultaSinMapa(d){
  const o = mesaOcultaParte(d.data());
  if(!o) return d;
  const gm = typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm === true;
  const suyo = (o.tipo === 'creep') === gm;
  return (o.sin ? !suyo : suyo) ? mesaOcultaDoc(d, o.desde) : null;
}
function mesaProcesar(snap){
  mesaUltimoSnap = snap;
  MesaNuevas.pasar(mesaNuevasEst, MesaNuevas.docsDe(snap), !!(snap.metadata && snap.metadata.fromCache), Date.now());   // antes del filtro
  // 🎭 El mapa filtra lo que cada uno no tiene que ver (vtt-hexgrid/js/29: creeps sin revelar, acciones inciertas).
  if(typeof mesaFiltrar === 'function') snap = {docs: mesaFiltrar(snap.docs)};
  else snap = {docs: snap.docs.map(mesaOcultaSinMapa).filter(Boolean)};   // 🙈 la ficha suelta y GM Tools: lo de un duelo oculto, solo su bando
  // 🕊️ Los mensajes secretos que me llegaron, mezclados por hora (comun/mensajes.js; no pasan por el filtro ni se animan).
  if(typeof Mensajes !== 'undefined') snap = {docs: Mensajes.mesa(snap.docs, MESA_MAX)};
  const docs = snap.docs;
  const primeraVez = mesaIdsVistos === null;
  const puedeEsperar = !primeraVez && typeof dadosAnimarTirada === 'function' && typeof dadosAnimara === 'function';
  const nuevas = puedeEsperar ? docs.filter(d => !d._mensaje && mesaEsNueva(d) && !mesaAnimadas.has(d.id)) : [];
  const animables = nuevas.filter(d => { try{ return dadosAnimara(d.data()); }catch(e){ return false; } });
  if(!animables.length && !mesaRetenida){ mesaRender(docs); return; }
  const lanzar = () => animables.reverse().forEach(d => { mesaAnimadas.add(d.id); dadosAnimarTirada(d.data()); });
  if(mesaRetenida){ mesaRetenida.snap = snap; lanzar(); return; }   // ya se está esperando: solo se guarda lo último
  const ret = {snap};
  mesaRetenida = ret;
  let empezo = typeof dados !== 'undefined' && dados.rodando > 0, hecho = false, tMax, tMin;
  const ini = () => { empezo = true; };
  const fin = () => {
    if(hecho) return;
    hecho = true;
    window.removeEventListener('dados-inicio', ini); window.removeEventListener('dados-quietos', quietos);
    clearTimeout(tMax); clearTimeout(tMin);
    setTimeout(() => { if(mesaRetenida === ret){ mesaRetenida = null; mesaRender(ret.snap.docs); } }, 350);   // un instante para verlos quietos
  };
  const quietos = () => { if(empezo) fin(); };
  window.addEventListener('dados-inicio', ini);
  window.addEventListener('dados-quietos', quietos);
  tMin = setTimeout(() => { if(!empezo) fin(); }, 2200);   // los dados no llegaron a empezar
  tMax = setTimeout(fin, 7000);
  lanzar();   // se lanzan DESPUÉS de escuchar los eventos, así no se pierde el «empezaron»
}

// Volver a pasar lo último por el filtro (el mapa, cuando llegan los tokens).
function mesaRefiltrar(){ if(mesaUltimoSnap && !mesaRetenida) mesaProcesar(mesaUltimoSnap); }

function mesaEscuchar(){
  if(typeof Mensajes !== 'undefined') Mensajes.iniciar();   // 🕊️ mensajes secretos (comun/mensajes.js): el 🕊️ de la Mesa, el comando /m y el 🕊️ flotante
  $('#mesa-cuerpo').innerHTML = '<div class="mesa-vacia">Cargando tiradas…</div>';
  fbDb.collection(fbRutaCampana('tiradas'))
    .orderBy('cuando', 'desc').limit(MESA_MAX)
    // Con los cambios de «metadata» para enterarse de cuándo deja de ser la copia local (fromCache): lo de antes no se anima.
    .onSnapshot({includeMetadataChanges: true}, snap => {
      mesaEstado(`${fbPartida.nombre} · ${fbMiembro.nombre} · ${fbMiembro.gm ? "GM" : "jugador"}`);
      if(mesaNuevasEst.listo && !snap.docChanges().length){ mesaUltimoSnap = snap; return; }   // solo cambió la metadata
      mesaProcesar(snap);
    }, err => {
      console.error('Error escuchando la mesa:', err);
      mesaEstado('desconectada');
      $('#mesa-cuerpo').innerHTML = '<div class="mesa-vacia">No se pudieron leer las tiradas — mirá la consola.</div>';
    });
}

// Cajita flotante de la ficha y gm-tools. Arma la cajita, entra a la
// partida y, si todo está bien, llama a alEntrar().
async function mesaIniciar(alEntrar){
  const mesa = document.createElement('div');
  mesa.id = 'mesa';
  mesa.innerHTML =
    '<div id="mesa-cabecera" title="Clic: achicar o agrandar · Arrastrar: mover">' +
      fbLinkInicioHtml('⌂') + '<span id="mesa-titulo">Mesa</span><span id="mesa-turno" title="Turno actual" style="font-family:\'Space Mono\',monospace;font-size:10px;color:#9A867E"></span>' + dadosBotonHtml() + mesaBorrarHtml() + '<span id="mesa-estado">conectando…</span><span id="mesa-flecha"></span>' +
    '</div>' +
    '<div id="mesa-resumen"></div>' +
    '<div id="mesa-cuerpo"></div>' +
    '<form id="mesa-tirar"><input id="mesa-formula" placeholder="Tirada libre, ej: 2d6+3" autocomplete="off"><button type="submit" class="btn">Tirar</button></form>' +
    '<div id="mesa-grilla"><button type="button" class="btn" title="Grilla de dados: elegí dado y cantidad">🎲 Dados</button></div>';
  document.body.appendChild(mesa);
  mesaPonerTurno(mesaTurnoActual);
  const cabecera = $('#mesa-cabecera');
  dadosConectarBoton(mesa);
  // Grilla de dados al costado de la cajita (comun/grilla-dados.js).
  grillaConectar($('#mesa-grilla button'), {ancla: mesa, alTirar: f => registrarTirada('Tirada libre', tirarDados(f))});

  // Tirada libre por fórmula, igual que en el mapa: se publica en la Mesa
  // y queda en el historial de la sesión.
  $('#mesa-tirar').onsubmit = e => {
    e.preventDefault();
    const r = tirarDados($('#mesa-formula').value);
    if(!r){ toast('Fórmula no válida — ej: 2d6+3'); return; }
    registrarTirada('Tirada libre', r);
    $('#mesa-formula').value = '';
  };

  // Posición: la cajita se arrastra desde la cabecera y el lugar queda
  // guardado en este navegador. Mientras nunca se la movió, va abajo a la
  // derecha, justo encima del dock si la herramienta tiene uno (aunque la
  // barra ocupe dos renglones). Nunca queda afuera de la pantalla.
  const dock = document.querySelector('.dock');
  let posicion = null;
  try{ posicion = JSON.parse(localStorage.getItem('mesa-posicion') || 'null'); }catch(e){}
  const encuadrar = () => {
    if(!posicion){
      mesa.style.left = mesa.style.top = mesa.style.right = '';
      mesa.style.bottom = dock ? (dock.offsetHeight + 12) + 'px' : '';
      return;
    }
    const x = Math.max(0, Math.min(posicion.x, window.innerWidth - mesa.offsetWidth));
    const y = Math.max(0, Math.min(posicion.y, window.innerHeight - mesa.offsetHeight));
    mesa.style.left = x + 'px';
    mesa.style.top = y + 'px';
    mesa.style.right = mesa.style.bottom = 'auto';
  };
  window.addEventListener('resize', encuadrar);

  let arrastre = null, recienMovida = false;
  cabecera.addEventListener('pointerdown', e => {
    if(e.button !== 0 || e.target.closest('.fb-inicio, .dados3d-boton, .dados3d-config, .mesa-borrar')) return;
    const r = mesa.getBoundingClientRect();
    arrastre = {px: e.clientX, py: e.clientY, x: r.left, y: r.top, movio: false};
    cabecera.setPointerCapture(e.pointerId);
  });
  cabecera.addEventListener('pointermove', e => {
    if(!arrastre) return;
    const dx = e.clientX - arrastre.px, dy = e.clientY - arrastre.py;
    if(!arrastre.movio && Math.abs(dx) + Math.abs(dy) < 5) return;  // un clic con pulso tembloroso no es arrastre
    arrastre.movio = true;
    mesa.classList.add('arrastrando');
    posicion = {x: arrastre.x + dx, y: arrastre.y + dy};
    encuadrar();
  });
  const soltar = () => {
    if(!arrastre) return;
    recienMovida = arrastre.movio;
    arrastre = null;
    mesa.classList.remove('arrastrando');
    if(recienMovida){
      posicion = {x: parseFloat(mesa.style.left), y: parseFloat(mesa.style.top)};
      try{ localStorage.setItem('mesa-posicion', JSON.stringify(posicion)); }catch(e){}
    }
  };
  cabecera.addEventListener('pointerup', soltar);
  cabecera.addEventListener('pointercancel', soltar);

  const aplicarColapso = colapsada => {
    mesa.classList.toggle('colapsada', colapsada);
    if(!colapsada) mesa.classList.remove('aviso');
    $('#mesa-flecha').textContent = colapsada ? '▸' : '▾';
    try{ localStorage.setItem('mesa-colapsada', colapsada ? '1' : ''); }catch(e){}
    encuadrar();
  };
  let colapsada = false;
  try{ colapsada = localStorage.getItem('mesa-colapsada') === '1'; }catch(e){}
  aplicarColapso(colapsada);
  cabecera.onclick = e => {
    if(recienMovida){ recienMovida = false; return; }  // soltar después de arrastrar no achica la cajita
    if(!e.target.closest('.fb-inicio, .dados3d-boton, .dados3d-config, .mesa-borrar')) aplicarColapso(!mesa.classList.contains('colapsada'));
  };
  // Solo se ve con la cajita achicada (ver CSS): un clic ahí también la agranda.
  $('#mesa-resumen').onclick = () => aplicarColapso(false);

  // Sin sesión, sin partida elegida o sin haberse unido: al inicio del sitio.
  const entrada = await fbEntrarAPartida();
  if(entrada === 'redirigiendo') return;
  if(entrada !== 'ok'){
    mesaEstado('sin internet');
    $('#mesa-cuerpo').innerHTML = '<div class="mesa-vacia">No se pudo cargar Firebase. Las tiradas siguen funcionando, pero no se comparten.</div>';
    return;
  }
  alEntrar();
}
