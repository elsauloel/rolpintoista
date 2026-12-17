/* ---------- 👁 Vigilancia (2026-10-21, dueño; el rango, y habilidad de clase del Shooter) ----------
   Quien usa Vigilancia queda «Vigilancia» (estado `vigilancia`) hasta que empiece su próximo turno; su resumen público publica el alcance del disparo
   (`vigilancia: N` en el estado: el de su arma a distancia). El primer rival que se mueve dentro de ese alcance, a la vista y con línea de tiro libre, se
   frena ahí (`oportunidadCorte`, js/17, con `vigilancia: true`) y quien maneja al vigilante ve «¿Dispara?» (el cartel de la oportunidad): sí → un duelo
   normal con su arma (paga los No2 al tirar el PdG) y se le va la vigilancia; «Dejarlo pasar» → la vigilancia sigue. Si no le alcanzan los No2, avisa y
   el rival sigue su camino. Quien ya estaba adentro: solo si se mueve. Un rival en sigilo que no se ve, no. El alcance se dibuja para todos. */
const VIGILANCIA_PDG = 2;   // el disparo sale con +2 PdG (dueño, 2026-10-21: «para justificar los 2 SP, asumiendo el riesgo de que nadie entre»)
// Los rivales de `t` que vigilan (lo público): [{rid, r, alcance}].
function vigilantesDe(t){
  const rivales = new Set(rivalesDe(t));
  return [...tokens.entries()].filter(([rid, r]) => rivales.has(r) && !r.bajoTierra && !etereoDe(r) && !tokenFueraDeCombate(rid))   // (con el id: con el token nunca daba caído, 2026-10-26)
    .map(([rid, r]) => { const e = (((vinculo(r) || {}).resumen || {}).estados || []).find(x => x && num(x.vigilancia) > 0); return e ? {rid, r, alcance: num(e.vigilancia), ...(e.acecho ? {acecho: true} : {})} : null; })
    .filter(Boolean);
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
// Con qué dispara: su ataque normal (el arma a distancia, si tiene). [{nombre, costo, yo, ataque, detalle}]; vacío si no le alcanzan los No2.
async function vigilanciaArmasDe(r){
  const nombre = nombreDe(r);
  if(r.tipo === 'creep'){
    const sc = creepPrivadoDe(r.fichaId);
    if(!sc) return [];
    const costo = CreepCalculo.costoAtaque(sc);
    const n = sc.nitros === null || sc.nitros === undefined ? CreepCalculo.nitrosMax(sc) : num(sc.nitros);
    if(n < costo) return [];
    return [{nombre: Combatiente.armaEnMano(sc).nombre || 'su arma', costo, yo: {ref: r.fichaId, tipo: 'creep', nombre}, detalle: oporDetalle(CreepCalculo.ataqueTxt(sc), sc, Combatiente.armaDeCombatiente(sc)),
      ataque: Combatiente.ataqueConSuArma(sc, 'normal', CreepCalculo.alcance(sc), st => CreepCalculo.modTotal(sc, st))}];
  }
  await bnCargarPiezas();
  const fichaId = String(r.fichaId).split(SEP_INVOCACION)[0];
  const c = await FichaGuardado.cargar(fbDb, fbRutaCampana(`fichas/${fichaId}`), {mezclarCatalogo: bnMezclarCatalogo});
  if(!c || !c.S) return [];
  const S = c.S, calc = FichaCalculo.calcular(S);
  const disponibles = S.nitros === null || S.nitros === undefined ? num(calc.final.nitros) : num(S.nitros);
  const armas = FichaCombate.armasEquipadasConDano(S).map(x => x.item).filter(a => a && a.armaDeRango);
  const nv = vigilanciaNivelDe(S);   // ⬆ el nivel 2 (P469): +3 PdG y dos disparos
  return armas.map(arma => ({arma, costo: FichaCombate.costoAtaque(arma, S)})).filter(x => x.costo <= disponibles)
    .map(({arma, costo}) => ({nombre: arma.nombre, costo, yo: {ref: fichaId, tipo: 'pj', nombre}, vigPdg: nv.pdg, vigDisparos: nv.disparos, vigTiros: nv.tiros,
      detalle: [`Daño ${FichaCombate.armaDanoTxt(arma, FichaCombate.dmgParaArma(S, arma, calc))}`, typeof ItemCorto !== 'undefined' ? ItemCorto.armaEsencial(arma) : ''].filter(Boolean).join(' · '),
      ataque: {tipo: 'normal', armaId: arma.id, armaNombre: arma.nombre, tipoDado: FichaCombate.tipoAtaque(arma), rango: true, alcance: FichaCombate.alcanceDeArma(S, arma), ...Combatiente.ataqueDeArma(arma, st => calc.final[st], 'normal')}}));
}
// ⬆ Vigilancia de nivel 2 (P469, dueño 2026-12-13): la habilidad trae `vigilanciaPdg` y `vigilanciaDisparos`; el estado anota los que ya hizo (`vigTiros`).
function vigilanciaNivelDe(S){
  const h = (S.habilidades || []).find(x => x && num(x.vigilanciaDisparos) > 0);
  const e = (S.efectos || []).find(x => x && x.nombre === 'Vigilancia');
  return {pdg: h && num(h.vigilanciaPdg) > 0 ? num(h.vigilanciaPdg) : VIGILANCIA_PDG, disparos: h ? Math.max(1, Math.round(num(h.vigilanciaDisparos))) : 1, tiros: e ? Math.round(num(e.vigTiros)) : 0};
}
// Disparó: con dos disparos, el primero solo se anota (sigue en vigilancia); el último se la saca.
async function vigilanciaDisparo(r, a){
  const disp = Math.round(num(a && a.vigDisparos)) || 1, hechos = Math.round(num(a && a.vigTiros)) + 1;
  if(r.tipo !== 'pj' || disp <= 1 || hechos >= disp) return vigilanciaQuitar(r);
  try{ await editarPersonajeMapa(String(r.fichaId).split(SEP_INVOCACION)[0], S => { const e = (S.efectos || []).find(x => x && x.nombre === 'Vigilancia'); if(!e) return false; e.vigTiros = hechos; return true; }); }
  catch(err){ console.error('Vigilancia: no se pudo anotar el disparo', err); }
  oporMesa(`👁 ${nombreDe(r)} sigue en vigilancia: le queda ${disp - hechos === 1 ? 'un disparo' : (disp - hechos) + ' disparos'} (a otro rival)`);
}
// Se le va la vigilancia (disparó): un creep directo; un personaje, por aviso a su pantalla.
async function vigilanciaQuitar(r){
  try{
    if(r.tipo === 'creep') await modificarCreep(String(r.fichaId), c => { c.estados = (c.estados || []).filter(e => !(e && e.vigilancia)); return {}; });
    else{ const f = fichasPub.get(String(r.fichaId).split(SEP_INVOCACION)[0]); await EstadosAplicar.encolarPj({fichaId: r.fichaId, duenoUid: (f && f.duenoUid) || r.duenoUid, spec: {nombre: 'Quitar estado', estado: 'Vigilancia'}, origen: 'Disparó desde la vigilancia'}); }
  }catch(err){ console.error('Vigilancia: no se pudo sacar el estado', err); toast(`Sacale Vigilancia a ${nombreDe(r)} a mano`); }
}
// Un creep que se pone en vigilancia: es su acción de ataque del turno.
async function vigilanciaActivada(sc, h){
  if(!h || !(h.efectoNombre === 'Vigilancia' || h.cuentaComoAtaque)) return;   // y las que dicen «es su acción de ataque» (Arma elemental, 2026-10-21)
  try{ await modificarCreep(String(sc.id), c => { c.ataquesTurno = Math.round(num(c.ataquesTurno)) + 1; return {}; }); }catch(err){ console.error(err); }
}
