/* ---------- 🦟 La Nube de mosquitos del Summoner (2026-12-06, dueño) ----------
   Solo el dibujo; la habilidad (3 SP, permanente, se mueve con sus No2, pega al empezar el turno del summoner con la diferencia entre su Ef.Esp y la
   Constitución, −1 al PdG adentro, sin fuego amigo) está en docs/lista-de-diseno.md.
   Una zona es nube de mosquitos si su estado lleva `superficie: 'mosquitos'` o si se llama «Nube de mosquitos…».
   Referencia del dueño: las bandadas de estorninos (las «murmuraciones»), una masa que cambia de forma todo el tiempo. Cada mosquito sigue las
   tres reglas de las bandadas (Reynolds): no chocar con los vecinos, ir hacia donde van y no alejarse del grupo, mirando solo a unos 7 cercanos;
   además, dos «imanes» que pasean despacio por la flor tiran de la masa (se estira, se dobla, se parte y se vuelve a juntar) y una fuerza suave la
   ata a sus casillas.
     🌪 Aparece: sale como un chorro desde quien la lanzó (o desde arriba) y se abre sobre su flor.
     🚶 Se mueve: las casillas cambian y la masa las sigue: se alarga hacia donde va y la cola llega después (no hace falta nada más).
     🦟 Pica: `mosquitosPicar(elId, tokenId)` la cierra un instante sobre ese token, como un puño, y la vuelve a abrir.
     💨 Se va o la queman: se dispersa en todas direcciones y se apaga (js/149).
   La simulación vive en cada pantalla (nada en Firebase): cada una ve su propia bandada, con la misma forma general. */
function esMosquitos(el){
  if(!el || !el.zona) return false;
  if(typeof superficieDe === 'function' && superficieDe(el) === 'mosquitos') return true;
  return /^nube de mosquitos/i.test(String(el.zonaNombre || '').trim());
}
const MOSQ_N = 320;                     // cuántos mosquitos (por nube)
const MOSQ_APARECE = 1600;              // ms que dura el chorro del principio
const MOSQ_PICA = 2200;                 // ms que dura el puño
const MOSQ_SE_VA_MS = 1800;
const mosqNubes = new Map();
const mosqEncima = [];                  // las que se dibujaron en el piso en este cuadro: falta su parte de arriba            // id → {x, y, vx, vy (Float32Array), t, imanes, pica, nace}
let mosqSemilla = 1;
const mosqAzar = () => { mosqSemilla = (mosqSemilla * 16807) % 2147483647; return (mosqSemilla - 1) / 2147483646; };

