// js/05-trampas-e-items.js — tramo 5 de 12 del script de gm-tools.html (paso 5, nivel A: mismo código, en el mismo orden).
// La trampa de una habilidad de creep y el resumen del editor: comun/creep-editor.js (A6c).

/* Ver una habilidad de la biblioteca en detalle (👁 Ver): calculada con el nivel del creep. Desde ahí se puede Agregar,
   ✎ Editar (asistente paso a paso sobre una copia; no toca al creep) y, ya editada, 📚 Biblioteca para proponer esa versión. */
let verHab = null;   // {scId, ent, hab, editada}
/* Habilidades de jugador y de creep son un solo tipo en la biblioteca (`biblioteca_skills`, P122), con la marca `para`
   bien a la vista porque pagan distinto: 🐾 creep = cooldown, 🧙 jugador = SP (ver P125). Lo que se subió antes como
   habilidad de creep (`biblioteca_habs_creep`, `{habilidad}`) se sigue mostrando: LEGADO_HABS lo lee de ahí. */
// Las habilidades de la biblioteca para un creep (marca 🐾/🧙, recetas de fábrica que escalan con el nivel, Subir y Reemplazar) viven en
// comun/creep-editor.js (A6c, 2026-10-02): acá quedan los nombres de siempre.
const LEGADO_HABS = CreepEditor.LEGADO_HABS;
const paraDeDatos = d => CreepEditor.paraDeDatos(d);
const PARA_TXT = CreepEditor.PARA_TXT;
function paraHabHtml(h){ return CreepLupa.paraHtml(h); }   // comun/creep-lupa.js
function habDeBiblioteca(sc, datos, meta){ return CreepEditor.habDeBiblioteca(sc, datos, meta); }
const avisoJugador = h => CreepEditor.avisoJugador(h);
const metaHab = ent => CreepEditor.metaHab(ent);
function verHabBiblioteca(scId, datos, ent){
  const sc = S.creeps.find(s => s.id === scId);
  if(!sc) return;
  verHab = {scId, ent, hab: habDeBiblioteca(sc, datos, metaHab(ent)), editada: false, fija: !datos.sp};
  renderVerHab();
  $('#scrim-ver-habbib').classList.add('open');
}
function renderVerHab(){
  const v = verHab, sc = v && S.creeps.find(s => s.id === v.scId);
  if(!sc){ $('#scrim-ver-habbib').classList.remove('open'); return; }
  const h = v.hab;
  const linea = (label, val) => (val === '' || val === null || val === undefined) ? '' : `<div class="view-line"><span class="view-label">${esc(label)}</span><span class="view-value">${esc(val)}</span></div>`;
  const cd = num(h.cd);
  const partes = habPartes(h);
  const tirada = [hcStatLabel(h.tiradaStat), h.tiradaExtra].filter(Boolean).join(' + ');
  const mods = (h.efectoMods || []).map(m => `${ATTR_LABELS[m.stat] || m.stat} ${conSigno(num(m.val))}`).join(', ');
  const aplica = h.estadoObjetivo ? (typeof h.estadoObjetivo === 'object' ? h.estadoObjetivo.nombre : h.estadoObjetivo) : '';
  const nota = v.editada ? (v.modo === 'creep' ? 'Versión editada por vos en esta copia del creep: todavía no está en la biblioteca.' : 'Versión editada por vos: todavía no está en la biblioteca ni en el creep.')
    : v.modo === 'creep' ? `Habilidad de ${sc.nombre || 'el creep'} (nivel ${sc.nivel || 1}).`
    : v.fija ? 'Versión propuesta a la biblioteca, con valores fijos (no escala con el nivel).'
    : `Calculada para ${sc.nombre || 'el creep'} (nivel ${sc.nivel || 1}).`;
  $('#verhabbib-titulo').textContent = h.nombre || 'Habilidad';
  $('#verhabbib-body').innerHTML = `
    <div class="view-lines" style="padding:14px 16px 10px">
      ${paraHabHtml(h)}
      <div class="hint">${esc(nota)}</div>
      ${(v.ent && v.ent.etiquetas || []).length ? `<div class="vc-chips">${v.ent.etiquetas.map(t => `<span class="vc-chip">${esc(t)}</span>`).join('')}</div>` : ''}
      ${linea('Costo', costoHabCreepTxt(sc, h))}
      ${linea('Cooldown', cd ? `${fmt(cd)} turno${cd === 1 ? '' : 's'}${h.cdArranca ? ' · lenta (arranca en cooldown)' : ''}` : 'sin cooldown')}
      ${linea('Otro costo', h.costo)}
      ${linea('Tirada', tirada || 'no tira')}
      ${linea('Cura', h.curaHp ? `${fmt(num(h.curaHp))} HP` : '')}
      ${linea('Estado sobre sí mismo', h.efectoNombre ? `${h.efectoNombre}${h.efectoPermanente ? ' (no vence)' : num(h.efectoTurnos) ? ` (${fmt(num(h.efectoTurnos))} turnos)` : ''}${mods ? ` · ${mods}` : ''}` : '')}
      ${linea('Estado sobre el objetivo', aplica)}
      ${linea('Trampa', h.trampaColocar ? 'Se coloca sola en el mapa al ejecutarla' : '')}
    </div>
    ${typeof ItemCorto !== 'undefined' && ItemCorto.verHabHtml ? ItemCorto.verHabHtml(h) || '<div class="view-detalle">Sin descripción.</div>'
      : `<div class="view-detalle"><span class="view-label">Qué hace</span>${esc(partes.descripcion || 'Sin descripción.')}</div>`}`;   // la descripción y el cuadro único de detalle (P361)
  $('#verhabbib-biblioteca').disabled = !v.editada;
  $('#verhabbib-agregar').hidden = v.modo === 'creep';
}
$('#verhabbib-x').onclick = () => { $('#scrim-ver-habbib').classList.remove('open'); verHab = null; };
$('#scrim-ver-habbib').addEventListener('mousedown', e => { if(e.target.id === 'scrim-ver-habbib') $('#verhabbib-x').click(); });
$('#verhabbib-agregar').onclick = () => {
  const sc = verHab && S.creeps.find(s => s.id === verHab.scId);
  if(!sc) return;
  const h = structuredClone(verHab.hab);
  sc.habilidades.push(h);
  $('#verhabbib-x').click();
  const bib = document.getElementById('scrim-biblioteca');
  if(bib) bib.classList.remove('open');
  renderAll();
  toast(`${h.nombre} agregada a ${sc.nombre || 'el creep'} (nivel ${sc.nivel || 1})${avisoJugador(h)}`);
};
$('#verhabbib-editar').onclick = () => {
  if(!verHab) return;
  const v = verHab;
  if(v.modo === 'creep'){ editarHabDeCreepBib(v.scId, v.habId); return; }   // la habilidad ya es del creep: se edita ahí mismo
  abrirEditorHabCreep(v.scId, null, {borrador: v.hab, alGuardar: () => { v.editada = true; renderVerHab(); }});
};
$('#verhabbib-biblioteca').onclick = () => {
  const sc = verHab && S.creeps.find(s => s.id === verHab.scId);
  if(sc && verHab.editada) proponerHabilidadABiblioteca(sc, verHab.hab);
};
// ⬆ Sube a la biblioteca una habilidad ya calculada (queda con valores fijos), marcada 🐾 de creep (o 🧙 si ya era de
// jugador). Si salió de otra (`bibOrigen`), pregunta si es una corrección o algo nuevo (comun/biblioteca.js).
function proponerHabilidadABiblioteca(sc, hab){ CreepEditor.subirHab(sc, hab, {alSubir: () => renderAll()}); }   // comun/creep-editor.js
// Ver una habilidad que ya está en un creep (las filas de la copia de un creep de la biblioteca): sin Agregar, porque ya es suya.
function verHabDeCreep(scId, habId){
  const sc = S.creeps.find(s => s.id === scId);
  const hab = sc && sc.habilidades.find(h => h.id === habId);
  if(!hab) return;
  verHab = {scId, ent: null, hab, editada: !!(verCreepBib && verCreepBib.habsEditadas.has(habId)), fija: false, modo: 'creep', habId};
  renderVerHab();
  $('#scrim-ver-habbib').classList.add('open');
}

