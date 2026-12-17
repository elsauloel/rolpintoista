// js/06-cajas-y-carga.js — tramo 6 de 14 del script de ficha.html (paso 5, nivel A: mismo código, en el mismo orden).
/* =========================================================
   EVENTOS
   ========================================================= */

// Invocaciones: Hp.Max = Con*5 + mods y No2 máx. = Agilidad + mods, igual
// que en los creeps. Se recalcula al terminar de editar el atributo (no en
// cada tecla, para que borrar o escribir "12" no pase por valores
// intermedios). Si estaba lleno queda lleno; si no, solo se recorta si se
// pasa. Los No2 no tienen un "máximo guardado" como el HP (se calculan
// solos de Agilidad), así que si estaba lleno se anota al entrar al campo.
const invNitrosFullAlFoco = new WeakMap();
document.addEventListener('focusin', e => {
  const t = e.target;
  if(t.dataset.invattr !== 'agl' || !t.dataset.invid) return;
  const inv = S.invocaciones.find(x => x.id === t.dataset.invid);
  if(inv) invNitrosFullAlFoco.set(t, num(inv.nitros) >= invNitrosMax(inv));
});
document.addEventListener('change', e => {
  const t = e.target;
  if(!t.dataset.invid || (t.dataset.invattr !== 'con' && t.dataset.invattr !== 'agl')) return;
  const inv = S.invocaciones.find(x => x.id === t.dataset.invid);
  if(!inv) return;
  if(t.dataset.invattr === 'con'){
    actualizarHpMaxPorConInv(inv);
  }else{
    const nuevoMax = invNitrosMax(inv);
    const full = invNitrosFullAlFoco.get(t) !== false;
    inv.nitros = full ? nuevoMax : Math.min(num(inv.nitros), nuevoMax);
  }
  renderInvocaciones();
});

/* 🩸 La vida de una invocación escrita a mano no baja de 0 (P329, dueño, 2026-11-24: «sí»; 2026-11-30): mientras se escribe se guarda en 0 si quedó
   negativa, y al terminar de editar (Enter o salir del recuadro) el recuadro queda en 0 con el mismo aviso que GM Tools (Combatiente.vidaNoBajaDe0). */
