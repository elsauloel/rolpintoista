/* 🧪 La explosión ácida de la abeja de Bizzante (dueño, 2026-12-08: «al morir la abeja, el token se empiece como a hinchar, con los bordes y las
   líneas rectas redondeándose como si fuera un blob; primero se le muestran unas grietas como que de adentro sale un líquido verde flúo, y ahí
   explota en un charco de ácido»). La usa toda invocación con `explota.modo === 'vida'` (js/54).
   - Quien la hace explotar (el vigilante de js/54 al morir, o el «💥 Explota» de los turnos agotados) publica un momento 'acido-fx'
     ({de, col, fila, color, letra}) y espera ACIDO_ESTALLA ms antes de sacar el token y lanzar el duelo de la explosión: así el duelo arranca
     cuando estalla. Pueden publicarlo dos pantallas a la vez (el GM y el dueño): cada pantalla la empieza una sola vez por token.
   - Mientras dura, el token de verdad no se dibuja (acidoFxAlfa): lo reemplaza el blob, que nace con su forma y su color.
   - Fases: se hincha y se redondea (0–1,3 s), se agrieta y chorrea verde flúo (0,8–1,8 s), estalla (fogonazo y gotas que vuelan) y queda el
     charco burbujeando, que se va secando (1,8–7 s). El charco va debajo de los tokens (parte 'piso'); lo demás, encima ('aire').
   - Con «Menos animaciones»: sin hincharse ni grietas; un fogonazo corto y el charco. */
const ACIDO_ESTALLA = 1800;      // ms hasta que estalla (lo espera js/54 antes de lanzar el duelo)
const ACIDO_ESTALLA_POCO = 300;
const ACIDO_CHARCO = 5200;       // ms que queda el charco después de estallar
const ACIDO_FX = [];             // {de, x, y, rad, color, letra, t0, est, poco, grietas, gotas, burbujas, seed}
const acidoFxVistos = new Map(); // token → cuándo empezó (para no empezarla dos veces)
const acidoPoco = () => { try{ return menosAnimaciones(); }catch(e){ return false; } };
const acidoEstallaMs = () => acidoPoco() ? ACIDO_ESTALLA_POCO : ACIDO_ESTALLA;

