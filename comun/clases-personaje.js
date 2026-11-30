// comun/clases-personaje.js — La clase del personaje (diseño del dueño, 2026-11-30: docs/lista-de-diseno.md, «La clase del personaje y el
// costo de las habilidades»).
//   meta.claseId     la clase principal, elegida de la lista: el id de CLASES_SKILLS (sin Misceláneas), '_otra' o '' (todavía sin elegir).
//   meta.clase       el NOMBRE que se muestra (lo siguen leyendo el mapa, GM Tools, la lista de personajes…): el de la clase de la lista, o el
//                    que escribió el jugador con «Otra…». En una ficha de antes es el texto que se escribió a mano.
//   meta.subclase    el nombre libre que le pone el jugador («Asalto ligero / Apicultor»).
//   meta.clasesExtra las que desbloqueó después (ids). Cada una cuesta 2 de Job (se acuerda con el GM, cuando la historia lo da; lo hace el
//                    jugador desde su ficha) y desde ahí sus habilidades le cuestan 1. Sin tope. Con la ✕ se saca y se devuelven los 2.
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
  const jobDesbloqueos = meta => extras(meta).length * COSTO_DESBLOQUEO;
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
  return {COSTO_DESBLOQUEO, lista, nombre, principal, nombrePrincipal, extras, jobDesbloqueos, esSuya, reconocer, elegir, desbloquear, sacar};
})();
