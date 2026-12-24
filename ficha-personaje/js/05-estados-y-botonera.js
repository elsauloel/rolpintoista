// js/05-estados-y-botonera.js — tramo 5 de 14 del script de ficha.html (paso 5, nivel A: mismo código, en el mismo orden).
/* ---------- Estados alterados: los que entran + "Ver todos" ----------
   La cabecera está fijada: el cuadro de estados no crece. Se muestran los
   chips que entran en ESTADOS_FILAS filas; el resto se esconde y aparece un
   botón "＋N · Ver todos" que abre la lista completa (mismos chips, mismos
   botones). */
const ESTADOS_FILAS = 1;

function ajustarEstados(){
  const el = $('#list-efectos');
  if(!el) return;
  el.querySelector('.ef-mas')?.remove();
  const chips = [...el.querySelectorAll('.ef-chip')];
  chips.forEach(c => { c.style.display = ''; });
  if($('#scrim-todos-estados').classList.contains('open')) renderTodosEstados();
  if(!chips.length || !el.offsetParent) return;
  const filas = [...new Set(chips.map(c => c.offsetTop))].sort((a, b) => a - b);
  if(filas.length <= ESTADOS_FILAS) return;
  const limite = filas[ESTADOS_FILAS];
  let visibles = chips.filter(c => c.offsetTop < limite);
  chips.filter(c => c.offsetTop >= limite).forEach(c => { c.style.display = 'none'; });
  const mas = document.createElement('button');
  mas.type = 'button';
  mas.className = 'ef-mas';
  el.appendChild(mas);
  // El botón tiene que entrar en la última fila visible: si no, se esconde un chip más.
  const poner = () => { mas.textContent = `＋${chips.length - visibles.length} · Ver todos`; };
  poner();
  while(mas.offsetTop >= limite && visibles.length > 1){
    visibles.pop().style.display = 'none';
    poner();
  }
  mas.title = `${chips.length} estados en total: tocá para verlos todos`;
  mas.onclick = () => { renderTodosEstados(); $('#scrim-todos-estados').classList.add('open'); };
}
function renderTodosEstados(){
  $('#todos-estados-body').innerHTML = estadosTodos().length ? estadosTodos().map(LISTS.efectos.row).join('') : '<div class="hint">Sin estados alterados.</div>';
}
$('#todos-estados-x').onclick = () => $('#scrim-todos-estados').classList.remove('open');
$('#scrim-todos-estados').addEventListener('mousedown', e => { if(e.target.id === 'scrim-todos-estados') $('#scrim-todos-estados').classList.remove('open'); });
let ajustarEstadosT = null;
window.addEventListener('resize', () => { clearTimeout(ajustarEstadosT); ajustarEstadosT = setTimeout(ajustarEstados, 150); });

/* Globito con la descripción del estado, al pasar el cursor. Uno solo
   para todos los chips, colgado del body y posicionado a mano. */
let efTipEl = null;

function mostrarEfTip(chip){
  const det = chip.dataset.tip;
  if(!det) return;
  if(!efTipEl){
    efTipEl = document.createElement('div');
    efTipEl.className = 'ef-tip';
    document.body.appendChild(efTipEl);
  }
  efTipEl.textContent = det;
  efTipEl.style.display = 'block';
  efTipEl.style.left = '0px';
  efTipEl.style.top = '0px';
  const r = chip.getBoundingClientRect();
  const g = efTipEl.getBoundingClientRect();
  const margen = 8;
  let left = r.left;
  if(left + g.width > window.innerWidth - margen) left = window.innerWidth - g.width - margen;
  if(left < margen) left = margen;
  // Arriba del chip; si no entra, abajo.
  let top = r.top - g.height - 6;
  if(top < margen) top = r.bottom + 6;
  efTipEl.style.left = `${Math.round(left)}px`;
  efTipEl.style.top = `${Math.round(top)}px`;
}

function ocultarEfTip(){
  if(efTipEl) efTipEl.style.display = 'none';
}

