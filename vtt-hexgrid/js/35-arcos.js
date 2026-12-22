/* =========================================================
   🏹 LAS MECÁNICAS DE ARCO AL APUNTAR (2026-10-11, dueño; docs/ideas-arcos-flechas.md, «Lo que eligió el dueño de la segunda ronda»).
   Después de la línea de tiro, la distancia ideal (js/32) y la apuntada (js/13), el disparo suma lo que trae el arma (Combatiente.RASGOS_ARCO;
   valen en cualquier arma de rango):
   - Largo alcance: más allá del alcance (hasta Combatiente.LARGO_ALCANCE_MAX de más), −N PdG por casillero de más.
   - Emboscada: el primer disparo de ese tirador desde que el mapa pasó a combate, Crítico frecuente +N (se libera al volver a narrativo, js/25).
   - Matabestias: +N de daño contra un creep cuyo tipo de criatura es bestia (lo publica CreepCalculo.tarjetaPublica).
   - Contra el Marcado: +N PdG contra un Marcado.
   - Espalda a distancia: si todos los casilleros que cruza el disparo están en el punto ciego del objetivo (sin sigilo).
   - Tensar: pregunta si se tensa a fondo (1 No2 más → +N PdG); lo paga `msg.alTensar(costo)` de quien dispara (sin eso, no se ofrece).
   Todo va al `tiro` del duelo ({pdg, crit, critpot, fijo, ignora, motivo}), como la distancia ideal. Nunca traba el disparo.
   ========================================================= */
