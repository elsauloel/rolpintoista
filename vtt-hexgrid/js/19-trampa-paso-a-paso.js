// js/19-trampa-paso-a-paso.js — caer en una trampa, paso a paso (2026-10-04, pedido del dueño: «con su momento para cada tirada y su anuncio
// de cada resultado»; «que lo tire la víctima»). Va después del arranque: solo define funciones.
/* Al dispararse una trampa, la pantalla de quien movió crea un momento por afectado (js/08, trampaAplicarEfectos → trampaMomentoNuevo):
   tipo 'trampa', con lo que hace la trampa en `datos` y en qué paso va (`datos.fase`). Lo resuelve la pantalla de quien maneja a la víctima
   (su dueño, el GM con 🎮 el control, el GM para un creep), en el cuadro con la estética del duelo (AvisoCombate.mostrar, con clave):
     1 «Para esquivarla» (si tiene salvación): «🎲 Tirar Evasión»; los dados ruedan y recién quietos se anuncia el resultado;
     2 «Daño»: «🎲 Tirar el daño»; los dados de la trampa ruedan y se anuncia cuánto pega; después «💔 Aplicar el daño» (2026-10-17, dueño:
       «que el aplicar daño involucre por lo menos un clic por parte del jugador para que se entere») lo descuenta solo y dice cuánto entró
       (Defensa, escudo, Invulnerable) y cómo quedó la vida;
     3 «Lo que le deja»: el estado se aplica solo (sin tirada) y dice cómo soltarse;
     4 el cartel grande del resultado y «Entendido».
   Cada paso queda escrito en el momento (`datos.pasos`, `datos.lineas`): el resto de la mesa lo sigue en la Crónica, renglón por renglón. Si
   quien tiene que tirar no está, el GM lo hace desde la Crónica («🎲 Tirar por él»); cerrar el cuadro antes de terminar lo deja en la Crónica
   con «🪤 Seguir». Un paso se toma con una transacción (`datos.tirando`), así dos pantallas no tiran el mismo. En una trampa de área cada uno
   tira lo suyo, también el daño. */
const trampasDatos = new Map();     // id → el último momento de una trampa que resuelve esta pantalla
const trampasTomadas = new Map();   // id → el paso que esta pantalla resuelve aunque no le toque (el GM tirando por alguien)
const trampasCerradas = new Map();  // id → el paso en que se cerró con ✕ o «Entendido» (ese paso no se vuelve a abrir solo; el siguiente, si le toca, sí)
const trampaCola = [];              // las que esperan su turno para mostrarse
let trampaEnPantalla = null;        // la que se ve ahora
let trampaTirandoAca = null;        // la que está tirando esta pantalla (dados rodando)
const TRAMPA_PENDIENTE_MS = 30 * 60 * 1000;   // en la Crónica, una sin terminar se queda (hasta que alguien la resuelva)

const trampaSpec = dt => { try{ return dt.spec ? JSON.parse(dt.spec) : null; }catch(e){ return null; } };
const trampaEtq = s => s.etq || ZONA_STAT_LABEL[s.stat] || s.stat;
const trampaEsperarDados = () => new Promise(r => { if(document.hidden || typeof Duelo === 'undefined' || !Duelo.esperarDados) r(); else Duelo.esperarDados(r); });

// Esquivarla entera es la excepción; lo común es resistir lo que deja (dueño, 2026-10-04). `logra`: el texto propio de la trampa.
// Qué se resiste (dueño, 2026-10-04, norma general: «antes de tirar, el usuario tiene que ver claramente qué está tirando para resistir»).
function trampaQueSeResiste(dt){
  const sp = trampaSpec(dt), cosas = [];
  if(sp && sp.nombre) cosas.push(sp.nombre);
  if(dt.pierdeSp) cosas.push('perder SP');
  if(dt.portal) cosas.push('el portal');
  return cosas.join(' y ') || 'lo que deja';
}
const trampaTituloSalva = (s, dt) => s.que === 'efecto' ? `Para resistir: ${dt ? trampaQueSeResiste(dt) : 'el efecto'}` : s.que === 'mitad' ? 'Para recibir la mitad del daño' : 'Para esquivarla';
// El orden (dueño, 2026-10-04): si la tirada resiste solo el efecto, primero se anuncia el daño (que entra seguro) y después se tira para
// resistir lo que deja. Si la tirada esquiva la trampa o la mitad del daño, va antes.
const trampaDanoPrimero = dt => !!(dt.requiereDano || (dt.salva && dt.salva.que === 'efecto' && (dt.dano || dt.danoFijo)));
// (Reflejos de mangosta ya no va acá: se juega ANTES de que la trampa se dispare, js/23 — 2026-10-06, P164.)
// 🎲 (2026-11-29) La salvación «contra el Ef.Esp de quien la puso» es una tirada: primero la tira quien la puso (paso «dif»), después la víctima.
const trampaTiraDif = dt => !!(dt.salva && dt.salva.tira && !dt.difHecha);
const trampaFaseInicial = dt => trampaDanoPrimero(dt) ? trampaFaseSiguiente(dt, 'empuje') : dt.salva ? (trampaTiraDif(dt) ? 'dif' : 'salva') : trampaFaseSiguiente(dt, 'salva');
function trampaLogra(dt){
  const s = dt.salva;
  if(s.logra) return s.logra;
  return s.que === 'mitad' ? 'recibe la mitad del daño' : s.que === 'efecto' ? (dt.dano ? 'resiste lo que le deja (el daño entra igual)' : 'lo resiste') : 'la esquiva';
}
// El paso que sigue después de `fase`, según lo que tiene la trampa y lo que ya esquivó.
// Cada efecto tiene su momento en el Anuncio (dueño, 2026-10-04): lo que le deja, lo que va a mano, el muro y la nube son pasos propios,
// con «▶ Seguir» (sin tirada).
function trampaFaseSiguiente(dt, fase){
  // El Dardo (requiereDano, 2026-10-04): primero el daño; si no pasa la Defensa, lo que deja no entra (ni se tira para resistirlo).
  const orden = trampaDanoPrimero(dt) ? ['empuje', 'dano', 'dif', 'salva', 'sp', 'portal', 'estado', 'mano', 'muro', 'zona', 'fin'] : ['empuje', 'dif', 'salva', 'dano', 'sp', 'portal', 'estado', 'mano', 'muro', 'zona', 'fin'];
  const agarro = dt.evita !== 'todo' && dt.evita !== 'efecto';
  for(const f of orden.slice(orden.indexOf(fase) + 1)){
    if(f === 'dif' && trampaTiraDif(dt) && agarro) return f;
    if(f === 'salva' && dt.salva && agarro) return f;
    if(f === 'dano' && (dt.dano || dt.danoFijo) && dt.evita !== 'todo') return f;
    if(f === 'sp' && dt.pierdeSp && agarro) return f;
    if(f === 'portal' && dt.portal && agarro) return num(dt.inamovible) > 0 && !dt.firmePortal ? 'firme-portal' : f;   // Inamovible (pies): primero su chance
    if(f === 'estado' && dt.spec && agarro) return f;
    if(f === 'mano' && dt.aMano && agarro) return f;
    if(f === 'muro' && dt.muro) return f;
    if(f === 'zona' && dt.zona) return f;
    if(f === 'fin') return f;
  }
  return 'fin';
}
const TRAMPA_INFO = ['estado', 'mano', 'muro', 'zona'];   // los pasos sin tirada
function trampaTextoInfo(dt){
  if(dt.fase === 'mano') return {titulo: 'Lo que va a mano', texto: dt.aMano};
  if(dt.fase === 'muro') return {titulo: 'El muro', texto: `Se levanta ${num(dt.muroLargo) === 1 ? 'un pilar' : `un muro de ${num(dt.muroLargo) || 3} casillas`} justo delante, por ${dt.muro} turnos: hay que rodearlo.`};
  // 🔥 (P295, 2026-11-25) La Mina napalm: el piso pega al entrar, por cada paso adentro y al empezar el turno adentro (`zonaComo`: 'p' por paso, 't' al empezar el turno).
  if(dt.fase === 'zona' && dt.zonaComo) return {titulo: 'Queda en el piso', texto: `El efecto dura ${dt.zona} turnos: lo sufre quien entra${/p/.test(dt.zonaComo) ? `, por cada paso que da adentro${/t/.test(dt.zonaComo) ? ' y, una vez por ronda, al empezar el turno de quien la puso' : ''}` : /t/.test(dt.zonaComo) ? ' y, una vez por ronda, quien siga adentro al empezar el turno de quien la puso (moverse adentro no lo repite)' : ''}.`};   // 💤 (P295) solo 't': el Gas adormecedor y el somnífero
  if(dt.fase === 'zona') return {titulo: 'Queda en el piso', texto: `El efecto dura ${dt.zona} turnos: en cada Mantenimiento, a quien siga encima se le renueva (con su tirada para resistirlo), y quien entre también lo sufre.`};
  return null;
}
// Lo que falta: {titulo, texto, boton, espera} (espera = el renglón de la Crónica mientras tanto).
function trampaPasoQueFalta(dt){
  // La chance de Inamovible (pies, 2026-10-04): que el muro o el portal no lo muevan.
  if(dt.fase === 'firme-empuje' || dt.fase === 'firme-portal'){
    const pct = dt.inamovible, siempre = num(pct) >= 100;
    const que = dt.fase === 'firme-portal' ? 'el portal no se lo lleva' : 'no sale despedido';
    const d = Combatiente.chanceDado(pct), necesita = d ? d.caras - d.exitos + 1 : 0;
    const etqI = typeof chanceEtq === 'function' ? chanceEtq(tokens.get(dt.tokenId), 'inamovible', 'Inamovible', pct) : `Inamovible ${Combatiente.chanceTexto(pct)}`;   // «Inamovible (Botas de ancla, 33 %)»
    return {titulo: 'Inamovible',
      texto: siempre ? `${etqI}: ${que}.` : `${etqI} · 1d${d ? d.caras : 6}: ${Combatiente.chanceSale(pct)}. Si sale, ${que}.`,
      boton: siempre ? '▶ Seguir' : `🎲 Tirar Inamovible (1d${d ? d.caras : 6})`, espera: `${dt.quien} tira Inamovible…`};
  }
  if(dt.fase === 'empuje') return {titulo: 'Sale despedido', texto: 'El muro sale justo donde está parado: tira 1d6 para ver a qué casilla vecina sale despedido (las 6 vecinas en ronda, la 1 hacia el frente del muro; si le toca una ocupada, la siguiente libre). Después, 1d6 de daño directo.',
    boton: '🎲 Tirar adónde sale (1d6)', espera: `${dt.quien} tira adónde sale despedido…`};
  if(dt.fase === 'dif' && dt.salva && dt.salva.tira){
    const tr = dt.salva.tira, dueno = trampaNombreDueno(dt);
    const resto = `es lo que ${dt.quien} tiene que alcanzar con su ${trampaEtq(dt.salva)} (si sale menos de ${tr.min}, vale ${tr.min}).`;
    const propio = !!fbUsuario && dt.duenoTrampa === fbUsuario.uid;   // (el GM tirando por un jugador que no está: «Tirar el Ef.Esp de …»)
    return {titulo: 'La fuerza de la trampa', texto: `Quien la puso tira su Ef.Esp: ${resto}`, textoMio: `Tirá tu Ef.Esp: ${resto}`,
      boton: propio || !dt.duenoTrampa || dueno === 'el GM' ? '🎲 Tirar tu Ef.Esp' : `🎲 Tirar el Ef.Esp de ${dueno}`, espera: `${dueno === 'el GM' ? 'El GM' : dueno} tira su Ef.Esp…`};
  }
  if(dt.fase === 'salva' && dt.salva){
    const s = dt.salva, etq = trampaEtq(s);
    const efecto = s.que === 'efecto', que = trampaQueSeResiste(dt), sp = trampaSpec(dt);
    const queLargo = efecto && sp && sp.nombre ? que.replace(sp.nombre, EstadosAplicar.texto(sp)) : que;   // «Parálisis (2 turnos)»
    return {titulo: trampaTituloSalva(s, dt),
      texto: efecto ? `Tira ${etq} para resistir ${queLargo}. Contra ${s.dif}: con ${s.dif} o más, ${trampaLogra(dt)}.` : `${etq} contra ${s.dif}: con ${s.dif} o más, ${trampaLogra(dt)}.`,
      boton: efecto ? `🎲 Tirar ${etq} para resistir ${que}` : `🎲 Tirar ${etq}`, espera: `${dt.quien} tira ${etq}${efecto ? ` para resistir ${que}` : ''}…`};
  }
  if(dt.fase === 'dano' && dt.danoFijo) return {titulo: 'Le llega la descarga', texto: `${dt.danoFijo} de daño${dt.elemento ? ' ' + Combatiente.ELEMENTOS[dt.elemento].icono : ''}, directo a la vida (la mitad del salto anterior; lo frenan ${dt.elemento ? Combatiente.ELEMENTOS[dt.elemento].etq + (Combatiente.frenaArmaduraMagica(dt.elemento) ? ' y la Defensa especial' : '') : 'la Defensa especial'}).`,
    boton: '▶ Recibir la descarga', espera: `a ${dt.quien} le llega la descarga…`};
  if(dt.fase === 'dano-aplicar'){
    const freno = dt.ignoraDef ? 'directo a la vida' : 'menos su Defensa';
    const el = dt.elemento ? ` (lo ${Combatiente.frenaArmaduraMagica(dt.elemento) ? `frenan ${Combatiente.ELEMENTOS[dt.elemento].etq} y la Defensa especial` : `frena ${Combatiente.ELEMENTOS[dt.elemento].etq}`})` : '';
    return {titulo: 'Aplicar el daño', texto: `${fmt(num(dt.danoMonto))} de daño, ${freno}${el}. ⚙ Al tocar el botón se descuenta solo de la vida de ${dt.quien}.`,
      boton: `💔 Aplicar el daño (${fmt(num(dt.danoMonto))})`, espera: `${dt.quien} aplica el daño…`};
  }
  if(dt.fase === 'dano') return {titulo: 'Daño', texto: `La trampa pega ${dt.dano}${dt.elemento ? ' ' + Combatiente.ELEMENTOS[dt.elemento].icono : ''}${dt.evita === 'mitad' ? ' (la mitad)' : ''}${dt.ignoraDef ? ', directo a la vida' : ', menos la Defensa'}${dt.elemento ? ` (lo ${Combatiente.frenaArmaduraMagica(dt.elemento) ? `frenan ${Combatiente.ELEMENTOS[dt.elemento].etq} y la Defensa especial` : `frena ${Combatiente.ELEMENTOS[dt.elemento].etq}`})` : ''}. Los dados los tira quien puso la trampa (${trampaNombreDueno(dt)}).`,
    boton: `🎲 Tirar el daño (${dt.dano})`, espera: `${trampaNombreDueno(dt)} tira el daño de la trampa…`};
  if(dt.fase === 'portal'){
    if(dt.portal && dt.portal.destino) return {titulo: 'El portal', texto: 'El portal se lo lleva a la casilla que marcó quien lo puso.', boton: '🌀 Atravesar el portal', espera: `${dt.quien} viaja por el portal…`};
    const elige = trampaEligePortal(dt), dueno = nombreMiembro(dt.duenoTrampa) || 'quien la puso';
    return {titulo: 'El portal', texto: elige ? `El portal se lo lleva: elegí en el mapa adónde lo mandás (hasta ${dt.portal.rango} casillas, una casilla libre).` : `El portal se lo lleva: ${dueno} elige adónde lo manda…`,
      boton: elige ? '🌀 Elegir adónde lo mandás' : null, espera: `${dueno} elige adónde manda a ${dt.quien}…`};
  }
  if(dt.fase === 'portal-mover') return {titulo: 'El portal', texto: 'Lo manda al lugar elegido…', boton: null, espera: `${dt.quien} viaja por el portal…`};
  if(dt.fase === 'sp') return {titulo: 'Le chupa el SP', texto: `La runa le arranca ${dt.pierdeSp} de SP (lo tira quien puso la trampa).`, boton: `🎲 Tirar cuánto SP pierde (${dt.pierdeSp})`, espera: `${trampaNombreDueno(dt)} tira cuánto SP le chupa…`};
  if(dt.fase === 'estado'){ const sp = trampaSpec(dt); return {titulo: 'Lo que le deja', texto: sp ? EstadosAplicar.texto(sp) : '', boton: '▶ Seguir', espera: `${dt.quien}: lo que le deja…`}; }
  const info = trampaTextoInfo(dt);
  if(info) return {...info, boton: '▶ Seguir', espera: `${dt.quien}: ${info.titulo.toLowerCase()}…`};
  return null;
}
function trampaLineas(dt){
  const l = (dt.pasos || []).map(p => `${p.titulo}: ${p.texto}`);
  const f = trampaPasoQueFalta(dt);
  if(f) l.push(`⏳ ${f.espera}`);
  return l;
}
// El final: el muro (si es el que la pisó), el cartel grande y el resumen.
function trampaFinal(dt){
  const pasos = [...(dt.pasos || [])];
  const e = dt.evita;
  const veredicto = e === 'todo' ? {tono: 'bueno', grande: '¡LA ESQUIVÓ!'} : (e === 'efecto' || e === 'mitad') ? {tono: 'neutro', grande: e === 'mitad' ? 'LA MITAD' : '¡LO RESISTIÓ!'}
    : {tono: 'malo', grande: dt.pisador ? '¡CAYÓ EN LA TRAMPA!' : '¡LO ALCANZÓ!'};
  const resultado = pasos.map(p => p.texto).join(' · ') || 'no le hizo nada';
  return {resultado, datos: {...dt, pasos, fase: 'fin', tirando: false, veredicto, lineas: pasos.map(p => `${p.titulo}: ${p.texto}`)}};
}