// Dock izquierdo: cada botón con data-dock-panel abre su panel al lado (uno a la vez).
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dock-panel]');
  if(!b) return;
  const panel = $('#dock-panel-' + b.dataset.dockPanel);
  const abrir = panel.hidden;
  document.querySelectorAll('.dock-panel').forEach(p => { p.hidden = true; });
  panel.hidden = !abrir;
  if(abrir) acomodarDockPanel(panel);
});
// Que el panel entre en la pantalla (dueño, 2026-12-19: «el menú de Exp y Job no lo puedo ver bien», se cortaba abajo): si se pasa del
// borde de abajo, sube; y si ni así entra, se achica con barra para bajar.
function acomodarDockPanel(panel){
  panel.style.top = ''; panel.style.bottom = ''; panel.style.maxHeight = ''; panel.style.overflowY = '';
  const alto = window.innerHeight, margen = 10;
  const r = panel.getBoundingClientRect();
  if(r.height > alto - 2 * margen){ panel.style.maxHeight = (alto - 2 * margen) + 'px'; panel.style.overflowY = 'auto'; }
  const r2 = panel.getBoundingClientRect();
  if(r2.bottom > alto - margen){
    const base = panel.offsetParent ? panel.offsetParent.getBoundingClientRect().top : 0;
    panel.style.bottom = 'auto';
    panel.style.top = (Math.max(margen, alto - margen - r2.height) - base) + 'px';
  }
}
document.addEventListener('pointerdown', e => {
  if(e.target.closest('.dock-item')) return;
  document.querySelectorAll('.dock-panel').forEach(p => { p.hidden = true; });
});
document.addEventListener('pointerdown', e => {
  const pop = $('#loot-esp-pop');
  if(pop && !pop.hidden && !e.target.closest('.counter.loot')) pop.hidden = true;
});
document.addEventListener('mouseover', e => {
  const chip = e.target.closest('.ef-chip.con-tip');
  if(chip) mostrarEfTip(chip);
});
document.addEventListener('mouseout', e => {
  const chip = e.target.closest('.ef-chip.con-tip');
  if(chip && !chip.contains(e.relatedTarget)) ocultarEfTip();
});
// Si la lista scrollea o se cierra la ficha, el globito no puede quedar flotando.
document.addEventListener('scroll', ocultarEfTip, true);

function renderInventario(){
  renderList('equipo');
  renderList('mochila');
  renderArmadura();
}

function renderTodasHabilidades(){
  const grid = $('#todas-habilidades-grid');
  if(!S.habilidades.length){ grid.innerHTML = '<div class="hint">Sin habilidades cargadas.</div>'; return; }
  grid.innerHTML = `<div class="habs-grid">${S.habilidades.map(i => {
    const sinNitros = sinNitrosPara(i);
    const bloqueada = sinNitros;
    return `<div class="habs-grid-item">
      <div class="habs-grid-nombre">${esc(i.nombre)}</div>
      <div class="habs-grid-btns">
        <button class="mini" data-view="habilidades:${i.id}">Ver</button>
        <button class="ejecutar-btn" data-ejecutar="${i.id}" ${bloqueada?'disabled':''}>${habAutomatizada(i) ? 'Ejecutar' : 'Anunciar'}</button>
        ${botonSegundaHab(i)}
      </div>
      ${costoHabilidadTxt(i) ? `<div class="habs-grid-costo">${esc(costoHabilidadTxt(i))}</div>` : ''}
    </div>`;
  }).join('')}</div>`;
}

// Fila de una habilidad social en la Botonera: nivel/dado a la izquierda,
// Ejecutar (con su 🔍) a la derecha — mismo patrón que las de combate.
function filaSocialBotonera(i){ return FichaBotonera.filaSocialBotonera(S, i, lupaBotonHtml); }   // comun/ficha-botonera.js

function renderBotonera(){
  // El dibujo de la Botonera: comun/ficha-botonera.js (paso 4, etapa 3b), el mismo que usa el mapa.
  const r = FichaBotonera.html(S, {modoMapa, parryArmaPendiente});
  const rr = $('#botonera-reroll');   // 🪙 apagado y tachado sin Moneda Re-Roll (2026-10-09, dueño)
  if(rr) rr.classList.toggle('sin-moneda', !FichaDuelo.monedaReroll(S));
  $('#botonera-badge-nitros').textContent = r.nitros;
  $('#botonera-badge-sp').textContent = r.sp;
  $('#botonera-badge-def').textContent = r.def;
  $('#botonera-body').innerHTML = r.html;
  aplicarColapsados();
}