/* Catálogo de habilidades para creeps (comun/skills-creep-base.js): se elige una, se calcula con el nivel del creep y se agrega.
   "Crear de cero" sigue abriendo el asistente paso a paso de siempre. */
// reemplazarId: si viene, lo que se elige NO se suma sino que pisa esa habilidad del creep (botón ↻ Reemplazar del visor).
function abrirCatalogoHabilidades(scId, reemplazarId){
  const sc = S.creeps.find(s => s.id === scId);
  if(!sc) return;
  CreepEditor.elegirDeBiblioteca(sc, {reemplazarId,   // comun/creep-editor.js (A6c)
    alCrearDeCero: viejaId => abrirEditorHabCreep(sc.id, viejaId),
    alVer: (datos, ent) => verHabBiblioteca(sc.id, datos, ent),
    alElegir: (h, viejaId) => { const msg = CreepEditor.ponerHab(sc, h, viejaId); renderAll(); toast(msg); }});
}
// Etiquetas de las habilidades de creeps, agrupadas por criterio: sirven de filtro en la biblioteca y de opciones al guardar.
const HABS_CREEP_GRUPOS = CreepEditor.HABS_CREEP_GRUPOS;
// Ídem para los creeps.
const CREEPS_GRUPOS = [
  {nombre: 'Escenario', tags: ['cuevas y minas', 'bosque', 'pradera', 'montañas', 'selva', 'desierto', 'pantano', 'tundra', 'ríos y lagos', 'costa', 'ciudad', 'alcantarillas', 'cripta', 'ruinas', 'bosque feérico', 'templo alienígena']},   // 🗺 los hábitats (dueño, 2026-12-11; «minas» → «cuevas y minas»)
  {nombre: 'Nivel', tags: ['nivel 1', 'nivel 2', 'nivel 3', 'nivel 4', 'nivel 5']},
  {nombre: 'Rol', tags: ['melee', 'tanque', 'asalto', 'rango', 'mágico', 'apoyo', 'debuffer']},
  {nombre: 'Tipo', tags: ['humano', 'humanoide', 'feérico', 'bestia', 'constructo', 'planta', 'no-muerto', 'elemental', 'alienígena', 'demonio', 'interdimensional', 'adefesio']},
  {nombre: 'Facción', tags: ['bandidos', 'bárbaros', 'guardia de la ciudad', 'piratas espaciales', 'cultistas', 'mercenarios']},
  {nombre: 'Tribu', tags: ['goblin', 'tribu goblin', 'kobold', 'tribu kobold', 'hombre cabra', 'clan cabruno']},
  {nombre: 'Mecánica', tags: ['trampas', 'sigilo']},
];

/* Catálogo de armas naturales (comun/armas-naturales-base.js): garras, colmillos, aguijones, tentáculos, aliento…
   Al elegir una se calcula con el nivel del creep y reemplaza su arma; el creep pasa a tener arma natural (suelta trofeo). */
