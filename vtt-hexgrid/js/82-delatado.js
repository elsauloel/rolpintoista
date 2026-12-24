// js/82-delatado.js — 🔦 el creep que ataca se delata.
/* (dueño, 2026-10-28: «si un creep tira un proyectil, hechizo o cualquier efecto que seleccione a un objetivo enemigo o lo afecte con un efecto de
   área/superficie, la ubicación del ejecutor de esa acción debe quedar revelada hasta el final de la ronda: ese hexágono del mapa debe revelar la neblina
   como si estuviera iluminado. Si el creep se mueve de ese hex después de actuar, hacia algún lugar con neblina, deja de estar revelado»).
   La pantalla del GM anota la casilla del creep en `delatados` (un documento del estado del mapa: mapa/delatados o mapas/<id>/estado/delatados, que el GM
   ya puede escribir: sin reglas nuevas) = {tokens: {<tokenId>: {col, fila, mant}}}. Vale mientras el creep siga en esa casilla y no haya pasado la ronda
   (`mant` = el número de Mantenimiento: «⟳ Pasar de ronda» lo corta). Esa casilla cuenta como vista para los jugadores (nieblaActualizar, js/03) y el creep
   se ve (tokenVisiblePorNiebla). Lo dispara: un duelo que crea un creep contra un personaje o una invocación (ataques, habilidades dirigidas, cada objetivo
   de un área u onda) y una zona que crea un creep. Las trampas no: esas son a escondidas. */
let delatados = {}, delatadosMapa = null, delatadosCorte = null;
function delatadosEscuchar(){
  if(typeof fbDb === 'undefined' || !FB_CAMPANA || !mapaMostrado || mapaMostrado === delatadosMapa) return;
  if(delatadosCorte) delatadosCorte();
  delatadosMapa = mapaMostrado; delatados = {};
  let primera = true;
  delatadosCorte = fbDb.doc(fbRutaCampana(rutaMapaEstado('delatados'))).onSnapshot(doc => {
    const antes = delatados;
    delatados = (doc.exists && doc.data().tokens) || {};
    // ✨ El que se acaba de delatar aparece con los círculos que laten (dueño, 2026-10-28: «no solo tiene que aparecer visible, sino con ese brillito latente,
    // círculos concéntricos que entran y salen, para que destaque su aparición»): el anillo y las ondas del aviso de turno (js/05, iniResaltado), 4,5 s.
    const nuevos = primera ? [] : Object.keys(delatados).filter(id => { const a = antes[id], x = delatados[id]; return (!a || a.col !== x.col || a.fila !== x.fila || num(a.mant) !== num(x.mant)) && delatadoEn(id, tokens.get(id)); });
    primera = false;
    if(nuevos.length){ iniResaltado = {id: nuevos[0], ids: nuevos, hasta: Date.now() + 4500, turno: true}; }   // (con las ondas que se expanden, como el aviso de turno)
    nieblaFirma = '';   // que la niebla se recalcule
    pedirDibujo();
  }, err => console.error('No se pudo escuchar a los delatados:', err));
}
setInterval(() => { try{ delatadosEscuchar(); }catch(err){} }, 1000);
function delatadoEn(id, t){
  const x = id && delatados[id];
  return !!x && !!t && !t.oculto && t.col === x.col && t.fila === x.fila && num(x.mant) === num(mantenimientoNumero);
}
const delatadoToken = t => delatadoEn(idDeToken(t), t);
/* 👁 Al revés (2026-12-18, dueño: «si un jugador ataca o hace una acción hostil directa desde atrás de la niebla de los rivales, el hexágono desde
   donde hace esa acción quede visible por una ronda entera»): la casilla desde donde se delató un personaje o una invocación la ve el bando de los
   creeps hasta que pase la ronda, aunque él ya se haya ido de ahí (la casilla, no el token). La usan `creepsVen` (js/03), la 👹 Visión de los creeps del
   GM (`visionCreepsCalcular`) y el 👹 de los jugadores (js/177). */