// La publica quien la hace explotar. Si no se puede publicar, la ve al menos esta pantalla.
async function acidoFxPublicar(t, tokenId, elem){
  if(!t) return;
  const datos = {de: String(tokenId || ''), col: num(t.col), fila: num(t.fila), color: String(t.color || '#E0A526').slice(0, 20),
    letra: String(nombreDe(t) || '?').trim().charAt(0).toUpperCase() || '?', ...(elem ? {elem: String(elem).slice(0, 12)} : {})};
  acidoFxEmpezar(datos);
  if(typeof momentoAbrir === 'function') await momentoAbrir({tipo: 'acido-fx', icono: '', titulo: '', estado: 'listo', datos});
}
function acidoFxRecibido(id, d){
  if(!d || !d.datos) return;
  const ms = d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now();
  if(Date.now() - ms > 15000) return;
  acidoFxEmpezar(d.datos);
}
function acidoFxEmpezar(dd){
  const de = String(dd.de || ''), ahora = performance.now();
  if(de && acidoFxVistos.has(de) && ahora - acidoFxVistos.get(de) < 10000) return;
  if(de) acidoFxVistos.set(de, ahora);
  const t = de ? tokens.get(de) : null;
  if(t && typeof ondaFxVe === 'function' && !ondaFxVe(t)) return;   // si esta pantalla no lo ve (oculto, niebla), no se dibuja
  const p = hexCentro(num(dd.col), num(dd.fila)), poco = acidoPoco();
  let seed = (Math.abs(Math.round(p.x * 31 + p.y * 17)) % 99991) + 7;
  const az = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rad = HEX * 0.92;
  // Las grietas: polilíneas que salen de cerca del centro hacia el borde, quebradas.
  const grietas = [];
  for(let i = 0; i < 7; i++){
    const a0 = (i / 7) * Math.PI * 2 + az() * 0.6, pts = [[Math.cos(a0) * rad * 0.12, Math.sin(a0) * rad * 0.12]];
    let a = a0, r = rad * 0.12;
    for(let k = 0; k < 4; k++){ a += (az() - 0.5) * 0.9; r += rad * (0.22 + az() * 0.1); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    grietas.push({pts, w: 0.6 + az() * 0.8, retraso: az() * 0.35});
  }
  // Las gotas que vuelan al estallar y quedan como salpicaduras.
  const gotas = [];
  for(let i = 0; i < (poco ? 14 : 46); i++){
    const a = az() * Math.PI * 2, d = rad * (0.9 + az() * 1.5);
    gotas.push({a, d, r: rad * (0.04 + az() * 0.08), v: 0.7 + az() * 0.6});
  }
  // Las burbujas del charco.
  const burbujas = [];
  for(let i = 0; i < 26; i++) burbujas.push({a: az() * Math.PI * 2, d: az() * 0.85, nace: az() * (ACIDO_CHARCO - 1500), vida: 500 + az() * 900, r: 0.04 + az() * 0.07});
  // El borde del charco: un radio irregular por ángulo.
  const borde = []; for(let i = 0; i < 5; i++) borde.push({k: 2 + Math.floor(az() * 5), f: az() * 6.3, amp: 0.05 + az() * 0.09});
  ACIDO_FX.push({de, x: p.x, y: p.y, rad, color: String(dd.color || '#E0A526'), elem: String(dd.elem || ''), letra: String(dd.letra || '?'), t0: ahora, est: acidoEstallaMs(), poco, grietas, gotas, burbujas, borde});
  if(typeof pedirDibujo === 'function') pedirDibujo();
}
// El token de verdad no se dibuja mientras lo reemplaza el blob.
function acidoFxAlfa(id){
  for(const f of ACIDO_FX) if(f.de === id) return 0;
  return 1;
}
const acidoSuave = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
// El hexágono del token, a un ángulo dado (para ir de hexágono a blob).
function acidoRadioHex(th, r){
  const v = verticesHex(0, 0, 1)[0], a0 = Math.atan2(v[1], v[0]), sec = Math.PI / 3;
  let d = ((th - a0) % sec + sec) % sec - sec / 2;
  return r * Math.cos(Math.PI / 6) / Math.cos(d);
}
function acidoBlob(f, ahora, u){
  const N = 64, pts = [], tt = ahora - f.t0;
  const R = f.rad * (1 + 0.34 * acidoSuave(u)) * (1 + (u > 0.6 ? 0.03 * Math.sin(tt / 45) * (u - 0.6) / 0.4 : 0));   // late más rápido antes de estallar
  for(let i = 0; i < N; i++){
    const th = (i / N) * Math.PI * 2, redondo = acidoSuave(Math.min(1, u * 1.3));
    let r = acidoRadioHex(th, f.rad * (1 + 0.34 * acidoSuave(u))) * (1 - redondo) + R * redondo;
    r += f.rad * 0.07 * u * (Math.sin(3 * th + tt / 140) + 0.6 * Math.sin(5 * th - tt / 95));
    pts.push([f.x + Math.cos(th) * r, f.y + Math.sin(th) * r]);
  }
  return pts;
}
function acidoTrazar(pts){
  ctx.beginPath();
  for(let i = 0; i < pts.length; i++){
    const a = pts[i], b = pts[(i + 1) % pts.length], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    if(i === 0) ctx.moveTo(mx, my); else ctx.quadraticCurveTo(a[0], a[1], mx, my);
  }
  const a = pts[0], b = pts[1]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  ctx.closePath();
}
// De '#rrggbb' a [r,g,b].
function acidoRgb(c){
  const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '').trim());
  if(!m) return [224, 165, 38];
  const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const acidoMezcla = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));

