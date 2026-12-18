/* 🌫 La niebla propia del GM (2026-12-18, dueño: «una herramienta para probar como máster… activar la niebla de guerra propia… que el GM tenga
   una niebla de guerra gris que le permita ver solamente lo que ve sus fichas, sus tokens»).
   Solo el GM, por navegador (`nieblaPropiaGM`, js/02; `localStorage` `niebla-propia-gm`). Se prende en el menú 👁 («🌫 Mi niebla») y se apaga
   ahí o tocando el cartel de arriba.
   - Sobre todo lo que sus creeps no ven, la niebla gris (solo la gris: «el GM ya sabe la forma del mapa»), encima de los tokens, como a un jugador.
     Lo que ven = `visionCreepsCalcular` (js/03: el cono y la luz de cada creep, lo que tapan los sólidos, la casilla desde donde atacó un personaje).
   - Un personaje, una invocación o un token suelto de un jugador se ve solo si los creeps lo ven: `tokenVisiblePorNiebla` (js/03) usa
     `creepsVen(t, true)` (también si lleva luz y nada tapa la línea). Los tokens del GM se ven siempre.
   - Funciona aunque la niebla del mapa esté apagada; «👁 Ver como jugador» la tapa (manda esa). Sin creeps en el mapa, no se ve nada.
   Es solo cómo lo ve esta pantalla: no cambia ninguna regla ni escribe nada. */
const nieblaPropiaAplica = () => soyGM && nieblaPropiaGM && !nieblaComoJugador;

// Lo llama `dibujar` (js/05) después de los tokens, con la caja visible (a, b).
function nieblaPropiaDibujar(z, a, b){
  const vc = visionCreepsCalcular();
  const margen = HEX * 2;
  const x0 = a.x - margen, y0 = a.y - margen, x1 = b.x + margen, y1 = b.y + margen;
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  vc.vistas.forEach(k => {
    const c = nbUnpack(k), p = hexCentro(c.col, c.fila);
    if(p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) trazarHex(p.x, p.y);
  });
  ctx.fillStyle = 'rgba(58,60,70,.6)';   // la misma gris que ven los jugadores
  ctx.fill('evenodd');
}

function renderNieblaPropia(){
  const btn = $('#btn-niebla-propia');
  if(btn){
    btn.classList.toggle('primary', !!nieblaPropiaGM);
    btn.textContent = nieblaPropiaGM ? '🌫 Mi niebla · apagar' : '🌫 Mi niebla (la de los creeps)';
  }
  const ban = $('#banner-niebla-propia');
  if(ban) ban.hidden = !nieblaPropiaAplica();
}
function alternarNieblaPropia(prender){
  nieblaPropiaGM = typeof prender === 'boolean' ? prender : !nieblaPropiaGM;
  try{ localStorage.setItem('niebla-propia-gm', nieblaPropiaGM ? '1' : ''); }catch(e){}
  if(nieblaPropiaGM && nieblaComoJugador) $('#btn-niebla-jugador').click();   // las dos no van juntas: «Ver como jugador» taparía esta
  toast(nieblaPropiaGM ? '🌫 Jugando con la niebla de tus creeps: solo ves lo que ellos ven' : '🌫 Volviste a verlo todo');
  renderNiebla(); pedirDibujo();
}
// El cartel de arriba mientras dura (se toca para volver a verlo todo).
(() => {
  const b = document.createElement('button');
  b.id = 'banner-niebla-propia'; b.type = 'button'; b.hidden = true;
  b.textContent = '🌫 Ves solo lo que ven tus creeps · tocá para volver a verlo todo';
  b.style.cssText = 'position:fixed;top:118px;left:50%;transform:translateX(-50%);z-index:40;padding:6px 14px;border-radius:999px;border:1px solid #9aa0b4;background:rgba(31,26,32,.92);color:#c9cde0;font:600 12.5px "Space Grotesk",system-ui,sans-serif;cursor:pointer';
  b.onclick = () => alternarNieblaPropia(false);
  document.body.appendChild(b);
})();
if($('#btn-niebla-propia')) $('#btn-niebla-propia').onclick = () => alternarNieblaPropia();
renderNieblaPropia();
