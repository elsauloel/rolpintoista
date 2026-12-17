// comun/nombre-repetido.js — 🏷 Nombres que no se repitan (dueño, 2026-11-30: «si alguien le quiere poner manualmente el nombre a un token que es
// idéntico al nombre de otro token o ficha, el programa te tiene que avisar: ya hay otro token con ese nombre»; y la cola: «la copia de una invocación
// repite el nombre de otro token del mapa»).
//   · NombreRepetido.nombres() → [{nombre, que, id}] de la partida: los personajes, sus invocaciones, los creeps y (en el mapa) los tokens. Se lee de
//     Firebase y se guarda un rato; `ocupadosYa()` da lo último leído sin esperar (para nombrar una copia en el momento).
//   · repetidos(nombre, excepto) / avisar(nombre, excepto, fn): avisa (no bloquea: la mesa decide) si ya hay otro con ese nombre. `excepto`: el id
//     propio (la ficha, «ficha~invocación», el creep), para no avisarse a sí mismo.
//   · libre(base, n, extra) → «base n» (o el siguiente) que no usa nadie: para las copias.
//   · vigilar([[selector, el → excepto]]): avisa al terminar de escribir (evento change) en esos campos de la página.
const NombreRepetido = (() => {
  const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  let cache = null, cacheMs = 0, leyendo = null;
  const MS = 20000;
  function deTokens(){
    const out = [];
    try{ if(typeof tokens !== 'undefined' && tokens && typeof tokens.forEach === 'function') tokens.forEach((t, id) => { const n = typeof nombreDe === 'function' ? nombreDe(t) : t && t.nombre; if(n) out.push({nombre: n, que: 'token del mapa', id: 'token:' + id, ref: t.fichaId || ''}); }); }catch(e){}
    return out;
  }
  async function leer(){
    const out = [];
    if(typeof fbDb === 'undefined' || !fbDb || typeof fbRutaCampana !== 'function' || typeof FB_CAMPANA === 'undefined' || !FB_CAMPANA) return out;
    const [f, c] = await Promise.all([fbDb.collection(fbRutaCampana('fichas')).get(), fbDb.collection(fbRutaCampana('creeps')).get().catch(() => null)]);
    f.docs.forEach(d => {
      const x = d.data() || {};
      if(x.nombre) out.push({nombre: x.nombre, que: 'personaje', id: d.id});
      ((x.resumen || {}).invocaciones || []).forEach(i => { if(i && i.nombre) out.push({nombre: i.nombre, que: `invocación de ${x.nombre || 'un personaje'}`, id: `${d.id}~${i.id}`}); });
    });
    if(c) c.docs.forEach(d => { const x = d.data() || {}; if(x.nombre) out.push({nombre: x.nombre, que: 'creep', id: d.id}); });
    return out;
  }
  async function nombres(fresco){
    if(!fresco && cache && Date.now() - cacheMs < MS) return [...cache, ...deTokens()];
    if(!leyendo) leyendo = leer().then(l => { cache = l; cacheMs = Date.now(); return l; }).catch(err => { console.error('Nombres de la partida:', err); return cache || []; }).finally(() => { leyendo = null; });
    return [...(await leyendo), ...deTokens()];
  }
  // Lo último leído, sin esperar (y lo pide de nuevo para la próxima).
  function ocupadosYa(){ if(!cache || Date.now() - cacheMs >= MS) nombres(true); return [...(cache || []), ...deTokens()]; }
  // Los tokens del mapa de algo (un token que es de este personaje, de esta invocación, de este creep) no cuentan como «otro».
  const esDe = (x, excepto) => !!excepto && (x.id === excepto || (x.ref && String(x.ref) === String(excepto)));
  async function repetidos(nombre, excepto){
    const n = norm(nombre);
    if(!n) return [];
    const vistos = new Set();
    return (await nombres(true)).filter(x => norm(x.nombre) === n && !esDe(x, excepto)).filter(x => { const k = x.que + '|' + x.id; if(vistos.has(k)) return false; vistos.add(k); return true; });
  }
  const textoAviso = (nombre, l) => `⚠ Ya hay otro token con ese nombre: «${String(nombre).trim()}» (${[...new Set(l.map(x => x.que))].slice(0, 3).join(', ')}). Conviene cambiarlo para no confundirlos.`;
  async function avisar(nombre, excepto, fn){
    const l = await repetidos(nombre, excepto);
    if(!l.length) return '';
    const t = textoAviso(nombre, l);
    (fn || (x => typeof toast === 'function' ? toast(x) : console.warn(x)))(t);
    return t;
  }
  function libre(base, n, extra){
    const usados = new Set([...ocupadosYa().map(x => norm(x.nombre)), ...(extra || []).map(norm)]);
    let k = Math.max(2, Math.round(Number(n)) || 2);
    while(usados.has(norm(`${base} ${k}`))) k++;
    return `${base} ${k}`;
  }
  function vigilar(reglas){
    document.addEventListener('change', e => {
      const t = e.target;
      if(!t || !t.matches) return;
      for(const [sel, exc] of reglas) if(t.matches(sel)){ if(String(t.value || '').trim()) avisar(t.value, exc(t)); return; }
    }, true);
  }
  // Se lee una vez al rato de abrir la página (así una copia ya sabe qué nombres hay).
  setTimeout(() => { try{ nombres(); }catch(e){} }, 6000);
  return {norm, nombres, ocupadosYa, repetidos, avisar, textoAviso, libre, vigilar};
})();