function renderLootEspecial(){
  const list = S.loot.especial || [];
  $('#loot-esp-list').innerHTML = list.length ? list.map(l => `
    <div class="loot-esp-row">
      <input class="nom" data-loot-esp="${l.id}" data-lk="nombre" value="${esc(l.nombre)}" placeholder="Tipo de despojo">
      <input class="cant" type="number" data-loot-esp="${l.id}" data-lk="cantidad" value="${l.cantidad}">
      <button class="rm" data-loot-esp-rm="${l.id}" title="Quitar">×</button>
    </div>`).join('') : `<div class="loot-esp-empty">Sin tipos agregados.</div>`;
  lootEspTotal();
}
function lootEspTotal(){
  const el = $('#loot-esp-total');
  if(el) el.textContent = fmt((S.loot.especial || []).reduce((a, l) => a + num(l.cantidad), 0));
}

// Puntos de Job que costó (1 si no dice otra cosa).
function jobCostoDe(x){ return FichaLupa.jobCostoDe(x, S.meta); }   // comun/ficha-lupa.js (una habilidad de clase, según la clase del personaje)

// Inteligencia (el nuevo significado, reintroducido 2026-09-18 tras liberar
// el nombre al renombrar el atributo viejo a Especial): no es un atributo
// que se reparte, se calcula sola — 6 al crear el personaje, +3 por nivel.
// Se "invierte" en habilidades sociales (ver más abajo): el total no baja,
// es un presupuesto igual que el de Job (jobBudget) — lo gastado queda
// funcionando, "resto" es lo que falta repartir.
function inteligenciaAuto(){ return FichaBotonera.inteligenciaAuto(S); }   // comun/ficha-botonera.js
// Total de Inteligencia: el automático (6 + 3 por nivel) o, si se fijó a mano (2026-09-24, pedido del dueño), ese valor libre.
function inteligenciaManual(){ return FichaBotonera.inteligenciaManual(S); }
function inteligenciaValor(){ return FichaBotonera.inteligenciaValor(S); }
// Editar a mano el total: número (el total nuevo), +N / -N (sumar o restar) o "auto" (vuelve al cálculo automático).
async function editarInteligencia(){
  if(fichaVivo && fichaVivo.soloLectura){ toast('Este personaje no es tuyo: no podés cambiarle la Inteligencia'); return; }
  const b = inteligenciaBudget(), auto = inteligenciaAuto();
  const txt = await Confirmar.texto(`Inteligencia — total ahora: ${fmt(b.total)}${inteligenciaManual() !== null ? ' (fijado a mano)' : ' (automático)'}; ${fmt(b.gastado)} invertidos; automático sería ${fmt(auto)}.
Escribí el total nuevo, +N o -N, o "auto" para volver al cálculo automático.`, {titulo: 'Inteligencia', icono: '🧠', valor: fmt(b.total), sugerencias: ['auto'], si: 'Aplicar'});
  if(txt === null) return;
  const t = String(txt).trim().replace(',', '.').replace('−', '-').toLowerCase();
  let nuevo;
  if(t === 'auto' || t === '') nuevo = null;
  else if(/^[+-]\d+(?:\.\d+)?$/.test(t)) nuevo = b.total + parseFloat(t);
  else if(/^\d+(?:\.\d+)?$/.test(t)) nuevo = parseFloat(t);
  else { toast('Escribí un número, +N, -N o "auto"'); return; }
  S.meta.inteligenciaManual = nuevo === null ? null : Math.max(0, nuevo);
  renderInteligencia();
  renderList('sociales');
  refresh();
  toast(nuevo === null ? `Inteligencia automática: ${fmt(inteligenciaAuto())}` : `Inteligencia fijada a mano: ${fmt(S.meta.inteligenciaManual)}`);
}
function inteligenciaBudget(){ return FichaBotonera.inteligenciaBudget(S); }
function renderInteligencia(){
  const b = inteligenciaBudget();
  $('#v-inteligencia').textContent = fmt(b.resto);
  $('#v-inteligencia-sub').textContent = `${fmt(b.gastado)} invertidos de ${fmt(b.total)}${inteligenciaManual() !== null ? ' · a mano' : ''}`;
  const invertidos = S.sociales.filter(x => num(x.puntosInt) > 0);
  const detalle = invertidos.length
    ? invertidos.map(x => `· ${x.nombre}: ${fmt(num(x.puntosInt))}`).join('\n')
    : 'Sin puntos invertidos todavía.';
  $('#c-inteligencia').title = `${fmt(b.total)} en total (${inteligenciaManual() !== null ? 'fijado a mano; automático sería ' + fmt(inteligenciaAuto()) : '6 al crear, +3 por nivel'}) - ${fmt(b.gastado)} invertidos = ${fmt(b.resto)} sin usar.

${detalle}

Tocá para cambiar el total a mano.`;
}

