/* =========================================================
   🌀 LOS CREEPS QUE SE VAN DEL MAPA POR UN PORTAL (2026-11-29, dueño: «un creep usó un town portal, se fue del mapa y a la hora de calcular el
   botín no lo tomó como escapado… cuando un creep hace blink out, le aparezca al GM qué hacer con la experiencia»).
   Cuando un creep sale del mapa durante un combate (hoy, el Town portal: vtt-hexgrid/js/84; cualquier otro «blink out» que saque un token de
   creep del mapa tiene que llamar a `Escapados.anotar`), queda PENDIENTE y al GM le aparece «🌀 <creep> se fue por <portal>: ¿cuenta como
   escapado?» Sí / No (vtt-hexgrid/js/143; si la pantalla del GM no estaba abierta, al abrirla; y si quedó sin contestar, al Finalizar combate,
   antes del reporte: `CombateFin.creepsEnMapa` llama a `resolverPendientes`).
   - Sí → `ids`: el fin del combate lo suma como «Escapó 🌀» con sus reglas de siempre (comun/combate-fin.js, unirEscapados).
   - No → `no`: no se cuenta (como no tiene token, el reporte no lo muestra: como si no hubiera estado).
   Todo vive en `campanas/<id>/gm/escapados` = {ids: [creepId], pend: [{id, nombre, portal}], no: [creepId]} (solo el GM: sin reglas nuevas). Se
   vacía al publicar las recompensas y con «↺ Reiniciar combate» de GM Tools (como antes). Ctrl+Z de la entrada al portal lo saca de todo.
   En narrativo (sin combate) no se anota ni se pregunta.
   Lo puro (norm, anotar, responder, quitar, pregunta, enCombate) se prueba en comun/pruebas.html.
   ========================================================= */
const Escapados = (() => {
  const TOPE = 60;
  const txt = (v, n) => String(v == null ? '' : v).slice(0, n);
  const lista = v => Array.isArray(v) ? v.filter(x => typeof x === 'string' && x).slice(0, TOPE) : [];
  // El documento, siempre con las tres listas (uno viejo, del 2026-11-20, trae solo `ids`).
  function norm(d){
    const o = d || {};
    const pend = (Array.isArray(o.pend) ? o.pend : []).filter(p => p && typeof p.id === 'string' && p.id)
      .map(p => ({id: p.id, nombre: txt(p.nombre, 80), portal: txt(p.portal, 60)})).slice(0, TOPE);
    return {ids: lista(o.ids), pend, no: lista(o.no)};
  }
  // Un creep que se fue: queda pendiente, salvo que ya esté contestado o pendiente (no se pregunta dos veces en el mismo combate).
  function anotar(d, e){
    const s = norm(d);
    if(!e || !e.id) return s;
    const id = String(e.id);
    if(s.ids.includes(id) || s.no.includes(id) || s.pend.some(p => p.id === id)) return s;
    s.pend.push({id, nombre: txt(e.nombre || 'Un creep', 80), portal: txt(e.portal || 'un portal', 60)});
    return s;
  }
  // La respuesta del GM: Sí → ids; No → no. Si ya no estaba pendiente (lo contestó otra pantalla), devuelve null.
  function responder(d, id, si){
    const s = norm(d);
    if(!s.pend.some(p => p.id === id)) return null;
    s.pend = s.pend.filter(p => p.id !== id);
    if(si){ if(!s.ids.includes(id)) s.ids.push(id); s.no = s.no.filter(x => x !== id); }
    else{ if(!s.no.includes(id)) s.no.push(id); s.ids = s.ids.filter(x => x !== id); }
    return s;
  }
  // Ctrl+Z de la entrada al portal: como si no se hubiera ido.
  function quitar(d, id){
    const s = norm(d);
    return {ids: s.ids.filter(x => x !== id), pend: s.pend.filter(p => p.id !== id), no: s.no.filter(x => x !== id)};
  }
  // 🌀 (2026-12-03, dueño: «el Town Portal para creeps debe simplemente esconder el token») El creep que entra al Town portal queda escondido en el
  // mapa y cuenta como escapado directo, sin preguntar: en el reporte el GM lo tilda o destilda («Escapó», P418 3).
  function marcar(d, id){
    const s = norm(d);
    if(!id) return s;
    id = String(id);
    s.pend = s.pend.filter(p => p.id !== id); s.no = s.no.filter(x => x !== id);
    if(!s.ids.includes(id)) s.ids.push(id);
    return s;
  }
  const pregunta = (nombre, portal) => `🌀 ${nombre || 'Un creep'} se fue por ${portal || 'un portal'}: ¿cuenta como escapado?`;
  const DETALLE = 'Sí: al finalizar el combate cuenta como «Escapó 🌀» (el 20 % de su experiencia si está tildado contar a los que escaparon; sin oro ni ítems). No: no se cuenta.';
  // ¿Hay combate? El mapa en modo combate, o el orden de turnos con el combate iniciado (OrdenTurnos.enCurso).
  const enCombate = (modo, ini) => modo === 'combate' || !!(ini && typeof OrdenTurnos !== 'undefined' && OrdenTurnos.enCurso && OrdenTurnos.enCurso(ini, modo));

  /* --- Firestore (solo el GM) --- */
  const ref = () => fbDb.doc(fbRutaCampana('gm/escapados'));
  const esGM = () => typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm;
  // Cambia el documento en una transacción con `f(doc) → doc nuevo | null` (null: no escribe). → lo que devolvió f.
  async function cambiar(f){
    return fbDb.runTransaction(async tx => {
      const s = await tx.get(ref());
      const nuevo = f(s.exists ? s.data() : null);
      if(nuevo) tx.set(ref(), {...nuevo, actualizado: firebase.firestore.FieldValue.serverTimestamp()});
      return nuevo;
    });
  }
  const anotarFS = e => cambiar(d => anotar(d, e));
  const responderFS = (id, si) => cambiar(d => responder(d, id, si));
  const quitarFS = id => cambiar(d => quitar(d, id));
  const marcarFS = id => cambiar(d => marcar(d, id));
  async function leer(){
    try{ const d = await ref().get(); return norm(d.exists ? d.data() : null); }
    catch(err){ console.error('No se pudo leer quién se fue por un portal:', err); return norm(null); }
  }
  // Al Finalizar combate: lo que quedó sin contestar se pregunta ahora, de a uno (`preguntar(texto, p)` → bool; por defecto, Confirmar).
  // → los ids que se contestaron «Sí» acá (una lectura justo después de la transacción puede venir de la copia local, todavía sin ellos).
  async function resolverPendientes(preguntar){
    const siIds = [];
    if(!esGM()) return siIds;
    const s = await leer();
    for(const p of s.pend){
      if(typeof escapadoCartelCerrar === 'function') escapadoCartelCerrar(p.id);   // (el mapa: su cartel de la misma pregunta, para no mostrarla dos veces)
      const si = preguntar ? await preguntar(pregunta(p.nombre, p.portal), p)
        : await Confirmar.preguntar(`${pregunta(p.nombre, p.portal)}\n\n${DETALLE}`, {titulo: 'Se fue del mapa', icono: '🌀', si: 'Sí, cuenta', no: 'No'});
      try{ if(await responderFS(p.id, !!si) && si) siIds.push(p.id); }catch(err){ console.error('No se pudo guardar si cuenta como escapado:', err); }
    }
    return siIds;
  }
  return {norm, anotar, responder, quitar, marcar, marcarFS, pregunta, DETALLE, enCombate, ref, leer, anotarFS, responderFS, quitarFS, resolverPendientes};
})();
