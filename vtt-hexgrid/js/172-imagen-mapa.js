/* 🖼 Imagen en el mapa (2026-12-16, dueño: «agregar una función para poder sumar una imagen al mapa, por ejemplo un png que yo pueda agregar al
   mapa y mover… quiero sumar este montículo al mapa para crear como barricada y bloquear alguno de los caminos»; «se va a ver como una parte del
   mapa, al liberarse la niebla»).

   Es un elemento de Terreno y Formas como cualquier otro (se selecciona, se arrastra, se gira de a 60°, se fija con 📌 y se borra con Suprimir), con
   dos diferencias: la imagen se dibuja ENTERA (sin recortarla a las casillas) y conserva la transparencia del PNG. Sin reglas nuevas de Firestore: lo
   que la distingue va adentro del dato de la imagen, `data:image/webp;libre=1;w=<ancho en columnas>;base64,…` (imgLibreDe). Sus `celdas` son las
   casillas que tapa la parte que se ve de la imagen (imgLibreHuella): sirven para elegirla con un clic y, con «Bloquea el paso», son sólidas (cortan
   el paso y la vista, como un Sólido con 👁 Se ve entero). Como las reglas no dejan cambiar `celdas` ni `solido` de un elemento ya creado, cambiar el
   tamaño o el bloqueo vuelve a colocarla (crea una nueva y borra la vieja). */

const IMG_LIBRE_LADO = 900, IMG_LIBRE_MAX = 125000;   // el dato de la imagen: las reglas aceptan hasta 130 000 letras
const IMG_LIBRE_COL = HEX * 1.5;                       // una «columna» de la grilla, la unidad del ancho
let imgPon = null;
   // lo que se está colocando: {src, img, ancho, rot, bloquea, alfa, celda, reemplaza, nombre, detalle}

/* ↔ Libre de la grilla (2026-12-16, dueño: «ancla la imagen insertada a la grilla… al ampliarla o reducirla tiene la grilla hexagonal como gradiente…
   ¿puede tener un posicionamiento y tamaño libre y aún así que preserve su calidad de sólido y bloquear la vista (o no)?»): el centro de la imagen va
   donde se suelta (`origen` = la casilla de abajo + `imgDX`/`imgDY`, lo que se corre del centro de esa casilla), el tamaño va de a poquito y el giro
   es libre, en grados, adentro del dato (`g=<grados>`; `rotacion` queda en 0, porque las reglas solo aceptan de a 60°). Las casillas que ocupa se
   calculan con todo eso (`imgLibreHuella`), ya giradas; al moverla o girarla se recalculan: si cambian, se vuelve a crear (las reglas no dejan
   cambiar `celdas`). Las de antes (sin `g`) siguen como estaban. */
// ¿Es una imagen suelta? → {ancho, giro (null = la de antes, gira con `rotacion`)} o null.
function imgLibreDe(el){
  const m = el && typeof el.imagen === 'string' && /^data:image\/[a-z]+;libre=1;w=([0-9.]+)(?:;g=([0-9.]+))?;/.exec(el.imagen);
  if(!m) return null;
  const giro = el._giroVivo !== undefined ? el._giroVivo : m[2] !== undefined ? parseFloat(m[2]) || 0 : null;
  return {ancho: Math.max(0.3, Math.min(40, parseFloat(m[1]) || 2)), giro};
}
function imgLibreArmarSrc(src, ancho, giro){
  const m = /^data:(image\/[a-z]+)(?:;libre=1;w=[0-9.]+(?:;g=[0-9.]+)?)?;base64,/.exec(src);
  if(!m) return src;
  const g = ((Math.round(giro || 0) % 360) + 360) % 360;
  return `data:${m[1]};libre=1;w=${(Math.round(ancho * 100) / 100).toFixed(2)};g=${g};base64,` + src.slice(m[0].length);
}
// Dónde está el centro de la imagen (en el mapa) y cuánto está girada.
function imgLibreCentro(el){
  const co = hexCentro(el.origen.col, el.origen.fila);
  return {x: co.x + (Number(el.imgDX) || 0), y: co.y + (Number(el.imgDY) || 0)};
}
function imgLibreGiro(el, L){ return L && L.giro !== null ? L.giro : (el.rotacion || 0); }
// Un punto del mapa → la casilla de abajo y lo que se corre de su centro.
function imgLibreAnclar(pt){
  const origen = mundoAHex(pt.x, pt.y), co = hexCentro(origen.col, origen.fila);
  return {origen, dx: Math.round((pt.x - co.x) * 10) / 10, dy: Math.round((pt.y - co.y) * 10) / 10};
}

