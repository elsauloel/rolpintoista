// comun/clases-personaje.js — La clase del personaje (diseño del dueño, 2026-11-30: docs/lista-de-diseno.md, «La clase del personaje y el
// costo de las habilidades»).
//   meta.claseId     la clase principal, elegida de la lista: el id de CLASES_SKILLS (sin Misceláneas), '_otra' o '' (todavía sin elegir).
//   meta.clase       el NOMBRE que se muestra (lo siguen leyendo el mapa, GM Tools, la lista de personajes…): el de la clase de la lista, o el
//                    que escribió el jugador con «Otra…». En una ficha de antes es el texto que se escribió a mano.
//   meta.subclase    el nombre libre que le pone el jugador («Asalto ligero / Apicultor»).
//   meta.clasesExtra las que desbloqueó después (ids): las «piedras de clase». 💎 Desde el 2026-12-02 (dueño: «la primera piedra de clase te cuesta 0.
//                    Después por cada clase que ya tengas… comprar una clase nueva te cuesta 1 punto. Entonces cuando tenés una clase te cuesta 1,
//                    cuando tenés 2 clases te cuesta 2 y así»): la principal es gratis y la extra número k cuesta k (1, 2, 3…). Se acuerda con el GM,
//                    cuando la historia lo da; lo hace el jugador desde su ficha. Sin tope. Con la ✕ se saca y se devuelve lo de la más cara.
//   h.jobCompra      lo que costó una habilidad de clase AL COMPRARLA (dueño, 2026-12-02: «si vos te compras 3 skills de Warrior y después te compras
//                    la piedra de Warrior, no hay ninguna devolución»): queda así aunque después se desbloquee su clase.
const ClasesPj = (() => {
  const COSTO_DESBLOQUEO = 2;
  const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  const lista = () => (typeof CLASES_SKILLS !== 'undefined' ? CLASES_SKILLS : []).filter(c => c.id !== 'miscelaneas').map(c => ({id: c.id, nombre: c.nombre}));
  const esDeLista = id => lista().some(c => c.id === id);
  const nombre = id => (lista().find(c => c.id === id) || {}).nombre || '';
  const principal = meta => (meta && meta.claseId) || '';
  // El nombre de la principal tal como se muestra ('' si no eligió).
  const nombrePrincipal = meta => { const id = principal(meta); return !id ? '' : id === '_otra' ? String(meta.clase || '').trim() || 'Otra' : nombre(id); };
  // Las desbloqueadas, limpias: solo de la lista, sin repetir y sin la principal.
  const extras = meta => [...new Set(Array.isArray(meta && meta.clasesExtra) ? meta.clasesExtra : [])].filter(id => esDeLista(id) && id !== principal(meta));
  // 💎 Lo que llevan pagado las piedras extra (1 + 2 + … + k), lo que cuesta la próxima (k + 1) y lo que se devuelve al sacar una (la más cara, k).
  const jobDesbloqueos = meta => { const k = extras(meta).length; return k * (k + 1) / 2; };
  const costoPiedra = meta => extras(meta).length + 1;
  const devuelveSacar = meta => extras(meta).length;
  // ¿Sus habilidades le cuestan 1? (la principal o una desbloqueada)
  const esSuya = (meta, id) => !!id && (principal(meta) === id || extras(meta).includes(id));
  // Una ficha de antes, con la clase escrita a mano: si el texto es justo el nombre de una clase, se reconoce sola (sin adivinar nada más).
  function reconocer(meta){
    if(!meta || meta.claseId) return false;
    const t = norm(meta.clase), c = t && lista().find(x => norm(x.nombre) === t || x.id === t);
    if(!c) return false;
    meta.claseId = c.id; meta.clase = c.nombre;
    return true;
  }
  /* Elegir la principal. El texto viejo escrito a mano (una ficha de antes, sin claseId) no se pierde: pasa a la Subclase (si ya había algo,
     se le suma). Si la nueva principal estaba desbloqueada, deja de estarlo (se devuelven los 2). Devuelve lo que pasó, para avisar. */
  function elegir(meta, id){
    const r = {aSubclase: ''};
    const viejo = !meta.claseId ? String(meta.clase || '').trim() : '';
    if(viejo && id && norm(viejo) !== norm(nombre(id))){
      const sub = String(meta.subclase || '').trim();
      if(norm(sub) !== norm(viejo) && !norm(sub).includes(norm(viejo))) meta.subclase = sub ? `${sub} / ${viejo}` : viejo;
      r.aSubclase = viejo;
    }
    const antes = meta.claseId || '';
    meta.claseId = id || '';
    meta.clase = !id ? (viejo && !r.aSubclase ? viejo : '') : id === '_otra' ? (antes === '_otra' ? meta.clase : '') : nombre(id);
    if(Array.isArray(meta.clasesExtra)) meta.clasesExtra = meta.clasesExtra.filter(x => x !== id);
    return r;
  }
  function desbloquear(meta, id){
    if(!esDeLista(id) || esSuya(meta, id)) return false;
    meta.clasesExtra = [...extras(meta), id];
    return true;
  }
  function sacar(meta, id){
    const antes = extras(meta);
    meta.clasesExtra = antes.filter(x => x !== id);
    return antes.length !== meta.clasesExtra.length;
  }
  /* ---------- 💼 Cuánto Job cuesta una habilidad (paso 2, 2026-11-30) ----------
     De tu clase principal o de una desbloqueada: 1. De otra clase o de Misceláneas: 2. Sin clase elegida todavía: 2 (con aviso en la cabecera).
     Las que no son de ninguna clase (propias, el pool custom, las de creep) siguen con lo que tienen guardado (2). Se calcula solo, según la
     clase de hoy: si cambia la clase o se desbloquea una, el costo se acomoda. `jobCostoAMano` (lo escribió alguien en el editor): manda eso. */
  const COSTO_PROPIA = 2, COSTO_OTRA = 2;
  let skillAClase = null;
  function claseDeHab(h){
    if(!h || typeof CLASES_SKILLS === 'undefined') return '';
    if(!skillAClase){ skillAClase = new Map(); CLASES_SKILLS.forEach(c => (c.habilidades || []).forEach(x => skillAClase.set(x.id, c.id))); }
    if(h.habClaseId && skillAClase.has(h.habClaseId)) return skillAClase.get(h.habClaseId);
    const n = norm(h.habClase), c = n && CLASES_SKILLS.find(x => norm(x.nombre) === n || x.id === n);
    return c ? c.id : '';
  }
  const guardado = h => (h.jobCosto === undefined || h.jobCosto === null || h.jobCosto === '') ? 1 : Math.max(0, Number(h.jobCosto) || 0);
  // → {costo, motivo, clase}: motivo 'tuya' | 'desbloqueada' | 'otra' | 'miscelaneas' | 'sin-clase' | 'propia' | 'a-mano' | 'sin-job'
  // 💎 Con lo que costó al comprarla (`jobCompra`), si es de una clase: no cambia al desbloquear la piedra después. Si hoy costaría lo mismo, el porqué
  // es el de hoy; si no, 'comprada' (2 si la compró antes de la piedra; 1 si era de su clase y después cambió).
  function jobHab(meta, h){
    const hoy = jobHabHoy(meta, h);
    if(!h || h.job === false || h.jobCostoAMano || !hoy.clase || !Number.isFinite(h.jobCompra)) return hoy;
    return h.jobCompra === hoy.costo ? hoy : {costo: h.jobCompra, motivo: 'comprada', clase: hoy.clase};
  }
  // Lo que se guarda al comprarla (o, a las de antes, la primera vez que se abre la ficha): mientras no haya clase principal no se fija nada (todas a 2
  // hasta elegirla, dueño 2026-11-30). → cuántas fijó.
  function congelar(meta, habs){
    let n = 0;
    (Array.isArray(habs) ? habs : []).forEach(h => {
      if(!h || h.job === false || h.jobCostoAMano || Number.isFinite(h.jobCompra)) return;
      const r = jobHabHoy(meta, h);
      if(!r.clase || r.motivo === 'sin-clase') return;
      h.jobCompra = r.costo; n++;
    });
    return n;
  }
  function jobHabHoy(meta, h){
    if(!h || h.job === false) return {costo: 0, motivo: 'sin-job', clase: ''};
    const clase = claseDeHab(h);
    if(h.jobCostoAMano) return {costo: guardado(h), motivo: 'a-mano', clase};
    if(!clase) return {costo: guardado(h), motivo: 'propia', clase};
    if(clase === 'miscelaneas') return {costo: COSTO_OTRA + (typeof Combatiente !== 'undefined' && Combatiente.excavarPiezasJob ? Combatiente.excavarPiezasJob(h) : 0), motivo: 'miscelaneas', clase};   // 🧩 Excavar: +1 por pieza (2026-12-15)
    if(!principal(meta)) return {costo: COSTO_OTRA, motivo: 'sin-clase', clase};   // (dueño, 2026-11-30: «hasta que alguien seleccione su clase, todos los skills cuestan 2»)
    if(principal(meta) === clase) return {costo: 1, motivo: 'tuya', clase};
    if(extras(meta).includes(clase)) return {costo: 1, motivo: 'desbloqueada', clase};
    return {costo: COSTO_OTRA, motivo: 'otra', clase};
  }
  // El porqué, para leer: «1 punto · es de tu clase», «2 puntos · es de otra clase (la tuya es Asalto)»…
  function jobHabTxt(meta, h){
    const r = jobHab(meta, h), pts = `${r.costo} punto${r.costo === 1 ? '' : 's'}`, cn = r.clase === 'miscelaneas' ? 'Misceláneas' : nombre(r.clase);
    return {costo: r.costo, motivo: r.motivo, texto: ({
      'sin-job': 'No (no se compró con Job)',
      'a-mano': `${pts} · puesto a mano`,
      'propia': r.costo === COSTO_PROPIA ? `${pts} · es propia` : `${pts} · es propia (lo normal son ${COSTO_PROPIA}; 1 si es la mejora de otra)`,
      'miscelaneas': `${pts} · Misceláneas no es de ninguna clase`,
      'sin-clase': `${pts} · todavía no elegiste tu clase`,
      'tuya': `${pts} · es de tu clase`,
      'desbloqueada': `${pts} · es de ${cn}, que desbloqueaste`,
      'otra': `${pts} · es de otra clase (${cn}; la tuya es ${nombrePrincipal(meta)})`,
      'comprada': r.costo > 1 ? `${pts} · la compraste cuando ${cn} no era tuya (desbloquear la piedra después no la abarata)` : `${pts} · lo que costó al comprarla`,
    })[r.motivo]};
  }
  // De dónde salió una habilidad, para leer (la lista de Job, el «Ver»): siempre dice algo.
  function origenHab(meta, h){
    const c = claseDeHab(h);
    if(c === 'miscelaneas') return {tipo: 'miscelaneas', corto: 'de Misceláneas', largo: 'De Misceláneas (de ninguna clase)'};
    if(c) return {tipo: 'clase', clase: c, corto: principal(meta) === c ? 'de tu clase' : `de ${nombre(c)}`, largo: `De la clase ${nombre(c)}`};
    const hc = norm(h && h.habClase);
    if(hc === 'de creep' || (h && h.para === 'creep')) return {tipo: 'creep', corto: 'de creep', largo: 'De creep (pensada para creeps)'};
    if(hc === 'pool custom') return {tipo: 'pool', corto: 'del pool custom', largo: 'Del pool custom (de ninguna clase)'};
    if(h && h.bibOrigen) return {tipo: 'biblioteca', corto: 'de la biblioteca', largo: 'De la biblioteca'};
    return {tipo: 'propia', corto: 'propia', largo: 'Propia (armada a mano)'};
  }
  /* ---------- 🔓 La piedra por cantidad (dueño, 2026-12-01: «una vez que compres determinada cantidad de skills de una clase, para que se compense…»;
     «en la segunda… al aprender una segunda habilidad de una clase, te aparezca un cartel de ya podés desbloquear la piedra. Conversalo con el máster»;
     «y el punto 3 también es así»: si después te quedan menos, el desbloqueo que salió de ese cartel se deshace solo y devuelve los puntos).
     Con 2 habilidades de otra clase ya empata (2 × 2 = 4 = 2 + 2 × 1) y desde la tercera la piedra ahorra. `meta.clasesPorCantidad`: las que se
     desbloquearon desde el cartel (solo esas se deshacen solas; las desbloqueadas a mano se quedan). */
  const PIEDRA_MIN = 2;
  const cuentaParaPiedra = h => h && h.job !== false && !h.jobCostoAMano;
  const habsDeClase = (habs, id) => (Array.isArray(habs) ? habs : []).filter(h => cuentaParaPiedra(h) && claseDeHab(h) === id).length;
  // ¿Conviene ofrecer la piedra de la clase `id`? → {n, sin, con} o null (no es de la lista, es Misceláneas, ya es suya, sin clase principal o menos de 2).
  // 💎 Apagada (dueño, 2026-12-02: «no hay ninguna devolución, eso damos marcha atrás»): ya no se ofrece ni se deshace sola; las funciones quedan
  // por las fichas que tienen `clasesPorCantidad` (sus desbloqueos se quedan, como uno a mano).
  const PIEDRA_APAGADA = true;
  function piedraSugerir(meta, habs, id){
    if(PIEDRA_APAGADA) return null;
    if(!id || id === 'miscelaneas' || !esDeLista(id) || esSuya(meta, id) || !principal(meta)) return null;
    const n = habsDeClase(habs, id);
    return n >= PIEDRA_MIN ? {n, sin: n * COSTO_OTRA, con: COSTO_DESBLOQUEO + n} : null;
  }
  function piedraDesbloquear(meta, id){
    if(!desbloquear(meta, id)) return false;
    meta.clasesPorCantidad = [...new Set([...(Array.isArray(meta.clasesPorCantidad) ? meta.clasesPorCantidad : []), id])];
    return true;
  }
  // Las desbloqueadas desde el cartel que ya no convienen (menos de 2): se sacan y se devuelven. → los ids que se deshicieron.
  function piedraDeshacer(meta, habs){
    if(PIEDRA_APAGADA) return [];
    const lista = Array.isArray(meta && meta.clasesPorCantidad) ? meta.clasesPorCantidad : [];
    if(!lista.length) return [];
    const fuera = [], quedan = [];
    lista.forEach(id => {
      if(!extras(meta).includes(id)) return;   // ya no está desbloqueada (se sacó a mano o pasó a ser la principal): se olvida
      if(habsDeClase(habs, id) < PIEDRA_MIN){ sacar(meta, id); fuera.push(id); } else quedan.push(id);
    });
    meta.clasesPorCantidad = quedan;
    return fuera;
  }

  return {costoPiedra, devuelveSacar, congelar, jobHabHoy, PIEDRA_APAGADA, PIEDRA_MIN, habsDeClase, piedraSugerir, piedraDesbloquear, piedraDeshacer, COSTO_DESBLOQUEO, COSTO_PROPIA, origenHab, COSTO_OTRA, lista, nombre, principal, nombrePrincipal, extras, jobDesbloqueos, esSuya, reconocer, elegir,
    desbloquear, sacar, claseDeHab, jobHab, jobHabTxt};
})();
