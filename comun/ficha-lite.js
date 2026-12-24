/* ficha-lite.js (FichaLite) — la ficha LITE (2026-10-02, pedido del dueño): lo que hace falta a mano en un combate, en una
   ventanita encima del mapa. Arriba, en una franja horizontal, el equipo: qué hay en cada mano, la Defensa y las cinco
   resistencias a crítico (al pasar el mouse, de dónde sale cada número: qué ítem, qué estado, qué pasiva); abajo, el resto del
   equipo puesto, los estados alterados y, en el personaje, DDE y Despojos. Los botones los pone cada pantalla.
   Un solo dibujo para los tres: `personaje(S)`, `creep(sc)` e `invocacion(inv)` arman el mismo modelo
   {titulo, subtitulo, manos[], defensa, crit[], equipo[], estados[], extras[]} y `html(modelo, botones)` lo dibuja (con `CSS`).
   Solo arma HTML: no lee Firebase ni toca pantalla. Necesita ficha-calculo.js y ficha-combate.js (personaje), creep-calculo.js
   (creep), inv-calculo.js (invocación) y ficha-resumen.js (estados derivados del personaje). */
const FichaLite = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const signo = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v));
  // Sin Tipo 12 (2026-11-05, segunda tanda de pruebas; dueño: «la resistencia tipo 12 no existe por ahora»): la ficha lite mostraba la columna T12.
  const TIPOS = ['T4', 'T6', 'T8', 'T10'];
  const TIPOS_LARGO = ['armas Tipo 4 (d4)', 'armas Tipo 6 (d6)', 'armas Tipo 8 (d8)', 'armas Tipo 10 (d10)'];
  const SLOT_NOMBRE = {armadura: 'Armadura', cabeza: 'Cabeza', manos: 'Manos (guantes / defensa)', piernas: 'Piernas', pies: 'Pies', cinturon: 'Cinturón',
    mochila: 'Mochila', accesorio: 'Accesorio', anillo: 'Anillo', cuello: 'Cuello', escudo: 'Escudo', mano: 'Mano', otro: 'Equipo'};

  // Nombre corto de un stat ("Defensa", "PdG", "Tipo 4"), con lo que haya cargado.
  function etq(stat){
    const F = typeof FichaCalculo !== 'undefined' ? FichaCalculo : null;   // (las piezas son const: no cuelgan de window)
    if(F && F.STAT_LABEL && F.STAT_LABEL[stat]) return F.STAT_LABEL[stat];
    const C = typeof CreepCalculo !== 'undefined' ? CreepCalculo : null;
    if(C && C.STAT_LOOKUP && C.STAT_LOOKUP[stat]) return C.STAT_LOOKUP[stat].label || stat;
    return stat === 'def' ? 'Defensa' : stat;
  }
  const efectoTxt = e => {   // un efecto al golpear ({nombre, caras, exitos}): "Al golpear: Sangrado (33 %)"
    const caras = num(e.caras), ex = num(e.exitos);
    const prob = caras > 1 && ex > 0 && ex < caras ? ` (${Math.round(ex / caras * 100)} %)` : '';
    return `Al golpear: ${e.nombre || 'efecto'}${prob}`;
  };
  const modsTxt = mods => (mods || []).filter(m => m && m.stat && num(m.val)).map(m => `${etq(m.stat)} ${signo(num(m.val))}`).join(' · ');

  // Las líneas del "de dónde sale": [{txt, val, nota?, tachado?}] y el total. Si no cierra la cuenta (topes, mínimo 0…), una línea "Otros".
  function cerrar(lineas, total){
    const suma = lineas.filter(l => !l.tachado && l.val !== null).reduce((a, l) => a + l.val, 0);
    if(Number.isFinite(total) && Math.abs(suma - total) > 1e-9) lineas.push({txt: total === 0 && suma < 0 ? 'No baja de 0' : 'Otros ajustes', val: total - suma});
    return {valor: total, lineas};
  }

  // Los extras de la franja de abajo (2026-10-04): Sigilo, Defensa especial y las resistencias elementales.
  const ELEM = {resfuego: 'fuego', reshielo: 'hielo', resrayo: 'rayo', restoxico: 'toxico', resacido: 'acido', resluz: 'luz', ressiniestro: 'siniestro'};
  /* 🔥 Resistencias Y debilidades (2026-12-18, dueño: «si hay resistencias o debilidades a elementos, esta ficha lo muestra?»): antes solo salían las
     mayores que 0. Ahora toda la que no es 0: negativa = débil (recibe más), 99 o más = inmune. */
  const NOMBRE_EL = {resfuego: ['🔥', 'al fuego'], reshielo: ['❄', 'al hielo'], resrayo: ['⚡', 'a lo eléctrico'], restoxico: ['☠', 'a lo tóxico'], resacido: ['🧪', 'al ácido'], resluz: ['☀', 'a la luz'], ressiniestro: ['🌑', 'a lo siniestro']};
  const elemExtra = (id, v, lineas) => { const [ic, a] = NOMBRE_EL[id] || ['', id];
    return {etq: v < 0 ? `${ic} Débil ${a}` : v >= 99 ? `${ic} Inmune ${a}` : ETQ_EXTRA[id], valor: fmt(v), lineas: lineas || []}; };
  const ETQ_EXTRA = {sigilo: '🕶 Sigilo', armadmg: '✨ Defensa especial', resfuego: '🔥 Res. fuego', reshielo: '❄ Res. hielo', resrayo: '⚡ Res. eléctrica', restoxico: '☠ Res. tóxico', resacido: '🧪 Res. ácido', resluz: '☀ Res. luz', ressiniestro: '🌑 Res. siniestro'};

  /* 🔨 Lo que suma la familia del arma con ESA arma (2026-11-20, Maestría en armas pesadas y los guantes): el PdG al atacar (pdgt4/6/8/10, pdgdist) y el
     Parry al parar (parryt…, solo con un arma de ese Tipo). `valorDe(stat)` = lo que suma ese stat; `fuentes(stat)` = de dónde sale (nombres). */
  function familiaLinea(arma, valorDe, fuentes){
    if(!arma || typeof Combatiente === 'undefined' || !Combatiente.parryExtraArma) return null;
    const pdg = Combatiente.pdgExtraArma(valorDe, arma), parry = arma.armaDeRango ? 0 : Combatiente.parryExtraArma(valorDe, arma);
    if(!pdg && !parry) return null;
    const t = num(arma.tipoDado), sts = [[4, 6, 8, 10].includes(t) ? 'pdgt' + t : '', arma.armaDeRango ? 'pdgdist' : '', parry ? 'parryt' + t : ''].filter(Boolean);
    const de = [...new Set(sts.flatMap(st => (fuentes && fuentes(st)) || []))].filter(Boolean);
    const partes = [pdg ? `PdG ${signo(pdg)}` : '', parry ? `Parry ${signo(parry)}` : ''].filter(Boolean).join(' · ');
    return {txt: `Con esta arma: ${partes}${de.length ? ` (${de.join(', ')})` : ''}`, val: undefined};
  }

  /* ---------- Personaje ---------- */
  function lineasFicha(S, c, stat){
    const L = [];
    const base = c.base[stat];
    if(Number.isFinite(base) && base) L.push({txt: 'Base', val: base});
    (c.mods[stat] || []).forEach(m => L.push({txt: m.origen, val: m.val, nota: m.tipo === 'estado alterado' ? 'estado' : m.tipo === 'pasiva' ? 'pasiva' : ''}));
    // Una pieza rota ocupa el lugar pero no da nada: se muestra tachada, para que se entienda por qué no suma.
    (S.inventario || []).filter(i => i.equipado && FichaCalculo.itemRoto(i)).forEach(i => {
      const v = (i.mods || []).filter(m => m.stat === stat).reduce((a, m) => a + num(m.val), 0);
      if(v) L.push({txt: `${i.nombre} (rota: no cuenta)`, val: v, tachado: true});
    });
    return cerrar(L, Number.isNaN(c.final[stat]) ? NaN : c.final[stat]);
  }
  function manoPersonaje(S, i, dmg){
    if(!i) return {nombre: '', detalle: 'vacía', lineas: []};
    const roto = FichaCalculo.itemRoto(i);
    const esArma = /^arma_/.test(i.tipoItem);
    const dos = i.tipoItem === 'arma_2m' || i.tipoItem === 'escudo_2m';
    const def = (i.mods || []).filter(m => m.stat === 'def').reduce((a, m) => a + num(m.val), 0);
    const partes = [];
    if(esArma) dmg = FichaCombate.dmgParaArma(S, i);   // sin los bonos de daño de la otra arma (2026-11-07)
    if(esArma){ partes.push(FichaCombate.armaDanoTxt(i, dmg)); partes.push(`Tipo ${fmt(num(i.tipoDado) || 8)}`); }
    else if(def) partes.push(`Defensa ${signo(def)}`);
    if(dos) partes.push('a dos manos');
    const lineas = [];
    if(esArma) lineas.push({txt: `Daño ${FichaCombate.armaDanoTxt(i, dmg)}${i.armaDeRango ? ` (${Combatiente.dmgDelArmaTxt(i)})` : ''}`});
    if(num(i.peso)) lineas.push({txt: `Peso ${fmt(num(i.peso))}`});
    const mt = modsTxt(i.mods);
    if(mt) lineas.push({txt: mt});
    (i.efectosGolpe || []).forEach(e => lineas.push({txt: efectoTxt(e)}));
    if(esArma && !roto){ const c = FichaCalculo.calcular(S);
      const fl = familiaLinea(i, st => c.final[st], st => (c.mods[st] || []).filter(m => num(m.val)).map(m => m.origen)); if(fl) lineas.push({txt: fl.txt}); }
    if(roto) lineas.push({txt: '⚠ Rota: no da ningún efecto hasta repararla'});
    return {nombre: i.nombre || '(sin nombre)', detalle: (roto ? '⚠ rota · ' : '') + partes.join(' · '), lineas, roto};
  }
  function estadosLista(lista){
    return (lista || []).filter(e => e && e.activo !== false).map(e => {
      const st = Math.max(1, num(e.stacks) || 1);
      const datos = [];
      if(st > 1) datos.push('×' + st);
      const escudo = e.escudoMagicoActual ?? e.escudo;
      if(escudo !== undefined && escudo !== null && escudo !== '') datos.push('🛡' + fmt(num(escudo)));
      datos.push(Combatiente.hastaTxt(e) ? Combatiente.hastaTxt(e) : e.permanente || e.derivado ? '∞' : num(e.turnos) ? num(e.turnos) + 't' : '');
      const lineas = [];
      if(e.detalle) lineas.push({txt: e.detalle});
      if(e.armaduraRota) lineas.push({txt: `Defensa −${st} (−1 por cada acumulación)`});
      const mt = modsTxt(e.mods);
      if(mt) lineas.push({txt: mt + (st > 1 ? ` (por cada uno de los ${st})` : '')});
      const hp = num(e.hpturno ?? e.hpTurno);
      if(hp) lineas.push({txt: `${hp > 0 ? 'Cura' : 'Daña'} ${fmt(Math.abs(hp * st))} HP en cada Mantenimiento`});
      lineas.push({txt: Combatiente.hastaTxt(e) ? `Dura ${Combatiente.hastaTxt(e)} (se va solo)` : e.permanente || e.derivado ? 'No vence' : num(e.turnos) ? `Le quedan ${fmt(num(e.turnos))} turnos` : 'Termina en el próximo Mantenimiento'});
      return {nombre: e.nombre || '(sin nombre)', datos: datos.filter(Boolean).join(' '), pol: e.polaridad === 'buff' ? 'buff' : e.polaridad === 'debuff' ? 'debuff' : '', lineas};
    });
  }
  /* 📜 Las habilidades, a la vista (2026-12-14, dueño: «en la ficha que se ve desde el mapa deben verse claramente los skills»): el nombre y el
     costo en el chip; la descripción entera al pasar el mouse. Las pasivas, marcadas. */
  function habsLista(habs, costoDe, pasivas){
    const fila = (h, pas) => {
      let costo = '';
      if(!pas){ try{ costo = String(costoDe ? costoDe(h) : '').trim(); }catch(e){ costo = ''; } }
      const lineas = [];
      if(h.detalle || h.descripcion) lineas.push({txt: String(h.detalle || h.descripcion)});
      if(costo) lineas.push({txt: 'Cuesta: ' + costo});
      if(!pas && num(h.cd) > 0) lineas.push({txt: `Espera ${fmt(num(h.cd))} turno${num(h.cd) === 1 ? '' : 's'} después de usarla`});
      if(pas) lineas.push({txt: 'Pasiva: siempre activa'});
      return {nombre: h.nombre || '(sin nombre)', costo: pas ? 'pasiva' : costo, pas: !!pas, lineas};
    };
    return [...(habs || []).filter(h => h && h.nombre && !h.piezaDe).map(h => fila(h, false)), ...(pasivas || []).filter(p => p && p.nombre).map(p => fila(p, true))];
  }
  function personaje(S){
    const c = FichaCalculo.calcular(S);
    const dmg = Number.isNaN(c.final.dmg) ? 0 : c.final.dmg;
    const manos = FichaCombate.asignarManos(S);
    const enMano = n => (S.inventario || []).find(i => manos.get(i.id) === n) || null;
    const m1 = enMano(1), m2 = enMano(2);
    const dosManos = m1 && (m1.tipoItem === 'arma_2m' || m1.tipoItem === 'escudo_2m') && !m2;
    const equipo = (S.inventario || []).filter(i => i.equipado && !manos.has(i.id)).map(i => {
      const roto = FichaCalculo.itemRoto(i);
      const lineas = [];
      const mt = modsTxt(i.mods);
      lineas.push({txt: mt || 'No suma a ningún stat'});
      if(roto) lineas.push({txt: '⚠ Rota: no da ningún efecto hasta repararla'});
      return {slot: SLOT_NOMBRE[FichaCalculo.slotDe(i.tipoItem)] || 'Equipo', nombre: i.nombre || '(sin nombre)', lineas, roto};
    });
    const esp = (S.loot && S.loot.especial || []).reduce((a, l) => a + num(l.cantidad), 0);
    const meta = S.meta || {};
    return {
      titulo: meta.nombre || 'Sin nombre',
      subtitulo: [`Nivel ${fmt(num(meta.nivel) || 1)}`, meta.raza, meta.clase].filter(Boolean).join(' · '),
      manos: [manoPersonaje(S, m1, dmg), dosManos ? {nombre: '', detalle: 'ocupada (arma a dos manos)', lineas: []} : manoPersonaje(S, m2, dmg)],
      defensa: lineasFicha(S, c, 'def'),
      // 🩹 Mañas de sobreviviente / Contra las cuerdas (2026-11-05): dependen de la vida de ahora; el duelo las suma y la ficha lite también.
      crit: ['tipo1', 'tipo2', 'tipo3', 'tipo4'].map(id => { const x = lineasFicha(S, c, id);
        const v = typeof Combatiente !== 'undefined' && Combatiente.resCritPorVida ? num(Combatiente.resCritPorVida(c.final.rescritmitad, c.final.rescritcuarto, S.hp, c.final.hpmax)) : 0;
        if(v > 0 && Number.isFinite(x.valor)){ x.lineas.push({txt: 'Con poca vida (Mañas de sobreviviente / Contra las cuerdas)', val: v, nota: 'pasiva'}); x.valor += v; }
        return x; }),
      equipo,
      estados: estadosLista(typeof FichaResumen !== 'undefined' ? FichaResumen.estadosTodos(S) : S.efectos),
      habilidades: habsLista(S.habilidades, h => typeof FichaBotonera !== 'undefined' && FichaBotonera.costoHabilidadTxt ? FichaBotonera.costoHabilidadTxt(S, h) : (h.costo ? `${h.costo} SP` : ''), S.pasivas),
      extras: [
        {etq: 'DDE', valor: fmt(num(meta.dde)), lineas: [{txt: 'Tu dinero: para comprar en las tiendas; es lo que cobrás al vender.'}]},
        {etq: 'Despojos', valor: `${fmt(num(S.loot && S.loot.normal))} · ${fmt(num(S.loot && S.loot.magico))} · ${fmt(esp)}`,
          lineas: [{txt: 'Normales · mágicos · especiales: los materiales que soltaron los rivales. Las tiendas los compran y sirven para reparar.'}]},
        // Sigilo y las resistencias que no están en 0 (2026-10-04), con de dónde salen.
        ...['sigilo', 'armadmg'].map(id => ({etq: ETQ_EXTRA[id], valor: fmt(num(c.final[id])), lineas: lineasFicha(S, c, id).lineas})),
        ...Object.keys(ELEM).filter(id => num(c.final[id]) !== 0).map(id => elemExtra(id, num(c.final[id]), lineasFicha(S, c, id).lineas)),
      ],
    };
  }

  /* ---------- Creeps e invocaciones (guardan la Defensa y las resistencias ya sumadas con su equipo) ---------- */
  function lineasGuardadas(o, total, base, deItem, deEstado){
    const L = [];
    let items = 0;
    (o.equipo || []).filter(it => it && it.equipado !== false).forEach(it => { const v = deItem(it); if(v){ items += v; L.push({txt: it.nombre || '(sin nombre)', val: v}); } });
    const resto = num(o.equipoVivo) >= 1 ? num(base) : num(base) - items;   // 🛡 paso 3: la base ya no trae el equipo sumado
    if(resto) L.unshift({txt: 'Base (cargada a mano)', val: resto});
    (o.estados || []).filter(e => e.activo !== false).forEach(e => { const v = deEstado(e); if(v) L.push({txt: e.nombre || '(sin nombre)', val: v, nota: 'estado'}); });
    return cerrar(L, total);
  }
  const defItem = it => Combatiente.defDeItem(it);
  const modDe = stat => it => (it.mods || []).filter(m => m.stat === stat).reduce((a, m) => a + num(m.val), 0);
  const defEstado = e => {
    const st = Math.max(1, num(e.stacks) || 1);
    if(e.armaduraRota) return -st;
    return (e.mods || []).filter(m => m.stat === 'def').reduce((a, m) => a + num(m.val) * st, 0);
  };
  function manoGuardada(o, danoTxt, slotDe, calc){
    const a = Combatiente.armaEnMano(o);   // 🗡 la puerta única (docs/plan-inventario-creeps.md)
    if(a.sinArma){
      // ✨ Sin arma física pero con un arma especial en la mano (una varita): esa es su arma (2026-11-04, dueño, con Basilio: «sigue teniendo problemas
      // para reconocer a la varita como un arma»; «las armas especiales se tienen que considerar y tratar igual que un arma común»).
      const esp = slotDe ? espEnMano(o, slotDe) : null;
      if(esp){
        const d = String(esp.detalle || '').split('⚙')[0].trim();
        return {nombre: esp.nombre, detalle: `arma especial${esp.especial.dano ? ` · ${esp.especial.dano}` : ''}`, lineas: d ? [{txt: d}] : []};
      }
      return {nombre: '', detalle: `sin arma · ${danoTxt}`, lineas: []};   // ✋ pega sin arma (paso 5, P150)
    }
    if(!a.nombre) return {nombre: '', detalle: 'sin arma', lineas: []};
    const lineas = [{txt: `Daño ${danoTxt}${a.armaDeRango ? ` (${Combatiente.dmgDelArmaTxt(a)})` : ''}`}];
    lineas.push({txt: `Peso ${fmt(a.peso)}`});
    const mt = modsTxt(a.mods);
    if(mt) lineas.push({txt: mt});
    if(a.natural) lineas.push({txt: 'Arma natural (no sirve para Parry ni Bloqueo)'});
    a.efectosGolpe.forEach(e => lineas.push({txt: efectoTxt(e)}));
    if(calc && !a.natural){ const fl = familiaLinea(a, st => calc.modTotal(o, st), st => calc.aportesMod(o, st).map(x => x.nombre)); if(fl) lineas.push({txt: fl.txt}); }
    return {nombre: a.nombre, detalle: `${danoTxt} · Tipo ${fmt(a.tipoDado)}`, lineas};
  }
  // La otra mano de un creep o una invocación (2026-10-17, dueño: varitas, báculos, orbes y escudos son armas, no equipo): el primer escudo, o
  // si no hay, lo primero que va en la mano (una varita).
  const enMano = (it, slotDe) => ['escudo', 'mano'].includes(slotDe(it.tipoItem));
  // ✨ El arma especial que hace de mano 1 cuando no hay arma física (no la de la otra mano).
  const espEnMano = (o, slotDe) => Combatiente.armaEnMano(o).sinArma
    ? Combatiente.puestoSinArma(o).find(it => it && it.especial && /^arma_/.test(String(it.tipoItem || '')) && it !== otraManoDe(o, slotDe)) || null : null;
  const otraManoDe = (o, slotDe) => Combatiente.puestoSinArma(o).find(it => slotDe(it.tipoItem) === 'escudo') || Combatiente.puestoSinArma(o).find(it => enMano(it, slotDe)) || null;
  function segundaMano(o, slotDe, danoDe, calc){
    const esc2 = otraManoDe(o, slotDe);
    if(!esc2) return {nombre: '', detalle: 'vacía', lineas: []};
    // ⚔⚔ Una segunda arma (dos armas, 2026-11-03): con su daño, como la de la mano.
    if(danoDe && Combatiente.esArmaDeMano(esc2) && esc2.id){ const o2 = {...o, armaActiva: esc2.id}; return manoGuardada(o2, danoDe(o2), undefined, calc); }
    if(slotDe(esc2.tipoItem) !== 'escudo'){
      const d = String(esc2.detalle || '').split('⚙')[0].trim();
      return {nombre: esc2.nombre || 'Arma', detalle: d.slice(0, 60) || 'en la mano', lineas: d ? [{txt: d}] : []};
    }
    const lineas = [{txt: modsTxt(esc2.mods) || 'No suma a ningún stat'}];
    if(num(esc2.def)) lineas.unshift({txt: `Defensa ${signo(num(esc2.def))}`});
    return {nombre: esc2.nombre || 'Escudo', detalle: num(esc2.def) ? `Defensa ${signo(num(esc2.def))}` : 'escudo', lineas};
  }
  function equipoGuardado(o, slotDe){
    const otra = otraManoDe(o, slotDe), esp = espEnMano(o, slotDe);
    return Combatiente.puestoSinArma(o).filter(it => it !== otra && it !== esp && !(slotDe(it.tipoItem) === 'escudo')).map(it => {
      const lineas = [];
      if(num(it.def)) lineas.push({txt: `Defensa ${signo(num(it.def))}`});
      const mt = modsTxt(it.mods);
      if(mt || !lineas.length) lineas.push({txt: mt || 'No suma a ningún stat'});
      return {slot: SLOT_NOMBRE[slotDe(it.tipoItem)] || 'Equipo', nombre: it.nombre || '(sin nombre)', lineas};
    });
  }
  function creep(sc){
    const C = CreepCalculo;
    const dmg = C.statValor(sc, 'dmg');
    return {
      titulo: sc.nombre || 'Creep',
      subtitulo: [`Nivel ${fmt(num(sc.nivel) || 1)}`, sc.jefe ? 'jefe' : '', sc.raza].filter(Boolean).join(' · '),
      manos: [manoGuardada(sc, C.danoTxt(sc, dmg), C.slotDe, C), segundaMano(sc, C.slotDe, o => C.danoTxt(o, C.statValor(o, 'dmg')), C)],
      defensa: lineasGuardadas(sc, C.defensaEfectiva(sc), sc.defensa, defItem, defEstado),
      crit: [0, 1, 2, 3].map(i => lineasGuardadas(sc, C.critEfectivo(sc, i), (sc.crit || [])[i], modDe('tipo' + (i + 1)), () => 0)),
      equipo: equipoGuardado(sc, C.slotDe),
      estados: estadosLista(sc.estados),
      habilidades: habsLista(sc.habilidades, h => C.costoHabTxt ? C.costoHabTxt(sc, h) : '', sc.pasivas),
      extras: [{etq: ETQ_EXTRA.sigilo, valor: fmt(C.statValor(sc, 'sigilo')), lineas: []},
        {etq: ETQ_EXTRA.armadmg, valor: fmt(C.armadmgEfectiva(sc)), lineas: []},
        ...Object.keys(ELEM).filter(el => C.resElemental && num(C.resElemental(sc, ELEM[el])) !== 0).map(el => elemExtra(el, num(C.resElemental(sc, ELEM[el]))))],
    };
  }
  function invocacion(inv, duenoNombre){
    const I = InvCalculo;
    const dmg = I.statValor(inv, 'dmg');
    const slotDe = typeof FichaCalculo !== 'undefined' ? FichaCalculo.slotDe : (t => ({escudo_1m: 'escudo', escudo_2m: 'escudo'}[t] || 'otro'));
    return {
      titulo: inv.nombre || 'Invocación',
      subtitulo: ['Invocación', duenoNombre ? `de ${duenoNombre}` : '', inv.activa === false ? 'dormida' : ''].filter(Boolean).join(' · '),
      manos: [manoGuardada(inv, I.danoTxt(inv, dmg), slotDe, I), segundaMano(inv, slotDe, undefined, I)],
      // Armadura rota de una invocación cuenta por acumulación (como en InvCalculo.defensaEfectiva).
      defensa: lineasGuardadas(inv, I.defensaEfectiva(inv), inv.defensa, defItem, defEstado),
      crit: [0, 1, 2, 3].map(i => lineasGuardadas(inv, I.critEfectivo(inv, i), (inv.crit || [])[i], modDe('tipo' + (i + 1)), () => 0)),
      equipo: equipoGuardado(inv, slotDe),
      estados: estadosLista(inv.estados),
      habilidades: habsLista(inv.habilidades, h => I.costoHabTxt ? I.costoHabTxt(inv, h) : '', inv.pasivas),
      extras: [{etq: ETQ_EXTRA.sigilo, valor: fmt(I.statValor(inv, 'sigilo')), lineas: []},
        {etq: ETQ_EXTRA.armadmg, valor: fmt(num(I.statValor(inv, 'armadmg'))), lineas: []},
        ...Object.keys(ELEM).filter(id => num(I.statValor(inv, id)) !== 0).map(id => elemExtra(id, num(I.statValor(inv, id))))],
    };
  }

  /* ---------- Dibujo ---------- */
  function tip(titulo, lineas, total){
    const filas = (lineas || []).map(l => l.val === undefined || l.val === null
      ? `<div class="fl-tip-txt">${esc(l.txt)}</div>`
      : `<div class="fl-tip-fila${l.tachado ? ' tachado' : ''}"><span>${esc(l.txt)}${l.nota ? ` <i>(${esc(l.nota)})</i>` : ''}</span><b>${esc(signo(l.val))}</b></div>`).join('');
    const tot = total === undefined ? '' : `<div class="fl-tip-fila total"><span>Total</span><b>${esc(Number.isFinite(total) ? fmt(total) : '?')}</b></div>`;
    return `<div class="fl-tip"><div class="fl-tip-tit">${esc(titulo)}</div>${filas || '<div class="fl-tip-txt">Nada lo cambia.</div>'}${tot}</div>`;
  }
  function html(m, botones){
    const mano = (etqMano, x) => `<div class="fl-celda fl-mano${x.roto ? ' roto' : ''}${x.nombre ? '' : ' vacia'}">
        <div class="fl-etq">${esc(etqMano)}</div>
        <div class="fl-nombre">${esc(x.nombre || '—')}</div>
        <div class="fl-sub">${esc(x.detalle || '')}</div>
        ${x.nombre ? tip(x.nombre, x.lineas) : ''}
      </div>`;
    const numero = (etqN, largo, x, clase) => `<div class="fl-celda fl-num ${clase || ''}">
        <div class="fl-etq">${esc(etqN)}</div>
        <div class="fl-valor">${esc(Number.isFinite(x.valor) ? fmt(x.valor) : '?')}</div>
        ${tip(largo, x.lineas, x.valor)}
      </div>`;
    const franja = mano('Mano 1', m.manos[0]) + mano('Mano 2', m.manos[1])
      + numero('Defensa', 'Defensa: lo que se le resta a cada golpe (un crítico la ignora)', m.defensa, 'fl-def')
      + `<div class="fl-crit"><div class="fl-crit-tit">Resistencia a crítico</div><div class="fl-crit-fila">${
        m.crit.map((x, i) => numero(TIPOS[i], `Resistencia a crítico de ${TIPOS_LARGO[i]}`, x, 'fl-rc')).join('')}</div></div>`;
    const equipo = m.equipo.length
      ? m.equipo.map(e => `<span class="fl-chip${e.roto ? ' roto' : ''}"><i>${esc(e.slot)}</i> ${esc(e.nombre)}${tip(e.nombre, e.lineas)}</span>`).join('')
      : '<span class="fl-gris">Nada más puesto.</span>';
    const estados = m.estados.length
      ? m.estados.map(e => `<span class="fl-chip fl-estado ${e.pol}">${esc(e.nombre)}${e.datos ? ` <i>${esc(e.datos)}</i>` : ''}${tip(e.nombre, e.lineas)}</span>`).join('')
      : '<span class="fl-gris">Ninguno.</span>';
    const habs = (m.habilidades || []).length
      ? m.habilidades.map(h => `<span class="fl-chip fl-hab${h.pas ? ' pas' : ''}">${esc(h.nombre)}${h.costo ? ` <i>${esc(h.costo)}</i>` : ''}${tip(h.nombre, h.lineas)}</span>`).join('')
      : '<span class="fl-gris">Ninguna.</span>';
    const extras = (m.extras || []).map(x => `<span class="fl-chip fl-extra"><i>${esc(x.etq)}</i> <b>${esc(x.valor)}</b>${tip(x.etq, x.lineas)}</span>`).join('');
    const bots = (botones || []).map(b => `<button type="button" class="fl-btn" data-fl="${esc(b.id)}" title="${esc(b.tip || '')}">${b.txt}</button>`).join('');
    return `<div class="fl-ventana" role="dialog" aria-label="Ficha lite de ${esc(m.titulo)}">
      <header><div><h3>${esc(m.titulo)}</h3><div class="fl-subtit">${esc(m.subtitulo || '')}</div></div>
        <button type="button" class="fl-cerrar" data-fl="cerrar" title="Cerrar (F o Esc)">✕</button></header>
      <div class="fl-franja">${franja}</div>
      <div class="fl-bloque"><div class="fl-bloque-tit">Habilidades <span class="fl-gris">(pasá el mouse para leerlas)</span></div><div class="fl-chips">${habs}</div></div>
      <div class="fl-bloque"><div class="fl-bloque-tit">Equipo puesto</div><div class="fl-chips">${equipo}</div></div>
      <div class="fl-bloque"><div class="fl-bloque-tit">Estados alterados</div><div class="fl-chips">${estados}</div></div>
      ${extras ? `<div class="fl-bloque"><div class="fl-chips">${extras}</div></div>` : ''}
      ${bots ? `<div class="fl-botones">${bots}</div>` : ''}
    </div>`;
  }
  const CSS = `
:host{all:initial}
.fl-ventana{--panel:#1A1418;--panel2:#221A1E;--line:#3B2E34;--copper:#C98545;--brass:#E0A458;--paper:#EDE3D2;--muted:#9A867E;
  --bueno:#A8C256;--malo:#D4574E;font-family:"Space Grotesk",system-ui,sans-serif;font-size:13px;line-height:1.4;color:var(--paper);
  background:var(--panel);border:1px solid var(--copper);border-radius:6px;box-shadow:0 12px 40px rgba(0,0,0,.6);
  width:min(880px,calc(100vw - 32px));padding:12px 14px 14px;box-sizing:border-box}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:10px}
h3{margin:0;font-family:Fraunces,Georgia,serif;font-size:19px;color:var(--brass)}
.fl-subtit{color:var(--muted);font-size:12px}
.fl-cerrar{background:none;border:1px solid var(--line);color:var(--muted);border-radius:4px;cursor:pointer;font-size:14px;padding:2px 8px}
.fl-cerrar:hover{color:var(--paper);border-color:var(--copper)}
.fl-franja{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch}
.fl-celda{position:relative;background:var(--panel2);border:1px solid var(--line);border-radius:5px;padding:7px 10px;cursor:help;box-sizing:border-box}
.fl-celda:hover{border-color:var(--copper)}
.fl-mano{flex:1 1 170px;min-width:150px}
.fl-mano.vacia{cursor:default;opacity:.7}
.fl-mano.roto .fl-nombre{color:var(--malo)}
.fl-etq{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.fl-nombre{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fl-sub{font-size:12px;color:var(--muted);font-family:"Space Mono",monospace}
.fl-num{text-align:center;min-width:58px}
.fl-valor{font-size:22px;font-weight:700;line-height:1.1}
.fl-def{min-width:76px}
.fl-def .fl-valor{color:var(--brass)}
.fl-crit{display:flex;flex-direction:column;gap:3px}
.fl-crit-tit{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);text-align:center}
.fl-crit-fila{display:flex;gap:4px;flex:1}
.fl-rc{min-width:46px;padding:4px 6px}
.fl-rc .fl-valor{font-size:18px}
.fl-bloque{margin-top:10px}
.fl-bloque-tit{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:4px}
.fl-chips{display:flex;flex-wrap:wrap;gap:5px}
.fl-chip{position:relative;display:inline-flex;align-items:center;gap:5px;background:var(--panel2);border:1px solid var(--line);border-radius:12px;
  padding:3px 10px;cursor:help;font-size:12px}
.fl-chip:hover{border-color:var(--copper)}
.fl-chip i{font-style:normal;color:var(--muted);font-size:11px}
.fl-chip.roto{color:var(--malo)}
.fl-hab{border-color:rgba(201,133,69,.55);font-weight:600}
.fl-hab.pas{border-style:dashed;font-weight:400}
.fl-estado.buff{border-color:rgba(168,194,86,.55)}
.fl-estado.debuff{border-color:rgba(212,87,78,.6)}
.fl-extra b{font-size:13px}
.fl-gris{color:var(--muted);font-size:12px}
.fl-tip{display:none;position:absolute;z-index:5;top:calc(100% + 6px);left:0;width:260px;background:#0F0C0E;border:1px solid var(--copper);
  border-radius:5px;padding:8px 10px;box-shadow:0 8px 24px rgba(0,0,0,.6);text-align:left;cursor:default;font-size:12px;font-weight:400;
  white-space:normal;color:var(--paper)}
.fl-celda:hover>.fl-tip,.fl-chip:hover>.fl-tip{display:block}
.fl-crit .fl-celda:nth-last-child(-n+3)>.fl-tip{left:auto;right:0}
.fl-chip>.fl-tip{top:auto;bottom:calc(100% + 6px)}
.fl-hab>.fl-tip{width:340px}
.fl-tip-tit{font-weight:700;color:var(--brass);margin-bottom:4px}
.fl-tip-fila{display:flex;justify-content:space-between;gap:10px;padding:1px 0}
.fl-tip-fila i{color:var(--muted)}
.fl-tip-fila.tachado{text-decoration:line-through;color:var(--muted)}
.fl-tip-fila.total{border-top:1px solid var(--line);margin-top:3px;padding-top:3px;font-weight:700}
.fl-tip-txt{padding:1px 0}
.fl-botones{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.fl-btn{background:var(--panel2);border:1px solid var(--line);color:var(--paper);border-radius:4px;padding:8px 12px;cursor:pointer;font:inherit}
.fl-btn:hover{border-color:var(--copper);background:rgba(201,133,69,.14)}
`;
  return {personaje, creep, invocacion, html, CSS, estadosLista};
})();
