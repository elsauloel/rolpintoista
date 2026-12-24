/* =========================================================
   COMBATIENTE — el motor de reglas común (paso 1 de docs/plan-consolidacion.md, 2026-09-30)
   Un personaje, una invocación y un creep son lo mismo para las reglas: alguien con stats, estados, No2, HP y escudo.
   Acá viven, UNA sola vez, las reglas que antes estaban copiadas en la ficha, GM Tools, el mapa y comun/estados-aplicar.js.
   Son funciones puras: reciben los datos (la lista de estados, el valor actual…) y devuelven el resultado, sin tocar la
   pantalla ni Firebase. Cada herramienta las llama con lo suyo (S.efectos en la ficha, sc.estados en un creep,
   inv.estados en una invocación). Cada regla que se sume acá suma sus pruebas en comun/pruebas.html.
   Solo usa formulaParaValor (comun/tiradas.js) al tirar; se carga antes que estados-presets.js / estados-aplicar.js.
   ========================================================= */
const Combatiente = (() => {
  const n = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const activos = estados => (estados || []).filter(e => e && e.activo !== false);

  /* ---------- Tiradas a la mitad (2026-09-24, dueño) ----------
     Pajaritos (PdG, PdG.Esp y Evasión: el PdG.Esp desde el 2026-10-14, dueño), Lisiado (PdG y Parry) y Sentado (Evasión) parten la TIRADA a la mitad: se tira el dado
     completo y al resultado se lo divide por 2, para abajo, mínimo 1 — una vez por cada uno. Parálisis (PdG, Parry y
     Evasión) es una sola mitad por stat y no se suma a Lisiado ni a Pajaritos. Devuelve cuántas veces se parte. */
  /* 🙈 Ceguera (dueño, 2026-10-20): ve 2 casillas (CEGUERA_VISION), no elige objetivos más lejos (el mapa avisa) y su PdG y su PdG.Esp valen la mitad
     (para abajo). Un estado viejo sin la marca `ceguera` se reconoce por el nombre. */
  const CEGUERA_VISION = 2;
  const ES_CEGADO = /^(ceguera|cegad[oa]s?)$/i;
  const esCiego = e => !!e && e.activo !== false && (!!e.ceguera || ES_CEGADO.test(String(e.nombre || '').trim()));
  /* «Cegado» = la Ceguera (dueño, 2026-10-20: «todo lo que aplique cegado, no importa su origen, va a aplicar este cegado; las definiciones
     anteriores desaparecen»). Un estado que entra con ese nombre (los creeps de fábrica, las armas naturales, lo que ya estaba guardado) se
     convierte en la Ceguera del preset: sin el −Evasión viejo y con su duración. Lo aplica agregarEstado, por donde entra cualquier estado. */
  function comoCeguera(nuevo){
    if(!nuevo || !/^cegad[oa]s?$/i.test(String(nuevo.nombre || '').trim())) return nuevo;
    const pre = typeof ESTADOS_PRESET !== 'undefined' ? ESTADOS_PRESET.find(p => p.nombre === 'Ceguera') : null;
    return {...nuevo, nombre: 'Ceguera', ceguera: true, mods: [], polaridad: 'debuff', ...(pre ? {turnos: pre.turnos, detalle: pre.detalle, permanente: false} : {})};
  }
  const ciego = estados => (estados || []).some(esCiego);
  /* 🙈 Ciego contra un ataque a distancia (dueño, 2026-10-20): su Evasión vale la mitad. A distancia = un disparo (arma de rango) o una habilidad
     dirigida desde más de 1 casilla (la distancia la da el mapa: window.mapaDistanciaTokens). Cuerpo a cuerpo esquiva normal. → los estados con una
     marca más (`mitadEva`) para esa tirada, o los mismos. */
  const CIEGO_DISTANCIA = 'Ciego contra un ataque a distancia';
  function aDistancia(d){
    if(!d || !d.ataque) return false;
    if(d.ataque.rango && d.ataque.tipo !== 'habilidad') return true;
    if(!d.hab && d.ataque.tipo !== 'habilidad') return false;
    const a = d.atacante && d.atacante.tokenId, b = d.defensor && d.defensor.tokenId;
    const dist = a && b && typeof window !== 'undefined' && typeof window.mapaDistanciaTokens === 'function' ? Number(window.mapaDistanciaTokens(a, b)) : NaN;
    return Number.isFinite(dist) && dist > 1;
  }
  // 🛡 (2026-12-17, dueño: «uno puede bloquear proyectiles con un escudo… también debería verse afectado por la ceguera»): contra un disparo, el
  // «Poner escudo» (un Parry) también vale la mitad (`mitadParry`). Cuerpo a cuerpo, el Parry sigue normal.
  const ciegoContraDistancia = (d, estados) => ciego(estados) && aDistancia(d) ? [...(estados || []), {nombre: CIEGO_DISTANCIA, activo: true, mitadEva: true, ...(contraDisparo(d) ? {mitadParry: true} : {}), polaridad: 'debuff'}] : (estados || []);
  /* 🎯 Dos Presas a la vez (dueño, 2026-10-25: «que la evasión también tome la más fuerte»): vale solo la más fuerte — el daño de más (js/13
     presaContra) y también sus mods (la Evasión): las otras no suman. `presa` = cuánto daño de más (la Presa del arquero 2, la Presa señalada 4). */
  // 🦅 Ojo de carancho (dueño, 2026-11-07: «+1 a la probabilidad de golpe… contra cualquier rival que tenga algún estado malo»): ¿tiene encima
  // algún estado malo activo? Vale la polaridad que trae; si no la trae, la de su preset (Sangrado, Veneno…); y si tampoco, un mod que resta.
  function conEstadoMalo(estados){
    const presets = typeof ESTADOS_PRESET !== 'undefined' ? ESTADOS_PRESET : [];
    return activos(estados).some(e => {
      if(e.derivado) return false;   // los que arma la ficha sola (Sobrepeso…) no son un estado que le pusieron
      if(e.polaridad === 'debuff') return true;
      if(e.polaridad) return false;
      const base = String(e.nombre || '').replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/, '').split(': ')[0].trim().toLowerCase();
      const pre = presets.find(x => x && String(x.nombre || '').toLowerCase() === base);
      if(pre) return pre.polaridad === 'debuff';
      return (e.mods || []).some(m => m && n(m.val) < 0);
    });
  }
  const OJO_CARANCHO_TXT = 'Ojo de carancho';
  /* 🐝 Táctica de enjambre (dueño, 2026-11-20: «tenés +1 a la pdg por cada aliado adyacente»). La parte pura, para el mapa y las pruebas.
     `aliadosPegados`: los de `lista` ([{id, col, fila, tipo, fichaId, bajoTierra}]) que son aliados de `mio` y están a 1 casilla de `centro`
     (el criterio de la Patota, vtt-hexgrid/js/65: del mismo bando que `mio` —creep con creep; personaje o invocación con personaje—, con ficha,
     ni bajo tierra ni fuera de juego; `mio` y los de `sin` no se cuentan). `dist(a, b)` = la distancia en casillas; `fuera(id)` = caído o fuera. */
  function aliadosPegados(mio, centro, lista, dist, fuera, sin){
    if(!mio || !centro || typeof dist !== 'function') return [];
    const mismo = (o, x) => !!o && (o.id ? o.id === x.id : (o.col === x.col && o.fila === x.fila));
    return (lista || []).filter(x => x && !mismo(mio, x) && !(sin || []).some(o => mismo(o, x)) && x.fichaId && !x.bajoTierra && x.tipo === mio.tipo
      && dist({col: x.col, fila: x.fila}, {col: centro.col, fila: centro.fila}) === 1 && !(typeof fuera === 'function' && fuera(x.id)));
  }
  // El bono: lo que da la pasiva (1 por compra) por cada aliado pegado a quien ataca, sin tope → {pdg, n} o null.
  function enjambreBono(val, aliados){
    const v = Math.max(0, Math.round(n(val))), k = Math.max(0, Math.round(n(aliados)));
    return v > 0 && k > 0 ? {pdg: v * k, n: k} : null;
  }
  const enjambreTxt = b => b && n(b.pdg) > 0 ? `🐝 Táctica de enjambre +${Math.round(n(b.pdg))}: ${Math.round(n(b.n))} aliado${Math.round(n(b.n)) === 1 ? '' : 's'} al lado` : '';
  /* 🛡 Aguante de trinchera (dueño, 2026-11-20: «+1 la defensa y +1 la defensa especial por cada enemigo adyacente», 2 de Job; el espejo de la Táctica
     de enjambre). La parte pura: `rivalesPegados` = los de `lista` del OTRO bando que `mio` (creep contra personaje o invocación), con ficha, a 1
     casilla de `centro`, ni bajo tierra, ni ocultos, ni fuera de juego (el mapa cuenta con `estoicoRivales`, js/85, que además saca a los que están en
     sigilo, a los etéreos y a los tótems / estandartes: lo mismo que el Estoicismo). `trincheraBono(val, rivales)` → {def, n} o null: lo que suma a la
     Defensa Y a la Defensa especial (val = 1 por compra), sin tope. */
  function rivalesPegados(mio, centro, lista, dist, fuera){
    if(!mio || !centro || typeof dist !== 'function') return [];
    return (lista || []).filter(x => x && x.fichaId && !x.bajoTierra && !x.oculto && (x.tipo === 'creep') !== (mio.tipo === 'creep')
      && dist({col: x.col, fila: x.fila}, {col: centro.col, fila: centro.fila}) === 1 && !(typeof fuera === 'function' && fuera(x.id)));
  }
  function trincheraBono(val, rivales){
    const v = Math.max(0, Math.round(n(val))), k = Math.max(0, Math.round(n(rivales)));
    return v > 0 && k > 0 ? {def: v * k, n: k} : null;
  }
  const trincheraTxt = b => b && n(b.def) > 0 ? `🛡 Aguante de trinchera +${Math.round(n(b.def))}: ${Math.round(n(b.n))} enemigo${Math.round(n(b.n)) === 1 ? '' : 's'} pegado${Math.round(n(b.n)) === 1 ? '' : 's'}` : '';
  /* 🛡 A dónde va el Aguante en cada golpe (2026-11-22, dueño: «debería contemplarse para cualquier daño que tenga en cuenta esas defensas,
     independientemente si es trampa, ataque u otra cosa»). La regla, en un solo lugar para los tres caminos del daño del mapa (danioCreep / danioPj /
     danioInv, vtt-hexgrid/js/10), que son por donde pasa TODO daño del mapa (duelo, trampa, zona, Recibe daño del token…): sin `ignoraDef` → a la
     Defensa; con `ignoraDef` y `frenaEsp` (lo frena la Defensa especial: el daño especial que no es directo) → a la Defensa especial; con `ignoraDef`
     y sin `frenaEsp` (un crítico, un daño directo, el True Damage, lo escrito a mano) → a nada. → {trin (el bono, o null si no cuenta), def, esp}. */
  function trincheraDelGolpe(val, rivales, o){
    const b = trincheraBono(val, rivales), ig = !!(o && o.ignoraDef), fe = !!(o && o.frenaEsp);
    return {trin: b && (!ig || fe) ? b : null, def: b && !ig ? b.def : 0, esp: b && ig && fe ? b.def : 0};
  }
  // Lo que sumó en un golpe ya resuelto (los renglones `defPartes` de la cuenta) → {v, esp} o null; y el texto corto para los avisos.
  function trincheraEnPartes(partes){
    const p = (partes || []).find(x => x && /Aguante de trinchera/.test(String(x.txt || '')));
    return p && n(p.v) > 0 ? {v: Math.round(n(p.v)), esp: /Defensa especial/.test(String(p.txt || ''))} : null;
  }
  const trincheraCorto = v => n(v) > 0 ? `+${Math.round(n(v))} de Aguante de trinchera` : '';
  /* 💨 Prisa: +5 FIJO al resultado de la tirada de Iniciativa (dueño, 2026-11-22: «la Prisa quiero que sea +5 al resultado de la tirada. Fijo»).
     Historia: hasta el 2026-11-20 ponía primero en el orden (`mods: [{stat: 'prisa', val: 1}]`); del 2026-11-20 al 2026-11-22 sumaba 5 a la Iniciativa,
     que es el TAMAÑO del dado (6 → 1d6; con Prisa 11 → 1d10+1). Ahora el dado sale de la Iniciativa sin la Prisa y después se suma +5 (1d6+5): el stat
     nuevo `inifijo` («Iniciativa fija», lo que se suma al resultado). Las dos copias viejas (`prisa` y `ini` +5) las convierte `pasivasAlDia(lista)` en el
     lugar al cargarse (personaje: FichaGuardado.completar; creep: CreepCalculo.normalizar; invocación: InvCalculo.migrar) → cuántas cambió, y
     `modsPasiva(p)` da sus bonos ya convertidos para las cuentas que leen un creep o una invocación tal como están guardados (el mapa). */
  const PRISA_INI = 5;
  const INI_FIJO = 'inifijo';
  const PRISA_DETALLE = '+5 fijo al resultado de tu tirada de Iniciativa: el dado no cambia (con Iniciativa 6 tirás 1d6+5). No te pone primero por sí sola: el orden lo decide el resultado, como con cualquiera. ⚙ Automatizado: se suma solo al tirar la Iniciativa (en el mapa y en la ficha).';
  const esPrisa = p => !!p && (p.poolId === 'prisa' || String(p.nombre || '').trim().toLowerCase() === 'prisa');
  const esPrisaVieja = p => esPrisa(p) && Array.isArray(p.mods) && p.mods.some(m => m && (m.stat === 'prisa' || m.stat === 'ini'));
  const modsPasiva = p => !p || !Array.isArray(p.mods) ? [] : esPrisaVieja(p)
    ? p.mods.map(m => m && m.stat === 'prisa' ? {stat: INI_FIJO, val: PRISA_INI * (n(m.val) || 1)} : m && m.stat === 'ini' ? {stat: INI_FIJO, val: n(m.val) || PRISA_INI} : m) : p.mods;
  /* 🔭 Una sola pasiva de +1 Rango (dueño, 2026-11-25): «Vista de halcón» pasa a llamarse «Rango amplificado» (mismo id, `vista-de-halcon`) y sirve
     para todo lo que tiene alcance; «Largo alcance arcano» se retiró: quien la tenía pasa a tener Rango amplificado (y si ya la tenía, le queda una
     copia más: el mismo +1 que tenía). */
  const RANGO_NOMBRE = 'Rango amplificado', RANGO_ID = 'vista-de-halcon';
  const RANGO_DETALLE = '+1 Rango: tus armas a distancia, tus hechizos y todo lo que tiene alcance llegan una casilla más lejos.';
  const nomNorm = p => String((p && p.nombre) || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const esRango = p => !!p && (p.poolId === RANGO_ID || ['vista de halcon', 'rango amplificado'].includes(nomNorm(p)));
  const esLargoAlcance = p => !!p && (p.poolId === 'largo-alcance-arcano' || nomNorm(p) === 'largo alcance arcano');
  const comprasDe = p => Math.max(1, Math.floor(n(p && p.compras)) || 1);
  function pasivasAlDia(lista){
    let cambiadas = 0;
    if(!Array.isArray(lista)) return 0;
    lista.forEach(p => {
      if(!esPrisaVieja(p)) return;
      p.mods = modsPasiva(p).map(m => ({...m}));
      p.detalle = PRISA_DETALLE;
      cambiadas++;
    });
    for(let i = lista.length - 1; i >= 0; i--){
      const p = lista[i];
      if(!esLargoAlcance(p)) continue;
      const otra = lista.find(x => x !== p && esRango(x));
      if(otra){ otra.compras = comprasDe(otra) + comprasDe(p); lista.splice(i, 1); }
      else Object.assign(p, {poolId: RANGO_ID, nombre: RANGO_NOMBRE, detalle: RANGO_DETALLE});
      cambiadas++;
    }
    lista.forEach(p => {
      if(!esRango(p) || p.nombre === RANGO_NOMBRE) return;
      p.nombre = RANGO_NOMBRE;
      if(/^\+1 Rng \(rango\)/.test(String(p.detalle || ''))) p.detalle = RANGO_DETALLE;   // (el texto de fábrica; uno escrito a mano se respeta)
      cambiadas++;
    });
    // 🧹 Las descripciones cortas (2026-12-01, comun/pasivas.js PASIVAS_SINTESIS): la copia que sigue con la descripción vieja (sin tocar a mano) toma la
    // corta y el «📋 Detalle» de la de fábrica. Una vez por versión (`sintesis`). Donde no está el catálogo de pasivas (el mapa), no hace nada.
    const SIN = typeof PASIVAS_SINTESIS !== 'undefined' ? PASIVAS_SINTESIS : null, BASE = typeof PASIVAS_BASE !== 'undefined' ? PASIVAS_BASE : null;
    if(SIN && BASE) lista.forEach(p => {
      const s0 = p && SIN[p.poolId];
      if(!s0) return;
      const ver = Number(s0.v) || 1, tiene = p.sintesis === true ? 1 : (Number(p.sintesis) || 0);
      if(tiene >= ver) return;
      p.sintesis = ver; cambiadas++;
      const b = BASE.find(x => x && x.poolId === p.poolId);
      if(b && [].concat(s0.antes).some(a => String(p.detalle || '').startsWith(a))){ p.detalle = b.detalle; p.reglas = b.reglas || ''; }
    });
    return cambiadas;
  }
  // Lo fijo que se suma al resultado de la Iniciativa, de una lista de fuentes [{nombre, val}] (las de cada quien: FichaCalculo.iniFijo,
  // CreepCalculo.iniFijo, InvCalculo.iniFijo) → {val, de} (de: «Prisa», o los nombres juntos).
  function iniFijoDe(fuentes){
    const l = (Array.isArray(fuentes) ? fuentes : []).filter(f => f && n(f.val));
    const val = Math.round(l.reduce((a, f) => a + n(f.val), 0));
    return {val, de: [...new Set(l.map(f => String(f.nombre || '').replace(/ ×\d+$/, '').trim()).filter(Boolean))].join(' + ').slice(0, 40)};
  }
  // La tirada de Iniciativa ya tirada (`r`, la de tirarStat o tirarDados) con lo fijo sumado al RESULTADO: «1d6 +5 Prisa». Sin fijo, la misma.
  function conIniFijo(r, fijo){
    const v = Math.round(n(fijo && typeof fijo === 'object' ? fijo.val : fijo));
    if(!r || !v) return r;
    const de = (fijo && typeof fijo === 'object' && fijo.de) || 'Prisa', s = v > 0 ? `+${v}` : `${v}`;
    return {...r, formula: `${r.formula} ${s} ${de}`, mod: n(r.mod) + v, total: n(r.total) + v,
      ...(r.ventaja ? {ventaja: {...r.ventaja, total: n(r.ventaja.total) + v, elegido: n(r.ventaja.elegido) + v}} : {}),
      estados: [...(Array.isArray(r.estados) ? r.estados : []), {n: `${de} ${s}`, p: v > 0 ? 'buff' : 'debuff'}]};
  }
  // El fijo que trae un resumen publicado de un personaje (el mapa). `iniFijo` lo publica la ficha desde el 2026-11-22; un resumen de antes del
  // 2026-11-20 trae `prisa` (la Prisa vieja) con la Iniciativa sin el +5 → +5 por cada una. → null si el resumen no dice nada (uno del 2026-11-20 al
  // 2026-11-22 puede traer la Iniciativa con el +5 adentro: hay que leer la ficha).
  function iniFijoDeResumen(r){
    if(!r) return null;
    if(r.iniFijo !== undefined) return {val: Math.round(n(r.iniFijo)), de: String(r.iniFijoDe || '') || 'Prisa'};
    if(n(r.prisa) > 0) return {val: PRISA_INI * Math.round(n(r.prisa)), de: 'Prisa'};
    return null;
  }
  function presaValor(e){
    if(!e || e.activo === false) return 0;
    const v = Math.round(parseFloat(e.presa)) || 0;
    if(v > 1) return v;
    if(e.nombre === 'Presa señalada') return 4;
    return (e.presa || e.nombre === 'Presa') ? 2 : 0;
  }
  /* 🛡 La Perfora que dan los estados (2026-10-25, Armas perforantes del Support): `perforaGolpe` (contra la Defensa) y `perforaEsp` (contra la
     Defensa especial), del estado o de su preset (el resumen público lleva solo el nombre); con dos, vale la más fuerte. → {def, esp}. */
  function perforaDeEstados(estados){
    const presets = typeof ESTADOS_PRESET !== 'undefined' ? ESTADOS_PRESET : [];
    const out = {def: 0, esp: 0};
    (Array.isArray(estados) ? estados : []).forEach(e => {
      if(!e || e.activo === false) return;
      const p = presets.find(x => x.nombre === e.nombre) || {};
      out.def = Math.max(out.def, Math.round(parseFloat(e.perforaGolpe ?? p.perforaGolpe)) || 0);
      out.esp = Math.max(out.esp, Math.round(parseFloat(e.perforaEsp ?? p.perforaEsp)) || 0);
    });
    return out;
  }
  function sinPresasDebiles(estados){
    const lista = Array.isArray(estados) ? estados : [];
    const presas = lista.filter(e => presaValor(e) > 0);
    if(presas.length < 2) return lista;
    const fuerte = presas.reduce((a, e) => presaValor(e) > presaValor(a) ? e : a);
    return lista.filter(e => !(presaValor(e) > 0 && e !== fuerte));
  }
  function mitadesDeTirada(estados, statId){
    const act = activos(estados);
    let m = 0;
    if(['pdg', 'pdgmg', 'eva'].includes(statId) && act.some(e => e.mitadPdgEva)) m++;
    if(['pdg', 'parry'].includes(statId) && act.some(e => e.lisiado)) m++;
    if(['pdg', 'parry', 'eva'].includes(statId) && m === 0 && act.some(e => e.paralisis)) m++;
    if(statId === 'eva' && act.some(e => e.sentado)) m++;
    if(statId === 'eva' && act.some(e => e.mitadEva)) m++;   // Expuesto (Degollar, 2026-10-10)
    if(statId === 'parry' && act.some(e => e.mitadParry)) m++;   // 🙈🛡 ciego poniendo el escudo contra un disparo (2026-12-17)
    if(['pdg', 'pdgmg'].includes(statId) && act.some(esCiego)) m++;   // Ceguera (2026-10-20, dueño): la mitad del PdG y del PdG.Esp
    return m;
  }
  function aplicarMitades(total, veces){ for(let i = 0; i < veces; i++) total = Math.max(1, Math.floor(total / 2)); return total; }
  // Los estados que parten esa tirada, para mostrarlos ("Pajaritos ÷2"): uno por cada mitad que cuenta mitadesDeTirada
  // (dos estados con la misma marca parten una sola vez, así que se muestra el primero).
  function estadosQueParten(estados, statId){
    const act = activos(estados), out = [];
    const primero = marca => act.find(e => e[marca]);
    if(['pdg', 'pdgmg', 'eva'].includes(statId) && primero('mitadPdgEva')) out.push(primero('mitadPdgEva'));
    if(['pdg', 'parry'].includes(statId) && primero('lisiado')) out.push(primero('lisiado'));
    if(['pdg', 'parry', 'eva'].includes(statId) && !out.length && primero('paralisis')) out.push(primero('paralisis'));
    if(statId === 'eva' && primero('sentado')) out.push(primero('sentado'));
    if(statId === 'eva' && primero('mitadEva')) out.push(primero('mitadEva'));
    if(statId === 'parry' && primero('mitadParry')) out.push(primero('mitadParry'));
    if(['pdg', 'pdgmg'].includes(statId) && act.find(esCiego)) out.push(act.find(esCiego));
    return out;
  }

  /* ---------- Tirar un stat (2026-09-30, tanda 2) ----------
     La misma tirada para personaje, invocación y creep: el valor se reparte en dados reales (formulaParaValor, de
     comun/tiradas.js); con Afortunado, PdG/Parry/Evasión se tiran DOS veces y queda la mejor (la otra viaja en `ventaja`
     para que la Mesa la muestre); después se parte a la mitad lo que corresponda y la Evasión nunca baja de 1.
     `o.extra`: un número fijo que se suma antes de partir (ej. la penalidad por sobrepeso de la ficha). `o.azar`: para las
     pruebas (por defecto Math.random). Devuelve lo que se publica en la Mesa ({formula, rolls, mod, total, estados,
     ventaja?}) o null si el valor no se puede tirar con dados reales. No publica nada: eso lo hace cada herramienta. */
  const STATS_AFORTUNADO = ['pdg', 'parry', 'eva'];
  // Un estado puede sumar sus propios stats (`afortunadoStats`, la Estatuilla del Gauchito Gil: también el PdG.Esp).
  function afortunado(estados, statId){ return activos(estados).some(e => e.afortunado && (e.afortunadoTodo || STATS_AFORTUNADO.includes(statId) || (Array.isArray(e.afortunadoStats) && e.afortunadoStats.includes(statId)))); }
  /* 🔮 La Estatuilla del Gauchito Gil (2026-10-18, dueño): la primera tirada de PdG, PdG.Esp, Evasión o Parry de cada ronda sale como Afortunado
     (dos veces, la mejor). `tiene`: la lleva equipada; `usado`: ya la usó (la marca vive en S.ataquesArma._gauchito, que se vacía al empezar su
     turno). Devuelve los estados con un Afortunado de esa tirada, o null si no corresponde. */
  const GAUCHITO_STATS = ['pdg', 'pdgmg', 'eva', 'parry'];
  /* 🔮 La Piedra bezoar (2026-10-18, dueño): cada vez que le ponen Veneno, entra con 1 stack menos (y 1 turno menos). `items`: lo que tiene
     equipado. Cambia el estado que se va a agregar; → false si no queda nada (no entra). */
  function bezoar(estado, items){
    const n = (items || []).filter(i => i && i.equipado !== false).reduce((a, i) => Math.max(a, nf(i.bezoar)), 0);
    if(!(n > 0) || !estado || !(estado.esVeneno || /^veneno$/i.test(String(estado.nombre || '').trim()))) return true;
    estado.stacks = Math.max(0, Math.round(nf(estado.stacks) || 1) - n);
    if(nf(estado.turnos) > 0) estado.turnos = Math.max(0, nf(estado.turnos) - n);
    return estado.stacks > 0;
  }
  function conGauchito(estados, statId, tiene, usado){
    if(!tiene || usado || !GAUCHITO_STATS.includes(statId)) return null;
    return [...(estados || []), {nombre: 'Estatuilla del Gauchito Gil', polaridad: 'buff', activo: true, afortunado: true, afortunadoStats: GAUCHITO_STATS}];
  }
  // Stun (dueño, 2026-10-06): no puede hacer nada; si lo atacan, su Evasión es 1. Un estado viejo sin la marca `stun` se reconoce por el nombre.
  const esStun = e => !!e && e.activo !== false && (!!e.stun || /^(stun|sue[ñn]o)$/i.test(String(e.nombre || '').trim()));   // 💤 el Sueño es un Stun (2026-11-01; por el nombre, para lo que publica una ficha)
  const stuneado = estados => (estados || []).some(esStun);
  // Mareo de invocación (2026-10-20): no actúa en su turno, pero conserva los No2 y reacciona (dodge roll, Parry). Lo que publica una ficha de sus
  // invocaciones no trae la marca: se reconoce también por el nombre (probado en el mapa).
  const mareado = estados => (estados || []).some(e => !!e && e.activo !== false && (!!e.mareado || /^mareo de invocaci[oó]n$/i.test(String(e.nombre || '').trim())));
  // 👻 Etéreo (dueño, 2026-10-20: «no puede atacar ni puede ser atacado; solamente puede observar hasta que se pierda el estado»). Por la marca o el nombre.
  const etereo = estados => (estados || []).some(e => !!e && e.activo !== false && (!!e.etereo || /^et[eé]re[oa]$/i.test(String(e.nombre || '').trim())));
  // 🏜 Sequía (2026-10-24, dueño: la Maldición de la sequía del Debuffer). Desde el 2026-12-09 (dueño: «que durante dos turnos, toda curación y
  // regeneración sea negativa»; antes solo cortaba la regeneración propia y era floja): 2 turnos en que TODA cura y regeneración, propia o de otro, le
  // saca vida en lugar de dársela (curaQueEntra → negativo, sin bajar de 0), y el SP que recuperaría cada turno lo pierde. Lo miran FichaMantenimiento,
  // CreepAcciones y el mapa (dueloCurar).
  const sequia = estados => (estados || []).some(e => !!e && e.activo !== false && (!!e.sequia || /^sequ[ií]a$/i.test(String(e.nombre || '').trim())));
  /* 🌱 Planta (2026-12-06, dueño: las criaturas del Summoner Flor Deku y Wallnut): un estado permanente que trae la criatura. No puede esquivar (si la
     atacan, su Evasión es 1, sin tirar, como el Stun), no se mueve, es inmune a los críticos (`blindado`) y el fuego le hace el doble (`debilElem`).
     Por la marca o por el nombre (lo que publica una ficha no siempre trae las marcas). */
  const esPlantaE = e => !!e && e.activo !== false && (!!e.planta || /^(🌱\s*)?planta$/i.test(String(e.nombre || '').trim()));
  const planta = estados => (estados || []).some(esPlantaE);
  const PLANTA_ESTADO = {nombre: 'Planta', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, planta: true, blindado: true, debilElem: 'fuego',
    detalle: 'Es una planta: no puede esquivar (si la atacan, su Evasión es 1, sin tirar), no se mueve, es inmune a los críticos y el fuego le hace el doble de daño. ⚙ Automatizado.'};
  // Débil a un elemento (×2): la Planta al fuego, o un estado con `debilElem`.
  const debilA = (estados, el) => !!el && ((el === 'fuego' && planta(estados)) || (estados || []).some(e => e && e.activo !== false && e.debilElem === el));
  function tirarStat(valor, estados, statId, o){
    o = o || {};
    if(statId === 'eva' && stuneado(estados))   // stuneado: la Evasión es 1, sin tirar
      return {formula: '1 (Stun: Evasión 1, sin tirar)', rolls: [], mod: 1, total: 1, estados: estadosQueAfectan(estados, statId, false)};
    if(statId === 'eva' && planta(estados))   // 🌱 una planta no esquiva
      return {formula: '1 (Planta: no esquiva, Evasión 1)', rolls: [], mod: 1, total: 1, estados: estadosQueAfectan(estados, statId, false)};
    const f = formulaParaValor(valor);
    if(!f){
      // Un stat en 0 o en negativo (2026-10-06: dos debuffs dejaron una Evasión en −5 y el duelo quedaba trabado): no hay dados que tirar; el
      // resultado es el valor, y la Evasión nunca baja de 1. Antes devolvía null («no se puede tirar») y la tirada no salía.
      const v = Math.round(n(valor));
      if(!Number.isFinite(Number(valor)) || v > 0) return null;
      const ex0 = n(o.extra), tot = v + ex0;
      return {formula: `${v}${ex0 ? (ex0 > 0 ? `+${ex0}` : `${ex0}`) : ''} (sin dados)`, rolls: [], mod: tot, total: statId === 'eva' ? Math.max(1, tot) : tot,
        estados: statId ? estadosQueAfectan(estados, statId, false) : []};
    }
    const azar = o.azar || Math.random;
    const tirar = () => { const rolls = f.combo.map(d => 1 + Math.floor(azar() * d)); return {rolls, total: rolls.reduce((a, b) => a + b, 0) + f.mod}; };
    const conVentaja = afortunado(estados, statId);
    let intento = tirar(), ventaja = null;
    if(conVentaja){
      const segundo = tirar();
      const gana = segundo.total > intento.total ? segundo : intento, pierde = gana === intento ? segundo : intento;
      ventaja = {rolls: pierde.rolls, total: pierde.total, elegido: gana.total};
      intento = gana;
    }
    const ex = n(o.extra);
    const mit = statId ? mitadesDeTirada(estados, statId) : 0;
    let total = aplicarMitades(intento.total + ex, mit);
    if(statId === 'eva') total = Math.max(1, total);   // una tirada de Evasión nunca baja de 1 (regla del dueño, 2026-09-28)
    return {formula: f.formula + (ex ? (ex > 0 ? `+${ex}` : `${ex}`) : '') + ' ÷2'.repeat(mit), rolls: intento.rolls, mod: f.mod + ex, total,
      estados: statId ? estadosQueAfectan(estados, statId, conVentaja) : [], ...(ventaja ? {ventaja} : {})};
  }
  // Los estados que cambiaron esa tirada, para pintarlos en la Mesa (verde a favor, rojo en contra): los que le suman o
  // restan al stat, los que la parten a la mitad (los mismos que cuenta la tirada) y Afortunado si se tiró dos veces.
  function estadosQueAfectan(estados, statId, conVentaja){
    const parten = new Set(estadosQueParten(estados, statId)), out = [];
    activos(estados).forEach(e => {
      const p = e.polaridad === 'buff' ? 'buff' : e.polaridad === 'debuff' ? 'debuff' : 'otro';
      if((e.mods || []).some(m => m.stat === statId && n(m.val))) out.push({n: e.nombre, p});
      else if(parten.has(e)) out.push({n: e.nombre, p: 'debuff'});
    });
    if(conVentaja){ const af = activos(estados).find(e => e.afortunado); if(af) out.push({n: af.nombre, p: 'buff'}); }
    return out;
  }
  /* ---------- Pase de turno de los estados (paso 2, 2026-09-30) ----------
     Lo que le hacen los estados a quien los tiene en cada Mantenimiento — igual para personaje, invocación y creep:
       · Vida extra: es neta (2026-10-07); solo se renueva entera la que el efecto marca con `recarga`.
       · Daño o cura por turno × stacks. El daño no hace efecto con Invulnerable, ni el de Veneno con Sangre pura, ni el de
         Sangrado con Coagulación extrema.
       · Stacks por turno (suben o bajan); en 0 stacks, el estado se termina.
       · Turnos: se descuenta 1; en 0 se termina. Uno que no es permanente y no tiene turnos (dato a medio cargar) hace su
         efecto este turno y se va (dueño, 2026-09-30; antes el personaje lo dejaba para siempre y el creep lo borraba).
     Los estados pausados (activo === false) no hacen nada ni vencen. Modifica los estados y devuelve {hp, quedan,
     terminados, eventos}: `hp` es cuánto cambia la vida (lo aplica cada herramienta, con su tope y su muerte), `quedan` la
     lista sin los que se terminaron. `campos` = nombres del daño por turno y de los stacks por turno en esa herramienta
     ({hp:'hpturno', stacks:'stacksturno'} en la ficha; {hp:'hpTurno', stacks:'stacksTurno'} en los creeps). */
  /* El TURNO PROPIO (2026-10-06, dueño, P161 — «turno completo»): con el orden de turnos del mapa, cada uno tiene su propio reloj.
     · AL EMPEZAR su turno: recarga No2 y SP, bajan sus cooldowns y se DISPARA lo que se dispara (veneno, sangrado, regeneración, el escudo
       que se recarga) — `dispararEstados`.
     · AL TERMINAR su turno: hasta el 2026-10-08 bajaba el contador. Desde P177 (dueño) el contador baja AL EMPEZAR, antes de disparar
       (`empezarTurnoEstados`), y el fin solo le saca lo «recién» a lo que se puso en ese turno (`terminarTurnoEstados`).
     · Lo que se dispara pega también APENAS TE LO PONEN (`dispararAlAplicar`, dueño: «aunque te apliquen un antídoto, por lo menos una vez va
       a haber tenido efecto»); cada estado se dispara una vez por vuelta (`disparado`, que se apaga al contar): uno de N turnos pega N veces.
     · El contador baja al terminar el turno del afectado aunque se lo hayan puesto en ese mismo turno (dueño: «una regla clara, limpia y
       homogénea»; las trampas se diseñan con eso en cuenta — P162).
     El ⟳ Mantenimiento de la ronda sigue para fuera de combate y para quien no está en el orden de turnos (y el mapa lo pasa solo al cambiar de
     ronda, por lo que es de la ronda): `estadosEnMantenimiento(turnoEn, numero)` → false si tuvo un turno propio durante el Mantenimiento
     anterior (`turnoEn` = el número de Mantenimiento de ese turno): su turno ya lo atiende todo. Sin orden de turnos, `pasarTurnoEstados`
     hace las dos cosas juntas, como siempre (si ya se disparó al aplicarse, solo cuenta). */
  const estadosEnMantenimiento = (turnoEn, turno) => turnoEn === undefined || turnoEn === null || n(turnoEn) < n(turno) - 1;
  // La marca del turno en curso que lleva cada estado nuevo (la pone el mapa: «mapa:paso»; sin orden de turnos, nada). Hoy solo informa.
  let marcaTurno = null;
  function fijarMarcaTurno(fn){ marcaTurno = typeof fn === 'function' ? fn : null; }
  function dispararEstados(estados, campos){
    const lista = estados || [], c = campos || {hp: 'hpTurno', stacks: 'stacksTurno'};
    const resFuego = Math.max(0, n(c.resFuego));   // la Quemadura (2026-10-04): la Res. fuego le resta a cada turno
    const act = activos(c.todos || lista);   // las inmunidades miran todos sus estados (al aplicarse, se dispara uno solo)
    const invulnerable = act.some(e => e.invulnerable), sangrePura = act.some(e => e.sangrePura), coagulacion = act.some(e => e.coagulacionExtrema);
    const multFuego = multElemDe(act, 'fuego'), inmuneToxico = multElemDe(act, 'toxico') === 0;
    const eventos = [];
    let hp = 0;
    lista.forEach(e => {
      if(!e || e.activo === false || e.disparado) return;
      e.disparado = true;
      if(n(e.escudoMagico) > 0 && (e.recarga || (!e.excedenteVida && !e.sinRecarga))){   // la Vida extra es neta (2026-10-07): solo se renueva si el efecto lo dice (`recarga`)
        const antes = n(e.escudoMagicoActual ?? e.escudoMagico);
        if(antes < n(e.escudoMagico)) eventos.push({tipo: 'escudo', nombre: e.nombre, de: antes, a: n(e.escudoMagico)});
        e.escudoMagicoActual = n(e.escudoMagico);
      }
      const stacks = Math.max(1, n(e.stacks) || 1);
      let d = n(e[c.hp]) * stacks;
      // 🎲 Una cura con dado por turno (`curaDado`, 2026-10-25; la pidió el Frenético del Support y después pasó a una cura fija de 4, pero queda para
      // otros estados): se tira cada vez que se dispara (al ponerlo y al empezar cada turno), como la Regeneración.
      const tiro = e.curaDado ? curaTirada(String(e.curaDado)) : null;
      if(tiro) d += tiro.cura;
      if(d > 0 && n(e.curaExtraPrimera) > 0){ d += n(e.curaExtraPrimera); delete e.curaExtraPrimera; }   // 💍 el Boticario: solo la primera vez (2026-10-19)
      if(d < 0 && e.esQuemadura && multFuego !== 1){ const antes = d; d = -Math.ceil(-d * multFuego); if(d) eventos.push({tipo: 'multfuego', nombre: e.nombre, de: -antes, a: -d, mult: multFuego}); else{ d = 0; eventos.push({tipo: 'inmune', nombre: e.nombre}); } }   // 🧪 Débil / Resistente / Inmune al fuego (2026-12-22)
      if(d < 0 && e.esQuemadura && resFuego){ const antes = d; d = Math.min(0, d + resFuego); eventos.push({tipo: 'resfuego', nombre: e.nombre, de: -antes, a: -d, res: resFuego}); }
      if(d < 0 && (invulnerable || (e.esVeneno && (sangrePura || inmuneToxico)) || (e.esSangrado && coagulacion))){ eventos.push({tipo: 'inmune', nombre: e.nombre}); d = 0; }
      if(d){ hp += d; eventos.push({tipo: 'hp', nombre: e.nombre, hp: d, stacks, ...(tiro ? {dado: tiro.formula, rolls: tiro.rolls} : {})}); }
    });
    return {hp, eventos};
  }
  // `o.alEmpezar` (P177, 2026-10-08): lo cuenta el inicio del turno — un estado `recien` (puesto fuera de su turno) no descuenta esta vez.
  function contarEstados(estados, campos, o){
    const lista = estados || [], c = campos || {hp: 'hpTurno', stacks: 'stacksTurno'};
    const eventos = [], fin = new Set();
    lista.forEach(e => { if(e) delete e.soltarPagos; });   // 🔓 los intentos pagos de soltarse, de nuevo en cero (N39)
    lista.forEach(e => {
      if(e && e.agotada){ fin.add(e); return; }   // un estado con cargas ya gastado se va sin aviso
      if(e && e.seGasta && e.activo !== false && n(e.escudoMagicoActual ?? e.escudoMagico) <= 0){ fin.add(e); eventos.push({tipo: 'fin', nombre: e.nombre}); return; }   // Shield gastado (2026-10-11)
      if(!e || e.activo === false) return;
      // 🔥 (2026-11-23, cola: «nada que cambie» con una Quemadura puesta) lo que se lo saltea, dicho: así no parece que el estado no anda.
      if(e.recien){ delete e.recien; if(o && o.alEmpezar){ if(!e.permanente && n(e.turnos) > 0) eventos.push({tipo: 'recien', nombre: e.nombre, turnos: n(e.turnos), pego: n(e[c.hp]) < 0}); return; } }
      e.disparado = false;   // en la vuelta que viene se vuelve a disparar
      const hayStacks = e.stacks !== undefined && e.stacks !== null && e.stacks !== '';
      const stacks = Math.max(1, n(e.stacks) || 1);
      const ds = n(e[c.stacks]);
      if(ds){
        e.stacks = Math.max(0, stacks + ds);
        eventos.push({tipo: 'stacks', nombre: e.nombre, de: stacks, a: e.stacks});
        if(e.stacks === 0){ fin.add(e); eventos.push({tipo: 'fin', nombre: e.nombre}); }
      }else if(hayStacks && n(e.stacks) === 0 && !fin.has(e)){ fin.add(e); eventos.push({tipo: 'fin', nombre: e.nombre}); }
      if(!e.permanente){
        const antes = n(e.turnos);
        if(antes > 0){
          e.turnos = antes - 1;
          if(e.turnos === 0){ if(!fin.has(e)){ fin.add(e); eventos.push({tipo: 'vence', nombre: e.nombre, de: antes}); } }
          else eventos.push({tipo: 'turnos', nombre: e.nombre, de: antes, a: e.turnos});
        }else if(!fin.has(e)){ fin.add(e); eventos.push({tipo: 'fin', nombre: e.nombre}); }
      }
    });
    // 🦵 Tendón cortado (Tajo al tendón, 2026-11-07): dura lo que dura el Sangrado — si ya no le queda ninguno, se va con él.
    const sangraAun = lista.some(e => e && !fin.has(e) && e.activo !== false && (e.esSangrado || /^sangrado$/i.test(String(e.nombre || '').trim())));
    if(!sangraAun) lista.forEach(e => { if(e && e.tendonCortado && !fin.has(e)){ fin.add(e); eventos.push({tipo: 'fin', nombre: e.nombre}); } });
    return {quedan: lista.filter(e => !fin.has(e)), terminados: lista.filter(e => fin.has(e)), eventos};
  }
  // Lo que se va AL EMPEZAR el turno del afectado (`alEmpezarTurno`, ej. Titilando, 2026-10-06): lo sacan las funciones de inicio de turno antes
  // de disparar. → {quedan, eventos}. (Sin orden de turnos, el ⟳ lo cuenta como cualquier otro: dura hasta el próximo Mantenimiento.)
  function vencerAlEmpezar(estados){
    const lista = estados || [], fin = lista.filter(e => e && e.activo !== false && e.alEmpezarTurno);
    return {quedan: lista.filter(e => !fin.includes(e)), eventos: fin.map(e => ({tipo: 'fin', nombre: e.nombre}))};
  }
  /* Bolsillo de emergencia (cinturón, 2026-10-06, dueño): al bajar del 25 % de la vida (sin llegar a 0), se toma sola la poción de curación que más
     cura del cinturón, una vez por combate. `emergenciaCruza(antes, ahora, max)`: ¿cruzó el 25 % hacia abajo? `pocionEmergencia(cinturon)`: cuál. */
  const emergenciaCruza = (antes, ahora, max) => n(max) > 0 && n(ahora) > 0 && n(ahora) < n(max) * 0.25 && n(antes) >= n(max) * 0.25;
  const pocionEmergencia = cinturon => (cinturon || []).filter(i => i && n(i.curahp) > 0 && n(i.unidades) > 0).sort((a, b) => n(b.curahp) - n(a.curahp))[0] || null;
  // Titilando (2026-10-06): un estado listo para agregar a quien vuelve de estar caído. `presets` = la lista en la forma de esa herramienta
  // (estadosPresetFicha / estadosPresetCreep). Se agrega con agregarEstado (si ya lo tenía, se renueva).
  // (2026-10-08, dueño: Titilando = Invulnerable): el revivido queda Invulnerable hasta que empieza su próximo turno (y por ser invulnerable, titila).
  function estadoTitilando(presets){
    const pre = (presets || []).find(p => p && p.invulnerable && !p.soloSistema);
    return pre ? {id: 'tit' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), activo: true, ...structuredClone(pre), turnos: 1, permanente: false,
      alEmpezarTurno: true, titilando: true, detalle: 'Recién revivido: invulnerable (no recibe daño ni debuffs) hasta que empieza su próximo turno. En el mapa, titila.'} : null;
  }
  // 🔥 Llama de Fénix (dueño, 2026-10-20): ¿tiene la llama? Y revivir con ella: la saca y pone Titilando. → la lista nueva de estados, o null.
  const fenixActivo = estados => (estados || []).find(e => e && e.activo !== false && (e.fenix || /^llama de f[eé]nix/i.test(String(e.nombre || '').trim()))) || null;
  function revivirFenix(estados, presets){
    const e = fenixActivo(estados);
    if(!e) return null;
    const quedan = (estados || []).filter(x => x !== e), tit = estadoTitilando(presets);
    if(tit) quedan.push(tit);
    return quedan;
  }
  /* 😇 El Pacto (dueño, 2026-10-28: «cada personaje puede tener su religión o pacto espiritual, que lo protege de morir. Cuando alguien tiene un pacto y su
     hp llega a cero, revive de forma automática y queda titilando (invulnerable) hasta el inicio de su próximo turno. El pacto se gasta hasta que, de alguna
     forma narrativa, los jugadores logren contactar a alguna entidad espiritual que les vuelva a brindar un pacto»). Es `S.meta.pacto` (sí/no) y el resumen
     lo publica. Revive con un cuarto del máximo, mínimo 1 (P229 ✅). */
  const PACTO_VIDA_PCT = 25;
  const pactoVida = hpMax => Math.max(1, Math.floor(n(hpMax) * PACTO_VIDA_PCT / 100));
  /* ☥ ¿Con qué volvés? (dueño, 2026-11-20): con más de una forma de volver (Pacto, Ankh en el cinturón, Llama de Fénix), quien maneja al personaje
     elige cuál usa; las otras no se gastan. `formas` = FichaAcciones.formasDeVolver / `resumen.volver`: [{id, hp, u}].
     volverOpciones(nombre, formas, porGM) → {texto, o} para Confirmar.elegir (→ el id elegido o null: sigue caído). volverTxt: la línea de la Mesa. */
  function volverOpciones(nombre, formas, porGM){
    const q = nombre || 'Tu personaje', hp = f => n(f.hp) > 0 ? ` (${String(n(f.hp))} HP)` : '';
    const V = porGM ? 'Vuelve' : 'Volvés', vida = porGM ? 'la vida' : 'tu vida', tiene = porGM ? 'tiene' : 'tenés', te = porGM ? '' : 'te ';
    const D = {
      llama: f => ({texto: '🔥 La Llama de Fénix', detalle: `${V} con toda ${vida}${hp(f)} y todo el SP, Titilando. La llama se consume.`}),
      pacto: f => ({texto: '😇 El Pacto', detalle: `${V} con un cuarto de ${vida}${hp(f)}, Titilando. El Pacto se gasta hasta que la historia ${te}dé otro.`}),
      ankh: f => ({texto: '☥ Ankh de Reencarnación', detalle: `${V} con un cuarto de ${vida}${hp(f)}, Titilando. Se gasta uno del cinturón${n(f.u) > 0 ? ` (${tiene} ${String(n(f.u))})` : ''}.`}),
    };
    return {texto: porGM ? `${q} quedó en 0 de vida y tiene más de una forma de volver. Se usa solo la que elijas: las otras le quedan guardadas.\n\nMientras nadie elija, sigue en el piso.`
        : `${q} quedó en 0 de vida y tenés más de una forma de volver. Se usa solo la que elijas: las otras te quedan guardadas.\n\nMientras no elijas, seguís en el piso.`,
      o: {titulo: porGM ? `¿Con qué vuelve ${q}?` : '¿Con qué volvés?', icono: '☥', no: porGM ? 'Todavía no (sigue caído)' : 'Todavía no (sigo caído)',
        opciones: (formas || []).filter(f => f && D[f.id]).map(f => ({valor: f.id, ...D[f.id](f)}))}};
  }
  const VOLVER_ICONO = {'El Pacto': '😇', 'Llama de Fénix': '🔥'};
  const volverIcono = salvado => VOLVER_ICONO[salvado] || '☥';
  // `elegido`: lo eligió (había más de una forma); si no, se activó solo. `porGM`: lo eligió el GM por él.
  function volverTxt(nombre, salvado, o){
    o = o || {};
    const q = nombre || 'Tu personaje', como = o.elegido ? (o.porGM ? ' (lo eligió el GM)' : ' (lo eligió)') : '';
    return salvado === 'El Pacto' ? `😇 ${q} zafó de morir: lo salvó el pacto${como} (vuelve Titilando)`
      : salvado === 'Llama de Fénix' ? `🔥 ${q}: ¡la Llama de Fénix lo levanta con toda la vida, Titilando!${como}`
      : o.elegido ? `☥ ${q}: ¡usa su ${salvado} y revive!${como}` : `☥ ${q}: ¡${salvado} se activó solo y revive!`;
  }
  const volverPendienteTxt = nombre => `💔 ${nombre || 'Tu personaje'} quedó en 0 de vida: está en el piso y tiene más de una forma de volver — elige con cuál (☥ en su token; el GM puede elegir por él)`;
  /* ☥ AL VOLVER DE LA MUERTE SE VAN LOS ESTADOS (dueño, 2026-11-20: «cuando un personaje muere y resucita, de cualquier forma, ya sea resurrección
     automática con un Pacto, con un Ankh, con la poción de Fénix, o que lo resuciten con un Revive. Al resucitar se le borran todos los estados alterados,
     los temporales, circunstanciales, los de alguna habilidad o alguna poción o algún pergamino. Tanto los buenos como los malos»).
     ▶ EL PUNTO COMÚN de toda vuelta a la vida es `volverLimpio(quien, campo, forma)`: lo llaman TODAS las formas de volver, de personajes, invocaciones y
     creeps (FichaAcciones.volverCon / aplicarRevivirConAnkh / revisarMuerte; el golpe del mapa, danioPj y danioCreep; el ✚ del token y el Revive; el
     Mantenimiento de un creep; GM Tools). Saca los estados y anota la vuelta ({forma, sacados}) para que la pantalla la cuente con `vueltaTomar(quien)`
     (en el mapa: `resurreccionAnunciar`, vtt-hexgrid/js/123-al-volver.js — ahí se enganchan las animaciones de resurrección).
     QUEDA (`quedaAlVolver`): lo que no está puesto (apagado), lo derivado (pasivas, sobrepeso, la Armadura rota de las piezas), lo del equipo puesto
     (`origenItem`, los anillos `anillo`, «Inmune a X» de un ítem), lo que pone la propia resurrección (Titilando), la Llama de Fénix que no se usó (el
     cartel «¿Con qué volvés?» promete que las otras formas quedan guardadas), y lo que no es un estado «de paso» sino un hecho o un rasgo: Vuela, la
     Armadura rota (es de la armadura), Desarmado (el arma sigue en el piso), la Bronca de un creep y los Toques de carga (la cuenta del combate).
     Todo lo demás se va, tenga turnos o no, sea bueno o malo. Lo dudoso: docs/preguntas-abiertas.md, P256. */
  const QUEDAN_AL_VOLVER = /^(bronca|toques de carga)$/i;
  function quedaAlVolver(e){
    if(!e || typeof e !== 'object') return true;
    if(e.activo === false) return true;
    if(e.derivado || e.origenItem || e.anillo) return true;
    if(e.titilando || e.fenix || /^llama de f[eé]nix/i.test(String(e.nombre || '').trim())) return true;
    if(e.volador || e.armaduraRota || e.desarmado) return true;
    if(e.planta || e.natural) return true;   // 🌱 lo que la criatura ES (la Planta del Summoner, 2026-12-06): no se va al invocarla, caer ni volver
    const nom = String(e.nombre || '').trim();
    return QUEDAN_AL_VOLVER.test(nom) || /^inmune a /i.test(nom);
  }
  // Pura: → {quedan, sacados: [{nombre, polaridad}]}. No toca la lista que recibe.
  function alVolver(estados){
    const lista = Array.isArray(estados) ? estados : [], quedan = [], sacados = [];
    lista.forEach(e => { if(quedaAlVolver(e)) quedan.push(e); else sacados.push({nombre: String(e.nombre || 'Estado').trim().slice(0, 60), polaridad: e.polaridad || 'otro'}); });
    return {quedan, sacados};
  }
  const VUELTAS = new WeakMap();   // quien (el personaje S, el creep, la invocación) → {forma, sacados}: la vuelta que todavía nadie contó
  // `forma`: 'llama' | 'pacto' | 'ankh' | 'revive' (el ✚ o el consumible Revive). Devuelve los que sacó. Se puede llamar dos veces en la misma vuelta
  // (volverCon y después revisarMuerte): la segunda no encuentra nada y conserva la forma de la primera.
  function volverLimpio(quien, campo, forma){
    if(!quien || typeof quien !== 'object') return [];
    const r = alVolver(quien[campo]);
    if(Array.isArray(quien[campo])) quien[campo] = r.quedan;
    if(r.sacados.length) vidaEstadosOlvidar(quien);   // ❤ la vida al volver es la que da la forma de volver: no se le resta lo de los estados que se van (P404)
    if(quien.caida) delete quien.caida;   // ☠ una invocación que vuelve: la próxima caída la vuelve a limpiar
    const ya = VUELTAS.get(quien);
    VUELTAS.set(quien, {forma: (ya && ya.forma) || forma || 'revive', sacados: [...((ya && ya.sacados) || []), ...r.sacados]});
    return r.sacados;
  }
  /* 💀 Al CAER (la vida a 0) también se van los estados (P257, dueño, 2026-11-21: «al momento de morir se le eliminan todos los estados alterados»;
     «un caído queda como estaba al caer»). Con el mismo criterio que al volver (`quedaAlVolver`: queda lo del equipo, lo derivado, la Llama de Fénix
     sin usar…), pero sin anotar una vuelta (no hay animación ni «volvió»). → los sacados [{nombre, polaridad}]. Lo llaman FichaAcciones.revisarMuerte
     (un personaje que queda inconsciente) y modificarCreep del mapa (un creep que pasa a 0). */
  const CAIDAS = new WeakMap();   // quien → los estados que se le fueron al caer y que todavía nadie contó (☠ 2026-11-28: caidaTomar)
  function caerLimpio(quien, campo){
    if(!quien || typeof quien !== 'object' || !Array.isArray(quien[campo])) return [];
    const r = alVolver(quien[campo]);
    quien[campo] = r.quedan;
    if(r.sacados.length){ CAIDAS.set(quien, [...(CAIDAS.get(quien) || []), ...r.sacados]); vidaEstadosOlvidar(quien); }
    return r.sacados;
  }
  /* ❤ La vida sigue a los estados que suben (o bajan) la vida máxima (2026-11-29, P386 la B; dueño: «cuando se va un estado que subía la vida
     máxima, la vida baja en la misma cantidad»; P404). Lo que un estado le suma al máximo (por Hp.Max, por Con…) también se lo suma a la vida al
     llegar, y se lo saca al irse, venga de donde venga (turnos, a mano, al caer, al volver): 50/50 → +10 → 60/60 → se va → 50/50; 55/60 → 45/50.
     Irse no lo deja en 0 ni menos por eso solo (queda en 1), y a un caído (vida 0 o menos) no se le toca nada. El equipo (lo que pone un ítem,
     `origenItem`, los anillos), las pasivas y lo derivado no cuentan: siguen como siempre. Cada uno anota cuánto de su máximo ya trae por los
     estados (el personaje `vidaEstados` en la parte de los estados; las invocaciones y los creeps `vidaEst` = {con, hp}); null = no se sabe
     (recién empieza a contar, o se le fueron los estados al caer): se anota sin tocar la vida. */
  const cuentaParaVida = e => !!e && typeof e === 'object' && e.activo !== false && !e.derivado && !e.origenItem && !e.anillo;
  // → la vida nueva: `delta` = cuánto cambió lo que los estados le suman al máximo.
  function vidaPorEstados(hp, delta){
    const h = Number(hp) || 0, d = Math.round(Number(delta) || 0);
    if(!d || h <= 0) return h;
    return d > 0 ? h + d : Math.max(1, h + d);
  }
  /* Para los que guardan su máximo (invocaciones y creeps): `dEst` lo que cambió por los estados (null = no se sabe: como antes), `dOtro` lo
     demás (equipo, Con base…: lleno sigue lleno y, si se pasa, se recorta, como siempre). → la vida nueva.
     ❤ (P448 la C, dueño, 2026-12-03) Con `o.equipo` (se puso o se sacó una pieza que da vida): como la Con de un personaje — al sacarla, si la vida
     queda por encima del máximo nuevo, se recorta; al ponerla, la vida no sube (lleno ya no sigue lleno). */
  function vidaTrasMax(hp, maxAntes, dEst, dOtro, o){
    let h = Number(hp) || 0;
    const ma = Number(maxAntes) || 0;
    const equipo = !!(o && o.equipo);
    if(dEst === null || dEst === undefined){
      const nuevo = Math.max(0, ma + (Number(dOtro) || 0));
      return h >= ma && !equipo ? nuevo : Math.min(h, nuevo);
    }
    h = vidaPorEstados(h, dEst);
    const medio = ma + Math.round(Number(dEst) || 0), nuevo = Math.max(0, medio + (Number(dOtro) || 0));
    if(!(Number(dOtro) || 0)) return h;
    return h >= medio && medio > 0 && !equipo ? nuevo : Math.min(h, nuevo);
  }
  function vidaEstadosOlvidar(quien){
    if(!quien || typeof quien !== 'object') return;
    if('vidaEstados' in quien) quien.vidaEstados = null;
    if('vidaEst' in quien) quien.vidaEst = null;
  }
  /* ☠ Lo que se le fue al caer y todavía nadie contó (y lo olvida) → [{nombre, polaridad}] o null. Como vueltaTomar: la pantalla que guardó el cambio
     lo cuenta una sola vez (en el mapa, caidaAnunciar de vtt-hexgrid/js/123-al-volver.js). */
  function caidaTomar(quien){
    if(!quien || typeof quien !== 'object') return null;
    const v = CAIDAS.get(quien) || null;
    if(v) CAIDAS.delete(quien);
    return v;
  }
  /* ☠ Una INVOCACIÓN que cae (2026-11-28, dueño: «que cuando mueran se le borren los estados alterados»): no tiene `muerto` como un personaje, así que
     la marca `caida` dice que ya se la limpió en esta caída (no se repite si la miran varias pantallas o varias veces). Con la vida en 0 y sin la marca:
     le saca los estados (caerLimpio) y la marca; de pie: le borra la marca. Idempotente: lo puede llamar cualquier camino que la guarde. → los sacados. */
  function caerInvLimpio(inv){
    if(!inv || typeof inv !== 'object') return [];
    if(!estaCaido(inv.hp, inv.hpMax)){ if(inv.caida) delete inv.caida; return []; }
    if(inv.caida) return [];
    inv.caida = true;
    return caerLimpio(inv, 'estados');
  }
  // Todas las invocaciones de un personaje → [{inv, sacados}] (solo las que perdieron algo ahora).
  function caidasInvocaciones(invs){
    return (Array.isArray(invs) ? invs : []).map(inv => ({inv, sacados: caerInvLimpio(inv)})).filter(x => x.sacados.length);
  }
  // ☠ El aviso a quien lo maneja (segunda persona), como vueltaAviso.
  function caidaAviso(sacados, inv){
    const n = (sacados || []).length;
    if(!n) return '';
    const q = inv ? 'A tu invocación se le' : 'Se te';
    return `${q} ${n === 1 ? 'fue 1 estado' : `fueron ${n} estados`} al caer, buenos y malos: ${vueltaNombres(sacados)}. Lo del equipo y las pasivas sigue como estaba${inv ? '' : ', y también lo que te sirve para volver (la Llama de Fénix, el Pacto, un Ankh)'}.`;
  }
  /* 💀 El mismo corte para cualquier camino que cambie la vida de un creep (2026-11-23, P270: «si un creep cae desde GM Tools… no debería ser así»): si
     antes tenía vida (hpAntes > 0) y ahora está caído (estaCaido, con su vida máxima), le saca los estados con caerLimpio → los sacados; si no, [].
     Lo usan modificarCreep del mapa (vtt-hexgrid/js/09) y GM Tools (gmCaidasRevisar, gm-toolset/js/11), que mira cada creep contra la vida que le vio. */
  function caerSiCayo(quien, campo, hpAntes){
    if(!quien || typeof quien !== 'object' || !(Number(hpAntes) > 0) || !estaCaido(quien.hp, quien.hpMax)) return [];
    return caerLimpio(quien, campo);
  }
  const caidaTxt = (nombre, sacados) => (sacados || []).length ? `💀 ${nombre || 'Alguien'} cayó: se le ${sacados.length === 1 ? 'fue 1 estado' : `fueron ${sacados.length} estados`} (${vueltaNombres(sacados)})` : '';
  // 💀 ¿Está caído? (la vida en 0, con vida máxima): no recarga ni regenera nada al empezar su turno ni al pasar de ronda (P257).
  const estaCaido = (hp, hpMax) => Number(hp) <= 0 && Number(hpMax) > 0;
  /* ☠ A un caído no lo afecta nada (P387 5, dueño, 2026-11-28: «a un caído no lo afectan las áreas, las zonas, nada»). El criterio ÚNICO que usa el mapa
     (`tokenFueraDeCombate`, vtt-hexgrid/js/98) para dejarlo afuera de las ondas, conos, líneas, áreas, el Meteoro, la Tormenta, el Barrido / Remolino, el
     Salto aplastante y cualquier golpe a varios; de las zonas y nubes (al entrar, al empezar el turno, en el Mantenimiento); de las trampas (no las
     dispara ni lo alcanzan) y de las auras (estandartes, tótems —el Silencio del Tótem de silencio—, lo que se da «a los aliados al lado»). No cambia lo
     que lo cura o lo revive. `x` = lo que se sabe de ese token: {hp, hpMax, muerto, dormida} (un personaje o una invocación, su resumen; un creep, su
     ficha privada —el GM— o lo público, que trae `muerto`). Sin vida máxima conocida no se lo da por caído (lo que todavía no se publicó). Al volver a la
     vida (P388) cuenta como uno más desde el próximo chequeo normal. */
  function fueraDeCombate(x){
    if(!x || typeof x !== 'object') return false;
    if(x.muerto === true) return true;
    if(x.dormida) return false;
    return x.hp !== undefined && x.hp !== null && x.hp !== '' && estaCaido(x.hp, x.hpMax);
  }
  // La vuelta pendiente de contar (y la olvida) → {forma, sacados} o null si no volvió.
  function vueltaTomar(quien){
    if(!quien || typeof quien !== 'object') return null;
    const v = VUELTAS.get(quien) || null;
    if(v) VUELTAS.delete(quien);
    return v;
  }
  // Los textos, en un solo lugar. «☥ X volvió: se le fueron 2 estados (Veneno, Bendecido)»; sin estados que sacar, ''.
  const VUELTA_ICONO = {llama: '🔥', pacto: '😇', ankh: '☥', revive: '✚'};
  const vueltaIcono = forma => VUELTA_ICONO[forma] || '☥';
  const vueltaNombres = sacados => (sacados || []).map(x => x.nombre).join(', ');
  function vueltaTxt(nombre, sacados){
    const n = (sacados || []).length;
    return n ? `☥ ${nombre || 'Tu personaje'} volvió: se le ${n === 1 ? 'fue 1 estado' : `fueron ${n} estados`} (${vueltaNombres(sacados)})` : '';
  }
  // El aviso a quien lo maneja (segunda persona).
  function vueltaAviso(sacados){
    const n = (sacados || []).length;
    return n ? `Al volver se te ${n === 1 ? 'fue 1 estado' : `fueron ${n} estados`}, buenos y malos: ${vueltaNombres(sacados)}. Lo de tu equipo y tus pasivas sigue como estaba.` : '';
  }
  /* 😇 Renovar el Pacto (dueño, 2026-11-19: «me gustaría que el jugador también pueda reactivar su pacto desde el mismo botón del mapa»): lo renueva la
     historia (lo marca el GM), pero las herramientas avisan en vez de prohibir. Los textos, en un solo lugar: la línea de la Mesa (quién lo renovó), el
     aviso al jugador y la pregunta de la ficha cuando el jugador lo cambia a mano. */
  const PACTO_AVISO = 'Una entidad espiritual te brindó un nuevo Pacto.';
  const PACTO_A_MANO = 'El Pacto lo renueva el GM cuando la historia lo da. ¿Lo cambiás igual?';
  const pactoRenovadoTxt = (nombre, porGM) => porGM ? `😇 El GM le renovó el Pacto a ${nombre || 'su personaje'}` : `😇 ${nombre || 'Su personaje'} renovó su Pacto`;
  // Quitarlo (dueño, 2026-11-19: «técnicamente también debería poderse quitar. Desde el mismo lugar no estaría mal»): la línea y el aviso al jugador.
  const pactoQuitadoTxt = (nombre, porGM) => porGM ? `😇 El GM le quitó el Pacto a ${nombre || 'su personaje'}` : `😇 ${nombre || 'Su personaje'} dejó su Pacto`;
  const pactoQuitadoAviso = porGM => `${porGM ? 'El GM te quitó el Pacto' : 'Ya no tenés el Pacto'}: si tu vida llega a 0, no revivís solo.`;
  // ¿Titila? Cualquier estado activo que da invulnerabilidad (dueño: «asociar la animación de titilar a la invulnerabilidad en general»).
  const titila = estados => (estados || []).some(e => e && e.activo !== false && (e.invulnerable || e.titilando || /^(invulnerable|titilando)$/i.test(String(e.nombre || '').trim())));
  /* P177 (dueño, 2026-10-08): los turnos de un estado bajan AL EMPEZAR el turno de quien lo tiene, antes de que pegue — así uno de N turnos dura
     N rondas completas desde que se aplica. Lo recién puesto lleva `recien` (agregarEstado): si se lo pusieron en su propio turno, el fin de ese
     turno se lo saca (terminarTurnoEstados) y su próximo inicio ya descuenta; si se lo pusieron fuera de su turno, su próximo inicio no descuenta
     (le toca el turno entero) y el siguiente sí. Al empezar: cuenta y después dispara lo que sigue (veneno, regeneración…). */
  function empezarTurnoEstados(estados, campos){
    // ❤ las Vidas extra guardadas aparte (de antes del 2026-11-03) se juntan en una — sobre la lista que llega (2026-11-04): los que se quedan con
    // ella cuando no terminó nada (creep, invocación, ficha) la tenían sumada en la primera y la otra seguía aparte → vida extra contada dos veces
    juntarVidaExtra(estados);
    const k = contarEstados(estados, campos, {alEmpezar: true});
    const d = dispararEstados(k.quedan, {...(campos || {}), todos: k.quedan});
    return {hp: d.hp, quedan: k.quedan, terminados: k.terminados, eventos: [...k.eventos, ...d.eventos]};
  }
  // `alTerminarTurno` (2026-10-12, Acelerado): lo que vale solo dentro del turno se va al terminarlo (se saca de la misma lista).
  /* ¿Un efecto activo? (dueño, 2026-10-24: «los turnos completos, para los buffs relevantes durante las acciones de la persona beneficiada: más daño, más
     probabilidad de golpe, los que tienen un rol activo; los defensivos está bien que resulten desde el momento en que son casteados» y «lo mismo a la
     inversa: los debuffs relevantes durante acciones activas —menos probabilidad de golpe, menos daño— también completos; los que afectan una variable o
     un efecto pasivo, como menos Defensa o menos Evasión, no»). Uno que cambia algo de su ataque (PdG, PdG.Esp, daño, Ef.Esp, crítico…), que suma a sus
     golpes (cargas, arma elemental), o que pesa en lo que hace (Pajaritos, Lisiado, Ceguera, Silencio, Confusión, Extenuado, Atormentado, Maldito); o
     marcado `turnosCompletos`. (Stun y Miedo tienen su propia regla.) */
  const STATS_ACTIVOS = new Set(['pdg', 'pdgmg', 'dmg', 'dmgesp', 'crit', 'critpot', 'pdgopor', 'pdgcontra', 'pdgdist', 'pdgt4', 'pdgt6', 'pdgt8', 'pdgt10', 'dmgt4', 'oport4', 'espaldat4', 'contrat6', 'pdgarco', 'critpotarco', 'pdgballesta', 'perforaballesta']);
  const MARCAS_ACTIVAS = ['mitadPdgEva', 'lisiado', 'ceguera', 'silencio', 'confusion', 'extenuante', 'tormenta', 'sangraSp'];
  const efectoActivo = e => !!e && !e.stun && !e.alEmpezarTurno && (!!e.turnosCompletos || !!e.golpe || MARCAS_ACTIVAS.some(k => !!e[k])
    || (Array.isArray(e.mods) && e.mods.some(m => m && STATS_ACTIVOS.has(m.stat) && n(m.val) !== 0)));
  function terminarTurnoEstados(estados){
    const terminados = [];
    if(Array.isArray(estados)) for(let i = estados.length - 1; i >= 0; i--) if(estados[i] && estados[i].alTerminarTurno){ terminados.unshift(estados[i]); estados.splice(i, 1); }
    // Turnos completos (2026-10-24, dueño, Ojo certero: «que el afectado inicie y termine N turnos completos con ese efecto»): el turno en que se lo
    // pusieron no cuenta nunca — tampoco si fue el propio —, así el próximo inicio no descuenta. Vale para los efectos activos (efectoActivo).
    (estados || []).forEach(e => { if(e && e.recien && !efectoActivo(e)) delete e.recien; });
    // 🙈 (2026-11-24) Lo que se va al terminar el turno se cuenta («Tropezado: se terminó»): antes se iba en silencio y el fin de turno no tenía nada que decir.
    return {hp: 0, quedan: estados || [], terminados, eventos: terminados.map(e => ({tipo: 'fin', nombre: e.nombre}))};
  }
  // El pase de turno de siempre (⟳ Mantenimiento, sin orden de turnos): dispara (lo que no se disparó al aplicarse) y cuenta.
  function pasarTurnoEstados(estados, campos){
    const d = dispararEstados(estados, campos), k = contarEstados(estados, campos);
    return {hp: d.hp, quedan: k.quedan, terminados: k.terminados, eventos: [...d.eventos, ...k.eventos]};
  }
  // Recién puesto (r = lo que devolvió agregarEstado): si es nuevo o se renovó, se dispara ya. → {hp, eventos}; la vida la aplica quien lo puso.
  // `campos.hpActual` (opcional): la vida de quien lo recibe; si está caído (0), una cura no entra (curaQueEntra).
  function dispararAlAplicar(r, estados, campos){
    if(!r || !r.ok || !r.estado || (r.que !== 'nuevo' && r.que !== 'renovado')) return {hp: 0, eventos: []};
    const d = dispararEstados([r.estado], {...(campos || {}), todos: estados});
    if(campos && campos.hpActual !== undefined && d.hp > 0 && n(campos.hpActual) <= 0) return {hp: 0, eventos: [...d.eventos, {tipo: 'caido', nombre: r.estado.nombre}]};
    /* 🌑🪱 (2026-11-03, dueño: «sigamos tu propuesta»): la cura del primer tick (una Regeneración recién puesta) pasa por el mismo control que todas:
       con Herida sombría no entra; con una Sanguijuela pegada se la lleva quien la lanzó (EstadosAplicar.curaRobadaEnviar, como los ticks de cada
       turno). `campos.quien`: el nombre del que la recibe (para el aviso); `campos.enviarRobo === false`: no la manda (las pruebas). */
    if(d.hp > 0){
      const sinHp = evs => evs.filter(ev => !(ev && ev.tipo === 'hp' && n(ev.hp) > 0));
      if(sequia(estados)){ const hpA = campos && campos.hpActual !== undefined ? n(campos.hpActual) : d.hp, q = -Math.min(d.hp, Math.max(0, hpA));   // 🏜 la Sequía la da vuelta (2026-12-09)
        return {hp: q, eventos: [...sinHp(d.eventos), {tipo: 'sequia', nombre: r.estado.nombre, hp: q}]}; }
      if(sinCura(estados)) return {hp: 0, eventos: [...sinHp(d.eventos), {tipo: 'sincura', nombre: r.estado.nombre, hp: d.hp}]};
      const robo = curaRobada(campos && campos.hpActual !== undefined ? campos.hpActual : 1, d.hp, estados);
      if(robo){
        const quien = String((campos && campos.quien) || '').trim();
        const enviar = !(campos && campos.enviarRobo === false) && typeof EstadosAplicar !== 'undefined' && EstadosAplicar.curaRobadaEnviar;
        const txt = enviar ? EstadosAplicar.curaRobadaEnviar(robo, quien) : curaRobadaTxt(robo, quien);
        if(enviar && typeof toast === 'function') try{ toast(txt); }catch(e){}
        return {hp: 0, robo, eventos: [...sinHp(d.eventos), {tipo: 'robada', nombre: r.estado.nombre, hp: d.hp, txt}]};
      }
    }
    return d;
  }
  /* Una cura no levanta a un caído (dueño, 2026-10-06: «una poción de cura normal no revive a alguien inconsciente; tiene que ser un efecto
     que diga revivir»): con la vida en 0, lo que sume vida no entra (el daño sí, aunque ya no baja de 0). Para levantarlo: ✚ Revivir, un Ankh,
     un efecto que reviva (y ahí queda Titilando). → lo que entra de `delta`. Igual para personajes, invocaciones y creeps. */
  // 🔋 Transferir SP (Support, 2026-12-13): cuánto pasa de lo que salió en la tirada — no más de lo que tiene quien da ni de lo que le falta a quien recibe.
  const transferirSpCantidad = (sale, spDa, spRecibe, maxRecibe) => Math.max(0, Math.min(Math.round(n(sale)), Math.round(n(spDa)), Math.round(n(maxRecibe) - n(spRecibe))));
  const curaQueEntra = (hpActual, delta, estados) => (n(delta) > 0 && n(hpActual) > 0 && sequia(estados) ? -Math.min(n(delta), n(hpActual))   // 🏜 la Sequía la da vuelta (2026-12-09)
    : n(delta) > 0 && (n(hpActual) <= 0 || sinCura(estados) || sanguijuelaDe(estados)) ? 0 : n(delta));
  const sequiaTxt = q => `🏜 Sequía: la cura le sacó ${Math.abs(Math.round(n(q)))} de vida en lugar de dársela`;
  // 🪱 con Sanguijuela tampoco le entra: se la lleva el lanzador (curaRobada)
  /* 🌑 No se puede curar (2026-10-26, la identidad de lo siniestro y la Sanguijuela): con un estado `sinCura` (Herida sombría, Sanguijuela) no le entra
     ninguna cura — pociones, habilidades, Regeneración, la de cada turno. `estados` puede ser el resumen público (se reconoce también por el nombre). */
  /* 🪱 La Sanguijuela (dueño, 2026-11-03: «no es que no se puede curar. Toda curación a alguien con una sanguijuela le va al debuffer. Y si tiene full
     vida, le va como vida extra»): ya no es `sinCura` (las copias viejas lo traen marcado: igual se la reconoce por el nombre y no bloquea). Con una
     pegada, la cura que le entraría al portador (poción, cura de un aliado, Regeneración, la del turno, un drenaje) no le entra a él: se la lleva quien
     la lanzó (`chupaDe` = «creep:<id>» o «pj:<fichaId>» —«pj:<fichaId>~<invId>» si es una invocación—, `chupaUid`, `chupaNombre`). Le llega por la cola
     de estados (EstadosAplicar.encolarCuraRobada → «Cura robada»): hasta su máximo como cura, el resto como Vida extra (`repartoCuraRobada`).
     Si el lanzador está caído, la cura se pierde (preguntas-abiertas P-sanguijuela). La Herida sombría sigue bloqueando: con las dos, no hay cura que robar. */
  const esSanguijuela = e => !!e && e.activo !== false && (!!e.robaCura || /^sanguijuela$/i.test(String(e.nombre || '').trim()));
  const sanguijuelaDe = estados => (estados || []).find(esSanguijuela) || null;
  const sinCura = estados => (estados || []).some(e => !!e && e.activo !== false && !esSanguijuela(e) && (!!e.sinCura || /^herida sombr[ií]a$/i.test(String(e.nombre || '').trim())));
  const SIN_CURA_TXT = 'tiene una Herida sombría: no se cura';
  // La cura que se lleva la Sanguijuela: → {estado, monto} (o null si no hay nada que robar: sin Sanguijuela, caído, con Herida sombría o sin cura).
  function curaRobada(hpActual, delta, estados){
    if(!(n(delta) > 0) || n(hpActual) <= 0 || sinCura(estados)) return null;
    const e = sanguijuelaDe(estados);
    return e ? {estado: e, monto: Math.round(n(delta))} : null;
  }
  // Al lanzador: hasta su máximo como cura, lo que sobra (o todo, si está lleno) como Vida extra. Caído: se pierde.
  function repartoCuraRobada(hp, hpMax, monto){
    const m = Math.max(0, Math.round(n(monto)));
    if(n(hp) <= 0) return {cura: 0, extra: 0, perdida: m};
    const cura = n(hpMax) > 0 ? Math.min(m, Math.max(0, n(hpMax) - n(hp))) : m;
    return {cura, extra: m - cura, perdida: 0};
  }
  const curaRobadaTxt = (r, quien) => `🪱 la cura (+${fmtN(r.monto)}) se la lleva la Sanguijuela${String((r.estado && r.estado.chupaNombre) || '').trim() ? ' de ' + String(r.estado.chupaNombre).trim() : ''}${quien ? `: ${quien} no se cura` : ''}`;
  /* 🪱 De dónde venía la cura que se llevó, en el reporte del inicio del turno (N25, 2026-12-24): saca de `rep` los renglones «Regeneración: +N HP»
     (esa vida no le entró) y devuelve los nombres, en un solo lugar para personajes, invocaciones y creeps. */
  function curaRobadaFuentes(rep){
    const re = /^(.+?)(?: \([^)]*\))?: \+[\d.,]+ HP/, nombres = [...new Set((rep || []).map(l => (String(l).match(re) || [])[1]).filter(Boolean))];
    for(let i = (rep || []).length - 1; i >= 0; i--) if(re.test(String(rep[i]))) rep.splice(i, 1);
    return nombres;
  }
  // El cartel de los dos involucrados (js/119 del mapa): lo que lee quien la lanzó, quien la tiene o quien maneja a los dos (el GM). null: no es parte.
  function sanguijuelaRoboTxt(o){
    const que = String(o.que || '').trim(), q = que || 'cura';
    if(o.soyVictima && !o.soyLanzador) return {titulo: `Tu ${q} se la llevó ${o.lanzador}`, texto: `Por la Sanguijuela que tiene pegada ${o.victima}: ${o.monto} de vida para ${o.lanzador}. Mientras la tenga, toda cura que reciba se la lleva.`};
    if(o.soyLanzador && !o.soyVictima) return {titulo: `Te llevaste la ${q} de ${o.victima}`, texto: `Por tu Sanguijuela: ${o.monto} de vida para ${o.lanzador}.`};
    if(o.soyLanzador && o.soyVictima) return {titulo: `La ${q} de ${o.victima} se la llevó ${o.lanzador}`, texto: `Por la Sanguijuela: ${o.monto} de vida para ${o.lanzador}.`};
    return null;
  }
  const curaRobadaInicioTxt = (r, fuentes) => { const de = String((r.estado && r.estado.chupaNombre) || '').trim() || 'quien se la puso', q = fuentes && fuentes.length ? `Su ${fuentes.join(' y su ')}` : 'La cura de este turno';
    return `🪱 ${q} (+${fmtN(r.monto)}) no le entró: se la llevó ${de} con su Sanguijuela`; };
  // 🪱 La cura que se pierde (dueño, 2026-11-03: «al jugador le tiene que decir que la cura se pierde»): quien puso la Sanguijuela está caído o ya no
  // está en el mapa. `motivo`: 'caido' | 'fuera'.
  const curaPerdidaTxt = (r, motivo) => `🪱 La cura (+${fmtN(r.monto)}) se pierde: quien te puso la Sanguijuela${String((r.estado && r.estado.chupaNombre) || '').trim() ? ' (' + String(r.estado.chupaNombre).trim() + ')' : ''} ${motivo === 'fuera' ? 'ya no está en el mapa' : 'está caído'}`;
  const CAIDO_TXT = 'está caído: una cura no lo levanta (hace falta revivirlo)';
  /* ☥ La vida subida a mano a un caído (P256 (i), dueño, 2026-11-22: «el personaje está caído, ¿querés resucitarlo con esa cantidad de vida? Sí / No»):
     el cartel (mapa, js/10). Sí = vuelve con esa vida (como ✚ Revivir); No = no se le sube y sigue caído. */
  // `o.titila === false` (una invocación: revivirToken no la deja Titilando, js/98): el cartel no lo promete (cola de pruebas, 2026-11-23).
  const resucitarAManoTxt = (nombre, val, o) => `${nombre || 'El personaje'} está caído. ¿Querés resucitarlo con ${Math.round(Number(val) || 0)} de vida?\n\nSí: vuelve con esa vida (cuenta como revivirlo: se le van los estados${o && o.titila === false ? '' : ' y queda Titilando hasta su próximo turno'}). No: no se le sube la vida y sigue caído.`;
  // El reporte en texto llano (Mesa del personaje, 📜 Historial del GM), un renglón por cosa que pasó.
  const fmtN = x => Number.isInteger(x) ? String(x) : String(Math.round(x * 100) / 100);
  function reporteTurno(eventos){
    return (eventos || []).map(ev => {
      if(ev.tipo === 'escudo') return `${ev.nombre}: vida extra ${fmtN(ev.de)} → ${fmtN(ev.a)}`;
      if(ev.tipo === 'inmune') return `${ev.nombre}: no le hizo efecto (inmunidad)`;
      if(ev.tipo === 'multfuego') return `${ev.nombre}: ${ev.mult > 1 ? 'débil' : 'resistente'} al fuego, de ${fmtN(ev.de)} a ${fmtN(ev.a)}`;
      if(ev.tipo === 'resfuego') return `${ev.nombre}: Res. fuego ${fmtN(ev.res)} le saca ${fmtN(ev.de - ev.a)} (de ${fmtN(ev.de)} a ${fmtN(ev.a)})`;
      if(ev.tipo === 'hp') return `${ev.nombre}: ${ev.hp > 0 ? '+' : '−'}${fmtN(Math.abs(ev.hp))} HP${ev.dado ? ` (${ev.dado}: ${(ev.rolls || []).join('+')})` : ''}${ev.stacks > 1 ? ` (${fmtN(ev.stacks)} stacks)` : ''}`;
      if(ev.tipo === 'stacks') return `${ev.nombre}: stacks ${fmtN(ev.de)} → ${fmtN(ev.a)}`;
      if(ev.tipo === 'turnos') return `${ev.nombre}: ${fmtN(ev.de)} → ${fmtN(ev.a)} turno${ev.a === 1 ? '' : 's'}`;
      if(ev.tipo === 'vence') return `${ev.nombre}: ${fmtN(ev.de)} → 0 turnos, se terminó`;
      if(ev.tipo === 'recien') return `${ev.nombre}: le llegó fuera de su turno, así que este turno no le cuenta${ev.pego ? ' ni le pega (ya pegó al llegar)' : ''} — sigue con ${fmtN(ev.turnos)} turno${ev.turnos === 1 ? '' : 's'}`;
      if(ev.tipo === 'fin') return `${ev.nombre}: se terminó`;
      if(ev.tipo === 'caido') return `${ev.nombre}: no cura a un caído`;
      if(ev.tipo === 'sincura') return `${ev.nombre}: ${SIN_CURA_TXT}`;
      if(ev.tipo === 'sequia') return `${ev.nombre}: ${sequiaTxt(ev.hp)}`;
      if(ev.tipo === 'robada') return `${ev.nombre}: ${ev.txt || 'la cura se la lleva la Sanguijuela'}`;
      return '';
    }).filter(Boolean);
  }

  /* ---------- Máximo de No2 con los estados (tanda 3, 2026-09-30) ----------
     `natural` = Agilidad efectiva + bonos a Nitros (cada herramienta lo arma con lo suyo). Cansado lo deja en 2/3 del natural
     (para abajo); Hypeado suma un tercio del natural (para arriba); "Forzar Nitros máx." (Stun = 0, estados propios) y
     Exhausto (un tercio del natural, para abajo) son TOPES: gana el más bajo y nunca suben el máximo (dueño, 2026-09-30: hasta
     entonces el personaje lo tomaba como "fijar", y un forzado más alto que su máximo se lo subía). Mínimo 0. Antes había
     tres copias (ficha, invocaciones, creeps). */
  function nitrosMax(natural, estados){
    if(!Number.isFinite(Number(natural))) return natural;   // la ficha usa NaN para "no se puede calcular"
    const act = activos(estados), nat = n(natural);
    let v = nat;
    if(act.some(e => e.cansado)) v = Math.floor(nat * 2 / 3);
    if(act.some(e => e.hypeado)) v += Math.ceil(nat / 3);
    const topes = act.filter(e => e.forzarNitros !== '' && e.forzarNitros !== null && e.forzarNitros !== undefined).map(e => n(e.forzarNitros));
    if(act.some(e => e.exhausto)) topes.push(Math.floor(nat / 3));
    if(topes.length) v = Math.min(v, ...topes);
    return Math.max(0, v);
  }

  /* ---------- Costo de atacar (tanda 3, 2026-09-30) ----------
     El primer ataque del turno con un arma cuesta Tipo ÷ 2 (para arriba) en No2; los siguientes, el Tipo completo. El ataque
     de oportunidad y el contraataque cuestan siempre lo de un primer ataque y no suman al conteo. Antes estaba en la ficha, las
     invocaciones, los creeps y el asistente de ítems, cada uno con su copia. */
  function costoPrimerAtaque(tipo){ return Math.ceil(n(tipo) / 2); }
  /* Ataque de oportunidad y contraataque (regla universal, dueño 2026-10-03): cuestan lo de un primer ataque (costoPrimerAtaque), no cuentan
     como ataque del turno y suman su PdG especial — «PdG en oportunidad» / «PdG en contraataque» — venga de donde venga (arma, equipo,
     pasivas, estados), igual para personajes, creeps e invocaciones. `statAtaqueEspecial(tipo)` → el stat ('' si es un ataque normal). */
  /* Bonos de regla (dueño, 2026-10-20: «crítico potente y frecuente no son stats secundarios, son bonos que modifican la regla general»):
     no salen de ningún atributo (arrancan en 0) y no se muestran como stats secundarios; solo suman lo que den ítems, pasivas y estados. */
  const SOLO_BONO = ['crit', 'critpot', 'pdgopor', 'pdgcontra'];
  // El texto corto de los que no están en 0: «Bonos al crítico: frecuente +1 · potente +2 · PdG en oportunidad +1». '' si están todos en 0.
  function soloBonoTxt(valorDe){
    const v = id => Math.round(n(valorDe(id))), sg = x => (x > 0 ? '+' : '') + x;
    const crit = [['crit', 'frecuente'], ['critpot', 'potente']].filter(([id]) => v(id)).map(([id, t]) => `${t} ${sg(v(id))}`);
    const pdg = [['pdgopor', 'en oportunidad'], ['pdgcontra', 'en contraataque']].filter(([id]) => v(id)).map(([id, t]) => `PdG ${t} ${sg(v(id))}`);
    return [...(crit.length ? [`Bonos al crítico: ${crit.join(' · ')}`] : []), ...pdg].join(' · ');
  }
  const ATAQUE_ESPECIAL = {oportunidad: {stat: 'pdgopor', nombre: 'Ataque de oportunidad'}, contra: {stat: 'pdgcontra', nombre: 'Contraataque'}};
  const statAtaqueEspecial = tipo => (ATAQUE_ESPECIAL[tipo] || {}).stat || '';
  /* Evasión contra oportunidad / contra contraataque (dueño, 2026-10-04, mecánicas de las piernas): suman a la Evasión del defensor solo
     contra ese tipo de ataque (no al Parry). Peso de diseño: Evasión +1 ≈ contra oportunidad +2 ≈ contra contraataque +3.
     `statEvaEspecial(tipo)` → el stat ('' si es un ataque normal). */
  const EVA_ESPECIAL = {oportunidad: {stat: 'evaopor', nombre: 'contra oportunidad'}, contra: {stat: 'evacontra', nombre: 'contra contraataque'}};
  const statEvaEspecial = tipo => (EVA_ESPECIAL[tipo] || {}).stat || '';
  /* Lo que se suma a la Evasión del defensor en un duelo (2026-10-04): la Evasión contra oportunidad / contraataque según el ataque, y Pasos de
     baile si ya se movió en el turno (lo sabe el mapa: window.mapaSeMovio(tokenId); fuera del mapa no cuenta). `valorDe(statId)` → el valor de
     ese stat en quien se defiende. → {val, txt} («+2 contra oportunidad · +1 Pasos de baile»). */
  function evaExtraDuelo(d, valorDe){
    const partes = [];
    let val = 0;
    const tipo = d && d.ataque && d.ataque.tipo, st = statEvaEspecial(tipo);
    const fmtN = v => `${v > 0 ? '+' : '−'}${Math.abs(v)}`;
    if(st){ const v = n(valorDe(st)); if(v){ val += v; partes.push(`${fmtN(v)} ${EVA_ESPECIAL[tipo].nombre}`); } }
    if(contraDisparo(d)){ const v = n(valorDe('evadisparo')); if(v){ val += v; partes.push(`${fmtN(v)} contra disparos`); } }   // (2026-10-16: lo que vuela, −1)
    const tokenId = d && d.defensor && d.defensor.tokenId;
    const movio = !!tokenId && typeof window !== 'undefined' && typeof window.mapaSeMovio === 'function' && window.mapaSeMovio(tokenId);
    if(movio){ const v = n(valorDe('pasosbaile')); if(v){ val += v; partes.push(`${fmtN(v)} Pasos de baile`); } }
    // Paso fantasma (anillo; dueño, 2026-10-19; una vez por ronda desde el 2026-11-09): si se movió 3 casilleros o más seguidos, su PRÓXIMA Evasión
    // suma; se activa una vez de su turno a su turno siguiente y se vence al empezar su turno. Lo sabe el mapa (window.mapaPasoFantasma, js/07); se
    // gasta al tirar esa Evasión (gastarPasoFantasma, desde el `defender` de cada duelo).
    // Es un valor FIJO que se suma después del dado (dueño, 2026-10-19: «que el +3 sea un valor fijo que se sume»): va en `fijo`, no en `val`.
    let fantasma = false, fijo = 0;
    const cargado = !!tokenId && typeof window !== 'undefined' && typeof window.mapaPasoFantasma === 'function' && window.mapaPasoFantasma(tokenId);
    if(cargado){ const v = n(valorDe('pasofantasma')); if(v){ fijo += v; partes.push(`${fmtN(v)} Paso fantasma`); fantasma = true; } }
    return {val, txt: partes.join(' · '), ...(fijo ? {fijo} : {}), ...(fantasma ? {fantasma: true} : {})};
  }
  // La fórmula de la Evasión con lo fijo del duelo (el Paso fantasma) a la vista: «1d6» → «1d6+3».
  const conFijo = (formula, ee) => ee && n(ee.fijo) ? `${formula}${n(ee.fijo) > 0 ? '+' : ''}${n(ee.fijo)}` : formula;
  // 👻 Solo el Paso fantasma, para la Evasión contra una habilidad dirigida (un hechizo o una varita que se esquiva con Evasión; dueño, 2026-11-09: «+3 a
  // la evasión para su siguiente tirada» — cualquier tirada de Evasión, no solo contra un arma; probado en el mapa, cola de pruebas 22/23).
  // Lo demás de evaExtraDuelo (oportunidad, contraataque, Pasos de baile…) queda como estaba. → {fijo, txt, fantasma} o {}.
  function fantasmaEvaHab(d, valorDe){
    const ee = evaExtraDuelo(d, valorDe);
    return ee.fantasma ? {fijo: n(ee.fijo), txt: `${n(ee.fijo) > 0 ? '+' : '−'}${Math.abs(n(ee.fijo))} Paso fantasma`, fantasma: true} : {};
  }
  // Se tiró la Evasión que llevaba el Paso fantasma: se gasta (hasta volver a moverse 3 casilleros).
  function gastarPasoFantasma(d, ee){
    const tokenId = d && d.defensor && d.defensor.tokenId;
    if(ee && ee.fantasma && tokenId && typeof window !== 'undefined' && typeof window.mapaPasoFantasmaGastar === 'function') window.mapaPasoFantasmaGastar(tokenId);
  }
  /* Las mecánicas «con chance» de las piezas (dueño, 2026-10-04): Retirada limpia, Inamovible, Recuperarse rápido, Reflejos de mangosta. El stat
     va en %, tope 100 (100 = siempre, sin tirar). El dado (dueño, 2026-10-06): 10 % d10, 13 % d8, 17 % d6, 20 % 2 en d10, 25 % d4, 33 % 2 en d6,
     50 % moneda (d2) — en general, el dado que da justo ese porcentaje y, si ninguno, el más cercano (a igual, el más chico). `chanceDado(pct)` →
     {caras, exitos} o null (siempre / nunca); `chanceTexto(pct)` → «33 % (5–6 en d6)», «50 % (4–6 en d6)» o «siempre». (`retirada*`: los
     mismos, con el nombre con el que nacieron.) */
  const chancePct = v => Math.max(0, Math.min(100, Math.round(n(v))));
  const CHANCE_CARAS = [6, 4, 8, 10, 20];   // sin d2 (2026-11-12, dueño: «las tiradas de par o impar podemos hacerla con un dado de 6 u 8»): la moneda 3D de la librería mostraba la cara equivocada; 50 % = 4–6 en d6
  function chanceDado(v){
    const pct = chancePct(v);
    if(pct <= 0 || pct >= 100) return null;
    let mejor = null;
    CHANCE_CARAS.forEach(caras => {
      const exitos = Math.min(caras - 1, Math.max(1, Math.round(pct * caras / 100))), err = Math.abs(exitos * 100 / caras - pct);
      if(!mejor || err < mejor.err - 0.6) mejor = {caras, exitos, err};
    });
    return {caras: mejor.caras, exitos: mejor.exitos};
  }
  /* 🎒 Saque rápido (dueño, 2026-11-11: «la chance se debe tirar sola, y si es exitosa, se debe comunicar con una notificación; si falla, sólo en la
     crónica y en el log de la mesa»): el aviso a quien sacó el consumible (al jugador; un creep, al GM). El fallo no avisa: queda en la Mesa y la
     Crónica con el texto de la tirada («no salió»). */
  function saqueRapidoAviso(item){
    return {icono: '🎒', titulo: 'Saque rápido', texto: `Sacaste ${item || 'el consumible'} del cinturón sin gastar No2.`};
  }
  /* ✋ Consumible propio, a mano (2026-11-22, dueño: «que +ítem te deje crear ítems consumibles, pero sin automatización… que los efectos de los
     consumibles custom se resuelvan a mano»): lo arma el asistente de ítems (comun/asistente-item.js) con `consumoAMano: true`; se consume como
     cualquier otro (No2, una unidad menos, en 0 desaparece) y no toca vida ni estados: la Mesa muestra qué hace para que lo resuelva la mesa.
     consumoAMano(it) → ¿es uno de esos?; consumoAManoQueHace(it) → su descripción, sin la nota ✋; consumoAManoDetalle(texto) → el Detalle con la
     nota al final (una sola vez); consumoAManoMesa(it) → lo que se suma a la línea de la Mesa al consumirlo. */
  const CONSUMO_A_MANO = '✋ A mano: el efecto lo resuelve la mesa.';
  const consumoAMano = it => !!(it && it.consumoAMano && (it.consumible || it.tipoItem === 'consumibles'));
  const consumoAManoQueHace = it => String((it && it.detalle) || '').split(CONSUMO_A_MANO).join('').trim();
  const consumoAManoDetalle = texto => { const t = String(texto || '').split(CONSUMO_A_MANO).join('').trim(); return t ? `${t} ${CONSUMO_A_MANO}` : CONSUMO_A_MANO; };
  // 🚫 Un consumible propio a mano es de la partida: no va al catálogo compartido (dueño, 2026-11-24, P317). Lo usan los ⬆ Subir al catálogo.
  const CONSUMO_A_MANO_NO_SUBE = 'Los consumibles a mano son de la partida: no van al catálogo';
  const noVaAlCatalogo = it => !!(it && it.consumoAMano);
  /* 🎲 Una tirada opcional al consumirlo (2026-11-24, dueño, P284 (2): «no estaría mal agregarle como opción tirar un dado»): la fórmula va en
     `tiradaExtra` (el mismo campo que ya tiran todos los caminos de Consumir: la ficha, tirarExtraDeItem; el mapa, FichaAcciones.tiradasDeItem), así
     que se tira sola, con los dados de siempre, firmada por quien lo consume. consumoTiradaValida(f) → ¿es una fórmula de dados (al menos un dado)?
     (vacía = sí: no lleva tirada); consumoTirada(it) → la fórmula limpia o ''; consumoTiradaTxt(it) → «🎲 al consumirlo: 2d4+1» (el Ver).
     consumoAManoMesa(it, r) suma la tirada a la línea de la Mesa: con el resultado `r` (de tirarDados), «🎲 2d4+1 = 7». */
  const consumoTiradaLimpia = f => String(f || '').replace(/\s+/g, '');
  const consumoTiradaValida = f => { const x = consumoTiradaLimpia(f); if(!x) return true; const p = typeof parseDados === 'function' ? parseDados(x) : null; return !!(p && p.dados && p.dados.length); };
  const consumoTirada = it => { const x = consumoTiradaLimpia(it && it.tiradaExtra); return x && consumoTiradaValida(x) ? x : ''; };
  const consumoTiradaTxt = it => consumoTirada(it) ? `🎲 al consumirlo: ${consumoTirada(it)}` : '';
  const consumoAManoMesa = (it, r) => {
    const q = consumoAManoQueHace(it), f = consumoTirada(it);
    const tiro = f ? ` · 🎲 ${f}${r && Number.isFinite(Number(r.total)) ? ` = ${r.total}` : ''}` : '';
    return `${q ? `«${q}» · ` : ''}✋ a mano: lo resuelve la mesa${tiro}`;
  };
  function saqueRapidoToast(item){ const a = saqueRapidoAviso(item); return `${a.icono} ${a.titulo}: ${a.texto}`; }
  function chanceTexto(v){
    const pct = chancePct(v), d = chanceDado(pct);
    if(pct >= 100) return 'siempre';
    if(!d) return '';
    return `${pct} % (${d.exitos > 1 ? (d.caras - d.exitos + 1) + '–' : ''}${d.caras} en d${d.caras})`;
  }
  // 🎲 De dónde sale el número (2026-11-13, dueño, con la captura de Reflejos: «¿el valor de "5 o más" de dónde sale?»): el nombre con la pieza que da la
  // chance y su %, y con qué sale el dado. chanceEtiqueta('Reflejos de mangosta', 'Botas de zapador', 33) → «Reflejos de mangosta (Botas de zapador, 33 %)»;
  // chanceSale(33) → «sale con 5 o 6»; chanceSale(50) → «sale con 4, 5 o 6»; chanceSale(20) → «sale con 9 o 10» (d10).
  function chanceSale(v){
    const d = chanceDado(v);
    if(!d) return chancePct(v) >= 100 ? 'sale siempre' : '';
    const nums = []; for(let k = d.caras - d.exitos + 1; k <= d.caras; k++) nums.push(k);
    if(nums.length === 1) return `sale con ${nums[0]}`;
    if(nums.length <= 3) return `sale con ${nums.slice(0, -1).join(', ')} o ${nums[nums.length - 1]}`;
    return `sale con ${nums[0]} a ${nums[nums.length - 1]}`;
  }
  // ⚡ ¿El salto del rayo puede ir a este token? (2026-11-18, dueño: «el rayo no salta al propio caster ni siquiera salta a aliados, solo salta a
  // rivales»). tipos: 'creep' | 'pj' (las invocaciones cuentan como 'pj'). Con quien lo lanzó conocido: nunca a él y solo a los del bando contrario
  // al suyo. Sin lanzador (un rayo sin dueño), la regla vieja: al mismo bando que el primer golpeado. El agua (un charco) va aparte, en el mapa.
  /* ❤ La Vida extra se muestra como vida (dueño, 2026-11-18: «la vida extra es como si tuvieras un valor de vida por encima de tu máximo… tiene que decir
     que entró 4 de daño, tu vida pasó de X a Y, y el resultado final Y/(tu máximo real); como quedó hoy Bizzante debería mostrar 100/35»).
     vidaConExtra(35, 65, 35) → «100/35»; sin máximo, solo el número. La regla no cambia: la Vida extra se gasta primero (resolverGolpe). */
  function vidaConExtra(hp, extra, max){
    const n = v => String(Math.round(Number(v) || 0));
    const total = Math.max(0, (Number(hp) || 0) + Math.max(0, Number(extra) || 0));
    return Number(max) > 0 ? `${n(total)}/${n(max)}` : n(total);
  }
  // ❤ La Vida extra que tiene encima, sumada de sus estados (2026-11-18: la ficha, GM Tools y los Tableros muestran vida + Vida extra / máximo):
  // los de la ficha y los creeps (`excedenteVida`, con `escudoMagicoActual`/`escudoMagico`) y los del resumen público (`excedente`, con `escudo`).
  function vidaExtraDe(estados){
    // (2026-11-28, cola: Larry mostraba 52/25 con +12 de Vida extra: sumaba también el Cuero duro, un escudo solo contra lo físico) Los escudos que
    // solo frenan lo físico o lo especial (`soloFisico` / `soloEspecial`: el Cuero duro, los de los anillos) no son vida: van en su chip, como el tope (P357).
    return (estados || []).filter(e => e && e.activo !== false && !e.soloFisico && !e.soloEspecial && (e.excedenteVida || e.excedente || /^(vida extra|excedente de vida)$/i.test(String(e.nombre || '').trim())))
      .reduce((t, e) => t + Math.max(0, Number(e.escudoMagicoActual ?? e.escudoMagico ?? e.escudo) || 0), 0);
  }
  // «104/35 → 100/35», con lo que devuelve resolverGolpe (`r.extraAntes`, `r.extraDespues`, `r.max`) y la vida de antes y después.
  function vidaCambioTxt(previo, nuevo, r){
    const x = r || {};
    return `${vidaConExtra(previo, x.extraAntes, x.max)} → ${vidaConExtra(nuevo, x.extraDespues, x.max)}`;
  }
  // Lo que entró a la vida, contando la Vida extra (lo que se lleva un escudo no cuenta, P227).
  const danoAVida = r => Math.max(0, (Number(r && r.recibido) || 0) + (Number(r && r.vida) || 0));
  function rayoSaltaA(o){
    o = o || {};
    const bando = t => t === 'creep' ? 'creep' : 'pj';
    if(o.esLanzador) return false;
    if(o.tipoLanzador) return bando(o.tipoCandidato) !== bando(o.tipoLanzador);
    return bando(o.tipoCandidato) === bando(o.tipoGolpeado);
  }
  function chanceEtiqueta(nombre, fuente, v){
    const pct = chancePct(v), f = String(fuente || '').trim();
    return `${nombre} (${f ? f + ', ' : ''}${pct >= 100 ? 'siempre' : pct + ' %'})`;
  }
  const retiradaPct = chancePct, retiradaDado = chanceDado, retiradaTexto = chanceTexto;
  /* Las ranuras del cinturón (dueño, 2026-10-04/05): 1 ranura = 1 unidad; el Portapergaminos es una ranura aparte donde entran
     `portapergaminos` pergaminos (3 = entran 3; dueño, 2026-10-05: reemplaza a «agruparlos de a N por ranura»); las ranuras exclusivas (pociones, pergaminos, trampas, Ankh) se llenan primero con lo suyo. Igual para personajes y
     creeps. `ranurasCinturon(items, o)` → las ranuras COMUNES que ocupan; `entranEnCinturon(items, it, cuantas, cap, o)` → cuántas unidades de
     `it` entran todavía. o = {portapergaminos, excl: {pocion, pergamino, trampa, ankh}}. */
  function categoriaConsumible(it){
    const nom = String((it && it.nombre) || '').toLowerCase();
    if(it && it.trampaDatos) return 'trampa';
    if(/ankh/.test(nom)) return 'ankh';
    if(/pergamino/.test(nom)) return 'pergamino';
    if(/poci[oó]n|elixir|t[oó]nico|brebaje|ung[uü]ento|filtro/.test(nom) || n(it && it.curahp) > 0) return 'pocion';
    return 'otro';
  }
  /* 🛒 La Góndola de consumibles (dueño, 2026-10-28): todo lo consumible va en su propia pestaña, dividido así y en este orden: las pociones de HP y
     SP; la «enfermería» (lo que cura estados); los utilitarios (Moneda Re-Roll, Polilla mística, Revive y Ankh siempre primeros); las trampas; las
     pociones de otros usos; los pergaminos. → 'hpsp' | 'enfermeria' | 'utilitario' | 'trampa' | 'municion' | 'pocion' | 'pergamino'.
     La munición (flechas y virotes especiales), aparte, después de las trampas (dueño, 2026-10-28: «armarle su propia categoría»). */
  const GONDOLA_CATEGORIAS = [['hpsp', '❤', 'Pociones de HP y SP'], ['enfermeria', '🩹', 'Enfermería'], ['utilitario', '🎒', 'Utilitarios'],
    ['trampa', '🪤', 'Trampas'], ['municion', '🏹', 'Munición'], ['pocion', '⚗', 'Pociones de otros usos'], ['pergamino', '📜', 'Pergaminos']];
  const UTIL_PRIMERO = [/moneda re-?roll/i, /polilla m[ií]stica/i, /^revive\b/i, /ankh/i, /town portal/i];   // 🌀 (2026-10-29)
  const utilPrimero = it => { const nom = String((it && it.nombre) || ''); const i = UTIL_PRIMERO.findIndex(r => r.test(nom)); return i < 0 ? 99 : i; };
  function categoriaGondola(it){
    const nom = String((it && it.nombre) || '');
    if(it && it.trampaDatos) return 'trampa';
    if(it && it.flecha) return 'municion';
    if(utilPrimero(it) < 99) return 'utilitario';
    if(/pergamino/i.test(nom)) return 'pergamino';
    if(curaDeItem(it).length) return 'enfermeria';
    if(/poci[oó]n de (hp|sp|vida|regeneraci)/i.test(nom) || (/poci[oó]n|elixir|t[oó]nico|brebaje/i.test(nom) && (n(it && it.curahp) > 0 || n(it && it.curasp) > 0 || n(it && it.sp) > 0))) return 'hpsp';
    if(categoriaConsumible(it) === 'pocion') return 'pocion';
    return 'utilitario';
  }
  function ranurasCinturon(items, o){
    o = o || {};
    const por = {};
    (items || []).forEach(it => {
      if(!it) return;
      const c = categoriaConsumible(it), u = it.consumible ? Math.max(0, n(it.unidades)) : 1;
      por[c] = (por[c] || 0) + u;
    });
    if(por.pergamino) por.pergamino = Math.max(0, por.pergamino - Math.max(0, Math.round(n(o.portapergaminos))));   // los que van en el Portapergaminos
    const excl = o.excl || {};
    return Object.entries(por).reduce((a, [c, slots]) => a + Math.max(0, slots - Math.max(0, n(excl[c]))), 0);
  }
  function entranEnCinturon(items, it, cuantas, cap, o){
    let k = 0;
    while(k < cuantas && ranurasCinturon([...(items || []), {...it, consumible: true, unidades: k + 1}], o) <= cap) k++;
    return k;
  }
  /* Los estados que traban el movimiento (Recuperarse rápido, dueño 2026-10-04): duran 1 turno menos con la chance de los pies. */
  const ESTADOS_TRABA = ['Inmovilizado', 'Rengo', 'Sentado', 'Lento'];
  const esTraba = e => !!e && (e.inmovilizado || e.rengo || e.sentado || e.lento || ESTADOS_TRABA.includes(String(e.nombre || '').trim()));
  /* Soltarse (2026-10-03, trampas de Atrapar; pedido del dueño: «que el botón diga exactamente qué tira y cuánto cuesta»): un estado puede
     traer `soltar: {stat, etq, dif, no2}` (lo pone la trampa que lo dejó). Igual para personajes, invocaciones y creeps: se paga lo que diga
     (se suelte o no), se tira el stat contra la dificultad y, si llega, se saca el estado. */
  const SOLTAR_ETQ = {fue: 'Fuerza', agl: 'Agilidad', des: 'Destreza', con: 'Constitución'};
  function soltarNorm(s){
    if(!s || !s.stat || !(Number(s.dif) >= 1)) return null;
    const hunde = Math.max(0, Math.min(5, Math.round(Number(s.hunde) || 0)));   // arena movediza (dueño, 2026-10-04): si falla, se hunde más (+N turnos)
    return {stat: String(s.stat), etq: String(s.etq || SOLTAR_ETQ[s.stat] || s.stat).slice(0, 20), dif: Math.round(Number(s.dif)), no2: Math.max(0, Math.round(Number(s.no2) || 0)), ...(hunde ? {hunde} : {}),
      ...(s.alEmpezar ? {alEmpezar: true} : {}), ...(s.ayuda ? {ayuda: true} : {}),   // 🤝 un aliado pegado puede ayudar a soltarlo (1 No2, su propia tirada)   // 🔓 la tirada aparece sola al empezar su turno (2026-10-20, la Red Nerubian: vtt-hexgrid/js/54)
      // 🦷 Mordisco feroz (2026-10-21, dueño): si no se suelta, le vuelve a entrar el daño (`danoFalla`, una fórmula); `de` = el token que lo tiene
      // agarrado (lo suelta al empezar el turno de ese token: vtt-hexgrid/js/54).
      ...(/^\d{1,2}d\d{1,3}([+-]\d{1,3})?$/i.test(String(s.danoFalla || '').replace(/\s+/g, '')) ? {danoFalla: String(s.danoFalla).replace(/\s+/g, '').toLowerCase()} : {}),
      ...(s.de ? {de: String(s.de).slice(0, 80), deNombre: String(s.deNombre || '').slice(0, 40)} : {}),
      // 🪤 El Cepo del cazador (2026-10-27, dueño: «cualquier tirada fallida para zafarse le hace un dado de 6 de daño directo»): `hiere` = esa fórmula.
      ...(/^\d{1,2}d\d{1,3}([+-]\d{1,3})?$/i.test(String(s.hiere || '').replace(/\s+/g, '')) ? {hiere: String(s.hiere).replace(/\s+/g, '').toLowerCase()} : {}),
      ...(ATRAPA_VISUALES.includes(s.visual) ? {visual: s.visual} : {})};   // 🕸 cómo se ve en el mapa lo que lo tiene atrapado (vtt-hexgrid/js/68)
  }
  /* 🕸 Lo que atrapa, a la vista (dueño, 2026-10-23): mientras dura, el mapa dibuja encima del token una telaraña (la Red Nerubian, Tela de
     araña) o una red de soga con pesitos (la Red de caza, la Red de un creep); las trampas de telaraña y de red, en el piso. Viaja en
     `soltar.visual` y lo público lo lleva como `atrapa`. Las copias viejas (sin el dato) se reconocen por el nombre de lo que lo lanzó. */
  /* 🗡 Remate / Ir por el herido (dueño, 2026-10-23, choque pesado, «remate», escalonado): cuántos dados de más según la vida que le queda al
     objetivo (`frac` = vida / vida máxima, de 0 a 1): la mitad o menos +2, un cuarto o menos +3; con más de la mitad, +1 (dueño, 2026-12-15:
     «con el rival con más de la mitad de la vida te da más un dado… entonces siempre hace algo»; antes, 0). Sin vida (0) o sin saber, 0. */
  const REMATE_ESCALONES = [[0.25, 3], [0.5, 2], [Infinity, 1]];
  const remateDados = frac => { const f = Number(frac); if(!Number.isFinite(f) || f <= 0) return 0; const e = REMATE_ESCALONES.find(([tope]) => f <= tope); return e ? e[1] : 0; };
  /* 😤 Golpe desesperado (dueño, 2026-10-26, choque liviano, escalonado por la vida PROPIA): con más de la mitad, frecuente +1, potente +2 y +1 al daño;
     con la mitad o menos, +2, +4 y +3; con un cuarto o menos, además +2 PdG (el potente al doble desde el 2026-11-05, dueño). `frac`: la vida que le queda, de 0 a 1. */
  function desesperadoBonos(frac){
    const f = Number(frac);
    if(Number.isFinite(f) && f <= 0.25) return {critBono: 2, critpotBono: 4, fijo: 3, pdg: 2};
    if(Number.isFinite(f) && f <= 0.5) return {critBono: 2, critpotBono: 4, fijo: 3, pdg: 0};
    return {critBono: 1, critpotBono: 2, fijo: 1, pdg: 0};
  }
  const desesperadoTxt = b => [b.pdg ? `+${b.pdg} PdG` : '', `+${b.critBono} Crítico frecuente`, `+${b.critpotBono} Crítico potente`, `+${b.fijo} al daño`].filter(Boolean).join(', ');
  const ATRAPA_VISUALES = ['telarana', 'red', 'raiz', 'enredadera'];   // 🌿 enredadera: la del Summoner (vtt js/151, raíces que le trepan, 2026-12-06)
  // 🌱 raiz: la Raíz Tentacular del Summoner (vtt js/153 la dibuja enroscada, 2026-12-06)
  const atrapaDeNombre = nombre => { const t = String(nombre || ''); return /telara|tela de ara|nerub/i.test(t) ? 'telarana' : /(^|[^a-záéíóúñ])red(es)?([^a-záéíóúñ]|$)/i.test(t) ? 'red' : ''; };
  const atrapaDe = e => { const v = e && (e.atrapa || (e.soltar && e.soltar.visual)); return ATRAPA_VISUALES.includes(v) ? v : ''; };
  const atrapaPub = e => { const v = atrapaDe(e); return v ? {atrapa: v} : {}; };
  /* ⏳ «Hasta…» (2026-11-20, dueño, por el Desequilibrado de Arrastrar: «cuando me fijé cuánto duraba, parecía como que no tenía fin. Sin embargo, cuando
     pasó el tiempo correspondiente, se fue solo»): un estado que se guarda «no vence» (`permanente`) pero que el sistema saca solo cuando pasa algo lleva
     `hasta` = eso, en palabras y sin el «hasta» ('el fin del turno de Fulano'). Es SOLO lo que se muestra: no decide cuándo se va (eso lo hace quien lo
     puso). `hastaTxt(e)` → 'hasta el fin del turno de Fulano' ('' si no tiene: cada pantalla sigue con su «no vence», su «∞» o sus turnos);
     `hastaPub(e)` → {hasta} para los resúmenes públicos de un token ({} si no tiene). Cualquier estado nuevo de ese tipo lo usa poniendo `hasta` en su spec. */
  const hastaDe = e => (e && e.permanente && e.hasta ? String(e.hasta).trim().slice(0, 80) : '');
  // 🤐 Lo que ya empieza con «mientras» va tal cual (el Silencio del Tótem, 2026-11-24: «mientras esté en el aura del tótem»).
  // 🔥 Lo que dura por golpes (N22, el Arma elemental): «3 golpes más», en el mismo lugar que los turnos.
  const golpesQuedan = e => (e && e.soloSiPega ? Math.max(0, Math.round(Number(e.cargas) || 0)) : 0);
  const hastaTxt = e => { const g = golpesQuedan(e); if(g) return g === 1 ? '1 golpe más' : `${g} golpes más`; const h = hastaDe(e); return h ? (/^mientras\b/i.test(h) ? h : `hasta ${h}`) : ''; };
  const hastaPub = e => { const h = hastaDe(e), g = golpesQuedan(e); return {...(h ? {hasta: h} : {}), ...(g ? {soloSiPega: true, cargas: g} : {})}; };
  /* ± Los estados cuyos stacks se cambian a mano con «− / +» (dueño, 2026-12-01: la Escarcha, «y fijate qué otros estados pudieran necesitar el +/-»):
     Escarcha, Veneno, Sangrado, Quemadura y los que se apilan (Debilitado…). La Armadura rota tiene los suyos aparte (se repara). Al llegar a 0, se va. */
  const stacksAMano = e => !!(e && !e.armaduraRota && (e.esEscarcha || e.esVeneno || e.esSangrado || e.esQuemadura || e.apila));
  const stacksAManoPub = e => stacksAMano(e) ? {stacksAMano: true, stacks: Math.max(1, Math.round(Number(e.stacks) || 0) || 1)} : {};
  /* ⚔ Al EMPEZAR un combate, lo que se cuenta «en este turno» arranca en cero (2026-11-20, dueño, jugando: «Rocardo empezó su turno, el primer turno del
     combate… cuando quiso atacar le aparecía como que ya había atacado una vez, que le costaba 10 nitros. Pero él no había atacado»). Esas cuentas las
     vacía el inicio del turno de cada uno, y al primero del orden de un combate nuevo nadie le empieza el turno: le quedaba la cuenta del combate anterior.
     Vacía los ataques hechos (por arma y en total) y las demás marcas «una vez por turno» que viven con ellos (Parada fácil, el primer golpe, las armas
     especiales, el Saque rápido, «disparó el turno pasado»). NO toca No2, vida, SP, estados, cooldowns ni la espera de las varitas; tampoco lo pagado por
     un duelo en curso (`pagosDuelo`) ni el arma que tiene en la mano. → true si cambió algo (para no guardar de más). Lo llama el mapa (js/04). */
  const hayClaves = o => !!o && typeof o === 'object' && Object.keys(o).length > 0;
  function ataquesACeroInv(inv){
    if(!inv || !(n(inv.ataquesTurno) || hayClaves(inv.ataquesArma) || n(inv.golpeTurno) || n(inv.parryTurno) || inv.descargada)) return false;
    inv.ataquesTurno = 0; inv.ataquesArma = {}; inv.golpeTurno = 0; inv.parryTurno = 0; inv.descargada = false;
    return true;
  }
  function ataquesACeroPj(S){
    if(!S) return false;
    let hubo = false;
    const pagos = S.ataquesArma && S.ataquesArma.pagosDuelo;
    if(n(S.ataquesTurno) || Object.keys(S.ataquesArma || {}).some(k => k !== 'pagosDuelo')){ S.ataquesTurno = 0; S.ataquesArma = pagos ? {pagosDuelo: pagos} : {}; hubo = true; }
    if(hayClaves(S.descargadas)){ S.descargadas = {}; hubo = true; }
    (S.invocaciones || []).forEach(inv => { if(ataquesACeroInv(inv)) hubo = true; });
    return hubo;
  }
  function ataquesACeroCreep(sc){
    if(!sc || !(n(sc.ataquesTurno) || hayClaves(sc.ataquesArma) || hayClaves(sc.usosEspecial) || sc.saqueUsado || sc.descargada)) return false;
    sc.ataquesTurno = 0; sc.ataquesArma = {}; sc.usosEspecial = {}; sc.saqueUsado = false; sc.descargada = false;
    return true;
  }
  const estadoSoltable = estados => (estados || []).find(e => e && e.activo !== false && soltarNorm(e.soltar)) || null;
  /* 🔁 Volver a intentar pagando (N39, dueño, 2026-12-24: «tenés una tirada de Fuerza gratis, pero podés volver a intentarlo gastando nitros; cada intento
     nuevo tirás con −1 la Fuerza, y el costo también aumenta: la primera vez gastás 1, la siguiente 2, y así»). `soltarPagos` cuenta los intentos pagos
     del turno (vuelve a cero al empezar el próximo: contarEstados). El −1 cuenta los intentos ya hechos: con la tirada gratis (alEmpezar), el primero
     pago ya va con −1; lo que no la trae (un cepo) arranca sin nada menos. → el `soltar` con su No2 de ahora y `menos`, o null. */
  function soltarPago(e){
    const s = soltarNorm(e && e.soltar);
    if(!s) return null;
    const pagos = Math.max(0, Math.round(Number(e.soltarPagos) || 0));
    return {...s, no2: Math.max(s.alEmpezar ? 1 : 0, s.no2) + pagos, menos: pagos + (s.alEmpezar ? 1 : 0), pago: true};
  }
  // De lo que se puede intentar salir pagando: lo que atrapa (una red, un agarre, un cepo). La Sanguijuela no: una sola tirada, al empezar el turno.
  const estadoZafable = estados => (estados || []).find(e => e && e.activo !== false && soltarNorm(e.soltar) && (e.inmovilizado || /^(inmovilizado|agarrado|mordido)$/i.test(String(e.nombre || '').trim()) || !soltarNorm(e.soltar).alEmpezar)) || null;
  // 🤝 ¿Un aliado pegado lo puede ayudar? (N40, dueño, 2026-12-24): con todo lo que atrapa, no solo lo que lleva la marca `ayuda`.
  const soltarConAliado = e => !!e && !!soltarNorm(e.soltar) && (!!e.soltar.ayuda || !!estadoZafable([e]));
  const soltarTira = s => `${s.etq}${s.menos ? ` −${s.menos}` : ''}`;
  const textoSoltarse = e => { const s = soltarPago(e); return s ? `🔓 Soltarse · ${soltarTira(s)} contra ${s.dif} · ${s.no2} No2${s.hunde ? ` · si falla, se hunde: +${s.hunde} turno${s.hunde === 1 ? '' : 's'}` : ''}${s.hiere ? ` · si falla, ${s.hiere} de daño directo` : ''}` : ''; };
  /* ⛓ En el turno en que te atrapa no se tira para soltarse (N27, dueño, 2026-12-24: «en el turno en que la pisás no podés tirar Fuerza para zafar. Es a
     partir del próximo turno»). El estado recién puesto lleva `recien` hasta que termina ese turno (o empieza el próximo). Solo con orden de turnos (lo
     sabe el mapa: `soltarHayTurnos`, vtt-hexgrid/js/54); en modo narrativo se puede enseguida. → el aviso, o ''. */
  const soltarEspera = e => !!e && !!e.recien && !!estadoZafable([e])
    && typeof soltarHayTurnos === 'function' && soltarHayTurnos()
    ? `${e.nombre}: recién lo atrapó. Se puede tirar ${soltarNorm(e.soltar).etq} para soltarse desde su próximo turno, si sigue atrapado.` : '';
  // «Si te resistís, te hundís más rápido» (los dibujitos de los 80 y 90): un intento fallido le suma turnos al estado. → true si se hundió.
  function hundirSiFalla(est, t){
    if(!est || !t || t.ok || !t.s || !t.s.hunde) return false;
    est.turnos = Math.max(0, Math.round(Number(est.turnos) || 0)) + t.s.hunde;
    return true;
  }
  // La tirada (no cobra ni saca nada: eso lo hace cada uno). valor = el stat de quien se suelta. → {s, r, ok}
  function tiradaSoltarse(e, valor, estados, azar){
    const s = soltarNorm(e && e.soltar);
    if(!s) return null;
    const r = tirarStat(valor, estados, s.stat, azar ? {azar} : undefined);
    return {s, r, ok: !!r && r.total >= s.dif};
  }
  // Sentado no puede atacar (regla del dueño, 2026-10-03: igual para personajes, invocaciones y creeps, y para cualquier ataque): se avisa y
  // se deja seguir. Se pregunta al pagar el ataque. → el texto de la pregunta, o '' si no está Sentado. Sin nombre, en segunda persona.
  // Silencio (2026-10-04): una habilidad que cuesta SP (un número o «X») no se puede usar; se avisa y se deja seguir. → la pregunta, o ''.
  const cuestaSp = h => !!h && (String(h.costo || '').trim().toUpperCase() === 'X' || n(h.costo) > 0);
  // 🤐 `ref` (2026-10-25, el Tótem de silencio del Debuffer): la ficha de quien la usa (el creep, el personaje o «ficha~invocación»); si el mapa
  // sabe que está dentro del aura de un tótem rival (`silencioDeLugar`, vtt-hexgrid/js/73), también se pregunta. Fuera del mapa no hay tótem.
  const preguntaSilencio = (estados, h, nombre, ref) => {
    if(!cuestaSp(h)) return '';
    const usar = `¿Usar ${(h && h.nombre) || 'la habilidad'} igual?`;
    if((estados || []).some(e => e && e.activo !== false && e.silencio)) return `${nombre ? nombre + ' está' : 'Estás'} en Silencio: no ${nombre ? 'puede' : 'podés'} usar habilidades que cuestan SP. ${usar}`;
    const lugar = ref && typeof silencioDeLugar === 'function' ? silencioDeLugar(ref) : '';
    return lugar ? `${nombre ? nombre + ' está' : 'Estás'} dentro del aura de ${lugar}: no ${nombre ? 'puede' : 'podés'} usar habilidades que cuestan SP. ${usar}` : '';
  };
  // Desarmado (2026-10-07) ya no es un estado (paso 5, 2026-10-22): es el efecto que tira el arma al piso (la varita del manotazo, el caos).
  // `esDesarmado` lo reconoce para no guardarlo (agregarEstado) y para borrar los que quedaron guardados de antes.
  const esDesarmado = e => !!e && e.activo !== false && (e.desarmado || /^desarm(ado|e)$/i.test(String(e.nombre || '').trim()));
  const preguntaSentado = (estados, nombre) => (estados || []).some(e => e && e.activo !== false && e.sentado)
    ? (nombre ? `${nombre} está Sentado y no puede atacar. ¿Atacar igual?` : 'Estás Sentado: no podés atacar. ¿Atacar igual?')
    : '';
  // Lo que se «levanta» pagando No2: el cuerpo (Sentado, 1 No2 menos Levantarse rápido). → {est} o null.
  function levantable(estados){
    const s = (estados || []).find(e => e && e.activo !== false && e.sentado);
    return s ? {est: s} : null;
  }
  const COSTO_LEVANTAR_ARMA = 1;   // levantar un arma del piso (js/27)
  /* «Ignora N de Resistencia a crítico» de un arma (2026-10-03, pedido del dueño): el campo `ignoraResistCrit` del arma (también el viejo
     efecto al golpear «Ignora N de Res. crítico», que no se aplicaba solo). El duelo se lo resta a la Resistencia del defensor antes de
     calcular el crítico (lo pide al atacante con statsCritico). `arma` = {ignoraResistCrit, efectosGolpe} (también la de un creep o una
     invocación: su arma es un ítem, armaEnMano). */
  /* Rasgos de un arma (2026-10-03, mecánicas de firma): lo que el arma cambia en CÓMO se ataca —no el daño ni los efectos al golpear—.
     espalda {pdg, fijo, critpot} · ignoraResistCrit N · sinParry (no se puede parrear) · oporGratis (el ataque de oportunidad no cuesta No2) ·
     ahorroNitros N (el primer ataque del turno con ella cuesta N menos) · critD20 N (N d20 más al tirar el crítico). El ítem los lleva sueltos
     (también el arma de un creep o una invocación, que es un ítem de su equipo).
     arco (2026-10-09, dueño; docs/rework-armas-rango.md): el arma de rango es un arco — suma la mitad del Dmg (ver dmgDelArma).
     recarga N (2026-10-10, dueño: las ballestas): un arma de rango que no es arco cobra el disparo N, 2N, 3N… No2 (ver recargaDe).
     perfora N (2026-10-10, dueño: «la gracia de la ballesta es perforar»): N puntos del golpe pasan siempre la Defensa, el resto va contra ella
     (el mismo día, dueño: «un punto de daño ignora la armadura, no es que te baja la armadura»; con crítico no hace falta). Cualquier arma puede traerla; se suma a la de la flecha o el virote. La aplica el mapa con el daño (ataque.perfora). */
  /* Absorber un % del daño (2026-10-10, dueño: Armadura arcana del Mago). Un estado con `absorbePct` (50) y `absorbeMax` (10) se queda con
     ese % de cada golpe que llega a la vida (después de la Defensa; para arriba, es un buff), hasta juntar `absorbeMax` en total; lo que juntó
     queda en `absorbido`. Devuelve {recibido, tomado}. Lo usa el mapa al aplicar el daño (resolverGolpe, js/10). */
  function absorberPct(estados, recibido){
    let r = Math.max(0, n(recibido)), tomado = 0;
    (Array.isArray(estados) ? estados : []).forEach(e => {
      if(!e || e.activo === false || !(n(e.absorbePct) > 0) || r <= 0) return;
      const lugar = Math.max(0, n(e.absorbeMax || Infinity) - n(e.absorbido));
      const t = Math.min(Math.ceil(r * n(e.absorbePct) / 100), lugar, r);
      if(t <= 0) return;
      e.absorbido = n(e.absorbido) + t; r -= t; tomado += t;
    });
    return {recibido: r, tomado};
  }
  /* Explotar al terminar (2026-10-10, Armadura arcana): un estado con `explota = {radio, tipo}` que se vence (sus turnos) hace, alrededor de
     quien lo tenía, tanto daño como lo que absorbió (`absorbido`), con tirada (PdG.Esp contra Evasión) y dodge roll. `explosivos(estados)` es
     la foto de antes y `vencidosExplosivos(antes, estadosDespues)` los que ya no están: el mapa lanza la explosión (js/13, explotarAlTerminar). */
  const explosivos = estados => (Array.isArray(estados) ? estados : []).filter(e => e && e.explota && e.activo !== false)
    .map(e => ({id: e.id, nombre: e.nombre, absorbido: Math.round(n(e.absorbido)), radio: Math.max(1, Math.round(n(e.explota.radio)) || 1), tipo: e.explota.tipo || 'arcano', ...(e.explota.directo ? {directo: true} : {})}));
  const vencidosExplosivos = (antes, despues) => (antes || []).filter(x => !(Array.isArray(despues) ? despues : []).some(e => e && e.explota && e.id === x.id && e.activo !== false));
  /* Cargas (2026-10-10, dueño: Envenenar arma y los óleos). Un estado con `cargas` y `golpe = {fijo, efectos}` le suma a tus próximos ataques con
     arma su daño fijo y sus efectos al golpear (en la forma de `efectosGolpe` de un arma: {nombre: 'Envenenar', stacks: 3}). Cada ataque gasta una
     carga AL PAGAR Y TIRAR EL PdG (pegue o no) y queda anotado en qué duelo (`duelos`): el daño y los efectos de ese duelo lo suman. Sin cargas,
     se va al empezar el ataque siguiente (así el último duelo todavía lo encuentra). Un Re-roll del PdG no gasta otra. */
  // Cada ataque gasta una carga de CADA estado con cargas (2026-10-11: Arma envenenada y Ojo de asesino a la vez). → {cambio, carga (la primera,
  // con `todas` = las que se gastaron, para el aviso)}. Un Re-roll del mismo duelo no gasta otra.
  const conGolpe = x => !!(x && x.golpe && x.activo !== false && (n(x.cargas) > 0 || x.golpePorTurnos));   // una carga sin gastar, o un golpe que dura por turnos
  /* 🔥 El arma de un estado (2026-11-04, dueño, «la opción b»: el Arma elemental va a UN arma, la que se elige al usarla). Un estado con `armaDe`
     ({id, nombre}) solo suma al golpe con esa arma; sin `armaDe` (los de antes, las cargas de siempre) suma con cualquiera. `arma`: el arma del
     golpe ({id, nombre}, o el ataque del duelo: armaId / armaCreepId / armaNombre); sin dato del arma, suma (como antes). */
  function estadoAplicaAlArma(e, arma){
    const de = e && e.armaDe;
    if(!de || (!de.id && !de.nombre) || !arma) return true;
    const id = String(arma.id || arma.armaCreepId || arma.armaId || ''), nom = String(arma.nombre || arma.armaNombre || '');
    if(!id && !nom) return true;
    return esLaMismaArma(de, {id, nombre: nom});
  }
  /* ¿`de` ({id, nombre}, el arma de un estado) es `a` ({id, nombre})? Con los dos ids, manda el id (2026-11-28, P374: dos armas con el mismo nombre
     —dos Dagas— son dos armas distintas); si falta alguno, el nombre. */
  function esLaMismaArma(de, a){
    if(!de || !a) return false;
    const di = String(de.id || ''), ai = String(a.id || '');
    if(di && ai) return di === ai;
    return !!de.nombre && !!a.nombre && String(de.nombre) === String(a.nombre);
  }
  /* 🔥 El estado va con el arma (2026-11-28, P374; dueño: «un pj le tiró arma elemental a una de sus armas, después la cambió y no se le fue el
     estado»). Un estado con `armaDe` (el Arma elemental) solo vale mientras esa arma esté en la mano: si la guarda, la cambia por otra, la pierde en
     un desarme, la da, la vende o se le rompe, el estado se va (y no vuelve si la vuelve a agarrar). `armas`: lo que tiene en la mano ahora
     ([{id, nombre}]). `estadosDeArmaFuera` → los que se van; `quitarEstadosDeArmaFuera` los saca de la lista → [{nombre, arma}]. */
  function estadosDeArmaFuera(estados, armas){
    const l = (Array.isArray(armas) ? armas : []).filter(Boolean);
    return (Array.isArray(estados) ? estados : []).filter(e => e && e.armaDe && (e.armaDe.id || e.armaDe.nombre) && !l.some(a => esLaMismaArma(e.armaDe, a)));
  }
  function quitarEstadosDeArmaFuera(estados, armas){
    if(!Array.isArray(estados)) return [];
    const fuera = new Set(estadosDeArmaFuera(estados, armas));
    if(!fuera.size) return [];
    const sacados = [];
    for(let i = estados.length - 1; i >= 0; i--) if(fuera.has(estados[i])){ sacados.unshift({nombre: String(estados[i].nombre || ''), arma: String(estados[i].armaDe.nombre || '')}); estados.splice(i, 1); }
    return sacados;
  }
  // «🔥 Blanco J1 ya no tiene la Daga en la mano: se apagó 🔥 Arma ígnea: Daga» ('' sin nada).
  function armaFueraTxt(quien, sacados){
    if(!Array.isArray(sacados) || !sacados.length) return '';
    const armas = [...new Set(sacados.map(s => s.arma).filter(Boolean))];
    return `🔥 ${quien || 'Alguien'} ya no tiene ${armas.length ? armas.join(' ni ') : 'esa arma'} en la mano: se apagó ${sacados.map(s => s.nombre).join(' y ')}`;
  }
  // Las armas en la mano de un creep o una invocación, para lo de arriba.
  const armasDeManoRef = x => armasDeMano(x).map(a => ({id: String(a.id || ''), nombre: String(a.nombre || '')}));
  const apagarArmasFuera = x => x && Array.isArray(x.estados) ? quitarEstadosDeArmaFuera(x.estados, armasDeManoRef(x)) : [];
  function gastarCarga(estados, dueloId, arma){
    if(!Array.isArray(estados) || !dueloId) return {cambio: false, carga: null};
    if(estados.some(e => e && e.golpe && (e.duelos || []).includes(dueloId))) return {cambio: false, carga: null};
    let cambio = false;
    for(let i = estados.length - 1; i >= 0; i--) if(estados[i] && estados[i].golpe && !estados[i].golpePorTurnos && n(estados[i].cargas) <= 0){ estados.splice(i, 1); cambio = true; }
    const lista = estados.filter(e => conGolpe(e) && estadoAplicaAlArma(e, arma));
    if(!lista.length) return {cambio, carga: null};
    lista.forEach(e => {
      e.duelos = [...(e.duelos || []).slice(-3), String(dueloId)];
      if(e.golpePorTurnos || e.soloSiPega) return;   // 🔥 Arma elemental: la de antes sumaba por turnos; la de ahora gasta su golpe recién si pega (golpePego, N22)
      e.cargas = n(e.cargas) - 1;
      if(e.cargas <= 0){ e.activo = false; e.agotada = true; }   // gastada (2026-10-10): ya no se ve; se va al próximo ataque o al pasar el turno
    });
    const todas = lista.map(e => ({...e}));
    return {cambio: true, carga: {...todas[0], todas}};
  }
  /* 🔥 Los golpes que se gastan solo si pegan (N22, dueño, 2026-12-23, el Arma elemental: «los próximos 4 golpes exitosos con el arma encantada hacen un daño
     elemental adicional»). Un estado `soloSiPega` se ata al duelo al pagar el PdG (gastarCarga) sin gastar nada; al ir a tirar el daño —el golpe entró— gasta
     uno (Duelo.efectosArmaDe → golpePego de cada pantalla). Una vez por duelo, aunque se repita la tirada. → {cambio, txt}. */
  function golpePego(estados, dueloId){
    const id = String(dueloId || ''), lista = (Array.isArray(estados) ? estados : []).filter(e => e && e.soloSiPega && e.golpe && !e.agotada && (e.duelos || []).includes(id) && !(e.cobrados || []).includes(id));
    lista.forEach(e => {
      e.cobrados = [...(e.cobrados || []).slice(-3), id];
      e.cargas = Math.max(0, n(e.cargas) - 1);
      if(e.cargas <= 0){ e.activo = false; e.agotada = true; }
    });
    return {cambio: lista.length > 0, txt: lista.map(e => e.cargas > 0 ? `${e.nombre}: ${e.cargas === 1 ? 'le queda 1 golpe' : `le quedan ${e.cargas} golpes`}` : `${e.nombre}: era el último golpe`).join(' · ')};
  }
  // ¿Se muestra en una lista de estados? Un estado con cargas que ya gastó la última no (queda escondido hasta irse).
  /* Expuesto (Degollar, dueño 2026-10-10): hasta que empieza su próximo turno, la Evasión a la mitad (`mitadEva`) y nada que cueste No2 para
     reaccionar: ni Parry (ni, por lo tanto, Bloqueo ni contraataque), ni ataque de oportunidad, ni dodge roll. `sinReaccionesNo2(ops, estados)`
     deja, de las opciones de defensa de un duelo, las que no cuestan No2 (las tres pantallas: personaje, creep, invocación). */
  const expuesto = estados => activos(estados).some(e => e.expuesto);
  const EXPUESTO_TXT = '😱 Expuesto: sin reacciones que cuesten No2 (ni Parry ni Bloqueo) y la Evasión a la mitad';
  function sinReaccionesNo2(ops, estados){
    if(!expuesto(estados)) return ops;
    return (ops || []).map(o => !o ? o : o.modo === 'parry' ? parryApagado(o, 'está Expuesto')
      : n(o.costo) > 0 ? {...o, motivoNo: '🚫 Expuesto: no puede gastar No2 en defenderse'} : {...o, info: [...(o.info || []), EXPUESTO_TXT]});
  }
  /* 🚫 El Parry que no se puede usar se ve igual, apagado y con el motivo (dueño, 2026-10-29: «quiero que el botón de parry aparezca igual, pero
     apagado, con algún texto encima que dice no podés parrear, cosa que la gente no pregunte por qué no está»). `parryApagado(op, motivo)` lo apaga;
     `sinParryDelAtaque(ops, d)`: un golpe que no se deja parrear (`ataque.sinParry`: Golpe de escudo, Excavar, Takle, un arma con el rasgo). */
  function parryApagado(o, motivo){ return {...o, motivoNo: `🚫 No se puede parrear: ${motivo}`}; }
  function sinParryDelAtaque(ops, d){
    const a = d && d.ataque;
    if(!a || !a.sinParry) return ops;
    const que = a.habNombre || a.armaNombre || '';
    return (ops || []).map(o => o && o.modo === 'parry' ? parryApagado(o, `${que || 'este golpe'} no se deja parrear (sí esquivar)`) : o);
  }
  /* 🏹 Contra un proyectil (un disparo de arco o ballesta: `contraDisparo`), las defensas se llaman «Esquivar (Agilidad)» y «Poner escudo»
     (dueño, 2026-10-29: «específicamente para proyectiles, que cambie el nombre»). Solo el nombre: se tira lo mismo (Evasión, Parry del escudo). */
  const ESQUIVAR_TXT = 'Esquivar (Agilidad)', PONER_ESCUDO_TXT = 'Poner escudo';
  /* 🛡 Parar un disparo con el escudo lo gasta (2026-11-11, dueño: «parar un proyectil con un escudo, tirando Destreza, sería un parry; si es
     exitoso, la flecha queda clavada en el escudo y se pierde 1 punto de durabilidad»). El aviso del botón, antes de elegir: `dur` = la durabilidad
     que le queda (null si no se sabe: sin el número). Solo escudos (contra un disparo no se parrea con otra cosa). Contra un disparo no hay Bloqueo
     (duelo.js: «Poner escudo» ganado = PARADO; perdido = el disparo pega normal): si falla, «la flecha pasa de largo y no le baja la durabilidad»
     (dueño, 2026-11-11). Un Parry cuerpo a cuerpo ganado no gasta; ahí gasta 1 solo perder el Bloqueo (js/13). */
  function disparoClavadoTxt(item, dur){
    if(!item || !String(item.tipoItem || '').startsWith('escudo') || item.orbe) return '';
    const d = dur === null || dur === undefined || dur === '' ? null : Math.max(0, Math.round(n(dur)));
    return `🛡 si lo parás, la flecha queda clavada: tu escudo pierde 1 de durabilidad${d !== null ? ` (le quedan ${d}${d === 1 ? ': se rompe' : ''})` : ''}`;
  }
  function nombresContraDisparo(ops, d){
    if(!contraDisparo(d)) return ops;
    return (ops || []).map(o => !o || !o.etiqueta ? o : o.modo === 'evasion' ? {...o, etiqueta: o.etiqueta.replace('Evasión', ESQUIVAR_TXT)}
      : o.modo === 'parry' && o.escudo ? {...o, etiqueta: o.etiqueta.replace('Parry', PONER_ESCUDO_TXT)} : o);
  }
  const estadoVisible = e => !(e && e.agotada);
  // Lo que los estados con cargas le suman al golpe de ESE duelo: {nombre, fijo, efectos, crit, critpot} (sumados) o null.
  // `dados` (2026-10-24, Arma bendecida): dados de más del Tipo de su arma.
  const sumarCargas = lista => lista.length ? {nombre: lista.map(e => e.nombre).join(' + '), fijo: lista.reduce((t, e) => t + Math.round(n(e.golpe.fijo)), 0),
    dados: lista.reduce((t, e) => t + Math.round(n(e.golpe.dados)), 0),
    efectos: lista.flatMap(e => Array.isArray(e.golpe.efectos) ? e.golpe.efectos : []), crit: lista.reduce((t, e) => t + Math.round(n(e.golpe.crit)), 0),
    critpot: lista.reduce((t, e) => t + Math.round(n(e.golpe.critpot)), 0), pdg: lista.reduce((t, e) => t + Math.round(n(e.golpe.pdg)), 0)} : null;   // `pdg` (2026-10-26, Ojo de asesino)
  function cargaDeDuelo(estados, dueloId){
    return Array.isArray(estados) && dueloId ? sumarCargas(estados.filter(x => x && x.golpe && (x.duelos || []).includes(String(dueloId)))) : null;
  }
  // El crítico que suman las cargas a este ataque (Ojo de asesino, 2026-10-11): lo pide el duelo ANTES de pagar el ataque, así que si todavía no
  // se gastaron, mira las que se van a gastar (las activas con cargas). → {crit, critpot, pdg, nombre} (`pdg`: lo que suma a la Probabilidad de Golpe, 2026-10-26).
  function cargaCritico(estados, dueloId, arma){
    const ya = cargaDeDuelo(estados, dueloId);
    const c = ya || sumarCargas((estados || []).filter(e => conGolpe(e) && estadoAplicaAlArma(e, arma)));
    return {crit: c ? c.crit : 0, critpot: c ? c.critpot : 0, pdg: c ? c.pdg : 0, nombre: c ? c.nombre : ''};
  }
  const cargaTxt1 = c => c && (c.golpePorTurnos || c.soloSiPega) ? `${c.nombre}: suma a este golpe` : c ? `${c.nombre}: ${n(c.cargas) > 0 ? `le queda${n(c.cargas) > 1 ? 'n' : ''} ${n(c.cargas)} carga${n(c.cargas) > 1 ? 's' : ''}` : 'era la última carga'}` : '';
  const cargaTxt = c => c && Array.isArray(c.todas) && c.todas.length > 1 ? c.todas.map(cargaTxt1).join(" · ") : cargaTxt1(c);
  // Perfora N (dueño, 2026-10-10): N puntos del golpe pasan siempre la Defensa. Devuelve cuánto pasa POR la Perfora (N, o el golpe si es menor)
  // cuando la Defensa frenaría más que eso; si no, 0 (el golpe va contra la Defensa como siempre). La usa el mapa al aplicar el daño (js/13).
  function perforaPasa(golpe, def, perfora){
    const p = Math.min(Math.max(0, Math.round(n(perfora))), Math.max(0, n(golpe)));
    return p > 0 && n(golpe) - n(def) < p ? p : 0;
  }
  /* 🛡 La Perfora contra la Defensa especial, con el Aguante de trinchera ADENTRO (P283 punto 2; dueño, 2026-11-24: opción a, «igual que en la común»):
     el Aguante se suma a la Defensa especial antes de mirar si la Perfora deja pasar más. → null si la Perfora no cambia nada (la Defensa especial
     frena como siempre), o {resta (lo que frena de verdad), pasan, def (la Defensa especial), trin (el Aguante), total}. */
  function perforaContraEsp(golpe, def, trin, perfora){
    const d = Math.max(0, n(def)), t = Math.max(0, n(trin)), total = d + t;
    const p = total > 0 ? perforaPasa(golpe, total, perfora) : 0;
    return p > 0 ? {resta: Math.max(0, n(golpe) - p), pasan: p, def: d, trin: t, total} : null;
  }
  /* Los renglones de «la cuenta del daño» para ese caso: la Defensa especial real, el Aguante aparte (como en la común) y lo que pasa por la Perfora
     (`s: ''` = un renglón sin número). `trinTxt` = Combatiente.trincheraTxt(bono). */
  function perforaEspPartes(pe, trinTxt, nombre){
    if(!pe) return [];
    const quien = String(nombre || 'Armas perforantes'), pas = Math.round(n(pe.pasan));
    return [{txt: 'Defensa especial', v: n(pe.def)},
      ...(n(pe.trin) > 0 ? [{txt: `${String(trinTxt || '🛡 Aguante de trinchera').replace(/ \+\d+/, '')} (a la Defensa especial)`, v: n(pe.trin)}] : []),
      {s: '', txt: `La Defensa especial (${Math.round(n(pe.total))}) frenaba más: pasa${pas === 1 ? '' : 'n'} ${pas} por ${quien}`}];
  }
  const RASGOS_ARMA = ['espalda', 'ignoraResistCrit', 'sinParry', 'oporGratis', 'ahorroNitros', 'critD20', 'arco', 'honda', 'ideal', 'tiroAlto', 'sinTiroAlto', 'recarga', 'perfora', 'apuntada', 'cargada', 'atraviesaEscudos',
    'tensar', 'largoAlcance', 'emboscada', 'matabestias', 'contraMarcado', 'espaldaDistancia', 'afinidad',   // + las mecánicas de arco (2026-10-11, RASGOS_ARCO)
    'caida', 'apuntadaFirme', 'tiradorApoyo', 'remate', 'primerDisparo', 'puntaDiamante', 'remachadora', 'recuperable', 'cargador', 'dobleCuerda', 'tiroRapido', 'carcajExtra',   // + las de ballesta (2026-10-11)
    'enCuerda', 'encadenar', 'respiracion', 'racha', 'lectura', 'tiroAltoLimpio', 'contraCorre', 'abanico', 'matagente', 'matasobrenatural', 'arcoDuro', 'minimaLarga', 'emboscadaPot', 'emboscadaPdg',   // + las de los arcos Comunes (2026-10-11)
    'golpeGracia', 'tiroVuelo'];   // + Leña al caído y Tiro al vuelo (2026-12-08)
  /* Rasgos de ballesta con el mapa (2026-10-10, dueño; docs/ideas-ballestas.md): **apuntada N** (+N PdG si no te moviste en el turno: el mapa lo
     suma al apuntar), **cargada** (llega cargada: el primer disparo del turno es gratis si no disparaste con ella el turno anterior; ver
     cargadaGratis) y **atraviesaEscudos** (si te paran el disparo con un escudo, el escudo se abolla: 1 stack de Armadura rota; lo hace el mapa). */
  const cargadaGratis = (arma, previos, descargada) => !!(arma && arma.cargada && n(previos) === 0 && !descargada);
  /* Cuánto del Dmg (la Fuerza) suma el daño de un arma (2026-10-09, dueño): cuerpo a cuerpo, entero; un arco, la mitad redondeada para arriba;
     cualquier otra de rango (ballesta, pólvora), nada. `arma` = {armaDeRango, arco} (un ítem). */
  const esArco = arma => !!(arma && arma.armaDeRango && arma.arco);
  /* 🪨 La honda (2026-10-14, dueño: «creemos la categoría honda, un arma de rango contundente con sus propias reglas»; falta auditarla y armar la
     serie del catálogo): no es arco: no tiene tiro alto ni flechas y no hace ataques de oportunidad. Como el arco, no pega de cerca: necesita 2 casilleros
     libres en el medio (HONDA_LIBRES, dueño 2026-12-08; antes le tiraba también al de al lado). Suma el Dmg entero. Su alcance: el promedio de Rango y Fuerza (P198, decidido 2026-12-08: alcanceHonda). */
  const esHonda = arma => !!(arma && arma.armaDeRango && !esArco(arma) && arma.honda);
  const HONDA_RANGO = 0.5;
  /* El alcance de la honda (P198, dueño, 2026-12-08: «la mitad de tu destreza más la mitad de tu fuerza… es directamente la fuerza de tu
     brazo»): el promedio de tu Rango (el de la Destreza, con sus bonos) y tu Fuerza, redondeado para arriba. Sin la Fuerza, el Rango. */
  const alcanceHonda = (rng, fue) => Math.max(1, Math.round((n(rng) + (fue === undefined || fue === null || Number.isNaN(Number(fue)) ? n(rng) : n(fue))) * HONDA_RANGO));
  /* 🪨 Lo que cuesta tirar con la honda: como cualquier arma de su Tipo (5 y 10 con el dado de 10). Probó 3, 6, 9… No2 (dueño, 2026-12-08) y volvió
     el mismo día, al pasar a sumar el Dmg entero: con las dos cosas quedaba estrictamente mejor que una maza. Queda HONDA_COBRO = 0 por si se vuelve. */
  const HONDA_COBRO = 0;
  const cobroDe = arma => recargaDe(arma) || (esHonda(arma) ? HONDA_COBRO : 0);
  // El alcance de un arma de rango a partir del Rango de quien la usa (la honda, la mitad).
  const alcanceArmaRango = (arma, rng, fue) => esHonda(arma) ? alcanceHonda(rng, fue) : Math.max(1, Math.round(n(rng)));
  function dmgDelArma(arma, dmg){
    const v = n(dmg);
    if(!arma || !arma.armaDeRango || esHonda(arma)) return v;   // 🪨 la honda, el Dmg entero (dueño, 2026-12-08: «es la fuerza de tu brazo»)
    return esArco(arma) || naturalADistancia(arma) ? Math.ceil(v / 2) : 0;
  }
  /* 🐝 El arma natural a distancia de una invocación o forma (aguijón lanzado, escupitajo…; dueño, 2026-12-08: «usamos la regla del arco para
     definir los números, pero no es lo mismo que un arco… no necesita un carcaj»): suma la mitad del Dmg, como el arco, sin flechas ni carcaj. */
  const naturalADistancia = arma => !!(arma && arma.armaDeRango && arma.natural && !esArco(arma) && !esHonda(arma));
  /* La Recarga (2026-10-10, dueño; docs/rework-armas-rango.md): la ballesta es lenta — el primer disparo del turno cuesta N No2, el segundo 2N, el
     tercero 3N… (1 = rápida o de repetición, 2 = la común, 3 = de asedio), en vez de Tipo ÷ 2 y después el Tipo. Solo en un arma de rango que no
     sea arco. 0 = sin Recarga (cobra como cualquier arma). El ataque de oportunidad con ella cuesta N (lo de un primer disparo). */
  const RECARGA_NOMBRE = {1: 'rápida', 2: 'común', 3: 'de asedio'};
  function recargaDe(arma){
    if(!arma || !arma.armaDeRango || esArco(arma) || esHonda(arma)) return 0;
    const r = Math.round(n(arma.recarga));
    return r > 0 ? Math.min(5, r) : 0;
  }
  /* La munición especial (2026-10-10, dueño): el arco dispara flechas y la ballesta (un arma con Recarga), virotes. Las dos van en el carcaj
     (`flecha` en el ítem; un virote lleva `flecha.virote = true`) y comparten la mecánica («¿Qué flecha?», Perfora, efectos, daño híbrido). */
  const municionDe = arma => esArco(arma) ? 'flecha' : recargaDe(arma) ? 'virote' : '';
  const esVirote = it => !!(it && it.flecha && it.flecha.virote);
  const sirveLaMunicion = (arma, it) => { const m = municionDe(arma); return !!m && !!(it && it.flecha) && (m === 'virote') === esVirote(it); };
  /* Lo que cuesta el disparo h+1 del turno (h = los ya hechos) con Recarga N: N × (h + 1). Doble cuerda (2026-10-11; corregida por el dueño el
     2026-12-08: «2, 2, 4, 6, 8»): el segundo cuesta como el primero y desde ahí sube de a N (N, N, 2N, 3N…). Tiro rápido (2026-10-11): cada
     disparo más suma 1, no N (N, N+1, N+2…). */
  function recargaCosto(arma, h){
    const rc = cobroDe(arma); if(!rc) return 0;
    const k = Math.max(0, Math.round(n(h))), r = x => arma[x];
    if(r('tiroRapido')) return rc + k;
    if(r('dobleCuerda')) return rc * Math.max(1, k);
    return rc * (k + 1);
  }
  const recargaTxt = (r, arma) => esHonda(arma) ? `Honda: ${[0, 1, 2].map(k => recargaCosto(arma, k)).join(', ')}… No2` : `Recarga ${r}${RECARGA_NOMBRE[r] ? ` (${RECARGA_NOMBRE[r]})` : ''}${arma && (arma.tiroRapido || arma.dobleCuerda) ? (arma.tiroRapido ? ', tiro rápido' : ', doble cuerda') : ''}: ${[0, 1, 2].map(k => arma && cobroDe(arma) === r ? recargaCosto(arma, k) : (k + 1) * r).join(', ')}… No2`;
  // El texto de cuánto Dmg suma («arco: la mitad del Dmg» / «de rango: no suma Dmg»; cuerpo a cuerpo, '').
  const dmgDelArmaTxt = arma => !arma || !arma.armaDeRango ? '' : esArco(arma) ? 'arco: suma la mitad del Dmg' : esHonda(arma) ? 'honda: suma el Dmg entero' : naturalADistancia(arma) ? 'natural a distancia: suma la mitad del Dmg' : 'de rango: no suma Dmg';
  function rasgosDeItem(it){
    const o = {};
    if(!it) return o;
    RASGOS_ARMA.forEach(k => { const v = it[k]; if(v && (typeof v !== 'object' || Object.keys(v).length)) o[k] = typeof v === 'object' ? structuredClone(v) : v; });
    return o;
  }
  /* 🗡 El arma en la mano de un creep o de una invocación (2026-10-22, docs/plan-inventario-creeps.md, paso 1: «la puerta única»). Todo lo que
     necesita su arma (el daño, el peso, los costos, el duelo, el botín…) le pregunta acá, en la forma de un ítem de personaje: nombre, tipoItem,
     tipoDado, peso, danoFijo, danoAmplificado, armaDeRango, mods, efectosGolpe, natural, detalle y sus rasgos sueltos. Sale de lo equipado; sin
     nada en la mano, el ataque sin arma (paso 5, D4). */
  /* Paso 2 (2026-10-22): el arma es un ítem de su lista `equipo` (la misma forma que la mochila de un personaje), el primero equipado que sea un
     arma de verdad (arma_*, con su Tipo o natural; no una varita ni la «segunda arma» de los creeps base, que solo trae bonos). Los campos sueltos
     de antes (armaNombre, armaTipo…) se convirtieron y su lectura se sacó (2026-10-29, dueño: «hacé la limpieza ya»; ver docs/pendientes.md). */
  const esArmaDeMano = it => !!it && it.equipado !== false && /^arma_/.test(String(it.tipoItem || '')) && !it.especial && (n(it.tipoDado) > 0 || it.natural === true);
  // El ítem del arma en su lista (el objeto guardado, para cambiarlo), o null.
  /* ⚔⚔ Dos armas en un creep o una invocación (dueño, 2026-11-03, el W2 Berserker): `armaActiva` (el id del arma con la que ataca ahora; la
     elige el «Atacar con…» de sus Acciones y vuelve a la primera al empezar su turno) decide cuál es «el arma de la mano»: la que usan el daño,
     el costo, el duelo y las habilidades con arma. Sin `armaActiva` (o si ya no la tiene puesta), la primera, como siempre. */
  const armasDeMano = x => Array.isArray(x && x.equipo) ? x.equipo.filter(esArmaDeMano) : [];
  const armaPrincipal = x => { const l = armasDeMano(x); if(!l.length) return null; const act = x && x.armaActiva ? l.find(it => it.id === x.armaActiva) : null; return act || l[0]; };
  /* ⚔⚔ Los bonos de cada arma, con esa arma (dueño, 2026-11-07: «los bonos de más una probabilidad de golpe que te da un arma aplica solo para
     esa arma… para jugadores, para creeps, para invocaciones, para todo»). Tres clases de bono de una pieza de la mano:
     - de ataque (`STATS_DEL_ARMA`): solo al atacar con esa arma (la de la mano: `armaActiva` en creeps e invocaciones; el arma elegida en un personaje);
     - de atajar (`STATS_DE_LA_PIEZA`, Parry y Bloqueo; dueño, 2026-11-07): solo al atajar con esa pieza (arma o escudo), que se elige;
     - el resto (la Iniciativa —dueño, 2026-11-07: «no es algo que afecta el ataque, sino que es algo que afecta solo al principio del combate»—, la
       Evasión, la Defensa, la resistencia a crítico…): siempre, tenga en la mano lo que tenga.
     `fuentesParaStat(x, statId, pieza)`: lo puesto que cuenta para ese stat (creeps e invocaciones; los personajes lo hacen con
     FichaCombate.statParaArma, con la misma lista). `pieza`: el ítem, su id o su nombre; sin pieza, el Parry/Bloqueo cuentan el arma de la mano y
     los escudos (como antes). */
  const STATS_DEL_ARMA = ['pdg', 'crit', 'critpot', 'dmg', 'pdgcontra', 'pdgopor', 'rng', 'rangocasteo'];
  const STATS_DE_LA_PIEZA = ['parry', 'bloqueo'];
  function piezaEnMano(x, pieza){
    if(!pieza) return null;
    const l = (Array.isArray(x && x.equipo) ? x.equipo : []).filter(it => puesto(it) && vaEnLaMano(it));
    if(typeof pieza === 'object') return l.includes(pieza) ? pieza : l.find(it => (pieza.id && it.id === pieza.id) || (!pieza.id && pieza.nombre && it.nombre === pieza.nombre)) || null;
    const s = String(pieza);
    return l.find(it => it.id === s) || l.find(it => it.nombre === s) || null;
  }
  function fuentesParaStat(x, statId, pieza){
    const l = equipoPuesto(x);
    if(STATS_DE_LA_PIEZA.includes(statId)){
      const p = piezaEnMano(x, pieza);
      if(p) return l.filter(it => !vaEnLaMano(it) || it === p);
    }
    if(STATS_DEL_ARMA.includes(statId) || STATS_DE_LA_PIEZA.includes(statId)){ const a = armaPrincipal(x); return l.filter(it => !esArmaDeMano(it) || it === a); }
    return l;
  }
  // Cuántas veces atacó este turno con el arma de la mano: con dos armas, cada una lleva su cuenta (su primer ataque a mitad de precio); con
  // una, la cuenta del turno (`ataquesTurno`), como siempre.
  const ataquesConArmaCreep = x => { const l = armasDeMano(x); if(l.length < 2) return n(x && x.ataquesTurno); const a = armaPrincipal(x); return n(((x && x.ataquesArma) || {})[a && a.id]); };
  // Lo que lleva sin contar el arma de la mano (el escudo, los talismanes, la armadura…): las listas que muestran el equipo y el botín.
  const equipoSinArma = x => { const a = armaPrincipal(x); return (Array.isArray(x && x.equipo) ? x.equipo : []).filter(it => it !== a); };
  // Un ítem de arma con todo lo que las cuentas esperan (sin tocar el guardado: los mods y los efectos son las mismas listas).
  const armaVista = it => ({...it, nombre: it.nombre || '', tipoItem: /^arma_/.test(String(it.tipoItem || '')) ? it.tipoItem : 'arma_1m', tipoDado: n(it.tipoDado) || 8,
    peso: Math.max(1, n(it.peso) || 1), danoFijo: n(it.danoFijo), danoAmplificado: Math.max(0, n(it.danoAmplificado)), armaDeRango: !!it.armaDeRango,
    mods: Array.isArray(it.mods) ? it.mods : [], efectosGolpe: Array.isArray(it.efectosGolpe) ? it.efectosGolpe : [], natural: it.natural === true,
    detalle: it.detalle || '', equipado: true});
  /* ✋ Paso 5 (2026-10-22, D1 y D4): sin nada en la mano (le sacaron el arma, la guardó, nunca tuvo) pega como un personaje sin arma: 1 dado del
     Tipo 4 + su Daño (P150, `FichaCombate.danoSinArmaTxt`); `sinArma: true`, sin nombre (no es un ítem: no se suelta ni va al botín). */
  const TIPO_SIN_ARMA = 4;
  function armaEnMano(x){
    if(!x) return null;
    const it = armaPrincipal(x);
    if(!it || !Object.keys(it).length) return {id: 'arma', ...armaVista({tipoDado: TIPO_SIN_ARMA}), sinArma: true};
    return {id: 'arma', ...armaVista(it)};
  }
  const sinArmaEnMano = x => !!(x && armaEnMano(x).sinArma);
  /* ⚔ Con qué contraataca un creep o una invocación (2026-11-27, solo cuerpo a cuerpo: `sirveParaContra`): la de la mano si sirve; si no, otra de
     sus armas de mano que sirva (→ {sc: con esa en la mano, otra: su id}); sin armas, a puño ({sc}); con solo armas de rango o varitas, null. */
  function contraArmaDe(x){
    if(!x) return {sc: x};
    const mano = armaPrincipal(x);
    if(!mano){
      const otras = (Array.isArray(x.equipo) ? x.equipo : []).filter(it => it && it.equipado !== false && /^arma_/.test(String(it.tipoItem || '')));
      return otras.length && !otras.some(sirveParaContra) ? null : {sc: x};
    }
    if(sirveParaContra(mano)) return {sc: x};
    const otra = armasDeMano(x).find(it => it !== mano && sirveParaContra(it));
    return otra ? {sc: {...x, armaActiva: otra.id}, otra: otra.id} : null;
  }
  const armaDeCombatiente = armaEnMano;   // (el nombre de antes: los mismos datos y más)
  /* 🛡 Paso 3 (2026-10-22, docs/plan-inventario-creeps.md): la Defensa y la Res. a crítico de un creep o una invocación salen EN VIVO de lo que
     tiene equipado (`def` de cada pieza o un mod `def`; los mods `tipo1`…`tipo5`), sumadas a su base (`defensa`, `crit`: lo que se carga a mano).
     Antes se sumaban una vez al equipar (y soltar o levantar algo las dejaba mal). `pasarEquipoVivo` convierte una vez (`equipoVivo`): le resta a
     lo guardado lo mismo que después suma en vivo, así el total no cambia. A las invocaciones el equipo nunca les sumaba Res. a crítico: no se
     les resta (`crit: false`) y desde ahora se la suma. */
  const puesto = it => !!it && it.equipado !== false;
  const defDeItem = it => n(it && it.def) + (Array.isArray(it && it.mods) ? it.mods : []).filter(m => m && m.stat === 'def').reduce((a, m) => a + n(m.val), 0);
  const critDeItem = (it, i) => (Array.isArray(it && it.mods) ? it.mods : []).filter(m => m && m.stat === 'tipo' + (i + 1)).reduce((a, m) => a + n(m.val), 0);
  const defDeEquipo = x => (Array.isArray(x && x.equipo) ? x.equipo : []).filter(puesto).reduce((a, it) => a + defDeItem(it), 0);
  const critDeEquipo = (x, i) => (Array.isArray(x && x.equipo) ? x.equipo : []).filter(puesto).reduce((a, it) => a + critDeItem(it, i), 0);
  /* 🎒 Paso 4 (2026-10-22): un creep o una invocación puede llevar cosas guardadas (`equipado: false`, lo que levantó y no se puso). Solo lo
     puesto da bonos, para, cuenta como talismán o como varita (`equipoPuesto`); lo guardado se suelta igual al morir. */
  const equipoPuesto = x => (Array.isArray(x && x.equipo) ? x.equipo : []).filter(puesto);
  /* 🐺 La Transformación del Summoner (dueño, 2026-12-07: «pelea con lo natural»): mientras tiene el estado `transformado`, sus armas, escudos y
     piezas de armadura no cuentan (ni para pegar, ni para parar, ni sus bonos); lo demás del equipo (anillos, cinturón, mochila…) sigue valiendo.
     El arma natural de su forma (`transformacion: true`) sí. Lo usan FichaCalculo y FichaCombate; lo arma comun/transformacion.js. */
  const FORMA_FUERA_RE = /^(arma_|escudo_|armadura_)|^(cabeza|manos|pies|piernas)$/;
  const transformado = S => !!S && Array.isArray(S.efectos) && S.efectos.some(e => e && e.transformado && e.activo !== false);
  const equipoFueraPorForma = (S, it) => !!it && !it.transformacion && FORMA_FUERA_RE.test(String(it.tipoItem || '')) && transformado(S);
  const puestoSinArma = x => { const a = armaPrincipal(x); return equipoPuesto(x).filter(it => it !== a); };
  const equipoGuardado = x => (Array.isArray(x && x.equipo) ? x.equipo : []).filter(it => it && it.equipado === false);
  const vaEnLaMano = it => /^(arma|escudo)_/.test(String(it && it.tipoItem || ''));
  /* ✋ Cuántas manos ocupa una pieza (2026-11-03): lo de dos manos, 2; lo natural (garras, colmillos), 0; un escudo «atado al antebrazo»
     (`antebrazo`, dueño 2026-11-03: «alguien que tiene dos armas no puede tener escudo, salvo un escudo que se ate en el antebrazo»), 0: se lleva
     con dos armas (P240: ¿también con un arma a dos manos? hoy sí, porque no ocupa la mano); el resto de lo que va en la mano, 1. */
  const manosQueOcupa = it => !it || !vaEnLaMano(it) || it.natural === true || (it.antebrazo && /^escudo_/.test(String(it.tipoItem || ''))) ? 0
    : /_2m$/.test(String(it.tipoItem || '')) ? 2 : 1;
  // Cuántas manos tiene libres (lo natural y el escudo atado al antebrazo no ocupan una mano).
  const manosLibres = x => Math.max(0, 2 - equipoPuesto(x).reduce((a, it) => a + manosQueOcupa(it), 0));
  /* 🎒 Paso 7 (2026-10-22): lo que lleva un creep o una invocación, en tres grupos para los editores: en las manos (sin el arma de la mano, que se
     muestra aparte), puesto (armadura, cabeza…: lo que da bonos) y guardado (no da bonos ni para). */
  function gruposDeEquipo(x){
    const a = armaPrincipal(x), lista = (Array.isArray(x && x.equipo) ? x.equipo : []).filter(Boolean);
    return {manos: lista.filter(it => it !== a && puesto(it) && vaEnLaMano(it)), puesto: lista.filter(it => puesto(it) && !vaEnLaMano(it)),
      guardado: lista.filter(it => !puesto(it))};
  }
  /* Ponerse una pieza guardada (`ponerPieza`) o guardar una puesta (`guardarPieza`). Al ponerse un arma, el arma que tenía en la mano se guarda
     (cambia de arma) y la nueva queda primera en la lista (la que usa); si a la pieza no le alcanzan las manos, se guarda lo de la mano que haga
     falta. Lo natural no ocupa mano ni se guarda. Lo que no va en la mano reemplaza a lo puesto en su mismo lugar (`slotDe`; 'otro' no choca).
     → {pieza, guardados} o null. */
  function ponerPieza(x, id, slotDe){
    const lista = Array.isArray(x && x.equipo) ? x.equipo : null;
    const it = lista && lista.find(e => e && e.id === id);
    if(!it) return null;
    const guardados = [], guardar = e => { e.equipado = false; guardados.push(e); };
    const otros = () => lista.filter(e => e && e !== it && puesto(e) && e.natural !== true);
    const esArma = e => /^arma_/.test(String(e.tipoItem || '')) && !e.especial;
    if(vaEnLaMano(it)){
      // ✋ (2026-11-03, dueño: «los creeps humanoides tienen dos manos, y en esas dos manos pueden tener armas o escudos o armas especiales o
      // talismanes, y escudos en el antebrazo»): ya no guarda las otras armas; solo hace lugar si no le alcanzan las manos (guarda lo último de la mano).
      const manos = manosQueOcupa, ocupaMano = e => manosQueOcupa(e) > 0;   // (el escudo atado al antebrazo no ocupa mano: no se guarda por falta de lugar)
      for(let enMano = otros().filter(ocupaMano); enMano.length && enMano.reduce((s, e) => s + manos(e), 0) + manos(it) > 2; enMano = otros().filter(ocupaMano))
        guardar(enMano[enMano.length - 1]);
      if(esArma(it)){ lista.splice(lista.indexOf(it), 1); lista.unshift(it); }
    }else if(slotDe){
      const s = slotDe(it.tipoItem);
      if(s && s !== 'otro') otros().filter(e => !vaEnLaMano(e) && slotDe(e.tipoItem) === s).forEach(guardar);
    }
    it.equipado = true;
    return {pieza: it, guardados, apagados: apagarArmasFuera(x)};   // 🔥 lo guardado se lleva su Arma elemental (P374)
  }
  /* ✋ Un arma más en la otra mano (2026-11-03): la suma al equipo, puesta, después de la principal (la principal sigue siendo la que usa
     primero). No hace lugar: eso lo decide quien llama con `sobraEnManos`. → el ítem. */
  function sumarArmaEnMano(x, item){
    if(!x || !item) return null;
    x.equipo = Array.isArray(x.equipo) ? x.equipo : [];
    const it = {...structuredClone(item), id: String((item.id && item.id !== 'arma') ? item.id + '-' + Math.random().toString(36).slice(2, 6) : 'arma-' + Math.random().toString(36).slice(2, 9)), equipado: true};
    it.tipoItem = /^arma_/.test(String(it.tipoItem || '')) ? it.tipoItem : 'arma_1m';
    it.tipoDado = n(it.tipoDado) || 8;
    it.peso = Math.max(1, n(it.peso) || 1);
    const i = x.equipo.findIndex(esArmaDeMano);
    if(i >= 0) x.equipo.splice(i + 1, 0, it); else x.equipo.push(it);
    return it;
  }
  /* ✋ ¿Se pasó de manos? (2026-11-03) → {exceso: manos de más (0 si entra), candidatos: lo puesto en la mano que se podría guardar para hacer lugar
     (sin `nuevo` ni lo natural)}. */
  function sobraEnManos(x, nuevo){
    const usadas = equipoPuesto(x).reduce((a, it) => a + manosQueOcupa(it), 0);
    return {exceso: Math.max(0, usadas - 2), candidatos: equipoPuesto(x).filter(e => e !== nuevo && e.natural !== true && manosQueOcupa(e) > 0)};
  }
  function guardarPieza(x, id){
    const it = (Array.isArray(x && x.equipo) ? x.equipo : []).find(e => e && e.id === id);
    if(!it || it.natural === true) return null;
    it.equipado = false;
    return {pieza: it, guardados: [], apagados: apagarArmasFuera(x)};   // 🔥 (P374)
  }
  // 🔁 Sacar una pieza guardada en la pelea (las Acciones de un creep, la Botonera de una invocación): en combate cuesta 1 No2, como equipar a un
  // personaje (IT2.nitrosEquipar; + Extenuado). → {aviso} o {error}.
  const COSTO_SACAR_PIEZA = 1;
  function sacarPieza(x, id, o){
    o = o || {};
    const it = (Array.isArray(x && x.equipo) ? x.equipo : []).find(e => e && e.id === id);
    if(!it || puesto(it)) return {error: 'Ya no la tiene guardada'};
    const costo = o.combate ? conExtenuado(x.estados, COSTO_SACAR_PIEZA) : 0;
    if(costo > n(x.nitros)) return {error: `${x.nombre}: sin No2 — sacar ${it.nombre} cuesta ${costo}`};
    const r = ponerPieza(x, id, o.slotDe);
    if(!r) return {error: 'No se pudo'};
    x.nitros = n(x.nitros) - costo;
    return {aviso: `${x.nombre} saca ${it.nombre}${r.guardados.length ? ` y guarda ${r.guardados.map(e => e.nombre).join(' y ')}` : ''}${costo ? ` (−${costo} No2)` : ''}`,
      apagados: r.apagados || []};   // 🔥 el Arma elemental del arma que guardó (P374): quien llama lo cuenta (armaFueraTxt)
  }
  // Una pieza de creep o de invocación en la forma de un ítem de personaje (la Defensa adentro de los mods), para soltarla en el piso.
  function itemComoDePersonaje(it){
    const o = structuredClone(it || {});
    if(n(o.def)){ o.mods = [{stat: 'def', val: n(o.def)}, ...(Array.isArray(o.mods) ? o.mods.filter(m => m && m.stat !== 'def') : [])]; }
    delete o.def;
    o.equipado = false;
    return o;
  }
  function pasarEquipoVivo(x, o){
    if(!x || n(x.equipoVivo) >= 1) return false;
    // La base no baja de 0: si lo guardado era menos que lo del equipo, ese equipo nunca se le había sumado (un creep armado a mano o por un
    // script) y desde ahora cuenta. (Revisado el 2026-10-22: en «El origen» no hay ninguno así; los totales quedan iguales.)
    x.defensa = Math.max(0, n(x.defensa) - defDeEquipo(x));
    if(!o || o.crit !== false){
      const c = Array.isArray(x.crit) ? x.crit : [];
      x.crit = [0, 1, 2, 3, 4].map(i => Math.max(0, n(c[i]) - critDeEquipo(x, i)));
    }
    x.equipoVivo = 1;
    return true;
  }
  // Ponerle un arma en la mano (un editor, el equipo de un creep base, levantar una): reemplaza a la que tenía. `item` en la forma de un ítem.
  function ponerArma(x, item){
    if(!x) return null;
    x.equipo = Array.isArray(x.equipo) ? x.equipo : [];
    const i = x.equipo.findIndex(esArmaDeMano);   // la nueva ocupa el lugar de la que tenía; si no tenía, va al final
    if(!item){ if(i >= 0) x.equipo.splice(i, 1); apagarArmasFuera(x); return null; }
    const it = {...structuredClone(item), id: String((item && item.id && item.id !== 'arma') ? item.id : 'arma-' + Math.random().toString(36).slice(2, 9)), equipado: true};
    it.tipoItem = /^arma_/.test(String(it.tipoItem || '')) ? it.tipoItem : 'arma_1m';
    it.tipoDado = n(it.tipoDado) || 8;
    it.peso = Math.max(1, n(it.peso) || 1);
    if(i >= 0) x.equipo.splice(i, 1, it); else x.equipo.push(it);
    apagarArmasFuera(x);   // 🔥 la que reemplazó se lleva su Arma elemental (P374)
    return it;
  }
  // Lo que el ataque lleva al duelo por su arma: el bono por la espalda y «no se puede parrear».
  /* 🗡 El ataque de un creep o de una invocación con lo que tiene en la mano (paso 8, 2026-10-22: antes, la misma cuenta en siete archivos).
     `alcance`: lo pone quien llama (CreepCalculo.alcance, InvCalculo.alcance). `armaParaArreglos`: lo mismo para una habilidad «con tu arma»
     (Combatiente.ataqueConArreglos). */
  function ataqueConSuArma(x, tipo, alcance, valorDe){   // `valorDe(stat)`: sus bonos, para lo que suman las maestrías (la Perfora con ballesta, la espalda con punzantes)
    const a = armaEnMano(x);
    return {tipo: tipo || 'normal', armaId: '', ...(armasDeMano(x).length > 1 && a.id ? {armaCreepId: a.id} : {}), armaNombre: a.nombre || '', tipoDado: a.tipoDado, rango: a.armaDeRango, ...(alcance !== undefined ? {alcance} : {}), ...ataqueDeArma(a, valorDe, tipo || 'normal')};
  }
  const armaParaArreglos = x => { const a = armaEnMano(x); return {...a, id: '', nombre: a.nombre || '', rango: a.armaDeRango}; };
  /* 🕳 Salir de abajo de la tierra atacando (dueño, 2026-10-28, P231): solo con un arma cuerpo a cuerpo de Tipo 4 a 10 — no de rango ni especial (varita,
     báculo, orbe). `sirveParaEmerger(item)` (un ítem de inventario o de equipo); `armaParaEmerger(x)` (un creep o una invocación): la de la mano si
     sirve, si no la primera de su equipo que sirva, en el formato de armaParaArreglos; null si no tiene ninguna. */
  /* 💸 Lo que se pagó de verdad por el ataque de un duelo (dueño, 2026-10-28): atacar «de cualquier modo» sin los No2 paga menos que el costo; si el
     duelo se cancela y no cuenta, se devuelve eso, no el costo entero. Vive en `x.pagosDuelo` (dueloId → No2; los últimos 10): un creep o una
     invocación lo llevan ellos; un personaje, en `S.ataquesArma` (se vacía al empezar el turno). `pagoDeDuelo` lo saca: el número, o null si no está. */
  function anotarPagoDuelo(x, dueloId, paga){
    if(!x || !dueloId) return;
    const p = {...(x.pagosDuelo && typeof x.pagosDuelo === 'object' ? x.pagosDuelo : {})};
    delete p[dueloId];
    p[dueloId] = Math.max(0, n(paga));
    const ks = Object.keys(p);
    ks.slice(0, Math.max(0, ks.length - 10)).forEach(k => delete p[k]);
    x.pagosDuelo = p;
  }
  function pagoDeDuelo(x, dueloId){
    const p = x && x.pagosDuelo;
    if(!p || typeof p !== 'object' || !dueloId || !(dueloId in p)) return null;
    const v = Math.max(0, n(p[dueloId])), q = {...p};
    delete q[dueloId];
    x.pagosDuelo = q;
    return v;
  }
  const sirveParaEmerger = it => !!it && !it.armaDeRango && !it.especial && !it.orbe && n(it.tipoDado) >= 4 && n(it.tipoDado) <= 10;
  function armaParaEmerger(x){
    const mano = armaEnMano(x);
    if(mano && !mano.sinArma && sirveParaEmerger(mano)) return armaParaArreglos(x);
    const it = (Array.isArray(x && x.equipo) ? x.equipo : []).find(i => i && i.equipado !== false && /^arma_/.test(String(i.tipoItem || '')) && sirveParaEmerger(i));
    if(!it) return null;
    const a = {id: 'arma', ...armaVista(it)};
    return {...a, id: '', nombre: a.nombre || '', rango: false};
  }
  // ¿Es un efecto de Romper armadura? (el nombre del efecto al golpear: «Rompe armadura», «Rompe armadura x3», «Armadura rota doble»…)
  const esRompeArmadura = e => !!e && /^(romp\w* armadura|arruina armadura|media armadura|armadura rota)/i.test(String(e.nombre || '').trim());
  function ataqueDeArma(arma, valorDe, tipo){   // `valorDe(stat)` y `tipo` ('normal' | 'oportunidad' | 'contra'), opcionales: lo de las maestrías (2026-11-20)
    const o = {};
    if(arma && arma.espalda) o.espalda = arma.espalda;
    if(arma && arma.sinParry) o.sinParry = true;
    if(arma && arma.detalle) o.armaDetalle = String(arma.detalle).slice(0, 400);   // el texto del arma, para el recuadro del duelo (2026-10-15)
    if(esArco(arma)) o.arco = true;   // el mapa pide la distancia mínima del arco al elegir el objetivo (no viaja al duelo)
    if(esHonda(arma)) o.honda = true;   // 🪨 y la de la honda (2 libres, dueño 2026-12-08)
    if(arma && arma.armaDeRango && arma.ideal) o.ideal = arma.ideal;   // la distancia ideal y el tiro alto: los usa el mapa al apuntar
    if(tieneTiroAlto(arma)) o.tiroAlto = true;
    const armaF = arma || {tipoDado: TIPO_SIN_ARMA, sinArma: true};   // 👊 sin arma, el puño (Tipo 4): cuenta para la de punzantes (P260 (4))
    { const pf = n(arma && arma.perfora) + extraFamilia(valorDe, 'perfora', armaF);   // Perfora N del arma (la suma el mapa al daño) + la de la Maestría en ballestas
      if(pf > 0) o.perfora = Math.min(5, Math.round(pf)); }
    { const em = extraFamilia(valorDe, 'espalda', armaF); if(em > 0) o.espaldaMas = Math.min(3, em);   // 🗡 Maestría en armas punzantes: +N PdG por la espalda (lo suma el mapa, espaldaBono)
      const mt = maestriaTxt(valorDe, armaF, tipo); if(mt) o.maestria = mt; }   // lo que se lee en el cuadro del duelo
    if(arma && arma.armaDeRango && n(arma.apuntada) > 0) o.apuntada = Math.min(5, Math.round(n(arma.apuntada)));   // +N PdG si no se movió (el mapa)
    if(arma && arma.armaDeRango && arma.atraviesaEscudos) o.atraviesaEscudos = true;
    // 🛡 Romper armadura de un arma de rango (2026-10-29, dueño): si el disparo lo paran con un escudo, el escudo se lo come (lo aplica el mapa, js/26).
    const rompe = arma && arma.armaDeRango ? (Array.isArray(arma.efectosGolpe) ? arma.efectosGolpe : []).filter(esRompeArmadura) : [];
    if(rompe.length) o.rompeEscudo = rompe.slice(0, 3).map(e => ({nombre: String(e.nombre || 'Rompe armadura').slice(0, 40), caras: Math.max(1, Math.round(n(e.caras)) || 1), exitos: Math.max(1, Math.round(n(e.exitos)) || 1), stacks: Math.max(1, Math.round(n(e.stacks)) || 1)}));
    if(arma && arma.armaDeRango) RASGOS_ARCO.forEach(k => { const v = arma[k]; if(v && (typeof v !== 'object' || Object.keys(v).length)) o[k] = v; });   // las mecánicas de arco: las usa el mapa al apuntar
    return o;
  }
  /* 🏹 Mecánicas de arco (2026-10-11, dueño; docs/ideas-arcos-flechas.md, «Lo que eligió el dueño de la segunda ronda»). Sueltas en el arma (un ítem,
     también el de un creep o una invocación); valen en cualquier arma de rango. Las suma el mapa al apuntar (vtt-hexgrid/js/35-arcos.js):
     - tensar N: al disparar se puede pagar TENSAR_NO2 No2 más → +N PdG (se elige en cada disparo).
     - largoAlcance N: se puede disparar hasta LARGO_ALCANCE_MAX casilleros más allá del alcance, con −N PdG por cada uno de más.
     - emboscada N: el primer disparo de ese tirador desde que el mapa pasó a combate, Crítico frecuente +N.
     - matabestias N: +N de daño contra una bestia (el tipo de criatura del creep).
     - contraMarcado N: +N PdG contra un objetivo Marcado.
     - espaldaDistancia {pdg, fijo}: si todos los casilleros que cruza el disparo están en el punto ciego del objetivo (no hace falta sigilo).
     - afinidad: +1 a cada dado de daño elemental de las flechas especiales. */
  const RASGOS_ARCO = ['tensar', 'largoAlcance', 'emboscada', 'matabestias', 'contraMarcado', 'espaldaDistancia', 'afinidad',
    // 🎯 Las de ballesta (2026-10-11, dueño; docs/ideas-ballestas.md, «Lo que eligió el dueño»), también para cualquier arma de rango:
    // caida N (más allá del alcance, hasta LARGO_ALCANCE_MAX, −N de DAÑO por casillero de más), apuntadaFirme N (+N PdG si no se movió ni este
    // turno ni el anterior), tiradorApoyo N (+N PdG contra un rival pegado a un aliado tuyo), remate N (Crítico frecuente +N contra un Sentado o
    // Inmovilizado), primerDisparo (el primer disparo del combate, +1 dado), puntaDiamante (contra Defensa 10 o más (era 12 hasta el 2026-12-08, dueño), Perfora +2), remachadora
    // (cada golpe seguido al mismo blanco, Perfora +1, hasta +3; errar lo vuelve a 0), recuperable (el virote especial que erra no se rompe contra
    // un obstáculo) y cargador N (los N primeros virotes especiales del combate no cobran su No2).
    // 🏹 Las de los arcos Comunes (2026-10-11, dueño; docs/ideas-arcos-flechas.md, «Pautas del dueño»): enCuerda (Flecha en la cuerda: si no disparó
    // el turno anterior, el primer disparo −1 No2) y encadenar (si el disparo anterior del turno pegó, el siguiente −1 No2) — los dos en el costo
    // (ahorroArco); respiracion (+2 PdG al primer disparo del turno, −2 a los siguientes), racha (después de un crítico, el próximo disparo del turno
    // Crítico frecuente +1), lectura N (+1 PdG por cada golpe seguido al mismo blanco, hasta +N — Común 1, Buena 2, Rara 3, dueño 2026-10-11; `true` = 3; errar lo vuelve a 0), tiroAltoLimpio (el tiro alto no
    // resta PdG), contraCorre N (+N PdG contra un rival que se movió 3+ casilleros en su último turno completo), abanico (+1 PdG si cambia de blanco en el turno),
    // matagente / matasobrenatural N (+N de daño contra humanos y humanoides / no-muertos, demonios e interdimensionales: «Contra lo sobrenatural», dueño 2026-10-11), arcoDuro N (−2 PdG si la Fuerza es menor que N),
    // minimaLarga (necesita 2 casilleros libres) y emboscadaPot / emboscadaPdg N (la Emboscada también da Crítico potente o PdG).
    'enCuerda', 'encadenar', 'respiracion', 'racha', 'lectura', 'tiroAltoLimpio', 'contraCorre', 'abanico', 'matagente', 'matasobrenatural', 'arcoDuro', 'minimaLarga', 'emboscadaPot', 'emboscadaPdg',
    'caida', 'apuntadaFirme', 'tiradorApoyo', 'remate', 'primerDisparo', 'puntaDiamante', 'remachadora', 'recuperable', 'cargador',
    // 🎯 golpeGracia N, «Leña al caído» (dueño, 2026-12-08, ballestas Buenas): +N de daño contra un objetivo con la mitad de la vida o menos (el mapa la mira: js/35).
    'golpeGracia',
    // 🕊 tiroVuelo N, «Tiro al vuelo» (dueño, 2026-12-08, arcos): +N PdG contra lo que vuela o levita (el mapa la mira: js/35).
    'tiroVuelo'];
  const LARGO_ALCANCE_MAX = 4, TENSAR_NO2 = 1;
  // Largo alcance: el objetivo más allá del alcance (hasta LARGO_ALCANCE_MAX de más) → {extra, pdg} (pdg negativo); si no corresponde, null.
  function largoAlcance(arma, distancia, alcance){
    const pen = Math.round(n(arma && arma.largoAlcance)), extra = Math.round(n(distancia)) - Math.round(n(alcance));
    if(!(pen > 0) || extra <= 0 || extra > LARGO_ALCANCE_MAX) return null;
    return {extra, pdg: -pen * extra};
  }
  // Hasta dónde brillan los objetivos al apuntar: el alcance, y con Largo alcance LARGO_ALCANCE_MAX más.
  const alcanceMaximo = (arma, alcance) => Math.round(n(alcance)) + (n(arma && arma.largoAlcance) > 0 || n(arma && arma.caida) > 0 ? LARGO_ALCANCE_MAX : 0);
  // Alcance con caída (ballesta): el objetivo más allá del alcance (hasta LARGO_ALCANCE_MAX) → {extra, fijo} (fijo negativo); si no, null.
  function caidaDano(arma, distancia, alcance){
    const pen = Math.round(n(arma && arma.caida)), extra = Math.round(n(distancia)) - Math.round(n(alcance));
    if(!(pen > 0) || extra <= 0 || extra > LARGO_ALCANCE_MAX) return null;
    return {extra, fijo: -pen * extra};
  }
  const PUNTA_DIAMANTE_DEF = 10, PUNTA_DIAMANTE_PERFORA = 2, REMACHADORA_MAX = 3;
  // Afinidad elemental: los efectos de una flecha especial con su dado de daño elemental +1.
  const afinidadEfectos = efectos => (efectos || []).map(e => e && e.danoMagico && String(e.dado || '').trim() ? {...e, dado: `${String(e.dado).replace(/\s+/g, '')}+1`} : e);
  // El texto corto de las mecánicas de arco de un arma (para ItemCorto).
  function arcoRasgosTxt(it){
    if(!it || !it.armaDeRango) return [];
    const p = [], r = k => Math.round(n(it[k])), es = it.espaldaDistancia || {};
    if(r('tensar') > 0) p.push(`Tensar +${r('tensar')} PdG (+${TENSAR_NO2} No2)`);
    if(r('largoAlcance') > 0) p.push(`Largo alcance −${r('largoAlcance')} PdG por casillero`);
    if(r('emboscada') > 0) p.push(`Emboscada: Crítico frecuente +${r('emboscada')}`);
    if(r('matabestias') > 0) p.push(`Matabestias +${r('matabestias')} de daño`);
    if(r('contraMarcado') > 0) p.push(`Contra el Marcado +${r('contraMarcado')} PdG`);
    if(n(es.pdg) > 0 || n(es.fijo) > 0) p.push(`Espalda a distancia: ${[n(es.pdg) > 0 ? `+${Math.round(n(es.pdg))} PdG` : '', n(es.fijo) > 0 ? `+${Math.round(n(es.fijo))} de daño` : ''].filter(Boolean).join(', ')}`);
    if(it.afinidad) p.push('Afinidad especial');
    if(r('caida') > 0) p.push(`Alcance con caída: −${r('caida')} de daño por casillero de más`);
    if(r('apuntadaFirme') > 0) p.push(`Apuntada firme +${r('apuntadaFirme')}`);
    if(r('tiradorApoyo') > 0) p.push(`Tirador de apoyo +${r('tiradorApoyo')} PdG`);
    if(r('remate') > 0) p.push(`Remate: Crítico frecuente +${r('remate')}`);
    if(r('tiroVuelo') > 0) p.push(`Tiro al vuelo: +${r('tiroVuelo')} PdG contra lo que vuela o levita`);
    if(r('golpeGracia') > 0) p.push(`Leña al caído: +${r('golpeGracia')} de daño contra la mitad de la vida o menos`);
    if(it.primerDisparo) p.push('Primer disparo: +1 dado');
    if(it.puntaDiamante) p.push('Punta de diamante');
    if(it.remachadora) p.push('Remachadora');
    if(it.recuperable) p.push('Virote recuperable');
    if(r('cargador') > 0) p.push(esArco(it) && r('cargador') === 1 ? 'Flecha de más' : `Cargador ${r('cargador')}`);
    if(r('carcajExtra') > 0) p.push(`Carcaj integrado +${r('carcajExtra')}`);
    if(it.dobleCuerda) p.push('Doble cuerda');
    if(it.tiroRapido) p.push('Tiro rápido');
    if(it.enCuerda) p.push('Flecha en la cuerda');
    if(it.encadenar) p.push('Encadenar');
    if(it.respiracion) p.push('Respiración contenida');
    if(it.racha) p.push('Racha');
    if(it.lectura) p.push(`Lectura del viento (hasta +${it.lectura === true ? 3 : r('lectura')} PdG)`);
    if(it.tiroAltoLimpio) p.push('Tiro alto sin castigo');
    if(r('contraCorre') > 0) p.push(`Blanco en movimiento +${r('contraCorre')} PdG`);
    if(it.abanico) p.push('Abanico');
    if(r('matagente') > 0) p.push(`Contra humanos +${r('matagente')} de daño`);
    if(r('matasobrenatural') > 0) p.push(`Contra lo sobrenatural +${r('matasobrenatural')} de daño`);
    if(r('arcoDuro') > 0) p.push(`Arco duro (Fuerza ${r('arcoDuro')})`);
    if(it.minimaLarga) p.push('Mínima más larga');
    if(r('emboscadaPot') > 0) p.push(`Emboscada: Crítico potente +${r('emboscadaPot')}`);
    if(r('emboscadaPdg') > 0) p.push(`Emboscada: PdG +${r('emboscadaPdg')}`);
    return p;
  }
  /* Apuntar (Shooter, 2026-10-11, decisiones del dueño): el estado «Apuntando» con X stacks (X SP y X No2, X ≤ 3) le suma al PRÓXIMO disparo con un
     arma a distancia +X PdG y Crítico potente +2X (2026-11-05; tope +6), aunque sea en otro turno (no vence: se gasta al disparar); se suma con Tensar. Lo hace el mapa (js/35). */
  const APUNTANDO = 'Apuntando';
  const apuntandoX = estados => { const e = (estados || []).find(x => x && x.activo !== false && x.nombre === APUNTANDO); return e ? Math.max(1, Math.min(4, Math.round(n(e.stacks)) || 1)) : 0; };   // hasta 4 con el nivel 2 (P469)
  const lecturaTope = arma => !arma || !arma.lectura ? 0 : arma.lectura === true ? 3 : Math.max(0, Math.round(n(arma.lectura)));   // Lectura del viento: hasta +N
  /* La distancia ideal de un arma de rango (sweet spot, 2026-10-09, dueño): `ideal = {donde: 'cerca' | 'medio' | 'lejos' | 'franja', ancho,
     desde, hasta, pdg, crit, critpot, fijo, ignora}`. «Cerca» = justo después de la distancia mínima; «medio» = la mitad del alcance; «lejos» = las
     últimas casillas del alcance (se mueven con el Rango de quien la usa); «franja» = de `desde` a `hasta`. El objetivo adentro → el bono del tiro.
     Ubicarse cuesta No2: es el balance (dueño).
     2026-10-11 (dueño): «cerca» = a 3 o 4 casilleros (a 2 era demasiado); «medio» = una franja en el medio, entre la distancia mínima y el alcance;
     «lejos» = los 3 últimos casilleros del alcance, nunca antes del 8 (con mucho alcance, la franja se corre con él). El ancho solo cuenta en «medio». */
  const IDEAL_DONDE = {cerca: 'cerca', medio: 'a media distancia', lejos: 'lejos', franja: 'en una franja fija'};
  const IDEAL_CERCA = [3, 4], IDEAL_LEJOS_ANCHO = 3, IDEAL_LEJOS_MIN = 8;
  function franjaIdeal(ideal, alcance){
    if(!ideal) return null;
    const min = ARCO_LIBRES + 1, ancho = Math.max(1, Math.round(n(ideal.ancho) || 2)), al = Math.max(min, Math.round(n(alcance)));
    if(ideal.donde === 'franja') return {desde: Math.max(1, Math.round(n(ideal.desde))), hasta: Math.max(Math.round(n(ideal.desde)), Math.round(n(ideal.hasta)))};
    if(ideal.donde === 'lejos') return {desde: Math.min(al, Math.max(IDEAL_LEJOS_MIN, al - IDEAL_LEJOS_ANCHO + 1)), hasta: al};
    if(ideal.donde === 'medio'){ const c = Math.round((min + al) / 2), d = Math.max(min, c - Math.floor((ancho - 1) / 2)); return {desde: d, hasta: d + ancho - 1}; }
    return {desde: Math.max(min, IDEAL_CERCA[0]), hasta: Math.max(min, IDEAL_CERCA[0]) + IDEAL_CERCA[1] - IDEAL_CERCA[0]};   // cerca: a 3 o 4
  }
  const BONOS_IDEAL = ['pdg', 'crit', 'critpot', 'fijo', 'ignora'];
  // El bono del tiro si el objetivo está en la distancia ideal (o null): {pdg, crit, critpot, fijo, ignora, motivo}.
  function bonoIdeal(arma, distancia, alcance){
    const id = arma && arma.ideal, f = franjaIdeal(id, alcance), d = n(distancia);
    if(!f || d < f.desde || d > f.hasta) return null;
    const o = {motivo: 'distancia ideal'};
    BONOS_IDEAL.forEach(k => { if(n(id[k])) o[k] = Math.round(n(id[k])); });
    return Object.keys(o).length > 1 ? o : null;
  }
  function idealTxt(ideal){
    if(!ideal) return '';
    const b = [n(ideal.pdg) ? `PdG +${n(ideal.pdg)}` : '', n(ideal.crit) ? `Crítico frecuente +${n(ideal.crit)}` : '', n(ideal.critpot) ? `Crítico potente +${n(ideal.critpot)}` : '',
      n(ideal.fijo) ? `+${n(ideal.fijo)} de daño` : '', n(ideal.ignora) ? `ignora ${n(ideal.ignora)} de Res. crítico` : ''].filter(Boolean).join(', ');
    const donde = ideal.donde === 'franja' ? `de ${n(ideal.desde)} a ${n(ideal.hasta)} casilleros`
      : ideal.donde === 'medio' ? `a media distancia (franja de ${Math.max(1, Math.round(n(ideal.ancho) || 2))})`
      : ideal.donde === 'lejos' ? `lejos (los ${IDEAL_LEJOS_ANCHO} últimos casilleros de tu alcance, desde ${IDEAL_LEJOS_MIN})` : `cerca (a ${IDEAL_CERCA[0]} o ${IDEAL_CERCA[1]} casilleros)`;
    return `Distancia ideal ${donde}: ${b || 'sin bono'}`;
  }
  // El tiro alto (2026-10-09, dueño): pasa por encima de los tokens del medio (no de los Sólidos), con el objetivo a TIRO_ALTO_MIN o más y PdG −2.
  const TIRO_ALTO_MIN = 4, TIRO_ALTO_PDG = -2;
  // Todos los arcos lo tienen (mecánica de firma, dueño 2026-10-09) salvo que el arco traiga `sinTiroAlto` (una debilidad que lo abarata); otra
  // arma de rango, solo si trae `tiroAlto`.
  const tieneTiroAlto = arma => !!(arma && arma.armaDeRango && (esArco(arma) ? !arma.sinTiroAlto : arma.tiroAlto));
  /* El arco y la distancia (2026-10-09, dueño; P183 abierta para la mesa): con el arco hacen falta al menos ARCO_LIBRES casilleros libres entre
     el arquero y el objetivo (el objetivo a ARCO_LIBRES + 1 o más), no se pega cuerpo a cuerpo y no se hacen ataques de oportunidad.
     2026-10-10 (dueño): 1 casillero libre — el arco no pega al lado, pero a 2 sí (antes eran 2 libres: objetivo a 3 o más). */
  const ARCO_LIBRES = 1;
  // Mínima más larga (2026-10-11): ese arco necesita 2 casilleros libres.
  /* 🪨 La honda también (dueño, 2026-12-08): «necesita 2 espacios libres para pegar; a partir del tercer anillo puede pegar» (HONDA_LIBRES). Sirve
     para el ítem y para el `ataque` del mapa (los dos traen `arco` / `honda`; el ataque no trae armaDeRango). Sin mínima, 0. */
  const HONDA_LIBRES = 2;
  const arcoLibres = arma => !arma ? ARCO_LIBRES : arma.honda && !arma.arco ? HONDA_LIBRES : arma.minimaLarga ? 2 : ARCO_LIBRES;
  const arcoLibresTxt = arma => arcoLibres(arma) === 1 ? '1 casillero libre' : `${arcoLibres(arma)} casilleros libres`;
  const tieneMinima = arma => !!(arma && (arma.arco || arma.honda));   // el arco y la honda no pegan de cerca
  const arcoMuyCerca = (arma, distancia) => tieneMinima(arma) && n(distancia) <= arcoLibres(arma);
  // Lo que se ahorra en No2 un disparo con Flecha en la cuerda o Encadenar (2026-10-11): previos = los disparos de ese turno con esa arma;
  // descargada = disparó con ella el turno anterior; pego = el disparo anterior de este turno pegó.
  function ahorroArco(arma, previos, descargada, pego){
    if(!arma) return 0;
    const r = k => arma[k];
    return (r('enCuerda') && n(previos) === 0 && !descargada ? 1 : 0) + (r('encadenar') && n(previos) > 0 && pego ? 1 : 0);
  }
  const sirveDeOportunidad = arma => !esArco(arma) && !esHonda(arma);   // ni el arco ni la honda (2026-10-14)
  // Costos con los rasgos: el primer ataque del turno con el arma (ahorroNitros) y el ataque de oportunidad (oporGratis).
  // `valorDe(stat)` (opcional): los bonos de quien ataca — 🪓 Maestría en hachas (2026-11-20): desde el segundo ataque del turno con el hacha, N No2 menos.
  const costoConAhorro = (costo, arma, previos, valorDe) => Math.max(0, costo - (n(previos) === 0 ? n(arma && arma.ahorroNitros) : extraFamilia(valorDe, 'ahorro', arma)));
  const costoEspecial = (tipoDado, arma, tipo) => tipo === 'oportunidad' && arma && arma.oporGratis ? 0 : cobroDe(arma) || costoPrimerAtaque(tipoDado);
  const RE_IGNORA_CRIT = /^ignora\s+(\d+)\s+de\s+res/i;
  const esEfectoIgnora = e => RE_IGNORA_CRIT.test(String((e && e.nombre) || '').trim());
  /* 🩹 Resistencia a crítico según la vida (2026-11-05, dueño: pasivas «Mañas de sobreviviente» y «Contra las cuerdas»): `mitad` puntos a todos los
     Tipos con la vida a la mitad o menos; `cuarto` puntos más con menos de un cuarto. Se suman (bajo ¼ valen las dos). Vida en 0 o sin máximo: nada. */
  /* 🔨 Ungüento del herrero (2026-11-05, dueño: «que no quite la armadura rota, sino que repare un punto de armadura rota»): saca `q` stacks del
     estado «Armadura rota» (creeps; y el sistema viejo de la ficha). Devuelve {estados, r} con los stacks reparados. */
  function repararArmRotaEstados(estados, q){
    let falta = Math.max(0, Math.round(n(q))), r = 0;
    const out = [];
    (estados || []).forEach(e => {
      if(falta > 0 && e && e.activo !== false && e.nombre === 'Armadura rota'){
        const st = Math.max(1, Math.round(n(e.stacks)) || 1), saca = Math.min(st, falta);
        falta -= saca; r += saca;
        if(st - saca > 0) out.push({...e, stacks: st - saca});
        return;
      }
      out.push(e);
    });
    return {estados: out, r};
  }
  function resCritPorVida(mitad, cuarto, hp, hpMax){
    const h = n(hp), M = n(hpMax);
    if(!(M > 0) || !(h > 0)) return 0;
    return (h * 2 <= M ? Math.max(0, n(mitad)) : 0) + (h * 4 < M ? Math.max(0, n(cuarto)) : 0);
  }
  function ignoraResistCritArma(arma){
    if(!arma) return 0;
    const viejo = (arma.efectosGolpe || []).reduce((a, e) => { const m = RE_IGNORA_CRIT.exec(String((e && e.nombre) || '').trim()); return a + (m ? n(m[1]) : 0); }, 0);
    return Math.max(0, Math.round(n(arma.ignoraResistCrit) + viejo));
  }
  // El menú «¿Qué ataque es?» (los tres botones), igual en todas las pantallas. o = {nombre, normal, primero, especial, attr, ref,
  // primeroTxt?, siguienteTxt?}: `attr` = el data-atributo de los botones, `ref` lo que va después de «tipo:».
  function menuTipoAtaqueHtml(o){
    const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const b = (tipo, txt) => `<button class="btn" ${o.attr}="${tipo}:${e(o.ref)}" style="width:100%">${txt}</button>`;
    const rc = cobroDe(o.arma);   // una ballesta: su Recarga; la honda, 3, 6, 9 (o.arma, opcional)
    return `<div class="hint">${e(o.nombre)}</div>
    ${b('normal', `⚔ Ataque normal — ${n(o.normal)} No2<br><span class="hint">${rc ? e(recargaTxt(rc, o.arma)) : o.primero ? (o.primeroTxt || 'primer ataque del turno (Tipo ÷ 2)') : (o.siguienteTxt || 'Tipo completo (ya atacó este turno)')}</span>`)}
    ${b('oportunidad', `🏃 Ataque de oportunidad — ${n(o.especialOpor ?? o.especial)} No2<br><span class="hint">${o.especialOpor === 0 ? 'gratis con esta arma' : rc ? `lo de un primer disparo (Recarga ${rc})` : 'siempre Tipo ÷ 2'}; no suma al conteo de ataques</span>`)}
    ${b('contra', `↩ Contraataque — ${n(o.especial)} No2<br><span class="hint">con la habilidad Contraataque o la pasiva Devolver gentileza; siempre Tipo ÷ 2; no suma al conteo de ataques</span>`)}`;
  }
  // `arma` (opcional): con Recarga, el disparo cuesta Recarga × (los ya hechos + 1).
  function costoAtaque(tipo, ataquesPrevios, arma){ const rc = cobroDe(arma); if(rc) return recargaCosto(arma, ataquesPrevios); return n(ataquesPrevios) === 0 ? costoPrimerAtaque(tipo) : n(tipo); }
  // Cuántos ataques alcanzan con esos No2 (el primero a mitad de precio, los demás completos; con Recarga, N, 2N, 3N…).
  function ataquesPosibles(tipo, nitros, arma){
    const rc = cobroDe(arma);
    if(rc){ let k = 0, g = 0; while(g + recargaCosto(arma, k) <= n(nitros)){ g += recargaCosto(arma, k); k++; } return k; }
    const t = n(tipo), p = costoPrimerAtaque(t); return n(nitros) < p ? 0 : 1 + (t > 0 ? Math.floor((n(nitros) - p) / t) : 0);
  }

  // El Parry cuesta siempre 1 No2, con cualquier arma o escudo (2026-09-26, dueño). Sin arma ni escudo no se puede (P121).
  /* 🚷 Modo narrativo (dueño, 2026-11-11, corregido el mismo día: «yo quiero que sí pueda mover el token; a lo sumo que le aparezca una
     notificación: está inmovilizado, ¿mover igual? sí»): fuera del combate moverse no cobra No2 y nada frena; si el token tiene un estado que
     traba el movimiento (Inmovilizado —también la Prisión de hielo—, Sentado, Stun / Sueño, Congelado), al soltarlo el mapa pregunta «¿Moverlo
     igual?» (vtt-hexgrid/js/06). Rengo no cambia nada. Devuelve el nombre del estado, o '' si no hay ninguno. */
  // 🕶 Una tirada por paso en la zona de alerta (dueño, 2026-11-11): el paso siguiente de la misma caminata, o null (lo descubrieron o no quedan).
  function sigiloPasoSiguiente(paso, pasos, detectado){
    const p = Math.max(1, Math.round(n(paso)) || 1), t = Math.max(1, Math.round(n(pasos)) || 1);
    return !detectado && p < t ? p + 1 : null;
  }
  const TRABA_NARRATIVO = /^(inmovilizado|sentado|stun|sue[nñ]o|dormido|congelado)$/i;
  function trabaNarrativo(estados){
    const e = (Array.isArray(estados) ? estados : []).find(x => x && x.activo !== false
      && (x.inmovilizado || x.sentado || x.stun || x.sueno || TRABA_NARRATIVO.test(String(x.nombre || '').trim())));
    return e ? String(e.nombre || 'un estado').trim() : '';
  }
  function costoParry(){ return 1; }
  /* ⚖ Recargo del sobrepeso (dueño, 2026-11-11: «el sobrepeso también te debe cobrar un nitro más para tirar parry, dodge roll, o parar
     proyectiles con un escudo»): +1 No2 fijo, te pases lo que te pases («es correcto, por ahora»). El Parry pasa de 1 a 2 (también «Poner escudo»
     contra un disparo, que es un Parry), el primer Parry con Parada fácil cuesta 1 (solo el recargo: «el escudo te ahorra el Parry, pero el peso lo
     seguís cargando») y el dodge roll cuesta lo de moverse + 1. La Evasión sigue con lo suyo (−1 por punto de más, o 1 No2 para evitarlo). */
  const SOBREPESO_RECARGO = 1;
  function recargoSobrepeso(sobre){ return n(sobre) > 0 ? SOBREPESO_RECARGO : 0; }
  function costoParrySobrepeso(gratis, sobre){ return (gratis ? 0 : costoParry()) + recargoSobrepeso(sobre); }
  // «2 No2 (1 + 1 por sobrepeso)», «gratis (Parada fácil)», «1 No2 (Parada fácil + 1 por sobrepeso)».
  function costoParryTxt(gratis, sobre, extenuado){
    const r = recargoSobrepeso(sobre), ex = n(extenuado), base = gratis ? 0 : costoParry(), tot = base + r + ex;
    if(!tot) return 'gratis (Parada fácil)';
    const partes = [gratis ? 'Parada fácil' : String(base), ...(r ? [`${r} por sobrepeso`] : []), ...(ex ? [`${ex} por Extenuado`] : [])];
    return partes.length > 1 ? `${tot} No2 (${partes.join(' + ')})` : `${tot} No2`;
  }
  /* ⚖ La cuenta y el cartel del sobrepeso (2026-11-23, dueño, P312): lo equipado + cada ranura de más de la mochila (pesa 1) contra la Carga máxima.
     `cuenta` = {peso, ranuras, crg}. sobrepesoCuentaTxt → «tu equipo pesa 7 + 4 ranuras de más en la mochila = 11; tu Carga máxima es 8».
     sobrepesoCartel(s, cuenta) → el texto del cartel «⚖ Tenés sobrepeso» (todo lo que implica). conSobrepesoIni(r, s): la tirada de Iniciativa con el
     sobrepeso restado al resultado («1d6 −3 sobrepeso»), como conIniFijo. Regla nueva del mismo día: cada punto de sobrepeso resta 1 a la Iniciativa. */
  function sobrepesoCuentaTxt(cuenta){
    const c = cuenta || {}, peso = Math.round(n(c.peso) * 100) / 100, r = Math.round(n(c.ranuras)), crg = Math.round(n(c.crg) * 100) / 100;
    return r > 0 ? `tu equipo pesa ${peso} + ${r} ranura${r === 1 ? '' : 's'} de más en la mochila = ${Math.round((peso + r) * 100) / 100}; tu Carga máxima es ${crg}`
      : `tu equipo pesa ${peso}; tu Carga máxima es ${crg}`;
  }
  function sobrepesoCartel(s, cuenta){
    const v = Math.round(n(s) * 100) / 100;
    return `Te pasás por ${v}: ${sobrepesoCuentaTxt(cuenta)}.

Mientras tengas sobrepeso:
• Evasión: −${v} al tirarla, o pagás 1 No2 para tirarla sin penalidad.
• Parry y «Poner escudo»: +1 No2 (cuestan 2; con Parada fácil, 1).
• Dodge roll: lo de moverte + 1 No2.
• Iniciativa: −${v} a tu tirada. En combate, tu número en el orden de turnos se ajusta solo; tu lugar se reacomoda al pasar de ronda.

Para sacártelo: sacate equipo pesado o hacé lugar en la mochila (cada ranura de más pesa 1).`;
  }
  /* ⚖ ¿Qué cartel le toca a esta pantalla? (2026-11-23, dueño, P313: «el cartel sale solo en la pantalla donde se hizo el cambio»; «cartel "ya no
     tenés sobrepeso" cuando se va»). `antes` y `ahora` = el resumen público del personaje (comun/ficha-resumen.js: `sobre`, `sobreCuenta`, `pantalla`
     = {id, uid} de la pantalla que lo guardó). `o.yo` = el id de esta pantalla (window.FICHA_PANTALLA); `o.dueno` = el uid del dueño del personaje;
     `o.deOtro` = esta pantalla también muestra lo que guardó OTRA persona (el GM, otro jugador): el mapa sí, la ficha suelta no (así sale una sola vez).
     → {titulo, texto, sube, se} o null (no cambió, o no es de esta pantalla). */
  function sobrepesoAviso(antes, ahora, o){
    o = o || {};
    if(!antes || !ahora || antes.sobre === undefined || ahora.sobre === undefined) return null;
    const a = Math.max(0, Math.round(n(antes.sobre) * 100) / 100), s = Math.max(0, Math.round(n(ahora.sobre) * 100) / 100);
    if(a === s) return null;
    const p = ahora.pantalla || {};
    const mia = p.id ? p.id === o.yo : true;
    const otro = !!(o.deOtro && p.uid && o.dueno && p.uid !== o.dueno);
    if(!mia && !otro) return null;
    const nombre = o.nombre ? `${o.nombre}: ` : '';
    const may = t => o.nombre ? t : t.charAt(0).toUpperCase() + t.slice(1);   // «Tenés sobrepeso» sin nombre delante
    if(s > a) return {sube: true, titulo: nombre + may(a > 0 ? `tu sobrepeso subió (${a} → ${s})` : 'tenés sobrepeso'), texto: sobrepesoCartel(s, ahora.sobreCuenta)};
    const fue = antes.sobreCuenta ? `Antes: ${sobrepesoCuentaTxt(antes.sobreCuenta).replace('tu equipo pesa', 'tu equipo pesaba').replace('tu Carga máxima es', 'tu Carga máxima era')} (te pasabas por ${a}).` : `Antes te pasabas por ${a}.`;
    const ya = ahora.sobreCuenta ? `Ahora: ${sobrepesoCuentaTxt(ahora.sobreCuenta)}.` : '';
    if(s === 0) return {se: true, titulo: nombre + may('ya no tenés sobrepeso'), texto: `${fue}
${ya}

Recuperás:
• la Evasión sin el −${a} (ni pagar 1 No2 para evitarlo);
• el Parry, «Poner escudo» y el dodge roll sin el +1 No2;
• la Iniciativa sin el −${a}. En combate, tu número se ajusta solo; tu lugar se reacomoda al pasar de ronda.`};
    return {titulo: nombre + may(`tu sobrepeso bajó (${a} → ${s})`), texto: `${fue}
${ya}

Sigue: Evasión −${s} al tirarla (o 1 No2), Iniciativa −${s} (tu lugar se reacomoda al pasar de ronda) y +1 No2 al Parry, «Poner escudo» y el dodge roll.`};
  }
  function conSobrepesoIni(r, s){
    const v = Math.round(n(s));
    if(!r || !(v > 0)) return r;
    return {...r, formula: `${r.formula} −${v} sobrepeso`, mod: n(r.mod) - v, total: n(r.total) - v,
      ...(r.ventaja ? {ventaja: {...r.ventaja, total: n(r.ventaja.total) - v, elegido: n(r.ventaja.elegido) - v}} : {}),
      estados: [...(Array.isArray(r.estados) ? r.estados : []), {n: `Sobrepeso −${v}`, p: 'debuff'}]};
  }
  /* Escudos de Buena calidad (2026-10-06, dueño: «programá todas las mecánicas nuevas»). Parada fácil: el primer Parry de cada turno no cuesta
     No2 (`paradafacil`; la marca del turno la lleva cada uno). Bloqueo firme: +N al Bloqueo contra el primer golpe que recibe en el turno
     (`bloqueofirme`; la marca es la misma de la Defensa contra el primer golpe). valorDe(stat) → el valor de ese stat de quien se defiende. */
  function parryGratis(valorDe, usado){ return !usado && n(valorDe('paradafacil')) > 0; }
  function bloqueoFirme(valorDe, yaRecibio){ return yaRecibio ? 0 : Math.max(0, Math.round(n(valorDe('bloqueofirme')))); }
  // Un escudo de verdad (para el Muro de escudos): un ítem de la ranura de escudo que no es un orbe.
  const esEscudo = it => !!it && /^escudo/.test(String(it.tipoItem || '')) && !it.orbe;
  // El orbe salvaje al usar una varita, con el d6 ya tirado: el Común, con 1 te hace 1 de daño y con 6 sale doble; el domado (Buena calidad,
  // `orbeSalvaje: 'domado'`), con 1 no pasa nada y con 5 o 6 sale doble.
  // El Orbe salvaje (2026-10-18, dueño): con cualquier daño especial. d6: con 1 el daño que le hacés al rival te lo hacés también a vos (los dos);
  // con 6, el daño ×2 (el salvaje) o ×3 (el domado). → {domado, propio, mult}.
  function orbeSalvaje(o, d){
    const domado = !!o && o.orbeSalvaje === 'domado';
    return {domado, propio: d === 1, mult: d === 6 ? (domado ? 3 : 2) : 1};
  }
  /* No2 en negativo por defenderse (2026-10-06, dueño, a probar): las defensas que cuestan No2 (Parry, la Evasión que paga el sobrepeso, el
     dodge roll) se pueden hacer sin No2: quedás en negativo y esa deuda se descuenta en la próxima recarga (`recargarNo2`). Solo las defensas;
     todo lo demás sigue sin poder pasar de 0. Se avisa muy claro: a quien la hace, un cartel; a los demás, la Crónica (`avisarDeudaNo2`, que
     usa `window.avisoDeudaNo2` si la pantalla lo define —el mapa—; si no, un toast). Desde el 2026-10-23: si YA estás en negativo, ninguna defensa
     que cueste No2 se puede pagar (`defensaSinNo2`, abajo). */
  // Levantarse de Sentado (1 No2) menos lo de «Levantarse rápido» (botas de jinete, 2026-10-06).
  const costoLevantarse = valorDe => Math.max(0, 1 - n(valorDe ? valorDe('levantarse') : 0));
  // `estados` (2026-10-08, dueño): con Parálisis recarga 1 No2 menos.
  const paralizado = estados => activos(estados).some(e => e.paralisis);
  function recargarNo2(max, actual, estados){
    // (2026-11-06, dueño: «los nitros al principio del turno se recargan si están por debajo del máximo, pero si están por encima del máximo, no se
    // bajan»; p. ej. los de más de Sed de batalla): por encima del máximo, se quedan como están.
    if(Number.isFinite(Number(max)) && n(actual) > n(max)) return n(actual);
    const base = n(actual) < 0 ? n(max) + n(actual) : n(max);
    return paralizado(estados) ? Math.min(base, Math.max(base - 1, Math.min(0, base))) : base;
  }
  /* (2026-10-23, dueño): «uno puede quedar en nitros negativos para realizar acciones defensivas fuera de su turno —parry, dodge roll, ayudar a zafar
     a alguien—, pero no para acciones ofensivas como ataque de oportunidad o contraataque. Y se puede siempre y cuando no tengas ya nitros negativos.»
     `defensaSinNo2(nitros, costo)` → true si esa defensa NO se puede pagar (ya está en negativo y cuesta algo).
     (2026-11-01, dueño): «Vamos a dejarlo para acciones ofensivas tipo ataque de oportunidad también. Pero ahora sí la restricción es siempre que tengas
     0 nitros o más. Si ya tenés nitros negativos, ahí no podés hacer ninguna acción que te siga restando.» → las reacciones ofensivas fuera de turno
     (ataque de oportunidad y contraataque) también se hacen sin No2 y dejan en negativo, como una defensa, si arrancás en 0 o más; y en negativo NINGUNA
     acción que cueste No2 (defensa, ataque, habilidad, consumible, pasar un ítem, ni el «¿Hacerlo igual?»). `sinNo2Negativo` = la misma cuenta. */
  const YA_NEGATIVO_TXT = 'ya está en No2 negativos: no puede gastar más No2 hasta recargar';
  /* ⚖ La regla se puede saltar (dueño, 2026-11-03: «también es una regla que se tiene que poder omitir… la regla dice que no podés hacerlo;
     respetar la regla o hacerlo igual (discutilo con la mesa)»). `reglaNo2({nombre, nitros, accion}, reintentar)` muestra ese cartel; con «Hacerlo
     igual» abre un permiso de esta pantalla por unos segundos (`permitirNo2Negativo`), deja la línea roja en la Mesa y vuelve a intentar la acción,
     que esta vez pasa (`defensaSinNo2` da false mientras dure el permiso) y paga como siempre, dejando la deuda. `errorReglaNo2(x)`: el {error} que
     devuelven creeps e invocaciones lleva `reglaNo2` para que quien lo muestra pregunte en vez de solo avisar. */
  let permisoNo2Hasta = 0;
  function permitirNo2Negativo(o){
    permisoNo2Hasta = Date.now() + 12000;
    if(o && o.nombre) alertaReglaNo2(o);
  }
  const permisoNo2 = () => Date.now() < permisoNo2Hasta;
  const cerrarPermisoNo2 = () => { permisoNo2Hasta = 0; };
  const defensaSinNo2 = (nitros, costo) => n(costo) > 0 && n(nitros) < 0 && !permisoNo2();
  const sinNo2Negativo = defensaSinNo2;
  /* ¿No le alcanzan los No2 para pagar esto? (N13, dueño, 2026-12-23): lo que cuesta 0 No2 (Enyetar y los demás ⚡ Flash, un sacadito…) nunca lo frenan
     los No2, ni siquiera en negativo. Todas las cuentas de «le falta» pasan por acá. */
  const faltaNo2 = (nitros, costo) => n(costo) > 0 && n(nitros) < n(costo);
  const REGLA_NO2_SI = 'Hacerlo igual (discutilo con la mesa)', REGLA_NO2_NO = 'Respetar la regla';
  const reglaNo2Texto = o => `La regla dice que no podés hacerlo: ${o.nombre || 'está'} ${o.nombre ? 'está ' : ''}en ${n(o.nitros)} No2${o.accion ? ` (${o.accion})` : ''}.\n\nEn No2 negativos no se puede gastar más hasta recargar. Si la mesa está de acuerdo, se puede hacer igual: paga y queda la deuda, anotada en rojo en la Mesa.`;
  function alertaReglaNo2(o){
    try{
      if(typeof fbDb === 'undefined' || !fbDb || typeof fbUsuario === 'undefined' || !fbUsuario || typeof fbMiembro === 'undefined' || !fbMiembro) return;
      fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: '',
        origen: `⚠ ${o.nombre || 'Alguien'} se saltó la regla de los No2 negativos${o.accion ? ': ' + o.accion : ''}`, formula: `Estaba en ${n(o.nitros)} No2 (se hizo igual, con la mesa)`,
        rolls: [], mod: 0, total: 0, desde: 'alerta-roja',
        cuando: firebase.firestore.FieldValue.serverTimestamp(),
      }).catch(err => console.error('No se pudo publicar la alerta de la regla de No2:', err));
    }catch(e){ console.error(e); }
  }
  async function reglaNo2(o, reintentar){
    o = o || {};
    let ok = false;
    if(typeof Confirmar !== 'undefined' && Confirmar.preguntar) ok = await Confirmar.preguntar(reglaNo2Texto(o), {titulo: 'Nitros en negativo', icono: '⚖', si: REGLA_NO2_SI, no: REGLA_NO2_NO});
    else if(typeof toast === 'function') toast(`${o.nombre || ''} ${YA_NEGATIVO_TXT}`);
    if(!ok) return false;
    permitirNo2Negativo(o);
    if(typeof reintentar === 'function') await reintentar();
    return true;
  }
  const errorNo2 = (nombre, nitros, accion) => ({error: `${nombre} ${YA_NEGATIVO_TXT}`, reglaNo2: {nombre, nitros: n(nitros), accion: accion || ''}});
  // ¿El resultado es el «ya está en negativo»? Si lo es, pregunta (y reintenta con «Hacerlo igual») y devuelve true: quien llama no muestra el error.
  function errorReglaNo2(x, reintentar){
    if(!x || !x.reglaNo2) return false;
    reglaNo2(x.reglaNo2, reintentar);
    return true;
  }
  function avisarDeudaNo2(o){
    if(!o || n(o.quedan) >= 0) return;
    try{ if(typeof window !== 'undefined' && typeof window.avisoDeudaNo2 === 'function'){ window.avisoDeudaNo2(o); return; } }catch(e){}
    if(typeof toast === 'function') toast(`⚠ ${o.nombre ? o.nombre + ': ' : ''}sin No2 para ${o.accion}: queda en ${o.quedan} No2 (se descuenta en la próxima recarga)`);
  }
  /* Parry y Bloqueo: SOLO con un arma o un escudo de verdad (regla del dueño, 2026-09-30, "hasta que diga lo contrario").
     Sin nada no hay opción, y un arma natural (garras, colmillos, puños…) tampoco la da por ahora: sería circunstancial y
     narrativo, se evalúa más adelante. Recibe {arma: {nombre, peso}|null, natural, escudos: [{nombre, peso}]} y devuelve
     con qué se para (el arma si es de verdad, si no el primer escudo) o null. El Bloqueo suma el peso de eso. */
  /* El arco y los disparos (2026-10-09, dueño): con un arma de rango no se parrea (`o.arco`: desde 2026-10-10, cualquier arma de rango), y un disparo (flecha, virote, bala) solo se para con un
     escudo (`o.soloEscudo`: el ataque es de rango; ver contraDisparo). */
  /* El arma natural (dueño, 2026-10-21, con el Desarmar): mecánicamente SÍ parrea —si en cada caso tiene sentido lo decide la mesa—, con su
     propio peso (el del ítem del catálogo que se le equipó y se marcó natural; 1 si no tiene). Va última: un arma o un escudo de verdad, primero. */
  function armaParaDefensa(o){
    o = o || {};
    if(o.arma && o.arma.nombre && !o.natural && !o.arco && !o.soloEscudo) return o.arma;
    const escudo = (o.escudos || []).find(e => e && e.nombre && (!o.soloEscudo || e.escudo !== false));   // contra un disparo, un báculo no
    if(escudo) return escudo;
    if(o.arma && o.arma.nombre && o.natural && !o.arco && !o.soloEscudo) return {...o.arma, peso: Math.max(1, n(o.arma.peso) || 1), natural: true};
    return null;
  }
  const SIN_ARMA_DEFENSA = 'Sin un arma (también natural) o un escudo no hay Parry ni Bloqueo';
  // ¿El ataque del duelo es un disparo? (un arma de rango, no una habilidad): contra eso, Parry solo con escudo (2026-10-09, dueño).
  const contraDisparo = d => !!(d && d.ataque && d.ataque.rango && d.ataque.tipo !== 'habilidad');
  // ¿Sirve este ítem para parrear? Solo un arma cuerpo a cuerpo o un escudo: ninguna de rango (arco, ballesta, pólvora; dueño, 2026-10-10:
  // «la ballesta, en cuanto al Parry, es igual que un arco: solo se parrea con armas de melee»); contra un disparo, solo un escudo.
  // Las varitas y los orbes tampoco parrean (dueño, 2026-10-10: «mucho menos las varitas»); un báculo (arma especial a dos manos) sí.
  const esVarita = it => !!(it && it.especial && it.tipoItem !== 'arma_2m');
  const sirveParaParry = (item, disparo) => !(item && (item.armaDeRango || item.orbe || esVarita(item))) && (!disparo || esEscudo(item));
  /* ⚔ El contraataque, solo cuerpo a cuerpo (dueño, 2026-11-27: «Contraataque debería ser posible sólo con armas cuerpo a cuerpo»; y sobre el ataque
     que se recibe: «solo cuerpo a cuerpo también»). Vale igual para la habilidad Contraataque y para la pasiva Devolver gentileza, en personajes,
     creeps e invocaciones. `sirveParaContra(item)`: un arma cuerpo a cuerpo (no de rango —arco, ballesta, pólvora, honda—, ni una varita ni un orbe;
     un báculo sí; sin nada en la mano, a puño, también). `ataqueCuerpoACuerpo(d)`: el ataque del duelo no fue a distancia. `motivoSinContra(d, arma)`:
     por qué no se puede contraatacar ('' = se puede); `arma` = lo que da el gancho `armaContra` (`sinCuerpo` = no tiene un arma cuerpo a cuerpo).
     🏹 El disparo del Parry a distancia (`arma.tiro`, P469, 2026-12-13) es parte de esa habilidad: contra cualquier ataque y con su arma a distancia. */
  const sirveParaContra = item => !(item && (item.armaDeRango || item.orbe || esVarita(item)));
  const ataqueCuerpoACuerpo = d => !!(d && d.ataque && !d.ataque.rango);
  const motivoSinContra = (d, arma) => arma && arma.tiro ? '' : !ataqueCuerpoACuerpo(d) ? 'el ataque fue a distancia (solo se contraataca un ataque cuerpo a cuerpo)'
    : arma && arma.sinCuerpo ? 'no tiene un arma cuerpo a cuerpo en la mano' : '';
  /* Con qué del equipo de un creep o una invocación se puede parrear (2026-10-17, el Chamán del cristal con su Báculo de escarcha: la misma regla
     que un personaje): lo que va en las manos (`slotDe` → 'escudo' | 'mano'), que no sea natural y sirva para parrear (un escudo, un báculo, un
     arma cuerpo a cuerpo; no un orbe, una varita ni un arma de rango); los escudos primero. Antes se miraba solo la ranura de escudo: un orbe
     parreaba y un báculo no. → [{nombre, peso}] para `armaParaDefensa`. */
  function piezasParaParry(equipo, slotDe, pesoDe){
    const enMano = it => it && it.nombre && ['escudo', 'mano'].includes(slotDe(it.tipoItem)) && sirveParaParry(it, false);
    const lista = (equipo || []).filter(enMano), deVerdad = lista.filter(it => !it.natural), nat = lista.filter(it => it.natural);   // lo natural, al final (2026-10-21)
    return [...deVerdad.filter(esEscudo), ...deVerdad.filter(it => !esEscudo(it)), ...nat].map(it => ({nombre: it.nombre, peso: Math.max(1, n(pesoDe(it)) || 1), escudo: esEscudo(it), ...(it.natural ? {natural: true} : {})}));
  }
  /* El Bloqueo SIEMPRE viene después de un Parry (regla y concepto del dueño, 2026-09-30): cuando te atacan, el Parry
     (Destreza) es interceptar el arma del rival con tu arma o tu escudo; si lo lográs, el Bloqueo (Fuerza + el peso de tu
     arma o escudo) es aguantar la fuerza del golpe (Fuerza del atacante + el peso de su arma). Bloqueo sin Parry no existe,
     salvo que se diseñe para un contexto especial. Cada herramienta recuerda el Parry que quedó esperando su Bloqueo. */
  const BLOQUEO_SOLO_TRAS_PARRY = 'El Bloqueo se tira solo después de un Parry, con la misma arma o escudo';

  /* ---------- Durabilidad de un ítem (2026-09-26, docs/durabilidad.md; variable de diseño desde 2026-09-30) ----------
     Armas, escudos y piezas de armadura tienen durabilidad: **6 puntos por cada punto de Peso, como mínimo 6** (dueño, 2026-11-11:
     «que la durabilidad de todo sea de 6 por punto de peso»; antes, 3 y mínimo 3). Un `durPorPeso` viejo en una copia (dueño,
     2026-09-30: 4 o 5 = más resistente, 2 = frágil, sobre la base de 3) se escala ×2 para conservar la proporción. La durabilidad ACTUAL
     de una copia (`dur`, lo que se gastó) y su Armadura rota (`armRota`) son de esa copia, no del diseño; las copias de antes del cambio
     se pasan una vez con `FichaGuardado.migrarDurabilidad` (conservan los puntos perdidos: 2 de 3 → 5 de 6; marca `durV: 2`). */
  const DUR_POR_PESO = 6, DUR_MIN = 6, DUR_POR_PESO_VIEJO = 3, DUR_MIN_VIEJO = 3, DUR_VERSION = 2;
  const TIPOS_DURABLES = ['cabeza', 'manos', 'piernas', 'pies'];
  function esDurable(item){ const t = String((item && item.tipoItem) || ''); return !(item && item.consumible) && (/^(arma_|escudo_|armadura_)/.test(t) || TIPOS_DURABLES.includes(t)); }
  function durPorPeso(item){ const v = n(item && item.durPorPeso); return v > 0 ? v * (DUR_POR_PESO / DUR_POR_PESO_VIEJO) : DUR_POR_PESO; }
  /* Resistente / Frágil (dueño, 2026-10-04): `durExtra` suma o resta durabilidad TOTAL (Resistente ×N = +N, Frágil ×N = −N), no por Peso: más
     margen de diseño. Con Frágil (u otro efecto que la baje) puede quedar por debajo de 6, pero nunca menos de 1. `durPorPeso` queda solo para las
     copias viejas que lo traen. */
  function durExtra(item){ return Math.round(n(item && item.durExtra)); }
  function durBase(item){ return Math.max(DUR_MIN, Math.round(durPorPeso(item) * Math.max(0, Math.round(n(item && item.peso))))); }
  function durMax(item){ const b = durBase(item), x = durExtra(item); return x < 0 ? Math.max(1, b + x) : b + x; }
  // La durabilidad máxima con la regla de antes del 2026-11-11 (3 por punto de Peso, mínimo 3): solo para pasar las copias gastadas.
  function durMaxViejo(item){
    const v = n(item && item.durPorPeso), pp = v > 0 ? v : DUR_POR_PESO_VIEJO;
    const b = Math.max(DUR_MIN_VIEJO, Math.round(pp * Math.max(0, Math.round(n(item && item.peso))))), x = durExtra(item);
    return x < 0 ? Math.max(1, b + x) : b + x;
  }
  /* Pasar una copia a la regla de 6 por Peso (2026-11-11), una sola vez (`durV: 2`): conserva los puntos que había perdido (2 de 3 → 5 de 6);
     una pieza ROTA (0) sigue rota (repararla es aparte). Devuelve true si tocó algo. Las escrituras nuevas de `dur` marcan `durV` (marcarDur). */
  function migrarDurItem(item){
    if(!item || !esDurable(item) || n(item.durV) >= DUR_VERSION) return false;
    if(item.dur !== undefined && item.dur !== null){
      const viejo = durMaxViejo(item), nuevo = durMax(item), d = Math.round(n(item.dur));
      item.dur = d <= 0 ? 0 : Math.min(nuevo, Math.max(1, nuevo - Math.max(0, viejo - d)));
    }
    item.durV = DUR_VERSION;
    return true;
  }
  function marcarDur(item){ if(item) item.durV = DUR_VERSION; return item; }
  // Texto para las características del ítem: «12 (Resistente ×3)»; null si el ítem no tiene durabilidad.
  function durTexto(item){
    if(!esDurable(item)) return null;
    const x = durExtra(item), pp = durPorPeso(item), max = durMax(item);
    const nota = x > 0 ? `Resistente ×${x}` : x < 0 ? `Frágil ×${-x}` : pp !== DUR_POR_PESO ? `${pp} por punto de Peso` : `${DUR_POR_PESO} por punto de Peso`;
    return `${max} (${nota})`;
  }

  /* ---------- Vida extra y Vida extra: cambiar el valor a mano (2026-09-24, dueño) ----------
     El texto puede ser un número (valor nuevo), +N / −N (sumar o restar) o «max N» (cambia el máximo). `max === null` =
     vida extra (valor neto, sin tope ni «max N»). Devuelve {max, actual} o null si el texto no se entiende. */
  function escudoParsear(txt, actual, max){
    const t = String(txt || '').trim().replace(',', '.').replace('−', '-');
    if(!t) return null;
    const neto = max === null;
    if(!neto){
      const m = /^max\s*(\d+(?:\.\d+)?)$/i.exec(t);
      if(m){ const nm = Math.max(1, parseFloat(m[1])); return {max: nm, actual: Math.min(actual, nm)}; }
    }
    let v;
    if(/^[+-]\d+(?:\.\d+)?$/.test(t)) v = actual + parseFloat(t);
    else if(/^\d+(?:\.\d+)?$/.test(t)) v = parseFloat(t);
    else return null;
    return {max: neto ? null : max, actual: Math.max(0, neto ? v : Math.min(max, v))};
  }

  /* ---------- Estados que se acumulan ----------
     Devuelven el estado que ya estaba (actualizado) o null si no había uno igual (entonces se agrega el nuevo). */
  // Veneno: suma sus stacks enteros y dura tantos turnos como stacks. Veneno severo (permanente) no se acumula.
  function acumularVeneno(estados, nuevo){
    if(!nuevo || !nuevo.esVeneno) return null;
    const ya = (estados || []).find(e => e.esVeneno && e.nombre === nuevo.nombre);
    if(!ya) return null;
    if(!nuevo.permanente){
      // `resetea` (2026-10-26, la Nube tóxica: quedarse adentro le resetea el Veneno): vuelve a esos stacks si tenía menos, no los suma.
      ya.stacks = nuevo.resetea ? Math.max(Math.max(1, n(ya.stacks) || 1), Math.max(1, n(nuevo.stacks) || 1)) : Math.max(1, n(ya.stacks) || 1) + Math.max(1, n(nuevo.stacks) || 1);
      ya.turnos = ya.stacks;
      ya.activo = true;
    }
    return ya;
  }
  // Sangrado (2026-09-22) y Escarcha (2026-09-25): cada reaplicación suma +1 stack (el daño por turno sube de a 1; la
  // Escarcha además renueva su duración), no una tirada nueva de stacks.
  function acumularSangrado(estados, nuevo){
    const clave = nuevo && nuevo.esSangrado ? 'esSangrado' : nuevo && nuevo.esQuemadura ? 'esQuemadura' : nuevo && nuevo.esEscarcha ? 'esEscarcha' : '';
    if(!clave) return null;
    const ya = (estados || []).find(e => e[clave] && e.nombre === nuevo.nombre);
    if(!ya) return null;
    if(clave !== 'esQuemadura') ya.stacks = Math.max(1, n(ya.stacks) || 1) + (clave === 'esEscarcha' ? Math.max(1, Math.round(n(nuevo.stacks)) || 1) : 1);   // la Quemadura no sube (dueño, 2026-10-04: identidad propia)   // la Escarcha suma los que trae (Carga de frío, 2026-10-13)
    ya.activo = true;
    if(clave === 'esEscarcha') ya.turnos = Math.max(n(ya.turnos), n(nuevo.turnos));
    if(clave === 'esQuemadura' && n(nuevo.turnos) > 0) ya.turnos = n(nuevo.turnos);   // la Quemadura: solo vuelven a contar los turnos
    // Sangrado (regla del dueño, 2026-10-03): +1 stack y los turnos vuelven a los del Sangrado nuevo (el estándar); si alguno es permanente, queda permanente.
    if(clave === 'esSangrado'){
      if(nuevo.permanente){ ya.permanente = true; ya.turnos = 0; }
      else if(!ya.permanente && n(nuevo.turnos) > 0) ya.turnos = n(nuevo.turnos);
    }
    return ya;
  }

  /* ---------- Ponerle un estado a alguien (paso 2, tanda 2, 2026-09-30) ----------
     La misma regla para el "+ Estado" a mano (personaje, invocación, creep), lo que llega de una habilidad o trampa, y el
     formulario completo:
       1. Inmunidades (Invulnerable, Inmunidad a CC, Sangre pura, Coagulación, jefe contra Stun): rebota. (Un estado que se
          carga pausado no se revisa.)
       2. Armadura rota: +1 stack al que ya tenía.
       3. Veneno: suma sus stacks (el severo, si ya lo tiene, no hace nada). Sangrado y Escarcha: +1 stack.
       4. Si ya tiene uno con el mismo nombre: SE RENUEVA — queda uno solo, con los números nuevos (dueño, 2026-09-30:
          antes el "+ Estado" a mano dejaba dos iguales y solo lo que llegaba a un creep desde una habilidad lo renovaba).
          Los que vienen de un ítem equipado no se tocan.
       5. Si no, se agrega.
     Modifica la lista y devuelve {ok, que: 'bloqueado'|'acumulado'|'yaLoTiene'|'renovado'|'nuevo', estado, motivo?}.
     `o.jefe`: el que lo recibe es un creep jefe. */
  // Lo que se pone (o se renueva o se acumula) queda `recien`: su primer inicio de turno no le descuenta si se lo pusieron fuera de su turno (P177).
  // ❤ El tope de la Vida extra (P354, dueño, 2026-11-26: «que la vida extra siempre tenga el tope de 50%»): con `o.hpMax` (la vida máxima de quien la
  // recibe; un creep pasa `sc`, que ya lo trae), una Vida extra común suma solo hasta el tope (`vidaExtraEntra`) y el resultado lleva `tope` para el aviso.
  function agregarEstado(estados, nuevo, o){
    nuevo = comoCeguera(nuevo);   // «Cegado» = la Ceguera (2026-10-20)
    const tope = Array.isArray(estados) && nuevo && nuevo.activo !== false && esVidaExtraComun(nuevo) && n(nuevo.escudoMagico) > 0 ? vidaExtraEntra(estados, nuevo.escudoMagicoActual ?? nuevo.escudoMagico, o && o.hpMax) : null;
    if(tope && !tope.sinTope){
      if(tope.suma <= 0){
        const ya = juntarVidaExtra(estados).find(esVidaExtraComun);
        if(ya) return {ok: true, que: 'acumulado', sumado: true, estado: ya, tope};
      }else if(tope.recortado){ nuevo.escudoMagico = tope.suma; if(nuevo.escudoMagicoActual !== undefined) nuevo.escudoMagicoActual = tope.suma; }
    }
    // ❤ Lo que resta vida máxima nunca la deja en menos de 1 (Vida máxima −, N28, dueño, 2026-12-24): resta hasta ahí, y al irse devuelve lo mismo.
    if(nuevo && nuevo.activo !== false && o && n(o.hpMax) > 0 && Array.isArray(estados) && (nuevo.mods || []).some(m => m && m.stat === 'hpmax' && n(m.val) < 0)){
      const ya = estados.find(e => e && e.nombre === nuevo.nombre && e.activo !== false && !e.origenItem && !e.derivado);   // (el mismo se renueva: lo que restaba ya no cuenta)
      const max = n(o.hpMax) - ((ya && ya.mods) || []).reduce((a, m) => a + (m && m.stat === 'hpmax' ? n(m.val) : 0), 0);
      nuevo.mods = nuevo.mods.map(m => m && m.stat === 'hpmax' && n(m.val) < 0 && max + n(m.val) < 1 ? {...m, val: Math.min(0, 1 - max)} : m);
    }
    const r = agregarEstado0(estados, nuevo, o);
    if(r && r.ok && r.estado && r.que !== 'yaLoTiene' && !r.estado.origenItem && !r.estado.derivado) r.estado.recien = true;
    if(r && tope && !tope.sinTope) r.tope = tope;
    return r;
  }
  // Extenuado (Maldición extenuante, Debuffer, 2026-10-12): +1 No2 por stack a todo lo que cuesta No2; moverse, además, 1 No2 más cada
  // 2 casillas (eso lo cobra el mapa, costoPasos). `conExtenuado(estados, costo)`: el costo con el recargo, solo si ya costaba algo.
  const extenuado = estados => activos(estados).filter(e => e.extenuante).reduce((a, e) => a + Math.max(1, n(e.stacks) || 1), 0);
  // 🩸 Sangre por maná (pasiva del Mago, 2026-12-21, P485): lo que falta de SP se paga con vida, `porSp` de vida por cada SP. → {falta, hp}
  const sangrePorMana = (costo, libre, porSp) => { const falta = Math.max(0, Math.round(n(costo) - Math.max(0, n(libre)))); return {falta, hp: falta * Math.max(0, Math.round(n(porSp)))}; };
  const conExtenuado = (estados, costo) => n(costo) > 0 ? n(costo) + extenuado(estados) : n(costo);
  // ⛈ Atormentado (Maldición tormentosa, Debuffer, 2026-10-12, dueño): cada acción que cuesta No2 le saca vida al pagarla — lo que costó
  // menos 1, +1 por cada stack de más (con 1 stack, algo de 1 No2 no duele) — y moverse, 1 de vida por stack cada 2 casillas completas (eso lo
  // cobra el mapa). Directo a la vida: lo frenan los escudos, la vida extra e Invulnerable (no la Defensa ni la Defensa especial).
  // `cobroTormenta(estados, costo, {mover})` → {dano, recibido, absorbido, invulnerable}: baja los escudos de `estados`; la vida la baja quien
  // llama (`aplicarTormenta(x, estados, costo, o)` lo hace sobre x.hp, para un creep o una invocación). `avisarTormenta` lo cuenta en la Mesa.
  const tormenta = estados => activos(estados).filter(e => e.tormenta).reduce((a, e) => a + Math.max(1, n(e.stacks) || 1), 0);
  const danoTormenta = (estados, costo) => { const t = tormenta(estados); return t > 0 && n(costo) > 0 ? Math.max(0, n(costo) - 1 + t - 1) : 0; };
  const danoTormentaMover = (estados, casillas) => Math.floor(Math.max(0, n(casillas)) / 2) * tormenta(estados);
  // Un golpe directo a la vida sobre una lista de estados: Invulnerable lo anula; la Armadura arcana, los escudos y la vida extra lo frenan
  // (los bajan en la misma lista). Es lo de resolverGolpe del mapa, sin la Defensa.
  /* 🛡 Escudos gastados afuera (dueño, 2026-11-09: «los escudos gastados que llegan a 0, quiero que desaparezcan»): un estado que es solo un escudo
     (Vida extra, Escudo especial, Shield, Arrojo, Barrera/Blindaje, las pociones de Cuero Duro, Piel de Cristal y del Aguante, la Cáscara protectora, el
     escudo de 5 del Escudo humano…) se saca de la lista apenas llega a 0, sin esperar a sus turnos. Quedan los que se renuevan cada turno a propósito
     (`recarga`) y los que además dan otra cosa (mods, Invulnerable, la Armadura arcana —`absorbePct`, explota al terminar—, el Escudo elemental): a
     esos se les deja el estado. Los de los anillos de descanso (la siesta, la mañana, el sereno) vuelven solos en el próximo descanso. → los nombres
     de los que salieron. Muta `estados`. */
  const esSoloEscudo = e => !!e && (e.escudoMagicoActual !== undefined || n(e.escudoMagico) > 0) && !e.recarga && !(Array.isArray(e.mods) && e.mods.length)
    && !(n(e.absorbePct) > 0) && !e.explota && !e.invulnerable && !e.escudoElemental;
  function quitarEscudosGastados(estados){
    const fuera = [];
    if(!Array.isArray(estados)) return fuera;
    for(let i = estados.length - 1; i >= 0; i--){
      const e = estados[i];
      if(e && e.activo !== false && esSoloEscudo(e) && n(e.escudoMagicoActual ?? e.escudoMagico) <= 0){ fuera.unshift(String(e.nombre || 'Escudo')); estados.splice(i, 1); }
    }
    return fuera;
  }
  function golpeDirecto(estados, golpe){
    const act = activos(estados);
    if(act.some(e => e.invulnerable)) return {recibido: 0, absorbido: 0, invulnerable: true};
    let recibido = Math.max(0, n(golpe)), absorbido = 0;
    const ab = absorberPct(act, recibido);
    recibido = ab.recibido; absorbido += ab.tomado;
    act.filter(e => (e.escudoMagicoActual !== undefined || n(e.escudoMagico) > 0) && n(e.escudoMagicoActual ?? e.escudoMagico) > 0)
      .sort((a, b) => (a.excedenteVida ? 1 : 0) - (b.excedenteVida ? 1 : 0))
      .forEach(c => {
        if(recibido <= 0) return;
        const actual = n(c.escudoMagicoActual ?? c.escudoMagico), tomado = Math.min(recibido, actual);
        c.escudoMagicoActual = actual - tomado;
        if(c.excedenteVida) c.escudoMagico = c.escudoMagicoActual;
        absorbido += tomado; recibido -= tomado;
      });
    const fuera = quitarEscudosGastados(estados);
    return {recibido, absorbido, invulnerable: false, ...(fuera.length ? {escudosFuera: fuera} : {})};
  }
  function cobroTormenta(estados, costo, o){
    const dano = o && o.mover ? danoTormentaMover(estados, costo) : danoTormenta(estados, costo);
    if(dano <= 0) return {dano: 0, recibido: 0, absorbido: 0, invulnerable: false};
    return {dano, ...golpeDirecto(estados, dano)};
  }
  function tormentaTxt(nombre, r, motivo){
    if(r.invulnerable) return `⛈ Maldición tormentosa: ${nombre || 'alguien'} es Invulnerable, ${motivo || 'actuar'} no le hizo nada`;
    const quien = nombre || 'alguien', por = motivo || 'actuar';
    if(r.absorbido > 0) return `⛈ Maldición tormentosa: ${quien} recibe ${r.dano} por ${por} · los escudos frenaron ${r.absorbido}${r.recibido > 0 ? ` y pierde ${r.recibido} de vida` : ': no pierde vida'}`;
    return `⛈ Maldición tormentosa: ${quien} pierde ${r.recibido} de vida por ${por}`;
  }
  let tormentaUltimo = {txt: '', t: 0};   // (una transacción que se repite no lo cuenta dos veces)
  function avisarTormenta(nombre, r, motivo){
    if(!r || !r.dano) return;
    const txt = tormentaTxt(nombre, r, motivo), ahora = Date.now();
    if(tormentaUltimo.txt === txt && ahora - tormentaUltimo.t < 2500) return;
    tormentaUltimo = {txt, t: ahora};
    if(typeof window !== 'undefined' && typeof window.avisoTormenta === 'function'){ try{ window.avisoTormenta(txt, r, nombre); }catch(e){} }
    else if(typeof toast === 'function') toast(txt);
    if(typeof mesaLinea === 'function') mesaLinea(txt, 'alerta-roja', nombre);
  }
  function aplicarTormenta(x, estados, costo, o){
    const r = cobroTormenta(estados, costo, o);
    if(x && r.recibido > 0) x.hp = Math.max(0, n(x.hp) - r.recibido);
    if(x && r.dano) avisarTormenta((o && o.nombre) || x.nombre, r, o && o.motivo);
    return r;
  }
  // Acelerado (Shooter, 2026-10-12): −1 No2 por stack al próximo ataque con un arma a distancia de este turno (mínimo 0). Lo gasta ese ataque.
  const acelerado = estados => activos(estados).filter(e => e.acelera).reduce((a, e) => a + Math.max(1, n(e.stacks) || 1), 0);
  // 💪 Empower (2026-10-22): lo que le suma a la próxima tirada (`unaTirada`) → {n, cubre: los stats que ya lo traen en el valor} o null; y
  // gastarlo (la tirada que lo usó). Un stat que no está en sus mods (Fuerza del golpe, un atributo pelado) lo suma como extra al tirar.
  function unaTiradaDe(estados){
    const es = activos(estados).filter(e => e.unaTirada);
    if(!es.length) return null;
    const cubre = new Set();
    es.forEach(e => (e.mods || []).forEach(m => cubre.add(m.stat)));
    return {n: es.reduce((a, e) => a + Math.max(1, n(e.stacks) || 1) * (n(((e.mods || [])[0] || {}).val) || 3), 0), cubre, nombres: es.map(e => e.nombre)};
  }
  const gastarUnaTirada = estados => { if(!Array.isArray(estados)) return false; let hubo = false; for(let i = estados.length - 1; i >= 0; i--) if(estados[i] && estados[i].unaTirada){ estados.splice(i, 1); hubo = true; } return hubo; };
  // 👣 Lo que dura una sola tirada de Evasión (`unaEvasion`: el Paso atrás, 2026-11-07): la próxima Evasión lo usa (su +2 va por sus mods) y lo gasta.
  const unaEvasionDe = estados => activos(estados).filter(e => e.unaEvasion);
  const gastarUnaEvasion = estados => { if(!Array.isArray(estados)) return false; let hubo = false; for(let i = estados.length - 1; i >= 0; i--) if(estados[i] && estados[i].unaEvasion){ estados.splice(i, 1); hubo = true; } return hubo; };
  // 🩸 Corte en la arteria (2026-11-07): contra uno que ya sangra, Crítico frecuente +N y el Sangrado del golpe pasa a «solo con crítico» (entra
  // permanente: Duelo.sangradoPermanente; hace permanente el que ya tenía). → una copia del ataque. Lo usa el mapa al elegir el objetivo (js/107).
  function arteriaAtaque(ataque, crit){
    const a = JSON.parse(JSON.stringify(ataque || {}));
    const esSg = e => /^sangrado$/i.test(String((e && ((e.spec && e.spec.nombre) || e.nombre)) || '').trim());
    a.mods = {...(a.mods || {}), critBono: n(a.mods && a.mods.critBono) + (crit === undefined ? 2 : n(crit))};
    const sg = (a.efectos || []).filter(esSg);
    a.efectos = (a.efectos || []).filter(e => !esSg(e));
    if(sg.length) a.critico = {...(a.critico || {}), efectos: [...((a.critico && a.critico.efectos) || []), ...sg.map(e => ({...e, detalle: 'Corte en la arteria: con el crítico, el Sangrado queda permanente.'}))]};
    return a;
  }
  // 🔥 Sacadito (Warrior, dueño, 2026-12-12, P464: «Sacadito A, con coste 4. Se puede usar una vez por turno»): el estado trae una bolsa de No2
  // (`sacadito`, 10) que solo paga ataques con la misma arma, este turno (se va al terminarlo, `alTerminarTurno`). La primera arma con que ataca
  // queda fija (`sacaditoArma`, la clave de FichaCombate). `sacaditoCubre` → cuánto del costo paga la bolsa; `sacaditoGastar` lo descuenta (y deja
  // `sacaditoUltimo` para devolverlo si el ataque se cancela, `sacaditoDevolver`).
  const sacaditoEstado = estados => activos(estados).find(e => e.sacadito !== undefined && e.sacadito !== null);
  function sacaditoCubre(estados, clave, costo){
    const e = sacaditoEstado(estados);
    if(!e || (e.sacaditoArma && e.sacaditoArma !== clave)) return 0;
    return Math.min(Math.max(0, n(e.sacadito)), Math.max(0, n(costo)));
  }
  function sacaditoGastar(estados, clave, costo, armaNombre){
    const e = sacaditoEstado(estados);
    if(!e || (e.sacaditoArma && e.sacaditoArma !== clave)) return 0;
    const u = sacaditoCubre(estados, clave, costo);
    e.sacaditoArma = clave; e.sacaditoUltimo = u; e.sacadito = n(e.sacadito) - u;
    if(armaNombre) e.sacaditoArmaNombre = armaNombre;
    e.detalle = `Le quedan ${n(e.sacadito)} No2 de Sacadito para atacar con ${e.sacaditoArmaNombre || 'la misma arma'} este turno; lo que sobre se pierde al terminarlo. ⚙ Automatizado.`;
    return u;
  }
  function sacaditoDevolver(estados, clave){
    const e = sacaditoEstado(estados);
    if(!e || e.sacaditoArma !== clave || !(n(e.sacaditoUltimo) > 0)) return 0;
    const u = n(e.sacaditoUltimo); e.sacadito = n(e.sacadito) + u; e.sacaditoUltimo = 0;
    return u;
  }
  // (P469, 2026-12-13) Lo que gastó el último disparo se guarda: si ese duelo se cancela (desregistrarAtaque), `devolverAcelerado` lo vuelve a poner.
  let aceleradoUltimo = [];
  const gastarAcelerado = estados => { if(!Array.isArray(estados)) return false; const fuera = []; for(let i = estados.length - 1; i >= 0; i--) if(estados[i] && estados[i].acelera){ fuera.unshift(estados.splice(i, 1)[0]); } aceleradoUltimo = fuera; return fuera.length > 0; };
  const devolverAcelerado = estados => { if(!Array.isArray(estados) || !aceleradoUltimo.length) return false; estados.push(...aceleradoUltimo); aceleradoUltimo = []; return true; };
  const golpeDeStacks = e => {
    const g = {...(e.golpe || {})}, k = Math.max(1, n(e.stacks) || 1);
    Object.entries(e.golpePorStack || {}).forEach(([c, v]) => { g[c] = Math.round(n(v)) * k; });
    return g;
  };
  // Cuántos stacks tiene ya de un estado con cargas que todavía no se gastó (el costo de Enfocado sube con esto).
  const stacksCargaActiva = (estados, nombre) => {
    const e = (Array.isArray(estados) ? estados : []).find(x => x && x.nombre === nombre && x.activo !== false && !x.agotada && (n(x.cargas) > 0 || x.apila));   // con cargas (Enfocado) o que se apila (Acelerado)
    return e ? Math.max(1, n(e.stacks) || 1) : 0;
  };
  function agregarEstado0(estados, nuevo, o){
    if(!Array.isArray(estados) || !nuevo) return {ok: false, que: 'nada'};
    if(marcaTurno && nuevo.pasoTurno === undefined){ const m = marcaTurno(); if(m) nuevo.pasoTurno = m; }   // en qué turno se lo pusieron (turno propio)
    if(nuevo.activo !== false){
      const original = jefeProtege(o) ? JSON.parse(JSON.stringify(nuevo)) : null;
      const motivo = inmunidad(estados, nuevo, o);
      const quien = (o && o.nombre) || 'El jefe';
      if(motivo === 'Protección de jefe') reglaJefe({tipo: 'inmune', creepId: (o && o.id) || '', creepNombre: quien, estado: original, turnos: n(nuevo.turnos),
        txt: `🛡 ${quien} tiene Protección de jefe: ${nuevo.nombre} → inmune (no entró)`});
      if(motivo){ avisoInmune({motivo, estado: String(nuevo.nombre || ''), quien: String((o && o.nombre) || ''), id: String((o && o.id) || ''), ref: String((o && o.ref) || '')}); return {ok: false, que: 'bloqueado', motivo}; }
      // 🐞 La Vaquita de San Antonio (2026-11-10): el primer estado malo que le pone OTRO no entra y la vaquita se va (`o.vaquita`: lo pide quien
      // aplica un estado que viene de afuera — EstadosAplicar.aplicarACreep, FichaAcciones.aplicarEstadoRecibido, InvHabilidades.ponerEstado de lo
      // recibido —; lo propio, el editor y el «+ Estado» a mano no la gastan). Va después de las inmunidades: si ya era inmune, la vaquita sigue.
      if(o && o.vaquita){ const v = vaquitaEspanta(estados, nuevo, o); if(v) return {ok: false, que: 'bloqueado', motivo: VAQUITA_NOMBRE, vaquita: v}; }
      if(original && nuevo.polaridad === 'debuff' && JEFE_UN_TURNO.includes(nomJefe(nuevo)) && (nuevo.permanente || !(n(nuevo.turnos) > 0) || n(nuevo.turnos) > 1)){
        const antes = nuevo.permanente || !(n(nuevo.turnos) > 0) ? 'hasta que se lo saquen' : `${n(nuevo.turnos)} turnos`;
        nuevo.turnos = 1; nuevo.permanente = false; nuevo.jefeUnTurno = true;
        reglaJefe({tipo: 'unTurno', creepId: (o && o.id) || '', creepNombre: quien, estado: original, turnos: n(original.turnos), antes,
          txt: `🛡 ${quien} tiene Protección de jefe: ${nuevo.nombre} ${antes} → 1 turno (jefe)`});
      }
      if(esDesarmado(nuevo)) return {ok: true, que: 'desarme', estado: nuevo};   // ✋ paso 5 (P217): ya no es un estado; el arma cae al piso (el mapa, js/27)
      if(esMarca(nuevo)) for(let i = estados.length - 1; i >= 0; i--) if(esSigilo(estados[i])) estados.splice(i, 1);   // la marca le saca el sigilo
    }
    // 🔥 Una sola arma elemental a la vez (2026-10-21, dueño): la nueva reemplaza a la de otro elemento (la misma, se renueva como siempre).
    if(nuevo.armaElemental) for(let i = estados.length - 1; i >= 0; i--) if(estados[i] && estados[i].armaElemental && estados[i].nombre !== nuevo.nombre) estados.splice(i, 1);
    // 🛡 Un solo escudo elemental a la vez (2026-11-06): el nuevo reemplaza al de antes, de otro elemento o del mismo (se renueva).
    if(nuevo.escudoElemental) for(let i = estados.length - 1; i >= 0; i--) if(estados[i] && estados[i].escudoElemental && estados[i].nombre !== nuevo.nombre) estados.splice(i, 1);
    if(nuevo.armaduraRota){
      const ya = estados.find(e => e && e.armaduraRota);
      if(ya){ ya.stacks = Math.max(1, n(ya.stacks) || 1) + Math.max(1, Math.round(n(nuevo.stacks)) || 1); ya.activo = true; return {ok: true, que: 'acumulado', estado: ya}; }   // suma los que trae (2026-10-13)
    }
    const veneno = acumularVeneno(estados, nuevo);
    if(veneno) return {ok: true, que: nuevo.permanente ? 'yaLoTiene' : 'acumulado', estado: veneno};
    const sangrado = acumularSangrado(estados, nuevo);
    if(sangrado) return {ok: true, que: 'acumulado', estado: sangrado};
    // Vida extra (dueño, 2026-10-07: «quiero que se sumen»; 2026-11-03: «un solo valor, venga de donde venga»): otra Vida extra común se suma
    // a la que ya tiene, en el mismo estado (fundirVidaExtra: dura lo de la más larga). Los escudos de los anillos (soloEspecial / soloFisico) van aparte.
    if(esVidaExtraComun(nuevo) && n(nuevo.escudoMagico) > 0){
      juntarVidaExtra(estados);
      const ya = estados.find(esVidaExtraComun);
      if(ya){
        if(nuevo.escudoMagicoActual === undefined) nuevo.escudoMagicoActual = n(nuevo.escudoMagico);
        fundirVidaExtra(ya, nuevo);
        return {ok: true, que: 'acumulado', sumado: true, estado: ya};
      }
    }
    // Un estado que se apila (Debilitado, 2026-10-11): otra vez = un stack más y la duración vuelve a la del nuevo.
    if(nuevo.apila){
      const ya = estados.find(e => e && e.nombre === nuevo.nombre && e.apila && e.activo !== false);
      if(ya){ ya.stacks = Math.max(1, n(ya.stacks) || 1) + Math.max(1, Math.round(n(nuevo.stacks)) || 1); ya.turnos = n(nuevo.turnos); return {ok: true, que: 'acumulado', estado: ya}; }   // (de a los stacks que trae: la Tormentosa de nivel 2 entra con 2, P472)
    }
    // Una carga que se apila (Enfocado, 2026-10-11): si todavía no se gastó, suma un stack y su golpe crece (`golpePorStack` × stacks).
    if(nuevo.golpePorStack){
      const ya = estados.find(e => e && e.nombre === nuevo.nombre && e.golpePorStack && e.activo !== false && !e.agotada && n(e.cargas) > 0);
      if(ya){ ya.stacks = Math.max(1, n(ya.stacks) || 1) + 1; ya.golpe = golpeDeStacks(ya); return {ok: true, que: 'acumulado', estado: ya}; }
      nuevo.stacks = Math.max(1, n(nuevo.stacks) || 1);
      nuevo.golpe = golpeDeStacks(nuevo);
    }
    // 🛡 Varios protegidos a la vez (el Miti-Miti de nivel 2, P467, 2026-12-12: `protegeMax` 2): al mismo protegido se le renueva la marca; a otro,
    // se suma una marca nueva mientras haya lugar; sin lugar, sale la más vieja.
    if(nuevo.protege && Math.round(n(nuevo.protegeMax)) > 1 && nuevo.activo !== false){
      const marcas = estados.filter(e => e && e.nombre === nuevo.nombre && e.protege && !e.origenItem && !e.derivado);
      const mismo = marcas.find(e => e.protege === nuevo.protege);
      if(!mismo && marcas.length < Math.round(n(nuevo.protegeMax))){ estados.push(nuevo); return {ok: true, que: 'nuevo', estado: nuevo}; }
      const viejo = mismo || marcas[0];   // (la lista queda ordenada por la última vez que se marcó: la renovada o la nueva van al final)
      if(viejo){ const id = viejo.id; estados.splice(estados.indexOf(viejo), 1); if(mismo && id !== undefined) nuevo.id = id; estados.push(nuevo); return {ok: true, que: mismo ? 'renovado' : 'nuevo', estado: nuevo}; }
    }
    const igual = estados.find(e => e && e.nombre === nuevo.nombre && !e.origenItem && !e.derivado);
    if(igual){
      const id = igual.id;
      Object.keys(igual).forEach(k => { delete igual[k]; });
      Object.assign(igual, nuevo, id !== undefined ? {id} : {});
      return {ok: true, que: 'renovado', estado: igual};
    }
    estados.push(nuevo);
    return {ok: true, que: 'nuevo', estado: nuevo};
  }

  /* ---------- Un preset con los números que manda la habilidad ----------
     Cuando una habilidad, trampa o zona aplica un estado estándar (Veneno, Sangrado…) con sus propios números, esos números
     mandan sobre los del preset: turnos, bonos, daño/cura por turno, escudo, detalle y, en el Veneno (no el severo), los
     stacks (que son también sus turnos). `base` es la copia del preset (se modifica y se devuelve); `campoHp` es el nombre
     del daño por turno en esa herramienta ('hpTurno' en creeps, 'hpturno' en la ficha). Antes (hasta el 2026-09-30) la
     ficha solo respetaba turnos y escudo: un Veneno ×3 de la Nube tóxica le llegaba ×4 a un personaje. */
  function ajustarPreset(base, spec, campoHp){
    const s = spec || {};
    if(s.turnos !== undefined && s.turnos !== null) base.turnos = n(s.turnos);
    if(n(s.turnos) > 0 && base.permanente) base.permanente = false;   // con turnos puestos, vence (ej. Sangrado por 2 turnos de un arma, 2026-10-03)
    if(Array.isArray(s.mods) && s.mods.length) base.mods = s.mods.map(m => ({stat: m.stat, val: n(m.val)}));
    if(n(s.hp)) base[campoHp || 'hpTurno'] = n(s.hp);
    if(n(s.stacks) && base.esVeneno && !base.permanente){ base.stacks = n(s.stacks); base.turnos = base.stacks; }
    if(n(s.stacks) && (base.esSangrado || base.esQuemadura)) base.stacks = n(s.stacks);   // un arma que deja Sangrado con más stacks (2026-10-03)
    if(n(s.stacks) && (base.esEscarcha || base.armaduraRota)) base.stacks = Math.max(1, Math.round(n(s.stacks)));   // la Carga Elemental (Escarcha ×N, Armadura rota ×N) y la Armadura rota doble de un arma en un creep (2026-10-13)
    if(n(s.escudoMagico)) base.escudoMagico = n(s.escudoMagico);
    // ⬆ Nivel 2 del Support (P470, 2026-12-13): `modsVal` pone ese número en cada bono del estado (Bendecido +2, Empower +4, Crítico frecuente +2),
    // sin copiar la lista (Bendecido tiene 13); y un detalle que empieza con «⬆» reemplaza el del estado, para que diga el número que de verdad suma.
    if(n(s.modsVal) > 0 && Array.isArray(base.mods)) base.mods = base.mods.map(m => ({...m, val: Math.sign(n(m.val) || 1) * Math.round(n(s.modsVal))}));
    if(typeof s.detalle === 'string' && /^⬆/.test(s.detalle)) base.detalle = s.detalle;
    // ⬆ El número de la habilidad en nivel 2 (P463, 2026-12-12): el Sacadito con 15 No2, el Estoicismo con +3 por enemigo.
    if(n(s.sacadito) > 0 && base.sacadito !== undefined) base.sacadito = Math.round(n(s.sacadito));
    if(n(s.estoico) > 0 && base.estoico !== undefined) base.estoico = Math.round(n(s.estoico));
    // (el Asalto de nivel 2, P466): el Sprint de 5 casilleros, el Arma envenenada de 3 cargas y Veneno ×4.
    if(n(s.sprint) > 0 && base.sprint !== undefined) base.sprint = Math.round(n(s.sprint));
    if(n(s.cargas) > 0 && base.cargas !== undefined) base.cargas = Math.round(n(s.cargas));
    if(s.golpe && typeof s.golpe === 'object' && base.golpe) base.golpe = JSON.parse(JSON.stringify(s.golpe));
    // (el Tanque de nivel 2, P467): el Aura de espinas que devuelve la mitad y el Aguante con tope de nivel + 2 dados.
    if(s.devuelveMitad && base.espinas) base.devuelveMitad = true;
    if(n(s.absorbeMax) > 0 && base.absorbeMax !== undefined) base.absorbeMax = Math.round(n(s.absorbeMax));   // la Armadura arcana de nivel 2: hasta 18 (P468)
    if(n(s.aguanteMas) > 1 && base.aguante) base.aguanteMas = Math.min(4, Math.round(n(s.aguanteMas)));
    if(n(s.stacks) && base.apila && !base.esVeneno) base.stacks = Math.max(1, Math.round(n(s.stacks)));   // uno que se apila, con más stacks de entrada (la Maldición tormentosa de nivel 2: 2, P472)
    if(n(s.stacks) && base.repetir) base.stacks = Math.max(1, Math.min(3, n(s.stacks)));   // Repitiendo (2026-10-13): cuántos disparos encadena
    if(s.detalle) base.detalle = s.detalle;
    // 🎲 El dado del Arma elemental (2026-12-05): el golpe del estado y su descripción con el dado de la habilidad.
    const gd = s.golpeDado ? armaDadoNorm(s.golpeDado) : '';
    if(gd && base.golpe && Array.isArray(base.golpe.efectos) && base.golpe.efectos[0]){
      base.golpe = {...base.golpe, efectos: base.golpe.efectos.map((e, i) => i === 0 ? {...e, dado: gd} : e)};
      base.golpeDado = gd;
      if(base.detalle) base.detalle = conDadoTxt(base.detalle, gd);
    }
    return base;
  }

  /* ¿El estado que pone una habilidad o un ítem al usarse (efectoNombre…) no vence? (P137, 2026-10-01, igual para personajes,
     invocaciones y creeps): si la habilidad/ítem lo dice (efectoPermanente, la casilla "No vence" / "Sin límite"), manda eso;
     si nunca se tocó, lo que diga el estado (`preset`). */
  function efectoPermanente(src, preset){
    const v = src && src.efectoPermanente;
    return v !== undefined && v !== null ? !!v : !!(preset && preset.permanente);
  }

  /* ---------- Pasivas que dan un estado (2026-10-16, dueño: «Vuela debería ser una habilidad pasiva también… en la abeja») ----------
     Una pasiva con `estado` (el nombre de un preset de comun/estados-presets.js) mantiene ese estado puesto, permanente, mientras la tenga —
     como los ítems que dan un estado. Va en la lista de estados de siempre (así lo leen el mapa, el duelo y las inmunidades sin nada nuevo),
     marcado con `origenPasiva` (el id de la pasiva): si se lo borran vuelve; si se saca la pasiva, se va; siempre queda igual al preset
     (si el preset cambia, cambia con él; se respeta si está pausado). Uno con el mismo nombre que ya estaba puesto a mano se adopta (no se duplica). `presets`: la lista en la forma de la herramienta (estadosPresetFicha / estadosPresetCreep);
     `nuevoId()`: un id. → true si cambió algo. Igual para personajes, creeps e invocaciones. */
  // 🩸 Maldito (2026-10-17): cuánta vida saca cada punto de SP que se paga (0 si no está maldito).
  const sangraPorSp = estados => activos(estados).some(e => e.sangraSp) ? 1 : 0;
  function sincronizarEstadosDePasivas(estados, pasivas, presets, nuevoId){
    if(!Array.isArray(estados)) return false;
    const conEstado = (pasivas || []).filter(p => p && String(p.estado || '').trim());
    const ids = new Set(conEstado.map(p => p.id));
    let cambio = false;
    for(let i = estados.length - 1; i >= 0; i--) if(estados[i] && estados[i].origenPasiva && !ids.has(estados[i].origenPasiva)){ estados.splice(i, 1); cambio = true; }
    const mismo = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
    conEstado.forEach(p => {
      let pre = (presets || []).find(x => x && (mismo(x.nombre, p.estado) || (x.alias || []).some(a => mismo(a, p.estado))));
      // 🧪 «Débil al ácido»… (2026-12-22): no están en la lista, se arman por el nombre. Como «otro»: es su naturaleza (no se purga ni cuenta como estado malo).
      const elem = pre ? null : elementosDeNombre(p.estado);
      if(elem) pre = {...estadoElemental(elem.tipo, elem.els), polaridad: 'otro', natural: true};
      // El que ya está (de la pasiva, o uno suelto con ese nombre que se adopta) queda igual al preset: si el preset cambia, cambia con él
      // (solo se respeta si está pausado y su id).
      const ya = estados.find(e => e && e.origenPasiva === p.id) || estados.find(e => e && !e.origenPasiva && mismo(e.nombre, p.estado));
      if(ya){
        // Solo lo que dice el preset (lo que el turno le agrega por su cuenta, como `recien`, queda): así no cambia en cada pasada.
        const base = {...(pre ? {stacks: 1, ...structuredClone(pre)} : {}), permanente: true, turnos: 0, origenPasiva: p.id};
        Object.keys(base).forEach(k => { if(k !== 'id' && JSON.stringify(ya[k]) !== JSON.stringify(base[k])){ ya[k] = base[k]; cambio = true; } });
        return;
      }
      if(!pre) return;
      estados.push({stacks: 1, ...structuredClone(pre), id: nuevoId ? nuevoId() : 'ps' + Math.random().toString(36).slice(2, 9), activo: true, permanente: true, turnos: 0, origenPasiva: p.id});
      cambio = true;
    });
    return cambio;
  }

  /* ---------- Los controles (CC) y con qué se resisten (2026-10-18, dueño, P210) ----------
     CC es el paraguas (la marca `esCC`: la Inmunidad a CC los frena a todos). Adentro, por grupo: los mentales (Res.Mt; además los frena la
     Inmunidad mental) y los del cuerpo (aturdimiento, heridas, sentidos, atrapar, equilibrio, desarme), cada uno con su stat. El estado dice con
     qué se resiste por defecto (los asistentes de la Ejecución y de las trampas lo proponen solos); una habilidad puntual lo puede cambiar.
     Silencio como mental y Ceguera con Res.CC: confirmados por el dueño. Un estado propio puede traer `grupoCC` o `esMental`. */
  const GRUPOS_CC = {
    mental: {label: 'Mentales', icono: '🧠', resiste: 'resm', estados: ['Miedo', 'Pánico', 'Malviaje de floripondio', 'Confusión', 'Provocado', 'Sueño', 'Silencio']},
    aturdimiento: {label: 'Aturdimiento', icono: '💫', resiste: 'rescc', estados: ['Stun', 'Pajaritos', 'Parálisis', 'Exhausto']},
    herida: {label: 'Heridas', icono: '🦵', resiste: 'rescc', estados: ['Lisiado', 'Rengo']},
    sentidos: {label: 'Sentidos', icono: '👁', resiste: 'rescc', estados: ['Ceguera']},
    atrapar: {label: 'Atrapar', icono: '⛓', resiste: 'fue', estados: ['Inmovilizado', 'Lento', 'Mordido', 'Agarrado']},
    equilibrio: {label: 'Equilibrio', icono: '🤸', resiste: 'agl', estados: ['Sentado']},
    desarme: {label: 'Desarme', icono: '✋', resiste: 'fue', estados: ['Desarmado', 'Desarme']},
  };
  const RESISTE_ETQ = {resm: 'Res.Mt', rescc: 'Res.CC', fue: 'Fuerza', agl: 'Agilidad'};
  const nombreEstadoBase = e => String((e && typeof e === 'object' ? e.nombre : e) || '').trim().toLowerCase();
  // El grupo de control de un estado (o de su nombre): '' si no es un control.
  function grupoCC(e){
    if(e && typeof e === 'object' && e.grupoCC && GRUPOS_CC[e.grupoCC]) return e.grupoCC;
    const n = nombreEstadoBase(e);
    if(!n) return '';
    for(const [k, g] of Object.entries(GRUPOS_CC)) if(g.estados.some(x => x.toLowerCase() === n)) return k;
    return e && typeof e === 'object' && e.esMental ? 'mental' : '';
  }
  const esMental = e => !!(e && typeof e === 'object' && e.esMental) || grupoCC(e) === 'mental';
  const esControl = e => !!(e && typeof e === 'object' && e.esCC) || !!grupoCC(e);
  // Con qué se resiste por defecto: el id del stat ('resm', 'rescc', 'fue', 'agl') y su etiqueta ('Res.Mt'…). '' si no es un control.
  const resisteCC = e => { const g = GRUPOS_CC[grupoCC(e)]; return g ? g.resiste : ''; };
  const resisteCCEtq = e => RESISTE_ETQ[resisteCC(e)] || '';

  /* ---------- Inmunidades ----------
     ¿Este debuff rebota en quien lo recibe? Devuelve el motivo ('Invulnerable', 'Inmunidad a CC', 'Sangre pura',
     'Coagulación extrema', 'Vuela' (Sentado y Rengo), 'Protección de jefe') o false. `o.jefe`: un creep jefe (P95 v2: JEFE_INMUNE / JEFE_UN_TURNO). */
  // Marcado (2026-10-05): mientras dure no puede entrar en sigilo, y al ponérselo se le cae el que tenía.
  const esSigilo = e => String((e && e.nombre) || '').trim().toLowerCase() === 'sigilo';
  const esMarca = e => !!e && (!!e.marcado || String(e.nombre || '').trim().toLowerCase() === 'marcado');
  const marcadoEn = estados => activos(estados).some(esMarca);
  /* 😈 Protección de jefe, segunda versión (P95, dueño, 2026-11-01): un creep jefe es INMUNE a los controles que apagan la pelea (Stun, Sueño,
     Parálisis, Confusión, Pánico) y RESISTENTE a otros: le duran como máximo 1 turno (Pajaritos, Miedo, Provocado, Silencio, Ceguera,
     Inmovilizado, Agarrado, Sentado, Exhausto; los que no vencen —Agarrado, Sentado— también quedan en 1 turno). El resto le entra normal
     (Desarmado tampoco aplica: dura hasta que levanta el arma). Sigue el +1 Res.Esp (CreepCalculo). Avisa en la Mesa: avisarJefe. */
  const JEFE_INMUNE = ['stun', 'sueño', 'parálisis', 'confusión', 'pánico', 'malviaje de floripondio'];   // 🌺 (2026-11-01)
  const JEFE_UN_TURNO = ['pajaritos', 'miedo', 'provocado', 'silencio', 'ceguera', 'cegado', 'cegada', 'inmovilizado', 'agarrado', 'sentado', 'exhausto'];
  /* 💥 La protección se rompe (N24, dueño, 2026-12-24: «lo que se pueda romper me parece impecable como lo interpretaste»). El jefe tiene cargas (3, o
     `jefeCargasMax`); cada vez que la protección frena o acorta algo gasta una (js/90 del mapa y GM Tools). En 0 se rompe (`jefeRota` = {ronda, id, turno}:
     cuándo): por una ronda entera todo le entra normal, también la muerte de una tabla; después vuelve llena. La cuenta es la corona del token, una punta por carga. */
  const JEFE_CARGAS = 3;
  const jefeMax = sc => Math.max(1, Math.min(9, Math.round(n(sc && sc.jefeCargasMax)) || JEFE_CARGAS));
  const jefeProtege = o => !!(o && o.jefe && !o.sinJefe && !o.jefeRota);
  const jefeQuedan = sc => sc && sc.jefeRota ? 0 : !sc || sc.jefeCargas === undefined || sc.jefeCargas === null ? jefeMax(sc) : Math.max(1, Math.min(jefeMax(sc), Math.round(n(sc.jefeCargas))));
  function jefeLlenar(sc){ const habia = !!sc && (!!sc.jefeRota || sc.jefeCargas !== undefined); if(sc){ delete sc.jefeRota; delete sc.jefeCargas; } return habia; }
  function jefeRomper(sc, ahora){ delete sc.jefeCargas; sc.jefeRota = {...(ahora || {}), si: true}; }
  function jefeGastar(sc, ahora){   // → {quedan, rota} o null si no lo protege
    if(!jefeProtege(sc)) return null;
    const q = jefeQuedan(sc) - 1;
    if(q <= 0){ jefeRomper(sc, ahora); return {quedan: 0, rota: true}; }
    sc.jefeCargas = q;
    return {quedan: q, rota: false};
  }
  // ¿Ya pasó la ronda entera? `ini` = {ronda, turno, orden: [ids]}: al llegar, en la ronda siguiente, al turno en que se rompió (o más allá).
  function jefeVuelve(rota, ini){
    if(!rota || !ini || !(n(rota.ronda) > 0)) return false;
    const r = n(ini.ronda), r0 = n(rota.ronda);
    if(r < r0 || r > r0 + 1) return true;   // otro combate, o ya pasó de largo
    if(r === r0) return false;
    const i = (ini.orden || []).indexOf(rota.id);
    return n(ini.turno) >= (i >= 0 ? i : n(rota.turno));
  }
  const nomJefe = e => String((e && e.nombre) || '').trim().toLowerCase();
  /* No es obligatoria (dueño, 2026-11-01: «un recordatorio de reglas y una opción de automatización… que el GM pueda definir sobre la marcha»): la regla
     se aplica por defecto y, apenas pasa, `reglaJefe(info)` le avisa a la pantalla. Si la pantalla define `window.avisoJefe(info)` (el mapa y GM Tools,
     en la del GM) se la muestra (el mapa: cartel flotante y botón junto al token, N23; GM Tools: la pregunta) y, si elige aplicarlo igual, lo vuelve a poner con `{sinJefe: true}`. Si no,
     una línea en la Mesa. info = {tipo: 'inmune'|'unTurno', creepId, creepNombre, estado (como llegó, sin recortar), turnos (los que traía), txt}.
     Va fuera de la transacción (setTimeout) y una sola vez aunque la transacción se repita. */
  /* 🐞 Vaquita de San Antonio (dueño, 2026-11-10): «mientras lo tengas activo, el primer debuff que te entre se cancela automáticamente». La del
     consumible (permanente, hasta que espanta algo) y la del anillo (`vaquitaAnillo`, una por combate: la pone el mapa al empezar, js/25). Si hay de las
     dos, se gasta primero la del anillo (la del consumible se guarda para otro combate). `vaquitaEspanta(estados, est, o)`: si `est` es malo y hay una
     vaquita activa, la saca de `estados` y devuelve {estado, deAnillo, quien}; si no, null. Avisa con `avisoVaquita` (fuera de la transacción, una vez). */
  const VAQUITA_NOMBRE = 'Vaquita de San Antonio';
  const esVaquita = e => !!e && e.activo !== false && (!!e.vaquita || /^Vaquita de San Antonio/i.test(String(e.nombre || '')));
  function vaquitaEspanta(estados, est, o){
    if(!Array.isArray(estados) || !est || est.polaridad !== 'debuff' || est.activo === false) return null;
    const idx = estados.map((e, i) => esVaquita(e) ? i : -1).filter(i => i >= 0);
    if(!idx.length) return null;
    const i = idx.find(k => estados[k].vaquitaAnillo) ?? idx[0];
    const deAnillo = !!estados[i].vaquitaAnillo;
    estados.splice(i, 1);
    const info = {estado: String(est.nombre || 'un estado'), deAnillo, quien: String((o && o.nombre) || '')};
    avisoVaquita(info);
    return info;
  }
  let vaquitaUltimo = {txt: '', t: 0};
  function avisoVaquita(info){
    const txt = `🐞 ${info.quien ? info.quien + ': l' : 'L'}a vaquita de San Antonio${info.deAnillo ? ' (del anillo)' : ''} espantó ${info.estado}`;
    info.txt = txt;
    const ahora = Date.now();
    if(vaquitaUltimo.txt === txt && ahora - vaquitaUltimo.t < 4000) return;
    vaquitaUltimo = {txt, t: ahora};
    setTimeout(() => {
      if(typeof window !== 'undefined' && typeof window.avisoVaquita === 'function'){ try{ window.avisoVaquita(info); return; }catch(e){ console.error(e); } }
      if(typeof mesaLinea === 'function'){ try{ mesaLinea(txt, '', ''); }catch(e){} }
      if(typeof toast === 'function'){ try{ toast(txt); }catch(e){} }
    }, 0);
  }
  /* 🛡 El cartel flotante de lo que no entra por una inmunidad (dueño, 2026-11-20: «que también salte el cartel flotante desde el token, en un
     azul-plateado que diga "INVULNERABLE"… o también "INMUNE A TÓXICO"»). `cartelInmune(motivo, que)` → el texto del cartel: «INVULNERABLE» si lo
     frena la invulnerabilidad (Invulnerable / Titilando); «INMUNE A <QUE>» con cualquier otra inmunidad (`que` = el estado que no entró, o
     el tipo de daño); '' si el motivo no es una inmunidad (Marcado, la Vaquita, sin armadura, la Piedra bezoar).
     `avisoInmune(info)`: cada vez que `agregarEstado` frena un estado por una inmunidad le avisa a la pantalla (`window.avisoInmune`, el mapa y la
     ficha), fuera de la transacción y una sola vez aunque se repita. info = {motivo, estado, quien (nombre), id (creep), ref («fichaId» o
     «fichaId~invId»), texto}. La Protección de jefe no pasa por acá: su cartel lo decide el GM (avisoJefe). */
  function cartelInmune(motivo, que){
    const m = String(motivo || '').trim();
    if(!m || /^marcado$/i.test(m) || /vaquita|bezoar|no tiene armadura/i.test(m)) return '';
    if(/^(invulnerable|titilando)/i.test(m)) return 'INVULNERABLE';
    const q = String(que || '').trim();
    return q ? `INMUNE A ${q.toUpperCase()}` : 'INMUNE';
  }
  let inmuneUltimo = {clave: '', t: 0};
  function avisoInmune(info){
    if(!info || /^protecci[oó]n de jefe$/i.test(String(info.motivo || '').trim())) return;
    info.texto = cartelInmune(info.motivo, info.estado);
    if(!info.texto) return;
    const clave = [info.ref, info.id, info.quien, info.texto].join('|'), ahora = Date.now();
    if(inmuneUltimo.clave === clave && ahora - inmuneUltimo.t < 1500) return;
    inmuneUltimo = {clave, t: ahora};
    setTimeout(() => {
      if(typeof window !== 'undefined' && typeof window.avisoInmune === 'function'){ try{ window.avisoInmune(info); }catch(e){ console.error(e); } }
    }, 0);
  }
  let jefeUltimo = {txt: '', t: 0};
  function reglaJefe(info){
    const ahora = Date.now();
    if(jefeUltimo.txt === info.txt && ahora - jefeUltimo.t < 4000) return;
    jefeUltimo = {txt: info.txt, t: ahora};
    setTimeout(() => {
      if(typeof window !== 'undefined' && typeof window.avisoJefe === 'function'){ try{ window.avisoJefe(info); return; }catch(e){ console.error(e); } }
      if(typeof mesaLinea === 'function'){ try{ mesaLinea(info.txt, '', ''); }catch(e){} }
      if(typeof toast === 'function'){ try{ toast(info.txt); }catch(e){} }
    }, 0);
  }
  function inmunidad(estados, est, o){
    if(est && esSigilo(est) && marcadoEn(estados)) return 'Marcado';
    if(!est || est.polaridad !== 'debuff') return false;
    if(jefeProtege(o) && JEFE_INMUNE.includes(nomJefe(est))) return 'Protección de jefe';   // 😈 P95 v2 (dueño, 2026-11-01)
    if(o && o.armaNatural && esDesarmado(est)) return 'Arma natural';   // (dueño, 2026-10-08): no se le cae — su arma es parte del cuerpo
    const act = activos(estados);
    if(act.some(e => e.invulnerable)) return 'Invulnerable';
    if(esControl(est) && act.some(e => e.inmunidadCC)) return 'Inmunidad a CC';
    if(esMental(est) && act.some(e => e.inmunidadMental)) return 'Inmunidad mental';   // (2026-10-18, P210) solo los controles mentales
    if(est.esVeneno && act.some(e => e.sangrePura)) return 'Sangre pura';
    if(est.esSangrado && act.some(e => e.coagulacionExtrema)) return 'Coagulación';
    if(est.esVeneno && multElemDe(act, 'toxico') === 0) return 'Inmune a lo tóxico';   // 🧪 (dueño, 2026-12-22)
    if(est.esQuemadura && multElemDe(act, 'fuego') === 0) return 'Inmune al fuego';
    if((est.sentado || est.rengo) && act.some(e => e.volador)) return 'Vuela';   // (dueño, 2026-10-16) no se lo tira al piso ni se lo deja rengo
    return false;
  }

  /* ---------- Usar una habilidad (paso 3, 2026-09-30) ----------
     Lo mismo para personaje, invocación y creep: en qué modo se ejecuta, qué cuesta, si se puede usar ahora, hasta dónde
     llega y lo que el cuadro del duelo necesita (la ✨ Ejecución). Cada herramienta pone lo suyo: de dónde salen los stats
     del que la usa, las etiquetas y la X del costo variable (solo los personajes la tienen). */
  const MODOS_HAB = ['manual', 'semi', 'auto'];
  const nf = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };   // como num() de las herramientas: '2 No2' = 2
  // 📣 manual / 💰 semi / ✨ auto. `duelo`: la Ejecución que tiene armada (la propia o la de su plantilla); las viejas sin
  // `modo` lo deducen: automatizada === false → manual, con Ejecución → auto, el resto → semi. null = nueva, sin elegir.
  function modoHab(h, duelo){
    if(!h) return 'semi';
    if(h.modo === null) return null;
    if(MODOS_HAB.includes(h.modo)) return h.modo;
    if(h.automatizada === false) return 'manual';
    return duelo ? 'auto' : 'semi';
  }
  // Qué arma la Ejecución: 'arma' (ataque con arreglos), 'flash' (reacción), 'zona' (persistente) o 'dirigida'.
  function tipoEjecucion(c){
    if(!c || typeof c !== 'object') return '';
    if(c.modo === 'arma' || c.modo === 'flash') return c.modo;
    return c.objetivo === 'zona' ? 'zona' : 'dirigida';
  }
  // Cambia la «X» del costo variable por el número elegido, en una fórmula («1dX», «X+2») o en un texto libre.
  // \bx\b sola no alcanza: en «1dX» la X queda pegada a la «d»; por eso la segunda pasada para «dX»/«Xd».
  function sustituirX(formula, X){
    const s = String(Math.max(0, Math.round(nf(X))));
    return String(formula || '').replace(/\bx\b/gi, s).replace(/dx/gi, 'd' + s).replace(/xd/gi, s + 'd');
  }
  const esCostoAtaque = h => String((h && h.nitrosCosto) ?? '').trim().toUpperCase() === 'ATAQUE';
  const esCostoX = v => /x/i.test(String(v ?? ''));
  // No2 de una habilidad: "ATAQUE" = lo que cuesta un ataque con su arma (y cuenta como ese ataque), X = se elige al
  // usarla (acá 0), sin cargar (undefined/null) = el costo por defecto de quien la usa.
  function costoNitrosHab(h, costoAtaque, porDefecto){
    if(esCostoAtaque(h)) return nf(typeof costoAtaque === 'function' ? costoAtaque() : costoAtaque);
    if(esCostoX(h && h.nitrosCosto)) return 0;
    return nf((h && h.nitrosCosto) ?? porDefecto);
  }
  // ¿Se puede usar ahora? '' = sí; si no, el motivo. Se cobra lo que la habilidad tenga cargado, sea de quien sea (P133):
  // cooldown, No2 y vida (tiene que sobrar vida después de pagarla). Una 📣 manual no cobra nada.
  function bloqueoHab(h, o){
    o = o || {};
    if(o.modo === 'manual') return '';
    if(h && h.unaVez && h.unaVezUsada) return 'Ya la usó en este combate (una vez por combate)';   // 💨 Segundo aliento (2026-10-27)
    if(nf(h && h.cdActual) > 0) return `Cooldown · ${nf(h.cdActual)} turno(s)`;
    if(o.nitros !== undefined && faltaNo2(o.nitros, o.costo)) return 'Sin No2';
    if(o.hp !== undefined && nf(h && h.hpCosto) > 0 && nf(o.hp) <= nf(h.hpCosto)) return 'Sin vida';
    return '';
  }
  // Hasta dónde llega (casilleros; 0 = sin límite, no resalta). `stat(id)` da el Rango ('rng') de quien la usa. En automático, lo especial
  // (PdG.Esp, Ef.Esp) usa el Rango y el resto no resalta. El rango lo da la Destreza, siempre (dueño, 2026-10-07): ya no hay Rango de casteo
  // del Especial; una habilidad vieja con alcance 'casteo' usa el Rango.
  function alcanceHab(c, statTira, stat){
    const modo = c && c.alcance !== undefined ? c.alcance : 'auto';
    const v = id => { const x = Number(stat ? stat(id) : 0); return Number.isFinite(x) ? Math.max(0, Math.round(x)) : 0; };
    if(modo === 'casteo' || modo === 'rango') return v('rng');
    if(modo === 'adyacente') return 1;
    if(modo === 'ilimitado') return 0;
    if(modo === 'fijo') return Math.max(0, Math.round(nf(c.alcanceN)));
    return statTira === 'pdgmg' || statTira === 'dmgesp' ? v('rng') : 0;
  }
  /* La cura con dados (2026-10-07, dueño: Varita de cura 1d10, cura mayor 2d8): `cura` puede ser un número o una fórmula («1d10», «2d8+1»);
     la fórmula se tira acá, una vez, al armar la Ejecución (el resto del camino —duelo, ficha, mapa, creeps— sigue recibiendo un número).
     → {cura, formula, rolls} o null. */
  const ES_FORMULA_CURA = /^\s*\d*d\d+(\s*[+-]\s*\d+)?\s*$/i;
  function curaTirada(v){
    if(typeof v === 'string' && ES_FORMULA_CURA.test(v) && typeof tirarDados === 'function'){
      const r = tirarDados(v.replace(/\s+/g, ''));
      if(r) return {cura: Math.max(0, Math.round(nf(r.total))), formula: v.replace(/\s+/g, ''), rolls: r.rolls || []};
    }
    return null;
  }
  // Un efecto de la Ejecución, en la forma que usa el cuadro del duelo (y el estado que pone, `spec`).
  /* 🔮 Talismanes (2026-10-18, dueño): lo que dejan al hacerle daño especial a alguien, una vez por turno (la Cabeza reducida, el Muñeco vudú:
     `alDanoEspecial` = {nombre, turnos}). → [{nombre, turnos, de}]. Lo aplica el mapa del GM con el daño del duelo (vtt-hexgrid/js/53). */
  function talismanesDanoEsp(items){
    return (items || []).filter(i => i && i.alDanoEspecial && i.alDanoEspecial.nombre).slice(0, 3)
      .map(i => ({nombre: String(i.alDanoEspecial.nombre), turnos: Math.max(1, Math.round(nf(i.alDanoEspecial.turnos)) || 1), de: String(i.nombre || '').slice(0, 40)}));
  }
  // `valorDe(statId)` (2026-10-20): los stats de quien la usa — un estado que se suelta contra uno de ellos (`soltar.difStat`, la Red Nerubian:
  // Fuerza contra tu Ef.Esp) lleva ese valor como dificultad. `difMin` (2026-10-23, dueño: los pergaminos, «algo que pagaste»): nunca menos que eso
  // (el Pergamino de red Nerubian: tu Ef.Esp neto, mínimo 6). Vale igual en las zonas, las trampas de una habilidad y el soltarse de un ataque.
  function efectoDeEjecucion(e, valorDe){
    // «Pierde No2» (2026-10-02, Sonic Boom): el objetivo pierde `no2` (+ la diferencia entre las tiradas) No2; en 0, Sentado.
    // La purga (2026-10-07, Varita de la purga): le saca el estado malo más reciente (el mapa elige cuál: js/13 dueloAplicarEfecto).
    if(e && e.purga) return {nombre: 'Purga', caras: 1, exitos: 1, spec: null, purga: true, ...(nf(e.purgaN) > 1 ? {purgaN: Math.min(5, Math.round(nf(e.purgaN))), detalle: `Le saca los ${Math.min(5, Math.round(nf(e.purgaN)))} estados malos más recientes.`} : {detalle: 'Le saca el estado malo más reciente.'})};   // ⬆ purgaN: el Milagro de nivel 2 (P470) saca dos, en una sola purga
    // 🧿 Disipar (2026-10-25, el Debuffer; dueño: «el usuario de disipar elige cuál quitar»): le saca uno de sus estados buenos; cuál, lo elige quien lo usa (js/13).
    if(e && e.disipar) return {nombre: 'Disipar', caras: 1, exitos: 1, spec: null, disipar: true, detalle: 'Le saca uno de sus estados buenos: lo elige quien lo usa.'};
    // 🚫 Anulación (2026-11-01, dueño: el «Dispel Magic»): le saca UNO de sus estados buenos mágicos, el que elige quien la usa (2026-11-02, dueño: «no puede
    // cancelar todos los estados, tiene que elegir uno»; Combatiente.esEstadoMagico); a una invocación, la hace desaparecer (js/13).
    // 🧠 Control Mental (P476): no es un estado; si entra, el mapa arranca el control (vtt-hexgrid/js/164).
    if(e && e.controlMental) return {nombre: 'Control mental', caras: 1, exitos: 1, spec: null, controlMental: true, ...(Math.round(Number(e.controlNo2Mas) || 0) > 0 ? {controlNo2Mas: Math.min(9, Math.round(Number(e.controlNo2Mas)))} : {}), detalle: String(e.detalle || 'Si entra, quien lo lanzó maneja al creep hasta que se le acaben los No2.').slice(0, 200)};
    if(e && e.anula) return {nombre: 'Anulación', caras: 1, exitos: 1, spec: null, anula: true, detalle: 'Le saca uno de sus estados buenos mágicos, el que elija quien la usa; una invocación desaparece.'};
    // 🥁 Baja cooldowns (2026-10-25, el Support, Redoble de tambores): a un creep que trabaja con cooldown, −`bajaCd` a cada cooldown activo (js/13).
    if(e && nf(e.bajaCd) > 0) return {nombre: 'Baja cooldowns', caras: 1, exitos: 1, spec: null, bajaCd: Math.round(nf(e.bajaCd)),
      ...(nf(e.spRecupera) > 0 ? {spRecupera: Math.round(nf(e.spRecupera))} : {}),   // 🔋 Pila pila (2026-11-01): si trabaja con SP, recupera N SP
      detalle: `Si trabaja con cooldown: −${Math.round(nf(e.bajaCd))} a cada cooldown activo.${nf(e.spRecupera) > 0 ? ` Si trabaja con SP: recupera ${Math.round(nf(e.spRecupera))} SP.` : ''}`};
    if(e && e.no2 !== undefined) return {nombre: 'Pierde No2', caras: 1, exitos: 1, spec: null, no2: Math.max(0, Math.round(nf(e.no2))), no2Dif: !!e.no2Dif, no2Sentado: !!e.no2Sentado, ...(Math.round(nf(e.no2DifCada)) > 1 ? {no2DifCada: Math.round(nf(e.no2DifCada))} : {}),
      detalle: `Pierde ${nf(e.no2)}${e.no2Dif ? (Math.round(nf(e.no2DifCada)) > 1 ? ` + 1 por cada ${Math.round(nf(e.no2DifCada))} de diferencia` : ' + la diferencia') : ''} No2${e.no2Sentado ? '; si se queda sin No2, queda Sentado' : ''}.`};
    // Con probabilidad (2026-10-05, armas especiales): `caras`/`exitos` como los efectos de un arma (33 % = 5 o 6 en d6: el duelo tira un d3 como d6); sin eso, entra siempre.
    const caras = Math.max(1, Math.round(nf(e.caras)) || 1);
    return {nombre: e.nombre || (e.cura ? 'Curación' : ''), caras, exitos: Math.min(caras, Math.max(1, Math.round(nf(e.exitos)) || 1)), ...(e.detalle ? {detalle: String(e.detalle)} : {}),
      ...(nf(e.vuela) > 0 ? {vuela: Math.round(nf(e.vuela))} : {}), ...(e.tele ? {tele: true} : {}),   // 🔮 (P438)
      // 🧪 Tolerar el efecto (2026-11-03, la Espina tóxica: «puede tirar resistencia especial para tolerar el veneno»): `tolera = {stat, contra}` —
      // el golpeado tira su `stat` contra el `contra` de quien la usa (su valor viaja acá, `valor`); si lo supera, el estado no entra (el daño, sí).
      ...(e.tolera && e.tolera.stat ? {tolera: {stat: String(e.tolera.stat), contra: String(e.tolera.contra || 'dmgesp'),
        valor: typeof valorDe === 'function' && Number.isFinite(Number(valorDe(e.tolera.contra || 'dmgesp'))) ? Math.round(Number(valorDe(e.tolera.contra || 'dmgesp'))) : Math.round(nf(e.tolera.valor))}} : {}),
      ...(e.clava ? {clava: {turnos: Math.min(6, Math.max(1, Math.round(nf(e.clava.turnos)) || 3))}} : {}),   // 📌 Clavar a la pared (2026-10-26): si choca contra algo sólido, Inmovilizado (vtt-hexgrid/js/13 dueloEmpujar)
      ...(nf(e.empuja) > 0 ? {empuja: Math.round(nf(e.empuja))} : {}),   // lo empuja N casillas, lejos de quien la usa (2026-10-08, ráfaga helada, vendaval)   // el arma vuela N casillas (el Desarmado de la Varita del desarme, 2026-10-07)
      ...(nf(e.veces) > 1 ? {veces: Math.round(nf(e.veces))} : {}),   // 🫳 el Bolsillo ajeno de nivel 2 (P466): roba N unidades
      ...(nf(e.oroX) > 1 ? {oroX: Math.round(nf(e.oroX))} : {}),   // 💰 y el oro por N
      ...(nf(e.marcaNivel) > 1 ? {marcaNivel: Math.round(nf(e.marcaNivel))} : {}),   // 🎯 Marcar de nivel 2 (P469)
      spec: e.cura ? null : {nombre: e.nombre, turnos: e.turnos, mods: e.stat ? [{stat: e.stat, val: nf(e.val)}] : e.mods,
        polaridad: e.polaridad === 'buff' || e.polaridad === 'debuff' ? e.polaridad : e.stat ? (nf(e.val) >= 0 ? 'buff' : 'debuff') : (e.escudo ? 'buff' : undefined), hp: e.hp, stacks: e.stacks, escudoMagico: e.escudo,
        ...(nf(e.modsVal) > 0 ? {modsVal: Math.round(nf(e.modsVal))} : {}), ...(e.estadoDetalle ? {detalle: String(e.estadoDetalle)} : {}),   // ⬆ nivel 2 del Support (P470)
        ...(e.golpeDado && armaDadoNorm(e.golpeDado) ? {golpeDado: armaDadoNorm(e.golpeDado)} : {}),   // 🎲 el dado del Arma elemental (2026-12-05)   // (la polaridad que trae, 2026-10-24: ¡A la carga! quedaba como debuff)
        ...(e.soltar ? {soltar: {...e.soltar, ...(e.soltar.difStat && typeof valorDe === 'function' && Number.isFinite(Number(valorDe(e.soltar.difStat))) ? {dif: Math.max(1, Math.round(nf(e.soltar.difMin)), Math.round(Number(valorDe(e.soltar.difStat))))} : {})}} : {})},
      ...(() => { const t = curaTirada(e.cura); return t ? {cura: t.cura, detalle: `${e.detalle ? e.detalle + ' ' : ''}Cura ${t.formula}: ${t.rolls.length ? '[' + t.rolls.join(', ') + '] = ' : ''}${t.cura}.`.slice(0, 200)} : {cura: nf(e.cura), detalle: e.detalle || ''}; })()};
  }
  /* Lo que el cuadro del duelo necesita para una habilidad dirigida ✨ (y las de área, onda y zona), o null si la
     Ejecución es un ataque con arma o un Flash. `h` la habilidad, `c` su Ejecución. `o.stat(id)`: stats de quien la usa
     (para el alcance); `o.etq(id)`: nombre de un stat; `o.X`: la X elegida al pagar el costo variable — sin `o.X` no se
     toca ninguna «X» de los textos. La tirada personalizada, el daño que escala con X y los textos a mano valen igual
     para los tres (antes el creep los perdía). */
  function habEjecucion(h, c, o){
    if(tipoEjecucion(c) === '' || c.modo === 'arma' || c.modo === 'flash') return null;
    o = o || {};
    const etq = o.etq || (s => s), conX = o.X !== undefined && o.X !== null, X = nf(o.X);
    const sx = t => conX ? sustituirX(t, X) : t;
    // Regla (dueño, 2026-10-08): lo que se invoca con magia y puede hacer crítico (`critTipo`: la púa de hielo, el canto rodado) tira PdG, como un
    // golpe común (Destreza); todo lo demás, PdG.Esp.
    const stat0 = c.tira !== undefined ? c.tira : (h.tiradaStat || '');
    const stat = nf(c.critTipo) > 0 && stat0 === 'pdgmg' ? 'pdg' : stat0;
    const tipo = c.tipoDano || 'arcano';
    // «El daño de tu arma» (2026-10-02, Daño en área): la fórmula del arma de quien la usa (`o.armaDano`, la que tira «Daño»).
    const formula0 = c.danoArma ? formulaDanoHab({tiradaExtra: o.armaDano || ''}, {...c, danoFormula: ''}, o.X) : formulaDanoHab(h, c, o.X);
    // + el Efecto especial (Ef.Esp) de quien la usa, entero (`danoSumaEsp: true`) o la mitad (0.5), para abajo (2026-10-10, Toque mágico).
    const sumaEsp = c.danoSumaEsp && o.stat ? Math.floor(nf(o.stat('dmgesp')) * (c.danoSumaEsp === true ? 1 : nf(c.danoSumaEsp))) : 0;
    const formula = sx(formula0 && sumaEsp > 0 ? `${formula0}+${sumaEsp}` : formula0);   // «Xd4» con la X elegida (Balas de sangre, 2026-10-13)
    return {
      nombre: h.nombre, objetivo: c.objetivo || 'enemigo', ...(h.detalle ? {detalle: String(h.detalle).slice(0, 600)} : {}),   // el texto, para el recuadro del duelo (2026-10-15)
      alcance: c.objetivo === 'uno mismo' || (c.objetivo === 'area' && c.alcance === undefined) || c.objetivo === 'onda' || c.objetivo === 'cono' || c.objetivo === 'linea' ? 0 : alcanceHab(c, stat, o.stat),   // (un área con `alcance` explícito: hasta dónde va el centro, la Luz cegadora)
      // `tiraBonoNivel` (2026-10-27, dueño: el Taunt y el Provocar, «PdG especial más nivel»): + el nivel de quien la usa (`o.nivel`).
      tira: c.tiraFormula ? {formula: sx(c.tiraFormula), etq: c.tiraEtiqueta || 'Tirada'} : (stat ? {stat, etq: etq(stat), bono: nf(c.tiraBono !== undefined ? c.tiraBono : h.tiradaBono) + (c.tiraBonoNivel ? Math.max(0, Math.round(nf(o.nivel))) : 0), ...(nf(c.tiraMin) > 0 ? {min: nf(c.tiraMin)} : {})} : null),   // `min`: el mínimo de calidad de un pergamino (2026-10-23)   // stat + N (2026-10-15)
      contra: contraDeEjecucion(c.contra, etq, sx),
      // Daño «la diferencia» (2026-10-02, Drenar Vida): no se tira, es lo que quien la usa le ganó a la resistencia. «Drena»: quien la
      // usa se cura lo que hizo de daño, y puede pasar su vida máxima hasta `drenaTope` % (como Vida extra).
      // Daño directo (ignora la Defensa especial: proyectiles chicos) y True Damage (ignora toda defensa y la Res. elemental): dueño, 2026-10-07.
      dano: c.dano && (formula || c.danoDiferencia) ? {formula: c.danoDiferencia ? '' : formula, tipo, ignoraDef: c.trueDamage ? true : c.ignoraDano !== undefined ? !!c.ignoraDano : tipo !== 'fisico',
        ...(c.trueDamage ? {trueDamage: true} : c.danoDirecto && (tipo !== 'fisico' || c.ignoraDano) ? {directo: true} : {}),   // (físico directo: el Pisotón, 2026-10-26)
        ...(nf(c.danoMult) > 1 ? {mult: nf(c.danoMult)} : {}), ...(porDanoNorm(c.porDano) ? {porDano: porDanoNorm(c.porDano)} : {}), ...(c.carga ? {carga: String(c.carga)} : {}),   // ✨ Carga Elemental (2026-10-13)
        ...(nf(c.identidadTurnos) > 0 ? {identidadTurnos: Math.min(9, Math.round(nf(c.identidadTurnos)))} : {}),   // 🌑 la Carga siniestra: Herida sombría 2 turnos (2026-10-31)
        ...(c.sinIdentidad ? {sinIdentidad: true} : {}),   // 🪱 sin el estado de la identidad del elemento (la Sanguijuela no deja Herida sombría: dueño, 2026-11-03)
        ...(nf(c.luzSanadora) > 0 ? {luzSanadora: Math.min(100, Math.round(nf(c.luzSanadora)))} : {}),   // ☀ Luz sanadora (2026-10-31): quien pega se cura ese % de lo que le sacó
        ...(c.danoArma && nf(o.armaPerfora) > 0 && tipo === 'fisico' ? {perfora: Math.min(5, Math.round(nf(o.armaPerfora)))} : {}),   // 🗡 la Perfora del arma, con «el daño de tu arma» (2026-10-27: Abanico, Remolino…)
        ...(c.danoDiferencia ? {diferencia: true} : {}), ...(c.drena ? {drena: true, drenaTope: Math.max(0, nf(c.drenaTope)), ...(nf(c.drenaPct) > 0 && nf(c.drenaPct) < 100 ? {drenaPct: Math.round(nf(c.drenaPct))} : {})} : {})} : null,   // drenaPct: cura solo ese % (2026-10-07, la Sanguijuela)
      efectos: (c.efectos || []).map(e => efectoDeEjecucion(conX && e && e.stacks === 'X' ? {...e, stacks: Math.max(1, Math.round(X))}
        : conX && e && /x/i.test(String(e.cura ?? '')) ? {...e, cura: sustituirX(String(e.cura), X)} : e, o.stat)),   // stacks «X» (Apuntar, 2026-10-11); cura «X» (💧 el Duende aguatero, 2026-12-06: 1 vida por No2)
      ...(c.objetivo === 'area' || c.objetivo === 'onda' ? {radio: nf(c.radio)} : {}),
      // El centro del área, a `centroAlcance` casillas o menos de quien la usa (2026-10-13, Golpe al piso del Capataz kobold: «le pega al
      // casillero enfrente suyo y hace daño en flor alrededor de donde golpea»; si golpea a alguien, alrededor de él).
      ...(c.objetivo === 'area' && (c.centroAlcance === 'rango' ? Math.round(nf(o.stat ? o.stat('rng') : 0)) : Math.round(nf(c.centroAlcance))) > 0 ? {centroAlcance: c.centroAlcance === 'rango' ? Math.max(1, Math.round(nf(o.stat('rng')))) : Math.round(nf(c.centroAlcance))} : {}),
      // Solo a los aliados (2026-10-13, ¡A laburar! del Capataz kobold: un grito que bendice a los suyos y no a los rivales).
      ...((c.objetivo === 'area' || c.objetivo === 'onda') && c.aliados ? {aliados: true} : {}),
      ...(c.objetivo === 'linea' ? {largo: c.largo === 'rango' ? Math.max(1, alcanceHab({alcance: 'rango'}, stat, o.stat) || 1) : Math.max(1, Math.round(nf(c.largo)) || 4)} : {}),   // línea recta desde quien la usa (2026-10-05, Varita láser); `largo: 'rango'` = todo su Rango (2026-10-25, la Lanza de luz)
      ...((c.objetivo === 'onda' || c.objetivo === 'cono') && c.ondaDodge ? {dodge: true} : {}),
      // 🦶 Resistir o esquivar (2026-10-26, el Pisotón, dueño: «que pueda elegir dodge roll o resistir»): con `contra` [resistencia, 'eva'], quien se
      // defiende con la Evasión y la gana tiene que salir con el dodge roll; con la resistencia, ganarla alcanza.
      ...((c.objetivo === 'onda' || c.objetivo === 'cono') && c.dodgeConEva ? {dodgeConEva: true} : {}),
      ...(c.objetivo === 'area' && c.sinDodge ? {sinDodge: true} : {}),   // un área que no se esquiva corriendo (la Luz cegadora, 2026-10-20: un destello se resiste, no se esquiva)   // la onda o el cono que deja dodge roll (Daño en área, Ráfaga arcana)
      ...((c.objetivo === 'aliado' || c.objetivo === 'cualquiera') && c.conmigo ? {conmigo: true} : {}),   // un aliado o uno mismo (Heal del Support, 2026-10-11; «cualquiera», el Escudo elemental, 2026-11-09)
      ...(c.objetivo === 'cualquiera' && c.aliadoDirecto ? {aliadoDirecto: true} : {}),   // 🐈‍⬛ a un aliado le entra sin tirar (Echar la mufa, 2026-11-05)
      ...(c.intercambia && (c.objetivo === 'cualquiera' || c.objetivo === 'enemigo' || c.objetivo === 'aliado') ? {intercambia: true} : {}),   // 🔀 Intercambio arcano (2026-11-18): si entra, cambian de lugar (vtt-hexgrid/js/107)
      ...(c.objetivo === 'enemigo' && nf(c.salto) > 0 ? {saltoHab: Math.min(5, Math.round(nf(c.salto))), ...(c.corre ? {corre: true} : {})} : {}),   // 💥 el Takle (2026-10-26): corre hasta quedar pegado, gratis (vtt-hexgrid/js/55)
      ...(c.objetivo === 'onda' && c.conVista ? {conVista: true} : {}),
      ...(c.objetivo === 'onda' && c.giro ? {giro: true} : {}),   // Remolino (2026-10-13): antes de pegar, se mueve 1 casilla gratis y alcanza a los de las dos posiciones   // la luz (2026-10-05, Varita de la luz): solo los que ve (los sólidos la tapan)
      // Tercera tanda de armas especiales (2026-10-05): lo que deja en el suelo un área (bola de fuego, ventisca), el −1 por casillero (pelea
      // cercana), lo que atrae (gancho, con la Fuerza del objetivo contra el Ef.Esp de quien la usa), los dos misiles que se reparten y el
      // crítico de lo físico invocado (Tipo de su familia: estaca 4, canto rodado 10).
      ...(c.zonaQueda ? {zonaQueda: {...c.zonaQueda, ...(c.zonaQueda.tira && o.stat ? {tiraValor: Math.round(nf(o.stat(c.zonaQueda.tira)))} : {})}} : {}),
      ...(c.menosDistancia ? {menosDistancia: true} : {}),
      ...(c.danoSiempre ? {danoSiempre: true} : {}),   // ⚡ el daño entra siempre; la tirada es solo para los estados (Zap, 2026-10-25)
      ...(c.menosPorOrden ? {menosPorOrden: true} : {}),   // −1 a cada uno de los siguientes en la línea (2026-10-08, láser largo)
      ...(c.despeja ? {despeja: true} : {}),   // apaga el fuego y despeja la niebla que toca (2026-10-08, vendaval)
      ...(c.anula ? {anula: true, ...(o.stat ? {anulaValor: Math.max(Math.round(nf(o.stat(c.tira || 'dmgesp'))), Math.round(nf(c.tiraMin)))} : {})} : {}), ...(c.anulaDirigida ? {anulaDirigida: true} : {}), ...(c.anulaTodas ? {anulaTodas: true} : {}),   // (anulaTodas: todas las zonas del área, la del Debuffer de jugador, 2026-12-13) (anulaValor: el Ef.Esp del duelo, para las zonas e invocaciones; con el mínimo de calidad de un pergamino o una varita, `tiraMin`: 2026-11-03, el duelo tiraba 11 y las zonas 3)   // 🎯 dirigida (2026-11-02): un blanco; una zona, entera
        // 🚫 Anulación (2026-11-01): además de los estados, lo mágico del área (zonas, trampas, el Ojo de Kicillof: js/13 anularEn)
      // ☀ El destello (2026-10-26, Luz para los suyos —hoy Destello revelador—, dueño: «un destello, ¡fum!, que sucede y no queda como área»): al lanzarse, a todos los rivales
      // de adentro el estado (Marcado: les saca el sigilo) sin tirada, y las trampas rivales de adentro quedan a la vista. Lo hace el mapa (js/13).
      ...(c.objetivo === 'area' && c.destello ? {destello: {nombre: String(c.destello.nombre || 'Marcado'), turnos: Math.max(1, Math.round(nf(c.destello.turnos)) || 2)}} : {}),
      // El riesgo (2026-10-08, Varita inestable): si en los dados del daño sale `si` (un 1), quien la usa se hace `dano`.
      ...(c.riesgo ? {riesgo: {si: Math.max(1, Math.round(nf(c.riesgo.si)) || 1), dano: String(c.riesgo.dano || '2d4'), ...(c.riesgo.porCada ? {porCada: true} : {})}} : {}),
      ...(c.fuegoAmigo ? {fuegoAmigo: true} : {}),
      ...(c.sagrado ? {sagrado: true} : {}),   // Smite (Support, 2026-10-13): contra un no-muerto o un demonio, el doble de dados
      // Tormenta arcana (Mago, 2026-10-13): `proyectiles` (1d20) que caen al azar, de `cada` (1d4) cada uno; sin tirada: solo se zafa con el dodge roll.
      ...(c.objetivo === 'area' && c.tormenta ? {tormenta: {proyectiles: String(c.tormenta.proyectiles || '1d20'), cada: String(c.tormenta.cada || '1d4')}, soloDodge: true} : {}),   // un área que también agarra a los aliados (2026-10-07, Bola de fuego mayor)
      ...(c.atrae ? {atrae: {casillas: Math.max(1, Math.round(nf(c.atrae.casillas)) || 2), contra: c.atrae.contra || 'fue', ...(o.stat ? {tiraValor: Math.round(nf(o.stat(c.atrae.tira || 'dmgesp')))} : {})}} : {}),
      // (+ el Ef.Esp de quien la usa, a cada misil: la Andanada arcana del Mago, 2026-10-25; la Varita de misiles no lo suma.)
      ...(c.reparte ? {reparte: {cada: String(c.reparte.cada || '1d4') + (sumaEsp > 0 ? `+${sumaEsp}` : ''), total: Math.max(2, Math.round(nf(c.reparte.total)) || 2)}} : {}),
      ...(nf(c.critTipo) ? {critTipo: Math.round(nf(c.critTipo))} : {}),
      ...(/^[a-z]{1,12}$/.test(String(c.anim || '')) ? {anim: String(c.anim)} : {}),   // 🌱 su dibujo en el mapa (la Raíz Tentacular: vtt js/153, 2026-12-06)   // la luz (2026-10-05, Varita de la luz): solo los rivales en sigilo que alcanza
      // Rayo en cadena (2026-10-05, Varita de chispa eléctrica): si el golpe entra, salta `saltos` veces al más cercano del mismo bando a
      // `rango` casillas o menos, la mitad cada salto (P118: la misma regla de ⚡ Rayo en cadena del token y de la trampa Descarga).
      ...(c.cadena ? {cadena: {saltos: Math.max(1, Math.round(nf(c.cadena.saltos)) || 2), rango: Math.max(1, Math.round(nf(c.cadena.rango)) || 4), ...(c.cadena.efectos ? {efectos: true} : {}), ...(Array.isArray(c.cadena.paralisis) ? {paralisis: c.cadena.paralisis.map(nf)} : {})}} : {}),   // efectos: también a los que salta (2026-10-07); paralisis: el % de cada salto (Zap, 2026-10-25)
      ...(c.efectoLibre ? {efectoLibre: sx(c.efectoLibre)} : {}),
      ...(c.efectosNota ? {efectosNota: sx(c.efectosNota)} : {}),
      ...(c.contraOtro ? {contraOtro: c.contraOtro} : {}),
    };
  }
  /* El daño que deja un estado según cuánto entró (2026-10-13, Carga Elemental; dueño: «que pueda existir como regla, pero que no sea la regla
     general»): `porDano = {estado, cada, mas1}` → 1 stack cada `cada` de daño que entró de verdad, mínimo 1 (Veneno cada 3);
     con `mas1`, 1 y uno más cada `cada` (la Escarcha y la Armadura rota: 1, y un segundo cada 5). Sin daño, nada. Lo aplica el mapa del GM (js/13, dueloPorDano).
     `desde`: solo si entró al menos eso; `tope`: como mucho tantos stacks (2026-10-13, Lluvia de esquirlas del Chamán del cristal, dueño:
     «si le hace más de 4 puntos de daño, le aplica uno de escarcha» → {estado:'Escarcha', desde:5, tope:1}). */
  /* Lo que un arma especial (un báculo) suma al daño por el Ef.Esp de quien la usa: `sumaEspecial` true = entero, 0.5 = la mitad, 0.25 = un
     cuarto. Redondeado para arriba (2026-10-17, dueño, con el Báculo de escarcha: «en la división del especial, lo redondearía hacia arriba»;
     es un buff). */
  const sumaEspecialDe = (dmgesp, v) => v ? Math.max(0, Math.ceil(nf(dmgesp) * (v === true ? 1 : nf(v)))) : 0;
  const sumaEspecialTxt = v => v === true ? 'tu Ef.Esp' : nf(v) === 0.5 ? '½ de tu Ef.Esp' : nf(v) === 0.25 ? '¼ de tu Ef.Esp' : nf(v) ? `${nf(v)} × tu Ef.Esp` : '';
  /* Las Tiradas de stats en columnas, cada atributo con lo que sale de él debajo (2026-10-18, dueño: «la botonera de los jugadores muestra los
     botones bien, pero la de los creeps se ve desordenada»): el mismo orden que la del personaje (FichaCalculo.GRUPOS). → 5 listas de ids. */
  const COLUMNAS_STATS = [['con', 'resmg', 'rescc'], ['fue', 'dmg', 'bloqueo'], ['agl', 'eva', 'ini'], ['des', 'rng', 'pdg', 'parry', 'percepcion', 'sigilo'], ['esp', 'pdgmg', 'dmgesp', 'resm']];
  const columnasStats = ids => COLUMNAS_STATS.map(col => col.filter(id => (ids || []).includes(id)));
  function porDanoNorm(p){
    if(!p || !String(p.estado || '').trim()) return null;
    const desde = Math.max(0, Math.round(nf(p.desde))), tope = Math.max(0, Math.round(nf(p.tope))), turnos = Math.max(0, Math.round(nf(p.turnos)));
    // `turnos`: cuánto dura el estado que deja (2026-10-17, dueño: la Escarcha del Báculo de escarcha, 1 turno); sin él, la del preset.
    const base = Math.max(0, Math.round(nf(p.base)));   // `base` (2026-10-25, la Ponzoña: «2 stacks más 1 por cada 5 de daño»): con `mas1`, desde cuántos arranca
    const min = Math.max(0, Math.round(nf(p.min)));     // `min` (2026-10-31, el Arma elemental tóxica: «el mínimo de tóxico es 2 stacks»): sin `mas1`, el piso
    return {estado: String(p.estado).trim().slice(0, 30), cada: Math.max(1, Math.round(nf(p.cada)) || 4), ...(p.mas1 ? {mas1: true} : {}), ...(base > 1 ? {base} : {}), ...(min > 1 ? {min} : {}),
      ...(desde > 1 ? {desde} : {}), ...(tope > 0 ? {tope} : {}), ...(turnos > 0 ? {turnos} : {})};
  }
  function stacksPorDano(entro, p){
    const d = Math.max(0, Math.floor(nf(entro))), q = porDanoNorm(p);
    if(!q || d <= 0 || (q.desde && d < q.desde)) return 0;
    const n = q.mas1 ? (q.base || 1) + Math.floor(d / q.cada) : Math.max(q.min || 1, Math.floor(d / q.cada));
    return q.tope ? Math.min(q.tope, n) : n;
  }
  const porDanoTxt = p => {
    const q = porDanoNorm(p);
    if(!q) return '';
    const dura = q.turnos ? ` (${q.turnos} turno${q.turnos === 1 ? '' : 's'})` : '';
    if(q.tope === 1) return `${q.estado}: 1${q.desde ? ` si entran ${q.desde} o más de daño` : ''}${dura}`;
    const base = q.mas1 ? `${q.estado}: ${q.base || 1}, y uno más cada ${q.cada} de daño` : `${q.estado}: 1 stack cada ${q.cada} de daño (mínimo ${q.min || 1})`;
    return base + (q.desde ? `, si entran ${q.desde} o más` : '') + (q.tope ? `, hasta ${q.tope}` : '') + dura;
  };
  /* ✨ Carga Elemental (Mago, 2026-10-13, dueño): los cinco elementos y lo que le cambian a la Ejecución de la skill de daño. */
  /* ☠ El Veneno según el daño tóxico que entra (2026-10-31, dueño, para la Carga Elemental: «un mínimo 2… más 2 stacks, más un stack por cada 4
     puntos de daño»). `carga`: lo de Carga Elemental. `arma`: lo del Arma elemental de los creeps (por ahora 1 cada 3, mínimo 2; si el dueño
     decide que vaya igual que la Carga, alcanza con que `arma` sea lo mismo que `carga`: el preset Arma venenosa lo lee de acá). */
  const VENENO_POR_DANO = {carga: {estado: 'Veneno', mas1: true, base: 2, cada: 4}, arma: {estado: 'Veneno', cada: 3, min: 2}};
  /* ✨ Carga Elemental (Mago, 2026-10-13, dueño): los elementos y lo que le cambian a la Ejecución de la skill de daño. 2026-10-31 (dueño): el
     tóxico pasa a 2 stacks y uno más cada 4 de daño, y se suman ☀ luz (Marcado, su identidad) y 🌑 siniestro (Herida sombría y Punto débil, 2 turnos). */
  const CARGAS = {
    fuego: {nombre: 'Fuego', icono: '🔥', que: '+50 % de daño (para arriba)', duelo: {tipoDano: 'fuego', danoMult: 1.5}},
    hielo: {nombre: 'Frío', icono: '❄', que: 'Escarcha: 1, y una más cada 5 de daño que entra', duelo: {tipoDano: 'hielo', porDano: {estado: 'Escarcha', cada: 5, mas1: true}}},
    rayo: {nombre: 'Eléctrico', icono: '⚡', que: 'salta al rival más cercano (4 casillas o menos) con la mitad del daño que entró, sin repetir, hasta llegar a 1; 20 % de Parálisis al primero', duelo: {tipoDano: 'eléctrico', cadena: {saltos: 99, rango: 4}, paralisis: {nombre: 'Parálisis', turnos: 1, caras: 10, exitos: 2}}},
    acido: {nombre: 'Ácido', icono: '🧪', que: 'Armadura rota: 1, y una más cada 5 de daño que entra', duelo: {tipoDano: 'ácido', porDano: {estado: 'Armadura rota', cada: 5, mas1: true}}},
    toxico: {nombre: 'Tóxico', icono: '☠', que: 'Veneno: 2 stacks, y uno más cada 4 de daño que entra', duelo: {tipoDano: 'tóxico', porDano: VENENO_POR_DANO.carga}},
    luz: {nombre: 'Luz', icono: '☀', que: 'Marcado hasta su próximo turno y Luz sanadora 100 % (se cura lo que le saca; ×1,5 contra no-muertos y demonios)', duelo: {tipoDano: 'luz', luzSanadora: 100}},
    siniestro: {nombre: 'Siniestro', icono: '🌑', que: 'Herida sombría y Punto débil, los dos 2 turnos (a no-muertos y demonios no les hace nada)',
      duelo: {tipoDano: 'siniestro', identidadTurnos: 2, porDano: {estado: 'Punto débil', cada: 1, tope: 1, turnos: 2}}},
  };
  // ¿Esta Ejecución se puede cargar? Una skill (no un arma especial) de daño especial que se tira (no el arma, no la diferencia), no una zona.
  const cargable = (it, c) => !!(it && !it.deItem && c && typeof c === 'object' && c.dano && !c.danoArma && !c.danoDiferencia && (c.tipoDano || 'arcano') !== 'fisico' && c.objetivo !== 'zona' && c.modo !== 'arma' && c.modo !== 'flash');
  // La Ejecución con la carga puesta (una copia): el tipo de daño, el ×, el estado por daño, el salto y la Parálisis al primero.
  function conCarga(c, clave){
    const k = CARGAS[clave];
    if(!k) return c;
    const x = {...c, ...k.duelo, carga: k.nombre};
    if(k.duelo.paralisis){ delete x.paralisis; x.efectos = [...(c.efectos || []), k.duelo.paralisis]; }
    return x;
  }
  // La fórmula de daño de la Ejecución: la de la habilidad («tiradaExtra») más danoFijoPorX × X (P119); sin X, tal cual.
  /* Con qué se resiste (2026-10-15, dueño: «"se resiste con" debe tener "otro stat" y "fórmula propia"»): cada entrada es el id de un stat
     ('eva'), un stat más un número ({stat, bono}: «des + 2») o una fórmula de dados ({formula, etq}: «1d6+2»). Cada una lleva su `modo` (lo
     que elige el objetivo en el duelo). */
  function contraDeEjecucion(lista, etq0, sx){
    // En el duelo, con todas las letras (2026-10-24: decía «Eva»; 2026-12-01, dueño: «Fue» → «Fuerza», y los demás atributos igual); la Botonera sigue con la corta.
    const LARGO = {eva: 'Evasión', fue: 'Fuerza', agl: 'Agilidad', des: 'Destreza', con: 'Constitución', esp: 'Especial'};
    const etq = s => LARGO[s] || etq0(s);
    return (lista || []).map((x, i) => {
      if(typeof x === 'string') return {modo: x, stat: x, etq: etq(x)};
      if(x && x.formula) return {modo: 'f' + i, formula: sx ? sx(String(x.formula)) : String(x.formula), etq: String(x.etq || 'Resistencia').slice(0, 30)};
      if(x && x.stat) return {modo: x.stat + (nf(x.bono) ? (nf(x.bono) > 0 ? '+' : '') + nf(x.bono) : ''), stat: x.stat, bono: nf(x.bono), etq: `${etq(x.stat)}${nf(x.bono) ? (nf(x.bono) > 0 ? ' +' : ' ') + nf(x.bono) : ''}`};
      return null;
    }).filter(Boolean);
  }
  // La fórmula del daño: la que escribió la Ejecución (`danoFormula`, 2026-10-15: el daño se edita en su recuadro) o la «segunda tirada» de la
  // habilidad; más `danoMas` (un fijo y/o un dado: «+2», «+1d6»), que también se suma al daño de tu arma.
  function formulaDanoHab(h, c, X){
    const base0 = String((c && c.danoFormula) || (h && h.tiradaExtra) || '').trim();
    const mas = String((c && c.danoMas) || '').replace(/\s+/g, '');
    const base = base0 && mas ? `${base0}${/^[+-]/.test(mas) ? '' : '+'}${mas}` : base0;
    const extra = X !== undefined && X !== null && c && c.danoFijoPorX ? nf(c.danoFijoPorX) * nf(X) : 0;
    return base && extra ? `${base}${extra > 0 ? '+' : ''}${extra}` : base;
  }
  /* Lo que el mapa necesita para dejar puesta la zona persistente de una habilidad (el mensaje 'zona-persistente-habilidad',
     igual para personaje y creep). `o.fichaId` y `o.tipo` ('pj'|'creep'): quién la usa; `o.X`: el costo variable;
     `o.resistValor`: la tirada de «tira», hecha UNA vez y reusada contra cada uno que entra o sigue adentro. */
  // Daño «la diferencia» (2026-10-02, Pedos Tóxicos): `zonaDanoDif` = cada uno que no resiste recibe la tirada de quien la creó
  // menos la suya; `zonaTiraExtra` (ej. '1d20') + `zonaNota`: si el daño entra, se tira y se publica con ese texto (a mano).
  const TIPO_DANO_NOMBRE = {arcano: 'arcano', fuego: 'de fuego', hielo: 'de hielo', rayo: 'eléctrico', toxico: 'tóxico', acido: 'ácido', luz: 'de luz', siniestro: 'siniestro', fisico: 'físico'};
  function zonaDeHab(h, c, o){
    o = o || {};
    const dif = !!(c.dano && c.danoDiferencia);
    // 💨 Los Pedos Tóxicos (dueño, 2026-11-09: «que al ejecutarlo, la nube se coloque automáticamente consigo mismo como centro del área… la nube
    // se expanda como un gas desde el token… y recién ahí se abre el menú de efecto… con el mismo estilo del menú del duelo… afectando de a un token
    // por vez»): `zonaEnMi` = la nube nace centrada en quien la usa (no se marca el punto); `zonaDuelo` = cada vez que afecta a alguien (al aparecer,
    // al entrar, al pasar la ronda) va como un duelo por token, uno detrás del otro (vtt-hexgrid/js/112-zona-duelo.js). Las copias de la habilidad
    // que ya tienen los personajes no traen las marcas: se reconocen por el nombre.
    const pedos = /^pedos t[oó]xicos$/i.test(String(h.nombre || '').trim());
    // ☠ La Nube tóxica de los creeps (dueño, 2026-11-09: «sí», que resuelva un duelo por cada uno como los Pedos): con duelo por token y la
    // expansión desde el punto marcado (no nace en el creep). Las copias guardadas sin la marca se reconocen por el nombre (solo la del creep).
    const nubeCreep = o.tipo === 'creep' && /^nube t[oó]xica$/i.test(String(h.nombre || '').trim());
    // 💀 El 20 de los Pedos (dueño, 2026-11-09): queda inconsciente (la vida a 0, con ✚ Revivir; «sí aplica el botón de revivir»), y solo con
    // el 20 natural. Las copias guardadas antes (con «cae» o con el «muere» de un rato) se leen como el pool: sin muerte definitiva.
    if(pedos && Array.isArray(c.danoExtraEfectos)) c = {...c, danoExtraEfectos: c.danoExtraEfectos.map(f => { if(!(f && f.caer && nf(f.desde) >= 20)) return f; const g = {...f, natural: true}; delete g.muere; return g; })};
    const enMi = !!(c.zonaEnMi || pedos), conDuelo = !!(c.zonaDuelo || pedos || nubeCreep);
    return {tipo: 'zona-persistente-habilidad', fichaId: o.fichaId, casteadorTipo: o.tipo, nombre: h.nombre,
      ...(enMi ? {zonaEnMi: true} : {}), ...(conDuelo ? {zonaDuelo: true} : {}),
      radio: Math.max(1, nf(c.radio) || 1), zonaTurnos: Math.max(1, nf(c.zonaTurnos) || 3), zonaAmiga: !!c.zonaAmiga, ...(c.zonaAutor ? {zonaAutor: true} : {}), zonaAltura: c.zonaAltura || '',
      zonaEstado: zonaEstadoConTirada(c, o), zonaDano: c.dano && !dif ? formulaDanoHab(h, c, o.X) : (dif && c.danoSuma ? String(c.danoSuma) : ''),   // con «la diferencia», `danoSuma` se le suma (miasma: + 1d4)
      zonaIgnoraDef: c.dano ? (c.ignoraDano !== undefined ? !!c.ignoraDano : (c.tipoDano || 'arcano') !== 'fisico') : false,
      zonaDirecto: !!(c.dano && (c.danoDirecto || c.trueDamage) && (c.tipoDano || 'arcano') !== 'fisico'),   // daño directo: no lo frena la Defensa especial (2026-10-07)
      zonaDanoDif: dif, zonaDanoTipo: c.dano ? (TIPO_DANO_NOMBRE[c.tipoDano || 'arcano'] || '') : '',
      zonaTiraExtra: c.dano && c.danoExtra ? String(c.danoExtra) : '',
      zonaNota: c.efectoLibre ? (o.X === undefined || o.X === null ? String(c.efectoLibre) : sustituirX(String(c.efectoLibre), o.X)) : (c.dano && c.danoExtra ? porTiradaTxt(c.danoExtraEfectos) : ''),   // sin texto a mano, lo que dice la tabla
      resistStat: (c.contra && c.contra[0]) || '', resistValor: o.resistValor === undefined ? null : o.resistValor,
      // La tirada de la zona (2026-10-02, P143): el stat de quien la crea y su VALOR en ese momento; el mapa lo tira cada vez que la zona
      // afecta a alguien (antes se tiraba una sola vez al ejecutar: `resistValor`, que sigue valiendo para las zonas viejas).
      tiraStat: c.tira || '', tiraValor: Number.isFinite(o.tiraValor) ? Math.round(o.tiraValor) : null,
      ...(c.niebla ? {niebla: true} : {}),   // la niebla (2026-10-05, Varita de niebla): tapa la vista, no hace nada más
      ...(/^#[0-9a-fA-F]{6}$/.test(c.zonaColor || '') ? {zonaColor: c.zonaColor} : {}),
      // (2026-10-08) cada paso adentro la dispara (campo de estática); afecta enseguida a los que ya están adentro («aparece bajo los pies»);
      // es una luz (luz flotante: ilumina y deja ver lo oculto mientras dura).
      ...(c.zonaCadaPaso ? {zonaCadaPaso: true} : {}), ...(c.zonaInmediata ? {zonaInmediata: true} : {}), ...(c.zonaLuz ? {zonaLuz: true} : {}),
      ...(c.zonaEnMantenimiento === false ? {zonaEnMantenimiento: false} : {}),   // solo al pisarla (el campo de estática), no por quedarse
      ...(c.zonaAlcance === 'rango' ? {zonaAlcance: 'rango'} : {}), ...(c.zonaSoloVisible ? {zonaSoloVisible: true} : {}),   // dónde se puede tirar (la Bombucha de talco)
      // La forma (2026-10-08): 'linea' (muro de fuego: inicio y hacia dónde sigue) o 'camino' (chorro de lava: casilla por casilla, cada una pegada
      // a la anterior, la primera a ⅓ de tu Rango), de `zonaLargo` casillas. Sin forma: la flor de siempre.
      ...(['linea', 'camino', 'mancha'].includes(c.zonaForma) ? {zonaForma: c.zonaForma, zonaLargo: Math.max(2, Math.min(8, Math.round(nf(c.zonaLargo)) || 3))} : {})};
  }
  // El estado que deja la zona. Si se suelta contra un stat de quien la tira (2026-10-07, Varita de arena movediza: Fuerza contra tu Ef.Esp) y es el
  // mismo stat que tira la zona, la dificultad es ese valor al crearla.
  function zonaEstadoDe(c, o){
    const e = c.zonaEstado || null;
    if(!e || !e.soltar || !e.soltar.difStat || e.soltar.difStat !== c.tira || !Number.isFinite(o.tiraValor)) return e;
    return {...e, soltar: {...e.soltar, dif: Math.max(1, Math.round(n(e.soltar.difMin)), Math.round(o.tiraValor))}};
  }
  // 🎲 La tabla «según la tirada extra» (2026-10-22) va adentro del JSON de `zonaEstado` (`porTirada`): el mapa la lee al tirar (js/66).
  function zonaEstadoConTirada(c, o){
    const e = zonaEstadoDe(c, o);
    const pt = c.dano && c.danoExtra ? porTiradaNorm(c.danoExtraEfectos) : [];
    return pt.length ? {...(e || {}), porTirada: pt} : e;
  }
  // La trampa que coloca una habilidad, lista para el mapa: si no trae nombre propio, lleva el de la habilidad.
  // `valorDe(statId)` (2026-10-02, P145): el valor de un stat de quien la coloca — la dificultad para detectarla sale de su Destreza (trampas
  // físicas) o de su Efecto especial (mágicas, `detectarStat: 'dmgesp'`), en el momento de colocarla. Sin `valorDe`, queda la de siempre (6).
  /* El mínimo para detectar una trampa comprada (dueño, 2026-10-23: «es algo que pagaste»): por su calidad. Si quien la coloca tiene más (su
     Destreza o su Efecto especial, más los Guantes de trampero), vale eso. */
  const DETECTAR_MIN_TIER = {'Común': 7, 'Buena Calidad': 9, 'Raro': 11};
  const detectarMinDe = tier => DETECTAR_MIN_TIER[String(tier || '').trim()] || 0;
  /* ❤ El tope de la Vida extra (P354, dueño, 2026-11-26: «que la vida extra siempre tenga el tope de 50%»): venga de donde venga (el Relicario de sangre,
     el Anillo de la siesta, la Sanguijuela, Drenar vida, una habilidad, un consumible, la que se carga a mano), la Vida extra común no pasa del 50 % de la
     vida máxima (para abajo), contando la que ya tiene. Antes (P227, 2026-10-27) lo tenían solo el Relicario y el Drenar vida. Los escudos de los anillos
     (`soloEspecial` / `soloFisico`) van aparte y no cuentan. Sin máximo conocido (`hpmax` 0 o menos de 2), sin tope (`sinTope`).
     `vidaExtraEntra(estados, monto, hpmax)` → {pedido, suma, antes, tope, queda, recortado, sinTope}; `vidaExtraTopeTxt(r, {su})` → el aviso
     («+6, pero el tope es +25 (50 % de tu máximo): quedó +25»), '' si entró entero. `excedenteConTope` queda por compatibilidad (el `pct` ya no cuenta). */
  const VIDA_EXTRA_TOPE = 50;
  const RELICARIO_TOPE = VIDA_EXTRA_TOPE;
  const vidaExtraTotal = estados => (estados || []).filter(e => e && e.activo !== false && (e.excedenteVida || e.excedente)).reduce((a, e) => a + n(e.escudoMagicoActual ?? e.escudo ?? e.escudoMagico), 0);   // (el resumen público: `excedente`, `escudo`)
  const topeVidaExtra = hpmax => Math.floor(n(hpmax) * VIDA_EXTRA_TOPE / 100);
  const vidaExtraComunTotal = estados => (estados || []).filter(e => e && e.activo !== false && (e.excedenteVida || e.excedente) && !e.soloEspecial && !e.soloFisico)
    .reduce((a, e) => a + Math.max(0, n(e.escudoMagicoActual ?? e.escudo ?? e.escudoMagico)), 0);
  function vidaExtraEntra(estados, monto, hpmax){
    const pedido = Math.max(0, Math.round(n(monto))), antes = vidaExtraComunTotal(estados), tope = topeVidaExtra(hpmax);
    if(!(tope >= 1)) return {pedido, suma: pedido, antes, tope: 0, queda: antes + pedido, recortado: false, sinTope: true};
    const suma = Math.max(0, Math.min(pedido, tope - antes));
    return {pedido, suma, antes, tope, queda: antes + suma, recortado: suma < pedido};
  }
  const vidaExtraTopeTxt = (r, o) => r && r.recortado && r.pedido > 0 ? `+${r.pedido}, pero el tope es +${r.tope} (${VIDA_EXTRA_TOPE} % de ${o && o.su ? 'su' : 'tu'} máximo): quedó +${r.queda}` : '';
  function excedenteConTope(estados, sobra, hpmax){
    const r = vidaExtraEntra(estados, sobra, hpmax);
    return r.sinTope ? 0 : r.suma;
  }
  // Suma con el tope y dice cómo quedó: → {estados (un array nuevo), tope (lo de vidaExtraEntra)}.
  function sumarVidaExtraTope(estados, monto, hpMax, o){
    const r = vidaExtraEntra(estados, monto, hpMax);
    return {estados: sumarVidaExtra(estados, r.suma, {...(o || {}), hpMax: 0}), tope: r};
  }
  /* ✋ La Vida extra cargada a mano (escribir su número, los −/+ de su chip): también con el tope (P354). `e` = el estado que se cambia (si no es la
     Vida extra común, no se toca); `valor` = lo que se escribió. → {valor, pedido, tope, recortado}; `vidaExtraAManoTxt(r, {su})` el aviso. */
  function vidaExtraAMano(estados, e, valor, hpmax, o){
    const pedido = Math.max(0, Math.round(n(valor))), tope = topeVidaExtra(hpmax);
    if(!esVidaExtraComun(e) || !(tope >= 1)) return {valor: pedido, pedido, tope: 0, recortado: false};
    // ✋ (P356, dueño 2026-11-26: «el GM sí puede pasar el tope a mano, con un aviso»): `o.pasar` = el GM eligió dejarlo como lo escribió.
    // Si el GM ya la dejó pasar (`e.pasaTope`), bajarla se puede sin que salte al tope (sigue pasada mientras esté arriba).
    const yaPasada = e.pasaTope && pedido <= Math.max(0, n(e.escudoMagicoActual ?? e.escudoMagico));
    if((o && o.pasar) || yaPasada){ const otros0 = vidaExtraComunTotal((estados || []).filter(x => x !== e && !(x && e && x.id !== undefined && x.id === e.id))); return {valor: pedido, pedido, tope, recortado: false, pasado: pedido > Math.max(0, tope - otros0)}; }
    const otros = vidaExtraComunTotal((estados || []).filter(x => x !== e && !(x && e && x.id !== undefined && x.id === e.id)));
    const cabe = Math.max(0, tope - otros), v = Math.min(pedido, cabe);
    return {valor: v, pedido, tope, recortado: v < pedido};
  }
  /* ❤ (P355, dueño 2026-11-26: «recortarla sola: si baja la vida máxima, la Vida extra que pase el tope nuevo se recorta») La Vida extra común que
     pasa el tope (el 50 % de la vida máxima de ahora) se recorta, desde la última. No toca la que el GM dejó pasar a mano (`pasaTope`, P356) ni los
     escudos de los anillos (P357). `quien` = el nombre, para el aviso (Combatiente.tomarRecortesVE: lo levanta la pantalla y lo muestra). → {antes, queda,
     tope} o null. */
  const recortesVE = [];
  function recortarVidaExtra(estados, hpmax, quien){
    const tope = topeVidaExtra(hpmax);
    if(!(tope >= 1) || !Array.isArray(estados)) return null;
    const comunes = estados.filter(esVidaExtraComun);
    if(!comunes.length || comunes.some(e => e.pasaTope)) return null;
    const antes = vidaExtraComunTotal(comunes);
    if(antes <= tope) return null;
    let sobra = antes - tope;
    for(const e of comunes.slice().reverse()){
      if(sobra <= 0) break;
      const v = Math.max(0, n(e.escudoMagicoActual ?? e.escudo ?? e.escudoMagico)), quita = Math.min(v, sobra);
      e.escudoMagicoActual = v - quita; e.escudoMagico = v - quita;   // la Vida extra es neta: su máximo es lo que tiene
      sobra -= quita;
    }
    const r = {antes, queda: tope, tope, quien: String(quien || '')};
    recortesVE.push(r);
    if(recortesVE.length > 20) recortesVE.shift();
    return r;
  }
  const recortarVidaExtraTxt = r => r ? `❤ ${r.quien ? r.quien + ': ' : ''}bajó la vida máxima y la Vida extra pasaba el tope (+${r.tope}, el ${VIDA_EXTRA_TOPE} % del máximo): de +${r.antes} quedó en +${r.queda}` : '';
  const tomarRecortesVE = () => recortesVE.splice(0, recortesVE.length);
  // ✋ (P356) El GM, ante el recorte: «Dejar +N» (pasa el tope) o «Aplicar el tope». Los textos, comunes al mapa y a GM Tools.
  const PASAR_TOPE_PREGUNTA = (ta, quien) => `${quien ? quien + ': p' : 'P'}usiste +${ta.pedido} de Vida extra, pero el tope es +${ta.tope} (el ${VIDA_EXTRA_TOPE} % de su vida máxima).\n\nComo GM podés dejarlo igual (por ejemplo, para un jefe o algo de la historia).`;
  const pasarTopeTxt = (valor, tope, quien) => `❤ ${quien ? quien + ': ' : ''}+${valor} de Vida extra, por encima del tope (+${tope}): lo dejó así el GM`;
  // (dueño, 2026-12-01: «si le aparece a un jugador, le puede decir: vos no podés subir más del 50 % de tu máximo, pedile al GM, que sí puede») `o.jugador`
  const vidaExtraAManoTxt = (r, o) => r && r.recortado ? `Pusiste +${r.pedido} de Vida extra, pero el tope es +${r.tope} (${VIDA_EXTRA_TOPE} % de ${o && o.su ? 'su' : 'tu'} máximo): quedó +${r.valor}`
    + (o && o.jugador ? `. No podés pasar del ${VIDA_EXTRA_TOPE} % ${o.su ? 'de su' : 'de tu'} máximo: si hace falta, pedíselo al GM, que sí puede.` : '') : '';
  /* ❤ De dónde viene la Vida extra (dueño, 2026-11-23: «que diga el origen… lo dará algún ítem o algún skill… o si se carga a mano, que diga "cargado a
     mano"»): `fuentes` = los nombres del ítem o la habilidad que la dio (el Relicario de sangre, Drenar vida…); `aMano` = una parte se cargó a mano. Sin
     `fuentes` (la que se carga desde la vida o con «+ Estado», o una guardada de antes) es «cargado a mano». Al juntarse, se juntan sus orígenes. */
  const VE_FUENTES_MAX = 4;
  const veFuente = f => String(f || '').trim().slice(0, 40);
  function vidaExtraFuentesDe(e){
    const nombres = [...new Set((Array.isArray(e && e.fuentes) ? e.fuentes : []).map(veFuente).filter(Boolean))].slice(0, VE_FUENTES_MAX);
    return {nombres, aMano: !nombres.length || !!(e && e.aMano)};
  }
  // Le pone el origen a un estado de Vida extra recién armado (no toca los demás estados). Devuelve el mismo estado.
  function vidaExtraConFuente(e, fuente){
    const f = veFuente(fuente);
    if(e && f && (e.excedenteVida || /^(vida extra|excedente de vida)$/i.test(String(e.nombre || '').trim()))){ e.fuentes = [f]; delete e.aMano; }
    return e;
  }
  const listaY = l => l.length <= 1 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
  // «Viene de Relicario de sangre.» / «Viene de Drenar vida y Relicario de sangre (y una parte, cargada a mano).» / «Cargado a mano.»
  function vidaExtraOrigenTxt(e){
    const f = vidaExtraFuentesDe(e);
    if(!f.nombres.length) return 'Cargado a mano.';
    return `Viene de ${listaY(f.nombres)}${f.aMano ? ' (y una parte, cargada a mano)' : ''}.`;
  }
  const VIDA_EXTRA_CORTO = 'Vida por encima de tu máximo.';
  const estadoVidaExtra = (monto, o) => ({id: (o && o.id) || ('ve' + Date.now()), nombre: 'Vida extra', polaridad: 'buff', activo: true, permanente: true, turnos: 0, stacks: 1, excedenteVida: true,
    escudoMagico: Math.round(n(monto)), escudoMagicoActual: Math.round(n(monto)), ...(o && o.finCombate ? {finCombate: true} : {}), detalle: (o && o.detalle) || VIDA_EXTRA_CORTO,
    ...(o && veFuente(o.fuente) ? {fuentes: [veFuente(o.fuente)]} : {})});
  /* ❤ Una sola Vida extra (dueño, 2026-11-03: «la vida extra debería ser la misma independientemente de su fuente… un valor que se muestra igual»):
     la Vida extra común (`excedenteVida`, sin `soloEspecial` / `soloFisico`, que son los escudos de los anillos y van aparte) es UN estado por
     combatiente: cada fuente (Relicario, Drenar vida, la Sanguijuela, el Anillo de la siesta, a mano…) suma a ese mismo «Vida extra N».
     Al juntar: el total es la suma; dura lo de la más larga (permanente si alguna lo es; si no, los turnos más altos) y se va al terminar el
     combate solo si todas las que se juntan se iban (`finCombate`). Antes (2026-10-07) cada una quedaba aparte, con su duración. */
  const esVidaExtraComun = e => !!e && !!e.excedenteVida && e.activo !== false && !e.soloEspecial && !e.soloFisico;
  const VIDA_EXTRA_DETALLE = VIDA_EXTRA_CORTO;   // (2026-11-26, dueño: «la explicación de vida extra está innecesariamente larga»)
  function fundirVidaExtra(ya, otro){
    const fy = vidaExtraFuentesDe(ya), fo = vidaExtraFuentesDe(otro), nombres = [...new Set([...fy.nombres, ...fo.nombres])].slice(0, VE_FUENTES_MAX);
    if(nombres.length) ya.fuentes = nombres; else delete ya.fuentes;
    if(nombres.length && (fy.aMano || fo.aMano)) ya.aMano = true; else delete ya.aMano;
    const monto = e => Math.max(0, Math.round(n(e.escudoMagicoActual ?? e.escudoMagico)));
    const total = monto(ya) + monto(otro);
    const perm = !!ya.permanente || !!otro.permanente;
    ya.nombre = 'Vida extra'; ya.escudoMagico = total; ya.escudoMagicoActual = total; ya.activo = true;
    ya.permanente = perm; ya.turnos = perm ? 0 : Math.max(n(ya.turnos), n(otro.turnos));
    if(!(ya.finCombate && otro.finCombate)) delete ya.finCombate;
    ['descansoAnillo', 'seGasta', 'sinRecarga'].forEach(k => { if(otro[k]) ya[k] = true; });
    ya.detalle = VIDA_EXTRA_DETALLE;
    return ya;
  }
  // Junta en una sola las Vidas extra comunes que haya (las guardadas de antes, varias aparte). Modifica `estados` y lo devuelve.
  function juntarVidaExtra(estados){
    if(!Array.isArray(estados)) return estados;
    const comunes = estados.filter(esVidaExtraComun);
    if(comunes.length < 2) return estados;
    const [ya, ...resto] = comunes;
    resto.forEach(o => fundirVidaExtra(ya, o));
    for(let i = estados.length - 1; i >= 0; i--) if(resto.includes(estados[i])) estados.splice(i, 1);
    return estados;
  }
  // Suma `monto` de Vida extra a la que ya tiene (o la crea). `o` como en estadoVidaExtra ({finCombate, detalle, id}). → un array nuevo.
  function sumarVidaExtra(estados, monto, o){
    const lista = Array.isArray(estados) ? [...estados] : [];
    if(o && n(o.hpMax) > 0) monto = vidaExtraEntra(lista, monto, o.hpMax).suma;   // ❤ con `o.hpMax`, con el tope (P354)
    if(!(Math.round(n(monto)) > 0)) return lista;
    const nuevo = estadoVidaExtra(monto, o);
    const i = lista.findIndex(esVidaExtraComun);
    if(i < 0){ lista.push(nuevo); return juntarVidaExtra(lista); }
    lista[i] = fundirVidaExtra({...lista[i]}, nuevo);
    return juntarVidaExtra(lista);
  }
  const relicarioEnEquipo = inventario => (inventario || []).some(i => i && i.equipado && n(i.relicario) > 0 && !(i.dur !== undefined && n(i.dur) <= 0 && i.durable));
  function trampaDeHab(h, valorDe){
    const t = h && h.trampaColocar;
    if(!t) return null;
    const out = {...t, nombre: String(t.nombre || '').trim() || h.nombre};
    if(typeof valorDe === 'function'){
      const v = Number(valorDe(t.detectarStat === 'dmgesp' ? 'dmgesp' : 'des'));
      const oculta = Math.max(0, Math.round(n(valorDe('trampaoculta'))));   // Guantes de trampero (2026-10-05): tus trampas, más difíciles de ver
      if(Number.isFinite(v)) out.detectar = Math.max(1, Math.round(n(t.detectarMin)), Math.round(v) + oculta);   // `detectarMin`: el mínimo de una trampa comprada (por su calidad, 2026-10-23)
      // La tirada para evitarla o para soltarse, contra un stat de quien la coloca (dueño, 2026-10-07: la trampa portal, Res.Esp contra tu
      // Ef.Esp): `salvacion.difStat` / `soltar.difStat`. Sin `valorDe`, queda la dificultad fija que traiga (`dif`).
      ['salvacion', 'soltar'].forEach(k => {
        if(!t[k] || !t[k].difStat) return;
        const d = Number(valorDe(t[k].difStat));
        if(Number.isFinite(d)) out[k] = {...t[k], dif: Math.max(1, Math.round(n(t[k].difMin)), k === 'salvacion' ? Math.round(n(t.detectarMin)) : 0, Math.round(d) + Math.round(n(t[k].difMas)))};
        // 🎲 La salvación contra el Ef.Esp de quien la puso es una TIRADA (2026-11-29, dueño, cola «🌀 Ajustes del Portal cósmico»: «quien la puso
        // también tira su Ef.Esp, y si saca menos que el mínimo de la calidad, vale el mínimo»; también las otras trampas mágicas con «contra el
        // Ef.Esp de quien la puso»): `tira` = {v: su Ef.Esp, min: el mínimo, mas: + N}. Al dispararse, quien la puso tira (vtt-hexgrid/js/19, paso
        // «dif») y la dificultad queda en max(min, tirada + mas); `dif` (el valor fijo de antes) queda de respaldo. Soltarse sigue con el valor fijo (P422).
        if(Number.isFinite(d) && k === 'salvacion' && t[k].difStat === 'dmgesp') out[k].tira = {v: Math.round(d), min: Math.max(1, Math.round(n(t[k].difMin)), Math.round(n(t.detectarMin))), ...(Math.round(n(t[k].difMas)) ? {mas: Math.round(n(t[k].difMas))} : {})};   // + el mínimo de una trampa comprada (por su calidad) también para la tirada que la evita (dueño, 2026-11-03: «la Destreza de quien la coloca, con un mínimo para las trampas compradas»)   // `difMas`: + N (la trampa portal Buena: tu Ef.Esp + 2)
      });
      // La zona que deja, con la misma dificultad (los Abrojos, 2026-10-27): `zonaResistDifStat` = de qué stat de quien la pone sale.
      if(t.zonaResistDifStat){ const d = Number(valorDe(t.zonaResistDifStat)); if(Number.isFinite(d)) out.zonaResistValor = Math.max(1, Math.round(d)); }
    }
    return out;
  }
  /* «Ataque con mi arma, con arreglos» (Golpe brutal, Carga, Takle…): el ataque que va al duelo, con lo que le suma la
     habilidad (PdG, dados del Tipo del arma, daño fijo, crítico, ignorar resistencia a crítico, sin Parry, efectos al pegar
     y los que solo pasan si es crítico). Igual para personaje y creep. `o.arma` = {id, nombre, tipoDado, rango} de quien
     ataca; `o.alcance` = casilleros (lo calcula quien llama: el de su arma o el que diga la habilidad); `o.X` = el costo
     variable (sin X, ninguna «X» de los textos se toca). */
  function ataqueConArreglos(h, c, o){
    if(!c || typeof c !== 'object' || c.modo !== 'arma') return null;
    o = o || {};
    const a = c.arma || {}, arma = o.arma || {}, conX = o.X !== undefined && o.X !== null, X = nf(o.X);
    const sx = t => conX ? sustituirX(t, X) : t;
    // La probabilidad del efecto (`caras`/`exitos`, 2026-10-13: el Mordisco infectado, 25 % = 4 en d4); sin eso, entra siempre.
    // 🔓 Cómo se suelta (2026-10-21, el Mordisco feroz): `difStat` = el stat de quien ataca (`o.valorDe`); `danoFalla: 'golpe'` = el daño de este
    // mismo golpe otra vez (`o.danoGolpe(dados)`: el arma con los dados de más de la habilidad, más su daño fijo).
    const soltarDe = s => {
      const v = s.difStat && typeof o.valorDe === 'function' ? Number(o.valorDe(s.difStat)) : NaN;
      const g = s.danoFalla === 'golpe' && typeof o.danoGolpe === 'function' ? String(o.danoGolpe(nf(a.dados)) || '') + (nf(a.fijo) ? `+${nf(a.fijo)}` : '') : s.danoFalla;
      return {...s, ...(Number.isFinite(v) ? {dif: Math.max(1, Math.round(nf(s.difMin)), Math.round(v))} : {}), ...(g && g !== 'golpe' ? {danoFalla: g} : {})};
    };
    const mapEf = e => ({nombre: e.nombre || (e.cura ? 'Curación' : ''), caras: Math.max(1, Math.round(nf(e.caras)) || 1), exitos: Math.min(Math.max(1, Math.round(nf(e.caras)) || 1), Math.max(1, Math.round(nf(e.exitos)) || 1)),
      spec: e.cura ? null : {nombre: e.nombre, turnos: e.turnos, mods: e.stat ? [{stat: e.stat, val: nf(e.val)}] : e.mods, polaridad: e.stat ? (nf(e.val) >= 0 ? 'buff' : 'debuff') : undefined,
        ...(nf(e.stacks) > 0 ? {stacks: Math.round(nf(e.stacks))} : {}),   // (Sangrado de N: Tajear, 2026-10-10)
        ...(e.soltar ? {soltar: soltarDe(e.soltar)} : {})},
      ...(e.clava ? {clava: {turnos: Math.min(6, Math.max(1, Math.round(nf(e.clava.turnos)) || 3))}} : {}),   // 📌 Clavar a la pared (2026-10-26): si choca contra algo sólido, Inmovilizado (vtt-hexgrid/js/13 dueloEmpujar)
      ...(nf(e.vuela) > 0 ? {vuela: Math.round(nf(e.vuela))} : {}),   // 🎯 el arma vuela N casillas también en un ataque con el arma (el Tiro al arma, 2026-10-26)
      ...(nf(e.empuja) > 0 ? {empuja: Math.round(nf(e.empuja))} : {}),   // el empujón (2026-10-21, la Cornada): no es un estado, lo hace el mapa
      ...(nf(e.veces) > 1 ? {veces: Math.round(nf(e.veces))} : {}),   // 🫳 el Bolsillo ajeno de nivel 2 (P466): roba N unidades
      ...(nf(e.oroX) > 1 ? {oroX: Math.round(nf(e.oroX))} : {}),   // 💰 y el oro por N
      ...(nf(e.marcaNivel) > 1 ? {marcaNivel: Math.round(nf(e.marcaNivel))} : {}),   // 🎯 Marcar de nivel 2 (P469)
      ...(typeof e.requiereDano === 'boolean' ? {requiereDano: e.requiereDano} : {}),   // 🛡 solo si el golpe hizo daño (el Golpe de escudo, 2026-10-27)
      cura: nf(e.cura), detalle: e.detalle || ''});
    const critico = c.critico ? {
      ...(c.critico.efectos && c.critico.efectos.length ? {efectos: c.critico.efectos.map(mapEf)} : {}),
      ...(c.critico.efectosNota ? {efectosNota: sx(c.critico.efectosNota)} : {}),
    } : null;
    // Por la espalda (2026-10-03): lo del arma más lo de la habilidad (`arma.espaldaPdg/Fijo/Critpot` del ✨, ej. Backstab).
    const ESP = {pdg: 'espaldaPdg', fijo: 'espaldaFijo', critpot: 'espaldaCritpot'};
    const esp = Object.keys(ESP).reduce((acc, k) => { const v = nf(arma.espalda && arma.espalda[k]) + nf(a[ESP[k]]); if(v > 0) acc[k] = v; return acc; }, {});
    const armaM = o.armaItem || arma;   // ⚔ las maestrías (2026-11-20): `o.valorDe(stat)` = los bonos de quien ataca
    const perfora = Math.min(5, Math.round(nf(arma.perfora) + nf(a.perfora) + extraFamilia(o.valorDe, 'perfora', armaM)));   // Perfora: la del arma + la de la habilidad (Tajear, 2026-10-10)
    // 🏹 Un disparo con una habilidad sigue siendo un disparo con ese arma (2026-11-10, cola de pruebas 35: el Hostigador con el Arco de la sombra perdía la
    // Emboscada y la Espalda a distancia en Tiro certero, Tiro a la rodilla…): lo que el mapa usa al apuntar —la distancia mínima del arco, el tiro alto, la
    // distancia ideal y las mecánicas de arco (RASGOS_ARCO)— viaja también acá. La espalda, el sin Parry y la Perfora ya se suman arriba con los de la habilidad.
    // `o.armaItem`: el ítem entero, cuando `o.arma` viene recortado (la ficha).
    const delArma = (() => { const it = o.armaItem || arma; if(!it || !it.armaDeRango) return {}; const r = ataqueDeArma(it); ['espalda', 'sinParry', 'armaDetalle', 'perfora'].forEach(k => delete r[k]); return r; })();
    return {...delArma, tipo: 'habilidad-arma', habNombre: h.nombre, ...(h.detalle ? {habDetalle: String(h.detalle).slice(0, 600)} : {}), armaId: arma.id || '', armaNombre: arma.nombre || '', tipoDado: arma.tipoDado, rango: !!arma.rango,
      alcance: o.alcance, sinParry: !!a.sinParry || !!arma.sinParry, ...(a.soloEspalda ? {soloEspalda: true} : {}),   // 🗡 Backstab (P465): el mapa avisa si no está a la espalda
      ...(Object.keys(esp).length ? {espalda: esp} : {}), ...(perfora > 0 ? {perfora} : {}),
      ...(extraFamilia(o.valorDe, 'espalda', armaM) > 0 ? {espaldaMas: Math.min(3, extraFamilia(o.valorDe, 'espalda', armaM))} : {}), ...(maestriaTxt(o.valorDe, armaM, 'normal') ? {maestria: maestriaTxt(o.valorDe, armaM, 'normal')} : {}),
      mods: {pdg: nf(a.pdg) + nf(a.pdgPorX) * X, fuerza: nf(a.fuerza), dados: nf(a.dados) + nf(a.dadosPorX) * X,   // `dados`: fijos, del Tipo del arma (2026-10-20, Golpe fuerte de creep)
        fijo: nf(a.fijo) + nf(a.fijoPorX) * X, ignoraResistCrit: nf(a.ignoraResistCrit), critBono: nf(a.critBono), critpotBono: nf(a.critpotBono),
        ...(/^\d{1,2}d\d{1,3}$/i.test(String(a.dadoExtra || '')) ? {dadoExtra: String(a.dadoExtra).toLowerCase()} : {})},   // +1d6 de otro tamaño que el arma (2026-10-13)
      efectos: (c.efectos || []).map(mapEf),
      ...(c.efectosNota ? {efectosNota: sx(c.efectosNota)} : {}),
      ...(critico && Object.keys(critico).length ? {critico} : {}),
      ...(c.embestida ? {embestidaHab: true} : {}),
      ...(nf(c.salto) > 0 ? {saltoHab: Math.min(5, Math.round(nf(c.salto)))} : {}), ...(c.aplasta ? {saltoAplasta: true} : {}),   // 🦘 el Salto (2026-10-21): salta hasta N casilleros y cae al lado del objetivo (vtt-hexgrid/js/55)
      ...(nf(c.rafaga) > 1 ? {rafaga: Math.min(3, Math.round(nf(c.rafaga)))} : {}),   // 🗡 Ráfaga de cortes (2026-10-21): los efectos del arma y su Perfora, ×N (comun/duelo.js)
      ...(c.punalada ? {punalada: c.punalada === 'trapera' ? 'trapera' : 'espalda'} : {}),
      ...(c.abrirHerida ? {abrirHerida: true} : {}), ...(c.arteria ? {arteria: true} : {}), ...(c.cambiaLugar ? {cambiaLugar: true} : {}),   // 🩸🔄 Corte en la arteria / Cambiar de lugar (2026-11-07, vtt-hexgrid/js/107)
      ...(c.barrido ? {barrido: true, ...(c.giro ? {barridoPaso: true} : {})} : {}),   // 🌀 Barrido / Coletazo (2026-11-08): un ataque por cada rival al lado, uno por uno (vtt-hexgrid/js/108)
      ...(c.remate ? {remate: true} : {}), ...(c.desesperado ? {desesperado: true} : {}),   // 🗡 Remate / Ir por el herido (2026-10-23): +dados según la vida del objetivo (vtt-hexgrid/js/69)
      ...(nf(c.manada) > 0 ? {manada: Math.min(99, Math.round(nf(c.manada)))} : {}),   // 👊 Patotear / Jauría (2026-10-21): +1 dado por aliado pegado al objetivo, sin tope desde el 2026-11-05, y +1 PdG (vtt-hexgrid/js/65)   // 🩸 Sal en la herida (2026-10-21): +2 dados si el objetivo ya sangra (vtt-hexgrid/js/64)   // 🗡 la puñalada (2026-10-21): el bono si está en la espalda (vtt-hexgrid/js/59)
      ...(nf(c.alejarse) > 0 ? {alejarse: Math.min(4, Math.round(nf(c.alejarse)))} : {}),
      ...(nf(c.moverAntes) > 0 ? {moverAntes: Math.min(4, Math.round(nf(c.moverAntes)))} : {}),   // 💨 Disparo y repliegue (2026-11-03): ANTES de elegir el objetivo, se mueve N casilleros gratis (vtt-hexgrid/js/57)   // 💨 Picar y alejarse (2026-10-21): después del duelo, se aleja N casilleros gratis (vtt-hexgrid/js/57)   // 🐂 toma carrera (la Cornada, 2026-10-21): el mapa la hace al elegir el objetivo (vtt-hexgrid/js/55)
      // ⚔🛡 La tanda del Choque pesado (2026-10-27; vtt-hexgrid/js/78): `sigue` (Dos al hilo: si lo deja en 0, ataca a otro pegado), `arrastra` (Arrastrar:
      // si pega, lo trae hasta quedar pegado), `cargaDerriba` (Carga que derriba: la carrera de hasta N; desde 3, Fuerza + X contra la Res.CC) y `escudoGolpe`
      // (Golpe de escudo: pega con el escudo como un arma de Tipo 10, tantos d10 como su peso + el Dmg).
      ...(c.sien ? {sien: true} : {}),   // 🔨 Golpe en la sien (2026-11-10): si pega, Fuerza contra Res.CC → Stun 1 turno (vtt-hexgrid/js/78)
      ...(c.repite ? {repite: true} : {}),   // 🐛 Doble mordida (2026-12-11, el Ciempiés gigante): si pega, otra vez al mismo (vtt-hexgrid/js/78)
      ...(c.sigue ? {sigue: true} : {}), ...(nf(c.arrastra) > 0 ? {arrastra: Math.min(5, Math.round(nf(c.arrastra)))} : {}), ...(nf(c.deseq) > 0 ? {deseq: Math.min(6, Math.round(nf(c.deseq)))} : {}),   // 🫨 el −N a la Evasión del Desequilibrado (nivel 2: 3; P467)
      ...(nf(c.cargaDerriba) > 0 ? {cargaDerriba: Math.min(6, Math.round(nf(c.cargaDerriba)))} : {}), ...(c.escudoGolpe ? {escudoGolpe: true} : {}),
      ...(c.terminaTurno ? {terminaTurno: true} : {}), ...(c.soloCritico ? {soloCritico: true} : {}), ...(c.perforante ? {perforante: Math.max(1, Math.round(n(c.perforante)) || 1)} : {}),
      ...(nf(c.multiple) > 0 ? {multiple: Math.min(5, Math.round(nf(c.multiple)))} : {}),   // 🏹 Disparo múltiple (P469, 2026-12-13): hasta N rivales más en un cono (vtt-hexgrid/js/163)
      ...(nf(c.comba) > 0 ? {comba: Math.min(5, Math.round(nf(c.comba))), ...(c.combaSinDistancia ? {combaSinDistancia: true} : {})} : {})};   // 🌀 Tiro con comba (P469): semiautomático (vtt-hexgrid/js/32)   // Proyectil perforante (2026-10-13): sigue al de atrás   // Headshot (2026-10-12): si no es crítico, falla   // Degollar (2026-10-10): al resolverse, termina el turno y pasa al final del orden
  }
  /* ⚡ Flash (P136, regla del dueño 2026-09-30): en el propio turno cuesta lo que dice la habilidad; en turno ajeno, EL DOBLE —
     SP (personaje) y vida; el cooldown de un creep, un 50 % más (mínimo +1; 2026-11-03), se use dentro del duelo o con el botón. `costo` = {sp, cd, hp};
     `o.spAjeno`: si la habilidad tiene cargado a mano otro SP para turno ajeno, manda ese. */
  function costoFlash(costo, turnoPropio, o){
    const c = costo || {}, k = turnoPropio ? 1 : 2;
    // ⏳ El cooldown de un creep, en turno ajeno: un 50 % más (para abajo, mínimo +1), no el doble (dueño, 2026-11-03: «el flash de creeps tiene que
    // ser un 50 % más, redondeado hacia abajo con un mínimo de 1»). El SP y la vida siguen al doble.
    const cd0 = Math.max(0, nf(c.cd));
    const out = {sp: Math.max(0, nf(c.sp)) * k, cd: turnoPropio || !cd0 ? cd0 : cd0 + Math.max(1, Math.floor(cd0 / 2)), hp: Math.max(0, nf(c.hp)) * k};
    const aj = o && o.spAjeno;
    if(!turnoPropio && aj !== undefined && aj !== null && String(aj).trim() !== '') out.sp = Math.max(0, nf(aj));
    return out;
  }
  const cdFlash = (cd, turnoPropio) => costoFlash({cd}, turnoPropio).cd;
  /* ⚡ Flash: ¿esta Ejecución es un Flash que vale para esa tirada del duelo? `campo`: 'pdg', 'eva' (la defensa), 'bloqueo',
     'fuerza' o 'dano'. Sin `modo`, para 'eva' vale si sirve para Evasión o Parry (la lista de opciones); con `modo`, para la
     defensa que se eligió ('parry' o la Evasión). */
  // Una habilidad con ⚡ Flash (se puede usar en turno ajeno, al doble): en las Botoneras late con un brillo (dueño, 2026-10-06).
  // También una habilidad de creep marcada `flash` (2026-10-24, Bendecir el arma): se usa cuando sea; en turno ajeno, el doble (el mapa, js/12).
  const esFlash = h => !!(h && (h.flash || (h.duelo && h.duelo.modo === 'flash')));
  const FLASH_CSS = `<style>.bt-flash{animation:bt-flash-late 1.6s ease-in-out infinite;border-color:#ffd25a !important}
@keyframes bt-flash-late{0%,100%{box-shadow:0 0 0 0 rgba(255,210,90,0)}50%{box-shadow:0 0 12px 3px rgba(255,210,90,.75)}}</style>`;
  function flashPara(c, campo, modo){
    if(!c || typeof c !== 'object' || c.modo !== 'flash' || !c.flash) return false;
    const en = c.flash.en || [];
    if(campo !== 'eva') return en.includes(campo);
    return modo === undefined ? en.includes('eva') || en.includes('parry') : en.includes(modo === 'parry' ? 'parry' : 'eva');
  }
  // Solo sobre uno mismo y sin nada que tirar ni resistir (Blindaje y parecidos): se aplica directo, sin abrir el cuadro.
  const sobreSiSinTiradas = hab => !!(hab && hab.objetivo === 'uno mismo' && !hab.tira && !hab.dano && !(hab.contra || []).length);
  // Por qué una ✨ se ejecuta como 💰 en quien todavía no tiene esa parte (P134: a las invocaciones les falta la zona
  // persistente; un ⚡ Flash se usa dentro del duelo, antes de una tirada). '' = se puede.
  function ejecucionNoDisponible(c, quien){
    const t = tipoEjecucion(c);
    if(!t) return 'todavía no tiene armada la ejecución paso a paso (✨)';
    if(quien === 'pj') return '';
    if(t === 'flash') return 'un ⚡ Flash se usa dentro del duelo, antes de una tirada';
    return '';
  }

  /* ---------- Repartos sugeridos de atributos (2026-10-02: los de los roles de creeps; los usan el asistente de creeps de GM Tools y el de
     personaje nuevo, comun/asistente-personaje.js — decisión del dueño: las clases sugieren el reparto de su rol, siempre como orientación).
     Pesos en el orden de los atributos: Con, Fue, Agl, Des, Esp. ---------- */
  const ROLES = {brutal: 'Brutal (pega fuerte)', tanque: 'Tanque (aguanta)', rapido: 'Rápido (asalto)', rango: 'A distancia', mago: 'Mago', apoyo: 'Apoyo', debuffer: 'Debuffer (maldiciones)'};
  const PESOS_ROL = {brutal: [.26, .30, .14, .16, .14], tanque: [.36, .26, .10, .12, .16], rapido: [.16, .18, .30, .24, .12],
    rango: [.18, .10, .24, .32, .16], mago: [.20, .08, .16, .16, .40], apoyo: [.24, .10, .16, .14, .36], debuffer: [.22, .08, .18, .14, .38]};
  // Cada clase de personaje, con el rol de creep que comparte su reparto.
  const ROL_DE_CLASE = {warrior: 'brutal', asalto: 'rapido', tanque: 'tanque', mago: 'mago', shooter: 'rango', support: 'apoyo', debuffer: 'debuffer'};
  // `total` puntos repartidos según `pesos`, con `minimo` en cada uno (los creeps: 1; un personaje nuevo: 3).
  // (Con mínimo 1 da lo mismo que la cuenta que tenía GM Tools.)
  function repartirAtributos(total, pesos, minimo){
    const m = Math.max(0, Number(minimo) || 1);
    const v = pesos.map(p => Math.max(m, Math.floor(total * p)));
    let resto = total - v.reduce((a, b) => a + b, 0);
    const orden = pesos.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    for(let k = 0; resto > 0; k++, resto--) v[orden[k % orden.length]]++;
    for(let k = 0, vueltas = 0; resto < 0 && vueltas < 1000; k++, vueltas++){ const i = orden[k % orden.length]; if(v[i] > m){ v[i]--; resto++; } }   // los mínimos se pasaron del total
    return v;
  }

  /* Elementos (2026-10-04, dueño): el daño de un elemento se frena con la resistencia a ese elemento (Res. fuego…) y con la Defensa especial
     (que resta TODO daño mágico, arcano o elemental). `elementoDe(texto)` reconoce el elemento en el tipo de un daño ('Fuego', 'de fuego',
     'tóxico'…) → 'fuego' | 'hielo' | 'rayo' | 'toxico' | 'acido' | ''. */
  const ELEMENTOS = {fuego: {etq: 'Res. fuego', icono: '🔥'}, hielo: {etq: 'Res. hielo', icono: '❄'}, rayo: {etq: 'Res. eléctrica', icono: '⚡'},   // «eléctrico» en lo que se ve (dueño, 2026-10-07: «rayo» es un haz); el id sigue `rayo`
    toxico: {etq: 'Res. tóxico', icono: '☠'}, acido: {etq: 'Res. ácido', icono: '🧪'},
    luz: {etq: 'Res. luz', icono: '☀'}, siniestro: {etq: 'Res. siniestro', icono: '🌑'}};   // ☀🌑 luz y siniestro (dueño, 2026-10-26, P221: ver identidadElemento)
  /* Las cinco resistencias elementales en la Botonera y en Equipo y mochila (dueño, 2026-10-06: debajo de las resistencias a crítico), igual para
     personajes, invocaciones y creeps. `valorDe(el)` → el número; `lupa(el)` → el botón 🔍 (o ''). Mismas clases que la fila de crítico. */
  function resElementalesHtml(valorDe, lupa){
    const tiles = Object.keys(ELEMENTOS).map(el => {
      const v = n(valorDe(el)), etq = ELEMENTOS[el].etq.replace('Res. ', '');
      const titulo = `${ELEMENTOS[el].etq}: se resta al daño de ${etq}${v < 0 ? ' — negativa: vulnerable, ese daño entra de más' : ''} (no se tira)`;
      return `<div class="botonera-tile bt-info" title="${titulo}">${lupa ? lupa(el) : ''}<span class="bt-label">${ELEMENTOS[el].icono} ${etq.charAt(0).toUpperCase() + etq.slice(1)}</span><span class="bt-value"${v < 0 ? ' style="color:#e07a6a"' : ''}>${v < 0 ? '−' + fmtN(-v) : fmtN(v)}</span></div>`;
    }).join('');
    return `<div class="botonera-crit"><div class="botonera-crit-t">Resistencias elementales</div><div class="botonera-crit-grid">${tiles}</div></div>`;
  }
  // «Res. eléctrica 2» o, si es negativa, «Res. eléctrica −2 (vulnerable)»: lo que se muestra al restarla del daño (2026-10-06).
  // «Resistencia al fuego», «Resistencia eléctrica», «Resistencia a lo tóxico» (2026-11-23: la cuenta del daño decía «Resistencia a fuego» o «Res. fuego»).
  const RES_ELEM_NOMBRE = {fuego: 'al fuego', hielo: 'al hielo', rayo: 'eléctrica', toxico: 'a lo tóxico', acido: 'al ácido', luz: 'a la luz', siniestro: 'a lo siniestro'};
  const resElementalNombre = el => `Resistencia ${RES_ELEM_NOMBRE[el] || 'a ' + el}`;
  // En una cuenta («4 − resistencia al fuego 2 = 2»): en minúscula, con el número; negativa, «resistencia al fuego −2 (vulnerable)».
  const resElementalCuenta = (el, res) => `${resElementalNombre(el).toLowerCase()} ${res < 0 ? '−' + (-res) + ' (vulnerable)' : res}`;
  const resElementalTxt = (el, res) => `${ELEMENTOS[el] ? ELEMENTOS[el].etq : 'Res. ' + el} ${res < 0 ? '−' + (-res) + ' (vulnerable)' : res}`;
  /* 🔥 El número de la resistencia de quien recibe el daño, solo para su bando (P297, dueño, 2026-11-23: «me gustaría que el equipo rival no vea el
     número, pero que sí diga resistente al fuego… pero que no diga cuánto»). `verResDe(gm, tipo)`: ¿esta pantalla (la del GM o la de un jugador) ve
     el número de alguien de ese tipo ('creep' | 'pj', la invocación es 'pj')? El GM, el de los creeps; un jugador, el de los personajes.
     `resSinNumero(texto)`: el mismo texto sin el número de las resistencias elementales («Res. fuego 2» → «Res. fuego», «resistencia al fuego −2
     (vulnerable)» → «resistencia al fuego (vulnerable)», «su resistencia al fuego es 99» → «su resistencia al fuego»); lo demás queda igual. */
  const verResDe = (gm, tipo) => (gm ? true : tipo !== 'creep');   // (dueño, 2026-11-23: «el GM está bien que lo vea; el tema son los jugadores a los creeps»)
  const RE_RES_NUM = /((?:[Rr]esistencia (?:al fuego|al hielo|eléctrica|a lo tóxico|al ácido|a la luz|a lo siniestro|al elemento))|(?:Res\. (?:fuego|hielo|eléctrica|tóxico|ácido|luz|siniestro)))(?: es)? [−-]?\d+(?:[.,]\d+)?/g;
  const resSinNumero = t => String(t === undefined || t === null ? '' : t).replace(RE_RES_NUM, '$1');
  function elementoDe(texto){
    const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if(/fuego|llama|quema/.test(t)) return 'fuego';
    if(/hielo|escarcha|frio/.test(t)) return 'hielo';
    if(/rayo|electric|relampago/.test(t)) return 'rayo';
    if(/toxic|veneno|espora/.test(t)) return 'toxico';
    if(/acido/.test(t)) return 'acido';
    if(/siniestr|sombr|oscur/.test(t)) return 'siniestro';   // 🌑 (2026-10-26)
    if(/\bluz\b|de luz|radiante|sagrad/.test(t)) return 'luz';   // ☀ (2026-10-26)
    return '';
  }
  const esMagicoTipo = texto => !!elementoDe(texto) || /arcan|magic/i.test(String(texto || ''));
  /* ☀🌑 La identidad de la luz y de lo siniestro (dueño, 2026-10-26, P221: «me gusta esa definición»; «hagamos que el daño oscuro deje eso, un estado de
     no se puede curar»). Como los demás elementos (el fuego quema, el hielo da Escarcha, el ácido rompe armadura…):
     ☀ Luz: revela y castiga lo oscuro. Si entra daño, Marcado hasta su próximo turno; contra no-muertos y demonios, ×1,5 (para arriba).
     🌑 Siniestro: la herida que no cierra. Si entra daño, Herida sombría (no se cura con nada hasta el final de su próximo turno); a no-muertos y
     demonios no les hace nada (son de la sombra).
     `identidadElemento(el, tipoCriatura)` → {mult (1 / 1,5 / 0), txt (por qué cambió), estado: el spec que deja si entra daño} o null. */
  /* 🔥❄⚡🧪☠☀🌑 Arma elemental (el Support de los creeps; 2026-10-31, dueño: «lo vamos a unificar en un skill … que uno puede elegir el elemento y
     que cada elemento ofrezca sus características», «un dado de 6 de daño, no un dado de 4»). Una sola habilidad que, al usarla, elige el elemento y
     le pone a un aliado (o a sí mismo) el estado de ese elemento 3 turnos (Arma ígnea, helada… en comun/estados-presets.js). Vive acá (no en
     skills-creep-base.js) para que la migración de los creeps guardados (CreepCalculo.normalizar) ande también donde el catálogo no está cargado. */
  const ARMAS_ELEMENTALES = [
    {clave: 'fuego', estado: 'Arma ígnea', nombre: 'Fuego', icono: '🔥', que: '+1d6 de fuego ×1,5 (para arriba)', color: '#ff8a3d'},
    {clave: 'hielo', estado: 'Arma helada', nombre: 'Hielo', icono: '❄', que: '+1d6 de hielo y Escarcha 1 (una más cada 5 de daño de hielo)', color: '#8fd8ff'},
    {clave: 'rayo', estado: 'Arma eléctrica', nombre: 'Eléctrico', icono: '⚡', que: '+1d6 eléctrico que salta al rival más cercano (4 casillas o menos) con la mitad, y 20 % de Parálisis 1 turno', color: '#ffe15a'},
    {clave: 'acido', estado: 'Arma ácida', nombre: 'Ácido', icono: '🧪', que: '+1d6 de ácido y Armadura rota 1 (una más cada 5 de daño de ácido)', color: '#c6ec4a'},
    {clave: 'toxico', estado: 'Arma venenosa', nombre: 'Tóxico', icono: '☠', que: '+1d6 tóxico y Veneno: 1 stack cada 3 de daño tóxico (mínimo 2)', color: '#5fd38a'},
    {clave: 'luz', estado: 'Arma luminosa', nombre: 'Luz', icono: '☀', que: '+1d6 de luz, Marcado hasta su próximo turno y Luz sanadora 100 % (se cura lo que le saca; ×1,5 contra no-muertos y demonios)', color: '#fff1a8'},
    {clave: 'siniestro', estado: 'Arma siniestra', nombre: 'Siniestro', icono: '🌑', que: '+1d6 siniestro, Herida sombría y Punto débil 2 turnos (a no-muertos y demonios no les hace nada)', color: '#b48ae6'},
  ];
  const ARMA_ELEMENTAL = {
    nombre: 'Arma elemental',
    detalle: 'Le encanta el arma a un aliado dentro de su Rango (o la propia) con un elemento: al usarla, 🎰 al azar (el rodillo lo elige) o ✋ eligiéndolo, por 1 SP más (con cooldown, 1 turno más). Sus próximos 4 golpes con esa arma que peguen suman +1d6 de daño de ese elemento, con lo suyo: ' +
      '🔥 fuego ×1,5 · ❄ hielo, Escarcha · ⚡ eléctrico, salta y puede paralizar · 🧪 ácido, Armadura rota · ☠ tóxico, Veneno (mínimo 2) · ☀ luz, Marcado y Luz sanadora (se cura lo que le saca) · 🌑 siniestro, Herida sombría y Punto débil 2 turnos. ' +
      'Va en UN arma: si tiene más de una en la mano, quien la usa elige cuál, y solo suma cuando pega con esa (el estado lleva su nombre: «🔥 Arma ígnea: Lanza corta»). Es daño directo: solo lo frena la resistencia a ese elemento. No vence por turnos: se apaga al cuarto golpe que pega, al terminar el combate o si suelta el arma. Si ya tenía un arma elemental, la nueva la reemplaza. Es su acción de ataque del turno. ⚙ Automatizado: al usarla pregunta «al azar» (gira el rodillo, lo ven todos) o «elegir» (y cuál), cobra lo de esa manera; al elegir a quién, se pone al instante, sin duelo (y pregunta el arma si tiene dos), con un aviso para quien la recibe; el +1d6 se ve en el cuadro antes de tirar y en la Mesa, y el daño y lo de cada elemento se aplican solos en el duelo.',
    ataqueTxt: 'un arma de un aliado (o la propia), sus próximos 4 golpes que peguen: +1d6 de un elemento con esa arma — 🎰 al azar, o ✋ elegido por 1 SP más',
  };
  /* 🎰 Al azar o eligiendo (dueño, 2026-11-01: «un precio un poquito más barato en SP que te haga elegir el elemento al azar, con el rodillo… y 1 SP
     más para elegir el elemento»). `azarElegir` en la habilidad = lo que suma ELEGIR sobre su costo (que es el del azar): {sp, cd} (cd: los creeps con
     cooldown, decisión de Claude: 1 turno más). Lo usan CreepAcciones.elegirVariante (creeps: mapa y GM Tools) y FichaAcciones (personajes). */
  const AZAR_ELEGIR = {sp: 1, cd: 1};
  const varianteAlAzar = variantes => Array.isArray(variantes) && variantes.length ? Math.floor(Math.random() * variantes.length) : -1;
  /* La pregunta y el rodillo, común (usa lo que la pantalla tenga: Confirmar, Rodillo —el mapa— y momentoAbrir —el mapa: que lo vean todos—).
     o = {quien, nombre, variantes, costoAzar, costoElegir (textos), elegir?(texto, opciones) → Promise<valor>}. → Promise<{variante, elegido: bool}|null>. */
  async function elegirVarianteAzar(o){
    const variantes = Array.isArray(o.variantes) ? o.variantes : [];
    if(!variantes.length) return null;
    const elegir = o.elegir || ((t, op) => Confirmar.elegir(t, op));
    const modo = await elegir(`${o.quien}: ¿${o.nombre} al azar o eligiendo el elemento?`, {titulo: o.nombre, icono: '🎰', no: 'Cancelar', opciones: [
      {valor: 'azar', texto: `🎰 Al azar · ${o.costoAzar}`, detalle: 'Gira el rodillo y sale uno de los elementos.'},
      {valor: 'elegir', texto: `✋ Elegir · ${o.costoElegir}`, detalle: 'Elegís el elemento.'}]});
    if(modo === 'elegir'){
      const clave = await elegir(`${o.quien}: ¿de qué elemento es ${o.nombre}?`, {titulo: o.nombre, icono: '✨', no: 'Cancelar',
        opciones: variantes.map(v => ({valor: v.clave, texto: `${v.icono || ''} ${v.nombre}`.trim(), detalle: v.que || ''}))});
      const v = clave ? variantes.find(x => x.clave === clave) : null;
      return v ? {variante: v, elegido: true} : null;
    }
    if(modo !== 'azar') return null;
    const i = varianteAlAzar(variantes), v = variantes[i];
    const rod = {titulo: `🎰 ${o.nombre}`, subtitulo: `${o.quien} la usa al azar…`, opciones: variantes.map(x => ({nombre: `${x.icono || ''} ${x.nombre}`.trim(), detalle: x.que || ''})), elegido: i};
    // (el resultado va a la Crónica recién cuando el rodillo termina: si no, se adelanta)
    let mId = null;
    try{ if(typeof momentoAbrir === 'function') mId = momentoAbrir({tipo: 'rodillo', icono: '🎰', titulo: `${o.quien}: ${o.nombre} al azar`, resultado: '🎰 girando…', estado: 'listo', datos: {rodillo: rod}}); }catch(e){}
    if(typeof Rodillo !== 'undefined') await Rodillo.girar({...rod, auto: true, aplicar: '✔ Seguir'});
    else if(typeof Confirmar !== 'undefined' && Confirmar.avisar) await Confirmar.avisar(`🎰 ${o.nombre} al azar: salió ${v.icono || ''} ${v.nombre} (${v.que || ''})`, {titulo: o.nombre, icono: '🎰'});
    try{ if(mId && typeof momentoActualizar === 'function') momentoActualizar(await mId, {resultado: `Salió ${v.icono || ''} ${v.nombre}`.trim()}); }catch(e){}
    return {variante: v, elegido: false};
  }
  /* 🛡🔥 Escudo elemental (dueño, 2026-11-06: «Escudo de fuego… lo invoca sobre un aliado o sobre un rival… un círculo de fuego que hace daño a quien
     ocupe ese casillero»; «que lo siga»; y el mismo día, en paralelo con el Arma elemental: al azar o eligiendo el elemento, 1d6 con lo de cada uno).
     Un anillo en las 6 casillas de al lado de quien lo lleva, que lo sigue 2 turnos suyos: quien quede en una de esas casillas (al entrar, cuando el
     anillo le llega, o al empezar su turno ahí) recibe 1d6 del elemento con lo de ese elemento (el mismo golpe del Arma elemental:
     Combatiente.ARMAS_ELEMENTALES y sus estados), cada vez que entra (salir y volver a entrar, otra vez; moverse adentro, no). No quema a quien lo lleva. Lo resuelve el mapa (vtt-hexgrid/js/106). */
  const ESCUDOS_NOMBRE = {fuego: 'Escudo ígneo', hielo: 'Escudo helado', rayo: 'Escudo eléctrico', acido: 'Escudo ácido', toxico: 'Escudo venenoso', luz: 'Escudo luminoso', siniestro: 'Escudo siniestro'};
  // `resiste` (dueño, 2026-11-06: «que el daño sea directo y que los efectos se puedan resistir con resistencia especial»; «el ácido, la Armadura rota no
  // se resiste… va a ser como un círculo de un líquido»): si el efecto del elemento (no el daño) se resiste con la Res.Esp de quien se quema contra el
  // Ef.Esp de quien tiró el escudo. Se revisan caso por caso: por ahora todos sí, salvo el ácido.
  const ESCUDO_RESISTE = {fuego: true, hielo: true, rayo: true, acido: false, toxico: true, luz: true, siniestro: true};
  // Lo que queda igual si resiste: nada por ahora (2026-11-06: por un rato el hielo dejaba Escarcha 1 de mínimo; el dueño corrigió: «si resiste
  // el efecto, no entra nada de Escarcha»). Queda el dato por si algún elemento lo necesita.
  const ESCUDO_MINIMO = {};
  // Con qué se resiste el efecto (por defecto Res.Esp; dueño, 2026-11-06: «la Parálisis del eléctrico se resiste con resistencia crowd control»).
  const ESCUDO_RESISTE_STAT = {rayo: 'rescc'};
  const ESCUDOS_ELEMENTALES = ARMAS_ELEMENTALES.map(a => ({clave: a.clave, estado: ESCUDOS_NOMBRE[a.clave], arma: a.estado, nombre: a.nombre, icono: a.icono, resiste: ESCUDO_RESISTE[a.clave] !== false, minimo: ESCUDO_MINIMO[a.clave] || 0, resisteStat: ESCUDO_RESISTE_STAT[a.clave] || 'resmg',
    que: a.que.replace(/^\+/, '').replace('se cura lo que le saca', 'quien lleva el escudo se cura lo que le saca') + ' a quien quede pegado'}));
  const ESCUDO_ELEMENTAL = {
    nombre: 'Escudo elemental',
    detalle: 'A un aliado (o a sí mismo) o a un rival dentro de su Rango, sin tirada: lo rodea un anillo de un elemento en las 6 casillas de al lado, que lo sigue durante 2 turnos de quien lo lleva. Al usarla, 🎰 al azar (el rodillo lo elige) o ✋ eligiéndolo, por 1 SP más (con cooldown, 1 turno más). ' +
      'Quien entra a una casilla del anillo —caminando, o porque el anillo le llega cuando el otro se mueve— o empieza su turno ahí recibe 1d6 de ese elemento, con lo suyo: 🔥 fuego ×1,5 · ❄ hielo, Escarcha · ⚡ eléctrico, salta (solo a los de afuera del anillo: nunca a otro que ya recibió el golpe del escudo) y puede paralizar · 🧪 ácido, Armadura rota · ☠ tóxico, Veneno (mínimo 2) · ☀ luz, Marcado y Luz sanadora (se cura quien lleva el escudo) · 🌑 siniestro, Herida sombría y Punto débil 2 turnos. ' +
      'Quema cada vez que alguien entra o empieza su turno pegado: salir y volver a entrar quema otra vez; moverse de una casilla del anillo a otra, no. Solo le pega a los del bando contrario a quien tiró el escudo (sin fuego amigo), se lo haya puesto a sí mismo, a un aliado o a un rival; nunca a quien lo lleva. La excepción es el agua: el salto del rayo por un charco conduce a todos los que estén parados en él, aliados incluidos. El daño es directo: solo lo frena la resistencia a ese elemento; lo que deja el elemento (Escarcha, Parálisis, Veneno, Marcado, Herida sombría…) se resiste con la Res.Esp contra el Efecto especial de quien tiró el escudo, en el cuadro del duelo, cada uno con su botón (empate: gana el escudo) — la Armadura rota del ácido, no: entra siempre. Si no lo resiste, la chance de la Parálisis del eléctrico la tira, también en el cuadro del duelo y con su botón, quien maneja a quien tiró el escudo. Si ya tenía un escudo elemental, el nuevo lo reemplaza. Es su acción de ataque del turno.',
    ataqueTxt: 'a él, a un aliado o a un rival en su Rango, 2 turnos: un anillo de un elemento a su alrededor que lo sigue; 1d6 de ese elemento a quien entra al anillo (cada vez que entra) o empieza su turno pegado — 🎰 al azar, o ✋ elegido por 1 SP más',
  };
  const escudoElementalDuelo = estado => ({objetivo: 'cualquiera', conmigo: true, tira: '', contra: [], alcance: 'rango', dano: false, efectos: [{nombre: estado}]});
  const escudoElementalVariantes = () => ESCUDOS_ELEMENTALES.map(a => ({clave: a.clave, nombre: a.nombre, icono: a.icono, que: a.que, duelo: escudoElementalDuelo(a.estado)}));
  const escudoElementalDe = x => {
    if(!x) return null;
    const clave = typeof x === 'object' ? x.escudoElemental : '';
    const base = baseNombreEstado(typeof x === 'object' ? x.nombre : x);
    return ESCUDOS_ELEMENTALES.find(a => (clave && a.clave === clave) || a.estado === base) || null;
  };
  const armaElementalDuelo = estado => ({objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', dano: false, efectos: [{nombre: estado}]});
  const armaElementalVariantes = () => ARMAS_ELEMENTALES.map(a => ({clave: a.clave, nombre: a.nombre, icono: a.icono, que: a.que, duelo: armaElementalDuelo(a.estado)}));
  /* 🎲 El dado del Arma elemental, editable (2026-12-05, dueño: «uno de los jugadores quiso subirla de nivel… le subimos el dado, pero no encontramos la
     ruta»). La habilidad lleva `armaDado` («2d6»; sin él, el 1d6 de siempre): al usarla, cada efecto de arma elemental de su Ejecución sale con
     `golpeDado` (conArmaDado), que viaja en el estado (efectoDeEjecucion → Duelo.limpiarSpec → EstadosAplicar.limpiarSpec / el aviso a la ficha) y
     ajustarPreset lo pone en el golpe del estado (`golpe.efectos[0].dado`) y en su descripción. Lo editan la ficha (comun/ficha-editor.js, paso
     Ejecución) y GM Tools (comun/creep-editor.js). */
  const ARMA_DADO_BASE = '1d6';
  // «2d6», «1d8+1» (de 1 a 9 dados de 2 a 20 caras, más un fijo de −9 a +9) → el texto limpio, o '' si no es un dado.
  function armaDadoNorm(v){
    const m = /^\s*(\d{1,2})\s*d\s*(\d{1,2})\s*(?:([+-])\s*(\d{1,2}))?\s*$/i.exec(String(v ?? ''));
    if(!m) return '';
    const c = Number(m[1]), k = Number(m[2]), f = m[3] ? Number(m[4]) : 0;
    if(c < 1 || c > 9 || k < 2 || k > 20 || f > 9) return '';
    return `${c}d${k}${f ? m[3] + f : ''}`;
  }
  const armaDadoDe = h => armaDadoNorm(h && h.armaDado) || ARMA_DADO_BASE;
  // ¿Es un Arma elemental (la de jugador lleva `armaElemental`; la de creep, sus variantes de arma elemental)?
  const efectosArmaElem = d => !!(d && (d.efectos || []).some(e => e && armaElementalDe(e.nombre)));
  const esArmaElementalHab = h => !!(h && (h.armaElemental || h.habClaseId === 'support-arma-elemental'
    || (Array.isArray(h.variantes) && h.variantes.some(v => v && efectosArmaElem(v.duelo))) || (h.nombre === ARMA_ELEMENTAL.nombre && efectosArmaElem(h.duelo))));
  // La Ejecución (de una variante) con el dado de la habilidad en cada efecto de arma elemental. Con el dado de siempre, igual que antes.
  function conArmaDado(duelo, dado){
    const d = armaDadoNorm(dado);
    if(!duelo || !d || d === ARMA_DADO_BASE) return duelo;
    const out = JSON.parse(JSON.stringify(duelo));
    out.efectos = (out.efectos || []).map(e => e && armaElementalDe(e.nombre) ? {...e, golpeDado: d} : e);
    return out;
  }
  // Un texto con el +1d6 del Arma elemental cambiado por el dado nuevo («+1d6 de fuego» → «+2d6 de fuego»).
  const conDadoTxt = (txt, dado) => { const d = armaDadoNorm(dado); return d ? String(txt ?? '').replace(/\+\s?\d{1,2}d\d{1,2}(?:[+-]\d{1,2})?(?= )/g, '+' + d) : String(txt ?? ''); };
  /* 🔥 El arma elegida (2026-11-04, dueño: «hacé eso, y para las dos armas, la opción b»). El estado se llama con el ícono y el arma: «🔥 Arma ígnea:
     Lanza corta» (el preset se encuentra por el nombre de base: EstadosAplicar.presetPorNombre); guarda `armaDe` y solo suma con esa arma.
     `armaElementalDe(nombreOEstado)` → la fila de ARMAS_ELEMENTALES (por el nombre de base o por `armaElemental`) o null. */
  const baseNombreEstado = nom => String(nom || '').replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/, '').split(': ')[0].trim();
  const armaElementalDe = x => {
    if(!x) return null;
    const clave = typeof x === 'object' ? x.armaElemental : '';
    const base = baseNombreEstado(typeof x === 'object' ? x.nombre : x);
    return ARMAS_ELEMENTALES.find(a => (clave && a.clave === clave) || a.estado === base) || null;
  };
  const nombreArmaElemental = (estado, armaNombre) => {   // (cabe en 40 letras, el largo de un nombre de estado: si no, se acorta el arma)
    const a = armaElementalDe(estado), base = `${a ? a.icono + ' ' : ''}${a ? a.estado : baseNombreEstado(estado)}`;
    if(!armaNombre) return base;
    const lugar = 40 - base.length - 2;
    const arma = String(armaNombre).length > lugar ? String(armaNombre).slice(0, Math.max(3, lugar - 1)) + '…' : String(armaNombre);
    return `${base}: ${arma}`;
  };
  // Lo que suma el arma elemental al golpe con `arma` (antes de tirar o ya en el duelo) → {icono, estado, elemento, que, txt, corto} o null.
  //   txt: «🔥 +1d6 fuego ×1,5 (Arma ígnea: Lanza corta)» · corto: «🔥1d6 fuego».
  function armaElementalDelGolpe(estados, dueloId, arma){
    const ya = (estados || []).filter(e => e && e.armaElemental && (e.activo !== false || e.agotada) && dueloId && (e.duelos || []).includes(String(dueloId)));
    // Con un duelo: solo el que quedó atado a ESE golpe (al pagar el PdG), así lo que se muestra es lo que de verdad suma. Sin duelo: el que vale para esa arma.
    const e = dueloId ? ya[0] : (estados || []).find(x => x && x.armaElemental && x.activo !== false && x.golpe && estadoAplicaAlArma(x, arma));
    const a = armaElementalDe(e);
    if(!e || !a) return null;
    const ef = (e.golpe && Array.isArray(e.golpe.efectos) ? e.golpe.efectos : [])[0] || {};
    const elemento = String(ef.nombre || a.nombre).toLowerCase(), dado = ef.dado || '1d6';
    const extra = n(ef.mult) > 1 ? ` ×${String(ef.mult).replace('.', ',')}` : '';
    return {icono: a.icono, estado: e.nombre, elemento, que: a.que, corto: `${a.icono}${dado} ${elemento}`,
      txt: `${a.icono} +${dado} ${elemento}${extra} (Arma elemental)`};
  }
  /* 🔥 La silueta del Equipo marca el arma encantada (2026-11-28, dueño: «que se vea algún icono o señal que marque un arma cuando está con una
     carga elemental»). Las Armas elementales de `estados` que van en ESA arma (`armaDe`, por id si los dos lo tienen: de dos Dagas, solo la encantada)
     → [{clave, icono, color, estado («Arma ígnea»), nombre (el del estado), que, dura («quedan 3 turnos»), txt}] ([] si no tiene). Solo las atadas a
     un arma: las cargas que valen para cualquiera (Arma envenenada) no van. Lo usa comun/ficha-equipo.js. */
  function cargasElementalesDelArma(estados, arma){
    if(!arma || (!arma.id && !arma.nombre)) return [];
    const ref = {id: String(arma.id || ''), nombre: String(arma.nombre || '')};
    return (Array.isArray(estados) ? estados : []).filter(e => e && e.activo !== false && e.armaDe && (e.armaDe.id || e.armaDe.nombre) && esLaMismaArma(e.armaDe, ref))
      .map(e => {
        const a = armaElementalDe(e);
        if(!a) return null;
        const t = n(e.turnos);
        const dura = typeof EstadoCorto !== 'undefined' && EstadoCorto.dura ? EstadoCorto.dura(e)
          : (e.permanente ? '' : t > 0 ? (t === 1 ? 'queda 1 turno' : `quedan ${t} turnos`) : '');
        return {clave: a.clave, icono: a.icono, color: a.color || '#e0a45a', estado: a.estado, nombre: String(e.nombre || a.estado), que: a.que, dura,
          txt: `${a.icono} ${a.estado}: ${a.que}${dura ? ` (${dura})` : ''}`};
      }).filter(Boolean);
  }
  /* Los creeps guardados con las cinco de antes (Arma ígnea, helada, eléctrica, ácida, venenosa: una habilidad por elemento) pasan a tener UNA
     «Arma elemental» (la primera que tenían, con su id, su costo y su cooldown; las demás se sacan). → true si cambió algo. */
  const ARMAS_ELEM_VIEJAS = ['Arma ígnea', 'Arma helada', 'Arma eléctrica', 'Arma ácida', 'Arma venenosa'];
  function migrarArmasElementales(habs){
    if(!Array.isArray(habs)) return false;
    const viejas = habs.filter(h => h && ARMAS_ELEM_VIEJAS.includes(h.nombre));
    if(!viejas.length) return false;
    const yaNueva = habs.some(h => h && h.nombre === ARMA_ELEMENTAL.nombre);
    const queda = yaNueva ? null : viejas[0];
    if(queda) Object.assign(queda, {nombre: ARMA_ELEMENTAL.nombre, detalle: ARMA_ELEMENTAL.detalle, ataqueTxt: ARMA_ELEMENTAL.ataqueTxt,
      duelo: armaElementalDuelo(ARMAS_ELEMENTALES[0].estado), variantes: armaElementalVariantes()});
    for(let i = habs.length - 1; i >= 0; i--) if(habs[i] && ARMAS_ELEM_VIEJAS.includes(habs[i].nombre) && habs[i] !== queda) habs.splice(i, 1);
    return true;
  }
  /* 🎰 Las Armas elementales guardadas de antes (2026-11-01): pasan al azar / elegir — el costo de antes (2 SP) era el de elegir; ahora el azar cuesta 1 SP
     y elegir, 1 SP más (con cooldown: 3 al azar, 4 eligiendo). Una vez: si ya tiene `azarElegir`, no se toca. → true si cambió algo. */
  /* 💉 Adrenalina y 🔋 Pila pila, Support de creep (2026-11-01, dueño). La Adrenalina es la del jugador llevada a creeps («mantener la del jugador
     y adaptarla para creeps»): reemplaza la de fábrica vieja (Hypeado, +1 No2 máximo). Pila pila es la idea 13 del Support («con otro nombre»; el dueño
     la nombró y le dio +2 PdG y Flash). Para renombrarla: PILA_PILA.nombre y el estado del mismo nombre (estados-presets, js/88). Las dos las arma
     comun/skills-creep-base.js desde acá. */
  const ADRENALINA_CREEP = {nombre: 'Adrenalina', no2: 1, spCosto: 5, cd: 4,   // ⚖ costo propuesto por Claude (2026-11-01)
    detalle: 'A sí mismo o a un aliado dentro de su Rango: el estado Adrenalina, +1 a Destreza, Fuerza y Agilidad durante 2 turnos. Acumulable: otra Adrenalina suma +1 más a los tres y vuelve a durar 2 turnos. Lenta: arranca el combate en cooldown.',
    ataqueTxt: 'a él o a un aliado en su Rango: Adrenalina 2 turnos (+1 Des, Fue y Agi; se acumula)',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Adrenalina'}]}};
  const PILA_PILA = {nombre: 'Pila pila', no2: 1, spCosto: 2, cd: 3, flash: true,
    detalle: 'FLASH (se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera, mínimo +1). A sí mismo o a un aliado dentro de su Rango: lo carga de energía. +2 a la Probabilidad de Golpe (común y especial) desde ya y hasta el final de su próximo turno (Pila pila) y, si trabaja con cooldown, −2 a cada cooldown activo; si trabaja con SP, recupera 4 SP (sin pasar su máximo).',
    ataqueTxt: 'Flash: a él o a un aliado en su Rango, +2 PdG hasta el final de su próximo turno y −2 a sus cooldowns activos (o +4 SP)',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Pila pila'}, {nombre: 'Baja cooldowns', bajaCd: 2, spRecupera: 4}]}};
  // La Adrenalina vieja guardada en un creep (la de fábrica, «Un torrente de energía: +1 No2 máximo», el estado Hypeado) se pone al día sola.
  /* 😱 Grito espeluznante (dueño, 2026-11-01: «al grito de pánico le vamos a poner de nombre grito espeluznante»; deja Pánico, no Miedo). El de
     fábrica lo arma con estos textos (comun/skills-creep-base.js) y los creeps guardados con el «Grito de pánico» viejo se ponen al día solos. */
  const GRITO_ESPELUZNANTE = {nombre: 'Grito espeluznante',
    detalle: 'Un grito que hiela la sangre: a sus rivales a 3 casillas o menos (no a sus aliados) les tira su Probabilidad de Golpe especial contra la Resistencia mental de cada uno. Al que pierde, 1d6 de daño arcano (lo frena la Defensa especial) y queda con Pánico hasta que empieza su próximo turno: aterrado de todos sus rivales, cada casillero que mueve y que termina a 3 o menos de un rival, sin alejarse de él, le cuesta el doble de No2, y todo lo que haga contra cualquier rival va con −2 a la probabilidad de golpe y −2 al daño, común o especial.',
    ataqueTxt: 'onda de 3 casillas: su PdG.Esp contra la Res.Mt de cada rival; 1d6 arcano y Pánico'};
  function migrarGritoEspeluznante(habs){
    if(!Array.isArray(habs)) return false;
    let cambio = false;
    habs.forEach(h => {
      if(!h || h.nombre !== 'Grito de pánico') return;
      h.nombre = GRITO_ESPELUZNANTE.nombre;
      if(typeof h.detalle === 'string' && /hiela la sangre/i.test(h.detalle)) h.detalle = GRITO_ESPELUZNANTE.detalle;
      if(typeof h.ataqueTxt === 'string' && /Miedo/.test(h.ataqueTxt)) h.ataqueTxt = h.ataqueTxt.replace(/Miedo/g, 'Pánico');
      if(h.duelo && Array.isArray(h.duelo.efectos)) h.duelo.efectos.forEach(e => { if(e && e.nombre === 'Miedo') e.nombre = 'Pánico'; });
      cambio = true;
    });
    return cambio;
  }
  function migrarAdrenalina(habs){
    if(!Array.isArray(habs)) return false;
    let cambio = false;
    habs.forEach(h => {
      if(!h || h.nombre !== 'Adrenalina' || h.duelo || !(h.efectoNombre === 'Hypeado' || /torrente de energ/i.test(String(h.detalle || '')))) return;
      Object.keys(h).filter(k => /^efecto/.test(k)).forEach(k => delete h[k]);
      Object.assign(h, {detalle: ADRENALINA_CREEP.detalle, ataqueTxt: ADRENALINA_CREEP.ataqueTxt, duelo: JSON.parse(JSON.stringify(ADRENALINA_CREEP.duelo)),
        modo: 'auto', nitrosCosto: ADRENALINA_CREEP.no2, spCosto: ADRENALINA_CREEP.spCosto, cd: ADRENALINA_CREEP.cd, auditada: true});
      if(Number(h.cdActual) > h.cd) h.cdActual = h.cd;
      cambio = true;
    });
    return cambio;
  }
  function migrarArmaElementalAzar(habs){
    if(!Array.isArray(habs)) return false;
    let cambio = false;
    habs.forEach(h => {
      if(!h || h.nombre !== ARMA_ELEMENTAL.nombre || !Array.isArray(h.variantes) || h.azarElegir) return;
      h.azarElegir = {...AZAR_ELEGIR};
      if(Number(h.spCosto) === 2) h.spCosto = 1;
      h.detalle = ARMA_ELEMENTAL.detalle; h.ataqueTxt = ARMA_ELEMENTAL.ataqueTxt;
      cambio = true;
    });
    return cambio;
  }
  /* ☀ Luz sanadora (dueño, 2026-10-31: «vamos a atribuirle luz sanadora a la luz… depende del caso, 100, 25, 50»): quien pega se cura ese % de la
     vida que le saca el golpe de luz (`duelo.luzSanadora`; lo resuelve el mapa, vtt-hexgrid/js/13 dueloAplicarDano). Las habilidades de creep que ya
     estaban guardadas en un creep se ponen al día solas (una vez: si ya tienen el campo, no se toca). → true si cambió algo. */
  const LUZ_SANADORA_CREEP = {
    'Smite': {pct: 50, txt: ' Luz sanadora 50 %: el creep se cura la mitad (para abajo, mínimo 1) de la vida que le saca.'},   // (se la sacamos un rato y volvió el mismo día)
    'Destello revelador': {pct: 25, txt: ' Luz sanadora 25 %: el creep se cura la cuarta parte (para abajo, mínimo 1) de la vida que le saca a cada uno.'},
    // Lanza arcana: la tuvo un rato (25 %) y se la sacamos (dueño, 2026-10-31: «no es una lanza de luz»): pct 0 = sacarla.
    'Lanza arcana': {pct: 0, txt: ' Luz sanadora 25 %: se cura la cuarta parte (para abajo) de la vida que le saca a cada uno.'},
  };
  // Los nombres nuevos (dueño, 2026-10-31): «Lanza de luz» → «Lanza arcana» («no es una lanza de luz»), «Luz para los suyos» → «Destello revelador».
  const RENOMBRES_LUZ = {'Lanza de luz': {nombre: 'Lanza arcana', texto: [/lanza de luz/g, 'lanza arcana']}, 'Luz para los suyos': {nombre: 'Destello revelador'},
    // 😜 El Provocar de los creeps pasa a llamarse «¡Tu vieeeeja! 😜» (dueño, 2026-11-14: «en la versión para creeps»; el Taunt de clase no cambia).
    'Provocar': {nombre: '¡Tu vieeeeja! 😜'}};
  /* 🛡 La Defensa y la Defensa especial nunca bajan de 0 (dueño, 2026-11-03: «la defensa especial queda en 0, por la maldición o por cualquier efecto,
     salvo que la habilidad diga lo contrario»): un estado activo con `permiteNegativa: true` deja pasar el negativo (que suma daño). Los creeps y las
     invocaciones ya tenían el piso; los personajes no (una Coraza maldita dejaba −2 y la Lengua de fuego entraba +2). */
  function permiteDefNegativa(estados){ return (estados || []).some(e => e && e.activo !== false && e.permiteNegativa); }
  function pisoDefensa(v, estados){ const n = Number(v) || 0; return permiteDefNegativa(estados) ? n : Math.max(0, n); }
  // ☠ Los textos de la Nube tóxica de los creeps (P295, 2026-11-25): los mismos que en comun/skills-creep-base.js (una prueba lo mira).
  const NUBE_TOXICA_CREEP = {
    detalle: 'Deja una nube tóxica de diámetro 3 (7 casillas) en una casilla dentro de su Rango, durante 4 turnos, en el piso y en el aire. A cada rival que está adentro cuando aparece, que entra o que sigue adentro al empezar el turno de quien la puso (una vez por ronda), la nube le tira el Efecto especial del creep contra su Resistencia especial: si no resiste, recibe 2d4 de daño tóxico directo (solo lo frena la resistencia al tóxico) y queda con Veneno 3. Al envenenado, la nube no le tira ni le hace daño: cada vez que lo afecta (al entrar o en cada vuelta de la nube) le suma 1 stack de Veneno. Quien la resistió (o ya no está envenenado) vuelve a tirar cada vez. No afecta a sus aliados. ⚙ En el mapa: la nube se expande como un gas desde el punto marcado y, recién al terminar, cada afectado tiene su duelo, de a uno (late el token, se despliega el cuadro, las tiradas, se pliega y sigue el próximo, en sentido horario desde el más cercano); igual al entrar o, una vez por ronda, al empezar el turno de quien la puso.',
    detalleViejo: 'Deja una nube tóxica de diámetro 3 (7 casillas) en una casilla dentro de su Rango, durante 4 turnos. A cada rival que está adentro cuando aparece, o que entra, la nube le tira el Efecto especial del creep contra su Resistencia especial: si no resiste, recibe 2d4 de daño tóxico directo (solo lo frena la resistencia al tóxico) y queda con Veneno 3. Al envenenado que sigue adentro al pasar de ronda, o que vuelve a entrar, la nube no le tira ni le hace daño: le suma 1 stack de Veneno. Quien la resistió (o ya no está envenenado) y sigue adentro, vuelve a tirar en cada ronda. No afecta a sus aliados. ⚙ En el mapa: la nube se expande como un gas desde el punto marcado y, recién al terminar, cada afectado tiene su duelo, de a uno (late el token, se despliega el cuadro, las tiradas, se pliega y sigue el próximo, en sentido horario desde el más cercano); igual al entrar o al pasar la ronda adentro.',
    ataqueViejo: 'nube tóxica de diámetro 3, 4 turnos: Ef.Esp contra Res.Esp; 2d4 tóxico directo y Veneno 3; ya envenenado, +1 stack cada vez que lo afecta',
    ataqueTxt: 'nube tóxica de diámetro 3, 4 turnos, en el piso y en el aire: Ef.Esp contra Res.Esp al aparecer, al entrar y, una vez por ronda, a quien siga adentro al empezar el turno de quien la puso; 2d4 tóxico directo y Veneno 3; ya envenenado, +1 stack cada vez que lo afecta',
  };
  function migrarLuzSanadora(habs){
    if(!Array.isArray(habs)) return false;
    let cambio = false;
    habs.forEach(h => {
      // 🎯 «Tiro a la cabeza» pasó a llamarse «Apuntar a la cabeza» (dueño, 2026-12-22: era lo mismo que Headshot, que es otra habilidad).
      if(h && h.nombre === 'Tiro a la cabeza' && h.efectoNombre === 'Apuntando a la cabeza'){ h.nombre = 'Apuntar a la cabeza'; cambio = true; }
      // ☠ La Nube tóxica de los creeps pega al empezar el turno de quien está adentro, no al pasar de ronda (P295, dueño, 2026-11-25), y es de piso y
      // aire: la copia guardada en un creep se pone al día (`alEmpezar` adentro de su zonaEstado, `zonaAltura` y los textos nuevos).
      if(h && /^nube t[oó]xica$/i.test(String(h.nombre || '').trim()) && h.duelo && typeof h.duelo === 'object' && h.duelo.objetivo === 'zona' && h.duelo.zonaEstado && typeof h.duelo.zonaEstado === 'object' && !h.duelo.zonaEstado.alEmpezar){
        h.duelo.zonaEstado = {...h.duelo.zonaEstado, alEmpezar: true};
        if(!h.duelo.zonaAltura) h.duelo.zonaAltura = 'ambos';
        // (el texto guardado es el de la habilidad + «⚙ Automatizado: cuesta…» con su ataqueTxt: se cambian solo esas partes)
        ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].split(NUBE_TOXICA_CREEP.detalleViejo).join(NUBE_TOXICA_CREEP.detalle).split(NUBE_TOXICA_CREEP.ataqueViejo).join(NUBE_TOXICA_CREEP.ataqueTxt); });
        cambio = true;
      }
      // 🔥 El Muro de fuego quema al empezar el turno de quien está encima, no al pasar de ronda (P259, dueño, 2026-11-21): la copia guardada en un creep
      // se pone al día (`alEmpezar` adentro de su zonaEstado; el texto ya decía «empieza su turno adentro»).
      if(h && h.nombre === 'Muro de fuego' && h.duelo && typeof h.duelo === 'object' && h.duelo.objetivo === 'zona' && h.duelo.zonaEstado && typeof h.duelo.zonaEstado === 'object' && !h.duelo.zonaEstado.alEmpezar){
        h.duelo.zonaEstado = {...h.duelo.zonaEstado, alEmpezar: true};
        if(typeof h.ataqueTxt === 'string') h.ataqueTxt = h.ataqueTxt.replace('a quien lo cruza o se queda', 'a quien lo cruza o sigue adentro (una vez por ronda)').replace('a quien lo cruza o empieza su turno adentro', 'a quien lo cruza o sigue adentro (una vez por ronda)');   // (P432, 2026-11-30)
        cambio = true;
      }
      // 🔥 El Muro de fuego quema también al aparecer, a los que ya están adentro (dueño, 2026-12-14: «también debe llegar al momento de invocar el muro,
      // a quienes estén dentro de su area»): la copia guardada en un creep se pone al día (`zonaInmediata`).
      if(h && h.nombre === 'Muro de fuego' && h.duelo && typeof h.duelo === 'object' && h.duelo.objetivo === 'zona' && !h.duelo.zonaInmediata){
        h.duelo.zonaInmediata = true;
        ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace('quien lo cruza o sigue adentro recibe', 'quien está adentro cuando aparece, lo cruza o sigue adentro recibe').replace('a quien lo cruza o sigue adentro (una vez por ronda)', 'a quien está adentro cuando aparece, lo cruza o sigue adentro (una vez por ronda)'); });
        cambio = true;
      }
      // 💨 La Ráfaga de viento despeja nubes y gases (dueño, 2026-11-01): la que ya estaba guardada en un creep se pone al día.
      if(h && h.nombre === 'Ráfaga de viento' && h.duelo && typeof h.duelo === 'object' && h.duelo.objetivo === 'cono' && !h.duelo.despeja){
        h.duelo.despeja = true;
        if(typeof h.detalle === 'string' && !/despeja/.test(h.detalle)) h.detalle = h.detalle.trimEnd() + ' Además apaga el fuego y despeja la niebla, las nubes y los gases de las casillas del cono (si cubre media nube, se lleva solo esa mitad).';
        cambio = true;
      }
      // ⚡ El texto del Flash de creep (dueño, 2026-11-03): en turno ajeno, con SP el doble de SP; con turnos de espera, un 50 % más (mínimo +1).
      ['detalle', 'ataqueTxt'].forEach(k => {
        if(!h || typeof h[k] !== 'string' || !/turno ajeno cuesta el doble/i.test(h[k])) return;
        const antes = h[k];
        h[k] = h[k].replace('FLASH (se puede usar en cualquier momento; en turno ajeno cuesta el doble).', 'FLASH (se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera, mínimo +1).')
          .replace('FLASH (en turno ajeno cuesta el doble).', 'FLASH (en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera, mínimo +1).')
          .replace(' En turno ajeno cuesta el doble.', ' En turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1).');
        if(h[k] !== antes) cambio = true;
      });
      // 🪱 La Sanguijuela ya no deja Herida sombría (dueño, 2026-11-03: «el efecto es similar pero diferente»): la guardada se pone al día.
      if(h && h.nombre === 'Sanguijuela' && h.duelo && typeof h.duelo === 'object' && h.duelo.tipoDano === 'siniestro' && !h.duelo.sinIdentidad){
        h.duelo.sinIdentidad = true;
        if(typeof h.detalle === 'string' && !/no deja Herida sombría/.test(h.detalle)) h.detalle = h.detalle.replace('(lo frena la Defensa especial y la Res. siniestro)', '(lo frena la Defensa especial y la Res. siniestro; no deja Herida sombría)');
        if(typeof h.ataqueTxt === 'string' && !/sin Herida sombría/.test(h.ataqueTxt)) h.ataqueTxt = h.ataqueTxt.replace('2d6 siniestro,', '2d6 siniestro (sin Herida sombría),');
        cambio = true;
      }
      // 🪱 La Sanguijuela ya no corta la cura: se la lleva quien la lanzó (dueño, 2026-11-03). Las guardadas, con el texto nuevo.
      if(h && h.nombre === 'Sanguijuela' && typeof h.detalle === 'string' && /el objetivo no se cura con nada/.test(h.detalle)){
        h.detalle = h.detalle.replace('La sanguijuela queda pegada 4 turnos: mientras esté, el objetivo no se cura con nada.', 'La sanguijuela queda pegada 4 turnos: mientras esté, toda cura que reciba el objetivo no le entra a él: se la lleva quien la lanzó, hasta su vida máxima, y lo que sobra le queda como Vida extra (con su tope: el 50 % de su vida máxima).').replace('el mago se cura la mitad', 'quien la lanza se cura la mitad').replace('contra el Efecto especial del mago', 'contra el Efecto especial de quien la lanzó');
        if(typeof h.ataqueTxt === 'string') h.ataqueTxt = h.ataqueTxt.replace('(no se cura; Fuerza para arrancarla)', '(su cura se la lleva quien la lanzó; Fuerza para arrancarla)');
        cambio = true;
      }
      // ⚡ La Parálisis del Zap y de la Centella se resiste con Res.CC (dueño, 2026-11-03; antes Res.Esp): las guardadas se ponen al día.
      if(h && (h.nombre === 'Zap' || h.nombre === 'Centella') && h.duelo && typeof h.duelo === 'object' && Array.isArray(h.duelo.contra) && h.duelo.contra.includes('resmg')){
        h.duelo.contra = h.duelo.contra.map(c => c === 'resmg' ? 'rescc' : c);
        ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace('su Resistencia especial contra la Probabilidad', 'su Resistencia al control (Res.CC) contra la Probabilidad').replace('contra la Resistencia especial del objetivo decide la Parálisis', 'contra la Resistencia al control (Res.CC) del objetivo decide la Parálisis').replace('PdG.Esp contra la Res.Esp; salta', 'PdG.Esp contra la Res.CC; salta'); });
        cambio = true;
      }
      // 💨 Disparo y repliegue: primero se mueve y después dispara (dueño, 2026-11-03; antes disparaba y se alejaba): la guardada se pone al día.
      if(h && h.nombre === 'Disparo y repliegue' && h.duelo && typeof h.duelo === 'object' && nf(h.duelo.alejarse) > 0){
        h.duelo.moverAntes = Math.round(nf(h.duelo.alejarse)); delete h.duelo.alejarse;
        if(typeof h.detalle === 'string' && /^Dispara y se repliega/.test(h.detalle)) h.detalle = 'Se reacomoda y dispara: primero se mueve hasta 2 casilleros, gratis (sin No2) y sin dar ataque de oportunidad (puede no moverse); después, un ataque con su arma con +2 al daño.';
        if(typeof h.ataqueTxt === 'string' && /después, el cartel para alejarse/.test(h.ataqueTxt)) h.ataqueTxt = 'primero el cartel para moverse hasta 2 casilleros gratis y sin ataque de oportunidad; después va al duelo como un ataque con +2 al daño';
        cambio = true;
      }
      // ✨ Parpadeo cuesta 4 SP (dueño, 2026-11-03; antes 2): el guardado en un creep se pone al día.
      if(h && h.nombre === 'Parpadeo' && h.blink && Number(h.spCosto) === 2){ h.spCosto = 4; cambio = true; }
      // 💪 «Empuje» (el Empower del Support) pasa a llamarse «Potencia» (dueño, 2026-11-03: «es el paralelo del empower»). Solo la habilidad que da
      // Empower: el efecto al golpear «Empuje» de las armas (empujar) no es esto.
      if(h && h.nombre === 'Empuje' && h.duelo && typeof h.duelo === 'object' && Array.isArray(h.duelo.efectos) && h.duelo.efectos.some(e => e && e.nombre === 'Empower')){
        h.nombre = 'Potencia';
        if(typeof h.detalle === 'string') h.detalle = h.detalle.replace('Otro Empuje antes', 'Otra Potencia antes');
        cambio = true;
      }
      // 🪢 El Cordón oculto nuevo (dueño, 2026-11-03): avanza siempre y tira Agilidad; si gana, cae parado; si pierde, Sentado y Tropezado.
      if(h && h.nombre === 'Cordón oculto' && h.trampaColocar && typeof h.trampaColocar === 'object' && !(h.trampaColocar.salvacion && h.trampaColocar.salvacion.logra)){
        h.detalle = 'Tiende un cordón a ras del piso, una línea de 4 casillas dentro de su Rango y fuera de la vista de los rivales (solo lo disparan sus rivales). El que lo pisa tropieza: avanza una casilla en la dirección en que venía (si hay lugar) y tira Agilidad contra la Destreza de quien lo tendió. Si gana, cae parado y no pasa nada. Si pierde, queda Sentado y Tropezado: no puede moverse más en este turno (puede levantarse y usar el resto de sus No2 ahí mismo). No hace daño. Se detecta con Percepción contra su Destreza.';
        h.ataqueTxt = 'un cordón de 4 casillas: el que lo pisa avanza una casilla y tira Agilidad contra su Destreza; si pierde, Sentado y sin moverse el resto del turno';
        if(h.trampaColocar.salvacion) h.trampaColocar.salvacion = {...h.trampaColocar.salvacion, logra: 'cae parado'};
        cambio = true;
      }
      // 🪝 Arrastrar cuesta 2 No2 fijos (dueño, 2026-11-04), no lo de un ataque: la guardada se pone al día.
      if(h && h.nombre === 'Arrastrar' && esCostoAtaque(h)){
        h.nitrosCosto = 2; if('no2' in h) h.no2 = 2;
        ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string' && !/2 No2 fijos/.test(h[k])) h[k] = h[k].replace(/\.?\s*$/, '') + (k === 'detalle' ? '. Cuesta 2 No2 fijos.' : ' · 2 No2 fijos'); });
        cambio = true;
      }
      // 😮‍💨 Robar el aliento saca 1 No2 + la diferencia (dueño, 2026-11-03; antes 2 + la diferencia): la guardada se pone al día.
      if(h && h.nombre === 'Robar el aliento' && h.duelo && typeof h.duelo === 'object' && Array.isArray(h.duelo.efectos) && h.duelo.efectos.some(e => e && e.nombre === 'Pierde No2' && e.no2 === 2)){
        h.duelo.efectos.forEach(e => { if(e && e.nombre === 'Pierde No2' && e.no2 === 2) e.no2 = 1; });
        ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace('pierde 2 No2 más la diferencia', 'pierde 1 No2 más la diferencia').replace('pierde 2 No2 + la diferencia', 'pierde 1 No2 + la diferencia'); });
        cambio = true;
      }
      // 😮‍💨 (dueño, 2026-12-10: «1 más la diferencia cada 5») Robar el aliento saca 1 No2 + 1 por cada 5 de diferencia: la guardada se pone al día.
      if(h && h.nombre === 'Robar el aliento' && h.duelo && typeof h.duelo === 'object' && Array.isArray(h.duelo.efectos) && h.duelo.efectos.some(e => e && e.nombre === 'Pierde No2' && e.no2Dif && !e.no2DifCada)){
        h.duelo.efectos.forEach(e => { if(e && e.nombre === 'Pierde No2' && e.no2Dif && !e.no2DifCada) e.no2DifCada = 5; });
        ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace('pierde 1 No2 más la diferencia', 'pierde 1 No2 más 1 por cada 5 de diferencia').replace('pierde 1 No2 + la diferencia', 'pierde 1 No2 + 1 cada 5 de diferencia'); });
        cambio = true;
      }
      // 🪝 Arrastrar engancha con la PdG, no con la Destreza (dueño, 2026-11-04): el texto guardado se pone al día (la tirada la hace el mapa, js/78).
      if(h && h.nombre === 'Arrastrar' && ['detalle', 'ataqueTxt'].some(k => typeof h[k] === 'string' && /Destreza contra (la )?Evasión/.test(h[k]))){
        ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace('Su Destreza contra la Evasión del rival', 'Su Probabilidad de Golpe contra la Evasión del rival').replace('Destreza contra Evasión', 'PdG contra Evasión'); });
        cambio = true;
      }
      // 🛡 Provocar tira PdG.Esp + su nivel, como el Taunt de clase (dueño, 2026-11-03: «al revés, quiero que el de creep tire PdG.Esp + nivel»; por unas
      // horas del mismo día fue Ef.Esp + 2): el guardado en un creep (con cualquiera de las dos) se pone al día.
      if(h && (h.nombre === 'Provocar' || h.nombre === '¡Tu vieeeeja! 😜') && h.duelo && typeof h.duelo === 'object' && (h.duelo.tira === 'dmgesp' || !h.duelo.tiraBonoNivel)){
        h.duelo.tira = 'pdgmg'; h.duelo.tiraBonoNivel = true; delete h.duelo.tiraBono;
        ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace('su Efecto especial + 2', 'su Probabilidad de Golpe especial + su nivel').replace('Ef.Esp + 2', 'PdG.Esp + su nivel'); });
        cambio = true;
      }
      const rn = h && RENOMBRES_LUZ[h.nombre];
      if(rn){
        h.nombre = rn.nombre;
        if(rn.texto) ['detalle', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace(rn.texto[0], rn.texto[1]); });
        cambio = true;
      }
      // el mínimo 1 (dueño, 2026-11-01): el texto guardado de antes lo dice
      if(h && typeof h.detalle === 'string' && !(LUZ_SANADORA_CREEP[h.nombre] && !LUZ_SANADORA_CREEP[h.nombre].pct) && /Luz sanadora/.test(h.detalle) && h.detalle.includes('(para abajo) de la vida')){ h.detalle = h.detalle.replace('(para abajo) de la vida', '(para abajo, mínimo 1) de la vida'); cambio = true; }
      const m = h && LUZ_SANADORA_CREEP[h.nombre];
      if(!m || !h.duelo || typeof h.duelo !== 'object' || !h.duelo.dano) return;
      if(!m.pct){   // la que se le sacó: si la tiene, afuera el campo y su texto
        if(h.duelo.luzSanadora === undefined) return;
        delete h.duelo.luzSanadora;
        if(typeof h.detalle === 'string') h.detalle = h.detalle.replace(m.txt, '');
        if(typeof h.ataqueTxt === 'string') h.ataqueTxt = h.ataqueTxt.replace(/; Luz sanadora \d+ %/, '');
        cambio = true; return;
      }
      if(h.duelo.luzSanadora !== undefined) return;
      h.duelo.luzSanadora = m.pct;
      if(typeof h.detalle === 'string' && !/Luz sanadora/.test(h.detalle)) h.detalle = h.detalle.trimEnd() + m.txt;
      if(typeof h.ataqueTxt === 'string' && h.ataqueTxt && !/Luz sanadora/.test(h.ataqueTxt)) h.ataqueTxt += `; Luz sanadora ${m.pct} %`;
      cambio = true;
    });
    return cambio;
  }
  /* 🔄 Ítems de fábrica que cambiaron y que una ficha o un creep ya tenían (cada uno guarda su copia del ítem): la copia toma lo nuevo del catálogo
     (comun/catalogo.js), pero solo si sigue siendo la de antes (`vieja`): si alguien la editó a mano, no se toca. → true si cambió algo.
     · Varita del destello (dueño, 2026-10-31): daño de luz (no arcano), Marcado, Luz sanadora 25 % y Ceguera en lugar de Pajaritos. */
  const LUZ_VIEJA = {'esp-orbe-de-luz': 1, 'escudo-escudo-con-farol': 4, 'escudo-buena-escudo-espejado': 2, 'escudo-buena-escudo-con-farol-de-bronce': 4, 'escudo-buena-rodela-del-sereno': 2, 'orbe-buena-orbe-de-resguardo-mayor': 1, 'orbe-buena-orbe-de-luz-mayor': 3, 'tal-farol': 2, 'tal-calavera-con-vela': 2, 'mochila-buena-mochila-de-minero-con-farol-de-bronce': 2, 'anillo-comun-anillo-de-luz': 4, 'anillo-comun-anillo-de-luz-buena': 6, 'ia-casco-de-obra-abollado': 1, 'cabeza-casco-de-minero': 3, 'cabeza-buena-morrion-de-explorador': 2, 'cabeza-buena-casco-de-minero-reforzado': 4, 'mochila-mochila-de-minero-con-farol': 1};   // el número que tenían (N31, 2026-12-24)
  // 👁 (N42, dueño, 2026-12-24) Los que dan visión: [id, nombre, calidad, el texto de antes, la visión de antes si cambió]. Los que no llevan número, solo el texto.
  const VISION_VIEJA = [
    ['nuevo-anillo-de-vista-aguda', 'Anillo de vista aguda', 'Común', 'Visión +2.', 2],
    ['nuevo-anillo-de-vista-aguda-buena', 'Anillo de vista aguda', 'Buena Calidad', 'Visión +4 · Percepción +1.', 4],
    ['torso-chaleco-de-cazador', 'Chaleco de piel de oso lechuza', 'Común', 'Defensa especial +2 · Ranuras de cinturón +1 · Percepción +2 · Campo de visión +1.'],
    ['torso-ropa-de-explorador', 'Ropa de explorador', 'Común', 'Defensa especial +1 · Campo de visión +3 · Percepción +2 · Res.Esp +1.', 3],
    ['nuevo-capucha-de-vigia', 'Capucha de vigía', 'Común', 'Campo de visión +2 · Percepción +2.', 2],
    ['nuevo-gafas-de-aviador', 'Gafas de aviador', 'Común', 'Campo de visión +3 · Res. tóxico +1.', 3],
    ['cabeza-sombrero-de-ala-ancha', 'Sombrero de ala ancha', 'Común', 'Defensa especial +1 · Campo de visión +2.', 2],
    ['cabeza-turbante-del-desierto', 'Turbante del desierto', 'Común', 'Defensa especial +1 · Res. fuego +1 · Campo de visión +1.'],
    ['cabeza-buena-yelmo-cerrado-de-torneo', 'Yelmo cerrado de torneo', 'Buena Calidad', 'Defensa +3 · Res. crítico Tipo 10 +1 · Res. hielo +1 · Campo de visión −1.'],
    ['nuevo-yelmo-de-vigia', 'Yelmo de vigía', 'Buena Calidad', 'Defensa +2 · Res. crítico Tipo 4 +1 · Campo de visión +2 · Percepción +1.'],
    ['new-turbante-de-tela-reforzada', 'Turbante de tela reforzada', 'Buena Calidad', 'Defensa +1 · Defensa especial +1 · Campo de visión +2 · Res. fuego +1.'],
    ['nuevo-monoculo-del-cartografo', 'Monóculo del cartógrafo', 'Buena Calidad', 'Campo de visión +2 · Percepción +3 · Res.Mt +2.'],
    ['cabeza-buena-antiparras-del-buscador', 'Antiparras del buscador', 'Buena Calidad', 'Pisada atenta · Percepción +2 · Campo de visión +2 · Resistente ×2 (durabilidad 8).'],
    ['def-comun-antifaz-de-plumas-de-lechuza', 'Antifaz de plumas de lechuza', 'Común', 'Defensa especial +1 · Campo de visión +2.', 2],
    ['t10-comun-yelmo-de-herrero-con-nasal', 'Yelmo de herrero con nasal', 'Común', 'Defensa +2 · Res. crítico Tipo 10 +1 · Campo de visión −1.'],
    ['t10-buena-casco-de-fundicion', 'Casco de fundición', 'Buena Calidad', 'Defensa +3 · Res. crítico Tipo 10 +1 · Res. fuego +1 · Campo de visión −1 · Resistente ×2 (durabilidad 14).']];
  const ITEMS_AL_DIA = [
    // 🧤 (N46, dueño, 2026-12-24) Los Mitones del primer conjuro: Iniciativa +1 en lugar de PdG en oportunidad +1 (un caster casi no lo usa).
    {id: 'manos-mitones-del-primer-conjuro', nombre: 'Mitones del primer conjuro', porNombre: true, claves: ['mods', 'detalle'],
      vieja: it => (it.mods || []).length === 2 && it.mods.some(m => m && m.stat === 'ahorroespsp') && it.mods.some(m => m && m.stat === 'pdgopor' && Number(m.val) === 1)},
    ...VISION_VIEJA.map(([id, nombre, tier, texto, v]) => { const era = it => it.detalle ? it.detalle === texto : v !== undefined && it.tier === tier && (it.mods || []).some(m => m && m.stat === 'vision' && Number(m.val) === v);
      return {id, nombre, porNombre: true, claves: v === undefined ? ['detalle'] : ['mods', 'detalle'], sirve: era, vieja: era}; }),
    // 💡 (N31, dueño, 2026-12-24) Lo que se lleva puesto y alumbra: los números nuevos, sin la visión aparte (la luz ya suma a la visión).
    ...Object.keys(LUZ_VIEJA).map(id => ({id, nombre: '', claves: ['mods', 'detalle', 'luzFija'], vieja: it => /(Luz|Luz portada) \+\d/.test(it.detalle || '')
      && (it.mods || []).some(m => m && m.stat === 'luz' && n(m.val) === LUZ_VIEJA[id])})),
    // 🔥 (N31, dueño, 2026-12-24) Las luces que se consumen, con el texto nuevo (suman a la visión, delatan, se apagan).
    ...['nuevo-antorcha-de-brea', 'nuevo-bengala-de-mano', 'nuevo-bengala-de-senales', 'nuevo-cohete-de-luz', 'nuevo-esfera-de-luz-fria', 'nuevo-faro-de-la-revelacion', 'nuevo-farol-de-aceite', 'nuevo-luz-de-la-verdad', 'nuevo-lampara-de-minero', 'nuevo-lampara-del-inquisidor', 'nuevo-polvo-de-revelacion', 'nuevo-polvora-de-destello', 'nuevo-vela-de-sebo'].map(id => ({id, nombre: '', claves: ['detalle', 'efectoDetalle'], vieja: it => /^(Luz sostenida|Destello): (mantiene iluminado|ilumina) un área de diámetro|🔥 Alumbra/.test(it.detalle || '')})),
    // ✚ (dueño, 2026-12-22, «revisar cómo funciona el revive»: el de un personaje era una copia de antes de automatizarlo, 2026-10-06, con otro id: se
    // gastaba y no revivía a nadie). `porNombre`: también las copias con su propio id.
    {id: 'cat-ankh', nombre: 'Ankh de Reencarnación', porNombre: true, claves: ['detalle'], vieja: it => /^Se activa solo si está en tu CINTURÓN[\s\S]*un aliado puede usarlo sobre tu cuerpo para revivirte\.$/.test(it.detalle || '')},
    {id: 'cat-revive', nombre: 'Revive', porNombre: true, claves: ['revive', 'detalle'], vieja: it => it.consumible === true && !it.revive && !it.consumoAMano && /^Revive con (el )?50 ?% del HP a 1 aliado/.test(it.detalle || '')},
    // 🔁 (P432 aplicada a las trampas, dueño 2026-12-01: «todas las zonas que tienen una activación por ronda deben suceder siempre en el turno de el personaje
    // que activó esa zona»): la Brea, la Cola, la Resina y la Nube de veneno ya no pegan «en cada Mantenimiento» sino una vez por ronda, al empezar el turno de
    // quien la puso (`zonaModo.alEmpezar`). Las que ya están en una mochila o un cinturón, con el texto y el modo nuevos.
    ...['trampa-brea-pegajosa', 'trampa-cola-de-carpintero', 'trampa-resina-de-arbol-negro', 'trampa-nube-de-veneno'].map(id => ({id, nombre: '', claves: ['trampaDatos', 'detalle'],
      vieja: it => !!(it.trampaDatos && it.trampaDatos.dejaZona && (!(it.trampaDatos.zonaModo && it.trampaDatos.zonaModo.alEmpezar)
        || (/cola-de-carpintero|resina-de-arbol-negro/.test(id) && it.trampaDatos.zonaResistStat === 'rescc')
        || (id === 'trampa-nube-de-veneno' && !it.trampaDatos.zonaModo.sumaUno)))})),   // (P436, dueño 2026-12-01: la Cola y la Resina, Fuerza también en el piso) (P295, 2026-12-04: la Nube de veneno, +1 stack)
    // 🐞 (dueño, 2026-12-04) La Vaquita de San Antonio pasó a ser de Buena Calidad (era Rara).
    {id: 'cat-vaquita-de-san-antonio', nombre: 'Vaquita de San Antonio', claves: ['tier'], vieja: it => it.tier === 'Raro'},
    // 🎰 (dueño, 2026-12-01) La Varita del caos pasó a llamarse «Varita de la timba» (mismo id): las que ya están en una mochila, con el nombre nuevo.
    {id: 'esp-varita-del-caos', nombre: 'Varita del caos', claves: ['nombre'], vieja: it => it.nombre === 'Varita del caos'},
    {id: 'esp-buena-varita-del-caos', nombre: 'Varita del caos', claves: ['nombre'], vieja: it => it.nombre === 'Varita del caos' && it.tier === 'Buena Calidad'},
    // 💨 (dueño, 2026-11-01): la Varita de la ráfaga helada también despeja nubes y gases; el vendaval, el texto nuevo.
    {id: 'esp-buena-varita-de-la-rafaga-helada', nombre: 'Varita de la ráfaga helada', claves: ['especial', 'detalle'],
      vieja: it => { const d = it.especial && it.especial.duelo; return !!(d && d.objetivo === 'cono' && !d.despeja); }},
    {id: 'esp-buena-varita-del-vendaval', nombre: 'Varita del vendaval', claves: ['detalle'],
      vieja: it => typeof it.detalle === 'string' && /despeja la niebla de las casillas/.test(it.detalle)},
    {id: 'esp-varita-del-destello', nombre: 'Varita del destello', claves: ['especial', 'detalle'],
      vieja: it => { const d = it.especial && it.especial.duelo; return !!(d && d.tipoDano === 'arcano' && (d.efectos || []).some(e => e && e.nombre === 'Pajaritos')); }},
    // 🔥 (P272, dueño, 2026-11-22: «sí»): la Varita del muro de fuego, como el Muro de fuego: quema al cruzarlo y al empezar el turno adentro (no al pasar de ronda).
    // 🔥 (P296, dueño, 2026-11-23: «debería ser daño directo»): y su daño es directo (no lo frenan la Defensa ni la Defensa especial; sí la resistencia al fuego).
    {id: 'esp-buena-varita-del-muro-de-fuego', nombre: 'Varita del muro de fuego', claves: ['especial', 'detalle'],
      vieja: it => { const d = it.especial && it.especial.duelo; return !!(d && d.objetivo === 'zona' && (!(d.zonaEstado && d.zonaEstado.alEmpezar) || !d.danoDirecto
        || (typeof it.detalle === 'string' && /y la Suela gruesa\)/.test(it.detalle)) || (it.especial && it.especial.dano === '1d4') || !d.zonaAmiga || !d.zonaAutor || !d.zonaInmediata)); }},   // 🔥 (2026-12-14) también al aparecer · 👟 (2026-11-25) la Suela gruesa ya no lo frena: es de piso y aire
    // 🔥 (dueño, 2026-11-23: «la varita pasa a 2d4… un d4 sin quemadura ni nada me parece muy poco»): las que tienen 1d4, a 2d4 con el texto nuevo.
    // 🔥 (P295, dueño, 2026-11-25): la Varita de la fogata pega al empezar el turno de quien está adentro (no al pasar de ronda); la del chorro de
    // lava, igual, y además por cada paso que se da adentro (`porPaso`).
    {id: 'esp-varita-de-la-fogata', nombre: 'Varita de la fogata', claves: ['especial', 'detalle'],
      vieja: it => { const d = it.especial && it.especial.duelo; return !!(d && d.objetivo === 'zona' && !(d.zonaEstado && d.zonaEstado.alEmpezar)); }},
    {id: 'esp-buena-varita-del-chorro-de-lava', nombre: 'Varita del chorro de lava', claves: ['especial', 'detalle'],
      vieja: it => { const d = it.especial && it.especial.duelo; return !!(d && d.objetivo === 'zona' && !(d.zonaEstado && d.zonaEstado.alEmpezar && d.zonaEstado.porPaso)); }},
    // ☠ (P295, dueño, 2026-11-25): la Varita de miasma pega al empezar el turno de quien está adentro (no al pasar de ronda) y dura 2 turnos (antes 1);
    // es una nube: de piso y aire.
    {id: 'esp-varita-de-miasma', nombre: 'Varita de miasma', claves: ['especial', 'detalle'],
      vieja: it => { const d = it.especial && it.especial.duelo; return !!(d && d.objetivo === 'zona' && !(d.zonaEstado && d.zonaEstado.alEmpezar)); }},
    // 🛢 (P447, dueño, 2026-12-03: «para no resbalarse se debe tirar Agilidad en todos los casos del aceite»): las varitas del aceite y la trampa Aceite
    // resbaladizo que ya están en una mochila, con la Agilidad y el texto nuevo (el fuego las prende).
    {id: 'esp-varita-del-aceite', nombre: 'Varita del aceite', claves: ['especial', 'detalle'],
      vieja: it => { const d = it.especial && it.especial.duelo; return !!(d && d.objetivo === 'zona' && (d.contra || []).includes('rescc')); }},
    {id: 'esp-buena-varita-gemela', nombre: 'Varita gemela', claves: ['especial', 'detalle'],
      vieja: it => !!(it.especial && (it.especial.modos || []).some(m => m && m.duelo && m.duelo.objetivo === 'zona' && (m.duelo.contra || []).includes('rescc')))},
    {id: 'trampa-aceite-resbaladizo', nombre: 'Aceite resbaladizo', claves: ['trampaDatos', 'detalle'],
      vieja: it => !!(it.trampaDatos && it.trampaDatos.zonaResistStat === 'rescc')},
    // 🔥 (P295, dueño, 2026-11-25): el piso ardiendo de la Mina napalm pega al empezar el turno de quien está adentro y por cada paso que da adentro (no
    // en cada Mantenimiento), y es solo de piso (lo frena la Suela gruesa): `trampaDatos.zonaModo`.
    {id: 'trampa-mina-napalm', nombre: 'Mina napalm', claves: ['trampaDatos', 'detalle'],
      vieja: it => !!(it.trampaDatos && it.trampaDatos.dejaZona && !it.trampaDatos.zonaModo)},
    // 💤 (P295, dueño, 2026-11-25): la nube del Gas adormecedor y del Gas somnífero pega al entrar y al empezar el turno de quien está adentro (sin orden
    // de turnos, al pasar de ronda), es del aire y quien ya tiene el estado vuelve a tirar: `trampaDatos.zonaModo` y los textos nuevos.
    {id: 'trampa-gas-adormecedor', nombre: 'Gas adormecedor', claves: ['trampaDatos', 'detalle'],
      vieja: it => !!(it.trampaDatos && it.trampaDatos.dejaZona && !it.trampaDatos.zonaModo)},
    {id: 'trampa-gas-somnifero', nombre: 'Gas somnífero', claves: ['trampaDatos', 'detalle'],
      vieja: it => !!(it.trampaDatos && it.trampaDatos.dejaZona && !it.trampaDatos.zonaModo)},
    // 🔥 (P295, dueño, 2026-11-25): el terreno incendiado es de piso y aire: Levitar ya no salva de él (solo el texto).
    {id: 'pies-zapatillas-de-pluma', nombre: 'Zapatillas de pluma', claves: ['detalle'],
      vieja: it => typeof it.detalle === 'string' && /no te quema el terreno incendiado/.test(it.detalle)},
    {id: 'pies-buena-zapatillas-de-levitacion', nombre: 'Zapatillas de levitación', claves: ['detalle'],
      vieja: it => typeof it.detalle === 'string' && /no te quema el terreno incendiado/.test(it.detalle)},
    // ☁ (P415, dueño, 2026-11-29: «renombrá a Bola de humo»): el consumible se llamaba igual que la habilidad Bomba de humo. Y (P408/P409) dura los
    // turnos de quien la tira y cae dentro de tu Rango, en una casilla que veas: el texto nuevo.
    {id: 'cat-bomba-de-humo', nombre: 'Bola de humo', claves: ['nombre', 'detalle'], vieja: it => it.nombre === 'Bomba de humo'},
    // ☁ (P410, dueño, 2026-11-29: «corregir la frase»): la nube no se mueve sola, pero el vendaval sí la barre. Y el texto nuevo (P408/P409).
    {id: 'esp-varita-de-niebla', nombre: 'Varita de niebla', claves: ['detalle', 'descripcionNarrativa'],
      vieja: it => typeof it.descripcionNarrativa === 'string' && /no se va con el viento/.test(it.descripcionNarrativa)},
    {id: 'virote-de-humo', nombre: 'Virote de humo', claves: ['detalle'], vieja: it => typeof it.detalle === 'string' && /por 2 turnos:/.test(it.detalle)},
    // ⚡ (N15, dueño, 2026-12-23: «lo tiene que aclarar la descripción»): el +N del Anillo de chispa se suma una sola vez, en el primer golpe.
    ...[2, 3].map(n => ({id: `tal-anillo-de-chispa${n === 3 ? '-buena' : ''}`, nombre: 'Anillo de chispa', porNombre: true, claves: ['detalle'],
      vieja: it => typeof it.detalle === 'string' && it.detalle.startsWith(`+${n} al daño de rayo`) && !/una sola vez/.test(it.detalle), sirve: it => num(it.masDanoElem && it.masDanoElem.n) === n})),
    // ⛓ (N27, dueño, 2026-12-24): lo que inmoviliza sin una tirada para soltarse al empezar cada turno dura 1 turno.
    // Las Raras, 2 (dueño, el mismo día: «los cepos más caros suben a 2 turnos; las cosas de nivel más alto»).
    ...[['cepo-reforzado', 'Cepo reforzado', 1], ['cepo-de-dientes-de-sierra', 'Cepo de dientes de sierra', 2], ['resina-de-arbol-negro', 'Resina de árbol negro', 2], ['tumba-de-hielo', 'Tumba de hielo', 2]]
      .map(([id, nombre, turnos]) => ({id: 'trampa-' + id, nombre, claves: ['trampaDatos', 'detalle'], vieja: it => !!it.trampaDatos && it.trampaDatos.estado === 'Inmovilizado' && num(it.trampaDatos.estadoTurnos) !== turnos})),
  ];
  function ponerAlDiaItemsFabrica(lista){
    if(!Array.isArray(lista) || typeof CATALOGO_BASE === 'undefined') return false;
    let cambio = false;
    lista.forEach(it => {
      const r = it && ITEMS_AL_DIA.find(x => it.id === x.id || (it.catId && it.catId === x.id) || (it.nombre === x.nombre && (it.especial || x.porNombre) && (!x.sirve || x.sirve(it))));
      if(!r || !r.vieja(it)) return;
      const base = CATALOGO_BASE.find(c => c && c.id === r.id);
      if(!base) return;
      r.claves.forEach(k => { if(base[k] !== undefined) it[k] = structuredClone(base[k]); });
      cambio = true;
    });
    return cambio;
  }
  /* 🚫 Anulación (dueño, 2026-11-01, el «Dispel Magic»: «así me gusta mucho el efecto»): los estados buenos que son MAGIA y que la Anulación le saca a
     un rival. No toca lo físico (pociones de cuero, Piel de hierro, Inmune a lo tóxico, Frenético, Sprint…), el veneno/sangrado (no son buenos), ni lo
     que sale del equipo o de las pasivas (`derivado`, como Disipar). Un estado nuevo que sea magia: `magico: true` en su preset, o sumalo acá. */
  const ESTADOS_MAGICOS = ['Shield', 'Escudo especial', 'Barrera', 'Armadura arcana', 'Bendecido', 'Arma bendecida', 'Adrenalina', 'Pila pila',
    'Carga arcana', 'Empower', 'Levitando', 'Espejo', 'Acelerado', 'Endurecido', 'Afortunado', 'Llama de Fénix', 'Espinas', 'Inmunidad a CC', 'Inmunidad mental'];
  const sinAclaracion = s => String(s || '').replace(/\s*\(.*\)\s*$/, '').trim();
  function esEstadoMagico(e){
    if(!e || e.derivado || e.activo === false) return false;
    if(e.polaridad && e.polaridad !== 'buff') return false;
    if(e.magico || e.armaElemental) return true;
    const n = sinAclaracion(e.nombre);
    return ESTADOS_MAGICOS.includes(n) || ARMAS_ELEMENTALES.some(a => a.estado === n);
  }
  const CRIATURAS_OSCURAS = ['no-muerto', 'demonio'];
  const DEBIL_A = {fuego: 'al fuego', hielo: 'al hielo', rayo: 'a lo eléctrico', toxico: 'a lo tóxico', acido: 'al ácido', luz: 'a la luz', siniestro: 'a lo siniestro'};
  /* 🧪 Débil / Resistente / Inmune a uno o más elementos (N10 + N11, dueño, 2026-12-22): el doble, la mitad, nada. El elemento va en el NOMBRE del
     estado («Débil al fuego y al ácido», «Inmune a todo lo elemental»): así llega igual por todos los caminos (a mano, una habilidad, una pasiva, el
     resumen público), que solo llevan el nombre. `estadoElemental(tipo, els)` lo arma; `elementosDeNombre(nombre)` lo lee → {tipo, els} o null.
     Al juntarse: vale un solo Débil y un solo Resistente (el más fuerte de cada uno), los dos se anulan, e Inmune le gana a todo. */
  const NIVELES_ELEM = {debil: {nombre: 'Débil', mult: 2, polaridad: 'debuff', que: 'le hace el doble de daño'},
    resistente: {nombre: 'Resistente', mult: 0.5, polaridad: 'buff', que: 'le hace la mitad de daño'},
    inmune: {nombre: 'Inmune', mult: 0, polaridad: 'buff', que: 'no le hace nada'}};
  const TODO_ELEM = 'a todo lo elemental';
  const juntarY = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
  function estadoElemental(tipo, els){
    const nv = NIVELES_ELEM[tipo], lista = Object.keys(DEBIL_A).filter(el => (els || []).includes(el));
    if(!nv || !lista.length) return null;
    const todo = lista.length === Object.keys(DEBIL_A).length, sujetos = lista.map(el => DEBIL_A[el].replace(/^al /, 'el ').replace(/^a la /, 'la ').replace(/^a lo /, 'lo '));
    const q = todo ? 'todo lo elemental' : juntarY(sujetos), que = lista.length > 1 && !todo ? nv.que.replace('le hace', 'le hacen') : nv.que;
    const extra = tipo === 'inmune' ? [lista.includes('fuego') ? 'No puede quedar con Quemadura.' : '', lista.includes('toxico') ? 'No se le puede aplicar Veneno.' : ''].filter(Boolean).join(' ')
      : lista.includes('fuego') ? 'También la Quemadura.' : '';
    return {nombre: `${nv.nombre} ${todo ? TODO_ELEM : juntarY(lista.map(el => DEBIL_A[el]))}`, polaridad: nv.polaridad, elementos: lista,
      detalle: `${q.charAt(0).toUpperCase()}${q.slice(1)} ${que}.${extra ? ' ' + extra : ''} ⚙ Automatizado.`};
  }
  const cacheElem = new Map();   // nombre → {tipo, els} | null (se pregunta por cada estado en cada golpe y al dibujar cada token)
  function elementosDeNombre(nombre){
    const t = String(nombre || '').trim().toLowerCase();
    if(!/^(débil|resistente|inmune) a/.test(t)) return null;
    if(cacheElem.has(t)) return cacheElem.get(t);
    const m = t.match(/^(débil|resistente|inmune) (.+)$/), tipo = m[1] === 'débil' ? 'debil' : m[1];
    const partes = m[2] === TODO_ELEM ? Object.values(DEBIL_A) : m[2].split(/, | y /).map(x => x.trim());
    const els = Object.keys(DEBIL_A).filter(el => partes.includes(DEBIL_A[el]));
    const r = els.length && els.length === partes.length ? {tipo, els} : null;   // (con algo que no es un elemento —«Débil al amor»—, es un estado cualquiera)
    if(cacheElem.size < 500) cacheElem.set(t, r);
    return r;
  }
  function identidadElemento(el, tipoCriatura, estados){
    const r = identidadElemento0(el, tipoCriatura), m = multElemDe(estados, el);
    if(m === 1) return r;
    const num2 = String(m).replace('.', ',');
    const txt = m === 0 ? `inmune ${DEBIL_A[el] || 'a ' + el}`
      : m < 1 ? `${DEBIL_A[el] ? DEBIL_A[el].replace(/^(al|a la|a lo) /, x => ({'al ': 'el ', 'a la ': 'la ', 'a lo ': 'lo '})[x]) : el} le hace ${m === 0.5 ? 'la mitad' : '×' + num2}`
      : `débil ${DEBIL_A[el] || 'a ' + el} ×${num2}`;   // (2026-12-12: «a lo eléctrico», «al ácido»… en vez de «a rayo»)
    return {mult: (r ? r.mult : 1) * m, txt: r && r.txt ? `${r.txt} · ${txt}` : txt, estado: r ? r.estado : null};
  }
  // Por cuánto se multiplica el daño de ese elemento con esos estados: `debilElem` y la Planta (×2), `multElem` ('fuego:0.5,acido:1.5', el Cuerpo de
  // piedra) y los de arriba. El mayor de los que aumentan × el menor de los que bajan; un ×0 gana siempre.
  function multElemDe(estados, el){
    if(!el) return 1;
    let mas = debilA(estados, el) ? 2 : 1, menos = 1;
    const va = v => { if(v > mas) mas = v; if(v < menos) menos = v; };
    (estados || []).forEach(e => {
      if(!e || e.activo === false) return;
      if(e.multElem) String(e.multElem).split(',').forEach(par => { const [k, v] = par.split(':'); if(String(k).trim() === el && Number(v) >= 0) va(Number(v)); });
      const x = elementosDeNombre(e.nombre);
      if(x && x.els.includes(el)) va(NIVELES_ELEM[x.tipo].mult);
    });
    return menos === 0 ? 0 : mas * menos;
  }
  // 🪨 Débil a un Tipo de arma (`debilTipo` en un estado, ×1,5): la Roca viva a las contundentes, Tipo 10 (dueño, 2026-12-15). → {mult, txt} o null.
  function debilTipoArma(tipoDado, estados){
    const t = Math.round(n(tipoDado));
    if(!t || !(estados || []).some(e => e && e.activo !== false && Math.round(n(e.debilTipo)) === t)) return null;
    return {mult: 1.5, txt: `${t === 10 ? 'las contundentes (Tipo 10)' : 'las armas Tipo ' + t} le pegan ×1,5`};
  }
  function identidadElemento0(el, tipoCriatura){
    const tc = String(tipoCriatura || '').toLowerCase().trim(), oscura = CRIATURAS_OSCURAS.includes(tc);
    if(el === 'luz') return {mult: oscura ? 1.5 : 1, txt: oscura ? `la luz le pega ×1,5 (${tc})` : '', estado: {nombre: 'Marcado', turnos: 1}};
    if(el === 'siniestro') return {mult: oscura ? 0 : 1, txt: oscura ? `lo siniestro no le hace nada (${tc})` : '', estado: oscura ? null : {nombre: 'Herida sombría'}};
    return null;
  }
  // La Defensa especial (ex Defensa especial; dueño, 2026-10-07, P169) frena TODO el daño especial, también el tóxico (antes, 2026-10-05, el
  // tóxico no). Lo que no frena: el daño directo (proyectiles chicos) y el True Damage — eso lo decide quien aplica el daño, no el elemento.
  const frenaArmaduraMagica = () => true;

  /* ✋ La parte a mano de un arma especial (2026-10-05, dueño: «siempre que un efecto o mecánica sea demasiado complejo de automatizar se debe
     poder agregar una tirada o texto que lo explique, para que se resuelva manual»). `especial.aMano = {texto, tirada?, etiqueta?}`: al usarla, el
     texto va a la Mesa («✋ A mano: …») y, si hay tirada, se tira sola con ese texto. → {texto, tirada, etiqueta} o null. */
  function aManoEspecial(e){
    const a = e && e.aMano;
    if(!a) return null;
    const texto = String(a.texto || '').trim(), tirada = String(a.tirada || '').replace(/\s+/g, '');
    if(!texto && !tirada) return null;
    return {texto, tirada, etiqueta: String(a.etiqueta || '').trim() || 'A mano'};
  }
  /* Guantes de Buena calidad (2026-10-05, dueño). `valorDe(statId)` = el stat de quien ataca (personaje, invocación o creep).
     pdgExtraArma: el PdG con una familia de armas (pdgt4/6/8/10, según el Tipo) o a distancia (pdgdist), al atacar con esa arma.
     ahorroEspecial: los No2 de menos del ataque de oportunidad (oporahorro) o del contraataque (contraahorro); quien llama hace max(0, costo − ahorro). */
  function pdgExtraArma(valorDe, arma){
    if(!arma || typeof valorDe !== 'function') return 0;
    const v = st => Math.max(0, Math.round(n(valorDe(st))));
    const t = n(arma.tipoDado);
    return ([4, 6, 8, 10].includes(t) ? v('pdgt' + t) : 0) + (arma.armaDeRango ? v('pdgdist') : 0) + extraFamilia(valorDe, 'pdg', arma);   // + Maestría en arcos / en ballestas
  }
  /* ⚔ Las maestrías por familia de arma (dueño, 2026-11-20; docs/cola-de-pruebas.md): cada bono vale SOLO con un arma de esa familia en la mano.
     `familiaDeArma(pieza)`: 'punzante' (Tipo 4 cuerpo a cuerpo), 'cortante' (Tipo 6 cuerpo a cuerpo), 'hacha' (Tipo 8 cuerpo a cuerpo), 'contundente'
     (Tipo 10 cuerpo a cuerpo), 'arco', 'ballesta' (un arma de rango con Recarga, como la distingue la munición: `municionDe`) o '' (un escudo, un orbe,
     una varita, la honda, otro Tipo). Un arma de rango nunca es punzante / cortante / hacha, tenga el Tipo que tenga.
     🐾 Las armas naturales (garras, colmillos, aguijón…) y el puño SÍ cuentan, por su Tipo (P260 (4), dueño, 2026-11-22: «las armas naturales sí se ven
     afectadas por las maestrías del mismo tipo de arma»; garras de Tipo 4 → punzantes). El puño es Tipo 4 (TIPO_SIN_ARMA): cuenta como punzante.
     `MAESTRIA_STATS[familia]` = {para qué: el stat que lo da}. `extraFamilia(valorDe, cual, pieza)` → lo que suma (0 si esa pieza no es de la familia).
     cual: 'dmg' (al daño), 'pdgopor' / 'pdgcontra' (al PdG de un ataque de oportunidad / un contraataque), 'espalda' (al PdG por la espalda: lo suma
     el mapa), 'parry', 'bloqueo' (al parar / bloquear CON esa pieza), 'ahorro' (No2 de menos desde el segundo ataque del turno), 'pdg', 'critpot',
     'perfora'. (El PdG y el Parry de los guantes y de la Maestría en armas pesadas —pdgt4/6/8/10, parryt10— siguen por pdgExtraArma / parryExtraArma.) */
  const esBallesta = arma => recargaDe(arma) > 0;
  function familiaDeArma(p){
    if(!p || p.escudo === true || esEscudo(p) || p.orbe || (p.especial && !n(p.tipoDado))) return '';   // (lo natural y el puño, por su Tipo: P260 (4))
    if(p.armaDeRango) return esArco(p) ? 'arco' : esBallesta(p) ? 'ballesta' : '';
    return ({4: 'punzante', 6: 'cortante', 8: 'hacha', 10: 'contundente'})[n(p.tipoDado)] || '';
  }
  const MAESTRIA_STATS = {
    punzante: {dmg: 'dmgt4', pdgopor: 'oport4', espalda: 'espaldat4'},
    cortante: {parry: 'parryt6', bloqueo: 'bloqueot6', pdgcontra: 'contrat6'},
    hacha: {bloqueo: 'bloqueot8', ahorro: 'ahorrot8'},
    contundente: {},
    arco: {pdg: 'pdgarco', critpot: 'critpotarco'},
    ballesta: {pdg: 'pdgballesta', perfora: 'perforaballesta'},
  };
  const MAESTRIA_NOMBRE = {punzante: 'armas punzantes', cortante: 'armas cortantes', hacha: 'hachas', contundente: 'armas pesadas', arco: 'arcos', ballesta: 'ballestas'};
  const MAESTRIA_STAT_IDS = [...new Set(Object.values(MAESTRIA_STATS).flatMap(o => Object.values(o)))];
  const statFamilia = (cual, pieza) => (MAESTRIA_STATS[familiaDeArma(pieza)] || {})[cual] || '';
  function extraFamilia(valorDe, cual, pieza){
    const st = cual === 'parry' ? '' : statFamilia(cual, pieza);   // (el Parry de familia va por parryExtraArma: no contarlo dos veces)
    return st && typeof valorDe === 'function' ? Math.max(0, Math.round(n(valorDe(st)))) : 0;
  }
  // Lo que las maestrías le suman a ESTE ataque, en palabras (para el cuadro del duelo): «⚔ Maestría en armas punzantes: +1 al daño, +1 PdG (oportunidad)». '' si nada.
  function maestriaTxt(valorDe, arma, tipo){
    const fam = familiaDeArma(arma);
    if(!fam || typeof valorDe !== 'function') return '';
    const v = c => extraFamilia(valorDe, c, arma), p = [];
    if(v('pdg')) p.push(`+${v('pdg')} PdG`);
    if(tipo === 'oportunidad' && v('pdgopor')) p.push(`+${v('pdgopor')} PdG por ser de oportunidad`);
    if(tipo === 'contra' && v('pdgcontra')) p.push(`+${v('pdgcontra')} PdG por ser contraataque`);
    if(v('dmg')) p.push(`+${v('dmg')} al daño`);
    if(v('critpot')) p.push(`Crítico potente +${v('critpot')}`);
    if(v('perfora')) p.push(`Perfora +${v('perfora')}`);
    return p.length ? `⚔ Maestría en ${MAESTRIA_NOMBRE[fam]}: ${p.join(', ')}` : '';
  }
  /* 🔨 Maestría en armas pesadas (dueño, 2026-11-20: «+1 al parry con ese tipo de armas»): el Parry con una familia de armas (hoy solo parryt10; parryt<Tipo>), SOLO al parar con un arma de ese Tipo: con un escudo, un orbe o lo natural, nada. `pieza` = el ítem con que para (con su tipoDado). */
  const PARRY_FAMILIA = ['parryt10', 'parryt6'];   // contundentes (Maestría en armas pesadas) y cortantes (Maestría en armas cortantes, 2026-11-20)
  function parryExtraArma(valorDe, pieza){
    if(!pieza || typeof valorDe !== 'function' || pieza.escudo === true || esEscudo(pieza) || pieza.natural || pieza.orbe || pieza.armaDeRango) return 0;   // (un arma de rango no para; una ballesta de Tipo 6 no es un arma cortante)
    const t = n(pieza.tipoDado);
    return [4, 6, 8, 10].includes(t) ? Math.max(0, Math.round(n(valorDe('parryt' + t)))) : 0;
  }
  // El stat de familia que le toca a esa pieza al parar ('parryt10'…), o '' si no le toca ninguno (para la 🔍: de dónde sale).
  const parryStatDe = pieza => parryExtraArma(() => 1, pieza) ? 'parryt' + n(pieza.tipoDado) : '';
  /* La pieza con que para un creep o una invocación (la `d` de su `defensa`/`defensas`: {nombre, id?, escudo?}): su arma en la mano o lo que tenga
     en el equipo con ese id o nombre. null si es un escudo. */
  function piezaDeDefensa(x, d){
    if(!x || !d || d.escudo) return null;
    const a = armaEnMano(x);
    if(a && !a.sinArma && a.nombre && a.nombre === d.nombre) return a;
    return (x.equipo || []).find(e => e && e.equipado !== false && ((d.id && e.id === d.id) || e.nombre === d.nombre)) || null;
  }
  /* Un arma especial con modos (2026-10-08, Varita gemela: aceite o bola de fuego): cada modo es como un arma aparte —su propia casilla en la Botonera,
     su costo y lo que hace— con id «<id>~<n>» y `_modoDe` = el id de la varita (los usos del turno y las cargas se cuentan en la varita). */
  function especialesConModos(items){
    const out = [];
    (items || []).forEach(it => {
      const e = (it && it.especial) || {};
      if(!Array.isArray(e.modos) || !e.modos.length){ out.push(it); return; }
      const {modos, ...base} = e;
      modos.forEach((m, k) => out.push({...it, id: `${it.id}~${k}`, _modoDe: it.id, detalle: m.detalle || it.detalle,
        especial: {...base, ...m, nombre: `${it.nombre}: ${m.nombre || 'modo ' + (k + 1)}`}}));
    });
    return out;
  }
  /* El caos (2026-10-08, Varita del caos): los estados que puede sortear y cuánto duran (docs/estados-turnos.md, la propuesta que corrige el
     dueño: si cambia ahí, cambia acá). `spec` lista para EstadosAplicar (turnos de quien la usa; cantidades fijas donde el preset pregunta). */
  const CAOS_VIEJO = {
    buff: [{nombre: 'Regeneración', turnos: 3, hp: 2}, {nombre: 'Hypeado', turnos: 2}, {nombre: 'Crítico frecuente', turnos: 2}, {nombre: 'Crítico potente', turnos: 2},
      {nombre: 'Invulnerable', turnos: 1}, {nombre: 'Inmunidad a CC', turnos: 2}, {nombre: 'Espinas', turnos: 3}, {nombre: 'Espejo', turnos: 3},
      {nombre: 'Vida extra', turnos: 3, escudoMagico: 10}, {nombre: 'Barrera', turnos: 2, escudoMagico: 8}, {nombre: 'Afortunado', turnos: 2},
      {nombre: 'Sangre pura', turnos: 3}, {nombre: 'Coagulación', turnos: 3}, {nombre: 'Blindado', turnos: 2}, {nombre: 'Inamovible', turnos: 2},
      {nombre: 'Sigilo'}],   // (dueño, 2026-10-08: el Sigilo también entra; dura hasta que lo descubran)
    debuff: [{nombre: 'Veneno', stacks: 4}, {nombre: 'Sangrado', turnos: 2}, {nombre: 'Quemadura', turnos: 3}, {nombre: 'Escarcha', turnos: 2},
      {nombre: 'Armadura rota'}, {nombre: 'Pajaritos', turnos: 2}, {nombre: 'Cansado', turnos: 2}, {nombre: 'Exhausto', turnos: 1},
      {nombre: 'Stun', turnos: 1}, {nombre: 'Confusión', turnos: 2}, {nombre: 'Lisiado', turnos: 2}, {nombre: 'Inmovilizado', turnos: 1},
      {nombre: 'Rengo', turnos: 2}, {nombre: 'Lento', turnos: 2}, {nombre: 'Miedo', turnos: 2}, {nombre: 'Provocado', turnos: 1},
      {nombre: 'Parálisis', turnos: 1}, {nombre: 'Silencio', turnos: 1}, {nombre: 'Ceguera', turnos: 1}, {nombre: 'Marcado', turnos: 2}, {nombre: 'Sentado'},
      {nombre: 'Desarmado', vuela: 2}],   // como la Expelliarmus: el arma vuela 2 casillas a un lado al azar
  };
  /* El d20 del caos (dueño, 2026-10-08, segunda vuelta): `caos = {exito}` (la Común 10, la Buena 8). Lo que se quiere es, a un aliado, un buff;
     a un rival, un debuff. 20: sale bien y quien la usa elige cuál; exito…19: sale bien, al azar; 2…exito−1: sale al revés (al mismo objetivo), al
     azar; 1: sale al revés y elige cuál el bando contrario. → {que: 'buff'|'debuff', a: 'objetivo', bien, elige: 'propio'|'rival'|''}. */
  function caosResultado(d20, aliado, caos){
    // Una copia vieja de la varita (la del d10: {exito: 6, contra, propio}) se juega como la Común nueva.
    const ex = caos && caos.contra !== undefined ? 10 : Math.min(19, Math.max(2, n(caos && caos.exito) || 10)), d = n(d20);
    const bien = d >= 20 || (d > 1 && d >= ex);
    // 'rival' = el bando contrario a quien la usa: si la usa un jugador, el GM; si la usa un creep, los jugadores (dueño, 2026-10-08).
    return {que: aliado === bien ? 'buff' : 'debuff', a: 'objetivo', bien, elige: d >= 20 ? 'propio' : d <= 1 ? 'rival' : ''};
  }
  // `excluir`: nombres que no pueden salir (el Desarmado contra un arma natural).
  /* 🎰 La Varita de la timba (ex del caos; dueño, 2026-12-01): sortea solo entre los estados del CORE (ESTADOS_CORE, comun/estados-presets.js) —buffs
     para lo que se quiere a favor; debilidades, controles y daño por turno para lo de en contra— y les pone su DURACIÓN ESTÁNDAR (ESTADOS_DURACION), sin
     preguntar. La Mala sombra y la Sanguijuela también (2026-12-01): quien las puso es quien usó la varita (js/13 caosAplicar). Sin esas listas
     cargadas, la de antes. */
  const CAOS_SIN = new Set(['Vida máxima +', 'Vida máxima −', 'Débil a un elemento', 'Resistente a un elemento', 'Inmune a un elemento']);   // (hay que elegir el elemento: 2026-12-22)
  const CAOS_CANTIDAD = {'Regeneración': {hp: 2}};   // (la cura por turno de la de antes)
  function caosListas(){
    if(typeof ESTADOS_CORE === 'undefined' || typeof ESTADOS_DURACION === 'undefined') return CAOS_VIEJO;
    const spec = nombre => { const d = ESTADOS_DURACION[nombre] || {};
      return {nombre, ...(d.turnos ? {turnos: d.turnos} : {}), ...(d.stacks ? {stacks: d.stacks} : {}), ...(d.escudo ? {escudoMagico: d.escudo} : {}), ...(CAOS_CANTIDAD[nombre] || {})}; };
    const de = grupos => grupos.flatMap(g => ESTADOS_CORE[g] || []).filter(x => !CAOS_SIN.has(x)).map(spec);
    return {buff: [spec('Regeneración'), ...de(['Buffs'])], debuff: de(['Daño o cura por turno', 'No deja actuar o controla', 'Debilidades']).filter(x => x.nombre !== 'Regeneración')};
  }
  const caosEstado = (pol, azar, excluir) => { const l = (caosListas()[pol] || []).filter(e => !(excluir || []).includes(e.nombre)); return structuredClone(l[Math.floor((azar || Math.random)() * l.length)] || l[0]); };
  const AHORRO_ESPECIAL = {oportunidad: 'oporahorro', contra: 'contraahorro', contraataque: 'contraahorro'};
  function ahorroEspecial(tipo, valorDe){
    const st = AHORRO_ESPECIAL[tipo];
    return st && typeof valorDe === 'function' ? Math.max(0, Math.round(n(valorDe(st)))) : 0;
  }
  /* Cuánto No2 cuesta el ataque de un duelo y por qué (2026-10-08, dueño: «que diga cuántos nitros va a descontar, con el ? que explique de dónde
     sale»). o = {tipoArma, hechos (ataques ya hechos con esa arma / en el turno), costo, tiene (No2 que tiene), ataque: 'normal'|'oportunidad'|'contra'|
     'habilidad-arma'} → {no2, lineas}. Lo usan los ganchos `vista` de personajes, creeps e invocaciones. */
  function costoAtaqueLineas(o){
    const t = Math.round(n(o.tipoArma)) || 8, costo = Math.max(0, Math.round(n(o.costo))), mitad = Math.ceil(t / 2);
    if(o.ataque === 'habilidad-arma') return {no2: 0, lineas: ['Los No2 de este ataque ya los cobró la habilidad.']};
    const rc = cobroDe(o.arma);
    if(rc){   // una ballesta (o la honda) (o.arma, opcional): Recarga N → N, 2N, 3N…
      const h = Math.max(0, Math.round(n(o.hechos))), especial = o.ataque === 'oportunidad' || o.ataque === 'contra';
      if(!especial && h === 0 && Math.round(n(o.costo)) === 0 && o.arma && o.arma.cargada)   // llega cargada (2026-10-10)
        return {no2: 0, lineas: ['Llega cargada: este disparo es gratis (no disparó con ella el turno anterior)', recargaTxt(rc)]};
      const base = especial ? rc : recargaCosto(o.arma, h), l = [recargaTxt(rc, o.arma)];
      l.push(especial ? `${o.ataque === 'contra' ? 'Contraataque' : 'Ataque de oportunidad'}: lo de un primer disparo = ${rc}; no cuenta como disparo del turno`
        : h ? `Ya disparó ${h === 1 ? 'una vez' : `${h} veces`} este turno: el disparo ${h + 1}.º = ${base}${base === rc * (h + 1) ? ` (${rc} × ${h + 1})` : ''}` : `Primer disparo del turno: ${rc}`);
      if(costo !== base) l.push(`${costo < base ? 'Ahorro' : 'Recargo'} (arma, equipo o estados): ${costo < base ? '−' : '+'}${Math.abs(base - costo)}`);
      l.push(`Cuesta ${costo} No2 · tiene ${Math.round(n(o.tiene))}${costo > n(o.tiene) ? (o.fueraTurno ? ' (no le alcanzan: queda debiendo)' : ' (no le alcanzan: pregunta y deja seguir)') : ''}`);
      return {no2: costo, lineas: l};
    }
    const l = [`Tipo del arma: ${t}`];
    if(o.ataque === 'oportunidad' || o.ataque === 'contra') l.push(`${o.ataque === 'contra' ? 'Contraataque' : 'Ataque de oportunidad'}: lo de un primer ataque (Tipo ÷ 2${t % 2 ? ', para arriba' : ''} = ${mitad}); no cuenta como ataque del turno`);
    // `porArma`: un personaje cuenta el primer ataque por arma (cada arma tiene el suyo a mitad de precio).
    else if(n(o.hechos) > 0) l.push(`Ya atacó ${n(o.hechos) === 1 ? 'una vez' : `${Math.round(n(o.hechos))} veces`} ${o.porArma ? 'con esta arma' : ''} este turno: Tipo completo = ${t}`.replace('  ', ' '));
    else l.push(`Primer ataque ${o.porArma ? 'con esta arma' : 'del turno'}: Tipo ÷ 2${t % 2 ? ', para arriba' : ''} = ${mitad}`);
    const base0 = o.ataque === 'oportunidad' || o.ataque === 'contra' ? mitad : n(o.hechos) > 0 ? t : mitad;
    // 🪓 Maestría en hachas (2026-11-20): desde el segundo ataque del turno con el hacha, N No2 menos (`o.valorDe`: los bonos de quien ataca).
    const mh = base0 === t && n(o.hechos) > 0 ? Math.min(t, extraFamilia(o.valorDe, 'ahorro', o.arma)) : 0;
    if(mh > 0) l.push(`🪓 Maestría en hachas (desde el segundo ataque del turno): −${mh} → ${t - mh}`);
    const base = base0 - mh;
    if(costo !== base) l.push(`${costo < base ? 'Ahorro' : 'Recargo'} (arma, equipo o estados): ${costo < base ? '−' : '+'}${Math.abs(base - costo)}`);
    l.push(`Cuesta ${costo} No2 · tiene ${Math.round(n(o.tiene))}${costo > n(o.tiene) ? (o.fueraTurno ? ' (no le alcanzan: queda debiendo)' : ' (no le alcanzan: pregunta y deja seguir)') : ''}`);
    return {no2: costo, lineas: l};
  }

  // Áreas por diámetro (dueño, 2026-10-08: «radio 1» se entendía como una sola casilla). Adentro se sigue guardando el radio (los anillos
  // alrededor del centro: 0 = una casilla, 1 = la flor de 7, 2 = 19…); lo que se lee dice el diámetro y cuántas casillas son.
  const diametro = radio => 2 * Math.max(0, Math.round(nf(radio))) + 1;
  const casillasArea = radio => { const r = Math.max(0, Math.round(nf(radio))); return 3 * r * (r + 1) + 1; };
  function areaTxt(radio){
    const r = Math.max(0, Math.round(nf(radio)));
    return r ? `diámetro ${diametro(r)} (${casillasArea(r)} casillas)` : 'una casilla (diámetro 1)';
  }
  // Las opciones de un <select> de tamaño: el valor es el radio, el texto dice el diámetro.
  function diametroOpciones(radio, o = {}){
    const min = o.min !== undefined ? o.min : 0, actual = Math.max(min, Math.round(nf(radio)));
    const max = Math.max(o.max !== undefined ? o.max : 6, actual);
    let h = '';
    for(let r = min; r <= max; r++) h += `<option value="${r}"${r === actual ? ' selected' : ''}>Diámetro ${diametro(r)} · ${r ? `${casillasArea(r)} casillas${r === 1 ? ' (una flor)' : ''}` : 'una casilla'}</option>`;
    return h;
  }

  /* Curar estados por grupo (P180, dueño 2026-10-08: «crear un ítem para cada debuff es un pésimo diseño: agruparlos conceptualmente… para tener
     consumibles útiles y que la única salida no sea el Cura Plus, y que el Cura Plus además sea caro»). Un consumible con `curaEstados: ['heridas']`
     saca, al usarlo, los estados de ese grupo; `['todo']` (el Cura Plus) saca los de todos los grupos. Lo que no está en ningún grupo no se cura con
     un consumible: tiene su propia salida (Armadura rota se repara, Desarmado se levanta el arma, Sentado se levanta, Inmovilizado se suelta;
     Silencio, Marcado y Mareo de invocación se esperan). Un estado nuevo que se pueda curar: sumarlo a su grupo acá. */
  const GRUPOS_CURA = {
    heridas: {label: 'Heridas', estados: ['Sangrado', 'Lisiado', 'Rengo']},
    venenos: {label: 'Venenos', estados: ['Veneno', 'Veneno severo'], patron: /veneno|toxic/},   // cualquier veneno, también los que vengan
    mente: {label: 'Mente e ilusiones', estados: ['Confusión', 'Miedo', 'Pánico', 'Malviaje de floripondio', 'Provocado', 'Sueño', 'Ceguera']},
    aturdimiento: {label: 'Aturdimiento', estados: ['Pajaritos', 'Stun']},
    elementales: {label: 'Elementales', estados: ['Quemadura', 'Escarcha', 'Parálisis']},
    fatiga: {label: 'Fatiga', estados: ['Cansado', 'Exhausto', 'Lento']},
  };
  const normEstado = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  // El grupo de un estado (por su nombre), o ''.
  function grupoCuraDe(nombre){
    const n = normEstado(nombre);
    if(!n) return '';
    for(const [k, g] of Object.entries(GRUPOS_CURA)){
      if(g.estados.some(e => { const x = normEstado(e); return n === x || n.startsWith(x + ' '); }) || (g.patron && g.patron.test(n))) return k;
    }
    return '';
  }
  // Qué cura un ítem: la lista de grupos (['todo'] = todos), o [] si no cura estados.
  // (Una copia vieja de Vendas, Antídoto o Cura Plus en una mochila no trae `curaEstados`: se la reconoce por el nombre.)
  const CURA_POR_NOMBRE = {'vendas': ['heridas'], 'antidoto': ['venenos'], 'cura plus': ['todo']};
  function curaDeItem(it){
    if(!it) return [];
    const lista = Array.isArray(it.curaEstados) ? it.curaEstados : (CURA_POR_NOMBRE[normEstado(it.nombre)] || []);
    return lista.includes('todo') ? Object.keys(GRUPOS_CURA) : lista.filter(k => GRUPOS_CURA[k]);
  }
  // Saca de la lista los estados de esos grupos. → {quedan, sacados: [nombres]}. No toca los buffs ni lo que no está en un grupo.
  function curarEstados(estados, grupos){
    const g = new Set(grupos || []), quedan = [], sacados = [];
    (estados || []).forEach(e => { const k = e && grupoCuraDe(e.nombre); if(k && g.has(k)) sacados.push(e.nombre); else quedan.push(e); });
    return {quedan, sacados};
  }
  // El texto de lo que cura un ítem: «Heridas (Sangrado, Lisiado, Rengo)».
  const textoCura = grupos => grupos.map(k => `${GRUPOS_CURA[k].label} (${GRUPOS_CURA[k].estados.join(', ')})`).join(' · ');

  /* 🎲 Lo que pasa según la tirada extra de una zona (2026-10-22, dueño, los Pedos Tóxicos: «los estados se podrían automatizar después de la
     tirada de 20»): `tabla` = [{desde, estado: {nombre, turnos?, stacks?}} | {desde, caer: true}] — «caer» es el desmayo: la vida a 0 (dueño).
     Vale UN renglón, el más alto que alcance la tirada (con 18: Stun, no Stun más Pajaritos). Nada se aplica en silencio: quien tira ve qué
     va a pasar y lo acepta; quien lo recibe, también (vtt-hexgrid/js/66). */
  function porTiradaNorm(tabla){
    if(!Array.isArray(tabla)) return [];
    return tabla.map(f => {
      if(!f || !Number.isFinite(Number(f.desde))) return null;
      const desde = Math.max(1, Math.round(Number(f.desde)));
      const nat = f.natural ? {natural: true} : {};   // 🎲 solo el dado natural (dueño, 2026-11-09: «sólo un 20 natural, ningún bono externo cuenta»)
      // 💀 `muere` (dueño, 2026-11-09, el 20 de los Pedos: «dice desmayo pero en realidad muere»): la muerte de verdad, no el desmayo; un jefe no muere.
      if(f.caer || f.muere) return {desde, caer: true, ...(f.muere ? {muere: true} : {}), ...nat};
      const e = f.estado && typeof f.estado === 'object' ? f.estado : null;
      if(!e || !String(e.nombre || '').trim()) return null;
      const estado = {nombre: String(e.nombre).trim().slice(0, 40)};
      if(nf(e.turnos) > 0) estado.turnos = Math.round(nf(e.turnos));
      if(nf(e.stacks) > 0) estado.stacks = Math.round(nf(e.stacks));
      if(e.permanente) estado.permanente = true;
      return {desde, estado, ...nat};
    }).filter(Boolean).sort((a, b) => a.desde - b.desde).slice(0, 6);
  }
  /* 🌵🪞 Devolver daño (Espinas y Espejo). Dueño, 2026-11-08: «las espinas no se suman»: tenga las fuentes que tenga (la Coraza de púas, el Escudo
     de pinchos, las Pieles erizadas, el Aura de espinas, una poción…), un golpe devuelve 1/4 UNA sola vez. Lo mismo el Espejo (Velo espejado, Poncho
     de espejitos…), que ya funcionaba así. `estados`: los del combatiente; `equipo`: lo que tiene puesto (un creep o una invocación, que no reciben
     el estado de la pieza como una ficha: se mira el `equipoEstadoPreset`/`equipoEstadoNombre` de la pieza). */
  const DEVUELVE_FRACCION = 4;
  function devuelveDano(estados, equipo, flag, nombre){
    const enEstados = (estados || []).some(e => e && e.activo !== false && (e[flag] || e.nombre === nombre));
    const enEquipo = (equipo || []).some(i => i && i.equipado !== false && (i.equipoEstadoPreset === nombre || String(i.equipoEstadoNombre || '').trim() === nombre));
    return enEstados || enEquipo;
  }
  const montoDevuelto = (base, frac) => Math.ceil(nf(base) / (nf(frac) > 0 ? nf(frac) : DEVUELVE_FRACCION));
  // ⬆ El Aura de espinas de nivel 2 (P467, 2026-12-12): un estado con `devuelveMitad` devuelve la mitad en vez de un cuarto. → 2 | 4.
  const fraccionDevuelta = (estados, flag, nombre) => (estados || []).some(e => e && e.activo !== false && (e[flag] || e.nombre === nombre) && e.devuelveMitad) ? 2 : DEVUELVE_FRACCION;
  /* 🌵🪞 Solo el golpe directo se devuelve (dueño, 2026-11-08: «a un daño de área o un daño de veneno no lo afectan las espinas. Las espinas lo afectan los
     golpes directos, un ataque con el daño del arma. Todo lo que es daño indirecto, venenos o efectos de área o lo que sea, eso no se devuelve ni con
     espinas ni con espejos»). `d`: el duelo. No: un sub-duelo de un área (onda, flor, cono, línea, la Tormenta: `d.grupo`) —salvo los misiles que se
     reparten, que son disparos de a uno a quien se eligió (`hab.reparte`)— ni un golpe que siguió de largo o rebotó a otro (`ataque.secundario`).
     Los venenos, sangrados, trampas, zonas y el salto del rayo ni pasan por acá (no son un duelo). */
  /* 🌀 La excepción del Barrido (dueño, 2026-11-08: «El barrido es un giro que cuenta como varios ataques. Así que si alguien con espinas es afectado
     por barrido, en ese caso puntual sí devuelve el daño»): el giro con el arma (Barrido, y el Coletazo de las bestias, la misma familia) sí devuelve
     las Espinas de cada uno al que lastima. El Espejo no (es daño físico). `hab.giro` (skills-creep-base, oB) o, para los creeps guardados antes, el nombre. */
  const GIROS = ['Barrido', 'Coletazo', 'Remolino'];   // (el Remolino del Warrior, la misma familia desde el 2026-11-08)
  // (por el nombre: el Remolino también lleva `giro` —el paso de más— y no es de la excepción; desde el 2026-11-08 el Barrido ya no es un área)
  const esGiro = hab => !!(hab && GIROS.includes(String(hab.nombre || '').trim()));
  function devuelveElGolpe(d, cual){
    if(!d) return false;
    if(d.grupo && !(d.hab && d.hab.reparte) && !(cual === 'espinas' && esGiro(d.hab))) return false;
    if(d.ataque && d.ataque.secundario) return false;
    return true;
  }
  // `natural`: el dado tal cual salió (sin la Polilla, el Re-roll ni el Empower). Un renglón con `natural` solo mira ese; los demás, el total.
  const efectoPorTirada = (tabla, total, natural) => porTiradaNorm(tabla).filter(f => f.desde <= nf(f.natural && natural != null ? natural : total)).pop() || null;
  const porTiradaFilaTxt = f => f.muere ? 'muere' : f.caer ? 'cae (la vida a 0)' : `${f.estado.nombre}${f.estado.permanente ? ' (no vence)' : nf(f.estado.turnos) > 0 ? ` (${f.estado.turnos} turno${f.estado.turnos === 1 ? '' : 's'})` : ''}${nf(f.estado.stacks) > 0 ? ` ×${f.estado.stacks}` : ''}`;
  const porTiradaTxt = tabla => porTiradaNorm(tabla).map(f => `${f.desde}${f.natural ? ' natural' : '+'} ${porTiradaFilaTxt(f)}`).join(' · ');
  /* 📜 Un consumible con su Ejecución ✨ (2026-10-20, la Red Nerubian: «habría que modificar sobre el duelo»): `it.duelo` es la misma Ejecución de una
     habilidad o de una varita. Se arma una habilidad de un uso (automática) y sigue el camino de siempre: elegir el objetivo, el cuadro del duelo, los
     efectos. Lo usan FichaAcciones.consumir (personaje) y las Acciones de un creep (vtt-hexgrid/js/12). */
  /* 📜 El mínimo de calidad (dueño, 2026-10-23: «la calidad mínima de algunos efectos de consumibles»): un consumible que usa tu Efecto especial —para
     tirar o como dificultad— lo toma como mínimo según su calidad (Común 7, Buena 9, Rara 11, los mismos de las trampas; dueño, 2026-10-23: de 6-8-10 a 7-9-11). Si tenés más, vale el tuyo. */
  function conMinimoDeCalidad(duelo, tier){
    const min = detectarMinDe(tier);
    if(!min || !duelo) return duelo;
    const d = structuredClone(duelo);
    if((d.tira || 'dmgesp') === 'dmgesp') d.tiraMin = Math.max(nf(d.tiraMin), min);
    (d.efectos || []).forEach(e => { if(e && e.soltar && e.soltar.difStat === 'dmgesp') e.soltar.difMin = Math.max(nf(e.soltar.difMin), min); });
    return d;
  }
  const habDeConsumible = it => it && it.duelo ? {id: 'cons:' + (it.id || it.nombre), nombre: it.nombre, detalle: String(it.detalle || '').split(' ⚙')[0].split(' ✋')[0].trim(), modo: 'auto',   // a la Mesa, solo lo que hace
    duelo: conMinimoDeCalidad(it.duelo, it.tier), tiradaStat: it.duelo.tira || 'dmgesp', tiradaExtra: String(it.dano || '').trim()} : null;
  // 🫳💰 El oro de un robo con el cinturón vacío (2026-11-03, dueño: «1d6 por nivel»): 1d6 × el nivel del ladrón. `azar` (pruebas): una función 0–1.
  /* 🫳 El Bolsillo ajeno de un jugador contra un creep con el cinturón vacío (dueño, 2026-12-04): «un consumible esencial común» (las 10 pociones y curas
     de la tienda de inicio) y, con una chance chica, un consumible de Buena Calidad (10 %) o Raro (2 %) del catálogo (no trampas, ni lo archivado o
     solo de botín). → el ítem del catálogo | null. */
  const ROBO_CALIDAD = [['Raro', 2], ['Buena Calidad', 10]];
  // 🫳 La chance chica de un consumible mejor (ROBO_CALIDAD: 10 % de Buena, 2 % de Raro). Desde el 2026-12-04 (dueño: «siempre tiene un 10 % de chances
  // de robar un objeto de buena calidad al azar, consumible, y un 2 % de un consumible raro, independientemente de lo que tenga en el cinturón») vale
  // también con el cinturón del creep lleno: en lugar de lo del cinturón. → el ítem o null.
  const roboSirve = it => it && it.consumible && it.tipoItem === 'consumibles' && !it.trampaDatos && !it.soloBotin && !it.archivo && !it.consumoAMano;
  function roboCalidad(catalogo, azar){
    const r = () => Math.min(0.999999, Math.max(0, (azar || Math.random)()));
    const cat = (Array.isArray(catalogo) ? catalogo : []).filter(roboSirve);
    const p = r() * 100;
    let acum = 0;
    for(const [tier, pct] of ROBO_CALIDAD){
      acum += pct;
      if(p < acum){ const l = cat.filter(it => it.tier === tier); return l.length ? l[Math.floor(r() * l.length)] : null; }
    }
    return null;
  }
  function roboConsumible(catalogo, curas, azar){
    const r = () => Math.min(0.999999, Math.max(0, (azar || Math.random)()));
    const cat = (Array.isArray(catalogo) ? catalogo : []).filter(roboSirve);
    const mejor = roboCalidad(catalogo, azar);
    if(mejor) return mejor;
    const l = (curas || []).map(n => cat.find(it => it.nombre === n && it.tier === 'Común') || cat.find(it => it.nombre === n)).filter(Boolean);
    return l.length ? l[Math.floor(r() * l.length)] : null;
  }
  // `caras` (2026-12-04, dueño): el oro que un personaje le roba a un creep, según qué es: humano 1d12, humanoide 1d6 (× el nivel del ladrón); los demás, nada.
  const ROBO_ORO_CARAS = {humano: 12, humanoide: 6};
  const roboOro = (nivel, azar, caras) => (1 + Math.floor(Math.min(0.999999, Math.max(0, (azar || Math.random)())) * (Math.round(nf(caras)) || 6))) * Math.max(1, Math.round(nf(nivel)) || 1);
  // 💰 El oro que suelta un creep en el botín: su tirada (±20 % de su base) + lo que robó − lo que le robaron (nunca menos de 0).
  const oroConRobos = (oroTirado, sc) => Math.max(0, Math.round(nf(oroTirado) + Math.max(0, nf(sc && sc.oroRobado)) - Math.max(0, nf(sc && sc.oroPerdido))));
  // ⚔ Dos al hilo (dueño, 2026-11-10: «el siguiente dentro del círculo en una dirección o en la otra, como si estuviera girando el ataque. No puede ser
  // cualquiera adyacente si hay alguno interpuesto»; «no es necesario que los dos enemigos estén adyacentes entre sí; con que ambos estén adyacentes del
  // que golpea y no tengan ningún obstáculo entre medio, alcanza. Es como un swing… pega uno, avanza hasta el siguiente, pega dos»): `anillo` = las 6
  // casillas pegadas al atacante en el sentido de las agujas del reloj, cada una null (vacía), {id, rival} (un token) u {obstaculo: true} (un Sólido,
  // una colisión, una pared entre el atacante y esa casilla); `i` = la del primer golpeado; `cortes[k]` (opcional) = una pared corta el giro entre la
  // casilla k y la k + 1. Desde ahí, hacia cada lado, las vacías se saltean y lo primero que aparece decide ese lado: un rival es el candidato; cualquier
  // otro token (un aliado, alguien neutral), un obstáculo o un corte lo tapan. → [{id, sentido}] (0 a 2; si los dos lados llegan al mismo, una sola vez,
  // con sentido 'los dos').
  function dosAlHiloSiguientes(anillo, i, cortes){
    const n = (anillo || []).length, out = [], md = k => ((k % n) + n) % n, corta = k => !!(cortes && cortes[md(k)]);
    if(!n || !(i >= 0 && i < n)) return out;
    [[1, 'horario'], [-1, 'antihorario']].forEach(([paso, sentido]) => {
      for(let k = 1; k < n; k++){
        const desde = i + paso * (k - 1);
        if(corta(paso > 0 ? desde : desde - 1)) break;   // la pared entre la casilla de antes y esta
        const c = anillo[md(i + paso * k)];
        if(!c) continue;
        if(!c.obstaculo && c.rival && c.id != null){
          const ya = out.find(x => x.id === c.id);
          if(ya) ya.sentido = 'los dos'; else out.push({id: c.id, sentido});
        }
        break;
      }
    });
    return out;
  }
  // 🛡 Golpe de escudo (dueño, 2026-11-10, opción 2): 1d10 + el peso del escudo (fijo) + el Dmg. Sin escudo (peso 0), 1d10 + Dmg.
  /* 💥 El daño de colisión con botón (cola de programación 5, dueño 2026-11-11: «claro, es así»): la Constitución de quien choca, una vez por cada
     casillero que le faltó recorrer, como una fórmula de dados para el cuadro del duelo (danoDuelo, js/78). `valor` = su Constitución; `veces` = los
     casilleros. Usa los mismos dados que la tirada del stat (formulaParaValor de comun/tiradas.js), multiplicados; un «1d1» pasa a fijo. */
  function colisionFormula(valor, veces){
    const k = Math.max(1, Math.round(n(veces)) || 1);
    const f = typeof formulaParaValor === 'function' ? formulaParaValor(valor) : null;
    if(!f) return null;
    const counts = {}; let mod = n(f.mod) * k;
    (f.combo || []).forEach(d => { if(d < 2) mod += d * k; else counts[d] = (counts[d] || 0) + k; });
    const dados = Object.keys(counts).map(Number).sort((a, b) => a - b).map(d => `${counts[d]}d${d}`).join('+');
    return (dados || '') + (mod ? `${dados ? '+' : ''}${mod}` : '') || null;
  }
  function golpeEscudoFormula(peso, dmg){
    const p = Math.max(0, Math.round(Number(peso) || 0)), d = Math.max(0, Math.round(Number(dmg) || 0));
    return `1d10${p ? ' + ' + p : ''} + ${d}`;
  }
  // 🕶 Detección del sigilo (2026-11-11): descubre si la Percepción es MAYOR que el Sigilo (empate: sigue escondido). La usa vtt-hexgrid/js/116.
  function sigiloDetecta(percepcion, sigilo){ return n(percepcion) > n(sigilo); }
  /* 🔎 La Percepción siempre incierta (dueño, 2026-11-11: «siempre que se tira Percepción, que no se sepa bien para qué estás tirando… que diga,
     por ejemplo, fulano siente un movimiento extraño o algo le parece inusual… no importa si es el máster o un jugador»). Todo pedido de
     Percepción nombra solo a quien percibe, con una de estas frases: nunca quién está escondido, cuántos, qué hacen (moverse, poner una trampa,
     robar…), dónde ni en qué paso. `semilla` (un texto o un número) elige la frase: la misma semilla, la misma frase en todas las pantallas. */
  const PERCEPCION_FRASES = [
    nom => `${nom} siente un movimiento extraño…`,
    nom => `A ${nom} algo le parece inusual…`,
    nom => `${nom} cree escuchar algo…`,
    nom => `${nom} tiene la sensación de que lo observan…`,
  ];
  const PERCEPCION_TIRA = 'Tirá Percepción.';
  const PERCEPCION_NADA = 'Mmm... Puede que estés flasheando.';
  function percepcionIncierta(nombre, semilla){
    const nom = String(nombre || '').trim() || 'Alguien';
    let h = 0;
    const s = String(semilla === undefined || semilla === null ? nom : semilla);
    for(let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return PERCEPCION_FRASES[h % PERCEPCION_FRASES.length](nom);
  }
  /* 🕶 El aviso al escondido (dueño, 2026-11-11: «el escondido sí ve a la persona y sabe cuál es su rango»): nombra a quien lo puede notar; «Alguien»
     solo si ese también está escondido (o el escondido no lo ve). */
  function sigiloAvisoTitulo(detector, detectorVisible){
    const nom = String(detector || '').trim();
    return (detectorVisible && nom) ? `${nom} podría haberte notado` : 'Alguien podría haberte notado';
  }
  /* 🥷 El daño que no alcanza para delatar (dueño, 2026-11-23: «te hicieron tanto de daño, pero no alcanzó tu nivel de sigilo, por lo cual seguís
     escondido»): ¿le sacó vida sin pasar su Sigilo? (más que su Sigilo lo delata: vtt-hexgrid/js/03 sigiloDelatarPorDano). Y el cartel para quien lo
     maneja: a un jugador, en segunda persona; al GM por un creep, con su nombre. */
  function sigiloAguanta(saco, valor){
    saco = Math.round(Number(saco) || 0);
    return saco > 0 && saco <= Math.round(Number(valor) || 0);
  }
  function sigiloAguantaTxt(saco, valor, o){
    o = o || {};
    const n = Math.round(Number(saco) || 0), v = Math.round(Number(valor) || 0);
    if(o.creep) return `🥷 A ${String(o.nombre || '').trim() || 'tu creep'} le hicieron ${n} de daño, pero no alcanzó su Sigilo (${v}): sigue escondido.`;
    return `🥷 Te hicieron ${n} de daño, pero no alcanzó tu Sigilo (${v}): seguís escondido.`;
  }
  /* 🎮 (dueño, 2026-11-11): ¿el GM tiene el control de este personaje y quien mira es otro (su dueño, otro jugador)? El GM con el control
     lo maneja; su dueño solo mira. `resumen` = el resumen público de la ficha (`control` = el uid de quien tiene el control). */
  function controlAjeno(resumen, uid, soyGM){
    const c = resumen && resumen.control;
    return !!(c && uid && c !== uid && !soyGM);
  }
  /* 🩸 La vida escrita a mano no baja de 0 (P292, 2026-11-24: el recuadro de HP de un creep en GM Tools; P329, 2026-11-30: el de una invocación en la
     ficha suelta, «con el mismo aviso»). `previo` = la vida que tenía; `val` = lo que quedó escrito. → {val, aviso} (aviso '' si no hacía falta). */
  function vidaNoBajaDe0(nombre, previo, val){
    const f = x => Number.isInteger(x) ? x : Math.round(x * 100) / 100;
    previo = Number(previo) || 0; val = Number(val) || 0;
    if(val >= 0) return {val, aviso: ''};
    return {val: 0, aviso: `${String(nombre || '').trim() || 'Sin nombre'}: tenía ${f(previo)} de vida y le restaste ${f(previo - val)}: la vida no baja de 0, queda en 0`};
  }
  const AVISO_CONTROL_TXT = nombre => `🎮 El GM está manejando a ${nombre || 'tu personaje'}: las tiradas le salen a él. Mientras tanto solo podés mirar.`;
  /* 🧩 Excavar a elección, de jugador (dueño, 2026-12-15: «quiero que excavar de los jugadores también se pueda elegir de forma modular»; «excavar
     solo 2 de Job, cada pieza +1»): `excavarPiezas: {golpe, temblor}` en la copia del personaje. Sin la marca (las de antes), van las dos. La copia
     sigue trayendo todo (el pool la pone al día igual); lo que no eligió no se ofrece al usarla y la descripción lo dice adelante. */
  const EXC_PREFIJO = /^🧩 [^\n]*\n/;
  function excavarPiezas(h){ const p = h && h.excavarPiezas; return {golpe: !p || p.golpe !== false, temblor: !p || p.temblor !== false}; }
  // (Las de antes, sin la marca, quedan a 2: como se compraron. Una nueva siempre la trae: la ficha pregunta; el asistente de personaje nuevo, las dos.)
  const excavarPiezasJob = h => h && h.habClaseId === 'miscelaneas-excavar' && h.excavarPiezas && excavarPiezas(h).golpe && excavarPiezas(h).temblor ? 1 : 0;   // (dueño, 2026-12-15: «que venga con uno de los dos incluido, y para comprar el segundo gastás un punto»)
  function excavarPiezasTxt(p){
    return p.golpe && p.temblor ? '' : !p.golpe && !p.temblor ? 'Excavar solo: sin el golpe al salir ni el temblor' : !p.golpe ? 'Con el temblor, sin el golpe al salir' : 'Con el golpe al salir, sin el temblor';
  }
  const excavarSinPrefijo = t => String(t || '').replace(EXC_PREFIJO, '');
  function excavarConPiezas(h){
    if(!h || h.habClaseId !== 'miscelaneas-excavar' || !h.excavarPiezas) return h;
    const t = excavarPiezasTxt(excavarPiezas(h));
    h.detalle = (t ? `🧩 ${t}.\n` : '') + excavarSinPrefijo(h.detalle);
    return h;
  }

  /* ✚ Lo que revive a un ALIADO caído al consumirlo (2026-12-22): el Revive (`revive`: 50 %, 5 casillas) y el Ankh de Reencarnación («funcionaría como
     si fuera un revive»: 25 %, más lo que sume el equipo de quien lo usa, `mas`). → {pct, rango, forma: la animación} o null. */
  function reviveDe(it, mas){
    if(!it) return null;
    if(it.nombre === 'Ankh de Reencarnación') return {pct: Math.min(100, 25 + Math.max(0, Number(mas) || 0)), rango: 5, forma: 'ankh'};
    if(!it.revive) return null;
    return {pct: Math.max(1, Math.min(100, Number(it.revive.pct) || 50)), rango: Number(it.revive.rango) || 5, forma: 'revive'};
  }
  return {soltarEspera, soltarPago, soltarConAliado, estadoZafable, soltarTira, JEFE_CARGAS, jefeMax, jefeProtege, jefeQuedan, jefeLlenar, jefeRomper, jefeGastar, jefeVuelve, golpePego, golpesQuedan, faltaNo2, reviveDe, sangrePorMana, excavarPiezas, excavarPiezasJob, excavarPiezasTxt, excavarSinPrefijo, excavarConPiezas, debilTipoArma, multElemDe, NIVELES_ELEM, estadoElemental, elementosDeNombre, sequiaTxt, transformado, equipoFueraPorForma, vidaNoBajaDe0, CONSUMO_A_MANO, CONSUMO_A_MANO_NO_SUBE, noVaAlCatalogo, consumoAMano, consumoAManoQueHace, consumoAManoDetalle, consumoAManoMesa, consumoTiradaValida, consumoTirada, consumoTiradaTxt, PRISA_INI, INI_FIJO, PRISA_DETALLE, esPrisa, esPrisaVieja, modsPasiva, pasivasAlDia, iniFijoDe, conIniFijo, iniFijoDeResumen, rivalesPegados, trincheraBono, trincheraTxt, trincheraDelGolpe, trincheraEnPartes, trincheraCorto, familiaDeArma, MAESTRIA_STATS, MAESTRIA_NOMBRE, MAESTRIA_STAT_IDS, statFamilia, extraFamilia, maestriaTxt, esBallesta, quedaAlVolver, alVolver, volverLimpio, caerLimpio, cuentaParaVida, vidaPorEstados, vidaTrasMax, vidaEstadosOlvidar, caerSiCayo, caidaTomar, caerInvLimpio, caidasInvocaciones, caidaAviso, caidaTxt, estaCaido, fueraDeCombate, vueltaTomar, vueltaTxt, vueltaAviso, vueltaIcono, vueltaNombres, hastaTxt, hastaPub, stacksAMano, stacksAManoPub, ataquesACeroPj, ataquesACeroInv, ataquesACeroCreep, volverOpciones, volverTxt, volverIcono, volverPendienteTxt, aliadosPegados, enjambreBono, enjambreTxt, controlAjeno, AVISO_CONTROL_TXT, sigiloAvisoTitulo, sigiloAguanta, sigiloAguantaTxt, percepcionIncierta, PERCEPCION_FRASES, PERCEPCION_TIRA, PERCEPCION_NADA, sigiloPasoSiguiente, sigiloDetecta, saqueRapidoAviso, saqueRapidoToast, trabaNarrativo, colisionFormula, disparoClavadoTxt, golpeEscudoFormula, dosAlHiloSiguientes, quitarEscudosGastados, esSoloEscudo, ESCUDOS_ELEMENTALES, ESCUDO_ELEMENTAL, escudoElementalDuelo, escudoElementalVariantes, escudoElementalDe, estadoAplicaAlArma, esLaMismaArma, estadosDeArmaFuera, quitarEstadosDeArmaFuera, armaFueraTxt, armasDeManoRef, apagarArmasFuera, baseNombreEstado, armaElementalDe, nombreArmaElemental, armaElementalDelGolpe, cargasElementalesDelArma, roboOro, ROBO_ORO_CARAS, ROBO_CALIDAD, roboCalidad, roboConsumible, oroConRobos, esSanguijuela, sanguijuelaDe, curaRobada, repartoCuraRobada, curaRobadaTxt, curaRobadaFuentes, curaRobadaInicioTxt, sanguijuelaRoboTxt, curaPerdidaTxt, permiteDefNegativa, pisoDefensa, ESTADOS_MAGICOS, esEstadoMagico, GRITO_ESPELUZNANTE, migrarGritoEspeluznante, JEFE_INMUNE, JEFE_UN_TURNO, ADRENALINA_CREEP, PILA_PILA, migrarAdrenalina, AZAR_ELEGIR, varianteAlAzar, elegirVarianteAzar, migrarArmaElementalAzar, sinNo2Negativo, LUZ_SANADORA_CREEP, NUBE_TOXICA_CREEP, migrarLuzSanadora, VENENO_POR_DANO, ARMAS_ELEMENTALES, ARMA_ELEMENTAL, armaElementalDuelo, armaElementalVariantes, ARMA_DADO_BASE, armaDadoNorm, armaDadoDe, esArmaElementalHab, conArmaDado, conDadoTxt, migrarArmasElementales, ponerAlDiaItemsFabrica, anotarPagoDuelo, pagoDeDuelo, sirveParaEmerger, armaParaEmerger, parryApagado, sinParryDelAtaque, nombresContraDisparo, ESQUIVAR_TXT, PONER_ESCUDO_TXT, esRompeArmadura,GONDOLA_CATEGORIAS, categoriaGondola, utilPrimero, PACTO_VIDA_PCT, pactoVida, PACTO_AVISO, PACTO_A_MANO, pactoRenovadoTxt, pactoQuitadoTxt, pactoQuitadoAviso, RELICARIO_TOPE, VIDA_EXTRA_TOPE, topeVidaExtra, vidaExtraComunTotal, vidaExtraEntra, vidaExtraTopeTxt, sumarVidaExtraTope, vidaExtraAMano, vidaExtraAManoTxt, recortarVidaExtra, recortarVidaExtraTxt, tomarRecortesVE, PASAR_TOPE_PREGUNTA, pasarTopeTxt, vidaExtraTotal, excedenteConTope, estadoVidaExtra, vidaExtraFuentesDe, vidaExtraConFuente, vidaExtraOrigenTxt, VIDA_EXTRA_CORTO, relicarioEnEquipo, esVidaExtraComun, juntarVidaExtra, sumarVidaExtra, desesperadoBonos, desesperadoTxt, identidadElemento, planta, PLANTA_ESTADO, debilA, sacaditoCubre, sacaditoGastar, sacaditoDevolver, CRIATURAS_OSCURAS, sinCura, SIN_CURA_TXT, perforaDeEstados, conEstadoMalo, OJO_CARANCHO_TXT, presaValor, sinPresasDebiles, comoCeguera, CEGUERA_VISION, ciego, aDistancia, ciegoContraDistancia, CIEGO_DISTANCIA, habDeConsumible, efectoActivo, fenixActivo, revivirFenix, mareado, etereo, sequia, SOLO_BONO, soloBonoTxt, conFijo, gastarPasoFantasma, bezoar, conGauchito, GAUCHITO_STATS, talismanesDanoEsp, GRUPOS_CC, grupoCC, esMental, esControl, resisteCC, resisteCCEtq, columnasStats, piezasParaParry, sumaEspecialDe, sumaEspecialTxt, contraDeEjecucion, esHonda, alcanceHonda, alcanceArmaRango, HONDA_RANGO, HONDA_COBRO, cobroDe, porDanoNorm, stacksPorDano, porDanoTxt, CARGAS, cargable, conCarga, tormenta, danoTormenta, danoTormentaMover, golpeDirecto, cobroTormenta, tormentaTxt, avisarTormenta, aplicarTormenta, acelerado, gastarAcelerado, devolverAcelerado, extenuado, conExtenuado, stacksCargaActiva, RASGOS_ARCO, LARGO_ALCANCE_MAX, TENSAR_NO2, largoAlcance, alcanceMaximo, afinidadEfectos, arcoRasgosTxt, lecturaTope, APUNTANDO, apuntandoX, caidaDano, recargaCosto, PUNTA_DIAMANTE_DEF, PUNTA_DIAMANTE_PERFORA, REMACHADORA_MAX, absorberPct, explosivos, vencidosExplosivos, gastarCarga, cargaDeDuelo, cargaCritico, cargaTxt, estadoVisible, expuesto, sinReaccionesNo2, EXPUESTO_TXT, perforaPasa, perforaContraEsp, perforaEspPartes, cargadaGratis, esVarita, municionDe, esVirote, sirveLaMunicion, recargaDe, recargaTxt, RECARGA_NOMBRE, arcoLibresTxt, GRUPOS_CURA, grupoCuraDe, curaDeItem, curarEstados, textoCura, costoAtaqueLineas, diametro, casillasArea, areaTxt, diametroOpciones, especialesConModos, get CAOS_ESTADOS(){ return caosListas(); }, caosResultado, caosEstado, levantable, esDesarmado, COSTO_LEVANTAR_ARMA, curaTirada, ES_FORMULA_CURA, emergenciaCruza, pocionEmergencia, resElementalesHtml, curaQueEntra, transferirSpCantidad, CAIDO_TXT, resucitarAManoTxt, vencerAlEmpezar, estadoTitilando, titila, pdgExtraArma, PARRY_FAMILIA, parryExtraArma, parryStatDe, piezaDeDefensa, ahorroEspecial, aManoEspecial, ELEMENTOS, elementoDe, esMagicoTipo, frenaArmaduraMagica, ROLES, PESOS_ROL, ROL_DE_CLASE, repartirAtributos, mitadesDeTirada, aplicarMitades, estadosQueParten, tirarStat, afortunado, estadosQueAfectan, unaTiradaDe, gastarUnaTirada, unaEvasionDe, gastarUnaEvasion, arteriaAtaque, STATS_DEL_ARMA, STATS_DE_LA_PIEZA, piezaEnMano, fuentesParaStat, armaEnMano, sumarArmaEnMano, sobraEnManos, TIPO_SIN_ARMA, sinArmaEnMano, armaPrincipal, armasDeMano, ataquesConArmaCreep, equipoSinArma, esArmaDeMano, ponerArma, defDeItem, critDeItem, defDeEquipo, critDeEquipo, pasarEquipoVivo, equipoPuesto, puestoSinArma, equipoGuardado, vaEnLaMano, manosLibres, manosQueOcupa, itemComoDePersonaje, gruposDeEquipo, ponerPieza, guardarPieza, sacarPieza, COSTO_SACAR_PIEZA, ataqueConSuArma, armaParaArreglos, pasarTurnoEstados, empezarTurnoEstados, terminarTurnoEstados, dispararEstados, contarEstados, dispararAlAplicar, estadosEnMantenimiento, fijarMarcaTurno, reporteTurno, nitrosMax, costoPrimerAtaque, ATAQUE_ESPECIAL, statAtaqueEspecial, EVA_ESPECIAL, statEvaEspecial, evaExtraDuelo, fantasmaEvaHab, retiradaPct, retiradaDado, retiradaTexto, chancePct, chanceDado, chanceTexto, chanceSale, chanceEtiqueta, ESTADOS_TRABA, esTraba, categoriaConsumible, ranurasCinturon, entranEnCinturon, preguntaSentado, preguntaSilencio, soltarNorm, REMATE_ESCALONES, remateDados, ATRAPA_VISUALES, atrapaDeNombre, atrapaDe, atrapaPub, estadoSoltable, textoSoltarse, tiradaSoltarse, hundirSiFalla, menuTipoAtaqueHtml, resCritPorVida, repararArmRotaEstados, ignoraResistCritArma, esEfectoIgnora, RASGOS_ARMA, rasgosDeItem, IDEAL_DONDE, franjaIdeal, bonoIdeal, idealTxt, TIRO_ALTO_MIN, TIRO_ALTO_PDG, tieneTiroAlto, esArco, contraDisparo, sirveParaParry, sirveParaContra, contraArmaDe, ataqueCuerpoACuerpo, motivoSinContra, dmgDelArma, dmgDelArmaTxt, naturalADistancia, ARCO_LIBRES, arcoLibres, ahorroArco, arcoMuyCerca, tieneMinima, HONDA_LIBRES, sirveDeOportunidad, armaDeCombatiente, ataqueDeArma, costoConAhorro, costoEspecial, costoAtaque, ataquesPosibles, costoParry, SOBREPESO_RECARGO, recargoSobrepeso, costoParrySobrepeso, costoParryTxt, sobrepesoCuentaTxt, sobrepesoCartel, sobrepesoAviso, conSobrepesoIni, recargarNo2, avisarDeudaNo2, defensaSinNo2, YA_NEGATIVO_TXT, permitirNo2Negativo, permisoNo2, cerrarPermisoNo2, reglaNo2, reglaNo2Texto, REGLA_NO2_SI, REGLA_NO2_NO, errorNo2, errorReglaNo2, alertaReglaNo2, DETECTAR_MIN_TIER, detectarMinDe, conMinimoDeCalidad, stuneado, costoLevantarse, armaParaDefensa, SIN_ARMA_DEFENSA, BLOQUEO_SOLO_TRAS_PARRY, parryGratis, bloqueoFirme, esEscudo, orbeSalvaje,
    DUR_POR_PESO, DUR_MIN, DUR_VERSION, esDurable, durPorPeso, durExtra, durBase, durMax, durMaxViejo, migrarDurItem, marcarDur, durTexto,
    escudoParsear, acumularVeneno, acumularSangrado, agregarEstado, ajustarPreset, efectoPermanente, inmunidad, cartelInmune, avisoInmune, sincronizarEstadosDePasivas, sangraPorSp,
    marcadoEn, resElementalTxt, resElementalNombre, resElementalCuenta, verResDe, resSinNumero, modoHab, tipoEjecucion, sustituirX, esCostoAtaque, costoNitrosHab, bloqueoHab, alcanceHab, efectoDeEjecucion, habEjecucion, sobreSiSinTiradas, ejecucionNoDisponible,
    formulaDanoHab, zonaDeHab, trampaDeHab, ataqueConArreglos, esFlash, FLASH_CSS, flashPara, cdFlash, costoFlash,
    porTiradaNorm, efectoPorTirada, porTiradaFilaTxt, porTiradaTxt, DEVUELVE_FRACCION, devuelveDano, montoDevuelto, fraccionDevuelta, devuelveElGolpe, esGiro, GIROS,
    VAQUITA_NOMBRE, esVaquita, vaquitaEspanta, rayoSaltaA, vidaConExtra, vidaCambioTxt, danoAVida, vidaExtraDe};
})();
