// js/13-tokens-portal-duelo.js — tramo 13 de 14 del script de mapa.html (paso 5, nivel A: mismo código, en el mismo orden): botón de tokens, portal, zonas de habilidad, duelo, hechizos de área, dodge, muerte.
/* ---------- 👥 Personajes y tokens: botón del borde izquierdo (antes 🎭; desde el 2026-11-22 el panel de abajo, renderTokensMenu) ----------
   Los dos «Traer» del GM («👥 Poner a todos los que faltan…» y «👹 Traer creeps…»)
   abren una lista para marcar cuáles (dueño, 2026-10-30: «hay jugadores que a veces están y a veces no… que te aparezca una planilla y
   selecciones este, este y este»): los jugadores de la partida; los creeps de este mapa, de la Reserva y de los otros mapas (los que vienen
   de otro lado se mudan acá, como piedritas: no se duplican — comun/creeps-mapas.js). Los tokens salen en fila, en el centro de lo que se
   ve, saltean los que ya están, y los de creeps nacen ocultos (comun/tokens-auto.js). */
// Los creeps (públicos) que están en ese mapa: [[id, creep]].
function creepsDelMapa(mapaId){
  const ids = new Set([...mapasLista.keys(), MAPA_PRINCIPAL]);
  return [...creepsPub.entries()].filter(([, c]) => CreepsMapas.mapaDe(c, ids) === mapaId);
}
async function traerCreepsDelMapa(mapaId){
  mapaId = mapaId || mapaMostrado;
  const lista = creepsDelMapa(mapaId).map(([id, c]) => ({nombre: c.nombre, color: c.color, tipo: 'creep', fichaId: id, oculto: true}));
  if(!lista.length){ toast(`«${nombreMapa(mapaId)}» no tiene creeps: ubicalos desde GM Tools («🗺 Mover a…»)`); return; }
  try{
    const r = await TokensAuto.crear(lista, {mapaId, ...(mapaId === mapaMostrado ? {centro: centroDeLaVista()} : {})});
    toast(r.creados ? `👹 ${r.creados} token(s) de creeps en «${nombreMapa(mapaId)}», ocultos a los jugadores${r.salteados ? ` · ${r.salteados} ya estaban` : ''}` : `Todos los creeps de «${nombreMapa(mapaId)}» ya tienen su token`);
  }catch(err){
    console.error('No se pudieron traer los tokens de creeps:', err);
    toast('No se pudieron crear los tokens' + (err.code === 'permission-denied' ? ' (sin permiso)' : ''));
  }
}
// Un token de un creep apareció en este mapa (creado a mano o vinculado): el creep pasa a este mapa y su token se va de los demás,
// como una piedrita (comun/creeps-mapas.js). Solo el GM.
async function creepLlegoAlMapa(creepId){
  const c = creepsPub.get(creepId);
  if(!soyGM || !c || c.mapa === mapaMostrado) return;
  try{
    await modificarCreep(creepId, sc => { sc.mapa = mapaMostrado; });
    const r = await CreepsMapas.mudarTokens({id: creepId, nombre: c.nombre, color: c.color}, mapaMostrado);
    toast(`🗺 ${c.nombre} pasó a «${nombreMapa(mapaMostrado)}»${r.borrados ? ' (su token se fue del otro mapa)' : ''}`);
    creepsOfrecerReset([creepId]);   // ↺ si ya peleó (js/101)
  }catch(err){ console.error('No se pudo mudar el creep a este mapa:', err); }
}
// Los creeps para traer, marcados: los de este mapa, los de la Reserva y los de cada otro mapa (con o sin token acá).
async function traerCreepsElegidos(){
  const ids = new Set([...mapasLista.keys(), MAPA_PRINCIPAL]);
  const conToken = new Set([...tokens.values()].filter(t => t.tipo === 'creep' && t.fichaId).map(t => t.fichaId));
  const porMapa = new Map();
  // (el que ya tiene su token acá va en «En este mapa», aunque figure en la Reserva: los de antes de los mapas)
  [...creepsPub.entries()].forEach(([id, c]) => { const m = conToken.has(id) ? mapaMostrado : CreepsMapas.mapaDe(c, ids); if(!porMapa.has(m)) porMapa.set(m, []); porMapa.get(m).push([id, c]); });
  const fila = ([id, c], desde) => {
    const ya = desde === mapaMostrado && conToken.has(id), muerto = !!(c.resumen && c.resumen.muerto);
    return {valor: id, texto: `${c.nombre || 'Creep'}${muerto ? ' 💀' : ''}`, fijo: ya,
      detalle: ya ? 'ya tiene su token en este mapa' : desde === mapaMostrado ? '' : desde === CreepsMapas.RESERVA ? 'se muda de la Reserva a este mapa' : `se muda de «${nombreMapa(desde)}» (su token se va de allá)`};
  };
  const orden = l => l.sort((a, b) => String(a[1].nombre || '').localeCompare(String(b[1].nombre || ''), 'es'));
  const grupos = [
    {titulo: `En este mapa («${nombreMapa(mapaMostrado)}»)`, items: orden(porMapa.get(mapaMostrado) || []).map(x => fila(x, mapaMostrado))},
    {titulo: 'En la Reserva', items: orden(porMapa.get(CreepsMapas.RESERVA) || []).map(x => fila(x, CreepsMapas.RESERVA))},
    ...CreepsMapas.ordenar(mapasLista).filter(m => m.id !== mapaMostrado && (porMapa.get(m.id) || []).length)
      .map(m => ({titulo: `En «${m.nombre}»`, items: orden(porMapa.get(m.id)).map(x => fila(x, m.id))})),
  ];
  const elegidos = await Confirmar.marcar('Marcá los creeps que traés a este mapa. Salen ocultos, en fila, en el centro de lo que ves. Los de la Reserva o de otro mapa se mudan acá (no se duplican).',
    {titulo: 'Traer creeps', icono: '👹', grupos, si: 'Traer tokens ({n})', vacio: 'La partida todavía no tiene creeps: crealos en GM Tools.'});
  if(!elegidos || !elegidos.length) return;
  const destino = mapaMostrado;
  try{
    let mudados = 0;
    const llegaron = [];
    for(const id of elegidos){
      const c = creepsPub.get(id);
      if(!c || CreepsMapas.mapaDe(c, ids) === destino) continue;
      await modificarCreep(id, sc => { sc.mapa = destino; return true; });
      const otros = (await CreepsMapas.tokensDeCreep(id)).filter(t => t.mapaId !== destino);
      if(otros.length){ const lote = fbDb.batch(); otros.forEach(t => lote.delete(t.ref)); await lote.commit(); }
      mudados++; llegaron.push(id);
    }
    const lista = elegidos.map(id => [id, creepsPub.get(id)]).filter(([, c]) => c).map(([id, c]) => ({nombre: c.nombre, color: c.color, tipo: 'creep', fichaId: id, oculto: true}));
    const r = await TokensAuto.crear(lista, {mapaId: destino, centro: centroDeLaVista()});
    toast(`👹 ${r.creados} token(s) de creeps, ocultos a los jugadores${mudados ? ` · ${mudados} mudado(s) a este mapa` : ''}${r.salteados ? ` · ${r.salteados} ya estaban` : ''}`);
    creepsOfrecerReset(llegaron);   // ↺ los que ya pelearon (js/101)
  }catch(err){
    console.error('No se pudieron traer los creeps:', err);
    toast('No se pudieron traer los creeps' + (err.code === 'permission-denied' ? ' (sin permiso)' : ''));
  }
}
async function traerTokensDeJugadores(){
  const fichas = [...fichasPub.entries()].filter(([id]) => !String(id).includes(SEP_INVOCACION));
  if(!fichas.length){ toast('Todavía no hay personajes en la partida'); return; }
  const conToken = new Set([...tokens.values()].filter(t => t.tipo === 'pj' && t.fichaId).map(t => t.fichaId));
  const items0 = fichas.map(([id, f]) => ({valor: id, texto: f.nombre || 'Personaje', fijo: conToken.has(id), detalle: conToken.has(id) ? 'ya tiene su token en este mapa' : ''}))
    .sort((a, b) => (a.fijo - b.fijo) || a.texto.localeCompare(b.texto, 'es'));
  const elegidos = await Confirmar.marcar('Marcá los personajes que traés a este mapa. Sus tokens salen visibles, en fila, en el centro de lo que ves.',
    {titulo: 'Poner a todos los que faltan', icono: '👥', grupos: [{titulo: 'Personajes de la partida', items: items0}], si: 'Traer tokens ({n})'});
  if(!elegidos || !elegidos.length) return;
  try{
    const items = fichas.filter(([id]) => elegidos.includes(id)).map(([id, f], i) => ({nombre: f.nombre, color: COLORES[i % COLORES.length], tipo: 'pj', fichaId: id, duenoUid: f.duenoUid, oculto: false}));
    const r = await TokensAuto.crear(items, {mapaId: mapaMostrado, centro: centroDeLaVista()});
    toast(r.creados ? `👥 ${r.creados} token(s) de jugadores creados${r.salteados ? ` · ${r.salteados} ya estaban` : ''}` : 'Todos los personajes ya tienen token en este mapa');
  }catch(err){
    console.error('No se pudieron traer los tokens de jugadores:', err);
    toast('No se pudieron crear los tokens' + (err.code === 'permission-denied' ? ' (sin permiso)' : ''));
  }
}
/* ---------- 👥 Personajes y tokens: un solo botón en el menú de la izquierda (2026-11-22, dueño, opción A) ----------
   Dueño: «¿no son medio redundantes? ¿No podrían unificarse?» (el 👥 Personajes de la cabecera y el 🎭 del borde). Eligió: «que el botón esté en
   el menú lateral izquierdo» y «que a los jugadores también se les ofrezca la opción de agregar un token suelto». Una fila por personaje de la
   partida (TokensAuto.filasPersonajes): 📜 su ficha · «✔ en el mapa» o «🎭 Ponerlo en el mapa» (su dueño, o el GM a nombre del jugador: el mismo
   camino de siempre, ponerPersonajeEnMapa) · el GM, ✓/💤 y la ✕ de borrar. Debajo, sus invocaciones (para quien las puede poner). Abajo:
   «＋ Token suelto» para todos (js/09, abrirTokenSuelto) y, para el GM, «👥 Poner a todos los que faltan…» y «👹 Traer creeps…». */
function renderTokensMenu(sinLeer){
  const menu = $('#tokens-menu');
  if(!menu || menu.hidden) return;
  if(soyGM && !sinLeer) personajesInactivosLeer();
  const filas = TokensAuto.filasPersonajes(fichasPub.entries(), tokens.values(), {uid: fbUsuario && fbUsuario.uid, gm: soyGM});
  const listo = escucharTokens.listo && fbMiembro;
  const enlace = (id, f) => `../ficha-personaje/ficha.html?partida=${encodeURIComponent(FB_CAMPANA)}#${encodeURIComponent(id)}`;
  const estado = (enMapa, puede, ref, quien) => !listo ? '' : enMapa
    ? '<span class="pt-en" title="Ya tiene su token en el mapa que estás viendo">✔ en el mapa</span>'
    : puede ? `<button type="button" class="pt-poner" data-pt-poner="${esc(ref)}" title="${esc(quien)}">🎭 Ponerlo en el mapa</button>` : '<span class="pt-falta" title="No está en este mapa">—</span>';
  const html = filas.map(r => {
    const f = fichasPub.get(r.id) || {};
    const dueno = miembros.get(r.duenoUid);
    const mini = f.miniatura ? `<img class="pj-mini" src="${esc(f.miniatura)}" alt="">` : '<span class="pj-mini"></span>';
    const inactivo = soyGM && personajesInactivos.has(r.id);
    const quien = soyGM && !r.propio ? `Lo ponés a nombre de ${dueno ? dueno.nombre : 'su jugador'}: elegís la casilla con un clic y hacia dónde mira` : 'Elegís la casilla con un clic y hacia dónde mira';
    return `<div class="pt-fila${inactivo ? ' pj-inactivo' : ''}">` +
      `<a class="pt-ficha" href="${enlace(r.id, f)}" target="_blank" rel="noopener" title="📜 Abrir la ficha en una pestaña nueva${r.propio || soyGM ? '' : ' (solo lectura)'}">${mini}<span class="pt-txt"><span class="pj-nombre">📜 ${esc(r.nombre)}</span>${dueno ? `<span class="pj-dueno">${esc(dueno.nombre)}</span>` : ''}</span></a>` +
      estado(r.enMapa, r.puedePoner, r.id, quien) +
      (soyGM ? `<button type="button" class="pj-inactivar" data-inactivo-personaje="${esc(r.id)}" title="${inactivo ? 'Inactivo: no cuenta para la experiencia, el botín, los despojos, la venta del baúl ni el escaneo. Tocá para activarlo' : 'Activo. Tocá para marcarlo inactivo (no vino, observa): deja de contar para la experiencia, el botín, los despojos, la venta del baúl y el escaneo'}">${inactivo ? '💤' : '✓'}</button>` +
        `<button type="button" class="pj-borrar" data-borrar-personaje="${esc(r.id)}" data-nombre="${esc(r.nombre)}" title="Borrar a ${esc(r.nombre)} de la partida (pide confirmar dos veces)">✕</button>` : '') +
      '</div>' +
      r.invocaciones.map(i => `<div class="pt-fila pt-inv"><span class="pt-ficha"><span class="pt-txt"><span class="pj-nombre">↳ ${esc(i.nombre)}</span><span class="pj-dueno">invocación</span></span></span>${estado(i.enMapa, i.puedePoner, i.ref, 'Elegís la casilla con un clic y hacia dónde mira')}</div>`).join('');
  }).join('');
  const faltan = filas.filter(r => !r.enMapa).length;
  const n = creepsPub.size;
  menu.innerHTML =
    '<div class="tm-tit"><span>👥 Personajes y tokens</span></div>' +
    `<div class="pt-lista">${html || '<div class="desplegable-vacio">Todavía no hay personajes en la partida.</div>'}</div>` +
    '<div class="pt-pie">' +
      '<button type="button" class="btn primary chico" data-tm="suelto" style="text-align:left" title="Un token sin ficha: un NPC, un cofre, un objeto. Le ponés imagen, nombre y una descripción que todos pueden leer">＋ Token suelto (NPC, objeto…)</button>' +
      (soyGM ? `<button type="button" class="btn chico" data-tm="jugadores" style="text-align:left" title="Marcás qué personajes traés a este mapa, todos juntos"${faltan ? '' : ' disabled'}>👥 Poner a todos los que faltan…</button>` +
        `<button type="button" class="btn chico" data-tm="creeps" style="text-align:left" title="Marcás qué creeps traés: de este mapa, de la Reserva o de otro mapa (los de otro lado se mudan acá)"${n ? '' : ' disabled'}>👹 Traer creeps…</button>` +
        (n ? '' : '<div class="hint" style="margin-top:4px">La partida todavía no tiene creeps: crealos en GM Tools.</div>') : '') +
    '</div>';
}
function abrirTokensMenu(abrir){
  const menu = $('#tokens-menu');
  menu.hidden = !abrir;
  $('#toolkit-tokens').classList.toggle('activo', abrir);
  $('#toolkit-tokens').setAttribute('aria-expanded', abrir ? 'true' : 'false');
  if(abrir){ renderTokensMenu(); if(mapasMenuAbierto) abrirMapasMenu(false); }
}
$('#toolkit-tokens').onclick = e => {
  e.stopPropagation();
  if(!fbMiembro) return;
  abrirTokensMenu($('#tokens-menu').hidden);
};
$('#tokens-menu').addEventListener('click', async e => {
  e.stopPropagation();
  if(e.target.closest('a.pt-ficha')){ abrirTokensMenu(false); return; }   // la ficha se abre en otra pestaña
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.ptPoner){ abrirTokensMenu(false); ponerPersonajeEnMapa(b.dataset.ptPoner); return; }
  if(b.dataset.borrarPersonaje){ abrirTokensMenu(false); borrarPersonajeGM(b.dataset.borrarPersonaje, b.dataset.nombre, b); return; }
  if(b.dataset.inactivoPersonaje){
    const id = b.dataset.inactivoPersonaje; b.disabled = true;
    try{ await cargarPiezas(VG_PIEZAS); personajesInactivos = new Set(await CombateFin.fueraCambiar(id, !personajesInactivos.has(id))); }catch(err){ console.error(err); toast('No se pudo cambiar — mirá la consola'); }
    renderTokensMenu(true); return;
  }
  const que = b.dataset.tm;
  if(que === 'suelto'){ abrirTokensMenu(false); abrirTokenSuelto(); }
  else if(que === 'jugadores'){ abrirTokensMenu(false); traerTokensDeJugadores(); }
  else if(que === 'creeps'){ abrirTokensMenu(false); traerCreepsElegidos(); }
});
document.addEventListener('mousedown', e => { if(!$('#tokens-menu').hidden && !e.target.closest('#tokens-menu, #toolkit-tokens')) abrirTokensMenu(false); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('#tokens-menu').hidden) abrirTokensMenu(false); });

function abrirAcciones(creepId, mensaje, sinNueva){
  if(controloCreepYo(creepId)){ abrirAccionesNuevas(creepId); return; }   // 🧠 el creep que controla un jugador (js/164): solo la Botonera reducida
  if(!mensaje && !sinNueva && soyGM && bnActiva()){ abrirAccionesNuevas(creepId); return; }   // ⚗ prueba (paso 4, etapa 4b)
  const capa = $('#botonera-capa');
  const marco = $('#botonera-marco');
  capa.hidden = false;
  botonera.completa = false;
  ubicarBotoneraCapa();
  centrarTokenDeBotonera('gm', creepId);
  // gm-tools ya cargado: solo cambia de creep (instantáneo).
  if(botonera.herramienta === 'gm' && botonera.lista){
    botonera.fichaId = creepId;
    MensajesMapa.alMarco(marco, mensaje || {tipo: 'abrir-acciones', creep: creepId});
    enfocarBotonera();
    return;
  }
  $('#botonera-cargando-texto').textContent = 'Abriendo las Acciones…';
  $('#botonera-cargando').hidden = false;
  if(botonera.herramienta === 'gm' && !botonera.lista && botonera.precarga){   // se está precargando: al estar lista, se abre
    Object.assign(botonera, {fichaId: creepId, pendiente: mensaje || {tipo: 'abrir-acciones', creep: creepId}});
    return;
  }
  botonera = {herramienta: 'gm', fichaId: creepId, lista: false, pendiente: mensaje || null};
  marco.src = sinCache(`../gm-toolset/gm-tools.html?partida=${encodeURIComponent(FB_CAMPANA)}&modo=acciones&creep=${encodeURIComponent(creepId)}${mensaje && mensaje.tipo === 'abrir-ver-creep' ? '&ver=1' : ''}`);
}

// El foco pasa a la ventana del iframe, así sus teclas (Escape) le llegan directo.
function enfocarBotonera(){
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  try{ $('#botonera-marco').contentWindow.focus(); }catch(e){}
}

function escapeABotonera(cerrarTodo){
  if(!botonera.lista){
    $('#botonera-cargando-x').click();
    return;
  }
  MensajesMapa.alMarco($('#botonera-marco'), cerrarTodo ? 'tecla-f' : 'tecla-escape');
}

function cerrarBotonera(){
  $('#botonera-capa').hidden = true;
  $('#botonera-capa').classList.remove('sobre-duelo');
  $('#botonera-cargando').hidden = true;
}

// Una habilidad con zona (Sonic Boom: 'cono') le pide al mapa que la dibuje: el MISMO cono de 16 casillas de la detección del
// sigilo, delante del token, como un trazo por casilleros temporal (lo ven todos y se borra solo a los 3 segundos).
/* ---------- Invocar portal (Mago, 2026-09-25) ----------
   La habilidad le avisa al mapa (`portal-habilidad`): se piden DOS clics (TRES en el nivel 2: `cantidad`) dentro del Rango del token, en casillas
   transitables a pie, y se crean los elementos `portal`, cada uno apuntando al siguiente en ronda (`portalDestino`: A→B→A, o A→B→C→A), con turnos
   (se van solos al vencer). Sin reglas de SP (la Varita del portal aliado), solo los usan los ALIADOS; con ellas (P468), también los rivales. */
async function portalDeHabilidad(msg){
  const t = [...tokens.values()].find(x => x.fichaId === msg.fichaId);
  if(!t){ toast(`${msg.nombre || 'Invocar portal'}: tu personaje no tiene token en el mapa, no se pueden colocar los portales`); return; }
  const rg = rangoDeToken(t), alcance = rg ? Math.floor(num(rg.rng)) : 0;   // el Rango (Destreza): ya no hay Rango de casteo (2026-10-07)
  if(alcance < 1){ toast('Tu Rango es 0: los portales no alcanzan a ningún punto (abrí la ficha una vez para que se publique)'); return; }
  if(!$('#botonera-capa').hidden) escapeABotonera();
  const puntos = [], cant = Math.min(3, Math.max(2, Math.round(num(msg.cantidad)) || 2));
  const pedir = () => elegirDestino(h => {
    const yo = {col: t.col, fila: t.fila}, dist = Math.round(num(msg.distancia));
    // Con `distancia` (2026-10-07, Varita del portal aliado): el primero, dentro del Rango; el segundo, a esa distancia o menos del primero.
    if(dist > 0 && puntos.length){ if(distanciaHex(h, puntos[0]) > dist){ toast(`El segundo portal tiene que estar a ${dist} casillas o menos del primero`); pedir(); return; } }
    else if(distanciaHex(h, yo) > alcance){ toast(`Ese punto queda a más de ${alcance} casilleros (tu Rango)`); pedir(); return; }
    if(puntos.some(p => p.col === h.col && p.fila === h.fila)){ toast('Elegí otra casilla: dos portales no pueden estar en el mismo punto'); pedir(); return; }
    puntos.push(h);
    if(puntos.length < cant){ toast(`Portal ${puntos.length} marcado: elegí el ${puntos.length + 1}`); pedir(); return; }
    portalesCrear(puntos, msg.turnos, msg.nombre, msg.casteadorTipo ? {ref: msg.fichaId, tipo: msg.casteadorTipo} : null, {aliadoSp: msg.aliadoSp, rivalSp: msg.rivalSp});
  }, `<b>🌀 ${esc(msg.nombre || 'Invocar portal')}: elegí el portal ${puntos.length + 1} de ${cant}</b> <span>clic en una casilla transitable a pie ${puntos.length && num(msg.distancia) > 0 ? `a ${Math.round(num(msg.distancia))} o menos del primero` : `dentro de tu Rango (${alcance})`} · Esc o clic derecho cancelan</span>`, false, null,
  puntos.length && num(msg.distancia) > 0 ? {desde: puntos[0], rango: Math.round(num(msg.distancia)), libre: 'solido'}   // 🟦 dónde puede ir (js/144)
    : {desde: t, rango: alcance, libre: 'solido', conDesde: true, ok: c => !puntos.some(p => p.col === c.col && p.fila === c.fila)});
  pedir();
}
// `de` = {ref, tipo} de quien los abre (2026-10-07): con orden de turnos, duran SUS turnos (zonasDelQueLaTiro, js/07), como las zonas; el
// Mantenimiento los vence una ronda más tarde, de respaldo.
/* El blink (2026-10-08, Varita del blink): quien la usa, o un aliado que ve (nada sólido en el medio), salta hasta `distancia` casillas a una casilla
   libre. Primero se elige a quién (clic sobre el token) y después adónde. Mover el token de otro jugador lo deja hacer el GM o su dueño: si no se
   puede, avisa (✋ a mano). */
// `msg.casteadorTipo` 'creep' (el Parpadeo del Mago, 2026-10-26): quien lo usa es un creep; con `msg.soloYo`, salta él (sin elegir a quién);
// `msg.alTerminar`, al terminar o cancelar (reabrir las Acciones).
function blinkDeHabilidad(msg){
  const tipoYo = msg.casteadorTipo === 'creep' ? 'creep' : 'pj';
  const yo = [...tokens.entries()].find(([, x]) => x.fichaId === msg.fichaId && x.tipo === tipoYo);
  const fin = () => { if(typeof msg.alTerminar === 'function') msg.alTerminar(); };
  // ↩ Cancelar (Esc o clic derecho) al elegir a quién o adónde (dueño, 2026-11-03): `msg.alCancelar` devuelve lo cobrado (el SP, los No2, el cooldown).
  const cancelar = () => { if(typeof msg.alCancelar === 'function') try{ msg.alCancelar(); }catch(err){ console.error('Blink: no se pudo devolver', err); } fin(); };
  if(!yo){ toast(`${msg.nombre || 'Blink'}: ${tipoYo === 'creep' ? 'el creep' : 'tu personaje'} no tiene token en el mapa`); fin(); return; }
  const dist = Math.max(1, Math.round(num(msg.distancia)) || 3), nom = msg.nombre ? esc(msg.nombre) + ': ' : '';
  if(!$('#botonera-capa').hidden) escapeABotonera();
  // 🎯 ¡Al frente! (2026-10-26, el Support): la casilla de llegada tiene que estar pegada a un rival del que va.
  const pegadaARival = (h, t) => vecinosDeCasilla(h).some(c => [...tokens.values()].some(x => x !== t && x.col === c.col && x.fila === c.fila && !x.oculto && !x.bajoTierra && dueloEsRival(t, x)));
  // 📺 Las casillas adonde puede saltar, pintadas mientras se elige (dueño, 2026-11-19: «cuando apretás "ejecutar", te debería marcar el area de
  // casilleros disponibles»): el mismo dibujo del Salto (saltoCasillas, js/105), con las mismas reglas que el clic (a `dist` o menos, sin Sólido ni
  // token; con ¡Al frente!, pegadas a un rival). Un token que esta pantalla no ve (oculto, en la niebla) no se descuenta: no se delata su casilla.
  const seVe = x => soyGM || (!x.oculto && (typeof tokenVisiblePorNiebla !== 'function' || tokenVisiblePorNiebla(x)));
  // (2026-11-29: con la pieza común de las casillas que valen, js/144; antes, el dibujo del Salto)
  const marca = t => ({desde: t, rango: dist, libre: 'token', quien: t, ...(msg.alFrente ? {ok: c => pegadaARival(c, t)} : {})});
  const desmarcar = () => {};
  const adonde = (id, t) => { elegirDestino(async h => {
    if(distanciaHex(h, t) > dist){ toast(`Tiene que ser a ${dist} casillas o menos`); adonde(id, t); return; }
    if(elementoSolidoEn(h.col, h.fila) || [...tokens.values()].some(x => x !== t && x.col === h.col && x.fila === h.fila)){ toast('Esa casilla no está libre: elegí otra'); adonde(id, t); return; }
    if(msg.alFrente && !pegadaARival(h, t)){ toast('Tiene que ser una casilla pegada a un rival'); adonde(id, t); return; }
    desmarcar();
    const desde = {col: t.col, fila: t.fila};
    try{
      // 📺 Primero la animación (js/111), así nadie ve el token en la casilla nueva antes de que se apague en la vieja.
      if(typeof blinkTvPublicar === 'function') await blinkTvPublicar(id, desde, h);
      await coleccionTokens().doc(id).update({col: h.col, fila: h.fila, ruta: firebase.firestore.FieldValue.delete()});
      if(typeof quietoMarcar === 'function') quietoMarcar(id);   // 💍 teletransportarse es moverse (js/126)
      if(typeof oporNegadaAvisar === 'function') oporNegadaAvisar(t, id, [desde, {col: h.col, fila: h.fila}], msg.nombre || 'Parpadeo');   // 💨 sin oportunidad: el aviso (js/17)
      fin();
      if(msg.alFrente){ await blinkAlFrente(id, t, msg, desde, h); return; }
      momentoAbrir({tipo: 'blink', icono: '✨', titulo: `${msg.nombre || 'Blink'}: ${nombreDe(t)} salta`, resultado: `De donde estaba aparece ${distanciaHex(desde, h)} casilla${distanciaHex(desde, h) === 1 ? '' : 's'} más allá, en un parpadeo.`, estado: 'listo'});
    }catch(err){
      console.error('No se pudo hacer el blink:', err);
      toast(err && err.code === 'permission-denied' ? `No podés mover a ${nombreDe(t)}: que lo mueva su jugador o el GM (✋ a mano)` : 'No se pudo hacer el blink — revisá la consola');
    }
  }, `<b>✨ ${nom}¿adónde ${msg.alFrente ? 'va' : 'salta'} ${esc(nombreDe(t))}?</b> <span>clic en una de las casillas marcadas (libres, a ${dist} o menos${msg.alFrente ? ', pegadas a un rival' : ''}) · Esc o clic derecho cancelan</span>`, true, () => { desmarcar(); cancelar(); }, marca(t)); };
  if(msg.soloYo){ adonde(yo[0], yo[1]); return; }
  elegirDestino(h => {
    const e = [...tokens.entries()].find(([, x]) => x.col === h.col && x.fila === h.fila && !x.oculto);
    if(!e){ toast('Ahí no hay nadie: hacé clic sobre vos o sobre un aliado'); blinkDeHabilidad(msg); return; }
    const [id, t] = e;
    if(msg.alFrente){   // ¡Al frente!: a un aliado (no a él mismo) dentro de su Rango
      const rng = num((rangoDeToken(yo[1]) || {}).rng);
      if(id === yo[0]){ toast('¡Al frente! es para un aliado, no para sí mismo'); blinkDeHabilidad(msg); return; }
      if(dueloEsRival(yo[1], t)){ toast('Tiene que ser un aliado'); blinkDeHabilidad(msg); return; }
      if(rng > 0 && distanciaHex(yo[1], t) > rng){ toast(`${nombreDe(t)} está fuera de su Rango (${rng})`); blinkDeHabilidad(msg); return; }
    }
    if(id !== yo[0]){
      if(dueloEsRival(yo[1], t)){ toast('El blink es para vos o para un aliado'); blinkDeHabilidad(msg); return; }
      if((solidosSet().size || hayParedes()) && !lineaLibre(yo[1], t, solidosSet())){ toast(`No ves a ${nombreDe(t)}: hay algo sólido en el medio`); blinkDeHabilidad(msg); return; }
    }
    adonde(id, t);
  }, `<b>✨ ${nom}¿a quién?</b> <span>clic sobre vos o sobre un aliado que ves · Esc o clic derecho cancelan</span>`, true, cancelar);
}
// 🎯 ¡Al frente! (2026-10-26, el Support): ya en su lugar, el estado del frente (+2 PdG y +2 Evasión hasta el final de su próximo turno), la zona de la
// casilla de llegada (si es suya, esta pantalla) y el aviso (Crónica y Mesa).
async function blinkAlFrente(id, t, msg, desde, h){
  const t1 = tokens.get(id) || t, nom = nombreDe(t1), spec = {nombre: msg.estado || 'Al frente'};
  let aplicado = '';
  try{
    if(t1.tipo === 'creep'){ if(soyGM){ await modificarCreep(t1.fichaId, sc => EstadosAplicar.aplicarACreep(sc, spec)); aplicado = spec.nombre; } }
    else { await EstadosAplicar.encolarPj({fichaId: t1.fichaId, duenoUid: t1.duenoUid, spec, origen: msg.nombre || '¡Al frente!'}); aplicado = spec.nombre; }
  }catch(err){ console.error('¡Al frente!: no se pudo poner el estado', err); }
  try{ if(typeof zonaRevisarToken === 'function') zonaRevisarToken(t1, false, false, false, desde); }catch(err){}
  const k = distanciaHex(desde, h);
  const txt = `${nom} aparece ${k} casilla${k === 1 ? '' : 's'} más allá, pegado a un rival${aplicado ? `: ${aplicado} (+2 PdG y +2 Evasión hasta el final de su próximo turno)` : ' (el +2 PdG y +2 Evasión, a mano)'}.`;
  momentoAbrir({tipo: 'blink', icono: '🎯', titulo: `${msg.nombre || '¡Al frente!'}: ${nom} al frente`, resultado: txt, estado: 'listo'});
  try{ mesaLinea(`🎯 ${msg.nombre || '¡Al frente!'}: ${txt}`, 'recordatorio'); }catch(err){}
}
/* La Varita del caos (2026-10-08, dueño, segunda vuelta): se elige a alguien (aliado, rival o uno mismo) y se tira 1d20 (Combatiente.caosResultado):
   lo que se quiere es un buff a un aliado o un debuff a un rival. 20: sale bien y quien la usa elige cuál; Común 10–19 / Buena 8–19: bien, al azar;
   el resto hasta 2: al revés, al azar; 1: al revés y elige cuál el bando contrario (el GM: si no es esta pantalla, se le pide con el momento).
   Los estados y sus turnos: Combatiente.CAOS_ESTADOS (docs/estados-turnos.md). Fuera del Rango: avisa y deja seguir. */
// Cuánto dura un estado del sorteo, en palabras.
const CAOS_DUR_SIN_TURNOS = {'Armadura rota': 'permanente (−1 de armadura)', 'Sentado': 'hasta que se levante', 'Sigilo': 'hasta que lo descubran', 'Desarmado': 'el arma vuela 2 casillas: sin nada en la mano hasta levantarla u otra'};
const caosDurTxt = s => s.turnos ? `${s.turnos} turno${s.turnos === 1 ? '' : 's'}` : s.stacks ? `${s.stacks} stacks` : CAOS_DUR_SIN_TURNOS[s.nombre] || 'hasta que se le pase';
// Elegir el estado del caos de una lista (los de esa polaridad). → Promise del estado; cerrar sin elegir = uno al azar.
function caosElegir(pol, titulo, texto, excluir){
  const lista = (Combatiente.CAOS_ESTADOS[pol] || []).filter(s => !(excluir || []).includes(s.nombre));
  const dur = caosDurTxt;
  return new Promise(ok => {
    let listo = false;
    const fin = s => { if(listo) return; listo = true; ok(structuredClone(s)); AvisoCombate.cerrar(); };
    AvisoCombate.mostrar({icono: '🎲', titulo, texto, grilla: true,
      botones: [...lista.map(s => ({texto: s.nombre, detalle: dur(s) + (s.escudoMagico ? ` · ${s.escudoMagico} de escudo` : s.hp ? ` · +${s.hp} HP por turno` : '') + (s.vuela ? ' (no a un arma natural)' : ''), alClic: () => fin(s)})),
        {texto: '🎲 Al azar', sec: true, alClic: () => fin(Combatiente.caosEstado(pol, null, excluir))}],
      alCerrar: () => { if(!listo){ listo = true; ok(Combatiente.caosEstado(pol, null, excluir)); } }});
  });
}
function caosDeHabilidad(msg){
  const tipoYo = msg.casteadorTipo === 'creep' ? 'creep' : 'pj';   // también un creep (el Kobold hongero, 2026-10-18)
  const yo = [...tokens.entries()].find(([, x]) => x.fichaId === msg.fichaId && x.tipo === tipoYo);
  if(!yo){ toast(`${msg.nombre || 'Varita de la timba'}: ${tipoYo === 'creep' ? 'el creep' : 'tu personaje'} no tiene token en el mapa`); return; }
  if(tipoYo === 'creep' && typeof cerrarAccionesNuevas === 'function') try{ cerrarAccionesNuevas(); }catch(err){}
  if(!$('#botonera-capa').hidden) escapeABotonera();
  const nom = msg.nombre || 'Varita de la timba';
  elegirDestino(async h => {
    const e = [...tokens.entries()].find(([, x]) => x.col === h.col && x.fila === h.fila && (!x.oculto || soyGM));
    if(!e){ toast('Ahí no hay nadie: hacé clic sobre alguien'); caosDeHabilidad(msg); return; }
    const [, t] = e, mio = yo[1];
    const rg = typeof rangoDeToken === 'function' ? rangoDeToken(mio) : null;
    if(rg && num(rg.rng) > 0 && distanciaHex(mio, t) > num(rg.rng)) toast(`⚠ ${nombreDe(t)} está a ${distanciaHex(mio, t)}: fuera de tu Rango (${fmt(num(rg.rng))})`);
    const aliado = t === mio || !dueloEsRival({ref: msg.fichaId, tipo: tipoYo}, t);
    const r = tirarDados('1d20');
    const res = Combatiente.caosResultado(r ? r.total : 1, aliado, msg.caos);
    const dest = t;
    try{ mesaPublicar(`${nombreDe(mio)} · ${nom} (${nombreDe(t)})`, {formula: '1d20', rolls: r ? r.rolls : [], mod: 0, total: r ? r.total : 0}); }catch(err){}
    const destId = [...tokens.entries()].find(([, x]) => x === dest)[0];
    const polTxt = res.que === 'buff' ? 'un buff' : 'un debuff';
    // 🎲 El momento del d20 (2026-10-18, dueño): el veredicto grande, y recién ahí el rodillo, la lista para elegir o el GM.
    await caosAnunciarD20({nom, d20: r ? r.total : 1, res, aliado, dest, polTxt, gmElige: res.elige === 'rival' && !soyGM});
    // 1: elige el bando contrario (el GM). Si esta pantalla no es la del GM, se lo pide con el momento y él elige y lo aplica.
    if(res.elige === 'rival' && !soyGM){
      momentoAbrir({tipo: 'caos', icono: '🎲', titulo: `${nom}: salió 1, se dio vuelta`, estado: 'esperandoGM',
        resultado: `1d20 → 1 (${aliado ? 'a un aliado' : 'a un rival'}): ${nombreDe(dest)} recibe ${polTxt} que elige el bando contrario (el GM está eligiendo…)`,
        datos: {caos: {tokenId: destId, elegir: res.que, nombre: nombreDe(dest), de: yo[0]}}});
      return;
    }
    const spec = res.elige === 'propio' ? await caosElegir(res.que, `${nom}: ¡20! Elegís vos`, `${nombreDe(dest)} recibe ${polTxt}: elegí cuál.`)
      : res.elige === 'rival' ? await caosElegir(res.que, tipoYo === 'creep' ? `${nom}: salió 1 — eligen los jugadores` : `${nom}: salió 1 — elige el bando contrario`,
          tipoYo === 'creep' ? `${nombreDe(dest)} recibe ${polTxt}: preguntales a los jugadores cuál y marcalo.` : `${nombreDe(dest)} recibe ${polTxt}: como bando contrario, elegí cuál.`)
      : await caosRodillo(res.que, nom, dest, polTxt);
    // Provocado (dueño, 2026-10-08): si salió bien, contra quién lo elige quien usó la varita; si salió mal, el bando contrario (✋).
    if(spec.nombre === 'Provocado'){
      if(res.bien){
        const contra = await new Promise(ok => elegirDestino(hh => ok([...tokens.values()].find(x => x.col === hh.col && x.fila === hh.fila) || null),
          `<b>🎲 ${esc(nom)}: ${esc(nombreDe(dest))} queda Provocado — ¿contra quién?</b> <span>clic sobre contra quién tiene que ir · Esc: contra vos</span>`, true, () => ok(mio)));
        spec.detalle = `Provocado: ira dirigida contra ${nombreDe(contra || mio)}: su turno es para atacarlo o usar contra él una habilidad hostil (si no llega, acercarse); no se cura ni hace otra cosa en lugar de eso (✋ lo respeta su jugador o el GM).`;
      }else spec.detalle = 'Provocado: contra quién lo elige el bando contrario (✋ a mano).';
    }
    const dueTurnos = caosDurTxt(spec);
    const titulo = `${nom}: ${res.elige === 'propio' ? '¡20! elegiste vos' : res.elige === 'rival' ? 'salió 1, eligió el bando contrario' : res.bien ? 'salió lo que buscabas' : 'salió al revés'}`;
    const texto = `1d20 → ${r ? r.total : '?'} (${aliado ? 'a un aliado' : 'a un rival'}): ${nombreDe(dest)} recibe ${spec.nombre} (${dueTurnos}).${spec.nombre === 'Provocado' ? ' ' + spec.detalle : ''}`;
    // Un creep, o el arma que vuela (Desarmado), lo aplica la pantalla del GM: si no soy el GM, se lo pido con el momento.
    if(!soyGM && (dest.tipo === 'creep' || spec.vuela)){
      momentoAbrir({tipo: 'caos', icono: '🎲', titulo, resultado: texto + ' (lo aplica el GM)', estado: 'esperandoGM', datos: {caos: {tokenId: destId, spec, de: yo[0]}}});
      return;
    }
    const nota = await caosAplicar(destId, spec, nom, yo[0]);
    momentoAbrir({tipo: 'caos', icono: '🎲', titulo, estado: 'listo', resultado: texto + nota});
  }, `<b>🎲 ${esc(nom)}: ¿a quién?</b> <span>clic sobre un aliado (un buff) o un rival (un debuff) · Esc o clic derecho cancelan</span>`, true);
}
// El Anuncio del d20 (2026-10-18): qué se buscaba, qué salió y el veredicto; el botón lleva al paso siguiente. → Promise al tocarlo (o cerrarlo).
function caosAnunciarD20(o){
  const {nom, d20, res, aliado, dest, polTxt} = o;
  const grande = res.elige === 'propio' ? '¡20! ELEGÍS VOS' : res.elige === 'rival' ? '¡1! SE DIO VUELTA' : res.bien ? '¡LO QUE BUSCABAS!' : '¡SE DIO VUELTA!';
  const chico = res.elige === 'rival' ? `${nombreDe(dest)} recibe ${polTxt}, y lo elige el bando contrario` : res.elige === 'propio' ? `${nombreDe(dest)} recibe ${polTxt}: elegís cuál` : `${nombreDe(dest)} recibe ${polTxt} al azar`;
  const boton = o.gmElige ? 'Entendido' : res.elige === 'propio' ? '✋ Elegir' : res.elige === 'rival' ? '✋ Elegir (bando contrario)' : '🎰 Girar el rodillo';
  return new Promise(ok => {
    let listo = false;
    const fin = () => { if(listo) return; listo = true; AvisoCombate.cerrar(); ok(); };
    AvisoCombate.mostrar({clave: 'caos-d20', icono: '🎲', titulo: nom,
      pasos: [{titulo: 'Qué buscabas', texto: aliado ? `${nombreDe(dest)} es un aliado: un buff` : `${nombreDe(dest)} es un rival: un debuff`},
        {titulo: 'El d20', texto: `Salió ${d20}`}],
      veredicto: {tono: res.bien ? 'bueno' : 'malo', grande, chico},
      botones: [{texto: boton, alClic: fin}], alCerrar: () => { if(!listo){ listo = true; ok(); } }});
  });
}
// 🎰 El estado al azar, con el rodillo (comun/rodillo.js): sale uno de la lista (Combatiente.caosEstado) y el rodillo lo muestra con su
// detalle y cuánto dura; «Aplicar» sigue. Sin el rodillo cargado, sale directo.
async function caosRodillo(pol, nom, dest, polTxt){
  const lista = Combatiente.CAOS_ESTADOS[pol] || [];
  const spec = Combatiente.caosEstado(pol);
  if(typeof Rodillo === 'undefined' || !lista.length) return spec;
  const presets = typeof ESTADOS_PRESET !== 'undefined' ? ESTADOS_PRESET : [];
  const detalle = s => String(((presets.find(p => p.nombre === s.nombre) || {}).detalle) || '').split('⚙')[0].trim();
  const extra = s => `Dura: ${caosDurTxt(s)}${s.escudoMagico ? ` · ${s.escudoMagico} de escudo` : s.hp ? ` · +${s.hp} HP por turno` : ''}`;
  const i = Math.max(0, lista.findIndex(s => s.nombre === spec.nombre));
  await Rodillo.girar({titulo: `🎰 ${nom}`, subtitulo: `${nombreDe(dest)} recibe ${polTxt}…`, auto: true,
    opciones: lista.map(s => ({nombre: s.nombre, detalle: detalle(s), extra: extra(s)})), elegido: i});
  return spec;
}
// Le pone a ese token el estado del caos (y, si es Desarmado, el arma vuela). → una nota para el resultado ('' si salió bien).
/* 🪱🌑 (dueño, 2026-12-01: «el que haya usado la varita sería el que los puso») `deId` = el token de quien usó la varita: la Sanguijuela le lleva la cura
   a él (chupaDe) y la Mala sombra tira contra SU Efecto especial (la anota el orden de turnos, js/102, como la habilidad). */
async function caosAplicar(tokenId, spec, origen, deId){
  const dest = tokens.get(tokenId);
  if(!dest) return ' ✋ Ya no está en el mapa: aplicalo a mano.';
  let nota = '';
  const de = deId ? tokens.get(deId) : null;
  if(de && spec && spec.nombre === 'Sanguijuela' && !spec.chupaDe && de.fichaId){
    spec = {...spec, chupaDe: `${de.tipo === 'creep' ? 'creep' : 'pj'}:${de.fichaId}`, chupaUid: String(de.duenoUid || ''), chupaNombre: String(nombreDe(de) || '').slice(0, 40)};
  }
  try{
    let limpio = {...spec}; delete limpio.vuela;
    // Desarmado no afecta a un arma natural (dueño, 2026-10-08) ni a quien no tiene nada en la mano: en el caos, sale otro debuff en su lugar.
    const c = dest.tipo === 'creep' ? creepPrivadoDe(dest.fichaId) : String(dest.fichaId).includes(SEP_INVOCACION) ? await invDeToken(dest) : null;
    const sinQueSoltar = !!c && (() => { const a = Combatiente.armaPrincipal(c); return !a || a.natural === true; })();
    if(sinQueSoltar && Combatiente.esDesarmado(limpio)){
      spec = Combatiente.caosEstado('debuff', null, ['Desarmado']);
      limpio = {...spec};
      nota = ` (no tiene un arma que se le caiga: le tocó ${spec.nombre} en su lugar)`;
    }
    // ✋ Desarmado ya no es un estado (paso 5): solo vuela el arma (abajo).
    if(!Combatiente.esDesarmado(limpio)){
      if(dest.tipo === 'creep') await modificarCreep(dest.fichaId, sc => EstadosAplicar.aplicarACreep(sc, limpio));
      else await EstadosAplicar.encolarPj({fichaId: dest.fichaId, duenoUid: dest.duenoUid, spec: limpio, origen});
    }
    if(spec.vuela && typeof armaSoltar === 'function'){
      const quien = String(origen || '').split(' · ')[0] || 'La varita';   // 🪄 la misma ruleta que el Desarmar (js/62, 2026-10-23)
      const s = typeof desarmeVolando === 'function' ? await desarmeVolando(dest, quien, num(spec.vuela)) : await armaSoltar(dest, num(spec.vuela));
      if(s && s.nota) nota += ` (${s.nota})`;
    }
    if(de && spec.nombre === 'Mala sombra' && typeof ordenPedir === 'function'){
      const r = await ordenPedir({tipo: 'mufa', portador: tokenId, de: deId, esp: trampaValorStat(de, 'dmgesp'), por: nombreDe(de)});
      if(r && r.manual) nota += ` (Mala sombra: ${r.nota})`;
    }
  }catch(err){ console.error('No se pudo aplicar el estado del caos:', err); nota = ' ✋ Aplicalo a mano.'; }
  return nota;
}
/* 🌀 El SP de los portales del Mago (P468; dueño, 2026-12-12: «el portal nivel 1, siempre que un aliado lo active por primera vez, recupera 2 SP.
   Y los rivales también pueden usar el portal, pero siempre que un rival usa el portal, pierde 2 SP y los recupera el caster … en nivel 2 te
   permite sumar un tercer portal que vos al activarlo te permite elegir a cuál destino ir … y el valor de 2 sube a 3»).
   Las reglas van en `zonaNota` del portal (un campo que Firestore ya acepta: no hace falta pegar reglas nuevas), con un texto que se lee en el 🔍
   y que portalReglasDe vuelve a leer. Sin ese texto (la Varita del portal aliado), lo de siempre: solo aliados y sin SP. */
const portalReglasNota = r => `Aliados: +${r.aliado} SP la primera vez en su turno. Rivales: pierden ${r.rival} SP cada vez, para quien lo abrió.`;
function portalReglasDe(el){
  if(!el || !el.portal) return null;
  const n = String(el.zonaNota || ''), a = /Aliados: \+(\d+) SP/.exec(n), r = /Rivales: pierden (\d+) SP/.exec(n);
  return a || r ? {aliado: a ? +a[1] : 0, rival: r ? +r[1] : 0} : null;
}
const portalUsanRivales = el => { const r = portalReglasDe(el); return !!r && r.rival > 0; };
// Los otros portales del mismo grupo: se sigue la ronda de `portalDestino` (A→B→A, o A→B→C→A) entre los portales de quien los abrió.
function portalDestinos(id, el){
  const out = [], vistos = new Set([id]);
  let cur = el;
  for(let k = 0; k < 6 && cur; k++){
    const d = destinoParsear(cur.portalDestino);
    if(!d) break;
    const sig = [...elementos.entries()].find(([i, e]) => e.portal && !e.townPortal && e.origen && e.origen.col === d.col && e.origen.fila === d.fila && (e.zonaCasteadorRef || '') === (el.zonaCasteadorRef || ''));
    if(!sig){ if(!out.length) out.push({id: '', col: d.col, fila: d.fila}); break; }
    if(vistos.has(sig[0])) break;
    vistos.add(sig[0]); out.push({id: sig[0], col: d.col, fila: d.fila});
    cur = sig[1];
  }
  return out;
}
// Hacia dónde queda (para el que elige destino, sin coordenadas).
function portalHacia(desde, a){
  const p = hexCentro(desde.col, desde.fila), q = hexCentro(a.col, a.fila), dx = q.x - p.x, dy = q.y - p.y;
  const v = Math.abs(dy) > Math.abs(dx) / 2 ? (dy < 0 ? 'arriba' : 'abajo') : '', hz = Math.abs(dx) > Math.abs(dy) / 2 ? (dx < 0 ? 'a la izquierda' : 'a la derecha') : '';
  return [v, hz].filter(Boolean).join(' ') || 'acá cerca';
}
// Con más de un destino, quien lo cruza elige (Esc: el primero de la ronda).
async function portalCruzarA(t, id, el){   // (no «portalElegirDestino»: ese nombre ya es el de la Varita del portal, más abajo)
  const ds = portalDestinos(id, el);
  if(ds.length < 2) return ds[0] ? ds[0].col + ',' + ds[0].fila : el.portalDestino;
  const yo = {col: t.col, fila: t.fila};
  const v = await Confirmar.elegir(`🌀 ${nombreDe(t)} pisa el portal: ¿a cuál de los otros ${ds.length} va?`, {titulo: 'Portal', icono: '🌀', no: 'Al primero',
    opciones: ds.map((d, i) => ({valor: String(i), texto: `Portal ${portalHacia(yo, d)}`, detalle: `a ${distanciaHex(yo, d)} casillas de acá`}))});
  const d = ds[v === null || v === undefined ? 0 : Math.max(0, Math.min(ds.length - 1, Math.round(num(v))))];
  return d.col + ',' + d.fila;
}
// Cambia el SP de un personaje (`delta` > 0: recupera, sin pasar del máximo; < 0: pierde, sin bajar de 0) o de un creep. Con `marca`, solo si no
// tiene esa marca en `ataquesArma` (se borra al empezar su turno, como toda «una vez por turno»), y se la pone. → lo que cambió de verdad, o
// null si no se pudo (una invocación, o sin permiso): a mano.
async function portalSpCambiar(ref, delta, marca){
  if(!ref || !ref.fichaId || String(ref.fichaId).includes(SEP_INVOCACION)) return null;
  if(ref.tipo === 'creep'){
    if(marca) return null;
    let hecho = 0;
    await modificarCreep(ref.fichaId, sc => { const act = CreepCalculo.spActual(sc), max = CreepCalculo.spMax(sc), nuevo = delta > 0 ? Math.max(act, Math.min(max, act + delta)) : Math.max(0, act + delta); hecho = nuevo - act; sc.sp = nuevo; });
    return hecho;
  }
  const base = fbDb.doc(fbRutaCampana(`fichas/${ref.fichaId}`)), parteRef = base.collection('partes').doc('general');
  const ts = firebase.firestore.FieldValue.serverTimestamp();
  return fbDb.runTransaction(async tx => {
    const [parte, ficha] = await Promise.all([tx.get(parteRef), tx.get(base)]);
    if(!parte.exists || !ficha.exists) throw new Error('La ficha todavía no se guardó en la mesa');
    const datos = JSON.parse(parte.data().json || '{}'), res = ficha.data().resumen || {};
    if(marca){ if(num((datos.ataquesArma || {})[marca]) > 0) return 0; datos.ataquesArma = {...(datos.ataquesArma || {}), [marca]: 1}; }
    const gastado = Math.max(0, num(datos.spGastado)), sp = num(res.sp);
    const hecho = delta > 0 ? Math.min(delta, gastado) : -Math.min(-delta, Math.max(0, sp));
    datos.spGastado = gastado - hecho;
    tx.set(parteRef, {json: JSON.stringify(datos), actualizado: ts});
    tx.update(base, {actualizado: ts, 'resumen.sp': sp + hecho});
    return hecho;
  });
}
// Después de cruzar: un aliado recupera SP (la primera vez en su turno); un rival pierde SP y se lo lleva quien abrió el portal.
async function portalSpAlCruzar(t, el){
  const r = portalReglasDe(el);
  if(!r || !t) return;
  const quien = nombreDe(t), refT = {fichaId: t.fichaId, tipo: t.tipo === 'creep' ? 'creep' : 'pj'};
  const caster = el.zonaCasteadorRef ? {fichaId: el.zonaCasteadorRef, tipo: el.zonaCasteadorTipo === 'creep' ? 'creep' : 'pj'} : null;
  const casterNom = (() => { const c = caster && [...tokens.values()].find(x => x.fichaId === caster.fichaId); return c ? nombreDe(c) : 'quien lo abrió'; })();
  const linea = txt => { toast(txt); try{ mesaLinea(txt, 'recordatorio'); }catch(e){} };
  if(trampaEsRival(t, el)){
    if(!r.rival) return;
    let quito = null, dio = null;
    try{ quito = await portalSpCambiar(refT, -r.rival); }catch(err){ console.error('Portal: no se pudo sacar el SP', err); }
    if(quito === null){ linea(`🌀 ${quien} (rival) cruza el portal: ✋ a mano, pierde ${r.rival} SP y se los lleva ${casterNom}`); return; }
    const n = -quito;
    if(n > 0 && caster){ try{ dio = await portalSpCambiar(caster, n); }catch(err){ console.error('Portal: no se pudo dar el SP a quien lo abrió', err); } }
    linea(`🌀 ${quien} (rival) cruza el portal y pierde ${n} SP${n ? (dio === null ? ` — ✋ dale ${n} SP a mano a ${casterNom}` : ` — ${casterNom} recupera ${dio}`) : ' (no le quedaba)'}`);
    return;
  }
  if(!r.aliado) return;
  let dio = null;
  try{ dio = await portalSpCambiar(refT, r.aliado, 'portal-recarga'); }catch(err){ console.error('Portal: no se pudo dar el SP', err); }
  if(dio === null){ toast(`🌀 ${quien} cruzó el portal: ✋ si es la primera vez en su turno, +${r.aliado} SP a mano`); return; }
  if(dio > 0) linea(`🌀 ${quien} cruza el portal y recupera ${dio} SP (la primera vez en este turno)`);
}
async function portalesCrear(puntos, turnos, nombre, de, reglas){
  const n = Math.max(1, Math.round(num(turnos)) || 3), vence = Math.round(num(mantenimientoNumero)) + n;   // (⏳ 2026-11-28: con quien los abrió en el orden, cuentan sus turnos; sin respaldo de una ronda más)
  try{
    await Promise.all(puntos.map((p, i) => coleccionElementos().add({
      tipo: 'flor', origen: {col: p.col, fila: p.fila}, celdas: [0, 0], rotacion: 0, color: '#9B5FD0', alfa: 45, solido: false, invisible: false,
      imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true, turnos: n, venceMant: vence,
      portal: true, portalDestino: puntos[(i + 1) % puntos.length].col + ',' + puntos[(i + 1) % puntos.length].fila,
      ...(reglas && (num(reglas.aliadoSp) > 0 || num(reglas.rivalSp) > 0) ? {zonaNota: portalReglasNota({aliado: Math.round(num(reglas.aliadoSp)), rival: Math.round(num(reglas.rivalSp))})} : {}),
      ...(de && de.ref ? {zonaCasteadorRef: String(de.ref).slice(0, 64), zonaCasteadorTipo: de.tipo === 'creep' ? 'creep' : 'pj'} : {}),
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    })));
    toast(`🌀 ${nombre || 'Portales'} listos: ${de && n === 1 ? 'duran hasta tu próximo turno' : `duran ${n} turno${n === 1 ? '' : 's'}`} ${reglas && num(reglas.rivalSp) > 0 ? '' : ' y solo los usan tus aliados'}`);
  }catch(err){
    console.error('No se pudieron crear los portales:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudieron crear los portales');
  }
}
function zonaDeHabilidad(msg){
  if(msg.forma !== 'cono' && msg.forma !== 'flor') return;
  const t = [...tokens.values()].find(x => x.fichaId === msg.fichaId);
  if(!t){ toast(`${msg.nombre || 'La habilidad'}: tu personaje no tiene token en el mapa, no se dibuja la zona`); return; }
  if(msg.forma === 'cono'){
    const cono = zonasSigilo(t, {area: true}).cono;   // (el cono de un área: la nube no lo corta)
    if(cono.length) guardarTrazoHex(cono, false, {color: '#6EAAFF', grosor: TRAZO_ZONA_GROSOR});
    return;
  }
  // 'flor': los casilleros alrededor del token hasta `radio` (sin el propio: el que la ejecuta no se afecta), en naranja.
  const R = Math.max(1, Math.min(6, Math.round(Number(msg.radio) || 1)));
  const c0 = hexACubo({col: t.col, fila: t.fila});
  const flor = celdasFlor(R).filter(o => o.dq || o.dr).map(o => ({col: cuboACol(c0.q + o.dq, c0.r + o.dr), fila: cuboAFila(c0.q + o.dq, c0.r + o.dr)}));
  if(flor.length) guardarTrazoHex(flor, false, {color: '#E88C32', grosor: TRAZO_ZONA_GROSOR});
}

/* ---------- Zona persistente de una habilidad (2026-09-28, pedido del dueño: "que la automatización no quite
   el momento") ----------
   A diferencia de zonaDeHabilidad (solo dibuja 3 s) y de un hechizo de área (se resuelve todo de una), esto
   CREA un elemento de Terreno y Formas que queda puesto («zona: true», generaliza 🔥 sin tocarlo — ver
   comun/CLAUDE.md). Se pide el centro con un clic, como un hechizo de área; el resto (quién entra, la
   resistencia, el cartelito) lo maneja el motor de zonas más abajo. */
// Crea el elemento de una zona (compartido entre una habilidad y el asistente paso a paso del GM, 2026-09-28).
// cfg: {radio, turnos, nombre, color?, alfa?, amiga, dano, ignoraDef, estado, resistStat, resistValor,
//       enMantenimiento, cadaPaso, casteadorRef, casteadorTipo}
async function crearElementoZona(centro, cfg){
  const radio = Math.max(1, Math.min(6, Math.round(num(cfg.radio)) || 1));
  const n = Math.max(1, Math.round(num(cfg.turnos)) || 3);
  const datos = {
    // Las casillas se guardan planas [dq1, dr1, …], como guardarElemento (con los {dq, dr} sueltos Firestore la rechazaba).
    // Con `cfg.celdas` (una línea o un camino, 2026-10-08): justo esas casillas, como una forma libre.
    tipo: cfg.celdas ? 'libre' : 'flor', origen: {col: centro.col, fila: centro.fila}, rotacion: 0,
    celdas: cfg.celdas ? (() => { const c0 = hexACubo(centro); return cfg.celdas.flatMap(c => { const k = hexACubo(c); return [k.q - c0.q, k.r - c0.r]; }); })() : celdasFlor(radio).flatMap(c => [c.dq, c.dr]),
    color: /^#[0-9a-fA-F]{6}$/.test(cfg.color || '') ? cfg.color : (cfg.estado || /t[oó]xic/i.test(cfg.danoTipo || '') ? '#4C9A2A' : '#D9531E'),   // lo tóxico, verde (no el naranja del fuego)
    alfa: Number.isFinite(cfg.alfa) ? cfg.alfa : 40, solido: false, invisible: false,
    imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true,
    // P172 (dueño, 2026-10-07): con orden de turnos, la zona de alguien dura SUS turnos (zonasDelQueLaTiro, js/07): se va al empezar su N-ésimo
    // turno siguiente. ⏳ (2026-11-28) Sin la ronda de respaldo: el Mantenimiento cuenta solo si quien la tiró no está en el orden (o cayó).
    turnos: n, venceMant: Math.round(num(mantenimientoNumero)) + n,
    ...(!cfg.casteadorRef ? relojAlCrear(n, soyGM ? '' : undefined) : {}),   // ⏳ una zona puesta a mano por un jugador: sus turnos (el GM: por ronda)
    zona: true, zonaNombre: String(cfg.nombre || 'Zona').slice(0, 40),
    zonaCasteadorRef: String(cfg.casteadorRef || '').slice(0, 64), zonaCasteadorTipo: cfg.casteadorTipo === 'creep' ? 'creep' : 'pj',
    zonaResueltos: [], zonaEnMantenimiento: cfg.enMantenimiento !== false, zonaCadaPaso: !!cfg.cadaPaso,
    duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
  };
  if(cfg.amiga) datos.zonaAmiga = true;
  // 🔥 También le pega a quien la puso (el Muro de fuego, dueño 2026-12-01): va adentro de zonaEstado (`autor`), un campo que las reglas ya permiten.
  if(cfg.autor) cfg = {...cfg, estado: {...(cfg.estado || {}), autor: true}};
  if(cfg.estado && typeof aceiteResbalaEstado === 'function') cfg = {...cfg, estado: aceiteResbalaEstado(cfg.nombre, cfg.estado)};   // 🛢 resbala en cada paso (js/08)
  // 🧠 La zona de un creep bajo Control Mental es del bando de quien lo controla, aunque dure más que el control (dueño, 2026-12-14): se guarda en
  // zonaEstado (`bando`), si la zona ya lleva uno; si no, cuenta mientras siga el control (zonaBandoDe, js/08).
  if(cfg.casteadorTipo === 'creep' && cfg.casteadorRef && cfg.estado && typeof controlDeCreep === 'function' && controlDeCreep(String(cfg.casteadorRef))) cfg = {...cfg, estado: {...cfg.estado, bando: 'pj'}};
  if(cfg.dano){ datos.zonaDano = String(cfg.dano).slice(0, 12); if(cfg.ignoraDef) datos.zonaIgnoraDef = true; }
  if(cfg.estado && (cfg.estado.nombre || cfg.estado.revela || cfg.estado.porTirada || cfg.estado.cura || cfg.estado.duelo || cfg.estado.alEmpezar || cfg.estado.porPaso || cfg.estado.autor)) datos.zonaEstado = JSON.stringify(cfg.estado).slice(0, 300);   // (o solo revela: la Bombucha de talco, 2026-10-19; o solo la tabla «según la tirada», 2026-10-22; o solo «al empezar su turno»: la Varita del muro de fuego, P272, 2026-11-23)
  if(cfg.resistStat && Number.isFinite(cfg.resistValor)){ datos.zonaResistStat = String(cfg.resistStat).slice(0, 12); datos.zonaResistValor = Math.round(num(cfg.resistValor)); }
  // La tirada de la zona (2026-10-02, P143): el stat de quien la creó y su valor al crearla; se tira cada vez que afecta a alguien.
  else if(cfg.resistStat && cfg.tiraStat && Number.isFinite(cfg.tiraValor)){
    datos.zonaResistStat = String(cfg.resistStat).slice(0, 12);
    datos.zonaTiraStat = String(cfg.tiraStat).slice(0, 12);
    datos.zonaTiraValor = Math.round(num(cfg.tiraValor));
  }
  // Daño «la diferencia» y la tirada extra con su texto (2026-10-02): ver zonaResolverBanner.
  if(cfg.danoDif && datos.zonaResistStat){ datos.zonaDanoDif = true; if(cfg.ignoraDef) datos.zonaIgnoraDef = true; }
  if(cfg.danoTipo) datos.zonaDanoTipo = String(cfg.danoTipo).slice(0, 20);
  if(cfg.tiraExtra && (datos.zonaDano || datos.zonaDanoDif)) datos.zonaTiraExtra = String(cfg.tiraExtra).slice(0, 12);
  if(cfg.nota) datos.zonaNota = String(cfg.nota).slice(0, 200);
  if(['piso', 'ambos'].includes(cfg.altura)) datos.zonaAltura = cfg.altura;   // del aire es lo de siempre (2026-10-07)
  if(cfg.directo && (datos.zonaDano || datos.zonaDanoDif)) datos.zonaDirecto = true;   // daño directo: no lo frena la Defensa especial (2026-10-07)
  // (2026-10-08) afecta enseguida a los que ya están adentro (js/08 zonaInmediataRevisar) · es una luz (js/03: ilumina y deja ver lo oculto).
  if(cfg.inmediata) datos.zonaInmediata = true;
  if(cfg.luz) datos.zonaLuz = true;
  try{
    let nueva = null;
    try{ nueva = await coleccionElementos().add(datos); }
    catch(e){
      // ⏳ Sin las reglas nuevas (2026-11-28): primero sin cómo cuenta el reloj (cuenta la ronda).
      if(e.code === 'permission-denied' && conReloj(datos)){
        delete datos.relojModo; delete datos.relojDe;
        try{ nueva = await coleccionElementos().add(datos); toast(RELOJ_SIN_REGLAS); }catch(e2){ e = e2; }
      }
      if(!nueva){
      if(e.code !== 'permission-denied' || !(datos.zonaAltura || datos.zonaDirecto || datos.zonaInmediata || datos.zonaLuz)) throw e;
      const sinReglas = [datos.zonaAltura ? 'zonaAltura: quedó «del aire»' : '', datos.zonaDirecto ? 'zonaDirecto: la frena la Defensa especial' : '',
        datos.zonaInmediata ? 'zonaInmediata: afecta al entrar, no enseguida' : '', datos.zonaLuz ? 'zonaLuz: no ilumina' : ''].filter(Boolean).join(' · ');
      delete datos.zonaAltura; delete datos.zonaDirecto; delete datos.zonaInmediata; delete datos.zonaLuz; nueva = await coleccionElementos().add(datos);
      toast(`Ojo: faltan publicar las reglas (${sinReglas})`);
      }
    }
    toast(cfg.aviso || `🌫 ${cfg.nombre || 'Zona'} colocada: dura ${n} turno${n === 1 ? '' : 's'}`);   // (cfg.aviso: la Nube de mosquitos, js/152)
    if(nueva && typeof cfg.alCrear === 'function') try{ cfg.alCrear(nueva.id, {...datos}); }catch(err){ console.error('Zona: alCrear', err); }   // 💨 los Pedos Tóxicos (js/112)
    return true;
  }catch(err){
    console.error('No se pudo crear la zona:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore (zona)' : 'No se pudo colocar la zona');
    return false;
  }
}
// 🌫 La niebla de una varita (2026-10-05): un elemento `niebla` con turnos. Adentro se ve a 1; desde afuera no se ve a través ni adentro
// (salvo a los Marcados, que brillan) — ver tapadoPorNiebla y celdasVisionDe.
// ☁ Guarda quién la puso y con qué (P259 (3), dueño, 2026-11-22: «sí vale la pena»): `zonaCasteadorRef`/`zonaCasteadorTipo` (msg.fichaId,
// msg.casteadorTipo) y `zonaNombre` (msg.nombre). Son campos que las reglas ya aceptan en cualquier elemento: no hacen falta reglas nuevas. «Ver
// detalle» (js/127) lo muestra, salvo a la pantalla que no ve a quien la puso («Alguien»).
async function crearNiebla(centro, radio, msg){
  const n = Math.max(1, Math.round(num(msg.zonaTurnos)) || 3);
  const de = msg.fichaId ? {zonaCasteadorRef: String(msg.fichaId).slice(0, 64), zonaCasteadorTipo: msg.casteadorTipo === 'creep' ? 'creep' : 'pj'} : {};
  const con = msg.nombre ? {zonaNombre: String(msg.nombre).slice(0, 40)} : {};
  try{
    await coleccionElementos().add({
      tipo: 'flor', origen: {col: centro.col, fila: centro.fila}, celdas: celdasFlor(radio).flatMap(c => [c.dq, c.dr]), rotacion: 0,
      color: '#C9CED8', alfa: 70, solido: false, invisible: false, imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true, niebla: true,
      turnos: n, venceMant: Math.round(num(mantenimientoNumero)) + n, ...de, ...con,
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    toast(`🌫 ${msg.nombre || 'Niebla'}: dura ${n} turno${n === 1 ? '' : 's'}`);
  }catch(err){
    console.error('No se pudo poner la niebla:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore (niebla)' : 'No se pudo poner la niebla');
  }
}
// 🎯 Dónde se puede tirar (la Bombucha de talco, 2026-10-19; ☁ la Varita de niebla y la Bola de humo, P409, 2026-11-29: «dentro de tu Rango y que
// veas»): ZonaDetalle.dondeCae decide qué se mira y ZonaDetalle.dondeCaeAviso arma el aviso. → {yo, rango, ver, ok(h)} (ok avisa y devuelve false).
function zonaDondeCae(msg){
  const yo = msg.fichaId ? [...tokens.values()].find(x => x.fichaId === msg.fichaId && (x.tipo === 'creep') === (msg.casteadorTipo === 'creep')) : null;
  const dc = ZonaDetalle.dondeCae(msg);
  const rango = yo && dc.rango && typeof rangoDeToken === 'function' ? Math.round(num((rangoDeToken(yo) || {}).rng)) : 0;
  const ver = !!(yo && dc.ver);
  const ok = h => {
    const aviso = ZonaDetalle.dondeCaeAviso({distancia: yo ? distanciaHex(yo, h) : 0, rango, pideVer: ver, ve: ver && celdasVisionDe(yo).includes(nbPack(h.col, h.fila))});
    if(aviso){ toast(aviso); return false; }
    return true;
  };
  return {yo, rango, ver, ok};
}
// 🟦 Las casillas donde puede caer (js/144): a su Rango o menos y, si pide, que vea; la propia también (una nube encima de uno). Sin token, nada.
function zonaDondeCaeMarca(dc){
  if(!dc || !dc.yo || !(dc.rango > 0 || dc.ver)) return null;
  return {desde: dc.yo, conDesde: true, ...(dc.rango > 0 ? {rango: dc.rango} : {}), ...(dc.ver ? {ver: dc.yo} : {})};
}
function zonaPersistenteDeHabilidad(msg){
  const radio = Math.max(1, Math.round(num(msg.radio) || 1));
  if(msg.niebla){
    const dc = zonaDondeCae(msg);
    const pedir = () => {
      elegirDestino(h => { if(!dc.ok(h)){ pedir(); return; } crearNiebla(h, radio, msg); },
        `<b>🌫 ${msg.nombre ? esc(msg.nombre) + ': ' : ''}elegí dónde cae la nube</b> <span>${dc.rango > 0 ? `a ${dc.rango} o menos de vos (tu Rango), ` : ''}${dc.ver ? 'en una casilla que veas · ' : ''}clic en el mapa (${Combatiente.areaTxt(radio)}) · Esc o clic derecho cancelan</span>`, true, null, zonaDondeCaeMarca(dc));
      if(typeof areaPrevia === 'function') areaPrevia(radio, '#8a94a8');
    };
    pedir();
    return;
  }
  const cfg = {
    radio, turnos: msg.zonaTurnos, nombre: msg.nombre, amiga: msg.zonaAmiga, autor: msg.zonaAutor, dano: msg.zonaDano, ignoraDef: msg.zonaIgnoraDef,
    estado: msg.zonaEstado, resistStat: msg.resistStat, resistValor: msg.resistValor, enMantenimiento: msg.zonaEnMantenimiento !== false,
    casteadorRef: msg.fichaId, casteadorTipo: msg.casteadorTipo,
    danoDif: msg.zonaDanoDif, danoTipo: msg.zonaDanoTipo, tiraExtra: msg.zonaTiraExtra, nota: msg.zonaNota,
    tiraStat: msg.tiraStat, tiraValor: msg.tiraValor, altura: msg.zonaAltura, directo: !!msg.zonaDirecto, color: msg.zonaColor,
    cadaPaso: !!msg.zonaCadaPaso, inmediata: !!msg.zonaInmediata, luz: !!msg.zonaLuz,
  };
  // 💨 Con duelo por token (los Pedos Tóxicos, 2026-11-09, js/112): la marca va adentro del JSON de zonaEstado (las reglas de Firestore no dejan
  // sumar campos sueltos a los elementos) y, al crearla, esta pantalla arma la primera tanda de duelos cuando la nube termina de expandirse.
  if(msg.zonaDuelo){
    cfg.estado = {duelo: 1, ...(cfg.estado || {})};   // (adelante: el JSON se corta a 300 letras)
    cfg.alCrear = (id, datos) => { if(typeof zonaDueloAlCrear === 'function') zonaDueloAlCrear(id, datos); };
  }
  // 💨 Centrada en quien la usa (los Pedos Tóxicos, dueño, 2026-11-09: «que al ejecutarlo, la nube se coloque automáticamente consigo mismo como
  // centro del área»): no se marca ningún punto.
  if(msg.zonaEnMi){
    const yo = msg.fichaId ? [...tokens.values()].find(x => x.fichaId === msg.fichaId && (x.tipo === 'creep') === (msg.casteadorTipo === 'creep')) : null;
    if(!yo){ toast(`${msg.nombre || 'La zona'}: no encontré tu token en este mapa`); return; }
    crearElementoZona({col: yo.col, fila: yo.fila}, cfg);
    return;
  }
  // Una línea o un camino (2026-10-08): las casillas se marcan con clics y la zona ocupa justo esas.
  if(msg.zonaForma === 'linea'){ elegirCeldasEnLinea(msg.nombre, msg.zonaLargo, celdas => crearElementoZona(celdas[0], {...cfg, celdas}), '🔥'); return; }
  if(msg.zonaForma === 'camino'){
    const t = [...tokens.values()].find(x => x.fichaId === msg.fichaId && (x.tipo === 'creep') === (msg.casteadorTipo === 'creep'));
    elegirCamino(msg.nombre, msg.zonaLargo, t, celdas => crearElementoZona(celdas[0], {...cfg, celdas}));
    return;
  }
  if(msg.zonaForma === 'mancha'){
    const t = [...tokens.values()].find(x => x.fichaId === msg.fichaId && (x.tipo === 'creep') === (msg.casteadorTipo === 'creep'));
    elegirCamino(msg.nombre, msg.zonaLargo, t, celdas => crearElementoZona(celdas[0], {...cfg, celdas}), true);
    return;
  }
  // Dentro del Rango y a la vista de quien la usa (2026-10-19, la Bombucha de talco: `zonaAlcance: 'rango'`, `zonaSoloVisible`): si no, avisa y la vuelve a pedir.
  const dcZ = zonaDondeCae(msg), rangoZ = dcZ.rango, centroOk = dcZ.ok;
  if(rangoZ > 0 || dcZ.ver){
    const pedirZ0 = () => elegirDestino(h => { if(!centroOk(h)){ pedirZ(); return; } crearElementoZona(h, cfg); },
      `<b>🌫 ${msg.nombre ? esc(msg.nombre) + ': ' : ''}elegí dónde cae</b> <span>${rangoZ > 0 ? `a ${rangoZ} o menos de vos (tu Rango), ` : ''}en una casilla que veas · Esc o clic derecho cancelan</span>`, false, null, zonaDondeCaeMarca(dcZ));
    const pedirZ = () => { pedirZ0(); if(typeof areaPrevia === 'function') areaPrevia(radio, msg.zonaColor || '#7fbf6a'); };
    pedirZ();
    return;
  }
  elegirDestino(h => crearElementoZona(h, cfg), `<b>🌫 ${msg.nombre ? esc(msg.nombre) + ': marcá el centro' : 'Elegí el centro de la zona'}</b> <span>clic en el mapa (${Combatiente.areaTxt(radio)}) · Esc o clic derecho cancelan</span>`, true);
  if(typeof areaPrevia === 'function') areaPrevia(radio, msg.zonaColor || '#7fbf6a');
}
/* Casillas en línea recta (2026-10-08: el muro de fuego, el muro): el primer clic es donde empieza y el segundo, hacia dónde sigue (el lado más
   cercano a ese clic). Se corta antes de un Sólido. `fin(celdas)` con las casillas [{col, fila}]. */
function elegirCeldasEnLinea(nombre, largo, fin, icono){
  const n = Math.max(2, Math.min(8, Math.round(num(largo)) || 3)), nom = nombre ? esc(nombre) + ': ' : '';
  elegirDestino(h => {
    elegirDestino(h2 => {
      const vec = vecinosDeCasilla(h).map((v, i) => ({v, i})).sort((a, b) => distanciaHex(a.v, h2) - distanciaHex(b.v, h2))[0];
      const [dq, dr] = VECINO_LADO[vec.i], c0 = hexACubo(h), celdas = [];
      for(let k = 0; k < n; k++){
        const c = {col: cuboACol(c0.q + dq * k, c0.r + dr * k), fila: cuboAFila(c0.q + dq * k, c0.r + dr * k)};
        if(k && elementoSolidoEn(c.col, c.fila)) break;
        celdas.push(c);
      }
      fin(celdas);
    }, `<b>${icono || '➡'} ${nom}¿hacia dónde sigue?</b> <span>clic hacia ese lado (${n} casillas en línea) · Esc o clic derecho cancelan</span>`, true);
  }, `<b>${icono || '➡'} ${nom}marcá dónde empieza</b> <span>clic en una casilla · después, hacia dónde sigue · Esc o clic derecho cancelan</span>`, true);
}
/* Un camino libre (2026-10-08, el chorro de lava): casilla por casilla, cada una pegada a la anterior y sin Sólidos; la primera, a ⅓ de tu Rango o
   menos (si no, avisa y deja seguir). Esc o clic derecho: termina con las que ya marcaste. */
/* 🌿 `mancha` (la Enredadera del Summoner, dueño 2026-12-05: «5 casillas pegadas que dibuja el summoner; elige la forma»): cada casilla, pegada a
   CUALQUIERA de las ya marcadas (no solo a la última); la primera, dentro de tu Rango. El orden de los clics es el del trazo (la Enredadera crece así). */
function elegirCamino(nombre, largo, t, fin, mancha){
  const n = Math.max(2, Math.min(8, Math.round(num(largo)) || 4)), nom = nombre ? esc(nombre) + ': ' : '', celdas = [];
  const rg = t && typeof rangoDeToken === 'function' ? rangoDeToken(t) : null, max = rg ? Math.max(1, mancha ? Math.round(num(rg.rng)) : Math.ceil(num(rg.rng) / 3)) : 0;
  const pegada = h => mancha ? celdas.some(c => distanciaHex(c, h) === 1) : distanciaHex(celdas[celdas.length - 1], h) === 1;
  const vecinas = () => { if(!mancha) return vecinosDeCasilla(celdas[celdas.length - 1]); const m = new Map(); celdas.forEach(c => vecinosDeCasilla(c).forEach(v => m.set(v.col + ',' + v.fila, v))); return [...m.values()]; };
  const ico = mancha ? '🌿' : '🌋', maxTxt = mancha ? 'tu Rango' : '⅓ de tu Rango';
  const terminar = () => { if(celdas.length) fin(celdas.slice()); };
  const pedir = () => elegirDestino(h => {
    if(elementoSolidoEn(h.col, h.fila)){ toast('Ahí hay algo sólido: el camino no pasa'); pedir(); return; }
    if(celdas.some(c => c.col === h.col && c.fila === h.fila)){ toast('Esa casilla ya está en el camino'); pedir(); return; }
    if(celdas.length && !pegada(h)){ toast(mancha ? 'Tiene que estar pegada a alguna de las que ya marcaste' : 'Tiene que estar pegada a la anterior'); pedir(); return; }
    if(!celdas.length && t && max && distanciaHex(t, h) > max) toast(`⚠ Empieza a ${distanciaHex(t, h)}: más lejos que ${maxTxt} (${max})`);
    celdas.push(h);
    if(celdas.length < n) pedir(); else fin(celdas.slice());
  }, `<b>${ico} ${nom}${celdas.length ? `casilla ${celdas.length + 1} de ${n}` : 'marcá dónde empieza'}</b> <span>${celdas.length ? (mancha ? 'pegada a alguna de las marcadas' : 'pegada a la anterior') : `a ${max || maxTxt} o menos`} · Esc o clic derecho: ${celdas.length ? 'termina acá' : 'cancela'}</span>`, true, celdas.length ? terminar : null,
    celdas.length ? {lista: vecinas(), libre: 'solido', ok: c => !celdas.some(x => x.col === c.col && x.fila === c.fila)}   // 🟦 (js/144)
      : t && max ? {desde: t, rango: max, libre: 'solido'} : null);
  pedir();
}
// 🪤 Trampa de una habilidad ✨ automática (2026-09-30, pedido del dueño): quien la usa elige la casilla con un clic (antes quedaba
// sola al lado del token). El anuncio (sin la ubicación) ya lo publicó la ficha; la trampa la ve solo su bando (trampaDeMiBando).
// Las que dejan varias (2026-10-05, Varita de espinas: «3 casillas donde quieras»): un clic por cada una; Esc termina antes. Los pilares
// (Varita de los pilares) no son trampas: cada clic levanta un Sólido de 1 casilla con turnos. El portal con destino fijo (Varita del portal):
// primero la casilla que lo dispara y después adónde lleva. Si la casilla queda fuera del Rango de quien la usa, avisa y deja seguir.
function trampaDeHabilidad(msg){
  if(msg.trampa && msg.trampa.portal && msg.trampa.portal.colocador){ colocarGlifo(msg); return; }   // 🌀 el Glifo de teletransporte
  const t = msg.trampa || {}, cant = Math.max(1, Math.min(6, Math.round(num(t.cant)) || 1));
  const pilar = !!t.pilar, portal = t.portal && t.portal.fijo ? Math.max(1, Math.round(num(t.portal.rango)) || 4) : 0;
  // El muro (2026-10-08): `linea` pilares en línea recta (inicio y hacia dónde sigue); los que caen en una casilla ocupada no salen.
  if(pilar && Math.round(num(t.linea)) > 1){
    elegirCeldasEnLinea(msg.nombre, t.linea, async celdas => {
      let puestos = 0;
      for(const c of celdas){ try{ if(await levantarPilar(c, t)) puestos++; }catch(err){ console.error('No se pudo levantar el pilar:', err); } }
      toast(`🧱 ${msg.nombre}: ${puestos} de ${celdas.length} casilla${celdas.length === 1 ? '' : 's'} en línea`);
    }, '🧱');
    return;
  }
  const nom = msg.nombre ? esc(msg.nombre) + ': ' : '';
  let puestas = 0;
  const fin = () => { if(cant > 1 && puestas) toast(pilar ? `🧱 ${msg.nombre}: ${puestas} pilar${puestas === 1 ? '' : 'es'}` : `🪤 ${msg.nombre}: ${puestas} trampa${puestas === 1 ? '' : 's'} colocada${puestas === 1 ? '' : 's'}`); };
  const otra = i => {
    const cuenta = cant > 1 ? ` (${i + 1} de ${cant})` : '';
    (pilar ? elegirDestino : (cb, ...r) => elegirCasillaTrampa(msg, cb, ...r))(async h => {   // 🪤👁 con los conos de los rivales a la vista (js/79)
      // 🪤 Regla general (dueño, 2026-10-20): una trampa se coloca dentro del Rango de quien la pone y en una casilla que vea; si no, la vuelve a
      // pedir (como el Ojo de Kicillof y la Bombucha). Los pilares y el portal siguen con el aviso de siempre.
      if(!pilar && !portal){ const no = trampaFueraDeAlcance(msg, h); if(no){ toast(no); otra(i); return; } }
      else trampaAvisarAlcance(msg, h);
      // 👁 A la vista de un rival (dueño, 2026-11-03, js/79): se puede, pero la ve — Avanzar o Rechazar (vuelve a pedir la casilla). Los pilares, no.
      let vista = {ok: true, vistos: []};
      if(!pilar && typeof trampaConfirmarVista === 'function'){ vista = await trampaConfirmarVista(msg, h); if(!vista.ok){ toast('👁 Elegí otra casilla (o Esc para cancelar)'); otra(i); return; } }
      // 🪤 El límite (nivel + 1 por tipo, 2026-10-27, js/79): si ya está en el tope, elige cuál de las suyas se desarma; si cancela, no se coloca.
      if(!pilar && msg.fichaId && typeof trampaLimite === 'function' && !(await trampaLimite(msg, String(t.nombre || msg.nombre || '').trim()))){ toast(`🪤 ${msg.nombre}: no se colocó`); fin(); return; }
      try{
        if(pilar){
          if(!(await levantarPilar(h, t))){ otra(i); return; }   // casilla ocupada: la vuelve a pedir
        }else if(portal){ portalElegirDestino(msg, t, h, portal, vista); return; }
        else{
          const r = await TokensAuto.colocarTrampas({fichaId: msg.fichaId, tipoToken: msg.tipoToken || 'pj', trampa: {...t, cant: 1}, mapaId: mapaMostrado, celda: {col: h.col, fila: h.fila},
            ...(vista.vistos.length ? {descubierta: true} : {})});
          if(!r.colocadas){ toast(`🪤 ${msg.nombre}: no se pudo colocar`); return; }
          if(vista.vistos.length && typeof trampaAnunciarVista === 'function') trampaAnunciarVista(msg, vista.vistos, t.nombre || msg.nombre);
          else if(typeof trampaPedirPercepcion === 'function' && r.ids && r.ids[0]) trampaPedirPercepcion(trampaTokenDe(msg), r.ids[0], trampaCeldasPrevias({...msg, trampa: {...t, cant: 1}}, h)).catch(err => console.error('Percepción de la trampa:', err));   // 🔎 js/116
          if(cant === 1) toast(`🪤 ${msg.nombre}: trampa colocada`);
        }
        puestas++;
      }catch(err){ console.error('No se pudo colocar:', err); toast(pilar ? 'No se pudo levantar el pilar — revisá la consola' : 'No se pudo colocar la trampa — revisá la consola'); return; }
      if(i + 1 < cant) otra(i + 1); else fin();
    }, `<b>${pilar ? '🧱' : portal ? '🌀' : '🪤'} ${nom}${pilar ? 'elegí dónde sale el pilar' : portal ? 'elegí la casilla que dispara el portal' : 'elegí dónde colocar la trampa'}${cuenta}</b> <span>${pilar || portal ? 'clic en el mapa' : 'dentro de tu Rango, en una casilla que veas'} · Esc o clic derecho ${i ? 'terminan' : 'cancelan'}</span>`, true, i ? fin : null);
  };
  otra(0);
}
// Una trampa (dueño, 2026-10-20: «las trampas se colocan dentro del rango y dentro del campo visible»): → el motivo si esa casilla no sirve, o ''.
// Sin el token de quien la pone en el mapa, no se mira nada.
function trampaFueraDeAlcance(msg, h){
  const mio = [...tokens.values()].find(x => x.fichaId === msg.fichaId && x.tipo === (msg.tipoToken || 'pj'));
  if(!mio) return '';
  const rr = typeof rangoDeToken === 'function' ? rangoDeToken(mio) : null, rng = rr ? Math.round(num(rr.rng)) : 0, d = distanciaHex(mio, h);
  if(rng > 0 && d > rng) return `⚠ Esa casilla queda a ${d}: la trampa se coloca dentro de tu Rango (${fmt(rng)})`;
  if(!celdasVisionDe(mio).includes(nbPack(h.col, h.fila))) return '⚠ Esa casilla no la ves: la trampa se coloca en tu campo de visión';
  // 👁 A la vista de un rival ya no se bloquea acá (dueño, 2026-11-03): se pregunta Avanzar / Rechazar (trampaConfirmarVista, js/79).
  return '';
}
/* 🪤 Una trampa consumible (2026-10-20, dueño: la misma regla que todas): se elige la casilla con un clic, dentro del Rango y a la vista de quien
   la pone; antes quedaba al lado del token y se arrastraba a donde fuera. → Promise<bool>: true si quedó colocada (si se cancela, no se gasta). */
function trampaConsumibleEnMapa(msg){
  const nombre = msg.nombre || (msg.trampa && msg.trampa.nombre) || 'Trampa';
  const mio = [...tokens.values()].find(x => x.fichaId === msg.fichaId && x.tipo === (msg.tipoToken || 'pj'));
  if(!mio){ toast(`🪤 ${nombre}: ${msg.tipoToken === 'creep' ? 'el creep' : 'tu personaje'} no tiene token en este mapa — no se usó`); return Promise.resolve(false); }
  return new Promise(res => {
    const pedir = () => elegirCasillaTrampa(msg, async h => {   // 🪤👁 con los conos de los rivales a la vista (js/79)
      const no = trampaFueraDeAlcance(msg, h);
      if(no){ toast(no); pedir(); return; }
      // 👁 A la vista de un rival (dueño, 2026-11-03, js/79): Avanzar (la ve) o Rechazar (otra casilla).
      const vista = typeof trampaConfirmarVista === 'function' ? await trampaConfirmarVista(msg, h) : {ok: true, vistos: []};
      if(!vista.ok){ toast('👁 Elegí otra casilla (o Esc para cancelar: no se gasta)'); pedir(); return; }
      try{
        const r = await TokensAuto.colocarTrampas({fichaId: msg.fichaId, tipoToken: msg.tipoToken || 'pj', trampa: {...msg.trampa, cant: 1},
          ...(msg.item ? {item: msg.item} : {}), mapaId: mapaMostrado, celda: {col: h.col, fila: h.fila}, ...(vista.vistos.length ? {descubierta: true} : {})});
        if(!r.colocadas){ toast(`🪤 ${nombre}: no se pudo colocar ahí — no se usó`); res(false); return; }
        if(vista.vistos.length && typeof trampaAnunciarVista === 'function') trampaAnunciarVista(msg, vista.vistos, nombre);
        else if(typeof trampaPedirPercepcion === 'function' && r.ids && r.ids[0]) trampaPedirPercepcion(trampaTokenDe(msg), r.ids[0], trampaCeldasPrevias(msg, h)).catch(err => console.error('Percepción de la trampa:', err));   // 🔎 js/116
        toast(`🪤 ${nombre}: trampa colocada`);
        res(true);
      }catch(err){ console.error('No se pudo colocar la trampa:', err); toast('No se pudo colocar la trampa — revisá la consola'); res(false); }
    }, `<b>🪤 ${esc(nombre)}: elegí dónde colocar la trampa</b> <span>dentro de tu Rango, en una casilla que veas · Esc o clic derecho cancelan (no se gasta)</span>`, true,
    () => { toast(`🪤 ${nombre}: no se colocó — no se gastó`); res(false); });
    pedir();
  });
}
// Los pilares y el portal: si la casilla queda fuera del Rango de quien la usa, avisa (la mesa decide), no bloquea.
function trampaAvisarAlcance(msg, h){
  const mio = [...tokens.values()].find(x => x.fichaId === msg.fichaId && x.tipo === (msg.tipoToken || 'pj'));
  const rr = mio && typeof rangoDeToken === 'function' ? rangoDeToken(mio) : null;
  const d = mio ? distanciaHex(mio, h) : 0;
  if(rr && rr.rng > 0 && d > rr.rng) toast(`⚠ Esa casilla queda a ${d}: fuera de tu Rango (${fmt(rr.rng)})`);
}
// Un pilar de piedra (Varita de los pilares): Sólido de 1 casilla, visible para todos, que se va solo a los `turnos` turnos. → false si no hay lugar.
async function levantarPilar(h, t){
  if(elementoSolidoEn(h.col, h.fila) || [...tokens.values()].some(x => x.col === h.col && x.fila === h.fila)){ toast('Esa casilla no está libre (hay un token o un Sólido): elegí otra'); return false; }
  const n = Math.max(1, Math.round(num(t.turnos)) || 3);
  await coleccionElementos().add({
    tipo: 'libre', origen: {col: h.col, fila: h.fila}, celdas: [0, 0], rotacion: 0,
    color: /^#[0-9a-fA-F]{6}$/.test(t.color || '') ? t.color : '#7A6A58', alfa: 90, solido: true, invisible: false, imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true,
    turnos: n, venceMant: Math.round(num(mantenimientoNumero)) + n,
    duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
  });
  return true;
}
// El destino del portal (Varita del portal): a `rango` casillas o menos de la casilla que lo dispara; la trampa guarda los dos puntos.
function portalElegirDestino(msg, t, h, rango, vista){
  elegirDestino(async d => {
    if(distanciaHex(h, d) > rango || (d.col === h.col && d.fila === h.fila)){ toast(`El destino tiene que estar a ${rango} casillas o menos del portal (y no en el mismo lugar)`); portalElegirDestino(msg, t, h, rango, vista); return; }
    try{
      const vistos = (vista && vista.vistos) || [];
      const r = await TokensAuto.colocarTrampas({fichaId: msg.fichaId, tipoToken: msg.tipoToken || 'pj', trampa: {...t, cant: 1, portal: {rango, destino: d.col + ',' + d.fila}}, mapaId: mapaMostrado, celda: {col: h.col, fila: h.fila},
        ...(vistos.length ? {descubierta: true} : {})});
      if(r.colocadas && vistos.length && typeof trampaAnunciarVista === 'function') trampaAnunciarVista(msg, vistos, t.nombre || msg.nombre);
      toast(r.colocadas ? `🌀 ${msg.nombre}: portal colocado (lleva ${distanciaHex(h, d)} casillas más allá)` : `🌀 ${msg.nombre}: no se pudo colocar`);
    }catch(err){ console.error('No se pudo colocar el portal:', err); toast('No se pudo colocar el portal — revisá la consola'); }
  }, `<b>🌀 ${msg.nombre ? esc(msg.nombre) + ': ' : ''}elegí adónde lleva el portal</b> <span>clic en una casilla a ${rango} o menos de la trampa · Esc o clic derecho cancelan</span>`, false, null, {desde: h, rango, libre: 'solido'});
}
/* 🌀 El Glifo de teletransporte (dueño, 2026-10-19: «tanto el trigger como el destino deben estar dentro del rango de quien coloca la trampa;
   de uso único»): una trampa con `portal.colocador`. Se pide con un clic la casilla del glifo y después la del destino, las dos a su Rango o
   menos de quien lo coloca (si no, avisa y la vuelve a pedir); el GM, sin token, sin límite. El destino queda fijo (`portal.destino`): quien lo
   pisa aparece ahí, y el glifo se gasta. msg = {fichaId, tipoToken, nombre, trampa, item (el consumible, JSON)}. → Promise<bool> (false: se
   canceló; un consumible no se gasta). */
async function colocarGlifo(msg){
  const t = msg.trampa || {}, nombre = msg.nombre || t.nombre || 'Glifo';
  const mio = msg.fichaId ? [...tokens.values()].find(x => x.fichaId === msg.fichaId && x.tipo === (msg.tipoToken || 'pj')) : null;
  if(msg.fichaId && !mio){ toast(`🌀 ${nombre}: tu personaje no tiene token en el mapa en juego — no se usó`); return false; }
  const rr = mio && typeof rangoDeToken === 'function' ? rangoDeToken(mio) : null;
  const rango = rr && num(rr.rng) > 0 ? Math.round(num(rr.rng)) : 0;   // 0: sin límite (lo pone el GM)
  const dentro = c => !rango || distanciaHex(mio, c) <= rango;
  const marcaG = mio && rango ? {desde: mio, rango, conDesde: false} : null;   // 🟦 dentro de su Rango (js/144)
  const pedir = (texto, libre, ok, conos) => new Promise(res => {
    const una = () => (conos ? (cb, ...r) => elegirCasillaTrampa(msg, cb, ...r) : elegirDestino)(c => { if(!ok(c)){ una(); return; } res(c); }, texto, libre, () => res(null), marcaG && !conos ? {...marcaG, libre: 'solido', ok: c => !h || c.col !== h.col || c.fila !== h.fila} : marcaG);
    una();
  });
  const lim = rango ? `a ${rango} o menos de ${esc(nombreDe(mio))} (su Rango)` : 'clic en el mapa';
  const fuera = c => { if(dentro(c)) return false; toast(`⚠ Esa casilla queda a ${distanciaHex(mio, c)}: tiene que estar dentro del Rango (${rango})`); return true; };
  // 👁 El glifo es una trampa: a la vista de un rival se puede, pero la ve (dueño, 2026-11-03; js/79): Avanzar o Rechazar (otra casilla). El destino, sí puede verse.
  let h = null, vista = {ok: true, vistos: []};
  for(;;){
    h = await pedir(`<b>🌀 ${esc(nombre)}: elegí la casilla del glifo</b> <span>${lim} · Esc o clic derecho cancelan</span>`, true, c => !fuera(c), true);
    if(!h) return false;
    vista = typeof trampaConfirmarVista === 'function' ? await trampaConfirmarVista({...msg, trampa: {...t, cant: 1}}, h) : {ok: true, vistos: []};
    if(vista.ok) break;
    toast('👁 Elegí otra casilla (o Esc para cancelar)');
  }
  const d = await pedir(`<b>🌀 ${esc(nombre)}: elegí adónde manda</b> <span>${lim} · Esc o clic derecho cancelan</span>`, false, c => {
    if(c.col === h.col && c.fila === h.fila){ toast('El destino no puede ser la misma casilla del glifo'); return false; }
    return !fuera(c);
  });
  if(!d) return false;
  try{
    const r = await TokensAuto.colocarTrampas({fichaId: msg.fichaId, tipoToken: msg.tipoToken || 'pj', mapaId: mapaMostrado, celda: {col: h.col, fila: h.fila},
      trampa: {...t, cant: 1, portal: {rango: Math.max(1, distanciaHex(h, d)), destino: d.col + ',' + d.fila}}, ...(msg.item ? {item: msg.item} : {}),
      ...(vista.vistos.length ? {descubierta: true} : {})});
    if(r.colocadas && vista.vistos.length && typeof trampaAnunciarVista === 'function') trampaAnunciarVista(msg, vista.vistos, nombre);
    toast(r.colocadas ? `🌀 ${nombre}: colocado (manda ${distanciaHex(h, d)} casillas más allá)` : `🌀 ${nombre}: no se pudo colocar`);
    return !!r.colocadas;
  }catch(err){ console.error('No se pudo colocar el glifo:', err); toast('No se pudo colocar el glifo — revisá la consola'); return false; }
}
// Habilidad que invoca (2026-10-02): la ficha ya despertó (o copió) la invocación (FichaAcciones.invocarConHab); acá se elige la casilla
// donde aparece. Si ya tiene token en este mapa (el de cuando se durmió) se mueve ahí; si no, se crea. La mesa se entera por la Crónica.
function invocacionDeHabilidad(msg){
  const nombre = String(msg.nombre || 'Invocación').slice(0, 40);
  // 👁 Dentro del Rango y a la vista de quien lo invoca (2026-10-20, dueño, el Ojo de Kicillof; lo mismo que la Bombucha de talco).
  const dueno = msg.lugar === 'rango' && msg.fichaId ? [...tokens.values()].find(t => t.tipo === 'pj' && t.fichaId === msg.fichaId) : null;
  if(msg.lugar === 'rango' && !dueno){ toast(`${nombre}: tu token no está en este mapa — poné su token a mano, dentro de tu Rango`); return; }
  const rng = dueno && typeof rangoDeToken === 'function' ? Math.max(1, Math.round(num((rangoDeToken(dueno) || {}).rng))) : 0;
  const pedir = () => elegirDestino(async h => {
    if(dueno && distanciaHex(dueno, h) > rng){ toast(`⚠ Esa casilla queda a ${distanciaHex(dueno, h)}: tiene que estar dentro de tu Rango (${rng})`); pedir(); return; }
    if(dueno && !celdasVisionDe(dueno).includes(nbPack(h.col, h.fila))){ toast('⚠ Esa casilla no la ves: tiene que estar en tu campo de visión'); pedir(); return; }
    try{
      let id = null;
      tokens.forEach((t, k) => { if(t.fichaId === msg.ref) id = k; });
      if(id) await coleccionTokens().doc(id).update({col: h.col, fila: h.fila, ruta: firebase.firestore.FieldValue.delete()});
      else await crearToken({nombre, color: /^#[0-9a-fA-F]{6}$/.test(msg.color || '') ? msg.color : '#9B7BD4', tipo: 'pj', fichaId: msg.ref, col: h.col, fila: h.fila});
      if(msg.anim === 'mosquitos' && typeof mosqZonaPoner === 'function') mosqZonaPoner(msg, h);   // 🦟 la zona de la flor, pegada a la Nube (js/152)
      momentoAbrir({tipo: 'invocacion', icono: '🔮', titulo: `${msg.quien || 'Alguien'} invocó a ${nombre}`,
        resultado: `con «${msg.habilidad || 'una habilidad'}»${num(msg.turnos) ? ` · dura ${fmt(num(msg.turnos))} turnos` : ''}`, estado: 'listo',
        ...(msg.anim ? {datos: {ref: msg.ref, anim: String(msg.anim).slice(0, 20)}} : {})});   // 🪂 su dibujo al aparecer (el Duende aguatero: js/154)
    }catch(err){ console.error('No se pudo poner la invocación en el mapa:', err); toast('No se pudo poner la invocación en el mapa — ponela a mano'); }
  }, `<b>🔮 ${esc(nombre)}: elegí dónde aparece</b> <span>${dueno ? `a ${rng} o menos de vos (tu Rango), en una casilla que veas` : 'clic en el mapa'} · Esc o clic derecho cancelan</span>`, true,
  () => toast(`${nombre} quedó invocada sin lugar: poné su token a mano`), dueno ? {desde: dueno, rango: rng, ver: dueno, libre: 'token'} : null);
  pedir();
}
// 🌫 Zonas con efectos persistentes: el asistente paso a paso (comun/asistente-zona.js, 2026-09-28, pedido del
// dueño). Cualquier miembro lo puede usar (mismo criterio que Formas libres y Trampas); el casteador queda como
// "el bando de quien la coloca" (el GM = rival de los PJ; un jugador = rival de los creeps), no un token puntual.
// El zonaEstado de una zona del asistente: su estado (si deja uno) + cómo pega (P295, 2026-11-25). → null si no hay nada que guardar.
function zonaModoAsistente(r){
  const e = {...(r && r.estado ? r.estado : {}), ...(r && r.enMantenimiento !== false ? {alEmpezar: true} : {}), ...(r && r.altura === 'piso' ? {porPaso: true} : {})};
  return Object.keys(e).length ? e : null;
}
function abrirAsistenteZonaNueva(){
  if(borradorElemento) consolidarBorradorElemento();
  desactivarHerramienta();
  AsistenteZona.abrir({
    colores: COLORES,
    alTerminar: r => {
      const radio = Math.max(1, Math.min(6, Math.round(num(r.radio)) || 1));
      elegirDestino(h => crearElementoZona(h, {
        radio, turnos: r.turnos, nombre: r.nombre, color: r.color, alfa: r.alfa, amiga: r.amiga, dano: r.dano, ignoraDef: r.ignoraDef,
        danoTipo: r.dano ? ({toxico: 'tóxico', rayo: 'eléctrico', fisico: 'físico'})[r.tipoDano] || r.tipoDano || '' : '',   // 🔥 el elemento elegido en el asistente (2026-11-21, visto en el mapa: no se guardaba, y una zona «de fuego» hecha a mano no tenía elemento: ni resistencia, ni «INMUNE AL FUEGO»)
        // 🔥 (P295, dueño, 2026-11-25) Pega al entrar y AL EMPEZAR EL TURNO de quien está adentro (`alEmpezar`; sin orden de turnos, al pasar de ronda),
        // ya no en cada Mantenimiento; solo de piso, además una vez por cada paso que da adentro (`porPaso`, entrar es el primero: P333) y la frena la
        // Suela gruesa (`suelaFrena`, js/08). Piso y aire (o del aire), sin eso. Va adentro del JSON de zonaEstado (sin reglas nuevas). Las ya puestas,
        // como estaban.
        estado: zonaModoAsistente(r), resistStat: r.resistStat, resistValor: r.resistValor, enMantenimiento: r.enMantenimiento,
        cadaPaso: r.altura === 'piso' ? false : r.cadaPaso, altura: r.altura,
        casteadorRef: '', casteadorTipo: soyGM ? 'creep' : 'pj',
      }), `<b>🌫 ${esc(r.nombre)}: marcá el centro</b> <span>clic en el mapa (${Combatiente.areaTxt(radio)}) · Esc o clic derecho cancelan</span>`, true);
      if(typeof areaPrevia === 'function') areaPrevia(radio, r.color);
    },
  });
}

window.addEventListener('message', e => {
  if(e.origin !== location.origin || !e.data || e.source !== $('#botonera-marco').contentWindow) return;
  if(!MensajesMapa.conocido(e.data.tipo)) console.warn(`Llegó del marco un mensaje sin registrar: «${e.data.tipo}» (comun/mensajes-mapa.js)`);
  if(e.data.tipo === 'muerte-estado'){   // la ficha (iframe) avisa que su personaje está inconsciente: el filtro rojo cubre todo el mapa
    muerteIframe = e.data.activo ? {activo: true, turnos: e.data.turnos, definitivo: !!e.data.definitivo} : null;
    actualizarMuerteMapa();
    return;
  }
  if(e.data.tipo === 'botonera-lista' || e.data.tipo === 'acciones-lista'){
    botonera.lista = true;
    $('#botonera-cargando').hidden = true;
    if(!$('#botonera-capa').hidden) enfocarBotonera();   // precargada por detrás: no le saca el teclado al mapa
    // Lo que se pidió mientras cargaba (por ejemplo, agregar un estado).
    if(botonera.pendiente){
      MensajesMapa.alMarco($('#botonera-marco'), botonera.pendiente);
      botonera.pendiente = null;
    }
  }
  if(e.data.tipo === 'botonera-cerrada' || e.data.tipo === 'acciones-cerrada') cerrarBotonera();
  if(e.data.tipo === 'zona-habilidad') zonaDeHabilidad(e.data);
  if(e.data.tipo === 'portal-habilidad') portalDeHabilidad(e.data);
  if(e.data.tipo === 'acelerador-habilidad' && typeof aceleradorDeHabilidad === 'function') aceleradorDeHabilidad(e.data);
  if(e.data.tipo === 'transfusion-habilidad' && typeof transfusionDeHabilidad === 'function') transfusionDeHabilidad(e.data);
  if(e.data.tipo === 'transferir-sp-habilidad' && typeof transferirSpDeHabilidad === 'function') transferirSpDeHabilidad(e.data);   // 🔋 (js/45)
  if(e.data.tipo === 'cambio-guardia-habilidad' && typeof cambioGuardiaDeHabilidad === 'function') cambioGuardiaDeHabilidad(e.data);   // 🔄 (js/102)
  if(e.data.tipo === 'blink-habilidad') blinkDeHabilidad(e.data);
  if(e.data.tipo === 'bomba-humo-habilidad') bombaDeHumo(e.data);   // 💨 (js/57)
  if(e.data.tipo === 'caos-habilidad') caosDeHabilidad(e.data);
  if(e.data.tipo === 'zona-persistente-habilidad') zonaPersistenteDeHabilidad(e.data);
  if(e.data.tipo === 'trampa-habilidad') trampaDeHabilidad(e.data);
  if(e.data.tipo === 'invocacion-habilidad') invocacionDeHabilidad(e.data);
  if(e.data.tipo === 'duelo-elegir-objetivo') dueloElegirObjetivoMapa(e.data);
  if(e.data.tipo === 'duelo-reroll-info-res') Duelo.recibirRerollInfo(e.data.id, e.data.lado, e.data.info);   // ¿tiene una moneda de re-roll quien tira?
  if(e.data.tipo === 'duelo-vista-res') Duelo.recibirVista(e.data.id, e.data.campo, e.data.vista);   // el dado y el 🔍 de un botón del duelo
  if(e.data.tipo === 'duelo-flash-res') Duelo.recibirFlash(e.data.id, e.data.campo, e.data.opciones);   // los Flash que tiene quien va a tirar
  if(e.data.tipo === 'duelo-opciones-res') Duelo.recibirOpciones(e.data.id, e.data.opciones);   // las opciones de defensa que calculó la ficha del defensor
  // La ficha o GM Tools (en el marco) abrió o cerró algo: comun/embebido.js lo avisa solo (paso 4, 2026-09-30). Abierto: se
  // muestra la capa, encima del duelo; cerrado: se saca, para que el marco transparente no tape el mapa.
  if(e.data.tipo === 'embebido-cerrado'){ cerrarBotonera(); return; }
  if(e.data.tipo === 'duelo-ui-visible' || e.data.tipo === 'embebido-abierto'){   // un cartelito (Nitros, sobrepeso, Flash…) o una ventana
    $('#botonera-capa').hidden = false;
    const duelo = document.getElementById('duelo-fondo');   // encima del cuadro del duelo, solo si hay uno a la vista
    if(e.data.tipo === 'duelo-ui-visible' || (duelo && getComputedStyle(duelo).display !== 'none')) $('#botonera-capa').classList.add('sobre-duelo');
    ubicarBotoneraCapa();
    enfocarBotonera();
  }
});

/* ---------- Duelo paso a paso (comun/duelo.js) ----------
   Atacar desde la Botonera/Acciones le pide al mapa que elija el objetivo con un CLIC sobre el token (reutiliza elegirDestino: se toca la casilla
   del token). El duelo se crea y su cuadro se abre solo para todos. Cada uno tira desde su iframe: el mapa se lo pide sin mostrarlo. */
// Cartel flotante (donde salen los avisos) mientras hay que elegir el objetivo: se ve hasta que se elige, se cancela o se toca «Sin objetivo».
// `extra` (2026-10-09, el disparo): una segunda línea con lo que brilla y la distancia ideal (antes quedaba en el cartel escondido de abajo).
function dueloAvisoObjetivo(nombre, conSuelto, alSuelto, hab, extra){
  let el = $('#duelo-objetivo');
  if(!el){
    el = document.createElement('div');
    el.id = 'duelo-objetivo';
    // ⬛ (2026-12-18, dueño: «aparecen dos cuadros con la misma información… dejemos solo el de fondo negro, con ese estilo y tamaño… alineado abajo… que se
    // extienda a lo ancho»): el estilo, en mapa.css (#duelo-objetivo); el cartel de arriba (#colocando-aviso) se esconde mientras está este.
    el.className = 'duelo-objetivo';
    ($('#lienzo-caja') || document.body).appendChild(el);
  }
  el.hidden = false;
  const av = $('#colocando-aviso'); if(av && !colocando) av.hidden = true;
  el.innerHTML = `<span class="do-txt">${hab ? '✨' : '⚔'} <b>${esc(nombre || 'Atacar')}</b>: ${hab ? 'elegí el objetivo de <b>' + esc(hab) + '</b>' : 'elegí a quién atacás'} — <b>clic sobre el token</b> <span class="do-tenue">· Esc o clic derecho cancelan</span>${extra ? ` <span class="do-tenue">· ${extra}</span>` : ''} <span class="do-tenue">· 🗺 Para buscarlo: arrastrá el mapa, usá las flechas del teclado o la rueda (zoom)</span></span>`;   // sin «🔭 Ver mis objetivos» ni «Sin objetivo · tirada suelta» (2026-12-18, dueño: «no son necesarios»)
}
/* Alcance del ataque o de la habilidad (2026-09-27, pedido del dueño): NO restringe a quién se puede apuntar; mientras se elige el objetivo, los tokens que están a
   tu alcance (casilleros desde tu token) «laten» con un brillo dorado. `ataque.alcance` lo calcula la página de quien actúa: cuerpo a cuerpo = 1 (más el Alcance del arma),
   armas de rango y lo especial = el Rango (Destreza). Sin alcance (0) no se resalta nada. */
let objetivosResaltados = null;
// ¿"t" es rival de quien castea (yo)? Mismo criterio que ya usaban los hechizos de área (dueloElegirAreaMapa,
// 2026-09-27): los personajes atacan creeps y los creeps atacan personajes — no depende de quién mira el mapa.
// 🧠 Control Mental (dueño, 2026-12-14: «mientras está controlado, cuenta como del bando de quien lo controla»): un creep bajo control (js/164) es del
// bando de los personajes mientras dure; sus áreas les pegan a los creeps y no a los personajes.
function bandoDeToken(x){
  if(!x) return '';
  const ref = x.fichaId || x.ref;
  if(x.tipo === 'creep') return ref && typeof controlDeCreep === 'function' && controlDeCreep(ref) ? 'pj' : 'creep';
  return 'pj';
}
function dueloEsRival(yo, t){
  if(!t || (t.tipo !== 'pj' && t.tipo !== 'creep')) return false;
  return bandoDeToken(yo) !== bandoDeToken(t);
}
// `minimo` (2026-10-09, el arco): brillan solo los que están a esa distancia o más.
function dueloResaltarObjetivos(propio, alcance, esValido, minimo = 0){
  objetivosResaltados = null;
  const n = Math.round(num(alcance));
  if(!(n > 0)){ pedirDibujo(); return 0; }
  const mio = [...tokens.values()].find(propio);
  if(!mio){ pedirDibujo(); return 0; }
  const set = new Set();
  tokens.forEach((t, id) => {
    if(propio(t) || (t.oculto && !soyGM) || t.bajoTierra || etereoDe(t)) return;   // 🕳 bajo tierra / 👁 etéreo: no se lo puede elegir
    if(!areaManejoToken(t) && escondidoParaMi(t)) return;   // 🙈 escondido (en sigilo, invisible, en una nube): no brilla, ni con el 👁 del GM (P322, P391)
    if(esValido && !esValido(t)) return;
    const d = typeof distanciaAObjetivo === 'function' ? distanciaAObjetivo(mio, t) : distanciaHex({col: mio.col, fila: mio.fila}, {col: t.col, fila: t.fila});   // 🦟 a la Nube, hasta su flor (js/152)
    if(d <= n && d >= minimo) set.add(id);
  });
  objetivosResaltados = set;
  pedirDibujo();
  return set.size;
}
function dueloAvisoObjetivoOcultar(){ if(typeof debilApuntarFin === 'function') debilApuntarFin(); const el = $('#duelo-objetivo'); if(el) el.hidden = true; if(objetivosResaltados){ objetivosResaltados = null; pedirDibujo(); } if(typeof tiroTerminar === 'function') tiroTerminar(); }

/* 🙈 Ceguera (dueño, 2026-10-20): «no te permita, por más que uno físicamente vea cosas en el mapa, seleccionar objetivos a más de dos casilleros».
   Avisa y ofrece «Hacerlo igual (lo decide la mesa)», como el resto de las reglas del mapa. → true si sigue. */
const cegueraDe = t => !!t && Combatiente.ciego(confusionEstadosDe(t));
async function cegueraPermite(mio, destino){
  if(!mio || !destino || !cegueraDe(mio)) return true;
  const d = distanciaHex(mio, destino);
  if(d <= Combatiente.CEGUERA_VISION) return true;
  const si = await AvisoCombate.preguntar(`${nombreDe(mio)} está ciego: no ve más allá de ${Combatiente.CEGUERA_VISION} casillas y eso queda a ${d}. ¿Apuntar igual? (lo decide la mesa)`,
    {icono: '🙈', titulo: 'Ciego', si: 'Apuntar igual', no: 'Elegir otro'});
  if(si) mesaLinea(`🙈 ${nombreDe(mio)} apuntó ciego a ${d} casillas (lo decidió la mesa)`, 'alerta-roja');
  return !!si;
}
/* 🎯 Habilidades que solo rinden contra ciertos objetivos (dueño, 2026-10-23: «que te muestre los objetivos que califican»): cada condición es
   una función (ataque, t) → null (no le toca a este ataque) | {ok: true} | {ok: false, motivo}. Al elegir el objetivo brillan solo los que
   califican; uno que no califica se puede elegir igual (avisa y deja seguir: va como un ataque común). La suman los archivos de cada habilidad
   (el Remate, js/69). */
const OBJETIVO_CONDICIONES = [];
function objetivoCalifica(ataque, t){
  for(const f of OBJETIVO_CONDICIONES){ let r = null; try{ r = f(ataque, t); }catch(err){ console.error('Condición de objetivo:', err); } if(r) return r; }
  return null;
}
// 💚 ¿Es una curación? (todos sus efectos curan): el caído no brilla, no se elige y el área no lo cuenta.
function habEsCura(hab){ const ef = (hab && hab.efectos) || []; return ef.length > 0 && ef.every(e => e && e.cura); }
function dueloElegirObjetivoMapa(msg){
  const yo = msg.yo, ataque = msg.ataque;
  // 🛡 El aguante también se descarga con una habilidad que es un ataque con el arma (dueño, 2026-11-08: «todos los skills que van como ensamblados
  // al ataque, si vienen con el bono del aguante, se deben sumar»): el cartel, el cobro y los dados de más (js/56); después vuelve acá.
  // 🌀 El Barrido / Remolino sin nadie a la vista al alcance: «¿Querés ejecutarlo igual?» antes de todo, también del aguante y del paso (js/108, P405).
  if(ataque && ataque.barrido && !msg.barridoObjetivo && typeof barridoPreguntaAntes === 'function' && barridoPreguntaAntes(msg)) return;
  if(ataque && ataque.tipo === 'habilidad-arma' && !msg.aguanteHecho && typeof aguanteParaHabilidad === 'function' && aguanteParaHabilidad(msg)) return;
  // 🌀 El Barrido / Coletazo (dueño, 2026-11-08): se elige el primer rival y sigue un ataque por cada uno al lado, en el sentido del giro (js/108).
  if(ataque && ataque.barrido && !msg.barridoObjetivo && typeof barridoIniciar === 'function'){ barridoIniciar(msg); return; }
  // 🏹 Disparo múltiple (P469, 2026-12-13): el primero, los de más en un cono y un disparo común a cada uno (js/163).
  if(ataque && num(ataque.multiple) > 0 && !msg.barridoObjetivo && typeof multipleIniciar === 'function'){ multipleIniciar(msg); return; }
  if(ataque && ataque.hab && (ataque.hab.objetivo === 'area' || ataque.hab.objetivo === 'onda' || ataque.hab.objetivo === 'cono' || ataque.hab.objetivo === 'linea')){ dueloElegirAreaMapa(msg); return; }   // hechizo de área: otro flujo (Paso 4/7)
  // 💨 Disparo y repliegue (2026-11-03, dueño: «primero se mueve y después dispara»): antes de elegir el objetivo, el cartel del movimiento libre (js/57).
  const nAntes = Math.round(num(ataque && (ataque.moverAntes || (ataque.hab && ataque.hab.moverAntes))));
  if(nAntes > 0 && !msg.yaMovio && typeof moverAntesDeAtacar === 'function'){ moverAntesDeAtacar(msg, nAntes); return; }
  cerrarBotonera();   // esconde la capa (la ficha queda cargada, para tirar después)
  seleccion = null; hudCerrar(); pedirDibujo();   // se guarda el menú de botones que rodea al token propio mientras se elige
  const propio = t => t.fichaId === yo.ref && t.tipo === yo.tipo;
  if(ataque && ataque.hab && ataque.hab.objetivo === 'uno mismo'){   // habilidad sobre uno mismo: no hay nada que elegir
    // 2026-09-29: antes, cualquier error acá (sincrónico, antes de llegar al .catch) quedaba sin ningún aviso —
    // "no pasa nada" para quien lo usa, sin ni un toast. Con el try/catch, si algo sale mal se ve.
    try{
      const mio0 = [...tokens.entries()].map(([id, t]) => ({...t, id})).find(propio);
      if(!mio0){ toast(`${ataque.habNombre || 'Habilidad'}: no encontré tu token en este mapa`); return; }
      Duelo.crear({yo, ataque}, {id: mio0.id, nombre: nombreDe(mio0), tipo: mio0.tipo, fichaId: mio0.fichaId, duenoUid: mio0.duenoUid}, mio0.id)
        .catch(err => { console.error('No se pudo abrir el duelo:', err); toast(err && err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore (duelos)' : 'No se pudo abrir el duelo: ' + String((err && err.message) || err)); });
    }catch(err){ console.error('No se pudo abrir el duelo (uno mismo):', err); toast('No se pudo abrir el duelo: ' + String((err && err.message) || err)); }
    return;
  }
  // 🦘 El Salto (2026-11-05, dueño): primero se elige dónde caer (js/105) y después, si hay varios rivales pegados, a quién; vuelve acá con
  // msg.saltoHecho y msg.objetivoFijo. El Takle (`corre`) sigue como siempre.
  { const cs = ataque && (ataque.saltoHab ? ataque : ataque.hab && ataque.hab.saltoHab ? ataque.hab : null);
    if(cs && !cs.corre && !msg.saltoHecho && typeof saltoElegirCasilla === 'function'){ saltoElegirCasilla(msg, yo, ataque, cs); return; } }
  // Un objetivo ya elegido (2026-10-12, 🐈‍⬛ Enyetar: se eligió en su menú; el ✨ con el objetivo elegido): desde el 2026-11-18 pasa por el MISMO camino
  // que el clic (abajo, en `pedir`, como el Barrido): antes iba por un atajo propio que se salteaba los bonos de la puñalada, el Corte en la arteria, el
  // Remate, la Sal en la herida, la espalda, el Ojo de carancho, la Presa, el miedo, el estandarte… (visto probando el L7 Degollador).
  // Objetivo hostil (por defecto, ataques y habilidades sin objetivo explícito) → brillan los rivales; objetivo
  // "aliado" → brillan los del mismo bando (2026-09-27, pedido del dueño). Es solo una ayuda visual: se puede
  // clickear cualquiera igual, pero si no es del bando esperado se pide confirmar antes de abrir el duelo
  // ("avisa y deja seguir", no bloquea — no hay razón mecánica para prohibir un golpe a un aliado a propósito).
  if(typeof debilApuntar === 'function') debilApuntar(msg, false);   // 🎯 «DÉBIL / RESISTENTE» arriba de los candidatos (js/89)
  const objetivoTipo = (ataque && ataque.hab && ataque.hab.objetivo) || 'enemigo';
  const esValido = objetivoTipo === 'aliado' ? t => !dueloEsRival(yo, t) : objetivoTipo === 'enemigo' ? t => dueloEsRival(yo, t) : null;   // «cualquiera» (2026-10-15): no sugiere bando
  const califica = t => { const r = objetivoCalifica(ataque, t); return !r || r.ok; };   // 🎯 una habilidad con condición: brillan solo los que califican
  const esCura = habEsCura(ataque && ataque.hab), idDe = t => { for(const [id, x] of tokens) if(x === t || (x.fichaId === t.fichaId && x.tipo === t.tipo && x.col === t.col && x.fila === t.fila)) return id; return t.id; };
  const caido = t => esCura && tokenFueraDeCombate(t.id || idDe(t));   // 💚 una curación: el caído ni brilla ni se puede elegir (dueño, 2026-10-23)
  // 💀 A alguien en 0 de vida no se lo ataca (dueño, 2026-11-14): ni brilla ni se puede elegir, salvo lo que es para un aliado (curas, revivir…).
  const atacaCaido = t => !esCura && objetivoTipo !== 'aliado' && typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(t.id || idDe(t));
  const noLoVen = t => !!(yo && yo.tipo === 'creep' && soyGM && typeof creepsVen === 'function' && !creepsVen(t));   // 👁 lo que el bando del GM no ve no brilla (2026-12-18)
  const esValidoBrillo = t => (!esValido || esValido(t)) && califica(t) && !caido(t) && !atacaCaido(t) && !sueltoNoAtacable(t) && !noLoVen(t);   // 📦 sin vida, no (2026-11-25)
  const conArco = !!(ataque && Combatiente.tieneMinima(ataque) && !ataque.hab);   // el arco: el objetivo, con al menos 1 casillero libre en el medio (P183); 🪨 la honda, 2 (dueño, 2026-12-08)
  const minimo = conArco ? Combatiente.arcoLibres(ataque) + 1 : 0;   // (la Mínima más larga: 2 libres)
  const elArma = ataque && ataque.honda && !ataque.arco ? 'la honda' : 'el arco', icoArma = ataque && ataque.honda && !ataque.arco ? '🪨' : '🏹';
  // Un disparo (arma de rango): la línea de tiro se dibuja hasta el mouse y brillan en celeste los que están en la distancia ideal (js/32).
  // 🪝 El gancho de Arrastrar también: va como un proyectil (dueño, 2026-10-30; js/78, arrastrarLinea).
  const mioTiro = ataque && ((ataque.rango && !ataque.hab) || num(ataque.arrastra) > 0) ? [...tokens.entries()].map(([id, t]) => ({...t, id})).find(propio) : null;
  let nEnAlcance = 0, nIdeal = 0, conBono = [];
  const resaltar = () => {   // también al volver a elegir (después de «Elegir otro»)
    const alc0 = ataque && ataque.rango && !ataque.hab ? Combatiente.alcanceMaximo(ataque, ataque.alcance) : ataque && ataque.alcance;
    const ciegoYo = cegueraDe([...tokens.values()].find(propio));   // 🙈 ciego: brillan solo los que están a 2 o menos
    nEnAlcance = dueloResaltarObjetivos(propio, ciegoYo ? Math.min(num(alc0) || Combatiente.CEGUERA_VISION, Combatiente.CEGUERA_VISION) : alc0, esValidoBrillo, minimo);   // con Largo alcance, más lejos (js/35)
    nIdeal = mioTiro ? tiroResaltarIdeal(mioTiro, ataque, esValido) : 0;
    // 🏷 los bonos contra cada blanco (js/35), con un arma de rango o de cuerpo a cuerpo: a cualquier distancia, para ir a buscar al que conviene (dueño, 2026-12-08)
    const mioBono = mioTiro || (ataque && !ataque.hab ? [...tokens.entries()].map(([id, t]) => ({...t, id})).find(propio) : null);
    conBono = mioBono && typeof arcoResaltarBonos === 'function' ? arcoResaltarBonos({...mioBono}, ataque, esValido) : [];
    if(mioTiro) tiroPreview = {desde: {col: mioTiro.col, fila: mioTiro.fila}, mioId: mioTiro.id, ataque};
  };
  // msg.alSuelto / msg.alCancelar: cuando el ataque sale de la Botonera nueva (el mapa mismo, paso 3c-4b) y no del marco.
  const cancelado = () => { dueloAvisoObjetivoOcultar(); if(msg.alCancelar){ msg.alCancelar(); return; } try{ MensajesMapa.alMarco($('#botonera-marco'), 'duelo-cancelado'); }catch(e){} };
  const alSuelto = () => {
    elegirDestinoTerminar(); dueloAvisoObjetivoOcultar();
    if(msg.alSuelto){ msg.alSuelto(); return; }
    $('#botonera-capa').hidden = false; ubicarBotoneraCapa();
    try{ MensajesMapa.alMarco($('#botonera-marco'), 'duelo-suelto'); }catch(e){}
  };
  let autoUsado = false;   // 🌀 un golpe del Barrido: el objetivo ya viene elegido (msg.barridoObjetivo); si algo pide «elegir otro», se saltea
  const pedir = () => {
    if(!msg.barridoObjetivo) resaltar();
    let pedirObjetivo = null;   // (P469) volver a pedir el objetivo (el Headshot contra algo que no recibe críticos: «Elegir otro»)
    const alElegir = async h => {
      const todos = [...tokens.entries()].map(([id, t]) => ({...t, id}));   // los tokens del mapa no traen su id adentro: es la clave del Map
      const conmigo = !!(ataque && ataque.hab && (ataque.hab.objetivo === 'aliado' || ataque.hab.objetivo === 'cualquiera') && ataque.hab.conmigo);   // «un aliado o vos mismo» (Heal, 2026-10-11; el Escudo elemental, «cualquiera», 2026-11-09: también a sí mismo)
      // la niebla: no se apunta adentro · 🙈 a un escondido (en sigilo, invisible, en una nube) tampoco: se decide sin el 👁 del GM, que es solo para
      // mirar (P322, 2026-11-28; P391: antes, un clic a ciegas en su casilla lo atacaba). Lo propio y lo que maneja esta pantalla, sí.
      const cand = todos.filter(t => t.col === h.col && t.fila === h.fila && (conmigo || !propio(t)) && (!t.oculto || soyGM) && !t.bajoTierra && !etereoDe(t)
        && (msg.barridoOculto || NoVisto.elegible({propio: propio(t), maneja: areaManejoToken(t), escondido: escondidoParaMi(t)})));   // 🥷 el Barrido a un escondido: su duelo aparte (js/108, P394)
      if(!cand.length && typeof nubeEnFlor === 'function'){ const nid = nubeEnFlor(h), nt = nid && tokens.get(nid); if(nt && (conmigo || !propio({...nt, id: nid}))) cand.push({...nt, id: nid}); }   // 🦟 un clic en la flor de la Nube: la Nube (js/152)
      // 🔮 La Telekinesis también agarra un arma del piso o mueve un objeto (un token suelto): sin duelo (js/147, 2026-12-01).
      if(ataque && ataque.hab && typeof teleEsHab === 'function' && teleEsHab(ataque.hab) && (!cand.length || TokensAuto.esSuelto(cand[0]))){
        const mioT = todos.find(propio) || null;
        if(mioT && await teleObjetivoObjeto(yo, mioT, h, cand[0] || null)){ dueloAvisoObjetivoOcultar(); return; }
      }
      if(!cand.length){ toast([...tokens.values()].some(t => t.col === h.col && t.fila === h.fila && etereoDe(t)) ? '👁 Es etéreo: no se le puede hacer nada' : 'Ahí no hay otro token: hacé clic sobre el que querés atacar'); pedir(); return; }
      let t = cand[0];
      if(caido(t)){ toast(`💚 ${nombreDe(t)} está caído: una curación no lo levanta. Elegí otro.`); pedir(); return; }
      if(atacaCaido(t)){ toast(`💀 ${nombreDe(t)} está caído: no se lo puede atacar. Elegí otro.`); pedir(); return; }
      if(sueltoNoAtacable(t)){ toast(`${TokensAuto.SIN_VIDA_TXT(nombreDe(t))}. Elegí otro.`); pedir(); return; }   // 📦 (2026-11-25)
      if(esValido && !esValido(t) && !msg.barridoOculto){
        const msg = objetivoTipo === 'aliado' ? `${nombreDe(t)} es un rival, no un aliado. ¿Igual apuntarle con esta habilidad pensada para aliados?` : `${nombreDe(t)} es un aliado, no un rival.${typeof floripondioDe === 'function' && floripondioDe(todos.find(propio)) ? ' 🌺 Pero estás malviajando: lo ves como a un enemigo.' : ''} ¿Igual atacarlo?`;
        if(!(await AvisoCombate.preguntar(msg, {icono: '⚔', titulo: objetivoTipo === 'aliado' ? 'Apuntarle a un rival' : 'Atacar a un aliado', si: objetivoTipo === 'aliado' ? 'Sí, apuntarle' : 'Sí, atacarlo', no: 'Elegir otro'}))){ pedir(); return; }
      }
      const cal = objetivoCalifica(ataque, t);   // 🎯 no califica: avisa y deja seguir (va como un ataque común)
      if(cal && !cal.ok && !msg.barridoOculto){
        const hab = (ataque && ataque.habNombre) || 'Esta habilidad';
        if(!(await AvisoCombate.preguntar(`${nombreDe(t)} no califica para ${hab}: ${cal.motivo || 'no cumple la condición'}. ¿Atacarlo igual, como un ataque común?`,
          {icono: '🎯', titulo: 'No califica', si: 'Atacarlo igual', no: 'Elegir otro'}))){ pedir(); return; }
      }
      // 📏 Fuera de alcance (2026-11-05, dueño: «seleccioné a alguien que no estaba a su alcance, pues era un ataque melée, y no hubo ninguna interferencia…
      // notificar "el objetivo está fuera del alcance…, ¿proceder igual?"»): avisa y deja seguir. No con lo que se acerca solo (Salto, Takle, Cornada, el gancho).
      { const mio0 = todos.find(propio);
        const seAcerca = ataque && (ataque.saltoHab || (ataque.hab && ataque.hab.saltoHab) || ataque.embestidaHab || num(ataque.arrastra) > 0);
        const alc = ataque && ataque.rango && !ataque.hab ? Combatiente.alcanceMaximo(ataque, ataque.alcance) : ataque && ataque.alcance;
        const n = Math.round(num(alc));
        if(mio0 && !seAcerca && !msg.barridoObjetivo && n > 0 && t !== mio0 && !(t.col === mio0.col && t.fila === mio0.fila)){
          const dist = typeof distanciaAObjetivo === 'function' ? distanciaAObjetivo(mio0, t) : distanciaHex({col: mio0.col, fila: mio0.fila}, {col: t.col, fila: t.fila});   // 🦟 (js/152)
          if(dist > n){
            const que = ataque.hab ? `de ${ataque.habNombre || ataque.hab.nombre || 'la habilidad'}` : ataque.rango ? 'de tu disparo' : 'de tu ataque';
            const cas = k => `${fmt(k)} casilla${k === 1 ? '' : 's'}`;
            if(!(await AvisoCombate.preguntar(`${nombreDe(t)} está fuera del alcance ${que}: está a ${cas(dist)} y llega a ${cas(n)}${!ataque.hab && !ataque.rango && n === 1 ? ' (cuerpo a cuerpo: tiene que estar pegado)' : ''}.\n\n¿Proceder igual?`,
              {icono: '📏', titulo: 'Fuera de alcance', si: 'Proceder igual', no: 'Elegir otro'}))){ pedir(); return; }
          }
        } }
      // 👁 Un creep contra lo que su bando no ve (2026-12-18, dueño: la regla de los jugadores al revés; js/03 creepsVen): avisa y deja seguir.
      if(yo && yo.tipo === 'creep' && soyGM && !msg.barridoObjetivo && !msg.barridoOculto && typeof creepsVen === 'function' && !creepsVen(t)
        && !(await AvisoCombate.preguntar(`Ningún creep ve a ${nombreDe(t)}: queda fuera de la visión del bando (la luz del lugar, el cono de cada uno, lo que tapa la vista).\n\n¿Atacarlo igual? (lo decide la mesa)`,
          {icono: '👁', titulo: 'No lo ven', si: 'Atacar igual', no: 'Elegir otro'}))){ pedir(); return; }
      // ✨ Invulnerable / Titilando (2026-11-05, dueño: «seleccioné como objetivo a un personaje "titilando/invulnerable", y también me dejó proceder como
      // si nada»): a un rival que no recibe daño ni debuffs se le avisa antes; a un aliado (una cura, un buff), no.
      if(objetivoTipo !== 'aliado' && !msg.barridoOculto && !(ataque && ataque.hab && ataque.hab.sinOposicion)){   // (🥷 a un escondido no se le pregunta nada: lo delataría)
        let est = [];
        try{ est = ((hudDatos(t) || {}).estados || []).filter(e => e && e.activo !== false); }catch(e){}
        const inv = est.find(e => e.invulnerable || e.titilando || /^titilando/i.test(String(e.nombre || '')));
        if(inv && !(await AvisoCombate.preguntar(`${nombreDe(t)} está ${/titil/i.test(String(inv.nombre || '')) || inv.titilando ? 'Titilando (invulnerable)' : `invulnerable (${inv.nombre})`}: no recibe daño ni debuffs${/titil/i.test(String(inv.nombre || '')) || inv.titilando ? ' hasta que empiece su próximo turno' : ' mientras le dure'}.\n\n¿Atacarlo igual?`,
          {icono: '✨', titulo: 'Es invulnerable', si: 'Atacarlo igual', no: 'Elegir otro'}))){ pedir(); return; }
      }
      dueloAvisoObjetivoOcultar();
      try{ t = await dueloVincularSiFalta(t); }catch(err){ console.error('No se pudo vincular el token al creep:', err); }
      const mio = todos.find(propio);
      if(!(await cegueraPermite(mio, t))){ pedir(); return; }   // 🙈 ciego: no elige objetivos a más de 2 casillas
      let ataqueCarga = null;   // 🐂 la Cornada toma carrera (js/55): corre hasta quedar al lado y el ataque suma lo que corrió
      if(ataque && ataque.embestidaHab && mio && typeof cargaEmbestida === 'function'){
        try{ ataqueCarga = await cargaEmbestida(mio, t, ataque, yo); }catch(err){ console.error('No se pudo tomar carrera:', err); ataqueCarga = ataque; }
        if(!ataqueCarga){ pedir(); return; }
      }
      const conSalto = ataque && (ataque.saltoHab ? ataque : ataque.hab && ataque.hab.saltoHab ? ataque.hab : null);   // (una habilidad sin arma: el Takle, 2026-10-26)
      if(conSalto && mio && !msg.saltoHecho && typeof saltoHab === 'function'){   // 🦘 el Salto (js/55): cae al lado del objetivo · 💥 el Takle: corre hasta quedar pegado
        let r = null;
        try{ r = await saltoHab(mio, t, conSalto, yo); }catch(err){ console.error('No se pudo saltar:', err); r = true; }
        if(!r){ pedir(); return; }
      }
      if(ataque && num(ataque.arrastra) > 0 && mio && typeof arrastrarLinea === 'function' && !(await arrastrarLinea(mio, t, ataque))){ pedir(); return; }   // 🪝 sin línea libre, no se tira
      if(ataque && num(ataque.arrastra) > 0 && mio && typeof arrastrarDueloGancho === 'function'){   // 🪝 Arrastrar (js/78, P224, 2026-11-04): el gancho es un duelo a la vista y la acción termina ahí (no hay golpe)
        try{ await arrastrarDueloGancho(yo, mio, t, ataque); }catch(err){ console.error('Arrastrar: el enganche', err); }
        return;
      }
      if(typeof escudoElementalEsHab === 'function' && escudoElementalEsHab(ataque)){   // 🛡 Escudo elemental (js/106, 2026-11-06): sin duelo, al instante
        try{ await escudoElementalDirecto(yo, mio, t, ataque); }catch(err){ console.error('Escudo elemental', err); }
        return;
      }
      if(typeof armaElementalEsHab === 'function' && armaElementalEsHab(ataque)){   // 🔥 Arma elemental (js/97, 2026-11-04): sin duelo, al instante, en el arma que se elija
        let ok = true;
        try{ ok = await armaElementalDirecto(yo, mio, t, ataque); }catch(err){ console.error('Arma elemental', err); }
        if(!ok){ pedir(); return; }
        return;
      }
      if(ataque && ataque.punalada && mio && typeof punaladaBonos === 'function'){   // 🗡 la puñalada (js/59): el bono si está en la espalda
        let r = null;
        try{ r = await punaladaBonos(mio, t, ataqueCarga || ataque, yo); }catch(err){ console.error('No se pudo ver la puñalada:', err); r = ataqueCarga || ataque; }
        if(!r){ pedir(); return; }
        ataqueCarga = r;
      }
      if(ataque && ataque.arteria && typeof arteriaBonos === 'function'){   // 🩸 Corte en la arteria (js/107): si ya sangra, Crítico frecuente +2 y el Sangrado solo con crítico
        let r = null;
        try{ r = await arteriaBonos(mio, t, ataqueCarga || ataque, yo); }catch(err){ console.error('No se pudo ver la arteria:', err); r = ataqueCarga || ataque; }
        if(!r){ pedir(); return; }
        ataqueCarga = r;
      }
      if(ataque && ataque.abrirHerida && typeof heridaBonos === 'function'){   // 🩸 Sal en la herida (js/64): +2 dados si ya sangra
        let r = null;
        try{ r = await heridaBonos(mio, t, ataqueCarga || ataque, yo); }catch(err){ console.error('No se pudo ver la herida:', err); r = ataqueCarga || ataque; }
        if(!r){ pedir(); return; }
        ataqueCarga = r;
      }
      if(ataque && ataque.remate && typeof remateBonos === 'function'){   // 🗡 Remate / Ir por el herido (js/69): +2 o +3 dados según la vida del objetivo
        let r = null;
        try{ r = await remateBonos(mio, t, ataqueCarga || ataque, yo); }catch(err){ console.error('No se pudo ver la vida del objetivo:', err); r = ataqueCarga || ataque; }
        if(!r){ pedir(); return; }
        ataqueCarga = r;
      }
      if(ataque && ataque.desesperado && mio && typeof desesperadoBonos === 'function'){   // 😤 Golpe desesperado (js/69): los bonos según la vida propia
        let r = null;
        try{ r = await desesperadoBonos(mio, ataqueCarga || ataque, yo); }catch(err){ console.error('No se pudo ver la vida propia:', err); r = ataqueCarga || ataque; }
        ataqueCarga = r || ataqueCarga;
      }
      if(ataque && ataque.manada && mio && typeof patotaBonos === 'function'){   // 👊 Patotear / Jauría (js/65): +1 PdG y +1 dado por aliado pegado al objetivo (sin tope)
        let r = null;
        try{ r = await patotaBonos(mio, t, ataqueCarga || ataque, yo); }catch(err){ console.error('No se pudo contar la patota:', err); r = ataqueCarga || ataque; }
        if(!r){ pedir(); return; }
        ataqueCarga = r;
      }
      if(conArco && mio && Combatiente.arcoMuyCerca(ataque, distanciaHex({col: mio.col, fila: mio.fila}, {col: t.col, fila: t.fila}))){   // avisa y deja seguir: lo decide la mesa
        const si = await AvisoCombate.preguntar(`${nombreDe(t)} está muy cerca para ${elArma}: hace falta al menos ${Combatiente.arcoLibresTxt(ataque)} entre los dos. Con ${elArma} no se pega de cerca: alejate o cambiá de arma. ¿Tirar igual? (lo decide la mesa)`,
          {icono: icoArma, titulo: `Muy cerca para ${elArma}`, si: 'Tirar igual', no: 'Elegir otro'});
        if(!si){ pedir(); return; }
        mesaLinea(`${icoArma} ${yo.nombre || 'Alguien'} le tiró con ${elArma} a ${nombreDe(t)}, que estaba demasiado cerca (lo decidió la mesa)`, 'alerta-roja');
      }
      let tiro = null;   // la línea de tiro, el tiro alto y la distancia ideal (js/32): avisa y deja seguir
      if(mio && ataque && ataque.rango && !ataque.hab){
        try{ const rt = await tiroRevisar(mio, t, ataque, yo); if(!rt.seguir){ pedir(); return; } tiro = rt.tiro; }
        catch(err){ console.error('No se pudo revisar la línea de tiro:', err); }   // nunca traba el ataque
        // 🎯 Apuntada (2026-10-10, ballestas): +N PdG si no se movió en este turno (el francotirador quieto). Desde el 2026-11-21, con lo anotado en la
        // partida (js/126 apuntadaActiva): lo que se movió en otra pantalla también cuenta. Desde el 2026-11-23 (P271), recién desde la ronda 2.
        if(num(ataque.apuntada) > 0 && mio && (typeof apuntadaActiva === 'function' ? apuntadaActiva(mio.id) : !seMovioEsteTurno(mio.id))){
          tiro = tiro || {motivo: ''};
          tiro.pdg = num(tiro.pdg) + num(ataque.apuntada);
          tiro.motivo = tiro.motivo ? `${tiro.motivo} y apuntada` : 'apuntada (no se movió)';
        }
        // 🏹 Las mecánicas de arco (js/35, 2026-10-11): largo alcance, emboscada, matabestias, contra el Marcado, espalda a distancia y Tensar.
        try{ tiro = arcoBonos(mio, t, ataque, tiro); tiro = await arcoTensar(ataque, msg, tiro); arcoApuntarGastar(mio, ataque); repeticionGastar(mio, t, ataque); }catch(err){ console.error('No se pudieron sumar las mecánicas del arco:', err); }
      }
      try{ tiro = marcaBonos(mio, t, ataque, tiro); }catch(err){ console.error('No se pudo sumar la marca:', err); }   // 🎯 Marcar (js/36)
      let espalda = false, embestida = 0, espaldaPdg = 0;
      try{ espalda = porLaEspalda(mio, t); espaldaPdg = espaldaBono(mio, t, ataque); }catch(err){ console.error('No se pudo ver si es por la espalda:', err); }   // nunca traba el ataque
      // 🗡 Backstab (P465, dueño 2026-12-12): solo desde la espalda; si no lo está, avisa y deja seguir (las herramientas avisan, no prohíben).
      try{ if(ataque && ataque.soloEspalda && mio && t && !espalda && !enCunaCiega(mio, t)) toast(`🗡 ${ataque.habNombre || 'Esta habilidad'} es solo desde la espalda del rival, y no estás a su espalda: sigue igual (lo decide la mesa).`); }catch(err){}
      let carancho = 0;
      try{ carancho = caranchoBono(mio, t); }catch(err){ console.error('No se pudo ver el Ojo de carancho:', err); }
      let huele = 0;
      try{ huele = hueleBono(mio, t); }catch(err){ console.error('No se pudo ver Huele la muerte:', err); }
      try{ if(!(ataque && ataque.hab)) embestida = embestidaDe(mio, t); }catch(err){ console.error('No se pudo ver la embestida:', err); }
      let quieto = 0, primeraSangre = 0, quietoNo = '', quietoDano = 0, quietoQue = '';
      try{ quieto = quietoDe(mio, ataque); quietoQue = quietoDe.que || ''; quietoDano = quietoDe(mio, ataque, true); primeraSangre = primeraSangreDe(mio, ataque); }catch(err){ console.error('No se pudieron ver los anillos del ataque:', err); }
      // 🎯 Lo que NO suma de «no te moviste» y por qué (P271, 2026-11-23: «es la ronda 1 del combate…»), para que el cuadro lo diga (js/126).
      try{ if(mio && typeof quietoNoSumaTxt === 'function') quietoNo = quietoNoSumaTxt(mio.id, mio, quietoFiltroAtaque(ataque)); }catch(err){ console.error('No se pudo ver por qué no suma:', err); }
      if(ataque && ataque.hab && ataque.hab.reparte){ dueloMisiles(yo, ataque, t, mio); return; }   // Varita de misiles: de a uno
      if(embestida) embestidaUsadas.add(`${mio.id}@${Math.round(num(mantenimientoNumero))}`);
      if(primeraSangre) primeraSangreUsadas.add(mio.id);
      let flecha = null;   // 🏹 la flecha especial (js/11): sus bonos van al tiro; sus efectos y su Perfora, al duelo. Se gasta acá (al disparar).
      if(ataque && ataque.flecha && !ataque.hab){
        const fl = ataque.flecha, b = fl.flecha || {};
        const extra = {pdg: num(b.pdg), crit: num(b.crit), critpot: num(b.critpot), ignora: num(b.ignora)};
        if(Object.values(extra).some(v => v)){
          tiro = tiro || {motivo: ''};
          Object.keys(extra).forEach(k => { if(extra[k]) tiro[k] = num(tiro[k]) + extra[k]; });
          tiro.motivo = tiro.motivo ? `${tiro.motivo} y ${fl.nombre}` : fl.nombre;
        }
        flecha = {nombre: fl.nombre, efectos: ataque.afinidad ? Combatiente.afinidadEfectos(b.efectosGolpe) : (b.efectosGolpe || []), perfora: num(b.perfora),   // afinidad elemental (js/35)
          ...(ataque.recuperable ? {recuperable: true} : {}), ...(b.sinDano ? {sinDano: true} : {}),   // virote recuperable (el arma) y el de red (2026-10-11)
          ...(b.salto ? {salto: b.salto} : {}),
          ...['humo', 'luz', 'clava', 'rebota'].reduce((o, k) => b[k] ? {...o, [k]: true} : o, {}), ...(b.explota ? {explota: b.explota} : {})};   // virotes con mapa (js/33)
        if(msg.alDisparar){
          try{ const pago = await msg.alDisparar(); if(pago && pago.item) flecha.vuelve = {item: pago.item, no2: num(pago.no2)}; }   // si se cancela antes de tirar, vuelve
          catch(err){ console.error('No se pudo gastar la flecha:', err); }
        }
      }
      let ataqueFinal = ataque && ataque.hab && ataque.hab.sagrado && ataque.hab.dano ? sagradoContra(ataque, t) : (ataqueCarga || ataque);   // Smite: el doble contra un no-muerto o un demonio
      if(typeof roboBono === 'function') ataqueFinal = roboBono(ataqueFinal, mio, t);   // 🫳 Robar: +2 en sigilo o por la espalda (js/47)
      if(typeof roboSecretoSi === 'function' && roboSecretoSi(ataqueFinal, mio, t)){ roboSecretoIniciar(yo, ataqueFinal, mio, t); return; }   // 🫳 en sigilo: en secreto (js/47)
      let miedo = 0;
      let malviaje = false;
      try{ miedo = miedoContra(mio, t); malviaje = !!(miedo && miedoEsMalviaje(mio, t)); }catch(err){ console.error('No se pudo ver el miedo:', err); }   // 😱 le tiene miedo (js/52): −2 PdG y −2 al daño · 🌺 malviajando
      let mosquitos = 0;
      try{ mosquitos = typeof nubeRestaPdg === 'function' ? nubeRestaPdg(mio) : 0; }catch(err){ console.error('No se pudo ver la Nube de mosquitos:', err); }   // 🦟 adentro de una Nube rival: −1 PdG (js/152)
      let presa = 0;
      try{ presa = presaContra(mio, t); }catch(err){ console.error('No se pudo ver la presa:', err); }   // 🎯 el defensor está señalado: +2 al daño
      let estandarte = null;
      try{ estandarte = typeof estandarteBonus === 'function' ? estandarteBonus(mio, yo) : null; }catch(err){ console.error('No se pudo ver el estandarte:', err); }   // 🚩 bajo el estandarte de un aliado (js/73)
      // 🔮 La Telekinesis (js/147, 2026-12-01): el haz va del mago al objetivo y lo envuelve; recién ahí se abre el duelo, y al terminar se ve el final.
      let teleClave = null;
      if(typeof teleEsHab === 'function' && ataqueFinal && teleEsHab(ataqueFinal.hab) && mio){ try{ teleClave = await teleAntesDelDuelo(mio.id, t.id); }catch(err){ console.error('Telekinesis: el haz', err); } }
      // 🎯 Todo o nada (el Headshot: `soloCritico`) contra algo que no puede recibir críticos —un objeto, o con Blindado a la vista—: no va a hacer
      // nada aunque pegue. Avisa y deja seguir (P469, 2026-12-13); «Elegir otro» vuelve a pedir el objetivo (Esc ahí, como siempre, devuelve lo cobrado).
      if(ataqueFinal && ataqueFinal.soloCritico){
        const v = vinculo(t), est = (v && v.resumen && v.resumen.estados) || [];
        const porque = TokensAuto.sueltoVida(t) ? 'es un objeto' : est.some(e => e && e.activo !== false && (e.blindado || /^Blindado\b/i.test(String(e.nombre || '')))) ? 'tiene Blindado' : '';
        if(porque && !(await Confirmar.preguntar(`${nombreDe(t)} ${porque}: no puede recibir críticos, así que ${(ataque.hab && ataque.hab.nombre) || 'este disparo'} no va a hacer nada aunque pegue (todo o nada). ¿Disparar igual?`,
          {titulo: 'Sin crítico posible', icono: '🎯', si: 'Disparar igual', no: 'Elegir otro'}))){ if(pedirObjetivo) pedirObjetivo(); return; }
      }
      Duelo.crear({yo, ataque: ataqueFinal, ...(msg.barridoOculto ? {grupo: msg.barridoOculto} : {}), espalda, espaldaPdg, ...(espaldaPdg > 0 && pasosSilenciosos(mio) ? {pasoLigero: true} : {}), ...(carancho ? {carancho} : {}), ...(huele ? {huele} : {}), embestida, quieto, ...(quietoDano ? {quietoDano} : {}), ...(quietoNo ? {quietoNo} : {}), ...(quietoQue ? {quietoQue} : {}), primeraSangre, tiro, flecha, miedo, ...(malviaje ? {malviaje} : {}), presa, ...(estandarte ? {estandarte} : {}), ...(mosquitos ? {mosquitos} : {})}, {id: t.id, nombre: nombreDe(t), tipo: t.tipo, fichaId: t.fichaId, duenoUid: t.duenoUid}, mio ? mio.id : '')
        .then(id => { if(teleClave && typeof teleVigilar === 'function') teleVigilar(id, teleClave); if(msg.alDuelo) msg.alDuelo(id); })   // 🌀 el Barrido espera que se resuelva para pasar al siguiente (js/108)
        .catch(err => { console.error('No se pudo abrir el duelo:', err); toast(err && err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore (duelos)' : 'No se pudo abrir el duelo: ' + String((err && err.message) || err).slice(0, 120)); if(msg.alSaltear) msg.alSaltear(); });
    };
    if(msg.barridoObjetivo){
      const tt = tokens.get(msg.barridoObjetivo);
      if(autoUsado || !tt){ if(msg.alSaltear) msg.alSaltear(); return; }
      autoUsado = true;
      alElegir({col: tt.col, fila: tt.fila}).catch(err => { console.error('Barrido: no se pudo atacar a ese rival', err); if(msg.alSaltear) msg.alSaltear(); });
      return;
    }
    if(msg.objetivoFijo && !autoUsado && tokens.get(msg.objetivoFijo)){   // el objetivo ya elegido: el mismo camino que el clic (si después pide «elegir otro», se elige a mano)
      const tt = tokens.get(msg.objetivoFijo);
      autoUsado = true;
      alElegir({col: tt.col, fila: tt.fila}).catch(err => { console.error('No se pudo abrir el duelo:', err); toast('No se pudo abrir el duelo: ' + String((err && err.message) || err)); });
      return;
    }
    pedirObjetivo = () => elegirDestino(alElegir, `<b>${ataque && ataque.hab ? '✨ ' + esc(ataque.hab.nombre) + ': elegí el objetivo' : '⚔ ' + esc(yo.nombre || 'Atacar') + ': elegí a quién atacás'}</b> <span>clic sobre el token · Esc o clic derecho cancelan${nEnAlcance ? ' · ✨ brillan los que están a tu alcance (' + (minimo ? `de ${minimo} a ` : '') + Math.round(num(ataque.alcance)) + ' casillero' + (Math.round(num(ataque.alcance)) === 1 ? '' : 's') + ')' : conArco ? ` · 🏹 el arco necesita ${Combatiente.arcoLibresTxt(ataque)} en el medio` : ''}${mioTiro ? ' · la línea muestra si el tiro pasa' : ''}${nIdeal ? ' · 💠 en celeste, tu distancia ideal (' + esc(Combatiente.idealTxt(ataque.ideal)) + ')' : ''}</span>`, true, cancelado);
    pedirObjetivo();
    // Sin nadie a tiro con un arco (2026-10-09): se dice por qué — su alcance no llega a la distancia mínima, o no hay nadie en esa franja.
    const sinTiro = conArco && !nEnAlcance ? (num(ataque.alcance) < minimo ? `${icoArma} tu alcance (${Math.round(num(ataque.alcance))}) no llega a los ${minimo} casilleros que necesita ${elArma}: si tirás igual, lo decide la mesa`
      : `${icoArma} nadie a tiro: ${elArma} necesita ${Combatiente.arcoLibresTxt(ataque)} en el medio y llega hasta ${Math.round(num(ataque.alcance))}`) : '';
    const extraTiro = mioTiro ? [nEnAlcance ? `✨ brillan los que están a tu alcance (${minimo ? `de ${minimo} a ` : ''}${Math.round(num(ataque.alcance))} casilleros)` : sinTiro, 'la línea muestra si el tiro pasa',
      nIdeal ? `💠 en celeste, tu distancia ideal: ${esc(Combatiente.idealTxt(ataque.ideal).replace(/^Distancia ideal /, ''))}` : '',
      conBono.length ? `🏷 con bono: ${esc(conBono.join(' · '))}` : ''].filter(Boolean).join(' · ') : conBono.length ? `🏷 con bono: ${esc(conBono.join(' · '))}` : '';
    dueloAvisoObjetivo(yo.nombre, msg.conSuelto, alSuelto, ataque && ataque.hab ? ataque.hab.nombre : '', extraTiro);
  };
  if(typeof apuntarMioId !== 'undefined'){ const me = [...tokens.entries()].find(([, t]) => propio(t)); apuntarMioId = me ? me[0] : null; }   // 🎯 js/48
  pedir();
  if(typeof encuadrarObjetivos === 'function') setTimeout(() => { if(elegirDestinoCb) encuadrarObjetivos(); }, 60);   // el mapa se encuadra en quien ataca y los que están a su alcance (dueño, 2026-10-15)
}
/* Los misiles (2026-10-05, Varita de misiles; dueño: «el segundo objetivo se elige una vez que se recorrió todo el efecto del primero»): van de a uno,
   como una cascada de área que se arma sobre la marcha. El primero es un duelo entero contra el rival elegido; cuando se resuelve, el área queda
   «eligiendo» y a quien los tira se le pide el próximo objetivo (puede ser el mismo), con su propia tirada. Esc: ese misil no sale. */
async function dueloMisiles(yo, ataque, t1, mio){
  const hab = ataque.hab;
  try{
    await coleccionAreas().add({
      casteador: {ref: String(yo.ref || ''), tipo: yo.tipo, nombre: String(yo.nombre || '').slice(0, 40), uid: (mio && mio.duenoUid) || fbUsuario.uid, tokenId: mio ? mio.id : ''},
      hab: Duelo.limpiarHab({...hab, dano: hab.dano ? {...hab.dano, formula: hab.reparte.cada} : hab.dano}),
      centro: {col: mio ? mio.col : t1.col, fila: mio ? mio.fila : t1.fila, linea: [nbPack(t1.col, t1.fila)], mapa: mapaMostrado}, radio: 0,
      objetivos: [t1.id], duelos: [], indice: 0, estado: AREA_EN_CURSO, creadoPor: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }catch(err){ console.error('No se pudieron lanzar los misiles:', err); toast('No se pudieron lanzar los misiles — revisá la consola'); }
}
const misilesEligiendo = new Set();
/* 🪧 (2026-11-19, dueño: «habría que corregirlo») El «misil N de M — ¿a quién?» salía mientras el cuadro del misil anterior seguía abierto (se cierra
   solo a los 10 s) y quedaba tapado detrás, con el mapa oscurecido. Ahora espera a que ese cuadro se cierre (solo, con «Listo, cerrar» o minimizado). */
const dueloCuadroAbierto = () => { const f = document.getElementById('duelo-fondo'); return !!f && !f.classList.contains('min'); };
function misilSiguiente(id, a){
  if(!fbUsuario || !a.casteador || a.casteador.uid !== fbUsuario.uid || misilesEligiendo.has(id)) return;
  misilesEligiendo.add(id);
  const esperar = () => {
    const ahora = areasActivas.get(id);
    if(!ahora || !areaEligiendo(ahora)){ misilesEligiendo.delete(id); return; }   // mientras tanto se cerró o ya se eligió en otra pestaña
    if(dueloCuadroAbierto()){ setTimeout(esperar, 400); return; }
    misilElegir(id, ahora);
  };
  setTimeout(esperar, 600);   // el cuadro del misil que acaba de terminar puede tardar un instante en mostrar el final
}
function misilElegir(id, a){
  const n = (a.objetivos || []).length + 1, total = num(a.hab && a.hab.reparte && a.hab.reparte.total) || 2;
  elegirDestino(async h => {
    const t = [...tokens.entries()].map(([k, x]) => ({...x, id: k})).find(x => x.col === h.col && x.fila === h.fila && x.id !== a.casteador.tokenId && (!x.oculto || soyGM) && !x.bajoTierra && (areaManejoToken(x) || !escondidoParaMi(x)));   // 🙈 (P322, P391)
    if(!t){ toast('Ahí no hay nadie: hacé clic sobre un rival'); misilElegir(id, a); return; }
    try{
      await coleccionAreas().doc(id).update({objetivos: [...(a.objetivos || []), t.id], estado: AREA_EN_CURSO,
        centro: {...a.centro, linea: [...((a.centro && a.centro.linea) || []), nbPack(t.col, t.fila)]}});
    }catch(err){ console.error('No se pudo lanzar el misil:', err); toast('No se pudo lanzar el misil'); }
    misilesEligiendo.delete(id);
  }, `<b>✨ ${esc((a.hab && a.hab.nombre) || 'Misiles')}: misil ${n} de ${total} — ¿a quién?</b> <span>clic sobre un rival (puede ser el mismo) · Esc: ese misil no sale</span>`, true,
  () => { misilesEligiendo.delete(id); coleccionAreas().doc(id).update({estado: 'terminado'}).catch(err => console.error(err)); toast('Ese misil no salió'); });
}
// Un token de creep sin ficha detrás (creado con «Nuevo token» en vez de traerlo de GM Tools) no tiene datos para pelear. Si el GM ataca a uno, se lo vincula solo
// al creep de GM Tools con el mismo nombre (prefiere uno que todavía no tenga token) y se avisa.
async function dueloVincularSiFalta(t){
  if(t.tipo !== 'creep' || t.fichaId || !soyGM) return t;
  const nom = String(t.nombre || '').trim().toLowerCase();
  const usados = new Set([...tokens.values()].filter(x => x.tipo === 'creep' && x.fichaId).map(x => x.fichaId));
  const mismos = [...creepsPub.entries()].filter(([, c]) => String(c.nombre || '').trim().toLowerCase() === nom);
  // Puede haber creeps con el mismo nombre en mapas distintos: se prefiere los de ESTE mapa y los que todavía no tienen token; si sigue habiendo más de uno, no se adivina.
  let cands = mismos.filter(([, c]) => c.mapa === mapaMostrado);
  if(!cands.length) cands = mismos;
  const libres = cands.filter(([cid]) => !usados.has(cid));
  const finales = libres.length ? libres : cands;
  if(!finales.length){ toast(`El token «${t.nombre}» no está vinculado a ningún creep de GM Tools (y no hay uno con ese nombre): el duelo no va a tener sus datos`); return t; }
  if(finales.length > 1){ toast(`Hay ${finales.length} creeps llamados «${t.nombre}» en distintos mapas: vinculá este token a uno desde sus ajustes (⚙) para que el duelo tenga sus datos`); return t; }
  const elegido = finales[0];
  await coleccionTokens().doc(t.id).update({fichaId: elegido[0]});
  toast(`Vinculé el token «${t.nombre}» al creep «${elegido[1].nombre}» de GM Tools`);
  creepLlegoAlMapa(elegido[0]);
  return {...t, fichaId: elegido[0]};
}

/* ---------- Hechizos de área (Paso 4/7 del casteo, 2026-09-27, docs/reglas-casteo.md §1.3) ----------
   Un casteo de área abre, para todos, la MISMA cascada de duelos de habilidad de siempre — un
   sub-duelo por objetivo, uno detrás del otro, con la fase nueva 'dodge' (ver comun/duelo.js) —
   más el círculo compartido en el mapa. Documento propio, campanas/<id>/areas/<id> (no anidado
   por mapa, mismo criterio que `duelos`):
   {casteador:{ref,tipo,nombre,uid,tokenId}, hab, centro:{col,fila}, radio, objetivos:[tokenId,…],
    duelos:[dueloId|null,…] (mismo largo y orden que objetivos), indice (0-based: a quién le toca
    ahora), pdgCompartido:{total,formula,rolls,mod}|undefined (la PdG.Esp/PdG del casteador, tirada
    UNA sola vez en el primer objetivo y reusada contra la Evasión de cada uno de los siguientes —
    dicho por el dueño, 2026-09-27), estado:'en-curso'|'terminado', creadoPor, creado}. */
function coleccionAreas(){ return fbDb.collection(fbRutaCampana('areas')); }
/* 🗺 El área sabe en qué mapa nació (2026-11-05, probando el Remolino): las áreas son de toda la partida y una pantalla del GM en OTRO mapa no
   encontraba a los objetivos → los salteaba («ya no está en el mapa») y el giro terminaba sin pegarle a nadie. Ahora el área guarda su mapa en
   `centro.mapa` (las reglas de Firestore no dejan sumar campos sueltos) y las pantallas de otro mapa no la tocan ni la dibujan. Los estados
   nuevos ('en-curso-mapa' / 'eligiendo-mapa') son para que una pestaña vieja, que no sabe del mapa, ni la vea; se siguen leyendo los de antes. */
const AREA_EN_CURSO = 'en-curso-mapa', AREA_ELIGIENDO = 'eligiendo-mapa';
const areaEnCurso = a => !!a && (a.estado === 'en-curso' || a.estado === AREA_EN_CURSO);
const areaEligiendo = a => !!a && (a.estado === 'eligiendo' || a.estado === AREA_ELIGIENDO);
const areaDeOtroMapa = a => !!(a && a.centro && a.centro.mapa && a.centro.mapa !== mapaMostrado);
let areasActivas = new Map();   // id → datos, solo las 'en-curso' (dibujar el círculo; el GM además avanza la cascada)

const AREA_ATASCADA_MS = 5 * 60 * 1000;   // si sigue 'en-curso' pasado esto, se cierra sola (ver más abajo)
function escucharAreas(){
  coleccionAreas().where('estado', 'in', ['en-curso', 'eligiendo', AREA_EN_CURSO, AREA_ELIGIENDO, 'secuencia-mapa']).onSnapshot(snap => {
    areasActivas.clear();
    snap.docs.forEach(doc => areasActivas.set(doc.id, doc.data()));
    pedirDibujo();
    areasActivas.forEach((a, id) => { if(areaEligiendo(a) && !areaDeOtroMapa(a)) misilSiguiente(id, a); });   // los misiles: el próximo lo elige quien los tira
    areasAvanzarGM();
  }, err => console.error('Error escuchando las áreas:', err));
}
// Autocuración: si a un área en curso le falta el sub-duelo que le toca (recién creada, o
// esta pestaña del GM no llegó a verlo antes), lo crea acá — cubre el primer objetivo y
// cualquiera que se haya quedado a mitad de camino (ej. la pestaña del GM se cerró un instante).
// 🗺 (2026-12-03, probando los Pedos con el GM en otro mapa) También cuando la pantalla del GM vuelve a un mapa (js/09, escucharTokens, al
// llegar sus tokens): un área de ese mapa que se armó mientras miraba otro (la tanda del Mantenimiento que pidió un jugador) quedaba esperando
// para siempre, porque esto solo corría cuando cambiaba alguna área.
function areasAvanzarGM(){
    if(soyGM) areasActivas.forEach((a, id) => {
      if(areaDeOtroMapa(a)) return;   // 🗺 la lleva la pantalla del GM que está en ese mapa
      // 🌩☄ La Tormenta y el Meteoro de a uno (js/118): los lleva la pantalla que la lanzó; acá, solo el seguro de que no quede para siempre.
      if(a.estado === 'secuencia-mapa'){
        const c0 = a.creado && a.creado.toMillis ? a.creado.toMillis() : 0;
        if(c0 && Date.now() - c0 > 40 * 60000) coleccionAreas().doc(id).update({estado: 'terminado'}).catch(err => console.error('No se pudo cerrar el área atascada:', err));
        return;
      }
      // 💨 Las tandas de una misma zona con duelo (js/112), de a una: la más nueva espera a que termine la anterior.
      if(areaEnCurso(a) && !(a.duelos || [])[num(a.indice)] && typeof zonaDueloEspera === 'function' && zonaDueloEspera(id, a)) return;
      if(areaEnCurso(a) && !(a.duelos || [])[num(a.indice)]){ areaCrearSiguienteSubDuelo(id, a); return; }
      // Seguro contra que se quede pegada para siempre (ej. un dodge roll que nadie llegó a resolver, o
      // un permiso que falló en el último paso): pasados AREA_ATASCADA_MS igual 'en-curso', se cierra sola
      // — el pedido del dueño (2026-09-27) es que un área nunca deje una marca permanente en el mapa.
      const creado = a.creado && a.creado.toMillis ? a.creado.toMillis() : 0;
      if(creado && Date.now() - creado > AREA_ATASCADA_MS){
        coleccionAreas().doc(id).update({estado: 'terminado'}).catch(err => console.error('No se pudo cerrar el área atascada:', err));
      }
    });
}

// El GM crea el sub-duelo del objetivo que le toca ahora a esta área (o cierra el grupo si ya no queda ninguno).
// `areaSubDueloCreando` (2026-10-08): el área recién lanzada llega dos veces casi juntas (la escritura propia y la confirmada por el servidor) y
// las dos veían que faltaba el primer sub-duelo → se creaba dos veces y uno quedaba colgado, esperando (el dueño lo vio en su ficha con «Tirar a
// mano»). Cada «área:objetivo» se crea una sola vez por pantalla.
const areaSubDueloCreando = new Set();
async function areaCrearSiguienteSubDuelo(areaId, a){
  const idx = num(a.indice), objetivos = a.objetivos || [];
  if(idx >= objetivos.length){ coleccionAreas().doc(areaId).update({estado: 'terminado'}).catch(err => console.error('No se pudo cerrar el área:', err)); return; }
  if((a.duelos || [])[idx]) return;   // ya se creó (o dos pestañas del GM coinciden: riesgo chico y aceptado)
  const clave = `${areaId}:${idx}`;
  if(areaSubDueloCreando.has(clave)) return;
  areaSubDueloCreando.add(clave);
  const tokenId = objetivos[idx], t = tokens.get(tokenId);
  if(!t || tokenFueraDeCombate(tokenId)){   // el objetivo ya no está en el mapa, o cayó mientras tanto (☠ P387 5: a un caído no le llega el duelo): se lo saltea
    const siguiente = idx + 1;
    coleccionAreas().doc(areaId).update(siguiente >= objetivos.length ? {estado: 'terminado'} : {indice: siguiente}).catch(err => console.error(err));
    return;
  }
  // Una sola pantalla del GM crea cada sub-duelo (2026-10-13, probándolo: con dos pantallas del GM abiertas se abrían dos duelos iguales —el
  // «riesgo chico» de antes pasaba siempre—): se reserva el lugar en el área con una transacción; si otra ya lo reservó, esta no hace nada.
  // (2026-10-24, probando el Meteoro: la pantalla que avanzó el índice lo ve enseguida, pero la transacción podía leer del servidor el índice
  // viejo → «no es mío» y el segundo objetivo se quedaba sin duelo para siempre. Si el servidor todavía no lo tiene, se reintenta un rato.)
  try{
    const ref = coleccionAreas().doc(areaId);
    let mia = 'tarde';
    for(let intento = 0; intento < 6 && mia === 'tarde'; intento++){
      if(intento) await new Promise(r => setTimeout(r, 700));
      mia = await fbDb.runTransaction(async tx => {
        const doc = await tx.get(ref);
        if(!doc.exists) return 'tarde';   // (recién lanzada: el servidor todavía no la tiene — 2026-10-25, la Lanza de luz, hoy Lanza arcana)
        const duelos = (doc.data().duelos || []).slice();
        if(duelos[idx]) return 'no';
        if(num(doc.data().indice) < idx) return 'tarde';
        if(num(doc.data().indice) !== idx) return 'no';
        duelos[idx] = 'reservado:' + fbUsuario.uid;
        for(let i = 0; i < idx; i++) if(duelos[i] === undefined) duelos[i] = null;   // (un objetivo salteado dejaba un hueco: Firestore no guarda undefined)
        tx.update(ref, {duelos});
        return 'si';
      });
    }
    if(mia === 'tarde') areaSubDueloCreando.delete(clave);   // (que el próximo aviso del área pueda probar de nuevo)
    if(mia !== 'si') return;
  }catch(err){ console.error('No se pudo reservar el sub-duelo del área:', err); areaSubDueloCreando.delete(clave); return; }
  let dueloId;
  try{
    // El casteador tira su PdG.Esp/PdG UNA SOLA VEZ para toda la cascada (dicho por el dueño, 2026-09-27): del 2do
    // objetivo en adelante, `a.pdgCompartido` (capturado del primero al resolverse, ver dueloGrupoResuelto) llega
    // precargado — este sub-duelo solo le pide la Evasión a ESTE objetivo, contra esa misma tirada.
    // 💨 Una zona con duelo (js/112; dueño, 2026-11-09: «la tirada debe ser la misma para todos. Tira Ef.Esp una sola vez»): no se tira sola —
    // la primera vez quien la creó (su jugador, o el GM por un creep) tira con su botón (si no está, el GM con «🎲 Tirar a mano») y vale para todos;
    // en las tandas de después (alguien entra, pasa la ronda) se usa la que ya tiró, guardada en las áreas anteriores de la misma zona.
    // 💨 (P295, dueño, 2026-11-25) Los Pedos en el Mantenimiento: una tirada NUEVA de quien la creó, una sola vez para todos los de ese Mantenimiento
    // (`hab.mant`): solo vale la de una tanda del mismo Mantenimiento; si no hay, la tira en este duelo con su botón.
    // 🎲 (P295, 2026-11-25) La Nube tóxica de la clase (`tiraSuya`): quien la creó tira de nuevo en cada tanda (no se usa la de antes).
    const pdgZona = !a.pdgCompartido && a.hab && a.hab.zonaId && typeof zonaDueloTiradaGuardada === 'function' && !(typeof zonaDueloTiraSuya === 'function' && zonaDueloTiraSuya(a.hab.zonaId)) ? await zonaDueloTiradaGuardada(a.hab.zonaId, a.hab.mant) : null;
    dueloId = await Duelo.crear({yo: a.casteador, ataque: {tipo: 'habilidad', hab: areaHabConDano(tormentaHabDe(a.hab, tokenId), a), alcance: 0}, grupo: {id: areaId, indice: idx + 1, total: Math.max(objetivos.length, num(a.hab && a.hab.reparte && a.hab.reparte.total)), ...(a.hab && a.hab.oculta ? {oculto: true} : {})}, pdgCompartido: pdgZona || a.pdgCompartido || null,
      // 💍 El Foco también en un área, una línea y los misiles (2026-11-21, visto en el mapa: la Varita de misiles no lo sumaba). Solo cuando el
      // casteador tira acá (con la tirada compartida ya viene sumado desde el primer objetivo). quietoDe solo lo da si la habilidad tira PdG.Esp.
      quieto: pdgZona || a.pdgCompartido ? 0 : (() => { try{ const c = tokens.get(a.casteador.tokenId); return c ? quietoDe({...c, id: a.casteador.tokenId}, {hab: a.hab}) : 0; }catch(err){ return 0; } })(),
      presa: a.hab && a.hab.dano ? (() => { try{ return presaContra(tokens.get(a.casteador.tokenId), t); }catch(err){ return 0; } })() : 0,
      huele: (() => { try{ const c = tokens.get(a.casteador.tokenId); return c ? hueleBono(c, t) : 0; }catch(err){ return 0; } })(),   // 💀 Huele la muerte, objetivo por objetivo
      carancho: (() => { try{ const c = tokens.get(a.casteador.tokenId); return c ? caranchoBono(c, t) : 0; }catch(err){ return 0; } })()},   // 🦅 Ojo de carancho, objetivo por objetivo   // 🎯 la Presa también en un área o una línea (2026-10-25, la Lanza de luz, hoy Lanza arcana)
      {id: tokenId, nombre: nombreDe(t), tipo: t.tipo, fichaId: t.fichaId, duenoUid: t.duenoUid}, a.casteador.tokenId, '');
  }catch(err){   // (que se pueda reintentar: se libera la reserva)
    console.error('No se pudo crear el sub-duelo del área:', err); areaSubDueloCreando.delete(clave);
    try{ const doc = await coleccionAreas().doc(areaId).get(); const duelos = ((doc.exists && doc.data().duelos) || []).slice(); duelos[idx] = null; await coleccionAreas().doc(areaId).update({duelos}); }catch(e){}
    return;
  }
  try{
    const doc = await coleccionAreas().doc(areaId).get();
    if(!doc.exists) return;
    const duelos = (doc.data().duelos || []).slice(); duelos[idx] = dueloId;
    for(let i = 0; i < idx; i++) if(duelos[i] === undefined) duelos[i] = null;
    await coleccionAreas().doc(areaId).update({duelos});
  }catch(err){ console.error('No se pudo anotar el sub-duelo en el área:', err); }
}

// 💥 ¿El daño de esta área se tira una sola vez para todos? Sí, salvo lo que depende de cada uno: «la diferencia» (Drenar), los misiles repartidos,
// la Tormenta y el Meteoro (su propia secuencia, js/118) y las zonas con duelo (se vuelven a tirar contra cada uno, js/112).
function areaDanoCompartible(h){
  return !!(h && h.dano && !h.dano.diferencia && !h.reparte && !h.tormenta && !h.meteoro && !h.tiraCadaUno && !h.zonaId && !h.soloTirada);
}
function areaHabConDano(h, a){
  const dc = a && a.hab && a.hab.danoCompartido;   // (va adentro de `hab`: las reglas de `areas` no aceptan campos sueltos nuevos)
  return dc && areaDanoCompartible(h) ? {...h, dano: {...h.dano, yaTirado: dc}} : h;
}
// comun/duelo.js avisa (hook grupoCancelado, solo al GM) cuando se cancela el duelo de un área (2026-10-25, dueño: «arreglá lo del duelo cancelado y la
// marca en el mapa»): se cancela lo que faltaba del área — la marca se va y los objetivos que seguían no reciben su duelo (lo ya resuelto queda).
function dueloGrupoCancelado(d){
  const ref = coleccionAreas().doc(d.grupo.id);
  ref.get().then(doc => {
    if(!doc.exists) return;
    const a = doc.data();
    if(!areaEnCurso(a) && !areaEligiendo(a)) return;
    return ref.update({estado: 'terminado'}).then(() => {
      const quedan = Math.max(0, (a.objetivos || []).length - (num(d.grupo.indice) || 1));
      try{ mesaLinea(`✖ Se canceló ${(d.hab && d.hab.nombre) || 'el área'}${quedan ? ` (no alcanza a ${quedan === 1 ? 'el objetivo que faltaba' : `los ${quedan} objetivos que faltaban`})` : ''}`, 'recordatorio'); }catch(e){}
    });
  }).catch(err => console.error('No se pudo cerrar el área cancelada:', err));
}
// comun/duelo.js avisa (hook grupoResuelto, solo al GM) cuando un sub-duelo con `grupo` se resuelve: avanza la cascada.
// De paso, si es el PRIMER objetivo, guarda su PdG.Esp/PdG en el área: es la tirada compartida que van a usar todos
// los objetivos siguientes (dicho por el dueño, 2026-09-27 — el casteador tira una sola vez para toda la cascada).
function dueloGrupoResuelto(d){
  const areaId = d.grupo.id, idx = num(d.grupo.indice) - 1;   // grupo.indice es 1-based
  coleccionAreas().doc(areaId).get().then(doc => {
    if(!doc.exists) return;
    const a = doc.data();
    // 💫 El Shockwave: sobre quien no la resistió, el golpe y los pajaritos; sobre quien sí, un destello chico (js/94, 2026-11-03).
    if(!(d.grupo && d.grupo.oculto) && a.hab && (a.hab.objetivo === 'onda' || a.hab.objetivo === 'cono') && typeof ondaFxVariante === 'function' && ondaFxVariante(a.hab) && d.defensor && d.defensor.tokenId)   // (🙈 sobre un escondido, nada: P263)
      ondaFxGolpePublicar(d.defensor.tokenId, d.resultado === 'pego' || d.resultado === 'mitad', ondaFxVariante(a.hab), (a.casteador && a.casteador.tokenId) || (d.atacante && d.atacante.tokenId) || '');
    // ✨ La Lanza arcana: a quien no la esquivó, el destello blanco (Deslumbrado); al que la esquivó, nada: le pasó de largo (js/120, 2026-11-19).
    if(!(d.grupo && d.grupo.oculto) && typeof lanzaFxEs === 'function' && lanzaFxEs(a.hab) && d.defensor && d.defensor.tokenId && (d.resultado === 'pego' || d.resultado === 'mitad'))
      lanzaGolpePublicar(d.defensor.tokenId);
    if(!areaEnCurso(a) || num(a.indice) !== idx) return;   // ya avanzó por otra vía
    const siguiente = idx + 1, total = (a.objetivos || []).length;
    const reparte = a.hab && a.hab.reparte, quedan = reparte ? (num(reparte.total) || 2) - total : 0;   // los misiles: ¿queda alguno por tirar?
    const cambios = siguiente >= total ? (quedan > 0 ? {estado: AREA_ELIGIENDO, indice: siguiente} : {estado: 'terminado'}) : {indice: siguiente};
    // 🔊 Eco arcano (pasiva del Mago, P485, js/183): cuántos recibieron el golpe; al terminar, el SP.
    const ecoPego = num(a.hab && a.hab.ecoPego) + ((d.resultado === 'pego' || d.resultado === 'mitad') ? 1 : 0);
    if(ecoPego !== num(a.hab && a.hab.ecoPego)) cambios['hab.ecoPego'] = ecoPego;
    if(cambios.estado === 'terminado' && typeof ecoArcano === 'function') ecoArcano({...a, hab: {...a.hab, ecoPego}}).catch(err => console.error('Eco arcano:', err));
    if(a.hab && a.hab.zonaId && d.pdg && typeof zonaDueloTiradaAnotar === 'function') zonaDueloTiradaAnotar(a.hab.zonaId, a.pdgCompartido || d.pdg, a.hab.mant);   // 💨 la de la zona, para las tandas de después
    if(!a.pdgCompartido && d.pdg && !reparte && !(a.hab && a.hab.tiraCadaUno)) cambios.pdgCompartido = d.pdg;
    // 💥 El daño, una sola tirada para todos (dueño, 2026-11-18, «sí» a pasar todas las áreas a una tirada como el Meteoro): lo que tiró quien la
    // lanzó contra el primero al que le pegó queda en el área (sin lo de ese objetivo: la Presa, el miedo…), y los siguientes lo reciben ya tirado.
    if(!(a.hab && a.hab.danoCompartido) && areaDanoCompartible(a.hab) && d.dano && d.dano.tiroBase && !d.dano.compartido){
      const tb = d.dano.tiroBase, mg = d.dano.magico;
      const dc = {crudo: Math.max(0, Math.round(num(tb.total))), formula: `${String(tb.formula || '').slice(0, 40)} (una tirada para todos)`, rolls: (tb.rolls || []).map(num),
        ...(mg && a.hab.dano && a.hab.dano.extra ? {extra: {total: Math.max(0, Math.round(num(mg.total))), formula: String(mg.formula || ''), rolls: (mg.rolls || []).map(num)}} : {})};
      cambios['hab.danoCompartido'] = dc;
      if(siguiente < total) try{ mesaLinea(`💥 ${String((a.hab && a.hab.nombre) || 'El área').replace(/^💥\s*/, '')}: el daño (${dc.crudo}${dc.extra ? ` + ${dc.extra.total} de ${a.hab.dano.extra.tipo}` : ''}) es el mismo para todos los que alcanza`, 'recordatorio'); }catch(e){}
    }   // (💨 una zona con duelo: tira de nuevo contra cada uno, js/112)   // (cada misil, con su propia tirada)
    return coleccionAreas().doc(areaId).update(cambios);
  }).catch(err => console.error('No se pudo avanzar la cascada del área:', err));
}

// comun/duelo.js pide (hook chequearDodge, el botón "revisar" de la fase dodge): ¿el defensor SIGUE adentro del área?
function dueloChequearDodge(d){
  if(!d.grupo) return true;
  const a = areasActivas.get(d.grupo.id);
  const t = tokens.get(d.defensor.tokenId);
  if(!a || !t) return true;   // sin datos: por las dudas, efecto completo (más seguro que dejarlo pasar gratis)
  if(a.centro && Array.isArray(a.centro.linea)) return a.centro.linea.includes(nbPack(t.col, t.fila));   // la línea (Varita láser)
  if(a.centro && a.centro.cono) return conoDeArea(a.centro).has(nbPack(t.col, t.fila));   // el cono (Ráfaga arcana, 2026-10-10)
  return distanciaHex(a.centro, t) <= num(a.radio);
}

/* ---------- Fase 'dodge': minimizar solo, mostrar los No2 y el cartel "no me quiero mover" (pedido del dueño, 2026-09-27) ----------
   Mientras le toca decidir el dodge roll a ESTE cliente (el propio defensor, o el GM), el cuadro grande del duelo
   estorba para poder ver y arrastrar el token: se minimiza solo, se selecciona el token (así se ve su HUD, con el
   circulito de No2) y aparece un cartel abajo con la opción de declinar sin moverse. Al salir de la fase (se
   resolvió, moviéndose o declinando), el cuadro se vuelve a abrir solo — así se ve el veredicto. Para cualquier
   otro cliente (espectadores) estos dos hooks no hacen nada: cada uno mira su propio duelo como siempre. */
let dodgeBanner = null;   // {id, tokenId, nombre, grupoId}
// ¿Está Expuesto (Degollar)? Un creep, en sus datos (el GM); si no, lo que publica su resumen (js/17).
function tokenExpuesto(t){
  if(!t) return false;
  if(t.tipo === 'creep' && soyGM){ const sc = creepPrivadoDe(t.fichaId); if(sc) return Combatiente.expuesto(sc.estados); }
  const v = vinculo(t);
  return expuestoPub(v && v.resumen);
}
/* 😵 Un caído no esquiva (dueño, 2026-11-14: «al personaje caído no le tienen que aparecer ni siquiera notificaciones de esquivar ni nada»): con la vida
   en 0 (caído, inconsciente o muerto) no se le ofrece ningún dodge roll —el de un área, el «¿Esquiva?» de la Tormenta y el Meteoro (js/118), el de
   Tronco de huída ni el del arco— ni se le muestra el cartel; si cae mientras lo está haciendo (un ataque de oportunidad), el cartel se cierra, queda
   donde está y el área no lo alcanza (`resolverDodge(id, false, true)`, comun/duelo.js). El token se puede seguir arrastrando igual (dueño: «no debería haber restricciones para arrastrar el token»), pero eso no cuenta como
   dodge roll. Un caído es un cuerpo: ningún área lo alcanza (P225), así que «se queda» no le hace nada. */
function dodgeCaido(id){
  const t = tokens.get(id);
  if(!t) return false;
  return tokenFueraDeCombate(id);   // ☠ el criterio único (js/98)
}
// Lo resuelve la pantalla del GM o la de quien lo maneja (una transacción: lo toma una sola), sin cartel: la línea en la Mesa la pone el duelo.
function dodgeCaidoResolver(d){
  if(!d || !d.id || !d.defensor) return;
  if(!soyGM && !(fbUsuario && d.defensor.uid === fbUsuario.uid)) return;
  Duelo.resolverDodge(d.id, false, true).catch(err => console.error('No se pudo resolver el dodge roll de un caído:', err));   // (una transacción: lo toma una sola pantalla; el anuncio lo pone el duelo)
}
function dueloDodgeEmpieza(d){
  if(!d.defensor || !(soyGM || (fbUsuario && d.defensor.uid === fbUsuario.uid))) return;
  if(dodgeCaido(d.defensor.tokenId)){ dodgeCaidoResolver(d); return; }   // 😵 un caído no esquiva: ni el cuadro ni el cartel
  // Expuesto (Degollar, 2026-10-10): sin dodge roll — se queda en el área (lo resuelve el mapa del GM, una sola vez).
  if(tokenExpuesto(tokens.get(d.defensor.tokenId))){
    if(soyGM) Duelo.resolverDodge(d.id, false).then(() => mesaLinea(`😱 ${d.defensor.nombre} está Expuesto: no puede hacer el dodge roll y se queda en el área`, 'recordatorio'))
      .catch(err => console.error('No se pudo resolver el dodge roll de un Expuesto:', err));
    return;
  }
  // 🌩 El «¿Esquiva?» de a uno (js/118): el cuadro se queda abierto con la pregunta; recién con «Sí» se aparta y aparece el cartel (dueloDodgeSi).
  if(d.hab && d.hab.esquiva){ Duelo.abrir(d.id); return; }
  // ⚖ Con los No2 ya en negativo no hay dodge roll (dueño, 2026-11-14; js/118 dodgeNo2Negativos): se queda en el área. Lo resuelve una sola pantalla (el GM).
  { const t = tokens.get(d.defensor.tokenId), neg = dodgeNo2Negativos(t);
    if(neg !== null){
      if(soyGM) Duelo.resolverDodge(d.id, false).then(() => dodgeSinNo2Avisar(t, d.defensor.tokenId, (d.hab && d.hab.nombre) || 'el área', neg, !!(d.hab && d.hab.meteoro)))
        .catch(err => console.error('No se pudo resolver el dodge roll sin No2:', err));
      return;
    } }
  Duelo.abrir(d.id);
  Duelo.minimizar();
  seleccionar(d.defensor.tokenId);
  dodgeBanner = {id: d.id, tokenId: d.defensor.tokenId, nombre: d.defensor.nombre, grupoId: d.grupo && d.grupo.id, atacanteId: (d.atacante && d.atacante.tokenId) || '', ...(d.hab && d.hab.soloDodge ? {tormenta: (d.hab.dano && d.hab.dano.formula) || '?'} : {}), ...(d.hab && d.hab.meteoro ? {...(d.hab.rayo ? {rayo: true} : {}), meteoro: `${(d.hab.dano && d.hab.dano.formula) || '?'} ${d.hab.rayo ? 'eléctrico' : 'físico'}${d.hab.dano && d.hab.dano.extra ? ` + ${d.hab.dano.extra.formula} de ${d.hab.dano.extra.tipo}` : ''}`} : {})};   // (la Tormenta arcana: sin tirada · ☄ el Meteoro)
  renderDodgeBanner();
}
// 🌩 «Sí, esquiva» (comun/duelo.js, el cuadro ya se apartó): el token seleccionado y el cartel para arrastrarlo.
function dueloDodgeSi(d){
  if(!d || !d.defensor) return;
  if(dodgeCaido(d.defensor.tokenId)){ dodgeCaidoResolver(d); return; }   // 😵 (cayó entre la pregunta y el «Sí»)
  seleccionar(d.defensor.tokenId);
  dodgeBanner = {id: d.id, tokenId: d.defensor.tokenId, nombre: d.defensor.nombre, grupoId: d.grupo && d.grupo.id, esquiva: true, atacanteId: (d.atacante && d.atacante.tokenId) || ''};
  renderDodgeBanner();
}
function dueloDodgeTermina(d){
  if(dodgeBanner && dodgeBanner.id === d.id){ dodgeBanner = null; renderDodgeBanner(); }
  if(d.defensor && (soyGM || (fbUsuario && d.defensor.uid === fbUsuario.uid)) && !dodgeCaido(d.defensor.tokenId)) Duelo.abrir(d.id);   // 😵 a un caído no se le reabre el cuadro
}
/* 🪵 Tronco de huída (2026-10-10): esquivó un golpe directo con el Flash que da dodge roll → en la pantalla de quien esquivó, el mismo cartel
   del dodge roll (`libre`): puede moverse hasta 2 casilleros pagando sus No2 (aunque no le alcancen, como cualquier dodge); quien lo atacó no tiene
   ataque de oportunidad, otro rival pegado sí (dodgeOporDe, 2026-11-14); «Me quedo» lo cierra, y se cierra solo al moverse. Estando Expuesto no puede moverse (no reacciona con No2). */
function dueloDodgeLibre(d){
  const t = d.defensor && tokens.get(d.defensor.tokenId);
  if(!t) return;
  if(dodgeCaido(d.defensor.tokenId)) return;   // 😵 un caído no esquiva (ni Tronco de huída ni el del arco): sin cartel
  if(tokenExpuesto(t)){ toast(`${d.defensor.nombre} está Expuesto: no puede hacer el dodge roll`); return; }
  seleccionar(d.defensor.tokenId);
  // 🏹 Parry a distancia con arco (2026-10-12): el dodge roll es obligatorio para contraatacar: 1 casillero más lejos del atacante, pagando sus No2.
  const arco = !!(d.contacto && d.contacto.dodgeArco);
  dodgeBanner = {id: d.id, tokenId: d.defensor.tokenId, nombre: d.defensor.nombre, libre: true, esDodge: true, motivo: 'un dodge roll', atacanteId: (d.atacante && d.atacante.tokenId) || '', ...(arco ? {arco: true} : {}), ...(num(d.contacto && d.contacto.dodgeN) > 0 ? {dodgeN: num(d.contacto.dodgeN)} : {})};
  renderDodgeBanner();
}
const dodgeLibreDe = id => !!(dodgeBanner && dodgeBanner.libre && dodgeBanner.tokenId === id);
/* 🏃 El dodge roll y el ataque de oportunidad (dueño, 2026-11-14: «si el dodge roll primero requiere una tirada de Evasión exitosa, eso ya implica que no
   hay ataque de oportunidad contra la persona que estás esquivando. Pero si tenés dos rivales adyacentes, uno te ataca, tirás dodge roll, el otro tiene
   ataque de oportunidad»): al que originó lo que se esquiva (el que atacó, o quien lanzó el área) no le da oportunidad; a los demás rivales pegados, sí.
   Lo usan oportunidadCorte (js/17) y oportunidadEvaluarRuta (js/02). → null (no está en ningún movimiento especial), {todos: true} (un movimiento libre
   que no es un dodge roll y no le da oportunidad a nadie: Hit and run, Disparo y repliegue, Bomba de humo, la huida del robo) o {excluir: tokenId}. */
function dodgeOporDe(id){
  if(!dodgeBanner || dodgeBanner.tokenId !== id) return null;
  if(dodgeBanner.libre && !dodgeBanner.esDodge) return {todos: true};
  return {excluir: String(dodgeBanner.atacanteId || '')};
}
/* 🏃 Un dodge roll frenado por un ataque de oportunidad (2026-11-14): mientras el rival decide, el token quedó a mitad de camino; no se revisa todavía si
   salió del área (antes se resolvía «sigue adentro» al llegar a la casilla donde se frenó, aunque después siguiera su camino). Lo marca js/06 al frenarse
   y lo saca js/17 al seguir (o si lo atacaron: ahí el cartel del dodge roll sigue, para volver a arrastrar el token). */
const dodgeFrenado = new Set();
function renderDodgeBanner(){
  // Con la estética del cuadro del duelo (2026-10-03, pedido del dueño: unificar los carteles de combate): comun/aviso-combate.js.
  if(!dodgeBanner){ AvisoCombate.cartel('dodge', null); return; }
  if(dodgeBanner.libre && dodgeBanner.arco){
    AvisoCombate.cartel('dodge', {icono: '🏹', titulo: `${dodgeBanner.nombre}: dodge roll para contraatacar`, posicion: 'abajo',
      texto: 'Con el arco, para contraatacar: arrastrá el token 1 o 2 casilleros, más lejos del atacante (tienen que alcanzarte los No2; quien te atacó no tiene ataque de oportunidad, otro rival pegado sí).',
      botones: [{texto: '✋ No contraataco', alClic: () => { dodgeBanner = null; renderDodgeBanner(); }}]});
    return;
  }
  if(dodgeBanner.libre && dodgeBanner.antes){   // 💨 Disparo y repliegue (js/57): se mueve ANTES de disparar
    const n = dodgeBanner.alejarse, sigue = dodgeBanner.alMover, cancela = dodgeBanner.alCancelar;
    AvisoCombate.cartel('dodge', {icono: '💨', titulo: `${dodgeBanner.nombre} se reacomoda antes de disparar`, posicion: 'abajo',
      texto: `Arrastrá el token hasta ${n} casillero${n === 1 ? '' : 's'}: gratis y sin ataque de oportunidad. Al soltarlo, elegís a quién disparar.`,
      botones: [{texto: '🏹 Disparar desde acá', alClic: () => { dodgeBanner = null; renderDodgeBanner(); if(sigue) sigue(); }},
        {texto: '✕ Cancelar', sec: true, alClic: () => { dodgeBanner = null; renderDodgeBanner(); if(cancela) cancela(); }}]});
    return;
  }
  if(dodgeBanner.libre && dodgeBanner.alejarse){   // 💨 Picar y alejarse (js/57)
    const n = dodgeBanner.alejarse;
    AvisoCombate.cartel('dodge', {icono: '💨', titulo: `${dodgeBanner.nombre} se aleja`, posicion: 'abajo',
      texto: `Arrastrá el token hasta ${n} casillero${n === 1 ? '' : 's'}: gratis y sin ataque de oportunidad.`,
      botones: [{texto: '✋ Se queda', alClic: () => { dodgeBanner = null; renderDodgeBanner(); }}]});
    return;
  }
  if(dodgeBanner.libre && dodgeBanner.robo){   // 🫳 la huida del ladrón (js/47)
    AvisoCombate.cartel('dodge', {icono: '🫳', titulo: `${dodgeBanner.nombre} huye con lo robado`, posicion: 'abajo',
      texto: `Arrastrá el token hasta ${typeof ROBO_HUIDA !== 'undefined' ? ROBO_HUIDA : 3} casilleros (paga sus No2; sin ataque de oportunidad).`,
      botones: [{texto: '✋ Se queda', alClic: () => { dodgeBanner = null; renderDodgeBanner(); }}]});
    return;
  }
  if(dodgeBanner.libre){
    AvisoCombate.cartel('dodge', {icono: '🪵', titulo: `${dodgeBanner.nombre} esquivó: dodge roll`, posicion: 'abajo',
      texto: `Arrastrá el token hasta ${num(dodgeBanner.dodgeN) || 2} casilleros (paga sus No2; quien te atacó no tiene ataque de oportunidad, otro rival pegado sí).`,
      botones: [{texto: '✋ Me quedo', alClic: () => { dodgeBanner = null; renderDodgeBanner(); }}]});
    return;
  }
  if(dodgeBanner.esquiva){   // 🌩 la ronda de a uno (js/118): por encima de cualquier cuadro, para que nunca quede tapado
    const el = AvisoCombate.cartel('dodge', {icono: '🏃', titulo: `${dodgeBanner.nombre} esquiva: dodge roll`, posicion: 'abajo',
      texto: 'Arrastrá el token hasta 2 casilleros para salir del área (paga sus No2): al soltarlo se revisa solo si salió.',
      botones: [{texto: '🔎 Ver el duelo', sec: true, alClic: () => Duelo.abrir(dodgeBanner.id)}, {texto: '✋ Me quedo donde estoy', alClic: () => dodgeDeclinar()}]});
    if(el) el.style.zIndex = '99500';
    return;
  }
  AvisoCombate.cartel('dodge', {icono: dodgeBanner.rayo ? '⚡' : dodgeBanner.meteoro ? '☄' : dodgeBanner.tormenta ? '🌩' : '🏃', titulo: dodgeBanner.rayo ? `Le cae el rayo a ${dodgeBanner.nombre} (${dodgeBanner.meteoro})` : dodgeBanner.meteoro ? `Le cae el meteoro a ${dodgeBanner.nombre} (${dodgeBanner.meteoro})` : dodgeBanner.tormenta ? `Le cae la tormenta a ${dodgeBanner.nombre} (${dodgeBanner.tormenta})` : `${dodgeBanner.nombre} ganó la Evasión`, posicion: 'abajo',
    texto: 'Arrastrá el token hasta 2 casilleros para intentar salir del área: al soltarlo se revisa solo si salió.',
    botones: [{texto: '🔎 Ver el duelo', sec: true, alClic: () => Duelo.abrir(dodgeBanner.id)}, {texto: '✋ No me quiero mover', alClic: () => dodgeDeclinar()}]});
}
// 🏃 Al soltar el movimiento del que hace el dodge roll de un área, se revisa solo si salió (2026-10-26, dueño: antes había que abrir el duelo
// y tocar «Ya se movió: revisar», y el cartel seguía diciendo «Arrastrá…» con «No me quiero mover»).
// 😵 Si el que estaba haciendo el dodge roll cae (un ataque de oportunidad lo dejó en 0), el cartel se cierra solo y queda donde está (el de un área,
// «se queda»: no le pasa nada, un caído es un cuerpo). Arrastrarlo después ya no cuenta como dodge roll.
setInterval(() => {
  if(!dodgeBanner || !dodgeCaido(dodgeBanner.tokenId)) return;
  const b = dodgeBanner;
  dodgeBanner = null; renderDodgeBanner();
  dodgeFrenado.delete(b.tokenId);
  if(!b.libre && b.id) Duelo.resolverDodge(b.id, false, true).catch(err => console.error('No se pudo cerrar el dodge roll de un caído:', err));
  else mesaLinea(`💀 ${b.nombre} cayó: se termina su dodge roll`, 'recordatorio');
}, 1000);
function dodgeTrasMover(id){
  if(!dodgeBanner || dodgeBanner.libre || dodgeBanner.tokenId !== id || dodgeFrenado.has(id) || dodgeCaido(id)) return;
  setTimeout(() => { if(dodgeBanner && !dodgeBanner.libre && dodgeBanner.tokenId === id && !dodgeFrenado.has(id)) dodgeDeclinar(); }, 400);
}
async function dodgeDeclinar(){
  if(!dodgeBanner) return;
  const {id, tokenId, grupoId} = dodgeBanner;
  const adentro = dueloChequearDodge({grupo: grupoId ? {id: grupoId} : null, defensor: {tokenId}});
  try{ await Duelo.resolverDodge(id, !adentro); }
  catch(err){ console.error('No se pudo resolver el dodge roll:', err); toast('No se pudo resolver el dodge roll'); }
}

// El casteador eligió una habilidad de área (asistente-duelo-hab.js: objetivo 'area' + radio) y le tocó elegir el
// centro: arma la lista de objetivos (adentro del radio, rivales — nunca el propio casteador ni tokens ocultos —
// salvo que la habilidad tenga fuego amigo) y crea el documento del área; el primer sub-duelo lo crea
// escucharAreas() apenas llega el snapshot nuevo (mismo camino que cualquier avance de la cascada).
// Las casillas del cono de un área (`centro` = {col, fila, cono, rot}): el mismo de la detección, desde esa casilla y mirando para ahí.
/* Las 12 direcciones de una línea recta (2026-10-05, dueño, con dibujo): las 6 «de lado» (hacia cada vecino) pegan en todas las casillas hasta
   `largo`; las 6 «diagonales» (entre dos vecinos) solo en las casillas que caen justo sobre la línea, salteadas (con largo 4: a 2 y a 4, como mucho
   2 tokens). Coordenadas axiales (q, r) de hexACubo. → [[{col, fila}…] × 12] (las diagonales que no llegan a ninguna casilla, afuera). */
const LINEA_LADOS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]], LINEA_DIAG = [[2, -1], [1, 1], [-1, 2], [-2, 1], [-1, -1], [1, -2]];
function lineasPosibles(desde, largo){
  const c0 = hexACubo(desde), celda = (dq, dr, k) => ({col: cuboACol(c0.q + k * dq, c0.r + k * dr), fila: cuboAFila(c0.q + k * dq, c0.r + k * dr)});
  const out = LINEA_LADOS.map(([dq, dr]) => Array.from({length: largo}, (_, i) => celda(dq, dr, i + 1)));
  LINEA_DIAG.forEach(([dq, dr]) => { const cel = []; for(let k = 1; 2 * k <= largo; k++) cel.push(celda(dq, dr, k)); if(cel.length) out.push(cel); });
  return out;
}
// Cuál de las líneas apunta hacia `punto` (coordenadas del mundo): la de ángulo más parecido.
function lineaHacia(desde, lineas, punto){
  const o = hexCentro(desde.col, desde.fila), ang = Math.atan2(punto.y - o.y, punto.x - o.x);
  let mejor = 0, md = Infinity;
  lineas.forEach((cel, i) => {
    const f = hexCentro(cel[cel.length - 1].col, cel[cel.length - 1].fila);
    let d = Math.abs(Math.atan2(f.y - o.y, f.x - o.x) - ang);
    if(d > Math.PI) d = 2 * Math.PI - d;
    if(d < md){ md = d; mejor = i; }
  });
  return mejor;
}
// Mientras se elige la dirección: las 12 puntas marcadas, la trayectoria de la que apunta el mouse y, titilando, a quiénes alcanzaría (todos:
// tiene fuego amigo). La dibuja js/05 (dibujarLineaPreview) y la mueve js/06 (lineaPreviewMover).
let lineaPreview = null;   // {desde, lineas, idx, propioId}
function lineaPreviewMover(punto){
  const lp = lineaPreview;
  if(!lp) return;
  const i = lineaHacia(lp.desde, lp.lineas, punto);
  if(i === lp.idx) return;
  lp.idx = i;
  const set = new Set(lp.lineas[i].map(c => nbPack(c.col, c.fila)));
  objetivosResaltados = new Set([...tokens.entries()].filter(([id, t]) => id !== lp.propioId && set.has(nbPack(t.col, t.fila)) && (!t.oculto || soyGM) && !t.bajoTierra && !tapadoPorNiebla(t)).map(([id]) => id));
  pedirDibujo();
}
function conoDeArea(c){ return new Set(zonasSigilo({col: c.col, fila: c.fila, rotacion: num(c.rot)}, {area: true}).cono.map(x => nbPack(x.col, x.fila))); }
// «Por la espalda» (2026-10-03): el atacante está en el punto ciego del defensor — la misma cuña ciega de la visión (VISION_CUNA_CIEGA a cada
// lado de atrás; las diagonales de atrás sí se ven): pegado, solo el casillero justo de atrás. Y SOLO si el atacante está en sigilo (dueño,
// 2026-10-03): si el defensor lo puede ver, aunque venga por atrás, se da vuelta para defenderse.
/* Embestida (piernas, 2026-10-06, dueño): el primer ataque del turno suma la Embestida de quien ataca (`embestida`, PdG) si sus últimos 2 pasos
   (o más) fueron en línea recta, en la misma dirección, y el rival está en la casilla siguiente de esa línea (le llegó de frente). Una vez por
   turno. → el PdG extra (0 si no corresponde). */
const embestidaUsadas = new Set();
/* Anillos Comunes (2026-10-06): **Pulso quieto** (PdG) y **Foco** (PdG.Esp, en una habilidad que tira PdG.Esp): si quien ataca no se movió en este
   turno. **Primera sangre**: daño extra en su primer ataque del combate (se gasta al atacar; se libera al volver a narrativo, js/25). */
// `dano` (2026-12-09, los Buenos de Puntería Certera y Foco Arcano): con la misma condición, el daño extra (`pulsodano`) o el Ef.Esp extra (`focoefesp`).
function quietoDe(atq, ataque, dano){
  // 💍 (2026-11-20) «No se movió ni en esta ronda ni en la anterior» ya no es memoria de esta pantalla: con orden de turnos sale de lo anotado
  // en la partida (js/126 `quietoActivo`, comun/quieto.js), y recién desde la ronda 2. Sin orden de turnos, como antes.
  quietoDe.que = '';
  if(!atq || !atq.id) return 0;
  // 🧘 Concentración (pasiva del Mago, 2026-12-21, P485): +N PdG.Esp en una habilidad que tira PdG.Esp si no se movió en esta ronda (como la Apuntada).
  const conc = !dano && ataque && ataque.hab && ((ataque.hab.tira && (ataque.hab.tira.stat || ataque.hab.tira)) === 'pdgmg')
    && (typeof apuntadaActiva === 'function' ? apuntadaActiva(atq.id) : !seMovioEsteTurno(atq.id)) ? Math.max(0, Math.round(statPiesDe(atq, 'concentra'))) : 0;
  const anillo = quietoDeAnillo(atq, ataque, dano);
  if(!dano) quietoDe.que = [anillo > 0 ? 'foco' : '', conc > 0 ? 'concentración' : ''].filter(Boolean).join(' + ');   // el nombre para el cuadro del duelo
  return conc + anillo;
}
function quietoDeAnillo(atq, ataque, dano){
  const activo = typeof quietoActivo === 'function' ? quietoActivo(atq.id) : (!seMovioEsteTurno(atq.id) && !seMovioTurnoAnterior(atq.id));
  if(!activo) return 0;
  const hab = ataque && ataque.hab;
  if(!hab) return Math.max(0, Math.round(statPiesDe(atq, dano ? 'pulsodano' : 'pulso')));   // el Pulso quieto, como el Foco (dueño, 2026-10-19)
  const tira = hab.tira && (hab.tira.stat || hab.tira);
  if(tira !== 'pdgmg') return 0;
  // 💍 El Foco (dueño, 2026-10-19): si no se movió ni en esta ronda ni en la anterior (el Pulso quieto, igual).
  return Math.max(0, Math.round(statPiesDe(atq, dano ? 'focoefesp' : 'foco')));
}
const primeraSangreUsadas = new Set();
function primeraSangreDe(atq, ataque){
  if(!atq || !atq.id || (ataque && ataque.hab) || primeraSangreUsadas.has(atq.id) || modoMapa !== 'combate') return 0;
  return Math.max(0, Math.round(statPiesDe(atq, 'primerasangre')));
}
function embestidaDe(atq, def){
  if(!atq || !def || !atq.id) return 0;
  const n = Math.max(0, Math.round(statPiesDe(atq, 'embestida')));
  if(!n) return 0;
  const clave = `${atq.id}@${Math.round(num(mantenimientoNumero))}`;
  const r = embestidaRutas.get(atq.id);
  if(embestidaUsadas.has(clave) || !r || r.clave !== clave || r.celdas.length < 3) return 0;
  const c = r.celdas.slice(-3).map(x => hexACubo(x)), cd = hexACubo(def), ca = hexACubo(atq);
  const fin = r.celdas[r.celdas.length - 1];
  if(fin.col !== atq.col || fin.fila !== atq.fila) return 0;   // se movió después por otro lado
  const paso = (a, b) => ({q: b.q - a.q, r: b.r - a.r});
  const p1 = paso(c[0], c[1]), p2 = paso(c[1], c[2]), p3 = paso(ca, cd);
  const igual = (a, b) => a.q === b.q && a.r === b.r;
  return igual(p1, p2) && igual(p2, p3) && distanciaHex(atq, def) === 1 ? n : 0;
}
// 🎯 La Presa (2026-10-21, el Disparo señalador): si el defensor la tiene y quien ataca es su rival, +2 al daño (la Evasión −1 ya la trae el estado).
// Cuánto, lo dice el `presa` del estado o de su preset (2026-10-25: la Presa señalada del Support, +4); con dos encima, vale la más fuerte.
function presaContra(atq, def){
  if(!atq || !def || !dueloEsRival(atq, def)) return 0;
  const est = (((vinculo(def) || {}).resumen || {}).estados || []);
  return est.reduce((m, e) => Math.max(m, Combatiente.presaValor(e)), 0);
}
/* 🥷 Atacar desde el sigilo (N12, dueño, 2026-12-22): lo pregunta comun/duelo.js al crear cualquier duelo (`Duelo.crear`), con los ids de los dos tokens.
   → null si quien ataca no está en sigilo; si está, {lejos}: con un arma de rango o una habilidad, a más de 1 casillero (la PdG va a la mitad). */
function sigiloDeAtaque(atqId, defId, ataque){
  const atq = tokens.get(atqId), def = tokens.get(defId);
  if(!atq || !def || atqId === defId || !enSigilo({...atq, id: atqId})) return null;
  return {lejos: !!(ataque && (ataque.rango || ataque.hab)) && distanciaHex(atq, def) > 1};
}
function porLaEspalda(atq, def){
  return !!(atq && def && enSigilo(atq) && enCunaCiega(atq, def));
}
// 🗡 Ataque por la espalda, regla general (2026-10-15, dueño): +1 PdG si quien ataca está en la cuña ciega del defensor (a cualquier distancia, sin
// hacer falta sigilo); con Paso ligero (pasos silenciosos), +1 más. Solo ataques (con el arma o con arreglos), no una habilidad dirigida. Desde el
// sigilo también se suma, encima de la Evasión en 1 (N12, dueño, 2026-12-22; antes lo reemplazaba).
function espaldaBono(atq, def, ataque){
  if(!atq || !def || (ataque && ataque.hab) || !enCunaCiega(atq, def)) return 0;
  return 1 + (pasosSilenciosos(atq) ? 1 : 0) + Math.max(0, Math.min(3, Math.round(num(ataque && ataque.espaldaMas))));   // + 🗡 Maestría en armas punzantes (2026-11-20: lo trae el ataque, Combatiente.ataqueDeArma)
}
// 🦅 Ojo de carancho (2026-11-07, dueño): +1 PdG si quien ataca tiene la pasiva y el defensor algún estado malo activo (Combatiente.conEstadoMalo).
// La pasiva: un personaje la publica en su resumen; la de un creep la ve el GM en su ficha privada (ordenPasiva, js/102). Vale para el PdG y el PdG.Esp (armas y hechizos); si la habilidad no tira ninguno de los dos, duelo.js no la suma.
function caranchoBono(atq, def){
  if(!atq || !def || !dueloEsRival(atq, def) || typeof ordenPasiva !== 'function') return 0;
  const val = num(ordenPasiva(atq, 'ojoCarancho', 'ojocarancho'));
  if(!(val > 0)) return 0;
  const e = estadoDe(def);
  return e && Combatiente.conEstadoMalo(e.estados) ? Math.round(val) : 0;
}
// 💀 Huele la muerte (2026-12-17, dueño, el Cóndor maldito): +N a la PdG especial de quien tiene la pasiva contra un rival con la mitad de la vida o
// menos (la barra que ve el mapa). Solo la PdG.Esp: duelo.js la suma si la habilidad tira PdG.Esp.
function hueleBono(atq, def){
  if(!atq || !def || !dueloEsRival(atq, def) || typeof ordenPasiva !== 'function') return 0;
  const val = num(ordenPasiva(atq, 'hueleMuerte', 'huelemuerte'));
  if(!(val > 0)) return 0;
  const e = estadoDe(def);
  return e && !e.muerto && e.hp > 0 && e.hp <= 0.5 ? Math.round(val) : 0;
}
// ¿`atq` está en el punto ciego de `def`? La misma cuña de la visión (VISION_CUNA_CIEGA a cada lado de atrás; las diagonales de atrás se ven).
function enCunaCiega(atq, def){
  if(!atq || !def) return false;
  const k = ((Math.round(num(def.rotacion || 0) / 60) % 6) + 6) % 6;
  const rot = k * 60 * Math.PI / 180, bx = Math.sin(rot), by = -Math.cos(rot);   // "atrás" del defensor (como offsetsVision)
  const a = hexCentro(atq.col, atq.fila), d = hexCentro(def.col, def.fila);
  const vx = a.x - d.x, vy = a.y - d.y, largo = Math.hypot(vx, vy);
  if(!largo) return false;
  const ang = Math.acos(Math.max(-1, Math.min(1, (vx * bx + vy * by) / largo))) * 180 / Math.PI;
  return ang < VISION_CUNA_CIEGA - 1;
}
// Lo que deja en el suelo un área (2026-10-05, armas especiales: el fuego de la bola, el suelo de la ventisca): una zona persistente del motor
// de zonas, en la misma flor, con sus turnos, daño y/o estado (y su resistencia, contra el valor de quien la lanzó).
function dueloZonaQueda(hab, centro, radio, yo){
  const z = hab.zonaQueda;
  crearElementoZona({col: centro.col, fila: centro.fila}, {
    radio, turnos: z.turnos || 1, nombre: `${hab.nombre}${z.nombre ? ': ' + z.nombre : ''}`.slice(0, 40), color: z.color || '', amiga: !z.soloRivales,   // a todos, salvo «solo a los rivales» (2026-10-15)
    dano: z.dano || '', ignoraDef: true, danoTipo: z.tipoDano || '', estado: z.estado || null,
    ...(z.contra ? {resistStat: z.contra, tiraStat: z.tira || 'dmgesp', tiraValor: num(z.tiraValor)} : {}),
    enMantenimiento: z.enMantenimiento !== false, cadaPaso: !!z.cadaPaso, inmediata: !!z.inmediata, casteadorRef: String(yo.ref || ''),
    casteadorTipo: yo.tipo === 'creep' ? 'creep' : 'pj', altura: z.altura,   // (inmediata: el hielo, a quien ya está adentro, 2026-10-17) — estos dos quedaban adentro del comentario de arriba hasta el 2026-10-26: la zona de un creep salía «de un personaje» y sin altura
    directo: !!(z.directo || (hab.dano && (hab.dano.directo || hab.dano.trueDamage))),   // lo que deja una varita de daño directo, también directo (2026-10-07); o el piso que lo pide (🍾 la molotov, 2026-12-04)
  }).catch(err => console.error('No se pudo dejar la zona del área:', err));
}
/* 💥 Explotar al terminar (2026-10-10, Armadura arcana): lo que absorbió, como daño arcano a cada rival alrededor de quien la tenía. Es la
   cascada de un área (una onda): quien la tenía tira su PdG.Esp una vez, cada uno su Evasión, y quien gana tiene dodge roll. */
function explotarAlTerminar(t, ex){
  if(!t || !ex) return;
  const dano = Math.max(0, Math.round(num(ex.absorbido)));
  if(!dano){ mesaLinea(`💥 ${ex.nombre} de ${nombreDe(t)} se terminó sin haber absorbido nada: no explota`); return; }
  mesaLinea(`💥 ${ex.nombre} de ${nombreDe(t)} se termina y explota: ${dano} de daño ${ex.tipo || 'arcano'}${ex.directo ? ' directo' : ''} alrededor (se esquiva con dodge roll)`);
  const hab = {nombre: `💥 ${ex.nombre}`, objetivo: 'onda', radio: ex.radio || 1, dodge: true, tira: {stat: 'pdgmg', etq: 'PdG.Esp'},
    contra: [{modo: 'eva', stat: 'eva', etq: 'Evasión'}], dano: {formula: String(dano), tipo: ex.tipo || 'arcano', ignoraDef: true, ...(ex.directo ? {directo: true} : {})}, efectos: [], sinOposicion: false};
  dueloElegirAreaMapa({yo: {ref: t.fichaId, tipo: t.tipo === 'creep' ? 'creep' : 'pj', nombre: nombreDe(t)}, ataque: {hab}});
}
function dueloElegirAreaMapa(msg){
  const yo = msg.yo, hab = msg.ataque.hab;
  cerrarBotonera();
  seleccion = null; hudCerrar(); pedirDibujo();
  const propio = t => t.fichaId === yo.ref && t.tipo === yo.tipo;
  const radio = Math.max(0, Math.round(num(hab.radio)) || 0);
  if(typeof debilApuntar === 'function' && hab.objetivo !== 'onda' && hab.objetivo !== 'cono' && !msg.centroFijo) debilApuntar(msg, true);   // 🎯 (js/89): mientras se marca el centro o la línea
  // msg.alCancelar (2026-10-23): las Acciones de un creep reabren su recuadro y devuelven lo cobrado (js/12); si no, el aviso al marco de siempre.
  const cancelado = () => { if(msg.alCancelar){ msg.alCancelar(); return; } try{ MensajesMapa.alMarco($('#botonera-marco'), 'duelo-cancelado'); }catch(e){} };
  const lanzar = async h => {
    const todos = [...tokens.entries()].map(([id, t]) => ({...t, id}));
    const mio = todos.find(propio);
    const casteador = {ref: String(yo.ref || ''), tipo: yo.tipo, nombre: String(yo.nombre || '').slice(0, 40), uid: (mio && mio.duenoUid) || fbUsuario.uid, tokenId: mio ? mio.id : ''};
    const enCono = h.cono ? conoDeArea(h) : h.linea ? new Set(h.linea) : null;   // el cono (Sonic Boom) o la línea (Varita láser): sus casillas
    if(hab.zonaQueda) dueloZonaQueda(hab, h, Math.max(1, radio), yo);   // lo que deja en el suelo (bola de fuego, ventisca)
    if(hab.destello) await destelloEn(h, radio, yo, hab, todos.filter(t => !t.oculto && !t.bajoTierra && !etereoDe(t) && !propio(t) && distanciaHex(h, t) <= radio && dueloEsRival(yo, t)));   // ☀ el destello (Destello revelador)
    if(hab.anula) await anularEn(new Set(celdasFlor(hab.anulaDirigida ? 0 : Math.max(1, radio)).map(o => { const c0 = hexACubo(h); return nbPack(cuboACol(c0.q + o.dq, c0.r + o.dr), cuboAFila(c0.q + o.dq, c0.r + o.dr)); })), yo, hab, todos.filter(t => !propio(t) && dueloEsRival(yo, t)));   // 🚫 la Anulación: lo mágico del área
    if(hab.despeja) despejarEn(enCono || new Set(celdasFlor(Math.max(1, radio)).map(o => { const c0 = hexACubo(h); return nbPack(cuboACol(c0.q + o.dq, c0.r + o.dr), cuboAFila(c0.q + o.dq, c0.r + o.dr)); })), hab.nombre);   // el vendaval
    let objetivos = todos
      .filter(t => !sueltoNoAtacable(t))   // 📦 un token suelto sin vida: no lo alcanza (2026-11-25)
      .filter(t => !tokenFueraDeCombate(t.id))   // 💀 un caído es un cuerpo esperando que lo revivan: ningún área lo alcanza (P225, dueño, 2026-10-27; ☠ P387 5: el criterio único, js/98)
      // Un área de aliados (2026-10-23, la Oleada sanadora): entran los suyos ocultos (el GM con sus creeps) y él mismo (en un área; la onda, no: los gritos
      // son «no él»); una curación no les llega a los caídos.
      .filter(t => (!t.oculto || (hab.aliados && soyGM)) && !t.bajoTierra && !etereoDe(t) && (!propio(t) || (hab.aliados && hab.objetivo === 'area') || hab.incluyePropio) && (enCono ? enCono.has(nbPack(t.col, t.fila)) : distanciaHex(h, t) <= radio || (h.otro && distanciaHex(h.otro, t) <= radio)))   // (h.otro: la casilla de salida del Remolino)
            .filter(t => !hab.anula || !(t.tipo === 'pj' && String(t.fichaId || '').includes(SEP_INVOCACION)))   // 🚫 las invocaciones las resuelve anularEn (contra su invocador)
      .filter(t => typeof objetoFueraDelArea !== 'function' || !objetoFueraDelArea(t))   // 🚩 un objeto (tótem, estandarte, token suelto con vida) no entra al duelo: a quien lo decide le llega «¿Lo afecta?» (js/139, 2026-11-27, dueño, P372)
      .filter(t => hab.aliados ? !dueloEsRival(yo, t) : (hab.fuegoAmigo || h.linea || dueloEsRival(yo, t)))   // (la línea tiene fuego amigo: dueño, 2026-10-05; `aliados`: solo los suyos, 2026-10-13)
      .filter(t => !hab.conVista || lineaLibre(h, t, solidosSet()))   // la luz (Varita de la luz): todos los rivales que alcanza a ver, en sigilo o no (dueño, 2026-10-05)
      .sort((a, b) => h.linea ? distanciaHex(h, a) - distanciaHex(h, b) : 0)   // en la línea, del más cercano al más lejano (el láser largo pierde 1 por cada uno)
      .map(t => t.id);
    // 🎯 Precisión arcana (pasiva del Mago, P485, js/183): un aliado que elige no recibe el área.
    if(mio && typeof precisionArcana === 'function') objetivos = await precisionArcana(mio, yo, hab, objetivos);
    // 🚩 Los objetos con vida que quedaron adentro (js/139): el aviso a quien decide, sin frenar la cascada. Desde el 2026-11-28 (dueño, opción A;
    // P375) el cartel espera a que termine el duelo del área: se publica cuando el área ya existe (con su id) o, si no hay ningún combatiente, enseguida.
    let objetosAvisados = false;
    const objetosAdentro = typeof objetosEnAreaAvisar === 'function' && !hab.aliados && !habEsCura(hab) ? (() => {
      const adentro = t => enCono ? enCono.has(nbPack(t.col, t.fila)) : distanciaHex(h, t) <= radio || (h.otro && distanciaHex(h.otro, t) <= radio);
      return todos.filter(t => !propio(t) && !t.bajoTierra && adentro(t) && (hab.fuegoAmigo || h.linea || dueloEsRival(yo, t)));
    })() : [];
    const avisarObjetos = espera => {
      if(objetosAvisados || !objetosAdentro.length) return Promise.resolve([]);
      objetosAvisados = true;
      return objetosEnAreaAvisar(objetosAdentro, {efecto: hab.nombre, quienTokenId: mio ? mio.id : '', quienNombre: yo.nombre, ...(espera ? {espera} : {})});
    };
    if(!objetivos.length && hab.anula){ avisarObjetos(); return; }   // 🚫 la Anulación ya resolvió lo suyo (zonas, invocaciones, el Ojo) en anularEn
    // 🙈 Los que esta pantalla no ve (en sigilo, ocultos, en la niebla…) van aparte, sin que el bando que la lanzó se entere (P263, js/130).
    const ocultosArea = typeof areaOcultosDe === 'function' ? areaOcultosDe(hab, objetivos) : [];
    const visiblesArea = objetivos.filter(id => !ocultosArea.includes(id));
    if(!visiblesArea.length){
      avisarObjetos();   // 🚩 sin combatientes a la vista: el cartel, enseguida
      toast(hab.conVista ? `💡 ${hab.nombre || 'La luz'}: no había ningún rival a su alcance` : 'No hay nadie adentro del área');   // (lo mismo que si no hubiera nadie)
      if(ocultosArea.length) await areaLanzarOcultos({hab, casteador, h, radio, ocultos: ocultosArea, deArea: ''});
      return;
    }
    let habArea = hab, objetivosArea = visiblesArea;
    // 🌩☄ La Tormenta arcana y el Meteoro, de a uno (2026-11-13, dueño): el d20, la ronda de «¿Esquiva?», la lluvia y el daño (js/118).
    if((hab.tormenta || hab.meteoro) && typeof secuenciaArea === 'function'){
      const avisados = avisarObjetos({seq: true});   // 🚩 el cartel, cuando termina la secuencia (o se corta)
      Promise.resolve().then(() => secuenciaArea({yo, casteador, hab, centro: {col: h.col, fila: h.fila}, radio, objetivos}))
        .catch(err => console.error('La secuencia del área:', err)).then(() => avisados.then(objetosEnAreaSoltar));
      return;
    }
    // 💥 La onda del Shockwave, para todas las pantallas (js/94, 2026-11-03), y el duelo recién cuando se terminó de ver (dueño, el mismo día: «el
    // menú del duelo se abrió antes de que se terminara de apreciar la animación. Dale un margen de algunos ms»).
    // Desde el 2026-11-03 también las otras ondas (Pisotón, Nova arcana, Remolino, Grito…) y el cono del Sonic Boom, cada una con su variante.
    const ondaVar = (hab.objetivo === 'onda' || hab.objetivo === 'cono') && mio && typeof ondaFxVariante === 'function' ? ondaFxVariante(hab) : null;
    const conOnda = !!ondaVar;
    if(conOnda){
      let ang = null;
      if(h.cono && enCono && enCono.size){ const C = hexCentro(mio.col, mio.fila); ang = FxOnda.anguloHacia(C, [...enCono].map(k => { const q = nbUnpack(k); return hexCentro(q.col, q.fila); })); }
      try{ ondaFxPublicar(mio.id, radio, `${nombreDe(mio)}: ${String(hab.nombre || 'Shockwave').replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, '')}`, {variante: ondaVar, ang}); }catch(err){ console.error('No se pudo publicar la onda:', err); }
      await new Promise(r => setTimeout(r, ((window.FxOnda && FxOnda.DURACION) || 1700) + 400));
    }
    // ✨ La Lanza arcana (js/120, 2026-11-19): la carga, la lanza que recorre la línea y las chispas en cada uno; el duelo, cuando ya se vio.
    if(h.linea && mio && typeof lanzaFxEs === 'function' && lanzaFxEs(hab)){
      try{ await lanzaFxPublicar(mio.id, {col: mio.col, fila: mio.fila}, h.linea, objetivosArea); }catch(err){ console.error('No se pudo publicar la Lanza:', err); }
      await new Promise(r => setTimeout(r, LANZA_DUR + 350));
    }
    try{
      const refArea = await coleccionAreas().add({
        casteador, hab: Duelo.limpiarHab(habArea), centro: {col: h.col, fila: h.fila, ...(h.cono ? {cono: true, rot: h.rot} : {}), ...(h.linea ? {linea: h.linea} : {}), mapa: mapaMostrado}, radio, objetivos: objetivosArea, duelos: [], indice: 0, estado: AREA_EN_CURSO,
        creadoPor: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
      });
      avisarObjetos({areas: [refArea.id]});   // 🚩 el cartel, cuando termine la cascada de esta área
      if(msg.alLanzar){ try{ msg.alLanzar(); }catch(err){ console.error('Después de lanzar el área:', err); } }   // 🌋 el d10 del Temblor subterráneo de un personaje (js/11)
      if(ocultosArea.length) await areaLanzarOcultos({hab, casteador, h, radio, ocultos: ocultosArea, deArea: refArea.id});
    }catch(err){
      avisarObjetos();   // (no se pudo lanzar el área: que el cartel no se pierda)
      console.error('No se pudo lanzar el hechizo de área:', err);
      toast(err && err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore (areas)' : 'No se pudo lanzar el hechizo de área: ' + String((err && err.message) || err).slice(0, 120));
    }
  };
  // Cono al frente de quien la usa (Sonic Boom, 2026-10-02): el mismo cono de la detección (zonasSigilo), hacia donde mira su token.
  if(hab.objetivo === 'cono'){
    const mio = [...tokens.values()].find(propio);
    if(!mio){ toast('Tu token no está en el mapa: no se puede lanzar el cono'); cancelado(); return; }
    lanzar({col: mio.col, fila: mio.fila, cono: true, rot: Math.round(num(mio.rotacion || 0))});
    return;
  }
  // Línea recta desde quien la usa (Varita láser, 2026-10-05): se marca hacia dónde y sale del token, de `largo` casillas.
  if(hab.objetivo === 'linea'){
    const mio = [...tokens.values()].find(propio);
    if(!mio){ toast('Tu token no está en el mapa: no se puede lanzar la línea'); cancelado(); return; }
    const largo = Math.max(1, Math.round(num(hab.largo)) || 4);
    const propioId = ([...tokens.entries()].find(([, t]) => propio(t)) || [])[0] || '';
    lineaPreview = {desde: {col: mio.col, fila: mio.fila}, lineas: lineasPosibles(mio, largo), idx: -1, propioId};
    pedirDibujo();
    const fin = () => { lineaPreview = null; objetivosResaltados = null; pedirDibujo(); };
    elegirDestino(c => {
      const lp = lineaPreview;
      fin();
      if(!lp || (c.col === lp.desde.col && c.fila === lp.desde.fila)){ toast('Marcá hacia dónde, no tu propia casilla'); cancelado(); return; }
      const celdas = lp.lineas[lineaHacia(lp.desde, lp.lineas, hexCentro(c.col, c.fila))];
      lanzar({col: mio.col, fila: mio.fila, linea: celdas.map(x => nbPack(x.col, x.fila))});
    }, `<b>⚡ ${hab && hab.nombre ? esc(hab.nombre) + ': ' : ''}elegí la dirección</b> <span>mové el mouse: titilan los que alcanza (también aliados) · clic para tirar · Esc o clic derecho cancelan</span>`, true, () => { fin(); cancelado(); });
    return;
  }
  // Onda alrededor de quien la usa (Shockwave…): el centro es su propio token, no hay que marcar nada.
  if(hab.objetivo === 'onda'){
    const mio = [...tokens.values()].find(propio);
    if(!mio){ toast('Tu token no está en el mapa: no se puede lanzar la onda'); cancelado(); return; }
    if(hab.giro){ ondaConGiro(mio, hab, lanzar); return; }   // Remolino (js/43)
    lanzar({col: mio.col, fila: mio.fila});
    return;
  }
  // El centro ya marcado (2026-10-24, el Meteoro: cae donde se anunció la sombra, js/74).
  if(msg.centroFijo){ lanzar({col: msg.centroFijo.col, fila: msg.centroFijo.fila}); return; }
  // El centro, cerca (2026-10-13, Golpe al piso): a `centroAlcance` casillas o menos, y no en la propia casilla.
  const cAlc = Math.round(num(hab.centroAlcance)), mioC = cAlc > 0 ? [...tokens.values()].find(propio) : null;
  // El alcance del centro: el de la habilidad o, si no trae (un arma de área como la Varita de la bola de fuego), el Rango de quien la usa
  // (2026-11-29, P422: es lo que se marca; fuera de eso, se pregunta, como siempre).
  const areaAlcance = () => {
    const mio = [...tokens.values()].find(propio);
    let alc = Math.round(num(msg.ataque && msg.ataque.alcance));
    if(!(alc > 0) && mio && typeof rangoDeToken === 'function') alc = Math.round(num((rangoDeToken(mio) || {}).rng));
    return {alc, mioA: alc > 0 ? mio : null};
  };
  const pedirCentro0 = () => elegirDestino(async h => {
    if(!(await cegueraPermite([...tokens.values()].find(propio), h))){ pedirCentro(); return; }   // 🙈 ciego
    // El centro, dentro del alcance de quien la usa (2026-10-20, la Luz cegadora: «el rango del caster»): si queda más lejos, avisa (lo decide la mesa).
    const {alc, mioA} = areaAlcance();
    if(mioA && distanciaHex(mioA, h) > alc && !(await AvisoCombate.preguntar(`Ese centro queda a ${distanciaHex(mioA, h)} casillas: fuera de tu alcance (${alc}). ¿Lanzar igual? (lo decide la mesa)`, {icono: '🌀', titulo: 'Fuera de alcance', si: 'Lanzar igual', no: 'Elegir otro'}))){ pedirCentro(); return; }
    if(mioC){ const d = distanciaHex(h, mioC); if(d < 1 || d > cAlc){ toast(cAlc === 1 ? 'Tiene que caer en una casilla pegada a quien la usa' : `Tiene que caer a ${cAlc} casillas o menos (no en la propia)`); pedirCentro(); return; } }
    // 👁 El área de un creep, apuntada a una casilla que su bando no ve (2026-12-18, dueño: «hacelo con la casilla central»; js/03 creepsVen): avisa y deja seguir.
    if(yo && yo.tipo === 'creep' && soyGM && typeof creepsVen === 'function' && !creepsVen({col: h.col, fila: h.fila})
      && !(await AvisoCombate.preguntar('Ningún creep ve esa casilla: el centro del área queda fuera de la visión del bando (la luz del lugar, el cono de cada uno, lo que tapa la vista).\n\n¿Tirarlo igual? (lo decide la mesa)',
        {icono: '👁', titulo: 'No la ven', si: 'Tirarlo igual', no: 'Elegir otra casilla'}))){ pedirCentro(); return; }
    lanzar(h);
  }, `<b>🌀 ${hab && hab.nombre ? esc(hab.nombre) + ': marcá el centro del área' : 'Elegí el centro del área'}</b> <span>clic en el mapa (${Combatiente.areaTxt(radio)}${mioC ? cAlc === 1 ? ', en una casilla pegada' : `, a ${cAlc} o menos` : ''}) · Esc o clic derecho cancelan</span>`, true, cancelado, areaCentroMarca());
  // 🟦 Dónde puede ir el centro (js/144): a `centroAlcance` (no la propia) o dentro de su alcance; fuera del alcance se puede igual (lo decide la mesa).
  const areaCentroMarca = () => {
    if(mioC) return {desde: mioC, rango: cAlc, minimo: 1};
    const {alc, mioA} = areaAlcance();
    return mioA ? {desde: mioA, rango: alc, conDesde: true} : null;
  };
  const pedirCentro = () => { pedirCentro0(); if(typeof areaPrevia === 'function') areaPrevia(radio); };   // 👁 el área sigue al mouse (js/118)
  pedirCentro();
}

/* ---------- Muerte de un jugador en el mapa (2026-09-26, pedido del dueño) ----------
   Cuando el personaje de este jugador queda inconsciente (HP 0), el mapa se tiñe de rojo, PERO con poco color y sin bloquear los clics (para poder seguir mirando y usando el
   entorno), muestra los turnos que le quedan y un botón «Revivir» (abre el diálogo de revivir de la ficha). Lo publica la ficha en su resumen (`muerto`). */
let muerteIframe = null;   // estado de muerte avisado por la ficha del iframe (respaldo del resumen publicado)
function actualizarMuerteMapa(){
  let el = document.getElementById('muerte-mapa');
  const fid = (!soyGM && fbUsuario) ? fichaPrincipalId() : '';
  const f = fid ? fichasPub.get(fid) : null;
  const r = f && f.resumen;
  if(r && num(r.hp) > 0) muerteIframe = null;   // ya está de pie
  // `r.muerto` es true/false (el objeto viejo con `activo` quedaba pisado en el resumen: 2026-11-03, el filtro no salía); los turnos, `muertoTurnos`.
  const m = (r && r.muerto && num(r.hp) <= 0) ? (r.muerto.activo !== undefined ? r.muerto : {activo: true, turnos: num(r.muertoTurnos), definitivo: !!r.muertoDef}) : (!soyGM ? muerteIframe : null);
  const muerto = !!(m && m.activo);
  if(!muerto){ if(el) el.hidden = true; return; }
  const entra = !el || el.hidden;   // 💀 recién cae: la entrada con el fogonazo (js/148)
  if(!el){
    el = document.createElement('div');
    el.id = 'muerte-mapa';
    el.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none;background:radial-gradient(ellipse at center,rgba(150,0,0,.05) 35%,rgba(150,0,0,.22) 100%);box-shadow:inset 0 0 110px rgba(190,0,0,.25)';
    el.innerHTML = '<div id="muerte-mapa-txt" style="position:absolute;top:14px;left:50%;transform:translateX(-50%);text-align:center;color:#FFB4B4;font-family:\'Space Mono\',monospace;text-shadow:0 0 10px #000;background:rgba(40,0,0,.55);padding:8px 16px;border-radius:8px"></div>' +
      '<button type="button" id="muerte-mapa-revivir" class="btn" style="position:absolute;bottom:26px;left:50%;transform:translateX(-50%);pointer-events:auto;padding:10px 22px;font-size:15px;font-weight:700;background:#7A1E1E;border:1px solid #FF7E7E;color:#fff">✚ Revivir</button>' +
      // ☥ (2026-11-20) Con más de una forma de volver (Pacto, Ankh en el cinturón, Llama): el botón para elegir, mientras siga caído (js/98).
      '<button type="button" id="muerte-mapa-volver" class="btn" style="position:absolute;bottom:76px;left:50%;transform:translateX(-50%);pointer-events:auto;padding:10px 22px;font-size:15px;font-weight:700;background:#5A4A12;border:1px solid #FFD86B;color:#fff">☥ ¿Con qué volvés? Elegí</button>';
    document.body.appendChild(el);
    el.querySelector('#muerte-mapa-revivir').onclick = () => revivirPersonajePropio(fichaPrincipalId());   // el mismo ✚ del token (js/98, 2026-11-04)
    el.querySelector('#muerte-mapa-volver').onclick = () => { if(typeof volverPreguntar === 'function') volverPreguntar(fichaPrincipalId()); };
  }
  el.hidden = false;
  $('#muerte-mapa-txt').innerHTML = m.definitivo
    ? '<b>TE HAS MORIDO BIEN MUERTO Y YA NO HAY VUELTA ATRÁS</b>'
    : `<div style="font-size:11px;letter-spacing:.14em">INCONSCIENTE · turnos hasta morir</div><div style="font-size:34px;font-weight:700;line-height:1.1">${fmt(num(m.turnos))}</div>`;
  $('#muerte-mapa-revivir').style.display = m.definitivo ? 'none' : '';
  $('#muerte-mapa-volver').style.display = !m.definitivo && typeof volverFormas === 'function' && volverFormas(fid) ? '' : 'none';
  if(entra && typeof caidaEntrada === 'function') caidaEntrada(el);
}

// Aplica el daño de un duelo al HP del defensor (solo corre en el mapa del GM, ver comun/duelo.js). Reutiliza «Recibe daño»: Invulnerable y Escudo mágico valen.
// Crítico: todo el daño × el multiplicador, derecho a la vida. Sin crítico: daño − Defensa. «Pasa la mitad»: (daño − Defensa) ÷ 2, redondeado para arriba.
/* Espinas (2026-09-27, regla del dueño): si el defensor tiene el estado Espinas y lo golpean cuerpo a cuerpo, el atacante recibe 1/4 (para arriba) del daño INFLIGIDO
   (el daño del golpe con el multiplicador del crítico, ANTES de restar la Defensa: lo resista o no la armadura), directo a la vida. Solo si el golpe hizo daño (no si el defensor era
   Invulnerable). Lo aplica el mapa del GM, como el resto del daño del duelo. Desde el 2026-10-07 solo el daño físico: el especial lo devuelve el Espejo.
   Espejo (dueño, 2026-10-07): el mismo 1/4 del daño ESPECIAL que recibe (el de una habilidad o arma especial que ignora la Defensa, y el daño elemental
   de un arma), antes de la Defensa especial, a cualquier distancia. Desde el 2026-11-08 (dueño) ni las Espinas ni el Espejo devuelven un área, un
   golpe que siguió de largo ni nada indirecto (veneno, sangrado, trampas, zonas, el salto del rayo): Combatiente.devuelveElGolpe. */
async function dueloTieneEstado(d, flag, nombre){
  const td = tokens.get(d.defensor.tokenId);
  if(!td) return false;
  // 🌵 Una sola vez aunque haya varias fuentes (dueño, 2026-11-08: «las espinas no se suman»): Combatiente.devuelveDano solo dice sí o no.
  // → 0 si no lo tiene; si lo tiene, la fracción que devuelve (4 = un cuarto; 2 = la mitad, el Aura de espinas de nivel 2, P467).
  const con = (l, eq) => Combatiente.devuelveDano(l, eq, flag, nombre) ? Combatiente.fraccionDevuelta(l, flag, nombre) : 0;
  if(td.tipo === 'creep'){ const sc = creepPrivadoDe(td.fichaId); return sc ? con(sc.estados, sc.equipo) : 0; }   // el creep: también la pieza puesta (Escudo de pinchos…)
  // Una invocación (2026-10-02, paso 4 etapa 4e): sus estados, de la parte `invocaciones` de su dueño.
  if(String(td.fichaId).includes(SEP_INVOCACION)){ const inv = await invDeToken(td); return inv ? con(inv.estados, inv.equipo) : 0; }
  const f = fichasPub.get(td.fichaId);
  return f && f.resumen ? con(f.resumen.estados) : 0;   // la ficha ya trae el estado de la pieza en sus estados
}
async function dueloDevolverDano(d, base, flag, nombre){
  let monto = Combatiente.montoDevuelto(base);   // 1/4, una vez
  try{
    const frac = await dueloTieneEstado(d, flag, nombre);
    if(!frac) return null;
    monto = Combatiente.montoDevuelto(base, frac);   // (la mitad con el Aura de espinas de nivel 2)
    const ta = tokens.get(d.atacante.tokenId);
    const quien = d.atacante.nombre;
    if(!ta) return {quien, monto, manual: true, motivo: 'el token del atacante ya no está en el mapa'};
    // Directo a la vida (no se resta la Defensa); a una invocación, en la parte `invocaciones` de su dueño (danioInv, 2026-10-02).
    const res = ta.tipo === 'pj' && String(ta.fichaId).includes(SEP_INVOCACION) ? await danioInv(ta, String(monto), true)
      : ta.tipo === 'creep' ? await danioCreep(ta, String(monto), true) : await danioPj(ta, String(monto), true);
    return {quien, monto, recibido: num(res.r.recibido), hpAntes: num(res.previo), hpDespues: num(res.nuevo), ...(frac === 2 ? {frac} : {})};
  }catch(err){
    console.error(`No se pudo aplicar ${nombre === 'Espejo' ? 'el Espejo' : 'las Espinas'}:`, err);
    return {quien: d.atacante.nombre, monto, manual: true, motivo: 'falló la escritura'};
  }
}
async function dueloEspinas(d, golpe, especial){
  // 🌀 el Barrido (un giro con el arma) va al duelo como una habilidad (`rango`), pero es cuerpo a cuerpo: sí devuelve (dueño, 2026-11-08)
  if(especial || (d.ataque && d.ataque.rango && !Combatiente.esGiro(d.hab))) return null;
  if(!Combatiente.devuelveElGolpe(d, 'espinas')) return null;   // 🌵 un área o un golpe que siguió de largo: no (dueño, 2026-11-08)
  if(!(d.resultado === 'pego' || d.resultado === 'mitad') || !(num(golpe) > 0)) return null;
  return dueloDevolverDano(d, golpe, 'espinas', 'Espinas');
}
async function dueloEspejo(d, especial){
  if(!(num(especial) > 0)) return null;
  if(!Combatiente.devuelveElGolpe(d, 'espejo')) return null;   // 🪞 un área (una Bola de fuego, un cono, la Tormenta…): no (dueño, 2026-11-08)
  return dueloDevolverDano(d, especial, 'espejo', 'Espejo');
}

/* Drena (2026-10-02, Drenar Vida): quien usó la habilidad se cura lo que el objetivo perdió de verdad (`monto`); lo que pasa de su vida
   máxima queda como Vida extra (si la habilidad lo dice: `drenaTope` > 0), hasta el tope común del 50 % del máximo (sumado al que ya tenía, P354). A un personaje, la vida en su parte
   `general` (como dueloCurar) y el Excedente por su cola de estados (comun/recibidos.js); a un creep, todo en sus datos; a una invocación,
   la vida (el excedente, a mano). */
// 🩸 Toda transferencia de vida se ve con la animación de la Transfusión (dueño, 2026-11-14): lo que drena una habilidad, un arma o la Varita
// chupasangre viaja del golpeado a quien pegó (js/92; espera a que se cierren los cuadros). La Luz sanadora (`sinExtra`) no: es una cura de luz.
async function dueloDrenar(d, monto, opts){
  const r = await dueloDrenarBase(d, monto, opts);
  try{
    if(r && !r.manual && num(r.monto) > 0 && !(opts && opts.sinExtra) && !String(r.nota || '').startsWith('🪱')
      && d.defensor && d.atacante && d.defensor.tokenId !== d.atacante.tokenId && typeof transfusionFxPublicar === 'function')
      transfusionFxPublicar(d.defensor.tokenId, d.atacante.tokenId, `${d.atacante.nombre} le saca vida a ${d.defensor.nombre}`, `${d.hab ? d.hab.nombre : (d.ataque && d.ataque.armaNombre) || 'Drenaje'}: +${fmt(num(r.monto))} de vida`);
  }catch(e){}
  return r;
}
async function dueloDrenarBase(d, monto, opts){
  const quien = d.atacante.nombre;
  monto = Math.max(0, Math.round(num(monto)));
  if(!monto) return {quien, monto: 0, nota: 'no hizo daño: no drena nada'};
  const ta = tokens.get(d.atacante.tokenId);
  if(!ta) return {quien, monto, manual: true, motivo: 'el token de quien la usó ya no está en el mapa'};
  const pct = opts && opts.sinExtra ? 0 : Math.max(0, num(d.hab && d.hab.dano ? d.hab.dano.drenaTope : 0));   // (☀ la Luz sanadora: nunca pasa el máximo) la Vida extra: solo las habilidades que lo dicen (un arma, no)
  // ❤ El tope es el común (P354, 2026-11-26: el 50 % del máximo, `Combatiente.vidaExtraEntra`); `drenaTope` > 0 solo dice que la habilidad da Vida extra.
  const drenaFuente = d.hab ? d.hab.nombre : ((d.ataque && d.ataque.armaNombre) || '');   // ❤ de dónde viene la Vida extra (2026-11-26)
  try{
    if(ta.tipo === 'creep'){
      const r = await modificarCreep(ta.fichaId, sc => {
        const robo = Combatiente.curaRobada(num(sc.hp), monto, sc.estados);   // 🪱 con una Sanguijuela, lo drenado se lo lleva quien la lanzó (2026-11-03)
        if(robo) return {previo: num(sc.hp), nuevo: num(sc.hp), robo};
        const previo = num(sc.hp), max = num(sc.hpMax) > 0 ? num(sc.hpMax) : previo + monto;
        sc.hp = Math.max(0, Math.min(max, previo + Combatiente.curaQueEntra(previo, monto, sc.estados)));   // 🌑 con una herida que no deja curarse, no se cura (2026-10-26) · 🏜 con Sequía, le saca (2026-12-09)
        const sobra = sc.hp < previo ? 0 : monto - (sc.hp - previo);
        const veR = sobra > 0 && pct > 0 ? Combatiente.vidaExtraEntra(sc.estados, sobra, max) : null;   // ❤ el tope común del 50 % (P354)
        const exc = veR ? veR.suma : 0;
        if(exc) EstadosAplicar.aplicarACreep(sc, {nombre: 'Vida extra', escudoMagico: exc, fuente: drenaFuente});   // ❤ con su origen (2026-11-26)
        return {previo, nuevo: sc.hp, exc, veTope: Combatiente.vidaExtraTopeTxt(veR, {su: true})};
      });
      if(r.robo){ const c = curaRobadaMapa(r, quien); return {quien, monto, hpAntes: r.previo, hpDespues: r.previo, nota: c.robada}; }
      return {quien, monto, hpAntes: r.previo, hpDespues: r.nuevo, ...(r.exc ? {excedente: r.exc} : {}), ...(r.veTope ? {nota: 'Vida extra ' + r.veTope} : {})};
    }
    if(String(ta.fichaId).includes(SEP_INVOCACION)){
      const r = await dueloCurarInv(ta, monto);
      if(r.robada) return {quien, monto, hpAntes: num(r.previo), hpDespues: num(r.previo), nota: r.robada};
      if(r.seca) return {quien, monto, hpAntes: num(r.previo), hpDespues: num(r.nuevo), nota: Combatiente.sequiaTxt(num(r.nuevo) - num(r.previo))};   // 🏜 (2026-12-09)
      const sobra = monto - (num(r.nuevo) - num(r.previo));
      return {quien, monto, hpAntes: num(r.previo), hpDespues: num(r.nuevo), ...(sobra > 0 && pct ? {nota: `lo que pasa del máximo (${sobra}), a mano`} : {})};
    }
    const r = await dueloCurar(ta, monto);
    if(r.robada) return {quien, monto, hpAntes: num(r.previo), hpDespues: num(r.previo), nota: r.robada};
    if(r.seca) return {quien, monto, hpAntes: num(r.previo), hpDespues: num(r.nuevo), nota: Combatiente.sequiaTxt(num(r.nuevo) - num(r.previo))};   // 🏜 (2026-12-09)
    const sobra = monto - (num(r.nuevo) - num(r.previo));
    const f = fichasPub.get(ta.fichaId), rs = (f && f.resumen) || {};
    const max = num(rs.hpMax) > 0 ? num(rs.hpMax) : num(r.nuevo);
    const veR = sobra > 0 && pct > 0 ? Combatiente.vidaExtraEntra(rs.estados, sobra, max) : null;   // ❤ el tope común del 50 % (P354)
    const exc = veR ? veR.suma : 0, veTope = Combatiente.vidaExtraTopeTxt(veR, {su: true});
    if(exc) await EstadosAplicar.encolarPj({fichaId: ta.fichaId, duenoUid: ta.duenoUid, spec: {nombre: 'Vida extra', escudoMagico: exc, fuente: drenaFuente}, origen: `${quien} · ${d.hab ? d.hab.nombre : (d.ataque.armaNombre || 'su arma')}`});
    return {quien, monto, hpAntes: num(r.previo), hpDespues: num(r.nuevo), ...(exc ? {excedente: exc} : {}), ...(veTope ? {nota: 'Vida extra ' + veTope} : {})};
  }catch(err){
    console.error('No se pudo aplicar el drenaje:', err);
    return {quien, monto, manual: true, motivo: 'falló la escritura'};
  }
}

// 🧮 Lo que frenó el elemental del arma (escudos, Vida extra, Armadura arcana, Miti-Miti) en una línea, para la cuenta (2026-11-04).
function magFrenos(r){
  if(!r) return {};
  const L = [...(num(r.arcano) ? [`Armadura arcana ${fmt(num(r.arcano))}`] : []), ...(r.capas || []).map(c => `${c.nombre} ${fmt(num(c.v))}`),
    ...(num(r.mitiMiti) ? [`${r.mitiMitiNombre || 'su protector'} se lleva ${fmt(num(r.mitiMiti))}`] : [])];
  return L.length ? {frenos: L.join(' · ').slice(0, 140)} : {};
}
/* 🧮 `o.simular` (2026-11-04, dueño: «el cuadro de la cuenta del daño debe aparecer antes del botón "aplicar el daño". Al aplicar uno ya debe saber cuánto
   va a ser»): la misma cuenta, sin escribir nada ni disparar efectos (Espinas, drenar, el rayo que salta…): la vista previa del duelo (cfgEscuchar.previa). Lo
   que todavía no se sabe (el 1d6 del Orbe salvaje) no entra; el elemental del arma se cuenta como si los escudos no lo frenaran después del golpe. */
/* 📦 Un token suelto con vida (2026-11-23, dueño: «que se lo pueda elegir como objetivo de ataques… y hasta ahí nomás»): un objeto. Se defiende solo con
   «Evasión 1» (no se mueve: `sueltoHooksDuelo`, lo contesta la pantalla de quien lo puso), no tiene Defensa, ni escudos, ni resistencias, ni estados:
   el golpe (con el crítico, si salió) entra entero a su vida, que vive en el token (`hp`, de 0 a `hpMax`) y no baja de 0. Lo escribe la pantalla del
   GM (como todo daño del duelo). El «✍ Otro valor» se aplica tal cual. P305–P307. */
async function dueloDanoSuelto(d, t, base, simular){
  const dn = d.dano || {};
  const aMano = dn.aMano && !simular ? {valor: Math.max(0, Math.round(num(dn.aMano.valor))), sugerido: Math.max(0, Math.round(num(dn.aMano.sugerido)))} : null;
  const g = TokensAuto.sueltoGolpe(t, aMano ? aMano.valor : base.golpe);
  if(!g) return {...base, manual: true, motivoManual: 'el token ya no tiene vida'};
  if(!simular && g.entro > 0){
    try{ await coleccionTokens().doc(d.defensor.tokenId).update({hp: g.despues}); }
    catch(err){
      console.error('No se pudo bajar la vida del token suelto:', err);
      return {...base, manual: true, motivoManual: err && err.code === 'permission-denied' ? 'faltan pegar las reglas nuevas de Firestore (la vida de los tokens sueltos)' : 'no se pudo bajar su vida'};
    }
  }
  const cuenta = aMano ? [{s: '', txt: 'El duelo sugería', v: aMano.sugerido}, {s: '=', txt: '✍ se aplicó a mano: entra a la vida', v: g.entro, f: 1}]
    : [{s: '', txt: 'Golpe', v: base.golpe}, {s: '=', txt: 'es un objeto, sin Defensa: entra entero', v: g.entro, f: 1}];
  return {...base, ignoraDef: true, cuenta, ...(aMano ? {aMano} : {}), defensa: 0, recibido: g.entro, absorbido: 0, invulnerable: false,
    hpAntes: g.antes, hpDespues: g.despues, hpMax: g.max, ...(g.despues <= 0 && g.antes > 0 ? {roto: true} : {})};
}
// Lo que el duelo le pide a un token suelto con vida cuando lo atacan (2026-11-23): defenderse con «Evasión 1» (no se mueve), sin resistencia a crítico.
// Contesta la pantalla de quien lo puso (el GM, uno suyo); si no está, el GM lo escribe a mano en el cuadro («✍ Elegir manualmente»). Va en `hooksLocal`
// del mapa (js/14), antes que las zonas del GM.
function sueltoHooksDuelo(lado){
  const t = lado && lado.tokenId ? tokens.get(lado.tokenId) : null;
  if(!t || !TokensAuto.sueltoVida(t) || !fbUsuario || t.duenoUid !== fbUsuario.uid) return null;
  const mio = l => !!(l && l.tokenId === lado.tokenId);
  const r1 = (modo) => ({formula: modo === 'eva' ? '1 (es un objeto: no se mueve)' : '0 (es un objeto)', rolls: [], mod: modo === 'eva' ? 1 : 0, total: modo === 'eva' ? 1 : 0, estados: []});
  const publicar = (origen, r) => { mesaPublicar(origen, t.tipo === 'creep' ? {...r, quien: 'GM', desde: 'gm'} : r); window.dispatchEvent(new CustomEvent('tirada-registrada', {detail: {origen, r}})); };
  return {
    soy: mio,
    registrarTirada: publicar,
    opcionesDefensa: () => [{modo: 'evasion', etiqueta: '🪨 Evasión 1 (es un objeto)', info: ['No se mueve: su Evasión es 1, sin tirar', 'No tiene Defensa: el golpe entra entero a su vida']}],
    defender: () => publicar(`${nombreDe(t)} · Evasión`, r1('eva')),
    resistenciaCritico: () => 0,
    puedeParry: () => false,
    habValor: (d, quien) => quien === 'atacante' ? '' : '1',
    habTirar: (d, quien, modo) => {
      if(quien === 'atacante') return;
      const c = d.hab && (d.hab.contra || []).find(x => x.modo === modo);
      publicar(`${nombreDe(t)} · ${c ? c.etq : 'Evasión'}`, r1(modo === 'eva' || /evasi/i.test(c ? c.etq : '') ? 'eva' : 'otro'));
    },
  };
}
/* 📦 Un token suelto SIN vida no se puede atacar (2026-11-25, dueño: «no se debería poder atacar un token suelto»): ni brilla ni se lo puede elegir
   como objetivo de un ataque o de una habilidad dirigida, no entra en un área y no da ataque de oportunidad. Excepción: el token viejo de un creep sin
   vincular, que el GM vincula al atacarlo (dueloVincularSiFalta) si hay un creep con ese nombre. La última puerta es `Duelo.crear` (comun/duelo.js),
   que lee el token completo con `window.dueloTokenDe`. */
function sueltoNoAtacable(t){
  if(!t || !TokensAuto.sueltoSinVida(t)) return false;
  if(t.tipo === 'creep' && soyGM){
    const nom = String(t.nombre || '').trim().toLowerCase();
    if(nom && [...creepsPub.values()].some(c => String(c.nombre || '').trim().toLowerCase() === nom)) return false;
  }
  return true;
}
// 🐝 El nombre del dueño de una invocación (`fichaId~invId`) para «invocación de …» en el cuadro del duelo (comun/duelo.js tipoTxt, 2026-11-30).
window.dueloDuenoInv = ref => {
  const base = String(ref || '').split(SEP_INVOCACION)[0];
  for(const [, x] of tokens) if(x && x.tipo !== 'creep' && String(x.fichaId || '') === base) return nombreDe(x);
  return '';
};
window.dueloTokenDe = tokDef => {
  const t = tokDef && tokDef.id ? tokens.get(tokDef.id) : null;
  return t ? {...t, id: tokDef.id, ...(tokDef.fichaId ? {fichaId: tokDef.fichaId} : {})} : tokDef;
};
/* 💥 Un objeto que llega a 0 de vida (P307 d, dueño 2026-11-23): a quien lo puso le aparece un aviso para que lo saque. No se borra solo. Lo dispara
   `escucharTokens` (js/09) en la pantalla de quien lo puso, venga de donde venga el golpe (un duelo, la vida a mano, Ctrl+Z). */
const sueltoRotoAvisados = new Set();
async function sueltoRotoAviso(id){
  const t = tokens.get(id);
  if(!t || !fbUsuario || t.duenoUid !== fbUsuario.uid || sueltoRotoAvisados.has(id)) return;
  sueltoRotoAvisados.add(id);
  try{
    const si = await AvisoCombate.preguntar(TokensAuto.SE_ROMPIO_TXT(nombreDe(t)), {icono: '💥', titulo: 'Se rompió', si: 'Sacarlo del mapa', no: 'Dejarlo'});
    const t2 = tokens.get(id);
    if(!si || !t2 || !puedoBorrar(t2)) return;
    const v = TokensAuto.sueltoVida(t2);
    if(v && v.hp > 0){ toast(`${nombreDe(t2)} ya no está en 0 de vida: no lo saco`); return; }
    await coleccionTokens().doc(id).delete();
    toast(`🗑 ${nombreDe(t2)} salió del mapa`);
  }catch(err){ console.error('No se pudo sacar el objeto roto:', err); toast('No se pudo sacar el token'); }
  finally{ sueltoRotoAvisados.delete(id); }
}
// 🙈 (P320, 2026-11-24) el daño de un duelo oculto se aplica con el contexto de js/130: lo que salta con el golpe (talismanes, anillos, drenaje…) no lo
// delata. La vista previa no escribe nada: va directo.
async function dueloAplicarDano(d, o){
  if(!(o && o.simular) && typeof deshacerFoto === 'function') await deshacerFoto(d).catch(err => console.error('Deshacer: la foto de antes', err));   // ↩ cómo estaba, por si se deshace con Enyetar (js/138)
  if((o && o.simular) || typeof areaOcultaCon !== 'function') return dueloAplicarDanoBase(d, o);
  // 🕶 Si el golpe lo delató, el duelo lo anota (`dano.delatado`): lo que sigue de ese duelo (la cuenta del daño, el resumen) va a la vista de todos,
  // también en la ficha suelta y GM Tools, que no tienen mapa para mirar si se lo ve (cola, 2026-11-24).
  let delatado = false;
  const info = await areaOcultaCon(d, async () => { const r = await dueloAplicarDanoBase(d, o); delatado = !!(areaOcultaCtx && areaOcultaCtx.delatado); return r; });
  return delatado && info && typeof info === 'object' ? {...info, delatado: true} : info;
}
async function dueloAplicarDanoBase(d, o){
  const simular = !!(o && o.simular);
  const dn = d.dano, t = tokens.get(d.defensor.tokenId);
  const critReal = d.resultado === 'pego' && d.crit && d.crit.critico;   // un crítico siempre ignora la Defensa, aunque el d20 no multiplique (×1)
  const magico = !!(d.hab && d.hab.dano && d.hab.dano.ignoraDef && d.resultado === 'pego');   // el daño mágico de una habilidad ignora la Defensa y no critica
  // Daño directo (proyectiles chicos): ignora también la Defensa especial. True Damage: ignora toda defensa y la Res. elemental (dueño, 2026-10-07).
  const trueDmg = !!(magico && d.hab.dano.trueDamage), directo = !!(magico && d.hab.dano.directo);
  const crit = critReal || magico;
  const habMagica = magico;   // (adentro del try, «magico» es otra cosa: el daño mágico del arma)
  const suelto = !!(d.ataque && d.ataque.danoSuelto);   // 🎲 un daño suelto (danoDuelo, js/78): sin la Botella, los anillos, el Orbe salvaje ni Sed de sangre de quien lo causa
  // La pelea cercana (2026-10-05): pierde 1 por cada casillero de distancia después del primero (al lado, entero).
  const ta0 = d.atacante && tokens.get(d.atacante.tokenId);
  const menosDist = (d.hab && d.hab.menosDistancia && ta0 && t ? Math.max(0, distanciaHex(ta0, t) - 1) : 0)
    + (d.hab && d.hab.menosPorOrden && d.grupo ? Math.max(0, Math.round(num(d.grupo.indice)) - 1) : 0);   // el láser largo: −1 a cada uno de los siguientes en la línea
  // 🔥 Carga Elemental de fuego (2026-10-13): +50 % del daño tirado, para arriba (`hab.dano.mult`).
  const multCarga = d.hab && d.hab.dano && num(d.hab.dano.mult) > 1 ? num(d.hab.dano.mult) : 1;
  let multHab = multCarga;
  // 🔮 El Orbe salvaje (js/53): con daño especial, una tirada de 1d6 (6: ×2 o ×3; 1: el mismo daño a quien atacó, después).
  const salvaje = dn.salvaje ? (dn.salvaje.pend ? null : {...dn.salvaje}) : !simular && !suelto && (magico || (dn.magico && num(dn.magico.total) > 0)) && typeof talSalvajeTirar === 'function' ? await talSalvajeTirar(d).catch(err => { console.error('El Orbe salvaje:', err); return null; }) : null;
  if(salvaje && salvaje.mult > 1 && magico) multHab *= salvaje.mult;
  // 🔮 La Botella con un diablito (js/53): +N a todo tu daño especial (si hay el de la habilidad, ahí; si no, al del arma).
  const botella = !suelto && typeof talismanDe === 'function' && (magico || (dn.magico && num(dn.magico.total) > 0)) ? talismanDe(d.atacante && tokens.get(d.atacante.tokenId), 'botella') : 0;
  // 💍 Los anillos elementales (js/53): +N al daño de su elemento (el de la habilidad acá; el elemental del arma, más abajo).
  const elHab = d.hab && d.hab.dano && num(dn.crudo) > 0 ? Combatiente.elementoDe(d.hab.dano.tipo) : '';
  const anilloDe = elHab && !suelto && typeof talMasDanoDe === 'function' ? talMasDanoDe(d, elHab, simular) : {n: 0, de: ''}, anilloHab = anilloDe.n;
  // ☀🌑 La identidad de la luz y de lo siniestro (2026-10-26): ×1,5 la luz a no-muertos y demonios; lo siniestro, nada (Combatiente.identidadElemento).
  const idHab00 = elHab && t ? Combatiente.identidadElemento(elHab, ((vinculo(t) || {}).tipoCriatura), (((vinculo(t) || {}).resumen || {}).estados)) : null;
  // 🪱 `sinIdentidad` (la Sanguijuela, dueño 2026-11-03): el daño sigue siendo siniestro (×0 a no-muertos y demonios) pero no deja Herida sombría.
  const idHab0 = idHab00 && d.hab.dano.sinIdentidad ? {...idHab00, estado: null} : idHab00;
  // 🌑 La Carga siniestra (2026-10-31): su Herida sombría dura 2 turnos (`identidadTurnos`), no 1.
  const idHab1 = idHab0 && idHab0.estado && num(d.hab.dano.identidadTurnos) > 0 ? {...idHab0, estado: {...idHab0.estado, turnos: num(d.hab.dano.identidadTurnos)}} : idHab0;
  // 🪨 Débil a un Tipo de arma (la Roca viva a las contundentes, Tipo 10: ×1,5; dueño, 2026-12-15): el golpe del arma, no el daño especial de una habilidad.
  const debT = !magico && !suelto && t ? Combatiente.debilTipoArma(num(d.ataque && d.ataque.tipoDado), (((vinculo(t) || {}).resumen || {}).estados)) : null;
  const idHab = debT ? {mult: (idHab1 ? idHab1.mult : 1) * debT.mult, txt: idHab1 && idHab1.txt ? `${idHab1.txt} · ${debT.txt}` : debT.txt, estado: idHab1 ? idHab1.estado : null} : idHab1, multId = idHab ? idHab.mult : 1;
  // 🦡 Ensañamiento (2026-12-15, js/65): +2 al daño si el golpeado tiene algún debuff. Se suma a lo tirado, como los anillos.
  const ensana = !suelto && num(dn.crudo) > 0 && ta0 && t && typeof ensanaBono === 'function' ? ensanaBono(ta0, t) : 0;
  const mult = critReal ? d.crit.mult : 1, crudo = Math.ceil(Math.max(0, num(dn.crudo) - menosDist + (magico ? botella : 0) + anilloHab + ensana) * multHab * multId), golpe = crudo * mult;
  // (☀🌑 el ×1,5 de la luz o el ×0 de lo siniestro van con lo que multiplica, no con lo que frena — 2026-10-26: decía «9 − la luz le pega ×1,5 = 9»)
  const sinId = Math.ceil(Math.max(0, num(dn.crudo) - menosDist + (magico ? botella : 0) + anilloHab + ensana) * multHab);
  const multEtq = [multCarga > 1 ? `${d.hab.dano.carga || 'Carga'} +${Math.round((multCarga - 1) * 100)} %` : '', salvaje && salvaje.mult > 1 && magico ? `🔮 ${salvaje.nombre} ×${salvaje.mult}` : ''].filter(Boolean).join(' · ');   // (el Orbe ya no se lee como «Carga», 2026-11-04)
  const multTxt = [multHab > 1 ? `${multEtq}: ${fmt(Math.max(0, num(dn.crudo) - menosDist))} → ${fmt(sinId)}` : '', idHab && idHab.txt && multId !== 1 ? `${idHab.txt}: ${fmt(sinId)} → ${fmt(crudo)}` : ''].filter(Boolean).join(' · ');
  const base = {crudo, mult, golpe, ignoraDef: crit, mitad: d.resultado === 'mitad', ...(multTxt ? {cargaMult: multTxt} : {}), ...(ensana ? {ensana} : {})};
  if(!t) return {...base, manual: true, motivoManual: 'el token ya no está en el mapa'};
  if(TokensAuto.sueltoVida(t)) return dueloDanoSuelto(d, t, base, simular);   // 📦 un token suelto con vida: un objeto, sin Defensa (2026-11-23)
  const esInv = t.tipo === 'pj' && String(t.fichaId).includes(SEP_INVOCACION);
  // ✍ «Otro valor» (2026-11-06, dueño): quien recibe (o el GM por él) escribió lo que ENTRA A LA VIDA. Se aplica tal cual (sin Defensa, escudos ni
  // resistencias; Invulnerable sigue mandando) y lo que depende del daño (Espinas, Espejo, Drena, Luz sanadora, el estado por daño, el salto del
  // rayo, la identidad del elemento, Sed de sangre) se calcula con ese número. El daño elemental del arma ya va adentro: no se suma aparte.
  if(dn.aMano && !simular){
    const N = Math.max(0, Math.round(num(dn.aMano.valor))), sug = Math.max(0, Math.round(num(dn.aMano.sugerido)));
    try{
      if(esInv && typeof bnCargarPiezas === 'function') await bnCargarPiezas();
      const oM = {directoVida: true, magico: habMagica || !!(dn.magico && num(dn.magico.total) > 0)};
      const res = esInv ? await danioInv(t, String(N), true, 0, 0, oM) : t.tipo === 'creep' ? await danioCreep(t, String(N), true, 0, 0, oM) : await danioPj(t, String(N), true, 0, 0, oM);
      const inv = !!res.r.invulnerable, entro = inv ? 0 : num(res.r.recibido), perdio = Math.max(0, num(res.previo) - num(res.nuevo));
      if(!inv && (t.tipo === 'creep' || (t.tipo === 'pj' && !esInv)) && typeof aguanteSumar === 'function') aguanteSumar(t);
      const espinas = inv ? null : await dueloEspinas(d, N, habMagica);
      const espejo = inv ? null : await dueloEspejo(d, habMagica || (dn.magico && num(dn.magico.total) > 0) ? N : 0);
      const drena = d.hab && d.hab.dano && d.hab.dano.drena ? await dueloDrenar(d, num(d.hab.dano.drenaPct) > 0 ? Math.ceil(perdio * num(d.hab.dano.drenaPct) / 100) : perdio)
        : !d.hab && num(dn.drenaPct) > 0 ? await dueloDrenar(d, Math.ceil(perdio * num(dn.drenaPct) / 100)) : null;
      const pMag = !d.hab ? Duelo.partesMag(dn.magico) : [], pLuz = pMag.find(p => num(p.luzSanadora) > 0), pDano = pMag.find(p => p.porDano);   // (con dos elementos, lo de cada uno)
      const lsPct = d.hab ? num(d.hab.dano && d.hab.dano.luzSanadora) : num(pLuz && pLuz.luzSanadora);
      const lsMonto = lsPct > 0 && perdio > 0 && !inv ? Math.max(1, Math.floor(perdio * Math.min(100, lsPct) / 100)) : 0;
      const luzSanadora = lsMonto > 0 ? {...(await dueloDrenar(d, lsMonto, {sinExtra: true})), pct: Math.min(100, lsPct)} : null;
      const porDano = inv || !entro ? null : d.hab && d.hab.dano && d.hab.dano.porDano ? await dueloPorDano(d, entro).catch(() => null)
        : pDano ? await dueloPorDano(d, entro, pDano.porDano).catch(() => null) : null;
      if(idHab && idHab.estado && entro > 0 && !(d.contacto && d.contacto.resistioEstado)) await dueloIdentidadEstado(d, elHab, idHab).catch(err => console.error('La identidad del elemento:', err));
      if(N > 1 && ((d.hab && d.hab.cadena) || pMag.some(p => p.cadena))) await dueloCadena(d, N, {golpe: {id: d.defensor.tokenId, entro: entro, antes: num(res.previo), despues: num(res.nuevo)}}).catch(err => console.error('No se pudo hacer saltar el rayo:', err));
      if(!suelto && num(res.previo) > 0 && num(res.nuevo) <= 0 && typeof ordenSedDeSangre === 'function') ordenSedDeSangre(d).catch(err => console.error('Sed de sangre:', err));
      if(!suelto && !inv && d.crit && d.crit.critico && typeof drenarEsencia === 'function') drenarEsencia(d).catch(err => console.error('Drenar esencia:', err));   // 🩸 (P465)
      const cuenta = [{s: '', txt: 'El duelo sugería', v: sug}, inv ? {s: '', txt: 'Invulnerable: el golpe no hace nada'} : {s: '=', txt: '✍ se aplicó a mano: entra a la vida', v: entro, f: 1}];
      return {...base, cuenta, aMano: {valor: N, sugerido: sug}, defensa: 0, recibido: entro, absorbido: 0, invulnerable: inv, hpAntes: num(res.previo), hpDespues: num(res.nuevo),
        ...(espinas ? {espinas} : {}), ...(espejo ? {espejo} : {}), ...(drena ? {drena} : {}), ...(luzSanadora ? {luzSanadora} : {}), ...(porDano ? {porDano} : {})};
    }catch(err){
      console.error('No se pudo aplicar el daño a mano:', err);
      return {...base, manual: true, golpe: N, motivoManual: 'no se pudo aplicar el valor escrito'};
    }
  }
  let def = 0, armadmg = 0, invLeida = null;
  if(esInv){   // 4e: su Defensa y su Defensa especial, de sus datos (comun/inv-calculo.js, que se carga si hace falta)
    try{
      await bnCargarPiezas();
      const inv = await invDeToken(t);
      if(!inv) return {...base, manual: true, motivoManual: 'la invocación ya no está'};
      invLeida = inv;
      ({def, armadmg} = defensasDeInv(inv));
    }catch(err){ console.error('No se pudieron leer los datos de la invocación:', err); return {...base, manual: true, motivoManual: 'es una invocación (no se pudieron leer sus datos)'}; }
  }
  else if(t.tipo === 'creep'){ const sc = creepPrivadoDe(t.fichaId); def = sc ? creepDefensaMapa(sc) : 0; armadmg = sc ? creepArmadmgMapa(sc) : 0; }
  else{ const f = fichasPub.get(t.fichaId); def = f && f.resumen && f.resumen.def !== undefined ? num(f.resumen.def) : 0; armadmg = f && f.resumen ? Combatiente.pisoDefensa(num(f.resumen.armadmg || 0), f.resumen.estados) : 0; }   // 🛡 piso 0 también para un resumen viejo (2026-11-03)
  // 🛡 Aguante de trinchera (js/65, 2026-11-20): para las cuentas de acá (la Perfora, el Bloqueo perdido), la Defensa con lo de los enemigos pegados. La
  // suma de verdad la hace el daño (js/10), a la Defensa o a la Defensa especial (`frenaEsp`).
  const trinD = typeof trincheraAhora === 'function' ? trincheraAhora(t, invLeida) : null;
  if(trinD) def += trinD.def;
  // Un crítico real ignora la Defensa entera (0); el daño de casteo que la ignora (Paso 1) resta la Defensa especial (Paso 3) en vez de nada.
  // El elemento del daño de la habilidad (2026-10-04): se resta además la resistencia de quien lo recibe a ese elemento (Res. fuego…).
  const elDano = d.hab && d.hab.dano ? Combatiente.elementoDe(d.hab.dano.tipo) : '';
  const frenaAm = magico && !directo && !trueDmg && Combatiente.frenaArmaduraMagica(elDano);   // la Defensa especial frena todo el daño especial (también el tóxico, 2026-10-07)
  let restaIgnorando = frenaAm ? armadmg : 0;
  // 👢 Suela gruesa (2026-11-19, el daño de una zona del piso tirado en el cuadro del duelo, #9 de docs/auditoria-tiradas.md): lo que pisás hace
  // menos, como en el cartel de la zona (js/08). `hab.dano.suela` = cuánto; se resta junto con la resistencia elemental.
  const suelaD = d.hab && d.hab.dano ? Math.max(0, Math.round(num(d.hab.dano.suela))) : 0;
  const resElem = elDano && !trueDmg ? (await resistenciasDe(t, elDano, invLeida)).res : 0, resEl = resElem + suelaD;
  let freno = [...(menosDist ? [d.hab && d.hab.menosPorOrden ? `${menosDist} por los que tocó antes en la línea` : `la distancia ${menosDist}`] : []), ...(frenaAm && armadmg ? [`Defensa especial ${armadmg}`] : []), ...(resElem ? [Combatiente.resElementalTxt(elDano, resElem)] : []), ...(suelaD ? [`Suela gruesa ${suelaD}`] : [])].join(' − ');
  if(idHab && idHab.txt && multId === 1) freno = [freno, idHab.txt].filter(Boolean).join(' · ');   // ☀🌑 (lo que multiplica va en cargaMult)
  if(!simular && elDano && !trueDmg && num(dn.crudo) > 0 && typeof inmuneCartelElemento === 'function') inmuneCartelElemento(t, elDano, resElem, idHab);   // 🛡 «INMUNE AL FUEGO…» flotando sobre el token (js/121, 2026-11-20)
  if(!simular && !(d.grupo && d.grupo.oculto) && elDano && !trueDmg && t.tipo === 'creep' && typeof debilRevelar === 'function' && (resElem || (idHab && idHab.mult === 0))) debilRevelar(t, elDano, {res: resElem, mult: idHab ? idHab.mult : 1}).catch(err => console.error('Revelar débil/resistente:', err));   // 🎯 (js/89)
  // 🏹 Perfora N (regla del dueño, 2026-10-10): N puntos del golpe pasan SIEMPRE, sin que los frene la Defensa; el resto va contra la Defensa como
  // siempre. O sea: recibe lo que pase la Defensa, pero nunca menos de N (ni más que el golpe). Con crítico no hace falta: ya ignora la Defensa entera.
  // (Antes, hasta el 2026-10-10, le restaba N a la Defensa: contra un tanque casi no servía.)
  // 🎯 Punta de diamante (contra Defensa 10 o más, Perfora +2) y Remachadora (golpes seguidos al mismo blanco, js/35), 2026-10-11.
  const perfExtra = d.ataque && !crit ? (d.ataque.puntaDiamante && def >= Combatiente.PUNTA_DIAMANTE_DEF ? Combatiente.PUNTA_DIAMANTE_PERFORA : 0) + remachadoraPerfora(d) : 0;
  // 🛡 Armas perforantes (2026-10-25, el Support): la Perfora que le da un estado a quien ataca, contra la Defensa y contra la Defensa especial.
  const perfEst = Combatiente.perforaDeEstados((((vinculo(tokens.get(d.atacante && d.atacante.tokenId)) || {}).resumen) || {}).estados);
  // (+ la Perfora del arma cuando una habilidad pega con «el daño de tu arma»: Abanico, Remolino, Daño en área — 2026-10-27)
  const atqP = d.ataque || {};
  const perfN = !crit && (d.ataque || d.hab) ? Math.min(num(atqP.flecha && atqP.flecha.perfora) + num(atqP.perfora) + num(d.hab && d.hab.dano && d.hab.dano.perfora) + perfExtra + perfEst.def, golpe) : 0;
  const perfora = Combatiente.perforaPasa(golpe, def, perfN);   // solo cuenta si la Defensa frenaría más que eso
  let aplicar = perfora || golpe, ignoraDef = crit || perfora > 0;
  if(base.mitad){ aplicar = Math.ceil(Math.max(0, golpe - def, perfN) / 2); ignoraDef = true; }
  // ✍ La Defensa elegida a mano en el duelo (2026-10-15): «no resta» o un número, en lugar de la del defensor.
  if(dn.defensaManual === 'no'){ aplicar = base.mitad ? Math.ceil(golpe / 2) : golpe; ignoraDef = true; }
  else if(dn.defensaManual !== undefined && dn.defensaManual !== null && dn.defensaManual !== ''){ const dmn = Math.max(0, num(dn.defensaManual)); aplicar = base.mitad ? Math.ceil(Math.max(0, golpe - dmn, perfN) / 2) : Math.max(0, golpe - dmn, perfN); ignoraDef = true; }   // (la Perfora vale también contra la Defensa escrita a mano, 2026-10-27)
  // …y contra la Defensa especial: de lo que llega, esos N pasan siempre; el resto va contra la Defensa especial como siempre.
  // 🛡 Con el Aguante de trinchera ADENTRO de la Defensa especial, como en la común (P283 punto 2; dueño, 2026-11-24: opción a): si la Perfora deja pasar
  // más, lo que frena ya lleva el Aguante y js/10 no lo vuelve a restar (`oD` va sin `frenaEsp`, con `perfEsp` para los renglones de la cuenta).
  const trinEspP = frenaAm && trinD ? num(trinD.def) : 0;
  const perfEsp = frenaAm && perfEst.esp > 0 ? Combatiente.perforaContraEsp(aplicar, armadmg, trinEspP, perfEst.esp) : null;
  if(perfEsp){
    restaIgnorando = perfEsp.resta;
    const pasanTxt = `(pasa${perfEsp.pasan === 1 ? '' : 'n'} ${perfEsp.pasan} por Armas perforantes)`;
    freno = armadmg ? freno.replace(`Defensa especial ${armadmg}`, `Defensa especial ${armadmg}${trinEspP ? ` + ${Combatiente.trincheraCorto(trinEspP)}` : ''} ${pasanTxt}`)
      : [freno, `${Combatiente.trincheraCorto(trinEspP)} ${pasanTxt}`].filter(Boolean).join(' − ');
  }
  // Bloqueo perdido (mitad del daño): el arma o escudo con el que bloqueó pierde 1 punto de durabilidad (solo personajes: los creeps y las invocaciones no llevan).
  // 💧 En el agua, el rayo ×1,5 (js/50, 2026-10-17).
  const golpeRayo = elDano === 'rayo' ? aplicar : 0;
  const aplicarSinAgua = aplicar;   // (la cuenta: lo que pasaba antes del ×1,5 del agua)   // ⚡💧 lo que corre por el agua a los demás del charco (js/50), antes del ×1,5
  if(elDano === 'rayo' && typeof aguaRayo === 'function'){ const ag = aguaRayo(t, 'rayo', aplicar); if(ag.txt){ aplicar = ag.monto; freno = [freno, ag.txt].filter(Boolean).join(' · '); } }
  let desgaste = '', desgasteDur = null;
  // (un Parry elegido a mano no dice con qué paró: `item: 'parry'` = el escudo puesto o la única pieza con la que se puede parar, 2026-10-29)
  if(!simular && base.mitad && t.tipo === 'pj' && !String(t.fichaId).includes(SEP_INVOCACION) && d.defensa && (d.defensa.itemId || d.defensa.modo === 'parry')){
    // 🔧 «de N a N−1» (dueño, 2026-11-11): se mira la pieza en la ficha ANTES de pedir el desgaste (la ficha del dueño lo aplica una sola vez).
    desgasteDur = await pjDurabilidadPieza(t.fichaId, d.defensa.itemId || 'parry');
    try{ await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Desgaste', item: d.defensa.itemId || 'parry'}, origen: `${d.atacante.nombre} · Bloqueo perdido`}); desgaste = (desgasteDur && desgasteDur.nombre) || d.defensa.itemNombre || 'el objeto con el que paró'; }
    catch(err){ console.error('No se pudo pedir el desgaste del ítem:', err); }
  }
    // 🧮 La cuenta del daño, renglón por renglón (2026-10-28, dueño: «decía 19 de daño y el siguiente paso mostraba 0… todo lo que esté frenando el daño
    // tiene que estar comunicado muy claramente»): de la tirada a lo que entra a la vida, con cada cosa que lo frena en el medio. La dibuja el duelo.
  // ❤ La vida con la Vida extra, para mostrarla «X/máx» (Combatiente.vidaConExtra; dueño, 2026-11-18).
  const vidaCampos = r => ({...(r && r.extraAntes !== undefined ? {extraAntes: num(r.extraAntes), extraDespues: num(r.extraDespues)} : {}), ...(r && num(r.max) > 0 ? {hpMax: num(r.max)} : {})});
  /* 🔥⚡ El daño elemental del arma o de la flecha, elemento por elemento (N15, dueño, 2026-12-23; Duelo.partesMag): a cada uno su anillo o Afinidad, su
     resistencia y su multiplicador. `sim`: la vista previa (sin escribir; lo que dejó el golpe). → `dano.magico` con lo que entró; con más de un elemento,
     la suma y sus `partes`. `mas`: lo que se le sumó, para la cuenta. `llega`: lo que le llegó con todo eso, antes de su
     resistencia (la mitad es lo que salta: el anillo suma una sola vez, en el primer golpe). */
  const aplicarMag = async sim => {
    const out = [];
    for(const p of Duelo.partesMag(dn.magico).filter(p => num(p.total) > 0)){
      const el = Combatiente.elementoDe(p.tipo), res = el ? (await resistenciasDe(t, el, invLeida)).res : 0;
      const an = el && !suelto && typeof talMasDanoDe === 'function' ? talMasDanoDe(d, el, simular) : {n: 0, de: ''};   // 💍 el anillo de ese elemento
      const bot = !habMagica && !out.length ? botella : 0;   // 🔮 la Botella (si no la usó ya el daño de la habilidad), una sola vez
      const id0 = el ? Combatiente.identidadElemento(el, ((vinculo(t) || {}).tipoCriatura), (((vinculo(t) || {}).resumen || {}).estados)) : null;   // ☀🌑 (2026-10-26)
      // 🌑 El Arma siniestra (2026-10-31): su Herida sombría dura 2 turnos (`identidadTurnos`), no 1.
      const id = id0 && id0.estado && num(p.identidadTurnos) > 0 ? {...id0, estado: {...id0.estado, turnos: num(p.identidadTurnos)}} : id0;
      if(!simular && el){
        if(!(d.grupo && d.grupo.oculto) && t.tipo === 'creep' && typeof debilRevelar === 'function' && (res || (id && id.mult === 0))) debilRevelar(t, el, {res, mult: id ? id.mult : 1}).catch(err => console.error('Revelar débil/resistente:', err));   // 🎯 (js/89)
        if(typeof inmuneCartelElemento === 'function') inmuneCartelElemento(t, el, res, id);   // 🛡 (js/121)
      }
      const orbe = salvaje && !habMagica ? salvaje.mult : 1, mul = (num(p.mult) > 1 ? num(p.mult) : 1) * (id ? id.mult : 1);   // 🔥 Arma ígnea (2026-10-21): ×1,5, para arriba
      const x = Math.ceil((num(p.total) + bot + an.n) * orbe * mul), monto = typeof aguaRayo === 'function' ? aguaRayo(t, el, x).monto : x;   // 💧 (js/50)
      const oM = {magico: true, reparte: true, ...(simular ? {simular: true, sim} : {})};
      const r = esInv ? await danioInv(t, String(monto), true, 0, res, oM) : t.tipo === 'creep' ? await danioCreep(t, String(monto), true, 0, res, oM) : await danioPj(t, String(monto), true, 0, res, oM);
      if(!r) return null;
      if(simular && r.sim) sim = r.sim;
      const mas = [...(bot ? [{txt: 'la Botella con un diablito', v: bot}] : []), ...(an.n ? [{txt: an.de, v: an.n}] : [])];
      out.push({...p, recibido: num(r.r.recibido), llega: monto, ...(mas.length ? {mas} : {}), ...(num(r.r.vida) > 0 ? {vidaAbs: num(r.r.vida)} : {}), ...vidaCampos(r.r),
        hpAntes: num(r.previo), hpDespues: num(r.nuevo), ...(res ? {resEl: Combatiente.resElementalTxt(el, res), ...(res > 0 ? {resiste: true} : {debil: true})} : {}),
        ...(orbe > 1 ? {salvajeMult: orbe, salvajeNombre: salvaje.nombre} : {}), ...magFrenos(r.r)});
      if(!simular && id && id.estado && num(r.r.recibido) > 0 && !r.r.invulnerable) await dueloIdentidadEstado(d, el, id).catch(err => console.error('La identidad del elemento:', err));
    }
    if(!out.length) return null;
    const {partes: _p, ...mg} = dn.magico;
    if(out.length === 1 && !_p) return out[0];
    const a = out[0], z = out[out.length - 1], suma = k => out.reduce((n, p) => n + num(p[k]), 0), junta = k => out.map(p => p[k]).filter(Boolean).join(' · ').slice(0, 140);
    return {...mg, partes: out, recibido: suma('recibido'), ...(suma('vidaAbs') ? {vidaAbs: suma('vidaAbs')} : {}), hpAntes: a.hpAntes, hpDespues: z.hpDespues,
      ...(a.extraAntes !== undefined ? {extraAntes: a.extraAntes, extraDespues: num(z.extraDespues)} : {}), ...(num(z.hpMax) ? {hpMax: z.hpMax} : {}),
      ...(junta('resEl') ? {resEl: junta('resEl')} : {}), ...(out.some(p => p.resiste) ? {resiste: true} : out.some(p => p.debil) ? {debil: true} : {})};
  };
  const armarCuenta = res => {
    const cuenta = [];
    const R = (s, txt, v, nota, f, res, eq) => cuenta.push({s, txt: String(txt || '').slice(0, 90), ...(v !== undefined && v !== null ? {v: num(v)} : {}), ...(nota ? {nota: String(nota).slice(0, 140)} : {}), ...(f ? {f: 1} : {}), ...(res ? {res: 1} : {}), ...(eq ? {eq: 1} : {})});   // `eq`: el equipo de quien pega (comun/duelo.js lo junta en «otros modificadores» para el bando rival)   // `res`: la resistencia de quien recibe (P297: el número, solo para su bando)
    const manualNum = dn.defensaManual !== undefined && dn.defensaManual !== null && dn.defensaManual !== '' && dn.defensaManual !== 'no';
    R('', 'Tirada de daño', num(dn.crudo));
    if(menosDist) R('−', d.hab && d.hab.menosPorOrden ? 'por los que tocó antes en la línea' : 'por la distancia', menosDist);
    if(habMagica && botella) R('+', 'la Botella con un diablito', botella, '', 0, 0, 1);
    if(anilloHab) R('+', `${anilloDe.de} (más daño de ${((Combatiente.ELEMENTOS || {})[elHab] || {}).nombre || elHab})`, anilloHab, '', 0, 0, 1);
    if(multTxt) R('=', multTxt, crudo);
    else if(menosDist || (habMagica && botella) || anilloHab) R('=', 'el golpe', crudo);
    if(mult > 1){ R('×', `crítico ×${mult}`, mult); R('=', 'el golpe', golpe); }
    if(critReal) R('', 'Crítico: no se resta la Defensa');
    else if(habMagica) R('', trueDmg ? 'True Damage: no lo frena nada' : directo ? 'Daño directo: no lo frena la Defensa ni la Defensa especial' : 'Daño especial: no se resta la Defensa; se resta la Defensa especial');
    if(dn.defensaManual === 'no') R('', 'Defensa: no se resta (elegido a mano)');
    else if(manualNum){ R('−', 'Defensa escrita a mano', Math.max(0, num(dn.defensaManual))); if(base.mitad) R('÷', 'Bloqueo perdido: pasa la mitad, para arriba', 2); }
    else if(base.mitad){ R('−', 'Defensa', def, trinD ? Combatiente.trincheraTxt(trinD) : ''); R('÷', 'Bloqueo perdido: pasa la mitad, para arriba', 2); }
    else if(perfora && !crit) R('', `La Defensa (${def}) frenaba más: pasan ${perfora} por la Perfora`);
    if(!crit && (base.mitad || perfora || manualNum)) R('=', 'pasa', aplicarSinAgua);
    if(aplicar !== aplicarSinAgua) R('=', '💧 en el agua, el rayo ×1,5', aplicar);
    const rr = res.r || {};
    if(rr.invulnerable) R('', 'Invulnerable: el golpe no hace nada');
    else{
      (rr.defPartes || []).forEach(x => R(x.s !== undefined ? x.s : '−', x.txt, x.v, x.nota, 0, x.res));   // (`s: ''`: un renglón sin número, la Perfora contra la Defensa especial)
      if((rr.defPartes || []).length) R('=', num(rr.llega) > 0 ? (ignoraDef ? 'pasa' : 'pasa la Defensa') : (ignoraDef ? 'lo frena entero' : 'la Defensa lo frena entero'), rr.llega);
      if(num(rr.arcano)) R('−', 'Armadura arcana (se queda con una parte)', rr.arcano);
      // ❤ La Vida extra es vida (dueño, 2026-11-18): no se resta como un escudo; lo que se lleva cuenta en «entra a la vida».
      (rr.capas || []).filter(c => !c.vida).forEach(c => R('−', `${c.nombre} (escudo)`, c.v));
      if(num(rr.mitiMiti)) R('−', `${rr.mitiMitiNombre || 'su protector'} se lleva la mitad (${rr.mitiMitiTxt || 'Miti-Miti'})`, rr.mitiMiti);
      R('=', 'entra a la vida', Combatiente.danoAVida(rr), '', true);
    }
    return cuenta;
  };
  try{
    const oD = {distancia: !!(d.ataque && d.ataque.rango), magico: !!(habMagica || elDano), reparte: true, ...(frenaAm && !perfEsp ? {frenaEsp: true} : {}), ...(perfEsp ? {perfEsp: {...perfEsp, trinTxt: trinD ? Combatiente.trincheraTxt(trinD) : ''}} : {}), ...(resEl ? {resTxt: [...(resElem ? [`${Combatiente.resElementalNombre(elDano)}${resElem < 0 ? ' (vulnerable)' : ''}`] : []), ...(suelaD ? ['Suela gruesa'] : [])].join(' y ')} : {})};   // reparte: Miti-Miti (js/10)   // magico: el Orbe de absorción (js/26)   // la Defensa extra contra armas a distancia (torso blando, 2026-10-06)
    if(simular) oD.simular = true;
    const res = esInv ? await danioInv(t, String(aplicar), ignoraDef, restaIgnorando, resEl, oD)
      : t.tipo === 'creep' ? await danioCreep(t, String(aplicar), ignoraDef, restaIgnorando, resEl, oD) : await danioPj(t, String(aplicar), ignoraDef, restaIgnorando, resEl, oD);
    if(simular){   // 🧮 la vista previa: la cuenta y el elemental del arma, sin nada más
      if(!res) return null;
      const magicoP = dn.magico && num(dn.magico.total) > 0 && !res.r.invulnerable ? await aplicarMag(res.sim) : null;   // sobre lo que dejó el golpe (los escudos, la Vida extra…), como al aplicarlo
      return {...base, cuenta: armarCuenta(res), recibido: num(res.r.recibido), ...(num(res.r.vida) > 0 ? {vidaAbs: num(res.r.vida)} : {}), ...vidaCampos(res.r), invulnerable: !!res.r.invulnerable, hpAntes: num(res.previo), hpDespues: num(res.nuevo),
        ...(magicoP ? {magico: magicoP} : {}), previa: true};
    }
    if((t.tipo === 'creep' || (t.tipo === 'pj' && !esInv)) && typeof aguanteSumar === 'function') aguanteSumar(t);   // 🛡 Aguante (js/56): un golpe más, aunque la armadura lo frene todo (creeps y, desde el 2026-10-23, el Tanque)
    if(!habMagica && (d.resultado === 'pego' || d.resultado === 'mitad') && typeof esporasAlGolpe === 'function') esporasAlGolpe(d, t);   // 🍄 las esporas de confusión (js/161, 2026-12-09)
    const espinas = res.r.invulnerable ? null : await dueloEspinas(d, golpe, habMagica);   // el daño inflictido (con el multiplicador del crítico), antes de la Defensa; solo el físico
    // Daño elemental del arma o de la flecha (el daño híbrido): aparte, después del golpe — es DIRECTO (dueño, 2026-10-09): no resta la Defensa
    // ni la Defensa especial, solo la resistencia a su elemento; y no se multiplica con el crítico.
    const magico = dn.magico && num(dn.magico.total) > 0 && !res.r.invulnerable ? await aplicarMag() : null, magPartes = magico ? magico.partes || [magico] : [];
    // ⚡💧 El rayo corre por el agua (dueño, 2026-10-17): si el golpeado está en un charco, el mismo golpe eléctrico les llega a todos los que
    // están parados en ese charco, salte o no el Relámpago (js/50, aguaConduceRayo).
    const rayoP = magPartes.find(p => Combatiente.elementoDe(p.tipo) === 'rayo'), rayoMag = rayoP ? num(rayoP.total) : 0;
    // 💍 El +N del anillo o la Afinidad entra una vez, en el primer golpe; lo que salta es la mitad de ese total (N15, dueño, 2026-12-23).
    const saltaSolo = !!(d.hab && d.hab.cadena) || !!(!d.hab && d.ataque && d.ataque.flecha && d.ataque.flecha.salto) || !!(!d.hab && magPartes.some(p => p.cadena));   // (su cadena ya recorre el charco, P214)
    if((golpeRayo || rayoMag) && !saltaSolo && !res.r.invulnerable && typeof aguaConduceRayo === 'function') await aguaConduceRayo(d, t, golpeRayo ? num(res.r.recibido) : num(rayoP && rayoP.recibido)).catch(err => console.error('El rayo por el agua:', err));
    // 🕶 Un golpe de área que le saca más vida que su Sigilo lo delata (dueño, 2026-11-01; js/03 sigiloDelatarPorDano). Lo que sacó: el golpe y lo
    // elemental del arma especial, si lo hubo. (P320, 2026-11-24: antes de los talismanes y del Espejo, así lo que sigue ya va a la vista si se delató;
    // el «se delató» va siempre a la vista: `areaOcultaAfuera`.)
    if(d.hab && ['area', 'onda', 'cono', 'linea'].includes(d.hab.objetivo) && !res.r.invulnerable && typeof sigiloDelatarPorDano === 'function'){
      const sacoDel = Math.max(0, num(res.previo) - num(res.nuevo)) + (magico ? Math.max(0, num(magico.hpAntes) - num(magico.hpDespues)) : 0);
      const delatar = () => sigiloDelatarPorDano(d.defensor.tokenId, sacoDel, d.hab.nombre);
      const sali = await (typeof areaOcultaAfuera === 'function' ? areaOcultaAfuera(delatar) : delatar()).catch(err => { console.error('El sigilo que se delata:', err); return false; });
      if(sali && typeof areaOcultaDelatado === 'function') areaOcultaDelatado();
    }
    // El Espejo: 1/4 de todo el daño especial que le tiraron (el de la habilidad y el elemental del arma), antes de la Defensa especial.
    const espejo = res.r.invulnerable ? null : await dueloEspejo(d, (habMagica ? golpe : 0) + (magico ? num(dn.magico.total) : 0));
    // 🔮 Talismanes (js/53): el Espejito (el daño especial que ENTRÓ) y el Relicario (si el daño especial lo dejó en 0).
    if(typeof talEspejito === 'function' && !res.r.invulnerable){
      await talEspejito(d, (habMagica ? num(res.r.recibido) : 0) + (magico ? num(magico.recibido) : 0)).catch(err => console.error('El Espejito:', err));
      const mato = (habMagica && num(res.previo) > 0 && num(res.nuevo) <= 0) || !!(magico && num(magico.hpAntes) > 0 && num(magico.hpDespues) <= 0);
      await talRelicario(d, mato).catch(err => console.error('El Relicario:', err));
      const entroEsp = (habMagica ? num(res.r.recibido) : 0) + (magico ? num(magico.recibido) : 0);
      if(entroEsp > 0) await talAlDanoEspecial(d).catch(err => console.error('La Cabeza reducida / el Muñeco vudú:', err));   // una vez por turno
      if(salvaje && salvaje.propio) await talSalvajePropio(d, entroEsp, salvaje).catch(err => console.error('El Orbe salvaje:', err));
      if(botella > 0) await talBotella(d, botella, [...(habMagica ? (dn.rolls || []) : []), ...(dn.magico ? (dn.magico.rolls || []) : [])]).catch(err => console.error('La Botella:', err));
    }
    const perdio = Math.max(0, num(res.previo) - num(res.nuevo));
    if(!suelto && !res.r.invulnerable) await dueloHambre(d).catch(err => console.error('El Anillo del hambre:', err));   // 🍖
    // Habilidad que drena: todo lo que perdió. Arma que drena (2026-10-03): su % de lo que perdió de verdad (curar redondea para arriba).
    // Una habilidad que drena: lo que perdió, o su % (`drenaPct`, la Sanguijuela: la mitad, para arriba).
    const drena = d.hab && d.hab.dano && d.hab.dano.drena ? await dueloDrenar(d, num(d.hab.dano.drenaPct) > 0 ? Math.ceil(perdio * num(d.hab.dano.drenaPct) / 100) : perdio)
      : !d.hab && num(dn.drenaPct) > 0 ? await dueloDrenar(d, Math.ceil(perdio * num(dn.drenaPct) / 100)) : null;
    // ☀ Luz sanadora (dueño, 2026-10-31: «luz sanadora al 100 %… depende del caso, 100, 25, 50»): quien pega se cura ese % de la vida que le sacó el
    // daño de luz (la habilidad: `hab.dano.luzSanadora`; el arma con luz, Arma luminosa: `dano.magico.luzSanadora`). Para abajo, pero mínimo 1 si le sacó vida (dueño, 2026-11-01: «que el mínimo sea 1 igual de curación»); si no le sacó, nada. Sin pasar
    // su máximo (no da Vida extra). Si le pega a varios, se cura por cada uno (cada duelo es uno).
    const luzP = !d.hab ? magPartes.find(p => num(p.luzSanadora) > 0) : null;
    const lsPct = d.hab ? num(d.hab.dano && d.hab.dano.luzSanadora) : num(luzP && luzP.luzSanadora);
    const lsSaco = res.r.invulnerable ? 0 : d.hab ? perdio : luzP ? Math.max(0, num(luzP.hpAntes) - num(luzP.hpDespues)) : 0;
    const lsMonto = lsPct > 0 && lsSaco > 0 ? Math.max(1, Math.floor(lsSaco * Math.min(100, lsPct) / 100)) : 0;   // mínimo 1 si sacó vida (dueño, 2026-11-01)
    const luzSanadora = lsMonto > 0 ? {...(await dueloDrenar(d, lsMonto, {sinExtra: true})), pct: Math.min(100, lsPct)} : null;
    if(luzSanadora && !luzSanadora.manual && typeof curaBurbujas === 'function') try{ curaBurbujas([[d.atacante.tokenId]]); }catch(e){}   // las chispitas verdes de la cura (js/70)
    // ✨ El estado según el daño que entró (2026-10-13, Carga Elemental: Escarcha, Veneno, Armadura rota): `hab.dano.porDano`.
    const magPorDano = async () => {   // lo de cada elemento; si dos dejan algo, el segundo va en la nota del primero
      let uno = null;
      for(const p of magPartes.filter(p => p.porDano)){
        const r = await dueloPorDano(d, num(p.recibido), p.porDano).catch(err => { console.error('No se pudo aplicar el estado por daño:', err); return null; });
        if(r) uno = uno ? {...uno, nota: [uno.nota, `y ${r.estado} ×${r.stacks}${r.manual ? ' (a mano)' : ''}`].filter(Boolean).join(' ').slice(0, 120)} : r;
      }
      return uno;
    };
    const porDano = d.hab && d.hab.dano && d.hab.dano.porDano && !res.r.invulnerable ? await dueloPorDano(d, num(res.r.recibido)).catch(err => { console.error('No se pudo aplicar el estado por daño:', err); return null; })
      : !d.hab && !res.r.invulnerable ? await magPorDano() : null;   // ❄🧪☠ Arma elemental (2026-10-21)
    if(idHab && idHab.estado && num(res.r.recibido) > 0 && !res.r.invulnerable && !(d.contacto && d.contacto.resistioEstado)) await dueloIdentidadEstado(d, elHab, idHab).catch(err => console.error('La identidad del elemento:', err));   // ☀ Marcado · 🌑 Herida sombría
    // ⚡ Arma eléctrica (2026-10-21): el daño eléctrico del arma salta como el rayo (la mitad de lo que entró).
    const saltaP = !d.hab ? magPartes.find(p => p.cadena && num(p.llega) > 1) : null;
    if(saltaP) await dueloCadena(d, num(saltaP.llega), {golpe: {id: d.defensor.tokenId, entro: num(saltaP.recibido), antes: saltaP.hpAntes, despues: saltaP.hpDespues}}).catch(err => console.error('No se pudo hacer saltar el rayo:', err));
    // Rayo en cadena (2026-10-05): el golpe de una habilidad o arma especial de rayo salta (la misma regla de ⚡ Rayo en cadena del token).
    if(d.hab && d.hab.cadena && num(aplicar) > 1) await dueloCadena(d, num(aplicar), {golpe: {id: d.defensor.tokenId, entro: num(res.r.recibido), antes: num(res.previo), despues: num(res.nuevo)}}).catch(err => console.error('No se pudo hacer saltar el rayo:', err));   // la mitad de lo que entró (2026-10-13)
    // ⚡ La flecha que salta (relámpago, tormenta: js/33): pase o no el daño, salta igual (el golpe entró).
    if(!d.hab && d.ataque && d.ataque.flecha && d.ataque.flecha.salto && !res.r.invulnerable) await flechaSalto(d, rayoP ? num(rayoP.recibido) : magPartes[0] ? num(magPartes[0].recibido) : 0).catch(err => console.error('No se pudo hacer saltar la flecha:', err));
    // 🏹 El virote que hace algo en el mapa al pegar (2026-10-10): humo, luz, explota, clava (js/33).
    if(!d.hab && d.ataque && d.ataque.flecha && (d.ataque.flecha.humo || d.ataque.flecha.luz || d.ataque.flecha.explota || d.ataque.flecha.clava)) await flechaAlPegar(d, !!res.r.invulnerable).catch(err => console.error('No se pudo aplicar el virote en el mapa:', err));
    if(d.hab && d.hab.atrae && !res.r.invulnerable) await dueloAtraer(d).catch(err => console.error('No se pudo atraer al objetivo:', err));   // el gancho
    if(d.hab && d.hab.riesgo && (dn.rolls || []).map(num).includes(num(d.hab.riesgo.si))) await dueloRiesgo(d).catch(err => console.error('No se pudo aplicar el riesgo:', err));   // la inestable
    // 🩸 Sed de sangre (2026-11-05, js/102): si el golpe dejó al rival en 0, quien pegó sube en el orden de turnos.
    if(!suelto && ((num(res.previo) > 0 && num(res.nuevo) <= 0) || (magico && num(magico.hpAntes) > 0 && num(magico.hpDespues) <= 0)))
      if(typeof ordenSedDeSangre === 'function') ordenSedDeSangre(d).catch(err => console.error('Sed de sangre:', err));
    // 🩸 Drenar esencia (P465, js/102): el golpe crítico que entra le roba SP al golpeado.
    if(!suelto && d.crit && d.crit.critico && !res.r.invulnerable && typeof drenarEsencia === 'function') drenarEsencia(d).catch(err => console.error('Drenar esencia:', err));
    const cuenta = armarCuenta(res);
    // `perfora`: solo si la Perfora mandó (pasaron esos N, la Defensa frenaba más): el duelo lo cuenta así.
    return {...base, desgaste, ...(desgasteDur ? {desgasteDur} : {}), cuenta, defensa: crit ? (perfEsp ? perfEsp.def : restaIgnorando) : def, ...(perfora ? {perfora} : {}), ...(freno ? {freno} : {}), recibido: num(res.r.recibido), absorbido: num(res.r.absorbido), ...(num(res.r.vida) > 0 ? {vidaAbs: num(res.r.vida)} : {}), ...vidaCampos(res.r), invulnerable: !!res.r.invulnerable, ...(num(res.r.mitiMiti) > 0 ? {mitiMiti: num(res.r.mitiMiti), mitiMitiNombre: String(res.r.mitiMitiNombre || '').slice(0, 40), mitiMitiTxt: String(res.r.mitiMitiTxt || 'Miti-Miti').slice(0, 20)} : {}), hpAntes: num(res.previo), hpDespues: num(res.nuevo), ...(resElem > 0 ? {resiste: true} : {}), ...(resElem < 0 || (idHab && num(idHab.mult) > 1) ? {debil: true} : {}), ...(espinas ? {espinas} : {}), ...(espejo ? {espejo} : {}), ...(drena ? {drena} : {}), ...(luzSanadora ? {luzSanadora} : {}), ...(magico ? {magico} : {}), ...(porDano ? {porDano} : {})};
  }catch(err){
    console.error('No se pudo aplicar el daño del duelo:', err);
    return {...base, defensa: def, manual: true, golpe: base.mitad ? aplicar : golpe, motivoManual: err && err.message === 'SIN_DEF' ? 'la ficha todavía no publicó su Defensa' : 'falló la escritura'};
  }
}

// ☀🌑 Lo que deja la luz (Marcado) o lo siniestro (Herida sombría) cuando el daño entra (2026-10-26, Combatiente.identidadElemento), por el mismo camino
// que los efectos del duelo, y una línea en la Mesa.
async function dueloIdentidadEstado(d, el, id){
  const r = await dueloAplicarEfecto(d, {nombre: id.estado.nombre, spec: id.estado});
  const ic = (Combatiente.ELEMENTOS[el] || {}).icono || '';
  const tn = num(id.estado.turnos) > 1 ? num(id.estado.turnos) : 0;   // (el Arma siniestra: 2 turnos)
  try{ mesaLinea(`${ic} ${d.defensor.nombre}: ${el === 'luz' ? 'la luz lo deja Marcado hasta su próximo turno' : tn ? `Herida sombría: no se cura con nada durante ${tn} turnos` : 'Herida sombría: no se cura con nada hasta el final de su próximo turno'}${r && r.manual ? ' (aplicalo a mano)' : ''}`, 'recordatorio'); }catch(err){}
  return r;
}
// ✨ El estado según el daño que entró (2026-10-13, Carga Elemental): N stacks (Combatiente.stacksPorDano) del estado al defensor, con el mismo camino
// que los efectos del duelo (dueloAplicarEfecto: un creep directo, un personaje o una invocación por el aviso de su ficha).
async function dueloPorDano(d, entro, p0){
  const p = p0 || d.hab.dano.porDano, stacks = Combatiente.stacksPorDano(entro, p);
  if(!stacks) return null;
  const r = await dueloAplicarEfecto(d, {nombre: p.estado, spec: {nombre: p.estado, stacks, ...(num(p.turnos) > 0 ? {turnos: num(p.turnos)} : {})}});   // su duración, si la trae
  return {estado: p.estado, stacks, entro: Math.floor(num(entro)), regla: Combatiente.porDanoTxt(p), ...(r && r.nota ? {nota: String(r.nota).slice(0, 120)} : {}), ...(r && r.manual ? {manual: true} : {})};
}
// Los saltos del rayo: al más cercano del mismo bando que el golpeado, la mitad de lo que entró cada salto (rayoCadena / rayoCadenaAplicar, js/10),
// todas las veces que pueda (regla general del 2026-10-13: ya no hay tope de `saltos`); se ve el rayo saltando en el mapa (rayoSaltoEfecto, js/19)
// y se aplica lo que este cliente puede (el GM, todos; lo demás, en la Mesa).
async function dueloCadena(d, entro, o){   // o.excluir: a quiénes no salta (el Escudo elemental de rayo: los del anillo)
  const id = d.defensor && d.defensor.tokenId;
  if(!id || !tokens.get(id)) return;
  const c = (d.hab && d.hab.cadena) || {}, cadena0 = rayoCadena(id, entro, typeof talismanDe === 'function' ? talismanDe(tokens.get(d.atacante.tokenId), 'saltoMas') : 0, {excluir: (o && o.excluir) || [], lanzador: d.atacante && d.atacante.tokenId, masDano: typeof talismanDe === 'function' ? talismanDe(tokens.get(d.atacante.tokenId), 'saltoDano') : 0});   // 💍 el Anillo de tormenta · ⚡ solo a rivales de quien lo lanzó
  if(cadena0.length < 2) return null;
  // ⚡ (2026-11-18, dueño): la secuencia de a uno — el duelo termina, se ve la animación de TODOS los saltos y después el «Aplicar el daño» de cada
  // alcanzado (con su Parálisis, si corresponde), en el cuadro del duelo de siempre. El Escudo elemental (o.sinPublicar) sigue como antes.
  if(!(o && o.sinPublicar)){ dueloCadenaSecuencia(d, cadena0, c).catch(err => console.error('El salto del rayo, de a uno:', err)); return null; }
  const hubo = await rayoCadenaAplicar(cadena0, {callado: true});   // el aviso lo da el reporte (js/110)
  if(!hubo.length) return null;
  const cadena = [cadena0[0], ...hubo];
  // El rayo saltando se ve en TODAS las pantallas (2026-10-05, dueño): va en un momento de la Crónica (rayoMomento, js/16), no solo acá.
  const saltos = cadena.slice(1).map((s, i) => ({desde: cadena[i].id, hacia: s.id}));
  // Los efectos del golpe también a cada uno al que salta (`cadena.efectos`, el Relámpago, 2026-10-07): cada uno tira su chance, como en el golpe.
  const extra = [], estadosDe = {};   // id → ['Parálisis'…] (para el «¡Parálisis!» flotando y el reporte, js/110)
  {   // los efectos del golpe a cada uno al que salta (`cadena.efectos`); sin eso, igual la Parálisis a los mojados (el agua, P214)
    // 🎲 Las chances van en el cuadro del duelo de siempre (tanda 3 de docs/auditoria-tiradas.md, 2026-11-10; dueño: «las tiradas las hace el
    // usuario involucrado»): un duelo de chances por cada uno al que salta, de a uno, que tira con su botón quien maneja al atacante (el GM puede
    // tirar por él); entran con el «Aplicar» de siempre. No frena el daño ni el reporte (corre aparte, chancesEnSecuencia en js/78).
    const pctSalto = Array.isArray(c.paralisis) ? c.paralisis : null;   // ⚡ Zap (2026-10-25): el % de Parálisis de cada salto (el 1.º, el 2.º…)
    const lista = [];
    for(const [i, s] of cadena.slice(1).entries()){
      const mojado = typeof enAgua === 'function' && enAgua(s.t), efs = [];
      const pct = pctSalto ? num(pctSalto[i]) : 0;
      if(pct > 0){   // como la flecha de tormenta (js/33); en el agua, el doble de chance
        const dd = Combatiente.chanceDado(pct) || {caras: 1, exitos: 1};
        efs.push({nombre: 'Parálisis', caras: dd.caras, exitos: mojado ? Math.min(dd.caras, dd.exitos * 2) : dd.exitos, dado: '',
          detalle: `Parálisis 1 turno (el salto del rayo)${mojado ? ' · 💧 en el agua: el doble de chance' : ''}.`, spec: {nombre: 'Parálisis', turnos: 1}});
      }
      if(c.efectos || mojado){
        for(const ef of (d.efectos || []).filter(e => e && !e.cura && Duelo.specDeEfecto(e) && (c.efectos || e.nombre === 'Parálisis') && !(pctSalto && e.nombre === 'Parálisis'))){
          const caras = Math.max(1, Math.round(num(ef.caras)) || 1), exitos0 = Math.max(1, Math.round(num(ef.exitos)) || 1);
          const exitos = ef.nombre === 'Parálisis' && mojado ? Math.min(caras, exitos0 * 2) : exitos0;   // 💧 el doble de chance (js/50)
          efs.push({...ef, caras, exitos, res: null, aplicado: false, aplicar: '', spec: Duelo.specDeEfecto(ef)});
        }
      }
      if(!efs.length) continue;
      lista.push({tokenId: s.id, efectos: efs});
      extra.push(`${s.t.oculto ? 'Alguien' : nombreDe(s.t)}: ${efs.map(e => `${e.nombre} ${Math.round(e.exitos * 100 / Math.max(1, e.caras))} %`).join(', ')} → en el cuadro del duelo`);
    }
    if(lista.length && typeof chancesEnSecuencia === 'function') chancesEnSecuencia(d, lista, `${d.hab ? d.hab.nombre : 'El rayo'}: el salto`);
  }
  // 🔢 (2026-11-09, dueño: «quiero que se aplique a cualquier fuente de daño eléctrico con salto») lo que se ve lo arma js/110 (rayoFxPublicar):
  // el «−X» rojo sobre cada uno cuando le llega el rayo, «¡Parálisis!», el reporte al terminar y la línea de la Mesa. o.golpe: el primer golpeado
  // ({id, entro, antes, despues, estados, etiqueta}); o.sinPublicar: lo devuelve sin publicar (el Escudo elemental lo publica junto con su golpe).
  const saltosFx = cadena.slice(1).map((s, i) => ({id: s.id, desde: cadena[i].id, dano: s.dano, entro: s.entro, antes: s.antes, despues: s.despues, estados: estadosDe[s.id] || [], ...(s.nota ? {nota: s.nota} : {})}));
  const titulo = o && o.titulo ? o.titulo : `${d.hab ? d.hab.nombre : `El arma de ${d.atacante.nombre}`}: el rayo salta`;
  const extraFx = extra.filter(x => !/→ no$/.test(x));
  if(!(o && o.sinPublicar) && typeof rayoFxPublicar === 'function'){
    rayoFxPublicar({titulo, icono: '⚡', fuente: o && o.fuente ? o.fuente : (d.hab ? `${d.hab.nombre} de ${d.atacante.nombre}` : `El rayo de ${d.atacante.nombre}`),
      golpe: o && o.golpe ? o.golpe : null, saltos: saltosFx, extra: extraFx});
  }else if(!(o && o.sinPublicar)) momentoAbrir({tipo: 'rayo', icono: '⚡', titulo, estado: 'listo', datos: {saltos},
    resultado: cadena.slice(1).map(s => `${s.t.oculto ? 'Alguien' : nombreDe(s.t)} (${s.dano}${s.entro !== s.dano ? ` → ${s.entro}` : ''})`).join(' → ') + (extra.length ? ` · ${extra.join(' · ')}` : '')});
  return {saltos: saltosFx, extra: extraFx};
}

/* ⚡ La cadena de a uno (2026-11-18, dueño: «caster tira rayo, elige objetivo, se despliega el menú del duelo, PdG, tiradas pertinentes de daño… recién
   ahí, si fuera a suceder el salto, se minimiza el menú del duelo, se ve la animación de todos los saltos que vayan a suceder, y después se abre el
   menú de "aplicar daño" a cada uno de los afectados por el salto, y la tirada de parálisis si viniera al caso»).
   Corre en la pantalla que aplicó el golpe (la del GM, en general), aparte, sin frenar al duelo: (1) espera a que el duelo del golpe termine;
   (2) publica la animación de todos los saltos (un momento «rayo» solo con los saltos, que todas las pantallas ven; cada una aparta el cuadro que
   tenga abierto); (3) por cada alcanzado, un duelo sin oposición directo en «Aplicar el daño» (el daño del salto ya calculado: `hab.dano.yaTirado`,
   como el Meteoro), con su Parálisis en los efectos si corresponde. El daño de cada salto es la mitad de lo que LLEGABA al anterior (rayoCadena). */
async function dueloCadenaSecuencia(d, cadena0, c){
  const espera = (ms) => new Promise(r => setTimeout(r, ms));
  // (1) Que termine el duelo del golpe (máx. 10 min).
  for(let i = 0; i < 600; i++){
    try{
      const s = await fbDb.collection(fbRutaCampana('duelos')).doc(d.id).get();
      const x = s.exists ? s.data() : null;
      if(!x || x.estado === 'resuelto' || x.estado === 'cancelado') break;
    }catch(e){ break; }
    await espera(1000);
  }
  await espera(1200);
  const nombre = d.hab ? d.hab.nombre : `El arma de ${d.atacante.nombre}`;
  const tipo = (d.hab && d.hab.dano && d.hab.dano.tipo) || 'rayo';
  const saltos = cadena0.slice(1).map((s, i) => ({desde: cadena0[i].id, hacia: s.id}));
  // (2) La animación de todos los saltos, en todas las pantallas.
  const resumen = cadena0.slice(1).map(s => `${s.t.oculto ? 'Alguien' : nombreDe(s.t)} (${s.dano})`).join(' → ');
  try{
    const mid = await momentoAbrir({tipo: 'rayo', icono: '⚡', titulo: `${nombre}: el rayo salta`, estado: 'listo', datos: {saltos, apartar: true},
      resultado: `Salta a ${resumen}. Cada uno aplica su daño en el cuadro del duelo.`});
    if(!mid && typeof rayoSaltoEfecto === 'function') saltos.forEach((s, i) => setTimeout(() => rayoSaltoEfecto(s.desde, s.hacia), i * 450));
  }catch(e){}
  try{ mesaLinea(`⚡ ${nombre}: el rayo salta — ${resumen} (la mitad de lo que llegaba al anterior; cada uno resta su Res. eléctrica)`, 'recordatorio'); }catch(e){}
  await espera(saltos.length * 450 + 1200);
  // (3) El daño de cada salto, de a uno, con su Parálisis.
  const pctSalto = Array.isArray(c.paralisis) ? c.paralisis : null;
  const yo = yoDeDuelo(d);
  for(const [i, s] of cadena0.slice(1).entries()){
    const t = tokens.get(s.id);
    if(!t) continue;
    const mojado = typeof enAgua === 'function' && enAgua(t), efs = [];
    const pct = pctSalto ? num(pctSalto[i]) : 0;
    if(pct > 0){
      const dd = Combatiente.chanceDado(pct) || {caras: 1, exitos: 1};
      efs.push({nombre: 'Parálisis', caras: dd.caras, exitos: mojado ? Math.min(dd.caras, dd.exitos * 2) : dd.exitos, dado: '',
        detalle: `Parálisis 1 turno (el salto del rayo)${mojado ? ' · 💧 en el agua: el doble de chance' : ''}.`, spec: {nombre: 'Parálisis', turnos: 1}});
    }
    if(c.efectos || mojado){
      for(const ef of (d.efectos || []).filter(e => e && !e.cura && Duelo.specDeEfecto(e) && (c.efectos || e.nombre === 'Parálisis') && !(pctSalto && e.nombre === 'Parálisis'))){
        const caras = Math.max(1, Math.round(num(ef.caras)) || 1), exitos0 = Math.max(1, Math.round(num(ef.exitos)) || 1);
        efs.push({nombre: ef.nombre, caras, exitos: ef.nombre === 'Parálisis' && mojado ? Math.min(caras, exitos0 * 2) : exitos0, dado: '', detalle: ef.detalle || '', spec: Duelo.specDeEfecto(ef)});
      }
    }
    if(t.oculto){ try{ mesaLinea(`⚡ ${nombre}: a alguien que no se ve le llegan ${s.dano} del salto${efs.length ? ` y ${efs.map(e => e.nombre).join(', ')}` : ''} — resolvelo a mano`, 'recordatorio'); }catch(e){} continue; }
    await contiendaPausa();
    const hab = {nombre: `${nombre} · salto ${i + 1}`.slice(0, 60), objetivo: 'enemigo', tira: null, contra: [], efectos: efs,
      dano: {formula: String(s.dano), tipo, ignoraDef: true, directo: true, yaTirado: {crudo: s.dano, formula: `${s.dano} (salto ${i + 1})`, rolls: []}},
      detalle: `El rayo salta desde ${s.t && cadena0[i].t && cadena0[i].t.oculto ? 'alguien' : nombreDe(cadena0[i].t)}: le llegan ${s.dano} (la mitad de lo que llegaba al anterior), directo a la vida, menos su Res. eléctrica.`};
    const r = await contiendaDuelo({yo, deTokenId: d.atacante.tokenId, aTokenId: s.id, hab, esperar: true, extra: {secundario: true, danoSuelto: true}});
    if(r && r.falla) try{ mesaLinea(`⚡ ${nombre}: a ${nombreDe(t)} le llegan ${s.dano} del salto — aplicalo a mano`, 'recordatorio'); }catch(e){}
  }
}

/* El gancho (2026-10-05, Varita del gancho): si pegó, el objetivo tira su Fuerza contra el Ef.Esp de quien la usó (el valor de cuando la usó); si
   pierde, lo trae hasta `casillas` hacia quien la usó, por casillas libres (Inamovible: su chance de no moverse). Todo a la vista en la Crónica. */
/* El empujón (2026-10-08, ráfaga helada y vendaval): lejos de quien lo tira, hasta `n` casillas libres (lo frena un Sólido o un token). Inamovible
   (su %) no se mueve. Va a la Crónica. */
/* 💥 El daño de colisión (P178, dueño 2026-10-21: «Tira Constitución por cada casillero que le faltó recorrer, menos armadura. Y si es contra otro
   pj, cada uno usa la Constitución del otro»). Si el empujón se frena antes de recorrer todo, por cada casillero que le faltó:
   🎲 Con botón, en el cuadro del duelo de siempre (cola de programación 5, dueño 2026-11-11: «claro, es así»; tanda de docs/auditoria-tiradas.md #8):
   - contra algo sólido, el empujado tira SU Constitución ×N y se la come él, menos su Defensa;
   - contra otro token, cada uno tira SU Constitución ×N, que es el daño que le hace AL OTRO (menos la Defensa del otro): primero el empujado
     (le pega al que estaba), después el otro (le pega al empujado), uno detrás del otro (late, se despliega, se resuelve, se repliega).
   Cada tirada la hace quien maneja a ese token (el jugador; el GM por un creep o por quien no está), con «elegir a mano» y «✋ Terminar a mano»
   como en cualquier duelo; lo aplica el camino de siempre (danoDuelo, js/78: Defensa, escudos, Invulnerable). No frena el empujón: corre aparte.
   Un token oculto no abre el cuadro (lo delataría): queda a mano. Sin danoDuelo (no debería pasar), a mano. */
function colisionPares(t, contra){ return contra ? [[t, contra], [contra, t]] : [[t, t]]; }   // [quien tira su Constitución, a quién le pega]
async function avisoColision(t, contra, faltan){
  const veces = Math.max(1, Math.round(num(faltan)) || 1);
  const uidDe = x => x.tipo === 'creep' ? ((fbPartida && fbPartida.gmUid) || '') : (x.duenoUid || '');
  const uids = [...new Set([t, ...(contra ? [contra] : [])].map(uidDe).filter(Boolean))];
  const conX = `Constitución ×${veces}`;
  const cuenta = contra
    ? `Le falt${veces === 1 ? 'ó' : 'aron'} ${veces} casillero${veces === 1 ? '' : 's'}: cada uno tira su propia ${conX} con su botón, en el cuadro del duelo, y es el daño que le hace al otro (menos la Defensa del otro).`
    : `Le falt${veces === 1 ? 'ó' : 'aron'} ${veces} casillero${veces === 1 ? '' : 's'}: ${nombreDe(t)} tira su ${conX} con su botón, en el cuadro del duelo, y se lo come él (menos su Defensa).`;
  const texto = `${nombreDe(t)} salió despedido y chocó contra ${contra ? nombreDe(contra) : 'algo sólido (un pilar, una pared)'}. ${cuenta}`;
  mesaLinea(`💥 ${texto}`, 'recordatorio');
  momentoAbrir({tipo: 'colision', icono: '💥', titulo: `Choque: ${nombreDe(t)}${contra ? ' contra ' + nombreDe(contra) : ''}`, resultado: texto, estado: 'listo',
    datos: {paraUids: uids, aviso: true, boton: 'Entendido', pasos: [{titulo: 'Daño de colisión', texto}]}});
  const pares = colisionPares(t, contra).map(([de, a]) => ({de, a, idDe: idDeToken(de), idA: idDeToken(a)}));
  (async () => {
    for(const p of pares){
      const formula = Combatiente.colisionFormula(trampaValorStat(p.de, 'con'), veces);
      const yo = p.idDe && typeof yoDeToken === 'function' ? yoDeToken(p.idDe) : null;
      if(!formula || !yo || !p.idA || p.de.oculto || p.a.oculto || typeof danoDuelo !== 'function'){
        mesaLinea(`💥 Choque: ${nombreDe(p.a)} recibe la ${conX} de ${nombreDe(p.de)} menos su Defensa — ✋ resolvelo a mano`, 'recordatorio');
        continue;
      }
      await contiendaPausa();
      await danoDuelo({yo, deTokenId: p.idDe, aTokenId: p.idA, nombre: `💥 Choque: ${conX} de ${nombreDe(p.de)}`, formula, fisico: true, esperar: true});
    }
  })().catch(err => console.error('No se pudo abrir el daño de colisión:', err));
  return `daño de colisión en el cuadro del duelo (${conX}${contra ? ', cada uno la suya contra el otro' : ''})`;
}
/* 📌 Clavar a la pared (2026-10-26, dueño, el Rango: «si en alguno de esos casilleros hay un objeto sólido, se choca contra el mismo y queda inmovilizado
   por tres turnos. Puede tirar fuerza contra; la dificultad va a ser la tirada de probabilidad de golpe»): si el empujón se frena contra algo sólido (un
   Sólido, la colisión del mapa o una pared dibujada; no contra otro token), además del daño de colisión de siempre queda Inmovilizado `clava.turnos`, y se
   suelta al empezar su turno con Fuerza contra el PdG con que le pegaron (el `soltar` de la Red). */
async function dueloClavar(d, clava){
  const dif = Math.max(1, Math.round(num(d.pdg && d.pdg.total)) || 1), turnos = Math.max(1, Math.round(num(clava.turnos)) || 3);
  const r = await dueloAplicarEfectoBase(d, {nombre: 'Inmovilizado', spec: {nombre: 'Inmovilizado', turnos, soltar: {stat: 'fue', etq: 'Fuerza', dif, alEmpezar: true, ayuda: true}}});
  const texto = `📌 ${d.defensor.nombre} quedó clavado: Inmovilizado ${turnos} turnos. Al empezar su turno se suelta con Fuerza contra ${dif} (el PdG con que le pegaron).`;
  try{ mesaLinea(texto, 'recordatorio'); }catch(err){}
  return r && r.manual ? `${texto} (aplicalo a mano)` : texto;
}
/* 🐏 Al chocar (2026-12-14, el Carnero de risco, Contra la roca; dueño: «en la colisión dejan pajaritos un turno al que choca»): si el empujón se frena
   contra algo (un Sólido, una pared, el borde u otro token), además del daño de colisión, el empujado queda con ese estado. */
async function dueloAlChocar(d, ac){
  const r = await dueloAplicarEfectoBase(d, {nombre: ac.nombre, turnos: ac.turnos || 1});
  const texto = `💫 ${d.defensor.nombre} se dio contra eso: ${ac.nombre} ${ac.turnos || 1} turno${(ac.turnos || 1) === 1 ? '' : 's'}.`;
  try{ mesaLinea(texto, 'recordatorio'); }catch(err){}
  return r && r.manual ? `${texto} (aplicalo a mano)` : texto;
}
async function dueloEmpujar(d, n, clava, alChocar){
  const t = tokens.get(d.defensor.tokenId), ta = d.atacante && tokens.get(d.atacante.tokenId);
  if(!t) return {manual: true, nota: 'el token ya no está: empujalo a mano'};
  if(!ta) return {manual: true, nota: `empujalo ${n} casillas a mano`};
  const nom = nombreDe(t), titulo = `${d.hab ? d.hab.nombre : 'Empujón'}: empuja a ${nom}`;
  const im = chanceDe(t, 'inamovible');
  if(im && await inamovibleSale(t, im, titulo)) return {nota: 'Inamovible: no se movió'};   // el cartel con el d6 (js/21; antes era en silencio)
  let c = {col: t.col, fila: t.fila}, pasos = 0;
  const ocupada = x => elementoSolidoEn(x.col, x.fila) || [...tokens.values()].some(y => y !== t && y.col === x.col && y.fila === x.fila);
  const pared = (a, b) => typeof paredCorta === 'function' && paredCorta(a, b);   // una pared dibujada también lo frena (2026-10-26, Clavar a la pared)
  // 📌 En línea recta, lejos del tirador (2026-11-03, probando Clavar a la pared en el mapa): antes elegía cualquier casilla más lejana libre, así que
  // rodeaba la pared o el token que tenía atrás y casi nunca chocaba. Ahora sigue la dirección tirador → empujado: en cada paso, la casilla vecina
  // mejor alineada con esa dirección (si hay dos igual de alineadas, la que esté libre); si esa está tapada (un Sólido, una pared, un token), choca ahí.
  const p0 = hexCentro(ta.col, ta.fila), p1 = hexCentro(t.col, t.fila);
  let dx = p1.x - p0.x, dy = p1.y - p0.y; { const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; }
  const alin = (a, v) => { const pa = hexCentro(a.col, a.fila), pv = hexCentro(v.col, v.fila); const ex = pv.x - pa.x, ey = pv.y - pa.y, l = Math.hypot(ex, ey) || 1; return (ex * dx + ey * dy) / l; };
  const adelante = x => { const vs = vecinosDeCasilla(x).filter(v => distanciaHex(v, ta) > distanciaHex(x, ta)).map(v => ({v, s: alin(x, v)})).sort((p, q) => q.s - p.s);
    return vs.length ? vs.filter(o => o.s >= vs[0].s - 0.02).map(o => o.v) : []; };
  for(let i = 0; i < n; i++){
    const sig = adelante(c).find(v => !ocupada(v) && !pared(c, v));
    if(!sig) break;
    c = sig; pasos++;
  }
  // Contra qué chocó (2026-10-08, dueño: el aviso del daño de colisión, a todos los involucrados): el token que tapa el paso o algo sólido.
  const contraQue = () => { const sig = adelante(c); return [...tokens.values()].find(y => y !== t && sig.some(v => v.col === y.col && v.fila === y.fila)) || null; };
  if(!pasos){ const contra = contraQue(); momentoAbrir({tipo: 'empujon', icono: '💨', titulo, resultado: `No hay lugar para empujarlo: choca${contra ? ` contra ${nombreDe(contra)}` : ''} y queda donde está.`, estado: 'listo'}); const cl = await avisoColision(t, contra, n); const cv = clava && !contra ? await dueloClavar(d, clava) : ''; const ch = alChocar ? await dueloAlChocar(d, alChocar) : ''; return {nota: `chocó sin moverse${ch ? ' · ' + ch : ''}${cl ? ' · ' + cl : ''}${cv ? ' · ' + cv : ''}`}; }
  try{ await coleccionTokens().doc(d.defensor.tokenId).update({col: c.col, fila: c.fila, ruta: firebase.firestore.FieldValue.delete()}); }
  catch(err){ console.error('No se pudo empujar:', err); return {manual: true, nota: `empujalo ${pasos} casillas a mano`}; }
  // Si chocó antes de recorrer todo (un Sólido, un token o el borde): el daño de colisión (P178, 2026-10-21: Constitución por casillero que le faltó).
  const contra = pasos < n ? contraQue() : null;
  const choco = pasos < n ? ` Chocó contra ${contra ? nombreDe(contra) : 'algo sólido'}.` : '';
  const cl = pasos < n ? await avisoColision(t, contra, n - pasos) : '';
  const cv = clava && pasos < n && !contra ? await dueloClavar(d, clava) : '';   // 📌 contra algo sólido: clavado
  const ch = alChocar && pasos < n ? await dueloAlChocar(d, alChocar) : '';   // 🐏 contra algo o alguien: el estado (Contra la roca)
  momentoAbrir({tipo: 'empujon', icono: '💨', titulo, resultado: `Sale despedido ${pasos} casillero${pasos === 1 ? '' : 's'} lejos de ${d.atacante.nombre || 'quien lo tiró'}.${choco}${cv ? ' ' + cv.replace(/^📌 /, '') : ''}${ch ? ' ' + ch.replace(/^💫 /, '') : ''}`, estado: 'listo'});
  return {nota: `lo empujó ${pasos} casillero${pasos === 1 ? '' : 's'}${choco ? ` y chocó${cl ? ': ' + cl : ''}` : ''}${cv ? ' · ' + cv : ''}${ch ? ' · ' + ch : ''}`};
}
// El viento que despeja (2026-10-08, vendaval): borra la niebla y el fuego (terreno incendiado o zona de fuego) que tocan esas casillas.
// (dueño, 2026-10-08): despeja SOLO las casillas que toca — una niebla o un fuego de varias casillas pierde esas y el resto queda (pasa a forma
// libre); si no le queda ninguna, se borra. Lo puede hacer cualquiera (reglas: «El viento que despeja»).
async function despejarEn(celdas, nombre){
  // 💨 (2026-11-01, dueño: «el viento disipa gases y nubes… si cubre media nube, que cambie la forma y borre solamente esos casilleros»):
  // además de la niebla y el fuego, las zonas de gas o nube (todo lo que se dibuja como nube, `nubeColor` de js/50: tóxica, humo, talco,
  // miasma, gas, vapor, esporas, niebla/bruma como zona). Mismo recorte: la zona sigue con las casillas que le quedan (forma libre).
  if(typeof nubeVientoEn === 'function') nubeVientoEn(celdas, nombre);   // 🦟 el viento en el centro de una Nube de mosquitos la dispersa; en los bordes, nada (js/152)
  const tareas = [];
  const queEs = el => el.niebla ? 'niebla' : (el.fuego || (el.zona && /fuego/i.test(el.zonaDanoTipo || ''))) ? 'fuego'
    : String(el.zonaNombre || 'nube').trim().toLowerCase() || 'nube';
  elementos.forEach((el, id) => {
    const fuego = el.fuego || (el.zona && /fuego/i.test(el.zonaDanoTipo || ''));
    const nube = !!(el.zona && typeof nubeColor === 'function' && nubeColor(el));
    if(!el.niebla && !fuego && !nube) return;
    const todas = celdasDeElemento(el);
    const quedan = todas.filter(c => !celdas.has(nbPack(c.col, c.fila)));
    if(quedan.length < todas.length) tareas.push({id, quedan, origen: el.origen, sacadas: todas.length - quedan.length, que: queEs(el)});
  });
  if(!tareas.length) return;
  let ok = 0;
  const hechas = new Map();   // qué → casillas
  for(const t of tareas){
    try{
      const ref = coleccionElementos().doc(t.id);
      const c0 = hexACubo(t.origen);
      const nuevas = {tipo: 'libre', rotacion: 0, celdas: t.quedan.flatMap(c => { const k = hexACubo(c); return [k.q - c0.q, k.r - c0.r]; })};
      try{
        if(!t.quedan.length) await ref.delete();
        else await ref.update(nuevas);
      }catch(err){
        // Sin las reglas nuevas pegadas («El viento que despeja» con zonas, 2026-11-01) el recorte de una nube lo rechaza Firestore; el GM (o
        // quien la puso) igual puede: la vuelve a crear con las casillas que quedan y borra la vieja.
        if(err.code !== 'permission-denied' || !(soyGM || (elementos.get(t.id) || {}).duenoUid === fbUsuario.uid)) throw err;
        if(t.quedan.length){ const raw = (await ref.get()).data(); if(raw) await coleccionElementos().add({...raw, ...nuevas, duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp()}); }
        await ref.delete();
      }
      ok++; hechas.set(t.que, (hechas.get(t.que) || 0) + t.sacadas);
    }catch(err){ console.error('No se pudo despejar:', err); }
  }
  const quien = nombre || 'El viento';
  const txt = [...hechas].map(([q, n]) => `${n} casilla${n === 1 ? '' : 's'} de ${q}`).join(', ');
  if(ok){
    toast(`💨 ${quien} despejó ${txt}${ok < tareas.length ? ' — lo demás, a mano (faltan pegar las reglas)' : ''}`);
    try{ mesaLinea(`💨 ${quien} despejó ${txt}`, 'recordatorio'); }catch(err){}
  }else toast(`💨 ${quien}: no pudo despejar la nube — a mano (faltan pegar las reglas)`);
}
/* 🚫 La Anulación (2026-11-01, dueño: el «Dispel Magic»; los estados van por el duelo, `anula`): lo mágico que cae en el área, de los rivales:
   - (2026-11-02: UNA zona, la que elige quien la usa, con tirada contra su creador; ver anulaZona) zonas (una luz —`zonaLuz`— o una zona que dejó alguien —`zonaCasteadorRef`—; antes: no las nubes ni el fuego, que son físicos: eso es del
     viento): pierden las casillas que caen adentro, como el viento (forma libre; sin ninguna, se borra);
   - trampas mágicas (`magica` en su trampaEstado: glifos, runas, portales) y los portales del Mago (`portal`): se van del mapa;
   - el Ojo de Kicillof (una invocación etérea, lo único que lo afecta): se cierra.
   Lo propio del que la usa no se toca (las zonas y trampas de su bando, sus invocaciones). Lo que las reglas no dejan tocar (zonas o portales
   ajenos, sin pegar las reglas nuevas), queda a mano con aviso. */
// 🚫 Quién creó una zona (colocadorDe, js/07) con su nombre y su Res.Mt (2026-11-02, dueño: la Anulación se resiste con la Res.Mt; el campo se sigue llamando resEsp) (null si esta pantalla no la ve: un creep, si no es el GM).
function anulaCreador(el){
  const c = colocadorDe(el);
  if(!c || !c.ref) return null;
  if(c.tipo === 'creep'){
    const sc = soyGM && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(c.ref) : null, pub = creepsPub.get(c.ref) || {};
    return {tipo: 'creep', ref: c.ref, nombre: (sc && sc.nombre) || pub.nombre || 'un creep', resEsp: sc ? CreepCalculo.statValor(sc, 'resm') : null};
  }
  const f = fichasPub.get(String(c.ref).split(SEP_INVOCACION)[0]);
  return {tipo: 'pj', ref: c.ref, nombre: (f && f.nombre) || 'un personaje', resEsp: num(((f || {}).resumen || {}).resm)};
}
/* 🎲 La Anulación en el cuadro del duelo de siempre (dueño, 2026-11-10, tanda 1 de docs/auditoria-tiradas.md: «las tiradas las hace el usuario
   involucrado»): el Ef.Esp de quien la usa (su botón) contra la Res.Mt de quien sostiene lo mágico (su botón; el GM por un creep o por el ausente).
   Empate: gana quien la sostiene (`empatePierde`). `aTokenId`: el token de quien la sostiene. → {gana, ta, tr} · {aMano} si no se resolvió. */
async function anulaContienda(yo, aTokenId, efEsp, nombre, que, quien){
  if(typeof contiendaDuelo !== 'function' || !yo || !aTokenId) return {aMano: true};
  const mio = [...tokens.entries()].find(([, t]) => String(t.fichaId) === String(yo.ref || '') && (t.tipo === 'creep') === (yo.tipo === 'creep'));
  const vE = Math.max(0, Math.round(num(efEsp))), fp = formulaParaValor(vE), f = typeof fp === 'string' ? fp : String((fp && fp.formula) || vE);
  const c = await contiendaDuelo({yo: {ref: String(yo.ref || ''), tipo: yo.tipo, nombre: String(yo.nombre || nombre).slice(0, 40), uid: (mio && mio[1].duenoUid) || yo.uid || fbUsuario.uid},
    deTokenId: mio ? mio[0] : '', aTokenId, esperar: true, hab: {
      nombre: `${nombre}: ${que}`.slice(0, 60), objetivo: 'enemigo',
      detalle: `${nombre} contra ${que}: el Ef.Esp de quien la usa contra la Res.Mt de ${quien} (empate: lo sostiene). Si no lo sostiene, se anula.`,
      tira: {formula: f, etq: 'Ef.Esp'}, contra: [{modo: 'resm', stat: 'resm', etq: 'Res.Mt'}], dano: null, empatePierde: true, efectos: []}});
  if(!c.gana) return {aMano: true};
  return {gana: c.gana, ta: c.d && c.d.pdg ? num(c.d.pdg.total) : null, tr: c.d && c.d.eva ? num(c.d.eva.total) : null};
}
const anulaTokenDe = (ref, tipo) => { for(const [id, t] of tokens) if(String(t.fichaId) === String(ref) && (t.tipo === 'creep') === (tipo === 'creep')) return id; return ''; };
// La tirada contra quien creó la zona y el recorte. `ta` (opcional): la tirada de Ef.Esp ya hecha (cuando la termina la pantalla del GM; los momentos
// `anula-zona` de antes). `yo` (2026-11-10): quien la usa, para la contienda en el cuadro del duelo.
async function anulaZona(id, el, celdas, efEsp, nombre, ta0, entera, yo){
  const nomZ = el.zonaNombre || el.nombre || 'una zona', c = anulaCreador(el);
  let tirada = '';
  if(c && ta0 === undefined){
    const tc = anulaTokenDe(c.ref, c.tipo);
    if(!tc || !yo) return {aMano: `${nomZ} (tirá el Ef.Esp contra la Res.Mt de ${c.nombre}: no está en el mapa)`};
    const k = await anulaContienda(yo, tc, efEsp, nombre, nomZ, c.nombre);
    if(k.aMano) return {aMano: `${nomZ} (el Ef.Esp contra la Res.Mt de ${c.nombre}: resolvelo a mano)`};
    const cuenta = k.ta !== null && k.tr !== null ? ` (Ef.Esp ${k.ta} contra la Res.Mt ${k.tr} de ${c.nombre})` : '';
    if(k.gana !== 'atacante'){ mesaLinea(`🚫 ${nombre}: ${c.nombre} sostiene ${nomZ}${cuenta}`, 'recordatorio'); return {}; }
    tirada = cuenta;
  }else if(c){
    const ta = ta0 !== undefined ? num(ta0) : ((Combatiente.tirarStat(efEsp, [], 'dmgesp') || {}).total || 0);
    if(c.resEsp === null){
      const mid = await momentoAbrir({tipo: 'anula-zona', icono: '🚫', titulo: `${nombre} contra ${nomZ}`, estado: 'esperando',
        datos: {elId: id, celdas: [...celdas], ta, nombre, ...(entera ? {entera: true} : {})}});
      if(mid) mesaLinea(`🚫 ${nombre} contra ${nomZ}: tira contra ${c.nombre} (lo resuelve la pantalla del GM)`, 'recordatorio');
      return mid ? {} : {aMano: `${nomZ} (tirá Ef.Esp ${ta} contra la Res.Mt de ${c.nombre})`};
    }
    const tr = (Combatiente.tirarStat(c.resEsp, [], 'resm') || {}).total || 0;
    if(ta <= tr){ mesaLinea(`🚫 ${nombre}: ${c.nombre} sostiene ${nomZ} (Res.Mt ${tr} contra Ef.Esp ${ta})`, 'recordatorio'); return {}; }
    tirada = ` (Ef.Esp ${ta} contra la Res.Mt ${tr} de ${c.nombre})`;
  }
  try{
    // dirigida: la zona entera (todas sus casillas cuentan como «adentro»)
    const n = await anulaRecortar(id, el, entera ? new Set(celdasDeElemento(el).map(c => nbPack(c.col, c.fila))) : celdas);
    return {parte: entera ? `${nomZ} entera (${n} casilla${n === 1 ? '' : 's'})${tirada}` : `${n} casilla${n === 1 ? '' : 's'} de ${nomZ}${tirada}`};
  }catch(err){ console.error('Anulación: no se pudo recortar la zona', err); return {aMano: `${nomZ}${tirada}: sacale a mano las casillas del área`}; }
}
// Saca de la zona las casillas del área (como el viento, despejarEn); sin ninguna, se borra. → cuántas sacó.
async function anulaRecortar(id, el, celdas){
  const ref = coleccionElementos().doc(id);
  const todas = celdasDeElemento(el), quedan = todas.filter(c => !celdas.has(nbPack(c.col, c.fila)));
  const c0 = hexACubo(el.origen), nuevas = {tipo: 'libre', rotacion: 0, celdas: quedan.flatMap(c => { const k = hexACubo(c); return [k.q - c0.q, k.r - c0.r]; })};
  try{ if(!quedan.length) await ref.delete(); else await ref.update(nuevas); }
  catch(err){
    // Sin las reglas nuevas pegadas (esZonaMagica / esNube) Firestore no deja recortar una zona ajena; el GM (o quien la puso) igual puede:
    // la vuelve a crear con las casillas que quedan y borra la vieja (como el viento).
    if(err.code !== 'permission-denied' || !(soyGM || (elementos.get(id) || {}).duenoUid === fbUsuario.uid)) throw err;
    if(quedan.length){ const raw = (await ref.get()).data(); if(raw) await coleccionElementos().add({...raw, ...nuevas, duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp()}); }
    await ref.delete();
  }
  return todas.length - quedan.length;
}
// El momento `anula-zona` (js/16): la pantalla del GM tira la Res.Mt del creep que creó la zona y recorta. Una sola vez.
const anulaZonaHechos = new Set();
async function anulaZonaMomento(id, d){
  if(!soyGM || !d || d.estado !== 'esperando' || anulaZonaHechos.has(id)) return;
  anulaZonaHechos.add(id);
  let mia = false;
  try{
    await fbDb.runTransaction(async tx => {
      const ref = coleccionMomentos().doc(id), doc = await tx.get(ref);
      mia = doc.exists && doc.data().estado === 'esperando';
      if(mia) tx.update(ref, {estado: 'listo', resultado: 'resuelto por el GM'});
    });
  }catch(err){ console.error('Anulación: no se pudo tomar el momento', err); return; }
  if(!mia) return;
  const x = d.datos || {}, el = elementos.get(x.elId);
  if(!el){ mesaLinea(`🚫 ${x.nombre || 'La Anulación'}: la zona ya no estaba`, 'recordatorio'); return; }
  const r = await anulaZona(x.elId, el, new Set((x.celdas || []).map(Number)), 0, x.nombre || 'La Anulación', x.ta, !!x.entera);
  if(r.parte) mesaLinea(`🚫 ${x.nombre || 'La Anulación'} anuló ${r.parte}`, 'recordatorio');
  if(r.aMano) toast(`🚫 ${x.nombre || 'La Anulación'}: a mano — ${r.aMano}`);
}
async function anularEn(celdas, yo, hab, rivales){
  const nombre = (hab && hab.nombre) || 'La Anulación', partes = [], aMano = [];
  const esDelBando = el => yo.tipo === 'creep' ? trampaEsDelGM(el) : !trampaEsDelGM(el);   // (js/07: manda quién la puso)
  const tocaArea = el => celdasDeElemento(el).some(c => celdas.has(nbPack(c.col, c.fila)));
  const tareas = [], zonasCand = [];
  // 🎯 Dirigida (2026-11-02, dueño: la habilidad y la varita, a un solo blanco): si en la casilla hay un rival (personaje, creep, invocación, el Ojo
  // de Kicillof), va contra él (el estado lo saca el duelo; la invocación y el Ojo, más abajo) y no toca las zonas; si no, contra una zona de esa
  // casilla, ENTERA. En área (el pergamino): todo lo del área y, de las zonas, solo las casillas de adentro.
  const dirigida = !!(hab && hab.anulaDirigida);
  const blancoToken = dirigida && (rivales || []).some(t => celdas.has(nbPack(t.col, t.fila)));
  elementos.forEach((el, id) => {
    if(blancoToken) return;
    if(!tocaArea(el) || esDelBando(el)) return;
    if(el.trampa && trampaEsMagica(el)) tareas.push({id, tipo: 'trampa', el});
    else if(el.portal && !el.townPortal) tareas.push({id, tipo: 'portal', el});
    // 🚫 Zonas (2026-11-02, dueño): cualquiera que dejó alguien (mágica, nube o gas, el fuego de un hechizo) o una luz; no la que no tiene creador
    // (terreno puesto a mano, el fuego del mapa, una nube que puso el GM como terreno).
    else if(el.zona && (colocadorDe(el) || el.zonaLuz)) zonasCand.push({id, el});
  });
  let zonas = 0, casillas = 0, trampas = 0, portales = 0;
  for(const t of tareas){
    const ref = coleccionElementos().doc(t.id), nom = t.el.nombre || (t.tipo === 'trampa' ? 'una trampa' : 'un portal');
    try{ await ref.delete(); if(t.tipo === 'trampa') trampas++; else portales++; }
    catch(err){ console.error('Anulación: no se pudo', t.tipo, err); aMano.push(nom); }
  }
  // el mismo Ef.Esp que tira el duelo (anulaValor, de la Ejecución); si no vino, el de su ficha o su creep
  const efEsp = Number.isFinite(Number(hab && hab.anulaValor)) && hab.anulaValor !== undefined ? num(hab.anulaValor) : yo.tipo === 'creep' ? (() => { const sc = typeof creepPrivadoDe === 'function' ? creepPrivadoDe(yo.ref) : null; return sc ? CreepCalculo.statValor(sc, 'dmgesp') : 0; })()
    : num((((fichasPub.get(String(yo.ref || '').split(SEP_INVOCACION)[0]) || {}).resumen) || {}).dmgesp);
  // 🚫 Una sola zona (2026-11-02, dueño: «si hay más de una zona en el área a la vez, hay que elegir contra cuál se tira»): la elige quien la usa; la
  // tirada es su Ef.Esp contra la Res.Mt de quien creó la zona (empate: gana el creador, como en las invocaciones); si gana, la zona pierde las casillas
  // que caen adentro (como el viento). Sin creador identificable (una luz suelta), sin tirada. Si el creador es un creep y esta pantalla no ve su
  // Res.Mt (un jugador), lo resuelve la pantalla del GM (momento `anula-zona`, js/16).
  if(zonasCand.length){
    const enArea = el => celdasDeElemento(el).filter(c => celdas.has(nbPack(c.col, c.fila))).length;
    // 🚫 Todas (2026-12-13, dueño, la Anulación del Debuffer de jugador: «todo lo afectado que cumpla con las características se anula»): una tirada por zona.
    if(hab && hab.anulaTodas){
      for(const z of zonasCand){
        const r = await anulaZona(z.id, z.el, celdas, efEsp, nombre, undefined, dirigida, yo);
        if(r.parte) partes.push(r.parte);
        if(r.aMano) aMano.push(r.aMano);
      }
    }
    let elegida = hab && hab.anulaTodas ? null : zonasCand[0];
    if(!(hab && hab.anulaTodas) && zonasCand.length > 1){
      const id = await Confirmar.elegir(`${nombre}: hay más de una zona en el área. ¿Contra cuál se tira?`, {titulo: 'Anulación', icono: '🚫', no: 'Ninguna',
        opciones: zonasCand.map(z => { const c = anulaCreador(z.el); return {valor: z.id, texto: z.el.zonaNombre || z.el.nombre || 'Zona', detalle: `${enArea(z.el)} casilla${enArea(z.el) === 1 ? '' : 's'} en el área · ${c ? 'la creó ' + c.nombre : 'sin creador'}`}; })});
      elegida = id ? zonasCand.find(z => z.id === id) : null;
    }
    if(elegida){
      const r = await anulaZona(elegida.id, elegida.el, celdas, efEsp, nombre, undefined, dirigida, yo);
      if(r.parte) partes.push(r.parte);
      if(r.aMano) aMano.push(r.aMano);
    }
  }
  if(trampas) partes.push(`${trampas} trampa${trampas === 1 ? '' : 's'} mágica${trampas === 1 ? '' : 's'}`);
  if(portales) partes.push(`${portales} portal${portales === 1 ? '' : 'es'}`);
  // ✨ Las invocaciones de los rivales (dueño, 2026-11-01: «la tirada es contra la Res.Esp de quien controla la invocación»): el Ef.Esp de quien la usa
  // contra la Res.Mt del invocador (2026-11-02; antes Res.Esp) (su ficha); si no la resiste (empate: resiste), la invocación se va del mapa. Quedan fuera del duelo del área (js/13 lanzar).
  for(const t of (rivales || [])){
    if(etereoDe(t) || !(t.tipo === 'pj' && String(t.fichaId || '').includes(SEP_INVOCACION)) || !celdas.has(nbPack(t.col, t.fila))) continue;
    const nom = nombreDe(t), fichaDueno = String(t.fichaId).split(SEP_INVOCACION)[0], duenoF = fichasPub.get(fichaDueno);
    const quien = (duenoF && duenoF.nombre) || 'su invocador';
    // 🎲 En el cuadro del duelo (tanda 1, 2026-11-10): contra el token de su invocador (su Res.Mt). Si el invocador no está en el mapa, a mano.
    const tInv = anulaTokenDe(fichaDueno, 'pj');
    const k = tInv ? await anulaContienda(yo, tInv, efEsp, nombre, nom, quien) : {aMano: true};
    if(k.aMano){ aMano.push(`${nom} (el Ef.Esp contra la Res.Mt de ${quien}: a mano)`); continue; }
    const cuenta = k.ta !== null && k.tr !== null ? `Ef.Esp ${k.ta} contra la Res.Mt ${k.tr} de ${quien}` : `contra la Res.Mt de ${quien}`;
    if(k.gana === 'atacante'){
      try{ await coleccionTokens().doc(t.id).delete(); partes.push(`${nom} (${cuenta}: se desvanece)`); if(soyGM && typeof temporalFueraDelOrden === 'function') await temporalFueraDelOrden(t.id); }
      catch(err){ console.error('Anulación: no se pudo sacar la invocación', err); aMano.push(`${nom} (se desvanece)`); }
    }else mesaLinea(`🚫 ${nombre}: ${quien} sostiene a ${nom} (${cuenta})`, 'recordatorio');
  }
  // 👁 El Ojo de Kicillof: etéreo (no entra en el área de siempre), pero la anulación lo cierra.
  for(const t of (rivales || [])){
    if(!(etereoDe(t) && celdas.has(nbPack(t.col, t.fila)) && t.tipo === 'pj' && String(t.fichaId || '').includes(SEP_INVOCACION))) continue;
    const nom = nombreDe(t);
    try{ await coleccionTokens().doc(t.id).delete(); partes.push(`${nom} (se cerró)`); if(soyGM && typeof temporalFueraDelOrden === 'function') await temporalFueraDelOrden(t.id); }
    catch(err){ console.error('Anulación: no se pudo cerrar el ojo', err); aMano.push(nom); }
  }
  if(partes.length) mesaLinea(`🚫 ${nombre} anuló ${partes.join(', ')}`, 'recordatorio');
  if(partes.length || aMano.length) toast(`🚫 ${nombre}: ${partes.join(', ') || 'nada'}${aMano.length ? ` — a mano: ${aMano.join(', ')} (faltan pegar las reglas)` : ''}`);
}
/* ☀ El destello (2026-10-26, Luz para los suyos —desde el 2026-10-31 Destello revelador—, dueño: «un destello, ¡fum!, que sucede y no queda como área… revela los ocultos y los deja marcados
   a todos, revela las trampas y todo»): el fogonazo en todas las pantallas (el momento «estallido», con tono de luz), el estado (Marcado: saca el
   sigilo) a cada rival de adentro, sin tirada, y las trampas rivales de adentro, descubiertas para todos. El daño sigue por la cascada (sin dodge). */
async function destelloEn(h, radio, yo, hab, rivales){
  const c0 = hexACubo(h);
  const celdas = celdasFlor(Math.max(0, radio)).map(o => ({col: cuboACol(c0.q + o.dq, c0.r + o.dr), fila: cuboAFila(c0.q + o.dq, c0.r + o.dr)}));
  const enArea = new Set(celdas.map(c => nbPack(c.col, c.fila)));
  const spec = {nombre: hab.destello.nombre || 'Marcado', turnos: hab.destello.turnos || 2};
  const marcados = [], aMano = [];
  for(const t of rivales){
    const nom = nombreDe(tokens.get(t.id) || t);
    try{
      if(t.tipo === 'creep'){
        if(!soyGM){ aMano.push(nom); continue; }
        await modificarCreep(t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, spec));
      }else await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec, origen: hab.nombre || 'Destello'});
      marcados.push(nom);
    }catch(err){ console.error('El destello (estado):', err); aMano.push(nom); }
  }
  // Las trampas del otro bando (las de un jugador, si el destello es de un creep; las del GM, si es de un personaje).
  const rival = el => yo.tipo === 'creep' ? !trampaEsDelGM(el) : trampaEsDelGM(el);
  let trampas = 0;
  for(const [id, el] of [...elementos.entries()]){
    if(!el.trampa || el.disparada || el.descubierta || !rival(el) || !celdasDeElemento(el).some(c => enArea.has(nbPack(c.col, c.fila)))) continue;
    try{ await coleccionElementos().doc(id).update({descubierta: true}); trampas++; }catch(err){ console.error('El destello (trampa):', err); }
  }
  const quien = yo.nombre || 'Alguien', turnos = `${spec.turnos} turno${spec.turnos === 1 ? '' : 's'}`;
  const partes = [marcados.length ? `${marcados.join(', ')} ${marcados.length === 1 ? 'queda' : 'quedan'} ${spec.nombre} (${turnos})` : 'no había rivales adentro',
    ...(aMano.length ? [`${spec.nombre} a mano: ${aMano.join(', ')}`] : []), ...(trampas ? [`${trampas} trampa${trampas === 1 ? '' : 's'} a la vista`] : [])];
  const resultado = `Todo lo oculto adentro queda a la vista: ${partes.join(' · ')}.`;
  const explota = {clave: 'destello:' + Date.now() + ':' + Math.random().toString(36).slice(2, 6), celdas: celdas.flatMap(c => [c.col, c.fila]), tono: 'luz'};
  try{ await momentoAbrir({tipo: 'estallido', icono: '☀', titulo: `¡${hab.nombre || 'Destello'} de ${quien}!`, estado: 'listo', resultado, datos: {explota}}); }catch(err){}
  try{ mesaLinea(`☀ ${hab.nombre || 'Destello'} de ${quien}: ${resultado}`, 'recordatorio'); }catch(err){}
  if(typeof explosionEmpezar === 'function') explosionEmpezar(explota);
}
// El riesgo (2026-10-08, Varita inestable): salió el número en los dados del daño → quien la usó se hace su daño (directo, sin Defensa).
// 🎲 Tanda 2 de docs/auditoria-tiradas.md (2026-11-10): ese daño lo tira quien la usó, con su botón, en el cuadro del duelo de siempre
// (danoDuelo, js/78: un duelo sobre sí mismo que se abre directo en el daño). Sin su token en el mapa, a mano.
async function dueloRiesgo(d){
  const rg = d.hab.riesgo, quien = d.atacante.nombre || 'Quien la usó';
  // `porCada` (2026-10-08, dueño): el daño por cada dado que salió en ese número (1d4 por cada 1).
  const veces = rg.porCada ? ((d.dano && d.dano.rolls) || []).map(num).filter(x => x === num(rg.si)).length : 1;
  const formula = veces > 1 ? String(rg.dano || '1d4').replace(/^(\d*)d/, (m, k) => `${(num(k) || 1) * veces}d`) : (rg.dano || '2d4');
  const salio = `Salió ${veces > 1 ? `${veces} veces el ${rg.si}` : `un ${rg.si}`} en los dados`;
  const idA = d.atacante.tokenId, yo = idA && typeof yoDeToken === 'function' ? yoDeToken(idA) : null;
  if(!yo || typeof danoDuelo !== 'function'){
    const txt = `${salio}: ${formula} de daño directo a quien la usó. ✋ A mano (su token no está en el mapa).`;
    mesaLinea(`💥 ${d.hab.nombre}: le explota en la mano a ${quien} — ${txt}`, 'recordatorio');
    momentoAbrir({tipo: 'riesgo', icono: '💥', titulo: `${d.hab.nombre}: le explota en la mano a ${quien}`, resultado: txt, estado: 'listo'});
    return;
  }
  mesaLinea(`💥 ${d.hab.nombre}: le explota en la mano a ${quien} — ${salio}: tira ${formula} de daño directo a sí mismo en el cuadro del duelo`, 'recordatorio');
  (async () => {
    await contiendaPausa();   // que se alcance a leer el golpe de la varita
    await danoDuelo({yo: {...yo, nombre: quien}, deTokenId: idA, aTokenId: idA, nombre: `💥 ${d.hab.nombre}: se le va de las manos`, formula, tipo: 'arcano', directo: true});   // (arcano: sin resistencia elemental, como antes)
  })().catch(err => console.error('No se pudo abrir el daño del riesgo:', err));
}
async function dueloAtraer(d){
  const t = tokens.get(d.defensor.tokenId), ta = tokens.get(d.atacante.tokenId), a = d.hab.atrae;
  if(!t || !ta) return;
  const nom = nombreDe(t), titulo = `${d.hab.nombre}: ¿${nom} se resiste?`;
  // 🎲 En el cuadro del duelo de siempre (dueño, 2026-11-10; contiendaDuelo, js/78): quien la usó tira su Ef.Esp y el atraído su Fuerza, cada uno con su
  // botón (o el GM por quien no está). Empate: no lo mueve.
  const etqC = a.contra && a.contra !== 'fue' ? ((typeof ZONA_STAT_LABEL !== 'undefined' && ZONA_STAT_LABEL[a.contra]) || a.contra) : 'Fuerza';
  const cd = typeof contiendaDuelo === 'function' ? await contiendaDuelo({yo: {ref: d.atacante.ref, tipo: d.atacante.tipo, nombre: d.atacante.nombre, uid: d.atacante.uid},
    deTokenId: d.atacante.tokenId, aTokenId: d.defensor.tokenId, esperar: true, hab: {
      nombre: `${d.hab.nombre}: lo atrae`.slice(0, 60), objetivo: 'enemigo',
      detalle: `${d.atacante.nombre || 'Quien la usó'} tira de ${nom}: su Ef.Esp contra la ${etqC} de ${nom} (empate: no lo mueve). Si le gana, lo trae ${a.casillas} casillero${a.casillas === 1 ? '' : 's'} hacia ${d.atacante.nombre || 'él'}.`,
      tira: {stat: 'dmgesp', etq: 'Ef.Esp'}, contra: [{modo: a.contra || 'fue', stat: a.contra || 'fue', etq: etqC}], dano: null, empatePierde: true, efectos: []}}) : {falla: true};
  if(cd.falla || cd.tiempo || cd.aMano){ mesaLinea(`🪝 ${d.hab.nombre}: ✋ resolvé a mano si ${nom} se planta (su ${etqC} contra el Ef.Esp de ${d.atacante.nombre || 'quien la usó'})`, 'alerta-roja'); return; }
  if(cd.cancelado) return;
  const tE = cd.d && cd.d.pdg ? cd.d.pdg.total : '?', tF = cd.d && cd.d.eva ? cd.d.eva.total : '?';
  const cuenta = `${etqC} ${tF} contra Ef.Esp ${tE}`;
  if(cd.gana !== 'atacante'){ momentoAbrir({tipo: 'gancho', icono: '🪝', titulo, resultado: `${cuenta}: se planta y no lo mueve.`, estado: 'listo'}); return; }
  const im = chanceDe(t, 'inamovible');
  if(im && await inamovibleSale(t, im, `${titulo} ${cuenta}: pierde`)) return;   // el cartel con el d6 (js/21)
  let c = {col: t.col, fila: t.fila}, pasos = 0;
  const ocupada = x => elementoSolidoEn(x.col, x.fila) || [...tokens.values()].some(y => y !== t && y.col === x.col && y.fila === x.fila);
  for(let i = 0; i < a.casillas && distanciaHex(c, ta) > 1; i++){
    const sig = vecinosDeCasilla(c).filter(v => !ocupada(v) && distanciaHex(v, ta) < distanciaHex(c, ta)).sort((p, q) => distanciaHex(p, ta) - distanciaHex(q, ta))[0];
    if(!sig) break;
    c = sig; pasos++;
  }
  if(!pasos){ momentoAbrir({tipo: 'gancho', icono: '🪝', titulo, resultado: `${cuenta}: pierde, pero no hay lugar para traerlo.`, estado: 'listo'}); return; }
  await coleccionTokens().doc(d.defensor.tokenId).update({col: c.col, fila: c.fila, ruta: firebase.firestore.FieldValue.delete()});
  momentoAbrir({tipo: 'gancho', icono: '🪝', titulo, resultado: `${cuenta}: pierde — lo trae ${pasos} casillero${pasos === 1 ? '' : 's'} hacia ${d.atacante.nombre}.`, estado: 'listo'});
}

// Opciones de defensa de un creep, calculadas en el mapa del GM sin cargar las Acciones: Evasión o Parry con su arma (siempre 1 No2). null = no es un creep mío.
function dueloOpcionesLocal(d){
  const ref = d.defensor.ref;
  const motivo = m => { window.DUELO_MOTIVO = `${m} · soy GM: ${soyGM ? 'sí' : 'no'} · tipo: ${d.defensor.tipo} · ref: ${ref || '(vacía: el token no está vinculado a un creep)'} · privado: ${creepsPriv.has(ref) ? (creepsPriv.get(ref).sc ? 'cargado' : 'cargando') : 'no'} · público: ${creepsPub.has(ref) ? 'sí' : 'no'}`; return null; };
  if(d.defensor.tipo !== 'creep') return null;
  if(!soyGM) return motivo('no sos el GM');
  const sc = creepPrivadoDe(ref);
  if(!sc) return motivo('no encuentro los datos de ese creep');
  window.DUELO_MOTIVO = '';
  // Con las Acciones nuevas cargadas, las mismas opciones que GM Tools (comun/creep-duelo.js: con los dados que tiraría, su 🔍 y la Evasión contra
  // oportunidad / contraataque, 2026-10-04); si no, la versión corta de abajo.
  const hk = typeof acHooksDuelo === 'function' ? acHooksDuelo(d.defensor) : null;
  if(d.hab) return Duelo.conVistas(d, Duelo.opcionesHab(d, hk || {puedeParry: () => !!defensaCreepMapa(sc) && !Combatiente.expuesto(sc.estados)}), hk);   // habilidad dirigida: lo que puede tirar el creep contra ella
  if(hk && hk.opcionesDefensa){ const o = hk.opcionesDefensa(d) || []; return Duelo.conVistas(d, Combatiente.nombresContraDisparo(Combatiente.sinParryDelAtaque(o, d), d), hk); }   // 🚫 sin Parry: apagado, con el motivo; 🏹 contra un proyectil, «Esquivar (Agilidad)» y «Poner escudo»
  // Parry solo con un arma de verdad o un escudo (regla del dueño, 2026-09-30, comun/combatiente.js; la misma que GM Tools).
  const def = defensaCreepMapa(sc), c = Combatiente.costoParry();
  if(Combatiente.stuneado(sc.estados)) return [{modo: 'evasion', etiqueta: '🏃 Evasión · Stun: 1'}];   // Stun (2026-10-06)
  const ops = [{modo: 'evasion', etiqueta: '🏃 Evasión'}];
  if(def) CreepCalculo.defensas(sc).forEach(def => ops.push({modo: 'parry', itemId: def.id || def.nombre, itemNombre: def.nombre, escudo: def.nombre !== Combatiente.armaEnMano(sc).nombre, natural: def.nombre === Combatiente.armaEnMano(sc).nombre ? Combatiente.armaEnMano(sc).natural : !!def.natural, etiqueta: `${def.nombre === Combatiente.armaEnMano(sc).nombre ? '🗡' : '🛡'} Parry · ${def.nombre}`, costo: c, reglaNo2: Combatiente.defensaSinNo2(sc.nitros, c) ? {nombre: sc.nombre, nitros: num(sc.nitros), accion: 'Parry'} : null}));   // 🛡 una por arma y por escudo (2026-11-03);   // sin No2: queda en negativo (2026-10-06), no si ya lo estaba (2026-10-23)
  return Combatiente.nombresContraDisparo(Combatiente.sinReaccionesNo2(Combatiente.sinParryDelAtaque(ops, d), sc.estados), d);   // Takle y otros ataques que no se pueden parrear; Expuesto (Degollar): el Parry, apagado
}
// ⚡ Flash de un creep (P135): si no tiene ninguno que sirva para esta tirada, el mapa contesta solo ([]) y no hace falta
// cargar GM Tools; si tiene, contesta GM Tools (que es quien lo cobra: cooldown). null = que pregunte.
function dueloFlashLocal(d, campo, lado){
  if(!soyGM) return [];
  const sc = creepPrivadoDe(lado.ref);
  if(!sc) return null;
  return (sc.habilidades || []).some(h => Combatiente.flashPara(h.duelo, campo)) ? null : [];
}
function defensaCreepMapa(sc){ return CreepCalculo.defensa(sc); }   // con qué para (comun/creep-calculo.js)

// Pone el estado de un efecto del golpe sobre el defensor (solo corre en el mapa del GM). Creep: se escribe su estado; personaje: le llega a su ficha (mismo
// mecanismo que las trampas y las habilidades de creep); invocación o sin estado automático: a mano.
// Cura de una habilidad sobre el token del objetivo (creep: su HP; personaje: su ficha, como el daño), sin pasar del máximo.
/* 🍖 El Anillo del hambre (maldito, dueño 2026-12-08): cada golpe que da quien lo lleva lo cura `hambre` (sin pasar su máximo), y queda anotado
   (`hambrePaso`) que en este turno pegó: si termina su turno sin pegar, pierde esa vida (comun/ficha-mantenimiento.js, hambre). Solo personajes. */
async function dueloHambre(d){
  const t = d && d.atacante && tokens.get(d.atacante.tokenId);
  if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) return null;
  const n = typeof talismanDe === 'function' ? talismanDe(t, 'hambre') : 0;
  if(!(n > 0)) return null;
  const base = fbDb.doc(fbRutaCampana(`fichas/${t.fichaId}`));
  const parteRef = base.collection('partes').doc('general');
  const ts = firebase.firestore.FieldValue.serverTimestamp();
  const paso = typeof iniciativa !== 'undefined' && iniciativa ? iniciativa.paso : undefined;
  const r = await fbDb.runTransaction(async tx => {
    const [parte, ficha] = await Promise.all([tx.get(parteRef), tx.get(base)]);
    if(!parte.exists || !ficha.exists) return null;
    const datos = JSON.parse(parte.data().json || '{}'), rs = ficha.data().resumen || {};
    const previo = num(datos.hp), tope = num(rs.hpMax) > 0 ? num(rs.hpMax) : previo;
    const cura = previo > 0 && !Combatiente.sinCura(rs.estados) ? Math.max(0, Math.min(tope, previo + n) - previo) : 0;
    datos.hp = previo + cura;
    if(paso !== undefined) datos.hambrePaso = paso;
    tx.set(parteRef, {json: JSON.stringify(datos), actualizado: ts});
    if(cura) tx.update(base, {actualizado: ts, 'resumen.hp': datos.hp});
    return {previo, nuevo: datos.hp, cura};
  });
  if(r && r.cura > 0){
    try{ mesaLinea(`🍖 Anillo del hambre: ${d.atacante.nombre} se cura ${r.cura} al pegar (${fmt(r.previo)} → ${fmt(r.nuevo)})`); }catch(e){}
    if(typeof curaBurbujas === 'function') try{ curaBurbujas([[d.atacante.tokenId]]); }catch(e){}
  }
  return r;
}
async function dueloCurar(t, n, o){
  n = Math.max(0, Math.round(num(n)));
  const desb = !!(o && o.desborda);   // 🕊 Cura desbordante (P486): lo que pasa del máximo, Vida extra (como el Relicario de sangre)
  if(t.tipo === 'pj' && String(t.fichaId).includes(SEP_INVOCACION)) return dueloCurarInv(t, n);
  if(t.tipo === 'creep'){
    const res = await modificarCreep(t.fichaId, sc => { const previo = num(sc.hp); const robo = Combatiente.curaRobada(previo, n, sc.estados); if(robo) return {previo, nuevo: previo, robo}; const tope = num(sc.hpMax) > 0 ? num(sc.hpMax) : previo + n; const sin = n > 0 && previo > 0 && Combatiente.sinCura(sc.estados); const entra = Combatiente.curaQueEntra(previo, n, sc.estados); sc.hp = Math.max(0, Math.min(tope, previo + entra));
      // 🩸 el Relicario de sangre (2026-10-27): lo que pasa del máximo, Vida extra hasta el fin del combate (+50 % como mucho)
      const veR = entra > 0 && num(sc.hpMax) > 0 && (CreepCalculo.talisman(sc, 'relicario') > 0 || desb) && previo + entra - tope > 0 ? Combatiente.vidaExtraEntra(sc.estados, previo + entra - tope, tope) : null;   // ❤ con el tope común (P354)
      const exc = veR ? veR.suma : 0;
      if(exc > 0) sc.estados = Combatiente.sumarVidaExtra(sc.estados, exc, {finCombate: true, fuente: ((sc.equipo || []).find(i => i && num(i.relicario) > 0) || {}).nombre || (desb ? (o.fuente || 'Cura desbordante') : 'Relicario de sangre')});   // ❤ una sola Vida extra (2026-11-03), con su origen (2026-11-26)
      return {previo, nuevo: sc.hp, sin, seca: entra < 0, exc, veTope: Combatiente.vidaExtraTopeTxt(veR, {su: true})}; });
    if(res.robo) return curaRobadaMapa(res, nombreDe(t));
    return {previo: res.previo, nuevo: res.nuevo, ...(res.exc ? {excedente: res.exc} : {}), ...(res.veTope ? {veTope: res.veTope} : {}), ...(n > 0 && res.previo <= 0 ? {caido: true} : {}), ...(res.sin ? {sinCura: true} : {}), ...(res.seca ? {seca: true} : {})};
  }
  const base = fbDb.doc(fbRutaCampana(`fichas/${t.fichaId}`));
  const parteRef = base.collection('partes').doc('general');
  const ts = firebase.firestore.FieldValue.serverTimestamp();
  return fbDb.runTransaction(async tx => {
    const [parte, ficha] = await Promise.all([tx.get(parteRef), tx.get(base)]);
    if(!parte.exists || !ficha.exists) throw new Error('La ficha todavía no se guardó en la mesa');
    const datos = JSON.parse(parte.data().json || '{}');
    const rs = ficha.data().resumen || {};
    const previo = num(datos.hp), tope = num(rs.hpMax) > 0 ? num(rs.hpMax) : previo + n;
    if(n > 0 && previo <= 0) return {previo, nuevo: previo, caido: true};   // una cura no levanta a un caído (Combatiente.curaQueEntra)
    const seca = n > 0 && Combatiente.curaQueEntra(previo, n, rs.estados) < 0;   // 🏜 la Sequía: la cura le saca vida (2026-12-09)
    if(n > 0 && !seca && Combatiente.sinCura(rs.estados)) return {previo, nuevo: previo, sinCura: true};   // 🌑 Herida sombría (2026-10-26)
    const robo = seca ? null : Combatiente.curaRobada(previo, n, rs.estados);   // 🪱 la Sanguijuela se la lleva (2026-11-03)
    if(robo) return {previo, nuevo: previo, robo};
    datos.hp = seca ? Math.max(0, previo + Combatiente.curaQueEntra(previo, n, rs.estados)) : Math.min(tope, previo + n);
    tx.set(parteRef, {json: JSON.stringify(datos), actualizado: ts});
    tx.update(base, {actualizado: ts, 'resumen.hp': datos.hp});
    // 🩸 el Relicario de sangre (2026-10-27): lo que pasa del máximo queda como Vida extra hasta el fin del combate (+50 % como mucho).
    const veR = !seca && (num(rs.relicario) > 0 || desb) && num(rs.hpMax) > 0 && previo + n - tope > 0 ? Combatiente.vidaExtraEntra(rs.estados, previo + n - tope, tope) : null;   // ❤ con el tope común (P354)
    const exc = veR ? veR.suma : 0, veTope = Combatiente.vidaExtraTopeTxt(veR, {su: true});
    return {previo, nuevo: datos.hp, ...(seca ? {seca: true} : {}), ...(exc ? {excedente: exc, ...(desb && !(num(rs.relicario) > 0) ? {desborda: (o.fuente || 'Cura desbordante')} : {})} : {}), ...(veTope ? {veTope} : {})};
  }).then(async r => {
    if(r && r.robo) return curaRobadaMapa(r, nombreDe(t));
    if(r && r.excedente) try{ await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Vida extra', escudoMagico: r.excedente, finCombate: true, fuente: r.desborda ? String(r.desborda) : 'Relicario de sangre'}, origen: r.desborda ? String(r.desborda) : 'Relicario de sangre'}); }catch(err){ console.error('Relicario de sangre:', err); }
    return r;
  });
}

// La cura a una invocación (B-8, 2026-10-02): como danioInv, sobre la parte `invocaciones` de su dueño y su resumen.
async function dueloCurarInv(t, n){
  const [fichaId, invId] = String(t.fichaId).split(SEP_INVOCACION);
  const base = fbDb.doc(fbRutaCampana(`fichas/${fichaId}`));
  const parteRef = base.collection('partes').doc('invocaciones');
  const ts = firebase.firestore.FieldValue.serverTimestamp();
  return fbDb.runTransaction(async tx => {
    const [parte, ficha] = await Promise.all([tx.get(parteRef), tx.get(base)]);
    if(!parte.exists || !ficha.exists) throw new Error('La ficha todavía no se guardó en la mesa');
    const datos = JSON.parse(parte.data().json || '{}');
    const inv = (datos.invocaciones || []).find(i => i && i.id === invId);
    if(!inv) throw new Error('La invocación ya no existe');
    const previo = num(inv.hp), tope = num(inv.hpMax) > 0 ? num(inv.hpMax) : previo + n;
    if(n > 0 && previo <= 0) return {previo, nuevo: previo, caido: true};   // una cura no levanta a un caído
    const seca = n > 0 && Combatiente.curaQueEntra(previo, n, inv.estados) < 0;   // 🏜 la Sequía (2026-12-09)
    if(n > 0 && !seca && Combatiente.sinCura(inv.estados)) return {previo, nuevo: previo, sinCura: true};   // 🌑 (2026-10-26)
    const robo = seca ? null : Combatiente.curaRobada(previo, n, inv.estados);   // 🪱 la Sanguijuela se la lleva (2026-11-03)
    if(robo) return {previo, nuevo: previo, robo};
    inv.hp = seca ? Math.max(0, previo + Combatiente.curaQueEntra(previo, n, inv.estados)) : Math.min(tope, previo + n);
    const rs = ficha.data().resumen || {};
    tx.set(parteRef, {json: JSON.stringify(datos), actualizado: ts});
    tx.update(base, {actualizado: ts, 'resumen.invocaciones': (rs.invocaciones || []).map(i => i.id === invId ? {...i, hp: inv.hp} : i)});
    return {previo, nuevo: inv.hp, ...(seca ? {seca: true} : {})};
  }).then(r => r && r.robo ? curaRobadaMapa(r, nombreDe(t)) : r);
}
/* 🪱 La cura que se llevó una Sanguijuela (2026-11-03): se la manda a quien la lanzó (la cola de estados) y lo deja en la Mesa. → el resultado de
   siempre con `sinCura` (para quien no sabe de esto: no se curó) y `robada` (el texto). */
function curaRobadaMapa(r, quien){
  const txt = EstadosAplicar.curaRobadaEnviar(r.robo, quien);
  try{ mesaLinea(txt, 'recordatorio'); }catch(e){}
  return {previo: r.previo, nuevo: r.previo, sinCura: true, robada: txt};
}
// Los stacks de veneno de más de quien atacó (Guantes del envenenador): un personaje o una invocación por su resumen; un creep, por su equipo.
function venenistaDe(lado){
  const t = lado && lado.tokenId ? tokens.get(lado.tokenId) : null;
  if(!t) return 0;
  if(t.tipo === 'creep'){ const sc = creepPrivadoDe(t.fichaId); return sc ? Math.max(0, Math.round(num(CreepCalculo.modTotal(sc, 'venenista')))) : 0; }
  const ri = typeof resumenDeInv === 'function' ? resumenDeInv(t) : null;
  if(ri) return Math.max(0, Math.round(num(ri.venenista)));
  return statPjDe(t, 'venenista');
}
/* Una cura que no pasa desapercibida (2026-10-07, dueño: «que tenga su momento: "fulano te curó X", con ACEPTAR; y para el resto, en la
   Crónica»). La cura ya entró; a quien la recibió (el dueño del personaje) le aparece el Aviso al centro, y los demás la ven en la Crónica.
   De un creep no se cuenta la vida que le queda (es del GM). */
// 💚 Lo que suma a cada cura la pasiva Manos de curandero de quien cura (creep: su stat; personaje: su resumen; invocación: nada).
// `area` (2026-11-06): una cura en área o por turno suma lo de área (+2), no lo de a uno (+5).
function curaMasDe(ta, area){
  if(!ta) return 0;
  if(ta.tipo === 'creep'){ const sc = typeof creepPrivadoDe === 'function' ? creepPrivadoDe(ta.fichaId) : null; return sc ? Math.max(0, num(CreepCalculo.modTotal(sc, area ? 'curamasarea' : 'curamas'))) : 0; }
  if(String(ta.fichaId || '').includes(SEP_INVOCACION)) return 0;
  const f = fichasPub.get(ta.fichaId); return f && f.resumen ? Math.max(0, num(area ? f.resumen.curaMasArea : f.resumen.curaMas)) : 0;
}
// ¿El duelo es de un área (la Oleada sanadora: un sub-duelo por objetivo)?
const dueloEsArea = d => !!(d && (d.grupo || (d.hab && /^(area|onda|cono|zona)$/.test(String(d.hab.objetivo || '')))));
function dueloCuraMomento(d, t, n, r, mas){
  const quien = d.atacante && d.atacante.nombre ? d.atacante.nombre : 'Alguien', a = t.oculto ? 'alguien' : nombreDe(t);
  const pj = t.tipo === 'pj', mismo = d.atacante && d.atacante.tokenId === d.defensor.tokenId;
  const titulo = mismo ? `${quien} se curó` : `${quien} curó a ${a}`;
  const resultado = r.caido ? `No lo levanta: ${a} está caído (hace falta revivirlo)` : r.robada ? r.robada : r.seca ? `🏜 Sequía: en lugar de curarse, ${a} perdió ${fmt(num(r.previo) - num(r.nuevo))} de vida (${fmt(r.previo)} → ${fmt(r.nuevo)})` : r.sinCura ? `No se cura: ${a} tiene una herida que no deja curarse` : `+${fmt(n)} de vida${mas ? ` (con +${fmt(mas)} de Manos de curandero)` : ''}${pj ? ` (${fmt(r.previo)} → ${fmt(r.nuevo)})` : ''}`;
  // 💧 Si cura el Duende aguatero, todas las pantallas lo dibujan tirándole el agua (js/154 duendeMomento).
  const deId = d.atacante && d.atacante.tokenId, duende = typeof duendeEs === 'function' && duendeEs(deId) && !r.caido && !r.sinCura && !r.seca
    ? {duende: {de: deId, a: d.defensor.tokenId, n: Math.round(num(n))}} : {};
  momentoAbrir({tipo: 'cura', icono: '💚', titulo, resultado, estado: 'listo',
    datos: pj && t.duenoUid ? {...duende, paraUid: t.duenoUid, aviso: !mismo, boton: '💚 Aceptar',
      veredicto: r.caido ? {tono: 'neutro', grande: 'Caído', chico: 'Una cura no levanta a un caído: hace falta revivirlo'}
        : r.robada ? {tono: 'neutro', grande: '🪱 Robada', chico: r.robada}
        : r.seca ? {tono: 'malo', grande: `−${fmt(num(r.previo) - num(r.nuevo))}`, chico: `🏜 Sequía: la cura te sacó vida en lugar de dártela (${fmt(r.previo)} → ${fmt(r.nuevo)})`}
        : r.sinCura ? {tono: 'neutro', grande: 'Sin cura', chico: 'Tenés una Herida sombría: no deja curarse'}
        : {tono: 'bueno', grande: `+${fmt(n)}`, chico: mismo ? `te curaste ${fmt(n)} de vida (${fmt(r.previo)} → ${fmt(r.nuevo)})` : `${quien} te curó ${fmt(n)} de vida (${fmt(r.previo)} → ${fmt(r.nuevo)})`}} : duende});
}
/* Un buff que no pasa desapercibido (2026-10-24, dueño: «aunque no se tire nada y se aplique directo, tiene que haber un anuncio: Fulanito te aplicó
   Espejo durante X turnos, y el efecto»). Como la cura: a quien lo recibe (el dueño del personaje o de la invocación; de un creep, el GM, que es quien
   aplica) el Anuncio al centro con Entendido, y la Crónica para todos, con el efecto. Sobre sí mismo, solo la Crónica. Los debuffs ya se ven en el duelo. */
function dueloBuffMomento(d, t, spec){
  const preset = (typeof EstadosAplicar.presetPorNombre === 'function' && EstadosAplicar.presetPorNombre(spec.nombre)) || {};
  if((spec.polaridad || preset.polaridad) !== 'buff') return;
  const quien = d.atacante && d.atacante.nombre ? d.atacante.nombre : 'Alguien', a = t.oculto ? 'alguien' : nombreDe(t);
  const mismo = d.atacante && d.atacante.tokenId === d.defensor.tokenId;
  const turnos = Math.round(num(spec.turnos !== undefined ? spec.turnos : preset.turnos));
  const cura = Math.round(num(spec.hpTurno !== undefined ? spec.hpTurno : spec.hp !== undefined ? spec.hp : preset.hpTurno));   // 💚 la cura por turno (el Frenético, 2026-10-25)
  const dura = (turnos > 0 ? `durante ${turnos} turno${turnos === 1 ? '' : 's'}` : 'sin límite de turnos') + (cura > 0 ? `, y se cura ${cura} ahora y al empezar cada uno de sus turnos` : '');
  const efecto = String(spec.detalle || preset.detalle || '').split(/\s*[⚙✋]/)[0].trim();
  const para = t.tipo === 'creep' ? (fbUsuario && fbUsuario.uid) : t.duenoUid;
  momentoAbrir({tipo: 'buff', icono: '✨', titulo: mismo ? `${quien} se puso ${spec.nombre}` : `${quien} le aplicó ${spec.nombre} a ${a}`,
    resultado: `${dura[0].toUpperCase()}${dura.slice(1)}${efecto ? `: ${efecto}` : ''}`, estado: 'listo',
    datos: !mismo && para ? {paraUid: para, aviso: true, boton: 'Entendido',
      pasos: efecto ? [{titulo: 'Qué hace', texto: efecto}] : [],
      veredicto: {tono: 'bueno', grande: spec.nombre, chico: `${quien} ${t.tipo === 'creep' ? `le aplicó a ${nombreDe(t)}` : 'te aplicó'} ${spec.nombre} ${dura}`}} : {}});   // (el de un creep lo ve solo el GM: con su nombre aunque esté oculto)
}
/* Una carga que llega en medio de un golpe (2026-10-24, dueño, Bendecir el arma: «se debería poder aplicar en cualquier momento antes de que se tire el
   dado del arma, inclusive después de tirar probabilidad de golpe»). Las cargas se enganchan al ataque al pagar el PdG (Combatiente.gastarCarga); si
   quien la recibe está atacando en un duelo abierto que ya pagó el PdG y todavía no tiró el daño, se engancha a ese duelo acá, así ese golpe la usa.
   Por ahora a un creep (el Support de los creeps bendice a sus aliados); a un personaje le llega por su ficha y vale para el próximo ataque. */
async function cargaAlGolpeAbierto(t, tokenId, nombre){
  const preset = (typeof EstadosAplicar.presetPorNombre === 'function' && EstadosAplicar.presetPorNombre(nombre)) || null;
  if(!t || t.tipo !== 'creep' || !preset || !preset.golpe || !(num(preset.cargas) > 0)) return;
  const q = await fbDb.collection(fbRutaCampana('duelos')).orderBy('creado', 'desc').limit(8).get();
  const d = q.docs.map(x => ({id: x.id, ...x.data()})).find(x => !x.hab && (x.estado === 'esperando' || x.estado === 'empate') && x.atacante && x.atacante.tokenId === tokenId && x.pdg && !x.dano);
  if(!d) return;
  const ok = await modificarCreep(t.fichaId, sc => {
    const e = (sc.estados || []).find(x => x && x.nombre === nombre && num(x.cargas) > 0 && !(x.duelos || []).length);
    if(!e) return false;
    e.duelos = [String(d.id)];
    if(e.soloSiPega) return true;   // 🔥 el Arma elemental gasta su golpe al pegar (N22)
    e.cargas = num(e.cargas) - 1;
    if(e.cargas <= 0){ e.activo = false; e.agotada = true; }
    return true;
  });
  if(ok){
    const txt = `✨ ${nombre}: vale para el golpe que ${nombreDe(t)} está dando ahora a ${d.defensor ? d.defensor.nombre : 'su objetivo'}`;
    mesaLinea(txt, 'recordatorio');
    momentoAbrir({tipo: 'buff', icono: '✨', titulo: `${nombre} llegó a tiempo`, resultado: txt.replace(/^✨ /, ''), estado: 'listo'});
  }
}
// El Desarmado (2026-10-07) deja el arma en el piso (js/27); con `vuela`, lejos (la Varita del desarme).
// 🚫 Anulación (2026-11-02, dueño: «tiene que elegir uno»): la lista para elegir (con cuánto le queda) y la elección en la pantalla de quien la usa, al tocar
// «Aplicar» (Duelo: cfgEscuchar.antesDeAplicar, js/14): {anulaElegido} para guardar en el efecto; {} si no hay nada que elegir (uno solo, o una
// invocación); null si eligió «Ninguno» (no se pide la aplicación). Lee lo público del objetivo (estadoDe), que ven todas las pantallas.
// 🚫 P445 (dueño, 2026-12-04: «no se quita ningún estado de manera automática»): la lista son TODOS los estados que tiene en ese momento (buenos y
// malos; no lo que sale solo del equipo o las pasivas, que vuelve igual), la mesa define cuál es mágico y se borra el elegido. Nunca se elige solo.
const ANULA_PREGUNTA = 'Definí con la mesa cuáles son mágicos y elegí uno.';
const anulaLista = l => (l || []).filter(e => e && e.nombre && !e.derivado && e.activo !== false);
function anulaOpciones(lista){
  const dur = e => (Combatiente.hastaTxt(e) ? Combatiente.hastaTxt(e) : e.permanente ? 'sin límite' : num(e.turnos) > 0 ? `${fmt(num(e.turnos))} turno${num(e.turnos) === 1 ? '' : 's'}` : '')
    + (num(e.stacks) > 1 ? ` · ×${fmt(num(e.stacks))}` : '') + (e.escudo !== undefined ? ` · escudo ${fmt(num(e.escudo))}` : '');
  const vistos = new Set();
  return lista.filter(e => e && !vistos.has(e.nombre) && vistos.add(e.nombre))
    .map(e => ({valor: e.nombre, texto: `${e.polaridad === 'debuff' ? '☠' : '✨'} ${e.nombre}`, detalle: [dur(e), String(e.detalle || '').slice(0, 90)].filter(Boolean).join(' — ')}));
}
async function anulaAntesDeAplicar(d, ef){
  const spec = ef ? Duelo.specDeEfecto(ef) : null;
  if(!spec || !spec.anula) return {};
  const t = tokens.get(d.defensor && d.defensor.tokenId);
  if(!t || (t.tipo === 'pj' && String(t.fichaId || '').includes(SEP_INVOCACION))) return {};
  const est = estadoDe(t);
  const ops = anulaOpciones(anulaLista(est && est.estados));
  if(!ops.length) return {};
  const nom = await Confirmar.elegir(`${d.atacante.nombre || 'La Anulación'} anula: ¿qué estado le saca a ${nombreDe(t)}? ${ANULA_PREGUNTA}`, {titulo: 'Anulación', icono: '🚫', no: 'Ninguno', opciones: ops});
  return nom ? {anulaElegido: String(nom)} : null;
}
// 🧪 Tolerar un efecto (2026-11-03, la Espina tóxica: «puede tirar resistencia especial para tolerar el veneno»): el golpeado tira su stat
// (`ef.tolera.stat`) contra el valor de quien la usó (`ef.tolera.valor`, su Ef.Esp); si lo supera, el estado no entra. La tirada va a la Mesa.
async function dueloTolera(d, ef){
  const tl = ef && ef.tolera;
  if(!tl || !tl.stat) return null;
  const t = tokens.get(d.defensor.tokenId);
  if(!t) return null;
  const valor = typeof trampaValorStat === 'function' ? num(trampaValorStat(t, tl.stat)) : 0;
  const etq = (typeof ZONA_STAT_LABEL !== 'undefined' && ZONA_STAT_LABEL[tl.stat]) || (tl.stat === 'resmg' ? 'Res.Esp' : tl.stat);
  const quien = nombreDe(t), contra = Math.round(num(tl.valor));
  // 🎲 En el cuadro del duelo de siempre (dueño, 2026-11-10; contiendaDuelo, js/78): el valor de quien lo usó ya está puesto (no se tira: es su Ef.Esp
  // fijo) y el golpeado tira su stat con su botón (o el GM por él). Tiene que superarlo: el empate es de quien lo usó (`empateGana`).
  if(typeof contiendaDuelo !== 'function') return null;
  const c = await contiendaDuelo({yo: {ref: d.atacante.ref, tipo: d.atacante.tipo, nombre: d.atacante.nombre, uid: d.atacante.uid},
    deTokenId: d.atacante.tokenId, aTokenId: d.defensor.tokenId, esperar: true, pdgCompartido: {total: contra, formula: String(contra), rolls: [], mod: 0}, hab: {
      nombre: `Tolerar ${ef.nombre}`.slice(0, 60), objetivo: 'enemigo',
      detalle: `${quien} puede tolerar ${ef.nombre}: su ${etq} contra el Ef.Esp de ${d.atacante.nombre || 'quien lo usó'} (${contra}, fijo). Tiene que superarlo (el empate no alcanza); si lo supera, no le queda ${ef.nombre}.`,
      tira: {formula: String(contra), etq: 'Ef.Esp'}, contra: [{modo: tl.stat, stat: tl.stat, etq}], dano: null, empateGana: true, efectos: []}});
  if(c.falla || c.tiempo || c.aMano) return {manual: true, sinEfecto: true, nota: `✋ a mano: si ${quien} supera ${contra} con su ${etq}, tolera ${ef.nombre}`};
  if(c.cancelado) return null;
  const tirada = c.d && c.d.eva ? c.d.eva.total : null;
  return c.gana === 'defensor' ? {nota: `${quien} lo toleró: ${etq} ${tirada} contra ${contra} — no le queda ${ef.nombre}`, sinEfecto: true}
    : {tirada, contra};
}
async function dueloAplicarEfecto(d, ef){
  if(typeof deshacerFoto === 'function') await deshacerFoto(d).catch(err => console.error('Deshacer: la foto de antes', err));   // ↩ (js/138)
  if(ef && (ef.controlMental || (ef.spec && ef.spec.controlMental)) && typeof controlMentalEmpezar === 'function') return controlMentalEmpezar(d, ef);   // 🧠 Control Mental (js/164, P476)
  if(ef && ef.firme) return {nota: 'no se mueve'};   // 🦶 Inamovible (js/21, 2026-11-12): no pone ningún estado; lo lee quien lo empuja
  if(num(ef && ef.trae) > 0 && typeof dueloGanchoTraer === 'function') return dueloGanchoTraer(d, ef);   // 🪝 el gancho de Arrastrar (js/78, 2026-11-04)
  if(num(ef && ef.empuja) > 0) return dueloEmpujar(d, num(ef.empuja), ef.clava, ef.alChocar);
  if(ef && ef.tolera){ const tl = await dueloTolera(d, ef); if(tl && tl.sinEfecto) return tl; }   // el empujón no es un estado (2026-10-08)   // 📌 clava: si choca contra algo sólido (2026-10-26)
  const r = await dueloAplicarEfectoBase(d, ef);
  try{
    const spec = Duelo.specDeEfecto(ef), t = tokens.get(d.defensor.tokenId);
    if(t && spec && spec.nombre && spec.nombre !== 'Desafiante' && !spec.cura && r && !r.manual && !r.sinEfecto && !/^no entró/i.test(String(r.nota || ''))){   // (el Desafiante es de quien provoca: se anuncia él)
      dueloBuffMomento(d, t, spec);
      await cargaAlGolpeAbierto(t, d.defensor.tokenId, spec.nombre);
    }
  }catch(err){ console.error('No se pudo anunciar el buff:', err); }
  try{
    const spec = Duelo.specDeEfecto(ef);
    const t = tokens.get(d.defensor.tokenId);
    if(t && spec && /^desarm(ado|e)$/i.test(String(spec.nombre || '').trim()) && r && !r.manual && !/inmune|no entr/i.test(String(r.nota || '')) && typeof armaSoltar === 'function'){
      // 🪄 Con `vuela` (la Expelliarmus), la ruleta del Desarmar (js/62, dueño 2026-10-23); sin `vuela`, cae a sus pies.
      const s = ef.tele && typeof teleArrebatar === 'function' ? await teleArrebatar(d, t)   // 🔮 Telekinesis (js/147): queda flotando, bajo control del mago
        : num(ef.vuela) > 0 && typeof desarmeVolando === 'function' ? await desarmeVolando(t, d.atacante.nombre || 'Alguien', num(ef.vuela), d.id) : await armaSoltar(t, num(ef.vuela));
      r.nota = [r.nota, s.nota].filter(Boolean).join(' · ');
      if(s.manual) r.manual = true;
    }
  }catch(err){ console.error('No se pudo dejar el arma en el piso:', err); }
  return r;
}
// 💪 Empower (rehecho el 2026-10-22, dueño: «la siguiente tirada le suma el valor del empower»): quien lo recibe queda con el estado Empower, +3 a
// su próxima tirada, y esa tirada lo gasta (js/37). Antes se sumaba a una tirada ya hecha.
async function empowerAplicar(d, t, n){
  const nom = nombreDe(t), quien = d.atacante.nombre || 'Alguien';
  // A un creep (la Potencia del Support —antes «Empuje»—, 2026-10-26: probándolo en el mapa quedaba «a mano»): el estado directo; su próxima tirada lo gasta (CreepAcciones).
  if(t && t.tipo === 'creep' && t.fichaId){
    try{
      let r = null;
      await modificarCreep(t.fichaId, sc => { r = EstadosAplicar.aplicarACreep(sc, {nombre: 'Empower'}); });
      return r && r.ok === false ? {manual: true, nota: `${nom}: ${r.motivo || 'no entró'}`} : {nota: `${nom}: +${n} a su próxima tirada (esa tirada lo gasta)`};
    }catch(err){ console.error('Empower: no se pudo dar el estado', err); return {manual: true, nota: `sumale +${n} a mano a la próxima tirada de ${nom}`}; }
  }
  if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) return {manual: true, nota: `sumale +${n} a mano a la próxima tirada de ${nom}`};
  try{
    await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Empower'}, origen: `${quien} · Empower`});
    return {nota: `${nom}: +${n} a su próxima tirada (esa tirada lo gasta)`};
  }catch(err){ console.error('Empower: no se pudo dar el estado', err); return {manual: true, nota: `sumale +${n} a mano a la próxima tirada de ${nom}`}; }
}
/* 🪞 El Anillo del espejito de colores (dueño, 2026-12-08): con `espejocolores`% de chance, el estado malo que OTRO le pone a quien lo lleva no entra
   y le rebota a quien se lo puso (una sola vez: lo que rebota no vuelve a rebotar). Solo estados comunes (los que mueven el orden, empujan, agarran,
   sacan No2 o cooldowns siguen su camino). → la nota del duelo, o null si no rebotó. */
const ESPEJO_NO_REBOTA = /^(Demora|Al final del orden|Sube en el orden|Toque de carga|Pierde No2|Baja cooldowns|Anulación|Disipar|Purga|Gancho|No se mueve|Curación|Mordido|Agarrado|Sanguijuela)$/;
function espejoColoresDe(t){
  if(!t || !t.fichaId) return 0;
  if(t.tipo === 'creep'){ const sc = typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null; return sc && typeof CreepCalculo !== 'undefined' ? num(CreepCalculo.modTotal(sc, 'espejocolores')) : 0; }
  return typeof talismanDe === 'function' ? talismanDe(t, 'espejocolores') : 0;
}
function dueloEspejoColores(d, ef, spec, t){
  if(!ef || ef._rebote || !spec || spec.caer || ESPEJO_NO_REBOTA.test(String(spec.nombre || '').trim())) return null;
  if(!d.atacante || !d.atacante.tokenId || d.atacante.tokenId === d.defensor.tokenId) return null;
  const pct = espejoColoresDe(t);
  if(!(pct > 0)) return null;
  let pol = spec.polaridad;
  try{ if(!pol) pol = EstadosAplicar.componer(spec).polaridad; }catch(e){}
  if(pol !== 'debuff') return null;
  const ta = tokens.get(d.atacante.tokenId);
  if(!ta) return null;
  const tiro = Math.floor(Math.random() * 100) + 1;
  if(tiro > pct) return null;
  const {provocaDe, provocaDeNombre, miedoDe, miedoDeNombre, chupaDe, chupaUid, chupaNombre, ...limpio} = spec;
  const nom = String(spec.nombre || 'el estado');
  const txt = `🪞 Anillo del espejito de colores (${pct} %, salió ${tiro}): ${nom} le rebota a ${d.atacante.nombre}`;
  try{ mesaLinea(`${d.defensor.nombre} · ${txt}`, 'recordatorio'); }catch(e){}
  const d2 = {...d, atacante: d.defensor, defensor: d.atacante};
  return dueloAplicarEfectoBase(d2, {...ef, spec: limpio, _rebote: true})
    .then(r => ({...(r || {}), nota: `🪞 rebotó a ${d.atacante.nombre}${r && r.nota ? ` · ${r.nota}` : ''}`}))
    .catch(err => { console.error('El espejito de colores:', err); return {manual: true, nota: `🪞 rebotó: ponéselo a mano a ${d.atacante.nombre}`}; });
}
async function dueloAplicarEfectoBase(d, ef){
  const spec = Duelo.specDeEfecto(ef);
  if(!spec) return {manual: true, nota: 'a mano'};
  const t = tokens.get(d.defensor.tokenId);
  if(!t) return {manual: true, nota: 'el token ya no está: aplicalo a mano'};
  const sup = typeof supportExtraDe === 'function' ? supportExtraDe(d, ef) : {};   // 🕊 Bendición duradera, Escudo de aliento, Cura desbordante (P486, js/184)
  if(typeof talismanUnaVez === 'function' && !talismanUnaVez(d, ef)) return {nota: 'el talismán ya lo hizo este turno'};   // 🔮 la Cabeza reducida, el Muñeco vudú (js/53)
  const reb = dueloEspejoColores(d, ef, spec, t);   // 🪞 el Anillo del espejito de colores: el estado malo vuelve a quien lo puso
  if(reb) return reb;
  if(ef.porTirada && t.tipo === 'creep' && typeof zonaDueloJefe === 'function'){   // 🛡 un jefe: ni muere ni queda con Stun (js/112)
    const j = await zonaDueloJefe(t, ef, spec);
    if(j){
      try{ mesaLinea(`${nombreDe(t)} · ${j.nota}`, 'recordatorio'); }catch(e){}
      if(typeof jefeCartel === 'function'){   // 👑 el cartel y el botón del GM junto al token (N23, js/90)
        const jt = d.defensor.tokenId;
        if(spec.caer) jefeSalvado(jt, !!spec.muere, () => zonaDueloCaer(t, d, spec));
        else{ jefeCartel(jt, `Inmune a ${spec.nombre}`); jefeBoton(jt, 'Aplicar igual', spec.nombre, () => jefeAplicarIgual(jt, EstadosAplicar.componer(spec))); }
      }
      if(!j.spec) return {nota: j.nota, sinEfecto: true};
      const r = await dueloAplicarEfectoBase(d, {...ef, spec: j.spec, porTirada: null});
      return {...(r || {}), nota: r && r.nota ? `${j.base} · ${r.nota}` : j.nota};
    }
  }
  if(spec.caer && typeof zonaDueloCaer === 'function') return zonaDueloCaer(t, d, spec);
  if(d.hab && d.hab.zonaId && typeof zonaDueloAnotar === 'function') zonaDueloAnotar(d.hab.zonaId, d.defensor.tokenId, spec.nombre);   // ☠ la Nube tóxica (js/112): anota que ya lo envenenó   // 💨 el 20 de los Pedos Tóxicos: se desmaya (js/112)
  if(spec.nombre === 'Demora') return dueloDemora(d.defensor.tokenId, spec.stacks, (d.atacante && d.atacante.nombre) || '');   // (stacks = cuántos lugares: el Cascotazo, Demora 2)
  if(spec.nombre === 'Al final del orden') return alFinalDelOrden(d.defensor.tokenId, d.defensor.nombre, d.hab && d.hab.nombre);   // 💥 Takle (js/04)
  if(spec.nombre === 'Sube en el orden') return dueloAdelanto(d.defensor.tokenId, spec.stacks);   // 💨 Arrojo (ex Envión, 2026-10-26)
  if(spec.nombre === 'Toque de carga' && typeof ordenPedir === 'function') return ordenPedir({tipo: 'sube', id: d.defensor.tokenId, n: Math.max(1, Math.min(3, Math.round(num(spec.stacks)) || 1)),   // ⬆ nivel 2 (P470): 2 lugares
    por: (d.atacante && d.atacante.nombre ? `${d.atacante.nombre} · Toque de carga` : 'Toque de carga'), motivo: 'Toque de carga'});   // 🎺 (js/102, 2026-11-05)
  if((spec.nombre === 'Mala sombra' || spec.nombre === 'Mufa') && typeof ordenMufaPoner === 'function') await ordenMufaPoner(d).catch(err => console.error('La Mufa: no se pudo anotar', err));   // 🐈‍⬛ anota quién la echó y su Ef.Esp (js/102); el estado entra igual
  if(spec.soltar && !spec.soltar.visual){   // 🕸 una copia vieja de la Red Nerubian o de Tela de araña: la telaraña sale del nombre (js/68)
    const v = Combatiente.atrapaDeNombre((d.hab && d.hab.nombre) || (d.ataque && (d.ataque.habNombre || d.ataque.nombre)) || '');
    if(v) spec.soltar = {...spec.soltar, visual: v};
  }
  if(spec.nombre === 'Provocado' && !spec.provocaDe && d.atacante.tokenId){ spec.provocaDe = d.atacante.tokenId; spec.provocaDeNombre = String(d.atacante.nombre || '').slice(0, 40); }   // 😤 por quién (el Taunt: quien lo usó; Tirar la bronca ya lo trae, js/77)
  if(spec.nombre === 'Sanguijuela' && !spec.chupaDe && d.atacante.tokenId){   // 🪱 quién la lanzó: la cura del portador se la lleva él (2026-11-03)
    const ta = tokens.get(d.atacante.tokenId);
    if(ta && ta.fichaId){ spec.chupaDe = `${ta.tipo === 'creep' ? 'creep' : 'pj'}:${ta.fichaId}`; spec.chupaUid = String(ta.duenoUid || ''); spec.chupaNombre = String(d.atacante.nombre || '').slice(0, 40); }
  }
  if(/^(vida extra|excedente de vida)$/i.test(String(spec.nombre || '').trim()) && !spec.fuente) spec.fuente = String((d.hab && d.hab.nombre) || (d.ataque && (d.ataque.habNombre || d.ataque.armaNombre)) || ef.nombre || '').slice(0, 40);   // ❤ de qué habilidad viene (2026-11-26)
  if(spec.nombre === 'Miedo' && !spec.miedoDe && d.atacante.tokenId){ spec.miedoDe = d.atacante.tokenId; spec.miedoDeNombre = String(d.atacante.nombre || '').slice(0, 40); }   // 😱 a quién le tiene miedo
  if((spec.nombre === 'Mordido' || spec.nombre === 'Agarrado') && d.atacante.tokenId && typeof mordidaEmpezar === 'function') await mordidaEmpezar(d, spec);   // 🦷 quién lo tiene agarrado, y la bestia queda Mordiendo (js/54)
  // 🛡 Miti-Miti (Tanque, 2026-10-11): la marca queda en quien la usa, con a quién protege; el reparto del daño lo hace js/10 (mitiMitiDe).
  // 😤 Desafiante (2026-10-27, el Provocar de creep): es para quien provoca, no para el provocado — +2 a la Defensa y a la Defensa especial mientras dure.
  if(spec.nombre === 'Desafiante'){
    const ta = tokens.get(d.atacante.tokenId);
    if(!ta || ta.tipo !== 'creep' || !ta.fichaId) return {manual: true, nota: `${d.atacante.nombre}: ponele Desafiante a mano (+2 Defensa y +2 Defensa especial, 2 turnos)`};
    let r = null;
    await modificarCreep(ta.fichaId, sc => { r = EstadosAplicar.aplicarACreep(sc, {nombre: 'Desafiante'}); return {}; });
    if(r && r.ok) try{ momentoAbrir({tipo: 'buff', icono: '😤', titulo: `${d.atacante.nombre} queda Desafiante`, resultado: `Provocó a ${d.defensor.nombre} y lo espera plantado: +2 a la Defensa y +2 a la Defensa especial, 2 turnos.`, estado: 'listo', datos: {chico: true}}); }catch(e){}
    return r && r.ok ? {nota: `${d.atacante.nombre} queda Desafiante: +2 Defensa y +2 Defensa especial, 2 turnos`} : {manual: true, nota: `${d.atacante.nombre}: Desafiante no entró (${(r && r.motivo) || '¿?'})`};
  }
  // 🛡 El Escudo humano (2026-10-27, el Miti-Miti de creep, 2 turnos): la marca queda en el creep que la usa; el reparto lo hace js/10 (a 3 casillas o menos).
  if((spec.nombre === 'Escudo humano' || spec.nombre === 'Miti-Miti') && d.atacante.tipo === 'creep'){   // (las copias de antes del 2026-10-27 traen «Miti-Miti»)
    const ta = tokens.get(d.atacante.tokenId);
    if(!ta || !ta.fichaId || t.tipo !== 'creep') return {manual: true, nota: 'el Escudo humano de un creep protege a otro creep: aplicalo a mano'};
    if(ta.fichaId === t.fichaId) return {manual: true, nota: 'el Escudo humano es para un aliado, no para él'};
    const nom = nombreDe(t), turnos = Math.max(1, Math.round(num(spec.turnos)) || 2);
    let r = null;
    await modificarCreep(ta.fichaId, sc => {
      sc.estados = (sc.estados || []).filter(e => !(e && ESCUDO_HUMANO_NOMBRES.includes(e.nombre)));   // un protegido por vez
      r = EstadosAplicar.aplicarACreep(sc, {nombre: 'Escudo humano', turnos, polaridad: 'buff', protege: t.fichaId, protegeNombre: nom,
        detalle: `Escudo humano: protege a ${nom} — de cada golpe o área que lo daña se lleva la mitad (para arriba), directo a la vida, ${turnos} turnos, mientras esté a ${ESCUDO_HUMANO_DIST} casillas o menos.`});
      return {};
    });
    return r && r.ok ? {nota: `${nom} queda protegido: ${d.atacante.nombre} se lleva la mitad de su daño, ${turnos} turnos (a ${ESCUDO_HUMANO_DIST} casillas o menos)`} : {manual: true, nota: `no entró: ${(r && r.motivo) || '¿?'}`};
  }
  if(spec.nombre === 'Miti-Miti'){
    const ta = tokens.get(d.atacante.tokenId);
    if(!ta || ta.tipo !== 'pj' || String(ta.fichaId).includes(SEP_INVOCACION)) return {manual: true, nota: 'Miti-Miti la usa un personaje: aplicalo a mano'};
    if(ta.fichaId === t.fichaId) return {manual: true, nota: 'Miti-Miti es para un aliado, no para vos'};
    const nom = nombreDe(t);
    await EstadosAplicar.encolarPj({fichaId: ta.fichaId, duenoUid: ta.duenoUid, origen: `${d.atacante.nombre} · Miti-Miti`,
      spec: {nombre: 'Miti-Miti', turnos: 1, polaridad: 'buff', protege: t.fichaId, protegeNombre: nom, ...(num(spec.protegeMax) > 1 ? {protegeMax: Math.round(num(spec.protegeMax))} : {}),
        detalle: `Protege a ${nom}: de cada golpe o área que lo daña se lleva la mitad (para arriba), directo a la vida, hasta su próximo turno.`}});
    return {nota: `${nom} queda protegido: ${d.atacante.nombre} se lleva la mitad del daño hasta su próximo turno`};
  }
  // La purga (2026-10-07, Varita de la purga): el estado malo más reciente (el último de la lista; no los que salen solos del equipo o las pasivas).
  if(spec.purga){
    // ⬆ `purgaN` (el Milagro de nivel 2, P470): los N más recientes, de a uno y en orden (dos purgas a la vez chocaban sobre la misma ficha).
    const n = Math.max(1, Math.min(5, Math.round(num(spec.purgaN)) || 1)), sacados = [];
    for(let k = 0; k < n; k++){
      const lista = ((vinculo(t) || {}).resumen || {}).estados || [];
      let idx = -1;
      for(let i = lista.length - 1; i >= 0; i--){ const e = lista[i]; if(e && e.polaridad === 'debuff' && !e.derivado && e.activo !== false && !sacados.includes(e.nombre)){ idx = i; break; } }
      if(idx < 0) break;
      const nom = lista[idx].nombre;
      try{ await hudEstadoCambiar(t, idx, 'quitar'); sacados.push(nom); }
      catch(err){ console.error('No se pudo aplicar la purga:', err); return {manual: true, nota: `${sacados.length ? `le sacó ${sacados.join(' y ')}; ` : ''}sacale ${nom} a mano`}; }
      if(k < n - 1) await new Promise(r => setTimeout(r, 1200));   // que el resumen se ponga al día antes del siguiente
    }
    return sacados.length ? {nota: `le sacó ${sacados.join(' y ')}`} : {nota: 'no tenía ningún estado malo'};
  }
  // 🥁 Baja cooldowns (2026-10-25, el Support, Redoble de tambores; dueño: «si tiene algún aliado alrededor que trabaje con cooldown en lugar de SP, que le
  // reduzca en uno el valor de todos los cooldowns que estén activos»): solo creeps en modo cooldown; lo aplica la pantalla del GM.
  if(num(spec.bajaCd) > 0){
    const n = Math.round(num(spec.bajaCd));
    if(t.tipo !== 'creep') return {nota: 'no trabaja con cooldowns de creep'};
    const sc = creepPrivadoDe(t.fichaId);
    if(!sc || !soyGM) return {manual: true, nota: `bajale ${n} a sus cooldowns activos a mano`};
    if(CreepCalculo.modoSP(sc)){
      // 🔋 Pila pila (2026-11-01, el Support): en modo SP, en lugar de bajar los cooldowns recupera `spRecupera` SP (sin pasar su máximo).
      const r = Math.round(num(spec.spRecupera));
      if(!(r > 0)) return {nota: 'trabaja con SP: no tiene cooldowns que bajar'};
      let antes = 0, despues = 0;
      await modificarCreep(t.fichaId, x => { antes = CreepCalculo.spActual(x); despues = Math.min(CreepCalculo.spMax(x), antes + r); x.sp = despues; });
      return {nota: despues > antes ? `recupera ${fmt(despues - antes)} SP (${fmt(antes)} → ${fmt(despues)})` : 'ya tenía los SP al máximo'};
    }
    let bajadas = [];
    await modificarCreep(t.fichaId, x => {
      bajadas = [];
      (x.habilidades || []).forEach(h => { if(num(h.cdActual) > 0){ h.cdActual = Math.max(0, num(h.cdActual) - n); bajadas.push(h.nombre || 'una habilidad'); } });
    });
    return {nota: bajadas.length ? `−${n} al cooldown de ${bajadas.join(', ')}` : 'no tenía cooldowns activos'};
  }
  // 🚫 Anulación (2026-11-01, dueño: el «Dispel Magic»): a quien no la resiste le saca UNO de sus estados buenos mágicos (Combatiente.esEstadoMagico; no
  // lo del equipo ni las pasivas), el que elige quien la usa (2026-11-02, dueño: «no puede cancelar todos los estados, tiene que elegir uno»): lo eligió
  // al tocar «Aplicar» (`ef.anulaElegido`, anulaAntesDeAplicar); si tiene uno solo, ese; si no quedó elegido, elige esta pantalla. Una invocación de un
  // personaje no resiste la anulación: desaparece del mapa (su token se borra; en la ficha queda como estaba hasta que su dueño la vuelva a invocar).
  // Lo aplica la pantalla que maneja al objetivo (el GM para los creeps).
  if(spec.anula){
    if(t.tipo === 'pj' && String(t.fichaId || '').includes(SEP_INVOCACION)){
      const nom = nombreDe(t);
      try{ await coleccionTokens().doc(d.defensor.tokenId).delete(); mesaLinea(`🚫 ${nom} se desvanece: la anuló ${d.atacante.nombre || 'una Anulación'}`, 'recordatorio');
        if(soyGM && typeof temporalFueraDelOrden === 'function') await temporalFueraDelOrden(d.defensor.tokenId);
        return {nota: `${nom} se desvanece (invocación anulada)`}; }
      catch(err){ console.error('Anulación: no se pudo sacar la invocación', err); return {manual: true, nota: `sacá a ${nom} del mapa a mano (se desvanece)`}; }
    }
    const lista = ((vinculo(t) || {}).resumen || {}).estados || [];
    const magicos = [...new Set(anulaLista(lista).map(e => e.nombre))];   // (P445: todos; la mesa define cuál es mágico)
    if(!magicos.length) return {nota: 'no tenía ningún estado para anular'};
    let nom = ef && ef.anulaElegido && magicos.includes(ef.anulaElegido) ? ef.anulaElegido : '';
    if(!nom && ef && ef.anulaElegido) return {nota: `ya no tenía ${ef.anulaElegido}`};
    if(!nom){
      nom = await Confirmar.elegir(`${d.atacante.nombre || 'La Anulación'} anula: ¿qué estado le saca a ${nombreDe(t)}? ${ANULA_PREGUNTA}`, {titulo: 'Anulación', icono: '🚫', no: 'Ninguno',
        opciones: anulaOpciones(lista.filter(e => magicos.includes(e.nombre)))});
      if(!nom) return {manual: true, nota: 'no se eligió ninguno: sacalo a mano si corresponde'};
    }
    // La misma transacción que el ✕ del HUD (que no avisa si falla); si la ficha estaba guardándose a la vez (otra pantalla), se reintenta.
    const sigue = () => ((((vinculo(t) || {}).resumen || {}).estados) || []).some(e => e && e.nombre === nom && e.activo !== false);
    for(let vuelta = 0; vuelta < 3 && sigue(); vuelta++){
      const idx = (((vinculo(t) || {}).resumen || {}).estados || []).findIndex(e => e && e.nombre === nom && e.activo !== false);
      if(idx >= 0) try{ await hudEstadoCambiar(t, idx, 'quitar'); }catch(err){ console.error('Anulación: no se pudo sacar', nom, err); }
      await new Promise(r => setTimeout(r, 1500));
    }
    return sigue() ? {manual: true, nota: `sacale a mano ${nom} (la anulación no pudo)`} : {nota: `le anuló ${nom}`};
  }
  // 🧿 Disipar (2026-10-25, el Debuffer; dueño: «el usuario de disipar elige cuál quitar»): sus estados buenos (no los que salen solos del equipo o las
  // pasivas) y quien lo usa elige uno. Lo aplica la pantalla del GM, que maneja a los creeps que hoy lo usan.
  if(spec.disipar){
    const buenos = (((vinculo(t) || {}).resumen || {}).estados || []).filter(e => e && e.polaridad === 'buff' && !e.derivado && e.activo !== false);
    if(!buenos.length) return {nota: 'no tenía ningún estado bueno para sacarle'};
    const dur = e => (Combatiente.hastaTxt(e) ? Combatiente.hastaTxt(e) : e.permanente ? 'sin límite' : num(e.turnos) > 0 ? `${fmt(num(e.turnos))} turno${num(e.turnos) === 1 ? '' : 's'}` : '')
      + (e.escudo !== undefined ? ` · escudo ${fmt(num(e.escudo))}` : '');
    const nom = await Confirmar.elegir(`${d.atacante.nombre} disipa: ¿qué estado bueno le saca a ${nombreDe(t)}?`, {titulo: 'Disipar', icono: '🧿', no: 'Ninguno',
      opciones: buenos.map(e => ({valor: e.nombre, texto: e.nombre, detalle: [dur(e), String(e.detalle || '').slice(0, 90)].filter(Boolean).join(' — ')}))});
    if(!nom) return {manual: true, nota: 'no se eligió ninguno: sacalo a mano si corresponde'};
    const lista = ((vinculo(t) || {}).resumen || {}).estados || [];
    const idx = lista.findIndex(e => e && e.nombre === nom && e.activo !== false);
    if(idx < 0) return {nota: `ya no tenía ${nom}`};
    await hudEstadoCambiar(t, idx, 'quitar');
    return {nota: `le sacó ${nom}`};
  }
  // 🎯 Marcar (Shooter, 2026-10-12, decisiones del dueño): el blanco queda con el Marcado de siempre (brilla, no entra en sigilo) sin vencer,
  // con quién lo marcó; quien marca recibe «Marcando» (a quién). El bono contra su marca y el fin de la marca los lleva js/36.
  if(spec.nombre === 'Marcar'){
    const ta = tokens.get(d.atacante.tokenId), nom = nombreDe(t), quien = d.atacante.nombre || 'Alguien';
    if(!ta || ta.tipo !== 'pj') return {manual: true, nota: 'Marcar la usa un personaje: aplicalo a mano'};
    // ⬆ Nivel 2 (P469): +2 PdG, +2 de daño, Crítico potente +3; viaja en los stacks de «Marcando» (marcaBonos, js/36).
    const nv2m = Math.round(num(ef && ef.marcaNivel)) >= 2, bonoTxt = nv2m ? '+2 PdG, +2 de daño, Crítico frecuente +1 y Crítico potente +3' : '+1 PdG, +1 de daño, Crítico frecuente +1 y Crítico potente +2';
    await EstadosAplicar.encolarPj({fichaId: ta.fichaId, duenoUid: ta.duenoUid, origen: `${quien} · Marcar`,
      spec: {nombre: 'Marcando', turnos: 0, permanente: true, polaridad: 'buff', marca: d.defensor.tokenId, marcaNombre: nom, stacks: nv2m ? 2 : 1,
        detalle: `Marcaste a ${nom}: contra él, ${bonoTxt}. Dura hasta que ataques a otro.`}});
    Object.assign(spec, {nombre: 'Marcado', turnos: 0, permanente: true, polaridad: 'debuff', marcadoPor: d.atacante.tokenId, marcadoToken: d.defensor.tokenId,
      detalle: `Marcado por ${quien}: brilla y no puede entrar en sigilo; ${quien} le pega mejor (${bonoTxt}). Dura hasta que ${quien} ataque a otro.`});
  }
  // 💪 Empower (Support; rehecho el 2026-10-22): +3 a la próxima tirada de quien lo recibe (vos o un aliado a la vista), con el estado Empower.
  if(/^robo$/i.test(String(spec.nombre || '').trim()) && typeof roboAplicar === 'function') return roboAplicar(d, t, num(ef && ef.veces), num(ef && ef.oroX));   // 🫳 Robar (js/47)
  if(spec.nombre === 'Empower') return empowerAplicar(d, t, Math.round(num(ef.suma)) || 3);
  if((spec.nombre === 'Enyetar' || spec.nombre === 'Mal de ojo') && typeof enyetarAplicar === 'function') return enyetarAplicar(d, t);   // 🧿 el de los creeps (js/60)   // 🐈‍⬛ Enyetar (Debuffer, 2026-10-12, js/38)
  // La cosecha (2026-10-07, Varita de la cosecha): la marca lleva el nombre de quien la puso («Cosecha de juan»); si muere marcado, ese
  // recupera 2 SP y 2 de vida (js/10 cosechaSiMuere).
  if(spec.nombre === 'Cosecha'){
    spec.nombre = `Cosecha de ${String(d.atacante.nombre || 'alguien').slice(0, 28)}`; spec.polaridad = 'debuff';
    if(!(num(spec.turnos) > 0)) spec.turnos = 3;
    spec.detalle = `Marcado: si muere con esta marca, ${d.atacante.nombre || 'quien lo marcó'} recupera 2 SP y 2 de vida.`;
  }
  // «Pierde No2» (2026-10-02, Sonic Boom): cuántos = el número + la diferencia entre las tiradas; en 0, Sentado si corresponde.
  if(spec.nombre === 'Pierde No2'){
    // (🍄 `no2DifCada`, las Esporas que asfixian; dueño, 2026-12-10: «reduce un nitro más un nitro por cada 5 puntos de diferencia»)
    const difAbs = Math.abs(Math.round(num(d.contacto && d.contacto.dif))), cada = Math.round(num(spec.no2DifCada));
    const n = Math.max(0, Math.round(num(spec.no2))) + (spec.no2Dif ? (cada > 1 ? Math.floor(difAbs / cada) : difAbs) : 0);
    if(t.tipo === 'creep'){
      const r = await modificarCreep(t.fichaId, sc => {
        const antes = num(sc.nitros); sc.nitros = Math.max(0, antes - n);
        const sentado = sc.nitros <= 0 && spec.no2Sentado ? EstadosAplicar.aplicarACreep(sc, {nombre: 'Sentado'}).ok : false;
        return {antes, despues: sc.nitros, sentado};
      });
      return {nota: `−${n} No2 (${fmt(r.antes)} → ${fmt(r.despues)})${r.sentado ? ' · quedó Sentado' : ''}`};
    }
    await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Pierde No2', stacks: n, ...(spec.no2Sentado ? {sentadoEnCero: true} : {})}, origen: `${d.atacante.nombre} · ${ef.nombre}`});
    return {nota: `le llegó a su ficha: −${n} No2${spec.no2Sentado ? ' (en 0, Sentado)' : ''}`};
  }
  if(spec.cura){
    try{
      // 💚 Manos de curandero (2026-11-06): quien cura (el que usó la habilidad o el arma) suma lo de su pasiva a cada cura.
      // 🧪 (2026-11-07) Con lo que calculó la pantalla de quien cura (`ef.curaExtra`, comun/duelo.js): la de quien recibe no lee un creep.
      const mas = ef && ef.curaExtra !== undefined ? Math.max(0, num(ef.curaExtra)) : curaMasDe(d.atacante && d.atacante.tokenId ? tokens.get(d.atacante.tokenId) : null, dueloEsArea(d)), cura = Math.round(num(spec.cura)) + mas;
      const ocupa = sup.desborda > 0 && typeof desbordaOcupada === 'function' ? desbordaOcupada(d, t) : null;   // 🕊 de a un aliado (P486)
      const r = await dueloCurar(t, cura, {desborda: sup.desborda > 0 && !ocupa, fuente: typeof desbordaFuente === 'function' ? desbordaFuente(d) : ''});
      const ocupaTxt = ocupa && (num(r.previo) + cura > num(r.nuevo)) ? ` · sin Vida extra: la de la Cura desbordante la tiene ${nombreDe(ocupa)}` : '';
      dueloCuraMomento(d, t, cura, r, mas);
      if(sup.aliento > 0 && r && !r.caido && !r.robada && !r.seca && !r.sinCura && (num(r.nuevo) > num(r.previo) || num(r.excedente) > 0)) await alientoPoner(t, d);
      return {nota: r.caido ? Combatiente.CAIDO_TXT : r.robada ? r.robada : r.seca ? `${Combatiente.sequiaTxt(num(r.nuevo) - num(r.previo))} (${fmt(r.previo)} → ${fmt(r.nuevo)})` : r.sinCura ? Combatiente.SIN_CURA_TXT : `+${cura} HP${mas ? ` (${fmt(spec.cura)} + ${fmt(mas)} de Manos de curandero)` : ''} (${fmt(r.previo)} → ${fmt(r.nuevo)})${ocupaTxt}`};
    }
    catch(err){ console.error('No se pudo aplicar la cura del duelo:', err); return {manual: true, nota: 'no se pudo curar solo: aplicalo a mano'}; }
  }
  // 💚 Manos de curandero (2026-11-06): una cura por turno que da (Regeneración del Bálsamo…) cura lo de área (+2) más en cada turno.
  if(num(spec.hpTurno) > 0 || num(spec.hp) > 0){
    const masT = ef && ef.curaExtra !== undefined ? Math.max(0, num(ef.curaExtra)) : curaMasDe(d.atacante && d.atacante.tokenId ? tokens.get(d.atacante.tokenId) : null, true);
    if(masT > 0){ if(spec.hpTurno !== undefined) spec.hpTurno = num(spec.hpTurno) + masT; else spec.hp = num(spec.hp) + masT; }
    if(sup.aliento > 0) await alientoPoner(t, d);   // 🕊 Escudo de aliento: también al ponerle una cura por turno (P486)
  }
  if(sup.bendicion > 0 && typeof PasivasSupport !== 'undefined') Object.assign(spec, PasivasSupport.conBendicion(spec, sup.bendicion));   // 🕊 Bendición duradera (P486)
  // Guantes del envenenador (2026-10-05): los venenos que pone quien atacó llevan esos stacks de más (un turno más y 1 de daño más por turno).
  // 🧪 (2026-11-07, el Envenenador contra un personaje en manos de su jugador): si el pedido trae los stacks de más que calculó la pantalla de
  // quien atacó (`ef.stacksExtra`, comun/duelo.js), van esos — la pantalla del jugador que defiende puede aplicar el efecto y no lee el equipo
  // privado de un creep (le daba 0: llegaba Veneno ×3 en vez de ×4). Sin el dato (un pedido viejo), se calcula acá como antes.
  const vn = /veneno/i.test(String(spec.nombre || '')) ? (ef && ef.stacksExtra !== undefined ? Math.max(0, Math.round(num(ef.stacksExtra))) : venenistaDe(d.atacante)) : 0;
  if(vn > 0){
    const base = Math.max(1, num(spec.stacks) || num(((EstadosAplicar.DEBUFFS || []).find(x => x.nombre === spec.nombre) || {}).stacks) || 1);
    spec.stacks = base + vn;
  }
  const veces = spec.nombre === 'Armadura rota' ? Math.max(1, num(spec.stacks) || 1) : 1;
  const unico = spec.nombre === 'Armadura rota' ? {nombre: 'Armadura rota', ...(spec.item && t.tipo !== 'creep' ? {item: spec.item} : {})} : spec;   // (`item`: el escudo que paró el disparo, js/26)
  if(t.tipo === 'creep'){
    // 🛡 Sin armadura, nada que romper (2026-11-14): ni estado ni escritura.
    const scSin = spec.nombre === 'Armadura rota' && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null;
    if(scSin && !EstadosAplicar.creepTieneArmadura(scSin)) return {nota: `Rompe armadura: ${EstadosAplicar.SIN_ARMADURA_TXT}`, sinEfecto: true};
    const res = await modificarCreep(t.fichaId, sc => {
      let r = {ok: false};
      for(let i = 0; i < veces; i++) r = EstadosAplicar.aplicarACreep(sc, unico);
      const e = (sc.estados || []).find(x => x && x.nombre === unico.nombre);   // con cuánto quedó (si ya tenía, se acumula: 2026-10-06)
      return {...r, total: e ? Number(e.stacks) || 0 : 0};
    });
    const sumado = EstadosAplicar.texto(unico) + (veces > 1 ? ` ×${veces}` : '');
    const total = res && res.total > Math.max(1, num(unico.stacks) || 1) * veces ? ` → ahora ×${res.total}` : '';
    if(res && res.sinArmadura) return {nota: `Rompe armadura: ${EstadosAplicar.SIN_ARMADURA_TXT}`, sinEfecto: true};   // 🛡 (2026-11-14)
    if(res && !res.ok && res.vaquita) return {nota: `no entró: lo espantó la vaquita de San Antonio${res.vaquita.deAnillo ? ' del anillo' : ''} (${sumado} no le hizo efecto)`};   // 🐞 (2026-12-04)
    return res && res.ok ? {nota: sumado + total} : {nota: 'no entró: ' + ((res && res.motivo) || 'está protegido')};
  }
  // 🛡 Sin armadura puesta, el Rompe armadura de un golpe no tiene efecto (dueño, 2026-10-29: «no tiene efecto, no tiene armadura»): en un personaje la
  // rotura va a las piezas de armadura (el escudo, solo con Parry o Bloqueo, que llegan con `item`).
  if(spec.nombre === 'Armadura rota' && !spec.item && !String(t.fichaId).includes(SEP_INVOCACION) && !(await pjTieneArmadura(t.fichaId)))
    return {nota: `Rompe armadura: ${EstadosAplicar.SIN_ARMADURA_TXT}`, sinEfecto: true};
  // 🛡 (2026-11-09, la cola de pruebas: el GM leía «le llegó a su ficha: Sangrado» de un personaje que estaba Invulnerable y no lo recibió):
  // con lo que publica la ficha (sus estados), si algo lo frena (Invulnerable, Inmunidad a CC, Sangre pura…) el duelo lo dice. El aviso igual
  // viaja (la ficha decide con lo suyo, por si lo publicado está atrasado).
  let frena = '';
  try{ frena = Combatiente.inmunidad(structuredClone(((vinculo(t) || {}).resumen || {}).estados || []), EstadosAplicar.componer(unico), null) || ''; }catch(e){ frena = ''; }
  for(let i = 0; i < veces; i++) await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: unico, origen: `${d.atacante.nombre} · ${ef.nombre}`});
  if(frena) return {nota: `no entró: ${frena === 'Invulnerable' ? 'está Invulnerable' : frena === 'Marcado' ? 'está Marcado' : 'lo frena ' + frena} (${EstadosAplicar.texto(unico)}${veces > 1 ? ` ×${veces}` : ''} no le hizo efecto)`};
  // 🐞 (2026-12-04, la cola: «que el cuadro del duelo lo diga») con una vaquita en lo que publica la ficha, el primer estado malo no entra: la ficha
  // la espanta al recibir el aviso (FichaAcciones.aplicarEstadoRecibido) y el duelo lo cuenta así, no «le llegó a su ficha».
  try{
    const ests = ((vinculo(t) || {}).resumen || {}).estados || [];
    const vaq = ests.filter(e => Combatiente.esVaquita(e));
    if(vaq.length && EstadosAplicar.componer(unico).polaridad === 'debuff'){
      const anillo = vaq.some(e => e.vaquitaAnillo) ? ' del anillo' : '';
      if(veces <= 1) return {nota: `no entró: lo espantó la vaquita de San Antonio${anillo} (${EstadosAplicar.texto(unico)} no le hizo efecto)`};
      return {nota: `la vaquita de San Antonio${anillo} espantó el primero; le llegó a su ficha: ${EstadosAplicar.texto(unico)}${veces > 2 ? ` ×${veces - 1}` : ''}`};
    }
  }catch(e){}
  return {nota: 'le llegó a su ficha: ' + EstadosAplicar.texto(unico) + (veces > 1 ? ` ×${veces}` : '')};
}
// 🔧 La pieza que se gasta al perder el Bloqueo (2026-11-11): {nombre, antes, despues, max} leída de la ficha, o null si no se pudo (el duelo
// muestra entonces el texto de siempre, sin números). `item: 'parry'` = el escudo puesto o la única pieza con la que se puede parar (como la ficha).
async function pjDurabilidadPieza(fichaId, itemId){
  try{
    await cargarPiezas(BN_PIEZAS);
    const l = await FichaGuardado.cargar(fbDb, fbRutaCampana(`fichas/${fichaId}`));
    if(!l || !l.S) return null;
    const S = l.S, inv = S.inventario || [];
    let it = null;
    if(itemId === 'parry'){
      it = inv.find(x => x && x.equipado && FichaCalculo.esEscudoItem(x) && !FichaCalculo.itemRoto(x));
      if(!it){ const c = FichaCombate.armasYEscudosParaParry(S); it = c.length === 1 ? c[0].item : null; }
    }else it = inv.find(x => x && x.id === itemId);
    if(!it || !FichaCalculo.durableItem(it)) return null;
    const antes = FichaCalculo.durActual(it);
    return {nombre: String(it.nombre || '').slice(0, 80), antes, despues: Math.max(0, antes - 1), max: FichaCalculo.durMax(it)};
  }catch(err){ console.error('No se pudo mirar la durabilidad de la pieza:', err); return null; }
}
// ¿Tiene puesta alguna pieza de armadura que se pueda romper? (lee la ficha una vez; ante la duda, sí: la ficha avisa igual)
async function pjTieneArmadura(fichaId){
  try{
    await cargarPiezas(BN_PIEZAS);
    const l = await FichaGuardado.cargar(fbDb, fbRutaCampana(`fichas/${fichaId}`));
    if(!l || !l.S) return true;
    return (l.S.inventario || []).some(i => i && i.equipado && FichaCalculo.esArmaduraItem(i) && FichaCalculo.durActual(i) > 0);
  }catch(err){ console.error('No se pudo mirar la armadura del personaje:', err); return true; }
}

// Demora (Tipo 10, dueño 2026-10-03): baja al golpeado 1 lugar en el orden de turnos, definitivo (el turno sigue con quien lo tenía).
// `lugares` (2026-10-26, el Cascotazo: Demora 2): cuántos lugares baja. Desde el 2026-10-29 (dueño: «que la demora, cuando funciona, esté
// automatizada»), los dos casos que antes quedaban a mano también: si ya jugó esta ronda baja igual (aunque pase al que tiene el turno: sigue
// contando como que jugó, no le vuelve a tocar) y si es su propio turno, baja cuando lo termina (`iniciativa.demoras`, js/04).
async function dueloDemora(tokenId, lugares, por){
  const n = Math.max(1, Math.round(num(lugares)) || 1), txt = k => `${k} lugar${k === 1 ? '' : 'es'}`;
  const orden = iniciativa.orden.slice();
  const i = orden.findIndex(o => o.id === tokenId);
  if(i < 0) return {manual: true, nota: 'no está en el orden de turnos: a mano'};
  if(i === orden.length - 1){   // (2026-11-05, dueño: «que muestre una animación donde el nombre intenta bajar, pero se choca con el borde»)
    demoraAviso(tokenId, 'ultimo', {por});
    return {nota: 'ya era el último del orden de turnos: no puede bajar más'};
  }
  if(i === iniciativa.turno && !iniciativa.libre){
    const demoras = {...(iniciativa.demoras || {})};
    demoras[tokenId] = Math.round(num(demoras[tokenId])) + n;
    if(!(await guardarIniciativa({demoras}))) return {manual: true, nota: `es su turno: bajalo ${txt(n)} a mano cuando termine`};
    demoraAviso(tokenId, 'al-terminar', {lugares: demoras[tokenId], por});
    return {nota: `es su turno: baja ${txt(demoras[tokenId])} en el orden de turnos cuando lo termine`};
  }
  const j = Math.min(i + n, orden.length - 1);
  const activo = orden[iniciativa.turno] ? orden[iniciativa.turno].id : null;
  const [x] = orden.splice(i, 1); orden.splice(j, 0, x);
  const turno = activo ? Math.max(0, orden.findIndex(o => o.id === activo)) : iniciativa.turno;
  const ya = new Set(iniciativa.actuaron || []);
  if(i < iniciativa.turno && j > turno) ya.add(tokenId);   // ya jugó y queda después del que juega: no le vuelve a tocar en esta ronda
  if(!(await guardarIniciativa({orden: ordenSerial(orden), turno, actuaron: [...ya]}))) return {manual: true, nota: 'no se pudo mover en el orden de turnos: a mano'};
  demoraAviso(tokenId, 'ahora', {lugares: j - i, desde: i + 1, hasta: j + 1, yaJugo: i < iniciativa.turno, por});
  return {nota: `baja ${txt(j - i)} en el orden de turnos (${i + 1}.º → ${j + 1}.º)${i < iniciativa.turno ? ': ya jugó esta ronda, se nota en la próxima' : ''}`};
}

/* ⏬ El Aviso de la Demora (dueño, 2026-10-29: «si alguien me aplica demora, tiene que aparecer un anuncio: fuiste demorado, tu posición en la
   tabla…»): a quien juega con el demorado (su dueño, o quien tiene 🎮 su control; un creep, al GM), al centro con «Entendido»; los demás lo ven
   en la Crónica. `caso`: 'ahora' (bajó al instante), 'al-terminar' (le llegó en su propio turno: baja cuando lo termine) o 'aplicada' (terminó
   ese turno y bajó, iniciativaSiguiente en js/04). `o` = {lugares, desde, hasta, yaJugo, por}. */
function demoraAviso(tokenId, caso, o){
  const t = tokens.get(tokenId);
  if(!t || typeof momentoAbrir !== 'function') return;
  o = o || {};
  const creep = t.tipo === 'creep', nombre = nombreDe(t);
  const publico = nombreEnOrden(t);   // 👑 un personaje escondido se nombra igual: el GM sabe quién es (js/29, 2026-11-30)
  const quien = publico ? nombre : 'Alguien';
  const k = Math.max(1, Math.round(num(o.lugares)) || 1), lug = `${k} lugar${k === 1 ? '' : 'es'}`;
  const por = o.por ? String(o.por) : '';
  const f = creep ? null : fichasPub.get(String(t.fichaId || '').split(SEP_INVOCACION)[0]);
  // Un creep: solo la Crónica. El GM ya lo ve en el duelo («✔ Aplicado · baja…»), y un Aviso al centro le tapaba los otros efectos por aplicar.
  const para = creep ? '' : ((f && f.resumen && f.resumen.control) || t.duenoUid || '');
  // En segunda persona para el jugador («Fuiste demorado»); en tercera para la Crónica.
  const textos = vos => caso === 'ultimo'
      ? `${vos ? 'Ya estabas' : 'Ya estaba'} último en el orden de turnos: ${vos ? 'no podés' : 'no puede'} bajar más.`
    : caso === 'al-terminar'
      ? `${vos ? 'Es tu turno: cuando lo termines, bajás' : 'Es su turno: cuando lo termine, baja'} ${lug} en el orden de turnos.`
    : caso === 'aplicada'
      ? `${vos ? 'Terminó tu turno y, por la Demora, bajaste' : 'Terminó su turno y, por la Demora, bajó'} ${lug}: ${vos ? 'ahora estás' : 'ahora está'} ${o.hasta}.º en el orden de turnos.`
      : `${vos ? 'Bajás' : 'Baja'} ${lug} en el orden de turnos: ${vos ? 'ahora estás' : 'ahora está'} ${o.hasta}.º (${vos ? 'estabas' : 'estaba'} ${o.desde}.º).${o.yaJugo ? (vos ? ' Ya jugaste esta ronda: se nota en la próxima.' : ' Ya jugó esta ronda: se nota en la próxima.') : ''}`;
  const vos = !creep, titulo = caso === 'aplicada' ? `${quien} bajó en el orden de turnos (Demora)` : `${quien} fue demorado${por ? ` por ${por}` : ''}`;
  const anim = caso === 'al-terminar' ? {} : caso === 'ultimo' ? {demoraToken: tokenId, demoraChoca: true} : {demoraToken: tokenId, demoraMovio: true};   // ⏬ la lista de turnos animada en todas las pantallas (js/100)
  if(creep){ momentoAbrir({tipo: 'demora', icono: '⏬', titulo, resultado: textos(false), estado: 'listo', datos: {chico: true, ...anim}}); return; }
  momentoAbrir({tipo: 'demora', icono: '⏬', titulo, resultado: textos(false), estado: 'listo',
    datos: {...(para ? {paraUid: para} : {}), ...anim, aviso: true, boton: 'Entendido',
      pasos: [{titulo: vos ? (caso === 'aplicada' ? '⏬ Bajaste en el orden de turnos' : '⏬ Fuiste demorado') : `⏬ ${nombre} ${caso === 'aplicada' ? 'bajó en el orden de turnos' : 'fue demorado'}`, texto: textos(vos)}],
      veredicto: {tono: 'malo', grande: 'Demora', chico: caso === 'ultimo' ? 'ya estaba último: no baja' : caso === 'al-terminar' ? `baja ${lug} al terminar el turno` : `${o.hasta}.º en el orden de turnos`}}});
}

/* 💨 Arrojo (ex Envión, 2026-10-26, dueño: «sube en uno en la tabla de iniciativas»): sube `lugares` (1) en el orden de turnos. No pasa por encima del que tiene el
   turno (si ya es el siguiente, o es el del turno, no sube); si ya actuó esta ronda, sube igual (le sirve para la próxima); el primero no sube. */
async function dueloAdelanto(tokenId, lugares){
  const n = Math.max(1, Math.round(num(lugares)) || 1), txt = k => `${k} lugar${k === 1 ? '' : 'es'}`;
  const orden = iniciativa.orden.slice();
  const i = orden.findIndex(o => o.id === tokenId);
  if(i < 0) return {manual: true, nota: 'no está en el orden de turnos: a mano'};
  if(i === 0) return {nota: 'ya era el primero del orden de turnos'};
  if(i === iniciativa.turno) return {nota: 'es su turno: no sube'};
  const piso = i > iniciativa.turno ? iniciativa.turno + 1 : 0;   // no pasa por encima del que tiene el turno
  const j = Math.max(i - n, piso);
  if(j >= i) return {nota: 'ya es el siguiente en jugar: no sube más'};
  const activo = orden[iniciativa.turno] ? orden[iniciativa.turno].id : null;
  const [x] = orden.splice(i, 1); orden.splice(j, 0, x);
  const turno = activo ? Math.max(0, orden.findIndex(o => o.id === activo)) : iniciativa.turno;
  if(!(await guardarIniciativa({orden, turno}))) return {manual: true, nota: 'no se pudo mover en el orden de turnos: a mano'};
  // ⏫ La misma animación que la Demora, para arriba (2026-11-05, dueño: «si hubiera algún efecto inverso a demora… debería aplicar la misma ruta de animación»).
  { const t = tokens.get(tokenId);
    if(t && typeof momentoAbrir === 'function'){
      const publico = nombreEnOrden(t), quien = publico ? nombreDe(t) : 'Alguien';
      momentoAbrir({tipo: 'demora', icono: '⏫', titulo: `${quien} sube en el orden de turnos`, resultado: `Sube ${txt(i - j)}: ahora está ${j + 1}.º (estaba ${i + 1}.º).`,
        estado: 'listo', datos: {chico: true, demoraToken: tokenId, adelantoMovio: true}}); } }
  return {nota: `sube ${txt(i - j)} en el orden de turnos (${i + 1}.º → ${j + 1}.º)${i < iniciativa.turno ? ': ya jugó esta ronda, le sirve para la próxima' : ''}`};
}

// Le manda un pedido del duelo (opciones de defensa, tirar, contraatacar) al iframe de la ficha o de las Acciones del creep de ese lado, sin mostrarlo.
function dueloRelayMapa(l, msg){
  const creep = l.tipo === 'creep';
  const id = creep ? l.ref : String(l.ref).split(SEP_INVOCACION)[0];
  const marco = $('#botonera-marco');
  // GM Tools tiene todos los creeps: sirve el que esté cargado, sea cual sea el creep.
  if(botonera.herramienta === (creep ? 'gm' : 'ficha') && (creep || botonera.fichaId === id)){
    if(botonera.lista) MensajesMapa.alMarco(marco, msg); else botonera.pendiente = msg;   // cargando: se manda al estar lista
    return;
  }
  // Se carga SIN abrir nada (?precarga=1, paso 4): si no, la Botonera o las Acciones aparecerían encima del duelo.
  botonera = {herramienta: creep ? 'gm' : 'ficha', fichaId: id, invId: '', lista: false, pendiente: msg, completa: false, precarga: true};
  marco.src = sinCache(creep
    ? `../gm-toolset/gm-tools.html?partida=${encodeURIComponent(FB_CAMPANA)}&modo=acciones&precarga=1`
    : `../ficha-personaje/ficha.html?partida=${encodeURIComponent(FB_CAMPANA)}&modo=botonera&precarga=1#${encodeURIComponent(id)}`);
}
// Abrir más rápido (paso 4, etapa 1): un rato después de entrar, el mapa carga de antemano la ficha propia (jugador) o GM
// Tools (GM), sin abrir nada; la primera Botonera o Acciones ya no espera la carga.
function precargarMarco(){
  if(botonera.herramienta || !$('#botonera-capa').hidden) return;   // ya hay algo cargado o abierto
  const marco = $('#botonera-marco');
  if(soyGM){
    botonera = {herramienta: 'gm', fichaId: '', invId: '', lista: false, pendiente: null, completa: false, precarga: true};
    marco.src = sinCache(`../gm-toolset/gm-tools.html?partida=${encodeURIComponent(FB_CAMPANA)}&modo=acciones&precarga=1`);
    return;
  }
  const id = fichaPrincipalId();
  if(!id) return;
  botonera = {herramienta: 'ficha', fichaId: id, invId: '', lista: false, pendiente: null, completa: false, precarga: true};
  marco.src = sinCache(`../ficha-personaje/ficha.html?partida=${encodeURIComponent(FB_CAMPANA)}&modo=botonera&precarga=1#${encodeURIComponent(id)}`);
}

$('#botonera-cargando-x').onclick = () => { cerrarBotonera(); botonera = {herramienta: '', fichaId: '', lista: false}; $('#botonera-marco').src = 'about:blank'; };

/* ✨ Lo sagrado (2026-10-13, Smite del Support, dueño: «doble contra no-muertos»): contra un creep de tipo no-muerto o demonio, el daño de la
   habilidad tira el doble de dados (1d4 → 2d4). El tipo es el de la tarjeta pública del creep (`vinculo(t).tipoCriatura`). */
function sagradoContra(ataque, t){
  const v = vinculo(t), tc = String((v && v.tipoCriatura) || '').toLowerCase();
  if(!['no-muerto', 'demonio'].includes(tc)) return ataque;
  const formula = String(ataque.hab.dano.formula || '').replace(/(\d*)d(\d+)/i, (m, n, k) => `${2 * (num(n) || 1)}d${k}`);
  mesaLinea(`✨ ${ataque.hab.nombre} contra ${nombreDe(t)} (${tc}): lo sagrado le pega el doble (${formula})`, 'recordatorio');
  return {...ataque, hab: {...ataque.hab, nombre: ataque.hab.nombre, dano: {...ataque.hab.dano, formula}}};
}

/* 🎬 Dónde está un token en la pantalla, para que el cuadro del duelo nazca de él y vuelva a él (comun/duelo.js, dueño 2026-11-03). null si en
   esta pantalla no se ve (oculto para un jugador, en la niebla, en sigilo: no se delata) o si quedó fuera de la vista: ahí el cuadro sale del centro. */
window.dueloOrigenPantalla = tokenId => {
  const t = typeof tokens !== 'undefined' && tokens.get ? tokens.get(tokenId) : null;
  if(!t || (t.oculto && !soyGM) || (typeof tokenVisiblePorNiebla === 'function' && !tokenVisiblePorNiebla(t))) return null;
  const c = hexCentro(t.col, t.fila), r = lienzo.getBoundingClientRect();
  const x = r.left + c.x * vista.zoom + vista.x, y = r.top + c.y * vista.zoom + vista.y;
  if(x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
  return {x, y};
};
