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
      const mesa = snap.docs.map(d => d.data() || {}).find(d => d.estado !== 'cerrada'), abierta = !!mesa;   // (su título es el juego: Tres copas, Sanata o el ajedrez)
      b.classList.toggle('abierta', abierta);
      // Para los jugadores, apagado mientras no haya mesa (dueño, 2026-12-19); el GM la puede abrir siempre.
      const gm = !!(fbMiembro && fbMiembro.gm);
      b.disabled = !abierta && !gm;
      b.title = abierta ? `Taberna: ¡hay una mesa de ${mesa.titulo || 'Tres copas'} abierta! Tocá para sentarte (se abre en otra pestaña)`
        : gm ? 'Taberna: abrí una mesa de Tres copas, de Sanata o de Ajedrez (se abre en otra pestaña)' : 'Taberna: todavía no hay ninguna mesa abierta (la abre el GM)';
    }, () => {});
  }
  return true;
}
(function tabernaEsperar(){ if(!tabernaArrancar()) setTimeout(tabernaEsperar, 1500); })();

/* 🏪 Lo mismo con la tienda (dueño, 2026-12-19: «lo mismo con el botón de la tienda»): para los jugadores, apagada mientras el GM no la
   abra; abierta, late y dice «TIENDA ABIERTA» al costado. (Antes, cerrada se podía abrir para mirar: decisión del 2026-10-22, que esto
   reemplaza.) El GM la tiene siempre a mano para armarla. */
let tiendaEscucha = null;
function tiendaBotonArrancar(){
  const b = $('#toolkit-tienda');
  if(!b || !fbDb || !fbMiembro || !FB_CAMPANA) return false;
  if(!tiendaEscucha){
    tiendaEscucha = fbDb.doc(fbRutaCampana('tienda/publicada')).onSnapshot(doc => {
      const abierta = doc.exists && (doc.data() || {}).abierta !== false;   // como comun/ficha-tienda.js: sin la marca, sigue abierta
      const gm = !!fbMiembro.gm;
      b.classList.toggle('abierta', abierta);
      b.disabled = !abierta && !gm;
      if(!gm) b.title = abierta ? 'Tienda: ¡el GM abrió la tienda! Tocá para comprar o vender' : 'Tienda: cerrada (se prende cuando el GM la abra)';
    }, () => {});
  }
  return true;
}
(function tiendaEsperar(){ if(!tiendaBotonArrancar()) setTimeout(tiendaEsperar, 1500); })();
