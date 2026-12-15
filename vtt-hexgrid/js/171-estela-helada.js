// js/171-estela-helada.js — ❄ La Estela helada (pasiva de creep, 2026-12-15, dueño, el Zorro de escarcha).
/* «Camina y deja una estela congelada. Cuando empieza el próximo turno se borra la estela… se va derritiendo también en orden, de más lejos a más
   cerca, y va dejando un charco de agua» · «las criaturas con estela helada no se resbalan con piso congelado nunca».
   - Quién la tiene: el estado «Estela helada» (`estelaHelada` en comun/estados-presets.js), que deja la pasiva del mismo nombre (comun/pasivas.js).
   - Al caminar (moverToken, js/07), la pantalla del GM deja suelo congelado en cada casilla del recorrido: una zona de hielo como la de la Varita de
     la ventisca (`superficie: 'hielo'`, `tiraPaso`: Agilidad contra su Ef.Esp o Sentado, por cada paso), con `estela: true` en su zonaEstado. Solo en
     combate, con el creep en el orden de turnos; volando no deja nada y los casilleros que cruza levitando tampoco.
   - Si ya tiene una estela de este turno, la reemplaza por una con todas las casillas, en el orden en que las pisó (las reglas no dejan cambiarle
     las casillas a una zona: se crea la nueva y se borra la vieja, con el mismo reloj).
   - Dura 1 turno suyo (el reloj de las zonas, js/07): al empezar su próximo turno se va y deja el charco (superficieAlIrse, js/50), que se derrite en
     el orden del recorrido (`enOrden`: lo dibuja js/50) y se evapora a los 3 turnos (CHARCO_TURNOS).
   - Dibujo: cada casilla aparece cuando el token la deja (CAMINA_PASO_MS, js/157), no toda la estela de golpe.
   - Nunca se resbala en el hielo (el suyo ni el de otros): zonaAplicaA (js/08) pregunta estelaHeladaInmune. */
const ESTELA_HIELO_COLOR = '#9FD3E8';
const estelaHeladaCreando = new Set();   // creeps con una estela en camino (no se pisan dos escrituras)

