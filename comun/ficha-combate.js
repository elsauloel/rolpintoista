/* =========================================================
   FICHA-COMBATE — el combate de un personaje, fuera de la ficha (paso 5, nivel B, área 2 de docs/plan-paso5.md, 2026-10-01)
   Lo que antes vivía adentro de ficha-personaje (js/02 y js/11): qué tiene en cada mano, con qué puede atacar y parriar,
   el PdG y los stats de cada arma (sin los bonos de la otra), el valor del Bloqueo, el alcance, el daño, lo que cuesta atacar y
   el conteo de ataques del turno. Mismas reglas de siempre, pero reciben la ficha (`S`) en vez de leerla de una variable
   global: las puede usar cualquier pantalla que tenga los datos de un personaje. Lo que muestra cosas (carteles, la Mesa, la
   Botonera) sigue en la ficha. Necesita comun/ficha-calculo.js, comun/combatiente.js y comun/tiradas.js (formulaParaValor).
   ========================================================= */
const FichaCombate = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n * 100) / 100;
  const TIPO_SIN_ARMA = 4;   // el Tipo de un ataque sin arma (IT2.tipoSinArma)
  const calc = (S, c) => c || FichaCalculo.calcular(S);

  /* ---------- Qué hay en las manos ---------- */
  const esArma = tipoItem => tipoItem === 'arma_1m' || tipoItem === 'arma_2m';
  const esMano = tipoItem => ['arma_1m', 'arma_2m', 'escudo_1m', 'escudo_2m'].includes(tipoItem);
  // A qué mano va cada arma o escudo equipado (1 o 2): el de dos manos ocupa la 1; si no, la mano preferida de cada uno.
  function asignarManos(S){
    const enManos = (S.inventario || []).filter(i => i.equipado && esMano(i.tipoItem));
    const dosManos = enManos.find(a => a.tipoItem === 'arma_2m' || a.tipoItem === 'escudo_2m');
    const unaMano = enManos.filter(a => a.tipoItem === 'arma_1m' || a.tipoItem === 'escudo_1m');
    const mapa = new Map();
    if(dosManos){
      mapa.set(dosManos.id, 1);
      const otro = unaMano[0];
      if(otro) mapa.set(otro.id, 2);
    }else{
      const pref1 = unaMano.find(a => String(a.manoPreferida) === '1');
      const pref2 = unaMano.find(a => String(a.manoPreferida) === '2' && a !== pref1);
      const resto = unaMano.filter(a => a !== pref1 && a !== pref2);
      const m1 = pref1 || resto.shift() || null;
      const m2 = pref2 || resto.shift() || null;
      if(m1) mapa.set(m1.id, 1);
      if(m2) mapa.set(m2.id, 2);
    }
    return mapa;
  }
  // El daño de un arma ("2d8 + 3"): dados = Peso (+ amplificado), caras = Tipo, fijo = el del arma + lo que suma del `extra` (Dmg): Combatiente.dmgDelArma.
  function armaDanoTxt(i, extra){
    if(!esArma(i.tipoItem)) return '';
    if(i.especial && !num(i.tipoDado)) return '';   // una varita (arma especial sin Tipo) no tiene daño físico (2026-10-05)
    const dados = Math.max(1, num(i.peso) || 1) + Math.max(0, num(i.danoAmplificado));
    const tipo = num(i.tipoDado) || 8;
    const fijo = num(i.danoFijo) + Combatiente.dmgDelArma(i, num(extra));   // cuerpo a cuerpo el Dmg entero; un arco, la mitad; otra de rango, nada
    return `${dados}d${tipo}${fijo ? ` + ${fmt(fijo)}` : ''}`;
  }
  // Con qué puede atacar (armas con daño, no rotas), por mano.
  function armasEquipadasConDano(S){
    const manos = asignarManos(S);
    return (S.inventario || [])
      .filter(i => i.equipado && !FichaCalculo.itemRoto(i) && !(Combatiente.equipoFueraPorForma && Combatiente.equipoFueraPorForma(S, i)) && esMano(i.tipoItem) && armaDanoTxt(i))   // (🐺 transformado: solo su arma natural)
      .map(i => ({item: i, mano: manos.get(i.id) || null}))
      .sort((a, b) => (a.mano || 99) - (b.mano || 99));
  }
  // Con qué puede parriar: cualquier arma o escudo equipado (no roto), tenga o no daño.
  function armasYEscudosParaParry(S){
    const manos = asignarManos(S);
    return (S.inventario || [])
      .filter(i => i.equipado && !FichaCalculo.itemRoto(i) && !(Combatiente.equipoFueraPorForma && Combatiente.equipoFueraPorForma(S, i)) && esMano(i.tipoItem) && !i.orbe && !(i.especial && i.tipoItem !== 'arma_2m') && !i.armaDeRango)   // una varita o un orbe no parrean (2026-10-05; toda varita, 2026-10-10; un báculo a dos manos sí); un arma de rango tampoco (arco 2026-10-09, toda 2026-10-10)
      .map(i => ({item: i, mano: manos.get(i.id) || null}))
      .sort((a, b) => (a.mano || 99) - (b.mano || 99));
  }

  /* ---------- Los stats de cada arma ---------- */
  const esArmaEnMano = (S, id) => (S.inventario || []).some(i => i.id === id && i.equipado && esMano(i.tipoItem) && esArma(i.tipoItem));
  const esEnMano = (S, id) => (S.inventario || []).some(i => i.id === id && i.equipado && esMano(i.tipoItem));
  // PdG al atacar con un arma: no cuentan los bonos de PdG que vienen de OTRA arma equipada.
  function pdgParaArma(S, arma, c){
    c = calc(S, c);
    const excluidos = (c.mods.pdg || []).filter(m => m.itemId && m.itemId !== (arma && arma.id) && esArmaEnMano(S, m.itemId));
    const extra = Combatiente.pdgExtraArma(st => c.final[st], arma);   // guantes: PdG con esa familia de armas o a distancia (2026-10-05)
    if(!excluidos.length || Number.isNaN(c.final.pdg)) return {valor: c.final.pdg + extra, excluidos: [], extra};
    return {valor: c.base.pdg + c.modTotal.pdg - excluidos.reduce((a, m) => a + m.val, 0) + extra, excluidos, extra};
  }
  // El valor de un stat usando ESA arma: no cuentan los bonos de otra arma; para Parry y Bloqueo, tampoco los de un escudo que
  // no es con el que se para (P129, "cada uno con lo suyo").
  const STATS_DEFENSA_POR_ITEM = ['parry', 'bloqueo'];
  const STATS_FAMILIA = ['dmg', 'bloqueo', 'critpot', 'pdgopor', 'pdgcontra'];
  function statParaArma(S, statId, arma, c){
    c = calc(S, c);
    // 🔨 Parry con esa familia de armas (Maestría en armas pesadas, 2026-11-20): solo al parar con un arma de ese Tipo, nunca con un escudo.
    // ⚔ Las otras maestrías (2026-11-20): lo que suma la familia de ESA arma al daño, al Bloqueo, al Crítico potente y al PdG de oportunidad / contraataque.
    const fam = statId === 'parry' ? parryExtra(S, arma, c) : STATS_FAMILIA.includes(statId) ? Combatiente.extraFamilia(st => c.final[st], statId, arma || {tipoDado: TIPO_SIN_ARMA, sinArma: true}) : 0;   // (sin arma, el puño: P260 (4))
    const deOtro = STATS_DEFENSA_POR_ITEM.includes(statId) ? id => esEnMano(S, id) : id => esArmaEnMano(S, id);
    const excluidos = (c.mods[statId] || []).filter(m => m.itemId && m.itemId !== (arma && arma.id) && deOtro(m.itemId));
    if(!excluidos.length || Number.isNaN(c.final[statId])) return c.final[statId] + fam;
    return c.base[statId] + c.modTotal[statId] - excluidos.reduce((a, m) => a + m.val, 0) + fam;
  }
  // El Parry de más con ESA arma por su familia (parryt10): 0 con un escudo, sin arma o con otro Tipo.
  const parryExtra = (S, arma, c) => Combatiente.parryExtraArma(st => calc(S, c).final[st], arma);
  // ⚔⚔ El Dmg al pegar con ESA arma (dueño, 2026-11-07: los bonos de ataque de un arma, solo con esa): sin los bonos de daño de la otra arma.
  const dmgParaArma = (S, arma, c) => { const v = statParaArma(S, 'dmg', arma, c); return Number.isNaN(v) ? 0 : v; };
  // El Bloqueo: tu Bloqueo (de Fuerza, con su equipo) MÁS el peso del arma o escudo; esa suma es el dado.
  const bloqueoValor = (S, arma, c) => statParaArma(S, 'bloqueo', arma, c) + (arma ? num(arma.peso) : 0);
  // Hasta dónde llega: de rango, su Rango (mínimo 1); cuerpo a cuerpo, 1 + lo que el arma sume al Rango.
  function alcanceDeArma(S, arma, c){
    if(arma && arma.armaDeRango){ const v = statParaArma(S, 'rng', arma, c); return Number.isNaN(v) ? 0 : Combatiente.alcanceArmaRango(arma, v, calc(S, c).final.fue); }   // la honda: el promedio con la Fuerza
    const bono = arma ? (arma.mods || []).filter(m => m.stat === 'rng').reduce((a, m) => a + num(m.val), 0) : 0;
    return 1 + Math.max(0, Math.round(bono));
  }
  // Lo que se muestra en los botones de combate: la fórmula de cada tirada (con las mitades de Pajaritos/Lisiado…).
  function formulasCombate(S, c){
    c = calc(S, c);
    const fPdg = formulaParaValor(c.final.pdg), fEva = formulaParaValor(c.final.eva), fParry = formulaParaValor(c.final.parry), fBloqueo = formulaParaValor(c.final.bloqueo);
    const armas = (S.inventario || []).filter(i => i.equipado && esMano(i.tipoItem) && esArma(i.tipoItem));
    const danio = armas.length === 1 ? armaDanoTxt(armas[0], dmgParaArma(S, armas[0], c)) : armas.length > 1 ? 'elegís arma' : 'sin arma equipada';
    const conMit = (f, id) => f ? f.formula + ' ÷2'.repeat(Combatiente.mitadesDeTirada(S.efectos, id)) : '';
    return {pdg: conMit(fPdg, 'pdg'), eva: conMit(fEva, 'eva'), parry: conMit(fParry, 'parry'), bloqueo: fBloqueo ? fBloqueo.formula : '', danio};
  }

  /* ---------- Atacar: cada arma paga su primer ataque del turno (regla del motor común) ---------- */
  const claveAtaque = arma => arma ? arma.id : 'sin-arma';
  const tipoAtaque = arma => arma ? (num(arma.tipoDado) || 8) : TIPO_SIN_ARMA;
  // El daño de un ataque sin arma (provisorio, P150): 1 dado del Tipo sin arma + Dmg. Antes no había, y el duelo quedaba «Tirando…».
  const danoSinArmaTxt = dmg => `1d${TIPO_SIN_ARMA}${num(dmg) ? ` + ${fmt(num(dmg))}` : ''}`;
  const ataquesConArma = (S, arma) => num((S.ataquesArma || {})[claveAtaque(arma)]);
  // Llega cargada (2026-10-10): el primer disparo del turno es gratis si con esa arma no disparó el turno anterior (S.descargadas, ficha-mantenimiento).
  const costoAtaqueSinSac = (S, arma) => Math.max(0, Combatiente.conExtenuado(S.efectos, costoAtaque0(S, arma)) - (arma && arma.armaDeRango ? Combatiente.acelerado(S.efectos) : 0));   // + Extenuado, − Acelerado (2026-10-12)
  // 🔥 − lo que paga la bolsa de Sacadito (Warrior, 2026-12-12), si es con la misma arma.
  const costoAtaque = (S, arma) => { const b = costoAtaqueSinSac(S, arma); return b - Combatiente.sacaditoCubre(S.efectos, claveAtaque(arma), b); };
  const costoAtaque0 = (S, arma) => Combatiente.cargadaGratis(arma, ataquesConArma(S, arma), arma && (S.descargadas || {})[claveAtaque(arma)]) ? 0 : Math.max(0, Combatiente.costoConAhorro(Combatiente.costoAtaque(tipoAtaque(arma), ataquesConArma(S, arma), arma), arma, ataquesConArma(S, arma), st => calc(S).final[st])   // − ahorroNitros del arma en el primero
    - Combatiente.ahorroArco(arma, ataquesConArma(S, arma), arma && (S.descargadas || {})[claveAtaque(arma)], arma && (S.ataquesArma || {})['pego:' + claveAtaque(arma)]));   // Flecha en la cuerda / Encadenar (2026-10-11)
  // Ataque de oportunidad y contraataque: siempre lo de un primer ataque, y no cuentan como ataque del turno (oportunidad: gratis si el arma es oporGratis).
  // S (opcional): con quien ataca, sus guantes que abaratan la oportunidad o el contraataque (2026-10-05).
  const costoAtaqueEspecial = (arma, tipo, S) => { const c = Math.max(0, Combatiente.costoEspecial(tipoAtaque(arma), arma, tipo) - (S ? Combatiente.ahorroEspecial(tipo, st => calc(S).final[st]) : 0)); return S ? Combatiente.conExtenuado(S.efectos, c) : c; };   // + Extenuado
  // Cuenta un ataque con esa arma (el próximo ya paga el Tipo completo). Devuelve si era el primero con ella.
  function registrarAtaque(S, arma){
    const primero = ataquesConArma(S, arma) === 0;
    Combatiente.sacaditoGastar(S.efectos, claveAtaque(arma), costoAtaqueSinSac(S, arma), arma ? arma.nombre : 'sin arma');   // 🔥 Sacadito (antes de contarlo)
    S.ataquesTurno = num(S.ataquesTurno) + 1;
    S.ataquesArma = {...(S.ataquesArma || {}), [claveAtaque(arma)]: ataquesConArma(S, arma) + 1};
    if(arma && arma.armaDeRango) Combatiente.gastarAcelerado(S.efectos);   // Acelerado: lo gasta este disparo
    return primero;
  }

  // Lo contrario (2026-10-15, un duelo cancelado que no cuenta como ataque): vuelve a como estaba antes de registrarlo.
  function desregistrarAtaque(S, arma){
    S.ataquesTurno = Math.max(0, num(S.ataquesTurno) - 1);
    const k = claveAtaque(arma), n = Math.max(0, ataquesConArma(S, arma) - 1);
    Combatiente.sacaditoDevolver(S.efectos, k);   // 🔥 Sacadito: vuelve a la bolsa lo que había pagado
    if(arma && arma.armaDeRango && Combatiente.devolverAcelerado) Combatiente.devolverAcelerado(S.efectos);   // ⏩ Acelerado: vuelve (P469, 2026-12-13)
    S.ataquesArma = {...(S.ataquesArma || {})};
    if(n) S.ataquesArma[k] = n; else delete S.ataquesArma[k];
  }
  /* ⚔ Una habilidad «como un ataque» cancelada que no cuenta (2026-11-29, cola): lo que cobró lo anotó `Duelo.pagoHab` con `ataque: 1` y el arma
     (`armaId`, '' = sin arma); se descuenta ese ataque, como un duelo cancelado (desregistrarAtaque). → si lo descontó. */
  function devolverAtaqueDeHab(S, p){
    if(!S || !p || !(num(p.ataque) > 0)) return false;
    const arma = p.armaId ? (S.inventario || []).find(x => x && x.id === p.armaId) || null : null;
    if(p.armaId && !arma) return false;
    if(!(ataquesConArma(S, arma) > 0) && !(num(S.ataquesTurno) > 0)) return false;
    desregistrarAtaque(S, arma);
    return true;
  }

  return {desregistrarAtaque, devolverAtaqueDeHab, TIPO_SIN_ARMA, danoSinArmaTxt, esArma, esMano, asignarManos, armaDanoTxt, armasEquipadasConDano, armasYEscudosParaParry,
    esArmaEnMano, esEnMano, pdgParaArma, STATS_DEFENSA_POR_ITEM, statParaArma, parryExtra, dmgParaArma, bloqueoValor, alcanceDeArma, formulasCombate,
    claveAtaque, tipoAtaque, ataquesConArma, costoAtaque, costoAtaqueEspecial, registrarAtaque};
})();
