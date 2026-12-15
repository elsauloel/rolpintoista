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
/* 🌀 Las estelas de los elementales del Summoner (2026-12-15, dueño: «incluidas en cada elemental, programalas»). Cada elemental deja la suya al
   caminar, con el mismo mecanismo que la Estela helada (dura hasta que empieza su próximo turno; si camina otra vez en el turno, se alarga). Solo
   afectan a los rivales de quien la deja (como su explosión) y el elemental nunca sufre la suya (es quien la puso: zonaAplicaA).
   🔥 suelo en llamas: 1d6 de fuego por cada paso adentro (seca los charcos, prende el aceite: esFuego, js/50).
   ❄ la Estela helada.
   ⚡ suelo electrizado: 1d4 eléctrico directo por paso, 20 % de Parálisis (la chance sale sola, a la vista), y el daño salta (rayoCadena, js/10; por el agua también): `salta`.
   🪨 escombros: cada paso que sale de una casilla cuesta 2 No2 (lento, js/04) a los rivales.
   ☠ gas tóxico: su Especial contra la Res. especial; si no resiste, 2 de Veneno.
   🌑 sombras: una neblina oscura (un elemento `niebla`, js/13 crearNiebla): adentro no se lo ve; parado al lado de alguien, aparece (tapadoPorNiebla).
   ☀ luz: ilumina y revela lo oculto adentro, y deja Marcado 1 turno (zonaLuz, `revela`).
   🧪 ácido: Armadura rota (1).
   De qué elemento es: el creep, por la Estela helada (estado o pasiva); la invocación, por su explosión publicada (el elemental de la variante). */
const ESTELA_TIPOS = {
  hielo: {nombre: 'Estela helada', color: ESTELA_HIELO_COLOR, alfa: 40, estado: {nombre: 'Sentado', tiraPaso: true, superficie: 'hielo', estela: true}, resiste: ['agl', 'dmgesp']},
  fuego: {nombre: 'Estela de fuego', color: '#E0612A', alfa: 45, dano: '1d6', danoTipo: 'fuego', cadaPaso: true, estado: {altura: 'piso', porPaso: true}},
  rayo: {nombre: 'Estela eléctrica', color: '#E4D04B', alfa: 40, dano: '1d4', danoTipo: 'eléctrico', ignoraDef: true, directo: true, cadaPaso: true,
    estado: {nombre: 'Parálisis', pct: 20, altura: 'piso', porPaso: true, salta: true}},
  tierra: {nombre: 'Escombros', color: '#8A6E48', alfa: 45, estado: {lento: 2, lentoRival: true}},
  toxico: {nombre: 'Gas tóxico', color: '#5FD38A', alfa: 40, estado: {nombre: 'Veneno', stacks: 2}, resiste: ['resmg', 'dmgesp']},
  siniestro: {nombre: 'Sombras', niebla: true},
  luz: {nombre: 'Estela de luz', color: '#FFF1A8', alfa: 35, luz: true, estado: {nombre: 'Marcado', turnos: 1, revela: true}},
  acido: {nombre: 'Estela ácida', color: '#C6EC4A', alfa: 40, estado: {nombre: 'Armadura rota', stacks: 1}},
};
const NIEBLA_OSCURA_COLOR = '#2A2433';
const ESTELA_DE_EXPLOSION = {rayo: 'rayo', 'eléctrico': 'rayo', hielo: 'hielo', fuego: 'fuego', 'físico': 'tierra', fisico: 'tierra', tierra: 'tierra',
  'tóxico': 'toxico', toxico: 'toxico', siniestro: 'siniestro', luz: 'luz', 'ácido': 'acido', acido: 'acido'};
