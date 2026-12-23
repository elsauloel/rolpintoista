/* ---------- 👁 Vigilancia (2026-10-21, dueño; el rango, y habilidad de clase del Shooter) ----------
   Quien usa Vigilancia queda «Vigilancia» (estado `vigilancia`) hasta que empiece su próximo turno; su resumen público publica el alcance del disparo
   (`vigilancia: N` en el estado: el de su arma a distancia). El primer rival que se mueve dentro de ese alcance, a la vista y con línea de tiro libre, se
   frena ahí (`oportunidadCorte`, js/17, con `vigilancia: true`) y quien maneja al vigilante ve «¿Dispara?» (el cartel de la oportunidad): sí → un duelo
   normal con su arma (paga los No2 al tirar el PdG) y se le va la vigilancia; «Dejarlo pasar» → la vigilancia sigue. Los No2 (N20, dueño, 2026-12-23), como
   las otras reacciones: con 0 o más dispara igual y queda debiendo (`ataque.fueraTurno` en el duelo); ya en negativo, ⚖ «Respetar la regla» o «Hacerlo
   igual». El cartel dice cuánto cuesta y con cuántos queda. Con la niebla de guerra, solo a quien su bando ve (`vigilanciaSeVe`). Quien ya estaba adentro: solo si se mueve. Un rival en sigilo que no se ve, no. El alcance se dibuja para todos. */
const VIGILANCIA_PDG = 2;   // el disparo sale con +2 PdG (dueño, 2026-10-21: «para justificar los 2 SP, asumiendo el riesgo de que nadie entre»)
// Recién disparó y su estado público todavía no se puso al día (N21): no le salta a nadie más hasta que cambie (o pasen 20 segundos).
const vigRecien = new Map();
const vigEstadoDe = r => (((vinculo(r) || {}).resumen || {}).estados || []).find(x => x && num(x.vigilancia) > 0);
const vigFirma = e => (e.vigBlancos || []).join('|');
function vigilanciaRecien(rid){ const r = tokens.get(rid), e = r && vigEstadoDe(r); if(e && !e.acecho) vigRecien.set(rid, {firma: vigFirma(e), hasta: Date.now() + 20000}); }
function vigilanciaPorIrse(rid, e){ const v = vigRecien.get(rid); if(!v) return false; if(Date.now() < v.hasta && v.firma === vigFirma(e)) return true; vigRecien.delete(rid); return false; }
// Los rivales de `t` que vigilan (lo público): [{rid, r, alcance}]. `id` = el token de `t`: con el nivel 2, a quien ya le disparó no le vuelve a saltar (N21).
function vigilantesDe(t, id){
  const rivales = new Set(rivalesDe(t));
  return [...tokens.entries()].filter(([rid, r]) => rivales.has(r) && !r.bajoTierra && !etereoDe(r) && !tokenFueraDeCombate(rid))   // (con el id: con el token nunca daba caído, 2026-10-26)
    .map(([rid, r]) => { const e = vigEstadoDe(r); return e && !vigilanciaPorIrse(rid, e) && !(id && (e.vigBlancos || []).includes(id)) ? {rid, r, alcance: num(e.vigilancia), ...(e.acecho ? {acecho: true} : {})} : null; })
    .filter(Boolean);
}
/* 🌫 ¿El bando de quien vigila lo ve en esa casilla? (N20, dueño, 2026-12-23: «la vigilancia se triggereó cuando se movió un creep que un jugador no podía
   ver… tapado por la niebla»). Lo que ve el grupo (o lo que ven los creeps, al revés), no solo quien vigila; también si lo oyen, está Marcado o lleva una
   luz a la vista. Con la niebla apagada, siempre. Se mira como si ya estuviera parado en `c` (todavía no caminó). */
function vigilanciaSeVe(t, c, r){
  if(!nieblaActiva || marcado(t)) return true;
  const x = {...t, col: c.col, fila: c.fila}, k = nbPack(c.col, c.fila);
  if(r.tipo === 'creep') return creepsVen(x);
  if(nieblaVista.has(k) || oidoPorJugadores(x)) return true;
  if(!(luzPortadaDe(t) > 0)) return false;   // 🔦 un creep con luz: se lo ve de lejos, con la línea libre
  const solidos = new Set([...solidosSet(), ...nieblaSet()]);
  return [...tokens.values()].some(p => daVision(p) && lineaLibre({col: p.col, fila: p.fila}, c, solidos));
}
// ¿Lo tiene en la mira en esa casilla? Dentro del alcance y con la línea libre (Sólidos y paredes).
function vigilanciaLoVe(o, c){
  const desde = {col: o.r.col, fila: o.r.fila};
  if(!(distanciaHex(desde, c) <= o.alcance && distanciaHex(desde, c) > 0 && lineaLibre(desde, c, solidosSet()))) return false;
  const a = hexACubo(desde), b = hexACubo(c);
  return vigilanciaEnCampo(o.r, b.q - a.q, b.r - a.r, o.alcance);
}
/* 👁 Solo lo que tiene adelante (2026-12-17, dueño: «la vigilancia se activó porque el creep está dentro de su rango, pero no dentro de su campo de
   visión… que sólo se active si además el creep está dentro de su campo de visión»): el cono de su vista (sin el punto ciego de atrás, el mismo de la
   niebla, `offsetsVision`) estirado hasta el alcance de la vigilancia; con el 👁 Ojo, para todos lados; ciego, solo a 2 casillas. Gira con el token. */
