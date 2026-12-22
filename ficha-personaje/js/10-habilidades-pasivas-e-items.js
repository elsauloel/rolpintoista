// js/10-habilidades-pasivas-e-items.js — tramo 10 de 14 del script de ficha.html (paso 5, nivel A: mismo código, en el mismo orden).
/* ---------- + Habilidad: de clase (pool cargado) o custom ----------
   Job: cualquier habilidad de clase prefabricada 1 punto, custom 2.
   El pool sale de comun/skills-clase.js (CLASES_SKILLS). */
const HAB_JOB_CUSTOM = FichaEditor.HAB_JOB_CUSTOM;   // comun/ficha-editor.js (A6b)
const HAB_JOB_CLASE = 1;
const normClase = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const claveHabClase = h => h.habClaseId || '';
function esMiClase(clase){
  const mia = normClase(S.meta.clase);
  return !!mia && (mia === normClase(clase.nombre) || mia === clase.id);
}
// Mismo vocabulario de "función" y "tipo de daño" que datos/auditoria-skills.html (ver su comentario): ahí es
// donde se cargan las etiquetas (`h.etiquetas`), acá solo se leen para armar los filtros del pool.
const FUNCION_TAGS = ['daño', 'defensa', 'buff', 'debuff', 'curación', 'control', 'movilidad', 'invocación', 'área'];
const TIPODANO_TAGS = ['arcano', 'fuego', 'hielo', 'rayo', 'tóxico', 'físico'];
let poolFiltroFuncion = '', poolFiltroTipoDano = '';
/* Habilidades subidas por el grupo (subida unificada, paso 2 de docs/plan-subida-unificada.md, 2026-09-29).
   "+ Habilidad" muestra lo de fábrica (CLASES_SKILLS / SKILLS_CUSTOM de comun/skills-clase.js) MÁS lo que subió
   cualquiera a la biblioteca (`biblioteca_skills`, comun/biblioteca.js), al instante. Una corrección de una de fábrica
   la reemplaza en la lista (conserva su id, así "Ya la tenés" sigue andando); una subida nueva aparece en su clase
   (`datos.clase`) o en el pool custom. Solo las `para: 'jugador'` (P122: las de creep pagan con cooldown, no SP). */
let skillsSubidas = [], skillsDeCreep = [];
async function cargarSkillsSubidas(){
  if(typeof Biblioteca === 'undefined' || !Biblioteca.lista) return;
  const todas = (await Biblioteca.lista('skills')).filter(e => e.datos);
  skillsSubidas = todas.filter(e => (e.datos.para || 'jugador') === 'jugador');
  // Las 🐾 de creep (pagan con cooldown, P122/P125) se ofrecen aparte, con el aviso bien visible (🐾 De creep).
  skillsDeCreep = todas.filter(e => e.datos.para === 'creep');
}
const claseDeSubida = e => { const c = e.datos.clase; return c && CLASES_SKILLS.some(x => x.id === c) ? c : '_custom'; };
// Una entrada subida, en la forma de una skill del pool; `_bib` = de dónde salió (para Agregar y el aviso de versión).
function skillDeEntrada(e, idPool){
  return {...structuredClone(e.datos), id: idPool,
    _bib: {id: e.id, version: e.version || 1, auditado: e.auditado, autor: e.editorNombre || e.autorNombre || '', subida: true}};
}
function habsDelPool(claseId){
  if(claseId === '_creep') return skillsDeCreep.map(e => skillDeEntrada(e, 'bib-' + e.id));
  const esCustom = claseId === '_custom';
  const clase = esCustom ? null : CLASES_SKILLS.find(c => c.id === claseId);
  const fabrica = esCustom ? (typeof SKILLS_CUSTOM !== 'undefined' ? SKILLS_CUSTOM : []) : (clase ? clase.habilidades : []);
  const lista = fabrica.map(h => {
    const corr = skillsSubidas.find(e => e.reemplaza === 'base-' + h.id);
    return corr ? skillDeEntrada(corr, h.id) : {...h, _bib: {id: 'base-' + h.id, version: 1, auditado: true}};
  });
  skillsSubidas.filter(e => !e.reemplaza && claseDeSubida(e) === claseId).forEach(e => lista.push(skillDeEntrada(e, 'bib-' + e.id)));
  return lista;
}
// De qué elemento de la biblioteca salió una habilidad del personaje ({tipo, id, version}); las de clase que se
// agregaron antes de la subida unificada no tienen `bibOrigen`: salen de la de fábrica, versión 1.
function origenDeHab(it){
  if(it.bibOrigen && it.bibOrigen.id) return it.bibOrigen;
  if(it.habClaseId && !String(it.habClaseId).startsWith('bib-')) return {tipo: 'skills', id: 'base-' + it.habClaseId, version: 1};
  return null;
}
// ¿Hay una versión más nueva de la que tiene el personaje? Devuelve la entrada de la biblioteca, o null.
function versionNuevaDeHab(it){
  const o = origenDeHab(it);
  if(!o) return null;
  return typeof Biblioteca !== 'undefined' && Biblioteca.versionNueva ? Biblioteca.versionNueva([...skillsSubidas, ...skillsDeCreep], o, it.bibIgnorada) : null;
}
// ⬆ Subir: la habilidad del personaje, con toda su configuración, a la biblioteca (comun/biblioteca.js). Si salió de
// otra, pregunta si es una corrección (queda en la clase del original) o algo nuevo (va al pool custom).
function subirHabilidad(it){
  if(typeof Biblioteca === 'undefined' || typeof Plantillas === 'undefined') return;
  const o = origenDeHab(it);
  const claseOrigen = () => {
    const id = String(it.habClaseId || '');
    if(id.startsWith('bib-')){ const e = skillsSubidas.find(x => 'bib-' + x.id === id); return e ? claseDeSubida(e) : '_custom'; }
    const c = CLASES_SKILLS.find(c => c.habilidades.some(h => h.id === id));
    return c ? c.id : '_custom';
  };
  Biblioteca.guardar({tipo: 'skills', nombre: it.nombre, nivel: 0,
    basadoEn: o ? {id: o.id, nombre: it.nombre} : null,
    datosPara: modo => {
      if(it.para === 'creep' && modo === 'correccion'){ const d = structuredClone(it); ['id', 'job', 'jobCosto', 'origen', 'imagen', 'habClaseId', 'habClase', 'usadaEsteTurno'].forEach(k => delete d[k]); return {...d, para: 'creep'}; }
      const d = Plantillas.habilidad(it); delete d.id; return {...d, para: 'jugador', clase: modo === 'correccion' ? claseOrigen() : '_custom'};
    },
    alSubir: r => {
      it.bibOrigen = {tipo: 'skills', id: r.id, version: r.version};
      delete it.bibIgnorada;
      if(r.modo === 'nuevo'){ it.habClaseId = 'bib-' + r.id; it.habClase = 'Pool custom'; delete it.para; }
      refresh();
      cargarSkillsSubidas().then(() => renderList('habilidades')).catch(() => {});
    }});
}
// Pisa la configuración de la habilidad con la versión de la biblioteca; conserva lo del personaje (Job, imagen…).
function actualizarHabDesdeBib(it, e){
  const guardar = {id: it.id, job: it.job, jobCosto: it.jobCosto, origen: it.origen, imagen: it.imagen, habClaseId: it.habClaseId, habClase: it.habClase};
  Plantillas.HAB.forEach(k => delete it[k]);
  const {para, clase, id, ...d} = structuredClone(e.datos);
  Object.assign(it, d, guardar, {costo: d.costo || '', nitrosCosto: d.nitrosCosto ?? IT2.nitrosHabilidad, automatizada: d.automatizada !== false,
    duelo: d.duelo || null, bibOrigen: {tipo: 'skills', id: e.id, version: e.version || 1}, ...(para === 'creep' ? {para: 'creep'} : {})});
  delete it.bibIgnorada;
}
function abrirVersionNuevaHab(it){
  const e = versionNuevaDeHab(it);
  if(!e) return;
  Biblioteca.avisoVersion({nombre: it.nombre, entrada: e, que: 'La habilidad',
    actualizarTxt: 'reemplaza la configuración de tu habilidad (costo, tirada, Ejecución…) por la nueva; tu Job y tu imagen quedan.',
    alActualizar: () => { actualizarHabDesdeBib(it, e); toast(`${it.nombre} actualizada a la versión ${fmt(e.version || 1)}`); renderList('habilidades'); refresh(); },
    alDejar: () => { it.bibIgnorada = e.id + ':' + (e.version || 1); renderList('habilidades'); refresh(); }});
}
/* ⬆ Nivel 2 de una habilidad de clase (P463, dueño 2026-12-12): cuesta lo mismo que comprarla (1 de Job si es de tu clase o desbloqueada, 2 si es
   de otra). No hay requisito que bloquee: de referencia, desde el nivel 3 del personaje (avisa, no prohíbe). La copia toma la versión de nivel 2 de su
   clase (FichaGuardado.habEnNivel). Volver a nivel 1 devuelve el Job que costó subirla (salida a mano). */