function acidoFxDibujar(z, parte){
  if(!ACIDO_FX.length) return false;
  const ahora = performance.now();
  for(let i = ACIDO_FX.length - 1; i >= 0; i--){
    const f = ACIDO_FX[i], tt = ahora - f.t0;
    if(tt > f.est + ACIDO_CHARCO){ ACIDO_FX.splice(i, 1); continue; }
    if(parte === 'piso') acidoCharco(f, tt, z);
    else acidoAire(f, tt, z, ahora);
  }
  return true;
}
// 🟢 El charco (debajo de los tokens): crece al estallar, burbujea y se va secando.
/* 🎨 Cada elemento, su color (dueño, 2026-12-17: la animación de la abeja «asociada y adaptada para cada caso en la pasiva Explota al morir»): los
   verdes del ácido se giran al tono del elemento (y se apagan o se aclaran). Sin elemento (la abeja de Bizzante) o ácido/tóxico: el verde de siempre. */
const ACIDO_PALETA = {fuego: {h: 22, s: 1, l: 1}, hielo: {h: 192, s: 0.85, l: 1.05}, rayo: {h: 54, s: 1, l: 1.05}, arcano: {h: 275, s: 0.9, l: 1},
  siniestro: {h: 285, s: 0.7, l: 0.6}, luz: {h: 50, s: 0.55, l: 1.15}, fisico: {h: 32, s: 0.22, l: 0.85}};
