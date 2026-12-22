// js/146-arranque-combate.js — ⚔ ¡Empieza la batalla! La tirada de iniciativa de todos y los empates (2026-12-01, dueño; P434).
/* Dueño: «Cuando el máster pone el mapa en modo combate, tiene que aparecer una notificación así medio sensacionalista. Empieza la batalla con…
   espadas que se chocan… Entonces les aparece como una especie de menú donde se ve la tabla de iniciativa y los jugadores ven los creeps que están
   visibles y sus propios nombres en la tabla de iniciativa con 0. Primero dice algo así como el máster está tirando iniciativa. El máster, ahí mismo le
   aparece el botón de tirar iniciativa, tira, y después a cada jugador le aparece su propio botón de tirar iniciativa y tira. Y en ese mismo momento,
   en el caso de que haya algún empate de la iniciativa, se comunica al equipo cómo se resuelve. La primera regla es el que tenga más iniciativa base
   gana… Y en el caso de que se vuelva a empatar tanto por número base como por tirada, ahí piedra, papel o tijera.» Detalles (P434): entran los de
   siempre (Traer tokens); los jugadores ven a todos los personajes; las invocaciones las tira su dueño con el mismo botón; el piedra, papel o tijera
   de siempre (comun/ppt.js); la base es el número que se tira (sin la Prisa ni el sobrepeso); cuando tiraron todos la tabla se ordena sola y el GM
   aprieta «▶ Iniciar combate» como siempre (si alguien no está, el GM le escribe el número); sin sonido (queda para la música).
   Cómo anda:
   - El GM pasa el mapa a Combate (el interruptor, js/04 modoPasarA) → arranqueEmpezar: en el orden de turnos `arranque` = {fase: 'gm', tiraron: {},
     ppt: {}} y los números en 0. Todas las pantallas que lo ven pasar en vivo muestran el cartel «¡Empieza la batalla!» (arranqueCartel, js/04
     escucharModo) y después la ventana (arranqueRender, la llama renderIniciativa).
   - Fase 'gm': el GM trae los tokens y tira la de los creeps (iniciativaTirar, js/04); los jugadores leen «El GM está tirando la iniciativa…» (su
     botón, apagado). Al tirar el GM → fase 'jugadores': cada jugador tira la de su personaje y sus invocaciones (`tiraron`).
   - Cuando tiraron todos los personajes (o el GM aprieta «Ordenar»): iniciativaOrdenar (js/86) → arranqueDesempatar: con la misma tirada, primero el
     de más Iniciativa base (OrdenTurnos.desempatar); si también empatan y son dos de distinto dueño, piedra, papel o tijera (`ppt`); si no, el GM
     los acomoda. Cada jugador lee al centro cómo quedó su empate (con el nombre del creep si lo ve; si no, «un creep») y la Crónica lo cuenta. Fase
     'ordenado' → «▶ Iniciar combate» (js/04); al iniciar, la ventana se va.
   - Piedra, papel o tijera: lo crea la pantalla del primero del par (un jugador, o el GM si es un creep: tiene que estar entre los dos que juegan,
     reglas de `ppt`); el que gana va primero (lo acomoda la pantalla del GM, arranquePptRevisar). */

const ARR_FASES = ['gm', 'jugadores', 'empates', 'ordenado'];
let arrCartelHasta = 0, arrAchicada = '', arrOrdenando = false;
const arrPptCreando = new Set(), arrPptCerrando = new Set();

function arranqueActivo(){
  const a = iniciativa.arranque;
  return !!(a && ARR_FASES.includes(a.fase) && iniciativa.iniciado !== true && modoMapa === 'combate');
}
const arranqueFase = () => arranqueActivo() ? iniciativa.arranque.fase : '';
// El `arranque` con esos ids como «ya tiró»; `fase`: a cuál pasa si estaba en la del GM. (Un mapa: cada jugador escribe sus ids; se mezcla con lo de
// los demás al guardar, OrdenTurnos.mezclarGuardado.)
function arranqueConTiraron(ids, fase){
  const a = iniciativa.arranque || {}, tiraron = {...(a.tiraron || {})};
  (ids || []).forEach(id => { tiraron[id] = true; });
  return {...a, tiraron, ...(fase && a.fase === 'gm' ? {fase} : {})};
}
async function arranquePasarAJugadores(){
  const a = iniciativa.arranque;
  if(a && a.fase === 'gm') await guardarIniciativa({arranque: {...a, fase: 'jugadores'}});
}
// El GM pasó el mapa a Combate (y el combate no está iniciado): los números en 0 y empieza la tirada.
async function arranqueEmpezar(vuelve){
  if(!soyGM || iniciativa.iniciado === true) return;
  arrAchicada = '';
  // Un desempate que quedó sin jugar de un combate anterior se cierra (si no, le vuelve a aparecer a los jugadores).
  try{
    const viejos = await fbDb.collection(fbRutaCampana('ppt')).where('estado', '==', 'jugando').get();
    for(const d of viejos.docs) if(d.data().aMano && /desempatar la iniciativa/.test(String((d.data().motivo || {}).texto || '')))
      await d.ref.update({estado: 'cancelado', aManoTxt: 'Quedó sin jugar: empezó otra batalla.', actualizado: firebase.firestore.FieldValue.serverTimestamp()});
  }catch(err){ console.error('Los desempates viejos:', err); }
  // ✕ Lo de antes, por si el GM cancela (dueño, 2026-12-22): el modo al que vuelve y los números de la tabla.
  const antes = {modo: (vuelve && vuelve.modo === 'rondas') ? 'rondas' : 'libre', rondaDesde: num(vuelve && vuelve.rondaDesde), turno: num(iniciativa.turno),
    valores: Object.fromEntries(iniciativa.orden.map(o => [o.id, {valor: num(o.valor), sobre: num(o.sobre)}]))};
  await guardarIniciativa({arranque: {fase: 'gm', tiraron: {}, ppt: {}, desde: Date.now(), antes}, orden: iniciativa.orden.map(o => ({...o, valor: 0, sobre: 0})), turno: 0, ...OrdenTurnos.SIN_INICIAR});
}
/* ✕ Cancelar la tirada de iniciativa (dueño, 2026-12-22: «que esta parte de empieza la batalla se pueda cancelar con un botón al poner modo
   combate»): solo el GM, antes de «▶ Iniciar combate». La tabla vuelve a los números de antes, la ventana se va y el mapa vuelve al modo de antes
   (narrativo libre, o con rondas con la misma cuenta de rondas). Los desempates de piedra, papel o tijera que estén jugándose se cancelan. */