// ¿Tiene la Estela helada? (por sus estados; un creep, en la pantalla del GM, también por sus pasivas)
function estelaHeladaDe(t){
  if(!t || !t.fichaId) return false;
  const presets = typeof ESTADOS_PRESET !== 'undefined' ? ESTADOS_PRESET : [];
  const tiene = e => {
    if(!e || e.activo === false) return false;
    if(e.estelaHelada) return true;
    const pr = presets.find(p => p.nombre.toLowerCase() === String(e.nombre || '').trim().toLowerCase());
    return !!(pr && pr.estelaHelada);
  };
  if(t.tipo === 'creep' && soyGM && typeof creepPrivadoDe === 'function'){
    const sc = creepPrivadoDe(t.fichaId);
    if(sc && ((sc.estados || []).some(tiene) || (sc.pasivas || []).some(p => /^estela helada$/i.test(String((p && p.nombre) || p || '').trim())))) return true;
  }
  const v = typeof vinculo === 'function' ? vinculo(t) : null;
  const est = (v && ((v.resumen && v.resumen.estados) || v.estados)) || [];
  return Array.isArray(est) && est.some(tiene);
}
// ¿Este hielo no lo hace resbalar? (js/08, zonaAplicaA)
function estelaHeladaInmune(el, t){
  return !!(el && t && typeof esHielo === 'function' && esHielo(el) && estelaHeladaDe(t));
}
const esEstelaHielo = el => { const s = typeof superficieSpec === 'function' ? superficieSpec(el) : null; return !!(s && s.superficie === 'hielo' && s.estela); };
// La estela de este turno de un creep (la que más casillas tiene, si por un momento hay dos mientras se reemplaza).
function estelaHieloDe(ref, tipo){
  let mejor = null;
  elementos.forEach((el, id) => {
    if(!esEstelaHielo(el) || String(el.zonaCasteadorRef) !== String(ref) || (el.zonaCasteadorTipo || 'pj') !== tipo) return;
    const n = (el.celdas || []).length;
    if(!mejor || n > mejor.n) mejor = {id, el, n};
  });
  return mejor;
}
// Lo que pisó al moverse (lo llama moverToken, js/07, en la pantalla del GM).
async function estelaHeladaTrasMover(id, celdas, levita){
  const t = tokens.get(id);
  if(!soyGM || !t || !t.fichaId || !Array.isArray(celdas) || celdas.length < 2) return;
  if(typeof modoMapa !== 'undefined' && modoMapa !== 'combate') return;
  if(!iniciativa || !Array.isArray(iniciativa.orden) || !iniciativa.orden.some(o => o.id === id)) return;   // solo con el creep en el orden de turnos
  if(t.bajoTierra || (typeof vuelaToken === 'function' && vuelaToken(t)) || !estelaHeladaDe(t)) return;
  const tipo = t.tipo === 'creep' ? 'creep' : 'pj', ref = String(t.fichaId), clave = tipo + ':' + ref;
  const lev = Math.max(0, Math.round(num(levita)));
  const pisadas = celdas.filter((c, i) => !(i > 0 && i <= lev));   // (los casilleros que cruzó levitando, no)
  if(!pisadas.length) return;
  // Espera la que estaba creando (dos movimientos seguidos).
  for(let i = 0; i < 20 && estelaHeladaCreando.has(clave); i++) await new Promise(r => setTimeout(r, 150));
  estelaHeladaCreando.add(clave);
  try{
    const vieja = estelaHieloDe(ref, tipo);
    const todas = [], vistas = new Set();
    const sumar = c => { const k = c.col + ',' + c.fila; if(!vistas.has(k)){ vistas.add(k); todas.push({col: c.col, fila: c.fila}); } };
    if(vieja) celdasDeElemento(vieja.el).forEach(sumar);
    pisadas.forEach(sumar);
    if(vieja && todas.length === vieja.n) return;   // nada nuevo
    const c0 = todas[0], k0 = hexACubo(c0);
    const sc = tipo === 'creep' && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(ref) : null;
    const efEsp = sc && typeof CreepCalculo !== 'undefined' ? Math.round(num(CreepCalculo.statValor(sc, 'dmgesp'))) : Math.round(num(typeof statPiesDe === 'function' ? statPiesDe(t, 'dmgesp') : 0));
    const datos = {
      tipo: 'libre', origen: {col: c0.col, fila: c0.fila}, rotacion: 0,
      celdas: todas.flatMap(c => { const k = hexACubo(c); return [k.q - k0.q, k.r - k0.r]; }),
      color: ESTELA_HIELO_COLOR, alfa: 40, solido: false, invisible: false, imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true,
      // El reloj: 1 turno suyo (se va al empezar el próximo); el de la vieja si la reemplaza.
      turnos: vieja && num(vieja.el.turnos) > 0 ? num(vieja.el.turnos) : 1,
      venceMant: vieja && vieja.el.venceMant !== undefined && vieja.el.venceMant !== null ? vieja.el.venceMant : Math.round(num(mantenimientoNumero)) + 1,
      zona: true, zonaNombre: 'Estela helada', zonaCasteadorRef: ref.slice(0, 64), zonaCasteadorTipo: tipo, zonaAmiga: true,
      zonaResueltos: [], zonaEnMantenimiento: false, zonaCadaPaso: false, zonaAltura: 'piso',
      zonaEstado: JSON.stringify({nombre: 'Sentado', tiraPaso: true, superficie: 'hielo', estela: true}),
      zonaResistStat: 'agl', zonaTiraStat: 'dmgesp', zonaTiraValor: efEsp,
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    };
    if(vieja) ['relojModo', 'relojDe'].forEach(k => { if(vieja.el[k] !== undefined && vieja.el[k] !== null) datos[k] = vieja.el[k]; });
    await coleccionElementos().add(datos);
    if(vieja) await borrarElemento(vieja.id);
  }catch(err){ console.error('No se pudo dejar la estela helada:', err); }
  finally{ estelaHeladaCreando.delete(clave); }
}

