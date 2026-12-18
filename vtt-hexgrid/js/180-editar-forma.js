/* ⚙ El menú «Editar elemento», en la mitad derecha del mapa (2026-12-18, dueño: «el menú está muy mal ubicado. Al apretar "editar forma" quisiera que
   el menú ocupe un poco más a lo ancho, quizás hasta la mitad del mapa, y que la mitad visible del mapa se centre en la forma que está siendo editada…
   que no tenga que scrollear hasta abajo para poder guardar o cancelar»). Envuelve `renderEditorElemento` y `cerrarEditorElemento` (js/07):
   - la ventana ocupa la mitad derecha del lienzo (la misma cuenta que el menú de la imagen suelta, `imgLibreLibre`, js/172), con el contenido en dos
     columnas (`.ee-cuerpo`, se desplaza solo él) y Cancelar / Guardar siempre abajo (`.ee-pie`);
   - al abrirla, la cámara va a la forma, centrada en la mitad izquierda; al cerrarla vuelve, si nadie movió la vista. */
let eeCam = null;   // {id, antes, puesta}
function eeUbicar(){
  const caja = $('#elem-edit');
  if(!caja || caja.hidden) return;
  const r = lienzo.getBoundingClientRect(), libre = imgLibreLibre(r);
  caja.classList.add('ee-ancho');
  caja.style.left = Math.round(r.left + libre + 10) + 'px';
  caja.style.top = Math.round(r.top + 10) + 'px';
  caja.style.width = Math.round(r.width - libre - 20) + 'px';
  caja.style.maxHeight = Math.round(r.height - 20) + 'px';
  caja.style.right = 'auto';
  caja.classList.toggle('ee-una', r.width - libre < 520);   // angosta: una sola columna
}
function eeArmar(){
  const caja = $('#elem-edit');
  if(!caja || caja.hidden || caja.querySelector('.ee-cuerpo')) return;
  const cab = caja.querySelector('#elem-edit-cab'), pie = caja.querySelector('#elem-edit-guardar');
  const filaPie = pie && pie.closest('.fila');
  const cuerpo = document.createElement('div');
  cuerpo.className = 'ee-cuerpo';
  [...caja.childNodes].forEach(n => { if(n !== cab && n !== filaPie) cuerpo.appendChild(n); });
  caja.insertBefore(cuerpo, filaPie || null);
  if(filaPie) filaPie.classList.add('ee-pie');
}
function eeCamara(id){
  const el = elementos.get(id);
  if(!el) return;
  const celdas = celdasDeElemento(el);
  if(!celdas.length) return;
  const ps = celdas.map(c => hexCentro(c.col, c.fila));
  const x0 = Math.min(...ps.map(p => p.x)) - HEX, x1 = Math.max(...ps.map(p => p.x)) + HEX;
  const y0 = Math.min(...ps.map(p => p.y)) - HEX, y1 = Math.max(...ps.map(p => p.y)) + HEX;
  const r = lienzo.getBoundingClientRect(), libre = imgLibreLibre(r);
  const zoom = Math.max(0.3, Math.min(1.6, libre * 0.8 / (x1 - x0), r.height * 0.8 / (y1 - y0)));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const dest = {zoom, x: libre / 2 - cx * zoom, y: r.height / 2 - cy * zoom};
  eeCam = {id, antes: {zoom: vista.zoom, x: vista.x, y: vista.y}, puesta: null};
  const cam = eeCam;
  imgLibreIr(dest, () => { if(eeCam === cam) cam.puesta = {zoom: vista.zoom, x: vista.x, y: vista.y}; });
}
function eeCamaraVolver(){
  const c = eeCam;
  eeCam = null;
  if(!c || !c.puesta) return;
  const igual = (a, b) => Math.abs(a.zoom - b.zoom) < 1e-3 && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
  if(igual(c.puesta, {zoom: vista.zoom, x: vista.x, y: vista.y})) imgLibreIr(c.antes, () => {});
}
{
  const renderViejo = renderEditorElemento, cerrarViejo = cerrarEditorElemento;
  renderEditorElemento = function(){
    const caja = $('#elem-edit'), cuerpo = caja && caja.querySelector('.ee-cuerpo'), scroll = cuerpo ? cuerpo.scrollTop : 0;
    renderViejo.apply(this, arguments);
    if(!editandoElemento) return;
    eeArmar(); eeUbicar();
    const nuevo = $('#elem-edit .ee-cuerpo'); if(nuevo) nuevo.scrollTop = scroll;
    if(!eeCam || eeCam.id !== editandoElemento.id) eeCamara(editandoElemento.id);
  };
  cerrarEditorElemento = function(){
    const r = cerrarViejo.apply(this, arguments);
    eeCamaraVolver();
    const caja = $('#elem-edit');
    if(caja){ caja.classList.remove('ee-ancho', 'ee-una'); caja.style.left = caja.style.top = caja.style.width = caja.style.maxHeight = caja.style.right = ''; }
    return r;
  };
  window.addEventListener('resize', eeUbicar);
  // Guardar cierra la ventana sin pasar por cerrarEditorElemento (js/07): se mira si quedó cerrada.
  setInterval(() => { const caja = $('#elem-edit'); if(eeCam && (!caja || caja.hidden || !editandoElemento)){ eeCamaraVolver(); if(caja){ caja.classList.remove('ee-ancho', 'ee-una'); caja.style.left = caja.style.top = caja.style.width = caja.style.maxHeight = caja.style.right = ''; } } }, 300);
}