async function arranqueCancelar(){
  if(!soyGM || !arranqueActivo()) return;
  const a = iniciativa.arranque || {}, antes = a.antes || {}, val = antes.valores || {};
  try{
    for(const e of Object.values(a.ppt || {})) if(e && e.juego && !e.fin)
      await fbDb.doc(fbRutaCampana(`ppt/${e.juego}`)).update({estado: 'cancelado', aManoTxt: 'Se canceló la batalla.', actualizado: firebase.firestore.FieldValue.serverTimestamp()}).catch(() => {});
    await guardarIniciativa({arranque: {fase: 'cancelado'}, orden: iniciativa.orden.map(o => val[o.id] ? {...o, ...val[o.id]} : o), turno: num(antes.turno), ...OrdenTurnos.SIN_INICIAR});
    if(antes.modo === 'rondas') await fbDb.doc(fbRutaCampana(rutaMapaEstado('modo'))).set({modo: 'narrativo', rondas: true, rondaDesde: num(antes.rondaDesde),
      actualizado: firebase.firestore.FieldValue.serverTimestamp()});
    else await TokensAuto.ponerModo(mapaMostrado, 'narrativo');
    if(typeof cerrarEstadoDelGrupo === 'function') cerrarEstadoDelGrupo();
    if(arrRegistroFondo && arrRegistroFondo.isConnected){ const no = arrRegistroFondo.querySelector('[data-cfj="no"]'); if(no) no.click(); }   // «Seguir con el mismo» registro
    arrRegistroFondo = null;
    toast('✕ Se canceló la batalla: el mapa volvió al modo de antes');
  }catch(err){ console.error('No se pudo cancelar la batalla:', err); toast('No se pudo cancelar la batalla'); }
}

