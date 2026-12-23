/* =========================================================
   FICHA-DUELO — lo que el duelo (comun/duelo.js) le pide a un PERSONAJE: tirar su PdG, su defensa, su daño, la Fuerza del
   golpe, el Bloqueo, su crítico, el Flash, la Moneda Re-Roll, una habilidad dirigida, con qué arma contraataca (paso 4,
   etapa 3c-4c de docs/plan-paso4-etapa3.md, 2026-10-01).
   Antes vivía solo en la ficha (window.DUELO_HOOKS, js/11): ahora la ficha y la Botonera nueva del mapa arman los mismos
   ganchos con `FichaDuelo.hooks(() => S, ui)`. Las invocaciones NO están acá: la ficha las sigue resolviendo con su código
   (el mapa se las pide al marco).
     ui = el mismo de FichaAcciones para combate (toast, registrarTirada, cambio, getParry/setParry, preguntarSobrepeso,
          elegirArma, efectosAlPegar, avisarSinNitros) + soy(lado), controlDe(lado), reabrir(id, campo) (Duelo.reabrir) y
          fijarHp(valor) (baja la vida y revisa Ankh/muerte como cada pantalla lo haga).
     cambio(lista) además puede recibir 'vitals', 'inventario' y 'cinturon' (qué redibujar).
   Copiado tal cual de la ficha (js/11 DUELO_HOOKS, js/02 Moneda Re-Roll, js/11 pagarFlash), con `S` como parámetro.
   Necesita ficha-calculo.js, ficha-combate.js, ficha-habilidades.js, ficha-botonera.js, ficha-acciones.js, combatiente.js,
   efectos-golpe.js, tiradas.js y confirmar-turno.js antes.
   ========================================================= */
