// js/08-mover-trampas-y-zonas.js — tramo 8 de 14 del script de mapa.html (paso 5, nivel A: mismo código, en el mismo orden): mover gastando No2, deshacer, detección, trampas ocultas, terreno incendiado, motor de zonas.
/* ---------- Mover gastando Nitros ---------- */

// Llama la atención sobre el cartel del movimiento sin confirmar.
function resaltarRutaConfirmar(){
  const caja = $('#ruta-confirmar');
  if(caja.hidden) return;
  caja.classList.remove('atencion');
  void caja.offsetWidth;  // reinicia la animación
  caja.classList.add('atencion');
  $('#ruta-no').focus();
}

function mostrarConfirmacionRuta(){
  const p = rutaPendiente;
  if(!p) return;
  const costo = p.costo !== undefined ? p.costo : p.pasos * p.porCasillero;   // con el terreno lento, paso por paso
  const exceso = costo - Math.max(0, p.disponibles);
  // Sin No2 suficientes el movimiento NO se hace (no hay No2 negativos; para moverse igual está 🦶 Mover libre): el cartel lo dice
  // claro en vez de invitar a confirmar (2026-09-24).
  $('#ruta-texto').textContent = exceso > 0
    ? `Mover ${p.pasos} casillero${p.pasos === 1 ? '' : 's'} cuesta ${fmt(costo)} No2 y tenés ${fmt(Math.max(0, p.disponibles))} · ⚠ te faltan ${fmt(exceso)}: no se puede hacer · clic afuera lo cancela (para moverte igual, usá Mover libre 🦶)`
    : `Mover ${p.pasos} casillero${p.pasos === 1 ? '' : 's'} · −${fmt(costo)} No2 (te quedan ${fmt(p.disponibles - costo)})` +
      (p.porCasillero !== 1 ? ` · ${fmt(p.porCasillero)} por casillero` : '') + (costo > p.pasos * p.porCasillero + Math.floor(p.pasos / 2) * num(p.ext) ? ' · salir de la arena cuesta más' : '') +
      (num(p.ext) > 0 ? ` · Extenuado: +${fmt(num(p.ext))} cada 2 casilleros` : '') +
      (p.gratis > 0 ? ` · ${p.gratis} gratis` : '') + (p.sprint > 0 ? ` · ${p.sprint} con Sprint` : '') + (p.lento ? ' · Lento: el primero cuesta el doble' : '') +
      ' · clic afuera para confirmar';
  $('#ruta-confirmar').classList.toggle('excede', exceso > 0);
  $('#ruta-confirmar').hidden = false;
  document.body.classList.add('con-ruta');
}

function cancelarRuta(){
  rutaPendiente = null;
  trampaPendiente = null;
  oportunidadPendiente = null;   // js/17
  $('#ruta-confirmar').hidden = true;
  document.body.classList.remove('con-ruta');
  pedirDibujo();
}

// Descuenta los Nitros en la ficha (parte "general" + resumen), igual que
// cambiarVidaPj con la vida. Puede quedar en negativo (moverse de más se
// permite, avisando). Devuelve los que quedan.
async function gastarNitros(fichaId, costo){
  if(String(fichaId).includes(SEP_INVOCACION)) return gastarNitrosInv(fichaId, costo);   // una invocación: sus propios No2
  const base = fbDb.doc(fbRutaCampana(`fichas/${fichaId}`));
  const parteRef = base.collection('partes').doc('general');
  const ts = firebase.firestore.FieldValue.serverTimestamp();
  return fbDb.runTransaction(async tx => {
    const [parte, ficha] = await Promise.all([tx.get(parteRef), tx.get(base)]);
    if(!parte.exists || !ficha.exists) throw new Error('La ficha todavía no se guardó en la mesa');
    const datos = JSON.parse(parte.data().json || '{}');
    const r = ficha.data().resumen || {};
    const actual = datos.nitros === null || datos.nitros === undefined ? num(r.nitros) : num(datos.nitros);
    datos.nitros = actual - costo;
    if(iniciativa.orden.length) datos.movidoPaso = iniciativa.paso;   // Meditar (pies, 2026-10-06): se movió en este paso del orden de turnos
    tx.set(parteRef, {json: JSON.stringify(datos), actualizado: ts});
    tx.update(base, {'resumen.nitros': datos.nitros, actualizado: ts});
    return datos.nitros;
  });
}

// Lo mismo sobre una invocación (parte «invocaciones» de la ficha de su dueño + su resumen), 2026-10-04.
async function gastarNitrosInv(fichaIdInv, costo){
  const [fichaId, invId] = String(fichaIdInv).split(SEP_INVOCACION);
  const base = fbDb.doc(fbRutaCampana(`fichas/${fichaId}`));
  const parteRef = base.collection('partes').doc('invocaciones');
  const ts = firebase.firestore.FieldValue.serverTimestamp();
  return fbDb.runTransaction(async tx => {
    const [parte, ficha] = await Promise.all([tx.get(parteRef), tx.get(base)]);
    if(!parte.exists || !ficha.exists) throw new Error('La ficha todavía no se guardó en la mesa');
    const datos = JSON.parse(parte.data().json || '{}');
    const inv = (datos.invocaciones || []).find(i => i && i.id === invId);
    if(!inv) throw new Error('La invocación ya no existe');
    inv.nitros = num(inv.nitros) - costo;
    const rs = ficha.data().resumen || {};
    tx.set(parteRef, {json: JSON.stringify(datos), actualizado: ts});
    tx.update(base, {actualizado: ts, 'resumen.invocaciones': (rs.invocaciones || []).map(i => i.id === invId ? {...i, nitros: inv.nitros} : i)});
    return inv.nitros;
  });
}

// Lo mismo sobre la parte privada del creep (lo hace el GM).
function gastarNitrosCreep(creepId, costo){
  return modificarCreep(creepId, sc => {
    sc.nitros = num(sc.nitros) - costo;
    return sc.nitros;
  });
}

/* ---------- Deshacer (Ctrl+Z), encadenado (2026-09-25, pedido del dueño) ----------
   (2026-12-17) También lo dibujado con el lápiz que queda (permanente o pared): Ctrl+Z lo borra (`tipo: 'trazo'`, js/07 guardarTrazo).
   Se anota cada movimiento (casilleros con No2, mover libre), cada giro del token propio y cada cambio de HP, SP o No2 hecho
   desde el token. Ctrl+Z los va deshaciendo de a uno, del más nuevo al más viejo: un movimiento vuelve a su lugar y orientación
   (devuelve los No2 que costó y vuelve a tapar la niebla que descubrió) y un cambio de HP, SP o No2 vuelve al valor de antes.
   Límite: los últimos DESHACER_MAX pasos de ESTA pantalla, y solo dentro del mismo turno — tras un Mantenimiento se pierde la
   pila (los No2 ya se recargaron y el resto cambió). No se recupera nada que haya hecho otro (un daño de trampa, un estado). */
const DESHACER_MAX = 30;
const deshacerPila = [];

function deshacerRegistrar(e){
  deshacerPila.push({...e, mant: mantenimientoNumero});
  if(deshacerPila.length > DESHACER_MAX) deshacerPila.shift();
}

// Cambio de HP, SP o No2 desde el token: se anota el valor de ANTES para poder volver a él.
function vitalActual(t, clave){
  const d = hudDatos(t);
  const v = clave === 'hp' ? d.hp : clave === 'sp' ? d.sp : d.no2;
  return v === null || v === undefined ? null : num(v);
}
function vitalRegistrar(id, clave, antes){
  if(antes === null || antes === undefined) return;
  deshacerRegistrar({tipo: 'vital', id, clave, antes});
}
async function deshacerVital(u){
  const t = tokens.get(u.id);
  if(!t || !puedoEditarVital(t)) return;
  const ahora = vitalActual(t, u.clave);
  const txt = String(u.antes);
  const nombre = u.clave === 'hp' ? 'HP' : u.clave === 'sp' ? 'SP' : 'No2';
  try{
    if(u.clave === 'hp' && TokensAuto.sueltoVida(t)) await cambiarVidaSuelto(t, txt);   // 📦 un token suelto con vida (js/10)
    else if(u.clave === 'no2') await cambiarNitros(t, txt);
    else if(t.tipo === 'creep') await cambiarVidaCreep(t.fichaId, txt, u.clave);
    else await cambiarVidaPj(t, u.clave, txt);
    vitalAvisar(t, {clave: u.clave, antes: ahora, despues: u.antes});   // 🎚 el GM que se arrepiente: su jugador también lo ve (js/186)
    pedirDibujo();
    toast(`Deshecho: ${nombre} vuelve a ${fmt(u.antes)}`);
  }catch(err){
    console.error('No se pudo deshacer:', err);
    toast(esCuotaAgotada(err) ? CUOTA_AGOTADA_TXT : err.code === 'permission-denied' ? 'No podés deshacer eso' : 'No se pudo deshacer');
  }
}

async function deshacerUltimoMovimiento(){
  if(!deshacerPila.length){ toast('No hay nada para deshacer'); return; }
  if(rutaPendiente) return;   // hay un movimiento marcado sin confirmar: primero eso
  // ✏ Lo dibujado con el lápiz (2026-12-17, dueño: «que ctrl+z elimine elementos creados con el lápiz»): el dibujo que queda (permanente o pared)
  // se borra; vale aunque haya pasado el turno (un dibujo no depende del Mantenimiento). Si ya lo habían borrado, sigue con el anterior.
  if(deshacerPila[deshacerPila.length - 1].tipo === 'trazo'){
    const u = deshacerPila.pop();
    try{
      const ref = fbDb.doc(u.ruta), snap = await ref.get();
      if(!snap.exists){ if(deshacerPila.length) return deshacerUltimoMovimiento(); toast('No hay nada para deshacer'); return; }
      await ref.delete();
      if(trazoSeleccionado && u.ruta.endsWith('/' + trazoSeleccionado)) trazoSeleccionado = null;
      pedirDibujo();
      toast(`Deshecho: se borró ${u.pared ? 'la pared' : 'el dibujo'}${deshacerPila.length ? ` · quedan ${deshacerPila.length} para deshacer` : ''}`);
    }catch(err){
      console.error('No se pudo deshacer el dibujo:', err);
      toast(err.code === 'permission-denied' ? 'No podés borrar ese dibujo' : 'No se pudo deshacer');
    }
    return;
  }
  if(deshacerPila[deshacerPila.length - 1].mant !== mantenimientoNumero){ deshacerPila.length = 0; toast('Ya pasó el turno: no se puede deshacer'); return; }
  const u = deshacerPila.pop();
  if(u.tipo === 'vital'){ await deshacerVital(u); return; }
  if(u.tipo === 'townPortal'){ if(typeof townPortalDeshacer === 'function') await townPortalDeshacer(u); return; }   // 🌀 vuelve del portal (js/84)
  const t = tokens.get(u.id);
  if(!t) return;
  try{
    if(u.costo > 0){
      if(u.esCreep) await gastarNitrosCreep(u.fichaId, -u.costo);
      else await gastarNitros(u.fichaId, -u.costo);
    }
    if(u.pasosGratis > 0) pasosGratisUsar(u.id, -u.pasosGratis);   // los pasos gratis de este turno vuelven
    if(u.primerMov) marcarMovido(u.id, false);   // era su primer movimiento del turno: vuelve a no haberse movido (Lento, Pasos de baile)
    const doc = coleccionTokens().doc(u.id);
    if(u.tipo === 'giro'){
      t.rotacion = u.rotacion;
      await doc.update({rotacion: u.rotacion});
      if(u.gratis) giroLibre.add(u.id);   // el giro gratis de después de moverse vuelve a estar disponible
    }else{
      t.col = u.col; t.fila = u.fila; t.rutaJson = '[]';
      if(u.rotacion !== undefined) t.rotacion = u.rotacion;
      estelas.delete(u.id);
      giroLibre.delete(u.id);
      await doc.update({col: u.col, fila: u.fila, ...(u.rotacion !== undefined ? {rotacion: u.rotacion} : {}), ruta: firebase.firestore.FieldValue.delete()});
    }
    nieblaDeshacer(u.seq0, u.pend0);
    renderPanel();
    pedirDibujo();
    toast(`Deshecho${u.costo > 0 ? ` · +${fmt(u.costo)} No2` : ''}${deshacerPila.length ? ` · quedan ${deshacerPila.length} para deshacer` : ''}`);
  }catch(err){
    console.error('No se pudo deshacer:', err);
    toast(err.code === 'permission-denied' ? 'No podés deshacer eso' : 'No se pudo deshacer');
  }
}

// Vuelve a tapar lo que se descubrió después de seq0 (lo que ese paso destapó):
// lo que todavía estaba por guardarse se descarta y lo ya guardado se saca de
// las celdas descubiertas del mapa.
function nieblaDeshacer(seq0, pend0){
  if(!nieblaActiva) return;
  [...nieblaPendientes].forEach(k => { if(!pend0 || !pend0.has(k)) nieblaPendientes.delete(k); });
  const sacar = new Set();
  nieblaLog.filter(l => l.seq > seq0).forEach(l => l.celdas.forEach(k => sacar.add(k)));
  while(nieblaLog.length && nieblaLog[nieblaLog.length - 1].seq > seq0) nieblaLog.pop();
  nieblaFirma = '';
  if(!sacar.size) return;
  sacar.forEach(k => nieblaDescubierta.delete(k));
  fbDb.doc(fbRutaCampana(rutaMapaEstado('niebla'))).set({descubiertas: firebase.firestore.FieldValue.arrayRemove(...sacar)}, {merge: true})
    .catch(err => console.error('No se pudo volver a tapar la niebla:', err));
}

/* ---------- Detección inmediata al caminar (escenario 2) ----------
   Quien camina (sin estar en sigilo) y en algún casillero de su ruta deja a un rival en sigilo
   dentro de su CONO (detección inmediata, cono azul): el movimiento se corta ahí. Al quedar
   detectado, el que estaba oculto pierde el sigilo solo (lo hace su dueño o el GM, ver
   sigiloRevisar) y su token aparece para todos. No hay tirada: se ve de manera directa. La
   zona de alerta no interrumpe a quien camina. Igual para personajes y creeps. */

/* ---------- Trampas ocultas ----------
   Un elemento con `trampa` es una trampa: solo la ven su dueño y el GM hasta que se dispara.
   La dispara un rival del dueño (los creeps si la puso un jugador; los personajes si la puso el
   GM) que pise cualquiera de sus casillas en la ruta: el movimiento se corta ahí, la trampa
   queda marcada como disparada (visible para todos) y se avisa en rojo en la Mesa. Quien tiene
   la pasiva Percepción aumentada, además, se detiene al quedar justo al lado de una que todavía no ve
   (2026-10-02, P145): «Algo está fuera de lugar… tirá Percepción» — sin decir qué es. Si gana contra la
   dificultad de la trampa (`trampaDetectar`, 6 si no tiene), la descubre y la ve todo su equipo
   (`descubierta`); si pierde, sigue libre: pisarla la detona y pasar por OTRO casillero al lado
   vuelve a pedir la tirada (una vez por casillero). */
let trampaPendiente = null;   // {tokenId, tipo: 'pisa' | 'cerca', id, el, celda, desde (la casilla anterior: hacia dónde caminaba)}
const trampasAvisadas = new Set();   // 'token:trampa:casillero' que ya pidieron la tirada

/* Quién dispara una trampa — DESDE EL 2026-11-03 (dueño): solo los rivales de quien la puso, mecánica o mágica; el área sigue alcanzando a todos.
   Lo de abajo es el criterio anterior (2026-10-19; reemplazaba al del 2026-09-25, «los aliados nunca»):
   · una MECÁNICA (un mecanismo que se construye con las manos) la dispara **cualquiera que la pise**: rivales, aliados y quien la puso;
   · una MÁGICA (`magica` en su trampaEstado), **solo los rivales** de quien la puso.
   El efecto alcanza a **todos los que estén en su área**, en las dos (`trampaAfectados`; el «fuego amigo» ya no es una opción de cada trampa).
   Los aliados ven las trampas de su equipo (`trampaDeMiBando`). `trampaEsRival` sigue siendo «¿es de un rival?»: lo usan los portales (solo
   los aliados los usan), desarmar (solo las de los rivales) y la Percepción (no se «descubre» una trampa del propio equipo). */
function trampaEsMagica(el){
  try{ return !!(el && (JSON.parse(el.trampaEstado || '{}') || {}).magica); }catch(e){ return false; }
}
function trampaEsRival(t, el){
  return trampaEsDelGM(el) ? t.tipo === 'pj' : t.tipo === 'creep';   // (js/07: manda quién la puso)
}
function trampaDispara(t, el){
  // (dueño, 2026-11-03: «las trampas solo las triggerean los rivales; los efectos de área sí tienen friendly fire»): mecánica o mágica, solo la
  // dispara un rival de quien la puso; ya disparada, su efecto alcanza a todos los del área (trampaAfectados), aliados incluidos.
  return trampaEsRival(t, el);
}
function tokenPercepcionAumentada(t){
  const v = vinculo(t), r = v && v.resumen;
  return t.tipo === 'pj' && !!(r && r.percepcionAumentada);
}
// Pisada atenta (2026-10-04, pies): la misma tirada de «algo está fuera de lugar», pero solo contra trampas (y con la Percepción normal).
function tokenPisadaAtenta(t){
  if(t.tipo === 'creep'){ const sc = creepPrivadoDe(t.fichaId); return !!sc && num(CreepCalculo.modTotal(sc, 'pisadaatenta')) > 0; }
  const ri = resumenDeInv(t);
  if(ri) return !!ri.pisadaAtenta;
  const v = vinculo(t), r = v && v.resumen;
  return t.tipo === 'pj' && !!(r && r.pisadaAtenta);
}
function vecinosDeCasilla(c){
  const c0 = hexACubo(c);
  return VECINO_LADO.map(([dq, dr]) => ({col: cuboACol(c0.q + dq, c0.r + dr), fila: cuboAFila(c0.q + dq, c0.r + dr)}));
}
/* 🎯 Qué la dispara (2026-11-10, prueba del dueño: «vamos a probar mitad y mitad»): una trampa de área con `dc` en su trampaEstado solo se
   dispara al pisar su casilla del centro (pasar por las otras no la activa ni la delata); ya disparada, el efecto alcanza a toda el área
   igual. Sin `dc` (o de una sola casilla): cualquiera de sus casillas, como siempre (regla del 2026-11-09). */
function trampaDisparoCentro(el){
  try{ return !!(el && (JSON.parse(el.trampaEstado || '{}') || {}).dc); }catch(e){ return false; }
}
function trampaCeldasDisparo(el){
  const cs = celdasDeElemento(el);
  const marcadas = cs.length > 1 && typeof trampaCeldasGatillo === 'function' ? trampaCeldasGatillo(el) : null;   // ✍ las que la disparan (js/173)
  if(marcadas) return marcadas;
  return cs.length > 1 && trampaDisparoCentro(el) ? [trampaCentro(el)] : cs;
}
function trampasEvaluarRuta(tokId, t, ruta, levita){   // `levita`: los primeros casilleros no tocan el piso (Levitar)
  if(etereoDe(t)) return null;   // 👁 etéreo: no pisa nada
  if(typeof nubeSinLugar === 'function' && nubeSinLugar(t)) return null;   // 🦟 la Nube de mosquitos vuela: ni trampas ni portales (dueño, 2026-12-07)
  const caido = tokenFueraDeCombate(tokId);   // ☠ un caído que arrastran no dispara trampas (P387 5, dueño, 2026-11-28); un portal sí lo lleva
  const trampas = [];
  elementos.forEach((el, id) => {
    if(el.trampa && !el.disparada && !caido && trampaDispara(t, el)) trampas.push({id, el, set: new Set(trampaCeldasDisparo(el).map(c => nbPack(c.col, c.fila)))});   // 🎯 el centro o todas
    // Portal (Invocar portal): lo usan solo los ALIADOS de quien lo invocó (los rivales pasan de largo); no se "dispara", queda hasta que venza.
    // (P468, 2026-12-12) Los del Mago con reglas de SP los usan también los rivales (pierden SP y se lo lleva quien los abrió).
    else if(el.portal && destinoParsear(el.portalDestino) && (!trampaEsRival(t, el) || (typeof portalUsanRivales === 'function' && portalUsanRivales(el)))) trampas.push({id, el, portal: true, set: new Set(celdasDeElemento(el).map(c => nbPack(c.col, c.fila)))});
  });
  if(!trampas.length) return null;
  const atento = tokenPercepcionAumentada(t) || tokenPisadaAtenta(t);   // Percepción aumentada o Pisada atenta (las trampas)
  for(let i = 1 + Math.max(0, num(levita)); i < ruta.length; i++){
    const pisa = trampas.find(x => x.set.has(nbPack(ruta[i].col, ruta[i].fila)));
    if(pisa) return {indice: i, tipo: pisa.portal ? 'portal' : 'pisa', id: pisa.id, el: pisa.el};
    if(atento){
      const vec = vecinosDeCasilla(ruta[i]).map(v => nbPack(v.col, v.fila));
      const aca = nbPack(ruta[i].col, ruta[i].fila);
      // Solo las que todavía no ve (ni descubierta por su equipo, ni vista por este navegador), y una vez por casillero.
      const cerca = trampas.find(x => !x.portal && trampaEsRival(t, x.el) && !x.el.descubierta && !trampasVistas.has(x.id) && !trampasAvisadas.has(tokId + ':' + x.id + ':' + aca) && vec.some(k => x.set.has(k))
        && !(typeof trampaIntentoPerdido !== 'undefined' && trampaIntentoPerdido.has(tokId + ':' + x.id)));   // en combate, ya falló con esta (2026-10-08)
      if(cerca) return {indice: i, tipo: 'cerca', id: cerca.id, el: cerca.el};
    }
  }
  return null;
}
/* ---------- Terreno incendiado (2026-09-25, pedido del dueño) ----------
   Una forma con `fuego: true` y `fuegoDano` (valor inicial 5, editable desde el ⚙). Ya no se crea desde Terreno y Formas (lo reemplazó el asistente de
   zonas), pero lo ya puesto (o copiado con Ctrl+C / Ctrl+V) sigue andando.
   🔥 Desde el 2026-11-25 (P295, dueño: «vamos a asumir que hay fuego») es de PISO Y AIRE y va por el motor de las zonas, como el Muro de fuego: pega al
   entrar (también si solo lo cruza) y AL EMPEZAR EL TURNO de quien está adentro (un renglón de «▶ Empieza tu turno»); sin orden de turnos (o a quien no
   está en el orden), al pasar de ronda. Sin «cada paso» ni Suela gruesa; alcanza también a quien vuela o levita y a las invocaciones (antes se avisaban
   a mano). El daño, el de siempre: fijo, directo a la vida (no lo frenan la Defensa ni la Defensa especial); desde el 2026-12-01 (P338, dueño: «que
   la reste, como las demás zonas de fuego») le resta, en parte, la resistencia al fuego. Le pega a cualquiera (fuego amigo). El fuego que se apaga justo en ese Mantenimiento no cuenta (como antes).
   No se escribe nada nuevo en Firestore: al leer el elemento (js/07) se le suman, solo en esta pantalla, los campos de una zona (`fuegoComoZona`). */
