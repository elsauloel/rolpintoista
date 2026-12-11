/* ---------- ⚡ Botones de las habilidades Flash (2026-10-21, dueño: «rastrear las habilidades auditadas y automatizadas que tengan Flash… y
   crearles un botón»; eligió Blindaje, Shield, Estoicismo y Shockwave) ----------
   POR FAMILIAS (2026-12-11, dueño, P461: «si son tantas y cada una tiene su propio botón… tiene una proyección al infinito… mostrar n cantidad de
   botones… y después agruparlas… repetir emojis para habilidades que tengan efectos dentro de un mismo universo conceptual»; «vamos con familia y
   un tope»): un botón por familia, con un emoji para todas las de esa familia — 🛡️ Protección (Blindaje, Shield, Estoicismo), 💥 Onda (Shockwave,
   Sonic Boom) y 🐂 Arremetida (Takle) —. Si en la familia hay una sola lista, tocarlo la usa; si hay varias (o varios personajes), pregunta cuál.
   TOPE: si arriba se juntan más de FLASH_TOPE botones, las familias y el ✨ de los creeps (js/71) se juntan en uno solo, ⚡ Flash, que abre la
   lista de todas. Los que cambian una tirada (💪 Empower, 🐈‍⬛ Enyetar, 🧚 Golpe de suerte, 🧿 Mal de ojo, 🃏 Wildcard) no se juntan: siguen en
   la columna del cuadro del duelo cuando vienen al caso (comun/flotantes.js).
   Quién ve qué: quien maneja a un personaje que tiene una de estas habilidades (lo publica su resumen: `resumen.flashBotones`,
   comun/ficha-resumen.js), en combate, si le alcanza el SP (en turno ajeno, lo de turno ajeno). Tocarla la ejecuta como desde la Botonera
   (FichaAcciones.ejecutarHabilidad): pregunta lo que haga falta y cobra. */
