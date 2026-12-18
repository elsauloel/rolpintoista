let elemBotonesPend = null;   // ⚙📌↻ de la forma seleccionada: se dibujan después de los tokens
// js/05-vista-y-dibujo.js — tramo 5 de 14 del script de mapa.html (paso 5, nivel A: mismo código, en el mismo orden): vista y dibujo del lienzo.
/* ---------- Vista ---------- */

function guardarVista(){
  try{ localStorage.setItem('mapa-vista', JSON.stringify(vista)); }catch(e){}
  // También el hexágono del centro de la pantalla: TokensAuto (comun/tokens-auto.js) lo usa para poner los tokens nuevos ahí.
  try{ const w = pantallaAMundo(anchoPx / 2, altoPx / 2); localStorage.setItem('mapa-centro', JSON.stringify(mundoAHex(w.x, w.y))); }catch(e){}
}
function cargarVista(){
  try{
    const v = JSON.parse(localStorage.getItem('mapa-vista') || 'null');
    if(v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.zoom)){ vista = v; return true; }
  }catch(e){}
  return false;
}
function pantallaAMundo(px, py){
  return { x: (px - vista.x) / vista.zoom, y: (py - vista.y) / vista.zoom };
}
function posEvento(e){
  const r = lienzo.getBoundingClientRect();
  return { px: e.clientX - r.left, py: e.clientY - r.top };
}
function centrarEn(x, y){
  vista.x = anchoPx / 2 - x * vista.zoom;
  vista.y = altoPx / 2 - y * vista.zoom;
  guardarVista(); pedirDibujo();
}
function zoomEn(px, py, factor){
  const nuevo = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, vista.zoom * factor));
  const m = pantallaAMundo(px, py);
  vista.zoom = nuevo;
  vista.x = px - m.x * nuevo;
  vista.y = py - m.y * nuevo;
  guardarVista(); pedirDibujo();
}
function centrarEnMios(){
  const mios = [...tokens.entries()].filter(([, t]) => puedoMover(t) && t.tipo === 'pj');
  const lista = mios.length ? mios : (soyGM ? [...tokens.entries()] : []);
  if(!lista.length){ centrarEn(0, 0); return; }
  const cs = lista.map(([, t]) => hexCentro(t.col, t.fila));
  centrarEn(cs.reduce((a, c) => a + c.x, 0) / cs.length, cs.reduce((a, c) => a + c.y, 0) / cs.length);
  if(mios.length) pulsarTokens(mios.map(([id]) => id));   // tus tokens laten un momento (el GM sin personaje propio, no: serían todos)
}
// Centrar en un token (botón Centrar, la C): el token late un momento, para encontrarlo de un vistazo (2026-10-02, pedido del dueño).
// El mismo anillo que la lista de turnos (iniResaltado), con varios tokens a la vez si hace falta.
function pulsarTokens(ids, ms){
  ids = (ids || []).filter(id => tokens.has(id));
  if(!ids.length) return;
  iniResaltado = {id: ids[0], ids, hasta: Date.now() + (ms || 1600)};
  pedirDibujo();
}

function ajustarTamano(){
  const r = lienzo.getBoundingClientRect();
  dpr = window.devicePixelRatio || 1;
  anchoPx = r.width; altoPx = r.height;
  lienzo.width = Math.round(r.width * dpr);
  lienzo.height = Math.round(r.height * dpr);
  // La primera vez que se conoce el tamaño, si no había una vista guardada,
  // se pone la casilla 0,0 en el medio.
  if(!ajustarTamano.hecho && anchoPx > 0){
    ajustarTamano.hecho = true;
    ajustarTamano.habiaVista = cargarVista();
    if(!ajustarTamano.habiaVista) centrarEn(0, 0);
  }
  pedirDibujo();
}

/* ---------- Dibujo ---------- */

let dibujoPedido = false;
// ⚡ Animación decorativa a ~30 cuadros por segundo (2026-11-06: el Escudo elemental): lo que solo adorna llama a `pedirAnimacionLenta()` en vez
// de devolver true; si nada más se está animando, el próximo cuadro se pide a los 33 ms (en vez del siguiente cuadro de la pantalla, ~16 ms).
let animarLento = false, animarLentoTimer = 0;
// 🐢 Menos animaciones (☰, comun/menu-sitio.js; 2026-12-04): lo que se mueve solo se redibuja ~8 veces por segundo en vez de 60 (alivia una compu
// lenta); lo que pide el GM o el jugador (mover la vista, arrastrar, un clic) se dibuja enseguida como siempre.
let animarMenosTimer = 0;
const MENOS_ANIM_MS = 120;
const mapaMenosAnim = () => typeof menosAnimaciones === 'function' && menosAnimaciones();
function pedirAnimacionLenta(){ animarLento = true; }
function pedirDibujo(){
  if(dibujoPedido) return;
  dibujoPedido = true;
  requestAnimationFrame(() => {
    dibujoPedido = false;
    animarLento = false;
    const sigue = dibujar();
    if(sigue && !mapaMenosAnim()) pedirDibujo();
    else if((sigue || animarLento) && mapaMenosAnim()){ if(!animarMenosTimer) animarMenosTimer = setTimeout(() => { animarMenosTimer = 0; pedirDibujo(); }, MENOS_ANIM_MS); }
    else if(animarLento && !animarLentoTimer) animarLentoTimer = setTimeout(() => { animarLentoTimer = 0; pedirDibujo(); }, 33);
  });
}

// Aura que sigue la grilla: todas las casillas a `radio` pasos o menos del
// token, pintadas juntas, con el borde solo por fuera.
function dibujarAuraHex(centro, aura, z){
  const C = hexACubo(centro);
  const R = aura.radio;
  const borde = [];
  ctx.beginPath();
  for(let dq = -R; dq <= R; dq++){
    for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++){
      const r = C.r + dr, q = C.q + dq;
      const col = cuboACol(q, r);
      const h = hexCentro(col, cuboAFila(q, r));
      trazarHex(h.x, h.y);
      if(Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) === R) borde.push({h, dq, dr});
    }
  }
  ctx.fillStyle = colorConAlfa(aura.color, 0.18); ctx.fill();
  ctx.beginPath();
  borde.forEach(({h, dq, dr}) => {
    VECINO_LADO.forEach(([vq, vr], i) => {
      const nq = dq + vq, nr = dr + vr;
      if(Math.max(Math.abs(nq), Math.abs(nr), Math.abs(nq + nr)) <= R) return;
      const a = ESQUINAS[i], b = ESQUINAS[(i + 1) % 6];
      ctx.moveTo(h.x + a[0], h.y + a[1]);
      ctx.lineTo(h.x + b[0], h.y + b[1]);
    });
  });
  ctx.strokeStyle = colorConAlfa(aura.color, 0.6); ctx.lineWidth = 2 / z; ctx.stroke();
}

// Rango de acción (📏 R y 🔮 T) con línea de visión (2026-09-26, pedido del dueño): como con la visión, si un objeto Sólido (o una Colisión) tapa el paso, lo que queda detrás
// NO está en el rango. Se ve la pared misma, no lo que hay del otro lado. Sin sólidos en el mapa se dibuja el círculo completo, como siempre.
function dibujarRangoConVision(centro, radio, color, z, filtro){   // `filtro(dq, dr)`: solo esas casillas (👁 el campo de visión de la Vigilancia, js/58)
  const solidos = solidosSet();
  if(!filtro && !solidos.size && !hayParedes()){ dibujarAuraHex(centro, {radio, color}, z); return; }
  const C = hexACubo(centro), R = radio, origen = {col: centro.col, fila: centro.fila};
  const dentro = new Set(), celdas = [];
  for(let dq = -R; dq <= R; dq++){
    for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++){
      const q = C.q + dq, r = C.r + dr, col = cuboACol(q, r), fila = cuboAFila(q, r);
      if(filtro && !filtro(dq, dr)) continue;
      if((solidos.size || hayParedes()) && !lineaLibre(origen, {col, fila}, solidos)) continue;
      dentro.add(dq + ',' + dr);
      celdas.push({h: hexCentro(col, fila), dq, dr});
    }
  }
  ctx.beginPath();
  celdas.forEach(({h}) => trazarHex(h.x, h.y));
  ctx.fillStyle = colorConAlfa(color, 0.18); ctx.fill();
  ctx.beginPath();
  celdas.forEach(({h, dq, dr}) => {
    VECINO_LADO.forEach(([vq, vr], i) => {
      if(dentro.has((dq + vq) + ',' + (dr + vr))) return;
      const a = ESQUINAS[i], b = ESQUINAS[(i + 1) % 6];
      ctx.moveTo(h.x + a[0], h.y + a[1]);
      ctx.lineTo(h.x + b[0], h.y + b[1]);
    });
  });
  ctx.strokeStyle = colorConAlfa(color, 0.6); ctx.lineWidth = 2 / z; ctx.stroke();
}

