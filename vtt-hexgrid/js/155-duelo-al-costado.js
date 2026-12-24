/* ---------- 🎬 El duelo al costado (2026-12-06, dueño) ----------
   «Reubicar el menú del duelo de manera tal que se alinee a la derecha del mapa, ocupando la mitad, para dejar la otra mitad del mapa libre para
   mostrar los tokens involucrados en el duelo y poder ver las animaciones mientras suceden… si están cuerpo a cuerpo acercar la cámara, si están
   lejos, alejarla.» Solo en el mapa (comun/duelo.js lo usan también la ficha y GM Tools, que siguen con el cuadro al centro):
     · el cuadro (#duelo-fondo, y #duelo-fondo-sale mientras vuelve a su token) ocupa la mitad derecha del lienzo, sin tapar la Mesa; la mitad
       izquierda queda sin oscurecer;
     · al abrirse un duelo (uno por vez: Duelo.abiertoDato), la cámara se mueve suave para que el atacante y el defensor queden en el medio de la
       mitad libre, con el zoom que los entra (más cerca si están pegados, más lejos si no);
     · al cerrarse, si nadie movió la vista mientras tanto, vuelve a donde estaba.
   No se encuadra a quien esta pantalla no ve (niebla, sigilo, oculto por el GM): no delata dónde está. Con un lienzo angosto (< 640 px), como antes.
   (2026-12-09, dueño: «el menú del duelo sigue apareciendo en el centro»: con la pantalla de la compu agrandada —el zoom de Windows o del navegador—
   el lienzo quedaba por debajo de los 900 px y el duelo volvía al centro. Ahora el corte es 640 px y, si la mitad no alcanza para el cuadro, el
   cuadro toma hasta 600 px desde la derecha y la parte libre del mapa se achica.) */
