// js/09-grupos-botin-y-bitacora.js — tramo 9 de 12 del script de gm-tools.html (paso 5, nivel A: mismo código, en el mismo orden).
/* =========================================================
   Los creeps por mapa (pestañas) y tokens automáticos — comun/creeps-mapas.js
   (2026-10-02, pedido del dueño: "los grupos en realidad son mapas": antes eran grupos con nombre libre, vinculados a mano a un mapa.)
   Cada creep está en UN mapa (`sc.mapa`) o en la Reserva (''); las pestañas son los mapas de la partida, en el orden del panel de
   Mapas del mapa. «🗺 Mover a…» (en la tarjeta y en la ficha completa) lo muda de mapa con su token, como una piedrita. Para repetir
   un creep en otro mapa se lo duplica.
   ========================================================= */
const PESTANA_TODOS = '__todos';
let pestanaMapa = PESTANA_TODOS;   // la pestaña abierta: PESTANA_TODOS, '' (Reserva) o el id de un mapa
try{ const v = localStorage.getItem('gm-pestana-mapa-' + FB_CAMPANA); if(v !== null) pestanaMapa = v; }catch(e){}
const mapasGM = new Map();   // id → {nombre, creadoMs}
let mapasGMListos = false;
const mapasOrdenadosGM = () => CreepsMapas.ordenar(mapasGM);
// El mapa de un creep (si el suyo ya no existe, la Reserva).
function mapaDeCreepGM(sc){ return mapasGMListos ? CreepsMapas.mapaDe(sc, new Set(mapasOrdenadosGM().map(m => m.id))) : (sc.mapa || ''); }
function nombreDeMapaGM(id){ return id === CreepsMapas.RESERVA ? 'Reserva' : ((mapasGM.get(id) || {}).nombre || (id === CreepsMapas.PRINCIPAL ? 'Mapa 1' : 'Mapa')); }
function pasaPestana(sc){
  if(sc._borrador || sc._creando) return false;
  return (pestanaMapa === PESTANA_TODOS || mapaDeCreepGM(sc) === pestanaMapa) && pasaBusqueda(sc);
}
/* 🔍 Buscar creeps (2026-12-16, dueño: «debería aparecer una caja de texto para buscar creeps por nombre, rol, etc.»): dentro de la pestaña
   abierta (con «Todos los creeps», en todos). Mira el nombre, el rol (arquetipo), el tipo de criatura, el nivel («nivel 3», «lv 3»), las habilidades,
   las pasivas, el mapa y la nota. Sin tildes ni mayúsculas; varias palabras = todas tienen que estar. */
let busquedaCreeps = '';
const sinTildesGM = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function textoBuscableCreep(sc){
  const nombres = l => (Array.isArray(l) ? l : []).map(x => x && (x.nombre || x.name) || '').join(' ');
  let arq = '', tipo = '';
  try{ arq = CreepCalculo.arquetiposTxt(CreepCalculo.arquetipos(sc)); }catch(e){}
  try{ tipo = CreepCalculo.tipoNombre(CreepCalculo.tipoDe(sc)); }catch(e){}
  return sinTildesGM([sc.nombre, arq, tipo, sc.tipoCriatura, `nivel ${num(sc.nivel)} lv ${num(sc.nivel)} lv${num(sc.nivel)}`, nombres(sc.habilidades), nombres(sc.pasivas),
    nombreDeMapaGM(mapaDeCreepGM(sc)), sc.notas, sc.nota].join(' '));
}
function pasaBusqueda(sc){
  const q = sinTildesGM(busquedaCreeps).trim();
  if(!q) return true;
  // «nivel 3», «lv 3» o «lv3»: el nivel exacto (si no, el «3» suelto encontraba cualquier cosa con un 3).
  let resto = q, nivel = null;
  resto = resto.replace(/\b(?:nivel|niv|lv|lvl)\s*(\d+)\b/g, (m, n) => { nivel = +n; return ' '; }).trim();
  if(nivel !== null && num(sc.nivel) !== nivel) return false;
  if(!resto) return true;
  const t = textoBuscableCreep(sc);
  return resto.split(/\s+/).every(p => t.includes(p));
}
(function(){
  const inp = document.getElementById('creeps-buscar-txt');
  if(!inp) return;
  let reloj = null;
  inp.addEventListener('input', () => { clearTimeout(reloj); reloj = setTimeout(() => { busquedaCreeps = inp.value; renderAll(); }, 150); });
  inp.addEventListener('keydown', e => { if(e.key === 'Escape' && inp.value){ e.stopPropagation(); inp.value = ''; busquedaCreeps = ''; renderAll(); } });
})();
function mapaParaNuevo(){ return pestanaMapa === PESTANA_TODOS ? CreepsMapas.RESERVA : pestanaMapa; }
function fijarPestanaMapa(id){
  pestanaMapa = id;
  try{ localStorage.setItem('gm-pestana-mapa-' + FB_CAMPANA, id); }catch(e){}
  renderAll();
}
function renderMapasBarra(){
  const caja = $('#mapas-barra');
  if(!caja) return;
  const mapas = mapasOrdenadosGM();
  if(mapasGMListos && pestanaMapa !== PESTANA_TODOS && pestanaMapa !== CreepsMapas.RESERVA && !mapas.some(m => m.id === pestanaMapa)) pestanaMapa = PESTANA_TODOS;   // ese mapa se borró
  const reales = creepsReales();
  const cuenta = id => reales.filter(sc => id === PESTANA_TODOS || mapaDeCreepGM(sc) === id).length;
  // Que se lea que las pestañas son los mapas del tablero (2026-11-05, dueño: «que sea más claro que los grupos donde están los creeps son un
  // reflejo de los mapas del tablero»): el rótulo, «📡 en juego» (el publicado), un borde en el que el GM está mirando en el mapa y la Reserva explicada.
  const viendo = mapaViendoGM();
  const tab = (id, texto, titulo, extra) => `<button type="button" class="btn${pestanaMapa === id ? ' primary' : ''}${id === viendo && id !== PESTANA_TODOS && id !== CreepsMapas.RESERVA ? ' mapa-tab-viendo' : ''}" data-mapa-tab="${esc(id)}" style="padding:4px 10px;font-size:12.5px"${titulo ? ` title="${esc(titulo)}"` : ''}>${esc(texto)}${extra || ''} <span class="hint">${cuenta(id)}</span></button>`;
  const enUnMapa = pestanaMapa !== PESTANA_TODOS && pestanaMapa !== CreepsMapas.RESERVA;
  const faltan = enUnMapa ? reales.filter(sc => mapaDeCreepGM(sc) === pestanaMapa && !enTablero(sc)).length : 0;
  const tituloMapa = m => `El mapa «${m.nombre}» del tablero: acá están sus creeps${m.id === mapaActivoGM ? ' · es el que ven los jugadores ahora' : ''}${m.id === viendo ? ' · es el que estás mirando en el mapa' : ''}`;
  caja.innerHTML = `<div class="mapas-rotulo"><b>🗺 Mapas del tablero</b><span class="hint">Cada pestaña es un mapa del tablero: acá ves sus creeps. Si mudás un creep a otro mapa, su token se muda con él.</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px">
      ${tab(PESTANA_TODOS, 'Todos los creeps')}${mapas.map(m => tab(m.id, '🗺 ' + m.nombre, tituloMapa(m), m.id === mapaActivoGM ? ' <span class="mapa-en-juego">📡 en juego</span>' : '')).join('')}${tab(CreepsMapas.RESERVA, '🎒 Reserva', 'Los creeps guardados, que no están en ningún mapa del tablero', ' <span class="hint" style="font-size:11px">guardados, en ningún mapa</span>')}
      <button type="button" class="btn ghost" data-mapa-nuevo="1" style="padding:4px 10px;font-size:12.5px" title="Crear un mapa nuevo (un escenario de combate); aparece también en 🗺 Mapas del mapa">＋ Mapa</button>
      ${enUnMapa ? `<span style="margin-left:auto;display:flex;gap:6px;align-items:center">
        <button type="button" class="btn" data-mapa-estimado="1" title="Cuánto oro van a sacar aproximadamente si derrotan a todos los creeps de este mapa: su oro y la venta de lo que sueltan">💰 Botín estimado</button>
        <button type="button" class="btn ghost" data-mapa-ver="1" title="Abre el mapa «${esc(nombreDeMapaGM(pestanaMapa))}» en otra pestaña, para vos (no cambia lo que ven los jugadores)">Ver en el tablero ↗</button>
        ${faltan ? `<button type="button" class="btn primary" data-mapa-tokens="1" title="Pone en «${esc(nombreDeMapaGM(pestanaMapa))}» un token oculto por cada creep de este mapa que todavía no está en el tablero, en fila, en el centro de la vista">🎯 Poner en el tablero los que faltan (${faltan})</button>`
          : `<button type="button" class="btn" disabled title="Todos los creeps de este mapa ya tienen su token en el tablero">✔ Todos en el tablero</button>`}
        ${pestanaMapa !== CreepsMapas.PRINCIPAL ? `<button type="button" class="btn ghost" data-mapa-borrar="1" title="Borra «${esc(nombreDeMapaGM(pestanaMapa))}» con todo lo que tiene en el mapa (tokens y dibujos). Sus creeps no se borran: pasan a la Reserva">🗑 Borrar mapa</button>` : ''}</span>` : ''}
    </div>${enUnMapa ? estimadoCajaHtml(reales.filter(sc => mapaDeCreepGM(sc) === pestanaMapa)) : ''}`;
}
/* El recuadro «Si derrotan a todos» (2026-10-10, pedido del dueño: «cuando uno tiene abierto un mapa con los creeps cargados, que haya un
   recuadro donde se vea claramente cuánta experiencia va a dar ese combate si vencen a todos, cuánto oro estimado según la calculadora del
   drop y cuánto oro van a tener si venden todo el equipo que van a soltar»). Siempre a la vista debajo de las pestañas; los números son los
   de 💰 Botín estimado (CombateFin.estimar: el oro de cada creep sin el ±20 %, la venta de su equipo y su trofeo a mitad de precio y los
   consumibles al azar como valor esperado), que sigue abriendo el detalle creep por creep. Por jugador: entre las fichas de la partida. */