const puedeNivel2 = h => typeof FichaGuardado !== 'undefined' && FichaGuardado.tieneNivel2 && FichaGuardado.tieneNivel2(h);
async function subirNivelHab(it){
  if(!it || !puedeNivel2(it)) return;
  const costo = typeof ClasesPj !== 'undefined' ? ClasesPj.jobHab(S.meta, it).costo : 1;
  const nueva = FichaGuardado.habEnNivel(it, 2, costo);
  if(!nueva) return;
  const resto = jobBudget().resto - costo;
  const avisos = [num(S.meta.nivel) < 3 ? `De referencia, el nivel 2 de una habilidad es desde el nivel 3 del personaje (estás en el ${fmt(num(S.meta.nivel) || 1)}).` : '',
    resto < 0 ? `Te faltan ${fmt(-resto)} de Job: quedarías debiendo.` : ''].filter(Boolean);
  const txt = `Nivel 1: ${it.detalle || ''}\n\nNivel 2: ${nueva.detalle || ''}\n\nCuesta ${fmt(costo)} de Job (te quedarían ${fmt(resto)}).` + (avisos.length ? '\n\n⚠ ' + avisos.join('\n⚠ ') : '');
  if(!(await Confirmar.preguntar(txt, {titulo: `Subir ${it.nombre} a nivel 2`, icono: '⬆', si: `Subir (${fmt(costo)} de Job)`}))) return;
  const i = S.habilidades.indexOf(it);
  if(i < 0) return;
  S.habilidades[i] = nueva;
  if(typeof InvCalculo !== 'undefined' && InvCalculo.plantillaAlDia) InvCalculo.plantillaAlDia(S, nueva, it);   // 🐾 la tarjeta de su invocación, con los números nuevos
  renderList('habilidades'); refresh();
  toast(`⬆ ${it.nombre} subió a nivel 2 (${fmt(costo)} de Job)`);
}
async function bajarNivelHab(it){
  if(!it || num(it.nivel) < 2) return;
  const nueva = FichaGuardado.habEnNivel(it, 1);
  if(!nueva) return;
  if(!(await Confirmar.preguntar(`${it.nombre} vuelve a nivel 1 y se te devuelven los ${fmt(num(it.jobNivel2))} de Job que costó subirla.`, {titulo: 'Volver a nivel 1', icono: '⬇', si: 'Volver a nivel 1'}))) return;
  const i = S.habilidades.indexOf(it);
  if(i < 0) return;
  S.habilidades[i] = nueva;
  if(typeof InvCalculo !== 'undefined' && InvCalculo.plantillaAlDia) InvCalculo.plantillaAlDia(S, nueva, it);
  renderList('habilidades'); refresh();
  toast(`⬇ ${it.nombre} volvió a nivel 1`);
}
// '_custom' es un id de pseudo-clase (no está en CLASES_SKILLS) para el pool SKILLS_CUSTOM (2026-09-29, pedido del
// dueño): mismo menú y mismo mecanismo de "Agregar" que una clase real, pero cuesta 2 de Job (HAB_JOB_CUSTOM, lo
// mismo que armar una habilidad custom de cero) en vez de 1 — es una skill sin auditar del todo por la mesa, no
// una ya cerrada de una clase.
let habClaseVista;
/* 🧑 Paso 4 del diseño de clases (2026-11-30): «+ Habilidad» dice lo que cuesta cada clase según la del personaje (comun/clases-personaje.js):
   la tuya ★ y las desbloqueadas 🔓 a 1, las demás (y Misceláneas) a 2; sin clase elegida, todo a 1 con el aviso. Adentro de una clase ajena,
   el botón para desbloquearla (abre la ventanita de la cabecera, js/15-clases.js). */
// «Te quedan 2.» / «Debés 4 de Job.» (en rojo).
function jobRestoTxt(){ const r = jobBudget().resto; return r < 0 ? `<b style="color:var(--danger)">Debés ${fmt(-r)} de Job.</b>` : `Te quedan ${fmt(r)}.`; }
const habClaseCosto = c => typeof ClasesPj === 'undefined' ? HAB_JOB_CLASE : ClasesPj.jobHab(S.meta, {habClase: c.id, job: true}).costo;
function habClaseMenuTxt(){
  const resto = jobRestoTxt();
  if(typeof ClasesPj === 'undefined') return `Cualquier habilidad de clase cuesta 1 de Job. ${resto}`;
  const pri = ClasesPj.principal(S.meta), ex = ClasesPj.extras(S.meta).map(ClasesPj.nombre);
  if(!pri) return `Todavía no elegiste tu clase principal (arriba, en la cabecera): mientras, cada habilidad de clase cuesta <b>2 de Job</b>; al elegirla, las de tu clase pasan a costar 1. ${resto}`;
  return `Las de tu clase (<b class="clase-pri-txt">${esc(ClasesPj.nombrePrincipal(S.meta))}</b>)${ex.length ? ` y las de las clases que desbloqueaste (<b class="clase-desb-txt">${ex.map(esc).join(', ')}</b>)` : ''} cuestan <b>1 de Job</b>; las de otra clase, <b>2</b>. ${resto}`;
}
function habClaseBoton(c){
  const n = habsDelPool(c.id).length, cant = n ? n + ' cargada' + (n === 1 ? '' : 's') : 'sin cargar';
  const costo = habClaseCosto(c), pri = typeof ClasesPj !== 'undefined' && ClasesPj.principal(S.meta) === c.id;
  const desb = !pri && typeof ClasesPj !== 'undefined' && ClasesPj.extras(S.meta).includes(c.id);
  const marca = pri ? ' ★' : desb ? ' 🔓' : '', que = pri ? ' · tu clase' : desb ? ' · desbloqueada' : '';
  // (dueño, 2026-12-01: «un dorado para la principal y un verde para las desbloqueadas»)
  return `<button type="button" class="opcion-btn${pri ? ' clase-pri' : desb ? ' clase-desb' : ''}" data-habclase-clase="${c.id}" ${n ? '' : 'disabled'}>${esc(c.nombre)}${marca}<br><small>${cant}${que} · ${costo} de Job</small></button>`;
}
/* (dueño, 2026-12-01: «que siempre se muestre primero tu principal, seguida de las desbloqueadas»): la principal, las desbloqueadas (en el orden en que
   se desbloquearon) y después las demás, como venían. */
