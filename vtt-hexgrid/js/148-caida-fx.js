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
//   - En los dos casos, el cartel «TE RE KBIÓ» (desde el 2026-12-04, sin botón: dura 4 s y sigue solo; antes con «Aceptar», como en la ficha) (dueño, 2026-12-04: «el cartel también tendría que aparecer en el
//     mapa… Le aparece el cartel, aceptar… y ahí se cierra el cartel rojo como para generar un momento de te moriste, pero te salvás»): la animación del
//     que vuelve espera al «Aceptar» (o 25 s) y recién ahí sale «…pero te salvaste: Ankh de Reencarnación».
//   - Con «Menos animaciones»: sin fogonazo ni cámara que viaja; el cartel sale igual si cae sin volver; si vuelve, la animación corta de siempre.

const CAIDA_FORMAS = {
  ankh: {icono: '☥', nombre: 'Ankh de Reencarnación', color: '255,206,84'},
  llama: {icono: '🔥', nombre: 'Llama de Fénix', color: '255,140,50'},
  pacto: {icono: '😇', nombre: 'El Pacto', color: '170,110,255'},
  revive: {icono: '💉', nombre: 'Revive', color: '255,120,170'},
};
const CAIDA_ESPERA_MAX = 25000;
const CAIDA_KBIO_MS = 4000;   // el «TE RE KBIÓ» sin botón: dura esto y sigue solo (dueño, 2026-12-04)
const caidaPoco = () => { try{ return menosAnimaciones(); }catch(e){ return false; } };
// ¿Este token es el personaje de este jugador? (el GM no: maneja a todos)
function caidaEsMio(t){
  return !!(t && !soyGM && fbUsuario && t.tipo === 'pj' && t.duenoUid === fbUsuario.uid && t.fichaId && !String(t.fichaId).includes(SEP_INVOCACION));
}
// 🎥 La cámara viaja (no salta) hasta un punto del mapa y se acerca un poco (dueño, 2026-12-04: «que el token esté un poco más cerca»).
let caidaViaje = 0;
const caidaZoomCerca = z => Math.min(ZOOM_MAX, Math.max(z * 1.6, 1.75));   // (2026-12-04, dueño: «un poquito más todavía»; antes ×1,3 y 1,35)
function caidaCamara(x, y, ms){
  const z0 = vista.zoom, z1 = Math.max(z0, caidaZoomCerca(z0));
  if(caidaPoco() || !ms){ vista.zoom = z1; centrarEn(x, y); return; }
  const cx0 = (anchoPx / 2 - vista.x) / z0, cy0 = (altoPx / 2 - vista.y) / z0, t0 = performance.now(), yo = ++caidaViaje;
  const paso = () => {
    if(yo !== caidaViaje) return;
    const u = Math.min(1, (performance.now() - t0) / ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const z = z0 + (z1 - z0) * e, cx = cx0 + (x - cx0) * e, cy = cy0 + (y - cy0) * e;
    vista.zoom = z; vista.x = anchoPx / 2 - cx * z; vista.y = altoPx / 2 - cy * z; pedirDibujo();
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

// 💀 El cartel «TE RE KBIÓ» (el mismo de la ficha), sin botón: una barrita que se vacía y a los 4 s sigue solo (Enter o Esc lo adelantan). Si ya está
// abierto, suma lo que hay que hacer al terminar.
let caidaKbioAlAceptar = [];
function caidaKbio(alAceptar){
  if(alAceptar) caidaKbioAlAceptar.push(alAceptar);
  let c = document.getElementById('caida-kbio');
  if(c) return c;
  c = document.createElement('div');
  c.id = 'caida-kbio';
  c.style.cssText = 'position:fixed;inset:0;z-index:75;display:flex;align-items:center;justify-content:center;pointer-events:auto;background:rgba(20,0,0,.25)';
  c.innerHTML = `<div data-kbio="caja" style="min-width:340px;max-width:380px;text-align:center;background:var(--panel,#1E1A1F);border:1px solid rgba(255,255,255,.08);border-top:3px solid var(--danger,#E05A4F);border-radius:8px;box-shadow:0 18px 60px rgba(0,0,0,.7);padding:34px 20px;display:flex;flex-direction:column;align-items:center;gap:18px">
    <div style="font-family:'Fraunces',serif;font-weight:900;font-size:38px;color:var(--danger,#E05A4F);letter-spacing:.02em">TE RE KBIÓ</div>
    <div data-kbio="barra" style="width:180px;height:3px;border-radius:2px;background:rgba(224,90,79,.25);overflow:hidden"><div style="height:100%;width:100%;background:var(--danger,#E05A4F);transform-origin:left"></div></div></div>`;
  document.body.appendChild(c);
  const caja = c.querySelector('[data-kbio="caja"]');
  if(!caidaPoco()) caja.animate([{transform: 'scale(1.6)', opacity: 0}, {transform: 'scale(.95)', opacity: 1, offset: 0.6}, {transform: 'scale(1)', opacity: 1}], {duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)'});
  let hecho = false;
  const aceptar = () => {
    if(hecho) return; hecho = true;
    clearTimeout(reloj); document.removeEventListener('keydown', tecla, true);
    const fin = () => c.remove();
    if(caidaPoco()) fin(); else c.animate([{opacity: 1}, {opacity: 0}], {duration: 260, fill: 'forwards'}).onfinish = fin;
    const l = caidaKbioAlAceptar; caidaKbioAlAceptar = [];
    l.forEach(f => { try{ f(); }catch(e){ console.error('Caída:', e); } });
  };
  const tecla = e => { if(e.key === 'Enter' || e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); aceptar(); } };
  document.addEventListener('keydown', tecla, true);
  const reloj = setTimeout(aceptar, CAIDA_KBIO_MS);
  const barra = c.querySelector('[data-kbio="barra"] > div');
  if(barra && !caidaPoco()) barra.animate([{transform: 'scaleX(1)'}, {transform: 'scaleX(0)'}], {duration: CAIDA_KBIO_MS, easing: 'linear', fill: 'forwards'});
  return c;
}
const caidaMiToken = () => { const fid = typeof fichaPrincipalId === 'function' ? fichaPrincipalId() : ''; return fid ? [...tokens.values()].find(x => x.fichaId === fid) : null; };

// 💀 Cae de verdad (la pantalla roja recién aparece): el fogonazo, el contador que entra grande y se asienta arriba, el cartel; al aceptar, la cámara.
let caidaUltimaEntrada = 0;
function caidaEntrada(rojo){
  if(performance.now() < 6000 || Date.now() - caidaUltimaEntrada < 15000) return;   // (al abrir el mapa, no)
  if(performance.now() < caidaSalvadoHasta) return;   // ya se está mostrando la de «te salvaste»
  caidaUltimaEntrada = Date.now();
  const t = caidaMiToken();
  // el duelo abierto baja enseguida a la tira, para que se vea la caída (dueño, 2026-12-04)
  try{ const ab = typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId(); if(ab && Duelo.bajarALaTira) Duelo.bajarALaTira(ab, true); }catch(e){}
  if(caidaPoco()){ caidaKbio(() => caidaCamaraAlToken(t, 0)); return; }
  const v = caidaVelo();
  caidaFogonazo(v);
  v.animate([{opacity: 1}, {opacity: 1, offset: 0.7}, {opacity: 0}], {duration: 1900, fill: 'forwards'}).onfinish = () => v.remove();
  const txt = rojo && rojo.querySelector('#muerte-mapa-txt');
  if(txt) txt.animate([{transform: 'translate(-50%, 38vh) scale(2.6)', opacity: 0}, {transform: 'translate(-50%, 38vh) scale(2.3)', opacity: 1, offset: 0.2},
    {transform: 'translate(-50%, 38vh) scale(2.3)', opacity: 1, offset: 0.55}, {transform: 'translateX(-50%) scale(1)', opacity: 1}],
    {duration: 2200, easing: 'ease-in-out'});
  setTimeout(() => { if(performance.now() >= caidaSalvadoHasta) caidaKbio(() => caidaCamaraAlToken(t, 1100)); }, 900);
}

// ☥ Vuelve con algo: la muerte de mentira (si la roja no estaba), el cartel y, al aceptar, «…pero te salvaste». Devuelve cuántos ms esperar antes de
// la animación del token, o -1: esperar al «Aceptar» (después llama a soltar(ms) con lo que falta).
let caidaSalvadoHasta = 0;
function caidaSalvado(t, forma, soltar){
  const f = CAIDA_FORMAS[forma];
  if(!f || !caidaEsMio(t) || caidaPoco()) return 0;
  try{ const ab = typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId(); if(ab && Duelo.bajarALaTira) Duelo.bajarALaTira(ab, true); }catch(e){}
  const rojo = document.getElementById('muerte-mapa');
  const yaRojo = !!(rojo && !rojo.hidden);
  const v = caidaVelo();
  caidaSalvadoHasta = Infinity;
  if(!yaRojo){
    v.innerHTML = caidaMuerteHtml(5);
    caidaFogonazo(v);
  }else v.style.background = caidaFondo('150,0,0', 0.12, 0.5);
  // «…pero te salvaste»: el contador se apaga, sube el ícono con su brillo y el nombre, el rojo se lava a su color, y su propio «Aceptar»
  // (dueño, 2026-12-04: «que el pero te salvaste tenga un botón aceptar y recién ahí se mueva la cámara»).
  const salvado = () => {
    caidaSalvadoHasta = Infinity;
    const c = v.querySelector('[data-caida="cont"]');
    if(c) c.animate([{opacity: 1, filter: 'blur(0)', transform: 'scale(1)'}, {opacity: 0, filter: 'blur(6px)', transform: 'scale(.8)'}], {duration: 450, fill: 'forwards'});
    const s = document.createElement('div');
    s.style.cssText = 'position:absolute;display:flex;flex-direction:column;align-items:center;gap:8px';
    s.innerHTML = `<div style="font-size:110px;line-height:1;filter:drop-shadow(0 0 18px rgba(${f.color},.95)) drop-shadow(0 0 40px rgba(${f.color},.7))">${f.icono}</div>
      <div style="background:rgba(0,0,0,.55);padding:10px 24px 14px;border-radius:10px;color:#fff;text-shadow:0 0 10px #000,0 0 22px rgba(${f.color},.9);display:flex;flex-direction:column;align-items:center;gap:4px">
        <div style="font-size:16px;letter-spacing:.12em">…PERO TE SALVASTE</div>
        <div style="font-family:'Fraunces',serif;font-size:34px;font-weight:900;color:rgb(${f.color})">${f.nombre}</div>
        <button type="button" class="btn primary" data-caida="ok" style="pointer-events:auto;margin-top:8px;text-shadow:none">Aceptar</button></div>`;
    v.appendChild(s);
    s.animate([{transform: 'translateY(40px) scale(.3)', opacity: 0}, {transform: 'translateY(0) scale(1.08)', opacity: 1, offset: 0.6}, {transform: 'scale(1)', opacity: 1}],
      {duration: 700, easing: 'ease-out', fill: 'forwards'});
    v.animate([{background: caidaFondo('150,0,0', 0.15, 0.55)}, {background: caidaFondo(f.color, 0.3, 0.45)}], {duration: 700, easing: 'ease-in', fill: 'forwards'});
    if(rojo) rojo.animate([{opacity: 1}, {opacity: 0}], {duration: 700, fill: 'forwards'}).onfinish = () => { try{ rojo.getAnimations().forEach(a => a.cancel()); }catch(e){} };
    let hecho = false;
    const seguir = () => {
      if(hecho) return; hecho = true;
      clearTimeout(reloj); document.removeEventListener('keydown', tecla, true);
      // Al aceptar: se va todo, la cámara se acerca al token y ahí arranca la animación.
      const VIAJE = 1100;
      caidaSalvadoHasta = performance.now() + VIAJE + 500;
      s.animate([{opacity: 1, transform: 'scale(1)'}, {opacity: 0, transform: 'scale(1.1)'}], {duration: 380, fill: 'forwards'});
      v.animate([{background: caidaFondo(f.color, 0.3, 0.45)}, {background: caidaFondo(f.color, 0, 0)}], {duration: 700, fill: 'forwards'}).onfinish = () => v.remove();
      caidaCamaraAlToken(t, VIAJE);
      if(typeof soltar === 'function') soltar(VIAJE);
    };
    const tecla = e => { if(e.key === 'Enter' || e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); seguir(); } };
    document.addEventListener('keydown', tecla, true);
    const reloj = setTimeout(seguir, CAIDA_ESPERA_MAX);
    s.querySelector('[data-caida="ok"]').onclick = seguir;
    setTimeout(() => { try{ s.querySelector('[data-caida="ok"]').focus(); }catch(e){} }, 60);
  };
  setTimeout(() => caidaKbio(salvado), yaRojo ? 0 : 900);
  return -1;
}
