/* ---------- 🌱 La Raíz Tentacular del Summoner (2026-12-06, dueño) ----------
   Solo el dibujo; la habilidad (3 SP, una casilla a la vista dentro del Rango, Ataque Tipo 4 con el Especial como PdG o Atrapar con el Especial contra la
   Fuerza; «Ayudar» al atrapado, a mano) está en docs/lista-de-diseno.md.
   Referencias: Evard's Black Tentacles (D&D / Baldur's Gate 3), Undertow (D&D), Creeping Tendrils (Duet Night Abyss), The Forgotten One (Warcraft III).
     💥 raizAtaca(tokenId): el piso se raja al lado del token, brota el tentáculo ondulando, se arquea hacia atrás, le da un latigazo (golpe y polvo)
        y se mete en la grieta, que se cierra.
     🌀 raizAtrapa(tokenId): brota y se le enrosca en espiral; queda apretándolo, con un latido, hasta raizSuelta(tokenId).
     🍂 raizSuelta(tokenId): se desenrosca y se hunde en el piso.
   Se dibuja encima de los tokens (js/05 → raizDibujar), solo si esta pantalla ve al token. Lo dispara la habilidad (2026-12-06, programada):
     · el latigazo: cada duelo de una habilidad con `anim: 'raiz'` (Duelo.lista) cuando se resuelve el contacto —pegue o no—, salvo un Atrapar que
       pegó (raizVigilar, abajo; uno por duelo, solo los recientes);
     · el agarre: el estado Inmovilizado con `soltar.visual: 'raiz'` (lo público: `atrapa`; Combatiente.atrapaDe) → js/05 llama raizAtrapa al dibujar
       al token; cuando se le va el estado (se soltó, se le acabó), raizVigilar lo suelta. */