function abrirCatalogoArmasNaturales(scId){
  const sc = S.creeps.find(s => s.id === scId);
  if(!sc) return;
  Biblioteca.abrir({
    tipo: 'armas_naturales', titulo: `Arma natural para ${sc.nombre || 'el creep'}`,
    base: typeof ARMAS_NATURALES_BASE !== 'undefined' ? ARMAS_NATURALES_BASE : [],
    subtitulo: e => ` · ${e.etiquetas.includes('pesada') ? 'pesada' : e.etiquetas.includes('ligera') ? 'ligera' : 'media'} · ${e.etiquetas.includes('a distancia') ? 'a distancia' : 'cuerpo a cuerpo'}`,
    alElegir: async datos => {
      if(Combatiente.armaEnMano(sc).nombre && !(await Confirmar.preguntar(`${sc.nombre || 'El creep'} ya tiene "${Combatiente.armaEnMano(sc).nombre}". ¿Reemplazarla por ${datos.nombre}?`, {titulo: 'Reemplazar arma', icono: '🐾', si: 'Reemplazar'}))) return;
      Combatiente.ponerArma(sc, armarArmaNatural(datos, sc.nivel));   // 🗡 reemplaza su arma por esta (un ítem de su lista)
      renderAll();
      toast(`${datos.nombre} equipada (arma natural, nivel ${sc.nivel || 1})`);
    },
    grupos: [
      {nombre: 'Parte del cuerpo', tags: ['garras', 'colmillos', 'aguijón', 'espinas', 'cuernos', 'cola', 'alas', 'patas', 'puños', 'tentáculos', 'pinzas', 'pico', 'lengua', 'enjambre', 'toque', 'aliento', 'escupitajo', 'hilo', 'energía', 'proyectil']},
      {nombre: 'Efecto al golpear', tags: ['Envenenar', 'Veneno severo', 'Sangrado', 'Rompe armadura', 'Aturdir', 'Derribar', 'Lisiado', 'Dejar rengo', 'Pajaritos', 'Inmovilizar', 'Agarrar', 'Empuje', 'Drena vida', 'Prende fuego', 'Ignora armadura', 'Ignora 1 de Res. crítico', 'Ceguera', 'sin efecto']},
      {nombre: 'Alcance', tags: ['cuerpo a cuerpo', 'a distancia']},
      {nombre: 'Potencia', tags: ['ligera', 'media', 'pesada']},
      {nombre: 'Tipo de daño', tags: ['cortante', 'perforante', 'contundente', 'elemental', 'mágico', 'ácido']},
    ],
  });
}

/* ---------- Ítems de creeps: asistente paso a paso (comun/asistente-item.js) ----------
   El ✎ del arma de un creep y "✎ Ítem custom" abren el mismo asistente que
   la ficha, con los números del creep (No2, Dmg, Rango, Defensa). Un arma
   reemplaza la del creep; el resto va a su equipo. */
function portadorCreep(scId){
  const sc = S.creeps.find(s => s.id === scId);
  if(!sc) return null;
  return {nombre: sc.nombre, nitros: creepNitrosMax(sc), dmg: creepStatValor(sc, 'dmg'), rango: creepStatValor(sc, 'rng'), def: creepDefensaEfectiva(sc)};
}

function cfgItemGM(){
  return {
    contexto: 'creep',
    elegirEstado: () => elegirEstadoDuelo(),   // el «+ Estado» de la Ejecución ✨ de un arma especial
    stats: [...CREEP_DERIVED_STATS.map(s => ({id: s.id, label: s.label})),
      ...['tipo1', 'tipo2', 'tipo3', 'tipo4'].map(id => ({id, label: `Res. crítico ${STAT_LABEL_GM[id]}`})),   // sin el Tipo 12 (2026-11-05)
      {id: 'armadmg', label: 'Defensa especial'},
      ...Object.entries(Combatiente.ELEMENTOS).map(([el, x]) => ({id: 'res' + el, label: x.etq}))],
    ejemplos: (tipoItem, t) => CATALOGO_EQUIPO.filter(it => String(it.tipoItem || '').startsWith('arma_') && num(it.tipoDado) === t).map(it => it.nombre),
  };
}

// 🗡 El arma del creep para el asistente de ítems (una copia del ítem de su lista) y de vuelta a su mano (docs/plan-inventario-creeps.md, paso 2).
function armaDeCreepComoDraft(sc){
  const {id, equipado, ...d} = structuredClone(Combatiente.armaEnMano(sc));
  return d;
}

// Si no dice si es natural, queda como era la que tenía (antes el arma suelta conservaba esa marca).
function ponerArmaEnCreep(sc, d){
  const antes = Combatiente.armaEnMano(sc);
  Combatiente.ponerArma(sc, {...d, natural: d.natural !== undefined ? d.natural === true : antes.natural});
}
/* ✋ Las dos manos de un creep (2026-11-03, dueño: «los creeps humanoides tienen dos manos, y en esas dos manos pueden tener armas o escudos o
   armas especiales o talismanes, y escudos en el antebrazo»). Con un arma de verdad en la mano, al equiparle otra pregunta: ¿en la otra mano
   (lleva las dos; la primera sigue siendo la principal) o reemplazando la que tiene? Después hace lugar si no le alcanzan las manos
   (hacerLugarEnManosCreep). Sin arma (o con un arma natural de bestia), la pone como siempre. → true si la equipó. */
