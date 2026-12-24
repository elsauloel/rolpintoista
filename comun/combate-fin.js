/* =========================================================
   COMBATE-FIN — el fin del combate del GM: el reporte «Batalla terminada» (XP, oro, despojos, quién cobra) y el botín para
   despojar (2026-10-02, hoja de ruta A6a)
   Copiado tal cual de gm-toolset/js/08 (todo el reporte y publicarRecompensas) y js/09 (renderBotinGM, despojarBotin). Lo que
   en GM Tools era una variable suelta (combateRep, xpContarEscapados, botinGM) ahora es un estado que se pasa (`rep`, `st`), así
   lo usan igual GM Tools y el mapa del GM.
   - nuevo() → rep: el estado del reporte. contarEscapados vive adentro (antes xpContarEscapados).
   - generar(rep, creeps, cat) → {filas, xpTotal}; calcularReparto(rep, r); itemsPublicables(rep, r). `creeps` = los creeps de la
     partida (forma de GM Tools), `cat` = el catálogo en la forma del equipo de un creep (itemParaCreep).
   - creepsEnMapa() → Set de los creeps con token en el mapa publicado (más los que se fueron por un Town portal en combate, `.portal`); jugadores(previos) → los personajes con su estado y su XP (`xp: {nivel, exp}`, leída de la ficha; `progresoXp`).
   - vista(rep, creeps, cat) → {html, publicar: 'oculto'|'activo'|'inactivo', faltanJugadores}: el cuerpo de la ventana.
   - cambio(rep, t) / clic(rep, b, raiz, creeps, cat): lo que hacen sus controles (data-rep-*), → true | {ver: ítem} | {toast}.
   - publicar(rep, {creeps, cat, combateActual, confirmar, alEmpezar}) → null (canceló) | {error} | {ok, items, filas}.
   - Botín: nuevoBotin() → st; botinVista(st) → {html, boton}; botinCambio(st, t); botinItem(st, id); jugadoresBotin();
     despojar(st, {combateActual, confirmar, alEmpezar}) → null | {error} | {ok, mensaje}.
   - lineaVerde(origen, formula): la línea verde de la Mesa (desde 'recompensa').
   Las ventanas (dónde se muestran, Ver de un ítem, toasts, marcar los creeps recompensados) las pone cada pantalla.
   Necesita sesion.js (fbDb, fbRutaCampana, fbUsuario, fbMiembro), creep-calculo.js, items-subidos.js (sinAviso) y recibidos.js (la cuenta de niveles).
   ========================================================= */