function habClasesOrdenadas(){
  if(typeof ClasesPj === 'undefined') return CLASES_SKILLS;
  const pri = ClasesPj.principal(S.meta), ex = ClasesPj.extras(S.meta);
  const lugar = c => c.id === pri ? 0 : ex.includes(c.id) ? 1 + ex.indexOf(c.id) : 1000;
  return CLASES_SKILLS.map((c, i) => ({c, i})).sort((a, b) => (lugar(a.c) - lugar(b.c)) || (a.i - b.i)).map(x => x.c);
}
/* 🔍 Buscar en «+ Habilidad» (dueño, 2026-12-01: «un buscador de texto: escribir "defensa" o "nitros" y que aparezcan las que lo tienen»): busca en
   todas las clases (primero la tuya y las desbloqueadas), el Pool custom y las de creep, por nombre, descripción, detalle y etiquetas, sin importar
   tildes ni mayúsculas. Con la caja vacía, el menú de siempre. Cada resultado dice de qué clase es (dorado / verde / gris), cuánto Job cuesta y
   tiene su «Agregar». */
let habBuscarTxt = '';
// Palabras que el juego escribe de otra forma (nitros = No2, vida = HP…): cualquiera de las dos encuentra.
const HAB_BUSCAR_SINONIMOS = {nitros: ['no2'], nitro: ['no2'], no2: ['nitro'], vida: ['hp'], hp: ['vida'], defensa: ['def.', 'def '], curar: ['cura'], sp: ['especial']};
const habNorm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// La descripción, corta (unas 200 letras) y alrededor de lo que se buscó; la entera, en «📋 Detalle».
function habBuscarCorto(t, palabras){
  t = String(t || ''); if(t.length <= 220) return t;
  const n = habNorm(t), i = Math.max(0, ...palabras.map(w => n.indexOf(w)).filter(x => x >= 0).slice(0, 1));
  const desde = i > 120 ? i - 80 : 0;
  return (desde ? '…' : '') + t.slice(desde, desde + 220).trim() + '…';
}
function habBuscarDibujar(){
  const res = $('#hab-buscar-res'), resto = $('#hab-menu-resto');
  if(!res || !resto) return;
  const q = habNorm(habBuscarTxt).trim();
  resto.hidden = !!q;
  if(!q){ res.innerHTML = ''; return; }
  const palabras = q.split(/\s+/).filter(Boolean);
  const pri = typeof ClasesPj !== 'undefined' ? ClasesPj.principal(S.meta) : '', ex = typeof ClasesPj !== 'undefined' ? ClasesPj.extras(S.meta) : [];
  const pools = [...habClasesOrdenadas().map(c => ({id: c.id, nombre: c.nombre, costo: habClaseCosto(c), tono: c.id === pri ? 'pri' : ex.includes(c.id) ? 'desb' : ''})),
    {id: '_custom', nombre: '🧩 Pool custom', costo: HAB_JOB_CUSTOM, tono: ''}, {id: '_creep', nombre: '🐾 De creep', costo: HAB_JOB_CUSTOM, tono: ''}];
  const corto = h => typeof ItemCorto !== 'undefined' && ItemCorto.descripcion ? ItemCorto.descripcion(h) : h.detalle;
  const hallados = [];
  pools.forEach((pl, orden) => habsDelPool(pl.id).forEach(h => {
    const nom = habNorm(h.nombre), todo = [nom, habNorm(corto(h)), habNorm(h.detalle), habNorm((h.etiquetas || []).join(' '))].join(' ')
      .replace(/(cuesta|cuestan|cobra|paga)[^.]*(\.|$)/g, ' ').replace(/\d+\s*no2\s*\+\s*\d+\s*sp/g, ' ').replace(/\bsp \d+\.\s*no2 \d+\./g, ' ');   // (sin lo que cuesta: casi todas dicen «… y 1 No2» y «nitros» las traía a todas)
    const esta = (txt, w) => txt.includes(w) || (HAB_BUSCAR_SINONIMOS[w] || []).some(s => txt.includes(s));
    if(!palabras.every(w => esta(todo, w))) return;
    hallados.push({h, pl, orden, enNombre: palabras.every(w => esta(nom, w))});
  }));
  hallados.sort((a, b) => (b.enNombre - a.enNombre) || (a.orden - b.orden));
  const marcar = t => { let html = esc(t); palabras.flatMap(w => [w, ...(HAB_BUSCAR_SINONIMOS[w] || []).map(s => s.trim()).filter(s => !w.includes(s.replace(/\W/g, '')))]).forEach(w => { const re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split('').map(c => c.replace(/[aeiou]/, v => `[${v}${{a: 'á', e: 'é', i: 'í', o: 'ó', u: 'úü'}[v]}]`)).join('') + ')', 'gi'); html = html.replace(re, '<mark>$1</mark>'); }); return html; };
  const MAX = 40;
  res.innerHTML = `<div class="hint" style="margin:8px 0">${hallados.length ? `${fmt(hallados.length)} habilidad${hallados.length === 1 ? '' : 'es'} con «${esc(habBuscarTxt.trim())}»${hallados.length > MAX ? ` (se ven las primeras ${MAX}: escribí algo más para achicar)` : ''}. ${jobRestoTxt()}` : `Ninguna habilidad con «${esc(habBuscarTxt.trim())}».`}</div>
    <div class="habs-grid" style="grid-template-columns:1fr">${hallados.slice(0, MAX).map(({h, pl}) => {
      const ya = S.habilidades.some(x => claveHabClase(x) === h.id);
      const costoTxt = costoHabilidadTxt({...h, automatizada: h.automatizada !== false});
      return `<div class="habs-grid-item">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b>${marcar(h.nombre)}</b>
          <span class="hab-buscar-clase${pl.tono ? ' ' + pl.tono : ''}">${esc(pl.nombre)}${pl.tono === 'pri' ? ' ★' : pl.tono === 'desb' ? ' 🔓' : ''} · ${fmt(pl.costo)} de Job</span></div>
        <button type="button" class="mini agregar" data-habclase-agregar="${pl.id}:${h.id}" ${ya ? 'disabled' : ''}>${ya ? 'Ya la tenés' : 'Agregar'}</button></div>
        ${costoTxt ? `<div class="habs-grid-costo">${esc(costoTxt)}</div>` : ''}
        <div class="hint" style="margin-top:4px">${marcar(habBuscarCorto(corto(h) || '', palabras))}</div>
        ${typeof ItemCorto !== 'undefined' && ItemCorto.detalleHtml ? ItemCorto.detalleHtml(h, {plegable: true}) : ''}
      </div>`;
    }).join('')}</div>`;
}
function habClaseAdentroTxt(clase){
  const costo = habClaseCosto(clase), resto = ' ' + jobRestoTxt();
  if(typeof ClasesPj === 'undefined') return `Cada una cuesta <b>${costo} de Job</b>.${resto}`;
  const m = ClasesPj.jobHab(S.meta, {habClase: clase.id, job: true}).motivo, n = esc(clase.nombre);
  if(m === 'tuya') return `Es tu clase: cada una cuesta <b>1 de Job</b>.${resto}`;
  if(m === 'desbloqueada') return `Desbloqueaste ${n}: cada una cuesta <b>1 de Job</b>.${resto}`;
  if(m === 'sin-clase') return `Cada una cuesta <b>2 de Job</b> mientras no elijas tu clase principal (arriba, en la cabecera).${resto}`;
  if(m === 'miscelaneas') return `Misceláneas no es de ninguna clase: cada una cuesta <b>2 de Job</b>.${resto}`;
  return `${n} no es tu clase: cada una cuesta <b>2 de Job</b>.${resto}<br>Si vas a usar varias, podés <b>desbloquear ${n}</b> (su piedra: ${ClasesPj.costoPiedra(S.meta)} de Job, se acuerda con el GM) y desde ahí las que compres te cuestan 1 (las que ya tenés no se abaratan).
    <button type="button" class="mini" data-clase-desb="${esc(clase.id)}" style="margin-left:6px">🔓 Desbloquear ${n}</button>`;
}
function abrirHabClase(claseId, yaLeido){
  // Lo subido se relee cada vez que se abre (y se redibuja al llegar): lo que subió otro aparece sin recargar.
  habClaseVista = claseId;
  if(!yaLeido) cargarSkillsSubidas().then(() => { if(!$('#scrim-hab-clase').classList.contains('open') || habClaseVista !== claseId) return;
    if(!claseId && $('#hab-buscar')){ habBuscarDibujar(); return; }   // (el buscador no se redibuja: se perdían letras al escribir)
    abrirHabClase(claseId, true); }).catch(() => {});
  const deCreep = claseId === '_creep';
  const esCustomPool = claseId === '_custom' || deCreep;
  const clase = esCustomPool ? null : CLASES_SKILLS.find(c => c.id === claseId);
  $('#scrim-hab-clase').classList.add('open');
  if(claseId !== '_custom'){ poolFiltroFuncion = ''; poolFiltroTipoDano = ''; }   // filtros del pool: se resetean al salir de él
  if(!clase && !esCustomPool){
    $('#hab-clase-titulo').textContent = 'Nueva habilidad';
    const pool = habsDelPool('_custom');
    const deCreep = habsDelPool('_creep');
    $('#hab-clase-body').innerHTML = `
      <input type="search" id="hab-buscar" class="hab-buscar" placeholder="🔍 Buscar en todas: escribí, por ejemplo, defensa, nitros, veneno, curar…" value="${esc(habBuscarTxt)}" autocomplete="off">
      <div id="hab-buscar-res"></div>
      <div id="hab-menu-resto">
      <div class="hint" style="margin-bottom:10px">Habilidad de clase = elegís una ya armada y queda cargada con toda su configuración. Custom = la armás vos paso a paso.</div>
      <div class="opcion-fila" style="margin-bottom:14px">
        <button type="button" class="opcion-btn" data-habclase-custom="1">Habilidad custom<br><small>2 de Job</small></button>
        <button type="button" class="opcion-btn" data-habclase-clase="_custom" ${pool.length ? '' : 'disabled'}>🧩 Pool custom<br><small>${pool.length ? pool.length + ' cargada' + (pool.length === 1 ? '' : 's') + ' · 2 de Job' : 'sin cargar'}</small></button>
        <button type="button" class="opcion-btn" data-habclase-clase="_creep" ${deCreep.length ? '' : 'disabled'} title="Habilidades pensadas para creeps: pagan con cooldown, no con SP">🐾 De creep<br><small>${deCreep.length ? deCreep.length + ' · 2 de Job · usan cooldown' : 'ninguna subida'}</small></button>
      </div>
      <div class="cat-grouphead" style="margin-top:0"><span>Habilidad de clase</span></div>
      <div class="hint" style="margin:6px 0">${habClaseMenuTxt()}</div>
      <div class="opcion-fila">${habClasesOrdenadas().map(c => habClaseBoton(c)).join('')}</div>
      </div>`;
    const caja = $('#hab-buscar');
    caja.oninput = () => { habBuscarTxt = caja.value; habBuscarDibujar(); };
    habBuscarDibujar();
    setTimeout(() => { caja.focus(); const n = caja.value.length; try{ caja.setSelectionRange(n, n); }catch(e){} }, 30);   // (al redibujarse, el cursor sigue al final)
    return;
  }
  const listaCompleta = habsDelPool(claseId);
  const glo = t => typeof Glosario !== 'undefined' ? Glosario.marcar(t || '') : esc(t || '');   // los términos con su globo (dueño, 2026-10-12)
  const lista = claseId === '_custom' ? listaCompleta.filter(h => (!poolFiltroFuncion || (h.etiquetas || []).includes(poolFiltroFuncion)) && (!poolFiltroTipoDano || (h.etiquetas || []).includes(poolFiltroTipoDano))) : listaCompleta;
  const costo = esCustomPool ? HAB_JOB_CUSTOM : HAB_JOB_CLASE;
  $('#hab-clase-titulo').textContent = deCreep ? '🐾 Habilidades de creep' : esCustomPool ? '🧩 Pool custom' : `Habilidades de ${clase.nombre}`;
  $('#hab-clase-body').innerHTML = `
    <button type="button" class="btn ghost" data-habclase-volver="1" style="margin-bottom:10px">← Volver</button>
    ${deCreep ? `<div class="hint" style="margin-bottom:8px;color:#e0a040"><b>🐾 Creep · cooldown</b> — estas habilidades se armaron para creeps: pagan con <b>cooldown</b>, no con SP. En tu ficha no hay cooldown: si agregás una, ponele un costo en SP (✎ Editar).</div>` : ''}
    <div class="hint" style="margin-bottom:8px">${clase ? habClaseAdentroTxt(clase) : `Cada una cuesta <b>${costo} de Job</b>${claseId === '_custom' ? ' — pool abierto de cualquiera, sin auditar del todo por la mesa' : ''}. ${jobRestoTxt()}`}</div>
    ${claseId === '_custom' ? `<div class="opcion-fila" style="margin-bottom:10px">
      <select id="pool-filtro-funcion" style="flex:1;min-width:140px">${'<option value="">Cualquier función</option>'}${FUNCION_TAGS.map(t => `<option value="${esc(t)}"${poolFiltroFuncion === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
      <select id="pool-filtro-tipodano" style="flex:1;min-width:140px">${'<option value="">Cualquier tipo de daño</option>'}${TIPODANO_TAGS.map(t => `<option value="${esc(t)}"${poolFiltroTipoDano === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
    </div>` : ''}
    <div class="habs-grid" style="grid-template-columns:1fr">${lista.map(h => {
      const ya = S.habilidades.some(x => claveHabClase(x) === h.id);
      const costoTxt = costoHabilidadTxt({...h, automatizada: h.automatizada !== false});
      return `<div class="habs-grid-item">
        <div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(h.nombre)}</b>
        <button type="button" class="mini agregar" data-habclase-agregar="${esCustomPool ? claseId : clase.id}:${h.id}" ${ya ? 'disabled' : ''}>${ya ? 'Ya la tenés' : 'Agregar'}</button></div>
        ${h._bib && h._bib.subida ? `<div class="hint" style="margin-top:2px">${h._bib.auditado ? '' : '<b style="color:#e0a040" title="La subió alguien del grupo y todavía no la revisó el dueño. Se puede usar igual.">🔶 sin auditar</b> · '}${h._bib.version > 1 ? `v${fmt(h._bib.version)} · ` : ''}subida por ${esc(h._bib.autor || 'alguien')}</div>` : ''}
        ${costoTxt ? `<div class="habs-grid-costo">${esc(costoTxt)}</div>` : ''}
        ${(h.etiquetas || []).length ? `<div class="hint" style="margin-top:2px">${h.etiquetas.map(esc).join(' · ')}</div>` : ''}
        <div class="hint" style="margin-top:4px">${glo(typeof ItemCorto !== 'undefined' && ItemCorto.descripcion ? ItemCorto.descripcion(h) : h.detalle)}</div>
        ${typeof ItemCorto !== 'undefined' && ItemCorto.detalleHtml ? ItemCorto.detalleHtml(h, {plegable: true})
          : ''}
      </div>`;
    }).join('') || `<div class="hint">${esCustomPool && listaCompleta.length ? 'Ninguna con ese filtro.' : 'Todavía no hay ninguna acá.'}</div>`}</div>`;
  if(claseId === '_custom'){
    $('#pool-filtro-funcion').onchange = e => { poolFiltroFuncion = e.target.value; abrirHabClase('_custom', true); };
    $('#pool-filtro-tipodano').onchange = e => { poolFiltroTipoDano = e.target.value; abrirHabClase('_custom', true); };
  }
}
// La habilidad `habId` del pool `claseId`, lista para el personaje (la usan «+ Habilidad → De clase» y el asistente de personaje nuevo).
function habDeClase(claseId, habId){
  const deCreep = claseId === '_creep';
  const esCustomPool = claseId === '_custom' || deCreep;
  const clase = esCustomPool ? null : CLASES_SKILLS.find(c => c.id === claseId);
  const base = habsDelPool(claseId).find(h => h.id === habId);
  if(!base) return null;
  const job = esCustomPool ? HAB_JOB_CUSTOM : HAB_JOB_CLASE;
  // Se copia todo lo que trae la skill (costo, tirada, estado al ejecutar, la Ejecución completa…), y de dónde salió
  // (`bibOrigen`) para el aviso de versión nueva. Una subida sin Ejecución queda sin (null): si no, `dueloDe` caería en
  // la Ejecución de la de fábrica con el mismo id.
  const {_bib, para, clase: _clase, ...copia} = structuredClone(base);
  return {
    ...copia,
    id: uid(), costo: base.costo || '', nitrosCosto: base.nitrosCosto ?? IT2.nitrosHabilidad,
    automatizada: base.automatizada !== false, job: true, jobCosto: job, origen: '', imagen: '',
    habClaseId: base.id, habClase: deCreep ? 'De creep' : esCustomPool ? 'Pool custom' : clase.nombre,
    ...(para === 'creep' ? {para: 'creep'} : {}),   // queda la marca 🐾 a la vista en la ficha
    ...(_bib ? {bibOrigen: {tipo: 'skills', id: _bib.id, version: _bib.version}} : {}),
    ...(_bib && _bib.subida ? {duelo: copia.duelo || null} : {}),
    ...(base.id === 'miscelaneas-excavar' ? {excavarPiezas: {golpe: true, temblor: true}} : {}),   // 🧩 (la ficha pregunta cuáles; el asistente, las dos)
  };
}
/* 🧩 Excavar a elección (dueño, 2026-12-15: «quiero que excavar de los jugadores también se pueda elegir de forma modular»; «excavar solo 2 de Job,
   cada pieza +1»; 2026-12-15, después: «que venga con uno de los dos incluido, y para comprar el segundo gastás un punto»): con el golpe al salir
   o con el temblor (2 de Job), o con los dos (3). → {golpe, temblor} o null (canceló). */
function elegirPiezasExcavar(nombre){
  return Confirmar.elegir(`¿Con qué piezas querés ${nombre}? Lo que no elijas no se ofrece al usarla.`, {titulo: nombre, icono: '🧩', opciones: [
    {valor: {golpe: true, temblor: false}, texto: '🕳 Con el golpe al salir · 2 de Job', detalle: 'al salir apuñalando: +2 PdG, sin Parry ni bloqueo; deja Rengo'},
    {valor: {golpe: false, temblor: true}, texto: '🕳 Con el temblor · 2 de Job', detalle: 'desde abajo: Sentado a los pegados; con 1 a 4 en un d10 salís'},
    {valor: {golpe: true, temblor: true}, texto: '🕳 Con el golpe y el temblor · 3 de Job', detalle: 'las dos piezas: la segunda cuesta 1 punto más'}]});
}
async function agregarHabClase(claseId, habId){
  const deCreep = claseId === '_creep';
  const esCustomPool = claseId === '_custom' || deCreep;
  const base = habsDelPool(claseId).find(h => h.id === habId);
  if(!base) return;
  if(S.habilidades.some(x => claveHabClase(x) === base.id)){ toast(`${base.nombre} ya está en tu pool`); return; }
  const nueva = habDeClase(claseId, habId);
  if(nueva.habClaseId === 'miscelaneas-excavar'){
    const pz = await elegirPiezasExcavar(nueva.nombre);
    if(!pz) return;
    nueva.excavarPiezas = pz;
    Combatiente.excavarConPiezas(nueva);
  }
  if(typeof ClasesPj !== 'undefined') ClasesPj.congelar(S.meta, [nueva]);   // 💎 queda con lo que costó al comprarla (2026-12-02)
  S.habilidades.push(nueva);
  const criatura = nueva.invocaPlantilla ? InvCalculo.plantillaDeHab(S, nueva) : null;   // 🐾 la tarjeta de la criatura del Summoner, ya armada
  if(criatura) renderInvocaciones();
  const job = jobCostoDe(nueva);   // 💼 según la clase del personaje (comun/clases-personaje.js)
  $('#scrim-hab-clase').classList.remove('open');
  renderList('habilidades');
  refresh();
  toast(deCreep ? `🐾 ${base.nombre} agregada (${job} de Job) — es de creep: ponele un costo en SP` : `${base.nombre} agregada (${job} de Job)`);
  if(typeof piedraOfrecer === 'function') piedraOfrecer(nueva);   // 🔓 la segunda de una clase ajena: el cartel de la piedra (js/15)
}
$('#hab-clase-x').onclick = () => $('#scrim-hab-clase').classList.remove('open');
$('#scrim-hab-clase').addEventListener('mousedown', e => { if(e.target.id === 'scrim-hab-clase') $('#scrim-hab-clase').classList.remove('open'); });
$('#hab-clase-body').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.habclaseCustom){ $('#scrim-hab-clase').classList.remove('open'); openEditor('habilidades', null); return; }
  if(b.dataset.habclaseClase){ abrirHabClase(b.dataset.habclaseClase); return; }
  if(b.dataset.habclaseVolver){ abrirHabClase(); return; }
  if(b.dataset.habclaseAgregar){ const [c, h] = b.dataset.habclaseAgregar.split(':'); agregarHabClase(c, h); }
});

