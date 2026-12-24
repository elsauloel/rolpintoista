/* ---------- 🔮 Talismanes en el combate (2026-10-18, dueño; docs/talismanes.md) ----------
   Lo que hacen solos, con el daño y los efectos del duelo (los aplica la pantalla del GM, como todo el daño del duelo, js/13):
   · Espejito de bolsillo (`espejito` = %): a quien te pegó le vuelve ese % (para arriba, mínimo 1) del daño especial que TE ENTRÓ, directo.
   · Relicario de sangre (`relicario` = N): si tu daño especial lo deja en 0, ganás Vida extra N.
   · Cabeza reducida y Muñeco vudú (`alDanoEspecial` = {nombre, turnos}; 2026-10-18, dueño: con el daño especial, no solo la varita): la primera
     vez en cada turno (ronda) que quien la lleva le hace daño especial a alguien, ese estado (`talAlDanoEspecial`).
   · Orbe salvaje (`orbeSalvaje`: true o 'domado'; 2026-10-18, dueño): con cualquier daño especial, 1d6 — con 6, ×2 (el domado ×3); con 1, el
     mismo daño que entró le entra también a quien atacó (el d6, su propio paso en el cuadro del duelo desde el 2026-11-19: `talSalvajeTipo`
     dice si lo lleva y comun/duelo.js `tirarSalvaje` lo tira; `talSalvajePropio` después del daño).
   · Orbe del custodio (`orbeCustodio`; 2026-10-18, dueño): cada vez que quien lo lleva gana una tirada de PdG.Esp, Vida extra N a un aliado al
     lado (`talCustodio`, desde el hook `pdgEspGanado` del duelo, en la pantalla de quien tiró; js/26 orbeCustodioMapa).
   · Botella con un diablito (`botella` = N; 2026-10-18, dueño): +N a todo tu daño especial; si en los dados de ese daño sale algún 1, el diablito
     te quema N (directo). El +N lo suma dueloAplicarDano (js/13); el aviso y la quemadura, `talBotella`.
   · Anillos elementales (`masDanoElem` = {el, n}; 2026-10-18): +N al daño de ese elemento que hace quien lo lleva (`talMasDanoElem`, desde
     dueloAplicarDano). Anillo de tormenta (`saltoMas`): el salto eléctrico llega N casillas más lejos (rayoCadena, js/10).
   · Orbe de resguardo (`orbeResguardo`; 2026-10-18, dueño: «al ganar una tirada de probabilidad de golpe especial»): Vida extra N para quien lo
     lleva hasta su próximo turno, una vez por turno (`talResguardo`, el mismo hook).
   Quién lo lleva: un personaje lo publica en su resumen (`espejito`, `relicario`, `orbeCustodio`, `orbeSalvaje`, `alDanoEsp`); un creep, en su
   equipo (CreepCalculo.talisman, solo el GM). */