// La imagen achicada, en WebP (conserva la transparencia), que entre en el dato.
function imgLibrePreparar(file){
  return new Promise((res, rej) => {
    if(!file || !/^image\//.test(file.type || '')) return rej(new Error('no-image'));
    const lector = new FileReader();
    lector.onerror = () => rej(new Error('no-image'));
    lector.onload = () => {
      const img = new Image();
      img.onerror = () => rej(new Error('no-image'));
      img.onload = () => {
        // Recorta lo transparente de los bordes, así el tamaño y la huella son los de lo que se ve.
        const c0 = document.createElement('canvas'); c0.width = img.naturalWidth; c0.height = img.naturalHeight;
        const x0 = c0.getContext('2d'); x0.drawImage(img, 0, 0);
        let caja = {x: 0, y: 0, w: c0.width, h: c0.height};
        try{
          const d = x0.getImageData(0, 0, c0.width, c0.height).data;
          let minX = c0.width, minY = c0.height, maxX = -1, maxY = -1;
          for(let y = 0; y < c0.height; y += 2) for(let x = 0; x < c0.width; x += 2){
            if(d[(y * c0.width + x) * 4 + 3] > 20){ if(x < minX) minX = x; if(x > maxX) maxX = x; if(y < minY) minY = y; if(y > maxY) maxY = y; }
          }
          if(maxX >= minX && maxY >= minY){ minX = Math.max(0, minX - 2); minY = Math.max(0, minY - 2); caja = {x: minX, y: minY, w: Math.min(c0.width, maxX + 3) - minX, h: Math.min(c0.height, maxY + 3) - minY}; }
        }catch(e){}
        let lado = IMG_LIBRE_LADO, calidad = 0.85, dato = '';
        for(let i = 0; i < 14; i++){
          const esc0 = Math.min(1, lado / Math.max(caja.w, caja.h));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(caja.w * esc0)); c.height = Math.max(1, Math.round(caja.h * esc0));
          c.getContext('2d').drawImage(c0, caja.x, caja.y, caja.w, caja.h, 0, 0, c.width, c.height);
          dato = c.toDataURL('image/webp', calidad);
          if(!/^data:image\/webp/.test(dato)) dato = c.toDataURL('image/png');
          if(dato.length < IMG_LIBRE_MAX) break;
          if(calidad > 0.55) calidad -= 0.1; else lado = Math.round(lado * 0.8);
        }
        dato.length < IMG_LIBRE_MAX ? res(dato) : rej(new Error('muy-grande'));
      };
      img.src = lector.result;
    };
    lector.readAsDataURL(file);
  });
}

// Medidas en el mapa (sin girar, centrada en el centro de su casilla).
function imgLibreMedidas(img, ancho){
  const w = ancho * IMG_LIBRE_COL, h = w * (img.naturalHeight / Math.max(1, img.naturalWidth));
  return {w, h};
}
// Las casillas que tapa la parte que se ve (sin girar): [{dq, dr}], siempre con la del centro.
const imgLibreAlfaCache = new WeakMap();
function imgLibreAlfa(img){
  let a = imgLibreAlfaCache.get(img);
  if(a) return a;
  const W = Math.min(240, img.naturalWidth), H = Math.max(1, Math.round(W * img.naturalHeight / Math.max(1, img.naturalWidth)));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
  let d = null; try{ d = x.getImageData(0, 0, W, H).data; }catch(e){}
  a = {W, H, d};
  imgLibreAlfaCache.set(img, a);
  return a;
}
// `dx`, `dy`: el centro de la imagen respecto del centro de la casilla de origen; `giro`: grados. Las casillas salen ya giradas (para `rotacion` 0).
function imgLibreHuella(img, ancho, dx, dy, giro){
  const {w, h} = imgLibreMedidas(img, ancho), A = imgLibreAlfa(img);
  dx = dx || 0; dy = dy || 0;
  const ga = -(giro || 0) * Math.PI / 180, cg = Math.cos(ga), sg = Math.sin(ga);
  const opaco = (qx, qy) => {   // qx, qy: relativos al centro de la casilla de origen, en unidades del mapa
    const rx = qx - dx, ry = qy - dy, px = rx * cg - ry * sg, py = rx * sg + ry * cg;   // al marco de la imagen (sin girar)
    const u = (px + w / 2) / w, v = (py + h / 2) / h;
    if(u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    if(!A.d) return true;
    return A.d[(Math.floor(v * A.H) * A.W + Math.floor(u * A.W)) * 4 + 3] > 90;
  };
  const R = Math.ceil((Math.hypot(w, h) / 2 + Math.hypot(dx, dy)) / (HEX * 1.4)) + 1, fuera = [];
  for(let dq = -R; dq <= R; dq++) for(let dr = -R; dr <= R; dr++){
    if(Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) > R) continue;
    const cx = HEX * 1.5 * dq, cy = HEX * SQ3 * (dr + dq / 2);
    let n = opaco(cx, cy) ? 2 : 0;   // el centro vale doble
    for(let i = 0; i < 6; i++){ const ang = Math.PI / 3 * i + Math.PI / 6; if(opaco(cx + Math.cos(ang) * HEX * 0.55, cy + Math.sin(ang) * HEX * 0.55)) n++; }
    if(n >= 3 || (dq === 0 && dr === 0)) fuera.push({dq, dr});
  }
  return fuera;
}

