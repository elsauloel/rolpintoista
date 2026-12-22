/* =========================================================
   BIBLIOTECA GLOBAL (creeps, pasivas, trampas y, más adelante, skills)
   Base de datos compartida por todas las campañas, para que un GM no
   arme creeps de cero en cada partida. Solo texto, sin imágenes.

   Firestore (fuera de las campañas):
   - biblioteca_<tipo>/{id}  → la oficial. La lee cualquier cuenta
     confirmada; solo el dueño del proyecto (el director: comun/director.js)
     escribe.
   - propuestas_<tipo>/{id}  → el camino VIEJO (hasta 2026-09-29): lo que
     mandaba un no-dueño quedaba ahí hasta que el dueño lo aprobaba. Se sigue
     mostrando al dueño mientras quede algo, y es el respaldo si las reglas
     nuevas todavía no están publicadas.
   Cada entrada: {nombre, etiquetas[], descripcion, nivel, json,
   autorUid, autorNombre, creado} + (desde 2026-09-29) {auditado, version,
   reemplaza, editorUid, editorNombre, actualizado}. `json` es el elemento
   como texto, ya limpio con su plantilla (comun/plantillas.js).

   SUBIDA UNIFICADA (paso 1 de docs/plan-subida-unificada.md, 2026-09-29):
   - Lo que sube cualquiera va DIRECTO a biblioteca_<tipo>, disponible al
     instante para todos, con `auditado: false` (🔶 sin auditar). Lo que sube
     el dueño entra auditado. Solo el dueño marca ✅ auditado.
   - Al subir algo que salió de otro elemento (`opts.basadoEn`), se pregunta
     si es una CORRECCIÓN de ese elemento (lo reemplaza: misma entrada,
     `version` + 1, vuelve a "sin auditar") o algo NUEVO. Corregir uno de
     fábrica (entrada `base-…` del código) crea una entrada con
     `reemplaza: 'base-…'` que lo tapa en la lista.
   - Al bajar, `alElegir(datos, meta)` recibe `meta = {tipo, id, version}`
     para que la copia guarde `bibOrigen` y la herramienta pueda avisar
     "hay una versión nueva" (`Biblioteca.entrada(tipo, id)`).

   Usa las globales de sesion.js (fbDb, fbUsuario, fbMiembro) y las clases
   .scrim/.modal/.btn/.iconbtn/.f de la herramienta donde se cargue.
   Reglas: firebase/firestore.rules. Ver docs/workflow-firebase.md.
   ========================================================= */

// 👑 El dueño del proyecto (el director): comun/director.js (2026-12-03: ya no por su email escrito acá).