/* ---------- 💥 El cartel «¡Empieza la batalla!» ---------- */
function arrEstilos(){
  if(document.getElementById('arr-css')) return;
  const s = document.createElement('style');
  s.id = 'arr-css';
  s.textContent = `
#arr-cartel{position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;
  background:radial-gradient(circle at 50% 45%,rgba(120,20,10,.55),rgba(0,0,0,.82) 70%);animation:arrFondo 3.6s ease forwards}
#arr-cartel .arr-espadas{position:relative;width:340px;height:220px}
#arr-cartel .arr-e{position:absolute;top:30px;font-size:150px;line-height:1;filter:drop-shadow(0 0 18px rgba(255,190,90,.7))}
#arr-cartel .arr-e1{left:0;animation:arrE1 .8s cubic-bezier(.5,0,.6,1.4) forwards}
#arr-cartel .arr-e2{right:0;animation:arrE2 .8s cubic-bezier(.5,0,.6,1.4) forwards}
#arr-cartel .arr-chispa{position:absolute;left:50%;top:42%;width:30px;height:30px;margin:-15px;border-radius:50%;opacity:0;
  background:radial-gradient(circle,#fff,#ffd27a 35%,rgba(255,120,0,0) 70%);animation:arrChispa .9s .75s ease-out forwards}
#arr-cartel .arr-txt{margin-top:6px;font:900 64px/1.05 Georgia,'Times New Roman',serif;letter-spacing:3px;color:#ffe7b0;text-align:center;
  text-shadow:0 0 22px rgba(255,120,40,.9),0 4px 0 #6b1d0e,0 8px 22px #000;opacity:0;transform:scale(2.4);animation:arrTxt .65s .85s cubic-bezier(.2,1.4,.4,1) forwards}
#arr-cartel .arr-sub{margin-top:14px;font:600 19px/1.3 system-ui,sans-serif;color:#f3d9b0;opacity:0;animation:arrSub .5s 1.45s ease forwards}
@keyframes arrE1{from{transform:translateX(-420px) rotate(-120deg)}to{transform:translateX(95px) rotate(0deg)}}
@keyframes arrE2{from{transform:translateX(420px) scaleX(-1) rotate(-120deg)}to{transform:translateX(-95px) scaleX(-1) rotate(0deg)}}
@keyframes arrChispa{0%{opacity:1;transform:scale(.3)}60%{opacity:1;transform:scale(9)}100%{opacity:0;transform:scale(13)}}
@keyframes arrTxt{to{opacity:1;transform:scale(1)}}
@keyframes arrSub{to{opacity:1}}
@keyframes arrFondo{0%{opacity:0}8%{opacity:1}82%{opacity:1}100%{opacity:0}}
body.arr-temblor #lienzo-caja{animation:arrTiembla .55s .75s linear}
@keyframes arrTiembla{0%,100%{transform:translate(0,0)}15%{transform:translate(-9px,5px)}30%{transform:translate(8px,-6px)}45%{transform:translate(-6px,-4px)}
  60%{transform:translate(6px,5px)}75%{transform:translate(-3px,2px)}90%{transform:translate(2px,-2px)}}
#arr-ventana{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9000;width:min(520px,92vw);max-height:84vh;display:flex;flex-direction:column;
  background:#1d1518;border:1px solid #8a5a3a;border-top:4px solid #c9682b;border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,.7);color:#f1e6dc;
  font:14px/1.4 system-ui,sans-serif;animation:arrVentana .35s cubic-bezier(.2,1.3,.4,1)}
@keyframes arrVentana{from{opacity:0;transform:translate(-50%,-46%) scale(.92)}}
#arr-ventana header{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #3d2c2c}
#arr-ventana header b{flex:1;font:700 19px/1.2 Georgia,serif;color:#ffd9a0}
#arr-ventana .arr-cancelar{margin-left:6px;border-color:#8a4a4a;color:#f0b8b0}#arr-ventana .arr-cancelar:hover{background:rgba(200,80,70,.18)}
#arr-ventana .arr-x{background:none;border:1px solid #5a4650;color:#d9c8bd;border-radius:6px;padding:3px 10px;cursor:pointer;font-size:12px}
#arr-ventana .arr-estado{padding:12px 16px 4px;font-size:15px}
#arr-ventana .arr-estado.espera{color:#f0c890}
#arr-ventana .arr-filas{overflow:auto;padding:6px 16px;display:flex;flex-direction:column;gap:5px}
#arr-ventana .arr-fila{display:flex;align-items:center;gap:10px;padding:6px 10px;border-radius:7px;background:rgba(255,255,255,.04);border:1px solid transparent}
#arr-ventana .arr-fila.mia{border-color:#c9a227;background:rgba(201,162,39,.10)}
#arr-ventana .arr-ficha{width:28px;height:28px;border-radius:50%;border:2px solid #9A867E;display:flex;align-items:center;justify-content:center;overflow:hidden;
  font-weight:700;font-size:13px;flex:none}
#arr-ventana .arr-ficha img{width:100%;height:100%;object-fit:cover}
#arr-ventana .arr-nom{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#arr-ventana .arr-val{min-width:34px;text-align:right;font:700 18px/1 ui-monospace,monospace}
#arr-ventana .arr-ok{width:22px;text-align:center}
#arr-ventana .arr-empates{margin:6px 16px 0;padding:8px 10px;border-radius:7px;background:rgba(201,104,43,.12);border-left:3px solid #c9682b;font-size:13px;white-space:pre-line}
#arr-ventana footer{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:12px 16px 14px;border-top:1px solid #3d2c2c;margin-top:8px}
#arr-ventana footer .btn{font-size:14px}
#arr-ventana .arr-grande{font-size:17px!important;padding:10px 22px!important;animation:arrLatido 1.4s ease-in-out infinite}
@keyframes arrLatido{50%{box-shadow:0 0 0 6px rgba(224,164,88,.25)}}
#arr-ventana .arr-nota{width:100%;text-align:center;font-size:12px;opacity:.75}`;
  document.head.appendChild(s);
}
function arranqueCartel(){
  arrEstilos();
  document.getElementById('arr-cartel')?.remove();
  const c = document.createElement('div');
  c.id = 'arr-cartel';
  c.innerHTML = `<div class="arr-espadas"><span class="arr-e arr-e1">🗡️</span><span class="arr-e arr-e2">🗡️</span><span class="arr-chispa"></span></div>
    <div class="arr-txt">¡EMPIEZA LA BATALLA!</div><div class="arr-sub">Todos a tirar la iniciativa</div>`;
  document.body.appendChild(c);
  document.body.classList.add('arr-temblor');
  arrCartelHasta = Date.now() + 3600;
  arrAchicada = '';
  setTimeout(() => { c.remove(); document.body.classList.remove('arr-temblor'); arranqueRender(); }, 3650);
}
// 🗂 Lo que el GM tiene que contestar al pasar a Combate (el registro del combate, js/04 modoPasarA) espera a que pasen el cartel y abra la ventana.
async function arranqueEsperarVentana(){
  const hasta = Date.now() + 9000;
  await new Promise(r => setTimeout(r, 800));   // (que llegue el cambio de modo y arranque el cartel)
  while(Date.now() < hasta){
    const v = document.getElementById('arr-ventana');
    if(Date.now() > arrCartelHasta && v && !v.hidden) break;
    await new Promise(r => setTimeout(r, 200));
  }
  await new Promise(r => setTimeout(r, 450));
}
// 🩺 «Cómo quedó el grupo» (js/81), que sale después del registro: también a la izquierda (se redibuja solo: se ubica con variables de CSS).
function arranqueGrupoAlLado(){
  const f = document.getElementById('eg-fondo'), v = document.getElementById('arr-ventana');
  if(!f || !v || v.hidden) return;
  if(!document.getElementById('arr-css-lado')){
    const s = document.createElement('style'); s.id = 'arr-css-lado';
    s.textContent = '#eg-fondo.arr-lado{background:rgba(0,0,0,.18)}#eg-fondo.arr-lado .eg-caja{position:fixed;left:var(--arrIzq);top:var(--arrArr);width:var(--arrAncho);max-height:calc(100vh - var(--arrArr) - 16px)}';
    document.head.appendChild(s);
  }
  const r = v.getBoundingClientRect(), w = Math.min(560, Math.max(280, r.left - 32));
  f.classList.add('arr-lado');
  f.style.setProperty('--arrAncho', w + 'px');
  f.style.setProperty('--arrIzq', Math.max(12, r.left - w - 18) + 'px');
  f.style.setProperty('--arrArr', Math.max(60, r.top - 60) + 'px');
}
// …y sale a la izquierda de la ventana de la iniciativa, sin tapar el mapa entero.
let arrRegistroFondo = null;   // ✕ el cartel del Registro, para cerrarlo si el GM cancela la batalla
function arranqueAlLado(fondo){
  const v = document.getElementById('arr-ventana'), caja = fondo && fondo.querySelector('.cfj-caja');
  if(!v || v.hidden || !caja) return;
  arrRegistroFondo = fondo;
  fondo.style.background = 'rgba(0,0,0,.18)';
  fondo.style.pointerEvents = 'none'; caja.style.pointerEvents = 'auto';   // ✕ que se pueda tocar «Cancelar» de la ventana de al lado
  const r = v.getBoundingClientRect(), w = Math.min(caja.offsetWidth || 440, Math.max(260, r.left - 32));
  caja.style.position = 'fixed'; caja.style.width = w + 'px'; caja.style.margin = '0';
  caja.style.left = Math.max(12, r.left - w - 18) + 'px';
  caja.style.top = Math.max(60, r.top + 40) + 'px';
}