async function equiparArmaCreepConManos(sc, d){
  const antes = Combatiente.armaPrincipal(sc);
  const real = antes && antes.nombre && antes.natural !== true;
  let modo = 'reemplazar';
  if(real){
    modo = await Confirmar.elegir(`${sc.nombre || 'El creep'} tiene ${antes.nombre} en la mano. ¿Dónde va ${d.nombre || 'el arma'}?`, {titulo: '✋ Las dos manos', icono: '🗡', no: 'Cancelar',
      opciones: [{valor: 'otra', texto: '✋ En la otra mano', detalle: `lleva las dos; ${antes.nombre} sigue siendo la principal`},
        {valor: 'reemplazar', texto: `🔁 Reemplazar ${antes.nombre}`, detalle: 'la nueva queda en su lugar'}]});
    if(!modo) return false;
  }
  if(modo === 'otra'){
    const nuevo = Combatiente.sumarArmaEnMano(sc, {...d, natural: false});
    if(!(await hacerLugarEnManosCreep(sc, nuevo))){ sc.equipo = sc.equipo.filter(e => e !== nuevo); return false; }
    return true;
  }
  ponerArmaEnCreep(sc, d);
  const nueva = Combatiente.armaPrincipal(sc);
  if(nueva && !(await hacerLugarEnManosCreep(sc, nueva, true))) return true;   // (la que reemplazó ya se fue: igual queda equipada)
  return true;
}
/* Si lo puesto en las manos pasa de 2 (lo natural y el escudo atado al antebrazo no cuentan), guarda lo que haga falta: si hay una sola cosa para
   guardar, la guarda avisando; si hay varias, pregunta cuál. `obligado`: no se puede cancelar (ya se reemplazó algo). → false si el GM canceló. */
async function hacerLugarEnManosCreep(sc, nuevo, obligado){
  for(let r = Combatiente.sobraEnManos(sc, nuevo); r.exceso > 0; r = Combatiente.sobraEnManos(sc, nuevo)){
    if(!r.candidatos.length) return true;
    let elegido = r.candidatos[0];
    if(r.candidatos.length > 1){
      const id = await Confirmar.elegir(`${sc.nombre || 'El creep'} no tiene manos libres para ${nuevo.nombre || 'esto'}. ¿Qué guarda?`, {titulo: '✋ Las manos ocupadas', icono: '🎒', no: obligado ? 'Guardar lo último' : 'Cancelar',
        opciones: r.candidatos.map(e => ({valor: e.id, texto: `🎒 Guardar ${e.nombre}`, detalle: 'queda guardado: no da bonos ni para'}))});
      if(!id && !obligado) return false;
      elegido = (id && r.candidatos.find(e => e.id === id)) || r.candidatos[r.candidatos.length - 1];   // (obligado y sin elegir: lo último de la mano)
    }
    elegido.equipado = false;
    aplicarModsEquipo(sc, elegido.mods, -1);
    toast(`🎒 ${elegido.nombre}: guardado (no le alcanzaban las manos)`);
  }
  return true;
}
// La marca «arma natural» (el formulario del creep): va en el ítem de su mano.
function marcarArmaNatural(sc, si){
  const a = Combatiente.armaPrincipal(sc);
  if(a) a.natural = !!si; else if(si) Combatiente.ponerArma(sc, {nombre: '', natural: true});
}
/* 🐾 Al marcar el arma como natural (o equiparle un arma a un creep que la tiene marcada), ofrecer cambiarle el nombre (2026-10-26, dueño:
   «una bestia equipada con un arma del catálogo, marcada como natural, que al marcarla se le pueda poner garras, colmillos, cuernos…»).
   Guarda el nombre del catálogo en `nombreOriginal`: con eso se sigue sabiendo cuánto vale (el trofeo, comun/combate-fin.js). */
const NOMBRES_NATURALES = ['Garras', 'Colmillos', 'Dientes', 'Cuernos', 'Pinzas', 'Aguijón', 'Cola', 'Pico', 'Puños', 'Tentáculos'];
async function renombrarArmaNatural(scId){
  const sc = S.creeps.find(s => s.id === scId);
  const a = sc && Combatiente.armaPrincipal(sc);
  if(!a || !a.natural) return;
  const nombre = await Confirmar.texto(`El arma de ${sc.nombre} es parte de su cuerpo: sigue con los mismos números y efectos, solo cambia cómo se llama. Vacío = dejarla como está.`,
    {titulo: '¿Cómo se llama su arma natural?', icono: '🐾', valor: a.nombre || '', sugerencias: NOMBRES_NATURALES, si: 'Ponerle ese nombre', no: 'Dejarla así'});
  if(!nombre || nombre === a.nombre) return;
  if(a.nombre && !a.nombreOriginal) a.nombreOriginal = a.nombre;
  a.nombre = nombre;
  renderAll();
  toast(`🐾 Ahora se llama ${nombre}`);
}

// Pieza de equipo (no arma): la Defensa va aparte, como en CATALOGO_EQUIPO.
function ponerEquipoEnCreep(sc, d){
  const def = (d.mods || []).filter(m => m.stat === 'def').reduce((a, m) => a + num(m.val), 0);
  const mods = (d.mods || []).filter(m => m.stat !== 'def');
  aplicarModsEquipo(sc, mods, 1);   // (la Defensa se suma en vivo: paso 3)
  sc.equipo = sc.equipo || [];
  sc.equipo.push({id: uid(), nombre: d.nombre, tipoItem: d.tipoItem, def, peso: num(d.peso), mods, detalle: d.detalle || '', ...(d.antebrazo ? {antebrazo: true} : {}), ...CreepCalculo.magiaDeItem(d)});   // peso: un escudo para con su peso (2026-10-13)
  actualizarArmaduraTipo(sc);
  if(modsAfectanHp(mods)) actualizarHpMaxPorCon(sc);
}

