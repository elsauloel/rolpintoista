/* ---------- 🔓 Soltarse al empezar el turno (2026-10-20, dueño, la Red Nerubian) ----------
   «Una vez que esté colocado el estado, al principio del turno de la persona que está inmovilizada, ahí tiene la tirada de Fuerza contra Efecto
   especial para ver si se zafa o no». Un estado con `soltar.alEmpezar` (Combatiente.soltarNorm lo conserva): cuando empieza el turno de quien lo
   tiene, la pantalla que lo maneja (su dueño, o el GM con 🎮 el control; un creep, el GM) muestra un cartel con la tirada, gratis. Si llega, se
   saca el estado. Es la única gratis: desde la N39 (2026-12-24) se puede volver a intentar pagando (soltarIntentar). La tirada va a la Mesa. Lo llama
   escucharIniciativa (js/04) cada vez que cambia el turno. */
// ⛓ ¿Hay orden de turnos en marcha? Con turnos, en el que te atrapa no se tira para soltarse (N27; Combatiente.soltarEspera).
function soltarHayTurnos(){ return modoMapa === 'combate' && !!(iniciativa && iniciativa.orden && iniciativa.orden.length); }
const soltarAlEmpezarHechos = new Set();   // token@paso: una sola vez por turno
// (Sin el que se termina en este mismo inicio de turno —le quedaba 1—: no hay de qué soltarse. 2026-10-26, visto en el mapa: con Inmovilizado
// a 1 y una Sanguijuela, el cartel nombraba el Inmovilizado y la tirada era para la Sanguijuela.)
const soltarSeVaAhora = e => !e.permanente && !e.recien && Math.round(num(e.turnos)) === 1;
const soltarAlEmpezarDe = estados => (estados || []).find(e => e && e.activo !== false && e.soltar && e.soltar.alEmpezar && Combatiente.soltarNorm(e.soltar) && !soltarSeVaAhora(e)) || null;
async function soltarAlEmpezarRevisar(){
  const o = iniciativa.orden[iniciativa.turno];
  const t = o && tokens.get(o.id);
  if(!t) return;
  if(soyGM) mordidaSoltar(o.id, iniciativa.paso);   // 🦷 la bestia suelta al empezar su turno
  const clave = `${o.id}@${iniciativa.paso}`;
  if(soltarAlEmpezarHechos.has(clave)) return;
  const ref = String(t.fichaId || '');
  try{
    if(t.tipo === 'creep'){
      if(!soyGM) return;
      const p = creepsPriv.get(ref), sc = p && p.sc;
      const est = sc && soltarAlEmpezarDe(sc.estados), sang = sc && (sc.estados || []).find(e => typeof esSanguijuelaEst === 'function' && esSanguijuelaEst(e));
      if(!est && !sang) return;
      soltarAlEmpezarHechos.add(clave);
      // 🪱 Primero la mordida de la Sanguijuela, después el intento de soltarse (dueño, 2026-11-14; js/119).
      if(sang && typeof sanguijuelaMorder === 'function') await sanguijuelaMorder(o.id, sc.nombre, {...sang}, iniciativa.paso);
      if(est) soltarAlEmpezarCartel(clave, sc.nombre, est, ayuda => soltarAlEmpezarCreep(clave, ref, t, ayuda), t, num(sc.nitros));
      return;
    }
    if(!ref) return;
    const [fichaId, invId] = ref.split(SEP_INVOCACION);
    if(typeof bnManejo !== 'function' || !bnManejo(fichaId)) return;
    let info = null;
    await editarPersonajeMapa(fichaId, S => {
      const x = invId ? (S.invocaciones || []).find(i => i && i.id === invId) : null;
      const lista = invId ? (x && x.estados) : S.efectos;
      const est = soltarAlEmpezarDe(lista), sang = (lista || []).find(e => typeof esSanguijuelaEst === 'function' && esSanguijuelaEst(e));
      if(est || sang) info = {nombre: invId ? x.nombre : ((S.meta && S.meta.nombre) || 'Personaje'), est: est ? {...est} : null, sang: sang ? {...sang} : null, nitros: num(invId ? x.nitros : S.nitros)};
      return false;   // solo mirar
    });
    if(!info) return;
    soltarAlEmpezarHechos.add(clave);
    // 🪱 Primero la mordida de la Sanguijuela, después el intento de soltarse (dueño, 2026-11-14; js/119).
    if(info.sang && typeof sanguijuelaMorder === 'function') await sanguijuelaMorder(o.id, info.nombre, info.sang, iniciativa.paso);
    if(info.est) soltarAlEmpezarCartel(clave, info.nombre, info.est, ayuda => soltarAlEmpezarPj(clave, fichaId, invId, t, ayuda), t, info.nitros);
  }catch(err){ console.error('Soltarse al empezar el turno:', err); }
}
// 🪱 Una Sanguijuela no «atrapa»: se arranca (N25, 2026-12-24). El resto (una red, un agarre…), los textos de siempre.
const soltarEsSang = n => /sanguijuela/i.test(String(n || ''));
function soltarTextos(estNombre, nombre){
  return soltarEsSang(estNombre)
    ? {icono: '🪱', titulo: `${nombre}: ¿se la arranca?`, si: '¡SE LA ARRANCÓ!', no: 'SIGUE PEGADA', ok: `${nombre} se arrancó la sanguijuela`, mal: `${nombre} no pudo arrancarse la sanguijuela`, sigue: 'sigue pegada'}
    : {icono: '🔓', titulo: `${nombre}: ¿se suelta?`, si: '¡SE SOLTÓ!', no: 'SIGUE ATRAPADO', ok: `${nombre} se soltó de ${estNombre}`, mal: `${nombre} no se soltó de ${estNombre}`, sigue: 'sigue atrapado este turno'};
}
/* 🤝 «Podés pedirle a un aliado adyacente que te ayude» (N40, dueño, 2026-12-24): el cartel lo dice siempre, haya o no alguien al lado; si hay, trae el
   botón para pedírselo. Antes solo se mencionaba con un aliado ya pegado, y tirar le preguntaba solo. → {aliados, txt} */
function soltarAyudaInfo(t, est, etq){
  if(!t || !Combatiente.soltarConAliado(est)) return {aliados: [], txt: ''};
  const aliados = aliadosParaZafar(t), regla = `tira su ${etq} y se suma a la tuya. Cuesta 1 No2 a cada uno`;
  return {aliados, txt: aliados.length ? `🤝 Podés pedirle a ${aliados.map(a => a.nombre).join(' o a ')} (al lado) que te ayude: ${regla}.` : `🤝 Podés pedirle ayuda a un aliado adyacente: si se pone al lado, ${regla}.`};
}
const soltarPedirTxt = aliados => `🤝 Pedir ayuda a ${aliados.length === 1 ? aliados[0].nombre : 'los de al lado'}`;
function soltarAlEmpezarCartel(clave, nombre, est, tirar, t, nitros){
  const s = Combatiente.soltarNorm(est.soltar);
  const ayuda = soltarAyudaInfo(t, est, s.etq), pedir = ayuda.aliados.length > 0 && num(nitros) >= 1;   // 🤝 (soltarConAyuda, abajo)
  const ayudaTxt = !ayuda.txt ? '' : ' ' + ayuda.txt + (ayuda.aliados.length && !pedir ? ` (A ${nombre} no le queda No2 para tirar en conjunto.)` : '');
  const tx = soltarTextos(est.nombre, nombre), sang = soltarEsSang(est.nombre);
  AvisoCombate.cartel('soltar-' + clave, {icono: tx.icono, titulo: tx.titulo,
    texto: sang ? `Tiene una sanguijuela pegada. Tira ${s.etq} contra ${s.dif}: si llega, se la arranca. Esta tirada no cuesta No2.${ayudaTxt}` : `Empieza su turno atrapado (${est.nombre}). Tira ${s.etq} contra ${s.dif}: si llega, se suelta. Sola, esta tirada no cuesta No2.${s.danoFalla ? ` Si no se suelta, ${est.nombre === 'Agarrado' ? 'el apretón' : 'el mordisco'}${s.deNombre ? ' de ' + s.deNombre : ''} le vuelve a hacer daño (${s.danoFalla}).` : ''}${ayudaTxt}`,
    botones: [{texto: sang ? `🎲 Arrancársela (${s.etq})` : `🎲 Tirar ${s.etq}`, alClic: () => tirar(null)}, ...(pedir ? [{texto: soltarPedirTxt(ayuda.aliados), sec: true, alClic: () => soltarConAyuda(clave, nombre, est, s, t, ayuda.aliados, tirar)}] : []), {texto: 'Ahora no', sec: true, alClic: () => AvisoCombate.cartel('soltar-' + clave, null)}]});
}
/* 🤝 Zafarse con ayuda, en simultáneo (2026-10-23, dueño: «que tanto la persona que está en la red como algún aliado adyacente puedan tirar fuerza
   los dos juntos, siempre y cuando cada uno gaste un nitro… a sus aliados adyacentes les puede aparecer un cartel: Fulanito está intentando zafarse
   de la red. ¿Lo ayudás?»). Las tiradas SE SUMAN contra la dificultad; con ayuda paga 1 No2 cada uno (el atrapado también); sola sigue gratis.
   El momento `soltar-ayuda` (js/16) lo ven todas las pantallas: la que maneja a cada aliado le pregunta (soltarAyudaMomento) y anota su tirada en
   `datos.ayudas`; la del atrapado espera las respuestas (o «Tirar sin esperar») y tira. Ayudar es una acción defensiva: se puede quedar en No2
   negativos, pero no si ya estaba en negativo (dueño, 2026-10-23). */