// 🙈 (P320, 2026-11-24) ¿El golpe fue a alguien escondido? Entonces lo que le llega a quien atacó no dice contra quién ni por qué (js/130).
const talNeutro = () => typeof areaOcultaNeutro === 'function' && areaOcultaNeutro();
// Una línea de la Mesa a la vista aunque se esté aplicando lo de un escondido (lo que le pasa a quien atacó, con texto neutro).
function talLineaAfuera(texto){ const f = () => mesaLinea(texto, 'recordatorio'); return typeof areaOcultaAfuera === 'function' ? areaOcultaAfuera(f) : f(); }
function talismanDe(t, campo){
  if(!t || !t.fichaId) return 0;
  if(t.tipo === 'creep'){
    const sc = creepPrivadoDe(t.fichaId);
    if(sc) return typeof CreepCalculo !== 'undefined' && CreepCalculo.talisman ? num(CreepCalculo.talisman(sc, campo)) : 0;
    // 😈 un jugador no ve la ficha del creep: la Botella, de lo público (2026-11-26; antes su cuenta del duelo daba 2 menos que la del GM)
    return campo === 'botella' && typeof creepsPub !== 'undefined' ? num((creepsPub.get(t.fichaId) || {}).botella) : 0;
  }
  if(String(t.fichaId).includes(SEP_INVOCACION)) return 0;
  const f = fichasPub.get(t.fichaId);
  return num(f && f.resumen && f.resumen[campo]);
}
// El Espejito: `entro` = el daño especial que le llegó a la vida del defensor.
async function talEspejito(d, entro){
  const td = tokens.get(d.defensor.tokenId), ta = tokens.get(d.atacante.tokenId);
  const pct = talismanDe(td, 'espejito');
  if(!(pct > 0) || !(num(entro) > 0) || !ta) return null;
  const monto = Math.max(1, Math.ceil(num(entro) * pct / 100));
  try{
    const res = ta.tipo === 'pj' && String(ta.fichaId).includes(SEP_INVOCACION) ? await danioInv(ta, String(monto), true)
      : ta.tipo === 'creep' ? await danioCreep(ta, String(monto), true) : await danioPj(ta, String(monto), true);
    const txt = `🪞 El Espejito de ${d.defensor.nombre} le devuelve ${monto} a ${d.atacante.nombre} (el ${pct} % del daño especial que le entró)`;
    // 📣 (P246) el aviso a quien atacó, con la cuenta, y la línea en la Mesa (js/08); si no hay cuenta, la línea de siempre.
    const neutro = talNeutro();   // 🙈 (P320) a quien atacó no se le dice de quién es el Espejito
    if(!danoDirectoCuentaYAviso(ta, monto, res, neutro ? {nombre: 'un Espejito', titulo: 'Espejito', icono: '🪞', detalle: `el ${pct} % del daño especial que hiciste`, ocultoFin: {que: 'espejito'}}
      : {nombre: `el Espejito de ${d.defensor.nombre}`, titulo: 'Espejito', icono: '🪞', detalle: `el ${pct} % del daño especial que le entró a ${d.defensor.nombre}`}))
      try{ mesaLinea(txt, 'recordatorio'); }catch(err){}
    return {monto, recibido: num(res.r.recibido)};
  }catch(err){ console.error('El Espejito:', err); try{ mesaLinea(`🪞 El Espejito de ${d.defensor.nombre}: ${monto} a ${d.atacante.nombre}, a mano`, 'recordatorio'); }catch(e){} return null; }
}
// El Relicario: si el daño especial lo dejó en 0 (estaba de pie), quien atacó se cura N; lo que pase de su máximo queda como Vida extra (dueño,
// 2026-10-27: «te curas 10. Si te pasas de tu máximo, eso se convierte en vida extra»; hasta +50 %, se va al terminar el combate: dueloCurar, js/13).
async function talRelicario(d, mato){
  if(!mato) return null;
  const ta = tokens.get(d.atacante.tokenId);
  const n = talismanDe(ta, 'relicario');
  if(!(n > 0) || !ta) return null;
  try{
    const r = await dueloCurar(ta, n);
    if(r && r.robada) return {n};   // 🪱 se la llevó una Sanguijuela (ya quedó en la Mesa)
    const sube = Math.max(0, num(r.nuevo) - num(r.previo)), exc = num(r.excedente);
    const txt = [sube ? `se cura ${sube}` : '', r.veTope ? `Vida extra ${r.veTope}` : exc ? `Vida extra ${exc}` : '', !sube && !exc && !r.veTope ? 'ya estaba con la vida y la Vida extra al tope' : ''].filter(Boolean).join(' y ');   // ❤ el tope común (P354)
    try{ mesaLinea(`🩸 El Relicario de ${d.atacante.nombre} late por matar a ${d.defensor.nombre} con daño especial: ${txt}`, 'recordatorio'); }catch(err){}
    // 🙈 (P320) quien atacó lo siente; (P420) se lo explica al final del turno, sin decir a quién mató (js/130).
    if(talNeutro()) try{ await ocultoFinAvisar(ta, {que: 'relicario', txt, icono: '🩸', titulo: 'Relicario', mesa: `🩸 El Relicario de ${d.atacante.nombre} late: ${txt}`}); }catch(err){}
    return {n};
  }catch(err){ console.error('El Relicario:', err); return null; }
}
// La Cabeza reducida y el Muñeco vudú: una vez por turno de quien usó la varita (por ronda: el turno de cada uno es uno por ronda).
const talismanUsados = new Set();
function talismanUnaVez(d, ef){
  const m = /^🔮 ([^:]+):/.exec(String((ef && ef.detalle) || ''));
  if(!m) return true;
  const k = `${m[1]}|${d.atacante.tokenId}@${Math.round(num(mantenimientoNumero))}`;
  if(talismanUsados.has(k)) return false;
  talismanUsados.add(k);
  return true;
}
// Lo que lleva quien atacó: el resumen de un personaje o el equipo de un creep (null si no se sabe: una invocación).
function talEquipoDe(t){
  if(!t || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) return null;
  if(t.tipo === 'creep'){ const sc = creepPrivadoDe(t.fichaId); return sc ? {creep: sc} : null; }
  const f = fichasPub.get(t.fichaId);
  return f && f.resumen ? {resumen: f.resumen} : null;
}
// La Cabeza reducida y el Muñeco vudú: el estado que dejan al hacer daño especial, una vez por turno de quien atacó.
async function talAlDanoEspecial(d){
  const ta = tokens.get(d.atacante.tokenId), eq = talEquipoDe(ta);
  if(!eq) return;
  const lista = eq.creep ? Combatiente.talismanesDanoEsp(Combatiente.equipoPuesto(eq.creep)) : (eq.resumen.alDanoEsp || []);
  for(const x of lista){
    const k = `${x.de}|${d.atacante.tokenId}@${Math.round(num(mantenimientoNumero))}`;
    if(talismanUsados.has(k)) continue;
    talismanUsados.add(k);
    const r = await dueloAplicarEfectoBase(d, {nombre: x.nombre, caras: 1, exitos: 1, spec: {nombre: x.nombre, turnos: x.turnos}});
    try{ mesaLinea(`🔮 ${x.de} de ${d.atacante.nombre}: ${d.defensor.nombre} ${r && r.manual ? `queda ${x.nombre} (a mano)` : `queda ${x.nombre} ${x.turnos} turno${x.turnos === 1 ? '' : 's'}`}${r && r.nota ? ' · ' + r.nota : ''}`, 'recordatorio'); }catch(err){}
  }
}
// El Orbe salvaje: la tirada (antes del daño). → {mult, propio, d, nombre} o null si quien atacó no lo lleva.
// ¿Lleva un Orbe salvaje quien ataca? → {tipo: true | 'domado', nombre} o null.
function talSalvajeTipo(d){
  const ta = tokens.get(d.atacante && d.atacante.tokenId), eq = talEquipoDe(ta);
  if(!eq) return null;
  let tipo = null, nombre = '';
  if(eq.creep){ const o = Combatiente.equipoPuesto(eq.creep).find(i => i && i.orbeSalvaje === 'domado') || Combatiente.equipoPuesto(eq.creep).find(i => i && i.orbeSalvaje); if(o){ tipo = o.orbeSalvaje; nombre = o.nombre; } }
  else if(eq.resumen.orbeSalvaje){ tipo = eq.resumen.orbeSalvaje === 'domado' ? 'domado' : true; nombre = eq.resumen.orbeSalvajeNombre || 'Orbe salvaje'; }
  return tipo ? {tipo, nombre} : null;
}
// El d6 (sin publicar) → {mult, propio, d, nombre} o null.
function talSalvajeRodar(d){
  const t = talSalvajeTipo(d);
  if(!t) return null;
  const dado = 1 + Math.floor(Math.random() * 6), x = Combatiente.orbeSalvaje({orbeSalvaje: t.tipo}, dado);
  return {mult: x.mult, propio: x.propio, d: dado, nombre: t.nombre};
}
// La Mesa: el d6 y qué pasa.
// `o.sinDados`: el d6 ya rodó en el cuadro del duelo (comun/duelo.js, tirarSalvaje, 2026-11-19): solo la línea que dice qué pasa.
async function talSalvajeAnunciar(d, sv, o){
  if(!sv) return;
  const ta = tokens.get(d.atacante && d.atacante.tokenId);
  const txt = sv.mult > 1 ? `¡el daño especial sale ${sv.mult === 3 ? 'triple' : 'doble'}!` : sv.propio ? `el mismo daño que le entre a ${talNeutro() ? 'su objetivo' : d.defensor.nombre} le entra también a ${d.atacante.nombre}` : 'no pasa nada';
  if(!(o && o.sinDados)) try{ await mesaPublicar(`${d.atacante.nombre} · ${sv.nombre}`, {formula: '1d6', rolls: [sv.d], mod: 0, total: sv.d, quien: d.atacante.nombre, ...(ta && ta.tipo === 'creep' ? {desde: 'gm'} : {})}); }catch(err){}
  try{ mesaLinea(`🔮 ${sv.nombre} de ${d.atacante.nombre} (1d6 → ${sv.d}${sv.manual ? ', a mano' : ''}): ${txt}`, 'recordatorio'); }catch(err){}
}
/* 🔮 (2026-11-19, dueño: «la solución sería que esta tirada no fuera automática») El d6 es su propio paso en el cuadro del duelo: al tirar el daño,
   comun/duelo.js pregunta si quien ataca lo lleva (gancho `orbeSalvajeTipo` → talSalvajeTipo) y deja `dano.salvaje.pend`; quien maneja al atacante (o
   el GM por él) tira el 1d6 o lo elige a mano (tirarSalvaje) y recién ahí se aplica el daño, con ese `dano.salvaje`. Si el daño se tiró en una pantalla
   sin el mapa, se tira acá, al aplicar, como antes (el respaldo raro). */
