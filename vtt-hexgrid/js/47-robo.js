/* 🫳 Robar (2026-10-14, dueño: «tendríamos que desarrollar el robo, puede ser divertido»). Una habilidad con el efecto «Robo» en su
   Ejecución (dirigida, pegado al objetivo; el Ladrón del monte: Sigilo contra Percepción) le saca al personaje una unidad al azar de su
   cinturón (lo que publica su ficha: `resumen.cinturon`) y se la pasa al cinturón del ladrón: si lo matan, vuelve con el botín; si escapa, se
   la lleva; si es algo que se usa, la puede usar. A la ficha del robado le llega el aviso «Robo» (`EstadosAplicar.encolarPj`, item = el
   nombre) y descuenta esa unidad (`FichaAcciones.aplicarEstadoRecibido`). Después el ladrón se aleja hasta 3 casilleros sin ataque de
   oportunidad (el cartel del dodge roll, `dodgeBanner.robo`). Si viene en sigilo o por la espalda, +2 a su tirada (`roboBono`, js/13).
   **En sigilo es en secreto** (dueño, 2026-10-14: «que el defensor tenga que tirar su percepción, pero que no sepa para qué»): no se abre el
   duelo ni se anuncia en la Mesa (`CreepAcciones.roboEnSigilo`). El GM tira el Sigilo del ladrón sin mostrarlo; a la víctima le aparece
   «¿Sentiste un movimiento raro? Tirá Percepción» (un momento `robo-pedido`, que no va a la Crónica). Si el ladrón gana (o empata): «Mmm…
   puede que estés flasheando», el ítem pasa callado y sigue en sigilo; la víctima se da cuenta al empezar su próximo turno («sentís el
   cinturón más liviano…», `robosSinNotar` → `roboAvisoNotado`). Si pierde: «¡juan pescó a X metiendo mano en su cinturón!» — pierde el
   sigilo y queda Marcado 2 turnos (js/03).
   Desde el 2026-11-03 (dueño): también un personaje le roba a un creep (roboDeCreep: lo aplica el GM; a la ficha le llega «Robo ganado»), y con el
   cinturón vacío se lleva oro, 1d6 × el nivel del ladrón (roboOro: `oroRobado` / `oroPerdido` del creep, que lee el botín). La huida paga el movimiento,
   sin ataque de oportunidad; la de un personaje se le abre en su pantalla (momento `robo-huida`). La habilidad de fábrica: «Bolsillo ajeno». */