function aliadosParaZafar(t){
  const out = [];
  tokens.forEach((x, id) => {
    if(x === t || (x.tipo === 'creep') !== (t.tipo === 'creep') || x.bajoTierra || distanciaHex(t, x) > 1) return;
    if(tokenFueraDeCombate(id)) return;   // un caído no ayuda
    out.push({tokenId: id, nombre: nombreDe(x)});
  });
  return out;
}
async function soltarConAyuda(clave, nombre, est, s, t, aliados, tirar){
  const atrapadoId = [...tokens.entries()].find(([, x]) => x === t)?.[0] || '';
  const id = await momentoAbrir({tipo: 'soltar-ayuda', icono: '🤝', titulo: `${nombre} intenta zafarse de ${est.nombre}`,
    resultado: `${s.etq} contra ${s.dif}. ${aliados.map(a => a.nombre).join(' y ')} puede${aliados.length > 1 ? 'n' : ''} sumar su ${s.etq} (1 No2 cada uno).`, estado: 'esperando',
    datos: {atrapado: atrapadoId, nombre, est: est.nombre, etq: s.etq, stat: s.stat, dif: s.dif, aliados: aliados.map(a => a.tokenId), ayudas: {}}});
  if(!id){ tirar(null); return; }   // sin el momento (reglas), tira solo
  let listo = false, baja = null;
  const fin = async ayudas => {
    if(listo) return;
    listo = true;
    if(baja) baja();
    await momentoActualizar(id, {estado: 'tirado'});
    const si = Object.values(ayudas || {}).filter(a => a && !a.no && num(a.total) > 0);
    tirar(si.length ? {total: si.reduce((x, a) => x + num(a.total), 0), nombres: si.map(a => `${a.nombre} ${num(a.total)}`), momento: id} : null);
  };
  const esperando = falta => AvisoCombate.cartel('soltar-' + clave, {icono: '🤝', titulo: `${nombre}: ¿se suelta?`,
    texto: `Esperando a ${falta.join(' y ')}: se les preguntó si ayudan a zafarse.`, botones: [{texto: '🎲 Tirar sin esperar', alClic: () => fin(lastAyudas)}]});
  let lastAyudas = {};
  esperando(aliados.map(a => a.nombre));
  baja = coleccionMomentos().doc(id).onSnapshot(snap => {
    const d = snap.exists ? snap.data() : null;
    if(!d || listo) return;
    lastAyudas = (d.datos && d.datos.ayudas) || {};
    const falta = aliados.filter(a => !lastAyudas[a.tokenId]);
    if(!falta.length) fin(lastAyudas); else esperando(falta.map(a => a.nombre));
  }, err => { console.error('Zafarse con ayuda:', err); fin(lastAyudas); });
}
// La pantalla de cada aliado: «¿Lo ayudás?» (un creep, el GM; un personaje o invocación, quien lo maneja).
const soltarAyudaVistos = new Set();
function soltarAyudaMomento(id, d){
  const dt = d.datos || {};
  (dt.aliados || []).forEach(tid => {
    const k = `ayuda-${id}-${tid}`;
    if(d.estado !== 'esperando' || (dt.ayudas || {})[tid]){ if(soltarAyudaVistos.has(k)) AvisoCombate.cartel(k, null); return; }
    const x = tokens.get(tid);
    if(!x || soltarAyudaVistos.has(k)) return;
    const mio = x.tipo === 'creep' ? soyGM : (typeof bnManejo === 'function' && bnManejo(String(x.fichaId).split(SEP_INVOCACION)[0]));
    if(!mio) return;
    soltarAyudaVistos.add(k);
    const responder = v => momentoActualizar(id, {[`datos.ayudas.${tid}`]: v});
    AvisoCombate.cartel(k, {icono: '🤝', titulo: `${dt.nombre} está intentando zafarse de ${dt.est}. ¿Lo ayudás?`,
      texto: `${nombreDe(x)} tira su ${dt.etq} y se suma a la de ${dt.nombre} (contra ${dt.dif}). Cuesta 1 No2 a cada uno; ayudar es defensivo: podés quedar en No2 negativos, pero no si ya estás en negativo.`,
      botones: [{texto: `🤝 Sí, ayudar (${dt.etq}, 1 No2)`, alClic: async () => { AvisoCombate.cartel(k, null); const v = await zafarAyudaTirar(x, dt); responder(v || {no: true, nombre: nombreDe(x)}); }},
        {texto: 'No', sec: true, alClic: () => { AvisoCombate.cartel(k, null); responder({no: true, nombre: nombreDe(x)}); }}]});
  });
}
// El aliado paga 1 No2 (puede quedar en −1, no si ya estaba en negativo) y tira su stat. → {total, nombre} o null si no pudo.
async function zafarAyudaTirar(x, dt, permitido){   // permitido: ⚖ en negativo, la mesa dijo «hacerlo igual» (2026-11-03)
  const nombre = nombreDe(x), costo = 1;
  let r = null, negativo = false, nitNeg = 0;
  try{
    if(x.tipo === 'creep'){
      const sc = (creepsPriv.get(String(x.fichaId)) || {}).sc;
      if(!sc) return null;
      if(num(sc.nitros) < 0 && !permitido){ negativo = true; nitNeg = num(sc.nitros); }
      else{
        r = Combatiente.tirarStat(CreepCalculo.statValor(sc, dt.stat) + Math.max(0, num(CreepCalculo.modTotal(sc, 'soltarse'))), sc.estados, dt.stat);
        await modificarCreep(String(x.fichaId), c => { c.nitros = num(c.nitros) - costo; return {}; });
      }
    }else{
      const [fichaId, invId] = String(x.fichaId).split(SEP_INVOCACION);
      await editarPersonajeMapa(fichaId, S => {
        const inv = invId ? (S.invocaciones || []).find(i => i && i.id === invId) : null;
        if(invId && !inv) return false;
        if(num(inv ? inv.nitros : S.nitros) < 0 && !permitido){ negativo = true; nitNeg = num(inv ? inv.nitros : S.nitros); return false; }
        const valor = inv ? InvCalculo.statValor(inv, dt.stat) + Math.max(0, num(InvCalculo.modTotal(inv, 'soltarse')))
          : num(FichaCalculo.calcular(S).final[dt.stat]) + Math.max(0, num(FichaCalculo.calcular(S).final.soltarse));
        r = Combatiente.tirarStat(valor, inv ? inv.estados : S.efectos, dt.stat);
        if(inv) inv.nitros = num(inv.nitros) - costo; else S.nitros = num(S.nitros) - costo;
        return true;
      });
    }
  }catch(err){ console.error('Ayudar a zafar:', err); }
  if(negativo){   // ⚖ ya en negativo: la regla dice que no; la mesa puede decir «hacerlo igual» (2026-11-03)
    if(typeof Combatiente !== 'undefined' && Combatiente.reglaNo2 && await Combatiente.reglaNo2({nombre, nitros: nitNeg, accion: 'ayudar a soltarse'})) return zafarAyudaTirar(x, dt, true);
    return null;
  }
  if(!r) return null;
  mesaPublicar(`${nombre} · Ayuda a ${dt.nombre} a zafarse · ${dt.etq}`, {...r, quien: nombre, ...(x.tipo === 'creep' ? {desde: 'gm'} : {ficha: x.fichaId})});
  return {total: num(r.total), nombre};
}
// Primero los dados, después el resultado (regla del dueño, 2026-09-26): espera a que los dados 3D queden quietos.
const esperarDadosMapa = () => new Promise(res => typeof Duelo !== 'undefined' && Duelo.esperarDados && !document.hidden ? Duelo.esperarDados(res) : res());
const soltarTirando = (clave, nombre, estNombre) => { const tx = soltarTextos(estNombre, nombre); return AvisoCombate.cartel('soltar-' + clave, {icono: tx.icono, titulo: tx.titulo, texto: '🎲 Tirando…'}); };
// 🤝 La tirada del atrapado con la ayuda sumada: el total, si llega y el texto de la cuenta («6 + Clementino 9 = 15»).
function conAyudaSumada(tt, ayuda){
  if(!ayuda || !tt || !tt.r) return tt;
  const total = num(tt.r.total) + num(ayuda.total);
  return {...tt, ok: total >= tt.s.dif, cuenta: `${tt.r.total} + ${ayuda.nombres.join(' + ')} = ${total}`, totalAyuda: total};
}
function soltarAlEmpezarResultado(clave, nombre, estNombre, tt, extra, t){
  const vs = tt.cuenta ? `${tt.cuenta} contra ${tt.s.dif}, con ayuda` : `${tt.r ? tt.r.total : '—'} contra ${tt.s.dif}`;
  const tx = soltarTextos(estNombre, nombre);
  const txt = (tt.ok ? `${tx.ok} (${vs}).` : `${tx.mal} (${vs}): ${tx.sigue}.`) + (extra ? ' ' + extra : '');
  mesaLinea(`${tx.icono} ${txt}`, 'recordatorio');
  // 🔁 No se soltó: puede volver a intentar pagando (N39), si lo que lo tiene es de lo que se puede zafar.
  const id = t && !tt.ok && !soltarEsSang(estNombre) ? soltarIdDe(t) : '';
  const pagos = tt.s.pago ? num(tt.pagosAntes) + 1 : 0;
  const s2 = id ? Combatiente.soltarPago({soltar: {...tt.s, no2: tt.s.no2Base ?? tt.s.no2}, soltarPagos: pagos}) : null;
  const ayuda = s2 ? soltarAyudaInfo(t, {nombre: estNombre, activo: true, inmovilizado: true, soltar: tt.s}, s2.etq) : {aliados: [], txt: ''};
  AvisoCombate.cartel('soltar-' + clave, {icono: tx.icono, titulo: tx.titulo, ...(ayuda.txt ? {texto: ayuda.txt.replace('Cuesta 1 No2 a cada uno', `Le cuesta 1 No2; a vos, ${s2.no2}`)} : {}), veredicto: {tono: tt.ok ? 'bueno' : 'malo', grande: tt.ok ? tx.si : tx.no, chico: txt},
    botones: [...(s2 ? [{texto: `🔁 Volver a intentar (${Combatiente.soltarTira(s2)}, ${s2.no2} No2)`, alClic: () => { AvisoCombate.cartel('soltar-' + clave, null); soltarIntentar(id); }}] : []), ...(ayuda.aliados.length ? [{texto: soltarPedirTxt(ayuda.aliados), sec: true, alClic: () => { AvisoCombate.cartel('soltar-' + clave, null); soltarIntentar(id, {pedir: true}); }}] : []), {texto: 'Entendido', ...(s2 ? {sec: true} : {}), alClic: () => AvisoCombate.cartel('soltar-' + clave, null)}]});
}
async function soltarAlEmpezarCreep(clave, creepId, t, ayuda){
  const p = creepsPriv.get(creepId), sc = p && p.sc;
  const tt0 = sc && CreepAcciones.tiradaSoltarse(sc, true);
  if(!tt0 || !tt0.r){ AvisoCombate.cartel('soltar-' + clave, null); return; }
  const tt = conAyudaSumada(tt0, ayuda);
  const gratis = {...tt, s: {...tt.s, no2: ayuda ? Math.min(1, Math.max(0, num(sc.nitros))) : 0}};   // con ayuda, 1 No2 (2026-10-23)
  const estNombre = ((sc.estados || []).find(e => e.id === tt.estId) || {}).nombre || 'el estado';
  soltarTirando(clave, sc.nombre, estNombre);
  mesaPublicar(tt.origen, {...tt.r, quien: sc.nombre, desde: 'gm'});
  await esperarDadosMapa();
  try{ await modificarCreep(creepId, c => { CreepAcciones.aplicarSoltarse(c, gratis); return {}; }); }catch(err){ console.error(err); toast('No se pudo anotar el resultado: sacá el estado a mano'); }
  const extra = !tt.ok && tt.s.danoFalla ? await mordidaDano(t, sc.nombre, tt.s, estNombre) : '';
  soltarAlEmpezarResultado(clave, sc.nombre, estNombre, tt, extra, t);
}
async function soltarAlEmpezarPj(clave, fichaId, invId, t, ayuda){
  let res = null;
  await editarPersonajeMapa(fichaId, S => {
    if(invId){
      const inv = (S.invocaciones || []).find(i => i && i.id === invId);
      const tt0 = inv && InvAcciones.tiradaSoltarse(inv, true);
      if(!tt0 || !tt0.r) return false;
      const tt = conAyudaSumada(tt0, ayuda);
      InvAcciones.aplicarSoltarse(inv, {...tt, s: {...tt.s, no2: ayuda ? Math.min(1, Math.max(0, num(inv.nitros))) : 0}});   // con ayuda, 1 No2
      res = {tt, nombre: inv.nombre, est: tt.est.nombre};
      return true;
    }
    const est = Combatiente.estadoSoltable(S.efectos);
    if(!est) return false;
    const f = FichaCalculo.calcular(S).final, s = Combatiente.soltarNorm(est.soltar);
    const tt = conAyudaSumada(Combatiente.tiradaSoltarse(est, num(f[s.stat]) + Math.max(0, num(f.soltarse)), S.efectos), ayuda);
    if(!tt || !tt.r) return false;
    if(ayuda) S.nitros = num(S.nitros) - Math.min(1, Math.max(0, num(S.nitros)));   // con ayuda, 1 No2 (2026-10-23)
    if(tt.ok) S.efectos = S.efectos.filter(e => e !== est);
    else Combatiente.hundirSiFalla(est, tt);
    res = {tt, nombre: (S.meta && S.meta.nombre) || 'Personaje', est: est.nombre};
    return true;
  });
  if(!res){ AvisoCombate.cartel('soltar-' + clave, null); return; }
  soltarTirando(clave, res.nombre, res.est);
  mesaPublicar(`${res.nombre} · Soltarse (${res.est}) · ${res.tt.s.etq} contra ${res.tt.s.dif}`, {...res.tt.r, quien: res.nombre, ficha: fichaId});
  await esperarDadosMapa();
  const extra = !res.tt.ok && res.tt.s.danoFalla ? await mordidaDano(t, res.nombre, res.tt.s, res.est) : '';
  soltarAlEmpezarResultado(clave, res.nombre, res.est, res.tt, extra, t);
}
/* 🔁 Un intento pago (N39, dueño, 2026-12-24), desde el 🔓 de alrededor del token, la Botonera, las Acciones o el cartel de la tirada anterior: el mismo
   para un creep, un personaje y una invocación. Cobra, tira con el −1 por cada intento ya hecho en el turno y, si no se suelta y lo que lo tiene
   lastima (el mordisco, el apretón), vuelve a lastimar como en la tirada gratis. */
