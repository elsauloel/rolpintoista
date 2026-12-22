/* 👹 La niebla de los creeps (el nombre desde el 2026-12-22; antes «tu niebla» o «la niebla propia del GM»; en el código, `nieblaPropia…`) (2026-12-18, dueño: «una herramienta para probar como máster… activar la niebla de guerra propia… que el GM tenga
   una niebla de guerra gris que le permita ver solamente lo que ve sus fichas, sus tokens»).
   Solo el GM, por navegador (`nieblaPropiaGM`, js/02; `localStorage` `niebla-propia-gm`). Se prende y se apaga con la bolita 👹 de la columna de
   la derecha (js/179; desde el 2026-12-18 ya no está en el menú 👁).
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
  if(btn) btn.hidden = true;   // (salió del menú 👁: ahora es la bolita 👹)
  // 🔘 Una sola bolita (2026-12-18, dueño: «hay tres botones que parecen trabajar sobre esa función… debería manejarse todo desde un único botón
  // redondo. El del menú desplegable ya no debería estar»): siempre a la vista para el GM, se prende y se apaga con un clic (antes: el botón del menú
  // 👁 y un aviso que se desplegaba con «Apagar»). El 👹 la separa de la 🌫 de arriba (la niebla del mapa, la de los jugadores).
  // (Siempre a la vista, también con «Ver como jugador»: ahí figura apagada porque manda esa, y un clic vuelve a la de los creeps; 2026-12-22.)
  avisoVista('niebla-propia', soyGM && fbMiembro ? {icono: '👹', toggle: true, on: nieblaPropiaAplica(), color: '#c98b8b',
    titulo: nieblaPropiaAplica() ? 'Niebla de los creeps: prendida' : 'Niebla de los creeps: apagada',
    globo: nieblaPropiaAplica() ? 'Niebla de los creeps, prendida: en gris, lo que ninguno de tus creeps ve, con los personajes de ahí escondidos. Solo en tu pantalla — tocá para apagarla'
      : 'Niebla de los creeps, apagada: prendela para ver solo lo que ven tus creeps. Solo en tu pantalla — tocá para prenderla',
    alAccion: () => alternarNieblaPropia()} : null);   // 🗂 la columna de avisos (js/179)
  // 👥 (2026-12-18, dueño: «cuando el GM elige jugar con su propia niebla encendida, debe poder elegir si ver o no los tokens de los jugadores»):
  // una bolita que se prende y se apaga, solo mientras la niebla propia está prendida. Prendida, los personajes, invocaciones y tokens sueltos de
  // los jugadores se ven siempre (la niebla gris sigue igual); apagada, solo los que ven sus creeps.
  avisoVista('niebla-propia-pj', nieblaPropiaAplica() ? {icono: '👥', toggle: true, on: !!nieblaPropiaVerPj, color: '#7fb2ff',
    titulo: nieblaPropiaVerPj ? 'Ves a los jugadores (tocá para esconderlos)' : 'Los jugadores, escondidos si tus creeps no los ven (tocá para verlos)',
    alAccion: () => alternarNieblaPropiaVerPj()} : null);
}
function alternarNieblaPropiaVerPj(){
  nieblaPropiaVerPj = !nieblaPropiaVerPj;
  try{ localStorage.setItem('niebla-propia-ver-pj', nieblaPropiaVerPj ? '1' : ''); }catch(e){}
  toast(nieblaPropiaVerPj ? '👥 Ves a los personajes de los jugadores' : '👥 Los personajes que tus creeps no ven, escondidos');
  renderNiebla(); pedirDibujo();
}
function alternarNieblaPropia(prender){
  nieblaPropiaGM = typeof prender === 'boolean' ? prender : !nieblaPropiaAplica();
  try{ localStorage.setItem('niebla-propia-gm', nieblaPropiaGM ? '1' : ''); }catch(e){}
  if(nieblaPropiaGM && nieblaComoJugador) $('#btn-niebla-jugador').click();   // las dos no van juntas: «Ver como jugador» taparía esta
  toast(nieblaPropiaGM ? '👹 Niebla de los creeps: solo ves lo que ellos ven' : '👹 Niebla de los creeps apagada: ves todo');
  renderNiebla(); pedirDibujo();
}
if($('#btn-niebla-propia')) $('#btn-niebla-propia').onclick = () => alternarNieblaPropia();
renderNieblaPropia();