const invVidaAlFoco = new WeakMap();
document.addEventListener('focusin', e => {
  const t = e.target;
  if(t.dataset && t.dataset.invf === 'hp' && t.dataset.invid){
    const inv = S.invocaciones.find(x => x.id === t.dataset.invid);
    if(inv) invVidaAlFoco.set(t, num(inv.hp));
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if(!t.dataset || t.dataset.invf !== 'hp' || !t.dataset.invid) return;
  const inv = S.invocaciones.find(x => x.id === t.dataset.invid);
  if(!inv) return;
  const escrito = num(t.value);
  if(escrito >= 0) return;
  const previo = invVidaAlFoco.has(t) ? invVidaAlFoco.get(t) : 0;
  const v0 = Combatiente.vidaNoBajaDe0(inv.nombre || 'Invocación', previo, escrito);
  inv.hp = v0.val; t.value = v0.val;
  invVidaAlFoco.set(t, v0.val);
  if(v0.aviso) toast(v0.aviso);
  renderInvocaciones();
});

/* 😇 Renovar el Pacto a mano (dueño, 2026-11-19): lo renueva el GM cuando la historia lo da, pero la ficha avisa en vez de prohibir. Si el jugador lo pasa
   de «No» a «Sí», el cartel «El Pacto lo renueva el GM cuando la historia lo da. ¿Lo cambiás igual?»; si sigue, queda activo y la línea en la Mesa
   («Fulano renovó su Pacto»; si lo marca el GM, «El GM le renovó el Pacto a Fulano», sin preguntar). Pasarlo a «No» o gastarlo, como siempre. */
async function pactoCambioAMano(sel){
  const quiere = sel.value === 'si';
  if(!quiere || S.meta.pacto){ S.meta.pacto = quiere; return; }
  const gm = !!(typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm);
  sel.value = 'no';
  if(!gm && !(await Confirmar.preguntar(Combatiente.PACTO_A_MANO, {titulo: 'Renovar el Pacto', icono: '😇', si: 'Sí, cambiarlo', no: 'Cancelar'}))) return;
  S.meta.pacto = true; sel.value = 'si';
  try{ mesaLinea(Combatiente.pactoRenovadoTxt(S.meta.nombre, gm), 'recordatorio'); }catch(e){}
}

document.addEventListener('input', e => {
  const t = e.target;
  if(t.id === 'f-nombre'){ S.meta.nombre = t.value; return; }
  if(['f-raza','f-clase','f-subclase'].includes(t.id)){
    S.meta[t.id.slice(2)] = t.value;
    $('#eyebrow').textContent = [S.meta.raza,S.meta.clase,S.meta.subclase].filter(Boolean).join(' · ');
    return;
  }
  if(t.id === 'f-nivel'){ S.meta.nivel = num(t.value); renderExp(); refresh(); return; }
  if(CAJAS_DELTA.includes(t.id)) return;
  if(['f-loot-normal','f-loot-magico'].includes(t.id)){
    S.loot[t.id.replace('f-loot-','')] = num(t.value); return;
  }
  if(t.id === 'f-wildcards'){ S.meta.wildcards = num(t.value); return; }
  if(t.id === 'f-pacto'){ pactoCambioAMano(t); return; }   // 😇 el Pacto (2026-10-28; renovarlo a mano avisa, 2026-11-19)
  if(t.id === 'f-wildcardsMax'){ S.meta.wildcardsMax = num(t.value); return; }
  if(t.dataset.lootEsp !== undefined){
    const row = (S.loot.especial||[]).find(l => l.id === t.dataset.lootEsp);
    if(row){ row[t.dataset.lk] = t.dataset.lk === 'cantidad' ? num(t.value) : t.value; }
    lootEspTotal();
    return;
  }
  if(t.id === 'f-nitros'){
    S.nitros = num(t.value);
    renderNitros();
    renderList('habilidades');
    return;
  }
  if(t.id === 'f-capmochila'){ S.caps.mochila = num(t.value); renderVitals(); return; }
  if(t.dataset.invf !== undefined && t.dataset.invid){
    const inv = S.invocaciones.find(x=>x.id===t.dataset.invid);
    if(!inv) return;
    const campo = t.dataset.invf;
    const noNumericos = ['nombre','notas'];
    if(campo === 'armaNatural'){   // 🗡 la marca va en el ítem del arma (comun/combatiente.js)
      const a = Combatiente.armaPrincipal(inv);
      if(a) a.natural = t.checked; else if(t.checked) Combatiente.ponerArma(inv, {nombre: '', natural: true});
      renderInvocaciones(); return;
    }
    if(t.type === 'checkbox'){ inv[campo] = t.checked; renderInvocaciones(); return; }
    inv[campo] = noNumericos.includes(campo) ? t.value : num(t.value);
    if(campo === 'hp' && inv.hp < 0) inv.hp = 0;   // 🩸 no baja de 0 (P329; el aviso, al terminar de editar)
    if(campo === 'cooldown') inv.cooldownActual = Math.min(num(inv.cooldownActual), num(inv.cooldown));
    if(campo === 'cooldownActual'){ inv.cooldownActual = Math.max(0, Math.round(num(t.value))); if(inv.cooldownActual > 0) delete inv.turnosAgotados; }   // ⏳ a mano (2026-11-04)
    return;
  }
  if(t.dataset.invattr !== undefined && t.dataset.invid){
    const inv = S.invocaciones.find(x=>x.id===t.dataset.invid);
    if(!inv) return;
    inv[t.dataset.invattr] = num(t.value);
    actualizarDerivInvEnDOM(inv);
    return;
  }
  if(t.dataset.invcrit !== undefined && t.dataset.invid){
    const inv = S.invocaciones.find(x=>x.id===t.dataset.invid);
    if(inv) inv.crit[+t.dataset.invcrit] = num(t.value);
    return;
  }
  if(t.id === 'f-capcinturon'){ S.caps.cinturon = num(t.value); renderVitals(); return; }
  if(t.id === 'f-armanota'){ S.armadura.nota = t.value; return; }
  if(t.dataset.attr){
    // HP y Nitros siguen a su atributo (comun/ficha-stats.js, A6a; mismo criterio que los creeps y las invocaciones).
    FichaStats.cambiarAtributo(S, t.dataset.attr, t.value, t.dataset.mod);
    // Si S.nitros seguía null (todavía no se solidificó), se deja así:
    // renderAll() lo llena con el máximo nuevo, como al crear el personaje.
    const keep = t.dataset.attr, pos = t.selectionStart;
    refresh();
    const again = document.querySelector(`.scrim.open [data-attr="${keep}"]`) || document.querySelector(`[data-attr="${keep}"]`);
    if(again){ again.focus(); try{ again.setSelectionRange(pos,pos); }catch(_){} }
    return;
  }
  if(t.dataset.formula){
    FichaStats.cambiarFormula(S, t.dataset.formula, t.value);
    const id = t.dataset.formula, pos = t.selectionStart;
    refresh();
    const again = document.querySelector(`[data-formula="${id}"]`);
    if(again){ again.focus(); try{ again.setSelectionRange(pos,pos); }catch(_){} }
    return;
  }
});

/* =========================================================
   CAJAS CON DELTA (Vida, SP, DDE, Experiencia)
   Escribir un número fija el valor. Escribir +50 / -35 y
   apretar Enter suma o resta eso al valor que había al
   entrar a la caja.
   ========================================================= */

const CAJAS_DELTA = ['f-hp', 'f-sp-vital', 'f-dde', 'f-exp'];
let cajaDeltaBase = {};

function resolverCajaDelta(t){
  const raw = (t.value || '').trim();
  const m = raw.match(/^([+-])\s*(\d+(?:[.,]\d+)?)$/);
  const base = cajaDeltaBase[t.id] ?? 0;
  const val = m ? base + parseFloat(m[2].replace(',', '.')) * (m[1] === '-' ? -1 : 1) : num(raw);
  let final = val;
  if(t.id === 'f-hp'){ final = fijarHp(val); }
  else if(t.id === 'f-sp-vital'){ const max = spMaximo(); final = Math.min(max, val); S.spGastado = max - final; renderVitals(); }
  else if(t.id === 'f-dde'){ S.meta.dde = val; renderExp(); refresh(); }
  else if(t.id === 'f-exp'){ applyExp(val); refresh(); final = S.meta.exp; }
  t.value = fmt(final);
  cajaDeltaBase[t.id] = final;
}

document.addEventListener('focusin', e => {
  if(e.target.id === 'f-hp') e.target.value = fmt(Math.max(0, num(S.hp)));   // ❤ al escribir, la vida sin la Vida extra (afuera se ve el total)
  if(CAJAS_DELTA.includes(e.target.id)){ cajaDeltaBase[e.target.id] = num(e.target.value); e.target.select(); }
});
document.addEventListener('focusout', e => { if(e.target.id === 'f-hp') setTimeout(() => { if(document.activeElement !== e.target) renderVitals(); }, 0); });
document.addEventListener('keydown', e => {
  if((e.key === 'Enter' || e.keyCode === 13) && CAJAS_DELTA.includes(e.target.id)){
    e.preventDefault();
    resolverCajaDelta(e.target);
    e.target.blur();
  }
});
document.addEventListener('focusout', e => {
  if(CAJAS_DELTA.includes(e.target.id)) resolverCajaDelta(e.target);
});

// Contenedores principales que se pueden contraer a solo el título con el
// ojito del header. El estado se guarda en localStorage (por navegador,
// no viaja con la ficha) para que no haya que volver a cerrarlos cada vez.
function cargarColapsados(){
  try{ return JSON.parse(localStorage.getItem('ficha-colapsados') || '{}'); }catch(e){ return {}; }
}
function guardarColapsados(estado){
  try{ localStorage.setItem('ficha-colapsados', JSON.stringify(estado)); }catch(e){}
}
function pintarColapsable(btn, colapsada){
  const cont = btn.closest('.card') || btn.closest('.botonera-caja');
  if(cont) cont.classList.toggle('colapsada', colapsada);
  btn.textContent = colapsada ? '🙈' : '👁';
}
function toggleColapsable(btn){
  const key = btn.dataset.colapsar;
  const estado = cargarColapsados();
  estado[key] = !estado[key];
  guardarColapsados(estado);
  pintarColapsable(btn, estado[key]);
}
function aplicarColapsados(){
  const estado = cargarColapsados();
  document.querySelectorAll('[data-colapsar]').forEach(btn => pintarColapsable(btn, !!estado[btn.dataset.colapsar]));
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button');

  if(b && b.dataset.colapsar){ toggleColapsable(b); return; }

  const tile = e.target.closest('.d');
  if(tile && !b){
    openStat = openStat === tile.dataset.stat ? null : tile.dataset.stat;
    renderAttrs(); renderArmadura();
    return;
  }

  if(!b) return;

  if(b.id === 'portrait-box'){
    if(S.meta.imagen){
      $('#portrait-view-img').src = S.meta.imagen;
      $('#scrim-portrait').classList.add('open');
    }else{
      $('#portrait-input').click();
    }
    return;
  }
  if(b.id === 'portrait-rm'){ S.meta.imagen = ''; S.meta.miniatura = ''; renderPortrait(); return; }
  if(b.id === 'portrait-view-x'){ $('#scrim-portrait').classList.remove('open'); return; }
  if(b.id === 'portrait-view-change'){ $('#scrim-portrait').classList.remove('open'); $('#portrait-input').click(); return; }
  if(b.id === 'portrait-view-recorte'){
    if(!S.meta.imagen) return;
    elegirRecorteRetrato(S.meta.imagen);
    return;
  }
  if(b.id === 'portrait-view-del'){
    if(!(await Confirmar.preguntar('¿Eliminar la foto del personaje?', {titulo: 'Eliminar foto', si: 'Eliminar', peligro: true}))) return;
    S.meta.imagen = '';
    S.meta.miniatura = '';
    renderPortrait();
    $('#scrim-portrait').classList.remove('open');
    return;
  }

  if(b.dataset.tirarstat){
    const c = compute();
    const id = b.dataset.tirarstat;
    tirarValorStat(STAT_LABEL[id] || id, c.final[id], id);
    return;
  }
  if(b.dataset.botoneraaccion){
    // Atacar y Daño de la Botonera vienen con su arma (uno por arma).
    if(b.dataset.arma !== undefined && ['atacar', 'danio', 'otroataque'].includes(b.dataset.botoneraaccion)){
      const arma = S.inventario.find(x => x.id === b.dataset.arma) || FichaAcciones.armasEspeciales(S).find(x => x.id === b.dataset.arma) || null;   // (un modo de una varita: en las armas especiales)
      if(b.dataset.botoneraaccion === 'atacar') preguntarTipoAtaque(arma);
      else if(b.dataset.botoneraaccion === 'otroataque') preguntarTipoAtaque(arma, true);
      else if(arma) tirarDanoDeArma(arma);
      return;
    }
    if(b.dataset.botoneraaccion === 'atacar') $('#btn-atacar-pdg').click();
    if(b.dataset.botoneraaccion === 'danio') $('#btn-danio-arma').click();
    if(b.dataset.botoneraaccion === 'esquivar') $('#btn-esquivar').click();
    if(b.dataset.botoneraaccion === 'percepcion') tirarPercepcion();
    if(b.dataset.botoneraaccion === 'parry') $('#btn-parry').click();
    if(b.dataset.botoneraaccion === 'bloqueo') $('#btn-bloqueo').click();
    if(b.dataset.botoneraaccion === 'fuerzagolpe') $('#btn-fuerza-golpe').click();
    return;
  }
  if(b.dataset.stat){
    openStat = openStat === b.dataset.stat ? null : b.dataset.stat;
    renderAttrs(); renderArmadura(); renderVitals();
    return;
  }

  if(b.id === 'btn-loot-esp'){ $('#loot-esp-pop').hidden = !$('#loot-esp-pop').hidden; return; }
  if(b.id === 'btn-loot-add'){
    $('#loot-esp-pop').hidden = false;
    S.loot.especial = S.loot.especial || [];
    S.loot.especial.push({id:uid(), nombre:'', cantidad:1});
    renderLootEspecial();
    document.querySelector('#loot-esp-list .nom:last-of-type')?.focus();
    return;
  }
  if(b.dataset.lootEspRm !== undefined){
    S.loot.especial = (S.loot.especial||[]).filter(l => l.id !== b.dataset.lootEspRm);
    renderLootEspecial();
    return;
  }
  if(b.dataset.add === 'efectos'){ abrirPresetsEfecto('directo'); return; }
  if(b.dataset.add === 'habilidades'){ abrirHabClase(); return; }
  if(b.dataset.add === 'pasivas'){ abrirPasivaNueva(); return; }
  if(b.dataset.add){ openEditor(b.dataset.add, null); return; }
  if(b.dataset.addInv !== undefined){ abrirChooser('inventario', b.dataset.addInv === '1'); return; }
  if(b.dataset.addChooser){ abrirChooser(b.dataset.addChooser, true); return; }
  if(b.id === 'chooser-nuevo'){
    $('#scrim-chooser').classList.remove('open');
    if(chooserTarget === 'cinturon') openEditor('cinturon', null);
    else openEditor('inventario', null, chooserPreset);
    return;
  }
  if(b.id === 'chooser-fabricante'){
    $('#scrim-chooser').classList.remove('open');
    limpiarFiltrosCatalogo();
    renderCatalogoModal();
    $('#scrim-catalogo').classList.add('open');
    return;
  }
  if(b.id === 'chooser-x'){ $('#scrim-chooser').classList.remove('open'); return; }
  if(b.id === 'catalogo-x'){ $('#scrim-catalogo').classList.remove('open'); return; }
  if(b.id === 'btn-catalogo-nuevo'){
    $('#scrim-catalogo').classList.remove('open');
    openEditor('catalogo', null);
    return;
  }
  if(b.dataset.catalogoadd){ agregarDesdeCatalogo(b.dataset.catalogoadd); return; }
  if(b.dataset.catalogocarrito){ agregarAlCarrito(b.dataset.catalogocarrito); return; }
  if(b.dataset.carritorm){ quitarDelCarrito(b.dataset.carritorm); return; }
  if(b.id === 'carrito-comprar'){ comprarCarrito(); return; }
  if(b.id === 'carrito-vaciar'){ carritoCatalogo = []; renderCarritoCatalogo(); return; }
  if(b.dataset.catalogoedit){
    $('#scrim-catalogo').classList.remove('open');
    openEditor('catalogo', b.dataset.catalogoedit);
    return;
  }
  if(b.dataset.catalogodel){
    if(!(await Confirmar.preguntar('¿Eliminar este ítem del catálogo? No afecta a lo que ya tengas en tu mochila.', {titulo: 'Eliminar', si: 'Eliminar', peligro: true}))) return;
    S.catalogo = S.catalogo.filter(x=>x.id!==b.dataset.catalogodel);
    renderCatalogoModal();
    return;
  }
  if(b.dataset.view){ const [k,id] = b.dataset.view.split(':'); openViewer(k, id); return; }
  if(b.dataset.comparar){ abrirComparar(b.dataset.comparar); return; }
  if(b.dataset.slotComparar){ abrirComparar(slotLlenoItemId); return; }
  if(b.dataset.reemplazar){ const [eqId, nuevoId] = b.dataset.reemplazar.split(':'); reemplazarEquipado(eqId, nuevoId); return; }
  if(b.dataset.compararElegir){ comparandoEquipadoId = b.dataset.compararElegir; renderComparar(); return; }
  if(b.dataset.jobver){
    const [k,id] = b.dataset.jobver.split(':');
    $('#scrim-job').classList.remove('open');
    openViewer(k, id);
    return;
  }
  if(b.dataset.edit){ const [k,id] = b.dataset.edit.split(':'); openEditor(k, id); return; }
  if(b.dataset.tirarsocial){
    const i = S.sociales.find(x=>x.id===b.dataset.tirarsocial);
    if(!i) return;
    tirarSocial(i);
    return;
  }
  if(b.dataset.nivelsocial){ abrirNivelSocial(b.dataset.nivelsocial); return; }
  if(b.dataset.escudo){
    const [erId, acc] = b.dataset.escudo.split(':');
    const er = S.efectos.find(x => x.id === erId);
    if(er){
      const neto = !!er.excedenteVida, max = neto ? null : num(er.escudoMagico), actual = num(er.escudoMagicoActual ?? er.escudoMagico);
      const topeVe = neto && Combatiente.esVidaExtraComun(er) ? Combatiente.topeVidaExtra(compute().final.hpmax) : 0;   // ❤ el tope (P354)
      const txt = acc === 'set' ? await Confirmar.texto(neto ? `${er.nombre}: ${fmt(actual)}\nEscribí el valor nuevo, +N o -N${topeVe > 0 ? ` (tope: +${fmt(topeVe)}, el ${Combatiente.VIDA_EXTRA_TOPE} % de tu máximo)` : ''}` : `${er.nombre}: ${fmt(actual)}/${fmt(max)}\nEscribí el valor nuevo, +N o -N (para cambiar el máximo: max 12)`, {titulo: er.nombre, icono: '🛡', valor: fmt(actual), si: 'Aplicar'}) : (num(acc) > 0 ? '+' : '') + acc;
      const nuevo = txt === null ? null : escudoParsear(txt, actual, max);
      let topeTxt = '';
      if(nuevo && neto){ const ta = Combatiente.vidaExtraAMano(S.efectos, er, nuevo.actual, compute().final.hpmax); if(ta.recortado){ nuevo.actual = ta.valor; topeTxt = Combatiente.vidaExtraAManoTxt(ta, {jugador: !(typeof fbMiembro !== 'undefined' && fbMiembro && fbMiembro.gm)}); } }   // ✋ a mano, con el tope (P354)
      if(nuevo){ er.escudoMagico = neto ? nuevo.actual : nuevo.max; er.escudoMagicoActual = nuevo.actual; renderList('efectos'); refresh(); if(topeTxt) toast('❤ ' + topeTxt); }
      else if(txt !== null) toast(neto ? 'Escribí un número, +N o -N' : 'Escribí un número, +N, -N o "max N"');
    }
    return;
  }
  if(b.dataset.durmod){   // durabilidad a mano: −1 (desgaste) o +1 (reparar: también devuelve un punto de Armadura rota de la pieza)
    const [itId, d] = b.dataset.durmod.split(':');
    const it = S.inventario.find(x => x.id === itId);
    if(it && durableItem(it)){
      if(num(d) < 0) desgastarItem(it, 1);
      else{
        it.dur = Math.min(durMax(it), durActual(it) + 1); it.durV = Combatiente.DUR_VERSION;
        if(armRotaDe(it) > 0) it.armRota = armRotaDe(it) - 1;
      }
      renderList('equipo'); renderList('mochila');
      refresh();
    }
    return;
  }
  if(b.dataset.subirhab){ const it = S.habilidades.find(x => x.id === b.dataset.subirhab); if(it) subirHabilidad(it); return; }
  if(b.dataset.nivel2hab){ const it = S.habilidades.find(x => x.id === b.dataset.nivel2hab); if(it) subirNivelHab(it); return; }   // ⬆ (P463)
  if(b.dataset.nivel1hab){ const it = S.habilidades.find(x => x.id === b.dataset.nivel1hab); if(it) bajarNivelHab(it); return; }
  if(b.dataset.versionhab){ const it = S.habilidades.find(x => x.id === b.dataset.versionhab); if(it) abrirVersionNuevaHab(it); return; }
  if(b.dataset.duelohab){   // 🎯 cómo se juega la habilidad en el duelo (comun/asistente-duelo-hab.js)
    const it = S.habilidades.find(x => x.id === b.dataset.duelohab);
    if(it) abrirEjecucionHab(it, r => { renderList('habilidades'); refresh(); toast(r ? `${it.nombre}: ✨ automática (ejecución paso a paso)` : `${it.nombre}: sin ejecución paso a paso (queda semiautomática)`); });
    return;
  }
  if(b.dataset.armrota){
    const [erId, d] = b.dataset.armrota.split(':');
    const er = S.efectos.find(x => x.id === erId);
    if(er){
      const n = Math.max(1, num(er.stacks) || 1) + num(d);
      if(n <= 0){ S.efectos = S.efectos.filter(x => x.id !== erId); toast(Combatiente.stacksAMano(er) ? `${er.nombre}: se fue` : 'Armadura reparada'); }   // (o la Escarcha, 2026-12-01)
      else er.stacks = n;
      renderList('efectos');
      refresh();
    }
    return;
  }
  if(b.dataset.amano){ FichaEquipo.alternarAMano(S, b.dataset.amano, equipoUi); return; }   // vaina o correa (2026-10-05)
  if(b.dataset.oleoSalir){ equipoOleo = false; renderEquipo(); return; }   // 🧴 (2026-12-17)
  if(b.dataset.repoleo) equipoOleo = false;
  if(FichaEquipo.repararClic(S, b, equipoUi)) return;   // 🔧 el talento de reparar y el óleo (2026-10-12)
  if(b.dataset.alcarcaj){ FichaEquipo.alCarcaj(S, b.dataset.alcarcaj, equipoUi); return; }   // 🏹 las flechas especiales (2026-10-09)
  if(b.dataset.delcarcaj){ FichaEquipo.delCarcaj(S, b.dataset.delcarcaj, equipoUi); return; }
  if(b.dataset.toggle){
    const id = b.dataset.toggle;
    // Equipar / sacar un ítem de la mochila: comun/ficha-equipo.js (hoja de ruta A4; el mapa usa la misma regla).
    if(FichaEquipo.equipar(S, id, equipoUi)) return;
    const it = S.efectos.find(x=>x.id===id);
    if(it){ it.activo = it.activo === false; renderList('efectos'); refresh(); return; }
  }
  if(b.dataset.tirararma){
    const it = S.inventario.find(x=>x.id===b.dataset.tirararma);
    if(!it) return;
    tirarDanoDeArma(it);
    return;
  }
  if(b.dataset.elegirarma){
    const it = S.inventario.find(x=>x.id===b.dataset.elegirarma);
    $('#scrim-elegir-arma').classList.remove('open');
    FichaAcciones.armaElegida(S, 'dano', it || null, combateUi);
    return;
  }
  if(b.dataset.habarma){
    const [habId, armaId] = b.dataset.habarma.split(":");
    $("#scrim-elegir-arma").classList.remove("open");
    ejecutarHabilidad(habId, armaId);
    return;
  }
  if(b.dataset.defarma){
    const [tipoDef, armaDefId] = b.dataset.defarma.split(':');
    $('#scrim-elegir-arma').classList.remove('open');
    const armaDef = S.inventario.find(x => x.id === armaDefId) || null;
    FichaAcciones.armaElegida(S, tipoDef, armaDef, combateUi);
    return;
  }
  if(b.dataset.atacararma){
    const it = S.inventario.find(x=>x.id===b.dataset.atacararma);
    $('#scrim-elegir-arma').classList.remove('open');
    if(it) preguntarTipoAtaque(it);
    return;
  }
  if(Intercambio.clic(b, fichaVivo && fichaVivo.id)) return;   // 🤝 Dar / lo ofrecido (comun/intercambio.js)
  if(b.dataset.tocinturon){
    const it = S.inventario.find(x=>x.id===b.dataset.tocinturon);
    if(!it || num(it.unidades) <= 0) return;
    if(it.enMesa || it.reservado){ toast(`Está ofrecido a ${it.reservadoPara || 'otro personaje'}: cancelá la oferta primero (🤝)`); return; }
    const r = FichaEquipo.alCinturon(S, it, 1);   // 1 ranura = 1 unidad; lleno, no entra (comun/ficha-equipo.js)
    if(r.movidas){ renderInventario(); renderList('cinturon'); refresh(); }
    toast(FichaEquipo.textoAlCinturon(S, it, r));
    return;
  }
  if(b.dataset.tomochila){
    const idx = S.cinturon.findIndex(x=>x.id===b.dataset.tomochila);
    if(idx < 0) return;
    const it = S.cinturon[idx];
    S.cinturon.splice(idx, 1);
    const clon = structuredClone(it);
    clon.id = uid();
    clon.unidades = 1;
    clon.equipado = false;
    S.inventario.push(clon);
    renderInventario();
    renderList('cinturon');
    refresh();
    toast(`${it.nombre} devuelto a la mochila`);
    return;
  }
  if(b.dataset.rmitem){
    const [key, id] = b.dataset.rmitem.split(':');
    const it = S[key].find(x=>x.id===id);
    if(!it) return;
    if(it.reservado){ toast(`Está ofrecido a ${it.reservadoPara || 'otro personaje'}: cancelá la oferta primero (🤝)`); return; }
    if(!(await Confirmar.preguntar(`¿Eliminar "${it.nombre}"? No se puede deshacer.`, {titulo: 'Eliminar', si: 'Eliminar', peligro: true}))) return;
    S[key] = S[key].filter(x=>x.id!==id);
    if(key === 'inventario') renderInventario(); else renderList(key);
    refresh();
    toast(`${it.nombre} eliminado`);
    return;
  }
  if(b.dataset.unit){
    const [key, id, delta] = b.dataset.unit.split(':');
    const it = S[key].find(x=>x.id===id);
    if(it){
      const tope = key === 'inventario' ? stackMaxDe(it) : Infinity;
      it.unidades = Math.max(0, Math.min(tope, num(it.unidades) + num(delta)));
      purgarSiAgotado(key, id);
      if(key === 'inventario') renderInventario(); else renderList(key);
    }
    return;
  }
  if(b.dataset.sigilo){ alternarSigilo(); return; }
  if(b.dataset.levantarse){ levantarse(); return; }
  if(b.dataset.soltarse){ soltarse(); return; }
  if(b.dataset.danohab){ tirarSegundaDeHab(b.dataset.danohab); return; }
  if(b.dataset.ejecutar){ ejecutarHabilidad(b.dataset.ejecutar); return; }
  if(b.id === 'btn-invocar'){
    const inv = nuevaInvocacion();
    S.invocaciones.push(inv);
    renderInvocaciones();
    abrirEditarInv(inv.id, {nueva: true});   // paso a paso (Cancelar la saca)
    return;
  }
  if(b.dataset.rminv){
    if(!(await Confirmar.preguntar('¿Eliminar esta invocación del todo? No se puede deshacer.', {titulo: 'Eliminar invocación', si: 'Eliminar', peligro: true}))) return;
    S.invocaciones = S.invocaciones.filter(x=>x.id!==b.dataset.rminv);
    renderInvocaciones();
    return;
  }
  if(b.dataset.dupinv){ duplicarInvocacion(b.dataset.dupinv); return; }
  // 💤 Desinvocar / ⏳ turnos agotados (2026-11-04, dueño: «que este turno se pueda modificar a mano… un botón para desactivar, desinvocar, dormirlas…
  // cuando llega a cero ese contador, debe preguntársele al jugador qué quiere hacer»). Lo mismo que pregunta el mapa (vtt-hexgrid/js/54): dormirla la saca
  // del mapa (el vigilante de js/54 borra su token), sumar le da más turnos, a mano la deja en 0 sin volver a preguntar.
  if(b.dataset.desinvocar || b.dataset.invagot){
    const [op, id] = b.dataset.desinvocar ? ['dormir', b.dataset.desinvocar] : b.dataset.invagot.split(':');
    const inv = S.invocaciones.find(x => x.id === id);
    if(!inv) return;
    if(op === 'dormir'){
      if(b.dataset.desinvocar && !(await Confirmar.preguntar(`¿Desinvocar a ${inv.nombre || 'la invocación'}? Se va del mapa; la ficha queda guardada para volver a invocarla.`, {titulo: 'Desinvocar', icono: '💤', si: 'Desinvocar'}))) return;
      inv.activa = false;
      delete inv.turnosAgotados;
      toast(`💤 ${inv.nombre} desinvocada`);
    }else if(op === 'sumar'){
      const txt = await Confirmar.texto(`¿Cuántos turnos más le das a ${inv.nombre}?`, {titulo: 'Sumar turnos', icono: '➕', valor: '1', sugerencias: ['1', '2', '3', '5'], si: 'Sumar', max: 3});
      const n = Math.round(num(txt));
      if(!(n > 0)) return;
      inv.cooldownActual = num(inv.cooldownActual) + n;
      delete inv.turnosAgotados;
      try{ mesaLinea(`⏳ ${inv.nombre}: +${n} turno${n === 1 ? '' : 's'} de invocación`, 'recordatorio'); }catch(e){}
    }else if(op === 'mano'){
      delete inv.turnosAgotados;
      try{ mesaLinea(`✋ ${inv.nombre}: se le agotaron los turnos, se resuelve a mano`, 'recordatorio'); }catch(e){}
    }
    renderInvocaciones();
    return;
  }
  if(b.dataset.reinvocar){
    const inv = S.invocaciones.find(x=>x.id===b.dataset.reinvocar);
    if(inv){
      // 🐝 (2026-11-20, dueño: las abejas «aparecían con menos HP que el máximo») aparece nueva: vida y No2 llenos, sus turnos y los cooldowns en
      // cero. Antes este botón no tocaba la vida y volvía con la que le había quedado (comun/inv-calculo.js, `invocar`).
      InvCalculo.invocar(inv);
      renderInvocaciones();
      toast(`${inv.nombre} invocada de nuevo`);
    }
    return;
  }
  if(b.dataset.invimg){
    document.querySelector(`[data-invimginput="${b.dataset.invimg}"]`)?.click();
    return;
  }
  if(b.dataset.invimgrm){
    const inv = S.invocaciones.find(x=>x.id===b.dataset.invimgrm);
    if(inv){ inv.imagen = ''; renderInvocaciones(); }
    return;
  }
  if(b.dataset.verinv){ verInvocacion(b.dataset.verinv); return; }
  if(b.dataset.editarinv){ abrirEditarInv(b.dataset.editarinv); return; }
  if(b.dataset.usarinv){ abrirBotoneraInv(b.dataset.usarinv); return; }
  if(b.dataset.editararmainv){ abrirEditorArmaInv(b.dataset.editararmainv); return; }
  if(b.dataset.proponerpasiva){ proponerPasiva(b.dataset.proponerpasiva); return; }
  if(b.dataset.versionpasiva){ const p = S.pasivas.find(x => x.id === b.dataset.versionpasiva); if(p) abrirVersionNuevaPasiva(p); return; }
  if(b.dataset.additeminv){ abrirItemNuevoInv(b.dataset.additeminv); return; }
  if(b.dataset.ponerpiezainv || b.dataset.guardarpiezainv){   // 🎒 paso 7: en las manos / puesto / guardado
    const [invId, equipoId] = (b.dataset.ponerpiezainv || b.dataset.guardarpiezainv).split(':');
    cambiarPiezaInv(invId, equipoId, !!b.dataset.ponerpiezainv);
    return;
  }
  if(b.dataset.quitarequipoinv){
    const [invId, equipoId] = b.dataset.quitarequipoinv.split(':');
    quitarEquipoDeInv(invId, equipoId);
    return;
  }
  if(b.dataset.addhabinv){ abrirEditorHabInv(b.dataset.addhabinv, null); return; }
  if(b.dataset.edithabinv){
    const [invId, habId] = b.dataset.edithabinv.split(':');
    abrirEditorHabInv(invId, habId);
    return;
  }
  if(b.dataset.rmhabinv){
    const [invId, habId] = b.dataset.rmhabinv.split(':');
    const inv = S.invocaciones.find(x=>x.id===invId);
    if(inv && await Confirmar.preguntar('¿Eliminar esta habilidad?', {titulo: 'Eliminar habilidad', si: 'Eliminar', peligro: true})){ inv.habilidades = inv.habilidades.filter(h=>h.id!==habId); renderInvocaciones(); }
    return;
  }
  if(b.dataset.addestadoinv){ abrirPresetsEfectoInv(b.dataset.addestadoinv); return; }
  if(b.dataset.addpasivainv){ abrirPasivaNuevaInv(b.dataset.addpasivainv); return; }   // (2026-10-16)
  if(b.dataset.quitarpasivainv){ const [invId, pId] = b.dataset.quitarpasivainv.split(':'); quitarPasivaDeInv(invId, pId); return; }
  if(b.dataset.rmestadoinv){
    const [invId, esId] = b.dataset.rmestadoinv.split(':');
    const inv = S.invocaciones.find(x=>x.id===invId);
    if(inv){ inv.estados = (inv.estados||[]).filter(e=>e.id!==esId); renderInvocaciones(); }
    return;
  }
  if(b.dataset.verhabinv){
    const [invId, habId] = b.dataset.verhabinv.split(':');
    verHabInv(invId, habId);
    return;
  }
  if((b.dataset.invatacar && b.dataset.atacararma) || (b.dataset.invdanio && b.dataset.danioarma)){   // ⚔⚔ con cuál de sus dos armas (2026-11-07)
    const inv = (S.invocaciones || []).find(x => x && x.id === (b.dataset.invatacar || b.dataset.invdanio));
    if(inv) InvAcciones.ponerArma(inv, b.dataset.atacararma || b.dataset.danioarma);
  }
  if(b.dataset.invatacar){ invAtacar(b.dataset.invatacar); return; }
  if(b.dataset.invotroataque){ invAtacar(b.dataset.invotroataque, true); return; }
  if(b.dataset.invdanio){ invDanio(b.dataset.invdanio); return; }
  if(b.dataset.invlevantarse){ invLevantarse(b.dataset.invlevantarse); return; }
  if(b.dataset.invsoltarse){ invSoltarse(b.dataset.invsoltarse); return; }
  if(b.dataset.invtirarstat){
    const [invId, statId] = b.dataset.invtirarstat.split(':');
    invTirarStat(invId, statId);
    return;
  }
  if(b.dataset.danohabinv){
    const [invId, habId] = b.dataset.danohabinv.split(':');
    tirarSegundaDeHabInv(invId, habId);
    return;
  }
  if(b.dataset.ejecutarhabinv){
    const [invId, habId] = b.dataset.ejecutarhabinv.split(':');
    invEjecutarHab(invId, habId);
    return;
  }
  if(b.dataset.consumirankh){
    const [key, id] = b.dataset.consumirankh.split(':');
    const nombre = FichaAcciones.ankhAMano(S, key, id);   // comun/ficha-acciones.js (paso 3c-7)
    if(!nombre) return;
    $('#f-hp').value = S.hp;
    renderInventario(); renderList('cinturon');
    refresh();
    toast(`${nombre} activado a mano. Revivís con ${fmt(S.hp)} HP.`);
    return;
  }
  if(b.dataset.consume){ FichaAcciones.consumir(S, b.dataset.consume, false, consumoUi); return; }   // comun/ficha-acciones.js
});

