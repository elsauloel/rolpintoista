/* ---------- ✏ Las opciones de un dibujo: un solo menú (2026-12-18) ----------
   Dueño: «el menú para crear una figura con la herramienta de lápiz te muestra ciertas configuraciones al crearla y otras al abrir el engranaje.
   Todas las opciones deberían estar disponibles en todo momento, habría que integrar esos dos menús y emprolijarlo un poco visualmente».
   `dibujoOpcionesHtml(o, ctx)` arma lo mismo para la ventanita del ✏ Lápiz (js/14, `ctx.nuevo`: el dibujo que se va a hacer) y para el ⚙ de un dibujo
   ya hecho (js/34): Color (con ◌ transparente y otro color a mano) · Trazo (solo al crear: estilo e imán) · Forma (⭕ cerrada, ◻ solo la línea) · En el
   mapa (permanente, 📌 fijado y, el GM, 🧱 pared, 👁 deja ver, 🏹 deja disparar). Cada opción es una fila con su interruptor (`data-dop`). */
const DIBUJO_COLORES = ['#E0A458', '#C98545', '#D8524B', '#8C2F3E', '#8EE6A8', '#2E6B57', '#7FB3F0', '#3F6FB0', '#C9A8F5', '#7A4FA8', '#F2D16B', '#A8C256', '#6FD6C8', '#4FA3A0', '#EDE3D2', '#9A867E', '#17121A'];
// o = {color, transparente, sinRelleno, cerrada, fijado, colision, veTraves, disparoTraves, permanente}; ctx = {nuevo, estilo, iman}
function dibujoOpcionesHtml(o, ctx){
  ctx = ctx || {};
  const casillas = ctx.nuevo && ctx.estilo === 'casillas';
  const sec = t => `<div class="dop-sec">${t}</div>`;
  const fila = (k, on, txt, det, apagado) => `<button type="button" class="dop-fila${on ? ' on' : ''}" data-dop="${k}"${apagado ? ' disabled' : ''}><span class="dop-txt">${txt}${det ? `<small>${det}</small>` : ''}</span><span class="dop-sw"></span></button>`;
  const libre = /^#[0-9a-fA-F]{6}$/.test(o.color || '') ? o.color : '#E0A458';
  const enPaleta = DIBUJO_COLORES.includes((o.color || '').toUpperCase()) || DIBUJO_COLORES.includes(o.color);
  let h = sec('Color') + `<div class="dop-colores">${DIBUJO_COLORES.map(c => `<button type="button" class="tk-color${!o.transparente && (o.color || '').toUpperCase() === c ? ' elegido' : ''}" data-dop="color" data-v="${c}" style="background:${c}" title="${c}"></button>`).join('')}`
    + (casillas ? '' : `<button type="button" class="tk-color tk-color-transparente${o.transparente ? ' elegido' : ''}" data-dop="transparente" title="Transparente: sin color ni relleno"></button>`)
    + `<label class="dop-libre${!o.transparente && !enPaleta ? ' elegido' : ''}" title="Otro color"><input type="color" data-dop="colorlibre" value="${libre}"></label></div>`;
  if(o.transparente && !casillas) h += '<p class="dop-ayuda">◌ Transparente: sin color ni relleno. Una pared queda solo con su borde finito; los jugadores no ven el resto.</p>';
  if(ctx.nuevo){
    h += sec('Trazo') + `<select id="lapiz-estilo-select">
        <option value="libre"${ctx.estilo === 'libre' ? ' selected' : ''}>✏️ Libre (a mano alzada)</option>
        <option value="casillas"${ctx.estilo === 'casillas' ? ' selected' : ''}>⬡ Por casilleros (trayectoria)</option>
        <option value="recta"${ctx.estilo === 'recta' ? ' selected' : ''}>📐 En rectas (clic, clic, clic…)</option>
      </select>`;
    if(ctx.estilo === 'recta') h += fila('iman', !!ctx.iman, '🧲 Imán', 'pega los puntos a las esquinas de los hexágonos');
  }
  if(!casillas){
    h += sec('Forma') + fila('cerrada', !!o.cerrada, '⭕ Figura cerrada', 'el final se une con el principio' + (soyGM ? '; si es pared, lo de adentro es sólido y sin grilla' : ''));
    // (Todas a la vista siempre, dueño 2026-12-18: «el botón "deja disparar a través" sólo aparece…»; prender una que depende de otra prende también esa.)
    h += fila('sinRelleno', !!o.sinRelleno && !!o.cerrada && !o.transparente, '◻ Solo la línea', 'el relleno de adentro, transparente' + (o.cerrada && !o.transparente ? '' : ' (cierra la figura y le da color)'));
  }
  h += sec('En el mapa');
  const pared = !casillas && soyGM && !!o.colision;
  if(ctx.nuevo) h += fila('permanente', !!o.permanente || pared, casillas ? 'Trayectoria fija' : '♾ Permanente', pared ? 'una pared siempre queda' : (o.permanente || pared) ? 'queda como un objeto' : 'se ve un par de segundos y se borra sola', pared);
  if(!casillas && (!ctx.nuevo || o.permanente || pared)) h += fila('fijado', !!o.fijado || (ctx.nuevo && pared), '📌 Fijado', ctx.nuevo && pared ? 'una pared nace fijada' : 'no se mueve ni se rota', ctx.nuevo && pared);
  if(!casillas && soyGM){
    h += fila('colision', pared, '🧱 Pared', 'corta el paso' + (o.veTraves ? '' : ' y la vista'));
    h += fila('veTraves', pared && !!o.veTraves, '👁 Deja ver a través', 'frena el paso, no la vista' + (pared ? '' : ' (la vuelve pared)'));
    h += fila('disparoTraves', pared && !!o.veTraves && !!o.disparoTraves, '🏹 Deja disparar a través', pared && o.veTraves ? 'si no, frena los disparos' : 'frena el paso; la vista y los disparos pasan');
  }
  return h;
}