async function talSalvajeTirar(d){
  const sv = talSalvajeRodar(d);
  await talSalvajeAnunciar(d, sv);
  return sv;
}
// El Orbe salvaje con 1: lo mismo que le entró al rival, directo a quien atacó.
async function talSalvajePropio(d, entro, sal){
  const ta = tokens.get(d.atacante.tokenId);
  const n = Math.max(0, Math.round(num(entro)));
  if(!ta || !n) return;
  const res = ta.tipo === 'pj' && String(ta.fichaId).includes(SEP_INVOCACION) ? await danioInv(ta, String(n), true)
    : ta.tipo === 'creep' ? await danioCreep(ta, String(n), true) : await danioPj(ta, String(n), true);
  // 📣 (P246) el aviso a quien atacó, con la cuenta (js/08); si no hay cuenta, la línea de siempre.
  if(!danoDirectoCuentaYAviso(ta, n, res, {nombre: `el ${sal.nombre}, que salió con 1`, titulo: sal.nombre, icono: '🔮', ...(talNeutro() ? {ocultoFin: {que: 'salvaje', orbe: sal.nombre}} : {})}))
    try{ mesaLinea(`🔮 ${sal.nombre}: a ${d.atacante.nombre} también le entran ${fmt(num(res.r.recibido))} de daño`, 'recordatorio'); }catch(err){}
}
// El Orbe del custodio: ganó una tirada de PdG.Esp (en la pantalla de quien tiró).
function talCustodio(d){
  const ta = tokens.get(d.atacante.tokenId), eq = talEquipoDe(ta);
  if(!eq || typeof orbeCustodioMapa !== 'function') return;
  let n = 0, nombre = 'Orbe del custodio';
  if(eq.creep){ const o = Combatiente.equipoPuesto(eq.creep).find(i => i && num(i.orbeCustodio) > 0); if(o){ n = num(o.orbeCustodio); nombre = o.nombre; } }
  else n = num(eq.resumen.orbeCustodio);
  if(!(n > 0)) return;
  orbeCustodioMapa({fichaId: ta.fichaId, tipo: ta.tipo === 'creep' ? 'creep' : 'pj', n, orbe: nombre, quien: d.atacante.nombre});
}
// El Orbe de resguardo: ganó una tirada de PdG.Esp → Vida extra N para sí, una vez por turno (por ronda).
async function talResguardo(d){
  const ta = tokens.get(d.atacante.tokenId), eq = talEquipoDe(ta);
  if(!eq) return;
  let n = 0, nombre = 'Orbe de resguardo';
  if(eq.creep){ const o = Combatiente.equipoPuesto(eq.creep).filter(i => i && num(i.orbeResguardo) > 0).sort((a, b) => num(b.orbeResguardo) - num(a.orbeResguardo))[0]; if(o){ n = num(o.orbeResguardo); nombre = o.nombre; } }
  else n = num(eq.resumen.orbeResguardo);
  if(!(n > 0)) return;
  const k = `resguardo|${d.atacante.tokenId}@${Math.round(num(mantenimientoNumero))}`;
  if(talismanUsados.has(k)) return;
  talismanUsados.add(k);
  // (2026-11-10, probado en el mapa: recargar la página del GM a mitad del turno borraba la marca y el Orbe daba un segundo escudo) En un creep la
  // marca queda también guardada en su ficha (`resguardoTurno`), así vale aunque la pantalla se recargue.
  if(ta.tipo === 'creep' && eq.creep && eq.creep.resguardoTurno === k) return;
  const spec = {nombre: 'Escudo especial', turnos: 1, escudoMagico: n};   // un escudo (P227, 2026-10-27; antes «Vida extra»)
  try{
    if(ta.tipo === 'creep'){
      let dado = false;
      await modificarCreep(ta.fichaId, sc => { if(sc.resguardoTurno === k) return; sc.resguardoTurno = k; dado = true; EstadosAplicar.aplicarACreep(sc, spec); });
      if(!dado) return;
    }
    else await EstadosAplicar.encolarPj({fichaId: ta.fichaId, duenoUid: ta.duenoUid, spec, origen: `${d.atacante.nombre} · ${nombre}`});
    try{ mesaLinea(`🔮 ${nombre}: ${d.atacante.nombre} recibe un escudo de ${n} hasta su próximo turno`, 'recordatorio'); }catch(err){}
  }catch(err){ console.error('El Orbe de resguardo:', err); }
}
// Lo que pasa al ganar una tirada de PdG.Esp (el hook del duelo, en la pantalla de quien tiró).
function talPdgEspGanado(d){
  talCustodio(d);
  talResguardo(d).catch(err => console.error('El Orbe de resguardo:', err));
}
/* La Botella con un diablito: el aviso del +N y, si en los dados del daño especial salió algún 1, la quemadura. La quemadura no se descuenta
   sola (dueño, 2026-10-18: «que aparezca un cartel… el diablillo se te ríe, te hace 2 de daño de fuego y vos ponés aplicar»): un momento
   `diablito` le abre el Anuncio a quien maneja al que lleva la Botella (`diablitoMomento`), con «Aplicar». */
