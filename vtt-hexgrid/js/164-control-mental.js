/* 🧠 Control Mental (P476, 2026-12-14, dueño): el Mago que gana el duelo (su Especial contra la Res.Mt del creep) maneja al creep.
   «Al hacer la tirada exitosa de control mental, es como si empezara el turno del controlado»: el creep queda con todos sus No2 y quien lo
   controla lo mueve y usa su Botonera (solo Atacar y sus habilidades, comun/creep-botonera.js con `control`) hasta que se le acaben los No2 o
   toque «🧠 Finalizar control». «El SP que gastes del creep lo paga el que está controlando.» Las defensas y resistencias del creep las sigue
   tirando el GM.
   Cómo: los datos del creep son solo del GM (reglas de Firestore), así que la pantalla del GM hace de puente con un momento `control`
   (cualquier miembro lo lee y lo escribe):
   - datos: {tokenId, creepId, uid y fichaId de quien controla, quien (su nombre), creep (el nombre del creep), copia (el creep en JSON, la
     publica el GM y la mantiene al día), p_<id> (los pedidos de quien controla: {tipo: 'cambios', cambios, quita} o {tipo: 'mover', …})}.
   - estado: 'pidiendo' (recién ganado: el GM le llena los No2 y publica la copia) → 'activo' → 'listo' (terminó).
   En la pantalla de quien controla, la copia entra en `creepsPriv` y todo el código de las Acciones del creep (js/12) funciona como en la del
   GM; modificarCreep (js/09) y moverToken (js/07) pasan por acá: se aplican en la copia y se le piden al GM, que los guarda.
   Limitación conocida: las habilidades de área de un creep controlado las sigue resolviendo la pantalla del GM (el casteo es del creep). */

const controlSesiones = new Map();    // id del momento → {id, estado, ...datos}
const controlPendientes = new Set();  // pedidos de esta pantalla que el GM todavía no guardó
const controlPublicado = new Map();   // (GM) id del momento → la última copia publicada
const controlVisto = new Map();      // (GM) id del momento → cómo estaba el creep en esta pantalla la última vez (para no publicar uno viejo)
const controlAvisadoSinNo2 = new Set();
let controlEscucha = null, controlGmOcupado = new Set();

function controlDeCreep(creepId){
  for(const s of controlSesiones.values()) if(s.estado === 'activo' && s.creepId === creepId) return s;
  return null;
}
// ¿Lo controla esta pantalla? (un jugador; el GM maneja a sus creeps igual que siempre)
function controloCreepYo(creepId){
  if(soyGM || !fbUsuario || !creepId) return false;
  const s = controlDeCreep(creepId);
  return !!(s && s.uid === fbUsuario.uid);
}
// Para el duelo (comun/duelo.js, crear): el ataque que abre quien lo controla lleva `control` (sus tiradas son de él).
function controlUidDeCreep(creepId){ return controloCreepYo(creepId) ? fbUsuario.uid : ''; }

/* ---------- El duelo ganado (js/13, dueloAplicarEfecto) ---------- */
async function controlMentalEmpezar(d, ef){
  const mas = Math.max(0, Math.round(num(ef && (ef.controlNo2Mas || (ef.spec && ef.spec.controlNo2Mas)))));   // el nivel 2: arranca con N No2 de más
  const t = tokens.get(d.defensor.tokenId), ta = d.atacante && d.atacante.tokenId ? tokens.get(d.atacante.tokenId) : null;
  if(!t) return {manual: true, nota: 'el token ya no está en el mapa'};
  if(t.tipo !== 'creep' || !t.fichaId) return {manual: true, nota: `${d.defensor.nombre} queda bajo el Control Mental de ${d.atacante.nombre}: qué hace lo decide la mesa`};
  if(controlDeCreep(t.fichaId)) return {manual: true, nota: `${d.defensor.nombre} ya está controlado`};
  const id = `control-${d.id}`.slice(0, 120);
  try{
    await coleccionMomentos().doc(id).set({tipo: 'control', icono: '🧠', titulo: `${d.atacante.nombre} controla a ${d.defensor.nombre}`.slice(0, 200), estado: 'pidiendo', resuelve: '',
      datos: {tokenId: d.defensor.tokenId, creepId: t.fichaId, uid: String(d.atacante.uid || (ta && ta.duenoUid) || ''), fichaId: String((ta && ta.fichaId) || d.atacante.ref || ''),
        quien: String(d.atacante.nombre || '').slice(0, 40), ...(mas ? {no2Mas: mas} : {}), creep: String(d.defensor.nombre || '').slice(0, 40)},
      creadoPor: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp()});
  }catch(err){
    if(err && err.code === 'permission-denied') return {nota: `🧠 ${d.atacante.nombre} controla a ${d.defensor.nombre}`};   // (otra pantalla ya lo pidió: el momento existe)
    console.error('Control Mental: no se pudo pedir el control', err);
    return {manual: true, nota: 'no se pudo arrancar el control: manejalo a mano'};
  }
  return {nota: `🧠 ${d.atacante.nombre} controla a ${d.defensor.nombre}: empieza su turno con todos sus No2`};
}