/* ---------- 🪟 La ventana ---------- */
// Lo mismo que ve cada uno en la tabla de turnos (js/04 renderIniciativa): a los jugadores, sin los creeps que no vieron ni lo oculto.
function arrFilaVisible(o){
  const t = tokens.get(o.id);
  if(!t) return soyGM;
  if(!soyGM && t.tipo === 'creep') return !(o.oculto || t.oculto) && creepConocido(t) && !ocultoPorSigiloParaMi(t);
  if(ocultoPorSigiloParaMi(t) && !NoVisto.identidadALaVista({tipo: t.tipo === 'creep' ? 'creep' : 'pj', soyGM})) return false;
  return soyGM || !(o.oculto || t.oculto);
}
const arrEsPersonaje = t => !!t && t.tipo === 'pj' && iniciativaOcupaLugar(t.id || '') !== false;
const arrMio = t => !!t && t.tipo === 'pj' && !!fbUsuario && t.duenoUid === fbUsuario.uid;
// Los personajes e invocaciones del orden que todavía no tiraron (los que juegan).
function arrFaltan(){
  const a = iniciativa.arranque || {}, tir = a.tiraron || {};
  return iniciativa.orden.filter(o => { const t = tokens.get(o.id); return t && t.tipo === 'pj' && iniciativaOcupaLugar(o.id) && !iniciativaFueraDeJuego(o.id) && !tir[o.id]; });
}
function arranqueRender(){
  const act = arranqueActivo(), fase = arranqueFase();
  // El botón de los jugadores en la tabla de siempre: apagado mientras tira el GM.
  const bt = document.getElementById('ini-tirar');
  if(bt && !soyGM && fase === 'gm'){ bt.disabled = true; bt.textContent = '⏳ El GM está tirando…'; }
  let caja = document.getElementById('arr-ventana');
  // 🔁 Achicada (dueño, 2026-12-01: «achiqué el menú de iniciativa y no pude volver a abrirlo»): en la tabla de turnos, «⚔ Ver la tirada» la vuelve a abrir.
  const pie = document.getElementById('iniciativa-pie');
  if(pie && act && arrAchicada === fase && !pie.querySelector('[data-arr-ver]')){
    const v = document.createElement('button');
    v.type = 'button'; v.className = 'btn primary'; v.dataset.arrVer = '1'; v.textContent = '⚔ Ver la tirada de iniciativa';
    v.onclick = () => { arrAchicada = ''; v.remove(); arranqueRender(); };
    pie.prepend(v);
  }
  if(!act || Date.now() < arrCartelHasta || arrAchicada === fase){ if(caja) caja.hidden = true; return; }
  arrEstilos();
  if(!caja){ caja = document.createElement('div'); caja.id = 'arr-ventana'; document.body.appendChild(caja); }
  caja.hidden = false;
  const a = iniciativa.arranque || {}, tir = a.tiraron || {};
  const filas = iniciativa.orden.filter(arrFilaVisible);
  // 🔤 Antes de ordenar, alfabético (dueño, 2026-12-02: «el primer orden de la tabla de iniciativas antes de hacer las tiradas tiene que ser alfabético.
  // Después hacen las tiradas… se ordena»): mientras tira el GM y tiran los jugadores; al ordenar (fase de empates y después), el orden de turnos.
  if(fase === 'gm' || fase === 'jugadores'){
    const nom = o => { const t = tokens.get(o.id); return t ? String(nombreDe(t) || '') : ''; };
    filas.sort((x, y) => nom(x).localeCompare(nom(y), 'es', {sensitivity: 'base'}));
  }
  const faltan = arrFaltan(), faltanVis = faltan.filter(arrFilaVisible);
  const mios = iniciativa.orden.filter(o => arrMio(tokens.get(o.id)) && iniciativaOcupaLugar(o.id)), misFaltan = mios.filter(o => !tir[o.id]);
  const nombres = l => l.map(o => { const t = tokens.get(o.id); return t ? nombreDe(t) : '?'; }).join(', ');
  let estado = '', clase = '', botones = '';
  if(fase === 'gm'){
    if(soyGM){
      estado = iniciativa.orden.length ? '1. Tirá la iniciativa de los creeps (si falta alguien, «Traer tokens»).' : '1. Traé los tokens del mapa a la tabla y tirá la iniciativa de los creeps.';
      botones = `<button type="button" class="btn" data-arr="traer">Traer tokens</button><button type="button" class="btn primary arr-grande" data-arr="tirar">🎲 Tirar iniciativa de los creeps</button>`;
    }else{ estado = '⏳ El GM está tirando la iniciativa…'; clase = 'espera'; }
  }else if(fase === 'jugadores'){
    if(soyGM){
      estado = faltan.length ? `2. Los jugadores tiran la suya. Faltan: ${nombres(faltan)}.` : '2. Ya tiraron todos: mirando los empates…';
      botones = faltan.length ? `<button type="button" class="btn primary" data-arr="tirarfaltan">🎲 Tirar por los que faltan</button><button type="button" class="btn" data-arr="empates">Seguir sin los que faltan</button><div class="arr-nota">Si alguien no está, podés tirar por él, o escribirle el número en la tabla de turnos y seguir.</div>` : '';
    }else if(misFaltan.length){
      estado = `¡Tu turno de tirar! ${misFaltan.length > 1 ? `(${nombres(misFaltan)})` : ''}`;
      botones = `<button type="button" class="btn primary arr-grande" data-arr="tirar">🎲 Tirar mi iniciativa</button>`;
    }else{ estado = faltanVis.length ? `✔ Ya tiraste. Esperando a: ${nombres(faltanVis)}.` : '✔ Ya tiraste. Esperando a los demás…'; clase = 'espera'; }
  }else if(fase === 'empates'){
    const pend = Object.values(a.ppt || {}).filter(e => e && !e.fin).length;
    if(soyGM){
      estado = pend ? '3. Tiraron todos. Falta el piedra, papel o tijera de abajo (o resolvelo a mano); después, «Ordenar».' : '3. Tiraron todos y los empates están resueltos: apretá «Ordenar».';
      botones = `<button type="button" class="btn primary${pend ? '' : ' arr-grande'}" data-arr="ordenar">🎲 Ordenar</button>`;
    }else{ estado = pend ? '✔ Tiraron todos. Falta resolver un empate…' : '✔ Tiraron todos. Esperando a que el GM ordene la tabla…'; clase = 'espera'; }
  }else if(fase === 'ordenado'){
    estado = soyGM ? '3. ¡Orden listo! Cuando quieras, empezá el combate.' : '✔ ¡Orden listo! Esperando a que el GM empiece el combate.';
    if(soyGM) botones = `<button type="button" class="btn ini-iniciar arr-grande" data-arr="iniciar">▶ Iniciar combate</button>`;
  }
  const ppt = Object.values(a.ppt || {}).filter(e => e && !e.fin);
  const empTxt = [...(a.empates || []), ...ppt.map(e => `✊ ${e.na} y ${e.nb} se desempatan con piedra, papel o tijera…`)].join('\n');
  const yo = fbUsuario ? fbUsuario.uid : '';
  const pptMano = ppt.filter(e => e.juego && (soyGM || e.ua === yo || e.ub === yo));
  const yaTiro = (o, t) => t && t.tipo === 'creep' ? fase !== 'gm' : !!tir[o.id];
  const filasAntes = arrPosiciones(caja.querySelector('.arr-filas'), '.arr-fila');
  caja.innerHTML = `<header><span style="font-size:22px">⚔</span><b>¡Empieza la batalla! · Iniciativa</b><button type="button" class="arr-x" data-arr="achicar" title="Achicarla: el orden de turnos sigue en su lugar">Achicar</button>${soyGM ? '<button type="button" class="arr-x arr-cancelar" data-arr="cancelar" title="Cancelar la batalla: el mapa vuelve al modo de antes y la tabla, a sus números">✕ Cancelar</button>' : ''}</header>
    <div class="arr-estado ${clase}">${esc(estado)}</div>
    ${empTxt ? `<div class="arr-empates">${esc(empTxt)}${pptMano.map(e => `<div style="margin-top:6px"><button type="button" class="btn" data-arr-amano="${esc(e.juego)}" title="Lo arreglan entre ustedes: se elige quién va primero">✋ Resolver a mano: ${esc(e.na)} o ${esc(e.nb)}</button></div>`).join('')}</div>` : ''}
    <div class="arr-filas">${filas.length ? filas.map(o => {
      const t = tokens.get(o.id), nom = t ? nombreDe(t) : '(token borrado)', v = t ? vinculo(t) : null, mini = (v && v.miniatura) || (t && t.imagen) || '';
      return `<div class="arr-fila${arrMio(t) ? ' mia' : ''}" data-arr-id="${esc(o.id)}"><span class="arr-ficha" style="border-color:${esc((t && t.color) || '#9A867E')}">${mini ? `<img src="${esc(mini)}" alt="">` : esc(inicial(nom))}</span>
        <span class="arr-nom">${esc(nom)}${num(o.sobre) > 0 ? ` <span title="Sobrepeso restado">⚖−${fmt(num(o.sobre))}</span>` : ''}</span><span class="arr-val">${fmt(num(o.valor))}</span>
        <span class="arr-ok" title="${yaTiro(o, t) ? 'Ya tiró' : 'Falta tirar'}">${yaTiro(o, t) ? '✔' : '…'}</span></div>`;
    }).join('') : `<div class="arr-nota">${soyGM ? 'La tabla está vacía: «Traer tokens».' : 'El GM está armando la tabla…'}</div>`}</div>
    ${botones ? `<footer>${botones}</footer>` : ''}`;
  // 🔀 Al ordenar, cada nombre se desliza de donde estaba a su lugar nuevo (en la ventana y en la tabla de turnos).
  const ids = iniciativa.orden.map(o => o.id).join('|');
  if(fase === 'ordenado' && arrIdsAntes && ids !== arrIdsAntes){
    arrDeslizar(caja.querySelector('.arr-filas'), '.arr-fila', filasAntes);
    arrDeslizar(document.getElementById('iniciativa-lista'), '[data-ini-fila]', arrPanelAntes);
    arrLatirMios(caja);
  }
  arrIdsAntes = ids;
  arrPanelAntes = arrPosiciones(document.getElementById('iniciativa-lista'), '[data-ini-fila]');
  caja.querySelectorAll('[data-arr-amano]').forEach(b => b.onclick = () => window.pptAMano(b.dataset.arrAmano));
  caja.querySelectorAll('[data-arr]').forEach(b => b.onclick = () => {
    const q = b.dataset.arr;
    if(q === 'achicar'){ arrAchicada = fase; caja.hidden = true; arranqueRender(); toast('La volvés a abrir con «⚔ Ver la tirada de iniciativa», en la tabla de turnos'); }
    else if(q === 'cancelar'){ b.disabled = true; arranqueCancelar().finally(() => { b.disabled = false; }); }
    else if(q === 'traer') iniciativaPonerTodos();
    else if(q === 'tirar'){ b.disabled = true; Promise.resolve(iniciativaTirar()).finally(() => { b.disabled = false; }); }
    else if(q === 'ordenar') iniciativaOrdenar();
    else if(q === 'empates') arranqueVerEmpates();
    else if(q === 'tirarfaltan'){ b.disabled = true; arranqueTirarPorFaltan().finally(() => { b.disabled = false; }); }
    else if(q === 'iniciar') iniciativaIniciarCombate();
  });
  // Tiraron todos: se miran los empates y se les cuenta a los jugadores (la pantalla del GM); el orden lo pone el GM con «Ordenar».
  if(soyGM && fase === 'jugadores' && iniciativa.orden.length && !faltan.length && !arrOrdenando){
    arrOrdenando = true;
    Promise.resolve(arranqueVerEmpates()).catch(err => console.error('Los empates:', err)).finally(() => { setTimeout(() => { arrOrdenando = false; }, 3000); });
  }
}
let arrIdsAntes = '', arrPanelAntes = null;
// Dónde está cada fila (id → alto desde el principio de la lista).
function arrPosiciones(lista, sel){
  const m = new Map();
  if(!lista) return m;
  const top = lista.getBoundingClientRect().top - lista.scrollTop;
  lista.querySelectorAll(sel).forEach(el => { const id = el.dataset.arrId || el.dataset.iniFila; if(id) m.set(id, el.getBoundingClientRect().top - top); });
  return m;
}
/* 💓 «Quedaste acá» (dueño, 2026-12-01: «al terminar de ordenarse, el nombre del jugador propio para los jugadores debe tener un pequeño latido,
   animación, brillo»): cuando los nombres ya se acomodaron, las filas de los personajes e invocaciones propios laten y brillan tres veces, en la
   ventana y en la tabla de turnos. Al GM, no. */
