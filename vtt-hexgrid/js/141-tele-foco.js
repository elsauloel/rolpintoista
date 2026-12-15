// js/141-tele-foco.js — 📺 Mientras dura la tele, se ve (2026-11-29, cola «El cartel de la trampa tapa la tele del Portal cósmico»; dueño: «se
// tendrían que minimizar los menús, enfocar en los tokens durante la animación, y después volver a abrir el menú»).
//
// Cuando una pantalla empieza a dibujar la tele de un teletransporte (blinkTvEmpezar, js/111) y ve al token en la salida o en la llegada:
//   1. se apartan los carteles y cuadros que tapan el mapa: el cuadro del duelo se repliega a su token (Duelo.apartar) y el resto (el cartel de la
//      trampa y los demás avisos al centro, los carteles chicos, la Botonera o las Acciones, la ficha lite, el menú del token, una pregunta) se
//      desvanece un momento (la clase `tele-foco` en <html>);
//   2. la cámara viaja hasta que se vean la salida y la llegada (centrada entre las dos; si no entran, se aleja lo justo: comun/tele-foco.js);
//   3. cuando la tele termina (también si se quedó esperando al token), vuelve todo: los carteles reaparecen y la cámara vuelve adonde estaba, salvo
//      que el usuario la haya movido mientras tanto (ahí se queda donde la dejó).
// La tele no corre con «reducir movimiento» (blinkTvPoco): entonces nada de esto pasa. Una pantalla que no ve al token no aparta nada ni mueve nada.
// Una tele que empieza mientras ya hay otra en foco se suma a la espera (no vuelve a mover la cámara).
const TELE_FOCO_VIAJE = 380;     // ms que tarda la cámara en llegar (y en volver)
const TELE_FOCO_RESPIRO = 350;   // ms que se queda mirando después de que la tele termina
const TELE_FOCO_TOPE = 15000;    // como mucho: después vuelve todo igual
let teleFoco = null;             // {ids: Set, antes, puesta, movio, duelo, t0, reloj, anim}

