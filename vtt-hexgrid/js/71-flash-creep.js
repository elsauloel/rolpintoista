/* ---------- ✨ Flash de un creep, con el botón instantáneo del GM (2026-10-24, dueño) ----------
   «Para este skill el GM debería tener el botón instantáneo disponible no sólo durante el turno del creep sino todo el tiempo, también en la columna
   anexa al menú de duelos». Una habilidad de creep marcada `flash` (Bendecir el arma; el Mal de ojo y el Desarmar tienen el suyo: js/60, js/62) se
   puede usar desde el botón fijo ✨ (Flotantes.bendecir): arriba, con los demás, y en la columna «Podés usar» del duelo abierto (comun/flotantes.js
   los muda solos). Al tocarlo se elige qué creep y qué habilidad y, después, a quién (sus aliados en su Rango; primero el que ataca en el duelo abierto, que su golpe la usa si
   llega antes de tirar el daño, aunque ya haya tirado el PdG: js/13 cargaAlGolpeAbierto) y se ejecuta como desde sus Acciones (acEjecutarHab, js/12: en turno ajeno cobra el doble). */
// Los creeps del mapa con una habilidad Flash propia lista: [{id (token), t, sc, h}].
function flashCreepListos(){
  if(!soyGM) return [];
  const out = [];
  for(const [id, t] of tokens.entries()){
    if(t.tipo !== 'creep') continue;
    const sc = creepPrivadoDe(t.fichaId);
    if(!sc || num(sc.hp) <= 0) continue;
    (sc.habilidades || []).forEach(h => {
      if(!h || !h.flash || h.malDeOjo || h.desarmar) return;
      if(h.interponerse && !(typeof interponerObjetivos === 'function' && interponerObjetivos({id, t, sc, h}).length)) return;   // 🛡 solo con un aliado atacado cerca (js/78)
      let motivo = '';
      try{ motivo = CreepCalculo.bloqueoHab(sc, h) || ''; }catch(e){}
      if(!motivo) out.push({id, t, sc, h});
    });
  }
  return out;
}
function renderFlashCreepBoton(){
  if(typeof Flotantes === 'undefined' || !Flotantes.bendecir) return;
  if(typeof flashAgrupado !== 'undefined' && flashAgrupado){ Flotantes.bendecir(null); return; }   // ⚡ todo junto en un botón (js/61, P461)
  const l = flashCreepListos();
  if(!l.length){ Flotantes.bendecir(null); return; }
  Flotantes.bendecir({mostrar: true, sub: l.length === 1 ? `${nombreDe(l[0].t)}: ${l[0].h.nombre}` : `${l.length} habilidades Flash de creeps`, alClic: () => abrirFlashCreep()});
}
setInterval(() => { try{ renderFlashCreepBoton(); }catch(e){} }, 1500);