function itemComoEntradaCatalogoGM(d){
  const esArma = String(d.tipoItem).startsWith('arma_') && !d.especial;
  return {
    id: 'new-' + slugItemCatalogo(d.nombre), nombre: d.nombre, tier: d.tier || 'A definir', imagen: '',
    tipoItem: d.tipoItem, peso: num(d.peso), ranuras: num(d.ranuras), precioCompra: num(d.precioCompra),
    ...(esArma ? {tipoDado: d.tipoDado, danoFijo: num(d.danoFijo), danoAmplificado: num(d.danoAmplificado), armaDeRango: !!d.armaDeRango, efectosGolpe: d.efectosGolpe || []} : {}),
    unidades: d.tipoItem === 'consumibles' ? Math.max(1, Math.round(num(d.unidades)) || 1) : 1, cargaMax: 0, consumible: d.tipoItem === 'consumibles', curahp: 0, escalaTipos: ESCALA_TIPOS,
    ...(d.consumoAMano ? {consumoAMano: true} : {}),   // ✋ un consumible propio: el efecto lo resuelve la mesa (comun/asistente-item.js)
    mods: d.mods || [], detalle: d.detalle || '', descripcionNarrativa: d.descripcionNarrativa || '', ...CreepCalculo.magiaDeItem(d),
  };
}

function abrirEditorArmaCreep(scId){
  const sc = S.creeps.find(s => s.id === scId);
  if(!sc) return;
  AsistenteItem.abrir({...cfgItemGM(),
    titulo: `Arma de ${sc.nombre}`,
    nuevo: false,
    fijarCategoria: true,
    sinEspecial: true,   // una varita no es el arma del creep: va a su equipo («✎ Ítem custom» o Equipar)
    draft: armaDeCreepComoDraft(sc),
    portador: () => portadorCreep(scId),
    tiers: Object.keys(TIER_COLOR),
    botones: [{texto: '⬆ Subir al catálogo', alCatalogo: true, accion: d => EditarItem.subir(d, {catalogo: catalogoGMCompleto(), alSubir: () => cargarItemsSubidosGM()})}],
    onGuardar: d => {
      const actual = S.creeps.find(s => s.id === scId);
      if(!actual){ toast('Ese creep ya no está'); return true; }
      ponerArmaEnCreep(actual, d);
      renderAll();
      toast('Arma actualizada');
      return true;
    },
  });
}

// Ítem nuevo hecho por el GM: se equipa a un creep y/o se publica en el catálogo.
function abrirItemCustomGM(){
  const opciones = [{v: '', l: '— ninguno (solo para el catálogo) —'}, ...creepsReales().map(sc => ({v: sc.id, l: sc.nombre}))];
  const valor = creepsReales().some(sc => sc.id === equipandoCreepId) ? equipandoCreepId : (creepsReales()[0] ? creepsReales()[0].id : '');
  AsistenteItem.abrir({...cfgItemGM(),
    titulo: 'Ítem custom',
    nuevo: true,
    draft: {tier: 'A definir', peso: 0},
    destinos: {label: 'Equipar a', opciones, valor, sinConsumible: true, nota: 'Un arma reemplaza la del creep; lo demás se suma a su equipo. Si no lo equipás a nadie, igual lo podés publicar en el catálogo desde el último paso.'},
    portador: portadorCreep,
    tiers: Object.keys(TIER_COLOR),
    conPrecio: true,
    conRanuras: true,
    textoGuardar: 'Crear y equipar',
    // ✋ (cola 2026-11-27) Un consumible propio: sin «Equipar a» ni el Tier, y el botón dice lo que hace (pasa a 🤝 Dar a un jugador).
    textoConsumible: 'Crear y dar a un jugador', tiersSinConsumible: true,
    botones: [{
      texto: '⬆ Subir al catálogo', alCatalogo: true,   // 🚫 no se muestra con un consumible a mano (P317)
      accion: d => publicarEnCatalogoGM(itemComoEntradaCatalogoGM(d)),
    }],
    onGuardar: (d, scId) => {
      // ✋ Un consumible propio no va al equipo de un creep (su cinturón usa los del catálogo) ni al catálogo (P317): se da a un jugador.
      // (2026-11-27) En vez de solo avisar, pasa directo a 🤝 Dar a un jugador con el consumible ya en la lista (con sus unidades y su 🎲 tirada):
      // así no hay que volver a armarlo ahí (P284 (1): «avisa y deja dárselo a un jugador»).
      if(d.tipoItem === 'consumibles'){
        if(!(fbMiembro && fbMiembro.gm)){ toast('Un consumible propio no se le equipa a un creep: lo da el GM con 🤝 Dar a un jugador'); return false; }
        const item = structuredClone(d), n = Math.max(1, Math.round(Number(d.unidades) || 1));
        delete item.id; item.equipado = false; item.consumible = true; item.unidades = 1;
        setTimeout(() => abrirDarJugadorGM({nuevo: item, n}), 0);
        toast('Un consumible propio no se le equipa a un creep: elegí a qué jugador dárselo (los consumibles a mano son de la partida: no van al catálogo)');
        return true;
      }
      const sc = S.creeps.find(s => s.id === scId);
      if(!sc){ toast('Elegí a qué creep equiparlo (paso 1), o publicalo con "Agregar al catálogo"'); return false; }
      if(CreepCalculo.vaAlEquipo(d)){ ponerEquipoEnCreep(sc, d); const nuevo = sc.equipo[sc.equipo.length - 1]; hacerLugarEnManosCreep(sc, nuevo, true).then(() => renderAll()); }   // (una varita va al equipo; ✋ hace lugar)
      else equiparArmaCreepConManos(sc, d).then(ok => { if(ok && Combatiente.armaEnMano(sc).natural) setTimeout(() => renombrarArmaNatural(sc.id), 0); renderAll(); });   // ✋ 🐾
      toast(`${sc.nombre} equipado con ${d.nombre}`);
      registrarEvento(`✎ Ítem custom: ${sc.nombre} equipado con ${d.nombre}`);
      renderAll();
      return true;
    },
  });
}