const ROBO_HUIDA = 3;
const esRobo = hab => !!(hab && (hab.efectos || []).some(e => e && /^robo$/i.test(String(e.nombre || (e.spec && e.spec.nombre) || '').trim())));
// ¿Está en el punto ciego del otro? (como porLaEspalda, js/13, pero sin pedir sigilo)
function enPuntoCiego(atq, def){
  if(!atq || !def) return false;
  const k = ((Math.round(num(def.rotacion || 0) / 60) % 6) + 6) % 6;
  const rot = k * 60 * Math.PI / 180, bx = Math.sin(rot), by = -Math.cos(rot);
  const a = hexCentro(atq.col, atq.fila), d = hexCentro(def.col, def.fila);
  const vx = a.x - d.x, vy = a.y - d.y, largo = Math.hypot(vx, vy);
  if(!largo) return false;
  return Math.acos(Math.max(-1, Math.min(1, (vx * bx + vy * by) / largo))) * 180 / Math.PI < VISION_CUNA_CIEGA - 1;
}
// El +2 del ladrón que viene en sigilo o por la espalda: una copia del ataque con la tirada corregida (o el mismo, si no corresponde).
function roboBono(ataque, mio, t){
  if(!ataque || !esRobo(ataque.hab) || !ataque.hab.tira || !ataque.hab.tira.stat || !mio || !t) return ataque;
  // (dueño, 2026-11-03: «por la espalda y sigilo está bien que se sumen los bonos para el robo»): +2 en sigilo y +2 por la espalda, acumulables.
  const motivos = [enSigilo(mio) ? 'sigilo' : '', enPuntoCiego(mio, t) ? 'espalda' : ''].filter(Boolean);
  if(!motivos.length) return ataque;
  const extra = 2 * motivos.length;
  const tira = {...ataque.hab.tira, bono: num(ataque.hab.tira.bono) + extra, etq: `${ataque.hab.tira.etq || 'Tirada'} (+${extra} ${motivos.join(' y ')})`.slice(0, 34)};
  return {...ataque, hab: {...ataque.hab, tira}};
}
// Qué se lleva: una unidad al azar del cinturón publicado, sin contar lo ya robado que su ficha todavía no descontó. → {nombre} | {nada} | {manual, nota}
async function roboElegir(t, tomados){   // `tomados` (el robo de 2, nivel 2): lo que ya se llevó en este mismo robo, que el cinturón leído todavía puede mostrar
  // 🫳 A un creep (2026-11-03, dueño: «personajes y creeps, no estaría mal»): una unidad al azar de su cinturón (lo lee el GM, que aplica el efecto).
  if(t.tipo === 'creep'){
    const sc = creepPrivadoDe(t.fichaId);
    if(!sc) return {manual: true, nota: `no se ve el cinturón de ${nombreDe(t)}: el robo, a mano`};
    const bolsa = (Array.isArray(sc.cinturon) ? sc.cinturon : []).flatMap(x => Array(Math.max(0, Math.min(20, Math.round(num(x && x.unidades))))).fill(x)).filter(x => x && x.nombre);
    (tomados || []).forEach(tm => { const i = bolsa.findIndex(x => tm.id ? x.id === tm.id : x.nombre === tm.nombre); if(i >= 0) bolsa.splice(i, 1); });
    if(!bolsa.length) return {nada: true};
    const x = bolsa[Math.floor(Math.random() * bolsa.length)];
    return {nombre: String(x.nombre), id: x.id};
  }
  if(t.tipo !== 'pj' || String(t.fichaId || '').includes(SEP_INVOCACION)) return {manual: true, nota: 'robarle a una invocación, por ahora a mano'};
  const f = fichasPub.get(t.fichaId), cin = f && f.resumen && Array.isArray(f.resumen.cinturon) ? f.resumen.cinturon : null;
  if(!cin) return {manual: true, nota: `no se ve el cinturón de ${nombreDe(t)} (que abra su ficha una vez): el robo, a mano`};
  const bolsa = cin.flatMap(x => Array(Math.max(0, Math.min(20, Math.round(num(x && x.u))))).fill(String((x && x.n) || '')).filter(Boolean));
  // Lo ya robado que su ficha todavía no descontó (el aviso sigue pendiente): no se puede robar dos veces la misma unidad.
  try{
    const pend = await fbDb.collection(fbRutaCampana('estados')).where('fichaId', '==', String(t.fichaId)).get();
    pend.docs.forEach(doc => {
      const x = doc.data(); if(x.aplicada) return;
      let sp = {}; try{ sp = JSON.parse(x.spec || '{}'); }catch(e){}
      const i = /^robo$/i.test(String(sp.nombre || '')) ? bolsa.indexOf(String(sp.item || '')) : -1;
      if(i >= 0) bolsa.splice(i, 1);
    });
  }catch(err){ console.error('No se pudieron mirar los robos pendientes:', err); }
  (tomados || []).forEach(tm => { const i = bolsa.indexOf(String(tm.nombre || '')); if(i >= 0) bolsa.splice(i, 1); });
  if(!bolsa.length) return {nada: true};
  return {nombre: bolsa[Math.floor(Math.random() * bolsa.length)]};
}
// Lo pasa: al cinturón del ladrón (si es un creep) y el aviso a la ficha del robado. `secreto`: se descuenta callado. → null | {manual, nota}
async function roboPasar(atacante, t, nombre, secreto, oro){
  if(atacante.tipo === 'creep'){
    const cat = typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE.find(i => i.nombre === nombre && i.tipoItem === 'consumibles') : null;
    const base = cat || {nombre, tipoItem: 'consumibles', consumible: true, detalle: `Robado a ${nombreDe(t)}.`};
    try{
      await modificarCreep(atacante.ref, sc => {
        const r = CreepAcciones.alCinturon(sc, base, 1);
        if(r.error){   // con el cinturón lleno, igual se lo lleva (en los bolsillos)
          sc.cinturon = Array.isArray(sc.cinturon) ? sc.cinturon : [];
          sc.cinturon.push({...structuredClone(base), id: 'rb' + Math.random().toString(36).slice(2, 9), consumible: true, unidades: 1});
        }
        return {};
      });
    }catch(err){ console.error('No se pudo pasar lo robado al ladrón:', err); return {manual: true, nota: `no se pudo pasar ${nombre} al ladrón: hacelo a mano`}; }
    if(num(oro) > 0) try{ await modificarCreep(atacante.ref, sc => { sc.oroRobado = Math.max(0, num(sc.oroRobado)) + num(oro); return {}; }); }catch(err){ console.error('El oro robado:', err); }
  }
  try{ await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Robo', item: nombre, ...(num(oro) > 0 ? {oro: num(oro)} : {}), ...(secreto ? {secreto: true} : {})}, origen: atacante.nombre || 'Un ladrón'}); }
  catch(err){ console.error('No se pudo avisar el robo:', err); return {manual: true, nota: `sacale ${nombre} del cinturón a mano`}; }
  // 🫳 Un personaje que le roba a otro (2026-12-04): lo robado le llega con el cartel de su pantalla (roboHuidaDe → roboBotinCartel).
  return null;
}
// El robo a la vista: el efecto «Robo» del duelo, aplicado por el GM (dueloAplicarEfecto, js/13).
// ⬆ `veces` (el Bolsillo ajeno de nivel 2, P466, 2026-12-12): se lleva esa cantidad de unidades; el oro, una sola vez; una sola huida, y el cartel
// «¡Robaste!» muestra una cosa detrás de la otra (`botin.mas`).
async function roboAplicar(d, t, veces, oroX){   // `oroX` (nivel 2, dueño 2026-12-12): el oro que se lleva, por N
  const n = Math.max(1, Math.min(5, Math.round(num(veces)) || 1)), ox = Math.max(1, Math.min(5, Math.round(num(oroX)) || 1));
  if(n === 1) return roboAplicarUno(d, t, {oroX: ox});
  const juntar = [], notas = [], tomados = [];
  let r = null;
  for(let i = 0; i < n; i++){
    r = await roboAplicarUno(d, t, {juntar, sinOro: i > 0, tomados, oroX: ox});
    if(r && r.nota && !(i > 0 && r.sinEfecto)) notas.push(r.nota);
    if(r && (r.manual || r.sinEfecto)) break;
  }
  const botines = juntar.filter(b => b && b.botin).map(b => b.botin);
  if(juntar.length) roboHuidaDe(d.atacante, d.id, botines.length ? {...botines[0], ...(botines.length > 1 ? {mas: botines.slice(1)} : {})} : null);
  if(r && r.manual) return r;
  return {nota: notas.join(' · ') || (r && r.nota) || '', ...(juntar.length ? {} : {sinEfecto: true})};
}
async function roboAplicarUno(d, t, o){
  // (o.juntar: en vez de abrir la huida, deja el botín ahí; o.sinOro: ya se llevó el oro)
  const huir = (botin) => { if(o.juntar) o.juntar.push({botin}); else roboHuidaDe(d.atacante, d.id, botin); };
  const e = await roboElegir(t, o.tomados);
  if(e.manual) return e;
  if(o.tomados && !e.nada) o.tomados.push({id: e.id, nombre: e.nombre});
  // 🫳 Un personaje que le roba a un creep (el Bolsillo ajeno de clase, dueño 2026-12-04): una unidad de su cinturón o, si está vacío, un consumible
  // esencial (o, con chance chica, uno de Buena o Raro); y además, siempre, oro si es humano (1d12 × nivel) o humanoide (1d6 × nivel).
  if(t.tipo === 'creep' && d.atacante.tipo === 'pj') return roboPjACreep(d, t, e, o);
  if(d.atacante.tipo === 'creep' && t.tipo === 'pj') return roboCreepAPj(d, t, e);
  if(e.nada){
    if(o.sinOro) return {nota: 'no le quedaba nada más en el cinturón', sinEfecto: true};
    // 💰 Con el cinturón vacío se lleva oro (2026-11-03, dueño: «si el cinturón está vacío, se lleva oro, 1d6 por nivel»).
    const n = roboOroCuanto(d.atacante) * (o.oroX || 1);
    const mal = await roboOro(d.atacante, t, n, false);
    if(mal) return mal;
    momentoAbrir({tipo: 'robo', icono: '🫳', titulo: `${d.atacante.nombre} le robó a ${nombreDe(t)}`, resultado: `Se llevó: oro (hasta ${n} DDE). Si lo atrapan, lo recuperan.`, estado: 'listo'});
    huir(null);
    return {nota: `le robó oro (1d6 × nivel${(o.oroX || 1) > 1 ? ' × ' + o.oroX : ''}: ${n} DDE)`};
  }
  const mal = t.tipo === 'creep' ? await roboDeCreep(d.atacante, t, e) : await roboPasar(d.atacante, t, e.nombre, false);
  if(mal) return mal;
  momentoAbrir({tipo: 'robo', icono: '🫳', titulo: `${d.atacante.nombre} le robó a ${nombreDe(t)}`, resultado: `Se llevó: ${e.nombre}. Si lo atrapan, lo recuperan.`, estado: 'listo'});
  // De jugador a jugador: lo robado le llega al ladrón con el cartel de lo que se llevó (y, si tiene lugar, la pregunta de cinturón o mochila).
  huir(d.atacante.tipo === 'pj' ? {item: e.nombre, de: nombreDe(t)} : null);
  return {nota: `le robó ${e.nombre}`};
}
// 🫳 Creep → personaje, a la vista (2026-12-04): la unidad al azar del cinturón (si tiene) y siempre el oro (roboOroCreepAPj), en un solo aviso a su ficha.
async function roboCreepAPj(d, t, e){
  const o = await roboOroCreepAPj(d.atacante, t, !!e.nada);
  const mal = e.nada ? (o.n > 0 ? await roboOro(d.atacante, t, o.n, false) : null) : await roboPasar(d.atacante, t, e.nombre, false, o.n);
  if(mal) return mal;
  const que = [e.nada ? '' : e.nombre, o.n > 0 ? `${o.n} DDE` : ''].filter(Boolean);
  if(!que.length) return {nota: 'no tenía nada en el cinturón ni oro: no se llevó nada'};
  momentoAbrir({tipo: 'robo', icono: '🫳', titulo: `${d.atacante.nombre} le robó a ${nombreDe(t)}`, resultado: `Se llevó: ${que.join(' y ')}. Si lo atrapan, lo recuperan.`, estado: 'listo'});
  roboHuidaDe(d.atacante, d.id);
  return {nota: `le robó ${que.join(' y ')}${o.n > 0 ? ` (oro: ${o.txt})` : ''}`};
}
// 🫳 Personaje → creep (2026-12-04). Lo saca del creep el GM (esta pantalla) y lo que se lleva viaja a la pantalla del ladrón (`botin`), que le
// muestra el cartel «¡Robaste!» (solo lo que se llevó, sin contar si tenía algo en el cinturón: dueño, 2026-12-04) y, si tiene un lugar libre en el cinturón, le pregunta dónde lo guarda; de ahí sale el «Robo ganado» a su ficha.
async function roboPjACreep(d, t, e, o){
  o = o || {};
  const botin = {de: nombreDe(t)};
  // 🎲 (dueño, 2026-12-04) el 10 % de Buena y el 2 % de Raro, siempre: con el cinturón lleno también, en lugar de lo del cinturón (que queda en el creep).
  const mejor = !e.nada ? Combatiente.roboCalidad(typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE : []) : null;
  if(mejor){ botin.item = mejor.nombre; botin.itemId = mejor.id; botin.tier = mejor.tier; botin.encontrado = true; }
  else if(e.nada){
    const it = Combatiente.roboConsumible(typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE : [], typeof GeneradorTiendas !== 'undefined' ? GeneradorTiendas.ESENCIALES_CURAS : []);
    if(it){ botin.item = it.nombre; botin.itemId = it.id; botin.tier = it.tier || 'Común'; botin.encontrado = true; }
  }else{
    const mal = await roboDeCreep(d.atacante, t, e);
    if(mal) return mal;
    const cat = typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE.find(i => i && (e.id ? i.id === e.id : false)) || CATALOGO_BASE.find(i => i && i.nombre === e.nombre) : null;
    botin.item = e.nombre; if(cat){ botin.itemId = cat.id; botin.tier = cat.tier || 'Común'; }
  }
  const oro = o.sinOro ? {n: 0} : roboOroDeCreep(d.atacante, t);
  if(oro.n > 0 && num(o.oroX) > 1){ oro.n *= Math.round(num(o.oroX)); oro.txt += ` × ${Math.round(num(o.oroX))}`; }   // 💰 nivel 2: el doble
  if(oro.n > 0){
    try{ await modificarCreep(t.fichaId, sc => { sc.oroPerdido = Math.max(0, num(sc.oroPerdido)) + oro.n; return {}; }); botin.oro = oro.n; botin.oroTxt = oro.txt; }
    catch(err){ console.error('No se pudo descontar el oro robado:', err); }
  }
  if(!botin.item && !botin.oro) return {nota: `no encontró nada para llevarse (${nombreDe(t)} no tiene nada en el cinturón)`, sinEfecto: true};
  const partes = [botin.item ? `${botin.item}${botin.tier && botin.tier !== 'Común' ? ` (${botin.tier})` : ''}` : '', botin.oro ? `${botin.oro} DDE (${botin.oroTxt})` : ''].filter(Boolean);
  const lleva = partes.join(' y ');
  try{ mesaLinea(`🫳 ${d.atacante.nombre} le robó a ${nombreDe(t)}: ${lleva}`, 'recordatorio'); }catch(err){}
  momentoAbrir({tipo: 'robo', icono: '🫳', titulo: `${d.atacante.nombre} le robó a ${nombreDe(t)}`,
    resultado: `Se llevó: ${lleva}.`, estado: 'listo'});
  if(o.juntar) o.juntar.push({botin}); else roboHuidaDe(d.atacante, d.id, botin);
  return {nota: `le robó ${lleva}`};
}
// 💰 El oro que un personaje le roba a un creep (2026-12-04, dueño): humano 1d12 × nivel, humanoide 1d6 × nivel (el del ladrón); los demás, nada.
function roboOroDeCreep(atacante, t){
  let tipo = '';
  try{ tipo = CreepCalculo.tipoOro(creepPrivadoDe(t.fichaId) || {}); }catch(err){}   // (2026-12-04: «otros…» con «Deja oro», como Humanos+)
  const caras = (Combatiente.ROBO_ORO_CARAS || {})[tipo] || 0;
  if(!caras) return {n: 0};
  let nivel = 1;
  try{ const f = fichasPub.get(atacante.ref); nivel = Math.max(1, Math.round(num(f && f.resumen && f.resumen.nivel)) || 1); }catch(err){}
  return {n: Combatiente.roboOro(nivel, null, caras), txt: `1d${caras} × nivel ${nivel}`};
}
/* 💰 Un creep que le roba a un personaje (dueño, 2026-12-04: «solo le roba el consumible del cinturón al azar y un poquito de oro: un dado de 12 por nivel
   del creep. Si el creep escapa se lleva todo, si el creep muere, devuelve todo»): siempre 1d12 × su nivel, hasta lo que tenga el personaje (lo lee el
   GM, que aplica el robo: así el botín no devuelve oro que no había). → {n, txt}. */
async function roboOroCreepAPj(atacante, t, doble){   // doble (dueño, 2026-12-04): «si el jugador tiene el cinturón vacío, le roba el doble de oro»
  const sc = creepPrivadoDe(atacante.ref), nivel = Math.max(1, Math.round(num(sc && sc.nivel)) || 1);
  let n = Combatiente.roboOro(nivel, null, 12) * (doble ? 2 : 1), tiene = null;
  try{ await editarPersonajeMapa(t.fichaId, S => { tiene = Math.max(0, num(S.meta && S.meta.dde)); return false; }); }catch(err){}
  if(tiene !== null) n = Math.min(n, Math.floor(tiene));
  return {n, txt: `1d12 × nivel ${nivel}${doble ? ' × 2, cinturón vacío' : ''}`};
}
// 💰 Cuánto oro: 1d6 × el nivel del ladrón (un creep: su nivel; un personaje: el de su ficha).
function roboOroCuanto(atacante){
  let nivel = 1;
  try{
    if(atacante.tipo === 'creep'){ const sc = creepPrivadoDe(atacante.ref); nivel = Math.max(1, Math.round(num(sc && sc.nivel)) || 1); }
    else{ const f = fichasPub.get(atacante.ref); nivel = Math.max(1, Math.round(num(f && f.resumen && f.resumen.nivel)) || 1); }
  }catch(err){}
  return Combatiente.roboOro ? Combatiente.roboOro(nivel) : (1 + Math.floor(Math.random() * 6)) * nivel;
}
// 💰 Pasa el oro: de un personaje (el aviso a su ficha, que descuenta lo que tenga) a un creep (`oroRobado`, vuelve en el botín), o de un creep
// (`oroPerdido`, se le descuenta del botín) a un personaje (el aviso «Robo ganado»). `secreto`: el robado se entera al empezar su turno.
async function roboOro(atacante, t, n, secreto){
  try{
    if(t.tipo === 'creep'){
      await modificarCreep(t.fichaId, sc => { sc.oroPerdido = Math.max(0, num(sc.oroPerdido)) + n; return {}; });
      await EstadosAplicar.encolarPj({fichaId: atacante.ref, duenoUid: atacante.uid || '', spec: {nombre: 'Robo ganado', oro: n}, origen: `le robaste a ${nombreDe(t)}`});
      return null;
    }
    if(atacante.tipo === 'creep') await modificarCreep(atacante.ref, sc => { sc.oroRobado = Math.max(0, num(sc.oroRobado)) + n; return {}; });
    // 🫳 (2026-12-04) de jugador a jugador: la ficha del robado descuenta lo que tenga y le manda al ladrón solo eso (`ladron`).
    const ladron = atacante.tipo === 'pj' ? {ladron: {fichaId: atacante.ref, duenoUid: atacante.uid || ''}} : {};
    await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: {nombre: 'Robo', oro: n, ...(secreto ? {secreto: true} : {}), ...ladron}, origen: atacante.nombre || 'Un ladrón'});
    return null;
  }catch(err){ console.error('No se pudo pasar el oro robado:', err); return {manual: true, nota: `el oro robado (${n} DDE), a mano`}; }
}
// 🫳 Un personaje le roba a un creep: se le saca la unidad al creep (lo hace el GM) y le llega a la ficha del personaje («Robo ganado»).
async function roboDeCreep(atacante, t, e){
  try{
    await modificarCreep(t.fichaId, sc => {
      const lista = Array.isArray(sc.cinturon) ? sc.cinturon : [];
      const x = lista.find(i => i && (e.id ? i.id === e.id : i.nombre === e.nombre) && num(i.unidades) > 0) || lista.find(i => i && i.nombre === e.nombre && num(i.unidades) > 0);
      if(x){ x.unidades = num(x.unidades) - 1; if(x.unidades <= 0) sc.cinturon = lista.filter(i => i !== x); }
      return {};
    });
  }catch(err){ console.error('No se pudo sacar lo robado al creep:', err); return {manual: true, nota: `sacale ${e.nombre} al creep a mano`}; }
  return null;   // lo que se lleva un personaje le llega con el cartel de su pantalla (roboHuidaDe → roboBotinCartel)
}
// La huida de quien robó: si es un creep, en esta pantalla (la del GM); si es un personaje, en la de su dueño (un momento que le abre el cartel).
// Paga el movimiento (dueño, 2026-11-03: «la huida no es gratis, pero no tiene ataque de oportunidad»).
function roboHuidaDe(atacante, id, botin){
  if(atacante.tipo === 'creep' || (atacante.uid && fbUsuario && atacante.uid === fbUsuario.uid)){
    if(botin && atacante.tipo === 'pj') roboBotinCartel(botin, {ref: atacante.ref, uid: atacante.uid || ''}, () => roboHuida(atacante.tokenId, atacante.nombre, id));
    else roboHuida(atacante.tokenId, atacante.nombre, id);
    return;
  }
  momentoAbrir({tipo: 'robo-huida', icono: '🫳', titulo: `${atacante.nombre} se escapa con lo robado`, estado: 'listo',
    datos: {paraUid: atacante.uid || '', tokenId: atacante.tokenId, nombre: atacante.nombre || '', ref: atacante.ref || '', ...(botin ? {botin} : {})}});
}
function roboHuidaMomento(id, d){
  const dt = d.datos || {};
  if(!fbUsuario || dt.paraUid !== fbUsuario.uid || roboHuidasVistas.has(id)) return;
  roboHuidasVistas.add(id);
  const t0 = d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now();
  if(dt.botin && dt.ref){ roboBotinCartel(dt.botin, {ref: dt.ref, uid: dt.paraUid}, () => { if(Date.now() - t0 < 180000) roboHuida(dt.tokenId, dt.nombre, id); }); return; }
  if(Date.now() - t0 > 60000) return;
  roboHuida(dt.tokenId, dt.nombre, id);
}
/* 🫳 «¡Robaste!» (2026-12-04, dueño: «mostrame… el cartel de robaste tal cosa… si tenés un slot vacío en el cinturón, te tiene que preguntar ponerlo
   en el cinturón o ponerlo en la mochila»). En la pantalla del ladrón: lo que se llevó y, si es un ítem y le queda lugar en el cinturón (lo que publica
   su ficha: `resumen.cinLibre`), los dos botones. Al elegir (o al tocar Listo) le manda a su ficha el «Robo ganado» (`donde`) y sigue la huida. */
