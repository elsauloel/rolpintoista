/* =========================================================
   🍺 LA TABERNA · TRES COPAS (2026-12-18, dueño: «una página aparte, pero que se abra desde el menú lateral del mapa»)
   Las reglas son comun/tres-copas.js (puras); acá: la mesa en vivo, los dados y los pagos.

   - La mesa vive en `momentos` (tipo 'taberna', sin reglas nuevas): `datos` = la mesa de TresCopas. **Un documento por mano**: «Otra mano»
     cierra el de la mano anterior (estado 'cerrada') y crea uno nuevo en la misma transacción; así el barrido de 2 h del GM no se lleva una mesa
     en juego. La mesa de ahora = el último documento tipo 'taberna' sin cerrar.
   - Toda jugada es una transacción que mira de quién es el turno y el `paso` de la mesa (dos clics a la vez no juegan dos veces).
   - **La pantalla del GM es la del tabernero**: hace jugar a los parroquianos, paga cada mano (una recompensa `taberna: true` por personaje,
     con lo que ganó o perdió: la aplican la ficha o el mapa con comun/recibidos.js) y borra los documentos cerrados. Sin el GM, la mesa espera.
   - Los dados: cuando sale una copa nueva ruedan en 3D (comun/dados3d.js) los que esta pantalla puede ver (los propios escondidos, el d6 de
     todos); «invita la casa» rueda aparte. Mientras tanto, los cubiletes tiemblan y la crónica no adelanta el resultado.
   ========================================================= */
const TC = TresCopas;
// Versión de esta pantalla: se anota en la mesa, y una pestaña con una versión anterior avisa que hay que recargar (dueño, 2026-12-19:
// una pestaña abierta desde antes de un cambio seguía tirando los dados sola). Subirla cada vez que cambia algo de las reglas de la mesa.
const TABERNA_VER = 202612427;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// Glosario (dueño, 2026-12-20): «entrada» subrayada, con su explicación al pasar el mouse. Recibe HTML ya escapado.
const GLOS_ENTRADA = 'La entrada: lo que pone cada uno para jugar la mano. La elige el que abre, y es la medida de lo que se sube: subir poco, subir mucho.';
const GLOS_APUESTA = 'La apuesta: la entrada más todas las subidas de la mano hasta ese momento. Ej.: entrada 10 y dos subidas de 5 = 20 (la multa es 10).';   // (dueño, 2026-12-21)
const glos = html => String(html).replace(/\b(entradas?)\b/gi, (m) => `<span class="glos" title="${GLOS_ENTRADA}">${m}</span>`);
const num = v => Number(v) || 0;

let soyGM = false, yo = '';
let mesaDoc = null;          // {id, ref, data} de la mesa de ahora (o null)
let D = null;                // la mesa (datos)
let misFichas = [];          // [{id, nombre}]
let visto = null;            // {mano, n, copa}: la última tirada que esta pantalla ya mostró
let anim = null;             // {copa}: la copa que está rodando ahora
let logMostrado = [];        // la crónica que se ve (mientras ruedan los dados, la de antes)
const globos = new Map();    // id de silla → frase reciente (los tics de los parroquianos)
// Las jugadas se ven en la mesa (dueño, 2026-12-18): monedas «+N» que van al pozo, el pozo que gira como un rodillo, el toc toc de pasar y
// el asiento que se sacude al retirarse.
const posAsiento = new Map();  // id de silla → {x, y} en % de la sala (lo anota pintarSala)
const efAsiento = new Map();   // id de silla → {clase, hasta}
let rodillo = null;            // {desde, hasta, t0, dur}: el número del pozo girando
const sinMovimiento = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function toast(t){
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 3200);
}
function cartel(t){
  const el = $('#cartel'); el.hidden = true; void el.offsetWidth; el.textContent = t; el.hidden = false;
  clearTimeout(cartel.t); cartel.t = setTimeout(() => { el.hidden = true; }, 2300);
}
// ✊ Piedra, papel o tijera del sorteo, con la ventana y la animación del mapa (comun/ppt.js; dueño, 2026-12-20: «quiero que use el mismo
// sistema y animación que se usa en el mapa»). La cuenta la sigue llevando la mesa (varios pueden empatar); la ventana es la misma.
let pptVisto = '', pptRevela = null, pptOculto = '';
function revelarPPT(u){
  pptRevela = {u, fase: 'agita'}; pptOculto = ''; pintarPPT();
  setTimeout(() => { if(pptRevela && pptRevela.u === u){ pptRevela.fase = 'muestra'; pintarPPT(); } }, 1150);
  setTimeout(() => { if(pptRevela && pptRevela.u === u){ pptRevela = null; pintarPPT(); } }, 3600);
}
const apodoEntre = id => { const s = D && D.sillas.find(x => x.id === id), a = s && s.tipo === 'pj' && !esMia(id) ? apodoDe(s.uid) : ''; return `<b>${esc(nombreSilla(id))}</b>${a ? ` <span class="ppt-nota">(${esc(a)})</span>` : ''}`; };
const yJunto = xs => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1] : xs.join('');
function pintarPPT(){
  if(typeof PPT === 'undefined' || !PPT.ventana) return;
  let f = document.getElementById('tab-ppt');
  const P = D && D.fase === 'sorteo' && D.sorteo && D.sorteo.ppt, mio = P ? P.quienes.find(esMia) : '';
  const clave = P ? D.mano + '|' + (P.ronda || 1) : '';
  if(!pptRevela && (!mio || pptOculto === clave)){
    if(f) f.remove();
    const chip = document.getElementById('tab-ppt-chip');
    if(mio && pptOculto === clave){ if(!chip){ const c = document.createElement('button'); c.type = 'button'; c.id = 'tab-ppt-chip'; c.className = 'mini'; c.textContent = '✊ Piedra, papel o tijera · volver a abrir'; c.onclick = () => { pptOculto = ''; pintarPPT(); }; document.body.appendChild(c); } }
    else if(chip) chip.remove();
    return;
  }
  const chip = document.getElementById('tab-ppt-chip'); if(chip) chip.remove();
  PPT.ventana.estilos();
  if(!f){
    f = document.createElement('div'); f.id = 'tab-ppt'; f.className = 'ppt-fondo'; document.body.appendChild(f);
    f.addEventListener('click', e => {
      const b = e.target.closest('button'); if(!b) return;
      if(b.dataset.pptJugada){ const P2 = D && D.sorteo && D.sorteo.ppt, id = P2 && P2.quienes.find(esMia); if(id) conMesa(M => TC.elegirPPT(M, id, b.dataset.pptJugada)).then(avisar); }
      else if(b.dataset.tabPpt === 'ocultar'){ const P2 = D && D.sorteo && D.sorteo.ppt; pptRevela = null; pptOculto = P2 ? D.mano + '|' + (P2.ronda || 1) : ''; pintarPPT(); }
    });
  }
  const cab = '<div class="ppt-cab"><b>✊ Piedra, papel o tijera</b><button type="button" class="ppt-x" data-tab-ppt="ocultar" title="Ocultar (vuelve con el botón de abajo)">—</button></div><div class="ppt-motivo">🍺 Para ver quién abre la mano</div>';
  let cuerpo;
  if(pptRevela){
    const u = pptRevela.u, agita = pptRevela.fase === 'agita', yoEn = u.quienes.find(esMia);
    const caras = u.quienes.map((id, i) => (i ? '<div class="ppt-vs">contra</div>' : '') + PPT.ventana.caraHtml(id === yoEn ? 'Vos' : nombreSilla(id), u.elige[id], agita, !agita && !!u.gana && u.siguen.includes(id))).join('');
    let banner = '<div class="ppt-banner">¡Piedra, papel o tijera!</div>';
    if(!agita){
      if(!u.gana) banner = '<div class="ppt-banner empate">Empate: otra vez</div>';
      else if(yoEn) banner = u.siguen.includes(yoEn) ? `<div class="ppt-banner bien">${u.siguen.length === 1 ? '¡Ganaste! Abrís la mano' : '¡Seguís! Otra vuelta con ' + esc(yJunto(u.siguen.filter(x => x !== yoEn).map(nombreSilla)))}</div>` : '<div class="ppt-banner mal">Perdiste</div>';
      else banner = `<div class="ppt-banner">${u.siguen.length === 1 ? `Gana ${esc(nombreSilla(u.siguen[0]))}: abre la mano` : `Siguen ${esc(yJunto(u.siguen.map(nombreSilla)))}`}</div>`;
    }
    cuerpo = `<div class="ppt-caras" style="flex-wrap:wrap">${caras}</div>${banner}`;
  }else{
    const mia = P.elige[mio], otros = P.quienes.filter(x => x !== mio), faltan = otros.filter(x => !P.elige[x]);
    const u = D.sorteo.pptUlt, empate = u && !u.gana && u.ronda === (P.ronda || 1) - 1;
    cuerpo = `<div class="ppt-contra">Vos contra ${yJunto(otros.map(apodoEntre))}${(P.ronda || 1) > 1 ? ` · ronda ${P.ronda}` : ''}</div>
      ${empate ? `<div class="ppt-banner empate chico">Empate: ${u.quienes.map(x => PPT.JUGADAS[u.elige[x]].icono).join(' ')} — otra vez</div>` : ''}
      ${PPT.ventana.triHtml(mia)}
      <div class="ppt-estado">${mia ? `Elegiste ${PPT.JUGADAS[mia].nombre}. ${faltan.length ? `Esperando a ${esc(yJunto(faltan.map(nombreSilla)))}…` : 'Resolviendo…'}`
        : `Elegí. ${faltan.length ? `${esc(yJunto(faltan.map(nombreSilla)))} todavía no ${faltan.length > 1 ? 'eligieron' : 'eligió'}.` : 'Los demás ya eligieron.'} Nadie ve lo del otro hasta que eligen todos.`}</div>`;
  }
  f.innerHTML = `<div class="ppt-caja">${cab}${cuerpo}</div>`;
}
// 📣 Cada fase se anuncia en el centro de la mesa (dueño, 2026-12-20): «TIREN SUS DADOS DE 20», «RONDA DE APUESTAS», «A IGUALAR (o arrugar)»…
// `alTocar`: el cartel es también el botón (T3, 2026-12-24).
function cartelFase(t, ms, alTocar){
  const el = $('#cartel-fase'); if(!el) return;
  el.onclick = alTocar ? () => { el.hidden = true; alTocar(); } : null; el.classList.toggle('toca', !!alTocar);
  el.hidden = true; void el.offsetWidth; el.textContent = t; el.style.animationDuration = (ms || 2200) + 'ms'; el.hidden = false;
  clearTimeout(cartelFase.t); cartelFase.t = setTimeout(() => { el.hidden = true; }, (ms || 2200) + 100);
}
// Quién ya tuvo turno en esta ronda de apuestas: si la vuelta vuelve a uno de ellos porque alguien subió, es «a igualar».
let rondaClave = '', rondaHablaron = new Set(), igualarVisto = '';
function cartelDeFase(antes, D){
  const tiroN = x => (x.tiro || {}).n || 0, meToca = D.fase === 'apuesta' && D.sillas[D.turno] && esMia(D.sillas[D.turno].id);
  const pide = tirarCentro(true); if(pide && pide.txt) return;   // al que tiene que tirar se lo dice el suyo (`pintarTirarCentro`)
  if(D.fase === 'sorteo' && antes.fase !== 'sorteo') return cartelFase('¿QUIÉN ABRE? TIREN EL D20');
  if(D.fase === 'apuesta' && D.esperaTiro && (!antes.esperaTiro || tiroN(D) !== tiroN(antes))) return cartelFase(`TIREN SUS DADOS DE ${TC.CARAS[(D.tiro || {}).copa || 0]}`);
  if(D.fase === 'fin' && antes.fase !== 'fin'){ if(D.mostrar) cartelFase('¡A MOSTRAR LOS DADOS!', 1300); return; }
  if(D.fase !== 'apuesta' || D.esperaTiro || D.turno < 0) return;
  const clave = D.mano + '|' + D.copa;
  if(clave !== rondaClave || antes.esperaTiro || antes.fase !== 'apuesta'){
    rondaClave = clave; rondaHablaron = new Set([D.turno]); igualarVisto = '';
    return cartelFase('RONDA DE APUESTAS' + (meToca ? ' · ¡TE TOCA!' : ''));
  }
  if(D.turno === antes.turno) return;
  if(rondaHablaron.has(D.turno) && D.apuesta > 0 && igualarVisto !== clave + '|' + D.apuesta){
    igualarVisto = clave + '|' + D.apuesta;
    cartelFase((meToca ? '¡TE TOCA! ' : '') + 'A IGUALAR (o arrugar)');
  } else if(meToca) cartelFase('¡TE TOCA!', 1700);
  rondaHablaron.add(D.turno);
}
const col = () => fbDb.collection(fbRutaCampana('momentos'));
// ⏱ El reloj de la mesa (T5, 2026-12-24): el navegador frena los `setTimeout` de una pestaña que no se está mirando (hasta uno por minuto), y con el GM
// en el mapa los parroquianos quedaban colgados. Un Worker no se frena. Si no se puede crear, `setTimeout` como siempre.
const reloj = (() => {
  const espera = new Map(); let n = 0, w = null;
  const suena = i => { const e = espera.get(i); if(!e) return; espera.delete(i); clearTimeout(e.t); e.fn(); };
  try{
    w = new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data.i),e.data.ms)'], {type: 'text/javascript'})));
    w.onmessage = e => suena(e.data);
    w.onerror = () => { w = null; };
  }catch(_){ w = null; }
  return {
    // (el setTimeout de respaldo va un poco después: el que llega primero, gana)
    en(fn, ms){ const i = ++n; espera.set(i, {fn, t: setTimeout(() => suena(i), w ? ms + 400 : ms)}); if(w) w.postMessage({i, ms}); return i; },
    no(i){ const e = espera.get(i); if(e){ clearTimeout(e.t); espera.delete(i); } },
  };
})();
const dormir = ms => new Promise(r => reloj.en(r, ms));

// ---------- Arranque ----------
// ?practica=1: la práctica del ajedrez sola, desde la página de inicio (dueño, 2026-12-27: «sin necesidad de ser parte de una partida»). Ni lee ni escribe en Firebase: no gasta cuota.
const SUELTA = new URLSearchParams(location.search).get('practica') === '1';
// ?duelo=nuevo | <uid>: el ajedrez como juego aparte (dueño, 2026-12-26: «que se pueda jugar un duelo sin tener un personaje, directamente desde el home»). Cada cuenta tiene su sala: una «partida» escondida, `duelo-<uid>`
// (las listas la saltean), donde entra cualquiera con el enlace: se sienta con su nombre, sin personaje ni GM y siempre amistoso. Es la misma mesa de siempre (`momentos`), así que no hacen falta reglas de Firebase nuevas.
// El sitio propio del ajedrez (dueño, 2026-12-30: «en su propio sitio, y que sea sin login»): esta misma pantalla, con ajedrez/sesion.js en lugar de comun/sesion.js. Una sala por código (`?sala=nuevo | <código>`), sin registro.
const SITIO = window.AJ_SITIO || null, INICIO = SITIO ? SITIO.inicio : '../index.html', AJ_NOMBRE = SITIO ? SITIO.nombre : 'Ajedrez Pintoísta';
const DUELO = SUELTA ? '' : new URLSearchParams(location.search).get(SITIO ? 'sala' : 'duelo') || '';
let dueloDe = '', dueloEntro = false;
const dueloSilla = () => TC.silla({tipo: 'pj', uid: yo, n: fbMiembro.nombre, f: 0});
const dueloEnlace = () => SITIO ? SITIO.enlace(dueloDe) : new URL('taberna.html?duelo=' + encodeURIComponent(dueloDe), location.href).href;
async function dueloEntrar(){
  if(!fbIniciar()) return 'sin-firebase';
  let u; try{ u = await fbEsperarUsuario(); }catch(e){ console.error(e); return 'sin-firebase'; }
  if(!fbCuentaConfirmada(u)){ location.replace('../index.html?duelo=' + encodeURIComponent(DUELO)); return 'redirigiendo'; }
  if(!SITIO) try{ if(!(await u.getIdTokenResult()).claims.email_verified) await u.getIdToken(true); }catch(e){}
  dueloDe = DUELO === 'nuevo' ? SITIO ? SITIO.codigo() : u.uid : DUELO.replace(/[^\w-]/g, ''); FB_CAMPANA = (SITIO ? '' : 'duelo-') + dueloDe;
  const mia = SITIO ? DUELO === 'nuevo' : dueloDe === u.uid, no = t => { if(SITIO) document.body.classList.add('aviso'); $('#panel').innerHTML = `<h2>♟️ ${AJ_NOMBRE}</h2><p>${t}</p><p><a href="${INICIO}">Volver al inicio</a></p>`; ponerLado(true); return 'no'; };
  try{
    const sala = fbDb.doc(fbRutaCampana()), [s, m] = await Promise.all([sala.get(), sala.collection('miembros').doc(u.uid).get()]);
    if(!s.exists && !mia) return no(SITIO ? 'Esa partida ya no está. Pedile el enlace de nuevo a quien te invitó, o armá una vos.' : 'Ese duelo no existe. Pedile el enlace de nuevo a quien te invitó.');
    if(m.exists && s.exists) fbMiembro = m.data();
    else {
      let n = ''; try{ n = localStorage.getItem('dueloNombre') || ''; }catch(_){}
      n = n || String(u.displayName || '').split(' ')[0];
      if(!SITIO || !n) n = await Confirmar.texto('Así te va a ver el otro.', {titulo: '¿Cómo te llamás?', icono: '♟️', valor: n, si: 'Entrar', no: 'Volver', max: 30});
      if(!n){ location.replace(INICIO); return 'redirigiendo'; }
      try{ localStorage.setItem('dueloNombre', n); }catch(_){}
      const creado = firebase.firestore.FieldValue.serverTimestamp(), lote = fbDb.batch();
      if(mia) lote.set(sala, SITIO ? {creador: u.uid, creado} : {nombre: 'Duelos de ajedrez', gmUid: u.uid, gmNombre: n, creado});
      lote.set(sala.collection('miembros').doc(u.uid), {nombre: n, gm: mia, creado}); await lote.commit();
      fbMiembro = {nombre: n};
    }
  }catch(e){ console.error(e); return no(esc(porQueNo(e, 'No se pudo entrar al duelo'))); }
  if(SITIO){ SITIO.recordar(dueloDe); if(mia) SITIO.barrer(dueloDe); }
  history.replaceState(history.state, '', (SITIO ? '?sala=' : '?duelo=') + encodeURIComponent(dueloDe));   // (recargar no vuelve a empezar otro)
  document.title = AJ_NOMBRE; return 'ok';
}
// La primera vez que llega la mesa: el que invita abre una (o vuelve a la que tenía); el invitado se sienta solo, si hay lugar.
async function dueloLlega(){
  if(dueloEntro || !D && DUELO !== 'nuevo') return; dueloEntro = true;
  if(DUELO === 'nuevo' && D){
    const otros = D.sillas.filter(s => s.uid !== yo && !s.sale).map(s => s.n);
    if(otros.length){
      const v = await Confirmar.elegir(`Quedó abierta la mesa con ${yJunto(otros)}.`, {titulo: '¿Qué hacemos?', icono: '♟️', no: 'Volver a esa mesa', opciones: [{valor: 'otra', texto: 'Empezar de cero', detalle: 'Esa se cierra, y el enlace sirve para invitar a otra persona.'}]});
      if(v === 'otra' && mesaDoc){ const ref = mesaDoc.ref; try{ await ref.update({estado: 'cerrada'}); }catch(e){ return toast(porQueNo(e, 'No se pudo cerrar')); } return dueloAbrir(true); }
    }
  }
  if(!D) return DUELO === 'nuevo' ? dueloAbrir() : 0;
  if(!mios().length && !TC.enJuego(D) && !(AJ.modo(D) === 'duelo' && D.sillas.filter(s => !s.sale).length >= 2)) return ajSentarme('');
}
async function dueloAbrir(igual){
  if(mesaDoc && !igual) return;
  const M = {...AJ.mesaNueva({ajMapa: mapaNuevo(), ajModo: SITIO ? 'equipos' : 'duelo', ajPlata: false, ajAbre: yo, ...(SITIO ? {ajReloj: false} : {})}), ver: TABERNA_VER}; AJ.sentar(M, dueloSilla());
  try{ await col().add({tipo: 'taberna', icono: '♟️', titulo: juegoNombre('ajedrez'), estado: 'abierta', resultado: 'Mesa abierta', datos: M, creadoPor: yo, creado: firebase.firestore.FieldValue.serverTimestamp()}); }
  catch(e){ console.error(e); toast(porQueNo(e, 'No se pudo abrir la mesa')); }
}
const dueloInvitaHtml = () => `<div class="aj-invita"><b>📨 Invitá a alguien</b><span>Mandale el enlace: ${SITIO ? 'lo toca y ya está en la mesa, sin registrarse. Si no entra nadie, juega la compu.' : 'entra con su cuenta y se sienta solo.'}</span><div class="botones"><button type="button" class="prin" data-aj-invita="wa">Mandar por WhatsApp</button><button type="button" data-aj-invita="copia">🔗 Copiar el enlace</button></div></div>`;
async function dueloInvita(como){
  const url = dueloEnlace();
  if(como === 'wa') return void window.open('https://wa.me/?text=' + encodeURIComponent((AJ.modo(D) === 'equipos' && !(SITIO && AJ.eqMesa(D) === 2) ? `Vení a jugar a${SITIO ? '' : 'l'} ${AJ_NOMBRE} ♟️ ` : `Te desafío a un duelo de ${AJ_NOMBRE} ♟️ `) + url), '_blank', 'noopener');
  try{ await navigator.clipboard.writeText(url); toast('🔗 Enlace copiado.'); }catch(_){ await Confirmar.texto('Copialo de acá:', {titulo: 'El enlace', icono: '🔗', valor: url, max: 300, no: 'Cerrar'}); }
}
(async function iniciar(){
  const r = await (SUELTA ? 'ok' : DUELO ? dueloEntrar() : fbEntrarAPartida());
  if(r !== 'ok'){ if(r === 'sin-firebase') $('#panel').innerHTML = SITIO ? `<h2>♟️ ${AJ_NOMBRE}</h2><p>No se pudo conectar. Fijate si tenés internet y probá de nuevo; mientras tanto, contra la compu se puede jugar igual.</p><p><a href="?practica=1">🤖 Jugar contra la compu</a> · <a href="${INICIO}">Volver al inicio</a></p>` : '<p>No se pudo conectar con Firebase.</p>'; if(SITIO){ ponerLado(true); document.body.classList.add('aviso'); } return; }
  if(SUELTA) yo = 'yo'; else { soyGM = !DUELO && !!fbMiembro.gm; yo = fbUsuario.uid; }
  if(SUELTA || DUELO) $('.cabecera h1').textContent = '♟️ ' + AJ_NOMBRE;
  pintarSub();
  // Las personalidades, a la vista de todos (dueño, 2026-12-20): la actitud general, sin los detalles de cuándo se retira o cuánto sube.
  // El tabernero ve además cómo juega cada una en detalle (dueño, 2026-12-20: «donde el GM pueda repasar más en detalle cada una»).
  if(soyGM){ $('#reglas-pers-gm').hidden = false; $('#reglas-pers-gm ul').innerHTML = Object.values(TC.PERSONAS).map(P => `<li><b>${P.icono} ${esc(P.nombre)}</b>: ${glos(esc(P.desc))}</li>`).join(''); }
  $('#reglas-pers').innerHTML = Object.values(TC.PERSONAS).map(P => `<li><b>${P.icono} ${esc(P.nombre)}</b>: ${glos(esc(P.actitud))}</li>`).join('');
  $('#btn-reglas').onclick = () => abrirReglas(false);
  $('#btn-panel').onclick = () => ponerLado(true);
  $('#btn-plegar').onclick = () => ponerLado(false);
  $('#lado').addEventListener('transitionend', ev => { if(ev.target.id === 'lado') reacomodarSala(); });
  $('#btn-cronica').onclick = () => { const c = $('#cronica'); c.hidden = !c.hidden; $('#btn-cronica').classList.toggle('abierto', !c.hidden); pintarCronica(); };
  ponerLado(ladoGuardado());
  $('#btn-reglas-cerrar').onclick = $('#btn-reglas-x').onclick = () => { $('#velo-reglas').hidden = true; };
  $('#velo-reglas').onclick = ev => { if(ev.target.id === 'velo-reglas') $('#velo-reglas').hidden = true; };
  document.addEventListener('keydown', ev => { if(ev.key === 'Escape') $('#velo-reglas').hidden = true; });
  if(SUELTA){ document.title = SITIO ? AJ_NOMBRE : 'Practicar ajedrez'; document.body.classList.add('suelta'); if(ajGuia.PIDE) ajGuia.abrir(); else abrirPractica(); }
  else { if(!DUELO) fbDb.collection(fbRutaCampana('fichas')).where('duenoUid', '==', yo).onSnapshot(snap => {
    misFichas = snap.docs.map(d => ({id: d.id, nombre: (d.data() || {}).nombre || 'Personaje'})).sort((a, b) => a.nombre.localeCompare(b.nombre));
    pintarPanel();
  }, () => {});
  col().where('tipo', '==', 'taberna').onSnapshot(snap => {
    const docs = snap.docs.map(d => ({id: d.id, ref: d.ref, data: d.data() || {}}));
    barrerCerradas(soyGM ? docs : docs.filter(d => d.data.creadoPor === yo));   // (cada uno puede borrar las que creó)
    const abiertas = docs.filter(d => d.data.estado !== 'cerrada' && d.data.datos)
      .sort((a, b) => ms(b.data.creado) - ms(a.data.creado));
    if(mesaDoc && mesaDoc.local){ const hay = mesaReal; mesaReal = abiertas[0] || null; if(mesaReal && !hay) toast('🍺 Abrieron una mesa. Salí de la práctica para verla.'); return pintarPanel(); }
    llegoMesa(abiertas[0] || null); if(DUELO) dueloLlega();
  }, err => { console.error(err); $('#panel').innerHTML = '<p>No se pudo leer la mesa.</p>'; }); }
  (function tic(){ try{ if(soyGM) anfitrion(); else ajAnfitrion(); }catch(e){ console.error(e); } reloj.en(tic, 2500); })();
  setInterval(gestosSueltos, 1000);
})();
const ms = t => t && t.toMillis ? t.toMillis() : Date.now() + 1e9;   // (lo recién creado, sin hora del servidor todavía, es lo más nuevo)

// Una pantalla abierta con la versión anterior se pone al día sola (dueño, 2026-12-27: «en una cuenta se ve así y en la otra asá»), una vez por versión. En plena partida no: ahí avisa.
function avisarVersion(v, M){
  if(!(num(v) > TABERNA_VER) || $('#aviso-version')) return;
  if(!(mesaDoc && mesaDoc.local) && !(M && TC.enJuego(M) && !AJ.armando(M))){ let ya = '1'; try{ ya = sessionStorage.getItem('tabernaAlDia'); sessionStorage.setItem('tabernaAlDia', String(v)); }catch(_){ ya = String(v); } if(ya !== String(v)) return location.reload(); }
  cartelVersion();
}
function cartelVersion(){
  if($('#aviso-version')) return;
  // Un botón al lado de la Crónica (dueño, 2026-12-27: el cartel tapaba el encabezado del juego). La práctica no se guarda: antes de recargar, pregunta.
  const el = document.createElement('button');
  el.id = 'aviso-version'; el.type = 'button'; el.className = 'cajon-btn'; el.textContent = '🔄 Versión nueva'; el.title = 'Hay una versión nueva de la taberna: tocá para recargar la página';
  el.onclick = async () => { if(mesaDoc && mesaDoc.local && TC.enJuego(D) && !AJ.armando(D) && !(await Confirmar.preguntar('Para usar la versión nueva hay que recargar, y la partida de práctica se pierde. También podés terminarla y recargar después.', {titulo: 'Versión nueva', si: 'Recargar'}))) return; location.reload(); };
  $('#btn-cronica').before(el);
}
// ¿Se publicó algo más nuevo que lo que está abierto? (dueño, 2026-12-26: en el teléfono seguía la versión vieja, aun cerrando Chrome: al reabrir la pestaña usa la copia guardada.) Se mira al abrir y al volver a la pestaña:
// se pide la página de verdad (y con eso se renueva la copia guardada) y se compara la marca `?v=` de este archivo. Recién abierta se recarga sola, una vez por versión; con algo empezado, avisa.
const MARCA = t => (/taberna\.js\?v=([\w.-]+)/.exec(t) || [])[1] || '';
let miradoVer = 0;
async function mirarVersion(alAbrir){
  if(!location.protocol.startsWith('http') || Date.now() - miradoVer < 60000) return; miradoVer = Date.now();
  try{
    const r = await fetch(location.href.split('#')[0], {cache: 'reload'}); if(!r.ok) return;
    const nueva = MARCA(await r.text()), mia = MARCA([...document.scripts].map(s => s.src).join(' ')); if(!nueva || !mia || nueva === mia) return;
    let ya = nueva; try{ ya = sessionStorage.getItem('tabernaMarca'); sessionStorage.setItem('tabernaMarca', nueva); }catch(_){}
    if(alAbrir && ya !== nueva && !(D && TC.enJuego(D) && !AJ.armando(D))) location.reload(); else cartelVersion();
  }catch(_){}   // (sin internet: sigue con lo que hay)
}
mirarVersion(true);
document.addEventListener('visibilitychange', () => { if(!document.hidden) mirarVersion(false); });
addEventListener('pageshow', ev => { if(ev.persisted) mirarVersion(false); });
// 🤖 La práctica del ajedrez (T16, 2026-12-26): una mesa que vive solo en esta pantalla (`mesaDoc.local`), sin Firebase: no ocupa la mesa de todos. `mesaReal`: la que haya abierta mientras tanto.
let mesaReal = null;
// El mapa que viene marcado al abrir: al azar, y nunca el mismo que la vez anterior en este aparato (dueño, 2026-12-28).
function mapaNuevo(){ let u = ''; try{ u = localStorage.getItem('ajMapaUltimo') || ''; }catch(_){} const m = AJ.mapaAlAzar(u); try{ localStorage.setItem('ajMapaUltimo', m); }catch(_){} return m; }
function cambiarDeMesa(doc){ D = null; ajVisto = null; ajSel = null; ajPPT.visto = ''; ajPPT.u = null; ajTurno = ''; ajAvispon = -1; ajPone = ''; celebrando = celebrada = -1; llegoMesa(doc); }
function abrirPractica(){
  if(mesaDoc && mesaDoc.local) return; mesaReal = mesaDoc;
  const M = {...AJ.mesaNueva({ajMapa: mapaNuevo(), ajModo: 'practica', ajPlata: false, ajReloj: false, log: ['Una partida de práctica contra la compu.']}), ver: TABERNA_VER};
  AJ.sentar(M, TC.silla({tipo: 'pj', uid: yo, n: (misFichas[0] || {}).nombre || 'Vos', f: 0})); AJ.nuevaMano(M);
  cambiarDeMesa({id: 'practica', local: true, data: {datos: M, creadoPor: yo}});
}
async function salirPractica(){
  if(!mesaDoc || !mesaDoc.local) return;
  if(TC.enJuego(D) && !AJ.armando(D) && !ajGuia.va() && !(await Confirmar.preguntar('La partida de práctica se pierde.', {titulo: 'Salir de la práctica', si: 'Salir'}))) return;
  if(SUELTA) return location.assign(INICIO);
  if(mesaDoc && mesaDoc.local) cambiarDeMesa(mesaReal);
}
// ---------- Llega la mesa ----------
function llegoMesa(doc){
  mesaDoc = doc;
  avisarVersion(doc && doc.data.datos && doc.data.datos.ver, doc && doc.data.datos);
  const nuevo = doc ? JSON.parse(JSON.stringify(doc.data.datos)) : null;
  const antes = D;
  D = nuevo; AJ = Ajedrez.de(D);
  if(!D){ visto = null; if(!ajCorre) anim = null; logMostrado = []; ajModo(); pintar(); gestosDeTurno(); return; }
  if(ajEs()) return ajLlego(antes);   // ♟️ (el ajedrez tiene su tablero y sus animaciones)
  ajModo();
  // Los tics nuevos de los parroquianos (líneas «💬 …» que no estaban) van como globo sobre su silla.
  if(antes && D.fase === 'apertura' && antes.fase !== 'apertura') cartel(`👑 ${nombreSilla(D.abre)} abre la mano`);
  else if(antes && D.sorteo && D.sorteo.ppt && !(antes.sorteo && antes.sorteo.ppt)) cartel('¡Empate! Piedra, papel o tijera');
  if(antes && !saEs()) cartelDeFase(antes, D);
  const saDibuja = saLlego(antes);   // 🤥 (Sanata: sus carteles y sus dados)
  { const u = D.sorteo && D.sorteo.pptUlt, clave = u ? D.mano + '|' + u.n : '';   // ✊ una ronda de piedra, papel o tijera recién resuelta
    if(u && clave !== pptVisto){ if(antes) revelarPPT(u); pptVisto = clave; } }
  if(antes) animarJugadas(antes, D);
  if(antes) animarPillos(antes, D);
  if(antes) despedirSillas(antes, D);
  if(D.manaEv && D.manaEv.n > manaVista){
    if(antes){ mostrarMana(D.manaEv); if(D.manaEv.ok === false && D.manaEv.a) marcarAsiento(D.manaEv.a, 'retira', '🚨 ¡Lo pescaron!', 2600); }
    manaVista = D.manaEv.n;
  }
  if(antes && Array.isArray(D.tics)) D.tics.forEach(t => { if(t && t.n > ((antes.ticN) || 0)){ globo(t.id, t.txt); gesto(t.id, t.txt); } });
  if(saDibuja) return;
  if(!visto){ visto = {mano: D.mano, n: (D.tiro || {}).n || 0, copa: D.copa}; logMostrado = D.log || []; if(D.fase === 'fin') celebrada = celebrando = D.mano; pintar(); return; }
  const n = (D.tiro || {}).n || 0;
  if(n > visto.n && D.mano > 0 && !anim){
    const desde = D.mano !== visto.mano ? 0 : visto.copa + 1, hasta = (D.tiro || {}).copa || 0;
    visto = {mano: D.mano, n, copa: hasta};
    if(desde <= hasta && !(D.tiro || {}).aMano){ animarCopas(desde, hasta); return; }
  }
  if(!anim){ visto = {mano: D.mano, n, copa: (D.tiro || {}).copa || 0}; logMostrado = D.log || []; }
  pintar();
  gestosDeTurno();
  if(soyGM) reloj.en(anfitrion, 0);   // en el momento: el tic de 2,5 s queda de respaldo (T5)
}
// Cada gesto de un parroquiano, además del globo, se ve en su asiento: un dibujito que salta y el asiento que se mueve.
const GESTOS = [[/bostez/i, '🥱', 'lento'], [/reloj/i, '⌚', 'lento'], [/vino/i, '🍷', 'lento'], [/tamborilea|golpetear/i, '🥁', 'tiembla'],
  [/hipa/i, '🥴', 'tambalea'], [/jarra/i, '🍺', 'tambalea'], [/canta/i, '🎶', 'salta'], [/abraza/i, '🤗', 'salta'], [/ríe|ronda/i, '😆', 'salta'],
  [/putea/i, '🤬', 'tiembla'], [/suspira/i, '😮‍💨', 'lento'], [/puerta/i, '🚪', 'lento'], [/frota/i, '🤲', 'salta'], [/besa/i, '😘', 'salta'],
  [/racha|mía/i, '🔥', 'salta'], [/vuelta/i, '🤞', 'tiembla'], [/sonríe/i, '😏', 'lento'], [/moneda/i, '🪙', 'salta'], [/ceño/i, '😠', 'tiembla'],
  [/acomoda/i, '😌', 'lento'], [/suerte/i, '🙄', 'tiembla'], [/mirás/i, '😠', 'tiembla'], [/pescaron/i, '🚨', 'tiembla'], [/ofende/i, '😤', 'tiembla'],
  [/acuerdo/i, '🥴', 'tambalea'], [/tiene un/i, '🗣', 'salta'], [/pillo/i, '🦊', 'tiembla']];