function fuegoComoZona(el){
  if(!el || !el.fuego || el.zona || el.trampa) return el;
  const dueno = typeof miembros !== 'undefined' ? miembros.get(el.duenoUid) : null;
  return Object.assign(el, {
    zona: true, terrenoFuego: true, zonaNombre: 'Terreno incendiado', zonaDano: String(Math.max(1, Math.round(num(el.fuegoDano)) || 5)),
    zonaIgnoraDef: true, zonaDirecto: true, zonaDanoTipo: 'de fuego', zonaAmiga: true, zonaAltura: 'ambos', zonaCadaPaso: true, zonaEnMantenimiento: true,
    zonaEstado: '', zonaCasteadorRef: '', zonaCasteadorTipo: dueno && !dueno.gm ? 'pj' : 'creep',
  });
}

/* ---------- Zona con efecto persistente: el motor (2026-09-28, pedido del dueño) ----------
   Generaliza 🔥 Terreno incendiado (que queda tal cual, sin tocar): además de daño puede dejar un estado, con o
   sin resistencia, y la coloca una habilidad (jugador o creep), no solo el GM a mano. Mismo criterio de "mejor
   esfuerzo, cada uno lo suyo" que el fuego: cada pantalla revisa sus propios tokens (el dueño los suyos, el GM
   sus creeps) al entrar y en cada Mantenimiento. Pedido explícito del dueño: "que la automatización no quite el
   momento de esto está pasando" — nunca se resuelve en silencio, siempre aparece #zona-banner con lo que
   corresponde (tirar para resistir, o un simple "Aplicar" si no hay nada que tirar) antes de tocar nada. */
const ZONA_STAT_LABEL = {resmg: 'Res.Esp', rescc: 'Res.CC', ini: 'Iniciativa', percepcion: 'Percepción', sigilo: 'Sigilo', dmgesp: 'Ef.Esp', resm: 'Res.Mt', con: 'Constitución', fue: 'Fuerza', agl: 'Agilidad', des: 'Destreza', esp: 'Especial', eva: 'Evasión', pdg: 'PdG', pdgmg: 'PdG.Esp'};
// El stat de un creep para resistir una zona: el mismo cálculo que GM Tools (comun/creep-calculo.js, paso 4 etapa 4a). Antes era
// una cuenta propia que no sumaba lo que sube el atributo (Res.Esp sin los bonos de Constitución, Evasión sin los de Agilidad)
// ni el +1 de Res.Esp de los jefes.
function zonaStatCreep(sc, statId){ return CreepCalculo.statValor(sc, statId); }
function zonaEsMia(t){
  // (un caído o derrotado no tira nada: 2026-10-26, visto en el mapa — la escarcha le pedía Agilidad a un goblin muerto)
  if(tokenFueraDeCombate(zonaIdDe(t))) return false;   // (☠ el criterio único, js/98)
  if(t.tipo === 'creep') return soyGM;
  // Una invocación también (2026-10-28: la zona de un creep nunca le llegaba a una invocación — ninguna pantalla la tomaba): la resuelve la pantalla de su
  // dueño (o de quien tiene 🎮 el control), como un personaje; su stat y sus estados se leen de la invocación (zonaResolverBanner).
  return t.tipo === 'pj' && !!t.fichaId && puedoMover(t);
}
/* Lo que ven TODAS las pantallas a la vez (una zona que aparece bajo los pies, el ⟳ Mantenimiento): una sola la resuelve (2026-11-10, probado en el
   mapa: con el GM con 🎮 el control de un personaje, la Varita de la ventisca le pidió la Agilidad dos veces, en la pantalla del dueño y en la del GM).
   Un creep → el GM; un personaje o su invocación → quien tiene el control, si no su dueño (lo mismo que el Escudo elemental, js/106). Al moverse
   sigue resolviendo la pantalla que lo movió (zonaRevisarEntrada, con zonaEsMia). */
function zonaResuelvoYo(t){
  if(!t || !zonaEsMia(t)) return false;
  if(t.tipo === 'creep') return true;
  const r = ((fichasPub.get(String(t.fichaId || '').split(SEP_INVOCACION)[0]) || {}).resumen) || {};
  return fbUsuario.uid === (r.control || t.duenoUid || '');
}
// ¿t es rival de quien creó la zona? (mismo sentido que dueloEsRival, con el casteador guardado en el propio elemento).
function zonaEsRival(el, t){ return (t.tipo === 'pj' || t.tipo === 'creep') && zonaBandoDe(el) !== (typeof bandoDeToken === 'function' ? bandoDeToken(t) : t.tipo); }
// 🧠 El bando de la zona: el de quien la creó; la de un creep bajo Control Mental, el de quien lo controla (`bando` en zonaEstado, o mientras siga el control).
function zonaBandoDe(el){
  if(!el) return '';
  try{ const b = (JSON.parse(el.zonaEstado || '{}') || {}).bando; if(b === 'pj' || b === 'creep') return b; }catch(e){}
  if(el.zonaCasteadorTipo !== 'creep') return 'pj';
  return el.zonaCasteadorRef && typeof controlDeCreep === 'function' && controlDeCreep(el.zonaCasteadorRef) ? 'pj' : 'creep';
}
/* 🛢 El aceite resbala en cada paso (dueño, 2026-12-14: «probé de mover al mago entre un casillero y otro de la mancha de aceite. Se tendría que haber
   vuelto a tirar para no quedar sentado y no pasó»): como el hielo, `tiraPaso` (cada casilla que pisa adentro es una tirada de Agilidad; a la primera
   que pierde, Sentado), y además `quieto`: quien sigue adentro vuelve a tirar en cada Mantenimiento, como siempre. Quien ya está Sentado no tira más.
   Se marca al crear la zona (la de la Varita del aceite, la Varita gemela o la trampa Aceite resbaladizo). */
function aceiteResbalaEstado(nombre, est){
  if(!est || typeof est !== 'object' || est.tiraPaso || !/^sentado$/i.test(String(est.nombre || '').trim()) || !/aceite/i.test(String(nombre || ''))) return est;
  return {...est, tiraPaso: true, quieto: true};
}
function zonaAplicaA(el, t){
  if(!t.fichaId) return false;
  if(typeof estelaHeladaInmune === 'function' && estelaHeladaInmune(el, t)) return false;   // ❄ con Estela helada nunca se resbala en el hielo (js/171)
  if(t.fichaId === el.zonaCasteadorRef && t.tipo === el.zonaCasteadorTipo) { try{ return !!(JSON.parse(el.zonaEstado || '{}') || {}).autor; }catch(e){ return false; } }   // no afecta a quien la creó (salvo el Muro de fuego: «que también se queme el que lo puso», dueño 2026-12-01)
  if(typeof esInerte === 'function' && esInerte(t)) return false;   // 🪵 ni a un tótem o un estandarte: no son rivales que se resistan (2026-11-27, dueño, P372)
  if(tokenFueraDeCombate(t)) return false;   // 💀 ni a un caído: es un cuerpo, ninguna zona ni nube le hace nada (P225; ☠ P387 5, dueño, 2026-11-28: el criterio único, js/98)
  return el.zonaAmiga || zonaEsRival(el, t);
}
// ¿Todavía le falta algo a este par (zona, token)? El daño se vuelve a chequear siempre (como el fuego); el
// estado, solo si ese token no está ya en zonaResueltos (una vez que lo tiene, no se le vuelve a tirar la resistencia).
// Las zonas que deja una trampa (efecto persistente, 2026-10-04, dueño) se RENUEVAN en cada Mantenimiento: a quien siga encima se le vuelve a
// tirar y aplicar (lo que ya tenía no se le saca). Se anota «token@Mantenimiento», así cada Mantenimiento cuenta aparte.
// (2026-10-04, dueño) Se disparan al detonar la trampa, al ENTRAR (viniendo de afuera) y en el Mantenimiento: moverse adentro no la vuelve a
// disparar. Cuenta una vez por ronda, también el daño (el piso ardiendo de la Mina napalm).
// 💤 Las nubes de estado de una trampa que le tocan a alguien al empezar su turno (`elId|tokenId`; se borra al resolverse, zonaResolverBanner).
const zonaInicioToca = new Set();
const zonaInicioClave = (el, t) => `${el.id}|${zonaIdDe(t)}`;
const zonaClave = (el, t) => el.trampa ? `${zonaIdDe(t)}@${Math.round(num(mantenimientoNumero))}` : zonaIdDe(t);
function zonaLeFalta(el, t){
  if(typeof zonaCuraDe === 'function' && zonaCuraDe(el)) return false;   // 💚 la zona de curación cura por pulsos (js/70), no con el cartel de cada uno
  // 🧊 Superficies (js/50): el agua no tiene efecto propio (nada que resolver); el hielo, cada vez que alguien pisa (no se anota resuelto).
  const sup = typeof superficieSpec === 'function' ? superficieSpec(el) : null;
  if(sup && sup.superficie && !sup.nombre) return false;
  if(sup && sup.tiraPaso) return !(sup.quieto && sup.nombre && zonaTieneEstado(t, sup.nombre));   // (🛢 el aceite: quien ya está Sentado no vuelve a tirar)
  // 🌿 `reatrapa` (la Enredadera del Summoner, dueño 2026-12-05): vuelve a atrapar a quien entra aunque ya lo haya atrapado antes, salvo que siga
  // atrapado (con el estado que deja).
  { const e = zonaSpecDe(el); if(e.reatrapa && e.nombre && el.zonaEstado) return !zonaTieneEstado(t, e.nombre); }
  // 🔥 (P295, 2026-11-25) La de una trampa que pega al empezar el turno y por cada paso (la Mina napalm) cuenta como cualquier zona con daño: no una
  // vez por ronda.
  if(el.trampa && !(zonaSpecDe(el).alEmpezar || zonaSpecDe(el).porPaso)) return !(el.zonaResueltos || []).includes(zonaClave(el, t));
  // 💤 (P295, 2026-11-25) Al empezar su turno adentro, la nube de una trampa (el Gas adormecedor y el somnífero) le vuelve a tocar aunque ya la haya
  // sufrido en esta ronda (al detonar o al entrar): quien ya tiene el estado vuelve a tirar y, si falla, el estado vuelve a contar sus turnos (opción a).
  if(el.zonaEstado && zonaInicioToca.has(zonaInicioClave(el, t))) return true;
  // `unaVez` (adentro del JSON de zonaEstado; 2026-10-26, la Nube tóxica: «una vez envenenado, la nube ya no le vuelve a tirar»): con el estado
  // ya puesto, tampoco el daño.
  // Con `sumaUno` (o el `resetea` de antes): si ya no tiene el estado (se lo curó, se le terminó), le vuelve a tirar.
  if(el.zonaEstado && (el.zonaResueltos || []).includes(zonaClave(el, t))){ const e = zonaSpecDe(el); if(e.unaVez && !((e.sumaUno || e.resetea) && !zonaTieneEstado(t, e.nombre))) return false; }
  if(el.zonaDano || el.zonaDanoDif) return true;
  if(el.zonaLuz && typeof luzSinLuz === 'function' && luzSinLuz(el)){ let e = {}; try{ e = JSON.parse(el.zonaEstado || '{}') || {}; }catch(x){} if(!e.nombre) return false; }   // (la bombucha de talco: solo revela)
  if(el.zonaEstado && !(el.zonaResueltos || []).includes(zonaClave(el, t))) return true;
  return false;
}
/* 🛡 Un invulnerable en una zona mala (cola 2026-11-29, dueño, P401: «cuando alguien revive queda titilando, así que los efectos negativos no lo afectan.
   Entonces, por ejemplo, si alguien resucita y está parado en un muro de fuego, le aparece la notificación invulnerable»). Vale para TODA entrada o tanda
   de una zona (entrar, volver a la vida adentro, el Mantenimiento, una zona que aparece encima, los Pedos): si quien está adentro es Invulnerable /
   Titilando y la zona solo hace cosas malas (ZonaDetalle.soloNegativa: daño, un duelo para resistir, un estado malo), no se tira ni se pregunta nada:
   el cartel «INVULNERABLE» sobre el token (js/121, para todas las pantallas) y una línea en la Mesa, una vez cada 8 s por zona y token. No se anota
   en `zonaResueltos`: cuando se le va lo invulnerable, la zona le vuelve a tocar en su chequeo de siempre. Lo bueno (curas, luces, un estado bueno)
   sigue como siempre: a un invulnerable sí le entra. → true si la frenó. */
const zonaInvAvisados = new Map();   // `elId|tokenId` → ms del último aviso
function zonaPolaridadEstado(el){
  const e = zonaSpecDe(el);
  if(!e || !e.nombre) return '';
  const pre = EstadosAplicar.presetPorNombre ? EstadosAplicar.presetPorNombre(e.nombre) : null;
  return String(e.polaridad || (pre && pre.polaridad) || '?');
}
function zonaInvulnerableFrena(el, t){
  if(!el || !t) return false;
  const est = (typeof confusionEstadosDe === 'function' ? confusionEstadosDe(t) : []) || [];
  if(!Combatiente.titila(est)) return false;
  const sup = typeof superficieSpec === 'function' ? superficieSpec(el) : null;
  if(!ZonaDetalle.soloNegativa({dano: !!(el.zonaDano || el.zonaDanoDif || el.terrenoFuego), duelo: typeof zonaEsDuelo === 'function' && zonaEsDuelo(el), estado: zonaPolaridadEstado(el),
    cura: typeof zonaCuraDe === 'function' && !!zonaCuraDe(el), luz: !!el.zonaLuz, superficie: !!(sup && sup.superficie)})) return false;
  const id = zonaIdDe(t), k = el.id + '|' + id, ahora = Date.now();
  if(num(zonaInvAvisados.get(k)) > ahora - 8000) return true;
  zonaInvAvisados.set(k, ahora);
  try{ if(typeof inmuneCartel === 'function') inmuneCartel(id, Combatiente.cartelInmune('Invulnerable')); }catch(err){ console.error('El cartel de invulnerable:', err); }
  const titila = est.some(e => e && e.activo !== false && (e.titilando || /titil/i.test(String(e.nombre || '') + ' ' + String(e.detalle || ''))));
  const linea = () => { try{ return mesaLinea(ZonaDetalle.invulnerableTxt(el.zonaNombre, zonaQuienPublico(t, true), titila), 'recordatorio'); }catch(err){} };
  try{ if(typeof zonaOcultaCon === 'function') zonaOcultaCon(t, linea); else linea(); }catch(err){ console.error('La línea de invulnerable:', err); }
  return true;
}
// El id de un token (la clave en `tokens`): los objetos del token no lo llevan adentro (antes se leía t.id, que no existe, y el cartelito
// de las zonas nunca aparecía — encontrado probando Pedos Tóxicos, 2026-10-02).
function zonaIdDe(t){ for(const [id, x] of tokens) if(x === t) return id; return ""; }
let zonaCola = [];      // [{elId, tokenId}] a la espera de mostrarse en esta pantalla
let zonaBanner = null;  // {elId, tokenId, el, t, resultado} el que se está mostrando ahora
// `pasos` (el hielo, 2026-10-17): cuántos pasos dio sobre la zona en este movimiento = cuántas tiradas (se suman si ya esperaba).
// `pisa` (el hielo): las casillas de esos pasos, en orden, con cuántos pasos dio después (`resto`): si se resbala, queda ahí.
function zonaEncolar(el, t, pasos, pisa){
  if(t && t.bajoTierra && typeof bajoTierraZonaAviso === 'function'){ bajoTierraZonaAviso(el, t); return; }   // 🕳 bajo tierra: nada automático, el cartel (js/46, 2026-12-11)
  if(zonaJuntar){ zonaJuntar.push(el.id); return; }   // ▶ al empezar el turno: va a la ventana «Empieza tu turno» (zonaInicioOfrecer)
  if(zonaInvulnerableFrena(el, t)) return;   // 🛡 un invulnerable (Titilando) en una zona que solo hace daño o pone algo malo: el cartel y nada más (P401)
  if(typeof zonaEsDueloPara === 'function' && zonaEsDueloPara(el, t)){ zonaDueloPedir(el, t); return; }   // 💨 con duelo por token (los Pedos Tóxicos, js/112): sin cartel
  const id = zonaIdDe(t), n = Math.max(0, Math.round(num(pasos)));
  const ya = zonaCola.find(x => x.elId === el.id && x.tokenId === id);
  if(ya){ if(n){ ya.pasos = (ya.pasos || 0) + n; ya.pisa = [...(ya.pisa || []), ...(pisa || [])]; } return; }
  // (2026-11-25) Si el cartel de esa zona ya muestra su resultado, lo nuevo va a la fila (antes se perdía: el Chorro de lava, que pega al aparecer, no
  // volvía a pegar al empezar el turno si el cartel del golpe seguía abierto). Si se está tirando, los pasos nuevos también van aparte.
  if(zonaBanner && zonaBanner.elId === el.id && zonaBanner.tokenId === id && !zonaBanner.resultado && !(n && zonaBanner.tirando)){
    if(n){ zonaBanner.pasos = (zonaBanner.pasos || 0) + n; zonaBanner.pisa = [...(zonaBanner.pisa || []), ...(pisa || [])]; renderZonaBanner(); }
    return;
  }
  zonaCola.push({elId: el.id, tokenId: id, pasos: n, pisa: pisa || null});
  zonaMostrarSiguiente();
}
function zonaMostrarSiguiente(){
  if(zonaBanner) return;
  if(!zonaCola.length){ AvisoCombate.cartel('zona', null); return; }   // no queda nada: el cartel se cierra (antes quedaba colgado)
  const {elId, tokenId, pasos, pisa} = zonaCola.shift();
  const el = elementos.get(elId), t = tokens.get(tokenId);
  if(!el || !el.zona || !t || !zonaLeFalta(el, t)){ zonaMostrarSiguiente(); return; }
  zonaBanner = {elId, tokenId, el, t, resultado: null, pasos: pasos || 0, pisa: pisa || null};
  renderZonaBanner();
}
/* Del piso, del aire o ambos (2026-10-07, dueño): dónde está el efecto de una zona o una trampa. Levitar salva solo de lo del piso (mientras levita:
   los primeros casilleros de su turno; al terminarlo toca el piso, `levitarAterrizar`); las Suelas restan solo a lo que toca el piso (piso o ambos).
   `zonaAltura` en la zona (asistente de zonas, Ejecución); en una trampa, `altura` adentro del JSON de trampaEstado. Sin marca: una zona es del
   aire (como siempre), el daño directo de una trampa es del piso (se pisa), el terreno incendiado es de piso y aire (desde el 2026-11-25). */
function alturaDe(el){
  if(!el) return 'aire';
  if(['piso', 'aire', 'ambos'].includes(el.zonaAltura)) return el.zonaAltura;
  // 🔥 La zona que deja una trampa puede tener su propia altura, adentro de su zonaEstado (P295, 2026-11-25: el piso ardiendo de la Mina napalm es solo
  // de piso, aunque la explosión sea de piso y aire). Las reglas no dejan sumarle `zonaAltura` al convertirla.
  if(el.zona && el.trampa){ const a = zonaSpecDe(el).altura; if(['piso', 'aire', 'ambos'].includes(a)) return a; }
  try{ const a = (JSON.parse(el.trampaEstado || '{}') || {}).altura; if(['piso', 'aire', 'ambos'].includes(a)) return a; }catch(err){}
  if(el.fuego) return 'ambos';   // 🔥 el terreno incendiado: de piso y aire (P295, 2026-11-25; antes, del piso)
  // 🧊 Una superficie (hielo, agua) es del piso aunque no lo diga (2026-10-26: el suelo congelado salía «del aire» y Levitar no lo salvaba).
  { const sup = el.zona && typeof superficieSpec === 'function' ? superficieSpec(el) : null; if(sup && sup.superficie) return 'piso'; }
  return el.trampa && !el.zona ? 'piso' : 'aire';
}
const tocaElPiso = el => alturaDe(el) !== 'aire';
/* 👟 La Suela gruesa frena solo lo que es SOLO del piso (dueño, 2026-11-24: «el muro de fuego es suelo y aire, así que técnicamente la suela gruesa no
   debería frenarlo»; 2026-11-25: el Chorro de lava, que es solo de piso, sí). Antes la restaba también en «piso y aire». */