const FichaDuelo = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  // 💸 Lo pagado por el ataque de ese duelo (2026-10-28): en S.ataquesArma, para devolver eso si se cancela y no cuenta (Combatiente.pagoDeDuelo).
  const anotarPago = (S, dueloId, paga) => { if(paga === undefined) return; S.ataquesArma = S.ataquesArma || {}; Combatiente.anotarPagoDuelo(S.ataquesArma, dueloId, paga); };
  function fmt(n){ return Number.isInteger(n) ? n : Math.round(n*100)/100; }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* ---------- Moneda Re-Roll (js/02) ---------- */
  const esMonedaReroll = i => !!i && !!(i.rerollMoneda || /moneda re-?roll/i.test(String(i.nombre || '')));
  function monedaReroll(S){
    const enC = S.cinturon.find(i => esMonedaReroll(i) && num(i.unidades) > 0 && !i.reservado);
    if(enC) return {key: 'cinturon', it: enC};
    const enM = S.inventario.find(i => esMonedaReroll(i) && num(i.unidades) > 0 && !i.enMesa && !i.reservado);
    return enM ? {key: 'inventario', it: enM} : null;
  }
  /* ---------- 🃏 Wildcards (2026-10-15, dueño: «funcionan igual que una moneda de reroll»; docs/reroll.md) ----------
     `S.meta.wildcards`: las que tiene (las carga el descanso al pasar el día, vtt-hexgrid/js/41). Repite una tirada tuya como la moneda
     (una por tirada), pero no se tira nada: la carta se gasta siempre. */
  const wildcards = S => Math.max(0, Math.round(num(S && S.meta && S.meta.wildcards)));
  function gastarWildcard(S, ui){
    S.meta.wildcards = Math.max(0, wildcards(S) - 1);
    ui.toast(`🃏 Usaste una wildcard${wildcards(S) ? ` (te quedan ${wildcards(S)})` : ': era la última'}`);
    ui.cambio(['refresh']);
  }
  // Con qué se repite: lo que se eligió (`con`), o la moneda si hay y si no la wildcard. → 'moneda' | 'wildcard' | ''.
  function conQueReroll(S, con){
    const m = !!monedaReroll(S), w = wildcards(S) > 0;
    if(con === 'wildcard') return w ? 'wildcard' : '';
    if(con === 'moneda') return m ? 'moneda' : '';
    return m ? 'moneda' : w ? 'wildcard' : '';
  }
  // Tira la moneda: par se conserva, impar se rompe.
  function tirarMonedaReroll(S, m, ui){
    const r = tirarDados('1d6');   // par (2, 4, 6) se conserva · impar (1, 3, 5) se rompe (2026-11-12: con d6, la moneda 3D mostraba la cara equivocada)
    const par = r.total % 2 === 0;
    ui.registrarTirada(`🪙 Moneda Re-Roll · ${par ? 'par: se conserva' : 'impar: se rompe'}`, r);
    if(!par){
      m.it.unidades = num(m.it.unidades) - 1;
      FichaAcciones.purgarSiAgotado(S, m.key, m.it.id);
      ui.cambio([m.key === 'inventario' ? 'inventario' : 'cinturon']);
      ui.toast(`🪙 La moneda se rompió (impar)${num(m.it.unidades) > 0 ? '' : ': era la última'}`);
    }else ui.toast('🪙 La moneda se conserva (par)');
    ui.cambio(['refresh']);
    return !par;
  }

  /* ---------- ⚡ Flash (js/11, P136): en tu turno cuesta lo que dice la habilidad (SP y vida); en turno ajeno, el doble.
     Nunca cuesta No2. Pregunta el turno, revisa que alcance y cobra; null = no se usó. ---------- */
  const costoFlashDe = h => ({sp: FichaHabilidades.parseCostoSp(h.costo), hp: num(h.hpCosto)});
  async function pagarFlash(S, h, ui){
    const p = await ConfirmarTurno.flash(`⚡ ${h.nombre || 'Flash'}`, costoFlashDe(h), {spAjeno: h.turnoAjenoSp, ident: {nombre: ((S.meta && S.meta.nombre) || '').trim()}});
    if(!p) return null;
    if(p.sp > FichaBotonera.spMaximo(S) - num(S.spGastado)){ ui.toast(`No te alcanzan los SP para ${h.nombre} (${fmt(p.sp)} SP)`); return null; }
    if(p.hp > 0 && num(S.hp) <= p.hp){ ui.toast(`No te alcanza la vida para ${h.nombre} (${fmt(p.hp)} HP)`); return null; }
    if(Combatiente.sangraPorSp(S.efectos) && !(await FichaAcciones.confirmarMaldito(S, p.sp, ui, h.nombre))) return null;   // 🩸 Maldito
    FichaAcciones.gastarSp(S, p.sp, ui, h.nombre);   // 🩸 Maldito
    if(p.hp > 0) ui.fijarHp(num(S.hp) - p.hp);
    ui.cambio(['vitals', 'refresh']);
    return p;
  }

  // Un Flash con el botón Ejecutar, fuera del cuadro del duelo (js/11): la misma regla de costo, se anuncia y el bono se suma a
  // mano. ui suma mesaHabilidad(nombre, detalle) y cambio(['habilidades']).
  async function usarFlashFueraDelDuelo(S, it, ui){
    const p = await pagarFlash(S, it, ui);
    if(!p) return;
    const f = FichaBotonera.dueloDe(it).flash || {};
    ui.mesaHabilidad(it.nombre, `${it.detalle || ''}${it.detalle ? ' — ' : ''}⚡ Flash: +${fmt(num(f.bono))} a la tirada.`);
    ui.cambio(['habilidades']);
    ui.toast(`${it.nombre}: ⚡ +${fmt(num(f.bono))} (sumalo a mano a la tirada; dentro del duelo se suma solo) · ${ConfirmarTurno.textoCosto(p)}`);
  }

  /* ---------- Los ganchos del duelo para un personaje (js/11, DUELO_HOOKS: lo que no es de invocaciones) ---------- */
  function hooks(getS, ui){
    const tirarValorStat = (nombre, valor, statId, extra, sobrepeso, sobre) => FichaAcciones.tirarValorStat(getS(), nombre, valor, statId, extra, sobrepeso, sobre, ui);
    const compute = () => FichaCalculo.calcular(getS());
    const armaDelInv = id => id ? getS().inventario.find(x => x.id === id) || null : null;
    const armasYEscudosParaParry = () => FichaCombate.armasYEscudosParaParry(getS());
    const statParaArma = (statId, arma) => FichaCombate.statParaArma(getS(), statId, arma);
    // Evasión contra oportunidad / contra contraataque (2026-10-04): lo que suma a la Evasión contra el ataque de este duelo.
    const evaEsp = d => { const c = compute(); return Combatiente.evaExtraDuelo(d, st => num(c.final[st])); };
    // La fórmula del daño del ataque (la que tira el gancho `dano` y la que muestra el botón).
    function formulaDano(d, arma){
      let formula = arma ? FichaCombate.armaDanoTxt(arma, FichaCombate.dmgParaArma(getS(), arma)) : FichaCombate.danoSinArmaTxt(FichaCombate.dmgParaArma(getS(), null));   // (el puño: con la maestría de su Tipo, P260 (4); antes final.dmg, sin ella)
      const m = d.ataque.tipo === 'habilidad-arma' ? (d.ataque.mods || {}) : null;   // lo que le suma la habilidad: dados del Tipo del arma y daño fijo
      if(m){
        if(num(m.dados) > 0) formula += ` + ${Math.round(num(m.dados))}d${FichaCombate.tipoAtaque(arma)}`;
        if(m.dadoExtra) formula += ` + ${m.dadoExtra}`;
        if(num(m.fijo)) formula += ` ${num(m.fijo) > 0 ? '+' : '−'} ${fmt(Math.abs(num(m.fijo)))}`.replace('−', '-');
      }
      // ⚔ El Contraataque en nivel 2 (P463, 2026-12-12): +2 al daño del contraataque (`contraFijo` de la habilidad).
      if(d.ataque.tipo === 'contra' && d.ataque.contraHab){ const ch = (getS().habilidades || []).find(h => h && h.contraEsquiva); if(ch && num(ch.contraFijo)) formula += ` + ${fmt(num(ch.contraFijo))}`; }
      const cg = Combatiente.cargaDeDuelo(getS().efectos, d.id);   // lo que suma un arma envenenada / un óleo en este golpe
      if(cg && cg.dados > 0) formula += ` + ${cg.dados}d${arma ? FichaCombate.tipoAtaque(arma) : 4}`;   // ✨ Arma bendecida (2026-10-24); sin arma, d4
      if(cg && cg.fijo) formula += ` + ${cg.fijo}`;
      return formula;
    }
    const H = {
      soy: lado => ui.soy(lado),
      // Qué dado tira cada botón del duelo y su 🔍 (2026-10-08, ver «vista» en comun/duelo.js). Sin tirar nada: la misma cuenta que el gancho.
      vista: (d, campo, modo) => {
        const S = getS(), c = compute();
        const L = clave => { try{ return typeof FichaLupa !== 'undefined' && typeof lupaFila === 'function' ? FichaLupa.contenido(S, clave) : {titulo: '', html: ''}; }catch(err){ return {titulo: '', html: ''}; } };
        const f = (valor, st, est) => { const r = Combatiente.tirarStat(valor, est || S.efectos, st); return r ? r.formula : fmt(num(valor)); };
        const ciegoEva = Combatiente.ciegoContraDistancia(d, S.efectos);   // 🙈 ciego contra un ataque a distancia: la Evasión, a la mitad
        const arma = armaDelInv(d.ataque && d.ataque.armaId);
        if(campo === 'pdg' && d.hab){
          const t = d.hab.tira || {};
          if(t.formula) return {formula: t.formula, titulo: t.etq || '', html: ''};
          return t.stat ? {formula: f(num(c.final[t.stat]) + num(t.bono), t.stat), ...L('stat:' + t.stat)} : null;
        }
        if(campo === 'contra') return modo ? {formula: modo === 'eva' ? Combatiente.conFijo(f(num(c.final[modo]), modo, ciegoEva), Combatiente.fantasmaEvaHab(d, st => num(c.final[st]))) : f(num(c.final[modo]), modo, null), ...L('stat:' + modo)} : null;   // 👻 + el Paso fantasma
        if(campo === 'eva'){ const ee = evaEsp(d); return {formula: Combatiente.conFijo(f(num(c.final.eva) + ee.val, 'eva', ciegoEva), ee), ...L('stat:eva')}; }
        if(campo === 'parry'){ const it = modo ? S.inventario.find(x => x.id === modo) : null; return {formula: f(statParaArma('parry', it), 'parry', ciegoEva), ...L('stat:parry')}; }   // 🙈🛡
        if(campo === 'pdg'){
          const tipo = d.ataque.tipo;
          const extra = tipo === 'habilidad-arma' ? num(d.ataque.mods && d.ataque.mods.pdg) : tipo === 'contra' ? statParaArma('pdgcontra', arma) + (d.ataque.contraHab ? 2 : 0) : tipo === 'oportunidad' ? statParaArma('pdgopor', arma) : 0;
          const costo = tipo === 'oportunidad' || tipo === 'contra' ? FichaCombate.costoAtaqueEspecial(arma, tipo, S) : FichaCombate.costoAtaque(S, arma);
          return {formula: f(FichaCombate.pdgParaArma(S, arma).valor + (Number.isNaN(extra) ? 0 : extra), 'pdg'), ...L('atacar:' + (arma ? arma.id : '')),
            costo: Combatiente.costoAtaqueLineas({tipoArma: FichaCombate.tipoAtaque(arma), arma, hechos: FichaCombate.ataquesConArma(S, arma), costo, tiene: num(S.nitros), ataque: tipo, fueraTurno: d.ataque.fueraTurno, porArma: true, valorDe: st => c.final[st]})};
        }
        if(campo === 'fuerza'){
          const l = L('stat:fue');
          return {formula: f(FichaAcciones.fuerzaGolpeValorConArma(S, arma), 'fue'), titulo: 'Fuerza del golpe',
            html: l.html + (arma && typeof lupaSeccion === 'function' ? lupaSeccion('Más el peso del arma', lupaFila(esc(arma.nombre), '+' + fmt(num(arma.peso)))) : '')};
        }
        if(campo === 'bloqueo'){
          const it = (d.defensa && d.defensa.itemId ? S.inventario.find(x => x.id === d.defensa.itemId) : null) || ((armasYEscudosParaParry()[0] || {}).item) || null;
          if(!it) return null;
          const firme = Combatiente.bloqueoFirme(st => c.final[st], num((S.ataquesArma || {})._golpe));
          return {formula: f(FichaCombate.bloqueoValor(S, it) + firme, 'bloqueo'), ...L('stat:bloqueo'), titulo: `Bloqueo · ${it.nombre}`};
        }
        if(campo === 'dano'){
          const a = arma || (FichaCombate.armasEquipadasConDano(S)[0] || {}).item || null;
          const ae = Combatiente.armaElementalDelGolpe(S.efectos, d.id, a ? {id: a.id, nombre: a.nombre} : null);   // 🔥 (2026-11-04): que se vea antes de tirar
          return {formula: formulaDano(d, a), ...(a ? L('danio:' + a.id) : {titulo: 'Daño sin arma', html: ''})};
        }
        return null;
      },
      controlDe: lado => ui.controlDe ? ui.controlDe(lado) : '',
      registrarTirada: (origen, r) => ui.registrarTirada(origen, r),
      // El ataque de siempre (paga los No2 y tira el PdG).
      atacar: d => {
        const S = getS();
        const arma = d.ataque.armaId ? S.inventario.find(x => x.id === d.ataque.armaId) || null : null;
        // Un arma envenenada, un óleo: este ataque gasta una carga (pegue o no), recién cuando se pagó (cancelar no la gasta).
        const gastar = () => { const gc = Combatiente.gastarCarga(S.efectos, d.id, {id: arma ? arma.id : d.ataque.armaId, nombre: arma ? arma.nombre : d.ataque.armaNombre}); if(gc.cambio) ui.cambio(['efectos']); if(gc.carga) ui.toast(Combatiente.cargaTxt(gc.carga)); };
        if(d.ataque.tipo === 'habilidad-arma') gastar();   // (los No2 ya los cobró la habilidad)
        const uiA = {...ui, alPagar: paga => { gastar(); anotarPago(S, d.id, paga); }, fueraTurno: !!d.ataque.fueraTurno};
        if(d.ataque.tipo === 'habilidad-arma'){   // los No2 del ataque ya los cobró la habilidad: solo se tira el PdG (con lo que le suma)
          tirarValorStat(arma ? `PdG · ${arma.nombre}` : 'PdG', FichaCombate.pdgParaArma(S, arma).valor + num(d.ataque.mods && d.ataque.mods.pdg), 'pdg');
          return;
        }
        if(d.ataque.tipo === 'normal') FichaAcciones.atacarConArma(S, arma, undefined, uiA); else FichaAcciones.ataqueEspecialConArma(S, arma, d.ataque.tipo, undefined, uiA);
      },
      // ✍ El PdG elegido a mano (2026-10-21, dueño: «las mismas reglas que el botón»): paga (Sentado, sin No2, el conteo) y gasta lo que suma al
      // golpe, sin tirar (`ui.sinTirada` en FichaAcciones.atacarConArma / ataqueEspecialConArma).
      pagarManual: async d => {
        const S = getS();
        const arma = d.ataque.armaId ? S.inventario.find(x => x.id === d.ataque.armaId) || null : null;
        const gastar = () => { const gc = Combatiente.gastarCarga(S.efectos, d.id, {id: arma ? arma.id : d.ataque.armaId, nombre: arma ? arma.nombre : d.ataque.armaNombre}); if(gc.cambio) ui.cambio(['efectos']); if(gc.carga) ui.toast(Combatiente.cargaTxt(gc.carga)); };
        if(d.ataque.tipo === 'habilidad-arma'){ gastar(); return true; }
        const uiA = {...ui, alPagar: paga => { gastar(); anotarPago(S, d.id, paga); }, sinTirada: true, fueraTurno: !!d.ataque.fueraTurno};
        if(d.ataque.tipo === 'normal') await FichaAcciones.atacarConArma(S, arma, undefined, uiA); else await FichaAcciones.ataqueEspecialConArma(S, arma, d.ataque.tipo, undefined, uiA);
        return true;
      },
      // Un duelo cancelado que no cuenta como ataque (2026-10-15, dueño): se descuenta del conteo y se devuelven los No2 que pagó. → los No2 devueltos.
      // ↩ Una habilidad cancelada que no cuenta (P233, 2026-10-29): los No2, el SP y la vida que pagó. → qué se devolvió.
      devolverHab: d => {
        const S = getS(), p = (d.ataque && d.ataque.pagoHab) || {}, hechos = [];
        if(num(p.no2) > 0){ S.nitros = num(S.nitros) + num(p.no2); hechos.push(`${fmt(num(p.no2))} No2`); }
        if(num(p.sp) > 0){ S.spGastado = Math.max(0, num(S.spGastado) - num(p.sp)); hechos.push(`${fmt(num(p.sp))} SP`); }
        if(num(p.hp) > 0){ if(ui.fijarHp) ui.fijarHp(num(S.hp) + num(p.hp)); else S.hp = num(S.hp) + num(p.hp); hechos.push(`${fmt(num(p.hp))} de vida`); }
        const k = 'hab:' + p.habId;
        if(p.habId && S.ataquesArma && num(S.ataquesArma[k]) > 0) S.ataquesArma = {...S.ataquesArma, [k]: num(S.ataquesArma[k]) - 1};   // (una vez por turno)
        if(FichaCombate.devolverAtaqueDeHab(S, p)) hechos.push('el ataque del turno');   // ⚔ la que cuesta «como un ataque» (2026-11-29)
        ui.cambio(['nitros', 'vitals', 'refresh']);
        return hechos.join(', ');
      },
      devolverAtaque: d => {
        const S = getS();
        if(!d.ataque || d.ataque.tipo === 'habilidad-arma') return 0;
        const arma = d.ataque.armaId ? (S.inventario || []).find(x => x.id === d.ataque.armaId) || null : null;
        const pago = Combatiente.pagoDeDuelo(S.ataquesArma, d.id);   // lo que se pagó de verdad (sin No2 «de cualquier modo», menos que el costo)
        let costo;
        if(d.ataque.tipo === 'normal'){ FichaCombate.desregistrarAtaque(S, arma); costo = FichaCombate.costoAtaque(S, arma); }
        else costo = FichaCombate.costoAtaqueEspecial(arma, d.ataque.tipo, S);
        if(pago !== null) costo = pago;
        S.nitros = num(S.nitros) + costo;
        ui.cambio(['nitros', 'refresh']);
        return costo;
      },
      // 🏹 La flecha especial de un duelo cancelado antes de tirar, o que no cuenta (2026-10-28): vuelve al carcaj con su No2. → los No2 devueltos.
      devolverFlecha: d => {
        const v = d.ataque && d.ataque.flecha && d.ataque.flecha.vuelve, S = getS();
        let f = null;
        try{ f = v && JSON.parse(v.item); }catch(err){ console.error('La flecha a devolver no se pudo leer:', err); }
        if(!f || !FichaEquipo.devolverFlecha(S, f)) return 0;
        const no2 = Math.max(0, num(v.no2));
        S.nitros = num(S.nitros) + no2;
        ui.cambio(['inventario', 'nitros', 'refresh']);
        return no2;
      },
      // Para el crítico: el Crítico frecuente y potente del atacante (con el arma que usa).
      statsCritico: d => {
        const arma = armaDelInv(d.ataque.armaId);
        const f = statParaArma('crit', arma), p = statParaArma('critpot', arma);
        const conque = arma || (FichaCombate.armasEquipadasConDano(getS())[0] || {}).item || null;   // sin arma elegida: la principal (como el daño)
        const cc = Combatiente.cargaCritico(getS().efectos, d.id, {id: d.ataque.armaId, nombre: d.ataque.armaNombre});   // Ojo de asesino: el crítico de una carga
        return {frecuente: (Number.isNaN(f) ? 0 : Math.max(0, Math.round(f))) + cc.crit, potente: (Number.isNaN(p) ? 0 : Math.max(0, Math.round(p))) + cc.critpot, cargaPdg: cc.pdg, cargaPdgNombre: cc.nombre, ignora: Combatiente.ignoraResistCritArma(conque), d20: Math.max(0, Math.round(num(conque && conque.critD20)))};
      },
      // 🛡 Blindado (2026-10-20): inmune a los golpes críticos.
      blindado: () => (getS().efectos || []).some(e => e && e.activo !== false && e.blindado),
      // La Resistencia a crítico del defensor contra el Tipo del arma.
      resistenciaCritico: d => {
        const i = [4, 6, 8, 10, 12].indexOf(num(d.ataque.tipoDado));
        if(i < 0) return 0;
        const c = compute(), v = c.final['tipo' + (i + 1)];
        const vida = Combatiente.resCritPorVida(c.final.rescritmitad, c.final.rescritcuarto, getS().hp, c.final.hpmax);   // 🩹 Mañas / Contra las cuerdas
        return (Number.isNaN(v) ? 0 : Math.round(v)) + vida;   // puede ser negativa con Punto débil (2026-11-05)
      },
      // 🔥 El golpe entró: gasta uno de los golpes del Arma elemental (N22).
      golpePego: d => { const r = Combatiente.golpePego(getS().efectos, d.id); if(r.cambio){ ui.cambio(['efectos']); ui.toast(r.txt); } },
      // Los efectos al golpear del arma que el duelo resuelve uno por uno.
      efectosArma: d => {
        const S = getS();
        const arma = d.ataque.armaId ? S.inventario.find(x => x.id === d.ataque.armaId) || null : (FichaCombate.armasEquipadasConDano(S)[0] || {}).item || null;
        const cg = Combatiente.cargaDeDuelo(S.efectos, d.id);   // + los del arma envenenada / el óleo de este golpe
        return [...(arma ? arma.efectosGolpe || [] : []), ...(cg ? cg.efectos : [])].map(e => ({...EfectosGolpe.normalizar(e), stacks: num(e.stacks)}));
      },
      // El daño del arma del ataque (sin los efectos del golpe: los resuelve el duelo en su paso de efectos).
      dano: d => {
        const S = getS();
        const arma = d.ataque.armaId ? S.inventario.find(x => x.id === d.ataque.armaId) || null : (FichaCombate.armasEquipadasConDano(S)[0] || {}).item || null;
        // Sin arma: el daño sin arma (provisorio, P150) — antes avisaba y el duelo quedaba esperando.
        const formula = formulaDano(d, arma);
        const r = tirarDados(formula);
        if(r) FichaAcciones.gastarUnaTirada(S, r, ui, true);   // 💪 Empower: el +3 ya venía en el Daño; esta tirada lo gasta
        const ae = Combatiente.armaElementalDelGolpe(S.efectos, d.id, arma ? {id: arma.id, nombre: arma.nombre} : null);   // 🔥 el +1d6 del Arma elemental se tira aparte: que la Mesa lo diga
        if(r) ui.registrarTirada(`Daño · ${arma ? arma.nombre : 'sin arma'}${ae ? ` + ${ae.corto} (aparte)` : ''}`, r);
      },
      // Moneda Re-Roll o 🃏 wildcard: ¿tengo? / usarla para reabrir una tirada del duelo (`con`: 'moneda' | 'wildcard').
      rerollInfo: d => {
        const S = getS(), m = monedaReroll(S), w = wildcards(S);
        return m || w ? {disponible: true, moneda: !!m, wildcards: w, ...(m ? {donde: m.key === 'cinturon' ? 'el cinturón' : 'la mochila'} : {})} : {disponible: false};
      },
      rerollUsar: async (d, campo, con) => {
        const S = getS(), que = conQueReroll(S, con), m = monedaReroll(S);
        if(!que){ ui.toast(con === 'wildcard' ? 'No tenés wildcards' : 'No tenés una Moneda Re-Roll'); return false; }
        const ok = await ui.reabrir(d.id, campo, que);
        if(!ok){ ui.toast(`La tirada ya no se puede repetir (no se gastó la ${que === 'wildcard' ? 'wildcard' : 'moneda'})`); return false; }
        if(que === 'wildcard') gastarWildcard(getS(), ui);
        else setTimeout(() => tirarMonedaReroll(getS(), m, ui), 800);
        return true;
      },
      // Flash: las habilidades Flash que me sirven para esta tirada del duelo (se marcan ANTES de tirar) y su uso.
      flashOpciones: (d, campo) => {
        const S = getS();
        const sp = FichaBotonera.spMaximo(S) - num(S.spGastado);
        return S.habilidades.filter(h => Combatiente.flashPara(FichaBotonera.dueloDe(h), campo))   // regla común (comun/combatiente.js)
          .map(h => { const c = FichaBotonera.dueloDe(h).flash, costo = FichaHabilidades.parseCostoSp(h.costo); return {habId: h.id, nombre: h.nombre, bono: num(c.bono), en: c.en || [], ...(c.dodge ? {dodge: true, ...(num(c.dodgeN) > 0 ? {dodgeN: num(c.dodgeN)} : {})} : {}), costoSp: costo,
            costoTxt: ConfirmarTurno.textoFlash(costoFlashDe(h), {spAjeno: h.turnoAjenoSp}), motivoNo: costo > sp ? 'no te alcanzan los SP' : ''}; });
      },
      // Usarlo: «¿es tu turno?» — en turno ajeno cuesta el doble (P136); se cobra al contestar y el duelo suma el bono.
      flashUsar: (d, campo, modo, habId) => {
        const S = getS();
        const h = S.habilidades.find(x => x.id === habId), c = h && FichaBotonera.dueloDe(h);
        if(!c || c.modo !== 'flash' || !c.flash) return null;
        if(!Combatiente.flashPara(c, campo, modo)){ ui.toast(`${h.nombre} no vale para esta tirada (${modo === 'parry' ? 'Parry' : campo})`); return null; }
        return pagarFlash(S, h, ui).then(p => p ? {bono: num(c.flash.bono), etq: h.nombre, quien: (S.meta && S.meta.nombre) || 'Personaje', ...(c.flash.dodge ? {dodge: true, ...(num(c.flash.dodgeN) > 0 ? {dodgeN: num(c.flash.dodgeN)} : {})} : {})} : null);
      },
      // Habilidades dirigidas: la tirada de quien la usa (quien = 'atacante') o la de quien se resiste (quien = 'defensor', modo = el stat que eligió).
      habTirar: (d, quien, modo) => {
        const c = quien === 'atacante' ? d.hab.tira : (d.hab.contra || []).find(x => x.modo === modo);
        if(!c) return;
        const nombre = quien === 'atacante' ? `${d.hab.nombre} · ${c.etq}` : c.etq;
        // Tirada personalizada: la fórmula ya viene resuelta (X sustituida) desde la habilidad — acá solo se tira y se anuncia.
        if(c.formula){ const r = tirarDados(c.formula); if(r) ui.registrarTirada(nombre, r); else ui.toast(`No se pudo tirar «${c.etq}»: la fórmula «${c.formula}» no es válida (revisá la habilidad)`); return; }
        if(!c.stat) return;
        const v = Math.max(num(compute().final[c.stat]), num(c.min));   // 📜 el mínimo de calidad de un pergamino (2026-10-23)
        // 🙈 Ciego contra un hechizo dirigido de lejos (2026-10-20): su Evasión, a la mitad.
        const S = getS(), conCiego = quien !== 'atacante' && c.stat === 'eva' ? Combatiente.ciegoContraDistancia(d, S.efectos) : S.efectos;
        const pf = quien !== 'atacante' && c.stat === 'eva' ? Combatiente.fantasmaEvaHab(d, st => num(compute().final[st])) : {};   // 👻 el Paso fantasma
        const nom = pf.txt ? `${nombre} (${pf.txt})` : nombre;
        if(conCiego !== S.efectos){ const orig = S.efectos; S.efectos = conCiego; try{ tirarValorStat(nom, num(v) + num(c.bono), c.stat, pf.fijo); }finally{ S.efectos = orig; } Combatiente.gastarPasoFantasma(d, pf); return; }
        tirarValorStat(nom, num(v) + num(c.bono), c.stat, pf.fijo);
        Combatiente.gastarPasoFantasma(d, pf);
      },
      // «Cuánto tirarías»: la fórmula de dados de ese stat (para el botón de defensa).
      habValor: (d, quien, stat) => {
        const t = quien === 'atacante' && d.hab && d.hab.tira, v = Math.max(num(compute().final[stat]), t && t.stat === stat ? num(t.min) : 0);
        const f = formulaParaValor(num(v));
        const est = quien !== 'atacante' ? Combatiente.ciegoContraDistancia(d, getS().efectos) : getS().efectos;   // las mitades (Pajaritos, 🙈 ciego de lejos…)
        const pf = quien !== 'atacante' && stat === 'eva' ? Combatiente.fantasmaEvaHab(d, st => num(compute().final[st])) : {};   // 👻 «1d4+1» → «1d4+1+3»
        return f ? Combatiente.conFijo(f.formula, pf) + ' ÷2'.repeat(Combatiente.mitadesDeTirada(est, stat)) : fmt(num(v));
      },
      // ¿El objetivo de una habilidad dirigida puede parriar ahora? (sin arma ni escudo equipado, no hay Parry.)
      puedeParry: d => armasYEscudosParaParry().length > 0 && !Combatiente.expuesto(getS().efectos),   // Expuesto (Degollar): sin Parry
      // Cómo puede defenderse (elige a ciegas): Evasión, o Parry con cada arma o escudo equipado (siempre 1 No2).
      opcionesDefensa: d => {
        const S = getS();
        const ee = evaEsp(d), evaV = num(compute().final.eva) + ee.val, evaInfo = ee.txt ? ` (con ${ee.txt})` : '';
        const estEva = Combatiente.ciegoContraDistancia(d, S.efectos);   // 🙈 ciego contra un ataque a distancia: la Evasión, a la mitad
        // «cuánto tirarías»: la fórmula de dados de cada defensa (con las mitades de Lisiado/Pajaritos/Sentado…) y, para cada Parry, el Bloqueo que tirarías si ganás.
        const fx = (v, statId, estados) => { const f = formulaParaValor(v); if(!f) return fmt(num(v)); const mit = statId ? Combatiente.mitadesDeTirada(estados, statId) : 0; return f.formula + ' ÷2'.repeat(mit); };
        const c = compute();
        const sobre = c.sobrecarga;
        // 🔎 Cada penalidad dice de dónde sale (2026-11-11, dueño: «si la penalidad de −5 es por sobrepeso, debe ser claro; si es por otra razón,
        // también»): el sobrepeso con su cuenta (lo que pesa tu equipo y tu Carga máxima) y los estados que tocan la tirada (ModTirada.porQue).
        const porQue = () => '';   // 2026-12-18 (dueño: «el ÷2 rojo está dos veces… que aparezca solo una vez»): el porqué de los estados va en la 🔍 y en su globo, no abajo del botón
        const sobreCuenta = sobre > 0 ? `sobrepeso: ${Combatiente.sobrepesoCuentaTxt({peso: c.pesoEquipado, ranuras: c.ranurasDeMas, crg: num(c.final.crgmax)})} (te pasás ${fmt(sobre)})` : '';   // ⚖ con las ranuras de más (P312)
        const modEva = porQue(estEva, 'eva');
        // Con sobrepeso la Evasión pide elegir: pagar 1 No2 para tirar sin penalidad o tirar con −N. Se elige acá, en el cuadro del duelo.
        const ops = sobre > 0
          ? [{modo: 'evasion', itemId: 'pagado', etiqueta: `🏃 Evasión · pagando 1 No2 para evitar la penalidad de sobrepeso (−${fmt(sobre)})`, costo: 1, costoTxt: '1 No2 (para evitar el sobrepeso)', reglaNo2: Combatiente.defensaSinNo2(S.nitros, 1) ? {nombre: ((S.meta && S.meta.nombre) || 'Tu personaje').trim(), nitros: num(S.nitros), accion: 'Evasión pagando el sobrepeso'} : null, info: [`Evasión 🎲 ${Combatiente.conFijo(fx(evaV, 'eva', estEva), ee)}${evaInfo}`, `sin la penalidad de sobrepeso (−${fmt(sobre)})`, sobreCuenta, ...(modEva ? [modEva] : []), ...(num(S.nitros) < 1 && num(S.nitros) >= 0 ? ['⚠ sin No2: quedás en negativo (se descuenta al recargar)'] : [])]},
             {modo: 'evasion', itemId: 'penal', etiqueta: `🏃 Evasión · con la penalidad de sobrepeso −${fmt(sobre)}`, motivoNo: '', info: [`Evasión 🎲 ${Combatiente.conFijo(fx(evaV, 'eva', estEva), ee)} −${fmt(sobre)} (sobrepeso)${evaInfo}`, sobreCuenta, ...(modEva ? [modEva] : []), 'no gastás No2']}]
          : [{modo: 'evasion', itemId: '', etiqueta: '🏃 Evasión', motivoNo: '', info: [`Evasión 🎲 ${Combatiente.conFijo(fx(evaV, 'eva', estEva), ee)}${evaInfo}`, ...(modEva ? [modEva] : [])]}];
        // Sin arma ni escudo equipado no se puede parriar (regla del dueño, 2026-09-28).
        const gratis = Combatiente.parryGratis(st => c.final[st], num((S.ataquesArma || {})._parry));   // Parada fácil (2026-10-06)
        const disparo = Combatiente.contraDisparo(d);   // contra un disparo, Parry solo con escudo (2026-10-09)
        // 🚫 Contra un disparo, las armas que no sirven se ven apagadas, con el motivo (2026-10-29).
        if(disparo) armasYEscudosParaParry().filter(a => !Combatiente.sirveParaParry(a.item, true) && Combatiente.sirveParaParry(a.item, false)).forEach(a =>
          ops.push(Combatiente.parryApagado({modo: 'parry', itemId: a.item.id, itemNombre: a.item.nombre, etiqueta: `🗡 Parry · ${a.item.nombre}`, costo: 0, info: []}, 'contra un disparo solo se parrea con escudo')));
        armasYEscudosParaParry().filter(a => Combatiente.sirveParaParry(a.item, disparo)).forEach(a => {
          // ⚖ Con sobrepeso, +1 No2 (2026-11-11): el Parry y el «Poner escudo» cuestan 2; con Parada fácil, 1. Lo mismo que cobra parryConArma.
          const exP = num(Combatiente.extenuado(S.efectos));
          const costo = Combatiente.conExtenuado(S.efectos, Combatiente.costoParrySobrepeso(gratis, sobre));
          const costoTxt = Combatiente.costoParryTxt(gratis, sobre, costo > 0 ? exP : 0);
          // 🛡 Contra un disparo, el escudo que lo para se gasta (2026-11-11, dueño: «la flecha queda clavada en el escudo y se pierde 1 punto de
          // durabilidad»): se avisa en el botón, antes de elegir, con lo que le queda.
          const clava = disparo ? Combatiente.disparoClavadoTxt(a.item, FichaCalculo.durableItem(a.item) ? FichaCalculo.durActual(a.item) : null) : '';
          ops.push({modo: 'parry', itemId: a.item.id, itemNombre: a.item.nombre, escudo: String(a.item.tipoItem).startsWith('escudo'), etiqueta: `${String(a.item.tipoItem).startsWith('escudo') ? '🛡' : '🗡'} Parry · ${a.item.nombre}${!costo ? ' · gratis (Parada fácil)' : ''}${clava ? ' · −1 durabilidad' : ''}`, costo, costoTxt, reglaNo2: Combatiente.defensaSinNo2(S.nitros, costo) ? {nombre: ((S.meta && S.meta.nombre) || 'Tu personaje').trim(), nitros: num(S.nitros), accion: 'Parry'} : null,
            info: [`Parry 🎲 ${fx(statParaArma('parry', a.item), 'parry', estEva)}`, disparo ? 'si ganás, el disparo queda parado (sin Bloqueo)' : `si ganás, Bloqueo 🎲 ${fx(FichaCombate.bloqueoValor(S, a.item))}`, ...(clava ? [clava] : []), ...(Combatiente.recargoSobrepeso(sobre) ? [`+1 No2 por sobrepeso (${sobreCuenta.replace(/^sobrepeso: /, '')})`] : []), ...(porQue(estEva, 'parry') ? [porQue(estEva, 'parry')] : []), ...(Combatiente.faltaNo2(S.nitros, costo) && num(S.nitros) >= 0 ? ['⚠ sin No2: quedás en negativo (se descuenta al recargar)'] : [])]});
        });
        // 🏹 Parry a distancia (Shooter, 2026-10-12): con la habilidad y un arma a distancia en mano, contra cualquier ataque: Evasión contra el PdG,
        // siempre 2 SP (dueño: se usa en turno ajeno, así que no es un Flash que cuesta el doble) + el No2 de un disparo; si gana, cuenta como un Parry
        // (contraataque). Con arco, antes, el dodge roll.
        const hp = (S.habilidades || []).find(x => x && x.parryDistancia);
        if(hp) FichaCombate.armasEquipadasConDano(S).map(a => a.item).filter(it => it && it.armaDeRango).forEach(it => {
          const no2 = FichaCombate.costoAtaque(S, it), sp = Math.max(0, FichaBotonera.spMaximo(S, c) - num(S.spGastado)), arco = Combatiente.esArco(it);
          ops.push({modo: 'parrydist', itemId: it.id, itemNombre: it.nombre, etiqueta: `🏹 Parry a distancia · ${it.nombre}`, costo: no2, arco, contraEsquiva: true, contraTiro: true,   // 🏹 su contraataque propio: un disparo (P469)
            // (P469, 2026-12-13) Ya no se apaga: una defensa se hace aunque falten No2 (queda en negativo, como toda defensa; en negativo lo frena
            // sinReaccionesNo2, con el «Hacerlo igual»), y sin SP avisa y deja seguir (la mesa decide).
            info: [...(sp < 2 ? [`⚠ te falta SP (cuesta 2, tenés ${fmt(sp)}): igual podés, lo decide la mesa`] : []), ...(Combatiente.faltaNo2(S.nitros, no2) && num(S.nitros) >= 0 ? [`⚠ te faltan No2 (cuesta ${fmt(no2)}): quedás en negativo, como en cualquier defensa`] : []), `Evasión 🎲 ${Combatiente.conFijo(fx(evaV + num(hp.parryDistEva), 'eva', estEva), ee)}${num(hp.parryDistEva) ? ` (con +${fmt(num(hp.parryDistEva))} del nivel 2)` : ''}${evaInfo}`, `${fmt(no2)} No2 del disparo + 2 SP`,
              arco ? 'si ganás, podés contraatacarle con un disparo (su No2): antes, el dodge roll (alejarte 1 casillero, pagando sus No2)' : 'si ganás, podés contraatacarle con un disparo (su No2)']});
        });
        // ⚔ Contraataque (Warrior, 2026-10-13): con la habilidad, si esquiva con la Evasión puede contraatacar (2 SP + un primer ataque).
        const sinContra = Combatiente.motivoSinContra(d, H.armaContra(d));   // ⚔ solo cuerpo a cuerpo (2026-11-27)
        if((S.habilidades || []).some(x => x && x.contraEsquiva)) ops.filter(o => o.modo === 'evasion' || o.modo === 'parry').forEach(o => { o.contraEsquiva = true; o.info = [...o.info, sinContra ? `⚔ Contraataque: ahora no (${sinContra})` : `⚔ si ganás ${o.modo === 'evasion' ? 'la Evasión' : 'el Parry'}, podés contraatacar con +2 PdG (Contraataque: 2 SP + un primer ataque), si lo alcanzás`]; });
        if(num(compute().final.gentileza) > 0) ops.filter(o => o.modo === 'parry').forEach(o => { o.info = [...o.info, sinContra ? `⚔ Devolver gentileza: ahora no (${sinContra})` : '⚔ si ganás el Parry y el Bloqueo, podés contraatacar (Devolver gentileza)']; });
        // Stun (2026-10-06): no puede hacer nada; si lo atacan, su Evasión es 1 (sin Parry ni pagar el sobrepeso).
        if(Combatiente.stuneado(S.efectos)) return [{modo: 'evasion', itemId: '', etiqueta: '🏃 Evasión · Stun: 1', motivoNo: '', info: ['⚡ Stun: no puede hacer nada; su Evasión es 1']}];
        return Combatiente.sinReaccionesNo2(ops, S.efectos);   // Expuesto (Degollar): sin Parry
      },
      defender: (d, modo, itemId) => {
        const S = getS();
        // 🙈 Ciego contra un ataque a distancia (2026-10-20): mientras se tira esta Evasión, una marca más que la parte a la mitad.
        if(Combatiente.ciegoContraDistancia(d, S.efectos) !== S.efectos){   // (y el «Poner escudo» contra un disparo, 2026-12-17)
          const orig = S.efectos;
          S.efectos = Combatiente.ciegoContraDistancia(d, orig);
          try{ return H._defender(d, modo, itemId); }finally{ S.efectos = orig; }
        }
        return H._defender(d, modo, itemId);
      },
      _defender: (d, modo, itemId) => {
        const S = getS();
        if(modo === 'parry') FichaAcciones.parryConArma(S, itemId ? S.inventario.find(x => x.id === itemId) || null : null, undefined, ui, {disparo: Combatiente.contraDisparo(d)});
        else if(modo === 'parrydist'){   // 🏹 Parry a distancia: cobra (2 SP siempre, y el No2 del disparo) y tira la Evasión
          const it = S.inventario.find(x => x.id === itemId) || null, ee = evaEsp(d);
          FichaAcciones.gastarSp(S, 2, ui, 'Parry a distancia');   // 🩸 Maldito
          const pagoDist = it ? FichaCombate.costoAtaque(S, it) : 0;
          S.nitros = num(S.nitros) - pagoDist;
          FichaAcciones.tormentaPj(S, pagoDist, 'el Parry a distancia', ui);
          ui.cambio(['nitros', 'vitals']);
          const pdMas = num(((S.habilidades || []).find(x => x && x.parryDistancia) || {}).parryDistEva);   // ⬆ nivel 2 (P469): Evasión +2
          tirarValorStat(`Evasión (Parry a distancia${it ? ' · ' + it.nombre : ''}${pdMas ? ', +' + pdMas + ' del nivel 2' : ''}${ee.txt ? ', ' + ee.txt : ''})`, num(compute().final.eva) + ee.val + pdMas, 'eva', ee.fijo);
          Combatiente.gastarPasoFantasma(d, ee);
        }
        else if(itemId === 'pagado' || itemId === 'penal'){   // Evasión con sobrepeso: la elección ya se hizo en el cuadro del duelo
          const sobre = compute().sobrecarga;
          if(itemId === 'pagado') FichaAcciones.sobrepesoPagar(S, ui);   // sin No2 queda en negativo (2026-10-06)
          const ee = evaEsp(d);
          tirarValorStat(ee.txt ? `Evasión (${ee.txt})` : 'Evasión', num(compute().final.eva) + ee.val, 'eva', ee.fijo, itemId === 'pagado' ? 'pagado' : 'penal', sobre);
          Combatiente.gastarPasoFantasma(d, ee);
        }
        else { const ee = evaEsp(d); tirarValorStat(ee.txt ? `Evasión (${ee.txt})` : 'Evasión', num(compute().final.eva) + ee.val, 'eva', ee.fijo); Combatiente.gastarPasoFantasma(d, ee); }
      },
      // La Fuerza del golpe del atacante contra el Bloqueo del defensor (Fue + peso de su arma).
      fuerza: d => FichaAcciones.fuerzaGolpeConArma(getS(), armaDelInv(d.ataque.armaId), ui, num(d.ataque.mods && d.ataque.mods.fuerza)),   // + lo de la habilidad (el Dash, 2026-10-26)
      // El Bloqueo del defensor con el mismo arma o escudo con el que hizo Parry.
      bloquear: d => {
        const it = d.defensa && d.defensa.itemId ? getS().inventario.find(x => x.id === d.defensa.itemId) || null : null;
        ui.setParry(null);
        // Con el arma o escudo del Parry; si ya no está, con el primero que haya en mano; sin nada, no hay Bloqueo.
        const conQue = it || ((armasYEscudosParaParry()[0] || {}).item) || null;
        if(!conQue){ ui.toast(Combatiente.SIN_ARMA_DEFENSA); return; }
        FichaAcciones.bloqueoConArma(getS(), conQue, ui);
      },
      // Con qué arma contraataca (la del Parry si es un arma con daño; si no, la primera arma equipada con daño).
      armaContra: d => {
        const S = getS();
        const usada = d.defensa && d.defensa.itemId ? S.inventario.find(x => x.id === d.defensa.itemId) : null;
        // 🏹 El contraataque del Parry a distancia (dueño, 2026-12-13: «específicamente le dé un contraataque y es parte del skill»): un disparo con el
        // arma con la que interceptó, contra cualquier ataque (`tiro`: no pide cuerpo a cuerpo; Combatiente.motivoSinContra).
        if(d.defensa && d.defensa.modo === 'parrydist' && usada && usada.armaDeRango)
          return {armaId: usada.id, armaNombre: usada.nombre, tipoDado: FichaCombate.tipoAtaque(usada), alcance: FichaCombate.alcanceDeArma(S, usada), tiro: true, maestria: Combatiente.maestriaTxt(st => compute().final[st], usada, 'contra')};
        const todas = FichaCombate.armasEquipadasConDano(S);
        // ⚔ Solo con un arma cuerpo a cuerpo (dueño, 2026-11-27): un arco, una ballesta o una varita no sirven; si hay una cuerpo a cuerpo en la otra
        // mano, con esa. Con las manos vacías, a puño (como siempre). Con solo armas de rango: `sinCuerpo` (no se ofrece).
        const conDano = todas.filter(a => Combatiente.sirveParaContra(a.item));
        const enMano = (S.inventario || []).filter(i => i && i.equipado && !FichaCalculo.itemRoto(i) && FichaCombate.esMano(i.tipoItem) && FichaCombate.esArma(i.tipoItem));   // (una varita no tiene daño: también cuenta)
        if(!conDano.length && enMano.length && !enMano.some(i => Combatiente.sirveParaContra(i))) return {armaId: '', armaNombre: '', tipoDado: 0, alcance: 1, sinCuerpo: true};
        const it = (usada && conDano.some(a => a.item.id === usada.id)) ? usada : (conDano.length ? conDano[0].item : null);
        return {armaId: it ? it.id : '', armaNombre: it ? it.nombre : '', tipoDado: FichaCombate.tipoAtaque(it), alcance: FichaCombate.alcanceDeArma(S, it), maestria: Combatiente.maestriaTxt(st => compute().final[st], it, 'contra')};   // ⚔ lo de las maestrías, para el cuadro (2026-11-20)
      },
      // ⚔ Contraataque (Warrior, 2026-10-13, dueño): al esquivar, 2 SP (siempre: es en turno ajeno) — el No2 de un primer ataque lo cobra el
      // duelo nuevo al tirar el PdG. Sin límite, mientras alcancen los recursos: si falta SP o No2, no se contraataca. '' = cobrado.
      contraPasiva: () => num(compute().final.gentileza) > 0,   // ⚔ Devolver gentileza (2026-11-05)
      contraEsquivaPagar: (d, armaC) => {
        const S = getS(), c = compute();
        // 🏹 El del Parry a distancia ya está pago (los 2 SP de la habilidad): solo el No2 del disparo, que cobra el duelo nuevo al tirar el PdG.
        if(d.defensa && d.defensa.contraTiro){
          const arma = armaDelInv(armaC && armaC.armaId), no2 = FichaCombate.costoAtaqueEspecial(arma, 'contra', S);
          if(Combatiente.faltaNo2(S.nitros, no2)) return `te faltan No2 (el disparo cuesta ${fmt(no2)}, tenés ${fmt(num(S.nitros))})`;
          return '';
        }
        if(!(S.habilidades || []).some(x => x && x.contraEsquiva)) return 'no tenés la habilidad Contraataque';
        const sp = Math.max(0, FichaBotonera.spMaximo(S, c) - num(S.spGastado));
        const arma = armaDelInv(armaC && armaC.armaId);
        const no2 = FichaCombate.costoAtaqueEspecial(arma, 'contra', S);
        if(sp < 2) return `te falta SP (cuesta 2, tenés ${fmt(sp)})`;
        if(Combatiente.faltaNo2(S.nitros, no2)) return `te faltan No2 (el contraataque cuesta ${fmt(no2)}, tenés ${fmt(num(S.nitros))})`;
        FichaAcciones.gastarSp(S, 2, ui, 'contraataque');   // 🩸 Maldito
        ui.cambio(['vitals']);
        ui.toast('⚔ Contraataque: −2 SP');
        return '';
      },
    };
    return H;
  }

  /* ---------- La ventana de la Moneda Re-Roll (2026-10-02, hoja de ruta A6a: la usan la ficha y el mapa) ----------
     rerollHtml(S, lista): el aviso (¿tiene moneda?) y la lista de "mis últimas tiradas" (comun/tiradas-propias.js) con su botón
     (`data-rerollpick` = la clave) o "ya usó su re-roll". repetirTirada(u, registrar): vuelve a tirar los mismos dados de una tirada
     (con sus mismos bonos y mitades) y la registra con registrar(origen, r); false si no se puede. */
  function rerollHtml(S, lista){
    const m = monedaReroll(S), w = wildcards(S);
    lista = (lista || []).filter(h => !/^🪙 Moneda Re-Roll/.test(String(h.origen)));
    const partes = [];
    if(m) partes.push(`una Moneda Re-Roll en <b>${m.key === 'cinturon' ? 'el cinturón' : 'la mochila'}</b> (después se tira la moneda: par se conserva, impar se rompe)`);
    if(w) partes.push(`<b>${w} wildcard${w === 1 ? '' : 's'}</b> 🃏 (se gasta al usarla)`);
    const aviso = partes.length
      ? `Tenés ${partes.join(' y ')}. Elegí qué tirada repetir: no cuesta No2.`
      : `No tenés una Moneda Re-Roll equipada (cinturón o mochila) ni wildcards. Podés ver tus últimas tiradas igual.`;
    const filas = lista.length ? lista.map(h => {
      const usada = TiradasPropias.usada(h, S.rerollUsados);
      const botones = `<button type="button" class="mini" data-rerollpick="${esc(h.clave)}" data-rerollcon="moneda"${m ? '' : ' disabled'}>🪙 Moneda</button>`
        + (w ? `<button type="button" class="mini" data-rerollpick="${esc(h.clave)}" data-rerollcon="wildcard" title="Gastar una wildcard">🃏 Wildcard</button>` : '');
      return `<div class="item"><div class="ihead"><div><div class="iname">${esc(h.origen)}</div><div class="idesc">${esc(h.formula || '')}${h.rolls && h.rolls.length ? ' → ' + h.rolls.join(' + ') : ''}${num(h.mod) ? ' ' + (num(h.mod) > 0 ? '+' : '−') + ' ' + Math.abs(num(h.mod)) : ''} = <b>${fmt(num(h.total))}</b></div></div>
      ${usada ? '<span class="tag">ya se repitió</span>' : `<div style="display:flex;gap:6px;flex:none">${botones}</div>`}</div></div>`;
    }).join('') : '<div class="hint">Todavía no hiciste ninguna tirada.</div>';
    return {aviso, filas};
  }
  function repetirTirada(u, registrar, toast){
    const mit = (String(u.formula || '').match(/÷2/g) || []).length;
    const base = String(u.formula || '').replace(/÷2/g, '').replace(/\+\s*\d+\s*⚡/g, '');
    const p = typeof parseDados === 'function' ? parseDados(base) : null;
    if(!p || !p.dados.length){ if(toast) toast('No se puede repetir esa tirada'); return false; }
    const rolls = [];
    p.dados.forEach(g => { for(let k = 0; k < g.n; k++) rolls.push(1 + Math.floor(Math.random() * g.caras)); });
    const total = Combatiente.aplicarMitades(rolls.reduce((a, b) => a + b, 0) + num(u.mod), mit);
    registrar(`${String(u.origen).replace(/ \(re-roll\)$/, '')} (re-roll)`, {formula: u.formula, rolls, mod: u.mod, total, estados: u.estados});
    return true;
  }
  // Usar la moneda (o una 🃏 wildcard, `con`) en una tirada: la marca (una por tirada), la repite y, con la moneda, un momento después la tira.
  function usarReroll(S, h, ui, con){
    const que = conQueReroll(S, con), m = monedaReroll(S);
    if(!h || !que || TiradasPropias.usada(h, S.rerollUsados)) return false;
    S.rerollUsados = [...(S.rerollUsados || []), h.clave, ...(h.docId && h.docId !== h.clave ? [h.docId] : [])].slice(-50);
    if(!repetirTirada(h, ui.registrarTirada, ui.toast)) return false;
    if(que === 'wildcard') gastarWildcard(S, ui);
    else setTimeout(() => tirarMonedaReroll(S, m, ui), 900);
    return true;
  }

  return {esMonedaReroll, monedaReroll, wildcards, conQueReroll, tirarMonedaReroll, rerollHtml, repetirTirada, usarReroll, costoFlashDe, pagarFlash, usarFlashFueraDelDuelo, hooks};
})();