/* El dibujo (lo llama superficieDibujar, js/50): cada casilla aparece cuando el token la deja. → {anima, sinBorde} */
const estelaHieloVista = new Map();   // "tipo:ref" → {ids: Set, celdas: Map("col,fila" → cuándo aparece)}
const ESTELA_APARECE_MS = 420;
function estelaHieloDibujar(el, celdas, z){
  const ref = String(el.zonaCasteadorRef || ''), tipo = el.zonaCasteadorTipo || 'pj', clave = tipo + ':' + ref;
  const id = el.id || el._id || '';
  const mejor = estelaHieloDe(ref, tipo);
  if(mejor && mejor.id !== id && mejor.n > (el.celdas || []).length) return {anima: false, sinBorde: true};   // mientras se reemplaza, se dibuja la nueva
  const ahora = performance.now(), k = c => c.col + ',' + c.fila;
  let v = estelaHieloVista.get(clave);
  if(!v || !v.ids.has(id)){
    const sigue = v && [...v.ids].some(x => elementos.has(x));   // ¿reemplaza a una que se ve? (si no, es una estela nueva)
    if(!v || !sigue) v = {ids: new Set(), celdas: new Map()};
    v.ids.add(id);
    estelaHieloVista.set(clave, v);
    const creado = el.creado && el.creado.toMillis ? el.creado.toMillis() : Date.now();
    const recien = Date.now() - creado < 5000 && performance.now() > 4000 && !(typeof zonaQuieta === 'function' && zonaQuieta());
    const paso = typeof CAMINA_PASO_MS === 'number' ? CAMINA_PASO_MS : 290;
    let j = 0;
    celdas.forEach(c => { if(!v.celdas.has(k(c))) v.celdas.set(k(c), recien ? ahora + (j++) * paso : 0); });
  }
  const listas = [], llegando = [];
  celdas.forEach(c => {
    const t0 = v.celdas.has(k(c)) ? v.celdas.get(k(c)) : 0, u = (ahora - t0) / ESTELA_APARECE_MS;
    if(u >= 1) listas.push(c); else if(u > 0) llegando.push({c, u});
  });
  if(listas.length) hieloDibujar(listas);
  llegando.forEach(({c, u}) => {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, u)); hieloDibujar([c]); ctx.restore();
    // la escarcha que cruje al aparecer
    const p = hexCentro(c.col, c.fila);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(235,252,255,${(0.8 * (1 - u)).toFixed(3)})`; ctx.lineWidth = Math.max(1 / z, HEX * 0.04);
    ctx.beginPath(); ctx.arc(p.x, p.y, HEX * (0.25 + 0.6 * u), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  });
  return {anima: true, sinBorde: true};
}

/* ❄→💧 El charco de la estela se derrite en el orden del recorrido: primero la casilla más lejana (la primera que pisó). Lo llama js/50 con el charco
   recién creado (`enOrden`). El agua es UNA sola mancha que crece casilla por casilla (dueño, 2026-12-15: «partes de agua… como superpuestas»), con
   `otras` = las casillas del agua de al lado que ya estaba (el grupo de js/50), así se ve un solo charco; encima, el hielo que falta se agrieta y se va.
   → true si lo dibujó. */
const ESTELA_DERRITE_PASO = 420, ESTELA_DERRITE_MS = 1300;   // (más lento que el derretido de la varita: que se note el orden)
function estelaDerriteDibujar(el, celdas, z, otras){
  const total = ESTELA_DERRITE_MS + Math.max(0, celdas.length - 1) * ESTELA_DERRITE_PASO;
  const ap = zonaApareceK(el, celdas, total);
  if(!ap) return false;
  zonaDerritiendo.set(zonaClaveCeldas(celdas), performance.now());   // el hielo de verdad (que todavía no se borró) no se dibuja
  const pasado = ap.k * total, agua = (otras || []).slice(), hielo = [], medio = [];
  celdas.forEach((c, i) => {
    const ki = (pasado - i * ESTELA_DERRITE_PASO) / ESTELA_DERRITE_MS;
    if(ki >= 0.3) agua.push(c);   // el agua aparece abajo apenas el hielo se agrieta
    if(ki <= 0) hielo.push(c); else if(ki < 1) medio.push({c, ki});
  });
  if(agua.length) aguaDibujar(agua, z);
  if(hielo.length) hieloDibujar(hielo);
  medio.forEach(({c, ki}) => {
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, ki - 0.3) / 0.7); hieloDibujar([c]); hieloGrietas([c], Math.min(1, ki / 0.3), z); ctx.restore();
  });
  return true;
}
