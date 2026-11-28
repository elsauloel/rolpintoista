// js/26-escudos.js — los escudos y orbes de Buena calidad (2026-10-06, dueño: «programá todas las mecánicas nuevas que hagan falta»).
/* Muro de escudos (`muroescudos`): Defensa +N para quien recibe el golpe si tiene al lado (a 1 casillero, del mismo bando) un aliado con un
   escudo equipado (un orbe no cuenta). Lo suma el daño (js/10, junto al Guardián) solo cuando la Defensa cuenta; la Crónica lo cuenta.
   Empujón (`empujon`): un golpe cuerpo a cuerpo de un arma que el defensor BLOQUEÓ (anulado) deja al atacante con Demora (dueloDemora, js/13).
   Lo hace la pantalla del GM al ver resolverse el duelo (Duelo.escuchar → `bloqueado`).
   Orbe del custodio (`orbeCustodio` en el orbe): al usar una varita, un aliado al lado recibe Vida extra N hasta su próximo turno (una vez
   por turno). Si hay varios al lado, se elige en un cartel.
   Orbe de absorción (`orbeAbsorcion`): el daño mágico o elemental que llega a la vida le devuelve N SP, una vez por turno (personajes; js/10). */

const bandoDe = x => x.tipo === 'creep' ? 'creep' : 'pj';
// Los aliados AL LADO de un token (mismo bando: creeps con creeps; personajes e invocaciones entre sí) → [{id, t}].
// `hasta`: la distancia máxima (1 = al lado; el Orbe del custodio usa el Rango de quien lo lleva, 2026-10-18).
function aliadosAlLado(t, hasta = 1){
  if(!t || t.col === undefined || t.fila === undefined) return [];
  const out = [];
  tokens.forEach((x, id) => {
    if(!x || x === t || !x.fichaId || x.fichaId === t.fichaId || bandoDe(x) !== bandoDe(t) || x.col === undefined) return;
    if(distanciaHex({col: t.col, fila: t.fila}, {col: x.col, fila: x.fila}) > hasta) return;
    if(tokenFueraDeCombate(id)) return;   // ☠ a un caído no lo afecta nada (P387 5): ni el estandarte, ni el mate, ni cubre con su escudo
    out.push({id, t: x});
  });
  return out;
}
// ¿Lleva un escudo de verdad equipado? (creep: su equipo, solo el GM; invocación y personaje: lo que publica la ficha)
function tieneEscudo(x){
  if(x.tipo === 'creep'){ const sc = soyGM ? creepPrivadoDe(x.fichaId) : null; return !!sc && Combatiente.equipoPuesto(sc).some(i => Combatiente.esEscudo(i)); }
  const ri = resumenDeInv(x);
  if(ri) return !!ri.conEscudo;
  const f = fichasPub.get(x.fichaId);
  return !!(f && f.resumen && f.resumen.conEscudo);
}
function muroDe(t){
  const val = Math.max(0, Math.round(statPiesDe(t, 'muroescudos')));
  if(!val) return null;
  const a = aliadosAlLado(t).find(a => tieneEscudo(a.t));
  return a ? {val, nombre: nombreDe(a.t)} : null;
}
function muroAviso(t, m){
  if(!m || typeof momentoAbrir !== 'function') return;
  momentoAbrir({tipo: 'guardian', icono: '🛡', titulo: `Muro de escudos: ${nombreDe(t)} con ${m.nombre}`, resultado: `+${m.val} Defensa contra el golpe, por cubrirse junto al escudo de ${m.nombre}.`,
    estado: 'listo', datos: {...(t.tipo !== 'creep' && t.duenoUid ? {paraUid: t.duenoUid} : {}), chico: true, aviso: true}});
}

/* 🛡 Atraviesa escudos (2026-10-10, ballestas): si un disparo con ese rasgo lo paran con un escudo, el escudo se abolla: 1 stack de Armadura rota al
   que lo paró. Lo hace el GM al ver el duelo «bloqueado» (el mismo gancho que el Empujón). */
