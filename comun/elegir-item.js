/* comun/elegir-item.js — ElegirItem: una ventana para elegir ítems del catálogo (N44, dueño, 2026-12-24: en el botín, «también se debe poder acceder
   al catálogo para sumar algo desde ahí»). Con el filtro de siempre (comun/filtro-catalogo.js) y el detalle de cada ítem al pasar el mouse.

   ElegirItem.abrir({titulo, nota?, clave?, catalogo() → ítems, boton? ('+ Sumar'), alElegir(item) → texto? (lo que se avisa abajo)})
   Queda abierta para sumar varios; se cierra con «Listo», Escape o tocando afuera. ElegirItem.detalleDe(item) → el texto del globo. */
const ElegirItem = (() => {
  const MAX = 80;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const COLOR = {'Común': '#b7a79f', 'Buena Calidad': '#A8C256', 'Raro': '#5B9DDE', 'Excepcional': '#E0A458', 'Legendario': '#B79BE8'};
  // Lo que hace y, si tiene, su descripción: el mismo texto que el nombre de una pieza del botín.
  const detalleDe = t => [t && t.detalle, t && t.descripcionNarrativa].map(x => String(x || '').trim()).filter(Boolean).join(' — ');
  // El nombre con su globo (comun/glosario.js); sin detalle, el nombre pelado.
  const nombreHtml = t => { const d = detalleDe(t); return d ? `<span class="glo" tabindex="0" data-glo-txt="${esc(d)}" style="color:#8FD3F0;text-decoration:underline dotted rgba(143,211,240,.7);text-underline-offset:2px;cursor:help">${esc(t.nombre)}</span>` : esc((t && t.nombre) || ''); };
  const CSS = `#elegir-item-pop{position:fixed;inset:0;z-index:100000;background:rgba(6,8,14,.7);display:flex;align-items:center;justify-content:center;padding:16px;font-family:"Space Grotesk",system-ui,sans-serif;
  --paper:#EDE3D2;--muted:#9A867E;--line:#3B2E34;--copper:#C98545;--danger:#D4574E}
#elegir-item-pop *{box-sizing:border-box}
#elegir-item-pop .ei-caja{background:#1b1622;color:#EDE3D2;border:1px solid #4a3d4a;border-top:3px solid #C98545;border-radius:12px;width:min(980px,100%);height:min(840px,94vh);display:flex;flex-direction:column;box-shadow:0 18px 60px rgba(0,0,0,.6);font-size:14px}
#elegir-item-pop header{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #3B2E34}
#elegir-item-pop h3{margin:0;font-size:18px;flex:1;color:#F3C77A}
#elegir-item-pop button{font:inherit;cursor:pointer;border-radius:8px;border:1px solid #4a3d4a;background:#2a2233;color:#EDE3D2;padding:5px 11px}
#elegir-item-pop button:hover{border-color:#C98545}
#elegir-item-pop .ei-nota{color:#B9A796;font-size:12.5px;padding:8px 16px 0}
#elegir-item-pop .ei-filtro{padding:10px 16px 0}
#elegir-item-pop .ei-lista{flex:1;min-height:0;overflow:auto;margin:10px 16px;border:1px solid #3B2E34;border-radius:10px}
#elegir-item-pop .ei-fila{display:flex;align-items:center;gap:10px;padding:7px 12px;border-bottom:1px solid #2c2430}
#elegir-item-pop .ei-nom{flex:1;min-width:0}
#elegir-item-pop .ei-nom small{display:block;color:#B9A796;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#elegir-item-pop .ei-tier{font-size:12px;font-weight:700;white-space:nowrap}
#elegir-item-pop .ei-precio{font-size:12.5px;color:#B9A796;white-space:nowrap}
#elegir-item-pop footer{display:flex;align-items:center;gap:12px;padding:10px 16px;border-top:1px solid #3B2E34}
#elegir-item-pop .ei-hecho{flex:1;color:#8fe3a2;font-size:13px}
#elegir-item-pop .ei-listo{background:#E0A458;border-color:#E0A458;color:#1b1622;font-weight:700;padding:8px 22px}`;
  let abierto = null;
  function cerrar(){ if(abierto){ document.removeEventListener('keydown', abierto.tecla, true); abierto.pop.remove(); abierto = null; } }
  function abrir(o){
    cerrar();
    if(!document.getElementById('elegir-item-css')){ const st = document.createElement('style'); st.id = 'elegir-item-css'; st.textContent = CSS; document.head.appendChild(st); }
    const cat = (o.catalogo() || []).filter(i => i && i.nombre && i.tipoItem && !i.archivo && !i.trofeo), sumados = new Map();
    const pop = document.createElement('div');
    pop.id = 'elegir-item-pop';
    pop.innerHTML = `<div class="ei-caja" role="dialog" aria-modal="true"><header><h3>${esc(o.titulo || '📦 Elegir del catálogo')}</h3><button type="button" data-ei="cerrar" title="Cerrar">✕</button></header>
      ${o.nota ? `<div class="ei-nota">${esc(o.nota)}</div>` : ''}<div class="ei-filtro catalogo-filtros"></div><div class="ei-lista"></div>
      <footer><span class="ei-hecho"></span><button type="button" class="ei-listo" data-ei="cerrar">Listo</button></footer></div>`;
    let visibles = [], filtro = null;
    const dibujar = () => {
      let l = cat;
      if(filtro){ filtro.actualizar(); l = filtro.filtrar(); }
      visibles = l.slice(0, MAX);
      pop.querySelector('.ei-lista').innerHTML = (visibles.map((it, i) => `<div class="ei-fila"><span class="ei-nom">${nombreHtml({...it, nombre: String(it.nombre).replace(/^⚠️\s*/, '')})}<small>${esc(String(it.detalle || '').split('\n')[0])}</small></span>
        <span class="ei-tier" style="color:${COLOR[it.tier] || COLOR['Común']}">${esc(it.tier || '')}</span><span class="ei-precio">${esc(it.precioCompra || 0)} DDE</span>
        <button type="button" data-ei-sumar="${i}">${esc(o.boton || '+ Sumar')}</button></div>`).join('') || '<div class="ei-nota" style="padding:14px">No hay ítems con esos filtros.</div>')
        + (l.length > MAX ? `<div class="ei-nota" style="padding:10px 12px">Se muestran ${MAX} de ${l.length}: escribí parte del nombre o usá los filtros.</div>` : '');
    };
    const tecla = ev => { if(ev.key === 'Escape'){ ev.stopPropagation(); ev.preventDefault(); cerrar(); } };
    pop.addEventListener('mousedown', ev => ev.stopPropagation());
    pop.addEventListener('click', ev => {
      if(ev.target === pop || ev.target.closest('[data-ei="cerrar"]')){ cerrar(); return; }
      const b = ev.target.closest('[data-ei-sumar]'), it = b && visibles[Number(b.dataset.eiSumar)];
      if(!it) return;
      const txt = o.alElegir(it);
      sumados.set(it.nombre, (sumados.get(it.nombre) || 0) + 1);
      pop.querySelector('.ei-hecho').textContent = '✔ ' + (txt || `Sumado: ${[...sumados].map(([n, c]) => c > 1 ? `${n} ×${c}` : n).join(', ')}`);
    });
    document.addEventListener('keydown', tecla, true);
    document.body.appendChild(pop);
    abierto = {pop, tecla};
    try{ if(typeof FiltroCatalogo !== 'undefined') filtro = FiltroCatalogo.crear(pop.querySelector('.ei-filtro'), {base: () => cat, origen: true, clave: o.clave || 'elegir-item', alCambiar: dibujar}); }
    catch(err){ console.error('El filtro del catálogo no se pudo armar:', err); }
    dibujar();
  }
  return {abrir, cerrar, detalleDe, nombreHtml};
})();