// ✏ Lo que se elige para el dibujo nuevo (lo que no estaba: solo la línea, fijado, deja ver, deja disparar), recordado por navegador.
let lapizSinRelleno = false, lapizFijado = false, lapizVeTraves = false, lapizDisparoTraves = false;
try{
  lapizSinRelleno = localStorage.getItem('lapiz-sinrelleno') === '1'; lapizFijado = localStorage.getItem('lapiz-fijado') === '1';
  lapizVeTraves = localStorage.getItem('lapiz-vetraves') === '1'; lapizDisparoTraves = localStorage.getItem('lapiz-disparotraves') === '1';
}catch(e){}
const lapizOpciones = () => ({color: lapizColor, transparente: lapizTransparente, sinRelleno: lapizSinRelleno, cerrada: lapizCerrar, fijado: lapizFijado,
  colision: lapizColision, veTraves: lapizVeTraves, disparoTraves: lapizDisparoTraves, permanente: lapizPermanente});
// Los campos extra del dibujo nuevo (los suma `guardarTrazo`, js/07).
function lapizCamposExtra(cerrada, pared){
  const c = {};
  if(cerrada && lapizSinRelleno && !lapizTransparente) c.sinRelleno = true;
  if(lapizFijado) c.fijado = true;
  if(pared && lapizVeTraves){ c.veTraves = true; if(lapizDisparoTraves) c.disparoTraves = true; }
  return c;
}
const LAPIZ_GUARDA = {cerrada: ['lapizCerrar', 'lapiz-cerrar'], sinRelleno: ['lapizSinRelleno', 'lapiz-sinrelleno'], fijado: ['lapizFijado', 'lapiz-fijado'],
  colision: ['lapizColision', 'lapiz-colision'], veTraves: ['lapizVeTraves', 'lapiz-vetraves'], disparoTraves: ['lapizDisparoTraves', 'lapiz-disparotraves'],
  permanente: ['lapizPermanente', 'lapiz-permanente']};
function lapizOpcionTocar(k, v){
  const g = (clave, val) => { try{ localStorage.setItem(clave, val); }catch(e){} };
  if(k === 'color' || k === 'colorlibre'){ lapizTransparente = false; lapizColor = v; g('lapiz-color', lapizColor); g('lapiz-transparente', '0'); }
  else if(k === 'transparente'){ lapizTransparente = true; g('lapiz-transparente', '1'); }
  else if(k === 'iman'){ lapizIman = !lapizIman; g('lapiz-iman', lapizIman ? '1' : '0'); }
  else if(LAPIZ_GUARDA[k]){
    // prender una que depende de otra prende también esa (pared ← deja ver ← deja disparar; figura cerrada y con color ← solo la línea)
    const efectiva = {sinRelleno: lapizSinRelleno && lapizCerrar && !lapizTransparente, veTraves: lapizColision && lapizVeTraves, disparoTraves: lapizColision && lapizVeTraves && lapizDisparoTraves}[k];
    if(efectiva === false){
      if(k === 'sinRelleno'){ lapizCerrar = true; lapizTransparente = false; lapizSinRelleno = true; g('lapiz-cerrar', '1'); g('lapiz-transparente', '0'); g('lapiz-sinrelleno', '1'); }
      if(k === 'veTraves' || k === 'disparoTraves'){ lapizColision = true; lapizVeTraves = true; g('lapiz-colision', '1'); g('lapiz-vetraves', '1'); }
      if(k === 'disparoTraves'){ lapizDisparoTraves = true; g('lapiz-disparotraves', '1'); }
      renderHerramientaFlotante(); return;
    }
    const [vari, clave] = LAPIZ_GUARDA[k];
    // (las variables son `let` globales: se cambian por nombre)
    const nuevo = !({lapizCerrar, lapizSinRelleno, lapizFijado, lapizColision, lapizVeTraves, lapizDisparoTraves, lapizPermanente})[vari];
    if(vari === 'lapizCerrar') lapizCerrar = nuevo; else if(vari === 'lapizSinRelleno') lapizSinRelleno = nuevo; else if(vari === 'lapizFijado') lapizFijado = nuevo;
    else if(vari === 'lapizColision') lapizColision = nuevo; else if(vari === 'lapizVeTraves') lapizVeTraves = nuevo;
    else if(vari === 'lapizDisparoTraves') lapizDisparoTraves = nuevo; else lapizPermanente = nuevo;
    g(clave, nuevo ? '1' : '');
  }
  if(k !== 'colorlibre') renderHerramientaFlotante(); else pedirDibujo();
}
(function(){
  const caja = document.getElementById('herramienta-flotante');
  if(!caja) return;
  caja.addEventListener('click', e => {
    const b = e.target.closest('[data-dop]');
    if(!b || herramientaActiva !== 'lapiz' || b.dataset.dop === 'colorlibre' || b.disabled) return;
    lapizOpcionTocar(b.dataset.dop, b.dataset.v);
  });
  caja.addEventListener('input', e => { if(e.target.dataset && e.target.dataset.dop === 'colorlibre' && herramientaActiva === 'lapiz') lapizOpcionTocar('colorlibre', e.target.value); });
  caja.addEventListener('change', e => { if(e.target.dataset && e.target.dataset.dop === 'colorlibre' && herramientaActiva === 'lapiz') renderHerramientaFlotante(); });
})();