const emboscadaUsadas = new Set();
const primerDisparoUsados = new Set();   // el +1 dado del primer disparo del combate (se libera con la Emboscada, js/25)
function arcoSumar(tiro, o, motivo){
  tiro = tiro || {motivo: ''};
  Object.keys(o).forEach(k => { if(num(o[k])) tiro[k] = num(tiro[k]) + num(o[k]); });
  tiro.motivo = !tiro.motivo ? motivo : tiro.motivo.split(' y ').includes(motivo) ? tiro.motivo : `${tiro.motivo} y ${motivo}`;   // sin repetir («emboscada y emboscada»)
  return tiro;
}
// ¿Todos los casilleros que cruza el disparo (sin el del objetivo) están en su punto ciego? El mismo «atrás» que porLaEspalda (js/13).
function arcoPorLaEspalda(atq, def){
  if(!atq || !def) return false;
  const k = ((Math.round(num(def.rotacion || 0) / 60) % 6) + 6) % 6;
  const rot = k * 60 * Math.PI / 180, bx = Math.sin(rot), by = -Math.cos(rot);
  const d = hexCentro(def.col, def.fila);
  const enCiego = c => {
    const p = hexCentro(c.col, c.fila), vx = p.x - d.x, vy = p.y - d.y, largo = Math.hypot(vx, vy);
    if(!largo) return true;
    return Math.acos(Math.max(-1, Math.min(1, (vx * bx + vy * by) / largo))) * 180 / Math.PI < VISION_CUNA_CIEGA - 1;
  };
  const celdas = [...tiroCeldas(atq, def, 1), ...tiroCeldas(atq, def, -1), {col: atq.col, fila: atq.fila}];
  return celdas.filter(c => !(c.col === def.col && c.fila === def.fila)).every(enCiego);
}
function arcoEsBestia(t){
  if(!t || t.tipo !== 'creep') return false;
  const v = vinculo(t);
  return String((v && v.tipoCriatura) || '').toLowerCase() === 'bestia';
}
// 🎯 Apuntar (Shooter, 2026-10-11): +X PdG y Crítico potente +2X en este disparo (2026-11-05, dueño: el potente al doble, tope +6); el estado se
// gasta al disparar (arcoApuntarGastar). Lo usa también el 🎯 Headshot (dueño, 2026-12-22: «¿el Headshot tiene que usar el bono de Apuntar?» «sí»).
function arcoApuntarBonos(mio, tiro){
  const ax = Combatiente.apuntandoX(((vinculo(mio) || {}).resumen || {}).estados);
  if(ax) tiro = arcoSumar(tiro, {pdg: ax, critpot: Math.min(8, 2 * ax)}, `apuntando (+${ax})`);
  const apc = apuntaCreep(mio);   // 🎯 Tiro a la cabeza de un creep (2026-10-21): +2 PdG, Crítico frecuente +1 y potente +3 (2026-11-05)
  if(apc) tiro = arcoSumar(tiro, {pdg: num(apc.apunta.pdg), crit: num(apc.apunta.crit), critpot: num(apc.apunta.critpot)}, 'apuntando a la cabeza');
  return tiro;
}
// ¿Es un disparo que usa lo apuntado? Un ataque de rango con el arma, o el Headshot (la habilidad «todo o nada», soloCritico).
const arcoUsaApuntar = ataque => !!(ataque && ataque.rango && (!ataque.hab || ataque.soloCritico));
// Los bonos de las mecánicas del arma contra ese objetivo → el tiro (o el mismo, si no suma nada).
function arcoBonos(mio, t, ataque, tiro){
  if(!mio || !t || !ataque || !ataque.rango || ataque.hab) return tiro;
  tiro = arcoApuntarBonos(mio, tiro);
  tiro = repeticionBonos(mio, t, ataque, tiro);   // 🔁 Repetición (Shooter, 2026-10-13)
  const d = distanciaHex({col: mio.col, fila: mio.fila}, {col: t.col, fila: t.fila});
  const la = Combatiente.largoAlcance(ataque, d, ataque.alcance);
  if(la) tiro = arcoSumar(tiro, {pdg: la.pdg}, `largo alcance (${la.extra} de más)`);
  if(num(ataque.emboscada) > 0 && modoMapa === 'combate' && !emboscadaUsadas.has(mio.id)){
    tiro = arcoSumar(tiro, {crit: Math.round(num(ataque.emboscada))}, 'emboscada');
    emboscadaUsadas.add(mio.id);
  }
  if(num(ataque.matabestias) > 0 && arcoEsBestia(t)) tiro = arcoSumar(tiro, {fijo: Math.round(num(ataque.matabestias))}, 'matabestias');
  if(num(ataque.contraMarcado) > 0 && marcado(t)) tiro = arcoSumar(tiro, {pdg: Math.round(num(ataque.contraMarcado))}, 'contra el Marcado');
  const es = ataque.espaldaDistancia;
  if(es && (num(es.pdg) > 0 || num(es.fijo) > 0) && arcoPorLaEspalda(mio, t)) tiro = arcoSumar(tiro, {pdg: num(es.pdg), fijo: num(es.fijo)}, 'por la espalda');
  // 🎯 Las de ballesta (2026-10-11): alcance con caída, apuntada firme, tirador de apoyo, remate y el primer disparo del combate.
  const ca = Combatiente.caidaDano(ataque, d, ataque.alcance);
  if(ca) tiro = arcoSumar(tiro, {fijo: ca.fijo}, `caída (${ca.extra} de más)`);
  if(num(ataque.apuntadaFirme) > 0 && (typeof apuntadaFirmeActiva === 'function' ? apuntadaFirmeActiva(mio.id) : !seMovioEsteTurno(mio.id) && !seMovioTurnoAnterior(mio.id))) tiro = arcoSumar(tiro, {pdg: Math.round(num(ataque.apuntadaFirme))}, 'apuntada firme');
  if(num(ataque.tiradorApoyo) > 0 && arcoAliadoPegado(mio, t)) tiro = arcoSumar(tiro, {pdg: Math.round(num(ataque.tiradorApoyo))}, 'tirador de apoyo');
  if(num(ataque.remate) > 0 && arcoQuieto(t)) tiro = arcoSumar(tiro, {crit: Math.round(num(ataque.remate))}, 'remate');
  // 🎯 Leña al caído (golpeGracia, 2026-12-08): +N de daño contra un objetivo con la mitad de la vida o menos (la vida, como el Remate: js/69).
  if(num(ataque.golpeGracia) > 0 && typeof remateVida === 'function'){ const v = remateVida(t); if(v !== null && v <= 0.5) tiro = arcoSumar(tiro, {fijo: Math.round(num(ataque.golpeGracia))}, 'leña al caído'); }
  // 🕊 Tiro al vuelo (tiroVuelo, 2026-12-08): +N PdG contra lo que vuela o levita.
  if(num(ataque.tiroVuelo) > 0 && ((typeof vuelaToken === 'function' && vuelaToken(t)) || (typeof statPiesDe === 'function' && statPiesDe(t, 'levitar') > 0))) tiro = arcoSumar(tiro, {pdg: Math.round(num(ataque.tiroVuelo))}, 'tiro al vuelo');
  // 🏹 Las de los arcos Comunes (2026-10-11).
  const emb = modoMapa === 'combate' && !emboscadaUsadas.has(mio.id + '·pot');
  if(emb && (num(ataque.emboscadaPot) > 0 || num(ataque.emboscadaPdg) > 0)){
    tiro = arcoSumar(tiro, {critpot: Math.round(num(ataque.emboscadaPot)), pdg: Math.round(num(ataque.emboscadaPdg))}, 'emboscada');
    emboscadaUsadas.add(mio.id + '·pot');
  }
  const turno = `${mio.id}@${Math.round(num(mantenimientoNumero))}`, enTurno = arcoTurno.get(turno) || {disparos: 0, blanco: '', critico: false};
  if(ataque.respiracion) tiro = arcoSumar(tiro, {pdg: enTurno.disparos === 0 ? 2 : -2}, enTurno.disparos === 0 ? 'respiración contenida' : 'sin respiración (ya disparó)');
  if(ataque.racha && enTurno.critico) tiro = arcoSumar(tiro, {crit: 1}, 'racha');
  if(ataque.abanico && enTurno.disparos > 0 && enTurno.blanco && enTurno.blanco !== t.id) tiro = arcoSumar(tiro, {pdg: 1}, 'abanico');
  const lec = arcoLectura.get(mio.id);
  if(ataque.lectura && lec && lec.blanco === t.id && lec.golpes > 0) tiro = arcoSumar(tiro, {pdg: Math.min(Combatiente.lecturaTope(ataque), lec.golpes)}, 'lectura del viento');
  if(num(ataque.contraCorre) > 0 && typeof window.mapaCasillerosUltimoTurno === 'function' && window.mapaCasillerosUltimoTurno(t.id) >= 3) tiro = arcoSumar(tiro, {pdg: Math.round(num(ataque.contraCorre))}, 'blanco en movimiento');
  if(num(ataque.matagente) > 0 && arcoTipoCriatura(t, ['humano', 'humanoide'])) tiro = arcoSumar(tiro, {fijo: Math.round(num(ataque.matagente))}, 'contra humanos');
  if(num(ataque.matasobrenatural) > 0 && arcoTipoCriatura(t, SOBRENATURAL)) tiro = arcoSumar(tiro, {fijo: Math.round(num(ataque.matasobrenatural))}, 'contra lo sobrenatural');
  if(num(ataque.arcoDuroPdg) < 0) tiro = arcoSumar(tiro, {pdg: num(ataque.arcoDuroPdg)}, 'arco duro (poca Fuerza)');
  arcoTurno.set(turno, {...enTurno, disparos: enTurno.disparos + 1, blanco: t.id});
  arcoUltimo.set(mio.id, {blanco: t.id, ataque, turno});
  if(ataque.primerDisparo && modoMapa === 'combate' && !primerDisparoUsados.has(mio.id)){
    tiro = tiro || {motivo: ''};
    tiro.dado = `1d${Math.round(num(ataque.tipoDado)) || 6}`;
    tiro.motivo = tiro.motivo ? `${tiro.motivo} y primer disparo` : 'primer disparo';
    primerDisparoUsados.add(mio.id);
  }
  return tiro;
}
/* 🏷 Los bonos contra ESTE blanco, para mostrarlos al apuntar (dueño, 2026-12-08: «si entre tus múltiples objetivos hay uno que tenga menos de la
   mitad de la vida, que lata y diga leña al caído… lo mismo con tiro al vuelo»). Las mismas condiciones que arcoBonos, sin tocar nada (no gasta la
   Emboscada ni cuenta disparos). → los nombres de los bonos que valen contra ese blanco. */