const suelaFrena = el => alturaDe(el) === 'piso';
// `desdeMantenimiento`: las zonas con zonaEnMantenimiento === false (las púas: "no mientras estás parado") no se
// chequean acá — solo al caminar (ver zonaRevisarEntrada). `flotando`: terminó el movimiento levitando (las del piso, todavía no);
// `soloPiso`: al aterrizar, solo las del piso (las del aire ya las vio al moverse).
// `desde`: la casilla de la que salió el movimiento (para saber si ENTRÓ a la zona o ya estaba adentro).
/* 🔥 «Al empezar su turno adentro» (P259, dueño, 2026-11-21: «el muro de fuego debería hacer daño a un personaje/token al iniciar el turno del mismo, si
   este está parado sobre el muro»): una zona con `alEmpezar` en su zonaEstado (el Muro de fuego) no pega al pasar de ronda sino al EMPEZAR EL TURNO de
   cada uno que esté encima (zonasAlEmpezarTurno, desde js/04 cuando cambia el turno). Solo con orden de turnos y en combate, y si ese token está en el
   orden; sin orden (narrativo, o un token que no está en la lista), como siempre: en cada Mantenimiento. */
/* 🔥 P432 (dueño, 2026-11-30: «las zonas se triggerean al empezar el turno de la persona que la casteó»): desde hoy la zona de `alEmpezar` LATE una
   vez por ronda, al empezar el turno de QUIEN LA PUSO, y les pega a todos los que estén adentro en ese momento (cada uno, en la pantalla que lo
   maneja; quien la controla hace su tirada si la tiene, y los de adentro resisten si corresponde). Antes pegaba al empezar el turno de CADA UNO de
   adentro: la misma zona tiraba varias veces por ronda. Al ponerla y al entrar sigue pegando como siempre. Sin orden de turnos (narrativo, turno
   libre) o si quien la puso no está en el orden (se fue, cayó, o la zona no tiene quién: la del GM con el asistente), late al pasar de ronda (el
   Mantenimiento). */
const zonaAlEmpezar = el => !!zonaSpecDe(el).alEmpezar;
// El token de quien la puso: la zona de una habilidad (zonaCasteadorRef) o la que dejó una trampa de alguien (colocadorDe, js/07: el mismo que
// cuenta los turnos del relojito ⏳).
function zonaCasterId(el){
  const c = el && typeof colocadorDe === 'function' ? colocadorDe(el) : null;
  if(!c || !c.ref) return null;
  for(const [id, t] of tokens) if(t.fichaId === c.ref && t.tipo === c.tipo) return id;
  return null;
}
function zonaLatePorTurno(el){
  if(typeof modoMapa === 'undefined' || modoMapa !== 'combate' || iniciativa.libre) return false;
  const id = zonaCasterId(el), c = id && tokens.get(id);
  return !!(c && !tokenFueraDeCombate(c) && (iniciativa.orden || []).some(o => o.id === id));
}
const zonaTurnoVisto = new Set();   // `mapa:token@ronda`: una vez por turno (un turno libre, uno demorado o el que vuelve no lo repiten)
/* 🔁 (cola, visto el 2026-11-25: «Recargar en el medio del turno vuelve a ofrecer una zona ya tirada») Lo que ya se empezó a resolver en esta ronda
   (zona + token) queda anotado en este navegador; al recargar, «al empezar el turno» no la vuelve a ofrecer. Se borra solo (6 h, como mucho 200). */
const ZONA_TIRADA_LS = 'rolZonaTirada';
const zonaTiradaClave = (elId, tokenId) => `${mapaMostrado}:${elId}:${tokenId}@${num(iniciativa && iniciativa.ronda)}`;
function zonaTiradaLeer(){ try{ return JSON.parse(localStorage.getItem(ZONA_TIRADA_LS) || '{}') || {}; }catch(e){ return {}; } }
function zonaTiradaMarcar(elId, tokenId){
  try{
    const m = zonaTiradaLeer(), ahora = Date.now();
    m[zonaTiradaClave(elId, tokenId)] = ahora;
    const vivos = Object.entries(m).filter(([, v]) => ahora - num(v) < 6 * 3600e3).sort((a, b) => num(b[1]) - num(a[1])).slice(0, 200);
    localStorage.setItem(ZONA_TIRADA_LS, JSON.stringify(Object.fromEntries(vivos)));
  }catch(e){}
}
const zonaTiradaYa = (elId, tokenId) => !!zonaTiradaLeer()[zonaTiradaClave(elId, tokenId)];
function zonasAlEmpezarTurno(){
  if(typeof modoMapa === 'undefined' || modoMapa !== 'combate' || iniciativa.libre) return;
  const o = iniciativa.orden[iniciativa.turno];
  if(!o || iniciativa.repite === o.id) return;
  const k = `${mapaMostrado}:${o.id}@${iniciativa.ronda}`;
  if(zonaTurnoVisto.has(k)) return;
  zonaTurnoVisto.add(k);
  const suyas = new Set();   // las zonas que puso quien empieza su turno
  elementos.forEach(el => { if(el && el.zona && zonaAlEmpezar(el) && zonaCasterId(el) === o.id) suyas.add(el.id); });
  if(!suyas.size) return;
  tokens.forEach((t, id) => {
    if(!zonaResuelvoYo(t)) return;
    const junta = [];
    zonaJuntar = id === o.id ? junta : null;   // (solo quien empieza su turno tiene la ventana «Empieza tu turno»; los demás, el cartel de siempre)
    try{ zonaRevisarToken(t, true, false, false, null, true, suyas); }finally{ zonaJuntar = null; }
    if(junta.length) zonaInicioOfrecer(id, junta);
  });
}
// `soloAlEmpezar`: solo las zonas que laten (lo llama zonasAlEmpezarTurno), y de esas solo las de `soloDe` (las de quien empieza su turno).
function zonaRevisarToken(t, desdeMantenimiento, flotando, soloPiso, desde, soloAlEmpezar, soloDe){
  if(!t || !zonaEsMia(t) || etereoDe(t)) return;
  elementos.forEach(el => {
    if(!el.zona || !zonaAplicaA(el, t)) return;
    const sup = typeof superficieSpec === 'function' ? superficieSpec(el) : null;
    if(sup && sup.tiraPaso && !sup.quieto) return;   // el hielo: al aparecer y por cada paso (zonaRevisarEntrada), no por estar parado (🛢 el aceite, también parado)
    if(soloAlEmpezar ? !(zonaAlEmpezar(el) && (!soloDe || soloDe.has(el.id))) : (desdeMantenimiento && zonaAlEmpezar(el) && zonaLatePorTurno(el))) return;   // 🔥 P432: late en el turno de quien la puso
    if(soloAlEmpezar && zonaTiradaYa(el.id, zonaIdDe(t))) return;   // 🔁 ya se tiró en esta ronda (una recarga no la vuelve a ofrecer)
    if(desdeMantenimiento && el.zonaEnMantenimiento === false) return;
    if(desdeMantenimiento && el.terrenoFuego && Number.isFinite(el.venceMant) && el.venceMant <= Math.round(num(mantenimientoNumero))) return;   // 🔥 el que se apaga justo ahora no cuenta (como siempre)
    if((flotando || (typeof vuelaToken === 'function' && vuelaToken(t))) && alturaDe(el) === 'piso') return;   // 🕊 quien vuela (Levitando, Vuela) no toca lo del piso, tampoco parado (2026-10-26)
    if(soloPiso && alturaDe(el) !== 'piso') return;
    const cs = celdasDeElemento(el), enZona = c => cs.some(x => x.col === c.col && x.fila === c.fila);
    if(!enZona(t)) return;
    // ☠ +1 stack (2026-10-31, la Nube tóxica, dueño: «una vez que estás envenenado, la nube tóxica solamente suma un stack cada vez que se
    // activa; puede ser al entrar o al momento de activación dentro del turno»): al que ya tiene el estado de la zona y sigue adentro al pasar
    // de ronda (o vuelve a entrar), sin tirada ni daño, le suma 1 stack. `sumaUno` en el JSON de zonaEstado; las zonas de antes traen `resetea`
    // (del 2026-10-26: volvía a sus stacks) y desde hoy hacen lo mismo. Vale igual para personajes, invocaciones y creeps.
    const e = zonaSpecDe(el);
    // 💨 Una zona con duelo por token (los Pedos Tóxicos, la Nube tóxica…; cola 2026-11-28, dueño, «la B»): al moverse, solo cuenta ENTRAR desde
    // afuera; caminar adentro no la dispara (antes, cada paso que terminaba adentro abría otro duelo). El Mantenimiento y el empezar del turno, igual.
    if(!desdeMantenimiento && !soloAlEmpezar && !e.porPaso && typeof zonaEsDueloPara === 'function' && zonaEsDueloPara(el, t) && !ZonaDetalle.entraDesdeAfuera(cs, desde)) return;
    if(zonaSoloSuma(el, t)){
      if(zonaJuntar){ zonaJuntar.push(el.id); return; }   // ▶ (P295, 2026-11-25) al empezar su turno: un renglón de «Empieza tu turno», no otro cartel encima
      if(desdeMantenimiento || (desde && !enZona(desde))) zonaRenovarEstado(t, {nombre: e.nombre, stacks: 1}, el, 'sumaUno');
      return;
    }
    if(soloAlEmpezar && el.trampa && el.zonaEstado && !el.zonaDano && !el.zonaDanoDif) zonaInicioToca.add(zonaInicioClave(el, t));   // 💤 (P295)
    if(!zonaLeFalta(el, t)) return;
    zonaEncolar(el, t);
  });
}
/* 🔥 ¿La Quemadura que deja la zona es nueva o renueva la que ya tenía? (cola 2026-11-23, dueño: «no tendría sentido que en el momento que se le
   aplica la quemadura por la zona de muro, se baje su cantidad de turnos de 3 a 2»). No se baja: el «3 → 2 turnos» de «▶ Empieza tu turno» es la
   Quemadura de la vuelta anterior, que cuenta al empezar el turno (P177); después el Muro la vuelve a poner en sus turnos. El renglón lo dice:
   «Quemadura: ya la tenía, vuelve a 3 turnos» / «Quemadura (3 turnos)». Solo para los estados que se renuevan contando de nuevo (la Quemadura). */
function zonaRenuevaTxt(t, spec){
  const pre = spec && spec.nombre && EstadosAplicar.presetPorNombre ? EstadosAplicar.presetPorNombre(spec.nombre) : null;
  // 💤 (P295, 2026-11-25) También el estado de una nube que pega al empezar el turno (el Cansado del Gas adormecedor, el Exhausto del somnífero):
  // quien ya lo tenía y vuelve a fallar, vuelve a contar sus turnos (se renueva, no se apila). El Veneno y el Sangrado se suman: no van acá.
  if(!pre || !(pre.esQuemadura || (spec.alEmpezar && !pre.apila && !/^(Veneno|Sangrado)/.test(String(spec.nombre))))) return '';
  const tt = Math.round(num(spec.turnos) || num(pre.turnos));
  if(!(tt > 0)) return '';
  const s = tt === 1 ? '' : 's';
  return zonaTieneEstado(t, spec.nombre) ? `${spec.nombre}: ya ${pre.esQuemadura ? 'la' : 'lo'} tenía, vuelve a ${tt} turno${s}` : `${spec.nombre} (${tt} turno${s})`;
}
const zonaSpecDe = el => { if(el && el.terrenoFuego) return {alEmpezar: true}; try{ return JSON.parse(el.zonaEstado || '{}') || {}; }catch(x){ return {}; } };   // (🔥 el terreno incendiado: al empezar el turno, P295)
// ☠ ¿A este token la zona solo le suma 1 stack? (la Nube tóxica: ya tiene el estado que deja; sin tirada ni daño)
// ☠ (P295, dueño 2026-12-04, la b) La nube de una trampa (la Nube de veneno): su clave cambia en cada Mantenimiento, así que alcanza con que ya tenga el
// estado (de esa nube o de otro lado: «si ya está envenenado»).
function zonaSoloSuma(el, t){ const e = zonaSpecDe(el); return !!((e.sumaUno || e.resetea) && e.nombre && (el.trampa || (el.zonaResueltos || []).includes(zonaClave(el, t))) && zonaTieneEstado(t, e.nombre)); }
const zonaTieneEstado = (t, nombre) => (typeof confusionEstadosDe === 'function' ? confusionEstadosDe(t) : []).some(x => x && x.activo !== false && x.nombre === nombre);
// Al soltar un movimiento: para la mayoría de las zonas alcanza con mirar dónde terminó. Las de zonaCadaPaso
// (púas: se disparan aunque solo se las cruce, sin quedarse) además cuentan cualquier casillero cruzado que sea
// suyo y venga de uno que no lo era — mismo conteo que ya usa 🔥, una sola vez por movimiento (no por casillero).
// `levita`: cuántos casilleros del camino fueron levitando (los primeros): ahí lo del piso no lo toca.
function zonaRevisarEntrada(id, celdas, levita){
  const t = tokens.get(id);
  if(!t || !zonaEsMia(t) || etereoDe(t)) return;   // 👁 etéreo: las zonas no lo tocan
  const lev = Math.max(0, Math.round(num(levita)));
  const alAire = (el, i) => i <= lev && alturaDe(el) === 'piso';   // ese casillero lo cruzó levitando
  // 🧊 El hielo (2026-10-17, dueño: «cada paso que se da dentro de una superficie congelada»): una tirada por cada casillero que pisa adentro
  // (entrando o caminando por él; levitando no).
  if(celdas && celdas.length > 1) elementos.forEach(el => {
    const sup = el.zona && typeof superficieSpec === 'function' ? superficieSpec(el) : null;
    if(!sup || !sup.tiraPaso || !zonaAplicaA(el, t)) return;
    const cs = celdasDeElemento(el), enCelda = c => cs.some(x => x.col === c.col && x.fila === c.fila);
    const pisa = [];
    for(let i = 1; i < celdas.length; i++) if(enCelda(celdas[i]) && !alAire(el, i)) pisa.push({col: celdas[i].col, fila: celdas[i].fila, resto: celdas.length - 1 - i});
    if(pisa.length) zonaEncolar(el, t, pisa.length, pisa);
  });
  if(celdas && celdas.length > 1){
    elementos.forEach(el => {
      if(!el.zona || !(el.zonaCadaPaso || el.trampa) || !zonaAplicaA(el, t) || !zonaLeFalta(el, t)) return;
      { const sup = typeof superficieSpec === 'function' ? superficieSpec(el) : null; if(sup && sup.tiraPaso) return; }   // (el hielo, arriba)   // la de una trampa: al entrar, aunque solo la cruce
      const cs = celdasDeElemento(el);
      const enCelda = c => cs.some(x => x.col === c.col && x.fila === c.fila);
      for(let i = 1; i < celdas.length; i++){
        if(alAire(el, i)) continue;
        if(enCelda(celdas[i]) && (!enCelda(celdas[i - 1]) || alAire(el, i - 1))){ zonaEncolar(el, t); break; }
      }
    });
  }
  /* 🌋 Una vez por paso (P295, dueño, 2026-11-25, el Chorro de lava: «le pega por cada paso que dé dentro del área»): `porPaso` adentro del JSON de
     zonaEstado. Cada casilla del camino que pisa adentro (entrando o caminando por ella; levitando o volando, si es del piso, no) es un golpe: el cartel
     junta los pasos y el daño se tira una vez por paso (zonaResolverBanner). La revisión del final del movimiento (zonaRevisarToken) se suma a esta
     misma fila, no agrega otro golpe. */
  if(celdas && celdas.length > 1) elementos.forEach(el => {
    if(!el.zona || !zonaSpecDe(el).porPaso || !zonaAplicaA(el, t) || !zonaLeFalta(el, t)) return;
    { const sup = typeof superficieSpec === 'function' ? superficieSpec(el) : null; if(sup && sup.tiraPaso) return; }   // (el hielo, arriba)
    if(alturaDe(el) === 'piso' && typeof vuelaToken === 'function' && vuelaToken(t)) return;   // 🕊 quien vuela no toca lo del piso
    const cs = celdasDeElemento(el), enCelda = c => cs.some(x => x.col === c.col && x.fila === c.fila);
    let n = 0;
    for(let i = 1; i < celdas.length; i++) if(enCelda(celdas[i]) && !alAire(el, i)) n++;
    if(n) zonaEncolar(el, t, n);
  });
  // La Brea (2026-10-04, dueño): a quien ya tiene el estado de la zona, cada paso sobre ella se lo vuelve a poner en sus turnos, sin tirar de
  // nuevo (la tirada para resistir es solo al entrar).
  if(celdas && celdas.length > 1) elementos.forEach(el => {
    if(!el.zona || !el.zonaEstado) return;
    let spec = null; try{ spec = JSON.parse(el.zonaEstado); }catch(err){}
    if(!spec || !spec.renuevaPaso || !spec.nombre) return;
    const cs = celdasDeElemento(el), enCelda = c => cs.some(x => x.col === c.col && x.fila === c.fila);
    if(!celdas.slice(1).some((c, k) => enCelda(c) && !alAire(el, k + 1))) return;
    if(!confusionEstadosDe(t).some(e => e && e.activo !== false && e.nombre === spec.nombre)) return;
    zonaRenovarEstado(t, spec, el);
  });
  zonaRevisarToken(t, false, !!(celdas && celdas.length > 1 && lev >= celdas.length - 1), false, celdas && celdas.length > 1 ? celdas[0] : null);   // si todo el camino fue levitando, lo del piso todavía no
}
/* ☠ El Veneno de una zona, a la vista y con salida a mano (2026-10-31, dueño: «Cada vez que se aplica el veneno o se suma un stack, tiene que
   aparecer una notificación comunicando esto está sucediendo. Aplicar, resolver a mano.»). Antes de ponerle Veneno a alguien (la primera vez, tras no
   resistir) o de sumarle el stack (zonaSumarStack), la pantalla que resuelve ese token (el GM para un creep; el dueño, o quien tiene 🎮 el control,
   para un personaje o una invocación) ve el cartel «☠ <zona>: <quién> — Veneno 3 → 4» con «✔ Aplicar» y «✋ Resolver a mano». Va en un cartel
   (AvisoCombate.cartel, no el Aviso modal: otro Aviso que llegue no lo pisa) y de a uno: varias activaciones seguidas (varios tokens, el
   Mantenimiento) esperan en fila. Resolver a mano no toca el estado y lo deja dicho en la Mesa y la Crónica. Al aplicarse, el jugador del personaje
   (si no es quien lo resolvió) recibe su Aviso y queda la línea en la Crónica (zonaVenenoContar). */