function delatadasPjCeldas(){
  const s = new Set();
  Object.keys(delatados).forEach(id => { const x = delatados[id], t = tokens.get(id);
    if(x && t && t.tipo !== 'creep' && num(x.mant) === num(mantenimientoNumero)) s.add(nbPack(x.col, x.fila)); });
  return s;
}
// Las casillas que alumbra un delatado (para la niebla) y su firma.
function delatadosCeldas(){
  const L = [];
  Object.keys(delatados).forEach(id => { const t = tokens.get(id); if(delatadoEn(id, t)) L.push(nbPack(t.col, t.fila)); });
  return L;
}
async function delatar(tokenId){
  if(!soyGM || !tokenId) return;
  const t = tokens.get(tokenId);
  if(!t || t.oculto){ anuncioSoltar(tokenId); return; }
  const ya = delatados[tokenId];
  if(ya && ya.col === t.col && ya.fila === t.fila && num(ya.mant) === num(mantenimientoNumero)){ anuncioSoltar(tokenId); return; }
  const cambios = {[`tokens.${tokenId}`]: {col: t.col, fila: t.fila, mant: num(mantenimientoNumero)}, actualizado: firebase.firestore.FieldValue.serverTimestamp()};
  Object.keys(delatados).forEach(id => { if(id !== tokenId && (!tokens.has(id) || num(delatados[id].mant) !== num(mantenimientoNumero))) cambios[`tokens.${id}`] = firebase.firestore.FieldValue.delete(); });   // de paso, lo viejo
  const ref = fbDb.doc(fbRutaCampana(rutaMapaEstado('delatados')));
  try{ await ref.update(cambios); }
  catch(err){
    try{ await ref.set({tokens: {[tokenId]: {col: t.col, fila: t.fila, mant: num(mantenimientoNumero)}}, actualizado: firebase.firestore.FieldValue.serverTimestamp()}); }
    catch(err2){ console.error('No se pudo delatar al creep:', err2); }
  }
  anuncioSoltar(tokenId);   // 📣 recién ahora, lo que dijo mientras no se lo veía (P264)
}
const tokenIdDeRef = ref => { for(const [id, x] of tokens) if(x && x.fichaId === ref) return id; return ''; };

/* 📣 El anuncio sale después de delatarlo (P264, dueño, 2026-11-29: «hacé lo que sugerís»). Antes, la línea de la Mesa de un creep escondido que
   ataca o deja una zona («Goblin ⚡ Muro de fuego…») salía ANTES de que quedara delatado (mientras el GM elegía dónde ponerla), y cada pantalla la
   decidía cuando le llegaba: a una le decía el nombre y a otra «Alguien», según cuánto tardó en verlo. Ahora, si los jugadores no lo ven y lo que
   hace lo va a delatar (CreepAcciones.anuncioTrasDelatar, lo pide js/12), la pantalla del GM guarda sus líneas (las que escribe o que lo nombran:
   NoVisto.esDe) y las manda recién después de escribir la marca de delatado: les llegan a todos con el creep ya a la vista. Si no se delata (canceló,
   apuntó a un aliado), salen igual —con «Alguien» o la acción incierta, igual en todas— al cancelar, al terminar el duelo o la zona, o al minuto. */
