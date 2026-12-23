/* =========================================================
   FICHA-GUARDADO — la forma de un personaje y cómo se guarda y se lee de Firebase, fuera de la ficha
   (paso 5, nivel B, área 4 de docs/plan-paso5.md, 2026-10-01)
   Lo que antes vivía adentro de ficha-personaje (js/01, js/06 y js/12) y no es pantalla:
   - El MODELO: el personaje en blanco (`DEFAULT`) y las migraciones que ponen al día una ficha vieja (Iteración 2
     Bonos → SP y Acciones → No2, Inteligencia → Especial, la escala de Tipos +2).
   - `normalizar(datos)`: una ficha que llega (de la mesa o de un archivo) mezclada con el personaje en blanco — lo que
     hacía `aplicarFicha` antes de dibujar.
   - Las PARTES de Firebase: en qué documento va cada cosa (`campanas/<id>/fichas/<id>/partes/<parte>`), cómo se
     arman para guardar (`partes`), cómo se leen (`leerParte`, `armarDatos`) y cómo se aplica una que cambió
     (`aplicarParte`).
   - `leer(db, ruta)` / `cargar(db, ruta)`: traer un personaje de Firebase UNA vez, sin la ficha abierta — lo que va a
     necesitar el mapa para dibujar la Botonera él mismo (paso 4, etapa 3).
   Reciben la ficha (`S`) en vez de leerla de una variable global. La ficha conserva sus nombres de siempre como alias
   y sigue haciendo lo que se ve (dibujar, avisos, el guardado en vivo con su temporizador y la escucha de cambios).
   Necesita comun/catalogo.js (CATALOGO_BASE); `completar` y `cargar` usan además comun/ficha-calculo.js.
   gm-tools tiene su propia copia de las migraciones de Tipos y de Especial para los creeps (con 'armaDetalle' de más):
   no se tocó.
   ========================================================= */