const zonaEsVeneno = spec => !!(spec && /^Veneno/.test(String(spec.nombre || '')));
function zonaStacksDe(t, nombre){
  const e = (typeof confusionEstadosDe === 'function' ? confusionEstadosDe(t) : []).find(x => x && x.activo !== false && x.nombre === nombre);
  // (el resumen público de un personaje no lleva los stacks del Veneno: sus turnos son sus stacks, Combatiente.acumularVeneno)
  return e ? Math.max(1, num(e.stacks) || (/^Veneno/.test(nombre) ? num(e.turnos) : 0) || 1) : 0;
}
let zonaVenenoCola = Promise.resolve();
let zonaVenenoN = 0;
// Lo que se acaba de aplicar, para que el cartel siguiente de la fila no muestre el número viejo mientras llega el cambio (15 s).
const zonaVenenoRecien = new Map();   // tokenId|nombre → {stacks, t}
// Los stacks que suma un Veneno sin `stacks` propios: los de su preset (Veneno = 4, como lo aplica EstadosAplicar). Antes el cartel decía +1 y se
// aplicaban 4 (cola 40, Varita de miasma: «Veneno 10 → 11» y quedó en 14).
function zonaVenenoStacksPreset(nombre){
  const p = typeof ESTADOS_PRESET !== 'undefined' ? ESTADOS_PRESET.find(x => x && x.nombre === nombre) : null;
  return Math.max(1, num(p && p.stacks) || 1);
}
// → Promise<{aplicar, antes, despues}>
function zonaVenenoPreguntar(t, el, spec, primera){
  const p = zonaVenenoCola.then(() => new Promise(ok => {
    const nombreZ = el.zonaNombre || 'la zona', quien = t.oculto ? 'Alguien' : nombreDe(t);
    const k = zonaIdDe(t) + '|' + spec.nombre, rec = zonaVenenoRecien.get(k);
    const antes = Math.max(zonaStacksDe(t, spec.nombre), rec && Date.now() - rec.t < 15000 ? rec.stacks : 0), suma = Math.max(1, num(spec.stacks) || zonaVenenoStacksPreset(spec.nombre));
    const despues = antes && spec.nombre === 'Veneno severo' ? antes : antes + suma;   // el severo no se acumula (Combatiente.acumularVeneno)
    const clave = 'zona-veneno-' + (++zonaVenenoN);
    const fin = v => { AvisoCombate.cartel(clave, null); if(v) zonaVenenoRecien.set(k, {stacks: despues, t: Date.now()}); ok({aplicar: v, antes, despues}); };
    AvisoCombate.cartel(clave, {icono: '☠', titulo: `${nombreZ}: ${quien}`,
      pasos: [{titulo: 'A quién', texto: quien},
        {titulo: 'Qué pasa', texto: antes ? `${spec.nombre} ${antes} → ${despues}${primera ? '' : ' (ya estaba envenenado: la nube le suma 1 stack, sin tirada)'}` : `Queda con ${spec.nombre} ${despues}`}],
      botones: [{texto: '✔ Aplicar', id: 'zona-veneno-aplicar', alClic: () => fin(true)},
        {texto: '✋ Resolver a mano', id: 'zona-veneno-mano', sec: true, titulo: 'No se toca el estado: lo acomodan a mano', alClic: () => fin(false)}]});
  }));
  zonaVenenoCola = p.catch(() => {});
  return p;
}
// El jugador del personaje (o de la invocación): el dueño de la ficha, aunque lo esté resolviendo el GM con 🎮 el control. Un creep: nadie.
function zonaVenenoJugador(t){
  if(!t || t.tipo === 'creep') return '';
  const f = fichasPub.get(String(t.fichaId || '').split(SEP_INVOCACION)[0]);
  return (f && f.duenoUid) || t.duenoUid || '';
}
// La Mesa y la Crónica de lo que pasó con el Veneno; al jugador del personaje (si no lo resolvió él), su Aviso al centro.
function zonaVenenoContar(t, el, spec, r){ return typeof zonaOcultaCon === 'function' ? zonaOcultaCon(t, () => zonaVenenoContarBase(t, el, spec, r)) : zonaVenenoContarBase(t, el, spec, r); }   // 🙈 (P342 c, js/130)
async function zonaVenenoContarBase(t, el, spec, r){
  const nombreZ = el.zonaNombre || 'la zona', cambio = r.antes ? `${spec.nombre} ${r.antes} → ${r.despues}` : `${spec.nombre} ${r.despues}`;
  if(t.oculto){ toast(`${nombreZ}: ${r.aplicar ? cambio : `${spec.nombre}, se resuelve a mano`}`); return; }
  const quien = nombreDe(t), resultado = r.aplicar ? cambio : `${cambio}: se resuelve a mano`;
  const uid = zonaVenenoJugador(t);
  const aviso = r.aplicar && uid && uid !== fbUsuario.uid;
  momentoAbrir({tipo: 'zona-veneno', icono: '☠', titulo: `${quien} · ${nombreZ}`, resultado, estado: 'listo',
    datos: aviso ? {paraUids: [uid], aviso: true, tituloAviso: nombreZ, textoAviso: r.antes ? `Tu ${spec.nombre} sube: ${r.antes} → ${r.despues}.` : `Quedás con ${spec.nombre} ${r.despues}.`} : {}});
  await mesaLinea(`☠ ${nombreZ}: ${quien} — ${resultado}`, 'recordatorio');   // (mesaLinea: uno escondido, marcada; P342)
}
function zonaRenovarEstado(t, spec, el, como){ return typeof zonaOcultaCon === 'function' ? zonaOcultaCon(t, () => zonaRenovarEstadoBase(t, spec, el, como)) : zonaRenovarEstadoBase(t, spec, el, como); }   // 🙈 (P342 c, js/130)
async function zonaRenovarEstadoBase(t, spec, el, como){
  const nombre = el.zonaNombre || 'la zona';
  if(como === 'sumaUno') return zonaSumarStack(t, spec, el, nombre);
  try{
    if(t.tipo === 'creep') await modificarCreep(t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, spec));
    else await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec, origen: nombre});
    // Que no pase en silencio (dueño, 2026-10-04): la Crónica para toda la mesa (también quien se movió) y una línea en la Mesa.
    // Un token oculto no se nombra: solo lo ve esta pantalla.
    const turnos = `${spec.turnos || ''} turno${num(spec.turnos) === 1 ? '' : 's'}`;
    if(t.oculto){ toast(`${nombre}: ${spec.nombre} vuelve a ${turnos}`); return; }
    const quien = nombreDe(t);
    momentoAbrir({tipo: 'zona-renueva', icono: '🟫', titulo: `${quien} sigue pegado en ${nombre}`, resultado: `Cada paso sobre la zona le renueva el ${spec.nombre}: vuelve a ${turnos}.`, estado: 'listo', datos: {}});
    await mesaLinea(`🟫 ${nombre}: ${quien} dio un paso sobre la zona — ${spec.nombre} vuelve a ${turnos}`, 'recordatorio');   // (uno escondido, marcada; P342)
  }catch(err){ console.error('No se pudo renovar el estado de la zona:', err); }
}
// ☠ +1 stack del estado de la zona a quien ya lo tiene (la Nube tóxica, 2026-10-31): sin tirada ni daño; Crónica y Mesa (un oculto, solo esta
// pantalla). Se aplica como cualquier estado que llega (Veneno suma sus stacks: Combatiente.acumularVeneno), un personaje o invocación por su
// ficha (encolarPj, `fichaId~invId` para una invocación) y un creep directo.
function zonaSumarStack(t, spec, el, nombre){ return typeof zonaOcultaCon === 'function' ? zonaOcultaCon(t, () => zonaSumarStackBase(t, spec, el, nombre)) : zonaSumarStackBase(t, spec, el, nombre); }   // 🙈 (P342 c, js/130)
async function zonaSumarStackBase(t, spec, el, nombre){
  try{
    // ☠ Con el Veneno, primero el cartel con «Aplicar» / «Resolver a mano» (2026-10-31); la Mesa y la Crónica las pone zonaVenenoContar.
    const r = zonaEsVeneno(spec) ? await zonaVenenoPreguntar(t, el, spec, false) : null;
    if(r && !r.aplicar){ await zonaVenenoContar(t, el, spec, r); return false; }
    if(t.tipo === 'creep') await modificarCreep(t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, spec));
    else await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec, origen: nombre});
    if(r){ await zonaVenenoContar(t, el, spec, r); return; }
    if(t.oculto){ toast(`${nombre}: +1 stack de ${spec.nombre}`); return; }
    const quien = nombreDe(t);
    momentoAbrir({tipo: 'zona-renueva', icono: '☠', titulo: `${quien} sigue en ${nombre}`, resultado: `Ya tenía ${spec.nombre}: la zona le suma 1 stack (sin tirada).`, estado: 'listo', datos: {}});
    await mesaLinea(`☠ ${nombre}: ${quien} sigue adentro — +1 stack de ${spec.nombre}`, 'recordatorio');   // (uno escondido, marcada; P342)
  }catch(err){ console.error('No se pudo sumar el stack de la zona:', err); }
}
function zonaRevisarMantenimiento(){
  // 💨 (P295, 2026-11-25) Los Pedos Tóxicos: en el Mantenimiento, una sola tanda por nube con todos los de adentro (js/112, zonaDueloMantenimiento).
  if(typeof zonaDueloEnMant !== 'undefined') zonaDueloEnMant = Math.round(num(mantenimientoNumero));
  try{ tokens.forEach(t => { if(zonaResuelvoYo(t)) zonaRevisarToken(t, true); }); }
  finally{ if(typeof zonaDueloEnMant !== 'undefined') zonaDueloEnMant = 0; }
  if(typeof zonaDueloMantenimiento === 'function') zonaDueloMantenimiento(mantenimientoNumero);
}
// Una zona recién puesta que «aparece bajo los pies» (2026-10-08, campo de estática, arena movediza Buena, luz flotante): cada pantalla revisa sus
// tokens que ya están adentro, como si acabaran de entrar.
function zonaInmediataRevisar(elId){
  const el = elementos.get(elId);
  if(!el || !el.zona) return;
  const conDuelo = !!zonaSpecDe(el).duelo;   // 💨 la primera tanda la arma quien la creó, al terminar de expandirse (js/112); las demás zonas con duelo (tanda 1, 2026-11-10) piden por cada uno (zonaEncolar → zonaDueloPedir)
  const cs = celdasDeElemento(el);
  tokens.forEach(t => {
    if(conDuelo && !(typeof zonaDueloEscondido === 'function' && zonaDueloEscondido(el, t))) return;   // (salvo un escondido: va por el cartel, js/112)
    if(!zonaResuelvoYo(t) || !zonaAplicaA(el, t) || !zonaLeFalta(el, t)) return;
    if(alturaDe(el) === 'piso' && typeof vuelaToken === 'function' && vuelaToken(t)) return;   // 🕊 quien vuela: lo del piso no le aparece bajo los pies
    if(!cs.some(c => c.col === t.col && c.fila === t.fila)) return;
    zonaEncolar(el, t);
  });
}
/* 🎲 La chance del estado de una zona, a la vista (#19 de docs/auditoria-tiradas.md; dueño, 2026-11-19: «aunque se tire sola, debe aparecer la
   instancia de chance de que salga, se debe ver el dado rodando y el resultado, en el menú que sea»). Sigue saliendo sola (la tira la pantalla que
   resuelve la zona), pero en el cartel de la zona: primero «Chance de que entre Veneno: 50 % · sale con 4, 5 o 6 en 1d6», después los dados 3D
   rodando (la tirada va a la Mesa, que los hace rodar en todas las pantallas) y, cuando quedan quietos, el resultado («salió 5 → entra»). Los demás
   lo ven en la Crónica (el momento de la zona) y con los dados. → true si sale. */
const ZONA_CHANCE_VER_MS = 1600;   // cuánto queda a la vista el resultado antes de seguir
function zonaChanceEsperarDados(){
  return new Promise(ok => {
    let empezo = typeof dados !== 'undefined' && dados.rodando > 0, hecho = false, tMax, tMin;
    const fin = () => { if(hecho) return; hecho = true; window.removeEventListener('dados-inicio', ini); window.removeEventListener('dados-quietos', quietos); clearTimeout(tMax); clearTimeout(tMin); setTimeout(ok, 400); };
    const ini = () => { empezo = true; };
    const quietos = () => { if(empezo) fin(); };
    window.addEventListener('dados-inicio', ini);
    window.addEventListener('dados-quietos', quietos);
    tMin = setTimeout(() => { if(!empezo) fin(); }, 2200);   // sin animación (apagada, sin internet): no se espera más
    tMax = setTimeout(fin, 7000);
  });
}
async function zonaChanceAVista(el, t, spec, ch, quienTxt){
  const pct = num(spec.pct), icono = '🎲', nombreZ = el.zonaNombre || 'Zona';
  const queSale = `${Combatiente.chanceSale(pct)} en 1d${ch.caras}`;
  const paso1 = {titulo: `Chance de que entre ${spec.nombre}`, texto: `${Combatiente.chancePct(pct)} %: ${queSale}. Se tira sola.`};
  const mid = zonaBanner && zonaBanner.momentoP ? await zonaBanner.momentoP.catch(() => null) : null;
  AvisoCombate.cartel('zona', {icono, titulo: `${nombreZ} · ${quienTxt}`, pasos: [paso1, {titulo: 'El dado', texto: `🎲 Rodando el 1d${ch.caras}…`}]});
  if(mid) momentoActualizar(mid, {resultado: `🎲 Chance de ${spec.nombre} (${Combatiente.chancePct(pct)} %: ${queSale})…`});
  const r = tirarDados('1d' + ch.caras), sale = !!r && r.total > ch.caras - ch.exitos;
  const espera = zonaChanceEsperarDados();
  try{ await mesaPublicar(`${quienTxt} · ${nombreZ}: chance de ${spec.nombre} (${Combatiente.chancePct(pct)} %, ${queSale})`, {formula: '1d' + ch.caras, rolls: r ? r.rolls : [], mod: 0, total: r ? r.total : 0}); }catch(err){}
  await espera;
  const salio = r ? `Salió ${r.total}` : 'No se pudo tirar';
  AvisoCombate.cartel('zona', {icono, titulo: `${nombreZ} · ${quienTxt}`, pasos: [paso1, {titulo: 'El dado', texto: `${salio} en 1d${ch.caras} (${queSale}).`}],
    veredicto: sale ? {tono: 'malo', grande: `¡Entra ${spec.nombre}!`, chico: `${quienTxt} queda con ${spec.nombre}.`} : {tono: 'bueno', grande: 'No entra', chico: `${spec.nombre} no salió en el dado.`}});
  if(mid) momentoActualizar(mid, {resultado: `🎲 ${spec.nombre} ${Combatiente.chancePct(pct)} %: ${salio.toLowerCase()} → ${sale ? 'entra' : 'no entra'}`});
  await new Promise(ok => setTimeout(ok, ZONA_CHANCE_VER_MS));
  return sale;
}
/* 🎲 El daño de una zona sin tirada de quien la creó, lo tira el dueño de quien la creó (#9 de docs/auditoria-tiradas.md; dueño, 2026-11-19: «prefiero
   que lo tire el propietario de quien creó la zona»). Las zonas que siguen con su cartel (las del GM, de trampas con número fijo, el hielo por pasos, la
   que solo se «Aplica»): si el que entra no resiste, el daño se abre en el cuadro del duelo de siempre (`danoDuelo`, js/78), como los otros daños
   sueltos, y lo tira con su botón quien maneja a quien creó la zona: el GM si la creó él, un creep o una trampa del GM; el jugador (o quien tenga 🎮 el
   control) si la creó su personaje o la trampa de su personaje. Si no está, el GM tira por él, como en cualquier duelo. Lo aplica el camino de siempre
   (Defensa, Defensa especial, resistencias, escudos, Invulnerable), con la Suela gruesa de lo que se pisa. → {yo, deTokenId}. */
function zonaDanoQuien(el){
  let gmUid = ''; for(const [uid, m] of miembros) if(m && m.gm){ gmUid = uid; break; }
  const tokenDe = (ref, tipo) => { for(const [id, x] of tokens) if(String(x.fichaId || '') === ref && (x.tipo === 'creep' ? 'creep' : 'pj') === tipo) return id; return ''; };
  const c = colocadorDe(el);
  if(c && c.ref){
    const idT = tokenDe(c.ref, c.tipo), tk = idT ? tokens.get(idT) : null;
    if(c.tipo === 'creep') return {yo: {ref: c.ref, tipo: 'creep', nombre: tk ? nombreDe(tk) : ((creepsPub.get(c.ref) || {}).nombre || 'Creep'), uid: (tk && tk.duenoUid) || gmUid}, deTokenId: idT};
    const f = fichasPub.get(c.ref.split(SEP_INVOCACION)[0]) || {};
    return {yo: {ref: c.ref, tipo: 'pj', nombre: tk ? nombreDe(tk) : (f.nombre || 'Personaje'), uid: f.duenoUid || (tk && tk.duenoUid) || el.duenoUid || ''}, deTokenId: idT};
  }
  // Sin quien la creó guardado: la puso a mano su dueño. Un jugador (no el GM): su personaje.
  const dueno = miembros.get(el.duenoUid);
  if(el.duenoUid && !(dueno && dueno.gm) && el.zonaCasteadorTipo !== 'creep')
    for(const [fid, f] of fichasPub) if(f && f.duenoUid === el.duenoUid) return {yo: {ref: fid, tipo: 'pj', nombre: f.nombre || 'Personaje', uid: el.duenoUid}, deTokenId: tokenDe(fid, 'pj')};
  return {yo: {ref: '', tipo: 'creep', nombre: 'GM', uid: gmUid || el.duenoUid || ''}, deTokenId: ''};
}
/* Lo que el duelo le pide al GM cuando la zona es suya, sin un creep detrás (el lado con `ref` vacío): solo publicar su tirada de daño (la Mesa y
   'tirada-registrada', de donde la recoge el duelo). Va en `hooksLocal` del mapa (js/14), en la pantalla del GM. */
function zonaGmHooksDuelo(lado){
  if(!lado || lado.tipo !== 'creep' || lado.ref || !soyGM) return null;
  return {soy: l => !!(l && l.tipo === 'creep' && !l.ref && soyGM),
    registrarTirada: (origen, r) => { mesaPublicar(origen, {...r, quien: 'GM', desde: 'gm'}); window.dispatchEvent(new CustomEvent('tirada-registrada', {detail: {origen, r}})); }};
}
/* 📣 El daño directo de una zona, avisado a quien lo recibe (dueño, 2026-11-19, P245: «si te entra un daño directo, te tiene que aparecer una
   notificación que diga, te ingresó tanto de daño por tal razón»). Lo que el cartel aplica solo —el número fijo (sin dados), la diferencia sola o el
   daño de un token oculto— le llega a quien maneja al que lo recibe (su jugador; el GM, un creep) como «Te entraron N de daño por <zona>», con la
   cuenta si la Defensa (o la Defensa especial, la resistencia, la Suela gruesa o un escudo) frenó algo. Si lo resolvió esa misma pantalla, va en el
   cartel de la zona (el veredicto); si no, un Aviso al centro (el momento, con `aviso`). Y queda en la Mesa y en la Crónica. */
function zonaDanoCuenta(monto, r, o){
  if(r.invulnerable) return {entro: 0, cuenta: 'Invulnerable: no entró nada', frenoAlgo: true};
  const entro = Combatiente.danoAVida(r), resta = [];
  // 🛡 Aguante de trinchera (2026-11-21 a la Defensa especial; 2026-11-22 también a la Defensa, que antes iba sumado adentro de «Defensa N»): aparte.
  const trinZ = Combatiente.trincheraEnPartes(r.defPartes), trinV = trinZ ? trinZ.v : 0;
  const defBase = num(r.defensa) - num(o.resElem) - num(o.suela) - (o.ignoraDef ? num(o.armadmg) : 0) - trinV;
  if(!o.ignoraDef && defBase > 0) resta.push(`Defensa ${fmt(defBase)}`);
  if(o.ignoraDef && num(o.armadmg) > 0) resta.push(`Defensa especial ${fmt(o.armadmg)}`);
  if(trinV > 0) resta.push(`🛡 Aguante de trinchera${trinZ.esp ? ' (a la Defensa especial)' : ''} ${fmt(trinV)}`);
  if(num(o.resElem) && o.elZ) resta.push(Combatiente.resElementalCuenta(o.elZ, num(o.resElem)));   // «resistencia al fuego 2» (2026-11-23)
  if(num(o.suela) > 0) resta.push(`Suela gruesa ${fmt(o.suela)}`);
  if(num(r.arcano) > 0) resta.push(`Armadura arcana ${fmt(r.arcano)}`);
  if(num(r.mitiMiti) > 0) resta.push(`${r.mitiMitiNombre || 'otro'} se llevó ${fmt(r.mitiMiti)}`);
  const esc = num(r.absorbido) - num(r.arcano) - num(r.vida);
  if(esc > 0) resta.push(`escudo ${fmt(esc)}`);
  return {entro, frenoAlgo: resta.length > 0, cuenta: resta.length ? `${fmt(monto)} − ${resta.join(' − ')} = ${fmt(entro)}` : (o.ignoraDef ? 'directo a la vida' : 'nada lo frenó')};
}
/* 📣 El mismo aviso para todo daño directo que el mapa aplica solo (dueño, 2026-11-19, P246: «ponele a todos el mismo aviso»): el daño fijo de una
   zona, el Terreno incendiado, la Maldición tormentosa, el Tendón cortado, lo que se lleva quien protege (Miti-Miti / Escudo humano), los saltos del
   rayo, el Espejito y el Orbe salvaje con 1. o = {nombre (por qué: «la Nube tóxica», «el Terreno incendiado»…), icono, cz (zonaDanoCuenta),
   tipoTxt (« de fuego»), enCartel (solo la zona: si lo resolvió esta pantalla, va en el veredicto del cartel), mesa (false: la línea ya la escribe
   quien llama), estilo (de la línea de la Mesa), detalle (algo más para la Mesa)}. A quien maneja al que lo recibe (el jugador del personaje aunque
   el GM tenga 🎮 el control; un creep, las pantallas del GM): el Aviso al centro con «Entendido» (también si es esta misma pantalla, salvo el cartel
   de la zona); la línea en la Mesa (no si está oculto) y la Crónica. */
async function danoDirectoAvisar(t, o){
  if(!t || !o || !o.cz || !fbUsuario) return;
  const cz = o.cz, nombreZ = o.nombre || 'la zona', quien = zonaQuienPublico(t, true), icono = o.icono || '💔';   // (🙈 P326: uno escondido, «Un personaje oculto»)
  const cuantos = `${cz.entro === 1 ? 'entró 1' : `entraron ${fmt(cz.entro)}`} de daño${o.tipoTxt || ''}`;
  // 😈 (P420) Lo que le pasa a quien le pegó a alguien oculto (el Espejito, el Orbe salvaje): la mini explicación y al final del turno (js/130).
  const fin = o.ocultoFin && typeof ocultoFinDatos === 'function' ? ocultoFinDatos(o.ocultoFin.que, {...o.ocultoFin, n: cz.entro, quien, creep: t.tipo === 'creep'}) : null;
  const texto = fin ? `${fin.explica} (${cz.cuenta})` : `${t.tipo === 'creep' ? `A ${quien} le` : 'Te'} ${cuantos} por ${nombreZ} (${cz.cuenta}).`;   // (un creep: el GM lo lee en tercera persona)
  const veredicto = {tono: cz.entro > 0 ? 'malo' : 'neutro', grande: cz.entro > 0 ? `💔 −${fmt(cz.entro)}` : '🛡 0', chico: texto};
  const gms = []; for(const [uid, m] of miembros) if(m && m.gm) gms.push(uid);
  const para = t.tipo === 'creep' ? gms : [zonaVenenoJugador(t)].filter(Boolean);
  let otros = para;
  if(o.enCartel && para.includes(fbUsuario.uid) && zonaBanner){ zonaBanner.veredicto = veredicto; otros = para.filter(u => u !== fbUsuario.uid); }   // lo resolvió acá: en el cartel de la zona
  if(o.mesa !== false && !t.oculto) try{ await mesaLinea(`${icono} ${quien} · ${nombreZ}: le ${cuantos} (${Combatiente.resSinNumero(cz.cuenta)})${o.detalle ? ` · ${o.detalle}` : ''}`, o.estilo || 'recordatorio'); }catch(err){}   // (la Mesa la ven todos: sin el número de su resistencia, P297)   // (a uno oculto, la Mesa —la ven todos— no lo nombra)
  if(otros.length)
    momentoAbrir({tipo: 'zona-dano', icono, titulo: `${quien} · ${nombreZ}`, estado: 'listo', resultado: `Le ${cuantos} (${cz.cuenta}).`,
      datos: {paraUids: otros, aviso: true, tituloAviso: o.titulo || nombreZ.replace(/^(el|la|los|las|tu|su) /i, '').replace(/^./, c => c.toUpperCase()), textoAviso: texto, veredicto: {...veredicto, chico: cz.cuenta}, ...(t.oculto && t.tipo === 'creep' ? {soloGM: true} : {}), ...(fin ? {finTurno: fin.finTurno} : {})}});
}
// El daño fijo de una zona (P245): el mismo aviso, en el cartel de la zona si lo resolvió esta pantalla.
function zonaDanoAvisar(t, el, monto, cz, tipoTxt){
  return danoDirectoAvisar(t, {nombre: el.zonaNombre || 'la zona', titulo: el.zonaNombre || 'la zona', cz, tipoTxt, enCartel: true});
}
// Atajo para los daños directos: la cuenta (con lo que lo frenó) y el aviso. res = lo que devuelve danioPj/danioCreep/danioInv.
function danoDirectoCuentaYAviso(t, monto, res, o){
  if(!res || !res.r) return null;
  const cz = zonaDanoCuenta(monto, res.r, {ignoraDef: o.ignoraDef !== false, armadmg: 0, resElem: num(o.resElem), elZ: o.elZ || '', suela: 0});
  danoDirectoAvisar(t, {...o, cz}).catch(err => console.error('El aviso del daño directo:', err));
  return cz;
}
/* Lo que dice el cartel de una zona ANTES de resolverla (qué se resiste y con qué, o qué le entra y quién tira el daño) → {icono, titulo, texto, boton}.
   Lo usan el cartel de siempre (renderZonaBanner) y el renglón de la zona dentro de «▶ Empieza tu turno» (zonaInicioRenglon, 2026-11-22). */
