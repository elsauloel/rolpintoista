/* ---------- 💧 El Duende aguatero del Summoner (2026-12-06, dueño) ----------
   Solo el dibujo; la habilidad (7 SP, permanente; cura 1 vida por cada No2 suyo a un aliado a 1 o 2 casillas, también a sí mismo, no levanta
   caídos) está en docs/lista-de-diseno.md. Estilo de referencia (dueño): los goblins de Clash Royale — cabezón verde, orejas largas, nariz grande,
   sonrisa con dientes, contorno grueso. El personaje es propio, dibujado acá.
     🪂 duendeAparece(tokenId): cae desde arriba sobre la casilla con su balde, rebota (se aplasta al tocar el piso), levanta polvo y saluda.
     💧 duendeCura(deId, aId, n): asoma sobre su token, toma impulso con el balde y le tira el agua al herido (una bola de agua en arco); salpica,
        suben crucecitas verdes y un «+n». Si deId === aId, se da vuelta el balde en la cabeza.
   Se dibuja encima de los tokens (js/05 → duendeDibujar), solo lo que esta pantalla ve. Lo disparan los momentos que ven todas las pantallas
   (2026-12-06, la habilidad programada): `invocacion` con datos.anim 'duende' (js/13 invocacionDeHabilidad) → duendeAparece; `cura` con
   datos.duende {de, a, n} (js/13 dueloCuraMomento) → duendeCura. Ver duendeMomento, abajo. */
const DUENDE_APARECE_MS = 1700, DUENDE_CURA_MS = 2300;
const duendeFx = [];   // {tipo: 'aparece'|'cura', de, a, n, t0, sem}
function duendeCentro(id){
  const t = typeof tokens !== 'undefined' && tokens.get(id);
  if(!t) return null;
  try{ if(typeof tokenVisiblePorNiebla === 'function' && !tokenVisiblePorNiebla(t)) return null; }catch(err){}
  return hexCentro(t.col, t.fila);
}
function duendeAgregar(fx){
  fx.t0 = performance.now(); fx.sem = Math.random() * 6.28;
  duendeFx.push(fx);
  if(typeof pedirDibujo === 'function') pedirDibujo();
  return true;
}
function duendeAparece(id){ return duendeAgregar({tipo: 'aparece', de: id}); }
// ¿Este token es un Duende aguatero? (la invocación publica `anim` en su resumen: comun/ficha-resumen.js → js/01 vinculo).
function duendeEs(id){
  const t = id && typeof tokens !== 'undefined' && tokens.get(id), v = t && typeof vinculo === 'function' ? vinculo(t) : null;
  return !!(v && v.resumen && v.resumen.anim === 'duende');
}
// Un momento que llegó (js/16 momentoRecibido): si es del Duende, el dibujo. Solo los recientes (al abrir el mapa no se repiten los viejos).
const duendeVistos = new Set();
function duendeMomento(id, d){
  const dt = (d && d.datos) || {};
  if(duendeVistos.has(id)) return;
  const t0 = d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now();
  if(Date.now() - t0 > 20000) return;
  if(d.tipo === 'cura' && dt.duende && dt.duende.de){
    duendeVistos.add(id);
    // La cura llega cuando el cuadro del duelo todavía tapa el mapa: el agua sale cuando se cierra (como mucho, 25 s después). Con el cuadro al
    // costado (js/155) no tapa: sale al aplicar (dueño, 2026-12-06: «la animación se va a ver en el momento del duelo»).
    const tapa = () => [...document.querySelectorAll('.duelo-caja')].some(x => x.getClientRects().length && !x.closest('.dc-costado'));
    let k = 0;
    const ir = () => { if(tapa() && ++k < 80) setTimeout(ir, 300); else duendeCura(dt.duende.de, dt.duende.a, dt.duende.n); };
    ir();
    return;
  }
  if(d.tipo === 'invocacion' && dt.anim === 'duende' && dt.ref){
    duendeVistos.add(id);
    // El token puede llegar un poco después que el momento: se lo busca unos segundos.
    let k = 0;
    const buscar = () => { let tid = null; tokens.forEach((t, x) => { if(t.fichaId === dt.ref) tid = x; }); if(tid) duendeAparece(tid); else if(++k < 16) setTimeout(buscar, 250); };
    buscar();
  }
}
function duendeCura(de, a, n){ return duendeAgregar({tipo: 'cura', de, a: a || de, n: Math.max(0, Math.round(n || 0))}); }