async function dueloAtraviesaEscudo(d){
  if(!d || d.hab || !d.ataque || !d.ataque.atraviesaEscudos || d.bloq || !Combatiente.contraDisparo(d)) return;
  const quien = d.defensor.nombre || 'el defensor';
  // Un personaje: se abolla EL ESCUDO con el que lo paró (2026-10-12: antes caía en una pieza de armadura al azar).
  const t = tokens.get(d.defensor.tokenId);
  if(t && t.tipo === 'pj' && t.fichaId && !String(t.fichaId).includes(SEP_INVOCACION) && d.defensa && d.defensa.itemId){
    try{
      await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Armadura rota', stacks: 1, item: d.defensa.itemId}, origen: `${d.ataque.armaNombre || 'El disparo'} · atraviesa escudos`});
      mesaLinea(`🛡 ${d.ataque.armaNombre || 'El disparo'} atraviesa escudos: ${quien} lo paró, pero ${d.defensa.itemNombre || 'el escudo'} se abolló (1 de armadura rota y 1 de durabilidad)`);
    }catch(err){ console.error('No se pudo abollar el escudo:', err); mesaLinea(`🛡 ${quien}: el escudo se abolló — ✋ a mano: 1 de armadura rota en ${d.defensa.itemNombre || 'el escudo'}`); }
    return;
  }
  const r = await dueloAplicarEfecto(d, {nombre: 'Rompe armadura', caras: 1, exitos: 1, dado: '', detalle: 'El escudo se abolla: 1 stack de Armadura rota.'});
  mesaLinea(`🛡 ${d.ataque.armaNombre || 'El disparo'} atraviesa escudos: ${quien} lo paró, pero el escudo se abolló${r && r.nota ? ` — ${r.nota}` : ' (1 stack de Armadura rota)'}`);
}
/* 🛡 Romper armadura de un proyectil parado con un escudo (2026-10-29, dueño: «si alguien detiene un proyectil con un escudo, con un parry, y ese
   proyectil tiene adjunto romper armadura, debe aplicarle romper armadura específicamente al escudo: bajarle uno la defensa que otorga y uno la
   durabilidad; si el efecto es con porcentaje, aplica las mismas condiciones»). Del arma de rango (`ataque.rompeEscudo`) y de la flecha o el
   virote especial (sus efectos). Con porcentaje, se tira (a la Mesa). A un personaje, a ese escudo (el Aviso lo ve su jugador); a un creep, su
   Armadura rota. Lo hace el GM al ver el duelo «bloqueado», como Atraviesa escudos. */
