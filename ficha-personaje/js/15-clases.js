// js/15-clases.js — La clase del personaje en la cabecera de la ficha (paso 1 del diseño del 2026-11-30, docs/lista-de-diseno.md «La clase del
// personaje y el costo de las habilidades»; los datos y las reglas, en comun/clases-personaje.js):
//   · «Clase principal»: una lista (las 7 u «Otra…», que pide el nombre); «Subclase»: el nombre libre.
//   · La fila «Clases»: la principal, las desbloqueadas (las «piedras»; con ✕ para sacar una marcada por error: se devuelve lo de la más cara) y
//     «+ Desbloquear otra clase · N de Job» (💎 la extra número k cuesta k, 2026-12-02; lo hace el jugador; se acuerda con el GM cuando la historia lo da).
function renderClases(){
  const sel = $('#f-clase-sel'), fila = $('#clases-fila');
  if(!sel || !fila || typeof ClasesPj === 'undefined') return;
  const m = S.meta, id = ClasesPj.principal(m);
  sel.innerHTML = `<option value="">— Elegí tu clase —</option>`
    + ClasesPj.lista().map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')
    + `<option value="_otra">Otra…</option>`;
  sel.value = id;
  const otra = $('#f-clase');
  otra.hidden = id !== '_otra';
  if(id === '_otra' && document.activeElement !== otra) otra.value = m.clase || '';
  const ex = ClasesPj.extras(m);
  let h = `<span class="clases-lbl">Clases</span>`;
  if(id){
    h += `<span class="clase-chip pri" title="Tu clase principal: sus habilidades te cuestan 1 de Job">${esc(ClasesPj.nombrePrincipal(m))}<small>principal</small></span>`;
    ex.forEach(x => h += `<span class="clase-chip" title="Piedra de clase desbloqueada: las habilidades que compres de acá en adelante te cuestan 1">${esc(ClasesPj.nombre(x))}<small>desbloqueada</small>`
      + `<button type="button" class="clase-chip-x" data-clase-sacar="${esc(x)}" title="Sacarla (si se marcó por error): se devuelven ${ClasesPj.devuelveSacar(m)} de Job (lo de la piedra más cara)">✕</button></span>`);
    h += `<button type="button" class="clase-mas" data-clase-desb="" title="Se acuerda con el GM, cuando la historia lo da">+ Desbloquear otra clase · ${ClasesPj.costoPiedra(m)} de Job</button>`;
  }else if(String(m.clase || '').trim()){
    h += `<span class="hint">Antes decía «${esc(m.clase)}»: elegí tu clase principal de la lista (ese texto pasa a Subclase).</span>`;
  }else{
    h += `<span class="hint">Elegí tu clase principal: sus habilidades te cuestan 1 de Job; las de otra clase, 2. Mientras no la elijas, todas cuestan 2.</span>`;
  }
  fila.innerHTML = h;
}
function clasesEyebrow(){ $('#eyebrow').textContent = [S.meta.raza, S.meta.clase, S.meta.subclase].filter(Boolean).join(' · ') || 'Ficha de personaje'; }
function clasesCambio(){ clasesEyebrow(); renderClases(); renderJob(); }

$('#f-clase-sel').addEventListener('change', e => {
  const r = ClasesPj.elegir(S.meta, e.target.value);
  if(r.aSubclase){ $('#f-subclase').value = S.meta.subclase; toast(`«${r.aSubclase}» pasó a Subclase`); }
  clasesCambio();
  if(e.target.value === '_otra') setTimeout(() => $('#f-clase').focus(), 0);
});