function acidoTono(f, rgb){
  const P = f && ACIDO_PALETA[f.elem];
  if(!P) return rgb;
  let [r, g, b] = rgb.map(x => x / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, sa = 0, l = (mx + mn) / 2;
  if(mx !== mn){ const d = mx - mn; sa = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4); h *= 60; }
  h = ((h - 105 + P.h) % 360 + 360) % 360; sa = Math.min(1, sa * P.s); l = Math.min(0.97, l * P.l);
  const q = l < 0.5 ? l * (1 + sa) : l + sa - l * sa, pp = 2 * l - q;
  const c = tt => { tt = (tt + 1) % 1; return tt < 1 / 6 ? pp + (q - pp) * 6 * tt : tt < 0.5 ? q : tt < 2 / 3 ? pp + (q - pp) * (2 / 3 - tt) * 6 : pp; };
  return [c(h / 360 + 1 / 3), c(h / 360), c(h / 360 - 1 / 3)].map(x => Math.round(x * 255));
}
const acidoC = (f, rgb, a) => `rgba(${acidoTono(f, rgb).join(',')},${a})`;
function acidoCharco(f, tt, z){
  const tc = tt - f.est;
  if(tc < 0) return;
  const crece = acidoSuave(Math.min(1, tc / 450)), seca = tc > ACIDO_CHARCO - 1600 ? 1 - (tc - (ACIDO_CHARCO - 1600)) / 1600 : 1;
  const R = f.rad * (0.4 + 1.55 * crece);
  ctx.save();
  ctx.globalAlpha = Math.max(0, seca);
  // Las salpicaduras de las gotas que cayeron lejos.
  for(const g of f.gotas){
    const llega = 260 + 240 * (1 - g.v);
    if(tc < llega) continue;
    const gx = f.x + Math.cos(g.a) * g.d, gy = f.y + Math.sin(g.a) * g.d;
    ctx.beginPath(); ctx.ellipse(gx, gy, g.r * 1.6, g.r * 1.25, g.a, 0, Math.PI * 2);
    ctx.fillStyle = acidoC(f, [90, 255, 40], .55); ctx.fill();
  }
  // El charco, con el borde irregular que ondula un poco.
  const pts = [];
  for(let k = 0; k < 48; k++){
    const th = (k / 48) * Math.PI * 2;
    let r = 1; for(const b of f.borde) r += b.amp * Math.sin(b.k * th + b.f + tc / 900);
    pts.push([f.x + Math.cos(th) * R * r, f.y + Math.sin(th) * R * r]);
  }
  acidoTrazar(pts);
  const gr = ctx.createRadialGradient(f.x, f.y, R * 0.1, f.x, f.y, R * 1.1);
  gr.addColorStop(0, acidoC(f, [190, 255, 120], .75)); gr.addColorStop(0.45, acidoC(f, [70, 255, 30], .55)); gr.addColorStop(1, acidoC(f, [20, 130, 10], .35));
  ctx.fillStyle = gr; ctx.shadowColor = acidoC(f, [60, 255, 20], .9); ctx.shadowBlur = 18 / z; ctx.fill();
  ctx.shadowBlur = 0; ctx.lineWidth = 2.2 / z; ctx.strokeStyle = acidoC(f, [160, 255, 90], .85); ctx.stroke();
  // El brillo de la superficie.
  ctx.beginPath(); ctx.ellipse(f.x - R * 0.25, f.y - R * 0.3, R * 0.32, R * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = acidoC(f, [235, 255, 210], .28); ctx.fill();
  // Las burbujas: crecen y revientan en un anillito.
  if(!f.poco) for(const b of f.burbujas){
    const bt = tc - b.nace;
    if(bt < 0 || bt > b.vida + 220) continue;
    const bx = f.x + Math.cos(b.a) * b.d * R, by = f.y + Math.sin(b.a) * b.d * R, br = f.rad * b.r;
    if(bt <= b.vida){
      const s = bt / b.vida;
      ctx.beginPath(); ctx.arc(bx, by, br * (0.4 + 0.6 * s), 0, Math.PI * 2);
      ctx.fillStyle = acidoC(f, [200, 255, 150], .45); ctx.fill(); ctx.lineWidth = 1.2 / z; ctx.strokeStyle = acidoC(f, [230, 255, 200], .8); ctx.stroke();
    } else {
      const s = (bt - b.vida) / 220;
      ctx.beginPath(); ctx.arc(bx, by, br * (1 + s * 1.2), 0, Math.PI * 2);
      ctx.lineWidth = 1.4 / z; ctx.strokeStyle = `${acidoC(f, [230, 255, 200], 0.8 * (1 - s))}`; ctx.stroke();
    }
  }
  ctx.restore();
}
// 🐝 El blob, las grietas, el estallido y las gotas en el aire (encima de los tokens).
function acidoAire(f, tt, z, ahora){
  ctx.save();
  if(tt < f.est && !f.poco){
    const u = tt / f.est, base = acidoRgb(f.color), verde = acidoTono(f, [120, 230, 60]);
    const pts = acidoBlob(f, ahora, u);
    // Sombra.
    ctx.save(); ctx.translate(2 / z, 3 / z); acidoTrazar(pts); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill(); ctx.restore();
    // El cuerpo: su color, que se va poniendo verdoso y brilla desde adentro.
    acidoTrazar(pts);
    const c = acidoMezcla(base, verde, 0.55 * acidoSuave(u));
    const gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.rad * 1.35);
    gr.addColorStop(0, `rgb(${acidoMezcla(c, [200, 255, 120], 0.5 * acidoSuave((u - 0.4) / 0.6)).join(',')})`); gr.addColorStop(1, `rgb(${c.join(',')})`);
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = Math.max(2.5 / z, f.rad * 0.11); ctx.strokeStyle = `rgba(${acidoMezcla([200, 150, 40], acidoTono(f, [40, 120, 20]), acidoSuave(u)).join(',')},1)`;
    ctx.stroke();
    // La letra, que se estira con el blob.
    ctx.save(); ctx.translate(f.x, f.y); const s = 1 + 0.34 * acidoSuave(u); ctx.scale(s, s);
    ctx.font = `700 ${Math.round(f.rad * 0.85)}px 'Space Grotesk', system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(255,255,255,${1 - 0.6 * acidoSuave((u - 0.5) / 0.5)})`; ctx.lineWidth = 3 / z; ctx.strokeStyle = 'rgba(0,0,0,.5)';
    ctx.strokeText(f.letra, 0, f.rad * 0.04); ctx.fillText(f.letra, 0, f.rad * 0.04); ctx.restore();
    // Las grietas, con la luz verde flúo que sale de adentro.
    const ug = (tt - f.est * 0.44) / (f.est * 0.56);
    if(ug > 0){
      const s2 = 1 + 0.34 * acidoSuave(u);
      ctx.save(); acidoTrazar(pts); ctx.clip();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for(const g of f.grietas){
        const k = acidoSuave((ug - g.retraso) / (1 - g.retraso));
        if(k <= 0) continue;
        const n = g.pts.length - 1, hasta = k * n;
        ctx.beginPath(); ctx.moveTo(f.x + g.pts[0][0] * s2, f.y + g.pts[0][1] * s2);
        for(let j = 1; j <= Math.ceil(hasta); j++){
          const a = g.pts[j - 1], b = g.pts[j], q = Math.min(1, hasta - (j - 1));
          ctx.lineTo(f.x + (a[0] + (b[0] - a[0]) * q) * s2, f.y + (a[1] + (b[1] - a[1]) * q) * s2);
        }
        ctx.shadowColor = acidoC(f, [57, 255, 20], 1); ctx.shadowBlur = (10 + 14 * k) / z;
        ctx.strokeStyle = acidoC(f, [57, 255, 20], .95); ctx.lineWidth = (3 + 5 * k) * g.w / z; ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = acidoC(f, [225, 255, 200], .95); ctx.lineWidth = (0.9 + 1.2 * k) * g.w / z; ctx.stroke();
      }
      ctx.restore();
      // El líquido que chorrea por las puntas de las grietas.
      for(const g of f.grietas){
        const k = acidoSuave((ug - g.retraso - 0.25) / 0.75);
        if(k <= 0) continue;
        const e = g.pts[g.pts.length - 1], ex = f.x + e[0] * s2, ey = f.y + e[1] * s2, largo = f.rad * 0.32 * k, an = f.rad * 0.07 * g.w, gota = f.rad * (0.05 + 0.06 * k) * g.w;
        ctx.beginPath(); ctx.moveTo(ex - an, ey); ctx.bezierCurveTo(ex - an, ey + largo * 0.5, ex - gota, ey + largo - gota, ex, ey + largo + gota);
        ctx.bezierCurveTo(ex + gota, ey + largo - gota, ex + an, ey + largo * 0.5, ex + an, ey); ctx.closePath();   // una lágrima que cuelga y engorda
        ctx.fillStyle = acidoC(f, [80, 255, 40], .92); ctx.shadowColor = acidoC(f, [57, 255, 20], 1); ctx.shadowBlur = 10 / z; ctx.fill(); ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(ex - gota * 0.3, ey + largo, gota * 0.35, 0, Math.PI * 2); ctx.fillStyle = acidoC(f, [230, 255, 210], .7); ctx.fill();
      }
      // El resplandor verde que crece por dentro.
      const a = 0.45 * acidoSuave(ug);
      const gl = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.rad * 1.9);
      gl.addColorStop(0, `${acidoC(f, [120, 255, 60], a)}`); gl.addColorStop(1, acidoC(f, [57, 255, 20], 0));
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(f.x, f.y, f.rad * 1.9, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 💥 Estalla: el fogonazo y las gotas que vuelan.
  const te = tt - f.est;
  if(te >= 0 && te < 700){
    const k = te / 700, R = f.rad * (0.8 + 2.2 * acidoSuave(Math.min(1, te / 260)));
    const gl = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
    gl.addColorStop(0, `${acidoC(f, [245, 255, 230], 0.95 * (1 - k))}`); gl.addColorStop(0.35, `${acidoC(f, [90, 255, 40], 0.8 * (1 - k))}`); gl.addColorStop(1, acidoC(f, [57, 255, 20], 0));
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(f.x, f.y, f.rad * (0.6 + 2.4 * acidoSuave(k)), 0, Math.PI * 2);
    ctx.lineWidth = (6 * (1 - k) + 1) / z; ctx.strokeStyle = `${acidoC(f, [160, 255, 100], 0.9 * (1 - k))}`; ctx.stroke();
    for(const g of f.gotas){
      const llega = 260 + 240 * (1 - g.v);
      if(te > llega) continue;
      const q = acidoSuave(te / llega), d = g.d * q, alto = Math.sin(q * Math.PI) * f.rad * 0.5 * g.v;   // vuelan en arco
      const gx = f.x + Math.cos(g.a) * d, gy = f.y + Math.sin(g.a) * d - alto;
      ctx.beginPath(); ctx.arc(gx, gy, g.r * (1.2 - 0.3 * q), 0, Math.PI * 2);
      ctx.fillStyle = acidoC(f, [110, 255, 50], .95); ctx.shadowColor = acidoC(f, [57, 255, 20], 1); ctx.shadowBlur = 6 / z; ctx.fill(); ctx.shadowBlur = 0;
    }
  }
  ctx.restore();
}