const soltarIdDe = t => ([...tokens.entries()].find(([, x]) => x === t) || [...tokens.entries()].find(([, x]) => x && t && x.fichaId === t.fichaId && x.tipo === t.tipo) || [''])[0];
let soltarPagando = false;
// `ayuda`: {pedir: true} = primero les pregunta a los aliados de al lado; {total, nombres} = lo que sacaron, ya para sumar (N40).
async function soltarIntentar(tokenId, ayuda){
  if(soltarPagando) return;
  const t = tokens.get(tokenId);
  if(!t || !t.fichaId) return;
  soltarPagando = true;
  try{
    const esCreep = t.tipo === 'creep', [fichaId, invId] = String(t.fichaId).split(SEP_INVOCACION);
    let dato = null;
    const mirar = (estados, nitros, nombre) => { const est = Combatiente.estadoZafable(estados); dato = {nombre, nitros: num(nitros), est, s: est ? Combatiente.soltarPago(est) : null, espera: Combatiente.soltarEspera(est), costo: est ? Combatiente.conExtenuado(estados, Combatiente.soltarPago(est).no2) : 0}; };
    if(esCreep){ const sc = (creepsPriv.get(fichaId) || {}).sc; if(!sc) return; mirar(sc.estados, sc.nitros, sc.nombre); }
    else await editarPersonajeMapa(fichaId, S => { const inv = invId ? (S.invocaciones || []).find(i => i && i.id === invId) : null; if(!invId || inv) mirar(inv ? inv.estados : S.efectos, (inv || S).nitros, inv ? inv.nombre : ((S.meta && S.meta.nombre) || 'Personaje')); return false; });
    if(!dato || !dato.est){ toast(`${nombreDe(t)} ya no está atrapado`); return; }
    if(dato.espera){ toast(`${dato.nombre} · ${dato.espera}`); return; }
    if(Combatiente.faltaNo2(dato.nitros, dato.costo) && !(await AvisoCombate.preguntar(`Volver a intentarlo cuesta ${fmt(dato.costo)} No2 y ${dato.nombre} tiene ${fmt(dato.nitros)}. ¿Intentar igual?`, {icono: '🔓', titulo: 'No alcanzan los No2', si: 'Intentar igual', no: 'No'}))) return;
    if(ayuda && ayuda.pedir){
      const aliados = aliadosParaZafar(t);
      if(!aliados.length){ toast('No hay ningún aliado al lado que pueda ayudar'); return; }
      soltarConAyuda('pago-' + tokenId, dato.nombre, dato.est, dato.s, t, aliados, async a => {
        AvisoCombate.cartel('soltar-pago-' + tokenId, null);
        if(a || await AvisoCombate.preguntar(`Nadie se sumó. ¿${dato.nombre} lo intenta igual, sin ayuda? (${dato.s.no2} No2)`, {icono: '🔓', titulo: 'Sin ayuda', si: 'Intentar igual', no: 'No'})) soltarIntentar(tokenId, a);
      });
      return;
    }
    const clave = 'pago-' + tokenId, estNombre = dato.est.nombre, pagosAntes = num(dato.est.soltarPagos);
    let tt = null;
    soltarTirando(clave, dato.nombre, estNombre);
    if(esCreep){
      const sc = (creepsPriv.get(fichaId) || {}).sc;
      tt = conAyudaSumada(sc && CreepAcciones.tiradaSoltarse(sc), ayuda);
      if(tt && tt.r){
        mesaPublicar(tt.origen, {...tt.r, quien: sc.nombre, desde: 'gm'});
        await esperarDadosMapa();
        let x = null;
        await modificarCreep(fichaId, c => { x = CreepAcciones.aplicarSoltarse(c, tt, true); return {}; });
        if(x && x.herida) tt.lastima = x.herida.total;
      }
    }else{
      let r = null;
      await editarPersonajeMapa(fichaId, S => {
        if(invId){
          const inv = (S.invocaciones || []).find(i => i && i.id === invId);
          tt = conAyudaSumada(inv && InvAcciones.tiradaSoltarse(inv), ayuda);
          if(!tt || !tt.r) return false;
          InvAcciones.aplicarSoltarse(inv, tt, true);
          r = tt.r;
          return true;
        }
        tt = FichaAcciones.soltarse(S, true, {toast: () => {}, cambio: () => {}, sumar: x => conAyudaSumada(x, ayuda), registrarTirada: (o, x) => { if(!r) r = x; }}) || null;
        if(tt) tt.lastima = tt.herida;
        return !!tt;
      });
      if(tt && r) mesaPublicar(`${dato.nombre} · Soltarse (${estNombre}) · ${Combatiente.soltarTira(tt.s)} contra ${tt.s.dif}`, {...r, quien: dato.nombre, ficha: t.fichaId});
      await esperarDadosMapa();
    }
    if(!tt || !tt.r){ AvisoCombate.cartel('soltar-' + clave, null); return; }
    const extra = [`−${fmt(tt.s.no2)} No2.`, tt.lastima ? `Al forcejear se lastima: −${fmt(tt.lastima)} de vida.` : '', !tt.ok && tt.s.danoFalla ? await mordidaDano(t, dato.nombre, tt.s, estNombre) : ''].filter(Boolean).join(' ');
    soltarAlEmpezarResultado(clave, dato.nombre, estNombre, {...tt, pagosAntes, s: {...tt.s, no2Base: num((dato.est.soltar || {}).no2)}}, extra, t);
  }catch(err){ console.error('Soltarse pagando:', err); toast('No se pudo hacer la tirada para soltarse'); AvisoCombate.cartel('soltar-pago-' + tokenId, null); }
  finally{ soltarPagando = false; }
}
// 🔓 Lo que necesita el botón de alrededor del token (js/10): {listo, titulo} o null si nada lo atrapa.
function soltarHud(t){
  const est = Combatiente.estadoZafable(confusionEstadosDe(t));
  if(!est) return null;
  const espera = Combatiente.soltarEspera(est), s = Combatiente.soltarPago(est);
  return {listo: !espera, titulo: espera || `Soltarse de ${est.nombre}: tira ${Combatiente.soltarTira(s)} contra ${s.dif} · ${s.no2} No2. Cada intento más en el turno, −1 y 1 No2 más. Un aliado al lado te puede ayudar`};
}