const CombateFin = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n*100)/100;
  const esc = s => String(s??'').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const K = CreepCalculo;

  // XP base por nivel: 40 × nivel, más un bonus escalonado que crece con
  // el nivel (progresión triangular: 5 × nivel × (nivel-1)). Da 40/90/150
  // para nivel 1/2/3 — coincide con el ejemplo original. Para nivel 4 da
  // 220 en vez de los 200 del ejemplo (que no encajaba con la progresión
  // de los niveles anteriores); queda para ajustar junto con el resto
  // del sistema de recompensas en una próxima iteración.
  function xpBasePorNivel(nivel){
    const n = Math.max(1, num(nivel) || 1);
    return 40 * n + 5 * n * (n - 1);
  }
  /* ⭐ La XP de un creep, repartida en sus partes (P237, dueño, 2026-10-31: «que esté distribuida en nivel de creep, cantidad de habilidades,
     habilidades pasivas, equipo; que cada elemento que se le sume, sume un poquito más de experiencia… todos los creeps tengan por estándar una
     habilidad pasiva… si un GM le quiere agregar una pasiva más, está bien, solo que ese creep va a dar más experiencia»; «podemos partir de ahí»).
     Un creep ESTÁNDAR de su nivel da lo de xpBasePorNivel, partido así: 50 % el nivel; 35 % entre sus habilidades y pasivas (cada una vale lo
     mismo: estándar = nivel + 1 habilidades y 1 pasiva); 15 % el equipo puesto, en puntos (Común 1, Buena 2, Raro 3, Excepcional 4, Legendario 5;
     el arma cuenta; estándar N1 3 · N2 5 · N3 7 · N4 8 · N5 10, +2 por nivel después). Lo de más suma su parte y lo de menos resta.
     Atributos y jefe (dueño, el mismo día: «los puntos de atributo además pueden sumar… y el jefe da un 25 % más»): el 50 % del nivel se reparte
     entre los puntos de atributo del presupuesto (33 + 3 por nivel, CreepCalculo.presupuesto); cada punto de más o de menos suma o resta esa
     parte. Un jefe da el total × 1,25. */
  const XP_PARTE = {nivel: 0.5, habilidades: 0.35, equipo: 0.15};
  const PUNTOS_TIER = {'Común': 1, 'Buena Calidad': 2, 'Raro': 3, 'Excepcional': 4, 'Legendario': 5};
  const EQUIPO_ESTANDAR = [3, 5, 7, 8, 10];
  const equipoEstandar = n => n <= 5 ? EQUIPO_ESTANDAR[n - 1] : 10 + 2 * (n - 5);
  const habsEstandar = n => n + 1;
  function puntosEquipo(sc){
    const puestas = (typeof Combatiente !== 'undefined' && Combatiente.equipoPuesto ? Combatiente.equipoPuesto(sc) : (sc.equipo || []).filter(it => it && it.equipado !== false))
      .filter(it => String(it.nombre || '').trim());   // (una pieza sin nombre es el lugar vacío del arma, no equipo)
    // Una pieza sin calidad guardada (las de muchos creeps solo traen el nombre) toma la del ítem del catálogo con ese nombre.
    const cat = typeof CATALOGO_BASE !== 'undefined' && Array.isArray(CATALOGO_BASE) ? CATALOGO_BASE : [];
    const tierDe = it => it.tier || ((cat.find(c => c && c.nombre === it.nombre) || {}).tier);
    let pts = puestas.reduce((a, it) => a + (PUNTOS_TIER[tierDe(it)] || 1), 0);
    // Un creep viejo con el arma suelta (sin pieza en el equipo): cuenta como una Común.
    if(!puestas.some(it => /^arma_/.test(String(it.tipoItem || ''))) && String(sc.armaNombre || '').trim()) pts += 1;
    return pts;
  }
  const XP_JEFE = 1.25;
  function xpDeCreep(sc){
    const n = Math.max(1, Math.round(num(sc && sc.nivel)) || 1), base = xpBasePorNivel(n);
    const habs = (sc.habilidades || []).filter(Boolean).length, pas = (sc.pasivas || []).filter(Boolean).length, pts = puntosEquipo(sc);
    const unidad = base * XP_PARTE.habilidades / (habsEstandar(n) + 1), punto = base * XP_PARTE.equipo / equipoEstandar(n);
    const attrEst = 33 + 3 * (n - 1), attrs = ['con', 'fue', 'agl', 'des', 'esp'].reduce((a, k) => a + num(sc && sc[k]), 0);
    const porAttr = base * XP_PARTE.nivel / attrEst;
    const partes = {nivel: base * XP_PARTE.nivel, atributos: porAttr * (attrs - attrEst), habilidades: unidad * habs, pasivas: unidad * pas, equipo: punto * pts};
    const suma = partes.nivel + partes.atributos + partes.habilidades + partes.pasivas + partes.equipo, jefe = !!(sc && sc.jefe);
    const total = Math.max(1, Math.round(suma * (jefe ? XP_JEFE : 1)));
    return {total, base, n, habs, pas, pts, attrs, jefe, unidad, punto, porAttr, partes, estandar: {habs: habsEstandar(n), pas: 1, pts: equipoEstandar(n), attrs: attrEst}};
  }
  // El desglose en palabras (el paso Recompensas del asistente de creeps).
  function xpDesgloseTxt(x){
    const r = v => Math.round(v * 10) / 10, dif = (v, e) => v === e ? 'el estándar' : v > e ? `${v - e} de más` : `${e - v} de menos`;
    const l = [`nivel ${x.n}: ${r(x.partes.nivel)}`];
    if(x.attrs !== x.estandar.attrs) l.push(`${x.attrs} puntos de atributo (${dif(x.attrs, x.estandar.attrs)}): ${x.partes.atributos > 0 ? '+' : ''}${r(x.partes.atributos)}`);
    l.push(`${x.habs} habilidad${x.habs === 1 ? '' : 'es'} (${dif(x.habs, x.estandar.habs)}): ${r(x.partes.habilidades)}`,
      `${x.pas} pasiva${x.pas === 1 ? '' : 's'} (${dif(x.pas, 1)}): ${r(x.partes.pasivas)}`,
      `equipo ${x.pts} punto${x.pts === 1 ? '' : 's'} (${dif(x.pts, x.estandar.pts)}): ${r(x.partes.equipo)}`);
    if(x.jefe) l.push(`jefe: × ${String(XP_JEFE).replace('.', ',')}`);
    return l;
  }
  // XP que da un creep que escapó, sobre la que daría derrotado.
  const XP_ESCAPO_PCT = 0.2;
  const FACTOR_XP_ESTADO = {'en pie': 1, inconsciente: 0.25, muerto: 0};

  /* ---------- Reporte del combate: XP, oro, ítems y jugadores; se publica a las fichas ----------
     El GM revisa y ajusta (ítems, XP, oro, quién cobra) y publica: cada jugador recibe su XP y su oro solos en la
     ficha (campanas/<id>/recompensas) y los ítems quedan en el botín para tomarlos (campanas/<id>/botin). */
  function nuevo(){ return {oro: {}, drops: {}, extra: {}, xpPorJugador: null, ddePorJugador: null, quitados: new Set(), extras: [], jugadores: null, cargando: false, publicando: false, enMapa: null, contarEscapados: true, paso: 'equipo', ocultosDespojos: true, simulacion: false, simCae: {}, escapoMarca: {}}; }

  /* Solo cuentan para la recompensa los creeps que tienen un token vinculado en el MAPA PUBLICADO (el que ven los jugadores):
     puede haber muchos creeps armados de antemano que no están en la pelea. Devuelve el Set de sus ids. */
  async function creepsEnMapa(){
    await EscalaCalidad.leer();   // el nivel del grupo, para la calidad de lo que se sortea y el aviso (N41)
    const act = await fbDb.doc(fbRutaCampana('mapa/activo')).get();
    const mapaId = act.exists && act.data().mapaId ? act.data().mapaId : '_principal';
    const ruta = mapaId === '_principal' ? 'tokens' : `mapas/${mapaId}/tokens`;
    // 🌀 (2026-11-29) Lo que quedó sin contestar («¿cuenta como escapado?»), antes del reporte (comun/escapados.js).
    let recien = [];
    if(typeof Escapados !== 'undefined') try{ recien = await Escapados.resolverPendientes(); }catch(err){ console.error('Los que se fueron por un portal:', err); }
    const [snap, leidos] = await Promise.all([fbDb.collection(fbRutaCampana(ruta)).get(), escapadosLeer()]);
    const esc = [...new Set([...leidos, ...(recien || [])])];
    const creeps = snap.docs.map(d => d.data()).filter(t => t.tipo === 'creep' && t.fichaId);
    const s = unirEscapados(new Set(creeps.map(t => t.fichaId)), esc);
    s.ocultos = new Set(creeps.filter(t => t.oculto).map(t => t.fichaId));   // 🙈 los que los jugadores no ven (desde el 2026-12-03 arrancan con «Escapó» destildado: no cuentan salvo que el GM lo tilde; P418 3)
    return s;
  }

  /* 🌀 Los que se fueron por un Town portal durante el combate (2026-11-20, dueño: «un creep escapó con un portal, y ahora en la simulación no
     aparece como que escapó, ni lo contabiliza para la experiencia»). Al pisar el portal su token se borra del mapa, así que creepsEnMapa no lo
     veía. Desde el 2026-11-29 queda pendiente y el GM contesta «¿cuenta como escapado?» (comun/escapados.js); los del «Sí» van a `gm/escapados`.ids (solo el GM,
     sin reglas nuevas); creepsEnMapa lo suma y el reporte lo cuenta como «Escapó» con sus reglas de siempre (el 20 % de la XP si «contar a los
     que escaparon» está tildado; sin oro ni ítems), en Simular y en Avanzar. La lista se vacía al publicar las recompensas (en el mismo lote) y con
     «↺ Reiniciar combate» de GM Tools: no pasa al combate siguiente. Ctrl+Z de la entrada al portal lo saca. */
  const refEscapados = () => fbDb.doc(fbRutaCampana('gm/escapados'));
  async function escapadosLeer(){
    try{ const d = await refEscapados().get(); return d.exists && Array.isArray(d.data().ids) ? d.data().ids.filter(x => typeof x === 'string' && x) : []; }
    catch(err){ console.error('No se pudo leer quién escapó por un portal:', err); return []; }
  }
  // Une los del mapa con los que escaparon: el Set lleva además `.portal` = los que se fueron por el portal. Desde el 2026-12-03 el creep que entra al
  // Town portal queda escondido en el mapa (vtt-hexgrid/js/84), así que también puede estar entre los del mapa: igual es de `.portal`.
  function unirEscapados(enMapa, ids){
    const s = new Set(enMapa);
    s.portal = new Set();
    (ids || []).forEach(id => { s.add(id); s.portal.add(id); });
    return s;
  }
  async function escapadosLimpiar(){
    try{ await refEscapados().delete(); }catch(err){ console.error('No se pudo vaciar la lista de los que escaparon por un portal:', err); }
  }

  // El oro se tira UNA sola vez por creep (±20% sobre su valor base) y no se recalcula al reabrir el reporte.
  function oroDeCreep(rep, sc){
    if(rep.oro[sc.id] === undefined){
      const base = num(sc.oroBase);
      const tirado = base > 0 ? Math.max(0, Math.round(base * (1 + (Math.random() * 0.4 - 0.2)))) : 0;
      rep.oro[sc.id] = typeof Combatiente !== 'undefined' && Combatiente.oroConRobos ? Combatiente.oroConRobos(tirado, sc) : tirado;   // 🫳 lo robado (2026-11-03)
    }
    return rep.oro[sc.id];
  }

  /* --- Ítems que suelta un creep, ya con la forma de un ítem de la ficha --- */
  function medianaPrecio(lista){
    const v = lista.map(i => num(i.precioCompra)).filter(x => x > 0).sort((a, b) => a - b);
    return v.length ? v[Math.floor(v.length / 2)] : 0;
  }
  function tierPorPrecio(p){ return p <= 120 ? 'Común' : p <= 170 ? 'Buena Calidad' : p <= 500 ? 'Raro' : 'Excepcional'; }   // los rangos del catálogo
  function ajustePorEfectos(mods, efectos){
    const suma = (mods || []).filter(m => m.stat !== 'def' && num(m.val) > 0).reduce((a, m) => a + num(m.val), 0);
    return suma * 8 + (efectos || []).length * 40;
  }
  // Precio estimado de un arma que no está en el catálogo: mediana de las de su Tipo y peso, ajustada por bonos y efectos.
  // El pool de comparación es de la rareza que corresponde al nivel del creep (1–2 Común, 3–4 hasta Buena Calidad, 5 todas).
  function poolPorNivel(lista, nivel){
    const n = num(nivel) || 1;
    const ok = lista.filter(i => n <= 2 ? i.tier === 'Común' : n <= 4 ? (i.tier === 'Común' || i.tier === 'Buena Calidad') : true);
    return ok.length ? ok : lista;
  }
  function precioEstimadoArma(cat, d, nivel){
    const armas = poolPorNivel(cat.filter(i => /^arma_/.test(i.tipoItem)), nivel);
    let base = medianaPrecio(armas.filter(i => num(i.tipoDado) === num(d.tipoDado) && num(i.peso) === num(d.peso)));
    if(!base) base = medianaPrecio(armas.filter(i => num(i.tipoDado) === num(d.tipoDado)));
    if(!base) base = 60;
    return Math.max(20, Math.round((base + ajustePorEfectos(d.mods, d.efectosGolpe)) / 5) * 5);
  }
  // Ídem para una pieza de defensa: mediana de las de su categoría y Defensa parecida.
  function precioEstimadoEquipo(cat, d, nivel){
    const piezas = poolPorNivel(cat.filter(i => i.tipoItem === d.tipoItem), nivel);
    let base = medianaPrecio(piezas.filter(i => Math.abs(num(i.def) - num(d.def)) <= 1));
    if(!base) base = Math.max(30, num(d.def) * 25);
    return Math.max(20, Math.round((base + ajustePorEfectos(d.mods, [])) / 5) * 5);
  }
  /* 🎒 Paso 6 (2026-10-22, docs/plan-inventario-creeps.md): lo que tenía el creep (en la mano y guardado, menos lo natural y lo invocado) cae TAL
     CUAL, con todas sus mecánicas: varitas, orbes, talismanes, rasgos, efectos al golpear. Si está en el catálogo de fábrica, el ítem entero de ahí
     (el `cat` que llega viene en la forma de un creep, recortado); si no, la pieza misma del creep en la forma de un ítem de personaje
     (Combatiente.itemComoDePersonaje: la Defensa adentro de los mods), con su precio o uno estimado. */
  const FUERA_DEL_BOTIN = ['id', 'imagen', '_bib', 'equipado', 'invocada', 'invocadaDe', 'invocadaNombre', 'enMesa', 'reservado', 'reservadoPara'];
  function limpioParaBotin(o){ FUERA_DEL_BOTIN.forEach(k => delete o[k]); return o; }
  function completoDeFabrica(c){
    const full = typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE.find(i => sinAviso(i.nombre) === sinAviso(c.nombre) && i.tipoItem === c.tipoItem) : null;
    return full ? structuredClone(full) : Combatiente.itemComoDePersonaje(c);
  }
  // Los campos que la ficha espera siempre, sin pisar lo que ya trae.
  const conBase = t => ({...t, tier: t.tier || 'Común', peso: num(t.peso), ranuras: num(t.ranuras) || 0, precioCompra: num(t.precioCompra),
    mods: Array.isArray(t.mods) ? t.mods : [], efectosGolpe: Array.isArray(t.efectosGolpe) ? t.efectosGolpe : [], detalle: t.detalle || '',
    descripcionNarrativa: t.descripcionNarrativa || '', consumible: false});
  function plantillaDeCatalogo(c){ return conBase(limpioParaBotin(completoDeFabrica(c))); }
  function plantillaPieza(cat, it, sc){
    const arma = /^arma_/.test(String(it.tipoItem || ''));
    const c = cat.find(i => sinAviso(i.nombre) === sinAviso(it.nombre) && (arma ? /^arma_/.test(String(i.tipoItem || '')) : i.tipoItem === it.tipoItem));
    if(c) return {...plantillaDeCatalogo(c), estimado: false};
    const t = conBase(limpioParaBotin(Combatiente.itemComoDePersonaje(it)));
    if(t.precioCompra > 0) return {...t, tier: it.tier || tierPorPrecio(t.precioCompra), estimado: false};   // ya trae su precio (uno de personaje que levantó)
    const precio = arma ? precioEstimadoArma(cat, {tipoDado: num(it.tipoDado), peso: num(it.peso), mods: it.mods || [], efectosGolpe: it.efectosGolpe || []}, sc.nivel)
      : precioEstimadoEquipo(cat, {tipoItem: it.tipoItem, def: Combatiente.defDeItem(it), mods: (it.mods || []).filter(m => m && m.stat !== 'def')}, sc.nivel);
    return {...t, tier: tierPorPrecio(precio), precioCompra: precio, peso: arma ? Math.max(1, t.peso) : (t.peso || 1),
      descripcionNarrativa: t.descripcionNarrativa || (arma ? `Arma de ${K.nombreLimpio(sc)}.` : ''), estimado: true};
  }
  // (Los nombres de antes, para quien los llame.)
  const plantillaArmaCreep = (cat, sc) => plantillaPieza(cat, Combatiente.armaPrincipal(sc) || Combatiente.armaEnMano(sc), sc);
  const plantillaEquipoCreep = (cat, it, nivel) => plantillaPieza(cat, it, {nivel, nombre: ''});
  /* 🐾 Lo que vale una pieza natural de un creep (2026-10-26, el trofeo es solo eso: CreepCalculo.trofeo): el mismo precio que tendría si se
     soltara — la del catálogo (por `nombreOriginal` si se renombró al marcarla natural), su propio precio, o estimado comparando con el
     catálogo (las armas naturales de la biblioteca 🐾). Sin `cat`, el catálogo de fábrica en la forma de un creep. */
  let catFabrica = null;
  function precioNatural(cat, it, sc){
    if(!cat) cat = catFabrica || (catFabrica = typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE.filter(i => i && i.tipoItem).map(i => K.itemParaCreep(i)) : []);
    return num(plantillaPieza(cat, {...it, nombre: it.nombreOriginal || it.nombre}, sc || {}).precioCompra);
  }
  function plantillaTrofeo(tr, sc){
    return {nombre: tr.nombre, tipoItem: 'otros', tier: 'Común', peso: 0, ranuras: 1, precioCompra: tr.precioCompra, tipoDado: 0, danoFijo: 0, danoAmplificado: 0, armaDeRango: false,
      mods: [], efectosGolpe: [], detalle: `Trofeo de ${K.nombreLimpio(sc)}. No se equipa: se vende en una tienda o se convierte en despojos.`,
      descripcionNarrativa: 'Un recuerdo de una pelea que salió bien.', consumible: false, trofeo: true, estimado: false};
  }
  function itemsDeCreep(cat, sc){
    const out = [];
    const nom = K.nombreLimpio(sc);
    if(Combatiente.armaEnMano(sc).nombre && !Combatiente.armaEnMano(sc).natural && !Combatiente.armaEnMano(sc).invocadaDe){ const t = plantillaArmaCreep(cat, sc); out.push({clave: `${sc.id}:arma`, nombre: t.nombre, precioCompra: t.precioCompra, template: t, origen: nom}); }
    Combatiente.equipoSinArma(sc).filter(it => !it.natural && !it.invocadaDe).forEach(it => { const t = plantillaPieza(cat, it, sc);   // 🐾 lo natural no se suelta (2026-10-14); ✨ un arma invocada tampoco (D7)
      out.push({clave: `${sc.id}:eq:${it.id}`, nombre: t.nombre, precioCompra: t.precioCompra, template: t, origen: nom}); });
    K.dropsFijos(sc).forEach((n, i) => {   // los drops fijos (2026-10-14): del catálogo, siempre
      const c = cat.find(x => sinAviso(x.nombre) === sinAviso(n));
      if(!c) return;
      const t = c.tipoItem === 'consumibles' ? plantillaConsumible(c) : {...plantillaDeCatalogo(c), estimado: false};
      out.push({clave: `${sc.id}:fijo:${i}`, nombre: t.nombre, precioCompra: t.precioCompra, template: t, origen: nom});
    });
    // 🐾 El trofeo vale lo que valía su equipo natural (2026-10-26): `precioNatural`.
    const tr = K.trofeo(sc, it => precioNatural(cat, it, sc));
    if(tr) out.push({clave: `${sc.id}:trofeo`, nombre: tr.nombre, precioCompra: tr.precioCompra, template: plantillaTrofeo(tr, sc), origen: nom, trofeo: true});
    return out;
  }
  /* --- El consumible que suelta un creep (2026-10-03, pedido del dueño) ---
     Más seguido desde el 2026-10-08 (P181, dueño: «frecuentes en los drops, para que la gente las use a la ligera y se divierta con la
     variedad»). Desde el 2026-10-19 (dueño):
     · lo sueltan los humanos (60 %) y los humanoides (45 %); las bestias y los demás dejan su trofeo y nada más (también un jefe);
     · un jefe suelta uno seguro y tiene la chance de su tipo de soltar un segundo;
     · la calidad sale de la escala común por el nivel del grupo (comun/escala-calidad.js, N41, 2026-12-24);
     · dentro de esa calidad se sortea primero la FAMILIA (curación, SP, magia…) con los pesos del arquetipo del creep (CreepCalculo.arquetipos:
       guerrero, mago, tirador, trampero; si tiene más de uno, los pesos se promedian) y después un consumible de esa familia;
     · la munición va aparte, por el arma (abajo); la Cuerda y lo que lleve `sinBotin` no salen nunca.
     Se tira UNA sola vez por creep, como el oro (`rep.drops`): reabrir el reporte no lo cambia. Los números, acá abajo, en un solo lugar. */
  const DROP_CHANCE = {humano: 0.60, humanoide: 0.45, 'feérico': 0.45}, DROP_OTROS = 0;
  const DROP_TIERS = EscalaCalidad.TIERS;
  const dropBase = sc => DROP_CHANCE[K.tipoDe(sc)] ?? DROP_OTROS;
  // La chance del primero (un jefe que suelta: seguro) y la del segundo (solo un jefe: la de su tipo).
  const dropChance = sc => sc.jefe && dropBase(sc) > 0 ? 1 : dropBase(sc);
  const dropSegundo = sc => sc.jefe ? dropBase(sc) : 0;
  /* La calidad: la escala común por el nivel del GRUPO, no el del creep (N41, dueño, 2026-12-24), así un creep alto no le suelta cosas altas a un
     grupo bajo; un jefe usa la misma (ya suelta dos). Si todavía no se leyó el nivel del grupo, el del creep. */
  const nivelBotin = sc => EscalaCalidad.grupo() || num(sc && sc.nivel) || 1;
  const dropTabla = nivel => EscalaCalidad.tabla(nivel);
  const dropTier = (nivel, azar) => DROP_TIERS[EscalaCalidad.tirar(() => azar === undefined ? Math.random() : azar, nivel)];

  /* 🎁 Los arquetipos del botín (dueño, 2026-10-20; reemplaza a las familias con pesos del 2026-10-19). Cada consumible va al arquetipo al que
     más le sirve: choque pesado (Fuerza, Constitución, Daño, Bloqueo, Parry, vida máxima, Res.CC), choque liviano (Destreza, Agilidad, Evasión,
     crítico), caster (SP, magia, defensa especial, pergaminos de hechizo), rango (Puntería, Rango, arrojadizos); las trampas mecánicas a choque
     liviano y rango, las mágicas a caster; lo de uso universal (curación, curas, luces, No2, Ankh, Revive…) a los cuatro. Un creep suelta lo de
     su arquetipo (o sus arquetipos) más lo universal, uno al azar dentro de la calidad. Un ítem puede forzarlo con `arquetiposBotin`. La hoja:
     docs/botin-arquetipos.md. */
  const ARQ_PES = new Set(['fue', 'con', 'dmg', 'bloqueo', 'parry', 'hpmax', 'rescc', 'def', 'resfis']);
  const ARQ_LIV = new Set(['des', 'agl', 'eva', 'ini', 'crit', 'critpot', 'sigilo']);
  const ARQ_CAS = new Set(['esp', 'pdgmg', 'dmgesp', 'resmg', 'armadmg', 'sp', 'spregen', 'spmax', 'resm']);
  const ARQ_RAN = new Set(['rng', 'pdgdist', 'percepcion', 'vision']);
  // El ítem completo del catálogo de fábrica (el del botín viene recortado: `itemParaCreep`).
  const completos = new Map();
  function completo(c){
    if(!c || typeof CATALOGO_BASE === 'undefined') return c;
    if(!completos.has(c.nombre)) completos.set(c.nombre, CATALOGO_BASE.find(i => i.nombre === c.nombre && i.tipoItem === 'consumibles') || null);
    return completos.get(c.nombre) || c;
  }
  // → ['pesado' | 'liviano' | 'caster' | 'rango' | 'universal', …]
  function arquetiposBotin(c){
    const it = completo(c) || {}, n = String(it.nombre || '').toLowerCase();
    if(Array.isArray(it.arquetiposBotin) && it.arquetiposBotin.length) return it.arquetiposBotin.slice();
    const mods = new Set([...(it.efectoMods || []), ...(it.mods || [])].map(m => m && m.stat));
    const hay = set => [...mods].some(x => set.has(x));
    if(it.trampaDatos) return it.trampaDatos.detectarStat === 'dmgesp' ? ['caster'] : ['liviano', 'rango'];
    if(it.revive || it.rerollMoneda || /ankh|polilla|f[eé]nix|segundo aire|velo eterno|f[eé]lix|invulnera|inmunidad a cc|coagula|sangre pura|buena fortuna|escudo especial/.test(n)) return ['universal'];
    if(num(it.curahp) > 0 || it.curaEstados || it.efectoHpTurno || /regenera|vendas|antídoto|sifón|cura plus/.test(n)) return ['universal'];
    if(it.townPortal) return ['universal'];   // 🌀 (2026-10-29)
    if(it.zonaUso || it.aceleradorMapa) return /humo/.test(n) ? ['liviano'] : ['rango'];
    if(mods.has('luz') || mods.has('veoculto') || /vela|farol|antorcha|bengala|lámpara|cohete|faro|destello|esfera de luz|luz de la verdad|ojo de gato|colirio|revelaci/.test(n)) return ['universal'];
    if(it.curaspPct || /\bsp\b|reserva/.test(n)) return ['caster'];
    if(mods.has('nitros')) return ['universal'];
    if(/piedra eterna/.test(n)) return ['pesado'];
    if(/piel de cristal|espejo|escudo arcano|clarividencia|foco arcano|furia arcana/.test(n) || hay(ARQ_CAS)) return ['caster'];
    if(/pergamino de (luz cegadora|ojo de kicillof|red nerubian|sombras|tentáculo|ventriloquía)/.test(n)) return ['caster'];
    if(/óleo venenoso/.test(n)) return ['liviano'];
    if(/óleo reparador|cuero duro|aguante|espinas|blindaje|grapa|sangre de drag/.test(n)) return ['pesado'];
    if(mods.has('pdg')) return ['pesado', 'liviano', 'rango'];
    const out = [];
    if(hay(ARQ_PES)) out.push('pesado');
    if(hay(ARQ_LIV)) out.push('liviano');
    if(hay(ARQ_RAN)) out.push('rango');
    return out.length ? out : ['universal'];   // (lo que no se reconoce: para todos)
  }
  const arqsDe = sc => (typeof K.arquetipos === 'function' ? K.arquetipos(sc) : []);
  const sirveA = (c, arqs) => { const a = arquetiposBotin(c); return a.includes('universal') || a.some(x => arqs.includes(x)); };
  // El consumible de ese tier, al azar, entre los de los arquetipos del creep (`arqs`) y los universales. Si en ese tier no hay ninguno, el tier
  // más cercano (primero para abajo). Sin `arqs` (la munición), uno cualquiera.
  function dropElegir(cat, tier, arqs, tope){   // (`tope`: la calidad más alta que permite el nivel)
    const cons = cat.filter(i => i.tipoItem === 'consumibles' && (!arqs || sirveA(i, arqs)));
    const k = DROP_TIERS.indexOf(tier);
    for(const i of EscalaCalidad.orden(k, tope)){
      const pool = cons.filter(c => (c.tier || 'Común') === DROP_TIERS[i]);
      if(pool.length) return pool[Math.floor(Math.random() * pool.length)];
    }
    return null;
  }
  // El ítem completo para el botín: el del catálogo de fábrica (con sus efectos y su trampa); si es uno subido por el grupo, lo que llegó.
  function plantillaConsumible(c){
    const full = typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE.find(i => i.nombre === c.nombre && i.tipoItem === 'consumibles') : null;
    const t = structuredClone(full || c);
    delete t.id; delete t.imagen; delete t._bib; delete t.equipado;
    return {...t, tipoItem: 'consumibles', consumible: true, unidades: 1, precioCompra: num(t.precioCompra), estimado: false};
  }
  /* 🏹 La munición la decide el arma (dueño, 2026-10-19: «para definir si dropean flechas o virotes especiales, el mapa debería identificar que
     el creep está usando esas armas»): el que pelea con arco deja SIEMPRE una flecha especial (2026-10-09) y el que pelea con ballesta, un virote,
     del tier que le toque por su nivel. Flechas y virotes ya no salen en el consumible al azar: solo los sueltan los que los usan.
     El arma se reconoce como en el duelo (`Combatiente.municionDe`: arco → flecha, Recarga → virote); los creeps de fábrica no traen esos datos,
     así que también vale el nombre del arma («Arco…», «Ballesta…»). */
  function municionDeCreep(sc){
    if(!sc || !Combatiente.armaEnMano(sc).armaDeRango) return '';
    const m = Combatiente.municionDe(Combatiente.armaDeCombatiente(sc));
    if(m) return m;
    const n = String(Combatiente.armaEnMano(sc).nombre || '');
    return /\bballesta\b/i.test(n) ? 'virote' : /\barco\b/i.test(n) ? 'flecha' : '';
  }
  const esMunicion = i => !!(i && i.flecha);
  const poolMunicion = (cat, m) => cat.filter(i => esMunicion(i) && (m === 'virote') === !!i.flecha.virote);
  const poolGeneral = cat => cat.filter(i => !esMunicion(i) && !i.sinBotin && !(completo(i) || {}).sinBotin);   // (la Cuerda: sinBotin)
  /* 🎲 El consumible al azar de un creep (dueño, 2026-10-19: «que venga automáticamente con un consumible al azar, que el GM pueda rerolear
     las veces que quiera; el creep lo puede usar una vez en el combate y después queda como drop»): al crearlo, un humano o un humanoide
     recibe uno en el cinturón (un jefe, dos), con la calidad de su nivel y las familias de su arquetipo. `sc.consumibleAzar` = sus nombres.
     Al morir (dueño, el mismo día): **si lo usó, lo suelta seguro; si no lo usó, con la chance de siempre** (humano 60 %, humanoide 45 %; de un
     jefe, el primero seguro y el segundo con la chance de su tipo). Reemplaza al sorteo al morir. Las bestias y demás, ninguno. */
  const cuantosAlAzar = sc => !(dropChance(sc) > 0) ? 0 : sc.jefe ? 2 : 1;
  function consumibleAlAzar(sc, cat){
    const c = dropElegir(poolGeneral(cat), dropTier(nivelBotin(sc)), arqsDe(sc), EscalaCalidad.tope(nivelBotin(sc)));
    return c ? plantillaConsumible(c) : null;
  }
  // Le da (o le cambia) sus consumibles al azar: saca los anteriores del cinturón y pone los nuevos. → {nombres, avisos}
  function darConsumiblesAlAzar(sc, cat){
    sc.cinturon = (sc.cinturon || []).filter(x => !(x && x.azar));
    const nombres = [], avisos = [];
    // 🏹 (dueño, 2026-10-20) el que tiene un arco o una ballesta equipada nace con una flecha o un virote especial al azar para usar; lo suelta seguro.
    const m = municionDeCreep(sc);
    delete sc.municionAzar;
    if(m){
      const f = dropElegir(poolMunicion(cat, m), dropTier(nivelBotin(sc)), null, EscalaCalidad.tope(nivelBotin(sc)));
      if(f){
        const t = plantillaConsumible(f);
        sc.municionAzar = t.nombre;
        const r = typeof CreepAcciones !== 'undefined' ? CreepAcciones.alCinturon(sc, {...t, azar: true}, 1) : null;
        if(r && r.error) avisos.push(r.error);
      }
    }
    for(let i = 0; i < cuantosAlAzar(sc); i++){
      const t = consumibleAlAzar(sc, cat);
      if(!t) continue;
      nombres.push(t.nombre);
      const r = typeof CreepAcciones !== 'undefined' ? CreepAcciones.alCinturon(sc, {...t, azar: true}, 1) : null;
      if(r && r.error) avisos.push(r.error);
    }
    if(nombres.length) sc.consumibleAzar = nombres; else delete sc.consumibleAzar;
    return {nombres: [...nombres, ...(sc.municionAzar ? [sc.municionAzar] : [])], avisos};
  }
  function quitarConsumiblesAlAzar(sc){
    sc.cinturon = (sc.cinturon || []).filter(x => !(x && x.azar));
    delete sc.consumibleAzar; delete sc.municionAzar;
  }
  /* 🧪 Los consumibles de un creep en el botín (dueño, 2026-10-20: «todos los consumibles que vienen asociados al creep aparecen en el botín y el
     GM decide cuáles deja»): el que le tocó al azar, su flecha o virote y lo que le quede en el cinturón. Los que USÓ en el combate vienen
     tildados; los que no usó, destildados (`rep.quitados`), y el GM suma o saca cualquiera. Un creep viejo (sin consumible al azar) tira su
     chance de siempre y lo que sale viene tildado. Se arma UNA vez por creep (`rep.drops`): reabrir el reporte no lo cambia. */
  function dropDeCreep(rep, cat, sc){
    rep.drops = rep.drops || {};
    if(rep.drops[sc.id] === undefined){
      const lista = [], nivel = nivelBotin(sc);
      const quedan = (sc.cinturon || []).filter(x => x && x.azar && num(x.unidades) > 0).map(x => x.nombre);
      const lleva = n => { const k = quedan.indexOf(n); if(k < 0) return false; quedan.splice(k, 1); return true; };
      if(Array.isArray(sc.consumibleAzar)) sc.consumibleAzar.filter(Boolean).forEach(n => lista.push({nombre: n, usado: !lleva(n)}));
      else [dropChance(sc), dropSegundo(sc)].forEach(p => {
        if(p > 0 && Math.random() < p){ const c = dropElegir(poolGeneral(cat), dropTier(nivel), arqsDe(sc), EscalaCalidad.tope(nivel)); if(c) lista.push({nombre: c.nombre, usado: true, azar: true}); }
      });
      const m = municionDeCreep(sc);
      if(sc.municionAzar) lista.push({nombre: sc.municionAzar, usado: !lleva(sc.municionAzar)});   // 🏹 la que lleva desde que lo crearon
      else if(m){ const f = dropElegir(poolMunicion(cat, m), dropTier(nivel), null, EscalaCalidad.tope(nivel)); if(f) lista.push({nombre: f.nombre, usado: true, azar: true}); }   // (un creep viejo)
      // Lo demás que tenga en el cinturón (lo que le puso el GM), sin usar.
      (sc.cinturon || []).filter(x => x && !x.azar && num(x.unidades) > 0 && (x.consumible || x.tipoItem === 'consumibles'))
        .forEach(x => { for(let u = 0; u < Math.min(5, num(x.unidades)); u++) lista.push({nombre: x.nombre, usado: false, cinturon: true}); });
      rep.drops[sc.id] = lista;
      lista.forEach((e, i) => { if(!e.usado) rep.quitados.add(`${sc.id}:drop${i ? i + 1 : ''}`); });   // los que no usó, destildados
    }
    const lista = [].concat(rep.drops[sc.id] || []).filter(Boolean).map(e => typeof e === 'string' ? {nombre: e, usado: true} : e);   // (uno viejo guardaba nombres)
    return lista.map((e, i) => {
      const c = cat.find(x => x.nombre === e.nombre && x.tipoItem === 'consumibles');
      if(!c) return null;
      const t = plantillaConsumible(c);
      return {clave: `${sc.id}:drop${i ? i + 1 : ''}`, nombre: t.nombre, precioCompra: t.precioCompra, template: t, origen: K.nombreLimpio(sc), drop: true, scId: sc.id, dropIdx: i,
        usado: !!e.usado, ...(e.azar ? {azar: true} : {}), ...(e.cinturon ? {cinturon: true} : {})};
    }).filter(Boolean);
  }
  /* 🎲 Volver a tirar un consumible soltado al azar (2026-10-14, dueño: «que el master pueda rerrollearlo antes de publicarlo»): otro del
     tier que salga ahora (una flecha, entre las flechas; un virote, entre los virotes). Cambia `rep.drops`, así que reabrir el reporte muestra el nuevo. → true si cambió. */
  function dropReroll(rep, cat, sc, idx){
    const lista = [].concat((rep.drops || {})[sc.id] || []).map(e => typeof e === 'string' ? {nombre: e, usado: true} : {...e});
    if(!(idx >= 0 && idx < lista.length)) return false;
    const actual = cat.find(x => x.nombre === lista[idx].nombre && x.tipoItem === 'consumibles');
    const nivel = nivelBotin(sc);
    const c = esMunicion(actual) ? dropElegir(poolMunicion(cat, actual.flecha.virote ? 'virote' : 'flecha'), dropTier(nivel), null, EscalaCalidad.tope(nivel)) : dropElegir(poolGeneral(cat), dropTier(nivel), arqsDe(sc), EscalaCalidad.tope(nivel));
    if(!c) return false;
    lista[idx] = {...lista[idx], nombre: c.nombre};
    rep.drops[sc.id] = lista;
    return true;
  }
  // 📦 (N44, dueño, 2026-12-24) Un extra del catálogo: el ítem de verdad, con lo que hace. El escrito a mano queda para lo especial.
  function sumarExtra(rep, c){
    const template = c.tipoItem === 'consumibles' ? plantillaConsumible(c) : {...plantillaDeCatalogo(c), estimado: false};
    template.nombre = String(template.nombre || '').replace(/^⚠️\s*/, '');   // (la marca de «en revisión» no va al botín)
    rep.extras.push({nombre: template.nombre, precioCompra: num(template.precioCompra), template});
  }
  function elegirExtra(rep, cat, redibujar){
    ElegirItem.abrir({titulo: '📦 Sumar al botín desde el catálogo', nota: 'Pasá el mouse por el nombre para ver qué hace. Podés sumar varios, y el mismo más de una vez.', clave: 'botin-extra', boton: '+ Sumar', catalogo: () => cat,
      alElegir: c => { sumarExtra(rep, c); redibujar(); }});
  }
  function itemsExtra(rep){
    return rep.extras.map((e, i) => ({clave: `extra:${i}`, nombre: e.nombre, precioCompra: e.precioCompra, origen: 'Botín extra',
      template: e.template || {nombre: e.nombre, tipoItem: 'otros', tier: 'Común', peso: 0, ranuras: 1, precioCompra: e.precioCompra, tipoDado: 0, danoFijo: 0, danoAmplificado: 0, armaDeRango: false,
        mods: [], efectosGolpe: [], detalle: '', descripcionNarrativa: '', consumible: false, estimado: false}}));
  }

  /* 🔮 Simular quién cae (dueño, 2026-11-27: «al poner simulación uno debe elegir cada uno de los creeps presentes y poder poner si están vivos o
     muertos»): en una simulación, `rep.simCae` = {creepId: true (cae) | false (sigue)} pisa lo de verdad (la vida en 0) SOLO para la cuenta; lo que
     no está en la lista queda como está. Lo que sale de acá (XP, oro, ítems, despojos) es la cuenta de siempre. Nada se escribe: ni en el creep ni
     en el combate, y en Avanzar (`simulacion` = false) no cuenta. */
  const caeDeVerdad = sc => num(sc.hp) <= 0;
  function cae(rep, sc){
    const s = rep && rep.simulacion && rep.simCae;
    return s && Object.prototype.hasOwnProperty.call(s, sc.id) ? !!s[sc.id] : caeDeVerdad(sc);
  }
  /* 💰 Ya cobrado (2026-11-29, cola «un creep que se va por un Town portal no cuenta como escapado»): al publicar se marcan `recompensado` todos los
     del reporte, también los que escaparon vivos; antes esa marca los sacaba de TODOS los reportes siguientes (solo «↺ Reiniciar combate» de GM
     Tools la borraba), así que un creep que ya había escapado una vez y volvía a pelear no aparecía más: ni «Escapó 🌀» ni derrotado. Ahora la
     marca solo vale mientras siga caído (lo que ya se cobró como derrotado no se vuelve a cobrar); si está en pie, cuenta de nuevo. */
  const yaCobrado = sc => !!sc.recompensado && caeDeVerdad(sc);
  /* 💰 (2026-12-22, dueño: «cuantifica sólo dos enemigos caídos, pero en la lista hay muchísimos más») Un creep que terminó VIVO un combate anterior quedaba
     marcado igual, y al caer en el siguiente el reporte se lo salteaba sin decir nada. Ahora: 1) la marca se pone solo a los que cayeron (`marcarCobrados`,
     lo usan el mapa y GM Tools); 2) los caídos con la marca (los de antes también) se listan arriba del reporte y el GM tilda los que cuentan en
     este combate (`rep.recobrar` = {creepId: true}). Un estandarte o un tótem nace con la marca a propósito: no se lista. */
  const recobra = (rep, sc) => !!(rep && rep.recobrar && rep.recobrar[sc.id]);
  const cobradosEnMapa = (rep, creeps) => (creeps || []).filter(sc => yaCobrado(sc) && !sc.estandarte && rep.enMapa && rep.enMapa.has(sc.id));
  const marcarCobrados = filas => (filas || []).filter(f => f.derrotado);
  function cobradosHtml(rep, creeps){
    const l = cobradosEnMapa(rep, creeps);
    if(!l.length) return '';
    const faltan = l.some(sc => !recobra(rep, sc));
    return `<div class="rep-cobrados" style="padding:10px 12px;border:1px solid #c9a227;border-radius:10px;background:rgba(201,162,39,.12);display:flex;flex-direction:column;gap:6px;margin:8px 0">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="color:#f0d68a">⚠ ${l.length === 1 ? 'Un caído figura' : `${l.length} caídos figuran`} como ya cobrado${l.length === 1 ? '' : 's'} en un combate anterior</b>
        <span class="hint" style="flex:1;min-width:220px">Tildá los que cayeron en este combate: suman su experiencia, su oro y su botín.</span>
        ${faltan ? '<button type="button" class="iconbtn" data-rep-cobrar-todos>☠ Sumar a todos</button>' : ''}</div>
      ${l.map(sc => `<label style="display:flex;gap:8px;align-items:center;margin:0;cursor:pointer"><input type="checkbox" data-rep-cobrar="${esc(sc.id)}"${recobra(rep, sc) ? ' checked' : ''} style="width:16px;height:16px;margin:0"><span><b>${esc(sc.nombre)}</b> <span class="hint">Lv ${fmt(num(sc.nivel) || 1)}</span></span></label>`).join('')}
    </div>`;
  }
  /* 🌀 El GM tilda o destilda «Escapó» de cada creep que sigue en pie (P418 3, dueño, 2026-11-29: «quiero que el GM tilde o destilde»; 2026-12-03:
     arranca tildado, salvo los 🙈 ocultos —los que estaban armados para otro encuentro—). Destildado = no cuenta para nada en este combate (como si
     no hubiera estado). `rep.escapoMarca` = {creepId: bool}, solo lo que el GM cambió. */
  const escapoTildado = (rep, sc, oculto, portal) => rep && rep.escapoMarca && Object.prototype.hasOwnProperty.call(rep.escapoMarca, sc.id) ? !!rep.escapoMarca[sc.id] : (portal || !oculto);   // (el 🌀 del portal arranca tildado aunque esté escondido)
  function generar(rep, creeps, cat){
    const filas = creeps.filter(sc => (!yaCobrado(sc) || recobra(rep, sc)) && rep.enMapa && rep.enMapa.has(sc.id)).map(sc => {
      const derrotado = cae(rep, sc), deVerdad = caeDeVerdad(sc);
      const xpBase = xpDeCreep(sc).total;   // ⭐ P237
      const xp = derrotado ? xpBase : Math.round(xpBase * XP_ESCAPO_PCT);
      const oculto = !!(rep.enMapa.ocultos && rep.enMapa.ocultos.has(sc.id));
      const portal = !derrotado && !!(rep.enMapa.portal && rep.enMapa.portal.has(sc.id));   // 🌀 se fue por un Town portal
      const escapo = !derrotado && escapoTildado(rep, sc, oculto, portal);
      const cuenta = derrotado || (rep.contarEscapados && escapo);
      return {sc, derrotado, deVerdad, simulado: derrotado !== deVerdad, oculto, escapo, portal, xp, cuenta, oro: derrotado ? oroDeCreep(rep, sc) : 0, items: derrotado ? [...itemsDeCreep(cat, sc), ...dropDeCreep(rep, cat, sc)] : []};
    });
    const xpTotal = filas.reduce((a, f) => a + (f.cuenta ? f.xp : 0), 0);
    return {filas, xpTotal};
  }

  /* --- Jugadores: las fichas de la partida, con su estado al terminar el combate --- */
  function estadoDeFicha(f){
    const r = f.resumen || {};
    if(r.hp !== undefined && num(r.hp) <= 0) return r.muertoDef ? 'muerto' : 'inconsciente';
    return 'en pie';
  }
  // Los personajes de la partida (conserva si estaban incluidos, de `previos`).
  /* 👥 Quién cuenta (2026-10-12, dueño: «un pj que creé solo para observar no cuenta para ningún cálculo, y un jugador a veces está y a veces
     no»): los personajes que el GM deja afuera, guardados en la partida (`gm/personajes` = {fuera: [fichaId]}, solo el GM). Los usan el
     recuadro «Si derrotan a todos», el Escanear grupo y quiénes cobran al terminar el combate (arrancan destildados). */
  let fueraCache = null, fueraLeido = 0;
  const refFuera = () => fbDb.doc(fbRutaCampana('gm/personajes'));
  // 💤 Los inactivos (2026-10-14, dueño: «desde el menú de personajes marcar personajes como inactivos, para todo»): se marcan también desde el
  // menú 👥 Personajes del mapa y de GM Tools; la memoria dura unos segundos, así lo que se marca en otra pantalla se ve enseguida.
  async function fuera(){
    if(fueraCache && Date.now() - fueraLeido < 5000) return fueraCache;
    try{ const d = await refFuera().get(); fueraCache = new Set(d.exists && Array.isArray(d.data().fuera) ? d.data().fuera : []); fueraLeido = Date.now(); }
    catch(err){ console.error('No se pudo leer quién cuenta:', err); fueraCache = new Set(); }
    return fueraCache;
  }
  async function fueraCambiar(id, afuera){
    const s = new Set(await fuera());
    if(afuera) s.add(id); else s.delete(id);
    fueraCache = s;
    try{ await refFuera().set({fuera: [...s], actualizado: firebase.firestore.FieldValue.serverTimestamp()}); }
    catch(err){ console.error('No se pudo guardar quién cuenta:', err); }
    EscalaCalidad.leer();   // cambia el promedio del grupo (N41)
    return s;
  }
  /* ⭐ La XP que tiene cada personaje (2026-11-20, dueño: «que en la gestión del loot, previo a publicar, que el gm pueda ver cuánta exp tiene
     cada jugador, y cuánto falta para subir de nivel»). La XP no está en el resumen público de la ficha: se lee, solo lectura, de su parte
     `general` (meta.nivel, meta.exp; el GM puede). Si no se puede leer, el personaje queda sin ese dato (`xp: null`) y el reporte sigue igual. */
  async function xpDeFicha(d){
    try{
      const g = await d.ref.collection('partes').doc('general').get();
      const m = (JSON.parse((g.data() || {}).json || '{}') || {}).meta;
      return m ? {nivel: Math.max(1, num(m.nivel) || 1), exp: Math.max(0, num(m.exp))} : null;
    }catch(err){ return null; }
  }
  /* Dónde está un personaje y dónde queda con lo que va a cobrar, con la cuenta de niveles de siempre (`Recibidos.aplicarExp` / `expParaNivel`,
     comun/recibidos.js): {nivel, exp, pide, falta, cobra, sube, nivelDespues, expDespues, pideDespues, faltaDespues} | null (sin dato). */
  function progresoXp(xp, cobra){
    if(!xp || typeof Recibidos === 'undefined') return null;
    const nivel = Math.max(1, num(xp.nivel) || 1), exp = Math.max(0, num(xp.exp)), pide = Recibidos.expParaNivel(nivel);
    const S = {meta: {nivel, exp}}, c = Math.max(0, num(cobra));
    const sube = Recibidos.aplicarExp(S, exp + c), pideDespues = Recibidos.expParaNivel(S.meta.nivel);
    return {nivel, exp, pide, falta: Math.max(0, pide - exp), cobra: c, sube, nivelDespues: S.meta.nivel, expDespues: S.meta.exp, pideDespues, faltaDespues: Math.max(0, pideDespues - S.meta.exp)};
  }
  // Las dos líneas del reporte: lo que tiene («Nv 3 · 265 / 300 XP · le faltan 35») y lo que pasa con lo que cobra.
  function progresoXpTexto(g){
    if(!g) return null;
    const tiene = `Nv ${fmt(g.nivel)} · ${fmt(g.exp)} / ${fmt(g.pide)} XP · le faltan ${fmt(g.falta)}`;
    const saltos = g.nivelDespues - g.nivel;
    const cobra = !g.cobra ? `no cobra XP: le siguen faltando ${fmt(g.falta)}`
      : g.sube ? `con estos ${fmt(g.cobra)} sube a nivel ${fmt(g.nivelDespues)}${saltos > 1 ? ` (${saltos} niveles)` : ''} · queda en ${fmt(g.expDespues)} / ${fmt(g.pideDespues)} XP`
      : `con estos ${fmt(g.cobra)} le quedan faltando ${fmt(g.faltaDespues)} para el nivel ${fmt(g.nivel + 1)}`;
    return {tiene, cobra};
  }
  async function jugadores(previos){
    const afuera = await fuera();
    const [fichas, miembros] = await Promise.all([fbDb.collection(fbRutaCampana('fichas')).get(), fbDb.collection(fbRutaCampana('miembros')).get()]);
    const nombres = new Map(miembros.docs.map(d => [d.id, String(d.data().nombre || '')]));
    const prev = new Map((previos || []).map(j => [j.id, j]));
    const xps = await Promise.all(fichas.docs.map(xpDeFicha));
    return fichas.docs.map((d, i) => ({id: d.id, nombre: String(d.data().nombre || 'Sin nombre'), duenoUid: d.data().duenoUid, dueno: nombres.get(d.data().duenoUid) || '',
      estado: estadoDeFicha(d.data()), incluido: prev.has(d.id) ? prev.get(d.id).incluido : !afuera.has(d.id),
      ekeko: num(((d.data().resumen) || {}).ekeko),   // 🔮 el Ekeko (2026-10-18): su parte del oro, un % más
      xp: xps[i]}))   // ⭐ {nivel, exp} | null
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  /* 🗡→🧰 El equipo que no se ofrece (2026-10-26, dueño: «si a un creep lo tengo equipado con todos sus slots, pero al morir a los jugadores
     solamente les muestro el arma y la armadura, que todo lo demás se sume a despojos genéricos de manera equivalente a su valor»; y el mismo
     día: «prefiero que los ítems destildados aparezcan como despojos, no como oro»): lo que el GM destilda en el paso Equipo (el arma y las
     piezas que llevaba el creep, no el trofeo ni lo extra) no desaparece: se convierte en despojos con la misma regla que lo que nadie toma
     del botín (dueño, el mismo día: «que las dos usen el mismo y que sea un cuarto»: un cuarto del precio de compra, para arriba,
     CreepCalculo.despojosDePrecio), repartidos entre los que cobran (hacia arriba). Se pagan con la XP y el oro (`despojos` de cada jugador en
     `combate/actual`). `rep.ocultosDespojos` = false para que lo destildado no deje nada. */
  const esEquipoDeCreep = i => /:(arma$|eq:)/.test(String(i && i.clave || ''));
  const despojosDe = i => K.despojosDePrecio(i.precioCompra);
  function ocultos(rep, r){
    if(rep.ocultosDespojos === false) return [];
    return r.filas.filter(f => f.derrotado).flatMap(f => f.items).filter(i => esEquipoDeCreep(i) && rep.quitados.has(i.clave)).map(i => ({i, valor: despojosDe(i)}));
  }
  // El reparto de XP, de oro y de los despojos del equipo que no se ofrece, entre los jugadores incluidos.
  function calcularReparto(rep, r){
    const incluidos = (rep.jugadores || []).filter(j => j.incluido);
    const n = incluidos.length;
    const xpTotal = Math.max(0, r.xpTotal);
    const despojosEquipo = ocultos(rep, r).reduce((a, o) => a + o.valor, 0);
    const despojosCada = n ? Math.ceil(despojosEquipo / n) : 0;
    const oroTotal = Math.max(0, r.filas.reduce((a, f) => a + (f.derrotado ? f.oro : 0), 0));
    const xpBase = n ? Math.ceil(xpTotal / n) : 0;            // como si todos estuvieran vivos, redondeo hacia arriba
    const ddeCada = n ? Math.ceil(oroTotal / n) : 0;
    // Lo que el GM fija: un valor por jugador que vale para todos (si no toca nada, el calculado) y, aparte, un extra de cada uno
    // por circunstancias particulares. El inconsciente cobra el 25% del valor por jugador (hacia abajo) y el muerto nada; el extra se suma encima.
    const xpValor = rep.xpPorJugador !== null ? rep.xpPorJugador : xpBase;
    const ddeValor = rep.ddePorJugador !== null ? rep.ddePorJugador : ddeCada;
    const porJugador = incluidos.map(j => {
      const ex = rep.extra[j.id] || {};
      const xpParte = Math.floor(xpValor * FACTOR_XP_ESTADO[j.estado]);
      const ekeko = num(j.ekeko) > 0 ? Math.ceil(ddeValor * num(j.ekeko) / 100 - 1e-9) : 0;   // 🔮 el Ekeko: +N % de su parte, en DDE enteros y para arriba (es un bono)
      return {j, xpParte, ddeParte: ddeValor, xpExtra: num(ex.xp), ddeExtra: num(ex.dde), ekeko,
        xp: Math.max(0, xpParte + num(ex.xp)), dde: Math.max(0, Math.round((ddeValor + ekeko + num(ex.dde)) * 100) / 100), despojos: despojosCada};
    });
    return {n, xpTotal, oroTotal, despojosEquipo, despojosCada, xpBase, ddeCada, xpValor, ddeValor, porJugador};
  }
  function itemsPublicables(rep, r){
    const todos = [...r.filas.flatMap(f => f.items), ...itemsExtra(rep)];
    return todos.filter(i => !rep.quitados.has(i.clave));
  }

  /* 📋 La ventana «Batalla terminada», paso a paso (dueño, 2026-10-20: «que el GM primero revise todo el equipo, después todos los consumibles,
     después los doblones, después la experiencia y al final publicar; cada revisión con un pequeño consejo»). `rep.paso`; el botón 📢 Publicar
     recién aparece en el último paso. */
  const PASOS_BOTIN = [
    {id: 'equipo', nombre: 'Equipo', consejo: 'Revisá el equipo con calma: lo que dejes acá les queda a los jugadores por el resto de la partida. Abrí el «Ver» de cada pieza antes de decidir: un arma o una armadura de más cambia las próximas peleas. Lo que destildes no se pierde: se convierte en despojos para los que cobran.'},
    {id: 'consumibles', nombre: 'Consumibles', consejo: 'Los que el creep usó en el combate vienen tildados; los que llevaba y no usó, destildados. Sumá o sacá los que quieras: los consumibles se gastan, así que dar uno de más pesa menos que con el equipo, pero cuidá que no se junten los fuertes.'},
    {id: 'doblones', nombre: 'Doblones', consejo: 'El oro ya trae su variación de ±20 %. Pensá en qué pueden comprar en la próxima tienda: un poco de más se gasta rápido; mucho de más cambia lo que pueden comprar. Destildá a quien no estuvo en el combate: no cobra.'},
    {id: 'experiencia', nombre: 'Experiencia', consejo: 'La experiencia los hace subir de nivel: fijate cuánto le falta a cada uno. En pie cobra el 100 %, inconsciente el 25 % y muerto nada; con un extra premiás (o castigás) algo puntual.'},
    {id: 'publicar', nombre: 'Publicar', consejo: 'Revisá el resumen antes de publicar: a los jugadores se les abre la ventana del botín para elegir. La experiencia y el oro se cargan cuando cierres el botín.'},
  ];
  const pasoBotin = rep => PASOS_BOTIN.findIndex(p => p.id === rep.paso) >= 0 ? rep.paso : 'equipo';
  const esConsumible = i => i && i.template && i.template.tipoItem === 'consumibles';
  /* 🔮 Simular (dueño, 2026-11-20: «al poner finalizar combate como GM tenga la opción de avanzar o de simulación»): la misma ventana, con lo
     mismo para mirar (tildar, destildar, 🎲 otro consumible, quién cobra, los extras), pero `rep.simulacion` = true: sin 📢 Publicar, con un cartel
     y «Pasar a Avanzar» (`data-rep-avanzar`, que apaga la simulación y deja todo lo ajustado). Nada de la ventana escribe hasta publicar: lo que se
     toca queda en `rep` (en memoria), también «quién cobra» (no pasa por fueraCambiar). `publicar` se niega en simulación. */
  const CARTEL_SIMULACION = `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 12px;border:2px solid #9b6cff;border-radius:10px;background:rgba(155,108,255,.16)">
      <div style="flex:1;min-width:240px"><div style="font-weight:800;font-size:16px;color:#d9c8ff">🔮 Simulación: no se guarda nada</div>
      <div class="hint" style="margin-top:2px">Mirá cuánto daría el combate: la experiencia, el oro, los despojos y el botín. Podés tildar, destildar y volver a tirar, pero nada llega a las fichas, al botín ni a la Mesa, y el combate sigue abierto.</div></div>
      <button type="button" class="btn primary" data-rep-avanzar title="Pasa al fin de combate de verdad, con lo que ajustaste: ahí sí aparece 📢 Publicar">▶ Pasar a Avanzar</button></div>`;
  async function elegirModo(){
    if(typeof Confirmar === 'undefined' || !Confirmar.elegir) return 'avanzar';
    return Confirmar.elegir('¿Qué querés hacer con el combate?', {titulo: 'Finalizar combate', icono: '🏁', no: 'Cancelar', opciones: [
      {valor: 'avanzar', texto: '▶ Avanzar', detalle: 'Lo de siempre: revisás la experiencia, el oro y el botín y, al publicar, se reparte.'},
      {valor: 'simular', texto: '🔮 Simular', detalle: 'Solo para mirar cuánto daría: no se guarda nada y el combate sigue abierto.'}]});
  }
  function vista(rep, creeps, cat){
    const v = vistaReporte(rep, creeps, cat);
    if(rep.enMapa !== null) v.html = cobradosHtml(rep, creeps) + v.html;   // 💰 los caídos con la marca vieja
    if(!rep.simulacion) return v;
    return {...v, html: CARTEL_SIMULACION + simListaHtml(rep, creeps, cat) + v.html, publicar: 'oculto'};
  }
  /* 🔮 La lista de quién cae (2026-11-27): cada creep presente (los del mapa publicado, también los ocultos, y los que se fueron por un portal) con
     su casilla «cae». Arranca como está de verdad; cambiarla recalcula todo al momento. Arriba, el total, para verlo en cualquier paso. */
  function simListaHtml(rep, creeps, cat){
    if(rep.enMapa === null) return '';
    const r = generar(rep, creeps, cat);
    if(!r.filas.length) return '';
    const rp = calcularReparto(rep, r);
    const items = itemsPublicables(rep, r), algunoSimulado = r.filas.some(f => f.simulado);
    const real = f => f.deVerdad ? 'cayó' : f.portal || (rep.enMapa.portal && rep.enMapa.portal.has(f.sc.id)) ? 'escapó por un portal 🌀' : 'sigue en pie';
    const filas = r.filas.map(f => `<label class="rep-sim-creep" style="display:grid;grid-template-columns:22px minmax(0,1fr) 92px 190px;gap:8px;align-items:center;padding:4px 8px;margin:0;border-radius:8px;cursor:pointer;background:${f.derrotado ? 'rgba(220,80,80,.14)' : 'rgba(120,200,140,.10)'}${f.simulado ? ';outline:1px dashed #9b6cff' : ''}">
        <input type="checkbox" data-rep-sim-cae="${esc(f.sc.id)}"${f.derrotado ? ' checked' : ''} style="width:16px;height:16px;margin:0">
        <span style="min-width:0"><b>${esc(f.sc.nombre)}</b> <span class="hint">Lv ${fmt(num(f.sc.nivel) || 1)}${f.oculto ? ' · 🙈 oculto' : ''} · de verdad ${real(f)}</span></span>
        <span style="font-weight:700;color:${f.derrotado ? '#ff9b9b' : '#9fe0b0'}">${f.derrotado ? '☠ Cae' : f.portal ? '🌀 Escapó' : '🏃 Sigue'}</span>
        <span class="hint" style="text-align:right">${f.cuenta ? `+${fmt(f.xp)} XP` : 'no suma XP'}${f.derrotado ? ((k => ` · ${fmt(f.oro)} DDE · ${k} ítem${k === 1 ? '' : 's'}`)(f.items.filter(i => !rep.quitados.has(i.clave)).length)) : ''}</span></label>`).join('');
    return `<div style="padding:10px 12px;border:1px solid rgba(155,108,255,.55);border-radius:10px;display:flex;flex-direction:column;gap:6px">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="color:#d9c8ff">☠ Quién cae</b><span class="hint" style="flex:1;min-width:220px">Tildá los creeps que caen y destildá los que siguen: la experiencia y el botín se recalculan solos. No cambia nada de verdad.</span>
        <button type="button" class="iconbtn" data-rep-sim-todos title="Marca que caen todos">☠ Todos caen</button>
        <button type="button" class="iconbtn" data-rep-sim-real title="Vuelve a como están de verdad"${algunoSimulado ? '' : ' disabled'}>↺ Como están</button></div>
      ${filas}
      <div class="reporte-total rep-sim-total" style="margin-top:4px">Con esto: <b>${fmt(rp.xpTotal)} XP</b>${rp.n ? ` (<b>${fmt(rp.xpValor)}</b> por jugador)` : ''} · <b>${fmt(rp.oroTotal)} DDE</b>${rp.n ? ` (${fmt(rp.ddeValor)} c/u)` : ''} · ${items.length} ítem${items.length === 1 ? '' : 's'} en el botín${rp.despojosEquipo ? ` · ${fmt(rp.despojosEquipo)} despojos` : ''}</div>
      ${algunoSimulado ? '<div class="hint" style="font-size:12px">El oro (±20 %) y los consumibles al azar de un creep que marcás como caído salen de una tirada de muestra: son un <b>estimado</b> (no cambian si lo destildás y lo volvés a tildar; 🎲 cambia un consumible).</div>' : ''}
    </div>`;
  }
  // La calidad de una pieza y si le queda alta al grupo (sin el nivel del grupo, o un trofeo: no se avisa).
  const CALIDAD_DE = i => EscalaCalidad.CORTO[DROP_TIERS.indexOf(i && i.template && i.template.tier)] || '';
  const muyAlto = i => { const g = EscalaCalidad.grupo(); return !!g && !i.trofeo && DROP_TIERS.indexOf(i && i.template && i.template.tier) > EscalaCalidad.tope(g); };
  const avisoAltoTxt = i => `Es de calidad ${CALIDAD_DE(i)}: muy alta para un grupo de nivel ${EscalaCalidad.grupo()}`;
  // El «?» de al lado de un 🎲 de consumible (N41). `sc`: en la tarjeta del creep, por si todavía no se sabe el nivel del grupo.
  const ayudaBotin = sc => { const g = EscalaCalidad.grupo(); return g || sc ? EscalaCalidad.ayuda(`${EscalaCalidad.texto(nivelBotin(sc))}\n${g ? `Es lo de un grupo de nivel ${g} (el promedio de los personajes).` : `Con el nivel del creep (${nivelBotin(sc)}): todavía no se leyó el del grupo.`}`) : ''; };
  function vistaReporte(rep, creeps, cat){
    if(rep.enMapa === null) return {html: `<div class="hint">Buscando los creeps que están en el mapa publicado…</div>`, publicar: 'oculto', faltanJugadores: false};
    const r = generar(rep, creeps, cat);
    if(!r.filas.length) return {html: `<div class="hint">No hay creeps para repartir. Solo cuentan los creeps con un <b>token vinculado en el mapa publicado</b> que todavía no se repartieron.</div>`, publicar: 'oculto', faltanJugadores: false};
    const {filas} = r;
    const rp = calcularReparto(rep, r);
    const paso = pasoBotin(rep), k = PASOS_BOTIN.findIndex(p => p.id === paso), P = PASOS_BOTIN[k];
    const hayEscapados = filas.some(f => !f.derrotado);
    const extras = itemsExtra(rep);

    // El detalle de la pieza al pasar el mouse por el nombre (dueño, 2026-10-30: «en esta instancia del botín los nombres de los items deben
    // mostrar su detalle con hover»; y después: «que aparezca al instante con el estilo ese»): el globo del glosario
    // (comun/glosario.js, `data-glo-txt`), con lo que hace y, si tiene, su descripción.
    const detalleItem = i => { const t = i.template || {}; return [t.detalle, t.descripcionNarrativa].map(x => String(x || '').trim()).filter(Boolean).join(' — '); };
    // ⚠ (N41, dueño, 2026-12-24) Lo que el creep lleva no se sortea: si su calidad es más alta que la que le toca a un grupo de este nivel, se avisa.
    const altos = filas.flatMap(f => f.items).filter(muyAlto), avisoAlto = i => muyAlto(i) ? `<span class="rep-alto" title="${esc(avisoAltoTxt(i))}" style="font-size:11px;font-weight:700;color:#ffcf70;border:1px solid #c9a227;border-radius:999px;padding:1px 7px">⚠ ${esc(CALIDAD_DE(i))}</span>` : '';
    const altosHtml = filtro => (l => l.length ? `<div class="rep-altos" style="padding:8px 12px;border:1px solid #c9a227;border-radius:10px;background:rgba(201,162,39,.12);color:#f0d68a;margin-bottom:8px"><b>⚠ ${l.length === 1 ? 'Una pieza es muy alta' : `${l.length} piezas son muy altas`} para un grupo de nivel ${EscalaCalidad.grupo()}</b> <span class="hint">Lo más alto que le toca es ${esc(EscalaCalidad.CORTO[EscalaCalidad.tope(EscalaCalidad.grupo())])}. Podés dejarla o destildarla.</span></div>` : '')(altos.filter(filtro).filter(i => !rep.quitados.has(i.clave)));
    const itemHtml = i => `<label class="reporte-loot-item" style="cursor:pointer;display:inline-flex;gap:5px;align-items:center${rep.quitados.has(i.clave) ? ';opacity:.45' : ''}" title="${i.template.estimado ? 'Precio estimado por comparación con el catálogo' : ''}">
      <input type="checkbox" data-rep-item="${esc(i.clave)}"${rep.quitados.has(i.clave) ? '' : ' checked'}>${detalleItem(i) ? `<span class="glo" tabindex="0" data-glo-txt="${esc(detalleItem(i))}" style="color:#8FD3F0;text-decoration:underline dotted rgba(143,211,240,.7);text-underline-offset:2px;cursor:help">${esc(i.nombre)}</span>` : esc(i.nombre)}${i.trofeo ? ' 🏆' : ''}${avisoAlto(i)}${rep.quitados.has(i.clave) && esEquipoDeCreep(i) && rep.ocultosDespojos !== false ? ` <span class="hint" style="font-size:11px">→ ${fmt(despojosDe(i))} despojos</span>` : ''}${i.drop ? ` <span class="hint" style="font-size:11px">(${i.usado ? 'lo usó' : 'no lo usó'})</span> <button type="button" class="iconbtn" data-rep-reroll="${esc(i.clave)}" title="Cambiarlo por otro al azar (de su arquetipo, con las chances del nivel del grupo)" style="padding:0 4px;margin:0">🎲</button>` : ''} <span class="reporte-loot-precio">${fmt(i.precioCompra)} DDE${i.template.estimado ? ' (est.)' : ''}</span><button type="button" class="iconbtn" data-rep-ver="${esc(i.clave)}" style="padding:2px 8px;font-size:11px">Ver</button></label>`;
    const porCreep = filtro => {
      const bloques = filas.filter(f => f.items.some(filtro)).map(f => `<div class="reporte-loot-creep"><div class="reporte-loot-nombre">${esc(f.sc.nombre)}</div><div class="reporte-loot-items">${f.items.filter(filtro).map(itemHtml).join('')}</div></div>`).join('');
      const exs = extras.filter(filtro), ex = exs.length ? `<div class="reporte-loot-creep"><div class="reporte-loot-nombre">Botín extra</div><div class="reporte-loot-items">${exs.map(itemHtml).join('')}</div></div>` : '';
      return bloques + ex;
    };
    const jug = rep.jugadores;
    const jugadoresHtml = campo => jug === null ? '<div class="hint">Cargando personajes…</div>'
      : jug.length ? jug.map(j => {
          const p = rp.porJugador.find(x => x.j === j);
          const extra = campo === 'dde'
            ? `<span class="rep-valor" title="Extra por circunstancias particulares (puede ser negativo)"><span class="hint" style="font-weight:400">extra</span> <input type="number" step="1" class="rep-num${p && p.ddeExtra ? ' editado' : ''}" data-rep-dde="${esc(j.id)}" value="${p ? p.ddeExtra : 0}"> DDE</span><span class="rep-final">= <b>+${fmt(p ? p.dde : 0)}</b> DDE${p && p.ekeko ? ` <span class="hint">(🔮 +${fmt(p.ekeko)})</span>` : ''}</span>`
            : `<span class="rep-valor" title="Extra por circunstancias particulares (puede ser negativo)"><span class="hint" style="font-weight:400">extra</span> <input type="number" step="1" class="rep-num${p && p.xpExtra ? ' editado' : ''}" data-rep-xp="${esc(j.id)}" value="${p ? p.xpExtra : 0}"> XP</span><span class="rep-final">= <b>+${fmt(p ? p.xp : 0)}</b> XP</span>`;
          // ⭐ En el paso de la experiencia: su nivel, la XP que tiene / la que pide el próximo, lo que le falta y qué pasa con lo que cobra.
          const gp = campo === 'xp' ? progresoXp(j.xp, j.incluido && p ? p.xp : 0) : null, g = progresoXpTexto(gp);
          const xpHtml = g ? `<span class="reporte-nivel rep-xp-tiene" style="font-size:11px;color:#c8d1dc">⭐ ${esc(g.tiene)}</span>${j.incluido ? `<span class="reporte-nivel rep-xp-cobra" style="font-size:11px;${gp.sube ? 'color:#8fe3a2;font-weight:700' : 'color:#e6c66a'}">${gp.sube ? '⬆ ' : '→ '}${esc(g.cobra)}</span>` : ''}` : '';
          return `<label class="reporte-fila${j.incluido ? '' : ' no-cuenta'}" style="cursor:pointer;gap:8px;align-items:center">
          ${campo === 'dde' ? `<input type="checkbox" data-rep-jug="${esc(j.id)}"${j.incluido ? ' checked' : ''}>` : ''}
          <span class="reporte-nombre">${esc(j.nombre)}${j.dueno ? `<span class="reporte-nivel">${esc(j.dueno)}</span>` : ''}${xpHtml}</span>
          <span class="reporte-estado ${j.estado === 'en pie' ? 'escapo' : 'derrotado'}">${esc(j.estado)}</span>
          ${j.incluido ? extra : '<span class="reporte-xp">no cobra</span>'}</label>`;
        }).join('')
      : '<div class="hint">Todavía no hay personajes en la partida.</div>';

    let cuerpo = '';
    // 📋 Ver el grupo (2026-11-03, dueño: «que a simple vista ayude a elegir qué poner y qué no»): en Equipo y en Publicar.
    const botonGrupo = `<div style="margin-bottom:8px"><button type="button" class="btn" data-rep-grupo title="Slots vacíos, stats, resistencias y debilidades de los que cobran, y a quién le sirve cada pieza del botín">📋 Ver el grupo</button></div>`;
    const botonCatalogo = `<div style="margin-top:10px"><button type="button" class="btn" data-rep-extra-catalogo title="Elegir uno o varios ítems del catálogo y sumarlos al botín">📦 Sumar del catálogo</button></div>`;
    if(paso === 'equipo'){
      const eq = porCreep(i => !esConsumible(i));
      cuerpo = `${botonGrupo}${altosHtml(i => !esConsumible(i))}<label class="reporte-contar-escapados" style="margin-bottom:8px"><input type="checkbox" data-rep-ocultos${rep.ocultosDespojos !== false ? ' checked' : ''}> Lo que destildes del equipo de un creep se convierte en despojos: un cuarto de su precio de compra (como lo que nadie toma del botín), repartidos entre los que cobran${rp.despojosEquipo ? ` · ahora <b>${fmt(rp.despojosEquipo)} despojos</b>${rp.n ? ` (${fmt(rp.despojosCada)} c/u)` : ''}` : ''}</label>
        <div class="reporte-loot-lista">${eq || '<div class="hint">Ningún creep derrotado suelta equipo.</div>'}</div>
        ${botonCatalogo}
        <div style="display:flex;gap:6px;margin-top:8px"><input type="text" data-rep-extra-nombre placeholder="…o escribí uno especial (nombre)" style="flex:1"><input type="number" min="0" data-rep-extra-precio placeholder="Precio" style="width:90px"><button type="button" class="btn" data-rep-extra-add>+ Sumar</button></div>`;
    }else if(paso === 'consumibles'){
      const co = porCreep(esConsumible);
      cuerpo = `${altosHtml(esConsumible)}${co ? `<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><span class="hint">🎲 cambia un consumible por otro al azar</span>${ayudaBotin()}</div>` : ''}<div class="reporte-loot-lista">${co || '<div class="hint">Ningún creep derrotado lleva consumibles.</div>'}</div>${botonCatalogo}`;
    }else if(paso === 'doblones'){
      const oroHtml = filas.filter(f => f.derrotado && f.oro).map(f => `<div class="reporte-fila"><span class="reporte-nombre">${esc(f.sc.nombre)}</span><span class="reporte-xp">${fmt(f.oro)} DDE</span></div>`).join('');
      cuerpo = `<div class="reporte-lista">${oroHtml || '<div class="hint">Ningún creep derrotado llevaba oro.</div>'}</div>
        <div class="reporte-total">Oro total: <b>${fmt(rp.oroTotal)} DDE</b> (ya incluye su variación de ±20 %) ·${rp.n ? `<b>${fmt(rp.ddeCada)}</b> DDE por jugador (÷${rp.n}, hacia arriba)` : 'elegí al menos un jugador'}</div>
        <div class="rep-por-jugador"><label>Oro por jugador <input type="number" min="0" step="1" class="rep-num rep-num-grande${rep.ddePorJugador !== null ? ' editado' : ''}" data-rep-todos="dde" value="${rp.ddeValor}"> DDE</label>
          ${rep.ddePorJugador !== null ? `<button type="button" class="iconbtn" data-rep-reset title="Volver a lo calculado">↺ calculado</button>` : '<span class="hint">calculado: se puede cambiar</span>'}</div>
        <div class="reporte-seccion-titulo">Quién cobra</div><div class="reporte-lista">${jugadoresHtml('dde')}</div>`;
    }else if(paso === 'experiencia'){
      const filasHtml = filas.map(f => `<div class="reporte-fila${f.cuenta ? '' : ' no-cuenta'}"><span class="reporte-nombre">${esc(f.sc.nombre)}<span class="reporte-nivel">Lv ${fmt(num(f.sc.nivel))}</span></span>
        ${f.derrotado ? `<span class="reporte-estado derrotado">Derrotado</span>`
          : `<label class="reporte-estado ${f.escapo ? 'escapo' : 'no-escapo'}" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px" title="${f.escapo ? 'Cuenta como que escapó. Destildalo si no estuvo en este combate (por ejemplo, uno armado para otro encuentro): no cuenta para nada.' : 'No cuenta en este combate. Tildalo si escapó.'}${f.portal ? ' Se fue por un Town portal.' : ''}"><input type="checkbox" data-rep-escapo="${esc(f.sc.id)}"${f.escapo ? ' checked' : ''}> ${f.escapo ? (f.portal ? 'Escapó 🌀' : 'Escapó') : 'No cuenta'}${f.oculto && !f.portal ? ' 🙈' : ''}</label>`}<span class="reporte-xp">${f.cuenta ? `+${fmt(f.xp)} XP` : '—'}</span></div>`).join('');
      cuerpo = `<div class="reporte-lista">${filasHtml}</div>
        ${hayEscapados ? `<label class="reporte-contar-escapados"><input type="checkbox" data-rep-escapados ${rep.contarEscapados ? 'checked' : ''}> Contar la XP de los que escaparon (${fmt(XP_ESCAPO_PCT * 100)} % de lo que darían derrotados)</label>` : ''}
        <div class="reporte-total">XP total: <b>${fmt(rp.xpTotal)}</b> · ${rp.n ? `por jugador (÷${rp.n}, hacia arriba): <b>${fmt(rp.xpBase)}</b>` : 'elegí al menos un jugador (paso Doblones)'}</div>
        <div class="rep-por-jugador"><label>Experiencia por jugador <input type="number" min="0" step="1" class="rep-num rep-num-grande${rep.xpPorJugador !== null ? ' editado' : ''}" data-rep-todos="xp" value="${rp.xpValor}"> XP</label>
          ${rep.xpPorJugador !== null ? `<button type="button" class="iconbtn" data-rep-reset title="Volver a lo calculado">↺ calculado</button>` : '<span class="hint">calculado: se puede cambiar</span>'}</div>
        <div class="reporte-lista">${jugadoresHtml('xp')}</div>`;
    }else{
      const items = itemsPublicables(rep, r), eq = items.filter(i => !esConsumible(i)), co = items.filter(esConsumible);
      cuerpo = `${botonGrupo}<div class="reporte-lista">
        <div class="reporte-fila reporte-fila-lista"><span class="reporte-nombre">🗡 Equipo</span><span class="reporte-xp">${eq.length ? esc(eq.map(i => i.nombre).join(', ')) : 'nada'}</span></div>
        <div class="reporte-fila reporte-fila-lista"><span class="reporte-nombre">🧪 Consumibles</span><span class="reporte-xp">${co.length ? esc(co.map(i => i.nombre).join(', ')) : 'nada'}</span></div>
        ${(() => {   // 💰 Lo que vale el botín publicado (dueño, 2026-11-03: «el valor de cuánto DDE obtendrían looteando o vendiendo todo el botín»)
          const precio = i => num(i.precioCompra !== undefined ? i.precioCompra : i.template && i.template.precioCompra);
          const compra = items.reduce((a, i) => a + precio(i), 0);
          if(!items.length || !compra) return '';
          const venta = items.reduce((a, i) => a + Math.floor(precio(i) / 2), 0);
          const desp = items.reduce((a, i) => a + num(K.despojosDePrecio(precio(i))), 0);
          const n = rp.n || 0, cada = v => n ? ` · ~${fmt(Math.ceil(v / n))} c/u entre ${n}` : '';
          return `<div class="reporte-fila reporte-fila-lista" title="Lo que vale lo que se publica: comprado en una tienda, vendido en una tienda (la mitad del precio de compra) o, lo que nadie toma, convertido en despojos (un cuarto)"><span class="reporte-nombre">💰 Valor del botín</span><span class="reporte-xp">Si venden todo: <b>~${fmt(venta)} DDE</b>${cada(venta)}<br><span class="hint" style="font-weight:400">si nadie toma nada y se despoja: ~${fmt(desp)} DDE${cada(desp)} · en una tienda costaría ${fmt(compra)} DDE</span></span></div>`;
        })()}
        ${rp.despojosEquipo ? `<div class="reporte-fila reporte-fila-lista" title="${esc(ocultos(rep, r).map(o => `${o.i.nombre} (${o.i.origen}): ${fmt(o.valor)} despojos`).join('\n'))}"><span class="reporte-nombre">🧰 Equipo que no se ofrece</span><span class="reporte-xp">${esc(ocultos(rep, r).map(o => o.i.nombre).join(', '))} → ${fmt(rp.despojosEquipo)} despojos</span></div>` : ''}
        ${rp.porJugador.map(({j, xp, dde, despojos}) => `<div class="reporte-fila"><span class="reporte-nombre">${esc(j.nombre)}${(g => g && g.sube ? ` <span class="reporte-nivel" style="color:#8fe3a2;font-weight:700">⬆ sube a nivel ${fmt(g.nivelDespues)}</span>` : '')(progresoXp(j.xp, xp))}</span><span class="reporte-estado ${j.estado === 'en pie' ? 'escapo' : 'derrotado'}">${esc(j.estado)}</span><span class="reporte-xp">+${fmt(xp)} XP · +${fmt(dde)} DDE${despojos ? ` · +${fmt(despojos)} despojos` : ''}</span></div>`).join('') || '<div class="hint">Nadie cobra: elegí al menos un jugador (paso Doblones).</div>'}
      </div>`;
    }
    const nav = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${PASOS_BOTIN.map((p, i) => `<button type="button" class="iconbtn" data-rep-ir="${p.id}" style="${p.id === paso ? 'font-weight:700;border-color:#c9a227;color:#f3e2a0' : ''}">${i + 1}. ${esc(p.nombre)}</button>`).join('')}</div>`;
    const consejo = `<div class="hint" style="margin:4px 0 10px;padding:8px 10px;border-left:3px solid #c9a227;background:rgba(201,162,39,.08)">💡 ${esc(P.consejo)}</div>`;
    const pie = `<div style="display:flex;justify-content:space-between;margin-top:12px">${k > 0 ? `<button type="button" class="btn" data-rep-ir="${PASOS_BOTIN[k - 1].id}">← ${esc(PASOS_BOTIN[k - 1].nombre)}</button>` : '<span></span>'}${k < PASOS_BOTIN.length - 1 ? `<button type="button" class="btn" data-rep-ir="${PASOS_BOTIN[k + 1].id}">${esc(PASOS_BOTIN[k + 1].nombre)} →</button>` : ''}</div>`;
    const html = `${nav}<div class="reporte-seccion-titulo">${k + 1}. ${esc(P.nombre)}</div>${consejo}${cuerpo}${pie}`;
    return {html, publicar: paso !== 'publicar' ? 'oculto' : rep.publicando || !rp.n ? 'inactivo' : 'activo', faltanJugadores: rep.jugadores === null && !rep.cargando};
  }
  // Un control de la ventana cambió (evento change): true si hay que redibujar.
  function cambio(rep, t){
    const d = t && t.dataset;
    if(!d) return false;
    if(d.repItem !== undefined){ if(t.checked) rep.quitados.delete(d.repItem); else rep.quitados.add(d.repItem); return true; }
    if(d.repJug !== undefined){ const j = (rep.jugadores || []).find(x => x.id === d.repJug); if(j) j.incluido = t.checked; return true; }
    if(d.repTodos === 'xp'){ rep.xpPorJugador = Math.max(0, Math.round(num(t.value))); return true; }
    if(d.repTodos === 'dde'){ rep.ddePorJugador = Math.max(0, Math.round(num(t.value) * 100) / 100); return true; }
    if(d.repXp !== undefined || d.repDde !== undefined){
      const id = d.repXp || d.repDde, campo = d.repXp ? 'xp' : 'dde';
      (rep.extra[id] = rep.extra[id] || {})[campo] = Math.round(num(t.value) * 100) / 100;
      return true;
    }
    if(d.repEscapados !== undefined){ rep.contarEscapados = t.checked; return true; }
    if(d.repCobrar !== undefined){ (rep.recobrar = rep.recobrar || {})[d.repCobrar] = !!t.checked; return true; }   // 💰 2026-12-22
    if(d.repEscapo !== undefined){ (rep.escapoMarca = rep.escapoMarca || {})[d.repEscapo] = !!t.checked; return true; }   // 🌀 P418 3
    if(d.repOcultos !== undefined){ rep.ocultosDespojos = t.checked; return true; }
    if(d.repSimCae !== undefined){ if(!rep.simulacion) return false; (rep.simCae = rep.simCae || {})[d.repSimCae] = !!t.checked; return true; }   // 🔮 solo en memoria
    return false;
  }
  // Un botón de la ventana (evento click): true (redibujar) | {ver: ítem} | {toast} | null (no era de acá). `raiz` = donde están los campos.
  function clic(rep, b, raiz, creeps, cat){
    const d = b && b.dataset;
    if(!d) return null;
    if(d.repVer !== undefined){
      const r = generar(rep, creeps, cat);
      const it = [...r.filas.flatMap(f => f.items), ...itemsExtra(rep)].find(i => i.clave === d.repVer);
      return it ? {ver: it.template} : null;
    }
    if(d.repIr !== undefined){ rep.paso = d.repIr; return true; }   // 📋 los pasos
    if(d.repCobrarTodos !== undefined){ rep.recobrar = {}; cobradosEnMapa(rep, creeps).forEach(sc => { rep.recobrar[sc.id] = true; }); return true; }
    if(d.repAvanzar !== undefined){ rep.simulacion = false; rep.simCae = {}; return true; }   // (en Avanzar cuentan los creeps como están)
    if(d.repSimReal !== undefined){ rep.simCae = {}; return true; }
    if(d.repSimTodos !== undefined){
      if(!rep.simulacion) return null;
      rep.simCae = {};
      generar(rep, creeps || [], cat || []).filas.forEach(f => { rep.simCae[f.sc.id] = true; });
      return true;
    }   // 🔮 → ▶ el fin de combate de verdad, con lo ajustado
    if(d.repGrupo !== undefined){   // 📋 Ver el grupo (2026-11-03, dueño): slots vacíos, stats, resistencias y debilidades de los que cobran (comun/grupo-botin.js)
      const items = itemsPublicables(rep, generar(rep, creeps, cat));
      const jugadores = (rep.jugadores || []).filter(j => j.incluido);
      const ir = () => GrupoBotin.abrir({jugadores, items});
      if(typeof GrupoBotin !== 'undefined') ir();
      else{
        const s = document.createElement('script'); s.src = '../comun/grupo-botin.js?v=hover1224';
        s.onload = ir; s.onerror = () => console.error('📋 No se pudo cargar grupo-botin.js');
        document.head.appendChild(s);
      }
      return {abierto: true};
    }
    if(d.repReset !== undefined){ if(rep.paso === 'experiencia') rep.xpPorJugador = null; else if(rep.paso === 'doblones') rep.ddePorJugador = null; else { rep.xpPorJugador = null; rep.ddePorJugador = null; } return true; }
    if(d.repReroll !== undefined){   // 🎲 otro consumible al azar, antes de publicar
      const r = generar(rep, creeps, cat);
      const it = r.filas.flatMap(f => f.items).find(i => i.clave === d.repReroll && i.drop);
      const sc = it && (creeps || []).find(s => s.id === it.scId);
      if(!sc || !dropReroll(rep, cat, sc, it.dropIdx)) return {toast: 'No se pudo volver a tirar'};
      rep.quitados.delete(d.repReroll);
      return true;
    }
    if(d.repExtraCatalogo !== undefined) return {catalogo: true};   // la ventana la abre quien dibuja (elegirExtra)
    if(d.repExtraAdd !== undefined){
      const nombre = raiz.querySelector('[data-rep-extra-nombre]').value.trim();
      if(!nombre) return {toast: 'Escribí el nombre del ítem extra'};
      rep.extras.push({nombre: nombre.slice(0, 60), precioCompra: Math.max(0, num(raiz.querySelector('[data-rep-extra-precio]').value))});
      return true;
    }
    return null;
  }

  // Línea verde en la Mesa (comun/mesa.js, desde 'recompensa').
  async function lineaVerde(origen, formula){
    if(!fbDb || !fbUsuario || !fbMiembro) return;
    try{
      await fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: '', origen: String(origen).slice(0, 200), formula: String(formula || '').slice(0, 600),
        rolls: [], mod: 0, total: 0, desde: 'recompensa', cuando: firebase.firestore.FieldValue.serverTimestamp(),
      });
    }catch(err){ console.error('No se pudo escribir la línea verde en la Mesa:', err); }
  }

  /* 🌿 Al terminar el proceso de verdad (dueño, 2026-11-20: «al poner finalizar combate y terminar con todo ese proceso, el mapa automáticamente
     se vuelva a poner en modo narrativo»): al cerrar el botín (despojar) o al publicar sin ítems, el mapa publicado pasa de combate a narrativo
     con la misma escritura del interruptor del mapa (TokensAuto.ponerModo). Si ya estaba en narrativo, nada. En una simulación no se llega acá.
     Si falla, el combate queda bien cerrado igual (el GM lo cambia a mano con el interruptor). → true si lo cambió. */
  const AVISO_NARRATIVO = '🌿 El mapa volvió a modo narrativo';
  /* El mismo aviso, bien a la vista (dueño, 2026-11-20: «quiero que lo pongas integrado al mismo mensaje de cómo quedó el grupo, porque el cartelito
     verde ese pasa bastante desapercibido»): la franja de arriba del cartel «🩺 Cómo quedó el grupo» del GM (vtt-hexgrid/js/81) y un renglón del
     «🎁 Botín concluido» de cada jugador (js/11). Para que el jugador lo sepa, su recompensa lleva `narrativo: true` cuando el mapa publicado está en
     combate al pagarla (o sea, cuando este fin de combate lo va a pasar a narrativo). */
  const AVISO_NARRATIVO_FIN = '🌿 Terminó el combate: el mapa volvió a modo narrativo';
  async function mapaEnCombate(){
    try{ return typeof TokensAuto !== 'undefined' && !!TokensAuto.publicadoEnCombate && !!(await TokensAuto.publicadoEnCombate()).combate; }
    catch(err){ console.error('No se pudo leer el modo del mapa:', err); return false; }
  }
  async function volverANarrativo(){
    try{ return typeof TokensAuto !== 'undefined' && !!(await TokensAuto.volverANarrativo()); }
    catch(err){ console.error('No se pudo volver el mapa a modo narrativo:', err); return false; }
  }

  // 📢 Publicar despojos. `confirmar(texto)` → bool (o promesa); `alEmpezar()` se llama al ponerse a escribir (para redibujar).
  // Con ítems en el botín, la XP y el oro se cargan en las fichas al CERRAR el botín (despojar); sin ítems, ya mismo.
  async function publicar(rep, {creeps, cat, combateActual, confirmar, alEmpezar}){
    if(rep.publicando) return null;
    if(rep.simulacion) return {error: 'Es una simulación: no se publica nada (▶ Pasar a Avanzar para repartir de verdad)'};
    if(!fbDb || !fbMiembro || !fbMiembro.gm) return {error: 'Solo el GM de la partida puede publicar'};
    const r = generar(rep, creeps, cat);
    const rp = calcularReparto(rep, r);
    if(!rp.n) return {error: 'Elegí al menos un jugador'};
    if(combateActual && combateActual.estado === 'publicado') return {error: 'Hay un botín anterior sin cerrar: cerralo primero con 🎁 Despojos (ahí se pagan su XP y su oro)'};
    const items = itemsPublicables(rep, r);
    if(!(await confirmar(`¿Publicar los despojos?\n\n${rp.porJugador.map(({j, xp, dde, despojos}) => `· ${j.nombre}: +${fmt(xp)} XP, +${fmt(dde)} DDE${despojos ? `, +${fmt(despojos)} despojos` : ''}`).join('\n')}\n· ${items.length} ítem(s) en el botín\n\n${items.length ? 'La XP y el oro se cargan en las fichas cuando cierres el botín (último paso, 🎁 Despojos). A los jugadores se les abre la ventana en el mapa para que elijan.' : 'Como no hay ítems, la XP y el oro se cargan solos en las fichas.'}`))) return null;
    rep.publicando = true;
    if(alEmpezar) await alEmpezar();   // (el mapa arranca ahí lo de «al terminar el combate»: que llegue antes que el botín)
    try{
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      const aNarrativo = !items.length && await mapaEnCombate();   // 🌿 sin ítems el combate termina acá: el cartel del jugador también lo dice
      const batch = fbDb.batch();
      if(!items.length) rp.porJugador.forEach(({j, xp, dde, despojos}) => {
        batch.set(fbDb.collection(fbRutaCampana('recompensas')).doc(), {fichaId: j.id, duenoUid: j.duenoUid, nombre: j.nombre.slice(0, 60), xp, dde, despojos: despojos || 0, estado: j.estado, aplicada: false, creado: ts, ...(aNarrativo ? {narrativo: true} : {})});
      });
      // `despojos`: los del equipo que no se ofrece (se pagan al cerrar el botín, con la XP y el oro).
      batch.set(fbDb.doc(fbRutaCampana('combate/actual')), {numero: Date.now(), estado: items.length ? 'publicado' : 'cerrado', titulo: 'Batalla terminada', items: items.length, creado: ts,
        jugadores: rp.porJugador.slice(0, 30).map(({j, xp, dde, despojos}) => ({fichaId: j.id, duenoUid: j.duenoUid, nombre: j.nombre.slice(0, 60), estado: j.estado, xp: Math.round(xp), dde: Math.round(dde * 100) / 100, despojos: despojos || 0}))});
      batch.delete(refEscapados());   // 🌀 los que escaparon por un portal ya cuentan en este combate: no pasan al siguiente
      items.forEach(i => {
        batch.set(fbDb.collection(fbRutaCampana('botin')).doc(), {nombre: String(i.nombre).slice(0, 80), json: JSON.stringify(i.template), origen: String(i.origen).slice(0, 80),
          precioCompra: num(i.precioCompra), despojos: K.despojosDePrecio(i.precioCompra), tomadoPor: '', tomadoNombre: '', creado: ts});
      });
      await batch.commit();
      const lineas = rp.porJugador.map(({j, xp, dde, despojos}) => `${j.nombre}: +${fmt(xp)} XP${j.estado !== 'en pie' ? ` (${j.estado})` : ''}, +${fmt(dde)} DDE${despojos ? `, +${fmt(despojos)} despojos` : ''}`).join(' · ');
      await lineaVerde('🎁 Recompensas del combate', lineas + (items.length ? ` · ${items.length} ítem(s) en el botín` : ''));
      return {ok: true, items, filas: r.filas, narrativo: items.length ? false : await volverANarrativo()};   // 🌿 sin ítems, el combate terminó acá
    }catch(err){
      console.error('No se pudieron publicar las recompensas:', err);
      rep.publicando = false;
      return {error: err.code === 'permission-denied' ? 'Faltan las reglas nuevas de Firebase (recompensas/botín): pegalas en la consola' : 'No se pudo publicar — mirá la consola'};
    }
  }

  /* ---------- Botín pendiente (GM): lo que los jugadores no tomaron → "Despojar" ----------
     campanas/<id>/botin/*: un doc por ítem ({nombre, json, despojos, tomadoPor, tomadoNombre, tomadoFicha, disputa}).
     Despojar suma los despojos de lo que quedó, los reparte entre los jugadores elegidos (hacia arriba) como
     recompensas (la ficha las aplica sola) y borra el botín. Lo reclamado (con tomadoFicha: 2026-10-08, reclamar y disputar) va en la
     recompensa de ese personaje (`items`, la plantilla de cada uno) y llega a su mochila; una disputa abierta se corta y el ítem queda
     para quien lo reclamó. */
  function nuevoBotin(){ return {docs: [], jugadores: null, incluidos: new Set(), ocupado: false}; }
  async function jugadoresBotin(){
    const fichas = await fbDb.collection(fbRutaCampana('fichas')).get();
    return fichas.docs.map(d => ({id: d.id, nombre: String(d.data().nombre || 'Sin nombre'), duenoUid: d.data().duenoUid})).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }
  function botinVista(st){
    const libres = st.docs.filter(d => !d.tomadoPor);
    const tomados = st.docs.filter(d => d.tomadoPor);
    const enDisputa = tomados.filter(d => d.disputa).length;
    const total = libres.reduce((a, d) => a + num(d.despojos), 0);
    const jug = st.jugadores;
    const n = jug ? jug.filter(j => st.incluidos.has(j.id)).length : 0;
    const cada = n ? Math.ceil(total / n) : 0;
    const html = `
    <div class="reporte-seccion-titulo">Sin tomar (${libres.length})</div>
    <div class="reporte-loot-items">${libres.length ? libres.map(d => `<span class="reporte-loot-item">${esc(d.nombre)} <span class="reporte-loot-precio">${fmt(num(d.despojos))} despojos</span> <button type="button" class="iconbtn" data-botin-ver="${esc(d.id)}" style="padding:2px 8px;font-size:11px">Ver</button></span>`).join('') : '<span class="hint">No queda nada sin tomar.</span>'}</div>
    ${tomados.length ? `<div class="reporte-seccion-titulo" style="margin-top:12px">Reclamados (${tomados.length})${enDisputa ? ` · ✊ ${enDisputa} en disputa` : ''}</div>
      <div class="reporte-loot-items">${tomados.map(d => `<span class="reporte-loot-item" style="opacity:.7">${esc(d.nombre)} → ${esc(d.tomadoNombre || '?')}${d.disputa ? ' ✊' : ''} <button type="button" class="iconbtn" data-botin-ver="${esc(d.id)}" style="padding:2px 8px;font-size:11px">Ver</button></span>`).join('')}</div>` : ''}
    <div class="reporte-seccion-titulo" style="margin-top:14px">Despojar: ${fmt(total)} despojos${n ? ` → ${fmt(cada)} c/u (hacia arriba)` : ''}</div>
    ${jug === null ? '<div class="hint">Cargando personajes…</div>' : jug.map(j => `<label class="reporte-fila" style="cursor:pointer;gap:8px;align-items:center"><input type="checkbox" data-botin-jug="${esc(j.id)}"${st.incluidos.has(j.id) ? ' checked' : ''}><span class="reporte-nombre">${esc(j.nombre)}</span></label>`).join('')}
    <div class="hint" style="margin-top:6px">Cerrar esta ventana <b>no despoja</b>: el botín sigue abierto y la volvés a abrir con 🎁 Despojos. Cuando todos hayan elegido, apretá el botón de abajo: lo que nadie tomó se convierte en despojos y se reparte, <b>recién ahí se cargan en las fichas la experiencia, el oro y lo reclamado</b> (a la mochila de quien lo tiene), y el botín se cierra del todo.${enDisputa ? ' Una disputa que no terminó se corta: el ítem queda para quien lo reclamó primero.' : ''}</div>`;
    return {html, boton: libres.length ? '🏁 Despojar lo que nadie tomó y repartir XP y oro' : '🏁 Cerrar botín y repartir XP y oro'};
  }
  function botinCambio(st, t){
    if(!t || !t.dataset || t.dataset.botinJug === undefined) return false;
    if(t.checked) st.incluidos.add(t.dataset.botinJug); else st.incluidos.delete(t.dataset.botinJug);
    return true;
  }
  // El ítem de un doc del botín (para Ver), o null.
  function botinItem(st, id){
    const d = st.docs.find(y => y.id === id);
    let it = null;
    try{ it = JSON.parse((d && d.json) || 'null'); }catch(e){}
    return it ? {...it, nombre: it.nombre || d.nombre} : null;
  }
  async function despojar(st, {combateActual, confirmar, alEmpezar}){
    if(st.ocupado) return null;
    const libres = st.docs.filter(d => !d.tomadoPor);
    if(!st.jugadores){ try{ st.jugadores = await jugadoresBotin(); }catch(err){ console.error(err); } }   // (el dueño de cada personaje, para lo reclamado)
    const reclamados = st.docs.filter(d => d.tomadoPor && d.tomadoFicha);   // (sin tomadoFicha: tomado a la vieja, ya está en una mochila)
    const porFicha = new Map();
    reclamados.forEach(d => { if(!porFicha.has(d.tomadoFicha)) porFicha.set(d.tomadoFicha, []); porFicha.get(d.tomadoFicha).push(d); });
    const disputas = st.docs.filter(d => d.disputa).map(d => d.disputa);
    const elegidos = (st.jugadores || []).filter(j => st.incluidos.has(j.id));
    const cobran = (combateActual && Array.isArray(combateActual.jugadores)) ? combateActual.jugadores : [];
    const total = libres.reduce((a, d) => a + num(d.despojos), 0);
    const cada = elegidos.length ? Math.ceil(total / elegidos.length) : 0;
    const lineasPago = cobran.map(c => `${c.nombre}: +${fmt(num(c.xp))} XP, +${fmt(num(c.dde))} DDE${num(c.despojos) ? `, +${fmt(num(c.despojos))} despojos del equipo que no se ofreció` : ''}`).join('\n');
    const lineasItems = reclamados.length ? `\n· Lo reclamado (${reclamados.length} ítem/s) va a la mochila de quien lo tiene${disputas.length ? ` (${disputas.length} en disputa: se corta y queda para quien lo reclamó primero)` : ''}.` : '';
    if(!(await confirmar(`¿Cerrar el botín?\n\n· ${libres.length ? `Lo que nadie tomó (${libres.length} ítem/s) se convierte en ${total} despojos: ${cada} para cada uno de ${elegidos.length} personaje(s).` : 'No queda nada sin tomar.'}${lineasItems}\n· Se cargan en las fichas la experiencia y el oro de la batalla:\n${lineasPago || '(nada)'}`))) return null;
    st.ocupado = true;
    if(alEmpezar) alEmpezar();
    try{
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      const aNarrativo = await mapaEnCombate();   // 🌿 el cartel «Botín concluido» del jugador también dice que el mapa vuelve a narrativo
      const batch = fbDb.batch();
      // Un solo pago por personaje: la XP y el DDE de la batalla + su parte de los despojos. La ficha del dueño lo aplica sola.
      const ids = [...new Set([...cobran.map(c => c.fichaId), ...elegidos.map(j => j.id), ...porFicha.keys()])];
      ids.forEach(id => {
        const c = cobran.find(x => x.fichaId === id), e = elegidos.find(x => x.id === id), f = (st.jugadores || []).find(x => x.id === id);
        const xp = c ? num(c.xp) : 0, dde = c ? num(c.dde) : 0, desp = (e ? cada : 0) + (c ? num(c.despojos) : 0);   // + los del equipo que no se ofreció
        const items = (porFicha.get(id) || []).map(d => String(d.json || '')).filter(Boolean);
        const duenoUid = (c && c.duenoUid) || (f && f.duenoUid) || '';
        if(!duenoUid || !(xp > 0 || dde > 0 || desp > 0 || items.length)) return;
        batch.set(fbDb.collection(fbRutaCampana('recompensas')).doc(), {fichaId: id, duenoUid, nombre: String((c && c.nombre) || (f && f.nombre) || '').slice(0, 60), xp, dde, despojos: desp, ...(items.length ? {items} : {}), estado: (c && c.estado) || 'despojos', aplicada: false, creado: ts, ...(aNarrativo ? {narrativo: true} : {})});
      });
      st.docs.forEach(d => batch.delete(fbDb.collection(fbRutaCampana('botin')).doc(d.id)));
      batch.set(fbDb.doc(fbRutaCampana('combate/actual')), {estado: 'cerrado', cerrado: ts}, {merge: true});   // se inhabilitan los botones 🎁 y se cierra la ventana de los jugadores
      await batch.commit();
      // Las disputas que no terminaron se cortan (el ítem quedó para quien lo reclamó).
      for(const id of disputas){
        try{ await fbDb.collection(fbRutaCampana('ppt')).doc(id).update({estado: 'cancelado', actualizado: ts}); }catch(err){ console.error('No se pudo cortar la disputa:', err); }
      }
      const repartoItems = reclamados.length ? `${reclamados.map(d => `${d.nombre} → ${d.tomadoNombre || '?'}`).join(', ')} · ` : '';
      await lineaVerde('🏁 Botín cerrado', `${libres.length ? `${libres.length} ítem(s) sin tomar → ${fmt(total)} despojos: +${fmt(cada)} c/u a ${elegidos.map(j => j.nombre).join(', ')} · ` : ''}${repartoItems}XP y oro cargados en las fichas`);
      let des = {total: 0, vuelven: 0, rotas: []};
      try{ des = await TokensAuto.desarmarTrampasConsumibles() || des; }catch(err){ console.error('No se pudieron desarmar las trampas consumibles:', err); }
      // Regla del dueño (2026-10-03): al desarmarla, cada trampa tiene 50 % de romperse; las que aguantan vuelven a la mochila de su dueño.
      const nR = des.rotas.length;
      if(des.total) await lineaVerde('🪤 Trampas desarmadas', `${des.total} trampa${des.total === 1 ? '' : 's'} de consumible sin disparar (cada una, 50 % de romperse al desarmarla): ${des.vuelven ? `${des.vuelven} ${des.vuelven === 1 ? 'volvió' : 'volvieron'} a la mochila o al cinturón de su dueño` : 'ninguna volvió'}${nR ? ` · ${nR} se ${nR === 1 ? 'rompió' : 'rompieron'} (${des.rotas.join(', ')})` : ''}`);
      const narrativo = await volverANarrativo();   // 🌿 el proceso terminó: el mapa publicado vuelve a narrativo
      return {ok: true, narrativo, mensaje: 'Botín cerrado ✓ — XP, oro y despojos cargados en las fichas' + (narrativo ? ' · ' + AVISO_NARRATIVO : '') + (des.total ? ` · ${des.total} trampa${des.total === 1 ? '' : 's'} desarmada${des.total === 1 ? '' : 's'}${nR ? ` (${nR} rota${nR === 1 ? '' : 's'})` : ''}` : '')};
    }catch(err){
      console.error('No se pudo despojar:', err);
      return {error: err.code === 'permission-denied' ? 'Faltan las reglas nuevas de Firebase' : 'No se pudo despojar — mirá la consola'};
    }finally{
      st.ocupado = false;
    }
  }

  /* ---------- 💰 Botín estimado de un mapa (2026-10-04, pedido del dueño: «que el máster tenga, al armar un mapa con todos los creeps, cuánto
     oro va a soltar aproximadamente al final: el oro de los creeps y también la venta de todos los ítems que van a dropear») ----------
     Lo mismo que reparte el fin del combate si derrotan a todos: el oro de cada creep (sin el ±20 %), su arma (si no es natural), su equipo y
     su trofeo, contados a lo que paga una tienda (la mitad del precio de compra, como FichaTienda.precioVenta), y el consumible al azar de
     humanos y humanoides como valor esperado (chance × lo que vale en promedio un consumible de cada tier). Es una guía para el GM. */
  const ventaDe = p => Math.round(num(p) / 2 * 100) / 100;
  function dropEsperado(cat, sc){
    const chance = dropChance(sc) + dropSegundo(sc);   // cuántos suelta en promedio
    const m = municionDeCreep(sc);   // + la flecha o el virote seguro del que la usa
    if(!chance && !m && !Array.isArray(sc.consumibleAzar)) return {chance: 0, venta: 0};
    const tabla = dropTabla(nivelBotin(sc));
    const cons = cat.filter(i => i.tipoItem === 'consumibles' && num(i.precioCompra) > 0);
    const prom = pool => pool.reduce((a, c) => a + num(c.precioCompra), 0) / pool.length;
    // Lo que vale en promedio un consumible de esa lista para este creep: por tier (como `dropElegir`; sin el tier más cercano).
    const promedio = (lista, arqs) => { let compra = 0; DROP_TIERS.forEach((t, i) => {
      const pool = lista.filter(c => (c.tier || 'Común') === t && (!arqs || sirveA(c, arqs)));
      if(pool.length) compra += tabla[i] / 100 * prom(pool);
    }); return compra; };
    const fijos = Array.isArray(sc.consumibleAzar) ? sc.consumibleAzar.map(n => cons.find(c => c.nombre === n)).filter(Boolean) : null;   // 🎲 el suyo
    const chances = [dropChance(sc), dropSegundo(sc)];   // (sin saber si lo va a usar: con la chance de cuando no lo usa)
    const compra = (fijos ? fijos.reduce((a, c, i) => a + (chances[i] ?? dropBase(sc)) * num(c.precioCompra), 0) : chance * promedio(poolGeneral(cons), arqsDe(sc))) + (m ? (sc.municionAzar && cons.find(c => c.nombre === sc.municionAzar) ? num(cons.find(c => c.nombre === sc.municionAzar).precioCompra) : promedio(poolMunicion(cons, m))) : 0);
    return {chance, venta: Math.round(compra / 2)};
  }
  function estimar(creeps, cat){
    const filas = (creeps || []).filter(sc => !sc.recompensado).map(sc => {
      const items = itemsDeCreep(cat, sc).map(x => ({nombre: x.nombre, compra: num(x.precioCompra), venta: ventaDe(x.precioCompra), trofeo: !!x.trofeo,
        estimado: !!(x.template && x.template.estimado)}));
      const oro = typeof Combatiente !== 'undefined' && Combatiente.oroConRobos ? Combatiente.oroConRobos(num(sc.oroBase), sc) : Math.max(0, num(sc.oroBase)), venta = items.reduce((a, i) => a + i.venta, 0), drop = dropEsperado(cat, sc);
      return {nombre: K.nombreLimpio(sc), nivel: num(sc.nivel) || 1, jefe: !!sc.jefe, oro, items, venta, drop, xp: xpDeCreep(sc).total, total: oro + venta + drop.venta};
    });
    const suma = f => filas.reduce((a, x) => a + f(x), 0);
    return {filas, oro: suma(x => x.oro), venta: suma(x => x.venta), drop: suma(x => x.drop.venta), xp: suma(x => x.xp), total: suma(x => x.total)};
  }
  function estimadoHtml(est, titulo){
    const r = n => fmt(Math.round(n));
    if(!est.filas.length) return `<p class="hint">${esc(titulo || 'Este mapa')} no tiene creeps (o ya se repartió lo de todos).</p>`;
    const porJug = [3, 4, 5].map(n => `${n}: ~${r(est.total / n)}`).join(' · ');
    const filas = est.filas.sort((a, b) => b.total - a.total).map(f => `<tr style="border-top:1px solid var(--line)">
      <td style="padding:6px 8px;vertical-align:top"><b>${esc(f.nombre)}</b> <span class="hint">Lv ${fmt(f.nivel)}${f.jefe ? ' · jefe' : ''}</span>
        ${f.items.length ? `<div class="hint" style="font-size:12px">${f.items.map(i => `${esc(i.nombre)}${i.trofeo ? ' 🏆' : ''} ${r(i.compra)} → ${fmt(i.venta)}${i.estimado ? ' (est.)' : ''}`).join(' · ')}</div>` : ''}
        ${f.drop.chance ? `<div class="hint" style="font-size:12px">🎲 ${Math.round(f.drop.chance * 100)} % de soltar un consumible (vale ~${r(f.drop.venta)} en promedio)</div>` : ''}</td>
      <td style="padding:6px 8px;text-align:right;vertical-align:top">${r(f.oro)}</td>
      <td style="padding:6px 8px;text-align:right;vertical-align:top">${r(f.venta + f.drop.venta)}</td>
      <td style="padding:6px 8px;text-align:right;vertical-align:top"><b>${r(f.total)}</b></td></tr>`).join('');
    return `<div style="display:flex;flex-direction:column;gap:10px">
      <div style="font-size:15px">Si derrotan a todos: <b>~${r(est.total)} DDE</b> <span class="hint">(oro ${r(est.oro)} ±20 % · venta de lo que sueltan ${r(est.venta)} · consumibles al azar ~${r(est.drop)}) · ${r(est.xp)} XP</span></div>
      <div class="hint">Repartido entre ${porJug} cada uno. Lo que sueltan se cuenta a lo que paga una tienda (la mitad del precio de compra); si se lo quedan, vale como equipo.</div>
      <table style="width:100%;border-collapse:collapse;font-size:13.5px">
        <thead><tr><th style="text-align:left;padding:4px 8px">Creep · lo que suelta (compra → venta)</th><th style="text-align:right;padding:4px 8px">Oro</th><th style="text-align:right;padding:4px 8px">Venta</th><th style="text-align:right;padding:4px 8px">Total</th></tr></thead>
        <tbody>${filas}</tbody></table>
    </div>`;
  }

  /* 📦 Vender el baúl común y repartir (2026-10-14, dueño: «se debería poder vender todo lo del baúl común, y que el oro se reparta entre los
     jugadores activos»). Lo hace el GM: cada ítem a la mitad de su precio de compra (como vender en una tienda, sin el ajuste del vendedor), cada
     despojo a 1 DDE, más el oro que ya estaba en el baúl; se reparte en partes iguales (hacia abajo, en centavos) entre los personajes tildados
     de «quién cuenta» (`jugadores()`), como recompensas (la ficha de cada uno las aplica sola). Lo que no se puede partir queda en el baúl.
     → {error} | {total, cada, n} | null (canceló). `o = {confirmar(texto) → Promise<bool>}`. */
  async function venderBaul(o){
    const col = c => fbDb.collection(fbRutaCampana(c));
    const [snap, js] = await Promise.all([col('baul').get(), jugadores()]);
    const docs = snap.docs.map(d => ({id: d.id, ref: d.ref, ...d.data()}));
    const lineas = [];
    let total = 0;
    docs.filter(x => x.tipo === 'item').forEach(x => {
      let it = null; try{ it = JSON.parse(x.json || 'null'); }catch(e){}
      const u = Math.max(1, num(it && it.unidades) || 1), v = Math.round(num(it && it.precioCompra) / 2 * 100) / 100 * u;
      total += v; lineas.push(`${x.nombre}${u > 1 ? ` ×${u}` : ''}: ${fmt(v)}`);
    });
    const desps = docs.filter(x => x.tipo === 'despojos' && num(x.cantidad) > 0);
    desps.forEach(x => { total += num(x.cantidad); lineas.push(`${fmt(num(x.cantidad))} despojos${x.despojoNombre ? ` (${x.despojoNombre})` : ''}: ${fmt(num(x.cantidad))}`); });
    const ddeDoc = docs.find(x => x.id === 'dde'), dde = num(ddeDoc && ddeDoc.cantidad);
    if(dde > 0){ total += dde; lineas.push(`oro que ya estaba: ${fmt(dde)}`); }
    total = Math.round(total * 100) / 100;
    if(total <= 0) return {error: 'El baúl común está vacío'};
    const inc = js.filter(j => j.incluido);
    if(!inc.length) return {error: 'No hay personajes tildados en «quién cuenta»'};
    const cada = Math.floor(total * 100 / inc.length) / 100, resto = Math.round((total - cada * inc.length) * 100) / 100;
    const texto = ['¿Vender todo el baúl común?', '', ...lineas.map(l => '· ' + l), '',
      `Total: ${fmt(total)} DDE → ${fmt(cada)} DDE para cada uno de ${inc.map(j => j.nombre).join(', ')}.`,
      ...(resto > 0 ? [`Quedan ${fmt(resto)} DDE en el baúl (no se pueden partir).`] : [])].join('\n');
    if(!(await o.confirmar(texto))) return null;
    const ts = firebase.firestore.FieldValue.serverTimestamp();
    const lote = fbDb.batch();
    docs.filter(x => x.tipo === 'item' || x.tipo === 'despojos').forEach(x => lote.delete(x.ref));
    lote.set(col('baul').doc('dde'), {tipo: 'dde', cantidad: resto});
    inc.forEach(j => lote.set(col('recompensas').doc(), {fichaId: j.id, duenoUid: j.duenoUid, nombre: j.nombre.slice(0, 60), xp: 0, dde: cada, despojos: 0, estado: j.estado, aplicada: false, creado: ts}));
    lote.set(col('baulLog').doc(), {accion: 'saco', que: `todo, vendido por ${fmt(total)} DDE (${fmt(cada)} para cada uno)`.slice(0, 160), quien: fbUsuario.uid,
      jugador: String((fbMiembro && fbMiembro.nombre) || 'GM').slice(0, 60), personaje: 'GM', cuando: firebase.firestore.FieldValue.serverTimestamp()});
    try{ await lote.commit(); }
    catch(err){ console.error('No se pudo vender el baúl:', err); return {error: err.code === 'permission-denied' ? 'No hay permiso (¿faltan publicar las reglas?)' : 'No se pudo vender el baúl — mirá la consola'}; }
    if(typeof mesaLinea === 'function') mesaLinea(`📦 El GM vendió el baúl común por ${fmt(total)} DDE: ${fmt(cada)} DDE para cada uno (${inc.map(j => j.nombre).join(', ')})`, 'recompensa');
    return {total, cada, n: inc.length};
  }

  return {AVISO_NARRATIVO, AVISO_NARRATIVO_FIN, elegirModo, venderBaul, itemsDeCreep, dropReroll, sumarExtra, elegirExtra, ayudaBotin, muyAlto, fuera, fueraCambiar, estimar, estimadoHtml, dropEsperado, xpBasePorNivel, xpDeCreep, cae, marcarCobrados, cobradosEnMapa, xpDesgloseTxt, XP_JEFE, XP_ESCAPO_PCT, FACTOR_XP_ESTADO, nuevo, creepsEnMapa, unirEscapados, yaCobrado, escapadosLimpiar, oroDeCreep, DROP_CHANCE, DROP_OTROS, DROP_TIERS, dropChance, dropSegundo, dropTabla, dropTier, dropDeCreep, municionDeCreep, cuantosAlAzar, consumibleAlAzar, darConsumiblesAlAzar, quitarConsumiblesAlAzar, arquetiposBotin, arqsDe, tierPorPrecio, precioEstimadoArma, precioEstimadoEquipo,
    plantillaArmaCreep, plantillaEquipoCreep, plantillaTrofeo, precioNatural, itemsDeCreep, itemsExtra, generar, estadoDeFicha, jugadores, progresoXp, progresoXpTexto, calcularReparto,
    itemsPublicables, ocultos, vista, cambio, clic, lineaVerde, publicar, nuevoBotin, jugadoresBotin, botinVista, botinCambio, botinItem, despojar};
})();