const duendeSuave = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const duendeTramo = (ms, a, b) => Math.max(0, Math.min(1, (ms - a) / (b - a)));
const duendeRebote = k => { if(k >= 1) return 1; const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };   // se pasa y vuelve

const DUENDE_LINEA = '#1b2410', DUENDE_PIEL = '#7cc242', DUENDE_PIEL_OSC = '#4f8d26', DUENDE_ROPA = '#8a5a2b', DUENDE_AGUA = '#4fb6ff';
/* El duende, parado en (x, y) = sus pies. o: {s: escala, mira: ±1, brazo: ángulo del balde (0 = colgando, negativo = atrás, positivo = adelante/arriba),
   corre: fase de las piernas, aplasta: 0..1, alfa, agua: 0..1 lo que queda en el balde, sobreCabeza: el balde dado vuelta}. */
function duendePintar(x, y, z, o){
  const u = HEX * 0.115 * (o.s || 1), m = o.mira || 1, ap = o.aplasta || 0;
  const lw = Math.max(1.6 / z, u * 0.42);
  ctx.save();
  ctx.globalAlpha = o.alfa == null ? 1 : o.alfa;
  // la sombra
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + u * 0.3, u * 3.6 * (1 + ap * 0.3), u * 1.1, 0, 0, 6.2832); ctx.fill();
  ctx.translate(x, y);
  ctx.scale(m * (1 + ap * 0.25), 1 - ap * 0.3);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const trazo = (relleno) => { ctx.fillStyle = relleno; ctx.fill(); ctx.strokeStyle = DUENDE_LINEA; ctx.lineWidth = lw; ctx.stroke(); };
  const br = o.brazo || 0, hx = u * 1.8, hyb = -u * 4.4, hy = -u * 8.0;
  const mano = {x: hx + Math.sin(br) * u * 3.3, y: hyb + Math.cos(br) * u * 3.3};
  if(o.sobreCabeza){ mano.x = u * 0.6; mano.y = hy - u * 3.3; }
  const atras = !o.sobreCabeza && br < -0.4;
  if(atras) balde();
  // las piernas
  const pc = o.corre || 0;
  for(const lado of [-1, 1]){
    const p = Math.sin(pc + (lado > 0 ? Math.PI : 0)) * u * 0.9;
    ctx.beginPath(); ctx.moveTo(lado * u * 0.8, -u * 2.2); ctx.lineTo(lado * u * 0.9 + p, -u * 0.2);
    ctx.strokeStyle = DUENDE_LINEA; ctx.lineWidth = u * 1.25; ctx.stroke();
    ctx.strokeStyle = DUENDE_PIEL_OSC; ctx.lineWidth = u * 0.7; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(lado * u * 0.9 + p + u * 0.35, -u * 0.1, u * 0.85, u * 0.45, 0, 0, 6.2832); trazo('#4a3018');   // el pie
  }
  // el cuerpo (la túnica)
  ctx.beginPath();
  ctx.moveTo(-u * 1.9, -u * 1.9); ctx.quadraticCurveTo(-u * 2.2, -u * 4.8, -u * 0.2, -u * 5.2);
  ctx.quadraticCurveTo(u * 2.1, -u * 4.9, u * 1.9, -u * 1.9); ctx.quadraticCurveTo(0, -u * 1.3, -u * 1.9, -u * 1.9);
  trazo(DUENDE_ROPA);
  ctx.beginPath(); ctx.moveTo(-u * 1.95, -u * 2.9); ctx.lineTo(u * 1.95, -u * 2.9); ctx.strokeStyle = '#3c2610'; ctx.lineWidth = u * 0.55; ctx.stroke();   // el cinto
  // el brazo de atrás
  ctx.beginPath(); ctx.moveTo(-u * 1.5, -u * 4.4); ctx.lineTo(-u * 2.5, -u * 2.9);
  ctx.strokeStyle = DUENDE_LINEA; ctx.lineWidth = u * 1.1; ctx.stroke(); ctx.strokeStyle = DUENDE_PIEL; ctx.lineWidth = u * 0.6; ctx.stroke();
  // la cabeza
  for(const lado of [-1, 1]){   // las orejas, largas y en punta
    ctx.beginPath();
    ctx.moveTo(lado * u * 2.4, hy - u * 0.8);
    ctx.quadraticCurveTo(lado * u * 4.6, hy - u * 2.0, lado * u * 6.4, hy - u * 2.9 + Math.sin((o.corre || 0) * 0.5) * u * 0.25);
    ctx.quadraticCurveTo(lado * u * 4.4, hy + u * 0.4, lado * u * 2.3, hy + u * 0.7);
    ctx.closePath(); trazo(DUENDE_PIEL);
    ctx.beginPath(); ctx.moveTo(lado * u * 2.8, hy - u * 0.4); ctx.quadraticCurveTo(lado * u * 4.4, hy - u * 1.2, lado * u * 5.6, hy - u * 2.3);
    ctx.strokeStyle = '#e48aa0'; ctx.lineWidth = u * 0.4; ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(0, hy, u * 2.9, u * 2.7, 0, 0, 6.2832); trazo(DUENDE_PIEL);
  ctx.beginPath(); ctx.ellipse(u * 0.6, hy + u * 1.2, u * 2.0, u * 0.9, 0, 0, Math.PI); ctx.fillStyle = 'rgba(40,80,20,0.25)'; ctx.fill();
  // el gorrito
  ctx.beginPath(); ctx.moveTo(-u * 2.5, hy - u * 1.3); ctx.quadraticCurveTo(-u * 0.3, hy - u * 4.6, u * 2.6, hy - u * 1.4);
  ctx.quadraticCurveTo(0, hy - u * 2.1, -u * 2.5, hy - u * 1.3); trazo('#3f6fb0');
  // los ojos (enojados y contentos a la vez) y las cejas
  for(const [ex, r] of [[-u * 0.35, 0.78], [u * 1.45, 0.85]]){
    ctx.beginPath(); ctx.ellipse(ex, hy - u * 0.25, u * r, u * r * 1.05, 0, 0, 6.2832); trazo('#fffbe8');
    ctx.beginPath(); ctx.arc(ex + u * 0.28, hy - u * 0.15, u * r * 0.45, 0, 6.2832); ctx.fillStyle = '#111'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(ex - u * 0.9, hy - u * 1.45); ctx.lineTo(ex + u * 0.8, hy - u * 1.05);
    ctx.strokeStyle = DUENDE_LINEA; ctx.lineWidth = u * 0.45; ctx.stroke();
  }
  // la nariz grande
  ctx.beginPath(); ctx.moveTo(u * 0.5, hy + u * 0.1); ctx.quadraticCurveTo(u * 3.6, hy + u * 0.7, u * 2.4, hy + u * 1.5);
  ctx.quadraticCurveTo(u * 1.3, hy + u * 1.7, u * 0.7, hy + u * 1.1); trazo(DUENDE_PIEL_OSC);
  // la sonrisa con dientes
  ctx.beginPath(); ctx.moveTo(-u * 1.3, hy + u * 1.35); ctx.quadraticCurveTo(u * 0.3, hy + u * 2.75, u * 1.8, hy + u * 1.8);
  ctx.quadraticCurveTo(u * 0.3, hy + u * 2.1, -u * 1.3, hy + u * 1.35); trazo('#5a1d1d');
  ctx.fillStyle = '#fff'; ctx.fillRect(-u * 0.5, hy + u * 1.55, u * 0.45, u * 0.42); ctx.fillRect(u * 0.4, hy + u * 1.75, u * 0.45, u * 0.38);
  if(!atras) balde();
  ctx.restore();
  return {x: x + m * mano.x * (1 + ap * 0.25), y: y + mano.y * (1 - ap * 0.3)};
  // el brazo de adelante con el balde (detrás del cuerpo cuando toma impulso)
  function balde(){
  ctx.beginPath(); ctx.moveTo(hx, hyb); ctx.lineTo(mano.x, mano.y);
  ctx.strokeStyle = DUENDE_LINEA; ctx.lineWidth = u * 1.1; ctx.stroke(); ctx.strokeStyle = DUENDE_PIEL; ctx.lineWidth = u * 0.6; ctx.stroke();
  // el balde (de madera, con dos zunchos), colgando de la mano
  ctx.save();
  ctx.translate(mano.x, mano.y);
  ctx.rotate(o.sobreCabeza ? Math.PI * 0.92 : br * 0.55);
  const bw = u * 1.7, bh = u * 2.2;
  ctx.beginPath(); ctx.arc(0, u * 0.2, bw * 0.95, Math.PI * 1.05, Math.PI * 1.95, true); ctx.strokeStyle = DUENDE_LINEA; ctx.lineWidth = u * 0.3; ctx.stroke();   // el asa
  ctx.beginPath(); ctx.moveTo(-bw, u * 0.3); ctx.lineTo(bw, u * 0.3); ctx.lineTo(bw * 0.78, u * 0.3 + bh); ctx.lineTo(-bw * 0.78, u * 0.3 + bh); ctx.closePath();
  trazo('#a8743c');
  ctx.strokeStyle = '#5b5f66'; ctx.lineWidth = u * 0.32;
  for(const f of [0.3, 0.75]){ const w = bw * (1 - 0.22 * f); ctx.beginPath(); ctx.moveTo(-w, u * 0.3 + bh * f); ctx.lineTo(w, u * 0.3 + bh * f); ctx.stroke(); }
  const ag = o.agua == null ? 1 : o.agua;
  if(ag > 0.05 && !o.sobreCabeza){
    ctx.beginPath(); ctx.ellipse(0, u * 0.35, bw * 0.92, u * 0.38, 0, 0, 6.2832); ctx.fillStyle = DUENDE_AGUA; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-bw * 0.3, u * 0.28, bw * 0.3, u * 0.12, 0, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
  }
  ctx.restore();
  }
}
// La bola de agua (con brillo) y su estela de gotas.
function duendeGota(x, y, r, z, alfa){
  ctx.save(); ctx.globalAlpha = alfa == null ? 1 : alfa;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = DUENDE_AGUA; ctx.fill();
  ctx.strokeStyle = '#1d5f9c'; ctx.lineWidth = Math.max(1 / z, r * 0.18); ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.32, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
  ctx.restore();
}
// La salpicadura y la cura sobre el token: anillo de agua, gotas que saltan, crucecitas verdes que suben y el «+n».
function duendeSalpica(c, k, z, sem, n){
  if(k <= 0 || k >= 1) return;
  ctx.save();
  ctx.strokeStyle = `rgba(120,200,255,${(0.8 * (1 - k)).toFixed(3)})`; ctx.lineWidth = HEX * 0.08 * (1 - k);
  ctx.beginPath(); ctx.ellipse(c.x, c.y + HEX * 0.25, HEX * (0.25 + 0.75 * k), HEX * (0.1 + 0.3 * k), 0, 0, 6.2832); ctx.stroke();
  ctx.restore();
  for(let i = 0; i < 12; i++){
    const a = sem + i * 0.52, v = HEX * (0.55 + (i % 4) * 0.2), x = c.x + Math.cos(a) * v * k, y = c.y - HEX * 0.1 - Math.abs(Math.sin(a)) * v * 1.4 * k + HEX * 1.8 * k * k;
    duendeGota(x, y, HEX * (0.05 + (i % 3) * 0.02) * (1 - k * 0.5), z, 1 - k);
  }
  // el brillo verde sobre el token
  const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, HEX * 0.95);
  const al = Math.sin(Math.PI * Math.min(1, k * 1.3)) * 0.45;
  g.addColorStop(0, `rgba(140,255,150,${al.toFixed(3)})`); g.addColorStop(1, 'rgba(140,255,150,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, HEX * 0.95, 0, 6.2832); ctx.fill();
  // crucecitas que suben
  for(let i = 0; i < 6; i++){
    const kk = duendeTramo(k, i * 0.07, 0.6 + i * 0.07); if(kk <= 0 || kk >= 1) continue;
    const x = c.x + Math.cos(sem * 2 + i * 1.9) * HEX * 0.5, y = c.y + HEX * 0.3 - kk * HEX * 1.2, s = HEX * 0.1 * (1 - kk * 0.4);
    ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * kk);
    ctx.fillStyle = '#7dff8a'; ctx.strokeStyle = '#1a5c22'; ctx.lineWidth = Math.max(1 / z, s * 0.35);
    ctx.beginPath(); ctx.rect(x - s * 0.35, y - s, s * 0.7, s * 2); ctx.rect(x - s, y - s * 0.35, s * 2, s * 0.7); ctx.stroke(); ctx.fill();
    ctx.restore();
  }
  // el «+n»
  if(n > 0){
    const kk = duendeTramo(k, 0.05, 1), y = c.y - HEX * 0.8 - duendeSuave(kk) * HEX * 0.7, f = Math.max(11 / z, HEX * 0.5);
    ctx.save(); ctx.globalAlpha = kk < 0.75 ? 1 : 1 - (kk - 0.75) / 0.25;
    ctx.font = `900 ${f}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = f * 0.18; ctx.strokeStyle = '#0d3311'; ctx.strokeText('+' + n, c.x, y);
    ctx.fillStyle = '#8dff7a'; ctx.fillText('+' + n, c.x, y);
    ctx.restore();
  }
}
// El polvo al caer: bolitas que se abren en el piso.
function duendePolvo(c, k, z, sem){
  if(k <= 0 || k >= 1) return;
  ctx.save();
  for(let i = 0; i < 10; i++){
    const a = sem + i * 0.63, d = HEX * (0.35 + 0.55 * duendeSuave(k)), x = c.x + Math.cos(a) * d, y = c.y + HEX * 0.3 + Math.sin(a) * d * 0.35 - HEX * 0.15 * k;
    ctx.beginPath(); ctx.arc(x, y, HEX * (0.12 + 0.06 * (i % 3)) * (1 - k * 0.4), 0, 6.2832);
    ctx.fillStyle = `rgba(210,195,165,${(0.55 * (1 - k)).toFixed(3)})`; ctx.fill();
  }
  ctx.restore();
}
function duendeDibujar(z){
  if(!duendeFx.length) return false;
  const ahora = performance.now(), quieto = typeof zonaQuieta === 'function' && zonaQuieta();
  for(let i = duendeFx.length - 1; i >= 0; i--){
    const fx = duendeFx[i], ms = ahora - fx.t0;
    const fin = fx.tipo === 'aparece' ? DUENDE_APARECE_MS : DUENDE_CURA_MS;
    if(ms >= (quieto ? 1200 : fin)){ duendeFx.splice(i, 1); continue; }
    const c = duendeCentro(fx.de);
    if(fx.tipo === 'aparece'){
      if(!c) continue;
      if(quieto){ duendePintar(c.x, c.y + HEX * 0.35, z, {s: 1, alfa: 1 - duendeTramo(ms, 800, 1200)}); continue; }
      const cae = duendeTramo(ms, 0, 450), toca = duendeTramo(ms, 450, 700), saluda = duendeTramo(ms, 700, 1300), sevase = duendeTramo(ms, 1300, DUENDE_APARECE_MS);
      // la sombra que crece antes de caer
      if(cae < 1){ ctx.save(); ctx.fillStyle = `rgba(0,0,0,${(0.35 * cae).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(c.x, c.y + HEX * 0.35, HEX * 0.35 * cae, HEX * 0.12 * cae, 0, 0, 6.2832); ctx.fill(); ctx.restore(); }
      const y = c.y + HEX * 0.35 - (1 - cae * cae) * HEX * 3.2;
      const ap = toca > 0 ? Math.sin(Math.PI * toca) * (1 - toca * 0.3) : 0;
      duendePolvo(c, toca > 0 ? duendeTramo(ms, 450, 1100) : 0, z, fx.sem);
      duendePintar(c.x, y, z, {s: 1.05 * (1 - sevase * 0.6), aplasta: ap, brazo: saluda > 0 ? 2.3 + Math.sin(saluda * Math.PI * 4) * 0.3 : 0.3,
        corre: cae < 1 ? ms / 40 : 0, alfa: 1 - sevase, agua: 1});
      continue;
    }
    // 💧 la cura
    const d = duendeCentro(fx.a);
    if(quieto){ if(d) duendeSalpica(d, duendeTramo(ms, 0, 1200), z, fx.sem, fx.n); continue; }
    const asoma = duendeRebote(duendeTramo(ms, 0, 380)), sevase = duendeTramo(ms, 1950, DUENDE_CURA_MS);
    const propio = fx.a === fx.de;
    const mira = c && d && !propio ? (d.x >= c.x ? 1 : -1) : 1;
    const impulso = duendeSuave(duendeTramo(ms, 380, 700)), tira = duendeTramo(ms, 700, 840);
    let brazo = 0.3 - impulso * 1.7 + tira * 3.8, agua = tira > 0.5 ? 0 : 1, sobre = false;
    if(propio){ brazo = 0; sobre = ms > 450 && ms < 1500; agua = ms > 700 ? 0 : 1; }
    const pie = c ? {x: c.x + (propio ? 0 : -mira * HEX * 0.05), y: c.y + HEX * 0.35} : null;
    let mano = null;
    if(c){
      const salto = ms > 1350 && ms < 1750 ? Math.sin(Math.PI * duendeTramo(ms, 1350, 1750)) * HEX * 0.45 : 0;
      mano = duendePintar(pie.x, pie.y - salto, z, {s: Math.max(0.01, asoma * (1 - sevase * 0.7)), mira, brazo, agua, sobreCabeza: sobre,
        alfa: 1 - sevase, corre: 0, aplasta: ms > 1720 && ms < 1850 ? 0.4 : 0});
    }
    if(propio){
      if(c && ms > 650 && ms < 1100){   // el chorro que cae sobre la cabeza
        const k = duendeTramo(ms, 650, 1100);
        for(let j = 0; j < 14; j++){
          const kk = (k * 1.6 + j * 0.06) % 1, x = c.x + Math.sin(fx.sem + j * 2.1) * HEX * 0.22, y = c.y - HEX * 0.95 + kk * HEX * 0.9;
          duendeGota(x, y, HEX * 0.06, z, 1 - k * 0.6);
        }
      }
      if(d) duendeSalpica(d, duendeTramo(ms, 800, 2000), z, fx.sem, fx.n);
      continue;
    }
    // la bola de agua en arco, del balde al herido
    if(d){
      const vuela = duendeTramo(ms, 780, 1180);
      if(vuela > 0 && vuela < 1){
        const o = mano || {x: d.x - HEX * 2, y: d.y - HEX * 2}, alto = HEX * (1.1 + Math.hypot(d.x - o.x, d.y - o.y) / HEX * 0.25);
        const px = (k) => ({x: o.x + (d.x - o.x) * k, y: o.y + (d.y - HEX * 0.1 - o.y) * k - Math.sin(Math.PI * k) * alto});
        for(let j = 5; j >= 1; j--){ const q = px(Math.max(0, vuela - j * 0.045)); duendeGota(q.x, q.y, HEX * (0.1 - j * 0.012), z, 0.75 - j * 0.12); }
        const p = px(vuela);
        duendeGota(p.x, p.y, HEX * 0.2 * (1 + 0.12 * Math.sin(ms / 30)), z, 1);
      }
      duendeSalpica(d, duendeTramo(ms, 1180, 2250), z, fx.sem, fx.n);
    }
  }
  return true;
}
