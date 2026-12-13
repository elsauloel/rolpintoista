/* 🩸 TRANSFUSIÓN SANGUÍNEA (Debuffer, 2026-10-13, dueño; docs/clases-borrador.md). Después de cobrar (1 SP y 1 No2), se eligen en el mapa quién da
   y quién recibe —dos personajes aliados, quien la usa incluido, dentro de su Rango (si no, avisa y deja seguir)— y cuánto (hasta `max`: el Especial de quien la usa, dueño 2026-10-14): quien
   da queda con al menos 1 de vida y quien recibe no pasa su máximo. La vida no la escribe esta pantalla (un jugador no escribe la ficha de otro):
   va como un aviso «Transfusión» a cada ficha (EstadosAplicar.encolarPj → FichaAcciones.aplicarEstadoRecibido), que lo aplica su dueño (o el mapa
   que lo maneja). Una invocación también (2026-12-01, dueño: «no permitió pasar hp de una invocación aliada a un pj aliado»): el aviso va a su dueño
   (`fichaId~invId`) y lo aplica Recibidos.estado. */
function transfusionElegir(texto){
  return new Promise(res => elegirDestino(c => res(c), texto, true, () => res(null)));
}
function transfusionToken(c){
  const e = [...tokens.entries()].find(([, t]) => t.col === c.col && t.fila === c.fila && t.tipo === 'pj');
  return e ? {id: e[0], t: e[1]} : null;
}
async function transfusionDeHabilidad(msg){
  const yo = [...tokens.entries()].find(([, t]) => t.fichaId === msg.fichaId && t.tipo === 'pj');
  if(!yo){ toast(`${msg.nombre}: tu token no está en el mapa — pasá la vida a mano`); return; }
  let rango = 0;
  try{ rango = Math.round(num(rangoDeToken(yo[1]).rng)) || 0; }catch(e){}
  const pedir = async paso => {
    const c = await transfusionElegir(`<b>🩸 ${esc(msg.nombre)}: ${paso}</b> <span>clic sobre un personaje aliado (vos también) a ${rango} casilleros o menos · Esc cancela</span>`);
    if(!c) return null;
    const x = transfusionToken(c);
    if(!x){ toast('Ahí no hay un personaje: elegí uno de tu equipo'); return pedir(paso); }
    if(rango && distanciaHex(yo[1], x.t) > rango) toast(`${nombreDe(x.t)} está fuera de tu Rango (${rango}): va igual, lo decide la mesa`);
    return x;
  };
  const da = await pedir('¿quién da la vida?');
  if(!da){ mesaLinea(`🩸 ${msg.nombre}: se canceló (el costo ya se pagó)`, 'recordatorio'); return; }
  const recibe = await pedir(`¿quién la recibe? (da: ${nombreDe(da.t)})`);
  if(!recibe){ mesaLinea(`🩸 ${msg.nombre}: se canceló (el costo ya se pagó)`, 'recordatorio'); return; }
  if(recibe.id === da.id){ toast('Tienen que ser dos personajes distintos'); mesaLinea(`🩸 ${msg.nombre}: se canceló (era el mismo personaje)`, 'recordatorio'); return; }
  // 🐝 (2026-12-01) una invocación aliada también da o recibe: su vida, la del resumen de su dueño (resumen.invocaciones).
  const vidaDe = t => { const [fid, invId] = String(t.fichaId || '').split(SEP_INVOCACION), r = (fichasPub.get(fid) || {}).resumen || {};
    return invId ? ((r.invocaciones || []).find(i => i && i.id === invId) || {}) : r; };
  const rd = vidaDe(da.t), rr = vidaDe(recibe.t);
  const max = Math.min(Math.max(1, num(msg.max) || 20), Math.max(0, num(rd.hp) - 1), Math.max(0, num(rr.hpMax) - num(rr.hp)));
  if(max <= 0){ toast(num(rd.hp) <= 1 ? `${nombreDe(da.t)} no tiene vida para dar` : `${nombreDe(recibe.t)} ya tiene la vida llena`); mesaLinea(`🩸 ${msg.nombre}: no había vida para pasar`, 'recordatorio'); return; }
  const n = await transfusionPedirCantidad(`${msg.nombre}: ¿cuánta vida?`,
    `De ${nombreDe(da.t)} (${fmt(num(rd.hp))} de vida) a ${nombreDe(recibe.t)} (${fmt(num(rr.hp))} de ${fmt(num(rr.hpMax))}).`, max);
  if(n == null){ mesaLinea(`🩸 ${msg.nombre}: se canceló (el costo ya se pagó)`, 'recordatorio'); return; }
  transfusionAplicar(msg, da, recibe, n);
}
/* 🩸 ¿Cuánta vida? (2026-11-03, dueño: «que uno pueda poner el número exacto, de entre 1 y el máximo… uno escribe el valor, no una opción de
   múltiplos de 5»): un campo con el máximo ya escrito; si lo escrito no va (no es un número, menos de 1, más del máximo), avisa y lo vuelve a pedir.
   → el número, o null si se cancela. */