const gestos = new Map();   // id de silla → {ico, mov, t0, hasta}
function gesto(id, txt, ico, mov){
  const g = ico ? [null, ico, mov || 'lento'] : GESTOS.find(([re]) => re.test(txt)) || [null, '💬', 'salta'];
  gestos.set(id, {ico: g[1], mov: g[2], t0: Date.now(), hasta: Date.now() + 1800});
  setTimeout(() => { const e = gestos.get(id); if(e && e.hasta <= Date.now()){ gestos.delete(id); pintarSala(); } }, 1850);
}

// 🤏 Los gestos sueltos de los parroquianos, también fuera de su turno (dueño, 2026-12-20; `TC.gestoLibre`): cada pantalla mira la franja de
// 5 s y, si a alguno le toca, muestra el gesto (sin palabras, sin pasar a la crónica). No mientras le toca a él, ni con una animación
// o un globo suyo todavía a la vista.
let gestoSlot = -1;
// 🤔 Al empezar a pensar, siempre hace algo, una vez (T5, dueño, 2026-12-24/25; `TC.gestosPensando`), también si lo maneja el GM a mano.
let piensaClave = '', piensaReloj = 0;
function gestosDeTurno(){
  const i = !D ? -1 : D.fase === 'apertura' ? D.sillas.findIndex(s => s.id === D.abre) : D.fase === 'apuesta' && !D.esperaTiro ? D.turno : -1;
  const s = i >= 0 ? D.sillas[i] : null, clave = s && s.tipo === 'parro' ? `${mesaDoc ? mesaDoc.id : ''}:${D.fase}:${D.mano}:${D.paso}:${i}` : '';
  if(clave === piensaClave) return;
  piensaClave = clave; reloj.no(piensaReloj);
  if(!clave) return;
  const l = TC.gestosPensando(D, i, 1), t0 = Date.now();
  const seguir = k => { if(k < l.length) piensaReloj = reloj.en(() => {
    if(piensaClave !== clave) return;
    if(!anim && !document.hidden){ globo(s.id, l[k].txt); gesto(s.id, l[k].txt, l[k].ico, l[k].mov); pintarSala(); }
    seguir(k + 1);
  }, Math.max(0, l[k].ms - (Date.now() - t0))); };
  seguir(0);
}
function gestosSueltos(){
  const slot = Math.floor(Date.now() / TC.GESTO_SLOT_MS);
  if(slot === gestoSlot) return;
  gestoSlot = slot;
  if(!D || anim || document.hidden || $('#sala').classList.contains('mezclando')) return;
  let algo = false;
  D.sillas.forEach((s, i) => {
    if(s.tipo !== 'parro' || s.sale || (D.fase === 'apuesta' && D.turno === i)) return;
    const g0 = globos.get(s.id); if(g0 && g0.hasta > Date.now()) return;
    const g = TC.gestoLibre(s, slot, D, i);
    if(!g) return;
    globo(s.id, g.txt); gesto(s.id, g.txt, g.ico, g.mov); algo = true;
  });
  if(algo) pintarSala();
}

// En el globo, lo que dice va sin su nombre (dueño, 2026-12-20: «ya se entiende que es ella»): «Fulano: «¡…!»» → «¡…!». En la crónica sigue con nombre.
// Dos clases de globo (dueño, 2026-12-20): 💬 lo que dice (globo de diálogo, con colita) y ✋ lo que hace (acotación en cursiva, sin colita).
// → {txt, tipo: 'dice' | 'hace'}. En los dos va sin el nombre: ya se ve en la tarjeta.
function textoGlobo(id, txt, nombre){
  const n = nombre || nombreSilla(id), t = String(txt || '');
  if(n && t.startsWith(n + ':')){
    const r = t.slice(n.length + 1).trim(), m = r.match(/^«(.*)»\.?$/);
    return {txt: m ? m[1] : r, tipo: 'dice'};
  }
  if(/«.*»/.test(t)) return {txt: t, tipo: 'dice'};
  if(n && t.startsWith(n + ' ')) return {txt: t.slice(n.length + 1), tipo: 'hace'};
  return {txt: t, tipo: 'hace'};
}
// El botón de atrás del teléfono (dueño, 2026-12-26: «me saca del menú al menú principal»): primero cierra lo que esté abierto; en la práctica, pregunta antes de salir. Recién si no hay nada, se va.
// Funciona con un paso de más en el historial, que se pone al tocar algo (los navegadores ignoran los que se ponen sin que nadie toque).
function cierraLoDeArriba(){
  const m = $('#menu-sitio');
  if(document.querySelector('.cfj-fondo')) document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  else if(m && !m.hidden) $('#menu-sitio-boton').click();
  else if(plataAbierta) plataAbierta.cerrar();
  else if(!$('#velo-reglas').hidden) $('#velo-reglas').hidden = true;
  else if(!$('#cronica').hidden) $('#btn-cronica').click();
  else if(ajExp) ajQueEs(false);
  else if(!$('#aj-vol').hidden) MusicaAjedrez.menu(false);
  else if(!$('#aj-cam-caja').hidden) ajCamara(false);
  else if(!$('#aj-teclas-caja').hidden) ajTeclas(false);
  else if(ajCel() && document.body.classList.contains('con-ajedrez') && !document.body.classList.contains('sin-lado')) ponerLado(false);
  else return false;
  return true;
}
const pasoDeMas = () => { if(!(history.state && history.state.taberna)) history.pushState({taberna: 1}, ''); };
document.addEventListener('click', () => setTimeout(pasoDeMas));
addEventListener('popstate', () => {
  if(history.state && history.state.taberna) return;
  if(cierraLoDeArriba()) return pasoDeMas();
  if(mesaDoc && mesaDoc.local){ pasoDeMas(); return salirPractica(); }
  history.back();
});
// El «?» de arriba abre todas las reglas; el de la tarjeta de un parroquiano, solo «🎭 Los parroquianos» (dueño, 2026-12-20: «que esté bien a mano»).
function abrirReglas(soloPers, juego){
  const j = soloPers ? '' : (juego || (D && D.juego)), sa = j === 'sanata', aj = j === 'ajedrez';
  $('#reglas-sanata').hidden = !sa; $('#reglas-aj').hidden = !aj; $('#reglas-tc').hidden = sa || aj;
  $('.caja-reglas').classList.toggle('solo-pers', !!soloPers);
  $('#velo-reglas').hidden = false;
  $('.caja-reglas').scrollTop = 0;
}
function globo(id, txt0){
  const {txt, tipo} = textoGlobo(id, txt0);
  globos.set(id, {txt, tipo, t0: Date.now(), hasta: Date.now() + 5000});
  setTimeout(() => { const g = globos.get(id); if(g && g.hasta <= Date.now()) { globos.delete(id); pintarSala(); } }, 5100);
}

// 🦊 Cuando se apaga una luz del pillómetro en negativo (dueño, 2026-12-20: «alguna animación que llame la atención, algún cartelito»):
// en el propio (el del costado) la luz que se apaga parpadea y sale un cartelito al lado; en un parroquiano, sale el cartelito sobre la tarjeta.
let pilloAlivio = null;         // el propio: {k (la luz que se apaga), v (cómo quedó), hasta}
function animarPillos(A, B){
  if(sinMovimiento()) return;
  B.sillas.forEach(b => {
    const a = A.sillas.find(x => x.id === b.id);
    if(!a) return;
    const va = a.pillo || 0, vb = b.pillo || 0;
    if(!(va < 0 && vb > va && vb <= 0)) return;
    const hasta = Date.now() + 3200;
    if(b.tipo === 'pj' && b.uid === yo){
      pilloAlivio = {k: va, v: vb, hasta};
      const el = $('#pillometro'); if(el) delete el.dataset.v;   // que se vuelva a dibujar
      setTimeout(() => { if(pilloAlivio && pilloAlivio.hasta <= Date.now()){ pilloAlivio = null; const e = $('#pillometro'); if(e) delete e.dataset.v; pintarPillometro(); } }, 3300);
    } else if(b.tipo === 'parro'){
      marcarAsiento(b.id, 'pillo', vb === 0 ? '😐 Ya se olvidaron de su avivada' : '😅 Se van olvidando de su avivada', 3200);
    }
  });
}

// ---------- Las jugadas, a la vista ----------
function animarJugadas(A, B){
  if(A.mano !== B.mano || A.fase !== 'apuesta' || (B.paso || 0) <= (A.paso || 0)) return;
  const quien = (A.sillas[A.turno] || {}).id;
  let llega = 0;
  B.sillas.forEach(b => {
    const a = A.sillas.find(x => x.id === b.id);
    if(!a) return;
    const dl = (b.total || 0) - (a.total || 0);
    if(dl > 0){ vuelanMonedas(b.id, dl); llega += dl; }
    // 🪙 Lo que juega, en una etiqueta dorada sobre la tarjeta (dueño, 2026-12-20), para todos.
    if(b.fuera && !a.fuera) marcarAsiento(b.id, 'retira', '✖ Se retira', 2200);
    else if(b.id === quien && !b.fuera){
      const debia = Math.max(0, (A.apuesta || 0) - (a.puesto || 0));
      if(dl > debia && dl > 0) marcarAsiento(b.id, 'juega', `⬆ Sube ${dl - debia}`, 2200);
      else if(dl > 0) marcarAsiento(b.id, 'juega', `= Iguala ${dl}`, 2200);
      else marcarAsiento(b.id, 'toc', '✊ toc toc · pasa', 1600);
    }
  });
  if(llega > 0){
    const ahora = Date.now(), desde = rodillo && ahora < rodillo.t0 + rodillo.dur ? rodillo.hasta : pozoVisto(A);
    rodillo = {desde, hasta: pozoVisto(B), t0: ahora + (sinMovimiento() ? 0 : 1400), dur: sinMovimiento() ? 0 : 1300};
    setTimeout(pintarSala, rodillo.t0 - ahora + 10);
    setTimeout(pintarSala, rodillo.t0 - ahora + rodillo.dur + 60);
  }
}
// 👋 Alguien se fue de la mesa (dueño, 2026-12-20): su tarjeta queda un momento (con el globo de despedida, si es un parroquiano que sacó el
// tabernero) y después se va deslizándose hacia afuera de la mesa mientras se desvanece. Es una copia de la tarjeta: la mesa ya no la tiene.
let adiosVisto = 0;
function despedirSillas(A, B){
  const sala = $('#sala'); if(!sala) return;
  const ad = B.adios && B.adios.n > adiosVisto ? B.adios : null;
  if(B.adios) adiosVisto = Math.max(adiosVisto, B.adios.n);
  A.sillas.filter(a => !B.sillas.some(b => b.id === a.id)).forEach(a => {
    const el = sala.querySelector(`.asiento[data-sid="${CSS.escape(a.id)}"]:not(.se-va)`);
    if(!el) return;
    const g = el.cloneNode(true), ang = angDe.get(a.id);
    g.classList.remove('turno', 'gana'); g.classList.add('se-va'); g.removeAttribute('data-sid');
    g.querySelectorAll('button,.globo,.ctl-mover,.ef-txt,.gesto-ico').forEach(x => x.remove());
    const txt = ad && ad.id === a.id ? ad.txt : '';
    if(txt){ const tg = textoGlobo(a.id, txt, a.n), gl = document.createElement('div'); gl.className = 'globo ' + (tg.tipo || 'dice'); gl.textContent = tg.txt; g.appendChild(gl); }
    const dx = Math.cos(ang == null ? Math.PI / 2 : ang) * 160, dy = Math.sin(ang == null ? Math.PI / 2 : ang) * 110;
    g.style.setProperty('--sx', dx + 'px'); g.style.setProperty('--sy', dy + 'px');
    const espera = txt ? 2200 : 300;
    g.style.setProperty('--espera', espera + 'ms');
    if(sinMovimiento()) g.classList.add('quieto');
    sala.appendChild(g);
    setTimeout(() => g.remove(), espera + (sinMovimiento() ? 400 : 1500));
  });
}
function marcarAsiento(id, clase, txt, ms){
  efAsiento.set(id, {clase, txt, t0: Date.now(), hasta: Date.now() + ms});
  setTimeout(() => { const e = efAsiento.get(id); if(e && e.hasta <= Date.now()){ efAsiento.delete(id); pintarSala(); } }, ms + 50);
}
// 🪙 Las monedas pintadas (dueño, 2026-12-20): 8 etapas, de dos monedas a una montaña (taberna/img/monedas-1..8.webp, con su ancho
// natural para que todas las monedas se vean del mismo tamaño). El pozo del centro elige la etapa según cuántas entradas tiene adentro;
// lo que alguien pone usa las chicas (dos monedas si es poco, una pilita si sube fuerte) y el montículo que se lleva el ganador, una del medio.
const ANCHO_MON = [0, 92, 205, 300, 300, 300, 312, 322, 328];
// escala: en px (proporción del tamaño natural); en el pozo va en % del ancho del centro, así acompaña el tamaño de la mesa
// (dueño, 2026-12-20: «mucho más chicas»: la montaña llena ocupa más o menos el cartel del centro).
const imgMonedas = (k, escala, enPct) => `<img class="img-mon" src="img/monedas-${k}.webp" alt="" style="width:${enPct ? (ANCHO_MON[k] / ANCHO_MON[8] * enPct).toFixed(1) + '%' : Math.round(ANCHO_MON[k] * (escala || 1)) + 'px'}">`;
// 🪙 El pozo crece de a poco (dueño, 2026-12-20: «el espacio que te marqué lo deben ocupar cuando el pozo está lleno»): qué parte del ancho
// del pozo lleno ocupa cada etapa (la imagen de cada etapa tiene su propio ancho natural; esto la lleva a este tamaño).
const TAM_POZO = [0, .25, .34, .43, .52, .62, .73, .86, 1];
function etapaPozo(pozo){
  if(!(pozo > 0)) return 0;
  const r = pozo / Math.max(1, (D && D.ante) || 5);
  return [3, 5, 7, 10, 14, 20].filter(t => r >= t).length + 2;   // la de dos monedas queda tapada por el cartel: el pozo arranca en la 2
}
function etapaApuesta(n){
  const r = n / Math.max(1, (D && D.ante) || 5);
  return r >= 6 ? 4 : r >= 3 ? 3 : r > 1.2 ? 2 : 1;
}
function vuelanMonedas(id, n){
  const p = posAsiento.get(id), sala = $('#sala');
  if(!p || !sala || sinMovimiento()) return;
  const el = document.createElement('div');
  el.className = 'vuelan';
  el.innerHTML = `<div class="punado">${imgMonedas(etapaApuesta(n), .5)}</div><b>+${n}</b>`;
  el.style.left = p.x + '%'; el.style.top = p.y + '%';
  sala.appendChild(el);
  const dx = (50 - p.x) / 100 * sala.clientWidth, dy = (50 - p.y) / 100 * sala.clientHeight;
  const a = el.animate([
    {transform: 'translate(-50%,-50%) scale(.6)', opacity: 0},
    {transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1, offset: .15},
    {transform: `translate(calc(-50% + ${dx * .55}px), calc(-50% + ${dy * .55 - 26}px)) scale(1)`, opacity: 1, offset: .55},
    {transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 0}
  ], {duration: 1500, easing: 'ease-in-out'});   // más lento (dueño, 2026-12-20; antes 900)
  a.onfinish = () => el.remove();
}
// El número del pozo: quieto, o girando como un rodillo (cada cifra es una tira de 0 a 9 que corre hasta la nueva).
// Lo robado del pozo con una avivada no se nota hasta contar el pozo al final (lo ven el que robó y el tabernero).
function pozoVisto(X){
  if(!X || X.fase !== 'apuesta' || soyGM) return X ? X.pozo : 0;
  return X.pozo + X.sillas.reduce((a, s) => a + (s.tipo === 'pj' && s.uid === yo ? 0 : (s.robo || 0)), 0);
}
const totalVisto = (s, mio) => s.total + (mio || soyGM ? 0 : (s.robo || 0));
function pozoHtml(){
  const ahora = Date.now(), r = rodillo;
  if(!r || ahora >= r.t0 + r.dur) return `${pozoVisto(D)}`;
  if(ahora < r.t0) return `${r.desde}`;
  const nuevo = String(r.hasta), viejo = String(r.desde).padStart(nuevo.length, ' ');
  const tira = Array.from({length: 30}, (_, k) => `<span>${k % 10}</span>`).join('');
  return `<span class="rodillo">${[...nuevo].map((c, k) => {
    const de = viejo[k] === ' ' ? 0 : Number(viejo[k]), a = 20 + Number(c);
    return `<span class="rueda-num"><span class="tira" style="--de:${de};--a:${a};animation-duration:${r.dur}ms;animation-delay:${r.t0 - ahora}ms">${tira}</span></span>`;
  }).join('')}</span>`;
}

// ---------- El final de la mano: la celebración ----------
// (dueño, 2026-12-18: «un cartel celebratorio GANÓ FULANO, el montículo de oro se arrastra hasta su tarjeta y un +N dorado aparece ahí, y una
// lluvia de monedas»). Cada pantalla la muestra una vez por mano, cuando ya se ven las copas; al abrir la página en una mano terminada, no.
let celebrada = -1, celebrando = -1;   // la mano cuyo pozo ya se entregó en esta pantalla / la que se está celebrando
const pozoEnMesa = () => D.fase === 'fin' ? (celebrada === D.mano ? 0 : (D.pozoFin || 0)) : pozoVisto(D);
function premiosDe(){
  if(Array.isArray(D.premios)) return D.premios;
  return D.sillas.filter(s => s.juega).map(s => ({id: s.id, gana: Math.max(0, s.f - (s.fIni - (s.total || 0)))})).filter(p => p.gana > 0);
}
function celebrarSiToca(){
  if(!D || D.fase !== 'fin' || anim || celebrando === D.mano) return;
  celebrando = D.mano;
  celebrar(D.mano).catch(e => { console.error(e); celebrada = D.mano; pintarSala(); });
}
async function celebrar(mano){
  const sa = saEs();
  await dormir(D.mostrar ? 1100 : 350);   // que se vean las copas levantadas
  if(!D || D.mano !== mano) return;
  const ws = D.ganan.map(i => D.sillas[i]).filter(Boolean), premios = premiosDe();
  const ganoDe = id => (premios.find(p => p.id === id) || {}).gana || 0;
  if(sa && !ws.length) cartelFase(D.sa && D.sa.doble ? '🍺 GANA LA CASA: PIERDEN EL DOBLE' : '🍺 GANA LA CASA', 2600);
  if(sa && ws.length) cartelGana('¡GANÓ EL GRUPO!', 'La casa paga: ' + ws.map(s => `${s.n} +${ganoDe(s.id)}`).join(' · '));
  else if(ws.length) cartelGana(ws.length > 1 ? `¡GANARON ${ws.map(s => s.n.toUpperCase()).join(' Y ')}!` : `¡GANÓ ${ws[0].n.toUpperCase()}!`,
    ws.length > 1 ? `Se reparten el pozo: ${ws.map(s => `${s.n} +${ganoDe(s.id)}`).join(' · ')}` : `Se lleva ${ganoDe(ws[0].id)} monedas`);
  await dormir(sinMovimiento() ? 0 : 700);
  if(!D || D.mano !== mano) return;
  const sala = $('#sala'), pila = sala && sala.querySelector('.monedas');
  const rs = sala.getBoundingClientRect(), rp = pila ? pila.getBoundingClientRect() : null;
  const desde = rp ? {x: rp.left + rp.width / 2 - rs.left, y: rp.top + rp.height / 2 - rs.top} : {x: rs.width / 2, y: rs.height / 2};
  const total = premios.reduce((a, p) => a + p.gana, 0) || 1;
  celebrada = mano; pintarSala();   // el montículo sale del centro…
  const viajes = premios.map(p => {
    const pos = posAsiento.get(p.id);
    if(!pos) return Promise.resolve();
    const a = {x: pos.x / 100 * rs.width, y: pos.y / 100 * rs.height};
    return pilaViaja(sala, desde, a, Math.max(2, Math.round(Math.min(10, Math.ceil((D.pozoFin || total) / 6)) * p.gana / total)))
      .then(() => masOro(sala, a, p.gana, ws.some(s => s.id === p.id)));
  });
  if(ws.length && !sinMovimiento()) setTimeout(lluviaMonedas, 900);
  await Promise.all(viajes);
}
function cartelGana(titulo, sub, mal){   // `mal`: el de «¡Perdiste!» del ajedrez (dueño, 2026-12-29)
  let el = $('#cartel-gana');
  if(!el){ el = document.createElement('div'); el.id = 'cartel-gana'; document.body.appendChild(el); }
  el.className = ''; void el.offsetWidth;
  el.innerHTML = `<div class="cg-brillo"></div><div class="cg-copa">${mal ? '🏳️' : '🏆'}</div><div class="cg-tit">${esc(titulo)}</div><div class="cg-sub">${esc(sub)}</div>`;
  el.className = 'cartel-gana' + (mal ? ' mal' : '');
  clearTimeout(cartelGana.t); cartelGana.t = setTimeout(() => { el.className = ''; }, 3600);
}
// El montículo (unas monedas apiladas) viaja del centro a la tarjeta, en arco.
function pilaViaja(sala, de, a, n){
  if(sinMovimiento()) return Promise.resolve();
  const el = document.createElement('div');
  el.className = 'pila-viaja';
  el.innerHTML = imgMonedas(Math.max(1, Math.min(6, Math.round(n * .7))), .45);
  el.style.left = de.x + 'px'; el.style.top = de.y + 'px';
  sala.appendChild(el);
  const dx = a.x - de.x, dy = a.y - de.y;
  const an = el.animate([
    {transform: 'translate(-50%,-50%) scale(1)'},
    {transform: 'translate(-50%,-50%) scale(1.15)', offset: .12},
    {transform: `translate(calc(-50% + ${dx * .5}px), calc(-50% + ${dy * .5 - 70}px)) scale(1.05)`, offset: .55},
    {transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.8)`, opacity: 1, offset: .92},
    {transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.4)`, opacity: 0}
  ], {duration: 1250, easing: 'cubic-bezier(.45,.05,.35,1)'});
  return new Promise(r => { an.onfinish = () => { el.remove(); r(); }; });
}
// El +N dorado sobre la tarjeta (y la tarjeta que brilla un momento).
function masOro(sala, a, n, grande){
  const el = document.createElement('div');
  el.className = 'mas-oro' + (grande ? ' grande' : '');
  el.textContent = `+${n}`;
  el.style.left = a.x + 'px'; el.style.top = a.y + 'px';
  sala.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}
// Lluvia de monedas sobre toda la pantalla.
function lluviaMonedas(){
  const capa = document.createElement('div');
  capa.className = 'lluvia-oro';
  const n = 46;
  capa.innerHTML = Array.from({length: n}, () => {
    const x = Math.random() * 100, d = 1.6 + Math.random() * 1.6, r = Math.random() * 1.3, t = 16 + Math.random() * 14, g = (Math.random() * 720 - 360) | 0;
    return `<i style="left:${x}%;width:${t}px;height:${t}px;animation-duration:${d}s;animation-delay:${r}s;--giro:${g}deg"></i>`;
  }).join('');
  document.body.appendChild(capa);
  setTimeout(() => capa.remove(), 4500);
}

// ---------- Los dados ----------
const mios = () => D ? D.sillas.map((s, i) => i).filter(i => D.sillas[i].tipo === 'pj' && D.sillas[i].uid === yo) : [];
async function animarCopas(desde, hasta){
  for(let k = desde; k <= hasta; k++){
    anim = {copa: k};
    pintar();
    const ve = D.sillas.map((s, i) => i).filter(i => {
      const s = D.sillas[i];
      return s.juega && s.d[k] != null && (k === 2 || (s.tipo === 'pj' && s.uid === yo));
    });
    await sacudir(D.sillas.filter(s => s.juega && !s.fuera && s.d[k] != null).map(s => s.id), k);
    await rodar(ve.map(i => D.sillas[i].d[k]), TC.CARAS[k], 1300);
    sacudiendo = null;
    const extras = ve.filter(i => D.sillas[i].x[k]);
    if(extras.length){
      anim = {copa: k, casa: true};
      pintar();
      cartel(`¡Invita la casa! ${extras.map(i => D.sillas[i].n).join(', ')}`);
      await dormir(500);
      await rodar(extras.map(i => D.sillas[i].x[k]), TC.CARAS[k], 1100);
    }
  }
  anim = null;
  logMostrado = D.log || [];
  pintar();
}
// 🫨 Antes de rodar, el cubilete se sacude y se levanta (dueño, 2026-12-20: «primero el cubilete tiene que tener una animación breve de ser
// sacudido, y cuando termina… se levanta y ahí aparece el dado 3D»). Cada uno con una sacudida al azar (de lado, en ronda, a los golpes,
// tambaleando o con una pausa) y su propio largo. Sin movimiento, no hay sacudida.
const SACUDIDAS = ['sac-lado', 'sac-ronda', 'sac-golpe', 'sac-tambor', 'sac-pausa'];
let sacudiendo = null;   // {ids: Set, k, fase: 'sacude'|'alza', v: Map id → {clase, ms}, t0}
async function sacudir(ids, k){
  if(!ids.length || sinMovimiento()) return;
  const v = new Map(ids.map(id => [id, {clase: SACUDIDAS[Math.floor(Math.random() * SACUDIDAS.length)], ms: 650 + Math.floor(Math.random() * 750)}]));
  sacudiendo = {ids: new Set(ids), k, fase: 'sacude', v, t0: Date.now()};
  pintar();
  await dormir(Math.max(...[...v.values()].map(o => o.ms)) + 80);
  if(!sacudiendo) return;
  sacudiendo = {...sacudiendo, fase: 'alza', t0: Date.now()};
  pintar();
  await dormir(400);
}
function sacudidaHtml(s, k){
  const z = sacudiendo;
  if(!z || k !== z.k || !z.ids.has(s.id)) return '';
  const d = `--d:-${Date.now() - z.t0}ms`;
  if(z.fase === 'alza') return `<div class="slot se-alza" style="${d}"><div class="cubilete"></div></div>`;
  const o = z.v.get(s.id);
  return `<div class="slot sacude ${o.clase}" style="--sac:${o.ms}ms;${d}"><div class="cubilete"></div></div>`;
}
// Rueda en 3D (si están prendidos los dados de esta pantalla) y espera a que queden quietos; si no, solo una espera.
async function rodar(valores, caras, espera){
  if(!valores.length){ await dormir(espera); return; }
  const usa3d = typeof dadosTirar === 'function' && typeof dadosActivos === 'function' && dadosActivos() && !document.hidden;
  if(!usa3d){ await dormir(espera); return; }
  const v = valores.slice(0, 10);
  const nota = typeof dadosNotacion === 'function' ? dadosNotacion(`${v.length}d${caras}`, v) : null;
  if(!nota){ await dormir(espera); return; }
  try{ await Promise.race([dadosTirar(nota, dadosEstiloDe(undefined), {}), dormir(7000)]); }catch(e){ await dormir(espera); }
  await dormir(450);
}