function arcoBonosContra(mio, t, ataque){
  const L = [];
  if(!mio || !t || !ataque || ataque.hab) return L;
  try{
    // 🗡 Por la espalda del arma (cuerpo a cuerpo o de rango; dueño, 2026-12-08: «también las de cuerpo a cuerpo, aunque no estén en su rango»):
    // en sigilo y en la cuña ciega del rival (porLaEspalda, js/13), a cualquier distancia: así se sabe a quién conviene ir a buscar.
    if(ataque.espalda && typeof porLaEspalda === 'function' && porLaEspalda(mio, t)) L.push('Por la espalda');
    if(!ataque.rango) return L;   // las demás (las de arco y ballesta) solo vienen en un arma de rango (Combatiente.ataqueDeArma)
    if(num(ataque.matabestias) > 0 && arcoEsBestia(t)) L.push('Matabestias');
    if(num(ataque.contraMarcado) > 0 && marcado(t)) L.push('Contra el Marcado');
    const es = ataque.espaldaDistancia;
    if(es && (num(es.pdg) > 0 || num(es.fijo) > 0) && arcoPorLaEspalda(mio, t) && !L.includes('Por la espalda')) L.push('Por la espalda');
    if(num(ataque.tiradorApoyo) > 0 && arcoAliadoPegado(mio, t)) L.push('Tirador de apoyo');
    if(num(ataque.remate) > 0 && arcoQuieto(t)) L.push('Remate');
    if(num(ataque.golpeGracia) > 0 && typeof remateVida === 'function'){ const v = remateVida(t); if(v !== null && v <= 0.5) L.push('Leña al caído'); }
    if(num(ataque.tiroVuelo) > 0 && ((typeof vuelaToken === 'function' && vuelaToken(t)) || (typeof statPiesDe === 'function' && statPiesDe(t, 'levitar') > 0))) L.push('Tiro al vuelo');
    const lec = arcoLectura.get(mio.id);
    if(ataque.lectura && lec && lec.blanco === t.id && lec.golpes > 0) L.push('Lectura del viento');
    if(num(ataque.contraCorre) > 0 && typeof window.mapaCasillerosUltimoTurno === 'function' && window.mapaCasillerosUltimoTurno(t.id) >= 3) L.push('Blanco en movimiento');
    if(num(ataque.matagente) > 0 && arcoTipoCriatura(t, ['humano', 'humanoide'])) L.push('Contra humanos');
    if(num(ataque.matasobrenatural) > 0 && arcoTipoCriatura(t, SOBRENATURAL)) L.push('Contra lo sobrenatural');
  }catch(err){ console.error('Bonos contra el blanco:', err); }
  return L;
}
let objetivosBonos = null;   // tokenId → [nombres de bonos]: se dibujan como etiqueta sobre el token mientras se apunta (js/05)
function arcoResaltarBonos(mio, ataque, esValido){
  objetivosBonos = null;
  if(!mio || !ataque || ataque.hab) return [];
  const m = new Map();
  tokens.forEach((t, id) => {
    if(id === mio.id || (typeof tiroTokenVisible === 'function' && !tiroTokenVisible(t)) || (esValido && !esValido(t))) return;
    const L = arcoBonosContra(mio, {...t, id}, ataque);
    if(L.length) m.set(id, L);
  });
  objetivosBonos = m.size ? m : null;
  return [...m.entries()].map(([id, L]) => `${(tokens.get(id) || {}).nombre || '?'} (${L.join(', ').toLowerCase()})`);
}
/* 🏹 Lo que el arco recuerda entre disparos (2026-10-11, en la pantalla de quien dispara): los disparos de este turno (Respiración, Abanico) y si
   el último fue crítico (Racha); los golpes seguidos al mismo blanco (Lectura del viento); y, para Encadenar, si el último pegó (lo guarda en el
   personaje o el creep: el costo lo cobra su ficha). Lo actualiza arcoResuelto, con cada duelo que termina (hook disparoResuelto de js/14). */
