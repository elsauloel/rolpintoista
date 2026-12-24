/* 🐺 La Transformación del Summoner (dueño, 2026-12-07). La forma se arma UNA vez en la ficha y queda guardada (`S.meta.transformacion`: viaja en la parte «general», editable):
   su arma natural (el tipo primero, después los puntos) y 11 puntos (eran 10) de armamento natural para repartir (docs/lista-de-diseno.md, «⚖ Armamento
   natural por puntos»: costos de prueba, «probemos así como sugerís»): el arma arranca en peso 1 sin pagar nada (no hay peso 0; dueño, 2026-12-08: «recién se invierte en peso a partir del segundo punto») y cada +1
   de peso cuesta 2 puntos (eran 3; dueño, 2026-12-08); +1 Defensa, +1 Defensa especial
   y +1 de Res. a crítico de un tipo, 1 punto cada uno. (La Resistencia especial ya no se compra con puntos, dueño 2026-12-08: «se la va a dar la
   Constitución como cualquier otra»; `normForma` deja `resEsp` en 0, también en las formas guardadas antes.)
   Transformado (el estado «Transformado», con `transformado: true`): F, C, D y A en 9 (conserva su Especial; la vida la comparte: su máximo es el
   que da la C 9 y, como con cualquier estado que la sube, la vida sigue al máximo); pelea con lo natural (Combatiente.equipoFueraPorForma: sus
   armas y armaduras no cuentan; lo demás del equipo sí); no puede usar sus otras habilidades (se avisa y se puede seguir: la mesa decide), pero
   sigue comandando a sus invocaciones. Dura hasta que la corta (la misma habilidad, sin costo) o cae (al caer se van los estados: el arma natural
   se va con él, alDia).
   Tanda 2 (dueño, 2026-12-07: «la pasiva es cualquiera; también se puede armar a mano. La habilidad se elige de cualquier clase y cuesta lo mismo.
   Se eligen una sola vez… tiene que permitir elegir más»): la forma guarda `pasivas` y `habilidades` (listas: en principio una de cada una, se puede
   sumar más). Al transformarse se copian a la ficha con `deForma: true` y `job: false` (no gastan Job; la habilidad cuesta su SP y No2 de siempre y no
   avisa «estás transformado»); al volver o caer, se van. */