/* ---------- + Pasiva: catálogo (base del código + aprobadas en Firebase) o custom ----------
   Una pasiva se compra varias veces (`compras`): sus efectos y su costo en Job se
   multiplican. Tope por pasiva: mitad del nivel, redondeada hacia abajo (mínimo 1).
   Efectos automatizados: mods (bonos a stats) y regenHp (Mantenimiento).
   Las creadas de cero se pueden mandar como propuesta con "📚 Proponer". */
const pasivaCompras = FichaCalculo.pasivaCompras;   // comun/ficha-calculo.js
const PASIVA_TOPE = () => Math.max(1, Math.floor(Math.max(1, num(S.meta.nivel) || 1) / 2));
const claveDePasiva = d => d.poolId || ('p-' + normClase(d.nombre));

/* Subida unificada (paso 4 de docs/plan-subida-unificada.md): una pasiva agregada desde la biblioteca guarda de dónde
   salió (`bibOrigen`); ⬆ Subir pregunta si es una corrección o una nueva, y si el original se corrige la fila muestra
   🔔 (cartel compartido `Biblioteca.avisoVersion`). */
let pasivasSubidas = [];
function cargarPasivasSubidas(){
  if(typeof Biblioteca === 'undefined' || !Biblioteca.lista) return Promise.resolve();
  return Biblioteca.lista('pasivas').then(l => { pasivasSubidas = l; renderList('pasivas'); }).catch(() => {});
}
// Las pasivas de fábrica que se agregaron antes de esto no tienen `bibOrigen`: salen de la de fábrica (poolId), versión 1.
function origenDePasiva(p){
  if(p.bibOrigen && p.bibOrigen.id) return p.bibOrigen;
  if(p.poolId && typeof PASIVAS_BASE !== 'undefined' && PASIVAS_BASE.some(b => b.poolId === p.poolId)) return {tipo: 'pasivas', id: 'base-' + p.poolId, version: 1};
  return null;
}
const versionNuevaDePasiva = p => typeof Biblioteca !== 'undefined' && Biblioteca.versionNueva ? Biblioteca.versionNueva(pasivasSubidas, origenDePasiva(p), p.bibIgnorada) : null;
function abrirVersionNuevaPasiva(p){
  const e = versionNuevaDePasiva(p);
  if(!e) return;
  Biblioteca.avisoVersion({nombre: p.nombre, entrada: e, que: 'La pasiva',
    actualizarTxt: 'cambia su nombre, descripción, costo en Job y bonos por los nuevos; las veces que la compraste quedan.',
    alActualizar: () => {
      const d = e.datos;
      Object.assign(p, {nombre: d.nombre || p.nombre, detalle: d.detalle || '', reglas: d.reglas || '', jobCosto: Math.max(0, jobCostoPasiva(d.jobCosto)),
        mods: (d.mods || []).map(m => ({...m})), regenHp: num(d.regenHp) || 0, bibOrigen: {tipo: 'pasivas', id: e.id, version: e.version || 1}});
      delete p.bibIgnorada;
      toast(`${p.nombre} actualizada a la versión ${fmt(e.version || 1)}`);
      renderList('pasivas'); refresh();
    },
    alDejar: () => { p.bibIgnorada = e.id + ':' + (e.version || 1); renderList('pasivas'); refresh(); }});
}