async function talBotella(d, n, rolls){
  const ta = tokens.get(d.atacante.tokenId);
  if(!ta) return;
  const uno = (rolls || []).some(x => num(x) === 1);
  if(!uno){ try{ mesaLinea(`😈 La Botella de ${d.atacante.nombre}: el diablito suma +${n} al daño especial`, 'recordatorio'); }catch(err){} return; }
  const f = ta.tipo === 'creep' ? null : fichasPub.get(String(ta.fichaId).split(SEP_INVOCACION)[0]);
  const paraUid = ta.tipo === 'creep' ? fbUsuario.uid : (f && f.resumen && f.resumen.control) || (f && f.duenoUid) || ta.duenoUid;
  try{ mesaLinea(`😈 La Botella de ${d.atacante.nombre}: +${n} al daño especial… pero salió un 1 en los dados y el diablito se ríe: ${n} de fuego para ${d.atacante.nombre}`, 'recordatorio'); }catch(err){}
  // 🙈 (P320) contra un escondido: la quemadura le llega igual a quien la lleva, pero sin decir que fue por el daño que hizo.
  // 😈 (P420) …y le llega al final del turno, con la mini explicación (js/130).
  const neutro = talNeutro();
  const fin = neutro && typeof ocultoFinDatos === 'function' ? ocultoFinDatos('diablito', {n, quien: d.atacante.nombre, creep: ta.tipo === 'creep'}) : null;
  await momentoAbrir({tipo: 'diablito', icono: '😈', titulo: `El diablito de la Botella se ríe de ${d.atacante.nombre}`, estado: 'esperando',
    resultado: neutro ? `${n} de fuego para ${d.atacante.nombre}.` : `Salió un 1 en los dados del daño especial: ${n} de fuego para ${d.atacante.nombre}.`,
    datos: {tokenId: d.atacante.tokenId, n, paraUid, quien: d.atacante.nombre, ...(neutro ? {sinPorque: true} : {}), ...(fin ? {finTurno: fin.finTurno, explica: fin.explica} : {})}});
}
const diablitosVistos = new Set();
function diablitoMomento(id, d){
  const dt = d.datos || {};
  if(d.estado !== 'esperando' || !fbUsuario || dt.paraUid !== fbUsuario.uid || diablitosVistos.has(id)) return false;
  diablitosVistos.add(id);
  const base = {clave: 'diablito:' + id, icono: '😈', titulo: 'El diablito se ríe'};
  const paso = dt.explica ? {titulo: '🙈 Había alguien oculto', texto: dt.explica}
    : {titulo: 'La Botella', texto: dt.sinPorque ? `El diablito de la Botella se te ríe y te hace ${dt.n} de daño de fuego.` : `Salió un 1 en los dados de tu daño especial: el diablito se te ríe y te hace ${dt.n} de daño de fuego.`};
  AvisoCombate.mostrar({...base, pasos: [paso], botones: [{texto: `🔥 Aplicar ${dt.n} de fuego`, id: 'diablito-aplicar', alClic: async () => {
    const b = document.getElementById('diablito-aplicar'); if(b){ b.disabled = true; b.textContent = 'Aplicando…'; }
    const t = tokens.get(dt.tokenId);
    let txt = '';
    try{
      if(!t) throw new Error('sin token');
      const res = t.tipo === 'pj' && String(t.fichaId).includes(SEP_INVOCACION) ? await danioInv(t, String(dt.n), true)
        : t.tipo === 'creep' ? await danioCreep(t, String(dt.n), true) : await danioPj(t, String(dt.n), true);
      txt = `${fmt(num(res.r.recibido))} de fuego (${fmt(num(res.previo))} → ${fmt(num(res.nuevo))})`;
      try{ mesaLinea(`😈 El diablito quemó a ${dt.quien}: ${txt}`, 'recordatorio'); }catch(err){}
    }catch(err){ console.error('El diablito:', err); txt = 'no se pudo aplicar solo: a mano'; }
    try{ momentoActualizar(id, {estado: 'listo', resultado: `${dt.quien}: ${txt}.`}); }catch(err){}
    AvisoCombate.mostrar({...base, pasos: [paso], veredicto: {tono: 'malo', grande: '¡TE QUEMÓ!', chico: txt}, botones: [{texto: 'Entendido', alClic: () => AvisoCombate.cerrar()}]});
  }}], alCerrar: () => { diablitosVistos.delete(id); }});   // cerrado sin aplicar: vuelve a aparecer con el próximo cambio del momento
  return true;
}
// 💍 Los anillos elementales: cuánto suma quien atacó al daño de ese elemento (y lo cuenta en la Mesa).
const talMasDanoElem = (d, el, simular) => talMasDanoDe(d, el, simular).n;
function talMasDanoDe(d, el, simular){   // → {n, de: 'Anillo de chispa'}
  const ta = tokens.get(d.atacante.tokenId), eq = talEquipoDe(ta);
  if(!el) return {n: 0, de: ''};
  let n = 0, de = 'El anillo';
  if(eq && eq.creep){ const r = CreepCalculo.masDanoElem(eq.creep, el); n = r.n; if(r.fuentes.length) de = r.fuentes.join(' y '); }   // anillos y pasivas (comun/creep-calculo.js)
  else if(eq){ n = num((eq.resumen.masDanoElem || {})[el]); const de0 = (eq.resumen.masDanoElemDe || {})[el]; if(de0) de = de0; }   // (🔥 con la Afinidad elemental, P485)
  else if(ta && ta.tipo === 'creep' && !String(ta.fichaId || '').includes(SEP_INVOCACION)){   // 💍 un jugador no ve la ficha del creep: lo público (2026-11-10)
    const x = ((creepsPub.get(ta.fichaId) || {}).masDanoElem || {})[el];
    if(x){ n = num(x.n); if(x.de) de = x.de; }
  }
  if(n > 0 && !simular && !(d.atacante && d.atacante.tipo === 'creep')) try{ mesaLinea(`💍 ${de} de ${d.atacante.nombre}: +${n} al daño de ${Combatiente.ELEMENTOS && Combatiente.ELEMENTOS[el] ? Combatiente.ELEMENTOS[el].nombre || el : el}`, 'recordatorio'); }catch(err){}
  return {n, de: String(de).slice(0, 60)};
}
/* 🔔 La Campana de bronce y 🧉 el Matelisto Taragüí (2026-10-18): el botón de la Botonera (data-talisman). La Campana: una vez por combate (la
   marca `S.meta.campanaUsada`, que se libera al volver a narrativo, js/25), 1 No2; a quien la toca y a sus aliados a 2 o menos les saca Pajaritos
   y Confusión. El Matelisto: una vez por ronda (`S.meta.mateRonda`), en su turno (fuera de turno avisa y deja seguir): un aliado al lado recibe
   2 No2, aunque pase su máximo (dueño; lo de más se va en la próxima recarga). A los personajes les llega por aviso (comun/recibidos.js); a los creeps, directo. */