/* ---------- Habilidades sociales: nivel por Inteligencia invertida o por
   tirada máxima, dado = nivel × 2 caras, tirada = 1dNivel×2 + Inteligencia
   (el total, no lo que queda por invertir). Sin nivel, tira solo Inteligencia. ---------- */
function nivelSocial(i){ return FichaBotonera.nivelSocial(i); }   // comun/ficha-botonera.js
function dadoCarasSocial(i){ return FichaBotonera.dadoCarasSocial(i); }
function nivelSocialTxt(i){ return FichaBotonera.nivelSocialTxt(i); }
function formulaSocial(i){ return FichaLupa.formulaSocial(S, i); }   // comun/ficha-lupa.js
function tiradaSocialTxt(i){ return FichaBotonera.tiradaSocialTxt(S, i); }
function tirarSocial(i){ FichaAcciones.tirarSocial(S, i, combateUi); }   // comun/ficha-acciones.js (paso 3c-7)

let nivelSocialId = null;
function abrirNivelSocial(id){
  const i = S.sociales.find(x => x.id === id);
  if(!i) return;
  nivelSocialId = id;
  const b = inteligenciaBudget();
  $('#nivelsocial-titulo').textContent = `Nivel del talento · ${i.nombre}`;
  $('#f-nivelsocial-manual-int').value = Math.max(0, num(i.puntosInt));
  $('#f-nivelsocial-manual-extra').value = Math.max(0, num(i.nivelExtra));
  $('#nivelsocial-info').textContent = `${nivelSocialTxt(i)} — ${i.puntosInt ? `${fmt(num(i.puntosInt))} de Inteligencia` : 'sin Inteligencia invertida'}${i.nivelExtra ? ` + ${fmt(num(i.nivelExtra))} por tirada máxima` : ''}.`;
  $('#f-nivelsocial-puntos').value = Math.min(Math.max(1, b.resto), 1) || 1;
  $('#f-nivelsocial-puntos').max = Math.max(1, b.resto);
  $('#nivelsocial-disponible').textContent = `Tenés ${fmt(b.resto)} de Inteligencia sin invertir (de ${fmt(b.total)} en total).`;
  $('#nivelsocial-confirmar').disabled = b.resto <= 0;
  $('#scrim-nivel-social').classList.add('open');
}
function nivelarSocialPorTiradaMaxima(){
  const i = S.sociales.find(x => x.id === nivelSocialId);
  if(!i) return;
  i.nivelExtra = Math.max(0, num(i.nivelExtra)) + 1;
  $('#scrim-nivel-social').classList.remove('open');
  renderList('sociales'); renderInteligencia();
  toast(`${i.nombre}: ${nivelSocialTxt(i)} (tirada máxima)`);
}
// Ajuste a mano (regla del dueño, 2026-09-30: la regla está, el mecanismo queda libre): cada jugador fija la Inteligencia
// invertida y los niveles extra de su talento, para arriba o para abajo. Si invierte más de lo que tiene, avisa pero lo deja.
function nivelarSocialAMano(){
  const i = S.sociales.find(x => x.id === nivelSocialId);
  if(!i) return;
  const antesInt = Math.max(0, num(i.puntosInt));
  i.puntosInt = Math.max(0, Math.round(num($('#f-nivelsocial-manual-int').value)));
  i.nivelExtra = Math.max(0, Math.round(num($('#f-nivelsocial-manual-extra').value)));
  $('#scrim-nivel-social').classList.remove('open');
  renderList('sociales'); renderInteligencia();
  const b = inteligenciaBudget();
  toast(`${i.nombre}: ${nivelSocialTxt(i)}${b.resto < 0 ? ` · ojo: invertiste ${fmt(-b.resto)} de Inteligencia de más` : i.puntosInt !== antesInt ? ` · te quedan ${fmt(b.resto)} de Inteligencia` : ''}`);
}
function nivelarSocialPorInteligencia(){
  const i = S.sociales.find(x => x.id === nivelSocialId);
  if(!i) return;
  const n = Math.max(1, num($('#f-nivelsocial-puntos').value) || 1);
  const b = inteligenciaBudget();
  if(n > b.resto){ toast(`Solo te quedan ${fmt(b.resto)} de Inteligencia sin invertir`); return; }
  i.puntosInt = Math.max(0, num(i.puntosInt)) + n;
  $('#scrim-nivel-social').classList.remove('open');
  renderList('sociales'); renderInteligencia();
  toast(`${i.nombre}: ${nivelSocialTxt(i)} (+${fmt(n)} de Inteligencia)`);
}
function renderBotoneraSiAbierta(){
  if($('#scrim-botonera').classList.contains('open')) renderBotonera();
}

