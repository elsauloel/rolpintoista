// js/90-proteccion-jefe.js — 🛡 La Protección de jefe (2026-11-01, dueño: «no tiene que ser obligatorio sino un recordatorio de reglas… que el GM pueda
// definir sobre la marcha»). La regla la aplica sola Combatiente (JEFE_INMUNE / JEFE_UN_TURNO) y avisa acá (`window.avisoJefe(info)`, Combatiente.reglaJefe).
/* N23 (dueño, 2026-12-23): sin la ventana del medio que frenaba al GM. Ahora:
   - un cartel dorado flota sobre el jefe y lo ven todos: «👑 PROTECCIÓN DE JEFE» y abajo qué pasó («Inmune a Stun», «Silencio: 1 turno», «No muere»);
   - al lado del token, unido con una rayita («que el botón aplicar igual aparezca… vinculado al token»), el GM tiene 15 segundos el botón «Aplicar igual»
     («Aplicar completo» si se acortó, «Que muera igual» si lo salvó). Sigue al token y al mapa; si no lo toca, se va y vale la regla.
   Lo usan también la tabla de una zona con duelo (js/13 + js/112) y la tirada extra de una zona (js/66). GM Tools, sin mapa, sigue preguntando. */
const JEFE_TITULO = '👑 PROTECCIÓN DE JEFE', JEFE_BOTON_SEG = 15;
const jefeBotones = [];   // {tokId, el, hasta, desde}
let jefeBotonesRaf = 0;

const jefeSubTxt = info => { const e = String((info && info.estado && info.estado.nombre) || '').trim(); return info && info.tipo === 'unTurno' ? `${e}: 1 turno` : e ? `Inmune a ${e}` : 'Inmune'; };
// El token de un jefe: por el id de su creep o, si no, por el nombre.
function jefeTokenDe(info){
  const l = [...tokens.entries()].filter(([, t]) => t && t.tipo === 'creep');
  const p = l.find(([, t]) => info.creepId && (t.fichaId === info.creepId || ((typeof creepPrivadoDe === 'function' && creepPrivadoDe(t.fichaId)) || {}).id === info.creepId))
    || l.find(([, t]) => nombreDe(t) === info.creepNombre);
  return p ? p[0] : '';
}
/* 💥 La protección se rompe (N24, 2026-12-24; las cuentas, en Combatiente.jefeGastar / jefeVuelve). Cada vez que frena o acorta algo gasta una carga:
   cuántas quedan lo muestra la corona del token, una punta por carga (js/174; dueño, 2026-12-24). En 0, «💥 PROTECCIÓN ROTA»: por una ronda entera todo le entra. Vuelve
   sola, llena, cuando en la ronda siguiente llega el turno en que se rompió; y al empezar un combate. El GM la maneja con el 👑 de la ficha lite. */