// Al dispararse (js/08): el momento de un afectado.
async function trampaMomentoNuevo(p){
  const x = p.x, s = p.salva;
  const dt = {
    tokenId: p.tokenId || '', creep: x.tipo === 'creep', fichaId: String(x.fichaId || ''), quien: p.quien, nombreT: p.nombreT, pisador: !!p.pisador,
    salva: s ? {stat: String(s.stat), etq: String(s.etq || ''), dif: num(s.dif), que: String(s.que || 'todo'), ...(s.logra ? {logra: String(s.logra)} : {}),
      ...(s.tira && Number.isFinite(Number(s.tira.v)) ? {tira: {v: num(s.tira.v), min: Math.max(1, num(s.tira.min)), ...(num(s.tira.mas) ? {mas: num(s.tira.mas)} : {})}} : {})} : null,
    dano: p.dano || '', ignoraDef: !!p.ignoraDef, elemento: p.elemento || '', altura: p.altura || 'piso', pierdeSp: p.pierdeSp || '',
    cadena: p.cadena && p.pisador ? {rango: num(p.cadena.rango) || 3, golpeados: [p.tokenId || '']} : null,
    celdas: Array.isArray(p.celdas) ? p.celdas.slice(0, 120) : [],
    portal: p.portal ? {rango: num(p.portal.rango) || 5, ...(p.portal.destino ? {destino: String(p.portal.destino)} : {})} : null, duenoTrampa: p.duenoTrampa || '', requiereDano: !!p.requiereDano, ...(num(p.perfora) > 0 ? {perfora: num(p.perfora)} : {}), ...(p.adelante ? {adelante: p.adelante} : {}), spec: p.specJson || '', muro: num(p.muro), muroLargo: num(p.muroLargo), zona: num(p.zona), aMano: p.aMano || '',
    fase: '', tirando: false, evita: '', pasos: [], ...(p.zonaComo ? {zonaComo: String(p.zonaComo).slice(0, 4)} : {}),
    ...(p.explota ? {explota: p.explota} : {}),   // 💥 (2026-10-17)
  };
  // Los pies de la víctima (2026-10-04, js/21): Inamovible (para el portal). Reflejos de mangosta ya se jugó antes del disparo (js/23).
  const vic = tokens.get(p.tokenId);
  if(vic){ const im = chanceDe(vic, 'inamovible'); if(im) dt.inamovible = im; }
  dt.fase = trampaFaseInicial(dt);
  const titulo = p.pisador ? `${p.quien} pisó «${p.nombreT}»` : `${p.quien} quedó en el área de «${p.nombreT}»`;
  if(dt.fase === 'fin'){   // nada que tirar ni mostrar: solo se anuncia
    const f = trampaFinal(dt);
    return momentoAbrir({tipo: 'trampa', icono: '🪤', titulo, estado: 'listo', resultado: f.resultado, datos: f.datos});
  }
  dt.lineas = trampaLineas(dt);
  return momentoAbrir({tipo: 'trampa', icono: '🪤', titulo, estado: 'paso', datos: dt});
}

// Un token parado donde se levanta un muro (js/08, trampaLevantarMuro): sale despedido (paso «empuje») y recibe 1d6 directo.
async function trampaMomentoEmpuje(e, nombreT, prohibidas){
  const x = e.x, quien = x.oculto ? 'Alguien' : nombreDe(x);
  const dt = {tokenId: e.tokenId, creep: x.tipo === 'creep', fichaId: String(x.fichaId || ''), quien, nombreT, pisador: false, salva: null,
    dano: '1d6', ignoraDef: true, spec: '', muro: 0, aMano: '', fase: 'empuje', tirando: false, evita: '', pasos: [],
    empuje: {col: e.col, fila: e.fila, frente: e.frente, prohibidas}};
  const im = chanceDe(x, 'inamovible');   // Inamovible (pies, js/21): primero su chance de que el muro no lo despida
  if(im){ dt.inamovible = im; dt.fase = 'firme-empuje'; }
  dt.lineas = trampaLineas(dt);
  return momentoAbrir({tipo: 'trampa', icono: '🧱', titulo: `${quien}: el muro sale debajo de sus pies`, estado: 'paso', datos: dt});
}

// El destino del portal lo elige quien puso la trampa (o el GM, si quien la puso no está).
const trampaEligePortal = dt => !(dt.portal && dt.portal.destino) && !!fbUsuario && (dt.duenoTrampa === fbUsuario.uid || (soyGM && !miembros.has(dt.duenoTrampa)));
/* 🎲 Quién tira qué (2026-11-10, dueño: «larry activa la trampa, y al usuario que lo controla le debe aparecer la notificación "pisaste la trampa X,
   tirá tal cosa para resistir tal efecto". Las tiradas no deben estar automatizadas. Lo mismo para el daño de las trampas explosivas: al activarse,
   el controlador de la trampa debe tirar los dados del daño»):
   - lo de la víctima (resistir, esquivar, Inamovible, adónde sale despedido, aplicar el daño, lo que le deja) → quien la maneja (su dueño, quien
     tiene 🎮 el control, el GM para un creep);
   - lo de la trampa (los dados del daño, cuánto SP chupa) → quien la puso (`duenoTrampa`: el jugador, o el GM con las de los creeps). Si quien la
     puso ya no está en la partida, el GM.
   - 🧯 Si la pantalla que tiene que tirar no aparece (no avisó que lo vio, `datos.visto`) en TRAMPA_RESPALDO_MS, al GM le sale el cartel para tirar
     por él (lo toma la misma transacción, así no se tira dos veces). Si lo vio y está tardando, no lo apura: queda «🎲 Tirar por él» en la Crónica. */
const TRAMPA_RESPALDO_MS = 6000, TRAMPA_RESPALDO_VIEJO_MS = 10 * 60 * 1000;
const trampaFaseDeLaTrampa = dt => (dt.fase === 'dano' && !dt.danoFijo) || dt.fase === 'sp' || dt.fase === 'dif';
function trampaTiraLaTrampa(dt){
  if(!fbUsuario) return false;
  const d = String(dt.duenoTrampa || '');
  if(d && d === fbUsuario.uid) return true;
  return !!soyGM && (!d || !miembros.has(d));
}
function trampaNombreDueno(dt){
  const m = dt.duenoTrampa ? miembros.get(dt.duenoTrampa) : null;
  return !m || m.gm ? 'el GM' : m.nombre;
}
function trampaMeTocaVictima(dt){
  if(dt.tokenId && !tokens.has(dt.tokenId)) return false;   // la víctima no está en el mapa que mira esta pantalla: no la puede resolver
  if(dt.creep) return soyGM;
  const base = String(dt.fichaId || '').split(SEP_INVOCACION)[0];
  return base ? bnManejo(base) : soyGM;   // un token sin ficha: el GM
}
// ¿Esta pantalla resuelve el paso que sigue?
function trampaMeToca(id, dt){
  if(trampasTomadas.get(id) === dt.fase) return true;
  if(dt.fase === 'portal' && trampaEligePortal(dt)) return true;
  if(trampaFaseDeLaTrampa(dt)) return trampaTiraLaTrampa(dt) && (!dt.tokenId || tokens.has(dt.tokenId));   // (si mira otro mapa, le llega por el respaldo)
  return trampaMeTocaVictima(dt);
}
// Si el paso que sigue ya no es de esta pantalla y hay otra trampa esperando, esta se va a la Crónica y pasa la otra (→ true).
function trampaCederPantalla(id){
  const d = trampasDatos.get(id), dt = (d && d.datos) || {};
  if(trampaEnPantalla !== id || !d || d.estado === 'listo' || trampaMeToca(id, dt) || trampaTirandoAca === id) return false;
  if(!trampaCola.some(o => o !== id && trampasDatos.has(o) && !trampaCerrada(o, (trampasDatos.get(o) || {}).datos))) return false;
  trampaEnPantalla = null; AvisoCombate.cerrar();
  momentosFeed.set(id, {d, hasta: Date.now() + TRAMPA_PENDIENTE_MS, orden: ++momentosOrden}); renderMomentosFeed();
  trampaMostrarSiguiente();
  return true;
}
// La pantalla de quien maneja a la víctima sigue la trampa entera (también mientras quien la puso tira el daño: «⏳ El GM tira el daño…»).
const trampaLaSigo = (id, dt) => trampaMeToca(id, dt) || trampaMeTocaVictima(dt);
const trampaCerrada = (id, dt) => trampasCerradas.has(id) && trampasCerradas.get(id) === (dt || {}).fase;
// Los pasos que se tiran: tienen «✋ Resolver a mano» (la mesa escribe lo que salió).
const TRAMPA_TIRADAS = ['dif', 'salva', 'dano', 'sp', 'empuje', 'firme-empuje', 'firme-portal'];
const trampaTieneTirada = dt => TRAMPA_TIRADAS.includes(dt.fase) && !(dt.fase === 'dano' && dt.danoFijo)
  && !((dt.fase === 'firme-empuje' || dt.fase === 'firme-portal') && num(dt.inamovible) >= 100);

