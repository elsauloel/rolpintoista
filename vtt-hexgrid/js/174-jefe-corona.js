// js/174-jefe-corona.js — 👑 El jefe se ve en el mapa (2026-12-16, dueño: «al marcar a un creep como jefe, encima del token aparezca una coronita, y
// que el token tenga un glow sutil en el borde»). `jefe` viaja en lo público del creep (CreepCalculo.tarjetaPublica; lo copia escucharVinculables,
// js/09). Lo dibuja el recorrido de los tokens de js/05 (solo los que esta pantalla ve): el resplandor antes del borde y la corona después.
function tokenEsJefe(t){
  if(!t || t.tipo !== 'creep' || !t.fichaId) return false;
  const v = typeof vinculo === 'function' ? vinculo(t) : null;
  return !!(v && v.jefe === true);
}
// El resplandor dorado, suave, alrededor del hexágono (sin animación: no obliga a redibujar). Apagado si está caído.
function jefeGlowDibujar(t, est, puntos, rad, z){
  if(!tokenEsJefe(t) || (est && est.muerto)) return;
  ctx.save();
  if(!jefePuntasDe(t).q) ctx.globalAlpha *= 0.2;   // 💥 la protección rota: casi apagado
  ctx.shadowColor = 'rgba(255,205,90,.85)';
  ctx.shadowBlur = Math.max(6, rad * 0.45) * (typeof vista !== 'undefined' ? vista.zoom : 1);
  for(let i = 0; i < 2; i++){
    trazarPuntos(puntos);
    ctx.lineWidth = Math.max(2 / z, rad * 0.08);
    ctx.strokeStyle = 'rgba(255,214,110,.55)';
    ctx.stroke();
  }
  ctx.restore();
}
/* 👑 La corona es el contador de la Protección de jefe (2026-12-24, dueño: «que la corona misma del token sea el contador… cada vez que le baja en 1 se
   rompe una punta de la corona, que tiene 3»). Una punta por carga (`jefePuntas` = [quedan, máximo], de CreepCalculo.tarjetaPublica; el máximo es 3
   salvo que el GM lo cambie). Cada punta que se pierde salta en pedazos; sin puntas, la banda queda gris y rajada y el resplandor casi se apaga; al
   recargarse las puntas vuelven a crecer con un brillo. Lo ven todas las pantallas: cada una compara con lo último que dibujó (`jefeCoronas`). */
