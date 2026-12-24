/* =========================================================
   INV-DUELO — lo que el duelo (comun/duelo.js) le pide a una invocación, fuera de la ficha (paso 4, etapa 4e, tanda 4 de
   docs/plan-paso4-etapa4.md, 2026-10-01)
   Lo que antes eran las ramas «si el lado es una invocación» de window.DUELO_HOOKS (ficha-personaje/js/11) y pagarFlashInv /
   costoFlashInv (js/04), copiado tal cual: atacar, crítico, efectos del arma, daño, Flash, habilidad dirigida, defensa, Fuerza
   del golpe, Bloqueo y contraataque. Un lado del duelo que es una invocación lleva ref = «fichaId~invId».
   hooks(ui) → los ganchos (cada uno busca su invocación con ui.inv(lado)). ui = {
     inv(lado) → la invocación (el objeto vivo, se cambia en el lugar) o null,
     registrar(origen, r) → publica una tirada (la ficha: registrarTirada; el mapa: a la Mesa y 'tirada-registrada'),
     toast(t), confirmar?(texto) → bool o promesa (por defecto, el cartel del juego: Confirmar.preguntar), cambiar(fn) → hace fn (que cambia la invocación; si devuelve false no cambió nada) y lo guarda/dibuja,
     parry → el Set de invocaciones con un Parry esperando su Bloqueo, soy(lado), controlDe(lado) }.
   pagarFlash(inv, h, ui) (async) y costoFlash(h): el ⚡ Flash de una invocación (como un creep: cooldown y vida).
   Necesita comun/inv-calculo.js, inv-acciones.js, combatiente.js, efectos-golpe.js, confirmar-turno.js y tiradas.js.
   ========================================================= */
