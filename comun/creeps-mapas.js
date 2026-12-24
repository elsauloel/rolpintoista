/* =========================================================
   CREEPS-MAPAS — en qué mapa está cada creep (2026-10-02, pedido del dueño: "los grupos en realidad son mapas")
   Antes los creeps se juntaban en "grupos" con nombre libre (sc.grupo) y cada grupo se vinculaba a mano a un mapa
   (gm/gruposMapas): dos cosas para mantener que se desincronizaban. Ahora un creep está en UN mapa (`sc.mapa` = id del mapa, o ''
   = Reserva, todavía en ningún mapa), como una piedrita: las pestañas de GM Tools son los mapas de la partida, y moverlo de una a
   otra es mudarlo de mapa, con su token (si tenía uno, aparece oculto en el mapa nuevo y se va de los demás).
   - `RESERVA` (''), `PRINCIPAL` ('_principal', el primer mapa: sus tokens viven en campanas/<id>/tokens).
   - `ordenar(mapas)`: Map id → {nombre, creadoMs} → [{id, nombre}] en el orden del panel de Mapas (el primero, después por fecha).
   - `mapaDe(sc, ids)`: el mapa del creep si existe todavía (ids: Set de mapas de la partida); si no, Reserva.
   - `tokensDeCreep(creepId)`: sus tokens en todos los mapas → [{ref, mapaId, data}].
   - `mudarTokens({id, nombre, color}, destino, {centro?})`: borra sus tokens de los otros mapas y, si tenía alguno y en el destino no
     hay, crea uno oculto en el destino (en `centro`, o el centro que guardó la vista del mapa). A Reserva: solo los borra.
     → {borrados, creado}.
   - `crearMapa(nombre)` → id.
   - `confirmarBorrado(nombre)` → Promise<bool>: el cartel «¿Borrar el mapa…?» y escribir el nombre tal cual (2026-10-13).
   - `borrarMapa(id)`: borra el mapa con todo lo que tiene (tokens, estado, dibujos, formas, pings) y, si era el publicado, publica el
     primero. Lo de adentro primero y el mapa al final, aparte: si las reglas no dejan borrarlo, tira un error con `paso: 'mapa'`. Sus
     creeps quedan en la Reserva solos (`mapaDe`). El primer mapa no se borra. Lo usan el mapa (🗺 Mapas) y GM Tools (la pestaña).
   - `migrar(creeps, {vacios})`: los grupos viejos → mapas. Un creep que ya tiene token en un mapa se queda en ese mapa; si no, un
     grupo vinculado va a su mapa y uno sin vincular, a un mapa con su nombre (el que ya exista con ese nombre, o uno nuevo y vacío:
     decisión del dueño, 2026-10-02). Pone `sc.mapa`, saca `sc.grupo` y
     borra gm/gruposMapas. `vacios`: los grupos sin creeps que el GM había creado (también pasan a ser mapas). → {cambiados, creados}.
   - 🔗 El token manda (2026-11-05, dueño: «los tokens y la ficha de los creeps de GM Tools deben estar vinculados… si se mueve una cosa de
     una a otra, debe suceder de manera pareja; la mayor parte del juego va a suceder a través del mapa»):
     `tokensPorCreep()` → Map creepId → Set de mapas donde tiene token (todos los mapas de la partida);
     `correcciones(creeps, tokensPor, ids)` (pura) → {cambios: [{id, de, a}], dobles: [{id, mapas}]}: un creep con token en UN mapa queda en
     ese mapa; con tokens en dos o más, se avisa (no se elige); sin token, se respeta su mapa (un creep preparado, todavía sin token);
     `trasCambioDeToken(actual, conToken)` (pura) → el mapa nuevo o null: al aparecer un token, el creep queda en el único mapa donde tiene token
     (con dos o más, null: se le pregunta al GM; sin token, null: sacar el token también se le pregunta al GM, js/101);
     `quedarEn(creepId, mapaId)`: le saca sus tokens de los otros mapas (lo que elige el GM cuando aparece en dos) → cuántos sacó;
     `textoDosMapas(nombre, nombresMapas)` (pura): la pregunta, con las palabras del dueño. Lo usan el mapa del GM (js/101) y GM Tools.
   Necesita sesion.js y tokens-auto.js.
   ========================================================= */
