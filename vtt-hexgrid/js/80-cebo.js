/* 💎 El Cebo (Hunter, dueño, 2026-10-27: «el cazador pone como cebo algo semienterrado que parece de muchísimo valor, con un brillo misterioso que llama
   la atención»; «flor de diámetro 9»; «que el cebo esté tendido durante 3 turnos, igual tiene una tirada de resistencia mental»; «cualquier persona que se
   pare en un hexágono adyacente descubre que es una roca pintada… la levanta y abajo tiene pintado puto el que lee»; «el primer rival que llega y da vuelta
   a la piedra, desaparece la piedra»).
   No es una trampa: se ve. Es un elemento chico (una casilla, dorado) con `trampaNombre: 'Cebo'` y `trampaEstado` = {cebo: {de, dif, radio, mueve, quien}}
   (sin campos nuevos en Firestore), que dura `turnos` (se va solo, como las formas con turnos). Lo resuelve la pantalla del GM:
   · al colocarlo y al empezar el turno de cada rival (turnoDeToken, js/04): los rivales que lo ven, a `radio` casillas o menos, tiran Res.Mt contra la
     Destreza de quien lo puso (`dif`) — desde el 2026-11-10 en el cuadro del duelo, cada uno con su botón; el que pierde camina ya hasta `mueve` casillas hacia el cebo (gratis, sin oportunidad), y lo que pise en el camino
     lo toca (la primera trampa lo frena ahí; las zonas, el momento del arrastre: js/78);
   · el primer rival que queda pegado al cebo lo da vuelta: el Anuncio para todos y el cebo desaparece.
   🔁 Como un Provocar (2026-12-18, dueño: «apenas puse el cebo, los tokens afectados… caminaron hacia el cebo, y no es así como debe funcionar… Cuando le
   toca su turno, si está afectado por el cebo, ellos deben caminar hasta el casillero contiguo, y ahí les debe aparecer una opción de levantar el
   cebo»): perder la tirada lo deja TENTADO (la lista `tentados` del cebo, en su `trampaEstado`; lo escribe la pantalla del GM) y no lo mueve. Al empezar
   su turno (ceboInicioTurno) camina hacia el brillo; pegado, quien lo maneja ve 🪨 «Levantar el cebo» en el primer anillo del token (js/10,
   `ceboLevantable`), y recién al tocarlo se da vuelta (`ceboLevantar`; un jugador se lo pide a la pantalla del GM con el momento `cebo-levantar`, js/16).
   Ya no se da vuelta solo al quedar pegado. */
