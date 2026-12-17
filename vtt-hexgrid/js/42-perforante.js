/* 🏹 PROYECTIL PERFORANTE (Shooter, 2026-10-13, dueño; docs/clases-borrador.md). Un disparo con un arma a distancia que atraviesa: pegue o no
   al primero, sigue derecho por la misma línea del disparo y le pega al primer token que haya detrás —aliado incluido— hasta el Rango de quien
   disparó; un Sólido o una pared lo frenan, y un caído o lo que esta pantalla no ve no lo para. El segundo se defiende contra la MISMA tirada
   de PdG (`pdgCompartido`, como los objetivos de un hechizo de área) y recibe el daño entero, que se tira de nuevo, pero sin los efectos
   especiales: ni los del arma, ni los de la flecha, ni los del crítico (`ataque.sinEfectos`; la flecha no viaja). Lo lanza la pantalla de quien
   disparó (hook disparoResuelto de js/14), una sola vez: el segundo duelo ya no lleva `perforante`. */
const perforanteHechos = new Set();   // ids de los duelos que ya siguieron (no lanzar dos veces)
function perforanteSiguiente(tA, tD, alcance, ignorar){
  const solidos = solidosSet(), dist = distanciaHex(tA, tD);
  let previa = {col: tA.col, fila: tA.fila};
  const linea = flechaLinea(tA, tD, alcance);
  for(let i = 0; i < linea.length; i++){
    const c = linea[i];
    if(solidos.has(nbPack(c.col, c.fila)) || (typeof paredCorta === 'function' && paredCorta(previa, c, {tiro: true}))) return {frena: true};
    previa = c;
    if(i + 1 <= dist) continue;   // hasta el blanco: el camino del primer disparo
    for(const [id, t] of tokens.entries()){
      if(ignorar.has(id) || t.tipo === 'elemento' || t.col !== c.col || t.fila !== c.fila || !tiroTokenVisible(t)) continue;
      if(tokenFueraDeCombate(id)) continue;   // pasa por encima de un caído
      return {id, t};
    }
  }
  return null;
}
// Una sola pantalla sigue cada disparo (2026-10-13, probándolo en el mapa: con dos pantallas de la misma cuenta se abrían dos duelos): un
// momento con id fijo `perf-<duelo>`, tomado en una transacción; si ya existe, otra lo hizo. De paso, es la tarjeta de la Crónica.
async function perforanteReclamar(d, nombre, quien, blanco, sig){
  const ref = fbDb.collection(fbRutaCampana('momentos')).doc('perf-' + d.id);
  const resultado = !sig ? 'siguió de largo: no había nadie detrás' : sig.frena ? 'se frenó contra un obstáculo' : `sigue hacia ${nombreDe(sig.t)} (misma tirada de PdG, sin efectos)`;
  try{
    return await fbDb.runTransaction(async tx => {
      if((await tx.get(ref)).exists) return false;
      tx.set(ref, {tipo: 'perforante', icono: '🏹', titulo: `${nombre}: ${quien} atravesó a ${blanco}`.slice(0, 200), resultado: resultado.slice(0, 400), estado: 'listo',
        datos: {chico: true}, creadoPor: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp()});
      return true;
    });
  }catch(err){ console.error('Proyectil perforante: no se pudo reclamar', err); return true; }   // sin la marca, mejor seguir que no seguir
}
async function perforanteResuelto(d){
  const a = d && d.ataque;
  if(!a || !a.perforante || d.hab || !d.id || perforanteHechos.has(d.id)) return;
  perforanteHechos.add(d.id);
  const quien = (d.atacante && d.atacante.nombre) || 'Alguien', blanco = (d.defensor && d.defensor.nombre) || 'su blanco';
  const nombre = a.habPerfNombre || a.habNombre || 'Proyectil perforante';
  const idA = d.atacante.tokenId, idD = d.defensor.tokenId, tA = tokens.get(idA), tD = tokens.get(idD);
  // 🏹 Nivel 2 (P469, dueño 2026-12-13): sigue hasta un tercero; el que viene del segundo trae `perfVia` (los ya atravesados) y la línea sigue la del primero.
  const via = Array.isArray(a.perfVia) ? a.perfVia : [], quedan = Math.max(1, Math.round(num(a.perforante)) || 1);
  if(!tA || !tD){ mesaLinea(`🏹 El ${nombre} de ${quien} atraviesa a ${blanco}: el segundo objetivo va a mano (no encontré los tokens en el mapa)`, 'recordatorio'); return; }
  if(!d.pdg){ mesaLinea(`🏹 El ${nombre} de ${quien} no tiene una tirada de PdG para seguir: el segundo objetivo va a mano`, 'recordatorio'); return; }
  const dist = distanciaHex(tA, tD);
  let alcance = dist;
  try{ alcance = Math.max(dist, Math.round(num(rangoDeToken(tA).rng)) || dist); }catch(e){}
  const sig = perforanteSiguiente(tA, tD, alcance, new Set([idA, idD, ...via]));
  if(!(await perforanteReclamar(d, nombre, quien, blanco, sig))) return;   // otra pantalla ya lo siguió (encontrado probándolo: se abrían dos duelos)
  if(!sig || sig.frena){
    mesaLinea(`🏹 El ${nombre} de ${quien} atravesó a ${blanco} y ${sig && sig.frena ? 'se frenó contra un obstáculo' : 'siguió de largo: no había nadie detrás, dentro de su Rango'}`, 'recordatorio');
    return;
  }
  const otro = sig.t, nombreOtro = nombreDe(otro);
  // 🏹 Al tercero (nivel 2): 1 SP más, solo si de verdad sigue (dueño: «cuesta 2 SP si atraviesa a 1 y 3 SP si atraviesa a 2»). Lo paga quien disparó.
  if(via.length) await perforanteCobrarSp(d, nombre, quien);
  mesaLinea(`🏹 El ${nombre} de ${quien} atravesó a ${blanco} y sigue hacia ${nombreOtro}: misma tirada de PdG, daño entero, sin efectos especiales`, 'recordatorio');
  try{
    await Duelo.crear({yo: {ref: d.atacante.ref, tipo: d.atacante.tipo, nombre: d.atacante.nombre, uid: d.atacante.uid},
      ataque: {tipo: 'habilidad-arma', habNombre: `${nombre} (atravesó a ${blanco})`, armaId: a.armaId || '', armaNombre: a.armaNombre || '', tipoDado: num(a.tipoDado),
        rango: !!a.rango, sinParry: !!a.sinParry, mods: {pdg: 0, dados: num(a.mods && a.mods.dados), fijo: num(a.mods && a.mods.fijo)}, efectos: [], sinEfectos: true, secundario: true,
        ...(quedan > 1 ? {perforante: quedan - 1, perfVia: [...via, idD], habPerfNombre: nombre} : {}),
        ...(num(a.perfora) > 0 ? {perfora: num(a.perfora)} : {})},
      pdgCompartido: d.pdg, ...(d.critDatos ? {critCompartido: d.critDatos} : {}), carancho: (() => { try{ const c = tokens.get(idA); return c ? caranchoBono(c, otro) : 0; }catch(err){ return 0; } })()},   // 🦅 (js/13)
      {id: sig.id, nombre: nombreOtro, tipo: otro.tipo, fichaId: otro.fichaId, duenoUid: otro.duenoUid}, idA);
  }catch(err){
    console.error('No se pudo seguir el Proyectil perforante:', err);
    mesaLinea(`🏹 El ${nombre} de ${quien} sigue hacia ${nombreOtro}, pero no se pudo abrir el duelo: resolvelo a mano con la misma tirada de PdG (${num(d.pdg.total)})`, 'alerta-roja');
  }
}

// 🏹 El SP de más del tercero (nivel 2): a un personaje se lo descuenta su ficha; a otro (un creep con la habilidad), un recordatorio en la Mesa.
async function perforanteCobrarSp(d, nombre, quien){
  const at = d.atacante || {};
  if(at.tipo === 'pj' && at.ref && !String(at.ref).includes(SEP_INVOCACION) && typeof editarPersonajeMapa === 'function'){
    try{ await editarPersonajeMapa(at.ref, S => { S.spGastado = num(S.spGastado) + 1; return true; }); mesaLinea(`🏹 ${quien}: el ${nombre} llega a un tercero, −1 SP`, 'recordatorio'); return; }
    catch(err){ console.error('Proyectil perforante: no se pudo cobrar el SP del tercero', err); }
  }
  mesaLinea(`🏹 ${quien}: el ${nombre} llega a un tercero, descontale 1 SP a mano`, 'recordatorio');
}