const InvDuelo = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n*100)/100;
  const I = () => InvCalculo, A = () => InvAcciones;

  // ⚡ Flash de una invocación (igual que un creep, P135/P136): cooldown y vida — el doble en turno ajeno —, nunca No2.
  const costoFlash = h => ({cd: num(h.cd), hp: num(h.hpCosto)});
  async function pagarFlash(inv, h, ui){
    const motivo = Combatiente.bloqueoHab(h, {hp: inv.hp});
    if(motivo){ ui.toast(`${inv.nombre}: ${h.nombre || 'Habilidad'} no se puede usar — ${motivo}`); return null; }
    const p = await ConfirmarTurno.flash(`⚡ ${h.nombre || 'Flash'}`, costoFlash(h), {quien: inv.nombre});
    if(!p) return null;
    if(p.hp > 0 && num(inv.hp) <= p.hp){ ui.toast(`${inv.nombre}: no le alcanza la vida para ${h.nombre} (${fmt(p.hp)} HP)`); return null; }
    ui.cambiar(() => {
      h.cdActual = p.cd;
      if(p.hp > 0) inv.hp = num(inv.hp) - p.hp;
    });
    return p;
  }

  // ⚔ El Contraataque de una invocación (2026-12-02, cola «Las invocaciones no contraatacan nunca»: las reglas de combate son las mismas para personajes,
  // creeps e invocaciones): la habilidad con `contraEsquiva`, como la de un creep; se paga con su cooldown como un Flash en turno ajeno (un 50 % más,
  // mínimo +1: Combatiente.costoFlash; las invocaciones no usan SP).
  const contraHab = inv => inv && (inv.habilidades || []).find(h => h && h.contraEsquiva) || null;
  function contraListo(inv){
    const h = contraHab(inv);
    if(!h) return {h: null, motivo: 'no tiene la habilidad Contraataque'};
    return {h, motivo: num(h.cdActual) > 0 ? `${h.nombre} está en cooldown (${fmt(num(h.cdActual))})` : ''};
  }

  function hooks(ui){
    // Evasión contra oportunidad / contra contraataque (2026-10-04): lo que suma a la Evasión contra el ataque de este duelo.
    const evaEsp = (inv, d) => inv ? Combatiente.evaExtraDuelo(d, st => num(I().modTotal(inv, st))) : {val: 0, txt: ''};
    const publicar = t => { if(!t) return; if(t.error){ ui.toast(t.error); return; } ui.registrar(t.origen, t.r); };
    // Una tirada de stat con su regla (el Parry cobra y deja el Bloqueo pendiente; el Bloqueo lo cierra): invTirarStat.
    function tirarStat(inv, statId, o){
      let p;
      ui.cambiar(() => {
        p = A().tirarStat(inv, statId, {...(o || {}), parryPendiente: ui.parry.has(inv.id)});
        if(p.error) return false;
        if(p.parry === 'sacar') ui.parry.delete(inv.id);
        if(p.parry === 'poner') ui.parry.add(inv.id);
        return !!p.parry;
      });
      if(p.error){ if(!Combatiente.errorReglaNo2(p, () => tirarStat(inv, statId, o))) ui.toast(p.error); return; }   // ⚖ en negativo: la regla, o hacerlo igual
      if(p.aviso) ui.toast(p.aviso);
      publicar(p.tirada);
    }
    // El ataque suelto (sin arreglos): cobra, cierra el Parry pendiente y tira el PdG: invAtacarSuelto.
    // Sin No2 suficientes pregunta «¿Atacar igual?» (B-7, 2026-10-02: antes se rechazaba): gasta los que tenga y deja la línea roja.
    // tipo: 'normal', 'oportunidad' o 'contra' (los dos últimos, como los creeps: lo de un primer ataque y el PdG especial de su arma).
    // `ui.confirmar` puede devolver una promesa (el mapa: el cartel del juego; un confirm() nativo congela la pestaña).
    // `sinTirada` (2026-10-21): el PdG elegido a mano — paga y gasta lo mismo, sin tirar. → true si pagó.
    async function atacarSuelto(inv, tipo, dueloId, sinTirada, bonoHab, armaId){
      if(armaId) A().ponerArma(inv, armaId);   // ⚔⚔ con cuál de sus dos armas (el ataque del duelo lo trae, 2026-11-07)
      const qs = Combatiente.preguntaSentado(inv.estados, inv.nombre);   // Sentado no puede atacar: avisa y deja seguir
      if(qs && !(await (ui.confirmar || (t => Confirmar.preguntar(t, {titulo: /Desarmad/.test(t) ? 'Desarmado' : 'Sentado', si: 'Atacar igual'})))(qs))) return false;
      const forzar = A().faltanNitros(inv, tipo);
      if(forzar && !(await (ui.confirmar || (t => Confirmar.preguntar(t, {titulo: 'Sin No2', si: 'Atacar igual'})))(A().preguntaSinNitros(inv, tipo)))) return false;
      // ⚖ Ya en No2 negativos (2026-11-03): la regla dice que no, pero con la mesa se puede hacer igual.
      if(Combatiente.defensaSinNo2(inv.nitros, A().costoAtaqueDe(inv, tipo))
        && !(await Combatiente.reglaNo2({nombre: inv.nombre, nitros: inv.nitros, accion: tipo === 'normal' ? 'atacar' : tipo === 'contra' ? 'contraatacar' : 'el ataque de oportunidad'}))) return false;
      let p;
      ui.cambiar(() => {
        p = A().pagarAtaque(inv, forzar, tipo);
        if(p.error) return false;
        if(dueloId){ const gc = Combatiente.gastarCarga(inv.estados || (inv.estados = []), dueloId, (x => { const a = Combatiente.armaPrincipal(x); return a ? {id: a.id, nombre: a.nombre} : null; })(inv)); if(gc.carga) p.carga = gc.carga; }   // un arma envenenada: recién pagado
        if(dueloId) Combatiente.anotarPagoDuelo(inv, dueloId, p.paga);   // lo pagado de verdad, por si se cancela y no cuenta
        if(tipo !== 'oportunidad' && tipo !== 'contra') ui.parry.delete(inv.id);   // atacar cierra el Parry que esperaba su Bloqueo
      });
      if(p.error){ ui.toast(p.error); return false; }
      A().alertaSinNitros(inv, p.forzado, tipo);
      if(p.carga) ui.toast(`${inv.nombre} · ${Combatiente.cargaTxt(p.carga)}`);
      if(!sinTirada) publicar(A().tiradaAtaque(inv, tipo, bonoHab));   // ⚔ +2 del Contraataque (2026-11-05)
      ui.toast(p.aviso);
      return true;
    }
    const ladoDe = (d, campo) => (campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor;
    return {
      soy: lado => ui.soy(lado),
      // Qué dado tira cada botón del duelo y su 🔍 (2026-10-08, ver «vista» en comun/duelo.js). Las tiradas se arman sin publicarse.
      vista: (d, campo, modo) => {
        const inv = ui.inv((campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor);
        if(!inv) return null;
        const L = clave => { try{ return typeof InvLupa !== 'undefined' && typeof lupaFila === 'function' ? InvLupa.contenido(inv, `inv:${inv.id}:${clave}`) : {titulo: '', html: ''}; }catch(err){ return {titulo: '', html: ''}; } };
        const F = (valor, st, ciegoDe) => { const t = A().tirada(ciegoDe ? {...inv, estados: Combatiente.ciegoContraDistancia(d, inv.estados)} : inv, '', valor, st); return t && t.r ? t.r.formula : fmt(num(valor)); };   // 🙈
        if(campo === 'pdg' && d.hab){
          const t = d.hab.tira || {};
          if(t.formula) return {formula: t.formula, titulo: t.etq || '', html: ''};
          return t.stat ? {formula: F(num(I().statValor(inv, t.stat)) + num(t.bono), t.stat), ...L('stat:' + t.stat)} : null;
        }
        if(campo === 'contra') return modo ? {formula: modo === 'eva' ? Combatiente.conFijo(F(num(I().statValor(inv, modo)), modo, true), Combatiente.fantasmaEvaHab(d, st => num(I().modTotal(inv, st)))) : F(num(I().statValor(inv, modo)), modo, false), ...L('stat:' + modo)} : null;   // 👻 + el Paso fantasma
        if(campo === 'eva'){ const ee = evaEsp(inv, d); return {formula: Combatiente.conFijo(F(I().statValor(inv, 'eva') + ee.val, 'eva', true), ee), ...L('stat:eva')}; }
        if(campo === 'parry') return {formula: F(I().parryValor(inv, modo || ''), 'parry', true), ...L('stat:parry')};   // 🙈🛡   // modo = la pieza (itemId), 2026-11-07
        if(campo === 'pdg'){
          const t = d.ataque.tipo === 'habilidad-arma'
            ? A().tirada(inv, 'PdG', I().statValor(inv, 'pdg') + num(d.ataque.mods && d.ataque.mods.pdg) + Combatiente.pdgExtraArma(st => I().modTotal(inv, st), Combatiente.armaEnMano(inv)), 'pdg')
            : A().tiradaAtaque(inv, d.ataque.tipo === 'normal' ? 'normal' : d.ataque.tipo, d.ataque.contraHab ? 2 : 0);
          const tipo = d.ataque.tipo;
          return {formula: t && t.r ? t.r.formula : '', ...L('atacar:'), costo: Combatiente.costoAtaqueLineas({tipoArma: Combatiente.armaEnMano(inv).tipoDado, arma: Combatiente.armaDeCombatiente(inv), hechos: Combatiente.ataquesConArmaCreep(inv), valorDe: st => I().modTotal(inv, st), ...(Combatiente.armasDeMano(inv).length > 1 ? {porArma: true} : {}),
            costo: tipo === 'habilidad-arma' ? 0 : A().costoAtaqueDe(inv, tipo === 'normal' ? undefined : tipo), tiene: num(inv.nitros), ataque: tipo})};
        }
        if(campo === 'fuerza') return {formula: F(I().statValor(inv, 'fue') + I().pesoArma(inv), 'fue'), ...L('stat:fue'), titulo: `${inv.nombre} · Fuerza del golpe`};
        if(campo === 'bloqueo') return {formula: F(I().bloqueoValor(inv, d.defensa && d.defensa.itemNombre || ''), 'bloqueo'), ...L('stat:bloqueo'), titulo: `${inv.nombre} · Bloqueo`};
        if(campo === 'dano'){ const t = A().dano(inv, d.ataque.tipo === 'habilidad-arma' ? (d.ataque.mods || {}) : null); return {formula: t && t.r ? t.r.formula : '', ...L('danio:')}; }
        return null;
      },
      registrarTirada: (origen, r) => ui.registrar(origen, r),   // el daño de una habilidad dirigida (duelo.js, tirarDanoHab)
      controlDe: lado => ui.controlDe ? ui.controlDe(lado) : '',
      // El ataque de siempre (paga los No2 y tira el PdG); con arreglos, los No2 ya los cobró la habilidad.
      atacar: d => {
        const inv = ui.inv(d.atacante);
        if(!inv) return;
        if(d.ataque.tipo === 'habilidad-arma' && (inv.estados || []).some(e => e && e.golpe)){   // un arma envenenada: los No2 ya los cobró la habilidad
          let gc = null;
          ui.cambiar(() => { gc = Combatiente.gastarCarga(inv.estados, d.id, (x => { const a = Combatiente.armaPrincipal(x); return a ? {id: a.id, nombre: a.nombre} : null; })(inv)); });
          if(gc && gc.carga) ui.toast(`${inv.nombre} · ${Combatiente.cargaTxt(gc.carga)}`);
        }
        if(d.ataque.tipo === 'habilidad-arma') publicar(A().tirada(inv, 'Atacar (PdG)', I().statValor(inv, 'pdg') + num(d.ataque && d.ataque.mods && d.ataque.mods.pdg) + Combatiente.pdgExtraArma(st => I().modTotal(inv, st), Combatiente.armaEnMano(inv)), 'pdg'));
        else return atacarSuelto(inv, d.ataque.tipo, d.id, false, d.ataque.contraHab ? 2 : 0, d.ataque.armaCreepId);
      },
      // ✍ El PdG elegido a mano (2026-10-21): paga y gasta lo que suma al golpe, sin tirar. → false si se canceló.
      pagarManual: async d => {
        const inv = ui.inv(d.atacante);
        if(!inv) return true;
        if(d.ataque.tipo === 'habilidad-arma'){
          if((inv.estados || []).some(e => e && e.golpe)){ let gc = null; ui.cambiar(() => { gc = Combatiente.gastarCarga(inv.estados, d.id, (x => { const a = Combatiente.armaPrincipal(x); return a ? {id: a.id, nombre: a.nombre} : null; })(inv)); }); if(gc && gc.carga) ui.toast(`${inv.nombre} · ${Combatiente.cargaTxt(gc.carga)}`); }
          return true;
        }
        return !!(await atacarSuelto(inv, d.ataque.tipo, d.id, true, 0, d.ataque.armaCreepId));
      },
      // Un duelo cancelado que no cuenta como ataque (2026-10-15): el conteo y los No2, de vuelta. → los No2 devueltos.
      // ↩ Una habilidad cancelada que no cuenta (P233, 2026-10-29): los No2, la vida y el cooldown. → qué se devolvió.
      devolverHab: d => {
        const inv = ui.inv(d.atacante), p = (d.ataque && d.ataque.pagoHab) || {};
        if(!inv) return '';
        let que = '';
        ui.cambiar(() => { que = InvAcciones.devolverHab(inv, p); });   // (con el ataque del turno, 2026-11-29)
        return que;
      },
      devolverAtaque: d => {
        const inv = ui.inv(d.atacante);
        if(!inv || !d.ataque || d.ataque.tipo === 'habilidad-arma') return 0;
        let costo = 0;
        ui.cambiar(() => { costo = InvAcciones.devolverAtaque(inv, d.ataque.tipo, Combatiente.pagoDeDuelo(inv, d.id), d.ataque.armaCreepId); });
        return costo;
      },
      // Las invocaciones siguen las mismas reglas que los creeps.
      statsCritico: d => {
        const inv = ui.inv(d.atacante);
        const f = I().statValor(inv, 'crit'), p = I().statValor(inv, 'critpot');
        const cc = Combatiente.cargaCritico(inv.estados, d.id, (x => { const a = Combatiente.armaPrincipal(x); return a ? {id: a.id, nombre: a.nombre} : null; })(inv));   // Ojo de asesino: el crítico de una carga
        return {frecuente: (Number.isNaN(f) ? 0 : Math.max(0, Math.round(f))) + cc.crit, potente: (Number.isNaN(p) ? 0 : Math.max(0, Math.round(p))) + I().famExtra(inv, 'critpot') + cc.critpot,   /* + Maestría en arcos */ cargaPdg: cc.pdg, cargaPdgNombre: cc.nombre,
          ignora: Combatiente.ignoraResistCritArma(Combatiente.armaDeCombatiente(inv)), d20: Math.max(0, Math.round(num(Combatiente.armaDeCombatiente(inv).critD20)))};
      },
      blindado: d => { const inv = ui.inv(d.defensor); return !!(inv && ((inv.estados || []).some(e => e && e.activo !== false && e.blindado) || Combatiente.planta(inv.estados))); },   // 🌱 la Planta también   // 🛡 (2026-10-20)
      resistenciaCritico: d => {
        const i = [4, 6, 8, 10, 12].indexOf(num(d.ataque.tipoDado));
        if(i < 0) return 0;
        const inv = ui.inv(d.defensor);
        return num(InvCalculo.critEfectivo(inv, i)) + (inv ? Combatiente.resCritPorVida(I().statValor(inv, 'rescritmitad'), I().statValor(inv, 'rescritcuarto'), inv.hp, inv.hpMax) : 0);   // 🩹 Mañas / Contra las cuerdas   // puede ser negativa con Punto débil (2026-11-05)   // con los estados (2026-10-12)
      },
      golpePego: d => { const inv = ui.inv(d.atacante); if(!inv || !(inv.estados || []).some(e => e && e.soloSiPega)) return; let r = null; ui.cambiar(() => { r = Combatiente.golpePego(inv.estados, d.id); }); if(r && r.cambio) ui.toast(r.txt); },   // 🔥 (N22)
      efectosArma: d => {
        const inv = ui.inv(d.atacante);
        const cg = Combatiente.cargaDeDuelo(inv.estados, d.id);   // + los del arma envenenada / el óleo de este golpe
        return [...Combatiente.armaEnMano(inv).efectosGolpe, ...(cg ? cg.efectos : [])].map(e => ({...EfectosGolpe.normalizar(e), stacks: num(e.stacks)}));
      },
      // El daño del arma (sin los efectos del golpe: los resuelve el duelo en su paso de efectos).
      dano: d => {
        const inv = ui.inv(d.atacante);
        if(!inv) return;
        const cg = Combatiente.cargaDeDuelo(inv.estados, d.id);   // lo que suma un arma envenenada / un óleo en este golpe
        const mods = d.ataque.tipo === 'habilidad-arma' ? {...(d.ataque.mods || {})} : (cg && (cg.fijo || cg.dados) ? {} : null);
        if(mods && cg && cg.fijo) mods.fijo = num(mods.fijo) + cg.fijo;
        if(mods && cg && cg.dados > 0) mods.dados = num(mods.dados) + cg.dados;   // ✨ Arma bendecida (2026-10-24)
        const t = A().dano(inv, mods);
        if(t) ui.registrar(t.origen, t.r);
      },
      rerollInfo: () => ({disponible: false}),
      flashOpciones: (d, campo) => {
        const inv = ui.inv(ladoDe(d, campo));
        return (inv.habilidades || []).filter(h => Combatiente.flashPara(h.duelo, campo)).map(h => ({habId: h.id, nombre: h.nombre, bono: num(h.duelo.flash.bono), en: h.duelo.flash.en || [], ...(h.duelo.flash.dodge ? {dodge: true} : {}),
          costoTxt: ConfirmarTurno.textoFlash(costoFlash(h)), motivoNo: Combatiente.bloqueoHab(h, {hp: inv.hp}).toLowerCase()}));   // invocación: como un creep (cooldown)
      },
      flashUsar: (d, campo, modo, habId) => {
        const inv = ui.inv(ladoDe(d, campo));
        const hi = (inv.habilidades || []).find(x => x.id === habId);
        if(!hi || !Combatiente.flashPara(hi.duelo, campo)) return null;
        if(!Combatiente.flashPara(hi.duelo, campo, modo)){ ui.toast(`${hi.nombre} no vale para esta tirada (${modo === 'parry' ? 'Parry' : campo})`); return null; }
        return pagarFlash(inv, hi, ui).then(p => p ? {bono: num(hi.duelo.flash.bono), etq: hi.nombre, quien: inv.nombre, ...(hi.duelo.flash.dodge ? {dodge: true} : {})} : null);
      },
      // Habilidades dirigidas: la tirada de quien la usa (quien = 'atacante') o la de quien se resiste (quien = 'defensor', modo = el stat que eligió).
      habTirar: (d, quien, modo) => {
        const inv = ui.inv(quien === 'atacante' ? d.atacante : d.defensor);
        const c = quien === 'atacante' ? d.hab.tira : (d.hab.contra || []).find(x => x.modo === modo);
        if(!c) return;
        const nombre = quien === 'atacante' ? `${d.hab.nombre} · ${c.etq}` : c.etq;
        // Tirada personalizada: la fórmula ya viene resuelta; acá solo se tira y se anuncia.
        if(c.formula){ const r = tirarDados(c.formula); if(r) ui.registrar(nombre, r); else ui.toast(`No se pudo tirar «${c.etq}»: la fórmula «${c.formula}» no es válida (revisá la habilidad)`); return; }
        if(!c.stat) return;
        const pf = quien !== 'atacante' && c.stat === 'eva' ? Combatiente.fantasmaEvaHab(d, st => num(I().modTotal(inv, st))) : {};   // 👻 el Paso fantasma
        publicar(A().tirada(quien !== 'atacante' && c.stat === 'eva' ? {...inv, estados: Combatiente.ciegoContraDistancia(d, inv.estados)} : inv, pf.txt ? `${nombre} (${pf.txt})` : nombre, num(I().statValor(inv, c.stat)) + num(c.bono), c.stat, pf.fijo));   // 🙈
        Combatiente.gastarPasoFantasma(d, pf);
      },
      habValor: (d, quien, stat) => {
        const inv = ui.inv(quien === 'atacante' ? d.atacante : d.defensor);
        const v = I().statValor(inv, stat);
        const f = formulaParaValor(num(v));
        const est = inv && quien !== 'atacante' ? Combatiente.ciegoContraDistancia(d, inv.estados) : (inv && inv.estados);   // las mitades (🙈 ciego de lejos…)
        const pf = inv && quien !== 'atacante' && stat === 'eva' ? Combatiente.fantasmaEvaHab(d, st => num(I().modTotal(inv, st))) : {};   // 👻 el Paso fantasma
        return f ? Combatiente.conFijo(f.formula, pf) + ' ÷2'.repeat(Combatiente.mitadesDeTirada(est, stat)) : fmt(num(v));
      },
      puedeParry: d => { const inv = ui.inv(d.defensor); return !!I().defensa(inv) && !Combatiente.expuesto(inv && inv.estados); },   // arma de verdad o escudo (2026-09-30)
      // Cómo puede defenderse (elige a ciegas): Evasión, o Parry con su arma o un escudo (siempre 1 No2).
      opcionesDefensa: d => {
        const inv = ui.inv(d.defensor);
        const fx = (v, statId, estados) => { const f = formulaParaValor(v); if(!f) return fmt(num(v)); const mit = statId ? Combatiente.mitadesDeTirada(estados, statId) : 0; return f.formula + ' ÷2'.repeat(mit); };
        const gratis = Combatiente.parryGratis(st => I().modTotal(inv, st), num(inv.parryTurno));   // Parada fácil (2026-10-06)
        const c = gratis ? 0 : Combatiente.costoParry();
        const ee = evaEsp(inv, d);
        const ops = [{modo: 'evasion', etiqueta: '🏃 Evasión', info: [`Evasión 🎲 ${Combatiente.conFijo(fx(I().statValor(inv, 'eva') + ee.val, 'eva', Combatiente.ciegoContraDistancia(d, inv.estados)), ee)}${ee.txt ? ` (con ${ee.txt})` : ''}`]}];
        // Parry con un arma o un escudo (regla del dueño, 2026-09-30); desde el 2026-10-21 también con un arma natural (va última).
        const disparo = Combatiente.contraDisparo(d), def = I().defensa(inv, {soloEscudo: disparo});   // contra un disparo, Parry solo con escudo
        if(Combatiente.stuneado(inv.estados)) return [{modo: 'evasion', etiqueta: '🏃 Evasión · Stun: 1', info: ['⚡ Stun: no puede hacer nada; su Evasión es 1']}];   // Stun (2026-10-06)
        if(Combatiente.planta(inv.estados) && !def) return [{modo: 'evasion', etiqueta: '🌱 Evasión · Planta: 1', info: ['🌱 Es una planta: no esquiva; su Evasión es 1']}];   // 2026-12-06
        if(Combatiente.planta(inv.estados)) ops[0] = {modo: 'evasion', etiqueta: '🌱 Evasión · Planta: 1', info: ['🌱 Es una planta: no esquiva; su Evasión es 1']};
        if(!def && disparo && I().defensa(inv)) ops.push(Combatiente.parryApagado({modo: 'parry', itemId: '', itemNombre: I().defensa(inv).nombre, etiqueta: `🗡 Parry · ${I().defensa(inv).nombre}`, costo: 0, info: []}, 'contra un disparo solo se parrea con escudo'));   // 🚫 (2026-10-29)
        const esArmaInv = x => !x.escudo && Combatiente.armasDeMano(inv).some(a => a.nombre === x.nombre);   // ⚔⚔ la segunda arma también es arma (2026-11-07)
        if(def) I().defensas(inv, {soloEscudo: disparo}).forEach(def => ops.push({modo: 'parry', itemId: def.id || def.nombre, itemNombre: def.nombre, escudo: !esArmaInv(def), natural: !!def.natural || (esArmaInv(def) && !!(Combatiente.armasDeMano(inv).find(a => a.nombre === def.nombre) || {}).natural), etiqueta: `${esArmaInv(def) ? '🗡' : '🛡'} Parry · ${def.nombre}${gratis ? ' · gratis (Parada fácil)' : ''}`, costo: c, reglaNo2: Combatiente.defensaSinNo2(inv.nitros, c) ? {nombre: inv.nombre, nitros: num(inv.nitros), accion: 'Parry'} : null,
          info: [`Parry 🎲 ${fx(I().parryValor(inv, def.id || def.nombre), 'parry', Combatiente.ciegoContraDistancia(d, inv.estados))}`, disparo ? 'si gana, el disparo queda parado (sin Bloqueo)' : `si ganás, Bloqueo 🎲 ${fx(I().bloqueoValor(inv, def.nombre))}`, ...(Combatiente.faltaNo2(inv.nitros, c) && num(inv.nitros) >= 0 ? ['⚠ sin No2: queda en negativo (se descuenta al recargar)'] : [])]}));   // 🛡 una por arma y por escudo (2026-11-03)
        // ⚔ Con el Contraataque (2026-12-02, como un creep): si gana la Evasión o el Parry, puede contestar (el duelo pregunta «¿Contraataca?»).
        const ct = contraListo(inv), sinContra = Combatiente.motivoSinContra(d, Combatiente.contraArmaDe(inv) ? null : {sinCuerpo: true});
        if(ct.h && !d.hab) ops.forEach(o => { o.contraEsquiva = true; o.info = [...(o.info || []), (ct.motivo || sinContra) ? `⚔ ${ct.h.nombre}: ahora no (${ct.motivo || sinContra})` : `⚔ si gana, puede contraatacar (${ct.h.nombre}: cooldown ${fmt(Combatiente.costoFlash({cd: ct.h.cd}, false).cd)} + un primer ataque)`]; });
        // 🔎 De dónde sale cada modificador (2026-11-11, dueño): «Modificado por: Pajaritos ÷2 · …» debajo de la Evasión y el Parry.
        // (2026-12-18, dueño) el «Modificado por: …» se sacó: el ÷2 ya va en la fórmula, y el porqué en la 🔍 y su globo.
        return Combatiente.sinReaccionesNo2(ops, inv.estados);   // Expuesto (Degollar): sin Parry
      },
      defender: (d, modo, itemId) => {
        const inv = ui.inv(d.defensor);
        if(!inv) return;
        if(modo === 'parry') tirarStat(inv, 'parry', {con: itemId || '', estados: Combatiente.ciegoContraDistancia(d, inv.estados)});   // 🙈🛡 (2026-12-17)   // 🛡 con la que eligió (2026-11-07)
        else { const ee = evaEsp(inv, d); publicar(A().tirada({...inv, estados: Combatiente.ciegoContraDistancia(d, inv.estados)}, ee.txt ? `Evasión (${ee.txt})` : 'Evasión', I().statValor(inv, 'eva') + ee.val, 'eva', ee.fijo)); Combatiente.gastarPasoFantasma(d, ee); }   // 🙈 ciego contra un ataque a distancia: la mitad
      },
      // La Fuerza del golpe del atacante contra el Bloqueo del defensor (Fue + peso de su arma).
      fuerza: d => {
        const inv = ui.inv(d.atacante);
        if(inv) publicar(A().tirada(inv, 'Fuerza del golpe', I().statValor(inv, 'fue') + I().pesoArma(inv), 'fue'));
      },
      // El Bloqueo con lo que hizo Parry (el duelo ya sabe que lo ganó).
      bloquear: d => {
        const inv = ui.inv(d.defensor);
        if(inv) tirarStat(inv, 'bloqueo', {trasParry: true, con: d.defensa && d.defensa.itemNombre || ''});   // 🛡 con lo que paró (2026-11-03)
      },
      // ⚔ Solo con un arma cuerpo a cuerpo (como un creep, 2026-12-02): la de la mano si sirve; si no, la otra que tenga en la mano (`armaCreepId`:
      // el ataque la usa); con solo un arco, una ballesta o una varita, `sinCuerpo` (el duelo no lo ofrece).
      armaContra: d => {
        const inv = ui.inv(d.defensor);
        const x = Combatiente.contraArmaDe(inv);
        if(!x) return {armaId: '', armaNombre: '', tipoDado: 0, sinCuerpo: true};
        const a = Combatiente.ataqueConSuArma(x.sc, 'contra', undefined, st => I().modTotal(x.sc, st));
        return {armaId: '', armaNombre: a.armaNombre, tipoDado: a.tipoDado, ...(x.otra ? {armaCreepId: x.otra} : {}), ...(a.maestria ? {maestria: a.maestria} : {})};
      },
      // ⚔ Devolver gentileza (la pasiva): contraatacar tras ganar el Parry y el Bloqueo.
      contraPasiva: d => { const inv = ui.inv(d.defensor); return !!inv && num(I().modTotal(inv, 'gentileza')) > 0; },
      // ⚔ Cobrar el Contraataque al elegir «Sí»: su cooldown, como un Flash en turno ajeno. '' = cobrado.
      contraEsquivaPagar: async d => {
        const inv = ui.inv(d.defensor);
        if(!inv) return 'no se encontró la invocación';
        const ct = contraListo(inv);
        if(!ct.h || ct.motivo) return ct.motivo || 'no tiene la habilidad Contraataque';
        const cd = Combatiente.costoFlash({cd: ct.h.cd}, false).cd;   // (Flash en turno ajeno: el cooldown, un 50 % más, mínimo +1)
        ui.cambiar(() => { ct.h.cdActual = cd; });
        ui.toast(`⚔ ${inv.nombre}: ${ct.h.nombre} (Flash en turno ajeno: cooldown ${fmt(cd)})`);
        return '';
      },
    };
  }

  return {hooks, pagarFlash, costoFlash};
})();