/* La Descarga que salta (2026-10-04, dueño): cuando a una víctima se le terminó de resolver, la descarga salta al enemigo más cercano (del
   mismo bando que la víctima) a `rango` casillas o menos (4 desde el 2026-10-13), con la mitad del daño QUE LE ENTRÓ (para abajo, dueño 2026-10-07 y 2026-10-13: con 1 ya no salta), una sola vez por enemigo. Cada salto es un
   momento propio: todas las pantallas ven el rayo en el mapa y, después, a quien lo recibe le aparece el Anuncio para resistir la Parálisis. */
async function trampaSaltar(dt){
  const c = dt.cadena, n = Math.floor(num(dt.danoEntro !== undefined ? dt.danoEntro : dt.danoTirado) / 2), de = tokens.get(dt.tokenId);
  if(!c || n < 1 || !de) return;
  const golpeados = new Set(c.golpeados || []), lado = x => x.tipo === 'creep' ? 'creep' : 'pj';
  const cand = [...tokens.entries()].filter(([id, x]) => !golpeados.has(id) && x.fichaId && !x.oculto && lado(x) === lado(de) && distanciaHex(x, de) <= (num(c.rango) || 4))
    .sort((a, b) => distanciaHex(a[1], de) - distanciaHex(b[1], de));
  if(!cand.length) return;
  const [hid, h] = cand[0], quien = nombreDe(h);
  const nd = {tokenId: hid, creep: h.tipo === 'creep', fichaId: String(h.fichaId || ''), quien, nombreT: dt.nombreT, pisador: false, salva: dt.salva ? (({tira, ...r}) => r)(dt.salva) : null,
    dano: '', danoFijo: n, ignoraDef: true, elemento: dt.elemento || '', pierdeSp: '', spec: dt.spec || '', muro: 0, muroLargo: 0, zona: 0, aMano: '',
    fase: '', tirando: false, evita: '', pasos: [], cadena: {rango: num(c.rango) || 4, golpeados: [...golpeados, hid]}, salto: {desde: dt.tokenId, hacia: hid}};
  nd.fase = trampaFaseInicial(nd);
  nd.lineas = trampaLineas(nd);
  await momentoAbrir({tipo: 'trampa', icono: '⚡', titulo: `La descarga salta a ${quien}`, estado: 'paso', datos: nd});
}
const efectosRayo = [], RAYO_FX_MS = 2900, saltosVistos = new Set(), trampaRetenidas = new Set();
// Los saltos que llegaron con otro Anuncio a la vista: su rayo se muestra recién cuando les toca (2026-10-04, probado con el dueño: si no, el
// rayo se dibujaba detrás de la ventana abierta y no se veía).
const rayoPendientes = new Set();
function trampaRetenerConRayo(id){
  const d = trampasDatos.get(id), s = d && d.datos && d.datos.salto;
  if(s) rayoSaltoEfecto(s.desde, s.hacia);
  trampaRetenidas.add(id);
  setTimeout(() => { trampaRetenidas.delete(id); trampaMomento(id, trampasDatos.get(id) || d); }, 2500);   // 2,5 s para ver el rayo (dueño, 2026-10-04)
}
function rayoSaltoEfecto(desdeId, haciaId){
  const a = tokens.get(desdeId), b = tokens.get(haciaId);
  if(!a || !b) return;
  efectosRayo.push({a: hexCentro(a.col, a.fila), b: hexCentro(b.col, b.fila), desde: Date.now()});
  pedirDibujo();
}
function dibujarEfectosRayo(){
  const ahora = Date.now();
  let activo = false;
  for(let i = efectosRayo.length - 1; i >= 0; i--){
    const fx = efectosRayo[i], edad = ahora - fx.desde;
    if(edad > RAYO_FX_MS){ efectosRayo.splice(i, 1); continue; }
    const k = Math.min(1, edad / 350), apagar = Math.min(1, (RAYO_FX_MS - edad) / 500);
    const bx = fx.a.x + (fx.b.x - fx.a.x) * k, by = fx.a.y + (fx.b.y - fx.a.y) * k;   // el rayo llega en un tercio de segundo
    const dx = bx - fx.a.x, dy = by - fx.a.y, largo = Math.hypot(dx, dy) || 1, nx = -dy / largo, ny = dx / largo;
    ctx.save();
    [[9, `rgba(255,230,90,${0.35 * apagar})`], [3.5, `rgba(255,250,210,${apagar})`]].forEach(([ancho, color]) => {
      ctx.beginPath(); ctx.moveTo(fx.a.x, fx.a.y);
      const tramos = 9;
      for(let s = 1; s < tramos; s++){ const f = s / tramos, desvio = (Math.random() - 0.5) * HEX * 0.6; ctx.lineTo(fx.a.x + dx * f + nx * desvio, fx.a.y + dy * f + ny * desvio); }
      ctx.lineTo(bx, by); ctx.strokeStyle = color; ctx.lineWidth = ancho / vista.zoom; ctx.lineJoin = 'round'; ctx.stroke();
    });
    if(k >= 1){   // el que recibe: un anillo que late
      const fase = ((edad - 350) / 600) % 1;
      ctx.beginPath(); ctx.arc(fx.b.x, fx.b.y, HEX * (0.6 + 0.9 * fase), 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(255,230,90,${(1 - fase) * apagar})`; ctx.lineWidth = 4 / vista.zoom; ctx.stroke();
    }
    ctx.restore();
    activo = true;
  }
  return activo;
}

/* 💥 Una trampa que explota (2026-10-17, dueño: «al pisar la trampa se congele el mapa, durante un segundo y medio haya una animación de
   explosión y ahí aparezca el anuncio»): la primera vez que una pantalla ve el disparo (una clave por disparo, aunque agarre a varios), dibuja la
   explosión sobre sus casillas y deja el mapa quieto EXPLOSION_MS (un velo transparente que no deja tocar nada); el Anuncio de quien la resuelve
   espera a que termine (trampaRetenidas, como el rayo de la Descarga). */
const EXPLOSION_MS = 1500, efectosExplosion = [], explosionesVistas = new Map();   // clave → cuándo empezó
function explosionEmpezar(ex){
  if(!ex || !ex.clave) return 0;
  if(!explosionesVistas.has(ex.clave)){
    explosionesVistas.set(ex.clave, Date.now());
    const cs = [];
    for(let i = 0; i + 1 < (ex.celdas || []).length; i += 2) cs.push(hexCentro(num(ex.celdas[i]), num(ex.celdas[i + 1])));
    if(cs.length){
      const cx = cs.reduce((a, p) => a + p.x, 0) / cs.length, cy = cs.reduce((a, p) => a + p.y, 0) / cs.length;
      const r = Math.max(HEX, ...cs.map(p => Math.hypot(p.x - cx, p.y - cy) + HEX));
      efectosExplosion.push({cs, cx, cy, r, desde: Date.now(), luz: ex.tono === 'luz', rayo: ex.tono === 'rayo', chispas: Array.from({length: 26}, () => ({ang: Math.random() * 2 * Math.PI, vel: 0.5 + Math.random() * 0.8}))});
      pedirDibujo();
    }
    explosionCongelar(EXPLOSION_MS);
  }
  return Math.max(0, explosionesVistas.get(ex.clave) + EXPLOSION_MS - Date.now());
}
function explosionCongelar(ms){
  let v = document.getElementById('explosion-congela');
  if(!v){ v = document.createElement('div'); v.id = 'explosion-congela'; v.style.cssText = 'position:fixed;inset:0;z-index:99990;cursor:wait;background:transparent'; document.body.appendChild(v); }
  clearTimeout(v._t);
  v.hidden = false;
  if(typeof soltar === 'function') try{ soltar(); }catch(e){}   // si estaba arrastrando un token, lo suelta
  v._t = setTimeout(() => { v.hidden = true; }, ms);
}
function dibujarEfectosExplosion(){
  const ahora = Date.now();
  let activo = false;
  for(let i = efectosExplosion.length - 1; i >= 0; i--){
    const fx = efectosExplosion[i], edad = ahora - fx.desde;
    if(edad > EXPLOSION_MS){ efectosExplosion.splice(i, 1); continue; }
    const t = edad / EXPLOSION_MS, apagar = t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.4);
    ctx.save();
    // Las casillas: un fogonazo blanco-amarillo que pasa a naranja y se apaga.
    // ☀ El destello (fx.luz, 2026-10-26): blanco que pasa a dorado claro y se apaga, sin el naranja del fuego.
    // ⚡ El rayo (fx.rayo, 2026-12-15, Llamar al rayo): blanco azulado que pasa a celeste y se apaga; y los rayos que bajan (js/118 lluviaRayo).
    const col = fx.rayo ? (t < 0.18 ? `rgba(240,248,255,${0.95 * apagar})` : `rgba(120,170,255,${(0.7 - 0.4 * t) * apagar})`) : fx.luz ? (t < 0.2 ? `rgba(255,255,245,${0.95 * apagar})` : `rgba(255,238,160,${(0.75 - 0.4 * t) * apagar})`)
      : t < 0.15 ? `rgba(255,248,210,${0.85 * apagar})` : t < 0.45 ? `rgba(255,170,40,${0.7 * apagar})` : `rgba(200,60,20,${0.55 * apagar})`;
    fx.cs.forEach(p => { ctx.beginPath(); trazarHex(p.x, p.y); ctx.fillStyle = col; ctx.fill(); });
    // La onda: dos anillos que se agrandan desde el centro.
    [[0, 9], [0.18, 5]].forEach(([retraso, ancho]) => {
      const u = Math.max(0, Math.min(1, (t - retraso) / 0.55));
      if(u <= 0 || u >= 1) return;
      ctx.beginPath(); ctx.arc(fx.cx, fx.cy, fx.r * (0.2 + 1.1 * u), 0, 2 * Math.PI);
      ctx.strokeStyle = fx.rayo ? `rgba(${Math.round(200 - 80 * u)},220,255,${(1 - u) * apagar})` : fx.luz ? `rgba(255,250,${Math.round(220 - 60 * u)},${(1 - u) * apagar})` : `rgba(255,${Math.round(220 - 120 * u)},60,${(1 - u) * apagar})`; ctx.lineWidth = ancho / vista.zoom; ctx.stroke();
    });
    // Las chispas: salen disparadas y se apagan.
    fx.chispas.forEach(c => {
      const d = fx.r * c.vel * Math.min(1, t * 1.6), x = fx.cx + Math.cos(c.ang) * d, y = fx.cy + Math.sin(c.ang) * d;
      ctx.beginPath(); ctx.arc(x, y, (3 + 3 * (1 - t)) / vista.zoom, 0, 2 * Math.PI); ctx.fillStyle = fx.rayo ? `rgba(200,225,255,${apagar})` : fx.luz ? `rgba(255,252,${Math.round(230 - 80 * t)},${apagar})` : `rgba(255,${Math.round(200 - 100 * t)},70,${apagar})`; ctx.fill();
    });
    if(fx.rayo && t < 0.55 && typeof lluviaRayo === 'function'){   // los rayos: uno al centro y otros en las casillas de afuera, titilando
      const a = (1 - t / 0.55) * (0.6 + 0.4 * Math.sin(edad / 35));
      lluviaRayo(fx.cx, fx.cy, HEX * 8, 4242, a, vista.zoom);
      fx.cs.forEach((p, k) => { if(k % 2 === 0 && Math.hypot(p.x - fx.cx, p.y - fx.cy) > 1) lluviaRayo(p.x, p.y, HEX * 7, 900 + k * 53 + Math.floor(edad / 120), a * 0.7, vista.zoom); });
    }
    ctx.restore();
    activo = true;
  }
  return activo;
}

// Lo llama momentoRecibido (js/16) con cada cambio de un momento de trampa.
const trampaUltimo = new Map(), trampaRespaldoTimers = new Map(), trampaVistoAvisado = new Set();
const cepoVistos = new Set();   // 🪤 los momentos cuyo cepo ya se animó (js/157)
function trampaMomento(id, d){
  const dt = d.datos || {};
  trampaUltimo.set(id, d);
  if(d.estado !== 'listo' && dt.fase && trampaMeToca(id, dt)) trampaAvisarVisto(id, dt);   // esta pantalla está (aunque la tenga en la fila o cerrada): el GM no salta a tirar por ella
  trampaRespaldoProgramar(id, d);
  // 🪤 La pisó: primero el cepo que sale del suelo y se cierra sobre el token (todas las pantallas, js/157); el cartel, cuando termina (dueño, 2026-12-06).
  if(dt.pisador && dt.tokenId && !dt.explota && !cepoVistos.has(id)){
    cepoVistos.add(id);
    const edad = d.creado && d.creado.toMillis ? Date.now() - d.creado.toMillis() : 0;   // (al abrir el mapa, las viejas no se animan)
    const resta = edad < 20000 && typeof cepoEmpezar === 'function' ? cepoEmpezar(dt.tokenId) : 0;
    if(resta > 0 && !trampaRetenidas.has(id)){
      trampasDatos.set(id, d); trampaRetenidas.add(id);
      setTimeout(() => { trampaRetenidas.delete(id); trampaMomento(id, trampasDatos.get(id) || d); }, resta + 50);
      return;
    }
  }
  // 💥 Explota: primero la explosión en el mapa (todas las pantallas); el Anuncio de quien la resuelve, cuando termina.
  if(dt.explota && d.estado !== 'listo'){
    const resta = explosionEmpezar(dt.explota);
    if(resta > 0 && trampaMeToca(id, dt) && !trampaRetenidas.has(id)){
      trampasDatos.set(id, d); trampaRetenidas.add(id);
      setTimeout(() => { trampaRetenidas.delete(id); trampaMomento(id, trampasDatos.get(id) || d); }, resta + 50);
      return;
    }
  }
  // (El portal: los pulsos ya no salen de acá sino con la tele de la víctima, solo para quien la ve: trampaPortalTele → js/111, 2026-11-30, P323 ✅.)
  // Un salto de la Descarga: primero se ve el rayo en todas las pantallas y recién después aparece el Anuncio.
  if(dt.salto && !saltosVistos.has(id)){
    saltosVistos.add(id);
    const mia = d.estado !== 'listo' && trampaMeToca(id, dt);
    const ocupada = trampaEnPantalla && trampaEnPantalla !== id && AvisoCombate.abiertoClave() === 'trampa:' + trampaEnPantalla;
    if(mia && ocupada) rayoPendientes.add(id);   // espera en la fila; el rayo, cuando le toque (trampaMostrarSiguiente)
    else{
      if(mia){ trampasDatos.set(id, d); trampaRetenerConRayo(id); return; }
      rayoSaltoEfecto(dt.salto.desde, dt.salto.hacia);
    }
  }
  if(trampaRetenidas.has(id)){ trampasDatos.set(id, d); return; }
  if(trampaEnPantalla === id){
    trampasDatos.set(id, d);
    // El paso que sigue no es de esta pantalla (p. ej. quien puso la trampa ya tiró el daño) y hay otra esperando: se va a la Crónica y pasa la otra.
    if(trampaCederPantalla(id)) return;
    trampaDibujar(id); if(d.estado !== 'listo' && dt.fase === 'portal-mover' && !dt.tirando) trampaPasoPortalMover(id); return;
  }
  if(trampaLaSigo(id, dt) && !trampaCerrada(id, dt)){
    trampasDatos.set(id, d);
    if(momentosFeed.delete(id)) renderMomentosFeed();
    if(trampaEnPantalla === id) trampaDibujar(id);
    else{ if(!trampaCola.includes(id)) trampaCola.push(id); trampaMostrarSiguiente(); }
    if(d.estado !== 'listo' && dt.fase === 'portal-mover' && !dt.tirando) trampaPasoPortalMover(id);   // lo mueve quien maneja a la víctima
    return;
  }
  if(trampasCerradas.has(id) && trampasDatos.has(id)) trampasDatos.set(id, d);
  if(trampasCerradas.has(id) && d.estado === 'listo' && trampaLaSigo(id, dt)){ momentosFeed.delete(id); renderMomentosFeed(); return; }   // ya lo vio
  const ya = momentosFeed.get(id);
  momentosFeed.set(id, {d, hasta: Date.now() + (d.estado === 'listo' ? MOMENTO_DURA_MS : TRAMPA_PENDIENTE_MS), orden: ya ? ya.orden : ++momentosOrden});
  renderMomentosFeed();
}

function trampaMostrarSiguiente(){
  if(trampaEnPantalla && AvisoCombate.abiertoClave() === 'trampa:' + trampaEnPantalla) return;   // hay una a la vista: espera su turno
  trampaEnPantalla = null;
  while(trampaCola.length){
    const id = trampaCola.shift();
    if(!trampasDatos.has(id) || trampaCerrada(id, (trampasDatos.get(id) || {}).datos)) continue;
    if(rayoPendientes.delete(id)){ trampaRetenerConRayo(id); return; }   // primero el rayo en el mapa; el Anuncio, 1,5 s después
    trampaEnPantalla = id;
    trampaDibujar(id);
    return;
  }
}

function trampaDibujar(id){
  const d = trampasDatos.get(id);
  if(!d) return;
  const dt = d.datos || {}, listo = d.estado === 'listo';
  let falta = listo ? null : trampaPasoQueFalta(dt);
  // 🧮 «Aplicar el daño» con la cuenta a la vista (2026-11-12, dueño: «debe mostrarse también la cuenta: 9 − 0 = 9»): la Defensa real de la víctima y lo
  // que la frena, y el botón con lo que entra a la vida. Sin poder calcularla (un creep en la pantalla de un jugador), queda el texto de siempre.
  if(falta && dt.fase === 'dano-aplicar'){
    const c = dt.danoCuenta && dt.danoCuenta.texto && num(dt.danoCuenta.base) === num(dt.danoMonto) ? dt.danoCuenta : trampaDanoVista(id, dt);   // la guardada al tirar el daño; si no, la de esta pantalla
    if(c) falta = {...falta, texto: `🧮 ${c.texto}. ⚙ Al tocar el botón se descuenta solo de la vida de ${dt.quien}.`, boton: `💔 Aplicar el daño (${fmt(c.final)})`};
  }
  const rodando = trampaTirandoAca === id;
  const pasos = [...(dt.pasos || [])];
  let botones = [];
  const mia = falta && trampaMeToca(id, dt);
  if(falta){
    pasos.push({titulo: falta.titulo, texto: rodando ? '🎲 Rodando…' : dt.tirando ? trampaTirandoTxt(dt) : mia ? (falta.textoMio && trampaTiraLaTrampa(dt) && !(trampasTomadas.get(id) === dt.fase && fbUsuario && dt.duenoTrampa && dt.duenoTrampa !== fbUsuario.uid) ? falta.textoMio : falta.texto.replace(/^Tira /, 'Tirá ')) : falta.texto, espera: true});
    if(falta.boton && mia){   // en otra pantalla (quien eligió el portal) se ve, sin botón
      const x = tokens.get(dt.tokenId);
      const f = dt.fase === 'salva' && x ? formulaParaValor(trampaValorStat(x, dt.salva.stat)) : dt.fase === 'dif' && dt.salva && dt.salva.tira ? formulaParaValor(dt.salva.tira.v) : null;
      botones = [{texto: rodando ? '🎲 Rodando…' : falta.boton + (f ? ` (${f.formula})` : ''), deshabilitado: rodando || dt.tirando, alClic: () => trampaTirar(id)}];
      // ✋ La salida a mano (principio del proyecto): la mesa escribe lo que salió; en «Aplicar el daño», lo aplica la mesa.
      if(trampaTieneTirada(dt)) botones.push({texto: '✋ Resolver a mano', sec: true, deshabilitado: rodando || dt.tirando, alClic: () => trampaAMano(id)});
      else if(dt.fase === 'dano-aplicar') botones.push({texto: '✋ Lo aplica la mesa', sec: true, deshabilitado: rodando || dt.tirando, alClic: () => trampaTirar(id, {aplicarAMano: true})});
      trampaAvisarVisto(id, dt);
    }else{
      botones = [{texto: dt.fase === 'portal' ? 'Esperando…' : `⏳ ${falta.espera}`, deshabilitado: true}];
      // ✋ Nadie queda trabado (2026-11-12, dueño: J1 esperaba «el GM tira el daño…» con la pantalla del GM cerrada y no tenía cómo seguir): a los
      // pocos segundos de esperar, quien espera también puede resolver el paso a mano (lo toma la misma transacción: no se tira dos veces).
      const aMano = trampaEsperaAMano(id, dt);
      if(aMano) botones.push({texto: aMano.texto, sec: true, deshabilitado: rodando || dt.tirando, alClic: aMano.alClic});
    }
  }
  AvisoCombate.mostrar({clave: 'trampa:' + id, icono: d.icono || '🪤', titulo: !listo && (mia || trampaMeTocaVictima(dt)) ? trampaTituloAca(id, d) : (d.titulo || ''), pasos,
    veredicto: listo ? dt.veredicto : null, botones,   // lo que va a mano ya tuvo su paso propio
    alCerrar: () => {
      if(trampaEnPantalla !== id) return;
      trampaEnPantalla = null;
      const dd = trampasDatos.get(id);
      trampasCerradas.set(id, ((dd && dd.datos) || {}).fase);
      if(dd && dd.estado !== 'listo'){ momentosFeed.set(id, {d: dd, hasta: Date.now() + TRAMPA_PENDIENTE_MS, orden: ++momentosOrden}); renderMomentosFeed(); }
      setTimeout(trampaMostrarSiguiente, 0);
    }});
}

// ✋ La salida a mano de quien ESPERA (2026-11-12): después de TRAMPA_ESPERA_MANO_MS mirando «⏳ …», el paso se puede resolver desde acá.
const TRAMPA_ESPERA_MANO_MS = 5000, trampaEsperaDesde = new Map();
function trampaEsperaAMano(id, dt){
  if(!dt || !dt.fase || ['portal', 'portal-mover', 'fin'].includes(dt.fase)) return null;
  const k = id + ':' + dt.fase;
  if(!trampaEsperaDesde.has(k)){
    trampaEsperaDesde.set(k, Date.now());
    setTimeout(() => { if(trampaEnPantalla === id) trampaDibujar(id); }, TRAMPA_ESPERA_MANO_MS + 100);
  }
  if(Date.now() - trampaEsperaDesde.get(k) < TRAMPA_ESPERA_MANO_MS) return null;
  const tomar = () => { trampasTomadas.set(id, dt.fase); trampasCerradas.delete(id); };
  if(trampaTieneTirada(dt)) return {texto: '✋ Resolver a mano', alClic: () => { tomar(); trampaAMano(id); }};
  if(dt.fase === 'dano-aplicar') return {texto: '✋ Lo aplica la mesa', alClic: () => { tomar(); trampaTirar(id, {aplicarAMano: true}); }};
  return {texto: '▶ Seguir desde acá', alClic: () => { tomar(); trampaTirar(id); }};
}

/* ⏳ Lo pendiente (2026-11-12, dueño: «la Crónica es un cartel que aparece y desaparece, no tengo cómo abrirlo»): un botón abajo a la derecha del mapa
   con cuántas trampas esperan una tirada (las que sigue esta pantalla; el GM, todas) y la lista para volver a abrir cada una. De paso, cada 3 s se
   vuelve a mirar cada trampa sin terminar: si ahora le toca a esta pantalla (p. ej. entró después y recién cargaron los tokens), aparece sola. */
const trampaPendiente30 = d => {
  if(!d || d.estado === 'listo' || !d.datos || !d.datos.fase || d.datos.fase === 'fin') return false;
  const ms = d.creado && typeof d.creado.toMillis === 'function' ? d.creado.toMillis() : Date.now();
  return Date.now() - ms < TRAMPA_PENDIENTE_MS;
};
/* PURAS-INICIO (las prueba comun/pruebas.html, sacándolas de este archivo) */
// 🧮 La cuenta del daño de una trampa en una línea (función pura): `r` = lo que devuelve resolverGolpe (js/10), con sus `defPartes`.
// «9 de daño − Defensa 4 = 5 a la vida», «ignora la Defensa: 9 a la vida», con los escudos, la Armadura arcana y la Vida extra en el medio.
// La cuenta con lo que multiplica adelante (🧪 débil / resistente / inmune, 2026-12-22): «débil al ácido ×2: 6 → 12 · 12 de daño − …». `v` = trampaDanoCalcular.
function trampaCuentaCon(v, ignoraDef){
  const c = v && v.res && v.res.r ? trampaCuentaTexto(v.monto, v.res.r, ignoraDef) : null;
  if(!v || !v.idTxt) return c;
  return c ? {...c, texto: `${v.idTxt} · ${c.texto}`} : v.monto <= 0 ? {texto: v.idTxt, final: 0} : null;
}
function trampaCuentaTexto(monto, r, ignoraDef){
  const n = v => String(Math.round(Number(v) || 0));
  if(r && r.invulnerable) return {texto: `${n(monto)} de daño → Invulnerable: no le hace nada`, final: 0};
  const partes = (r && r.defPartes) || [];
  let t = `${n(monto)} de daño`;
  if(!partes.length) t += ignoraDef ? ' (ignora la Defensa)' : ` − Defensa ${n(r ? r.defensa : 0)}`;
  partes.forEach(p => { t += ` − ${p.txt} ${n(p.v)}`; });
  if(r && num(r.perfora) > 0) t += ` (pasa${num(r.perfora) > 1 ? 'n' : ''} ${n(r.perfora)} por la Perfora)`;
  const hay = r && (num(r.arcano) || (r.capas || []).some(c => !c.vida));
  if(hay) t += ` = ${n(r.llega)}`;
  if(r && num(r.arcano)) t += ` − Armadura arcana ${n(r.arcano)}`;
  ((r && r.capas) || []).filter(c => !c.vida).forEach(c => { t += ` − ${c.nombre} (escudo) ${n(c.v)}`; });
  const final = r ? num(r.recibido) + num(r.vida) : num(monto);   // lo que entra a la vida — la Vida extra ES vida (dueño, 2026-11-18): no se resta
  return {texto: `${t} = ${n(final)} a la vida`, final};
}
// 🪤 ¿Este token pisó una trampa que todavía no terminó? (función pura: `lista` = [[id, momento]…], `ahora` en ms) → el momento o null.
// La usa el mapa al soltar un movimiento (js/06): quien está agarrado por una trampa sin resolver se queda en su casilla salvo que la mesa diga.
function trampaPendienteDelToken(lista, tokenId, ahora){
  for(const [id, d] of lista || []){
    const dt = (d && d.datos) || {};
    if(!d || d.estado === 'listo' || !dt.fase || dt.fase === 'fin' || !dt.pisador || dt.tokenId !== tokenId) continue;
    const ms = d.creado && typeof d.creado.toMillis === 'function' ? d.creado.toMillis() : num(d.creadoMs) || ahora;
    if(ahora - ms < 30 * 60 * 1000) return {id, d};
  }
  return null;
}
// 🌀 Lo que dice el paso mientras una pantalla lo está resolviendo (función pura). En el portal nadie tira nada: la pantalla que eligió (o la que
// maneja a la víctima) lo está mandando, y la de quien eligió también veía «en otra pantalla» (visto probando la tele, 2026-11-24).
function trampaTirandoTxt(dt){
  const f = dt && dt.fase;
  return f === 'portal' || f === 'portal-mover' ? '🌀 El portal se lo está llevando…' : 'Se está tirando en otra pantalla…';
}
// 🎲 La dificultad que sale de la tirada de quien puso la trampa (función pura): la tirada + `mas`, nunca menos que `min`.
function trampaDifDeTirada(total, tira){
  const mas = Math.round(Number(tira && tira.mas) || 0), min = Math.max(1, Math.round(Number(tira && tira.min) || 1)), t = Math.round(Number(total) || 0) + mas;
  return {dif: Math.max(min, t), alMinimo: t < min, cuenta: t};
}
/* PURAS-FIN */
function trampasPendientesLista(){
  return [...trampaUltimo.entries()].filter(([id, d]) => trampaPendiente30(d) && (soyGM || trampaLaSigo(id, d.datos || {})));
}
let trampasPendAbierto = false;
function trampasPendientesRender(){
  const caja = typeof $ === 'function' && $('#lienzo-caja');
  if(!caja) return;
  let b = document.getElementById('trampas-pendientes');
  if(!b){
    b = document.createElement('div');
    b.id = 'trampas-pendientes';
    b.style.cssText = 'position:absolute;right:12px;bottom:12px;z-index:32;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-size:13px';
    b.addEventListener('click', ev => {
      const t = ev.target.closest('[data-tp-toggle]'); if(t){ trampasPendAbierto = !trampasPendAbierto; trampasPendientesRender(); return; }
      const o = ev.target.closest('[data-tp-abrir]'); if(o){ trampasPendAbierto = false; trampaSeguir(o.dataset.tpAbrir); trampasPendientesRender(); }
    });
    caja.appendChild(b);
  }
  const lista = trampasPendientesLista();
  if(!lista.length){ b.hidden = true; trampasPendAbierto = false; return; }
  b.hidden = false;
  const fila = ([id, d]) => {
    const dt = d.datos || {}, falta = trampaPasoQueFalta(dt);
    const quien = trampaMeToca(id, dt) ? 'te toca a vos' : (falta && falta.espera) || 'esperando';
    return `<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding:6px 8px;border-top:1px solid #39435c">
      <div style="min-width:0"><div style="color:#e9ecf4">${esc(d.icono || '🪤')} ${esc(dt.quien || '')} · ${esc(dt.nombreT || 'trampa')}</div>
      <div style="color:#8d97ad;font-size:12px">${esc(falta ? falta.titulo : '')} — ${esc(quien)}</div></div>
      <button type="button" data-tp-abrir="${esc(id)}" style="flex:none;font-size:12px;padding:3px 10px;border-radius:6px;border:1px solid #c98545;background:#2a2016;color:#f0c890;cursor:pointer">Abrir</button></div>`;
  };
  b.innerHTML = (trampasPendAbierto ? `<div style="width:min(320px,70vw);background:rgba(21,26,38,.96);border:1px solid #39435c;border-radius:8px;overflow:hidden">
      <div style="padding:6px 8px;color:#f0c890;font-weight:600">⏳ Esperando una tirada</div>${lista.map(fila).join('')}</div>` : '')
    + `<button type="button" data-tp-toggle title="Trampas que esperan una tirada" style="padding:6px 12px;border-radius:999px;border:1px solid #c98545;background:#2a2016;color:#f0c890;cursor:pointer;font-weight:600">⏳ Pendientes <span style="display:inline-block;min-width:18px;padding:0 5px;margin-left:4px;border-radius:9px;background:#c98545;color:#1b1206">${lista.length}</span></button>`;
}
setInterval(() => {
  try{
    trampaUltimo.forEach((d, id) => {
      if(!trampaPendiente30(d) || trampaEnPantalla === id || trampaCola.includes(id) || trampaCerrada(id, d.datos)) return;
      if(trampaLaSigo(id, d.datos || {})) trampaMomento(id, d);
      else if(soyGM) trampaRespaldoProgramar(id, d);   // (el GM, por quien no está: el respaldo de siempre)
    });
    trampasPendientesRender();
  }catch(err){ console.error('Trampas pendientes:', err); }
}, 3000);

// El título en la pantalla que tiene que tirar: «Larry, pisaste la trampa…» / «Tu trampa agarró a…» / «… · tirá por él».
function trampaTituloAca(id, d){
  const dt = d.datos || {}, nom = `«${dt.nombreT || 'una trampa'}»`;
  const deLaTrampa = trampaFaseDeLaTrampa(dt), propio = deLaTrampa ? trampaTiraLaTrampa(dt) : trampaMeTocaVictima(dt);
  if(!propio && trampasTomadas.get(id) === dt.fase) return `${d.titulo || ''} · tirá por ${deLaTrampa ? trampaNombreDueno(dt) : dt.quien}`;
  if(deLaTrampa && propio) return `Tu trampa ${nom} agarró a ${dt.quien}: tirá ${dt.fase === 'sp' ? 'cuánto SP le chupa' : dt.fase === 'dif' ? 'tu Ef.Esp' : 'el daño'}`;
  if(dt.salto) return d.titulo || '';
  return dt.pisador ? `${dt.quien}: pisaste la trampa ${nom}` : `${dt.quien}: te alcanzó la trampa ${nom}`;
}
// La pantalla que tiene que tirar avisa que lo vio (una vez por paso): así el GM no salta a tirar por ella (ver TRAMPA_RESPALDO_MS).
function trampaAvisarVisto(id, dt){
  const k = id + ':' + dt.fase;
  if(dt.visto === dt.fase || trampaVistoAvisado.has(k)) return;
  trampaVistoAvisado.add(k);
  momentoActualizar(id, {'datos.visto': dt.fase});
}
// 🧯 El respaldo del GM: si en TRAMPA_RESPALDO_MS nadie avisó que vio el paso, el GM lo tira (le sale el cartel, con «tirá por él»).
function trampaRespaldoProgramar(id, d){
  const dt = d.datos || {};
  if(!soyGM || d.estado === 'listo' || !dt.fase || dt.fase === 'fin' || dt.fase === 'portal' || dt.fase === 'portal-mover') return;
  if(dt.tirando || dt.visto === dt.fase || trampaMeToca(id, dt)) return;
  if(!trampaFaseDeLaTrampa(dt) && dt.tokenId && !tokens.has(dt.tokenId)) return;   // el GM mira otro mapa: no puede resolverla
  const creado = d.creado && typeof d.creado.toMillis === 'function' ? d.creado.toMillis() : Date.now();
  if(Date.now() - creado > TRAMPA_RESPALDO_VIEJO_MS) return;
  const k = id + ':' + dt.fase;
  if(trampaRespaldoTimers.has(k)) return;
  trampaRespaldoTimers.set(k, setTimeout(() => {
    const u = trampaUltimo.get(id), ud = u && u.datos || {};
    if(!u || u.estado === 'listo' || ud.fase !== dt.fase || ud.tirando || ud.visto === dt.fase || trampaMeToca(id, ud)) return;
    trampasTomadas.set(id, ud.fase);
    trampasCerradas.delete(id);
    trampasDatos.set(id, u);
    if(momentosFeed.delete(id)) renderMomentosFeed();
    if(trampaEnPantalla === id) trampaDibujar(id);
    else{ if(!trampaCola.includes(id)) trampaCola.push(id); trampaMostrarSiguiente(); }
  }, TRAMPA_RESPALDO_MS));
}
// ✋ Resolver a mano: la mesa escribe lo que salió y la trampa sigue con ese número.
async function trampaAMano(id){
  const d = trampasDatos.get(id), dt = d && d.datos;
  if(!dt || trampaTirandoAca) return;
  const que = dt.fase === 'dif' ? `el Ef.Esp de ${trampaNombreDueno(dt)} (quien puso la trampa)` : dt.fase === 'salva' ? `la tirada de ${trampaEtq(dt.salva)} de ${dt.quien}` : dt.fase === 'dano' ? `el daño (${dt.dano})` : dt.fase === 'sp' ? `el SP que pierde (${dt.pierdeSp})`
    : dt.fase === 'empuje' ? 'el 1d6 de adónde sale despedido' : 'la tirada de Inamovible';
  const t = await Confirmar.texto(`¿Qué salió en ${que}? Escribí el total que decidió la mesa: la trampa sigue con ese número.`, {titulo: 'Resolver a mano', icono: '✋', valor: '', si: 'Seguir', max: 4});
  if(t === null || t === undefined) return;
  const n = Math.round(Number(String(t).trim()));
  if(!Number.isFinite(n) || n < 0){ toast('Escribí un número (0 o más)'); return trampaAMano(id); }
  return trampaTirar(id, {total: n});
}
// Una tirada de la trampa: los dados, o lo que escribió la mesa (✋).
const trampaDado = (formula, mano) => mano && mano.total !== undefined ? {formula: String(formula), total: num(mano.total), rolls: [], mod: 0, aMano: true} : tirarDados(formula);

// El botón de la tarjeta de la Crónica: quien la resuelve y la cerró («🪤 Seguir») o el GM por alguien que no está («🎲 Tirar por él»).
function trampaBotonFeed(id, d){
  if(d.estado === 'listo') return '';
  const dt = d.datos || {};
  const texto = trampaLaSigo(id, dt) ? '🪤 Seguir' : soyGM ? '🎲 Tirar por él' : '';
  return texto ? `<div style="margin-top:6px"><button type="button" data-trampa-seguir="${esc(id)}" style="font-size:12px;padding:3px 10px;border-radius:6px;border:1px solid #c98545;background:#2a2016;color:#f0c890;cursor:pointer">${texto}</button></div>` : '';
}
function trampaSeguir(id){
  const v = momentosFeed.get(id);
  const d = trampasDatos.get(id) || (v && v.d);
  if(!d) return;
  if(!trampaLaSigo(id, d.datos || {})) trampasTomadas.set(id, (d.datos || {}).fase);   // el GM tirando por alguien (quien la sigue, solo la vuelve a abrir)
  trampasCerradas.delete(id);
  trampasDatos.set(id, d);
  momentosFeed.delete(id); renderMomentosFeed();
  if(trampaEnPantalla && trampaEnPantalla !== id && !trampaCola.includes(trampaEnPantalla)) trampaCola.unshift(trampaEnPantalla);   // la que se veía vuelve a la fila
  trampaEnPantalla = id;
  trampaDibujar(id);
}

// Toma el paso (que otra pantalla no lo esté tirando) → los datos, o null.
async function trampaTomar(id, fase){
  const ref = coleccionMomentos().doc(id);
  try{
    return await fbDb.runTransaction(async tx => {
      const s = await tx.get(ref);
      if(!s.exists) return null;
      const dt = s.data().datos || {};
      if(s.data().estado === 'listo' || dt.fase !== fase || dt.tirando) return null;
      tx.update(ref, {'datos.tirando': true});
      return dt;
    });
  }catch(err){ console.error('No se pudo tomar el paso de la trampa:', err); return null; }
}
async function trampaGuardar(id, dt){
  if(dt.fase === 'fin'){
    const f = trampaFinal(dt);
    await momentoActualizar(id, {estado: 'listo', resultado: f.resultado, datos: f.datos});
    if(f.datos.pasos.length) alertaRojaAnonima(`🪤 ${dt.nombreT}`, `${dt.quien}: ${f.resultado}`);
    if(dt.cadena) await trampaSaltar(f.datos).catch(err => console.error('No se pudo hacer saltar la descarga:', err));
    return;
  }
  await momentoActualizar(id, {datos: {...dt, tirando: false, lineas: trampaLineas(dt)}});
}

async function trampaTirar(id, mano){
  if(trampaTirandoAca) return;
  const d = trampasDatos.get(id);
  const fase = d && d.datos && d.datos.fase;
  if(fase === 'portal'){ trampaPasoPortal(id); return; }
  if(!['dif', 'salva', 'dano', 'dano-aplicar', 'empuje', 'sp', 'firme-empuje', 'firme-portal', ...TRAMPA_INFO].includes(fase)) return;
  const dt = await trampaTomar(id, fase);
  if(!dt){ toast('Ese paso ya se está tirando en otra pantalla'); return; }
  trampaTirandoAca = id;
  trampaDibujar(id);
  try{
    if(fase === 'firme-empuje' || fase === 'firme-portal') await trampaPasoChance(id, dt, fase, mano);
    else if(fase === 'dif') await trampaPasoDif(id, dt, mano);
    else if(fase === 'salva') await trampaPasoSalva(id, dt, mano);
    else if(fase === 'empuje') await trampaPasoEmpuje(id, dt, mano);
    else if(fase === 'sp') await trampaPasoSp(id, dt, mano);
    else if(fase === 'estado') await trampaPasoEstado(id, dt);
    else if(TRAMPA_INFO.includes(fase)) await trampaPasoInfo(id, dt);
    else if(fase === 'dano-aplicar') await trampaPasoDanoAplicar(id, dt, mano);
    else await trampaPasoDano(id, dt, mano);
  }catch(err){
    console.error('No se pudo resolver el paso de la trampa:', err);
    toast('No se pudo resolver ese paso de la trampa');
    await momentoActualizar(id, {'datos.tirando': false});
  }finally{
    trampaTirandoAca = null;
    if(trampaEnPantalla === id && !trampaCederPantalla(id)) trampaDibujar(id);
  }
}

// La chance de Inamovible (pies, 2026-10-04): si sale, no lo mueve (ni el muro ni el portal). Con 100 % sale siempre, sin tirar.
async function trampaPasoChance(id, dt, fase, mano){
  const pct = Combatiente.chancePct(dt.inamovible), d = Combatiente.chanceDado(pct);
  const mec = 'Inamovible', etqI = typeof chanceEtq === 'function' ? chanceEtq(tokens.get(dt.tokenId), 'inamovible', mec, pct) : `${mec} · ${Combatiente.chanceTexto(pct)}`;
  let ok = pct >= 100, texto = `${mec} (siempre)`;
  if(d){
    const r = trampaDado('1d' + d.caras, mano);
    if(!r.aMano){
      try{ await mesaPublicar(`${etqI} (${dt.nombreT})`, {formula: r.formula, rolls: r.rolls, mod: r.mod, total: r.total, quien: dt.quien, ...(dt.creep ? {desde: 'gm'} : {})}); }catch(err){}
      await trampaEsperarDados();
    }
    const necesita = d.caras - d.exitos + 1;
    ok = r.total >= necesita;
    texto = `1d${d.caras} = ${r.total}${r.aMano ? ' (✋ a mano)' : ''} (${Combatiente.chanceSale(pct)})`;
  }
  const res = fase === 'firme-portal' ? (ok ? 'no se mueve: el portal no se lo lleva' : 'no alcanzó: el portal se lo lleva')
    : (ok ? 'no se mueve: el muro no lo despide' : 'no alcanzó: sale despedido');
  const sig = {...dt, pasos: [...(dt.pasos || []), {titulo: etqI, texto: `${texto} → ${res}`}]};
  if(fase === 'firme-portal'){
    sig.firmePortal = ok ? 'si' : 'no';
    sig.fase = ok ? trampaFaseSiguiente(sig, 'portal') : 'portal';
  }else sig.fase = ok ? trampaFaseSiguiente(sig, 'empuje') : 'empuje';
  await trampaGuardar(id, sig);
}

// 0 · Sale despedido (el muro salió donde estaba parado): tira 1d6 y se mueve a esa vecina (o la siguiente libre).
async function trampaPasoEmpuje(id, dt, mano){
  const e = dt.empuje, r = trampaDado('1d6', mano);
  if(r.aMano) r.total = Math.min(6, Math.max(1, r.total));
  else{
    try{ await mesaPublicar(`Adónde sale despedido (${dt.nombreT})`, {formula: r.formula, rolls: r.rolls, mod: r.mod, total: r.total, quien: dt.quien, ...(dt.creep ? {desde: 'gm'} : {})}); }catch(err){}
    await trampaEsperarDados();
  }
  const v = trampaVecinaLibre(e.col, e.fila, e.frente, new Set(e.prohibidas || []), r.total - 1);
  let texto;
  if(v){
    try{
      await coleccionTokens().doc(dt.tokenId).update({col: v.col, fila: v.fila, ruta: firebase.firestore.FieldValue.delete()});
      texto = `1d6 = ${r.total} → sale despedido a la casilla ${v.k ? `${((r.total - 1 + v.k) % 6) + 1} (la ${r.total} estaba ocupada)` : r.total}`;
    }catch(err){ console.error('No se pudo mover el token despedido:', err); texto = `1d6 = ${r.total} → movelo a mano a la casilla ${r.total} (o la siguiente libre)`; }
  }else texto = `1d6 = ${r.total} → no queda lugar: movelo a mano`;
  const sig = {...dt, pasos: [...(dt.pasos || []), {titulo: 'Sale despedido', texto}]};
  sig.fase = trampaFaseSiguiente(sig, 'empuje');
  await trampaGuardar(id, sig);
}

// 1 · Para esquivarla: la víctima tira su stat; recién con los dados quietos se anuncia.
/* 🪢 El tropezón del Cordón oculto (2026-10-27; desde el 2026-11-03, dueño: «se tropieza, avanza un casillero y tira Agilidad»): cae una casilla más
   allá, en la dirección en que venía, si está libre (sin token ni Sólido ni pared en el medio); si no, se queda donde está. → el texto. */
async function trampaCaerAdelante(dt){
  const x = tokens.get(dt.tokenId), c = dt.adelante;
  if(!x || !c) return '';
  const libre = !elementoSolidoEn(c.col, c.fila) && ![...tokens.values()].some(y => y !== x && y.col === c.col && y.fila === c.fila && !y.bajoTierra)
    && !(typeof paredCorta === 'function' && paredCorta({col: x.col, fila: x.fila}, c));
  if(!libre) return ' · tropieza, pero no hay lugar adelante: se queda donde está';
  try{ await coleccionTokens().doc(dt.tokenId).update({col: c.col, fila: c.fila, ruta: firebase.firestore.FieldValue.delete()}); return ' · tropieza y avanza una casilla'; }
  catch(err){ console.error('Cordón oculto: no se pudo mover', err); return ' · tropieza (corrélo una casilla a mano)'; }
}
async function trampaPasoSalva(id, dt, mano){
  // 🪢 El Cordón oculto: primero el tropezón (avanza una casilla), después la Agilidad.
  if(dt.adelante && !dt.cayo){
    const cayo = await trampaCaerAdelante(dt);
    dt = {...dt, cayo: true, pasos: [...(dt.pasos || []), {titulo: 'Tropieza', texto: (cayo || ' · tropieza').replace(/^ · /, '')}]};
  }
  const s = dt.salva, etq = trampaEtq(s), x = tokens.get(dt.tokenId);
  // 🐝 P343: con los números y los estados de quien resiste (una invocación, los suyos: js/08 statYEstadosDe).
  const se = mano && mano.total !== undefined ? null : await statYEstadosDe(x, s.stat);
  const rd = mano && mano.total !== undefined ? {total: num(mano.total), aMano: true} : x ? Combatiente.tirarStat(se.valor, se.estados, s.stat) : null;
  let ok = false, texto;
  if(rd){
    if(!rd.aMano){
      try{ await mesaPublicar(`${etq} (${dt.nombreT})`, {formula: rd.formula, rolls: rd.rolls, mod: rd.mod, total: rd.total, estados: rd.estados, quien: dt.quien,
        ...(rd.ventaja ? {ventaja: rd.ventaja} : {}), ...(dt.creep ? {desde: 'gm'} : {})}); }catch(err){}
      await trampaEsperarDados();
    }
    ok = rd.total >= num(s.dif);   // llegar a la dificultad alcanza (como detectarla)
    const no = s.que === 'efecto' ? 'no lo resistió' : 'no la esquivó';
    texto = `${etq} ${rd.total}${rd.aMano ? ' (✋ a mano)' : ''} contra ${s.dif} → ${!ok ? no : s.logra ? (s.que === 'efecto' ? `lo resistió: ${s.logra}` : s.logra) : s.que === 'mitad' ? 'recibe la mitad del daño' : s.que === 'efecto' ? '¡lo resistió!' : '¡la esquivó!'}`;
  }else texto = `${etq}: no tiene ese número cargado → ${s.que === 'efecto' ? 'no lo resistió' : 'no la esquivó'} (si correspondía, ajustalo a mano)`;
  const sig = {...dt, evita: ok ? (s.que || 'todo') : '', pasos: [...(dt.pasos || []), {titulo: trampaTituloSalva(s, dt), texto}]};
  sig.fase = trampaFaseSiguiente(sig, 'salva');
  await trampaGuardar(id, sig);
}

// 🎲 La fuerza de la trampa (2026-11-29, cola «🌀 Ajustes del Portal cósmico»): quien la puso tira su Ef.Esp (el que tenía al ponerla); si sale menos
// que el mínimo de su calidad, vale el mínimo. Esa es la dificultad de la salvación de la víctima. Lo tira su pantalla (el GM por un creep o por quien
// no está: el respaldo de siempre), con ✋ a mano.
async function trampaPasoDif(id, dt, mano){
  const tr = dt.salva.tira;
  const r = mano && mano.total !== undefined ? {total: num(mano.total), aMano: true} : Combatiente.tirarStat(tr.v, [], 'dmgesp');
  let dif = num(dt.salva.dif), texto;
  if(r){
    if(!r.aMano){
      try{ await mesaPublicar(`Ef.Esp · la fuerza de «${dt.nombreT}»`, {formula: r.formula, rolls: r.rolls, mod: r.mod, total: r.total, quien: `🪤 ${dt.nombreT}`}); }catch(err){}
      await trampaEsperarDados();
    }
    const c = trampaDifDeTirada(r.total, tr);
    dif = c.dif;
    texto = `Ef.Esp ${r.total}${r.aMano ? ' (✋ a mano)' : ''}${tr.mas ? ` + ${tr.mas} = ${c.cuenta}` : ''}${c.alMinimo ? ` → menos que el mínimo: vale ${tr.min}` : ''} → ${dt.quien} tiene que sacar ${dif} o más`
      + (trampaTiraLaTrampa(dt) ? '' : ` · lo tiró el GM por ${trampaNombreDueno(dt)}`);
  }else texto = `No se pudo tirar: queda ${dif} (el Ef.Esp de cuando la puso)`;
  const sig = {...dt, difHecha: true, salva: {...dt.salva, dif}, pasos: [...(dt.pasos || []), {titulo: 'La fuerza de la trampa', texto}]};
  sig.fase = trampaFaseSiguiente(sig, 'dif');
  await trampaGuardar(id, sig);
}

// 2 · Daño: la víctima tira los dados de la trampa y se anuncia cuánto pega; después lo aplica con «💔 Aplicar el daño» (trampaPasoDanoAplicar,
// 2026-10-17, dueño: un clic para que se entere de que se le descuenta, aunque sea automático). Un salto de la Descarga trae su daño ya fijo
// (la mitad del anterior): no se tira, y «▶ Recibir la descarga» ya es ese clic (se aplica en el mismo paso).
async function trampaPasoDano(id, dt, mano){
  const r = dt.danoFijo ? {formula: String(dt.danoFijo), total: num(dt.danoFijo), rolls: [], mod: 0} : trampaDado(dt.dano, mano);
  if(!r) throw new Error('Fórmula de daño inválida: ' + dt.dano);
  if(!dt.danoFijo && !r.aMano){
    try{ await mesaPublicar(`Daño a ${dt.quien}`, {formula: r.formula, rolls: r.rolls, mod: r.mod, total: r.total, quien: `🪤 ${dt.nombreT}`}); }catch(err){}
    await trampaEsperarDados();
  }
  const monto = dt.evita === 'mitad' ? Math.floor(r.total / 2) : r.total;
  if(dt.danoFijo || monto <= 0) return trampaPasoDanoAplicar(id, {...dt, danoTirado: r.total, danoMonto: monto, danoFormula: r.formula});
  const texto = `${r.formula} = ${r.total}${r.aMano ? ' (✋ a mano)' : ''}${dt.evita === 'mitad' ? ` → la mitad: ${monto}` : ''}${trampaTiraLaTrampa(dt) ? (trampaMeTocaVictima(dt) ? '' : ` · lo tiró ${trampaNombreDueno(dt)}`) : ` · lo tiró el GM por ${trampaNombreDueno(dt)}`}`;
  const sigD = {...dt, danoTirado: r.total, danoMonto: monto, danoFormula: r.formula, fase: 'dano-aplicar', pasos: [...(dt.pasos || []), {titulo: 'Daño', texto}]};
  // 🧮 La cuenta la arma quien tira el daño y queda guardada en la trampa (2026-11-13, dueño: «el mensaje para el jugador es muy distinto que el del
  // master»): así todas las pantallas muestran la misma «8 de daño − Defensa 15 = 0 a la vida», no solo la que pudo calcularla.
  const xD = tokens.get(dt.tokenId);
  if(xD) try{
    const v = await trampaDanoCalcular(sigD, xD, true);
    const c = trampaCuentaCon(v, sigD.ignoraDef);
    if(c) sigD.danoCuenta = {...c, base: monto};
  }catch(err){ console.warn('La cuenta del daño de la trampa:', err); }
  await trampaGuardar(id, sigD);
}
// Lo aplica (se anuncia sin la vida de un creep: es privada).
// 🧮 El daño de la trampa sobre la víctima: lo que la frena (Defensa, Defensa especial, resistencia, Suela gruesa) y lo que entra. Con `simular`, la
// cuenta sin escribir nada (la vista previa del paso «Aplicar el daño», 2026-11-12); si no, lo aplica (danioPj / danioCreep / danioInv, js/10).
async function trampaDanoCalcular(dt, x, simular){
  const agT = typeof aguaRayo === 'function' && x ? aguaRayo(x, dt.elemento, num(dt.danoMonto)) : null;   // 💧 en el agua, el rayo ×1,5 (js/50)
  // 🧪 Débil / Resistente / Inmune a ese elemento (dueño, 2026-12-22), como en el duelo y las zonas.
  const idT = dt.elemento && x && x.fichaId ? Combatiente.identidadElemento(dt.elemento, ((vinculo(x) || {}).tipoCriatura), (((vinculo(x) || {}).resumen || {}).estados)) : null;
  const base = agT ? agT.monto : num(dt.danoMonto), monto = idT ? Math.ceil(base * idT.mult) : base, idTxt = idT && idT.mult !== 1 && base > 0 ? `${idT.txt}: ${fmt(base)} → ${fmt(monto)}` : '';
  if(monto <= 0 && base > 0 && !simular && typeof inmuneCartelElemento === 'function') inmuneCartelElemento(x, dt.elemento, 0, idT);
  let res = null, freno = '', restaFreno = 0;
  if(monto > 0 && x && x.fichaId){
    try{
      // Daño de un elemento (2026-10-04): resta la resistencia a ese elemento y, como es daño mágico, la Defensa especial.
      const rr = dt.elemento ? await resistenciasDe(x, dt.elemento) : {res: 0, armadmg: 0};
      if(dt.elemento && typeof inmuneCartelElemento === 'function') inmuneCartelElemento(x, dt.elemento, rr.res, null);   // 🛡 «INMUNE AL FUEGO…» flotando sobre el token (js/121, 2026-11-20)
      const arm = dt.elemento && dt.ignoraDef && Combatiente.frenaArmaduraMagica(dt.elemento) ? rr.armadmg : 0;   // la Defensa especial (también lo tóxico, 2026-10-07)
      freno = [...(arm ? [`Defensa especial ${arm}`] : []), ...(rr.res ? [Combatiente.resElementalTxt(dt.elemento, rr.res)] : [])].join(' − ');
      const suela = dt.altura === 'aire' || dt.altura === 'ambos' ? 0 : Math.max(0, statPiesDe(x, 'suelagruesa'));   // solo lo que es solo del piso (2026-11-25; antes también «piso y aire»)   // Suela gruesa (pies, 2026-10-06): lo que pisás hace menos
      const resTxt = [...(dt.elemento && rr.res ? [Combatiente.ELEMENTOS[dt.elemento] ? Combatiente.ELEMENTOS[dt.elemento].etq : 'Resistencia al elemento'] : []), ...(suela ? ['Suela gruesa'] : [])].join(' + ');   // (el renglón de la cuenta)
      if(suela){ rr.res = num(rr.res) + suela; freno = [freno, `Suela gruesa ${suela}`].filter(Boolean).join(' − '); }
      restaFreno = num(arm) + num(rr.res);
      const frenaEspT = !!(dt.elemento && dt.ignoraDef && Combatiente.frenaArmaduraMagica(dt.elemento));   // 🛡 Aguante de trinchera: si lo frena la Defensa especial, el bono va ahí (js/10; 2026-11-21, visto en el mapa: la Mina no lo sumaba)
      const oT = {magico: !!dt.elemento, ...(frenaEspT ? {frenaEsp: true} : {}), ...(num(dt.perfora) > 0 && !dt.ignoraDef ? {perfora: num(dt.perfora)} : {}), ...(resTxt ? {resTxt} : {}), ...(simular ? {simular: true} : {})};   // el Orbe de absorción (js/26)   // 🗡 la Perfora de la trampa (la Aguja, 2026-10-27)
      if(x.tipo === 'creep'){ if(soyGM) res = await danioCreep(x, String(monto), dt.ignoraDef, arm, rr.res, oT); }
      else res = await (String(x.fichaId).includes(SEP_INVOCACION) ? danioInv : danioPj)(x, String(monto), dt.ignoraDef, arm, rr.res, oT);
    }catch(err){ if(!simular) console.error('No se pudo aplicar el daño de la trampa:', err); else console.warn('La cuenta del daño de la trampa (vista previa):', err); }
  }
  return {monto, res, freno, restaFreno, idTxt};
}
// La vista previa, una vez por paso (se recalcula si cambia el daño); al llegar, se vuelve a dibujar el cartel.
const trampaDanoVistas = new Map();
function trampaDanoVista(id, dt){
  const k = id + ':' + num(dt.danoMonto);
  if(trampaDanoVistas.has(k)) return trampaDanoVistas.get(k);
  trampaDanoVistas.set(k, null);
  const x = tokens.get(dt.tokenId);
  if(!x) return null;
  trampaDanoCalcular(dt, x, true).then(v => {
    const c = trampaCuentaCon(v, dt.ignoraDef);
    trampaDanoVistas.set(k, c);
    if(c && trampaEnPantalla === id) trampaDibujar(id);
  }).catch(() => {});
  return null;
}
async function trampaPasoDanoAplicar(id, dt, mano){
  const x = tokens.get(dt.tokenId);
  if(mano && mano.aplicarAMano){   // ✋ La mesa lo aplica (Defensa, escudos, lo excepcional) desde el círculo de vida del token
    const m = num(dt.danoMonto);
    const sig = {...dt, danoEntro: m, pasos: [...(dt.pasos || []), {titulo: 'Daño', texto: `${fmt(m)} de daño${dt.ignoraDef ? ' directo a la vida' : ' menos su Defensa'} → ✋ lo aplica la mesa a mano`}]};
    sig.fase = trampaFaseSiguiente(sig, 'dano');
    return trampaGuardar(id, sig);
  }
  const {monto, res, freno, restaFreno, idTxt} = await trampaDanoCalcular(dt, x, false);
  let texto = dt.danoFijo ? `${num(dt.danoTirado)} de descarga` : monto <= 0 ? `${dt.danoFormula} = ${num(dt.danoTirado)}` : `${fmt(monto)}`;
  if(idTxt) texto = monto <= 0 && !dt.danoFijo ? idTxt : `${idTxt} · ${texto}`;
  if(monto <= 0) texto += ' → sin daño';
  else if(res){
    const g = res.r;
    // 🛡 Aguante de trinchera (2026-11-22): aparte (antes iba sumado adentro de «Defensa N», y en la Defensa especial no se decía)
    const trinT = Combatiente.trincheraEnPartes(g.defPartes), trinTxt = trinT ? ` − 🛡 Aguante de trinchera${trinT.esp ? ' (a la Defensa especial)' : ''} ${fmt(trinT.v)}` : '';
    texto += g.invulnerable ? ' → Invulnerable: no le hizo nada'
      : (dt.ignoraDef ? `${freno ? ` − ${freno}` : ''}${trinTxt} → ${fmt(num(g.recibido) + num(g.vida))} de daño directo a la vida` : ` − Defensa ${fmt(g.defensa - restaFreno - (trinT ? trinT.v : 0))}${trinTxt}${g.perfora ? ` (pasa${g.perfora > 1 ? 'n' : ''} ${fmt(g.perfora)} por la Perfora)` : ''}${freno ? ` − ${freno}` : ''} → ${fmt(num(g.recibido) + num(g.vida))} de daño`) + (num(g.absorbido) - num(g.vida) > 0 ? ` (el escudo absorbió ${fmt(num(g.absorbido) - num(g.vida))})` : '');
    if(!g.invulnerable) texto += ` · ✔ ya se descontó de la vida${x && x.tipo !== 'creep' && Number.isFinite(Number(res.previo)) && Number.isFinite(Number(res.nuevo)) ? ` (vida ${Combatiente.vidaCambioTxt(res.previo, res.nuevo, res.r)})` : ''}`;
  }else texto += ` → ${monto} de daño${dt.ignoraDef ? ' directo a la vida' : ' menos su Defensa'} — aplicalo a mano`;
  const entro = monto <= 0 ? 0 : res ? Combatiente.danoAVida(res.r) : monto;   // lo que llegó a la vida, con la Vida extra (es vida; sin poder aplicarlo, se da por hecho)
  // ¿Lo lastimó? (P227, 2026-10-27): la vida y la Vida extra; lo que se comió un escudo no cuenta.
  const lastimo = entro;
  const sinHerida = dt.requiereDano && lastimo <= 0;
  if(res && res.r && !res.r.invulnerable && typeof sigiloDelatarPorDano === 'function') await sigiloDelatarPorDano(dt.tokenId, Math.max(0, num(res.previo) - num(res.nuevo)), dt.nombreT ? `🪤 ${dt.nombreT}` : 'La trampa').catch(err => console.error('El sigilo que se delata:', err));   // 🕶 (js/03, 2026-11-01)
  if(sinHerida) texto += ' → no lo lastimó: lo que deja no entra';
  const titulo = dt.danoFijo ? 'Le llega la descarga' : monto <= 0 ? 'Daño' : 'Daño aplicado';
  const sig = {...dt, danoEntro: entro, ...(sinHerida ? {evita: 'efecto'} : {}), pasos: [...(dt.pasos || []), {titulo, texto}]};
  sig.fase = trampaFaseSiguiente(sig, 'dano');
  await trampaGuardar(id, sig);
}

/* El portal (2026-10-04, dueño: Portal cósmico, rango 8): quien puso la trampa elige en el mapa adónde manda a la víctima (una casilla libre a
   `rango` o menos de donde está). Si esa pantalla puede mover el token, lo mueve; si no (un jugador mandando a un creep), deja el destino y lo
   mueve la pantalla de quien maneja a la víctima (paso «portal-mover»). Los pulsos del teleport, con la tele: solo quien ve a la víctima (P323).
   ⚡ Sin esperas (2026-11-29, cola «📺 El cartel de la trampa tapa la tele del Portal cósmico»: la tele arrancaba 3 a 6 s después de elegir el
   destino): la tele sale apenas se elige, y el token se mueve en paralelo con la transacción que anota el paso (mover dos veces a la misma casilla no
   cambia nada; la transacción sigue decidiendo quién anota). Con «portal-mover», quien elige publica la tele y deja el destino con una escritura
   simple (`teleYa`); la otra pantalla mueve el token ni bien lo ve y después anota el paso. P393. */
const trampaPortalMoviendo = new Set();   // los portales que esta pantalla ya está moviendo (el listener avisa varias veces)
function trampaPortalTele(tokenId, de, a){
  if(typeof blinkTvPublicar !== 'function') return Promise.resolve();
  return blinkTvPublicar(tokenId, de, a, {pulsos: {de, a}}).catch(err => console.error('Portal: la animación', err));   // 🌀 con los pulsos (P323)
}
// La tele primero (el momento sale antes que el movimiento, así las otras pantallas no lo ven deslizarse) y enseguida el token. → true si se movió.
function trampaPortalMoverToken(tokenId, de, c, conTele){
  return (conTele ? trampaPortalTele(tokenId, de, c) : Promise.resolve())
    .then(() => coleccionTokens().doc(tokenId).update({col: c.col, fila: c.fila, ruta: firebase.firestore.FieldValue.delete()}))
    .then(() => true, err => { console.error('No se pudo mover a la víctima del portal:', err); return false; });
}
async function trampaPortalAnotar(id, dt, movio){
  const c = dt.destino;
  const texto = movio ? `El portal se lo lleva ${distanciaHex(c, c.desde)} casillas más allá.` : 'El portal se lo lleva — movelo a mano al lugar elegido.';
  const sig = {...dt, pasos: [...(dt.pasos || []), {titulo: 'El portal', texto}]};
  delete sig.teleYa;
  sig.fase = trampaFaseSiguiente(sig, 'portal');
  await trampaGuardar(id, sig);
}
// Elegido el destino: esta pantalla lo mueve (con la tele) o se lo deja a la de quien maneja a la víctima.
async function trampaPortalElegido(id, x, dt, c){
  const desde = {col: x.col, fila: x.fila}, destino = {col: c.col, fila: c.fila, desde};
  if(puedoMover(x) || soyGM){
    const mov = trampaPortalMoverToken(dt.tokenId, desde, c, true);
    const tomado = await trampaTomar(id, 'portal');
    const movio = await mov;
    if(!tomado) return false;
    await trampaPortalAnotar(id, {...tomado, destino}, movio);
    return true;
  }
  // Sin transacción (tardaba 1,5 a 2,5 s): una escritura que deja el destino. Solo la pantalla de quien puso la trampa elige (trampaEligePortal), y
  // si dos pestañas suyas eligieran a la vez gana la última; la que mueve el token sigue anotando el paso con su transacción.
  const d = trampasDatos.get(id), dt1 = (d && d.datos) || dt;
  if(dt1.fase !== 'portal' || dt1.tirando || (d && d.estado === 'listo')) return false;
  const tele = trampaPortalTele(dt.tokenId, desde, c);
  const sig = {...dt1, destino, teleYa: true, fase: 'portal-mover'};
  await momentoActualizar(id, {'datos.destino': destino, 'datos.teleYa': true, 'datos.fase': 'portal-mover', 'datos.tirando': false, 'datos.lineas': trampaLineas(sig)});
  await tele;
  return true;
}
function trampaPasoPortal(id){
  const d = trampasDatos.get(id), dt = d && d.datos;
  if(dt && dt.portal && dt.portal.destino){ trampaPortalFijo(id); return; }
  if(!dt || !trampaEligePortal(dt)) return;
  const x = tokens.get(dt.tokenId);
  if(!x){ toast('La víctima ya no está en el mapa'); return; }
  trampaEnPantalla = null; AvisoCombate.cerrar(); trampaEnPantalla = id;   // se esconde mientras se elige (sin darla por cerrada)
  const volver = () => trampaDibujar(id);
  elegirDestino(async c => {
    if(distanciaHex(c, x) > dt.portal.rango){ toast(`Tiene que ser a ${dt.portal.rango} casillas o menos de ${dt.quien}`); trampaPasoPortal(id); return; }
    if(elementoSolidoEn(c.col, c.fila) || [...tokens.values()].some(y => y !== x && y.col === c.col && y.fila === c.fila)){ toast('Esa casilla no está libre: elegí otra'); trampaPasoPortal(id); return; }
    elegirDestinoTerminar();
    if(!await trampaPortalElegido(id, x, dt, c)) volver();
  }, `<b>🌀 ¿Adónde lo mandás?</b> <span>clic en una de las casillas marcadas (libres, a ${dt.portal.rango} o menos de ${esc(dt.quien)}) · Esc o clic derecho cancelan</span>`, false, volver,
  {desde: x, rango: dt.portal.rango, libre: 'token', quien: x});   // 🟦 las casillas a las que lo puede mandar (js/144)
}
// El portal con destino fijo (2026-10-05, Varita del portal): lo marcó quien lo puso al colocarlo; si está ocupado, la casilla libre más cerca.
async function trampaPortalFijo(id){
  const d = trampasDatos.get(id), dt = d && d.datos, x = dt && tokens.get(dt.tokenId), dst = dt && destinoParsear(dt.portal.destino);
  if(!x || !dst){ toast('La víctima ya no está en el mapa'); return; }
  await trampaPortalElegido(id, x, dt, casillaLibreCerca(dst));
}
// La pantalla de quien maneja a la víctima: mueve el token (con la tele, si quien eligió no la publicó: una pantalla con el archivo de antes) y
// después anota el paso.
async function trampaPasoPortalMover(id){
  if(trampaPortalMoviendo.has(id)) return;
  const d = trampasDatos.get(id), dt0 = d && d.datos, x = dt0 && tokens.get(dt0.tokenId), c = dt0 && dt0.destino;
  if(!x || !c || !(puedoMover(x) || soyGM)) return;
  trampaPortalMoviendo.add(id);
  try{
    const yaAhi = x.col === c.col && x.fila === c.fila;
    const mov = yaAhi ? Promise.resolve(true) : trampaPortalMoverToken(dt0.tokenId, {col: x.col, fila: x.fila}, c, !dt0.teleYa);
    const dt = await trampaTomar(id, 'portal-mover');
    const movio = await mov;
    if(dt) await trampaPortalAnotar(id, dt, movio);
  }finally{ setTimeout(() => trampaPortalMoviendo.delete(id), 4000); }
}

// Le chupa el SP (2026-10-04, Succión arcana): tira cuánto y se lo saca a un personaje (las invocaciones y los creeps no tienen SP).
async function trampaPasoSp(id, dt, mano){
  const r = trampaDado(dt.pierdeSp, mano);
  if(!r) throw new Error('Fórmula de SP inválida: ' + dt.pierdeSp);
  if(!r.aMano){
    try{ await mesaPublicar(`SP que pierde ${dt.quien}`, {formula: r.formula, rolls: r.rolls, mod: r.mod, total: r.total, quien: `🪤 ${dt.nombreT}`}); }catch(err){}
    await trampaEsperarDados();
  }
  const x = tokens.get(dt.tokenId);
  let texto = `${r.formula} = ${r.total}${r.aMano ? ' (✋ a mano)' : ''}`;
  if(x && x.tipo === 'pj' && x.fichaId && !String(x.fichaId).includes(SEP_INVOCACION) && x.duenoUid){
    try{ await EstadosAplicar.encolarPj({fichaId: x.fichaId, duenoUid: x.duenoUid, spec: {nombre: 'Pierde SP', stacks: r.total}, origen: dt.nombreT}); texto += ` → pierde ${r.total} de SP`; }
    catch(err){ console.error('No se pudo sacar el SP:', err); texto += ` → pierde ${r.total} de SP (aplicalo a mano)`; }
  }else texto += ' → no tiene SP: no le hace nada';
  const sig = {...dt, pasos: [...(dt.pasos || []), {titulo: 'Le chupa el SP', texto}]};
  sig.fase = trampaFaseSiguiente(sig, 'sp');
  await trampaGuardar(id, sig);
}

// Lo que va a mano, el muro, la nube: solo se muestran, cada uno en su momento.
async function trampaPasoInfo(id, dt){
  const info = trampaTextoInfo(dt);
  const sig = {...dt, pasos: [...(dt.pasos || []), info]};
  sig.fase = trampaFaseSiguiente(sig, dt.fase);
  await trampaGuardar(id, sig);
}

// 3 · Lo que le deja: sin tirada (a un creep directo; a un personaje o invocación, por comun/recibidos.js) y dice cómo soltarse.
async function trampaPasoEstado(id, dt){
  const spec = trampaSpec(dt), x = tokens.get(dt.tokenId);
  let que = ' — aplicalo a mano', inmune = '', cayo = '';
  // 🪢 El Cordón oculto: el tropezón (una casilla más allá) ya pasó al empezar (trampaCaerAdelante, en el paso de la Agilidad); si no hubo
  // tirada, pasa acá.
  if(dt.adelante && x && !dt.cayo) cayo = await trampaCaerAdelante(dt);
  try{
    if(spec && x && x.tipo === 'creep' && x.fichaId && soyGM){
      await modificarCreep(x.fichaId, sc => { const r = EstadosAplicar.aplicarACreep(sc, spec); if(!r.ok) inmune = r.motivo || 'inmune'; });
      que = inmune ? ` — no le hace nada (${inmune})` : '';
    }else if(spec && x && x.tipo === 'pj' && x.fichaId && x.duenoUid){
      // 🛡 (2026-11-10, cola de pruebas 31: el cartel le anunciaba Ceguera o cansancio a un personaje Invulnerable que no lo recibía): con lo
      // que publica su ficha, si algo lo frena se dice «no le hace nada», como con un creep. El aviso igual viaja (decide la ficha).
      try{ inmune = Combatiente.inmunidad(structuredClone(((vinculo(x) || {}).resumen || {}).estados || []), EstadosAplicar.componer(spec), null) || ''; }catch(e){ inmune = ''; }
      await EstadosAplicar.encolarPj({fichaId: x.fichaId, duenoUid: x.duenoUid, spec, origen: dt.nombreT});
      que = inmune ? ` — no le hace nada (${inmune})` : '';
    }
  }catch(err){ console.error('No se pudo aplicar el estado de la trampa:', err); }
  // 🪢 Tropezado (dueño, 2026-11-03): el que perdió la Agilidad del Cordón no se mueve más en este turno (puede levantarse y usar el resto de sus
  // No2 ahí). Solo si lo pisó en su propio turno; fuera de su turno (empujado, en el turno de otro) o sin orden de turnos, queda solo Sentado.
  if(dt.adelante && x && !inmune){
    const suyo = typeof esSuTurno === 'function' && esSuTurno(dt.tokenId) === true;
    if(suyo){
      const tr = {nombre: 'Tropezado'};
      try{
        if(x.tipo === 'creep' && x.fichaId && soyGM) await modificarCreep(x.fichaId, sc => { EstadosAplicar.aplicarACreep(sc, tr); });
        else if(x.tipo === 'pj' && x.fichaId && x.duenoUid) await EstadosAplicar.encolarPj({fichaId: x.fichaId, duenoUid: x.duenoUid, spec: tr, origen: dt.nombreT});
        cayo += ' · Tropezado: no se mueve más en este turno (puede levantarse y usar el resto de sus No2 ahí)';
      }catch(err){ console.error('No se pudo poner Tropezado:', err); cayo += ' · no se mueve más en este turno (ponele Tropezado a mano)'; }
    }else cayo += ' · fuera de su turno: solo Sentado';
  }
  let texto = `${spec ? EstadosAplicar.texto(spec) : 'un estado'}${que}${cayo}`;
  const suelta = spec && !inmune ? Combatiente.textoSoltarse(spec) : '';
  // ⛓ Si la pisó en su propio turno, este cuenta como el primero y no se tira para soltarse hasta el siguiente (N27, dueño, 2026-12-24).
  const enElSuyo = !!suelta && /^inmovilizado$/i.test(spec.nombre || '') && typeof soltarHayTurnos === 'function' && soltarHayTurnos() && esSuTurno(dt.tokenId) === true;
  const alEmp = suelta && (Combatiente.soltarNorm(spec.soltar) || {}).alEmpezar;
  if(enElSuyo && !alEmp && num(spec.turnos) === 1) texto += ' · No se mueve en lo que queda de este turno';
  else if(alEmp) texto += ` · Al empezar cada turno tira ${Combatiente.soltarNorm(spec.soltar).etq} contra ${Combatiente.soltarNorm(spec.soltar).dif} para soltarse, gratis; después puede volver a intentar pagando No2`;
  else if(suelta) texto += ` · Para salir, ${enElSuyo && !alEmp ? 'desde su próximo turno, ' : ''}${dt.creep ? 'en sus Acciones' : 'en la Botonera'}: ${suelta}`;
  const sig = {...dt, pasos: [...(dt.pasos || []), {titulo: 'Lo que le deja', texto}]};
  sig.fase = trampaFaseSiguiente(sig, 'estado');
  await trampaGuardar(id, sig);
}
