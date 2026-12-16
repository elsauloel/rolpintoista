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
(function(){   // la ventanita mientras se coloca: como la de las herramientas
  const st = document.createElement('style');
  st.textContent = `#img-libre-panel{position:fixed;bottom:16px;right:346px;z-index:95;width:260px;background:rgba(26,20,24,.96);border:1px solid var(--line);
    border-radius:var(--r);box-shadow:0 12px 28px rgba(0,0,0,.6);padding:12px;display:flex;flex-direction:column;gap:3px}
    #img-libre-panel .ilp-cab{font-weight:700;color:var(--paper);margin-bottom:4px}
    #img-libre-panel input[type=text]{width:100%}`;
  document.head.appendChild(st);
})();   // lo que se está colocando: {src, img, ancho, rot, bloquea, alfa, celda, reemplaza, nombre, detalle}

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
// o: {src, ancho?, rot?, bloquea?, alfa?, nombre?, detalle?, reemplaza? (el id que se borra al terminar), celda?}
function imgLibreColocar(o){
  const img = new Image();
  img.onload = () => {
    imgPon = {src: o.src.replace(/;libre=1;w=[0-9.]+(;g=[0-9.]+)?/, ''), img, ancho: o.ancho || Math.max(1.5, Math.min(4, 3 * img.naturalWidth / Math.max(img.naturalWidth, img.naturalHeight))),
      rot: o.rot || 0, bloquea: o.bloquea !== undefined ? !!o.bloquea : true, alfa: o.alfa !== undefined ? o.alfa : 100,
      nombre: o.nombre || '', detalle: o.detalle || '', reemplaza: o.reemplaza || '', celda: o.celda || null, pos: o.pos || null};
    imgLibrePanel();
    elegirDestino(c => imgLibreCrear(c), '<b>🖼 Elegí dónde va la imagen</b> <span>clic en el mapa · R / Mayús+R giran · + / − cambian el tamaño · Esc o clic derecho cancelan</span>', true,
      () => imgLibreTerminar());
    pedirDibujo();
  };
  img.onerror = () => toast('No se pudo leer la imagen');
  img.src = o.src;
}
function imgLibreTerminar(){
  imgPon = null;
  const p = $('#img-libre-panel'); if(p) p.remove();
  pedirDibujo();
}
function imgLibrePanel(){
  let p = $('#img-libre-panel');
  if(!p){
    p = document.createElement('div'); p.id = 'img-libre-panel';
    document.body.appendChild(p);
    p.addEventListener('input', e => {
      if(!imgPon) return;
      if(e.target.id === 'img-libre-ancho'){ imgPon.ancho = parseFloat(e.target.value) || imgPon.ancho; imgLibrePanelNumeros(); }
      if(e.target.id === 'img-libre-alfa'){ imgPon.alfa = Math.round(num(e.target.value)); }
      if(e.target.id === 'img-libre-giro'){ imgPon.rot = Math.round(num(e.target.value)) % 360; imgLibrePanelNumeros(); }
      if(e.target.id === 'img-libre-nombre') imgPon.nombre = e.target.value.slice(0, 40);
      pedirDibujo();
    });
    p.addEventListener('change', e => { if(imgPon && e.target.id === 'img-libre-bloquea'){ imgPon.bloquea = e.target.checked; pedirDibujo(); } });
    p.addEventListener('click', e => {
      if(!imgPon) return;
      if(e.target.closest('#img-libre-girar')){ imgPon.rot = (imgPon.rot + 15) % 360; imgLibrePanelNumeros(); pedirDibujo(); }
      if(e.target.closest('#img-libre-cancelar')) elegirDestinoCancelar();
    });
  }
  p.innerHTML = `
    <div class="ilp-cab">🖼 Imagen en el mapa</div>
    <label class="etiqueta" for="img-libre-nombre">Nombre (opcional)</label>
    <input type="text" id="img-libre-nombre" maxlength="40" value="${esc(imgPon.nombre)}" placeholder="«Montículo», «Barricada»…">
    <label class="etiqueta" for="img-libre-ancho">Tamaño: <span id="img-libre-ancho-txt"></span></label>
    <input type="range" id="img-libre-ancho" min="0.3" max="20" step="0.05" value="${imgPon.ancho}">
    <label class="etiqueta" for="img-libre-giro">Giro: <span id="img-libre-giro-txt"></span></label>
    <input type="range" id="img-libre-giro" min="0" max="359" step="1" value="${Math.round(imgPon.rot)}">
    <label class="etiqueta" for="img-libre-alfa">Transparencia</label>
    <input type="range" id="img-libre-alfa" min="10" max="100" step="5" value="${imgPon.alfa}">
    <label class="tk-lapiz-check"><input type="checkbox" id="img-libre-bloquea"${imgPon.bloquea ? ' checked' : ''}> 🧱 Bloquea el paso (y la vista de lo que está detrás)</label>
    <div class="fila" style="margin-top:6px"><button type="button" class="btn" id="img-libre-girar" title="Atajo: R">↻ Girar</button><button type="button" class="btn" id="img-libre-cancelar">Cancelar</button></div>
    <p class="tk-lapiz-ayuda">Clic en el mapa para dejarla: va donde está el mouse, sin pegarse a la grilla. Las casillas punteadas son las que ocupa${imgPon.bloquea ? ': ahí no se puede pasar' : ''}. Después se arrastra para moverla, se gira con su manija y se fija con 📌.</p>`;
  imgLibrePanelNumeros();
}
function imgLibrePanelNumeros(){
  const t = $('#img-libre-ancho-txt');
  if(t && imgPon) t.textContent = `${imgPon.ancho.toFixed(2).replace(/\.?0+$/, '')} casillas de ancho`;
  const g = $('#img-libre-giro-txt'), gr = $('#img-libre-giro');
  if(g && imgPon) g.textContent = `${Math.round(imgPon.rot)}°`;
  if(gr && imgPon && Number(gr.value) !== Math.round(imgPon.rot)) gr.value = Math.round(imgPon.rot);
}
// La vista previa sigue al mouse (js/06 llama a esto con cada movimiento).
function imgLibreMover(px, py){
  if(!imgPon) return;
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
  if(!elegirDestinoCb){ imgLibreTerminar(); return; }
  const el = imgLibreArmarPon();
  imagenesCache.set(el.imagen, imgPon.img);   // la misma imagen ya cargada: no hace falta esperarla
  imgLibreDibujar(el, z, true, celdasDeElemento(el));
}
document.addEventListener('keydown', e => {
  if(!imgPon || !elegirDestinoCb) return;
  if(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
  if(e.key === 'r' || e.key === 'R'){ imgPon.rot = (imgPon.rot + (e.shiftKey ? 345 : 15)) % 360; e.preventDefault(); imgLibrePanelNumeros(); pedirDibujo(); }
  else if(e.key === '+' || e.key === '='){ imgPon.ancho = Math.min(20, Math.round((imgPon.ancho + 0.1) * 100) / 100); e.preventDefault(); imgLibrePanel(); pedirDibujo(); }
  else if(e.key === '-' || e.key === '_'){ imgPon.ancho = Math.max(0.3, Math.round((imgPon.ancho - 0.1) * 100) / 100); e.preventDefault(); imgLibrePanel(); pedirDibujo(); }
});

async function imgLibreCrear(celda){
  const p = imgPon;
  if(!p || !fbUsuario){ imgLibreTerminar(); return; }
  if(!p.pos){ const c = hexCentro(celda.col, celda.fila); p.pos = {x: c.x, y: c.y}; }
  const el = imgLibreArmarPon(), celdas = [];
  el.celdas.forEach(({dq, dr}) => celdas.push(dq, dr));
  const datos = {
    tipo: 'libre', origen: {col: el.origen.col, fila: el.origen.fila}, celdas, rotacion: 0,
    color: '#8A7A66', alfa: Math.max(10, Math.min(100, Math.round(p.alfa))),
    solido: !!p.bloquea, invisible: false, ...(p.bloquea ? {verEntero: true} : {}),
    imagen: el.imagen, imgZoom: 1, imgDX: el.imgDX, imgDY: el.imgDY, fijado: false,
    ...(p.nombre.trim() ? {formaNombre: p.nombre.trim().slice(0, 40)} : {}), ...(p.detalle.trim() ? {formaDetalle: p.detalle.trim().slice(0, 600)} : {}),
    duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
  };
  const reemplaza = p.reemplaza;
  imgLibreTerminar();
  try{
    await coleccionElementos().add(datos);
    if(reemplaza){ try{ await coleccionElementos().doc(reemplaza).delete(); }catch(err){ console.error('No se pudo borrar la imagen de antes', err); } }
    toast(datos.solido ? '🖼 Imagen puesta: bloquea el paso' : '🖼 Imagen puesta');
  }catch(err){
    console.error('No se pudo poner la imagen:', err);
    toast(err.code === 'permission-denied' ? 'No se pudo: las reglas no la dejaron (¿la imagen es muy pesada?)' : 'No se pudo poner la imagen');
  }
}

/* ---------- Su ⚙: nombre, descripción, transparencia; tamaño, giro o bloqueo = volver a colocarla ---------- */
const imgLibreAbrirEditorViejo = abrirEditorElemento;
abrirEditorElemento = function(id){
  const el = elementos.get(id);
  if(!imgLibreDe(el)) return imgLibreAbrirEditorViejo(id);
  if(!puedeManipularElemento(el)) return;
  if(editandoElemento) cerrarEditorElemento(true);
  editandoElemento = {id, imgLibre: true, original: {alfa: el.alfa, formaNombre: el.formaNombre, formaDetalle: el.formaDetalle}};
  const caja = $('#elem-edit');
  caja.hidden = false;
  caja.innerHTML = `
    <div id="elem-edit-cab"><span>⚙️ Imagen en el mapa</span><button type="button" id="elem-edit-x" title="Cerrar sin guardar">✕</button></div>
    <label class="etiqueta" for="ile-nombre" style="margin-top:0">🏷 Nombre</label>
    <input type="text" id="ile-nombre" maxlength="40" value="${esc(el.formaNombre || '')}" placeholder="«Montículo», «Barricada»…" style="width:100%">
    <label class="etiqueta" for="ile-detalle">Descripción</label>
    <textarea id="ile-detalle" maxlength="600" rows="3" placeholder="Lo que ven los que pasan el mouse por encima" style="width:100%;resize:vertical">${esc(el.formaDetalle || '')}</textarea>
    <label class="etiqueta" for="ile-alfa">Transparencia</label>
    <input type="range" id="ile-alfa" min="10" max="100" step="5" value="${el.alfa}">
    <div class="tk-lapiz-ayuda" style="margin-top:6px">${el.solido ? '🧱 Bloquea el paso.' : '🚶 No bloquea el paso.'} Para cambiar el tamaño o si bloquea, se vuelve a colocar:</div>
    <button type="button" class="btn" id="ile-recolocar" style="margin-top:6px;width:100%">↔ Tamaño, giro o bloqueo</button>
    <div class="fila" style="justify-content:flex-end">
      <button type="button" class="btn" id="ile-cancelar">Cancelar</button>
      <button type="button" class="btn primary" id="ile-guardar">Guardar</button>
    </div>`;
  caja.querySelector('#elem-edit-x').onclick = () => cerrarEditorElemento(true);
  caja.querySelector('#ile-cancelar').onclick = () => cerrarEditorElemento(true);
  caja.querySelector('#ile-alfa').oninput = e => { el.alfa = Math.round(num(e.target.value)); pedirDibujo(); };
  caja.querySelector('#ile-recolocar').onclick = () => {
    const L = imgLibreDe(el), nombre = caja.querySelector('#ile-nombre').value, detalle = caja.querySelector('#ile-detalle').value;
    cerrarEditorElemento(true);
    imgLibreColocar({src: el.imagen, ancho: L.ancho, rot: imgLibreGiro(el, L), bloquea: el.solido, alfa: el.alfa, nombre, detalle, reemplaza: id, celda: el.origen, pos: imgLibreCentro(el)});
  };
  caja.querySelector('#ile-guardar').onclick = async () => {
    const nombre = caja.querySelector('#ile-nombre').value.trim().slice(0, 40), detalle = caja.querySelector('#ile-detalle').value.trim().slice(0, 600);
    const cambios = {alfa: el.alfa,
      formaNombre: nombre || firebase.firestore.FieldValue.delete(), formaDetalle: detalle || firebase.firestore.FieldValue.delete()};
    editandoElemento = null; caja.hidden = true; caja.innerHTML = '';
    try{ await coleccionElementos().doc(id).update(cambios); }
    catch(err){ console.error('No se pudo guardar la imagen', err); toast('No se pudo guardar'); }
  };
};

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