// Daño del arma del creep: si trae efectos al golpear, van resaltados a la
// Mesa (y los que dependen de suerte abren el pop-up para tirar).
function efectosAlPegarCreep(sc){
  EfectosGolpe.alPegar({
    arma: `${sc.nombre} · ${Combatiente.armaEnMano(sc).nombre || 'arma'}`,
    efectos: Combatiente.armaEnMano(sc).efectosGolpe,
    publicar: linea => {
      registrarEvento(`⚠ ${linea.origen}: ${linea.formula.replace(/\n/g, ' · ')}`);
      if(!fbDb || !fbUsuario || !fbMiembro) return;
      fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: String(sc.nombre || '').slice(0, 60),
        origen: linea.origen.slice(0, 120), formula: linea.formula.slice(0, 900),
        rolls: linea.rolls.slice(0, 100), mod: 0, total: 0, desde: 'efecto-gm',
        cuando: firebase.firestore.FieldValue.serverTimestamp(),
      }).catch(err => console.error('No se pudieron publicar los efectos en la Mesa:', err));
    },
  });
}

function verCreep(id){
  const sc = S.creeps.find(x => x.id === id);
  if(!sc) return;
  verCreepDatos(sc, false);
}
/* Ver un creep de la biblioteca (todavía no está en la mesa): se arma una copia con los valores por defecto y se muestra
   con todo el detalle. La copia es un borrador (`_borrador`, ver creepsReales) que vive mientras la ventana está abierta:
   desde ahí se puede Agregar a la mesa, ✎ Editar (la ficha completa de siempre) y, ya editado, 📚 Biblioteca para proponer
   esa versión. Cada habilidad tiene además su propio Ver, ✎ y 📚. Al cerrar, el borrador se descarta. */