// ---------- Dibujo ----------
// 🎲 La mezcla de lugares (dueño, 2026-12-19: «las tarjetas mezclándose, cambiándose de lugar, girando en rodillo»): cada tarjeta sale de
// su lugar viejo, da casi dos vueltas alrededor de la mesa girando sobre sí misma y frena en el nuevo, cada una a su ritmo.
const angDe = new Map();
// (dueño, 2026-12-20: «las tarjetas más hacia afuera del borde de la mesa, y los cubiletes más cerca del borde»): las placas sobre el borde
// de afuera y el piso; los cubiletes, pegados al borde del paño, cada grupo sobre su tapete.
const RX0 = 43, VX0 = 27.5;
let RX = RX0, RY = 40.5;   // el óvalo donde se sientan (en % del ancho y del alto de la sala)
let VX = VX0, VY = 23.5;   // y el de sus cubiletes, sobre el paño
// 🖼 La mesa ancha (dueño, 2026-12-20: `img/mesa-ancha.jpg`, 21:9, con piso, banquitos y jarras a los costados). La sala toma todo el alto
// que queda debajo del encabezado y, a lo ancho, entre 16:9 y 21:9 según la pantalla: la imagen cubre la sala y lo que sobra de los
// costados (el piso) se recorta. Como la mesa siempre mide lo mismo respecto del alto, el óvalo de las placas y el de los cubiletes se
// pasan del alto al ancho según la forma que tomó la sala (RX y VX valen eso cuando la sala es 16:9).
function medirSala(){
  const sala = $('#sala'); if(!sala || !sala.parentElement) return false;
  const anchoDisp = sala.parentElement.clientWidth;
  const arriba = sala.getBoundingClientRect().top + window.scrollY;
  const alto = Math.max(380, Math.min(window.innerHeight - arriba - 18, anchoDisp * 9 / 16));
  const ancho = Math.min(anchoDisp, alto * 21 / 9);
  sala.style.width = Math.round(ancho) + 'px'; sala.style.height = Math.round(alto) + 'px';
  const f = (16 / 9) / (ancho / alto), rx = +(RX0 * f).toFixed(2), vx = +(VX0 * f).toFixed(2);
  if(rx === RX && vx === VX) return false;
  RX = rx; VX = vx; return true;
}
function reacomodarSala(){ if(medirSala() && D) pintarSala(); ajustarEscala(); colocarBarras(); }
// 🔍 El menú de cada tarjeta (T9, dueño, 2026-12-25: «al pasar el mouse por encima de cualquiera de las tarjetas se despliegue un menú con la
// información más detallada y clara»). Es uno solo, `#menu-tarjeta`, al costado que menos tape. `menuDe`: la tarjeta que se está mostrando.
let menuDe = '', menuFijo = false, menuReloj = 0, conDedo = false;
let mezclaVista = null, mezclaAnim = null;
// Cuántos lugares tiene la mesa: antes de arrancar, los sentados y uno libre (mínimo 4); arrancada, solo los sentados.
const lugaresMesa = () => D.fase === 'espera' && !D.mano ? Math.min(TC.MAX_SILLAS, Math.max(4, D.sillas.length + 1)) : Math.max(2, D.sillas.length);
function mezclaSiToca(){
  const mz = D && D.mezcla;
  if(!mz){ mezclaVista = 0; return; }
  if(mezclaVista == null){ mezclaVista = mz.n; return; }   // al entrar no se anima lo viejo
  if(mz.n === mezclaVista){ if(mezclaAnim) moverMezcla(); return; }
  mezclaVista = mz.n;
  const n = lugaresMesa(), desde = new Map();
  mz.antes.forEach((id, i) => desde.set(id, Math.PI / 2 + i * 2 * Math.PI / n));
  if(sinMovimiento()) return;
  mezclaAnim = mz.cambio ? {t0: performance.now(), desde, cambio: true, dur: new Map(D.sillas.map(s => [s.id, 850])), vueltas: new Map()}
    : {t0: performance.now(), desde, dur: new Map(D.sillas.map(s => [s.id, 2200 + Math.random() * 900])), vueltas: new Map(D.sillas.map(s => [s.id, 1 + Math.floor(Math.random() * 2)]))};
  requestAnimationFrame(cuadroMezcla);
}
function cuadroMezcla(){ if(!mezclaAnim) return; moverMezcla(); if(mezclaAnim) requestAnimationFrame(cuadroMezcla); }
function moverMezcla(){
  const A = mezclaAnim, ahora = performance.now();
  let vivas = 0;
  document.querySelectorAll('#sala .asiento[data-sid]').forEach(el => {
    const id = el.dataset.sid, fin = angDe.get(id), ini = A.desde.has(id) ? A.desde.get(id) : fin;
    if(fin == null) return;
    const t = Math.min(1, (ahora - A.t0) / A.dur.get(id) || 1);
    if(t < 1) vivas++;
    const e = 1 - Math.pow(1 - t, 3);   // frena al final
    let d = fin - ini; while(d < 0) d += 2 * Math.PI;
    if(A.cambio){   // ◀ ▶: por el camino más corto alrededor de la mesa, levantándose un poco, sin girar
      if(d > Math.PI) d -= 2 * Math.PI;
      const ang = ini + d * e;
      el.style.left = (50 + RX * Math.cos(ang)) + '%'; el.style.top = (50 + RY * Math.sin(ang)) + '%';
      el.style.transform = t < 1 && d ? `translate(-50%,-50%) scale(${1 + .12 * Math.sin(Math.PI * t)})` : '';
      el.style.zIndex = t < 1 && d ? 6 : '';
      return;
    }
    const ang = ini + (d + 2 * Math.PI * (A.vueltas.get(id) || 1)) * e;
    el.style.left = (50 + RX * Math.cos(ang)) + '%'; el.style.top = (50 + RY * Math.sin(ang)) + '%';
    el.style.transform = t < 1 ? `translate(-50%,-50%) rotateY(${(1 - e) * 1080}deg) scale(${1 - .18 * Math.sin(Math.PI * t)})` : '';
    el.style.zIndex = t < 1 ? 5 : '';
  });
  if(!vivas) mezclaAnim = null;
  const sala = $('#sala'); if(sala) sala.classList.toggle('mezclando', !!mezclaAnim);
}
// Si no entran (pantalla baja, muchas sillas, zoom del navegador), las tarjetas se achican lo justo para no pisarse entre sí ni pisar el
// centro de la mesa (dueño, 2026-12-19). Se mide con todo a tamaño real y se busca la escala más grande que deja todo separado.
function ajustarEscala(){
  const sala = $('#sala'); if(!sala) return;
  sala.style.setProperty('--esc', 1);
  const caja = e => { const r = e.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width + 16, h: r.height + 30}; };   // + las ✕ y ◀ ▶ que asoman
  const B = [...sala.querySelectorAll('.asiento:not(.se-va)')].map(caja);
  if(!B.length) return;
  let esc = 1;
  for(let i = 0; i < B.length; i++) for(let j = i + 1; j < B.length; j++){
    const a = B[i], b = B[j];
    esc = Math.min(esc, Math.max(Math.abs(a.x - b.x) / ((a.w + b.w) / 2), Math.abs(a.y - b.y) / ((a.h + b.h) / 2)));
  }
  const c = $('#centro');
  if(c && c.firstElementChild){
    const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    B.forEach(a => { esc = Math.min(esc, Math.max((Math.abs(a.x - cx) - r.width / 2) * 2 / a.w, (Math.abs(a.y - cy) - r.height / 2) * 2 / a.h)); });
  }
  esc = Math.max(.55, Math.min(1, esc));
  sala.style.setProperty('--esc', esc.toFixed(3));
}
window.addEventListener('resize', () => { clearTimeout(ajustarEscala.t); ajustarEscala.t = setTimeout(reacomodarSala, 150); });
// Quién soy, en el encabezado (dueño, 2026-12-19: «en ningún lado de la pantalla dice nombre de usuario ni nombre del personaje»).
function pintarQuienSoy(){
  const el = $('#quien-soy'); if(!el) return;
  const mias = D ? D.sillas.filter(s => s.tipo === 'pj' && s.uid === yo) : [];
  // El nombre del personaje abre su ficha en otra pestaña (dueño, 2026-12-19).
  const fichaUrl = s => `../ficha-personaje/ficha.html?partida=${encodeURIComponent(FB_CAMPANA)}#${encodeURIComponent(s.fichaId)}`;
  const usuario = (fbMiembro && fbMiembro.nombre) || '';
  el.innerHTML = `${usuario ? `<span>👤 ${esc(usuario)}</span>` : ''}${soyGM ? '<span>🍺 Tabernero</span>' : ''}${(SUELTA || DUELO ? [] : mias).map(s => `<a class="pj" href="${esc(fichaUrl(s))}" target="_blank" rel="noopener" title="Abrir la ficha de ${esc(s.n)}">⭐ ${esc(s.n)}</a>`).join('')}${!SUELTA && !soyGM && !mias.length ? '<span class="chico">sin sentarte</span>' : ''}`;
}
// Qué juego se está jugando, en el encabezado.
function pintarSub(){
  const t = SUELTA ? 'Práctica contra la compu.' : DUELO ? SITIO ? 'Entre amigos, cada uno desde su pantalla.' : 'Duelo amistoso, cada uno desde su pantalla.' : `${(fbPartida && fbPartida.nombre) || 'La partida'} · ${!D ? 'Tres copas, Sanata o Ajedrez: el GM elige a qué se juega.' : ajEs() ? `Ajedrez Pintoísta: ${{casa: 'el grupo contra el tabernero', duelo: 'uno contra uno', equipos: `${['', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis'][AJ.eqMesa(D)]} equipos`, practica: 'práctica contra la compu'}[AJ.modo(D)]}.` : saEs() ? 'Sanata: el tabernero dice cuánto sacó. ¿Le creen?' : 'Tres copas: tres dados, tres rondas de apuestas. Gana la suma más alta.'}`;
  if($('#sub').textContent !== t) $('#sub').textContent = t;
}
function pintar(){ if(ajEs()){ pintarSub(); pintarQuienSoy(); ajPintar(); pintarPanel(); pintarGM(); pintarCronica(); return; } pintarSub(); pintarQuienSoy(); pintarSala(); ajustarEscala(); mezclaSiToca(); pintarPanel(); pintarGM(); pintarCronica(); pintarPillometro(); celebrarSiToca(); pintarPPT(); abrirLadoSiMeToca(); }
// 📣 Qué está pasando, arriba de la mesa (dueño, 2026-12-20: «el juego no avanzaba pero no se entendía por qué… en los momentos de espera
// usemos ese espacio para contar lo que está sucediendo»). Una línea, para esta pantalla: a quién se espera y qué falta. Una avivada en curso
// no se cuenta a los demás (es secreta): para ellos, ese jugador «está pensando».
function estadoMesaTxt(){
  if(!D) return '';
  if(saJuega() || (saEs() && anim)) return saEstadoTxt();
  const lista = ids => { const n = ids.map(nombreSilla); return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : n[0] || ''; };
  const parros = s => s.tipo === 'parro';
  if(D.fase === 'espera'){
    const piden = (D.pideMano || []).map(u => (D.sillas.find(x => x.uid === u && x.tipo === 'pj') || {}).id).filter(Boolean);
    return soyGM ? `🍺 Mesa abierta: cuando quieras, repartí la mano${piden.length ? ` (🙋 ${lista(piden)} ${piden.length > 1 ? 'están listos' : 'está listo'})` : ''}`
      : `⏳ Esperando que el tabernero reparta la mano${piden.length ? ` · 🙋 ${lista(piden)} ${piden.length > 1 ? 'están listos' : 'está listo'}` : ''}`;
  }
  if(D.fase === 'sorteo' && D.sorteo){
    const S = D.sorteo;
    if(S.ppt){ const faltan = S.ppt.quienes.filter(id => !(S.ppt.elige || {})[id]); return `✊ Empate para abrir: ${lista(S.ppt.quienes)} juegan piedra, papel o tijera${faltan.length ? ` · falta que elija ${lista(faltan)}` : ''}`; }
    const faltan = S.quienes.filter(id => S.tiros[id] == null);
    const mias = faltan.filter(esMia);
    if(mias.length) return '🎲 ¿Quién abre la mano? Tirá tu d20';
    return faltan.length ? `⏳ ¿Quién abre la mano? Falta que ${faltan.length > 1 ? 'tiren' : 'tire'} el d20: ${lista(faltan)}` : '';
  }
  if(D.fase === 'apertura') return esMia(D.abre) ? '👑 Abrís vos la mano: elegí la entrada en el panel' : `👑 ${nombreSilla(D.abre)} elige la entrada para abrir la mano`;
  if(D.fase === 'apuesta'){
    if(anim) return '🎲 Levantando las copas…';
    const dado = TC.DADO[D.copa], faltan = TC.porTirar(D);
    if(faltan.length){
      const mias = faltan.filter(esMia), otros = faltan.filter(id => !esMia(id));
      if(mias.length) return `🎲 Tirá tu ${dado}: tocá el dado de tu tarjeta${otros.length ? ` · también falta ${lista(otros)}` : ''}`;
      const pjs = otros.filter(id => !parros(D.sillas.find(x => x.id === id)));
      return `⏳ Esperando que ${otros.length > 1 ? 'tiren' : 'tire'} su ${dado}: ${lista(otros)}${soyGM && otros.length > pjs.length ? ' · los parroquianos los tirás vos' : ''}`;
    }
    const s = D.sillas[D.turno];
    if(!s) return '';
    const m = D.maniobra;
    if(m && m.a === s.id && (esMia(s.id) || soyGM)) return esMia(s.id) ? '🫣 Tu avivada: tirá tu d20 contra el del tabernero' : m.tb == null ? `🫣 ${s.n} hace una avivada: tirá el d20 del tabernero` : `🫣 La avivada de ${s.n}: ya tiraste, falta su dado`;
    if(esMia(s.id)) return `👉 Te toca: pasá, igualá, subí o retirate${D.apuesta ? ` (para seguir, ${Math.max(0, D.apuesta - (s.puesto || 0))})` : ''}`;
    return `⏳ Le toca a ${s.n}: ${parros(s) ? 'está pensando…' : 'está decidiendo…'}`;
  }
  if(D.fase === 'fin'){
    if(anim) return '🎲 Levantando las copas…';
    if(!D.liquidada) return soyGM ? '🏆 Mano terminada: pagá la mano en el panel' : '🏆 Mano terminada: esperando que el tabernero pague (el GM tiene que tener la taberna abierta)';
    if(!soyGM && mios().length && !(D.pideMano || []).includes(yo)) return mios().some(i => D.sillas[i].f > 0) ? '🪙 ¿Seguís con la plata que tenés en la mesa o traés más?' : '🪙 Te quedaste sin plata en la mesa';
    const piden = (D.pideMano || []).map(u => (D.sillas.find(x => x.uid === u && x.tipo === 'pj') || {}).id).filter(Boolean);
    return soyGM ? `🍺 Cuando quieras, repartí otra mano${piden.length ? ` (🙋 ${lista(piden)} ${piden.length > 1 ? 'están listos' : 'está listo'})` : ''}`
      : `⏳ Esperando que el tabernero reparta otra mano${piden.length ? ` · 🙋 ${lista(piden)} ${piden.length > 1 ? 'están listos' : 'está listo'}` : ''}`;
  }
  return '';
}
function pintarEstadoMesa(){
  const sala = $('#sala'); if(!sala) return;
  let el = $('#estado-mesa');
  if(!el){ el = document.createElement('div'); el.id = 'estado-mesa'; sala.appendChild(el); }
  const t = estadoMesaTxt();
  if(el.textContent !== t){ el.textContent = t; el.classList.remove('nuevo'); void el.offsetWidth; if(t) el.classList.add('nuevo'); }
  el.hidden = !t;
  // (T6, dueño, 2026-12-25: tocar el aviso también tira el d20 del tabernero)
  const tab = tocaDadoTab() && dadoTabPide !== D.maniobra.n && /tabernero$/.test(t);
  el.classList.toggle('toca', !!tab); el.onclick = tab ? () => tirarD20Tab() : null;
}
// Redibujar un panel sin perder lo que se estaba escribiendo o eligiendo (cada jugada de otro lo vuelve a dibujar).
function conservando(caja, fn){
  const antes = {};
  caja.querySelectorAll('input[id],select[id]').forEach(e => { if(e.dataset.tocado) antes[e.id] = e.value; });
  const foco = document.activeElement && caja.contains(document.activeElement) ? document.activeElement.id : '';
  fn();
  caja.querySelectorAll('input[id],select[id]').forEach(e => {
    if(e.id in antes){ e.value = antes[e.id]; e.dataset.tocado = '1'; if(e.tagName === 'SELECT' && !e.value && e.options.length) e.selectedIndex = 0; }
    e.addEventListener('input', () => { e.dataset.tocado = '1'; });
    e.addEventListener('change', () => { e.dataset.tocado = '1'; });
  });
  if(foco){ const e = document.getElementById(foco); if(e) e.focus(); }
}
// Qué copas se ven ya (la que rueda, todavía no).
const copaVista = () => anim ? anim.copa - 1 : (D ? D.copa : -1);
// 🥃 Al que tiene que tirar se lo dice un cartel en el centro que se queda hasta que tira (T3, dueño, 2026-12-24: «CUBILETE: ¡TIRÁ TU DADO DE 20!»):
// primero grande (`cartelFase`) y después chico, abajo del pozo, sin taparlo. Se toca y tira. A los demás, quién falta. En la pantalla del GM, los
// dados de los parroquianos que no juegan solos. → {clave, txt, attr, k} o {falta} o null.
const CUBILETE = ['PRIMER CUBILETE', 'SEGUNDO CUBILETE', 'TERCER CUBILETE'];
function tirarCentro(igual){
  if(!D || (anim && !igual)) return null;
  const varios = ids => ids.length > 1 ? 'LOS PARROQUIANOS' : nombreSilla(ids[0]).toUpperCase();
  const falta = ids => ids.length ? {falta: `⏳ Falta que ${ids.length > 1 ? 'tiren' : 'tire'} ${yJunto(ids.map(nombreSilla))}`} : null;
  if(D.fase === 'sorteo' && D.sorteo && !D.sorteo.ppt){
    if(tirandoSorteo || tirandoSorteoParros) return null;
    const f = D.sorteo.quienes.filter(id => D.sorteo.tiros[id] == null), mia = f.find(esMia), ps = soyGM && !parroAuto ? parrosSinTirar() : [];
    if(mia) return {clave: `s:${D.mano}:${mia}`, txt: '👑 ¿QUIÉN ABRE? ¡TIRÁ TU DADO DE 20!', attr: `data-sorteo-tarjeta="${esc(mia)}"`, k: 0};
    if(ps.length) return {clave: `sp:${D.mano}`, txt: `👑 ¿QUIÉN ABRE? ¡TIRÁ EL DADO DE 20 DE ${varios(ps)}!`, attr: 'data-centro-parros="sorteo"', k: 0};
    return falta(f);
  }
  if(D.fase !== 'apuesta') return null;
  const m = D.maniobra;
  if(m){
    const def = defensor(m), a = D.sillas.find(x => x.id === m.a), mio = esMia(m.a), gm = soyGM && a && a.tipo === 'parro' && !parroAuto;
    if(tirandoMana) return null;
    const quien = mio ? 'TU AVIVADA' : `LA AVIVADA DE ${nombreSilla(m.a).toUpperCase()}`;
    if((mio || gm) && m.paso === 'duelo' && m.ta == null) return {clave: `m:${m.n}`, txt: `🫣 ${quien}: ¡TIRÁ ${mio ? 'TU' : 'SU'} DADO DE 20!`, attr: 'data-dado-mana="a"', k: 0};
    if((mio || gm) && m.paso === 'retiro') return {clave: `r:${m.n}`, txt: `🫣 ${quien}: ¡VOLVÉ A TIRAR ${mio ? 'TU' : 'SU'} DADO DE ${TC.CARAS[m.k]}!`, attr: 'data-dado-retiro="1"', k: m.k};
    if(def && esMia(def.id) && m.paso === 'duelo' && m.tb == null) return {clave: `d:${m.n}`, txt: '👀 ¡TE QUIEREN ESPIAR! TIRÁ TU DADO DE 20', attr: 'data-dado-mana="b"', k: 0};
    return null;
  }
  if(tirandoDados) return null;
  const f = TC.porTirar(D), mia = f.find(esMia), k = D.copa, c = TC.CARAS[k], ps = soyGM && !parroAuto ? f.filter(esParro) : [];
  if(mia) return TC.faltaExtra(D, mia) ? {clave: `x:${D.mano}:${k}:${mia}`, txt: `🎉 INVITA LA CASA: ¡TIRÁ OTRA VEZ TU DADO DE ${c}!`, attr: `data-tirar-dado="${esc(mia)}"`, k}
    : {clave: `t:${D.mano}:${k}:${mia}`, txt: `🥃 ${CUBILETE[k]}: ¡TIRÁ TU DADO DE ${c}!`, attr: `data-tirar-dado="${esc(mia)}"`, k};
  if(ps.length) return {clave: `tp:${D.mano}:${k}:${ps.every(id => TC.faltaExtra(D, id))}`, txt: `🥃 ${CUBILETE[k]}: ¡TIRÁ EL DADO DE ${c} DE ${varios(ps)}!`, attr: 'data-centro-parros="dado"', k};
  return falta(f);
}
let tirarCentroVisto = '';
function pintarTirarCentro(centro){
  const p = tirarCentro();
  if(!p || !p.txt){ if(tirarCentroVisto){ tirarCentroVisto = ''; const g = $('#cartel-fase'); if(g && g.classList.contains('toca')) g.hidden = true; } }
  if(!p) return;
  const b = document.createElement('div'); b.className = p.txt ? 'centro-tirar' : 'centro-falta';
  if(p.txt) b.innerHTML = botonDado(p.attr, p.k, esc(p.txt), 'Tocá para tirar', 'tirar-centro'); else b.textContent = p.falta;
  centro.appendChild(b);
  if(p.txt && tirarCentroVisto !== p.clave){ tirarCentroVisto = p.clave; cartelFase(p.txt, 2200, () => { const x = document.querySelector('.centro-tirar button'); if(x) x.click(); }); }
}
function pintarSala(){
  if(ajEs()) return ajPintar();   // ♟️
  medirSala();
  pintarEstadoMesa();   // (lo de arriba de la mesa: también cambia con las animaciones)
  const sala = $('#sala');
  if(!sala.dataset.ctl){
    sala.dataset.ctl = '1';
    sala.addEventListener('click', ev => {
      const td = ev.target.closest('.tirar-tarjeta[data-tirar-dado]');
      if(td){ ev.stopPropagation(); tirarDados([td.dataset.tirarDado]); return; }
      const ts = ev.target.closest('.tirar-tarjeta[data-sorteo-tarjeta]');
      if(ts){ ev.stopPropagation(); tirarParaAbrir(ts.dataset.sorteoTarjeta, ts); return; }
      const tp = ev.target.closest('.tirar-tarjeta[data-sorteo-parro]');
      if(tp){ ev.stopPropagation(); tirarSorteoParros([tp.dataset.sorteoParro]); return; }
      const tc = ev.target.closest('.tirar-tarjeta[data-centro-parros]');
      if(tc){ ev.stopPropagation(); if(tc.dataset.centroParros === 'sorteo') tirarSorteoParros(parrosSinTirar()); else tirarDados(TC.porTirar(D).filter(esParro)); return; }
      const tm = ev.target.closest('.tirar-tarjeta[data-dado-mana]');
      if(tm){ ev.stopPropagation(); if(tm.dataset.dadoMana === 'b' && soyGM && !defensor(D.maniobra || {})) tirarD20Tab(); else tirarD20Mana(tm.dataset.dadoMana); return; }
      if(ev.target.closest('.tirar-tarjeta[data-dado-retiro]')){ ev.stopPropagation(); retirarDado(); return; }
      const b = ev.target.closest('.ctl[data-gm-mover],.ctl[data-gm-editar],.ctl[data-gm-levantar]');
      const as = ev.target.closest('.asiento[data-sid]');
      if(as && !ev.target.closest('button')){ clicTarjeta(as.dataset.sid); return; }
      if(!b || !soyGM) return;
      ev.stopPropagation(); cerrarMenu();
      if(b.dataset.gmMover) conMesa(M => TC.moverSilla(M, b.dataset.gmMover, Number(b.dataset.paso))).then(avisar);
      else if(b.dataset.gmEditar){ soltarEdicion(); editandoSilla = editandoSilla === b.dataset.gmEditar ? '' : b.dataset.gmEditar; pintarGM(); const e = $('#ed-n'); if(e){ e.scrollIntoView({block: 'center'}); e.focus(); } }
      else if(b.dataset.gmLevantar) conMesa(M => SA.es(M) ? SA.levantar(M, b.dataset.gmLevantar) : TC.levantar(M, b.dataset.gmLevantar)).then(avisar);
    });
  }
  mirarTarjetas(sala);
  sala.querySelectorAll('.asiento:not(.se-va),.silla-vacia,.vasos').forEach(e => e.remove());
  angDe.clear();
  const centro = $('#centro');
  if(!D){ cerrarMenu(); pintarBarra(); centro.innerHTML = `<div class="copa-txt">La mesa está vacía.<br>${soyGM ? 'Abrila desde el panel.' : 'El tabernero (el GM) todavía no la abrió.'}</div>`; return; }
  const enMano = D.fase === 'apuesta' || D.fase === 'fin' || saJuega();
  const pozoVe = pozoEnMesa(), etapa = enMano ? etapaPozo(pozoVe) : 0;
  const mon = etapa ? imgMonedas(etapa, 0, 68 * TAM_POZO[etapa] * ANCHO_MON[8] / ANCHO_MON[etapa]) : '';
  const topeAntes = (D.fase === 'sorteo' || D.fase === 'apertura') ? `<br>${glos('Entrada')} de hasta <b>${TC.anteMax(D)}</b>` : '';
  let txt = '';
  if(D.fase === 'espera') txt = 'Mesa abierta';
  else if(D.fase === 'sorteo') txt = D.sorteo && D.sorteo.ppt ? '<b>Piedra, papel o tijera</b>' : '<b>🎲 ¿Quién abre?</b>';
  else if(D.fase === 'apertura') txt = `<b>${esc(nombreSilla(D.abre))}</b> elige la entrada`;
  else if(D.fase === 'apuesta') txt = `<b>${TC.COPA[Math.max(0, copaVista())] || ''}</b>`;
  else txt = anim ? 'Levantando las copas…' : 'Mano terminada';
  if(saEs() && D.sa && enMano) saPintarCentro(centro);
  else centro.innerHTML = `<div class="monedas">${mon}</div><div class="pozo">${enMano ? (D.fase === 'fin' ? (pozoVe ? `${pozoVe} en el pozo` : '🏆') : `${pozoHtml()} en el pozo`) : '🍺'}</div>${D.fase === 'apuesta' && !anim ? `<div class="apuesta-ronda" title="Lo que hay que poner para seguir en esta ronda">${D.apuesta ? `Apuesta de la ronda: <b>${D.apuesta}</b>` : 'Nadie subió: <b>se pasa gratis</b>'}</div>` : ''}<div class="copa-txt">${txt}<br>${enMano ? `Mano ${D.mano} · entrada ${D.ante}` : `Mano ${D.mano + 1}`}${topeAntes}</div>`;
  // 🙋 Al terminar la mano, el botón para la próxima va en el centro de la mesa (dueño, 2026-12-20); sigue también en el panel.
  if(!anim && D.mano > 0 && (D.fase === 'espera' || (D.fase === 'fin' && D.liquidada)) && (mios().length || soyGM)){
    const pe = puedeRepartir(), ya = (D.pideMano || []).includes(yo);
    const b = document.createElement('div'); b.className = 'centro-otra';
    if(soyGM){
      b.innerHTML = `<button class="prin" ${pe.error ? 'disabled' : ''}>🎲 Otra mano</button>`;
      b.firstElementChild.onclick = otraMano;
    } else {
      b.innerHTML = preguntaPlataHtml(ya); b.classList.toggle('pregunta', !ya);
      const ct = centro.querySelector('.copa-txt'), cp = centro.querySelector('.pozo');   // (en Sanata no están)
      if(!ya && ct) ct.remove();
      if(!ya && !pozoVe && cp) cp.remove();
      b.onclick = clicPlata;
    }
    centro.appendChild(b);
  }
  pintarTirarCentro(centro);
  // (dueño, 2026-12-21: «el dado de la avivada en el GM sobre la mesa tiene demasiadas chances de tapar información relevante») va afuera
  // de la mesa, a la izquierda; si no hay lugar, sobre el borde izquierdo de la madera.
  const dt = dadoTaberneroHtml(), sala0 = $('#sala');
  let dte = sala0.querySelector(':scope > .centro-dado');
  if(dte && dte.dataset.html !== dt){ dte.remove(); dte = null; }
  if(dt && !dte){ sala0.insertAdjacentHTML('beforeend', dt); dte = sala0.lastElementChild; dte.dataset.html = dt; dte.style.visibility = 'hidden'; }
  if(dte) requestAnimationFrame(() => { ubicarDadoTab(dte, sala0); dte.style.visibility = ''; });   // (cuando ya están las tarjetas)
  // Los lugares: los ocupados y, antes de arrancar, uno libre (mínimo 4), repartidos alrededor de la mesa, en el mismo lugar para todos.
  // Arrancada la partida, solo los que están sentados (dueño, 2026-12-19): si el GM suma a alguien entre mano y mano, se reacomodan.
  // Todos ven la mesa igual: nadie la gira para verse abajo (dueño, 2026-12-19).
  const n = lugaresMesa();
  for(let p = 0; p < n; p++){
    const i = p;
    const ang = Math.PI / 2 + p * 2 * Math.PI / n;
    const x = 50 + RX * Math.cos(ang), y = 50 + RY * Math.sin(ang);
    const s = D.sillas[i];
    const el = document.createElement('div');
    el.style.left = x + '%'; el.style.top = y + '%';
    if(s){ el.dataset.sid = s.id; angDe.set(s.id, ang); }
    if(!s){ el.className = 'silla-vacia'; sala.appendChild(el); continue; }
    el.className = 'asiento' + (s.tipo === 'pj' && s.uid === yo ? ' mio' : '') + ((D.fase === 'apuesta' && D.turno === i && !anim) || saFaltaDe(s) ? ' turno' : '')
      + (s.juega && s.fuera ? ' fuera' : '') + (!s.juega && enMano ? ' espera' : '') + (D.fase === 'fin' && !anim && D.ganan.includes(i) ? ' gana' : '');
    posAsiento.set(s.id, {x, y});
    if(el.className.includes(' turno')) el.style.animationDelay = `-${Date.now() % 2600}ms`;
    const ef = efAsiento.get(s.id);
    const efVivo = ef && ef.hasta > Date.now(), yaVa = efVivo ? `animation-delay:-${Date.now() - ef.t0}ms` : '';
    if(efVivo){ el.className += ' ef-' + ef.clase; el.style.cssText += ';' + yaVa; }
    const ge = gestos.get(s.id), geVivo = ge && ge.hasta > Date.now(), geVa = geVivo ? `animation-delay:-${Date.now() - ge.t0}ms` : '';
    if(geVivo && !efVivo && !el.className.includes(' turno')){ el.className += ' gesto-' + ge.mov; el.style.cssText += ';' + geVa; }
    el.innerHTML = asientoHtml(s, i) + (geVivo ? `<div class="gesto-ico" style="${geVa}">${ge.ico}</div>` : '') + (efVivo ? `<div class="ef-txt ef-${ef.clase}" style="${yaVa}">${esc(ef.txt)}</div>` : '');
    sala.appendChild(el);
    if(saEs() || (!s.juega && enMano)) continue;   // (en Sanata los dados van en el centro)
    const v = document.createElement('div');
    v.className = 'vasos' + (el.classList.contains('mio') ? ' mio' : '') + (s.juega && s.fuera ? ' fuera' : '');
    v.dataset.vsid = s.id;
    v.style.cssText = cubiletesVars(s.id);
    const vy = el.classList.contains('mio') ? VY - 1 : VY;
    // Sobre un óvalo más cuadrado que el de las placas: en las esquinas los cubiletes se acercan al rincón de la mesa y no se tocan con los
    // del vecino (con 6 sillas).
    const sq = t => Math.sign(t) * Math.pow(Math.abs(t), 0.6);
    const km = el.classList.contains('mio') ? 0.93 : 1;   // los propios son más grandes: un poco más adentro, para no rozar la tarjeta
    v.style.left = (50 + VX * km * sq(Math.cos(ang))) + '%'; v.style.top = (50 + vy * km * sq(Math.sin(ang))) + '%';
    v.innerHTML = vasosHtml(s);
    sala.appendChild(v);
    alinearVasos(v, ang);
  }
  pintarBarra(); requestAnimationFrame(() => { colocarBarras(); pintarMenu(); });
}
// Los tres cubiletes siguen el borde de la mesa (dueño, 2026-12-20): en fila arriba y abajo, en columna en los costados y en diagonal en
// las esquinas. Se corre cada uno sobre la tangente de la elipse en el lugar de la silla (el del medio queda donde estaba).
function alinearVasos(v, ang){
  const sala = v.parentElement, slots = v.querySelectorAll('.copas > .slot');
  if(!sala || slots.length !== 3) return;
  // 🟩 El tapete de cada uno (dueño, 2026-12-20: «quizás ponerles una base o tapete»): un óvalo de paño debajo de sus tres cubiletes, a lo
  // largo del borde de la mesa.
  const tap = v.querySelector('.tapete');
  const ponerTapete = (largo, ancho, rot) => { if(!tap) return; tap.style.width = Math.round(largo) + 'px'; tap.style.height = Math.round(ancho) + 'px'; tap.style.transform = `translate(-50%,-50%) rotate(${rot.toFixed(1)}deg)`; };
  { const w0 = slots[0].offsetWidth, h0 = slots[0].offsetHeight, g = slots[1].offsetLeft - slots[0].offsetLeft - w0; ponerTapete(3 * w0 + 2 * g + 34, h0 + 22, 0); }
  let ux = -VX * sala.clientWidth * Math.sin(ang), uy = VY * sala.clientHeight * Math.cos(ang);
  const n = Math.hypot(ux, uy) || 1; ux /= n; uy /= n;
  if(ux < 0 || (ux === 0 && uy < 0)){ ux = -ux; uy = -uy; }
  if(Math.abs(uy) < 0.2) return;   // arriba y abajo: la fila de siempre
  const w = slots[0].offsetWidth, h = slots[0].offsetHeight, paso = slots[1].offsetLeft - slots[0].offsetLeft;
  const d = Math.hypot(w * ux, h * uy) + 8;
  slots.forEach((sl, k) => { const o = k - 1; sl.style.translate = `${Math.round(o * (d * ux - paso))}px ${Math.round(o * d * uy)}px`; });
  v.classList.add('de-costado');
  ponerTapete(2 * d + Math.max(w, h) + 26, Math.max(w, h) + 18, Math.atan2(uy, ux) * 180 / Math.PI);
  // El «Va N» propio, que en fila va a la derecha: de costado se corre hacia el centro de la mesa, al lado del cubilete del medio (si no,
  // en las esquinas caía sobre la tarjeta).
  const suma = v.querySelector('.suma');
  if(suma){
    let nx = -Math.cos(ang) * VX * sala.clientWidth, ny = -Math.sin(ang) * VY * sala.clientHeight;
    const nn = Math.hypot(nx, ny) || 1; nx /= nn; ny /= nn;
    const r = Math.hypot(w * nx, h * ny) / 2 + 34;
    suma.classList.add('al-centro');
    suma.style.translate = `${Math.round(nx * r)}px ${Math.round(ny * r)}px`;
  }
}
// ---------- 🪙 La barra de apuestas, junto a la propia tarjeta (dueño, 2026-12-20) ----------
// «De a poco voy a ir intentando que la mayoría de las acciones se hagan desde la misma tarjeta.» Aparece cuando te toca, del lado de la
// tarjeta que da al centro de la mesa (o debajo, si estás arriba); «Subir» y las avivadas se despliegan solo al tocarlas y se repliegan
// deslizándose. El 💰 de la esquina de la tarjeta trae o guarda doblones y levanta al personaje. El panel de al lado sigue, por ahora.
let barraClave = '', barraAbre = '', bolsaAbre = '', barraMin = false;
const bolsaClaves = new Map();
function quitarDeslizando(el){
  if(!el || el.classList.contains('sale')) return;
  el.classList.remove('entra'); el.classList.add('sale');
  setTimeout(() => el.remove(), 300);
}
// Al ir con todo (T8, dueño, 2026-12-25): se le recuerda que puede traer más, si le queda en la ficha.
const vaConTodoTxt = s => `Vas con todo${quedaFicha(s) === 0 ? '.' : ': podés traer más plata de tu ficha cuando termine la mano.'}`;
function pintarBarra(){
  const sala = $('#sala'); if(!sala) return;
  plataVigente(); if(D && D.fase === 'apuesta') mios().forEach(i => quedaFicha(D.sillas[i]));   // (ya leída para cuando le toque)
  pintarBolsas(sala);
  const t = D && D.fase === 'apuesta' && !anim ? D.turno : -1;
  const s = t >= 0 ? D.sillas[t] : null;
  const miTurno = s && s.tipo === 'pj' && s.uid === yo && !D.maniobra;
  let el = $('#barra-turno');
  if(!miTurno){ barraClave = ''; barraAbre = ''; barraMin = false; const ab = $('#barra-abrir'); if(ab) ab.remove(); if(el){ el.removeAttribute('id'); quitarDeslizando(el); } return; }
  const dif = D.apuesta - s.puesto, ef = TC.efectivo(D, t), igu = Math.min(dif, ef);
  const pm = TC.puedeMana(D, t), maxR = pm.error ? 0 : TC.maxRobo(D, t);
  const clave = [D.mano, D.copa, D.paso, t, dif, ef, pm.error ? 0 : 1, maxR].join('|');
  if(el && clave === barraClave){ aplicarMin(); return; }   // ya está dibujada: así no se repiten las animaciones en cada repintado
  barraClave = clave; barraAbre = ''; barraMin = false;   // (cambió la apuesta: vuelve a abrirse aunque estuviera minimizado)
  const nuevo = !el;
  if(nuevo){ el = document.createElement('div'); el.id = 'barra-turno'; el.className = 'barra-turno entra'; sala.appendChild(el); }
  const libre = ef - dif;
  const valIni = Math.max(1, Math.min(libre, D.ante));
  const chips = libre > 0 ? [1, 5, 10].filter(v => v < libre).map(v => `<button type="button" class="bt-chip" data-bt-val="${v}">+${v}</button>`).join('')
    + `<button type="button" class="bt-chip" data-bt-val="${libre}">${ef < s.f ? 'Lo más' : 'Todo'} (${libre})</button>` : '';
  const avis = pm.error ? '' : [
    ...pm.espiables.map(id => `<button type="button" class="bt-avi" data-bt-espiar="${esc(id)}" title="d20 contra el del tabernero (el empate lo gana él). Si ganás, ves su ${TC.DADO[pm.kDe(id)]} y nadie se entera hasta que se muestran los dados; si te pescan, se entera toda la mesa">👁 Espiar el ${TC.DADO[pm.kDe(id)]} de ${esc(nombreSilla(id))}</button>`),
    maxR >= 1 ? `<span class="bt-fila"><button type="button" class="bt-avi" data-bt-robar title="d20 contra el tabernero. Si ganás, te las llevás; si te pesca, ponés vos esa cantidad en el pozo">🪙 Robar del pozo</button><input type="number" class="bt-num" data-bt-robo min="1" max="${maxR}" value="${Math.max(1, Math.floor(maxR / 2))}"><span class="bt-chico">hasta ${maxR}</span></span>` : '',
    `<button type="button" class="bt-avi" data-bt-retirar title="d20 contra el tabernero. Si ganás, te quedás con la tirada nueva; si te pesca, con la peor de las dos">🎲 Volver a tirar mi ${TC.DADO[pm.k]}</button>`,
  ].join('');
  el.innerHTML = `<span class="bt-flecha"></span>
    <div class="bt-fila bt-prin"><button type="button" class="bt-min" data-bt-min title="Minimizar: queda un botón en la esquina de tu tarjeta para volver a abrirlo">–</button>
      <button type="button" class="bt-b prin" data-bt-igu>${dif > 0 ? (igu < dif ? `<span>Ir con todo</span><small>pone ${igu}</small>` : `<span>Igualar</span><small>pone ${dif}</small>`) : '<span>Pasar</span><small>gratis</small>'}</button>
      ${libre > 0 ? `<button type="button" class="bt-b" data-bt-abre="sub">Subir <span class="bt-ico">▸</span></button>` : ''}
      ${avis ? `<button type="button" class="bt-b" data-bt-abre="avi" title="Una por copa">🫣 Avivada <span class="bt-ico">▸</span></button>` : ''}
      ${dif > 0 ? '<button type="button" class="bt-b ret" data-bt-ret>Retirarme</button>' : ''}
    </div>
    ${dif > 0 && igu >= s.f ? `<div class="bt-nota bt-todo">🪙 ${vaConTodoTxt(s)}</div>` : ''}
    ${libre > 0 ? `<div class="bt-despl" data-bt-panel="sub"><div class="bt-dentro"><div class="bt-fila">${chips}
      <input type="number" class="bt-num" data-bt-sub min="1" max="${libre}" value="${valIni}">
      <button type="button" class="bt-b prin chico" data-bt-subir><span>Subir <b data-bt-cuanto>${valIni}</b></span><small>pone ${dif + valIni}</small></button></div>
      <div class="bt-nota">${dif > 0 ? `Iguala ${dif} y sube lo que elijas.` : 'Sube lo que elijas.'}${ef < s.f ? ` Más de ${ef} no tiene sentido: nadie que sigue puede igualarlo.` : ''}</div></div></div>` : ''}
    ${avis ? `<div class="bt-despl" data-bt-panel="avi"><div class="bt-dentro"><div class="bt-avis">${avis}</div><div class="bt-nota">Una por copa: es tu d20 contra el del tabernero.</div></div></div>` : ''}`;
  const val = () => Math.max(1, Math.min(libre, Math.floor(num((el.querySelector('[data-bt-sub]') || {}).value))));
  const marcar = () => { const v = val(), c = el.querySelector('[data-bt-cuanto]'); if(c){ c.textContent = v; c.parentElement.nextElementSibling.textContent = `pone ${dif + v}`; }
    el.querySelectorAll('[data-bt-val]').forEach(b => b.classList.toggle('sel', Number(b.dataset.btVal) === v)); };
  el.onclick = ev => {
    const b = ev.target.closest('button'); if(!b) return;
    ev.stopPropagation();
    if(b.hasAttribute('data-bt-min')){ barraMin = true; aplicarMin(); return; }
    if(b.dataset.btAbre){ barraAbre = barraAbre === b.dataset.btAbre ? '' : b.dataset.btAbre; abrirBarra(el); return; }
    if(b.dataset.btVal){ const i = el.querySelector('[data-bt-sub]'); i.value = b.dataset.btVal; marcar(); return; }
    if(b.hasAttribute('data-bt-igu')) return jugar('igu', 0);
    if(b.hasAttribute('data-bt-ret')) return jugar('ret', 0);
    if(b.hasAttribute('data-bt-subir')) return jugar('sub', val());
    if(b.dataset.btEspiar) return hacerMana((M, i) => TC.iniciarMana(M, i, 'espiar', {b: b.dataset.btEspiar}));
    if(b.hasAttribute('data-bt-robar')) return hacerMana((M, i) => TC.iniciarMana(M, i, 'robar', {cuanto: num((el.querySelector('[data-bt-robo]') || {}).value)}));
    if(b.hasAttribute('data-bt-retirar')) return hacerMana((M, i) => TC.iniciarMana(M, i, 'tirar'));
  };
  const inp = el.querySelector('[data-bt-sub]'); if(inp) inp.oninput = marcar;
  marcar(); abrirBarra(el); aplicarMin();
  if(!nuevo){ el.classList.remove('entra'); void el.offsetWidth; el.classList.add('entra'); }   // (cambió la apuesta: vuelve a asomar)
}
// (dueño, 2026-12-21: «ponerle en una esquina un cartelito de minimizar al menú, que se reduzca a un botón en la esquina de la tarjeta
// del personaje para volver a abrirlo») Minimizado, el menú se esconde y en la esquina de la tarjeta queda 🎲, que late, para volver a abrirlo.
function aplicarMin(){
  const el = $('#barra-turno'), sala = $('#sala'); if(!el || !sala) return;
  const antes = el.classList.contains('min');
  el.classList.toggle('min', barraMin);
  let ab = $('#barra-abrir');
  if(barraMin && !ab){ ab = document.createElement('button'); ab.type = 'button'; ab.id = 'barra-abrir'; ab.className = 'barra-abrir'; ab.title = 'Es tu turno: abrir el menú';
    ab.innerHTML = '🎲'; ab.onclick = ev => { ev.stopPropagation(); barraMin = false; aplicarMin(); }; sala.appendChild(ab); }
  if(!barraMin && ab) ab.remove();
  if(antes !== barraMin || (barraMin && ab && !ab.style.left)) colocarBarras();
}
function abrirBarra(el){
  el.querySelectorAll('[data-bt-abre]').forEach(b => b.classList.toggle('abierto', b.dataset.btAbre === barraAbre));
  el.querySelectorAll('[data-bt-panel]').forEach(p => p.classList.toggle('abierto', p.dataset.btPanel === barraAbre));
}
// 💰 En la esquina de la propia tarjeta: traer o guardar doblones (entre manos) y levantarse.
function pintarBolsas(sala){
  const ids = D ? mios().map(i => D.sillas[i].id) : [];
  sala.querySelectorAll('.bolsa-tarjeta').forEach(b => { if(!ids.includes(b.dataset.bsid)){ bolsaClaves.delete(b.dataset.bsid); b.remove(); } });
  ids.forEach(id => {
    const s = D.sillas.find(x => x.id === id);
    const fondos = !((TC.enJuego(D) && s.juega) || (D.fase === 'fin' && !D.liquidada) || anim);
    const enFicha = fondos ? quedaFichaTxt(s) : '';
    const clave = [D.mano, D.fase, D.liquidada ? 1 : 0, s.f, s.juega ? 1 : 0, anim ? 1 : 0, enFicha].join('|');
    let el = sala.querySelector(`.bolsa-tarjeta[data-bsid="${CSS.escape(id)}"]`);
    if(el && bolsaClaves.get(id) === clave) return;
    bolsaClaves.set(id, clave);
    if(!el){ el = document.createElement('div'); el.className = 'bolsa-tarjeta'; el.dataset.bsid = id; sala.appendChild(el); }
    el.innerHTML = `<button type="button" class="bs-boton" title="Lo que te queda en la mesa. Tocá para traer, guardar o levantarte">💰 ${enMesaVe(s)}</button>
      <div class="bs-pop"><div class="bt-dentro">
        <div class="bs-tit">${esc(s.n)}: <b>${enMesaVe(s)}</b> DDE en la mesa</div>
        ${fondos ? `<div class="bt-nota">${enFicha}</div><div class="bt-fila">${botonesPlata(s, 'bt-b chico')}</div>` : '<div class="bt-nota">Podés traer o guardar plata cuando termine la mano.</div>'}
        <div class="bt-fila"><button type="button" class="bt-b ret chico" data-bs-levantar>🚪 Levantarme</button></div>
      </div></div>`;
    el.classList.toggle('abierto', bolsaAbre === id);
    el.onclick = ev => {
      const b = ev.target.closest('button'); if(!b) return;
      ev.stopPropagation();
      if(b.classList.contains('bs-boton')){ bolsaAbre = bolsaAbre === id ? '' : id; sala.querySelectorAll('.bolsa-tarjeta').forEach(x => x.classList.toggle('abierto', x.dataset.bsid === bolsaAbre)); return; }
      if(b.dataset.plata){ bolsaAbre = ''; el.classList.remove('abierto'); return abrirPlata(b.dataset.plata, id); }
      if(b.hasAttribute('data-bs-levantar')){ bolsaAbre = ''; el.classList.remove('abierto'); return levantarse(id); }
    };
  });
}
// Dónde va cada cosa: se mide la tarjeta ya dibujada (con el zoom de la mesa) y se pone al lado que da al centro.
function colocarBarras(){
  const sala = $('#sala'); if(!sala || !D) return;
  const R = sala.getBoundingClientRect();
  const caja = id => { const a = sala.querySelector(`.asiento[data-sid="${CSS.escape(id)}"]`); if(!a) return null; const r = a.getBoundingClientRect();
    return {l: r.left - R.left, t: r.top - R.top, r: r.right - R.left, b: r.bottom - R.top, x: (r.left + r.right) / 2 - R.left, y: (r.top + r.bottom) / 2 - R.top}; };
  // A los costados de la mesa (los cubiletes van al lado de la tarjeta), debajo; si no, al costado que da al centro. Lo que se despliega
  // crece para el lado contrario a los cubiletes propios: en las esquinas, hacia el borde de la mesa.
  const lado = c => Math.abs(c.y - R.height / 2) < R.height * 0.12 ? 'abajo' : c.x > R.width * 0.55 ? 'izq' : 'der';
  const crece = c => { const centro = Math.abs(c.x - R.width / 2) < R.width * 0.12, arriba = c.y < R.height / 2;
    return lado(c) === 'abajo' ? 'abajo' : centro ? (arriba ? 'abajo' : 'arriba') : (arriba ? 'arriba' : 'abajo'); };
  const el = $('#barra-turno');
  if(el){
    const s = D.sillas[D.turno], c = s && caja(s.id);
    const ab = $('#barra-abrir');
    if(ab && c){ const L = lado(c), x = L === 'izq' ? c.l : c.r; ab.style.left = x + 'px'; ab.style.top = Math.max(c.t, 20) + 'px'; }
    if(c && !el.classList.contains('min')){
      // Lo que ocupa con lo desplegado más alto abierto, para que no se salga de la pantalla: si no entra, crece para el otro lado.
      const prin = el.querySelector('.bt-prin');
      el.style.maxWidth = '';
      let H = prin ? prin.offsetHeight : 60, W = prin ? prin.offsetWidth : 300;
      const Wp = W;   // (dueño, 2026-12-21: «el menú me tapa los dados, debería aparecer al costado de la tarjeta») al costado, lo desplegado se acomoda al lugar que hay
      el.querySelectorAll('.bt-dentro').forEach(d => { W = Math.max(W, d.scrollWidth + 22); });
      const Wtodo = W;
      const tope = -50, piso = window.innerHeight - R.top - 8;
      // Lo desplegado puede crecer para arriba, para abajo o «de costado» (al lado de los botones, hacia el borde de la pantalla).
      const poner = (L, C) => {
        el.dataset.lado = L; el.dataset.crece = C;
        el.style.left = el.style.right = el.style.top = el.style.bottom = '';
        const ancla = c.y > R.height / 2 ? 'abajo' : 'arriba';
        el.dataset.ancla = ancla;
        // Al costado, si no entra en un renglón, los botones se acomodan en dos (y lo desplegado, al ancho que queda).
        const hay = L === 'der' ? R.width - c.r - 20 : L === 'izq' ? c.l - 20 : R.width - 8;
        const angosta = C !== 'costado' && L !== 'abajo' && hay < Wp && hay >= 200;
        el.classList.toggle('angosta', angosta);
        const hp = prin ? prin.offsetHeight : 60; H = hp;
        if(C === 'costado'){
          let wd = 0; el.querySelectorAll('.bt-dentro').forEach(d => { wd = Math.max(wd, d.scrollWidth + 22); H = Math.max(H, d.scrollHeight + 18); });
          W = Wp + 7 + wd; el.style.maxWidth = 'none';
        } else {
          W = angosta ? hay : Math.max(Wp, Math.min(Wtodo, hay)); el.style.maxWidth = L === 'abajo' ? '' : W + 'px';
          el.querySelectorAll('.bt-dentro').forEach(d => { H = Math.max(H, hp + d.scrollHeight + 27); });
        }
        let x0;
        if(L === 'der'){ x0 = c.r + 16; el.style.left = x0 + 'px'; }
        else if(L === 'izq'){ x0 = c.l - 16 - W; el.style.right = (R.width - c.l + 16) + 'px'; }
        else {
          x0 = Math.max(4, Math.min(R.width - W - 4, c.x - W / 2));
          el.style.left = x0 + 'px';
          el.style.setProperty('--flecha-x', (c.x - x0 - 6) + 'px');
        }
        // (dueño, 2026-12-21) Si la tarjeta queda cortada por el borde de la pantalla, el menú se arrima a lo que se ve de ella.
        const deArriba = C === 'abajo' || (C === 'costado' && ancla === 'arriba');
        const v0 = L === 'abajo' ? (C === 'abajo' ? c.b + 16 : c.t - 16) : deArriba ? Math.max(c.t - 4, tope) : Math.min(c.b + 4, piso);
        if(deArriba) el.style.top = v0 + 'px'; else el.style.bottom = (R.height - v0) + 'px';
        return {l: x0, r: x0 + W, t: deArriba ? v0 : v0 - H, b: deArriba ? v0 + H : v0};
      };
      // (dueño, 2026-12-20: «el menú no me deja ver cuánto sacó el dado de 6») Que no tape los cubiletes propios; (2026-12-21: «que los menús
      // no se desplieguen hacia adentro del paño, habiendo lugar por fuera del óvalo verde») y que pise lo menos posible el paño.
      const vs = sala.querySelector('.vasos.mio'), vr = vs && vs.getBoundingClientRect();
      const V = vr && {l: vr.left - R.left - 6, r: vr.right - R.left + 6, t: vr.top - R.top - 6, b: vr.bottom - R.top + 6};
      const entra = a => a.t >= tope && a.b <= piso && a.l >= -4 && a.r <= R.width + 4;
      const pisa = a => V ? Math.max(0, Math.min(a.r, V.r) - Math.max(a.l, V.l)) * Math.max(0, Math.min(a.b, V.b) - Math.max(a.t, V.t)) : 0;
      // El paño verde de la imagen de la mesa: una elipse (medida sobre img/mesa.jpg).
      const ex = R.width / 2, ey = R.height * 0.505, rx = R.width * 0.343, ry = R.height * 0.30;
      const enPano = a => { let n = 0; for(let i = 0; i < 9; i++) for(let k = 0; k < 7; k++){ const x = a.l + (a.r - a.l) * (i + 0.5) / 9, y = a.t + (a.b - a.t) * (k + 0.5) / 7; if(((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2 < 1) n++; } return n / 63 * (a.r - a.l) * (a.b - a.t); };
      const L0 = lado(c), C0 = crece(c), Lo = L0 === 'izq' ? 'der' : 'izq', Co = C0 === 'abajo' ? 'arriba' : 'abajo';
      const pruebas = [[L0, C0], [L0, 'costado'], [L0, Co], ['abajo', 'abajo'], ['abajo', 'arriba'], [Lo, C0], [Lo, 'costado'], [Lo, Co]];
      // Entre los que entran y no tapan los cubiletes, el que menos pisa el paño (con una tolerancia, en el orden de la lista);
      // si ninguno queda libre (pantallas chicas), el que entra y tapa menos.
      let mejor = null, libre = null;
      for(const [L, C] of pruebas){ const a = poner(L, C); if(!entra(a)) continue; const p = pisa(a);
        if(!p){ const e = enPano(a); if(!libre || e < libre.e - 1500) libre = {L, C, e}; }
        else if(!mejor || p < mejor.p) mejor = {L, C, p}; }
      const queda = libre || mejor || {L: L0, C: C0};
      poner(queda.L, queda.C);
    }
  }
  sala.querySelectorAll('.bolsa-tarjeta').forEach(b => {
    const c = caja(b.dataset.bsid); b.hidden = !c; if(!c) return;
    const L = lado(c), hacia = L === 'izq' ? 'der' : 'izq';   // el 💰 va en la esquina de arriba del otro lado que la barra; su cuadro se abre hacia afuera
    b.dataset.lado = hacia; b.dataset.alto = c.y > R.height / 2 ? 'abajo' : 'arriba';
    b.style.left = (hacia === 'izq' ? c.l : c.r) + 'px'; b.style.top = c.t + 'px';
  });
}
window.addEventListener('resize', () => { clearTimeout(colocarBarras.t); colocarBarras.t = setTimeout(colocarBarras, 200); });
// En la tarjeta de un personaje ajeno va el apodo de quien lo juega (dueño, 2026-12-20), de `miembros/<uid>`; se busca una vez por cuenta.
const apodos = new Map();
function apodoDe(uid){
  if(!uid) return '';
  if(!apodos.has(uid)){
    apodos.set(uid, '');
    fbDb.doc(fbRutaCampana(`miembros/${uid}`)).get().then(d => { const n = String((d.exists && d.data().nombre) || ''); if(n){ apodos.set(uid, n); if(D) pintarSala(); } }).catch(() => {});
  }
  return apodos.get(uid);
}
// 🥤 Los cubiletes y los dados de cada uno, sobre el paño, delante de su lugar (dueño, 2026-12-20: «que se vean los cubiletes sobre la mesa,
// para dar la sensación de un juego físico real»). La placa del borde lleva el nombre; el detalle, al pasar el mouse.
// 🥤 Los cubiletes de cada uno (dueño, 2026-12-20: 18 dibujos, «al azar en grupos de 3 variados, que un mismo jugador no tenga dos iguales»):
// salen de su silla, así que son los mismos mientras siga sentado y todos ven los mismos sin guardar nada en la mesa.
const CUBILETES = 18;
// Y que no se repitan entre los de la mesa (dueño, 2026-12-20: «si es posible que no se repitan, genial»): se reparten en orden de silla
// (por su id, igual en todas las pantallas), cada uno con sus preferidos al azar pero salteando los ya usados. Con 18 dibujos (el dueño
// sumó 6 más) ni la mesa llena (6 sillas × 3) repite ninguno.
let cubiRep = {clave: '', m: new Map()};
function cubiletesDe(id){
  const ids = D ? D.sillas.map(x => x.id).sort() : [];
  if(!ids.includes(id)) return cubiletesAzar(id);
  const clave = ids.join(',');
  if(cubiRep.clave !== clave){
    const usos = new Array(CUBILETES + 1).fill(0), m = new Map();
    for(const sid of ids){
      const pref = cubiletesAzar(sid, CUBILETES), elegidos = [];
      while(elegidos.length < 3){
        const libres = pref.filter(n => !elegidos.includes(n)), min = Math.min(...libres.map(n => usos[n]));
        const n = libres.find(n => usos[n] === min); elegidos.push(n); usos[n]++;
      }
      m.set(sid, elegidos);
    }
    cubiRep = {clave, m};
  }
  return cubiRep.m.get(id);
}
function cubiletesAzar(id, cuantos = 3){
  let h = 2166136261;
  for(const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const L = Array.from({length: CUBILETES}, (_, i) => i + 1);
  for(let i = L.length - 1; i > 0; i--){ h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [L[i], L[j]] = [L[j], L[i]]; }
  return L.slice(0, cuantos);
}
const cubiletesVars = id => cubiletesDe(id).map((n, k) => `--c${k}:url(img/cubilete-${String(n).padStart(2, '0')}.webp)`).join(';');
function vasosHtml(s){
  const mio = s.tipo === 'pj' && s.uid === yo;
  const revela = D.fase === 'fin' && D.mostrar && !anim && !s.fuera && s.juega;
  // (dueño, 2026-12-20: el «Va N» / «Suma N» suelto junto a los cubiletes confundía: ahora va dentro de la tarjeta, con palabras, `sumaTarjeta`)
  return `<div class="tapete"></div><div class="copas">${slotsHtml(s, mio, revela)}</div>`;
}
function slotsHtml(s, mio, revela){
  return [0, 1, 2].map(k => {
    const sac = sacudidaHtml(s, k); if(sac) return sac;
    if(k === D.copa && faltaTirar(s.id) && s.d[k] == null) return `<div class="slot por-tirar" title="Todavía no tiró su ${TC.DADO[k]}"><div class="vacio">D${TC.CARAS[k]}</div><span class="falta">🎲</span></div>`;
    if(!s.juega || s.d[k] == null) return `<div class="slot"><div class="vacio">D${TC.CARAS[k]}</div></div>`;
    if(anim && k === anim.copa && !anim.casa) return `<div class="slot tiembla"><div class="cubilete"></div></div>`;
    if(k > copaVista() && !(anim && anim.casa && k === anim.copa)) return `<div class="slot"><div class="vacio">D${TC.CARAS[k]}</div></div>`;
    const sabido = !mio && !revela && k < 2 && sabeYo(s.id, k);   // 🫣 lo espié (o me lo mostró al pescarme)
    const ve = k === 2 || mio || revela || (soyGM && s.tipo === 'parro') || sabido;   // el GM ve siempre los dados de sus parroquianos
    const casaRodando = anim && anim.casa && k === anim.copa;
    if(!ve){   // el GM no ve el dado de un personaje, pero sí si alguien se lo vio (👁 rojo)
      const vp = TC.vistoPor(D, s.id, k, {todo: soyGM}).map(nombreSilla);
      return `<div class="slot${vp.length ? ' visto-por' : ''}"${vp.length ? ` title="${esc('Visto por ' + vp.join(', '))}"` : ''}><div class="cubilete"></div>${vp.length ? '<span class="ojo rojo">👁</span>' : ''}</div>`;
    }
    const extra = k === D.copa && TC.faltaExtra(D, s.id) ? '<span class="extra falta-extra" title="¡Invita la casa! Le falta tirar otro">+🎲</span>'
      : s.x[k] && !casaRodando ? `<span class="extra" title="¡Invita la casa! Volvió a tirar">+${s.x[k]}</span>` : '';
    const tapado = k < 2 && !revela;
    // 👁 rojo (dueño, 2026-12-19): mi dado que alguien vio (me pescaron espiando y se lo mostré). Lo ve el dueño del dado y el GM. Si me espiaron sin
    // que los pescaran, recién cuando se muestran los dados, y ahí lo ve toda la mesa (T7, dueño, 2026-12-25).
    const vistoPor = TC.vistoPor(D, s.id, k, {todo: soyGM, revela, mio}).map(nombreSilla);
    const tituloSlot = sabido ? 'Lo viste con una avivada: los demás no lo saben' : vistoPor.length ? `Visto por ${vistoPor.join(', ')}` : '';
    return `<div class="slot${tapado ? ' alzado espiado' : ' levantado'}${sabido ? ' sabido' : ''}${vistoPor.length ? ' visto-por' : ''}"${tituloSlot ? ` title="${esc(tituloSlot)}"` : ''}><div class="cubilete"></div>${sabido ? '<span class="ojo">👁</span>' : ''}${vistoPor.length ? '<span class="ojo rojo">👁</span>' : ''}<div class="dado ${TC.DADO[k]}${s.d[k] === TC.CARAS[k] ? ' brindis' : ''}">${s.d[k]}</div>${extra}</div>`;
  }).join('');
}
function asientoHtml(s, i){
  const P = TC.PERSONAS[s.pers];
  const mio = s.tipo === 'pj' && s.uid === yo;
  let puesto = '';
  // La tarjeta, simple (T9, dueño, 2026-12-25): el nombre, la suma y lo que va poniendo. Acá, solo lo que es del momento (quién abre y cómo le
  // fue en la mano); el resto (el jugador, la plata, el pillómetro, qué hizo) está en el menú, `menuHtml`.
  if(D.fase === 'fin' && s.juega && !anim && (mio || soyGM)){ const dl = s.f - s.fIni; puesto = dl > 0 ? `+${dl}` : dl < 0 ? `−${-dl}` : 'Ni gana ni pierde'; }
  else if(saJuega()) puesto = saTarjetaTxt(s);
  else if(D.fase === 'sorteo' && D.sorteo){   // (también los parroquianos tiran para abrir, desde el 2026-12-20)
    const S = D.sorteo, P = S.ppt;
    if(P && P.quienes.includes(s.id)) puesto = P.elige[s.id] ? '✊✋✌ ya eligió' : '✊✋✌ eligiendo…';
    else if(S.quienes.includes(s.id)) puesto = S.tiros[s.id] != null ? `🎲 sacó ${S.tiros[s.id]}` : '🎲 tiene que tirar';
    else if(s.id === D.abrioAntes) puesto = 'Abrió la mano anterior';
  }
  else if(D.fase === 'apertura' && s.id === D.abre) puesto = '👑 Abre la mano';
  // 🎲 El botón de tirar, sobre la propia tarjeta (dueño, 2026-12-20: «quiero que aparezca un botón sobre la misma tarjeta del personaje»).
  // El d20 de la avivada (el propio) y el de volver a tirar, también; y en la pantalla del GM, los de los parroquianos sobre su tarjeta
  // (dueño, 2026-12-20: «muchas tiradas del GM requerían que yo abriera el panel lateral… que aparezca el botón del dado en la mesa»).
  const tirarEnTarjeta = dadoAvivadaTarjeta(s, mio) || dadoParroTarjeta(s) || (mio && D.fase === 'apuesta' && !anim && faltaTirar(s.id)
    ? `<button type="button" class="tirar-tarjeta" data-tirar-dado="${esc(s.id)}" title="Tirar tu ${TC.DADO[D.copa]}"><span class="tt-sombra"><span class="tt-forma ${TC.DADO[D.copa]}">${TC.CARAS[D.copa]}</span></span><span class="tt-txt">🎲 ${TC.faltaExtra(D, s.id) ? 'Tirar otro' : 'Tirar'} ${TC.DADO[D.copa]}</span></button>`
    // (y el d20 para ver quién abre, dueño, 2026-12-20: «el botón de tirar el d20 podría aparecer directamente junto a su tarjeta»)
    : mio && D.fase === 'sorteo' && D.sorteo && !D.sorteo.ppt && D.sorteo.quienes.includes(s.id) && D.sorteo.tiros[s.id] == null && !tirandoSorteo
    ? `<button type="button" class="tirar-tarjeta" data-sorteo-tarjeta="${esc(s.id)}" title="Tirar el d20 para ver quién abre"><span class="tt-sombra"><span class="tt-forma d20">20</span></span><span class="tt-txt">🎲 ¿Quién abre? Tirar d20</span></button>` : '');   // (dueño, 2026-12-20: grande, toda la tarjeta, con la forma del dado)
  const vis = dadosQueVeo(s);
  const enJuego = s.juega && (TC.enJuego(D) || (D.fase === 'fin' && celebrada !== D.mano));
  const g = globos.get(s.id);
  // Lo que lleva puesto en la mano, sobre el borde de arriba (dueño, 2026-12-19): «sobre el borde, cuántos pusiste ya».
  const tv = totalVisto(s, mio);
  const ponTxt = enJuego && tv ? `<div class="puso-borde">🪙 ${tv}</div>` : '';
  return `${ponTxt}${g ? `<div class="globo ${g.tipo || 'dice'}" style="animation-delay:-${Date.now() - (g.t0 || Date.now())}ms">${esc(g.txt)}</div>` : ''}<div class="nombre">${soyGM && s.tipo === 'parro' ? P.icono + ' ' : ''}${esc(s.n)}</div>
    ${sumaTarjeta(s, vis)}${tirarEnTarjeta ? tirarEnTarjeta : puesto ? `<div class="puesto">${esc(puesto)}</div>` : ''}${controlesGM(s)}`;
}
// 🎲 Un botón con la forma del dado (dueño, 2026-12-20: «siempre los botones con la forma del dado como la diseñamos ya»).
const botonDado = (attr, k, txt, title, clase) => `<button type="button" class="tirar-tarjeta${clase ? ' ' + clase : ''}" ${attr} title="${esc(title)}"><span class="tt-sombra"><span class="tt-forma ${TC.DADO[k]}">${TC.CARAS[k]}</span></span><span class="tt-txt">${txt}</span></button>`;
// La avivada: el d20 del que la hace y el dado que vuelve a tirar (el jugador en su tarjeta; el GM, en la del parroquiano).
function dadoAvivadaTarjeta(s, mio){
  const m = D.maniobra;
  if(!m || m.a !== s.id || anim || tirandoMana) return '';
  const parro = s.tipo === 'parro';
  if(!(mio || (soyGM && parro && !parroAuto))) return '';
  if(m.paso === 'duelo' && m.ta == null) return botonDado('data-dado-mana="a"', 0, mio ? '🫣 Tirar tu d20' : `🫣 d20 · ${esc(s.n)}`, 'La avivada: el d20 contra el del tabernero');
  if(m.paso === 'retiro') return botonDado('data-dado-retiro="1"', m.k, mio ? `🎲 Volver a tirar tu ${TC.DADO[m.k]}` : `🎲 ${TC.DADO[m.k]} de nuevo · ${esc(s.n)}`, m.ok ? 'Le salió la avivada' : 'Lo pescaron: se queda con el peor');
  return '';
}
// Los dados de los parroquianos, en la pantalla del GM (si no tiran solos).
function dadoParroTarjeta(s){
  if(!soyGM || s.tipo !== 'parro' || parroAuto || anim) return '';
  // (el botón tapa la tarjeta: lleva el nombre)
  if(D.fase === 'apuesta' && faltaTirar(s.id) && !tirandoDados) return botonDado(`data-tirar-dado="${esc(s.id)}"`, D.copa, `🎲 ${TC.faltaExtra(D, s.id) ? 'Otro' : 'Tirar'} ${TC.DADO[D.copa]} · ${esc(s.n)}`, `Tirar el ${TC.DADO[D.copa]} de ${s.n}`);
  if(parrosSinTirar().includes(s.id) && !tirandoSorteoParros) return botonDado(`data-sorteo-parro="${esc(s.id)}"`, 0, `🎲 d20 · ${esc(s.n)}`, `Tirar el d20 de ${s.n} para ver quién abre`);
  return '';
}
// Afuera de la mesa, a la izquierda, si hay lugar; si no, en el primer rincón de la sala que no pise tarjetas, cubiletes ni el centro.
function ubicarDadoTab(el, sala){
  const R = sala.getBoundingClientRect();
  if(R.left >= 190) return;
  el.classList.add('adentro');
  const otros = [...sala.querySelectorAll('.asiento,.vasos,#centro > *')].map(e => e.getBoundingClientRect());
  const pisa = b => otros.some(o => b.left < o.right + 6 && b.right > o.left - 6 && b.top < o.bottom + 6 && b.bottom > o.top - 6);
  const lugares = [['left', 50], ['left', 14], ['left', 86], ['right', 50], ['right', 14], ['right', 86]];
  for(const [l, y] of lugares){
    el.style.left = el.style.right = ''; el.style[l] = '1%'; el.style.top = y + '%';
    if(!pisa(el.getBoundingClientRect())) return;
  }
  el.style.left = '1%'; el.style.right = ''; el.style.top = '14%';
}
// El d20 del tabernero en la avivada (solo en la pantalla del GM).
// Está a la vista desde que empieza la avivada hasta que el GM lo tira, también mientras rueda el dado del parroquiano (T6, dueño, 2026-12-25).
const tocaDadoTab = () => { const m = D && D.maniobra; return !!(soyGM && m && m.paso === 'duelo' && m.tb == null && !defensor(m) && tirandoMana !== 'b'); };
let dadoTabPide = 0;   // la avivada en la que el GM lo tocó con otro dado rodando: sale apenas termina
function tirarD20Tab(){
  if(!tocaDadoTab()) return;
  if(tirandoMana){ dadoTabPide = D.maniobra.n; pintarSala(); return; }
  tirarD20Mana('b');
}
function dadoTaberneroHtml(){
  if(!tocaDadoTab()) return '';
  const m = D.maniobra, a = D.sillas.find(x => x.id === m.a), que = `${a ? a.n : 'Alguien'} quiere ${NOMBRE_MANA(m)}`, va = dadoTabPide === m.n;
  return `<div class="centro-dado${va ? ' va' : ''}">${botonDado('data-dado-mana="b"', 0, `<b>${va ? '🍺 Ya sale tu d20…' : '🍺 ¡Tirá tu d20!'}</b><small>${esc(que)}</small>`, va ? 'Sale apenas termine de rodar el otro dado' : 'Tirar el d20 del tabernero', 'tirar-centro')}</div>`;
}
// 🎲 Cuánto suman los dados que se ven, dentro de la tarjeta (dueño, 2026-12-20: «el "Va 4" suelto no se entiende a qué hace referencia»).
// Los dados de esa silla que ve esta pantalla: los propios, los que están a la vista, los espiados y, el GM, los de sus parroquianos.
const seMuestran = s => D.fase === 'fin' && D.mostrar && !anim && !s.fuera && s.juega;
const esMio = s => s.tipo === 'pj' && s.uid === yo;
const dadosQueVeo = s => [0, 1, 2].filter(k => s.d[k] != null && k <= copaVista() && (k === 2 || esMio(s) || seMuestran(s) || (soyGM && s.tipo === 'parro') || sabeYo(s.id, k)));
const valorDado = (s, k) => s.d[k] + (s.x[k] || 0);
function sumaTarjeta(s, vis){
  if(!s.juega || s.fuera || !vis.length) return '';
  return `<div class="suma-tarjeta">🎲 <b>${vis.reduce((a, k) => a + valorDado(s, k), 0)}</b></div>`;
}
// Qué está haciendo, en una línea.
function estadoTxt(s, i, mio){
  if(saJuega()) return (saTarjetaTxt(s) || (mio ? 'Jugás esta mano' : 'Juega esta mano')) + (s.sale ? ' · se levanta al terminar' : '');
  const fin = s.sale ? ` · ${mio ? 'te levantás' : 'se levanta'} al terminar` : '';
  if(D.fase === 'apuesta'){
    if(!s.juega) return 'No juega esta mano' + fin;
    if(s.fuera) return (mio ? 'Te retiraste' : 'Se retiró') + fin;
    if(faltaTirar(s.id)){
      // 🎉 «Invita la casa» lo ve solo el que tira (y el GM, en sus parroquianos); en la copa a la vista, todos (dueño, 2026-12-22).
      const casa = TC.faltaExtra(D, s.id) && (D.copa === 2 || mio || (soyGM && s.tipo === 'parro'));
      return `${casa ? '🎉 ¡Invita la casa! ' : ''}${mio ? 'Te falta' : 'Le falta'} tirar ${casa ? 'otro' : 'el'} ${TC.DADO[D.copa]}${fin}`;
    }
    if(D.turno === i && !anim){ const dif = mio ? Math.min(D.apuesta - s.puesto, s.f) : D.apuesta - s.puesto;   // (de otro, sin delatar cuánto le queda)
      return (mio ? `Te toca: ${dif > 0 ? `para seguir, ${dif}` : 'podés pasar gratis'}` : `Le toca: ${dif > 0 ? `para seguir, ${dif}` : 'puede pasar gratis'}`) + fin; }
    return (TC.ultimaJugadaTxt(D, s, mio) || (mio ? 'Esperando tu turno' : 'Esperando su turno')) + fin;
  }
  if(D.fase === 'fin' && s.juega){
    if(anim) return 'Levantando las copas…';
    const dl = s.f - s.fIni, gana = (D.ganan || []).includes(i);
    const como = saEs() ? (gana ? '🏆 Ganó el grupo' : 'Ganó la casa') : s.fuera ? (mio ? 'Te retiraste' : 'Se retiró') : gana ? (mio ? '🏆 Ganaste la mano' : '🏆 Ganó la mano') : (mio ? 'Perdiste la mano' : 'Perdió la mano');
    return como + (mio || soyGM ? ` (${dl > 0 ? '+' + dl : dl < 0 ? '−' + -dl : 'ni gana ni pierde'})` : '') + fin;   // (cuánto, solo el dueño y el GM)
  }
  if(D.fase === 'sorteo' && D.sorteo){
    const S = D.sorteo, P = S.ppt;
    if(P && P.quienes.includes(s.id)) return P.elige[s.id] ? 'Piedra, papel o tijera: ya eligió' : 'Piedra, papel o tijera: eligiendo…';
    if(S.quienes.includes(s.id)) return S.tiros[s.id] != null ? `Para abrir sacó ${S.tiros[s.id]}` : `${mio ? 'Te falta' : 'Le falta'} tirar el d20 para ver quién abre`;
    return s.id === D.abrioAntes ? 'Abrió la mano anterior' : 'No entra en el sorteo';
  }
  if(D.fase === 'apertura' && s.id === D.abre) return mio ? '👑 Abrís la mano' : '👑 Abre la mano';
  return 'Esperando la próxima mano';
}
function menuHtml(s, i){
  const mio = esMio(s), parro = s.tipo === 'parro', P = TC.PERSONAS[s.pers], revela = seMuestran(s), vis = dadosQueVeo(s);
  const fila = (a, b) => `<div class="mt-f"><span>${a}</span><b>${b}</b></div>`;
  const enMano = s.juega && (TC.enJuego(D) || D.fase === 'fin');
  const salio = k => s.d[k] != null && k <= copaVista();
  let dados = '';
  if(enMano && !saEs()){
    const nota = k => !salio(k) ? 'sin tirar' : k === 2 || revela ? 'a la vista' : !mio && !parro && vis.includes(k) ? 'lo espiaste' : !soyGM && parro && vis.includes(k) ? 'lo espiaste' : 'tapado';
    dados = [0, 1, 2].map(k => `<div class="${vis.includes(k) ? '' : 'no'}"><b class="${TC.DADO[k]}">${vis.includes(k) ? valorDado(s, k) : salio(k) ? '?' : ''}</b>${nota(k)}</div>`).join('');
    const suma = vis.reduce((a, k) => a + valorDado(s, k), 0), tapados = [0, 1, 2].filter(k => salio(k) && !vis.includes(k)).length, todos = vis.length === 3;
    const faltan = tapados ? `, y falta${tapados > 1 ? 'n dos dados tapados' : ' un dado tapado'}` : '';
    const propios = mio || (soyGM && parro);   // (los ve enteros aunque estén tapados para los demás)
    const frase = s.fuera ? `Ya no cuentan: ${mio ? 'te retiraste' : 'se retiró'}`
      : !vis.length ? (tapados ? 'Todavía no le ves ninguno' : mio ? 'Todavía no tiraste' : 'Todavía no tiró')
      : propios && !revela ? `${todos ? 'Suman' : 'Por ahora suman'} ${suma}. Los demás ${salio(2) ? `solo ${mio ? 'te' : 'le'} ven el ${valorDado(s, 2)}` : `no ${mio ? 'te' : 'le'} ven ninguno`}`
      : todos ? `Suman ${suma}` : `Le ves ${suma}${faltan}`;
    // Quién vio cada uno (las mismas reglas que el 👁 de los cubiletes: el espiado no se entera hasta que se muestran los dados, T7).
    const ojos = [0, 1].map(k => [k, salio(k) ? TC.vistoPor(D, s.id, k, {todo: soyGM, revela, mio}).map(nombreSilla) : []]).filter(x => x[1].length)
      .map(([k, q]) => `<div class="mt-ojo">👁 ${esc(q.join(', '))} ${q.length > 1 ? 'vieron' : 'vio'} ${mio ? 'tu' : 'su'} ${TC.DADO[k]}</div>`).join('');
    dados = `<h4>${mio ? 'Tus' : 'Sus'} dados</h4><div class="mt-dados">${dados}</div><div class="mt-suma">${frase}</div>${ojos}`;
  }
  // La plata que le queda a otro, solo el GM (dueño, 2026-12-19: si no, se deduce quién robó del pozo).
  const q = mio ? quedaFicha(s) : null;
  const plata = [
    mio || soyGM ? fila(`${mio ? 'Te' : 'Le'} queda en la mesa`, s.f) : '',
    enMano && D.fase === 'apuesta' ? fila(`${mio ? 'Pusiste' : 'Puso'} en esta ronda`, s.puesto) : '',
    enMano ? fila(`${mio ? 'Pusiste' : 'Puso'} en toda la mano`, totalVisto(s, mio)) : '',
    mio ? fila('Tenés guardado en la ficha', q == null ? '…' : q) : '',
  ].join('');
  const v = s.pillo || 0;
  return `<h3>${soyGM && parro ? P.icono + ' ' : ''}${esc(s.n)}</h3><div class="mt-quien det-quien">${mio ? 'Vos' : parro ? `Parroquiano${soyGM ? ` · <b>${esc(P.nombre)}</b>` : ''}` : apodoDe(s.uid) ? `Lo juega <b>${esc(apodoDe(s.uid))}</b>` : 'Personaje'}</div>
    <div class="mt-estado">${esc(estadoTxt(s, i, mio))}</div>${dados}${plata ? `<h4>${mio ? 'Tu' : 'La'} plata</h4>${plata}` : ''}
    ${pilloVisible(s) ? `<h4>Pillómetro</h4><div class="mt-f"><span>${esc(TC.tituloPillo(v))}</span><b>${v > 0 ? '🦊 +' : '🐈‍⬛ −'}${Math.abs(v)}</b></div>` : ''}
    ${soyGM && parro ? `<h4>Cómo juega</h4><div>${esc(P.actitud)}</div>` : ''}`;
}
// Mientras tenés que apostar o tirar, el tuyo no se abre solo al pasar el mouse, para no tapar los botones (tocando la tarjeta, sí).
const ocupado = id => { const i = D ? D.sillas.findIndex(s => s.id === id) : -1; return i >= 0 && esMio(D.sillas[i]) && ((D.fase === 'apuesta' && D.turno === i && !anim) || !!document.querySelector(`#sala .asiento[data-sid="${CSS.escape(id)}"] .tirar-tarjeta`)); };
function cerrarMenu(){ clearTimeout(menuReloj); menuDe = ''; menuFijo = false; const m = $('#menu-tarjeta'); if(m) m.remove(); }
function abrirMenu(id, fijo){ clearTimeout(menuReloj); if(menuDe !== id){ cerrarMenu(); menuDe = id; } menuFijo = !!fijo; pintarMenu(); }
function clicTarjeta(id){
  if(menuDe === id && (menuFijo || conDedo)) return cerrarMenu();
  abrirMenu(id, true);
}
function mirarTarjetas(sala){
  if(sala.dataset.menu) return;
  sala.dataset.menu = '1';
  document.addEventListener('pointerdown', ev => { conDedo = ev.pointerType === 'touch'; if(menuDe && !(ev.target.closest && ev.target.closest('.asiento[data-sid]'))) cerrarMenu(); }, true);
  document.addEventListener('pointerover', ev => {
    if(ev.pointerType === 'touch') return;
    const a = ev.target.closest && ev.target.closest('#sala .asiento[data-sid]:not(.se-va)'), id = a && !ev.target.closest('.ctl') ? a.dataset.sid : '';
    if(id === menuDe){ clearTimeout(menuReloj); return; }
    if(menuFijo && !id) return;   // (abierto con un clic: queda hasta tocar en otro lado)
    clearTimeout(menuReloj);
    // Un respiro antes de abrir y de cerrar: que no parpadee al cruzar la mesa ni cuando la tarjeta se vuelve a dibujar.
    menuReloj = setTimeout(() => { if(!id) cerrarMenu(); else if(!ocupado(id)) abrirMenu(id); else cerrarMenu(); }, id ? 160 : 90);
  });
  window.addEventListener('scroll', () => { if(menuDe) pintarMenu(); }, {passive: true});
  document.addEventListener('keydown', ev => { if(ev.key === 'Escape' && menuDe) cerrarMenu(); });
}
function pintarMenu(){
  if(!menuDe) return;
  const sala = $('#sala'), i = D ? D.sillas.findIndex(s => s.id === menuDe) : -1, a = i >= 0 && sala.querySelector(`.asiento[data-sid="${CSS.escape(menuDe)}"]:not(.se-va)`);
  if(!a || (!menuFijo && ocupado(menuDe))) return cerrarMenu();
  let m = $('#menu-tarjeta');
  if(!m){ m = document.createElement('div'); m.id = 'menu-tarjeta'; document.body.appendChild(m); }   // (suelto, por encima de todo: si hace falta, tapa el panel antes que la mesa)
  const html = menuHtml(D.sillas[i], i);
  if(m.dataset.html !== html){ m.dataset.html = html; m.innerHTML = html; }
  ubicarMenu(m, a, sala);
}
// Al lado de la tarjeta donde menos tape: primero, los cubiletes y los dados; después, las otras tarjetas, la barra de apuestas y el centro.
function ubicarMenu(m, a, sala){
  const c = a.getBoundingClientRect(), G = 12, der = document.documentElement.clientWidth - 8;
  m.style.zoom = 1;
  const z = Math.min(1, (window.innerHeight - 16) / m.offsetHeight, (der - 8) / m.offsetWidth);
  m.style.zoom = z;
  const r0 = m.getBoundingClientRect(), W = r0.width, H = r0.height;
  const cajas = (sel, peso) => [...sala.querySelectorAll(sel)].filter(e => e !== a).map(e => ({r: e.getBoundingClientRect(), peso}));
  const mios = `.vasos[data-vsid="${CSS.escape(menuDe)}"]`;
  const otros = [...cajas(mios, 30), ...cajas(`.vasos:not([data-vsid="${CSS.escape(menuDe)}"])`, 4), ...cajas('.barra-turno', 5), ...cajas('.centro-tirar,.centro-otra,.centro-dado', 5), ...cajas('.asiento', 3), ...cajas('#centro', 1.5), ...['#panel', '#panel-gm', '#estado-mesa'].map(q => $(q)).filter(Boolean).map(e => ({r: e.getBoundingClientRect(), peso: 1})), {r: c, peso: 8}];
  const X = [c.left + c.width / 2 - W / 2, c.left, c.right - W, c.right + G, c.left - G - W], Y = [c.bottom + G, c.top - G - H, c.top, c.bottom - H, c.top + c.height / 2 - H / 2];
  let mejor = null;
  for(const x0 of X) for(const y0 of Y){
    const x = Math.max(8, Math.min(der - W, x0)), y = Math.max(8, Math.min(window.innerHeight - 8 - H, y0));
    let costo = (Math.abs(x + W / 2 - c.left - c.width / 2) + Math.abs(y + H / 2 - c.top - c.height / 2)) * 4;   // (cerca de su tarjeta)
    otros.forEach(({r, peso}) => { costo += peso * Math.max(0, Math.min(x + W, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + H, r.bottom) - Math.max(y, r.top)); });
    if(!mejor || costo < mejor.costo) mejor = {x, y, costo};
  }
  m.style.left = mejor.x / z + 'px'; m.style.top = mejor.y / z + 'px';
}
// (dueño, 2026-12-20: «si se pudieran igualar los criterios»): la tarjeta del GM tiene la misma altura que la del jugador. Lo que ve de más
// va en el mismo renglón (los DDE, al lado de la personalidad) o en una esquina (el pillómetro), así la mesa no la achica más.
// 🦊 El pillómetro en la tarjeta: lo positivo lo ven solo el dueño y el GM (las avivadas que salen bien son secretas); lo negativo, todos.
// 🪑 Armando la mesa, el GM maneja cada silla desde la misma tarjeta (dueño, 2026-12-19): ✏️ y ✕ en las esquinas de arriba, ◀ ▶ sobre el
// borde de abajo. Mientras se juega una mano no se mueve nadie (y a un parroquiano no se lo manda a la barra).
function controlesGM(s){
  if(!soyGM || !D || anim) return '';
  const entreManos = D.fase === 'espera' || (D.fase === 'fin' && D.liquidada);
  const mover = !TC.enJuego(D) && D.sillas.length > 1;
  const quitar = s.tipo === 'pj' || entreManos;
  return `${s.tipo === 'parro' ? `<button type="button" class="ctl ctl-editar" data-gm-editar="${esc(s.id)}" title="Nombre, personalidad y monedas">✏️</button>` : ''}
    ${quitar ? `<button type="button" class="ctl ctl-quitar" data-gm-levantar="${esc(s.id)}" title="${s.tipo === 'parro' ? 'Mandarlo a la barra' : 'Levantarlo de la mesa'}">✕</button>` : ''}
    ${mover ? `<div class="ctl-mover"><button type="button" class="ctl" data-gm-mover="${esc(s.id)}" data-paso="-1" title="Cambiarlo de lugar con el de al lado">◀</button><button type="button" class="ctl" data-gm-mover="${esc(s.id)}" data-paso="1" title="Cambiarlo de lugar con el de al lado">▶</button></div>` : ''}`;
}
// 🦊 Un pillómetro chico en la placa (dueño, 2026-12-20: «que se mostrara su pillómetro, una versión reducida junto a su tarjeta»): el GM lo ve
// siempre; los jugadores, solo cuando es negativo (que lo pescaron es público; lo que le salió bien, no). El propio está al costado de la pantalla.
// Solo los parroquianos (dueño, 2026-12-20: «el pillómetro integrado era para los parroquianos»): los jugadores tienen el suyo al costado.
const pilloVisible = s => { const v = s.pillo || 0; return !!v && s.tipo === 'parro' && (soyGM || v < 0); };
// 🦊 El pillómetro de cada jugador, al costado de la pantalla (dueño, 2026-12-19): siete focos de feria de +3 (verde) a −3 (rojo); el del
// medio, amarillo, siempre prendido. Se prenden del medio hasta donde estás.
// ❓ Las reglas del pillómetro, en el globo del circulito «?» (dueño, 2026-12-21: «un circulito con un signo de interrogación en el que puedan
// apoyar el mouse y expliquen ahí las reglas»). Reemplaza al «sin explicar de más» del 2026-12-19.
const PILLO_AYUDA = `<b>🦊 El pillómetro</b>
  <p>Va de <b>−3 a +3</b>. Cada punto te suma (o te resta) 1 en la tirada de tus avivadas.</p>
  <p>✅ <b>Avivada que sale bien:</b> sube 1, hasta +3.</p>
  <p>🚨 <b>Si te pescan en positivo, te pasaste de pillo:</b> se da vuelta a negativo (+2 → −2), se entera toda la mesa y dejás en el pozo la mitad de la <span class="glos" title="${GLOS_APUESTA}">apuesta</span>.</p>
  <p>😬 <b>Si te pescan en 0 o en negativo:</b> baja 1, hasta −3, sin multa.</p>
  <p>⏳ <b>En negativo se van olvidando:</b> sube 1 por cada ronda de apuestas, hasta 0.</p>
  <p>🔄 <b>En negativo, si hacés una avivada y te sale bien,</b> se da vuelta a positivo con el mismo número (−3 → +3).</p>
  <p class="pm-rangos">😎 +3 El más capito · 😏 +2 Zarpado · 🙂 +1 Pillo · 😐 0 Ni fu ni fa · 😅 −1 Medio pete · 🤡 −2 Salame · 🥴 −3 Pobre diablo</p>`;
function pintarPillometro(){
  let el = $('#pillometro');
  const mias = D && !saEs() ? mios() : [];
  if(!mias.length){ if(el) el.hidden = true; return; }
  if(!el){ el = document.createElement('div'); el.id = 'pillometro'; document.body.appendChild(el); }
  const v = D.sillas[mias[0]].pillo || 0, M = TC.PILLO_MAX, t = TC.tituloPillo(v);
  const focos = [];
  for(let k = M; k >= -M; k--){
    const prendido = k === 0 || (v > 0 && k > 0 && k <= v) || (v < 0 && k < 0 && k >= v);
    const seApaga = pilloAlivio && pilloAlivio.hasta > Date.now() && k === pilloAlivio.k;
    focos.push(`<span class="foco f${k < 0 ? 'm' + -k : k}${prendido ? ' on' : ''}${k === v ? ' aca' : ''}${seApaga ? ' se-apaga' : ''}" title="${k > 0 ? '+' : ''}${k}${TC.tituloPillo(k) ? ' · ' + TC.tituloPillo(k) : ' · Ni fu ni fa'}${k === v ? ' (vos, ahora)' : ''}"></span>`);
  }
  const CARA = {3: '😎', 2: '😏', 1: '🙂', 0: '😐', '-1': '😅', '-2': '🤡', '-3': '🥴'};   // (dueño, 2026-12-19)
  const html = `<div class="pm-caja"><div class="pm-cara" title="${esc(t || 'Ni fu ni fa')}: ${v > 0 ? '+' : ''}${v} a tu próxima avivada">${CARA[v] || '😐'}</div><div class="pm-num">${v > 0 ? '+' : ''}${v}</div>${t ? `<div class="pm-txt">${esc(t)}</div>` : ''}</div>
    <div class="pm-barra"><div class="pm-tit">🦊</div>${focos.join('')}<div class="pm-tit">🐈‍⬛</div></div><div class="pm-ayuda" tabindex="0" aria-label="Cómo funciona el pillómetro">?<div class="pm-globo">${PILLO_AYUDA}</div></div>${pilloAlivio && pilloAlivio.hasta > Date.now() ? `<div class="pm-aviso">${pilloAlivio.v === 0 ? '😐 Ya se olvidaron de tu avivada' : '😅 Se van olvidando de tu avivada'}</div>` : ''}`;   // (dueño, 2026-12-19: la carita y el número, en una cajita arriba)
  if(el.dataset.v !== String(v)){ el.innerHTML = html; el.dataset.v = String(v); }
  el.removeAttribute('title');   // (el globo del «?» explica; el título general tapaba)
  el.hidden = false;
}
// ¿Alguna de mis sillas sabe ese dado? (lo espió, o se lo mostraron)
const sabeYo = (id, k) => !!D && mios().some(i => TC.sabe(D, D.sillas[i].id, id, k));
// 📜 La crónica y ⚙ el panel, en cajones (dueño, 2026-12-20, la maqueta: «la mesa ocupa todo el ancho»). El panel se puede esconder y se
// vuelve a abrir solo cuando te toca hacer algo; la crónica se abre con su botón, que cuenta lo nuevo que no viste.
const ladoGuardado = () => { try{ return localStorage.getItem('tabernaPanel') !== '0'; }catch(_){ return true; } };
function ponerLado(abierto){
  document.body.classList.toggle('sin-lado', !abierto);
  const b = $('#btn-panel'); if(b){ b.classList.toggle('abierto', abierto); b.classList.remove('llama'); }
  try{ localStorage.setItem('tabernaPanel', abierto ? '1' : '0'); }catch(_){}
  setTimeout(ajustarEscala, 400);
}
let necesitoVisto = '';
function abrirLadoSiMeToca(){
  const t = estadoMesaTxt(), toca = /^(👉|👑 Abrís|🫣 Tu avivada|🎲 ¿Quién abre\? Tirá|🍺 Mesa abierta|🏆 Mano terminada: pagá|🍺 Cuando quieras)/.test(t) && !/tarjeta/.test(t);
  const clave = toca ? t : '';
  if(clave && clave !== necesitoVisto && document.body.classList.contains('sin-lado')){
    if(/^(🍺|🏆)/.test(t)) $('#btn-panel').classList.add('llama');   // (lo del tabernero: solo avisa, no le abre el panel)
    else { document.body.classList.remove('sin-lado'); setTimeout(ajustarEscala, 400); }
  }
  necesitoVisto = clave;
}
let cronicaVista = null;
function pintarCronica(){
  const L = (anim && !(D && D.aj) ? logMostrado : (D && D.log)) || [];
  const c = $('#cronica'), abierta = !c.hidden;
  if(abierta){ const f = $('#cronica-flota'); if(f) f.replaceChildren(); }
  if(abierta || cronicaVista == null) cronicaVista = L[0] || '';
  const i = cronicaVista ? L.indexOf(cronicaVista) : L.length, nuevas = i < 0 ? Math.min(L.length, 9) : i;
  const b = $('#cronica-nuevas'); if(b){ b.hidden = !nuevas; b.textContent = nuevas > 9 ? '9+' : nuevas; }
  flotarCronica(L, abierta);
  if(!abierta) return;
  c.innerHTML = `<button type="button" class="cajon-cerrar" onclick="document.getElementById('btn-cronica').click()" title="Cerrar">✕</button><h3>Crónica de la mesa</h3><ol>${L.map(t => `<li${/^— Mano/.test(t) ? ' class="mano"' : ''}>${esc(t)}</li>`).join('') || '<li>Todavía no pasó nada.</li>'}</ol>`;
}

// 📜 Lo nuevo de la crónica asoma debajo de su botón y se va solo (dueño, 2026-12-20). No con la crónica abierta ni al entrar.
let cronicaFlotada = null;
function flotarCronica(L, abierta){
  const antes = cronicaFlotada; cronicaFlotada = L[0] || '';
  if(antes == null || abierta || !L.length) return;
  const k = antes ? L.indexOf(antes) : L.length;
  if(k <= 0) return;
  const nuevas = L.slice(0, Math.min(k, 3)).reverse();
  let caja = $('#cronica-flota');
  if(!caja){ caja = document.createElement('div'); caja.id = 'cronica-flota'; caja.setAttribute('aria-live', 'polite'); document.body.appendChild(caja); }
  const r = $('#btn-cronica').getBoundingClientRect();
  caja.style.top = Math.round(r.bottom + 8) + 'px'; caja.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px';
  nuevas.forEach((t, n) => {
    const el = document.createElement('div');
    el.className = 'cf-msg' + (/^— Mano/.test(t) ? ' mano' : '');
    el.textContent = t; el.style.animationDelay = (n * 0.25) + 's';
    el.onclick = () => $('#btn-cronica').click();
    caja.appendChild(el);
    setTimeout(() => el.classList.add('se-va'), 6000 + n * 250);
    setTimeout(() => el.remove(), 6700 + n * 250);
  });
  while(caja.children.length > 4) caja.firstElementChild.remove();
}

// ---------- El panel del jugador ----------
function pintarPanel(){ conservando($('#panel'), pintarPanel0); }
function pintarPanel0(){
  const p = $('#panel');
  if(SITIO) document.body.classList.toggle('aviso', !D);
  if(!D && DUELO){
    p.innerHTML = '<h2>No hay una mesa abierta</h2><p>' + (SITIO ? 'La partida se cerró. Abrí otra acá mismo: el enlace sigue sirviendo.' : 'Abrí una y esperá al otro, o invitalo.') + '</p><div class="botones"><button type="button" class="prin" id="btn-duelo-abrir">♟️ Abrir la mesa</button></div><p class="chico"><button type="button" class="mini" data-reglas-de="ajedrez">Reglas del juego</button> <a href="' + INICIO + '">Volver al inicio</a></p>';
    $('#btn-duelo-abrir').onclick = () => dueloAbrir(); p.querySelector('[data-reglas-de]').onclick = () => abrirReglas(false, 'ajedrez'); return;
  }
  if(!D){
    p.innerHTML = soyGM ? `<h2>¿A qué se juega?</h2><p>Los jugadores se sientan desde el 🍺 del mapa.</p>
      <div class="elige-juego"><button type="button" id="btn-abrir"><b>🥃 Tres copas</b><small>Todos contra todos, con parroquianos. Tres dados, tres rondas de apuestas: gana la suma más alta.</small></button>
        <button type="button" id="btn-abrir-sanata"><b>🤥 Sanata</b><small>El grupo contra vos. Tirás tres dados tapados, decís cuánto tenés y deciden si te creen.</small></button>
        <button type="button" id="btn-abrir-ajedrez"><b>♟️ Ajedrez Pintoísta</b><small>Contra vos, un duelo o por equipos, en un tablero. Cada héroe tiene su ataque y dos skills. Gana el que voltea a todos.</small></button>
        <button type="button" id="btn-practicar"><b>🤖 Practicar ajedrez</b><small>Vos solo contra la compu, en tu pantalla y sin plata.</small></button></div>
      <p class="chico">Reglas: <button type="button" class="mini" data-reglas-de="tres">Tres copas</button> <button type="button" class="mini" data-reglas-de="sanata">Sanata</button> <button type="button" class="mini" data-reglas-de="ajedrez">Ajedrez</button></p>`
      : `<h2>No hay una mesa abierta</h2><p>Cuando el tabernero (el GM) abra una, la vas a ver acá. Al ajedrez pueden jugar sin él:</p>
      <div class="elige-juego"><button type="button" id="btn-abrir-ajedrez"><b>♟️ Abrir una mesa de ajedrez</b><small>Un duelo o dos equipos. Por plata, el GM tiene que estar conectado.</small></button>
        <button type="button" id="btn-practicar"><b>🤖 Practicar ajedrez</b><small>Vos solo contra la compu, en tu pantalla y sin plata.</small></button></div>
      <p class="chico"><button type="button" class="mini" data-reglas-de="ajedrez">Reglas del ajedrez</button></p>`;
    const b = $('#btn-abrir'), b2 = $('#btn-abrir-sanata'); if(b) b.onclick = () => abrirMesa(''); if(b2) b2.onclick = () => abrirMesa('sanata'); if($('#btn-abrir-ajedrez')) $('#btn-abrir-ajedrez').onclick = () => abrirMesa('ajedrez'); if($('#btn-practicar')) $('#btn-practicar').onclick = abrirPractica;
    p.querySelectorAll('[data-reglas-de]').forEach(x => { x.onclick = () => abrirReglas(false, x.dataset.reglasDe); });
    return;
  }
  const yoSillas = mios();
  let h = '';
  // Mi turno
  const t = D.fase === 'apuesta' && !anim ? D.turno : -1;
  const miTurno = t >= 0 && D.sillas[t] && D.sillas[t].tipo === 'pj' && D.sillas[t].uid === yo;
  if(D.fase === 'apuesta' && !anim) yoSillas.forEach(i => { if(faltaTirar(D.sillas[i].id)) h += tirarHtml(D.sillas[i]); });
  if(D.fase === 'apuesta' && !anim && D.maniobra && D.maniobra.paso === 'duelo' && defensor(D.maniobra) && esMia(D.maniobra.b) && D.maniobra.tb == null) h += defensaHtml();
  if(ajEs()) h += ajPanelHtml();
  else if(saEs()) h += saPanelHtml();
  else if(miTurno && D.maniobra) h += maniobraHtml();
  else if(miTurno){
    const s = D.sillas[t], dif = D.apuesta - s.puesto, ef = TC.efectivo(D, t);
    const igu = Math.min(dif, ef);
    h += `<h2>Te toca, ${esc(s.n)}</h2>
      <p>${dif > 0 ? `Para seguir tenés que poner <b>${dif}</b>${igu < dif ? ` (tenés ${ef}: vas con todo)` : ''}.` : 'Nadie subió: podés pasar gratis.'} Tenés <b>${s.f}</b> doblones${ef < s.f ? `; más de <b>${ef}</b> no tiene sentido: nadie más que sigue puede llegar a igualarlo` : ''}.</p>
      <div class="botones">
        <button class="prin" id="btn-igu">${dif > 0 ? (igu < dif ? `Ir con todo (${igu})` : `Igualar (${dif})`) : 'Pasar'}</button>
        ${ef > dif ? `<span class="fila"><button id="btn-sub">Subir</button><input type="number" id="in-sub" min="1" max="${ef - dif}" value="${Math.min(ef - dif, D.ante)}"></span>` : ''}
        ${dif > 0 ? '<button class="peligro" id="btn-ret">Retirarme</button>' : ''}
      </div>
      ${dif > 0 && igu >= s.f ? `<p class="chico va-todo">🪙 ${vaConTodoTxt(s)}</p>` : ''}
      ${ef > dif ? `<div class="botones">${[1, 5, 10].filter(v => v <= ef - dif).map(v => `<button class="mini" data-sub="${v}">+${v}</button>`).join('')}<button class="mini" data-sub="${ef - dif}">${ef < s.f ? 'Lo más' : 'Todo'} (${ef - dif})</button></div>` : ''}
      <p class="chico">«Subir» pone lo que hay que igualar más lo que elijas.</p>${manasHtml(t)}`;
  }
  else if(D.fase === 'apuesta' && !anim && TC.porTirar(D).length){
    if(!yoSillas.some(i => faltaTirar(D.sillas[i].id))) h += `<h2>🎲 Tiran el ${TC.DADO[D.copa]}</h2><p class="chico">Falta: ${esc(TC.porTirar(D).map(nombreSilla).join(', '))}.</p>`;
  }
  else if(D.fase === 'apuesta'){
    const s = D.sillas[t];
    h += `<h2>${anim ? 'Ruedan los dados…' : `Le toca a ${esc(s ? s.n : '…')}`}</h2>`;
    if(s && s.tipo === 'parro' && !anim) h += '<p class="chico">Está pensando.</p>';
  }
  else if(D.fase === 'fin'){
    h += `<h2>${anim ? 'Ruedan los dados…' : 'Mano terminada'}</h2>`;
    if(!anim && !D.liquidada) h += '<p class="chico">El tabernero está pagando… (hace falta que el GM tenga abierta la taberna)</p>';
  }
  else if(D.fase === 'sorteo' && D.sorteo) h += sorteoHtml();
  else if(D.fase === 'apertura') h += aperturaHtml();
  else h += `<h2>Mesa abierta</h2><p>Sentate. Cuando haya dos con monedas, tiren el d20 para ver quién abre la mano y elige la entrada.</p>`;
  // Otra mano
  if(!anim && !ajEs() && (D.fase === 'espera' || (D.fase === 'fin' && D.liquidada)) && (yoSillas.length || soyGM) || ajEs() && !anim && D.fase === 'espera' && yoSillas.length && !ajMando()){
    const pe = puedeRepartir();
    // Reparte el tabernero (dueño, 2026-12-20: «si un jugador aprieta "otra mano", al GM no le da tiempo de retirar o sumar un parroquiano»):
    // un jugador avisa que está listo y el GM, ya acomodada la mesa, reparte.
    const piden = (D.pideMano || []).filter(u => D.sillas.some(x => x.uid === u && x.tipo === 'pj'));
    const quienPide = u => D.sillas.filter(x => x.uid === u && x.tipo === 'pj').map(x => x.n).join(' y ');
    if(soyGM){
      // «Ubicación al azar» junto a «Otra mano» (dueño, 2026-12-20: «que esté dentro de este recuadro»).
      h += `<div class="botones"><button class="prin" id="btn-mano" ${pe.error ? 'disabled' : ''}>🎲 ${D.mano ? 'Otra mano' : 'Arrancar la partida'}</button>${D.sillas.length > 1 ? '<button type="button" id="btn-mezclar" title="Mezcla los lugares de todos (también con las ◀ ▶ de cada tarjeta)">🔀 Ubicación al azar</button>' : ''}</div>
        ${piden.length ? `<p class="pide-mano">🙋 ${esc(piden.map(quienPide).join(', '))} ${piden.length > 1 ? 'piden' : 'pide'} ${D.mano ? 'otra mano' : 'arrancar'}.</p>` : ''}${faltaPlataHtml(piden)}
        <p class="chico">${pe.error ? esc(pe.error) : saEs() ? 'Cada uno pone lo suyo y tirás vos.' : (D.mano ? 'Sentá o mandá a la barra a quien quieras y repartí: primero se tira el d20 para ver quién abre.' : 'Se tira el d20 para ver quién abre la primera mano.')}</p>`;
    } else {
      const ya = piden.includes(yo);
      if(D.mano) h += `<p class="chico">${ya ? 'Esperando que el tabernero reparta.' : 'Respondé en la mesa: ¿seguís con lo que tenés o traés más plata?'}</p>`;
      else h += `<div class="botones"><button class="prin" id="btn-pido" ${pe.error || ya ? 'disabled' : ''}>🙋 ${ya ? 'Ya avisaste' : D.mano ? 'Listo para otra mano' : 'Listo para arrancar'}</button></div>
        <p class="chico">${pe.error ? esc(pe.error) : ya ? 'Esperando que el tabernero reparta.' : 'Le avisa al tabernero; él reparte cuando acomodó la mesa.'}</p>`;
    }
  }
  // Mis sillas
  if(yoSillas.length){
    h += yoSillas.map(i => { const s = D.sillas[i]; return ajEs() && (ajLibre() || s.casa) ? ajPrac() ? '' : `<div class="priv">${esc(s.n)}: ${TC.enJuego(D) && s.juega ? 'estás jugando' : 'estás en la mesa'}. <button class="mini" data-levantar="${esc(s.id)}">Levantarme</button></div>` : `<div class="priv">${esc(s.n)}: tenés <b>${enMesaVe(s)}</b> doblones en la mesa${s.fIni && (TC.enJuego(D) || D.fase === 'fin') ? ` (empezaste la mano con ${s.fIni})` : ''}. <button class="mini" data-levantar="${esc(s.id)}">Levantarme</button>
      ${(TC.enJuego(D) && s.juega) || (D.fase === 'fin' && !D.liquidada) || anim ? '' : `<div class="fila fondo">${botonesPlata(s, 'mini')}<span class="chico en-ficha">${quedaFichaTxt(s)}</span></div>`}</div>`; }).join('');
  }
  // Sentarse
  const libres = misFichas.filter(f => !D.sillas.some(s => s.tipo === 'pj' && s.fichaId === f.id));
  if(ajEs()){ h += ajSentarHtml(libres);
    if(!ajPrac() && !yoSillas.length && !soyGM) h += '<p class="chico"><button type="button" class="mini" id="btn-practicar">🤖 Practicar contra la compu mientras tanto</button></p>';
    if(ajPrac() && mesaReal) h += '<div class="priv">🍺 Hay una mesa abierta. <button class="mini" id="btn-ir-mesa">Ir a la mesa</button></div>'; }
  else if(libres.length && D.sillas.length < TC.MAX_SILLAS){
    h += `<h3>Sentarse a la mesa</h3>
      <div class="botones"><button class="prin" id="btn-sentar">🪑 Sentarme</button></div>
      <p class="chico">Elegís con cuánta plata de tu ficha entrás.</p>`;
  } else if(!yoSillas.length && !misFichas.length && !soyGM) h += '<p class="chico">No tenés personajes en esta partida.</p>';
  else if(!yoSillas.length && D.sillas.length >= TC.MAX_SILLAS) h += '<p class="chico">La mesa está llena (6 sillas).</p>';
  p.innerHTML = h;
  conectarPanel();
}
// (GM) Quiénes todavía no dijeron si siguen con lo que tienen o traen más. No traba: puede repartir igual.
function faltaPlataHtml(piden){
  const f = D.mano ? D.sillas.filter(x => x.tipo === 'pj' && !x.sale && x.uid !== yo && !piden.includes(x.uid)).map(x => x.n) : [];
  return f.length ? `<p class="chico">🪙 ${esc(yJunto(f))} todavía ${f.length > 1 ? 'están viendo si traen' : 'está viendo si trae'} más plata. Podés repartir igual: ${f.length > 1 ? 'siguen con lo que tienen' : 'sigue con lo que tiene'}.</p>` : '';
}
// ---------- 🫣 Las avivadas ----------
function manasHtml(t){
  const p = TC.puedeMana(D, t);
  if(p.error) return D.sillas[t].mana === D.copa + 1 ? `<p class="chico manas-ya">🫣 Ya hiciste tu avivada de esta copa${D.copa < 2 ? `: con el ${D.copa === 0 ? 'd12' : 'd6'} vas a poder otra` : ''}.</p>` : '';
  const dado = TC.DADO[p.k];
  return `<div class="manas"><h3>🫣 Avivadas <span class="chico">(una por copa)</span></h3>
    <div class="botones">${p.espiables.map(id => { const de = TC.DADO[p.kDe(id)]; return `<button class="mini" data-espiar="${esc(id)}" title="d20 contra el del tabernero (el empate lo gana él). Si ganás, ves su ${de} y nadie se entera hasta que se muestran los dados; si te pescan, ${esc(nombreSilla(id))} ve el tuyo y se entera toda la mesa">👁 Espiar el ${de} de ${esc(nombreSilla(id))}</button>`; }).join('')}
      ${TC.maxRobo(D, t) >= 1 ? `<span class="fila"><button class="mini" id="btn-robar" title="d20 contra el tabernero (el empate lo gana él). Si ganás, te las llevás y nadie se entera hasta contar el pozo al final; si te pesca, ponés vos esa cantidad en el pozo">🪙 Robar del pozo</button><input type="number" id="in-robar" min="1" max="${TC.maxRobo(D, t)}" value="${Math.max(1, Math.floor(TC.maxRobo(D, t) / 2))}"><span class="chico">(hasta ${TC.maxRobo(D, t)})</span></span>` : ''}
      <button class="mini" id="btn-retirar-dado" title="d20 contra el tabernero (el empate lo gana él). Si ganás, te quedás con la tirada nueva; si te pesca, se entera toda la mesa y te quedás con la peor de las dos">🎲 Volver a tirar mi ${dado}</button></div></div>`;
}
async function hacerMana(fn){
  if(!D) return;
  const i = D.turno, paso = D.paso;
  const r = await conMesa(M => {
    if(M.paso !== paso || M.turno !== i) return {error: 'La mesa cambió: mirá de nuevo.'};
    return fn(M, i);
  });
  avisar(r);
}
// ---- La avivada paso a paso (dueño, 2026-12-19: «cada paso tiene que tener su momento para generar clima») ----
// Quién defiende en la avivada (dueño, 2026-12-19): al espiar, el espiado (su d20; el de un parroquiano lo tira el GM); en las otras, el tabernero.
// Espiar vuelve a ser contra el tabernero (dueño, 2026-12-20, «me arrepentí»): el espiado no tira ni se entera, salvo que te pesquen.
// (Del 2026-12-19 al 20 fue un duelo contra el espiado; se deja la función por si se vuelve a eso.)
const defensor = m => null;
const nombreDefensor = m => { const o = defensor(m); return o ? o.n : 'el tabernero'; };
const NOMBRE_MANA = m => m.tipo === 'espiar' ? `espiar el ${TC.DADO[m.k]} de ${nombreSilla(m.b)}` : m.tipo === 'robar' ? `robar ${m.cuanto} del pozo` : `volver a tirar el ${TC.DADO[m.kQuiso != null ? m.kQuiso : m.k]}`;
function maniobraHtml(){
  const m = D.maniobra, dado = TC.DADO[m.k];
  if(m.paso === 'duelo'){
    const bono = m.bono ? ` (${m.bono > 0 ? '+' : ''}${m.bono})` : '';
    return `<h2>🫣 Vas a ${esc(NOMBRE_MANA(m))}</h2>
      <p>Es tu d20${bono} contra el de ${esc(nombreDefensor(m))}. Si empatan, gana ${defensor(m) ? 'el espiado' : 'él'}.</p>
      <div class="duelo"><div class="duelo-lado"><span>Vos</span><b class="dado-duelo">${m.ta != null ? m.ta : '?'}</b></div><div class="duelo-vs">contra</div>
        <div class="duelo-lado"><span>${defensor(m) ? esc(defensor(m).n) : '🍺 Tabernero'}</span><b class="dado-duelo">${m.tb != null ? '✔' : '?'}</b></div></div>
      ${m.ta == null ? '<div class="botones"><button class="prin" id="btn-mana-d20">🎲 Tirar mi d20</button><button id="btn-mana-cancelar">✖ Mejor no</button></div>' : `<p class="chico">Esperando que tire ${esc(nombreDefensor(m))}…</p>`}`;
  }
  return `<h2>${m.ok ? '🎲 ¡Nadie te vio!' : '🚨 ¡Te pescó el tabernero!'}</h2>
    <p>${m.ok ? `Volvé a tirar tu ${dado}: te quedás con lo que salga.` : `De castigo tirás de nuevo tu ${dado} (tu dado más grande), y te quedás con el peor de los dos.`}</p>
    <div class="botones"><button class="prin" id="btn-mana-retiro">🎲 Tirar el ${dado} de nuevo</button></div>`;
}
// 🎲 Los dados de cada copa, a mano (dueño, 2026-12-19: «que aparezca el botón "tirar d20", también el d12 y el d6; que no se tiren solos»).
const faltaTirar = id => !!D && TC.porTirar(D).includes(id);
function tirarHtml(s){
  const k = D.copa, dado = TC.DADO[k];
  if(TC.faltaExtra(D, s.id)) return `<h2>🎉 ¡Invita la casa!</h2>
    <p class="chico">Sacaste ${TC.CARAS[k]}, el máximo: tirá otro ${dado} y se te suma. El botón está en tu tarjeta${yoSillasN() > 1 ? ` (${esc(s.n)})` : ''}.</p>`;
  return `<h2>🎲 ${TC.COPA ? esc(TC.COPA[k]) : 'Copa'}: tirá tu ${dado}</h2>
    <p class="chico">${k < 2 ? 'Queda debajo de tu cubilete: lo ves vos solo.' : 'Este queda a la vista de todos.'}${TC.porTirar(D).length > 1 ? ` Cuando tiren todos, arrancan las apuestas.` : ''}</p>
    <p class="chico">🎲 El botón para tirar está en tu tarjeta${yoSillasN() > 1 ? ` (${esc(s.n)})` : ''}.</p>`;   // (dueño, 2026-12-20: solo en la tarjeta)
}
const yoSillasN = () => mios().length;
let tirandoDados = false;
// Tira los dados de esta copa de esas sillas (los suyos un jugador; los de los parroquianos, o por alguien que no contesta, el GM).
async function tirarDados(ids, solo){
  if(tirandoDados || !D || !ids.length) return;
  const k = D.copa, c = TC.CARAS[k], mano = D.mano;
  tirandoDados = true;
  const t = ids.map(id => ({id, v: 1 + Math.floor(Math.random() * c), extra: TC.faltaExtra(D, id)}));
  try{
    // El GM que tira por un personaje ausente no ve lo que salió (dueño, 2026-12-20): sin dados rodando y sin número.
    const ajeno = id => { const s0 = D.sillas.find(x => x.id === id); return s0 && s0.tipo === 'pj' && !esMia(id); };
    const veo = t.filter(o => !ajeno(o.id)), noVeo = ids.filter(ajeno);   // «Tirar por todos» mezcla: se ven solo los de los parroquianos
    if(!veo.length) cartel(`🎲 Tiraste el ${TC.DADO[k]} de ${noVeo.map(nombreSilla).join(', ')} (no ves lo que sacó${noVeo.length > 1 ? 'ron' : ''})`);
    else if(!solo || !sinMovimiento()){
      if(veo.some(o => o.extra)) cartel(`¡Invita la casa! ${veo.filter(o => o.extra).map(o => nombreSilla(o.id)).join(', ')}`);
      else if(noVeo.length) cartel(`🎲 Lo de ${noVeo.map(nombreSilla).join(', ')} no lo ves`);
      await sacudir(veo.map(o => o.id), k);
      await rodar(veo.map(o => o.v), c, 1100);
    }
    const r = await conMesa(M => {
      if(M.mano !== mano || M.copa !== k) return {error: 'La copa ya cambió.'};
      let res = {ok: true};
      for(const o of t){ const q = TC.tirarDado(M, o.id, o.v); if(q.error && !solo) return q; if(!q.error) res = q; }
      return res;
    });
    if(!solo) avisar(r);
    if(r && !r.error && ids.length === 1 && esMia(ids[0])) cartel(t[0].extra ? `🎉 La casa te suma ${t[0].v}` : t[0].v === c ? `🎲 ¡${t[0].v}! Invita la casa` : `🎲 Sacaste ${t[0].v}`);
  }finally{ tirandoDados = false; if(sacudiendo){ sacudiendo = null; pintar(); } }
}
// El espiado (un personaje) se defiende con su d20.
function defensaHtml(){
  const m = D.maniobra, a = D.sillas.find(x => x.id === m.a);
  return `<h2>👀 ¡${esc(a ? a.n : 'Alguien')} quiere espiarte!</h2>
    <p>Quiere ver tu ${TC.DADO[m.k]}. Tirá tu d20 para taparlo: si sacás igual o más que él, lo pescás y ves el suyo.</p>
    <div class="botones"><button class="prin" id="btn-mana-def">🎲 Tirar mi d20</button></div>`;
}
let tirandoMana = false;   // false o de quién es el dado que rueda: 'a', 'b' o 'retiro'
// quien 'a': el que hace la avivada (o el GM por un parroquiano); 'b': el tabernero.
async function tirarD20Mana(quien, solo){
  const aLaVez = !!solo && tirandoMana;   // el parroquiano, mientras rueda el del tabernero: sin dado en pantalla y sin hacer esperar (T5)
  if((tirandoMana && !aLaVez) || !D || !D.maniobra) return;
  const m = D.maniobra, n = m.n;
  if(quien === 'a' ? m.ta != null : m.tb != null) return;
  if(!aLaVez) tirandoMana = quien;
  if(quien === 'b') pintarSala();
  const v = 1 + Math.floor(Math.random() * 20);
  if(!aLaVez && (!solo || !sinMovimiento())) await rodar([v], 20, 1100);
  const r = await conMesa(M => (M.maniobra && M.maniobra.n === n) ? TC.tirarMana(M, quien, v) : {error: 'La avivada ya terminó.'});
  if(!aLaVez){
    tirandoMana = false;
    if(dadoTabPide){ const va = dadoTabPide === n && quien === 'a'; dadoTabPide = 0; if(va) tirarD20Mana('b'); }
  }
  const def = defensor(m), yoDef = def && esMia(def.id);
  // Con el pillómetro, la cuenta entera (dueño, 2026-12-20: «sacaste 4 + 3 porque sos el más capito»).
  const b = quien === 'a' ? (m.bono || 0) : 0;
  const cuenta = b ? `${v} ${b > 0 ? '+' : '−'} ${Math.abs(b)} (${TC.tituloPillo(b)}) = ${v + b}` : `${v}`;
  if(r && !r.error) cartel(`🎲 ${quien === 'b' ? (yoDef ? 'Sacaste' : def ? `${def.n} saca` : 'El tabernero saca') : (soyGM && !esMia(m.a) ? `${nombreSilla(m.a)} saca` : 'Sacaste')} ${cuenta}`);
  if(!solo) avisar(r);
}
async function retirarDado(solo){
  if(tirandoMana || !D || !D.maniobra || D.maniobra.paso !== 'retiro') return;
  const m = D.maniobra, n = m.n, c = TC.CARAS[m.k];
  tirandoMana = 'retiro';
  const v = 1 + Math.floor(Math.random() * c), x = v === c ? 1 + Math.floor(Math.random() * c) : 0;
  await rodar([v], c, 1100);
  const r = await conMesa(M => (M.maniobra && M.maniobra.n === n) ? TC.retirarMana(M, v, x) : {error: 'La avivada ya terminó.'});
  tirandoMana = false;
  if(!solo) avisar(r);
}
// En la pantalla del GM: la tirada del tabernero (siempre a mano) y, si un parroquiano no juega solo, las suyas.
function maniobraGMHtml(){
  const m = D && D.maniobra;
  if(!m) return '';
  const a = D.sillas.find(x => x.id === m.a);
  if(!a) return '';
  const parro = a.tipo === 'parro';
  let h = `<div class="turno-parro maniobra-gm"><h3>🫣 ${esc(a.n)} quiere ${esc(NOMBRE_MANA(m))}</h3>`;
  if(m.paso === 'duelo'){
    const def = defensor(m), nd = def ? def.n : 'Tabernero';
    h += `<p class="chico">Su d20: <b>${m.ta != null ? m.ta : '…'}</b>${m.bono ? ` (pillo ${m.bono > 0 ? '+' : ''}${m.bono})` : ''} · ${esc(nd)}: <b>${m.tb != null ? m.tb : '…'}</b> (si empatan, gana ${def ? 'el espiado' : 'el tabernero'})</p><div class="botones">`;
    if(m.tb == null && def && def.tipo === 'pj') h += `<p class="chico">Esperando que ${esc(def.n)} tire su d20 para defenderse.</p><button class="mini" id="gm-mana-tab" title="Por si no está mirando la pantalla">🎲 Tirarlo por ${esc(def.n)}</button>`;
    else if(m.tb == null && def && !parroAuto) h += `<button class="prin" id="gm-mana-tab">🎲 Tirar el d20 de ${esc(def.n)}</button>`;
    else if(m.tb == null && !def) h += '<button class="prin" id="gm-mana-tab">🎲 Tirar el d20 del tabernero</button>';
    if(parro && m.ta == null && !parroAuto) h += `<button id="gm-mana-parro">🎲 Tirar el d20 de ${esc(a.n)}</button>`;
    h += '</div>';
  } else if(parro && !parroAuto) h += `<p class="chico">${m.ok ? 'Le salió' : 'Lo pescaste'}.</p><div class="botones"><button class="prin" id="gm-mana-retiro">🎲 Volver a tirar su ${TC.DADO[m.k]}</button></div>`;
  else h += `<p class="chico">${m.ok ? 'Le salió: ahora vuelve a tirar su dado.' : 'Lo pescaste: tira de nuevo y se queda con el peor.'}</p>`;
  return h + '</div>';
}

// El cartel de una avivada: lo ven los que están metidos (y el GM, que es el tabernero).
let manaVista = 0;
function mostrarMana(ev){
  const a = D.sillas.find(x => x.id === ev.a), b = ev.b ? D.sillas.find(x => x.id === ev.b) : null;
  if(!a) return;
  const soyA = esMia(ev.a), soyB = ev.b && esMia(ev.b), dado = TC.DADO[ev.k];
  const dl = s => s ? (s.d[ev.k] || 0) + ((s.x && s.x[ev.k]) || 0) : '?';
  // Las dos tiradas, a la vista, y el veredicto con un poco de suspenso (dueño: «cada paso tiene que tener su momento»).
  const duelo = (yo, otro) => `<div class="duelo aviso"><div class="duelo-lado"><span>${esc(yo)}</span><b class="dado-duelo gira">${ev.ta}</b></div><div class="duelo-vs">contra</div><div class="duelo-lado"><span>${esc(otro)}</span><b class="dado-duelo gira">${ev.tb}</b></div></div>`;
  let tit = '', txt = '', sub = '';
  if(ev.tipo === 'espiar'){
    if(soyA){ tit = ev.ok ? `👁 Espiaste a ${b.n}` : `👀 ¡Te pescó el tabernero!`; sub = duelo('Vos', '🍺 Tabernero');
      txt = ev.ok ? `Su ${dado} es un <b>${dl(b)}</b>. Nadie lo sabe hasta que se muestren los dados.` : `Ahora ${esc(b.n)} ve tu ${dado}, y la mesa sabe que quisiste espiar.`; }
    else if(soyB && !ev.ok){ sub = duelo(a.n, '🍺 Tabernero'); tit = `👀 ¡${a.n} quiso espiarte!`; txt = `El tabernero lo pescó. Su ${dado} es un <b>${dl(a)}</b>.`; }   // si le salió bien, el espiado no se entera (hasta que se muestran los dados)
    else if(soyGM){ tit = `🫣 ${a.n} ${ev.ok ? 'espió' : 'quiso espiar'} a ${b.n}`; sub = duelo(a.n, '🍺 Vos'); txt = ev.ok ? `Le vio el ${dado}. ${b.n} no se entera hasta que se muestren los dados.` : `Lo pescaste: ${b.n} ve su ${dado}.`; }
  } else if(ev.tipo === 'robar'){
    if(soyA){ tit = ev.ok ? '🪙 ¡Nadie te vio!' : '🚨 ¡Te pescó el tabernero!'; sub = duelo('Vos', '🍺 Tabernero');
      txt = ev.ok ? `Te llevás <b>${ev.cuanto}</b> del pozo. Nadie lo nota hasta contarlo al final.` : `En vez de sacar, ponés <b>${ev.cuanto}</b> en el pozo.`; }
    else if(soyGM){ tit = `🪙 ${a.n} ${ev.ok ? 'robó' : 'quiso robar'} ${ev.cuanto} del pozo`; sub = duelo(a.n, '🍺 Vos'); txt = ev.ok ? 'Nadie lo vio.' : 'Lo pescaste y pone la multa.'; }
  } else if(ev.tipo === 'duelo'){   // volver a tirar: primero el duelo…
    if(soyA){ tit = ev.ok ? '🎲 ¡Nadie te vio!' : '🚨 ¡Te pescó el tabernero!'; sub = duelo('Vos', '🍺 Tabernero');
      txt = ev.ok ? `Volvé a tirar tu ${dado}.` : `De castigo tirás de nuevo tu ${dado}, tu dado más grande, y te quedás con el peor.`; }
    else if(soyGM){ tit = `🎲 ${a.n} ${ev.ok ? 'vuelve a tirar' : 'quiso volver a tirar'} su ${TC.DADO[ev.kQuiso != null ? ev.kQuiso : ev.k]}`; sub = duelo(a.n, '🍺 Vos'); txt = ev.ok ? 'Nadie lo vio.' : `Lo pescaste: de castigo vuelve a tirar su ${dado} y se queda con el peor.`; }
  } else {                          // …después, el dado de nuevo
    if(soyA){ tit = `🎲 Tu ${dado}`; txt = ev.ok ? `Pasa de ${ev.antes} a <b>${ev.nuevo}</b>.` : `Salieron ${ev.antes} y ${ev.nuevo}: te quedás con <b>${ev.queda}</b>.`; }
    else if(soyGM){ tit = `🎲 El ${dado} de ${a.n}`; txt = ev.ok ? `De ${ev.antes} a ${ev.nuevo}.` : `Tenía ${ev.antes}, sacó ${ev.nuevo}: se queda ${ev.queda}.`; }
  }
  // 🦊 El pillómetro, sin explicar de más (dueño, 2026-12-19): lo que pasa al perder, se aprende jugando.
  const pts = v => `${Math.abs(v)} punto${Math.abs(v) === 1 ? '' : 's'} de pillo`;
  if(soyA && ev.pillo != null){
    if(ev.pasado){ tit = '🦊 ¡Te pasaste de pillo!'; txt += `<br>Pillómetro en <b>${ev.pillo}</b>${ev.multa ? `. Dejás ${ev.multa} en el pozo` : ''}.`; }
    else if(ev.ok) txt += `<br>🟢 Tenés ${pts(ev.pillo)}: <b>+${ev.pillo}</b> a tu próxima avivada.`;
  }
  else if(soyGM && ev.pasado) txt += `<br>🦊 Se pasó de pillo: de +${ev.antes} a ${ev.pillo}${ev.multa ? `, deja ${ev.multa}` : ''}.`;
  else if(ev.pasado && !soyA) setTimeout(() => cartel(`🦊 ¡${a.n} se pasó de pillo!`), sinMovimiento() ? 0 : 1400);
  if(!tit) return;
  let el = $('#aviso-mana');
  if(!el){ el = document.createElement('div'); el.id = 'aviso-mana'; document.body.appendChild(el); el.onclick = () => { el.hidden = true; }; }
  el.className = 'aviso-mana' + (ev.ok ? ' sale' : ' pescado') + (sub ? ' con-duelo' : '');
  el.innerHTML = `${sub}<div class="veredicto"><b>${esc(tit)}</b><span>${txt}</span></div><small>tocá para cerrar</small>`;
  el.hidden = true; void el.offsetWidth; el.hidden = false;
  clearTimeout(mostrarMana.t); mostrarMana.t = setTimeout(() => { el.hidden = true; }, sub ? 8500 : 6000);
}

// ---------- 🎲 Quién abre ----------
const nombreSilla = id => ((D && D.sillas.find(s => s.id === id)) || {}).n || '…';
const esMia = id => !!(D && D.sillas.some(s => s.id === id && s.tipo === 'pj' && s.uid === yo));
function sorteoHtml(){
  const S = D.sorteo, P = S.ppt;
  let h = `<h2>${P ? '✊✋✌ Piedra, papel o tijera' : '🎲 ¿Quién abre la mano?'}</h2>`;
  if(P){
    h += `<p>Empataron ${P.quienes.map(id => `<b>${esc(nombreSilla(id))}</b>`).join(' y ')}${P.ronda > 1 ? ` (vuelta ${P.ronda})` : ''}. Elegí sin ver lo de los demás.</p>`;
    P.quienes.filter(esMia).forEach(id => {
      h += P.elige[id] ? `<p class="chico">${esc(nombreSilla(id))}: elegiste ${TC.PPT[P.elige[id]].icono}. Esperando a los demás…</p>`
        : `<div class="botones"><button class="prin" data-abrir-ppt>✊ Elegir piedra, papel o tijera</button></div>`;   // la ventana del mapa (comun/ppt.js)
    });
    const faltan = P.quienes.filter(id => !P.elige[id] && !esMia(id));
    if(faltan.length) h += `<p class="chico">Falta que elija${faltan.length > 1 ? 'n' : ''}: ${faltan.map(id => esc(nombreSilla(id))).join(', ')}.</p>`;
    return h;
  }
  h += '<p>El que saca más en el d20 abre la mano y elige la entrada. Empate: piedra, papel o tijera.</p>';
  h += `<ul class="lista-sorteo">${S.quienes.map(id => `<li>${esc(nombreSilla(id))}: ${S.tiros[id] != null ? `<b>🎲 ${S.tiros[id]}</b>` : '…'}</li>`).join('')}</ul>`;
  if(D.abrioAntes && !S.quienes.includes(D.abrioAntes) && D.sillas.some(s => s.id === D.abrioAntes)) h += `<p class="chico">${esMia(D.abrioAntes) ? 'Vos abriste la mano anterior: esta vez no tirás.' : esc(nombreSilla(D.abrioAntes)) + ' abrió la mano anterior: esta vez no tira.'}</p>`;   // (dueño, 2026-12-20: si sos vos, «Vos abriste»)
  S.quienes.filter(id => esMia(id) && S.tiros[id] == null).forEach(id => {
    h += `<div class="botones"><button class="prin" data-sorteo="${esc(id)}">🎲 Tirar el d20 para ver quién abre${mios().length > 1 ? ` (${esc(nombreSilla(id))})` : ''}</button></div>`;
  });
  return h;
}
function aperturaHtml(){
  if(!esMia(D.abre)) return `<h2>👑 ${esc(nombreSilla(D.abre))} abre la mano</h2><p>Está eligiendo la entrada…</p>`;
  const max = TC.anteMax(D), def = Math.min(max, D.ante || 5);
  return `<h2>👑 Abrís la mano, ${esc(nombreSilla(D.abre))}</h2>
    <p>Elegí la entrada: lo que pone cada uno para jugar esta mano. Marca el tamaño del juego (los parroquianos suben en proporción).</p>
    <div class="fila"><label>Entrada <input type="number" id="in-entrada" min="1" max="${max}" value="${def}"> doblones</label>
      <button class="prin" id="btn-abrir-mano">🎲 Abrir la mano</button></div>
    <div class="botones">${[1, 2, 5, 10, 20, 50].filter(v => v <= max).map(v => `<button class="mini" data-entrada="${v}">${v}</button>`).join('')}</div>
    <p class="chico">Como mucho ${max}: lo que tiene el personaje que menos tiene, para que nadie quede afuera. Después cada uno apuesta lo que quiera.</p>`;
}
let tirandoSorteo = false;
async function tirarParaAbrir(id, boton){
  if(tirandoSorteo) return;
  tirandoSorteo = true; if(boton) boton.disabled = true;
  const v = 1 + Math.floor(Math.random() * 20);
  await rodar([v], 20, 900);
  const r = await conMesa(M => TC.tirarSorteo(M, id, v));
  tirandoSorteo = false;
  if(r && !r.error) cartel(`🎲 ${v}`);
  avisar(r);
}
async function abrirLaMano(ante){
  const id = D && D.abre;
  if(!esMia(id)) return;
  avisar(await conMesa(M => TC.abrirMano(M, id, ante)));
}

function conectarPanel(){
  const on = (sel, fn) => { const b = $(sel); if(b) b.onclick = fn; };
  on('#btn-igu', () => jugar('igu', 0));
  on('#btn-sub', () => jugar('sub', num(($('#in-sub') || {}).value)));
  on('#btn-ret', () => jugar('ret', 0));
  document.querySelectorAll('[data-sub]').forEach(b => { b.onclick = () => jugar('sub', num(b.dataset.sub)); });
  document.querySelectorAll('[data-espiar]').forEach(b => { b.onclick = () => hacerMana((M, i) => TC.iniciarMana(M, i, 'espiar', {b: b.dataset.espiar})); });
  on('#btn-retirar-dado', () => hacerMana((M, i) => TC.iniciarMana(M, i, 'tirar')));
  on('#btn-robar', () => hacerMana((M, i) => TC.iniciarMana(M, i, 'robar', {cuanto: num(($('#in-robar') || {}).value)})));
  on('#btn-mana-d20', () => tirarD20Mana('a'));
  on('#btn-mana-cancelar', async () => {
    if(tirandoMana || !D || !D.maniobra) return;
    const n = D.maniobra.n;
    const r = await conMesa(M => (M.maniobra && M.maniobra.n === n) ? TC.cancelarMana(M) : {error: 'La avivada ya terminó.'});
    if(r && !r.error) cartel('✖ Te arrepentiste: la avivada de esta copa te queda para después.');
    avisar(r);
  });
  on('#btn-mana-def', () => tirarD20Mana('b'));
  document.querySelectorAll('[data-tirar-dado]').forEach(b => { b.onclick = () => tirarDados([b.dataset.tirarDado]); });
  on('#btn-mana-retiro', () => retirarDado());
  on('#btn-mano', otraMano);
  on('#btn-pido', pedirMano);
  on('#btn-mezclar', () => conMesa(M => TC.mezclarSillas(M)).then(avisar));
  document.querySelectorAll('[data-sorteo]').forEach(b => { b.onclick = () => tirarParaAbrir(b.dataset.sorteo, b); });
  document.querySelectorAll('[data-abrir-ppt]').forEach(b => { b.onclick = () => { pptOculto = ''; pintarPPT(); }; });
  on('#btn-abrir-mano', () => abrirLaMano(num(($('#in-entrada') || {}).value)));
  document.querySelectorAll('[data-entrada]').forEach(b => { b.onclick = () => { const e = $('#in-entrada'); if(e){ e.value = b.dataset.entrada; e.dataset.tocado = '1'; } }; });
  on('#btn-sentar', () => abrirPlata('sentar'));
  on('#btn-practicar', abrirPractica); on('#btn-ir-mesa', salirPractica);
  document.querySelectorAll('#panel [data-aj-sentar]').forEach(b => { b.onclick = () => ajSentarme(b.dataset.ajSentar); });
  document.querySelectorAll('[data-levantar]').forEach(b => { b.onclick = () => levantarse(b.dataset.levantar); });
  document.querySelectorAll('#panel [data-plata]').forEach(b => { b.onclick = clicPlata; });
}

// La bolsa de un personaje: sus DDE + lo que le debe (o le debe él) la taberna y todavía no llegó a la ficha.
const bolsaCache = new Map(), bolsaPedida = new Set();   // (el GM: los doblones de la ficha de cada sentado)
async function bolsaDe(fichaId){
  const g = await fbDb.collection(fbRutaCampana(`fichas/${fichaId}/partes`)).doc('general').get();
  let dde = 0;
  try{ dde = num(((JSON.parse((g.data() || {}).json || '{}') || {}).meta || {}).dde); }catch(e){}
  const c = fbDb.collection(fbRutaCampana('recompensas'));
  const q = soyGM ? c.where('aplicada', '==', false) : c.where('duenoUid', '==', yo).where('aplicada', '==', false);
  let pend = 0;
  try{ (await q.get()).docs.forEach(d => { const r = d.data() || {}; if(r.fichaId === fichaId) pend += num(r.dde); }); }catch(e){}
  return Math.max(0, Math.floor(dde + pend));
}

// ---------- Jugadas (transacciones) ----------
// fn(D) → {error} o lo que sea; escribe la mesa si no hubo error.
// «Quota exceeded»: Firebase cortó por el tope de uso. El proyecto está en Spark, el plan gratis (50.000 lecturas y 20.000 escrituras por día; se renueva a la medianoche de California). A veces corta de a ratos: se reintenta solo antes de avisar.
const esCuota = e => /resource-exhausted|quota/i.test(`${e && e.code} ${e && e.message}`);
const porQueNo = (e, que) => esCuota(e) ? '🪫 Firebase está cortando por el tope de uso y no se pudo guardar. Si sigue, es el tope gratis del día: se renueva de madrugada, entre las 4 y las 5 (hora argentina).' : `${que}: ${e && e.message || e}`;
async function conReintento(hacer){
  for(let k = 0; ; k++){
    try{ return await hacer(); }
    catch(e){ if(!esCuota(e) || k >= 3) throw e; toast('⏳ Firebase no dejó guardar: vuelvo a probar solo…'); await new Promise(r => setTimeout(r, 1500 * (k + 1))); }
  }
}
async function conMesa(fn, {ref} = {}){
  if(!ref && mesaDoc && mesaDoc.local){ const M = JSON.parse(JSON.stringify(D)), r = fn(M) || {}; if(!r.error) llegoMesa({...mesaDoc, data: {...mesaDoc.data, datos: M}}); return r; }
  const r0 = ref || (mesaDoc && mesaDoc.ref);
  if(!r0){ toast('No hay una mesa abierta.'); return null; }
  try{
    return await conReintento(() => fbDb.runTransaction(async tx => {
      const x = await tx.get(r0);
      if(!x.exists || (x.data() || {}).estado === 'cerrada') return {error: 'Esa mano ya terminó.'};
      const M = JSON.parse(JSON.stringify(x.data().datos));
      M.ver = Math.max(num(M.ver), TABERNA_VER);
      M.dadosAMano = true;   // los dados, siempre a mano (dueño, 2026-12-19), también en una mesa abierta con una versión anterior
      const r = fn(M, tx) || {};
      if(r.error) return r;
      tx.update(r0, {datos: M, resultado: resumenMesa(M)});
      return r;
    }));
  }catch(e){ console.error(e); toast(porQueNo(e, 'No se pudo')); return null; }
}
const resumenMesa = M => (M.fase === 'ajedrez' ? `Partida ${M.mano} · ${M.pozo} en juego` : M.fase === 'sanata' ? `Mano ${M.mano} · ${M.pozo} en juego` : M.fase === 'espera' ? 'Mesa abierta' : M.fase === 'sorteo' || M.fase === 'apertura' ? `Mano ${M.mano + 1} · ¿quién abre?` : `Mano ${M.mano} · pozo ${M.pozo}`).slice(0, 400);
function avisar(r){ if(r && r.error) toast(r.error); }

async function jugar(tipo, m){
  if(!D) return;
  const i = D.turno, paso = D.paso;
  avisar(await conMesa(M => {
    if(M.paso !== paso || M.turno !== i) return {error: 'La mesa cambió: mirá de nuevo.'};
    const s = M.sillas[i];
    if(!s || s.tipo !== 'pj' || s.uid !== yo) return {error: 'No es tu turno.'};
    return TC.accion(M, i, tipo, m);
  }));
}
// Cuántas DDE le quedan en la ficha, además de las que tiene en la mesa (dueño, 2026-12-19: «te tiene que mostrar cuántos dde te quedan ahí»).
const bolsaJ = new Map(), bolsaJPedida = new Set();
let bolsaJMano = '';   // se vuelve a mirar cuando se paga una mano o se mueven doblones (la ficha cambió)
// Lo que tiene en la ficha y no está en la mesa (null = todavía no se sabe). En plena mano lo de la mesa es lo que tenía al empezarla.
function quedaFicha(s){
  const clave = `${D.mano}:${D.liquidada ? 1 : 0}`;
  if(bolsaJMano !== clave){ bolsaJMano = clave; refrescarBolsaJ(); }
  if(!bolsaJ.has(s.fichaId)){
    if(!bolsaJPedida.has(s.fichaId)){ bolsaJPedida.add(s.fichaId); bolsaDe(s.fichaId).then(b => { bolsaJ.set(s.fichaId, b); pintarPanel(); pintarSala(); }).catch(() => {}); }
    return null;
  }
  const enMano = s.juega && (TC.enJuego(D) || (D.fase === 'fin' && !D.liquidada));
  return Math.max(0, bolsaJ.get(s.fichaId) - (enMano ? s.fIni : s.f));
}
function quedaFichaTxt(s){ const q = quedaFicha(s); return q == null ? 'En la ficha: …' : `En la ficha te quedan <b>${q}</b> DDE`; }
function refrescarBolsaJ(){ bolsaJ.clear(); bolsaJPedida.clear(); }

// ---------- 🪙 La plata: con cuánta entrás y, entre manos, si traés más (T8, dueño, 2026-12-25) ----------
// «La instancia de traer dinero a la mesa es poco clara»: un cartel propio con los dos montones (la ficha y la mesa) y qué implica; y después de
// cada mano se pregunta (`preguntaPlataHtml`, en el centro) si seguís con lo que tenés o traés más. Responder ya avisa que estás listo.
const entreManosD = () => !!D && !anim && (D.fase === 'espera' || (D.fase === 'fin' && D.liquidada));
const botonesPlata = (s, clase) => { const q = quedaFicha(s);
  return `${q === 0 ? '' : `<button type="button" class="${clase}" data-plata="traer" data-sid="${esc(s.id)}">➕ Traer más</button>`}${s.f > 1 ? `<button type="button" class="${clase}" data-plata="guardar" data-sid="${esc(s.id)}">➖ Guardar una parte</button>` : ''}`; };
function preguntaPlataHtml(ya){
  const ss = mios().map(i => D.sillas[i]).filter(s => !s.sale), varios = ss.length > 1, conAlgo = ss.some(s => s.f > 0);
  if(ya) return '<button class="prin" disabled>🙋 Listo: esperando al tabernero</button>';
  const una = s => { const q = quedaFicha(s), yo1 = varios ? `<b>${esc(s.n)}</b>: ` : '';
    const txt = s.f > 0 ? `${yo1}${varios ? 'le' : 'Te'} quedan <b>${s.f}</b> en la mesa${q == null ? '' : ` y <b>${q}</b> en la ficha`}.`
      : q === 0 ? `${yo1}${varios ? 'se' : 'Te'} quedó sin plata, ni en la mesa ni en la ficha.`.replace('Te quedó', 'Te quedaste') : `${yo1}${varios ? 'se quedó' : 'Te quedaste'} <b>sin plata en la mesa</b>${q ? `. En la ficha ${varios ? 'le' : 'te'} quedan <b>${q}</b>` : ''}.`;
    return `<div class="pp-una"><div class="pp-txt">${txt}${varios ? '' : s.f > 0 ? ' ¿Qué hacés?' : q === 0 ? '' : ' ¿Traés más o te levantás?'}</div>
      ${!varios && s.f > 0 ? `<button type="button" class="prin" data-plata="quedo">Me quedo con ${s.f}</button>` : ''}
      <div class="pp-fila">${botonesPlata(s, s.f > 0 || varios ? 'pp-b' : 'pp-b prin')}<button type="button" class="pp-b" data-plata="levantar" data-sid="${esc(s.id)}">🚪 Levantarme</button></div></div>`; };
  return ss.map(una).join('') + (varios && conAlgo ? '<button type="button" class="prin" data-plata="quedo">Seguimos así</button>' : '');
}
function clicPlata(ev){
  const b = ev.target.closest('[data-plata]'); if(!b) return;
  ev.stopPropagation();
  const q = b.dataset.plata;
  if(q === 'quedo'){ b.disabled = true; b.textContent = 'Un momento…'; return pedirMano(); }
  if(q === 'levantar') return levantarse(b.dataset.sid);
  abrirPlata(q, b.dataset.sid);
}
// modo: 'sentar' | 'traer' | 'guardar'. El número que se elige es siempre lo que queda en la mesa.
let plataAbierta = null;   // {modo, id, cerrar}
async function abrirPlata(modo, id){
  if(plataAbierta || !D) return;
  const s = modo === 'sentar' ? null : D.sillas.find(x => x.id === id); if(modo !== 'sentar' && !s) return;
  const libres = misFichas.filter(f => !D.sillas.some(x => x.tipo === 'pj' && x.fichaId === f.id));
  if(!s && !libres.length) return;
  const velo = document.createElement('div'); velo.className = 'velo'; velo.id = 'velo-plata';
  const cerrar = () => { velo.remove(); document.removeEventListener('keydown', tecla); plataAbierta = null; };
  const tecla = e => { if(e.key === 'Escape') cerrar(); };
  plataAbierta = {modo, id, cerrar};
  document.addEventListener('keydown', tecla);
  velo.innerHTML = `<div class="caja-reglas caja-plata" role="dialog" aria-label="La plata">
    <h2>${modo === 'sentar' ? '🪙 ¿Con cuánta plata entrás?' : modo === 'traer' ? '🪙 ¿Cuánta plata más traés?' : '🪙 ¿Cuánta plata guardás?'}</h2>
    ${!s && libres.length > 1 ? `<label class="pl-quien">Te sentás con <select id="pl-ficha">${libres.map(f => `<option value="${esc(f.id)}">${esc(f.nombre)}</option>`).join('')}</select></label>` : `<p class="pl-quien">${esc(s ? s.n : libres[0].nombre)}</p>`}
    <div id="pl-cuerpo"><p class="chico">Mirando tu ficha…</p></div>
    <ul class="pl-expl"><li>Solo podés apostar lo que traés a la mesa.</li><li>En medio de una mano no podés traer más.</li>
      <li>Lo que queda en la ficha está a salvo. Lo de la mesa sigue siendo tuyo, y te lo llevás al levantarte.</li></ul>
    <div class="botones"><button type="button" class="prin" id="pl-ok" disabled>…</button><button type="button" id="pl-no">Cancelar</button></div></div>`;
  document.body.appendChild(velo);
  velo.onclick = e => { if(e.target === velo) cerrar(); };
  const $v = q => velo.querySelector(q);
  $v('#pl-no').onclick = cerrar;
  let v = 0, op = null, fichaId = s ? s.fichaId : libres[0].id;
  const ok = $v('#pl-ok');
  const pinta = () => {
    const mesa = $v('#pl-mesa'), barra = $v('#pl-barra');
    $v('#pl-enficha').textContent = op.total - v; if(document.activeElement !== mesa) mesa.value = v; barra.value = v;
    velo.querySelectorAll('[data-pl-v]').forEach(b => b.classList.toggle('sel', Number(b.dataset.plV) === v));
    const poco = !saEs() && v < Math.max(5, D.ante);
    $v('#pl-aviso').textContent = saEs() ? `En cada mano vas a poder poner hasta ${Math.floor(v / 2)}: la mitad de lo que tengas en la mesa.` : poco ? `Es poco: la entrada de la mano no va a poder pasar de ${v}, que es lo que tendrías.` : v === op.total && op.total > 5 ? 'Es todo lo que tenés: no queda nada a salvo en la ficha.' : '';
    const dif = s ? v - s.f : 0;
    ok.textContent = modo === 'sentar' ? `🪑 Sentarme con ${v}` : modo === 'traer' ? `Traer ${dif} y jugar con ${v}` : `Guardar ${-dif} y jugar con ${v}`;
    ok.disabled = !!s && dif === 0;
  };
  const cargar = async () => {
    ok.disabled = true; const pedida = fichaId; let total;
    try{ total = await bolsaDe(fichaId); }catch(e){ $v('#pl-cuerpo').innerHTML = '<p class="chico">No se pudo leer tu ficha. Cerrá y probá de nuevo.</p>'; return; }
    if(pedida !== fichaId || !velo.isConnected) return;
    op = TC.opcionesPlata(modo, total, s ? s.f : 0, D.ante);
    if(op.error){ $v('#pl-cuerpo').innerHTML = `<p>${esc(op.error)}</p>`; ok.textContent = 'No alcanza'; return; }
    v = op.def;
    $v('#pl-cuerpo').innerHTML = `<div class="pl-dos"><div class="pl-monton"><span>📜 En tu ficha</span><b id="pl-enficha"></b></div><span class="pl-flecha">${modo === 'guardar' ? '⟵' : '⟶'}</span>
        <div class="pl-monton pl-enmesa"><span>🪙 En la mesa</span><input type="number" id="pl-mesa" min="${op.min}" max="${op.max}" inputmode="numeric"></div></div>
      <input type="range" id="pl-barra" min="${op.min}" max="${op.max}" step="1" aria-label="Cuánto en la mesa">
      <div class="pl-chips">${op.chips.map(c => `<button type="button" class="mini" data-pl-v="${c.v}">${c.txt}</button>`).join('')}</div>
      <p class="pl-aviso" id="pl-aviso"></p>`;
    const pone = (n, final) => { const x = Math.floor(num(n)); if(!final && (x < op.min || x > op.max)){ ok.disabled = true; return; } v = Math.max(op.min, Math.min(op.max, x)); pinta(); };
    $v('#pl-barra').oninput = e => pone(e.target.value, true);
    $v('#pl-mesa').oninput = e => pone(e.target.value); $v('#pl-mesa').onblur = e => { pone(e.target.value, true); e.target.value = v; };
    $v('#pl-mesa').onkeydown = e => { if(e.key === 'Enter'){ e.target.blur(); if(!ok.disabled) ok.click(); } };
    velo.querySelectorAll('[data-pl-v]').forEach(b => { b.onclick = () => pone(b.dataset.plV, true); });
    pinta();
  };
  if($v('#pl-ficha')) $v('#pl-ficha').onchange = e => { fichaId = e.target.value; cargar(); };
  ok.onclick = async () => {
    const cuanto = v, texto = ok.textContent; ok.disabled = true; ok.textContent = 'Un momento…';
    const r = await conMesa(M => {
      if(!s) return (AJ.es(M) ? AJ : TC).sentar(M, TC.silla({tipo: 'pj', uid: yo, fichaId, n: (misFichas.find(x => x.id === fichaId) || {}).nombre || 'Personaje', f: cuanto}));
      const x = TC.cambiarFondo(M, id, cuanto); if(x.error) return x;
      // Entre manos, elegir la plata ya es responder (si tiene un solo personaje sentado).
      if(M.mano > 0 && (M.fase === 'espera' || M.fase === 'fin') && !soyGM && M.sillas.filter(y => y.uid === yo && y.tipo === 'pj').length === 1) M.pideMano = [...new Set([...(M.pideMano || []), yo])];
      return x;
    });
    if(!r || r.error){ avisar(r); ok.disabled = false; ok.textContent = texto; return; }
    refrescarBolsaJ(); cerrar(); pintarPanel(); pintarSala();
    toast(modo === 'sentar' ? `Te sentaste con ${cuanto} DDE.` : `Ahora tenés ${cuanto} en la mesa.`);
  };
  cargar();
}
// Si la mano arranca con el cartel de traer o guardar abierto, ya no se puede: se cierra y se avisa.
function plataVigente(){
  if(!plataAbierta || plataAbierta.modo === 'sentar') return;
  const s = D && D.sillas.find(x => x.id === plataAbierta.id);
  if(s && !(TC.enJuego(D) && s.juega)) return;
  plataAbierta.cerrar(); if(s) toast('Empezó la mano: vas a poder traer o guardar plata cuando termine.');
}
async function levantarse(id){
  const s = D && D.sillas.find(x => x.id === id);
  if(s && saJuega() && s.juega && s.total && D.sa.paso !== 'poner' && !(await Confirmar.preguntar('Lo que pusiste sigue en juego, pero ya no votás ni tirás. Te levantás al terminar la mano.', {titulo: 'Levantarse', si: 'Me levanto'}))) return;
  if(s && AJ.jugando(D) && !AJ.armando(D) && s.juega && !(await Confirmar.preguntar(ajSolo(AJ.lado(D, s)) ? `Si te levantás, perdés la partida${s.total ? ' y lo que pusiste' : ''}.` : `${s.total ? 'Lo que pusiste sigue en juego y tus' : 'Tus'} fichas las mueven los demás. Te levantás al terminar la partida.`, {titulo: 'Levantarse', si: 'Me levanto'}))) return;
  if(s && D.fase === 'apuesta' && s.juega && !s.fuera && !(await Confirmar.preguntar('Si te levantás ahora, te retirás de la mano y perdés lo que pusiste. ¿Te levantás?', {titulo: 'Levantarse', si: 'Me levanto'}))) return;
  avisar(await conMesa(M => AJ.es(M) ? AJ.levantar(M, id) : SA.es(M) ? SA.levantar(M, id) : TC.levantar(M, id)));
}
async function pedirMano(){
  avisar(await conMesa(M => {
    if(!(M.fase === 'espera' || (M.fase === 'fin' && M.liquidada))) return {error: 'Todavía no terminó la mano.'};
    M.pideMano = [...new Set([...(M.pideMano || []), yo])];
    return {};
  }));
}
// La primera mano se juega en el mismo documento; las siguientes, en uno nuevo (y el de antes queda cerrado).
async function otraMano(){
  if(!mesaDoc) return;
  if(mesaDoc.local) return avisar(await conMesa(M => AJ.nuevaMano(M)));
  const ref = mesaDoc.ref;
  try{
    const r = await conReintento(() => fbDb.runTransaction(async tx => {
      const x = await tx.get(ref);
      if(!x.exists || (x.data() || {}).estado === 'cerrada') return {error: 'Ya se repartió otra mano.'};
      const M = JSON.parse(JSON.stringify(x.data().datos));
      M.dadosAMano = true;
      M.pideMano = [];
      if(M.fase === 'espera'){
        const r = AJ.es(M) ? AJ.nuevaMano(M) : SA.es(M) ? SA.nuevaMano(M) : TC.iniciarSorteo(M); if(r.error) return r;
        tx.update(ref, {datos: M, estado: 'jugando', resultado: resumenMesa(M)});
        return {};
      }
      if(M.fase !== 'fin' || !M.liquidada) return {error: 'Todavía no terminó la mano.'};
      const r = AJ.es(M) ? AJ.nuevaMano(M) : SA.es(M) ? SA.nuevaMano(M) : TC.iniciarSorteo(M); if(r.error) return r;
      const nuevo = col().doc();
      tx.update(ref, {estado: 'cerrada', 'datos.sig': nuevo.id});
      tx.set(nuevo, {tipo: 'taberna', icono: '🍺', titulo: juegoNombre(M.juego), estado: 'jugando', resultado: resumenMesa(M), datos: M, creadoPor: yo, creado: firebase.firestore.FieldValue.serverTimestamp()});
      return {};
    }));
    avisar(r);
  }catch(e){ console.error(e); toast(porQueNo(e, 'No se pudo repartir')); }
}

// ---------- El GM: el tabernero ----------
async function abrirMesa(juego){
  if(mesaDoc) return toast('Ya hay una mesa abierta.');
  try{
    await col().add({tipo: 'taberna', icono: '🍺', titulo: juegoNombre(juego), estado: 'abierta', resultado: 'Mesa abierta',
      datos: {...(juego === 'ajedrez' ? AJ.mesaNueva(soyGM ? {ajMapa: mapaNuevo()} : {ajMapa: mapaNuevo(), ajModo: 'duelo', ajPlata: false, ajAbre: yo}) : juego === 'sanata' ? SA.mesaNueva() : TC.mesaNueva({aMano: true})), ver: TABERNA_VER}, creadoPor: yo, creado: firebase.firestore.FieldValue.serverTimestamp()});
  }catch(e){ console.error(e); toast(porQueNo(e, 'No se pudo abrir la mesa')); }
}
let editandoSilla = '';
const soltarEdicion = () => ['#ed-n', '#ed-pers', '#ed-f'].forEach(q => { const e = $(q); if(e) delete e.dataset.tocado; });
function pintarGM(){ conservando($('#panel-gm'), pintarGM0); }
function pintarGM0(){
  const p = $('#panel-gm');
  if(!D || !(soyGM || ajMando())){ p.hidden = true; return; }
  if(!soyGM || ajEs() && ajPrac()) return ajPintarGM(p);
  D.sillas.forEach(s => { if(s.tipo === 'pj' && s.fichaId && !bolsaPedida.has(s.fichaId)){ bolsaPedida.add(s.fichaId); bolsaDe(s.fichaId).then(b => { bolsaCache.set(s.fichaId, b); pintarGM(); }).catch(() => {}); } });
  if(D.fase === 'fin' && D.liquidada && !bolsaPedida.has('mano' + D.mano)){ bolsaPedida.add('mano' + D.mano); setTimeout(() => D && D.sillas.forEach(s => bolsaPedida.delete(s.fichaId)), 4000); }
  if(ajEs()) return ajPintarGM(p);
  if(saEs()) return saPintarGM(p);
  p.hidden = false;
  const mover = !TC.enJuego(D) && D.sillas.length > 1;
  const entreManos = !anim && (D.fase === 'espera' || (D.fase === 'fin' && D.liquidada));
  const lista = D.sillas.map((s, i) => {
    const btns = '';   // (los botones de cada silla están en su tarjeta: controlesGM)
    const fila = `<li><span>${s.tipo === 'parro' ? TC.PERSONAS[s.pers].icono : '🧑'} ${esc(s.n)}${s.tipo === 'parro' ? ` <i>(${esc(TC.PERSONAS[s.pers].nombre)})</i> · ${s.f} monedas` : ` · <b>${s.f}</b> doblones en la mesa${bolsaCache.has(s.fichaId) ? ` · ${bolsaCache.get(s.fichaId)} en la ficha` : ''}`}</span><span class="acciones">${btns}</span></li>`;
    if(editandoSilla !== s.id || s.tipo !== 'parro') return fila;
    const bloq = D.fase === 'apuesta' && s.juega;
    return fila + `<li class="editar-parro"><input type="text" id="ed-n" maxlength="30" value="${esc(s.n)}" list="nombres-parro" style="width:200px">
      <select id="ed-pers">${Object.entries(TC.PERSONAS).map(([k, P]) => `<option value="${k}"${k === s.pers ? ' selected' : ''}>${P.icono} ${esc(P.nombre)}</option>`).join('')}</select><button type="button" class="pers-ayuda grande" data-pers-ayuda title="Todas las personalidades, en detalle">?</button>
      <label style="margin:0"><input type="number" id="ed-f" min="0" value="${s.f}" ${bloq ? 'disabled title="Está jugando esta mano: las monedas se cambian al terminarla"' : ''}> monedas</label>
      <button class="mini prin" id="ed-guardar">Guardar</button><button class="mini" id="ed-cancelar">Cancelar</button></li>`;
  }).join('');
  const t = D.turno, st = D.fase === 'apuesta' ? D.sillas[t] : null;
  // 🪑 (dueño, 2026-12-18: «una vez que empezó la partida esta parte del menú ya no se debe ver»; «al terminar una ronda el GM puede elegir si sumar o
  // quitar a alguien»): sentar y mandar a la barra a un parroquiano, solo entre manos (mesa abierta, o la mano ya pagada).
  // Arriba de todo, el nombre y «Sentarlo» (dueño, 2026-12-19); abajo, las personalidades para elegir cómo juega.
  const filaSentar = entreManos ? `<h3>🪑 Sentar un parroquiano</h3>
    <div class="fila"><input type="text" id="in-nombre-parro" maxlength="30" value="" placeholder="Nombre (vacío = al azar)" title="Cómo lo ven los jugadores: elegí uno de la lista o escribí otro" list="nombres-parro" class="in-nombre-parro">
      <button type="button" class="mini" id="btn-nombre-azar" title="Un nombre al azar de la personalidad elegida abajo; con «Cualquiera», entre todos (podés volver a tirar o cambiarlo)">🎲 Al azar</button>
      <datalist id="nombres-parro">${TC.NOMBRES_PARRO.filter(x => !D.sillas.some(s => s.n === x)).map(x => `<option value="${esc(x)}"${TC.PERS_DE[x] ? ` label="${esc(TC.PERSONAS[TC.PERS_DE[x]].icono + ' ' + TC.PERSONAS[TC.PERS_DE[x]].nombre)}"` : ''}>`).join('')}</datalist>
      </div>
    <div class="fila fila-pers"><label style="margin:0">Personalidad <select id="sel-pers" title="Cómo juega. Cada nombre trae la suya: se elige sola al cambiar el nombre, y la podés cambiar">
      <option value=""${persElegida ? '' : ' selected'}>🎲 Cualquiera (la del nombre)</option>
      ${Object.entries(TC.PERSONAS).map(([k, P]) => `<option value="${k}"${k === persElegida ? ' selected' : ''}>${P.icono} ${esc(P.nombre)}</option>`).join('')}</select></label>
      <button type="button" class="pers-ayuda grande" data-pers-ayuda title="Todas las personalidades, en detalle">?</button></div>
    <p class="chico" id="pers-desc">${persElegida ? glos(esc(TC.PERSONAS[persElegida].desc)) : 'Con «Cualquiera», «Al azar» elige entre todos los nombres.'}</p>
    <div class="fila"><label style="margin:0">con <input type="number" id="in-parro" min="1" value="${montoParro(persElegida)}" title="Sugerido según su personalidad y lo que trajeron los jugadores sentados: cambialo si querés"> DDE</label>
      <button id="btn-parro" ${D.sillas.length >= TC.MAX_SILLAS ? 'disabled' : ''}>🪑 Sentarlo</button></div>
    <p class="chico">Los jugadores solo ven el nombre: la personalidad la sabés vos.</p>` : '';
  // La personalidad, en un desplegable bajo el nombre (dueño, 2026-12-20: «todo este espacio para las personalidades me parece demasiado»).
  const sentarHtml = entreManos ? ''
    : '<p class="chico">🪑 Cuando termine esta mano vas a poder sentar o mandar a la barra a un parroquiano.</p>';
  p.innerHTML = `<h2>🍺 El tabernero</h2>
    <p class="chico">Esta pantalla hace jugar a los parroquianos y paga cada mano.</p>
    <label class="op-auto-chk" title="Se cambia en cualquier momento, también en medio de la mano"><input type="checkbox" id="gm-parro-auto"${parroAuto ? ' checked' : ''}> ⚡ Los parroquianos juegan solos</label>
    ${filaSentar}
    ${tirarGMHtml()}
    ${abrirGMHtml()}
    ${maniobraGMHtml()}
    ${D.maniobra ? '' : turnoParroHtml()}
    ${histHtml()}
    ${(D.fase === 'sorteo' || D.fase === 'apertura') && D.sillas.length > 1 && !anim ? '<div class="botones"><button type="button" id="btn-mezclar" title="Mezcla los lugares de todos (también con las ◀ ▶ de cada tarjeta)">🔀 Ubicación al azar</button></div>' : ''}
    ${sentarHtml}
    ${D.sillas.length ? `<h3>En la mesa</h3><ul class="lista-gm">${lista}</ul>` : ''}
    <div class="botones">
      ${st && st.tipo === 'pj' && !anim ? `<button id="btn-apurar" title="Si no contesta: pasa si puede, si no se retira">⏩ Apurar a ${esc(st.n)}</button>` : ''}
      ${D.fase === 'sorteo' || D.fase === 'apertura' ? '<button id="btn-apurar-sorteo" title="Tira, elige o pone la entrada por los que no contestan">⏩ Apurar el sorteo</button>' : ''}
      <button class="peligro" id="btn-cerrar">Cerrar la mesa</button>
    </div>`;
  const elegirPers = (k, deAzar) => {
    if(k && !TC.PERSONAS[k]) return;
    persElegida = k || ''; persDeAzar = !!deAzar;
    if($('#sel-pers')) $('#sel-pers').value = persElegida;
    if($('#pers-desc')) $('#pers-desc').innerHTML = persElegida ? (deAzar ? 'La de este nombre (cambiala si querés): ' : '') + glos(esc(TC.PERSONAS[persElegida].desc)) : 'Con «Cualquiera», «Al azar» elige entre todos los nombres.';
    if($('#in-parro')){ $('#in-parro').value = montoParro(persElegida, true); delete $('#in-parro').dataset.tocado; }
  };
  // «Cualquiera» = sin personalidad elegida: «Al azar» saca de todos los nombres (dueño, 2026-12-20). Si la que se ve la puso el nombre (al
  // tirar «Al azar» o escribirlo), el próximo «Al azar» sigue sacando de todos; solo la elegida a mano en el desplegable filtra los nombres.
  if($('#sel-pers')) $('#sel-pers').onchange = e => elegirPers(e.target.value);
  // Cada nombre trae su personalidad sugerida (dueño, 2026-12-19): se muestra sola en el desplegable y se puede cambiar.
  if($('#in-nombre-parro')) $('#in-nombre-parro').addEventListener('input', e => { const k = TC.PERS_DE[e.target.value.trim()]; if(k && k !== persElegida) elegirPers(k, true); });
  if($('#btn-nombre-azar')) $('#btn-nombre-azar').onclick = () => {
    const campo = $('#in-nombre-parro'), libres = TC.NOMBRES_PARRO.filter(x => x !== campo.value && !D.sillas.some(s => s.n === x));
    if(!libres.length) return;
    const deEsa = persElegida && !persDeAzar ? libres.filter(x => TC.PERS_DE[x] === persElegida) : [], lista = deEsa.length ? deEsa : libres;   // de la marcada; sin marca, de todos
    campo.value = lista[Math.floor(Math.random() * lista.length)]; campo.dataset.tocado = '1';
    if(persDeAzar || !persElegida) elegirPers(TC.PERS_DE[campo.value] || '', true);   // entre todos: muestra la del nombre y la próxima vuelve a sacar de todos
  };
  if($('#btn-parro')) $('#btn-parro').onclick = () => {
    const campo = $('#in-nombre-parro'), n = (campo.value || '').trim(); delete campo.dataset.tocado;
    const ks = Object.keys(TC.PERSONAS), pers = persElegida || TC.PERS_DE[n] || ks[Math.floor(Math.random() * ks.length)];   // sin marca: la del nombre, o una al azar
    const f = Math.max(1, Math.round(num($('#in-parro').value) || 40));
    montoVisto = null; delete $('#in-parro').dataset.tocado;
    conMesa(M => TC.sentar(M, TC.silla({tipo: 'parro', n: n && !M.sillas.some(x => x.n === n) ? n : TC.nombreParro(M, null, pers), f, pers}))).then(avisar);
  };
  p.querySelectorAll('[data-gm-mover]').forEach(b => { b.onclick = () => conMesa(M => TC.moverSilla(M, b.dataset.gmMover, Number(b.dataset.paso))).then(avisar); });
  p.querySelectorAll('[data-gm-editar]').forEach(b => { b.onclick = () => { soltarEdicion(); editandoSilla = editandoSilla === b.dataset.gmEditar ? '' : b.dataset.gmEditar; pintarGM(); }; });
  if($('#ed-guardar')){
    const id = editandoSilla;
    $('#ed-cancelar').onclick = () => { soltarEdicion(); editandoSilla = ''; pintarGM(); };
    $('#ed-guardar').onclick = async () => {
      const cambios = {n: $('#ed-n').value, pers: $('#ed-pers').value};
      if(!$('#ed-f').disabled) cambios.f = num($('#ed-f').value);
      const r = await conMesa(M => TC.editarParro(M, id, cambios));
      avisar(r);
      if(r && !r.error){ soltarEdicion(); editandoSilla = ''; pintarGM(); }
    };
  }
  p.querySelectorAll('[data-gm-levantar]').forEach(b => { b.onclick = () => conMesa(M => SA.es(M) ? SA.levantar(M, b.dataset.gmLevantar) : TC.levantar(M, b.dataset.gmLevantar)).then(avisar); });
  if($('#btn-mezclar')) $('#btn-mezclar').onclick = () => conMesa(M => TC.mezclarSillas(M)).then(avisar);
  $('#gm-parro-auto').onchange = e => { parroAuto = e.target.checked; pintarGM(); try{ localStorage.setItem('tabernaParroAuto', parroAuto ? '1' : ''); }catch(_){} reloj.no(parroReloj); parroMano = ''; parroPaso = -1; anfitrion(); };
  if($('#gm-parro-freno')) $('#gm-parro-freno').onclick = () => parroSoltar(true);
  if($('#gm-parro-suelto')) $('#gm-parro-suelto').onclick = () => parroSoltar(false);
  const hist = p.querySelector('.gm-hist'); if(hist) hist.addEventListener('toggle', () => { histAbierto = hist.open; });
  const okp = $('#gm-par-ok');
  if(okp){
    const tipoSel = $('#gm-par-tipo'), mIn = $('#gm-par-m');
    const ver = () => { mIn.parentElement.style.display = tipoSel.value === 'sub' ? '' : 'none'; };
    tipoSel.addEventListener('change', ver); ver();
    okp.onclick = () => confirmarParro(tipoSel.value, num(mIn.value));
    // 💬 Lo que dice con la jugada: si el GM cambia la jugada, cambia por uno que vaya con la nueva (salvo que lo haya elegido él).
    const dice = () => { const e = $('#gm-par-dice'); if(e) e.innerHTML = sugParro.tic ? esc(sugParro.tic) : '<i>no dice nada</i>';
      p.querySelectorAll('[data-gm-tic]').forEach(b => b.classList.toggle('sel', b.dataset.gmTic === (sugParro.tic || ''))); };
    tipoSel.addEventListener('change', () => { if(sugParro && sugParro.tic && !sugParro.ticTocado){ sugParro.tic = TC.ticPara(D, D.turno, tipoSel.value); dice(); } });
    if($('#gm-par-otro')) $('#gm-par-otro').onclick = () => { sugParro.tic = TC.ticPara(D, D.turno, tipoSel.value); sugParro.ticTocado = true; dice(); };
    p.querySelectorAll('[data-gm-tic]').forEach(b => { b.onclick = () => { sugParro.tic = b.dataset.gmTic; sugParro.ticTocado = true; dice(); }; });
    const det = p.querySelector('.gm-par-gestos'); if(det) det.addEventListener('toggle', () => { gestosAbiertos = det.open; });
    const aviSel = $('#gm-par-avi');
    if(aviSel){
      const verRobo = () => { const l = $('#gm-par-robo-l'); if(l) l.style.display = aviSel.value === 'robar' ? '' : 'none'; };
      aviSel.addEventListener('change', verRobo); verRobo();
      $('#gm-par-avi-ok').onclick = () => {
        const v = aviSel.value; if(!v) return toast('Elegí qué avivada hace.');
        if(v.startsWith('espiar:')) return hacerMana((M, i) => TC.iniciarMana(M, i, 'espiar', {b: v.slice(7)}));
        if(v === 'robar') return hacerMana((M, i) => TC.iniciarMana(M, i, 'robar', {cuanto: num(($('#gm-par-robo') || {}).value)}));
        return hacerMana((M, i) => TC.iniciarMana(M, i, 'tirar'));
      };
    }
  }
  if($('#gm-mana-tab')) $('#gm-mana-tab').onclick = () => { if(defensor((D && D.maniobra) || {})) tirarD20Mana('b'); else tirarD20Tab(); };
  p.querySelectorAll('[data-pers-ayuda]').forEach(b => { b.onclick = ev => { ev.preventDefault(); abrirReglas(true); }; });
  if($('#gm-sorteo-parros')) $('#gm-sorteo-parros').onclick = () => tirarSorteoParros(parrosSinTirar());
  if($('#gm-abrir-parro')) $('#gm-abrir-parro').onclick = () => abrirParro(num(($('#gm-ante-parro') || {}).value));
  if($('#gm-tirar-parros')) $('#gm-tirar-parros').onclick = () => tirarDados(TC.porTirar(D).filter(id => (D.sillas.find(s => s.id === id) || {}).tipo === 'parro'));
  if($('#gm-tirar-todos')) $('#gm-tirar-todos').onclick = () => tirarDados(TC.porTirar(D));   // (dueño, 2026-12-20)
  p.querySelectorAll('[data-gm-tirar]').forEach(b => { b.onclick = () => tirarDados([b.dataset.gmTirar]); });
  if($('#gm-mana-parro')) $('#gm-mana-parro').onclick = () => tirarD20Mana('a');
  if($('#gm-mana-retiro')) $('#gm-mana-retiro').onclick = () => retirarDado();
  const ap = $('#btn-apurar');
  if(ap) ap.onclick = () => { const paso = D.paso; conMesa(M => {
    if(M.paso !== paso) return {error: 'Ya jugó.'};
    const i = M.turno, s = M.sillas[i];
    M.maniobra = null;   // si estaba en medio de una avivada, se le pasa
    TC.log(M, `El tabernero apura a ${s.n}.`);
    return TC.accion(M, i, M.apuesta - s.puesto > 0 ? 'ret' : 'igu', 0);
  }).then(avisar); };
  const aps = $('#btn-apurar-sorteo');
  if(aps) aps.onclick = () => { const paso = D.paso; conMesa(M => {
    if(M.paso !== paso) return {error: 'Ya cambió: probá de nuevo.'};
    if(M.fase === 'apertura'){ const a = Math.min(TC.anteMax(M), M.ante || 5); TC.log(M, `El tabernero apura: entrada ${a}.`); return TC.abrirMano(M, M.abre, a); }
    const S = M.sorteo; if(!S) return {};
    if(S.ppt){
      const faltan = S.ppt.quienes.filter(id => !S.ppt.elige[id]); const ks = Object.keys(TC.PPT);
      TC.log(M, `El tabernero elige por ${faltan.map(id => (M.sillas.find(x => x.id === id) || {}).n).join(', ')}.`);
      faltan.forEach(id => TC.elegirPPT(M, id, ks[Math.floor(Math.random() * 3)]));
      return {};
    }
    const faltan = S.quienes.filter(id => S.tiros[id] == null);
    TC.log(M, `El tabernero tira por ${faltan.map(id => (M.sillas.find(x => x.id === id) || {}).n).join(', ')}.`);
    faltan.forEach(id => TC.tirarSorteo(M, id, 1 + Math.floor(Math.random() * 20)));
    return {};
  }).then(avisar); };
  $('#btn-cerrar').onclick = cerrarMesa;
}
async function cerrarMesa(){
  if(D.fase === 'fin' && !D.liquidada) return toast('Esperá a que se pague la mano.');
  const enMano = TC.enJuego(D);
  if(!(await Confirmar.preguntar(enMano && SITIO ? 'Hay una partida en juego: si cerrás la mesa, se pierde para todos.' : enMano ? 'Hay una mano en juego: se cancela y cada uno recupera lo que puso. ¿Cerrás la mesa?' : `¿Cerrás la mesa de ${juegoNombre(D.juego)}?`, {titulo: 'Cerrar la mesa', si: 'Cerrarla', peligro: true}))) return;
  // Se cierran todas las que quedaron sin cerrar (no solo la que se veía al tocar el botón): si mientras se confirmaba se repartió otra
  // mano, la nueva quedaba abierta y la mesa «nueva» siguiente arrastraba su número de mano (dueño, 2026-12-19: «me muestra mano 5»).
  try{
    const snap = await col().where('tipo', '==', 'taberna').get();
    for(const d of snap.docs){
      if((d.data() || {}).estado === 'cerrada') continue;
      await conReintento(() => fbDb.runTransaction(async tx => {
        const x = await tx.get(d.ref); if(!x.exists || (x.data() || {}).estado === 'cerrada') return;
        const M = JSON.parse(JSON.stringify(x.data().datos || {}));
        if(!M.sillas){ tx.update(d.ref, {estado: 'cerrada'}); return; }
        if(TC.enJuego(M)){ M.sillas.forEach(s => { if(s.juega) s.f = s.fIni; }); M.fase = 'fin'; M.liquidada = true; M.pozo = 0; }
        TC.log(M, soyGM ? 'El tabernero cierra la mesa.' : 'Se cierra la mesa.');
        tx.update(d.ref, {estado: 'cerrada', datos: M});
      }));
    }
  }catch(e){ console.error(e); toast(porQueNo(e, 'No se pudo cerrar')); }
}
// Cada 2,5 s y con cada cambio: los parroquianos juegan, se paga la mano terminada.
let parroPaso = -1, pagando = false;
// Con cuánto se sienta un parroquiano (dueño, 2026-12-19): el promedio de lo que trajeron los jugadores sentados (40 si no hay),
// por un porcentaje al azar según su personalidad; de a 5 y nunca menos de dos entradas. El GM lo puede cambiar.
const MONTO_PERS = {prudente: [0.8, 1.0], bocon: [0.9, 1.2], ventajera: [1.0, 1.3], timbero: [0.6, 1.5], borracho: [0.4, 0.9], rico: [2.0, 3.0], loco: [0.3, 2.0]};
let montoVisto = null;   // {clave, v}: el sugerido no cambia con cada repintado, solo si cambia la personalidad o lo que trajeron
function montoParro(pers, nuevo){
  const pjs = (D && D.sillas || []).filter(s => s.tipo === 'pj');
  const base = pjs.length ? pjs.reduce((a, s) => a + (Number(s.f) || 0), 0) / pjs.length : 40;
  const clave = pers + '|' + base + '|' + ((D && D.ante) || 5);
  if(!nuevo && montoVisto && montoVisto.clave === clave) return montoVisto.v;
  const [lo, hi] = MONTO_PERS[pers] || [0.8, 1.2];
  const v = Math.max(2 * ((D && D.ante) || 5), Math.round(base * (lo + Math.random() * (hi - lo)) / 5) * 5);
  montoVisto = {clave, v};
  return v;
}
let persElegida = '';   // la personalidad marcada para el próximo parroquiano ('' = ninguna)
let persDeAzar = false;          // la marcó «Al azar» entre todos: el próximo «Al azar» sigue sacando de todos
// ---------- El turno de un parroquiano lo maneja el GM (dueño, 2026-12-18) ----------
// La automatización sugiere la jugada; el GM la acepta o la cambia, y recién al confirmar se juega (y se ve en la mesa).
let parroAuto = (() => { try{ return localStorage.getItem('tabernaParroAuto') === '1'; }catch(_){ return false; } })();
// 👁 Lo que piensan cuando juegan solos (T1, dueño, 2026-12-24): lo que ve el GM en su panel es lo que después juegan (`sugerenciaParro`, decidido al
// empezar a pensar). «✋ Decido yo» frena ese solo turno (`parroMano`: la clave del turno que lleva a mano). Nada de esto va a la mesa: es de esta pantalla.
let parroMano = '', parroReloj = 0, histAbierto = false, histMana = null;
const claveTurno = () => D ? (D.fase === 'apertura' ? `abre:${D.mano}:${D.abre}` : `${D.mano}:${D.paso}:${D.turno}`) : '';
const parroSolo = () => parroAuto && parroMano !== claveTurno();
function pensarParro(clave, fn, ms){ reloj.no(parroReloj); parroPaso = clave; parroReloj = reloj.en(fn, ms); }
function parroSoltar(aMano){   // cambia quién decide este turno: el GM o el parroquiano
  reloj.no(parroReloj); parroPaso = -1; parroMano = aMano ? claveTurno() : ''; pintarGM(); anfitrion();
}
// El historial de la mano: un renglón por decisión, el último arriba. Se vacía solo con la mano nueva.
const histClave = () => mesaDoc && D ? `${mesaDoc.id}:${D.mano}` : '';
let histParro = (() => { try{ return JSON.parse(sessionStorage.getItem('tabernaHistParro')) || {}; }catch(_){ return {}; } })();
const histLista = () => histParro.clave === histClave() && Array.isArray(histParro.l) ? histParro.l : [];
function histAnotar(s, txt, porque, copa = D.copa){
  histParro = {clave: histClave(), l: [{i: (TC.PERSONAS[s.pers] || {}).icono || '🎭', n: s.n, c: copa, txt, porque: porque || ''}, ...histLista()].slice(0, 60)};
  try{ sessionStorage.setItem('tabernaHistParro', JSON.stringify(histParro)); }catch(_){}
}
function histAvivadas(){   // cómo le salió la avivada a un parroquiano (`D.manaEv`, una vez cada una)
  const e = D.manaEv, cl = `${histClave()}:${e ? e.n : 0}`;
  if(histMana === cl) return;
  const primera = histMana === null; histMana = cl;
  if(primera || !e) return;
  const s = D.sillas.find(x => x.id === e.a);
  if(!s || s.tipo !== 'parro') return;
  histAnotar(s, e.tipo === 'tirar' ? `🎲 volvió a tirar el ${TC.DADO[e.k]}: tenía ${e.antes}, sacó ${e.nuevo}, queda ${e.queda}` : e.ok ? '✅ la avivada le salió' : '🚨 lo pescaste', '');
}
function histHtml(){
  const l = histLista();
  if(!l.length) return '';
  return `<details class="gm-hist"${histAbierto ? ' open' : ''}><summary>📜 Lo que fueron decidiendo en esta mano (${l.length})</summary><ul>${l.map(h =>
    `<li><span class="gm-hist-copa">${TC.DADO[h.c] || ''}</span> ${h.i} <b>${esc(h.n)}</b> ${esc(h.txt)}${h.porque ? ` <i>· ${esc(h.porque)}</i>` : ''}</li>`).join('')}</ul></details>`;
}
let sugParro = null, gestosAbiertos = false;   // {clave, dec}: la sugerencia de este turno (una sola vez, para que no cambie al redibujar)
function sugerenciaParro(){
  const i = D.turno, clave = `${D.mano}:${D.paso}:${i}:${D.maniobraN || 0}:${(D.sillas[i] || {}).pers}`;   // después de una avivada, lo vuelve a pensar
  if(!sugParro || sugParro.clave !== clave){
    const dec = TC.decidir(JSON.parse(JSON.stringify(D)), i), t = TC.ticsDe(D, i);
    // (dueño, 2026-12-21) También la avivada que haría si jugara solo, todo lo que puede decir o hacer y lo que va a decir con la jugada.
    const vistos = new Set(), unico = l => l.filter(x => !vistos.has(x) && vistos.add(x));
    sugParro = {clave, dec, tic: dec.tic, ticTocado: false, tics: {bien: unico(t.bien), mal: unico(t.mal), suyo: unico(t.suyo)},
      avi: TC.chanceMana(D.sillas[i]) > 0 && Math.random() < TC.chanceMana(D.sillas[i]) ? TC.avivadaSugerida(D, i) : null};
    ['#gm-par-tipo', '#gm-par-m'].forEach(q => { const e = $(q); if(e) delete e.dataset.tocado; });
  }
  return sugParro.dec;
}
const jugadaTxt = (dec, dif) => dec.tipo === 'ret' ? 'se retira' : dec.tipo === 'sub' ? `sube ${dec.m}` : dif > 0 ? `iguala (${dif})` : 'pasa';
// Los que faltan tirar el dado de esta copa: los parroquianos los tira el GM (o solos); por un jugador que no contesta, también.
function tirarGMHtml(){
  if(!D || D.fase !== 'apuesta' || anim) return '';
  const faltan = TC.porTirar(D).map(id => D.sillas.find(s => s.id === id)).filter(Boolean);
  if(!faltan.length) return '';
  const dado = TC.DADO[D.copa], parros = faltan.filter(s => s.tipo === 'parro'), pjs = faltan.filter(s => s.tipo === 'pj');
  return `<div class="turno-parro"><h3>🎲 Falta tirar el ${dado}: ${esc(faltan.map(s => s.n).join(', '))}</h3><div class="botones">
    ${parros.length && !parroAuto ? `<button class="prin" id="gm-tirar-parros">🎲 Tirar el ${dado} de ${parros.length > 1 ? 'los parroquianos' : esc(parros[0].n)}</button>` : ''}
    ${pjs.length && faltan.length > 1 ? `<button id="gm-tirar-todos" title="Los de los parroquianos y los de los jugadores que faltan (lo de los jugadores no lo ves)">🎲 Tirar por todos</button>` : ''}
    ${pjs.map(s => `<button class="mini" data-gm-tirar="${esc(s.id)}" title="Por si no está mirando la pantalla: vos no ves lo que sale">🎲 Tirarlo por ${esc(s.n)}</button>`).join('')}</div>
    ${parros.length && parroAuto ? '<p class="chico">Los parroquianos tiran solos.</p>' : ''}</div>`;
}
// ---------- Los parroquianos también tiran para abrir (dueño, 2026-12-20) ----------
const esParro = id => ((D && D.sillas.find(s => s.id === id)) || {}).tipo === 'parro';
const parrosSinTirar = () => (D && D.fase === 'sorteo' && D.sorteo && !D.sorteo.ppt) ? D.sorteo.quienes.filter(id => esParro(id) && D.sorteo.tiros[id] == null) : [];
let anteVisto = null;   // {clave, v}: la entrada sugerida para el parroquiano que abre (una sola vez por mano)
function anteSugerido(){
  const clave = `${D.mano}:${D.abre}`;
  if(!anteVisto || anteVisto.clave !== clave) anteVisto = {clave, v: TC.anteParro(D, D.abre)};
  return anteVisto.v;
}
function abrirGMHtml(){
  if(!D || anim) return '';
  const fp = parrosSinTirar();
  if(fp.length) return `<div class="turno-parro"><h3>🎲 ¿Quién abre? Falta el d20 de ${esc(fp.map(nombreSilla).join(', '))}</h3>
    ${parroAuto ? '<p class="chico">Los parroquianos tiran solos.</p>' : `<div class="botones"><button class="prin" id="gm-sorteo-parros">🎲 Tirar el d20 de ${fp.length > 1 ? 'los parroquianos' : esc(nombreSilla(fp[0]))}</button></div>`}</div>`;
  if(D.fase !== 'apertura' || !esParro(D.abre)) return '';
  const s = D.sillas.find(x => x.id === D.abre), P = TC.PERSONAS[s.pers], max = TC.anteMax(D);
  if(parroSolo()) return `<div class="turno-parro"><b>👑 ${esc(s.n)} abre la mano</b> · piensa…<p>Va a poner una entrada de <b>${anteSugerido()}</b></p>
    <div class="botones"><button type="button" id="gm-parro-freno" title="Frena solo esta decisión: después sigue jugando solo">✋ Decido yo</button></div></div>`;
  return `<div class="turno-parro"><h3>👑 ${esc(s.n)} abre la mano</h3>
    <p class="chico">${P.icono} ${esc(P.nombre)} · la ${glos('entrada')} de la mano anterior fue ${TC.anteBase(D)} · ${glos('entrada')} de hasta ${max}</p>
    <div class="fila"><label style="margin:0">Entrada <input type="number" id="gm-ante-parro" min="1" max="${max}" value="${anteSugerido()}"> doblones</label>
      <button class="prin" id="gm-abrir-parro">🎲 Abrir la mano</button>${parroAuto ? '<button type="button" class="mini" id="gm-parro-suelto">⚡ Que juegue solo</button>' : ''}</div></div>`;
}
let tirandoSorteoParros = false;
async function tirarSorteoParros(ids, solo){
  if(tirandoSorteoParros || !ids.length) return;
  tirandoSorteoParros = true;
  const mano = D.mano, t = ids.map(id => ({id, v: 1 + Math.floor(Math.random() * 20)}));
  try{
    if(!solo || !sinMovimiento()) await rodar(t.map(o => o.v), 20, 900);
    const r = await conMesa(M => {
      if(M.mano !== mano || M.fase !== 'sorteo') return {error: solo ? '' : 'El sorteo ya cambió.'};
      for(const o of t) TC.tirarSorteo(M, o.id, o.v);
      return {};
    });
    if(r && r.error) avisar(r);
  }finally{ tirandoSorteoParros = false; }
}
// En un empate, el parroquiano elige piedra, papel o tijera al azar (siempre solo).
async function elegirPPTParros(ids, ronda){
  const signos = Object.keys(TC.PPT);
  await conMesa(M => {
    const P = M.sorteo && M.sorteo.ppt;
    if(M.fase !== 'sorteo' || !P || (P.ronda || 1) !== ronda) return {error: ''};
    ids.filter(id => !P.elige[id]).forEach(id => TC.elegirPPT(M, id, signos[Math.floor(Math.random() * signos.length)]));
    return {};
  });
}
async function abrirParro(ante){
  const id = D && D.abre;
  if(!id || !esParro(id)) return;
  const a = ante || anteSugerido();
  avisar(await conMesa(M => (M.fase === 'apertura' && M.abre === id) ? TC.abrirMano(M, id, a) : {error: ''}));
}
const TEXTO_VA = {ret: () => 'Va a <b>retirarse</b>', sub: d => `Va a <b>subir ${d.m}</b>`, igu: (d, dif, ef) => dif > 0 ? (ef < dif ? `Va a <b>ir con todo (${ef})</b>` : `Va a <b>igualar (${dif})</b>`) : 'Va a <b>pasar</b>'};
function turnoParroHtml(){
  if(D.fase !== 'apuesta' || anim) return '';
  const i = D.turno, s = D.sillas[i];
  if(!s || s.tipo !== 'parro') return '';
  const P = TC.PERSONAS[s.pers], dif = D.apuesta - s.puesto, ef = TC.efectivo(D, i), libre = Math.max(0, ef - dif);
  const dec = sugerenciaParro();
  // 🫣 La avivada, a mano (dueño, 2026-12-21): la que haría si jugara solo viene elegida; las demás, a un toque.
  const pm = TC.puedeMana(D, i), maxR = pm.error ? 0 : TC.maxRobo(D, i);
  const aviSug = !pm.error && sugParro.avi ? {...sugParro.avi, k: sugParro.avi.tipo === 'espiar' ? pm.kDe(sugParro.avi.b) : D.copa} : null;
  const aviOps = pm.error ? [] : [...pm.espiables.map(id => [`espiar:${id}`, `👁 Espiar el ${TC.DADO[pm.kDe(id)]} de ${nombreSilla(id)}`]),
    ...(maxR >= 1 ? [['robar', '🪙 Robar del pozo']] : []), ['tirar', `🎲 Volver a tirar su ${TC.DADO[pm.k]}`]];
  const aviVal = aviSug ? (aviSug.tipo === 'espiar' ? `espiar:${aviSug.b}` : aviSug.tipo) : '';
  const aviHtml = aviOps.length ? `<div class="fila gm-par-avi"><select id="gm-par-avi"><option value="">🫣 Avivada…</option>${aviOps.map(([v, t]) => `<option value="${esc(v)}"${v === aviVal ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
      ${maxR >= 1 ? `<label style="margin:0" id="gm-par-robo-l">cuánto <input type="number" id="gm-par-robo" min="1" max="${maxR}" value="${aviSug && aviSug.tipo === 'robar' ? aviSug.cuanto : Math.max(1, Math.floor(maxR / 2))}"></label>` : ''}
      <button id="gm-par-avi-ok">🫣 Hacer la avivada</button></div>` : '';
  const dados = [0, 1, 2].filter(k => s.d[k] != null && k <= copaVista()).map(k => s.d[k] + (s.x[k] || 0));
  if(parroSolo()) return `<div class="turno-parro parro-piensa"><h3>🎭 ${esc(s.n)} está pensando…</h3>
    <p class="chico">${P.icono} ${esc(P.nombre)} · sus dados: <b>${dados.join(' · ') || '—'}</b> · le quedan ${s.f}</p>
    ${aviSug ? `<p>🫣 Va a hacer una avivada: <b>${esc(NOMBRE_MANA(aviSug))}</b></p><p class="chico">Después vuelve a pensar su jugada.</p>`
      : `<p>${TEXTO_VA[dec.tipo](dec, dif, ef)}</p><p class="chico">Por qué: ${esc(dec.porque)}.</p>${sugParro.tic ? `<p class="chico">💬 ${esc(sugParro.tic)}</p>` : ''}`}
    <div class="botones"><button type="button" id="gm-parro-freno" title="Frena solo esta decisión: en el turno siguiente vuelve a jugar solo">✋ Decido yo</button></div></div>`;
  const igu = Math.min(dif, ef);
  const ops = [['igu', dif > 0 ? (igu < dif ? `Ir con todo (${igu})` : `Igualar (${dif})`) : 'Pasar']];
  if(libre > 0) ops.push(['sub', 'Subir']);
  if(dif > 0) ops.push(['ret', 'Retirarse']);
  return `<div class="turno-parro">
    <h3>🎭 Le toca a ${esc(s.n)}</h3>
    ${parroAuto ? '<p class="chico">✋ Este turno lo decidís vos; el que viene juega solo. <button type="button" class="mini" id="gm-parro-suelto">⚡ Que juegue solo</button></p>' : ''}
    <p class="chico">${P.icono} ${esc(P.nombre)} · sus dados: <b>${dados.join(' · ') || '—'}</b> · le quedan ${s.f}</p>
    <p>Sugerencia: <b>${jugadaTxt(dec, dif)}</b>${aviSug ? `<br>🫣 Antes, una avivada: <b>${esc(NOMBRE_MANA(aviSug))}</b>` : ''}</p>
    ${aviHtml}
    <div class="fila"><select id="gm-par-tipo">${ops.map(([k, t]) => `<option value="${k}"${k === dec.tipo ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <label style="margin:0">cuánto <input type="number" id="gm-par-m" min="1" max="${libre}" value="${dec.tipo === 'sub' ? dec.m : Math.min(libre, D.ante) || 1}"></label>
      <button class="prin" id="gm-par-ok">▶ Jugar y pasar el turno</button></div>
    <p class="gm-par-dice">💬 Con la jugada: <span id="gm-par-dice">${sugParro.tic ? esc(sugParro.tic) : '<i>no dice nada</i>'}</span>
      <button class="mini" id="gm-par-otro" title="Otro que vaya con la jugada elegida">🎲 Otro</button></p>
    <details class="gm-par-gestos"${gestosAbiertos ? ' open' : ''}><summary>Elegir qué dice o hace</summary>
      <div class="gm-gestos"><button class="mini${sugParro.tic ? '' : ' sel'}" data-gm-tic="">🤐 Nada</button>
      ${[['bien', '😀 Si le va bien'], ['mal', '😟 Si le va mal'], ['suyo', '🎭 Suyos']].filter(([k]) => sugParro.tics[k].length).map(([k, t]) =>
        `<div class="gm-gestos-tit">${t}</div>${sugParro.tics[k].map(x => `<button class="mini${x === sugParro.tic ? ' sel' : ''}" data-gm-tic="${esc(x)}">${esc(x.startsWith(s.n) ? x.slice(s.n.length).replace(/^:\s*/, '') : x)}</button>`).join('')}`).join('')}</div></details>
  </div>`;
}
async function confirmarParro(tipo, m){
  if(!D) return;
  const i = D.turno, paso = D.paso, tic = sugParro ? sugParro.tic : '', antes = D.sillas[i], difAntes = antes ? D.apuesta - antes.puesto : 0, copaAntes = D.copa;
  const r = await conMesa(M => {
    if(M.paso !== paso || M.turno !== i || M.fase !== 'apuesta') return {error: 'La mesa cambió: mirá de nuevo.'};
    if(tic){   // lo que eligió el GM (o el sugerido, que sigue a la jugada)
      TC.log(M, '💬 ' + tic);
      M.ticN = (M.ticN || 0) + 1;
      M.tics = [...(M.tics || []), {n: M.ticN, id: M.sillas[i].id, txt: tic}].slice(-4);
    }
    return TC.accion(M, i, tipo, tipo === 'sub' ? Math.max(1, Math.round(m) || 1) : 0);
  });
  avisar(r);
  if(r && !r.error && antes) histAnotar(antes, `${jugadaTxt({tipo, m: Math.max(1, Math.round(m) || 1)}, difAntes)} (lo decidiste vos)`, '', copaAntes);
  if(r && !r.error) ['#gm-par-tipo', '#gm-par-m'].forEach(q => { const e = $(q); if(e) delete e.dataset.tocado; });
}

// Cuánto piensa cada personalidad cuando juegan solos (dueño, 2026-12-19, «probémoslo así»), en segundos (más hasta 2,5 s del reloj).
const PIENSA = {prudente: [4, 7], ventajera: [2, 6], rico: [4, 6], timbero: [1, 2.5], bocon: [1.5, 3], borracho: [1, 8], loco: [0.5, 9]};
function pensar(s){
  const [min, max] = PIENSA[s.pers] || [3, 6];
  let t = min + Math.random() * (max - min);
  if(s.pers === 'prudente' && D.apuesta > s.puesto) t += 1.5;            // si le subieron, lo piensa más
  if(s.pers === 'timbero') t = Math.max(0.6, t - 0.3 * (s.racha || 0));   // de racha, más rápido
  return Math.max(2, t);   // nunca menos de 2 s, para que el GM llegue a leer lo que va a hacer (T1, dueño, 2026-12-24)
}
// Que nadie quede trabado (T5): si en el momento de tirar otra tirada estaba en curso (el tabernero justo tira su d20), se vuelve a intentar enseguida; y
// si algo falló (la conexión), un paso que lleva más de 12 s sin moverse se rehace.
const siLibre = (ocupado, fn) => { if(ocupado()){ parroPaso = -1; reloj.en(anfitrion, 600); } else fn(); };
let pasoVisto = {p: -1, t: 0};
function anfitrion(){
  if(!soyGM || !D || !mesaDoc) return;
  if(mesaDoc.local) return ajAnfitrion();
  if(pasoVisto.p !== parroPaso) pasoVisto = {p: parroPaso, t: Date.now()};
  else if(parroPaso !== -1 && Date.now() - pasoVisto.t > 12000 && !anim && !tirandoMana && !tirandoDados && !tirandoSorteoParros) parroPaso = -1;
  if(D.fase === 'fin' && !D.liquidada && !pagando) pagar();
  if(ajEs()) return ajAnfitrion();   // (el reloj de los turnos)
  if(saEs()) return;   // (sin parroquianos: no hay nada más que hacer solo)
  histAvivadas();
  if(D.fase === 'sorteo' && D.sorteo && !anim){
    const P = D.sorteo.ppt;
    if(P){
      const fp = P.quienes.filter(id => esParro(id) && !P.elige[id]), cl = `ppt:${D.mano}:${P.ronda || 1}:${fp.join(',')}`;
      if(fp.length && parroPaso !== cl){ parroPaso = cl; reloj.en(() => elegirPPTParros(fp, P.ronda || 1), 1500); }
    } else if(parroAuto){
      const fp = parrosSinTirar(), cl = `sorteo:${D.mano}:${fp.join(',')}`;
      if(fp.length && parroPaso !== cl){ parroPaso = cl; reloj.en(() => siLibre(() => tirandoSorteoParros, () => tirarSorteoParros(fp, true)), 1200); }
    }
  }
  if(D.fase === 'apertura' && parroSolo() && esParro(D.abre) && !anim){
    const cl = `abre:${D.mano}:${D.abre}`, s = D.sillas.find(x => x.id === D.abre);
    if(parroPaso !== cl) pensarParro(cl, () => { if(parroSolo() && claveTurno() === cl) abrirParro(); }, pensar(s) * 1000);
  }
  if(D.fase === 'apuesta' && !anim){
    const s = D.sillas[D.turno];
    const fp = parroAuto && !D.maniobra ? TC.porTirar(D).filter(id => (D.sillas.find(o => o.id === id) || {}).tipo === 'parro') : [];
    if(fp.length){
      const cl = `tiro:${D.mano}:${D.copa}:${fp.map(id => id + (TC.faltaExtra(D, id) ? '+' : '')).join(',')}`;
      if(parroPaso !== cl){ parroPaso = cl; reloj.en(() => siLibre(() => tirandoDados, () => tirarDados(fp, true)), 1200); }
      return;
    }
    const m = D.maniobra, clave = `${D.paso}:${D.maniobraN || 0}:${m ? m.paso + (m.ta != null ? 'a' : '') + (m.tb != null ? 'b' : '') : ''}`;
    if(m){
      // La avivada de un parroquiano que juega solo: su d20 y su volver a tirar, solos (con su tiempo). El d20 del tabernero, siempre a mano.
      const a = D.sillas.find(x => x.id === m.a);
      if(parroAuto && a && a.tipo === 'parro' && parroPaso !== clave && ((m.paso === 'duelo' && m.ta == null) || m.paso === 'retiro')){
        parroPaso = clave;
        reloj.en(() => m.paso === 'retiro' ? siLibre(() => tirandoMana, () => retirarDado(true)) : tirarD20Mana('a', true), 1800);
      }
      else if(parroAuto && m.paso === 'duelo' && m.tb == null && defensor(m) && defensor(m).tipo === 'parro' && (m.ta != null || !a || a.tipo !== 'parro') && parroPaso !== clave){
        parroPaso = clave;
        reloj.en(() => tirarD20Mana('b', true), 1500);
      }
    }
    else if(parroSolo() && s && s.tipo === 'parro' && parroPaso !== clave){
      const paso = D.paso, i = D.turno, ref = mesaDoc.ref;
      // Aunque jueguen solos, se toman su tiempo (dueño, 2026-12-18): cada personalidad piensa a su ritmo.
      pensarParro(clave, () => juegaParro(ref, paso, i), pensar(s) * 1000);
    }
  }
}
async function juegaParro(ref, paso, i){
  if(!parroSolo() || !D || D.fase !== 'apuesta' || D.paso !== paso || D.turno !== i || D.maniobra) return;
  const dec = sugerenciaParro(), {avi, tic} = sugParro, nMana = D.maniobraN || 0, s = D.sillas[i], dif = D.apuesta - s.puesto, copa = D.copa;   // lo mismo que está mostrando el panel
  const txt = avi ? '🫣 quiere ' + NOMBRE_MANA({...avi, k: avi.tipo === 'espiar' ? TC.puedeMana(D, i).kDe(avi.b) : copa}) : jugadaTxt(dec, dif);
  const r = await conMesa(M => {
    if(M.paso !== paso || M.turno !== i || M.fase !== 'apuesta' || M.maniobra || (M.maniobraN || 0) !== nMana) return {error: ''};
    if(avi) return TC.iniciarMana(M, i, avi.tipo, avi);   // primero la avivada (paso a paso); después vuelve a pensar su jugada
    if(tic){
      TC.log(M, '💬 ' + tic);
      M.ticN = (M.ticN || 0) + 1;
      M.tics = [...(M.tics || []), {n: M.ticN, id: M.sillas[i].id, txt: tic}].slice(-4);
    }
    return TC.accion(M, i, dec.tipo, dec.m);
  }, {ref});
  if(r && !r.error){
    if(avi) histAnotar(s, txt, '', copa);
    else histAnotar(s, txt, dec.porque, copa);
    pintarGM();
  }
  if(r && r.error !== undefined) parroPaso = -1;
}
async function pagar(){
  pagando = true;
  const ref = mesaDoc.ref;
  try{
    await conReintento(() => fbDb.runTransaction(async tx => {
      const x = await tx.get(ref);
      if(!x.exists) return;
      const M = JSON.parse(JSON.stringify(x.data().datos));
      if(M.fase !== 'fin' || M.liquidada) return;
      const ds = TC.deltas(M);
      ds.forEach(p => tx.set(fbDb.collection(fbRutaCampana('recompensas')).doc(), {fichaId: p.fichaId, duenoUid: p.uid, nombre: p.n.slice(0, 60),
        xp: 0, dde: p.delta, despojos: 0, aplicada: false, taberna: true, creado: firebase.firestore.FieldValue.serverTimestamp()}));
      M.liquidada = true; M.pagos = ds.map(p => ({n: p.n, delta: p.delta}));
      if(ds.length) TC.log(M, `El tabernero anota: ${ds.map(p => `${p.n} ${p.delta > 0 ? '+' : '−'}${Math.abs(p.delta)} DDE`).join(' · ')}.`);
      tx.update(ref, {datos: M, resultado: resumenMesa(M)});
    }));
  }catch(e){ console.error(e); toast(porQueNo(e, 'No se pudo pagar la mano')); }
  pagando = false;
}
// Los documentos de manos cerradas se borran a los 20 s (los demás ya pasaron a la mano nueva).
const barriendo = new Set();
function barrerCerradas(docs){
  docs.filter(d => d.data.estado === 'cerrada' && !barriendo.has(d.id)).forEach(d => {
    barriendo.add(d.id);
    setTimeout(() => d.ref.delete().catch(() => {}), 20000);
  });
}