function zonaIconoDe(el){ return typeof esHielo === 'function' && esHielo(el) ? '🧊' : el.zonaDanoTipo === 'de fuego' || (!el.zonaEstado && !el.zonaDanoTipo) || zonaDeTrampaDeFuego(el) ? '🔥' : '🌫'; }
// 🔥 (2026-11-25) La zona que deja una trampa de fuego (la Mina napalm, que ahora lleva su zonaEstado con cómo pega): sigue con su 🔥.
function zonaDeTrampaDeFuego(el){ if(!el || !el.trampa || !el.zona) return false; try{ return (JSON.parse(el.trampaEstado || '{}') || {}).elemento === 'fuego'; }catch(err){ return false; } }   // 🔥 solo para el fuego (o una zona vieja de puro daño)
function zonaCartelAntes(el, t, pasos){
  const icono = zonaIconoDe(el), nombreT = t.oculto ? 'Alguien' : nombreDe(t), nombreZ = el.zonaNombre || 'Zona';
  const stat = el.zonaResistStat ? (ZONA_STAT_LABEL[el.zonaResistStat] || el.zonaResistStat) : '';
  if(stat){
    // Qué se resiste, a la vista antes de tirar (dueño, 2026-10-04, norma general). Resistir una zona evita todo: el daño y lo que deja.
    let spec = null; try{ spec = el.zonaEstado ? JSON.parse(el.zonaEstado) : null; }catch(err){}
    const que = [...(spec && spec.nombre ? [EstadosAplicar.texto(spec)] : []), ...(el.zonaDanoDif ? [`el daño (la diferencia de las tiradas${el.zonaDano ? ' + ' + el.zonaDano : ''})`] : el.zonaDano ? [`${el.zonaDano} de daño${el.zonaDanoTipo ? ' ' + el.zonaDanoTipo : ''}`] : [])].join(' y ') || 'lo que deja la zona';
    const pasosZ = Math.max(1, num(pasos) || 1);   // el hielo: una tirada por paso; a la primera que falla, le pasa
    const porPaso = spec && spec.tiraPaso ? (pasos ? ` Dio ${pasosZ} paso${pasosZ === 1 ? '' : 's'} sobre ${nombreZ}: ${pasosZ === 1 ? 'una tirada' : `una tirada por paso; a la primera que falla, ${spec.nombre ? 'queda ' + spec.nombre : 'le pasa'}`}.` : ` ${nombreZ} apareció bajo sus pies.`) : '';
    return {icono, titulo: `${nombreZ}: le toca a ${nombreT}`, texto: `Para resistir: ${que}. Tirá ${stat}: si resiste, no le pasa nada.${porPaso}`,
      boton: `🎲 Tirar ${stat} para resistir ${spec && spec.nombre ? spec.nombre : 'la zona'}`};
  }
  // 🔥 Qué le entra y quién tira el daño (2026-11-21: antes decía «No hay nada que tirar» y después se tiraba el 3d4 del Muro de fuego).
  let quienTira = '', tiraAca = false;
  try{ const q = zonaDanoQuien(el), tq = q.deTokenId ? tokens.get(q.deTokenId) : null; quienTira = tq && tq.oculto && !soyGM ? '' : q.yo.nombre;
    if(typeof zonaOcultaDe === 'function' && zonaOcultaDe(t)){ quienTira = ''; tiraAca = true; }   // 🙈 (P345; P449 b: también la zona de un aliado) escondido: se tira en su pantalla
  }catch(err){}
  // 🔥 Lo que frena el daño (2026-11-23, dueño: «si bien no se resiste, el daño sí lo frena la resistencia al fuego»): la resistencia a su elemento
  // de quien lo recibe (un personaje: su resumen; un creep, solo en la pantalla del GM), la Defensa o la Defensa especial y la Suela gruesa.
  let elZ = Combatiente.elementoDe(el.zonaDanoTipo || '');   // (🔥 P338, dueño 2026-11-25: al terreno incendiado también lo frena, en parte, la resistencia al fuego)
  if(!elZ && el.trampa){ try{ elZ = (JSON.parse(el.trampaEstado || '{}') || {}).elemento || ''; }catch(err){} }   // (como zonaResolverBanner)
  // 🔥 El número, solo para su bando (P297, dueño, 2026-11-23: «que el equipo rival no vea el número, pero que sí diga resistente al fuego»): el GM
  // ve el de los creeps; un jugador, el de los personajes. El rival lee «(es resistente)» / «es inmune» sin cuánto; de un creep, solo lo que los
  // jugadores ya descubrieron (`revelado`, js/89).
  const verNum = Combatiente.verResDe(soyGM, t.tipo);
  let resZ = null;
  try{
    if(elZ && t.tipo === 'creep'){
      const sc = soyGM ? creepPrivadoDe(t.fichaId) : null;
      if(sc) resZ = num(CreepCalculo.resElemental(sc, elZ));
      else{ const rv = ((vinculo(t) || {}).revelado || {})[elZ]; resZ = rv === 'inmune' ? 99 : rv === 'resistente' ? 1 : rv === 'debil' ? -1 : null; }
    }
    else if(elZ && !String(t.fichaId || '').includes(SEP_INVOCACION)){ const f = fichasPub.get(t.fichaId); if(f && f.resumen) resZ = num(f.resumen['res' + elZ]); }
    // 🐝 (P331, dueño 2026-11-24) una invocación: su propio número (lo leído de la ficha de su dueño; si todavía no se leyó, se pide para la próxima)
    else if(elZ && esInvToken(t)){ const inv = invLeidas.get(String(t.fichaId)); if(inv && typeof InvCalculo !== 'undefined') resZ = num(InvCalculo.statValor(inv, 'res' + elZ)); else invLeerDeToken(t); }
  }catch(err){}
  const suelaZ = suelaFrena(el) && verNum ? Math.max(0, statPiesDe(t, 'suelagruesa')) : 0;
  const texto = typeof ZonaDetalle !== 'undefined' && ZonaDetalle.sinTiradaTexto ? ZonaDetalle.sinTiradaTexto(el, {estadoTexto: sp => EstadosAplicar.texto(sp), quienTira: t.oculto ? null : quienTira,
      elemento: elZ, res: t.oculto ? null : resZ, suela: t.oculto ? 0 : suelaZ, sinNumero: !verNum, tiraAca})
    : 'No hay nada que tirar: se aplica lo que deja la zona.';
  const conDados = !!el.zonaDano && /d/i.test(String(el.zonaDano)) && !t.oculto;
  // 🌋 (2026-11-25) Una vez por paso: cuántos pasos dio adentro = cuántas veces le pega.
  const pasosN = Math.round(num(pasos));
  const porPasoTxt = zonaSpecDe(el).porPaso && pasosN > 1 ? ` Dio ${pasosN} pasos sobre ${nombreZ}: le pega una vez por paso (${pasosN} veces).` : '';
  return {icono, titulo: `${nombreZ}: le toca a ${nombreT}`, texto: texto + porPasoTxt, boton: 'Aplicar', botonInicio: conDados ? `${icono} Tirar el daño (${el.zonaDano})` : `${icono} Aplicar`};
}
/* 🪟 Los carteles de las zonas no se encima al cuadro del duelo (cola, dueño 2026-12-01: «revisar todo este caso de los menús superpuestos»). Los
   carteles van siempre por encima del cuadro (comun/aviso-combate.js, para que no queden tapados); el de una zona, en cambio, espera a que el cuadro
   que está abierto en esta pantalla se cierre (solo, con «Listo, cerrar» o minimizado), como el «misil N de M» (js/13). Así, si caen dos en el Muro
   de fuego a la vez, el cartel del segundo sale cuando terminó el cuadro del primero. */
let zonaEsperaCuadroT = 0;
function zonaCuadroOcupado(){
  if(typeof dueloCuadroAbierto !== 'function' || !dueloCuadroAbierto()) return false;
  AvisoCombate.cartel('zona', null);
  if(!zonaEsperaCuadroT) zonaEsperaCuadroT = setTimeout(() => { zonaEsperaCuadroT = 0; renderZonaBanner(); }, 400);
  return true;
}
/* 🪟 Directo al cuadro del duelo (misma tarea): una zona cuya única tirada es el daño con dados (sin resistir: el Muro de fuego, el Chorro de lava) ya
   no muestra antes «le toca a X» con su botón: va derecho al cuadro, donde quien la puso tira el daño con su botón (nada se tira solo). */
function zonaDirectoAlCuadro(el, t){
  if(!el || !t || el.zonaResistStat || el.zonaDanoDif || !el.zonaDano || !/d/i.test(String(el.zonaDano)) || t.oculto || typeof danoDuelo !== 'function') return false;
  if(zonaSpecDe(el).tiraPaso) return false;
  try{ if(typeof zonaOcultaDe === 'function' && zonaOcultaDe(t) && zonaDanoQuien(el).yo.tipo === 'creep') return false; }catch(e){ return false; }   // 🙈 (va por el cartel, marcado)
  return true;
}
function renderZonaBanner(){
  // Con la estética del cuadro del duelo (2026-10-03, pedido del dueño: unificar los carteles de combate): comun/aviso-combate.js.
  if(!zonaBanner){ AvisoCombate.cartel('zona', null); return; }
  if(!zonaBanner.enInicio && (zonaBanner.resultado || !zonaBanner.tirando) && zonaCuadroOcupado()) return;   // 🪟 hay un cuadro del duelo abierto: espera (el de antes y el resultado)
  // ▶ Una zona de «al empezar su turno» resuelta desde su renglón de «Empieza tu turno» (2026-11-22): sin cartel propio; el resultado vuelve a esa ventana.
  if(zonaBanner.enInicio){
    if(!zonaBanner.resultado) return;
    const b = zonaBanner; zonaBanner = null;
    AvisoCombate.cartel('zona', null);
    b.enInicio({resultado: b.resultado, veredicto: b.veredicto || null});
    zonaMostrarSiguiente();
    return;
  }
  // Con el resultado ya puesto se muestra aunque la zona se haya borrado (2026-10-05: en su último turno se va apenas la resuelven).
  const el = elementos.get(zonaBanner.elId) || (zonaBanner.resultado ? zonaBanner.el : null), t = tokens.get(zonaBanner.tokenId) || (zonaBanner.resultado ? zonaBanner.t : null);
  if(!el || !el.zona || !t){ zonaBanner = null; zonaMostrarSiguiente(); return; }   // se borró la zona o el token mientras esperaba
  const icono = zonaIconoDe(el);
  // Su momento (P146): los demás lo ven en la esquina mientras se resuelve, y el resultado al final.
  if(!zonaBanner.resultado && !zonaBanner.momentoP) zonaBanner.momentoP = zonaMomentoAbrir(el, t);
  const nombreT = t.oculto ? 'Alguien' : nombreDe(t), nombreZ = el.zonaNombre || 'Zona';
  if(zonaBanner.resultado){
    AvisoCombate.cartel('zona', {icono, titulo: `${nombreZ} · ${nombreT}`, texto: zonaBanner.resultado, veredicto: zonaBanner.veredicto || null,
      botones: [{texto: 'Listo', id: 'zona-banner-ok', alClic: () => { zonaBanner = null; zonaMostrarSiguiente(); }}]});
  }else{
    if(zonaDirectoAlCuadro(el, t)){ AvisoCombate.cartel('zona', null); if(!zonaBanner.arrancado) zonaResolverBanner(); return; }   // 🪟 sin cartel: derecho al cuadro del duelo
    const a = zonaCartelAntes(el, t, zonaBanner.pasos);
    AvisoCombate.cartel('zona', {icono, titulo: a.titulo, texto: a.texto, botones: [{texto: a.boton, id: 'zona-banner-ir', alClic: zonaResolverBanner}]});
  }
}
/* 🙈 Quién recibe, como lo ven todos (la Crónica y la Mesa): uno oculto, «Alguien»; uno escondido (en Sigilo, en la niebla…) para el bando rival, «un
   personaje oculto» sin nombre (P326, dueño, 2026-11-24: «que se revele que hay alguien ahí pero no se descubra»; 2026-11-25, para lo que el mapa
   aplica solo —el terreno incendiado, el daño fijo de una zona—; el daño con dados en el cuadro del duelo sigue en la cola). */
function zonaQuienPublico(t, mayuscula){
  if(!t) return '';
  if(t.oculto) return 'Alguien';
  const esc = t.tipo !== 'creep' && typeof escondidoDe === 'function' ? escondidoDe(zonaIdDe(t)) : null;   // (un personaje o una invocación; un creep escondido, como antes)
  // 🙈 (P342 c, 2026-11-25) lo que su pantalla publica de él en una zona va marcado (js/130): lo ven solo los suyos, así que lo nombra.
  if(esc) return typeof zonaOcultaMarcando === 'function' && zonaOcultaMarcando(t) ? nombreDe(t) : `${mayuscula ? 'Un' : 'un'} personaje oculto`;
  return nombreDe(t);
}
// 🙈 (P342 c) la Crónica «… está en <zona>» de uno escondido, solo para su bando (js/130, zonaOcultaSinc).
// 🪟 (P428) Las tarjetas que abrió ESTA pantalla: las de la misma cuenta que no están acá y siguen «tirando» al entrar quedaron huérfanas (js/16).
const zonaMomentosMios = new Set();
const zonaMomentoAbrir = (el, t) => { const f = () => momentoAbrir({tipo: 'zona', icono: zonaIconoDe(el), titulo: `${zonaQuienPublico(t, true)} está en ${el.zonaNombre || 'la zona'}…`, estado: 'tirando', resuelve: fbUsuario.uid, datos: {centro: true}})
    .then(id => { if(id) zonaMomentosMios.add(id); return id; });
  return typeof zonaOcultaSinc === 'function' ? zonaOcultaSinc(t, f) : f(); };
/* ▶🔥 La zona como un renglón más de «▶ Empieza tu turno» (dueño, 2026-11-22, opción A: «esta superposición de menús no me gusta»). Antes, al empezar
   el turno de alguien parado en el Muro de fuego, salían dos carteles a la vez y encimados: «Empieza tu turno» y «Muro de fuego: le toca a…». Ahora,
   si a ese token le sale la ventana «Empieza tu turno» en esta pantalla (un personaje o una invocación, a quien lo maneja), las zonas de «al empezar su
   turno» (`alEmpezar`) no abren cartel: van como renglones de esa ventana, cada una con su botón (js/16, inicioVentana). El botón se habilita después
   de «✔ Aplicar» (primero lo del turno, después la zona: P274) y, mientras se tira el daño en el cuadro del duelo, la ventana se esconde (no lo tapa) y
   vuelve con el resultado. Un creep (no tiene esa ventana) y cualquier caso en que la ventana no llegue (15 s) siguen con el cartel de siempre. */
let zonaJuntar = null;                    // mientras zonasAlEmpezarTurno revisa: las zonas que encontró, en vez de encolarlas
const zonaInicioEspera = new Map();       // tokenId → {elIds, timer}: esperando que llegue su «Empieza tu turno»
function zonaInicioOfrecer(tokenId, elIds){
  const t = tokens.get(tokenId);
  const conVentana = t && t.tipo !== 'creep' && typeof inicioTurnoTarjetaSobra === 'function' && inicioTurnoTarjetaSobra(tokenId) && typeof inicioZonasSumar === 'function';
  const encolar = ids => ids.forEach(id => { const el = elementos.get(id), tk = tokens.get(tokenId); if(!el || !tk) return;
    if(zonaSoloSuma(el, tk)) zonaRenovarEstado(tk, {nombre: zonaSpecDe(el).nombre, stacks: 1}, el, 'sumaUno');   // ☠ ya envenenado: +1 stack (no un duelo)
    else zonaEncolar(el, tk); });
  if(!conVentana || (typeof inicioYaCerrado === 'function' && inicioYaCerrado(tokenId))){ encolar(elIds); return; }
  if(inicioZonasSumar(tokenId, elIds)) return;   // la ventana ya estaba abierta
  const ya = zonaInicioEspera.get(tokenId);
  if(ya) clearTimeout(ya.timer);
  const ids = [...new Set([...(ya ? ya.elIds : []), ...elIds])];
  zonaInicioEspera.set(tokenId, {elIds: ids, timer: setTimeout(() => { const e = zonaInicioEspera.get(tokenId); zonaInicioEspera.delete(tokenId); if(e) encolar(e.elIds); }, 15000)});
}
// Lo que esperaba a la ventana de ese token (js/16 la pide al abrirla).
function zonaInicioTomar(tokenId){
  const e = zonaInicioEspera.get(tokenId);
  if(!e) return [];
  clearTimeout(e.timer); zonaInicioEspera.delete(tokenId);
  return e.elIds;
}
// El renglón: qué dice y qué botón lleva; abre el momento de la zona (los demás lo ven en la Crónica mientras espera).
function zonaInicioRenglon(elId, tokenId){
  const el = elementos.get(elId), t = tokens.get(tokenId);
  if(!el || !el.zona || !t) return null;
  // ☠ (P295, 2026-11-25) Ya tiene el estado de la nube: sin tirada, le suma 1 stack (el cartel de «Aplicar / Resolver a mano» sale al tocar el botón).
  if(zonaSoloSuma(el, t)){ const nom = zonaSpecDe(el).nombre;
    return {elId, tokenId, icono: zonaIconoDe(el), nombre: el.zonaNombre || 'Zona', texto: `Ya tiene ${nom}: la nube no le tira ni le hace daño, le suma 1 stack de ${nom}.`, boton: `☠ Sumar 1 stack de ${nom}`, estado: 'pend', suma: true}; }
  const a = zonaCartelAntes(el, t, 0);
  return {elId, tokenId, icono: a.icono, nombre: el.zonaNombre || 'Zona', texto: a.texto, boton: el.zonaResistStat ? a.boton : (a.botonInicio || a.boton), estado: 'pend', momentoP: zonaMomentoAbrir(el, t)};
}
// El botón del renglón: lo mismo que el cartel de siempre (zonaResolverBanner), sin cartel. → Promise {resultado, veredicto} | null (no se pudo empezar).
function zonaInicioResolver(z){
  return new Promise(ok => {
    const el = elementos.get(z.elId), t = tokens.get(z.tokenId);
    if(!el || !el.zona || !t){ ok({resultado: 'La zona (o el token) ya no está: no pasa nada.'}); return; }
    if(z.suma || zonaSoloSuma(el, t)){ const nom = zonaSpecDe(el).nombre;   // ☠ +1 stack (con su cartel de «Aplicar / Resolver a mano»)
      zonaSumarStack(t, {nombre: nom, stacks: 1}, el, el.zonaNombre || 'la zona').then(r => ok({resultado: r === false ? `${nom}: se resuelve a mano.` : `${nom}: +1 stack (ya lo tenía; sin tirada).`})); return; }
    if(zonaBanner){ toast('Esperá: se está resolviendo otra zona'); ok(null); return; }
    if(typeof zonaEsDueloPara === 'function' && zonaEsDueloPara(el, t)){ zonaDueloPedir(el, t); ok({resultado: 'Se resuelve en el cuadro del duelo.'}); return; }
    zonaBanner = {elId: z.elId, tokenId: z.tokenId, el, t, resultado: null, pasos: 0, pisa: null, momentoP: z.momentoP, enInicio: ok};
    zonaResolverBanner().catch(err => {
      console.error('La zona al empezar el turno:', err);
      if(zonaBanner && zonaBanner.enInicio === ok){ zonaBanner = null; ok({resultado: 'No se pudo resolver: resolvela a mano.'}); zonaMostrarSiguiente(); }
    });
  });
}
/* 🙈 (P342 c, 2026-11-25) Uno escondido (en Sigilo, en la niebla…): todo lo que esta pantalla publica mientras resuelve su zona (la tirada para resistir,
   la de la zona, la chance, el daño fijo, el estado, el aviso y la Crónica) lo ven solo su bando y el GM con 👁 (js/130, zonaOcultaCon). */