async function dueloRompeEscudo(d){
  if(!d || d.hab || !d.ataque || d.bloq || d.resultado !== 'bloqueado' || !Combatiente.contraDisparo(d) || !d.defensa || d.defensa.modo !== 'parry') return;
  const deFlecha = (d.ataque.flecha && Array.isArray(d.ataque.flecha.efectos) ? d.ataque.flecha.efectos : []).filter(Combatiente.esRompeArmadura)
    .map(e => ({nombre: e.nombre, caras: Math.max(1, Math.round(num(e.caras)) || 1), exitos: Math.max(1, Math.round(num(e.exitos)) || 1), stacks: Math.max(1, Math.round(num(e.stacks)) || 1), de: d.ataque.flecha.nombre}));
  const lista = [...(d.ataque.rompeEscudo || []).map(e => ({...e, de: d.ataque.armaNombre || 'El disparo'})), ...deFlecha];
  if(!lista.length) return;
  const quien = d.defensor.nombre || 'el defensor', escudo = d.defensa.itemNombre || 'el escudo';
  // 🎲 Con porcentaje, en el cuadro del duelo de siempre (tanda 3 de docs/auditoria-tiradas.md, 2026-11-10; dueño: «las tiradas las hace el usuario
  // involucrado»): un duelo de chances que tira con su botón quien disparó (el GM puede tirar por él) y entra con el «Aplicar» (a un personaje, a ese
  // escudo: `item`, que ahora viaja en el spec del duelo). Los que entran siempre van en el mismo cuadro, sin dado.
  const tD = tokens.get(d.defensor.tokenId);
  if(lista.some(e => Math.min(Math.max(1, e.caras), e.exitos) < Math.max(1, e.caras)) && typeof chancesEnSecuencia === 'function'){
    const alEscudo = !!(tD && tD.tipo === 'pj' && tD.fichaId && !String(tD.fichaId).includes(SEP_INVOCACION));
    const efectos = lista.map(e => { const caras = Math.max(1, e.caras), exitos = Math.min(caras, e.exitos);
      return {nombre: `${e.nombre} al escudo`.slice(0, 40), caras, exitos, dado: '', detalle: `${e.de}: ${quien} lo paró con ${escudo}; el escudo se lo come (−${e.stacks} Defensa${alEscudo ? ` y −${e.stacks} durabilidad de ${escudo}` : ''}).`,
        spec: {nombre: 'Armadura rota', stacks: e.stacks, ...(alEscudo ? {item: d.defensa.itemId || 'escudo'} : {})}}; });
    chancesEnSecuencia(d, [{tokenId: d.defensor.tokenId, efectos, detalle: `${quien} paró el disparo con ${escudo}: el Romper armadura va al escudo. Lo tira ${d.atacante.nombre}.`}], `${lista[0].de}: al escudo`);
    return;
  }
  let stacks = 0;
  for(const e of lista){
    const caras = Math.max(1, e.caras), exitos = Math.min(caras, e.exitos);
    if(exitos >= caras){ stacks += e.stacks; continue; }   // siempre
    const r = tirarDados(`1d${caras}`);
    const entra = r && r.total > caras - exitos;
    try{ mesaPublicar(`${e.de} · ${e.nombre} al escudo (${Math.round(exitos / caras * 100)} %: sale con ${caras - exitos + 1} o más)`, r); }catch(err){}
    if(entra) stacks += e.stacks;
  }
  if(!stacks){ mesaLinea(`🛡 ${quien} paró el disparo con ${escudo}: el Romper armadura no entró`, 'recordatorio'); return; }
  const t = tokens.get(d.defensor.tokenId);
  const origen = `${lista[0].de} · ${lista[0].nombre}`;
  if(t && t.tipo === 'pj' && t.fichaId && !String(t.fichaId).includes(SEP_INVOCACION)){
    try{
      // Sin itemId (Parry elegido a mano): 'escudo' = el escudo que tiene puesto.
      await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Armadura rota', stacks, item: d.defensa.itemId || 'escudo'}, origen});
      mesaLinea(`🛡 ${quien} paró el disparo con ${escudo}, pero el ${lista[0].nombre} se lo comió el escudo: −${stacks} Defensa y −${stacks} durabilidad de ${escudo}`);
    }catch(err){ console.error('No se pudo romper el escudo:', err); mesaLinea(`🛡 ${quien}: ✋ a mano: ${stacks} de armadura rota en ${escudo}`); }
    return;
  }
  const r = await dueloAplicarEfecto(d, {nombre: 'Rompe armadura', caras: 1, exitos: 1, dado: '', stacks, detalle: `El escudo se come el ${lista[0].nombre}.`});
  mesaLinea(`🛡 ${quien} paró el disparo con ${escudo}, pero el escudo se comió el ${lista[0].nombre}${r && r.nota ? ` — ${r.nota}` : ''}`);
}
/* 🛡 La flecha queda clavada (2026-11-11, dueño: «parar un proyectil con un escudo, tirando Destreza, sería un parry; si es exitoso, la flecha queda
   clavada en el escudo y se pierde 1 punto de durabilidad»): un disparo PARADO con el escudo (Poner escudo, Parry ganado contra un disparo) le gasta 1
   de durabilidad a ese escudo, por el mismo camino que el Bloqueo perdido («Desgaste», js/13): la ficha descuenta y avisa «de N a N−1». Solo
   personajes (sus piezas tienen durabilidad). Invulnerable no lo frena: la flecha pega en el escudo, no en quien lo lleva. Un Parry cuerpo a cuerpo
   ganado no gasta. Lo hace el GM al ver el duelo «bloqueado». En el cuadro del duelo, `defensa.clavada` = {nombre, antes, despues, max}. */
