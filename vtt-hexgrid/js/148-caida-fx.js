// js/148-caida-fx.js — 💀 Cuando tu personaje cae (dueño, 2026-12-03/04: «cuando alguien cae, que en su pantalla aparezca la pantalla roja con el
// contador, como si hubiera muerto, y ahí un efecto de "no te moriste porque tenés tal cosa"; si tenés una sola cosa, que se active sola la
// animación»).
//
// Solo en la pantalla del jugador cuyo personaje cae (no el GM, no los demás: ellos ven el token apagado y, si vuelve, la animación de siempre).
//   - Cae sin con qué volver (o con varias formas, para elegir): la pantalla roja con el contador (actualizarMuerteMapa, js/13) entra con un
//     fogonazo rojo que late una vez, el contador aparece grande en el centro y se asienta arriba, y la cámara viaja hasta su token
//     (caidaEntrada).
//   - Vuelve con algo (☥ Ankh, 🔥 Llama de Fénix, 😇 Pacto, 💉 Revive): antes de la animación de resurrección (js/125), si la pantalla roja no estaba,
//     sale igual, como si hubiera muerto (el fogonazo y el contador en 5); después, «…pero no: tenés el Ankh»: el ícono sube grande con su brillo,
//     el rojo se lava al color de esa forma y se va, la cámara viaja al token y ahí arranca la animación (caidaSalvado → cuánto esperar).
//   - Con «Menos animaciones»: nada de esto (la pantalla roja aparece quieta, como antes, y la cámara salta).

