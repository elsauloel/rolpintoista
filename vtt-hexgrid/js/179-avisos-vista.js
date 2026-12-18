/* 🗂 La columna de avisos de la vista (2026-12-18, dueño: «estas tres notificaciones sobre niebla y visibilización estorban en el juego y cada una
   tiene un lenguaje visual propio. Me gustaría unificar el lenguaje y ordenarlas en una columna vertical junto al log de la mesa»).
   Los carteles que dicen CÓMO está mirando esta pantalla (la niebla propia del GM, «Ver como jugador», «Revelar lo oculto», las zonas de riesgo,
   👹 ver como los creeps, el modo lentes) van todos acá: una columna arriba a la derecha del lienzo, pegada a la Mesa, debajo del cartel del token
   seleccionado. Todos con la misma forma: una tarjeta con su ícono, un título, un detalle chico opcional y, si se puede apagar, un botón a la derecha.
   El color del borde izquierdo dice de qué se trata. El orden es fijo (`AV_ORDEN`), así no saltan de lugar al prenderse o apagarse.
   Uso: `avisoVista(id, {icono, titulo, detalle?, color?, accion?, alAccion?, latido?, titulo_globo?})` pone o actualiza; `avisoVista(id, null)` lo saca.
   Solo redibuja si algo cambió (lo llaman desde el dibujo del mapa). Se carga antes que js/01. */
const AV_ORDEN = ['niebla-propia', 'como-jugador', 'revelando', 'riesgo', 'vista-enemiga', 'lentes'];
const avisosVistaFirma = new Map();
function avisosVistaCol(){
  let col = document.getElementById('avisos-vista');
  if(col) return col;
  col = document.createElement('div');
  col.id = 'avisos-vista';
  col.setAttribute('role', 'status');
  (document.getElementById('lienzo-caja') || document.body).appendChild(col);
  return col;
}
function avisoVista(id, o){
  const col = avisosVistaCol();
  let el = col.querySelector(`[data-av="${id}"]`);
  if(!o){
    if(el){ el.remove(); avisosVistaFirma.delete(id); }
    return;
  }
  const firma = JSON.stringify([o.icono, o.titulo, o.detalle, o.color, o.accion, !!o.latido, o.globo]);
  if(el && avisosVistaFirma.get(id) === firma){ el._alAccion = o.alAccion; return; }
  avisosVistaFirma.set(id, firma);
  if(!el){
    el = document.createElement('div');
    el.className = 'av-card';
    el.dataset.av = id;
    const pos = AV_ORDEN.indexOf(id);
    const despues = [...col.children].find(c => AV_ORDEN.indexOf(c.dataset.av) > pos);
    col.insertBefore(el, despues || null);
  }
  el._alAccion = o.alAccion;
  el.style.setProperty('--av', o.color || '#9aa0b4');
  el.classList.toggle('av-latido', !!o.latido);
  el.title = o.globo || '';
  el.innerHTML = `<span class="av-ico">${o.icono || ''}</span><span class="av-txt"><span class="av-tit">${o.titulo || ''}</span>`
    + (o.detalle ? `<span class="av-det">${o.detalle}</span>` : '') + '</span>'
    + (o.accion ? `<button type="button" class="av-btn">${o.accion}</button>` : '');
  const b = el.querySelector('.av-btn');
  if(b) b.onclick = e => { e.stopPropagation(); if(typeof el._alAccion === 'function') el._alAccion(); };
}