const TAL_CAMPANA_SACA = ['Pajaritos', 'Confusión'];
async function talismanAccion(fichaId, itemId){
  const S = bn && bn.fichaId === fichaId ? bn.S : null;
  const it = S && (S.inventario || []).find(i => i && i.id === itemId);
  const t = [...tokens.values()].find(x => x && x.fichaId === fichaId && x.tipo === 'pj');
  if(!S || !it){ toast('No se encontró el talismán'); return; }
  if(!t){ toast(`${it.nombre}: tu token no está en este mapa`); return; }
  const quien = nombreDe(t);
  if(it.accionTalisman === 'campana'){
    if(S.meta && S.meta.campanaUsada && !(await Confirmar.preguntar(`${it.nombre}: ya la tocaste en este combate (es una vez por combate). ¿Tocarla igual? Lo decide la mesa.`, {titulo: 'La campana', icono: '🔔'}))) return;
    if(num(S.nitros) < 1 && !(await Confirmar.preguntar(`${it.nombre} cuesta 1 No2 y no te quedan. ¿Tocarla igual?`, {titulo: 'La campana', icono: '🔔'}))) return;
    await editarPersonajeMapa(fichaId, S2 => { S2.nitros = Math.max(0, num(S2.nitros) - 1); S2.meta = {...(S2.meta || {}), campanaUsada: true}; return ['nitros', 'general']; });
    const lista = [{t}, ...aliadosAlLado(t, 2)];
    const sacados = [];
    for(const {t: x} of lista){
      const est = typeof confusionEstadosDe === 'function' ? confusionEstadosDe(x) : [];
      const tiene = TAL_CAMPANA_SACA.filter(n => est.some(e => e && e.activo !== false && e.nombre === n));
      if(!tiene.length) continue;
      try{
        if(x.tipo === 'creep') await modificarCreep(x.fichaId, sc => { sc.estados = (sc.estados || []).filter(e => !(e && TAL_CAMPANA_SACA.includes(e.nombre))); return true; });
        else for(const n of tiene) await EstadosAplicar.encolarPj({fichaId: x.fichaId, duenoUid: x.duenoUid, spec: {nombre: 'Acortar estado', estado: n, stacks: 20}, origen: `${quien} · ${it.nombre}`});
        sacados.push(`${nombreDe(x)} (${tiene.join(', ')})`);
      }catch(err){ console.error('La campana:', err); sacados.push(`${nombreDe(x)}: a mano`); }
    }
    const txt = sacados.length ? `despierta a ${sacados.join(' · ')}` : 'nadie a 2 casillas tenía Pajaritos ni Confusión';
    try{ mesaLinea(`🔔 ${quien} toca la ${it.nombre}: ${txt}`, 'recordatorio'); }catch(err){}
    try{ momentoAbrir({tipo: 'zona-renueva', icono: '🔔', titulo: `${quien} toca la campana`, estado: 'listo', resultado: txt, datos: {}}); }catch(err){}
    return;
  }
  if(it.accionTalisman === 'mate'){
    const ronda = typeof window.rondaDeCombate === 'function' ? window.rondaDeCombate() : '';
    if(S.meta && S.meta.mateRonda === ronda && !(await Confirmar.preguntar(`${it.nombre}: ya pasaste el mate en esta ronda. ¿Pasarlo igual? Lo decide la mesa.`, {titulo: 'La ronda de mate', icono: '🧉'}))) return;
    const tid = idDeToken(t);
    if(modoMapa === 'combate' && typeof esSuTurno === 'function' && !esSuTurno(tid) && !(await Confirmar.preguntar(`El mate se pasa en tu turno, y no es tu turno. ¿Pasarlo igual?`, {titulo: 'La ronda de mate', icono: '🧉'}))) return;
    const lista = aliadosAlLado(t, 1);
    if(!lista.length){ toast('🧉 No hay ningún aliado al lado tuyo para pasarle el mate'); return; }
    const el = lista.length === 1 ? lista[0] : await new Promise(res => {
      let listo = false;
      const fin = x => { if(listo) return; listo = true; AvisoCombate.cerrar(); res(x); };
      AvisoCombate.mostrar({icono: '🧉', titulo: `${it.nombre}: ¿a quién le pasás el mate?`, texto: 'Recupera 2 No2.',
        botones: [...lista.map(a => ({texto: nombreDe(a.t), alClic: () => fin(a)})), {texto: 'A nadie', sec: true, alClic: () => fin(null)}], alCerrar: () => fin(null)});
    });
    if(!el) return;
    await editarPersonajeMapa(fichaId, S2 => { S2.meta = {...(S2.meta || {}), mateRonda: ronda}; return ['general']; });
    try{
      if(el.t.tipo === 'creep') await modificarCreep(el.t.fichaId, sc => { sc.nitros = num(sc.nitros) + 2; return true; });   // aunque pase su máximo (dueño)
      else{ const f = fichasPub.get(String(el.t.fichaId).split(SEP_INVOCACION)[0]); await EstadosAplicar.encolarPj({fichaId: el.t.fichaId, duenoUid: (f && f.duenoUid) || el.t.duenoUid, spec: {nombre: 'Gana No2', stacks: 2}, origen: `${quien} · ${it.nombre}`}); }
      try{ mesaLinea(`🧉 ${quien} le pasa el mate a ${nombreDe(el.t)}: recupera 2 No2`, 'recordatorio'); }catch(err){}
    }catch(err){ console.error('El mate:', err); toast('🧉 No se pudo pasar el mate: a mano'); }
  }
}
/* 🔮 La Bola de cristal (2026-10-18, dueño): al empezar el turno de quien la lleva, si dentro de su campo de visión hay algo oculto para los
   jugadores (un creep en sigilo, una trampa del GM sin disparar ni descubrir), se anuncia junto con el inicio del turno (js/04
   inicioTurnoPendiente, en la pantalla del GM, que ve todo). Sin decir dónde ni qué. → el paso del cartel, o null. */