/* ---------- 🔓 Desbloquear otra clase ---------- */
let claseDesbElegida = '';
function abrirDesbloquearClase(pre){
  claseDesbElegida = pre && !ClasesPj.esSuya(S.meta, pre) ? pre : '';
  pintarDesbloquearClase();
  document.body.appendChild($('#scrim-clase-desb'));   // al frente (también si se abre desde «+ Habilidad»)
  $('#scrim-clase-desb').classList.add('open');
}
function pintarDesbloquearClase(){
  const m = S.meta, id = ClasesPj.principal(m), c = ClasesPj.costoPiedra(m), k = ClasesPj.extras(m).length;
  $('#clase-desb-body').innerHTML = `<div>Desbloquear una clase (comprar su piedra) se acuerda con el GM, cuando la historia lo da. Cuesta <b>${c} de Job</b>
    (${k ? `ya tenés ${k + 1} piedras: cada una nueva cuesta 1 más` : 'la segunda piedra: la próxima va a costar 2'}); desde ahí, las habilidades de esa clase que compres te
    cuestan <b>1</b>. Las que ya compraste de esa clase siguen costando lo que pagaste (no hay devolución).</div>
    <div class="clase-desb-ops">${ClasesPj.lista().map(x => {
      const pri = x.id === id, ya = ClasesPj.extras(m).includes(x.id);
      return `<button type="button" class="opcion-btn${claseDesbElegida === x.id ? ' activa' : ''}" data-clase-desb-op="${esc(x.id)}" ${pri || ya ? 'disabled' : ''}>${esc(x.nombre)}${pri ? ' (la tuya)' : ya ? ' (ya la tenés)' : ''}</button>`;
    }).join('')}</div>`;
  const resto = jobBudget().resto;
  const jobTxt = r => r < 0 ? `debés ${fmt(-r)}` : `te quedan ${fmt(r)}`;
  const despues = resto - c;
  $('#clase-desb-job').innerHTML = `Job: ${jobTxt(resto)}${claseDesbElegida ? ` → <b${despues < 0 ? ' style="color:var(--danger)"' : ''}>${despues < 0 ? `deberías ${fmt(-despues)} (en deuda)` : `te quedarían ${fmt(despues)}`}</b>` : ''}`;
  const ok = $('#clase-desb-ok');
  ok.disabled = !claseDesbElegida;
  ok.textContent = claseDesbElegida ? `Desbloquear ${ClasesPj.nombre(claseDesbElegida)}` : 'Desbloquear';
}
function cerrarDesbloquearClase(){ $('#scrim-clase-desb').classList.remove('open'); }
$('#clase-desb-x').onclick = cerrarDesbloquearClase;
$('#clase-desb-cancelar').onclick = cerrarDesbloquearClase;
$('#scrim-clase-desb').addEventListener('mousedown', e => { if(e.target.id === 'scrim-clase-desb') cerrarDesbloquearClase(); });
$('#clase-desb-ok').onclick = () => {
  const id = claseDesbElegida, c = ClasesPj.costoPiedra(S.meta);
  ClasesPj.congelar(S.meta, S.habilidades);   // 💎 lo ya comprado queda con lo que costó (sin devolución)
  if(!id || !ClasesPj.desbloquear(S.meta, id)) return;
  cerrarDesbloquearClase();
  clasesCambio();
  if($('#scrim-hab-clase').classList.contains('open') && typeof abrirHabClase === 'function') abrirHabClase(habClaseVista, true);   // «+ Habilidad» abierto: con los costos nuevos
  const txt = `🔓 ${S.meta.nombre || 'Un personaje'} desbloqueó la clase ${ClasesPj.nombre(id)} (${c} de Job)`;
  toast(txt);
  try{ mesaLinea(txt, 'recordatorio'); }catch(e){}
};
document.addEventListener('click', async e => {
  const op = e.target.closest('[data-clase-desb-op]');
  if(op && !op.disabled){ claseDesbElegida = op.dataset.claseDesbOp; pintarDesbloquearClase(); return; }
  const des = e.target.closest('[data-clase-desb]');
  if(des){ abrirDesbloquearClase(des.dataset.claseDesb); return; }
  const sac = e.target.closest('[data-clase-sacar]');
  if(sac){
    const id = sac.dataset.claseSacar, n = ClasesPj.nombre(id), dev = ClasesPj.devuelveSacar(S.meta);
    if(!(await Confirmar.preguntar(`¿Sacar la clase ${n}? Es para cuando se marcó por error: se devuelven ${dev} de Job (lo de la piedra más cara).`,
      {titulo: 'Sacar una clase', si: 'Sí, sacarla', no: 'Cancelar'}))) return;
    if(!ClasesPj.sacar(S.meta, id)) return;
    clasesCambio();
    try{ mesaLinea(`↩ ${S.meta.nombre || 'Un personaje'} sacó la clase ${n} (se devolvieron ${dev} de Job)`, 'recordatorio'); }catch(e){}
  }
});
// «Otra…»: lo que se escribe se ve al instante en el botoncito de la principal (el guardado lo hace el input común de js/06).
$('#f-clase').addEventListener('input', e => { S.meta.clase = e.target.value; renderClases(); });
// Este archivo carga después del primer renderAll() (al final de js/14): la cabecera se dibuja acá la primera vez.
try{ renderClases(); }catch(e){}

