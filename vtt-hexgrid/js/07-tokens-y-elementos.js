// js/07-tokens-y-elementos.js — tramo 7 de 14 del script de mapa.html (paso 5, nivel A: mismo código, en el mismo orden): tokens y elementos en Firestore, formas con turnos, colisión, copiar/pegar, editar un elemento.
/* ---------- Tokens en Firestore ---------- */

function coleccionTokensDe(mapaId){
  return mapaId === MAPA_PRINCIPAL
    ? fbDb.collection(fbRutaCampana('tokens'))
    : fbDb.collection(fbRutaCampana(`mapas/${mapaId}/tokens`));
}
function coleccionTokens(){
  return coleccionTokensDe(mapaMostrado);
}

/* =========================================================
   📋 TABLERO DE COMBATE (2026-09-22)
   Para cualquiera (GM o jugador). Muestra solo lo que tiene token en el mapa
   PUBLICADO (mapaActivo) — sea o no el que se está mirando ahora mismo — y,
   a los jugadores, sin lo oculto ni lo que está en sigilo (el GM ve todo).
   Los datos de cada ficha/creep (HP, estados…) ya están en vivo en
   fichasPub/creepsPub; lo único que hace falta acá es saber quién tiene
   token en ESE mapa, con un listener aparte que sigue a mapaActivo (no a
   mapaMostrado, que puede ser otro mientras el GM arma otro escenario).
   ========================================================= */
let tableroAbierto = false;
let tableroTokensActivo = new Map();   // tokenId -> {tipo, fichaId, oculto} del mapa publicado
let tableroTokensCorte = null;
let tableroTokensDe = null;            // qué mapaId está escuchando ahora mismo

function tableroTokensEscuchar(){
  if(tableroTokensDe === mapaActivo && tableroTokensCorte) return;   // ya es el que corresponde
  if(tableroTokensCorte) tableroTokensCorte();
  tableroTokensActivo = new Map();
  tableroTokensDe = mapaActivo;
  tableroTokensCorte = coleccionTokensDe(mapaActivo).onSnapshot(snap => {
    snap.docChanges().forEach(ch => {
      if(ch.type === 'removed'){ tableroTokensActivo.delete(ch.doc.id); return; }
      const d = ch.doc.data();
      tableroTokensActivo.set(ch.doc.id, {
        tipo: d.tipo === 'creep' ? 'creep' : 'pj',
        fichaId: typeof d.fichaId === 'string' ? d.fichaId : '',
        oculto: d.oculto === true,
      });
    });
    renderTablero();
  }, err => {
    console.error('Error escuchando los tokens del tablero:', err);
    $('#tablero-body').innerHTML = '<div class="tablero-vacio">No se pudo leer el tablero.</div>';
  });
}
function tableroTokensDejarDeEscuchar(){
  if(tableroTokensCorte){ tableroTokensCorte(); tableroTokensCorte = null; }
  tableroTokensActivo = new Map();
  tableroTokensDe = null;
}
// Un token (mínimo: tipo/fichaId) alcanza para reusar enSigilo()/vinculo(), que solo miran eso.
function tableroFichaIds(){
  const set = new Set();
  tableroTokensActivo.forEach(t => {
    if(t.tipo !== 'pj' || !t.fichaId || t.fichaId.includes(SEP_INVOCACION)) return;   // el tablero es de personajes, no de invocaciones
    if(!soyGM && (t.oculto || enSigilo(t))) return;
    set.add(t.fichaId);
  });
  return set;
}
function tableroCreepIds(){
  const set = new Set();
  tableroTokensActivo.forEach(t => {
    if(t.tipo !== 'creep' || !t.fichaId) return;
    if(!soyGM && (t.oculto || enSigilo(t))) return;
    set.add(t.fichaId);
  });
  return set;
}
function tableroCardHtml(nombre, imagen, nivel, r, tipo, id){
  // De los creeps (resumen público) solo llega el porcentaje de vida: la barra va sin números.
  const conNumeros = r.hpPct === undefined || r.hpPct === null;
  const hp = num(r.hp), hpMax = num(r.hpMax);
  const pct = conNumeros ? (hpMax > 0 ? Math.max(0, Math.min(100, hp / hpMax * 100)) : 0) : Math.max(0, Math.min(100, num(r.hpPct)));
  const caido = conNumeros ? (hp <= 0 || r.muerto) : !!r.muerto;
  const {sp, spMax} = spDeResumen(r);
  const spPct = spMax > 0 ? Math.max(0, Math.min(100, sp / spMax * 100)) : 0;
  const estados = (r.estados || []).filter(e => e && e.nombre);
  return `<div class="tablero-card${caido ? ' caido' : ''}" data-tablero-ficha="${esc(id || '')}" title="Ir a su token" style="cursor:pointer">
    <div class="tablero-card-top">
      ${imagen ? `<img class="tablero-foto" src="${esc(imagen)}" alt="">` : ''}
      <div class="tablero-nombre">${esc(nombre)}${nivel ? ` <span class="tablero-nivel">Lv ${fmt(num(nivel))}</span>` : ''}</div>
    </div>
    <div class="tablero-hp-fila">
      <div class="tablero-hp-barra"><div class="tablero-hp-fill" style="width:${pct}%"></div></div>
      ${conNumeros ? `<span class="tablero-hp-txt" title="${Combatiente.vidaExtraDe(r.estados) > 0 ? `Vida ${fmt(Math.max(0, hp))} + Vida extra ${fmt(Combatiente.vidaExtraDe(r.estados))}` : ''}">${fmt(Math.max(0, hp) + Combatiente.vidaExtraDe(r.estados))}${hpMax ? `/${fmt(hpMax)}` : ''}</span>` : ''}
    </div>
    ${tipo === 'pj' && spMax > 0 ? `<div class="tablero-hp-fila">
      <div class="tablero-hp-barra"><div class="tablero-hp-fill sp" style="width:${spPct}%"></div></div>
      <span class="tablero-hp-txt">${fmt(sp)}/${fmt(spMax)} SP</span>
    </div>` : ''}
    ${caido ? `<div class="tablero-caido">${tipo === 'pj' ? 'Caído' : 'Derrotado'}</div>` : ''}
    ${estados.length ? `<div class="tablero-estados">${estados.map(e => {
      const det = String(e.detalle || '').trim();
      return `<span class="tablero-estado${det ? ' con-tip' : ''}"><b>${esc(e.nombre)}</b>${Combatiente.hastaTxt(e) ? ` ${esc(Combatiente.hastaTxt(e))}` : e.permanente ? '' : (num(e.turnos) ? ` ${fmt(num(e.turnos))}t` : '')}${det ? `<span class="tablero-estado-tip">${esc(det)}</span>` : ''}</span>`;
    }).join('')}</div>` : ''}
  </div>`;
}
function renderTablero(){
  if(!tableroAbierto) return;
  const idsFichas = tableroFichaIds(), idsCreeps = tableroCreepIds();
  const fichas = [...fichasPub.entries()].filter(([id]) => idsFichas.has(id))
    .map(([id, f]) => ({id, nombre: f.nombre, imagen: f.miniatura, r: f.resumen || {}}))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const creeps = [...creepsPub.entries()].filter(([id]) => idsCreeps.has(id))
    .map(([id, c]) => ({id, nombre: c.nombre, imagen: c.miniatura, r: c.resumen || {}}))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  let html = '';
  if(fichas.length){
    html += `<div class="tablero-grupo">Personajes · ${fmt(fichas.length)}</div>`;
    html += `<div class="tablero-grid">${fichas.map(x => tableroCardHtml(x.nombre, x.imagen, x.r.nivel, x.r, 'pj', x.id)).join('')}</div>`;
  }
  if(creeps.length){
    html += `<div class="tablero-grupo">Creeps · ${fmt(creeps.length)}</div>`;
    html += `<div class="tablero-grid">${creeps.map(x => tableroCardHtml(x.nombre, x.imagen, null, x.r, 'creep', x.id)).join('')}</div>`;
  }
  $('#tablero-body').innerHTML = html || '<div class="tablero-vacio">Todavía no hay nadie con token en el mapa publicado.</div>';
  const total = fichas.length + creeps.length;
  $('#tablero-sello').textContent = total ? `${fmt(total)} en el tablero` : '';
}
function tableroAbrir(){
  tableroAbierto = true;
  $('#tablero-capa').hidden = false;
  tableroTokensEscuchar();
  renderTablero();
}
function tableroCerrar(){
  tableroAbierto = false;
  $('#tablero-capa').hidden = true;
  tableroTokensDejarDeEscuchar();
}
$('#btn-tablero').onclick = tableroAbrir;
$('#tablero-x').onclick = tableroCerrar;
// Tocar una tarjeta lleva a su token (2026-10-09, «Herramientas de diseño → Falta testear»: «poder seleccionar un personaje desde el
// tablero y que se centre su token»): se selecciona, se centra la vista y lo marca el anillo, como un nombre del orden de turnos.
$('#tablero-body').addEventListener('click', e => {
  const card = e.target.closest('[data-tablero-ficha]');
  if(!card || !card.dataset.tableroFicha) return;
  const par = [...tokens.entries()].find(([, t]) => t.fichaId === card.dataset.tableroFicha && (soyGM || !t.oculto));
  if(!par){ toast('No tiene token en el mapa que estás viendo'); return; }
  const [id, t] = par;
  tableroCerrar();
  seleccionar(id);
  hudCerrar();
  centrarEn(hexCentro(t.col, t.fila).x, hexCentro(t.col, t.fila).y);
  iniResaltado = {id, hasta: Date.now() + 3000};
  pedirDibujo();
});
$('#tablero-capa').addEventListener('pointerdown', e => { if(e.target === $('#tablero-capa')) tableroCerrar(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && tableroAbierto) tableroCerrar(); });

function coleccionTrazos(){
  return mapaMostrado === MAPA_PRINCIPAL
    ? fbDb.collection(fbRutaCampana('trazos'))
    : fbDb.collection(fbRutaCampana(`mapas/${mapaMostrado}/trazos`));
}

function puedeManipularTrazo(t){
  return !!(t && fbUsuario && (soyGM || t.duenoUid === fbUsuario.uid));
}

