/* ---------- 🧊 Superficies: hielo y agua (2026-10-17, dueño) ----------
   El hielo en el suelo (el «suelo congelado» de la Varita de la ventisca): una zona cuyo estado (`zonaEstado`, JSON) lleva `superficie: 'hielo'` y
   `tiraPaso: true`. Quien está parado cuando aparece tira (zonaInmediata), y después **cada paso que da sobre el hielo** es una tirada más
   (zonaRevisarEntrada, js/08): Agilidad contra el Ef.Esp de quien la puso; a la primera que falla, queda Sentado. Se ve celeste, con una franja
   más clara que la cruza (como el brillo de la moneda del Re-roll).
   Al irse el hielo queda un **charco de agua** en las mismas casillas (`superficie: 'agua'`, sin estado: el motor de zonas no lo resuelve), con
   forma de charco y no de hexágonos, y **se evapora a los 3 turnos** (CHARCO_TURNOS, dueño, 2026-12-15; antes quedaba para siempre) — antes, si el GM
   lo borra o lo seca el fuego. Lo crea el GM, que es quien borra las zonas vencidas (js/07).
   **El agua y el rayo** (dueño, 2026-10-17: «que esa probabilidad aumente y que el daño también aumente, todo en un 50 % o el doble»; vale para
   cualquiera —personajes, invocaciones, creeps— salvo que levite o vuele): quien está parado en el agua recibe el daño eléctrico ×1,5 (para
   arriba: `aguaRayo`, en cada lugar donde el mapa aplica daño de rayo) y la Parálisis le entra con el doble de chance (comun/duelo.js,
   `aguaParalisis`). **El fuego lo seca** (dueño): una casilla de agua que queda bajo fuego (terreno incendiado o una zona de fuego) desaparece. */
const AGUA_MULT_RAYO = 1.5;     // P203 (sugerencia, a confirmar): el daño de rayo a quien está en el agua
function superficieSpec(el){
  if(!el || !el.zona || !el.zonaEstado) return null;
  try{ const s = JSON.parse(el.zonaEstado); return s && typeof s === 'object' ? s : null; }catch(err){ return null; }
}
const superficieDe = el => { const s = superficieSpec(el); return s && typeof s.superficie === 'string' ? s.superficie : ''; };
const esHielo = el => superficieDe(el) === 'hielo';
const esAgua = el => superficieDe(el) === 'agua';
// ¿Está parado en el agua? (levitando o volando no: no la toca)
function enAgua(t){
  if(!t || (typeof vuelaToken === 'function' && vuelaToken(t)) || (typeof statPiesDe === 'function' && statPiesDe(t, 'levitar') > 0)) return false;
  for(const el of elementos.values()) if(esAgua(el) && celdasDeElemento(el).some(c => c.col === t.col && c.fila === t.fila)) return true;
  return false;
}
// Un número fijo por casilla (la forma del charco no cambia entre dibujos).
function superficieAzar(col, fila, k){
  let h = (col * 73856093) ^ (fila * 19349663) ^ (k * 83492791);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
/* La forma del hielo (2026-10-17, dueño: «un terreno congelado puede tener bordes geométricos pero irregulares»): cada casilla es un polígono
   de 12 puntas (las esquinas y el medio de cada lado) corridas un poco al azar. El azar sale de la posición del punto, así dos casillas vecinas
   comparten exactamente los mismos puntos: por dentro no se nota, y el borde de afuera queda quebrado, como de cristal. */
function hieloPunto(x, y){
  const kx = Math.round(x * 2), ky = Math.round(y * 2);
  const a = superficieAzar(kx, ky, 11) * Math.PI * 2, r = HEX * (0.06 + 0.2 * superficieAzar(kx, ky, 12));
  return [x + Math.cos(a) * r, y + Math.sin(a) * r];
}
function trazarHielo(celdas){
  ctx.beginPath();
  celdas.forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let i = 0; i < 6; i++){
      const [ax, ay] = ESQUINAS[i], [bx, by] = ESQUINAS[(i + 1) % 6];
      const v = hieloPunto(p.x + ax, p.y + ay), m = hieloPunto(p.x + (ax + bx) / 2, p.y + (ay + by) / 2);
      if(i) ctx.lineTo(v[0], v[1]); else ctx.moveTo(v[0], v[1]);
      ctx.lineTo(m[0], m[1]);
    }
    ctx.closePath();
  });
}
// ❄ El hielo en el suelo (sacado de superficieDibujar el 2026-12-04, para la animación de cuando aparece y de cuando se derrite).
function hieloDibujar(celdas){
  trazarHielo(celdas);
  ctx.fillStyle = 'rgba(150,215,240,.45)'; ctx.fill();
  // La franja de brillo que la cruza en diagonal, cada 2,4 s.
  const ps = celdas.map(c => hexCentro(c.col, c.fila));
  const x0 = Math.min(...ps.map(p => p.x)) - HEX, x1 = Math.max(...ps.map(p => p.x)) + HEX;
  const y0 = Math.min(...ps.map(p => p.y)) - HEX, y1 = Math.max(...ps.map(p => p.y)) + HEX;
  const f = (performance.now() % 2400) / 2400, ancho = 0.16;
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  const a = Math.max(0, f - ancho), m = Math.min(1, Math.max(0, f)), b = Math.min(1, f + ancho);
  g.addColorStop(0, 'rgba(225,248,255,0)');
  if(a > 0) g.addColorStop(a, 'rgba(225,248,255,0)');
  g.addColorStop(m, 'rgba(235,252,255,.62)');
  if(b < 1) g.addColorStop(b, 'rgba(225,248,255,0)');
  g.addColorStop(1, 'rgba(225,248,255,0)');
  ctx.save(); trazarHielo(celdas); ctx.clip();
  ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.restore();
}
/* 🫧 Las superficies que se tocan se ven como una sola (2026-12-15, dueño: «si hay superficies de agua que se tocan, quiero que se… como si fuera
   un solo charco. Lo mismo con la mayoría de los elementos»). Solo dibujo, en cada pantalla: las zonas de la misma clase (agua, hielo, aceite, napalm,
   lava, fuego, una nube del mismo color) que comparten una casilla o están pegadas forman un grupo; la primera lo dibuja entero, con todas las casillas
   juntas (una sola orilla), y las demás no dibujan nada. Las que se están animando (aparecen, se derriten, se prenden) se dibujan solas hasta que
   terminan; el charco de la Estela helada que se derrite en orden sí encabeza su grupo (js/171: el agua de al lado se le suma). Los datos no cambian
   (2026-12-15, dueño: «que sean áreas separadas también el agua»: cada charco con su duración; el rayo corre por todos los que se tocan, charcoCeldas). */
function superficieClase(el){
  if(!el || !el.zona || el.imagen || !el.id) return '';
  if(typeof esEnredadera === 'function' && esEnredadera(el)) return '';
  if(typeof esMosquitos === 'function' && esMosquitos(el)) return '';
  if(typeof zonaCuraDe === 'function' && zonaCuraDe(el)) return '';
  if(esNapalm(el)) return 'napalm';
  if(esAceite(el)) return 'aceite';
  const sup = superficieDe(el);
  if(sup === 'hielo' || sup === 'agua') return sup;
  if(esLava(el)) return 'lava';
  const n = nubeColor(el);
  if(n) return 'nube:' + n;
  if(esFuego(el)) return 'fuego';
  return '';
}
// ¿Se puede juntar ahora? → 0 no (se anima solo), 1 sí, 2 sí y encabeza (el charco de la estela que se derrite).
function superficieJuntable(el){
  const id = el.id;
  const enOrden = superficieDe(el) === 'agua' && (superficieSpec(el) || {}).enOrden;
  if(zonaAparecen.has(id)) return enOrden ? 2 : 0;
  if(!zonaApareceVisto.has(id)) return 0;   // todavía no se dibujó: que decida si se anima
  if(typeof aceitePrende !== 'undefined' && aceitePrende.has(id)) return 0;
  if(typeof esEstelaHielo === 'function' && esEstelaHielo(el)){ const c = el.creado && el.creado.toMillis ? el.creado.toMillis() : Date.now(); if(Date.now() - c < 6000) return 0; }
  if(superficieDe(el) === 'hielo' && hieloTapadoPorDerretir(celdasDeElemento(el))) return 0;
  return 1;
}
let supGrupos = {t: -1, clave: '', mapa: new Map()};
function superficieGrupoDe(el){
  if(!el || !el.id) return null;
  const ahora = performance.now();
  if(ahora - supGrupos.t > 30){
    const lista = [];
    elementos.forEach((x, id) => {
      if(id[0] === '~' || (typeof puedeVerElemento === 'function' && !puedeVerElemento(x))) return;
      const cl = superficieClase(x); if(!cl) return;
      const j = superficieJuntable(x); if(!j) return;
      lista.push({id, x, cl, j});
    });
    const clave = lista.map(o => o.id + ':' + o.j + ':' + o.x.origen.col + ',' + o.x.origen.fila + ',' + o.x.rotacion + ',' + o.x.celdas.length).join('|');
    supGrupos.t = ahora;
    if(clave !== supGrupos.clave){
      supGrupos.clave = clave; supGrupos.mapa = new Map();
      const k = c => c.col + ',' + c.fila;
      lista.forEach(o => { o.cs = celdasDeElemento(o.x); o.set = new Set(o.cs.map(k)); o.borde = new Set(o.set); o.cs.forEach(c => vecinosDeCasilla(c).forEach(v => o.borde.add(k(v)))); });
      const padre = lista.map((_, i) => i), raiz = i => padre[i] === i ? i : (padre[i] = raiz(padre[i]));
      for(let i = 0; i < lista.length; i++) for(let j = i + 1; j < lista.length; j++){
        if(lista[i].cl === lista[j].cl && [...lista[j].set].some(c => lista[i].borde.has(c))) padre[raiz(j)] = raiz(i);
      }
      const grupos = new Map();
      lista.forEach((o, i) => { const r = raiz(i); if(!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(o); });
      grupos.forEach(g => {
        if(g.length < 2) return;
        g.sort((a, b) => (b.j - a.j) || (a.id < b.id ? -1 : 1));
        const lider = g[0], todas = [], vistas = new Set();
        g.forEach(o => o.cs.forEach(c => { if(!vistas.has(k(c))){ vistas.add(k(c)); todas.push(c); } }));
        const otras = todas.filter(c => !lider.set.has(k(c)));
        g.forEach(o => supGrupos.mapa.set(o.id, o === lider ? {lider: true, celdas: todas, otras} : {lider: false}));
      });
    }
  }
  return supGrupos.mapa.get(el.id) || null;
}
/* El dibujo (lo llama js/05 por cada elemento): → null si no es una superficie (se dibuja como siempre), o {anima, sinBorde}. */
function superficieDibujar(el, celdas0, z){
  const gr = el && el.zona ? superficieGrupoDe(el) : null;
  if(gr && !gr.lider) return {anima: false, sinBorde: true, fuego: /^(fuego|napalm|lava)$/.test(superficieClase(el))};   // 🫧 lo dibuja la primera del grupo, con todas las casillas
  const celdas = gr ? gr.celdas : celdas0;
  if(el && el.niebla) return {anima: false, sinBorde: true};   // la niebla de una varita la dibuja dibujarNieblaVarita (js/05), encima de los tokens
  const sup = superficieDe(el);
  if(sup === 'hielo'){
    if(hieloTapadoPorDerretir(celdas)) return {anima: false, sinBorde: true};   // ❄→💧 lo dibuja la animación del charco
    if(typeof esEstelaHielo === 'function' && esEstelaHielo(el)) return estelaHieloDibujar(el, celdas, z);   // ❄ la Estela helada: casilla por casilla (js/171)
    const ap = zonaApareceK(el, celdas);   // ✨❄ recién creado: la escarcha avanza desde el centro
    if(ap){ zonaApareceClip(ap, zonaApareceSuave(ap.k)); hieloDibujar(celdas); ctx.restore(); zonaApareceEscarcha(ap, celdas, z); return {anima: true, sinBorde: true}; }
    hieloDibujar(celdas);
    return {anima: true, sinBorde: true};
  }
  if(sup === 'agua'){
    const derrite = /^charco de agua$/i.test(String(el.zonaNombre || '').trim());   // el que deja el hielo al irse
    if(derrite && typeof estelaDerriteDibujar === 'function' && (superficieSpec(el) || {}).enOrden && estelaDerriteDibujar(el, celdas0, z, gr ? gr.otras : [])) return {anima: true, sinBorde: true};   // ❄→💧 la estela, de lo más lejano a lo más cercano (js/171)
    const ap = zonaApareceK(el, celdas, derrite ? 1700 : 0);   // ✨💧 recién creado: se derrama y hace ondas
    if(ap && derrite){ zonaApareceDerrite(ap, celdas, z); return {anima: true, sinBorde: true}; }   // ❄→💧 el hielo que se derrite
    if(ap){ zonaApareceDerrame(ap); aguaDibujar(celdas, z); ctx.restore(); zonaApareceOndas(ap, celdas, z); return {anima: true, sinBorde: true}; }
    aguaDibujar(celdas, z); return {anima: true, sinBorde: true};
  }
  if(typeof esEnredadera === 'function' && esEnredadera(el)) return enredaderaSuperficie(el, celdas, z);   // 🌿 la Enredadera del Summoner (js/151)
  if(typeof esMosquitos === 'function' && esMosquitos(el)) return mosquitosSuperficie(el, celdas, z);
  if(typeof estelaOtraDibujar === 'function'){ const r = estelaOtraDibujar(el, celdas, z); if(r) return r; }   // ⚡🪨☀🧪 las estelas de los elementales (js/171)   // 🦟 la Nube de mosquitos del Summoner (js/152)
  // ☁ Las nubes (dueño, 2026-10-17: «para nubes y para niebla, un borde irregular difuminado: verde para nubes tóxicas, o violeta, y gris para
  // neblina»): una zona que es un gas (tóxica, o por su nombre: gas, nube, humo, miasma, pedos, esporas, vapor) se dibuja como una mancha con el
  // borde desparejo y borroso, en vez de hexágonos.
  const nube = nubeColor(el);
  if(nube && typeof zonaDueloExpandiendo === 'function'){ const k = zonaDueloExpandiendo(el); if(k !== null){ zonaDueloExpansionDibujar(el, celdas, nube, z, k); return {anima: true, sinBorde: true}; } }   // 💨 recién tirada, se expande (js/112)
  // ☁🔥 (2026-11-28, rendimiento) Una nube o un fuego fuera de la pantalla no se dibuja ni pide cuadros; los que se ven se animan a ~30 cuadros por
  // segundo (`pedirAnimacionLenta`, js/05) en vez de a la par de la pantalla; la nube, solo si su borde ondula (no con «reducir movimiento»).
  // 🔥💧 El napalm (2026-12-02): un charco de líquido prendido fuego (js abajo, napalmDibujar).
  if(esNapalm(el)){
    if(!zonaEnPantalla(zonaForma(celdas))) return {anima: false, sinBorde: true, fuego: true};
    if(aceitePrendeDibujar(el, celdas, z)) return {anima: true, sinBorde: true, fuego: true};   // 🔥🛢 recién prendido: el fuego corre por el aceite
    const ap = zonaApareceK(el, celdas);   // ✨🍾 recién tirado: se desparrama
    if(ap){ zonaApareceClip(ap, zonaApareceSuave(ap.k)); napalmDibujar(celdas, z); ctx.restore(); zonaApareceSalpicon(ap, celdas.length); return {anima: true, sinBorde: true, fuego: true}; }
    napalmDibujar(celdas, z);
    return {anima: typeof pedirAnimacionLenta === 'function' ? (pedirAnimacionLenta(), false) : true, sinBorde: true, fuego: true};
  }
  if(esAceite(el)){   // 🛢 el charco de aceite (P447)
    if(!zonaEnPantalla(zonaForma(celdas))) return {anima: false, sinBorde: true};
    const ap = zonaApareceK(el, celdas);   // ✨🛢 recién tirado: se derrama desde el centro
    if(ap){ zonaApareceDerrame(ap); aceiteDibujar(celdas, z); ctx.restore(); return {anima: true, sinBorde: true}; }
    aceiteDibujar(celdas, z);
    return {anima: zonaQuieta() ? false : typeof pedirAnimacionLenta === 'function' ? (pedirAnimacionLenta(), false) : true, sinBorde: true};
  }
  if(nube || (esFuego(el) && !esLava(el))){
    if(!zonaEnPantalla(zonaForma(celdas))) return {anima: false, sinBorde: true, fuego: !nube};
    const lento = () => { if(typeof pedirAnimacionLenta === 'function') pedirAnimacionLenta(); else return true; return false; };
    if(nube) return {anima: nubeDibujar(celdas, nube, z, {guardada: true, anima: true}) ? lento() : false, sinBorde: true};
    const ap = zonaApareceK(el, celdas);   // ✨🔥 recién creado: fogonazo y anillo que se abre
    if(ap){ zonaApareceFuegoClip(ap); fuegoOndaDibujar(celdas, z); ctx.restore(); zonaApareceFogonazo(ap); return {anima: true, sinBorde: true, fuego: true}; }
    fuegoOndaDibujar(celdas, z);   // (2026-12-04, dueño: sin la «nubecita»: la orilla ondulada que tenía el napalm)
    return {anima: lento(), sinBorde: true, fuego: true};
  }
  if(esLava(el)){
    const camino = el.tipo === 'libre' && celdas.length > 1;   // 🌋 el chorro de la varita: un camino, casilla por casilla, en orden
    const ap = zonaApareceK(el, celdas, camino ? 320 * celdas.length + 500 : 0);   // ✨🌋 recién creada: corre de casilla en casilla (el chorro: caen gotas)
    if(ap){ zonaApareceCorre(ap, celdas, camino); lavaDibujar(celdas, z); ctx.restore(); if(camino) zonaApareceGotasLava(ap, celdas, z); return {anima: true, sinBorde: true, fuego: true}; }
    lavaDibujar(celdas, z); return {anima: true, sinBorde: true, fuego: true};   // 🌋 la lava (2026-11-09)
  }   // 🌋 la lava (2026-11-09)
  return null;
}
/* 💧 El charco (2026-11-05, dueño: «el borde del charco parece una nube; tiene que ser una ondulación, como agua»). El contorno de afuera de las
   casillas (los lados que no tocan otra casilla del charco, encadenados en lazos) con cada lado ondulado por una onda que corre despacio y vale
   cero en las esquinas (así los lados empalman); adentro, la misma línea un poco más chica y más tenue, como la onda que viene detrás, y un brillo
   que se mueve. El relleno es uno solo (sin líneas de adentro). */
function aguaContornos(celdas){
  const k = (x, y) => Math.round(x * 4) + ',' + Math.round(y * 4), mitad = new Map(), lados = [];
  // Sin casillas repetidas (2026-11-06, prueba en el mapa: una forma con una casilla dos veces contaba sus lados como «de adentro» y el charco
  // se partía en pedazos).
  const vistas = new Set();
  celdas = celdas.filter(c => { const q = c.col + ',' + c.fila; if(vistas.has(q)) return false; vistas.add(q); return true; });
  celdas.forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let i = 0; i < 6; i++){
      const [ax, ay] = ESQUINAS[i], [bx, by] = ESQUINAS[(i + 1) % 6];
      const l = {a: [p.x + ax, p.y + ay], b: [p.x + bx, p.y + by], c: p};
      const km = k((l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2);
      mitad.set(km, (mitad.get(km) || 0) + 1); l.km = km; lados.push(l);
    }
  });
  const afuera = lados.filter(l => mitad.get(l.km) === 1), porInicio = new Map();
  afuera.forEach(l => porInicio.set(k(l.a[0], l.a[1]), l));
  const usados = new Set(), lazos = [];
  for(const l0 of afuera){
    if(usados.has(l0)) continue;
    const lazo = []; let l = l0;
    while(l && !usados.has(l)){ usados.add(l); lazo.push(l); l = porInicio.get(k(l.b[0], l.b[1])); }
    lazos.push(lazo);
  }
  return lazos;
}
// Un lado ondulado: de a hacia b, corrido `adentro` hacia el centro de su casilla, con la onda en fase `fase`.
/* 🌊 La orilla, más libre (2026-11-05, dueño: «esta superficie de agua tiene bordes demasiado regulares… un efecto menos regular, que no se aleje
   demasiado de la forma original, pero más libre, total se suma la línea punteada»): además de la onda que corre, cada esquina de afuera se corre un
   poco al azar (el azar sale de su posición: los dos lados que la comparten la mueven igual, así empalman) y cada lado tiene su propia forma fija, una
   panza que sale o se mete y un desparejo, distintos en cada lado. La línea punteada (bordeHexPunteado) marca las casillas exactas. */