/* ---------- 🔓 La piedra por cantidad (dueño, 2026-12-01; ClasesPj.piedraSugerir / piedraDeshacer) — 💎 APAGADA desde el 2026-12-02 (sin devolución:
   ClasesPj.PIEDRA_APAGADA): piedraSugerir da null y piedraDeshacer no deshace nada, así que estas dos no hacen nada. ----------
   Al agregar la segunda (o más) habilidad de una clase que no es tuya: un cartel con la cuenta y «Desbloquear» (se conversa con el máster). Si después
   te quedan menos de 2 de esa clase, el desbloqueo que salió del cartel se deshace solo y se devuelven los 2 de Job. */
async function piedraOfrecer(hab){
  if(typeof ClasesPj === 'undefined' || !ClasesPj.piedraSugerir) return;
  const id = ClasesPj.claseDeHab(hab), s = ClasesPj.piedraSugerir(S.meta, S.habilidades, id);
  if(!s) return;
  const n = ClasesPj.nombre(id), c = ClasesPj.COSTO_DESBLOQUEO;
  const cuenta = s.con < s.sin ? `te ahorrás ${fmt(s.sin - s.con)} (pagás ${fmt(s.con)} en vez de ${fmt(s.sin)})` : `pagás lo mismo (${fmt(s.con)}), y desde la próxima cada una de ${n} te cuesta 1 en vez de 2`;
  const si = await Confirmar.preguntar(`Ya tenés ${fmt(s.n)} habilidades de ${n}. Si desbloqueás la clase (${fmt(c)} de Job), cada una te cuesta 1: ${cuenta}.\n\nDesbloquear una clase se acuerda con el máster: conversalo antes de tocar el botón.`,
    {titulo: `🔓 Ya podés desbloquear ${n}`, si: `🔓 Desbloquear ${n}`, no: 'Ahora no'});
  if(!si || !ClasesPj.piedraDesbloquear(S.meta, id)) return;
  clasesCambio(); renderList('habilidades'); refresh();
  const txt = `🔓 ${S.meta.nombre || 'Un personaje'} desbloqueó la clase ${n} (${fmt(c)} de Job): con ${fmt(s.n)} habilidades de ${n} le conviene`;
  toast(txt);
  try{ mesaLinea(txt, 'recordatorio'); }catch(e){}
}
function piedraRevisar(){
  if(typeof ClasesPj === 'undefined' || !ClasesPj.piedraDeshacer || !S || !S.meta) return;
  const fuera = ClasesPj.piedraDeshacer(S.meta, S.habilidades);
  if(!fuera.length) return;
  clasesCambio();
  fuera.forEach(id => {
    const txt = `↩ ${S.meta.nombre || 'Un personaje'}: se deshizo el desbloqueo de ${ClasesPj.nombre(id)} (le quedan menos de ${ClasesPj.PIEDRA_MIN} habilidades de esa clase; se devolvieron ${ClasesPj.COSTO_DESBLOQUEO} de Job)`;
    toast(txt);
    try{ mesaLinea(txt, 'recordatorio'); }catch(e){}
  });
}