function bolaCristalAviso(t){
  const f = fichasPub.get(String(t.fichaId).split(SEP_INVOCACION)[0]);
  if(!(f && f.resumen && f.resumen.bolaCristal) || typeof celdasVisionDe !== 'function') return null;
  const vista = new Set(celdasVisionDe(t));
  const enVista = (col, fila) => vista.has(nbPack(col, fila));
  let hay = false;
  tokens.forEach(x => { if(!hay && x && x.tipo === 'creep' && !x.oculto && !x.bajoTierra && typeof enSigilo === 'function' && enSigilo(x) && enVista(x.col, x.fila)) hay = true; });
  if(!hay) elementos.forEach(el => { if(!hay && el && el.trampa && !el.disparada && !el.descubierta && typeof trampaEsDelGM === 'function' && trampaEsDelGM(el)
    && celdasDeElemento(el).some(c => enVista(c.col, c.fila))) hay = true; });
  return hay ? {titulo: '🔮 Bola de cristal', texto: 'La bola se nubla: hay algo oculto dentro de tu campo de visión.'} : null;
}

/* 🚩 Los Estandartes (2026-10-18, dueño): a los aliados al lado de quien lleva uno, el estado «🚩 <estandarte>» con su bono (+2 Res.CC, +3 Res.Mt,
   +1 Defensa, +1 Defensa especial), mientras sigan al lado; al alejarse, se les va. Lo hace la pantalla del GM (cada 1,5 s): a un creep, directo;
   a un personaje o invocación, por aviso (comun/recibidos.js: el estado, o «Quitar estado»). Lo mandado se recuerda 2 minutos para no repetirlo. */