function roboBotinCartel(b, ladron, despues){
  const item = b.item ? `${b.item}${b.tier && b.tier !== 'Común' ? ` (${b.tier})` : ''}` : '';
  const oro = b.oro ? `${b.oro} DDE` : '';
  const f = fichasPub.get(ladron.ref), libre = num(f && f.resumen && f.resumen.cinLibre);
  const pregunta = !!b.item && libre > 0;
  let hecho = false;
  const dar = async donde => {
    if(hecho) return; hecho = true;
    AvisoCombate.cartel('robo-botin', null);
    try{ await EstadosAplicar.encolarPj({fichaId: ladron.ref, duenoUid: ladron.uid || '', spec: {nombre: 'Robo ganado', ...(b.item ? {item: b.item} : {}), ...(b.itemId ? {itemId: b.itemId} : {}), ...(b.oro ? {oro: b.oro} : {}), ...(donde ? {donde} : {})}, origen: `le robaste a ${b.de || 'alguien'}`}); }
    catch(err){ console.error('No se pudo dar lo robado:', err); toast(`🫳 No se pudo guardar lo robado: sumalo a mano (${[item, oro].filter(Boolean).join(' y ')})`); }
    // ⬆ más de una cosa (el Bolsillo ajeno de nivel 2): el cartel de la siguiente, y la huida al final
    if(Array.isArray(b.mas) && b.mas.length){ roboBotinCartel({...b.mas[0], mas: b.mas.slice(1)}, ladron, despues); return; }
    if(despues) despues();
  };
  const chico = [oro && item ? `Y además ${oro} (${b.oroTxt || 'oro'}).` : oro ? `(${b.oroTxt || 'oro'})` : ''].filter(Boolean).join(' ');
  AvisoCombate.cartel('robo-botin', {icono: '🫳', titulo: `¡Le robaste a ${b.de || 'tu rival'}!`,
    veredicto: {grande: `🫳 Te llevaste ${item || oro}`, chico, tono: 'bueno'},
    texto: pregunta ? `Tenés lugar en el cinturón: ¿dónde lo guardás?` : (b.item ? 'Va a la mochila (el cinturón está lleno).' : ''),
    botones: pregunta ? [{texto: '🎒 Al cinturón', alClic: () => dar('cinturon')}, {texto: '👜 A la mochila', sec: true, alClic: () => dar('mochila')}]
      : [{texto: 'Listo', alClic: () => dar(b.item ? 'mochila' : '')}]});
}
const roboHuidasVistas = new Set();
// La huida: el cartel del dodge roll para el ladrón (en la pantalla que aplica el efecto: la del GM, que maneja al creep).
function roboHuida(tid, nombre, id){
  if(!tid || !tokens.has(tid)) return;
  seleccionar(tid);
  dodgeBanner = {id: id || ('robo' + Date.now()), tokenId: tid, nombre, libre: true, robo: true, motivo: 'la huida del robo'};
  renderDodgeBanner();
}