// Los personajes de la partida y quiénes no cuentan (👥, CombateFin.fuera: el que solo observa, el que hoy no vino).
let jugadoresListaGM = null, jugadoresFueraGM = new Set(), jugadoresCantPedido = 0;
function pedirJugadoresCant(){
  if(!fbDb || Date.now() - jugadoresCantPedido < 60000) return;
  jugadoresCantPedido = Date.now();
  Promise.all([fbDb.collection(fbRutaCampana('fichas')).get(), CombateFin.fuera(), EscalaCalidad.leer()]).then(([snap, afuera]) => {   // (+ el nivel del grupo, para la calidad del botín, N41)
    const lista = snap.docs.map(d => ({id: d.id, nombre: String(d.data().nombre || 'Sin nombre')})).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const cambio = JSON.stringify(lista) !== JSON.stringify(jugadoresListaGM) || [...afuera].join() !== [...jugadoresFueraGM].join();
    jugadoresListaGM = lista; jugadoresFueraGM = new Set(afuera);
    if(cambio) renderMapasBarra();
  }).catch(err => console.error('No se pudieron leer las fichas:', err));
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-estimado-pj]');
  if(!b) return;
  const id = b.dataset.estimadoPj;
  jugadoresFueraGM = new Set(await CombateFin.fueraCambiar(id, !jugadoresFueraGM.has(id)));
  renderMapasBarra();
});
function estimadoCajaHtml(lista){
  if(!lista.length || typeof CombateFin === 'undefined') return '';
  const est = CombateFin.estimar(lista, CATALOGO_EQUIPO);
  if(!est.filas.length) return `<div class="hint" style="margin:-4px 0 10px">💰 Ya se repartió lo de todos los creeps de este mapa.</div>`;
  pedirJugadoresCant();
  const r = n => fmt(Math.round(n)), venta = est.venta + est.drop, pjs = jugadoresListaGM || [], n = pjs.filter(p => !jugadoresFueraGM.has(p.id)).length;
  const dato = (icono, titulo, valor, nota, fuerte) => `<div style="flex:1 1 150px;min-width:140px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:${fuerte ? 'rgba(224,184,74,.12)' : 'rgba(255,255,255,.03)'}">
      <div class="hint" style="font-size:11.5px">${icono} ${titulo}</div><div style="font-size:19px;font-weight:800${fuerte ? ';color:#ffd76a' : ''}">${valor}</div>${nota ? `<div class="hint" style="font-size:11.5px">${nota}</div>` : ''}</div>`;
  return `<div id="estimado-caja" style="margin:0 0 12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(26,20,24,.5)">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b>🏁 Si derrotan a todos</b> <span class="hint">(${est.filas.length} creep${est.filas.length === 1 ? '' : 's'} de «${esc(nombreDeMapaGM(pestanaMapa))}»${lista.length > est.filas.length ? ` · ${lista.length - est.filas.length} ya repartido${lista.length - est.filas.length === 1 ? '' : 's'}, no se cuentan` : ''})</span>
      <button type="button" class="btn ghost" data-mapa-estimado="1" style="margin-left:auto;padding:3px 10px;font-size:12px" title="El detalle creep por creep: qué suelta cada uno y cuánto vale">Ver detalle</button></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${dato('⭐', 'Experiencia', `${r(est.xp)} XP`, n ? `~${r(Math.ceil(est.xp / n))} c/u entre ${n}` : '')}
      ${dato('🪙', 'Oro que sueltan', `~${r(est.oro)}`, '±20 % al tirarlo')}
      ${dato('🧰', 'Si venden todo lo que sueltan', `~${r(venta)}`, `equipo y trofeos ${r(est.venta)}${est.drop ? ` · consumibles al azar ~${r(est.drop)}` : ''}`)}
      ${dato('💰', 'Oro total', `~${r(est.total)} DDE`, n ? `~${r(est.total / n)} c/u entre ${n}` : '', true)}
    </div>
    ${pjs.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px"><span class="hint" style="font-size:11.5px">👥 Cuentan:</span>${pjs.map(p => {
      const no = jugadoresFueraGM.has(p.id);
      return `<button type="button" class="btn ghost" data-estimado-pj="${esc(p.id)}" title="${no ? 'No cuenta (observa o no vino): tocá para contarlo' : 'Cuenta: tocá para dejarlo afuera'}" style="padding:2px 9px;font-size:12px;${no ? 'opacity:.45;text-decoration:line-through' : 'border-color:#5fd08a'}">${no ? '✗' : '✓'} ${esc(p.nombre)}</button>`;
    }).join('')}<span class="hint" style="font-size:11px">· se recuerda en la partida (también para Escanear grupo y Finalizar combate)</span></div>` : ''}
    <div class="hint" style="font-size:11.5px;margin-top:6px">Lo que sueltan se cuenta a lo que paga una tienda (la mitad del precio de compra); si se lo quedan, vale como equipo.</div>
  </div>`;
}
function mapasGMEscuchar(){
  fbDb.collection(fbRutaCampana('mapas')).onSnapshot(snap => {
    mapasGM.clear();
    snap.docs.forEach(d => mapasGM.set(d.id, {nombre: String(d.data().nombre || 'Mapa').slice(0, 40), creadoMs: d.data().creado && d.data().creado.toMillis ? d.data().creado.toMillis() : 0}));
    mapasGMListos = true;
    renderAll();
    tokensGMEscuchar();
  }, err => console.error('Error escuchando la lista de mapas:', err));
  if(fbMiembro && fbMiembro.gm) fbDb.doc(fbRutaCampana('mapa/activo')).onSnapshot(sn => {
    const id = (sn.exists && sn.data().mapaId) || CreepsMapas.PRINCIPAL;
    if(id !== mapaActivoGM){ mapaActivoGM = id; renderMapasBarra(); }
  }, err => console.error('Error escuchando el mapa publicado:', err));
}
/* 🟢 / ⏸ ¿Está en el tablero? (2026-11-05, dueño: los tokens y los creeps de GM Tools van juntos): los tokens de creeps de cada mapa, en vivo.
   Solo se redibuja si cambia QUÉ creeps tienen token en un mapa (mover un token no redibuja nada). */
let mapaActivoGM = CreepsMapas.PRINCIPAL;
const tokensGM = new Map(), tokensGMEsc = new Map(), tokensGMInfo = new Map();   // tokensGMInfo: mapa → (creep → {oculto, revelado})
function tokensGMEscuchar(){
  if(!fbDb || !fbMiembro || !fbMiembro.gm) return;
  const ids = new Set(mapasOrdenadosGM().map(m => m.id));
  for(const [id, corte] of tokensGMEsc) if(!ids.has(id)){ try{ corte(); }catch(e){} tokensGMEsc.delete(id); tokensGM.delete(id); tokensGMInfo.delete(id); }
  ids.forEach(id => {
    if(tokensGMEsc.has(id)) return;
    const ruta = id === CreepsMapas.PRINCIPAL ? 'tokens' : `mapas/${id}/tokens`;
    tokensGMEsc.set(id, fbDb.collection(fbRutaCampana(ruta)).onSnapshot(sn => {
      const set = new Set(), info = new Map();
      sn.docs.forEach(d => { const t = d.data(); if(t && t.tipo === 'creep' && t.fichaId){ set.add(t.fichaId); const ya = info.get(t.fichaId); info.set(t.fichaId, {oculto: !!t.oculto && (!ya || ya.oculto), revelado: !!t.revelado || !!(ya && ya.revelado)}); } });
      tokensGMInfo.set(id, info);   // 💀 ¿lo ven los jugadores? (gmCaidaPublica, js/11)
      const antes = tokensGM.get(id), firma = x => [...x].sort().join('|');
      tokensGM.set(id, set);
      if(!antes || firma(antes) !== firma(set)) renderAll();
    }, err => console.error('Error escuchando los tokens del mapa', id, err)));
  });
}
const tokensListosGM = id => tokensGM.has(id);
function enTablero(sc){ const m = mapaDeCreepGM(sc); return m !== CreepsMapas.RESERVA && !!(tokensGM.get(m) && tokensGM.get(m).has(sc.id)); }
// El mapa que el GM está mirando en el mapa (el mapa lo guarda en `mapa-viendo`; sin eso, sigue al publicado).
function mapaViendoGM(){
  let v = null; try{ v = localStorage.getItem('mapa-viendo'); }catch(e){}
  return v && (v === CreepsMapas.PRINCIPAL || mapasGM.has(v)) ? v : mapaActivoGM;
}
window.addEventListener('storage', e => { if(e.key === 'mapa-viendo') renderMapasBarra(); });
// «Ver en el tablero ↗»: el mapa en otra pestaña, mirando ese mapa (solo el GM; no publica nada).
function verMapaEnTablero(id){
  try{ localStorage.setItem('mapa-viendo', id); }catch(e){}
  window.open('../vtt-hexgrid/mapa.html?partida=' + encodeURIComponent(FB_CAMPANA), '_blank');
  renderMapasBarra();
}
// ¿Crear su token? (2026-10-09, pedido del dueño: «si ya están en un mapa y no está creado el token, al agregarlo que pregunte»). Se llama al
// crear, duplicar o agregar un creep: si quedó en un mapa (no en la Reserva), pregunta y lo pone oculto en ese mapa (TokensAuto.crear se
// saltea los que ya tienen token ahí). Espera un momento para que el creep se dibuje (y se guarde) antes de preguntar.
function ofrecerTokenEnMapa(sc){
  if(!sc || !fbDb || !fbMiembro || !fbMiembro.gm || MODO_ACCIONES) return;
  const mapaId = mapaDeCreepGM(sc);
  if(!mapaId || mapaId === CreepsMapas.RESERVA) return;
  setTimeout(async () => {
    if(!S.creeps.includes(sc) || sc._borrador || sc._creando) return;
    if(!(await Confirmar.preguntar(`¿Querés crear el token de ${nombreLimpioCreep(sc)} en el mapa «${nombreDeMapaGM(mapaId)}»?\n\nQueda oculto a los jugadores hasta que lo muestres.`, {titulo: 'Crear token', icono: '🎯', si: 'Crear token'}))) return;
    try{
      const r = await TokensAuto.crear([{nombre: nombreLimpioCreep(sc), color: sc.color, tipo: 'creep', fichaId: sc.id, oculto: true}], {mapaId});
      toast(r.creados ? `🎯 Token de ${nombreLimpioCreep(sc)} en «${nombreDeMapaGM(mapaId)}», oculto a los jugadores` : `${nombreLimpioCreep(sc)} ya tenía su token en ese mapa`);
    }catch(err){
      console.error('No se pudo crear el token:', err);
      toast('No se pudo crear el token — mirá la consola');
    }
  }, 400);
}
async function crearTokensDelMapa(){
  if(!fbDb || !fbMiembro || !fbMiembro.gm){ toast('Sin conexión con la partida como GM'); return; }
  const mapaId = pestanaMapa, lista = creepsReales().filter(sc => mapaDeCreepGM(sc) === mapaId && !enTablero(sc));   // solo los que faltan
  if(!lista.length){ toast(`Todos los creeps de «${nombreDeMapaGM(mapaId)}» ya están en el tablero`); return; }
  try{
    const r = await TokensAuto.crear(lista.map(sc => ({nombre: nombreLimpioCreep(sc), color: sc.color, tipo: 'creep', fichaId: sc.id, oculto: true})), {mapaId});
    toast(r.creados ? `🎯 ${r.creados} token(s) en «${nombreDeMapaGM(mapaId)}», ocultos a los jugadores${r.salteados ? ` · ${r.salteados} ya estaban` : ''}` : `Todos los creeps de «${nombreDeMapaGM(mapaId)}» ya tienen su token`);
  }catch(err){
    console.error('No se pudieron crear los tokens:', err);
    toast('No se pudieron crear los tokens — mirá la consola');
  }
}
// ＋ Mapa nuevo: el asistente paso a paso común (comun/asistente-mapa.js). `marcado`: el creep que pidió el mapa nuevo («Mover a… ＋ mapa
// nuevo»), que arranca marcado. Devuelve el id del mapa (o null si se canceló); los creeps marcados se mudan acá.
function pedirMapaNuevo(marcado){
  return new Promise(resolver => {
    const creeps = creepsReales().map(sc => ({id: sc.id, nombre: nombreLimpioCreep(sc), donde: nombreDeMapaGM(mapaDeCreepGM(sc))}));
    AsistenteMapa.abrir({nombre: `Mapa ${mapasGM.size + 1}`, creeps, marcados: marcado ? [marcado] : [], alCrear: async r => {
      let id;
      try{ id = await CreepsMapas.crearMapa(r.nombre); }
      catch(err){ console.error('No se pudo crear el mapa:', err); toast('No se pudo crear el mapa'); return false; }
      if(!mapasGM.has(id)) mapasGM.set(id, {nombre: r.nombre, creadoMs: Date.now()});   // hasta que llegue de Firebase
      for(const cid of r.creeps){ const sc = S.creeps.find(s => s.id === cid); if(sc) await moverCreepAMapa(sc, id); }
      resolver(id);
      ofrecerResetGM(r.creeps.map(cid => S.creeps.find(s => s.id === cid)));
    }, alCancelar: () => resolver(null)});
  });
}
// Mudar un creep a otro mapa (o a la Reserva), con su token: si tenía uno, aparece oculto en el mapa nuevo y se va del viejo.
// ↺ Los que ya pelearon, después de mudarlos (comun/creeps-mapas.js, 2026-12-22).
async function ofrecerResetGM(lista){
  const l = (lista || []).filter(CreepsMapas.usado);
  if(!l.length || !(await CreepsMapas.preguntarReset(l.map(nombreLimpioCreep)))) return;
  l.forEach(x => { const sc = S.creeps.find(s => s.id === x.id); if(sc) CreepCalculo.resetear(sc); });
  renderAll();
  toast(`↺ ${l.map(nombreLimpioCreep).join(', ')}: como nuevo${l.length === 1 ? '' : 's'}`);
}
async function moverCreepAMapa(sc, destino){
  if(mapaDeCreepGM(sc) === destino) return;
  sc.mapa = destino;
  renderAll();
  if(!fbDb || !fbMiembro || !fbMiembro.gm){ toast(`🗺 ${nombreLimpioCreep(sc)} → ${nombreDeMapaGM(destino)}`); return; }
  try{
    const r = await CreepsMapas.mudarTokens({id: sc.id, nombre: nombreLimpioCreep(sc), color: sc.color}, destino);
    toast(`🗺 ${nombreLimpioCreep(sc)} → ${nombreDeMapaGM(destino)}${r.creado ? ' (con su token, oculto)' : r.borrados ? ' (su token salió del mapa)' : ''}`);
  }catch(err){
    console.error('No se pudo mudar el token del creep:', err);
    toast('Se movió de mapa, pero no se pudo mudar su token — movelo a mano en el mapa');
  }
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if(!b) return;
  if(b.dataset.mapaTab !== undefined){ fijarPestanaMapa(b.dataset.mapaTab); return; }
  if(b.dataset.mapaNuevo){ const id = await pedirMapaNuevo(); if(id) fijarPestanaMapa(id); return; }
  if(b.dataset.mapaTokens){ crearTokensDelMapa(); return; }
  if(b.dataset.mapaVer){ verMapaEnTablero(pestanaMapa); return; }
  if(b.dataset.mapaEstimado){ abrirBotinEstimado(); return; }
  if(b.dataset.mapaBorrar){ borrarMapaGM(pestanaMapa); return; }
});
// 🗑 Borrar mapa (2026-10-13, pedido del dueño: «se debería poder borrar desde GM Tools también»): el mismo borrado que el 🗺 Mapas del mapa
// (comun/creeps-mapas.js). Sus creeps quedan en la Reserva (mapaDeCreepGM ya los manda ahí cuando su mapa no existe).
async function borrarMapaGM(id){
  if(!id || id === PESTANA_TODOS || id === CreepsMapas.RESERVA || id === CreepsMapas.PRINCIPAL) return;
  if(!fbDb || !fbMiembro || !fbMiembro.gm){ toast('Sin conexión con la partida como GM'); return; }
  const nombre = nombreDeMapaGM(id), creeps = creepsReales().filter(sc => mapaDeCreepGM(sc) === id);
  if(!(await CreepsMapas.confirmarBorrado(nombre))) return;
  try{
    await CreepsMapas.borrarMapa(id);
    creeps.forEach(sc => { sc.mapa = CreepsMapas.RESERVA; });
    fijarPestanaMapa(PESTANA_TODOS);
    toast(`"${nombre}" borrado${creeps.length ? ` · sus ${creeps.length} creep${creeps.length === 1 ? '' : 's'} pasaron a la Reserva` : ''}`);
  }catch(err){
    console.error('No se pudo borrar el mapa:', err);
    toast(err && err.paso === 'mapa' && err.code === 'permission-denied' ? `Se vació "${nombre}", pero el mapa no se pudo borrar: faltan pegar las reglas nuevas de Firestore` : 'No se pudo borrar el mapa');
  }
}
// 💰 Botín estimado de la pestaña abierta (2026-10-04): comun/combate-fin.js (estimar), el mismo que muestra el mapa en 🗺 Mapas.
function abrirBotinEstimado(){
  const lista = creepsReales().filter(sc => mapaDeCreepGM(sc) === pestanaMapa);
  $('#veritem-titulo').textContent = `💰 Botín estimado · ${nombreDeMapaGM(pestanaMapa)}`;
  $('#veritem-body').innerHTML = CombateFin.estimadoHtml(CombateFin.estimar(lista, CATALOGO_EQUIPO), nombreDeMapaGM(pestanaMapa));
  $('#veritem-baja').style.display = 'none';
  verItemActual = null;
  $('#scrim-ver-item').classList.add('open');
}
document.addEventListener('change', async e => {
  const t = e.target;
  if(t.dataset.mapaCreep === undefined) return;
  const sc = S.creeps.find(s => s.id === t.dataset.mapaCreep);
  if(!sc) return;
  let destino = t.value;
  if(destino === '__mudar') return;
  if(destino === '__nuevo'){
    await pedirMapaNuevo(sc.id);   // si lo deja marcado, el asistente ya lo muda
    renderAll(); return;
  }
  await moverCreepAMapa(sc, destino);
  if(destino !== CreepsMapas.RESERVA) ofrecerResetGM([sc]);
});
// Dónde está el creep y «Mudar a…» (2026-11-05, dueño: que se lea que el mapa es el del tablero): «📍 <Mapa> · 🟢 en el tablero» (tiene su
// token) o «⏸ fuera del tablero», o «🎒 En la Reserva»; al lado, el desplegable para mudarlo (con su token). compacto: el de la tarjeta.
function mapaEstadoTxt(sc){
  const actual = mapaDeCreepGM(sc);
  if(actual === CreepsMapas.RESERVA) return '🎒 En la Reserva';
  return `📍 ${nombreDeMapaGM(actual)}${!tokensListosGM(actual) ? '' : enTablero(sc) ? ' · 🟢 en el tablero' : ' · ⏸ fuera del tablero'}`;
}
function mapaSelectHtml(sc, compacto){
  const actual = mapaDeCreepGM(sc);
  const ops = '<option value="__mudar" selected>Mudar a…</option>'
    + [...mapasOrdenadosGM(), {id: CreepsMapas.RESERVA, nombre: '🎒 Reserva'}].filter(m => m.id !== actual)
      .map(m => `<option value="${esc(m.id)}">${esc(m.id === CreepsMapas.RESERVA ? m.nombre : '🗺 ' + m.nombre)}</option>`).join('')
    + '<option value="__nuevo">＋ mapa nuevo…</option>';
  const estado = `<span class="mapa-estado" title="${actual === CreepsMapas.RESERVA ? 'Guardado: no está en ningún mapa del tablero' : enTablero(sc) ? 'Su token está en este mapa del tablero' : 'Está en este mapa, pero todavía sin token en el tablero'}">${esc(mapaEstadoTxt(sc))}</span>`;
  const sel = `<select class="mapa-creep" data-mapa-creep="${sc.id}" title="Mudarlo a otro mapa del tablero (su token se muda con él) o a la Reserva">${ops}</select>`;
  return compacto ? `${estado}${sel}` : `<div class="mini-f" style="margin-bottom:8px"><label>En el tablero</label><div class="mapa-fila">${estado}${sel}</div></div>`;
}
// Los grupos viejos pasan a ser mapas, una vez (comun/creeps-mapas.js, migrar): al entrar el GM, con los creeps ya leídos.
async function gmMigrarGrupos(){
  let vacios = [];
  try{ vacios = JSON.parse(localStorage.getItem('gm-grupos-extra-' + FB_CAMPANA) || '[]'); }catch(e){}
  try{
    const r = await CreepsMapas.migrar(creepsReales(), {vacios: Array.isArray(vacios) ? vacios : []});
    try{ localStorage.removeItem('gm-grupos-extra-' + FB_CAMPANA); localStorage.removeItem('gm-grupo-activo-' + FB_CAMPANA); }catch(e){}
    renderAll();
    if(r.cambiados || r.creados) toast(`🗺 Los grupos pasaron a ser mapas: ${r.cambiados} creep(s) ubicados${r.creados ? ` · ${r.creados} mapa(s) nuevo(s)` : ''}`);
  }catch(err){ console.error('No se pudieron pasar los grupos a mapas:', err); }
  gmReconciliarMapas();
}
// 🔗 Cada creep en el mapa de su token (2026-11-05, dueño: «los tokens y la ficha de los creeps de GM Tools deben estar vinculados… la mayor parte del
// juego va a suceder a través del mapa»): al entrar el GM, los creeps cuyo mapa no coincide con el de su token pasan a ese mapa (el guardado de
// siempre los sube). Los que tienen tokens en dos mapas los pregunta el mapa (vtt-hexgrid/js/101); acá solo se avisa.
async function gmReconciliarMapas(){
  try{
    const {por, ids} = await CreepsMapas.tokensPorCreep();
    const r = CreepsMapas.correcciones(creepsReales(), por, ids);
    r.cambios.forEach(c => { const sc = S.creeps.find(x => x.id === c.id); if(sc) sc.mapa = c.a; });
    if(r.cambios.length){ renderAll(); toast(`🔗 ${r.cambios.length} creep(s) pasaron al mapa donde está su token`); console.log('🔗 Creeps puestos en el mapa de su token:', r.cambios); }
    if(r.dobles.length) toast(`🔗 ${r.dobles.map(d => nombreLimpioCreep(S.creeps.find(x => x.id === d.id) || {nombre: 'Un creep'})).join(', ')}: con token en más de un mapa. Abrí el mapa para elegir dónde queda.`);
  }catch(err){ console.error('No se pudieron revisar los mapas de los creeps:', err); }
}

/* =========================================================
   Botín pendiente (GM): lo que los jugadores no tomaron → "Despojar"
   campanas/<id>/botin/*: un doc por ítem ({nombre, json, despojos, tomadoPor, tomadoNombre}).
   Despojar suma los despojos de lo que quedó, los reparte entre los jugadores elegidos (hacia arriba) como
   recompensas (la ficha las aplica sola) y borra el botín.
   ========================================================= */
let botinGM = {...CombateFin.nuevoBotin(), escucha: null};   // las reglas y el dibujo, en comun/combate-fin.js (A6a)
function botinEscuchar(){
  if(botinGM.escucha || !fbDb || !fbMiembro) return;
  botinGM.escucha = fbDb.collection(fbRutaCampana('botin')).onSnapshot(snap => {
    botinGM.docs = snap.docs.map(d => ({id: d.id, ...d.data()}));
    if($('#scrim-botin-gm').classList.contains('open')) renderBotinGM();
  }, err => console.error('No se pudo escuchar el botín:', err));
}
/* Estado del combate (campanas/<id>/combate/actual): el botón 🎁 Despojos solo se habilita con el botín publicado. */
let combateActual;   // undefined = todavía no se leyó; null = no hay combate
function combateEscuchar(){
  fbDb.doc(fbRutaCampana('combate/actual')).onSnapshot(snap => {
    combateActual = snap.exists ? snap.data() : null;
    actualizarBotonDespojos();
    if(!(combateActual && combateActual.estado === 'publicado') && $('#scrim-botin-gm').classList.contains('open') && !botinGM.ocupado) $('#scrim-botin-gm').classList.remove('open');
  }, err => console.error('Error escuchando el estado del combate:', err));
}
function actualizarBotonDespojos(){
  const b = $('#btn-botin');
  if(b) b.disabled = !(combateActual && combateActual.estado === 'publicado');
}
async function abrirBotinGM(){
  if(combateActual === undefined && fbDb){
    try{ const s = await fbDb.doc(fbRutaCampana('combate/actual')).get(); combateActual = s.exists ? s.data() : null; }catch(err){ combateActual = null; }
  }
  if(!(combateActual && combateActual.estado === 'publicado')){ toast('No hay botín publicado: se habilita cuando confirmás el fin de un combate con ítems'); return; }
  botinEscuchar();
  $('#scrim-botin-gm').classList.add('open');
  renderBotinGM();
  if(botinGM.jugadores === null && fbDb && fbMiembro){
    try{
      botinGM.jugadores = await CombateFin.jugadoresBotin();
      const afuera = await CombateFin.fuera();   // 👥 los inactivos no cuentan para los despojos (2026-10-14, dueño)
      botinGM.incluidos = new Set(botinGM.jugadores.filter(j => !afuera.has(j.id)).map(j => j.id));
    }catch(err){ botinGM.jugadores = []; console.error(err); }
    renderBotinGM();
  }
}
function renderBotinGM(){
  const v = CombateFin.botinVista(botinGM);
  $('#botin-gm-cuerpo').innerHTML = v.html;
  $('#botin-gm-despojar').disabled = botinGM.ocupado;
  $('#botin-gm-despojar').textContent = v.boton;
}
$('#botin-gm-cuerpo').addEventListener('change', e => { if(CombateFin.botinCambio(botinGM, e.target)) renderBotinGM(); });
$('#botin-gm-cuerpo').addEventListener('click', e => {
  const b = e.target.closest('[data-botin-ver]');
  if(b){ const it = CombateFin.botinItem(botinGM, b.dataset.botinVer); if(it) verItemDatos(it); }
});
async function despojarBotin(){
  const res = await CombateFin.despojar(botinGM, {combateActual, confirmar: texto => Confirmar.preguntar(texto), alEmpezar: renderBotinGM});
  if(!res) return;
  if(res.error){ toast(res.error); renderBotinGM(); return; }
  toast(res.mensaje);
  $('#scrim-botin-gm').classList.remove('open');
}
$('#botin-gm-despojar').onclick = despojarBotin;
$('#botin-gm-x').onclick = () => $('#scrim-botin-gm').classList.remove('open');
$('#botin-gm-cerrar').onclick = () => $('#scrim-botin-gm').classList.remove('open');
document.addEventListener('click', e => { if(e.target.closest('#btn-botin')) abrirBotinGM(); });
// 📦 Vender el baúl común y repartir el oro entre los personajes que cuentan (2026-10-14, comun/combate-fin.js venderBaul).
document.addEventListener('click', async e => {
  const b = e.target.closest('#btn-vender-baul');
  if(!b || b.disabled) return;
  b.disabled = true;
  try{
    const r = await CombateFin.venderBaul({confirmar: texto => Confirmar.preguntar(texto, {titulo: 'Vender el baúl común', icono: '📦', si: 'Vender y repartir', no: 'Cancelar'})});
    if(r && r.error) toast(r.error);
    else if(r) toast(`📦 Vendido por ${fmt(r.total)} DDE: ${fmt(r.cada)} para cada uno de los ${r.n}`);
  }catch(err){ console.error('No se pudo vender el baúl:', err); toast('No se pudo vender el baúl — mirá la consola'); }
  finally{ b.disabled = false; }
});

/* =========================================================
   BITÁCORA DEL GM (privada, Firebase)
   campanas/<partida>/gmBitacora/<página> = {nombre, creado, creadoUid, creadoPor}
   campanas/<partida>/gmBitacora/<página>/entradas/<id> =
     {texto, uid, autor, creado, editado?, editadoUid?, editadoPor?}
   Mismo formato que la bitácora de los jugadores (ficha.html), pero solo la
   lee y escribe el GM. Cada entrada va en el color de su autor.
   ========================================================= */
const GBIT_COLORES = ['#E0A458', '#8EE6A8', '#7FB3F0', '#F08FA8', '#C9A8F5', '#F2D16B', '#6FD6C8', '#F0A36F'];
const gbit = {paginas: [], activa: '', entradas: [], corteEntradas: null, editando: '', escuchando: false};

function gbitColor(uid){
  let h = 0;
  for(const ch of String(uid || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GBIT_COLORES[h % GBIT_COLORES.length];
}
function gbitFecha(ts){
  if(!ts || !ts.toDate) return '';
  const d = ts.toDate();
  return `${d.getDate()}/${d.getMonth() + 1}`;
}
function gbitEscuchar(){
  if(gbit.escuchando) return;
  gbit.escuchando = true;
  try{ gbit.activa = localStorage.getItem('gbit-activa-' + FB_CAMPANA) || ''; }catch(e){}
  fbDb.collection(fbRutaCampana('gmBitacora')).orderBy('creado').onSnapshot(snap => {
    gbit.paginas = snap.docs.map(d => ({id: d.id, ...d.data()}));
    if(!gbit.paginas.some(p => p.id === gbit.activa)) gbitElegir(gbit.paginas.length ? gbit.paginas[0].id : '');
    else if(!gbit.corteEntradas) gbitElegir(gbit.activa);
    else gbitRender();
  }, err => {
    console.error('Error escuchando la bitácora del GM:', err);
    $('#gbit-estado').textContent = 'No se pudo leer la bitácora del GM. ¿Están publicadas las reglas nuevas de Firestore?';
  });
}
function gbitElegir(id){
  gbit.activa = id;
  gbit.editando = '';
  try{ localStorage.setItem('gbit-activa-' + FB_CAMPANA, id); }catch(e){}
  if(gbit.corteEntradas){ gbit.corteEntradas(); gbit.corteEntradas = null; }
  gbit.entradas = [];
  if(id){
    gbit.corteEntradas = fbDb.collection(fbRutaCampana(`gmBitacora/${id}/entradas`)).orderBy('creado')
      .onSnapshot(snap => {
        gbit.entradas = snap.docs.map(d => ({id: d.id, ...d.data({serverTimestamps: 'estimate'})}));
        const lista = $('#gbit-entradas');
        const alFondo = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 30;
        gbitRender();
        if(alFondo) lista.scrollTop = lista.scrollHeight;
      }, err => console.error('Error escuchando las entradas de la bitácora del GM:', err));
  }
  gbitRender();
}
function gbitRender(){
  const tabs = $('#gbit-tabs'), lista = $('#gbit-entradas');
  const conectado = !!(gbit.escuchando && fbDb && fbMiembro && fbMiembro.gm);
  $('#gbit-add').disabled = !conectado;
  $('#gbit-sumar').disabled = !conectado || !gbit.activa;
  $('#gbit-nueva').disabled = !conectado || !gbit.activa;
  if(!conectado){
    tabs.innerHTML = '';
    lista.innerHTML = '<div class="bit-vacia">Sin conexión con la partida como GM: la bitácora del GM no está disponible.</div>';
    return;
  }
  // No redibujar las pestañas mientras se les cambia el nombre.
  if(!tabs.contains(document.activeElement)){
    tabs.innerHTML = gbit.paginas.map(p => `
      <div class="bit-tab ${p.id === gbit.activa ? 'active' : ''}" data-gbit-pagina="${esc(p.id)}">
        <input class="bit-tab-name" data-gbit-nombre="${esc(p.id)}" value="${esc(p.nombre || 'Página')}" maxlength="40" title="Clic para abrir · editá el nombre y apretá Enter">
        <button type="button" class="bit-tab-x" data-gbit-borrar-pagina="${esc(p.id)}" title="Borrar página">×</button>
      </div>`).join('');
  }
  if(!gbit.paginas.length){
    lista.innerHTML = '<div class="bit-vacia">Todavía no hay páginas. Tocá "+ Página" para empezar tu bitácora.</div>';
    return;
  }
  if(!gbit.entradas.length){
    lista.innerHTML = '<div class="bit-vacia">Esta página está vacía: sumá lo primero abajo.</div>';
    return;
  }
  // No redibujar mientras se corrige una entrada (se perdería lo escrito).
  if(gbit.editando && lista.querySelector('textarea[data-gbit-edicion]')) return;
  lista.innerHTML = gbit.entradas.map(en => {
    const color = gbitColor(en.uid);
    const firma = `${esc(en.autor || '?')} · ${gbitFecha(en.creado)}` +
      (en.editadoPor ? ` · editado por ${esc(en.editadoPor)} ${gbitFecha(en.editado)}` : '');
    if(en.id === gbit.editando){
      return `<div class="bit-entrada" style="border-left-color:${color};flex-direction:column">
        <textarea data-gbit-edicion="${esc(en.id)}">${esc(en.texto || '')}</textarea>
        <div style="display:flex;margin-top:4px;gap:6px">
          <button type="button" class="btn ghost" data-gbit-guardar="${esc(en.id)}">Guardar</button>
          <button type="button" class="btn ghost" data-gbit-cancelar="1">Cancelar</button>
        </div>
      </div>`;
    }
    return `<div class="bit-entrada" style="border-left-color:${color}">
      <div class="bit-texto" style="color:${color}">${esc(en.texto || '')} <span class="bit-firma">(${firma})</span></div>
      <div class="bit-botones">
        <button type="button" class="iconbtn" data-gbit-editar="${esc(en.id)}" title="Corregir">✎</button>
        <button type="button" class="iconbtn" data-gbit-borrar="${esc(en.id)}" title="Borrar">✕</button>
      </div>
    </div>`;
  }).join('');
}
async function gbitNuevaPagina(){
  if(!fbDb || !fbMiembro || !fbMiembro.gm) return;
  try{
    const ref = await fbDb.collection(fbRutaCampana('gmBitacora')).add({
      nombre: `Página ${gbit.paginas.length + 1}`,
      creado: firebase.firestore.FieldValue.serverTimestamp(),
      creadoUid: fbUsuario.uid,
      creadoPor: fbMiembro.nombre,
    });
    gbitElegir(ref.id);
    setTimeout(() => { const i = document.querySelector(`[data-gbit-nombre="${ref.id}"]`); if(i){ i.focus(); i.select(); } }, 300);
  }catch(err){
    console.error('No se pudo crear la página del GM:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo crear la página');
  }
}
async function gbitSumar(){
  const campo = $('#gbit-nueva');
  const texto = campo.value.trim();
  if(!texto || !gbit.activa || !fbDb || !fbMiembro) return;
  campo.disabled = true;
  try{
    await fbDb.collection(fbRutaCampana(`gmBitacora/${gbit.activa}/entradas`)).add({
      texto: texto.slice(0, 4000),
      uid: fbUsuario.uid,
      autor: fbMiembro.nombre,
      creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    campo.value = '';
    const lista = $('#gbit-entradas');
    setTimeout(() => { lista.scrollTop = lista.scrollHeight; }, 50);
  }catch(err){
    console.error('No se pudo sumar a la bitácora del GM:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: faltan publicar las reglas nuevas de Firestore' : 'No se pudo sumar a la bitácora');
  }finally{
    campo.disabled = false;
    campo.focus();
  }
}
async function gbitGuardarEdicion(id){
  const campo = document.querySelector(`textarea[data-gbit-edicion="${id}"]`);
  if(!campo) return;
  const texto = campo.value.trim();
  if(!texto){ toast('Si querés sacarla, usá ✕'); return; }
  try{
    await fbDb.doc(fbRutaCampana(`gmBitacora/${gbit.activa}/entradas/${id}`)).update({
      texto: texto.slice(0, 4000),
      editado: firebase.firestore.FieldValue.serverTimestamp(),
      editadoUid: fbUsuario.uid,
      editadoPor: fbMiembro.nombre,
    });
    gbit.editando = '';
    gbitRender();
  }catch(err){
    console.error('No se pudo corregir la entrada del GM:', err);
    toast('No se pudo guardar la corrección');
  }
}
async function gbitBorrarPagina(id){
  const p = gbit.paginas.find(x => x.id === id);
  if(!(await Confirmar.preguntar(`¿Borrar la página "${p ? p.nombre : ''}" con todo lo que tiene?`, {titulo: 'Borrar', si: 'Borrar', peligro: true}))) return;
  try{
    const entradas = await fbDb.collection(fbRutaCampana(`gmBitacora/${id}/entradas`)).get();
    const lote = fbDb.batch();
    entradas.docs.forEach(d => lote.delete(d.ref));
    lote.delete(fbDb.doc(fbRutaCampana(`gmBitacora/${id}`)));
    await lote.commit();
  }catch(err){
    console.error('No se pudo borrar la página del GM:', err);
    toast('No se pudo borrar la página');
  }
}
function gbitAbrir(){
  $('#scrim-gbit').classList.add('open');
  gbitRender();
}
function gbitCerrar(){ $('#scrim-gbit').classList.remove('open'); }
$('#btn-gbit').onclick = gbitAbrir;
$('#gbit-x').onclick = gbitCerrar;
$('#gbit-cerrar').onclick = gbitCerrar;
$('#gbit-add').onclick = gbitNuevaPagina;
$('#gbit-sumar').onclick = gbitSumar;
$('#gbit-nueva').addEventListener('keydown', e => {
  if(e.key === 'Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); gbitSumar(); }
});
$('#gbit-tabs').addEventListener('click', e => {
  const borrar = e.target.closest('[data-gbit-borrar-pagina]');
  if(borrar){ gbitBorrarPagina(borrar.dataset.gbitBorrarPagina); return; }
  const tab = e.target.closest('[data-gbit-pagina]');
  if(tab && tab.dataset.gbitPagina !== gbit.activa) gbitElegir(tab.dataset.gbitPagina);
});
$('#gbit-tabs').addEventListener('change', e => {
  const input = e.target.closest('[data-gbit-nombre]');
  if(!input) return;
  const nombre = input.value.trim().slice(0, 40);
  if(!nombre) return;
  fbDb.doc(fbRutaCampana(`gmBitacora/${input.dataset.gbitNombre}`)).update({nombre})
    .catch(err => { console.error('No se pudo renombrar la página del GM:', err); toast('No se pudo renombrar la página'); });
});
$('#gbit-tabs').addEventListener('keydown', e => {
  if(e.key === 'Enter' && e.target.matches('[data-gbit-nombre]')){ e.preventDefault(); e.target.blur(); }
});
$('#gbit-entradas').addEventListener('click', async e => {
  const editar = e.target.closest('[data-gbit-editar]');
  if(editar){
    gbit.editando = editar.dataset.gbitEditar;
    gbitRender();
    const campo = document.querySelector(`textarea[data-gbit-edicion="${gbit.editando}"]`);
    if(campo){ campo.focus(); campo.setSelectionRange(campo.value.length, campo.value.length); }
    return;
  }
  const guardar = e.target.closest('[data-gbit-guardar]');
  if(guardar){ gbitGuardarEdicion(guardar.dataset.gbitGuardar); return; }
  if(e.target.closest('[data-gbit-cancelar]')){ gbit.editando = ''; gbitRender(); return; }
  const borrar = e.target.closest('[data-gbit-borrar]');
  if(borrar){
    if(!(await Confirmar.preguntar('¿Borrar esta entrada de la bitácora del GM?', {titulo: 'Borrar', si: 'Borrar', peligro: true}))) return;
    fbDb.doc(fbRutaCampana(`gmBitacora/${gbit.activa}/entradas/${borrar.dataset.gbitBorrar}`)).delete()
      .catch(err => { console.error('No se pudo borrar la entrada del GM:', err); toast('No se pudo borrar'); });
  }
});
gbitRender();  // estado inicial: sin conexión hasta entrar a la partida

let toastT;
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(()=>t.classList.remove('show'), 2400);
  registrarEvento(msg);
}

/* 🖼 Encuadrar la imagen de un creep (2026-10-30): la parte que se ve en su token y en su tarjeta 🪪 del mapa. */
async function encuadrarImagenCreep(sc){
  if(!sc || !sc.imagen || typeof recortarImagen !== 'function') return false;
  try{
    const r = await recortarImagen(sc.imagen, {lado: 240, tope: 120000, encuadre: sc.imagenEncuadre, conEncuadre: true});
    sc.imagenEncuadre = r.encuadre;
    renderAll();
    toast('🖼 Encuadre guardado: así se ve en el token y en la tarjeta del mapa');
    return true;
  }catch(err){ if(err && err.message !== 'cancelado'){ console.error(err); toast('No se pudo encuadrar la imagen'); } return false; }
}
/* 🖼 Ver la imagen de un creep (dueño, 2026-10-30: «cuando cliques esa imagen se vea la imagen completa y ahí mismo haya un botón de encuadrar… o elegir
   una nueva imagen»): la imagen entera, con lo que se ve en el mapa marcado, y los botones. Sin imagen, va directo a elegir una. */
// ✔ Guardar / Cancelar (dueño, 2026-10-30: «si el único botón para terminar esta edición es "cerrar" genera la duda de si se guardan o no los
// cambios»): `original` = la imagen y el encuadre de cuando se abrió (se conserva al volver de Encuadrar o de Elegir otra); Cancelar los repone.
let verImagenPendiente = null;   // {scId, original}: se eligió otra imagen desde acá; al terminar de encuadrarla, la ventana vuelve
function verImagenCreep(scId, original){
  const sc = S.creeps.find(s => s.id === scId);
  if(!sc) return;
  original = original || {imagen: sc.imagen, imagenEncuadre: sc.imagenEncuadre ? structuredClone(sc.imagenEncuadre) : undefined};
  verImagenPendiente = null;
  const elegir = () => document.querySelector(`[data-imginput="${scId}"]`)?.click();
  if(!sc.imagen){ elegir(); return; }
  const viejo = document.getElementById('ver-imagen-creep'); if(viejo) viejo.remove();
  const f = document.createElement('div');
  f.id = 'ver-imagen-creep';
  f.className = 'recorte-scrim';
  f.innerHTML = `<div class="recorte-caja" style="max-width:min(640px,calc(100vw - 32px))">
    <p class="recorte-titulo">${esc(nombreLimpioCreep(sc))}: la imagen completa</p>
    <div style="position:relative;display:inline-block;max-width:100%"><img src="${sc.imagen}" alt="" style="display:block;max-width:100%;max-height:60vh;border-radius:var(--r)"><div data-marco style="position:absolute;border:2px solid var(--brass);box-shadow:0 0 0 9999px rgba(0,0,0,.45);pointer-events:none"></div></div>
    <p class="recorte-ayuda">El recuadro es lo que se ve en su token y en su tarjeta del mapa.</p>
    <div class="fila recorte-botones" style="flex-wrap:wrap">
      <button type="button" class="btn" data-vi="cancelar" title="Vuelve a la imagen y el encuadre que tenía al abrir esta ventana">Cancelar</button>
      <button type="button" class="btn" data-vi="otra">📁 Elegir otra imagen</button>
      <button type="button" class="btn" data-vi="encuadrar">🖼 Encuadrar</button>
      <button type="button" class="btn primary" data-vi="guardar">✔ Guardar</button>
    </div></div>`;
  document.body.appendChild(f);
  const im = f.querySelector('img'), marco = f.querySelector('[data-marco]');
  const ubicar = () => {
    const w = im.clientWidth, h = im.clientHeight, nw = im.naturalWidth || 1, nh = im.naturalHeight || 1, k = w / nw, min = Math.min(nw, nh), e = sc.imagenEncuadre;
    const lado = (e && num(e.t) > 0 ? num(e.t) * min : min) * k;
    const x = e && num(e.t) > 0 ? num(e.x) * nw * k : (w - lado) / 2, y = e && num(e.t) > 0 ? num(e.y) * nh * k : (h - lado) / 2;
    Object.assign(marco.style, {left: x + 'px', top: y + 'px', width: lado + 'px', height: lado + 'px'});
  };
  if(im.complete) ubicar(); else im.onload = ubicar;
  const cerrar = () => { document.removeEventListener('keydown', tecla, true); f.remove(); };
  const cambio = () => sc.imagen !== original.imagen || JSON.stringify(sc.imagenEncuadre || null) !== JSON.stringify(original.imagenEncuadre || null);
  const cancelar = () => {
    cerrar();
    if(!cambio()) return;
    sc.imagen = original.imagen;
    if(original.imagenEncuadre) sc.imagenEncuadre = structuredClone(original.imagenEncuadre); else delete sc.imagenEncuadre;
    renderAll();
    toast('↩ Volvió la imagen de antes');
  };
  const tecla = ev => { if(ev.key === 'Escape'){ ev.stopImmediatePropagation(); cancelar(); } };
  document.addEventListener('keydown', tecla, true);
  f.addEventListener('pointerdown', ev => { if(ev.target === f) cancelar(); });
  f.querySelectorAll('[data-vi]').forEach(b => b.onclick = async () => {
    const q = b.dataset.vi;
    if(q === 'cancelar'){ cancelar(); return; }
    cerrar();
    if(q === 'guardar'){ if(cambio()) toast('🖼 Imagen guardada: así se ve en el token y en la tarjeta del mapa'); return; }
    if(q === 'otra'){ verImagenPendiente = {scId, original}; elegir(); }
    else if(q === 'encuadrar'){ await encuadrarImagenCreep(sc); verImagenCreep(scId, original); }
  });
}

document.addEventListener('change', async e => {
  if(e.target.dataset.imginput === undefined) return;
  const scId = e.target.dataset.imginput;
  const file = e.target.files[0];
  e.target.value = '';
  if(!file) return;
  const sc = S.creeps.find(x=>x.id===scId);
  if(!sc) return;
  try{
    sc.imagen = await fileToDataURL(file, 480, 0.85);
    delete sc.imagenEncuadre;
    renderAll();
    // 🖼 El encuadre (dueño, 2026-10-30: «en la instancia de cambiar imagen, ya debe aparecer la opción del enmarcado que se va a ver en la tarjeta del
    // mapa»): se guarda la imagen entera y aparte qué parte se ve (`imagenEncuadre`), así se puede volver a encuadrar. Cancelar = el centro.
    await encuadrarImagenCreep(sc);
    // Si se eligió desde la ventana de la imagen completa, vuelve ahí (con ✔ Guardar / Cancelar).
    if(verImagenPendiente && verImagenPendiente.scId === scId) verImagenCreep(scId, verImagenPendiente.original);
  }catch(err){
    toast('No se pudo cargar esa imagen');
  }
});

