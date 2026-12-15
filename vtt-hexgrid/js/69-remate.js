/* ---------- 🗡 Remate / Ir por el herido (2026-10-23, dueño; choque pesado, «remate», escalonado) ----------
   Un ataque «con tu arma» con `remate` (Combatiente.ataqueConArreglos → `ataque.remate`). Al elegir el objetivo (dueloElegirObjetivoMapa, js/13,
   después de la herida): según la vida que le queda (Combatiente.remateDados), +1 dado del Tipo de su arma con más de la mitad, +2 con la mitad o
   menos, +3 con un cuarto o menos (Mesa y Crónica). */
// La vida del objetivo, de 0 a 1: un creep (la ficha privada si es el GM; si no, el porcentaje público), una invocación o un personaje (su resumen).
function remateVida(t){
  const frac = (hp, max) => num(max) > 0 ? Math.max(0, num(hp)) / num(max) : null;
  if(t.tipo === 'creep'){
    const sc = creepPrivadoDe(t.fichaId);
    if(sc) return frac(sc.hp, sc.hpMax);
    const p = creepsPub.get(t.fichaId);
    return p && p.resumen && p.resumen.hpPct !== undefined ? num(p.resumen.hpPct) / 100 : null;
  }
  if(String(t.fichaId || '').includes(SEP_INVOCACION)){ const r = typeof resumenDeInv === 'function' ? resumenDeInv(t) : null; return r ? frac(r.hp, r.hpMax) : null; }
  const f = fichasPub.get(t.fichaId), r = f && f.resumen;
  return r ? frac(r.hp, r.hpMax) : null;
}
// (2026-12-15, dueño: «con más de la mitad de la vida te da más un dado… entonces siempre hace algo»): ya no hay objetivo que «no califique»;
// antes, uno con más de la mitad de la vida avisaba «No califica».
// El ataque con los dados de más según la vida del objetivo: +1 con más de la mitad (o si no se sabe), +2 con la mitad o menos, +3 con un cuarto.
async function remateBonos(mio, t, ataque, yo){
  if(!ataque || !ataque.remate || !t) return ataque;
  const vida = remateVida(t), dados = vida === null ? 1 : Combatiente.remateDados(vida);
  if(!dados) return ataque;
  const nom = (yo && yo.nombre) || (mio ? nombreDe(mio) : 'Alguien'), hab = ataque.habNombre || 'Remate', quien = t.oculto ? 'alguien' : nombreDe(t);
  const a = structuredClone(ataque);
  a.mods = {...(a.mods || {}), dados: Math.max(0, Math.round(num(a.mods && a.mods.dados))) + dados};
  const como = vida === null ? 'no se sabe cuánta vida le queda' : vida <= 0.25 ? 'le queda un cuarto de la vida o menos' : vida <= 0.5 ? 'le queda la mitad de la vida o menos' : 'le queda más de la mitad de la vida';
  const txt = `${hab} de ${nom}: a ${quien} ${como} → +${dados} dado${dados === 1 ? '' : 's'} de su arma`;
  try{ mesaLinea(`🗡 ${txt}`, 'recordatorio'); }catch(err){}
  try{ momentoAbrir({tipo: 'remate', icono: '🗡', titulo: txt, estado: 'listo', datos: {chico: true}}); }catch(err){}
  return a;
}

/* ---------- 😤 Golpe desesperado (2026-10-26, dueño; choque liviano, «apuestas», escalonado por la vida PROPIA) ----------
   Un ataque «con tu arma» con `desesperado` (Combatiente.ataqueConArreglos → `ataque.desesperado`). Al elegir el objetivo: según la vida que le queda a
   quien ataca (Combatiente.desesperadoBonos): con más de la mitad, +1 a los dos críticos y +1 al daño; con la mitad o menos, +2, +2 y +3; con un cuarto o
   menos, además +2 PdG (Mesa y Crónica). */
async function desesperadoBonos(mio, ataque, yo){
  if(!ataque || !ataque.desesperado || !mio) return ataque;
  const vida = remateVida(mio), b = Combatiente.desesperadoBonos(vida === null ? 1 : vida);
  const a = structuredClone(ataque), m = a.mods || {};
  a.mods = {...m, pdg: num(m.pdg) + b.pdg, fijo: num(m.fijo) + b.fijo, critBono: num(m.critBono) + b.critBono, critpotBono: num(m.critpotBono) + b.critpotBono};
  const nom = (yo && yo.nombre) || nombreDe(mio), hab = ataque.habNombre || 'Golpe desesperado';
  const como = vida !== null && vida <= 0.25 ? 'le queda un cuarto de la vida o menos' : vida !== null && vida <= 0.5 ? 'le queda la mitad de la vida o menos' : 'todavía tiene más de la mitad de la vida';
  const txt = `${hab} de ${nom}: ${como} → ${Combatiente.desesperadoTxt(b)}`;
  try{ mesaLinea(`😤 ${txt}`, 'recordatorio'); }catch(err){}
  try{ momentoAbrir({tipo: 'remate', icono: '😤', titulo: txt, estado: 'listo', datos: {chico: true}}); }catch(err){}
  return a;
}