/* 🧑 Paso 5 del diseño de clases (2026-11-30): «+ Pasiva» abre con los botoncitos del rol marcados según la clase principal y las desbloqueadas
   (+ 🌐 Cualquiera), y después recuerda lo último que marcaste en ese personaje (en esta compu: localStorage, por personaje). Si cambia la clase,
   vuelve a abrir con la clase nueva. Las pasivas no cuestan según la clase: el rol solo filtra. */
function filtroPasivasDelPersonaje(){
  const clases = typeof ClasesPj !== 'undefined' ? [ClasesPj.principal(S.meta), ...ClasesPj.extras(S.meta)].filter(Boolean) : [];
  const roles = clases.map(c => FiltroPasivas.rolDeClase(c)).filter(Boolean);
  const fp = FiltroPasivas.paraBiblioteca(roles);
  const firma = clases.join(',');
  const clave = `pasivasFiltro-${typeof FB_CAMPANA !== 'undefined' ? FB_CAMPANA : ''}-${(typeof fichaVivo !== 'undefined' && fichaVivo && fichaVivo.id) || 'local'}`;
  let guardado = null;
  try{ guardado = JSON.parse(localStorage.getItem(clave) || 'null'); }catch(e){}
  if(!guardado || guardado.firma !== firma) guardado = null;   // cambió la clase: vuelve a la de ahora
  return {...fp,
    inicial: () => guardado ? {filtros: new Set(guardado.filtros || []), cualquiera: guardado.cualquiera !== false} : fp.inicial(),
    clic: (el, st) => {
      const r = fp.clic(el, st);
      if(r) try{ localStorage.setItem(clave, JSON.stringify({firma, filtros: [...st.filtros], cualquiera: st.cualquiera})); }catch(e){}
      return r;
    }};
}
function abrirPasivaNueva(){
  cargarPasivasSubidas();
  Biblioteca.abrir({
    tipo: 'pasivas', titulo: 'Pasiva nueva',
    base: PASIVAS_BASE,
    textoCrearDeCero: '+ Crear de cero',
    alCrearDeCero: () => openEditor('pasivas', null),
    alElegir: agregarPasivaDeCatalogo,
    casilla: {texto: '🧬 Es racial: la pasiva que elija de la lista no gasta Job'},   // (dueño, 2026-12-22: para cualquiera)
    // 🏷 Filtros por Rol, Estilo y Función (comun/pasivas.js). Abre con su clase y las desbloqueadas marcadas y después recuerda lo último (paso 5).
    ...(typeof FiltroPasivas !== 'undefined' ? {filtro: filtroPasivasDelPersonaje()} : {}),
    subtitulo: e => { const ya = pasivaYaComprada(e.datos, e); return ya && e.datos.unaCompra ? (e.datos.elemTipo ? ` · ya la tenés (${ya.nombre}): elegila para cambiar los elementos` : ' · ya la tenés (una sola compra)') : ya ? ` · ya la tenés ×${pasivaCompras(ya)}: la próxima copia cuesta ${fmt(FichaLupa.jobCostoProxima(ya))} Job` : ` · ${fmt(jobCostoPasiva(e.datos.jobCosto))} Job${e.datos.elemTipo && num(e.datos.jobCosto) ? ' por elemento' : ''}`; },
  });
}