// El dibujo (lo llama el recorrido de elementos de js/05). Debajo de los tokens, encima del fondo: la niebla la tapa como al resto del mapa.
function imgLibreDibujar(el, z, seleccionado, celdas){
  const L = imgLibreDe(el);
  const img = imagenLista(el.imagen);
  const co = imgLibreCentro(el);
  if(img){
    const {w, h} = imgLibreMedidas(img, L.ancho);
    ctx.save();
    ctx.translate(co.x, co.y); ctx.rotate(imgLibreGiro(el, L) * Math.PI / 180);
    ctx.globalAlpha = (el.invisible ? 0.35 : 1) * Math.max(0.05, el.alfa / 100);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  // Seleccionada (o mientras la arrastran): las casillas que ocupa, punteadas (rojas si bloquea el paso).
  if(seleccionado || !img){
    trazarCeldasImg(celdas);
    ctx.save();
    ctx.setLineDash([7 / z, 5 / z]);
    ctx.strokeStyle = el.solido ? 'rgba(232,90,80,.95)' : 'rgba(237,227,210,.85)';
    ctx.lineWidth = 2 / z; ctx.stroke();
    ctx.restore();
  }
}
function trazarCeldasImg(celdas){
  ctx.beginPath();
  celdas.forEach(c => { const p = hexCentro(c.col, c.fila); ESQUINAS.forEach(([ex, ey], i) => i ? ctx.lineTo(p.x + ex, p.y + ey) : ctx.moveTo(p.x + ex, p.y + ey)); ctx.closePath(); });
}

/* ---------- Colocarla ---------- */
function imagenMapaNueva(){
  if(!fbUsuario){ toast('Entrá con tu cuenta para poner una imagen'); return; }
  let entrada = $('#img-libre-archivo');
  if(!entrada){
    entrada = document.createElement('input');
    entrada.type = 'file'; entrada.accept = 'image/*'; entrada.id = 'img-libre-archivo'; entrada.hidden = true;
    document.body.appendChild(entrada);
  }
  entrada.onchange = async ev => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if(!file) return;
    try{
      const src = await imgLibrePreparar(file);
      imgLibreColocar({src, nombre: String(file.name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').slice(0, 40)});
    }catch(err){
      console.error('No se pudo preparar la imagen:', err);
      toast(err.message === 'no-image' ? 'Eso no es una imagen' : err.message === 'muy-grande' ? 'La imagen es demasiado pesada, aun achicada' : 'No se pudo usar esa imagen');
    }
  };
  entrada.click();
}
/* ---------- Colocarla y editarla: un solo menú (2026-12-17, dueño: «estos dos menús para editar las imágenes en el mapa no me gustan… al apretar
   el engranaje se desplegara un solo menú con todas las opciones disponibles, mejor ordenadas. Que el menú se alinee en la mitad derecha del mapa,
   y la mitad disponible se centre en la imagen, al igual que en el duelo»; «al desplazar el mouse desde el mapa hacia el menú el objeto persigue al
   puntero… mientras está el menú abierto la figura queda quieta»).
   Nueva: se elige el archivo, la vista previa sigue al mouse hasta el clic (R / + / − ya funcionan), y ahí queda QUIETA y se abre el menú.
   Ya puesta: su ⚙ abre el mismo menú; la de verdad se esconde y se edita una copia quieta en su lugar (imgPon con `reemplaza`).
   El menú: nombre y descripción · tamaño, giro y transparencia · bloquea el paso · 📍 Cambiar el lugar (vuelve a seguir al mouse hasta el clic).
   Guardar: si tapa las mismas casillas y el bloqueo no cambió, un `update`; si no, se crea de nuevo y se borra la vieja (las reglas no dejan
   cambiar `celdas` ni `solido`). */
// o: {src, ancho?, rot?, bloquea?, alfa?, nombre?, detalle?, reemplaza? (el id de la que se edita), pos? (el centro, si ya está puesta)}
function imgLibreColocar(o){
  const img = new Image();
  img.onload = () => {
    imgPon = {src: o.src.replace(/;libre=1;w=[0-9.]+(;g=[0-9.]+)?/, ''), img, ancho: o.ancho || Math.max(1.5, Math.min(4, 3 * img.naturalWidth / Math.max(img.naturalWidth, img.naturalHeight))),
      rot: o.rot || 0, bloquea: o.bloquea !== undefined ? !!o.bloquea : true, alfa: o.alfa !== undefined ? o.alfa : 100,
      nombre: o.nombre || '', detalle: o.detalle || '', reemplaza: o.reemplaza || '', pos: o.pos || null, fijo: false, extra: o.extra || null};
    if(o.pos){ imgPon.fijo = true; imgLibreMenu(); }
    else imgLibreSeguirMouse();
    pedirDibujo();
  };
  img.onerror = () => toast('No se pudo leer la imagen');
  img.src = o.src;
}
// La vista previa sigue al mouse hasta el clic; después, quieta, con el menú.
function imgLibreSeguirMouse(){
  if(!imgPon) return;
  imgPon.fijo = false;
  imgLibreMenuCerrar();
  elegirDestino(c => {
    if(!imgPon) return;
    if(!imgPon.pos){ const p = hexCentro(c.col, c.fila); imgPon.pos = {x: p.x, y: p.y}; }
    imgPon.fijo = true;
    imgLibreMenu();
    pedirDibujo();
  }, '<b>🖼 Elegí dónde va la imagen</b> <span>clic en el mapa (va donde está el mouse, sin pegarse a la grilla) · R / Mayús+R la giran · + / − cambian el tamaño · Esc o clic derecho cancelan</span>', true,
    () => imgLibreTerminar());
}
function imgLibreTerminar(){
  const p = imgPon;
  imgPon = null;
  imgLibreMenuCerrar();
  imgLibreCamaraVolver();
  pedirDibujo();
}

/* El menú, en la mitad derecha del mapa; la cámara pone la imagen en el medio de la mitad izquierda (como el duelo, js/155). */
(function(){
  const st = document.createElement('style');
  st.textContent = `#img-libre-menu{position:fixed;z-index:96;width:360px;max-height:calc(100vh - 120px);overflow-y:auto;transform:translate(-50%,-50%);
      background:rgba(26,20,24,.97);border:1px solid var(--line);border-radius:var(--r);box-shadow:0 16px 36px rgba(0,0,0,.65);padding:14px 16px;
      display:flex;flex-direction:column;gap:6px}
    #img-libre-menu .ilm-cab{display:flex;justify-content:space-between;align-items:center;font-weight:700;color:var(--paper);font-size:15px}
    #img-libre-menu .ilm-cab button{font-size:16px;color:var(--muted);line-height:1}
    #img-libre-menu .ilm-sec{margin-top:8px;padding-top:8px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:4px}
    #img-libre-menu .ilm-tit{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
    #img-libre-menu .ilm-fila{display:flex;align-items:center;gap:8px}
    #img-libre-menu .ilm-fila input[type=range]{flex:1}
    #img-libre-menu .ilm-val{min-width:58px;text-align:right;font-variant-numeric:tabular-nums;color:var(--paper);font-size:13px}
    #img-libre-menu .ilm-mini{padding:2px 8px;min-width:0}
    #img-libre-menu input[type=text],#img-libre-menu textarea{width:100%}
    #img-libre-menu textarea{resize:vertical}
    #img-libre-menu .ilm-pie{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}`;
  document.head.appendChild(st);
})();
function imgLibreMenuCerrar(){ const m = $('#img-libre-menu'); if(m) m.remove(); }
function imgLibreMenuUbicar(){
  const m = $('#img-libre-menu');
  if(!m) return;
  const r = lienzo.getBoundingClientRect(), libre = imgLibreLibre(r);
  m.style.left = Math.round(r.left + libre + (r.width - libre) / 2) + 'px';
  m.style.top = Math.round(r.top + r.height / 2) + 'px';
}
const imgLibreLibre = r => r.width < 640 ? r.width / 2 : r.width - Math.min(r.width - 200, Math.max(r.width / 2, 400));   // el ancho de la mitad izquierda
window.addEventListener('resize', imgLibreMenuUbicar);
function imgLibreMenu(){
  const p = imgPon;
  if(!p) return;
  let m = $('#img-libre-menu');
  if(!m){
    m = document.createElement('div'); m.id = 'img-libre-menu';
    document.body.appendChild(m);
    m.addEventListener('input', e => {
      if(!imgPon) return;
      const v = e.target.value;
      if(e.target.id === 'ilm-ancho') imgPon.ancho = parseFloat(v) || imgPon.ancho;
      if(e.target.id === 'ilm-giro') imgPon.rot = Math.round(num(v)) % 360;
      if(e.target.id === 'ilm-alfa') imgPon.alfa = Math.round(num(v));
      if(e.target.id === 'ilm-nombre') imgPon.nombre = v.slice(0, 40);
      if(e.target.id === 'ilm-detalle') imgPon.detalle = v.slice(0, 600);
      imgLibreMenuNumeros(); pedirDibujo();
    });
    m.addEventListener('change', e => { if(imgPon && e.target.id === 'ilm-bloquea'){ imgPon.bloquea = e.target.checked; imgLibreMenuNumeros(); pedirDibujo(); } });
    m.addEventListener('click', e => {
      if(!imgPon) return;
      const b = e.target.closest('[data-ilm]');
      if(!b) return;
      const a = b.dataset.ilm;
      if(a === 'giro-') imgPon.rot = (imgPon.rot + 345) % 360;
      if(a === 'giro+') imgPon.rot = (imgPon.rot + 15) % 360;
      if(a === 'ancho-') imgPon.ancho = Math.max(0.3, Math.round((imgPon.ancho - 0.1) * 100) / 100);
      if(a === 'ancho+') imgPon.ancho = Math.min(20, Math.round((imgPon.ancho + 0.1) * 100) / 100);
      if(a === 'lugar') return imgLibreSeguirMouse();
      if(a === 'cancelar') return imgLibreTerminar();
      if(a === 'guardar') return imgLibreGuardar();
      imgLibreMenuNumeros(); pedirDibujo();
    });
  }
  const nueva = !p.reemplaza;
  m.innerHTML = `
    <div class="ilm-cab"><span>🖼 ${nueva ? 'Imagen nueva en el mapa' : 'Editar la imagen'}</span><button type="button" data-ilm="cancelar" title="Cerrar sin guardar (Esc)">✕</button></div>
    <div class="ilm-sec" style="margin-top:2px;border-top:0;padding-top:0">
      <label class="etiqueta" for="ilm-nombre">🏷 Nombre</label>
      <input type="text" id="ilm-nombre" maxlength="40" value="${esc(p.nombre)}" placeholder="«Montículo», «Barricada», «Escalera»…">
      <label class="etiqueta" for="ilm-detalle">Descripción</label>
      <textarea id="ilm-detalle" maxlength="600" rows="2" placeholder="Lo que ven los que pasan el mouse por encima">${esc(p.detalle)}</textarea>
    </div>
    <div class="ilm-sec">
      <div class="ilm-tit">Cómo se ve</div>
      <label class="etiqueta" for="ilm-ancho">↔ Tamaño (casillas de ancho)</label>
      <div class="ilm-fila"><button type="button" class="btn ilm-mini" data-ilm="ancho-" title="Atajo: −">−</button><input type="range" id="ilm-ancho" min="0.3" max="20" step="0.05" value="${p.ancho}"><button type="button" class="btn ilm-mini" data-ilm="ancho+" title="Atajo: +">+</button><span class="ilm-val" id="ilm-ancho-txt"></span></div>
      <label class="etiqueta" for="ilm-giro">↻ Giro</label>
      <div class="ilm-fila"><button type="button" class="btn ilm-mini" data-ilm="giro-" title="15° para el otro lado (Mayús+R)">↺</button><input type="range" id="ilm-giro" min="0" max="359" step="1" value="${Math.round(p.rot)}"><button type="button" class="btn ilm-mini" data-ilm="giro+" title="15° (atajo: R)">↻</button><span class="ilm-val" id="ilm-giro-txt"></span></div>
      <label class="etiqueta" for="ilm-alfa">◐ Transparencia</label>
      <div class="ilm-fila"><input type="range" id="ilm-alfa" min="10" max="100" step="5" value="${p.alfa}"><span class="ilm-val" id="ilm-alfa-txt"></span></div>
    </div>
    <div class="ilm-sec">
      <div class="ilm-tit">En el juego</div>
      <label class="tk-lapiz-check"><input type="checkbox" id="ilm-bloquea"${p.bloquea ? ' checked' : ''}> 🧱 Bloquea el paso (y la vista de lo que está detrás)</label>
      <div class="tk-lapiz-ayuda" id="ilm-casillas"></div>
      <button type="button" class="btn" data-ilm="lugar" style="margin-top:4px">📍 Cambiar el lugar</button>
    </div>
    <div class="ilm-pie"><button type="button" class="btn" data-ilm="cancelar">Cancelar</button><button type="button" class="btn primary" data-ilm="guardar">${nueva ? '✔ Poner en el mapa' : 'Guardar'}</button></div>`;
  imgLibreMenuNumeros();
  imgLibreMenuUbicar();
  imgLibreCamara();
}
function imgLibreMenuNumeros(){
  const p = imgPon, m = $('#img-libre-menu');
  if(!p || !m) return;
  const pon = (id, v) => { const x = m.querySelector('#' + id); if(x && String(x.value) !== String(v) && document.activeElement !== x) x.value = v; };
  pon('ilm-ancho', p.ancho); pon('ilm-giro', Math.round(p.rot));
  m.querySelector('#ilm-ancho-txt').textContent = p.ancho.toFixed(2).replace(/\.?0+$/, '');
  m.querySelector('#ilm-giro-txt').textContent = Math.round(p.rot) + '°';
  m.querySelector('#ilm-alfa-txt').textContent = p.alfa + ' %';
  m.querySelector('#ilm-casillas').textContent = p.bloquea ? 'Las casillas punteadas en rojo son las que ocupa: ahí no se puede pasar.' : 'Se puede caminar por encima; las casillas punteadas son las que tapa.';
}

/* La cámara: la imagen en el medio de la mitad izquierda del mapa, con el zoom que la hace entrar; al cerrar, vuelve si nadie la movió. */
let imgLibreCam = null;
function imgLibreCamara(){
  const p = imgPon;
  if(!p || !p.pos) return;
  const r = lienzo.getBoundingClientRect(), libre = imgLibreLibre(r);
  const {w, h} = imgLibreMedidas(p.img, p.ancho), diag = Math.hypot(w, h) + HEX * 2;
  const zoom = Math.max(0.35, Math.min(2.2, libre * 0.75 / diag, r.height * 0.75 / diag));
  const dest = {zoom, x: libre / 2 - p.pos.x * zoom, y: r.height / 2 - p.pos.y * zoom};
  if(!imgLibreCam) imgLibreCam = {antes: {zoom: vista.zoom, x: vista.x, y: vista.y}, puesta: null};
  imgLibreIr(dest);
}
function imgLibreIr(dest, alTerminar){
  const de = {zoom: vista.zoom, x: vista.x, y: vista.y}, t0 = performance.now(), mia = imgLibreIr.n = (imgLibreIr.n || 0) + 1;
  const paso = ahora => {
    if(mia !== imgLibreIr.n) return;
    const k = Math.min(1, (ahora - t0) / 450), e = k * k * (3 - 2 * k);
    vista.zoom = de.zoom * Math.pow(dest.zoom / de.zoom, e);
    vista.x = de.x + (dest.x - de.x) * e; vista.y = de.y + (dest.y - de.y) * e;
    pedirDibujo();
    if(k < 1) requestAnimationFrame(paso);
    else if(alTerminar) alTerminar();
    else if(imgLibreCam) imgLibreCam.puesta = {zoom: vista.zoom, x: vista.x, y: vista.y};
  };
  requestAnimationFrame(paso);
}
function imgLibreCamaraVolver(){
  const c = imgLibreCam;
  imgLibreCam = null;
  if(!c) return;
  const igual = (a, b) => a && b && Math.abs(a.zoom - b.zoom) < 1e-3 && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
  if(igual(c.puesta, {zoom: vista.zoom, x: vista.x, y: vista.y})) imgLibreIr(c.antes, () => {});
}

// La vista previa sigue al mouse (js/06 llama a esto con cada movimiento) — salvo que ya esté quieta con el menú abierto.
function imgLibreMover(px, py){
  if(!imgPon || imgPon.fijo) return;
  if(!elegirDestinoCb){ imgLibreTerminar(); return; }
  const m = pantallaAMundo(px, py);
  imgPon.pos = {x: m.x, y: m.y};
  pedirDibujo();
}
// Lo que se está colocando, como si fuera un elemento (para dibujarlo y crearlo).
function imgLibreArmarPon(){
  const p = imgPon, an = imgLibreAnclar(p.pos);
  return {imagen: imgLibreArmarSrc(p.src, p.ancho, p.rot), origen: an.origen, imgDX: an.dx, imgDY: an.dy, rotacion: 0, alfa: p.alfa, solido: p.bloquea,
    celdas: imgLibreHuella(p.img, p.ancho, an.dx, an.dy, p.rot)};
}
function imgLibrePreviaDibujar(z){
  if(!imgPon || !imgPon.pos) return;
  if(!imgPon.fijo && !elegirDestinoCb){ imgLibreTerminar(); return; }
  const el = imgLibreArmarPon();
  imagenesCache.set(el.imagen, imgPon.img);   // la misma imagen ya cargada: no hace falta esperarla
  imgLibreDibujar(el, z, true, celdasDeElemento(el));
}
document.addEventListener('keydown', e => {
  if(!imgPon || !(elegirDestinoCb || imgPon.fijo)) return;
  if(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
  if(e.key === 'Escape' && imgPon.fijo){ e.preventDefault(); e.stopImmediatePropagation(); imgLibreTerminar(); return; }
  if(e.key === 'r' || e.key === 'R') imgPon.rot = (imgPon.rot + (e.shiftKey ? 345 : 15)) % 360;
  else if(e.key === '+' || e.key === '=') imgPon.ancho = Math.min(20, Math.round((imgPon.ancho + 0.1) * 100) / 100);
  else if(e.key === '-' || e.key === '_') imgPon.ancho = Math.max(0.3, Math.round((imgPon.ancho - 0.1) * 100) / 100);
  else return;
  e.preventDefault(); imgLibreMenuNumeros(); pedirDibujo();
}, true);

async function imgLibreGuardar(){
  const p = imgPon;
  if(!p || !p.pos || !fbUsuario){ imgLibreTerminar(); return; }
  const el = imgLibreArmarPon(), celdas = [];
  el.celdas.forEach(({dq, dr}) => celdas.push(dq, dr));
  const nombre = p.nombre.trim().slice(0, 40), detalle = p.detalle.trim().slice(0, 600), alfa = Math.max(10, Math.min(100, Math.round(p.alfa)));
  const id = p.reemplaza, viejo = id ? elementos.get(id) : null;
  const plano = cs => (cs || []).map(c => `${c.dq},${c.dr}`).join(';');
  imgLibreTerminar();
  try{
    if(viejo && plano(viejo.celdas) === plano(el.celdas) && !!viejo.solido === !!p.bloquea){
      await coleccionElementos().doc(id).update({origen: {col: el.origen.col, fila: el.origen.fila}, imgDX: el.imgDX, imgDY: el.imgDY, imagen: el.imagen, rotacion: 0, alfa,
        formaNombre: nombre || firebase.firestore.FieldValue.delete(), formaDetalle: detalle || firebase.firestore.FieldValue.delete()});
      toast('🖼 Imagen guardada');
      return;
    }
    const datos = {
      tipo: 'libre', origen: {col: el.origen.col, fila: el.origen.fila}, celdas, rotacion: 0,
      color: (viejo && viejo.color) || '#8A7A66', alfa, solido: !!p.bloquea, invisible: !!(viejo && viejo.invisible), ...(p.bloquea ? {verEntero: true} : {}),
      imagen: el.imagen, imgZoom: 1, imgDX: el.imgDX, imgDY: el.imgDY, fijado: !!(viejo && viejo.fijado),
      ...(nombre ? {formaNombre: nombre} : {}), ...(detalle ? {formaDetalle: detalle} : {}),
      duenoUid: (viejo && viejo.duenoUid) || fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    };
    const nuevo = await coleccionElementos().add(datos);
    if(id){
      if(elementoSeleccionado === id) elementoSeleccionado = nuevo.id;
      try{ await coleccionElementos().doc(id).delete(); }catch(err){ console.error('No se pudo borrar la imagen de antes', err); }
    }
    toast(id ? '🖼 Imagen guardada' : datos.solido ? '🖼 Imagen puesta: bloquea el paso' : '🖼 Imagen puesta');
  }catch(err){
    console.error('No se pudo guardar la imagen:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: las reglas no la dejaron (¿la imagen es muy pesada?)' : 'No se pudo guardar la imagen');
  }
}

/* ---------- Su ⚙: el mismo menú, sobre una copia quieta (la de verdad se esconde mientras tanto) ---------- */
const imgLibreAbrirEditorViejo = abrirEditorElemento;
abrirEditorElemento = function(id){
  const el = elementos.get(id);
  if(!imgLibreDe(el)) return imgLibreAbrirEditorViejo(id);
  if(!puedeManipularElemento(el)) return;
  if(editandoElemento) cerrarEditorElemento(true);
  if(imgPon) imgLibreTerminar();
  const L = imgLibreDe(el);
  if(elementoSeleccionado === id) elementoSeleccionado = null;
  if(typeof actualizarEtiquetaElemento === 'function') try{ actualizarEtiquetaElemento(); }catch(err){}
  imgLibreColocar({src: el.imagen, ancho: L.ancho, rot: imgLibreGiro(el, L), bloquea: !!el.solido, alfa: el.alfa, nombre: el.formaNombre || '', detalle: el.formaDetalle || '',
    reemplaza: id, pos: imgLibreCentro(el)});
};
const imgLibreEditada = el => !!(imgPon && imgPon.reemplaza && elementos.get(imgPon.reemplaza) === el);
// La que se está editando no se dibuja ni se elige con un clic (está la copia quieta en su lugar).
{
  const dibujarViejo = imgLibreDibujar;
  imgLibreDibujar = function(el){ if(el && imgLibreEditada(el)) return; return dibujarViejo.apply(this, arguments); };
  const elementoEnViejo = elementoEn;
  elementoEn = function(col, fila){
    const id = elementoEnViejo(col, fila), el = id && elementos.get(id);
    if(el && imgLibreEditada(el)) return null;
    return id;
  };
}

// El cartel de arriba a la derecha al seleccionarla.
const imgLibreQueEsViejo = elementoQueEs;
elementoQueEs = function(e){
  if(!imgLibreDe(e)) return imgLibreQueEsViejo(e);
  const dueno = nombreMiembro(e.duenoUid);
  return `<b>🖼 ${esc(e.formaNombre || 'Imagen')}</b> <span>(${esc(String(dueno).replace(/^\(|\)$/g, ''))})</span>` +
    (e.formaDetalle ? `<div class="que-hace">${esc(e.formaDetalle)}</div>` : '') +
    `<div class="que-hace">${e.solido ? '🧱 Bloquea el paso y tapa lo que está detrás.' : '🚶 Se puede pasar por encima.'}</div>` +
    (puedeManipularElemento(e) ? '<div class="que-hace">Arrastrala para moverla; la manija la gira; ⚙ para el nombre, el tamaño o el bloqueo.</div>' : '');
};

/* ---------- Moverla y girarla con el mouse, sin la grilla (lo llama js/06) ---------- */
// Al empezar a arrastrarla: cuánto está el mouse del centro de la imagen.
function imgLibreArrastreInicio(a, el, px, py){
  const m = pantallaAMundo(px, py), c = imgLibreCentro(el);
  a.imgAgarre = {x: m.x - c.x, y: m.y - c.y};
  a.imgAntes = {origen: {...el.origen}, imgDX: el.imgDX, imgDY: el.imgDY, celdas: el.celdas};
}
// Mientras se arrastra: el centro sigue al mouse; las casillas se recalculan (solo en esta pantalla, hasta soltar).
function imgLibreArrastrar(a, el, px, py){
  const m = pantallaAMundo(px, py), an = imgLibreAnclar({x: m.x - a.imgAgarre.x, y: m.y - a.imgAgarre.y});
  el.origen = an.origen; el.imgDX = an.dx; el.imgDY = an.dy;
  imgLibreHuellaViva(el);
}
function imgLibreHuellaViva(el){
  let L = imgLibreDe(el);
  const img = L && imagenLista(el.imagen);
  if(!L || !img) return;
  if(L.giro === null){ el._giroVivo = el.rotacion || 0; el.rotacion = 0; L = imgLibreDe(el); }   // una de antes: el giro pasa al dato
  el.celdas = imgLibreHuella(img, L.ancho, Number(el.imgDX) || 0, Number(el.imgDY) || 0, L.giro);
}
// Girarla con la manija: libre, de a 5° (Mayús: de a 1°), alrededor del centro de la imagen.
function imgLibreGirar(a, el, px, py, fino){
  const m = pantallaAMundo(px, py), c = imgLibreCentro(el), dx = m.x - c.x, dy = m.y - c.y;
  if(Math.hypot(dx, dy) <= 6 / vista.zoom) return;
  if(!a.imgAntes) a.imgAntes = {origen: {...el.origen}, imgDX: el.imgDX, imgDY: el.imgDY, celdas: el.celdas, rotacion: el.rotacion};
  const paso = fino ? 1 : 5, ang = (Math.atan2(-dx, dy) * 180 / Math.PI + 360) % 360;
  el._giroVivo = Math.round(ang / paso) * paso % 360;
  el.rotacion = 0;
  imgLibreHuellaViva(el);
}
// Al soltar: si las casillas son las mismas, se actualiza; si no, se vuelve a crear (las reglas no dejan cambiar `celdas`).
async function imgLibreGuardarMovida(id, el, a){
  const L = imgLibreDe(el);
  if(!L) return;
  const giro = imgLibreGiro(el, L), imagen = imgLibreArmarSrc(el.imagen, L.ancho, giro);
  const plano = cs => (cs || []).map(c => `${c.dq},${c.dr}`).join(';');
  const antes = a.imgAntes || {};
  delete el._giroVivo;
  const cambios = {origen: {col: el.origen.col, fila: el.origen.fila}, imgDX: Number(el.imgDX) || 0, imgDY: Number(el.imgDY) || 0, imagen, rotacion: 0};
  try{
    if(plano(antes.celdas) === plano(el.celdas)){ el.imagen = imagen; await coleccionElementos().doc(id).update(cambios); return; }
    const celdas = [];
    el.celdas.forEach(({dq, dr}) => celdas.push(dq, dr));
    const datos = {tipo: 'libre', origen: cambios.origen, celdas, rotacion: 0, color: el.color || '#8A7A66', alfa: el.alfa, solido: !!el.solido,
      invisible: !!el.invisible, ...(el.solido ? {verEntero: true} : {}), imagen, imgZoom: 1, imgDX: cambios.imgDX, imgDY: cambios.imgDY, fijado: !!el.fijado,
      ...(el.formaNombre ? {formaNombre: el.formaNombre} : {}), ...(el.formaDetalle ? {formaDetalle: el.formaDetalle} : {}),
      duenoUid: el.duenoUid || fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp()};
    const nuevo = await coleccionElementos().add(datos);
    if(elementoSeleccionado === id) elementoSeleccionado = nuevo.id;
    await coleccionElementos().doc(id).delete();
  }catch(err){
    console.error('No se pudo mover la imagen', err);
    toast('No se pudo mover la imagen');
    if(antes.origen){ el.origen = antes.origen; el.imgDX = antes.imgDX; el.imgDY = antes.imgDY; el.celdas = antes.celdas; if(antes.rotacion !== undefined) el.rotacion = antes.rotacion; pedirDibujo(); }
  }
}

// La manija, el 📌, el ⚙ y el 🔁 de una imagen suelta: alrededor del centro de la imagen y girando con ella (no con la casilla de origen).
['elementoManijaMundo:0', 'elementoGearMundo:90', 'elementoPinMundo:180', 'elementoRearmarMundo:270'].forEach(par => {
  const [nombre, extra] = par.split(':'), orig = window[nombre];
  if(typeof orig !== 'function') return;
  window[nombre] = function(el){
    const L = el && imgLibreDe(el);
    if(!L) return orig(el);
    const c = imgLibreCentro(el), rad = (imgLibreGiro(el, L) + Number(extra)) * Math.PI / 180, r = HEX * 1.6;
    return {x: c.x - r * Math.sin(rad), y: c.y + r * Math.cos(rad)};
  };
});