const CreepsMapas = (() => {
  const RESERVA = '', PRINCIPAL = '_principal';
  const rutaTokens = id => id === PRINCIPAL ? 'tokens' : `mapas/${id}/tokens`;

  function ordenar(mapas){
    const ids = [...mapas.keys()].filter(id => id !== PRINCIPAL).sort((a, b) => (mapas.get(a).creadoMs || 0) - (mapas.get(b).creadoMs || 0));
    return [PRINCIPAL, ...ids].map(id => ({id, nombre: (mapas.get(id) && mapas.get(id).nombre) || (id === PRINCIPAL ? 'Mapa 1' : 'Mapa')}));
  }
  const mapaDe = (sc, ids) => sc && sc.mapa && (!ids || ids.has(sc.mapa)) ? sc.mapa : RESERVA;

  async function idsDeMapas(){
    const s = await fbDb.collection(fbRutaCampana('mapas')).get();
    return [PRINCIPAL, ...s.docs.map(d => d.id).filter(id => id !== PRINCIPAL)];
  }
  async function tokensDeCreep(creepId){
    const ids = await idsDeMapas();
    const snaps = await Promise.all(ids.map(id => fbDb.collection(fbRutaCampana(rutaTokens(id))).where('fichaId', '==', creepId).get()));
    return snaps.flatMap((sn, i) => sn.docs.filter(d => d.data().tipo === 'creep').map(d => ({ref: d.ref, mapaId: ids[i], data: d.data()})));
  }
  async function mudarTokens(c, destino, o){
    const tokens = await tokensDeCreep(c.id);
    const fuera = tokens.filter(t => t.mapaId !== destino);
    const yaEsta = tokens.some(t => t.mapaId === destino);
    if(fuera.length){
      const lote = fbDb.batch();
      fuera.forEach(t => lote.delete(t.ref));
      await lote.commit();
    }
    let creado = false;
    if(destino !== RESERVA && fuera.length && !yaEsta){
      const r = await TokensAuto.crear([{nombre: c.nombre, color: c.color, tipo: 'creep', fichaId: c.id, oculto: true}],
        {mapaId: destino, ...(o && o.centro ? {centro: o.centro} : {})});
      creado = r.creados > 0;
    }
    return {borrados: fuera.length, creado};
  }
  async function crearMapa(nombre){
    const ref = await fbDb.collection(fbRutaCampana('mapas')).add({nombre: String(nombre || 'Mapa').slice(0, 40), creado: firebase.firestore.FieldValue.serverTimestamp()});
    return ref.id;
  }

  async function confirmarBorrado(nombre){
    if(!(await Confirmar.preguntar(`¿Borrar el mapa "${nombre}" con todo lo que tiene (tokens y dibujos)? No se puede deshacer.`, {titulo: 'Borrar', si: 'Borrar', peligro: true}))) return false;
    const escrito = await Confirmar.texto(`Para confirmar, escribí el nombre tal cual: ${nombre}`, {titulo: 'Borrar el mapa', icono: '🗑', si: 'Borrar', max: 80});
    if(escrito === null) return false;
    if(escrito.trim().toLowerCase() !== String(nombre).trim().toLowerCase()){ if(typeof toast === 'function') toast('El nombre no coincide — no se borró nada'); return false; }
    return true;
  }
  async function borrarMapa(id){
    if(!id || id === PRINCIPAL) throw new Error('El primer mapa no se puede borrar');
    const base = fbDb.doc(fbRutaCampana(`mapas/${id}`));
    const docs = await Promise.all(['tokens', 'estado', 'trazos', 'elementos', 'pings'].map(c => base.collection(c).get()));
    const refs = docs.flatMap(s => s.docs.map(d => d.ref));
    for(let i = 0; i < refs.length; i += 450){
      const lote = fbDb.batch();
      refs.slice(i, i + 450).forEach(r => lote.delete(r));
      await lote.commit();
    }
    try{ await base.delete(); }
    catch(err){ err.paso = 'mapa'; throw err; }
    // Si era el publicado, los jugadores pasan a ver el primero.
    try{
      const act = await fbDb.doc(fbRutaCampana('mapa/activo')).get();
      if(act.exists && act.data().mapaId === id) await fbDb.doc(fbRutaCampana('mapa/activo')).set({mapaId: PRINCIPAL, actualizado: firebase.firestore.FieldValue.serverTimestamp()});
    }catch(err){ console.error('No se pudo publicar el primer mapa:', err); }
  }

  async function migrar(creeps, o){
    const vacios = (o && o.vacios) || [];
    const conGrupo = creeps.filter(sc => sc && sc.grupo && !sc.mapa);
    const refEnlaces = fbDb.doc(fbRutaCampana('gm/gruposMapas'));
    const enl = await refEnlaces.get();
    if(!conGrupo.length && !vacios.length){
      if(enl.exists) await refEnlaces.delete();
      creeps.forEach(sc => { if(sc && 'grupo' in sc) delete sc.grupo; });
      return {cambiados: 0, creados: 0};
    }
    const enlaces = enl.exists && Array.isArray(enl.data().enlaces) ? enl.data().enlaces : [];
    const mapasSnap = await fbDb.collection(fbRutaCampana('mapas')).get();
    const existentes = new Set([PRINCIPAL, ...mapasSnap.docs.map(d => d.id)]);
    const porNombre = new Map();
    mapasSnap.docs.forEach(d => { const n = String(d.data().nombre || '').trim().toLowerCase(); if(n && !porNombre.has(n)) porNombre.set(n, d.id); });
    if(!porNombre.has('mapa 1')) porNombre.set('mapa 1', PRINCIPAL);
    // Un creep que ya tiene su token puesto se queda en ese mapa (lo que está en el tablero manda: no se lo saca de una partida en curso).
    const tokenEn = new Map();   // creepId → mapa donde tiene token
    const ids = [PRINCIPAL, ...mapasSnap.docs.map(d => d.id).filter(id => id !== PRINCIPAL)];
    const snaps = await Promise.all(ids.map(id => fbDb.collection(fbRutaCampana(rutaTokens(id))).get()));
    snaps.forEach((sn, i) => sn.docs.forEach(d => { const t = d.data(); if(t.tipo === 'creep' && t.fichaId && !tokenEn.has(t.fichaId)) tokenEn.set(t.fichaId, ids[i]); }));
    const destino = new Map();   // grupo → id del mapa
    let creados = 0;
    const grupos = [...new Set([...conGrupo.filter(sc => !tokenEn.has(sc.id)).map(sc => sc.grupo), ...vacios])];
    for(const g of grupos){
      const vinculado = (enlaces.find(e => e && e.grupo === g) || {}).mapaId;
      if(vinculado && existentes.has(vinculado)){ destino.set(g, vinculado); continue; }
      const mismo = porNombre.get(String(g).trim().toLowerCase());
      if(mismo){ destino.set(g, mismo); continue; }
      const id = await crearMapa(g);
      porNombre.set(String(g).trim().toLowerCase(), id);
      destino.set(g, id);
      creados++;
    }
    conGrupo.forEach(sc => { sc.mapa = tokenEn.get(sc.id) || destino.get(sc.grupo) || RESERVA; });
    // El campo viejo, también de la parte pública (la que leen el mapa y los jugadores).
    const lote = fbDb.batch();
    conGrupo.forEach(sc => lote.update(fbDb.doc(fbRutaCampana(`creeps/${sc.id}`)), {grupo: firebase.firestore.FieldValue.delete()}));
    await lote.commit().catch(err => console.error('No se pudo limpiar el grupo viejo de los creeps:', err));
    creeps.forEach(sc => { if(sc && 'grupo' in sc) delete sc.grupo; });
    if(enl.exists) await refEnlaces.delete();
    return {cambiados: conGrupo.length, creados};
  }

  async function tokensPorCreep(){
    const ids = await idsDeMapas();
    const snaps = await Promise.all(ids.map(id => fbDb.collection(fbRutaCampana(rutaTokens(id))).get()));
    const por = new Map();
    snaps.forEach((sn, i) => sn.docs.forEach(d => { const t = d.data(); if(t && t.tipo === 'creep' && t.fichaId){ if(!por.has(t.fichaId)) por.set(t.fichaId, new Set()); por.get(t.fichaId).add(ids[i]); } }));
    return {por, ids: new Set(ids)};
  }
  function correcciones(creeps, tokensPor, ids){
    const cambios = [], dobles = [];
    (creeps || []).forEach(sc => {
      if(!sc || !sc.id) return;
      const con = [...((tokensPor && tokensPor.get(sc.id)) || [])].filter(m => !ids || ids.has(m));
      if(con.length > 1){ dobles.push({id: sc.id, mapas: con}); return; }
      if(con.length === 1){ const de = mapaDe(sc, ids); if(de !== con[0]) cambios.push({id: sc.id, de, a: con[0]}); }
    });
    return {cambios, dobles};
  }
  function trasCambioDeToken(actual, conToken){
    const con = [...(conToken || [])];
    return con.length === 1 && con[0] !== (actual || RESERVA) ? con[0] : null;   // dos o más: se pregunta; ninguno: no se toca
  }
  async function quedarEn(creepId, mapaId){
    const fuera = (await tokensDeCreep(creepId)).filter(t => t.mapaId !== mapaId);
    if(fuera.length){ const lote = fbDb.batch(); fuera.forEach(t => lote.delete(t.ref)); await lote.commit(); }
    return fuera.length;
  }
  // «El Goblin aparece en dos mapas: «Mina» y «Bosque». Un creep puede estar en un solo lugar. ¿Dónde queda?» (dueño, 2026-11-05)
  function textoDosMapas(nombre, nombres){
    const q = (nombres || []).map(n => `«${n}»`);
    const lista = q.length > 1 ? q.slice(0, -1).join(', ') + ' y ' + q[q.length - 1] : (q[0] || '');
    const cuantos = q.length === 2 ? 'dos' : String(q.length);
    return `El ${nombre} aparece en ${cuantos} mapas: ${lista}. Un creep puede estar en un solo lugar. ¿Dónde queda?`;
  }

  /* ↺ Reutilizar un creep que ya peleó (2026-12-22, dueño: «mover un creep de un mapa a otro, que tenga la marca de haber caído, le comunique al usuario
     que si pretende reutilizarlo, debe apretar el botón de reset para que lo cuente como un creep nuevo»). `usado(sc)`: cayó (vida en 0) o ya se cobró
     (`recompensado`); un estandarte no. `preguntarReset(nombres)` → true = resetearlos. Después de mudarlos a un mapa (a la Reserva no se pregunta):
     GM Tools (js/09) y el mapa (js/101, `creepsOfrecerReset`). No bloquea: cerrar el cartel los deja como están. */
  const usado = sc => !!sc && !sc.estandarte && (Number(sc.hp) <= 0 || !!sc.recompensado);
  async function preguntarReset(nombres){
    const l = (nombres || []).filter(Boolean);
    if(!l.length) return false;
    const uno = l.length === 1;
    const op = await Confirmar.elegir(`${l.join(', ')} ${uno ? 'ya cayó o se cobró' : 'ya cayeron o se cobraron'} en otro combate. Si ${uno ? 'lo querés reutilizar, resetealo: cuenta como un creep nuevo y vuelve a dar su experiencia y su botín' : 'los querés reutilizar, resetealos: cuentan como creeps nuevos y vuelven a dar su experiencia y su botín'}.`,
      {titulo: uno ? 'Este creep ya peleó' : 'Estos creeps ya pelearon', icono: '↺', no: 'Cerrar', opciones: [
        {valor: 'reset', texto: uno ? '↺ Resetearlo' : '↺ Resetearlos', detalle: 'Vida, SP y No2 llenos, sin estados, cooldowns como al empezar. Su equipo y sus habilidades no cambian'},
        {valor: 'dejar', texto: uno ? 'Dejarlo como está' : 'Dejarlos como están', detalle: 'Se muda igual, con su vida y sus estados de ahora'}]});
    return op === 'reset';
  }

  /* Al empezar un combate (2026-12-22, dueño: «si al poner iniciar combate hay algún token en el mapa que ya figure como cobrado, te puede tirar la
     advertencia ahí»): los ya cobrados del mapa, en dos grupos: los que están en pie vienen marcados; los caídos (cuerpos de otra pelea), no. */
  function gruposCobrados(lista){
    const l = (lista || []).filter(sc => sc && sc.recompensado && !sc.estandarte);
    const it = (sc, marcado) => ({valor: sc.id, texto: sc.nombre || 'Creep', detalle: marcado ? `Vida ${Number(sc.hp) || 0} de ${Number(sc.hpMax) || 0}` : 'Caído', marcado});
    return [{titulo: 'En pie', items: l.filter(sc => Number(sc.hp) > 0).map(sc => it(sc, true))}, {titulo: 'Caídos', items: l.filter(sc => !(Number(sc.hp) > 0)).map(sc => it(sc, false))}].filter(g => g.items.length);
  }
  return {usado, preguntarReset, gruposCobrados, RESERVA, PRINCIPAL, ordenar, mapaDe, idsDeMapas, tokensDeCreep, mudarTokens, crearMapa, confirmarBorrado, borrarMapa, migrar,
    tokensPorCreep, correcciones, trasCambioDeToken, quedarEn, textoDosMapas};
})();