const arcoTurno = new Map(), arcoLectura = new Map(), arcoUltimo = new Map();
// 🎯 Apuntar: el disparo ya salió con el bono; el estado se va (solo un personaje: lo saca de su ficha).
// El estado de un creep que suma a su próximo disparo (`apunta`: Apuntando a la cabeza), de su ficha privada (lo ve el GM, que es quien lo hace atacar).
function apuntaCreep(mio){
  const sc = mio && mio.tipo === 'creep' ? creepPrivadoDe(mio.fichaId) : null;
  return sc ? (sc.estados || []).find(e => e && e.activo !== false && e.apunta) || null : null;
}
async function arcoApuntarGastar(mio, ataque){
  if(mio && arcoUsaApuntar(ataque) && apuntaCreep(mio)){   // 🎯 el de un creep: se gasta al disparar
    try{ await modificarCreep(String(mio.fichaId), c => { c.estados = (c.estados || []).filter(e => !(e && e.apunta)); return {}; }); }
    catch(err){ console.error('No se pudo gastar el apuntado:', err); mesaLinea(`🎯 ${nombreDe(mio)}: sacale «Apuntando a la cabeza» a mano (ya disparó)`); }
    return;
  }
  if(!mio || !arcoUsaApuntar(ataque) || mio.tipo !== 'pj' || String(mio.fichaId).includes(SEP_INVOCACION)) return;
  if(!Combatiente.apuntandoX(((vinculo(mio) || {}).resumen || {}).estados)) return;
  try{ await editarPersonajeMapa(mio.fichaId, S => { const antes = (S.efectos || []).length; S.efectos = (S.efectos || []).filter(e => e.nombre !== Combatiente.APUNTANDO); return S.efectos.length !== antes; }); }
  catch(err){ console.error('No se pudo gastar el Apuntar:', err); mesaLinea(`🎯 ${nombreDe(mio)}: sacale «Apuntando» a mano (ya disparó)`); }
}
// Contra lo sobrenatural (dueño, 2026-10-11: «no-muertos, demonios y criaturas interdimensionales», y los adefesios).
const SOBRENATURAL = ['no-muerto', 'demonio', 'interdimensional', 'adefesio'];
function arcoTipoCriatura(t, tipos, otros){
  if(!t || t.tipo !== 'creep') return false;
  const v = vinculo(t), tc = String((v && v.tipoCriatura) || '').toLowerCase();
  return tipos.includes(tc) || (otros && tc && !CreepCalculo.TIPOS_CRIATURA.includes(tc));
}
function arcoResuelto(d){
  const tid = d.atacante && d.atacante.tokenId, u = tid && arcoUltimo.get(tid);
  if(!u || u.blanco !== (d.defensor && d.defensor.tokenId)) return;
  const pego = ['pego', 'mitad'].includes(d.resultado), critico = !!(d.crit && d.crit.critico), a = u.ataque;
  const tu = arcoTurno.get(u.turno); if(tu) arcoTurno.set(u.turno, {...tu, critico});
  const lec = arcoLectura.get(tid);
  arcoLectura.set(tid, pego ? {blanco: u.blanco, golpes: (lec && lec.blanco === u.blanco ? lec.golpes : 0) + 1} : {blanco: u.blanco, golpes: 0});
  if(a && a.encadenar){   // Encadenar: el costo del próximo disparo lo cobra su ficha (o el creep): se le anota si este pegó
    const t = tokens.get(tid);
    if(t && t.tipo === 'creep' && soyGM && typeof modificarCreep === 'function') modificarCreep(t.fichaId, sc => { sc.ultimoPego = pego; }).catch(err => console.error('Encadenar:', err));
    else if(t && t.tipo === 'pj' && !String(t.fichaId).includes(SEP_INVOCACION) && typeof editarPersonajeMapa === 'function')
      editarPersonajeMapa(t.fichaId, S => { S.ataquesArma = {...(S.ataquesArma || {}), ['pego:' + (a.armaId || 'sin-arma')]: pego}; return ['otros']; }).catch(err => console.error('Encadenar:', err));
  }
}
// Tirador de apoyo: ¿el objetivo está pegado a un aliado de quien dispara? (un token de su mismo bando que se ve, no él mismo)
function arcoAliadoPegado(mio, t){
  const crep = x => x.tipo === 'creep';
  return [...tokens.entries()].some(([id, x]) => id !== mio.id && id !== t.id && crep(x) === crep(mio) && (!x.oculto || soyGM) && distanciaHex({col: x.col, fila: x.fila}, {col: t.col, fila: t.fila}) === 1);
}
// Remate: el objetivo está Sentado o Inmovilizado.
function arcoQuieto(t){
  const e = estadoDe(t);
  return !!(e && e.estados.some(s => s && s.activo !== false && /^(sentado|inmovilizado)$/i.test(String(s.nombre || '').trim())));
}
/* 🎯 La Remachadora (2026-10-11): cada golpe seguido al mismo blanco suma Perfora +1 (hasta Combatiente.REMACHADORA_MAX); errar, que lo bloqueen o
   tirarle a otro la vuelven a 0. La lleva el mapa del GM, que es el que aplica el daño (js/13) y el que ve terminar los duelos (hook remachadoraErro). */