/* ---------- 🦷 Mordisco feroz (2026-10-21, dueño: «mientras la bestia me está mordiendo, debería repetir el daño… y si tira para soltarse y no se
   suelta, debería hacerle daño»; «también queda trabada, y al principio del siguiente turno la bestia se suelta») ----------
   El estado «Mordido» lleva en su `soltar` quién lo tiene agarrado (`de`, el token) y el daño que se repite (`danoFalla`). Al pegar, la bestia queda
   «Mordiendo» (`muerdeA`). Si el mordido no se suelta al empezar su turno, `mordidaDano` le abre ese daño otra vez en el cuadro del duelo (lo tira quien muerde; con su Defensa). Al empezar el
   turno de la bestia, `mordidaSoltar` (el GM) les saca los dos estados; y si el mordido se zafa antes, el revisado de abajo le saca el «Mordiendo» a
   la bestia. */
// 🤼 El agarre (2026-10-21) va por el mismo camino: «Agarrado» en quien recibe, «Agarrando» en quien agarra.
const AGARRES = {Mordido: 'Mordiendo', Agarrado: 'Agarrando'}, AGARRA = Object.values(AGARRES);
async function mordidaEmpezar(d, spec){
  const ta = tokens.get(d.atacante.tokenId), victima = nombreDe(tokens.get(d.defensor.tokenId)) || d.defensor.nombre || 'alguien';
  if(spec.soltar) spec.soltar = {...spec.soltar, de: d.atacante.tokenId, deNombre: String(d.atacante.nombre || '').slice(0, 40)};
  if(!ta) return;
  const est = {nombre: AGARRES[spec.nombre] || 'Mordiendo', muerdeA: d.defensor.tokenId, muerdeANombre: String(victima).slice(0, 40), desde: Date.now()};
  try{
    if(ta.tipo === 'creep') await modificarCreep(String(ta.fichaId), c => { EstadosAplicar.aplicarACreep(c, est); return {}; });
    else{ const f = fichasPub.get(String(ta.fichaId).split(SEP_INVOCACION)[0]); await EstadosAplicar.encolarPj({fichaId: ta.fichaId, duenoUid: (f && f.duenoUid) || ta.duenoUid, spec: est, origen: `${d.atacante.nombre} · mordisco`}); }
  }catch(err){ console.error('Agarre: no se pudo trabar a quien agarra', err); }
}
// El daño que se repite al no soltarse. → el texto para el cartel.
// 🎲 Tanda 2 de docs/auditoria-tiradas.md (2026-11-10): ese daño lo tira quien muerde (o aprieta), con su botón, en el cuadro del duelo de siempre
// (danoDuelo, js/78: el GM por una bestia, o por quien no está); lo frena la Defensa del mordido, por el camino de siempre. Si quien muerde ya no
// está en el mapa, a mano.
async function mordidaDano(t, nombre, s, estNombre){
  const quien = s.deNombre || 'La bestia', sigue = estNombre === 'Agarrado' ? 'sigue apretando' : 'sigue mordiendo', ico = estNombre === 'Agarrado' ? '🤼' : '🦷';
  const idV = t ? ([...tokens.entries()].find(([, x]) => x === t) || [...tokens.entries()].find(([, x]) => x && x.fichaId === t.fichaId && x.tipo === t.tipo) || [])[0] : null;   // (el token pudo cambiar de objeto con un snapshot)
  const yo = s.de && tokens.get(s.de) && typeof yoDeToken === 'function' ? yoDeToken(s.de) : null;
  if(!t || !idV || !yo || typeof danoDuelo !== 'function'){
    const txt = `${quien} ${sigue}: ${s.danoFalla} de daño, menos su Defensa — aplicalo a mano.`;
    mesaLinea(`${ico} ${txt}`, 'recordatorio');
    return `✋ ${txt}`;
  }
  const txt = `${quien} ${sigue} a ${nombre}: tira ${s.danoFalla} de daño en el cuadro del duelo (lo frena su Defensa).`;
  mesaLinea(`${ico} ${txt}`, 'recordatorio');
  (async () => {
    await contiendaPausa();   // que se alcance a leer el cartel de soltarse
    await danoDuelo({yo: {...yo, nombre: quien}, deTokenId: s.de, aTokenId: idV, nombre: `${ico} ${quien} ${sigue}`, formula: s.danoFalla, fisico: true});
  })().catch(err => console.error('Mordisco: no se pudo abrir el daño', err));
  return txt;
}
// Le saca un estado a un token (el GM): un creep directo; un personaje o una invocación, por aviso a su pantalla.
async function mordidaQuitar(t, nombreEstado, origen){
  if(!t) return;
  if(t.tipo === 'creep') return modificarCreep(String(t.fichaId), c => { c.estados = (c.estados || []).filter(z => !(z && z.nombre === nombreEstado)); return {}; });
  const f = fichasPub.get(String(t.fichaId).split(SEP_INVOCACION)[0]);
  return EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: (f && f.duenoUid) || t.duenoUid, spec: {nombre: 'Quitar estado', estado: nombreEstado}, origen});
}
const mordidaHechos = new Set();   // token@paso: una vez por turno
async function mordidaSoltar(tokenId, paso){
  const clave = `${tokenId}@${paso}`;
  if(mordidaHechos.has(clave)) return;
  mordidaHechos.add(clave);
  const bestia = tokens.get(tokenId);
  if(!bestia) return;
  const quien = nombreDe(bestia), soltados = [];
  for(const [id, t] of tokens){
    const e = id === tokenId ? null : confusionEstadosDe(t).find(x => x && AGARRES[x.nombre] && x.soltar && x.soltar.de === tokenId);
    if(!e) continue;
    try{ await mordidaQuitar(t, e.nombre, `${quien} te soltó`); soltados.push(nombreDe(t)); }catch(err){ console.error('Agarre: no se pudo soltar', err); toast(`Sacale ${e.nombre} a ${nombreDe(t)} a mano`); }
  }
  for(const n of AGARRA) if(confusionEstadosDe(bestia).some(e => e && e.nombre === n)) try{ await mordidaQuitar(bestia, n, 'Soltaste'); }catch(err){ console.error(err); }
  if(soltados.length){
    const txt = `${quien} suelta a ${soltados.join(' y ')} al empezar su turno.`;
    mesaLinea(`🦷 ${txt}`, 'recordatorio');
    if(typeof momentoAbrir === 'function') momentoAbrir({tipo: 'mordisco', icono: '🦷', titulo: `${quien} suelta`, resultado: txt, estado: 'listo', datos: {chico: true}});
  }
}
// Si el mordido se zafó antes (o ya no está), la bestia deja de estar trabada. Solo el GM; desde los 8 s de morder (el estado del mordido tarda en llegar).
const mordidaRevisando = new Set();
setInterval(() => {
  if(typeof tokens === 'undefined' || !soyGM) return;
  tokens.forEach((b, bid) => {
    if(b.tipo !== 'creep' || mordidaRevisando.has(bid)) return;
    const e = confusionEstadosDe(b).find(x => x && AGARRA.includes(x.nombre) && x.muerdeA);
    if(!e || Date.now() - num(e.desde) < 8000) return;
    const v = tokens.get(e.muerdeA);
    const delMismo = de => de === bid || ((tokens.get(de) || {}).fichaId === b.fichaId && (tokens.get(de) || {}).tipo === 'creep');   // (dos tokens del mismo creep)
    if(v && confusionEstadosDe(v).some(x => x && AGARRES[x.nombre] === e.nombre && x.soltar && delMismo(x.soltar.de))) return;
    mordidaRevisando.add(bid);
    mordidaQuitar(b, e.nombre, 'Se zafó').then(() => mesaLinea(`🦷 ${nombreDe(b)} ya no tiene agarrado a ${e.muerdeANombre || 'nadie'}: queda libre.`, 'recordatorio'))
      .catch(err => console.error('Mordisco:', err)).finally(() => setTimeout(() => mordidaRevisando.delete(bid), 3000));
  });
}, 2000);

