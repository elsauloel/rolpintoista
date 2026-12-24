/* =========================================================
   🎯 Qué casillas disparan una trampa y cuáles reciben el efecto (2026-12-16, dueño: «en el menú de superficie te debe permitir
   elegir cuál parte de la superficie es trigger y cuál es efecto»).
   En el asistente (paso Superficie) se elige «✍ Elegirlo casilla por casilla» (`elemTrampaDisparo = 'marcar'`): al crearla,
   `guardarElemento` (js/07) llama a `trampaMarcarEmpezar(id)` y se marcan en el mapa, con dos pinceles, las casillas que la
   disparan (🎯) y las que reciben el efecto (💥). Se guardan adentro de `trampaEstado` (sin reglas nuevas), como dos máscaras
   en hexadecimal sobre el orden de `celdas`: `gm` (las que disparan) y `em` (las del efecto); sin la máscara, todas.
   Lo leen `trampaCeldasDisparo` (js/08: qué la dispara), `trampaAfectados` y `trampaCeldasEfecto` (js/08: a quién alcanza;
   quien pisó una casilla que solo dispara no recibe nada). La zona que deja al dispararse sigue ocupando toda la trampa.
   ========================================================= */

// Máscara ↔ conjunto de índices (bit i = la casilla i de `el.celdas`).
function trampaMascaraDe(set, n){
  if(set.size >= n) return '';   // todas: no hace falta guardarla
  let h = '';
  for(let i = 0; i < n; i += 4){
    let v = 0;
    for(let b = 0; b < 4; b++) if(set.has(i + b)) v |= 1 << b;
    h += v.toString(16);
  }
  return h;
}
function trampaMascaraLeer(h, n){
  const s = new Set();
  if(typeof h !== 'string' || !/^[0-9a-f]+$/.test(h)){ for(let i = 0; i < n; i++) s.add(i); return s; }
  for(let i = 0; i < n; i++){ const v = parseInt(h[i >> 2] || '0', 16); if(v & (1 << (i & 3))) s.add(i); }
  return s;
}
function trampaMarcasJson(el){ try{ return JSON.parse(el.trampaEstado || '{}') || {}; }catch(e){ return {}; } }
function trampaTieneMarcas(el){ const j = trampaMarcasJson(el); return typeof j.gm === 'string' || typeof j.em === 'string'; }
// Las casillas (absolutas) que la disparan / que reciben el efecto. null = todas (sin marcas).
function trampaCeldasMarcadas(el, clave){
  const j = trampaMarcasJson(el);
  if(typeof j[clave] !== 'string') return null;
  const cs = celdasDeElemento(el), set = trampaMascaraLeer(j[clave], cs.length);
  return cs.filter((c, i) => set.has(i));
}
const trampaCeldasGatillo = el => trampaCeldasMarcadas(el, 'gm');
const trampaCeldasDelEfecto = el => trampaCeldasMarcadas(el, 'em');