function mosqCentros(celdas){ return celdas.map(c => hexCentro(c.col, c.fila)); }
function mosqDesde(el, cx, cy){
  let est = {}; try{ est = JSON.parse(el.zonaEstado || '{}') || {}; }catch(err){}
  if(est.desde && typeof est.desde.col === 'number') return hexCentro(est.desde.col, est.desde.fila);
  const ref = el.zonaCasteadorRef || '';
  if(ref && typeof tokens !== 'undefined'){
    for(const [id, t] of tokens){ if(id === ref || t.fichaId === ref || t.creepId === ref) return hexCentro(t.col, t.fila); }
  }
  return {x: cx, y: cy - HEX * 5};
}
function mosqNueva(el, ps, cx, cy, chorro){
  const N = MOSQ_N, n = {x: new Float32Array(N), y: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N), iman: new Uint8Array(N),
    fase: new Float32Array(N), t: performance.now(), sem: Math.random() * 1000, pica: null, nace: chorro ? performance.now() : 0};
  const o = chorro ? mosqDesde(el, cx, cy) : null;
  for(let i = 0; i < N; i++){
    const a = mosqAzar() * Math.PI * 2;
    if(o){   // todos juntos en la mano de quien la lanzó, ya saliendo hacia la flor
      const r = Math.sqrt(mosqAzar()) * HEX * 0.45, d = Math.atan2(cy - o.y, cx - o.x) + (mosqAzar() - 0.5) * 0.6, v = HEX * (2.5 + mosqAzar() * 2);
      n.x[i] = o.x + Math.cos(a) * r; n.y[i] = o.y + Math.sin(a) * r; n.vx[i] = Math.cos(d) * v; n.vy[i] = Math.sin(d) * v;
    } else {
      const p = ps[Math.floor(mosqAzar() * ps.length)], r = mosqAzar() * HEX * 0.8;
      n.x[i] = p.x + Math.cos(a) * r; n.y[i] = p.y + Math.sin(a) * r; n.vx[i] = Math.cos(a + 1.6) * HEX; n.vy[i] = Math.sin(a + 1.6) * HEX;
    }
    n.iman[i] = i % 2; n.fase[i] = mosqAzar() * 6.28;
  }
  return n;
}
// Los dos imanes: pasean por la flor en curvas lentas (Lissajous), cada uno con su ritmo.
function mosqImanes(n, cx, cy, radio, ahora){
  const t = (ahora + n.sem * 1000) / 1000, r = radio * 0.8;
  return [   // cada uno da vueltas por la flor a su ritmo, y gira la bandada que arrastra (signo: hacia dónde)
    {x: cx + Math.sin(t * 0.71) * r, y: cy + Math.cos(t * 0.53 + 1.3) * r * 0.9, giro: 1},
    {x: cx + Math.sin(t * 0.47 + 2.1) * r * 0.9, y: cy + Math.cos(t * 0.83 + 0.4) * r, giro: -1},
  ];
}
// Un paso de la bandada.
function mosqPaso(n, ps, cx, cy, radio, dt, ahora){
  const N = MOSQ_N, H = HEX, vecR = H * 0.75, sepR = H * 0.24, vmax = H * 3.2, vmin = H * 1.1;
  const im = mosqImanes(n, cx, cy, radio, ahora);
  const vj = n.viaje;   // 🐝 viajando: los imanes en fila (adelante y atrás) y la atadura a una línea, no a la flor
  if(vj){ const L = H * 1.1 * vj.k; [[1.0, 0], [-1.2, 1]].forEach(([s, i]) => { im[i].x = im[i].x * (1 - vj.k) + (cx + vj.ux * L * s) * vj.k; im[i].y = im[i].y * (1 - vj.k) + (cy + vj.uy * L * s) * vj.k; im[i].giro *= 1 - vj.k * 0.75; });
    if(vj.k > 0.45){ const lin = []; for(let s = -2.2; s <= 1.01; s += 0.55) lin.push({x: cx + vj.ux * H * s * vj.k, y: cy + vj.uy * H * s * vj.k}); ps = lin; } }
  // la grilla para buscar vecinos rápido
  const celda = vecR, g = new Map();
  for(let i = 0; i < N; i++){ const k = Math.floor(n.x[i] / celda) + ',' + Math.floor(n.y[i] / celda); let l = g.get(k); if(!l) g.set(k, l = []); l.push(i); }
  let pica = null;
  if(n.pica){ const k = (ahora - n.pica.t0) / MOSQ_PICA; if(k >= 1) n.pica = null; else pica = {x: n.pica.x, y: n.pica.y, k}; }
  { let sx = 0, sy = 0; for(let i = 0; i < N; i++){ sx += n.x[i]; sy += n.y[i]; } n.mx = sx / N; n.my = sy / N; }
  const nace = n.nace ? Math.min(1, (ahora - n.nace) / MOSQ_APARECE) : 1;
  if(nace >= 1) n.nace = 0;
  for(let i = 0; i < N; i++){
    const xi = n.x[i], yi = n.y[i], gx = Math.floor(xi / celda), gy = Math.floor(yi / celda);
    let cnt = 0, ax = 0, ay = 0, mx = 0, my = 0, sx = 0, sy = 0;
    for(let a = -1; a <= 1; a++) for(let b = -1; b <= 1; b++){
      const l = g.get((gx + a) + ',' + (gy + b)); if(!l) continue;
      for(const j of l){
        if(j === i) continue;
        const dx = n.x[j] - xi, dy = n.y[j] - yi, d2 = dx * dx + dy * dy;
        if(d2 > vecR * vecR) continue;
        if(d2 < sepR * sepR){ const d = Math.sqrt(d2) || 0.01; sx -= dx / d * (1 - d / sepR); sy -= dy / d * (1 - d / sepR); }   // no chocar: con todos
        if(cnt < 7){ ax += n.vx[j]; ay += n.vy[j]; mx += n.x[j]; my += n.y[j]; cnt++; }   // como los estorninos: unos 7 vecinos
      }
    }
    let fx = 0, fy = 0;
    if(cnt){
      fx += (ax / cnt - n.vx[i]) * 1.6 + (mx / cnt - xi) * 0.5;   // ir como los vecinos, y hacia ellos
      fy += (ay / cnt - n.vy[i]) * 1.6 + (my / cnt - yi) * 0.5;
    }
    fx += sx * H * 14; fy += sy * H * 14;                         // no chocar
    const m = im[n.iman[i]];                                     // el imán que le toca
    { const dx = m.x - xi, dy = m.y - yi, d = Math.hypot(dx, dy) || 0.01;
      fx += dx * 0.55; fy += dy * 0.55;
      const gi = Math.min(1, d / H) * H * 1.0;
      fx += -dy / d * m.giro * gi; fy += dx / d * m.giro * gi; }
    fx += (n.mx - xi) * 0.12; fy += (n.my - yi) * 0.12;   // y toda la bandada se busca: las partes que se separan vuelven   // el remolino: la masa se enrosca y se estira
    // atada a sus casillas: si se fue de la flor, vuelve a la casilla más cercana
    let pm = ps[0], dm = Infinity;
    for(const p of ps){ const d = (p.x - xi) * (p.x - xi) + (p.y - yi) * (p.y - yi); if(d < dm){ dm = d; pm = p; } }
    dm = Math.sqrt(dm);
    if(dm > H * 0.7){ const f = (dm - H * 0.7) * 11; fx += (pm.x - xi) / dm * f; fy += (pm.y - yi) / dm * f; }
    if(pica){   // 🦟 el puño: se cierra sobre el token y se vuelve a abrir
      const cierra = pica.k < 0.55 ? 1 : 0, dx = pica.x - xi, dy = pica.y - yi, d = Math.hypot(dx, dy) || 0.01;
      if(cierra){ const q = Math.min(1, pica.k / 0.15); fx = fx * (1 - q * 0.8) + dx * 16 * q - n.vx[i] * 2 * q; fy = fy * (1 - q * 0.8) + dy * 16 * q - n.vy[i] * 2 * q;
        if(d < H * 0.45){ fx -= dy / d * H * 22; fy += dx / d * H * 22; } }   // se le tiran todos encima y lo rodean
      else if(pica.k < 0.68 && d < H * 1.2){ fx -= dx / d * H * 24; fy -= dy / d * H * 24; }                   // y se abren de golpe
    }
    const sueltos = nace < 0.55 ? 0.15 : 1;   // en el chorro casi no se miran entre ellos: vuelan derecho
    if(nace < 1){   // el chorro: van hacia la flor y frenan al llegar (sin pasarse de largo)
      const pd = ps[i % ps.length], dx = pd.x + Math.cos(n.fase[i]) * H * 0.4 - xi, dy = pd.y + Math.sin(n.fase[i]) * H * 0.4 - yi, d = Math.hypot(dx, dy) || 0.01, quiere = Math.min(vmax * 1.8, d * 2.2), w = nace < 0.55 ? 1 : (1 - nace) / 0.45;
      fx = fx * (1 - w + w * sueltos) + ((dx / d) * quiere - n.vx[i]) * 4 * w; fy = fy * (1 - w + w * sueltos) + ((dy / d) * quiere - n.vy[i]) * 4 * w;
    }
    n.vx[i] += fx * dt; n.vy[i] += fy * dt;
    const v = Math.hypot(n.vx[i], n.vy[i]) || 0.01, tope = pica ? vmax * 2 : (nace < 1 ? vmax * 1.8 : vmax);
    if(v > tope){ n.vx[i] *= tope / v; n.vy[i] *= tope / v; }
    else if(v < vmin){ n.vx[i] *= vmin / v; n.vy[i] *= vmin / v; }
    n.x[i] += n.vx[i] * dt; n.y[i] += n.vy[i] * dt;
  }
}
// Los mosquitos: un trazo cortito en la dirección en que vuelan, con un aleteo (el ala que se ve y no se ve).
function mosqPintar(xs, ys, vxs, vys, fases, N, z, alfa, ahora, parte){   // parte: 'piso' (la sombra), 'aire' (los mosquitos) o las dos
  const L = Math.max(3 / z, HEX * 0.058), lw = Math.max(1.5 / z, HEX * 0.026);
  ctx.save();
  ctx.lineCap = 'round';
  if(parte !== 'piso'){
  // la neblina de la masa: un velo pardo donde hay muchos (se nota la forma aunque el fondo sea oscuro)
  ctx.fillStyle = `rgba(150,136,104,${(0.03 * alfa).toFixed(3)})`;
  const rv = HEX * 0.32;
  for(let i = 0; i < N; i += 2){ ctx.beginPath(); ctx.arc(xs[i], ys[i], rv, 0, 6.2832); ctx.fill(); }
  }
  if(parte !== 'aire'){
  // la sombra en el piso, apenas corrida: le da cuerpo
  ctx.strokeStyle = `rgba(0,0,0,${(0.22 * alfa).toFixed(3)})`; ctx.lineWidth = lw * 2; ctx.beginPath();
  for(let i = 0; i < N; i++){ const x = xs[i] + HEX * 0.1, y = ys[i] + HEX * 0.16; ctx.moveTo(x, y); ctx.lineTo(x + 0.01, y); }
  ctx.stroke();
  }
  if(parte === 'piso'){ ctx.restore(); return; }
  const t = ahora / 1000;
  for(const ala of [0, 1]){   // el aleteo: la mitad de las veces se ve el ala (más corto y más claro)
    const seg = [];
    for(let i = 0; i < N; i++){
      const aleteo = Math.sin(t * 38 + fases[i]) > 0 ? 1 : 0;
      if(aleteo !== ala) continue;
      const v = Math.hypot(vxs[i], vys[i]) || 1, ux = vxs[i] / v, uy = vys[i] / v, l = ala ? L * 0.6 : L;
      seg.push(xs[i] - ux * l * 0.5, ys[i] - uy * l * 0.5, xs[i] + ux * l * 0.5, ys[i] + uy * l * 0.5);
    }
    const trazar = () => { ctx.beginPath(); for(let k = 0; k < seg.length; k += 4){ ctx.moveTo(seg[k], seg[k + 1]); ctx.lineTo(seg[k + 2], seg[k + 3]); } ctx.stroke(); };
    ctx.strokeStyle = `rgba(214,200,164,${((ala ? 0.3 : 0.22) * alfa).toFixed(3)})`; ctx.lineWidth = lw * 2; trazar();   // el borde claro
    ctx.strokeStyle = ala ? `rgba(60,52,44,${(0.9 * alfa).toFixed(3)})` : `rgba(14,11,9,${alfa.toFixed(3)})`; ctx.lineWidth = lw; trazar();
  }
  ctx.restore();
}
/* ---------- 🦟 La Nube como invocación (2026-12-06, dueño: «no se traslada, no se blinkea de spot a spot, sino que se va a ir moviendo como cualquier
   otro token») ----------
   La habilidad (comun/skills-clase.js `summoner-nube-mosquitos`) invoca un token propio (vida, No2, Agilidad) y, al aparecer, `mosqZonaPoner` arma su
   zona: una flor con el duelo de las zonas (js/112: el Especial del summoner —lo tira él cada vez, `tiraSuya`— contra la Constitución; si no
   resiste, la diferencia como daño), que late al empezar el turno del summoner (`alEmpezar`, P432) y no toca a sus aliados. `nube` en su zonaEstado
   = el ref de la invocación: así la zona sabe de qué token es.
   - Se mueve: el token camina como cualquiera (js/157) y la bandada lo sigue paso a paso (`mosqBase`: el centro de la flor es donde se dibuja el
     token); al terminar, quien lo movió corre la zona a la casilla nueva (`mosqZonaSeguir`, desde js/07 moverToken).
   - Se va (la matan, la desinvocan): se borra su zona (`mosqZonaHuerfana`, desde js/09) y la bandada se dispersa (js/149). */