const jefeIni = () => ({ronda: num(iniciativa.ronda), turno: num(iniciativa.turno), orden: iniciativa.orden.map(o => o.id)});
const jefeAhora = () => iniciativa.iniciado === true && iniciativa.orden.length ? {ronda: num(iniciativa.ronda), turno: num(iniciativa.turno), id: (iniciativa.orden[iniciativa.turno] || {}).id || ''} : {};
const jefeCargasTxt = q => q === 1 ? 'queda 1 carga' : `quedan ${q} cargas`;
async function jefeFreno(tokId, sub){
  jefeCartel(tokId, sub);   // ya, sin esperar a que se guarde: sale junto con la punta que se rompe (cuántas quedan lo cuenta la corona, js/174)
  const t = tokens.get(tokId);
  let r = null;
  if(soyGM && t){ try{ await modificarCreep(t.fichaId, sc => { r = Combatiente.jefeGastar(sc, jefeAhora()); return {}; }); }catch(err){ console.error('Protección de jefe: no se pudo gastar la carga', err); } }
  if(r && r.rota) jefeRotaAviso(tokId, 3300);   // (cuando se va el primer cartel: antes se pisaban)
}
function jefeRotaAviso(tokId, espera){
  const t = tokens.get(tokId);
  setTimeout(() => jefeCartel(tokId, 'Por una ronda, todo le entra', '💥 PROTECCIÓN ROTA'), espera || 0);
  try{ mesaLinea(`💥 ${t ? nombreDe(t) : 'El jefe'}: se rompió la Protección de jefe. Por una ronda, todo le entra normal`); }catch(e){}
}
// Al cambiar el turno (js/04): la que cumplió su ronda vuelve. `nuevo`: recién empieza el combate, todas llenas.
async function jefeRondaRevisar(nuevo){
  if(!soyGM || !iniciativa.orden.length) return;
  const ini = jefeIni();
  for(const [id, e] of creepsPriv){
    const sc = e && e.sc;
    if(!sc || !sc.jefe || (!sc.jefeRota && !(nuevo && sc.jefeCargas !== undefined))) continue;
    const sinFecha = !nuevo && !(num(sc.jefeRota.ronda) > 0);   // rota sin orden de turnos (o desde GM Tools): la ronda se cuenta desde ahora
    if(!nuevo && !sinFecha && !Combatiente.jefeVuelve(sc.jefeRota, ini)) continue;
    try{
      await modificarCreep(id, x => { if(sinFecha){ if(x.jefeRota) x.jefeRota = {...x.jefeRota, ...jefeAhora()}; } else Combatiente.jefeLlenar(x); return {}; });
      if(nuevo || sinFecha) continue;
      const tk = [...tokens.entries()].find(([, t]) => t && t.tipo === 'creep' && t.fichaId === id);
      if(tk) jefeCartel(tk[0], 'Volvió entera');
      mesaLinea(`🛡 ${sc.nombre || 'El jefe'}: volvió la Protección de jefe`);
    }catch(err){ console.error('Protección de jefe: no se pudo devolver', err); }
  }
}
// El 👑 de la ficha lite de un jefe (js/15): romperla, devolverla o tocar las cargas a mano.
async function jefeAMano(creepId){
  const e = creepsPriv.get(creepId), sc = e && e.sc; if(!soyGM || !sc) return;
  const q = Combatiente.jefeQuedan(sc), max = Combatiente.jefeMax(sc);
  const r = await Confirmar.elegir(sc.jefeRota ? 'Está rota: todo le entra normal hasta que pase la ronda.' : `Le ${jefeCargasTxt(q)} de ${max}. Gasta una cada vez que frena o acorta algo; en 0 se rompe por una ronda.`,
    {titulo: 'Protección de jefe', icono: '👑', no: 'Dejarla así', opciones: [
      ...(sc.jefeRota || q < max ? [{texto: 'Devolverla llena', detalle: `Con sus ${max} cargas`, valor: 'llenar'}] : []),
      ...(sc.jefeRota ? [] : [...(q > 1 ? [{texto: 'Sacarle una carga', detalle: `Le ${jefeCargasTxt(q - 1)}`, valor: 'menos'}] : []),
        {texto: 'Romperla ahora', detalle: 'Por una ronda, todo le entra normal', valor: 'romper'}])]});
  if(!['llenar', 'menos', 'romper'].includes(r)) return;
  await modificarCreep(creepId, x => { if(r === 'llenar') Combatiente.jefeLlenar(x); else if(r === 'romper') Combatiente.jefeRomper(x, jefeAhora()); else Combatiente.jefeGastar(x, jefeAhora()); return {}; });
  const tk = [...tokens.entries()].find(([, t]) => t && t.tipo === 'creep' && t.fichaId === creepId);
  if(r === 'romper' && tk) jefeRotaAviso(tk[0]);
  else toast(r === 'llenar' ? '👑 Protección de jefe, llena' : `👑 Le ${jefeCargasTxt(q - 1)}`);
}
function jefeCartel(tokId, sub, titulo){
  if(tokId && typeof ganchoEvaPublicar === 'function') Promise.resolve(ganchoEvaPublicar(tokId, titulo || JEFE_TITULO, {color: 'jefe', sub, dur: 3200})).catch(err => console.error('El cartel de la Protección de jefe:', err));
}
// El botón junto al token, solo en la pantalla del GM. `alClic` puede devolver una promesa.
function jefeBoton(tokId, texto, que, alClic){
  if(!soyGM || !tokId || !tokens.get(tokId)) return null;
  const el = document.createElement('div');
  el.className = 'jefe-boton';
  el.innerHTML = `<i></i><button type="button" title="${esc(`${que}: saltearse la Protección de jefe`)}"><b>${esc(texto)}</b> <em>${esc(que)}</em> <span>${JEFE_BOTON_SEG} s</span></button>`;
  const b = {tokId, el, hasta: 0, desde: Date.now()};
  el.querySelector('button').onclick = ev => {
    ev.stopPropagation(); jefeBotonSacar(b);
    Promise.resolve().then(alClic).catch(err => { console.error(err); toast('No se pudo aplicar: ' + (err.message || err)); });
  };
  document.body.appendChild(el);
  jefeBotones.push(b);
  if(!jefeBotonesRaf) jefeBotonesRaf = requestAnimationFrame(jefeBotonesMover);
  return b;
}
function jefeBotonSacar(b){ const i = jefeBotones.indexOf(b); if(i >= 0) jefeBotones.splice(i, 1); b.el.remove(); }
function jefeBotonesMover(){
  jefeBotonesRaf = 0;
  // Los 15 segundos corren cuando el mapa está a la vista: con el cuadro del duelo o un aviso al centro, espera (como el cartel, js/96; como mucho 25 s).
  const tapado = (typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId()) || (typeof AvisoCombate !== 'undefined' && AvisoCombate.abierto && AvisoCombate.abierto());
  const ahora = Date.now(), r = lienzo.getBoundingClientRect(), puestos = {};
  for(const b of [...jefeBotones]){
    const t = tokens.get(b.tokId);
    if(!b.hasta && (!tapado || ahora - b.desde > 25000)) b.hasta = ahora + JEFE_BOTON_SEG * 1000;
    if(!t || (b.hasta && ahora >= b.hasta)){ jefeBotonSacar(b); continue; }
    b.el.style.visibility = b.hasta ? 'visible' : 'hidden';
    const n = puestos[b.tokId] = (puestos[b.tokId] || 0) + 1;
    b.el.classList.toggle('varios', jefeBotones.filter(x => x.tokId === b.tokId).length > 1);
    if(b.hasta){ const s = `${Math.ceil((b.hasta - ahora) / 1000)} s`, sp = b.el.querySelector('span'); if(sp.textContent !== s) sp.textContent = s; }
    const m = hexCentro(t.col, t.fila), z = vista.zoom, w = b.el.offsetWidth || 180, h = b.el.offsetHeight || 36;
    const cx = r.left + m.x * z + vista.x, cy = r.top + m.y * z + vista.y, borde = HEX * z * 0.74;
    const izq = cx + borde + w > r.right - 8;   // sin lugar a la derecha: del otro lado
    b.el.classList.toggle('izq', izq);
    b.el.style.left = Math.round(Math.max(r.left + 8, Math.min(r.right - w - 8, izq ? cx - borde - w : cx + borde))) + 'px';
    b.el.style.top = Math.round(Math.max(r.top + 8, Math.min(r.bottom - h - 8, cy - h / 2 + (n - 1) * (h + 6)))) + 'px';
  }
  if(jefeBotones.length) jefeBotonesRaf = requestAnimationFrame(jefeBotonesMover);
}
// Ponerle igual al creep un estado que la regla frenó o acortó.
async function jefeAplicarIgual(tokId, estado, completo){
  const tok = tokens.get(tokId); if(!tok) return;
  await modificarCreep(tok.fichaId, sc => {
    const est = JSON.parse(JSON.stringify(estado));
    est.id = idEstadoNuevo();
    return Combatiente.agregarEstado(sc.estados = sc.estados || [], est, {...sc, sinJefe: true});
  });
  try{ mesaLinea(`🛡 ${nombreDe(tok)}: el GM aplicó ${estado.nombre} ${completo ? 'completo' : 'igual'} (sin la Protección de jefe)`); }catch(e){}
}
// La muerte o el desmayo de una tabla que la protección frenó: el cartel y el botón. `matar`: lo que la aplica igual.
function jefeSalvado(tokId, muere, matar){
  jefeFreno(tokId, muere ? 'No muere' : 'No se desmaya');
  jefeBoton(tokId, muere ? 'Que muera igual' : 'Que se desmaye igual', muere ? 'Muerte' : 'Desmayo', async () => {
    const t = tokens.get(tokId), nom = t ? nombreDe(t) : 'El jefe';
    await matar();
    try{ mesaLinea(`🛡 ${nom}: el GM decidió que ${muere ? 'muera' : 'se desmaye'} igual (sin la Protección de jefe)`); }catch(e){}
  });
}
window.avisoJefe = function(info){
  if(!info) return;
  try{ mesaLinea(info.txt); }catch(e){}
  const tokId = jefeTokenDe(info);
  if(!tokId) return;
  jefeFreno(tokId, jefeSubTxt(info));
  if(!info.estado) return;
  const unTurno = info.tipo === 'unTurno';
  jefeBoton(tokId, unTurno ? 'Aplicar completo' : 'Aplicar igual', info.estado.nombre, () => jefeAplicarIgual(tokId, info.estado, unTurno));
};
