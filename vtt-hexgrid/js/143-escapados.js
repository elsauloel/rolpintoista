// js/143-escapados.js — 🌀 «¿Cuenta como escapado?» (2026-11-29, cola «🏃 Un creep que se va por un Town portal no cuenta como escapado»).
/* Cuando un creep sale del mapa durante un combate por un portal (js/84, townPortalEscapo → comun/escapados.js), queda pendiente en
   `gm/escapados` y la pantalla del GM pregunta, con el cartel de siempre (AvisoCombate.cartel), «🌀 <creep> se fue por <portal>: ¿cuenta como
   escapado?» Sí / No. Escucha el documento: si la pantalla no estaba abierta cuando pasó, la pregunta sale al abrirla. Con dos pantallas del GM,
   contesta la primera (transacción) y la otra cierra su cartel. Lo que quede sin contestar se pregunta al Finalizar combate (CombateFin.creepsEnMapa). */
const escapadosMostrados = new Set();
let escapadosEscucha = null;
function escapadosEscuchar(){
  if(escapadosEscucha || !soyGM || typeof fbDb === 'undefined' || !fbDb || !FB_CAMPANA || typeof Escapados === 'undefined' || typeof AvisoCombate === 'undefined') return;
  escapadosEscucha = Escapados.ref().onSnapshot(s => {
    const d = Escapados.norm(s.exists ? s.data() : null), pend = new Set(d.pend.map(p => p.id));
    [...escapadosMostrados].forEach(id => { if(!pend.has(id)){ AvisoCombate.cartel('escapo:' + id, null); escapadosMostrados.delete(id); } });
    d.pend.forEach(escapadoMostrar);
  }, err => console.error('No se pudo escuchar a los que se fueron por un portal:', err));
}
setInterval(() => { try{ escapadosEscuchar(); }catch(err){ console.error(err); } }, 1500);
function escapadoMostrar(p){
  if(escapadosMostrados.has(p.id)) return;
  escapadosMostrados.add(p.id);
  const clave = 'escapo:' + p.id;
  const contestar = async si => {
    AvisoCombate.cartel(clave, null);
    let r = null;
    try{ r = await Escapados.responderFS(p.id, si); }
    catch(err){ console.error('No se pudo guardar si cuenta como escapado:', err); toast('No se pudo guardar la respuesta'); escapadosMostrados.delete(p.id); return; }
    if(!r){ toast('Eso ya se contestó desde otra pantalla'); return; }
    toast(si ? `🌀 ${p.nombre} cuenta como escapado al finalizar el combate` : `${p.nombre} no cuenta como escapado`);
  };
  AvisoCombate.cartel(clave, {icono: '🌀', titulo: '¿Cuenta como escapado?',
    pasos: [{titulo: p.nombre, texto: Escapados.pregunta(p.nombre, p.portal)}], texto: Escapados.DETALLE,
    botones: [{texto: 'Sí, cuenta', alClic: () => contestar(true)}, {texto: 'No', sec: true, alClic: () => contestar(false)}]});
}
// Al Finalizar combate se pregunta lo pendiente con su propio cartel (Escapados.resolverPendientes): este se cierra (no se vuelve a abrir).
function escapadoCartelCerrar(id){ if(escapadosMostrados.has(id)) AvisoCombate.cartel('escapo:' + id, null); }