const Transformacion = (() => {
  const PUNTOS = 11;   // (10 + 1 por los bonos del arma, dueño 2026-12-08)
  /* ⚔ Bonos del arma natural (dueño, 2026-12-08, P455: «la posibilidad de agregarle un bono por un punto»; «hasta 2 puntos en bonos de arma. Y que
     se puedan acumular… si querés invertir 2 puntos para que tengan 66 %, también se puede»; «un bono que quiero sumar al tipo 4 es perfora armadura»).
     1 punto cada uno, BONO_MAX como mucho entre todos; cada punto suma lo mismo otra vez (25 % → 50 %, +1 → +2). Por tipo de dado (la casa de cada
     familia, docs/rework-armas.md) más los generales (`tipos: null`). Vara: un arma común del catálogo; los números van siempre, los controles y lo
     que se acumula, con chance. */
  const BONO_MAX = 2;
  const efChance = (nombre, caras, extra, txt) => n => ({nombre, caras, exitos: Math.min(caras, n), dado: '', ...extra,
    detalle: `${Math.round(100 * Math.min(caras, n) / caras)} % de ${txt}.`});
  const BONOS_ARMA = [
    {id: 'lisiado', tipos: [4], nombre: 'Lisiado', cada: '25 %', ef: efChance('Lisiado', 4, {}, 'dejar Lisiado')},
    {id: 'critpot', tipos: [4], nombre: 'Crítico potente', cada: '+2', mod: n => ({stat: 'critpot', val: 2 * n})},
    {id: 'veneno', tipos: [4], nombre: 'Veneno', cada: '1 stack, siempre', ef: n => ({nombre: 'Envenenar', caras: 1, exitos: 1, dado: '', stacks: n, detalle: `Deja Veneno (${n} stack${n > 1 ? 's' : ''}) en cada golpe.`})},
    {id: 'pdgopor', tipos: [4], nombre: 'PdG de oportunidad', cada: '+1', mod: n => ({stat: 'pdgopor', val: n})},
    {id: 'perfora', tipos: [4], nombre: 'Perfora armadura', cada: '+1', perfora: n => n},
    // 🦇 Herida sombría (dueño, 2026-12-08, el Mordisco del Murciélago): si el golpe hace daño, el golpeado no se cura con nada por 2 turnos. Un punto
    // alcanza (no se acumula: `max: 1`).
    {id: 'herida', tipos: [4], nombre: 'Herida sombría', cada: 'siempre, 2 turnos', max: 1, ef: () => ({nombre: 'Herida sombría', caras: 1, exitos: 1, dado: '', turnos: 2,
      requiereDano: true, detalle: 'Si hace daño, deja Herida sombría 2 turnos: no se cura con nada.'})},
    {id: 'sangrado', tipos: [6], nombre: 'Sangrado (3 turnos)', cada: '25 %', ef: efChance('Sangrado', 4, {turnos: 3}, 'dejar Sangrado 3 turnos')},
    {id: 'crit', tipos: [6], nombre: 'Crítico frecuente', cada: '+1', mod: n => ({stat: 'crit', val: n})},
    {id: 'parry', tipos: [6], nombre: 'Parry', cada: '+1', mod: n => ({stat: 'parry', val: n})},
    {id: 'ini', tipos: [6], nombre: 'Iniciativa', cada: '+1', mod: n => ({stat: 'ini', val: n})},
    {id: 'rompe', tipos: [8], nombre: 'Rompe armadura', cada: '33 %', ef: efChance('Rompe armadura', 3, {}, 'dejar 1 stack de Armadura rota')},
    {id: 'bloqueo', tipos: [8, 10], nombre: 'Bloqueo', cada: '+1', mod: n => ({stat: 'bloqueo', val: n})},
    {id: 'derribar', tipos: [8, 10], nombre: 'Derribar', cada: '25 %', ef: efChance('Derribar', 4, {}, 'derribar al golpeado')},
    {id: 'demora', tipos: [10], nombre: 'Demora', cada: '33 %', ef: efChance('Demora', 3, {}, 'bajar al golpeado 1 lugar en el orden de turnos')},
    {id: 'pajaritos', tipos: [10], nombre: 'Pajaritos', cada: '25 %', ef: efChance('Pajaritos', 4, {}, 'dejarlo viendo pajaritos')},
    {id: 'dano', tipos: null, nombre: 'Daño', cada: '+1', fijo: n => n},
    {id: 'pdg', tipos: null, nombre: 'PdG', cada: '+1', mod: n => ({stat: 'pdg', val: n})}];
  /* Todos los bonos sirven para cualquier arma (dueño, 2026-12-14: «me parece bien»): primero los de la familia de su Tipo de dado (marcados),
     después los generales y al final los de las otras familias. El orden también decide cuáles entran si se pasan del tope. */
  const deLaFamilia = (b, t) => !!(b.tipos && b.tipos.includes(Number(t)));
  const bonosDeTipo = t => [...BONOS_ARMA.filter(b => deLaFamilia(b, t)), ...BONOS_ARMA.filter(b => !b.tipos), ...BONOS_ARMA.filter(b => b.tipos && !deLaFamilia(b, t))];
  function normBonos(b, tipo){
    const ok = bonosDeTipo(tipo), out = {}; let total = 0;
    ok.forEach(x => { const v = Math.min(BONO_MAX - total, x.max || BONO_MAX, n(b && b[x.id])); if(v > 0){ out[x.id] = v; total += v; } });
    return out;
  }
  /* 🏹 El arma natural a distancia (dueño, 2026-12-08: «que el aguijón lanzado sea lo mismo que un arco básico común… no debería costar punto de
     arma natural… el rango debería ser el mismo rango de cualquier arma»; y después: «usamos la regla del arco para definir los números, pero no es
     lo mismo que un arco… no necesita un carcaj»): gratis; los números del arco común (suma la mitad del Dmg: Combatiente.naturalADistancia;
     Rango +3, el de los arcos comunes del catálogo), pero no es un arco: no pide flechas ni carcaj. */
  const RANGO_ARCO = 3;
  const armaDistancia = f => f.distancia ? {armaDeRango: true} : {};
  /* 🐝 Rasgos de la criatura (dueño, 2026-12-08: «a la avispa además le vamos a poner como característica que vuela y es débil al fuego, como todos
     los insectos. No todos los insectos vuelan, pero sí son todos débiles al fuego»): gratis, cada uno con su sí/no. Vuela → la pasiva Vuela (que
     mantiene puesto el estado Vuela: Combatiente.sincronizarEstadosDePasivas); débil al fuego → el estado «Débil al fuego» (`debilElem`: el fuego
     le hace el doble, como la Nube de mosquitos). */
  const PASIVA_VUELA = {id: 'forma-vuela', poolId: 'vuela', nombre: 'Vuela', estado: 'Vuela', mods: [], compras: 1, natural: true,
    detalle: 'Vuela bajo: nunca toca el piso y pasa por encima de los tokens. No le entran Sentado ni Rengo; −1 a la Evasión contra disparos. ⚙ Automatizado.'};
  const ESTADO_DEBIL_FUEGO = {nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
    detalle: 'Es un insecto: el fuego le hace el doble de daño. ⚙ Automatizado.'};
  const rasgosTxt = f => [f.vuela ? 'vuela' : '', f.debilFuego ? 'débil al fuego' : ''].filter(Boolean).join(', ');
  const bonosUsados = f => Object.values((f && f.bonos) || {}).reduce((a, v) => a + n(v), 0);
  /* Lo que los bonos le ponen al arma: {mods, efectosGolpe, danoFijo, perfora} (la forma ya normalizada). */
  function armaBonos(f){
    const out = {mods: f.distancia ? [{stat: 'rng', val: RANGO_ARCO}] : [], efectosGolpe: [], danoFijo: 0, perfora: 0};
    BONOS_ARMA.forEach(x => { const v = n(f.bonos && f.bonos[x.id]); if(!v) return;
      if(x.mod) out.mods.push(x.mod(v)); if(x.ef) out.efectosGolpe.push(x.ef(v)); if(x.fijo) out.danoFijo += x.fijo(v); if(x.perfora) out.perfora += x.perfora(v); });
    return out;
  }
  const bonosTxt = f => BONOS_ARMA.filter(x => n(f.bonos && f.bonos[x.id])).map(x => { const v = f.bonos[x.id];
    return x.ef ? (x.id === 'veneno' ? `Veneno ${v} stack${v > 1 ? 's' : ''}` : x.id === 'herida' ? 'Herida sombría 2 turnos' : `${x.nombre} ${x.ef(v).detalle.match(/^\d+ %/)[0]}`)
      : `${x.nombre} +${x.mod ? x.mod(v).val : v}`; }).join(', ');
  const COSTO = {peso: 2, def: 1, defEsp: 1, resEsp: 1, crit: 1};
  const ATRIB = 9;
  const TIPOS = [4, 6, 8, 10];   // sin d12 (dueño, 2026-12-08: «vamos a ir con armas de 4 a 10»)
  const CRIT_TXT = ['Tipo 4', 'Tipo 6', 'Tipo 8', 'Tipo 10'];   // sin la Res. a crítico Tipo 12 (dueño, 2026-12-08: «hasta ahora no la usamos»; crit[4] queda en 0)
  const ARMA_ID = 'forma-arma';
  const n = v => { const x = Math.round(Number(v)); return Number.isFinite(x) && x > 0 ? x : 0; };
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  const copias = l => (Array.isArray(l) ? l : []).filter(x => x && typeof x === 'object' && String(x.nombre || '').trim()).slice(0, 6).map(x => JSON.parse(JSON.stringify(x)));
  function normForma(f){
    f = f && typeof f === 'object' ? f : {};
    const crit = (Array.isArray(f.crit) ? f.crit : []).slice(0, 5).map(n);
    while(crit.length < 5) crit.push(0);
    crit[4] = 0;
    return {nombre: String(f.nombre || '').slice(0, 40), armaNombre: String(f.armaNombre || 'Garras').slice(0, 40),
      tipoDado: TIPOS.includes(Number(f.tipoDado)) ? Number(f.tipoDado) : 8, peso: Math.max(1, n(f.peso)), def: n(f.def), defEsp: n(f.defEsp), resEsp: 0, crit,
      pasivas: copias(f.pasivas), habilidades: copias(f.habilidades), atrib: normAtrib(f.atrib), atribForma: normAtrib(f.atribForma, ATRIB),
      bonos: normBonos(f.bonos, TIPOS.includes(Number(f.tipoDado)) ? Number(f.tipoDado) : 8), distancia: !!f.distancia,
      vuela: !!f.vuela, debilFuego: !!f.debilFuego, sinArma: !!f.sinArma,
      ...(f.sinArma ? {peso: 1, bonos: {}, distancia: false} : {})};   // 🚫 sin arma (el Fuego fatuo, 2026-12-08): ni peso, ni bonos, ni distancia
  }
  /* 🎚 Los atributos de la invocación, repartidos (dueño, 2026-12-08: «el promedio, con la excepción del especial, es 7, pero se pueden
     redistribuir… lo de 7 por stat es un parámetro de cantidad de puntos»): F, C, D y A suman ATRIB_CREEP × 4 (28); cada uno, 1 como mínimo. Sin
     repartir (o una invocación guardada antes), 7 cada uno. La Transformación también reparte (dueño, 2026-12-14: «los 9 en cada uno de los otros stats
     se puedan distribuir entre sí»): los suyos van aparte, en `atribForma` (9 cada uno, 36 entre los cuatro; 40 en el nivel 2). */
  const ATRIB_CREEP = 7, ATRIB_IDS = ['fue', 'con', 'des', 'agl'], ATRIB_TXT = {fue: 'Fuerza', con: 'Constitución', des: 'Destreza', agl: 'Agilidad'};
  const ATRIB_TOTAL = ATRIB_CREEP * ATRIB_IDS.length;
  function normAtrib(a, base){
    a = a && typeof a === 'object' ? a : {};
    return Object.fromEntries(ATRIB_IDS.map(k => { const v = Math.round(Number(a[k])); return [k, Number.isFinite(v) && v >= 1 ? v : (base || ATRIB_CREEP)]; }));
  }
  const atribUsados = (f, clave) => ATRIB_IDS.reduce((s, k) => s + normAtrib(f && f[clave || 'atrib'], clave === 'atribForma' ? ATRIB : ATRIB_CREEP)[k], 0);
  /* 🎚 El tope de cada atributo de la Invocación (dueño, 2026-12-22: «que las invocaciones no puedan tener ningún stat más alto que el Especial del
     summoner»): solo donde se reparten puntos (esta ventanita y los puntos de más del Creep al azar de nivel 2), y solo los puntos: un bono o un estado
     de la invocación sí lo puede pasar. Las criaturas de stats fijos no tienen tope. Con un Especial tan bajo que no entran todos los puntos (menos
     de 7), se reparten los que entran. Transformación: sin tope. → el Especial de quien invoca (con su equipo), o Infinity si no se sabe. */
  function topeAtrib(S){
    let v = NaN;
    // Un estado malo que te baja el Especial un rato no cuenta (dueño, 2026-12-24: «por algún debuff… ahí no importa, ahí no pasa nada»).
    const sinMalos = S && Array.isArray(S.efectos) ? {...S, efectos: S.efectos.filter(e => !(e && e.polaridad === 'debuff'))} : S;
    try{ v = Math.floor(Number(FichaCalculo.calcular(sinMalos).final.esp)); }catch(e){}
    return Number.isFinite(v) ? Math.max(1, v) : Infinity;
  }
  const atribQueEntran = (total, tope) => Math.min(total, tope * ATRIB_IDS.length);
  const pasadosDe = (at, tope) => ATRIB_IDS.filter(k => n(at && at[k]) > tope);
  const pasadosTxt = (at, tope) => { const l = pasadosDe(at, tope); return l.length ? `${l.map(k => `${ATRIB_TXT[k]} ${at[k]}`).join(', ')} pasa${l.length > 1 ? 'n' : ''} el tope: ${tope}, tu Especial` : ''; };
  /* 🎚 Una de la bolsa con algún atributo más alto que tu Especial (dueño, 2026-12-24: «al jugador le aparece una notificación explicando, y decide cómo
     distribuir los puntos excedentes»): el cartel y, con «Repartir», la misma con lo que se pasaba ya bajado (los puntos quedan sueltos en la ventanita).
     → la forma, o null si canceló. */
  async function avisarTope(S, base, elegir){
    const tope = topeAtrib(S), at = normAtrib(base && base.atrib), l = pasadosDe(at, tope);
    if(!base || !base.atrib || !l.length) return base;
    const sobran = l.reduce((a, k) => a + at[k] - tope, 0), lista = l.map(k => `${ATRIB_TXT[k]} ${at[k]}`).join(' y ');
    const op = await elegir(`Tu Especial es ${tope} y ${base.nombre || 'esta criatura'} tiene ${lista}. Ningún atributo puede pasar tu Especial, así que ${sobran === 1 ? 'te sobra 1 punto. Elegí a dónde va.' : `te sobran ${sobran} puntos. Elegí a dónde van.`}`,
      {titulo: base.nombre || 'Tu invocación', icono: '🎚', no: 'Cancelar', opciones: [{valor: 'si', texto: '🎚 Repartir', detalle: `${l.map(k => ATRIB_TXT[k]).join(' y ')} ${l.length > 1 ? 'quedan' : 'queda'} en ${tope}`}]});
    return op === 'si' ? {...base, atrib: Object.fromEntries(ATRIB_IDS.map(k => [k, Math.min(at[k], tope)]))} : null;
  }
  const puntosDe = f => { f = normForma(f); return (f.peso - 1) * COSTO.peso + f.def * COSTO.def + f.defEsp * COSTO.defEsp + f.resEsp * COSTO.resEsp + f.crit.reduce((a, v) => a + v, 0) * COSTO.crit + bonosUsados(f); };
  /* 🐾 La misma ventanita sirve para el creep de Invocar Creep (dueño, 2026-12-08): `o.cual` = 'forma' (la Transformación, 11 puntos) o 'creep'
     (7 puntos, guardado en `S.meta.creepInvocado`). */
  const CUAL = {
    forma: {clave: 'transformacion', puntos: PUNTOS, atrib: true, atribClave: 'atribForma', atribTotal: ATRIB * ATRIB_IDS.length, vidaPor: 10, icono: '🐺', titulo: 'Tu forma transformada', nombreEtq: 'Nombre de la forma', ph: 'Ej.: Lobo de las sombras',
      armaEtq: 'Tu arma natural', de: 'de la forma', pasSub: 'cualquiera; mientras estés transformado', si: 'Guardar la forma',
      nota: (p, at) => `Transformado repartís ${at} puntos entre Fuerza, Constitución, Destreza y Agilidad (${at / 4} cada uno, si no los movés) y conservás tu Especial; tu vida máxima pasa a ser la que da esa Constitución. Peleás con tu arma y tu armadura naturales (lo de tu equipo que no es arma ni armadura sigue valiendo). Primero elegí el tipo de arma; después repartí ${p} puntos.`},
    creep: {clave: 'creepInvocado', puntos: 7, atribClave: 'atrib', atribTotal: ATRIB_TOTAL, vidaPor: 5, icono: '🐾', titulo: 'Tu invocación', nombreEtq: 'Nombre de la invocación', ph: 'Ej.: Sapo guardián',
      armaEtq: 'Su arma natural', de: 'de la invocación', pasSub: 'cualquiera', si: 'Guardar la invocación',
      atrib: true, nota: (p, at) => `Tu invocación reparte ${at || ATRIB_TOTAL} puntos entre Fuerza, Constitución, Destreza y Agilidad (${(at || ATRIB_TOTAL) / 4} cada uno, si no los movés) y usa tu Especial. Pelea con su arma y su armadura naturales. Primero elegí el tipo de arma; después repartí ${p} puntos. Si no tiene arma, lleva dos habilidades en vez de una.`}};
  const cualDe = o => CUAL[(o && o.cual) || 'forma'] || CUAL.forma;
  const guardada = (S, c) => S && S.meta && S.meta[(c || CUAL.forma).clave];
  const guardar = (S, f, c) => { S.meta = S.meta && typeof S.meta === 'object' ? S.meta : {}; S.meta[(c || CUAL.forma).clave] = f; return f; };
  const forma = S => guardada(S) ? normForma(guardada(S)) : null;
  const activo = S => typeof Combatiente !== 'undefined' && Combatiente.transformado ? Combatiente.transformado(S) : false;
  const dadosArma = f => Math.max(1, f.peso);
  function resumen(f){
    f = normForma(f);
    const crit = f.crit.map((v, i) => v ? `${CRIT_TXT[i]} ${v}` : '').filter(Boolean).join(', ');
    const repartidos = ATRIB_IDS.some(k => f.atrib[k] !== ATRIB_CREEP) ? `F ${f.atrib.fue} · C ${f.atrib.con} · D ${f.atrib.des} · A ${f.atrib.agl}` : '';
    const repF = ATRIB_IDS.some(k => f.atribForma[k] !== ATRIB) ? `F ${f.atribForma.fue} · C ${f.atribForma.con} · D ${f.atribForma.des} · A ${f.atribForma.agl}` : '';
    return [repartidos || repF, f.sinArma ? 'Sin arma' : `${f.armaNombre}: ${dadosArma(f)}d${f.tipoDado} (peso ${f.peso}${f.distancia ? `, a distancia, Rango +${RANGO_ARCO}` : ''})`, f.def ? `Defensa +${f.def}` : '', f.defEsp ? `Def. especial +${f.defEsp}` : '',
      f.resEsp ? `Res. especial +${f.resEsp}` : '', crit ? `Res. a crítico: ${crit}` : '', bonosTxt(f) ? `Bonos del arma: ${bonosTxt(f)}` : '',
      rasgosTxt(f) ? `Rasgos: ${rasgosTxt(f)}` : '', f.pasivas.length ? `Pasiva: ${f.pasivas.map(x => x.nombre).join(', ')}` : '', f.habilidades.length ? `Habilidad: ${f.habilidades.map(x => x.nombre).join(', ')}` : ''].filter(Boolean).join(' · ');
  }

  /* 🧬 La pasiva de la forma: del catálogo (comun/pasivas.js, que el mapa no trae: se carga la primera vez, y lo subido a la Biblioteca) o a mano. */
  const PASIVAS_SRC = '../comun/pasivas.js?v=chispa1223b';
  let pasivasCargando = null;
  function cargarPasivas(){
    if(typeof PASIVAS_BASE !== 'undefined') return Promise.resolve();
    return pasivasCargando || (pasivasCargando = new Promise(ok => { const sc = document.createElement('script'); sc.src = PASIVAS_SRC; sc.onload = ok; sc.onerror = () => { pasivasCargando = null; ok(); }; document.head.appendChild(sc); }));
  }
  const pasivaLimpia = d => ({nombre: String(d.nombre || 'Pasiva').slice(0, 60), detalle: String(d.detalle || ''), ...(d.reglas ? {reglas: String(d.reglas)} : {}),
    mods: (d.mods || []).filter(m => m && m.stat).map(m => ({stat: m.stat, val: Number(m.val) || 0})), regenHp: Number(d.regenHp) || 0,
    ...(d.poolId ? {poolId: d.poolId} : {}), ...(Array.isArray(d.estados) && d.estados.length ? {estados: JSON.parse(JSON.stringify(d.estados))} : {}),
    ...(d.estado ? {estado: JSON.parse(JSON.stringify(d.estado))} : {})});
  async function elegirPasivaCatalogo(){
    await cargarPasivas();
    if(typeof Biblioteca === 'undefined') return null;
    return new Promise(ok => {
      let listo = false;
      Biblioteca.abrir({tipo: 'pasivas', titulo: '🧬 Pasiva de tu forma', base: typeof PASIVAS_BASE !== 'undefined' ? PASIVAS_BASE : [], z: 100040,
        textoCrearDeCero: '✍ Armarla a mano', alCrearDeCero: async () => { listo = true; ok(await pasivaAMano()); },
        alElegir: datos => { listo = true; ok(pasivaLimpia(datos || {})); }});
      // (la Biblioteca no avisa al cerrarse: si se cierra sin elegir, se termina acá)
      const scrim = document.getElementById('scrim-biblioteca');
      if(scrim && typeof MutationObserver !== 'undefined'){
        const mo = new MutationObserver(() => { if(!scrim.classList.contains('open')){ mo.disconnect(); setTimeout(() => { if(!listo){ listo = true; ok(null); } }, 50); } });
        mo.observe(scrim, {attributes: true, attributeFilter: ['class']});
      }
    });
  }
  /* ✍ Una pasiva a mano: nombre, qué hace y, si querés, bonos (un stat y cuánto). Sin bonos queda como recordatorio (✋ a mano). */
  function pasivaAMano(){
    const stats = typeof FichaCalculo !== 'undefined' ? FichaCalculo.MOD_TARGETS : [];
    const ops = stats.map(x => `<option value="${esc(x.id)}">${esc((FichaCalculo.STAT_LABEL || {})[x.id] || x.label || x.id)}</option>`).join('');
    return new Promise(ok => {
      const fondo = document.createElement('div'); fondo.className = 'trf-fondo'; fondo.style.zIndex = '100050';
      const filaBono = () => `<div class="trf-fila" data-bono><select data-stat><option value="">— sin bono —</option>${ops}</select><input type="number" data-val value="1" style="width:70px"></div>`;
      fondo.innerHTML = `<div class="trf-caja"><div class="trf-cab"><span>✍ Pasiva de tu forma, a mano</span><button type="button" data-x>✕</button></div><div class="trf-cuerpo">
        <div class="trf-fila"><label>Nombre</label><input type="text" data-n maxlength="60" placeholder="Ej.: Olfato de lobo"></div>
        <div class="trf-fila" style="display:block"><label>Qué hace</label><textarea data-d rows="3" style="width:100%;margin-top:4px;background:#0f1420;color:#e6e9f2;border:1px solid #39435c;border-radius:8px;padding:6px 8px"></textarea></div>
        <p class="trf-nota" style="margin-top:10px">Si suma a algún número, elegí el stat y cuánto (si no, queda como recordatorio: ✋ a mano).</p>
        <div data-bonos>${filaBono()}</div><button type="button" data-otro style="margin-top:6px;background:#1f2a40;color:#e6e9f2;border:1px solid #39435c;border-radius:8px;padding:4px 10px;cursor:pointer">＋ Otro bono</button>
        <div class="trf-pie"><button type="button" data-ok>Usar esta pasiva</button><button type="button" class="sec" data-x>Cancelar</button></div></div></div>`;
      const fin = v => { fondo.remove(); ok(v); };
      fondo.addEventListener('click', ev => {
        const t = ev.target;
        if(t.closest('[data-x]')) return fin(null);
        if(t.closest('[data-otro]')){ fondo.querySelector('[data-bonos]').insertAdjacentHTML('beforeend', filaBono()); return; }
        if(t.closest('[data-ok]')){
          const nombre = fondo.querySelector('[data-n]').value.trim();
          if(!nombre){ fondo.querySelector('[data-n]').focus(); return; }
          const mods = [...fondo.querySelectorAll('[data-bono]')].map(r => ({stat: r.querySelector('[data-stat]').value, val: Number(r.querySelector('[data-val]').value) || 0})).filter(m => m.stat && m.val);
          const det = fondo.querySelector('[data-d]').value.trim();
          return fin(pasivaLimpia({nombre, detalle: det + (mods.length ? '' : (det ? ' ' : '') + '✋ A mano.'), mods}));
        }
      });
      document.body.appendChild(fondo);
      fondo.querySelector('[data-n]').focus();
    });
  }
  /* ✨ La habilidad de la forma: de cualquier clase (CLASES_SKILLS), en dos pasos (la clase y cuál). Cuesta lo mismo que en su clase. */
  function habDeClaseParaForma(clase, base){
    const {_bib, para, clase: _c, ...copia} = JSON.parse(JSON.stringify(base));
    return {...copia, nitrosCosto: base.nitrosCosto ?? 1, automatizada: base.automatizada !== false, habClaseId: base.id, habClase: clase.nombre};
  }
  /* ✨ El Blink (dueño, 2026-12-08: «la habilidad de Blink del mago», para el Fuego fatuo): el Parpadeo de los creeps magos (comun/skills-creep-base.js:
     hasta 3 casillas, a una libre, sin ataques de oportunidad; 4 SP). Se ofrece junto con las del Mago. */
  const HAB_BLINK = {id: 'forma-blink', nombre: 'Blink', costo: '4', nitrosCosto: 0, modo: 'auto', blink: {distancia: 3, soloYo: true},
    detalle: 'Se teletransporta hasta 3 casillas, a una casilla libre, sin dar ataques de oportunidad. Cuesta 4 SP. ⚙ Automatizado: elegís la casilla en el mapa.'};
  async function elegirHabilidad(ui){
    const clases = (typeof CLASES_SKILLS !== 'undefined' ? CLASES_SKILLS : []).filter(c => (c.habilidades || []).length);
    if(!clases.length) return null;
    const elegir = (ui && ui.elegir) || ((t, op) => Confirmar.elegir(t, op));
    const cid = await elegir('¿De qué clase es la habilidad de tu forma?', {titulo: '✨ Habilidad de tu forma', icono: '🐺', no: 'Cancelar',
      opciones: clases.map(c => ({valor: c.id, texto: c.nombre, detalle: `${c.habilidades.length} habilidades`}))});
    const clase = cid && clases.find(c => c.id === cid);
    if(!clase) return null;
    const corto = h => { const d = typeof ItemCorto !== 'undefined' && ItemCorto.descripcion ? ItemCorto.descripcion(h) : h.detalle; return String(d || '').slice(0, 160); };
    const lista = clase.id === 'mago' ? [...clase.habilidades, HAB_BLINK] : clase.habilidades;
    const hid = await elegir(`¿Qué habilidad de ${clase.nombre}?`, {titulo: '✨ Habilidad de tu forma', icono: '🐺', no: 'Cancelar',
      opciones: lista.map(h => ({valor: h.id, texto: h.nombre, detalle: [h.costo ? `${h.costo} SP` : '', h.nitrosCosto ? `${h.nitrosCosto} No2` : '', corto(h)].filter(Boolean).join(' · ')}))});
    if(hid === HAB_BLINK.id) return {...structuredClone(HAB_BLINK), habClase: clase.nombre};
    const base = hid && clase.habilidades.find(h => h.id === hid);
    return base ? habDeClaseParaForma(clase, base) : null;
  }

  /* ✏ Armar o editar la forma: una ventanita con el tipo de arma y los puntos (no deja pasar de 10). → la forma guardada, o null si canceló. */
  function editar(S, o){
    o = o || {};
    // ⬆ El nivel 2 (P474, 2026-12-14): más puntos de armamento (`o.puntos`) y de atributos (`o.atribTotal`), de la habilidad (it.formaPuntos / it.formaAtribTotal).
    const C0 = cualDe(o), C = {...C0, puntos: n(o.puntos) || C0.puntos}, PUNTOS = C.puntos, AT = n(o.atribTotal) || C.atribTotal, AK = C.atribClave;
    const TOPE = C.clave === 'creepInvocado' ? topeAtrib(S) : Infinity, ATX = atribQueEntran(AT, TOPE);   // 🎚 (arriba)
    const f = normForma(o.base || guardada(S, C) || {});   // 🎒 `o.base`: una de la bolsa, para empezar de ahí
    if(typeof document === 'undefined') return Promise.resolve(null);
    if(!document.getElementById('trf-estilos')){
      const st = document.createElement('style'); st.id = 'trf-estilos';
      st.textContent = `.trf-fondo{position:fixed;inset:0;z-index:100020;background:rgba(6,8,14,.62);display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,sans-serif}
.trf-caja{width:min(560px,100%);max-height:92vh;overflow:auto;background:#141a26;color:#e6e9f2;border:1px solid #39435c;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.6)}
.trf-cab{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#1b2232;border-bottom:1px solid #2a3348;font-weight:800;font-size:16px}
.trf-cab button{background:none;border:none;color:#9aa6c4;font-size:18px;cursor:pointer}
.trf-cuerpo{padding:14px 16px 16px;font-size:14px;line-height:1.4}
.trf-nota{margin:0 0 10px;padding:10px 12px;background:#1a2030;border:1px solid #2a3348;border-radius:10px}
.trf-fila{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #222a3c}
.trf-fila label{flex:1}.trf-fila small{opacity:.75}
.trf-fila input[type=text]{width:180px;background:#0f1420;color:#e6e9f2;border:1px solid #39435c;border-radius:8px;padding:5px 8px}
.trf-tipos{display:flex;gap:4px}.trf-tipos button{border:1px solid #39435c;background:#1f2a40;color:#e6e9f2;border-radius:8px;padding:4px 8px;cursor:pointer;font-weight:700}
.trf-tipos button.si{background:#2d6cdf;border-color:#2d6cdf}
.trf-paso{display:flex;align-items:center;gap:6px}.trf-paso button{width:28px;height:28px;border-radius:8px;border:1px solid #39435c;background:#1f2a40;color:#e6e9f2;cursor:pointer;font-weight:800}
.trf-paso b{min-width:22px;text-align:center}
.trf-quedan{margin:12px 0 0;font-weight:800;text-align:center}.trf-quedan.mal{color:#ff8a8a}
.trf-pie{display:flex;gap:8px;justify-content:center;margin-top:12px}.trf-pie button{border:none;border-radius:10px;padding:9px 18px;font-weight:700;cursor:pointer;background:#2d6cdf;color:#fff}
.trf-pie button.sec{background:#2a3348;color:#d6dcea}.trf-pie button:disabled{opacity:.45;cursor:not-allowed}
.trf-sec{margin-top:10px;padding:10px 12px;border:1px solid #2a3348;border-radius:10px;background:#171e2c}.trf-sec h4{margin:0 0 6px;font-size:14px}
.trf-item{display:flex;justify-content:space-between;gap:8px;align-items:flex-start;padding:6px 0;border-top:1px solid #222a3c}.trf-item small{display:block;opacity:.75}
.trf-item button,.trf-add{background:#1f2a40;color:#e6e9f2;border:1px solid #39435c;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:600}
.trf-adds{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}`;
      document.head.appendChild(st);
    }
    return new Promise(ok => {
      const fondo = document.createElement('div');
      fondo.className = 'trf-fondo';
      const paso = (k, etq, costo, extra) => `<div class="trf-fila"><label>${esc(etq)} <small>(${costo} punto${costo === 1 ? '' : 's'} cada uno)</small>${extra || ''}</label>
        <span class="trf-paso"><button type="button" data-menos="${k}">−</button><b data-val="${k}"></b><button type="button" data-mas="${k}">+</button></span></div>`;
      fondo.innerHTML = `<div class="trf-caja" role="dialog" aria-modal="true">
        <div class="trf-cab"><span>${C.icono} ${esc(C.titulo)}</span><button type="button" data-x title="Cancelar">✕</button></div>
        <div class="trf-cuerpo">
          <p class="trf-nota">${esc(C.nota(PUNTOS, AT))}</p>
          <div class="trf-fila"><label>${esc(C.nombreEtq)} <small>(opcional)</small></label><input type="text" data-nombre maxlength="40" placeholder="${esc(C.ph)}"></div>
          ${C.atrib ? `<div class="trf-sec" style="margin:0 0 10px"><h4>🎚 Atributos <small style="font-weight:400;opacity:.75">(${AT} puntos para repartir; 1 como mínimo cada uno${Number.isFinite(TOPE) ? ` y ${TOPE} como máximo, tu Especial` : ''})</small></h4>
            ${ATRIB_IDS.map(k => `<div class="trf-fila"><label>${ATRIB_TXT[k]}${k === 'con' ? ' <small data-vida></small>' : ''}</label><span class="trf-paso"><button type="button" data-menos="a-${k}">−</button><b data-val="a-${k}"></b><button type="button" data-mas="a-${k}">+</button></span></div>`).join('')}
            <p class="trf-quedan" data-quedan-a></p></div>` : ''}
          <div class="trf-fila" data-con-arma><label>${esc(C.armaEtq)}</label><input type="text" data-arma maxlength="40" placeholder="Garras, colmillos, cuernos…"></div>
          <div class="trf-fila" data-con-arma><label>Tipo de arma <small>(el dado de daño)</small></label><span class="trf-tipos">${TIPOS.map(t => `<button type="button" data-tipo="${t}">d${t}</button>`).join('')}</span></div>
          <div class="trf-fila"><label>Rasgos <small>(gratis)</small></label><span class="trf-tipos"><button type="button" data-rasgo="vuela">🕊 Vuela</button>${C.clave === 'creepInvocado' ? `<button type="button" data-rasgo="debilFuego">🔥 Débil al fuego (insecto)</button>` : ''}</span></div>
          <div class="trf-fila"><label>¿Cómo ataca? <small>(a distancia es gratis: con los números del arco común, Rango +${RANGO_ARCO} y la mitad del daño por Fuerza; sin flechas ni carcaj)</small></label><span class="trf-tipos"><button type="button" data-distancia="no">Cuerpo a cuerpo</button><button type="button" data-distancia="si">🏹 A distancia</button>${C.atrib ? '<button type="button" data-distancia="sin">🚫 Sin arma</button>' : ''}</span></div>
          <div data-con-arma>${paso('peso', 'Peso del arma', COSTO.peso, ' <small>· el peso 1 viene gratis</small> <small data-dados></small>')}</div>
          ${paso('def', 'Defensa', COSTO.def)}
          ${paso('defEsp', 'Defensa especial', COSTO.defEsp)}
          ${CRIT_TXT.map((t, i) => paso('crit' + i, `Res. a crítico ${t}`, COSTO.crit)).join('')}
          <div class="trf-sec" data-con-arma><h4>⚔ Bonos del arma <small style="font-weight:400;opacity:.75">(1 punto cada uno; hasta ${BONO_MAX} entre todos, y se acumulan: 25 % → 50 %)</small></h4><div data-bonos-arma></div></div>
          <p class="trf-quedan" data-quedan></p>
          <div data-extras style="margin-top:12px"></div>
          <div class="trf-pie"><button type="button" data-ok>${esc(o.si || C.si)}</button><button type="button" class="sec" data-x>Cancelar</button></div>
        </div></div>`;
      const q = s => fondo.querySelector(s);
      q('[data-nombre]').value = f.nombre; q('[data-arma]').value = f.armaNombre;
      const get = k => /^b-/.test(k) ? n(f.bonos[k.slice(2)]) : /^a-/.test(k) ? f[AK][k.slice(2)] : /^crit\d$/.test(k) ? f.crit[Number(k[4])] : f[k];
      const set = (k, v) => { if(/^b-/.test(k)){ if(v > 0) f.bonos[k.slice(2)] = v; else delete f.bonos[k.slice(2)]; } else if(/^a-/.test(k)) f[AK][k.slice(2)] = v; else if(/^crit\d$/.test(k)) f.crit[Number(k[4])] = v; else f[k] = v; };
      const pintar = () => {
        f.bonos = normBonos(f.bonos, f.tipoDado);
        const bonosHtml = bonosDeTipo(f.tipoDado).map(x => `<div class="trf-fila"><label>${deLaFamilia(x, f.tipoDado) ? '★ ' : ''}${esc(x.nombre)} <small>(${esc(x.cada)} por punto${deLaFamilia(x, f.tipoDado) ? `; de su familia, d${f.tipoDado}` : x.tipos ? `; de la familia de los ${x.tipos.map(t => 'd' + t).join(' y ')}` : '; general'})</small></label>
          <span class="trf-paso"><button type="button" data-menos="b-${x.id}">−</button><b data-val="b-${x.id}"></b><button type="button" data-mas="b-${x.id}">+</button></span></div>`).join('');
        const caja = q('[data-bonos-arma]'); if(caja.dataset.deTipo !== String(f.tipoDado)){ caja.innerHTML = bonosHtml; caja.dataset.deTipo = String(f.tipoDado); }
        fondo.querySelectorAll('[data-val]').forEach(b => { b.textContent = get(b.dataset.val); });
        fondo.querySelectorAll('[data-tipo]').forEach(b => b.classList.toggle('si', Number(b.dataset.tipo) === f.tipoDado));
        fondo.querySelectorAll('[data-rasgo]').forEach(b => b.classList.toggle('si', !!f[b.dataset.rasgo]));
        fondo.querySelectorAll('[data-distancia]').forEach(b => b.classList.toggle('si', f.sinArma ? b.dataset.distancia === 'sin' : b.dataset.distancia !== 'sin' && (b.dataset.distancia === 'si') === !!f.distancia));
        fondo.querySelectorAll('[data-con-arma]').forEach(el => { el.style.display = f.sinArma ? 'none' : ''; });
        q('[data-dados]').textContent = `→ ${dadosArma(f)}d${f.tipoDado} de daño`;
        const quedan = PUNTOS - puntosDe(f), el = q('[data-quedan]');
        el.textContent = quedan >= 0 ? `Te quedan ${quedan} de ${PUNTOS} puntos` : `Te pasaste por ${-quedan} punto${quedan === -1 ? '' : 's'}`;
        el.classList.toggle('mal', quedan < 0);
        const quedanA = C.atrib ? ATX - atribUsados(f, AK) : 0, pasa = C.atrib ? pasadosTxt(f[AK], TOPE) : '';
        if(C.atrib){
          const ea = q('[data-quedan-a]');
          ea.textContent = [pasa ? `${pasa}. Bajalo y repartí esos puntos` : '', quedanA > 0 ? `Te quedan ${quedanA} puntos de atributos` : quedanA === 0 ? (pasa ? '' : `Repartiste los ${ATX} puntos${ATX < AT ? ` que entran con Especial ${TOPE} (de ${AT})` : ''}`) : `Te pasaste por ${-quedanA}`].filter(Boolean).join('. ');
          ea.classList.toggle('mal', quedanA !== 0 || !!pasa);
          ATRIB_IDS.forEach(k => { q(`[data-val="a-${k}"]`).style.color = f[AK][k] > TOPE ? '#ff8a8a' : ''; const b = q(`[data-mas="a-${k}"]`); b.disabled = f[AK][k] >= TOPE; b.style.opacity = b.disabled ? '.35' : ''; b.title = b.disabled ? `El máximo es ${TOPE}: tu Especial` : ''; });
          q('[data-vida]').textContent = `· vida ${f[AK].con * C.vidaPor}`;
        }
        q('[data-ok]').disabled = quedan < 0 || quedanA !== 0 || !!pasa;
        const item = (k, x, i, det) => `<div class="trf-item"><span><b>${esc(x.nombre)}</b><small>${esc(det)}</small></span><button type="button" data-quitar="${k}:${i}" title="Sacarla">✕</button></div>`;
        const descP = x => [String(x.detalle || '').slice(0, 140), (x.mods || []).map(m => `${(typeof FichaCalculo !== 'undefined' && FichaCalculo.STAT_LABEL[m.stat]) || m.stat} ${m.val > 0 ? '+' : ''}${m.val}`).join(', ')].filter(Boolean).join(' · ');
        const descH = x => [x.habClase || '', x.costo ? `${x.costo} SP` : '', x.nitrosCosto ? `${x.nitrosCosto} No2` : '', String(x.detalle || '').slice(0, 120)].filter(Boolean).join(' · ');
        const una = (l, que) => l === f.habilidades && f.sinArma ? `<small style="opacity:.7">Sin arma, le corresponden dos habilidades${l.length ? ` (tiene ${l.length})` : ''}.</small>` : l.length ? `<small style="opacity:.7">${l.length > 1 ? `Tiene ${l.length}. ` : ''}En principio, una; si la mesa quiere, se puede sumar ${que}.</small>` : '';
        q('[data-extras]').innerHTML = `<div class="trf-sec"><h4>🧬 Pasiva ${C.de} <small style="font-weight:400;opacity:.75">(${C.pasSub})</small></h4>
            ${f.pasivas.map((x, i) => item('pasivas', x, i, descP(x))).join('') || '<small style="opacity:.7">Todavía ninguna.</small>'}
            <div class="trf-adds"><button type="button" class="trf-add" data-pas-cat>＋ Del catálogo</button><button type="button" class="trf-add" data-pas-mano>✍ Armarla a mano</button></div>${una(f.pasivas, 'otra')}</div>
          <div class="trf-sec"><h4>✨ Habilidad ${C.de} <small style="font-weight:400;opacity:.75">(de cualquier clase; cuesta lo mismo)</small></h4>
            ${f.habilidades.map((x, i) => item('habilidades', x, i, descH(x))).join('') || '<small style="opacity:.7">Todavía ninguna.</small>'}
            <div class="trf-adds"><button type="button" class="trf-add" data-hab-elegir>＋ Elegir una habilidad</button></div>${una(f.habilidades, 'otra')}</div>`;
      };
      const sumar = async (k, prom) => { const x = await prom; if(x){ f[k].push(x); pintar(); } };
      const fin = v => { fondo.remove(); ok(v); };
      fondo.addEventListener('click', ev => {
        const t = ev.target;
        if(t.closest('[data-x]') || t === fondo) return fin(null);
        const tipo = t.closest('[data-tipo]'); if(tipo){ f.tipoDado = Number(tipo.dataset.tipo); return pintar(); }
        const rasgo = t.closest('[data-rasgo]'); if(rasgo){ f[rasgo.dataset.rasgo] = !f[rasgo.dataset.rasgo]; return pintar(); }
        const dist = t.closest('[data-distancia]'); if(dist){ f.sinArma = dist.dataset.distancia === 'sin'; f.distancia = dist.dataset.distancia === 'si'; if(f.sinArma){ f.peso = 1; f.bonos = {}; } return pintar(); }
        const mas = t.closest('[data-mas]'), menos = t.closest('[data-menos]');
        if(mas){ const k = mas.dataset.mas; set(k, get(k) + 1); if(/^a-/.test(k) ? atribUsados(f, AK) > ATX || get(k) > TOPE : (puntosDe(f) > PUNTOS || bonosUsados(f) > BONO_MAX || (BONOS_ARMA.find(x => 'b-' + x.id === k) || {}).max < get(k))) set(k, get(k) - 1); return pintar(); }
        if(menos){ const k = menos.dataset.menos; set(k, Math.max(k === 'peso' || /^a-/.test(k) ? 1 : 0, get(k) - 1)); return pintar(); }
        if(t.closest('[data-pas-cat]')) return sumar('pasivas', elegirPasivaCatalogo());
        if(t.closest('[data-pas-mano]')) return sumar('pasivas', pasivaAMano());
        if(t.closest('[data-hab-elegir]')) return sumar('habilidades', elegirHabilidad(o.ui));
        const qt = t.closest('[data-quitar]'); if(qt){ const [k, i] = qt.dataset.quitar.split(':'); f[k].splice(Number(i), 1); return pintar(); }
        if(t.closest('[data-ok]')){
          if(puntosDe(f) > PUNTOS || (C.atrib && (atribUsados(f, AK) !== ATX || pasadosDe(f[AK], TOPE).length))) return;
          f.nombre = q('[data-nombre]').value.trim().slice(0, 40); f.armaNombre = q('[data-arma]').value.trim().slice(0, 40) || 'Garras';
          return fin(guardar(S, normForma(f), C));
        }
      });
      document.body.appendChild(fondo);
      pintar();
    });
  }

  /* 🐺 Transformarse: el estado (los atributos repartidos (9 cada uno, si no los movió) y lo que compró de Defensa y resistencias) y el arma natural, equipada. Los atributos se llevan a
     esos números desde lo que tiene ahora (si después algo le suma, suma encima). → el estado. */
  function transformar(S, it){
    const f = forma(S);
    if(!f) return null;
    // 🎚 Los atributos repartidos de la forma; si la habilidad da más (nivel 2: 40) y no los repartió, lo que sobra va de a uno, en orden.
    const AT = n(it && it.formaAtribTotal) || CUAL.forma.atribTotal, ATR = {...f.atribForma};
    for(let i = 0, sobra = AT - atribUsados(f, 'atribForma'); sobra > 0; i++, sobra--) ATR[ATRIB_IDS[i % 4]]++;
    volver(S);
    let fin = {};
    try{ fin = (typeof FichaCalculo !== 'undefined' ? FichaCalculo.calcular(S).final : {}) || {}; }catch(e){}
    const mods = [];
    ['fue', 'con', 'des', 'agl'].forEach(k => { const v = Number(fin[k]); const d = Number.isFinite(v) ? ATR[k] - v : 0; if(d) mods.push({stat: k, val: d}); });
    if(f.def) mods.push({stat: 'def', val: f.def});
    if(f.defEsp) mods.push({stat: 'armadmg', val: f.defEsp});
    if(f.resEsp) mods.push({stat: 'resmg', val: f.resEsp});
    f.crit.forEach((v, i) => { if(v) mods.push({stat: 'tipo' + (i + 1), val: v}); });
    const nom = f.nombre || 'Transformado';
    const e = {nombre: 'Transformado', polaridad: 'buff', permanente: true, turnos: 0, activo: true, stacks: 1, transformado: true, mods,
      detalle: `${nom}: Fuerza ${ATR.fue}, Constitución ${ATR.con}, Destreza ${ATR.des} y Agilidad ${ATR.agl}; pelea con lo natural (${resumen(f)}). No puede usar sus otras habilidades, pero sigue comandando a sus invocaciones. Dura hasta que la corta (la misma habilidad) o cae. ⚙ Automatizado.`};
    S.efectos = Array.isArray(S.efectos) ? S.efectos : [];
    S.efectos.push(e);
    S.inventario = Array.isArray(S.inventario) ? S.inventario : [];
    const bo = armaBonos(f);
    S.inventario.push({id: ARMA_ID, nombre: f.armaNombre, tipoItem: 'arma_1m', tipoDado: f.tipoDado, peso: f.peso, danoFijo: bo.danoFijo, danoAmplificado: 0, natural: true, ...armaDistancia(f),
      ...(bo.perfora ? {perfora: bo.perfora} : {}), equipado: true, transformacion: true, ranuras: 0, mods: bo.mods, efectosGolpe: bo.efectosGolpe, detalle: `El arma natural de tu forma: ${dadosArma(f)}d${f.tipoDado}${bonosTxt(f) ? ' · ' + bonosTxt(f) : ''}. Se va al volver a tu forma.`});
    // 🧬✨ La pasiva y la habilidad de la forma, mientras dure (sin Job: son de la forma).
    const deForma = {deForma: true, job: false, origen: `La Transformación${f.nombre ? ` (${f.nombre})` : ''}`, imagen: ''};
    S.pasivas = Array.isArray(S.pasivas) ? S.pasivas : [];
    f.pasivas.forEach((x, i) => S.pasivas.push({...JSON.parse(JSON.stringify(x)), ...deForma, id: `forma-pas-${i}`, compras: 1}));
    // 🕊 Vuela (dueño, 2026-12-08: «la transformación también puede elegir vuela, no débil al fuego»): la pasiva, con su estado puesto ya.
    if(f.vuela){
      S.pasivas.push({...structuredClone(PASIVA_VUELA), ...deForma});
      if(typeof Combatiente !== 'undefined' && Combatiente.sincronizarEstadosDePasivas && typeof estadosPresetFicha === 'function') Combatiente.sincronizarEstadosDePasivas(S.efectos, S.pasivas, estadosPresetFicha());
    }
    S.habilidades = Array.isArray(S.habilidades) ? S.habilidades : [];
    f.habilidades.forEach((x, i) => S.habilidades.push({...JSON.parse(JSON.stringify(x)), ...deForma, id: `forma-hab-${i}`, cdActual: 0}));
    return e;
  }
  // Volver a la forma normal: se van el estado y el arma natural. → true si estaba transformado.
  function volver(S){
    if(!S) return false;
    const cuenta = () => ['efectos', 'inventario', 'pasivas', 'habilidades'].reduce((a, k) => a + (Array.isArray(S[k]) ? S[k].length : 0), 0), antes = cuenta();
    if(Array.isArray(S.efectos)) S.efectos = S.efectos.filter(e => !(e && e.transformado));
    sacarDeForma(S);
    return cuenta() !== antes;
  }
  // Si ya no está transformado (cayó: se le fueron los estados; o le sacaron el estado a mano), el arma natural se va. → true si sacó algo.
  function sacarDeForma(S){
    if(Array.isArray(S.inventario)) S.inventario = S.inventario.filter(i => !(i && i.transformacion));
    if(Array.isArray(S.pasivas)) S.pasivas = S.pasivas.filter(p => !(p && p.deForma));
    if(Array.isArray(S.efectos)) S.efectos = S.efectos.filter(e => !(e && e.origenPasiva === PASIVA_VUELA.id));   // el Vuela de la forma se va con ella
    if(Array.isArray(S.habilidades)) S.habilidades = S.habilidades.filter(h => !esDeForma(h));
  }
  // (2026-12-14) Una de la forma que perdió la marca al ponerse al día con su clase (antes de que `deForma` se respetara): se reconoce por su id.
  const esDeForma = h => !!(h && (h.deForma || /^forma-hab-\d+$/.test(String(h.id || ''))));
  function alDia(S){
    if(!S || activo(S)) return false;
    const hay = ['inventario', 'pasivas', 'habilidades'].some(k => Array.isArray(S[k]) && S[k].some(x => x && (x.transformacion && k === 'inventario' || x.deForma || (k === 'habilidades' && esDeForma(x)))));
    if(!hay) return false;
    sacarDeForma(S);
    return true;
  }

  /* Antes de cobrar (FichaAcciones.ejecutarHabilidad): transformado → ¿volver? (sin costo); sin forma → se arma primero; con forma → transformarse
     o editarla. → 'transformar' (sigue: cobra y se transforma) o null (ya está, o canceló). */
  const nivelDe = it => ({...(n(it && it.formaPuntos) ? {puntos: n(it.formaPuntos)} : {}), ...(n(it && it.formaAtribTotal) ? {atribTotal: n(it.formaAtribTotal)} : {})});
  async function antesDeUsar(S, it, ui){
    const elegir = ui.elegir || ((t, op) => Confirmar.elegir(t, op));
    const preguntar = ui.confirmar || ((t, o) => Confirmar.preguntar(t, o));
    if(activo(S)){
      if(!(await preguntar('Estás transformado. ¿Volvés a tu forma normal? (no cuesta nada)', {titulo: it.nombre, icono: '🐺', si: 'Volver', no: 'Seguir transformado'}))) return null;
      volver(S);
      ui.cambio(['efectos', 'equipo', 'vitals', 'refresh']);
      ui.toast(`🐺 ${it.nombre}: volviste a tu forma normal`);
      if(ui.mesaHabilidad) ui.mesaHabilidad(`${it.nombre}: vuelve a su forma`, 'Deja de estar transformado: vuelve a pelear con su equipo y puede usar sus habilidades.');
      return null;
    }
    if(!forma(S)){
      const f = await (ui.editarForma || editar)(S, {si: 'Guardar y transformarme', ui, ...nivelDe(it)});
      if(!f) return null;
      ui.cambio(['meta']);
      return 'transformar';
    }
    const op = await elegir(`Tu forma: ${resumen(forma(S))}`, {titulo: it.nombre, icono: '🐺', no: 'Cancelar', opciones: [
      {valor: 'transformar', texto: '🐺 Transformarme', detalle: `${it.costo || 0} SP${it.nitrosCosto ? ` y ${it.nitrosCosto} No2` : ''}`},
      {valor: 'editar', texto: '✏ Editar mi forma', detalle: `El arma natural y los ${n(it.formaPuntos) || PUNTOS} puntos (no cuesta nada)`}]});
    if(op === 'editar'){ const f = await (ui.editarForma || editar)(S, {ui, ...nivelDe(it)}); if(f){ ui.cambio(['meta']); ui.toast('🐺 Tu forma quedó guardada'); } return null; }
    return op === 'transformar' ? 'transformar' : null;
  }

  /* 🐾 Invocar Creep (Summoner, dueño 2026-12-08: «la vida es la que da la Constitución, el costo de invocarlo es 5 SP»; mover o usarlo 1 No2 y
     mantenerlo 1 SP, como todas las invocaciones). El creep se arma una vez (la ventanita de arriba con `cual: 'creep'`: arma natural, 6 puntos, una
     pasiva y una habilidad de cualquier clase) y queda en `S.meta.creepInvocado`. Del diagrama: F 7 · C 7 · D 7 · A 7, el Especial del summoner.
     `plantillaCreep(f)` → la `invocaPlantilla` (InvCalculo.plantillaDeHab): la Defensa y la Res. a crítico en sus campos, la Def. especial y la Res.
     especial en una pasiva «Armadura natural», el arma natural en su equipo, y la habilidad con su SP a cargo del summoner (`spInvocador`). */
  const creep = S => guardada(S, CUAL.creep) ? normForma(guardada(S, CUAL.creep)) : null;
  function plantillaCreep(f){
    f = normForma(f);
    const arm = [f.defEsp ? {stat: 'armadmg', val: f.defEsp} : null, f.resEsp ? {stat: 'resmg', val: f.resEsp} : null].filter(Boolean);
    const armadura = arm.length ? [{nombre: 'Armadura natural', natural: true, regenHp: 0, compras: 1, mods: arm,
      detalle: `Su armadura natural: ${[f.defEsp ? `Def. especial +${f.defEsp}` : '', f.resEsp ? `Res. especial +${f.resEsp}` : ''].filter(Boolean).join(' · ')}.`}] : [];
    const spDe = h => { const v = Number(String(h.costo ?? '').trim()); return Number.isFinite(v) && v > 0 ? v : 0; };
    return {no2Invocador: 1, mantenerSp: 1, deFormaCreep: true, nombre: f.nombre || 'Invocación', color: '#7A6BB0',
      ...f.atrib, defensa: f.def, crit: f.crit.slice(),
      /* 🚫 Sin arma (dueño, 2026-12-08, el Fuego fatuo: «simplemente no le vamos a poner un arma»): no ataca (sin Atacar ni Daño en la Botonera:
         `noAtaca`, como la Wallnut); pelea con sus habilidades. */
      ...(f.sinArma ? {noAtaca: true} : {}),
      equipo: f.sinArma ? [] : [{nombre: f.armaNombre, natural: true, tipoItem: 'arma_1m', tipoDado: f.tipoDado, peso: f.peso, danoAmplificado: 0, ...armaDistancia(f), ...(({perfora, ...r}) => ({...r, ...(perfora ? {perfora} : {})}))(armaBonos(f)),
        equipado: true, invocada: true, detalle: `Su arma natural: ${dadosArma(f)}d${f.tipoDado}${bonosTxt(f) ? ' · ' + bonosTxt(f) : ''}.`}],
      pasivas: [...armadura, ...(f.vuela ? [structuredClone(PASIVA_VUELA)] : []), ...f.pasivas.map(x => ({...JSON.parse(JSON.stringify(x)), compras: 1}))],
      habilidades: f.habilidades.map(x => { const h = JSON.parse(JSON.stringify(x)), sp = spDe(h); return {...h, cdActual: 0, ...(sp ? {spInvocador: sp} : {})}; }),
      estados: f.debilFuego ? [{...structuredClone(ESTADO_DEBIL_FUEGO), id: 'forma-debil-fuego'}] : [], notas: `Del Summoner (Invocación): ${resumen(f)}. Usa el Especial de quien lo invocó; su vida es la que da su Constitución ${f.atrib.con}.`};
  }
  /* Antes de cobrar (FichaAcciones.ejecutarHabilidad, `it.invocaForma`): sin creep armado → se arma primero; con creep → invocarlo o editarlo.
     → 'invocar' (sigue: cobra e invoca) o null. */
  /* 🎒 La bolsa de invocaciones (dueño, 2026-12-08: «antes de la ventanita, ofrecer elegir de la bolsa o armarla de cero»; diseñadas una por rol,
     docs/lista-de-diseno.md). Cada una entra justa en los 28 puntos de atributos y los 7 de armamento; se abre en la ventanita para retocarla.
     pasivas: poolId de comun/pasivas.js; habs: [clase, id] de comun/skills-clase.js (o 'blink': HAB_BLINK). */
  const BOLSA = [
    {id: 'lobo', icono: '🗡', rol: 'Warrior', nombre: 'Lobo de guerra', armaNombre: 'Colmillos', tipoDado: 8, peso: 2, def: 2, defEsp: 1, crit: [0, 1, 0, 0, 0],
      bonos: {rompe: 1}, atrib: {fue: 10, con: 7, des: 6, agl: 5}, pasivas: ['golpe-fuerte'], habs: [['warrior', 'warrior-golpe-brutal']]},
    {id: 'tortuga', icono: '🛡', rol: 'Tanque', nombre: 'Tortuga de piedra', armaNombre: 'Mordisco', tipoDado: 6, peso: 1, def: 4, defEsp: 1, crit: [0, 0, 1, 0, 0],
      bonos: {sangrado: 1}, atrib: {fue: 6, con: 11, des: 6, agl: 5}, pasivas: ['robustez'], habs: [['tanque', 'tanque-taunt']]},
    {id: 'comadreja', icono: '🐍', rol: 'Asalto ligero', nombre: 'Comadreja sombría', armaNombre: 'Garras', tipoDado: 4, peso: 2, def: 1, defEsp: 1, crit: [1, 1, 0, 0, 0],
      bonos: {perfora: 1}, atrib: {fue: 6, con: 6, des: 8, agl: 8}, pasivas: ['pies-ligeros'], habs: [['asalto', 'asalto-lisiar']]},
    {id: 'avispa', icono: '🏹', rol: 'Shooter', nombre: 'Avispa arquera', armaNombre: 'Aguijón lanzado', tipoDado: 4, peso: 2, distancia: true, def: 1, defEsp: 1,
      crit: [1, 0, 0, 0, 0], bonos: {veneno: 1, critpot: 1}, vuela: true, debilFuego: true, atrib: {fue: 5, con: 6, des: 10, agl: 7}, pasivas: ['punteria'], habs: [['shooter', 'shooter-marcar']]},
    {id: 'fatuo', icono: '🔮', rol: 'Mago', nombre: 'Fuego fatuo', sinArma: true, def: 2, defEsp: 3, crit: [1, 0, 0, 0, 0], vuela: true,
      atrib: {fue: 4, con: 7, des: 7, agl: 10}, pasivas: ['punteria-arcana'], habs: [['mago', 'mago-chispazo'], 'blink']},
    {id: 'hada', icono: '🧚', rol: 'Support', nombre: 'Hada de la suerte', sinArma: true, def: 2, defEsp: 2, crit: [1, 1, 1, 0, 0], vuela: true,
      atrib: {fue: 4, con: 7, des: 9, agl: 8}, pasivas: ['marcar-el-ritmo'], habs: [['support', 'support-blessing'], ['support', 'support-empower']]},
    // 🦇 (dueño, 2026-12-08): el Veneno se cambió por un Mordisco d4 con Perfora 1 y Herida sombría 2 turnos; los 2 puntos salen de la Res. a crítico 6 y 8.
    {id: 'murcielago', icono: '🦇', rol: 'Debuffer', nombre: 'Murciélago de la peste', armaNombre: 'Mordisco', tipoDado: 4, peso: 1, def: 2, defEsp: 2, crit: [1, 0, 0, 0, 0],
      bonos: {perfora: 1, herida: 1}, vuela: true, atrib: {fue: 4, con: 6, des: 9, agl: 9}, pasivas: ['punteria-arcana'], habs: [['debuffer', 'debuffer-maldicion-debilitante']]},
  ];
  // La forma de una de la bolsa, con sus pasivas y habilidades de verdad (las del catálogo y las clases de hoy). → la forma o null.
  async function deLaBolsa(id){
    const b = BOLSA.find(x => x.id === id);
    if(!b) return null;
    await cargarPasivas();
    const pool = typeof PASIVAS_BASE !== 'undefined' ? PASIVAS_BASE : [], clases = typeof CLASES_SKILLS !== 'undefined' ? CLASES_SKILLS : [];
    const pasivas = b.pasivas.map(pid => pool.find(p => p.poolId === pid)).filter(Boolean).map(pasivaLimpia);
    const habilidades = b.habs.map(x => {
      if(x === 'blink') return {...structuredClone(HAB_BLINK), habClase: 'Mago'};
      const c = clases.find(k => k.id === x[0]), h = c && (c.habilidades || []).find(k => k.id === x[1]);
      return h ? habDeClaseParaForma(c, h) : null;
    }).filter(Boolean);
    const {id: _i, icono, rol, habs, ...forma} = b;
    return normForma({...structuredClone(forma), pasivas, habilidades});
  }
  // ¿De la bolsa o de cero? → la forma de la bolsa, {} (de cero) o null (canceló).
  async function elegirBolsa(elegir, titulo){
    const formas = {};
    for(const b of BOLSA) formas[b.id] = await deLaBolsa(b.id);
    const op = await elegir('¿Elegís una de la bolsa o la armás de cero? Igual la podés retocar antes de guardarla.', {titulo, icono: '🎒', no: 'Cancelar', opciones: [
      ...BOLSA.map(b => ({valor: b.id, texto: `${b.icono} ${b.nombre}`, detalle: `${b.rol} · ${resumen(formas[b.id])}`})),
      {valor: 'cero', texto: '✍ Armarla de cero', detalle: 'Repartís vos los 28 puntos de atributos y los 7 de armamento'}]});
    if(!op) return null;
    return formas[op] || {};
  }
  async function antesDeInvocar(S, it, ui){
    const elegir = ui.elegir || ((t, op) => Confirmar.elegir(t, op));
    if(!creep(S)){
      const base = await avisarTope(S, await elegirBolsa(elegir, it.nombre), elegir);
      if(!base) return null;
      const f = await (ui.editarForma || editar)(S, {cual: 'creep', si: 'Guardar e invocarla', ui, ...nivelDe(it), ...(base.nombre !== undefined ? {base} : {})});
      if(!f) return null;
      ui.cambio(['meta']);
      return 'invocar';
    }
    const op = await elegir(`Tu invocación: ${creep(S).nombre ? creep(S).nombre + ' · ' : ''}${resumen(creep(S))}`, {titulo: it.nombre, icono: '🐾', no: 'Cancelar', opciones: [
      {valor: 'invocar', texto: '🐾 Invocarla', detalle: `${it.costo || 0} SP${it.nitrosCosto ? ` y ${it.nitrosCosto} No2` : ''}`},
      {valor: 'editar', texto: '✏ Editar mi invocación', detalle: `El arma natural, los ${n(it.formaPuntos) || 7} puntos, la pasiva y la habilidad (no cuesta nada)`},
      {valor: 'bolsa', texto: '🎒 Cambiarla por una de la bolsa', detalle: 'Elegís otra (o la armás de cero) y la retocás antes de guardarla'}]});
    if(op === 'editar' || op === 'bolsa'){
      const base = op === 'bolsa' ? await avisarTope(S, await elegirBolsa(elegir, it.nombre), elegir) : null;
      if(op === 'bolsa' && !base) return null;
      const f = await (ui.editarForma || editar)(S, {cual: 'creep', ui, ...nivelDe(it), ...(base ? {base} : {})}); if(f){ ui.cambio(['meta']); ui.toast('🐾 Tu invocación quedó guardada'); } return null;
    }
    // ⬆ Subiste de nivel y le quedan puntos de atributos sin repartir (28 → 32): se reparten antes de invocarla.
    const faltan = atribQueEntran(n(it.formaAtribTotal) || ATRIB_TOTAL, topeAtrib(S)) - atribUsados(normForma(creep(S)));   // (o te subió el Especial y ahora entran más)
    if(op === 'invocar' && faltan > 0){
      ui.toast(`🐾 ${it.nombre}${n(it.formaAtribTotal) ? ' de nivel 2' : ''}: tu invocación tiene ${faltan} punto${faltan === 1 ? '' : 's'} más para repartir`);
      const f = await (ui.editarForma || editar)(S, {cual: 'creep', si: 'Guardar e invocarla', ui, ...nivelDe(it)});
      if(!f) return null;
      ui.cambio(['meta']);
    }
    // (Si te bajó el Especial después de armarla, no pasa nada: dueño, 2026-12-24.)
    return op === 'invocar' ? 'invocar' : null;
  }

  return {avisarTope, topeAtrib, atribQueEntran, pasadosTxt, BOLSA, atribUsados, deLaBolsa, HAB_BLINK, PASIVA_VUELA, ESTADO_DEBIL_FUEGO, RANGO_ARCO, BONOS_ARMA, BONO_MAX, bonosDeTipo, deLaFamilia, armaBonos, ATRIB_TOTAL, normAtrib, CUAL, creep, plantillaCreep, antesDeInvocar, PUNTOS, COSTO, ATRIB, TIPOS, ARMA_ID, normForma, puntosDe, forma, activo, esDeForma, resumen, editar, transformar, volver, alDia, antesDeUsar,
    elegirHabilidad, elegirPasivaCatalogo, pasivaAMano, pasivaLimpia, habDeClaseParaForma};
})();
if(typeof window !== 'undefined') window.Transformacion = Transformacion;