function jobBudget(){
  const total = FichaCalculo.jobTotalDe(S), aMano = FichaCalculo.jobAMano(S.meta);   // 3 al nivel 1 y 3 más por nivel, y lo que se sumó o sacó a mano (comun/ficha-calculo.js)
  const gastado = [...S.habilidades, ...S.pasivas].reduce((a, x) => a + jobCostoDe(x), 0)
    + (typeof ClasesPj !== 'undefined' ? ClasesPj.jobDesbloqueos(S.meta) : 0);   // 💎 las piedras de clase: 1 + 2 + … (js/15-clases.js)
  return {total, aMano, gastado, resto: total - gastado};
}

function renderJob(){
  const jb = jobBudget();
  if($('#scrim-job').classList.contains('open') && !jobMovN) renderJobLista();
  const box = $('#c-job');
  box.classList.toggle('penal', jb.resto < 0);
  $('#v-job').textContent = jb.resto < 0 ? '−' + fmt(-jb.resto) : fmt(jb.resto);
  // 💼 En deuda (2026-11-30): en rojo, con el cartelito; no bloquea nada.
  const deDonde = jb.aMano ? `${fmt(jb.total - jb.aMano)} por nivel ${jb.aMano < 0 ? '−' : '+'} ${fmt(Math.abs(jb.aMano))} a mano` : '';
  $('#v-job-sub').innerHTML = `${jb.gastado} usados de ${jb.total}${deDonde ? ` (${deDonde})` : ''}` + (jb.resto < 0
    ? `<span class="job-deuda">Debe ${fmt(-jb.resto)} de Job: los va recuperando con los próximos que gane.</span>` : '')
    + `<span class="job-ver">🔍 Ver en qué se gastó · ± a mano ▸</span>`;   // (dueño, 2026-11-30: «a simple vista no se nota» que se puede tocar)
  const dock = document.querySelector('[data-dock-panel="prog"] .dock-txt');
  if(dock) dock.innerHTML = 'Exp y Job' + (jb.resto < 0 ? ` <b class="job-deuda-dock" title="Debe ${fmt(-jb.resto)} de Job">−${fmt(-jb.resto)}</b>` : '');
  box.title = jb.resto < 0
    ? `Debe ${Math.abs(jb.resto)} de Job: ${jb.gastado} puntos gastados (habilidades, pasivas y clases desbloqueadas) contra ${jb.total} disponibles. No bloquea nada: los va recuperando con los próximos que gane.`
    : `${jb.total} puntos (${deDonde || '3 base + 3 por nivel'}) − ${jb.gastado} usados = ${jb.resto} disponibles.`;
}