/* ---------- 🤝 Ayudar a soltar a un aliado (2026-10-20, dueño: «un aliado se puede parar de manera adyacente a la red y gastar un nitro en tirar su
   propia Fuerza contra el Efecto especial para intentar asistir a su colega») ----------
   Un estado con `soltar.ayuda`: los aliados pegados (a 1 casilla) ven en su Botonera / Acciones «🤝 Ayudar a soltar a …». Pagan 1 No2 (el `no2` del
   soltar), tiran su propio stat (el del soltar) contra la misma dificultad y, si llegan, el atrapado se suelta: un creep, el GM lo cambia directo; un
   personaje o una invocación, por aviso a su pantalla («Quitar estado», comun/recibidos.js). Aliados: creep con creep, personaje o invocación con
   personaje o invocación. */
function estadoParaAyudar(t){
  if(!t) return null;
  const est = t.tipo === 'creep' ? ((creepsPriv.get(String(t.fichaId)) || {}).sc || {}).estados : confusionEstadosDe(t);
  return (est || []).find(e => e && e.activo !== false && Combatiente.soltarConAliado(e)) || null;
}
function atrapadosCercaDe(t){
  if(!t || modoMapa !== 'combate') return [];
  const out = [];
  tokens.forEach((x, id) => {
    if(x === t || (x.tipo === 'creep') !== (t.tipo === 'creep') || (x.oculto && !soyGM) || distanciaHex(t, x) > 1) return;
    const e = estadoParaAyudar(x);
    if(!e) return;
    const s = Combatiente.soltarNorm(e.soltar);
    out.push({tokenId: id, nombre: nombreDe(x), est: e.nombre, etq: s.etq, dif: s.dif, stat: s.stat, no2: Math.max(1, s.no2 || 1)});
  });
  return out;
}
function atrapadosOpciones(t){ return {atrapadosCerca: atrapadosCercaDe(t)}; }
async function ayudarASoltar({tipo, invId, tokenId}){
  const x = tokens.get(tokenId), e = estadoParaAyudar(x);
  if(!x || !e){ toast('Ya no está atrapado'); return; }
  const s = Combatiente.soltarNorm(e.soltar), costo = Math.max(1, s.no2 || 1), atrapado = nombreDe(x);
  let quien = '', tt = null, ficha = '';
  // Quien ayuda paga y tira (su propio stat, con lo que le sume Soltarse).
  if(tipo === 'creep'){
    const sc = typeof acCreep === 'function' ? acCreep() : null;
    if(!sc) return;
    quien = sc.nombre;
    if(num(sc.nitros) < 0 && !(await Combatiente.reglaNo2({nombre: sc.nombre, nitros: num(sc.nitros), accion: 'ayudar a soltarse'}))) return;   // ya en negativo: la regla, o «Hacerlo igual» con la mesa (2026-11-03; antes, solo un aviso)
    tt = Combatiente.tiradaSoltarse(e, CreepCalculo.statValor(sc, s.stat) + Math.max(0, num(CreepCalculo.modTotal(sc, 'soltarse'))), sc.estados);
    await acCambiar(c => { c.nitros = num(c.nitros) - costo; return {aviso: ''}; });
    mesaPublicar(`${quien} · Ayudar a soltar a ${atrapado} · ${s.etq} contra ${s.dif}`, {...tt.r, quien, desde: 'gm'});
  }else{
    if(!bn || !bn.S || !bnPuedeGuardar()) return;
    const S = bn.S, inv = tipo === 'inv' ? (S.invocaciones || []).find(i => i && i.id === invId) : null;
    if(tipo === 'inv' && !inv) return;
    quien = inv ? inv.nombre : ((S.meta && S.meta.nombre) || 'Alguien');
    const tiene = num(inv ? inv.nitros : S.nitros);
    if(tiene < 0 && !(await Combatiente.reglaNo2({nombre: quien, nitros: tiene, accion: 'ayudar a soltarse'}))) return;   // ya en negativo: la regla, o «Hacerlo igual» con la mesa (2026-11-03; antes, solo un aviso)
    const valor = inv ? InvCalculo.statValor(inv, s.stat) + Math.max(0, num(InvCalculo.modTotal(inv, 'soltarse')))
      : num(FichaCalculo.calcular(S).final[s.stat]) + Math.max(0, num(FichaCalculo.calcular(S).final.soltarse));
    tt = Combatiente.tiradaSoltarse(e, valor, inv ? inv.estados : S.efectos);
    const antesPartes = FichaGuardado.partes(S);   // (2026-11-03: antes se tomaba DESPUÉS de cobrar, y el cobro no se guardaba)
    if(inv) inv.nitros = num(inv.nitros) - costo; else S.nitros = num(S.nitros) - costo;
    bnUi(antesPartes).cambio();
    ficha = inv ? bn.fichaId + SEP_INVOCACION + inv.id : bn.fichaId;
    mesaPublicar(`${quien} · Ayudar a soltar a ${atrapado} · ${s.etq} contra ${s.dif}`, {...tt.r, quien, ficha});
  }
  if(!tt || !tt.r) return;
  // Si llegó, el atrapado se suelta.
  if(tt.ok){
    try{
      if(x.tipo === 'creep') await modificarCreep(String(x.fichaId), c => { c.estados = (c.estados || []).filter(z => !(z && z.nombre === e.nombre && z.soltar)); return {}; });
      else{ const f = fichasPub.get(String(x.fichaId).split(SEP_INVOCACION)[0]); await EstadosAplicar.encolarPj({fichaId: x.fichaId, duenoUid: (f && f.duenoUid) || x.duenoUid, spec: {nombre: 'Quitar estado', estado: e.nombre}, origen: `${quien} te ayudó a soltarte`}); }
    }catch(err){ console.error('Ayudar a soltar:', err); toast(`Sacale ${e.nombre} a ${atrapado} a mano`); }
  }
  const txt = tt.ok ? `${quien} ayudó a ${atrapado} a soltarse de ${e.nombre} (${tt.r.total} contra ${s.dif}).` : `${quien} intentó ayudar a ${atrapado}, pero no alcanzó (${tt.r.total} contra ${s.dif}): sigue atrapado.`;
  mesaLinea(`🤝 ${txt} −${costo} No2.`, 'recordatorio');
  AvisoCombate.mostrar({icono: '🤝', titulo: `Ayudar a soltar a ${atrapado}`, veredicto: {tono: tt.ok ? 'bueno' : 'malo', grande: tt.ok ? '¡LO SOLTÓ!' : 'SIGUE ATRAPADO', chico: txt},
    botones: [{texto: 'Entendido', alClic: () => AvisoCombate.cerrar()}]});
}

