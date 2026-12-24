/* ⚡ La Botonera se cierra sola después de usarla (N17, dueño, 2026-12-23) — también la de las invocaciones y las Acciones de un creep.
   Se cierra cuando la acción SE HIZO, no al tocar el botón: `usoEmpieza` anota qué botón se tocó y `usoHecho` llega cuando ese personaje cambió
   (bnUi.cambio, acCambiarCreep) o cuando sale su línea o su tirada en la Mesa (mesaAntesDePublicar, como «actúa fuera de su turno»). Si pregunta algo
   (con qué arma, cuánto SP, «te faltan No2»), espera; si se cancela o no se pudo, nada llega y queda abierta. Mirar (🔍, Ver, 👁), editar, el
   equipo y el cinturón no son usos. Al abrirse un duelo ya se cerraba (js/155), con 📌 o sin él.
   🗺 Si después hay que elegir algo en el mapa (un token, una casilla, un área), se cierra sí o sí, también con el 📌 (dueño, 2026-12-23: «ocupa mucho
   espacio del mapa»): `usoElegirEnMapa`, desde el único camino para elegir, `elegirDestino` (js/02), y `iniciarColocacion` (js/09). Solo se esconde:
   lo que estaba haciendo sigue.
   📌 (`botonera-fija` en este navegador): no se cierra sola. */
'use strict';
const UsoBotonera = (() => {
  const USOS = new Set(['tirarstat', 'botoneraaccion', 'ejecutar', 'danohab', 'consume', 'sigilo', 'levantarse', 'soltarse', 'tirarsocial', 'talisman', 'ayudarsoltar', 'levantararma',
    'invtirarstat', 'invsuelta', 'invatacar', 'invotroataque', 'invdanio', 'ejecutarhabinv', 'danohabinv', 'invlevantarse', 'invsoltarse', 'invayudarsoltar', 'invlevantararma',
    'tirarstatcreep', 'esquivarcreep', 'fuerzacreep', 'daniocreep', 'levantarcreep', 'soltarcreep', 'parrycreep', 'bloqueocreep', 'atacarcreep', 'otroataquecreep', 'cinConsumir',
    'especialcreep', 'danohabcreep', 'ayudarsoltarcreep', 'levantararmacreep']);
  const esUso = datos => Object.keys(datos || {}).some(k => USOS.has(k));
  // El Parry suelto espera su Bloqueo, que se tira desde la misma Botonera: ahí queda abierta.
  const esParry = datos => !!(datos && (datos.botoneraaccion === 'parry' || datos.parrycreep || /:parry$/.test(datos.invtirarstat || '')));
  const nombrado = (texto, nombre) => !!nombre && String(texto || '').includes(nombre);
  return {esUso, esParry, nombrado};
})();
const USO_FIJA = 'botonera-fija', USO_VIVE_MS = 60e3, USO_ESPERA_MS = 350;
let usoPend = null;   // {cual: 'bn' | 'ac', nombre, parry, saltar, hora, hecho, reloj}
const usoFija = () => { try{ return localStorage.getItem(USO_FIJA) === '1'; }catch(e){ return false; } };
const usoVentana = cual => cual === 'bn' ? (typeof bn !== 'undefined' ? bn : null) : (typeof ac !== 'undefined' ? ac : null);
function usoOlvidar(cual){
  if(!usoPend || (cual && usoPend.cual !== cual)) return;
  clearTimeout(usoPend.reloj);
  usoPend = null;
}
function usoEmpieza(cual, b){
  usoOlvidar();
  const v = usoVentana(cual);
  if(!v || v.host.hidden || !UsoBotonera.esUso(b.dataset)) return;
  const inv = cual === 'bn' && v.invId && ((v.S && v.S.invocaciones) || []).find(i => i && i.id === v.invId);
  const creep = cual === 'ac' ? acCreep() : null;
  usoPend = {cual, nombre: String(creep ? creep.nombre : inv ? inv.nombre : (v.S && v.S.meta && v.S.meta.nombre) || '').trim(), parry: UsoBotonera.esParry(b.dataset),
    saltar: cual === 'ac' && (b.dataset.atacararma || b.dataset.danioarma) ? 1 : 0,   // «Atacar con…» de un creep: el primer cambio es elegir el arma
    hora: Date.now(), hecho: false, reloj: 0};
}
function usoHecho(cual, porCambio){
  const p = usoPend;
  if(!p || p.cual !== cual) return;
  if(Date.now() - p.hora > USO_VIVE_MS){ usoOlvidar(); return; }
  if(porCambio && p.saltar){ p.saltar--; return; }
  if(p.hecho) return;
  p.hecho = true;
  p.reloj = setTimeout(usoCerrar, USO_ESPERA_MS);
}
function usoCerrar(){
  const p = usoPend, v = p && usoVentana(p.cual);
  if(!p) return;
  if(!v || v.host.hidden || usoFija()){ usoOlvidar(); return; }
  if(p.parry && (p.cual === 'ac' ? acParry.has(v.creepId) : v.invId ? !!(v.invParry && v.invParry.has(v.invId)) : !!v.parryPendiente)){ usoOlvidar(); return; }
  if(v.raiz.querySelector('.scrim.open, .pap-fondo')){ p.reloj = setTimeout(usoCerrar, 400); return; }   // quedó un cartel suyo abierto: cuando se cierre
  usoOlvidar();
  if(p.cual === 'ac') cerrarAccionesNuevas(); else cerrarBotoneraNueva();
}
function usoElegirEnMapa(){
  usoOlvidar();
  try{ if(typeof bn !== 'undefined' && bn && bn.host && !bn.host.hidden) cerrarBotoneraNueva(); }catch(err){ console.error(err); }
  try{ if(typeof ac !== 'undefined' && ac && ac.host && !ac.host.hidden) cerrarAccionesNuevas(); }catch(err){ console.error(err); }
}
function usoTexto(texto){ if(usoPend && UsoBotonera.nombrado(texto, usoPend.nombre)) usoHecho(usoPend.cual); }
{ const antes = window.mesaAntesDePublicar, mias = window.mesaLlegaronMias;
  window.mesaAntesDePublicar = t => { if(antes) antes(t); usoTexto(t); };
  window.mesaLlegaronMias = docs => { if(mias) mias(docs); docs.forEach(t => usoTexto(`${t.quien || ''} ${t.origen || ''}`)); };
}
/* 📌 El botón, al lado de Cerrar */
const usoFijaTitulo = si => si ? 'Fija: no se cierra sola después de usarla (si hay que elegir algo en el mapa se cierra igual, para que lo veas). Tocá para soltarla.'
  : 'Dejarla fija: que no se cierre sola después de cada acción. Se recuerda en este navegador.';
const usoFijaHtml = () => { const si = usoFija(); return `<button class="iconbtn" data-uso-fija aria-pressed="${si}" title="${usoFijaTitulo(si)}" style="${usoFijaEstilo(si)}">📌</button>`; };
const usoFijaEstilo = si => si ? 'border-color:var(--brass);background:rgba(224,164,88,.22)' : 'opacity:.6';
function usoFijaClic(b){
  if(!b || b.dataset.usoFija === undefined) return false;
  const si = !usoFija();
  try{ localStorage.setItem(USO_FIJA, si ? '1' : '0'); }catch(e){}
  usoOlvidar();
  b.setAttribute('aria-pressed', si); b.title = usoFijaTitulo(si); b.setAttribute('style', usoFijaEstilo(si));
  toast(si ? '📌 Queda fija: no se cierra sola' : '📌 Suelta: se cierra sola después de cada acción');
  return true;
}