const JEFE_ROMPE = {golpe: 260, cada: 200, vuelo: 950, fin: 350}, JEFE_CRECE = {empieza: 220, cada: 230, punta: 380, fin: 650};
const jefeCoronas = new Map();   // fichaId → {q, max, anim: {rompe, puntas: [las que cambian, en orden], t0, dur}}
function jefePuntasDe(t){
  const v = typeof vinculo === 'function' ? vinculo(t) : null, p = v && v.jefePuntas;
  const max = Array.isArray(p) ? Math.max(1, Math.min(9, Math.round(Number(p[1])) || 3)) : 3;
  return {max, q: Array.isArray(p) ? Math.max(0, Math.min(max, Math.round(Number(p[0])) || 0)) : max};
}
// En qué orden se rompen: de afuera hacia adentro (derecha, izquierda…); la del medio, la última. Se recargan al revés.
function jefeOrdenPuntas(max){
  const o = [];
  for(let a = 0, b = max - 1; a <= b; a++, b--){ o.push(b); if(a !== b) o.push(a); }
  return o;
}
// La corona de este creep y su animación, si cambió desde la última vez. → {q, max, anim}
function jefeCoronaEstado(id, hay, ahora){
  let c = jefeCoronas.get(id);
  if(!c || c.max !== hay.max){ c = {...hay, anim: null}; jefeCoronas.set(id, c); return c; }
  if(c.q !== hay.q){
    const o = jefeOrdenPuntas(hay.max), rompe = hay.q < c.q, rotas = hay.max - hay.q, antes = hay.max - c.q;
    const puntas = rompe ? o.slice(antes, rotas) : o.slice(rotas, antes).reverse(), J = rompe ? JEFE_ROMPE : JEFE_CRECE;
    c.anim = {rompe, puntas, t0: ahora, dur: rompe ? J.golpe + J.cada * (puntas.length - 1) + J.vuelo + J.fin : J.empieza + J.cada * (puntas.length - 1) + J.punta + J.fin};
    c.q = hay.q;
  }
  if(c.anim && ahora - c.anim.t0 >= c.anim.dur) c.anim = null;
  return c;
}
const jefe01 = v => Math.max(0, Math.min(1, v)), jefeSuave = v => { v = jefe01(v); return v * v * (3 - 2 * v); };
function jefeMezcla(a, b, k){ return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(',')})`; }
// La corona, centrada arriba del lado de arriba del hexágono. → true mientras se anima
function jefeCoronaDibujar(t, est, x, y, rad, z){
  if(!tokenEsJefe(t)) return false;
  const ahora = performance.now(), c = jefeCoronaEstado(t.fichaId, jefePuntasDe(t), ahora), an = c.anim, max = c.max;
  const e = an ? ahora - an.t0 : 0, orden = jefeOrdenPuntas(max);
  // Cuánto hay de cada punta (0: rota · 1: entera) y cuánto brilla.
  const crece = Array(max).fill(1), brillo = Array(max).fill(0);
  orden.slice(0, max - c.q).forEach(k => { crece[k] = 0; });
  let gris = c.q ? 0 : 1, escala = 1, dx = 0, destello = -1;
  if(an){
    const J = an.rompe ? JEFE_ROMPE : JEFE_CRECE;
    const sube = jefeSuave(e / 200), baja = 1 - jefeSuave((e - (an.dur - J.fin)) / J.fin);
    escala = 1 + 0.9 * Math.min(sube, baja);
    an.puntas.forEach((k, i) => {
      if(an.rompe){
        const d = e - J.golpe - J.cada * i;   // desde que salta esta punta
        crece[k] = d < 0 ? 1 : 0;
        brillo[k] = d < 0 ? jefe01(1 + d / J.golpe) : 1 - jefe01(d / 260);
        if(d > -J.golpe && d < 220) dx = Math.sin(e / 14) * 0.05 * (d < 0 ? 1 + d / J.golpe : 1 - d / 220);
      }else{
        const d = e - J.empieza - J.cada * i, v = jefe01(d / J.punta);
        crece[k] = v < 1 ? jefeSuave(v) * (1 + 0.25 * Math.sin(v * Math.PI)) : 1;
        brillo[k] = d > 0 ? 1 - jefe01((d - J.punta * 0.5) / 420) : 0;
      }
    });
    if(an.rompe){ if(!c.q) gris = jefeSuave((e - J.golpe - J.cada * (an.puntas.length - 1)) / 700); }
    else{
      gris = an.puntas.length === max ? 1 - jefeSuave(e / (J.empieza + J.punta)) : 0;
      destello = (e - (an.dur - J.fin)) / J.fin;   // el brillo que la cruza al terminar
    }
  }
  const w = Math.max(18 / z, rad * 0.82) * (1 + 0.12 * Math.max(0, max - 3)) * escala, h = w * (max > 3 ? 0.52 : 0.64);
  const base = y - rad * 0.87 + rad * 0.1, x0 = x - w / 2 + dx * w, top = base - h;   // apoyada sobre el lado de arriba
  const X = u => x0 + u * w, Y = v => top + v * h;
  const tipX = k => max > 1 ? k / (max - 1) : 0.5, tipY = k => Math.abs(k - (max - 1) / 2) < 0.6 ? 0 : 0.16, valle = 0.6;
  ctx.save();
  if(est && est.muerto) ctx.globalAlpha *= 0.55;
  ctx.lineJoin = 'round';
  // El contorno: de cada punta, entera (o creciendo) o el muñón astillado.
  ctx.beginPath();
  ctx.moveTo(X(0), Y(1));
  if(max === 1) ctx.lineTo(X(0), Y(valle));
  for(let k = 0; k < max; k++){
    const u = tipX(k);
    if(crece[k] > 0.04) ctx.lineTo(X(u), Y(0.7 + (tipY(k) - 0.7) * crece[k]));
    else [[-0.09, 0.62], [-0.04, 0.76], [0.02, 0.6], [0.07, 0.74]].forEach(([a, b]) => { if(u + a >= 0 && u + a <= 1) ctx.lineTo(X(u + a), Y(b)); else ctx.lineTo(X(jefe01(u + a)), Y(b)); });
    if(k < max - 1) ctx.lineTo(X((tipX(k) + tipX(k + 1)) / 2), Y(valle));
  }
  if(max === 1) ctx.lineTo(X(1), Y(valle));
  ctx.lineTo(X(1), Y(1));
  ctx.closePath();
  const g = ctx.createLinearGradient(0, top, 0, base);
  g.addColorStop(0, jefeMezcla([255, 229, 138], [150, 146, 142], gris)); g.addColorStop(1, jefeMezcla([217, 154, 30], [88, 84, 82], gris));
  ctx.fillStyle = g;
  ctx.shadowColor = an ? 'rgba(255,205,90,.9)' : 'rgba(0,0,0,.6)'; ctx.shadowBlur = an ? 10 : 3;
  ctx.fill();
  ctx.shadowBlur = 0;
  const borde = jefeMezcla([90, 58, 8], [38, 34, 34], gris), lin = Math.max(1.2 / z, w * 0.055);
  ctx.lineWidth = lin; ctx.strokeStyle = borde; ctx.stroke();
  if(destello > 0 && destello < 1){   // el brillo que la cruza
    ctx.save(); ctx.clip();
    const cx = X(-0.3 + 1.6 * destello);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.moveTo(cx - w * 0.06, Y(1)); ctx.lineTo(cx + w * 0.08, Y(1)); ctx.lineTo(cx + w * 0.2, Y(0)); ctx.lineTo(cx + w * 0.06, Y(0)); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  if(gris > 0.3){   // las rajaduras de la banda
    ctx.globalAlpha *= jefe01((gris - 0.3) / 0.5);
    ctx.lineWidth = lin * 0.7;
    [[0.3, 0.64, 0.36, 0.8, 0.29, 1], [0.7, 0.66, 0.63, 0.82, 0.69, 1]].forEach(r => { ctx.beginPath(); ctx.moveTo(X(r[0]), Y(r[1])); ctx.lineTo(X(r[2]), Y(r[3])); ctx.lineTo(X(r[4]), Y(r[5])); ctx.stroke(); });
    ctx.globalAlpha = est && est.muerto ? 0.55 : 1;
  }
  // Las piedritas de las puntas enteras, y el fogonazo de la que se rompe o vuelve
  const r = w * 0.06, joya = (px, py, k, esc) => { ctx.beginPath(); ctx.arc(px, py, r * esc, 0, Math.PI * 2); ctx.fillStyle = tipY(k) === 0 ? '#e0384a' : '#fff3c4'; ctx.fill(); ctx.lineWidth = Math.max(0.8 / z, r * 0.4); ctx.strokeStyle = borde; ctx.stroke(); };
  for(let k = 0; k < max; k++){
    const px = X(tipX(k)), py = Y(0.7 + (tipY(k) - 0.7) * crece[k]);
    if(crece[k] > 0.3) joya(px, py, k, Math.min(1, crece[k]));
    if(brillo[k] > 0.01){
      const R = w * (0.16 + 0.3 * brillo[k]), rg = ctx.createRadialGradient(px, py, 0, px, py, R);
      rg.addColorStop(0, `rgba(255,255,255,${0.95 * brillo[k]})`); rg.addColorStop(0.4, `rgba(255,225,130,${0.6 * brillo[k]})`); rg.addColorStop(1, 'rgba(255,205,90,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(px, py, R, 0, Math.PI * 2); ctx.fill();
    }
  }
  // La punta rota sale volando, girando, con astillas doradas
  if(an && an.rompe) an.puntas.forEach((k, i) => {
    const s = (e - JEFE_ROMPE.golpe - JEFE_ROMPE.cada * i) / JEFE_ROMPE.vuelo;
    if(s <= 0 || s >= 1) return;
    const u = tipX(k), lado = u > 0.5 ? 1 : u < 0.5 ? -1 : (i % 2 ? -0.35 : 0.35), ox = X(u), oy = Y(0.35);
    ctx.save();
    ctx.globalAlpha *= 1 - jefeSuave((s - 0.65) / 0.35);
    ctx.save();
    ctx.translate(ox + lado * w * 0.85 * s, oy - w * 1.25 * s + w * 2.1 * s * s);
    ctx.rotate(lado * 7 * s);
    ctx.beginPath(); ctx.moveTo(0, -h * 0.32); ctx.lineTo(w * 0.12, h * 0.18); ctx.lineTo(w * 0.03, h * 0.1); ctx.lineTo(-w * 0.03, h * 0.24); ctx.lineTo(-w * 0.12, h * 0.14); ctx.closePath();
    ctx.fillStyle = '#f3c24a'; ctx.fill(); ctx.lineWidth = lin * 0.8; ctx.strokeStyle = '#5a3a08'; ctx.stroke();
    joya(0, -h * 0.32, k, 0.9);
    ctx.restore();
    ctx.fillStyle = '#ffe58a';
    for(let j = 0; j < 9; j++){
      const a = -Math.PI / 2 + (j - 4) * 0.42 + lado * 0.3, v = w * (0.7 + 0.12 * ((j * 7) % 5)), t2 = Math.min(1, s * 1.3);
      ctx.beginPath(); ctx.arc(ox + Math.cos(a) * v * t2, oy + Math.sin(a) * v * t2 + w * 0.9 * t2 * t2, w * 0.035 * (1 - s) + 0.4 / z, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  });
  // Se rompió la última: una onda que se abre
  if(an && an.rompe && !c.q){
    const s = (e - JEFE_ROMPE.golpe - JEFE_ROMPE.cada * (an.puntas.length - 1)) / 650;
    if(s > 0 && s < 1){ ctx.lineWidth = w * 0.09 * (1 - s); ctx.strokeStyle = `rgba(255,214,110,${0.9 * (1 - s)})`; ctx.beginPath(); ctx.arc(x, Y(0.6), w * (0.35 + 1.1 * s), 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.restore();
  return !!an;
}