function teleFocoEstilos(){
  if(document.getElementById('tele-foco-css')) return;
  const s = document.createElement('style');
  s.id = 'tele-foco-css';
  const sel = ['.aviso-combate-fondo', '.aviso-carteles-col', '.aviso-combate-cartel.abajo', '#botonera-capa', '#hud', '#ficha-lite', '.cfj-fondo'];
  s.textContent = `${sel.map(x => 'html.tele-foco ' + x).join(',')}{opacity:0 !important;pointer-events:none !important;transition:opacity .22s ease !important}
    ${sel.map(x => 'html.tele-foco-vuelve ' + x).join(',')}{transition:opacity .3s ease !important}`;
  document.head.appendChild(s);
}
// ¿Hay algo a la vista que tape el mapa? (para saber si hace falta esperar a que se desvanezca)
function teleFocoHayCarteles(){
  const vis = el => el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
  return [...document.querySelectorAll('.aviso-combate-fondo, .aviso-combate-cartel, #botonera-capa:not([hidden]), #ficha-lite, .cfj-fondo')].some(vis);
}
// Los puntos que esta pantalla ve: la salida y la llegada de cada token de la tele (solo los lados donde lo vería; js/111 blinkTvVeoEn).
function teleFocoPuntos(fxs){
  const pts = [];
  fxs.forEach(fx => {
    if(blinkTvVeoEn(fx.id, fx.deCel)) pts.push(fx.de);
    if(!fx.sale && blinkTvVeoEn(fx.id, fx.aCel)) pts.push(fx.a);
  });
  return pts;
}
// La cámara de viaje: de la vista de ahora a `meta` en TELE_FOCO_VIAJE ms. Si el usuario la mueve en el camino (rueda, arrastre, Centrar), se corta
// y queda marcada como movida (así no se la vuelve a llevar a ningún lado).
function teleFocoViajar(f, meta, alFin){
  if(f.anim) cancelAnimationFrame(f.anim);
  const desde = {...vista}, t0 = performance.now();
  let ultima = {...vista};
  const paso = ahora => {
    if(f.cortado) return;
    if(!TeleFoco.casiIgual(vista, ultima, 0.5)){ f.movio = true; f.anim = 0; if(alFin) alFin(); return; }   // la movió el usuario: queda ahí
    const u = TeleFoco.suave((ahora - t0) / TELE_FOCO_VIAJE);
    const v = TeleFoco.interpolar(desde, meta, u, anchoPx, altoPx);
    vista.x = v.x; vista.y = v.y; vista.zoom = v.zoom;
    ultima = {...vista};
    pedirDibujo();
    if(u < 1) f.anim = requestAnimationFrame(paso);
    else{ f.anim = 0; if(alFin) alFin(); }
  };
  f.anim = requestAnimationFrame(paso);
}
let teleFocoVuelta = null;   // la cámara volviendo: {antes, anim, cortado}
// Lo llama blinkTvEmpezar (js/111) con las teles que acaba de poner. → cuántos ms esperar antes de arrancar la animación (lo que tarda en apartarse
// todo y en llegar la cámara); 0 si no hizo nada.
function teleFocoEmpezar(fxs){
  if(!Array.isArray(fxs) || !fxs.length || typeof TeleFoco === 'undefined') return 0;
  const pts = teleFocoPuntos(fxs);
  if(!pts.length) return 0;   // 🙈 esta pantalla no lo ve: nada
  if(teleFoco){ fxs.forEach(fx => teleFoco.ids.add(fx.id)); return 0; }   // ya hay una en foco: espera también a esta
  teleFocoEstilos();
  // Si la cámara venía volviendo de otra tele, se corta ahí y «donde estaba» sigue siendo lo de antes de aquella.
  let antes = {...vista};
  if(teleFocoVuelta){ teleFocoVuelta.cortado = true; if(teleFocoVuelta.anim) cancelAnimationFrame(teleFocoVuelta.anim); if(!teleFocoVuelta.movio) antes = teleFocoVuelta.antes; teleFocoVuelta = null; }
  const f = teleFoco = {ids: new Set(fxs.map(fx => fx.id)), antes, puesta: null, movio: false, duelo: '', t0: Date.now(), reloj: 0, anim: 0};
  let espera = 0;
  // 1 · El cuadro del duelo se repliega a su token (vuelve al terminar).
  try{
    const ab = typeof Duelo !== 'undefined' && Duelo.abiertoId ? Duelo.abiertoId() : null;
    if(ab && Duelo.apartar && num(Duelo.apartar(ab, 0)) > 0){ f.duelo = ab; espera = Math.max(espera, 380); }
  }catch(err){ console.error('Tele: no se pudo apartar el duelo', err); }
  // 2 · Lo demás se desvanece.
  if(teleFocoHayCarteles()) espera = Math.max(espera, 240);
  document.documentElement.classList.remove('tele-foco-vuelve');
  document.documentElement.classList.add('tele-foco');
  // 3 · La cámara, si el usuario no está arrastrando ni eligiendo algo en el mapa.
  const ocupado = (typeof arrastre !== 'undefined' && arrastre) || (typeof paneo !== 'undefined' && paneo) || (typeof elegirDestinoCb !== 'undefined' && elegirDestinoCb);
  if(!ocupado && anchoPx > 0 && altoPx > 0){
    const meta = TeleFoco.vistaPara({puntos: pts, ancho: anchoPx, alto: altoPx, vista, zoomMin: typeof ZOOM_MIN !== 'undefined' ? ZOOM_MIN : 0.2});
    if(!TeleFoco.casiIgual(meta, vista, 30)){
      f.puesta = meta;
      teleFocoViajar(f, meta);
      espera = Math.max(espera, TELE_FOCO_VIAJE);
    }
  }
  f.reloj = setInterval(teleFocoRevisar, 120);
  return espera;
}
// ¿Terminó la tele? (ya no queda ninguna de las suyas en BLINK_TV: terminada, o la esperó y no llegó) → vuelve todo.
function teleFocoRevisar(){
  const f = teleFoco;
  if(!f) return;
  const sigue = BLINK_TV.some(fx => f.ids.has(fx.id));
  if(sigue && Date.now() - f.t0 < TELE_FOCO_TOPE){ f.finDesde = 0; return; }
  if(!f.finDesde){ f.finDesde = Date.now(); return; }
  if(Date.now() - f.finDesde < TELE_FOCO_RESPIRO) return;
  teleFocoTerminar();
}
function teleFocoTerminar(){
  const f = teleFoco;
  if(!f) return;
  teleFoco = null;
  clearInterval(f.reloj);
  f.cortado = true;
  if(f.anim){ cancelAnimationFrame(f.anim); f.anim = 0; }
  const html = document.documentElement;
  html.classList.add('tele-foco-vuelve');
  html.classList.remove('tele-foco');
  setTimeout(() => { if(!teleFoco) html.classList.remove('tele-foco-vuelve'); }, 400);
  if(f.duelo){ try{ Duelo.volverApartado(f.duelo); }catch(err){} }
  // La cámara vuelve adonde estaba si nadie la tocó (sigue donde la dejó el viaje); si el usuario la movió, se queda donde la dejó.
  const vuelve = f.puesta && !f.movio && TeleFoco.casiIgual(vista, f.puesta, 0.5);
  if(!vuelve){ guardarVista(); pedirDibujo(); return; }
  const v = teleFocoVuelta = {antes: f.antes, anim: 0, cortado: false, movio: false};
  teleFocoViajar(v, f.antes, () => { if(teleFocoVuelta === v) teleFocoVuelta = null; guardarVista(); pedirDibujo(); });
}