const remachadoraCuenta = new Map();   // tokenId de quien dispara → {blanco, golpes}
function remachadoraPerfora(d){
  if(!d || !d.ataque || !d.ataque.remachadora) return 0;
  const k = d.atacante && d.atacante.tokenId, b = d.defensor && d.defensor.tokenId, c = remachadoraCuenta.get(k);
  const previos = c && c.blanco === b ? c.golpes : 0;
  remachadoraCuenta.set(k, {blanco: b, golpes: previos + 1});
  return Math.min(Combatiente.REMACHADORA_MAX, previos);
}
function remachadoraErro(d){ if(d && d.atacante) remachadoraCuenta.delete(d.atacante.tokenId); }
// 🏹 Tensar: «¿Tensás a fondo?» (1 No2 más → +N PdG). Se cobra con msg.alTensar; sin eso no se ofrece.
async function arcoTensar(ataque, msg, tiro){
  const n = Math.round(num(ataque && ataque.tensar));
  if(!(n > 0) || !msg || typeof msg.alTensar !== 'function') return tiro;
  const c = Combatiente.TENSAR_NO2;
  const si = await AvisoCombate.preguntar(`Tensar el arco a fondo: pagás ${c} No2 más y el disparo suma +${n} al PdG.`,
    {icono: '🏹', titulo: `¿Tensás el ${ataque.armaNombre || 'arco'}?`, si: `Tensar (+${c} No2 → +${n} PdG)`, no: 'Disparar así'});
  if(!si) return tiro;
  try{ msg.alTensar(c); }catch(err){ console.error('No se pudo cobrar el Tensar:', err); return tiro; }
  return arcoSumar(tiro, {pdg: n}, 'tensado');
}

