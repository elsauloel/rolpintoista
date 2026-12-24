/* =========================================================
   INV-CALCULO — las reglas de una invocación, fuera de la ficha (paso 4, etapa 4e, tanda 1 de docs/plan-paso4-etapa4.md,
   2026-10-01)
   Lo que antes vivía en ficha-personaje/js/04-invocaciones.js (el "motor de stats" de una invocación), copiado tal cual con la
   invocación (`inv`) como parámetro: stats con equipo y estados, Defensa, críticos, No2 máximo, con qué para, Bloqueo, costos de
   atacar y de las habilidades, daño del arma, el HP máximo por Constitución y `migrar` (rellena lo que les falta a las viejas).
   La ficha lo usa con sus nombres de siempre (invStatValor…); el mapa, para la Botonera nueva de una invocación.
   Necesita comun/combatiente.js, ficha-calculo.js (GRUPOS, slotDe), ficha-resumen.js (invFuentesEquipo, invModTotal,
   invNitrosMax) y ficha-botonera.js (modoHab), que se usan recién al llamar.
   ========================================================= */
const InvCalculo = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n*100)/100;
  const GRUPOS = FichaCalculo.GRUPOS;
  const slotDe = t => FichaCalculo.slotDe(t);

  const IT2_INV = {
    nitrosHabilidad: 1,             // costo por defecto de una habilidad (el de atacar es Combatiente.costoAtaque)
  };
  const ATTR_IDS_INV = ['con','fue','agl','des','esp'];
  // Stats secundarios de una invocación: los mismos que un PJ (GRUPOS),
  // salvo Hp.Max/No2 (ya se ven en las barras) y Crg.Max/SP/SP Regen (no aplican).
  const INV_STAT_EXCLUIR = ['hpmax','nitros','crgmax','sp','spregen', ...Combatiente.SOLO_BONO];   // (los bonos de regla no son stats secundarios, 2026-10-20)
  const INV_DERIVADOS_POR_ATTR = Object.fromEntries(GRUPOS.map(g => [g.id, g.derived.filter(d => !INV_STAT_EXCLUIR.includes(d.id))]));
  const INV_STAT_ATTR = Object.fromEntries(GRUPOS.flatMap(g => g.derived.map(d => [d.id, g.id])));
  // Mismo criterio que STATS_CON_TIRADA en la Botonera de la ficha: los 5
  // atributos base + los secundarios que no tienen ya su propio botón en Combate.
  const INV_STATS_TIRADA_IDS = ['con','fue','agl','des','esp','resmg','rescc','ini','pdgmg','dmgesp','resm','pdg','eva','parry','bloqueo'];   // (los cuatro últimos, sueltos: N14)
  // Stats que puede tirar una habilidad (incluye PdG, Bloqueo y Parry, que
  // en la Botonera ya tienen su propio botón de Combate y por eso no están
  // en INV_STATS_TIRADA_IDS) — mismos que ofrece gm-tools para un creep.
  const INV_STATS_HAB = ['resmg','rescc','bloqueo','eva','ini','pdg','parry','pdgmg','dmgesp','resm'];

  function fuentesEquipo(inv, statId, pieza){ return FichaResumen.invFuentesEquipo(inv, statId, pieza); }   // comun/ficha-resumen.js
  function modTotal(inv, statId, pieza){ return FichaResumen.invModTotal(inv, statId, pieza); }
  // Cada fuente (equipo o estado activo) que le suma a un stat, con su valor
  // — para la 🔍 (de dónde sale cada tirada).
  function aportesMod(inv, statId, pieza){
    const out = [];
    fuentesEquipo(inv, statId, pieza).forEach(it => {
      const v = (it.mods||[]).filter(m => m.stat === statId).reduce((a, m) => a + num(m.val), 0);
      if(v) out.push({nombre: it.nombre || '(sin nombre)', val: v});
    });
    (inv.estados||[]).forEach(es => {
      if(es.activo === false) return;
      const stacks = Math.max(1, num(es.stacks)||1);
      const v = (es.mods||[]).filter(m => m.stat === statId).reduce((a, m) => a + num(m.val) * stacks, 0);
      if(v) out.push({nombre: es.nombre || '(sin nombre)', val: v});
    });
    (inv.pasivas||[]).forEach(p => {   // (2026-10-16)
      const c = Math.max(1, Math.round(num(p && p.compras)) || 1), v = Combatiente.modsPasiva(p).filter(m => m.stat === statId).reduce((a, m) => a + num(m.val) * c, 0);
      if(v) out.push({nombre: (p.nombre || '(sin nombre)') + (c > 1 ? ' ×' + c : ''), val: v});
    });
    return out;
  }
  // La vida que recuperan sus pasivas por turno (Regeneración…), con sus compras (2026-10-16, como un creep: CreepCalculo.regenPasivas).
  const regenPasivas = inv => (inv.pasivas||[]).reduce((a, p) => a + num(p && p.regenHp) * Math.max(1, Math.round(num(p && p.compras)) || 1), 0);
  function estadosArmadura(inv){
    const activos = (inv.estados||[]).filter(e => e.activo !== false);
    return {rota: activos.filter(e => e.armaduraRota).reduce((a, e) => a + Math.max(1, num(e.stacks) || 1), 0)};
  }
  function aporteArmadura(inv, statId){
    return Combatiente.equipoPuesto(inv).filter(it => slotDe(it.tipoItem) === 'armadura')
      .reduce((a,it) => a + (statId === 'def' ? num(it.def) : (it.mods||[]).filter(m=>m.stat===statId).reduce((s,m)=>s+num(m.val),0)), 0);
  }
  function defensaEfectiva(inv){
    const {arruinada, rota} = estadosArmadura(inv);
    let v = num(inv.defensa) + (num(inv.equipoVivo) >= 1 ? Combatiente.defDeEquipo(inv) : 0);   // 🛡 la base + lo equipado (paso 3)
    if(arruinada) v -= aporteArmadura(inv, 'def');
    // Bonos de Defensa de los estados (ej. «−2 Defensa», Piel de escoria): se suman por stack, igual que en los creeps y los
    // personajes (2026-10-01; antes una invocación los ignoraba). Armadura rota no: su −1 ya se cuenta abajo, por acumulación.
    (inv.estados || []).forEach(es => { if(es.activo === false || es.armaduraRota) return; const st = Math.max(1, num(es.stacks) || 1); (es.mods || []).forEach(m => { if(m.stat === 'def') v += num(m.val) * st; }); });
    v -= rota;  // Armadura rota: -1 por cada acumulación
    return Math.max(0, v);
  }
  function critEfectivo(inv, i){
    const {arruinada} = estadosArmadura(inv);
    let v = num(inv.crit[i]) + (num(inv.equipoVivo) >= 1 ? Combatiente.critDeEquipo(inv, i) : 0);   // 🛡 la base + lo equipado (paso 3; antes el equipo no le sumaba)
    if(arruinada) v -= aporteArmadura(inv, 'tipo'+(i+1));
    // + lo que dan los estados (Endurecido…, 2026-10-12)
    (inv.estados || []).forEach(es => { if(es && es.activo !== false) (es.mods || []).forEach(m => { if(m.stat === 'tipo' + (i + 1)) v += num(m.val) * Math.max(1, num(es.stacks) || 1); }); });
    return v;
  }
  function estadoActivo(inv, flag){
    return (inv.estados || []).some(e => e.activo !== false && e[flag]);
  }
  function statValor(inv, statId, pieza){   // pieza: con qué ataja (Parry/Bloqueo), su id, nombre o el ítem (2026-11-07)
    if(Combatiente.SOLO_BONO.includes(statId)) return modTotal(inv, statId);   // bonos de regla: no salen de la Destreza (2026-10-20; antes el duelo se la sumaba al crítico)
    const attr = INV_STAT_ATTR[statId] || statId;
    let v = num(inv[attr]) + modTotal(inv, attr);
    if(statId !== attr) v += modTotal(inv, statId, pieza);
    return v;
  }
  function nitrosMax(inv){ return FichaResumen.invNitrosMax(inv); }
  // Nitros de una habilidad: un número, o "ATAQUE" = lo que le cuesta un
  // ataque con su arma (Tipo ÷ 2 el primero del turno) y cuenta como ese ataque.
  function habAtaque(h){ return String((h && h.nitrosCosto) ?? '').trim().toUpperCase() === 'ATAQUE'; }
  // Parry y Bloqueo de una invocación (2026-09-24), igual que un creep: el Parry cuesta 1 No2 (2026-09-26); el Bloqueo = su Bloqueo + el Peso de su arma.
  // 🗡 Su arma: por la puerta única (Combatiente.armaEnMano, docs/plan-inventario-creeps.md), nunca por los campos arma* sueltos.
  const armaDe = inv => Combatiente.armaEnMano(inv);
  function pesoArma(inv){ return armaDe(inv).peso; }
  // Con qué para la invocación (Parry y Bloqueo): su arma si no es natural, si no un escudo de su equipo; null = no puede
  // (regla del dueño 2026-09-30, comun/combatiente.js — la misma que personajes y creeps). El Bloqueo suma el peso de eso.
  // o.soloEscudo: contra un disparo, solo un escudo (2026-10-09). Con un arco no se parrea.
  function defensa(inv, o){
    if(!inv) return null;
    if(o && o.nombre){ const x = defensas(inv, o).find(d => d.nombre === o.nombre || (d.id && d.id === o.nombre)); if(x) return x; }   // 🛡 con la que eligió (2026-11-03; por nombre o id)
    const a = armaDe(inv);
    return Combatiente.armaParaDefensa({arma: a.nombre ? {nombre: a.nombre, peso: a.peso} : null, natural: a.natural,
      arco: a.armaDeRango, soloEscudo: !!(o && o.soloEscudo),
      escudos: Combatiente.piezasParaParry(Combatiente.puestoSinArma(inv), slotDe, it => num(it.peso))});   // un báculo sí, un orbe no (2026-10-17)
  }
  // 🛡 Todo con lo que puede hacer Parry (2026-11-03, dueño: las mismas reglas para todos: con un arma o un escudo). El primero, el de siempre.
  function defensas(inv, o){
    if(!inv) return [];
    const a = armaDe(inv), solo = !!(o && o.soloEscudo), lista = [];
    if(a.nombre && !a.natural && !a.armaDeRango && !solo) lista.push({nombre: a.nombre, peso: a.peso});
    Combatiente.piezasParaParry(Combatiente.puestoSinArma(inv), slotDe, it => num(it.peso))
      .filter(e => e && e.nombre && !e.natural && (!solo || e.escudo !== false) && !lista.some(x => x.nombre === e.nombre)).forEach(e => lista.push(e));
    if(!lista.length){ const d = defensa(inv, {soloEscudo: solo}); if(d) lista.push(d); }
    // el id de la pieza (para que el duelo distinga «Parry con el arma» de «Parry con el escudo» y el Desarmar sepa qué se cae)
    return lista.map(x => { const it = (inv.equipo || []).find(e => e && e.nombre === x.nombre && e.equipado !== false); return it && it.id ? {...x, id: it.id} : x; });
  }
  function bloqueoValor(inv, con){ const d = defensa(inv, con ? {nombre: con} : undefined); return statValor(inv, 'bloqueo', d && (d.id || d.nombre)) + (d ? num(d.peso) : 0) + famExtra(inv, 'bloqueo', Combatiente.piezaDeDefensa(inv, d)); }   // sus bonos de Bloqueo, solo los de esa pieza (2026-11-07)
  // 🛡 El Parry con una pieza puntual (dueño, 2026-11-07). Sin `con`, la de siempre.
  function parryValor(inv, con){ const d = defensa(inv, con ? {nombre: con} : undefined); return statValor(inv, 'parry', d && (d.id || d.nombre)) + parryExtra(inv, con); }
  // 🔨 El Parry de más por la familia del arma con que para (Maestría en armas pesadas, 2026-11-20): solo con un arma de ese Tipo, no con un escudo.
  function parryExtra(inv, con){ const d = defensa(inv, con ? {nombre: con} : undefined); return Combatiente.parryExtraArma(st => modTotal(inv, st), Combatiente.piezaDeDefensa(inv, d)); }
  // El PdG de más por la familia del arma en la mano o a distancia (pdgt4/6/8/10, pdgdist; guantes y Maestría en armas pesadas).
  function pdgExtra(inv){ return Combatiente.pdgExtraArma(st => modTotal(inv, st), Combatiente.armaEnMano(inv)); }
  // ⚔ Lo que suma la familia del arma (las maestrías, 2026-11-20; Combatiente.extraFamilia): `pieza` = con qué (por defecto, el arma en la mano).
  function famExtra(inv, cual, pieza){ return Combatiente.extraFamilia(st => modTotal(inv, st), cual, pieza === undefined ? armaDe(inv) : pieza); }
  function costoAtaque(inv){ return Combatiente.conExtenuado(inv.estados, costoAtaque0(inv)); }   // + Extenuado (2026-10-12)
  // ⚔⚔ Con dos armas (dueño, 2026-11-07: «para todo», como los creeps): cada arma paga su propio primer ataque (Combatiente.ataquesConArmaCreep).
  function costoAtaque0(inv){ const a = armaDe(inv), hechos = Combatiente.ataquesConArmaCreep(inv); if(Combatiente.cargadaGratis(a, hechos, inv.descargada)) return 0; return Math.max(0, Combatiente.costoConAhorro(Combatiente.costoAtaque(a.tipoDado, hechos, a), a, hechos, st => modTotal(inv, st)) - Combatiente.ahorroArco(a, hechos, inv.descargada, inv.ultimoPego)); }
  // Lo que costaría atacar con un arma puntual (un «Atacar con…» por arma).
  function costoAtaqueCon(inv, armaId){ return costoAtaque({...inv, armaActiva: armaId}); }   // regla común (comun/combatiente.js)   // + Flecha en la cuerda / Encadenar (2026-10-11)
  function costoNitrosHab(inv, h){ const c = Combatiente.costoNitrosHab(h, () => costoAtaque(inv), IT2_INV.nitrosHabilidad); return String((h && h.nitrosCosto) ?? '').trim().toUpperCase() === 'ATAQUE' ? c : Combatiente.conExtenuado(inv.estados, c); }   // + Extenuado
  function costoHabTxt(inv, h){
    const n = costoNitrosHab(inv, h);
    if(habAtaque(h)) return `${fmt(n)} No2 (como un ataque)`;
    if(/x/i.test(String((h && h.nitrosCosto) ?? ''))) return 'X No2 (elegís cuántos)';   // 💧 el Duende aguatero (InvHabilidades.costoX)
    return n ? `${fmt(n)} No2` : 'sin costo';
  }
  // ¿Se puede usar ahora? La regla común (P133): cooldown, No2 y vida (una 📣 manual no cobra nada).
  function bloqueoHab(inv, h){ return Combatiente.bloqueoHab(h, {modo: FichaBotonera.modoHab(h), nitros: inv.nitros, costo: costoNitrosHab(inv, h), hp: inv.hp}); }
  // Hasta dónde llega su ataque: cuerpo a cuerpo, 1; con un arma de rango, su alcance (con el Rango de la invocación).
  // (🌱 cuerpo a cuerpo, 1 más lo que el arma sume a «rng»: el Tentáculo de la Raíz llega a 2, P474)
  const alcance = inv => { const a = Combatiente.armaEnMano(inv); return a.armaDeRango ? Combatiente.alcanceArmaRango(a, statValor(inv, 'rng'), statValor(inv, 'fue')) : 1 + Math.max(0, Math.round((a.mods || []).filter(m => m && m.stat === 'rng').reduce((s, m) => s + (Number(m.val) || 0), 0))); };
  function danoTxt(inv, extra){
    const a = armaDe(inv);
    const dados = a.peso + a.danoAmplificado;
    const tipo = a.tipoDado;
    const fijo = a.danoFijo + Combatiente.dmgDelArma(a, num(extra)) + famExtra(inv, 'dmg');   // cuerpo a cuerpo el Dmg entero; un arco, la mitad; otra de rango, nada · + la maestría de su arma (2026-11-20)
    return `${dados}d${tipo}${fijo?` + ${fmt(fijo)}`:''}`;
  }
  function ataqueTxt(inv){
    return danoTxt(inv, statValor(inv, 'dmg'));
  }
  function modsAfectanHp(mods){
    return (mods || []).some(m => m.stat === 'con' || m.stat === 'hpmax');
  }
  // Recalcula hpMax = con*5 + mods de Hp.Max (con efectivo, equipo y estados
  // incluidos, igual que la ficha y los creeps). Si estaba lleno, sigue
  // lleno con el nuevo máximo; si no, solo se recorta si se pasa.
  // ❤ (2026-11-29, P386 la B) Lo que cambió por un ESTADO (Hp.Max o Con) sube o baja también la vida, lo mismo (Combatiente.vidaTrasMax, con
  // `vidaEst` = lo que su vida ya trae sumado por los estados; null = no se sabe todavía: como antes).
  // `o.equipo` (P448 la C, 2026-12-03): el cambio es por una pieza que se puso o se sacó → la vida no sube; si se pasa, se recorta.
  function actualizarHpMaxPorCon(inv, o){
    const conEfectivo = num(inv.con) + modTotal(inv, 'con');
    const nuevoHpMax = Math.max(0, conEfectivo * 5 + modTotal(inv, 'hpmax'));
    const viejo = num(inv.hpMax), ahora = vidaEstDe(inv), antes = vidaEstValida(inv.vidaEst);
    const dEst = antes ? vidaEstValor(ahora) - vidaEstValor(antes) : null;
    inv.hp = Combatiente.vidaTrasMax(inv.hp, viejo, dEst, nuevoHpMax - viejo - (dEst || 0), o);
    inv.hpMax = nuevoHpMax;
    inv.vidaEst = ahora;
  }
  function modDeEstados(x, stat){
    const sin = {...x, estados: (x.estados || []).filter(e => !Combatiente.cuentaParaVida(e))};
    return modTotal(x, stat) - modTotal(sin, stat);
  }
  function vidaEstDe(x){ return {con: modDeEstados(x, 'con'), hp: modDeEstados(x, 'hpmax')}; }
  const vidaEstValor = v => num(v && v.con) * 5 + num(v && v.hp);
  const vidaEstValida = v => v && typeof v === 'object' && Number.isFinite(Number(v.con)) && Number.isFinite(Number(v.hp)) ? v : null;
  /* ❤ El lugar común de las invocaciones (P386 la B): si lo que los estados le suman al máximo cambió desde la última vez (vino un estado de Hp.Max
     o de Con, o se fue —por turnos, a mano, al volver—), recalcula el máximo y la vida con `actualizarHpMaxPorCon`. Sin anotación previa, solo
     anota. Lo llama el guardado del personaje dueño (FichaCalculo.vidaEstadosAlDia). → true si cambió algo. */
  function vidaEstadosAlDia(inv){
    if(!inv || typeof inv !== 'object') return false;
    const ahora = vidaEstDe(inv), antes = vidaEstValida(inv.vidaEst);
    if(!antes){ inv.vidaEst = ahora; return false; }
    if(num(antes.con) === ahora.con && num(antes.hp) === ahora.hp) return false;
    const hp0 = num(inv.hp), max0 = num(inv.hpMax);
    actualizarHpMaxPorCon(inv);
    return num(inv.hp) !== hp0 || num(inv.hpMax) !== max0;
  }

  /* 🐝 Invocar (2026-11-20, dueño, con las abejas de Bizzante: «aparecían con menos HP que el máximo, algo así como el 75 %»): una invocación que
     entra al juego —sea con el botón «Invocar» de la ficha o con una habilidad que invoca— aparece **nueva**: la vida y los No2 llenos, sus turnos
     de duración completos y los cooldowns de sus habilidades en cero. Antes el botón «Invocar» de la ficha no tocaba la vida: la abeja volvía con
     la que le había quedado la última vez (herida, o en 0 si había muerto). No hay regla que diga que vuelve lastimada. Los estados no se tocan.
     Es EL lugar común: quien invoque algo tiene que pasar por acá. */
  function invocar(inv){
    if(!inv) return inv;
    inv.activa = true;
    inv.cooldownActual = num(inv.cooldown);
    delete inv.turnosAgotados;   // ⏳ (2026-10-30)
    delete inv.desinvocada;   // 💤 la desinvocó su invocador (el mantenimiento del Summoner)
    delete inv.caida;   // ☠ vuelve de pie: la próxima caída la limpia de nuevo (Combatiente.caerInvLimpio)
    if(num(inv.hpMax) > 0) inv.hp = num(inv.hpMax);
    inv.vidaEst = vidaEstDe(inv);   // ❤ la vida llena ya trae lo de sus estados (P386 la B)
    inv.nitros = nitrosMax(inv);
    (inv.habilidades || []).forEach(x => { if(x) x.cdActual = 0; });
    return inv;
  }

  /* 🐾 Las criaturas del Summoner (2026-12-06, dueño: «cuando terminemos un skill se cargue para que alguien que entra hoy al juego pueda cargar el
     skill y ya esté automatizado»). Una habilidad de clase con `invocaPlantilla` (comun/skills-clase.js: la criatura con sus stats, su arma, sus
     habilidades y sus marcas) trae su invocación: `plantillaDeHab(S, h)` la crea en «Invocaciones» (dormida, `activa: false`) y la une a la habilidad
     (`h.invoca = {invId}`, el mismo campo de una habilidad que invoca); si ya está, la devuelve. La llaman la ficha al sumar la habilidad y
     FichaAcciones.invocarConHab al usarla (por si se sumó por otro lado: el asistente de personaje nuevo). Todas usan el Especial del summoner
     (`espInvocador`: `espDelInvocador`, al crearla, al invocarla y al empezar el turno del dueño). */
  const idNuevo = () => 'inv-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function espDelInvocador(S, inv){
    if(!S || !inv || !inv.espInvocador) return false;
    let v = NaN;
    try{ if(typeof FichaCalculo !== 'undefined') v = num(FichaCalculo.calcular(S).final.esp); }catch(e){}
    if(!Number.isFinite(v)) return false;
    // 🐝 (2026-12-08, las abejas de Bizzante: «el stat pasa a ser igual al Especial de quien lo invoca») `statEspInvocador`: otro atributo que
    // también toma ese valor (con la Constitución, la vida sigue: actualizarHpMaxPorCon).
    const st = ['con', 'fue', 'agl', 'des'].includes(inv.statEspInvocador) ? inv.statEspInvocador : '';
    if(num(inv.esp) === v && (!st || num(inv[st]) === v)) return false;
    inv.esp = v;
    if(st){ inv[st] = v; if(st === 'con') actualizarHpMaxPorCon(inv); }
    return true;
  }
  function plantillaDeHab(S, h){
    if(!S || !h || !h.invocaPlantilla) return null;
    const lista = S.invocaciones = Array.isArray(S.invocaciones) ? S.invocaciones : [];
    const ya = h.invoca && h.invoca.invId && lista.find(i => i && i.id === h.invoca.invId);
    if(ya) return ya;
    const pl = structuredClone(h.invocaPlantilla);
    const inv = Object.assign({id: idNuevo(), nombre: h.nombre || 'Invocación', imagen: '', color: '#8FB84F', activa: false, cooldown: 0, cooldownActual: 0,
      hp: 0, hpMax: 0, spd: 0, con: 1, fue: 1, agl: 1, des: 1, esp: 1, ataquesTurno: 0, defensa: 0, equipo: [], crit: [0, 0, 0, 0, 0], habilidades: [],
      estados: [], notas: ''}, pl, {espInvocador: true, deHabClase: h.habClaseId || h.id || ''});
    inv.equipo = (inv.equipo || []).map(x => ({...x, id: idNuevo()}));
    inv.habilidades = (inv.habilidades || []).map(x => ({...x, id: idNuevo()}));
    inv.estados = (inv.estados || []).map(x => ({...x, id: idNuevo()}));
    migrar(inv);
    espDelInvocador(S, inv);
    actualizarHpMaxPorCon(inv);
    inv.hp = num(inv.hpMax);
    inv.nitros = nitrosMax(inv);
    lista.push(inv);
    h.invoca = {invId: inv.id};
    return inv;
  }

  /* ⬆ La habilidad subió (o bajó) de nivel (P474, 2026-12-14): la tarjeta que ya tenía toma los números de la plantilla nueva (atributos, Defensa,
     crítico, el bono de las picaduras); lo demás de la tarjeta (su vida actual, su equipo, sus estados) queda. → la tarjeta, o null. */
  function plantillaAlDia(S, h, viejo){
    if(S && h && !h.invoca && viejo && viejo.invoca) h.invoca = structuredClone(viejo.invoca);   // (la copia del otro nivel no trae el vínculo)
    if(!S || !h || !h.invocaPlantilla || !h.invoca || !h.invoca.invId) return null;
    const inv = (S.invocaciones || []).find(i => i && i.id === h.invoca.invId);
    if(!inv) return null;
    const pl = h.invocaPlantilla;
    ['fue', 'con', 'des', 'agl', 'defensa', 'picaBono'].forEach(k => { if(pl[k] !== undefined) inv[k] = pl[k]; else if(k === 'picaBono') delete inv[k]; });
    if(Array.isArray(pl.crit)) inv.crit = pl.crit.slice(0, 5);
    migrar(inv);
    actualizarHpMaxPorCon(inv);
    inv.nitros = Math.min(num(inv.nitros), nitrosMax(inv));
    return inv;
  }

  // Rellena campos que invocaciones viejas (guardadas antes de esta
  // actualización) no tienen, para que el resto del código no se tope con
  // undefined. Convierte Acciones/Movimiento (viejo) a No2, igual que ya
  // se hizo en la ficha y en los creeps con la Iteración 2.
  function migrar(inv){
    const crit = Array.isArray(inv.crit) ? inv.crit.map(v=>num(v)) : [];
    while(crit.length < 5) crit.push(0);
    inv.crit = crit.slice(0, 5);
    inv.equipo = Array.isArray(inv.equipo) ? inv.equipo : [];
    inv.estados = Array.isArray(inv.estados) ? inv.estados : [];
    inv.habilidades = Array.isArray(inv.habilidades) ? inv.habilidades : [];
    inv.pasivas = Array.isArray(inv.pasivas) ? inv.pasivas : [];   // (2026-10-16) como las de un creep; la que da un estado lo mantiene puesto
    Combatiente.pasivasAlDia(inv.pasivas);   // 💨 la Prisa vieja → +5 a Iniciativa (2026-11-20)
    if(typeof estadosPresetFicha === 'function') Combatiente.sincronizarEstadosDePasivas(inv.estados, inv.pasivas, estadosPresetFicha());
    if(inv.defensa === undefined) inv.defensa = 0;
    Combatiente.pasarEquipoVivo(inv, {crit: false});   // 🛡 paso 3: la Defensa del equipo en vivo (la Res. a crítico nunca se le había sumado)
    // ✨ Lo que trae es suyo: un arma invocada (D7, vtt-hexgrid/js/67). Lo que levantó del piso viene marcado `invocada: false` (o con de qué otra
    // invocación es, `invocadaDe`).
    inv.equipo.forEach(it => { if(it && it.invocada === undefined && !it.invocadaDe) it.invocada = true; });
    inv.estados = (inv.estados || []).filter(e => !Combatiente.esDesarmado(e));   // ✋ paso 5: Desarmado ya no es un estado (P217)
    if(inv.notas === undefined) inv.notas = '';
    if(inv.acc !== undefined || inv.accMax !== undefined){
      delete inv.acc; delete inv.accMax; delete inv.nitros;  // arranca lleno, abajo
    }
    inv.habilidades.forEach(h => {
      if(h.nitrosCosto === undefined) h.nitrosCosto = IT2_INV.nitrosHabilidad;
      if(h.tiradaStat === undefined) h.tiradaStat = '';
      if(h.tiradaExtra === undefined) h.tiradaExtra = '';
      if(h.cdActual === undefined) h.cdActual = 0;
      if(h.efectoNombre === undefined) h.efectoNombre = '';
    });
    if(inv.nitros === undefined || inv.nitros === null) inv.nitros = nitrosMax(inv);
    if(inv.ataquesTurno === undefined) inv.ataquesTurno = 0;
    return inv;
  }


  /* 💎 El mantenimiento de las criaturas del Summoner (2026-12-06, dueño: «cuando empiece el turno del summoner, en su resumen del inicio de turno…
     muestre cuántas invocaciones tiene y en cada una que pueda marcar si mantener pagando o desinvocar»). Una invocación con `mantenerSp: N` (lo trae
     su `invocaPlantilla`) le cuesta N SP a su dueño al empezar el turno de él; si no paga, se desinvoca (se duerme: el mapa saca su token).
     `aMantener(S)` → [{invId, nombre, sp}] las invocadas y en pie que piden mantenimiento. `spLibre(S)` → el SP que le queda. `mantenerElegir(S, lista,
     eleccion)` → {invId: 'mantener'|'desinvocar'}: lo elegido y, si no eligió, mantener mientras alcance el SP (en el orden de la lista).
     `mantenerAplicar(S, eleccion, gastar)` aplica sobre S (gastar(S, n, motivo) = el gasto de SP de siempre) → [{invId, nombre, que, sp}]: si eligió
     mantener y ya no le alcanza, la desinvoca (`sinSp: true`). */
  /* 🐑 El Anillo del pastor (dueño, 2026-12-08: «que mantener una invocación no te cueste nada mientras tengas el anillo; solo una»): la PRIMERA de sus
     invocaciones en pie que cuesta algo (SP para mantenerla o No2 para jugar su turno) cuesta `pastor` menos de cada cosa. `pastorDe(S)` → {n, invId}. */
  const enPie = i => i && i.activa !== false && !(num(i.hpMax) > 0 && num(i.hp) <= 0);
  function pastorDe(S){
    let n = 0;
    try{ if(typeof FichaCalculo !== 'undefined') n = Math.max(0, num(FichaCalculo.calcular(S).final.pastor)); }catch(e){}
    if(!(n > 0)) return {n: 0, invId: ''};
    const inv = ((S && S.invocaciones) || []).find(i => enPie(i) && (num(i.mantenerSp) > 0 || num(i.no2Invocador) > 0));
    return {n, invId: inv ? inv.id : ''};
  }
  // Lo que cuesta mantenerla / jugar su turno, con el Pastor.
  const mantenerSpDe = (S, inv, p) => { p = p || pastorDe(S); return Math.max(0, num(inv && inv.mantenerSp) - (inv && p.invId === inv.id ? p.n : 0)); };
  const no2InvocadorDe = (S, inv, p) => { p = p || pastorDe(S); return Math.max(0, num(inv && inv.no2Invocador) - (inv && p.invId === inv.id ? p.n : 0)); };
  function aMantener(S){
    const p = pastorDe(S);
    return ((S && S.invocaciones) || []).filter(i => enPie(i) && mantenerSpDe(S, i, p) > 0)
      .map(i => ({invId: i.id, nombre: String(i.nombre || 'Invocación'), sp: mantenerSpDe(S, i, p)}));
  }
  function spLibre(S){
    let v = NaN;
    try{ if(typeof FichaCalculo !== 'undefined') v = num(FichaCalculo.calcular(S).final.sp) - num(S.spGastado); }catch(e){}
    return Number.isFinite(v) ? v : 0;
  }
  function mantenerElegir(S, lista, eleccion){
    const out = {}; let libre = spLibre(S);
    (lista || aMantener(S)).forEach(x => {
      const q = eleccion && eleccion[x.invId];
      const que = q === 'mantener' || q === 'desinvocar' ? q : (libre >= x.sp ? 'mantener' : 'desinvocar');
      if(que === 'mantener') libre -= x.sp;
      out[x.invId] = que;
    });
    return out;
  }
  function mantenerAplicar(S, eleccion, gastar){
    const res = [], lista = aMantener(S), el = mantenerElegir(S, lista, eleccion);
    lista.forEach(x => {
      const inv = S.invocaciones.find(i => i && i.id === x.invId);
      if(!inv) return;
      let que = el[x.invId], sinSp = false;
      if(que === 'mantener' && spLibre(S) < x.sp){ que = 'desinvocar'; sinSp = true; }
      if(que === 'mantener'){ if(gastar) gastar(S, x.sp, `mantener a ${x.nombre}`); else S.spGastado = num(S.spGastado) + x.sp; }
      else{ inv.activa = false; inv.desinvocada = true; delete inv.turnosAgotados; }
      res.push({invId: x.invId, nombre: x.nombre, que, sp: x.sp, ...(sinSp ? {sinSp: true} : {})});
    });
    return res;
  }
  // El renglón de la Mesa / del resumen de cada una.
  const mantenerTxt = (r, quien) => r.que === 'mantener' ? `💎 ${quien ? quien + ' mantiene a ' : ''}${r.nombre}: −${r.sp} SP`
    : `💤 ${quien ? quien + ' desinvocó a ' : ''}${r.nombre}${r.sinSp ? ' (no le alcanzó el SP)' : ''}`;

  // 💨 Lo fijo que se suma al resultado de la tirada de Iniciativa (la Prisa: +5), con de dónde sale → {val, de} (2026-11-22).
  function iniFijo(inv){ return Combatiente.iniFijoDe(aportesMod(inv, Combatiente.INI_FIJO)); }
  return {pastorDe, mantenerSpDe, no2InvocadorDe, aMantener, spLibre, mantenerElegir, mantenerAplicar, mantenerTxt, iniFijo, defensas, IT2_INV, ATTR_IDS_INV, INV_STAT_EXCLUIR, INV_DERIVADOS_POR_ATTR, INV_STAT_ATTR, INV_STATS_TIRADA_IDS, INV_STATS_HAB,
    fuentesEquipo, modTotal, aportesMod, estadosArmadura, aporteArmadura, defensaEfectiva, critEfectivo, estadoActivo, statValor,
    nitrosMax, habAtaque, pesoArma, defensa, bloqueoValor, parryValor, parryExtra, pdgExtra, famExtra, costoAtaque, costoAtaqueCon, costoNitrosHab, costoHabTxt, bloqueoHab, danoTxt, ataqueTxt, alcance,
    modsAfectanHp, actualizarHpMaxPorCon, vidaEstDe, vidaEstadosAlDia, invocar, migrar, regenPasivas, plantillaDeHab, plantillaAlDia, espDelInvocador};
})();