const MOSQ_VIAJE_V = 2.4;   // 🐝 la bandada viajando: casi 1,4 casillas por segundo (un token caminando, unas 3,5)
const MOSQ_TURNOS = 99;   // la zona dura lo que dure la Nube (las reglas: hasta 99 turnos; se borra cuando se va el token)
function mosqRefDe(el){ try{ return String((JSON.parse(el.zonaEstado || '{}') || {}).nube || ''); }catch(err){ return ''; } }
function mosqTokenDe(el){
  const ref = mosqRefDe(el);
  if(!ref) return null;
  for(const [id, t] of tokens) if(t.fichaId === ref) return id;
  return null;
}
function mosqZonaDe(ref){
  let z = null;
  elementos.forEach(el => { if(!z && el && el.zona && esMosquitos(el) && mosqRefDe(el) === ref) z = el; });
  return z;
}
// 🦟 La Nube no ocupa lugar (dueño, 2026-12-06: «algo intermedio entre un token y una zona»): puede quedar encima de otros y los otros encima de
// ella; pasa entre los rivales y no da ni recibe ataques de oportunidad. Sí se la puede golpear (no es etérea) y la frenan Sólidos y paredes.
function nubeSinLugar(t){ const v = t && vinculo(t); return !!(t && t.fichaId && ((v && v.resumen && v.resumen.anim === 'mosquitos') || mosqZonaDe(String(t.fichaId)))); }   // (su resumen la nombra: js/154 igual)
// 🦟 Se la agarra desde cualquier casilla de su flor (dueño, 2026-12-07): el clic en una casilla vacía de la flor de una Nube que esta pantalla mueve
// es como el clic en su token (js/06): se arrastra la Nube entera, corrida lo mismo que el mouse.
function nubeAgarrableEn(m){
  const c = mundoAHex(m.x, m.y);
  let hit = null;
  elementos.forEach(el => {
    if(hit || !el || !el.zona || !el.origen || !mosqRefDe(el)) return;
    const tid = mosqTokenDe(el), t = tid && tokens.get(tid);
    if(!t || !(typeof puedoMover === 'function' && puedoMover(t))) return;
    if(celdasDeElemento(el).some(x => x.col === c.col && x.fila === c.fila)) hit = tid;
  });
  return hit;
}
// 🦟 Se le pega desde su flor (dueño, 2026-12-07, la B): la distancia a la Nube es a la casilla más cercana de su flor (adentro, 0), y un clic en
// cualquier casilla de su flor sin otro token la elige de objetivo (js/13 elegir objetivo y su alcance).
function nubeFlorDe(t){ const el = t && t.fichaId && nubeSinLugar(t) ? mosqZonaDe(String(t.fichaId)) : null; return el && el.origen ? celdasDeElemento(el) : null; }
function distanciaAObjetivo(mio, t){
  const d = distanciaHex({col: mio.col, fila: mio.fila}, {col: t.col, fila: t.fila});
  const cs = nubeFlorDe(t);
  return cs ? Math.min(d, ...cs.map(c => distanciaHex({col: mio.col, fila: mio.fila}, c))) : d;
}
function nubeEnFlor(h){
  for(const [id, t] of tokens){ const cs = nubeFlorDe(t); if(cs && cs.some(c => c.col === h.col && c.fila === h.fila)) return id; }
  return null;
}
// 🦟 −1 PdG a los rivales adentro (dueño, 2026-12-07): quien ataca desde adentro de la flor de una Nube que le es rival tira el PdG con −1 (una sola, aunque
// haya dos Nubes encima). Lo suma js/13 al armar el duelo (`mosquitos`, comun/duelo.js).
function nubeRestaPdg(t){
  if(!t) return 0;
  let n = 0;
  elementos.forEach(el => {
    if(n || !el || !el.zona || !el.origen || !mosqRefDe(el) || !(typeof zonaAplicaA === 'function' && zonaAplicaA(el, t))) return;
    if(celdasDeElemento(el).some(c => c.col === t.col && c.fila === t.fila)) n = 1;
  });
  return n;
}
// 💨 El viento (js/13 despejarEn, el que despeja: vendaval, ráfaga…; dueño, 2026-12-07): si sopla la casilla del centro de la Nube, la dispersa entera
// (la Nube muere: su vida a 0, y el vigilante de js/54 saca el token y con él la zona); si toca solo los bordes, no le hace nada.
function nubeVientoEn(celdas, nombre){
  elementos.forEach(el => {
    if(!el || !el.zona || !el.origen || !mosqRefDe(el) || !celdas.has(nbPack(el.origen.col, el.origen.fila))) return;
    nubeDisipar(el, nombre);
  });
}
async function nubeDisipar(el, nombre){
  const ref = mosqRefDe(el), [fichaId, invId] = ref.split(SEP_INVOCACION), quien = nombre || 'El viento';
  try{
    let hizo = false;
    await editarPersonajeMapa(fichaId, S => { const iv = (S.invocaciones || []).find(i => i.id === invId); if(!iv || num(iv.hp) <= 0) return false; iv.hp = 0; hizo = true; return true; });
    if(!hizo) return;
    toast(`💨 ${quien} sopló el centro de la Nube de mosquitos: se dispersó`);
    try{ mesaLinea(`💨 ${quien} sopló el centro de la Nube de mosquitos: se dispersó`, 'recordatorio'); }catch(err){}
  }catch(err){ console.error('🦟 No se pudo dispersar la Nube:', err); toast('💨 La Nube de mosquitos se dispersa (le tocó el centro), pero no se pudo hacer solo: bajale la vida a 0 a mano'); }
}
// La invocación recién puesta (js/13 invocacionDeHabilidad): su zona, o la corre si ya tenía (la volvieron a invocar).
function mosqZonaPoner(msg, h){
  const ya = mosqZonaDe(String(msg.ref || ''));
  if(ya){ mosqZonaSeguir(null, h.col, h.fila, ya); return; }
  crearElementoZona(h, {
    radio: 1, turnos: MOSQ_TURNOS, nombre: 'Nube de mosquitos', color: '#4A4436', alfa: 0, aviso: '🦟 La Nube de mosquitos se queda hasta que la maten',
    casteadorRef: msg.fichaId || '', casteadorTipo: 'pj',
    estado: {duelo: true, alEmpezar: true, tiraSuya: true, nube: String(msg.ref || '').slice(0, 90), drenaPct: 50,   // 🩸 la mitad del daño, al summoner (P474)
      ...(num(msg.picaBono) ? {tiraBono: Math.min(9, Math.round(num(msg.picaBono)))} : {})},   // ⬆ nivel 2: +3 a la tirada
    resistStat: 'con', tiraStat: 'dmgesp', tiraValor: 0, danoDif: true, ignoraDef: true, danoTipo: 'físico', directo: true,   // (dueño, 2026-12-07: «la defensa normal no para a los mosquitos, solamente la diferencia de tirada»)
    inmediata: true, altura: 'ambos',
    alCrear: id => { if(typeof zonaDueloAlCrear === 'function') zonaDueloAlCrear(id); },
  });
}
/* 🦟 La Nube pica a los que atraviesa (dueño, 2026-12-06: «el mismo efecto, pero a la inversa: cuando la nube tiene un token dentro, se triggerea
   el daño; y mientras permanece adentro, aunque se mueva, no se vuelve a triggerear»). Al moverse, cada rival que su flor tapó en alguna casilla del
   camino y que no estaba adentro al salir tiene su duelo, uno por movimiento (como quien entra caminando a una zona quieta). Los que ya estaban adentro
   y siguen, nada. Lo arma la pantalla que la movió, como la tanda de cuando aparece (zonaDueloLanzar, js/112), al terminar de caminar. */
