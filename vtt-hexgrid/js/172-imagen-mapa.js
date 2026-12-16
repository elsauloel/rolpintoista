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

// ¿Es una imagen suelta? → {ancho} o null.
function imgLibreDe(el){
  const m = el && typeof el.imagen === 'string' && /^data:image\/[a-z]+;libre=1;w=([0-9.]+);/.exec(el.imagen);
  return m ? {ancho: Math.max(0.3, Math.min(40, parseFloat(m[1]) || 2))} : null;
}
function imgLibreArmarSrc(src, ancho){
  const m = /^data:(image\/[a-z]+)(?:;libre=1;w=[0-9.]+)?;base64,/.exec(src);
  if(!m) return src;
  return `data:${m[1]};libre=1;w=${(Math.round(ancho * 100) / 100).toFixed(2)};base64,` + src.slice(m[0].length);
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
function imgLibreHuella(img, ancho){
  const {w, h} = imgLibreMedidas(img, ancho), A = imgLibreAlfa(img);
  const opaco = (px, py) => {   // px, py: relativos al centro, en unidades del mapa
    const u = (px + w / 2) / w, v = (py + h / 2) / h;
    if(u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    if(!A.d) return true;
    return A.d[(Math.floor(v * A.H) * A.W + Math.floor(u * A.W)) * 4 + 3] > 90;
  };
  const R = Math.ceil(Math.max(w, h) / (HEX * 1.4)) + 1, fuera = [];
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
  const co = hexCentro(el.origen.col, el.origen.fila);
  if(img){
    const {w, h} = imgLibreMedidas(img, L.ancho);
    ctx.save();
    ctx.translate(co.x, co.y); ctx.rotate((el.rotacion || 0) * Math.PI / 180);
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
    imgPon = {src: o.src.replace(/;libre=1;w=[0-9.]+/, ''), img, ancho: o.ancho || Math.max(1.5, Math.min(4, 3 * img.naturalWidth / Math.max(img.naturalWidth, img.naturalHeight))),
      rot: o.rot || 0, bloquea: o.bloquea !== undefined ? !!o.bloquea : true, alfa: o.alfa !== undefined ? o.alfa : 100,
      nombre: o.nombre || '', detalle: o.detalle || '', reemplaza: o.reemplaza || '', celda: o.celda || null};
    imgLibrePanel();
    elegirDestino(c => imgLibreCrear(c), '<b>🖼 Elegí dónde va la imagen</b> <span>clic en el mapa · R gira · + / − cambian el tamaño · Esc o clic derecho cancelan</span>', true,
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
      if(e.target.id === 'img-libre-nombre') imgPon.nombre = e.target.value.slice(0, 40);
      pedirDibujo();
    });
    p.addEventListener('change', e => { if(imgPon && e.target.id === 'img-libre-bloquea'){ imgPon.bloquea = e.target.checked; pedirDibujo(); } });
    p.addEventListener('click', e => {
      if(!imgPon) return;
      if(e.target.closest('#img-libre-girar')){ imgPon.rot = (imgPon.rot + 60) % 360; pedirDibujo(); }
      if(e.target.closest('#img-libre-cancelar')) elegirDestinoCancelar();
    });
  }
  p.innerHTML = `
    <div class="ilp-cab">🖼 Imagen en el mapa</div>
    <label class="etiqueta" for="img-libre-nombre">Nombre (opcional)</label>
    <input type="text" id="img-libre-nombre" maxlength="40" value="${esc(imgPon.nombre)}" placeholder="«Montículo», «Barricada»…">
    <label class="etiqueta" for="img-libre-ancho">Tamaño: <span id="img-libre-ancho-txt"></span></label>
    <input type="range" id="img-libre-ancho" min="0.5" max="20" step="0.25" value="${imgPon.ancho}">
    <label class="etiqueta" for="img-libre-alfa">Transparencia</label>
    <input type="range" id="img-libre-alfa" min="10" max="100" step="5" value="${imgPon.alfa}">
    <label class="tk-lapiz-check"><input type="checkbox" id="img-libre-bloquea"${imgPon.bloquea ? ' checked' : ''}> 🧱 Bloquea el paso (y la vista de lo que está detrás)</label>
    <div class="fila" style="margin-top:6px"><button type="button" class="btn" id="img-libre-girar" title="Atajo: R">↻ Girar</button><button type="button" class="btn" id="img-libre-cancelar">Cancelar</button></div>
    <p class="tk-lapiz-ayuda">Clic en el mapa para dejarla. Las casillas punteadas son las que ocupa${imgPon.bloquea ? ': ahí no se puede pasar' : ''}. Después se arrastra para moverla, se gira con su manija y se fija con 📌.</p>`;
  imgLibrePanelNumeros();
}
function imgLibrePanelNumeros(){
  const t = $('#img-libre-ancho-txt');
  if(t && imgPon) t.textContent = `${imgPon.ancho.toFixed(2).replace(/\.?0+$/, '')} casillas de ancho`;
}
// La vista previa sigue al mouse (js/06 llama a esto con cada movimiento).
function imgLibreMover(px, py){
  if(!imgPon) return;
  if(!elegirDestinoCb){ imgLibreTerminar(); return; }
  const m = pantallaAMundo(px, py), h = mundoAHex(m.x, m.y), c = imgPon.celda;
  if(c && c.col === h.col && c.fila === h.fila) return;
  imgPon.celda = {col: h.col, fila: h.fila};
  pedirDibujo();
}
function imgLibrePreviaDibujar(z){
  if(!imgPon || !imgPon.celda) return;
  if(!elegirDestinoCb){ imgLibreTerminar(); return; }
  const el = {imagen: imgLibreArmarSrc(imgPon.src, imgPon.ancho), origen: imgPon.celda, rotacion: imgPon.rot, alfa: imgPon.alfa, solido: imgPon.bloquea,
    celdas: imgLibreHuella(imgPon.img, imgPon.ancho)};
  imagenesCache.set(el.imagen, imgPon.img);   // la misma imagen ya cargada: no hace falta esperarla
  imgLibreDibujar(el, z, true, celdasDeElemento(el));
}
document.addEventListener('keydown', e => {
  if(!imgPon || !elegirDestinoCb) return;
  if(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
  if(e.key === 'r' || e.key === 'R'){ imgPon.rot = (imgPon.rot + 60) % 360; e.preventDefault(); pedirDibujo(); }
  else if(e.key === '+' || e.key === '='){ imgPon.ancho = Math.min(20, imgPon.ancho + 0.25); e.preventDefault(); imgLibrePanel(); pedirDibujo(); }
  else if(e.key === '-' || e.key === '_'){ imgPon.ancho = Math.max(0.5, imgPon.ancho - 0.25); e.preventDefault(); imgLibrePanel(); pedirDibujo(); }
});

async function imgLibreCrear(celda){
  const p = imgPon;
  if(!p || !fbUsuario){ imgLibreTerminar(); return; }
  const huella = imgLibreHuella(p.img, p.ancho), celdas = [];
  huella.forEach(({dq, dr}) => celdas.push(dq, dr));
  const datos = {
    tipo: 'libre', origen: {col: celda.col, fila: celda.fila}, celdas, rotacion: p.rot,
    color: '#8A7A66', alfa: Math.max(10, Math.min(100, Math.round(p.alfa))),
    solido: !!p.bloquea, invisible: false, ...(p.bloquea ? {verEntero: true} : {}),
    imagen: imgLibreArmarSrc(p.src, p.ancho), imgZoom: 1, imgDX: 0, imgDY: 0, fijado: false,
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
    <button type="button" class="btn" id="ile-recolocar" style="margin-top:6px;width:100%">↔ Cambiar tamaño, giro o bloqueo</button>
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
    imgLibreColocar({src: el.imagen, ancho: L.ancho, rot: el.rotacion, bloquea: el.solido, alfa: el.alfa, nombre, detalle, reemplaza: id, celda: el.origen});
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