/* ---------- Escuchar los controles (todas las pantallas) ---------- */
function controlEscuchar(){
  if(controlEscucha || typeof fbDb === 'undefined' || !fbDb || !fbUsuario || !fbMiembro) return;
  controlEscucha = coleccionMomentos().where('tipo', '==', 'control').onSnapshot(snap => {
    snap.docChanges().forEach(ch => {
      const id = ch.doc.id, d = ch.doc.data() || {};
      const ms = d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now();
      if(ch.type === 'removed' || d.estado === 'listo' || Date.now() - ms > 3 * 3600 * 1000){ controlTerminarLocal(id); return; }
      const antes = controlSesiones.get(id);
      const s = {id, estado: d.estado, ...(d.datos || {})};
      controlSesiones.set(id, s);
      if(soyGM) controlGm(s);
      else if(fbUsuario && s.uid === fbUsuario.uid) controlJugador(s, antes);
    });
    if(typeof hudCerrar === 'function' && seleccion){ try{ pedirDibujo(); }catch(e){} }
  }, err => console.error('Control Mental: no se pudo escuchar', err));
}
setInterval(() => { try{ controlEscuchar(); }catch(e){} }, 2000);

function controlTerminarLocal(id){
  const s = controlSesiones.get(id);
  controlSesiones.delete(id);
  controlPublicado.delete(id);
  controlVisto.delete(id);
  if(!s) return;
  if(!soyGM && fbUsuario && s.uid === fbUsuario.uid){
    const e = creepsPriv.get(s.creepId);
    if(e && e.control) creepsPriv.delete(s.creepId);
    if(typeof ac !== 'undefined' && ac && ac.creepId === s.creepId && typeof cerrarAccionesNuevas === 'function') cerrarAccionesNuevas();
    if(seleccion === s.tokenId){ seleccion = null; if(typeof hudCerrar === 'function') hudCerrar(); }
    if(s.estado === 'activo') toast(`🧠 Terminó el control de ${s.creep || 'el creep'}: vuelve a manejarlo el GM`);
  }
  try{ pedirDibujo(); }catch(e){}
}