const RAIZ_ATAQUE_MS = 1900, RAIZ_BROTA_MS = 1300, RAIZ_SUELTA_MS = 1000, RAIZ_GRIETA_MS = 600;
const raizFx = [];                 // {tipo: 'ataque'|'atrapa'|'suelta', id, t0, sem}
const raizAgarres = new Map();     // tokenId → el efecto 'atrapa' que sigue apretando
function raizCentro(id){
  const t = typeof tokens !== 'undefined' && tokens.get(id);
  if(!t) return null;
  try{ if(typeof tokenVisiblePorNiebla === 'function' && !tokenVisiblePorNiebla(t)) return null; }catch(err){}
  return hexCentro(t.col, t.fila);
}
function raizAgregar(tipo, id){
  const fx = {tipo, id, t0: performance.now(), sem: Math.random() * 6.28};
  raizFx.push(fx);
  if(typeof pedirDibujo === 'function') pedirDibujo();
  return fx;
}
function raizAtaca(id){ return !!raizAgregar('ataque', id); }
function raizAtrapa(id){
  const viejo = raizAgarres.get(id); if(viejo) return true;
  raizAgarres.set(id, raizAgregar('atrapa', id));
  return true;
}
function raizSuelta(id){
  const a = raizAgarres.get(id); if(!a) return false;
  raizAgarres.delete(id);
  const i = raizFx.indexOf(a); if(i >= 0) raizFx.splice(i, 1);
  raizAgregar('suelta', id).sem = a.sem;
  return true;
}
const raizSuave = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const raizTramo = (ms, a, b) => Math.max(0, Math.min(1, (ms - a) / (b - a)));
// De dónde brota: al costado de abajo a la izquierda de la casilla (se ve bien y no tapa el nombre).
const raizBase = c => ({x: c.x - HEX * 0.85, y: c.y + HEX * 0.45});
// Una curva de Bézier cuadrática en `n` puntos, con una onda que la recorre.
function raizCurva(p0, p1, p2, n, onda, fase){
  const pts = [];
  for(let i = 0; i <= n; i++){
    const t = i / n, u = 1 - t;
    let x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
    const dx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x), dy = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y), d = Math.hypot(dx, dy) || 1;
    const o = Math.sin(t * 9 + fase) * onda * Math.sin(t * Math.PI);
    pts.push({x: x - dy / d * o, y: y + dx / d * o});
  }
  return pts;
}
// El tentáculo: grueso en la base, fino en la punta; borde oscuro, cuerpo, brillo de un lado y ventosas claras del otro.
// `hasta` = qué parte se ve (0..1, desde la base); `atras(i)` → true = ese tramo pasa por detrás del token (más tenue y más fino).
function raizPintar(pts, z, hasta, o){
  o = o || {};
  const n = pts.length - 1, m = Math.max(1, Math.round(n * Math.max(0, Math.min(1, hasta))));
  if(hasta <= 0.01) return;
  const w0 = HEX * 0.42 * (o.grosor || 1), w1 = HEX * 0.065 * (o.grosor || 1), pulso = o.pulso || 1;
  const ancho = i => (w0 + (w1 - w0) * (i / n)) * pulso * (o.atras && o.atras(i) ? 0.85 : 1);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(const pasada of [0, 1, 2, 3]){
    for(let i = 0; i < m; i++){
      const a = pts[i], b = pts[i + 1], w = ancho(i), atras = o.atras && o.atras(i);
      if(o.capa === 'piso' && !atras) continue;
      if(o.capa === 'aire' && atras) continue;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      if(pasada === 0){ ctx.strokeStyle = '#141a0b'; ctx.lineWidth = w + 2.4 / z; ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      else if(pasada === 1){ ctx.strokeStyle = atras ? '#2c3a1a' : '#3f5424'; ctx.lineWidth = w; ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      else {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
        if(pasada === 2){   // el brillo, de un lado
          ctx.strokeStyle = 'rgba(150,180,88,.55)'; ctx.lineWidth = w * 0.22;
          ctx.moveTo(a.x + nx * w * 0.24, a.y + ny * w * 0.24); ctx.lineTo(b.x + nx * w * 0.24, b.y + ny * w * 0.24);
        } else if(i % 3 === 1 && !atras){   // las ventosas, del otro
          ctx.fillStyle = 'rgba(196,186,140,.85)';
          ctx.ellipse(a.x - nx * w * 0.28, a.y - ny * w * 0.28, w * 0.16, w * 0.11, Math.atan2(dy, dx), 0, 6.2832); ctx.fill();
          continue;
        } else continue;
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}
// La grieta en el piso: rayas que salen de la base y tierra que salta.
function raizGrieta(e, k, z, sem){
  if(k <= 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.fillStyle = `rgba(18,12,8,${(0.55 * k).toFixed(3)})`;
  ctx.beginPath(); ctx.ellipse(e.x, e.y, HEX * 0.45 * k, HEX * 0.19 * k, 0, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = `rgba(22,15,10,${(0.8 * k).toFixed(3)})`; ctx.lineWidth = 2 / z;
  for(let i = 0; i < 6; i++){
    const a = sem + i * 1.05, l = HEX * (0.3 + 0.25 * ((i * 37) % 7) / 7) * k;
    ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * HEX * 0.18, e.y + Math.sin(a) * HEX * 0.08);
    ctx.lineTo(e.x + Math.cos(a + 0.25) * l * 0.6, e.y + Math.sin(a + 0.25) * l * 0.28);
    ctx.lineTo(e.x + Math.cos(a) * l, e.y + Math.sin(a) * l * 0.45); ctx.stroke();
  }
  ctx.restore();
}
function raizTierra(e, k, z, sem){   // las piedritas que saltan al brotar (k: 0..1 del salto)
  if(k <= 0 || k >= 1) return;
  ctx.save();
  for(let i = 0; i < 12; i++){
    const a = sem * 3 + i * 0.52, v = HEX * (0.5 + (i % 4) * 0.22), x = e.x + Math.cos(a) * v * k, y = e.y - Math.abs(Math.sin(a)) * v * 1.3 * k + HEX * 1.6 * k * k;
    ctx.fillStyle = `rgba(${90 + i * 5},${70 + i * 3},${48},${(1 - k).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.4 / z, HEX * (0.035 + (i % 3) * 0.012)), 0, 6.2832); ctx.fill();
  }
  ctx.restore();
}
function raizPolvo(c, k, z){   // el golpe: un aro de polvo y un destello
  if(k <= 0 || k >= 1) return;
  ctx.save();
  ctx.strokeStyle = `rgba(200,180,140,${(0.6 * (1 - k)).toFixed(3)})`; ctx.lineWidth = HEX * 0.12 * (1 - k);
  ctx.beginPath(); ctx.ellipse(c.x, c.y + HEX * 0.2, HEX * (0.3 + 0.9 * k), HEX * (0.12 + 0.36 * k), 0, 0, 6.2832); ctx.stroke();
  if(k < 0.35){ ctx.fillStyle = `rgba(255,240,200,${(0.5 * (1 - k / 0.35)).toFixed(3)})`; ctx.beginPath(); ctx.arc(c.x, c.y, HEX * 0.55, 0, 6.2832); ctx.fill(); }
  ctx.restore();
}
// El espiral alrededor del token: de abajo hacia arriba, en perspectiva. `apriete` lo achica un poco con el latido.
function raizEspiral(c, e, sem, apriete){
  const pts = [], vueltas = 2.4, n = 44, rx = HEX * 0.74 * apriete, ry = HEX * 0.3 * apriete;
  const ini = Math.PI * 0.8;   // arranca del lado de la base
  // del piso al principio del espiral
  const p0 = {x: c.x + Math.cos(ini) * rx, y: c.y + HEX * 0.45 + Math.sin(ini) * ry};
  raizCurva(e, {x: (e.x + p0.x) / 2, y: e.y + HEX * 0.05}, p0, 6, HEX * 0.04, sem).forEach(p => pts.push(Object.assign(p, {atras: false})));
  for(let i = 1; i <= n; i++){
    const t = i / n, a = ini - t * vueltas * Math.PI * 2;
    pts.push({x: c.x + Math.cos(a) * rx * (1 - 0.2 * t), y: c.y + HEX * 0.45 - t * HEX * 1.15 + Math.sin(a) * ry * (1 - 0.2 * t), atras: Math.sin(a) < 0});
  }
  return pts;
}
/* Dos capas: 'piso' (js/05, antes de los tokens: la grieta y el tramo del espiral que pasa por detrás del token) y 'aire' (después de los tokens:
   todo lo demás). */
function raizDibujar(z, capa){
  capa = capa || 'aire';
  const piso = capa === 'piso';
  if(!raizFx.length) return false;
  const ahora = performance.now(), quieto = typeof zonaQuieta === 'function' && zonaQuieta();
  let anima = false;
  for(let i = raizFx.length - 1; i >= 0; i--){
    const fx = raizFx[i], ms = ahora - fx.t0, c = raizCentro(fx.id);
    if(!piso){
      if(fx.tipo === 'ataque' && ms >= RAIZ_ATAQUE_MS){ raizFx.splice(i, 1); continue; }
      if(fx.tipo === 'suelta' && ms >= RAIZ_SUELTA_MS + RAIZ_GRIETA_MS){ raizFx.splice(i, 1); continue; }
      if(fx.tipo === 'atrapa' && typeof tokens !== 'undefined' && !tokens.has(fx.id)){ raizFx.splice(i, 1); raizAgarres.delete(fx.id); continue; }
    }
    if(!c) continue;
    const e = raizBase(c), sem = fx.sem;
    if(fx.tipo === 'ataque'){
      if(quieto){ if(!piso && ms < 600) raizPolvo(c, ms / 600, z); anima = true; continue; }
      const sale = raizSuave(raizTramo(ms, 120, 650)), arquea = raizSuave(raizTramo(ms, 650, 950)), azota = raizTramo(ms, 950, 1080), vuelve = raizSuave(raizTramo(ms, 1250, 1650));
      if(piso){ raizGrieta(e, Math.min(raizTramo(ms, 0, 200), 1 - raizTramo(ms, 1600, RAIZ_ATAQUE_MS)), z, sem); anima = true; continue; }
      raizTierra(e, raizTramo(ms, 100, 900), z, sem);
      const sway = Math.sin(ms / 140 + sem) * HEX * 0.18;
      let tip = {x: e.x + sway * 0.5, y: e.y - HEX * 2.8}, ctrl = {x: e.x + sway, y: e.y - HEX * 1.5};
      if(arquea > 0 && azota <= 0){   // se echa para atrás, lejos del token
        tip = {x: tip.x - HEX * 1.7 * arquea, y: tip.y - HEX * 0.15 * arquea}; ctrl = {x: ctrl.x - HEX * 0.5 * arquea, y: ctrl.y - HEX * 0.2 * arquea};
      }
      if(azota > 0){   // el latigazo: la punta cae sobre el token
        const k = azota * azota, ar = {x: e.x - HEX * 1.7 + sway * 0.5, y: e.y - HEX * 2.95}, fin = {x: c.x + HEX * 0.45, y: c.y + HEX * 0.05};
        tip = {x: ar.x + (fin.x - ar.x) * k, y: ar.y + (fin.y - ar.y) * k};
        ctrl = {x: e.x - HEX * 0.3 * (1 - k) + HEX * 0.35 * k, y: e.y - HEX * (2.2 - 0.8 * k)};
      }
      const pts = raizCurva(e, ctrl, tip, 26, HEX * (azota > 0 ? 0.05 : 0.14), ms / 120 + sem);
      raizPintar(pts, z, sale * (1 - vuelve));
      raizPolvo(c, raizTramo(ms, 1080, 1500), z);
      anima = true;
    } else if(fx.tipo === 'atrapa' || fx.tipo === 'suelta'){
      const late = 1 + 0.05 * Math.sin(ahora / 260);
      const pts = raizEspiral(c, e, sem, fx.tipo === 'atrapa' ? (2 - late) : 1);
      let hasta;
      if(fx.tipo === 'atrapa'){
        hasta = quieto ? 1 : raizSuave(raizTramo(ms, 150, RAIZ_BROTA_MS));
        if(piso) raizGrieta(e, quieto ? 1 : raizTramo(ms, 0, 200), z, sem);
        else if(!quieto) raizTierra(e, raizTramo(ms, 100, 900), z, sem);
      } else {
        hasta = 1 - raizSuave(raizTramo(ms, 0, RAIZ_SUELTA_MS));
        if(piso) raizGrieta(e, 1 - raizTramo(ms, RAIZ_SUELTA_MS, RAIZ_SUELTA_MS + RAIZ_GRIETA_MS), z, sem);
      }
      raizPintar(pts, z, hasta, {atras: j => pts[j].atras, pulso: fx.tipo === 'atrapa' ? late : 1, grosor: 0.78, capa});
      anima = anima || !quieto || ms < RAIZ_BROTA_MS;
    }
  }
  return anima;
}

// 🌱 Lo que dispara el dibujo (2026-12-06): los duelos de la Raíz y el estado de los atrapados. Cada medio segundo; no escribe nada.
const raizDuelosVistos = new Set();
function raizVigilar(){
  try{
    const ahora = Date.now();
    if(typeof Duelo !== 'undefined' && Duelo.lista) for(const d of Duelo.lista()){
      // (2026-12-06, dueño: «que la animación aparezca cuando se pone a aplicar, cuando ya está resuelta toda la acción»: al aplicar el daño o
      // al terminar el duelo, no al ganar el contacto.)
      if(!d || !d.hab || d.hab.anim !== 'raiz' || raizDuelosVistos.has(d.id) || !d.contacto || !d.contacto.gana) continue;
      if(!(d.estado === 'resuelto' || (d.dano && d.dano.aplicado))) continue;
      raizDuelosVistos.add(d.id);
      const t0 = d.creado && d.creado.toMillis ? d.creado.toMillis() : ahora;
      if(ahora - t0 > 5 * 60000) continue;
      const atrapa = (d.hab.efectos || []).some(e => e && /Inmovilizado/.test(e.nombre || ''));
      const id = d.defensor && d.defensor.tokenId;
      if(id && !(atrapa && d.contacto.gana === 'atacante')) raizAtaca(id);
    }
    for(const id of [...raizAgarres.keys()]){
      const t = tokens.get(id);
      if(!t || (typeof atrapaDeToken === 'function' && atrapaDeToken(estadoDe(t)) !== 'raiz')) raizSuelta(id);
    }
  }catch(err){ console.error('La Raíz Tentacular (dibujo):', err); }
}
setInterval(raizVigilar, 500);