let verCreepBib = null;   // {id, ent, editado, habsEditadas:Set, editando, listaAbierta}
function descartarBorradorCreep(){
  S.creeps = S.creeps.filter(sc => !sc._borrador);
  verCreepBib = null;
}
function verCreepDeBiblioteca(datos, ent){
  descartarBorradorCreep();
  const sc = Object.assign(creepBaseGuardado(), structuredClone(datos), {id: uid(), _borrador: true});
  sc.habilidades = (sc.habilidades || []).map(h => ({...h, id: uid()}));
  sc.estados = (sc.estados || []).map(es => ({...es, id: uid()}));
  sc.nitros = creepNitrosMax(sc);   // en la vista previa, con los No2 llenos
  S.creeps.push(sc);
  verCreepBib = {id: sc.id, ent, editado: false, habsEditadas: new Set(), editando: false, listaAbierta: false};
  verCreepDatos(sc, true);
}
function borradorCreep(){ return verCreepBib && S.creeps.find(s => s.id === verCreepBib.id); }
function cerrarVerCreep(){
  $('#scrim-view').classList.remove('open');
  if(verCreepBib && !verCreepBib.editando) descartarBorradorCreep();
}
// Lo que se vuelve a mostrar al terminar de editar el creep (la ventana de Ver y la lista de la biblioteca de atrás).
function volverAVerCreepBib(){
  const v = verCreepBib, sc = borradorCreep();
  if(!v) return;
  v.editando = false;
  if(!sc){ verCreepBib = null; return; }
  v.editado = true;
  const bib = document.getElementById('scrim-biblioteca');
  if(bib && v.listaAbierta) bib.classList.add('open');
  verCreepDatos(sc, true);
}
function datosLimpiosDelBorrador(sc){
  const d = structuredClone(sc);
  delete d._borrador;
  return d;
}
$('#view-editar').onclick = () => {
  if(verCreepMesaId && !verCreepBib){   // creep de la mesa: se abre su ficha completa (editable)
    const id = verCreepMesaId;
    $('#scrim-view').classList.remove('open');
    abrirEditarCreep(id);
    return;
  }
  const sc = borradorCreep();
  if(!sc) return;
  const bib = document.getElementById('scrim-biblioteca');
  verCreepBib.listaAbierta = !!(bib && bib.classList.contains('open'));
  if(bib) bib.classList.remove('open');   // la ficha completa va por debajo de la lista: se esconde mientras se edita
  verCreepBib.editando = true;
  $('#scrim-view').classList.remove('open');
  abrirEditarCreep(sc.id);
};
$('#view-agregar').onclick = () => {
  const sc = borradorCreep();
  if(!sc) return;
  const ent = verCreepBib && verCreepBib.ent;
  agregarCreepDeBiblioteca(datosLimpiosDelBorrador(sc), ent ? {id: ent.id, version: ent.version} : null);
  const bib = document.getElementById('scrim-biblioteca');
  if(bib) bib.classList.remove('open');
  cerrarVerCreep();
};
$('#view-biblioteca').onclick = () => {
  const sc = borradorCreep();
  const ent = verCreepBib && verCreepBib.ent;
  if(sc && verCreepBib.editado) guardarCreepEnBiblioteca(sc, ent ? {id: ent.id, version: ent.version} : null);
};
$('#view-body').addEventListener('click', e => {
  const b = e.target.closest('[data-vc-hab]');
  const sc = borradorCreep();
  if(!b || !sc) return;
  const hab = sc.habilidades.find(h => h.id === b.dataset.vcId);
  if(!hab) return;
  if(b.dataset.vcHab === 'ver') verHabDeCreep(sc.id, hab.id);
  else if(b.dataset.vcHab === 'editar') editarHabDeCreepBib(sc.id, hab.id);
  else if(b.dataset.vcHab === 'bib') proponerHabilidadABiblioteca(sc, hab);
});
function editarHabDeCreepBib(scId, habId){
  abrirEditorHabCreep(scId, habId, {encima: true, alGuardar: () => {
    const sc = borradorCreep();
    if(!sc) return;
    verCreepBib.habsEditadas.add(habId);
    verCreepBib.editado = true;
    if(verHab && verHab.habId === habId){ verHab.editada = true; renderVerHab(); }
    verCreepDatos(sc, true);
  }});
}
let verCreepMesaId = null;   // el creep de la mesa que se está viendo (para el botón ✎ Editar)
function verCreepDatos(sc, completo){
  // El dibujo es común (comun/creep-lupa.js, A6a: el mapa muestra el mismo); acá, para un creep de la biblioteca, la lista de
  // habilidades con sus botones (Ver, ✎ Editar, 📚 Biblioteca).
  const habsCompleto = completo
    ? (sc.habilidades.length ? sc.habilidades.map(h => `<div class="vc-equipo">
            <div class="equipo-item-top"><span class="equipado-nombre">${esc(h.nombre || '(sin nombre)')}</span>
              <span class="vc-hab-acc">
                <button type="button" class="btn ghost" data-vc-hab="ver" data-vc-id="${esc(h.id)}" title="Ver la habilidad en detalle">👁 Ver</button>
                <button type="button" class="btn ghost" data-vc-hab="editar" data-vc-id="${esc(h.id)}" title="Editar esta habilidad (solo en esta copia del creep)">✎ Editar</button>
                <button type="button" class="btn ghost" data-vc-hab="bib" data-vc-id="${esc(h.id)}"${verCreepBib && verCreepBib.habsEditadas.has(h.id) ? '' : ' disabled'} title="${verCreepBib && verCreepBib.habsEditadas.has(h.id) ? 'Proponer tu versión de esta habilidad a la biblioteca' : 'Editá la habilidad para poder proponer tu versión'}">📚 Biblioteca</button>
              </span></div>
            <div class="equipo-item-meta">${esc([costoHabCreepTxt(sc, h), num(h.cd) > 0 ? `CD ${fmt(num(h.cd))}` : '', h.cdArranca ? 'lenta (arranca en cooldown)' : ''].filter(Boolean).join(' · '))}</div>
            ${(typeof ItemCorto !== 'undefined' && ItemCorto.descripcion ? ItemCorto.descripcion(h) : h.detalle) ? `<div class="arma-detalle">${esc(typeof ItemCorto !== 'undefined' && ItemCorto.descripcion ? ItemCorto.descripcion(h) : h.detalle)}</div>` : ''}${typeof ItemCorto !== 'undefined' && ItemCorto.reglasHtml ? ItemCorto.reglasHtml(h, {plegable: true}) : ''}</div>`).join('') : '<div class="hint">Sin habilidades.</div>')
    : undefined;
  const v = CreepLupa.verCreep(sc, {habilidades: habsCompleto});
  $('#view-title-header').textContent = v.titulo;
  $('#view-body').innerHTML = v.html;
  $('#scrim-view').classList.toggle('desde-biblioteca', !!completo);   // por encima de la ventana de la biblioteca
  // Un creep de la mesa (no una copia de la biblioteca): el pie trae solo «✎ Editar», que abre la ficha completa para modificar los stats a mano.
  const enMesa = !completo && !sc._borrador;
  verCreepMesaId = enMesa ? sc.id : null;
  $('#view-pie').hidden = !(completo || enMesa);
  ['view-biblioteca', 'view-agregar'].forEach(id => { const b = $('#' + id); if(b) b.style.display = enMesa ? 'none' : ''; });
  $('#view-biblioteca').disabled = !(completo && verCreepBib && verCreepBib.editado);
  $('#scrim-view').classList.add('open');
}

let viendoEstadoCreep = null; // {scId, esId}

function abrirVerEstadoCreep(scId, esId){
  const sc = S.creeps.find(s => s.id === scId);
  const es = sc && sc.estados.find(x => x.id === esId);
  if(!es) return;
  viendoEstadoCreep = {scId, esId};
  const stacks = Math.max(1, num(es.stacks) || 1);
  const hpTotal = num(es.hpTurno) * stacks;
  const linea = (label, val) => (val === '' || val === null || val === undefined) ? '' : `<div class="view-line"><span class="view-label">${esc(label)}</span><span class="view-value">${esc(val)}</span></div>`;
  $('#verestado-nombre').textContent = es.nombre || 'Sin nombre';
  $('#verestado-body').innerHTML = [
    linea('Turnos restantes', Combatiente.hastaTxt(es) ? `Se va solo: ${Combatiente.hastaTxt(es)}` : es.permanente ? 'No vence' : fmt(num(es.turnos))),
    linea('Stacks', fmt(stacks)),
    linea('HP por turno', hpTotal ? `${hpTotal>=0?'+':''}${fmt(hpTotal)}` : ''),
    linea('Activo', es.activo === false ? 'No' : 'Sí'),
    (es.mods||[]).length ? linea('Modificadores', es.mods.map(m => `${ATTR_LABELS[m.stat]||m.stat} ${num(m.val)>0?'+':''}${fmt(num(m.val))}`).join(', ')) : '',
    es.detalle ? `<div class="view-detalle"><span class="view-label">Detalle</span>${esc(es.detalle)}</div>` : '',
  ].filter(Boolean).join('');
  $('#scrim-ver-estado').classList.add('open');
}