// Para trackear en qué se fueron los puntos de Job: la lista completa de
// habilidades y pasivas adquiridas con Job, clickeables para ir directo
// a verlas.
// «de Debuffer», «de tu clase»…: de qué clase es la habilidad, para entender su costo (comun/clases-personaje.js).
function jobListaDeClase(x){
  return typeof ClasesPj === 'undefined' ? '' : ' ' + ClasesPj.origenHab(S.meta, x).corto;   // siempre dice de dónde salió (dueño, 2026-11-30)
}
function abrirJobLista(){ jobMovN = 0; renderJobLista(); $('#scrim-job').classList.add('open'); }
function renderJobLista(){
  const con = [
    ...S.habilidades.filter(x => x.job !== false).map(x => ({...x, tipo:'habilidades'})),
    ...S.pasivas.filter(x => x.job !== false).map(x => ({...x, tipo:'pasivas'})),
  ];
  const desb = typeof ClasesPj !== 'undefined' ? ClasesPj.extras(S.meta) : [];
  $('#job-lista').innerHTML = jobAManoHtml() + `<div class="hint">En qué se gastó:</div>` + ((con.length || desb.length)
    ? desb.map((id, i) => `<div class="btn ghost" style="width:100%;text-align:left;cursor:default">💎 Piedra de ${esc(ClasesPj.nombre(id))} <span class="hint" style="float:right">Desbloqueada · ${fmt(i + 1)} Job</span></div>`).join('') + con.map(x => `<button type="button" class="btn ghost" data-jobver="${x.tipo}:${x.id}" style="width:100%;text-align:left">${esc(x.nombre)} <span class="hint" style="float:right">${x.tipo === "habilidades" ? "Habilidad" + jobListaDeClase(x) : "Pasiva"} · ${fmt(jobCostoDe(x))} Job</span></button>`).join('')
    : `<div class="hint">Todavía no gastaste puntos de Job en nada.</div>`);
}
/* 💼 Job a mano (N16, dueño, 2026-12-23: «sumar o restar puntos de job, la acción te pida un comentario… una explicación de por qué»): con − y + se elige
   cuántos; ahí aparece la caja del porqué (sin eso no se anota) y el botón. Queda en la lista con la fecha y sale en la Mesa. Lo hacen el GM y su dueño. */
let jobMovN = 0;
const jobSg = n => `${n < 0 ? '−' : '+'}${fmt(Math.abs(n))}`;
const jobPuede = () => !(typeof fichaVivo !== 'undefined' && fichaVivo && fichaVivo.soloLectura && !fichaVivo.editaGM);
function jobAManoHtml(){
  const jb = jobBudget(), aj = [...(S.meta.jobAjustes || [])].reverse(), n = jobMovN;
  const fecha = f => String(f || '').split('-').reverse().join('/');
  return `<div class="job-mano"><div class="job-mano-cuenta"><b>${fmt(jb.total - jb.aMano)}</b> por nivel${jb.aMano ? ` ${jb.aMano < 0 ? '−' : '+'} <b>${fmt(Math.abs(jb.aMano))}</b> a mano = <b>${fmt(jb.total)}</b>` : ''} · ${jb.resto < 0 ? `debe <b>${fmt(-jb.resto)}</b>` : `quedan <b>${fmt(jb.resto)}</b>`}</div>
    ${jobPuede() ? `<div class="job-mano-fila"><span>Sumar o sacar a mano</span><button type="button" class="btn ghost" data-jobmov="-1" title="Uno menos">−</button><b class="job-mano-n">${n ? jobSg(n) : '0'}</b><button type="button" class="btn ghost" data-jobmov="1" title="Uno más">+</button></div>
    ${n ? `<textarea id="job-porque" maxlength="200" rows="3" placeholder="Anotá el porqué de esta modificación y la fecha (ej.: premio por salvar al pueblo, sesión del sábado)"></textarea>
    <div class="job-mano-pie"><button type="button" class="btn ghost" data-jobno>Cancelar</button><button type="button" class="btn" data-jobsi>${n < 0 ? 'Sacar' : 'Sumar'} ${fmt(Math.abs(n))} de Job</button></div>` : ''}` : ''}
    ${aj.map(x => `<div class="job-mano-aj"><b>${jobSg(num(x.n))}</b><span>${esc(x.por)}<small>${esc([fecha(x.cuando), x.quien].filter(Boolean).join(' · '))}</small></span></div>`).join('')}</div>`;
}
function jobMovClic(b){
  if(b.dataset.jobmov !== undefined || b.dataset.jobno !== undefined){
    const txt = ($('#job-porque') || {}).value || '';
    jobMovN = b.dataset.jobno !== undefined ? 0 : jobMovN + num(b.dataset.jobmov);
    renderJobLista();
    const c = $('#job-porque'); if(c){ c.value = txt; if(b.dataset.jobmov !== undefined && !txt) c.focus({preventScroll: true}); }
    return;
  }
  if(!jobPuede()) return;
  const c = $('#job-porque'), gm = typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm;
  const r = FichaCalculo.jobAjustar(S, jobMovN, c && c.value, gm ? 'el GM' : 'su jugador');
  if(!r){ toast('Falta el porqué: anotá por qué se cambian los puntos de Job'); if(c){ c.classList.add('falta'); c.focus(); } return; }
  jobMovN = 0; refresh(); renderJobLista();
  const txt = `💼 ${S.meta.nombre || 'Un personaje'}: ${jobSg(r.n)} de Job a mano (${r.quien}) — ${r.por}`;
  toast(`${jobSg(r.n)} de Job a mano, anotado con su porqué`);
  try{ mesaLinea(txt, 'recordatorio'); }catch(e){}
}