function zonaResolverBanner(){
  const b = zonaBanner, t = b ? tokens.get(b.tokenId) : null;
  if(b && (b.tirando || b.arrancado)) return Promise.resolve();   // (ya se está resolviendo: un segundo clic no la vuelve a tirar)
  if(b) b.arrancado = true;
  const p = Promise.resolve(typeof zonaOcultaCon === 'function' ? zonaOcultaCon(t, zonaResolverBannerBase) : zonaResolverBannerBase());
  // 🪟 Si algo falla a mitad de camino, el cartel vuelve con el aviso (antes quedaba con el botón apagado y nada más salía en esta pantalla).
  return p.catch(err => {
    console.error('La zona:', err);
    if(zonaBanner === b && b && !b.enInicio && !b.resultado){ zonaBanner = {...b, tirando: false, resultado: 'No se pudo resolver: resolvela a mano.'}; renderZonaBanner(); }
    else if(b && b.enInicio) throw err;
  });
}
async function zonaResolverBannerBase(){
  if(!zonaBanner) return;
  const {elId, tokenId} = zonaBanner;
  const el = elementos.get(elId), t = tokens.get(tokenId);
  const bt = document.getElementById('zona-banner-ir'); if(bt) bt.disabled = true;
  if(!el || !t){ const fin = zonaBanner.enInicio; zonaBanner = null; if(fin) fin({resultado: 'La zona (o el token) ya no está: no pasa nada.'}); zonaMostrarSiguiente(); return; }
  zonaTiradaMarcar(elId, tokenId);   // 🔁 (cola 2026-11-25) que una recarga no la vuelva a ofrecer en esta ronda
  let resistio = false, diferencia = null;
  const partes = [];
  const quienTxt = zonaQuienPublico(t, true);   // 🙈 (P326, P295 2026-11-25) uno escondido, «Un personaje oculto» en la Mesa (antes, su nombre)
  const specZ = (() => { try{ return el.zonaEstado ? JSON.parse(el.zonaEstado) : null; }catch(err){ return null; } })();
  const veces = specZ && specZ.tiraPaso ? Math.max(1, Math.round(num(zonaBanner.pasos)) || 1) : 1;   // 🧊 una tirada por paso
  zonaBanner.tirando = true;
  // 🐝 Una invocación (2026-10-28): su stat y sus estados, de sus datos (los de su dueño no le sirven).
  const esInvZ = t.tipo === 'pj' && String(t.fichaId).includes(SEP_INVOCACION);
  let invZ = null;
  if(esInvZ && el.zonaResistStat){ try{ await bnCargarPiezas(); invZ = await invDeToken(t); }catch(err){ console.error('No se pudo leer la invocación para la zona:', err); } }
  if(el.zonaResistStat) for(let paso = 1; paso <= veces; paso++){
    const valor = t.tipo === 'creep' ? (() => { const sc = creepPrivadoDe(t.fichaId); return sc ? zonaStatCreep(sc, el.zonaResistStat) : 0; })()
      : esInvZ ? (invZ ? num(InvCalculo.statValor(invZ, el.zonaResistStat)) : 0)
      : (() => { const f = fichasPub.get(t.fichaId); return f && f.resumen ? num(f.resumen[el.zonaResistStat]) : 0; })();
    // La misma tirada de stat que en la ficha y GM Tools (comun/combatiente.js), con los estados de quien resiste.
    const estadosDe = t.tipo === 'creep' ? ((creepPrivadoDe(t.fichaId) || {}).estados || []) : esInvZ ? ((invZ || {}).estados || [])
      : (((fichasPub.get(t.fichaId) || {}).resumen || {}).estados || []);
    // La tirada de la zona (2026-10-02, P143): si la zona guarda el stat de quien la creó, se tira AHORA (cada exposición, una tirada
    // nueva); si no (zonas viejas, del GM o de trampas), vale el número fijo guardado.
    let contra = num(el.zonaResistValor), contraTxt = String(contra);
    if(el.zonaTiraStat && Number.isFinite(el.zonaTiraValor)){
      const rz = Combatiente.tirarStat(el.zonaTiraValor, [], el.zonaTiraStat);
      if(rz){
        contra = rz.total;
        const etqZ = ZONA_STAT_LABEL[el.zonaTiraStat] || el.zonaTiraStat;
        contraTxt = `${etqZ} ${rz.total}`;
        const ct = [...tokens.values()].find(x => x.fichaId === el.zonaCasteadorRef && x.tipo === el.zonaCasteadorTipo);
        const de = ct && !ct.oculto ? ` (de ${nombreDe(ct)})` : '';
        try{ mesaPublicar(`${el.zonaNombre || 'Zona'}${de} · ${etqZ}`, {formula: rz.formula, rolls: rz.rolls, mod: rz.mod, total: rz.total, quien: `${el.zonaNombre || 'Zona'}${de}`}); }catch(err){}
      }
    }
    const rd = Combatiente.tirarStat(valor, estadosDe, el.zonaResistStat);
    if(rd){
      const total = rd.total;
      resistio = el.zonaTiraStat && Number.isFinite(el.zonaTiraValor) ? total > contra : total >= contra;   // contra una tirada, el empate gana la zona; contra un número fijo, alcanza con llegar
      diferencia = Math.max(0, contra - total);
      try{ mesaPublicar(`${quienTxt} · ${ZONA_STAT_LABEL[el.zonaResistStat] || el.zonaResistStat}`, {formula: rd.formula, rolls: rd.rolls, mod: rd.mod, total}); }catch(err){}
      const tuyo = `${ZONA_STAT_LABEL[el.zonaResistStat] || el.zonaResistStat} ${total}`;
      const pre = veces > 1 ? `paso ${paso}: ` : '';
      partes.push(resistio ? `${pre}resistió (${tuyo} contra ${contraTxt})` : `${pre}no resistió (${tuyo} contra ${contraTxt})`);
    }
    if(!resistio){   // a la primera que falla, ahí le pasa (el hielo: se cae)
      // …y se queda donde se resbaló (dueño, 2026-10-17: «se queda donde se resbaló, no se desplaza»): vuelve a esa casilla y se le devuelven los
      // No2 de los pasos que no llegó a dar (lo de cada casillero; lo gratis o el terreno lento no se recuentan).
      const c = specZ && specZ.tiraPaso && zonaBanner.pisa ? zonaBanner.pisa[paso - 1] : null;
      if(c && (t.col !== c.col || t.fila !== c.fila)){
        try{
          t.col = c.col; t.fila = c.fila; pedirDibujo();
          await coleccionTokens().doc(tokenId).update({col: c.col, fila: c.fila});
          const cm = costoMoverDe(t), devolver = cm && num(cm.porCasillero) > 0 ? num(c.resto) * num(cm.porCasillero) : 0;
          if(devolver > 0){ if(t.tipo === 'creep') await gastarNitrosCreep(t.fichaId, -devolver); else await gastarNitros(t.fichaId, -devolver); }
          partes.push(`se resbaló en el paso ${paso}: queda ahí${devolver ? ` (le vuelven ${devolver} No2 de los pasos que no dio)` : ''}`);
        }catch(err){ console.error('No se pudo dejarlo donde se resbaló:', err); partes.push(`se resbaló en el paso ${paso} (ponelo ahí a mano)`); }
      }
      break;
    }
  }
  // El daño (2026-10-02, regla del dueño): quien resiste no recibe nada — ni el daño ni el estado. Con «la diferencia», el daño es
  // la tirada de quien la creó menos la de quien resiste (en un empate, 0: ni daño ni tirada extra).
  let danoHecho = 0;
  // 🌋 Una vez por paso (2026-11-25, el Chorro de lava): un golpe por cada paso que dio adentro (cada uno con su tirada y lo que lo frena).
  const golpes = specZ && specZ.porPaso && !specZ.tiraPaso ? Math.max(1, Math.round(num(zonaBanner.pasos)) || 1) : 1;
  if(!resistio && (el.zonaDano || el.zonaDanoDif)) for(let golpe = 1; golpe <= golpes; golpe++){
    if(golpe > 1 && tokenFueraDeCombate(tokenId)) break;   // 💀 cayó en el paso anterior: no le sigue pegando
    const n0 = partes.length;
    let monto = null;
    // 🎲 Con dados para tirar (y quien entra a la vista: a uno oculto el cuadro lo delataría), el daño va al cuadro del duelo (zonaDanoQuien).
    const formulaD = el.zonaDano ? (el.zonaDanoDif ? (num(diferencia) > 0 ? `${el.zonaDano}+${Math.round(num(diferencia))}` : '') : String(el.zonaDano)) : '';
    // 🙈 (P326 / P345, dueño 2026-11-25: «el daño de la zona del creep sobre el escondido lo tira la pantalla del escondido, visible solo para su bando»):
    // con uno escondido y la zona de un rival (un creep), no va al cuadro del duelo (que lo tira el GM): se tira acá y va con lo demás, marcado.
    // 🙈 P449 b (dueño, 2026-12-04: «la b»): también con la zona de un jugador (un aliado del escondido): lo tiraba quien la puso, en un duelo que veía el GM.
    const escondidoDeRival = typeof zonaOcultaDe === 'function' && !!zonaOcultaDe(t);
    const porDuelo = !!formulaD && /d/i.test(formulaD) && !t.oculto && !escondidoDeRival && typeof danoDuelo === 'function';
    if(porDuelo) monto = -1;   // (lo resuelve el duelo, más abajo)
    else if(el.zonaDanoDif){ monto = diferencia; if(monto > 0 && el.zonaDano){ const r = tirarDados(el.zonaDano); if(r) monto += r.total; } }   // la diferencia (+ lo que se le suma: el 1d4 del miasma, si la diferencia entró)
    else{ const r = tirarDados(el.zonaDano); if(r) monto = r.total;
      // (el escondido ve su tirada en la Mesa, solo su bando: va con la marca de la zona oculta)
      if(r && escondidoDeRival && /d/i.test(String(el.zonaDano))) try{ mesaPublicar(`${el.zonaNombre || 'Zona'} · el daño`, {formula: String(el.zonaDano), rolls: r.rolls, mod: r.mod, total: r.total, quien: el.zonaNombre || 'Zona'}); }catch(err){} }
    const tipoTxt = el.zonaDanoTipo ? ` ${el.zonaDanoTipo}` : '';
    // Una zona de HABILIDAD cuyo daño ignora la Defensa es daño de casteo: le resta la Defensa especial de quien lo recibe, como en el
    // duelo (dueloAplicarDano). Lo confirmó el dueño para el tóxico (P142, 2026-10-02). Las zonas del GM y de trampas, no.
    // Resistencia elemental (2026-10-04): el daño de un elemento resta la resistencia a ese elemento, y como es daño mágico también la Defensa especial.
    let elZ = Combatiente.elementoDe(el.zonaDanoTipo || '');   // (🔥 P338: al terreno incendiado también lo frena, en parte, la resistencia al fuego)
    if(!elZ && el.trampa){ try{ elZ = (JSON.parse(el.trampaEstado || '{}') || {}).elemento || ''; }catch(err){} }   // la zona que dejó una trampa: el elemento de la trampa
    if(porDuelo){
      const q = zonaDanoQuien(el), suela = suelaFrena(el) ? Math.max(0, statPiesDe(t, 'suelagruesa')) : 0;
      // La Defensa especial, como acá abajo: solo la de una zona de habilidad o con elemento (las del GM y de trampas sin elemento, no: «directo»).
      const directo = !!el.zonaIgnoraDef && (!!el.zonaDirecto || !(el.zonaCasteadorRef || elZ));
      const sinId = !!(specZ && ['Marcado', 'Herida sombría'].includes(String(specZ.nombre || '')));   // (si la zona ya deja ese estado, no dos veces)
      AvisoCombate.cartel('zona', null);   // (el cartel no tapa el cuadro del duelo: vuelve con el resultado)
      if(zonaBanner && zonaBanner.momentoP) zonaBanner.momentoP.then(mid => mid && momentoActualizar(mid, {resultado: `🎲 El daño (${formulaD}) lo tira ${q.yo.nombre}…`})).catch(() => {});
      let rd = null;
      try{
        // 🙈 (P342) el daño con dados de una zona contra uno escondido (P326) sigue como estaba: fuera de la marca (la parte del dueño de la zona, en la cola).
        const pedir = () => danoDuelo({yo: q.yo, deTokenId: q.deTokenId, aTokenId: tokenId, nombre: `${el.zonaNombre || 'Zona'}: el daño`, formula: formulaD,
          tipo: elZ || (el.zonaIgnoraDef ? 'arcano' : 'físico'), fisico: !el.zonaIgnoraDef, directo, esperar: true,
          danoExtra: {...(suela ? {suela} : {}), ...(sinId ? {sinIdentidad: true} : {})}});
        rd = await (typeof areaOcultaAfuera === 'function' ? areaOcultaAfuera(pedir) : pedir());
      }catch(err){ console.error('El daño de la zona en el cuadro del duelo:', err); rd = {falla: true}; }
      const dn = rd && rd.d && rd.d.dano;
      if(dn && dn.crudo !== undefined){
        danoHecho += num(dn.recibido);
        partes.push(`${fmt(num(dn.crudo))} de daño${tipoTxt} (lo tiró ${q.yo.nombre}; entraron ${fmt(num(dn.recibido))})`);
        if(num(dn.recibido) > 0 && typeof sigiloDelatarPorDano === 'function') await sigiloDelatarPorDano(tokenId, num(dn.recibido), el.zonaNombre || 'Zona').catch(err => console.error('El sigilo que se delata:', err));   // 🕶 (js/03)
      }else partes.push(`${formulaD} de daño${tipoTxt}: ${rd && rd.aMano ? 'se resolvió a mano' : 'no se tiró'} (en el cuadro del duelo)`);
    }
    const rz = porDuelo ? {res: 0, armadmg: 0} : await resistenciasDe(t, elZ);
    const armadmg = el.zonaIgnoraDef && !el.zonaDirecto && (el.zonaCasteadorRef || elZ) && Combatiente.frenaArmaduraMagica(elZ) ? rz.armadmg : 0;   // la directa (varitas) no la resta   // la Defensa especial: todo el daño especial, también el tóxico (2026-10-07)
    const resEl = (elZ ? rz.res : 0) + (suelaFrena(el) ? Math.max(0, statPiesDe(t, 'suelagruesa')) : 0);   // + Suela gruesa (pies, 2026-10-06): lo que pisás hace menos — solo lo que es solo del piso (2026-11-25)
    const idZ = elZ ? Combatiente.identidadElemento(elZ, ((vinculo(t) || {}).tipoCriatura), (((vinculo(t) || {}).resumen || {}).estados)) : null;   // ☀🌑 la luz ×1,5 a lo oscuro; lo siniestro, nada (2026-10-26)
    if(elZ && !porDuelo && monto > 0 && typeof inmuneCartelElemento === 'function') inmuneCartelElemento(t, elZ, rz.res, idZ);   // 🛡 «INMUNE A LO TÓXICO…» flotando sobre el token (js/121, 2026-11-20)
    if(idZ && idZ.mult !== 1 && monto > 0){ monto = Math.ceil(monto * idZ.mult); partes.push(idZ.txt); }
    const agZ = monto > 0 && typeof aguaRayo === 'function' ? aguaRayo(t, elZ, monto) : null;   // 💧 en el agua, el rayo ×1,5 (js/50)
    if(agZ && agZ.txt){ monto = agZ.monto; partes.push(agZ.txt); }
    if(monto > 0){
      try{
        let res = null;
        const frenaEspZ = !!(el.zonaIgnoraDef && !el.zonaDirecto && (el.zonaCasteadorRef || elZ) && Combatiente.frenaArmaduraMagica(elZ));   // 🛡 Aguante de trinchera: va a la Defensa especial cuando es lo que frena (js/10; 2026-11-21)
        const oZ = {magico: !!(elZ || el.terrenoFuego || (el.zonaIgnoraDef && el.zonaCasteadorRef)), ...(frenaEspZ ? {frenaEsp: true} : {})};   // el Orbe de absorción (js/26)
        if(t.tipo === 'creep') res = await danioCreep(t, String(monto), !!el.zonaIgnoraDef, armadmg, resEl, oZ);
        else if(puedoMover(t)) res = await (String(t.fichaId).includes(SEP_INVOCACION) ? danioInv : danioPj)(t, String(monto), !!el.zonaIgnoraDef, armadmg, resEl, oZ);
        const suelaZ = suelaFrena(el) ? Math.max(0, statPiesDe(t, 'suelagruesa')) : 0;
        const cz = res && res.r ? zonaDanoCuenta(monto, res.r, {ignoraDef: !!el.zonaIgnoraDef, armadmg, resElem: resEl - suelaZ, suela: suelaZ, elZ}) : null;
        if(cz) partes.push(`${monto} de daño${tipoTxt} (${cz.cuenta}): entraron ${fmt(cz.entro)}`);
        else{ const freno = [...(armadmg > 0 ? [`${armadmg} de Defensa especial`] : []), ...(resEl ? [Combatiente.resElementalTxt(elZ, resEl)] : [])];
          partes.push(`${monto} de daño${tipoTxt}${freno.length ? ` (− ${freno.join(' − ')})` : ''}`); }
        danoHecho += res && res.r ? num(res.r.recibido) : monto;   // lo que llegó a la vida (escudos y Defensa especial ya restados)
        if(cz) await zonaDanoAvisar(t, el, monto, cz, tipoTxt).catch(err => console.error('El aviso del daño de la zona:', err));   // 📣 (P245)
        if(res && res.r && !res.r.invulnerable && typeof sigiloDelatarPorDano === 'function'){   // 🕶 (js/03, 2026-11-01)
          // 🙈 (P342) si se delata, el «salió del sigilo» va a la vista y lo que sigue también (como el duelo oculto, js/13).
          const delatar = () => sigiloDelatarPorDano(tokenId, Math.max(0, num(res.previo) - num(res.nuevo)), el.zonaNombre || 'Zona');
          const sali = await (typeof areaOcultaAfuera === 'function' ? areaOcultaAfuera(delatar) : delatar()).catch(err => { console.error('El sigilo que se delata:', err); return false; });
          if(sali && typeof areaOcultaDelatado === 'function') areaOcultaDelatado();
        }
        // (si la zona ya deja ese mismo estado —Destello revelador, antes Luz para los suyos: Marcado—, no se pone dos veces; 2026-10-26, visto en el mapa)
        if(idZ && idZ.estado && danoHecho > 0 && !(res && res.r && res.r.invulnerable) && !(specZ && String(specZ.nombre || '') === idZ.estado.nombre)){   // ☀ Marcado · 🌑 Herida sombría
          try{
            if(t.tipo === 'creep') await modificarCreep(t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, idZ.estado));
            else await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec: idZ.estado, origen: el.zonaNombre || 'Zona'});
            partes.push(idZ.estado.nombre === 'Marcado' ? 'Marcado (la luz)' : 'Herida sombría (no se cura)');
          }catch(err){ console.error('La identidad del elemento:', err); partes.push(`${idZ.estado.nombre} (aplicalo a mano)`); }
        }
      }catch(err){ console.error('No se pudo aplicar el daño de la zona:', err); partes.push(`${monto} de daño${tipoTxt} (aplicalo a mano)`); danoHecho += monto; }
    }else if(monto === 0) partes.push('sin daño');
    if(golpes > 1 && partes.length > n0) partes[n0] = `paso ${golpe}: ${partes[n0]}`;
  }
  // ⚡ El daño eléctrico de la estela del elemental de rayo salta (js/171, 2026-12-15): a los rivales cerca y por el agua.
  if(danoHecho > 0 && specZ && specZ.salta && typeof estelaRayoSalta === 'function'){
    const txt = await estelaRayoSalta(tokenId, el, danoHecho).catch(err => { console.error('El salto del rayo de la estela:', err); return ''; });
    if(txt) partes.push(txt);
  }
  // Si el daño entró: la tirada extra (ej. 1d20) con el texto de qué significa cada resultado, en la Mesa y en el cartelito. Aplicar lo que
  // salga queda a mano.
  // 🎲 La de un personaje la tira quien la creó, en su pantalla (2026-10-22, dueño: js/66); las demás, como siempre.
  const extraDe = danoHecho > 0 && el.zonaTiraExtra && typeof zonaExtraPedir === 'function' ? await zonaExtraPedir(el, quienTxt, t) : '';
  if(extraDe) partes.push(`🎲 ${el.zonaTiraExtra}: lo tira ${extraDe}`);
  else if(danoHecho > 0 && (el.zonaTiraExtra || el.zonaNota)){
    const r = el.zonaTiraExtra ? tirarDados(el.zonaTiraExtra) : null;
    if(r){
      try{ if(el.zonaNota) mesaConTexto(el.zonaNota); mesaPublicar(`${quienTxt} · ${el.zonaNombre || 'Zona'}`, {formula: r.formula || el.zonaTiraExtra, rolls: r.rolls, mod: r.mod, total: r.total}); }catch(err){}
      // 🎲→◎ (2026-10-22, js/66): si la tabla «según la tirada» dice algo, quien lo recibe lo acepta en su pantalla (nunca en silencio)
      const toca = typeof zonaExtraAplicarDirecto === 'function' ? await zonaExtraAplicarDirecto(el, quienTxt, t, r.total) : '';
      partes.push(`🎲 ${el.zonaTiraExtra}: ${r.total}${toca ? ` → ${toca} (lo acepta quien lo recibe)` : el.zonaNota ? ` — ${el.zonaNota}` : ''}`);
    }else if(el.zonaNota) partes.push(el.zonaNota);
  }
  if(el.zonaEstado && !resistio){
    let spec = null; try{ spec = JSON.parse(el.zonaEstado); }catch(err){}
    // Un estado con chance (2026-10-07, Varita de miasma: 50 % de Veneno): se tira a la vista; si no sale, no entra.
    // 🎲 A la vista (#19 de docs/auditoria-tiradas.md, dueño, 2026-11-19: «aunque se tire sola, debe aparecer la instancia de chance de que salga, se
    // debe ver el dado rodando y el resultado»): sigue saliendo sola, pero con su momento en el cartel (zonaChanceAVista).
    const ch = spec && spec.nombre ? Combatiente.chanceDado(num(spec.pct)) : null;
    if(ch){
      const sale = await zonaChanceAVista(el, t, spec, ch, quienTxt);
      partes.push(`${spec.nombre} ${Combatiente.chanceTexto(num(spec.pct))}: ${sale ? 'salió' : 'no salió'}`);
      if(!sale) spec = null;
    }
    // ☠ El Veneno, con su cartel «Aplicar» / «Resolver a mano» (2026-10-31, dueño; ver zonaVenenoPreguntar).
    const rv = spec && spec.nombre && zonaEsVeneno(spec) ? await zonaVenenoPreguntar(t, el, spec, true) : null;
    if(rv && !rv.aplicar){ partes.push(`${spec.nombre}: se resuelve a mano`); zonaVenenoContar(t, el, spec, rv); spec = null; }
    if(spec && spec.nombre){
      const renueva = !rv ? zonaRenuevaTxt(t, spec) : '';   // 🔥 la Quemadura que ya tenía: vuelve a contar (cola 2026-11-23)
      try{
        if(t.tipo === 'creep'){ await modificarCreep(t.fichaId, sc => EstadosAplicar.aplicarACreep(sc, spec)); }
        else{ await EstadosAplicar.encolarPj({fichaId: t.fichaId, duenoUid: t.duenoUid, spec, origen: el.zonaNombre || 'Zona'}); }
        partes.push(rv ? (rv.antes ? `${spec.nombre} ${rv.antes} → ${rv.despues}` : `${spec.nombre} ${rv.despues}`) : renueva || spec.nombre);
        // Al jugador del personaje (si no lo resolvió él), su Aviso; la línea de la Crónica ya la pone el momento de la zona.
        if(rv && t.tipo !== 'creep' && !t.oculto){ const uid = zonaVenenoJugador(t); if(uid && uid !== fbUsuario.uid) zonaVenenoContar(t, el, spec, rv); }
      }catch(err){ console.error('No se pudo aplicar el estado de la zona:', err); partes.push(`${spec.nombre} (aplicalo a mano)`); }
    }
  }
  const finTurno = !el.terrenoFuego && el.venceMant === Math.round(num(mantenimientoNumero));   // (🔥 el terreno incendiado no se guarda como zona: no anota nada)   // su último Mantenimiento: anota que ya lo resolvió (js/07, zonaEsperaSuFin)
  if((el.zonaEstado && !resistio) || el.trampa || finTurno){   // la de una trampa: resista o no, ya le tocó en esta ronda
    const claves = [...((el.zonaEstado && !resistio) || el.trampa ? [zonaClave(el, t)] : []), ...(finTurno ? [zonaIdDe(t) + '@fin'] : [])];
    // 🔑 (2026-12-03, probando una zona de piso con estado: dos pasos adentro) De a una y solo las que faltan: las reglas dejan a un jugador sumar
    // UNA por vez (la lista crece en 1); repetir una que ya estaba (el segundo paso) no la hacía crecer y fallaba con «Missing permissions».
    const ya = new Set(((elementos.get(elId) || el).zonaResueltos) || []);
    for(const k of claves.filter(k => !ya.has(k))){
      try{ await coleccionElementos().doc(elId).update({zonaResueltos: firebase.firestore.FieldValue.arrayUnion(k)}); }
      catch(err){ console.error('No se pudo anotar zonaResueltos:', err); }
    }
  }
  zonaInicioToca.delete(zonaInicioClave(el, t));   // 💤 (P295) ya le tocó al empezar su turno
  // 🔥 (P297) el número de su resistencia, solo para su bando: en el cartel de esta pantalla si es de su bando; en el momento (lo ven todos), nunca.
  const resultadoZ = partes.join(' · ') || 'sin efecto';
  zonaBanner = {...zonaBanner, el, t, resultado: Combatiente.verResDe(soyGM, t.tipo) ? resultadoZ : Combatiente.resSinNumero(resultadoZ)};
  { const resTxt = Combatiente.resSinNumero(resultadoZ); if(zonaBanner.momentoP) zonaBanner.momentoP.then(mid => momentoActualizar(mid, {estado: 'listo', resultado: resTxt})); }
  renderZonaBanner();
}