const ESTANDARTE_PREFIJO = '🚩 ';
const estandarteEnviados = new Map();   // clave → hora del último envío
function estandartesDe(t){
  if(!t || !t.fichaId) return [];
  if(t.tipo === 'creep'){ const sc = creepPrivadoDe(t.fichaId); return sc ? CreepCalculo.estandartes(sc) : []; }   // del equipo y de las pasivas
  if(String(t.fichaId).includes(SEP_INVOCACION)) return [];
  const f = fichasPub.get(t.fichaId);
  return (f && f.resumen && f.resumen.estandartes) || [];
}
async function estandartesRevisar(){
  if(!soyGM || !fbDb) return;
  const quiere = new Map();   // tokenId del aliado → Map(nombre del estado → {stat, val})
  tokens.forEach((t, id) => {
    const lista = estandartesDe(t);
    if(!lista.length || tokenFueraDeCombate(id)) return;
    lista.forEach(e => aliadosAlLado(t, Math.max(1, Math.round(num(e.rango)) || 1)).filter(a => typeof esInerte !== 'function' || !esInerte(a.t)).forEach(a => {   // (☠ a un caído no le llega: aliadosAlLado, js/26)   // (al estandarte clavado o al tótem, no: 2026-11-10)   // `rango`: hasta dónde llega (sin él, al lado)
      if(!quiere.has(a.id)) quiere.set(a.id, new Map());
      quiere.get(a.id).set(ESTANDARTE_PREFIJO + e.nombre, e);
    }));
  });
  const ahora = Date.now(), reciente = k => ahora - num(estandarteEnviados.get(k)) < 120000;   // no repetir el aviso por 2 minutos (si su dueño no está conectado, espera)
  for(const [id, x] of tokens){
    if(!x || !x.fichaId) continue;
    const tiene = (typeof confusionEstadosDe === 'function' ? confusionEstadosDe(x) : []).filter(e => e && e.activo !== false && String(e.nombre || '').startsWith(ESTANDARTE_PREFIJO)).map(e => e.nombre);
    const q = quiere.get(id) || new Map();
    const poner = [...q.keys()].filter(n => !tiene.includes(n)), sacar = tiene.filter(n => !q.has(n));
    for(const n of poner){
      const k = `${id}|+${n}`; if(reciente(k)) continue; estandarteEnviados.set(k, ahora); estandarteEnviados.delete(`${id}|-${n}`);   // (2026-11-10) si sale y vuelve a entrar enseguida, se lo vuelve a poner
      const e = q.get(n), mods = Array.isArray(e.mods) && e.mods.length ? e.mods : [{stat: e.stat, val: e.val}];   // varios bonos (2026-11-10)
      const ETQ = Object.assign({def: 'Defensa'}, (typeof CreepCalculo !== 'undefined' && CreepCalculo.STAT_LABEL) || {}), lbl = m => `+${m.val} ${ETQ[m.stat] || m.stat}`;   // (2026-11-10: FichaCalculo no existe en el mapa: cortaba el estandarte de varios bonos)
      const spec = {nombre: n, polaridad: 'buff', permanente: true, mods: mods.map(m => ({stat: m.stat, val: m.val})), detalle: `${num(e.rango) > 1 ? `A ${Math.round(num(e.rango))} casillas o menos` : 'Al lado'} de un aliado con ${e.nombre}: ${mods.map(lbl).join(' y ')}. Se va cuando se aleja.`};
      try{
        if(x.tipo === 'creep') await modificarCreep(x.fichaId, sc => EstadosAplicar.aplicarACreep(sc, spec));
        else{ const f = fichasPub.get(String(x.fichaId).split(SEP_INVOCACION)[0]); await EstadosAplicar.encolarPj({fichaId: x.fichaId, duenoUid: (f && f.duenoUid) || x.duenoUid, spec, origen: e.nombre}); }
      }catch(err){ console.error('El estandarte:', err); }
    }
    for(const n of sacar){
      const k = `${id}|-${n}`; if(reciente(k)) continue; estandarteEnviados.set(k, ahora); estandarteEnviados.delete(`${id}|+${n}`);
      try{
        if(x.tipo === 'creep') await modificarCreep(x.fichaId, sc => { sc.estados = (sc.estados || []).filter(e => !(e && e.nombre === n)); return true; });
        else{ const f = fichasPub.get(String(x.fichaId).split(SEP_INVOCACION)[0]); await EstadosAplicar.encolarPj({fichaId: x.fichaId, duenoUid: (f && f.duenoUid) || x.duenoUid, spec: {nombre: 'Quitar estado', estado: n}, origen: n.slice(ESTANDARTE_PREFIJO.length)}); }
      }catch(err){ console.error('El estandarte:', err); }
    }
  }
}
setInterval(() => { estandartesRevisar().catch(err => console.error('Los estandartes:', err)); }, 1500);
/* ✝️ La Cruz de plata (ex Contrahechizo; campo `contrahechizo`, id tal-contrahechizo) (2026-10-18, dueño): Res.Esp +2 (un mod del talismán) y, una vez por ronda, cuando quien lo lleva le gana la Res.Esp a una
   habilidad o varita especial, los estados que le iba a dejar le rebotan 1 turno a quien se la tiró (sin el daño ni la cura). Desde el hook
   `habResistida` del duelo, en la pantalla del GM. */