const FLASH_TOPE = 6;
const FLASH_FAMILIAS = {
  proteccion: {flot: 'proteccion', icono: '🛡️', nombre: 'Protección', claves: ['tanque-blindaje', 'support-shield', 'warrior-estoicismo']},
  onda: {flot: 'onda', icono: '💥', nombre: 'Onda', claves: ['tanque-shockwave', 'tanque-sonic-boom']},
  arremetida: {flot: 'arremetida', icono: '🐂', nombre: 'Arremetida', claves: ['tanque-takle']},
};
const FLASH_BOTONES = {
  'tanque-blindaje': {nombre: 'Blindaje', que: 'un escudo de 8 sobre vos, antes del golpe'},
  'support-shield': {nombre: 'Shield', que: 'un escudo de 14 a vos o a un aliado'},
  'warrior-estoicismo': {nombre: 'Estoicismo', que: '+1 a las Res. a crítico y +2 Defensa'},
  'tanque-shockwave': {nombre: 'Shockwave', que: 'onda alrededor: Pajaritos a los que pierden'},
  'tanque-sonic-boom': {nombre: 'Sonic Boom', que: 'un golpe al piso en cono: Sentado a los que pierden'},
  'tanque-takle': {nombre: 'Takle', que: 'te desplazás hasta 2 casillas y atacás'},
};
let flashAgrupado = false;   // (js/71 lo mira: con el ⚡ juntando todo, el ✨ de los creeps no va aparte)
// La habilidad de ese personaje, si se puede usar ahora: {clave, id, costo, ajeno} o null.
function flashBotonDe(t, clave){
  const r = ((fichasPub.get(t.fichaId) || {}).resumen) || {};
  if(r.muerto) return null;
  const b = (r.flashBotones || []).find(x => x && x.clave === clave);
  if(!b) return null;
  const ajeno = typeof esSuTurno === 'function' && esSuTurno(idDeToken(t)) === false;
  const costo = ajeno ? (num(b.spAjeno) || num(b.sp) * 2) : num(b.sp);
  if(num(r.sp) < costo) return null;
  return {...b, costo, ajeno};
}
// Los personajes que manejo: el seleccionado primero.
function flashMisTokens(){
  if(modoMapa !== 'combate' || !fbUsuario) return [];
  const ok = t => t && t.tipo === 'pj' && t.fichaId && !String(t.fichaId).includes(SEP_INVOCACION) && puedoMover(t);
  const sel = seleccion ? tokens.get(seleccion) : null, out = [];
  if(ok(sel)) out.push(sel);
  for(const t of tokens.values()) if(ok(t) && t !== sel) out.push(t);
  return out;
}
// Lo que se puede usar ahora de una familia: [{t, b, clave}].
function flashListosDe(fam){
  const out = [];
  for(const t of flashMisTokens()) for(const clave of fam.claves){ const b = flashBotonDe(t, clave); if(b) out.push({t, b, clave}); }
  return out;
}
const flashFilaTxt = x => `${nombreDe(x.t)}: ${FLASH_BOTONES[x.clave].nombre}`;
const flashFilaDet = x => `${FLASH_BOTONES[x.clave].que} · ${fmt(x.b.costo)} SP${x.b.ajeno ? ' (Flash en turno ajeno)' : ''}`;
// Elegir cuál (cuando hay más de una): la lista de las de una familia, o de todas (⚡, con el ✨ de los creeps al final).
function flashElegir(icono, titulo, lista, conCreeps){
  const botones = lista.slice(0, 12).map(x => ({fila: true, texto: `${FLASH_FAMILIAS[flashFamiliaDe(x.clave)].icono} ${flashFilaTxt(x)}`, detalle: flashFilaDet(x),
    alClic: () => { AvisoCombate.cerrar(); flashBotonUsar(idDeToken(x.t), x.b); }}));
  if(conCreeps) botones.push({fila: true, texto: '✨ Flash de un creep', detalle: `${conCreeps} habilidad${conCreeps === 1 ? '' : 'es'} lista${conCreeps === 1 ? '' : 's'}`,
    alClic: () => { AvisoCombate.cerrar(); abrirFlashCreep(); }});
  botones.push({texto: 'Cancelar', sec: true, alClic: () => AvisoCombate.cerrar()});
  AvisoCombate.mostrar({icono, titulo, botones, texto: '¿Cuál?'});
}
const flashFamiliaDe = clave => Object.keys(FLASH_FAMILIAS).find(k => FLASH_FAMILIAS[k].claves.includes(clave));
function renderFlashBotones(){
  if(typeof Flotantes === 'undefined' || !Flotantes.flashFamilia) return;
  const porFam = Object.entries(FLASH_FAMILIAS).map(([k, fam]) => ({k, fam, l: flashListosDe(fam)}));
  const conAlgo = porFam.filter(x => x.l.length);
  const creeps = typeof flashCreepListos === 'function' ? flashCreepListos().length : 0;
  // Los demás botones de arriba que ya están (los que cambian tiradas, la moneda, el pacto…): cuentan para el tope, pero no se juntan.
  const propios = new Set(['flash-flotante', 'bendecir-flotante', ...Object.values(FLASH_FAMILIAS).map(f => `flash-${f.flot}-flotante`)]);
  const otros = (Flotantes.ORDEN || []).filter(id => !propios.has(id) && document.getElementById(id)).length;
  const flashN = conAlgo.length + (creeps ? 1 : 0);
  flashAgrupado = flashN > 1 && otros + flashN > FLASH_TOPE;
  if(flashAgrupado){
    porFam.forEach(x => Flotantes.flashFamilia(x.fam, null));
    if(Flotantes.bendecir) Flotantes.bendecir(null);
    const todos = conAlgo.flatMap(x => x.l);
    Flotantes.flashTodo({mostrar: true, sub: `${todos.length + creeps} habilidades Flash listas`, alClic: () => flashElegir('⚡', 'Flash', todos, creeps)});
    return;
  }
  Flotantes.flashTodo(null);
  porFam.forEach(({fam, l}) => {
    if(!l.length){ Flotantes.flashFamilia(fam, null); return; }
    const sub = l.length === 1 ? `${flashFilaTxt(l[0])} · ${flashFilaDet(l[0])}` : `${l.length} listas: ${[...new Set(l.map(x => FLASH_BOTONES[x.clave].nombre))].join(', ')}`;
    Flotantes.flashFamilia(fam, {mostrar: true, sub, alClic: () => l.length === 1 ? flashBotonUsar(idDeToken(l[0].t), l[0].b) : flashElegir(fam.icono, fam.nombre, l)});
  });
}
setInterval(() => { try{ renderFlashBotones(); }catch(e){} }, 1500);

// Ejecuta la habilidad como desde la Botonera (con su pregunta de Flash, el objetivo si hace falta y el cobro).
async function flashBotonUsar(tokenId, b){
  const yo = tokens.get(tokenId);
  if(!yo) return;
  abrirBotonera(yo.fichaId);
  for(let i = 0; i < 40 && !(bn && bn.fichaId === yo.fichaId && bn.S && bn.sesion && bn.sesion.cargada); i++) await new Promise(r => setTimeout(r, 150));
  if(!(bn && bn.S)){ toast('No se pudo abrir el personaje'); return; }
  const it = (bn.S.habilidades || []).find(h => h && (String(h.id) === String(b.id) || h.habClaseId === b.clave));
  if(!it){ toast(`${nombreDe(yo)} ya no tiene esa habilidad`); return; }
  FichaAcciones.ejecutarHabilidad(bn.S, it.id, undefined, false, bnHabUi());
}