// Quiénes sufren el efecto: quien la activó y, si es de área, los de adentro (todos con fuego amigo; si no, solo los que ella considera rivales).
/* Superficie de disparo y superficie de efecto (dueño, 2026-10-03: «no siempre van a ser la misma»). La de disparo son las casillas de la trampa;
   la de efecto va adentro del JSON de trampaEstado: `efecto: {area: 'pisador' | 'trampa' | 'flor', radio: 1 | 2}` — solo a quien la pisó, a todos
   los que estén sobre la trampa, o una flor alrededor de la casilla pisada. Sin `efecto`: una casilla = solo quien la pisó; más = la trampa. (El
   muro, «delante», y la zona que deja van aparte.) **Regla general del dueño (2026-10-03): lo que es de área tiene fuego amigo** — alcanza a todos
   los que estén adentro, aliados incluidos (lo que salta de enemigo en enemigo, como el rayo, no es de área). Los aliados igual nunca la DISPARAN. */
function trampaEfectoDe(el){
  let e = null; try{ e = el.trampaEstado ? JSON.parse(el.trampaEstado) : null; }catch(x){}
  return e && e.efecto ? TokensAuto.efectoNorm(e.efecto) : null;
}
// El centro de una trampa: la casilla que tiene a todas las demás más cerca (la del medio de una línea).
function trampaCentro(el){
  const cs = celdasDeElemento(el);
  let mejor = cs[0], peor = Infinity;
  cs.forEach(c => { const m = Math.max(0, ...cs.map(x => distanciaHex(c, x))); if(m < peor){ peor = m; mejor = c; } });
  return mejor;
}
// Dónde va la flor del efecto: alrededor de la casilla pisada o, con `centro: 'trampa'`, del centro de la trampa.
const trampaCentroEfecto = (el, ef, celdaPisada, t) => ef && ef.centro === 'trampa' ? trampaCentro(el) : (celdaPisada || {col: t.col, fila: t.fila});
// Las casillas que alcanza el efecto (la flor alrededor de la pisada, las de la trampa o la pisada sola): las de la explosión (💥, js/19).
function trampaCeldasEfecto(el, celdaPisada, t){
  const ef = trampaEfectoDe(el), celdas = celdasDeElemento(el);
  const pisada = celdaPisada || {col: t.col, fila: t.fila};
  if(ef && ef.area === 'flor'){ const c0 = trampaCentroEfecto(el, ef, celdaPisada, t), k = hexACubo(c0); return celdasFlor(Math.max(0, num(ef.radio))).map(d => ({col: cuboACol(k.q + d.dq, k.r + d.dr), fila: cuboAFila(k.q + d.dq, k.r + d.dr)})); }
  if(ef && ef.area === 'pisador') return [pisada];
  const delEfecto = typeof trampaCeldasDelEfecto === 'function' ? trampaCeldasDelEfecto(el) : null;   // ✍ solo las del efecto (js/173)
  if(delEfecto) return delEfecto;
  return celdas.length ? celdas : [pisada];
}
// `esquive` (Reflejos de mangosta, js/23): {pos, id} — quien la pisó se tiró a `pos` antes de que se disparara: solo lo alcanza si sigue adentro.
function trampaAfectados(t, el, celdaPisada, esquive, idT){
  const ef = trampaEfectoDe(el), celdas = celdasDeElemento(el);
  const area = ef ? ef.area : (celdas.length > 1 ? 'trampa' : 'pisador');
  const centro = trampaCentroEfecto(el, ef, celdaPisada, t);
  const delEfecto = area === 'trampa' && typeof trampaCeldasDelEfecto === 'function' ? trampaCeldasDelEfecto(el) : null;   // ✍ solo las del efecto (js/173)
  const enTrampa = new Set((delEfecto || celdas).map(c => nbPack(c.col, c.fila)));
  const pisada = celdaPisada || {col: t.col, fila: t.fila};
  const dentro = area === 'pisador' ? (x => x.col === pisada.col && x.fila === pisada.fila)
    : area === 'flor' ? (x => distanciaHex(x, centro) <= ef.radio) : (x => enTrampa.has(nbPack(x.col, x.fila)));
  const afectados = (!esquive || dentro(esquive.pos)) && (!delEfecto || dentro(pisada)) ? [t] : [];   // ✍ quien pisó una casilla que solo la dispara no recibe el efecto
  if(area === 'pisador') return afectados;
  // (por id también: si el token se actualizó en el medio, `t` ya no es el mismo objeto del mapa y salía dos veces, «pisó» y «quedó en el área» — 2026-11-10)
  tokens.forEach((x, id) => { if(x !== t && !(idT && id === idT) && !(esquive && id === esquive.id) && dentro(x) && !tokenFueraDeCombate(id)) afectados.push(x); });   // 💀 a un caído no lo alcanza (P225; ☠ P387 5: el criterio único, js/98)
  return afectados;
}
/* Lo que le hace la trampa a cada afectado (2026-10-02, regla del dueño: automático donde se puede, siempre anunciado; 2026-10-04, pedido del
   dueño: **paso a paso, con su momento para cada tirada y el anuncio de cada resultado, y las tiradas las hace la víctima**). Al dispararse,
   esta pantalla (la de quien movió) solo crea un momento por afectado con lo que hace la trampa: la salvación (`salva` dentro de trampaEstado =
   {stat, etq, dif, que} — 'todo' la evita entera, 'efecto' evita el estado, 'mitad' la mitad del daño), el daño y el estado. Lo resuelve la
   pantalla de quien maneja a cada víctima, botón por botón (js/19-trampa-paso-a-paso.js); el resto de la mesa lo sigue en la Crónica. */
function trampaSalvaDe(el){
  let e = null; try{ e = el.trampaEstado ? JSON.parse(el.trampaEstado) : null; }catch(x){}
  const s = e && e.salva;
  return s && s.stat && num(s.dif) >= 1 ? s : null;
}
/* 🐝 P343 (2026-11-30): una invocación resiste con SUS números y SUS estados, no con los de su dueño (antes, la trampa le pasaba la Res.Mt de
   quien la invocó). Sus datos viven en la ficha del dueño (parte `invocaciones`): `statYEstadosDe` los lee (async, como la zona) y los deja en
   `invLeidas`, así lo que se dibuja antes de tirar (sync, trampaValorStat) también muestra lo suyo. */
const invLeidas = new Map();   // «fichaId~invId» → la invocación, la última vez que se leyó
const esInvToken = x => !!x && x.tipo === 'pj' && String(x.fichaId || '').includes(SEP_INVOCACION);
async function invLeerDeToken(x){
  try{ if(typeof bnCargarPiezas === 'function') await bnCargarPiezas(); const inv = await invDeToken(x); if(inv) invLeidas.set(String(x.fichaId), inv); return inv; }
  catch(err){ console.error('No se pudo leer la invocación:', err); return invLeidas.get(String(x.fichaId)) || null; }
}
async function statYEstadosDe(x, stat){
  if(!x) return {valor: 0, estados: []};
  if(esInvToken(x)){ const inv = await invLeerDeToken(x); return {valor: inv ? num(InvCalculo.statValor(inv, stat)) : 0, estados: (inv && inv.estados) || []}; }
  if(x.tipo === 'creep'){ const sc = creepPrivadoDe(x.fichaId); return {valor: sc ? zonaStatCreep(sc, stat) : 0, estados: (sc && sc.estados) || []}; }
  const r = (fichasPub.get(String(x.fichaId || '')) || {}).resumen || {};
  return {valor: num(r[stat]), estados: r.estados || []};
}
function trampaValorStat(x, stat){
  if(x.tipo === 'creep'){ const sc = creepPrivadoDe(x.fichaId); return sc ? zonaStatCreep(sc, stat) : 0; }
  if(esInvToken(x)){
    const inv = invLeidas.get(String(x.fichaId));
    if(inv && typeof InvCalculo !== 'undefined') return num(InvCalculo.statValor(inv, stat));
    invLeerDeToken(x);   // (se lee para la próxima; mientras, como antes: lo de su dueño. La tirada de la trampa usa statYEstadosDe, que espera)
  }
  const f = fichasPub.get(String(x.fichaId || '').split(SEP_INVOCACION)[0]);
  return f && f.resumen ? num(f.resumen[stat]) : 0;
}
async function trampaAplicarEfectos(t, el, celdaPisada, esquive, idT, desde){
  const afectados = trampaAfectados(t, el, celdaPisada, esquive, idT), salva = trampaSalvaDe(el);
  if(esquive && !afectados.includes(t)){   // Reflejos de mangosta: se tiró y quedó fuera de su alcance
    const quien = t.oculto ? 'Alguien' : nombreDe(t), nom = el.trampaNombre || 'una trampa';
    alertaRojaAnonima(`🐍 ${nom}`, `${quien} zafó: con el dodge roll quedó fuera de su alcance`);
    momentoAbrir({tipo: 'trampa', icono: '🐍', titulo: `${quien} zafó de «${nom}»`, estado: 'listo', resultado: 'Con el dodge roll quedó fuera de su alcance: no le hizo nada.', datos: {veredicto: {tono: 'bueno', grande: '¡ZAFÓ!'}}});
  }
  let spec = null; try{ spec = el.trampaEstado ? JSON.parse(el.trampaEstado) : null; }catch(e){}
  const muro = trampaMuroDe(el);
  // 💥 Explota (2026-10-17, dueño): las casillas de la explosión (el área del efecto o las de la trampa) y una clave por disparo (js/19).
  const explota = spec && spec.explota ? {clave: `${idT || zonaIdDe(t)}-${Date.now()}`, celdas: trampaCeldasEfecto(el, celdaPisada, t).flatMap(c => [c.col, c.fila]).slice(0, 240)} : null;
  const comun = {
    ...(explota ? {explota} : {}),
    nombreT: el.trampaNombre || 'una trampa', salva, dano: trampaDanoValido(el.trampaDano) ? el.trampaDano.trim() : '', ignoraDef: !!el.trampaIgnoraDef,
    specJson: spec && spec.nombre ? el.trampaEstado : '', elemento: (spec && spec.elemento) || '', altura: alturaDe(el), pierdeSp: (spec && spec.pierdeSp) || '', cadena: (spec && spec.cadena) || null, portal: (spec && spec.portal) || null, requiereDano: !!(spec && spec.requiereDano), duenoTrampa: el.duenoUid || '',
    ...(spec && num(spec.pf) > 0 ? {perfora: num(spec.pf)} : {}),   // 🗡 Perfora (la Aguja, 2026-10-27)
    aMano: (String(el.trampaDetalle || '').match(/[^.]*\(a mano\)\./g) || []).map(x => x.trim()).join(' '),   // lo que el texto dice que va a mano
    celdas: celdasDeElemento(el).flatMap(c => [c.col, c.fila]),   // dónde está la trampa (el dodge roll de Reflejos de mangosta: ¿quedó afuera?)
  };
  for(const x of afectados){
    // 🪢 El Cordón oculto (2026-10-27): quien lo pisó y no se aguanta cae una casilla más allá, en la dirección en que venía.
    const adelante = x === t && spec && spec.adelante ? trampaCasillaAdelante(celdaPisada || {col: t.col, fila: t.fila}, desde) : null;
    await trampaMomentoNuevo({...comun, ...(adelante ? {adelante} : {}), x, tokenId: x === t && idT ? idT : zonaIdDe(x), quien: x.oculto ? 'Alguien' : nombreDe(x), pisador: x === t, muro: x === t && muro ? muro.turnos : 0,
      muroLargo: muro ? muro.largo : 0, zona: x === t && el.trampaDejaZona ? (Math.max(1, Math.round(num(el.zonaTurnos)) || 3)) : 0,
      ...(x === t && el.trampaDejaZona && spec && spec.zm && (spec.zm.alEmpezar || spec.zm.porPaso) ? {zonaComo: `${spec.zm.porPaso ? 'p' : ''}${spec.zm.alEmpezar ? 't' : ''}`} : {})});   // 🔥 cómo pega lo que queda (la Mina napalm, P295)
  }
}

/* Trampa de muro (2026-10-03, pedido del dueño: «al triggerearla se levanta una pared impenetrable, para tener que rodear»; delante del que la
   pisó, 4 turnos, familia propia). `muro` va adentro del JSON de trampaEstado ({largo: 3 | 5, turnos}). Se levanta en las casillas de ADELANTE
   de quien la pisó, según hacia dónde caminaba (la casilla anterior de su recorrido): 3 = el frente y las dos diagonales de adelante; 5 = además
   los dos costados. Es una forma Sólida y fijada (no se pasa ni se ve a través), que se va sola con los turnos; una casilla con un token o que ya
   es sólida queda libre. La crea la pantalla de quien movió (como el resto del disparo). */
// La casilla de adelante de `celda`, siguiendo la dirección de `desde` → `celda` (la anterior de su recorrido); sin saber de dónde venía, null.
function trampaCasillaAdelante(celda, desde){
  if(!celda || !desde) return null;
  const c0 = hexACubo(celda), d0 = hexACubo(desde);
  const dq = c0.q - d0.q, dr = c0.r - d0.r;
  if(!VECINO_LADO.some(([a, b]) => a === dq && b === dr)) return null;
  return {col: cuboACol(c0.q + dq, c0.r + dr), fila: cuboAFila(c0.q + dq, c0.r + dr)};
}
function trampaMuroDe(el){
  let e = null; try{ e = el.trampaEstado ? JSON.parse(el.trampaEstado) : null; }catch(x){}
  return e && e.muro ? TokensAuto.muroNorm(e.muro) : null;
}
function trampaCeldasMuro(celda, desde, largo){
  const c0 = hexACubo(celda), d0 = desde ? hexACubo(desde) : null;
  let i = d0 ? VECINO_LADO.findIndex(([dq, dr]) => dq === c0.q - d0.q && dr === c0.r - d0.r) : -1;
  if(i < 0) i = 1;   // sin saber de dónde venía: hacia abajo (el frente por defecto)
  const lados = largo >= 5 ? [0, 1, 5, 2, 4] : largo >= 3 ? [0, 1, 5] : [0];
  return lados.map(k => { const [dq, dr] = VECINO_LADO[(i + k) % 6]; return {dq, dr, frente: (i + k) % 6}; });
}
/* Si en una casilla del muro hay un token (2026-10-04, dueño): sale despedido a una vecina libre — la elige un d6 que tira él (js/19, paso
   «Sale despedido») — y recibe 1d6 de daño directo. Si no tiene ninguna vecina libre, el muro no sale en esa casilla. */