// ¿Qué estela deja este token? → '' | 'hielo' | 'fuego' | …
function estelaTipoDe(t){
  if(!t || !t.fichaId) return '';
  if(t.tipo === 'pj' && String(t.fichaId).includes(SEP_INVOCACION)){
    const ex = ((vinculo(t) || {}).resumen || {}).explota;
    if(ex && ex.modo !== 'vida'){ const k = ESTELA_DE_EXPLOSION[String(ex.tipo || '').toLowerCase()]; if(k) return k; }   // 🌀 el elemental del Summoner
  }
  return estelaHeladaDe(t) ? 'hielo' : '';
}
// ¿La estela afecta también a los aliados? La del creep de hielo, sí; la del elemental, en nivel 1 sí y en nivel 2 no.
function estelaConFuegoAmigo(t, clase){
  if(!t) return false;
  if(t.tipo === 'pj' && String(t.fichaId).includes(SEP_INVOCACION)) return !(((vinculo(t) || {}).resumen || {}).nivel2);
  return clase === 'hielo';
}
// La estela de qué elemento es un elemento del mapa ('' si no es una estela).
function estelaDeElemento(el){
  if(!el || !el.zonaEstado) return '';
  try{ const e = JSON.parse(el.zonaEstado); return e && e.estela ? (typeof e.estela === 'string' ? e.estela : 'hielo') : ''; }catch(err){ return ''; }
}
function estelaDe(ref, tipo, clase){
  let mejor = null;
  elementos.forEach((el, id) => {
    if(id[0] === '~' || estelaDeElemento(el) !== clase || String(el.zonaCasteadorRef) !== String(ref) || (el.zonaCasteadorTipo || 'pj') !== tipo) return;
    const n = (el.celdas || []).length;
    if(!mejor || n > mejor.n) mejor = {id, el, n};
  });
  return mejor;
}
// Lo que pisó al moverse (lo llama moverToken, js/07, en la pantalla que lo mueve: el GM un creep; el dueño, o quien lo controla, una invocación).
async function estelaHeladaTrasMover(id, celdas, levita){
  const t = tokens.get(id);
  if(!t || !t.fichaId || !Array.isArray(celdas) || celdas.length < 2) return;
  if(t.tipo === 'creep' ? !soyGM : !(soyGM || (typeof puedoMover === 'function' && puedoMover(t)))) return;
  if(typeof modoMapa !== 'undefined' && modoMapa !== 'combate') return;
  if(!iniciativa || !Array.isArray(iniciativa.orden) || !iniciativa.orden.some(o => o.id === id)) return;   // solo con él en el orden de turnos
  if(t.bajoTierra || (typeof vuelaToken === 'function' && vuelaToken(t))) return;
  const clase = estelaTipoDe(t), spec = ESTELA_TIPOS[clase];
  if(!spec) return;
  const tipo = t.tipo === 'creep' ? 'creep' : 'pj', ref = String(t.fichaId), clave = tipo + ':' + ref;
  const lev = Math.max(0, Math.round(num(levita)));
  const pisadas = celdas.filter((c, i) => !(i > 0 && i <= lev));   // (los casilleros que cruzó levitando, no)
  if(!pisadas.length) return;
  // Espera la que estaba creando (dos movimientos seguidos).
  for(let i = 0; i < 20 && estelaHeladaCreando.has(clave); i++) await new Promise(r => setTimeout(r, 150));
  estelaHeladaCreando.add(clave);
  try{
    const vieja = estelaDe(ref, tipo, clase);
    const todas = [], vistas = new Set();
    const sumar = c => { const k = c.col + ',' + c.fila; if(!vistas.has(k)){ vistas.add(k); todas.push({col: c.col, fila: c.fila}); } };
    if(vieja) celdasDeElemento(vieja.el).forEach(sumar);
    pisadas.forEach(sumar);
    if(vieja && todas.length === vieja.n) return;   // nada nuevo
    const c0 = todas[0], k0 = hexACubo(c0);
    const sc = tipo === 'creep' && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(ref) : null;
    const exP = tipo === 'pj' ? ((vinculo(t) || {}).resumen || {}).explota : null;   // 🌀 el elemental: su explosión publica 2 × su Ef.Esp
    const efEsp = sc && typeof CreepCalculo !== 'undefined' ? Math.round(num(CreepCalculo.statValor(sc, 'dmgesp')))
      : exP && exP.modo !== 'vida' && num(exP.valor) > 0 ? Math.round(num(exP.valor) / 2)
      : Math.round(num(((vinculo(t) || {}).resumen || {}).dmgesp) || num(typeof statPiesDe === 'function' ? statPiesDe(t, 'dmgesp') : 0));
    const base = {
      tipo: 'libre', origen: {col: c0.col, fila: c0.fila}, rotacion: 0,
      celdas: todas.flatMap(c => { const k = hexACubo(c); return [k.q - k0.q, k.r - k0.r]; }),
      solido: false, invisible: false, imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true,
      // El reloj: 1 turno suyo (se va al empezar el próximo); el de la vieja si la reemplaza.
      turnos: vieja && num(vieja.el.turnos) > 0 ? num(vieja.el.turnos) : 1,
      venceMant: vieja && vieja.el.venceMant !== undefined && vieja.el.venceMant !== null ? vieja.el.venceMant : Math.round(num(mantenimientoNumero)) + 1,
      zonaNombre: spec.nombre, zonaCasteadorRef: ref.slice(0, 64), zonaCasteadorTipo: tipo,
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    };
    let datos;
    if(spec.niebla) datos = {...base, color: NIEBLA_OSCURA_COLOR, alfa: 80, niebla: true, zonaEstado: JSON.stringify({estela: clase})};
    else{
      datos = {...base, color: spec.color, alfa: spec.alfa, zona: true, zonaResueltos: [], zonaEnMantenimiento: false, zonaCadaPaso: !!spec.cadaPaso, zonaAltura: 'piso',
        zonaEstado: JSON.stringify({...spec.estado, estela: clase === 'hielo' ? true : clase})};
      // 🔥 Fuego amigo (dueño, 2026-12-15: «en nivel 1 la estela tiene friendly fire, en nivel 2 no»): la del elemental con Invocar Elemental en nivel 1
      // afecta a todos (menos a él); en nivel 2 (`resumen.nivel2`), solo a los rivales. La del creep (el Zorro, el Yeti…): resbala cualquiera que no la tenga.
      const amiga = estelaConFuegoAmigo(t, clase);
      if(amiga){ datos.zonaAmiga = true; if(datos.zonaEstado.includes('"lentoRival"')) datos.zonaEstado = JSON.stringify({...JSON.parse(datos.zonaEstado), lentoRival: false}); }
      if(spec.dano){ datos.zonaDano = spec.dano; datos.zonaDanoTipo = spec.danoTipo; if(spec.ignoraDef) datos.zonaIgnoraDef = true; if(spec.directo) datos.zonaDirecto = true; }
      if(spec.resiste){ datos.zonaResistStat = spec.resiste[0]; datos.zonaTiraStat = spec.resiste[1]; datos.zonaTiraValor = efEsp; }
      if(spec.luz){ datos.zonaLuz = true; datos.zonaInmediata = true; }
    }
    if(vieja) ['relojModo', 'relojDe'].forEach(k => { if(vieja.el[k] !== undefined && vieja.el[k] !== null) datos[k] = vieja.el[k]; });
    await coleccionElementos().add(datos);
    if(vieja) await borrarElemento(vieja.id);
  }catch(err){ console.error('No se pudo dejar la estela:', err); }
  finally{ estelaHeladaCreando.delete(clave); }
}