/* ---------- Marcarlas en el mapa ---------- */
let trMarca = null;   // {id, gat: Set, ef: Set, pincel: 'gat' | 'ef'}
(function(){
  const st = document.createElement('style');
  st.textContent = `#trampa-marca-panel{position:fixed;top:130px;right:346px;z-index:95;width:280px;background:rgba(26,20,24,.96);border:1px solid var(--line);
    border-radius:10px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.5);font-size:13px;color:var(--paper)}
    #trampa-marca-panel .tmp-cab{font-weight:700;margin-bottom:6px}
    #trampa-marca-panel .tmp-pinceles{display:flex;gap:6px;margin:6px 0}
    #trampa-marca-panel .tmp-pinceles .btn{flex:1}
    #trampa-marca-panel .tmp-pinceles .btn.on{outline:2px solid #FFD25A;background:rgba(255,210,90,.18)}`;
  document.head.appendChild(st);
})();
function trampaMarcarEmpezar(id){
  const el = elementos.get(id);
  if(!el || !el.trampa) return;
  const n = el.celdas.length, j = trampaMarcasJson(el);
  trMarca = {id, gat: trampaMascaraLeer(j.gm, n), ef: trampaMascaraLeer(j.em, n), pincel: 'gat'};
  if(typeof j.gm !== 'string' && j.dc){   // venía con «el centro la dispara»
    const cs = celdasDeElemento(el), c0 = trampaCentro(el);
    trMarca.gat = new Set([cs.findIndex(c => c.col === c0.col && c.fila === c0.fila)]);
  }
  trampaMarcarPanel(); pedirDibujo();
}
// Recién creada: espera a que llegue del servidor (tope 8 s) y arranca.
function trampaMarcarEsperar(id, n){
  n = n || 0;
  if(elementos.get(id)){ toast('Ahora marcá qué casillas la disparan y cuáles reciben el efecto'); trampaMarcarEmpezar(id); return; }
  if(n < 40) setTimeout(() => trampaMarcarEsperar(id, n + 1), 200);
}
function trampaMarcarPanel(){
  let p = $('#trampa-marca-panel');
  if(!trMarca){ if(p) p.remove(); return; }
  if(!p){
    p = document.createElement('div'); p.id = 'trampa-marca-panel';
    document.body.appendChild(p);
    p.addEventListener('click', e => {
      if(!trMarca) return;
      const b = e.target.closest('[data-tmp]'); if(!b) return;
      const q = b.dataset.tmp;
      if(q === 'gat' || q === 'ef'){ trMarca.pincel = q; trampaMarcarPanel(); pedirDibujo(); }
      else if(q === 'todas'){ const el = elementos.get(trMarca.id); if(el){ const s = trMarca[trMarca.pincel]; el.celdas.forEach((c, i) => s.add(i)); } trampaMarcarPanel(); pedirDibujo(); }
      else if(q === 'listo') trampaMarcarTerminar(true);
      else if(q === 'cancelar') trampaMarcarTerminar(false);
    });
  }
  const el = elementos.get(trMarca.id), n = el ? el.celdas.length : 0;
  p.innerHTML = `<div class="tmp-cab">🪤 ${esc(el && el.trampaNombre || 'Trampa')}: qué la dispara y qué recibe el efecto</div>
    <div class="tmp-pinceles">
      <button type="button" class="btn chico${trMarca.pincel === 'gat' ? ' on' : ''}" data-tmp="gat" title="Las casillas que, al pisarlas, la disparan">🎯 La disparan (${trMarca.gat.size})</button>
      <button type="button" class="btn chico${trMarca.pincel === 'ef' ? ' on' : ''}" data-tmp="ef" title="Las casillas a las que llega el efecto">💥 Efecto (${trMarca.ef.size})</button></div>
    <p class="tk-lapiz-ayuda" style="margin:4px 0">Elegí un pincel y tocá las casillas de la trampa para marcarlas o desmarcarlas. Una casilla puede ser las dos cosas. Quien pisa una que solo la dispara, no recibe el efecto.</p>
    <div class="fila" style="gap:6px;display:flex;flex-wrap:wrap">
      <button type="button" class="btn chico" data-tmp="todas">Todas</button>
      <button type="button" class="btn primary chico" data-tmp="listo"${!trMarca.gat.size || !trMarca.ef.size || !n ? ' disabled title="Tiene que haber al menos una de cada una"' : ''}>✔ Listo</button>
      <button type="button" class="btn chico" data-tmp="cancelar">Dejarla como estaba</button></div>`;
}
// Clic en el mapa mientras se marca (js/06): una casilla de la trampa se marca o desmarca; afuera, sigue de largo (para mover la vista).
function trampaMarcarClic(e){
  if(!trMarca) return false;
  const el = elementos.get(trMarca.id);
  if(!el){ trampaMarcarTerminar(false); return false; }
  const pc = posEvento(e), m = pantallaAMundo(pc.px, pc.py), h = mundoAHex(m.x, m.y);
  const i = celdasDeElemento(el).findIndex(c => c.col === h.col && c.fila === h.fila);
  if(i < 0) return false;
  const s = trMarca[trMarca.pincel];
  if(s.has(i)) s.delete(i); else s.add(i);
  trampaMarcarPanel(); pedirDibujo();
  return true;
}
async function trampaMarcarTerminar(guardar){
  const m = trMarca; trMarca = null;
  trampaMarcarPanel(); pedirDibujo();
  if(!guardar || !m) return;
  const el = elementos.get(m.id);
  if(!el) return;
  const n = el.celdas.length, j = trampaMarcasJson(el);
  delete j.dc; delete j.gm; delete j.em;
  const gm = trampaMascaraDe(m.gat, n), em = trampaMascaraDe(m.ef, n);
  if(gm) j.gm = gm;
  if(em) j.em = em;
  const txt = Object.keys(j).length ? JSON.stringify(j) : '';
  if(txt.length > 300){ toast('La trampa tiene demasiadas casillas o datos para guardar las marcas: probá con una más chica'); return; }
  el.trampaEstado = txt;
  try{ await coleccionElementos().doc(m.id).update({trampaEstado: txt}); toast(gm || em ? 'Listo: la trampa ya sabe qué casillas la disparan y cuáles reciben el efecto' : 'Listo: todas la disparan y todas reciben el efecto'); }
  catch(err){ console.error('No se pudieron guardar las marcas', err); toast('No se pudieron guardar las marcas de la trampa'); }
}
document.addEventListener('keydown', e => {
  if(!trMarca || e.key !== 'Escape') return;
  e.stopImmediatePropagation(); e.preventDefault();
  trampaMarcarTerminar(false);
}, true);