/* 🔁 REPETICIÓN (Shooter, 2026-10-13, dueño). El estado «Repitiendo» (`repetir`: quedan, hechos, arma, blanco; lo publica el resumen) encadena
   disparos con la misma arma al mismo blanco: el 2.º suma +1 PdG y +1 dado del Tipo del arma, el 3.º +2 y +2. Cambiar de arma o de blanco corta la
   cadena (ese disparo, sin bono). Cada disparo paga sus No2 como siempre. Personajes y, desde el 2026-10-25, creeps (la Ráfaga encadenada: el estado
   vive en su ficha privada, que ve el GM, que es quien dispara con ellos). */
function repeticionDe(mio){
  if(mio && mio.tipo === 'creep'){
    const sc = creepPrivadoDe(mio.fichaId), e = sc && (sc.estados || []).find(x => x && x.repetir && x.activo !== false);
    return e && num(e.stacks) > 0 ? {quedan: num(e.stacks), hechos: num(e.repHechos), arma: String(e.repArma || ''), blanco: String(e.repBlanco || '')} : null;
  }
  const e = (((vinculo(mio) || {}).resumen || {}).estados || []).find(x => x && x.repetir);
  return e && num(e.repetir.quedan) > 0 ? e.repetir : null;
}
const repeticionMismo = (rp, t, ataque) => !num(rp.hechos) || (rp.arma === String(ataque.armaId || '') && rp.blanco === t.id);
function repeticionBonos(mio, t, ataque, tiro){
  const rp = mio && t && ataque ? repeticionDe(mio) : null;
  if(!rp || !num(rp.hechos) || !repeticionMismo(rp, t, ataque)) return tiro;
  const k = Math.round(num(rp.hechos)), caras = Math.max(2, Math.round(num(ataque.tipoDado)) || 4);
  tiro = arcoSumar(tiro, {pdg: k}, `repetición (+${k})`);
  const m = String(tiro.dado || '').match(/^(\d+)d(\d+)$/);
  tiro.dado = !tiro.dado ? `${k}d${caras}` : m && num(m[2]) === caras ? `${num(m[1]) + k}d${caras}` : `${tiro.dado}+${k}d${caras}`;
  return tiro;
}
// Después de disparar: cuenta el disparo (o corta la cadena si cambió el arma o el blanco); al usar los X, el estado se va.
// La cuenta, sobre el estado (el de la ficha del personaje o el del creep): `e` con repHechos/repArma/repBlanco/stacks → {txt, sacar}.
function repeticionContar(e, mio, t, ataque){
  const mismo = !num(e.repHechos) || (String(e.repArma || '') === String(ataque.armaId || '') && String(e.repBlanco || '') === t.id);
  if(!mismo) return {txt: `🔁 ${nombreDe(mio)} cambió de arma o de blanco: se cortó la ${mio.tipo === 'creep' ? 'Ráfaga encadenada' : 'Repetición'}`, sacar: true};
  e.repHechos = num(e.repHechos) + 1; e.repArma = String(ataque.armaId || ''); e.repBlanco = t.id; e.stacks = Math.max(0, num(e.stacks) - 1);
  const nom = mio.tipo === 'creep' ? 'la Ráfaga encadenada' : 'la Repetición';
  return {txt: e.stacks > 0 ? `🔁 ${nombreDe(mio)}: disparo ${e.repHechos} de ${nom} (el próximo, +${e.repHechos} PdG y +${e.repHechos} dado${e.repHechos === 1 ? '' : 's'})` : `🔁 ${nombreDe(mio)}: último disparo de ${nom}`, sacar: e.stacks <= 0};
}
async function repeticionGastar(mio, t, ataque){
  if(!mio || !t || !ataque || String(mio.fichaId).includes(SEP_INVOCACION) || !repeticionDe(mio)) return;
  if(mio.tipo === 'creep'){   // 🔁 la Ráfaga encadenada de un creep (2026-10-25): en su ficha (la pantalla del GM)
    let txt = '';
    try{ await modificarCreep(String(mio.fichaId), c => { const e = (c.estados || []).find(x => x && x.repetir && x.activo !== false); if(!e) return {}; const r = repeticionContar(e, mio, t, ataque); txt = r.txt; if(r.sacar) c.estados = c.estados.filter(x => x !== e); return {}; }); }
    catch(err){ console.error('No se pudo contar la Ráfaga encadenada:', err); }
    if(txt) mesaLinea(txt, 'recordatorio');
    return;
  }
  if(mio.tipo !== 'pj') return;
  try{
    let txt = '';
    await editarPersonajeMapa(mio.fichaId, S => {
      const e = (S.efectos || []).find(x => x && x.repetir && x.activo !== false);
      if(!e) return false;
      const mismo = !num(e.repHechos) || (String(e.repArma || '') === String(ataque.armaId || '') && String(e.repBlanco || '') === t.id);
      if(!mismo){ S.efectos = S.efectos.filter(x => x !== e); txt = `🔁 ${nombreDe(mio)} cambió de arma o de blanco: se cortó la Repetición`; return ['efectos']; }
      e.repHechos = num(e.repHechos) + 1; e.repArma = String(ataque.armaId || ''); e.repBlanco = t.id; e.stacks = Math.max(0, num(e.stacks) - 1);
      txt = e.stacks > 0 ? `🔁 ${nombreDe(mio)}: disparo ${e.repHechos} de la Repetición (el próximo, +${e.repHechos} PdG y +${e.repHechos} dado${e.repHechos === 1 ? '' : 's'})` : `🔁 ${nombreDe(mio)}: último disparo de la Repetición`;
      if(e.stacks <= 0) S.efectos = S.efectos.filter(x => x !== e);
      return ['efectos'];
    });
    if(txt) mesaLinea(txt, 'recordatorio');
  }catch(err){ console.error('No se pudo contar la Repetición:', err); }
}