async function talContrahechizo(d){
  const ta = tokens.get(d.defensor.tokenId), eq = talEquipoDe(ta);
  if(!eq) return;
  const tiene = eq.creep ? Combatiente.equipoPuesto(eq.creep).some(i => i && i.contrahechizo) : !!eq.resumen.contrahechizo;
  const contra = (d.hab && Array.isArray(d.hab.contra) ? d.hab.contra : []).map(x => typeof x === 'string' ? x : x && x.stat);
  if(!tiene || !contra.includes('resmg')) return;
  const efs = (d.hab.efectos || []).filter(e => e && e.spec && e.spec.nombre && !(num(e.cura) > 0) && e.no2 === undefined);
  if(!efs.length) return;
  const k = `contrahechizo|${d.defensor.tokenId}@${Math.round(num(mantenimientoNumero))}`;
  if(talismanUsados.has(k)) return;
  talismanUsados.add(k);
  const d2 = {...d, atacante: d.defensor, defensor: d.atacante};
  const notas = [];
  for(const ef of efs){
    const r = await dueloAplicarEfectoBase(d2, {...ef, caras: 1, exitos: 1, spec: {...ef.spec, turnos: 1}}).catch(err => { console.error('La Cruz de plata:', err); return {manual: true}; });
    notas.push(`${ef.spec.nombre}${r && r.manual ? ' (a mano)' : r && r.nota && /no entr|inmune/i.test(r.nota) ? ' (no entró)' : ''}`);
  }
  const txt = `${d.defensor.nombre} resiste ${d.hab.nombre || 'la habilidad'} y le rebota a ${d.atacante.nombre}: ${notas.join(', ')} (1 turno)`;
  try{ mesaLinea(`✝️ Cruz de plata: ${txt}`, 'recordatorio'); }catch(err){}
  try{ momentoAbrir({tipo: 'zona-renueva', icono: '✝️', titulo: 'Cruz de plata', estado: 'listo', resultado: txt, datos: {}}); }catch(err){}
  // 🙈 (P320) si quien la resistió está escondido, las dos de arriba van solo a su bando (js/130); a quien la lanzó, sin decir quién.
  // (P420) y se lo explica al final del turno (js/130).
  if(talNeutro()) try{ await ocultoFinAvisar(tokens.get(d.atacante.tokenId), {que: 'cruz', hab: d.hab.nombre || 'la habilidad', notas: notas.join(', '), icono: '✝️', titulo: 'Cruz de plata',
    mesa: `✝️ Una Cruz de plata le rebota ${d.hab.nombre || 'la habilidad'} a ${d.atacante.nombre}: ${notas.join(', ')} (1 turno)`}); }catch(err){}
}