/* 🙈 Para la Ceguera (comun/combatiente.js, aDistancia): la distancia entre dos tokens del mapa, para saber si un hechizo dirigido viene de lejos. */
window.mapaDistanciaTokens = (a, b) => { const x = tokens.get(a), y = tokens.get(b); return x && y ? distanciaHex(x, y) : NaN; };

/* 👁 Una invocación que se va del mapa (2026-10-20, el Ojo de Kicillof: «al cumplirse el segundo turno, desaparece»; 2026-10-22, dueño, para
   todas: «las invocaciones al morir desaparecen, no se duermen. Y si son invocaciones por X cantidad de turnos también, al terminarse los turnos
   desaparecen»): su token se borra del mapa cuando muere (vida 0) o cuando se duerme estando invocada (sus turnos llegaron a 0). La temporal, aunque
   esta pantalla no la haya visto invocada; las demás, solo al verla pasar de invocada y viva a dormida o muerta (un token puesto de antemano, con
   la invocación todavía sin invocar, no se toca). Lo hace la pantalla que maneja a su dueño o el GM; el borrado va en una transacción, así una sola
   lo anuncia. Sus armas invocadas se desvanecen solas (js/67). */
const temporalesBorrando = new Set();
const invocacionPrevia = new Map();   // tokenId -> 'activa' | 'fuera'
setInterval(() => {
  if(typeof tokens === 'undefined' || !fbUsuario) return;
  tokens.forEach((t, id) => {
    if(t.tipo !== 'pj' || !String(t.fichaId || '').includes(SEP_INVOCACION) || temporalesBorrando.has(id)) return;
    const v = vinculo(t);
    if(!v) return;   // la ficha todavía no llegó
    const r = v.resumen || {}, ahora = r.muerto ? 'muerta' : r.dormida ? 'dormida' : 'activa';
    const antes = invocacionPrevia.get(id);
    invocacionPrevia.set(id, ahora === 'activa' ? 'activa' : 'fuera');
    const seVa = ahora !== 'activa' && (antes === 'activa' || (r.temporal && r.dormida));
    if(!seVa) return;
    const ficha = String(t.fichaId).split(SEP_INVOCACION)[0];
    if(!soyGM && !(typeof bnManejo === 'function' && bnManejo(ficha))) return;
    temporalesBorrando.add(id);
    const nombre = nombreDe(t), ref = coleccionTokens().doc(id);
    // 🧪 La abeja que explota con su vida (js/158): primero se hincha, se agrieta y estalla; recién ahí se va el token y arranca el duelo.
    // 💥 También la pasiva Explota al morir (2026-12-17, dueño: la animación de la abeja «adaptada para cada caso»): del color de su elemento.
    const acido = ahora === 'muerta' && ((r.explota && r.explota.modo === 'vida') || r.explotaPasiva) && typeof acidoFxPublicar === 'function';
    if(acido) acidoFxPublicar(t, id, r.explotaPasiva && !(r.explota && r.explota.modo === 'vida') ? r.explotaPasiva.tipo : '');
    new Promise(ok => setTimeout(ok, acido ? acidoEstallaMs() : 0)).then(() => fbDb.runTransaction(async tx => { const d = await tx.get(ref); if(!d.exists) return false; tx.delete(ref); return true; })).then(async borre => {
      if(borre && ahora === 'muerta' && r.explota) elementalExplotar(t, r.explota, ficha);   // 💥 el elemental del Summoner explota al morir (2026-12-07)
      if(borre && ahora === 'muerta' && r.explotaPasiva && typeof explotaInvocacionEstallar === 'function') explotaInvocacionEstallar(t, r.explotaPasiva, ficha, acido);   // 💥 la pasiva Explota al morir (js/175)
      if(borre) mesaLinea(ahora === 'muerta' ? `💀 ${nombre} desaparece: murió` : r.desinvocada ? `💤 ${nombre} se va: la desinvocó su invocador` : r.temporal ? `👁 ${nombre} se desvanece: cumplió sus turnos`
        : `✨ ${nombre} desaparece: se terminaron sus turnos`, 'recordatorio');
      if(soyGM) await temporalFueraDelOrden(id);   // (solo el GM cambia el largo del orden)
      // Ya se fue: si el mismo token vuelve (lo ponen de nuevo), se lo vigila de cero (cuando llegue, ya no está en `tokens`).
      setTimeout(() => { temporalesBorrando.delete(id); invocacionPrevia.delete(id); }, 5000);
    }).catch(err => { console.error('No se pudo sacar la invocación del mapa:', err); temporalesBorrando.delete(id); });
  });
}, 1500);
/* 💥 El elemental del Summoner explota (dueño, 2026-12-07: «una flor», «solo a rivales»): al terminar sus 3 turnos o al morir, en su casilla y las 6
   de alrededor, el Especial × 2 del summoner contra la Res. mental de cada rival; el daño es la diferencia, de su elemento. Es un área con el centro
   fijo donde estaba el elemental, lanzada por el summoner (así el token del elemental se puede ir enseguida): el duelo de área de siempre (js/13). */