async function transfusionPedirCantidad(titulo, texto, max, aviso){
  const txt = await Confirmar.texto(`${aviso ? '⚠ ' + aviso + ' ' : ''}${texto} Escribí cuánta: de 1 a ${fmt(max)}.`,
    {titulo, icono: '🩸', valor: String(max), sugerencias: [...new Set([1, Math.ceil(max / 2), max])].filter(v => v >= 1).map(String), si: 'Pasar la vida', no: 'Cancelar', max: 4});
  if(txt === null) return null;
  const r = FxTransfusion.cantidad(txt, max);
  return r.error ? transfusionPedirCantidad(titulo, texto, max, r.error) : r.n;
}
async function transfusionAplicar(msg, da, recibe, n){
  try{
    await EstadosAplicar.encolarPj({fichaId: da.t.fichaId, duenoUid: da.t.duenoUid, spec: {nombre: 'Transfusión', vida: -n, polaridad: 'debuff', detalle: `Dio ${n} de vida (${msg.nombre}).`}, origen: msg.nombre});
    await EstadosAplicar.encolarPj({fichaId: recibe.t.fichaId, duenoUid: recibe.t.duenoUid, spec: {nombre: 'Transfusión', vida: n, polaridad: 'buff', detalle: `Recibió ${n} de vida (${msg.nombre}).`}, origen: msg.nombre});
    mesaLinea(`🩸 ${msg.nombre}: ${nombreDe(da.t)} le pasa ${n} de vida a ${nombreDe(recibe.t)}`, 'recordatorio');
    if(typeof transfusionFxPublicar === 'function') transfusionFxPublicar(da.id, recibe.id, `${nombreDe(da.t)} le pasa vida a ${nombreDe(recibe.t)}`, `${msg.nombre}: ${n} de vida`);   // 🩸 la animación, en todas las pantallas (js/92)
  }catch(err){
    console.error('No se pudo hacer la Transfusión:', err);
    mesaLinea(`🩸 ${msg.nombre}: no se pudo aplicar — a mano: ${nombreDe(da.t)} −${n} de vida, ${nombreDe(recibe.t)} +${n}`, 'alerta-roja');
  }
}

/* 🩸 La de un creep (Support, 2026-11-03, dueño: «habría que ponérselo también al pool de habilidades de creep»). La pantalla del GM: después de
   cobrar, el GM toca quién da y quién recibe —dos creeps aliados (el que la usa puede ser uno), dentro de su Rango (si no, avisa y deja seguir)— y
   cuánto (hasta su Especial: CreepAcciones.transfusionMax). La vida se escribe en cada creep (acCambiarCreep). Lo que recibe es una cura: con Herida
   sombría no entra y con una Sanguijuela se la lleva quien la lanzó (CreepAcciones.transfusionRecibir). Con un personaje o una invocación, a mano. */