// Quién ataca en el duelo abierto ahora (el último sin resolver): su golpe usa la bendición si llega antes de tirar el daño (js/13 cargaAlGolpeAbierto).
async function flashCreepAtacanteDelDuelo(){
  try{
    const q = await fbDb.collection(fbRutaCampana('duelos')).orderBy('creado', 'desc').limit(5).get();
    const d = q.docs.map(x => x.data()).find(x => x && !x.hab && (x.estado === 'esperando' || x.estado === 'empate'));
    return d && d.atacante ? {tokenId: d.atacante.tokenId, danoTirado: !!d.dano} : null;
  }catch(err){ return null; }
}
// Lo que cuesta ahora: lo de la habilidad; en turno ajeno, la regla del Flash (con SP el doble; con turnos de espera, un 50 % más).
function flashCreepCosto(c){
  const ajeno = modoMapa === 'combate' && esSuTurno(c.id) === false;
  const conSP = CreepCalculo.modoSP(c.sc), sp = conSP ? CreepCalculo.costoSpHab(c.sc, c.h) : 0, cd = num(c.h.cd);
  // En turno ajeno (2026-11-03): con SP, el doble de SP; con turnos de espera, un 50 % más (Combatiente.cdFlash), no el doble.
  return {ajeno, conSP, sp: ajeno ? sp * 2 : sp, cd: ajeno ? Combatiente.cdFlash(cd, false) : cd,
    txt: conSP ? `${fmt(ajeno ? sp * 2 : sp)} SP` : `cooldown ${fmt(ajeno ? Combatiente.cdFlash(cd, false) : cd)}`,
    ajenoTxt: ajeno ? (conSP ? ' (Flash en turno ajeno: el doble de SP)' : ' (Flash en turno ajeno: un 50 % más de espera)') : ''};
}
// 🦶 Una onda o un cono (el Pisotón, 2026-10-26): sale de él, no se le da a nadie.
const flashCreepAlrededor = h => !!(h && h.duelo && (h.duelo.objetivo === 'onda' || h.duelo.objetivo === 'cono'));
// A quién se la puede dar: él y sus aliados (creeps vivos, no bajo tierra) dentro de su Rango.
// 💥 Contra un rival (el Takle, 2026-10-26): los rivales vivos a su alcance (el `alcanceN` fijo de la habilidad, o su Rango).
function flashCreepRivales(c){
  const du = c.h.duelo || {}, alc = du.alcance === 'fijo' ? num(du.alcanceN) : num((rangoDeToken(c.t) || {}).rng), out = [];
  for(const [id, t] of tokens.entries()){
    if(t.tipo === 'creep' || t.oculto || t.bajoTierra || etereoDe(t) || tokenFueraDeCombate(id)) continue;
    if(typeof ocultoPorSigiloParaMi === 'function' && sinOjo(() => ocultoPorSigiloParaMi(t))) continue;   // 👁 sin el ojo del GM (P322)
    if(alc > 0 && distanciaHex(c.t, t) > alc) continue;
    out.push({id, t, mismo: false});
  }
  return out;
}
function flashCreepObjetivos(c){
  if(c.h.interponerse && typeof interponerObjetivos === 'function') return interponerObjetivos(c);   // 🛡 Interponerse (2026-10-27): los aliados atacados en un duelo abierto (js/78)
  if(c.h.duelo && c.h.duelo.objetivo === 'enemigo') return flashCreepRivales(c);
  if(c.h.duelo && c.h.duelo.objetivo === 'uno mismo') return [{id: c.id, t: c.t, mismo: true}];   // 🛡 el Blindaje (2026-10-27): solo sobre sí
  const rng = num((rangoDeToken(c.t) || {}).rng), out = [];
  for(const [id, t] of tokens.entries()){
    if(t.tipo !== 'creep' || t.bajoTierra) continue;
    const sc = id === c.id ? c.sc : creepPrivadoDe(t.fichaId);
    if(!sc || num(sc.hp) <= 0) continue;
    if(id !== c.id && typeof esInerte === 'function' && esInerte(t)) continue;   // 🪵 al tótem y al estandarte no les llega lo de apoyo (2026-10-26, visto en el mapa)
    if(id !== c.id && (distanciaHex(c.t, t) > rng || (c.h.blink && c.h.blink.soloYo) || flashCreepAlrededor(c.h))) continue;   // ✨ el Parpadeo y 🦶 una onda: solo él (2026-10-26)
    out.push({id, t, mismo: id === c.id});
  }
  return out;
}
// Dos pasos (dueño, 2026-10-26: «sería más prolijo que fuera un botón para el skill, que abra un menú nuevo o ramificación… para elegir el
// objetivo»): primero qué creep y qué habilidad; después, a quién (si hay uno solo posible —sobre sí, una onda—, sin el segundo menú).
async function abrirFlashCreep(){
  const listos = flashCreepListos().map(c => ({c, objs: flashCreepObjetivos(c)})).filter(x => x.objs.length);
  if(!listos.length){ AvisoCombate.mostrar({icono: '✨', titulo: 'Flash de un creep', texto: 'No hay a quién dársela: ningún aliado dentro de su Rango (ni un rival a su alcance).'}); return; }
  const duelo = await flashCreepAtacanteDelDuelo();
  const botones = listos.slice(0, 10).map(({c, objs}) => {
    const k = flashCreepCosto(c), ataca = !!(duelo && objs.some(o => o.id === duelo.tokenId));
    const quien = flashCreepAlrededor(c.h) ? (c.h.duelo.objetivo === 'cono' ? 'en cono al frente' : 'alrededor suyo') : objs.length === 1 ? (objs[0].mismo ? 'a sí mismo' : nombreDe(objs[0].t)) : `${objs.length} objetivos posibles`;
    return {fila: true, texto: `${nombreDe(c.t)}: ${c.h.nombre}${ataca ? ' ⚔' : ''}`,
      detalle: `${quien} · ${k.txt}${k.ajenoTxt}`,
      alClic: () => { AvisoCombate.cerrar(); if(objs.length === 1) flashCreepUsar(c, objs[0].id); else flashCreepElegirObjetivo(c, objs, duelo); }};
  });
  botones.push({texto: 'Cancelar', sec: true, alClic: () => AvisoCombate.cerrar()});
  AvisoCombate.mostrar({icono: '✨', titulo: 'Flash de un creep', botones, texto: '¿Qué creep y qué habilidad?'});
}
// El segundo paso: a quién (primero el que ataca en el duelo abierto, después él mismo y sus aliados).
function flashCreepElegirObjetivo(c, objs, duelo){
  const ops = objs.map(o => ({o, ataca: !!(duelo && duelo.tokenId === o.id)})).sort((a, b) => (b.ataca - a.ataca) || (b.o.mismo - a.o.mismo));
  const botones = ops.slice(0, 10).map(({o, ataca}) => ({fila: true, texto: `${o.mismo ? `${nombreDe(o.t)} (él mismo)` : nombreDe(o.t)}${ataca ? ' ⚔' : ''}`,
    detalle: ataca ? (duelo.danoTirado ? 'ataca en el duelo abierto, pero ya tiró el daño: le sirve para su próximo ataque' : 'ataca en el duelo abierto: la usa en este golpe (todavía no tiró el daño)') : '',
    alClic: () => { AvisoCombate.cerrar(); flashCreepUsar(c, o.id); }}));
  botones.push({texto: '← Volver', sec: true, alClic: () => { AvisoCombate.cerrar(); abrirFlashCreep(); }});
  AvisoCombate.mostrar({icono: '✨', titulo: `${nombreDe(c.t)}: ${c.h.nombre}`, botones, texto: '¿A quién?'});
}
// Se ejecuta como desde sus Acciones, con el objetivo ya elegido (ac.objetivoFijo, como el Mal de ojo).
async function flashCreepUsar(c, objetivoId){
  if(c.h.interponerse && typeof interponerseUsar === 'function') return interponerseUsar(c, objetivoId);   // 🛡 (js/78)
  const fichaId = String(c.t.fichaId);
  abrirAcciones(fichaId);
  for(let i = 0; i < 40 && !(ac && ac.creepId === fichaId); i++) await new Promise(r => setTimeout(r, 150));
  if(!(ac && ac.creepId === fichaId)){ toast(`${c.h.nombre}: no se pudieron abrir las Acciones del creep`); return; }
  ac.objetivoFijo = c.h.duelo && c.h.duelo.objetivo === 'uno mismo' ? null : objetivoId;   // (sobre sí: no queda un objetivo fijo para lo que siga)
  await acEjecutarHab(creepPrivadoDe(fichaId) || c.sc, c.h.id);
}