function arrLatirMios(caja){
  if(soyGM || typeof Element.prototype.animate !== 'function') return;
  const mias = [...(caja ? caja.querySelectorAll('.arr-fila.mia') : [])];
  document.querySelectorAll('#iniciativa-lista [data-ini-fila]').forEach(el => { if(arrMio(tokens.get(el.dataset.iniFila))) mias.push(el); });
  const poco = (typeof menosAnimaciones === 'function' && menosAnimaciones());
  mias.forEach(el => {
    el.style.position = el.style.position || 'relative';
    el.animate([
      {transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255,210,90,0)', background: ''},
      {transform: poco ? 'none' : 'scale(1.05)', boxShadow: '0 0 0 4px rgba(255,210,90,.55), 0 0 22px 6px rgba(255,200,80,.45)', background: 'rgba(255,210,90,.22)', offset: 0.35},
      {transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255,210,90,0)', background: ''},
    ], {duration: 900, delay: 1900, iterations: 3, easing: 'ease-in-out'});
  });
}
function arrDeslizar(lista, sel, antes){
  if(!lista || !antes || !antes.size || typeof Element.prototype.animate !== 'function') return;
  const poco = (typeof menosAnimaciones === 'function' && menosAnimaciones());
  const ahora = arrPosiciones(lista, sel);
  let k = 0;
  lista.querySelectorAll(sel).forEach(el => {
    const id = el.dataset.arrId || el.dataset.iniFila, de = antes.get(id), a = ahora.get(id);
    if(de === undefined || a === undefined || Math.abs(de - a) < 2) return;
    const sube = de > a;
    if(poco){ el.animate([{background: 'rgba(224,164,88,.35)'}, {background: ''}], {duration: 900}); return; }
    el.style.position = 'relative'; el.style.zIndex = sube ? '2' : '1';
    el.animate([
      {transform: `translateY(${de - a}px)`, boxShadow: '0 0 0 rgba(0,0,0,0)'},
      {transform: `translateY(${(de - a) * 0.45}px) scale(1.04)`, boxShadow: `0 6px 18px ${sube ? 'rgba(120,220,140,.35)' : 'rgba(230,110,90,.30)'}`, offset: 0.45},
      {transform: 'none', boxShadow: '0 0 0 rgba(0,0,0,0)'},
    ], {duration: 1400, delay: 150 + (k++) * 45, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards'}).onfinish = () => { el.style.zIndex = ''; };
  });
}

/* 🎲 El GM tira por los que faltan (dueño, 2026-12-01: «apareció la situación que faltaba tirar uno de las fichas de jugadores… al máster también le
   debería poder permitir tirar por los que faltan»): la tirada de siempre de cada personaje (con la Prisa y el sobrepeso) o invocación (js/136
   ordenManoTirar), a la Mesa como «la tiró el GM», y quedan como que ya tiraron (cuando no falta nadie, siguen los empates solos). */
async function arranqueTirarPorFaltan(){
  if(!soyGM || arranqueFase() !== 'jugadores') return;
  const nuevos = new Map(), sin = [];
  for(const o of arrFaltan()){
    const t = tokens.get(o.id), que = t && typeof ordenManoQueTira === 'function' ? ordenManoQueTira(t) : '';
    const tiro = que && que !== 'creep' ? await ordenManoTirar(t, que) : null;
    if(!tiro){ sin.push(t ? nombreDe(t) : '?'); continue; }
    nuevos.set(o.id, {valor: num(tiro.r.total), ...(que === 'pj' ? {sobre: num(tiro.sobre)} : {})});
    if(!ocultoParaMesa(o.id)) mesaPublicar(`Iniciativa · ${nombreDe(t)} (la tiró el GM)`, {...tiro.r, ficha: String(t.fichaId).split(SEP_INVOCACION)[0]});
  }
  if(sin.length) toast(`No se pudo tirar por: ${sin.join(', ')} — escribile el número en la tabla de turnos`);
  if(!nuevos.size) return;
  await guardarIniciativa({orden: iniciativa.orden.map(o => nuevos.has(o.id) ? {...o, ...nuevos.get(o.id)} : o), arranque: arranqueConTiraron([...nuevos.keys()])});
}

/* ---------- 🎲 Los empates ---------- */
// La Iniciativa base (el número que se tira, sin la Prisa ni el sobrepeso) de una fila. → número (0 si no se puede leer).
async function arranqueBase(id){
  const t = tokens.get(id);
  if(!t) return 0;
  try{
    if(t.tipo === 'creep'){ const d = iniciativaDeCreep(creepPrivadoDe(t.fichaId)); return d ? num(d.base) : 0; }
    if(String(t.fichaId || '').includes(SEP_INVOCACION)){
      if(typeof bnCargarPiezas === 'function') await bnCargarPiezas();
      const inv = await invDeToken(t);
      return inv && typeof InvCalculo !== 'undefined' ? num(InvCalculo.statValor(InvCalculo.migrar(structuredClone(inv)), 'ini')) : 0;
    }
    const d = await iniciativaDePj(t.fichaId);
    return d ? num(d.base) : 0;
  }catch(err){ console.error('La Iniciativa base:', err); return 0; }
}
// Quién lo juega: un creep, el GM (esta pantalla, que ordena); un personaje o una invocación, quien lo maneja (🎮 o su dueño).
function arrUidDe(t){ return !t ? '' : t.tipo === 'creep' ? (soyGM && fbUsuario ? fbUsuario.uid : '') : prisaUidDe(t); }
// Cómo se nombra para los jugadores: un creep que no vieron (o que el GM ocultó en la tabla), «un creep».
function arrNombrePublico(id){
  const t = tokens.get(id), o = iniciativa.orden.find(x => x.id === id);
  if(!t) return 'alguien';
  if(t.tipo === 'creep' && ((o && o.oculto) || t.oculto || !creepConocido(t) || enSigilo(t))) return 'un creep';
  return nombreDe(t);
}
/* El orden con los empates resueltos (lo llama iniciativaOrdenar, js/86). `lista`: ya de mayor a menor. → {orden, empates, arranque (o null: no tocar),
   porUid: {uid: [renglones]} (para el aviso de cada jugador), cronica: [renglones]}. */
async function arranqueDesempatar(lista){
  const cuenta = new Map();
  lista.forEach(o => cuenta.set(num(o.valor), (cuenta.get(num(o.valor)) || 0) + 1));
  const bases = {};
  for(const o of lista) if(cuenta.get(num(o.valor)) > 1) bases[o.id] = await arranqueBase(o.id);
  const r = OrdenTurnos.desempatar(lista, bases);
  const porUid = {}, cronica = [], ppt = {}, empates = [];
  const decir = (uid, txt) => { if(uid && (!fbUsuario || uid !== fbUsuario.uid)) (porUid[uid] = porUid[uid] || []).push(txt); };
  r.empates.forEach(e => {
    const ta = tokens.get(e.a), tb = tokens.get(e.b);
    if(!(ta && ta.tipo === 'pj') && !(tb && tb.tipo === 'pj')) return;   // dos creeps: el de más base primero y listo, sin contarlo (a los jugadores no les cambia nada)
    const ua = arrUidDe(ta), ub = arrUidDe(tb), na = arrNombrePublico(e.a), nb = arrNombrePublico(e.b);
    const nA = ta ? nombreDe(ta) : na, nB = tb ? nombreDe(tb) : nb;
    let como = e.como;
    if(como === 'ppt' && (!ua || !ub || ua === ub)) como = 'gm';   // los dos del mismo dueño (o dos creeps): los acomoda el GM
    const v = fmt(e.valor);
    // (dueño, 2026-12-01: «si es jugador vs. rival, que no diga los números de la iniciativa base; que simplemente diga que uno tiene más»)
    const contraRival = !!(ta && tb) && (ta.tipo === 'creep') !== (tb.tipo === 'creep');
    const cuenta = contraRival ? '' : ` (${fmt(e.baseA)} contra ${fmt(e.baseB)})`;
    if(como === 'base'){
      const linea = `🎲 Empate en ${v}: ${na} va antes que ${nb}${contraRival ? ': tiene más Iniciativa base.' : ` (más Iniciativa base: ${fmt(e.baseA)} contra ${fmt(e.baseB)}).`}`;
      cronica.push(linea); empates.push(linea);
      if(ta && ta.tipo === 'pj') decir(ua, `${nA}: sacaste ${v}, lo mismo que ${nb}, pero tenés más Iniciativa base${cuenta}: vas primero.`);
      if(tb && tb.tipo === 'pj') decir(ub, `${nB}: sacaste ${v}, lo mismo que ${na}, pero ${na === 'un creep' ? 'ese creep' : na} tiene más Iniciativa base${cuenta}: va primero.`);
    }else if(como === 'ppt'){
      const linea = `🎲 Empate en ${v} y también en Iniciativa base${contraRival ? '' : ` (${fmt(e.baseA)})`}: ${na} y ${nb} se desempatan con ✊ piedra, papel o tijera.`;
      cronica.push(linea);
      ppt[`${e.a}|${e.b}`] = {a: e.a, b: e.b, ua, ub, na: ta && ta.tipo === 'creep' ? (na === 'un creep' ? 'Un creep (lo juega el GM)' : `${na} (lo juega el GM)`) : nA,
        nb: tb && tb.tipo === 'creep' ? (nb === 'un creep' ? 'Un creep (lo juega el GM)' : `${nb} (lo juega el GM)`) : nB, juego: '', fin: ''};
      if(ta && ta.tipo === 'pj') decir(ua, `${nA}: sacaste ${v}, lo mismo que ${nb}, y tienen la misma Iniciativa base${contraRival ? '' : ` (${fmt(e.baseA)})`}: se desempata con ✊ piedra, papel o tijera.`);
      if(tb && tb.tipo === 'pj') decir(ub, `${nB}: sacaste ${v}, lo mismo que ${na}, y tienen la misma Iniciativa base${contraRival ? '' : ` (${fmt(e.baseA)})`}: se desempata con ✊ piedra, papel o tijera.`);
    }else{
      const linea = `🎲 Empate en ${v} y en Iniciativa base${contraRival ? '' : ` (${fmt(e.baseA)})`} entre ${na} y ${nb}: los acomoda el GM.`;
      cronica.push(linea); empates.push(linea);
      if(ta && ta.tipo === 'pj') decir(ua, `${nA}: sacaste ${v}, lo mismo que ${nb}, con la misma Iniciativa base: el orden lo decide el GM.`);
      if(tb && tb.tipo === 'pj' && ub !== ua) decir(ub, `${nB}: sacaste ${v}, lo mismo que ${na}, con la misma Iniciativa base: el orden lo decide el GM.`);
    }
  });
  if(soyGM && empates.some(l => /los acomoda el GM/.test(l))) toast('🎲 Hay un empate que no se resuelve solo (mismo dueño o tres con todo igual): acomodalos con ▲▼');
  const a0 = iniciativa.arranque;
  const arranque = arranqueActivo() ? {...a0, fase: 'ordenado', ppt, empates}
    : Object.keys(ppt).length ? {fase: 'fuera', tiraron: {}, ppt, empates} : (a0 ? {...a0, ppt: {}, empates: []} : null);
  return {orden: r.orden, empates: r.empates, arranque, porUid, cronica, bases, ppt, lineas: empates};
}
/* Tiraron todos (o el GM siguió sin los que faltan): los empates se miran ANTES de ordenar (dueño, 2026-12-01: «una vez que estén todas las
   iniciativas… si hay un empate, al jugador le tiene que aparecer algún mensajito… y una vez que está todo resuelto y el máster aprieta ordenar…»).
   Queda la fase 'empates' con las bases (para ordenar después igual), el piedra, papel o tijera que haga falta y el aviso a cada jugador empatado. */
async function arranqueVerEmpates(){
  if(!soyGM || !arranqueActivo()) return;
  const lista = ordenarIniciativa(iniciativa.orden.filter(o => iniciativaOcupaLugar(o.id)));
  const d = await arranqueDesempatar(lista);
  const a0 = iniciativa.arranque || {};
  const ok = await guardarIniciativa({arranque: {...a0, fase: 'empates', ppt: d.ppt, empates: d.lineas, bases: d.bases}});
  if(!ok || !d.cronica.length) return;
  const porUidTxt = {};
  Object.entries(d.porUid).forEach(([u, l]) => { porUidTxt[u] = l.join('\n'); });
  momentoAbrir({tipo: 'iniciativa-orden', icono: '🎲', titulo: 'Empates en la iniciativa', resultado: d.cronica.join('\n'), estado: 'listo',
    datos: {paraUids: Object.keys(porUidTxt), aviso: true, tituloAviso: '🎲 Empate en la iniciativa', porUid: porUidTxt}});
}
/* «Ordenar» durante el arranque (iniciativaOrdenar, js/86): con los empates ya mirados (si no, los mira ahora), de mayor a menor, el de más base primero y
   el que ganó el piedra, papel o tijera antes. → lo mismo que iniciativaOrdenar necesita: {orden, arranque}. */
async function arranqueOrdenar(){
  if(arranqueFase() !== 'empates') await arranqueVerEmpates();
  const a = iniciativa.arranque || {};
  let orden = OrdenTurnos.desempatar(ordenarIniciativa(iniciativa.orden.filter(o => iniciativaOcupaLugar(o.id))), a.bases || {}).orden;
  Object.values(a.ppt || {}).forEach(e => {
    if(!e || !e.fin || e.fin === 'cancelado') return;
    const pierde = e.fin === e.a ? e.b : e.a, ig = orden.findIndex(o => o.id === e.fin), ip = orden.findIndex(o => o.id === pierde);
    if(ig > ip && ip >= 0){ orden = orden.slice(); [orden[ig], orden[ip]] = [orden[ip], orden[ig]]; }
  });
  return {orden, arranque: {...a, fase: 'ordenado'}};
}
// ¿Un desempate que terminó mueve el orden ya? Solo si la tabla ya se ordenó (antes, lo tiene en cuenta «Ordenar»).
const arrMoverYa = () => iniciativa.iniciado !== true && (!arranqueActivo() || arranqueFase() === 'ordenado');

/* ---------- ✊ Piedra, papel o tijera ---------- */
async function arranquePptRevisar(){
  const a = iniciativa.arranque;
  if(!a || !a.ppt || !fbUsuario || typeof PPT === 'undefined') return;
  for(const [k, e] of Object.entries(a.ppt)){
    if(!e || e.fin) continue;
    // Lo crea quien juega el primero del par (está entre los dos: las reglas de `ppt` lo piden).
    if(!e.juego && e.ua === fbUsuario.uid && !arrPptCreando.has(k)){
      arrPptCreando.add(k);
      try{
        const ref = PPT.ref();
        await ref.set(PPT.docNuevo({a: {uid: e.ua, nombre: e.na}, b: {uid: e.ub, nombre: e.nb}, motivo: {tipo: 'libre', texto: 'para desempatar la iniciativa'}, aMano: true}));
        const ahora = iniciativa.arranque || a;
        await guardarIniciativa({arranque: {...ahora, ppt: {...(ahora.ppt || {}), [k]: {...e, juego: ref.id}}}});
      }catch(err){ console.error('No se pudo empezar el piedra, papel o tijera:', err); arrPptCreando.delete(k); }
      continue;
    }
    // Terminó: el que ganó va primero (la pantalla del GM).
    if(e.juego && soyGM && !arrPptCerrando.has(k)){
      let d = null;
      try{ const s = await fbDb.collection(fbRutaCampana('ppt')).doc(e.juego).get(); d = s.exists ? s.data() : {estado: 'cancelado'}; }catch(err){ continue; }
      if(!d || d.estado === 'jugando' || d.aManoTxt) continue;   // (resuelto a mano: lo anota quien lo resolvió, window.pptAMano)
      arrPptCerrando.add(k);
      const gana = d.estado === 'terminado' && (d.ganador === 'a' || d.ganador === 'b') ? (d.ganador === 'a' ? e.a : e.b) : '';
      const pierde = gana ? (gana === e.a ? e.b : e.a) : '';
      let orden = iniciativa.orden;
      if(gana && arrMoverYa()){
        const ig = orden.findIndex(o => o.id === gana), ip = orden.findIndex(o => o.id === pierde);
        if(ig > ip && ip >= 0){ orden = orden.slice(); [orden[ig], orden[ip]] = [orden[ip], orden[ig]]; }
      }
      const ahora = iniciativa.arranque || a;
      const ng = gana === e.a ? e.na : e.nb, np = gana === e.a ? e.nb : e.na;
      const linea = gana ? `✊ ${ng} ganó el piedra, papel o tijera: va antes que ${np}.` : `✊ El piedra, papel o tijera entre ${e.na} y ${e.nb} no terminó: los acomoda el GM.`;
      await guardarIniciativa({...(orden !== iniciativa.orden ? {orden} : {}), arranque: {...ahora, ppt: {...(ahora.ppt || {}), [k]: {...e, fin: gana || 'cancelado'}}, empates: [...(ahora.empates || []), linea]}});
      if(gana && iniciativa.iniciado === true) toast('✊ El combate ya había empezado: si hace falta, acomodalos con ▲▼');
      if(!gana) toast(linea);
    }
  }
}
setInterval(() => { arranquePptRevisar().catch(err => console.error('Piedra, papel o tijera de la iniciativa:', err)); }, 2500);

/* ✋ Resolver a mano el piedra, papel o tijera de la iniciativa (dueño, 2026-12-01: «tiene que tener la opción resolver a mano, como siempre, porque
   es muy probable que si son dos jugadores los que empatan, lo vayan a arreglar entre sí»). Lo ofrecen la ventanita del juego (comun/ppt.js, `aMano`) y la
   ventana de la iniciativa; lo puede usar cualquiera de los dos o el GM: se elige quién va primero, se corta el juego y el orden queda así. */
window.pptAMano = async function(juegoId){
  const a = iniciativa.arranque || {};
  const par = Object.entries(a.ppt || {}).find(([, e]) => e && e.juego === juegoId && !e.fin);
  if(!par){ toast('Ese desempate ya se resolvió'); return; }
  const [k, e] = par;
  const v = await Confirmar.elegir('Lo arreglaron entre ustedes: ¿quién va primero?', {titulo: '✋ Resolver a mano', icono: '✊', no: 'Cancelar', opciones: [
    {valor: 'a', texto: `${e.na} va primero`}, {valor: 'b', texto: `${e.nb} va primero`}]});
  if(!v) return;
  const gana = v === 'a' ? e.a : e.b, pierde = v === 'a' ? e.b : e.a, ng = v === 'a' ? e.na : e.nb, np = v === 'a' ? e.nb : e.na;
  const ahora = iniciativa.arranque || a, cur = (ahora.ppt || {})[k];
  if(!cur || cur.fin){ toast('Ese desempate ya se resolvió'); return; }
  arrPptCerrando.add(k);
  let orden = iniciativa.orden;
  if(arrMoverYa()){
    const ig = orden.findIndex(o => o.id === gana), ip = orden.findIndex(o => o.id === pierde);
    if(ig > ip && ip >= 0){ orden = orden.slice(); [orden[ig], orden[ip]] = [orden[ip], orden[ig]]; }
  }
  const linea = `✋ Resuelto a mano: ${ng} va antes que ${np}.`;
  const ok = await guardarIniciativa({...(orden !== iniciativa.orden ? {orden} : {}), arranque: {...ahora, ppt: {...(ahora.ppt || {}), [k]: {...cur, fin: gana}}, empates: [...(ahora.empates || []), linea]}});
  if(!ok){ arrPptCerrando.delete(k); return; }
  try{ await fbDb.collection(fbRutaCampana('ppt')).doc(juegoId).update({estado: 'cancelado', aManoTxt: linea, actualizado: firebase.firestore.FieldValue.serverTimestamp()}); }
  catch(err){ console.error('No se pudo cerrar el piedra, papel o tijera:', err); }
  mesaLinea(linea, 'recordatorio');
  if(iniciativa.iniciado === true) toast('El combate ya había empezado: si hace falta, acomodalos con ▲▼');
};