// Una pasiva del catálogo, lista para el personaje (la usan «+ Pasiva» y el asistente de personaje nuevo).
// El costo en Job de una pasiva: 0 vale (la racial, 2026-10-28); sin dato, 1. (Otro nombre que jobCostoDe de js/05: con el mismo, este archivo no cargaba.)
const jobCostoPasiva = v => (v === 0 || v === '0') ? 0 : (num(v) || 1);
function pasivaDeCatalogo(datos, meta){
  const clave = datos.poolId || (meta && String(meta.reemplaza || '').startsWith('base-') ? meta.reemplaza.slice(5) : claveDePasiva(datos));
  return {
    ...structuredClone(datos), id: uid(), poolId: clave, compras: 1,
    mods: (datos.mods || []).map(m => ({...m})), regenHp: num(datos.regenHp) || 0,
    job: true, jobCosto: Math.max(0, jobCostoPasiva(datos.jobCosto)), origen: '', imagen: '',
    ...(meta && meta.id ? {bibOrigen: {tipo: 'pasivas', id: meta.id, version: meta.version || 1}} : {}),
  };
}
// Las pasivas del catálogo (de fábrica, con sus correcciones, y lo subido), como {datos, meta}.
function pasivasDelCatalogo(){
  const subidas = (typeof pasivasSubidas !== 'undefined' ? pasivasSubidas : []) || [];
  const base = (typeof PASIVAS_BASE !== 'undefined' ? PASIVAS_BASE : []).map(p => {
    const corr = subidas.find(e => e.reemplaza === 'base-' + p.poolId);
    return corr ? {datos: corr.datos, meta: corr} : {datos: p, meta: null};
  });
  return base.concat(subidas.filter(e => !e.reemplaza && e.datos && !e.datos.baja).map(e => ({datos: e.datos, meta: e})));
}
// ¿Ya tiene esa pasiva (la misma clave que suma compras)? → la suya o null. (Para mostrar cuánto cuesta la próxima copia en el catálogo.)
function pasivaYaComprada(datos, meta){
  if(!datos) return null;
  const clave = datos.poolId || (meta && String(meta.reemplaza || '').startsWith('base-') ? meta.reemplaza.slice(5) : claveDePasiva(datos));
  return S.pasivas.find(p => (p.poolId || claveDePasiva(p)) === clave) || null;
}
const marcarRacial = (p, racial) => { if(racial){ p.job = false; p.origen = 'Racial'; } else if(p.origen === 'Racial'){ p.job = true; p.origen = ''; } return p; };   // 🧬 (2026-12-22)
// 🧪 Débil / Resistente / Inmune a un elemento: se eligen los elementos y si es racial; si ya la tiene, se cambian (no es otra compra).
async function agregarPasivaElemental(datos, meta){
  const buscar = () => S.pasivas.find(p => p.poolId === datos.poolId), ya0 = buscar(), hoja = S;
  const r = await PasivaElemental.pedir(datos, {titulo: 'Pasiva', els: ya0 ? ya0.elementos : [], racial: ya0 ? ya0.job === false : !!(meta && meta.casilla)});
  if(!r || S !== hoja) return;
  const armada = PasivaElemental.con(datos, r.els), ya = buscar();
  if(ya) Object.assign(ya, {nombre: armada.nombre, estado: armada.estado, detalle: armada.detalle, elementos: armada.elementos, jobCosto: armada.jobCosto});
  const p = marcarRacial(ya || pasivaDeCatalogo(armada, meta), r.racial);
  if(!ya) S.pasivas.push(p);
  toast(`${p.nombre} ${ya ? 'cambiada' : 'agregada'} (${p.job === false ? 'racial, no gasta Job' : `${fmt(p.jobCosto)} de Job`}) · te quedan ${fmt(jobBudget().resto)}`);
  renderList('pasivas');
  refresh();
}
function agregarPasivaDeCatalogo(datos, meta){
  if(typeof PasivaElemental !== 'undefined' && PasivaElemental.es(datos)){ agregarPasivaElemental(datos, meta); return; }
  // La corrección de una de fábrica se acumula con la de fábrica (misma clave), no como otra pasiva distinta.
  const clave = datos.poolId || (meta && String(meta.reemplaza || '').startsWith('base-') ? meta.reemplaza.slice(5) : claveDePasiva(datos));
  const costo = Math.max(0, jobCostoPasiva(datos.jobCosto));
  const tope = PASIVA_TOPE();
  const ya = S.pasivas.find(p => (p.poolId || claveDePasiva(p)) === clave);
  const racial = !!(meta && meta.casilla), costoTxt = racial ? 'racial, no gasta Job' : `${costo} de Job`;
  if(ya){
    if(datos.unaCompra){ toast(`${ya.nombre}: ya la tenés, se compra una sola vez`); return; }
    if(racial){ toast(`${ya.nombre}: ya la tenés; para hacerla racial, editala en «Cómo se consiguió»`); return; }
    if(pasivaCompras(ya) >= tope){ toast(`${ya.nombre}: ya tenés el máximo de compras (${tope}, la mitad de tu nivel)`); return; }
    const esta = FichaLupa.jobCostoProxima(ya);   // 🔁 cada copia cuesta 1 de Job más que la anterior (P260 (7))
    ya.compras = pasivaCompras(ya) + 1;
    toast(`${ya.nombre} ×${ya.compras} (+${esta} de Job; la próxima, ${FichaLupa.jobCostoProxima(ya)}) · te quedan ${fmt(jobBudget().resto)}`);
  }else if(typeof AfinidadElemental !== 'undefined' && AfinidadElemental.falta(datos)){   // 🔥 Afinidad elemental (P485): primero, el elemento
    AfinidadElemental.pedir().then(el => {
      if(!el) return;
      S.pasivas.push(marcarRacial(pasivaDeCatalogo(AfinidadElemental.con(datos, el), meta), racial));
      toast(`${datos.nombre} (${AfinidadElemental.nombreEl(el)}) agregada (${costoTxt}) · te quedan ${fmt(jobBudget().resto)}`);
      renderList('pasivas');
      refresh();
    });
    return;
  }else{
    S.pasivas.push(marcarRacial(pasivaDeCatalogo(datos, meta), racial));
    toast(`${datos.nombre} agregada (${costoTxt}) · te quedan ${fmt(jobBudget().resto)}`);
  }
  renderList('pasivas');
  refresh();
}

