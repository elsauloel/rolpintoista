/* 🕊 Pasivas del Support en el mapa (2026-12-21, dueño, P486). Lo puro está en comun/pasivas.js (PasivasSupport).
   - Bendición duradera (stat `bendicion`), Escudo de aliento (`aliento`) y Cura desbordante (`desborda`): las lee la pantalla de quien usa la habilidad
     (`supportExtraDe`, también desde Duelo.escuchar → `extraEfecto`, que las congela en el pedido de «Aplicar») y las usa `dueloAplicarEfectoBase` (js/13). */

// Lo de quien usa la habilidad o el arma (el atacante del duelo): lo congelado en el pedido o, si no viene, lo que ve esta pantalla.
function supportExtraDe(d, ef){
  const de = k => ef && ef[k] !== undefined ? Math.max(0, Math.round(num(ef[k]))) : null;
  const ta = d && d.atacante && d.atacante.tokenId ? tokens.get(d.atacante.tokenId) : null;
  const leer = k => { const v = de(k); return v !== null ? v : (ta && typeof pasivaMagoDe === 'function' ? pasivaMagoDe(ta, k) : 0); };
  return {bendicion: leer('bendicion'), aliento: leer('aliento'), desborda: leer('desborda')};
}
// Para Duelo.escuchar (`extraEfecto`): solo lo que tiene (así el pedido no lleva ceros de más).
function supportExtraCongelar(d){
  const ta = d && d.atacante && d.atacante.tokenId ? tokens.get(d.atacante.tokenId) : null;
  if(!ta || typeof pasivaMagoDe !== 'function') return {};
  const o = {};
  for(const k of ['bendicion', 'aliento', 'desborda']){ const v = pasivaMagoDe(ta, k); if(v > 0) o[k] = v; }
  return o;
}
// 🕊 Escudo de aliento: el estado sobre quien recibió la cura (un creep, en su ficha; un personaje o una invocación, por la cola de estados).
async function alientoPoner(t, d){
  if(!t || typeof PasivasSupport === 'undefined') return;
  const spec = {...PasivasSupport.ALIENTO}, origen = `${(d && d.atacante && d.atacante.nombre) || 'Alguien'} · Escudo de aliento`;
  try{
    if(t.tipo === 'creep') await modificarCreep(t.fichaId, sc => { EstadosAplicar.aplicarACreep(sc, spec); });
    else await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec, origen});
  }catch(err){ console.error('Escudo de aliento:', err); }
}

// 🕊 Cura desbordante, de a un aliado (dueño, 2026-12-21: «solamente un aliado en simultáneo puede tener vida extra otorgada de esta forma»).
// La Vida extra que da lleva de origen «Cura desbordante · <quien cura>»; si OTRO token todavía tiene Vida extra con ese origen, la cura no
// desborda (llega hasta el máximo, como cualquier cura). El tope de siempre (la mitad de la vida máxima) lo pone `Combatiente.vidaExtraEntra`.
function desbordaFuente(d){ return `Cura desbordante · ${String((d && d.atacante && d.atacante.nombre) || 'alguien').trim().slice(0, 21)}`; }
function desbordaEstadosDe(t){
  if(!t) return [];
  if(t.tipo === 'creep'){ const sc = typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null; return (sc && sc.estados) || []; }
  return ((vinculo(t) || {}).resumen || {}).estados || [];
}
// → el token que ya tiene la Vida extra de esta cura (otro que `t`), o null.
function desbordaOcupada(d, t){
  const f = desbordaFuente(d);
  for(const [id, o] of tokens){
    if(!o || o === t || (t && o.fichaId && o.fichaId === t.fichaId)) continue;
    const ve = desbordaEstadosDe(o).find(e => e && Combatiente.esVidaExtraComun(e));
    if(ve && num(ve.escudoMagicoActual ?? ve.escudoMagico) > 0 && (ve.fuentes || []).some(x => String(x) === f)) return o;
  }
  return null;
}