const CAIDA_FORMAS = {
  ankh: {icono: '☥', nombre: 'el Ankh', color: '255,206,84'},
  llama: {icono: '🔥', nombre: 'la Llama de Fénix', color: '255,140,50'},
  pacto: {icono: '😇', nombre: 'el Pacto', color: '170,110,255'},
  revive: {icono: '💉', nombre: 'un Revive', color: '255,120,170'},
};
const caidaPoco = () => { try{ return menosAnimaciones(); }catch(e){ return false; } };
// ¿Este token es el personaje de este jugador? (el GM no: maneja a todos)
function caidaEsMio(t){
  return !!(t && !soyGM && fbUsuario && t.tipo === 'pj' && t.duenoUid === fbUsuario.uid && t.fichaId && !String(t.fichaId).includes(SEP_INVOCACION));
}
// 🎥 La cámara viaja (no salta) hasta un punto del mapa.
let caidaViaje = 0;
function caidaCamara(x, y, ms){
  if(caidaPoco() || !ms){ centrarEn(x, y); return; }
  const x0 = vista.x, y0 = vista.y, x1 = anchoPx / 2 - x * vista.zoom, y1 = altoPx / 2 - y * vista.zoom, t0 = performance.now(), yo = ++caidaViaje;
  const paso = () => {
    if(yo !== caidaViaje) return;
    const u = Math.min(1, (performance.now() - t0) / ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    vista.x = x0 + (x1 - x0) * e; vista.y = y0 + (y1 - y0) * e; pedirDibujo();
    if(u < 1) requestAnimationFrame(paso); else guardarVista();
  };
  requestAnimationFrame(paso);
}
function caidaCamaraAlToken(t, ms){ if(t) { const p = hexCentro(t.col, t.fila); caidaCamara(p.x, p.y, ms); } }

// El velo que va encima de todo (no bloquea los clics).
function caidaVelo(){
  let v = document.getElementById('caida-fx');
  if(v) v.remove();
  v = document.createElement('div');
  v.id = 'caida-fx';
  v.style.cssText = 'position:fixed;inset:0;z-index:70;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:\'Space Mono\',monospace;text-align:center';
  document.body.appendChild(v);
  return v;
}
const caidaFondo = (c, a1, a2) => `radial-gradient(ellipse at center,rgba(${c},${a1}) 30%,rgba(${c},${a2}) 100%)`;
// La «muerte» de mentira: el fogonazo rojo y el contador en 5, grande en el centro.
function caidaMuerteHtml(turnos){
  return `<div data-caida="cont" style="color:#FFB4B4;text-shadow:0 0 14px #000,0 0 30px rgba(255,0,0,.6);background:rgba(40,0,0,.55);padding:14px 30px;border-radius:12px">
    <div style="font-size:15px;letter-spacing:.18em">INCONSCIENTE · turnos hasta morir</div>
    <div data-caida="num" style="font-size:96px;font-weight:700;line-height:1">${turnos}</div></div>`;
}
function caidaFogonazo(v){
  v.animate([
    {background: caidaFondo('150,0,0', 0.75, 0.95)},
    {background: caidaFondo('150,0,0', 0.15, 0.55), offset: 0.35},
    {background: caidaFondo('150,0,0', 0.35, 0.7), offset: 0.55},
    {background: caidaFondo('150,0,0', 0.12, 0.5)},
  ], {duration: 1300, easing: 'ease-out', fill: 'forwards'});
  const c = v.querySelector('[data-caida="cont"]');
  if(c) c.animate([{transform: 'scale(2.2)', opacity: 0}, {transform: 'scale(.92)', opacity: 1, offset: 0.55}, {transform: 'scale(1)', opacity: 1}],
    {duration: 650, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards'});
}

// 💀 Cae de verdad (la pantalla roja recién aparece): el fogonazo, el contador que entra grande y se asienta arriba, la cámara a su token.
let caidaUltimaEntrada = 0;
function caidaEntrada(rojo){
  if(caidaPoco() || performance.now() < 6000 || Date.now() - caidaUltimaEntrada < 15000) return;   // (al abrir el mapa, no)
  if(performance.now() < caidaSalvadoHasta) return;   // ya se está mostrando la de «no te moriste»
  caidaUltimaEntrada = Date.now();
  const v = caidaVelo();
  caidaFogonazo(v);
  v.animate([{opacity: 1}, {opacity: 1, offset: 0.7}, {opacity: 0}], {duration: 1900, fill: 'forwards'}).onfinish = () => v.remove();
  const txt = rojo && rojo.querySelector('#muerte-mapa-txt');
  if(txt) txt.animate([{transform: 'translate(-50%, 38vh) scale(2.6)', opacity: 0}, {transform: 'translate(-50%, 38vh) scale(2.3)', opacity: 1, offset: 0.2},
    {transform: 'translate(-50%, 38vh) scale(2.3)', opacity: 1, offset: 0.55}, {transform: 'translateX(-50%) scale(1)', opacity: 1}],
    {duration: 2200, easing: 'ease-in-out'});
  const fid = typeof fichaPrincipalId === 'function' ? fichaPrincipalId() : '';
  const t = fid ? [...tokens.values()].find(x => x.fichaId === fid) : null;
  setTimeout(() => caidaCamaraAlToken(t, 1100), 700);
}

// ☥ Vuelve con algo: la muerte de mentira (si la roja no estaba) y el «no te moriste». → cuántos ms esperar antes de la animación del token.
let caidaSalvadoHasta = 0;
function caidaSalvado(t, forma){
  const f = CAIDA_FORMAS[forma];
  if(!f || !caidaEsMio(t) || caidaPoco()) return 0;
  const rojo = document.getElementById('muerte-mapa');
  const yaRojo = !!(rojo && !rojo.hidden);
  const v = caidaVelo();
  const muerte = yaRojo ? 0 : 1700;   // primero, como si hubiera muerto
  const total = muerte + 1500;
  caidaSalvadoHasta = performance.now() + total + 500;
  if(!yaRojo){
    v.innerHTML = caidaMuerteHtml(5);
    caidaFogonazo(v);
  }else v.style.background = caidaFondo('150,0,0', 0.12, 0.5);
  setTimeout(() => {
    // «…pero no»: el contador se apaga, sube el ícono con su brillo y el rojo se lava a su color.
    const c = v.querySelector('[data-caida="cont"]');
    if(c) c.animate([{opacity: 1, filter: 'blur(0)', transform: 'scale(1)'}, {opacity: 0, filter: 'blur(6px)', transform: 'scale(.8)'}], {duration: 450, fill: 'forwards'});
    const s = document.createElement('div');
    s.style.cssText = 'position:absolute;display:flex;flex-direction:column;align-items:center;gap:6px';
    s.innerHTML = `<div style="font-size:120px;line-height:1;filter:drop-shadow(0 0 18px rgba(${f.color},.95)) drop-shadow(0 0 40px rgba(${f.color},.7))">${f.icono}</div>
      <div style="font-size:22px;font-weight:700;color:#fff;text-shadow:0 0 10px #000,0 0 22px rgba(${f.color},.9);background:rgba(0,0,0,.45);padding:6px 18px;border-radius:10px">…pero no te moriste: tenés ${f.nombre}</div>`;
    v.appendChild(s);
    s.animate([{transform: 'translateY(40px) scale(.3)', opacity: 0}, {transform: 'translateY(0) scale(1.08)', opacity: 1, offset: 0.45}, {transform: 'scale(1)', opacity: 1, offset: 0.75}, {transform: 'scale(1.15)', opacity: 0}],
      {duration: 1500, easing: 'ease-out', fill: 'forwards'});
    v.animate([{background: caidaFondo('150,0,0', 0.15, 0.55)}, {background: caidaFondo(f.color, 0.3, 0.45), offset: 0.4}, {background: caidaFondo(f.color, 0, 0)}],
      {duration: 1500, easing: 'ease-in', fill: 'forwards'}).onfinish = () => v.remove();
    if(rojo) rojo.animate([{opacity: 1}, {opacity: 0}], {duration: 900, fill: 'forwards'}).onfinish = () => { try{ rojo.getAnimations().forEach(a => a.cancel()); }catch(e){} };
    caidaCamaraAlToken(t, 900);
  }, muerte);
  return total;
}