// ⬆ Sube una pasiva a la biblioteca compartida: disponible para todos al instante (el dueño la audita después).
function proponerPasiva(id){
  const p = S.pasivas.find(x => x.id === id);
  if(!p) return;
  const datos = {nombre: p.nombre, detalle: p.detalle || '', ...(String(p.reglas || '').trim() ? {reglas: String(p.reglas)} : {}), jobCosto: Math.max(1, num(p.jobCosto) || 1),
    mods: (p.mods || []).map(m => ({stat: m.stat, val: num(m.val)})), regenHp: num(p.regenHp) || 0, ...(String(p.estado || '').trim() ? {estado: String(p.estado).trim()} : {})};
  const o = origenDePasiva(p);
  Biblioteca.guardar({tipo: 'pasivas', datos, nombre: p.nombre, nivel: datos.jobCosto, base: typeof PASIVAS_BASE !== 'undefined' ? PASIVAS_BASE : [],
    basadoEn: o ? {id: o.id, nombre: p.nombre} : null,
    // 🏷 Se etiqueta con los mismos botoncitos de «+ Pasiva»; arrancan marcadas las que ya tiene o las sugeridas por lo que suma (2026-11-24).
    ...(typeof FiltroPasivas !== 'undefined' ? {grupos: FiltroPasivas.grupos(), gruposEnFila: true, rotulos: FiltroPasivas.ROTULO, etiquetas: FiltroPasivas.paraSubir(p)} : {}),
    alSubir: r => { p.bibOrigen = {tipo: 'pasivas', id: r.id, version: r.version}; delete p.bibIgnorada; refresh(); cargarPasivasSubidas(); }});
}