function trampaVecinaLibre(col, fila, frente, prohibidas, desde){
  const c0 = hexACubo({col, fila});
  for(let k = 0; k < 6; k++){
    const [dq, dr] = VECINO_LADO[(frente + (desde || 0) + k) % 6];
    const c = cuboACol(c0.q + dq, c0.r + dr), f = cuboAFila(c0.q + dq, c0.r + dr);
    if(prohibidas.has(nbPack(c, f)) || elementoSolidoEn(c, f) || [...tokens.values()].some(x => x.col === c && x.fila === f)) continue;
    return {col: c, fila: f, k};
  }
  return null;
}
async function trampaLevantarMuro(t, celda, desde, muro, nombre){
  const c0 = hexACubo(celda);
  const todas = trampaCeldasMuro(celda, desde, muro.largo).map(x => ({...x, col: cuboACol(c0.q + x.dq, c0.r + x.dr), fila: cuboAFila(c0.q + x.dq, c0.r + x.dr)}));
  const delMuro = new Set(todas.map(x => nbPack(x.col, x.fila)));
  delMuro.add(nbPack(celda.col, celda.fila));   // tampoco se lo despide encima de quien la pisó
  const empujes = [];
  const celdas = todas.filter(x => {
    if(elementoSolidoEn(x.col, x.fila)) return false;
    const id = [...tokens.entries()].find(([, y]) => y.col === x.col && y.fila === x.fila);
    if(!id) return true;
    if(!trampaVecinaLibre(x.col, x.fila, x.frente, delMuro)) return false;   // sin lugar adonde salir: ahí no sale
    empujes.push({tokenId: id[0], x: id[1], col: x.col, fila: x.fila, frente: x.frente});
    return true;
  });
  if(!celdas.length || !fbUsuario) return;
  try{
    await coleccionElementos().add({
      tipo: 'libre', origen: {col: celda.col, fila: celda.fila}, celdas: celdas.flatMap(c => [c.dq, c.dr]), rotacion: 0,
      color: '#6B5B4B', alfa: 90, solido: true, invisible: false, imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true,
      turnos: muro.turnos, venceMant: Math.round(num(mantenimientoNumero)) + muro.turnos,
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    const quien = t.oculto ? 'Alguien' : nombreDe(t);
    alertaRojaAnonima(`🧱 ${nombre}`, `Se levantó un muro delante de ${quien}: ${celdas.length} casillas, ${muro.turnos} turnos`);
    momentoAbrir({tipo: 'trampa', icono: '🧱', titulo: `Se levantó un muro delante de ${quien}`, resultado: `«${nombre}»: ${celdas.length} casilla${celdas.length === 1 ? '' : 's'} que no se pueden pasar por ${muro.turnos} turnos`, estado: 'listo'});
    for(const e of empujes) await trampaMomentoEmpuje(e, nombre, [...delMuro]);
  }catch(err){ console.error('No se pudo levantar el muro de la trampa:', err); toast('No se pudo levantar el muro'); }
}

// Después de que el token llegó a la casilla donde se cortó.
async function trampaResolver(){
  const p = trampaPendiente;
  trampaPendiente = null;
  if(!p) return;
  const t = tokens.get(p.tokenId);
  if(!t) return;
  if(p.tipo === 'portal'){   // pisó un portal aliado: pasa al otro, gratis y sin alertas
    let destino = p.el.portalDestino;   // 🌀 con tres portales (Invocar portal nivel 2), quien lo cruza elige a cuál va
    if(typeof portalCruzarA === 'function'){ try{ destino = (await portalCruzarA(t, p.id, p.el)) || destino; }catch(err){ console.error('Portal: no se pudo elegir el destino', err); } }
    await trampaTeleportar(p.tokenId, t, {trampaDestino: destino}, false);
    try{ await coleccionElementos().doc(p.id).update({usoEn: Date.now()}); }catch(err){ console.error('No se pudo marcar el uso del portal (solo para pantallas viejas: los pulsos van con la tele, P323):', err); }
    if(typeof portalSpAlCruzar === 'function') await portalSpAlCruzar(tokens.get(p.tokenId) || t, p.el);   // 🌀 el SP: el aliado recupera, el rival pierde (P468)
    return;
  }
  if(p.tipo === 'pisa'){
    if(p.avisoPisa) toast('⚠ Pisaste algo: el movimiento se corta acá');   // 🚶 (js/157) recién al llegar a la casilla, no al soltar
    // Reflejos de mangosta (2026-10-06, P164): antes de que se dispare, la apuesta de tirarse (js/23). Después, la trampa alcanza a quien quede adentro.
    const celda0 = p.celda || {col: t.col, fila: t.fila};
    let esquive = null;
    if(typeof trampaReflejosAntes === 'function' && chanceDe(t, 'reflejos') > 0){
      try{ const r = await trampaReflejosAntes(p.tokenId, t, p.el); if(r && r.pos) esquive = {pos: r.pos, id: p.tokenId}; }
      catch(err){ console.error('Reflejos de mangosta:', err); }
    }
    const zafo = !!esquive && !trampaAfectados(t, p.el, celda0, esquive, p.tokenId).includes(t);
    // 🪤 El cepo (js/157), ya en esta pantalla: sin esperar al momento (que llega por Firebase; las otras pantallas lo animan ahí, js/19).
    { let sp = null; try{ sp = p.el.trampaEstado ? JSON.parse(p.el.trampaEstado) : null; }catch(e){}
      if(!esquive && !(sp && sp.explota) && typeof cepoEmpezar === 'function') cepoEmpezar(p.tokenId); }
    try{ await coleccionElementos().doc(p.id).update({disparada: true}); }
    catch(err){ console.error('No se pudo marcar la trampa como disparada:', err); }
    const nombre = p.el.trampaNombre ? ': ' + p.el.trampaNombre : '';
    alertaRojaAnonima(`⚠ Trampa de ${nombreMiembro(p.el.duenoUid)}${nombre}`, `${nombreDe(t)} la activó${p.el.trampaDetalle ? ' — ' + p.el.trampaDetalle : ''}`);
    // Activar una trampa rompe el sigilo (2026-09-24, regla dicha por el dueño).
    if(enSigilo(t)) await romperSigilo(p.tokenId, '', `${nombreDe(t)} activó una trampa`);
    await trampaAplicarEfectos(t, p.el, celda0, esquive, p.tokenId, p.desde);   // la salvación, el daño y el estado de cada uno, con su Aviso y la Crónica
    if(p.el.trampaDestino && !zafo) await trampaTeleportar(p.tokenId, tokens.get(p.tokenId), p.el);
    const muro = trampaMuroDe(p.el);
    if(muro) await trampaLevantarMuro(t, p.celda || t, p.desde, muro, p.el.trampaNombre || 'Trampa de muro');
    // Trampa persistente (2026-09-28, pedido del dueño): además del golpe de siempre (arriba), se convierte en
    // zona — mismas celdas y el mismo daño/estado, quedando puesta zonaTurnos turnos. Segunda escritura aparte
    // (regla nueva de Firestore: cualquiera puede completarla, ya viene pre-armada por quien puso la trampa).
    if(p.el.trampaDejaZona){
      const n = Math.max(1, Math.round(num(p.el.zonaTurnos)) || 3);
      const cambios = {
        zona: true, zonaNombre: p.el.trampaNombre || 'Trampa', zonaCasteadorRef: '', zonaCasteadorTipo: trampaEsDelGM(p.el) ? 'creep' : 'pj',
        zonaResueltos: trampaAfectados(t, p.el, celda0, esquive, p.tokenId).map(x => `${x === t ? p.tokenId : zonaIdDe(x)}@${Math.round(num(mantenimientoNumero))}`),   // ya la sufrieron al detonar
        turnos: n, venceMant: Math.round(num(mantenimientoNumero)) + n,
        zonaEnMantenimiento: p.el.zonaEnMantenimiento !== false, zonaCadaPaso: !!p.el.zonaCadaPaso,
      };   // (la altura sigue en su trampaEstado: alturaDe la lee de ahí)
      cambios.zonaAmiga = true;   // el efecto alcanza a todos (dueño, 2026-10-19)
      let ej = {}; try{ ej = JSON.parse(p.el.trampaEstado || '{}') || {}; }catch(err){}
      const danoZ = trampaDanoValido(ej.danoZona) ? ej.danoZona : p.el.trampaDano;   // la Mina napalm: el piso quema menos que la explosión
      if(trampaDanoValido(danoZ)){ cambios.zonaDano = danoZ; if(p.el.trampaIgnoraDef) cambios.zonaIgnoraDef = true; }
      let zj = null;
      if(p.el.trampaEstado){ try{ const e = JSON.parse(p.el.trampaEstado); delete e.salva; delete e.muro; delete e.de; delete e.zm; if(e.nombre) zj = e; }catch(err){} }   // sin la salvación (es del disparo)
      // 🔥 Cómo pega la zona (P295, dueño, 2026-11-25, la Mina napalm: «al empezar el turno de quien está adentro, por cada paso que da adentro, y la
      // frena la Suela gruesa»): `zm` = {altura, alEmpezar, porPaso} de la trampa (trampaDatos.zonaModo, comun/tokens-auto.js) va al JSON de la zona.
      const zm = ej.zm && typeof ej.zm === 'object' ? ej.zm : null;
      if(zm) zj = {...(zj || {}), ...(['piso', 'aire', 'ambos'].includes(zm.altura) ? {altura: zm.altura} : {}), ...(zm.alEmpezar ? {alEmpezar: true} : {}), ...(zm.porPaso ? {porPaso: true} : {}), ...(zm.sumaUno ? {sumaUno: true} : {})};   // ☠ (P295, 2026-12-04) la Nube de veneno
      if(zj) zj = aceiteResbalaEstado(p.el.trampaNombre, zj);   // 🛢
      if(zj && Object.keys(zj).length) cambios.zonaEstado = JSON.stringify(zj).slice(0, 300);
      if(p.el.zonaResistStat && Number.isFinite(p.el.zonaResistValor)){ cambios.zonaResistStat = p.el.zonaResistStat; cambios.zonaResistValor = p.el.zonaResistValor; }
      // La nube ocupa la superficie del efecto (2026-10-04, dueño): si es una flor, la flor alrededor del centro (aunque se dispare en menos casillas).
      const ef = trampaEfectoDe(p.el), forma = {};
      if(ef && ef.area === 'flor'){
        const c = trampaCentroEfecto(p.el, ef, p.celda, t), plano = [];
        celdasFlor(ef.radio).forEach(({dq, dr}) => plano.push(dq, dr));
        Object.assign(forma, {tipo: 'flor', origen: {col: c.col, fila: c.fila}, rotacion: 0, celdas: plano});
      }
      try{ await coleccionElementos().doc(p.id).update({...cambios, ...forma}); }
      catch(err){
        if(Object.keys(forma).length){   // sin las reglas nuevas pegadas: queda la zona con las casillas de la trampa
          try{ await coleccionElementos().doc(p.id).update(cambios); console.warn('La nube quedó en las casillas de la trampa: faltan pegar las reglas nuevas de Firestore.'); }
          catch(err2){ console.error('No se pudo convertir la trampa en zona:', err2); }
        }else console.error('No se pudo convertir la trampa en zona:', err);
      }
    }
    return;
  }
  // 'cerca' (Percepción aumentada, P145): no se revela nada todavía — el cartelito pide la tirada sin decir qué es.
  const c = p.celda || {col: t.col, fila: t.fila};
  trampasAvisadas.add(p.tokenId + ':' + p.id + ':' + nbPack(c.col, c.fila));
  percepcionAbrir({tokenId: p.tokenId, trampaId: p.id});   // js/16 (el cartelito y su momento)
}

// Quien camina (sin estar en sigilo) puede entrar en el CONO de un rival en sigilo (detección
// inmediata: corta el movimiento y lo revela, ver más abajo) o en su ZONA DE ALERTA nomás — ahí no
// se corta nada, pero pide una tirada de percepción, igual que cuando es el oculto el que camina
// (escenario 2 de detección, 2026-09-22: antes solo contaba el cono).
// El cono (línea de visión directa) se mira en CADA paso: cruzarlo te delata aunque no te
// quedes ahí. La zona de alerta (P105, 2026-09-22) en cambio **solo cuenta si te quedás parado**:
// pasar de largo por ahí no dispara nada — se mira nomás en la casilla donde termina la ruta,
// orientada hacia el último paso que diste (antes contaba cada paso de más adentro de la zona,
// aunque fuera de paso).
function rotacionDePaso(pa, pb){
  return (((Math.round(Math.atan2(-(pb.x - pa.x), pb.y - pa.y) * 180 / Math.PI / 60) * 60) % 360) + 360) % 360;
}
function percepcionEvaluarRuta(t, id, ruta, ignorar){
  const ocultos = [];
  rivalesDe(t).forEach(r => {
    if(!enSigilo(r)) return;
    let rid = null;
    for(const [k, x] of tokens) if(x === r){ rid = k; break; }
    if(rid && !(ignorar && ignorar.has(rid))) ocultos.push({id: rid, tok: r});
  });
  percepcionAvisosPendientes.delete(id);
  if(!ocultos.length) return null;
  // Percepción aumentada (2026-10-02, P145): la zona de alerta cuenta en CADA paso (sin la pasiva, solo donde termina, P105). Si un oculto
  // queda en ella, se corta ahí con «Algo está fuera de lugar» (js/16): una vez por oculto y por casillero.
  const atento = tokenPercepcionAumentada(t);
  for(let i = 1; i < ruta.length; i++){
    const pa = hexCentro(ruta[i - 1].col, ruta[i - 1].fila), pb = hexCentro(ruta[i].col, ruta[i].fila);
    const z = zonasClaves({col: ruta[i].col, fila: ruta[i].fila, rotacion: rotacionDePaso(pa, pb)});
    const vistos = ocultos.filter(o => z.cono.has(nbPack(o.tok.col, o.tok.fila)));
    if(vistos.length) return {indice: i, ocultos: vistos.map(o => ({id: o.id, nombre: nombreDe(o.tok)}))};
    if(atento){
      const aca = nbPack(ruta[i].col, ruta[i].fila);
      const sospecha = ocultos.find(o => z.alerta.has(nbPack(o.tok.col, o.tok.fila)) && !percepcionChequeados.has(id + ':' + o.id + ':' + aca));
      if(sospecha) return {indice: i, tipo: 'percibe', ocultoId: sospecha.id, ocultos: []};
    }
  }
  const fin = ruta.length - 1;
  const pa = hexCentro(ruta[fin - 1].col, ruta[fin - 1].fila), pb = hexCentro(ruta[fin].col, ruta[fin].fila);
  const zFin = zonasClaves({col: ruta[fin].col, fila: ruta[fin].fila, rotacion: rotacionDePaso(pa, pb)});
  const pasos = new Map();
  ocultos.forEach(o => { if(zFin.alerta.has(nbPack(o.tok.col, o.tok.fila))) pasos.set(o.id, 1); });
  if(pasos.size) percepcionAvisosPendientes.set(id, pasos);
  return null;
}
/* Terminó el movimiento con un oculto en su zona de alerta (sin Percepción aumentada; dueño, 2026-11-11: «si un personaje sin Percepción
   aumentada hace un movimiento y justo termina con un personaje en sigilo dentro de su zona de alerta, ahí sí corresponde el aviso y la tirada…
   cuando está quieto, corresponde la tirada; si está en movimiento, no»): ya no es un aviso anónimo en la Mesa, sino la tirada de verdad, con
   el mismo camino que la Percepción aumentada (js/16 percepcionAbrir): quien se movió tira Percepción en su pantalla (un creep: el GM, «<creep>
   percibe movimientos cerca»; un personaje: su jugador), y después el Sigilo del oculto (un personaje: su jugador, js/116; un creep: el GM a
   escondidas). Con varios ocultos, de a uno (percepcionColaFin). */
function percepcionPublicarAvisos(id){
  const pasos = percepcionAvisosPendientes.get(id);
  percepcionAvisosPendientes.delete(id);
  if(!pasos || !pasos.size) return;
  const t = tokens.get(id);
  if(!t) return;
  [...pasos.keys()].forEach(ocultoId => {
    const o = tokens.get(ocultoId);
    if(!o || !enSigilo(o)) return;
    percepcionChequeados.add(id + ':' + ocultoId + ':' + nbPack(t.col, t.fila));
    percepcionColaFin.push({tokenId: id, ocultoId});
  });
  percepcionSiguienteFin();
}

// ⛈ Maldición tormentosa (2026-10-12): moverse cuesta 1 de vida por stack de Atormentado cada 2 casillas completas, directo a la vida (lo
// frenan los escudos y la vida extra). Lo aplica la pantalla que mueve el token, con los mismos daños del mapa.
async function tormentaAlMoverse(t, pasos, stacks){
  const d = Math.floor(Math.max(0, num(pasos)) / 2) * Math.max(0, num(stacks));
  if(d <= 0) return;
  try{
    const f = t.tipo === 'creep' ? danioCreep : String(t.fichaId).includes(SEP_INVOCACION) ? danioInv : danioPj;
    const res = await f(t, String(d), true, 0, 0, {});
    const r = res && res.r ? {dano: d, recibido: num(res.r.recibido), absorbido: num(res.r.absorbido), invulnerable: !!res.r.invulnerable} : {dano: d, recibido: d, absorbido: 0};
    // 📣 (P246) la cuenta y el aviso a quien lo recibe; si no hay cuenta, la línea de siempre.
    if(!danoDirectoCuentaYAviso(t, d, res, {nombre: `la Maldición tormentosa, al caminar ${pasos} casilla${pasos === 1 ? '' : 's'}`, titulo: 'Maldición tormentosa', icono: '⛈', estilo: 'alerta-roja'}))
      mesaLinea(Combatiente.tormentaTxt(nombreDe(t), r, `moverse ${pasos} casilla${pasos === 1 ? '' : 's'}`), 'alerta-roja', nombreDe(t));
  }catch(err){
    console.error('No se pudo cobrar la Maldición tormentosa al moverse:', err);
    toast(`⛈ ${nombreDe(t)} se movió Atormentado: −${d} de vida, aplicalo a mano`);
  }
}
async function confirmarRuta(){
  const p = rutaPendiente;
  if(!p || p.confirmando) return;  // un solo cobro aunque lleguen dos clics
  p.confirmando = true;
  const t = tokens.get(p.id);
  $('#ruta-confirmar').hidden = true;
  document.body.classList.remove('con-ruta');
  if(!t){ cancelarRuta(); return; }
  const costo = p.costo !== undefined ? p.costo : p.pasos * p.porCasillero;   // con el terreno lento, paso por paso
  // Sin No2 suficientes no se mueve (no hay No2 negativos): para eso está Mover libre.
  const cm = costoMoverDe(t);
  if(cm && costo > cm.disponibles && !p.dodge){   // (el dodge roll sí: es una defensa, queda en negativo — 2026-10-06)
    toast(`No te alcanzan los No2: mover ${p.pasos} casillero${p.pasos === 1 ? '' : 's'} cuesta ${fmt(costo)} y tenés ${fmt(Math.max(0, cm.disponibles))}. Para moverte igual, usá Mover libre (🦶).`);
    cancelarRuta();
    return;
  }
  // 💍 Con «Puntería certera» / «Foco» activos, en combate: avisa que al moverse los pierde (js/126). Cancelar deja el token donde estaba.
  if(typeof quietoAvisoAntes === 'function' && !(await quietoAvisoAntes(p.id, {dodge: !!p.dodge}))){ cancelarRuta(); return; }
  const origen = p.celdas[0], seq0 = nieblaSeq, pend0 = new Set(nieblaPendientes), rotAntes = num(t.rotacion || 0);
  if(typeof caminataAnticipar === 'function') caminataAnticipar(p.id, p.celdas, p.rutaVista, p.freno);   // ⏱ 🚶 camina ya, mientras se cobran los No2 (js/157)
  try{
    const esCreep = t.tipo === 'creep';
    const quedan = esCreep ? await gastarNitrosCreep(t.fichaId, costo) : await gastarNitros(t.fichaId, costo);
    if(p.dodge && quedan < 0) Combatiente.avisarDeudaNo2({nombre: nombreDe(t), accion: 'el dodge roll', costo, quedan});
    if(cm && num(cm.tormenta) > 0) tormentaAlMoverse(t, p.pasos, num(cm.tormenta));   // ⛈ Atormentado: 1 de vida por stack cada 2 casillas
    if(typeof tendonAlMoverse === 'function') tendonAlMoverse(t, p.pasos).catch(err => console.error('Tendón cortado:', err));   // 🦵 Tendón cortado: 1 de vida por casilla mientras sangre (js/107)
    pasosGratisUsar(p.id, num(p.gratis));   // los primeros casilleros de este turno ya se usaron
    if(num(p.sprint) > 0) sprintUsar(t, num(p.sprint));   // Sprint: los casilleros pagos que se usaron
    levitarUsar(p.id, num(p.levita));   // los casilleros levitados de este turno ya se usaron (2026-10-06)
    const primerMov = !seMovioEsteTurno(p.id);
    marcarMovido(p.id);   // ya se movió en este turno (Lento, Pasos de baile)
    rutaPendiente = null;
    const fin = p.celdas[p.celdas.length - 1];
    await moverToken(p.id, fin.col, fin.fila, p.celdas, num(p.levita), p.rutaVista, p.freno);   // (🚶 vuelve cuando el token terminó de caminar: js/157)
    if(trampaPendiente && trampaPendiente.tokenId === p.id) trampaResolver();
    if(percepcionSigiloPendiente && percepcionSigiloPendiente.tokenId === p.id) percepcionSigiloResolver();   // P145 (js/16)
    if(oportunidadPendiente && oportunidadPendiente.tokenId === p.id) oportunidadResolver();   // ataque de oportunidad (js/17)
    oportunidadPublicarAvisos(t, p.oportunidad);
    oportunidadSecretasPublicar(p.id);   // 🥷 (js/17)
    if(origen && (origen.col !== fin.col || origen.fila !== fin.fila)) deshacerRegistrar({tipo: 'mover', id: p.id, fichaId: t.fichaId, esCreep, costo, pasosGratis: num(p.gratis), primerMov, col: origen.col, fila: origen.fila, rotacion: rotAntes, seq0, pend0});
    toast((p.avisoFin ? p.avisoFin + ' · ' : '') + (esCreep || String(t.fichaId || '').includes(SEP_INVOCACION)   // un creep o una invocación: con su nombre
      ? `${nombreDe(t)}: −${fmt(costo)} No2${p.gratis > 0 ? ` (${p.gratis} casillero${p.gratis === 1 ? '' : 's'} gratis)` : ''}${p.lento ? ' (Lento: el primer casillero, doble)' : ''} · le quedan ${fmt(quedan)}${quedan < 0 ? ' ⚠ se pasó de sus No2' : ''}`
      : `−${fmt(costo)} No2${p.gratis > 0 ? ` (${p.gratis} casillero${p.gratis === 1 ? '' : 's'} gratis)` : ''}${p.lento ? ' (Lento: el primer casillero, doble)' : ''} · te quedan ${fmt(quedan)}${quedan < 0 ? ' ⚠ te pasaste de tus No2' : ''}`));
  }catch(err){
    console.error('No se pudo mover gastando Nitros:', err);
    if(typeof caminataCancelar === 'function') caminataCancelar(p.id);   // vuelve a su casilla
    toast(err.code === 'permission-denied' ? 'No podés gastar los Nitros de esa ficha' : 'No se pudo mover — mirá la consola');
    cancelarRuta();
  }
}
$('#ruta-no').onclick = cancelarRuta;
// Con un movimiento marcado, un clic en cualquier otro lado lo confirma.
document.addEventListener('pointerdown', e => {
  if(!rutaPendiente || rutaPendiente.esperaRegla || e.target.closest('#ruta-confirmar')) return;   // (⚖ con el cartel de la regla de No2 abierto, no)
  confirmarRuta();
}, true);