const FichaGuardado = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

  /* ---------- Iteración 2: Bonos → SP, Acciones y Movimiento → No2 ---------- */
  const STATS_VIEJOS_IT2 = {bonos: 'sp', mov: 'nitros', accionesmax: 'nitros'};
  // spPorBono: cuánto SP vale un "+1 Bono" viejo (IT2.spPorBono de la ficha; hoy 1).
  function migrarModsIt2(mods, spPorBono){
    (Array.isArray(mods) ? mods : []).forEach(m => {
      if(!m || !STATS_VIEJOS_IT2[m.stat]) return;
      if(m.stat === 'bonos') m.val = num(m.val) * (spPorBono ?? 1);
      m.stat = STATS_VIEJOS_IT2[m.stat];
    });
  }
  // Ítems, habilidades y estados guardados con los campos viejos. Se puede correr varias veces sobre lo mismo sin
  // cambiar nada.
  function migrarObjIt2(o, spPorBono){
    if(!o || typeof o !== 'object') return;
    migrarModsIt2(o.mods, spPorBono);
    migrarModsIt2(o.efectoMods, spPorBono);
    [['curabonosPct', 'curaspPct'], ['accionesCosto', 'nitrosCosto'], ['forzarAccionesMax', 'forzarNitros']].forEach(([viejo, nuevo]) => {
      if(o[viejo] === undefined) return;
      if(o[nuevo] === undefined) o[nuevo] = o[viejo];
      delete o[viejo];
    });
  }
  function migrarEstadoIt2(st, spPorBono){
    const f = st.formulas || (st.formulas = {});
    ['bonos', 'mov', 'accionesmax'].forEach(k => delete f[k]);
    // Armadura rota ahora resta 1 de Defensa por cada acumulación (antes: la mitad).
    (st.efectos || []).forEach(e => {
      if(e.armaduraRota && !(e.mods || []).some(m => m.stat === 'def')){
        e.mods = [...(e.mods || []), {stat: 'def', val: -1}];
        e.stacks = Math.max(1, num(e.stacks) || 1);
      }
    });
    ['sp', 'nitros'].forEach(k => { if(f[k] === undefined) f[k] = k === 'sp' ? 'esp*3' : 'agl'; });
    // SP Regen (2026-09-24, regla por defecto del dueño): TODOS los personajes regeneran, en el Mantenimiento, la mitad de
    // su Especial redondeada hacia abajo (base floor(esp/2)) + lo que sumen habilidades, equipo o estados. Las fichas que
    // tenían la base vieja (0, o floor(int/2)) pasan a la nueva UNA sola vez (marca spRegenAuto); si después alguien la
    // deja a mano en 0, se respeta.
    if(f.spregen === undefined || f.spregen === 'floor(int/2)') f.spregen = 'floor(esp/2)';
    if(!st.spRegenAuto){
      if(f.spregen === '0') f.spregen = 'floor(esp/2)';
      st.spRegenAuto = true;
    }
    // Crítico frecuente (2026-09-25): el stat Crit dejó de salir de la Destreza (regla nueva del crítico, P113/P115).
    // Las fichas viejas pasan a base 0 UNA sola vez.
    if(!st.critFrecuenteAuto){
      if(f.crit === 'des') f.crit = '0';
      st.critFrecuenteAuto = true;
    }
    if(f.critpot === undefined) f.critpot = '0';   // Crítico potente (2026-09-25)
    if(f.vision === undefined) f.vision = '6';
    Object.keys(f).forEach(k => {
      if(typeof f[k] === 'string') f[k] = f[k].replace(/\b(bonos|bon)\b/g, 'sp').replace(/\b(mov|accionesmax)\b/g, 'nitros');
    });
    // bonosGastados solo existe en fichas viejas, así que manda aunque el merge con DEFAULT ya haya puesto spGastado en 0.
    if(st.bonosGastados !== undefined){
      st.spGastado = num(st.bonosGastados);
      delete st.bonosGastados;
    }
    if(st.spGastado === undefined) st.spGastado = 0;
    delete st.acciones;  // los Nitros arrancan llenos (ver completar)
    if(st.ataquesTurno === undefined) st.ataquesTurno = 0;
    if(!st.ataquesArma || typeof st.ataquesArma !== 'object') st.ataquesArma = {};
    // La habilidad base "Movimiento" se quitó: moverse se cobra desde el mapa.
    if(Array.isArray(st.habilidades)) st.habilidades = st.habilidades.filter(h => !h || h.id !== 'movimiento');
    ['inventario', 'cinturon', 'habilidades', 'pasivas', 'sociales', 'efectos', 'efectosPersonalizados', 'catalogo']
      .forEach(k => (Array.isArray(st[k]) ? st[k] : []).forEach(o => migrarObjIt2(o, spPorBono)));
  }

  /* ---------- Inteligencia → Especial (id 'int' → 'esp', 2026-09-18) ----------
     Para poder reusar el nombre "Inteligencia" con otro significado. Se puede correr varias veces sin cambiar nada. */
  function migrarObjEspecial(o){
    if(!o || typeof o !== 'object') return;
    (Array.isArray(o.mods) ? o.mods : []).forEach(m => { if(m && m.stat === 'int') m.stat = 'esp'; });
    (Array.isArray(o.efectoMods) ? o.efectoMods : []).forEach(m => { if(m && m.stat === 'int') m.stat = 'esp'; });
    if(o.tiradaStat === 'int') o.tiradaStat = 'esp';
    ['detalle', 'descripcionNarrativa', 'efectoDetalle', 'equipoEstadoDetalle', 'notas'].forEach(k => {
      if(typeof o[k] === 'string') o[k] = o[k].replace(/Inteligencia/g, 'Especial').replace(/inteligencia/g, 'especial');
    });
  }
  function migrarEstadoEspecial(st){
    if(!st || typeof st !== 'object') return;
    if(st.attrs && typeof st.attrs === 'object' && st.attrs.int !== undefined){
      if(st.attrs.esp === undefined) st.attrs.esp = st.attrs.int;
      delete st.attrs.int;
    }
    // WildCards se sacó: ese lugar en la ficha ahora lo ocupa la Inteligencia nueva (se calcula sola).
    if(st.meta && typeof st.meta === 'object') delete st.meta.wld;
    if(st.formulas && typeof st.formulas === 'object'){
      Object.keys(st.formulas).forEach(k => {
        if(typeof st.formulas[k] === 'string') st.formulas[k] = st.formulas[k].replace(/\bint\b/g, 'esp');
      });
    }
    ['inventario', 'cinturon', 'habilidades', 'pasivas', 'sociales', 'efectos', 'efectosPersonalizados', 'catalogo']
      .forEach(k => (Array.isArray(st[k]) ? st[k] : []).forEach(migrarObjEspecial));
    (Array.isArray(st.invocaciones) ? st.invocaciones : []).forEach(inv => {
      if(!inv || typeof inv !== 'object') return;
      if(inv.int !== undefined){
        if(inv.esp === undefined) inv.esp = inv.int;
        delete inv.int;
      }
      (Array.isArray(inv.equipo) ? inv.equipo : []).forEach(migrarObjEspecial);
      (Array.isArray(inv.habilidades) ? inv.habilidades : []).forEach(migrarObjEspecial);
    });
  }

  /* ---------- Escala de Tipos de arma +2 ----------
     Los Tipos pasaron de 2/4/6/8/10 a 4/6/8/10/12. Las fichas guardadas antes traen tipoDado/armaTipo y los textos
     ("Resistencia a críticos tipo 2", "T2 P1") con la escala vieja: se corren +2 una sola vez y la ficha queda marcada
     con escalaTipos. No se puede correr dos veces sobre lo mismo. */
  const ESCALA_TIPOS = 2;
  // Lista de tipos después de "tipo(s)" o "crítico(s)/crit" ("área tipo 3" no es de arma).
  const RE_TIPOS_LISTA = /(?<![Áá]rea )(\b(?:[Tt]ipos?|[Cc]r[ií]tic[oa]s?|[Cc]rit)\s+(?:de\s+)?)((?:10|[2468])\b(?:\s*(?:,|y)\s*(?:10|[2468])\b)*)(?!\s*%)/g;
  // Notación corta de arma: "T2 P1", "T6, P1", "3d T4".
  const RE_TIPOS_T = /\bT(10|[2468])(?=\s*,?\s*P\d)|(?<=\dd ?)T(10|[2468])\b/g;
  function correrTiposTexto(txt){
    if(typeof txt !== 'string' || !txt) return txt;
    return txt
      .replace(RE_TIPOS_LISTA, (m, pre, lista) => pre + lista.replace(/\d+/g, n => +n + 2))
      .replace(RE_TIPOS_T, (m, a, b) => 'T' + (+(a || b) + 2));
  }
  function migrarObjTipos(o){
    if(!o || typeof o !== 'object') return;
    if(num(o.tipoDado) > 0) o.tipoDado = num(o.tipoDado) + 2;
    ['detalle', 'descripcionNarrativa', 'efectoDetalle', 'equipoEstadoDetalle', 'notas']
      .forEach(k => { if(typeof o[k] === 'string') o[k] = correrTiposTexto(o[k]); });
    if(Array.isArray(o.habilidades)) o.habilidades.forEach(migrarObjTipos);  // de las invocaciones
  }
  // Sobre los datos crudos que llegan (antes del merge con DEFAULT, que ya trae la marca). Devuelve true si hubo que
  // correrlos (la ficha guarda entonces todas las partes en el mismo lote).
  function migrarEstadoTipos(st){
    if(!st || typeof st !== 'object' || num(st.escalaTipos) >= ESCALA_TIPOS) return false;
    ['inventario', 'cinturon', 'habilidades', 'pasivas', 'sociales', 'efectos', 'efectosPersonalizados', 'catalogo', 'invocaciones', 'equipo', 'mochila']
      .forEach(k => (Array.isArray(st[k]) ? st[k] : []).forEach(migrarObjTipos));
    st.escalaTipos = ESCALA_TIPOS;
    return true;
  }

  /* ---------- El personaje en blanco ---------- */
  const DEFAULT = {
    meta: {nombre: '', raza: '', clase: '', subclase: '', claseId: '', clasesExtra: [], jobAjustes: [],   // 🧑 comun/clases-personaje.js
      nivel: 1, exp: 0, dde: 0, wildcards: 0, wildcardsMax: 0, inteligenciaManual: null, spMaxExtra: 0, imagen: '', miniatura: ''},
    bitacora: [{id: 'j1', nombre: 'Página 1', texto: ''}],
    bitacoraActiva: 'j1',
    loot: {normal: 0, magico: 0, especial: []},
    attrs: {con: 1, fue: 1, agl: 1, des: 1, esp: 1},
    // spGastado: SP usado desde la última recarga. nitros: los que quedan en el turno (null = arrancan llenos).
    // ataquesTurno: para cobrar el primer ataque del turno a mitad de precio. ataquesArma: ataques de cada arma en el
    // turno ({idArma|'sin-arma': n}); el primero con cada arma cuesta la mitad.
    hp: 5, turno: 1, log: [], spGastado: 0, nitros: null, ataquesTurno: 0, ataquesArma: {},
    escalaTipos: ESCALA_TIPOS,  // ver migrarEstadoTipos
    muerto: {activo: false, turnos: 5, definitivo: false},
    caps: {mochila: 20, cinturon: 5},
    armadura: {nota: ''},
    spRegenAuto: false,   // ya se pasó la base de SP Regen a la regla por defecto (mitad del Especial); ver migrarEstadoIt2
    formulas: {
      resmg: 'con', rescc: 'con', hpmax: 'con*5',
      dmg: 'fue', bloqueo: 'fue', crgmax: 'fue',
      eva: 'agl', ini: 'agl', nitros: 'agl',
      rng: 'des', pdg: 'des', crit: '0', critpot: '0', pdgcontra: '0', pdgopor: '0', parry: 'des', percepcion: 'des',   // crit = Crítico frecuente (2026-09-25): ya no sale de la Destreza
      pdgmg: 'esp', dmgesp: 'esp', resm: 'esp', sp: 'esp*3', spregen: 'floor(esp/2)',   // (sin Rango de casteo desde el 2026-10-07: el rango lo da la Destreza)
      def: '0', armadmg: '0', tipo1: '0', tipo2: '0', tipo3: '0', tipo4: '0', tipo5: '0', capcinturon: '0', capmochila: '0', luz: '0', veoculto: '0', vision: '6',
      sigilo: 'des', resfuego: '0', reshielo: '0', resrayo: '0', restoxico: '0', resacido: '0', resluz: '0', ressiniestro: '0'   // 2026-10-04 (luz y siniestro, 2026-10-26)
    },
    inventario: [],
    cinturon: [],
    habilidades: [],
    pasivas: [],
    sociales: [],
    efectos: [],
    efectosPersonalizados: [],
    vidaEstados: null,   // ❤ P386 la B: lo que la vida trae sumado por los estados (FichaCalculo.vidaEstadosAlDia)
    invocaciones: [],
    // El catálogo de fábrica vive en comun/catalogo.js; lo subido por el grupo se suma desde la biblioteca.
    catalogo: typeof CATALOGO_BASE !== 'undefined' ? structuredClone(CATALOGO_BASE) : []   // el mapa no carga el catálogo
  };
  // El catálogo embebido puede traer Bonos/Mov/Acciones: se pasa a SP/Nitros una vez.
  migrarEstadoIt2(DEFAULT);
  // Los ítems del catálogo de fábrica: los únicos que NO viajan en la parte "catalogo" de cada ficha.
  const CATALOGO_IDS = new Set(DEFAULT.catalogo.map(c => c.id));

  function mergeDeep(base, incoming){
    if(!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return structuredClone(base);
    const out = structuredClone(base);
    Object.keys(incoming).forEach(k => {
      const bv = out[k], iv = incoming[k];
      if(iv && typeof iv === 'object' && !Array.isArray(iv) && bv && typeof bv === 'object' && !Array.isArray(bv)){
        out[k] = mergeDeep(bv, iv);
      } else if(iv !== undefined){
        out[k] = iv;
      }
    });
    return out;
  }

  // Lo de fábrica + lo subido por el grupo (comun/items-subidos.js), si quien llama no pasa otra cosa.
  const mezclarPorDefecto = lista => (typeof ItemsSubidos !== 'undefined' ? ItemsSubidos.mezclar(lista, [], DEFAULT.catalogo) : lista);

  /* ---------- Una ficha que llega, mezclada con el personaje en blanco ----------
     `data` son los datos crudos (de la mesa o de un archivo); se modifican (migración de Tipos, nombre viejo de una
     fórmula). o.mezclarCatalogo(lista): cómo sumar al catálogo lo subido por el grupo (la ficha pasa el suyo).
     Devuelve {S, tiposMigrados}. No dibuja nada: las migraciones de Iteración 2 / Especial y los No2 iniciales los
     completa `completar` (en la ficha, renderAll). */
  function normalizar(data, o){
    o = o || {};
    const tiposMigrados = migrarEstadoTipos(data);
    const fresh = structuredClone(DEFAULT);
    const next = {...fresh, ...data};
    // Potencia pasó a llamarse Bloqueo: las fichas guardadas antes traen la fórmula con el nombre viejo. Se renombra
    // para no perderla si estaba personalizada (si ya tiene Bloqueo, gana el nuevo).
    if(data.formulas && data.formulas.potencia !== undefined){
      if(data.formulas.bloqueo === undefined) data.formulas.bloqueo = data.formulas.potencia;
      delete data.formulas.potencia;
    }
    ['meta', 'loot', 'armadura', 'caps', 'formulas'].forEach(k => { next[k] = mergeDeep(fresh[k], data[k]); });
    ['inventario', 'cinturon', 'habilidades', 'pasivas', 'sociales', 'efectos', 'bitacora', 'invocaciones'].forEach(k => {
      next[k] = Array.isArray(data[k]) && data[k].length ? data[k] : fresh[k];
    });
    if(typeof Combatiente !== 'undefined') next.efectos = next.efectos.filter(e => !Combatiente.esDesarmado(e));   // ✋ Desarmado ya no es un estado (2026-10-22)
    // El catálogo NO es un dato del personaje: es la referencia compartida del juego, así que siempre gana la versión
    // fresca. Lo único que se conserva de `data.catalogo` son los ids que esta versión ni conoce: ítems que en algún
    // momento se agregaron directo al catálogo de esa ficha y nunca se publicaron.
    {
      const propio = Array.isArray(data.catalogo) ? data.catalogo : [];
      const frescoIds = new Set(fresh.catalogo.map(i => i.id));
      const soloLocal = propio.filter(item => !frescoIds.has(item.id));
      next.catalogo = (o.mezclarCatalogo || mezclarPorDefecto)([...structuredClone(fresh.catalogo), ...soloLocal.filter(i => !i._bib)]);
    }
    // Migración: fichas viejas guardaban equipo y mochila como listas separadas.
    if(!(Array.isArray(data.inventario) && data.inventario.length) && (Array.isArray(data.equipo) || Array.isArray(data.mochila))){
      next.inventario = [
        ...(data.equipo || []).map(i => ({...i, equipado: true})),
        ...(data.mochila || []).map(i => ({...i, equipado: false, ranuras: i.ranuras ?? 1})),
      ];
    }
    migrarDurabilidad(next.inventario);
    if(!next.bitacora.some(p => p.id === next.bitacoraActiva)) next.bitacoraActiva = next.bitacora[0].id;
    vidaEstadosIniciar(next);
    return {S: next, tiposMigrados};
  }
  /* ❤ (P386 la B, 2026-11-29) Al cargar un personaje que todavía no anotó cuánto de su vida le dan los estados (o se le olvidó al caer), se anota
     con lo que tiene ahora: la vida de este momento ya lo trae. Lo mismo con sus invocaciones. Así el primer estado que llegue o se vaya después
     sube o baja la vida (FichaCalculo.vidaEstadosAlDia). */
  function vidaEstadosIniciar(S){
    try{
      if(typeof FichaCalculo !== 'undefined' && FichaCalculo.vidaDeEstados && (S.vidaEstados === null || S.vidaEstados === undefined || !Number.isFinite(Number(S.vidaEstados))))
        S.vidaEstados = FichaCalculo.vidaDeEstados(S);
    }catch(err){ console.error('La vida de los estados (al cargar):', err); }
    if(typeof InvCalculo === 'undefined' || !InvCalculo.vidaEstDe) return;
    (S.invocaciones || []).forEach(inv => {
      try{ const v = inv && inv.vidaEst; if(inv && !(v && Number.isFinite(Number(v.con)) && Number.isFinite(Number(v.hp)))) inv.vidaEst = InvCalculo.vidaEstDe({...inv, estados: Array.isArray(inv.estados) ? inv.estados : [], equipo: Array.isArray(inv.equipo) ? inv.equipo : []}); }
      catch(err){ console.error('La vida de los estados (invocación, al cargar):', err); }
    });
  }
  // Lo que la ficha completa cada vez que dibuja (renderAll): migraciones que se pueden correr de nuevo sin cambiar
  // nada, y los No2 llenos si todavía no se fijaron.
  // Los textos viejos de las skills Flash de clase (2026-10-15, dueño: «FLASH» con su globo; lo del turno ajeno va en el globo, no en el texto):
  // la copia que todavía empieza con «Flash: … en turno ajeno cuesta el doble…» toma el texto nuevo del pool.
  const FLASH_VIEJO = /^Flash: (?:si la usás )?en turno ajeno cuesta el doble/;
  function migrarTextosFlash(S){
    if(typeof CLASES_SKILLS === 'undefined') return;
    (S.habilidades || []).forEach(h => {
      if(!h || !h.habClaseId || !FLASH_VIEJO.test(String(h.detalle || ''))) return;
      const base = CLASES_SKILLS.flatMap(c => c.habilidades || []).find(x => x.id === h.habClaseId);
      if(base && /^FLASH\./.test(String(base.detalle || ''))) h.detalle = base.detalle;
    });
  }
  // 🕳 Excavar de jugador (dueño, 2026-12-11: «pone en la descripción de excavar de los jugadores que una vez que sale no puede volver a meterse
  // hasta el inicio de su próximo turno»): la copia de antes suma la frase (a mano: los jugadores no tienen cooldown).
  // 🌋 (dueño, 2026-12-11: «a los jugadores con excavar le vamos a dejar la misma habilidad, pero para jugadores con el temblor y todo»): la copia de
  // antes toma del pool el Temblor subterráneo (`temblorAbajo`), la descripción y las reglas nuevas.
  function migrarExcavarJugador(S){
    const base = typeof CLASES_SKILLS !== 'undefined' ? CLASES_SKILLS.flatMap(c => c.habilidades || []).find(x => x.id === 'miscelaneas-excavar') : null;
    (S.habilidades || []).forEach(h => {
      if(!h || h.habClaseId !== 'miscelaneas-excavar') return;
      if(base && base.temblorAbajo && (!h.temblorAbajo || h.temblorAbajo.nombre !== base.temblorAbajo.nombre || !h.temblorAbajo.flash || num(h.temblorAbajo.nitrosCosto) > 0)){ h.temblorAbajo = JSON.parse(JSON.stringify(base.temblorAbajo)); h.detalle = base.detalle; h.reglas = base.reglas; if(typeof Combatiente !== 'undefined' && Combatiente.excavarConPiezas) Combatiente.excavarConPiezas(h); return; }   // (también la de «desde abajo», sin Flash: 2026-12-11)
      if(typeof h.detalle !== 'string' || /próximo turno/.test(h.detalle)) return;
      h.detalle = h.detalle.replace(/\s*$/, ' Una vez que salís, no podés volver a meterte hasta el inicio de tu próximo turno.');
    });
  }
  // 💨 El Dash del Asalto (2026-10-26): la copia de antes (el movimiento a mano) toma la versión nueva del pool (el camino y el golpe en el mapa).
  function migrarDash(S){
    if(typeof CLASES_SKILLS === 'undefined') return;
    (S.habilidades || []).forEach(h => {
      const base = CLASES_SKILLS.flatMap(c => c.habilidades || []).find(x => x.id === 'asalto-dash');
      if(!h || h.habClaseId !== 'asalto-dash' || !base || !base.dashMapa || (h.dashMapa && h.dashMapa.v === base.dashMapa.v)) return;
      // (la versión 2, el mismo día: +2 PdG y +1 a la Fuerza del golpe, sin el +2 al Parry)
      ['detalle', 'nitrosCosto', 'efectoNombre', 'efectoTurnos', 'efectoMods', 'efectoDetalle', 'dashMapa', 'duelo', 'modo'].forEach(k => { if(base[k] !== undefined) h[k] = structuredClone(base[k]); else delete h[k]; });
    });
  }
  // 👁 Ojo de asesino (2026-10-26, dueño: «no es un estado… es algo que se le suma a un ataque»): era un buff sobre uno mismo; ahora es un ataque con
  // +1 PdG, +2 al daño y +1 a los dos críticos. Las copias viejas (sin `duelo.modo` 'arma') se reemplazan por la de clase.
  function migrarOjoDeAsesino(S){
    if(typeof CLASES_SKILLS === 'undefined') return;
    const base = CLASES_SKILLS.flatMap(c => c.habilidades || []).find(x => x.id === 'asalto-ojo-de-asesino');
    if(!base || !base.duelo || base.duelo.modo !== 'arma') return;
    (S.habilidades || []).forEach(h => {
      if(!h || h.habClaseId !== 'asalto-ojo-de-asesino' || (h.duelo && h.duelo.modo === 'arma')) return;
      ['detalle', 'costo', 'nitrosCosto', 'tiradaStat', 'duelo', 'modo', 'efectoNombre', 'efectoTurnos', 'efectoMods', 'efectoDetalle'].forEach(k => { if(base[k] !== undefined) h[k] = structuredClone(base[k]); else delete h[k]; });
    });
  }
  // 🔄 Las habilidades de clase siguen a su clase (P222, dueño, 2026-10-27: «las habilidades de clase que un personaje ya tiene, podrías
  // detectarlas vos y reemplazarlas»). La copia guarda `claseHuella` (cómo era la de clase cuando se copió o se puso al día); si la de clase
  // cambió, la copia toma la versión nueva — salvo que se haya editado a mano desde entonces (sigue siendo de quien la editó). Una copia de
  // antes (sin huella) se pone al día una vez. Lo propio del personaje (Job, imagen, origen) y lo del turno (cooldown, cargas) se conserva; una
  // subida de la biblioteca (`bibOrigen`) sigue con su 🔔 de versión nueva.
  const HAB_PROPIOS = new Set(['id', 'job', 'jobCosto', 'jobCompra', 'origen', 'imagen', 'habClaseId', 'habClase', 'bibOrigen', 'bibIgnorada', 'claseHuella',
    'para', 'cdActual', 'cdRestante', 'cargaActual', 'usadaEsteTurno', 'unaVezUsada', 'activo',
    'nivel', 'jobNivel2',   // ⬆ el nivel de la habilidad y lo que costó subirla (P463, 2026-12-12)
    'deForma',   // 🐺 la habilidad de la forma de la Transformación (2026-12-14: al ponerse al día con su clase perdía la marca y quedaba como una más)
    'excavarPiezas',   // 🧩 las piezas de Excavar que eligió (2026-12-15)
    'automatizada']);   // (`automatizada` ya no decide nada —lo hace `modo`— y muchas copias no lo traen: no cuenta como diferencia)
  // La habilidad de clase como queda en una copia (lo mismo que suma «+ Habilidad → De clase»).
  function habDeClaseComoCopia(base){
    const {_bib, para, clase, ...c} = structuredClone(base);
    c.costo = base.costo || '';
    c.nitrosCosto = base.nitrosCosto ?? IT2_NITROS_HAB();
    c.automatizada = base.automatizada !== false;
    return c;
  }
  const IT2_NITROS_HAB = () => (typeof FichaCalculo !== 'undefined' && FichaCalculo.IT2 && FichaCalculo.IT2.nitrosHabilidad) ?? 1;
  // Lo que hace la habilidad, sin lo propio: para comparar copia y clase.
  function huellaHab(h){
    const o = {};
    Object.keys(h || {}).filter(k => !HAB_PROPIOS.has(k) && h[k] !== undefined && h[k] !== null && h[k] !== '').sort().forEach(k => { o[k] = h[k]; });
    if(o.detalle && h.excavarPiezas && typeof Combatiente !== 'undefined' && Combatiente.excavarSinPrefijo) o.detalle = Combatiente.excavarSinPrefijo(o.detalle);   // 🧩 (la frase de las piezas no cuenta)
    return JSON.stringify(o);
  }
  let basesDeClase = null;
  function baseDeClase(id){
    if(!basesDeClase){
      if(typeof CLASES_SKILLS === 'undefined') return null;   // (todavía no cargó: no se guarda una lista vacía)
      basesDeClase = new Map();
      const pools = [...(typeof CLASES_SKILLS !== 'undefined' ? CLASES_SKILLS.flatMap(c => c.habilidades || []) : []),
        ...(typeof SKILLS_CUSTOM !== 'undefined' ? SKILLS_CUSTOM : [])];
      pools.forEach(b => {
        if(!b || !b.id || basesDeClase.has(b.id)) return;
        const copia = habDeClaseComoCopia(b);
        basesDeClase.set(b.id, {copia, huella: null, copia2: conNivel2(copia), huella2: null});
      });
    }
    const b = basesDeClase.get(id);
    if(b && b.huella === null){ b.huella = huellaHab(b.copia); if(b.copia2) b.huella2 = huellaHab(b.copia2); }
    return b || null;
  }
  /* ⬆ Nivel 2 de una habilidad de clase (P463, dueño 2026-12-12). La de clase trae `nv2`: solo lo que cambia (detalle, costo, xMax, duelo…; los
     objetos se mezclan, las listas y los números se reemplazan). La copia de nivel 2 = la de nivel 1 con eso encima; guarda `nivel: 2` y lo que costó
     subirla (`jobNivel2`, lo que cuesta comprarla, congelado). Sigue a su clase igual que la de nivel 1 (migrarHabsDeClase), con su propia huella. */
  function conNivel2(copia){
    if(!copia || !copia.nv2 || typeof copia.nv2 !== 'object') return null;
    const {nv2, ...resto} = copia;
    return {...mergeDeep(resto, nv2), nv2: structuredClone(nv2)};
  }
  // 📚 Una sacada de la Biblioteca que es la de fábrica de su clase (`bibOrigen.id` = 'base-<habClaseId>') también sube (dueño, 2026-12-18, el Arma
  // elemental de Bizzante); una subida por alguien (otra entrada de la Biblioteca) no, porque su nivel 2 no es el de la clase.
  const bibDeFabrica = h => !!(h && h.bibOrigen && h.habClaseId && h.bibOrigen.id === 'base-' + h.habClaseId);
  const deClaseParaNivel = h => !!(h && h.habClaseId && !String(h.habClaseId).startsWith('bib-') && (!h.bibOrigen || bibDeFabrica(h)));
  const tieneNivel2 = h => !!(deClaseParaNivel(h) && (baseDeClase(h.habClaseId) || {}).copia2);
  // La copia de la habilidad `h` del personaje en el nivel `n` (1 o 2), con lo propio conservado. null si no se puede (sin nivel 2, o no es de clase).
  function habEnNivel(h, n, jobNivel2){
    const b = deClaseParaNivel(h) ? baseDeClase(h.habClaseId) : null;
    if(!b || !b.copia2) return null;
    const dos = n >= 2, nueva = structuredClone(dos ? b.copia2 : b.copia);
    Object.keys(h).forEach(k => { if(HAB_PROPIOS.has(k)) nueva[k] = h[k]; });
    nueva.claseHuella = dos ? b.huella2 : b.huella;
    if(bibDeFabrica(nueva)) delete nueva.bibOrigen;   // 📚 la de fábrica pasa a ser una copia de clase común (sigue a su clase)
    if(dos){ nueva.nivel = 2; nueva.jobNivel2 = Math.max(0, Math.round(Number(jobNivel2 ?? h.jobNivel2) || 0)); }
    else { delete nueva.nivel; delete nueva.jobNivel2; }
    if(typeof Combatiente !== 'undefined' && Combatiente.excavarConPiezas) Combatiente.excavarConPiezas(nueva);   // 🧩
    return nueva;
  }
  /* 🐝 «Invocar Abeja Mejorada (nueva)» de Bizzante (habilidad propia, vive solo en su ficha): la cuarta abeja, la Forzuda, con la Fuerza igual al Especial
     (dueño, 2026-12-22: «que las abejas permitan elegir cualquier stat»; el texto original dice «elije 1 stat»). Se arma con una copia de la Gorda, así
     lleva lo mismo que las otras (vuelo, turnos, aguijón, explosión). Una sola vez: si ya hay una de Fuerza, no toca nada. → true si la sumó. */
  function abejaForzuda(h){
    const vs = h && Array.isArray(h.variantes) ? h.variantes : [];
    const de = c => vs.find(v => v && v.clave === c && v.invocaPlantilla && /^Abeja /.test(v.nombre || ''));
    const base = de('gorda');
    if(!base || !de('diestra') || !de('agil') || vs.some(v => v && v.invocaPlantilla && v.invocaPlantilla.statEspInvocador === 'fue')) return false;
    const nombre = base.nombre.replace('Gorda', 'Forzuda'), v = structuredClone(base), pl = v.invocaPlantilla;
    const cambiar = t => typeof t === 'string' ? t.split(base.nombre).join(nombre).replace('salvo Constitución', 'salvo Fuerza').replace('su Constitución también', 'su Fuerza también') : t;
    Object.assign(v, {clave: 'forzuda', nombre, icono: '💪', que: cambiar(v.que)});
    Object.assign(pl, {nombre, color: '#D98C2B', con: 4, fue: 4, statEspInvocador: 'fue', notas: cambiar(pl.notas)});
    vs.push(v);
    if(typeof h.detalle === 'string') h.detalle = h.detalle.replace('(Diestra, Gorda o Ágil)', '(Diestra, Gorda, Ágil o Forzuda)').replace('(Destreza, Constitución o Agilidad, según la abeja)', '(Destreza, Constitución, Agilidad o Fuerza, según la abeja)');
    return true;
  }
  // Devuelve los nombres de las que se pusieron al día.
  function migrarHabsDeClase(S){
    const cambiadas = [];
    (S.habilidades || []).forEach(h => { if(abejaForzuda(h)) cambiadas.push(h.nombre); });   // 🐝 (arriba)
    (S.habilidades || []).forEach((h, i) => {
      if(!h || !h.habClaseId || h.bibOrigen || String(h.habClaseId).startsWith('bib-')) return;
      const b0 = baseDeClase(h.habClaseId);
      if(!b0) return;
      const dos = Number(h.nivel) >= 2 && b0.copia2;                           // ⬆ una de nivel 2 sigue a la versión de nivel 2 de su clase
      const b = dos ? {copia: b0.copia2, huella: b0.huella2} : b0;
      if(h.claseHuella === b.huella) return;                                   // ya está al día
      const propia = huellaHab(h);
      if(h.claseHuella && propia !== h.claseHuella) return;                    // editada a mano desde la última vez: se respeta
      if(propia === b.huella){ h.claseHuella = b.huella; return; }             // ya era igual: solo se anota
      const nueva = structuredClone(b.copia);
      Object.keys(h).forEach(k => { if(HAB_PROPIOS.has(k)) nueva[k] = h[k]; });
      nueva.claseHuella = b.huella;
      if(typeof Combatiente !== 'undefined' && Combatiente.excavarConPiezas) Combatiente.excavarConPiezas(nueva);   // 🧩
      S.habilidades[i] = nueva;
      cambiadas.push(nueva.nombre || h.nombre || h.habClaseId);
    });
    return cambiadas;
  }
  // 🔧 Durabilidad de 6 por punto de Peso (dueño, 2026-11-11): las copias de antes (3 por Peso) se pasan una vez, conservando lo gastado
  // (Combatiente.migrarDurItem, marca `durV: 2` en cada ítem: viaja con el ítem en la misma parte, así que no se pasa dos veces).
  function migrarDurabilidad(lista){
    if(typeof Combatiente === 'undefined' || !Combatiente.migrarDurItem || !Array.isArray(lista)) return false;
    let toco = false;
    lista.forEach(it => { if(Combatiente.migrarDurItem(it)) toco = true; });
    return toco;
  }
  function completar(S, o){
    o = o || {};
    migrarDurabilidad(S.inventario);
    migrarEstadoIt2(S, o.spPorBono);
    migrarEstadoEspecial(S);
    migrarTextosFlash(S);
    migrarDash(S);
    migrarExcavarJugador(S);
    migrarOjoDeAsesino(S);
    migrarHabsDeClase(S);
    // 💨 Prisa (2026-11-20, dueño): la copia vieja (ir primero) pasa sola a la nueva (+5 a Iniciativa), en el personaje y en sus invocaciones.
    if(typeof Combatiente !== 'undefined' && Combatiente.pasivasAlDia){ Combatiente.pasivasAlDia(S.pasivas); (S.invocaciones || []).forEach(i => i && Combatiente.pasivasAlDia(i.pasivas)); }
    if(typeof Combatiente !== 'undefined' && Combatiente.ponerAlDiaItemsFabrica){ Combatiente.ponerAlDiaItemsFabrica(S.inventario); Combatiente.ponerAlDiaItemsFabrica(S.cinturon); }   // (💤 el cinturón también, P295 2026-11-25: los consumibles, como el Gas adormecedor)   // 🔄 ítems de fábrica que cambiaron (la Varita del destello, 2026-10-31)
    // 🛡 Armadura rota (dueño, 2026-10-29): en un personaje es de las piezas (`armRota`) y el estado se ve derivado de ellas (FichaResumen). El estado
    // guardado de antes (de cuando era del personaje) se va: si no, seguía restando Defensa después de reparar el equipo.
    if(Array.isArray(S.efectos)) S.efectos = S.efectos.filter(e => !(e && (e.armaduraRota || e.nombre === 'Armadura rota')));
    // Crítico frecuente (dueño, 2026-10-16): desde el 2026-09-25 es solo un bono (receta '0'); las fichas de antes lo sacaban de la Destreza.
    if(S.formulas && String(S.formulas.crit).trim() === 'des') S.formulas.crit = '0';
    if(S.nitros === null || S.nitros === undefined){
      const n = FichaCalculo.calcular(S).final.nitros;
      S.nitros = Number.isNaN(n) ? 0 : n;
    }
    return S;
  }

  /* ---------- Las partes en Firebase ----------
     El personaje se guarda en campanas/<campaña>/fichas/<id>: el documento principal tiene dueño, nombre, un resumen
     público (HP, SP, estados) y una miniatura del retrato para el token del mapa; el contenido va repartido en
     fichas/<id>/partes/<parte> para escribir solo lo que cambió (por el tope diario de escrituras del plan gratis).
     Imágenes: solo viajan el retrato (parte "retrato") y las de las invocaciones (parte "imgInvocaciones"). La parte
     "control" no es un dato del personaje: es quién lo maneja (el GM con 🎮 Tomar el control). */
  const PARTES = {
    // inicioPaso / movidoPaso / hambrePaso (2026-12-08): en qué paso del orden empezó su turno, se movió (js/08) o pegó (el Anillo del hambre, js/13);
    // el mapa los escribe en esta parte. Antes caían en «otros» y un valor viejo de ahí pisaba al nuevo: Meditar y el Caracol no veían que se movió o no.
    general: ['meta', 'attrs', 'hp', 'turno', 'spGastado', 'nitros', 'ataquesTurno', 'ataquesArma', 'muerto', 'caps', 'armadura', 'formulas', 'loot', 'inicioPaso', 'movidoPaso', 'hambrePaso'],
    notas: ['bitacora', 'bitacoraActiva', 'log'],
    inventario: ['inventario'],
    cinturon: ['cinturon'],
    habilidades: ['habilidades', 'pasivas', 'sociales'],
    efectos: ['efectos', 'efectosPersonalizados', 'vidaEstados'],   // ❤ vidaEstados: lo que la vida trae sumado por los estados (P386 la B; viaja con ellos)
    invocaciones: ['invocaciones'],
  };
  const CLAVES_CON_PARTE = new Set([...Object.values(PARTES).flat(), 'catalogo']);
  // Las imágenes embebidas (data:...) no se guardan, salvo el retrato, que va en su propia parte.
  const serializar = valor => JSON.stringify(valor, (k, v) => (typeof v === 'string' && v.startsWith('data:')) ? '' : v);
  // {idInvocación: imagen} de las invocaciones que tienen imagen propia.
  function imagenesInvocaciones(S){
    const res = {};
    (S.invocaciones || []).forEach(inv => {
      if(inv && typeof inv.imagen === 'string' && inv.imagen.startsWith('data:')) res[inv.id] = inv.imagen;
    });
    return res;
  }
  function ponerImagenesInvocaciones(S, mapa){
    (S.invocaciones || []).forEach(inv => { if(inv) inv.imagen = (mapa && mapa[inv.id]) || ''; });
  }
  // {parte: json} de todo el personaje, listo para comparar con lo último guardado y escribir lo que cambió.
  function partes(S){
    const res = {};
    Object.entries(PARTES).forEach(([parte, claves]) => {
      const o = {};
      claves.forEach(k => { o[k] = k === 'meta' ? {...S.meta, imagen: '', miniatura: ''} : S[k]; });
      res[parte] = serializar(o);
    });
    const otros = {};
    Object.keys(S).forEach(k => { if(!CLAVES_CON_PARTE.has(k)) otros[k] = S[k]; });
    res.otros = serializar(otros);
    // Del catálogo solo viaja lo que no está en el de fábrica ni salió de la biblioteca (ítems agregados a mano).
    res.catalogo = serializar({catalogo: (S.catalogo || []).filter(i => !CATALOGO_IDS.has(i.id) && !i._bib)});
    res.retrato = JSON.stringify({imagen: S.meta.imagen || '', miniatura: S.meta.miniatura || ''});
    res.imgInvocaciones = JSON.stringify(imagenesInvocaciones(S));
    return res;
  }
  // Pasa una parte guardada a claves del personaje (sin tocarlo todavía).
  function leerParte(parte, json){
    let datos;
    try{ datos = JSON.parse(json); }catch(e){ return {}; }
    if(parte === 'retrato'){
      if(typeof datos === 'string') return {retrato: datos, retratoMiniatura: ''};
      return {retrato: (datos && datos.imagen) || '', retratoMiniatura: (datos && datos.miniatura) || ''};
    }
    if(parte === 'imgInvocaciones') return {imgInvocaciones: datos && typeof datos === 'object' ? datos : {}};
    // «otros»: lo que no tiene parte propia. Una clave que hoy sí la tiene (una copia vieja, de antes de sumarla) no pisa a la de su parte.
    if(parte === 'otros' && datos && typeof datos === 'object') Object.keys(datos).forEach(k => { if(CLAVES_CON_PARTE.has(k)) delete datos[k]; });
    return datos && typeof datos === 'object' ? datos : {};
  }
  // Todas las partes de un personaje ([{id, json}]) juntas: {datos (para normalizar), control, ultimo ({parte: json},
  // lo leído tal cual), imgInvocaciones}.
  function armarDatos(docs){
    const datos = {}, ultimo = {};
    let retrato = '', retratoMiniatura = '', imgInvocaciones = {}, control = null;
    (docs || []).forEach(({id, json}) => {
      json = String(json || '');
      if(id === 'control'){ let c = null; try{ c = JSON.parse(json); }catch(e){} control = c && c.uid ? c : null; return; }
      ultimo[id] = json;
      const leido = leerParte(id, json);
      if(id === 'retrato'){ retrato = leido.retrato; retratoMiniatura = leido.retratoMiniatura; }
      else if(id === 'imgInvocaciones') imgInvocaciones = leido.imgInvocaciones;
      else Object.assign(datos, leido);
    });
    if(!datos.meta) datos.meta = {};
    datos.meta.imagen = retrato;
    datos.meta.miniatura = retratoMiniatura;
    return {datos, control, ultimo, imgInvocaciones};
  }
  // Una parte que cambió desde otra ventana, sobre el personaje ya cargado. o.mezclarCatalogo: como en normalizar;
  // o.imgInvocaciones: el json de la parte imgInvocaciones ya guardada (las imágenes no viajan con las invocaciones).
  function aplicarParte(S, parte, datos, o){
    o = o || {};
    if(parte === 'retrato'){ S.meta.imagen = datos.retrato || ''; S.meta.miniatura = datos.retratoMiniatura || ''; return; }
    if(parte === 'imgInvocaciones'){ ponerImagenesInvocaciones(S, datos.imgInvocaciones); return; }
    if(parte === 'catalogo'){
      const propios = Array.isArray(datos.catalogo) ? datos.catalogo : [];
      S.catalogo = (o.mezclarCatalogo || mezclarPorDefecto)((S.catalogo || []).filter(i => CATALOGO_IDS.has(i.id)).concat(propios.filter(i => !i._bib)));
      return;
    }
    if(datos.meta){ datos.meta.imagen = S.meta.imagen; datos.meta.miniatura = S.meta.miniatura; }
    Object.keys(datos).forEach(k => { S[k] = datos[k]; });
    if(parte === 'inventario') migrarDurabilidad(S.inventario);
    if(parte === 'invocaciones' && o.imgInvocaciones !== undefined && o.imgInvocaciones !== null){
      let mapa = {};
      try{ mapa = JSON.parse(o.imgInvocaciones || '{}'); }catch(e){}
      ponerImagenesInvocaciones(S, mapa);
    }
  }

  /* ---------- Traer un personaje de Firebase, una vez ----------
     `ruta` = fbRutaCampana(`fichas/${id}`). leer: el documento y sus partes como vienen ({id, duenoUid, nombre,
     resumen, miniatura, datos, control, ultimo, imgInvocaciones}, o null si no existe). cargar: además lo deja listo
     para usar ({..., S}), igual que la ficha al abrirlo — sin dibujar nada ni quedarse escuchando. */
  async function leer(db, ruta){
    const ref = db.doc(ruta);
    const [doc, snap] = await Promise.all([ref.get(), ref.collection('partes').get()]);
    if(!doc.exists) return null;
    const d = doc.data() || {};
    const armado = armarDatos(snap.docs.map(p => ({id: p.id, json: (p.data() || {}).json})));
    return {id: doc.id, duenoUid: d.duenoUid, nombre: d.nombre, resumen: d.resumen || null, miniatura: d.miniatura || '', ...armado};
  }
  async function cargar(db, ruta, o){
    const l = await leer(db, ruta);
    if(!l) return null;
    const {S} = normalizar(l.datos, o);
    ponerImagenesInvocaciones(S, l.imgInvocaciones);
    completar(S, o);
    return {...l, S};
  }

  return {vidaEstadosIniciar, ESCALA_TIPOS, DEFAULT, CATALOGO_IDS, PARTES, CLAVES_CON_PARTE,
    migrarModsIt2, migrarObjIt2, migrarEstadoIt2, migrarObjEspecial, migrarEstadoEspecial,
    correrTiposTexto, migrarObjTipos, migrarEstadoTipos, mergeDeep,
    normalizar, completar, migrarDurabilidad, migrarHabsDeClase, abejaForzuda, huellaHab, baseDeClase, conNivel2, tieneNivel2, habEnNivel,
    serializar, imagenesInvocaciones, ponerImagenesInvocaciones, partes, leerParte, armarDatos, aplicarParte,
    leer, cargar};
})();