function mosqBarridos(el, celdas){
  if(!el || !el.origen || !Array.isArray(celdas) || celdas.length < 2 || typeof zonaDueloAfectados !== 'function') return [];
  const en = c => new Set(zonaDueloAfectados({...el, origen: {col: c.col, fila: c.fila}}));
  const antes = en(celdas[0]), ids = new Set();
  for(const c of celdas.slice(1)) en(c).forEach(id => { if(!antes.has(id)) ids.add(id); });
  return [...ids];
}
// Quien movió la Nube (js/07 moverToken, ya guardado el movimiento): la zona va a la casilla nueva (y pica a los que atravesó: `celdas`, el camino).
async function mosqZonaSeguir(tokenId, col, fila, zona, celdas){
  const t = tokenId ? tokens.get(tokenId) : null;
  const el = zona || (t && t.fichaId ? mosqZonaDe(t.fichaId) : null);
  if(!el || !el.origen || (el.origen.col === col && el.origen.fila === fila)) return;
  const antes = {...el.origen};
  const pica = mosqBarridos(el, Array.isArray(celdas) && celdas.length > 1 ? celdas : [antes, {col, fila}]);
  el.origen = {col, fila}; pedirDibujo();
  try{ await coleccionElementos().doc(el.id).update({origen: {col, fila}}); }
  catch(err){ el.origen = antes; console.error('🦟 La zona de la Nube no pudo seguirla:', err); toast('🦟 La zona de la Nube de mosquitos no se pudo mover: moverla a mano'); return; }
  if(!pica.length) return;
  const cam = tokenId && typeof caminatas !== 'undefined' ? caminatas.get(tokenId) : null, falta = cam ? Math.max(0, cam.fin - performance.now()) : 0;
  setTimeout(() => { const e2 = elementos.get(el.id); if(e2) zonaDueloLanzar(e2, pica.filter(id => tokens.has(id))); }, falta + 400);   // (cuando llegó)
}
// Se fue el token (js/09): su zona también (la borra quien la puso o el GM).
function mosqZonaHuerfana(fichaId){
  const el = fichaId && mosqZonaDe(String(fichaId));
  if(!el || !(soyGM || el.duenoUid === fbUsuario.uid)) return;
  setTimeout(() => {   // (que no sea un token que se rehízo: si volvió, se queda)
    if([...tokens.values()].some(t => t.fichaId === fichaId) || !elementos.has(el.id)) return;
    coleccionElementos().doc(el.id).delete().catch(err => console.error('🦟 No se pudo borrar la zona de la Nube:', err));
  }, 1500);
}
// El centro de la bandada: donde se dibuja su token (caminando, js/157), con sus casillas alrededor.
function mosqBase(el, ps){
  const tid = mosqTokenDe(el), t = tid && tokens.get(tid);
  if(!t || !el.origen) return {ps, camina: false};
  const vt = typeof caminataPosToken === 'function' ? caminataPosToken(tid) : null, b = vt || hexCentro(t.col, t.fila), o = hexCentro(el.origen.col, el.origen.fila);
  return {ps: ps.map(p => ({x: p.x - o.x + b.x, y: p.y - o.y + b.y})), camina: !!vt || t.col !== el.origen.col || t.fila !== el.origen.fila};
}
function mosquitosSuperficie(el, celdas, z){
  const id = el.id || el._id || '';
  if(!id || !celdas.length) return {anima: false, sinBorde: true};
  const mb = mosqBase(el, mosqCentros(celdas)), ps = mb.ps;
  const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length, cy = ps.reduce((s, p) => s + p.y, 0) / ps.length;
  const radio = Math.max(HEX, ...ps.map(p => Math.hypot(p.x - cx, p.y - cy)));
  const ahora = performance.now();
  let n = mosqNubes.get(id);
  if(!n){
    const creado = el.creado && el.creado.toMillis ? el.creado.toMillis() : Date.now();
    const chorro = performance.now() > 4000 && Date.now() - creado < 5000 && !zonaQuieta();
    n = mosqNueva(el, ps, cx, cy, chorro);
    mosqNubes.set(id, n);
  }
  n.ultimo = el;
  // 🦟 La Nube camina (js/157): con «Menos animaciones», la bandada va corrida entera con ella; si no, la persigue a su propio paso (abajo).
  if(zonaQuieta() && n.lx !== undefined && (cx !== n.lx || cy !== n.ly)){ const dx = cx - n.lx, dy = cy - n.ly; for(let i = 0; i < MOSQ_N; i++){ n.x[i] += dx; n.y[i] += dy; } }
  if(zonaQuieta() || n.lx === undefined){ n.lx = cx; n.ly = cy; }
  // ⬡ La línea punteada de sus casillas, como las demás zonas (dueño, 2026-12-06: «para entender exactamente dónde afecta»)
  if(typeof casillasPunteado === 'function' && !mb.camina) casillasPunteado(celdas, z, Math.max(0.85, Math.min(1.35, Math.sqrt(z))), '#c8b88e');
  if(zonaQuieta()){   // con «Menos animaciones»: quieta, repartida en la flor
    mosqPintar(n.x, n.y, n.vx, n.vy, n.fase, MOSQ_N, z, 1, 0, 'piso');
    mosqEncima.push({n, z, t: 0});
    return {anima: false, sinBorde: true};
  }
  const dt = Math.min(0.05, (ahora - n.t) / 1000); n.t = ahora;
  /* 🐝 La bandada persigue al token a su propio paso (dueño, 2026-12-07: «el token avanza a la velocidad normal, pero la nube se queda atrás… la persigue
     cambiando de forma mientras se desplaza de manera lineal hasta que alcanza al token y se reinstala alrededor»): su centro (n.lx, n.ly) va hacia el
     del token a MOSQ_VIAJE_V; mientras viaja, la flor se vuelve un chorizo en la dirección en que va (mosqPaso, n.viaje) y al llegar vuelve a girar. */
  { const dx = cx - n.lx, dy = cy - n.ly, d = Math.hypot(dx, dy), paso = MOSQ_VIAJE_V * HEX * dt;
    if(d > paso){ n.lx += dx / d * paso; n.ly += dy / d * paso; } else { n.lx = cx; n.ly = cy; }
    n.viaje = d > HEX * 0.25 ? {ux: dx / d, uy: dy / d, k: Math.min(1, d / (HEX * 1.5))} : null; }
  const psL = n.lx === cx && n.ly === cy ? ps : ps.map(p => ({x: p.x - cx + n.lx, y: p.y - cy + n.ly}));
  if(dt > 0.004) mosqPaso(n, psL, n.lx, n.ly, radio, dt, ahora);
  mosqPintar(n.x, n.y, n.vx, n.vy, n.fase, MOSQ_N, z, 1, ahora, 'piso');   // en el piso, la sombra
  mosqEncima.push({n, z, t: ahora});                                         // los mosquitos vuelan: van encima de los tokens (mosquitosEncima)
  return {anima: true, sinBorde: true};
}
// 🦟 Los mosquitos, encima de los tokens (js/05 la llama después de dibujarlos): así el puño tapa al que pica, y solo las nubes que esta
// pantalla dibujó en el piso (lo que no ve, no sale).
function mosquitosEncima(){
  if(!mosqEncima.length) return false;
  mosqEncima.forEach(e => mosqPintar(e.n.x, e.n.y, e.n.vx, e.n.vy, e.n.fase, MOSQ_N, e.z, 1, e.t, 'aire'));
  mosqEncima.length = 0;
  return false;
}
// 🦟 Pica a un token (lo llamará la habilidad al empezar el turno del summoner; hoy, a mano o desde una prueba).
function mosquitosPicar(elId, tokenId){
  const n = mosqNubes.get(elId), t = typeof tokens !== 'undefined' && tokens.get(tokenId);
  if(!n || !t) return false;
  const p = hexCentro(t.col, t.fila);
  n.pica = {x: p.x, y: p.y, t0: performance.now()};
  if(typeof pedirDibujo === 'function') pedirDibujo();
  return true;
}
// 💨 Al irse (js/149): se lleva la última foto de la bandada y la dispersa.
function mosquitosSeVaPreparar(f){
  const id = f.el && (f.el.id || f.el._id), n = id && mosqNubes.get(id);
  f.ms = MOSQ_SE_VA_MS;
  if(!n){ f.mosq = null; return; }
  mosqNubes.delete(id);
  const N = MOSQ_N, x = Float32Array.from(n.x), y = Float32Array.from(n.y), vx = new Float32Array(N), vy = new Float32Array(N);
  for(let i = 0; i < N; i++){   // cada uno sigue para donde iba, más hacia afuera, y más rápido
    const dx = x[i] - f.cx, dy = y[i] - f.cy, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx) + (mosqAzar() - 0.5) * 1.2, v = HEX * (2.5 + mosqAzar() * 3.5);
    vx[i] = n.vx[i] * 0.6 + Math.cos(a) * v; vy[i] = n.vy[i] * 0.6 + Math.sin(a) * v;
  }
  f.mosq = {x, y, vx, vy, fase: n.fase};
}
function mosquitosSeVaDibujar(f, k, z){
  const m = f.mosq; if(!m) return;
  const s = (performance.now() - f.t0) / 1000, N = MOSQ_N;
  const xs = new Float32Array(N), ys = new Float32Array(N);
  for(let i = 0; i < N; i++){ xs[i] = m.x[i] + m.vx[i] * s * (1 + s * 0.6); ys[i] = m.y[i] + m.vy[i] * s * (1 + s * 0.6); }
  mosqPintar(xs, ys, m.vx, m.vy, m.fase, N, z, Math.max(0, 1 - k * k), performance.now());
}
// Las nubes que ya no están se olvidan (cada 10 s).
setInterval(() => { mosqNubes.forEach((n, id) => { if(typeof elementos !== 'undefined' && !elementos.has(id)) mosqNubes.delete(id); }); }, 10000);