function elementalExplotar(t, ex, ficha){
  if(!t || !ex || typeof dueloElegirAreaMapa !== 'function') return;
  const nom = nombreDe(t), tq = [...tokens.values()].find(x => x && x.tipo === 'pj' && String(x.fichaId) === String(ficha || ''));
  const quien = String(tq ? nombreDe(tq) : 'El summoner').slice(0, 40);
  if(typeof formulaParaValor !== 'function') return;
  const tipo = String(ex.tipo || 'físico');
  /* 🐝 La abeja de Bizzante (`modo: 'vida'`, 2026-12-08: «el daño de la explosión es daño ácido y rompe armadura»; la tirada, «por ahora el Especial
     del invocador»): el Especial de quien la invocó contra la Evasión de cada rival alrededor; a quien no esquiva, la vida que tenía la abeja (de su
     elemento) y Armadura rota. */
  if(ex.modo === 'vida'){
    const fDe = v => { const q = formulaParaValor(Math.max(0, Math.round(num(v)))); return typeof q === 'string' ? q : String((q && q.formula) || num(v)); };
    const conTirada = ex.danoVal !== undefined, danoF = conTirada ? fDe(ex.danoVal) : '';   // 🐝 el daño, una tirada de su Constitución (dueño, 2026-12-08)
    const dano = conTirada ? num(ex.danoVal) : Math.max(0, Math.round(num(ex.valor))), pp = formulaParaValor(Math.max(0, Math.round(num(ex.pdg)))), pf = typeof pp === 'string' ? pp : String((pp && pp.formula) || num(ex.pdg));
    if(!dano){ mesaLinea(`💥 ${nom} explota sin vida: no hace daño`, 'recordatorio'); return; }
    mesaLinea(`💥 ${nom} explota: ${ex.pdgEtq ? `su ${ex.pdgEtq} (${num(ex.pdg)})` : `el Especial de ${quien}`} contra la Evasión de cada ${ex.fuegoAmigo ? 'uno' : 'rival'} alrededor${ex.fuegoAmigo ? ' (también los aliados)' : ''}; a quien no esquiva, ${conTirada ? `una tirada de su ${ex.danoEtq || 'Constitución'} (${danoF}) de daño` : `${dano} de daño`} ${tipo}${ex.rompeArmadura ? ' y Armadura rota' : ''}`, 'recordatorio');
    const habV = {nombre: `💥 ${nom} explota`.slice(0, 60), objetivo: 'area', radio: Math.max(1, Math.round(num(ex.radio)) || 1), tira: {formula: pf, etq: String(ex.pdgEtq || 'Especial')},
      contra: [{modo: 'eva', stat: 'eva', etq: 'Evasión'}], dano: {formula: conTirada ? danoF : String(dano), tipo, ignoraDef: true}, ...(ex.fuegoAmigo ? {fuegoAmigo: true, incluyePropio: true} : {}),   // 🐝 la abeja: también a los aliados y a quien la invocó (dueño, 2026-12-08)
     
      efectos: ex.rompeArmadura ? [{nombre: 'Armadura rota', caras: 1, exitos: 1, spec: {nombre: 'Armadura rota'}}] : [], sinOposicion: false};
    setTimeout(() => {
      try{ dueloElegirAreaMapa({yo: {ref: String(ficha || ''), tipo: 'pj', nombre: quien}, ataque: {hab: habV}, centroFijo: {col: t.col, fila: t.fila}}); }
      catch(err){ console.error('La explosión de la abeja:', err); mesaLinea(`💥 ${nom} explota: resolvelo a mano`, 'recordatorio'); }
    }, 400);
    return;
  }
  const v = Math.max(0, Math.round(num(ex.valor))), fp = formulaParaValor(v), fo = typeof fp === 'string' ? fp : String((fp && fp.formula) || v);
  mesaLinea(`💥 ${nom} explota: Efecto especial × 2 (${v}) de ${quien} contra la Res. especial de cada rival alrededor; el daño, la diferencia (${tipo})`, 'recordatorio');
  const hab = {nombre: `💥 ${nom} explota`.slice(0, 60), objetivo: 'area', radio: Math.max(1, Math.round(num(ex.radio)) || 1), tira: {formula: fo, etq: 'Ef.Esp × 2'},
    contra: [{modo: 'resmg', stat: 'resmg', etq: 'Res.Esp'}], dano: {formula: '', diferencia: true, tipo, ignoraDef: true}, efectos: [], sinOposicion: false};
  setTimeout(() => {
    try{ dueloElegirAreaMapa({yo: {ref: String(ficha || ''), tipo: 'pj', nombre: quien}, ataque: {hab}, centroFijo: {col: t.col, fila: t.fila}}); }
    catch(err){ console.error('La explosión del elemental:', err); mesaLinea(`💥 ${nom} explota: resolvelo a mano`, 'recordatorio'); }
  }, 400);
}
/* 💨💥 Desinvocar una invocación que explota al morir (dueño, 2026-12-22: «al momento de desinvocar te pregunte, ¿explota, no explota? Y que tenga un
   checkbox que sea no volver a preguntar. La explosión sería lo mismo que cuando muere»): el 💨 del token (hudDesinvocar, js/10). No cuesta nada: explotar
   a propósito, si se quiere, va a ser una skill aparte. La que se va porque no le pagaron el SP no explota. Lo elegido con «No volver a preguntar» se
   recuerda en este navegador, por personaje y nombre de la invocación; el clic derecho en el 💨 lo olvida (lo dice su tooltip). */