const CEBO_COLOR = '#E8C547';
const ceboDe = el => { if(!el || el.trampa || !el.trampaEstado) return null; try{ const j = JSON.parse(el.trampaEstado); return j && j.cebo ? j.cebo : null; }catch(e){ return null; } };
const ceboRivalesDe = c => { const tipo = String(c.de || '').split('|')[1] || 'creep'; return x => x && x.fichaId && !x.oculto && (tipo === 'creep' ? x.tipo !== 'creep' : x.tipo === 'creep'); };
// o = {fichaId, nombre, dif, radio, turnos, mueve, alTerminar}: quien lo pone (un creep) elige la casilla, dentro de su Rango y a la vista.
function colocarCebo(o){
  const mio = [...tokens.values()].find(x => x.fichaId === o.fichaId && x.tipo === 'creep');
  if(!mio){ toast(`${o.nombre}: no tiene token en este mapa`); if(o.alTerminar) o.alTerminar(); return; }
  const rr = typeof rangoDeToken === 'function' ? rangoDeToken(mio) : null, rng = Math.max(1, Math.round(num(rr && rr.rng)) || 1);
  const pedir = () => elegirDestino(async h => {
    if(distanciaHex(mio, h) > rng){ toast(`⚠ Esa casilla queda a ${distanciaHex(mio, h)}: el cebo se pone dentro de su Rango (${rng})`); pedir(); return; }
    if(!celdasVisionDe(mio).includes(nbPack(h.col, h.fila))){ toast('⚠ Esa casilla no la ve: el cebo se pone en su campo de visión'); pedir(); return; }
    if(elementoSolidoEn(h.col, h.fila) || [...tokens.values()].some(x => x.col === h.col && x.fila === h.fila)){ toast('Esa casilla no está libre: elegí otra'); pedir(); return; }
    const n = Math.max(1, Math.round(num(o.turnos)) || 3);
    const cebo = {de: `${o.fichaId}|creep`, dif: Math.max(1, Math.round(num(o.dif)) || 1), radio: Math.max(1, Math.round(num(o.radio)) || 4), mueve: Math.max(1, Math.round(num(o.mueve)) || 3), quien: String(mio.nombre || o.nombre || '').slice(0, 40)};
    let id = null;
    try{
      const ref = await coleccionElementos().add({tipo: 'flor', origen: {col: h.col, fila: h.fila}, celdas: [0, 0], rotacion: 0, color: CEBO_COLOR, alfa: 55, solido: false, invisible: false,
        imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true, trampaNombre: 'Cebo', trampaEstado: JSON.stringify({cebo}), turnos: n, venceMant: Math.round(num(mantenimientoNumero)) + n,
        duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp()});
      id = ref.id;
    }catch(err){ console.error('No se pudo poner el cebo:', err); toast('No se pudo poner el cebo — ponelo a mano'); if(o.alTerminar) o.alTerminar(); return; }
    mesaLinea(`💎 Algo brilla, semienterrado, a unos pasos de ${nombreDe(mio)}…`, 'recordatorio');
    try{ await ceboAtraer(id, {...cebo, col: h.col, fila: h.fila}, null); }catch(err){ console.error('El cebo:', err); }
    if(o.alTerminar) o.alTerminar();
  }, `<b>💎 ${esc(o.nombre || 'Cebo')}: elegí dónde dejar el cebo</b> <span>dentro de su Rango (${rng}), en una casilla que vea · Esc o clic derecho cancelan</span>`, true, o.alTerminar || null, {desde: mio, rango: rng, ver: mio, libre: 'token'});   // 🟦 (js/144)
  pedir();
}
// Los rivales que lo ven y están cerca tiran Res.Mt; al que pierde, el cebo lo atrae. `soloId`: solo ese token (el que empieza su turno).
async function ceboAtraer(elId, c, soloId){
  const centro = {col: c.col, fila: c.fila}, esRival = ceboRivalesDe(c);
  const lista = [...tokens.entries()].filter(([id, x]) => (!soloId || id === soloId) && esRival(x) && distanciaHex(x, centro) <= c.radio && distanciaHex(x, centro) > 1
    && !(estadoDe(x) || {}).muerto && celdasVisionDe(x).includes(nbPack(centro.col, centro.fila)));
  for(const [id, x] of lista){
    const quien = nombreDe(x), estados = x.tipo === 'creep' ? ((creepPrivadoDe(x.fichaId) || {}).estados || []) : (((fichasPub.get(String(x.fichaId).split(SEP_INVOCACION)[0]) || {}).resumen || {}).estados || []);
    if(estados.some(e => e && e.activo !== false && (e.inmunidadMental || e.inmuneCC))){ mesaLinea(`💎 ${quien} ni mira el brillo (inmune a lo mental)`, 'recordatorio'); continue; }
    // 🎲 En el cuadro del duelo de siempre (dueño, 2026-11-10, tanda 1 de docs/auditoria-tiradas.md: «las tiradas las hace el usuario involucrado»):
    // quien lo ve tira su Res.Mt con su botón (el GM por un creep o por el ausente) contra el número fijo del cebo (la Destreza de quien lo puso, ya
    // puesta: no se tira). Empate: no se tienta (`empatePierde`).
    const [deRef] = String(c.de || '').split('|');
    const tDe = [...tokens.entries()].find(([, y]) => String(y.fichaId) === deRef && y.tipo === 'creep');
    const k = typeof contiendaDuelo === 'function' ? await contiendaDuelo({yo: {ref: deRef, tipo: 'creep', nombre: c.quien || (tDe ? nombreDe(tDe[1]) : 'El cazador'), uid: tDe ? (tDe[1].duenoUid || '') : ''},
      deTokenId: tDe ? tDe[0] : '', aTokenId: id, esperar: true, pdgCompartido: {total: c.dif, formula: String(c.dif), rolls: [], mod: 0}, hab: {
        nombre: 'Algo brilla…', objetivo: 'enemigo',
        detalle: `${quien} ve algo que brilla, semienterrado: su Res.Mt contra ${c.dif} (fijo; empate: no se tienta). Si no llega, queda tentado: en su turno camina hasta ${c.mueve} casillas hacia el brillo (gratis, sin ataques de oportunidad).`,
        tira: {formula: String(c.dif), etq: 'El brillo'}, contra: [{modo: 'resm', stat: 'resm', etq: 'Res.Mt'}], dano: null, empatePierde: true, efectos: []}}) : {falla: true};
    if(!k.gana){ mesaLinea(`💎 ${quien}: ✋ a mano: Res.Mt contra ${c.dif} (si pierde, en su turno camina hasta ${c.mueve} casillas hacia el brillo)`, 'alerta-roja'); continue; }
    const tiro = k.d && k.d.eva ? num(k.d.eva.total) : '?';
    if(k.gana !== 'atacante'){ mesaLinea(`💎 ${quien}: Res.Mt ${tiro} contra ${c.dif} → no se tienta`, 'recordatorio'); continue; }
    await ceboTentar(elId, id, c);
    mesaLinea(`💎 ${quien}: Res.Mt ${tiro} contra ${c.dif} → queda tentado por el brillo: en su turno va hacia él`, 'recordatorio');
    if(soloId) await ceboCaminar(id, x, centro, c, tiro);   // es su turno: va ya
  }
}
// 🔁 Anotar al tentado en el cebo (la pantalla del GM, que es la dueña del elemento).
async function ceboTentar(elId, tokenId, base){
  const el = elementos.get(elId), c = ceboDe(el) || (base ? (({col, fila, ...r}) => r)(base) : null);
  if(!c) return;
  const tentados = [...new Set([...(Array.isArray(c.tentados) ? c.tentados : []), tokenId])].slice(-20);
  try{ await coleccionElementos().doc(elId).update({trampaEstado: JSON.stringify({cebo: {...c, tentados}})}); }
  catch(err){ console.error('El cebo: no se pudo anotar al tentado', err); }
}
const ceboTentadoEn = (c, id) => !!(c && Array.isArray(c.tentados) && c.tentados.includes(id));
async function ceboCaminar(id, x, centro, c, tiro){
  const quien = nombreDe(x);
  const ocupada = v => elementoSolidoEn(v.col, v.fila) || [...tokens.values()].some(y => y !== x && y.col === v.col && y.fila === v.fila && !y.bajoTierra) || (v.col === centro.col && v.fila === centro.fila);
  const pared = (a, b) => typeof paredCorta === 'function' && paredCorta(a, b);
  const ruta = [{col: x.col, fila: x.fila}];
  let p = ruta[0];
  for(let i = 0; i < c.mueve && distanciaHex(p, centro) > 1; i++){
    const sig = vecinosDeCasilla(p).filter(v => !ocupada(v) && !pared(p, v) && distanciaHex(v, centro) < distanciaHex(p, centro)).sort((a, b) => distanciaHex(a, centro) - distanciaHex(b, centro))[0];
    if(!sig) break;
    p = sig; ruta.push(p);
  }
  const titulo = `${quien} va hacia el brillo`;
  const porQue = tiro === null ? 'Está tentado por el brillo' : `Res.Mt ${tiro} contra ${c.dif}: el brillo lo tienta`;
  if(ruta.length < 2){ momentoAbrir({tipo: 'gancho', icono: '💎', titulo, resultado: `${porQue}, pero no hay por dónde acercarse.`, estado: 'listo'}); return; }
  const tr = typeof trampasEvaluarRuta === 'function' ? trampasEvaluarRuta(id, x, ruta, 0) : null;
  const corte = tr && tr.tipo === 'pisa' ? tr.indice : -1;
  const final = corte > 0 ? ruta.slice(0, corte + 1) : ruta, fin = final[final.length - 1], pasos = final.length - 1;
  try{ await coleccionTokens().doc(id).update({col: fin.col, fila: fin.fila, ruta: firebase.firestore.FieldValue.delete()}); }
  catch(err){ console.error('El cebo: no se pudo mover', err); mesaLinea(`💎 ${quien} se tienta: acercalo ${pasos} casillas al brillo, a mano`, 'alerta-roja'); return; }
  const piso = corte > 0 ? ' En el camino pisa algo: se frena ahí.' : '';
  momentoAbrir({tipo: 'gancho', icono: '💎', titulo, resultado: `${porQue} y camina ${pasos} casillero${pasos === 1 ? '' : 's'} hacia él (gratis, sin ataques de oportunidad).${piso}${!piso && distanciaHex(fin, centro) <= 1 ? ' Quedó pegado: puede levantarlo con 🪨 «Levantar el cebo», en el primer anillo de su token.' : ''}`,
    estado: 'listo', datos: {arrastre: {tokenId: id, celdas: final.map(v => ({col: v.col, fila: v.fila}))}, ...(x.tipo !== 'creep' && x.duenoUid ? {paraUid: x.duenoUid, aviso: true} : {})}});
  mesaLinea(`💎 ${quien} se tienta con el brillo y camina ${pasos} casillero${pasos === 1 ? '' : 's'} hacia él${piso ? ' — pisó algo en el camino' : ''}`, 'recordatorio');
  if(corte > 0 && typeof trampaResolver === 'function'){
    trampaPendiente = {tokenId: id, tipo: 'pisa', id: tr.id, el: tr.el, celda: fin, desde: final[final.length - 2]};
    setTimeout(() => { trampaResolver().catch(err => console.error('El cebo: la trampa', err)); }, 600);
  }
}
// Al empezar el turno de un token (js/04, la pantalla del GM): si es rival de algún cebo y lo ve, tira de nuevo.
// 🐛 (2026-12-22, dueño: «revisar el Cebo») Si el inicio lo aplica el jugador con su «✔ Aplicar», esto corre en SU pantalla: antes no hacía nada y el
// tentado no caminaba (solo si el GM aplicaba por él). Ahora se lo pide a la pantalla del GM (momento `cebo-turno`, js/16). Una vez por turno (`clave`).
const ceboTurnos = new Set();
async function ceboInicioTurno(tokenId, clave){
  if(!soyGM){
    if(ceboAlcanza(tokenId)) await momentoAbrir({tipo: 'cebo-turno', icono: '💎', titulo: `Algo brilla cerca de ${nombreDe(tokens.get(tokenId) || {})}`, estado: 'esperandoGM', datos: {tokenId, clave: String(clave || '')}});
    return;
  }
  if(clave){ const k = `${tokenId}@${clave}`; if(ceboTurnos.has(k)) return; ceboTurnos.add(k); }
  for(const [elId, el] of elementos){
    const c = ceboDe(el);
    if(!c) continue;
    const cc = {...c, col: el.origen.col, fila: el.origen.fila}, centro = {col: cc.col, fila: cc.fila};
    try{
      // Ya tentado: camina hacia el brillo (si no está pegado). Si no: el brillo vuelve a tentar (la tirada, y si pierde, camina ya).
      if(ceboTentadoEn(c, tokenId)){ const x = tokens.get(tokenId); if(x && distanciaHex(x, centro) > 1) await ceboCaminar(tokenId, x, centro, cc, null); else if(x) ceboPegadoAviso(tokenId, x); }
      else await ceboAtraer(elId, cc, tokenId);
    }catch(err){ console.error('El cebo:', err); }
  }
}
// ¿Hay algún cebo que tenga algo que hacerle a este token al empezar su turno? (ya está tentado, o es su rival y está en el alcance)
function ceboAlcanza(tokenId){
  const t = tokens.get(tokenId);
  return !!t && [...elementos.values()].some(el => { const c = ceboDe(el); return !!c && (ceboTentadoEn(c, tokenId) || (ceboRivalesDe(c)(t) && distanciaHex(t, el.origen) <= c.radio)); });
}
async function ceboTurnoDelGM(mid, d){   // la pantalla del GM (js/16): el jugador aplicó el inicio de su turno
  if(!soyGM || ceboRevelados.has('t:' + mid)) return;
  ceboRevelados.add('t:' + mid);
  const dt = d.datos || {};
  try{ momentoActualizar(mid, {estado: 'listo'}); }catch(err){}
  await ceboInicioTurno(dt.tokenId, dt.clave);
}
// Pegado al brillo, en su turno: «🪨 Levantar el cebo» en el primer anillo de su token.
function ceboPegadoAviso(id, x){
  momentoAbrir({tipo: 'gancho', icono: '💎', titulo: `${nombreDe(x)} está al lado del brillo`, estado: 'listo',
    resultado: 'Está pegado al brillo: puede levantarlo con 🪨 «Levantar el cebo», en el primer anillo de su token.',
    datos: x.tipo !== 'creep' && x.duenoUid ? {paraUid: x.duenoUid, aviso: true} : {}});
}
// ¿Hay un cebo pegado a este token que lo pueda levantar? → el id del elemento o ''. Lo usa el anillo del HUD (js/10).
function ceboLevantable(t){
  if(!t || typeof elementos === 'undefined') return '';
  for(const [elId, el] of elementos){
    const c = ceboDe(el);
    if(c && ceboRivalesDe(c)(t) && distanciaHex(t, {col: el.origen.col, fila: el.origen.fila}) <= 1) return elId;
  }
  return '';
}
// 🪨 Levantarlo: la pantalla del GM lo da vuelta; la de un jugador se lo pide (momento `cebo-levantar`, js/16).
async function ceboLevantar(t){
  const elId = ceboLevantable(t), id = idDeToken(t);
  if(!elId){ toast('No hay ningún brillo pegado a este token'); return; }
  if(soyGM){ await ceboDarVuelta(elId, id); return; }
  const m = await momentoAbrir({tipo: 'cebo-levantar', icono: '🪨', titulo: `${nombreDe(t)} levanta el brillo`, estado: 'esperandoGM', datos: {elId, tokenId: id}});
  if(!m) toast('No se pudo avisar al GM: que lo dé vuelta a mano');
}
async function ceboLevantarDelGM(mid, d){   // la pantalla del GM (js/16)
  if(!soyGM || ceboRevelados.has('m:' + mid)) return;
  ceboRevelados.add('m:' + mid);
  const dt = d.datos || {};
  try{ momentoActualizar(mid, {estado: 'listo'}); }catch(err){}
  await ceboDarVuelta(dt.elId, dt.tokenId);
}
const ceboRevelados = new Set();
async function ceboDarVuelta(elId, tokenId){
  const el = elementos.get(elId), x = tokens.get(tokenId);
  if(!ceboDe(el) || ceboRevelados.has(elId)) return;
  ceboRevelados.add(elId);
  const quien = x ? nombreDe(x) : 'Alguien';
  try{ await coleccionElementos().doc(elId).delete(); }catch(err){ console.error('El cebo: no se pudo sacar', err); }
  momentoAbrir({tipo: 'cebo', icono: '🪨', titulo: `${quien} da vuelta el brillo`, estado: 'listo',
    resultado: `Era una roca pintada. ${quien} la levanta y abajo tiene pintado: «puto el que lee».`,
    datos: {veredicto: {tono: 'malo', grande: 'PUTO EL QUE LEE', chico: 'era una roca pintada'}, paraUids: typeof miembros !== 'undefined' ? [...miembros.keys()] : [], aviso: true}});
  mesaLinea(`🪨 ${quien} da vuelta el cebo: era una roca pintada. Abajo dice «puto el que lee».`, 'recordatorio');
}
// El brillo (lo llama `dibujar`, js/05): un destello dorado que late sobre la casilla del cebo.
function ceboDibujar(z){
  let hay = false;
  elementos.forEach(el => {
    if(!ceboDe(el)) return;
    hay = true;
    const p = hexCentro(el.origen.col, el.origen.fila), t = Date.now() / 600, r = HEX * (0.35 + 0.08 * Math.sin(t));
    ctx.save();
    ctx.font = `${Math.round(r * 1.6)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t);
    ctx.fillText('💎', p.x, p.y);
    ctx.restore();
  });
  return hay;
}