/* ---------- La pantalla del GM: el puente ---------- */
const controlGmOtraVez = new Set();
async function controlGm(s){
  if(controlGmOcupado.has(s.id)){ controlGmOtraVez.add(s.id); return; }
  controlGmOcupado.add(s.id);
  try{
    if(s.estado === 'pidiendo'){
      // «Es como si empezara el turno del controlado»: todos sus No2 y sin ataques en el turno.
      let copia = '', n = 0;
      await modificarCreep(s.creepId, sc => { sc.nitros = CreepCalculo.nitrosMax(sc) + Math.max(0, num(s.no2Mas)); Combatiente.ataquesACeroCreep(sc); sc.ataquesTurno = 0; n = sc.nitros; copia = JSON.stringify(sc); return {}; });
      await coleccionMomentos().doc(s.id).update({estado: 'activo', 'datos.copia': copia});
      controlPublicado.set(s.id, copia);
      { const sc = creepPrivadoDe(s.creepId); controlVisto.set(s.id, sc ? JSON.stringify(sc) : ''); }   // (todavía sin el cambio: no se publica)
      mesaLinea(`🧠 ${s.quien} controla a ${s.creep}: empieza su turno con ${fmt(n)} No2`, 'recordatorio');
      return;
    }
    if(s.estado !== 'activo') return;
    const claves = Object.keys(s).filter(k => /^p_/.test(k)).sort();
    for(const k of claves){
      // Lo toma una sola pantalla del GM: el pedido se borra en una transacción y se aplica después.
      let txt = null;
      await fbDb.runTransaction(async tx => {
        const ref = coleccionMomentos().doc(s.id), doc = await tx.get(ref);
        const v = doc.exists && doc.data().datos ? doc.data().datos[k] : undefined;
        if(v === undefined){ txt = null; return; }
        txt = v;
        tx.update(ref, {['datos.' + k]: firebase.firestore.FieldValue.delete()});
      });
      if(!txt) continue;
      let p = null;
      try{ p = JSON.parse(txt); }catch(e){ continue; }
      if(p.tipo === 'cambios') await modificarCreep(s.creepId, sc => {
        Object.entries(p.cambios || {}).forEach(([c, v]) => { sc[c] = v; });
        (p.quita || []).forEach(c => { delete sc[c]; });
        return {};
      }).catch(err => console.error('Control Mental: no se pudo guardar el creep', err));
      else if(p.tipo === 'mover' && tokens.has(s.tokenId)) await moverToken(s.tokenId, num(p.col), num(p.fila), Array.isArray(p.celdas) ? p.celdas : null, num(p.levita))
        .catch(err => console.error('Control Mental: no se pudo mover', err));
    }
  }catch(err){ console.error('Control Mental (GM):', err); }
  finally{
    controlGmOcupado.delete(s.id);
    if(controlGmOtraVez.delete(s.id) && controlSesiones.has(s.id)) controlGm(controlSesiones.get(s.id));   // (llegó otro pedido mientras tanto)
  }
}
// La copia al día (también lo que le pasa al creep por otro lado: un golpe, un estado).
function controlGmPublicar(id){
  const s = controlSesiones.get(id);
  if(!s || s.estado !== 'activo' || !soyGM) return;
  const sc = creepPrivadoDe(s.creepId);
  if(!sc) return;
  const copia = JSON.stringify(sc);
  // Solo cuando el creep cambió en esta pantalla (lo que llega de Firebase): justo después de guardar, lo de acá todavía es lo de antes.
  if(controlVisto.get(id) === copia) return;
  controlVisto.set(id, copia);
  if(controlPublicado.get(id) === copia) return;
  controlPublicado.set(id, copia);
  coleccionMomentos().doc(id).update({'datos.copia': copia}).catch(err => console.error('Control Mental: no se pudo publicar la copia', err));
}
setInterval(() => { if(typeof soyGM !== 'undefined' && soyGM) controlSesiones.forEach((s, id) => controlGmPublicar(id)); }, 1500);