// El editor de un estado de creep es común (comun/creep-editor.js, A6c, 2026-10-02), en la ventana común paso a paso, con sus "Mis presets".
const editorEstadoCreep = CreepEditor.crearEstado(document.body, {
  creep: scId => S.creeps.find(s => s.id === scId),
  guardar: (scId, aplicar) => { const sc = S.creeps.find(s => s.id === scId); if(sc){ aplicar(sc); renderAll(); } },
  personalizados: () => (S.estadosPersonalizados = S.estadosPersonalizados || []),
  guardarPresets: lista => { S.estadosPersonalizados = lista; PresetsGM.guardar(lista); },   // en la partida (comun/presets-gm.js)
  toast: m => toast(m),
});
// esId vacío = un estado nuevo; inicial = lo del asistente de estados ("formulario completo").
function abrirEditorEstadoCreep(scId, esId, inicial){ editorEstadoCreep.abrir(scId, esId, inicial); }

// Vida extra / Vida extra: cambiar el valor a mano (número, +N/−N o «max N»): comun/combatiente.js.
function escudoParsear(txt, actual, max){ return Combatiente.escudoParsear(txt, actual, max); }

function estadoHtml(scId, es){
  const stacks = Math.max(1, num(es.stacks) || 1);
  const hpTotal = num(es.hpTurno) * stacks;
  const efectoTxt = es.detalle ? es.detalle : (hpTotal ? `${hpTotal>=0?'+':''}${fmt(hpTotal)} HP/turno` : 'Sin efecto numérico');
  const escudoBtns = (es.escudoMagicoActual !== undefined || num(es.escudoMagico) > 0) ? `<button class="rm" data-escudo="${scId}:${es.id}:-1" title="Un punto menos de escudo">−</button><button class="rm" data-escudo="${scId}:${es.id}:set" style="width:auto;padding:0 6px" title="Escribir el valor (número, +N, -N; en un escudo, «max N» cambia el máximo)">${es.excedenteVida ? '❤+' + fmt(num(es.escudoMagicoActual ?? es.escudoMagico)) + (es.excedenteTope ? '/' + fmt(num(es.excedenteTope)) : '') : '🛡' + fmt(num(es.escudoMagicoActual ?? es.escudoMagico)) + '/' + fmt(num(es.escudoMagico))}</button><button class="rm" data-escudo="${scId}:${es.id}:1" title="Un punto más de escudo">+</button>` : '';
  return `<div class="estado-compacto estado-${es.polaridad||'otro'}">
    <div class="estado-compacto-info">
      <div class="estado-compacto-nombre">${esc(es.nombre || '(sin nombre)')}</div>
      <div class="estado-compacto-meta">${esc(efectoTxt)} · ${fmt(num(es.turnos))} turno(s)</div>
    </div>
    ${escudoBtns}
    <button class="rm" data-editarestado="${scId}:${es.id}" title="Editar">✎</button>
    <button class="rm" data-rmestado="${scId}:${es.id}">×</button>
  </div>`;
}

function habHtml(sc, h){
  const scId = sc.id;
  const bloqueo = bloqueoHabCreep(sc, h);
  const bloqueado = !!bloqueo;
  const costo = costoNitrosHabCreep(sc, h);
  const estadoTxt = bloqueo || `Disponible · ${costoHabCreepTxt(sc, h)}`;

  return `<div class="hab" data-habid="${h.id}">
    <div class="hab-top">
      <input class="hn" data-habf="nombre" data-scid="${scId}" data-habid="${h.id}" value="${esc(h.nombre)}" placeholder="Nombre">
      <div class="dur">
        <span class="durlabel">CD</span>
        <input type="number" data-habf="cd" data-scid="${scId}" data-habid="${h.id}" value="${h.cd||0}" min="0" title="Turnos de reutilización. 0 = sin cooldown">
      </div>
      ${etiquetaModoCreep(h)}<button class="rm" data-duelohabcreep="${scId}:${h.id}" title="Ejecución: cómo se juega esta habilidad">✨</button>
      <button class="rm" data-edithab="${scId}:${h.id}" title="Editar">✎</button>
      <button class="rm" data-rmhab="${scId}:${h.id}">×</button>
    </div>
    ${(d => `<div class="hab-detalle-text${d ? '' : ' vacio'}">${d ? esc(d) : 'Sin detalle — tocá ✎ para escribir uno.'}</div>`)(typeof ItemCorto !== 'undefined' && ItemCorto.descripcion ? ItemCorto.descripcion(h) : h.detalle)}
    ${typeof ItemCorto !== 'undefined' && ItemCorto.reglasHtml ? ItemCorto.reglasHtml(h, {plegable: true}) : ''}
    <div class="hab-bottom">
      <span class="hab-estado ${bloqueado?'cd':'ok'}">${esc(estadoTxt)}</span>
      <button class="hab-ejecutar" data-ejecutar="${scId}:${h.id}" ${bloqueado?'disabled':''}>${botonHabCreepTxt(h)}</button>
      ${botonSegundaHabCreep(h, S.creeps.find(x => x.id === scId))}
      ${cdControlesHtml(S.creeps.find(x => x.id === scId) || {id: scId}, h)}
    </div>
  </div>`;
}