/* El editor (formulario, paso a paso de habilidades, asistente de ítems) es un componente común: comun/ficha-editor.js (A6b,
   2026-10-02). La ventana es la común paso a paso (comun/paso-a-paso.js); editorFicha (al final de este archivo) lo conecta. */
function openEditor(key, id, equipadoPreset, opciones){ return editorFicha.abrir(key, id, equipadoPreset, opciones); }
// Los pasos y los modos del editor de habilidades viven en comun/ficha-editor.js (A6b): acá, los nombres de siempre.
const PASOS_HAB = FichaEditor.PASOS_HAB;
const MODOS_HAB = FichaEditor.MODOS_HAB;
function modoHab(h){ return FichaBotonera.modoHab(h); }   // la regla común (comun/combatiente.js), vía comun/ficha-botonera.js
const habAutomatizada = h => FichaBotonera.habAutomatizada(h);
function habLegado(h){ return FichaEditor.habLegado(h); }
function pasosHabilidad(draft){ return FichaEditor.pasosHabilidad(draft); }

function habilidadIrAPaso(n){ editorFicha.irAPaso(n); }

// 🪤 La trampa de una habilidad se arma en el editor común (comun/ficha-editor.js, A6b). Los estados que puede dejar, para el editor de las invocaciones:
function trampaEstadosLista(){ return FichaEditor.trampaEstadosLista(); }
// Se ejecuta con la habilidad: coloca la trampa en el mapa (si hay token del personaje en el mapa en juego).
// Habilidad con zona en el mapa (zonaMapa: 'cono'): le avisa al mapa (la ficha corre en su iframe) para que dibuje el área 3 segundos.
function avisarZonaAlMapa(h){ FichaAcciones.avisarZonaAlMapa(S, h, habUi); }   // comun/ficha-acciones.js (paso 3c-5c)
// Trampa consumible: la coloca junto a tu token (comun/ficha-acciones.js, paso 3c-7). Devuelve true si se colocó.
function colocarTrampaDeItem(it){ return FichaAcciones.colocarTrampaDeItem(fichaVivo ? fichaVivo.id : '', it, consumoUi); }
function colocarTrampaDeHab(h){ return FichaAcciones.colocarTrampaDeHab(S, h, habUi); }   // comun/ficha-acciones.js (paso 3c-5c)
function abrirAsistenteItem(key, id, op){ editorFicha.abrirAsistenteItem(key, id, op); }   // el asistente de ítems, desde el editor común

// Daño de un arma con efectos al golpear: recordatorio resaltado en la Mesa
// y, si alguno depende de la suerte, el pop-up para tirarlo.
function efectosAlPegar(arma){
  EfectosGolpe.alPegar({
    arma: arma.nombre,
    efectos: arma.efectosGolpe,
    publicar: linea => {
      registrarEvento(`⚠ ${linea.origen}: ${linea.formula.replace(/\n/g, ' · ')}`);
      if(!fbDb || !fbUsuario || !fbMiembro) return;
      fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: mesaQuien(),
        origen: linea.origen.slice(0, 120), formula: linea.formula.slice(0, 900),
        rolls: linea.rolls.slice(0, 100), mod: 0, total: 0, desde: 'efecto',
        cuando: firebase.firestore.FieldValue.serverTimestamp(),
      }).catch(err => console.error('No se pudieron publicar los efectos en la Mesa:', err));
    },
  });
}

function drawEditor(){ editorFicha.dibujar(); }

function getModVal(draft, statId){ return FichaEditor.getModVal(draft, statId); }   // comun/ficha-editor.js (A6b)
function setModVal(draft, statId, val){ FichaEditor.setModVal(draft, statId, val); }

function slugItemCatalogo(s){ return FichaEditor.slugItemCatalogo(s); }   // comun/ficha-editor.js (A6b)
function itemComoEntradaDeCatalogo(draft){ return FichaEditor.itemComoEntradaDeCatalogo(draft); }

// Lo subido por el grupo, sumado al catálogo de esta ficha (comun/items-subidos.js). Se lee al entrar y después de subir.
let itemsSubidos = [];
function mezclarItemsSubidos(){
  if(!Array.isArray(S.catalogo)) return;
  S.catalogo = ItemsSubidos.mezclar(S.catalogo, itemsSubidos, DEFAULT.catalogo);
  if(document.getElementById('scrim-catalogo') && $('#scrim-catalogo').classList.contains('open')) renderCatalogoModal();
}
function cargarItemsSubidos(){
  return ItemsSubidos.cargar().then(l => { itemsSubidos = l; mezclarItemsSubidos(); });
}

document.addEventListener('keydown', e => { if(e.key==='Escape'){ closeModal(); $('#scrim-reminder').classList.remove('open'); $('#scrim-view').classList.remove('open'); $('#scrim-costox').classList.remove('open'); $('#scrim-chooser').classList.remove('open'); $('#scrim-catalogo').classList.remove('open'); $('#scrim-portrait').classList.remove('open'); $('#scrim-elegir-arma').classList.remove('open'); $('#scrim-revivir').classList.remove('open'); $('#scrim-item-aleatorio').classList.remove('open'); if(presetDestino === 'duelo') cerrarPresetsDuelo(null); else $('#scrim-presets').classList.remove('open'); $('#scrim-tipoitem').classList.remove('open'); $('#scrim-comparar').classList.remove('open'); $('#scrim-slot-lleno').classList.remove('open'); $('#scrim-equipo').classList.remove('open'); $('#scrim-sin-nitros').classList.remove('open'); $('#scrim-todos-estados').classList.remove('open'); document.querySelectorAll('.dock-panel').forEach(p => { p.hidden = true; }); } });
// El editor común (comun/ficha-editor.js, A6b): todo se edita en la ventana común paso a paso. Lo que la ficha hace a su manera va en el ctx.
const editorFicha = FichaEditor.crear(document.body, {
  S: () => S,
  toast: m => toast(m),
  confirmar: (t, o) => Confirmar.preguntar(t, o),
  // Se guardó o se borró algo de esas listas: se redibuja (y el guardado en vivo lo sube solo).
  alCambiar: keys => {
    keys.forEach(k => {
      if(k === 'inventario') renderInventario();
      else if(k === 'catalogo'){ limpiarFiltrosCatalogo(); renderCatalogoModal(); $('#scrim-catalogo').classList.add('open'); }
      else renderList(k);
    });
    refresh();
  },
  elegirTipoItem: actual => elegirTipoItemFicha(actual),
  elegirEstadoItem: () => elegirEstadoItemFicha(),
  elegirEstadoDuelo: () => elegirEstadoDuelo(),
  alSubirCatalogo: () => cargarItemsSubidos(),
});
// `editing` (el borrador abierto) es el del editor común: lo leen y lo tocan los presets y la categoría (js/07).
Object.defineProperty(window, 'editing', {get: () => editorFicha.estado, set: v => { editorFicha.estado = v; }, configurable: true});
function closeModal(){ editorFicha.cerrar(); }