async function cargarArchivoLocal(){
  if(fbMiembro && fbMiembro.gm){ toast(GM_SIN_PERSONAJES); return; }
  if(fichaVivo && fichaVivo.soloLectura){ toast('Este personaje no es tuyo: no podés cargarle un archivo'); return; }
  const aviso = fichaVivo
    ? `Cargar un archivo reemplaza todo el contenido de "${S.meta.nombre || 'este personaje'}" en la mesa: nombre, atributos, items, habilidades, estados.\n\n¿Seguís?`
    : (fbMiembro
      ? 'El archivo se va a cargar como un personaje nuevo tuyo en la mesa.\n\n¿Seguís?'
      : 'Cargar una ficha reemplaza todo lo que tengas puesto ahora. Como no entraste a la mesa, no se guarda en ningún lado.\n\n¿Seguís?');
  if(!(await Confirmar.preguntar(aviso, {titulo: 'Cargar archivo', si: 'Seguir'}))) return;
  $('#file-input').click();
}
// Deja elegir qué parte de `fuente` (File recién subido, o el retrato ya
// guardado para "Editar recorte") se ve en el token del mapa — si se
// cancela, no cambia nada (miniatura vacía = se recorta el centro solo).
async function elegirRecorteRetrato(fuente){
  try{
    S.meta.miniatura = await recortarImagen(fuente, {lado: MINIATURA_PX, tope: MINIATURA_MAX});
    renderPortrait();
  }catch(err){
    if(err.message !== 'cancelado') toast('No se pudo recortar esa imagen');
  }
}
$('#portrait-input').onchange = async ev => {
  const file = ev.target.files[0];
  ev.target.value = '';
  if(!file) return;
  try{
    S.meta.imagen = await fileToDataURL(file, 480, 0.85);
    S.meta.miniatura = '';
    renderPortrait();
    await elegirRecorteRetrato(file);
    renderPortrait();
  }catch(err){
    toast('No se pudo cargar esa imagen');
  }
};