/* ---------- La pantalla de quien controla ---------- */
function controlJugador(s, antes){
  if(s.estado !== 'activo' || !s.copia) return;
  // Los pedidos que el GM ya guardó (ya no están en el momento).
  [...controlPendientes].forEach(k => { if(!(k in s)) controlPendientes.delete(k); });
  const primera = !creepsPriv.has(s.creepId) || !(antes && antes.estado === 'activo');
  if(controlPendientes.size && !primera) return;   // (la copia del GM todavía no trae lo último de esta pantalla)
  let sc = null;
  try{ sc = CreepCalculo.normalizar(JSON.parse(s.copia)); }catch(e){ return; }
  sc._controlMental = true;   // (solo en esta pantalla: los SP de sus habilidades no se le piden al creep, comun/creep-acciones.js)
  creepsPriv.set(s.creepId, {sc, cortar(){}, control: true});
  if(primera){
    toast(`🧠 Controlás a ${s.creep}: tiene ${fmt(num(sc.nitros))} No2. Movelo arrastrando su token y usá su Botonera (B).`);
    if(typeof abrirAccionesNuevas === 'function') setTimeout(() => { if(controloCreepYo(s.creepId)) abrirAccionesNuevas(s.creepId); }, 300);
  }else if(typeof ac !== 'undefined' && ac && ac.creepId === s.creepId && !ac.host.hidden) acDibujar();
  try{ pedirDibujo(); }catch(e){}
}
async function controlPedir(s, pedido){
  const pid = 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  controlPendientes.add(pid);
  try{ await coleccionMomentos().doc(s.id).update({['datos.' + pid]: JSON.stringify(pedido)}); }
  catch(err){ controlPendientes.delete(pid); throw err; }
}
// modificarCreep (js/09) del creep que controla esta pantalla: se aplica en la copia y se le pide al GM. Los SP que gaste los paga quien controla.
async function controlModificar(creepId, cambiar){
  const s = controlDeCreep(creepId), e = creepsPriv.get(creepId);
  if(!s || !e || !e.sc) throw new Error('El creep que controlás todavía no llegó: probá de nuevo en un momento');
  const antes = CreepCalculo.normalizar(structuredClone(e.sc));
  const sc = CreepCalculo.normalizar(structuredClone(e.sc));
  // Los SP salen de quien controla, no del creep: durante el cambio el creep «tiene» de sobra (así nada se corta por falta de SP) y lo que bajó lo paga él.
  const SOBRA = 9999;
  sc.sp = SOBRA;
  const resultado = cambiar(sc);
  const spD = num(CreepCalculo.spActual(sc));
  let paga = spD < SOBRA ? SOBRA - spD : 0;
  if(paga > 1000){   // algo le recortó los SP a su máximo (no es un costo): se mira lo mismo con los SP de verdad
    const otra = CreepCalculo.normalizar(structuredClone(e.sc));
    try{ cambiar(otra); }catch(err){}
    paga = Math.max(0, num(CreepCalculo.spActual(antes)) - num(CreepCalculo.spActual(otra)));
  }
  delete sc._controlMental; delete antes._controlMental;
  if(spD > SOBRA) sc.sp = num(CreepCalculo.spActual(antes)) + (spD - SOBRA);   // (si algo le devolvió SP al creep, eso sí le queda)
  else if('sp' in antes) sc.sp = antes.sp; else delete sc.sp;
  const cambios = {}, quita = [];
  new Set([...Object.keys(antes), ...Object.keys(sc)]).forEach(k => {
    if(!(k in sc)){ quita.push(k); return; }
    if(JSON.stringify(antes[k]) !== JSON.stringify(sc[k])) cambios[k] = sc[k];
  });
  e.sc = sc;
  if(Object.keys(cambios).length || quita.length) await controlPedir(s, {tipo: 'cambios', cambios, quita});
  if(paga > 0) controlPagarSp(s, paga);
  if(typeof ac !== 'undefined' && ac && ac.creepId === creepId && !ac.host.hidden) setTimeout(() => { try{ acDibujar(); }catch(err){} }, 0);
  controlRevisarNo2(s, sc);
  return resultado;
}
async function controlPagarSp(s, n){
  try{
    await editarPersonajeMapa(s.fichaId, S => { FichaAcciones.gastarSp(S, n, null, `Control Mental: ${s.creep}`); return true; });
    mesaLinea(`🧠 ${s.quien} paga ${fmt(n)} SP por lo que usó ${s.creep}`, 'recordatorio');
  }catch(err){ console.error('Control Mental: no se pudo cobrar el SP', err); toast(`🧠 No se pudo cobrarte ${fmt(n)} SP: descontalos a mano`); }
}
// moverToken (js/07) del creep que controla esta pantalla: se ve ya y lo guarda la pantalla del GM.
async function controlMover(id, col, fila, celdas, levita){
  const s = controlDeCreep((tokens.get(id) || {}).fichaId);
  if(!s){ toast('🧠 Ya no lo controlás'); return; }
  const t = tokens.get(id);
  if(celdas && celdas.length > 1 && typeof caminataEmpezar === 'function') try{ caminataEmpezar(id, celdas); }catch(e){}
  t.col = col; t.fila = fila;
  try{ pedirDibujo(); }catch(e){}
  await controlPedir(s, {tipo: 'mover', col, fila, levita: num(levita), celdas: (celdas || []).slice(-60).map(c => ({col: c.col, fila: c.fila}))});
}
// «Vas a poder controlarlo hasta que se le acaben los nitros»: sin No2, el aviso con «Finalizar control» (avisa y deja seguir).
function controlRevisarNo2(s, sc){
  if(num(sc.nitros) > 0 || controlAvisadoSinNo2.has(s.id)) return;
  controlAvisadoSinNo2.add(s.id);
  setTimeout(async () => {
    if(!controloCreepYo(s.creepId)) return;
    const ok = await Confirmar.preguntar(`${s.creep} se quedó sin No2. ¿Terminás el control?`, {titulo: 'Control Mental', icono: '🧠', si: '🧠 Finalizar control', no: 'Todavía no'});
    if(ok) controlFinalizar(s.creepId);
  }, 1500);
}
async function controlFinalizar(creepId){
  const s = controlDeCreep(creepId);
  if(!s) return;
  try{
    await coleccionMomentos().doc(s.id).update({estado: 'listo', resultado: `${s.quien} soltó a ${s.creep}`});
    mesaLinea(`🧠 ${s.quien} termina el control de ${s.creep}`, 'recordatorio');
  }catch(err){ console.error('Control Mental: no se pudo terminar', err); toast('No se pudo terminar el control — mirá la consola'); }
}