const Biblioteca = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const aviso = m => { if(typeof toast === 'function') toast(m); else alert(m); };

  // Etiquetas sugeridas al guardar (cada uno puede escribir las suyas).
  const SUGERENCIAS = {
    trampas: ['foso', 'veneno', 'explosiva', 'alarma', 'mágica', 'mecánica', 'atrapa', 'fuego amigo'],
    pasivas: [],   // (2026-11-24: las pasivas se etiquetan con las familias de comun/pasivas.js, FiltroPasivas; ya no con estas sueltas)
    habs_creep: ['daño', 'defensa', 'buff', 'debuff', 'curación', 'control', 'movilidad', 'área', 'rápida', 'lenta', 'sigilo', 'trampas'],
    creeps: ['bandidos', 'bosque', 'cavernas', 'infierno', 'pantano', 'montaña', 'desierto', 'ciudad', 'mar',
      'bestia', 'no-muerto', 'demonio', 'humanoide', 'elemental', 'jefe',
      'melee', 'rango', 'mágico', 'tanque', 'apoyo', 'asalto', 'debuffer'],
  };

  // 🧝 Humanos+ (P450, 2026-12-04): la etiqueta `humano` se muestra «Humanos+», con su explicación al pasar el mouse (comun/creep-calculo.js).
  const K = () => typeof CreepCalculo !== 'undefined' && CreepCalculo.tipoNombre ? CreepCalculo : null;
  const rotuloTag = t => (K() ? K().tipoNombre(t) : t);
  const tipTag = t => { const a = K() ? K().tipoAyuda(t) : ''; return a ? ` title="${esc(a)}"` : ''; };

  const estado = {};   // tipo -> {oficial, propuestas, vista, filtros:Set, texto, opts}

  const esDueno = () => typeof Director !== 'undefined' && Director.soy();
  const revisarDueno = () => typeof Director !== 'undefined' ? Director.revisar() : Promise.resolve(false);
  const hayMesa = () => !!(fbDb && fbUsuario);

  function limpiarEtiquetas(txt){
    const vistas = new Set();
    String(txt || '').split(',').forEach(t => {
      const e = t.trim().toLowerCase().slice(0, 30);
      if(e) vistas.add(e);
    });
    return [...vistas].slice(0, 12);
  }

  const ms = t => (t && typeof t.toMillis === 'function') ? t.toMillis() : 0;

  function armarEntrada(fila){
    const d = fila.data();
    let datos = null;
    try{ datos = JSON.parse(d.json || ''); }catch(e){ datos = null; }
    return {id: fila.id, nombre: d.nombre || '', etiquetas: Array.isArray(d.etiquetas) ? d.etiquetas : [],
      descripcion: d.descripcion || '', nivel: d.nivel, autorUid: d.autorUid, autorNombre: d.autorNombre || '', datos,
      // Lo de antes de la subida unificada ya había pasado por el dueño: cuenta como auditado.
      auditado: d.auditado !== false, version: Number(d.version) || 1, reemplaza: d.reemplaza || '',
      editorNombre: d.editorNombre || '', pool: (datos && datos.pool) || d.pool || 'campaña',
      fecha: ms(d.actualizado) || ms(d.creado) || 0};
  }

  async function leer(coleccion){
    const snap = await fbDb.collection(coleccion).get();
    return snap.docs.map(armarEntrada).filter(e => e.datos)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  // Entradas incluidas en el código (opts.base): siempre están, aun sin Firebase.
  // `opts.baseArchivo` (2026-10-26, las habilidades de creep viejas): las de fábrica archivadas — siguen ahí (para comparar o volver a usar), pero
  // solo se ven en la pestaña «📦 Archivadas».
  // 🗄 Los de fábrica sin auditar (dueño, 2026-11-03: «los que son viejos y sin auditar quitalos de la publicación pero dejalos a mano como
  // referencia»): con `opts.pools` no van al pool de campaña sino a la pestaña «🗄 Referencia (sin auditar)». Uno se considera auditado si trae
  // `auditado: true`; si no, «(auditar)» en el nombre o la etiqueta `auditar` lo dejan como referencia.
  const sinAuditarDeFabrica = b => !!b && b.auditado !== true && (/\(auditar\)/i.test(String(b.nombre || '')) || (b.etiquetas || []).includes('auditar'));
  function entradasBase(opts){
    const armar = (b, archivado) => ({id: `base-${b.poolId}`, nombre: b.nombre, etiquetas: b.etiquetas || [],
      descripcion: b.detalle || '', nivel: b.nivel !== undefined ? b.nivel : b.jobCosto, autorUid: '', autorNombre: '', datos: b.datos || b, base: true,
      auditado: true, version: 1, reemplaza: '', pool: b.pool || (opts.pools && sinAuditarDeFabrica(b) ? 'referencia' : 'campaña'), ...(archivado ? {archivado: true} : {}),
      // 🔁 Sus otros nombres (las habilidades del bestiario, 2026-12-10): la misma, con otro nombre; se buscan y se agregan desde la genérica.
      ...(b.variantes && b.variantes.length ? {variantes: b.variantes.map(v => ({id: `base-${v.poolId}`, nombre: v.nombre, datos: v.datos || v}))} : {})});
    return [...(opts.base || []).map(b => armar(b, false)), ...(opts.baseArchivo || []).map(b => armar(b, true))];
  }

  // `opts.legado = {tipo, convertir(datos)}`: una colección de antes que se sigue mostrando junto a esta (las habilidades
  // de creep vivían en biblioteca_habs_creep hasta que se juntaron con las de jugador en biblioteca_skills, P122).
  // Sus entradas se leen de su colección (`col`), se convierten a la forma nueva y se pueden auditar, borrar y corregir;
  // una corrección de una entrada vieja es una entrada nueva con `reemplaza` (como las de fábrica).
  async function leerLegado(opts, prefijo){
    const L = opts && opts.legado;
    if(!L) return [];
    const col = prefijo + L.tipo;
    const lista = await leer(col).catch(() => []);
    return lista.map(e => ({...e, col, legado: true, datos: L.convertir ? L.convertir(e.datos) : e.datos}));
  }

  async function cargar(tipo, forzar){
    const st = estado[tipo];
    if(!forzar && st.oficial) return;
    await revisarDueno();   // 👑 (comun/director.js)
    const base = entradasBase(st.opts);
    if(!hayMesa()){ st.oficial = base; st.propuestas = []; return; }
    try{
      const subidas = [...await leer(`biblioteca_${tipo}`), ...await leerLegado(st.opts, 'biblioteca_')];
      // Una corrección de un elemento de fábrica (o de una colección vieja) lo tapa: queda solo la versión corregida.
      const tapados = new Set(subidas.map(e => e.reemplaza).filter(Boolean));
      st.oficial = [...base, ...subidas].filter(e => !tapados.has(e.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      // `opts.archivado(e)` (2026-10-26): lo subido que ya no cuenta (las habilidades de creep de antes) va a la pestaña «📦 Archivadas».
      if(typeof st.opts.archivado === 'function') st.oficial.forEach(e => { if(!e.base && st.opts.archivado(e)) e.archivado = true; });
      st.propuestas = esDueno() ? [...await leer(`propuestas_${tipo}`).catch(() => []), ...await leerLegado(st.opts, 'propuestas_')] : [];
    }catch(err){
      if(!base.length) throw err;
      console.error('Biblioteca:', err);
      st.oficial = base; st.propuestas = [];
    }
  }

  /* ---------- Ventana principal ---------- */

  function asegurarVentana(){
    if(document.getElementById('scrim-biblioteca')) return;
    const estilos = document.createElement('style');
    estilos.textContent = `
      .bib-chips{display:flex;flex-wrap:wrap;gap:6px}
      .bib-tramo{margin:14px 0 6px;padding-bottom:4px;border-bottom:1px solid var(--line,#5b4a3a);font-family:"Space Mono",monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--brass,#e0a458)}
      .bib-chip{border:1px solid var(--line,#5b4a3a);background:transparent;color:inherit;border-radius:999px;padding:3px 10px;font-size:12px;cursor:pointer}
      .bib-chip.on{background:var(--copper,#c98545);color:#180F08;border-color:var(--copper,#c98545)}
      .bib-lista{display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow:auto}
      .bib-fila{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line,#5b4a3a);border-radius:8px;padding:8px 10px}
      .bib-fila .info{flex:1;min-width:0}
      .bib-fila .tit{font-weight:700}
      .bib-fila .tags{font-size:11px;opacity:.75;margin-top:2px}
      .bib-fila .desc{font-size:12px;opacity:.85;margin-top:4px}
      .bib-fila .acc{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
      .bib-tabs{display:flex;gap:8px}
      .bib-grupos{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}
      .bib-grupo{position:relative}
      .bib-grupo > button{display:flex;gap:6px;align-items:center}
      .bib-grupo > button .n{background:var(--copper,#c98545);color:#180F08;border-radius:999px;padding:0 7px;font-size:11px;font-weight:700}
      .bib-pop{display:none;position:absolute;top:calc(100% + 4px);left:0;z-index:5;min-width:220px;max-width:340px;background:var(--panel,#1a1418);border:1px solid var(--copper,#c98545);border-radius:8px;padding:10px;box-shadow:0 10px 26px rgba(0,0,0,.6);max-height:240px;overflow:auto}
      .bib-grupo.abierto .bib-pop{display:block}
      .bib-activos{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;width:100%}
      .bib-sinaud{font-size:11px;font-weight:600;color:#e0a040;margin-left:6px;white-space:nowrap}
      .bib-tec{margin-top:6px}.bib-tec summary{cursor:pointer;font-size:11.5px;color:var(--copper,#c98545);display:inline-block;border:1px solid var(--line,#3B2E34);border-radius:3px;padding:2px 8px}
      .bib-ver{font-size:11px;opacity:.7;margin-left:6px}
      .bib-cual{display:flex;flex-direction:column;gap:6px}
      .bib-cual button{text-align:left;white-space:normal}
    `;
    document.head.appendChild(estilos);
    const cont = document.createElement('div');
    cont.innerHTML = `
    <div class="scrim" id="scrim-biblioteca">
      <div class="modal" style="max-width:820px">
        <header><h3 id="bib-titulo">📚 Biblioteca</h3><button class="iconbtn" id="bib-x">Cerrar</button></header>
        <div class="body" style="display:flex;flex-direction:column;gap:10px">
          <div class="bib-tabs" id="bib-tabs"></div>
          <div id="bib-cero" style="display:none"></div>
          <input type="search" id="bib-buscar" placeholder="Buscar por nombre o descripción…">
          <div class="bib-chips" id="bib-chips"></div>
          <div class="hint" id="bib-cuenta"></div>
          <div class="bib-lista" id="bib-lista"></div>
        </div>
      </div>
    </div>
    <div class="scrim" id="scrim-biblioteca-guardar" style="z-index:99700">
      <div class="modal" style="max-width:480px">
        <header><h3 id="bibg-titulo">⬆ Subir a la biblioteca</h3><button class="iconbtn" id="bibg-x">Cerrar</button></header>
        <div class="body" style="display:flex;flex-direction:column;gap:10px">
          <div class="hint" id="bibg-aviso"></div>
          <div id="bibg-cual"></div>
          <div class="f"><label>Nombre</label><input id="bibg-nombre" maxlength="60"></div>
          <div class="f"><label>Etiquetas</label>
            <div class="bib-grupos" id="bibg-tags" style="margin-bottom:6px"></div>
            <input id="bibg-etiquetas" placeholder="Las que elijas arriba aparecen acá; podés escribir otras, separadas por coma"></div>
          <div class="f"><label>Descripción corta (opcional)</label><textarea id="bibg-desc" rows="3" maxlength="300"></textarea></div>
        </div>
        <footer>
          <button class="btn ghost" id="bibg-cancel">Cancelar</button>
          <button class="btn primary" id="bibg-ok">⬆ Subir</button>
        </footer>
      </div>
    </div>
    <div class="scrim" id="scrim-biblioteca-etiquetas">
      <div class="modal" style="max-width:520px">
        <header><h3 id="bibe-titulo">🏷 Etiquetas</h3><button class="iconbtn" id="bibe-x">Cerrar</button></header>
        <div class="body" style="display:flex;flex-direction:column;gap:10px">
          <div class="hint" id="bibe-aviso"></div>
          <div class="bib-grupos" id="bibe-tags"></div>
          <input id="bibe-etiquetas" placeholder="Las que elijas arriba aparecen acá; podés escribir otras, separadas por coma">
        </div>
        <footer>
          <button class="btn ghost" id="bibe-cancel">Cancelar</button>
          <button class="btn primary" id="bibe-ok">Guardar</button>
        </footer>
      </div>
    </div>`;
    document.body.append(...cont.children);

    const q = id => document.getElementById(id);
    q('bib-x').onclick = () => q('scrim-biblioteca').classList.remove('open');
    q('scrim-biblioteca').addEventListener('mousedown', e => { if(e.target.id === 'scrim-biblioteca') q('bib-x').click(); });
    q('bibg-x').onclick = q('bibg-cancel').onclick = () => q('scrim-biblioteca-guardar').classList.remove('open');
    q('bib-buscar').addEventListener('input', e => {
      const st = estado[actual]; if(!st) return;
      st.texto = e.target.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');   // sin tildes (dueño, 2026-10-30)
      pintarLista();
    });
    q('bib-chips').addEventListener('click', e => {
      const stF = estado[actual];
      const fpClic = stF && stF.opts.filtro && stF.opts.filtro.clic(e.target, stF.fp);
      if(fpClic){
        if(fpClic === 'limpiar'){ stF.texto = ''; q('bib-buscar').value = ''; }   // P358: «✕ Limpiar filtros» deja todo como al abrir (también el buscador)
        pintarChips(); pintarLista(); return;
      }
      const g = e.target.closest('[data-bibgrupo]');
      if(g){
        const st = estado[actual];
        if(g.dataset.bibgrupo === '__limpiar'){ st.filtros.clear(); st.grupoAbierto = null; }
        else st.grupoAbierto = st.grupoAbierto === g.dataset.bibgrupo ? null : g.dataset.bibgrupo;
        pintarChips(); pintarLista();
        return;
      }
      const b = e.target.closest('[data-bibtag]'); if(!b) return;
      const st = estado[actual];
      const t = b.dataset.bibtag;
      if(st.filtros.has(t)) st.filtros.delete(t); else st.filtros.add(t);
      pintarChips(); pintarLista();
    });
    q('scrim-biblioteca').addEventListener('mousedown', e => {
      const st = estado[actual];
      if(st && st.grupoAbierto && !e.target.closest('.bib-grupo')){ st.grupoAbierto = null; pintarChips(); }
    });
    q('bib-tabs').addEventListener('click', e => {
      const p = e.target.closest('[data-bibpool]');
      if(p){ estado[actual].pool = p.dataset.bibpool; estado[actual].filtros.clear(); pintar(); return; }
      const b = e.target.closest('[data-bibvista]'); if(!b) return;
      estado[actual].vista = b.dataset.bibvista;
      estado[actual].filtros.clear();
      pintar();
    });
    q('bib-lista').addEventListener('click', accionFila);

    // Selector de etiquetas de "Guardar en la biblioteca" y de «✎ Etiquetas» (P316, 2026-11-27: los mismos botoncitos):
    // el campo de texto es la fuente de verdad, los chips lo escriben.
    [[tagsGuardar, 'scrim-biblioteca-guardar'], [tagsEditar, 'scrim-biblioteca-etiquetas']].forEach(([T, scrim]) => {
      q(T.cont).addEventListener('click', e => {
        const g = e.target.closest('[data-bibggrupo]');
        if(g){ T.abierto = T.abierto === g.dataset.bibggrupo ? null : g.dataset.bibggrupo; pintarTags(T); return; }
        const b = e.target.closest('[data-bibgtag]'); if(!b) return;
        const sel = limpiarEtiquetas(q(T.input).value);
        const t = b.dataset.bibgtag.toLowerCase().slice(0, 30);
        q(T.input).value = (sel.includes(t) ? sel.filter(x => x !== t) : [...sel, t]).join(', ');
        pintarTags(T);
      });
      q(T.input).addEventListener('input', () => pintarTags(T));
      q(scrim).addEventListener('mousedown', e => {
        if(T.abierto && !e.target.closest('.bib-grupo')){ T.abierto = null; pintarTags(T); }
      });
    });
  }

  const tagsGuardar = {cont: 'bibg-tags', input: 'bibg-etiquetas', grupos: [], abierto: null, enFila: false, rotulos: null};
  const tagsEditar = {cont: 'bibe-tags', input: 'bibe-etiquetas', grupos: [], abierto: null, enFila: false, rotulos: null};
  const pintarTagsGuardar = () => pintarTags(tagsGuardar);
  function pintarTags(T){
    const sel = new Set(limpiarEtiquetas(document.getElementById(T.input).value));
    const chip = t => `<button type="button" class="bib-chip${sel.has(t.toLowerCase()) ? ' on' : ''}" data-bibgtag="${esc(t)}"${tipTag(t)}>${esc((T.rotulos && T.rotulos[t]) || rotuloTag(t))}</button>`;
    // `enFila` (las pasivas, 2026-11-24): cada familia en su renglón, con los botoncitos a la vista (sin menú desplegable).
    if(T.enFila){
      document.getElementById(T.cont).innerHTML = `<div style="display:flex;flex-direction:column;gap:5px;width:100%">${T.grupos.filter(g => g.nombre !== 'Otros').map(g =>   // (las sueltas de antes no se ofrecen; se pueden escribir igual)
        `<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center"><span style="font-size:12px;font-weight:700;min-width:84px;opacity:.85">${esc(g.nombre)}</span>${g.tags.map(chip).join('')}</div>`).join('')}</div>`;
      return;
    }
    document.getElementById(T.cont).innerHTML = T.grupos.map(g => {
      const n = g.tags.filter(t => sel.has(t.toLowerCase())).length;
      return `<div class="bib-grupo${T.abierto === g.nombre ? ' abierto' : ''}">
        <button type="button" class="btn${n ? ' primary' : ''}" data-bibggrupo="${esc(g.nombre)}">${esc(g.nombre)}${n ? ` <span class="n">${n}</span>` : ''} ▾</button>
        <div class="bib-pop"><div class="bib-chips">${g.tags.map(chip).join('')}</div></div></div>`;
    }).join('');
  }
  // «✎ Etiquetas» del dueño (P316, 2026-11-27): los mismos botoncitos que «⬆ Subir» (las pasivas: cada familia en su renglón, con su rótulo;
  // lo demás: los menús por grupo), arrancando con las que ya tiene. Devuelve la lista nueva, o null si se cancela.
  function editarEtiquetas(st, ent){
    asegurarVentana();
    const q = id => document.getElementById(id);
    const F = st.opts && st.opts.filtro;
    const conocidas = new Set(SUGERENCIAS[actual] || []);
    [...(st.oficial || []), ...(st.propuestas || [])].forEach(e => (e.etiquetas || []).forEach(t => conocidas.add(t)));
    if(F && F.grupos){
      tagsEditar.grupos = F.grupos(); tagsEditar.enFila = true; tagsEditar.rotulos = F.rotulos || null;
    }else{
      (st.opts && st.opts.grupos || []).forEach(g => g.tags.forEach(t => conocidas.add(t)));
      tagsEditar.grupos = armarGruposTags(st.opts && st.opts.grupos, conocidas); tagsEditar.enFila = false; tagsEditar.rotulos = null;
    }
    tagsEditar.abierto = null;
    q('bibe-titulo').textContent = `🏷 Etiquetas · ${ent.nombre}`;
    q('bibe-aviso').textContent = tagsEditar.enFila
      ? 'Marcá las que correspondan en cada familia (una familia sin ninguna cuenta como «cualquiera»). Podés escribir otras abajo, separadas por coma.'
      : 'Elegí las etiquetas en los menús, o escribilas abajo separadas por coma.';
    q('bibe-etiquetas').value = (ent.etiquetas || []).join(', ');
    pintarTags(tagsEditar);
    // Encima de la Biblioteca (que puede estar arriba de otra ventana, `opts.z`); comun/capas.js la sube más si hiciera falta.
    q('scrim-biblioteca-etiquetas').style.zIndex = String((parseInt(getComputedStyle(q('scrim-biblioteca')).zIndex, 10) || 50) + 1);
    q('scrim-biblioteca-etiquetas').classList.add('open');
    return new Promise(res => {
      const fin = v => { q('scrim-biblioteca-etiquetas').classList.remove('open'); q('bibe-ok').onclick = q('bibe-x').onclick = q('bibe-cancel').onclick = null; res(v); };
      q('bibe-x').onclick = q('bibe-cancel').onclick = () => fin(null);
      q('bibe-ok').onclick = () => fin(limpiarEtiquetas(q('bibe-etiquetas').value));
    });
  }

  // Todas las etiquetas disponibles: las de los grupos definidos + las que ya usan las entradas de la biblioteca + las sugeridas del tipo.
  function armarGruposTags(defGrupos, tags){
    const usadas = new Set();
    const out = (defGrupos || []).map(g => {
      g.tags.forEach(t => usadas.add(t));
      return {nombre: g.nombre, tags: [...g.tags]};
    });
    const otros = [...tags].filter(t => !usadas.has(t)).sort((a, b) => a.localeCompare(b, 'es'));
    if(otros.length) out.push({nombre: defGrupos && defGrupos.length ? 'Otros' : 'Etiquetas', tags: otros});
    return out;
  }

  let actual = null;

  // ⭐🗺 Los dos pools de los creeps (dueño, 2026-11-02): el **esencial** (los genéricos humanoides, docs/creeps-humanoides.md) y el **de campaña**
  // (lo demás: goblins, mineros, el culto, los escenarios viejos y lo que sube el grupo). `opts.pools`: la ventana los separa en dos pestañas.
  const POOLS = [{id: 'esencial', txt: '⭐ Pool esencial', tit: 'Los genéricos Humanos+, por rol y nivel: para armar una pelea rápido y cambiarles el nombre'},
    {id: 'campaña', txt: '🗺 Pool de campaña', tit: 'Los que van saliendo al jugar (goblins, mineros, el culto…) y lo que sube el grupo'},
    {id: 'referencia', txt: '🗄 Referencia (sin auditar)', tit: 'Los creeps viejos de fábrica, sin auditar: para tomar ideas; no forman parte del pool'}];
  const enPool = (st, l) => st.opts && st.opts.pools ? l.filter(e => (e.pool || 'campaña') === (st.pool || 'esencial')) : l;
  function listaVista(st){ return enPool(st, listaVistaTodo(st)); }
  function listaVistaTodo(st){
    if(st.vista === 'propuestas') return st.propuestas || [];
    if(!st.oficial) return [];   // todavía cargando (se escribió en el buscador antes de que llegue)
    if(st.vista === 'archivo') return st.oficial.filter(e => e.archivado);
    if(st.vista === 'sinauditar') return st.oficial.filter(e => !e.auditado && !e.archivado);
    return st.oficial.filter(e => !e.archivado);
  }

  function pintar(){
    const st = estado[actual];
    if(!st.oficial) return;   // todavía cargando
    const q = id => document.getElementById(id);
    const sinAud = st.oficial.filter(e => !e.auditado && !e.archivado).length, nArch = st.oficial.filter(e => e.archivado).length;
    // Pestañas: todo / lo que falta auditar (la ven todos) / lo archivado / las propuestas del camino viejo (solo el dueño, si quedan).
    const poolsHtml = st.opts && st.opts.pools ? `<div style="display:flex;gap:6px;flex-wrap:wrap;width:100%;flex:0 0 100%;margin-bottom:4px">${POOLS.map(p => {
      const n = st.oficial.filter(e => !e.archivado && (e.pool || 'campaña') === p.id).length;
      return `<button class="btn ${(st.pool || 'esencial') === p.id ? 'primary' : ''}" data-bibpool="${p.id}" title="${esc(p.tit)}">${p.txt} (${n})</button>`; }).join('')}</div>`
      + (st.pool === 'referencia' ? `<div class="bib-referencia-aviso" style="width:100%;flex:0 0 100%;box-sizing:border-box;margin:2px 0 6px;padding:7px 10px;border:1px dashed #b08a4a;border-radius:6px;background:rgba(176,138,74,.12);font-size:13px">🗄 Para tomar ideas: no forman parte del pool; se auditan de a uno. (Se pueden agregar igual, a mano.)</div>` : '') : '';
    if(st.opts && st.opts.pools) q('bib-tabs').style.flexWrap = 'wrap';   // (que el cartel de Referencia baje a su renglón)
    q('bib-tabs').innerHTML = poolsHtml + ((sinAud || nArch || (esDueno() && st.propuestas.length))
      ? `<button class="btn ${st.vista === 'oficial' ? 'primary' : ''}" data-bibvista="oficial">Todo (${st.oficial.length - nArch})</button>
         ${sinAud ? `<button class="btn ${st.vista === 'sinauditar' ? 'primary' : ''}" data-bibvista="sinauditar">🔶 Sin auditar (${sinAud})</button>` : ''}
         ${nArch ? `<button class="btn ${st.vista === 'archivo' ? 'primary' : ''}" data-bibvista="archivo" title="Lo de antes, que ya no cuenta: se puede mirar y usar igual">📦 Archivadas (${nArch})</button>` : ''}
         ${esDueno() && st.propuestas.length ? `<button class="btn ${st.vista === 'propuestas' ? 'primary' : ''}" data-bibvista="propuestas">Propuestas viejas (${st.propuestas.length})</button>` : ''}`
      : '');
    pintarChips();
    pintarLista();
  }

  function pintarChips(){
    const st = estado[actual];
    if(st.opts.filtro){   // 🏷 un filtro a medida (las pasivas: filas por familia, comun/pasivas.js); el conteo va en su pie
      const cont = document.getElementById('bib-chips');
      cont.className = '';
      const f = filtrada(st), orden = ordena(st);
      const n = orden ? f.filter(e => st.opts.filtro.nivel(e, st.fp) < 2).length : f.length;
      cont.innerHTML = st.opts.filtro.html(st.fp, {n, total: orden ? f.length : listaVista(st).length, hayTexto: !!st.texto, orden});
      return;
    }
    const cuenta = {};
    listaVista(st).forEach(e => e.etiquetas.forEach(t => { cuenta[t] = (cuenta[t] || 0) + 1; }));
    const tags = Object.keys(cuenta).sort((a, b) => a.localeCompare(b, 'es'));
    const chip = t => `<button class="bib-chip${st.filtros.has(t) ? ' on' : ''}" data-bibtag="${esc(t)}"${tipTag(t)}>${esc(rotuloTag(t))} · ${cuenta[t]}</button>`;
    const cont = document.getElementById('bib-chips');
    if(!st.opts.grupos){ cont.className = 'bib-chips'; cont.innerHTML = tags.map(chip).join(''); return; }
    // Filtros agrupados por criterio, cada grupo en un menú desplegable.
    const grupos = agruparEtiquetas(st, tags);
    cont.className = 'bib-grupos';
    cont.innerHTML = grupos.map(g => {
      const sel = g.tags.filter(t => st.filtros.has(t)).length;
      return `<div class="bib-grupo${st.grupoAbierto === g.nombre ? ' abierto' : ''}">
        <button class="btn${sel ? ' primary' : ''}" data-bibgrupo="${esc(g.nombre)}">${esc(g.nombre)}${sel ? ` <span class="n">${sel}</span>` : ''} ▾</button>
        <div class="bib-pop"><div class="bib-chips">${g.tags.map(chip).join('')}</div></div></div>`;
    }).join('') + (st.filtros.size ? `<div class="bib-activos"><span class="hint">Filtrando:</span>${[...st.filtros].map(t =>
      `<button class="bib-chip on" data-bibtag="${esc(t)}">${esc(rotuloTag(t))} ✕</button>`).join('')}<button class="btn ghost" data-bibgrupo="__limpiar">Limpiar filtros</button></div>` : '');
  }
  // opts.grupos = [{nombre, tags:[...]}]; lo que no está en ningún grupo va a "Otros".
  function agruparEtiquetas(st, tags){
    const usadas = new Set();
    const out = st.opts.grupos.map(g => {
      const ts = g.tags.filter(t => tags.includes(t));
      ts.forEach(t => usadas.add(t));
      return {nombre: g.nombre, tags: ts};
    }).filter(g => g.tags.length);
    const otros = tags.filter(t => !usadas.has(t));
    if(otros.length) out.push({nombre: 'Otros', tags: otros});
    return out;
  }
  // Con grupos: dentro de un grupo alcanza con una de las etiquetas elegidas (o); entre grupos deben cumplirse todos (y).
  function pasaFiltros(st, e){
    if(st.opts.filtro) return st.opts.filtro.pasa(e, st.fp);
    if(!st.opts.grupos) return [...st.filtros].every(t => e.etiquetas.includes(t));
    const porGrupo = {};
    agruparEtiquetas(st, [...new Set(listaVista(st).flatMap(x => x.etiquetas))]).forEach(g => g.tags.forEach(t => { porGrupo[t] = g.nombre; }));
    const req = {};
    st.filtros.forEach(t => { (req[porGrupo[t] || 'Otros'] = req[porGrupo[t] || 'Otros'] || []).push(t); });
    return Object.values(req).every(ts => ts.some(t => e.etiquetas.includes(t)));
  }

  // Lo que se ve de una entrada: su descripción, o (opts.cuerpo; las trampas, solas) lo que hace en corto y los detalles técnicos en «Ver».
  function cuerpoDe(st, e){
    const conCorto = typeof ItemCorto !== 'undefined';
    const cuerpo = st.opts.cuerpo || (actual === 'trampas' && conCorto && e.datos ? (x => ItemCorto.trampaHtml(x.datos)) : null);
    // 📋 Una habilidad o una pasiva: la descripción y el cuadro único de detalle, plegado (P361): sus reglas escritas (`reglas`; una habilidad de
    // creep de fábrica las trae en su receta, `sp`) y lo técnico (las notas ⚙ / ✋ que hayan quedado en la descripción, el borrador de clases).
    const hab = e.datos ? (e.datos.habilidad || e.datos) : null;
    const reglasDe = hab ? (hab.reglas || (hab.sp && hab.sp.reglas) || '') : '';
    const esHab = conCorto && ItemCorto.detalleHtml && ['skills', 'habs_creep', 'pasivas'].includes(actual);
    const fuente = {detalle: e.descripcion || '', reglas: reglasDe, ...(hab && hab.original ? {original: hab.original} : {})};
    const reg = esHab ? ItemCorto.detalleHtml(fuente, {plegable: true}) : conCorto && ItemCorto.reglasHtml && reglasDe ? ItemCorto.reglasHtml({reglas: reglasDe}, {plegable: true}) : '';
    const desc = esHab ? ItemCorto.descripcion(fuente) : e.descripcion;
    if(!cuerpo) return (desc ? `<div class="desc">${esc(desc)}</div>` : '') + reg;
    const tec = st.opts.tecnico ? st.opts.tecnico(e) : conCorto ? ItemCorto.tecnicoHtml(e.descripcion || '') : '';
    return `<div class="desc">${cuerpo(e)}</div>${reg}${tec ? `<details class="bib-tec"><summary>Ver detalles técnicos</summary>${tec}</details>` : ''}`;
  }
  // Lo que queda a la vista con los filtros y el buscador.
  // 🔎 Lo que encuentra el buscador: el nombre, la descripción y, si suma algo, el nombre corto y el largo de lo que suma («PdG», «Probabilidad de
  // golpe»; dueño, 2026-11-30: «escriba PDG o probabilidad de golpe y te aparezcan todas las pasivas que modifiquen ese valor»).
  const sinTildes = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function buscable(e){
    const d = e.datos || {}, stats = typeof FiltroPasivas !== 'undefined' && FiltroPasivas.statsTexto ? FiltroPasivas.statsTexto(d) : '';
    return sinTildes([e.nombre, e.descripcion, d.reglas, stats, ...(e.variantes || []).map(v => v.nombre)].join(' '));
  }
  const ordena = st => !!(st.opts.filtro && st.opts.filtro.nivel);
  function filtrada(st){
    return listaVista(st).filter(e => (ordena(st) || pasaFiltros(st, e)) && (!st.texto || buscable(e).includes(st.texto)));
  }
  function pintarLista(){
    const st = estado[actual];
    const propuestas = st.vista === 'propuestas';
    let f = filtrada(st);
    // 🔽 Con un filtro que ordena (las pasivas): primero lo que coincide, después lo de 🌐 Cualquiera y abajo el resto, con un rótulo en cada tramo.
    const niv = ordena(st) ? new Map(f.map(e => [e, st.opts.filtro.nivel(e, st.fp)])) : null;
    if(niv) f = [...f].sort((a, b) => niv.get(a) - niv.get(b));
    const TRAMO = ['🎯 Lo que marcaste', '🌐 Le sirven a cualquiera', 'Todas las demás'];
    const conTramos = niv && st.fp && st.fp.filtros && st.fp.filtros.size;
    const tramoN = k => f.filter(e => niv.get(e) === k).length;
    document.getElementById('bib-cuenta').textContent = st.opts.filtro ? '' : `${f.length} de ${listaVista(st).length}`;
    if(st.opts.filtro) pintarChips();   // (el «Mostrando N de M» cambia con el buscador)
    document.getElementById('bib-lista').innerHTML = f.length ? f.map((e, i) => `${conTramos && (i === 0 || niv.get(f[i - 1]) !== niv.get(e)) ? `<div class="bib-tramo">${TRAMO[niv.get(e)]} · ${tramoN(niv.get(e))}</div>` : ''}
      <div class="bib-fila">
        <div class="info">
          <div class="tit">${esc(e.nombre)}${st.opts.subtitulo ? esc(st.opts.subtitulo(e)) : (e.nivel !== undefined && e.nivel !== null ? ` · Lv ${esc(e.nivel)}` : '')}
            ${!propuestas && !e.auditado ? '<span class="bib-sinaud" title="Lo subió alguien del grupo y todavía no lo revisó el dueño. Se puede usar igual.">🔶 sin auditar</span>' : ''}
            ${e.version > 1 ? `<span class="bib-ver" title="Veces que se corrigió">v${esc(e.version)}</span>` : ''}</div>
          <div class="tags">${st.opts.filtro && st.opts.filtro.rotular ? esc(st.opts.filtro.rotular(e)) : (e.etiquetas.map(t => esc(rotuloTag(t))).join(' · ') || 'sin etiquetas')}${(propuestas || !e.base) && e.autorNombre ? ` · de ${esc(e.autorNombre)}` : ''}${e.editorNombre ? ` · corregido por ${esc(e.editorNombre)}` : ''}</div>
          ${e.variantes && e.variantes.length ? `<div class="tags bib-variantes" title="La misma habilidad, con otro nombre">🔁 También como: ${e.variantes.map((v, k) =>
            `<button type="button" class="bib-chip" data-bibacc="agregar" data-id="${esc(e.id)}" data-var="${k}" title="Agregarla con este nombre">${esc(v.nombre)}</button>`).join(' ')}</div>` : ''}
          ${cuerpoDe(st, e)}
        </div>
        <div class="acc">
          <button class="btn primary" data-bibacc="agregar" data-id="${esc(e.id)}">${propuestas ? 'Traer a mi mesa' : 'Agregar'}</button>
          ${st.opts.alVer ? `<button class="btn" data-bibacc="ver" data-id="${esc(e.id)}">👁 Ver</button>` : ''}
          ${esDueno() && propuestas ? `<button class="btn" data-bibacc="aprobar" data-id="${esc(e.id)}">Aprobar</button>
            <button class="btn ghost" data-bibacc="rechazar" data-id="${esc(e.id)}">Rechazar</button>` : ''}
          ${esDueno() && !propuestas && !e.base && !e.auditado ? `<button class="btn" data-bibacc="auditar" data-id="${esc(e.id)}">✅ Auditado</button>` : ''}
          ${esDueno() && !propuestas && !e.base ? `<button class="btn" data-bibacc="etiquetas" data-id="${esc(e.id)}">✎ Etiquetas</button>` : ''}
          ${!propuestas && !e.base && (esDueno() || (!e.auditado && fbUsuario && e.autorUid === fbUsuario.uid)) ? `<button class="btn ghost" data-bibacc="borrar" data-id="${esc(e.id)}">Borrar</button>` : ''}
        </div>
      </div>`).join('') : '<div class="hint">No hay nada con ese filtro.</div>';
  }

  async function accionFila(e){
    const b = e.target.closest('[data-bibacc]'); if(!b) return;
    const st = estado[actual];
    const tipoAct = actual;
    const lista = listaVista(st);
    const ent = lista.find(x => x.id === b.dataset.id);
    if(!ent) return;
    const coleccion = ent.col || ((st.vista === 'propuestas' ? 'propuestas_' : 'biblioteca_') + actual);
    const acc = b.dataset.bibacc;
    try{
      if(acc === 'ver'){
        st.opts.alVer(structuredClone(ent.datos), ent);
      }else if(acc === 'agregar'){
        // meta: de dónde salió la copia, para el aviso de "hay una versión nueva" (la herramienta la guarda en bibOrigen).
        const vr = b.dataset.var !== undefined && ent.variantes ? ent.variantes[Number(b.dataset.var)] : null;   // 🔁 con otro de sus nombres
        st.opts.alElegir(structuredClone(vr ? vr.datos : ent.datos), {tipo: tipoAct, id: vr ? vr.id : ent.id, version: ent.version || 1, reemplaza: ent.reemplaza || '',
          ...(st.opts.casilla ? {casilla: !!(document.getElementById('bib-casilla') || {}).checked} : {})});
        document.getElementById('scrim-biblioteca').classList.remove('open');
      }else if(acc === 'rechazar'){
        if(!(await Confirmar.preguntar(`¿Rechazar la propuesta "${ent.nombre}"? Se borra.`, {titulo: 'Rechazar propuesta', si: 'Rechazar', peligro: true}))) return;
        await fbDb.collection(coleccion).doc(ent.id).delete();
        st.propuestas = lista.filter(x => x !== ent);
        pintar();
      }else if(acc === 'borrar'){
        if(!(await Confirmar.preguntar(`¿Borrar "${ent.nombre}" de la biblioteca? No se puede deshacer.`, {titulo: 'Borrar', si: 'Borrar', peligro: true}))) return;
        await fbDb.collection(coleccion).doc(ent.id).delete();
        await cargar(tipoAct, true);   // relee: si era la corrección de uno de fábrica, el original vuelve a aparecer
        pintar();
      }else if(acc === 'auditar'){
        await fbDb.collection(coleccion).doc(ent.id).update({auditado: true});
        ent.auditado = true;
        aviso(`"${ent.nombre}" quedó auditado`);
        pintar();
      }else if(acc === 'etiquetas'){
        const nuevas = await editarEtiquetas(st, ent);
        if(nuevas === null) return;
        ent.etiquetas = nuevas;
        await fbDb.collection(coleccion).doc(ent.id).update({etiquetas: ent.etiquetas});
        pintar();
      }else if(acc === 'aprobar'){
        const ts = firebase.firestore.FieldValue.serverTimestamp();
        const batch = fbDb.batch();
        batch.set(fbDb.collection(`biblioteca_${actual}`).doc(ent.id), {
          nombre: ent.nombre, etiquetas: ent.etiquetas, descripcion: ent.descripcion, nivel: ent.nivel ?? 0,
          json: JSON.stringify(ent.datos), autorUid: ent.autorUid, autorNombre: ent.autorNombre, creado: ts,
        });   // sin `auditado`: cuenta como auditado (y así anda también con las reglas viejas)
        batch.delete(fbDb.collection(coleccion).doc(ent.id));
        await batch.commit();
        st.propuestas = lista.filter(x => x !== ent);
        st.oficial = [...st.oficial, ent].sort((a, c) => a.nombre.localeCompare(c.nombre, 'es'));
        aviso(`"${ent.nombre}" pasó a la biblioteca oficial`);
        pintar();
      }
    }catch(err){
      console.error('Biblioteca:', err);
      aviso(err.code === 'permission-denied' ? 'No tenés permiso para eso en la biblioteca.' : 'No se pudo completar (mirá la consola).');
    }
  }

  /**
   * Abre la biblioteca. opts: {tipo, titulo, alElegir(datos), alCrearDeCero?,
   * textoCrearDeCero?}. `datos` es el creep/skill (copia) sin id.
   */
  async function abrir(opts){
    if(!hayMesa() && !(opts.base && opts.base.length)){ aviso('Entrá primero a una partida para usar la biblioteca.'); return; }
    asegurarVentana();
    const tipo = opts.tipo;
    actual = tipo;
    estado[tipo] = estado[tipo] || {oficial: null, propuestas: [], vista: 'oficial', filtros: new Set(), texto: ''};
    const st = estado[tipo];
    st.opts = opts; st.vista = 'oficial'; st.filtros.clear(); st.texto = ''; st.grupoAbierto = null; if(opts.pools && !st.pool) st.pool = 'esencial';
    // `opts.filtro` (2026-11-24, las pasivas): un filtro a medida {inicial(), html(fp, {n, total}), pasa(e, fp), clic(el, fp), rotular?(e)}.
    st.fp = opts.filtro ? opts.filtro.inicial() : null;
    const q = id => document.getElementById(id);
    q('bib-titulo').textContent = `📚 ${opts.titulo || 'Biblioteca'}`;
    q('bib-buscar').value = '';
    q('bib-buscar').placeholder = opts.filtro ? 'Buscar por nombre, descripción o lo que suma (PdG, Evasión, SP…)' : 'Buscar por nombre o descripción…';
    const cero = q('bib-cero');
    // (2026-10-30, dueño: «borrá el botón crear de cero» del Creep nuevo: con solo `alAsistente`, queda «Crear paso a paso» solo)
    if(opts.alCrearDeCero || opts.alAsistente){
      cero.style.display = '';
      cero.innerHTML = `${opts.alCrearDeCero ? `<button class="btn primary" id="bib-cero-btn">${esc(opts.textoCrearDeCero || 'Crear de cero')}</button>` : ''}
        ${opts.alAsistente ? `<button class="btn primary" id="bib-asistente-btn">${esc(opts.textoAsistente || 'Crear paso a paso')}</button>` : ''}
        <span class="hint"> …o elegí uno de la biblioteca:</span>`;
      if(opts.alCrearDeCero) q('bib-cero-btn').onclick = () => { q('scrim-biblioteca').classList.remove('open'); opts.alCrearDeCero(); };
      if(opts.alAsistente) q('bib-asistente-btn').onclick = () => { q('scrim-biblioteca').classList.remove('open'); opts.alAsistente(); };
    }else cero.style.display = 'none';
    // `opts.casilla` {texto}: una casilla para lo que se elija de la lista; le llega a alElegir en `meta.casilla` (2026-12-22, «Es racial»).
    if(opts.casilla){
      cero.style.display = '';
      if(!(opts.alCrearDeCero || opts.alAsistente)) cero.innerHTML = '';
      cero.insertAdjacentHTML('beforeend', `<label style="display:flex;gap:8px;align-items:center;margin-top:8px;cursor:pointer"><input type="checkbox" id="bib-casilla" style="width:auto;margin:0"> ${esc(opts.casilla.texto)}</label>`);
    }
    // opts.z: abrirla por encima de otra ventana (ej. el editor de una habilidad, en la ventana común paso a paso); si no, la altura de siempre.
    q('scrim-biblioteca').style.zIndex = opts.z ? String(opts.z) : '';
    q('scrim-biblioteca').classList.add('open');
    q('bib-lista').innerHTML = '<div class="hint">Cargando…</div>';
    try{
      await cargar(tipo, true);   // siempre relee: lo que subió otro aparece sin recargar la página
      pintar();
    }catch(err){
      console.error('Biblioteca:', err);
      q('bib-lista').innerHTML = '<div class="hint">No se pudo cargar la biblioteca (¿publicaste las reglas nuevas de Firestore?).</div>';
    }
  }

  /**
   * Sube algo a la biblioteca (el "Subir" único, paso 1 de la subida unificada).
   * opts: {tipo, datos, nombre, nivel?, grupos?, base?, basadoEn?}.
   * - `datos` se limpia con su plantilla (comun/plantillas.js) antes de subir.
   * - Queda disponible al instante para todos; si no lo sube el dueño, marcado "sin auditar".
   * - `basadoEn = {id, nombre?}`: el elemento de la biblioteca del que salió (id de Firebase o `base-…` de fábrica).
   *   Si viene, se pregunta si es una corrección de ese elemento o algo nuevo.
   * - `datosPara(modo)` (opcional, en lugar de `datos`): arma los datos según lo que se eligió ('correccion' | 'nuevo');
   *   la ficha lo usa para que una corrección quede en la clase del original y algo nuevo vaya al pool custom.
   * - `alSubir({id, version, modo})` (opcional): se llama al terminar bien, con la entrada que quedó (no con el
   *   camino viejo), para que la copia de quien subió apunte a esa versión y no se avise a sí mismo.
   * - Si las reglas nuevas de Firestore todavía no están publicadas, cae al camino viejo (propuesta).
   */
  function guardar(opts){
    if(!hayMesa()){ aviso('Entrá primero a una partida para usar la biblioteca.'); return; }
    // 🚫 Un consumible propio a mano es de la partida: no va al catálogo (P317). La última puerta, por si algún camino lo intenta igual.
    if(opts.tipo === 'items'){ const d = opts.datosPara ? opts.datosPara('nuevo') : opts.datos; if(d && d.consumoAMano){ aviso('Los consumibles a mano son de la partida: no van al catálogo'); return; } }
    asegurarVentana();
    const tipo = opts.tipo;
    const q = id => document.getElementById(id);
    const dueno = esDueno();
    const datosDe = m => { const d = opts.datosPara ? opts.datosPara(m) : opts.datos; return typeof Plantillas !== 'undefined' ? Plantillas.limpiar(tipo, d) : d; };
    const st = estado[tipo] = estado[tipo] || {oficial: null, propuestas: [], vista: 'oficial', filtros: new Set(), texto: '', opts: {base: opts.base, grupos: opts.grupos, legado: opts.legado}};
    if(!st.opts) st.opts = {base: opts.base, grupos: opts.grupos, legado: opts.legado};
    if(opts.legado && !st.opts.legado){ st.opts.legado = opts.legado; st.oficial = null; }
    // El elemento del que salió (si todavía existe en la lista cargada), para ofrecer "es una corrección".
    const origenEnt = () => opts.basadoEn && (st.oficial || []).find(e => e.id === opts.basadoEn.id || (e.reemplaza && e.reemplaza === opts.basadoEn.id));
    let modo = opts.basadoEn ? '' : 'nuevo';   // '' = todavía no eligió; 'correccion' | 'nuevo'
    const pintarCual = () => {
      const b = opts.basadoEn;
      if(!b){ q('bibg-cual').innerHTML = ''; return; }
      const nom = (origenEnt() || {}).nombre || b.nombre || 'el original';
      q('bibg-cual').innerHTML = `<div class="f"><label>¿Qué estás subiendo?</label><div class="bib-cual">
        <button type="button" class="btn${modo === 'correccion' ? ' primary' : ''}" data-bibgcual="correccion">✎ Una corrección de «${esc(nom)}» — la reemplaza para todos (quien ya lo tenga ve el aviso de versión nueva)</button>
        <button type="button" class="btn${modo === 'nuevo' ? ' primary' : ''}" data-bibgcual="nuevo">＋ Algo nuevo — «${esc(nom)}» queda como está y esto se suma aparte</button>
      </div></div>`;
    };
    const avisoTxt = () => (modo === 'correccion'
      ? 'Reemplaza al original para todos, al instante.'
      : 'Queda disponible para todos al instante.')
      + (dueno ? ' Como sos el dueño, entra ya auditado.' : ' Queda marcado 🔶 sin auditar hasta que lo revise el dueño.');
    q('bibg-aviso').textContent = avisoTxt();
    q('bibg-nombre').value = opts.nombre || '';
    q('bibg-etiquetas').value = (opts.etiquetas || []).join(', ');   // `opts.etiquetas`: las que vienen marcadas (las pasivas: sugeridas)
    q('bibg-desc').value = '';
    q('bibg-cual').onclick = e => {
      const b = e.target.closest('[data-bibgcual]'); if(!b) return;
      modo = b.dataset.bibgcual;
      // Una corrección arranca con las etiquetas y la descripción del original (si no se escribió nada todavía).
      const o = origenEnt();
      if(modo === 'correccion' && o){
        if(!q('bibg-etiquetas').value.trim()) q('bibg-etiquetas').value = o.etiquetas.join(', ');
        if(!q('bibg-desc').value.trim()) q('bibg-desc').value = o.descripcion || '';
        pintarTagsGuardar();
      }
      q('bibg-aviso').textContent = avisoTxt();
      pintarCual();
    };
    pintarCual();
    // Etiquetas para elegir: primero las conocidas de entrada; después se suman las que ya usa la biblioteca (si se puede leer).
    const defGrupos = opts.grupos || (st.opts && st.opts.grupos) || null;
    const conocidas = new Set(SUGERENCIAS[tipo] || []);
    (defGrupos || []).forEach(g => g.tags.forEach(t => conocidas.add(t)));
    tagsGuardar.grupos = armarGruposTags(defGrupos, conocidas);
    tagsGuardar.abierto = null; tagsGuardar.enFila = !!opts.gruposEnFila; tagsGuardar.rotulos = opts.rotulos || null;
    pintarTagsGuardar();
    cargar(tipo, false).then(() => {
      [...(st.oficial || []), ...(st.propuestas || [])].forEach(e => e.etiquetas.forEach(t => conocidas.add(t)));
      tagsGuardar.grupos = armarGruposTags(defGrupos, conocidas);
      pintarTagsGuardar();
      pintarCual();
    }).catch(() => {});
    q('scrim-biblioteca-guardar').classList.add('open');
    q('bibg-ok').onclick = async () => {
      const nombre = q('bibg-nombre').value.trim().slice(0, 60);
      if(!nombre){ aviso('Ponele un nombre.'); return; }
      if(!modo){ aviso('Elegí si es una corrección o algo nuevo.'); return; }
      await cargar(tipo, false).catch(() => {});   // para encontrar el original aunque se haya tocado Subir enseguida
      const json = JSON.stringify(datosDe(modo));
      if(json.length > 200000){ aviso('Es demasiado grande para la biblioteca.'); return; }
      const comun = {
        nombre, etiquetas: limpiarEtiquetas(q('bibg-etiquetas').value),
        descripcion: q('bibg-desc').value.trim().slice(0, 300),
        nivel: Math.max(0, Math.round(Number(opts.nivel ?? (modo === 'correccion' && origenEnt() ? origenEnt().nivel : 0)) || 0)), json,
      };
      const quien = String((fbMiembro && fbMiembro.nombre) || fbUsuario.displayName || '').slice(0, 40);
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      const col = fbDb.collection(`biblioteca_${tipo}`);
      q('bibg-ok').disabled = true;
      let msg = '', subido = null;
      try{
        const o = modo === 'correccion' ? origenEnt() : null;
        const idOrigen = opts.basadoEn && opts.basadoEn.id;
        if(modo === 'correccion' && !o && !String(idOrigen || '').startsWith('base-'))
          throw Object.assign(new Error('ya no existe'), {code: 'no-existe'});
        if(modo === 'correccion' && o && !o.base && !o.legado){
          // Corrección de algo ya subido: misma entrada, versión + 1, vuelve a "sin auditar" (salvo que corrija el dueño).
          const ref = col.doc(o.id);
          await fbDb.runTransaction(async tx => {
            const doc = await tx.get(ref);
            if(!doc.exists) throw Object.assign(new Error('ya no existe'), {code: 'no-existe'});
            const version = (Number(doc.data().version) || 1) + 1;
            tx.update(ref, {...comun, auditado: dueno, version, editorUid: fbUsuario.uid, editorNombre: quien, actualizado: ts});
            subido = {id: o.id, version, modo};
          });
          msg = `"${nombre}" corregido para todos`;
        }else{
          // Algo nuevo, o la corrección de uno de fábrica o de una colección vieja (lo tapa con `reemplaza`).
          const reemplaza = modo === 'correccion' ? String(o ? o.id : idOrigen) : '';
          const ref = await col.add({...comun, autorUid: fbUsuario.uid, autorNombre: quien, creado: ts,
            auditado: dueno, version: reemplaza ? 2 : 1, reemplaza});
          subido = {id: ref.id, version: reemplaza ? 2 : 1, modo};
          msg = reemplaza ? `"${nombre}" reemplaza al original para todos` : `"${nombre}" subido: ya lo pueden usar todos`;
        }
      }catch(err){
        if(err && err.code === 'no-existe'){ aviso('El original ya no está en la biblioteca: subilo como algo nuevo.'); q('bibg-ok').disabled = false; return; }
        if(!(err && err.code === 'permission-denied')){
          console.error('Biblioteca:', err);
          aviso('No se pudo subir (mirá la consola).');
          q('bibg-ok').disabled = false;
          return;
        }
        // Reglas viejas todavía publicadas: el camino de antes (el dueño directo a la oficial, el resto como propuesta).
        try{
          await fbDb.collection((dueno ? 'biblioteca_' : 'propuestas_') + tipo).add({...comun, autorUid: fbUsuario.uid, autorNombre: quien, creado: ts});
          msg = dueno ? `"${nombre}" guardado (reglas viejas: publicá las nuevas de Firestore)`
            : `"${nombre}" mandado como propuesta (el dueño tiene que publicar las reglas nuevas para que se vea al instante)`;
        }catch(err2){
          console.error('Biblioteca:', err2);
          aviso('La biblioteca no te dejó guardar (¿reglas de Firestore sin publicar?).');
          q('bibg-ok').disabled = false;
          return;
        }
      }
      q('bibg-ok').disabled = false;
      st.oficial = null;   // la próxima vez se vuelve a leer
      q('scrim-biblioteca-guardar').classList.remove('open');
      aviso(msg);
      if(subido && opts.alSubir) try{ opts.alSubir(subido); }catch(e){ console.error('Biblioteca:', e); }
    };
  }

  /**
   * Lo subido de un tipo (sin lo de fábrica), leído de nuevo de Firebase, para herramientas que muestran la
   * biblioteca con su propia pantalla (la ficha con "+ Habilidad"). Cada entrada: {id, nombre, etiquetas,
   * descripcion, nivel, autorNombre, editorNombre, auditado, version, reemplaza, datos}. [] si no se puede leer.
   */
  async function lista(tipo){
    estado[tipo] = estado[tipo] || {oficial: null, propuestas: [], vista: 'oficial', filtros: new Set(), texto: '', opts: {}};
    if(!estado[tipo].opts) estado[tipo].opts = {};
    try{ await cargar(tipo, true); }catch(e){ console.error('Biblioteca:', e); return []; }
    return (estado[tipo].oficial || []).filter(e => !e.base).map(e => ({...e, datos: structuredClone(e.datos)}));
  }

  /**
   * La entrada actual de la biblioteca con ese id (o la que reemplaza a ese elemento de fábrica), para el aviso de
   * "hay una versión nueva": {id, nombre, version, auditado, datos} o null. `forzar` vuelve a leer de Firebase.
   */
  async function entrada(tipo, id, forzar){
    estado[tipo] = estado[tipo] || {oficial: null, propuestas: [], vista: 'oficial', filtros: new Set(), texto: '', opts: {}};
    if(!estado[tipo].opts) estado[tipo].opts = {};
    try{ await cargar(tipo, !!forzar); }catch(e){ return null; }
    const lista = estado[tipo].oficial || [];
    const e = lista.find(x => x.id === id) || lista.find(x => x.reemplaza && x.reemplaza === id);
    return e ? {id: e.id, nombre: e.nombre, version: e.version || 1, auditado: e.auditado, datos: structuredClone(e.datos)} : null;
  }

  /**
   * Busca, en una lista de `lista(tipo)`, la versión actual del elemento del que salió una copia (`origen = {id,
   * version}`, lo que la copia guarda en `bibOrigen`). Devuelve la entrada si es MÁS NUEVA que la de la copia y la
   * copia no dijo "Dejar la mía" para esa versión (`ignorada = 'id:version'`); si no, null.
   */
  function versionNueva(subidas, origen, ignorada){
    if(!origen || !origen.id) return null;
    const e = String(origen.id).startsWith('base-') ? (subidas || []).find(x => x.reemplaza === origen.id) : (subidas || []).find(x => x.id === origen.id);
    if(!e || (e.version || 1) <= (origen.version || 1)) return null;
    if(ignorada === e.id + ':' + (e.version || 1)) return null;
    return e;
  }

  /**
   * El cartel "🔔 hay una versión nueva" (decisión 3 del plan de subida unificada): el mismo para habilidades, creeps,
   * pasivas y trampas. opts: {nombre, entrada, que ('La habilidad'…), actualizarTxt (qué cambia y qué se queda),
   * dejarTxt ('Dejar la mía'), alActualizar(), alDejar()}. "Ahora no" no hace nada (vuelve a avisar la próxima vez).
   */
  function avisoVersion(opts){
    const e = opts.entrada;
    let fondo = document.getElementById('scrim-bib-version');
    if(!fondo){ fondo = document.createElement('div'); fondo.className = 'scrim'; fondo.id = 'scrim-bib-version'; fondo.style.zIndex = '99700'; document.body.appendChild(fondo); }
    const quien = e.editorNombre || e.autorNombre;
    const dejar = opts.dejarTxt || 'Dejar la mía';
    fondo.innerHTML = `<div class="modal" style="max-width:480px">
      <header><h3>🔔 ${esc(opts.nombre || e.nombre)}: hay una versión nueva</h3></header>
      <div class="body" style="display:flex;flex-direction:column;gap:8px">
        <div>${esc(opts.que || 'El elemento')}: el original de la biblioteca se corrigió${quien ? ` (por <b>${esc(quien)}</b>)` : ''} y ahora va por la versión ${esc(e.version || 1)}${e.auditado ? '' : ' (🔶 sin auditar todavía)'}.</div>
        ${(e.datos && e.datos.detalle) || e.descripcion ? `<div class="hint">${esc((e.datos && e.datos.detalle) || e.descripcion)}</div>` : ''}
        <div class="hint"><b>Actualizar</b> ${esc(opts.actualizarTxt || 'reemplaza lo tuyo por la versión nueva.')} <b>${esc(dejar)}</b> no vuelve a avisar de esta versión.</div>
      </div>
      <footer style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
        <button type="button" class="btn ghost" data-bv="despues">Ahora no</button>
        <button type="button" class="btn" data-bv="dejar">${esc(dejar)}</button>
        <button type="button" class="btn primary" data-bv="actualizar">Actualizar</button>
      </footer></div>`;
    fondo.classList.add('open');
    fondo.onclick = ev => {
      const b = ev.target.closest('[data-bv]');
      if(!b && ev.target !== fondo) return;
      fondo.classList.remove('open');
      if(!b || b.dataset.bv === 'despues') return;
      if(b.dataset.bv === 'dejar'){ if(opts.alDejar) opts.alDejar(); }
      else if(opts.alActualizar) opts.alActualizar();
    };
  }

  /* ---------- Para la pantalla única de auditoría (datos/auditoria.html, paso 6) ----------
     `col` = la colección de la entrada si no es la de siempre (las viejas de biblioteca_habs_creep traen `ent.col`). */
  const colDe = (tipo, col) => fbDb.collection(col || `biblioteca_${tipo}`);
  async function auditar(tipo, id, col){ await colDe(tipo, col).doc(id).update({auditado: true}); }
  async function descartar(tipo, id, col){ await colDe(tipo, col).doc(id).delete(); }
  // El dueño corrige una entrada desde la auditoría: misma entrada, versión + 1, queda auditada.
  async function corregirComoDueno(tipo, id, datos, col){
    const limpio = typeof Plantillas !== 'undefined' ? Plantillas.limpiar(tipo, datos) : datos;
    const json = JSON.stringify(limpio);
    if(json.length > 200000) throw new Error('Es demasiado grande para la biblioteca.');
    const ref = colDe(tipo, col).doc(id);
    const quien = String((fbMiembro && fbMiembro.nombre) || (fbUsuario && fbUsuario.displayName) || '').slice(0, 40);
    await fbDb.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if(!doc.exists) throw new Error('Esa entrada ya no existe.');
      tx.update(ref, {json, auditado: true, version: (Number(doc.data().version) || 1) + 1,
        editorUid: fbUsuario.uid, editorNombre: quien, actualizado: firebase.firestore.FieldValue.serverTimestamp()});
    });
  }
  // Las propuestas del camino viejo (propuestas_<tipo>), que solo ve el dueño.
  async function propuestasViejas(tipo){ await revisarDueno(); return esDueno() ? leer(`propuestas_${tipo}`).catch(() => []) : []; }
  async function aprobarPropuesta(tipo, ent){
    const batch = fbDb.batch();
    batch.set(fbDb.collection(`biblioteca_${tipo}`).doc(ent.id), {
      nombre: ent.nombre, etiquetas: ent.etiquetas, descripcion: ent.descripcion, nivel: ent.nivel ?? 0,
      json: JSON.stringify(ent.datos), autorUid: ent.autorUid, autorNombre: ent.autorNombre, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    batch.delete(fbDb.collection(`propuestas_${tipo}`).doc(ent.id));
    await batch.commit();
  }
  async function rechazarPropuesta(tipo, id){ await fbDb.collection(`propuestas_${tipo}`).doc(id).delete(); }

  return {abrir, guardar, entrada, lista, versionNueva, avisoVersion, esDueno, sinAuditarDeFabrica,
    auditar, descartar, corregirComoDueno, propuestasViejas, aprobarPropuesta, rechazarPropuesta};
})();