function vigilanciaEnCampo(t, dq, dr, alcance){
  if(typeof ojoDe === 'function' && ojoDe(t)) return true;
  if(typeof ciegoDe === 'function' && ciegoDe(t)) return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) <= Combatiente.CEGUERA_VISION;
  const k = ((Math.round(num(t.rotacion || 0) / 60) % 6) + 6) % 6;
  const clave = k + ':' + alcance;
  if(!vigilanciaEnCampo.cache) vigilanciaEnCampo.cache = {};
  if(!vigilanciaEnCampo.cache[clave]) vigilanciaEnCampo.cache[clave] = new Set(offsetsVision(k, alcance).map(x => x.dq + ',' + x.dr));
  return vigilanciaEnCampo.cache[clave].has(dq + ',' + dr);
}
// El alcance marcado en el mapa, para todos (con la línea de visión, como el 📏 Rango).
function vigilanciaDibujar(z){
  tokens.forEach(t => {
    if((t.oculto && !soyGM) || !tokenVisiblePorNiebla(t)) return;
    const e = (((vinculo(t) || {}).resumen || {}).estados || []).find(x => x && num(x.vigilancia) > 0);
    if(e) dibujarRangoConVision({col: t.col, fila: t.fila}, num(e.vigilancia), '#E8A23A', z, (dq, dr) => vigilanciaEnCampo(t, dq, dr, num(e.vigilancia)));   // 👁 solo su campo de visión
  });
}
// Con qué dispara: su ataque normal (el arma a distancia, si tiene). [{nombre, costo, yo, ataque, detalle}]; `no2`: los que tiene. Vacío = sin un arma a distancia (los No2 no lo frenan: N20).
async function vigilanciaArmasDe(r){
  const nombre = nombreDe(r);
  if(r.tipo === 'creep'){
    const sc = creepPrivadoDe(r.fichaId);
    if(!sc) return [];
    const costo = CreepCalculo.costoAtaque(sc);
    const n = sc.nitros === null || sc.nitros === undefined ? CreepCalculo.nitrosMax(sc) : num(sc.nitros);
    return [{nombre: Combatiente.armaEnMano(sc).nombre || 'su arma', costo, no2: n, yo: {ref: r.fichaId, tipo: 'creep', nombre}, detalle: oporDetalle(CreepCalculo.ataqueTxt(sc), sc, Combatiente.armaDeCombatiente(sc)),
      ataque: {...Combatiente.ataqueConSuArma(sc, 'normal', CreepCalculo.alcance(sc), st => CreepCalculo.modTotal(sc, st)), fueraTurno: true}}];
  }
  await bnCargarPiezas();
  const fichaId = String(r.fichaId).split(SEP_INVOCACION)[0];
  const c = await FichaGuardado.cargar(fbDb, fbRutaCampana(`fichas/${fichaId}`), {mezclarCatalogo: bnMezclarCatalogo});
  if(!c || !c.S) return [];
  const S = c.S, calc = FichaCalculo.calcular(S);
  const disponibles = S.nitros === null || S.nitros === undefined ? num(calc.final.nitros) : num(S.nitros);
  const armas = FichaCombate.armasEquipadasConDano(S).map(x => x.item).filter(a => a && a.armaDeRango);
  const nv = vigilanciaNivelDe(S);   // ⬆ el nivel 2 (P469): +3 PdG y dos disparos
  return armas.map(arma => ({arma, costo: FichaCombate.costoAtaque(S, arma)}))   // (N20: iban al revés, `(arma, S)`, y el costo salía mal)
    .map(({arma, costo}) => ({nombre: arma.nombre, costo, no2: disponibles, yo: {ref: fichaId, tipo: 'pj', nombre}, vigPdg: nv.pdg, vigDisparos: nv.disparos, vigTiros: nv.tiros,
      detalle: [`Daño ${FichaCombate.armaDanoTxt(arma, FichaCombate.dmgParaArma(S, arma, calc))}`, typeof ItemCorto !== 'undefined' ? ItemCorto.armaEsencial(arma) : ''].filter(Boolean).join(' · '),
      ataque: {tipo: 'normal', fueraTurno: true, armaId: arma.id, armaNombre: arma.nombre, tipoDado: FichaCombate.tipoAtaque(arma), rango: true, alcance: FichaCombate.alcanceDeArma(S, arma), ...Combatiente.ataqueDeArma(arma, st => calc.final[st], 'normal')}}));
}
// Lo que cuesta el disparo y con cuántos No2 queda, para el cartel (N20): «Cuesta 3 No2: tiene 2 y queda en −1».
const vigilanciaCostoTxt = a => num(a.costo) > 0 ? `Cuesta ${num(a.costo)} No2: tiene ${String(num(a.no2)).replace('-', '−')} y queda en ${String(num(a.no2) - num(a.costo)).replace('-', '−')}` : 'No cuesta No2';
// ⬆ Vigilancia de nivel 2 (P469, dueño 2026-12-13): la habilidad trae `vigilanciaPdg` y `vigilanciaDisparos`; el estado anota los que ya hizo (`vigTiros`).
function vigilanciaNivelDe(S){
  const h = (S.habilidades || []).find(x => x && num(x.vigilanciaDisparos) > 0);
  const e = (S.efectos || []).find(x => x && x.nombre === 'Vigilancia');
  return {pdg: h && num(h.vigilanciaPdg) > 0 ? num(h.vigilanciaPdg) : VIGILANCIA_PDG, disparos: h ? Math.max(1, Math.round(num(h.vigilanciaDisparos))) : 1, tiros: e ? Math.round(num(e.vigTiros)) : 0};
}
/* Disparó (N21, dueño, 2026-12-23: «una vez que hacés ese disparo, se termina el estado de vigilancia. Y en nivel 2 se puede activar hasta 2 veces con 2
   enemigos distintos»): el último disparo la termina ahí mismo, mientras se abre el duelo; con el nivel 2, el primero se anota con a quién le tiró
   (`vigTiros`, `vigBlancos`: a ese no le vuelve a saltar, `vigilantesDe`). */