function renderPortrait(){
  const img = $('#portrait-img'), empty = $('#portrait-empty'), rm = $('#portrait-rm');
  if(S.meta.imagen){
    img.src = S.meta.miniatura || S.meta.imagen; img.style.display = 'block'; empty.style.display = 'none'; rm.style.display = 'flex';
  }else{
    img.removeAttribute('src'); img.style.display = 'none'; empty.style.display = 'flex'; rm.style.display = 'none';
  }
}

function renderAll(){
  // Cualquier ficha que llegue (archivo, mesa, otra ventana) pasa por acá.
  migrarEstadoIt2(S);
  migrarEstadoEspecial(S);
  // 💨 La Prisa de antes (ir primero, o +5 al número del dado) pasa sola a la de ahora (+5 fijo al resultado, 2026-11-22); se guarda sola.
  if(typeof Combatiente !== 'undefined' && Combatiente.pasivasAlDia){ Combatiente.pasivasAlDia(S.pasivas); (S.invocaciones || []).forEach(i => i && Combatiente.pasivasAlDia(i.pasivas)); }
  { const alDia = FichaGuardado.migrarHabsDeClase(S);   // 🔄 P222: las de clase siguen a su clase (se guarda sola, como cualquier cambio)
    if(alDia.length && !(typeof fichaVivo !== 'undefined' && fichaVivo && fichaVivo.soloLectura)) toast(`🔄 Se pusieron al día: ${alDia.join(', ')}`); }
  if(typeof Combatiente !== 'undefined' && Combatiente.ponerAlDiaItemsFabrica && (Combatiente.ponerAlDiaItemsFabrica(S.inventario) | Combatiente.ponerAlDiaItemsFabrica(S.cinturon))   // (💤 y el cinturón, P295)
     && !(typeof fichaVivo !== 'undefined' && fichaVivo && fichaVivo.soloLectura)) toast('🔄 Se pusieron al día ítems del catálogo que cambiaron');   // (2026-10-31)
  if(S.nitros === null || S.nitros === undefined) S.nitros = nitrosMaximo();
  $('#f-nombre').value = S.meta.nombre;
  fichaIdentidadRender();  // por si cambió el nombre del personaje
  if(typeof ClasesPj !== 'undefined') ClasesPj.reconocer(S.meta);   // 🧑 una clase escrita a mano que es justo una de la lista (js/15-clases.js)
  if(typeof ClasesPj !== 'undefined') ClasesPj.congelar(S.meta, S.habilidades);   // 💎 las de antes quedan con lo que cuestan hoy (sin devolución si después se compra la piedra)
  ['raza','clase','subclase','nivel','exp','dde','wildcards','wildcardsMax'].forEach(k => $('#f-'+k).value = S.meta[k] ?? '');
  if(typeof renderClases === 'function') renderClases();
  if($('#f-pacto')) $('#f-pacto').value = S.meta.pacto ? 'si' : 'no';   // 😇 (2026-10-28)
  renderPortrait();
  $('#f-loot-normal').value = S.loot.normal;
  $('#f-loot-magico').value = S.loot.magico;
  renderLootEspecial();
  $('#f-hp').value = S.hp;
  $('#f-capmochila').value = S.caps.mochila;
  $('#f-capcinturon').value = S.caps.cinturon;
  $('#f-armanota').value = S.armadura.nota;
  $('#eyebrow').textContent = [S.meta.raza, S.meta.clase, S.meta.subclase].filter(Boolean).join(' · ') || 'Ficha de personaje';
  renderAttrs();
  renderArmadura();
  Object.keys(LISTS).forEach(renderList);
  renderTurno();
  renderNitros();
  renderVitals();
  renderPolillaBoton();
  renderJob();
  renderInteligencia();
  renderExp();
  renderInvocaciones();
  // 🛡 La ventana de Equipo abierta también (2026-12-02, al probar la marca del arma encantada: si el encanto llegaba desde otra pantalla —un aliado
  // Support, el GM—, la silueta no lo mostraba hasta el próximo cambio propio).
  if(typeof renderEquipo === 'function' && $('#scrim-equipo') && $('#scrim-equipo').classList.contains('open')) renderEquipo();
}

