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
// La coronita, centrada arriba del lado de arriba del hexágono.
function jefeCoronaDibujar(t, est, x, y, rad, z){
  if(!tokenEsJefe(t)) return;
  const w = Math.max(14 / z, rad * 0.62), h = w * 0.62;
  const cy = y - rad * 0.87 - h * 0.35;   // apoyada sobre el lado de arriba
  const x0 = x - w / 2, x1 = x + w / 2, base = cy + h / 2, top = cy - h / 2;
  ctx.save();
  if(est && est.muerto) ctx.globalAlpha *= 0.55;
  ctx.beginPath();
  ctx.moveTo(x0, base);
  ctx.lineTo(x0, top + h * 0.25);
  ctx.lineTo(x0 + w * 0.25, top + h * 0.6);
  ctx.lineTo(x, top);
  ctx.lineTo(x1 - w * 0.25, top + h * 0.6);
  ctx.lineTo(x1, top + h * 0.25);
  ctx.lineTo(x1, base);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, top, 0, base);
  g.addColorStop(0, '#ffe58a'); g.addColorStop(1, '#d99a1e');
  ctx.fillStyle = g;
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 3;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.2 / z, w * 0.06);
  ctx.strokeStyle = '#5a3a08';
  ctx.stroke();
  // Las tres piedritas
  const r = w * 0.065;
  [[x0, top + h * 0.25], [x, top], [x1, top + h * 0.25]].forEach(([px, py], i) => {
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = i === 1 ? '#e0384a' : '#fff3c4'; ctx.fill();
    ctx.lineWidth = Math.max(0.8 / z, r * 0.4); ctx.stroke();
  });
  ctx.restore();
}