const ANUNCIO_ESPERA_MS = 60000;
const anunciosRetenidos = new Map();   // tokenId → {nombre, cola: [() => Promise], timer}
function anuncioRetener(creepId, nombre){
  if(!soyGM) return false;
  const id = tokenIdDeRef(creepId), t = id ? tokens.get(id) : null;
  if(!t || t.tipo !== 'creep' || t.oculto || typeof visibleParaJugadores !== 'function' || (visibleParaJugadores(t) && !nubeLoTapaDeJugadores(t))) return false;
  const ya = anunciosRetenidos.get(id);
  if(ya) clearTimeout(ya.timer);
  anunciosRetenidos.set(id, {nombre: String(nombre || nombreDe(t) || '').trim(), cola: ya ? ya.cola : [], timer: setTimeout(() => anuncioSoltar(id), ANUNCIO_ESPERA_MS)});
  return true;
}
// ☁ ¿Una nube que tapa lo esconde de los jugadores? (en la pantalla del GM, tapadoPorNiebla no tapa a los creeps —el GM los ve—, así que
// visibleParaJugadores no lo cuenta): en una casilla de nube, sin Marcado, sin delatar y sin ningún personaje o invocación pegado.
function nubeLoTapaDeJugadores(t){
  if(!t || typeof nieblaSet !== 'function' || !nieblaSet().has(nbPack(t.col, t.fila))) return false;
  if((typeof marcado === 'function' && marcado(t)) || (typeof delatadoToken === 'function' && delatadoToken(t))) return false;
  for(const x of tokens.values()) if(x !== t && x.tipo === 'pj' && !x.oculto && distanciaHex(x, t) <= 1) return false;
  return true;
}
// ¿Esta línea es de un creep con anuncios guardados? → su tokenId o ''.
function anuncioRetenidoDe(quien, texto){
  for(const [id, r] of anunciosRetenidos) if(NoVisto.esDe(r.nombre, quien, texto)) return id;
  return '';
}
async function anuncioSoltar(tokenId){
  const r = anunciosRetenidos.get(tokenId);
  if(!r) return;
  anunciosRetenidos.delete(tokenId);
  clearTimeout(r.timer);
  for(const f of r.cola){ try{ await f(); }catch(err){ console.error('No se pudo mandar el anuncio guardado:', err); } }   // de a una, en orden
}
const anunciosSoltarTodos = () => [...anunciosRetenidos.keys()].forEach(id => anuncioSoltar(id));
// Las tres formas de escribir en la Mesa que usa el mapa para una habilidad de creep: mesaLinea y mesaPublicar (comun/mesa.js) y acMesaHabilidad (js/12).
if(typeof mesaLinea === 'function'){
  const mesaLineaYa = mesaLinea;
  mesaLinea = function(texto, desde, quien){
    const id = anunciosRetenidos.size ? anuncioRetenidoDe(quien, texto) : '';
    if(id){ anunciosRetenidos.get(id).cola.push(() => mesaLineaYa(texto, desde, quien)); return Promise.resolve(); }
    return mesaLineaYa(texto, desde, quien);
  };
}
if(typeof mesaPublicar === 'function'){
  const mesaPublicarYa = mesaPublicar;
  mesaPublicar = function(origen, r){
    const id = anunciosRetenidos.size && r && !window.DUELO_RETENER ? anuncioRetenidoDe(r.quien, origen) : '';
    if(id){ const pend = typeof mesaTextoPendiente !== 'undefined' ? mesaTextoPendiente : ''; if(pend) mesaTextoPendiente = '';
      anunciosRetenidos.get(id).cola.push(() => { if(pend) mesaTextoPendiente = pend; return mesaPublicarYa(origen, r); }); return Promise.resolve(); }
    return mesaPublicarYa(origen, r);
  };
}
if(typeof acMesaHabilidad === 'function'){
  const acMesaHabilidadYa = acMesaHabilidad;
  acMesaHabilidad = function(sc, h, extra){
    const id = anunciosRetenidos.size ? anuncioRetenidoDe(sc && sc.nombre, '') : '';
    if(id){ anunciosRetenidos.get(id).cola.push(async () => acMesaHabilidadYa(sc, h, extra)); return; }
    return acMesaHabilidadYa(sc, h, extra);
  };
}
// Si cancela (Esc al elegir dónde o a quién, ↩ lo cobrado), lo guardado sale igual.
if(typeof elegirDestinoCancelar === 'function'){
  const cancelarYa = elegirDestinoCancelar;
  elegirDestinoCancelar = function(){ const r = cancelarYa.apply(this, arguments); anunciosSoltarTodos(); return r; };
}
if(typeof acDevolver === 'function'){
  const devolverYa = acDevolver;
  acDevolver = function(){ const r = devolverYa.apply(this, arguments); anunciosSoltarTodos(); return r; };
}
// Los duelos que crea un creep contra un personaje o una invocación. (📣 P264: la marca de delatado se escribe ANTES de crear el duelo, así todo lo
// que diga el duelo ya lo encuentra a la vista.)
if(typeof Duelo !== 'undefined' && Duelo.crear){
  const crearSinDelatar = Duelo.crear;
  Duelo.crear = async function(cfg, tokDef, miTokenId, ...resto){
    const yo = cfg && cfg.yo, tid = yo ? (miTokenId || tokenIdDeRef(yo.ref)) : '';
    try{ if(soyGM && yo && tokDef && (yo.tipo === 'creep') !== (tokDef.tipo === 'creep')) await delatar(tid); }
    catch(err){ console.error('No se pudo delatar al creep:', err); }
    const r = await crearSinDelatar.call(this, cfg, tokDef, miTokenId, ...resto);
    if(tid) anuncioSoltar(tid);   // (contra un aliado no se delata: lo guardado sale igual)
    return r;
  };
}
// Las zonas que crea un creep (una nube, un charco de fuego…).
if(typeof crearElementoZona === 'function'){
  const zonaSinDelatar = crearElementoZona;
  crearElementoZona = async function(centro, cfg){
    const r = await zonaSinDelatar(centro, cfg);
    const tid = cfg && cfg.casteadorRef ? tokenIdDeRef(cfg.casteadorRef) : '';
    try{ if(soyGM && tid && r) await delatar(tid); }
    catch(err){ console.error('No se pudo delatar al creep:', err); }
    if(tid) anuncioSoltar(tid);
    return r;
  };
}