/* ---------- 🧠 El haz del control (dueño, 2026-12-14: «mientras un personaje está controlando a otro, quiero que haya un haz de luz celeste-violáceo
   que una los dos tokens… con algunas partículas que revoloteen alrededor») ----------
   Lo dibuja cada pantalla, desde js/05 (encima de los tokens), mientras dure un control activo y esta pantalla vea los DOS tokens. Con «reducir
   movimiento», el haz quieto y sin partículas. */
function controlHazTokens(s){
  if(!tokens.has(s.tokenId) || !s.fichaId) return null;
  for(const [id, t] of tokens) if(t && t.fichaId === s.fichaId) return [id, s.tokenId];   // [quien controla, el creep] (ids de token)
  return null;
}
function controlHazDibujar(z){
  if(!controlSesiones.size) return false;
  let hubo = false;
  const dibujados = new Set((typeof disposicion !== 'undefined' && disposicion || []).map(d => d.id));
  const poco = (() => { try{ return typeof menosAnimaciones === 'function' && menosAnimaciones(); }catch(e){ return false; } })();
  const ahora = performance.now() / 1000;
  for(const s of controlSesiones.values()){
    if(s.estado !== 'activo') continue;
    const par = controlHazTokens(s);
    if(!par || !dibujados.has(par[0]) || !dibujados.has(par[1])) continue;
    const pa = visibles.get(par[0]), pb = visibles.get(par[1]);
    if(!pa || !pb) continue;
    const dx = pb.x - pa.x, dy = pb.y - pa.y, largo = Math.hypot(dx, dy);
    if(largo < 1) continue;
    hubo = true;
    const ux = dx / largo, uy = dy / largo, nx = -uy, ny = ux, borde = Math.min(HEX * 0.55, largo / 3);
    const a = {x: pa.x + ux * borde, y: pa.y + uy * borde}, b = {x: pb.x - ux * borde, y: pb.y - uy * borde};
    const late = poco ? 1 : 0.8 + 0.2 * Math.sin(ahora * 3.1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const grad = (al1, al2) => { const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      g.addColorStop(0, `rgba(90,210,255,${al1})`); g.addColorStop(0.5, `rgba(150,140,255,${al2})`); g.addColorStop(1, `rgba(190,100,255,${al1})`); return g; };
    // El haz no va recto (dueño, 2026-12-14: «que tenga algún tipo de ondulación»): una curva que serpentea entre los dos, quieta en las puntas.
    // Con «reducir movimiento», la misma curva quieta.
    const T = poco ? 0 : ahora, ondas = Math.max(1, Math.round(largo / (HEX * 3.6))) * 2 * Math.PI;
    const desv = u => Math.sin(Math.PI * u) * HEX * (0.42 * Math.sin(u * ondas - T * 1.6) + 0.05 * Math.sin(u * ondas * 0.5 + T * 1.1));
    const pasos = Math.max(24, Math.round(largo / (HEX * 0.08)));
    const trazo = (extra) => {
      ctx.beginPath();
      for(let i = 0; i <= pasos; i++){
        const u = i / pasos, o = desv(u) + (extra ? extra(u) : 0);
        const x = a.x + (b.x - a.x) * u + nx * o, y = a.y + (b.y - a.y) * u + ny * o;
        if(i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    };
    ctx.lineJoin = 'round';
    // 1) El resplandor ancho y el núcleo.
    ctx.strokeStyle = grad((0.22 * late).toFixed(3), (0.28 * late).toFixed(3)); ctx.lineWidth = HEX * 0.6; trazo();
    ctx.strokeStyle = grad((0.45 * late).toFixed(3), (0.55 * late).toFixed(3)); ctx.lineWidth = HEX * 0.22; trazo();
    ctx.strokeStyle = `rgba(235,240,255,${(0.75 * late).toFixed(3)})`; ctx.lineWidth = Math.max(2 / z, HEX * 0.05); trazo();
    // 2) Dos hebras que se enroscan alrededor del núcleo (quietas con «reducir movimiento»).
    if(!poco){
      [[0, 'rgba(110,220,255,0.55)'], [Math.PI, 'rgba(200,120,255,0.55)']].forEach(([fase, color]) => {
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5 / z, HEX * 0.03);
        trazo(u => Math.sin(u * largo / (HEX * 0.7) - ahora * 3 + fase) * HEX * 0.12 * Math.sin(Math.PI * u));
      });
    }
    // 3) El brillo en las dos puntas.
    [[a, '90,210,255'], [b, '190,100,255']].forEach(([p, rgb]) => {
      const r = HEX * 0.3 * (poco ? 1 : 0.9 + 0.15 * Math.sin(ahora * 4.3));
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(240,245,255,${(0.6 * late).toFixed(3)})`); g.addColorStop(0.4, `rgba(${rgb},${(0.4 * late).toFixed(3)})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 2 * Math.PI); ctx.fill();
    });
    // 4) Las partículas que revolotean a lo largo del haz.
    if(!poco){
      const cant = Math.min(40, 10 + Math.round(largo / (HEX * 0.4)));
      for(let k = 0; k < cant; k++){
        const sem = (k * 0.6180339887) % 1, vel = 0.12 + 0.1 * ((k * 0.37) % 1), dir = k % 3 === 0 ? -1 : 1;
        const u = ((sem + dir * ahora * vel) % 1 + 1) % 1;
        const vuelo = Math.sin(ahora * (2 + (k % 5) * 0.6) + k * 1.7) * HEX * (0.18 + 0.32 * ((k * 0.53) % 1));
        const sube = Math.cos(ahora * (1.5 + (k % 4) * 0.5) + k) * HEX * 0.05;
        const x = a.x + (b.x - a.x) * u + nx * (vuelo + desv(u)) + ux * sube, y = a.y + (b.y - a.y) * u + ny * (vuelo + desv(u)) + uy * sube;
        const brillo = (0.45 + 0.55 * Math.abs(Math.sin(ahora * 3 + k * 2.3))) * Math.sin(Math.PI * u);
        const rgb = k % 2 ? '120,225,255' : '205,140,255', r = Math.max(1.2 / z, HEX * (0.03 + 0.025 * ((k * 0.71) % 1)));
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
        g.addColorStop(0, `rgba(255,255,255,${(0.9 * brillo).toFixed(3)})`); g.addColorStop(0.35, `rgba(${rgb},${(0.7 * brillo).toFixed(3)})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 2 * Math.PI); ctx.fill();
      }
    }
    ctx.restore();
  }
  return hubo && !poco;
}
