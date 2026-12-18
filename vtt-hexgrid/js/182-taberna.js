/* =========================================================
   🍺 EL BOTÓN DE LA TABERNA (2026-12-18, dueño: «una página aparte, pero que se abra desde el menú lateral del mapa, así como está la tienda»)
   El 🍺 del borde izquierdo abre taberna/taberna.html en otra pestaña, para todos. Late mientras haya una mesa de Tres copas abierta
   (un momento tipo 'taberna' sin cerrar; js/16 no lo muestra como tarjeta).
   ========================================================= */
let tabernaEscucha = null;
function tabernaArrancar(){
  const b = $('#toolkit-taberna');
  if(!b || !fbDb || !fbMiembro || !FB_CAMPANA) return false;
  b.hidden = false;
  b.onclick = () => window.open('../taberna/taberna.html?partida=' + encodeURIComponent(FB_CAMPANA), 'taberna-' + FB_CAMPANA);
  if(!tabernaEscucha){
    tabernaEscucha = fbDb.collection(fbRutaCampana('momentos')).where('tipo', '==', 'taberna').onSnapshot(snap => {
      const abierta = snap.docs.some(d => (d.data() || {}).estado !== 'cerrada');
      b.classList.toggle('abierta', abierta);
      b.title = abierta ? 'Taberna: ¡hay una mesa de Tres copas abierta! Tocá para sentarte (se abre en otra pestaña)'
        : 'Taberna: la mesa de Tres copas (se abre en otra pestaña). Brilla cuando hay una mesa abierta';
    }, () => {});
  }
  return true;
}
(function tabernaEsperar(){ if(!tabernaArrancar()) setTimeout(tabernaEsperar, 1500); })();