function transfusionDeCreep(sc, h, alTerminar){
  const fin = () => { if(typeof alTerminar === 'function') alTerminar(); };
  const mio = [...tokens.entries()].find(([, x]) => x.tipo === 'creep' && x.fichaId === sc.id);
  if(!mio){ toast(`${h.nombre}: ${sc.nombre} no tiene token en este mapa — pasá la vida a mano`); fin(); return; }
  const yo = {ref: sc.id, tipo: 'creep', nombre: sc.nombre};
  let rango = 0;
  try{ rango = Math.round(num(rangoDeToken(mio[1]).rng)) || 0; }catch(e){}
  const cancelar = motivo => { mesaLinea(`🩸 ${sc.nombre} · ${h.nombre}: ${motivo} (el costo ya se pagó)`, 'recordatorio'); fin(); };
  const pedir = async paso => {
    const c = await transfusionElegir(`<b>🩸 ${esc(h.nombre)} (${esc(sc.nombre)}): ${paso}</b> <span>clic sobre un creep aliado (o el mismo) a ${rango} casilleros o menos · Esc cancela</span>`);
    if(!c) return null;
    const e = [...tokens.entries()].find(([, x]) => x.col === c.col && x.fila === c.fila && !x.bajoTierra);
    if(!e){ toast('Ahí no hay nadie: tocá un creep aliado'); return pedir(paso); }
    if(dueloEsRival(yo, e[1])){ toast('Tiene que ser un aliado'); return pedir(paso); }
    if(e[1].tipo !== 'creep'){ toast(`${nombreDe(e[1])} no es un creep: la Transfusión con un personaje o una invocación va a mano`); return null; }
    if(rango && e[0] !== mio[0] && distanciaHex(mio[1], e[1]) > rango) toast(`${nombreDe(e[1])} está fuera de su Rango (${rango}): va igual, lo decide la mesa`);
    return {id: e[0], t: e[1]};
  };
  (async () => {
    const da = await pedir('¿quién da la vida?');
    if(!da) return cancelar('se canceló');
    const recibe = await pedir(`¿quién la recibe? (da: ${nombreDe(da.t)})`);
    if(!recibe) return cancelar('se canceló');
    if(recibe.id === da.id){ toast('Tienen que ser dos distintos'); return cancelar('era el mismo creep'); }
    const scDa = creepPrivadoDe(da.t.fichaId), scRe = creepPrivadoDe(recibe.t.fichaId);
    if(!scDa || !scRe) return cancelar('no se pudieron leer los creeps — pasala a mano');
    const max = CreepAcciones.transfusionMax(sc, scDa, scRe);
    if(max <= 0){ toast(num(scDa.hp) <= 1 ? `${nombreDe(da.t)} no tiene vida para dar` : `${nombreDe(recibe.t)} ya tiene la vida llena`); return cancelar('no había vida para pasar'); }
    const n = await transfusionPedirCantidad(`${h.nombre}: ¿cuánta vida?`,
      `De ${nombreDe(da.t)} (${fmt(num(scDa.hp))} de vida) a ${nombreDe(recibe.t)} (${fmt(num(scRe.hp))} de ${fmt(num(scRe.hpMax))}). Como mucho su Especial y lo que le falta a quien recibe.`, max);
    if(n == null) return cancelar('se canceló');
    await transfusionCreepAplicar(sc, h, da, recibe, n);
    fin();
  })().catch(err => { console.error('Transfusión de creep:', err); cancelar('no se pudo — pasala a mano'); });
}
async function transfusionCreepAplicar(sc, h, da, recibe, n){
  let dio = 0, r = null;
  await acCambiarCreep(da.t.fichaId, c => { dio = CreepAcciones.transfusionDar(c, n); return {}; });
  if(!(dio > 0)){ mesaLinea(`🩸 ${sc.nombre} · ${h.nombre}: no se pudo sacar la vida de ${nombreDe(da.t)} — a mano`, 'alerta-roja'); return; }
  await acCambiarCreep(recibe.t.fichaId, c => { r = CreepAcciones.transfusionRecibir(c, dio, nombreDe(recibe.t)); return {}; });
  const dest = r && r.robo ? r.txt : r && r.recibio > 0 ? `${nombreDe(recibe.t)} +${fmt(r.recibio)}` : `${nombreDe(recibe.t)}: ${(r && r.txt) || 'no recibió'}`;
  mesaLinea(`🩸 ${sc.nombre} usa ${h.nombre}: ${nombreDe(da.t)} da ${fmt(dio)} de vida → ${dest}`, 'recordatorio');
  if(typeof transfusionFxPublicar === 'function') transfusionFxPublicar(da.id, recibe.id, `${nombreDe(da.t)} le pasa vida a ${nombreDe(recibe.t)}`, `${h.nombre}: ${fmt(dio)} de vida`);   // 🩸 la animación (js/92)
}


/* 🔋 TRANSFERIR SP (Support, auditoría 2026-12-13, dueño: «1d6+2»; 1 SP y 1 No2; se elige el aliado y para qué lado van). Después de cobrar, se
   toca un personaje aliado dentro del Rango (si no, avisa y deja seguir) y se elige «Darle SP» o «Sacarle SP»; el mapa tira la fórmula y pasa lo
   que sale, sin que quien da baje de 0 ni quien recibe pase su máximo. Como la Transfusión, va como un aviso «Transferir SP» a cada ficha. */