/* ---------- 🫳 El robo en sigilo, en secreto ---------- */
const roboSecretos = new Map();   // momentoId → {ladron: {ref, tipo, nombre, tokenId}, victimaId, victima, sigilo, bono, resuelto, resultado}
// ¿Va por el camino secreto? Un creep en sigilo que le roba a un personaje (no a una invocación).
function roboSecretoSi(ataque, mio, t){
  return !!(ataque && ataque.hab && esRobo(ataque.hab) && mio && mio.tipo === 'creep' && enSigilo(mio) && t && t.tipo === 'pj' && !String(t.fichaId || '').includes(SEP_INVOCACION));
}
async function roboSecretoIniciar(yo, ataque, mio, t){
  const sc = creepPrivadoDe(mio.fichaId);
  const tira = ataque.hab.tira || {};
  const stat = tira.stat || 'sigilo', bono = num(tira.bono);
  const valor = (sc ? num(CreepCalculo.statValor(sc, stat)) : 0) + bono;
  const r = Combatiente.tirarStat(valor, (sc && sc.estados) || [], stat);   // no va a la Mesa: lo delataría
  const ladron = {ref: mio.fichaId, tipo: 'creep', nombre: (sc && sc.nombre) || yo.nombre || nombreDe(mio), tokenId: mio.id};
  const id = await momentoAbrir({tipo: 'robo-pedido', icono: '🤨', titulo: '¿Sentiste un movimiento raro?', estado: 'tirando', resuelve: t.duenoUid || '',
    datos: {paraUid: t.duenoUid || '', victimaId: t.id}});
  if(!id){ toast('No se pudo pedir la Percepción (¿faltan publicar las reglas?): el robo, a mano'); return; }
  roboSecretos.set(id, {ladron, victimaId: t.id, victima: nombreDe(t), sigilo: r ? r.total : 0, bono, resuelto: false, resultado: ''});
  roboGMDibujar(id);
}
// El cartel del GM: el Sigilo del ladrón y la espera de la Percepción (con «Tirar por …» si el jugador no está).
function roboGMDibujar(id){
  const s = roboSecretos.get(id);
  if(!s){ AvisoCombate.cartel('robo-gm', null); return; }
  const cerrar = () => { roboSecretos.delete(id); AvisoCombate.cartel('robo-gm', null); };
  if(s.resuelto){
    AvisoCombate.cartel('robo-gm', {icono: '🫳', titulo: `Robo en secreto · ${s.ladron.nombre} → ${s.victima}`, texto: s.resultado, botones: [{texto: 'Listo', alClic: cerrar}]});
    return;
  }
  AvisoCombate.cartel('robo-gm', {icono: '🫳', titulo: `Robo en secreto · ${s.ladron.nombre} → ${s.victima}`,
    pasos: [{titulo: 'Sigilo del ladrón (solo lo ves vos)', texto: `${s.ladron.nombre} sacó ${s.sigilo}${s.bono ? ` (con +${s.bono} por venir en sigilo)` : ''}.`},
      {titulo: `Percepción de ${s.victima}`, texto: `Esperando que tire (no sabe para qué: le aparece «¿Sentiste un movimiento raro?»). Para pillarlo tiene que sacar más de ${s.sigilo}.`, espera: true}],
    botones: [{texto: `🎲 Tirar por ${s.victima}`, sec: true, alClic: () => roboTirarPercepcion(id, s.victimaId, true)}, {texto: 'Cancelar el robo', sec: true, alClic: () => { momentoActualizar(id, {estado: 'listo', resultado: 'cancelado'}); cerrar(); }}]});
}
// La Percepción de la víctima (la tira su jugador o, si no está, el GM por él): la normal, y sale en la Mesa como una Percepción cualquiera.
// Una sola tirada por robo en cada pantalla (2026-12-10, probando el Duende ladrón: apretar varias veces «🎲 Tirar por…» o «🎲 Tirar Percepción»
// tiraba otra vez en cada clic y la Mesa se llenaba de Percepciones; el robo se resolvía una sola vez igual).
const roboPercTirada = new Set();
async function roboTirarPercepcion(id, victimaId, porGM){
  const t = tokens.get(victimaId);
  if(!t) return;
  if(roboPercTirada.has(id) || (porGM && roboSecretos.has(id) && roboSecretos.get(id).resuelto)) return;
  roboPercTirada.add(id);
  try{ await bnCargarPiezas(); }catch(err){ console.error(err); roboPercTirada.delete(id); toast('No se pudo tirar Percepción'); return; }
  const f = fichasPub.get(t.fichaId);
  const valor = f && f.resumen ? num(f.resumen.percepcion) : 0;
  const r = FichaBotonera.tiradaPercepcionValor(valor, false);
  if(!r){ roboPercTirada.delete(id); toast('Percepción: sin valor para tirar (abrí la ficha una vez para que lo publique)'); return; }
  // …y una sola entre las dos pantallas (la víctima y el GM con «Tirar por…» a la vez): la primera que anota su tirada en el momento se la queda;
  // la otra no la publica (y si es el GM, resuelve con la que ya está).
  const ref = coleccionMomentos().doc(id);
  let ya = null;
  try{
    ya = await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      const m = doc.exists ? doc.data() : null;
      if(!m || m.estado === 'listo') return {fin: true};
      if(m.datos && m.datos.percepcion !== undefined && m.datos.percepcion !== null) return {otra: num(m.datos.percepcion)};
      tx.update(ref, {estado: 'esperandoGM', datos: {...(m.datos || {}), paraUid: t.duenoUid || '', victimaId, percepcion: r.total}});
      return null;
    });
  }catch(err){ console.error('Robo: no se pudo anotar la Percepción', err); }
  if(ya){ if(porGM && ya.otra !== undefined && roboSecretos.has(id)) await roboResolver(id, ya.otra); return; }
  const nombre = nombreDe(t);
  try{ mesaPublicar(`${nombre} · Percepción`, {...r, quien: nombre, ficha: t.fichaId}); }catch(err){}
  if(roboVictima && roboVictima.id === id){ roboVictima.total = r.total; roboVictimaDibujar(); }
  if(porGM && roboSecretos.has(id)) await roboResolver(id, r.total);
}
// En la pantalla del GM que lo empezó: compara y hace lo que corresponde. Empate: gana el ladrón (como la detección del sigilo).
async function roboResolver(id, percepcion){
  const s = roboSecretos.get(id);
  if(!s || s.resuelto) return;
  s.resuelto = true;
  const t = tokens.get(s.victimaId);
  if(num(percepcion) > s.sigilo){
    // Lo pescan (dueño: «pescó es una forma muy nuestra de decir que alguien fue descubierto»): pierde el sigilo (y queda Marcado 2 turnos,
    // js/03) y se cuenta para todos.
    await romperSigilo(s.ladron.tokenId, s.victima, `¡${s.victima} pescó a ${s.ladron.nombre} metiendo mano en su cinturón!`);
    s.resultado = `${s.victima} lo pescó (Percepción ${percepcion} contra Sigilo ${s.sigilo}): ${s.ladron.nombre} perdió el sigilo y queda Marcado.`;
    await momentoActualizar(id, {estado: 'listo', resultado: 'pillado', datos: {paraUid: (t && t.duenoUid) || '', victimaId: s.victimaId, pillado: true, ladron: s.ladron.nombre}});
  }else{
    const e = t ? await roboElegir(t) : {manual: true, nota: 'la víctima ya no está en el mapa'};
    let nota = '';
    if(e.manual) nota = `✋ ${e.nota}.`;
    else if(s.ladron.tipo === 'creep' && t.tipo === 'pj'){   // 🫳 (2026-12-04) el creep: lo del cinturón y siempre 1d12 × su nivel de oro, en secreto
      const o = await roboOroCreepAPj(s.ladron, t, !!e.nada);
      const mal = e.nada ? (o.n > 0 ? await roboOro(s.ladron, t, o.n, true) : null) : await roboPasar(s.ladron, t, e.nombre, true, o.n);
      const que = [e.nada ? '' : e.nombre, o.n > 0 ? `${o.n} DDE` : ''].filter(Boolean);
      nota = mal ? `✋ ${mal.nota}.` : que.length ? `Se llevó: ${que.join(' y ')}. Sigue en sigilo; ${s.victima} se da cuenta al empezar su próximo turno.` : 'No tenía nada para llevarse.';
      if(!mal && que.length){ e.oro = o.n; if(e.nada) e.nombre = ''; }
    }
    else if(e.nada){
      const n = roboOroCuanto(s.ladron), mal = await roboOro(s.ladron, t, n, true);
      nota = mal ? `✋ ${mal.nota}.` : `Se llevó oro (hasta ${n} DDE). Sigue en sigilo; ${s.victima} se da cuenta al empezar su próximo turno.`;
      if(!mal) e.oro = n;
    }
    else{ const mal = await roboPasar(s.ladron, t, e.nombre, true); nota = mal ? `✋ ${mal.nota}.` : `Se llevó: ${e.nombre}. Sigue en sigilo; ${s.victima} se da cuenta al empezar su próximo turno.`; }
    s.resultado = `No lo vio (Percepción ${percepcion} contra Sigilo ${s.sigilo}). ${nota}`;
    await momentoActualizar(id, {estado: 'listo', resultado: 'flasheando', datos: {paraUid: (t && t.duenoUid) || '', victimaId: s.victimaId, pillado: false}});
    if(e.nombre || e.oro) roboHuida(s.ladron.tokenId, s.ladron.nombre, id);
  }
  roboGMDibujar(id);
}
// El cartel de la víctima: «¿Sentiste un movimiento raro?» → su Percepción → la respuesta, sin decir para qué era.
let roboVictima = null;   // {id, victimaId, total, resultado}
function roboMomento(id, d){
  const dt = d.datos || {};
  if(d.estado === 'esperandoGM' && roboSecretos.has(id)){ roboResolver(id, dt.percepcion); return; }
  if(dt.paraUid !== fbUsuario.uid) return;
  if(d.estado === 'tirando' && (!roboVictima || roboVictima.id !== id) && !(roboSecretos.has(id) && soyGM && !tokenEsMioRobo(dt.victimaId))){
    roboVictima = {id, victimaId: dt.victimaId, total: null, resultado: ''};
    roboVictimaDibujar();
  }
  if(d.estado === 'listo' && roboVictima && roboVictima.id === id && !roboVictima.resultado){
    roboVictima.resultado = d.resultado === 'cancelado' ? 'Nada. Debe haber sido el viento.'
      : dt.pillado ? `¡Lo pescaste! ${dt.ladron || 'Alguien'} te estaba metiendo mano en el cinturón.` : 'Mmm… Puede que estés flasheando.';
    roboVictimaDibujar();
  }
}
const tokenEsMioRobo = id => { const t = tokens.get(id); return !!(t && t.duenoUid === fbUsuario.uid); };
function roboVictimaDibujar(){
  const v = roboVictima;
  if(!v){ AvisoCombate.cartel('robo-victima', null); return; }
  const t = tokens.get(v.victimaId), quien = t ? nombreDe(t) : '';
  if(v.resultado){
    AvisoCombate.cartel('robo-victima', {icono: '🤨', titulo: `${quien}: Percepción ${v.total !== null ? v.total : ''}`.trim(), texto: v.resultado,
      botones: [{texto: 'Listo', alClic: () => { roboVictima = null; roboVictimaDibujar(); }}]});
  }else if(v.total !== null){
    AvisoCombate.cartel('robo-victima', {icono: '🤨', titulo: `${quien}: Percepción ${v.total}`, texto: 'A ver…'});
  }else{
    // 🔎 Incierto como toda Percepción (dueño, 2026-11-11): Combatiente.percepcionIncierta.
    AvisoCombate.cartel('robo-victima', {icono: '🤨', titulo: Combatiente.percepcionIncierta(quien, v.id), texto: `${quien}, tirá Percepción.`,
      botones: [{texto: '🎲 Tirar Percepción', alClic: () => roboTirarPercepcion(v.id, v.victimaId, false)}]});
  }
}
// Al empezar su próximo turno (o en el ⟳), el robado se da cuenta: el Aviso al centro para quien lo maneja y la Crónica para el resto.
function roboAvisoNotado(fichaId, robos){
  const t = [...tokens.values()].find(x => x && x.tipo === 'pj' && x.fichaId === fichaId);
  const f = fichasPub.get(fichaId);
  const nombre = t ? nombreDe(t) : ((f && f.nombre) || 'Alguien');
  const texto = FichaMantenimiento.robosTexto(robos);
  momentoAbrir({tipo: 'robo-notado', icono: '🫳', titulo: `${nombre} siente el cinturón más liviano`, resultado: `…le falta: ${robos.join(', ')}.`, estado: 'listo',
    datos: {paraUid: (t && t.duenoUid) || (f && f.duenoUid) || '', aviso: true, boton: 'Entendido', pasos: [{titulo: 'Te robaron', texto}]}});
}
