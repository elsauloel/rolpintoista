/* 🧙 Pasivas del Mago en el mapa (2026-12-21, dueño, P485): Precisión arcana y Eco arcano. Las dos van sobre las áreas de duelo
   (`dueloElegirAreaMapa` y `dueloGrupoResuelto`, js/13). Las otras pasivas nuevas del Mago viven en comun (Concentración: js/126 y quietoDe;
   Hechizo veloz y Sangre por maná: comun/ficha-botonera.js y comun/ficha-acciones.js; Afinidad elemental: comun/pasivas.js). */

// Cuánto tiene de una pasiva el token (personaje: lo que publica su resumen; creep: su ficha, solo el GM). Una invocación, nada.
function pasivaMagoDe(t, st){
  if(!t) return 0;
  if(t.tipo === 'creep'){ const sc = typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null; return sc ? Math.max(0, Math.round(num(CreepCalculo.modTotal(sc, st)))) : 0; }
  if(String(t.fichaId || '').includes(SEP_INVOCACION)) return 0;
  const f = fichasPub.get(t.fichaId);
  return f && f.resumen ? Math.max(0, Math.round(num(f.resumen[st]))) : 0;
}

/* 🎯 Precisión arcana: las áreas de quien la tiene no le pegan a UN aliado que elige (uno por cada copia de la pasiva). Se pregunta al lanzar,
   solo si hay algún aliado adentro (los rivales, siempre). `ids`: los objetivos del área → los que quedan. */
async function precisionArcana(mio, yo, hab, ids){
  const n = pasivaMagoDe(mio, 'precisionarc');
  if(!(n > 0) || !Array.isArray(ids) || !ids.length || (hab && (hab.aliados || habEsCura(hab)))) return ids;
  let quedan = ids.slice();
  const salvados = [];
  for(let i = 0; i < n; i++){
    const aliados = quedan.filter(id => { const t = tokens.get(id); return t && !dueloEsRival(yo, t); });
    if(!aliados.length) break;
    const el = await Confirmar.elegir(`${hab && hab.nombre ? hab.nombre : 'Tu área'} alcanza a ${aliados.length === 1 ? 'un aliado' : `${aliados.length} aliados`}. ¿A quién no le pega?`, {
      titulo: 'Precisión arcana', icono: '🎯', opciones: aliados.map(id => ({valor: id, texto: nombreDe(tokens.get(id))})), no: 'A ninguno'});
    if(!el) break;
    quedan = quedan.filter(id => id !== el);
    salvados.push(nombreDe(tokens.get(el)));
  }
  if(salvados.length) try{ mesaLinea(`🎯 Precisión arcana: ${String((hab && hab.nombre) || 'el área').replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, '')} de ${yo.nombre || nombreDe(mio)} no le pega a ${salvados.join(' ni a ')}`, 'recordatorio'); }catch(err){}
  return quedan;
}

/* 🔊 Eco arcano: si un área de quien la tiene le pega a 3 o más (pegó entero o a la mitad), recupera 2 SP por cada copia de la pasiva (sin pasar de su
   máximo). Lo cuenta la pantalla del GM que avanza la cascada (`dueloGrupoResuelto`, js/13: `hab.ecoPego` en el área) y lo da al terminar. */
const ECO_MINIMO = 3, ECO_SP = 2;
async function ecoArcano(a){
  const c = a && a.casteador, t = c && c.tokenId ? tokens.get(c.tokenId) : null;
  if(!t || !a.hab || a.hab.aliados || habEsCura(a.hab)) return;
  const copias = pasivaMagoDe(t, 'ecoarcano');
  const pegados = Math.round(num(a.hab.ecoPego));
  if(!(copias > 0) || pegados < ECO_MINIMO) return;
  const n = copias * ECO_SP, quien = nombreDe(t);
  let gano = 0;
  try{
    if(t.tipo === 'creep' && typeof acCambiarCreep === 'function')
      await acCambiarCreep(t.fichaId, x => { gano = Math.max(0, Math.min(n, CreepCalculo.spMax(x) - num(x.sp))); x.sp = num(x.sp) + gano; return {ok: true}; });
    else if(typeof editarPersonajeMapa === 'function')
      await editarPersonajeMapa(String(t.fichaId), S => { gano = Math.min(n, Math.max(0, num(S.spGastado))); S.spGastado = num(S.spGastado) - gano; return gano > 0; });
  }catch(err){ console.error('Eco arcano: no se pudo dar el SP', err); return; }
  const hab = String(a.hab.nombre || 'su área').replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, '');
  const txt = `🔊 Eco arcano: ${hab} de ${quien} le pegó a ${pegados} y recupera ${fmt(gano)} SP` + (gano < n ? ` (ya estaba casi al máximo)` : '');
  if(t.tipo === 'creep'){ if(soyGM) toast(txt); return; }   // (de un creep, solo el GM: no delata su pasiva, como el anillo en js/53)
  try{ mesaLinea(txt, 'recordatorio'); }catch(err){}
  if(typeof momentoAbrir !== 'function'){ toast(txt); return; }
  const para = ((fichasPub.get(t.fichaId) || {}).resumen || {}).control || t.duenoUid || '';
  try{
    await momentoAbrir({tipo: 'buff', icono: '🔊', titulo: `Eco arcano · ${quien}`, resultado: `${hab} le pegó a ${pegados}: recupera ${fmt(gano)} SP.`, estado: 'listo',
      datos: para ? {paraUid: para, aviso: true, boton: 'Entendido', veredicto: {tono: 'bueno', grande: `+${fmt(gano)} SP`, chico: `🔊 Eco arcano: tu ${hab} le pegó a ${pegados}`}} : {chico: true}});
  }catch(err){ console.error('Eco arcano: el aviso', err); toast(txt); }
}