document.addEventListener('change', async e => {
  if(e.target.dataset.invimginput === undefined) return;
  const invId = e.target.dataset.invimginput;
  const file = e.target.files[0];
  e.target.value = '';
  if(!file) return;
  const inv = S.invocaciones.find(x=>x.id===invId);
  if(!inv) return;
  try{
    inv.imagen = await fileToDataURL(file, 480, 0.85);
    renderInvocaciones();
  }catch(err){
    toast('No se pudo cargar esa imagen');
  }
});

const mergeDeep = FichaGuardado.mergeDeep;   // comun/ficha-guardado.js

$('#file-input').onchange = ev => {
  const f = ev.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = () => {
    let data;
    try{
      data = JSON.parse(r.result);
    }catch(err){
      toast('Ese archivo no es un JSON válido');
      ev.target.value = '';
      return;
    }
    fichaCargarArchivo(data);
  };
  r.readAsText(f);
  ev.target.value = '';
};

// Vuelca una ficha (objeto ya parseado) sobre el estado, con las mismas
// migraciones y merges tanto si viene de un archivo local como de GitHub.
// → false si no se pudo armar (S quedó como estaba): quien la abre de la mesa no tiene que guardar nada (2026-10-28: se guardaba la hoja vacía encima).
function aplicarFicha(data){
    let next = null;
    try{
      // La mezcla con el personaje en blanco y las migraciones: comun/ficha-guardado.js (paso 5, nivel B, área 4).
      const r = FichaGuardado.normalizar(data, {mezclarCatalogo: lista => ItemsSubidos.mezclar(lista, itemsSubidos, DEFAULT.catalogo)});
      next = r.S;
      const tiposMigrados = r.tiposMigrados;
      if(tiposMigrados) tiposGuardarJunto = true;
      // Iteración 2 (Bonos → SP, Acciones/Mov → Nitros): ver migrarEstadoIt2,
      // que corre en renderAll.
      S = next;
      openStat = null;
      renderAll();
      toast('Ficha cargada');
      return true;
    }catch(err){
      console.error('Error cargando la ficha:', err);
      toast('La ficha cargó pero algo no se pudo mostrar bien — revisá la consola');
      return !!next && S === next;   // (se armó y falló al dibujar: los datos están; si no se llegó a armar, no)
    }
}