// La línea recta que se está apuntando (2026-10-05, Varita láser): la punta de cada una de las 12 direcciones con un anillo, y la que apunta el
// mouse con todas sus casillas (los tokens que alcanza ya titilan con objetivosResaltados).
function dibujarLineaPreview(z){
  const lp = lineaPreview;
  ctx.save();
  lp.lineas.forEach((cel, i) => {
    const f = cel[cel.length - 1], p = hexCentro(f.col, f.fila);
    ctx.beginPath(); trazarHex(p.x, p.y);
    ctx.strokeStyle = i === lp.idx ? 'rgba(255,90,90,1)' : 'rgba(255,110,110,.55)'; ctx.lineWidth = (i === lp.idx ? 3 : 2) / z; ctx.stroke();
  });
  const sel = lp.lineas[lp.idx];
  if(sel){
    const o = hexCentro(lp.desde.col, lp.desde.fila), f = hexCentro(sel[sel.length - 1].col, sel[sel.length - 1].fila);
    ctx.beginPath(); sel.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
    ctx.fillStyle = 'rgba(155,123,212,.30)'; ctx.fill(); ctx.strokeStyle = 'rgba(155,123,212,.9)'; ctx.lineWidth = 2 / z; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(f.x, f.y);
    ctx.strokeStyle = 'rgba(200,170,255,.85)'; ctx.lineWidth = 3 / z; ctx.setLineDash([8 / z, 6 / z]); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}
// Marcado (2026-10-05): un brillo latente, lento y claro, alrededor del token (se ve también a través de la niebla).
function brilloMarca(x, y, rad, z){
  const p = 0.5 + 0.5 * Math.sin(performance.now() / 650);
  ctx.save();
  trazarPuntos(verticesHex(x, y, rad * (1.06 + 0.10 * p)));
  ctx.fillStyle = `rgba(190,235,255,${0.07 + 0.11 * p})`; ctx.fill();
  ctx.strokeStyle = `rgba(200,240,255,${0.45 + 0.4 * p})`; ctx.lineWidth = (2 + 2 * p) / z;
  ctx.shadowColor = 'rgba(160,225,255,.95)'; ctx.shadowBlur = (10 + 16 * p) / z; ctx.stroke();
  ctx.restore();
}
// 🦋 Polilla revoloteando (2026-10-12, dueño: «una partícula azul que le revolotea alrededor del token, algo pequeñito, sutil»): mientras
// dura el estado, una polillita celeste da vueltas alrededor del token, sube y baja, aletea y deja una estela de tres puntitos.
function polillaRevolotea(est){
  return !!(est && est.estados.some(e => e && e.activo !== false && /^Polilla revoloteando/i.test(String(e.nombre || ''))));
}
const semillaDe = id => [...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 13;
// 🐞 La Vaquita de San Antonio (2026-11-10): el mismo revoloteo que la Polilla, en rojo con pintitas (el consumible o la del anillo). Cuando espanta un
// estado (o se la sacan) el estado desaparece y se va volando: `vaquitaVuelos` recuerda desde cuándo, ~1,6 s.
function vaquitaRevolotea(est){
  return !!(est && Array.isArray(est.estados) && est.estados.some(e => Combatiente.esVaquita(e)));
}
/* 🦋🐞 Cuando la Polilla o la Vaquita se van (dueño, 2026-12-02: «que vuele suavemente a través del mapa y se vaya por el borde… lo mismo para la
   polilla»): desde donde estaba, vuela ondulando, sin apuro, hasta el borde más cercano de la pantalla y sale. Cada pantalla arma su propio camino
   (con su vista). `bichoVuelos`: clave `polilla:<token>` / `vaquita:<token>` → el camino y desde cuándo.
   Las dos se dibujan ENCIMA DE TODO (dueño, 2026-12-02: «que tapen los iconos de los estados»): el recorrido de los tokens las anota en
   `bichosPendientes` y se pintan al final (`bichosPintar`, después de los íconos y la niebla). */
const bichoVuelos = new Map(), bichosPendientes = [];
function bichosPintar(){ bichosPendientes.splice(0).forEach(f => { try{ f(); }catch(err){ console.error('Bichos:', err); } }); }
function bichoVueloEmpezar(clave, x0, y0, rad, semilla){
  const r = lienzo.getBoundingClientRect(), z = vista.zoom || 1, m = rad * 1.5;
  const izq = -vista.x / z, der = (r.width - vista.x) / z, arr = -vista.y / z, aba = (r.height - vista.y) / z;
  const azar = ((semilla * 7919 + Date.now()) % 1000) / 1000 - 0.5;   // (un poco distinto cada vez)
  const bordes = [{d: x0 - izq, f: () => [izq - m, y0 + azar * (aba - arr) * 0.5]}, {d: der - x0, f: () => [der + m, y0 + azar * (aba - arr) * 0.5]},
    {d: y0 - arr, f: () => [x0 + azar * (der - izq) * 0.5, arr - m]}, {d: aba - y0, f: () => [x0 + azar * (der - izq) * 0.5, aba + m]}];
  const [fx, fy] = bordes.reduce((a, b) => b.d < a.d ? b : a).f();
  const dx = fx - x0, dy = fy - y0, dist = Math.hypot(dx, dy) || 1, nx = -dy / dist, ny = dx / dist, lado = azar < 0 ? -1 : 1;
  // Una curva suave: primero se aparta hacia un costado (como despegando) y después se endereza hacia el borde.
  const c1 = [x0 + dx * 0.2 + nx * dist * 0.35 * lado, y0 + dy * 0.2 + ny * dist * 0.35 * lado - rad * 0.8];
  const c2 = [x0 + dx * 0.65 - nx * dist * 0.2 * lado, y0 + dy * 0.65 - ny * dist * 0.2 * lado];
  const dur = Math.max(3500, Math.min(9000, dist / (rad * 2.4) * 1000));   // despacio: ~2,4 radios por segundo
  bichoVuelos.set(clave, {t0: performance.now(), p0: [x0, y0], c1, c2, fin: [fx, fy], n: [nx, ny], dur, rad});
}
// Dónde va el bicho a los `ms` de empezar el vuelo.
function bichoVueloPos(v, ms){
  const t = Math.max(0, Math.min(1, ms / v.dur)), k = t - 0.25 * Math.sin(2 * Math.PI * t) / (2 * Math.PI) * (t < 0.5 ? 1 : 0);   // arranca suave
  const u = 1 - k, b = (i) => u * u * u * v.p0[i] + 3 * u * u * k * v.c1[i] + 3 * u * k * k * v.c2[i] + k * k * k * v.fin[i];
  const ond = Math.sin(ms / 1000 * 3.1) * v.rad * 0.35 * Math.min(1, ms / 600);   // ondula a los costados (desde que despega)
  return [b(0) + v.n[0] * ond, b(1) + v.n[1] * ond];
}
// → true si sigue volando (hay que seguir animando). `dibujar(camino, alfa, ms)`; camino(lag en s) → [x, y].
function bichoVueloDibujar(clave, dibujar){
  const v = bichoVuelos.get(clave);
  if(!v) return false;
  const ms = performance.now() - v.t0;
  if(ms >= v.dur + 1300){ bichoVuelos.delete(clave); return false; }   // (+ lo que tarda en apagarse la estela de la polilla)
  bichosPendientes.push(() => dibujar(lag => bichoVueloPos(v, Math.min(v.dur, ms) - lag * 1000), ms >= v.dur ? 0 : ms / v.dur > 0.92 ? (1 - ms / v.dur) / 0.08 : 1, ms, v));
  return true;
}
const vaquitaVista = new Map(), polillaVista = new Map(), vaquitaSalidas = new Map();
/* 🐞 La Vaquita, vista desde arriba (dueño, 2026-12-02: «mientras esté activa, no esté volando, sino caminando por encima y alrededor del token… solo
   vuela para irse… primero se queda quieta, despliega las alas, empiezan a vibrar despacio, después vibran rápido y ahí despega y se va»).
   o: {patas: 0..1 (cuánto camina), abre: 0..1 (los élitros abiertos), vibra: Hz de las alas, sube: 0..1 (despegada: más grande y con sombra)}. */
function dibujarVaquitaBicho(px, py, ang, rad, z, o){
  const t = rad * 0.19 * (1 + 0.18 * (o.sube || 0)), ahora = performance.now() / 1000, abre = o.abre || 0;
  ctx.save();
  ctx.globalAlpha = o.alfa === undefined ? 1 : Math.max(0, o.alfa);
  if(o.sube){ ctx.fillStyle = `rgba(0,0,0,${0.25 * o.sube})`; ctx.beginPath(); ctx.ellipse(px + t * 0.5 * o.sube, py + t * 0.9 * o.sube, t * 1.1, t * 0.8, ang, 0, Math.PI * 2); ctx.fill(); }   // la sombra en el piso
  ctx.translate(px, py); ctx.rotate(ang);
  // Las patitas (3 por lado), que se mueven alternadas mientras camina; con las alas abiertas, quietas y recogidas.
  const fp = o.patas ? ahora * 16 : 0;
  ctx.strokeStyle = '#140c0c'; ctx.lineWidth = Math.max(0.5 / z, t * 0.11); ctx.lineCap = 'round';
  if(!o.sube) [-0.45, 0.05, 0.5].forEach((bx, i) => [-1, 1].forEach(l => {
    const sw = Math.sin(fp + i * 2.1 + (l > 0 ? Math.PI : 0)) * 0.35 * (o.patas || 0);
    ctx.beginPath(); ctx.moveTo(bx * t, l * t * 0.55); ctx.lineTo((bx + 0.25 * Math.cos(sw * 2) + sw * 0.4) * t, l * t * 1.12); ctx.stroke();
  }));
  // Las alas de verdad (transparentes), debajo de los élitros: se ven al abrirlos y vibran.
  if(abre > 0){
    const vib = o.vibra ? Math.sin(ahora * 2 * Math.PI * o.vibra) : 0;
    ctx.fillStyle = `rgba(240,235,255,${0.35 * abre})`; ctx.strokeStyle = `rgba(255,255,255,${0.4 * abre})`; ctx.lineWidth = 0.6 / z;
    // (hacia afuera: la punta de atrás de cada ala se aleja del medio)
    [-1, 1].forEach(l => { ctx.save(); ctx.rotate(-l * (0.9 * abre + 0.22 * vib * abre)); ctx.beginPath(); ctx.ellipse(-t * 0.75, l * t * 0.15, t * 1.25 * abre, t * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); });
  }
  // Los élitros (el caparazón rojo con pintitas), en dos mitades que se abren hacia los costados desde adelante.
  [-1, 1].forEach(l => {
    ctx.save(); ctx.translate(t * 0.45, 0); ctx.rotate(-l * 0.55 * abre); ctx.translate(-t * 0.45, 0);   // (se abren hacia los costados, sin cruzarse)
    ctx.beginPath(); ctx.ellipse(-t * 0.05, 0, t, t * 0.82, 0, l > 0 ? 0 : Math.PI, l > 0 ? Math.PI : 2 * Math.PI); ctx.closePath();
    ctx.fillStyle = '#d8231b'; ctx.fill();
    ctx.strokeStyle = '#151010'; ctx.lineWidth = Math.max(0.5 / z, t * 0.07); ctx.stroke();
    ctx.fillStyle = '#151010';
    [[-0.5, 0.42], [0.15, 0.5], [-0.15, 0.18]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(a * t, l * b * t, t * 0.15, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  });
  // La cabecita negra con dos manchitas blancas.
  ctx.fillStyle = '#151010'; ctx.beginPath(); ctx.ellipse(t * 0.88, 0, t * 0.36, t * 0.46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3eee6'; [-1, 1].forEach(l => { ctx.beginPath(); ctx.arc(t * 0.98, l * t * 0.22, t * 0.09, 0, Math.PI * 2); ctx.fill(); });
  ctx.restore();
}
// Por dónde camina: por encima del token y alrededor, despacio, frenando cada tanto (el tiempo «se frena» cerca de cada entero de `fase`).
function vaquitaCamino(x, y, rad, u){
  const w = u * 0.22, fase = w - 0.85 * Math.sin(2 * Math.PI * w) / (2 * Math.PI);
  const a = fase * 2.3 + Math.sin(fase * 1.3) * 0.8, r = rad * (0.62 + 0.42 * Math.sin(fase * 1.7 + 1));
  return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9];
}
/* Mientras protege (dueño, 2026-12-02: «camina un poquito, frena, sacude las alas, camina un poco más… de vez en cuando muestra las alas sin volar»):
   en una de cada dos paradas abre un poco los élitros, sacude las alas ~1 s y los vuelve a cerrar. */
function vaquitaCaminando(x, y, rad, semilla){
  const u = performance.now() / 1000 + semilla * 3.7;
  const [px, py] = vaquitaCamino(x, y, rad, u), [ax, ay] = vaquitaCamino(x, y, rad, u - 0.35), [bx, by] = vaquitaCamino(x, y, rad, u + 0.35);
  const vel = Math.hypot(bx - ax, by - ay) / rad;
  const k = u * 0.22 + 0.12, f = k - Math.floor(k), sacude = f < 0.24 && Math.floor(k) % 2 === 0 ? Math.min(1, 1.6 * Math.sin(Math.PI * f / 0.24)) : 0;
  return {px, py, ang: Math.atan2(by - ay, bx - ax), patas: Math.min(1, vel * 4) * (sacude ? 0.2 : 1), abre: 0.85 * sacude, vibra: sacude ? 14 : 0};
}
const VAQUITA_ABRE_MS = 500, VAQUITA_LENTO_MS = 1500, VAQUITA_RAPIDO_MS = 2300;
// Dibuja la vaquita de un token (caminando, despegando o yéndose). → true si hay que seguir animando.
function vaquitaDibujarToken(id, est, x, y, rad, z){
  if(!est) return false;
  const tiene = vaquitaRevolotea(est), antes = vaquitaVista.get(id), clave = 'vaquita:' + id;
  if(antes && !tiene){ const c = vaquitaCaminando(x, y, rad, semillaDe(id)); vaquitaSalidas.set(id, {t0: performance.now(), px: c.px, py: c.py, ang: c.ang}); }
  vaquitaVista.set(id, tiene);
  if(tiene){
    bichoVuelos.delete(clave); vaquitaSalidas.delete(id);
    const c = vaquitaCaminando(x, y, rad, semillaDe(id));
    bichosPendientes.push(() => dibujarVaquitaBicho(c.px, c.py, c.ang, rad, z, {patas: c.patas, abre: c.abre, vibra: c.vibra}));
    return true;
  }
  const sal = vaquitaSalidas.get(id);
  if(sal){
    const ms = performance.now() - sal.t0;
    if(ms < VAQUITA_RAPIDO_MS){   // quieta: abre los élitros, las alas vibran despacio y después rápido
      const abre = Math.min(1, ms / VAQUITA_ABRE_MS), vibra = ms < VAQUITA_ABRE_MS ? 0 : ms < VAQUITA_LENTO_MS ? 3 : 22;
      const sube = ms > VAQUITA_LENTO_MS ? (ms - VAQUITA_LENTO_MS) / (VAQUITA_RAPIDO_MS - VAQUITA_LENTO_MS) * 0.6 : 0;
      bichosPendientes.push(() => dibujarVaquitaBicho(sal.px, sal.py, sal.ang, rad, z, {abre, vibra, sube}));
      return true;
    }
    vaquitaSalidas.delete(id);
    bichoVueloEmpezar(clave, sal.px, sal.py, rad, semillaDe(id));   // ¡despega!
  }
  return bichoVueloDibujar(clave, (camino, alfa) => {
    if(alfa <= 0) return;
    const [px, py] = camino(0), [qx, qy] = camino(0.06);
    dibujarVaquitaBicho(px, py, Math.atan2(py - qy, px - qx), rad, z, {abre: 1, vibra: 26, sube: 1, alfa});
  });
}
// 🦋 La Polilla: revoloteando, o yéndose por el borde cuando se usa (o se va al terminar el combate), con su estela de polvo y chispitas.
function polillaDibujarToken(id, est, x, y, rad, z){
  if(!est) return false;
  const tiene = polillaRevolotea(est), antes = polillaVista.get(id), clave = 'polilla:' + id;
  if(antes && !tiene){ const [px, py] = polillaPos(x, y, rad, performance.now() / 1000 + semillaDe(id)); bichoVueloEmpezar(clave, px, py, rad, semillaDe(id)); }
  polillaVista.set(id, tiene);
  if(tiene){
    bichoVuelos.delete(clave);
    const sem = semillaDe(id);
    bichosPendientes.push(() => {
      // ✨ mientras revolotea, también deja su polvito (dueño, 2026-12-02): más liviano que al irse (menos partículas, sin brillo)
      polvoDibujar(ms => polillaPos(x, y, rad, ms / 1000 + sem), performance.now(), 90, 900, -Infinity, Infinity, rad, z, true);
      dibujarPolillita(x, y, rad, z, sem);
    });
    return true;
  }
  return bichoVueloDibujar(clave, (camino, alfa, ms, v) => {
    polillaEstela(v, ms, rad, z);
    if(alfa > 0) dibujarPolillita(x, y, rad, z, semillaDe(id), camino, alfa);
  });
}
const polillaPos = (x, y, rad, u) => { const a = u * 1.7, r = rad * (1.08 + 0.16 * Math.sin(u * 2.3)); return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85 + Math.sin(u * 5.1) * rad * 0.06]; };
/* ✨ La estela de la Polilla cuando se va (dueño, 2026-12-02: «que detrás deje una pequeña estela de polvo y chispitas mágicas mientras vuela»): cada
   ~45 ms suelta una partícula donde está; la partícula se queda en el aire, cae un poquito, se corre hacia un costado y se apaga en ~1,2 s. Dos de
   cada tres son polvo celeste; la tercera, una chispita de cuatro puntas que titila. */
function polillaEstela(v, ms, rad, z){
  polvoDibujar(e => bichoVueloPos(v, e), Math.min(ms, v.dur + 1200), 45, 1200, 0, v.dur, rad, z, false);
}
// Las partículas: `posEn(ms)` = dónde estaba la polilla en ese momento; una cada `PASO` ms, que viven `VIDA` ms (entre `desde` y `hasta`). `liviano`: sin brillo.
function polvoDibujar(posEn, ahora, PASO, VIDA, desde, hasta, rad, z, liviano){
  ctx.save();
  for(let e = Math.max(desde, Math.ceil((ahora - VIDA) / PASO) * PASO); e <= Math.min(ahora, hasta); e += PASO){
    const k = Math.round(e / PASO), edad = (ahora - e) / VIDA, h = Math.sin(k * 12.9898) * 43758.5453, rnd = h - Math.floor(h), rnd2 = (h * 7.13) - Math.floor(h * 7.13);
    const [ex, ey] = posEn(e);
    const px = ex + (rnd - 0.5) * rad * 0.5 * edad, py = ey + (rnd2 - 0.3) * rad * 0.35 * edad + edad * edad * rad * 0.35;
    const alfa = (1 - edad) * (1 - edad);
    if(k % 3 === 0){   // chispita
      const tw = 0.55 + 0.45 * Math.sin(performance.now() / 70 + k), r = rad * 0.075 * (1 - edad * 0.5) * tw;
      ctx.fillStyle = `rgba(255,248,215,${alfa})`; if(!liviano){ ctx.shadowColor = 'rgba(190,225,255,.95)'; ctx.shadowBlur = 8 / z; }
      ctx.beginPath();
      for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4, rr = i % 2 ? r * 0.28 : r; ctx.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    }else{   // polvito
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(175,215,255,${alfa * 0.7})`;
      ctx.beginPath(); ctx.arc(px, py, rad * (0.018 + 0.02 * rnd) + 0.4 / z, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
function dibujarPolillita(x, y, rad, z, semilla, camino, alfaVuelo){
  const s = performance.now() / 1000 + semilla;
  const pos = camino || (k => polillaPos(x, y, rad, s - k));
  ctx.save();
  if(camino) ctx.globalAlpha = Math.max(0, alfaVuelo);
  for(let i = 3; i >= 1; i--){   // la estela
    const [px, py] = pos(i * 0.09);
    ctx.beginPath(); ctx.arc(px, py, rad * 0.03 * (4 - i) / 3 + 0.6 / z, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(150,210,255,${0.12 * (4 - i)})`; ctx.fill();
  }
  const [px, py] = pos(0), [qx, qy] = pos(0.02), aleteo = 0.25 + 0.75 * Math.abs(Math.sin(s * 16)), ala = rad * 0.17;
  ctx.translate(px, py); ctx.rotate(Math.atan2(py - qy, px - qx));
  ctx.shadowColor = 'rgba(110,190,255,1)'; ctx.shadowBlur = 16 / z;
  ctx.fillStyle = 'rgba(170,220,255,.9)';
  [-1, 1].forEach(lado => { ctx.beginPath(); ctx.ellipse(0, lado * ala * 0.55 * aleteo, ala * 0.55, ala * 0.5 * aleteo + 0.3 / z, 0, 0, Math.PI * 2); ctx.fill(); });
  ctx.fillStyle = 'rgba(230,245,255,.95)';
  ctx.beginPath(); ctx.ellipse(0, 0, ala * 0.45, ala * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// 🌫 La niebla de una varita (2026-10-05): un velo con volutas que se mueven, encima de los tokens; los Marcados de adentro brillan por encima.
// Devuelve true si hay que seguir animando.
function dibujarNieblaVarita(z){
  const nb = nieblaSet();
  if(!nb.size) return false;
  const s = performance.now() / 1000;
  // ☁ La niebla recién puesta se expande desde el centro, como las demás nubes (2026-11-09, js/112): sus casillas salen del dibujo quieto hasta
  // que termina (si otra niebla ya las tapaba, quedan tapadas).
  let fija = nb, crece = [];
  if(typeof zonaDueloExpandiendo === 'function'){
    elementos.forEach(el => { if(el.niebla){ const k = zonaDueloExpandiendo(el); if(k !== null) crece.push({el, k, celdas: celdasDeElemento(el)}); } });
    if(crece.length){
      const quietas = new Set();
      elementos.forEach(el => { if(el.niebla && !crece.some(c => c.el === el)) celdasDeElemento(el).forEach(c => quietas.add(nbPack(c.col, c.fila))); });
      fija = quietas;
    }
  }
  // 🌑 La neblina oscura (las Sombras del elemental siniestro, js/171, 2026-12-15): la misma niebla, en negro violáceo. Una casilla con las dos, clara.
  const esOscura = el => typeof NIEBLA_OSCURA_COLOR !== 'undefined' && String(el.color || '').toLowerCase() === NIEBLA_OSCURA_COLOR.toLowerCase();
  const claras = new Set();
  elementos.forEach(el => { if(el.niebla && !esOscura(el)) celdasDeElemento(el).forEach(c => claras.add(nbPack(c.col, c.fila))); });
  const NUBE_OSCURA = 'rgba(30,22,44,.82)';
  ctx.save();
  crece.forEach(c => zonaDueloExpansionDibujar(c.el, c.celdas, esOscura(c.el) ? NUBE_OSCURA : NUBE_GRIS, z, c.k, {gris: true}));
  [[[...fija].filter(k => claras.has(k)), NUBE_GRIS, 'rgba(200,205,216,.62)', '236,239,246'], [[...fija].filter(k => !claras.has(k)), NUBE_OSCURA, NUBE_OSCURA, '70,52,96']].forEach(([ks, nube, plano, voluta]) => {
    if(!ks.length) return;
    if(typeof nubeDibujar === 'function') nubeDibujar(ks.map(nbUnpack), nube, z, {guardada: true});   // ☁ con el borde desparejo y borroso (js/50, 2026-10-17)
    else{
      ctx.beginPath();
      ks.forEach(k => { const c = nbUnpack(k), h = hexCentro(c.col, c.fila); trazarHex(h.x, h.y); });
      ctx.fillStyle = plano; ctx.fill();
    }
    ks.forEach(k => {
      const c = nbUnpack(k), h = hexCentro(c.col, c.fila), f = (Math.sin(s * 0.7 + c.col * 1.3 + c.fila * 0.7) + 1) / 2;
      ctx.beginPath();
      ctx.arc(h.x + Math.cos(s * 0.5 + c.fila) * HEX * 0.25, h.y + Math.sin(s * 0.4 + c.col) * HEX * 0.2, HEX * (0.45 + 0.2 * f), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${voluta},${0.16 + 0.14 * f})`; ctx.fill();
    });
  });
  ctx.restore();
  (disposicion || []).forEach(d => {
    const t = tokens.get(d.id);
    if(!t || !marcado(t) || !nb.has(nbPack(t.col, t.fila))) return;
    const v = visibles.get(d.id) || d;
    brilloMarca(v.x, v.y, d.radio, z);
  });
  return true;
}
function trazarHex(cx, cy){
  ctx.moveTo(cx + ESQUINAS[0][0], cy + ESQUINAS[0][1]);
  for(let i = 1; i < 6; i++) ctx.lineTo(cx + ESQUINAS[i][0], cy + ESQUINAS[i][1]);
  ctx.closePath();
}

// Vértices de un hexágono centrado en (cx,cy) con radio r (para los tokens,
// que pueden ser más chicos que una casilla cuando comparten lugar).
function verticesHex(cx, cy, r){
  const k = r / HEX;
  return ESQUINAS.map(([ex, ey]) => [cx + ex * k, cy + ey * k]);
}
function trazarPuntos(pts){
  ctx.beginPath();
  pts.forEach(([px, py], i) => { if(i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
  ctx.closePath();
}

// 👁 Lo que el GM ve solo por «Revelar lo oculto» (2026-11-24): contorno rojo punteado y un 👁 en un circulito (la trampa de un jugador).
function ojoMarcaCeldas(celdas, p, z, borde){
  ctx.save();
  borde(celdas);
  ctx.setLineDash([7 / z, 5 / z]); ctx.strokeStyle = 'rgba(232,90,80,1)'; ctx.lineWidth = 3 / z; ctx.stroke(); ctx.setLineDash([]);
  const r = Math.max(6 / z, HEX * 0.22), mx = p.x - HEX * 0.42, my = p.y - HEX * 0.42;
  ctx.beginPath(); ctx.arc(mx, my, r, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(142,35,35,.95)'; ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  ctx.font = `${r * 1.35}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  ctx.fillText('👁', mx, my + r * 0.08);
  ctx.restore();
}

// Dónde va cada token: si varios comparten casilla, se acomodan en ronda.
function calcularDisposicion(){
  // Tokens ocultos (solo el GM los prepara y los muestra cuando corresponde):
  // a los jugadores ni se les dibujan ni se pueden tocar.
  const orden = [...tokens.entries()]
    // 🕳 bajo tierra: los demás jugadores ven solo el pozo (js/46); su dueño (o quien lo maneja) lo ve transparente y lo puede mover por abajo
    // (2026-10-28, probando Excavar de jugador: no lo veía ni lo podía agarrar).
    .filter(([, t]) => (soyGM || !t.oculto) && (soyGM || !t.bajoTierra || puedoMover(t)) && tokenVisiblePorNiebla(t))
    .map(([id, t]) => ({id, t}))
    .sort((a, b) => (a.t.creadoMs - b.t.creadoMs) || (a.id < b.id ? -1 : 1));
  if(typeof reveladoFxRevisar === 'function') reveladoFxRevisar(orden.map(o => o.id));   // 🥷 quien se acaba de revelar en esta pantalla (js/145)
  const grupos = new Map();
  orden.forEach(o => {
    if(arrastre && arrastre.id === o.id) return;
    if(rutaPendiente && rutaPendiente.id === o.id) return;
    const k = o.t.col + ',' + o.t.fila;
    if(!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(o);
  });
  const res = [];
  grupos.forEach(grupo => {
    const n = grupo.length;
    grupo.forEach((o, i) => {
      const c = hexCentro(o.t.col, o.t.fila);
      if(n === 1){ res.push({id: o.id, x: c.x, y: c.y, radio: HEX * 0.68, solo: true}); return; }
      const ang = -Math.PI / 2 + i * 2 * Math.PI / n;
      const d = HEX * (n > 4 ? 0.45 : 0.38);
      res.push({id: o.id, x: c.x + d * Math.cos(ang), y: c.y + d * Math.sin(ang), radio: HEX * (n > 4 ? 0.3 : 0.42)});
    });
  });
  // 🚶 (dueño, 2026-12-06, js/157) Con un recorrido, el token se queda en su casilla mientras se arrastra (al mouse lo sigue una sombra) y camina al soltar.
  if(arrastre && tokens.has(arrastre.id)){
    const quieto = typeof caminataSombra === 'function' && !arrastre.libre && !mapaMenosAnim() && arrastre.ruta && arrastre.ruta.length;
    const c0 = quieto ? hexCentro(arrastre.ruta[0].col, arrastre.ruta[0].fila) : null;
    res.push({id: arrastre.id, x: quieto ? c0.x : arrastre.x, y: quieto ? c0.y : arrastre.y, radio: HEX * 0.68, solo: true, arrastrado: true});
  }
  // Esperando confirmación: el token queda en el destino de la ruta (🚶 si camina, en su casilla hasta que se confirma).
  if(rutaPendiente && tokens.has(rutaPendiente.id)){
    const fin = typeof caminataSombra === 'function' && !mapaMenosAnim() ? rutaPendiente.celdas[0] : rutaPendiente.celdas[rutaPendiente.celdas.length - 1];
    const c = hexCentro(fin.col, fin.fila);
    res.push({id: rutaPendiente.id, x: c.x, y: c.y, radio: HEX * 0.68, solo: true});
  }
  // 🪝 Arrastrar (js/96): mientras la cadena lo trae, el token arrastrado se dibuja donde va la animación, no en su casilla nueva.
  // 🔄 Cambiar de lugar (js/107): mientras se cruzan, cada uno se dibuja sobre su arco.
  if(typeof cambioFxPosToken === 'function') res.forEach(d => {
    const p = cambioFxPosToken(d.id);
    if(p){ d.x = p.x; d.y = p.y; d.radio = HEX * 0.68; d.solo = true; }
  });
  // 🚶 Caminando su recorrido (js/157).
  if(typeof caminataPosToken === 'function') res.forEach(d => {
    const p = caminataPosToken(d.id);
    if(p){ d.x = p.x; d.y = p.y; d.radio = HEX * 0.68; d.solo = true; d.gancho = true; }
  });
  if(typeof ganchoFxPosToken === 'function') res.forEach(d => {
    const p = ganchoFxPosToken(d.id);
    if(p){ d.x = p.x; d.y = p.y; d.radio = HEX * 0.68; d.solo = true; d.gancho = true; }
  });
  // 📺 El Parpadeo (js/111): mientras se apaga y se prende, el token se dibuja en la casilla que toca, aplastado como un televisor viejo.
  if(typeof blinkTvPosToken === 'function') res.forEach(d => {
    const p = blinkTvPosToken(d.id);
    if(p){ d.x = p.x; d.y = p.y; d.radio = HEX * 0.68; d.solo = true; d.gancho = true; d.tv = {sx: p.sx, sy: p.sy}; }
  });
  // ✨ Las animaciones de resurrección (js/125): el Revive hace latir al token y el Pacto lo levanta un poco.
  if(typeof resuFxPosToken === 'function') res.forEach(d => {
    const p = resuFxPosToken(d.id);
    if(p){ d.y += p.dy; d.gancho = true; d.tv = {sx: p.s, sy: p.s}; }
  });
  // ⚔ El ataque común (js/159): el que esquiva se bambolea al costado y el que recibe el golpe se sacude.
  if(typeof ataqueFxPosToken === 'function') res.forEach(d => {
    const p = ataqueFxPosToken(d.id);
    if(p){ d.x += p.dx; d.y += p.dy; d.gancho = true; }
  });
  return res;
}

// Devuelve true si todavía hay algo animándose.
function dibujar(){
  revelarActualizar();
  nieblaActualizar();
  sigiloRevisar();
  sigiloFantasmasActualizar();
  /* 👁 Ver como jugador (2026-10-14, dueño: «como GM tengo la opción de ver como creep pero no de ver como jugador»): el GM dibuja el lienzo
     como lo dibuja un jugador — sin tokens ocultos ni en sigilo ajeno, sin trampas ocultas ni lo invisible, con la niebla de los jugadores y
     el pozo en vez del que está bajo tierra. Solo cambia el dibujo: lo de arriba (niebla, sigilo) y todo lo que escribe sigue como GM. */
  const gm = soyGM, como = gm && nieblaComoJugador;
  if(como) soyGM = false;
  try{ return dibujarLienzo(); } finally { if(como) soyGM = gm; }
}
let superficiesAnimando = false;   // 🧊 el brillo del hielo (js/50) pide seguir dibujando
function dibujarLienzo(){
  superficiesAnimando = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0F0C0E';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  const z = vista.zoom;
  ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * vista.x, dpr * vista.y);
  elemBotonesPend = null;

  // Imagen de fondo (la pone el GM), debajo de la grilla.
  const imgFondo = fondo ? imagenLista(fondo.dato) : null;
  if(imgFondo){
    const alto = fondo.ancho * imgFondo.naturalHeight / imgFondo.naturalWidth;
    ctx.drawImage(imgFondo, fondo.x, fondo.y, fondo.ancho, alto);
  }

  // Grilla: solo las casillas que se ven.
  const a = pantallaAMundo(0, 0), b = pantallaAMundo(anchoPx, altoPx);
  const filaMin = Math.floor(a.y / (SQ3 * HEX)) - 1, filaMax = Math.ceil(b.y / (SQ3 * HEX)) + 1;
  const colMin = Math.floor(a.x / (1.5 * HEX)) - 1, colMax = Math.ceil(b.x / (1.5 * HEX)) + 1;
  ctx.beginPath();
  const sinGrilla = colisionInfo().set;   // adentro de la Colisión no se dibujan las líneas de la grilla
  for(let f = filaMin; f <= filaMax; f++){
    for(let c = colMin; c <= colMax; c++){
      if(sinGrilla.size && sinGrilla.has(c + ',' + f)) continue;
      if(typeof celdaEnFiguraSolida === 'function' && celdaEnFiguraSolida(c, f)) continue;   // ⭕ adentro de una figura sólida (js/34)
      const p = hexCentro(c, f);
      trazarHex(p.x, p.y);
    }
  }
  if(!imgFondo){
    ctx.fillStyle = '#17121A';
    ctx.fill();
  }
  ctx.strokeStyle = imgFondo ? 'rgba(15,12,14,.45)' : 'rgba(201,133,69,.28)';
  ctx.lineWidth = 1 / z;
  ctx.stroke();

  // Casilla de origen marcada apenas, como referencia.
  ctx.beginPath(); trazarHex(0, 0);
  ctx.strokeStyle = 'rgba(224,164,88,.45)'; ctx.lineWidth = 2 / z; ctx.stroke();

  // Elementos de terreno/formas: van pegados al piso, debajo de los tokens.
  const trazarCeldas = (celdas) => {
    ctx.beginPath();
    celdas.forEach(c => { const h = hexCentro(c.col, c.fila); trazarHex(h.x, h.y); });
  };
  const bordeCeldas = (celdas) => {
    const set = new Set(celdas.map(c => c.col + ',' + c.fila));
    ctx.beginPath();
    celdas.forEach(c => {
      const cubo = hexACubo(c);
      const h = hexCentro(c.col, c.fila);
      VECINO_LADO.forEach(([vq, vr], i) => {
        const nq = cubo.q + vq, nr = cubo.r + vr;
        if(set.has(cuboACol(nq, nr) + ',' + cuboAFila(nq, nr))) return;
        const a = ESQUINAS[i], b = ESQUINAS[(i + 1) % 6];
        ctx.moveTo(h.x + a[0], h.y + a[1]);
        ctx.lineTo(h.x + b[0], h.y + b[1]);
      });
    });
  };
  // El borrador (lo que se está dibujando o esperando consolidarse) se
  // pinta como un elemento de verdad, con el color, la opacidad, la imagen y
  // el resto de lo que se eligió en el panel, para ver cómo va a quedar.
  const listaElementos = [...elementos.entries()];
  const origenBorrador = dibujandoElemento || borradorElemento;
  if(origenBorrador && dibujaElemento() && fbUsuario){
    listaElementos.push([ID_BORRADOR, {
      tipo: origenBorrador.tipo, origen: origenBorrador.origen, celdas: [...origenBorrador.celdas.values()], rotacion: 0,
      color: elemColor, alfa: elemAlfa, solido: elemSolido, invisible: !!(soyGM && elemInvisible), verEntero: !!(elemSolido && elemVerEntero),
      trampa: elemTrampa, trampaNombre: elemTrampaNombre, trampaDetalle: elemTrampaDetalle, disparada: false,
      imagen: elemImagen, imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true, duenoUid: fbUsuario.uid,
    }]);
  }
  if(typeof elemSeVanLista === 'function') elemSeVanLista().forEach(x => listaElementos.push(x));   // 🧱🪤🌀 las formas, trampas y portales que se van (js/149)
  // Colisión: un solo contorno alrededor de todas las casillas pegadas (fusionadas), visible para todos.
  const colI = colisionInfo();
  if(colI.celdas.length){
    trazarCeldas(colI.celdas);
    ctx.fillStyle = 'rgba(216,82,75,.10)'; ctx.fill();
    bordeCeldas(colI.celdas);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(15,8,10,.6)'; ctx.lineWidth = 6 / z; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,92,72,.95)'; ctx.lineWidth = 3 / z; ctx.stroke();
  }
  // Lo que el GM está pintando (o borrando) ahora mismo con la Colisión.
  if(pintandoColision && pintandoColision.celdas.size){
    const lista = [...pintandoColision.celdas.values()];
    trazarCeldas(lista);
    ctx.fillStyle = pintandoColision.borrar ? 'rgba(237,227,210,.35)' : 'rgba(255,92,72,.35)'; ctx.fill();
    ctx.strokeStyle = pintandoColision.borrar ? 'rgba(237,227,210,.95)' : 'rgba(255,92,72,1)'; ctx.lineWidth = 2 / z; ctx.stroke();
  }
  const relojes = [];   // ⏳ los elementos con turnos que se ven (relojesDibujar)
  listaElementos.forEach(([id, el]) => {
    if(!puedeVerElemento(el)) return;  // invisible: solo el GM y su creador
    if(el.arma){ if(typeof armaDibujar === 'function') armaDibujar(el, z, id === elementoSeleccionado); return; }
    if(el.armaItem && typeof teleObjDe === 'function' && teleObjDe(el)) return;   // 🔮 un objeto agarrado con Telekinesis: no es una casilla (el halo va en js/147)   // 🗡 el arma en el piso: solo su ficha redonda (js/27)
    const sv = id[0] === '~' && typeof elemSeVaEmpezar === 'function' ? elemSeVaEmpezar(id, z) : null;   // 🧱🪤🌀 un fantasma que se va (js/149)
    if(sv === false) return;
    const celdas = celdasDeElemento(el);
    const esImgLibre = typeof imgLibreDe === 'function' && !!imgLibreDe(el);   // 🖼 una imagen suelta, entera (js/172): su dibujo propio, con la manija, el 📌 y el ⚙ de siempre
    if(esImgLibre) imgLibreDibujar(el, z, id === elementoSeleccionado || (arrastreElemento && arrastreElemento.id === id), celdas);
    if(el.acelerador && typeof aceleradorDibujar === 'function') aceleradorDibujar(el, z);   // ⏩ un círculo con flechitas, no la casilla (js/40)
    if(el.townPortal && typeof townPortalDibujar === 'function') townPortalDibujar(el, z);   // 🌀 la espiral azul que gira (js/84)
    const esColision = !!el.colision || !!el.acelerador || !!el.townPortal;   // su relleno y su contorno ya se dibujaron arriba, todos juntos (el Acelerador, en js/40)
    if(!esColision && !esImgLibre){
    const img = el.imagen ? imagenLista(el.imagen) : null;
    let sup = !img ? (typeof zonaCuraDe === 'function' && zonaCuraDe(el) ? curaDibujarZona(el, celdas, z) : typeof superficieDibujar === 'function' ? superficieDibujar(el, celdas, z) : null) : null;   // ✨ la zona de curación (js/70), como una superficie
    if(img){
      ctx.save();
      trazarCeldas(celdas); ctx.clip();
      // La imagen vive en el marco sin rotar y gira junto con el elemento
      // alrededor de su casilla origen.
      const co = hexCentro(el.origen.col, el.origen.fila);
      ctx.translate(co.x, co.y); ctx.rotate((el.rotacion || 0) * Math.PI / 180); ctx.translate(-co.x, -co.y);
      const caja = cajaCeldas(celdasDeElemento(el, true));
      const escala = Math.max(caja.w / img.naturalWidth, caja.h / img.naturalHeight) * (el.imgZoom || 1);
      const iw = img.naturalWidth * escala, ih = img.naturalHeight * escala;
      const cx = caja.minX + caja.w / 2 + (el.imgDX || 0), cy = caja.minY + caja.h / 2 + (el.imgDY || 0);
      ctx.globalAlpha = el.invisible ? el.alfa / 100 * 0.35 : el.alfa / 100;
      ctx.drawImage(img, cx - iw / 2, cy - ih / 2, iw, ih);
      ctx.restore();
    }else if(sup){
      if(sup.anima) superficiesAnimando = true;   // 🧊 hielo / 💧 agua: su propio dibujo (js/50)
    }else{
      const conContorno = typeof zonaConContorno === 'function' && zonaConContorno(el) && id !== ID_BORRADOR;
      // ✨ (2026-12-04) Una zona común recién creada se enciende desde el centro, de a un anillo de casillas (js/50).
      const ap = el.zona && !el.trampa && id !== ID_BORRADOR && typeof zonaApareceK === 'function' ? zonaApareceK(el, celdas) : null;
      if(ap) zonaApareceCorre(ap, celdas, false);
      trazarCeldas(celdas);
      // 🔥☁ (2026-11-28, dueño: «subirle el brillo y ponerle una línea/contorno») Una zona persistente común (no una forma libre ni una trampa)
      // se rellena un poco más fuerte y lleva el contorno de toda la zona (zonaContorno, js/50), del color de la zona y más claro.
      ctx.fillStyle = colorConAlfa(el.color, (el.invisible ? el.alfa / 100 * 0.35 : el.alfa / 100 * (conContorno ? 0.85 : 0.7)));
      ctx.fill();
      if(conContorno){ zonaContorno(celdas, z, el.color); sup = {sinBorde: true}; }
      if(ap){ ctx.restore(); zonaApareceEnciende(ap, celdas, el.color); superficiesAnimando = true; sup = {sinBorde: true}; }
    }
    if(!(sup && sup.sinBorde)){   // el charco no lleva el borde de los hexágonos
    bordeCeldas(celdas);
    if(el.invisible){
      // Solo GM y creador: contorno punteado violeta, para no confundirlo
      // con un sólido que también ven los jugadores.
      ctx.setLineDash([10 / z, 6 / z]);
      ctx.strokeStyle = 'rgba(175,130,235,1)';
      ctx.lineWidth = 4 / z;
      ctx.stroke();
      ctx.setLineDash([]);
    }else if(el.alfa === 0 && !el.solido && !puedeManipularElemento(el)){
      // Transparencia 0: el resto no ve nada, ni el contorno.
    }else if(el.alfa === 0 && !el.solido){
      // Transparencia 0: el GM y el creador siguen viendo el contorno.
      ctx.setLineDash([10 / z, 6 / z]);
      ctx.strokeStyle = colorConAlfa(el.color, 1);
      ctx.lineWidth = 4 / z;
      ctx.stroke();
      ctx.setLineDash([]);
    }else if(el.solido){
      // Sólido visible: borde de advertencia fijo, para que se note que
      // bloquea el paso más allá del color elegido.
      ctx.strokeStyle = 'rgba(216,82,75,.85)';
      ctx.lineWidth = 3 / z;
      ctx.stroke();
    }else{
      ctx.strokeStyle = colorConAlfa(el.color, Math.min(1, el.alfa / 100 + 0.25));
      ctx.lineWidth = 2 / z;
      ctx.stroke();
    }
    }   // fin del borde (no en el charco)
    if(el.trampa && !el.zona){   // la que ya quedó como efecto persistente se dibuja como zona
      // Trampa: armada = la ve su equipo (2026-10-04, dueño): DORADO donde se pisa (la superficie de disparo) y CELESTE hasta donde llega el
      // efecto si es más grande (una flor alrededor); disparada = roja con ✖ (la ven todos) hasta el próximo Mantenimiento.
      const disp = !!el.disparada;
      if(!disp){
        const ef = trampaEfectoDe(el);
        if(ef && ef.area === 'flor'){
          const ya = new Set(celdas.map(c => nbPack(c.col, c.fila))), extra = [];
          (ef.centro === 'trampa' ? [trampaCentro(el)] : celdas).forEach(c => { const c0 = hexACubo(c);
            for(let dq = -ef.radio; dq <= ef.radio; dq++) for(let dr = -ef.radio; dr <= ef.radio; dr++){
              if(Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) > ef.radio) continue;
              const x = {col: cuboACol(c0.q + dq, c0.r + dr), fila: cuboAFila(c0.q + dq, c0.r + dr)}, k = nbPack(x.col, x.fila);
              if(!ya.has(k)){ ya.add(k); extra.push(x); }
            } });
          if(extra.length){
            trazarCeldas(extra); ctx.fillStyle = 'rgba(80,200,255,.16)'; ctx.fill();
            bordeCeldas(extra); ctx.setLineDash([6 / z, 5 / z]); ctx.strokeStyle = 'rgba(80,200,255,.95)'; ctx.lineWidth = 2.5 / z; ctx.stroke(); ctx.setLineDash([]);
          }
        }
      }
      trazarCeldas(celdas);
      ctx.fillStyle = disp ? 'rgba(216,82,75,.28)' : 'rgba(255,196,50,.34)'; ctx.fill();
      bordeCeldas(celdas);
      ctx.setLineDash(disp ? [8 / z, 5 / z] : []);
      ctx.strokeStyle = disp ? 'rgba(232,90,80,1)' : 'rgba(255,200,60,1)';
      ctx.lineWidth = 3.5 / z; ctx.stroke();
      ctx.setLineDash([]);
      // Su ficha redonda con un cepo (dueño, 2026-10-08), como el arma en el piso: la ve quien ve la trampa.
      const cT = typeof trampaCentro === 'function' ? trampaCentro(el) : celdas[0];
      trampaFichaDibujar(hexCentro(cT.col, cT.fila), z, disp);
      if(typeof elementoReveladoPorOjo === 'function' && elementoReveladoPorOjo(el)) ojoMarcaCeldas(celdas, hexCentro(cT.col, cT.fila), z, bordeCeldas);   // 👁 la ve solo por Revelar lo oculto
      // 🎯 Se dispara solo en el centro (2026-11-10): esa casilla con un borde dorado punteado, para quien ve la trampa sin disparar.
      if(!disp && celdas.length > 1 && typeof trampaDisparoCentro === 'function' && trampaDisparoCentro(el)){
        trazarCeldas([cT]); ctx.setLineDash([7 / z, 5 / z]); ctx.strokeStyle = 'rgba(255,210,90,.95)'; ctx.lineWidth = 3 / z; ctx.stroke(); ctx.setLineDash([]);
      }
      if(!disp && celdas.length > 1 && typeof trampaMarcasDibujar === 'function') trampaMarcasDibujar(el, celdas, z);   // ✍ las que la disparan / las del efecto (js/173)
      if(typeof atrapaDibujarSuelo === 'function' && atrapaDibujarSuelo(el, celdas, z)) superficiesAnimando = true;   // 🕸 la telaraña o la red, encima de la ficha: se lee qué trampa es (js/68)
      if(typeof cordonDibujarSuelo === 'function' && cordonDibujarSuelo(el, celdas, z, bordeCeldas)) superficiesAnimando = true;   // 🪢 el Cordón oculto (js/79)
      const dst = destinoParsear(el.trampaDestino) || portalFijoDe(el);   // también el portal de la Varita del portal
      if(dst){   // trampa de teleport: se marca el destino (lo ve quien ve la trampa)
        const pD = hexCentro(dst.col, dst.fila);
        ctx.save();
        ctx.setLineDash([6 / z, 4 / z]); ctx.strokeStyle = 'rgba(186,140,255,.95)'; ctx.lineWidth = 3 / z;
        ctx.beginPath(); ctx.arc(pD.x, pD.y, HEX * 0.7, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${20 / z}px system-ui, sans-serif`; ctx.fillStyle = '#C9A3FF';
        ctx.fillText('🌀', pD.x, pD.y);
        ctx.restore();
      }
    }
    if(el.fuego && celdas.length){
      // Terreno incendiado: llamitas en las casillas y el daño en el medio.
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `${Math.max(10, 16 / z)}px system-ui, sans-serif`;
      if(!(sup && sup.fuego)) celdas.slice(0, 60).forEach(c => { const p = hexCentro(c.col, c.fila); ctx.fillText('🔥', p.x, p.y); });   // con la textura de fuego (js/50), sin las llamitas
      const cm = celdas[Math.floor(celdas.length / 2)], pm = hexCentro(cm.col, cm.fila);
      ctx.font = `700 ${11 / z}px "Space Mono", monospace`;
      const txt = `${num(el.fuegoDano) || 5}`, w = ctx.measureText(txt).width + 8 / z, h = 15 / z;
      ctx.fillStyle = 'rgba(15,12,14,.85)'; ctx.fillRect(pm.x - w / 2, pm.y + 10 / z, w, h);
      ctx.fillStyle = '#FFB070'; ctx.fillText(txt, pm.x, pm.y + 10 / z + h / 2);
      ctx.restore();
    }
    if(el.portal){
      // Portal: anillo morado con remolino en su casilla (lo ven todos).
      const cP = celdas[0], pP = hexCentro(cP.col, cP.fila);
      ctx.save();
      ctx.strokeStyle = 'rgba(186,140,255,.95)'; ctx.lineWidth = 4 / z; ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(pP.x, pP.y, HEX * 0.62, 0, Math.PI * 2); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${22 / z}px system-ui, sans-serif`; ctx.fillStyle = '#C9A3FF';
      ctx.fillText('🌀', pP.x, pP.y);
      ctx.restore();
    }
    }   // fin de lo que no es Colisión
    if(sv){ elemSeVaTerminar(sv, z); return; }
    // ⏳ El relojito con los turnos que le quedan (2026-11-28): se junta acá —así vale lo de arriba: solo lo que esta pantalla ve— y se dibuja
    // después de los tokens y las nubes (relojesDibujar), sobre un vértice de la zona sin token (P384).
    // Sin contador, «⏳ –» solo para quien lo puede configurar (el GM y quien lo puso; 2026-11-28): tocándolo se le pone. (🦟 La de la Nube de
    // mosquitos, sin reloj: dura lo que dure la Nube, js/152.)
    if(id !== ID_BORRADOR && mantenimientoNumero !== null && celdas.length && !(typeof mosqRefDe === 'function' && el.zona && mosqRefDe(el)) && (el.venceMant !== null && el.venceMant !== undefined || (ZonaDetalle.relojSinPuede(el) && puedeManipularElemento(el)))) relojes.push([id, el, celdas]);
    if(id === ID_BORRADOR){
      // Todavía no está creado: contorno blanco punteado.
      ctx.setLineDash([6 / z, 5 / z]);
      ctx.strokeStyle = 'rgba(237,227,210,.9)';
      ctx.lineWidth = 1.5 / z;
      bordeCeldas(celdas); ctx.stroke();
      ctx.setLineDash([]);
    }
    if(id === elementoSeleccionado){
      if(!esImgLibre){
      ctx.setLineDash([6 / z, 5 / z]);
      ctx.strokeStyle = 'rgba(237,227,210,.85)';
      ctx.lineWidth = 1.5 / z;
      bordeCeldas(celdas); ctx.stroke();
      ctx.setLineDash([]);
      }
      // ⚙📌↻ Los botones de la forma seleccionada se dibujan después de los tokens (2026-12-18, dueño: «el botón del engranaje lo tapa el token»).
      if(puedeManipularElemento(el)) elemBotonesPend = () => {
        const c = esImgLibre ? imgLibreCentro(el) : hexCentro(el.origen.col, el.origen.fila);
        if(!el.fijado){
          const h = elementoManijaMundo(el);
          ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(h.x, h.y);
          ctx.strokeStyle = 'rgba(79,168,224,.7)'; ctx.lineWidth = 1.5 / z; ctx.stroke();
          elemBotonHalo(h.x, h.y, z, 9);
          ctx.beginPath(); ctx.arc(h.x, h.y, 9 / z, 0, 2 * Math.PI);
          ctx.fillStyle = '#4FA8E0'; ctx.fill();
          ctx.strokeStyle = 'rgba(15,12,14,.6)'; ctx.lineWidth = 2 / z; ctx.stroke();
          // La flecha circular ↻: que se note que es para girar.
          ctx.save();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = `bold ${13 / z}px "Space Grotesk", system-ui, sans-serif`;
          ctx.fillStyle = '#fff';
          ctx.fillText('↻', h.x, h.y + 0.5 / z);
          ctx.restore();
        }
        // Botón de pinear/despinear: rojo y candado cerrado si ya está
        // pineado (clic para soltarlo), celeste con 📌 si no (clic para
        // fijarlo — pineado, se comporta como el terreno de abajo).
        const p = elementoPinMundo(el);
        elemBotonHalo(p.x, p.y, z, 9);
        ctx.beginPath(); ctx.arc(p.x, p.y, 9 / z, 0, 2 * Math.PI);
        ctx.fillStyle = el.fijado ? '#D8524B' : '#4FA8E0';
        ctx.fill();
        ctx.strokeStyle = 'rgba(15,12,14,.6)'; ctx.lineWidth = 2 / z; ctx.stroke();
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `${11 / z}px "Space Grotesk", system-ui, sans-serif`;
        ctx.fillStyle = '#fff';
        ctx.fillText(el.fijado ? '🔓' : '📌', p.x, p.y + 0.5 / z);
        ctx.restore();
        // Botón de editar: color, transparencia, imagen y su acomodo.
        const g = elementoGearMundo(el);
        elemBotonHalo(g.x, g.y, z, 9);
        ctx.beginPath(); ctx.arc(g.x, g.y, 9 / z, 0, 2 * Math.PI);
        ctx.fillStyle = '#9A867E'; ctx.fill();
        ctx.strokeStyle = 'rgba(15,12,14,.6)'; ctx.lineWidth = 2 / z; ctx.stroke();
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `${11 / z}px "Space Grotesk", system-ui, sans-serif`;
        ctx.fillStyle = '#fff';
        ctx.fillText('⚙️', g.x, g.y + 0.5 / z);
        ctx.restore();
        // 🔁 Una trampa disparada: el botón de rearmarla (js/07 trampaRearmar), más grande y naranja para que se note.
        if(typeof trampaRearmable === 'function' && trampaRearmable(el)){
          const q = elementoRearmarMundo(el);
          elemBotonHalo(q.x, q.y, z, 12);
          ctx.beginPath(); ctx.arc(q.x, q.y, 12 / z, 0, 2 * Math.PI);
          ctx.fillStyle = '#E08A2E'; ctx.fill();
          ctx.strokeStyle = 'rgba(15,12,14,.7)'; ctx.lineWidth = 2 / z; ctx.stroke();
          ctx.save();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = `${14 / z}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif`;
          ctx.fillStyle = '#fff';
          ctx.fillText('🔁', q.x, q.y + 0.5 / z);
          ctx.restore();
        }
      };
    }
  });

  // Niebla de guerra (negra: nunca vista; gris: descubierta pero fuera de la visión de ahora).
  // A los jugadores (y al GM con "Como jugador") tapa todo lo de abajo y se pinta después de los
  // tokens. Al GM sin "Como jugador" solo se le insinúa: se pinta ANTES de las estelas, las auras y
  // los tokens, para que los nombres y las estelas se lean bien aunque estén en zona tapada.
  const pintarNiebla = () => {
    const aplica = nieblaAplica();
    const alfaNegra = aplica ? 1 : 0.4, alfaGris = aplica ? 0.6 : 0.25;
    const margen = HEX * 2;
    const x0 = a.x - margen, y0 = a.y - margen, x1 = b.x + margen, y1 = b.y + margen;
    const abiertas = [], grises = [];
    const dentro = c => { const p = hexCentro(c.col, c.fila); return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1; };
    nieblaDescubierta.forEach(k => { if(nieblaVista.has(k) || nieblaEnteros.has(k)) return; const c = nbUnpack(k); if(dentro(c)) grises.push(c); });
    nieblaVista.forEach(k => { const c = nbUnpack(k); if(dentro(c)) abiertas.push(c); });
    nieblaEnteros.forEach(k => { const c = nbUnpack(k); if(dentro(c)) abiertas.push(c); });   // 👁 un Sólido que se ve entero
    // 🌫 Lo que se está tapando de a poco todavía es un agujero en la negra; encima se pinta la mezcla de gris a negro (js/150).
    const nsFx = typeof nieblaSuaveRevisar === 'function' ? nieblaSuaveRevisar() : null;
    const cerrando = [], abriendo = [];
    if(nsFx){ const ahora = performance.now(); nsFx.forEach((f, k) => {
      if(nieblaVista.has(k) || nieblaEnteros.has(k)) return;
      const c = nbUnpack(k); if(!dentro(c)) return;
      const kk = nieblaSuaveK(k, f, ahora);
      if(f.abre){ if(kk < 1) abriendo.push([c, kk]); }
      else if(!nieblaDescubierta.has(k)){ cerrando.push([c, kk]); grises.push(c); }
    }); }
    const trazarLista = lista => lista.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
    // Negra: todo el cuadro menos las casillas descubiertas o a la vista.
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    trazarLista(grises); trazarLista(abiertas);
    ctx.globalAlpha = alfaNegra;
    ctx.fillStyle = '#000';
    ctx.fill('evenodd');
    // Gris: lo ya descubierto que ahora no se ve (lo que se está cerrando, con su propia mezcla abajo).
    const cerr = new Set(cerrando.map(([c]) => c));
    const grisesQuietos = cerrando.length ? grises.filter(c => !cerr.has(c)) : grises;
    if(grisesQuietos.length){
      ctx.beginPath();
      trazarLista(grisesQuietos);
      ctx.globalAlpha = alfaGris;
      ctx.fillStyle = 'rgb(58,60,70)';
      ctx.fill();
    }
    // 🌫 Las que se cierran: del gris al negro. Las que se abren: el negro que se va disipando (js/150).
    cerrando.forEach(([c, kk]) => {
      const p = hexCentro(c.col, c.fila);
      ctx.beginPath(); trazarHex(p.x, p.y);
      ctx.globalAlpha = alfaGris * (1 - kk); ctx.fillStyle = 'rgb(58,60,70)'; ctx.fill();
      ctx.globalAlpha = alfaNegra * kk; ctx.fillStyle = '#000'; ctx.fill();
    });
    abriendo.forEach(([c, kk]) => {
      const p = hexCentro(c.col, c.fila);
      ctx.beginPath(); trazarHex(p.x, p.y);
      ctx.globalAlpha = alfaNegra * (1 - kk); ctx.fillStyle = '#000'; ctx.fill();
    });
    ctx.globalAlpha = 1;
  };
  const nieblaPropiaYa = typeof nieblaPropiaAplica === 'function' && nieblaPropiaAplica();   // 🌫 la niebla propia del GM (js/178): reemplaza a la insinuada y a la 👹 visión
  // 🌫 (2026-12-18, dueño: «la niebla de guerra del master… NO debe mostrar la visión de los jugadores, sólo la visión de los creeps»): con la
  // niebla prendida, el GM (sin «Ver como jugador») ya no ve la niebla insinuada de los jugadores: ve la de sus creeps (la 👹 de abajo).
  const gmNieblaCreeps = nieblaActiva && soyGM && !nieblaAplica();

  // 👹 Visión de los creeps (solo GM): niebla semitransparente sobre lo que ningún creep ve, y en naranja lo que los sólidos les tapan.
  if((visionCreepsActiva || gmNieblaCreeps) && soyGM && !nieblaPropiaYa){
    const vc = visionCreepsCalcular();
    const margen = HEX * 2;
    const x0 = a.x - margen, y0 = a.y - margen, x1 = b.x + margen, y1 = b.y + margen;
    const dentro = c => { const p = hexCentro(c.col, c.fila); return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1; };
    const vistasLista = [], tapadasLista = [];
    vc.vistas.forEach(k => { const c = nbUnpack(k); if(dentro(c)) vistasLista.push(c); });
    vc.tapadas.forEach(k => { const c = nbUnpack(k); if(dentro(c)) tapadasLista.push(c); });
    const trazarLista = lista => lista.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    trazarLista(vistasLista);
    ctx.fillStyle = 'rgba(58,60,70,.55)';   // gris: los creeps solo tienen la niebla gris (dueño, 2026-12-18)
    ctx.fill('evenodd');
    if(tapadasLista.length){
      ctx.beginPath();
      trazarLista(tapadasLista);
      ctx.fillStyle = 'rgba(255,150,40,.32)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,170,60,.85)'; ctx.lineWidth = 1.5 / z; ctx.stroke();
    }
    if(vistasLista.length){
      ctx.beginPath();
      trazarLista(vistasLista);
      ctx.strokeStyle = 'rgba(214,69,69,.45)'; ctx.lineWidth = 1.5 / z; ctx.stroke();
    }
  }

  // Estelas: la ruta que se está dibujando, la que espera confirmación y las
  // de movimientos recientes (se desvanecen).
  let animando = superficiesAnimando;
  const ahora = Date.now();
  // pagables: casilleros que alcanzan los Nitros; los de más van en magenta (antes en rojo: el rojo ahora es la estela normal,
  // 2026-09-24, para que se destaque sobre la niebla). Cada casillero lleva su numerito: los Nitros que suma hasta ahí
  // (porCasillero × pasos; en modo narrativo o en la estela de otro, solo la cuenta de pasos).
  // `desde` (🚶 js/157): mientras el token camina, las casillas que ya pisó no se dibujan (la línea sale de donde va el token).
  const dibujarEstela = (celdas, alfa, pagables = Infinity, porCasillero = 1, ext = 0, miedo = null, quien = null, desde = 0, tokPos = null) => {
    if(celdas.length < 2) return;
    const acum = porCasillero > 0 ? costoPasos(celdas, porCasillero, 0, 0, 0, ext, 0, miedo, quien) : null;   // con el terreno lento (arena movediza)
    if(desde > 0 && desde >= celdas.length - 1 && !tokPos) return;
    const ROJO = '255,38,38', IMPAGO = '226,40,214';
    const casillas = (color, lista) => {
      if(!lista.length) return;
      ctx.beginPath();
      lista.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
      ctx.fillStyle = `rgba(${color},${0.26 * alfa})`; ctx.fill();
      ctx.strokeStyle = `rgba(${color},${0.95 * alfa})`; ctx.lineWidth = 2.5 / z; ctx.stroke();
    };
    const vivas = (lista, base) => lista.filter((c, j) => base + j > desde);
    casillas(ROJO, vivas(celdas.slice(1, pagables + 1), 1));
    casillas(IMPAGO, vivas(celdas.slice(pagables + 1), pagables + 1));
    const trazarLinea = () => {
      ctx.beginPath();
      if(tokPos) ctx.moveTo(tokPos.x, tokPos.y);
      celdas.forEach((c, i) => { if(i < desde || (tokPos && i <= desde)) return; const p = hexCentro(c.col, c.fila); if(i > desde || tokPos) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    };
    // Contorno oscuro debajo, para que el rojo se separe de la niebla y de fondos claros.
    trazarLinea(); ctx.strokeStyle = `rgba(15,8,10,${0.7 * alfa})`; ctx.lineWidth = 8 / z; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    trazarLinea(); ctx.strokeStyle = `rgba(255,52,52,${alfa})`; ctx.lineWidth = 4.5 / z; ctx.stroke();
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${11 / z}px "Space Mono", monospace`;
    celdas.slice(1).forEach((c, i) => {
      if(i + 1 <= desde) return;   // 🚶 ya la pisó
      const p = hexCentro(c.col, c.fila);
      const color = i < pagables ? ROJO : IMPAGO;
      const n = acum ? acum[i] : i + 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, 9 / z, 0, 2 * Math.PI);
      ctx.fillStyle = `rgba(${color},${alfa})`; ctx.fill();
      ctx.strokeStyle = `rgba(15,8,10,${0.9 * alfa})`; ctx.lineWidth = 1.8 / z; ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${alfa})`;
      ctx.strokeStyle = `rgba(0,0,0,${0.8 * alfa})`; ctx.lineWidth = 2.5 / z;
      ctx.strokeText(String(n), p.x, p.y + 0.5 / z);
      ctx.fillText(String(n), p.x, p.y + 0.5 / z);
    });
    ctx.restore();
  };
  // Zona de una habilidad (ej. el cono de Sonic Boom): casillas rellenas y con borde, sin numeritos.
  const dibujarZonaHex = (celdas, color, alfa) => {
    if(!celdas.length) return;
    ctx.beginPath();
    celdas.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
    ctx.fillStyle = colorConAlfa(color, 0.45 * alfa); ctx.fill();
    ctx.strokeStyle = colorConAlfa(color, 0.95 * alfa); ctx.lineWidth = 2.5 / z; ctx.stroke();
  };
  // Marcador de trayectoria del lápiz por casilleros: como la estela, pero
  // de un color elegido y con todas las casillas (incluida la de partida).
  const dibujarRutaHex = (celdas, color, alfa, seleccionada) => {
    if(!celdas.length) return;
    ctx.beginPath();
    celdas.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
    ctx.fillStyle = colorConAlfa(color, 0.25 * alfa); ctx.fill();
    ctx.strokeStyle = colorConAlfa(color, 0.9 * alfa); ctx.lineWidth = 2 / z; ctx.stroke();
    if(celdas.length > 1){
      ctx.beginPath();
      celdas.forEach((c, i) => { const p = hexCentro(c.col, c.fila); if(i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
      ctx.strokeStyle = colorConAlfa(color, alfa); ctx.lineWidth = 4 / z; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    }
    // Cada casillero lleva su número (1, 2, 3…) para contar trayectorias de un vistazo.
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${11 / z}px "Space Mono", monospace`;
    celdas.forEach((c, i) => {
      const p = hexCentro(c.col, c.fila);
      ctx.beginPath(); ctx.arc(p.x, p.y, 9 / z, 0, 2 * Math.PI);
      ctx.fillStyle = colorConAlfa(color, alfa); ctx.fill();
      ctx.strokeStyle = `rgba(15,12,14,${0.85 * alfa})`; ctx.lineWidth = 1.5 / z; ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${alfa})`;
      ctx.strokeStyle = `rgba(0,0,0,${0.7 * alfa})`; ctx.lineWidth = 2.5 / z;
      ctx.strokeText(String(i + 1), p.x, p.y + 0.5 / z);
      ctx.fillText(String(i + 1), p.x, p.y + 0.5 / z);
    });
    ctx.restore();
    if(seleccionada){
      ctx.beginPath();
      celdas.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
      ctx.setLineDash([6 / z, 5 / z]);
      ctx.strokeStyle = 'rgba(237,227,210,.9)'; ctx.lineWidth = 1.5 / z; ctx.stroke();
      ctx.setLineDash([]);
    }
  };
  estelas.forEach((e, id) => {
    const resta = e.hasta - ahora;
    if(resta <= 0){ estelas.delete(id); return; }
    const tEstela = tokens.get(id);
    if(tEstela && !tokenVisiblePorNiebla(tEstela)) return;   // la estela de lo que no se ve tampoco
    if(!estelaVisibleDe(tEstela)) return;                    // ni la de un oculto ni la de un sigiloso ajeno
    // 🚶 Mientras camina (js/157), la estela se borra detrás del token; al llegar, ya no queda.
    const desde = typeof caminataDesde === 'function' ? caminataDesde(id) : -1;
    if(desde >= 0){ const vt = caminataPosToken(id); dibujarEstela(e.celdas, 1, Infinity, 1, 0, null, null, desde, vt ? {x: vt.x, y: vt.y} : null); animando = true; return; }
    if(e.camino){ estelas.delete(id); return; }
    dibujarEstela(e.celdas, Math.min(1, resta / 1200));
    animando = true;
  });
  if(typeof caminataSombra === 'function') caminataSombra(z);
  if(typeof caminataAnima === 'function' && caminataAnima()) animando = true;   // 🚶 el amago, el temblor y el cepo (js/157)
  if(rutaPendiente && !(typeof caminatas !== 'undefined' && caminatas.has(rutaPendiente.id))) dibujarEstela(rutaPendiente.celdas, 1, pasosPagables(rutaPendiente, rutaPendiente.celdas), rutaPendiente.porCasillero || 1, rutaPendiente.ext, rutaPendiente.miedo, rutaPendiente.quien);
  if(arrastre && arrastre.movio) dibujarEstela(arrastre.ruta, 1, pasosPagables(arrastre.costo, arrastre.ruta), arrastre.costo ? arrastre.costo.porCasillero : 1, arrastre.costo ? arrastre.costo.ext : 0, arrastre.costo ? arrastre.costo.miedo : null, arrastre.costo ? arrastre.costo.quien : null);
  // 🕳 La tierra removida en la ruta (dueño, 2026-12-11): las casillas de las que sale pagando 2 No2 laten en rojo con su «2 No2» (js/46).
  if(typeof tunelMarcarRuta === 'function'){
    if(rutaPendiente && !(typeof caminatas !== 'undefined' && caminatas.has(rutaPendiente.id)) && num(rutaPendiente.porCasillero) > 0 && tunelMarcarRuta(rutaPendiente.celdas, rutaPendiente.quien, z)) animando = true;
    if(arrastre && arrastre.movio && !arrastre.libre && arrastre.costo && num(arrastre.costo.porCasillero) > 0 && tunelMarcarRuta(arrastre.ruta, arrastre.costo.quien, z, arrastre.costo.levita)) animando = true;
  }
  if(typeof tunelFlotantesDibujar === 'function' && tunelFlotantesDibujar(z)) animando = true;   // 🕳 el «2 No2» que flota al pasar (js/46)

  // 👓 Ver conos: el cono de detección (azul) y la zona de alerta (naranja) de todos los tokens
  // que se ven (los ocultos o en sigilo que no ves, tampoco muestran sus zonas).
  // 🕵 Con las «Zonas de riesgo» prendidas (js/124) los lentes no se dibujan: solo lo que miran los rivales, sin el cono propio.
  const riesgoOn = typeof zonasRiesgoPrendidas === 'function' && zonasRiesgoPrendidas();
  if(verZonas && !riesgoOn){
    const pintarZona = (lista, relleno, borde) => {
      if(!lista.length) return;
      ctx.beginPath();
      lista.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
      ctx.fillStyle = relleno; ctx.fill();
      ctx.strokeStyle = borde; ctx.lineWidth = 2 / z; ctx.stroke();
    };
    tokens.forEach((t, id) => {
      if(t.oculto && !soyGM) return;
      if(!tokenVisiblePorNiebla(t)) return;
      if(!lentesMuestra(id, t)) return;
      const est = estadoDe(t);
      if(est && (est.muerto || est.dormida)) return;   // muertos o invocaciones dormidas no ven
      const zn = zonasSigilo(t);
      pintarZona(zn.alerta, 'rgba(232,140,50,.38)', 'rgba(255,170,80,.9)');
      pintarZona(zn.cono, 'rgba(60,120,210,.45)', 'rgba(110,170,255,.95)');
    });
  }

  if(typeof vistaEnemigaDibujar === 'function') vistaEnemigaDibujar(z);   // 👹 los jugadores, viendo como los creeps (js/177)
  if(typeof zonasRiesgoDibujar === 'function') zonasRiesgoDibujar(z);   // 🕵 en sigilo: solo las zonas de los rivales (js/124)
  if(typeof trampaConosDibujar === 'function') trampaConosDibujar(z);   // 🪤👁 los conos de los rivales mientras se elige dónde va una trampa (js/79)
  if(typeof ceboDibujar === 'function' && ceboDibujar(z)) animando = true;   // 💎 el brillo del cebo (js/80)
  if(typeof vigilanciaDibujar === 'function') vigilanciaDibujar(z);   // 👁 el alcance de quien está en vigilancia (js/58)
  // Auras: una superficie de color semitransparente alrededor del token.
  tokens.forEach((t, id) => {
    if(t.oculto && !soyGM) return;
    if(!tokenVisiblePorNiebla(t)) return;
    const aura = auraDe(t);
    if(!aura) return;
    const dib = disposicion.find(d => d.id === id);
    const vis = visibles.get(id);
    const c = vis || (dib ? {x: dib.x, y: dib.y} : hexCentro(t.col, t.fila));
    if(aura.forma === 'hex'){
      dibujarAuraHex(vis ? mundoAHex(vis.x, vis.y) : {col: t.col, fila: t.fila}, aura, z);
      return;
    }
    ctx.beginPath();
    ctx.arc(c.x, c.y, aura.radio * ANCHO_CASILLA, 0, 2 * Math.PI);
    ctx.fillStyle = colorConAlfa(aura.color, 0.18); ctx.fill();
    ctx.strokeStyle = colorConAlfa(aura.color, 0.5); ctx.lineWidth = 2 / z; ctx.stroke();
  });

  // 📏 Visualizador de rango: el área alrededor del token seleccionado (nada de esto se guarda ni lo ven los demás).
  if(rangoActivo){
    const mt = seleccion ? tokens.get(seleccion) : null;   // el rango es del token seleccionado
    const rr = mt && rangoDeToken(mt);
    if(mt && rr){
      if(rr.rng > 0) dibujarRangoConVision({col: mt.col, fila: mt.fila}, Math.max(0, Math.round(rr.rng)), '#4FA8D8', z);
    }
  }

  if(typeof aguaOndasDibujar === 'function' && aguaOndasDibujar(z)) animando = true;   // 💧 las ondas de los pasos en el agua (js/50)
  if(typeof dcDibujar === 'function' && dcDibujar(z)) animando = true;   // ⭕ el aro que late debajo de los del duelo abierto (js/155)
  if(typeof raizDibujar === 'function' && raizDibujar(z, 'piso')) animando = true;   // 🌱 la grieta y lo de atrás de la Raíz Tentacular (js/153)
  if(typeof resuFxDibujarPiso === 'function' && resuFxDibujarPiso(z)) animando = true;   // 😇 el círculo del Pacto, en el piso (js/125)
  if(typeof curaDibujarAuras === 'function' && curaDibujarAuras(z)) animando = true;   // ✨ las auras sanadoras, debajo de los tokens (js/70)
  if(typeof estandarteDibujar === 'function' && estandarteDibujar(z)) animando = true;   // 🚩 el aura de un estandarte de guerra (js/73)
  if(typeof escudoElementalDibujar === 'function' && escudoElementalDibujar(z)) animando = true;   // 🛡 el anillo del Escudo elemental, que sigue al token (js/106)
  if(typeof hexInfoDibujar === 'function') hexInfoDibujar(z);
  if(typeof casillasMarcaDibujar === 'function' && casillasMarcaDibujar(z)) animando = true;   // 🟦 las casillas que se pueden elegir (js/144)
  if(typeof saltoCasillaDibujar === 'function' && saltoCasillaDibujar(z)) animando = true;   // 🦘 dónde puede caer el Salto (js/105)   // ⬡ la casilla elegida para ver qué la afecta (js/104)
  if(typeof meteoroDibujar === 'function' && meteoroDibujar(z)) animando = true;   // ☄ la sombra de un meteoro por caer (js/74)
  if(typeof flechitasRevisar === 'function') flechitasRevisar();   // ⬆⬇ los estados nuevos de cada token, para las flechitas (js/75)
  if(typeof iconosLimpiar === 'function') iconosLimpiar();   // 🫧 el orden de los íconos de estados de los tokens que ya no están (js/88)
  if(typeof estoicoRevisar === 'function') estoicoRevisar();   // 🗿 Estoicismo: cuántos enemigos pegados tiene cada uno (js/85)
  if(typeof trincheraRevisar === 'function') trincheraRevisar();   // 🛡 Aguante de trinchera: la Defensa «de ahora» de la Botonera abierta (js/65)
  if(typeof dibujarTuneles === 'function' && dibujarTuneles(z)) animando = true;   // 🕳 la estela del túnel, que aparece y se va de a una casilla (js/46)
  if(typeof dibujarPozos === 'function') dibujarPozos(z);   // 🕳 el pozo de los que están bajo tierra (js/46)
  if(typeof zonasSeVanDibujar === 'function' && zonasSeVanDibujar(z)) animando = true;   // 💨 las zonas que se van (líquidos, fuego, lava, hielo, comunes; js/149)
  if(typeof acidoFxDibujar === 'function' && acidoFxDibujar(z, 'piso')) animando = true;   // 🧪 el charco de ácido, debajo de los tokens (js/158)
  if(typeof nubesFantasmaDibujar === 'function' && nubesFantasmaDibujar(z, false)) animando = true;   // ☁ las nubes que se van disipando, debajo de los tokens (js/91)
  // Tokens.
  disposicion = calcularDisposicion();
  // Si el token seleccionado dejó de verse (niebla, sigilo), se suelta.
  if(seleccion && tokens.has(seleccion) && !disposicion.some(d => d.id === seleccion)){
    const sel = seleccion;
    setTimeout(() => { if(seleccion === sel) seleccionar(null); }, 0);
  }
  const etiquetas = HEX * z >= 22, sinDeslizar = mapaMenosAnim();   // 🐢 con «Menos animaciones» el token salta a su casilla
  disposicion.forEach(d => {
    const t = tokens.get(d.id);
    let v = visibles.get(d.id);
    if(!v || d.arrastrado || d.gancho || sinDeslizar){ v = {x: d.x, y: d.y}; visibles.set(d.id, v); }
    else{
      const dx = d.x - v.x, dy = d.y - v.y;
      if(Math.abs(dx) + Math.abs(dy) > 0.5){ v.x += dx * 0.25; v.y += dy * 0.25; animando = true; }
      else{ v.x = d.x; v.y = d.y; }
    }
    const x = v.x, y = v.y, rad = d.radio;
    if(d.tv){ ctx.save(); ctx.translate(x, y); ctx.scale(d.tv.sx, d.tv.sy); ctx.translate(-x, -y); animando = true; }   // 📺 el Parpadeo (js/111)
    // Hexágono del token: mismo tamaño y orientación que la casilla de la
    // grilla (fijo — no rota con el frente), para que calce con el mapa.
    const puntos = verticesHex(x, y, rad);
    if(typeof objetivosIdeal !== 'undefined' && objetivosIdeal && objetivosIdeal.has(d.id)){   // la distancia ideal del arma (js/32): un anillo celeste por fuera
      const pulso = 0.5 + 0.5 * Math.sin(performance.now() / 300);
      ctx.save(); trazarPuntos(verticesHex(x, y, rad * (1.30 + 0.10 * pulso)));
      ctx.strokeStyle = `rgba(90,210,255,${0.6 + 0.4 * pulso})`; ctx.lineWidth = (3 + 2 * pulso) / z; ctx.shadowColor = 'rgba(90,210,255,.9)'; ctx.shadowBlur = 14 / z; ctx.stroke();
      ctx.restore(); animando = true;
    }
    if(typeof objetivosBonos !== 'undefined' && objetivosBonos && objetivosBonos.has(d.id)){   // 🏷 los bonos del arma contra este blanco (js/35, dueño 2026-12-08)
      const txt = '🏷 ' + objetivosBonos.get(d.id).join(' · '), pulso = 0.5 + 0.5 * Math.sin(performance.now() / 260);
      ctx.save();
      ctx.font = `700 ${13 / z}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(txt).width + 14 / z, h = 22 / z, ly = y - rad * 1.55;
      ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x - w / 2, ly - h / 2, w, h, 6 / z); else ctx.rect(x - w / 2, ly - h / 2, w, h);
      ctx.fillStyle = 'rgba(20,14,4,.88)'; ctx.fill();
      ctx.strokeStyle = `rgba(255,200,60,${0.6 + 0.4 * pulso})`; ctx.lineWidth = (1.5 + 1.5 * pulso) / z; ctx.shadowColor = 'rgba(255,190,60,.9)'; ctx.shadowBlur = 10 / z; ctx.stroke();
      ctx.shadowBlur = 0; ctx.fillStyle = '#FFD666'; ctx.fillText(txt, x, ly + 0.5 / z);
      ctx.restore(); animando = true;
    }
    if(objetivosResaltados && objetivosResaltados.has(d.id)){   // al elegir un objetivo: los que están a tu alcance laten
      const pulso = 0.5 + 0.5 * Math.sin(performance.now() / 230);
      ctx.save();
      trazarPuntos(verticesHex(x, y, rad * (1.10 + 0.14 * pulso)));
      ctx.fillStyle = `rgba(255,205,80,${0.10 + 0.18 * pulso})`; ctx.fill();
      ctx.strokeStyle = `rgba(255,214,102,${0.6 + 0.4 * pulso})`; ctx.lineWidth = (3 + 2.5 * pulso) / z;
      ctx.shadowColor = 'rgba(255,190,60,.95)'; ctx.shadowBlur = (12 + 16 * pulso) / z; ctx.stroke();
      ctx.restore();
      animando = true;
    }
    if(marcado(t)){ brilloMarca(x, y, rad, z); animando = true; }   // Marcado (2026-10-05): un brillo latente
    // Oculto: solo lo dibuja el GM (los demás ni lo tienen en disposicion),
    // más transparente para acordarse de que los jugadores no lo ven.
    if(t.oculto || enSigilo(t)) ctx.globalAlpha = 0.5;
    if(t.bajoTierra) ctx.globalAlpha = 0.3;   // 🕳 bajo tierra: el GM (y su dueño) lo ve transparente, encima del pozo
    if(etereoDe(t)) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.55);   // 👁 etéreo: se ve, transparente
    // Titila (2026-10-06, dueño: «como en el Contra»): con cualquier estado que lo hace invulnerable, prende y apaga rápido.
    if(tokenTitila(t)){ if(Math.floor(performance.now() / 260) % 2) ctx.globalAlpha *= 0.2; animando = true; }
    if(typeof resuFxAlfa === 'function'){ const ra = resuFxAlfa(d.id); if(ra < 1){ ctx.globalAlpha *= ra; animando = true; } }   // 🔥 el Fénix lo consume y lo devuelve (js/125)
    if(typeof reveladoFxAlfa === 'function'){ const ra = reveladoFxAlfa(d.id); if(ra < 1){ ctx.globalAlpha *= ra; animando = true; } }   // 🥷 aparece al revelarse (js/145)
    if(typeof acidoFxAlfa === 'function' && acidoFxAlfa(d.id) < 1){ ctx.globalAlpha = 0; animando = true; }   // 🧪 lo reemplaza el blob de ácido (js/158)

    trazarPuntos(verticesHex(x + 2 / z, y + 3 / z, rad));
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();

    const vin = vinculo(t);
    const est = estadoDe(t);
    const nombre = nombreDe(t);
    const mini = vin ? imagenLista(vin.miniatura) : imagenLista(t.imagen);

    trazarPuntos(puntos);
    ctx.fillStyle = t.color || '#9A867E'; ctx.fill();
    if(mini){
      ctx.save();
      trazarPuntos(puntos); ctx.clip();
      // La foto NO gira con el token (2026-09-24): se ve siempre de arriba para abajo, como en la ficha.
      // Lo que rota es el marco: el lado que mira se marca con la línea de FRENTE_COLOR.
      ctx.translate(x, y);
      ctx.drawImage(mini, -rad, -rad, rad * 2, rad * 2);
      ctx.restore();
    }
    const caidaEspera = !!(est && est.muerto && typeof ataqueCaidaEspera === 'function' && ataqueCaidaEspera(d.id));   // 💀 la ✕ espera al tajo (js/159)
    if(caidaEspera) animando = true;
    if(est && ((est.muerto && !caidaEspera) || est.dormida)){
      trazarPuntos(puntos);
      ctx.fillStyle = 'rgba(15,12,14,.62)'; ctx.fill();
    }
    if(typeof jefeGlowDibujar === 'function') jefeGlowDibujar(t, est, puntos, rad, z);   // 👑 el resplandor del jefe (js/174)
    // Borde: dorado tuyos, verde otros jugadores, rojo creeps, gris NPC.
    trazarPuntos(puntos);
    ctx.lineWidth = Math.max(2.5 / z, rad * 0.13);
    ctx.strokeStyle = BORDE[claseToken(t)];
    ctx.stroke();
    // Frente: el lado hacia el que mira el token (abajo con rotación 0) se resalta con una línea gruesa
    // saturada y con contorno negro, para ubicarlo de un vistazo sin seleccionar el token.
    // El lado 1 del hexágono (ver ESQUINAS) es "abajo".
    {
      const frenteI = (Math.round(num(t.rotacion || 0) / 60) + 1) % 6;
      const [fx1, fy1] = puntos[frenteI], [fx2, fy2] = puntos[(frenteI + 1) % 6];
      trazarFrente(fx1, fy1, fx2, fy2, rad, z, x, y);
    }
    if(typeof jefeCoronaDibujar === 'function') jefeCoronaDibujar(t, est, x, y, rad, z);   // 👑 la coronita del jefe (js/174)
    { const at = typeof atrapaDeToken === 'function' ? atrapaDeToken(est) : ''; if(at === 'raiz'){ if(typeof raizAtrapa === 'function') raizAtrapa(d.id); } else if(at === 'enredadera'){ if(typeof enredaderaAtrapaDibujar === 'function'){ enredaderaAtrapaDibujar(d.id, x, y, rad, z); animando = true; } } else if(at){ dibujarAtrapa(at, x, y, rad, z, semillaDe(d.id)); animando = true; } }   // 🌱 la Raíz lo dibuja js/153   // 🕸 atrapado en una telaraña o una red (js/68)
    if(typeof curaDibujarDestello === 'function' && curaDibujarDestello(d.id, x, y, rad, z)) animando = true;   // ✨ la cura de un pulso (js/70)
    if(polillaDibujarToken(d.id, est, x, y, rad, z)) animando = true;   // 🦋 la Polilla, revoloteando (y cuando se va volando)
    if(vaquitaDibujarToken(d.id, est, x, y, rad, z)) animando = true;   // 🐞 la Vaquita de San Antonio (y cuando se va volando)
    if(typeof sanguijuelaDibujarToken === 'function' && sanguijuelaDibujarToken(d.id, est, x, y, rad, z)) animando = true;   // 🪱 la Sanguijuela pegada (y cuando cae, js/119)
    if(typeof flechitasDibujar === 'function' && flechitasDibujar(d.id, x, y, rad, z)) animando = true;
    if(typeof estoicoDibujar === 'function' && estoicoDibujar(d.id, x, y, rad, z)) animando = true;   // 🗿 el ±2 🛡 del Estoicismo (js/85)
    if(typeof provocadoDibujar === 'function' && provocadoDibujar(d.id, x, y, rad, z)) animando = true;   // 😤 contra quién va un provocado (js/77)   // ⬆⬇ recibió un buff o un debuff (js/75)

    const porOjo = reveladoPorOjo(t);   // 👁 (2026-11-24) lo ve solo porque el GM está revelando lo oculto: contorno rojo punteado y un 👁
    if(porOjo){
      const ga = ctx.globalAlpha; ctx.globalAlpha = 1;
      trazarPuntos(verticesHex(x, y, rad + 9 / z));
      ctx.setLineDash([7 / z, 5 / z]); ctx.strokeStyle = 'rgba(232,90,80,1)'; ctx.lineWidth = 3 / z; ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = ga;
    }
    if(seleccion === d.id){
      trazarPuntos(verticesHex(x, y, rad + 5 / z));
      ctx.strokeStyle = '#EDE3D2'; ctx.lineWidth = 2.5 / z; ctx.stroke();
    }

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if(!mini){
      ctx.fillStyle = '#fff';
      ctx.font = `700 ${rad * 0.95}px "Space Grotesk", system-ui, sans-serif`;
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 3;
      ctx.fillText(inicial(nombre), x, y + rad * 0.05);
      ctx.shadowBlur = 0;
    }
    if(est && est.muerto && !caidaEspera){
      ctx.strokeStyle = HP_COLOR; ctx.lineWidth = Math.max(2 / z, rad * 0.14);
      const k = rad * 0.45;
      ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke();
    }

    // Insignia en la esquina de arriba a la derecha: 🙈 = oculto por el GM, 🥷 = en sigilo
    // (los dos bajan a media transparencia y se confundían). Con los dos a la vez, el 🥷 va al lado.
    {
      const marcas = [];
      if(t.oculto) marcas.push('🙈');
      if(porOjo) marcas.push('👁');
      if(enSigilo(t) && typeof iconosEstadosDibujar !== 'function') marcas.push('🥷');   // (con los íconos de estados, el Sigilo va en la ronda: 🕶, js/88)
      if(modoMapa === 'combate' && tokenSinArma(t) && typeof iconosEstadosDibujar !== 'function') marcas.push('✋');   // ✋ nada en la mano (paso 5): pega sin arma (con js/88, va en la ronda de los estados: 2026-11-01)
      if(marcas.length){
        const alfaPrevio = ctx.globalAlpha;
        ctx.globalAlpha = 1;
        const rm = Math.max(6 / z, rad * 0.3);
        marcas.forEach((m, i) => {
          const mx = x + rad * 0.4 - i * rm * 2.1, my = y - rad * 0.36;   // (2026-11-01: más adentro, los vértices son de los íconos de estados)
          ctx.beginPath(); ctx.arc(mx, my, rm, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(15,12,14,.8)'; ctx.fill();
          ctx.font = `${rm * 1.35}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
          ctx.fillStyle = '#fff';
          ctx.fillText(m, mx, my + rm * 0.08);
        });
        ctx.globalAlpha = alfaPrevio;
      }
    }

    // Barras: vida (roja) y, en los PJ, SP (azul), justo debajo del token.
    // (rad*sqrt3/2: el hexágono de lado arriba no llega a "rad" de alto.)
    const bordeV = rad * SQ3 / 2;
    let debajo = y + bordeV + 3 / z;
    // 🫧😱💤 Los íconos de los estados en los vértices del token (js/88, 2026-11-01; agrupados o de lejos, P350): se anotan acá y se pintan después de todos los tokens; si ocupan abajo, las barras bajan.
    if(typeof iconosEstadosDibujar === 'function' && (est || (modoMapa === 'combate' && tokenSinArma(t))) && !(typeof acidoFxAlfa === 'function' && acidoFxAlfa(d.id) < 1)){   // (🧪 sin íconos mientras lo reemplaza el blob, js/158)   // (✋ nada en la mano también va en la ronda)
      const ie = iconosEstadosDibujar(d.id, t, est || {estados: []}, x, y, rad, z);
      if(ie.animando) animando = true;
      if(ie.abajo > 0) debajo += ie.abajo;
    }
    if(est){
      const bw = rad * 1.8, bh = Math.max(3 / z, rad * 0.13);
      const barra = (valor, color) => {
        ctx.fillStyle = 'rgba(15,12,14,.85)';
        ctx.fillRect(x - bw / 2 - 1 / z, debajo - 1 / z, bw + 2 / z, bh + 2 / z);
        ctx.fillStyle = color;
        ctx.fillRect(x - bw / 2, debajo, bw * valor, bh);
        debajo += bh + 2 / z;
      };
      const barras = barrasDe(t);
      if(barras.hp) barra(est.hp, HP_COLOR);
      if(barras.sp && est.sp !== null) barra(est.sp, SP_COLOR);
      if(barras.no2 && est.no2 !== null) barra(est.no2, NO2_COLOR);
    }
    // 🎯 Débil / resistente (js/89, 2026-11-01): la marca de lo descubierto (creeps) y, mientras se apunta, la etiqueta arriba del token.
    if(typeof debilDibujar === 'function'){ try{ const db = debilDibujar(d.id, t, x, y, rad, z, debajo); debajo = db.debajo; if(db.animando) animando = true; }catch(err){ console.error('Débil/resistente:', err); } }

    // Estados: circulitos con la inicial sobre el borde de arriba del token
    // (verde = beneficio, violeta = perjuicio). Solo en el seleccionado: sin
    // seleccionar, el mapa muestra nada más que el token y sus barras.
    if(est && est.estados.length && seleccion === d.id && typeof iconosEstadosDibujar !== 'function'){   // (reemplazados por los íconos, js/88)
      const max = 5;
      const lista = est.estados.slice(0, max);
      const r = Math.max(5 / z, rad * 0.24);
      lista.forEach((e, i) => {
        const ang = -Math.PI / 2 + (i - (lista.length - 1) / 2) * 0.62;
        const ex = x + bordeV * Math.cos(ang), ey = y + bordeV * Math.sin(ang);
        const resto = i === max - 1 && est.estados.length > max;
        ctx.beginPath(); ctx.arc(ex, ey, r, 0, 2 * Math.PI);
        ctx.fillStyle = resto ? '#3B2E34' : (ESTADO_COLOR[e.polaridad] || ESTADO_COLOR['']);
        ctx.fill();
        ctx.strokeStyle = '#0F0C0E'; ctx.lineWidth = 1.5 / z; ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = `700 ${r * 1.15}px "Space Grotesk", system-ui, sans-serif`;
        ctx.fillText(resto ? '+' + (est.estados.length - max + 1) : inicial(e.nombre), ex, ey + r * 0.06);
      });
    }

    // El nombre, solo del seleccionado, sobre un fondo translúcido.
    if(etiquetas && seleccion === d.id){
      const tam = 11 / z;
      ctx.font = `500 ${tam}px "Space Grotesk", system-ui, sans-serif`;
      const texto = nombre.length > 18 ? nombre.slice(0, 17) + '…' : nombre;
      const w = ctx.measureText(texto).width + 8 / z;
      const ty = debajo + 7 / z;
      ctx.fillStyle = 'rgba(15,12,14,.45)';
      ctx.fillRect(x - w / 2, ty - tam * 0.7, w, tam * 1.4);
      ctx.fillStyle = '#EDE3D2';
      ctx.fillText(texto, x, ty);
    }
    ctx.globalAlpha = 1;
    if(d.tv) ctx.restore();
  });
  // 🔘 Los iconitos de estado, encima de todos los tokens (P350, 2026-11-26): la barra de vida de un token de arriba ya no tapa los del de abajo (js/88).
  if(typeof iconosPintarPendientes === 'function') iconosPintarPendientes();
  if(elemBotonesPend){ const f = elemBotonesPend; elemBotonesPend = null; f(); }   // ⚙📌↻ de la forma seleccionada, encima de los tokens
  if(dibujarNieblaVarita(z)) animando = true;   // la niebla de una varita, encima de los tokens (2026-10-05)
  if(typeof nubesFantasmaDibujar === 'function' && nubesFantasmaDibujar(z, true)) animando = true;   // ☁ la niebla que se va disipando (js/91)
  bichosPintar();   // 🦋🐞 la Polilla y la Vaquita, encima de todo (también de los íconos de los estados)
  relojesDibujar(relojes, z);   // ⏳ los turnos que les quedan a las zonas, encima de todo eso (debajo de la niebla de guerra)

  // Trazos del lápiz: los temporales se ven un rato y se desvanecen sobre
  // el final (los borra el que los ve, por eso conviene que se note antes
  // de irse); los permanentes quedan fijos hasta que alguien los mueva o
  // los borre.
  trazos.forEach((t, id) => {
    const alfa = t.permanente ? 1 : Math.max(0, Math.min(1, (t.creadoMs + TRAZO_MS - ahora) / 800));
    if(!t.permanente && alfa <= 0) return;
    if(t.hex && t.grosor >= TRAZO_ZONA_GROSOR){
      dibujarZonaHex(t.celdas, t.color, alfa);
      if(!t.permanente) animando = true;
      return;
    }
    if(t.hex){
      dibujarRutaHex(t.celdas, t.color, alfa, id === trazoSeleccionado);
      if(!t.permanente) animando = true;
      return;
    }
    if(t.colision) dibujarParedDebajo(t, z);   // 🧱 una pared (js/34)
    ctx.save();
    ctx.translate(t.origen.x, t.origen.y);
    ctx.rotate(t.rotacion * Math.PI / 180);
    ctx.beginPath();
    trazarTrazo(ctx, t);   // en rectas o suavizado (js/34)
    ctx.globalAlpha = t.transparente ? (soyGM || !t.colision ? 0.18 : 0) * alfa : alfa;   // ◌ sin relleno (js/34): el GM lo ve tenue
    if(t.cerrada && !t.transparente && !t.sinRelleno){ const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.3; ctx.fillStyle = t.color; ctx.fill(); ctx.globalAlpha = ga; }   // ⭕ una figura cerrada se rellena tenue (◻ `sinRelleno`, js/34: solo la línea)
    ctx.strokeStyle = t.color;
    ctx.lineWidth = t.grosor / z;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if(t.colision && typeof paredRayitas === 'function') ctx.setLineDash(paredRayitas(z));   // 🧱 una pared, con rayitas (js/34)
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    if(id === trazoSeleccionado){
      ctx.setLineDash([6 / z, 5 / z]);
      ctx.strokeStyle = 'rgba(237,227,210,.85)';
      ctx.lineWidth = 1.5 / z;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
    if(t.colision) dibujarParedEncima(t, z);
    if(id === trazoSeleccionado) dibujarBotonPared(t, z);   // el 🧱 del GM para ponerle o sacarle la colisión
    if(id === trazoSeleccionado) dibujarBotonPinTrazo(t, z);   // el 📌 para fijarlo (js/34)
    if(id === trazoSeleccionado) dibujarBotonTransp(t, z);   // ◌ sin relleno (js/34)
    if(id === trazoSeleccionado && puedeManipularTrazo(t) && !t.fijado){
      const h = trazoManijaMundo(t);
      ctx.beginPath(); ctx.moveTo(t.origen.x, t.origen.y); ctx.lineTo(h.x, h.y);
      ctx.strokeStyle = 'rgba(79,168,224,.7)'; ctx.lineWidth = 1.5 / z; ctx.stroke();
      ctx.beginPath(); ctx.arc(h.x, h.y, 9 / z, 0, 2 * Math.PI);
      ctx.fillStyle = '#4FA8E0'; ctx.fill();
      ctx.strokeStyle = 'rgba(15,12,14,.6)'; ctx.lineWidth = 2 / z; ctx.stroke();
    }
    if(!t.permanente) animando = true;
  });
  // El trazo que se está dibujando ahora mismo, en vivo.
  if(dibujando && dibujando.hex) dibujarRutaHex(dibujando.celdas, lapizColor, 1);
  else if(dibujando && dibujando.recto) dibujarRectaEnCurso(z);   // 📐 en rectas (js/34)
  else if(dibujando && dibujando.puntos.length > 1){
    ctx.beginPath();
    trazarSuave(ctx, simplificarTrazo(dibujando.puntos, 1.5 / z));
    ctx.strokeStyle = lapizColor;
    ctx.lineWidth = 4 / z;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.stroke();
  }

  if(nieblaPropiaYa) nieblaPropiaDibujar(z, a, b);   // 🌫 la niebla gris de los creeps, encima de los tokens (js/178)
  if(typeof vistaEnemigaGrisEncima === 'function') vistaEnemigaGrisEncima(z);   // 👹 la gris de los creeps, también encima de los tokens propios (js/177)
  // Niebla de guerra: encima del mapa y los tokens, debajo de los pings.
  // Negra = nunca vista; gris = ya descubierta pero fuera de la visión de
  // ahora. Al GM (sin "Como jugador") solo se le insinúa.
  if(nieblaActiva){
    const aplica = nieblaAplica();
    if(aplica) pintarNiebla();   // al GM sin "Como jugador" ya se le pintó antes de las estelas
    // Última posición vista de lo que ya no está a la vista.
    if(aplica){
      nieblaFantasmas.forEach((f, id) => {
        const t = tokens.get(id);
        if(!t || nieblaVista.has(nbPack(t.col, t.fila)) || oidoPorJugadores(t)) return;
        dibujarFantasma(f.col, f.fila, t.color, z);
      });
    }
  }
  // Sigilo: quien se escondió a la vista deja su última posición marcada un par de turnos.
  sigiloFantasmas.forEach((f, id) => {
    const t = tokens.get(id);
    if(!t || !ocultoPorSigiloParaMi(t) || (mantenimientoNumero || 0) >= f.hasta) return;
    dibujarFantasma(f.col, f.fila, t.color, z);
  });

  // Vista previa del token que se está colocando (lugar y orientación).
  if(colocando){
    const cel = colocando.paso === 'lugar' ? colocando.hover : colocando.celda;
    if(cel){
      const c = hexCentro(cel.col, cel.fila), rad = HEX * 0.68;
      const pts = verticesHex(c.x, c.y, rad);
      const imgPrev = colocando.datos.imagen ? imagenLista(colocando.datos.imagen) : null;
      ctx.save();
      ctx.globalAlpha = 0.75;
      trazarPuntos(pts);
      ctx.fillStyle = colocando.datos.color || '#9A867E'; ctx.fill();
      if(imgPrev){ ctx.save(); trazarPuntos(pts); ctx.clip(); ctx.translate(c.x, c.y); ctx.drawImage(imgPrev, -rad, -rad, rad * 2, rad * 2); ctx.restore(); }
      trazarPuntos(pts);
      ctx.setLineDash([6 / z, 4 / z]);
      ctx.strokeStyle = '#EDE3D2'; ctx.lineWidth = 2.5 / z; ctx.stroke();
      ctx.setLineDash([]);
      // Frente: el lado hacia el que mira; 0° = abajo.
      const fi = (Math.round(colocando.rotacion / 60) + 1) % 6;
      const [f1x, f1y] = pts[fi], [f2x, f2y] = pts[(fi + 1) % 6];
      trazarFrente(f1x, f1y, f2x, f2y, rad, z, c.x, c.y);
      if(!imgPrev){
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
        ctx.font = `700 ${rad * 0.95}px "Space Grotesk", system-ui, sans-serif`;
        ctx.fillText(inicial(colocando.datos.nombre), c.x, c.y + rad * 0.05);
      }
      ctx.restore();
      // En el paso de orientación, una flecha desde el centro hacia el frente.
      if(colocando.paso === 'orientacion'){
        const a = (90 + colocando.rotacion) * Math.PI / 180;
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + Math.cos(a) * HEX * 1.35, c.y + Math.sin(a) * HEX * 1.35);
        ctx.strokeStyle = FRENTE_COLOR; ctx.lineWidth = 2 / z; ctx.setLineDash([4 / z, 4 / z]); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }

  // Ping (clic derecho): un anillo que se expande y se apaga solo, con
  // el nombre de quién lo mandó, arriba de todo lo demás.
  pings.forEach((p, id) => {
    const t = Math.max(0, (Date.now() - p.creadoMs) / PING_MS);
    if(t >= 1){ pings.delete(id); return; }
    animando = true;
    const radio = HEX * (0.4 + t * 2.2);
    const alfa = 1 - t;
    ctx.beginPath(); ctx.arc(p.x, p.y, radio, 0, 2 * Math.PI);
    ctx.strokeStyle = `rgba(224,164,88,${alfa})`; ctx.lineWidth = 3 / z; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0, radio - HEX * 0.5), 0, 2 * Math.PI);
    ctx.strokeStyle = `rgba(224,164,88,${alfa * 0.6})`; ctx.lineWidth = 2 / z; ctx.stroke();
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${12 / z}px "Space Grotesk", system-ui, sans-serif`;
    ctx.fillStyle = `rgba(237,227,210,${alfa})`;
    ctx.fillText(nombreMiembro(p.duenoUid), p.x, p.y - radio - 10 / z);
    ctx.restore();
  });

  // Anillo pulsante sobre el token al que se llegó desde la lista de turnos (unos segundos).
  if(iniResaltado){
    const restante = iniResaltado.hasta - Date.now();
    const idsR = (iniResaltado.ids || [iniResaltado.id]).filter(id => tokens.has(id));
    if(restante <= 0 || !idsR.length){ iniResaltado = null; }
    else idsR.forEach(idR => {
      const tk = tokens.get(idR);
      const v = visibles.get(idR) || hexCentro(tk.col, tk.fila);
      const pulso = 0.5 + 0.5 * Math.sin(Date.now() / 140);
      const alfa = Math.min(1, restante / 700);
      ctx.save();
      ctx.beginPath(); ctx.arc(v.x, v.y, HEX * (0.95 + 0.18 * pulso), 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(15,8,10,${0.7 * alfa})`; ctx.lineWidth = 9 / z; ctx.stroke();
      ctx.strokeStyle = `rgba(255,214,110,${alfa})`; ctx.lineWidth = 5 / z; ctx.stroke();
      // Aviso de turno: además, dos ondas que se expanden desde el token y se desvanecen (para que se note a lo lejos).
      if(iniResaltado.turno){
        [0, 0.5].forEach(desfase => {
          const fase = ((Date.now() / 1400) + desfase) % 1;
          ctx.beginPath(); ctx.arc(v.x, v.y, HEX * (0.9 + 2.2 * fase), 0, 2 * Math.PI);
          ctx.strokeStyle = `rgba(255,214,110,${(1 - fase) * 0.85 * alfa})`; ctx.lineWidth = 4 / z; ctx.stroke();
        });
      }
      ctx.restore();
      animando = true;
    });
  }

  // Pulso de duelo minimizado/de fondo: ver dueloParesActivos() más arriba.
  duelosPulsoPares.forEach(p => {
    [p.atacanteTokenId, p.defensorTokenId].forEach(id => {
      if(!id) return;
      const tk = tokens.get(id);
      if(!tk || (tk.oculto && !soyGM) || !tokenVisiblePorNiebla(tk)) return;
      const v = visibles.get(id) || hexCentro(tk.col, tk.fila);
      const pulso = 0.5 + 0.5 * Math.sin(Date.now() / 260);
      ctx.save();
      ctx.beginPath(); ctx.arc(v.x, v.y, HEX * (0.85 + 0.14 * pulso), 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(15,8,10,${0.55 + 0.15 * pulso})`; ctx.lineWidth = 7 / z; ctx.stroke();
      ctx.strokeStyle = `rgba(224,90,70,${0.55 + 0.35 * pulso})`; ctx.lineWidth = 3.5 / z; ctx.stroke();
      ctx.restore();
      animando = true;
    });
    // Fase 'dodge' (Paso 4/7 del casteo): al defensor le queda dibujado un anillo de 2 casilleros,
    // como referencia visual de hasta dónde se puede arrastrar para intentar salir del área.
    if(p.fase === 'dodge' && p.defensorTokenId){
      const tk = tokens.get(p.defensorTokenId);
      if(tk && !(tk.oculto && !soyGM) && tokenVisiblePorNiebla(tk)) dibujarAuraHex(tk, {radio: 2, color: '#4FA88C'}, z);
    }
  });

  // Hechizos de área en curso (Paso 4/7 del casteo, docs/reglas-casteo.md §1.3): el círculo se ve para
  // TODOS los conectados (no solo el GM) mientras dura la cascada — ver escucharAreas().
  areasActivas.forEach(a => {
    if(typeof areaDeOtroMapa === 'function' && areaDeOtroMapa(a)) return;   // 🗺 un área de otro mapa no se dibuja acá
    if(a.hab && a.hab.zonaId) return;   // 💨 la tanda de duelos de una zona (js/112): ya se ve la nube
    if(a.hab && a.hab.oculta && typeof areaOcultaLaVeo === 'function' && !areaOcultaLaVeo(a)) return;   // 🙈 el área contra alguien escondido (P263): solo quien lo ve
    const porOjo = !!(a.hab && a.hab.oculta && typeof areaOcultaPorOjo === 'function' && areaOcultaPorOjo(a));   // 👁 solo por Revelar lo oculto: en rojo
    if(!(a.centro && (a.centro.cono || Array.isArray(a.centro.linea)))){ dibujarAuraHex(a.centro, {radio: a.radio, color: porOjo ? '#D8524B' : '#9B7BD4'}, z); return; }
    // El cono de una habilidad (Sonic Boom) o su línea recta (Varita láser): sus casillas, en el mismo violeta.
    const celdas = Array.isArray(a.centro.linea) ? a.centro.linea.map(k => nbUnpack(k)) : zonasSigilo({col: a.centro.col, fila: a.centro.fila, rotacion: num(a.centro.rot)}, {area: true}).cono;
    ctx.beginPath();
    celdas.forEach(c => { const p = hexCentro(c.col, c.fila); trazarHex(p.x, p.y); });
    ctx.fillStyle = porOjo ? 'rgba(216,82,75,.22)' : 'rgba(155,123,212,.28)'; ctx.fill();
    ctx.strokeStyle = porOjo ? 'rgba(216,82,75,.9)' : 'rgba(155,123,212,.9)'; ctx.lineWidth = 2 / z; ctx.stroke();
  });

  if(typeof lineaPreview !== 'undefined' && lineaPreview) dibujarLineaPreview(z);   // la línea recta que se está apuntando
  if(typeof tiroPreview !== 'undefined' && tiroPreview) dibujarTiroPreview(z);   // la línea de tiro de un disparo (js/32)
  if(dibujarEfectosTeleport()) animando = true;
  if(typeof dibujarEfectosEmerger === 'function' && dibujarEfectosEmerger(z)) animando = true;   // 🕳 la tierra que salta al salir (js/46)
  if(typeof dibujarEfectosRayo === 'function' && dibujarEfectosRayo()) animando = true;
  if(typeof dibujarEfectosOnda === 'function' && dibujarEfectosOnda(z)) animando = true;   // 💥 la onda del Shockwave (js/94)
  if(typeof dibujarEfectosEscudoHumano === 'function' && dibujarEfectosEscudoHumano(z)) animando = true;   // 🛡 el lazo y el golpe repartido del Escudo humano (js/95)
  if(typeof dibujarEfectosTransfusion === 'function' && dibujarEfectosTransfusion(z)) animando = true;
  if(typeof lluviaDibujar === 'function' && lluviaDibujar(z)) animando = true;   // 🌩 la lluvia de la Tormenta con su contador (js/118)
  if(typeof imgLibrePreviaDibujar === 'function') imgLibrePreviaDibujar(z);
  if(typeof trampaMarcarDibujar === 'function') trampaMarcarDibujar(z);   // ✍ marcando qué casillas disparan la trampa (js/173)   // 🖼 la imagen que se está colocando (js/172)
  if(typeof areaPreviaDibujar === 'function') areaPreviaDibujar(z);   // 👁 el área siguiendo al mouse mientras se marca el centro (js/118)   // 🩸 el chorro de la Transfusión (js/92)   // la Descarga que salta (js/19)
  if(typeof dibujarEfectosGancho === 'function' && dibujarEfectosGancho(z)) animando = true;
  if(typeof reveladoFxDibujar === 'function' && reveladoFxDibujar(z)) animando = true;   // 🥷 el humo que se deshace al revelarse (js/145)
  if(typeof dibujarEfectosBlinkTv === 'function' && dibujarEfectosBlinkTv(z)) animando = true;   // 📺 el Parpadeo como un televisor viejo (js/111)
  if(typeof mosquitosEncima === 'function') mosquitosEncima();   // 🦟 la Nube de mosquitos vuela encima de los tokens (js/152)
  if(typeof raizDibujar === 'function' && raizDibujar(z, 'aire')) animando = true;   // 🌱 el tentáculo, encima de los tokens (js/153)
  if(typeof duendeDibujar === 'function' && duendeDibujar(z)) animando = true;
  if(typeof ataqueFxDibujar === 'function' && ataqueFxDibujar(z)) animando = true;   // ⚔ la espada, el esquive, el parry y el tajo del ataque común (js/159)
  if(typeof resDibujar === 'function' && resDibujar(z)) animando = true;   // 💥 «−N» / «+N» / «¡CRÍTICO!» al aplicar (js/156)   // 💧 el Duende aguatero, encima de los tokens (js/154)
  if(typeof dibujarEfectosResu === 'function' && dibujarEfectosResu(z)) animando = true;   // ✨ las animaciones de resurrección: Ankh, Fénix, Revive, Pacto (js/125)
  if(typeof controlHazDibujar === 'function' && controlHazDibujar(z)) animando = true;   // 🧠 el haz del Control Mental (js/164)
  if(typeof dibujarEfectosLanza === 'function' && dibujarEfectosLanza(z)) animando = true;   // (sigue abajo)
  if(typeof teleFxDibujar === 'function' && teleFxDibujar(z)) animando = true;   // 🔮 el haz de la Telekinesis y el arrebato (js/147)   // ✨ la Lanza arcana (js/120, 2026-11-19)
  if(typeof dibujarEfectosCambio === 'function' && dibujarEfectosCambio(z)) animando = true;   // 🔄 Cambiar de lugar (js/107)   // 🪝 la cadena y el gancho de Arrastrar (js/96)
  if(typeof dibujarEfectosExplosion === 'function' && dibujarEfectosExplosion()) animando = true;
  if(typeof acidoFxDibujar === 'function' && acidoFxDibujar(z, 'aire')) animando = true;   // 🧪 el blob, las grietas y el estallido (js/158)
  if(typeof cepoDibujar === 'function' && cepoDibujar(z)) animando = true;   // 🪤 el cepo que sale del suelo y se cierra (js/157)
  if(typeof dibujarEfectosRuleta === 'function' && dibujarEfectosRuleta()) animando = true;
  if(typeof armasTitilan === 'function' && armasTitilan()) animando = true;
  if(typeof teleAnima === 'function' && teleAnima()) animando = true;   // 🔮 el halo de la Telekinesis gira (js/147)   // ✨ lo que se puede levantar titila (js/27, 2026-10-22)   // 🤺 la ruleta del Desarmar (js/62)   // 💥 la trampa que explota (js/19)
  if(typeof dibujarConfusionNumeros === 'function') dibujarConfusionNumeros();   // el objetivo al azar de la Confusión (js/20)

  // Mientras se arrastra un token en combate, una esferita con los Nitros que le quedarían al llegar a donde está el
  // mouse queda pegada al token (verde; en magenta si se pasa) — no depende del anillo del HUD (2026-09-24).
  if(arrastre && arrastre.movio && !arrastre.libre && arrastre.costo && cuentaNo2Mover() && tokens.has(arrastre.id)){
    const porCas = arrastre.costo.porCasillero, gastado = costoRuta(arrastre.ruta, porCas, Math.max(0, arrastre.ruta.length - 1), arrastre.costo.gratis, arrastre.costo.recargo, arrastre.costo.levita, arrastre.costo.ext, arrastre.costo.sprint, arrastre.costo.miedo, arrastre.costo.quien);
    const quedan = arrastre.costo.disponibles - gastado;
    const bx = arrastre.x + HEX * 0.75, by = arrastre.y - HEX * 0.75, rad = 17 / z;
    ctx.save();
    ctx.beginPath(); ctx.arc(bx, by, rad, 0, 2 * Math.PI);
    ctx.fillStyle = quedan >= 0 ? 'rgba(20,70,36,.95)' : 'rgba(90,10,86,.95)'; ctx.fill();
    ctx.strokeStyle = quedan >= 0 ? NO2_COLOR : 'rgb(226,40,214)'; ctx.lineWidth = 3 / z; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${14 / z}px "Space Mono", monospace`;
    ctx.fillText(String(quedan), bx, by - 2 / z);
    ctx.font = `700 ${8 / z}px "Space Mono", monospace`;
    ctx.fillText('No2', bx, by + 9 / z);
    ctx.restore();
  }

  // Clima del sigilo: quien tiene un personaje en sigilo ve el mapa con un
  // filtro violáceo tenue.
  if(yoEnSigilo()){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(112, 60, 190, 0.16)';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  }

  hudUbicar();
  return animando;
}

/* ⏳ El relojito de las zonas con duración (2026-11-28, dueño: «que las zonas que están en el mapa por un tiempo determinado muestren un iconito con
   un reloj de arena que muestre cuántos turnos les queda»). «⏳ N» con la cuenta de elementoTurnosQuedan (js/07, la misma con la que se borra), sobre
   un VÉRTICE de la zona (ZonaDetalle.relojVertice, P384: del borde si hay uno libre, si no uno de adentro; sin token en sus tres casillas, arriba si
   se puede, y se queda donde estaba mientras siga libre). Del tamaño de la pantalla (entre 11 y 16 px según el zoom), así se lee de cerca y de lejos.
   Lo que no cambia no se recalcula: el lugar se guarda por elemento con una firma (sus casillas, los tokens a la vista y sus casillas) y el ancho del
   texto, por texto y tamaño. */
const relojCache = new Map(), relojAnchos = new Map();
function relojOcupadas(){
  // Las casillas con un token que esta pantalla ve (los ocultos o tapados por la niebla no cuentan: no se delatan).
  const set = new Set();
  (disposicion || []).forEach(d => { const t = tokens.get(d.id); if(t) set.add(t.col + ',' + t.fila); });
  return set;
}
function relojIcono(el, celdas){
  // La casilla con el dibujo propio del elemento (la ficha de la trampa, el 🌀, el número del fuego): mejor no taparla.
  if(el.trampa && typeof trampaCentro === 'function'){ const c = trampaCentro(el); return c ? c.col + ',' + c.fila : ''; }
  if(el.portal) return celdas[0].col + ',' + celdas[0].fila;
  if(el.fuego){ const c = celdas[Math.floor(celdas.length / 2)]; return c.col + ',' + c.fila; }
  return '';
}
const relojEsquinas = c => { const p = hexCentro(c.col, c.fila); return ESQUINAS.map(([dx, dy]) => ({x: p.x + dx, y: p.y + dy})); };
function relojesDibujar(lista, z){
  if(!lista.length){ if(relojCache.size) relojCache.clear(); return; }
  const ocup = relojOcupadas(), firmaOcup = [...ocup].join(';'), vivos = new Set();
  const px = Math.max(11, Math.min(16, HEX * z * 0.3)), font = `700 ${px / z}px "Space Mono", monospace`;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  const firmaOrden = (iniciativa.orden || []).map(o => o.id).join(',');
  lista.forEach(([id, el, celdas]) => {
    vivos.add(id);
    let c = relojCache.get(id);
    // Los turnos y el texto: solo cuando cambia algo de lo que entra en la cuenta (sus turnos, el Mantenimiento, quién la puso, el orden de turnos).
    const fq = `${el.venceMant}|${el.turnos}|${mantenimientoNumero}|${el.zonaCasteadorRef || ''}|${el.trampaEstado || ''}|${el.relojModo || ''}|${el.relojDe || ''}|${firmaOrden}`;
    if(!c || c.fq !== fq){
      const q = elementoTurnosQuedan(el), sin = !q && ZonaDetalle.relojSinPuede(el);
      // Sin cero (2026-11-28): con 0 se está yendo y no se dibuja; sin contador, «⏳ –».
      c = {...(c || {}), fq, q, sin, txt: ZonaDetalle.relojMuestra(q) ? ZonaDetalle.relojTexto(q.quedan) : sin ? ZonaDetalle.RELOJ_SIN : ''};
      relojCache.set(id, c);
    }
    const q = c.q;
    c.caja = null;
    if(!c.txt) return;
    const icono = relojIcono(el, celdas);
    const firma = `${el.origen.col},${el.origen.fila},${el.rotacion || 0},${celdas.length},${celdas[0].col},${celdas[0].fila}|${icono}|${firmaOcup}`;
    if(c.firma !== firma){
      if(el.acelerador){ const m = celdas[Math.floor(celdas.length / 2)], p0 = hexCentro(m.col, m.fila); c.lugar = {x: p0.x, y: p0.y + HEX * 0.9}; }   // el Acelerador: debajo del círculo, para no tapar las flechitas
      else{
        const obst = [...ocup].map(k => { const [col, fila] = k.split(',').map(Number); return hexCentro(col, fila); });
        if(icono){ const [col, fila] = icono.split(',').map(Number); obst.push(hexCentro(col, fila)); }
        c.lugar = ZonaDetalle.relojVertice(celdas, {esquinas: relojEsquinas, obstaculos: obst, radio: HEX, previo: c.lugar || null});
      }
      c.firma = firma;
    }
    if(!c.lugar) return;
    const txt = c.txt, kw = txt + '|' + px;
    let w0 = relojAnchos.get(kw);
    if(w0 === undefined){ w0 = ctx.measureText(txt).width * z; relojAnchos.set(kw, w0); }   // (el ancho en píxeles de pantalla)
    const x = c.lugar.x, y = c.lugar.y;
    const w = (w0 + 10) / z, h = (px + 6) / z, r = 4 / z;
    // ⏳ Es un botón para quien lo puede configurar (el GM y quien lo puso): relojEn (js/06) mira esta caja.
    c.caja = puedeManipularElemento(el) ? {x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2} : null;
    const rojo = !c.sin && q && q.quedan <= 1;
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, r); else ctx.rect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = c.sin ? 'rgba(15,12,14,.62)' : rojo ? 'rgba(70,22,18,.92)' : 'rgba(15,12,14,.88)'; ctx.fill();
    if(c.sin) ctx.setLineDash([3 / z, 2 / z]);
    ctx.strokeStyle = c.sin ? 'rgba(237,227,210,.6)' : rojo ? 'rgba(255,170,120,.95)' : 'rgba(237,227,210,.9)'; ctx.lineWidth = 1.2 / z; ctx.stroke();
    if(c.sin) ctx.setLineDash([]);
    ctx.fillStyle = c.sin ? 'rgba(237,227,210,.75)' : rojo ? '#FFD2B0' : '#EDE3D2'; ctx.fillText(txt, x, y + 0.5 / z);
  });
  ctx.restore();
  if(relojCache.size > vivos.size) [...relojCache.keys()].forEach(k => { if(!vivos.has(k)) relojCache.delete(k); });
  if(relojAnchos.size > 200) relojAnchos.clear();
}
// ⏳ ¿Hay un relojito-botón en ese punto del mundo? (2026-11-28) → el id del elemento, o null. Solo los que esta pantalla puede configurar.
function relojEn(x, y){
  let hit = null;
  relojCache.forEach((c, id) => { const b = c.caja; if(b && x >= b.x0 - 2 && x <= b.x1 + 2 && y >= b.y0 - 2 && y <= b.y1 + 2 && elementos.has(id)) hit = id; });
  return hit;
}
function tokenEn(x, y){
  for(let i = disposicion.length - 1; i >= 0; i--){
    const d = disposicion[i];
    const v = visibles.get(d.id) || d;
    if(Math.hypot(v.x - x, v.y - y) <= d.radio + 3) return d.id;
  }
  return null;
}


// 🪤 La ficha redonda de una trampa (dueño, 2026-10-08: «un token redondo con una trampa de osos»), como la del arma en el piso: un cepo abierto
// visto un poco de costado — el aro de las mandíbulas con los dientes para arriba, el plato al medio y los resortes a los costados.
// Armada: borde dorado; disparada: roja, con una ✖ encima.
function trampaFichaDibujar(p, z, disp){
  const R = HEX * 0.62, r = R * 0.6, cy = r * 0.2, ry = r * 0.45, metal = disp ? '#C79C97' : '#DAD5CD';
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(28,24,26,.92)'; ctx.fill();
  ctx.lineWidth = 3 / z; ctx.strokeStyle = disp ? '#E85A50' : '#FFC83C'; ctx.stroke();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = metal; ctx.strokeStyle = metal; ctx.lineJoin = 'round';
  const dientes = desde => { for(let i = 1; i <= 4; i++){   // los dientes de una mandíbula, para arriba
    const a = desde + i * Math.PI / 5, x = Math.cos(a) * r, y = cy + Math.sin(a) * ry, w = r * 0.13;
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x, y - r * 0.42); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
  } };
  dientes(Math.PI);   // la de atrás
  ctx.lineWidth = r * 0.11;
  [-1, 1].forEach(s => {   // los resortes: una barra con dos vueltas
    ctx.beginPath(); ctx.moveTo(s * r, cy); ctx.lineTo(s * r * 1.5, cy); ctx.stroke();
    [1.2, 1.38].forEach(k => { ctx.beginPath(); ctx.ellipse(s * r * k, cy, r * 0.06, r * 0.15, 0, 0, Math.PI * 2); ctx.stroke(); });
  });
  ctx.lineWidth = r * 0.14;
  ctx.beginPath(); ctx.ellipse(0, cy, r, ry, 0, 0, Math.PI * 2); ctx.stroke();   // el aro
  ctx.beginPath(); ctx.ellipse(0, cy, r * 0.3, ry * 0.32, 0, 0, Math.PI * 2); ctx.fillStyle = '#8F8A84'; ctx.fill();   // el plato
  ctx.lineWidth = r * 0.06; ctx.stroke(); ctx.fillStyle = metal;
  dientes(0);   // la de adelante
  if(disp){
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${R * 0.9}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255,106,96,.95)'; ctx.fillText('✖', 0, R * 0.04);
  }
  ctx.restore();
}

// Un brillo claro detrás de los botones de un elemento seleccionado (manija, 📌, ⚙, 🔁), para que no se pierdan
// sobre una imagen cargada (2026-12-16, dueño: «los botones se pierden un poco entre tanto gráfico»).
function elemBotonHalo(x, y, z, r){
  const R = (r + 9) / z, gr = ctx.createRadialGradient(x, y, r * 0.6 / z, x, y, R);
  gr.addColorStop(0, 'rgba(255,248,225,.95)'); gr.addColorStop(0.45, 'rgba(255,240,200,.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, 2 * Math.PI); ctx.fillStyle = gr; ctx.fill(); ctx.restore();
}