async function transferirSpDeHabilidad(msg){
  const yo = [...tokens.entries()].find(([, t]) => t.fichaId === msg.fichaId && t.tipo === 'pj');
  if(!yo){ toast(`${msg.nombre}: tu token no está en el mapa — pasá los SP a mano`); return; }
  let rango = 0;
  try{ rango = Math.round(num(rangoDeToken(yo[1]).rng)) || 0; }catch(e){}
  const cancelar = motivo => mesaLinea(`🔋 ${msg.nombre}: ${motivo} (el costo ya se pagó)`, 'recordatorio');
  const pedir = async () => {
    const c = await transfusionElegir(`<b>🔋 ${esc(msg.nombre)}: ¿con quién?</b> <span>clic sobre un personaje aliado a ${rango} casilleros o menos · Esc cancela</span>`);
    if(!c) return null;
    const x = transfusionToken(c);
    if(!x){ toast('Ahí no hay un personaje: elegí uno de tu equipo'); return pedir(); }
    if(x.id === yo[0]){ toast('Elegí a otro personaje: los SP van entre vos y un aliado'); return pedir(); }
    if(rango && distanciaHex(yo[1], x.t) > rango) toast(`${nombreDe(x.t)} está fuera de tu Rango (${rango}): va igual, lo decide la mesa`);
    return x;
  };
  const otro = await pedir();
  if(!otro) return cancelar('se canceló');
  const spDe = t => { const r = (fichasPub.get(String(t.fichaId || '')) || {}).resumen || {}; return {sp: Math.max(0, num(r.sp)), max: Math.max(0, num(r.spMax))}; };
  const mi = spDe(yo[1]), su = spDe(otro.t), nom = nombreDe(otro.t);
  const lado = await Confirmar.elegir(`🔋 ¿Para qué lado van los SP? Se tira ${esc(msg.formula || '1d6+2')}. Vos: ${fmt(mi.sp)} de ${fmt(mi.max)} · ${esc(nom)}: ${fmt(su.sp)} de ${fmt(su.max)}.`,
    {titulo: msg.nombre, icono: '🔋', no: 'Cancelar', opciones: [
      {valor: 'dar', texto: `Darle SP a ${nom}`, detalle: 'salen de los tuyos'},
      {valor: 'sacar', texto: `Sacarle SP a ${nom}`, detalle: 'vienen para vos'}]});
  if(lado !== 'dar' && lado !== 'sacar') return cancelar('se canceló');
  const r = tirarDados(msg.formula || '1d6+2') || {formula: '1d6+2', rolls: [], total: 0};
  const da = lado === 'dar' ? {id: yo[0], t: yo[1], s: mi} : {id: otro.id, t: otro.t, s: su};
  const recibe = lado === 'dar' ? {id: otro.id, t: otro.t, s: su} : {id: yo[0], t: yo[1], s: mi};
  const n = Combatiente.transferirSpCantidad(r.total, da.s.sp, recibe.s.sp, recibe.s.max);
  const tiradaTxt = `${r.formula} = ${r.rolls.length ? '[' + r.rolls.join('+') + ']' + (r.mod ? (r.mod > 0 ? '+' : '') + r.mod : '') + ' = ' : ''}${r.total}`;
  if(n <= 0){ mesaLinea(`🔋 ${msg.nombre} (${tiradaTxt}): ${da.s.sp <= 0 ? nombreDe(da.t) + ' no tiene SP para dar' : nombreDe(recibe.t) + ' ya tiene los SP llenos'}`, 'recordatorio'); return; }
  try{
    await EstadosAplicar.encolarPj({fichaId: da.t.fichaId, duenoUid: da.t.duenoUid, spec: {nombre: 'Transferir SP', sp: -n, polaridad: 'debuff', detalle: `Dio ${n} SP (${msg.nombre}).`}, origen: msg.nombre});
    await EstadosAplicar.encolarPj({fichaId: recibe.t.fichaId, duenoUid: recibe.t.duenoUid, spec: {nombre: 'Transferir SP', sp: n, polaridad: 'buff', detalle: `Recibió ${n} SP (${msg.nombre}).`}, origen: msg.nombre});
    mesaLinea(`🔋 ${msg.nombre} (${tiradaTxt}): ${nombreDe(da.t)} le pasa ${n} SP a ${nombreDe(recibe.t)}${n < r.total ? ` (salió ${r.total}; ${da.s.sp < r.total ? 'no tenía más' : 'no le entraban más'})` : ''}`, 'recordatorio');
  }catch(err){
    console.error('No se pudo hacer Transferir SP:', err);
    mesaLinea(`🔋 ${msg.nombre}: no se pudo aplicar — a mano: ${nombreDe(da.t)} −${n} SP, ${nombreDe(recibe.t)} +${n} SP`, 'alerta-roja');
  }
}