async function dueloDisparoClavado(d){
  if(!d || d.hab || !d.ataque || d.bloq || d.resultado !== 'bloqueado' || !Combatiente.contraDisparo(d) || !d.defensa || d.defensa.modo !== 'parry') return;
  const t = tokens.get(d.defensor.tokenId);
  if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) return;
  const quien = d.defensor.nombre || nombreDe(t), item = d.defensa.itemId || 'parry';
  const dur = typeof pjDurabilidadPieza === 'function' ? await pjDurabilidadPieza(t.fichaId, item) : null;
  const escudo = (dur && dur.nombre) || d.defensa.itemNombre || 'el escudo';
  try{
    await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Desgaste', item}, origen: `${d.ataque.armaNombre || 'El disparo'} · disparo parado`});
    mesaLinea(`🛡 ${quien} paró el disparo con ${escudo}: la flecha quedó clavada — ${dur ? `durabilidad de ${dur.antes} a ${dur.despues} (de ${dur.max})` : '−1 de durabilidad'}`);
    if(d.id) try{ await fbDb.collection(fbRutaCampana('duelos')).doc(d.id).update({'defensa.clavada': dur ? {nombre: escudo, antes: dur.antes, despues: dur.despues, max: dur.max} : {nombre: escudo}}); }catch(err){ console.error('No se pudo anotar la flecha clavada en el duelo:', err); }
  }catch(err){ console.error('No se pudo gastar el escudo:', err); mesaLinea(`🛡 ${quien}: ✋ a mano: −1 de durabilidad en ${escudo} (la flecha quedó clavada)`); }
}
// Empujón: el GM, al ver un duelo bloqueado (ver arriba).
async function dueloEmpujon(d){
  if(!d || d.hab || !d.ataque || d.ataque.rango || !d.defensor || !d.atacante) return;
  const def = tokens.get(d.defensor.tokenId);
  if(!def || statPiesDe(def, 'empujon') <= 0 || !tokens.get(d.atacante.tokenId)) return;
  const r = await dueloDemora(d.atacante.tokenId, 1, d.defensor.nombre || nombreDe(def));
  const quien = d.defensor.nombre || nombreDe(def), a = d.atacante.nombre || 'el atacante';
  mesaLinea(`🛡 Empujón: ${quien} bloqueó el golpe y empujó a ${a} — ${r.nota || ''}`);
  if(typeof momentoAbrir === 'function') momentoAbrir({tipo: 'guardian', icono: '🛡', titulo: `Empujón de ${quien}`, resultado: `${a} queda con Demora: ${r.nota || ''}`, estado: 'listo', datos: {chico: true}});
}

// Orbe del custodio: o = {fichaId, tipo: 'pj' | 'creep', n, orbe, quien}.
async function orbeCustodioMapa(o){
  const origen = [...tokens.values()].find(t => t && t.fichaId === o.fichaId && bandoDe(t) === o.tipo);
  if(!origen){ mesaLinea(`🔮 ${o.orbe}: el token no está en este mapa — la Vida extra ${o.n} para un aliado al lado, a mano`); return; }
  // Quien lo lleva también puede quedarse la Vida extra, y vale cualquier aliado dentro de su Rango (dueño, 2026-10-18).
  const rng = Math.max(1, Math.round(num((rangoDeToken(origen) || {}).rng)) || 1);
  const lista = [{t: origen, yo: true}, ...aliadosAlLado(origen, rng)];
  const el = lista.length === 1 ? lista[0] : await new Promise(res => {
    let listo = false;
    const fin = x => { if(listo) return; listo = true; AvisoCombate.cerrar(); res(x); };
    AvisoCombate.mostrar({icono: '🔮', titulo: `${o.orbe}: ¿a quién cubrís?`, texto: `Un escudo de ${o.n} hasta su próximo turno: para vos o para un aliado dentro de tu Rango (${rng}).`,
      botones: [...lista.map(a => ({texto: a.yo ? `${nombreDe(a.t)} (vos)` : nombreDe(a.t), alClic: () => fin(a)})), {texto: 'A nadie', sec: true, alClic: () => fin(null)}], alCerrar: () => fin(null)});
  });
  if(!el) return;
  const spec = {nombre: 'Escudo especial', turnos: 1, escudoMagico: o.n};   // un escudo (P227, 2026-10-27; antes «Vida extra»)
  try{
    if(el.t.tipo === 'creep') await modificarCreep(el.t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, spec));
    else{
      const f = fichasPub.get(String(el.t.fichaId).split(SEP_INVOCACION)[0]);
      await EstadosAplicar.encolarPj({fichaId: el.t.fichaId, duenoUid: (f && f.duenoUid) || el.t.duenoUid, spec, origen: `${o.quien || ''} (${o.orbe})`.trim()});
    }
    mesaLinea(`🔮 ${o.orbe}: ${nombreDe(el.t)} recibe un escudo de ${o.n} hasta su próximo turno`);
  }catch(err){ console.error('Orbe del custodio:', err); toast(`${o.orbe}: no se pudo dar el escudo — a mano`); }
}