async function vigilanciaDisparo(r, a, blanco){
  const disp = Math.round(num(a && a.vigDisparos)) || 1, hechos = Math.round(num(a && a.vigTiros)) + 1;
  if(r.tipo !== 'pj' || disp <= 1 || hechos >= disp) return vigilanciaQuitar(r);
  try{ await editarPersonajeMapa(String(r.fichaId).split(SEP_INVOCACION)[0], S => vigilanciaAnotar(S, hechos, blanco)); }
  catch(err){ console.error('Vigilancia: no se pudo anotar el disparo', err); }
  oporMesa(`👁 ${nombreDe(r)} sigue en vigilancia: le queda ${disp - hechos === 1 ? 'un disparo' : (disp - hechos) + ' disparos'} (a otro rival)`);
}
function vigilanciaAnotar(S, hechos, blanco){
  const e = (S.efectos || []).find(x => x && x.nombre === 'Vigilancia');
  if(!e) return false;
  e.vigTiros = hechos;
  if(blanco) e.vigBlancos = [...(e.vigBlancos || []).filter(x => x !== blanco), blanco];
  return true;
}
// Se le va la vigilancia: directo en su ficha (si no se puede, por aviso a la pantalla de su jugador).
async function vigilanciaQuitar(r){
  const sin = l => (l || []).filter(e => !(e && e.nombre === 'Vigilancia'));
  try{
    if(r.tipo === 'creep'){ await modificarCreep(String(r.fichaId), c => { c.estados = (c.estados || []).filter(e => !(e && e.vigilancia)); return {}; }); return; }
    let hecho = null;
    try{ hecho = await editarPersonajeMapa(String(r.fichaId).split(SEP_INVOCACION)[0], S => { S.efectos = sin(S.efectos); return true; }); }catch(err){ console.warn('Vigilancia: va por aviso', err); }
    if(!hecho){ const f = fichasPub.get(String(r.fichaId).split(SEP_INVOCACION)[0]); await EstadosAplicar.encolarPj({fichaId: r.fichaId, duenoUid: (f && f.duenoUid) || r.duenoUid, spec: {nombre: 'Quitar estado', estado: 'Vigilancia'}, origen: 'Disparó desde la vigilancia'}); }
  }catch(err){ console.error('Vigilancia: no se pudo sacar el estado', err); toast(`Sacale Vigilancia a ${nombreDe(r)} a mano`); }
}
// Un creep que se pone en vigilancia: es su acción de ataque del turno.
async function vigilanciaActivada(sc, h){
  if(!h || !(h.efectoNombre === 'Vigilancia' || h.cuentaComoAtaque)) return;   // y las que dicen «es su acción de ataque» (Arma elemental, 2026-10-21)
  try{ await modificarCreep(String(sc.id), c => { c.ataquesTurno = Math.round(num(c.ataquesTurno)) + 1; return {}; }); }catch(err){ console.error(err); }
}