/* Lo de los jugadores (dueño, el mismo día: «me resulta particularmente relevante para personajes con rango, casters y armas de rango, pero debe aplicar a
   todos»): un personaje que ataca a un creep o deja una zona también se delata (al GM le importa si estaba en sigilo o invisible). Como la marca la escribe
   solo el GM, su pantalla mira los duelos y las zonas nuevas que crean los jugadores. Lo de antes de abrir el mapa no cuenta. */
let delatarDuelosCorte = null;
const delatarZonasVistas = new Set();
let delatarZonasListo = false;
setInterval(() => {
  try{
    if(!soyGM || typeof fbDb === 'undefined' || !FB_CAMPANA) return;
    if(!delatarDuelosCorte){
      let primera = true;
      delatarDuelosCorte = fbDb.collection(fbRutaCampana('duelos')).orderBy('creado', 'desc').limit(8).onSnapshot(snap => {
        if(primera){ primera = false; return; }
        snap.docChanges().forEach(ch => {
          if(ch.type !== 'added') return;
          const d = ch.doc.data(), a = d.atacante || {}, de = d.defensor || {};
          if(a.tipo !== 'creep' && de.tipo === 'creep') delatar(a.tokenId || tokenIdDeRef(a.ref));
        });
      }, err => console.error('No se pudo mirar los duelos (delatar):', err));
    }
    // Las zonas que deja un jugador (un hechizo que queda en el piso).
    elementos.forEach((el, id) => {
      if(delatarZonasVistas.has(id)) return;
      delatarZonasVistas.add(id);
      if(delatarZonasListo && el && el.zona && !el.trampa && el.zonaCasteadorTipo === 'pj' && el.zonaCasteadorRef) delatar(tokenIdDeRef(el.zonaCasteadorRef));
    });
    delatarZonasListo = true;
  }catch(err){}
}, 1000);