// ⚡ El salto del daño de la Estela eléctrica (lo llama el cartel de la zona, js/08): como el Relámpago en cadena (js/10), desde quien la recibió,
// solo a los rivales de quien la dejó y, por el agua, a todos los del charco; la mitad cada vez. → el texto para el cartel ('' si no saltó).
async function estelaRayoSalta(tokenId, el, dano){
  if(typeof rayoCadena !== 'function' || typeof rayoCadenaAplicar !== 'function') return '';
  let lanzador = '';
  tokens.forEach((x, id) => { if(!lanzador && String(x.fichaId) === String(el.zonaCasteadorRef) && (x.tipo === 'creep') === (el.zonaCasteadorTipo === 'creep')) lanzador = id; });
  const cadena = rayoCadena(tokenId, dano, 0, lanzador && !el.zonaAmiga ? {lanzador} : {});   // (con fuego amigo, también a los aliados)
  if(cadena.length < 2) return '';
  const hubo = await rayoCadenaAplicar(cadena, {callado: true});
  if(!hubo.length) return '';
  const txt = `⚡ saltó: ${hubo.map(h => `${h.t.oculto ? 'Alguien' : nombreDe(h.t)} ${fmt(num(h.entro))}`).join(', ')}`;
  try{ mesaLinea(`⚡ ${el.zonaNombre || 'Estela eléctrica'}: el rayo ${txt}`, 'recordatorio'); }catch(err){}
  return txt;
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

/* ⚡🪨☀🧪 El dibujo de las estelas de los elementales que no son de un material que ya se dibuja (el fuego, el hielo, el gas y la neblina sí):
   una mancha redondeada (la orilla del agua, aguaForma de js/50) con lo suyo adentro. Lo llama superficieDibujar (js/50). → {anima, sinBorde} | null */
function estelaOtraDibujar(el, celdas, z){
  const clase = estelaDeElemento(el);
  if(!['rayo', 'tierra', 'luz', 'acido'].includes(clase) || !celdas.length || typeof aguaForma !== 'function') return null;
  const quieta = typeof zonaQuieta === 'function' && zonaQuieta(), t = quieta ? 0 : performance.now() / 1000;
  const forma = aguaForma(celdas), azar = typeof superficieAzar === 'function' ? superficieAzar : () => 0.5;
  ctx.save();
  if(clase === 'rayo'){
    aguaTrazar(forma, HEX * 0.03, 0, t * 3);
    ctx.fillStyle = 'rgba(60,52,12,.45)'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const tic = Math.floor(t * 9);   // los rayitos cambian unas 9 veces por segundo
    celdas.forEach(c => {
      const h = hexCentro(c.col, c.fila);
      for(let k = 0; k < 2; k++){
        if(azar(c.col + tic, c.fila, k + 11) < 0.35) continue;   // titila
        let x = h.x + (azar(c.col, c.fila + tic, k) - 0.5) * HEX * 1.4, y = h.y + (azar(c.col + tic, c.fila, k + 3) - 0.5) * HEX * 1.4;
        const ang = azar(c.col, c.fila, tic + k * 7) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(x, y);
        for(let p = 0; p < 4; p++){ x += Math.cos(ang) * HEX * 0.22 + (azar(c.col, p, tic + k) - 0.5) * HEX * 0.3; y += Math.sin(ang) * HEX * 0.22 + (azar(p, c.fila, tic + k) - 0.5) * HEX * 0.3; ctx.lineTo(x, y); }
        ctx.strokeStyle = 'rgba(255,240,120,.35)'; ctx.lineWidth = Math.max(2 / z, HEX * 0.09); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,230,.95)'; ctx.lineWidth = Math.max(1 / z, HEX * 0.03); ctx.stroke();
      }
    });
    ctx.restore();
    aguaTrazar(forma, HEX * 0.03, 0, t * 3);
    ctx.strokeStyle = `rgba(255,232,90,${(0.55 + 0.35 * Math.abs(Math.sin(t * 7))).toFixed(3)})`; ctx.lineWidth = Math.max(1.5 / z, HEX * 0.04); ctx.stroke();
    ctx.restore();
    return {anima: !quieta, sinBorde: true};
  }
  if(clase === 'tierra'){
    aguaTrazar(forma, HEX * 0.05, 0, 0);
    ctx.fillStyle = 'rgba(96,74,48,.62)'; ctx.fill();
    ctx.save(); ctx.clip();
    celdas.forEach(c => {
      const h = hexCentro(c.col, c.fila);
      for(let k = 0; k < 6; k++){
        const x = h.x + (azar(c.col, c.fila, k) - 0.5) * HEX * 1.5, y = h.y + (azar(c.col, c.fila, k + 20) - 0.5) * HEX * 1.4;
        const r = HEX * (0.1 + 0.16 * azar(c.col, c.fila, k + 40)), lados = 5 + Math.floor(azar(c.col, c.fila, k + 60) * 3), g0 = azar(c.col, c.fila, k + 80) * 6.28;
        ctx.beginPath();
        for(let i = 0; i < lados; i++){ const a = g0 + i / lados * Math.PI * 2, rr = r * (0.7 + 0.5 * azar(c.col + i, c.fila, k)); ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
        ctx.closePath();
        const tono = 110 + Math.floor(azar(c.col, c.fila, k + 90) * 50);
        ctx.fillStyle = `rgb(${tono},${Math.floor(tono * 0.82)},${Math.floor(tono * 0.6)})`; ctx.fill();
        ctx.strokeStyle = 'rgba(30,22,14,.7)'; ctx.lineWidth = Math.max(1 / z, HEX * 0.02); ctx.stroke();
        ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.3, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,240,210,.18)'; ctx.fill();   // el brillo de arriba
      }
    });
    ctx.restore();
    ctx.restore();
    return {anima: false, sinBorde: true};
  }
  if(clase === 'luz'){
    const late = 0.75 + 0.25 * Math.sin(t * 2.2);
    ctx.globalCompositeOperation = 'lighter';
    aguaTrazar(forma, HEX * 0.05, 0, t * 0.8);
    ctx.fillStyle = `rgba(255,236,150,${(0.22 * late).toFixed(3)})`; ctx.fill();
    ctx.save(); ctx.clip();
    celdas.forEach(c => {
      const h = hexCentro(c.col, c.fila), g = ctx.createRadialGradient(h.x, h.y, 0, h.x, h.y, HEX * 1.1);
      g.addColorStop(0, `rgba(255,250,210,${(0.35 * late).toFixed(3)})`); g.addColorStop(1, 'rgba(255,236,150,0)');
      ctx.fillStyle = g; ctx.fillRect(h.x - HEX * 1.2, h.y - HEX * 1.2, HEX * 2.4, HEX * 2.4);
      for(let k = 0; k < 3; k++){   // chispitas que suben
        const u = ((t * 0.4 + azar(c.col, c.fila, k)) % 1), x = h.x + (azar(c.col, c.fila, k + 5) - 0.5) * HEX * 1.2, y = h.y + HEX * 0.5 - u * HEX;
        ctx.beginPath(); ctx.arc(x, y, HEX * 0.05, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,255,235,${(0.8 * Math.sin(u * Math.PI)).toFixed(3)})`; ctx.fill();
      }
    });
    ctx.restore();
    ctx.restore();
    return {anima: !quieta, sinBorde: true};
  }
  // 🧧 ácido: un charco verde flúo con burbujas que suben y revientan
  aguaTrazar(forma, HEX * 0.05, 0, t * 1.2);
  ctx.fillStyle = 'rgba(150,205,40,.55)'; ctx.fill();
  ctx.save(); ctx.clip();
  celdas.forEach(c => {
    const h = hexCentro(c.col, c.fila);
    for(let k = 0; k < 4; k++){
      const u = (t * 0.5 + azar(c.col, c.fila, k)) % 1, x = h.x + (azar(c.col, c.fila, k + 9) - 0.5) * HEX * 1.3, y = h.y + (azar(c.col, c.fila, k + 19) - 0.5) * HEX * 1.2;
      const r = HEX * (0.05 + 0.12 * u);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      if(u < 0.9){ ctx.fillStyle = 'rgba(215,255,90,.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(235,255,150,.8)'; }
      else ctx.strokeStyle = `rgba(235,255,150,${((1 - u) * 8).toFixed(3)})`;   // revienta
      ctx.lineWidth = Math.max(1 / z, HEX * 0.02); ctx.stroke();
    }
  });
  ctx.restore();
  aguaTrazar(forma, HEX * 0.05, 0, t * 1.2);
  ctx.strokeStyle = 'rgba(210,255,80,.7)'; ctx.lineWidth = Math.max(1 / z, HEX * 0.03); ctx.stroke();
  ctx.restore();
  return {anima: !quieta, sinBorde: true};
}