const DC_CAJA_MIN = 600;   // lo que necesita el cuadro del duelo para leerse bien
const DC_ANCHO_MIN = 640, DC_ZOOM_MIN = 0.6, DC_ZOOM_MAX = 2.2, DC_MS = 450;
let dcDuelo = null, dcAntes = null, dcPuesta = null, dcAnim = 0, dcVolver = 0;
const DC_VOLVER_MS = 3000;
function dcAlCostado(f, r){
  if(!f) return;
  if(r.width < DC_ANCHO_MIN){ f.classList.remove('dc-costado'); f.style.inset = ''; return; }
  f.classList.add('dc-costado');
  f.style.inset = `${Math.round(r.top)}px ${Math.round(innerWidth - r.right)}px ${Math.round(innerHeight - r.bottom)}px ${Math.round(r.right - dcCaja(r))}px`;
}
const dcCaja = r => Math.min(r.width - 200, Math.max(r.width / 2, DC_CAJA_MIN));   // el ancho del cuadro (la mitad, o lo que necesita)
function dcVisible(t){
  if(!t) return false;
  if(t.oculto && !soyGM) return false;
  try{ return typeof tokenVisiblePorNiebla !== 'function' || tokenVisiblePorNiebla(t); }catch(err){ return true; }
}
// La vista que pone a esos tokens en el medio de la mitad izquierda del lienzo. → null si no hay a quién mostrar.
function dcVistaPara(ids, r){
  const ps = ids.map(id => tokens.get(id)).filter(dcVisible).map(t => hexCentro(t.col, t.fila));
  if(!ps.length) return null;
  const xs = ps.map(p => p.x), ys = ps.map(p => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const lado = HEX * 2;   // que entre el token entero, no solo su centro
  const w = Math.max(...xs) - Math.min(...xs) + lado * 2.2, h = Math.max(...ys) - Math.min(...ys) + lado * 2.2;
  const libre = r.width - dcCaja(r);
  const zoom = Math.max(DC_ZOOM_MIN * (libre < r.width / 2 ? 0.6 : 1), Math.min(DC_ZOOM_MAX, libre * 0.8 / w, r.height * 0.6 / h));
  return {zoom, x: libre / 2 - cx * zoom, y: r.height * 0.56 - cy * zoom};   // (un poco más abajo del medio: arriba quedan el «−N» y el «¡CRÍTICO!», js/156)
}
/* 🪟 Al abrirse un duelo en esta pantalla se cierran la Botonera y las Acciones de un creep (dueño, 2026-12-09: «mientras sucede el duelo se vea el
   mapa… cuando se usa la botonera para un ataque o para un skill… se tiene que cerrar automáticamente»; ya pasaba al elegir el objetivo; esto cubre
   que estuvieran abiertas por otra cosa, por ejemplo las Acciones del creep al que le pegan; «estaría bien que el mapa también cubra ese caso»).
   Una tirada libre (Fuerza, Constitución…) no abre duelo: ahí no se cierran. Si se está escribiendo adentro (editar un creep), se dejan. */
let dcCerro = null;
function dcCerrarVentanas(){
  const escribiendo = host => { const a = document.activeElement; return !!(host && a && host.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
  try{ if(typeof bn !== 'undefined' && bn && bn.host && !bn.host.hidden && !escribiendo(bn.host) && typeof cerrarBotoneraNueva === 'function') cerrarBotoneraNueva(); }catch(err){}
  try{ if(typeof ac !== 'undefined' && ac && ac.host && !ac.host.hidden && !escribiendo(ac.host) && typeof cerrarAccionesNuevas === 'function') cerrarAccionesNuevas(); }catch(err){}
}
function dcIr(dest){
  const de = {zoom: vista.zoom, x: vista.x, y: vista.y}, t0 = performance.now(), mia = ++dcAnim;
  const paso = ahora => {
    if(mia !== dcAnim) return;
    const k = Math.min(1, (ahora - t0) / DC_MS), e = k * k * (3 - 2 * k);
    // El zoom se interpola en escala logarítmica y el punto del medio sigue la misma curva: no «se va» de costado mientras acerca.
    vista.zoom = de.zoom * Math.pow(dest.zoom / de.zoom, e);
    vista.x = de.x + (dest.x - de.x) * e; vista.y = de.y + (dest.y - de.y) * e;
    pedirDibujo();
    if(k < 1) requestAnimationFrame(paso);
    else dcPuesta = {zoom: vista.zoom, x: vista.x, y: vista.y};
  };
  requestAnimationFrame(paso);
}
const dcIgual = (a, b) => a && b && Math.abs(a.zoom - b.zoom) < 1e-3 && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
/* 🎬 El mismo encuadre sin un duelo (2026-12-24, dueño, por la Sanguijuela que se lleva una cura: «algo parecido como con el duelo: que se ubique el
   cartel a la derecha, se enfoque, los dos tokens se encuadren para garantizarse de que se vean»). `dcCartelFoco(ids, el, sigue)`: pone el cartel `el`
   (AvisoCombate.cartel con posicion 'derecha') en el lugar del cuadro del duelo y encuadra a esos tokens mientras `sigue()`; después la cámara vuelve
   sola, igual que al cerrar un duelo. Si se abre un duelo en el medio, manda el duelo. → true si encuadró. */
let dcFoco = null, dcFocoN = 0;
const dcFocoPuede = () => typeof lienzo !== 'undefined' && !!lienzo && lienzo.getBoundingClientRect().width >= DC_ANCHO_MIN && !(typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId());
function dcCartelFoco(ids, el, sigue, alDuelo){
  if(!dcFocoPuede()) return false;
  const r = lienzo.getBoundingClientRect();
  if(el) el.style.inset = `${Math.round(r.top) + 10}px ${Math.round(innerWidth - r.right) + 10}px ${Math.round(innerHeight - r.bottom) + 10}px ${Math.round(r.right - dcCaja(r)) + 10}px`;
  if(el) el.style.width = 'auto';
  dcFoco = {id: `foco-${++dcFocoN}`, ids, sigue, alDuelo};
  dcRevisar();
  return true;
}
function dcRevisar(){
  if(typeof lienzo === 'undefined' || !lienzo) return;
  const r = lienzo.getBoundingClientRect();
  dcAlCostado(document.getElementById('duelo-fondo'), r);
  dcAlCostado(document.getElementById('duelo-fondo-sale'), r);
  const d = typeof Duelo !== 'undefined' && Duelo.abiertoDato ? Duelo.abiertoDato() : null;
  const idDuelo = d && Duelo.abiertoId ? Duelo.abiertoId() : null;
  if(dcFoco && (idDuelo || !dcFoco.sigue())){ const f = dcFoco; dcFoco = null; if(idDuelo && f.alDuelo) f.alDuelo(); }   // (un duelo se abre en ese lugar: el cartel se va)
  const id = idDuelo || (dcFoco ? dcFoco.id : null);
  if(idDuelo && id !== dcCerro){ dcCerro = id; dcCerrarVentanas(); }
  if(id && id !== dcDuelo && r.width >= DC_ANCHO_MIN){
    const dest = dcVistaPara(idDuelo ? [d.atacante && d.atacante.tokenId, d.defensor && d.defensor.tokenId].filter(Boolean) : dcFoco.ids, r);
    if(dest){
      dcDuelo = id; clearTimeout(dcVolver); dcVolver = 0;
      if(!dcAntes) dcAntes = {zoom: vista.zoom, x: vista.x, y: vista.y};
      dcIr(dest);
    }
  }else if(!id && dcDuelo){
    dcDuelo = null;
    // Vuelve a donde estaba, salvo que el que mira haya movido la vista durante el duelo. Espera un poco: en una cascada (Remolino, Barrido,
    // un área) el siguiente duelo se abre enseguida y la cámara no tiene que ir y volver entre uno y otro (2026-12-06).
    clearTimeout(dcVolver);
    dcVolver = setTimeout(() => {
      dcVolver = 0;
      if(dcDuelo) return;
      if(dcAntes && dcIgual(dcPuesta, {zoom: vista.zoom, x: vista.x, y: vista.y})) dcIr(dcAntes);
      dcAntes = null; dcPuesta = null;
    }, DC_VOLVER_MS);
  }
}
(function dcArrancar(){
  const css = document.createElement('style');
  css.textContent = `#duelo-fondo.dc-costado,#duelo-fondo-sale.dc-costado{background:rgba(6,8,14,.55);padding:10px;align-items:center}
#duelo-fondo.dc-costado .duelo-caja,#duelo-fondo-sale.dc-costado .duelo-caja{width:100%;max-height:100%}`;
  document.head.appendChild(css);
  let pend = false;
  const pedir = () => { if(pend) return; pend = true; requestAnimationFrame(() => { pend = false; dcRevisar(); }); };
  new MutationObserver(pedir).observe(document.body, {childList: true, subtree: false, attributes: true, attributeFilter: ['class'], attributeOldValue: false});
  // (el fondo cambia de clase al minimizar: se mira el propio fondo también)
  new MutationObserver(muts => { if(muts.some(m => m.target && /^duelo-fondo/.test(m.target.id || ''))) pedir(); }).observe(document.body, {attributes: true, subtree: true, attributeFilter: ['class']});
  addEventListener('resize', pedir);
  setInterval(dcRevisar, 1000);   // (por si el duelo cambia sin tocar el DOM: el documento llega después que el cuadro)
})();

/* ---------- ⭕ Quiénes están en el duelo (2026-12-06, dueño) ----------
   «Los tokens que estén involucrados en el duelo que está sucediendo tengan una pequeña latencia con un circulito alrededor. Porque hay veces que
   hay 4 tokens y solamente 2 están involucrados.» Mientras el cuadro está abierto en esta pantalla: un aro que late debajo del atacante (naranja) y
   del defensor (celeste); si es él mismo, uno solo. No delata a quien esta pantalla no ve. Lo llama js/05 antes de los tokens. */
function dcDibujar(z){
  const d = typeof Duelo !== 'undefined' && Duelo.abiertoDato ? Duelo.abiertoDato() : null;
  if(!d) return false;
  const ids = [[d.atacante && d.atacante.tokenId, '255,170,60'], [d.defensor && d.defensor.tokenId, '110,200,255']];
  const k = (performance.now() % 1100) / 1100, quieto = typeof zonaQuieta === 'function' && zonaQuieta();
  const vistos = new Set();
  let hubo = false;
  for(const [id, col] of ids){
    if(!id || vistos.has(id)) continue; vistos.add(id);
    const t = tokens.get(id); if(!dcVisible(t)) continue;
    const p = hexCentro(t.col, t.fila), r0 = HEX * 0.98;
    ctx.save();
    ctx.lineWidth = Math.max(2 / z, HEX * 0.07); ctx.strokeStyle = `rgba(${col},.9)`;
    ctx.beginPath(); ctx.arc(p.x, p.y, r0, 0, Math.PI * 2); ctx.stroke();
    if(!quieto){
      ctx.lineWidth = Math.max(1.5 / z, HEX * 0.05); ctx.strokeStyle = `rgba(${col},${(0.75 * (1 - k)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r0 * (1 + 0.32 * k), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    hubo = true;
  }
  return hubo && !quieto;
}