// Igual que configEfectoDe: el catálogo es la referencia fresca, gana
// sobre lo que haya quedado copiado en el ítem al comprarlo/agregarlo.
function configEquipoEstadoDe(it){
  const base = (S.catalogo || []).find(c => sinAviso(c.nombre) === sinAviso(it.nombre));
  if(base && (base.equipoEstadoNombre || '').trim()) return base;
  return it;
}

// Los campos de un preset que hacen algo más que un modificador sumable
// (afortunado, inmunidades, etc.) — un ítem puede pedir "activate igual
// que este preset" sin copiarle el nombre, vía equipoEstadoPreset, para
// poder mostrar un nombre propio ("Afortunado (anillo)") sin perder la
// mecánica real del preset "Afortunado". comun/ficha-habilidades.js (paso 5, nivel B, área 3).
function flagsDePreset(nombrePreset){ return FichaHabilidades.flagsDePreset(EFECTOS_PRESET, nombrePreset); }

/* Ítems que aplican un estado mientras están puestos (los Guantes de piel
   de troll y su regeneración, por ejemplo). El estado aparece solo al
   equiparlos y se va al sacárselos, marcado con origenItem para no
   confundirlo con uno que haya puesto el jugador.

   Si el jugador lo pausa, se respeta: no se reactiva ni se duplica. Si lo
   borra teniendo el ítem puesto, vuelve — lo genera el ítem, no él. */
function sincronizarEstadosDeEquipo(){
  if(!Array.isArray(S.efectos)) S.efectos = [];
  const puestos = [...(S.inventario || []), ...(S.cinturon || [])]
    .filter(i => i.equipado && (configEquipoEstadoDe(i).equipoEstadoNombre || '').trim());
  const idsPuestos = new Set(puestos.map(i => i.id));

  // Lo que salía de un ítem que ya no está puesto se va con él.
  S.efectos = S.efectos.filter(e => !e.origenItem || idsPuestos.has(e.origenItem));

  puestos.forEach(i => {
    if(S.efectos.some(e => e.origenItem === i.id)) return;
    const src = configEquipoEstadoDe(i);
    S.efectos.push({
      id: uid(), nombre: (src.equipoEstadoNombre || '').trim(), imagen: '',
      origenItem: i.id,
      turnos: 0, permanente: true, activo: true,
      stacks: 1, stacksturno: 0,
      hpturno: num(src.equipoEstadoHpTurno),
      popup: false,
      detalle: (src.equipoEstadoDetalle || '').trim() || `Mientras tengas ${i.nombre} equipado.`,
      mods: [],
      ...flagsDePreset(src.equipoEstadoPreset),
    });
  });
}

/* 🔥 El Arma elemental va con el arma (2026-11-28, P374): si el arma encantada ya no está en la mano, el estado se va, con su aviso. Solo avisa la
   pantalla que puede guardar al personaje (su dueño o el GM editándolo), como la caída (js/02). */
function revisarArmaElementalFicha(){
  const sacados = FichaAcciones.revisarArmaDeEstados(S);
  if(!sacados.length) return;
  const puede = !(typeof fichaVivo !== 'undefined' && fichaVivo && fichaVivo.soloLectura && !fichaVivo.editaGM);
  const txt = Combatiente.armaFueraTxt(((S.meta && S.meta.nombre) || '').trim() || 'Tu personaje', sacados);
  if(puede && txt){ toast(txt); try{ mesaLinea(txt, 'recordatorio'); }catch(e){} }
}

function refresh(){
  if(typeof piedraRevisar === 'function') piedraRevisar();   // 🔓 la piedra por cantidad que ya no conviene se deshace (js/15, 2026-12-01)
  sincronizarEstadosDeEquipo();
  revisarArmaElementalFicha();
  Combatiente.sincronizarEstadosDePasivas(S.efectos = Array.isArray(S.efectos) ? S.efectos : [], S.pasivas, estadosPresetFicha(), uid);   // la pasiva que da un estado (2026-10-16)
  renderAttrs(); renderArmadura(); renderVitals(); renderJob(); renderInteligencia(); renderExp(); renderNitros();
  renderList('efectos');
  renderPolillaBoton();
  if($('#scrim-equipo').classList.contains('open')) renderEquipo();
}