function coleccionPings(){
  return mapaMostrado === MAPA_PRINCIPAL
    ? fbDb.collection(fbRutaCampana('pings'))
    : fbDb.collection(fbRutaCampana(`mapas/${mapaMostrado}/pings`));
}
function escucharPings(){
  cortarPingsListener = coleccionPings().onSnapshot(snap => {
    snap.docChanges().forEach(ch => {
      if(ch.type === 'removed'){ pings.delete(ch.doc.id); return; }
      // Cuando el servidor confirma el ping propio llega un cambio 'modified' con la hora del
      // SERVIDOR: si el reloj de esta compu está atrasado, esa hora queda en el futuro, la animación
      // daba un radio negativo, fallaba el dibujo y el ping aparecía recién con el siguiente. Por eso
      // el ping se anota una sola vez, con la hora de acá, y la edad nunca es negativa.
      if(pings.has(ch.doc.id)) return;
      const d = ch.doc.data({serverTimestamps: 'estimate'});
      const creadoMs = d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now();
      const edad = Math.max(0, Date.now() - creadoMs);
      if(edad >= PING_MS){ coleccionPings().doc(ch.doc.id).delete().catch(() => {}); return; }
      pings.set(ch.doc.id, {x: num(d.x), y: num(d.y), duenoUid: d.duenoUid, creadoMs: Date.now() - edad});
      setTimeout(() => { coleccionPings().doc(ch.doc.id).delete().catch(() => {}); }, PING_MS - edad);
    });
    pedirDibujo();
  }, err => console.error('Error escuchando los pings del mapa:', err));
}
// Clic derecho en el mapa: un anillo que se expande y se apaga solo, para
// todos — "miren acá". No usa herramienta ni selección, así que anda
// aunque haya otra cosa activa (lápiz, terreno…).
async function guardarPing(x, y){
  if(!fbUsuario) return;
  try{
    await coleccionPings().add({
      x, y, duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }catch(err){
    console.error('No se pudo mandar el ping:', err);
  }
}

function coleccionElementos(){
  return mapaMostrado === MAPA_PRINCIPAL
    ? fbDb.collection(fbRutaCampana('elementos'))
    : fbDb.collection(fbRutaCampana(`mapas/${mapaMostrado}/elementos`));
}
function puedeManipularElemento(el){
  return !!(el && fbUsuario && (soyGM || el.duenoUid === fbUsuario.uid));
}
// Un elemento invisible solo lo ven el GM y su creador (el resto, nada).
// Trampas que ESTE navegador descubrió (por percepción, sin pisarlas): desde ahí las ve aunque no sean suyas (2026-09-24).
const trampasVistas = new Set();
try{ (JSON.parse(localStorage.getItem('trampas-vistas-' + FB_CAMPANA) || '[]')).forEach(id => trampasVistas.add(id)); }catch(e){}
function descubrirTrampa(id){
  if(!id || trampasVistas.has(id)) return;
  trampasVistas.add(id);
  try{ localStorage.setItem('trampas-vistas-' + FB_CAMPANA, JSON.stringify([...trampasVistas].slice(-300))); }catch(e){}
  pedirDibujo();
}
// 🙈 El GM la volvió a ocultar (o resolvió a mano que no la detectaron, js/122): este navegador deja de recordarla como vista.
function trampaOlvidar(id){
  if(!id || !trampasVistas.delete(id)) return;
  try{ localStorage.setItem('trampas-vistas-' + FB_CAMPANA, JSON.stringify([...trampasVistas].slice(-300))); }catch(e){}
  pedirDibujo();
}
// ¿La trampa es de mi bando? (2026-09-30, regla del dueño: el GM se entera de que un jugador colocó una trampa —por el anuncio
// en la Mesa— pero NO de dónde.) Las del GM son del bando de los creeps; las de cualquier jugador, del bando de los jugadores.
// ¿La trampa es del GM (la pisan los personajes) o de los jugadores (la pisan los creeps)? Manda quién la puso (`de` en su trampaEstado,
// 2026-10-08: el GM que maneja a un personaje con 🎮 pone trampas de jugador); si no lo dice, quién la creó.
function trampaEsDelGM(el){
  const c = colocadorDe(el);
  if(c) return c.tipo === 'creep';
  const dueno = miembros.get(el.duenoUid);
  return !!(dueno && dueno.gm);
}
function trampaDeMiBando(el){
  const deGM = trampaEsDelGM(el);
  return soyGM ? deGM : !deGM;
}
function puedeVerElemento(el){
  // Una trampa sin disparar solo la ve su bando (los jugadores las de los jugadores; el GM las suyas) y quien la descubrió;
  // disparada, todos. El GM no ve dónde están las de los jugadores (antes sí).
  // 👁 Con «Revelar lo oculto» del menú del ojo prendido, el GM ve también las de los jugadores (2026-11-20, dueño: «Revelar lo oculto, sin embargo, sí
  // debe mostrarlas»): es solo su visión mientras está prendido; no las marca `descubierta` ni las recuerda.
  if(el.trampa && !el.disparada && !el.descubierta && !trampaDeMiBando(el) && !(el.id && trampasVistas.has(el.id)) && !iluminadaPorLuz(el) && !(soyGM && ojoRevelando)) return false;   // una luz (js/03) la deja ver mientras dura   // descubierta (P145): la ve todo el equipo
  return !el.invisible || puedeManipularElemento(el);
}
// Las casillas que ocupa de verdad ahora mismo (origen + cada offset, ya
// rotado). {col,fila} absolutos.
function celdasDeElemento(el, sinRotar){
  return el.celdas.map(({dq, dr}) => {
    const rot = rotarCubo(dq, dr, sinRotar ? 0 : el.rotacion / 60);
    const c0 = hexACubo(el.origen);
    const q = c0.q + rot.dq, r = c0.r + rot.dr;
    return {col: cuboACol(q, r), fila: cuboAFila(q, r)};
  });
}
function elementoEn(col, fila){
  const lista = [...elementos.entries()].reverse();
  for(const [id, el] of lista){
    if(!puedeVerElemento(el)) continue;  // no se puede seleccionar lo que no se ve
    if(el.armaItem && typeof teleObjDe === 'function' && teleObjDe(el)) continue;   // 🔮 el agarre de un objeto (js/147): no se elige
    if(celdasDeElemento(el).some(c => c.col === col && c.fila === fila)) return id;
  }
  return null;
}
// Handle para rotar (60° por paso), a un costado de la casilla origen.
function elementoManijaMundo(el){
  const c = hexCentro(el.origen.col, el.origen.fila);
  const rad = el.rotacion * Math.PI / 180;
  const r = HEX * 1.6;
  return {x: c.x - r * Math.sin(rad), y: c.y + r * Math.cos(rad)};
}
// Botón de pinear/despinear: siempre del lado opuesto a la manija de
// rotar (mismo radio, 180° más), así nunca se pisan sea cual sea la
// rotación.
function elementoPinMundo(el){
  const c = hexCentro(el.origen.col, el.origen.fila);
  const rad = (el.rotacion + 180) * Math.PI / 180;
  const r = HEX * 1.6;
  return {x: c.x - r * Math.sin(rad), y: c.y + r * Math.cos(rad)};
}
// Botón de editar (⚙️): a 90° de la manija de rotar, así con las tres
// (rotar/pinear/editar) nunca se pisan entre sí sea cual sea la rotación.
// 🔁 Botón de rearmar una trampa disparada (2026-12-02, dueño: «al seleccionarlo, desde ahí se despliegue ya un botón redondo para rearmarlo
// directamente»): del lado opuesto al ⚙ (a 270°). Solo con trampaRearmable (el GM o su dueño).
function elementoRearmarMundo(el){
  const c = hexCentro(el.origen.col, el.origen.fila);
  const rad = (el.rotacion + 270) * Math.PI / 180;
  const r = HEX * 1.6;
  return {x: c.x - r * Math.sin(rad), y: c.y + r * Math.cos(rad)};
}
function elementoGearMundo(el){
  const c = hexCentro(el.origen.col, el.origen.fila);
  const rad = (el.rotacion + 90) * Math.PI / 180;
  const r = HEX * 1.6;
  return {x: c.x - r * Math.sin(rad), y: c.y + r * Math.cos(rad)};
}
// Caja (en el mundo) que envuelve todas las casillas, para que una
// imagen de fondo la cubra entera ("cover", sin achatarse).
function cajaCeldas(celdas){
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  celdas.forEach(c => {
    const h = hexCentro(c.col, c.fila);
    minX = Math.min(minX, h.x - HEX); maxX = Math.max(maxX, h.x + HEX);
    minY = Math.min(minY, h.y - HEX); maxY = Math.max(maxY, h.y + HEX);
  });
  return {minX, minY, w: maxX - minX, h: maxY - minY};
}

const zonasInmediatasVistas = new Set();
function escucharElementos(){
  cortarElementosListener = coleccionElementos().onSnapshot(snap => {
    snap.docChanges().forEach(ch => {
      if(ch.type === 'removed'){
        if(typeof nubeSeFue === 'function') try{ nubeSeFue(elementos.get(ch.doc.id), null); }catch(err){}   // ☁ la nube se disipa en vez de apagarse (js/91)
        if(typeof zonaSeFue === 'function') try{ zonaSeFue(elementos.get(ch.doc.id), null); }catch(err){}   // 💨 las demás zonas se van con su animación (js/149)
        elementos.delete(ch.doc.id);
        if(elementoSeleccionado === ch.doc.id) elementoSeleccionado = null;
        if(editandoElemento && editandoElemento.id === ch.doc.id) cerrarEditorElemento(false);
        return;
      }
      const d = ch.doc.data();
      const crudo = Array.isArray(d.celdas) ? d.celdas : [];
      const celdas = [];
      for(let i = 0; i + 1 < crudo.length; i += 2) celdas.push({dq: num(crudo[i]), dr: num(crudo[i + 1])});
      const previoElem = elementos.get(ch.doc.id);
      if(previoElem && previoElem.descubierta && d.descubierta !== true) trampaOlvidar(ch.doc.id);   // 🙈 el GM la volvió a ocultar (js/122)
      elementos.set(ch.doc.id, {
        id: ch.doc.id,
        tipo: d.tipo === 'linea' || d.tipo === 'libre' ? d.tipo : 'flor',
        origen: {col: Math.round(num(d.origen && d.origen.col)), fila: Math.round(num(d.origen && d.origen.fila))},
        celdas,
        rotacion: (((Math.round(num(d.rotacion) / 60) * 60) % 360) + 360) % 360,
        color: /^#[0-9a-fA-F]{6}$/.test(d.color || '') ? d.color : '#3F6FB0',
        alfa: Math.max(0, Math.min(100, Number.isFinite(d.alfa) ? d.alfa : 45)),
        solido: d.solido === true,
        invisible: d.invisible === true,
        verEntero: d.verEntero === true,   // 👁 Se ve entero (2026-11-03)
        niebla: d.niebla === true,   // la niebla de una varita (2026-10-05)
        imagen: typeof d.imagen === 'string' ? d.imagen : '',
        imgZoom: Math.max(1, Math.min(6, num(d.imgZoom) || 1)),
        imgDX: num(d.imgDX) || 0,
        imgDY: num(d.imgDY) || 0,
        fijado: d.fijado === true,
        duenoUid: d.duenoUid,
        trampa: d.trampa === true,
        trampaNombre: typeof d.trampaNombre === 'string' ? d.trampaNombre : '',
        trampaDetalle: typeof d.trampaDetalle === 'string' ? d.trampaDetalle : '',
        disparada: d.disparada === true,
        fuegoAmigo: d.fuegoAmigo === true,
        colision: d.colision === true,
        trampaDano: typeof d.trampaDano === 'string' ? d.trampaDano : '',
        trampaIgnoraDef: d.trampaIgnoraDef === true,
        trampaEstado: typeof d.trampaEstado === 'string' ? d.trampaEstado : '',
        trampaDestino: typeof d.trampaDestino === 'string' ? d.trampaDestino : '',   // trampa de teleport ("col,fila")
        trampaDetectar: Number.isFinite(d.trampaDetectar) ? d.trampaDetectar : 6,   // dificultad para detectarla (P145; sin el dato, 6)
        descubierta: d.descubierta === true,   // la descubrió alguien con Percepción aumentada: la ve todo su equipo (P145)
        arma: d.arma === true,   // el arma en el piso (2026-10-07, js/27)
        armaNombre: typeof d.armaNombre === 'string' ? d.armaNombre : '',
        armaDe: typeof d.armaDe === 'string' ? d.armaDe : '',
        armaItem: typeof d.armaItem === 'string' ? d.armaItem : '',
        ...((d.arma === true || d.zona === true) && d.creado && d.creado.toMillis ? {creado: d.creado} : {}),   // 🔮 cuándo cayó (la animación del arrebato, js/147); 🔥 una zona: cuándo se creó (el aceite que se prende, js/50)
        portal: d.portal === true,   // Invocar portal (Mago)
        portalDestino: typeof d.portalDestino === 'string' ? d.portalDestino : '',
        usoEn: Number.isFinite(d.usoEn) ? d.usoEn : 0,   // último uso de un portal (hora local de quien lo usó): (desde el 2026-11-30 los pulsos van con la tele: P323; queda para las pantallas viejas)
        fuego: d.fuego === true,   // terreno incendiado
        fuegoDano: Math.max(1, Math.min(999, Math.round(num(d.fuegoDano)) || 5)),
        turnos: Math.round(num(d.turnos)) || 0,
        venceMant: Number.isFinite(d.venceMant) ? Math.round(d.venceMant) : null,
        // ⏳ Cómo cuenta el relojito (P385): faltaba copiarlos acá (2026-12-02, al probarlo con clics): sin ellos, lo que ponía un jugador contaba por ronda.
        ...(d.relojModo === 'ronda' || d.relojModo === 'turno' ? {relojModo: d.relojModo} : {}),
        ...(typeof d.relojDe === 'string' && d.relojDe ? {relojDe: d.relojDe.slice(0, 100)} : {}),
        // Zona con efecto persistente (2026-09-28): generaliza fuego (daño y/o estado, con o sin resistencia; ver comun/CLAUDE.md).
        // 🏷 Nombre y descripción de una forma (2026-12-04, dueño): los pone su dueño o el GM en el ⚙; se ven al pasar el mouse y en «Ver detalle».
        formaNombre: typeof d.formaNombre === 'string' ? d.formaNombre.slice(0, 40) : '',
        formaDetalle: typeof d.formaDetalle === 'string' ? d.formaDetalle.slice(0, 600) : '',
        zona: d.zona === true,
        zonaNombre: typeof d.zonaNombre === 'string' ? d.zonaNombre : '',
        zonaDano: typeof d.zonaDano === 'string' ? d.zonaDano : '',
        zonaIgnoraDef: d.zonaIgnoraDef === true,
        zonaEstado: typeof d.zonaEstado === 'string' ? d.zonaEstado : '',
        zonaAmiga: d.zonaAmiga === true,
        zonaResistStat: typeof d.zonaResistStat === 'string' ? d.zonaResistStat : '',
        zonaResistValor: Number.isFinite(d.zonaResistValor) ? d.zonaResistValor : null,
        zonaCasteadorRef: typeof d.zonaCasteadorRef === 'string' ? d.zonaCasteadorRef : '',
        zonaCasteadorTipo: d.zonaCasteadorTipo === 'creep' ? 'creep' : 'pj',
        zonaResueltos: Array.isArray(d.zonaResueltos) ? d.zonaResueltos.filter(x => typeof x === 'string') : [],
        zonaEnMantenimiento: d.zonaEnMantenimiento !== false,
        zonaCadaPaso: d.zonaCadaPaso === true,
        acelerador: Number.isFinite(d.acelerador) ? d.acelerador : 0,   // ⏩ el Acelerador (2026-10-12, js/40): los No2 que da
        townPortal: d.townPortal === true,   // 🌀 el Town portal (2026-10-29, js/84)
        zonaInmediata: d.zonaInmediata === true, zonaLuz: d.zonaLuz === true,   // (2026-10-08) enseguida a los de adentro · una luz (js/03)
        zonaAltura: ['piso', 'aire', 'ambos'].includes(d.zonaAltura) ? d.zonaAltura : '',   // dónde está su efecto (2026-10-07, js/08 alturaDe)
        zonaDirecto: d.zonaDirecto === true,   // daño directo: no lo frena la Defensa especial (2026-10-24: no se copiaba, y la zona la restaba igual)
        zonaDanoDif: d.zonaDanoDif === true,   // el daño es la diferencia entre las tiradas (2026-10-02)
        zonaDanoTipo: typeof d.zonaDanoTipo === 'string' ? d.zonaDanoTipo : '',
        zonaTiraExtra: typeof d.zonaTiraExtra === 'string' ? d.zonaTiraExtra : '',
        zonaNota: typeof d.zonaNota === 'string' ? d.zonaNota : '',
        zonaTiraStat: typeof d.zonaTiraStat === 'string' ? d.zonaTiraStat : '',   // la tirada de la zona en cada exposición (P143)
        zonaTiraValor: Number.isFinite(d.zonaTiraValor) ? d.zonaTiraValor : null,
        // Trampa persistente (2026-09-28): configuración todavía dormida (antes de dispararse) de la zona que va
        // a dejar al activarse — ver trampaResolver. `zonaTurnos` es la duración de ESA zona, aparte de `turnos`
        // (que mientras la trampa está dormida puede significar otra cosa: cuándo se borra sola si no la pisan).
        trampaDejaZona: d.trampaDejaZona === true,
        trampaItem: typeof d.trampaItem === 'string' ? d.trampaItem : '',   // el consumible que la colocó (js/28: desarmarla la devuelve tal cual; 2026-10-24, no se copiaba)
        zonaTurnos: Math.max(1, Math.round(num(d.zonaTurnos)) || 3),
      });
      // 🔥 El terreno incendiado va por el motor de las zonas (P295, 2026-11-25; js/08): se le suman, solo en esta pantalla, los campos de una zona.
      if(d.fuego === true && d.zona !== true && d.trampa !== true && typeof fuegoComoZona === 'function') fuegoComoZona(elementos.get(ch.doc.id));
      // ☁ Una nube a la que el viento le sacó casillas: las que se fueron se disipan (js/91, 2026-11-03).
      if(ch.type === 'modified' && previoElem && typeof nubeSeFue === 'function') try{ nubeSeFue(previoElem, elementos.get(ch.doc.id)); }catch(err){}
      if(ch.type === 'modified' && previoElem && typeof zonaSeFue === 'function') try{ zonaSeFue(previoElem, elementos.get(ch.doc.id)); }catch(err){}   // 💨 (js/149)
      // 🌀 (2026-11-30, P323 ✅) Los pulsos de la trampa de teleport, los portales y el Town portal ya no salen del cambio del elemento (no dice quién
      // pasó: le aparecían a quien no veía al token): van con la tele de ese token (`datos.pulsos` del momento «blink-tv», js/111 teleportPulsosTele).
      // Una zona que «aparece bajo los pies» (2026-10-08): recién puesta, afecta enseguida a los que ya están adentro (js/08). Recién puesta = la
      // escritura propia que todavía no llegó al servidor, o creada hace menos de un minuto (no al cargar el mapa).
      if(d.zona === true && d.zonaInmediata === true && !zonasInmediatasVistas.has(ch.doc.id)){
        const ms = d.creado && typeof d.creado.toMillis === 'function' ? d.creado.toMillis() : null;
        if(ms === null ? ch.doc.metadata.hasPendingWrites : Date.now() - ms < 60000){ zonasInmediatasVistas.add(ch.doc.id); setTimeout(() => zonaInmediataRevisar(ch.doc.id), 400); }
        else if(ms !== null) zonasInmediatasVistas.add(ch.doc.id);
      }
      if((d.zona === true || d.niebla === true) && typeof zonaDueloVista === 'function') zonaDueloVista(ch.doc.id, d, ch.doc.metadata.hasPendingWrites);   // 💨☁ toda nube recién puesta se expande desde el centro (js/112)
    });
    pedirDibujo();
    elementosVencidosBarrer();
    try{ if(typeof bn !== 'undefined' && bn && bn.S) bnDibujar(); if(typeof ac !== 'undefined' && ac) acDibujar(); }catch(err){}   // el 🗡 de un arma en el piso (js/27)
  }, err => console.error('Error escuchando los elementos del mapa:', err));
}

/* ---------- Formas con turnos (2026-09-24, pedido del dueño) ----------
   Una forma de Terreno y Formas puede llevar `turnos: N` y `venceMant: (Mantenimiento actual) + N`: para efectos que afectan
   un área durante X turnos. Cada ⟳ Mantenimiento del GM cuenta un turno; cuando el número de Mantenimiento llega a `venceMant`
   la forma se elimina sola. Lo borra SIEMPRE el GM (las reglas dejan borrar a su dueño o al GM, y así no se borra dos veces):
   al llegar el Mantenimiento y al cargar los elementos (por si el GM no estaba conectado). Solo barre el mapa que el GM mira. */
const elementosVencidosBorrando = new Set();
// Una trampa ya detonada queda roja hasta el próximo Mantenimiento y después desaparece (2026-10-04, dueño). Las que quedaron como zona
// (efecto persistente) se van solas con sus turnos. La borra el GM.
function trampasDisparadasBarrer(){
  if(!soyGM) return;
  elementos.forEach((el, id) => {
    if(!el.trampa || !el.disparada || el.zona || el.trampaDejaZona || elementosVencidosBorrando.has(id)) return;
    elementosVencidosBorrando.add(id);
    borrarElemento(id).finally(() => setTimeout(() => elementosVencidosBorrando.delete(id), 5000));
  });
}
/* Una zona persistente hace efecto en su ÚLTIMO Mantenimiento antes de irse (2026-10-05: antes se borraba en ese mismo Mantenimiento y una zona
   de 1 turno —el fuego de la bola, el suelo de la ventisca, el miasma— nunca le hacía nada a quien se quedaba quieto adentro). En el Mantenimiento
   en que vence, espera a que cada uno de los que siguen adentro la resuelva (al aplicar se anota «token@fin» en zonaResueltos) y recién ahí se
   borra; como mucho espera ZONA_FIN_MS, por si alguien no está conectado. */
const ZONA_FIN_MS = 120000, zonasFinDesde = new Map();
function zonaEsperaSuFin(el, id){
  if(!el.zona || el.terrenoFuego || el.zonaEnMantenimiento === false || mantenimientoNumero !== el.venceMant) return false;   // (🔥 el terreno incendiado que se apaga no pega: como siempre)
  if(!zonasFinDesde.has(id)){ zonasFinDesde.set(id, Date.now()); setTimeout(elementosVencidosBarrer, ZONA_FIN_MS + 500); }
  if(Date.now() - zonasFinDesde.get(id) > ZONA_FIN_MS) return false;
  const celdas = celdasDeElemento(el);
  // (2026-11-28) Una de «al empezar su turno» (el Muro de fuego) no le pega en el Mantenimiento a quien está en el orden de turnos: no se lo espera
  // (antes quedaba hasta 2 minutos y le pegaba de más al primero de la ronda).
  const alEmpezar = typeof zonaAlEmpezar === 'function' && zonaAlEmpezar(el);
  return [...tokens.entries()].some(([tid, t]) => celdas.some(c => c.col === t.col && c.fila === t.fila) && zonaAplicaA(el, t) && zonaLeFalta(el, t)
    && !(alEmpezar && typeof zonaLatePorTurno === 'function' && zonaLatePorTurno(el))   // (P432: esa late en el turno de quien la puso)
    && !(el.zonaResueltos || []).includes(tid + '@fin'));
}
/* P172 (dueño, 2026-10-07): una zona que tiró alguien dura los turnos DE ÉL, no la ronda. Al empezar el turno de un token (▶ Siguiente, js/04), a
   sus zonas les queda un turno menos; con 0, se van (el fuego de 1 turno de la Bola de fuego quema a todos los que juegan antes de que el mago
   vuelva a jugar). Sin orden de turnos siguen venciendo por Mantenimiento, como siempre. Lo hace el GM. → líneas para la Crónica.
   ⏳ Desde el 2026-11-28 (dueño: «que el timer cuente el inicio del turno de quien lo coloca al área como el momento de ir de un número para abajo, y
   que no haya cero… si le pongo que dura un turno, va a durar una ronda completa»): vale para todo lo que tiene turnos (también las formas puestas a
   mano), cuenta quien diga el reloj (relojQuienDe: el GM puede elegir «por ronda» o «por el turno de» alguien; un jugador, sus turnos) y, con quien
   cuenta en el orden, solo sus turnos (ya no se va antes por la ronda). */
// Quién la puso, para contar sus turnos: la zona de una habilidad (zonaCasteadorRef) o una trampa que colocó alguien, y la zona que deja al
// dispararse (`de` adentro de su trampaEstado, comun/tokens-auto.js; 2026-10-07, dueño: «siempre los turnos contando al caster»).
function colocadorDe(el){
  if((el.zona || el.portal || el.acelerador) && el.zonaCasteadorRef) return {ref: el.zonaCasteadorRef, tipo: el.zonaCasteadorTipo === 'creep' ? 'creep' : 'pj'};   // (los portales, 2026-10-07)
  try{
    const de = (JSON.parse(el.trampaEstado || '{}') || {}).de;
    if(typeof de === 'string' && de.includes('|')){ const [ref, tipo] = de.split('|'); return {ref, tipo: tipo === 'creep' ? 'creep' : 'pj'}; }
  }catch(err){}
  return null;
}
// ⏳ Quién cuenta el reloj (2026-11-28): `relojModo: 'ronda'` → nadie; `relojDe` → ese token; si no, quien la puso (colocadorDe).
// ☁ Una nube que tapa (P408, dueño, 2026-11-29: «sí, vamos con tu sugerencia»): también cuenta los turnos de quien la puso (ZonaDetalle.nubeColocador).
// No va adentro de colocadorDe a propósito: esa la usan también la Anulación y el bando de las trampas, que no miran las nubes.
function relojQuienDe(el){ return ZonaDetalle.relojQuien(el, colocadorDe(el) || ZonaDetalle.nubeColocador(el)); }
// El token de quien cuenta (en este mapa), o null.
function relojTokenDe(c){
  if(!c) return null;
  for(const [id, t] of tokens) if(t && String(t.fichaId) === String(c.ref) && (t.tipo === 'creep' ? 'creep' : 'pj') === c.tipo) return [id, t];
  return null;
}
// ¿Quien la puso está en el orden de turnos (y sigue en juego)? Entonces su duración la cuentan sus turnos, no los Mantenimientos. Un caído (o un
// creep derrotado) ya no juega: cuenta la ronda (2026-11-28; antes una trampa de alguien que cayó no se iba nunca).
function colocadorEnOrden(c){
  return !!(c && iniciativa.orden.some(o => { const t = tokens.get(o.id); return t && String(t.fichaId) === c.ref && (t.tipo === 'creep' ? 'creep' : 'pj') === c.tipo && !iniciativaFueraDeJuego(o.id); }));
}
// ⏳ ¿Este elemento cuenta los turnos de alguien que está en el orden?
const relojPorTurnos = el => Math.round(num(el.turnos)) > 0 && colocadorEnOrden(relojQuienDe(el));
// ⏳ Cuántos turnos le quedan a un elemento: {quedan, porTurnos} o null si no vence (2026-11-28). La cuenta pura es ZonaDetalle.turnosQuedan, la
// misma que usa este archivo para borrarla (zonasDelQueLaTiro / elementosVencidosBarrer); la usan el relojito del lienzo (js/05), el cartel de la
// casilla (js/104), el de arriba (js/10) y «Ver detalle» (js/127).
function elementoTurnosQuedan(el){
  if(!el || mantenimientoNumero === null || el.venceMant === null || el.venceMant === undefined) return null;
  const enOrden = relojPorTurnos(el);
  return ZonaDetalle.turnosQuedan(el, {mant: mantenimientoNumero, enOrden});
}
// `mantNuevo` (2026-10-22, la sesión del Pedo tóxico): si justo antes se pasó de ronda, la zona que se va todavía tiene que hacer efecto en esa
// ronda a los que siguen adentro: en vez de borrarla, vence en ese Mantenimiento y la borra elementosVencidosBarrer cuando la resolvieron
// (zonaEsperaSuFin). Antes, con quien la tiró primero en la ronda, la zona se iba antes de su segundo efecto. (Una de «al empezar su turno», en
// combate, no pega en el Mantenimiento: se va en el acto.)
async function zonasDelQueLaTiro(tokenId, mantNuevo){
  const t = tokens.get(tokenId);
  if(!soyGM || !t || !t.fichaId) return [];
  const tipo = t.tipo === 'creep' ? 'creep' : 'pj', lineas = [];
  const mant = Number.isFinite(mantNuevo) ? mantNuevo : Math.round(num(mantenimientoNumero));
  // (Sobre una copia, 2026-12-02: cada escritura de abajo vuelve a tocar `elementos` desde el listener y, recorriéndolo en vivo, se salteaba alguno:
  // con dos portales y un Acelerador, el Acelerador bajaba un turno tarde.)
  for(const [id, el] of [...elementos]){
    const c = Math.round(num(el.turnos)) > 0 && !el.colision && !el.arma ? relojQuienDe(el) : null;
    if(!c || c.ref !== String(t.fichaId) || c.tipo !== tipo || elementosVencidosBorrando.has(id)) continue;
    const alEmpezar = typeof zonaAlEmpezar === 'function' && zonaAlEmpezar(el) && typeof modoMapa !== 'undefined' && modoMapa === 'combate';
    const paso = ZonaDetalle.turnoBaja(el, {mant, esperaEfecto: !!el.zona && !el.portal && el.zonaEnMantenimiento !== false && Number.isFinite(mantNuevo) && !alEmpezar});
    try{
      if(paso.accion === 'esperar'){
        // (Sin `turnos`: las reglas no aceptan 0 —de 1 a 99— y la escritura fallaba callada; la zona se quedaba otra ronda. 2026-10-23.)
        await coleccionElementos().doc(id).update({turnos: firebase.firestore.FieldValue.delete(), venceMant: paso.cambios.venceMant});
        const txt = `Se va ${el.zonaNombre || 'la zona'} (terminaron sus turnos), después de su efecto de esta ronda.`;
        if(!lineas.includes(txt)) lineas.push(txt);
      }else if(paso.accion === 'borrar'){
        elementosVencidosBorrando.add(id);
        if(typeof superficieAlIrse === 'function') await superficieAlIrse(el);   // 🧊 → 💧 el hielo deja un charco (js/50)
        await borrarElemento(id);
        setTimeout(() => elementosVencidosBorrando.delete(id), 5000);
        const nombre = el.zonaNombre || el.trampaNombre || '';
        const txt = el.portal ? 'Se cerraron los portales (terminaron sus turnos).' : el.acelerador ? 'Se apagó el Acelerador (terminaron sus turnos).'
          : el.zona || el.niebla || el.fuego ? `Se fue ${nombre || 'la zona'} (terminaron sus turnos).` : el.trampa ? `Se fue ${nombre || 'la trampa'} (terminaron sus turnos).`
          : el.invisible ? '' : `Se fue ${nombre || 'una forma'} (terminaron sus turnos).`;
        if(txt && !lineas.includes(txt)) lineas.push(txt);   // (los dos portales, una sola línea; una forma invisible no se cuenta)
      }else await coleccionElementos().doc(id).update(paso.cambios);
    }catch(err){ console.error('No se pudo descontar el turno de la zona:', err); }
  }
  return lineas;
}
function elementosVencidosBarrer(){
  if(!soyGM || mantenimientoNumero === null) return;
  elementos.forEach((el, id) => {
    if(el.venceMant === null || el.venceMant === undefined || mantenimientoNumero < el.venceMant || elementosVencidosBorrando.has(id)) return;
    if(relojPorTurnos(el)) return;   // ⏳ cuenta los turnos de alguien que está en el orden: se va al empezar su turno (zonasDelQueLaTiro), no por la ronda
    if(zonaEsperaSuFin(el, id)) return;   // su último Mantenimiento: primero hace efecto
    elementosVencidosBorrando.add(id);
    if(typeof superficieAlIrse === 'function') superficieAlIrse(el);   // 🧊 → 💧 el hielo deja un charco (js/50)
    borrarElemento(id).finally(() => setTimeout(() => elementosVencidosBorrando.delete(id), 5000));
  });
}
// ⏳ Pasó de ronda (2026-11-28): lo que cuenta la ronda deja sus `turnos` al día (ZonaDetalle.rondaAlDia), así si después cuenta los turnos de alguien
// (empieza el combate) arranca con lo que le quedaba. Lo hace el GM.
function relojesAlDia(){
  if(!soyGM || mantenimientoNumero === null) return;
  elementos.forEach((el, id) => {
    if(elementosVencidosBorrando.has(id) || relojPorTurnos(el)) return;
    const c = ZonaDetalle.rondaAlDia(el, mantenimientoNumero);
    if(c) coleccionElementos().doc(id).update(c).catch(err => console.error('No se pudo poner al día el reloj:', err));
  });
}
/* ⏳ Cómo cuenta lo que pone esta pantalla (2026-11-28): un jugador, sus turnos (su personaje); el GM, lo que eligió (`elemRelojDe`: '' = por ronda,
   o "fichaId|pj|creep"). Solo si tiene turnos. → los campos para guardar ({} si cuenta la ronda sin más). */
function relojAlCrear(n, elegido){
  if(!(Math.round(num(n)) > 0)) return {};
  if(!soyGM){ const t = miTokenPrincipal(); return t ? {relojModo: 'turno', relojDe: ZonaDetalle.relojDeTxt({ref: t.fichaId, tipo: 'pj'})} : {}; }
  const de = ZonaDetalle.relojDeParse(elegido === undefined ? elemRelojDe : elegido);
  return de ? {relojModo: 'turno', relojDe: ZonaDetalle.relojDeTxt(de)} : {};
}
// Sin las reglas nuevas publicadas, `relojModo`/`relojDe` no se pueden guardar: se guarda igual sin ellos (cuenta la ronda) y se avisa.
const RELOJ_SIN_REGLAS = 'Se guardó, pero el relojito va a contar por ronda hasta que se publiquen las reglas nuevas de Firestore';
const sinReloj = d => { const {relojModo, relojDe, ...resto} = d; return resto; };
const conReloj = d => 'relojModo' in d || 'relojDe' in d;
// 🏷 (2026-12-04) Lo mismo con el nombre y la descripción de una forma: sin las reglas nuevas, se guarda lo demás y se avisa.
const FORMA_NOMBRE_SIN_REGLAS = 'Se guardó, pero el nombre y la descripción de la forma necesitan las reglas nuevas de Firestore (pegarlas en la consola)';
const sinFormaNombre = d => { const {formaNombre, formaDetalle, ...resto} = d; return resto; };
const conFormaNombre = d => 'formaNombre' in d || 'formaDetalle' in d;
/* 🏷 Las formas comunes (las del creador de Terreno y Formas) llevan nombre y descripción; las trampas, zonas, fuego, portales, armas, colisiones,
   aceleradores y nieblas ya tienen su propio nombre. */
function formaConNombre(el){
  return !!el && !(el.trampa || el.zona || el.fuego || el.portal || el.arma || el.colision || el.acelerador || el.townPortal || el.niebla);
}

/* ---------- Colisión del mapa (2026-09-24, pedido del dueño) ----------
   Una "forma" del creador de Terreno y Formas (solo GM) que ya viene configurada: forma libre, Sólida (bloquea el paso y la
   vista), visible para todos y atada a la grilla. Se pinta casillero por casillero (arrastrando o con clic de a uno), y los
   casilleros que quedan uno al lado del otro se FUSIONAN solos en una única forma libre (al crear, se juntan con las vecinas
   que ya estaban y se reemplazan por una sola). Shift+arrastrar borra casilleros. Se dibuja UN solo contorno alrededor de todo
   lo que está pegado, y adentro se borra la grilla (para que se vea el dibujo del fondo sin líneas). Vive en la misma
   colección `elementos` con `colision: true`, `solido: true`, `tipo: 'libre'`, `fijado: true`. */
let colisionCache = {firma: '', set: new Set(), celdas: []};
// Todas las casillas de colisión juntas (de todos los elementos con colision), recalculadas solo si algo cambia.
function colisionInfo(){
  let f = '';
  elementos.forEach((el, id) => { if(el.colision) f += `${id}:${el.origen.col},${el.origen.fila},${el.rotacion},${el.celdas.length};`; });
  if(f !== colisionCache.firma){
    const set = new Set(), celdas = [];
    elementos.forEach(el => {
      if(!el.colision) return;
      celdasDeElemento(el).forEach(c => { const k = c.col + ',' + c.fila; if(!set.has(k)){ set.add(k); celdas.push(c); } });
    });
    colisionCache = {firma: f, set, celdas};
  }
  return colisionCache;
}
const colKey = c => c.col + ',' + c.fila;
function vecinosDeCelda(c){
  const q = hexACubo(c);
  return VECINO_LADO.map(([vq, vr]) => ({col: cuboACol(q.q + vq, q.r + vr), fila: cuboAFila(q.q + vq, q.r + vr)}));
}
// Grupos de casillas pegadas entre sí (para no dejar una forma "partida en dos" al borrar del medio).
function componentesConexos(celdas){
  const pendientes = new Map(celdas.map(c => [colKey(c), c]));
  const grupos = [];
  while(pendientes.size){
    const [k0, c0] = pendientes.entries().next().value;
    pendientes.delete(k0);
    const grupo = [c0], cola = [c0];
    while(cola.length){
      const c = cola.pop();
      vecinosDeCelda(c).forEach(v => {
        const k = colKey(v);
        if(pendientes.has(k)){ grupo.push(pendientes.get(k)); cola.push(pendientes.get(k)); pendientes.delete(k); }
      });
    }
    grupos.push(grupo);
  }
  return grupos;
}
async function colisionCrear(celdasAbs){
  if(!celdasAbs.length) return false;
  const origen = celdasAbs.reduce((a, c) => (c.col < a.col || (c.col === a.col && c.fila < a.fila)) ? c : a, celdasAbs[0]);
  const c0 = hexACubo(origen);
  const celdas = [];
  celdasAbs.forEach(c => { const q = hexACubo(c); celdas.push(q.q - c0.q, q.r - c0.r); });
  try{
    await coleccionElementos().add({
      tipo: 'libre', origen: {col: origen.col, fila: origen.fila}, celdas, rotacion: 0,
      color: '#D8524B', alfa: 15, solido: true, invisible: false, imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true,
      colision: true, duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    return true;
  }catch(err){
    console.error('No se pudo crear la colisión:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo crear la colisión');
    return false;
  }
}
// Suma casilleros de colisión: se juntan con las formas de colisión vecinas en una sola (crea la nueva y borra las viejas).
async function colisionPintar(nuevas){
  if(!soyGM || !fbUsuario) return;
  const S = new Map(nuevas.map(c => [colKey(c), c]));
  const ya = colisionInfo().set;
  [...S.keys()].forEach(k => { if(ya.has(k)) S.delete(k); });   // lo que ya es colisión no se repite
  if(!S.size) return;
  const tocan = [];
  elementos.forEach((el, id) => {
    if(!el.colision) return;
    const cs = celdasDeElemento(el);
    if(cs.some(c => vecinosDeCelda(c).some(v => S.has(colKey(v))))) tocan.push([id, cs]);
  });
  const union = new Map(S);
  tocan.forEach(([, cs]) => cs.forEach(c => union.set(colKey(c), c)));
  if(await colisionCrear([...union.values()])) for(const [id] of tocan) await borrarElemento(id);
}
// Saca casilleros de la colisión: cada forma tocada se reemplaza por las partes que quedan (una por cada grupo pegado).
async function colisionBorrar(quitar){
  if(!soyGM || !fbUsuario) return;
  const Q = new Set(quitar.map(colKey));
  const tocados = [];
  elementos.forEach((el, id) => { if(el.colision && celdasDeElemento(el).some(c => Q.has(colKey(c)))) tocados.push([id, celdasDeElemento(el)]); });
  for(const [id, cs] of tocados){
    const quedan = cs.filter(c => !Q.has(colKey(c)));
    let ok = true;
    for(const grupo of componentesConexos(quedan)) ok = (await colisionCrear(grupo)) && ok;
    if(ok) await borrarElemento(id);
  }
}

/* ---------- Copiar y pegar formas (Ctrl+C / Ctrl+V) ----------
   Copia la forma seleccionada (tal como está: color, tamaño, imagen, sólido, trampa, turnos…) y la pega centrada en la casilla
   donde está el mouse; se puede pegar las veces que se quiera. Las de Colisión no se copian (se pintan). Un rearmado de trampa
   vuelve a quedar sin disparar, y los turnos empiezan a contar de nuevo desde el Mantenimiento actual. */
let portapapelesElemento = null;
let punteroMundo = null;   // último punto del mapa donde estuvo el mouse (para pegar ahí)
lienzo.addEventListener('pointermove', e => { const p = posEvento(e); punteroMundo = pantallaAMundo(p.px, p.py); });
function copiarElementoSeleccionado(){
  const el = elementoSeleccionado ? elementos.get(elementoSeleccionado) : null;
  if(!el){ return; }
  if(typeof portapapelesToken !== 'undefined') portapapelesToken = null;   // lo último que se copió es lo que se pega (js/31)
  if(el.colision){ toast('La Colisión del mapa no se copia: se pinta con su herramienta'); return; }
  if(el.portal){ toast('Los portales no se copian: se invocan con su habilidad'); return; }
  const celdas = [];
  el.celdas.forEach(c => celdas.push(c.dq, c.dr));
  portapapelesElemento = {...el, celdas};
  toast('Forma copiada: Ctrl+V la pega donde tengas el mouse');
}
async function pegarElemento(){
  const c = portapapelesElemento;
  if(!c || !fbUsuario) return;
  const destino = punteroMundo ? mundoAHex(punteroMundo.x, punteroMundo.y) : c.origen;
  const datos = {
    tipo: c.tipo, origen: {col: destino.col, fila: destino.fila}, celdas: c.celdas, rotacion: c.rotacion,
    color: c.color, alfa: c.alfa, solido: !!c.solido, invisible: !!(soyGM && c.invisible), ...(c.solido && c.verEntero ? {verEntero: true} : {}), imagen: c.imagen || '',
    imgZoom: c.imgZoom || 1, imgDX: c.imgDX || 0, imgDY: c.imgDY || 0, fijado: false,
    ...(c.trampa ? {trampa: true, trampaNombre: c.trampaNombre || '', trampaDetalle: c.trampaDetalle || '', disparada: false, fuegoAmigo: !!c.fuegoAmigo,
      trampaDano: c.trampaDano || '', ...(c.trampaIgnoraDef ? {trampaIgnoraDef: true} : {}), ...(c.trampaEstado ? {trampaEstado: c.trampaEstado} : {}), ...(c.trampaDestino ? {trampaDestino: c.trampaDestino} : {}),
      trampaDetectar: Math.max(1, Math.round(num(c.trampaDetectar)) || 6),
      trampaDejaZona: !!c.trampaDejaZona,
      ...(c.trampaDejaZona ? {zonaTurnos: Math.max(1, Math.round(num(c.zonaTurnos)) || 3), zonaEnMantenimiento: c.zonaEnMantenimiento !== false, zonaCadaPaso: !!c.zonaCadaPaso,
        ...(c.zonaResistStat ? {zonaResistStat: String(c.zonaResistStat).slice(0, 12), zonaResistValor: Math.round(num(c.zonaResistValor)) || 1} : {})} : {})} : {}),
    ...(c.fuego ? {fuego: true, fuegoDano: c.fuegoDano || 5} : {}),
    ...(c.turnos > 0 ? {turnos: c.turnos, venceMant: Math.round(num(mantenimientoNumero)) + c.turnos, ...relojAlCrear(c.turnos, c.relojModo === 'turno' ? c.relojDe || '' : '')} : {}),
    ...(formaConNombre(c) && c.formaNombre ? {formaNombre: String(c.formaNombre).slice(0, 40)} : {}),
    ...(formaConNombre(c) && c.formaDetalle ? {formaDetalle: String(c.formaDetalle).slice(0, 600)} : {}),
    duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
  };
  try{
    let ref;
    try{ ref = await coleccionElementos().add(datos); }
    catch(err){
      if(!(err && err.code === 'permission-denied' && (conReloj(datos) || conFormaNombre(datos)))) throw err;
      ref = await coleccionElementos().add(sinFormaNombre(sinReloj(datos)));
      toast(conReloj(datos) ? RELOJ_SIN_REGLAS : FORMA_NOMBRE_SIN_REGLAS);
    }
    elementoSeleccionar(ref.id);
    toast('Forma pegada');
  }catch(err){
    console.error('No se pudo pegar la forma:', err);
    toast(esCuotaAgotada(err) ? CUOTA_AGOTADA_TXT : err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo pegar');
  }
}

async function guardarElemento(tipo, origen, celdasSet){
  if(!fbUsuario) return;
  const celdas = [];
  celdasSet.forEach(({dq, dr}) => celdas.push(dq, dr));
  if(!celdas.length) return;
  const invisible = !!(soyGM && elemInvisible);
  const datos = {
      tipo, origen, celdas, rotacion: 0,
      color: elemColor, alfa: elemAlfa,
      solido: elemSolido, invisible, ...(elemSolido && elemVerEntero ? {verEntero: true} : {}), imagen: elemImagen || '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: false,
      ...(ZonaDetalle.turnosCambio(elemTurnos, mantenimientoNumero) || {}),   // ⏳ la misma cuenta que al cambiarla después (⚙)
      ...(elemTrampa ? {trampa: true, trampaNombre: elemTrampaNombre.trim().slice(0, 40), trampaDetalle: elemTrampaDetalle.trim().slice(0, 200), disparada: false, fuegoAmigo: elemTrampaAmiga, trampaDano: trampaDanoValido(elemTrampaDano) ? elemTrampaDano.trim().slice(0, 12) : '', ...(elemTrampaIgnoraDef ? {trampaIgnoraDef: true} : {}), ...(trampaEstadoSpec() ? {trampaEstado: trampaEstadoSpec()} : {}), trampaDetectar: Math.max(1, Math.round(num(elemTrampaDetectar)) || 6)} : {}),
      ...(elemTrampa && elemTrampaTeleport && destinoParsear(elemTrampaDestino) ? {trampaDestino: elemTrampaDestino} : {}),
      // Trampa persistente (2026-09-28): al dispararse se convierte en zona (ver trampaResolver) — acá solo se
      // guarda su configuración, todavía dormida.
      ...(elemTrampa ? {trampaDejaZona: elemTrampaDejaZona} : {}),
      ...(elemTrampa && elemTrampaDejaZona ? {zonaTurnos: elemTrampaZonaTurnos, zonaEnMantenimiento: elemTrampaZonaEnMant, zonaCadaPaso: elemTrampaZonaCadaPaso,
        ...(elemTrampaZonaResistStat ? {zonaResistStat: elemTrampaZonaResistStat, zonaResistValor: elemTrampaZonaResistValor} : {})} : {}),
      ...relojAlCrear(elemTurnos),   // ⏳ cómo cuenta (2026-11-28): un jugador, sus turnos; el GM, lo que eligió
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
  };
  try{
    let ref = null;
    try{ ref = await coleccionElementos().add(datos); }
    catch(err){
      if(!(err && err.code === 'permission-denied' && conReloj(datos))) throw err;
      ref = await coleccionElementos().add(sinReloj(datos));   // (sin las reglas nuevas: cuenta la ronda)
      toast(RELOJ_SIN_REGLAS);
    }
    // ✍ Una trampa «casilla por casilla»: ahora se marcan las que la disparan y las del efecto (js/173).
    if(ref && datos.trampa && elemTrampaDisparo === 'marcar' && celdas.length > 2 && typeof trampaMarcarEsperar === 'function') trampaMarcarEsperar(ref.id);
  }catch(err){
    console.error('No se pudo crear el elemento:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo crear');
  }
}
// Si algún elemento sólido (Formas) ocupa esa casilla — cualquiera,
// invisible o no: lo invisible solo cambia quién lo VE, no si bloquea.
function elementoSolidoEn(col, fila){
  if(typeof celdaEnFiguraSolida === 'function' && celdaEnFiguraSolida(col, fila)) return true;   // ⭕ adentro de una figura cerrada con colisión (js/34)
  for(const el of elementos.values()){
    if(el.solido && celdasDeElemento(el).some(c => c.col === col && c.fila === fila)) return true;
  }
  return false;
}
async function moverElemento(id, cambios){
  try{ await coleccionElementos().doc(id).update(cambios); }
  catch(err){ console.error('No se pudo mover el elemento:', err); toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo mover'); }
}
// ⏳ Guardar con cómo cuenta el reloj (2026-11-28): sin las reglas nuevas publicadas, se guarda lo demás y se avisa.
async function elementoGuardarConReloj(id, cambios, reloj, extra){
  const conR = reloj && Object.keys(reloj).length, conE = extra && Object.keys(extra).length;   // ⏳ cómo cuenta · 🏷 nombre y descripción (reglas nuevas)
  if(!conR && !conE) return moverElemento(id, cambios);
  try{ await coleccionElementos().doc(id).update({...cambios, ...(conR ? reloj : {}), ...(conE ? extra : {})}); }
  catch(err){
    if(err && err.code === 'permission-denied'){ try{ await coleccionElementos().doc(id).update(cambios); toast(conR ? RELOJ_SIN_REGLAS : FORMA_NOMBRE_SIN_REGLAS); return; }catch(e2){ err = e2; } }
    console.error('No se pudo guardar el elemento:', err); toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo guardar');
  }
}
async function borrarElemento(id){
  try{ await coleccionElementos().doc(id).delete(); }
  catch(err){ console.error('No se pudo borrar el elemento:', err); toast('No se pudo borrar'); }
}

/* ---------- Editar un elemento ya creado (⚙️ al seleccionarlo) ----------
   Color, transparencia e imagen (elegirla, moverla/hacerle zoom, o
   quitarla) se aplican en vivo sobre el elemento de verdad (para que se
   vea cómo queda en el mapa antes de decidir) y recién se guardan de
   verdad al tocar Guardar; Cancelar (o la ✕, o Esc) los vuelve a como
   estaban. tipo/celdas/solido no se pueden editar — para eso se borra y
   se crea uno nuevo. */
function cerrarEditorElemento(cancelar){
  if(!editandoElemento) return;
  if(cancelar){
    const el = elementos.get(editandoElemento.id);
    if(el) Object.assign(el, editandoElemento.original);
  }
  editandoElemento = null;
  const caja = $('#elem-edit');
  caja.hidden = true;
  caja.innerHTML = '';
  pedirDibujo();
}

/* 🔁 Rearmar una trampa disparada (dueño, 2026-11-27: «el engranaje no hace nada. Me gustaría poder rearmar una trampa. Al rearmarla se vuelve a ocultar.
   Lo puede hacer el GM o el jugador propietario de la trampa»): en el ⚙ de una trampa ya disparada (no la que se volvió zona), «🔁 Rearmar la trampa»:
   vuelve a `disparada: false` (armada y oculta otra vez, como al colocarla). Si alguien la había descubierto, solo el GM la vuelve a ocultar del todo
   (`descubierta: false`: las reglas de Firestore se lo dejan solo a él); si la rearma su dueño, avisa que sigue a la vista de quien la descubrió. */
function trampaRearmable(el){
  return !!(el && el.trampa && el.disparada && !el.zona && (soyGM || el.duenoUid === (fbUsuario && fbUsuario.uid)));
}
async function trampaRearmar(id){
  const el = elementos.get(id);
  if(!trampaRearmable(el)) return;
  try{
    await coleccionElementos().doc(id).update({disparada: false});
    if(el.descubierta && soyGM) await coleccionElementos().doc(id).update({descubierta: false});
  }catch(err){ console.error('No se pudo rearmar la trampa', err); toast('No se pudo rearmar la trampa'); return; }
  const nom = el.trampaNombre || 'La trampa';
  toast(el.descubierta && !soyGM ? `🔁 ${nom} quedó armada otra vez (quien la había descubierto la sigue viendo: ocultarla del todo es del GM)` : `🔁 ${nom} quedó armada y oculta otra vez`);
  try{ mesaLinea(`🔁 ${nom}: rearmada`, 'recordatorio'); }catch(e){}
}
function abrirEditorElemento(id){
  const el = elementos.get(id);
  if(!el || !puedeManipularElemento(el)) return;
  if(editandoElemento) cerrarEditorElemento(true);
  editandoElemento = {
    id,
    original: {turnos: el.turnos, venceMant: el.venceMant, relojModo: el.relojModo, relojDe: el.relojDe, color: el.color, alfa: el.alfa, invisible: el.invisible, verEntero: el.verEntero, imagen: el.imagen, imgZoom: el.imgZoom, imgDX: el.imgDX, imgDY: el.imgDY, trampa: el.trampa, trampaNombre: el.trampaNombre, trampaDetalle: el.trampaDetalle, disparada: el.disparada, fuegoAmigo: el.fuegoAmigo, fuegoDano: el.fuegoDano, trampaDano: el.trampaDano, trampaDestino: el.trampaDestino, trampaIgnoraDef: el.trampaIgnoraDef, trampaEstado: el.trampaEstado, formaNombre: el.formaNombre, formaDetalle: el.formaDetalle, tipo: el.tipo},
  };
  renderEditorElemento();
}

/* ⏳ La duración de un elemento ya puesto (2026-11-28, dueño: «poder programarle contador a las formas colocadas manualmente»): en el ⚙ (y el
   «⏳ Duración» del cartel de arriba lo abre con el campo listo). Lo puede cambiar quien puede editarlo (su dueño o el GM: puedeManipularElemento). El
   número que arranca es el del ⏳ (elementoTurnosQuedan); vacío = sin límite. */
function elementoDuracionHtml(el){
  const q = elementoTurnosQuedan(el);
  return `<label class="etiqueta" for="elem-edit-turnos">⏳ Cuántos turnos dura (desde ahora)</label>
    <div class="fila" style="margin-top:0;gap:6px;align-items:center">
      <input type="number" id="elem-edit-turnos" min="0" max="99" step="1" value="${q && q.quedan > 0 ? q.quedan : ''}" placeholder="sin límite" style="width:90px">
      <span class="hint">turnos</span>
      <button type="button" class="btn" id="elem-edit-sin-limite" title="Que quede hasta que alguien lo borre">Sin límite</button>
    </div>
    ${soyGM ? `<label class="etiqueta" for="elem-edit-reloj-de">Cuándo baja el número</label>${relojDeSelectHtml('elem-edit-reloj-de', relojDeValor(el))}` : ''}
    <div class="tk-lapiz-ayuda" id="elem-edit-turnos-ayuda" style="margin-top:4px">${esc(elementoDuracionAyuda(el))}</div>`;
}
/* ⏳ (2026-11-28) El GM elige cómo cuenta: «al empezar cada ronda» o «al empezar el turno de» un token del mapa (personaje o creep; el suyo si maneja
   uno). El valor: 'ronda' o "fichaId|pj|creep". */
function relojDeValor(el){ const c = relojQuienDe(el); return c ? ZonaDetalle.relojDeTxt(c) : 'ronda'; }
function relojDeOpciones(actual){
  const ops = [], vistos = new Set();
  tokens.forEach(t => {
    if(!t || !t.fichaId || (t.tipo !== 'pj' && t.tipo !== 'creep')) return;
    const v = ZonaDetalle.relojDeTxt({ref: t.fichaId, tipo: t.tipo});
    if(vistos.has(v)) return;
    vistos.add(v); ops.push({v, n: nombreDe(t) || (t.tipo === 'creep' ? 'un creep' : 'un personaje'), creep: t.tipo === 'creep'});
  });
  ops.sort((a, b) => (a.creep - b.creep) || a.n.localeCompare(b.n, 'es'));
  if(actual && actual !== 'ronda' && !vistos.has(actual)) ops.unshift({v: actual, n: 'quien la puso (no está en este mapa)'});
  return ops;
}
function relojDeSelectHtml(id, actual){
  return `<select id="${id}" style="width:100%"><option value="ronda"${actual === 'ronda' ? ' selected' : ''}>al empezar cada ronda</option>${relojDeOpciones(actual).map(o =>
    `<option value="${esc(o.v)}"${o.v === actual ? ' selected' : ''}>al empezar el turno de ${esc(o.n)}</option>`).join('')}</select>`;
}
// Los campos para guardar lo elegido en el selector: 'ronda' → por ronda; un token → su turno.
const relojDeCampos = v => v === 'ronda' ? {relojModo: 'ronda', relojDe: ''} : {relojModo: 'turno', relojDe: String(v).slice(0, 100)};
function elementoDuracionAyuda(el){
  const q = elementoTurnosQuedan(el);
  if(!q) return 'Sin límite: queda hasta que alguien lo borre.';
  const n = q.quedan, t = n === 1 ? '1 turno' : `${n} turnos`;
  const c = relojQuienDe(el), tk = relojTokenDe(c), mio = !!(tk && !soyGM && tk[1].duenoUid === fbUsuario.uid);
  const como = ZonaDetalle.relojComoTxt(el, {quien: c ? (tk ? nombreDe(tk[1]) : 'quien la puso') : '', tuyo: mio});
  const fuera = c && !q.porTurnos ? ` (mientras ${mio ? 'no estés' : 'no esté'} en el orden de turnos, baja al empezar cada ronda)` : '';
  return `Le quedan ${t}: ${como}${fuera}. Cuando le tocaría llegar a 0, se va.`;
}
// El «⏳ Duración» del cartel de arriba (js/10): abre el ⚙ con el campo de los turnos listo para escribir.
function elementoDuracionAbrir(id){
  if(!editandoElemento || editandoElemento.id !== id) abrirEditorElemento(id);
  const inp = $('#elem-edit-turnos');
  if(inp){ inp.focus(); inp.select(); }
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-elem-duracion]');
  if(!b || !elementoSeleccionado) return;
  e.preventDefault(); e.stopPropagation();
  elementoDuracionAbrir(elementoSeleccionado);
});

function elegirImagenParaElemento(vivo){
  const entrada = $('#elemento-imagen-archivo');
  entrada.onchange = async ev => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if(!file) return;
    try{
      const dato = await prepararImagenElemento(file);
      vivo({imagen: dato, imgZoom: 1, imgDX: 0, imgDY: 0});
      renderEditorElemento();
    }catch(err){
      console.error('No se pudo preparar la imagen del elemento:', err);
      toast(err.message === 'no-image' ? 'Eso no es una imagen' : 'No se pudo usar esa imagen');
    }
  };
  entrada.click();
}

function renderEditorElemento(){
  if(!editandoElemento) return;
  const id = editandoElemento.id;
  const el = elementos.get(id);
  const caja = $('#elem-edit');
  if(!el){ cerrarEditorElemento(false); return; }
  caja.hidden = false;

  const tieneImagen = !!el.imagen;
  const img = tieneImagen ? imagenLista(el.imagen) : null;
  if(tieneImagen && !img){
    // Todavía no cargó (recién puesta en el mapa): en cuanto cargue, se
    // vuelve a armar el panel para que aparezcan el visor y el zoom.
    const cruda = imagenesCache.get(el.imagen);
    if(cruda) cruda.addEventListener('load', () => {
      if(editandoElemento && editandoElemento.id === id) renderEditorElemento();
    }, {once: true});
  }
  let V = null;
  if(tieneImagen && img){
    const cajaMundo = cajaCeldas(celdasDeElemento(el, true));
    const dispScale = Math.min(230 / cajaMundo.w, 170 / cajaMundo.h);
    V = {w: Math.round(cajaMundo.w * dispScale), h: Math.round(cajaMundo.h * dispScale), dispScale, caja: cajaMundo};
  }

  caja.innerHTML = `
    <div id="elem-edit-cab"><span>⚙️ Editar elemento</span><button type="button" id="elem-edit-x" title="Cerrar sin guardar">✕</button></div>
    ${trampaRearmable(el) ? `<div style="margin:0 0 10px"><button type="button" class="btn primary" id="elem-edit-rearmar" style="width:100%">🔁 Rearmar la trampa</button>
      <div class="tk-lapiz-ayuda" style="margin-top:4px">Vuelve a quedar armada y oculta, como al colocarla (se guarda en el momento).</div></div>` : ''}
    ${formaConNombre(el) ? `<label class="etiqueta" for="elem-edit-nombre" style="margin-top:0">🏷 Nombre</label>
    <input type="text" id="elem-edit-nombre" maxlength="40" value="${esc(el.formaNombre || '')}" placeholder="(sin nombre: «Una roca», «El carruaje»…)" style="width:100%">
    <label class="etiqueta" for="elem-edit-detalle">Descripción</label>
    <textarea id="elem-edit-detalle" maxlength="600" rows="3" placeholder="Lo que ven los que pasan el mouse por encima" style="width:100%;resize:vertical">${esc(el.formaDetalle || '')}</textarea>` : ''}
    <label class="etiqueta"${formaConNombre(el) ? '' : ' style="margin-top:0"'}>Color</label>
    <div class="tk-lapiz-colores">${COLORES.map(c => `<button type="button" class="tk-color${c === el.color ? ' elegido' : ''}" data-eled-color="${c}" style="background:${c}"></button>`).join('')}</div>
    <label class="etiqueta">Transparencia</label>
    <input type="range" id="elem-edit-alfa" min="0" max="100" step="5" value="${el.alfa}">
    ${el.fuego ? `<label class="etiqueta">🔥 Daño de fuego (al entrar y en cada Mantenimiento)</label>
    <input type="number" id="elem-edit-fuego" min="1" max="999" step="1" value="${el.fuegoDano || 5}">` : ''}
    ${elementoDuracionHtml(el)}
    ${soyGM ? `<label class="tk-lapiz-check"><input type="checkbox" id="elem-edit-invisible"${el.invisible ? ' checked' : ''}> Invisible para jugadores</label>` : ''}
    ${el.solido && !el.colision ? `<label class="tk-lapiz-check" title="Si ves una parte, se ve el objeto completo (un carruaje, una roca). Lo de atrás y lo de adentro siguen tapados."><input type="checkbox" id="elem-edit-ver-entero"${el.verEntero ? ' checked' : ''}> 👁 Se ve entero</label>` : ''}
    <label class="tk-lapiz-check"><input type="checkbox" id="elem-edit-trampa"${el.trampa ? ' checked' : ''}> Trampa (oculta a los rivales)</label>
    ${el.trampa ? `<div class="tk-lapiz-ayuda" style="margin-top:6px"><b>${esc(el.trampaNombre || 'Sin nombre')}</b><br>${esc((() => { let es = null; try{ es = el.trampaEstado ? JSON.parse(el.trampaEstado) : null; }catch(e){} return trampaResumenFrase(el.trampaNombre, trampaDanoValido(el.trampaDano) ? String(el.trampaDano).trim() : '', !!el.trampaIgnoraDef, es && es.nombre || '', es ? num(es.turnos) : 0, !!el.fuegoAmigo, el.trampaDestino || ''); })())}</div>
    <button type="button" class="btn primary" id="elem-edit-trampa-asistente" style="margin-top:6px;width:100%">🪄 Editar la trampa paso a paso</button>
    ${el.trampaDestino ? '<button type="button" class="btn" id="elem-edit-trampa-destino" style="margin-top:6px;width:100%">🌀 Cambiar el destino del teleport</button>' : ''}
        ${el.disparada ? '<div class="tk-lapiz-ayuda" style="margin-top:6px">Disparada: la ven todos (para rearmarla, el botón de arriba).</div>' : ''}` : ''}
    ${tieneImagen && V ? `
      <label class="etiqueta">Imagen (arrastrar para mover, rueda del mouse para zoom)</label>
      <div class="elem-edit-visor" id="elem-edit-visor" style="width:${V.w}px;height:${V.h}px"><img id="elem-edit-img" src="${el.imagen}"></div>
      <input type="range" id="elem-edit-zoom" min="100" max="600" step="1" value="${Math.round(el.imgZoom * 100)}">
      <div class="fila" style="margin-top:0">
        <button type="button" class="btn" id="elem-edit-imagen-cambiar">Cambiar imagen</button>
        <button type="button" class="btn peligro" id="elem-edit-imagen-quitar">Quitar imagen</button>
      </div>
    ` : `<div class="fila" style="margin-top:0"><button type="button" class="btn" id="elem-edit-imagen-elegir">Elegir imagen de fondo</button></div>`}
    <div class="fila" style="justify-content:flex-end">
      <button type="button" class="btn" id="elem-edit-cancelar">Cancelar</button>
      <button type="button" class="btn primary" id="elem-edit-guardar">Guardar</button>
    </div>`;

  const vivo = cambios => { Object.assign(el, cambios); pedirDibujo(); };

  caja.querySelector('#elem-edit-x').onclick = () => cerrarEditorElemento(true);
  const reb = caja.querySelector('#elem-edit-rearmar');
  if(reb) reb.onclick = () => { cerrarEditorElemento(true); trampaRearmar(id); };
  caja.querySelector('#elem-edit-cancelar').onclick = () => cerrarEditorElemento(true);
  caja.querySelector('#elem-edit-guardar').onclick = () => {
    const conTurnos = el.venceMant !== null && el.venceMant !== undefined;
    // ⏳ Cómo cuenta (2026-11-28): solo si cambió (así, sin las reglas nuevas, lo demás se guarda igual). Un jugador que le pone turnos a lo suyo: sus turnos.
    const orig = editandoElemento.original, reloj = {};
    if((el.relojModo || '') !== (orig.relojModo || '') || (el.relojDe || '') !== (orig.relojDe || '')){
      reloj.relojModo = el.relojModo || firebase.firestore.FieldValue.delete();
      reloj.relojDe = el.relojDe || firebase.firestore.FieldValue.delete();
    }else if(!soyGM && conTurnos && !relojQuienDe(el)) Object.assign(reloj, relojAlCrear(el.turnos || 1));
    const tGuardar = Math.min(99, Math.round(num(el.turnos)) || 0);   // (una zona en su último paso no tiene `turnos`: no se le inventa uno)
    const cambios = {turnos: conTurnos && tGuardar > 0 ? tGuardar : firebase.firestore.FieldValue.delete(), venceMant: conTurnos ? el.venceMant : firebase.firestore.FieldValue.delete(),
      ...(el.fuego ? {fuegoDano: Math.max(1, Math.min(999, Math.round(num(el.fuegoDano)) || 5))} : {}),
      color: el.color, alfa: el.alfa, invisible: !!el.invisible, ...(el.solido ? {verEntero: !!el.verEntero} : {}), imagen: el.imagen, imgZoom: el.imgZoom, imgDX: el.imgDX, imgDY: el.imgDY,
      trampa: !!el.trampa, trampaNombre: String(el.trampaNombre || '').slice(0, 40), trampaDetalle: String(el.trampaDetalle || '').slice(0, 200), disparada: !!el.disparada, fuegoAmigo: !!el.fuegoAmigo,
      ...(el.trampa ? {trampaDano: trampaDanoValido(el.trampaDano) ? String(el.trampaDano).trim().slice(0, 12) : '', trampaIgnoraDef: !!el.trampaIgnoraDef, trampaDestino: String(el.trampaDestino || '').slice(0, 16), trampaEstado: String(el.trampaEstado || '').slice(0, 300),
        trampaDetectar: Math.max(1, Math.round(num(el.trampaDetectar)) || 6),
        trampaDejaZona: !!el.trampaDejaZona,
        ...(el.trampaDejaZona ? {zonaTurnos: Math.max(1, Math.round(num(el.zonaTurnos)) || 3), zonaEnMantenimiento: el.zonaEnMantenimiento !== false, zonaCadaPaso: !!el.zonaCadaPaso,
          ...(el.zonaResistStat ? {zonaResistStat: String(el.zonaResistStat).slice(0, 12), zonaResistValor: Math.round(num(el.zonaResistValor)) || 1} : {})} : {})} : {})};
    // 🏷 El nombre y la descripción: solo si cambiaron (así, sin las reglas nuevas, lo demás se guarda igual).
    const extra = {};
    if(formaConNombre(el) && ((el.formaNombre || '') !== (orig.formaNombre || '') || (el.formaDetalle || '') !== (orig.formaDetalle || ''))){
      const fn = String(el.formaNombre || '').trim().slice(0, 40), fd = String(el.formaDetalle || '').trim().slice(0, 600);
      extra.formaNombre = fn || firebase.firestore.FieldValue.delete();
      extra.formaDetalle = fd || firebase.firestore.FieldValue.delete();
    }
    editandoElemento = null;
    caja.hidden = true; caja.innerHTML = '';
    elementoGuardarConReloj(id, cambios, reloj, extra);
  };
  caja.querySelectorAll('[data-eled-color]').forEach(b => b.onclick = () => {
    vivo({color: b.dataset.eledColor});
    caja.querySelectorAll('[data-eled-color]').forEach(x => x.classList.toggle('elegido', x === b));
  });
  caja.querySelector('#elem-edit-alfa').oninput = e => vivo({alfa: num(e.target.value)});
  const inNombre = caja.querySelector('#elem-edit-nombre'), inDetalle = caja.querySelector('#elem-edit-detalle');
  if(inNombre) inNombre.oninput = () => { vivo({formaNombre: inNombre.value.slice(0, 40)}); if(typeof actualizarEtiquetaElemento === 'function') actualizarEtiquetaElemento(); };
  if(inDetalle) inDetalle.oninput = () => { vivo({formaDetalle: inDetalle.value.slice(0, 600)}); if(typeof actualizarEtiquetaElemento === 'function') actualizarEtiquetaElemento(); };
  const inFuego = caja.querySelector('#elem-edit-fuego');
  if(inFuego) inFuego.oninput = () => vivo({fuegoDano: Math.max(1, Math.min(999, Math.round(num(inFuego.value)) || 1))});
  // ⏳ La duración (2026-11-28): N turnos desde ahora (ZonaDetalle.turnosCambio, la misma cuenta que al colocarla); vacío o 0 = sin límite. Se ve en vivo
  // (el ⏳ del lienzo cambia o se va) y se guarda con Guardar.
  const inTurnos = caja.querySelector('#elem-edit-turnos');
  const turnosVivo = () => { const tc = ZonaDetalle.turnosCambio(inTurnos.value, mantenimientoNumero);
    vivo({...(tc || {turnos: 0, venceMant: null}), ...(tc && !soyGM && !relojQuienDe(el) ? relojAlCrear(tc.turnos) : {})});   // ⏳ un jugador: sus turnos
    const a = caja.querySelector('#elem-edit-turnos-ayuda'); if(a) a.textContent = elementoDuracionAyuda(el); };
  if(inTurnos) inTurnos.oninput = turnosVivo;
  const selReloj = caja.querySelector('#elem-edit-reloj-de');
  if(selReloj) selReloj.onchange = () => { vivo(relojDeCampos(selReloj.value)); turnosVivo(); };
  const sinLim = caja.querySelector('#elem-edit-sin-limite');
  if(sinLim && inTurnos) sinLim.onclick = () => { inTurnos.value = ''; turnosVivo(); };
  const chkInvisible = caja.querySelector('#elem-edit-invisible');
  if(chkInvisible) chkInvisible.onchange = () => vivo({invisible: chkInvisible.checked});
  const chkVerEntero = caja.querySelector('#elem-edit-ver-entero');
  if(chkVerEntero) chkVerEntero.onchange = () => { vivo({verEntero: chkVerEntero.checked}); nieblaFirma = ''; };
  const chkTrampa = caja.querySelector('#elem-edit-trampa');
  if(chkTrampa) chkTrampa.onchange = () => {
    vivo({trampa: chkTrampa.checked, disparada: false});
    renderEditorElemento();
    if(chkTrampa.checked && !String(el.trampaNombre || '').trim()) abrirAsistenteTrampaEditar(id, () => { vivo({trampa: false}); if(editandoElemento && editandoElemento.id === id) renderEditorElemento(); });
  };
  const trAsist = caja.querySelector('#elem-edit-trampa-asistente');
  if(trAsist) trAsist.onclick = () => abrirAsistenteTrampaEditar(id);
  const trDest = caja.querySelector('#elem-edit-trampa-destino');
  if(trDest) trDest.onclick = () => elegirDestino(h => { el.trampaDestino = h.col + ',' + h.fila; pedirDibujo(); if(editandoElemento && editandoElemento.id === id) renderEditorElemento(); toast('Destino marcado: tocá Guardar'); });
  // (El «Rearmar» de acá abajo solo cambiaba la vista previa: quedaba rearmada recién al tocar Guardar, y parecía que no hacía nada. 2026-12-02:
  // ahora es el botón de arriba, que la rearma y la guarda en el momento: trampaRearmar.)

  if(tieneImagen && V){
    const visor = caja.querySelector('#elem-edit-visor');
    const elImg = caja.querySelector('#elem-edit-img');
    const zoomInput = caja.querySelector('#elem-edit-zoom');
    const aplicarImg = () => {
      const escalaBase = Math.max(V.caja.w / img.naturalWidth, V.caja.h / img.naturalHeight);
      const dispEscala = escalaBase * el.imgZoom * V.dispScale;
      const iw = img.naturalWidth * dispEscala, ih = img.naturalHeight * dispEscala;
      const cx = V.w / 2 + el.imgDX * V.dispScale, cy = V.h / 2 + el.imgDY * V.dispScale;
      elImg.style.width = iw + 'px'; elImg.style.height = ih + 'px';
      elImg.style.transform = `translate(${cx - iw / 2}px, ${cy - ih / 2}px)`;
    };
    const clamp = () => {
      const escalaBase = Math.max(V.caja.w / img.naturalWidth, V.caja.h / img.naturalHeight);
      const escalaMundo = escalaBase * el.imgZoom;
      const iwMundo = img.naturalWidth * escalaMundo, ihMundo = img.naturalHeight * escalaMundo;
      const maxDX = Math.max(0, (iwMundo - V.caja.w) / 2), maxDY = Math.max(0, (ihMundo - V.caja.h) / 2);
      el.imgDX = Math.max(-maxDX, Math.min(maxDX, el.imgDX));
      el.imgDY = Math.max(-maxDY, Math.min(maxDY, el.imgDY));
    };
    aplicarImg();
    let arrastre = null;
    visor.addEventListener('pointerdown', e => {
      visor.setPointerCapture(e.pointerId);
      arrastre = {x: e.clientX, y: e.clientY, dx: el.imgDX, dy: el.imgDY};
    });
    visor.addEventListener('pointermove', e => {
      if(!arrastre) return;
      el.imgDX = arrastre.dx + (e.clientX - arrastre.x) / V.dispScale;
      el.imgDY = arrastre.dy + (e.clientY - arrastre.y) / V.dispScale;
      clamp(); aplicarImg(); pedirDibujo();
    });
    const soltar = () => { arrastre = null; };
    visor.addEventListener('pointerup', soltar);
    visor.addEventListener('pointercancel', soltar);
    const porZoom = nuevoZoom => {
      el.imgZoom = Math.max(1, Math.min(6, nuevoZoom));
      clamp(); aplicarImg(); pedirDibujo();
      zoomInput.value = Math.round(el.imgZoom * 100);
    };
    zoomInput.addEventListener('input', () => porZoom(zoomInput.value / 100));
    visor.addEventListener('wheel', e => {
      e.preventDefault();
      porZoom(el.imgZoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
    }, {passive: false});
    caja.querySelector('#elem-edit-imagen-quitar').onclick = () => {
      vivo({imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0});
      renderEditorElemento();
    };
    caja.querySelector('#elem-edit-imagen-cambiar').onclick = () => elegirImagenParaElemento(vivo);
  }else{
    caja.querySelector('#elem-edit-imagen-elegir').onclick = () => elegirImagenParaElemento(vivo);
  }
}

// Simplifica una línea a mano alzada (Douglas-Peucker): sacar puntos que
// no cambian casi nada el dibujo, tanto para que no pese como para limar
// el temblor del pulso. tolerancia en unidades del mapa.
function simplificarTrazo(puntos, tolerancia){
  if(puntos.length <= 2) return puntos;
  const distanciaSegmento = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const largo2 = dx * dx + dy * dy;
    if(!largo2) return Math.hypot(p.x - a.x, p.y - a.y);
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / largo2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  };
  const recursivo = (pts) => {
    if(pts.length <= 2) return pts;
    let peorD = 0, peorI = 0;
    for(let i = 1; i < pts.length - 1; i++){
      const d = distanciaSegmento(pts[i], pts[0], pts[pts.length - 1]);
      if(d > peorD){ peorD = d; peorI = i; }
    }
    if(peorD <= tolerancia) return [pts[0], pts[pts.length - 1]];
    const izq = recursivo(pts.slice(0, peorI + 1));
    const der = recursivo(pts.slice(peorI));
    return izq.slice(0, -1).concat(der);
  };
  return recursivo(puntos);
}

// Línea suave entre puntos ya simplificados: una curva cuadrática por los
// puntos medios, para que no se note el trazo "poligonal".
function trazarSuave(ctx2, puntos){
  if(puntos.length < 2){
    if(puntos.length === 1){ ctx2.moveTo(puntos[0].x, puntos[0].y); ctx2.lineTo(puntos[0].x, puntos[0].y); }
    return;
  }
  ctx2.moveTo(puntos[0].x, puntos[0].y);
  if(puntos.length === 2){ ctx2.lineTo(puntos[1].x, puntos[1].y); return; }
  for(let i = 1; i < puntos.length - 1; i++){
    const p = puntos[i], sig = puntos[i + 1];
    const mx = (p.x + sig.x) / 2, my = (p.y + sig.y) / 2;
    ctx2.quadraticCurveTo(p.x, p.y, mx, my);
  }
  ctx2.lineTo(puntos[puntos.length - 1].x, puntos[puntos.length - 1].y);
}

function escucharTrazos(){
  let primeraVez = true;
  cortarTrazosListener = coleccionTrazos().onSnapshot(snap => {
    snap.docChanges().forEach(ch => {
      if(ch.type === 'removed'){ trazos.delete(ch.doc.id); if(trazoSeleccionado === ch.doc.id) trazoSeleccionado = null; return; }
      const d = ch.doc.data({serverTimestamps: 'estimate'});
      const puntosCrudos = Array.isArray(d.puntos) ? d.puntos : [];
      const puntos = [];
      const celdas = [];
      const esHex = d.hex === true;
      for(let i = 0; i + 1 < puntosCrudos.length; i += 2){
        if(esHex) celdas.push({col: Math.round(num(puntosCrudos[i])), fila: Math.round(num(puntosCrudos[i + 1]))});
        else puntos.push({x: num(puntosCrudos[i]), y: num(puntosCrudos[i + 1])});
      }
      trazos.set(ch.doc.id, {
        puntos,
        hex: esHex,
        celdas,
        origen: {x: num(d.origen && d.origen.x), y: num(d.origen && d.origen.y)},
        rotacion: num(d.rotacion),
        color: /^#[0-9a-fA-F]{6}$/.test(d.color || '') ? d.color : '#E0A458',
        grosor: num(d.grosor) || 4,
        permanente: d.permanente === true,
        recto: d.recto === true,   // 📐 en rectas: sin suavizar (js/34)
        colision: d.colision === true,   // 🧱 pared de línea fina (js/34)
        fijado: d.fijado === true,   // 📌 fijado: no se mueve ni se rota (js/34)
        transparente: d.transparente === true,   // ◌ sin relleno (js/34)
        veTraves: d.veTraves === true,   // 👁 una pared que deja ver (js/34)
        sinRelleno: d.sinRelleno === true,   // ◻ solo la línea, el relleno transparente (js/34)
        disparoTraves: d.disparoTraves === true,   // 🏹 una pared que deja ver y deja disparar (js/34)
        cerrada: d.cerrada !== undefined ? d.cerrada === true : (!esHex && puntos.length >= 4 && Math.hypot(puntos[0].x - puntos[puntos.length - 1].x, puntos[0].y - puntos[puntos.length - 1].y) < 1),   // ⭕ (uno viejo que termina donde empezó, también)
        duenoUid: d.duenoUid,
        creadoMs: d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now(),
      });
      // Temporal (estela): se borra sola a los pocos segundos, para todos
      // (cualquiera que la vea programa el borrado; si el que la dibujó se
      // fue, no queda huérfana).
      if(d.permanente !== true){
        const restan = TRAZO_MS - (Date.now() - (d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now()));
        setTimeout(() => { coleccionTrazos().doc(ch.doc.id).delete().catch(() => {}); }, Math.max(0, restan));
      }
    });
    pedirDibujo();
  }, err => console.error('Error escuchando los trazos:', err));
}

// Guarda un trazo nuevo ya simplificado, relativo a su propio centro (para
// poder moverlo/rotarlo entero después si es permanente).
// `opc`: {recto (en rectas: los puntos tal cual, sin simplificar), colision (pared, solo el GM)} — js/34.
async function guardarTrazo(puntosMundo, permanente, opc){
  if(!fbUsuario || puntosMundo.length < 2) return;
  opc = opc || {};
  const tolerancia = 2.5 / vista.zoom;
  const suaves = opc.recto ? puntosMundo.slice(0, 200) : simplificarTrazo(puntosMundo, tolerancia);
  const xs = suaves.map(p => p.x), ys = suaves.map(p => p.y);
  const origen = {x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2};
  const puntos = [];
  suaves.forEach(p => { puntos.push(p.x - origen.x, p.y - origen.y); });
  try{
    const ref = await coleccionTrazos().add({
      puntos, origen, rotacion: 0, color: lapizColor, grosor: 4, permanente: !!permanente,
      ...(opc.recto ? {recto: true} : {}), ...(opc.colision && soyGM ? {colision: true, fijado: true} : {}),   // una pared nace fijada (📌, 2026-10-14)
      ...(opc.cerrada && suaves.length >= 3 ? {cerrada: true} : {}),
      ...(typeof lapizCamposExtra === 'function' ? lapizCamposExtra(!!opc.cerrada && suaves.length >= 3, !!(opc.colision && soyGM)) : {}),   // ✏ solo la línea, fijado, deja ver / disparar (js/181)
      ...(lapizTransparente ? {transparente: true} : {}),   // ◌ elegido «Transparente» en la paleta (js/01): sin color ni relleno (js/34)   // ⭕ el final se une con el principio (js/34); 2026-10-22: esta línea estaba adentro del comentario de arriba y la figura nunca nacía cerrada
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    if(permanente && typeof deshacerRegistrar === 'function') deshacerRegistrar({tipo: 'trazo', ruta: ref.path, pared: !!(opc.colision && soyGM)});   // ✏ Ctrl+Z lo borra (2026-12-17, dueño)
  }catch(err){
    console.error('No se pudo guardar el trazo:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo dibujar');
  }
}

// Marcador de trayectoria por casilleros: las casillas van en `puntos`
// como [col,fila,col,fila,…] con `hex: true` (atado a la grilla, sin
// origen ni rotación).
async function guardarTrazoHex(celdas, permanente, opc){
  if(!fbUsuario || !celdas.length) return;
  const puntos = [];
  celdas.slice(0, RUTA_MAX_CELDAS).forEach(c => puntos.push(c.col, c.fila));
  try{
    const ref = await coleccionTrazos().add({
      puntos, hex: true, origen: {x: 0, y: 0}, rotacion: 0, color: (opc && opc.color) || lapizColor, grosor: (opc && opc.grosor) || 4, permanente: !!permanente,
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    if(permanente && typeof deshacerRegistrar === 'function') deshacerRegistrar({tipo: 'trazo', ruta: ref.path});   // ✏ Ctrl+Z lo borra (2026-12-17, dueño)
  }catch(err){
    console.error('No se pudo guardar el marcador:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo dibujar');
  }
}

async function moverTrazo(id, cambios){
  try{ await coleccionTrazos().doc(id).update(cambios); }
  catch(err){ console.error('No se pudo mover el trazo:', err); toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo mover el dibujo'); }
}

async function borrarTrazo(id){
  try{ await coleccionTrazos().doc(id).delete(); }
  catch(err){ console.error('No se pudo borrar el trazo:', err); toast('No se pudo borrar el dibujo'); }
}

// El trazo más cercano al punto (dentro de un margen), el de más arriba
// primero. Solo entre los permanentes: los temporales no se manipulan.
// Dónde va el handle para rotar el trazo seleccionado: a una distancia
// fija de su centro, en la dirección que ya tiene (0° = abajo, sentido
// horario — mismo criterio que el handle de rotación de los tokens).
function trazoManijaMundo(t){
  const rad = t.rotacion * Math.PI / 180;
  const r = HEX * 0.9;
  return {x: t.origen.x - r * Math.sin(rad), y: t.origen.y + r * Math.cos(rad)};
}

// Casilleros de una "flor": el centro y los que están a R pasos o menos.
function celdasFlor(R){
  const res = [];
  for(let dq = -R; dq <= R; dq++){
    for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++) res.push({dq, dr});
  }
  return res;
}
// Línea recta de N casilleros (contando el origen) en la dirección más
// cercana a "hacia" (offset cubo aproximado, no hace falta que sea exacto).
function celdasLinea(hacia, N){
  let mejor = 0, mejorD = Infinity;
  VECINO_LADO.forEach(([dq, dr], i) => {
    const d = Math.hypot(hacia.dq - dq, hacia.dr - dr);
    if(d < mejorD){ mejorD = d; mejor = i; }
  });
  const [pq, pr] = VECINO_LADO[mejor];
  const res = [];
  for(let i = 0; i < N; i++) res.push({dq: pq * i, dr: pr * i});
  return res;
}

function trazoEn(x, y){
  const margen = 8 / vista.zoom;
  const distanciaSegmento = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay;
    const largo2 = dx * dx + dy * dy;
    if(!largo2) return Math.hypot(px - ax, py - ay);
    let t = ((px - ax) * dx + (py - ay) * dy) / largo2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };
  const lista = [...trazos.entries()].filter(([, t]) => t.permanente).reverse();
  for(const [id, t] of lista){
    if(t.hex){
      const casilla = mundoAHex(x, y);
      if(t.celdas.some(c => mismoHex(c, casilla))) return id;
      continue;
    }
    const ang = -t.rotacion * Math.PI / 180;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    // Al punto, en el sistema propio del trazo (deshace traslación + rotación).
    const lx = (x - t.origen.x) * cos - (y - t.origen.y) * sin;
    const ly = (x - t.origen.x) * sin + (y - t.origen.y) * cos;
    for(let i = 0; i + 1 < t.puntos.length; i++){
      if(distanciaSegmento(lx, ly, t.puntos[i].x, t.puntos[i].y, t.puntos[i + 1].x, t.puntos[i + 1].y) <= margen + t.grosor / 2){
        return id;
      }
    }
  }
  return null;
}

// La ruta viaja con el movimiento como [col, fila, col, fila…] para que
// los demás vean la estela unos segundos.
/* Embestida (piernas, 2026-10-06): el último recorrido de cada token en este turno (de Mantenimiento a Mantenimiento), para ver si llegó al rival en
   línea recta (js/13, embestidaDe). Solo en esta pantalla: la que mueve al token es la que después lo hace atacar. */
const embestidaRutas = new Map();   // tokenId → {clave: 'id@mantenimiento', celdas}
// Paso fantasma (anillo, 2026-10-06): cuántos casilleros se movió cada token en esta ronda (de Mantenimiento a Mantenimiento).
// Desde 2026-10-11 también los de los demás (los cuenta el listener de los tokens, js/09) y las dos últimas rondas: «Blanco en movimiento» de los arcos
// mira lo que se movió el blanco en su último turno completo (dueño: «no la ronda, sino el último turno completo del personaje»).
const casillerosRonda = new Map();   // tokenId → {ronda: casilleros}
// La ronda: la del orden de turnos si hay (la misma con la que se sabe quién ya jugó; el Mantenimiento llega un instante después); si no, el Mantenimiento.
const rondaDeCasilleros = () => (iniciativa.orden || []).length ? 'i' + Math.round(num(iniciativa.ronda)) : 'm' + Math.round(num(mantenimientoNumero));
const rondaAnterior = r => r[0] + (Number(r.slice(1)) - 1);
/* 👻 Paso fantasma (anillo; dueño, 2026-11-09: «una vez por ronda… siempre que dé tres pasos consecutivos, obtiene +3 a la evasión para su siguiente
   tirada… si empieza su turno con este +3 activo, se desactiva… es una ronda completa desde su turno hasta su siguiente turno»).
   - Pasos consecutivos (dueño, 2026-11-09: «si da 1 paso y después 2, pero sin hacer otra acción en el medio, sí suma el bono») = 3 casillas o más
     caminadas (o corridas con la Carga o el Takle) sin otra acción en el medio, aunque sean varios movimientos: 1 + 2 suman 3. La cuenta (`cadena`) se
     corta con cualquier otra acción suya (una tirada suya en la Mesa: atacar, una habilidad, Parry, Bloqueo, consumir…; su Evasión no, porque esquivar
     no es elegir hacer algo) y con un desplazamiento sin camino (el Salto, el Dash, un empujón, el Mover libre del GM): el Salto y el Dash no suman y
     además cortan la cadena, porque son una acción.
   - Se activa una sola vez por «ventana»: desde que empieza su turno hasta que empieza el siguiente (con orden de turnos; sin orden, el Mantenimiento).
   - El bono sirve para su próxima tirada de Evasión; si no lo usó y empieza su turno, se vence. No se acumula (moverse 6 da lo mismo).
   La ventana se deduce del orden de turnos, que ven todas las pantallas: su turno ya empezó en esta ronda si está en `actuaron` o `empezados`, o si es
   el turno de ahora o uno anterior. */
/* 🗄 Guardado en la partida (dueño, 2026-11-09: «guardamos la cuenta del paso fantasma»): el estado vive en el token (`pf` = {v: ventana, c: pasos
   seguidos, l: listo, d: ya se activó en esta ventana}), así todas las pantallas ven lo mismo, se gasta una sola vez y sobrevive a recargar la página.
   - Escribe solo quien tiene que hacerlo: los pasos, la pantalla que mueve al token (no las que ven la ruta llegar); el gasto, la que tira la Evasión
     (en una transacción: si otra pantalla ya lo gastó, no se gasta dos veces y avisa); el corte de la cadena, la pantalla del dueño del token (el GM
     para sus creeps y los personajes que maneja), solo si la cadena no estaba en 0.
   - El vencimiento no se escribe: la ventana (`v`) se deduce del orden de turnos, y un `pf` de otra ventana cuenta como vacío.
   - Sin las reglas nuevas de Firestore (el campo `pf`), la escritura falla y queda como antes: la cuenta de esta pantalla (aviso una vez en la consola).
   `pasoFantasmaEstado` es la copia local (lo que llegó del token, o lo que esta pantalla acaba de escribir). */
const pasoFantasmaEstado = new Map();   // tokenId → {v: ventana, c: cadena, l: listo, d: disparado}
let pasoFantasmaSinReglas = false;
function pasoFantasmaVentana(id){
  const orden = iniciativa.orden || [], i = orden.findIndex(o => o && o.id === id);
  if(!orden.length || i < 0) return 'm' + Math.round(num(mantenimientoNumero));
  const r = Math.round(num(iniciativa.ronda));
  const empezo = (iniciativa.actuaron || []).includes(id) || (iniciativa.empezados || []).includes(id) || i <= num(iniciativa.turno);
  return 'i' + (empezo ? r : r - 1);
}
// Un `pf` (del token o local) llevado a la ventana de ahora: si es de otra ventana, empezó su turno y lo que no usó se vence.
function pasoFantasmaNormal(pf, v){
  return pf && typeof pf === 'object' && pf.v === v ? {v, c: Math.max(0, Math.round(num(pf.c))), l: pf.l === true, d: pf.d === true} : {v, c: 0, l: false, d: false};
}
function pasoFantasmaDe(id){
  const v = pasoFantasmaVentana(id), e = pasoFantasmaNormal(pasoFantasmaEstado.get(id), v);
  pasoFantasmaEstado.set(id, e);
  return e;
}
// Lo que llega del token (js/09): pasa a ser la copia local.
function pasoFantasmaRemoto(id, pf){ if(pf && typeof pf === 'object') pasoFantasmaEstado.set(id, {v: String(pf.v || ''), c: num(pf.c), l: pf.l === true, d: pf.d === true}); }
// Las reglas, como funciones puras (también las usa la prueba automática): → el estado nuevo, o null si no cambia.
const pasoFantasmaReglas = {
  movio: (e, pasos) => { const c = e.c + Math.max(0, Math.round(num(pasos))); return !e.d && c >= 3 ? {...e, c, l: true, d: true} : {...e, c}; },
  cortar: e => e.c > 0 ? {...e, c: 0} : null,
  gastar: e => e.l ? {...e, l: false} : null,
};
window.pasoFantasmaReglas = pasoFantasmaReglas;
// Aplica una regla: ya en esta pantalla, y en el token con una transacción (lee lo último guardado, aplica, escribe). → lo que devolvió la transacción
// (true si la regla cambió algo en lo guardado), o lo local si no se pudo guardar.
async function pasoFantasmaAplicar(id, regla, ...args){
  const v = pasoFantasmaVentana(id), local = pasoFantasmaReglas[regla](pasoFantasmaDe(id), ...args);
  if(local) pasoFantasmaEstado.set(id, local);
  if(pasoFantasmaSinReglas || typeof fbDb === 'undefined' || !tokens.has(id)) return !!local;
  const ref = coleccionTokens().doc(id);
  try{
    return await fbDb.runTransaction(async tx => {
      const s = await tx.get(ref);
      if(!s.exists) return false;
      const nuevo = pasoFantasmaReglas[regla](pasoFantasmaNormal(s.data().pf, v), ...args);
      if(!nuevo) return false;
      tx.update(ref, {pf: nuevo});
      return true;
    });
  }catch(err){
    if(err && err.code === 'permission-denied'){ pasoFantasmaSinReglas = true; console.warn('👻 Paso fantasma: faltan las reglas de Firestore del campo «pf» (se cuenta solo en esta pantalla).'); }
    else console.error('👻 Paso fantasma: no se pudo guardar', err);
    return !!local;
  }
}
function pasoFantasmaMovio(id, pasos){ pasoFantasmaAplicar(id, 'movio', pasos); }
// Otra acción del token (o un desplazamiento sin camino): se corta la cadena de pasos seguidos (lo ya ganado, `l`, no se toca).
// El corte lo guarda solo la pantalla del dueño del token (el GM para sus creeps y los personajes que maneja): así no llega tarde desde otra pantalla
// y le borra pasos nuevos. Las demás lo cortan en su copia y esperan lo guardado.
function pasoFantasmaCortar(id){
  const e = pasoFantasmaDe(id);
  if(!(e.c > 0)) return;
  const t = tokens.get(id);
  if(t && typeof fbUsuario !== 'undefined' && fbUsuario && t.duenoUid === fbUsuario.uid) pasoFantasmaAplicar(id, 'cortar');
  else pasoFantasmaEstado.set(id, {...e, c: 0});
}
window.mapaPasoFantasmaCortar = pasoFantasmaCortar;
window.mapaPasoFantasma = id => pasoFantasmaDe(id).l;
// Se tiró la Evasión con el +3: se gasta. Si otra pantalla ya lo había gastado (lo guardado ya no estaba listo), avisa: esta tirada lo sumó de más.
window.mapaPasoFantasmaGastar = async id => {
  const ok = await pasoFantasmaAplicar(id, 'gastar');
  if(!ok && !pasoFantasmaSinReglas){
    const t = tokens.get(id), nom = t ? nombreDe(t) : 'Alguien';
    if(typeof mesaLinea === 'function') mesaLinea(`👻 ${nom}: el +3 del Paso fantasma ya se había gastado en otra pantalla; esta Evasión lo sumó de más (restale 3).`, 'alerta');
  }
  return ok;
};
// `ajeno`: la ruta la trajo otra pantalla (js/09): suma a «Blanco en movimiento», pero el Paso fantasma ya lo guardó la pantalla que movió.
function contarCasilleros(id, pasos, ajeno){
  if(!(pasos > 0)) return;
  if(!ajeno) pasoFantasmaMovio(id, pasos);
  const r = rondaDeCasilleros(), m = casillerosRonda.get(id) || {}, nuevo = {[r]: (m[r] || 0) + pasos};
  if(m[rondaAnterior(r)]) nuevo[rondaAnterior(r)] = m[rondaAnterior(r)];
  casillerosRonda.set(id, nuevo);
}
window.mapaCasillerosRonda = id => (casillerosRonda.get(id) || {})[rondaDeCasilleros()] || 0;
// Su último turno completo: si ya jugó en esta ronda, lo de esta ronda; si todavía no (o es su turno ahora), lo de la ronda anterior.
window.mapaCasillerosUltimoTurno = id => {
  const r = rondaDeCasilleros(), i = (iniciativa.orden || []).findIndex(o => o.id === id);
  const jugo = i >= 0 && ((iniciativa.actuaron || []).includes(id) || i < num(iniciativa.turno));
  return (casillerosRonda.get(id) || {})[jugo ? r : rondaAnterior(r)] || 0;
};
// `vista` (🚶 js/157): la línea que se sigue viendo mientras camina (todo lo que se marcó, aunque una trampa lo corte antes)
async function moverToken(id, col, fila, celdas, levita, vista, freno){   // `freno` (💢 js/157): la casilla que seguía, si algo lo cortó
  if(celdas && celdas.length > 1) embestidaRutas.set(id, {clave: `${id}@${Math.round(num(mantenimientoNumero))}`, celdas: celdas.map(c => ({col: c.col, fila: c.fila}))});
  if(celdas && celdas.length > 1) contarCasilleros(id, celdas.length - 1);
  const t = tokens.get(id);
  if(!t) return;
  if(t.tipo === 'creep' && !soyGM && controloCreepYo(t.fichaId)) return controlMover(id, col, fila, celdas, levita);   // 🧠 lo mueve la pantalla del GM (js/164)
  giroLibre.clear();   // moverse es una acción: cierra los giros gratis de antes (el de este se abre al guardar)
  // Se mueve ya en pantalla; si Firebase lo rechaza, vuelve solo a su lugar.
  t.col = col; t.fila = fila;
  const ruta = (celdas || []).slice(-RUTA_MAX_CELDAS).flatMap(c => [c.col, c.fila]);
  if(celdas && celdas.length > 1){
    t.rutaJson = JSON.stringify(ruta);
    estelas.set(id, {celdas: (vista && vista.length > celdas.length && !mapaMenosAnim() ? vista : celdas).slice(), hasta: Date.now() + ESTELA_MS, camino: typeof caminataEmpezar === 'function' && !mapaMenosAnim()});
    if(typeof caminataEmpezar === 'function') caminataEmpezar(id, celdas, freno);   // 🚶 camina el recorrido (js/157)
  }
  if(typeof aguaPasos === 'function') aguaPasos(id, celdas && celdas.length > 1 ? celdas : [{col, fila}]);   // 💧 ondas en el agua (js/50)
  // Al caminar, el token queda mirando hacia donde fue (el último paso); girar
  // a otro lado cuesta No2 (ver el handle ↻ del HUD).
  let rot;
  if(celdas && celdas.length > 1){
    const pa = hexCentro(celdas[celdas.length - 2].col, celdas[celdas.length - 2].fila);
    const pb = hexCentro(celdas[celdas.length - 1].col, celdas[celdas.length - 1].fila);
    rot = (((Math.round(Math.atan2(-(pb.x - pa.x), pb.y - pa.y) * 180 / Math.PI / 60) * 60) % 360) + 360) % 360;
    if(rot === num(t.rotacion || 0)) rot = undefined; else t.rotacion = rot;
  }
  const conRot = rot === undefined ? {} : {rotacion: rot};
  // (🔥 el terreno incendiado va por las zonas desde el 2026-11-25, P295: es de piso y aire, así que también quema levitando — zonaRevisarEntrada)
  renderPanel();
  pedirDibujo();
  const doc = coleccionTokens().doc(id);
  // 🕳 Bajo tierra (js/46, 2026-10-27): lo que recorre queda como la estela del túnel, a la vista de todos.
  const conTunel = typeof tunelTrasMover === 'function' ? tunelTrasMover(t, celdas) : null;
  try{
    const datosMov = {...(ruta.length > 2 ? {col, fila, ruta, ...conRot} : {col, fila, ...conRot}), ...(conTunel ? {tunel: conTunel} : {})};
    if(ruta.length > 2 && typeof caminataFrenoDato === 'function'){ const fd = caminataFrenoDato(t, freno); if(fd) datosMov.freno = fd; }   // 💢 el amago, para las otras pantallas (js/157)
    await (typeof caminataGuardar === 'function' ? caminataGuardar(doc, datosMov) : doc.update(datosMov));
    if(typeof estelaHeladaTrasMover === 'function') estelaHeladaTrasMover(id, celdas, num(levita));   // ❄ la Estela helada: el hielo que deja al caminar (js/171)
    sigiloPublicarAvisos(id);
    percepcionPublicarAvisos(id);
    abrirGiroLibre(id, celdas);
    if(typeof mosqZonaSeguir === 'function') mosqZonaSeguir(id, col, fila, null, celdas);   // 🦟 la zona de la Nube de mosquitos va con ella (js/152)
    if(typeof caminataEspera === 'function') await caminataEspera(id);   // 🚶 lo de la casilla de llegada, recién cuando llega (js/157)
    zonaRevisarEntrada(id, celdas, num(levita));   // las zonas del piso no tocan lo levitado; las del aire, sí (2026-10-07)
    if(typeof aceleradorRevisar === 'function') aceleradorRevisar(id, celdas);   // ⏩ (js/40)
    if(typeof townPortalRevisar === 'function') townPortalRevisar(id, celdas);   // 🌀 (js/84)
    if(typeof auraRevisar === 'function') auraRevisar();   // 💀 el aura de la Calavera (js/52)
    if(typeof dodgeTrasMover === 'function') dodgeTrasMover(id);   // 🏃 el dodge roll de un área: se revisa solo al moverse (js/13)
  }catch(err){
    // Reglas de Firestore sin publicar todavía (no conocen "ruta"): se mueve
    // igual, solo que los demás no ven la estela.
    if(err.code === 'permission-denied' && (ruta.length > 2 || conTunel)){   // (🕳 la estela de un jugador bajo tierra: hasta pegar las reglas del 2026-10-28)
      try{ await doc.update({col, fila, ...conRot}); sigiloPublicarAvisos(id); percepcionPublicarAvisos(id); abrirGiroLibre(id, celdas); zonaRevisarEntrada(id, celdas, num(levita)); if(typeof aceleradorRevisar === 'function') aceleradorRevisar(id, celdas); if(typeof townPortalRevisar === 'function') townPortalRevisar(id, celdas); return; }catch(e){ err = e; }
    }
    sigiloAvisosPendientes.delete(id);
    percepcionAvisosPendientes.delete(id);
    console.error('No se pudo mover el token:', err);
    toast(err.code === 'permission-denied' ? 'No podés mover ese token' : 'No se pudo mover el token');
  }
}

// En combate, después de moverse el token puede elegir hacia dónde queda
// mirando sin gastar No2 (con el handle ↻ del HUD); ese primer giro es gratis y
// cada giro que siga cuesta. Pasa por token y se acaba con el próximo Mantenimiento.
// Cualquier otra acción (propia o ajena) se toma como que decidió no girar: se cierra.
function cerrarGirosLibres(exceptoId){
  [...giroLibre].forEach(id => { if(id !== exceptoId) giroLibre.delete(id); });
}
// Llega una tirada nueva a la Mesa (comun/mesa.js): un ataque, una habilidad, una tirada
// cualquiera cuenta como acción; los avisos del sistema (sigilo, alerta, turno) no.
function mesaAlAccionNueva(docs){
  const sistema = ['recordatorio', 'alerta', 'alerta-roja', 'mantenimiento', 'reporte'];
  if(docs.some(d => !sistema.includes(d.data().desde))) giroLibre.clear();
  // 👻 Paso fantasma: una tirada suya que no sea su Evasión es otra acción: se corta su cadena de pasos seguidos.
  docs.forEach(d => {
    const x = d.data() || {};
    if(sistema.includes(x.desde) || !x.quien || /evasi|esquiv/i.test(String(x.origen || ''))) return;   // (2026-11-09, cola 25: la tirada de las Acciones dice «Esquivar (Eva)»)
    tokens.forEach((t, id) => { if(nombreDe(t) === x.quien || t.nombre === x.quien) pasoFantasmaCortar(id); });
  });
}
function abrirGiroLibre(id, celdas){
  // Desde 2026-09-24 girar no cuesta No2 (COSTO_GIRO_NO2 = 0): ya no hace falta abrir un "giro gratis" después de moverse.
  if(COSTO_GIRO_NO2 <= 0) return;
  if(modoMapa !== 'combate' || !celdas || celdas.length < 2) return;
  giroLibre.add(id);
  const t = tokens.get(id);
  if(t && seleccion === id) toast('Elegí hacia dónde mirás con el ↻: el primer giro después de moverte es gratis.');
}

// Mover libre: solo la casilla nueva. Se borra la ruta guardada para que
// nadie vea estela. Desde el 2026-12-16 el modo se apaga solo al mover
// (también lo apagan el mismo botón, Esc o cambiar de selección).
async function moverTokenLibre(id, col, fila){
  const t = tokens.get(id);
  if(!t){ moverLibre = null; lienzo.style.cursor = 'default'; return; }
  lienzo.style.cursor = 'crosshair';
  if(t.col === col && t.fila === fila){ pedirDibujo(); return; }
  // 🦶 Una vez movido, el modo se apaga solo (dueño, 2026-12-16: «al soltar el token después de arrastrarlo, o al clickear en el hex de destino y
  // se mueva, se desactive el modo»); antes quedaba prendido hasta Esc, clic derecho o el mismo botón. Para otro movimiento: M otra vez.
  if(moverLibre === id){ moverLibre = null; lienzo.style.cursor = 'default'; }
  const antes = {col: t.col, fila: t.fila, rutaJson: t.rutaJson};
  const seq0 = nieblaSeq, pend0 = new Set(nieblaPendientes);
  t.col = col; t.fila = fila; t.rutaJson = '[]';
  estelas.delete(id);
  if(typeof aguaPasos === 'function') aguaPasos(id, [{col, fila}]);   // 💧 ondas en el agua (js/50)
  renderPanel();
  pedirDibujo();
  try{
    await coleccionTokens().doc(id).update({col, fila, ruta: firebase.firestore.FieldValue.delete()});
    deshacerRegistrar({tipo: 'libre', id, fichaId: t.fichaId, esCreep: t.tipo === 'creep', costo: 0, col: antes.col, fila: antes.fila, seq0, pend0});
  }catch(err){
    console.error('No se pudo mover el token:', err);
    Object.assign(t, antes);
    visibles.delete(id);
    pedirDibujo();
    toast(err.code === 'permission-denied'
      ? (soyGM && t.tipo === 'pj' ? 'No se pudo: faltan publicar las reglas nuevas de Firebase' : 'No podés mover ese token')
      : 'No se pudo mover el token');
  }
}