function aguaEsquina(x, y){
  const kx = Math.round(x * 2), ky = Math.round(y * 2);
  const a = superficieAzar(kx, ky, 50) * Math.PI * 2, d = HEX * 0.17 * superficieAzar(kx, ky, 51);
  return [x + Math.cos(a) * d, y + Math.sin(a) * d];
}
/* 🌊 La mancha redondeada (2026-11-05, dueño: «sigue manteniendo muchísimo la línea hexagonal… que los bordes generales de la mancha sean más
   redondeados; no importa si se salen un poco, la superficie de efecto se marca con las líneas punteadas»). En vez de ondular cada lado del hexágono,
   el contorno de afuera (con sus esquinas corridas al azar y una panza en cada lado) se vuelve a muestrear cada ~⅓ de casilla y se suaviza muchas
   veces (promedia cada punto con sus vecinos) y se devuelve un poco hacia afuera, así desaparecen los dientes del hexágono y queda una mancha de orilla
   redonda. Esa forma es fija (se guarda por charco); lo que corre es la onda, a lo largo de la orilla, con un número entero de ondas por vuelta. */
const aguaFormas = new Map();
function aguaForma(celdas){
  const clave = celdas.map(c => c.col + ',' + c.fila).sort().join(';');
  const ya = aguaFormas.get(clave);
  if(ya) return ya;
  const lazos = aguaContornos(celdas).map(lazo => {
    const crudo = [];
    lazo.forEach(l => {
      const A = aguaEsquina(l.a[0], l.a[1]), mx = (l.a[0] + l.b[0]) / 2, my = (l.a[1] + l.b[1]) / 2;
      let nx = -(l.b[1] - l.a[1]), ny = l.b[0] - l.a[0]; const n = Math.hypot(nx, ny) || 1; nx /= n; ny /= n;
      if((mx - l.c.x) * nx + (my - l.c.y) * ny < 0){ nx = -nx; ny = -ny; }
      const kx = Math.round(mx * 2), ky = Math.round(my * 2), panza = HEX * (0.05 + 0.3 * superficieAzar(kx, ky, 60));
      crudo.push(A, [mx + nx * panza, my + ny * panza]);
    });
    // Remuestreo parejo (cada ~⅓ de casilla).
    const paso = HEX * 0.33, pts = [];
    for(let k = 0; k < crudo.length; k++){
      const a = crudo[k], b = crudo[(k + 1) % crudo.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(d / paso));
      for(let q = 0; q < m; q++) pts.push([a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m]);
    }
    // Suavizado: cada punto, hacia el promedio de sus vecinos, muchas veces.
    const N = pts.length;
    const area = q => q.reduce((a, p, k) => { const b = q[(k + 1) % q.length]; return a + p[0] * b[1] - b[0] * p[1]; }, 0) / 2;
    const area0 = area(pts);
    if(N >= 6) for(let it = 0; it < 36; it++) [0.5].forEach(f => {
      const ant = pts.map(p => p.slice());
      for(let k = 0; k < N; k++){
        const a = ant[(k - 1 + N) % N], b = ant[(k + 1) % N], p = ant[k];
        pts[k] = [p[0] + f * ((a[0] + b[0]) / 2 - p[0]), p[1] + f * ((a[1] + b[1]) / 2 - p[1])];
      }
    });
    // Que no se achique: se agranda (desde su centro) hasta tener la misma superficie que antes de suavizar (un charco de una casilla, si no, quedaba chiquito).
    const area1 = area(pts);
    if(N >= 6 && area1 && area0 / area1 > 0){
      const f = Math.sqrt(area0 / area1), cx = pts.reduce((a, p) => a + p[0], 0) / N, cy = pts.reduce((a, p) => a + p[1], 0) / N;
      pts.forEach(p => { p[0] = cx + (p[0] - cx) * f; p[1] = cy + (p[1] - cy) * f; });
    }
    // La normal hacia afuera del agua: los lados de afuera se recorren siempre con el agua del mismo lado (aguaContornos), así que basta mirar uno.
    const l0 = lazo[0], tx = l0.b[0] - l0.a[0], ty = l0.b[1] - l0.a[1], m0x = (l0.a[0] + l0.b[0]) / 2 - l0.c.x, m0y = (l0.a[1] + l0.b[1]) / 2 - l0.c.y;
    const signo = (-ty * m0x + tx * m0y) >= 0 ? 1 : -1;
    const nor = pts.map((p, k) => {
      const a = pts[(k - 1 + N) % N], b = pts[(k + 1) % N]; let x = -(b[1] - a[1]) * signo, y = (b[0] - a[0]) * signo; const n = Math.hypot(x, y) || 1;
      return [x / n, y / n];
    });
    // El suavizado achica un poco las puntas: se devuelve hacia afuera (que se salga un poco no importa: lo exacto es la línea punteada).
    pts.forEach((p, k) => { p[0] += nor[k][0] * HEX * 0.1; p[1] += nor[k][1] * HEX * 0.1; });
    let largo = 0; const s = pts.map((p, k) => { const v = largo; const b = pts[(k + 1) % N]; largo += Math.hypot(b[0] - p[0], b[1] - p[1]); return v; });
    // 🌊 Ondulación amplia (2026-11-06, dueño: «de lejos se ve muy redondo… una ondulación más amplia para que no se vea tan redondo»): unos pocos
    // lóbulos grandes y fijos a lo largo de la orilla (entrantes y salientes de casi media casilla), distintos en cada charco (salen de su posición).
    const c0 = celdas[0] || {col: 0, fila: 0}, az = q => superficieAzar(c0.col, c0.fila, 70 + q);
    const k1 = Math.max(2, Math.round(largo / (HEX * 3.2))), k2 = k1 + 2 + Math.floor(az(1) * 3), f1 = az(2) * 6.28, f2 = az(3) * 6.28;
    const amp1 = Math.min(HEX * 0.3, largo * 0.025), amp2 = amp1 * 0.5;   // un charco chico ondula menos (si no, quedaba con puntas)
    pts.forEach((p, k) => {
      const u = s[k] / largo, o = amp1 * Math.sin(Math.PI * 2 * k1 * u + f1) + amp2 * Math.sin(Math.PI * 2 * k2 * u + f2);
      p[0] += nor[k][0] * o; p[1] += nor[k][1] * o;
    });
    // (las normales, de nuevo, sobre la orilla ondulada)
    pts.forEach((p, k) => {
      const a = pts[(k - 1 + N) % N], b = pts[(k + 1) % N]; let x = -(b[1] - a[1]) * signo, y = (b[0] - a[0]) * signo; const n = Math.hypot(x, y) || 1;
      nor[k] = [x / n, y / n];
    });
    return {pts, nor, s, largo, ondas: Math.max(3, Math.round(largo / (HEX * 1.3)))};
  });
  if(aguaFormas.size > 60) aguaFormas.clear();
  const forma = {lazos};
  aguaFormas.set(clave, forma);
  return forma;
}
// La orilla (o una onda de adentro, corrida `adentro` hacia el agua), con la onda que corre en fase `fase`.
function aguaTrazar(forma, amp, adentro, fase){
  ctx.beginPath();
  forma.lazos.forEach(L => {
    const N = L.pts.length;
    for(let k = 0; k <= N; k++){
      const i = k % N, p = L.pts[i], n = L.nor[i], u = L.s[i] / L.largo;
      const off = amp * Math.sin(Math.PI * 2 * L.ondas * u - fase) + amp * 0.45 * Math.sin(Math.PI * 2 * (L.ondas + 2) * u + fase * 0.7) - adentro;
      const x = p[0] + n[0] * off, y = p[1] + n[1] * off;
      if(!k) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  });
}
function aguaDibujar(celdas, z){
  const lazos = aguaForma(celdas), t = performance.now() / 1000, amp = HEX * 0.06;
  aguaTrazar(lazos, amp, 0, t * 1.6);
  ctx.fillStyle = 'rgba(52,118,178,.58)'; ctx.fill();
  ctx.save();
  ctx.clip();
  // Brillos sueltos que se mecen.
  celdas.forEach(c => {
    if(superficieAzar(c.col, c.fila, 40) < 0.45) return;
    const p = hexCentro(c.col, c.fila), dx = (superficieAzar(c.col, c.fila, 41) - 0.5) * HEX * 0.8, dy = (superficieAzar(c.col, c.fila, 42) - 0.5) * HEX * 0.8;
    const a = 0.08 + 0.08 * Math.sin(t * 1.3 + superficieAzar(c.col, c.fila, 43) * 6.28);
    ctx.fillStyle = `rgba(200,232,252,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(p.x + dx + Math.sin(t * 0.7 + dy) * HEX * 0.05, p.y + dy, HEX * 0.32, HEX * 0.09, -0.35, 0, Math.PI * 2); ctx.fill();
  });
  // Las ondas de adentro, más tenues, con otra fase.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  aguaTrazar(lazos, amp * 0.8, HEX * 0.16, t * 1.6 + 1.9);
  ctx.lineWidth = 1.4 / z; ctx.strokeStyle = 'rgba(190,228,252,.32)'; ctx.stroke();
  aguaTrazar(lazos, amp * 0.6, HEX * 0.3, t * 1.6 + 3.8);
  ctx.lineWidth = 1.1 / z; ctx.strokeStyle = 'rgba(190,228,252,.16)'; ctx.stroke();
  ctx.restore();
  // La orilla: una línea clara que brilla de a ratos.
  aguaTrazar(lazos, amp, 0, t * 1.6);
  ctx.lineJoin = 'round'; ctx.lineWidth = 2 / z;
  ctx.strokeStyle = `rgba(175,220,250,${(0.5 + 0.18 * Math.sin(t * 2.1)).toFixed(3)})`; ctx.stroke();
  bordeHexPunteado(celdas, z, 'rgba(190,228,255,.5)');   // qué casillas están mojadas, exactas (2026-11-05)
}
/* 💧 Pasos en el agua (2026-11-05, dueño: «al caminar por un charco, cada paso deja ondas que se abren y se apagan detrás del token»). Solo dibujo, en
   cada pantalla: el listener de los tokens (js/09) avisa cuando otro token cambia de casilla (con su ruta, o de la casilla de antes a la nueva) y
   moverToken/moverTokenLibre (js/07) cuando se mueve el propio. Por cada casilla del camino que es agua (y si el token la toca: levitando o volando
   no), unos anillos que se abren desde el centro, uno detrás del otro al ritmo del paso. No se guarda nada en Firebase. */
/* 👣 La estela en los líquidos (2026-12-04, dueño: «va así»): también en el aceite, el napalm y el aceite encendido, y la estela queda en las
   **últimas 3 casillas** que pisó, con ondas que se siguen abriendo y se apagan despacio (~6 s; la más vieja primero). Agua: celestes; aceite:
   oscuras, lentas y con brillo tornasolado; napalm / aceite encendido: naranjas, con chispas. La ven todos los que ven esa casilla: **en sigilo
   también** (dueño, 2026-12-03: «eso me parece divertido»); no la del que el GM ocultó con el 🙈, ni en la niebla. Con «reducir movimiento»,
   una mancha quieta que se apaga. */
const aguaOndas = [];          // {id, x, y, col, fila, t0, liq}
const aguaOndasVistas = new Map();   // id → 'ruta' recién dibujada (la propia vuelve del listener: no repetirla)
const AGUA_ONDA_MS = 1700, AGUA_PASO_MS = 320, PISADA_MS = 6000, PISADA_CASILLAS = 3, PISADA_RELEVO = 1500;
// Qué líquido hay en esa casilla para ese token ('' si ninguno, o si no lo toca: volando, levitando, bajo tierra).
function liquidoEn(t, c){
  if(!t || t.bajoTierra || (typeof vuelaToken === 'function' && vuelaToken(t)) || (typeof statPiesDe === 'function' && statPiesDe(t, 'levitar') > 0)) return '';
  let liq = '';
  for(const el of elementos.values()){
    const tipo = typeof esNapalm === 'function' && esNapalm(el) ? 'napalm' : typeof esAceite === 'function' && esAceite(el) ? 'aceite' : esAgua(el) ? 'agua' : '';
    if(!tipo || !celdasDeElemento(el).some(x => x.col === c.col && x.fila === c.fila)) continue;
    if(tipo === 'napalm') return 'napalm';   // el fuego manda sobre lo que tenga abajo
    if(!liq || tipo === 'aceite') liq = tipo;
  }
  return liq;
}
function aguaPasos(id, celdas){
  const t = tokens.get(id);
  if(!t || !celdas || !celdas.length || t.bajoTierra) return;
  const clave = celdas.map(c => c.col + ',' + c.fila).join(';'), ya = aguaOndasVistas.get(id);
  if(ya && ya.clave === clave && Date.now() - ya.ms < 4000) return;
  aguaOndasVistas.set(id, {clave, ms: Date.now()});
  const ahora = performance.now();
  let alguna = false;
  celdas.forEach((c, i) => {
    const liq = liquidoEn(t, c);
    if(!liq) return;
    const p = hexCentro(c.col, c.fila);
    for(let k = aguaOndas.length - 1; k >= 0; k--) if(aguaOndas[k].id === id && aguaOndas[k].col === c.col && aguaOndas[k].fila === c.fila) aguaOndas.splice(k, 1);   // una pisada por casilla: la nueva
    aguaOndas.push({id, x: p.x, y: p.y, col: c.col, fila: c.fila, t0: ahora + i * AGUA_PASO_MS, liq});
    alguna = true;
  });
  if(!alguna) return;
  // La estela (las últimas 3 pisadas) la recorta el dibujo: cada pisada nueva apaga la de 3 casillas atrás (también en un movimiento largo de una vez).
  if(aguaOndas.length > 80) aguaOndas.splice(0, aguaOndas.length - 80);
  pedirDibujo();
}
const pisadaQuieta = () => { try{ return menosAnimaciones(); }catch(e){ return false; } };
// ¿Se ve esa pisada? El 🙈 del GM la esconde; la niebla (la de guerra o la de una varita), también. El sigilo no.
function pisadaSeVe(o){
  const t = tokens.get(o.id);
  if(soyGM) return true;
  if(t && t.oculto) return false;
  try{ if(typeof nieblaSet === 'function' && nieblaSet().has(nbPack(o.col, o.fila))) return false; }catch(e){}
  try{ if(typeof nieblaAplica === 'function' && nieblaAplica() && typeof nieblaVista !== 'undefined' && !nieblaVista.has(nbPack(o.col, o.fila))) return false; }catch(e){}
  return true;
}
const PISADA_COLOR = {agua: [205, 236, 255], aceite: [60, 48, 70], napalm: [255, 236, 170]};   // el napalm, casi blanco: sobre el naranja del fuego se ve
// → true mientras quede alguna pisada por dibujar (js/05, debajo de los tokens).
function aguaOndasDibujar(z){
  if(!aguaOndas.length) return false;
  const ahora = performance.now(), quieta = pisadaQuieta();
  // Cuándo la reemplazó la pisada que está 3 casillas más adelante (de ese mismo token): desde ahí se apaga en PISADA_RELEVO ms.
  const porToken = new Map();
  aguaOndas.forEach(o => { if(o.t0 <= ahora){ if(!porToken.has(o.id)) porToken.set(o.id, []); porToken.get(o.id).push(o); } });
  porToken.forEach(l => { l.sort((a, b) => a.t0 - b.t0); l.forEach((o, i) => { o.relevo = i + PISADA_CASILLAS < l.length ? l[i + PISADA_CASILLAS].t0 : 0; }); });
  const vidaDe = o => Math.min(1 - (ahora - o.t0) / PISADA_MS, o.relevo ? 1 - (ahora - o.relevo) / PISADA_RELEVO : 1);
  for(let i = aguaOndas.length - 1; i >= 0; i--) if(aguaOndas[i].t0 <= ahora && vidaDe(aguaOndas[i]) <= 0) aguaOndas.splice(i, 1);
  ctx.save();
  for(const o of aguaOndas){
    const edad = ahora - o.t0;
    if(edad < 0 || !pisadaSeVe(o)) continue;
    const vida = vidaDe(o);   // se apaga despacio (y más rápido cuando ya quedó 3 pisadas atrás)
    const [cr, cg, cb] = PISADA_COLOR[o.liq] || PISADA_COLOR.agua;
    if(quieta){   // «reducir movimiento»: una mancha quieta que se apaga
      ctx.beginPath(); ctx.ellipse(o.x, o.y, HEX * 0.45, HEX * 0.37, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${(0.35 * vida).toFixed(3)})`; ctx.fill();
      continue;
    }
    const ciclo = o.liq === 'aceite' ? 2600 : AGUA_ONDA_MS;   // el aceite, más lento y espeso
    for(let k = 0; k < 3; k++){
      const p = ((edad - k * (ciclo / 3)) % ciclo) / ciclo;
      if(edad - k * (ciclo / 3) < 0) continue;
      const r = HEX * (0.18 + 0.75 * p), a = (1 - p) * (0.75 - k * 0.15) * vida;
      ctx.beginPath(); ctx.ellipse(o.x, o.y, r, r * 0.82, 0, 0, Math.PI * 2);
      if(o.liq === 'aceite'){
        // espeso y tornasolado: una línea oscura y, encima, un brillo que cambia de color con el ángulo
        ctx.lineWidth = (5 - k * 0.8) / z; ctx.strokeStyle = `rgba(${cr},${cg},${cb},${a.toFixed(3)})`; ctx.stroke();
        const g = ctx.createLinearGradient(o.x - r, o.y - r, o.x + r, o.y + r);
        const tono = (edad / 20 + k * 60) % 360;
        g.addColorStop(0, `hsla(${tono},90%,72%,${(a * 0.95).toFixed(3)})`); g.addColorStop(0.5, `hsla(${(tono + 120) % 360},90%,72%,${(a * 0.95).toFixed(3)})`); g.addColorStop(1, `hsla(${(tono + 240) % 360},90%,72%,${(a * 0.95).toFixed(3)})`);
        ctx.lineWidth = 2.4 / z; ctx.strokeStyle = g; ctx.stroke();
      }else{
        ctx.lineWidth = (o.liq === 'napalm' ? 3.6 : 2.2 - k * 0.5) * (1 - p * 0.5) / z; ctx.strokeStyle = `rgba(${cr},${cg},${cb},${a.toFixed(3)})`; ctx.stroke();
      }
    }
    if(o.liq === 'napalm'){   // alguna chispa que salta
      for(let k = 0; k < 3; k++){
        const sem = superficieAzar(o.col, o.fila, 40 + k), per = 900 + 400 * sem, q = ((edad + sem * per) % per) / per;
        const ang = sem * Math.PI * 2, d = HEX * (0.2 + 0.35 * q);
        const sx = o.x + Math.cos(ang) * d, sy = o.y + Math.sin(ang) * d * 0.8 - HEX * 0.35 * q;
        ctx.beginPath(); ctx.arc(sx, sy, (1.8 - q) / z * 1.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,${200 - 80 * q | 0},80,${((1 - q) * vida).toFixed(3)})`; ctx.fill();
      }
    }
  }
  ctx.restore();
  return true;
}
/* 🔥 Lo que arde (dueño, 2026-10-17: «para superficies incendiadas, buscate algún tipo de textura»): el terreno incendiado y las zonas de fuego.
   Una mancha de brasas (rojo oscuro, borde desparejo y un poco borroso), encima un resplandor naranja-amarillo por casilla que titila, y
   chispas que suben y se apagan. Todo dibujado (sin imágenes). */
/* La línea punteada sobre el borde EXACTO de las casillas del efecto (2026-10-24, dueño: «la línea punteada me gusta, pero que delimite claramente los
   hexágonos donde el efecto sucede; me gusta que las rayitas se desplacen; está bueno el efecto orgánico por fuera de la grilla, pero que esté la línea de
   puntos que aclare cualquier ambigüedad»): cada lado de una casilla que no toca otra del grupo, con las rayitas corriendo; debajo, una sombra para que se
   lea sobre cualquier fondo. La usan el fuego (abajo) y las zonas y auras de curación (js/70). */
function bordeHexPunteado(celdas, z, color, o){   // o (2026-11-18, la sombra del Meteoro): {solido, ancho, contraste} para un borde que se vea sobre cualquier fondo
  if(!celdas || !celdas.length) return;
  const set = new Set(celdas.map(c => c.col + ',' + c.fila)), t = performance.now() / 1000;
  ctx.save();
  ctx.beginPath();
  celdas.forEach(c => {
    const cubo = hexACubo(c), h = hexCentro(c.col, c.fila);
    VECINO_LADO.forEach(([vq, vr], i) => {
      const nq = cubo.q + vq, nr = cubo.r + vr;
      if(set.has(cuboACol(nq, nr) + ',' + cuboAFila(nq, nr))) return;
      const a = ESQUINAS[i], b = ESQUINAS[(i + 1) % 6];
      ctx.moveTo(h.x + a[0], h.y + a[1]);
      ctx.lineTo(h.x + b[0], h.y + b[1]);
    });
  });
  ctx.lineCap = 'round';
  o = o || {};
  if(!o.solido){ ctx.setLineDash([7 / z, 6 / z]); ctx.lineDashOffset = -t * 14 / z; }
  ctx.strokeStyle = o.contraste || 'rgba(0,0,0,.22)'; ctx.lineWidth = (o.ancho ? o.ancho * 2.2 : 3) / z; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = (o.ancho || 1.4) / z; ctx.stroke();
  ctx.restore();
}
/* 🔥☁ El contorno de una zona (2026-11-28, dueño: «el muro de fuego, que se vea mejor… subirle el brillo y ponerle una línea/contorno. Lo mismo
   para las nubes»). Una sola línea alrededor de TODA la zona (los lados de afuera de sus casillas, no cada hexágono), en tres pasadas: un resplandor
   ancho y tenue del color de la zona, un filo oscuro finito (para que se lea sobre cualquier fondo) y la línea clara encima. El ancho es en píxeles
   de pantalla (casi igual de lejos y de cerca). Va debajo de los tokens, como la zona: no los tapa. `o.pulso` (0–1) hace latir el brillo (el fuego);
   con «reducir movimiento», quieto. El camino se arma una vez por forma (Path2D) y se reusa en cada cuadro. Reemplaza a la línea punteada tenue. */
const zonaContornoCaminos = new Map();
function zonaContornoCamino(celdas){
  const clave = celdas.map(c => c.col + ',' + c.fila).join(';');
  let pth = zonaContornoCaminos.get(clave);
  if(pth) return pth;
  pth = new Path2D();
  const set = new Set(celdas.map(c => c.col + ',' + c.fila));
  celdas.forEach(c => {
    const cubo = hexACubo(c), h = hexCentro(c.col, c.fila);
    VECINO_LADO.forEach(([vq, vr], i) => {
      if(set.has(cuboACol(cubo.q + vq, cubo.r + vr) + ',' + cuboAFila(cubo.q + vq, cubo.r + vr))) return;
      const a = ESQUINAS[i], b = ESQUINAS[(i + 1) % 6];
      pth.moveTo(h.x + a[0], h.y + a[1]); pth.lineTo(h.x + b[0], h.y + b[1]);
    });
  });
  if(zonaContornoCaminos.size > 80) zonaContornoCaminos.clear();
  zonaContornoCaminos.set(clave, pth);
  return pth;
}
const zonaQuieta = () => { try{ return menosAnimaciones(); }catch(e){ return false; } };
// Un color (rgba(…) o #rrggbb) → [r, g, b].
function zonaRgb(color){
  const s = String(color || '');
  const m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if(m) return [+m[1], +m[2], +m[3]];
  const h = s.match(/^#([0-9a-f]{6})$/i);
  if(h) return [0, 2, 4].map(i => parseInt(h[1].slice(i, i + 2), 16));
  return [230, 220, 200];
}
// El color de la línea: el de la zona, más claro y más fuerte (mezclado con blanco y más saturado).
function zonaColorBorde(color, alfa){
  const [r, g, b] = zonaRgb(color), m = (r + g + b) / 3;
  const sat = v => Math.max(0, Math.min(255, m + (v - m) * 1.35));
  const cl = v => Math.round(Math.min(255, sat(v) + (255 - sat(v)) * 0.32));
  return `rgba(${cl(r)},${cl(g)},${cl(b)},${alfa === undefined ? 0.95 : alfa})`;
}
// ¿Una zona común (sin nube, fuego ni superficie) lleva el contorno? Las zonas visibles; no las formas libres, las trampas sin disparar como zona,
// las invisibles para jugadores, las sólidas ni las de transparencia 0 (esas conservan su borde de siempre).
function zonaConContorno(el){ return !!(el && el.zona && !el.invisible && !el.solido && el.alfa !== 0 && !el.colision); }
function zonaContorno(celdas, z, color, o){
  if(!celdas || !celdas.length) return;
  o = o || {};
  const pth = zonaContornoCamino(celdas), k = Math.max(0.85, Math.min(1.35, Math.sqrt(z)));   // de cerca, un poco más gruesa
  const lat = o.pulso && !zonaQuieta() ? o.pulso : 0;
  const [r, g, b] = zonaRgb(o.brillo || color);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.setLineDash([]);
  ctx.strokeStyle = `rgba(${r},${g},${b},${(0.28 + 0.12 * lat).toFixed(3)})`; ctx.lineWidth = 9 * k / z; ctx.stroke(pth);   // el resplandor
  ctx.strokeStyle = 'rgba(12,8,10,.55)'; ctx.lineWidth = 4.2 * k / z; ctx.stroke(pth);                                         // el filo oscuro
  ctx.strokeStyle = zonaColorBorde(color, (0.88 + 0.12 * lat).toFixed(3)); ctx.lineWidth = 2.3 * k / z; ctx.stroke(pth);      // la línea
  ctx.restore();
}
/* ☁🔥 El contorno con la forma de la nube y del fuego (2026-11-28, el dueño eligió entre ideas dibujadas: nubes «C», fuego «E»; «probemos,
   siempre y cuando no ralenticen el programa»). Lo que no cambia entre cuadros se arma UNA vez por forma (las casillas) y se guarda en
   `zonaFormas`: los lados de afuera (`lados`, para las llamas), la caja (para saber si está en pantalla) y la línea de algodón de la nube
   (`algodon`, unos tramos de puntos en coordenadas del mapa: no depende del zoom). En cada cuadro solo se corren esos puntos un poquito. */
const zonaFormas = new Map();
function zonaForma(celdas){
  const clave = celdas.map(c => c.col + ',' + c.fila).join(';');
  let f = zonaFormas.get(clave);
  if(f) return f;
  const set = new Set(celdas.map(c => c.col + ',' + c.fila)), lados = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  celdas.forEach(c => {
    const cubo = hexACubo(c), h = hexCentro(c.col, c.fila);
    x0 = Math.min(x0, h.x); y0 = Math.min(y0, h.y); x1 = Math.max(x1, h.x); y1 = Math.max(y1, h.y);
    VECINO_LADO.forEach(([vq, vr], i) => {
      if(set.has(cuboACol(cubo.q + vq, cubo.r + vr) + ',' + cuboAFila(cubo.q + vq, cubo.r + vr))) return;
      const a = ESQUINAS[i], b = ESQUINAS[(i + 1) % 6], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(mx, my);
      lados.push({ax: h.x + a[0], ay: h.y + a[1], bx: h.x + b[0], by: h.y + b[1], nx: mx / d, ny: my / d, col: c.col, fila: c.fila, i});
    });
  });
  const m = HEX * 2.8;   // lo que se sale la mancha, las llamas y el resplandor
  f = {clave, set, lados, caja: {x0: x0 - m, y0: y0 - m, x1: x1 + m, y1: y1 + m}, algodon: null, llamas: null};
  if(zonaFormas.size > 80) zonaFormas.clear();
  zonaFormas.set(clave, f);
  return f;
}
// ¿Se ve algo de la forma en la pantalla? (lo que está fuera no se anima ni se dibuja)
function zonaEnPantalla(f){
  if(typeof vista === 'undefined' || !anchoPx) return true;
  const z = vista.zoom, x0 = -vista.x / z, y0 = -vista.y / z, x1 = x0 + anchoPx / z, y1 = y0 + altoPx / z, c = f.caja;
  return !(c.x1 < x0 || c.x0 > x1 || c.y1 < y0 || c.y0 > y1);
}
/* ☁ La línea de algodón: el borde de afuera de la mancha de la nube (las mismas panzas redondas de `trazarManchon` con la forma de la nube, y los
   pedacitos de las casillas que asoman entre panza y panza). Se muestrea cada arco y se guardan los tramos de puntos que no caen adentro de otra
   panza ni de una casilla de la nube; cada punto con su normal (hacia afuera) y su fase (para la onda). */
function nubeAlgodon(f){
  if(!f.algodon) f.algodon = {tramos: manchaBorde(f, {radio: [0.5, 0.35], sale: [0, 0.35]}), quieto: null};
  return f.algodon;
}
// El borde de afuera de una mancha de `trazarManchon` (las casillas más las panzas de radio y salida `R`), en tramos de puntos [x, y, nx, ny, fase]
// (2026-11-28: lo usan la línea de algodón de la nube y, con las panzas del fuego, las llamas).
function manchaBorde(f, R){
  const panzas = [];
  f.lados.forEach(l => {
    const p = hexCentro(l.col, l.fila), mx = (l.ax + l.bx) / 2 - p.x, my = (l.ay + l.by) / 2 - p.y;
    const u = superficieAzar(l.col, l.fila, 20 + l.i), w = superficieAzar(l.col, l.fila, 30 + l.i);
    const sale = HEX * (R.sale[0] + R.sale[1] * w), r = HEX * (R.radio[0] + R.radio[1] * u);
    panzas.push({x: p.x + mx + l.nx * sale, y: p.y + my + l.ny * sale, r});
  });
  const enCelda = (x, y) => { const v = mundoAHex(x, y); return !!(v && f.set.has(v.col + ',' + v.fila)); };
  const adentro = (x, y, salvo) => panzas.some((k, j) => j !== salvo && (x - k.x) ** 2 + (y - k.y) ** 2 < (k.r - 0.4) ** 2) || enCelda(x, y);
  const fase = (x, y) => (x * 0.9 + y * 0.6) / HEX * 1.25;
  const tramos = [];
  const cortar = pts => {   // pts: [x, y, nx, ny, ok] en orden, cerrado si `cerrado`; devuelve los tramos seguidos de puntos ok
    let ini = pts.findIndex(p => !p[4]);
    if(ini < 0){ tramos.push(Float32Array.from(pts.concat([pts[0]]).flatMap(p => [p[0], p[1], p[2], p[3], fase(p[0], p[1])]))); return; }
    let cur = [];
    for(let k = 1; k <= pts.length; k++){
      const p = pts[(ini + k) % pts.length];
      if(p[4]) cur.push(p);
      else if(cur.length){ if(cur.length > 1) tramos.push(Float32Array.from(cur.flatMap(q => [q[0], q[1], q[2], q[3], fase(q[0], q[1])]))); cur = []; }
    }
  };
  panzas.forEach((k, j) => {
    const n = Math.max(16, Math.ceil(Math.PI * 2 * k.r / (HEX * 0.07))), pts = [];
    for(let s = 0; s < n; s++){
      const a = s / n * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a), x = k.x + k.r * cx, y = k.y + k.r * cy;
      pts.push([x, y, cx, cy, !adentro(x, y, j)]);
    }
    cortar(pts);
  });
  // Los pedacitos de los lados de las casillas que quedan fuera de toda panza (en las puntas).
  f.lados.forEach(l => {
    const n = 8; let cur = [];
    for(let s = 0; s <= n; s++){
      const t = s / n, x = l.ax + (l.bx - l.ax) * t, y = l.ay + (l.by - l.ay) * t;
      const fuera = !panzas.some(k => (x - k.x) ** 2 + (y - k.y) ** 2 < k.r ** 2);
      if(fuera) cur.push([x, y, l.nx, l.ny]);
      else if(cur.length){ if(cur.length > 1) tramos.push(Float32Array.from(cur.flatMap(q => [q[0], q[1], q[2], q[3], fase(q[0], q[1])]))); cur = []; }
    }
    if(cur.length > 1) tramos.push(Float32Array.from(cur.flatMap(q => [q[0], q[1], q[2], q[3], fase(q[0], q[1])])));
  });
  return tramos;
}
// Arma el camino de la línea de algodón; `t` (segundos) la ondula: respira toda junta y una onda lenta la recorre. Sin `t`, quieta (y guardada).
function nubeAlgodonCamino(alg, t){
  if(t === null && alg.quieto) return alg.quieto;
  const pth = new Path2D(), A = HEX * 0.05, resp = t === null ? 0 : Math.sin(t * 0.9);
  alg.tramos.forEach(tr => {
    for(let i = 0; i < tr.length; i += 5){
      const d = t === null ? 0 : A * (0.55 * resp + 0.45 * Math.sin(t * 1.4 + tr[i + 4]));
      const x = tr[i] + tr[i + 2] * d, y = tr[i + 1] + tr[i + 3] * d;
      if(i) pth.lineTo(x, y); else pth.moveTo(x, y);
    }
  });
  if(t === null) alg.quieto = pth;
  return pth;
}
/* ☁🔥 El borde de las casillas por adentro de una nube o de un fuego, punteado y quieto (2026-11-28; segunda vuelta el mismo día, dueño, con los
   Pedos Tóxicos sobre un mapa claro: «no se aprecia bien la línea punteada de los hexágonos… habría que darle un poco más de brillo»). Dos pasadas
   del mismo camino guardado (`zonaContornoCamino`) y las mismas rayitas: abajo un filo oscuro finito y semitransparente (para que se lea sobre un
   fondo claro o una nube clara) y encima la rayita, casi blanca con un tinte del color de la zona (70 % hacia el blanco), para que se lea sobre lo oscuro.
   Sigue siendo más fina y apagada que la línea de algodón. Una sola pasada más por zona y por cuadro: nada que armar de nuevo. Detalles: P382. */
function zonaColorClaro(color, mezcla, alfa){
  const [r, g, b] = zonaRgb(color), cl = v => Math.round(v + (255 - v) * mezcla);
  return `rgba(${cl(r)},${cl(g)},${cl(b)},${alfa})`;
}
function casillasPunteado(celdas, z, k, color){
  const pth = zonaContornoCamino(celdas);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.setLineDash([6 / z, 5 / z]);
  ctx.strokeStyle = 'rgba(14,8,20,.42)'; ctx.lineWidth = 3 * k / z; ctx.stroke(pth);   // el filo oscuro, debajo
  ctx.strokeStyle = zonaColorClaro(color, 0.7, 0.9); ctx.lineWidth = 1.9 * k / z; ctx.stroke(pth);   // la rayita clara
  ctx.restore();
}
// ☁ «C»: la línea de algodón (clara, del color de la nube, con un resplandor ancho y tenue debajo) y, por adentro, el borde de las casillas que
// toca, tenue, punteado y quieto (para que se sepa qué casillas cuentan).
function nubeContorno(celdas, color, z, o){
  const f = zonaForma(celdas), k = Math.max(0.85, Math.min(1.35, Math.sqrt(z)));
  const base = NUBE_BORDE.get(color) || color, [r, g, b] = zonaRgb(base);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  casillasPunteado(celdas, z, k, base);   // las casillas, punteado
  const t = o && o.anima && !zonaQuieta() ? performance.now() / 1000 : null;
  const pth = nubeAlgodonCamino(nubeAlgodon(f), t);
  ctx.strokeStyle = `rgba(${r},${g},${b},.24)`; ctx.lineWidth = 7 * k / z; ctx.stroke(pth);   // el resplandor (un trazo ancho: sin desenfoque)
  ctx.strokeStyle = zonaColorBorde(base, 0.9); ctx.lineWidth = 2.4 * k / z; ctx.stroke(pth);   // la línea de algodón
  ctx.restore();
  return t !== null;
}
/* 🔥 «E»: lengüetas de llama por el contorno de la mancha del fuego (2026-11-28, segunda vuelta; dueño: «en la muestra, la animación del fuego no
   estaba alrededor del hexágono sino alrededor del contorno mismo del efecto de fuego. Lo preferiría así»). El contorno es el borde de afuera de la
   mancha redondeada del relleno (las casillas y las panzas de `fuegoManchon`), armado UNA vez por zona y guardado (`f.llamas`): los puntos de base,
   cada uno con su normal y su azar. Encima, un anillo naranja con resplandor que sigue ese mismo contorno (quieto: un camino guardado). Las lengüetas
   son finitas, naranjas con la punta amarilla, y suben, bajan y se mecen; todas juntas en dos rellenos por cuadro (cuerpo naranja, punta amarilla;
   la base roja es el anillo), sin degradados ni desenfoque, y las que caen fuera de la pantalla no se arman. Con «reducir movimiento», quietas a media altura. */
const FUEGO_PANZAS = {radio: [0.42, 0.22], sale: [-0.04, 0.2]};   // las mismas de `fuegoManchon`
function fuegoLlamas(f){
  if(f.llamas) return f.llamas;
  const tramos = manchaBorde(f, FUEGO_PANZAS), paso = HEX * 0.2, pts = [];
  const azar = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  const anillo = new Path2D();
  tramos.forEach(tr => {
    let resto = paso * azar(tr[0], tr[1], 1);
    for(let i = 0; i < tr.length; i += 5){
      const x = tr[i], y = tr[i + 1];
      if(i){ anillo.lineTo(x, y); resto -= Math.hypot(x - tr[i - 5], y - tr[i - 4]); } else anillo.moveTo(x, y);
      if(resto <= 0){ resto += paso; pts.push(x, y, tr[i + 2], tr[i + 3], azar(x, y, 2), azar(x, y, 3)); }
    }
  });
  f.llamas = {pts: Float32Array.from(pts), anillo};
  return f.llamas;
}
function fuegoLenguetas(celdas, z){
  const f = zonaForma(celdas), ll = fuegoLlamas(f), P = ll.pts, quieto = zonaQuieta(), s = quieto ? 0 : performance.now() / 1000;
  const k = Math.max(0.85, Math.min(1.35, Math.sqrt(z)));
  const n = P.length / 6, salto = n > 420 || z < 0.45 ? 2 : 1;   // muchas o muy de lejos: una sí y una no
  const cuerpo = new Path2D(), punta = new Path2D();
  // Lo que queda fuera de la pantalla no se arma (una zona grande vista de cerca).
  const vx0 = -vista.x / z - HEX, vy0 = -vista.y / z - HEX, vx1 = vx0 + anchoPx / z + 2 * HEX, vy1 = vy0 + altoPx / z + 2 * HEX;
  const lengua = (pth, bx, by, nx, ny, w, L, sway) => {
    const tx = bx + nx * L + sway, ty = by + ny * L - L * 0.38;   // la punta, torcida hacia arriba
    const mx = bx + nx * L * 0.5, my = by + ny * L * 0.5 - L * 0.12;
    pth.moveTo(bx - ny * w, by + nx * w);
    pth.quadraticCurveTo(mx - ny * w * 0.5, my + nx * w * 0.5, tx, ty);
    pth.quadraticCurveTo(mx + ny * w * 0.5, my - nx * w * 0.5, bx + ny * w, by - nx * w);
    pth.closePath();
  };
  for(let i = 0; i < P.length; i += 6 * salto){
    const bx = P[i], by = P[i + 1], nx = P[i + 2], ny = P[i + 3], u = P[i + 4], v = P[i + 5];
    if(bx < vx0 || bx > vx1 || by < vy0 || by > vy1) continue;
    const sube = quieto ? 0.5 : 0.5 + 0.3 * Math.sin(s * (4 + 3 * u) + v * 6.28) + 0.2 * Math.sin(s * (7.3 + 2 * v) + u * 9);   // 0–1, desparejo
    const L = HEX * (0.16 + 0.26 * v) * (0.45 + 0.75 * sube), w = HEX * (0.07 + 0.035 * u) * salto ** 0.5;
    const sway = quieto ? 0 : Math.sin(s * 2.3 + u * 7) * L * 0.2;
    lengua(cuerpo, bx, by, nx, ny, w, L, sway);
    lengua(punta, bx + nx * L * 0.3, by + ny * L * 0.3 - L * 0.1, nx, ny, w * 0.5, L * 0.66, sway * 0.7);
  }
  const lat = quieto ? 0.5 : 0.5 + 0.5 * Math.sin(s * 3.1) * Math.sin(s * 1.7 + 1);   // el anillo late con las llamas
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(255,110,20,${(0.2 + 0.12 * lat).toFixed(3)})`; ctx.lineWidth = 6 * k / z; ctx.stroke(ll.anillo);   // el resplandor (trazo ancho)
  ctx.strokeStyle = 'rgba(240,96,24,.95)'; ctx.lineWidth = 2.4 * k / z; ctx.stroke(ll.anillo);                                  // el anillo (la base de las llamas)
  ctx.fillStyle = 'rgba(255,112,26,.92)'; ctx.fill(cuerpo);
  ctx.fillStyle = 'rgba(255,226,102,.92)'; ctx.fill(punta);
  ctx.restore();
}
// ⚡ El manchón borroso del fuego (2026-11-06, rendimiento): el desenfoque se hace UNA vez por forma y zoom, en un lienzo aparte, y después se pega
// en cada cuadro (antes se desenfocaba en cada cuadro). Hasta 40 formas guardadas.
const fuegoManchones = new Map();
function fuegoManchon(celdas, z, vivo){
  const esc = z * (typeof dpr === 'number' ? dpr : 1), zq = Math.round(esc * 8) / 8;
  const clave = celdas.map(c => c.col + ',' + c.fila).join(';') + '|' + zq + (vivo ? '|v' : '');
  let m = fuegoManchones.get(clave);
  if(m) return m;
  const cs = celdas.map(c => hexCentro(c.col, c.fila)), mx = HEX * 1.6;
  const x0 = Math.min(...cs.map(p => p.x)) - mx, y0 = Math.min(...cs.map(p => p.y)) - mx, x1 = Math.max(...cs.map(p => p.x)) + mx, y1 = Math.max(...cs.map(p => p.y)) + mx;
  const w = Math.max(1, Math.ceil((x1 - x0) * zq)), h = Math.max(1, Math.ceil((y1 - y0) * zq));
  if(w * h > 4e6) return null;   // (una forma enorme: se dibuja como antes)
  const lz = document.createElement('canvas'); lz.width = w; lz.height = h;
  const g = lz.getContext('2d');
  g.setTransform(zq, 0, 0, zq, -x0 * zq, -y0 * zq);
  g.filter = `blur(${Math.max(1, HEX * 0.08 * zq).toFixed(1)}px)`;
  const set = new Set(celdas.map(c => c.col + ',' + c.fila)), o = {radio: [0.42, 0.22], sale: [-0.04, 0.2]};
  g.beginPath();
  celdas.forEach(c => { const p = hexCentro(c.col, c.fila); g.moveTo(p.x + ESQUINAS[0][0], p.y + ESQUINAS[0][1]); for(let i = 1; i < 6; i++) g.lineTo(p.x + ESQUINAS[i][0], p.y + ESQUINAS[i][1]); g.closePath(); });
  celdas.forEach(c => {   // (las mismas panzas que trazarManchon)
    const p = hexCentro(c.col, c.fila);
    for(let i = 0; i < 6; i++){
      const [ax, ay] = ESQUINAS[i], [bx, by] = ESQUINAS[(i + 1) % 6], mx2 = (ax + bx) / 2, my2 = (ay + by) / 2;
      const v = mundoAHex(p.x + mx2 * 2, p.y + my2 * 2);
      if(v && set.has(v.col + ',' + v.fila)) continue;
      const u = superficieAzar(c.col, c.fila, 20 + i), ww = superficieAzar(c.col, c.fila, 30 + i);
      const sale = HEX * (o.sale[0] + o.sale[1] * ww), r = HEX * (o.radio[0] + o.radio[1] * u), d = Math.hypot(mx2, my2);
      const cx = p.x + mx2 + mx2 / d * sale, cy = p.y + my2 + my2 / d * sale;
      g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, Math.PI * 2);
    }
  });
  g.fillStyle = vivo ? FUEGO_VIVO : 'rgba(120,28,8,.55)'; g.fill();
  m = {lz, x0, y0, w: (x1 - x0), h: (y1 - y0)};
  if(fuegoManchones.size > 40) fuegoManchones.clear();
  fuegoManchones.set(clave, m);
  return m;
}
// 🔥 (2026-11-28) Las zonas de fuego, más vivas: el manchón rojo más encendido y los focos más fuertes (`o.zona`); el Escudo elemental de fuego
// (js/106) llama sin `o` y queda como estaba.
const FUEGO_VIVO = 'rgba(185,52,10,.6)';
function fuegoDibujar(celdas, z, o){
  const s = performance.now() / 1000, lista = celdas.slice(0, 120), vivo = !!(o && o.zona), mas = vivo ? 0.1 : 0;
  ctx.save();
  const man = celdas.length <= 400 ? fuegoManchon(celdas, z, vivo) : null;
  if(man) ctx.drawImage(man.lz, man.x0, man.y0, man.w, man.h);
  else{
    ctx.filter = `blur(${Math.max(1, HEX * 0.08 * z * (typeof dpr === 'number' ? dpr : 1)).toFixed(1)}px)`;
    trazarManchon(celdas, {radio: [0.42, 0.22], sale: [-0.04, 0.2]});
    ctx.fillStyle = vivo ? FUEGO_VIVO : 'rgba(120,28,8,.55)'; ctx.fill();
    ctx.filter = 'none';
  }
  ctx.globalCompositeOperation = 'lighter';
  lista.forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let k = 0; k < 2; k++){   // dos focos por casilla, corridos y cada uno con su ritmo
      const a = superficieAzar(c.col, c.fila, 50 + k), b = superficieAzar(c.col, c.fila, 60 + k);
      const f = (Math.sin(s * (3 + 2 * a) + b * 6.28) + Math.sin(s * (5.3 + a) + a * 9)) / 4 + 0.5;   // 0–1, desparejo
      const x = p.x + (a - 0.5) * HEX * 0.7, y = p.y + (b - 0.5) * HEX * 0.6, r = HEX * (0.42 + 0.18 * f);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,220,110,${(0.32 + mas + 0.25 * f).toFixed(2)})`);
      g.addColorStop(0.45, `rgba(255,120,30,${(0.22 + mas + 0.15 * f).toFixed(2)})`);
      g.addColorStop(1, 'rgba(200,40,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // Chispas: suben, se corren un poco y se apagan.
    for(let k = 0; k < 3; k++){
      const a = superficieAzar(c.col, c.fila, 70 + k), b = superficieAzar(c.col, c.fila, 80 + k);
      const v = ((s * (0.35 + 0.3 * a)) + b) % 1;
      const x = p.x + (a - 0.5) * HEX * 0.9 + Math.sin(s * 2 + a * 10) * HEX * 0.08, y = p.y + HEX * 0.35 - v * HEX * 1.1;
      ctx.fillStyle = `rgba(255,${Math.round(170 + 60 * (1 - v))},80,${(0.85 * (1 - v)).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.2 / z, HEX * 0.045 * (1 - v * 0.5)), 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
  // Dónde quema (2026-11-28, P378/P379): las lengüetas de llama y su anillo por el contorno de la mancha («E») y, por adentro, el borde exacto de
  // las casillas, tenue, punteado y quieto (como en la nube), para que se sepa qué casillas quema.
  if(vivo){
    casillasPunteado(celdas, z, Math.max(0.85, Math.min(1.35, Math.sqrt(z))), 'rgb(255,200,120)');
    fuegoLenguetas(celdas, z);
  }
  else bordeHexPunteado(celdas, z, 'rgba(255,200,120,.42)');   // dónde quema exactamente (2026-10-24)
}
const FUEGO_BORDE = 'rgb(255,160,50)';
/* 🌋 La lava (2026-11-09, dueño: «con bordes no difuminados, sino como si fuera una mancha de lava con detalles de fuego, pero que los bordes sean
   como si fuera un líquido aplastado, espeso»). Las zonas de fuego que se llaman «lava» (la Varita del chorro de lava) ya no son el manchón borroso
   del fuego: son una mancha espesa con la misma forma de lóbulos redondos del charco (aguaForma), borde NÍTIDO. Por capas: una costra oscura afuera,
   la lava derretida adentro (naranja, con centros amarillos), placas que se enfrían (más oscuras, con grietas que brillan) y un brillo de borde.
   Desde el 2026-11-09 (segunda vuelta del dueño): costra casi negra en toda la mancha, el rojo solo lejos de los bordes (la forma desenfocada como
   máscara) y grietas finas que se ramifican con el rojo de atrás; las grietas van en su propia capa y laten en cada cuadro.
   Esa parte es fija: se pinta UNA vez por forma y zoom en un lienzo aparte (como el manchón del fuego). En cada cuadro solo se suma lo que se
   mueve: un pulso lento del brillo, burbujas que se inflan y revientan, llamitas que titilan y chispas que suben. */
/* 🔥💧 El piso de la Mina napalm (dueño, 2026-12-02: «la forma parece más una nube que un líquido. El Napalm es líquido, entonces quiero que la forma
   sea más ondulada, como el charco de agua, pero el efecto sea como de fuego, como si fuera un charco de un líquido prendido fuego»). La orilla es la
   del charco (aguaForma, con la onda que corre, más lenta: es espeso); adentro, el líquido naranja oscuro con los focos y las chispas del fuego y
   ondas que brillan; por la orilla ondulada, el anillo naranja y las lengüetas de llama del fuego, que siguen la onda. */
// 🛢🔥 (P447, 2026-12-03) El aceite encendido se ve igual que el napalm.
function esNapalm(el){ return !!(el && el.zona && /napalm|aceite encendido/i.test(String(el.zonaNombre || el.trampaNombre || '')) && esFuego(el)); }
function fuegoOndaDibujar(celdas, z){
  const forma = aguaForma(celdas), quieto = zonaQuieta(), t = quieto ? 0 : performance.now() / 1000, amp = HEX * 0.06, fase = t * 0.9;
  const k = Math.max(0.85, Math.min(1.35, Math.sqrt(z)));
  ctx.save();
  aguaTrazar(forma, amp, 0, fase);
  ctx.fillStyle = 'rgba(150,38,6,.72)'; ctx.fill();   // el líquido
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  celdas.slice(0, 120).forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let j = 0; j < 2; j++){   // focos que laten, como el fuego
      const a = superficieAzar(c.col, c.fila, 50 + j), b = superficieAzar(c.col, c.fila, 60 + j);
      const f = quieto ? 0.5 : (Math.sin(t * (3 + 2 * a) + b * 6.28) + Math.sin(t * (5.3 + a) + a * 9)) / 4 + 0.5;
      const x = p.x + (a - 0.5) * HEX * 0.7, y = p.y + (b - 0.5) * HEX * 0.6, rr = HEX * (0.42 + 0.18 * f);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, `rgba(255,220,110,${(0.42 + 0.25 * f).toFixed(2)})`);
      g.addColorStop(0.45, `rgba(255,120,30,${(0.32 + 0.15 * f).toFixed(2)})`);
      g.addColorStop(1, 'rgba(200,40,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    }
    if(!quieto) for(let j = 0; j < 3; j++){   // chispas que suben
      const a = superficieAzar(c.col, c.fila, 70 + j), b = superficieAzar(c.col, c.fila, 80 + j), v = ((t * (0.35 + 0.3 * a)) + b) % 1;
      const x = p.x + (a - 0.5) * HEX * 0.9 + Math.sin(t * 2 + a * 10) * HEX * 0.08, y = p.y + HEX * 0.35 - v * HEX * 1.1;
      ctx.fillStyle = `rgba(255,${Math.round(170 + 60 * (1 - v))},80,${(0.85 * (1 - v)).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.2 / z, HEX * 0.045 * (1 - v * 0.5)), 0, Math.PI * 2); ctx.fill();
    }
  });
  // Las ondas de adentro, como en el charco, pero encendidas.
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  aguaTrazar(forma, amp * 0.8, HEX * 0.16, fase + 1.9); ctx.lineWidth = 1.6 / z; ctx.strokeStyle = 'rgba(255,190,90,.38)'; ctx.stroke();
  aguaTrazar(forma, amp * 0.6, HEX * 0.3, fase + 3.8); ctx.lineWidth = 1.2 / z; ctx.strokeStyle = 'rgba(255,170,70,.2)'; ctx.stroke();
  ctx.restore();
  casillasPunteado(celdas, z, k, 'rgb(255,200,120)');   // qué casillas quema, exactas
  // La orilla ondulada: el resplandor, el anillo y las lengüetas de llama sobre la onda.
  const lat = quieto ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.1) * Math.sin(t * 1.7 + 1);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  aguaTrazar(forma, amp, 0, fase);
  ctx.strokeStyle = `rgba(255,110,20,${(0.2 + 0.12 * lat).toFixed(3)})`; ctx.lineWidth = 6 * k / z; ctx.stroke();
  ctx.strokeStyle = 'rgba(240,96,24,.95)'; ctx.lineWidth = 2.4 * k / z; ctx.stroke();
  const cuerpo = new Path2D(), punta = new Path2D(), paso = HEX * 0.2;
  const vx0 = -vista.x / z - HEX, vy0 = -vista.y / z - HEX, vx1 = vx0 + anchoPx / z + 2 * HEX, vy1 = vy0 + altoPx / z + 2 * HEX;
  const lengua = (pth, bx, by, nx, ny, w, L, sway) => {
    const tx = bx + nx * L + sway, ty = by + ny * L - L * 0.38, mx = bx + nx * L * 0.5, my = by + ny * L * 0.5 - L * 0.12;
    pth.moveTo(bx - ny * w, by + nx * w);
    pth.quadraticCurveTo(mx - ny * w * 0.5, my + nx * w * 0.5, tx, ty);
    pth.quadraticCurveTo(mx + ny * w * 0.5, my - nx * w * 0.5, bx + ny * w, by - nx * w);
    pth.closePath();
  };
  forma.lazos.forEach(L => {
    let prox = 0;
    for(let i = 0; i < L.pts.length; i++){
      if(L.s[i] < prox) continue;
      prox = L.s[i] + paso;
      const p = L.pts[i], n = L.nor[i], u0 = L.s[i] / L.largo;
      const off = amp * Math.sin(Math.PI * 2 * L.ondas * u0 - fase) + amp * 0.45 * Math.sin(Math.PI * 2 * (L.ondas + 2) * u0 + fase * 0.7);
      const bx = p[0] + n[0] * off, by = p[1] + n[1] * off;
      if(bx < vx0 || bx > vx1 || by < vy0 || by > vy1) continue;
      const u = superficieAzar(Math.round(p[0]), Math.round(p[1]), 90), v = superficieAzar(Math.round(p[0]), Math.round(p[1]), 91);
      const sube = quieto ? 0.5 : 0.5 + 0.3 * Math.sin(t * (4 + 3 * u) + v * 6.28) + 0.2 * Math.sin(t * (7.3 + 2 * v) + u * 9);
      const Lg = HEX * (0.16 + 0.26 * v) * (0.45 + 0.75 * sube), w = HEX * (0.07 + 0.035 * u), sway = quieto ? 0 : Math.sin(t * 2.3 + u * 7) * Lg * 0.2;
      lengua(cuerpo, bx, by, n[0], n[1], w, Lg, sway);
      lengua(punta, bx + n[0] * Lg * 0.3, by + n[1] * Lg * 0.3 - Lg * 0.1, n[0], n[1], w * 0.5, Lg * 0.66, sway * 0.7);
    }
  });
  ctx.fillStyle = 'rgba(255,112,26,.92)'; ctx.fill(cuerpo);
  ctx.fillStyle = 'rgba(255,226,102,.92)'; ctx.fill(punta);
  ctx.restore();
}
/* 🔥💧 El napalm, fuego líquido (dueño, 2026-12-04: «la forma de "nubecita" del fuego no me gusta… la dejaría igual al napalm, o le buscaría alguna
   forma al napalm para que dé más sensación de fuego líquido»). Las zonas de fuego pasaron a la orilla ondulada que tenía el napalm
   (fuegoOndaDibujar, arriba), y el napalm se volvió un líquido espeso: la orilla del charco de aceite (lóbulos grandes y redondos, quieta), adentro un
   naranja oscuro con franjas encendidas que siguen la forma y corren despacio hacia el centro (como un líquido que fluye), focos, chispas y un brillo
   de superficie; por la orilla, el anillo y las lengüetas de llama. */
function napalmDibujar(celdas, z){
  const forma = aceiteForma(celdas), quieto = zonaQuieta(), t = quieto ? 0 : performance.now() / 1000;
  const k = Math.max(0.85, Math.min(1.35, Math.sqrt(z)));
  ctx.save();
  aceiteOrilla(forma, 0);
  ctx.fillStyle = 'rgba(110,22,4,.88)'; ctx.fill();   // el líquido, espeso
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
  const paso = HEX * 0.34, corre = quieto ? 0.5 : (t * 0.22) % 1;
  forma.lazos.forEach(L => {
    const n = Math.ceil(L.rmax * 0.9 / paso);
    for(let i = 0; i < n; i++){
      const d = (i + corre) * paso, f = 1 - d / L.rmax;
      if(f <= 0.05) continue;
      const borde = Math.min(1, d / (paso * 0.8)), centro = Math.min(1, f / 0.3), a = 0.5 * borde * centro;
      const cg = ctx.createConicGradient(t * 0.15 + i * 0.7, L.cx, L.cy);
      [[0, 0.3], [0.2, 1], [0.4, 0.35], [0.6, 0.9], [0.8, 0.2], [1, 0.3]].forEach(([q, v]) => cg.addColorStop(q, `rgba(255,${i % 2 ? 190 : 120},${i % 2 ? 70 : 30},${(a * v).toFixed(3)})`));
      aceiteFranja(L, f, HEX * 0.1, t * 0.4, i * 0.9);
      ctx.strokeStyle = cg;
      ctx.globalAlpha = 0.45; ctx.lineWidth = paso * 0.9; ctx.stroke();
      ctx.globalAlpha = 0.8; ctx.lineWidth = paso * 0.35; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });
  celdas.slice(0, 120).forEach(c => {
    const p = hexCentro(c.col, c.fila);
    const a = superficieAzar(c.col, c.fila, 50), b = superficieAzar(c.col, c.fila, 60);   // un foco que late por casilla
    const f = quieto ? 0.5 : (Math.sin(t * (3 + 2 * a) + b * 6.28) + Math.sin(t * (5.3 + a) + a * 9)) / 4 + 0.5;
    const x = p.x + (a - 0.5) * HEX * 0.6, y = p.y + (b - 0.5) * HEX * 0.5, rr = HEX * (0.4 + 0.18 * f);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, `rgba(255,220,110,${(0.3 + 0.22 * f).toFixed(2)})`); g.addColorStop(0.5, `rgba(255,110,25,${(0.18 + 0.1 * f).toFixed(2)})`); g.addColorStop(1, 'rgba(200,40,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    if(!quieto) for(let j = 0; j < 3; j++){   // chispas que suben
      const a2 = superficieAzar(c.col, c.fila, 70 + j), b2 = superficieAzar(c.col, c.fila, 80 + j), v = ((t * (0.35 + 0.3 * a2)) + b2) % 1;
      const x2 = p.x + (a2 - 0.5) * HEX * 0.9 + Math.sin(t * 2 + a2 * 10) * HEX * 0.08, y2 = p.y + HEX * 0.35 - v * HEX * 1.1;
      ctx.fillStyle = `rgba(255,${Math.round(170 + 60 * (1 - v))},80,${(0.85 * (1 - v)).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x2, y2, Math.max(1.2 / z, HEX * 0.045 * (1 - v * 0.5)), 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.globalCompositeOperation = 'source-over';
  forma.lazos.forEach(L => {   // el brillo de la superficie: es un líquido
    const x = L.cx - L.rmax * 0.3, y = L.cy - L.rmax * 0.35, g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(HEX, L.rmax * 0.55));
    g.addColorStop(0, 'rgba(255,240,200,.22)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.fillRect(L.cx - L.rmax, L.cy - L.rmax, L.rmax * 2, L.rmax * 2);
  });
  ctx.restore();
  casillasPunteado(celdas, z, k, 'rgb(255,200,120)');   // qué casillas quema, exactas
  // La orilla: el resplandor, el anillo y las lengüetas de llama.
  const lat = quieto ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.1) * Math.sin(t * 1.7 + 1);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  aceiteOrilla(forma, 0);
  ctx.strokeStyle = `rgba(255,110,20,${(0.2 + 0.12 * lat).toFixed(3)})`; ctx.lineWidth = 6 * k / z; ctx.stroke();
  ctx.strokeStyle = 'rgba(240,96,24,.95)'; ctx.lineWidth = 2.4 * k / z; ctx.stroke();
  const cuerpo = new Path2D(), punta = new Path2D(), pasoL = HEX * 0.2;
  const vx0 = -vista.x / z - HEX, vy0 = -vista.y / z - HEX, vx1 = vx0 + anchoPx / z + 2 * HEX, vy1 = vy0 + altoPx / z + 2 * HEX;
  const lengua = (pth, bx, by, nx, ny, w, L, sway) => {
    const tx = bx + nx * L + sway, ty = by + ny * L - L * 0.38, mx = bx + nx * L * 0.5, my = by + ny * L * 0.5 - L * 0.12;
    pth.moveTo(bx - ny * w, by + nx * w);
    pth.quadraticCurveTo(mx - ny * w * 0.5, my + nx * w * 0.5, tx, ty);
    pth.quadraticCurveTo(mx + ny * w * 0.5, my - nx * w * 0.5, bx + ny * w, by - nx * w);
    pth.closePath();
  };
  forma.lazos.forEach(L => {
    let prox = 0;
    for(let i = 0; i < L.pts.length; i++){
      if(L.s[i] < prox) continue;
      prox = L.s[i] + pasoL;
      const p = L.pts[i], n = L.nor[i], bx = p[0], by = p[1];
      if(bx < vx0 || bx > vx1 || by < vy0 || by > vy1) continue;
      const u = superficieAzar(Math.round(bx), Math.round(by), 90), v = superficieAzar(Math.round(bx), Math.round(by), 91);
      const sube = quieto ? 0.5 : 0.5 + 0.3 * Math.sin(t * (4 + 3 * u) + v * 6.28) + 0.2 * Math.sin(t * (7.3 + 2 * v) + u * 9);
      const Lg = HEX * (0.16 + 0.26 * v) * (0.45 + 0.75 * sube), w = HEX * (0.07 + 0.035 * u), sway = quieto ? 0 : Math.sin(t * 2.3 + u * 7) * Lg * 0.2;
      lengua(cuerpo, bx, by, n[0], n[1], w, Lg, sway);
      lengua(punta, bx + n[0] * Lg * 0.3, by + n[1] * Lg * 0.3 - Lg * 0.1, n[0], n[1], w * 0.5, Lg * 0.66, sway * 0.7);
    }
  });
  ctx.fillStyle = 'rgba(255,112,26,.92)'; ctx.fill(cuerpo);
  ctx.fillStyle = 'rgba(255,226,102,.92)'; ctx.fill(punta);
  ctx.restore();
}
/* 🛢 El charco de aceite (P447, dueño, 2026-12-03: «me gusta la A, el charco… el reflejo tornasolado, en lugar de ser recto, curvo, como las manchas
   arcoíris de una mancha de aceite, onduladas con la misma forma del agua… los bordes bien curvos y ondulados, con curvas grandes, no pequeñas: la
   sensación de un líquido espeso y denso»). La Varita del aceite, el Aceite de la Varita gemela y la trampa Aceite resbaladizo. La orilla es la del
   charco (aguaForma) alisada mucho más, con 2 a 4 lóbulos grandes y redondos, y quieta (es espeso). Adentro, oscuro casi negro, con franjas de
   colores que siguen la forma del charco hacia el centro, más fuertes en algunas partes (un degradé que gira despacio) y que se corren muy despacio. */
function esAceite(el){
  if(!el || !el.zona || esFuego(el)) return false;
  return superficieDe(el) === 'aceite' || /aceite/i.test(String(el.zonaNombre || el.trampaNombre || ''));
}
const aceiteFormas = new Map();
function aceiteForma(celdas){
  const clave = celdas.map(c => c.col + ',' + c.fila).sort().join(';');
  const ya = aceiteFormas.get(clave); if(ya) return ya;
  const area = q => q.reduce((a, p, k) => { const b = q[(k + 1) % q.length]; return a + p[0] * b[1] - b[0] * p[1]; }, 0) / 2;
  const lazos = aguaForma(celdas).lazos.map(L => {
    const N = L.pts.length, pts = L.pts.map(p => p.slice()), a0 = area(pts);
    // Alisada mucho (se van las ondas chicas del agua) y devuelta a su tamaño.
    if(N >= 6) for(let it = 0; it < 60; it++){ const ant = pts.map(p => p.slice()); for(let k = 0; k < N; k++){ const a = ant[(k - 1 + N) % N], b = ant[(k + 1) % N], p = ant[k]; pts[k] = [p[0] + 0.5 * ((a[0] + b[0]) / 2 - p[0]), p[1] + 0.5 * ((a[1] + b[1]) / 2 - p[1])]; } }
    const a1 = area(pts), cx = pts.reduce((a, p) => a + p[0], 0) / N, cy = pts.reduce((a, p) => a + p[1], 0) / N;
    if(a1 && a0 / a1 > 0){ const f = Math.sqrt(a0 / a1); pts.forEach(p => { p[0] = cx + (p[0] - cx) * f; p[1] = cy + (p[1] - cy) * f; }); }
    const normales = () => pts.map((p, k) => { const a = pts[(k - 1 + N) % N], b = pts[(k + 1) % N]; let x = b[1] - a[1], y = -(b[0] - a[0]); const n = Math.hypot(x, y) || 1; return [x / n, y / n]; });
    let nor = normales();
    const haciaAfuera = () => { if(nor.reduce((s, n, k) => s + n[0] * (pts[k][0] - cx) + n[1] * (pts[k][1] - cy), 0) < 0) nor.forEach(n => { n[0] = -n[0]; n[1] = -n[1]; }); };
    haciaAfuera();
    let largo = 0; const s = pts.map((p, k) => { const v = largo; const b = pts[(k + 1) % N]; largo += Math.hypot(b[0] - p[0], b[1] - p[1]); return v; });
    // Los lóbulos grandes (distintos en cada charco: salen de su posición).
    const c0 = celdas[0] || {col: 0, fila: 0}, az = q => superficieAzar(c0.col, c0.fila, 300 + q);
    const k1 = Math.max(2, Math.round(largo / (HEX * 5))), f1 = az(1) * 6.28, f2 = az(2) * 6.28, f3 = az(3) * 6.28, amp = Math.min(HEX * 0.3, largo * 0.025);
    pts.forEach((p, k) => { const u = s[k] / largo, o = amp * Math.sin(Math.PI * 2 * k1 * u + f1) + amp * (0.5 + 0.4 * az(4)) * Math.sin(Math.PI * 2 * (k1 + 1) * u + f2) + amp * 0.6 * Math.sin(Math.PI * 2 * Math.max(1, k1 - 1) * u + f3); p[0] += nor[k][0] * o; p[1] += nor[k][1] * o; });
    nor = normales(); haciaAfuera();
    let rmax = 0; pts.forEach(p => { rmax = Math.max(rmax, Math.hypot(p[0] - cx, p[1] - cy)); });
    return {pts, nor, s, largo, cx, cy, rmax};
  });
  if(aceiteFormas.size > 60) aceiteFormas.clear();
  const forma = {lazos}; aceiteFormas.set(clave, forma); return forma;
}
// La orilla (o una línea corrida `adentro`).
function aceiteOrilla(forma, adentro){
  ctx.beginPath();
  forma.lazos.forEach(L => { L.pts.forEach((p, k) => { const n = L.nor[k], x = p[0] - n[0] * adentro, y = p[1] - n[1] * adentro; if(k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); });
}
// Una franja: la orilla achicada hacia el centro (f = 1 es la orilla), con un vaivén ancho y lento.
function aceiteFranja(L, f, ond, fase, semilla){
  ctx.beginPath();
  const N = L.pts.length;
  for(let k = 0; k <= N; k++){
    const i = k % N, p = L.pts[i], u = L.s[i] / L.largo, dx = p[0] - L.cx, dy = p[1] - L.cy, r = Math.hypot(dx, dy) || 1;
    const w = ond * (Math.sin(Math.PI * 4 * u + fase + semilla) + 0.6 * Math.sin(Math.PI * 6 * u - fase * 0.7 + semilla * 2));
    const x = L.cx + dx * f + dx / r * w, y = L.cy + dy * f + dy / r * w;
    if(!k) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
const ACEITE_IRIS = [[150, 70, 210], [60, 110, 230], [40, 190, 210], [70, 200, 110], [230, 200, 60], [230, 120, 60], [210, 60, 150]];
function aceiteDibujar(celdas, z){
  const forma = aceiteForma(celdas), t = zonaQuieta() ? 0 : performance.now() / 1000, fase = t * 0.25;
  const c0 = celdas[0] || {col: 0, fila: 0}, giro0 = superficieAzar(c0.col, c0.fila, 320) * 6.28;
  ctx.save();
  aceiteOrilla(forma, 0);
  ctx.fillStyle = 'rgba(34,26,16,.9)'; ctx.fill();   // el aceite: oscuro, casi negro
  ctx.clip();
  ctx.globalCompositeOperation = 'screen'; ctx.lineJoin = 'round';
  const paso = HEX * 0.3;
  forma.lazos.forEach(L => {
    const n = Math.ceil(L.rmax * 0.85 / paso);
    for(let i = 1; i < n; i++){
      const c = ACEITE_IRIS[(i + Math.floor(superficieAzar(i, 1, 310) * 2)) % ACEITE_IRIS.length], a = 0.62 * (1 - 0.5 * i / n);
      const cg = ctx.createConicGradient(fase * 0.6 + i * 0.5 + giro0, L.cx, L.cy);
      [[0, 0], [0.12, 1], [0.3, 0.15], [0.45, 0], [0.6, 0.8], [0.78, 0.1], [1, 0]].forEach(([q, v]) => cg.addColorStop(q, `rgba(${c[0]},${c[1]},${c[2]},${(a * v).toFixed(3)})`));
      aceiteFranja(L, 1 - (i * paso + Math.sin(fase + i) * HEX * 0.05) / L.rmax, HEX * 0.1 * (1 - i / n), fase, i * 0.9);
      ctx.strokeStyle = cg;
      // El borde suave de la franja, sin desenfoque (que es caro en cada cuadro): la misma línea tres veces, cada vez más finita.
      ctx.globalAlpha = 0.35; ctx.lineWidth = paso * 1.05; ctx.stroke();
      ctx.globalAlpha = 0.5; ctx.lineWidth = paso * 0.7; ctx.stroke();
      ctx.globalAlpha = 0.6; ctx.lineWidth = paso * 0.38; ctx.stroke();
      ctx.globalAlpha = 1;
    }
  });
  ctx.globalCompositeOperation = 'source-over';
  forma.lazos.forEach(L => {   // un brillo blanco suave, como el reflejo del cielo
    const x = L.cx - HEX * 0.6, y = L.cy - HEX * 0.7, g = ctx.createRadialGradient(x, y, 0, x, y, HEX * 1.3);
    g.addColorStop(0, 'rgba(255,250,235,.16)'); g.addColorStop(1, 'rgba(255,250,235,0)'); ctx.fillStyle = g; ctx.fillRect(L.cx - L.rmax, L.cy - L.rmax, L.rmax * 2, L.rmax * 2);
  });
  ctx.restore();
  // La orilla: gruesa y oscura, con un filo de luz.
  ctx.save(); ctx.lineJoin = 'round';
  aceiteOrilla(forma, 0); ctx.lineWidth = 3 / z; ctx.strokeStyle = 'rgba(20,14,6,.85)'; ctx.stroke();
  aceiteOrilla(forma, HEX * 0.05); ctx.lineWidth = 1.2 / z; ctx.strokeStyle = 'rgba(255,230,170,.35)'; ctx.stroke();
  ctx.restore();
  bordeHexPunteado(celdas, z, 'rgba(230,210,160,.45)');   // qué casillas resbalan, exactas
}
function esLava(el){ return !!(el && el.zona && /lava/i.test(String(el.zonaNombre || '')) && esFuego(el)); }
// La orilla de la forma (o una línea corrida `adentro` hacia la lava), en el contexto `g`, sin onda (la lava es espesa: no ondula).
function lavaTrazar(g, forma, adentro){
  g.beginPath();
  forma.lazos.forEach(L => {
    const N = L.pts.length;
    for(let k = 0; k <= N; k++){
      const i = k % N, p = L.pts[i], n = L.nor[i], x = p[0] - n[0] * adentro, y = p[1] - n[1] * adentro;
      if(!k) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  });
}
// Las placas de la costra de la lava (2026-11-09): semillas en una grilla triangular con azar (fijo por posición); cada placa es la celda de
// Voronoi de su semilla (recortando un polígono con la mediatriz de cada vecina), achicada hacia su semilla según cuán lejos del borde está.
// Los centros de los pedazos grandes de costra (las que se juntaron): pocos, sueltos, cada uno con su tamaño, su estiramiento y su giro.
function lavaJuntas(semillas, sp){
  if(semillas._juntas) return semillas._juntas;
  const out = [];
  semillas.forEach(S => {
    if(superficieAzar(S.i, S.j, 507) < 0.95) return;
    const ang = superficieAzar(S.i, S.j, 508) * Math.PI, ra = sp * (0.9 + 1.4 * superficieAzar(S.i, S.j, 509));
    out.push({x: S.x, y: S.y, c: Math.cos(ang), s: Math.sin(ang), ra, rb: ra * (0.45 + 0.4 * superficieAzar(S.i, S.j, 510))});
  });
  return (semillas._juntas = out);
}
function lavaPlacas(celdas, forma, x0, y0, x1, y1){
  const B = HEX * 0.8;   // el ancho de la franja de costra
  const area = (x1 - x0) * (y1 - y0);
  let sp = HEX * 0.3; if(area / (sp * sp) > 3000) sp = Math.sqrt(area / 3000);
  const camino = new Path2D();
  forma.lazos.forEach(L => { L.pts.forEach((p, i) => i ? camino.lineTo(p[0], p[1]) : camino.moveTo(p[0], p[1])); camino.closePath(); });
  const prueba = (lavaPlacas.cx = lavaPlacas.cx || document.createElement('canvas').getContext('2d'));
  const orilla = forma.lazos.flatMap(L => L.pts), paso = Math.max(1, Math.floor(orilla.length / 400));
  const distOrilla = (x, y) => { let d = Infinity; for(let i = 0; i < orilla.length; i += paso){ const q = orilla[i]; const e = (q[0] - x) ** 2 + (q[1] - y) ** 2; if(e < d) d = e; } return Math.sqrt(d); };
  const semillas = [], grilla = new Map(), dy = sp * 0.866;
  const ci = Math.floor(x0 / sp), cj = Math.floor(y0 / dy);
  for(let j = cj - 1; j * dy < y1 + sp; j++) for(let i = ci - 1; i * sp < x1 + sp; i++){
    const x = i * sp + (j & 1 ? sp / 2 : 0) + (superficieAzar(i, j, 500) - 0.5) * sp * 0.7;
    const y = j * dy + (superficieAzar(i, j, 501) - 0.5) * sp * 0.7;
    const S = {x, y, i, j}; semillas.push(S);
    const k = Math.floor(x / sp) + ',' + Math.floor(y / sp); (grilla.get(k) || grilla.set(k, []).get(k)).push(S);
  }
  const placas = [];
  semillas.forEach(S => {
    if(!prueba.isPointInPath(camino, S.x, S.y)) return;
    const t = distOrilla(S.x, S.y) / B;
    const az = superficieAzar(S.i, S.j, 502);
    // (2026-12-04, dueño: «quiero que haya pedacitos de costra negra también en el interior») Lejos del borde, algunas islas sueltas de costra
    // que flotan en el rojo: chicas, redondeadas y agrupadas de a dos o tres (salen de un azar más grueso).
    // (2026-12-04, segunda vuelta: «algunas un poco más chicas y cada tanto un pedazo más grande, como que algunas costras se juntan») Casi
    // todas chicas; cada tanto, un grupo de tres por tres en que todas están y casi se tocan: un pedazo grande con juntas finas.
    // (tercera vuelta: «irregular, que no parezca una trama de wallpaper») Nada de cuadrícula: los grupos salen de centros sueltos al azar, cada
    // uno con su tamaño y una forma estirada; las chicas, de un ruido suave que mezcla tres ondas torcidas.
    const junta = t > 1.05 && lavaJuntas(semillas, sp).some(C => { const dx = S.x - C.x, dy = S.y - C.y, u = dx * C.c + dy * C.s, v = -dx * C.s + dy * C.c; return (u / C.ra) ** 2 + (v / C.rb) ** 2 < 1; });
    if(t > 1.05 && !junta){
      const ruido = 0.5 + 0.22 * Math.sin(S.x / (HEX * 0.83) + 1.7 * Math.sin(S.y / (HEX * 1.9))) + 0.18 * Math.sin(S.y / (HEX * 0.61) - S.x / (HEX * 2.3) + 2.1) + 0.1 * Math.sin((S.x + S.y) / (HEX * 0.37));
      if(ruido + (az - 0.5) * 0.5 < 0.62) return;
    }
    else if(t <= 1.05 && az < 0.75 * Math.pow(t, 2.4)) return;   // hacia adentro faltan cada vez más (los grupos juntados, todos)
    let pol = []; for(let a = 0; a < 6; a++) pol.push([S.x + Math.cos(a * Math.PI / 3) * sp * 1.6, S.y + Math.sin(a * Math.PI / 3) * sp * 1.6]);
    const gx = Math.floor(S.x / sp), gy = Math.floor(S.y / sp);
    for(let a = -2; a <= 2; a++) for(let b = -2; b <= 2; b++) (grilla.get((gx + a) + ',' + (gy + b)) || []).forEach(Q => {
      if(Q === S || !pol.length) return;
      const nx = Q.x - S.x, ny = Q.y - S.y, mx = (Q.x + S.x) / 2, my = (Q.y + S.y) / 2;
      const lado = p => (p[0] - mx) * nx + (p[1] - my) * ny;
      const nuevo = [];
      for(let k = 0; k < pol.length; k++){
        const p = pol[k], q = pol[(k + 1) % pol.length], lp = lado(p), lq = lado(q);
        if(lp <= 0) nuevo.push(p);
        if((lp <= 0) !== (lq <= 0)){ const u = lp / (lp - lq); nuevo.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); }
      }
      pol = nuevo;
    });
    if(pol.length < 3) return;
    const isla = t > 1.05, tt = isla ? 0.55 : Math.max(0, Math.min(1, t));
    const f = junta ? 0.84 + 0.12 * superficieAzar(S.i, S.j, 505) : isla ? 0.26 + 0.42 * Math.pow(superficieAzar(S.i, S.j, 505), 2) : Math.max(0.28, 0.97 - 0.65 * Math.pow(tt, 1.7) + (superficieAzar(S.i, S.j, 503) - 0.5) * 0.08);
    placas.push({t: tt, pts: pol.map(p => [S.x + (p[0] - S.x) * f, S.y + (p[1] - S.y) * f])});
  });
  return placas;
}
const lavaCapas = new Map();
function lavaCapa(celdas, forma, z){
  const esc = z * (typeof dpr === 'number' ? dpr : 1), zq = Math.round(esc * 8) / 8;
  const clave = celdas.map(c => c.col + ',' + c.fila).sort().join(';') + '|' + zq;
  let m = lavaCapas.get(clave);
  if(m) return m;
  const todos = forma.lazos.flatMap(L => L.pts), mx = HEX * 0.3;
  const x0 = Math.min(...todos.map(p => p[0])) - mx, y0 = Math.min(...todos.map(p => p[1])) - mx;
  const x1 = Math.max(...todos.map(p => p[0])) + mx, y1 = Math.max(...todos.map(p => p[1])) + mx;
  const w = Math.max(1, Math.ceil((x1 - x0) * zq)), h = Math.max(1, Math.ceil((y1 - y0) * zq));
  if(w * h > 6e6) return null;
  const lz = document.createElement('canvas'); lz.width = w; lz.height = h;
  const g = lz.getContext('2d');
  g.setTransform(zq, 0, 0, zq, -x0 * zq, -y0 * zq);
  g.lineJoin = 'round'; g.lineCap = 'round';
  // (2026-11-09, dueño: «más sobre los bordes, un tono más oscuro, como más bien negro, y hacia el centro, lejos de los bordes, se va poniendo
  // rojo, y las partes negras que tengan líneas como de grietas, donde se ve detrás el brillo rojo»)
  // 1. Toda la mancha, costra casi negra, con un filo negro nítido.
  lavaTrazar(g, forma, 0);
  g.fillStyle = '#140705'; g.fill();
  g.lineWidth = HEX * 0.035; g.strokeStyle = '#050101'; g.stroke();
  // (2026-11-09, tercera vuelta del dueño: «las líneas rojas quiero que estén solamente en la parte donde está negro… que las grietas formen
  // como islas geométricas… cuando se resquebraja una costra y quedan pedazos que se van disolviendo en la parte más roja del centro»)
  // 2. La máscara del centro: la forma corrida hacia adentro y desenfocada. Lo que tapa es el rojo derretido; lo que queda afuera, la costra.
  const mc = document.createElement('canvas'); mc.width = w; mc.height = h;
  const mg = mc.getContext('2d');
  mg.filter = `blur(${Math.max(2, HEX * 0.28 * zq).toFixed(1)}px)`;
  const sc = document.createElement('canvas'); sc.width = w; sc.height = h;
  const sg = sc.getContext('2d'); sg.setTransform(zq, 0, 0, zq, -x0 * zq, -y0 * zq);
  lavaTrazar(sg, forma, HEX * 0.3); sg.fillStyle = '#fff'; sg.fill();
  mg.drawImage(sc, 0, 0);
  // 3. Abajo de todo, el rojo de las juntas (lo que se ve entre las placas de la costra).
  lavaTrazar(g, forma, 0);
  g.fillStyle = '#560b05'; g.fill();
  // 4. El rojo derretido del centro, lejos de los bordes (recortado con la máscara), con algún punto caliente chico.
  const rc = document.createElement('canvas'); rc.width = w; rc.height = h;
  const rg = rc.getContext('2d');
  rg.setTransform(zq, 0, 0, zq, -x0 * zq, -y0 * zq);
  lavaTrazar(rg, forma, 0);
  rg.fillStyle = '#8e1408'; rg.fill();
  celdas.forEach(c => {
    const p = hexCentro(c.col, c.fila), a = superficieAzar(c.col, c.fila, 91), b = superficieAzar(c.col, c.fila, 92);
    const x = p.x + (a - 0.5) * HEX * 0.4, y = p.y + (b - 0.5) * HEX * 0.4, r = HEX * (0.55 + 0.25 * a);
    const gr = rg.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(240,60,18,.9)'); gr.addColorStop(1, 'rgba(200,30,10,0)');
    rg.fillStyle = gr; rg.beginPath(); rg.arc(x, y, r, 0, Math.PI * 2); rg.fill();
    if(a > 0.45){
      const rr = HEX * (0.07 + 0.06 * b), hx = x + (b - 0.5) * HEX * 0.3, hy = y + (a - 0.5) * HEX * 0.3;
      const gh = rg.createRadialGradient(hx, hy, 0, hx, hy, rr);
      gh.addColorStop(0, 'rgba(255,190,80,.95)'); gh.addColorStop(1, 'rgba(255,90,20,0)');
      rg.fillStyle = gh; rg.beginPath(); rg.arc(hx, hy, rr, 0, Math.PI * 2); rg.fill();
    }
  });
  rg.setTransform(1, 0, 0, 1, 0, 0);
  rg.globalCompositeOperation = 'destination-in'; rg.drawImage(mc, 0, 0); rg.drawImage(mc, 0, 0); rg.drawImage(mc, 0, 0);
  g.drawImage(rc, 0, 0, w, h, x0, y0, w / zq, h / zq);
  // 5. La costra: placas negras (celdas de Voronoi sobre una grilla con azar), solo en la franja del borde. Pegadas al borde son grandes y
  //    apretadas (juntas finas); hacia adentro se achican, se separan, se redondean y faltan cada vez más: pedazos que se disuelven en el rojo.
  const placas = lavaPlacas(celdas, forma, x0, y0, x1, y1);
  const pc = document.createElement('canvas'); pc.width = w; pc.height = h;
  const pg = pc.getContext('2d');
  pg.setTransform(zq, 0, 0, zq, -x0 * zq, -y0 * zq);
  pg.lineJoin = 'round';
  pg.save(); lavaTrazar(pg, forma, 0); pg.clip();
  placas.forEach(P => {
    const v = P.pts, n = v.length;
    pg.beginPath();
    if(P.t < 0.45){ v.forEach((q, i) => i ? pg.lineTo(q[0], q[1]) : pg.moveTo(q[0], q[1])); pg.closePath(); }
    else{   // gastada: las esquinas redondeadas (curvas por los puntos medios)
      const m = i => [(v[i][0] + v[(i + 1) % n][0]) / 2, (v[i][1] + v[(i + 1) % n][1]) / 2];
      const m0 = m(n - 1); pg.moveTo(m0[0], m0[1]);
      for(let i = 0; i < n; i++){ const mi = m(i); pg.quadraticCurveTo(v[i][0], v[i][1], mi[0], mi[1]); }
      pg.closePath();
    }
    const k = P.t, rr = Math.round(18 + 30 * k), gg2 = Math.round(7 + 6 * k), bb = Math.round(5 + 3 * k);
    pg.fillStyle = `rgb(${rr},${gg2},${bb})`; pg.fill();
    pg.lineWidth = HEX * 0.009; pg.strokeStyle = `rgba(${Math.round(120 + 60 * k)},22,8,${(0.25 + 0.4 * k).toFixed(2)})`; pg.stroke();
  });
  pg.restore();
  g.drawImage(pc, 0, 0, w, h, x0, y0, w / zq, h / zq);
  // 6. El brillo de las juntas, en su propia capa (late en cada cuadro): solo en la franja de la costra, sin las placas y sin el centro.
  const gc = document.createElement('canvas'); gc.width = w; gc.height = h;
  const gg = gc.getContext('2d');
  gg.setTransform(zq, 0, 0, zq, -x0 * zq, -y0 * zq);
  lavaTrazar(gg, forma, HEX * 0.03); gg.fillStyle = 'rgba(255,60,18,.9)'; gg.fill();
  gg.setTransform(1, 0, 0, 1, 0, 0);
  gg.globalCompositeOperation = 'destination-out';
  gg.drawImage(pc, 0, 0); gg.drawImage(mc, 0, 0); gg.drawImage(mc, 0, 0);
  // 7. El filo negro nítido de afuera, otra vez arriba de todo.
  lavaTrazar(g, forma, 0);
  g.lineWidth = HEX * 0.035; g.strokeStyle = '#050101'; g.stroke();
  // 4. Un filo rojo oscuro, finito, apenas adentro del borde negro.
  lavaTrazar(g, forma, HEX * 0.05);
  g.lineWidth = HEX * 0.012; g.strokeStyle = 'rgba(120,20,8,.55)'; g.stroke();
  m = {lz, grietas: gc, x0, y0, w: x1 - x0, h: y1 - y0};
  if(lavaCapas.size > 40) lavaCapas.clear();
  lavaCapas.set(clave, m);
  return m;
}
function lavaDibujar(celdas, z){
  const forma = aguaForma(celdas), s = performance.now() / 1000, lista = celdas.slice(0, 120);
  const capa = celdas.length <= 400 ? lavaCapa(celdas, forma, z) : null;
  ctx.save();
  if(capa){
    ctx.drawImage(capa.lz, capa.x0, capa.y0, capa.w, capa.h);
    // las grietas laten: el rojo de atrás sube y baja despacio
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 + 0.16 * (0.5 + 0.5 * Math.sin(s * 1.1));
    ctx.drawImage(capa.grietas, capa.x0, capa.y0, capa.w, capa.h); ctx.restore();
  }
  else{ lavaTrazar(ctx, forma, 0); ctx.fillStyle = '#5a0e06'; ctx.fill(); }
  // Lo que se mueve, adentro de la lava.
  ctx.save();
  lavaTrazar(ctx, forma, HEX * 0.09); ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  const pulso = 0.04 + 0.035 * Math.sin(s * 1.4);   // el brillo que late, lento (rojo)
  ctx.fillStyle = `rgba(220,40,12,${pulso.toFixed(3)})`; ctx.fill();
  lista.forEach(c => {
    const p = hexCentro(c.col, c.fila);
    // Una burbuja por casilla: se infla y revienta, cada una a su ritmo.
    const a = superficieAzar(c.col, c.fila, 130), b = superficieAzar(c.col, c.fila, 131), per = 2.2 + 1.6 * a;
    const v = ((s + b * per) % per) / per;
    if(v < 0.75){
      const x = p.x + (a - 0.5) * HEX * 0.8, y = p.y + (b - 0.5) * HEX * 0.7, r = HEX * 0.11 * (v / 0.75);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(230,60,20,.32)'; ctx.fill();
      ctx.lineWidth = Math.max(1 / z, HEX * 0.012); ctx.strokeStyle = 'rgba(255,140,70,.5)'; ctx.stroke();
    }
  });
  ctx.restore();
  // Llamitas que titilan y chispas que suben (por encima del borde, sin desenfoque).
  ctx.globalCompositeOperation = 'lighter';
  lista.forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let k = 0; k < 2; k++){
      const a = superficieAzar(c.col, c.fila, 140 + k), b = superficieAzar(c.col, c.fila, 150 + k);
      const f = 0.55 + 0.45 * Math.sin(s * (6 + 3 * a) + b * 9) * Math.sin(s * (3.7 + a) + a * 5);
      const x = p.x + (a - 0.5) * HEX * 0.9, y = p.y + (b - 0.5) * HEX * 0.7, alto = HEX * (0.22 + 0.16 * f), ancho = HEX * 0.07;
      ctx.beginPath();
      ctx.moveTo(x - ancho, y);
      ctx.quadraticCurveTo(x - ancho * 0.9, y - alto * 0.55, x + Math.sin(s * 5 + a * 7) * ancho * 0.6, y - alto);
      ctx.quadraticCurveTo(x + ancho * 0.9, y - alto * 0.55, x + ancho, y);
      ctx.closePath();
      ctx.fillStyle = `rgba(255,${Math.round(80 + 70 * f)},30,${(0.35 + 0.3 * f).toFixed(2)})`; ctx.fill();
    }
    for(let k = 0; k < 2; k++){
      const a = superficieAzar(c.col, c.fila, 160 + k), b = superficieAzar(c.col, c.fila, 170 + k), v = ((s * (0.3 + 0.25 * a)) + b) % 1;
      const x = p.x + (a - 0.5) * HEX * 0.9 + Math.sin(s * 2 + a * 10) * HEX * 0.08, y = p.y + HEX * 0.2 - v * HEX * 1.1;
      ctx.fillStyle = `rgba(255,${Math.round(110 + 70 * (1 - v))},50,${(0.85 * (1 - v)).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.2 / z, HEX * 0.035 * (1 - v * 0.5)), 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
  zonaContorno(celdas, z, FUEGO_BORDE, {brillo: 'rgb(255,90,20)', pulso: 0.5 + 0.5 * Math.sin(s * 1.4)});   // dónde quema exactamente (2026-11-28: el contorno de las zonas)
}
// La mancha: las casillas enteras más una «panza» redonda en cada lado de afuera (tamaño y salida al azar, fijos por casilla).
function trazarManchon(celdas, o, g){   // `g`: otro contexto (el lienzo guardado de la nube, 2026-11-28); si no, el del mapa
  const set = new Set(celdas.map(c => c.col + ',' + c.fila));
  if(g){ g.beginPath(); celdas.forEach(c => { const p = hexCentro(c.col, c.fila); g.moveTo(p.x + ESQUINAS[0][0], p.y + ESQUINAS[0][1]); for(let i = 1; i < 6; i++) g.lineTo(p.x + ESQUINAS[i][0], p.y + ESQUINAS[i][1]); g.closePath(); }); }
  else{ g = ctx; ctx.beginPath(); celdas.forEach(c => { const h = hexCentro(c.col, c.fila); trazarHex(h.x, h.y); }); }
  celdas.forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let i = 0; i < 6; i++){
      const [ax, ay] = ESQUINAS[i], [bx, by] = ESQUINAS[(i + 1) % 6];
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      const v = mundoAHex(p.x + mx * 2, p.y + my * 2);   // la vecina de ese lado
      if(v && set.has(v.col + ',' + v.fila)) continue;
      const u = superficieAzar(c.col, c.fila, 20 + i), w = superficieAzar(c.col, c.fila, 30 + i);
      const sale = HEX * (o.sale[0] + o.sale[1] * w), r = HEX * (o.radio[0] + o.radio[1] * u), d = Math.hypot(mx, my);
      const cx = p.x + mx + mx / d * sale, cy = p.y + my + my / d * sale;
      g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, Math.PI * 2);
    }
  });
}
const NUBE_TOXICA = 'rgba(92,170,60,.42)', NUBE_VIOLETA = 'rgba(150,95,200,.4)', NUBE_GRIS = 'rgba(200,205,216,.62)', NUBE_HUMO = 'rgba(58,58,64,.62)', NUBE_TALCO = 'rgba(248,246,240,.6)';
const NUBE_ROSA = 'rgba(232,118,168,.42)';
// Los colores (dueño, 2026-10-19): verde lo que es VENENO (deja Veneno, o se llama así: esporas, ponzoña); violeta lo tóxico en general (el daño
// tóxico, miasma, pedos) y los demás gases. ☁ El GRIS es solo para lo que TAPA la vista (P414, dueño, 2026-11-29: «me parece bien la 414. Pintalo de
// algún color medio rosado, porque ya hay algunas nubes tóxicas violetas»): eso es el elemento `niebla` (la Varita de niebla, la Bola y la Bomba de humo,
// la Polvareda, el Virote de humo), que dibuja dibujarNieblaVarita (js/05) y nunca pasa por acá. Una ZONA nunca tapa: la que antes salía gris o gris
// oscuro por llamarse niebla, neblina, bruma o humo (la trampa Niebla de confusión) va rosada.
function nubeColor(el){
  if(!el || !el.zona || superficieDe(el)) return '';
  if(typeof esMosquitos === 'function' && esMosquitos(el)) return '';   // 🦟 una bandada, no un gas (js/152)
  const nombre = String(el.zonaNombre || ''), tipo = String(el.zonaDanoTipo || '');
  let est = ''; try{ est = (JSON.parse(el.zonaEstado || '{}') || {}).nombre || ''; }catch(err){}
  if(/veneno/i.test(est) || /veneno|espora|ponzo/i.test(nombre)) return NUBE_TOXICA;
  if(/talco|harina/i.test(nombre)) return NUBE_TALCO;   // (2026-10-19) la Bombucha de talco: una nube blanca
  if(/t[oó]xic/i.test(tipo) || /miasma|pedo|t[oó]xic/i.test(nombre)) return NUBE_VIOLETA;
  if(/fuego/i.test(tipo)) return '';
  if(/niebla|neblina|bruma|humo/i.test(nombre)) return NUBE_ROSA;   // ☁ no tapa: rosado, no gris (P414)
  return /gas|nube|vapor/i.test(nombre) ? NUBE_VIOLETA : '';
}
// El dibujo de una nube: la mancha más grande y desordenada que el charco, con el borde borroso.
// (2026-11-28, dueño: «subirle el brillo y ponerle una línea/contorno… lo mismo para las nubes») El relleno de las nubes de color, más vivo
// (`nubeRelleno`: la tóxica y la violeta; el humo, el talco y la niebla quedan, que ya son opacos y la niebla de una varita va ENCIMA de los
// tokens), y en vez de la línea punteada tenue, el contorno de toda la zona (`zonaContorno`) en el borde exacto de sus casillas, del color de la
// nube y más claro.
const NUBE_RELLENO = new Map([[NUBE_TOXICA, 'rgba(108,200,58,.5)'], [NUBE_VIOLETA, 'rgba(168,98,232,.48)'], [NUBE_ROSA, 'rgba(240,122,176,.48)']]);
const nubeRelleno = color => NUBE_RELLENO.get(color) || color;
const NUBE_BORDE = new Map([[NUBE_TOXICA, 'rgb(120,225,60)'], [NUBE_VIOLETA, 'rgb(180,110,250)'], [NUBE_GRIS, 'rgb(215,222,236)'], [NUBE_HUMO, 'rgb(120,120,132)'], [NUBE_TALCO, 'rgb(255,255,250)'], [NUBE_ROSA, 'rgb(255,150,200)']]);
// ⚡ (2026-11-28, rendimiento) La mancha borrosa de una nube quieta se desenfoca UNA vez por forma, color y zoom en un lienzo aparte (como el
// manchón del fuego) y después se pega en cada cuadro: así la nube puede ondular su borde sin desenfocar todo de nuevo. Hasta 40 guardadas.
const nubeManchones = new Map();
function nubeManchon(celdas, color, z){
  const esc = z * (typeof dpr === 'number' ? dpr : 1), zq = Math.round(esc * 8) / 8;
  const clave = celdas.map(c => c.col + ',' + c.fila).join(';') + '|' + zq + '|' + color;
  let m = nubeManchones.get(clave);
  if(m) return m;
  const cs = celdas.map(c => hexCentro(c.col, c.fila)), mx = HEX * 2.6;
  const x0 = Math.min(...cs.map(p => p.x)) - mx, y0 = Math.min(...cs.map(p => p.y)) - mx, x1 = Math.max(...cs.map(p => p.x)) + mx, y1 = Math.max(...cs.map(p => p.y)) + mx;
  const w = Math.max(1, Math.ceil((x1 - x0) * zq)), h = Math.max(1, Math.ceil((y1 - y0) * zq));
  if(w * h > 4e6) return null;   // (una nube enorme: se dibuja como antes)
  const lz = document.createElement('canvas'); lz.width = w; lz.height = h;
  const g = lz.getContext('2d');
  g.setTransform(zq, 0, 0, zq, -x0 * zq, -y0 * zq);
  g.filter = `blur(${Math.max(1.5, HEX * 0.16 * zq).toFixed(1)}px)`;
  trazarManchon(celdas, {radio: [0.5, 0.35], sale: [0, 0.35]}, g);
  g.fillStyle = nubeRelleno(color); g.fill();
  m = {lz, x0, y0, w: (x1 - x0), h: (y1 - y0)};
  if(nubeManchones.size > 40) nubeManchones.clear();
  nubeManchones.set(clave, m);
  return m;
}
// `o.guardada`: la mancha sale del lienzo guardado (las zonas y la niebla quietas; la que se expande o se desvanece cambia de escala en cada cuadro
// y se desenfoca como siempre). `o.anima`: el borde de algodón ondula. Devuelve true si hace falta seguir dibujando.
function nubeDibujar(celdas, color, z, o){
  const man = o && o.guardada && celdas.length <= 400 ? nubeManchon(celdas, color, z) : null;
  if(man) ctx.drawImage(man.lz, man.x0, man.y0, man.w, man.h);
  else{
    ctx.save();
    ctx.filter = `blur(${Math.max(1.5, HEX * 0.16 * z * (typeof dpr === 'number' ? dpr : 1)).toFixed(1)}px)`;
    trazarManchon(celdas, {radio: [0.5, 0.35], sale: [0, 0.35]});
    ctx.fillStyle = nubeRelleno(color); ctx.fill();
    ctx.restore();
  }
  // El borde (2026-11-28, «C»): la línea de algodón por la forma de la nube y, tenue y punteado, el borde exacto de las casillas que toca (dueño,
  // 2026-10-26: la mancha se puede salir un poco sin que quede en duda qué casillas toca).
  return nubeContorno(celdas, color, z, o);
}
/* Al irse el hielo (lo borra el GM: js/07), queda el charco en las mismas casillas. Se evapora a los CHARCO_TURNOS turnos (dueño, 2026-12-15: «no está mal
   que se evapore en algún momento»; antes no vencía): los turnos de quien puso el hielo si está en el orden, si no las rondas (el reloj de las zonas,
   js/07), y al irse lo anima js/149 (el suelo lo absorbe). El de la Estela helada (js/171) lleva `enOrden`: se derrite casilla por casilla, en el orden en
   que las pisó, y no abre el aviso (pasa en cada turno). */
const CHARCO_TURNOS = 3;
async function superficieAlIrse(el){
  if(!soyGM || !esHielo(el)) return;
  const celdas = celdasDeElemento(el);
  if(!celdas.length) return;
  const c0 = celdas[0], k0 = hexACubo(c0);
  const ref = String(el.zonaCasteadorRef || ''), tipo = el.zonaCasteadorTipo === 'creep' ? 'creep' : 'pj';
  const estela = typeof esEstelaHielo === 'function' && esEstelaHielo(el);
  try{
    await coleccionElementos().add({
      tipo: 'libre', origen: {col: c0.col, fila: c0.fila}, rotacion: 0,
      celdas: celdas.flatMap(c => { const k = hexACubo(c); return [k.q - k0.q, k.r - k0.r]; }),
      color: '#3476B2', alfa: 48, solido: false, invisible: false, imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true,
      zona: true, zonaNombre: 'Charco de agua', zonaCasteadorRef: ref.slice(0, 64), zonaCasteadorTipo: tipo,
      zonaResueltos: [], zonaEnMantenimiento: false, zonaCadaPaso: false, zonaAltura: 'piso',
      zonaEstado: JSON.stringify(estela ? {superficie: 'agua', enOrden: true} : {superficie: 'agua'}),
      turnos: CHARCO_TURNOS, venceMant: Math.round(num(mantenimientoNumero)) + CHARCO_TURNOS,
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    if(estela) return;
    momentoAbrir({tipo: 'zona-renueva', icono: '💧', titulo: 'El hielo se derrite', estado: 'listo',
      resultado: `Queda un charco de agua por ${CHARCO_TURNOS} turnos: a quien esté parado en el agua, el rayo le pega ×1,5.`, datos: {}});   // (2026-11-10: nombraba una constante que ya no existe y el aviso no salía)
  }catch(err){ console.error('No se pudo dejar el charco de agua:', err); }
}
// El daño de rayo a quien está en el agua: ×1,5, para arriba. → {monto, txt}
function aguaRayo(t, elemento, monto){
  const m = Math.max(0, Math.round(num(monto)));
  if(elemento !== 'rayo' || !m || !enAgua(t)) return {monto: m, txt: ''};
  const x = Math.ceil(m * AGUA_MULT_RAYO);
  return {monto: x, txt: `💧 en el agua: ${m} × 1,5 = ${x}`};
}
/* 🔥 El fuego seca el charco (dueño, 2026-10-17). Lo revisa el GM: las casillas de agua que quedan bajo un terreno incendiado o una zona de fuego
   se van (el charco se rehace con las que quedan; si no queda ninguna, se borra). */
const aguaSecando = new Set();
function esFuego(el){
  if(!el) return false;
  if(el.fuego || (el.zona && /fuego/i.test(String(el.zonaDanoTipo || '')))) return true;
  if(el.zona && el.trampa){ try{ return (JSON.parse(el.trampaEstado || '{}') || {}).elemento === 'fuego'; }catch(err){} }   // la zona que deja una trampa de fuego (la Mina napalm)
  return false;
}
/* 🛢🔥 El fuego prende el aceite (P447, dueño, 2026-12-03: «el aceite lo toca el fuego, se convierte en un charco de aceite encendido y el efecto tiene
   que ser exactamente el mismo que el napalm… la duración va a ser la que tenga la mancha al momento de encenderse»). Si una zona de fuego toca
   aunque sea una casilla del charco, se prende entero: deja de hacer resbalar y pasa a quemar como el piso de la Mina napalm (1d6 de fuego al entrar,
   por cada paso adentro y al empezar el turno adentro; lo frenan la Defensa especial, la resistencia al fuego y la Suela gruesa). Se pone una
   zona encendida en las mismas casillas, con los turnos que le quedaban y quien la tiró, en lugar de la de aceite. Lo hace la pantalla del GM, como
   el fuego que seca el agua. */
/* 🔥🛢 Cómo se prende el aceite (2026-12-04, dueño: «si es solo un casillero de fuego que toca el aceite, se tiene que ver cómo se va transformando
   el aceite en fuego»). Solo dibujo, en cada pantalla: cuando aparece un «Aceite encendido» recién creado (menos de 8 s), el fuego arranca en sus
   casillas que tocan otro fuego (si no hay, en la primera) y corre por el charco de a un anillo de casillas cada PRENDE_PASO ms: lo que todavía no
   prendió se dibuja como aceite, lo prendido como napalm, y el frente es una llamarada que crece. Con «reducir movimiento», de golpe como antes. */
const PRENDE_PASO = 380, aceitePrende = new Map(), aceitePrendeVisto = new Set();
function aceitePrendeDibujar(el, celdas, z){
  const id = el.id || el._id || '';
  if(!id || !/^aceite encendido$/i.test(String(el.zonaNombre || '').trim())) return false;
  let a = aceitePrende.get(id);
  if(!a){
    if(aceitePrendeVisto.has(id)) return false;
    aceitePrendeVisto.add(id);
    const creado = el.creado && el.creado.toMillis ? el.creado.toMillis() : Date.now();
    if(Date.now() - creado > 8000 || zonaQuieta() || !celdas.length) return false;
    // Las semillas: sus casillas que pisan (o tocan) otro fuego.
    const clave = c => c.col + ',' + c.fila, mias = new Set(celdas.map(clave)), fuego = new Set();
    elementos.forEach((x, xid) => { if(xid !== id && esFuego(x) && !/^aceite encendido$/i.test(String(x.zonaNombre || '').trim())) celdasDeElemento(x).forEach(c => fuego.add(clave(c))); });
    let semillas = celdas.filter(c => fuego.has(clave(c)));
    if(!semillas.length) semillas = celdas.filter(c => vecinosDeCasilla(c).some(v => fuego.has(clave(v))));
    if(!semillas.length) semillas = [celdas[0]];
    const dist = new Map(semillas.map(c => [clave(c), 0])), cola = semillas.slice();
    while(cola.length){
      const c = cola.shift(), d = dist.get(clave(c));
      vecinosDeCasilla(c).forEach(v => { const k = clave(v); if(mias.has(k) && !dist.has(k)){ dist.set(k, d + 1); cola.push(v); } });
    }
    celdas.forEach(c => { if(!dist.has(clave(c))) dist.set(clave(c), 0); });
    a = {t0: performance.now(), dist, max: Math.max(...dist.values())};
    aceitePrende.set(id, a);
  }
  const r = (performance.now() - a.t0) / PRENDE_PASO;
  if(r > a.max + 1.2){ aceitePrende.delete(id); return false; }
  const k = c => a.dist.get(c.col + ',' + c.fila) ?? 0;
  const prendidas = celdas.filter(c => k(c) + 1 <= r), sinPrender = celdas.filter(c => k(c) + 1 > r);
  if(sinPrender.length) aceiteDibujar(sinPrender, z);
  if(prendidas.length) napalmDibujar(prendidas, z);
  // El frente: una llamarada en cada casilla que se está prendiendo (crece y se funde con el napalm).
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  celdas.forEach(c => {
    const f = r - k(c);
    if(f < 0 || f > 1.4) return;
    const p = hexCentro(c.col, c.fila), g = Math.min(1, f), rad = HEX * (0.35 + 0.75 * g), al = f <= 1 ? 0.85 : 0.85 * (1.4 - f) / 0.4;
    const gr = ctx.createRadialGradient(p.x, p.y - HEX * 0.1, 0, p.x, p.y, rad);
    gr.addColorStop(0, `rgba(255,240,170,${al.toFixed(3)})`); gr.addColorStop(0.45, `rgba(255,150,40,${(al * 0.8).toFixed(3)})`); gr.addColorStop(1, 'rgba(200,50,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
    for(let i = 0; i < 4; i++){   // lenguas de fuego que suben
      const sem = superficieAzar(c.col, c.fila, 60 + i), ang = sem * Math.PI * 2, d = HEX * 0.35 * sem;
      const x = p.x + Math.cos(ang) * d, y = p.y + Math.sin(ang) * d * 0.7 - HEX * 0.5 * g * (0.6 + 0.4 * sem);
      ctx.beginPath(); ctx.ellipse(x, y, HEX * 0.08 * (1 + g), HEX * 0.22 * g, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,${180 + 60 * sem | 0},80,${(al * 0.7).toFixed(3)})`; ctx.fill();
    }
  });
  ctx.restore();
  return true;
}
/* ✨ Cómo aparece una zona (2026-12-04, dueño: «no solo para las zonas de fuego, para todas las zonas»). Solo dibujo, en cada pantalla: una zona
   recién creada (menos de 5 s) no aparece de golpe sino que se abre desde el centro en menos de un segundo, cada familia a su manera (🔥 fuego: un
   fogonazo y un anillo que se abre, con las llamas detrás; 🍾 napalm: un salpicón que se desparrama; 🛢 aceite: se derrama desde el centro;
   💧 agua: igual, con unas ondas al final; ❄ hielo: la escarcha avanza
   desde el centro, y el charco que deja al derretirse aparece con el hielo volviéndose transparente; 🌋 lava: corre de casilla en casilla). Al abrir el mapa no se anima lo que ya estaba;
   con «Menos animaciones», de golpe como antes. */
const ZONA_APARECE_MS = 900, zonaAparecen = new Map(), zonaApareceVisto = new Set();
function zonaApareceK(el, celdas, ms){
  const id = el.id || el._id || '';
  if(!id || !celdas.length) return null;
  let a = zonaAparecen.get(id);
  if(!a){
    if(zonaApareceVisto.has(id)) return null;
    zonaApareceVisto.add(id);
    const creado = el.creado && el.creado.toMillis ? el.creado.toMillis() : Date.now();
    if(performance.now() < 4000 || Date.now() - creado > 5000 || zonaQuieta()) return null;
    if(typeof zonaApareceHeredada === 'function' && zonaApareceHeredada(el, celdas)) return null;   // ✨ el charco que se rehízo o se juntó: no se derrama de nuevo (js/149)
    const ps = celdas.map(c => hexCentro(c.col, c.fila));
    const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length, cy = ps.reduce((s, p) => s + p.y, 0) / ps.length;
    a = {id, ms: ms || ZONA_APARECE_MS, t0: performance.now(), cx, cy, rmax: Math.max(...ps.map(p => Math.hypot(p.x - cx, p.y - cy))) + HEX * 1.1};
    zonaAparecen.set(id, a);
  }
  const k = (performance.now() - a.t0) / a.ms;
  if(k >= 1){ zonaAparecen.delete(id); return null; }
  return Object.assign({k}, a);
}
const zonaApareceSuave = k => 1 - Math.pow(1 - k, 3);
// Recorta lo que se dibuje después a un círculo que crece desde el centro de la zona (hay que cerrar con ctx.restore()).
function zonaApareceClip(a, k){
  ctx.save(); ctx.beginPath(); ctx.arc(a.cx, a.cy, Math.max(1, a.rmax * k), 0, Math.PI * 2); ctx.clip();
}
// 🔥 El fogonazo: un destello en el centro al principio y un anillo anaranjado en el borde que se va abriendo.
function zonaApareceFogonazo(a){
  const k = a.k, r = a.rmax * zonaApareceSuave(k);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if(k < 0.45){
    const f = 1 - k / 0.45, rad = HEX * (0.8 + 2.2 * (1 - f));
    const g = ctx.createRadialGradient(a.cx, a.cy, 0, a.cx, a.cy, rad);
    g.addColorStop(0, `rgba(255,250,210,${(0.95 * f).toFixed(3)})`); g.addColorStop(0.4, `rgba(255,190,80,${(0.6 * f).toFixed(3)})`); g.addColorStop(1, 'rgba(255,90,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a.cx, a.cy, rad, 0, Math.PI * 2); ctx.fill();
  }
  const al = 0.85 * (1 - k), borde = a.camino || (() => { const q = new Path2D(); q.arc(a.cx, a.cy, Math.max(1, r), 0, Math.PI * 2); return q; })();
  ctx.lineJoin = 'round';
  ctx.lineWidth = HEX * 0.35 * (1 - k * 0.6);
  ctx.strokeStyle = `rgba(255,140,40,${(al * 0.8).toFixed(3)})`; ctx.stroke(borde);
  ctx.lineWidth = HEX * 0.1; ctx.strokeStyle = `rgba(255,235,170,${al.toFixed(3)})`; ctx.stroke(borde);
  ctx.restore();
}
// 🍾 El salpicón: gotas de líquido prendido que salen volando del centro hacia afuera y caen en el borde.
function zonaApareceSalpicon(a, semilla){
  const k = a.k, n = 18;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if(k < 0.3){
    const f = 1 - k / 0.3, rad = HEX * (0.6 + 1.2 * (1 - f));
    const g = ctx.createRadialGradient(a.cx, a.cy, 0, a.cx, a.cy, rad);
    g.addColorStop(0, `rgba(255,235,170,${(0.9 * f).toFixed(3)})`); g.addColorStop(1, 'rgba(230,90,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a.cx, a.cy, rad, 0, Math.PI * 2); ctx.fill();
  }
  for(let i = 0; i < n; i++){
    const s = superficieAzar(i, semilla, 90), s2 = superficieAzar(semilla, i, 91);
    const ang = (i / n) * Math.PI * 2 + s * 0.5, lejos = a.rmax * (0.75 + 0.35 * s2);
    const kk = Math.min(1, k * (1.1 + 0.4 * s)), d = lejos * zonaApareceSuave(kk);
    const x = a.cx + Math.cos(ang) * d, y = a.cy + Math.sin(ang) * d - HEX * 0.9 * Math.sin(Math.PI * kk) * (0.5 + 0.5 * s2);
    const al = kk < 1 ? 0.9 : Math.max(0, 0.9 * (1 - (k - 0.7) / 0.3));
    const rad = HEX * (0.09 + 0.08 * s) * (1 - 0.4 * kk);
    ctx.fillStyle = `rgba(255,${150 + 80 * s | 0},60,${al.toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(x, y, rad, rad * (1 + 0.8 * (1 - kk)), ang + Math.PI / 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// 🛢💧 El charco que se derrama: lo que se dibuje después sale chico del centro y crece hasta su tamaño, frenando como un líquido que se
// desparrama (con un leve rebote). Hay que cerrar con ctx.restore().
function zonaApareceDerrame(a){
  const k = a.k, s = 0.12 + 0.88 * (1 - Math.pow(1 - k, 3)) + 0.04 * Math.sin(Math.PI * Math.min(1, k * 1.25)) * (1 - k);
  ctx.save(); ctx.translate(a.cx, a.cy); ctx.scale(s, s); ctx.translate(-a.cx, -a.cy);
}
// 💧 Unas ondas al final: anillos que salen del centro, dentro del charco, y se apagan.
function zonaApareceOndas(a, celdas, z){
  if(a.k < 0.35) return;
  ctx.save(); aguaTrazar(aguaForma(celdas), 0, 0, 0); ctx.clip();
  for(let i = 0; i < 3; i++){
    const q = (a.k - 0.35 - i * 0.12) / 0.55;
    if(q <= 0 || q >= 1) continue;
    ctx.beginPath(); ctx.arc(a.cx, a.cy, Math.max(1, a.rmax * 0.85 * q), 0, Math.PI * 2);
    ctx.lineWidth = (2.6 - q * 1.6) / z; ctx.strokeStyle = `rgba(225,248,255,${(0.75 * (1 - q)).toFixed(3)})`; ctx.stroke();
  }
  ctx.restore();
}
// ❄ El frente de escarcha: cristalitos blancos que pinchan hacia afuera en el borde que avanza (dentro de la forma del hielo).
function zonaApareceEscarcha(a, celdas, z){
  const k = a.k, r = a.rmax * zonaApareceSuave(k), n = 56, al = 0.9 * (1 - Math.pow(k, 3));
  ctx.save(); trazarHielo(celdas); ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineWidth = HEX * 0.18; ctx.strokeStyle = `rgba(235,250,255,${(al * 0.45).toFixed(3)})`;
  ctx.beginPath(); ctx.arc(a.cx, a.cy, Math.max(1, r), 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  for(let i = 0; i < n; i++){
    const s = superficieAzar(i, 7, 110), ang = (i / n) * Math.PI * 2 + s * 0.08, L = HEX * (0.12 + 0.22 * superficieAzar(i, 7, 111));
    const x = a.cx + Math.cos(ang) * r, y = a.cy + Math.sin(ang) * r, xe = x + Math.cos(ang) * L, ye = y + Math.sin(ang) * L;
    ctx.moveTo(x - Math.cos(ang) * L * 0.4, y - Math.sin(ang) * L * 0.4); ctx.lineTo(xe, ye);
    const b = ang + (s > 0.5 ? 0.6 : -0.6), mx = x + Math.cos(ang) * L * 0.45, my = y + Math.sin(ang) * L * 0.45;   // una ramita
    ctx.moveTo(mx, my); ctx.lineTo(mx + Math.cos(b) * L * 0.45, my + Math.sin(b) * L * 0.45);
  }
  ctx.lineWidth = Math.max(1 / z, HEX * 0.035); ctx.strokeStyle = `rgba(245,253,255,${al.toFixed(3)})`; ctx.stroke();
  ctx.restore();
}
// ❄→💧 El hielo que se derrite (dueño, 2026-12-04): el charco que deja el hielo al irse («Charco de agua») no aparece derramándose: el hielo se
// va poniendo transparente encima del agua, que crece de a poco, con gotitas que brillan.
function zonaApareceDerrite(a, celdas, z){
  zonaDerritiendo.set(zonaClaveCeldas(celdas), performance.now());
  // Primero el hielo se agrieta (hasta 0,35); después se va poniendo transparente sobre el agua, que aparece abajo.
  const k = a.k, u = Math.max(0, (k - 0.3) / 0.7);
  ctx.save(); ctx.globalAlpha = Math.min(1, u * 1.5); aguaDibujar(celdas, z); ctx.restore();
  ctx.save(); ctx.globalAlpha = Math.max(0, 1 - u * 1.1); hieloDibujar(celdas); hieloGrietas(celdas, Math.min(1, k / 0.35), z); ctx.restore();
  if(k < 0.3) return;
  const k2 = u;
  ctx.save(); trazarHielo(celdas); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
  celdas.slice(0, 80).forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let j = 0; j < 3; j++){
      const u = superficieAzar(c.col, c.fila, 120 + j), v = superficieAzar(c.col, c.fila, 130 + j), q = Math.max(0, Math.min(1, (k2 - u * 0.4) / 0.5));
      if(q <= 0 || q >= 1) continue;
      const x = p.x + (u - 0.5) * HEX * 1.1, y = p.y + (v - 0.5) * HEX * 0.9 + q * HEX * 0.25;
      ctx.fillStyle = `rgba(220,245,255,${(0.7 * Math.sin(Math.PI * q)).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(x, y, HEX * 0.05, HEX * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
}
// 🌋 La lava que corre: las casillas se van cubriendo de a una, desde la del centro hacia afuera, cada una creciendo como un círculo que
// se desborda a la siguiente. Recorta lo que se dibuje después (hay que cerrar con ctx.restore()).
function zonaApareceCorre(a, celdas, camino){
  if(!a.dist && camino){   // el chorro: en el orden en que se marcó
    a.dist = new Map(celdas.map((c, i) => [c.col + ',' + c.fila, i])); a.max = celdas.length - 1;
    const guardada = zonaAparecen.get(a.id); if(guardada){ guardada.dist = a.dist; guardada.max = a.max; }
  }
  if(!a.dist){
    const clave = c => c.col + ',' + c.fila, mias = new Set(celdas.map(clave));
    let c0 = celdas[0], dm = Infinity;
    celdas.forEach(c => { const p = hexCentro(c.col, c.fila), d = Math.hypot(p.x - a.cx, p.y - a.cy); if(d < dm){ dm = d; c0 = c; } });
    const dist = new Map([[clave(c0), 0]]), cola = [c0];
    while(cola.length){ const c = cola.shift(), d = dist.get(clave(c)); vecinosDeCasilla(c).forEach(v => { const kk = clave(v); if(mias.has(kk) && !dist.has(kk)){ dist.set(kk, d + 1); cola.push(v); } }); }
    celdas.forEach(c => { if(!dist.has(clave(c))) dist.set(clave(c), 0); });
    a.dist = dist; a.max = Math.max(...dist.values());
    const guardada = zonaAparecen.get(a.id); if(guardada){ guardada.dist = dist; guardada.max = a.max; }
  }
  const r = a.k * (a.max + 1.15);
  ctx.save(); ctx.beginPath();
  celdas.forEach(c => {
    let q = Math.max(0, Math.min(1, r - (a.dist.get(c.col + ',' + c.fila) ?? 0)));
    if(camino) q = Math.max(0, (q - LAVA_CAE) / (1 - LAVA_CAE));   // (primero cae la gota)
    if(q <= 0) return;
    const p = hexCentro(c.col, c.fila), rad = HEX * 1.25 * (1 - Math.pow(1 - q, 2));
    ctx.moveTo(p.x + rad, p.y); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
  });
  ctx.clip();
}
// 🔥 (2026-12-04, dueño: «el fuego no es un círculo perfecto… que la aparición sea irregular y orgánica») La forma que crece: un borde desparejo
// que se mueve en cada cuadro (varias ondas con su ritmo) y lenguas de fuego que se adelantan. Sale un poco más grande que la zona al final,
// para que lo más hundido del borde también la cubra.
function zonaApareceFuegoCamino(a){
  const k = a.k, R = a.rmax * 1.55 * zonaApareceSuave(k), t = performance.now() / 1000, n = 96, sem = a.rmax % 7;
  const pth = new Path2D();
  for(let i = 0; i <= n; i++){
    const th = (i / n) * Math.PI * 2;
    let f = 0.74 + 0.11 * Math.sin(3 * th + sem + t * 5) + 0.08 * Math.sin(5 * th + sem * 2 - t * 7) + 0.05 * Math.sin(11 * th + sem * 3 + t * 13);
    for(let j = 0; j < 9; j++){   // las lenguas: puntas que se adelantan
      const c = (superficieAzar(j, 3, 120 + Math.round(sem)) + j) / 9 * Math.PI * 2;
      let d = Math.abs(th - c); d = Math.min(d, Math.PI * 2 - d);
      if(d < 0.22) f += 0.2 * (1 - d / 0.22) ** 2 * (0.6 + 0.4 * Math.sin(t * 9 + j));
    }
    const x = a.cx + Math.cos(th) * R * f, y = a.cy + Math.sin(th) * R * f;
    if(i) pth.lineTo(x, y); else pth.moveTo(x, y);
  }
  pth.closePath();
  return pth;
}
function zonaApareceFuegoClip(a){ a.camino = zonaApareceFuegoCamino(a); ctx.save(); ctx.clip(a.camino); }
// 🌋 El chorro de lava de la varita (2026-12-04, dueño: «que la varita muestre el mismo recorrido que uno seleccionó, como que van cayendo manchas
// de lava que van completando el recorrido»): cae una gota de lava sobre cada casilla del camino, en el orden en que se marcaron, y al tocar el
// piso se aplasta y se desparrama (zonaApareceCorre, con `camino`); acá, las gotas que caen y las salpicaduras.
const LAVA_CAE = 0.42;   // (la parte de la casilla en que la gota viene cayendo)
function zonaApareceGotasLava(a, celdas, z){
  const r = a.k * (a.max + 1.15);
  ctx.save();
  celdas.forEach(c => {
    const q = r - (a.dist.get(c.col + ',' + c.fila) ?? 0);
    if(q <= 0 || q >= 1) return;
    const p = hexCentro(c.col, c.fila);
    if(q < LAVA_CAE){   // la gota que cae (con su estela)
      const u = q / LAVA_CAE, y = p.y - HEX * 2.4 * (1 - u * u), rad = HEX * 0.26;
      const est = ctx.createLinearGradient(p.x, y - HEX * 0.9, p.x, y);
      est.addColorStop(0, 'rgba(255,120,30,0)'); est.addColorStop(1, 'rgba(255,140,40,.55)');
      ctx.fillStyle = est; ctx.beginPath(); ctx.moveTo(p.x - rad * 0.55, y); ctx.lineTo(p.x, y - HEX * 0.9); ctx.lineTo(p.x + rad * 0.55, y); ctx.fill();
      const g = ctx.createRadialGradient(p.x - rad * 0.3, y - rad * 0.3, 0, p.x, y, rad);
      g.addColorStop(0, 'rgba(255,220,120,1)'); g.addColorStop(0.45, 'rgba(240,80,20,1)'); g.addColorStop(1, 'rgba(70,10,4,1)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, y, rad * 0.85, rad * 1.15, 0, 0, Math.PI * 2); ctx.fill();
      // la sombra en el piso, que se achica cuando llega
      ctx.fillStyle = `rgba(0,0,0,${(0.35 * u).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, HEX * 0.3 * (1.4 - 0.4 * u), HEX * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    }else{   // al tocar el piso: salpicaduras que saltan y se apagan
      const u = (q - LAVA_CAE) / (1 - LAVA_CAE);
      ctx.globalCompositeOperation = 'lighter';
      for(let i = 0; i < 7; i++){
        const s = superficieAzar(c.col, c.fila, 200 + i), ang = (i / 7) * Math.PI * 2 + s, d = HEX * (0.5 + 0.7 * s) * zonaApareceSuave(u);
        const x = p.x + Math.cos(ang) * d, y = p.y + Math.sin(ang) * d * 0.7 - HEX * 0.5 * Math.sin(Math.PI * u) * (0.5 + s * 0.5);
        ctx.fillStyle = `rgba(255,${130 + 80 * s | 0},40,${(0.9 * (1 - u)).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, Math.max(1 / z, HEX * (0.05 + 0.04 * s) * (1 - 0.5 * u)), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  });
  ctx.restore();
}
// ❄→💧 Mientras se derrite, el hielo de verdad (que todavía no se borró: el charco se crea antes) no se dibuja: lo dibuja la animación.
const zonaDerritiendo = new Map();
const zonaClaveCeldas = celdas => celdas.map(c => c.col + ',' + c.fila).sort().join(';');
function hieloTapadoPorDerretir(celdas){
  const t = zonaDerritiendo.get(zonaClaveCeldas(celdas));
  return !!t && performance.now() - t < 10000;
}
// Las grietas del hielo que se rompe: líneas quebradas que crecen desde un punto de cada casilla.
function hieloGrietas(celdas, u, z){
  ctx.save(); trazarHielo(celdas); ctx.clip();
  ctx.beginPath();
  celdas.slice(0, 80).forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let j = 0; j < 3; j++){
      let x = p.x + (superficieAzar(c.col, c.fila, 140 + j) - 0.5) * HEX * 0.8, y = p.y + (superficieAzar(c.col, c.fila, 150 + j) - 0.5) * HEX * 0.7;
      let ang = superficieAzar(c.col, c.fila, 160 + j) * Math.PI * 2;
      ctx.moveTo(x, y);
      const tramos = Math.ceil(4 * u);
      for(let s = 0; s < tramos; s++){
        ang += (superficieAzar(c.col + s, c.fila, 170 + j) - 0.5) * 1.4;
        const L = HEX * 0.22 * Math.min(1, 4 * u - s);
        x += Math.cos(ang) * L; y += Math.sin(ang) * L; ctx.lineTo(x, y);
      }
    }
  });
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.4 / z, HEX * 0.03); ctx.strokeStyle = 'rgba(40,80,110,.7)'; ctx.stroke();
  ctx.lineWidth = Math.max(0.8 / z, HEX * 0.012); ctx.strokeStyle = 'rgba(245,253,255,.95)'; ctx.stroke();
  ctx.restore();
}
// ✨ Las demás zonas: cada casilla, al encenderse, destella con el color de la zona y se apaga hasta su relleno de siempre.
function zonaApareceEnciende(a, celdas, color){
  const r = a.k * (a.max + 1.15);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  celdas.forEach(c => {
    const q = r - (a.dist.get(c.col + ',' + c.fila) ?? 0);
    if(q <= 0 || q >= 1.6) return;
    const al = q < 0.35 ? q / 0.35 : Math.max(0, 1 - (q - 0.35) / 1.25);
    const p0 = hexCentro(c.col, c.fila);
    ctx.beginPath(); ESQUINAS.forEach(([ex, ey], i) => i ? ctx.lineTo(p0.x + ex, p0.y + ey) : ctx.moveTo(p0.x + ex, p0.y + ey)); ctx.closePath();
    ctx.fillStyle = colorConAlfa(color || '#D9531E', 0.55 * al); ctx.fill();
    const p = hexCentro(c.col, c.fila), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, HEX);
    g.addColorStop(0, `rgba(255,255,255,${(0.35 * al).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fill();
  });
  ctx.restore();
}
const aceitePrendiendo = new Set();
async function aceiteRevisarFuego(){
  if(!soyGM || !elementos || !elementos.size) return;
  const fuego = new Set();
  elementos.forEach(el => { if(esFuego(el)) celdasDeElemento(el).forEach(c => fuego.add(c.col + ',' + c.fila)); });
  if(!fuego.size) return;
  for(const [id, el] of [...elementos.entries()]){
    if(!esAceite(el) || aceitePrendiendo.has(id)) continue;
    if(!celdasDeElemento(el).some(c => fuego.has(c.col + ',' + c.fila))) continue;
    aceitePrendiendo.add(id);
    try{
      // Las reglas no dejan cambiarle el nombre ni el efecto a una zona que ya existe: se crea la encendida en las mismas casillas (con los
      // turnos que le quedaban y su mismo dueño de turnos) y se borra la de aceite, como el charco que se seca.
      const cs = celdasDeElemento(el), c0 = cs[0], k0 = hexACubo(c0);
      const datos = {...elementoComoDatos(el), origen: {col: c0.col, fila: c0.fila}, rotacion: 0,
        celdas: cs.flatMap(c => { const k = hexACubo(c); return [k.q - k0.q, k.r - k0.r]; }),
        zonaNombre: 'Aceite encendido', color: '#E0612A', alfa: 45, zonaDano: '1d6', zonaDanoTipo: 'fuego', zonaEnMantenimiento: el.zonaEnMantenimiento !== false,
        zonaEstado: JSON.stringify({altura: 'piso', alEmpezar: true, porPaso: true}), creado: firebase.firestore.FieldValue.serverTimestamp()};
      ['turnos', 'venceMant', 'relojModo', 'relojDe'].forEach(k => { if(el[k] !== undefined && el[k] !== null) datos[k] = el[k]; });
      if(el.zonaAmiga) datos.zonaAmiga = true;
      await coleccionElementos().add(datos);
      await borrarElemento(id);
      momentoAbrir({tipo: 'zona-renueva', icono: '🔥', titulo: 'El fuego prende el aceite', estado: 'listo',
        resultado: 'El charco de aceite se prendió fuego: ahora quema como el napalm (1d6 de fuego al entrar, por cada paso adentro y al empezar el turno adentro) hasta que se termine.', datos: {}});
    }catch(err){ console.error('No se pudo prender el aceite:', err); }
    finally{ setTimeout(() => aceitePrendiendo.delete(id), 4000); }
  }
}
async function aguaRevisarFuego(){
  if(!soyGM || !elementos || !elementos.size) return;
  const fuego = new Set();
  elementos.forEach(el => { if(esFuego(el)) celdasDeElemento(el).forEach(c => fuego.add(c.col + ',' + c.fila)); });
  if(!fuego.size) return;
  for(const [id, el] of [...elementos.entries()]){
    if(!esAgua(el) || aguaSecando.has(id)) continue;
    const cs = celdasDeElemento(el), quedan = cs.filter(c => !fuego.has(c.col + ',' + c.fila));
    if(quedan.length === cs.length) continue;
    aguaSecando.add(id);
    try{
      if(quedan.length){
        const c0 = quedan[0], k0 = hexACubo(c0);
        const reloj = {};   // (los turnos que le quedaban: el charco se evapora igual, 2026-12-15)
        ['turnos', 'venceMant', 'relojModo', 'relojDe'].forEach(k => { if(el[k] !== undefined && el[k] !== null) reloj[k] = el[k]; });
        await coleccionElementos().add({...elementoComoDatos(el), ...reloj, origen: {col: c0.col, fila: c0.fila}, rotacion: 0,
          celdas: quedan.flatMap(c => { const k = hexACubo(c); return [k.q - k0.q, k.r - k0.r]; }), creado: firebase.firestore.FieldValue.serverTimestamp()});
      }
      await borrarElemento(id);
      momentoAbrir({tipo: 'zona-renueva', icono: '🔥', titulo: 'El fuego seca el agua', estado: 'listo',
        resultado: quedan.length ? 'Se evaporó la parte del charco que quedó bajo el fuego.' : 'Se evaporó el charco.', datos: {}});
    }catch(err){ console.error('No se pudo secar el charco:', err); }
    finally{ setTimeout(() => aguaSecando.delete(id), 4000); }
  }
}
// Los campos de un charco para rehacerlo (los mismos que pone superficieAlIrse).
function elementoComoDatos(el){
  return {tipo: 'libre', color: el.color || '#3476B2', alfa: Number.isFinite(el.alfa) ? el.alfa : 48, solido: false, invisible: false, imagen: '',
    imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true, zona: true, zonaNombre: el.zonaNombre || 'Charco de agua',
    zonaCasteadorRef: String(el.zonaCasteadorRef || '').slice(0, 64), zonaCasteadorTipo: el.zonaCasteadorTipo === 'creep' ? 'creep' : 'pj',
    zonaResueltos: [], zonaEnMantenimiento: false, zonaCadaPaso: false, zonaAltura: 'piso', zonaEstado: el.zonaEstado, duenoUid: fbUsuario.uid};
}
/* 💧💧 Dos charcos que se tocan son uno (2026-11-10, dueño: «cuando dos charcos se superponen, se deberían fusionar»). Lo hace el GM, como el
   secado: los charcos que comparten una casilla o están pegados (casillas vecinas) se juntan en uno solo —un charco nuevo con todas las casillas
   (y el color del más grande) reemplaza a los de antes—, así se dibuja una sola orilla y el rayo corre por todo el agua junta (charcoCeldas). La duración:
   la del que dura más (desde el 2026-12-15 el charco se evapora a los CHARCO_TURNOS); si uno no vence (uno de antes, o puesto a mano), el junto no vence. */
const aguaFusionando = new Set();
const aguaHash = txt => { let h1 = 0x811c9dc5, h2 = 0x1b873593; for(let i = 0; i < txt.length; i++){ const c = txt.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 ^ c, 2246822519) >>> 0; } return h1.toString(36) + h2.toString(36); };
let aguaFusionCorriendo = false;
const AGUA_FUSIONAR = false;   // 2026-12-15, dueño: los charcos ya no se juntan en los datos (cada uno con su duración); solo se VEN juntos
async function aguaRevisarFusion(){
  if(!AGUA_FUSIONAR || !soyGM || !elementos || elementos.size < 2 || aguaFusionCorriendo) return;
  aguaFusionCorriendo = true;
  try{ await aguaFusionar(); }finally{ aguaFusionCorriendo = false; }
}
async function aguaFusionar(){
  // (2026-12-15) Uno recién hecho espera 12 s: que termine de derretirse (la Estela helada, casilla por casilla) antes de juntarse con otro.
  const recien = el => { const c = el.creado && el.creado.toMillis ? el.creado.toMillis() : 0; return !c || Date.now() - c < 12000; };
  const ch = [...elementos.entries()].filter(([id, el]) => esAgua(el) && !aguaSecando.has(id) && !aguaFusionando.has(id) && !recien(el))
    .map(([id, el]) => ({id, el, cs: celdasDeElemento(el)})).filter(x => x.cs.length);
  if(ch.length < 2) return;
  ch.forEach(x => { x.set = new Set(x.cs.map(c => c.col + ',' + c.fila)); x.borde = new Set(x.set); x.cs.forEach(c => vecinosDeCasilla(c).forEach(v => x.borde.add(v.col + ',' + v.fila))); });
  const padre = ch.map((_, i) => i), raiz = i => padre[i] === i ? i : (padre[i] = raiz(padre[i]));
  for(let i = 0; i < ch.length; i++) for(let j = i + 1; j < ch.length; j++){
    if([...ch[j].set].some(k => ch[i].borde.has(k))) padre[raiz(j)] = raiz(i);
  }
  const grupos = new Map();
  ch.forEach((x, i) => { const r = raiz(i); if(!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(x); });
  for(const g of grupos.values()){
    if(g.length < 2) continue;
    g.sort((a, b) => b.cs.length - a.cs.length);
    const base = g[0], todas = [], vistas = new Set();
    g.forEach(x => x.cs.forEach(c => { const k = c.col + ',' + c.fila; if(!vistas.has(k)){ vistas.add(k); todas.push(c); } }));
    g.forEach(x => aguaFusionando.add(x.id));
    try{
      const c0 = todas[0], k0 = hexACubo(c0);
      const dur = g.some(x => !(num(x.el.turnos) > 0)) ? null : g.reduce((m, x) => (num(x.el.venceMant) > num(m.el.venceMant) ? x : m), g[0]);
      // El id del junto sale de los ids de los que se juntan (2026-11-10, prueba en el mapa: con dos pantallas del GM abiertas salían dos copias):
      // si otra pantalla del GM hace lo mismo a la vez, escribe el mismo documento.
      const idJunto = 'charco-' + aguaHash(g.map(x => x.id).sort().join('|'));
      const refJunto = coleccionElementos().doc(idJunto);
      if(!(await refJunto.get()).exists) await refJunto.set({...elementoComoDatos(base.el), origen: {col: c0.col, fila: c0.fila}, rotacion: 0,
        celdas: todas.flatMap(c => { const k = hexACubo(c); return [k.q - k0.q, k.r - k0.r]; }),
        ...(dur ? {turnos: num(dur.el.turnos), venceMant: num(dur.el.venceMant)} : {}), creado: firebase.firestore.FieldValue.serverTimestamp()});
      for(const x of g) if(x.id !== idJunto) await borrarElemento(x.id);
    }catch(err){ console.error('No se pudieron juntar los charcos:', err); }
    finally{ setTimeout(() => g.forEach(x => aguaFusionando.delete(x.id)), 4000); }
  }
}
setInterval(() => { aguaRevisarFuego().then(() => aceiteRevisarFuego()).then(() => aguaRevisarFusion()).catch(err => console.error(err)); }, 1500);
/* ⚡💧 El rayo corre por el agua (dueño, 2026-10-17: «si hay dos personajes parados en el mismo charco y a uno le pega un efecto eléctrico, el
   mismo golpe se transmite por el agua al otro personaje, independientemente de si salta o no el Relámpago»). Lo llama el duelo (js/13) en la
   pantalla que aplica el daño (el GM): a cada uno de los otros que están en ese charco (sin levitar ni volar) le llega el mismo golpe —×1,5
   por estar en el agua, menos su Res. eléctrica— y, si el golpe trae Parálisis, la tira con el doble de chance. A la Crónica y a la Mesa. */
// Las casillas del charco (o charcos) donde está parado `t`: "col,fila". Lo usa el salto del rayo (js/10, rayoCadena).
function charcoCeldas(t){
  const out = new Set();
  if(!t) return out;
  // Todos los charcos que se tocan (comparten casilla o están pegados) cuentan como una sola agua (2026-12-15: ya no se juntan en los datos).
  const k = c => c.col + ',' + c.fila;
  const resto = [];
  for(const el of elementos.values()) if(esAgua(el)) resto.push(celdasDeElemento(el));
  let borde = new Set([k(t)]), crecio = true, primero = true;
  while(crecio){
    crecio = false;
    for(let i = resto.length - 1; i >= 0; i--){
      const cs = resto[i];
      if(!cs.some(c => primero ? (c.col === t.col && c.fila === t.fila) : borde.has(k(c)))) continue;
      resto.splice(i, 1); crecio = true;
      cs.forEach(c => { out.add(k(c)); borde.add(k(c)); vecinosDeCasilla(c).forEach(v => borde.add(k(v))); });
    }
    if(primero){ primero = false; crecio = out.size > 0; }
  }
  return out;
}
/* ⚡💧 El rayo corre por el agua (dueño, 2026-10-17; regla nueva 2026-10-20, P214): un golpe eléctrico que no salta, contra alguien parado en un
   charco, igual salta por los del charco: cada uno, la mitad de lo que le entró al anterior × 1,5 (decrece), sin repetir. Un golpe que ya salta
   (Relámpago, varita de chispa, flecha de tormenta) no pasa por acá: su cadena ya recorre el charco. `entro`: lo que le entró al golpeado.
   La Parálisis del golpe, a cada mojado con el doble de chance. */
async function aguaConduceRayo(d, t, entro){
  const tid = d && d.defensor ? d.defensor.tokenId : '';
  if(!t || !tid || !enAgua(t) || num(entro) <= 1) return [];
  const cadena = rayoCadena(tid, num(entro), 0, {soloAgua: true});
  if(cadena.length < 2) return [];
  const hubo = await rayoCadenaAplicar(cadena, {callado: true});
  if(!hubo.length) return [];
  const lineas = [], estadosDe = {}, lista = [];
  // 🎲 La Parálisis de cada uno en el charco va en el cuadro del duelo de siempre (tanda 3 de docs/auditoria-tiradas.md, 2026-11-10): la tira con su
  // botón quien maneja al atacante (el GM puede tirar por él), de a uno, y entra con el «Aplicar» (chancesEnSecuencia, js/78). En el agua, el doble.
  for(const s of hubo){
    const nombre = s.t.oculto ? 'Alguien' : nombreDe(s.t);
    let txt = `${nombre}: ${s.dano}${s.entro !== s.dano ? ` → ${s.entro}` : ''}`;
    const efs = (d.efectos || []).filter(e => e && e.nombre === 'Parálisis' && !e.cura).map(ef => {
      const caras = Math.max(1, Math.round(num(ef.caras)) || 1), ex0 = Math.max(1, Math.round(num(ef.exitos)) || 1);
      const exitos = /💧/.test(String(ef.detalle || '')) ? ex0 : Math.min(caras, ex0 * 2);
      return {...ef, caras, exitos, res: null, aplicado: false, aplicar: '', spec: Duelo.specDeEfecto(ef)};
    });
    if(efs.length){ lista.push({tokenId: s.id, efectos: efs}); txt += ` · Parálisis ${Math.round(efs[0].exitos * 100 / efs[0].caras)} % (en el cuadro del duelo)`; }
    lineas.push(txt);
  }
  if(lista.length && typeof chancesEnSecuencia === 'function') chancesEnSecuencia(d, lista, 'El rayo en el agua');
  const resumen = `El golpe eléctrico corre por el agua del charco (cada uno, la mitad del anterior × 1,5): ${lineas.join(' → ')}`;
  const desdes = [tid, ...hubo.map(h => h.id)];
  if(typeof rayoFxPublicar === 'function'){   // 🔢 (2026-11-09) el «−X», «¡Parálisis!» y el reporte (js/110)
    try{ rayoFxPublicar({titulo: '💧 El rayo corre por el agua', icono: '⚡', fuente: 'El rayo por el agua', resultado: resumen, golpe: {id: tid, entro: num(entro), etiqueta: 'golpe (parado en el agua)'},
      saltos: hubo.map((h, i) => ({id: h.id, desde: desdes[i], dano: h.dano, entro: h.entro, antes: h.antes, despues: h.despues, estados: estadosDe[h.id] || []}))}); }catch(err){ console.error('El reporte del rayo en el agua:', err); }
  }else{
    try{ momentoAbrir({tipo: 'rayo', icono: '⚡', titulo: 'El rayo corre por el agua', estado: 'listo', resultado: resumen, datos: {saltos: desdes.slice(0, -1).map((de, i) => ({desde: de, hacia: hubo[i].id}))}}); }catch(err){}
    try{ alertaRojaAnonima('⚡💧 El rayo corre por el agua', resumen); }catch(err){}
  }
  return lineas;
}
