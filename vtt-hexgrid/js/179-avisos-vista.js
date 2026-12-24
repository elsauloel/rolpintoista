/* 🗂 La columna de avisos de la vista (2026-12-18, dueño: «estas tres notificaciones sobre niebla y visibilización estorban en el juego y cada una
   tiene un lenguaje visual propio. Me gustaría unificar el lenguaje y ordenarlas en una columna vertical junto al log de la mesa»).
   Los carteles que dicen CÓMO está mirando esta pantalla (la niebla propia del GM, «Ver como jugador», «Revelar lo oculto», las zonas de riesgo,
   👹 ver como los creeps, el modo lentes) van todos acá: una columna arriba a la derecha del lienzo, pegada a la Mesa, debajo del cartel del token
   seleccionado. Todos con la misma forma: una tarjeta con su ícono, un título, un detalle chico opcional y, si se puede apagar, un botón a la derecha.
   El color del borde izquierdo dice de qué se trata. El orden es fijo (`AV_ORDEN`), así no saltan de lugar al prenderse o apagarse.
   Uso: `avisoVista(id, {icono, titulo, detalle?, color?, accion?, alAccion?, latido?, titulo_globo?})` pone o actualiza; `avisoVista(id, null)` lo saca.
   Solo redibuja si algo cambió (lo llaman desde el dibujo del mapa). Se carga antes que js/01. */
// 📌 Lugares fijos (2026-12-22, dueño: «al activar algunos, se cambian el orden y la ubicación… quiero clickear y desclickear brevemente para pegar un
// vistazo»): 🌫 👹 👁 siempre a la vista y en ese orden; 👥 y 👀 salen chiquitas al costado de la suya (mapa.css); los avisos, abajo. Las bolitas quedan arriba de todo
// (`.av-toggle{order:-1}`, mapa.css): los carteles de lo seleccionado tampoco las corren.
const AV_ORDEN = ['niebla', 'niebla-propia', 'como-jugador', 've-boton', 'niebla-propia-pj', 'revelando', 'riesgo', 'vista-enemiga', 'lentes'];
const avisosVistaFirma = new Map();
const avisosAbiertos = new Set();   // los que el usuario desplegó (el resto, bolitas)
function avisosVistaCol(){
  let col = document.getElementById('avisos-vista');
  if(col) return col;
  col = document.createElement('div');
  col.id = 'avisos-vista';
  col.setAttribute('role', 'status');
  (document.getElementById('lienzo-caja') || document.body).appendChild(col);
  // Los carteles de lo seleccionado (el token, el elemento, la casilla) van arriba de la misma columna (2026-12-18, dueño: «el menú de la niebla
  // se superpone con el de los hexágonos»): así se apilan en vez de pisarse.
  ['token-etiqueta', 'elemento-etiqueta', 'hex-info'].forEach(id => { const e = document.getElementById(id); if(e) col.appendChild(e); });
  return col;
}
function avisoVista(id, o){
  const col = avisosVistaCol();
  let el = col.querySelector(`[data-av="${id}"]`);
  if(!o){
    if(el){ el.remove(); avisosVistaFirma.delete(id); }
    return;
  }
  const firma = JSON.stringify([o.icono, o.titulo, o.detalle, o.color, o.accion, !!o.latido, o.globo, !!o.toggle, !!o.on]);
  if(el && avisosVistaFirma.get(id) === firma){ el._alAccion = o.alAccion; return; }
  avisosVistaFirma.set(id, firma);
  if(!el){
    el = document.createElement('div');
    el.className = 'av-card';
    el.dataset.av = id;
    const pos = AV_ORDEN.indexOf(id);
    const despues = [...col.children].find(c => c.dataset.av && AV_ORDEN.indexOf(c.dataset.av) > pos);
    col.insertBefore(el, despues || null);
  }
  el._alAccion = o.alAccion;
  el._titulo = String(o.titulo || '').replace(/<[^>]+>/g, '');
  el.classList.toggle('av-bolita', !avisosAbiertos.has(id));
  el.style.setProperty('--av', o.color || '#9aa0b4');
  el.classList.toggle('av-latido', !!o.latido);
  el.title = avisosAbiertos.has(id) ? (o.globo || '') : `${el._titulo}${o.globo ? ' (' + o.globo + ')' : ''} — tocá para ver`;
  el.innerHTML = `<span class="av-ico">${o.icono || ''}</span><span class="av-txt"><span class="av-tit">${o.titulo || ''}</span>`
    + (o.detalle ? `<span class="av-det">${o.detalle}</span>` : '') + '</span>'
    + (o.accion ? `<button type="button" class="av-btn">${o.accion}</button>` : '');
  // 🔘 (2026-12-18, dueño: «estos menús siguen estorbando a la vista… reducirlos a una bolita del mismo tamaño que la paloma, cada una con algún ícono,
  // y que al apretar la bolita sí se despliegue»): cerrada es una bolita; un clic la despliega y otro clic (fuera del botón) la vuelve a cerrar.
  // 🔘 Bolita que se prende y se apaga (2026-12-18, dueño: «el botón de la niebla quiero que esté siempre como un círculo ahí, y desde ahí se
  // activa o no»; lo mismo «Ver como jugador»): `toggle: true` = siempre bolita, un clic llama a `alAccion`; `on` la muestra prendida (si no, tenue).
  if(o.toggle){
    el.classList.add('av-bolita', 'av-toggle');
    el.classList.toggle('av-apagada', !o.on);
    el.title = o.globo || el._titulo;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-pressed', o.on ? 'true' : 'false');
    el.onclick = () => { if(typeof el._alAccion === 'function') el._alAccion(); };
    return;
  }
  el.onclick = e => {
    if(e.target.closest('.av-btn')) return;
    if(avisosAbiertos.has(id)) avisosAbiertos.delete(id); else avisosAbiertos.add(id);
    avisosVistaFirma.delete(id);
    el.classList.toggle('av-bolita', !avisosAbiertos.has(id));
    el.title = avisosAbiertos.has(id) ? 'Tocá para achicarlo' : `${el._titulo} — tocá para ver`;
  };
  const b = el.querySelector('.av-btn');
  if(b) b.onclick = e => { e.stopPropagation(); if(typeof el._alAccion === 'function') el._alAccion(); };
}
if(document.getElementById('lienzo-caja')) avisosVistaCol();