/* ---------- Cómo se ve ---------- */
const trazarCeldasTg = celdas => { ctx.beginPath(); celdas.forEach(c => { const h = hexCentro(c.col, c.fila); trazarHex(h.x, h.y); }); };
// Mientras se marca (encima de todo, js/05): cada casilla con lo que es — 🎯 borde dorado, 💥 relleno rojizo; la del pincel elegido, más fuerte.
function trampaMarcarDibujar(z){
  if(!trMarca) return;
  const el = elementos.get(trMarca.id);
  if(!el) return;
  const cs = celdasDeElemento(el);
  ctx.save();
  cs.forEach((c, i) => {
    const gat = trMarca.gat.has(i), ef = trMarca.ef.has(i);
    trazarCeldasTg([c]);
    ctx.fillStyle = ef ? `rgba(224,90,60,${trMarca.pincel === 'ef' ? .45 : .25})` : 'rgba(10,8,10,.45)';
    ctx.fill();
    if(gat){ ctx.setLineDash([7 / z, 5 / z]); ctx.strokeStyle = 'rgba(255,210,90,.98)'; ctx.lineWidth = (trMarca.pincel === 'gat' ? 4 : 2.5) / z; ctx.stroke(); ctx.setLineDash([]); }
    else { ctx.strokeStyle = 'rgba(237,227,210,.35)'; ctx.lineWidth = 1 / z; ctx.stroke(); }
    const p = hexCentro(c.col, c.fila);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${14 / z}px system-ui, sans-serif`;
    ctx.fillText(gat && ef ? '🎯💥' : gat ? '🎯' : ef ? '💥' : '', p.x, p.y);
  });
  ctx.restore();
}
// Una trampa ya marcada, para quien la ve sin disparar (js/05): las que la disparan con borde dorado, las que no reciben el efecto oscurecidas.
function trampaMarcasDibujar(el, celdas, z){
  if(trMarca && trMarca.id && elementos.get(trMarca.id) === el) return;
  const j = trampaMarcasJson(el);
  if(typeof j.gm !== 'string' && typeof j.em !== 'string') return;
  const n = celdas.length, gat = trampaMascaraLeer(j.gm, n), ef = trampaMascaraLeer(j.em, n);
  ctx.save();
  celdas.forEach((c, i) => {
    if(!ef.has(i)){ trazarCeldasTg([c]); ctx.fillStyle = 'rgba(10,8,10,.4)'; ctx.fill(); }
    if(gat.has(i) && gat.size < n){ trazarCeldasTg([c]); ctx.setLineDash([7 / z, 5 / z]); ctx.strokeStyle = 'rgba(255,210,90,.95)'; ctx.lineWidth = 3 / z; ctx.stroke(); ctx.setLineDash([]); }
  });
  ctx.restore();
}