const DESINVOCAR_LS = 'desinvocar-explota';
const desinvocarLeer = () => { try{ return JSON.parse(localStorage.getItem(DESINVOCAR_LS) || '{}') || {}; }catch(e){ return {}; } };
const desinvocarClave = t => String(t.fichaId || '').split(SEP_INVOCACION)[0] + '|' + String(nombreDe(t) || '').replace(/\s*#?\d+$/, '').trim();
const desinvocarExplosivo = t => { const r = (vinculo(t) || {}).resumen || {}; return r.explota || r.explotaPasiva ? {explota: r.explota || null, pasiva: r.explotaPasiva || null} : null; };
const desinvocarRecordado = t => desinvocarExplosivo(t) ? desinvocarLeer()[desinvocarClave(t)] || '' : '';   // 'explota' | 'sin' | ''
function desinvocarRecordar(t, que){
  const o = desinvocarLeer(), k = desinvocarClave(t);
  if(que) o[k] = que; else delete o[k];
  try{ localStorage.setItem(DESINVOCAR_LS, JSON.stringify(o)); }catch(e){}
}
function desinvocarTip(t){
  const q = desinvocarRecordado(t);
  return 'Desinvocar: se va del mapa (queda dormida en la ficha)' + (q ? `. ${q === 'explota' ? 'Explota' : 'No explota'}, sin preguntar (clic derecho: volver a preguntar)` : '');
}
// → 'explota' | 'sin' | null (canceló)
async function desinvocarElegir(t){
  const ya = desinvocarRecordado(t);
  if(ya) return ya;
  const nombre = nombreDe(t), casilla = {texto: 'No volver a preguntar'}, amigos = (desinvocarExplosivo(t).explota || {}).fuegoAmigo || desinvocarExplosivo(t).pasiva;
  const op = await Confirmar.elegir(`${nombre} explota al morir. ¿Explota al desinvocarla?`, {titulo: 'Desinvocar', icono: '💨', casilla, opciones: [
    {valor: 'explota', texto: '💥 Explota', detalle: 'Igual que cuando muere' + (amigos ? ': también alcanza a los aliados que estén cerca' : '')},
    {valor: 'sin', texto: '💨 No explota', detalle: 'Se va del mapa y queda dormida en la ficha (se puede volver a invocar)'}]});
  if(op && casilla.marcada){ desinvocarRecordar(t, op); toast(`💨 ${nombre}: ${op === 'explota' ? 'explota' : 'no explota'} al desinvocarla, sin preguntar. Para que pregunte de nuevo: clic derecho en el 💨`); }
  return op;
}
// La misma explosión que al morir (el vigilante de arriba): la animación, y cuando estalla, el duelo de área.
function invocacionExplotar(t, tokenId, ex, ficha){
  const vida = !!(ex.explota && ex.explota.modo === 'vida'), acido = (vida || !!ex.pasiva) && typeof acidoFxPublicar === 'function';
  if(acido) acidoFxPublicar(t, tokenId, ex.pasiva && !vida ? ex.pasiva.tipo : '');
  setTimeout(() => {
    if(ex.explota) elementalExplotar(t, ex.explota, ficha);
    if(ex.pasiva && typeof explotaInvocacionEstallar === 'function') explotaInvocacionEstallar(t, ex.pasiva, ficha, acido);
  }, acido ? acidoEstallaMs() : 0);
}
document.addEventListener('contextmenu', ev => {
  if(!(ev.target.closest && ev.target.closest('[data-hud-boton="desinvocar"]'))) return;
  ev.preventDefault();
  const t = tokens.get(seleccion);
  if(!t || !desinvocarRecordado(t)) return;
  desinvocarRecordar(t, '');
  toast(`💨 ${nombreDe(t)}: vuelve a preguntar si explota al desinvocarla`);
  ev.target.closest('[data-hud-boton]').title = desinvocarTip(t);
});
/* ⏳ Turnos agotados (dueño, 2026-10-30: «que no sea automatizado… aparezca una notificación: los turnos de tu invocación se agotaron. Y borrar
   token, sumar turnos, resolver a mano, que lo decida el propietario»): el Mantenimiento ya no la duerme sola (comun/ficha-mantenimiento.js), la
   marca `turnosAgotados`; acá, en la pantalla de quien la maneja (su dueño, o el GM con 🎮 el control), se pregunta qué hacer. Borrar la duerme
   (y el vigilante de arriba saca su token); sumar le da más turnos; a mano la deja en 0 sin volver a preguntar. «Después» vuelve a preguntar una vez
   por ronda (dueño, 2026-11-07: antes volvía al minuto y molestaba en el medio del turno de otro): al empezar la próxima ronda de la iniciativa o
   con el próximo Mantenimiento, lo que pase primero. */
const turnosAgotadosPreguntando = new Set();
const turnosAgotadosDespues = new Map();   // tokenId → {ronda, mant} de cuando dijo «Después»
const turnosAgotadosMomento = () => ({ronda: (typeof iniciativa !== 'undefined' && iniciativa) ? Math.round(num(iniciativa.ronda)) : 0,
  mant: typeof mantenimientoNumero !== 'undefined' && mantenimientoNumero !== null ? Math.round(num(mantenimientoNumero)) : 0});
setInterval(() => {
  if(typeof tokens === 'undefined' || !fbUsuario || typeof Confirmar === 'undefined') return;
  tokens.forEach((t, id) => {
    if(t.tipo !== 'pj' || !String(t.fichaId || '').includes(SEP_INVOCACION) || turnosAgotadosPreguntando.has(id)) return;
    const v = vinculo(t), r = (v && v.resumen) || {};
    if(!r.turnosAgotados || r.muerto || r.dormida) return;
    const [ficha, invId] = String(t.fichaId).split(SEP_INVOCACION);
    if(!(typeof bnManejo === 'function' && bnManejo(ficha))) return;
    const ya = turnosAgotadosDespues.get(id), ahora = turnosAgotadosMomento();
    if(ya && ya.ronda === ahora.ronda && ya.mant === ahora.mant) return;   // dijo «Después» en esta ronda: hasta la próxima, nada
    turnosAgotadosDespues.delete(id);
    turnosAgotadosPreguntando.add(id);
    turnosAgotadosPreguntar(t, ficha, invId).then(decidio => {
      if(!decidio) turnosAgotadosDespues.set(id, turnosAgotadosMomento());
      setTimeout(() => turnosAgotadosPreguntando.delete(id), 5000);
    }).catch(err => { console.error('Turnos agotados:', err); turnosAgotadosDespues.set(id, turnosAgotadosMomento()); setTimeout(() => turnosAgotadosPreguntando.delete(id), 5000); });
  });
}, 1500);
async function turnosAgotadosPreguntar(t, ficha, invId){   // → true si decidió algo
  const nom = nombreDe(t);
  const rEx = ((vinculo(t) || {}).resumen || {}).explota;   // 💥 un elemental del Summoner: lo suyo es explotar (con la salida a mano de siempre)
  const op = await Confirmar.elegir(`Los turnos de ${nom} se agotaron. ¿Qué hacés?`, {titulo: 'Turnos agotados', icono: '⏳', no: 'Después', opciones: [
    ...(rEx ? [{valor: 'explota', texto: '💥 Explota', detalle: rEx.modo === 'vida' ? `Explota alrededor (${rEx.pdgEtq ? `su ${rEx.pdgEtq}` : 'tu Especial'} contra la Evasión de cada ${rEx.fuegoAmigo ? 'uno, aliados incluidos' : 'rival'}; ${rEx.danoVal !== undefined ? `una tirada de su ${rEx.danoEtq || 'Constitución'}` : num(rEx.valor)} de daño ${rEx.tipo || ''}${rEx.rompeArmadura ? ' y Armadura rota' : ''}) y se va` : 'Explota alrededor (Especial × 2 contra la Res. mental de cada rival) y se va'}] : []),
    {valor: 'borrar', texto: '🗑 Borrar token', detalle: 'Se va del mapa (se puede volver a invocar)'},
    {valor: 'sumar', texto: '➕ Sumar turnos', detalle: 'Sigue invocada: elegís cuántos turnos más'},
    {valor: 'mano', texto: '✋ Resolver a mano', detalle: 'Se queda con 0 turnos y no se vuelve a preguntar'}]});
  if(!op) return false;
  let n = 0;
  if(op === 'sumar'){
    const txt = await Confirmar.texto(`¿Cuántos turnos más le das a ${nom}?`, {titulo: 'Sumar turnos', icono: '➕', valor: '1', sugerencias: ['1', '2', '3', '5'], si: 'Sumar', max: 3});
    n = Math.round(num(txt));
    if(!(n > 0)) return false;
  }
  const ok = await editarPersonajeMapa(ficha, S => {
    const inv = (S.invocaciones || []).find(x => x && String(x.id) === String(invId));
    if(!inv) return false;
    delete inv.turnosAgotados;
    if(op === 'borrar' || op === 'explota') inv.activa = false;
    else if(op === 'sumar') inv.cooldownActual = num(inv.cooldownActual) + n;
    return true;
  });
  if(!ok){ toast(`No se pudo cambiar a ${nom}`); return false; }
  if(op === 'explota'){
    invocacionExplotar(t, ([...tokens.entries()].find(([, x]) => x && x.fichaId === t.fichaId) || [''])[0], {explota: rEx}, ficha);
  }
  if(op === 'sumar') mesaLinea(`⏳ ${nom}: +${n} turno${n === 1 ? '' : 's'} de invocación`, 'recordatorio');
  else if(op === 'mano') mesaLinea(`✋ ${nom}: se le agotaron los turnos, se resuelve a mano`, 'recordatorio');
  return true;   // (borrar: lo anuncia el vigilante de arriba al sacar el token)
}
// Su lugar en el orden de turnos también se va: si justo era su turno, primero pasa al siguiente (con su inicio de turno).
// (2026-11-23) Una sola vez por token: lo pueden pedir a la vez el vigilante de arriba y la salida del token (js/09), y si era su turno, pasaría dos.
const fueraDelOrdenSacando = new Set();
async function temporalFueraDelOrden(id){
  if(!iniciativa.orden.some(o => o.id === id) || fueraDelOrdenSacando.has(id)) return;
  fueraDelOrdenSacando.add(id);
  try{ await temporalFueraDelOrdenYa(id); }finally{ setTimeout(() => fueraDelOrdenSacando.delete(id), 5000); }
}
async function temporalFueraDelOrdenYa(id){
  if(iniciativa.orden[iniciativa.turno] && iniciativa.orden[iniciativa.turno].id === id){ try{ await iniciativaSiguiente(); }catch(e){ console.error(e); } }
  const i = iniciativa.orden.findIndex(o => o.id === id);
  if(i < 0) return;
  let turno = iniciativa.turno;
  if(i < turno) turno--;
  const orden = iniciativa.orden.filter(o => o.id !== id).map(o => o.oculto ? {id: o.id, valor: num(o.valor), oculto: true} : {id: o.id, valor: num(o.valor)});
  if(turno >= orden.length) turno = 0;
  await guardarIniciativa({orden, turno});
}
