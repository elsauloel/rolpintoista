/* =========================================================
   FICHA-RESUMEN — lo que se publica de un personaje para los demás (paso 4, etapa 3c de docs/plan-paso4-etapa3.md,
   2026-10-01)
   El documento de cada personaje (campanas/<id>/fichas/<id>) lleva un `resumen` público: vida, SP, No2, Defensa, estados,
   invocaciones… — lo que leen los tokens del mapa, el Tablero, la Calculadora de crítico, el historial. Hasta ahora lo armaba
   solo la ficha (fichaResumen, js/12); para que el mapa pueda guardar un personaje (cobrar No2, poner un estado) tiene que
   poder armarlo él también, igual. Copiado tal cual de la ficha, con `S` como parámetro.
   También los estados "derivados" (no se guardan: la regeneración de las pasivas y el Sobrepeso), el costo de moverse y el
   No2 máximo de una invocación, que el resumen usa.
   Necesita ficha-calculo.js, ficha-combate.js, ficha-botonera.js y combatiente.js antes.
   ========================================================= */
const FichaResumen = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  function fmt(n){ return Number.isInteger(n) ? n : Math.round(n*100)/100; }
  const IT2 = () => FichaCalculo.IT2;

  /* ---------- Estados derivados (js/04) ---------- */
  function estadosDePasivas(S){
    return (S.pasivas || []).filter(p => num(p.regenHp) > 0).map(p => {
      const hp = num(p.regenHp) * FichaCalculo.pasivaCompras(p);
      return {id: 'pasiva:' + p.id, nombre: p.nombre, polaridad: 'buff', permanente: true, stacks: 1, turnos: 0, hpturno: hp, activo: true, derivado: true,
        detalle: `Viene de tu pasiva "${p.nombre}": recupera ${fmt(hp)} HP en cada Mantenimiento.`};
    });
  }
  // Sobrepeso: estado derivado (no se guarda): aparece solo mientras el equipo pasa la Crg.Max. La penalidad se decide al tirar Evasión.
  // ⚖ (2026-11-23, P312) La cuenta suma las ranuras de más de la mochila (pesan 1 cada una), y el sobrepeso también resta a la Iniciativa.
  const cuentaSobrepeso = c => ({peso: num(c.pesoEquipado), ranuras: num(c.ranurasDeMas), crg: Number.isNaN(c.final.crgmax) ? 0 : num(c.final.crgmax)});
  /* 🖥 Qué pantalla es esta (2026-11-23, P313): un id por pestaña, `window.FICHA_PANTALLA` (el mapa lo pone al cargar, js/132; la ficha adentro de un
     marco del mapa usa el del mapa: es la misma pantalla para el jugador), y el uid de quien la usa. */
  function pantallaYo(){
    let id = null;
    try{ id = window.FICHA_PANTALLA || (window.parent !== window && window.parent.FICHA_PANTALLA) || null; }catch(e){}
    if(!id){ id = 'p' + Math.random().toString(36).slice(2, 10); try{ window.FICHA_PANTALLA = id; }catch(e){} }
    return {id: String(id), uid: (typeof fbUsuario !== 'undefined' && fbUsuario && fbUsuario.uid) || ''};
  }
  function estadoSobrepeso(S){
    const c = FichaCalculo.calcular(S), s = c.sobrecarga;
    if(!(s > 0)) return [];
    return [{id: 'sobrepeso', nombre: 'Sobrepeso', polaridad: 'debuff', permanente: true, stacks: 1, turnos: 0, hpturno: 0, activo: true, derivado: true, sobrepeso: s,
      // (2026-11-23) corto y en tercera persona: lo leen todos en el globo del ícono ⚖ alrededor del token (vtt-hexgrid/js/88 y js/30, que corta en 160)
      detalle: (cu => `Se pasa por ${fmt(s)} (equipo ${fmt(cu.peso)}${cu.ranuras ? ` + ${fmt(cu.ranuras)} ranuras de más` : ''} contra Carga máxima ${fmt(cu.crg)}): Evasión −${fmt(s)} (o 1 No2), Iniciativa −${fmt(s)}, Parry/escudo/dodge +1 No2.`)(cuentaSobrepeso(c))}];
  }
  /* 🛡 Armadura rota (dueño, 2026-10-29: «esta armadura rota no es del jugador, sino del ítem, pero lo tiene que ver el jugador para saberlo… si ningún
     ítem tiene, todos tienen la durabilidad full, no aparece el estado»): derivado de las piezas puestas con puntos de rotura (`armRota`, armadura o
     escudo abollado). No se guarda ni resta nada por su cuenta (la Defensa la restan las piezas, FichaCalculo); se va solo al repararlas. */
  function estadoArmaduraRota(S){
    const piezas = (S.inventario || []).filter(i => i && i.equipado && FichaCalculo.durableItem(i) && FichaCalculo.armRotaDe(i) > 0);
    if(!piezas.length) return [];
    const st = piezas.reduce((a, i) => a + FichaCalculo.armRotaDe(i), 0);
    const txt = piezas.map(i => {
      const ar = FichaCalculo.armRotaDe(i), def = (i.mods || []).filter(m => m && m.stat === 'def').reduce((a, m) => a + num(m.val), 0);
      const menos = FichaCalculo.pierdeDefPorRotura(i) ? Math.min(ar, Math.max(0, def)) : 0;
      return `${i.nombre} ×${fmt(ar)}${menos ? ` (−${fmt(menos)} Defensa)` : ''}, durabilidad ${fmt(FichaCalculo.durActual(i))} de ${fmt(FichaCalculo.durMax(i))}`;
    });
    return [{id: 'armadura-rota', nombre: 'Armadura rota', polaridad: 'debuff', permanente: true, stacks: st, turnos: 0, hpturno: 0, activo: true, derivado: true,
      detalle: `Viene de tu equipo: ${txt.join('; ')}. Se va sola cuando reparás esas piezas (herrero, talento de reparar u Óleo reparador).`}];
  }
  // 🔘 Los números de un estado para el resumen público (2026-11-23): comun/estado-corto.js (`EstadoCorto.pub`); sin esa pieza, nada.
  const EstadoPub = (e, campo) => typeof EstadoCorto !== 'undefined' && EstadoCorto.pub ? EstadoCorto.pub(e, campo) : {};
  const estadosTodos = S => [...(S.efectos || []).filter(Combatiente.estadoVisible), ...estadosDePasivas(S), ...estadoSobrepeso(S), ...estadoArmaduraRota(S)];

  /* ---------- Moverse (js/11) ---------- */
  function estadoActivo(S, flag){
    return (S.efectos || []).some(e => e.activo !== false && e[flag]);
  }
  function costoMoverCasillero(S){
    return estadoActivo(S, 'rengo') ? IT2().nitrosMoverRengo : IT2().nitrosMover;
  }

  // Lo que le cuesta moverse un casillero a una invocación: como a un personaje (Rengo, el doble) y, como a un creep, Inmovilizado no se mueve.
  function invCostoMover(inv){
    const act = (inv.estados || []).filter(e => e && e.activo !== false);
    if(act.some(e => e.inmovilizado) || Combatiente.planta(act)) return 0;   // 🌱 una planta no se mueve
    return act.some(e => e.rengo) ? IT2().nitrosMoverRengo : IT2().nitrosMover;
  }

  /* ---------- No2 máximo de una invocación (js/04) ---------- */
  // (el arma va en su equipo; lo guardado no da bonos). ⚔⚔ Con dos armas (dueño, 2026-11-07): los bonos de ataque de un arma, solo con esa (la de la
  // mano, `armaActiva`); los de Parry y Bloqueo, solo con la pieza con la que ataja (`pieza`); el resto, siempre (Combatiente.fuentesParaStat).
  const invFuentesEquipo = (inv, statId, pieza) => statId ? Combatiente.fuentesParaStat(inv, statId, pieza) : Combatiente.equipoPuesto(inv);
  function invModTotal(inv, statId, pieza){
    let total = 0;
    invFuentesEquipo(inv, statId, pieza).forEach(it => (it.mods||[]).forEach(m => { if(m.stat === statId) total += num(m.val); }));
    (typeof Combatiente !== 'undefined' && Combatiente.sinPresasDebiles ? Combatiente.sinPresasDebiles(inv.estados||[]) : (inv.estados||[])).forEach(es => {   // (dos Presas: solo la más fuerte, 2026-10-25)
      if(es.activo === false) return;
      const stacks = Math.max(1, num(es.stacks)||1);
      (es.mods||[]).forEach(m => { if(m.stat === statId) total += num(m.val) * stacks; });
    });
    // Pasivas (2026-10-16, como las de un creep: con sus compras).
    (inv.pasivas||[]).forEach(p => { const c = Math.max(1, Math.round(num(p && p.compras)) || 1); (typeof Combatiente !== 'undefined' && Combatiente.modsPasiva ? Combatiente.modsPasiva(p) : (p.mods||[])).forEach(m => { if(m.stat === statId) total += num(m.val) * c; }); });
    return total;
  }
  function invNitrosMax(inv){
    // Natural = Agilidad efectiva + bonos a Nitros; los estados los aplica el motor común (comun/combatiente.js).
    return Combatiente.nitrosMax(num(inv.agl) + invModTotal(inv, 'agl') + invModTotal(inv, 'nitros'), inv.estados);
  }

  /* ---------- El resumen (js/12, fichaResumen) ----------
     o: {control: {uid} | null (🎮 si el GM tiene el control), miniaturaInv(imagen) (la miniatura de una invocación; la
     ficha la calcula aparte y devuelve '' mientras tanto)}. */
  // 🎯 Las Apuntadas de las armas en la mano ({apuntada?, apuntadaFirme?}, solo las que hay; comun/quieto.js — P271, 2026-11-23).
  function apuntadasDe(armas){
    try{ return typeof Quieto === 'undefined' ? {} : Object.fromEntries(Object.entries(Quieto.deArmas(armas)).filter(([, v]) => v > 0)); }catch(e){ return {}; }
  }
  // La tirada para desarmar una trampa ('' si no tiene el talento «Desarmar trampas», que sigue siendo lo que deja intentarlo). Desde el
  // 2026-10-19 (dueño): una trampa **mecánica** se desarma con la **Destreza** (+ las Ganzúas: `bonoDesarmar` del mejor ítem en la mochila o el
  // cinturón); una **mágica** se disipa con el **Efecto especial** (`magica`). Antes: el dado del talento + la Inteligencia sin invertir.
  function desarmaTrampasDe(S, magica){
    const it = (S.sociales || []).find(x => x && /desarm\w*\s+(de\s+)?trampa/i.test(String(x.nombre || '')));
    if(!it) return '';
    const v = num(FichaCalculo.calcular(S).final[magica ? 'dmgesp' : 'des']);
    const ganzua = magica ? 0 : Math.max(0, ...[...(S.inventario || []), ...(S.cinturon || [])].map(x => num(x && x.bonoDesarmar)));
    const f = typeof formulaParaValor === 'function' ? formulaParaValor(v) : null;
    if(!f) return String(Math.max(1, Math.round(v) + ganzua));
    const cuenta = {};
    f.combo.forEach(d => { cuenta[d] = (cuenta[d] || 0) + 1; });
    const mod = num(f.mod) + ganzua;
    return Object.keys(cuenta).map(Number).sort((a, b) => a - b).map(d => `${cuenta[d]}d${d}`).join('+') + (mod ? (mod > 0 ? '+' : '') + mod : '');
  }
  // 👁 Vigilancia (2026-10-21): el alcance de la mejor arma a distancia que tenga en mano (sin ninguna, 1).
  function alcanceVigilancia(S){
    try{ const a = FichaCombate.armasEquipadasConDano(S).map(x => x.item).filter(x => x && x.armaDeRango); return Math.max(1, ...a.map(x => Math.round(num(FichaCombate.alcanceDeArma(S, x))) || 1)); }catch(e){ return 1; }
  }
  function resumen(S, o){
    o = o || {};
    const c = FichaCalculo.calcular(S);
    const n = v => (typeof v === 'number' && !Number.isNaN(v)) ? v : num(v);
    const spMax = n(FichaBotonera.spMaximo(S, c));
    const statParaArma = (statId, arma) => FichaCombate.statParaArma(S, statId, arma);
    const miniaturaInv = o.miniaturaInv || (() => '');
    return {
      nivel: num(S.meta.nivel),
      hp: num(S.hp),
      hpMax: n(c.final.hpmax),
      ini: n(c.final.ini),   // Iniciativa: el mapa la usa para el botón "Tirar iniciativa" de la lista de turnos
      def: n(c.final.def),   // Defensa total: el mapa la resta al daño que se le asigna al token
      armadmg: n(c.final.armadmg),   // Defensa especial (Paso 3 del casteo): el mapa la resta al daño de casteo que ignora la Defensa
      // (2026-11-03) Antes iba acá `muerto: {activo, turnos, definitivo}`, pero más abajo el mismo objeto vuelve a poner `muerto` (true/false, lo que
      // leen todos) y lo pisaba: el filtro rojo del mapa nunca lo veía. Los turnos van aparte; el mapa arma lo demás con `muerto` y `muertoDef`.
      muertoTurnos: num(S.muerto && S.muerto.turnos),   // el mapa tiñe de rojo la pantalla de su jugador y le da el botón Revivir
      esp: n(c.final.esp),   // Especial
      resmg: n(c.final.resmg),   // Res.Esp (2026-09-28): el mapa la usa para tirar sola la resistencia de una zona persistente, sin que la ficha esté abierta
      // Evasión, Fuerza, Res.CC y Res.Mt (2026-10-02): el mapa tira con esto la salvación de una trampa por quien la pisa.
      eva: n(c.final.eva), pdg: n(c.final.pdg), fue: n(c.final.fue), rescc: n(c.final.rescc), resm: n(c.final.resm),
      agl: n(c.final.agl), des: n(c.final.des), con: n(c.final.con),   // (2026-10-17) el hielo se resiste con Agilidad
      percepcion: n(c.final.percepcion),   // Percepción (de Destreza, 2026-09-22): por si el mapa la necesita más adelante
      sigilo: n(c.final.sigilo),   // Sigilo (2026-10-04): el mapa lo tira cuando lo intentan descubrir
      // 💨 La Prisa (2026-11-22): +5 FIJO al resultado de la tirada de Iniciativa (`ini` ya no la trae). `iniFijo` viaja siempre (aunque sea 0): así el mapa
      // sabe que el resumen es de los nuevos (Combatiente.iniFijoDeResumen); `prisa` ya no viaja desde el 2026-11-20.
      ...(() => { const f = FichaCalculo.iniFijo(S, c); return {iniFijo: f.val, ...(f.val ? {iniFijoDe: f.de} : {})}; })(),
      // ⚖ El sobrepeso (2026-11-23, P312): viaja siempre (aunque sea 0), así el mapa sabe que el resumen es de los nuevos. Lo usan la tirada de
      // Iniciativa (le resta), el GM (acomoda el orden de turnos si cambia en combate) y el cartel «⚖ Tenés sobrepeso» del jugador dueño (js/132).
      // (P313) `sobreCuenta` va siempre (el cartel «ya no tenés sobrepeso» cuenta el antes y el ahora) y `pantalla` dice qué pantalla lo guardó: el
      // cartel sale solo ahí (Combatiente.sobrepesoAviso).
      sobre: n(c.sobrecarga), sobreCuenta: cuentaSobrepeso(c), pantalla: pantallaYo(),
      ritmo: n(c.final.ritmo), sedSangre: n(c.final.sedsangre), sedBatalla: n(c.final.sedbatalla), drenaEsencia: n(c.final.drenaesencia), escurridizo: n(c.final.escurridizo), ojoCarancho: n(c.final.ojocarancho), hueleMuerte: n(c.final.huelemuerte), enjambre: n(c.final.enjambre), ensana: n(c.final.ensana), trinchera: n(c.final.trinchera), curaMas: n(c.final.curamas), curaMasArea: n(c.final.curamasarea),   // 🥁🩸 orden de turnos (2026-11-05, vtt-hexgrid/js/102)
      zumbido: n(c.final.zumbido),
      asfixia: n(c.final.asfixia),   // 🍄 Esporas que asfixian (2026-12-10, js/161 del mapa)
      esporas: n(c.final.esporas),   // 🍄 Esporas de confusión (2026-12-09, js/161 del mapa)   // 🐝 Zumbido (2026-12-09, js/160 del mapa)
      pasosSilenciosos: n(c.final.pasossilenciosos),   // 👣 Pasos silenciosos (2026-10-15): el mapa no lo hace oír a 3 y suma +1 PdG por la espalda
      // Resistencias elementales (2026-10-04): el mapa las resta al daño de su elemento.
      resfuego: n(c.final.resfuego), reshielo: n(c.final.reshielo), resrayo: n(c.final.resrayo), restoxico: n(c.final.restoxico), resacido: n(c.final.resacido), resluz: n(c.final.resluz), ressiniestro: n(c.final.ressiniestro),
      rng: n(c.final.rng),               // Rango (de Destreza): el visualizador de rango (📏) y el alcance de todo, también de la magia (2026-10-07)
      ...(l => l.length ? {luzTotal: l.reduce((a, x) => a + x.luz, 0), luzFija: l.filter(x => x.fija).reduce((a, x) => a + x.luz, 0), luzOff: l.some(x => x.apagada)} : {})(FichaCalculo.lucesDe(S)),   // 🔥 la llamita del token (js/187, 2026-12-24)
      luz: n(c.final.luz), veoculto: n(c.final.veoculto),   // luz que lleva encima y radio en el que ve lo oculto: el mapa los lee (farol, bengala, yelmo del ojo que todo lo ve)
      vision: n(c.final.vision),
      venenista: n(c.final.venenista),
      guardian: n(c.final.guardian),
      // Escudos de Buena calidad (2026-10-06): el mapa los mira al aplicar el daño (Muro de escudos: ¿hay un aliado con escudo al lado?), al
      // terminar un duelo bloqueado (Empujón) y al recibir daño mágico (el Orbe de absorción).
      conEscudo: (S.inventario || []).some(i => i && i.equipado && Combatiente.esEscudo(i) && !FichaCalculo.itemRoto(i)),
      muroescudos: n(c.final.muroescudos), empujon: n(c.final.empujon),
      orbeAbsorcion: (S.inventario || []).filter(i => i && i.equipado && i.orbe && !FichaCalculo.itemRoto(i)).reduce((a, i) => Math.max(a, num(i.orbeAbsorcion)), 0),
      // 💀 La Calavera con vela (2026-10-18): el radio de su aura espeluznante y el Ef.Esp con que asusta (el mapa, js/52).
      auraMiedo: (S.inventario || []).filter(i => i && i.equipado && !FichaCalculo.itemRoto(i)).reduce((a, i) => Math.max(a, num(i.auraMiedo)), 0),
      // 🔮 Talismanes (2026-10-18): el Espejito (% que devuelve) y el Relicario (Vida extra al matar con daño especial). El mapa los mira (js/53).
      ...Object.fromEntries(['espejito', 'relicario', 'orbeCustodio', 'orbeResguardo', 'botella', 'saltoMas', 'saltoDano', 'ekeko', 'bolaCristal', 'contrahechizo', 'ultimoAliento', 'trebol', 'alquimista', 'madrugador', 'curandero'].map(k => [k, (S.inventario || []).filter(i => i && i.equipado && !FichaCalculo.itemRoto(i)).reduce((a, i) => Math.max(a, i[k] === true ? 1 : num(i[k])), 0)]).filter(([, v]) => v)),   // (un «sí» cuenta 1: la Bola de cristal, el Contrahechizo)
      // El Orbe salvaje (el más fuerte que tenga: 'domado' o true) y lo que dejan la Cabeza reducida y el Muñeco vudú al hacer daño especial (js/53).
      ...(() => { const eq = (S.inventario || []).filter(i => i && i.equipado && !FichaCalculo.itemRoto(i)); const sv = eq.find(i => i.orbeSalvaje === 'domado') || eq.find(i => i.orbeSalvaje);
        const td = Combatiente.talismanesDanoEsp(eq);
        const me = {}, meDe = {}, deMas = (el, x) => { meDe[el] = [...(meDe[el] || []), String(x.nombre || '?').slice(0, 30)]; };
        eq.forEach(i => { if(i.masDanoElem && i.masDanoElem.el){ me[i.masDanoElem.el] = num(me[i.masDanoElem.el]) + num(i.masDanoElem.n); deMas(i.masDanoElem.el, i); } });   // 💍 los anillos elementales
        (S.pasivas || []).forEach(p => { if(p && p.masDanoElem && p.masDanoElem.el){ me[p.masDanoElem.el] = num(me[p.masDanoElem.el]) + num(p.masDanoElem.n) * Math.max(1, Math.floor(num(p.compras)) || 1); deMas(p.masDanoElem.el, p); } });   // 🔥 y la Afinidad elemental (P485)
        const est = eq.filter(i => i.estandarte && (i.estandarte.stat || Array.isArray(i.estandarte.mods))).slice(0, 4).map(i => ({...(() => { const ms = (Array.isArray(i.estandarte.mods) && i.estandarte.mods.length ? i.estandarte.mods : [{stat: i.estandarte.stat, val: i.estandarte.val}]).filter(m => m && m.stat).map(m => ({stat: String(m.stat), val: num(m.val)})); return {stat: ms[0] ? ms[0].stat : '', val: ms[0] ? ms[0].val : 0, mods: ms}; })(), ...(num(i.estandarte.rango) > 1 ? {rango: Math.round(num(i.estandarte.rango))} : {}), nombre: String(i.nombre || '').slice(0, 40)}));   // 🚩 los estandartes
        return {...(est.length ? {estandartes: est} : {}), ...(Object.keys(me).length ? {masDanoElem: me, masDanoElemDe: Object.fromEntries(Object.entries(meDe).map(([k, v]) => [k, v.join(' y ').slice(0, 80)]))} : {}), ...(sv ? {orbeSalvaje: sv.orbeSalvaje === 'domado' ? 'domado' : 'salvaje', orbeSalvajeNombre: String(sv.nombre || '').slice(0, 40)} : {}), ...(td.length ? {alDanoEsp: td} : {})}; })(),
      dmgesp: n(c.final.dmgesp),
      levitar: n(c.final.levitar), suelagruesa: n(c.final.suelagruesa), embestida: n(c.final.embestida), pasodoble: n(c.final.pasodoble),   // piernas (2026-10-06)
      emergencia: n(c.final.emergencia), emergenciaUsada: !!S.emergenciaUsada,
      ...Object.fromEntries(['cascara', 'primerasangre', 'foco', 'concentra', 'ecoarcano', 'precisionarc', 'bendicion', 'aliento', 'desborda', 'pulso', 'pasofantasma', 'cambiante', 'absorbearmadura', 'impulsofue', 'impulsodes', 'impulsoesp', 'impulsocon', 'vaquita', 'polillaanillo', 'espejocolores', 'transmutacion', 'hambre', 'pulsodano', 'focoefesp']
        .map(k => [k, n(c.final[k])]).filter(([, v]) => v)),   // anillos Comunes (2026-10-06): el mapa los mira (js/13, js/25)
      ...apuntadasDe(FichaCombate.armasEquipadasConDano(S).map(a => a.item).filter(i => i && !FichaCalculo.itemRoto(i))),   // 🎯 las Apuntadas de la ballesta en la mano: el cartel y el aviso del mapa (P271, js/126)
      anillosDados: !!S.anillosDados, absorbeUsada: !!S.absorbeUsada, campanaUsada: !!(S.meta && S.meta.campanaUsada), trebolUsado: !!(S.meta && S.meta.trebolUsado), curanderoDia: num((S.meta || {}).curanderoDia), curanderoUsos: num((S.meta || {}).curanderoUsos), ultimoAlientoUsado: !!(S.meta && S.meta.ultimoAlientoUsado), cargasUsadas: !!(S.cargasEsp && Object.keys(S.cargasEsp).length),   // (las cargas de una varita, 2026-10-08: el mapa las vuelve a llenar al terminar el combate)   // Bolsillo de emergencia (cinturón, 2026-10-06): el mapa lo mira   // pies (2026-10-06): el mapa los mira al moverse y al aplicar daño del piso   // Coraza del guardián (2026-10-06): el mapa se la suma a la Defensa de los aliados al lado
      defprimer: n(c.final.defprimer), defdist: n(c.final.defdist),   // torso blando (2026-10-06): el mapa los suma a la Defensa al aplicar el daño   // Guantes del envenenador (2026-10-05): el mapa le suma esos stacks a los venenos que pone en el duelo
      pasosGratis: n(c.final.pasosgratis),
      retirada: n(c.final.retirada),   // Retirada limpia (%): el mapa la tira al alejarse de un rival (js/17)
      // Los pies (2026-10-04): el mapa las tira (js/08, js/19, js/21); Pasos de baile la lee el duelo.
      // Desarmar trampas (talento, 2026-10-08): detecta trampas como Pisada atenta y el mapa le ofrece desarmarlas con la tirada del talento.
      desarmaTrampas: desarmaTrampasDe(S), disipaTrampas: desarmaTrampasDe(S, true),   // mecánicas (Destreza) y mágicas (Efecto especial)
      // 🪙 ¿Tiene una Moneda Re-Roll para usar? (2026-10-09: el mapa apaga su botón si no; misma condición que FichaDuelo.monedaReroll)
      // 🫳 Lo que lleva en el cinturón, para un robo (2026-10-14, vtt-hexgrid/js/47): nombre y unidades.
      cinturon: (S.cinturon || []).filter(i => i && n(i.unidades) > 0 && !i.reservado).map(i => ({n: String(i.nombre || '').slice(0, 60), u: Math.min(99, Math.round(n(i.unidades)))})).slice(0, 20),
      cinLibre: typeof FichaEquipo !== 'undefined' && FichaEquipo.cinturonLibre ? Math.max(0, Math.min(99, Math.round(n(FichaEquipo.cinturonLibre(S))))) : 0,   // 🫳 los lugares libres del cinturón (el cartel de lo robado pregunta si va ahí, 2026-12-04)
      wildcards: Math.max(0, Math.round(n(S.meta && S.meta.wildcards))),   // 🃏 (2026-10-15): el mapa muestra la carta y prende el 🪙
      pacto: !!(S.meta && S.meta.pacto),   // 😇 (2026-10-28): el botón de arriba del mapa
      // ☥ Con qué puede volver si cae (2026-11-20): [{id: 'llama' | 'pacto' | 'ankh', hp, u}]; con más de una y la vida en 0, el mapa le pregunta (js/98).
      volver: typeof FichaAcciones !== 'undefined' && FichaAcciones.formasDeVolver ? FichaAcciones.formasDeVolver(S).slice(0, 3) : [],
      moneda: [...(S.cinturon || []), ...(S.inventario || [])].some(i => i && (i.rerollMoneda || /moneda re-?roll/i.test(String(i.nombre || ''))) && n(i.unidades) > 0 && !i.reservado && !i.enMesa),
      // 🎲 De qué pieza (o pasiva, o estado) sale cada chance de los pies y las piernas (2026-11-13): el mapa lo muestra en el cartel («Botas de zapador, 33 %»).
      ...(() => { const ms = FichaCalculo.modsDe(S), o = {};
        ['retirada', 'inamovible', 'recuperarse', 'reflejos'].forEach(k => { const f = (ms[k] || []).filter(m => num(m.val) > 0).map(m => String(m.origen || '').slice(0, 40)).filter(Boolean);
          if(f.length) o[k] = f.slice(0, 3).join(' + '); });
        return Object.keys(o).length ? {chanceDe: o} : {}; })(),
      pisadaAtenta: n(c.final.pisadaatenta) > 0 || !!desarmaTrampasDe(S), inamovible: n(c.final.inamovible), recuperarse: n(c.final.recuperarse), reflejos: n(c.final.reflejos),   // los primeros casilleros de cada turno, gratis (el mapa los descuenta del costo de moverse)   // Campo de visión (base 6 + ítems, pasivas y estados): el mapa lo suma a la luz de la escena para el radio de cada token
      // Crítico (2026-09-25): el mapa arma con esto la Calculadora de crítico sin que haya que escribirlo (equipo, habilidades y estados ya sumados).
      // Crítico frecuente y potente DE ESA ARMA (la misma de armaTipo): lo de la otra arma equipada no cuenta.
      ...(() => { const a = (S.inventario || []).find(i => i.equipado && /^arma/.test(i.tipoItem || '') && [4, 6, 8, 10, 12].includes(num(i.tipoDado))); return {crit: n(statParaArma('crit', a || null)), critpot: n(statParaArma('critpot', a || null))}; })(),
      armaTipo: (() => { const a = (S.inventario || []).find(i => i.equipado && /^arma/.test(i.tipoItem || '') && [4, 6, 8, 10, 12].includes(num(i.tipoDado))); return a ? num(a.tipoDado) : 0; })(),   // Tipo de su arma equipada
      rescrit: ['tipo1', 'tipo2', 'tipo3', 'tipo4', 'tipo5'].map(k => n(c.final[k])),   // Resistencia a crítico contra armas de Tipo 4, 6, 8, 10 y 12
      percepcionAumentada: FichaBotonera.tienePercepcionAumentada(S),   // el mapa le avisa de las trampas ocultas cercanas
      sp: spMax - num(S.spGastado),
      spMax,
      // Para mover el token desde el mapa: Nitros que quedan y cuánto cuesta
      // cada casillero (0 = no se puede mover, ej. Inmovilizado).
      nitros: S.nitros === null || S.nitros === undefined ? n(c.final.nitros) : num(S.nitros),
      nitrosMax: n(c.final.nitros),
      // Lo menos que le cuesta un ataque de oportunidad con alguna de sus manos (2026-10-02): el mapa frena a un rival que se aleja solo si
      // nitros ≥ esto. Sin armas con daño, a mano limpia. Con el arco no hay oportunidad (2026-10-09): si solo tiene arcos, `sinOpor`.
      oporCosto: (() => { const armas = FichaCombate.armasEquipadasConDano(S).map(x => x.item).filter(Combatiente.sirveDeOportunidad); return Math.min(...(armas.length ? armas : [null]).map(a => FichaCombate.costoAtaqueEspecial(a, 'oportunidad', S))); })(),
      sinOpor: (() => { const armas = FichaCombate.armasEquipadasConDano(S).map(x => x.item); return armas.length > 0 && !armas.some(Combatiente.sirveDeOportunidad); })(),
      // 🔥 Las armas en la mano, para elegir a cuál va el Arma elemental (2026-11-04, «la opción b»): [{id, nombre}] (sin escudos ni talismanes).
      armasMano: (typeof FichaCombate !== 'undefined' && FichaCombate.armasEquipadasConDano ? FichaCombate.armasEquipadasConDano(S).map(a => a.item) : (S.inventario || [])).filter(i => i && i.equipado && Combatiente.esArmaDeMano(i) && !FichaCalculo.itemRoto(i)).map(i => ({id: String(i.id || ''), nombre: String(i.nombre || '').slice(0, 60)})).slice(0, 4),
      sinArma: FichaCombate.armasEquipadasConDano(S).length === 0 && !(S.inventario || []).some(i => i && i.equipado && i.especial),   // ✋ nada en la mano (paso 5): el mapa lo marca en el token (con una varita u otra arma especial, no: 2026-11-01, Larry con la Varita de granizo; igual que los creeps, CreepCalculo)
      costoMover: IT2().inmovilizadoBloqueaMover && estadoActivo(S, 'inmovilizado') ? 0 : costoMoverCasillero(S),
      extenuado: Combatiente.extenuado(S.efectos), tormenta: Combatiente.tormenta(S.efectos),   // ⛈ Atormentado: el mapa cobra la vida al moverse
      empower: (S.habilidades || []).reduce((m, h) => h && h.empower ? Math.max(m, num(h.empower) > 1 ? Math.round(num(h.empower)) : 3) : m, 0),   // ⬆ lo que suma: 3, o 4 en nivel 2 (P470); 0 = no la tiene
      enyetar: (S.habilidades || []).some(h => h && h.enyetar),
      // ⚡ Las habilidades Flash con botón en el mapa (2026-10-21: Blindaje, Shield, Estoicismo, Shockwave; vtt-hexgrid/js/61): su SP y el de turno ajeno.
      // (2026-12-11, por familias: también Sonic Boom y Takle — P461)
      flashBotones: (S.habilidades || []).filter(h => h && ['tanque-blindaje', 'support-shield', 'warrior-estoicismo', 'tanque-shockwave', 'tanque-sonic-boom', 'tanque-takle'].includes(h.habClaseId))
        .map(h => ({clave: h.habClaseId, id: String(h.id), sp: num(h.costo) || 0, spAjeno: num(h.turnoAjenoSp) || 0})),
      // 🤺 Desarmar (Warrior, 2026-10-21): el botón instantáneo del mapa en el paso del Bloqueo (vtt-hexgrid/js/62), con su SP y el de turno ajeno.
      desarmar: (h => h ? {id: String(h.id), sp: num(h.costo) || 0, spAjeno: num(h.turnoAjenoSp) || 0} : null)((S.habilidades || []).find(h => h && h.desarmar)),
      reroll: (S.habilidades || []).some(h => h && (h.reroll || h.suerte)),
      sanguijuelaMordida: (S.habilidades || []).map(h => h && h.sanguijuelaMordida && String(h.sanguijuelaMordida)).filter(Boolean)[0] || '',   // 🪱 Sanguijuela de nivel 2 (P472): 1d8
      enyetarCastigo: (S.habilidades || []).reduce((m, h) => h && h.enyetar ? Math.max(m, Math.round(num(h.enyetarCastigo))) : m, 0),   // 🐈‍⬛ Enyetar de nivel 2 (P472): −1 a la que queda
      rerollBono: (S.habilidades || []).reduce((m, h) => h && h.reroll ? Math.max(m, Math.round(num(h.rerollBono))) : m, 0),   // ⬆ Golpe de suerte de nivel 2 (P470): +1 a la que queda   // 🧚 Golpe de suerte (antes Re-roll): su botón fijo (una copia vieja de Afortunado, `suerte`, cuenta igual)   // 🧚 Afortunado (2026-10-12): su botón fijo   // 🐈‍⬛ Enyetar (2026-10-12): también con su botón fijo   // 💪 Empower (2026-10-12): el mapa le pone el botón fijo   // Extenuado (2026-10-12): el mapa cobra 1 No2 más cada 2 casillas por stack
      muerto: !!(S.muerto && S.muerto.activo),
      muertoDef: !!(S.muerto && S.muerto.definitivo),   // muerto de verdad (el GM lo usa al repartir la experiencia)
      // 🎮 Si el GM tiene el control, su uid: el mapa le deja usar este token como si fuera suyo (Botonera, moverlo pagando No2).
      ...(o.control && o.control.uid ? {control: o.control.uid} : {}),
      estados: estadosTodos(S)
        .filter(e => e && e.activo !== false && e.nombre)
        .slice(0, 30)
        .map(e => ({
          nombre: String(e.nombre).slice(0, 120),
          turnos: num(e.turnos),
          permanente: !!e.permanente, ...Combatiente.hastaPub(e), ...(e.invulnerable ? {invulnerable: true} : {}),
          ...(num(e.absorbePct) > 0 ? {absorbePct: num(e.absorbePct), absorbeMax: num(e.absorbeMax), absorbido: num(e.absorbido)} : {}),   // Armadura arcana (la vista previa del mapa)
          ...(e.expuesto ? {expuesto: true} : {}),   // Expuesto (Degollar): el mapa no le ofrece oportunidad ni dodge roll
          ...(e.debilElem ? {debilElem: String(e.debilElem).slice(0, 20)} : {}), ...(e.multElem ? {multElem: String(e.multElem).slice(0, 60)} : {}), ...(e.debilTipo ? {debilTipo: Math.round(Number(e.debilTipo) || 0)} : {}),   // 🔥 débil a un elemento, ×2 (la Nube de mosquitos al fuego, 2026-12-07)
          ...(e.nombre === Combatiente.APUNTANDO || e.id === 'armadura-rota' ? {stacks: Math.max(1, num(e.stacks) || 1)} : {}),   // Apuntar (Shooter): cuánto apunta · 🛡 la Armadura rota de las piezas: cuántos puntos
          ...(e.protege ? {protege: String(e.protege).slice(0, 80), protegeNombre: String(e.protegeNombre || '').slice(0, 40)} : {}),
          ...(e.marca ? {marca: String(e.marca).slice(0, 80), marcaNombre: String(e.marcaNombre || '').slice(0, 40)} : {}),   // Marcar (Shooter): a quién marcó   // Miti-Miti (Tanque): el mapa reparte el daño del protegido
          ...(e.miedoDe ? {miedoDe: String(e.miedoDe).slice(0, 80), miedoDeNombre: String(e.miedoDeNombre || '').slice(0, 40)} : {}), ...(Array.isArray(e.zumbidoDe) && e.zumbidoDe.length ? {zumbidoDe: e.zumbidoDe.slice(0, 8).map(x => String(x).slice(0, 80))} : {}),   // 😱 Miedo: a quién le tiene miedo (el mapa, js/52)
          ...(e.provocaDe ? {provocaDe: String(e.provocaDe).slice(0, 80), provocaDeNombre: String(e.provocaDeNombre || '').slice(0, 40)} : {}),   // 😤 por quién está provocado (el Anuncio, vtt-hexgrid/js/77)
          ...(e.escudoElemental ? {escudoElemental: String(e.escudoElemental).slice(0, 20), escudoEsp: Math.round(Number(e.escudoEsp) || 0), escudoDe: String(e.escudoDe || '').slice(0, 80)} : {}),   // 🛡 Escudo elemental (js/106): el Ef.Esp de quien lo tiró
          ...(e.chupaDe ? {chupaDe: String(e.chupaDe).slice(0, 120), chupaUid: String(e.chupaUid || '').slice(0, 80), chupaNombre: String(e.chupaNombre || '').slice(0, 40)} : {}),   // 🪱 quién lanzó la Sanguijuela (la cura se la lleva él)
          ...((e.escudoMagicoActual !== undefined || num(e.escudoMagico) > 0) ? {escudo: num(e.escudoMagicoActual ?? e.escudoMagico), ...(e.excedenteVida ? {excedente: true, ...(e.excedenteTope ? {tope: num(e.excedenteTope)} : {})} : {escudoMax: num(e.escudoMagico)}), ...(e.soloFisico ? {soloFisico: true} : {}), ...(e.soloEspecial ? {soloEspecial: true} : {})} : {}), ...(e.armaduraRota ? {armaduraRota: true, stacks: Math.max(1, num(e.stacks) || 1)} : {}), ...Combatiente.stacksAManoPub(e),
          ...(e.derivado ? {derivado: true} : {}), ...(e.magico ? {magico: true} : {}),   // 🚫 un estado mágico por la marca (Combatiente.esEstadoMagico): que la Anulación del mapa lo vea (2026-12-03)
          ...(e.confusion ? {confusion: true} : {}), ...(e.anillo ? {anillo: true} : {}), ...(e.impulso ? {impulso: e.impulso, impulsoVal: num(e.impulsoVal)} : {}),   // la Confusión: el mapa la tira (js/20)
          ...(e.espinas ? {espinas: true} : {}), ...(e.devuelveMitad ? {devuelveMitad: true} : {}), ...(e.espejo ? {espejo: true} : {}), ...(e.ceguera ? {ceguera: true} : {}), ...(e.desarmado ? {desarmado: true} : {}),   // el mapa devuelve el daño aunque el estado tenga un nombre propio («Espinas (poción)»)
          ...(e.lento ? {lento: true} : {}),   // Lento: el primer casillero del turno cuesta el doble (el mapa, js/04)
          // 🔥 Arma elemental (2026-11-04): el mapa la muestra en «¿Con qué arma?» y en la Botonera (Combatiente.armaElementalDelGolpe necesita la clave,
          // el arma a la que va y el efecto del golpe).
          ...(e.armaElemental ? {armaElemental: String(e.armaElemental).slice(0, 20),
            ...(e.armaDe && (e.armaDe.id || e.armaDe.nombre) ? {armaDe: {id: String(e.armaDe.id || '').slice(0, 60), nombre: String(e.armaDe.nombre || '').slice(0, 60)}} : {}),
            ...(e.golpe && Array.isArray(e.golpe.efectos) ? {golpe: {efectos: e.golpe.efectos.slice(0, 2).map(f => ({nombre: String((f && f.nombre) || '').slice(0, 30), ...(f && f.dado ? {dado: String(f.dado).slice(0, 10)} : {}), ...(f && num(f.mult) ? {mult: num(f.mult)} : {})}))}} : {})} : {}),
          ...(e.soltar && Combatiente.soltarNorm(e.soltar) ? {soltar: Combatiente.soltarNorm(e.soltar), ...(e.recien ? {recien: true} : {}), ...(num(e.soltarPagos) ? {soltarPagos: num(e.soltarPagos)} : {})} : {}), ...Combatiente.atrapaPub(e),   // 🤝 un aliado pegado lo puede ayudar a soltarse (el mapa, js/54)
          ...(num(e.sprint) > 0 ? {sprint: num(e.sprint)} : {}),   // Sprint (Asalto, 2026-10-13): los casilleros pagos que le quedan
          ...(e.vigilancia ? {vigilancia: alcanceVigilancia(S), ...(Array.isArray(e.vigBlancos) && e.vigBlancos.length ? {vigBlancos: e.vigBlancos.slice(0, 4).map(x => String(x).slice(0, 80))} : {})} : {}),   // 👁 Vigilancia (Shooter, 2026-10-21): el alcance de su arma a distancia (el mapa, js/58)
          ...(e.repetir ? {repetir: {quedan: Math.max(0, num(e.stacks)), hechos: num(e.repHechos), arma: String(e.repArma || ''), blanco: String(e.repBlanco || '')}} : {}),   // Repetición (Shooter, 2026-10-13)
          // 🔘 Lo que el globo del token necesita para decir el número (2026-11-23, dueño: «que diga cuánto cura cada turno»): la vida por turno (ya por
          // los stacks), los stacks, el dado de cura, los números del estado y el sobrepeso (comun/estado-corto.js).
          ...EstadoPub(e, 'hpturno'),
          polaridad: e.polaridad === 'buff' || e.polaridad === 'debuff' ? e.polaridad : '',
          // Para el globito del mapa al pasar el mouse por el estado.
          detalle: String(e.detalle || '').slice(0, 300),
        })),
      invocaciones: (S.invocaciones || [])
        .filter(inv => inv && inv.id)
        .slice(0, 20)
        .map(inv => typeof InvCalculo !== 'undefined' ? InvCalculo.migrar(structuredClone(inv)) : inv)   // (una vieja, convertida: su arma en su equipo)
        .map(inv => ({
          id: String(inv.id),
          nombre: String(inv.nombre || 'Invocación').slice(0, 60),
          nivel: num(inv.nivel) || 1,   // (el límite de trampas, 2026-10-27)
          hp: num(inv.hp),
          hpMax: num(inv.hpMax),
          // Nitros y estados, para que el token en el mapa muestre lo mismo
          // que un PJ o un creep (barra de No2, estados con su detalle).
          nitros: num(inv.nitros),
          nitrosMax: invNitrosMax(inv),
          oporCosto: Math.max(0, Combatiente.costoEspecial(Combatiente.armaEnMano(inv).tipoDado, Combatiente.armaDeCombatiente(inv), 'oportunidad') - Combatiente.ahorroEspecial('oportunidad', st => invModTotal(inv, st))),   // ataque de oportunidad (2026-10-02)
          sinOpor: !Combatiente.sirveDeOportunidad(Combatiente.armaDeCombatiente(inv)),   // con un arco no hay oportunidad (2026-10-09)
          // Las reglas del mapa, iguales para todos (dueño, 2026-10-04): moverse cuesta No2 (Rengo el doble, Inmovilizado no se mueve), los Pasos
          // gratis, las chances de las piezas (Retirada limpia, Inamovible, Recuperarse rápido, Reflejos de mangosta) y Pisada atenta con su Percepción.
          costoMover: invCostoMover(inv), extenuado: Combatiente.extenuado(inv.estados), tormenta: Combatiente.tormenta(inv.estados), pasosGratis: num(invModTotal(inv, 'pasosgratis')), retirada: num(invModTotal(inv, 'retirada')),
          inamovible: num(invModTotal(inv, 'inamovible')), recuperarse: num(invModTotal(inv, 'recuperarse')), reflejos: num(invModTotal(inv, 'reflejos')),
          venenista: num(invModTotal(inv, 'venenista')),
          ...apuntadasDe([Combatiente.armaEnMano(inv)]),   // 🎯 las Apuntadas de su arma (P271, el mapa: js/126)
          enjambre: num(invModTotal(inv, 'enjambre')), ensana: num(invModTotal(inv, 'ensana')), trinchera: num(invModTotal(inv, 'trinchera')),   // 🛡 Aguante de trinchera (2026-11-20)
            // 🐝 Táctica de enjambre (2026-11-20): el mapa la suma al atacar (js/65)
          percepcionAumentada: (inv.pasivas || []).some(p => p && (p.percepcionAumentada || p.poolId === 'percepcion-aumentada')),   // 👁 sin punto ciego para el sigilo (2026-11-09)   // Guantes del envenenador (2026-10-05)
          ...(num(inv.ojo) > 0 ? {ojo: num(inv.ojo), veoculto: num(inv.veoculto), etereo: true, sinMareo: true, temporal: true} : {}),   // 👁 el Ojo de Kicillof: ve en flor, revela, invisible, sin mareo (2026-10-20)
          guardian: num(invModTotal(inv, 'guardian')),
          conEscudo: Combatiente.equipoPuesto(inv).some(i => Combatiente.esEscudo(i)), muroescudos: num(invModTotal(inv, 'muroescudos')), empujon: num(invModTotal(inv, 'empujon')),   // escudos (2026-10-06)
          levitar: num(invModTotal(inv, 'levitar')), suelagruesa: num(invModTotal(inv, 'suelagruesa')), embestida: num(invModTotal(inv, 'embestida')), pasodoble: num(invModTotal(inv, 'pasodoble')),   // Coraza del guardián (2026-10-06)
          pisadaAtenta: num(invModTotal(inv, 'pisadaatenta')) > 0, ...(typeof InvCalculo !== 'undefined' ? {percepcion: num(InvCalculo.statValor(inv, 'percepcion'))} : {}),
          activa: inv.activa !== false,
          ...(inv.anim ? {anim: String(inv.anim).slice(0, 20)} : {}),   // 💧 su dibujo en el mapa (el Duende aguatero, 2026-12-06: vtt js/154)
          ...(inv.desinvocada ? {desinvocada: true} : {}),   // 💤 la desinvocó su invocador al empezar su turno (el mantenimiento del Summoner, 2026-12-06)
          ...(inv.turnosAgotados ? {turnosAgotados: true} : {}),
          // 💥 La pasiva Explota al morir (2026-12-17): su configuración, para que el mapa la haga estallar cuando muere (vtt js/54 → js/175).
          ...((ep => ep && typeof ExplotaMorir !== 'undefined' ? {explotaPasiva: {...ExplotaMorir.normalizar(ep.explota), con: Math.max(0, Math.round(typeof InvCalculo !== 'undefined' ? num(InvCalculo.statValor(inv, 'con')) : num(inv.con)))}} : {})((inv.pasivas || []).find(p => p && p.explota && typeof p.explota === 'object'))),
          // 🌀 La estela del elemental (vtt js/171, dueño 2026-12-15): con la habilidad que lo invoca en nivel 2, sin fuego amigo (en nivel 1, a todos).
          ...(inv.deHabClase && (S.habilidades || []).some(h => h && (h.habClaseId || h.id) === inv.deHabClase && Number(h.nivel) >= 2) ? {nivel2: true} : {}),
          ...(inv.explota ? {explota: {tipo: String(inv.explota.tipo || '').slice(0, 20), radio: Math.max(1, Math.min(3, Math.round(Number(inv.explota.radio)) || 1)),
            // 🐝 `modo: 'vida'` (las abejas de Bizzante, 2026-12-08): el daño, la vida que tiene al explotar (si murió, su máximo) o, con `danoStat`, una tirada de ese stat; la tirada, el Especial
            // de quien la invocó; y rompe la armadura. Si no, el elemental: Especial × 2.
            ...(inv.explota.modo === 'vida' ? {modo: 'vida', valor: Math.max(0, Math.round(Number(inv.hp) > 0 ? Number(inv.hp) : Number(inv.hpMax) || 0)), ...(inv.explota.danoStat && typeof InvCalculo !== 'undefined' ? {danoVal: Math.max(0, Math.round(Number(InvCalculo.statValor(inv, String(inv.explota.danoStat))) || 0)), danoEtq: {con: 'Constitución', fue: 'Fuerza', des: 'Destreza', agl: 'Agilidad'}[inv.explota.danoStat] || 'Especial'} : {}),   // 🐝 el daño: una tirada de su Constitución (dueño, 2026-12-08: «independientemente de su vida»)
              pdg: Math.max(0, Math.round(inv.explota.pdgStat && typeof InvCalculo !== 'undefined' ? Number(InvCalculo.statValor(inv, String(inv.explota.pdgStat))) || 0 : Number(inv.esp) || 0)), ...(inv.explota.pdgStat ? {pdgEtq: {con: 'Constitución', fue: 'Fuerza', des: 'Destreza', agl: 'Agilidad'}[inv.explota.pdgStat] || 'Especial'} : {}),   // 🐝 la tirada: su Constitución (dueño, 2026-12-08)
             
              ...(inv.explota.rompeArmadura ? {rompeArmadura: true} : {}), ...(inv.explota.fuegoAmigo ? {fuegoAmigo: true} : {})} : {valor: Math.max(0, Math.round(2 * ((typeof InvCalculo !== 'undefined' ? Number(InvCalculo.statValor(inv, 'dmgesp')) : 0) || Number(inv.esp) || 0)))})}} : {}),   // 💥 el elemental del Summoner: al terminar sus turnos o al morir, explota (vtt js/54, 2026-12-07)   // ⏳ el aviso al dueño (comun/ficha-mantenimiento.js, 2026-10-30)
          sinArma: Combatiente.sinArmaEnMano(inv),   // ✋ nada en la mano (paso 5): el mapa lo marca en el token
          miniatura: miniaturaInv(inv.imagen) || (String(inv.miniatura || '').startsWith('data:image/') && inv.miniatura.length < 20000 ? inv.miniatura : ''),   // (una invocación de un pergamino trae la suya: el Ojo de Kicillof)
          estados: (inv.estados || [])
            .filter(e => e && e.activo !== false && e.nombre)
            .slice(0, 30)
            .map(e => ({
              nombre: String(e.nombre).slice(0, 120),
              turnos: num(e.turnos),
              permanente: !!e.permanente, ...Combatiente.hastaPub(e), ...(e.invulnerable ? {invulnerable: true} : {}),
          ...(num(e.absorbePct) > 0 ? {absorbePct: num(e.absorbePct), absorbeMax: num(e.absorbeMax), absorbido: num(e.absorbido)} : {}),   // Armadura arcana (la vista previa del mapa)
          ...(e.expuesto ? {expuesto: true} : {}),   // Expuesto (Degollar): el mapa no le ofrece oportunidad ni dodge roll
          ...(e.debilElem ? {debilElem: String(e.debilElem).slice(0, 20)} : {}), ...(e.multElem ? {multElem: String(e.multElem).slice(0, 60)} : {}), ...(e.debilTipo ? {debilTipo: Math.round(Number(e.debilTipo) || 0)} : {}),   // 🔥 débil a un elemento, ×2 (la Nube de mosquitos al fuego, 2026-12-07)
          ...(Number(e.acecho) > 0 ? {vigilancia: Math.round(Number(e.acecho)), acecho: true} : {}),   // 🌱 Al acecho (la Raíz Tentacular, P474): ataca de oportunidad a quien se mueve a su alcance (el mapa, js/58)
          ...(e.nombre === Combatiente.APUNTANDO ? {stacks: Math.max(1, num(e.stacks) || 1)} : {}),   // Apuntar (Shooter): cuánto apunta
          ...(e.protege ? {protege: String(e.protege).slice(0, 80), protegeNombre: String(e.protegeNombre || '').slice(0, 40)} : {}),
          ...(e.marca ? {marca: String(e.marca).slice(0, 80), marcaNombre: String(e.marcaNombre || '').slice(0, 40)} : {}),   // Marcar (Shooter): a quién marcó   // Miti-Miti (Tanque): el mapa reparte el daño del protegido
          ...(e.miedoDe ? {miedoDe: String(e.miedoDe).slice(0, 80), miedoDeNombre: String(e.miedoDeNombre || '').slice(0, 40)} : {}), ...(Array.isArray(e.zumbidoDe) && e.zumbidoDe.length ? {zumbidoDe: e.zumbidoDe.slice(0, 8).map(x => String(x).slice(0, 80))} : {}),   // 😱 Miedo: a quién le tiene miedo (el mapa, js/52)
          ...(e.provocaDe ? {provocaDe: String(e.provocaDe).slice(0, 80), provocaDeNombre: String(e.provocaDeNombre || '').slice(0, 40)} : {}),   // 😤 por quién está provocado (el Anuncio, vtt-hexgrid/js/77)
          ...(e.escudoElemental ? {escudoElemental: String(e.escudoElemental).slice(0, 20), escudoEsp: Math.round(Number(e.escudoEsp) || 0), escudoDe: String(e.escudoDe || '').slice(0, 80)} : {}),   // 🛡 Escudo elemental (js/106): el Ef.Esp de quien lo tiró
          ...(e.chupaDe ? {chupaDe: String(e.chupaDe).slice(0, 120), chupaUid: String(e.chupaUid || '').slice(0, 80), chupaNombre: String(e.chupaNombre || '').slice(0, 40)} : {}),   // 🪱 quién lanzó la Sanguijuela (la cura se la lleva él)
              ...((e.escudoMagicoActual !== undefined || num(e.escudoMagico) > 0) ? {escudo: num(e.escudoMagicoActual ?? e.escudoMagico), ...(e.excedenteVida ? {excedente: true, ...(e.excedenteTope ? {tope: num(e.excedenteTope)} : {})} : {escudoMax: num(e.escudoMagico)}), ...(e.soloFisico ? {soloFisico: true} : {}), ...(e.soloEspecial ? {soloEspecial: true} : {})} : {}), ...(e.armaduraRota ? {armaduraRota: true, stacks: Math.max(1, num(e.stacks) || 1)} : {}), ...Combatiente.stacksAManoPub(e),
              ...EstadoPub(e, e.hpturno !== undefined ? 'hpturno' : 'hpTurno'),   // 🔘 (2026-11-23)
              polaridad: e.polaridad === 'buff' || e.polaridad === 'debuff' ? e.polaridad : '', ...(e.magico ? {magico: true} : {}), ...(e.confusion ? {confusion: true} : {}), ...(e.lento ? {lento: true} : {}),
              ...(e.soltar && Combatiente.soltarNorm(e.soltar) ? {soltar: Combatiente.soltarNorm(e.soltar), ...(e.recien ? {recien: true} : {}), ...(num(e.soltarPagos) ? {soltarPagos: num(e.soltarPagos)} : {})} : {}), ...Combatiente.atrapaPub(e),   // 🤝 (js/54)
              detalle: String(e.detalle || '').slice(0, 300),
            })),
        })),
    };
  }

  return {pantallaYo, estadosDePasivas, estadoSobrepeso, estadoArmaduraRota, estadosTodos, estadoActivo, costoMoverCasillero, invCostoMover, invFuentesEquipo, invModTotal, invNitrosMax, resumen};
})();
