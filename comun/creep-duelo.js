/* =========================================================
   CREEP-DUELO — lo que el duelo (comun/duelo.js) le pide a un creep, fuera de GM Tools (paso 4, etapa 4c, tanda 4 de
   docs/plan-paso4-etapa4.md, 2026-10-01)
   Lo que antes era window.DUELO_HOOKS de gm-toolset/js/12 (y pagarFlashCreep / tirarPdgDeArreglosCreep de js/04), copiado tal
   cual: su PdG (ataque normal, de oportunidad, contraataque o «con arreglos» de una habilidad), cómo se defiende (Evasión o
   Parry), la Fuerza del golpe, el Bloqueo, el daño de su arma, el crítico, los efectos al golpear, el ⚡ Flash y las tiradas de
   una habilidad dirigida. Así contestan igual GM Tools (con su creep en memoria) y el mapa (con la parte privada que escucha).
   hooks(ui) → los ganchos. ui = {
     creep(ref) → el creep para leer (o null), cambiar(ref, fn) → Promise con lo que devuelve fn(sc) (fn cambia el creep; si
     devuelve {error}, no se guarda y se avisa; Promise de null), publicar(sc, t) (una tirada de comun/creep-acciones.js:
     {origen, r}, {error} o null), toast(t), confirmar(texto) → bool, soy(lado) → bool, borrarParry(ref) }
   Necesita comun/combatiente.js, creep-calculo.js, creep-acciones.js, efectos-golpe.js, confirmar-turno.js y tiradas.js.
   ========================================================= */
const CreepDuelo = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n*100)/100;
  const C = () => CreepCalculo, A = () => CreepAcciones;
  const ATTR_IDS = ['con','fue','agl','des','esp'];
  const habStat = (sc, stat) => ATTR_IDS.includes(stat) ? num(sc[stat]) + C().modTotal(sc, stat) : C().statValor(sc, stat);

  // ⚡ Flash de un creep (P135, 2026-09-30): no gasta No2 (igual que en el personaje); su límite es el cooldown, y la vida si
  // la habilidad la cuesta.
  const costoFlash = h => ({cd: num(h.cd), hp: num(h.hpCosto)});
  function costoFlashTxt(h){ return ConfirmarTurno.textoFlash(costoFlash(h)); }
  // «¿Es el turno del creep?» (P136, regla del dueño): en su turno el Flash cuesta lo que dice la habilidad (cooldown y vida);
  // en turno ajeno, el doble. Nunca No2. Pregunta, revisa la vida y cobra; null = no se usó.
  // 💧 En modo SP (2026-10-27, el Arte de la guerra de creep): su SP en vez del cooldown (el doble en turno ajeno), como desde sus Acciones.
  const costoFlashDe = (sc, h) => C().modoSP(sc) ? {sp: C().costoSpHab(sc, h), hp: num(h.hpCosto)} : costoFlash(h);
  async function pagarFlash(ui, ref, habId){
    const sc = ui.creep(ref), h = sc && (sc.habilidades || []).find(x => x.id === habId);
    if(!h) return null;
    const motivo = C().bloqueoHab(sc, {...h, modo: 'auto'});
    if(motivo && !/No2/.test(motivo)){ ui.toast(`${sc.nombre}: ${h.nombre || 'Habilidad'} no se puede usar — ${motivo}`); return null; }   // (un Flash no gasta No2)
    const sp = C().modoSP(sc);
    if(sp && C().spActual(sc) < C().costoSpHab(sc, h)){ ui.toast(`${sc.nombre}: no le alcanza el SP para ${h.nombre || 'el Flash'} (cuesta ${fmt(C().costoSpHab(sc, h))}, tiene ${fmt(C().spActual(sc))})`); return null; }
    // ⚡ Con cooldown, en turno ajeno además paga su SP (dueño, 2026-12-11): `spAjeno` (en su turno, sin SP).
    const p = await ConfirmarTurno.flash(`⚡ ${h.nombre || 'Flash'}`, costoFlashDe(sc, h), {quien: sc.nombre, ident: {nombre: sc.nombre, ref: sc.id}, ...(sp ? {} : {spAjeno: C().costoSpHab(sc, h)})});
    if(!p) return null;
    if(!sp && num(p.sp) > C().spActual(sc) && !(await (typeof Confirmar !== 'undefined' ? Confirmar.preguntar(`${sc.nombre} tiene ${fmt(C().spActual(sc))} de SP y el ⚡ Flash en turno ajeno cuesta ${fmt(num(p.sp))}. ¿Usarlo igual? (queda en 0)`, {titulo: 'No le alcanza el SP', icono: '💧', si: 'Usarlo igual', no: 'No'}) : Promise.resolve(true)))) return null;
    return ui.cambiar(ref, c => {
      const hh = (c.habilidades || []).find(x => x.id === habId);
      if(p.hp > 0 && num(c.hp) <= p.hp) return {error: `${c.nombre}: no le alcanza la vida para ${h.nombre} (${fmt(p.hp)} HP)`};
      if(sp){ if(C().spActual(c) < num(p.sp)) return {error: `${c.nombre}: no le alcanza el SP para ${h.nombre} (cuesta ${fmt(num(p.sp))})`}; c.sp = Math.max(0, C().spActual(c) - num(p.sp)); }
      else{ if(hh) hh.cdActual = p.cd; if(num(p.sp) > 0) c.sp = Math.max(0, C().spActual(c) - num(p.sp)); }   // ⚡ y su SP, en turno ajeno (2026-12-11)
      if(p.hp > 0) c.hp = Math.max(0, num(c.hp) - p.hp);   // 🩸 no baja de 0 (P292)
      return p;
    });
  }
  // ⚔ El Contraataque del creep (2026-10-27, dueño: «si ganó la Evasión o el Parry… que gaste los nitros de un primer ataque»): la habilidad, si la tiene
  // y le alcanza (su SP o su cooldown: es Flash, en turno ajeno el doble; los No2 de un primer ataque los cobra el duelo nuevo al tirar el PdG).
  const contraHab = sc => sc && (sc.habilidades || []).find(h => h && h.contraEsquiva) || null;
  function contraListo(sc){
    const h = contraHab(sc);
    if(!h) return {h: null, motivo: 'no tiene la habilidad Contraataque'};
    if(C().modoSP(sc)){ const k = C().costoSpHab(sc, h) * 2; return {h, motivo: C().spActual(sc) < k ? `le falta SP (cuesta ${fmt(k)}, tiene ${fmt(C().spActual(sc))})` : ''}; }
    return {h, motivo: num(h.cdActual) > 0 ? `${h.nombre} está en cooldown (${fmt(num(h.cdActual))})` : ''};
  }

  // Atacar en el duelo: normal, de oportunidad o contraataque (cobra y tira el PdG). El normal pregunta si está Sentado. Sin No2
  // suficientes pregunta «¿Atacar igual?» (2026-10-02: antes se rechazaba y el aviso quedaba en GM Tools, escondido en el mapa).
  // `ui.confirmar` puede devolver una promesa (el mapa: el cartel del juego, nunca un confirm() nativo, que congela la pestaña).
  // `sinTirada` (2026-10-21): el PdG elegido a mano — paga y gasta lo mismo, pero no tira (el número lo escribió alguien). → true si pagó.
  async function atacarCon(ui, ref, tipo, dueloId, sinTirada, bonoHab, fueraTurno){
    const sc = ui.creep(ref);
    if(!sc) return false;
    const qs = Combatiente.preguntaSentado(sc.estados, sc.nombre);   // Sentado no puede atacar (cualquier ataque): avisa y deja seguir
    if(qs && !(await ui.confirmar(qs))) return false;
    const forzar = fueraTurno ? 'deuda' : A().faltanNitros(sc, tipo);   // 👁 la vigilancia ya preguntó en su cartel (N20)
    if(!fueraTurno && forzar && !(await ui.confirmar(A().preguntaSinNitros(sc, tipo)))) return false;
    // ⚖ Ya en No2 negativos (2026-11-03): la regla dice que no, pero con la mesa se puede hacer igual.
    if(!fueraTurno && Combatiente.defensaSinNo2(sc.nitros, A().costoAtaqueDe(sc, tipo))
      && !(await Combatiente.reglaNo2({nombre: sc.nombre, nitros: sc.nitros, accion: tipo === 'normal' ? 'atacar' : tipo === 'contra' ? 'contraatacar' : 'el ataque de oportunidad'}))) return false;
    let carga = null;
    return ui.cambiar(ref, c => {
      const x = A().pagarAtaque(c, tipo, forzar);
      if(x && !x.error && dueloId) carga = Combatiente.gastarCarga(c.estados || (c.estados = []), dueloId, (cc => { const a = Combatiente.armaPrincipal(cc); return a ? {id: a.id, nombre: a.nombre} : null; })(c)).carga;   // 🔥 con el arma de la mano (2026-11-04)   // un arma envenenada: recién pagado
      if(x && !x.error && dueloId) Combatiente.anotarPagoDuelo(c, dueloId, x.paga);   // lo pagado de verdad, por si se cancela y no cuenta
      return x;
    }).then(x => {
      if(!x || x.error) return false;
      if(carga) ui.toast(`${sc.nombre} · ${Combatiente.cargaTxt(carga)}`);
      A().alertaSinNitros(sc, tipo, x.forzado);
      if(tipo === 'normal') ui.borrarParry(ref);   // atacar cierra el Parry que esperaba su Bloqueo
      if(!sinTirada) ui.publicar(sc, A().tiradaAtaque(ui.creep(ref) || sc, tipo, bonoHab));   // ⚔ +2 del Contraataque (2026-11-05: solo lo veía la lupa, la tirada no)
      ui.toast(x.aviso);
      return true;
    });
  }
  // El PdG del ataque con arreglos, con lo que le suma la habilidad (los No2 ya los cobró la habilidad).
  function pdgDeArreglos(sc, atq){
    return A().tirada(`${sc.nombre} · PdG`, C().statValor(sc, 'pdg') + num(atq && atq.mods && atq.mods.pdg) + Combatiente.pdgExtraArma(st => C().modTotal(sc, st), Combatiente.armaEnMano(sc)), sc, 'pdg');
  }

  function hooks(ui){
    const deLado = lado => lado ? ui.creep(lado.ref) : null;
    // Evasión contra oportunidad / contra contraataque (2026-10-04): lo que suma a la Evasión contra el ataque de este duelo.
    const evaEsp = (sc, d) => sc ? Combatiente.evaExtraDuelo(d, st => num(C().modTotal(sc, st))) : {val: 0, txt: ''};
    // La fórmula del daño del arma del creep (la del gancho `dano` y la que muestra el botón).
    function formulaDano(sc, d){
      // 🛡 El Golpe de escudo (2026-10-27, dueño: «usa el escudo como si fuera un arma de tipo 10… si es un escudo que pesa 3, tira 3 de 10 y daño»):
      // el escudo, no el arma. Desde el 2026-11-10 (dueño, «la 2 me parece correcta»): 1d10 + el peso del escudo (fijo) + el Dmg
      // (antes, tantos d10 como el peso: con escudos pesados pegaba más que un warrior). Nunca es crítico (comun/duelo.js entrarCritico).
      const eg = d.ataque.tipo === 'habilidad-arma' && d.ataque.escudoGolpe ? d.ataque.escudoGolpe : null;
      let formula = eg ? Combatiente.golpeEscudoFormula(eg.peso, C().statValor(sc, 'dmg')) : C().danoTxt(sc, C().statValor(sc, 'dmg'));
      const m = d.ataque.tipo === 'habilidad-arma' ? (d.ataque.mods || {}) : null;   // lo que le suma la habilidad: dados del Tipo del arma y daño fijo
      if(m){
        if(num(m.dados) > 0) formula += ` + ${Math.round(num(m.dados))}d${eg ? 10 : Combatiente.armaEnMano(sc).tipoDado}`;
        if(m.dadoExtra) formula += ` + ${m.dadoExtra}`;
        if(num(m.fijo)) formula += ` ${num(m.fijo) > 0 ? '+' : '-'} ${fmt(Math.abs(num(m.fijo)))}`;
      }
      const cg = Combatiente.cargaDeDuelo(sc.estados, d.id);   // lo que suma un arma envenenada / un óleo en este golpe
      if(cg && cg.dados > 0) formula += ` + ${cg.dados}d${Combatiente.armaEnMano(sc).tipoDado}`;   // ✨ Arma bendecida (2026-10-24)
      if(cg && cg.fijo) formula += ` + ${cg.fijo}`;
      return formula;
    }
    const formulaDe = t => t && t.r ? t.r.formula : '';
    return {
      soy: lado => ui.soy(lado),
      // Qué dado tira cada botón del duelo y su 🔍 (2026-10-08, ver «vista» en comun/duelo.js). Las tiradas se arman sin publicarse.
      vista: (d, campo, modo) => {
        const sc = deLado((campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor);
        if(!sc) return null;
        const L = clave => { try{ return typeof CreepLupa !== 'undefined' && typeof lupaFila === 'function' ? CreepLupa.contenido(sc, `${sc.id || ''}|${clave}`) : {titulo: '', html: ''}; }catch(err){ return {titulo: '', html: ''}; } };
        if(campo === 'pdg' && d.hab){
          const t = d.hab.tira || {};
          if(t.formula) return {formula: t.formula, titulo: t.etq || '', html: ''};
          return t.stat ? {formula: formulaDe(A().tirada('', habStat(sc, t.stat) + num(t.bono), sc, t.stat)), ...L('stat|' + t.stat)} : null;
        }
        const scEva = {...sc, estados: Combatiente.ciegoContraDistancia(d, sc.estados)};   // 🙈 ciego contra un ataque a distancia
        if(campo === 'contra') return modo ? {formula: modo === 'eva' ? Combatiente.conFijo(formulaDe(A().tirada('', habStat(sc, modo), scEva, modo)), Combatiente.fantasmaEvaHab(d, st => num(C().modTotal(sc, st)))) : formulaDe(A().tirada('', habStat(sc, modo), sc, modo)), ...L('stat|' + modo)} : null;   // 👻 + el Paso fantasma
        if(campo === 'eva'){ const ee = evaEsp(sc, d); return {formula: formulaDe(A().tirada('', C().statValor(sc, 'eva') + ee.val, scEva, 'eva', ee.fijo)), ...L('stat|eva')}; }
        if(campo === 'parry') return {formula: formulaDe(A().tirada('', C().parryValor(sc, modo || ''), {...sc, estados: Combatiente.ciegoContraDistancia(d, sc.estados)}, 'parry')), ...L('stat|parry')};   // 🙈🛡   // modo = la pieza (itemId), 2026-11-07
        if(campo === 'pdg'){
          const t = d.ataque.tipo === 'habilidad-arma' ? pdgDeArreglos(sc, d.ataque) : A().tiradaAtaque(sc, d.ataque.tipo === 'normal' ? 'normal' : d.ataque.tipo, d.ataque.contraHab ? 2 : 0);
          const tipo = d.ataque.tipo, costo = tipo === 'oportunidad' ? C().costoOportunidad(sc) : tipo === 'contra' ? C().costoContraataque(sc) : C().costoAtaque(sc);
          return {formula: formulaDe(t), ...L('atacar|'), costo: Combatiente.costoAtaqueLineas({tipoArma: Combatiente.armaEnMano(sc).tipoDado, arma: Combatiente.armaDeCombatiente(sc), hechos: Combatiente.ataquesConArmaCreep(sc), ...(Combatiente.armasDeMano(sc).length > 1 ? {porArma: true} : {}), costo, tiene: num(sc.nitros), ataque: tipo, fueraTurno: d.ataque.fueraTurno, valorDe: st => C().modTotal(sc, st)})};
        }
        if(campo === 'fuerza') return {formula: formulaDe(A().tirada('', C().fuerzaGolpeValor(sc))), ...L('stat|fue'), titulo: `${sc.nombre} · Fuerza del golpe`};
        if(campo === 'bloqueo') return {formula: formulaDe(A().tirada('', C().bloqueoValor(sc, d.defensa && d.defensa.itemNombre || '') + A().bloqueoFirmeCreep(sc), sc, 'bloqueo')), ...L('stat|bloqueo'), titulo: `${sc.nombre} · Bloqueo`};
        if(campo === 'dano'){ const ae = Combatiente.armaElementalDelGolpe(sc.estados, d.id, (cc => { const a = Combatiente.armaPrincipal(cc); return a ? {id: a.id, nombre: a.nombre} : null; })(sc)); return {formula: formulaDano(sc, d), ...L('danio|')}; }   // 🔥 (2026-11-04)
        return null;
      },
      // El daño de una habilidad dirigida (duelo.js, tirarDanoHab) se publica a nombre del creep (2026-10-05: en el mapa no había cómo y se quedaba callado).
      registrarTirada: (origen, r, d) => { const sc = d ? deLado(d.atacante) : null; if(sc) ui.publicar(sc, {origen, r}); else ui.toast('No se encontró el creep para tirar el daño'); },
      atacar: async d => {
        const sc = deLado(d.atacante);
        if(!sc) return;
        if(d.ataque.tipo === 'habilidad-arma' && (sc.estados || []).some(e => e && e.golpe)){   // un arma envenenada: los No2 ya los cobró la habilidad
          const gc = await ui.cambiar(d.atacante.ref, c => Combatiente.gastarCarga(c.estados || (c.estados = []), d.id, (cc => { const a = Combatiente.armaPrincipal(cc); return a ? {id: a.id, nombre: a.nombre} : null; })(c)));
          if(gc && gc.carga) ui.toast(`${sc.nombre} · ${Combatiente.cargaTxt(gc.carga)}`);
        }
        if(d.ataque.tipo === 'habilidad-arma'){ ui.publicar(sc, pdgDeArreglos(sc, d.ataque)); return; }   // los No2 ya los cobró la habilidad
        return atacarCon(ui, d.atacante.ref, d.ataque.tipo === 'normal' ? 'normal' : d.ataque.tipo, d.id, false, d.ataque.contraHab ? 2 : 0, d.ataque.fueraTurno);
      },
      // ✍ El PdG elegido a mano (2026-10-21, dueño: «las mismas reglas que el botón»): paga y gasta lo que suma al golpe, sin tirar. → false si se canceló.
      pagarManual: async d => {
        const sc = deLado(d.atacante);
        if(!sc) return true;
        if(d.ataque.tipo === 'habilidad-arma'){   // los No2 ya los cobró la habilidad: solo lo que suma al golpe
          if((sc.estados || []).some(e => e && e.golpe)){
            const gc = await ui.cambiar(d.atacante.ref, c => Combatiente.gastarCarga(c.estados || (c.estados = []), d.id, (cc => { const a = Combatiente.armaPrincipal(cc); return a ? {id: a.id, nombre: a.nombre} : null; })(c)));
            if(gc && gc.carga) ui.toast(`${sc.nombre} · ${Combatiente.cargaTxt(gc.carga)}`);
          }
          return true;
        }
        return !!(await atacarCon(ui, d.atacante.ref, d.ataque.tipo === 'normal' ? 'normal' : d.ataque.tipo, d.id, true, 0, d.ataque.fueraTurno));
      },
      // Un duelo cancelado que no cuenta como ataque (2026-10-15): el conteo y los No2, de vuelta. → los No2 devueltos.
      devolverHab: d => ui.cambiar(d.atacante.ref, c => CreepAcciones.devolverHab(c, d.ataque.pagoHab)),   // ↩ una habilidad que no cuenta (P233) → qué se devolvió
      devolverAtaque: d => (!d.ataque || d.ataque.tipo === 'habilidad-arma') ? 0 : ui.cambiar(d.atacante.ref, c => CreepAcciones.devolverAtaque(c, d.ataque.tipo === 'normal' ? 'normal' : d.ataque.tipo, Combatiente.pagoDeDuelo(c, d.id), d.ataque.armaCreepId)),
      // 🏹 La flecha especial de un duelo cancelado antes de tirar, o que no cuenta (2026-10-28): vuelve al cinturón con su No2. → los No2 devueltos.
      devolverFlecha: d => {
        const v = d.ataque && d.ataque.flecha && d.ataque.flecha.vuelve;
        let f = null;
        try{ f = v && JSON.parse(v.item); }catch(err){ console.error('La flecha a devolver no se pudo leer:', err); }
        if(!f || !f.nombre) return 0;
        return ui.cambiar(d.atacante.ref, c => {
          c.cinturon = c.cinturon || [];
          const pila = c.cinturon.find(x => x.id === f.id) || c.cinturon.find(x => x.flecha && x.nombre === f.nombre);
          if(pila) pila.unidades = num(pila.unidades) + 1;
          else c.cinturon.push({...f, unidades: 1});
          const no2 = Math.max(0, num(v.no2));
          c.nitros = num(c.nitros) + no2;
          return no2;
        });
      },
      // Para el crítico: el Crítico frecuente y potente del creep y su Resistencia a crítico contra el Tipo del arma que lo ataca.
      statsCritico: d => {
        const sc = deLado(d.atacante);
        const cc = sc ? Combatiente.cargaCritico(sc.estados, d.id, (cc => { const a = Combatiente.armaPrincipal(cc); return a ? {id: a.id, nombre: a.nombre} : null; })(sc)) : {crit: 0, critpot: 0};   // Ojo de asesino: el crítico de una carga
        return sc ? {frecuente: Math.max(0, Math.round(C().modTotal(sc, 'crit'))) + cc.crit, potente: Math.max(0, Math.round(C().modTotal(sc, 'critpot'))) + C().famExtra(sc, 'critpot') + cc.critpot,   /* + Maestría en arcos */ cargaPdg: cc.pdg, cargaPdgNombre: cc.nombre,
          ignora: Combatiente.ignoraResistCritArma(Combatiente.armaDeCombatiente(sc)), d20: Math.max(0, Math.round(num(Combatiente.armaDeCombatiente(sc).critD20)))} : {frecuente: 0, potente: 0};
      },
      blindado: d => { const sc = deLado(d.defensor); return !!(sc && (sc.estados || []).some(e => e && e.activo !== false && e.blindado)); },   // 🛡 (2026-10-20)
      resistenciaCritico: d => {
        const sc = deLado(d.defensor);
        const i = [4, 6, 8, 10, 12].indexOf(num(d.ataque.tipoDado));
        return sc && i >= 0 ? num(CreepCalculo.critEfectivo(sc, i)) + Combatiente.resCritPorVida(C().modTotal(sc, 'rescritmitad'), C().modTotal(sc, 'rescritcuarto'), sc.hp, sc.hpMax) : 0;   // 🩹 Mañas / Contra las cuerdas   // puede ser negativa con Punto débil (2026-11-05)   // con los estados (2026-10-12)
      },
      golpePego: async d => { if(!deLado(d.atacante)) return; let r = null; await ui.cambiar(d.atacante.ref, c => { r = Combatiente.golpePego(c.estados, d.id); return r.cambio ? r : false; }); if(r && r.cambio) ui.toast(r.txt); },   // 🔥 (N22)
      // Los efectos al golpear del arma del creep, que el duelo resuelve uno por uno.
      efectosArma: d => {
        const sc = deLado(d.atacante);
        const cg = sc ? Combatiente.cargaDeDuelo(sc.estados, d.id) : null;   // + los del arma envenenada / el óleo de este golpe
        if(sc && d.ataque && d.ataque.escudoGolpe) return [];   // 🛡 pega con el escudo: los efectos del arma no van (probado en el mapa, 2026-10-27)
        return sc ? [...Combatiente.armaEnMano(sc).efectosGolpe, ...(cg ? cg.efectos : [])].map(e => ({...EfectosGolpe.normalizar(e), stacks: num(e.stacks)})) : [];
      },
      // El daño del arma del creep (sin los efectos del golpe: los resuelve el duelo en su paso de efectos).
      dano: d => {
        const sc = deLado(d.atacante);
        if(!sc) return;
        const r = tirarDados(formulaDano(sc, d));
        const ae = Combatiente.armaElementalDelGolpe(sc.estados, d.id, (cc => { const a = Combatiente.armaPrincipal(cc); return a ? {id: a.id, nombre: a.nombre} : null; })(sc));   // 🔥 el +1d6 del Arma elemental va aparte: que la Mesa lo diga
        if(r) ui.publicar(sc, {origen: `${sc.nombre} · Daño${ae ? ` + ${ae.corto} (aparte)` : ''}`, r});
      },
      // ⚡ Flash (P135): las reacciones del creep que sirven para esta tirada del duelo (se marcan antes de tirar) y su uso.
      flashOpciones: (d, campo) => {
        const lado = (campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor;
        const sc = deLado(lado);
        if(!sc) return [];
        return (sc.habilidades || []).filter(h => Combatiente.flashPara(h.duelo, campo)).map(h => ({habId: h.id, nombre: h.nombre, bono: num(h.duelo.flash.bono), en: h.duelo.flash.en || [], ...(h.duelo.flash.dodge ? {dodge: true} : {}),
          costoTxt: C().modoSP(sc) ? `${fmt(C().costoSpHab(sc, h))} SP (en turno ajeno, ${fmt(C().costoSpHab(sc, h) * 2)})` : costoFlashTxt(h),
          motivoNo: String(C().bloqueoHab(sc, {...h, modo: 'auto'}) || '').replace(/^Sin No2$/, '').toLowerCase()}));   // 💧 (2026-10-27: en modo SP, su SP)
      },
      flashUsar: (d, campo, modo, habId) => {
        const lado = (campo === 'pdg' || campo === 'fuerza' || campo === 'dano') ? d.atacante : d.defensor;
        const sc = deLado(lado);
        const h = sc && (sc.habilidades || []).find(x => x.id === habId);
        if(!h || !Combatiente.flashPara(h.duelo, campo)) return null;
        if(!Combatiente.flashPara(h.duelo, campo, modo)){ ui.toast(`${h.nombre} no vale para esta tirada (${modo === 'parry' ? 'Parry' : campo})`); return null; }
        // «¿es su turno?»: lo de la habilidad o el doble (P136); sin No2
        return pagarFlash(ui, lado.ref, habId).then(p => p ? {bono: num(h.duelo.flash.bono), etq: h.nombre, quien: sc.nombre, ...(h.duelo.flash.dodge ? {dodge: true} : {})} : null);
      },
      // Habilidades dirigidas: la tirada del creep que la usa (quien = 'atacante') o la del creep que se resiste (quien = 'defensor').
      habTirar: (d, quien, modo) => {
        const lado = quien === 'atacante' ? d.atacante : d.defensor;
        const sc = deLado(lado);
        const c = quien === 'atacante' ? d.hab.tira : (d.hab.contra || []).find(x => x.modo === modo);
        if(!sc || !c) return;
        const nombre = quien === 'atacante' ? `${d.hab.nombre} · ${c.etq}` : c.etq;
        // Tirada personalizada (la fórmula llega lista desde habEjecucion): se tira y se anuncia, como en la ficha.
        if(c.formula){ const r = tirarDados(c.formula); if(r) ui.publicar(sc, {origen: nombre, r}); else ui.toast(`No se pudo tirar «${c.etq}»: la fórmula «${c.formula}» no es válida (revisá la habilidad)`); return; }
        if(!c.stat) return;
        const pf = quien !== 'atacante' && c.stat === 'eva' ? Combatiente.fantasmaEvaHab(d, st => num(C().modTotal(sc, st))) : {};   // 👻 el Paso fantasma
        ui.publicar(sc, A().tirada(pf.txt ? `${nombre} (${pf.txt})` : nombre, habStat(sc, c.stat) + num(c.bono), quien !== 'atacante' && c.stat === 'eva' ? {...sc, estados: Combatiente.ciegoContraDistancia(d, sc.estados)} : sc, c.stat, pf.fijo));   // 🙈
        Combatiente.gastarPasoFantasma(d, pf);
      },
      habValor: (d, quien, stat) => {
        const sc = deLado(quien === 'atacante' ? d.atacante : d.defensor);
        if(!sc) return '';
        const v = habStat(sc, stat), f = formulaParaValor(v);
        const est = quien !== 'atacante' ? Combatiente.ciegoContraDistancia(d, sc.estados) : sc.estados;   // las mitades (🙈 ciego de lejos…)
        const pf = quien !== 'atacante' && stat === 'eva' ? Combatiente.fantasmaEvaHab(d, st => num(C().modTotal(sc, st))) : {};   // 👻 el Paso fantasma
        return f ? Combatiente.conFijo(f.formula, pf) + ' ÷2'.repeat(Combatiente.mitadesDeTirada(est, stat)) : fmt(num(v));
      },
      // ¿El creep objetivo de una habilidad dirigida puede parriar ahora? (2026-09-29, misma regla que un ataque
      // normal, P121: sin arma no hay Parry.)
      puedeParry: d => { const sc = deLado(d.defensor); return !!C().defensa(sc) && !Combatiente.expuesto(sc && sc.estados); },   // un arma (también natural, 2026-10-21) o un escudo ()
      // Cómo puede defenderse el creep (elige el GM, a ciegas): Evasión o Parry con su arma (siempre 1 No2).
      opcionesDefensa: d => {
        const sc = deLado(d.defensor);
        if(!sc) return [];
        // «Cuánto tirarías» antes de elegir (2026-09-27, pedido del dueño).
        const fx = (v, statId) => { const f = formulaParaValor(v); if(!f) return fmt(num(v)); const mit = statId ? Combatiente.mitadesDeTirada(statId === 'eva' || statId === 'parry' ? Combatiente.ciegoContraDistancia(d, sc.estados) : sc.estados, statId) : 0; return f.formula + ' ÷2'.repeat(mit); };   // 🙈 (2026-10-20)
        const gratis = Combatiente.parryGratis(st => C().modTotal(sc, st), num((sc.usosEspecial || {})._parry));   // Parada fácil (2026-10-06)
        const c = gratis ? 0 : C().costoParry(sc);
        const ee = evaEsp(sc, d);
        const ops = [{modo: 'evasion', etiqueta: '🏃 Evasión', info: [`Evasión 🎲 ${Combatiente.conFijo(fx(C().statValor(sc, 'eva') + ee.val, 'eva'), ee)}${ee.txt ? ` (con ${ee.txt})` : ''}`]}];
        // Parry con un arma o un escudo (regla del dueño, 2026-09-30); desde el 2026-10-21 también con un arma natural (va última).
        const disparo = Combatiente.contraDisparo(d), def = C().defensa(sc, {soloEscudo: disparo});   // contra un disparo, Parry solo con escudo
        if(Combatiente.stuneado(sc.estados)) return [{modo: 'evasion', etiqueta: '🏃 Evasión · Stun: 1', info: ['⚡ Stun: no puede hacer nada; su Evasión es 1']}];   // Stun (2026-10-06)
        if(def) C().defensas(sc, {soloEscudo: disparo}).forEach(x => {   // 🛡 una opción por arma y por escudo (2026-11-03: las mismas reglas que un personaje)
          const esArma = !x.escudo && Combatiente.armasDeMano(sc).some(a => a.nombre === x.nombre);   // ⚔⚔ la segunda arma también es arma, no escudo (2026-11-07)
          ops.push({modo: 'parry', itemId: x.id || x.nombre, itemNombre: x.nombre, escudo: !esArma, natural: !!x.natural || (esArma && !!(Combatiente.armasDeMano(sc).find(a => a.nombre === x.nombre) || {}).natural), etiqueta: `${esArma ? '🗡' : '🛡'} Parry · ${x.nombre}${gratis ? ' · gratis (Parada fácil)' : ''}`, costo: c, reglaNo2: Combatiente.defensaSinNo2(sc.nitros, c) ? {nombre: sc.nombre, nitros: num(sc.nitros), accion: 'Parry'} : null,
            info: [`Parry 🎲 ${fx(C().parryValor(sc, x.id || x.nombre), 'parry')}`, disparo ? 'si gana, el disparo queda parado (sin Bloqueo)' : `si gana, Bloqueo 🎲 ${fx(C().bloqueoValor(sc, x.nombre))}`, ...(Combatiente.faltaNo2(sc.nitros, c) && num(sc.nitros) >= 0 ? ['⚠ sin No2: queda en negativo (se descuenta al recargar)'] : [])]});
        });
        else if(disparo && C().defensa(sc)) ops.push(Combatiente.parryApagado({modo: 'parry', itemId: '', itemNombre: C().defensa(sc).nombre, etiqueta: `🗡 Parry · ${C().defensa(sc).nombre}`, costo: 0, info: []}, 'contra un disparo solo se parrea con escudo'));   // 🚫 (2026-10-29)
        // ⚔ Con el Contraataque (2026-10-27): si gana la Evasión o el Parry, puede contestar (el duelo pregunta «¿Contraataca?»).
        const ct = contraListo(sc), sinContra = Combatiente.motivoSinContra(d, Combatiente.contraArmaDe(sc) ? null : {sinCuerpo: true});   // ⚔ solo cuerpo a cuerpo (2026-11-27)
        if(ct.h && !d.hab) ops.forEach(o => { o.contraEsquiva = true; o.info = [...(o.info || []), (ct.motivo || sinContra) ? `⚔ ${ct.h.nombre}: ahora no (${ct.motivo || sinContra})` : `⚔ si gana, puede contraatacar (${ct.h.nombre}: ${C().modoSP(sc) ? `${fmt(C().costoSpHab(sc, ct.h) * 2)} SP` : `cooldown ${fmt(Combatiente.costoFlash({cd: ct.h.cd}, false).cd)}`} + un primer ataque)`]; });
        // 🔎 De dónde sale cada modificador (2026-11-11, dueño): «Modificado por: Pajaritos ÷2 · …» debajo de la Evasión y el Parry.
        // (2026-12-18, dueño) el «Modificado por: …» se sacó: el ÷2 ya va en la fórmula, y el porqué en la 🔍 y su globo.
        return Combatiente.sinReaccionesNo2(ops, sc.estados);   // Expuesto (Degollar): sin Parry
      },
      // ⚔ Cobrar el Contraataque al elegir «Sí» (su SP o su cooldown, al doble: es en turno ajeno). '' = cobrado.
      contraPasiva: d => { const sc = deLado(d.defensor); return !!sc && C().modTotal(sc, 'gentileza') > 0; },   // ⚔ Devolver gentileza (2026-11-05)
      contraEsquivaPagar: async d => {
        const sc = deLado(d.defensor);
        if(!sc) return 'no se encontró el creep';
        const ct = contraListo(sc);
        if(!ct.h || ct.motivo) return ct.motivo || 'no tiene la habilidad Contraataque';
        if(Combatiente.faltaNo2(sc.nitros, C().costoContraataque(sc))) return `le faltan No2 (el contraataque cuesta ${fmt(C().costoContraataque(sc))}, tiene ${fmt(num(sc.nitros))})`;
        const r = await ui.cambiar(d.defensor.ref, c => {
          const h = contraHab(c);
          if(!h) return {error: 'no tiene la habilidad Contraataque'};
          if(C().modoSP(c)) c.sp = Math.max(0, C().spActual(c) - C().costoSpHab(c, h) * 2);
          else h.cdActual = Combatiente.costoFlash({cd: h.cd}, false).cd;   // (Flash en turno ajeno: el cooldown, un 50 % más, mínimo +1; 2026-12-02: antes, el doble)
          return {ok: true};
        });
        if(!r || r.error) return (r && r.error) || 'no se pudo cobrar';
        ui.toast(`⚔ ${sc.nombre}: ${ct.h.nombre} (Flash en turno ajeno: ${C().modoSP(sc) ? `−${fmt(C().costoSpHab(sc, ct.h) * 2)} SP` : `cooldown ${fmt(Combatiente.costoFlash({cd: ct.h.cd}, false).cd)}`})`);
        return '';
      },
      defender: (d, modo, itemId) => {
        const sc = deLado(d.defensor);
        if(!sc) return;
        if(modo === 'parry'){
          if(!C().defensa(sc)){ ui.toast(`${sc.nombre}: ${Combatiente.SIN_ARMA_DEFENSA}`); return; }
          const pagar = () => ui.cambiar(d.defensor.ref, c => A().pagarParry(c)).then(x => {   // sin No2 queda en negativo (2026-10-06)
            if(!x) return;
            if(x.error){ if(!Combatiente.errorReglaNo2(x, pagar)) ui.toast(x.error); return; }   // ⚖ en negativo: la regla, o hacerlo igual
            if(x.deuda) Combatiente.avisarDeudaNo2(x.deuda);
            const con = C().defensa(sc, itemId ? {nombre: itemId} : undefined);   // 🛡 con la que eligió: sus bonos de Parry, solo los de esa pieza (2026-11-07)
            ui.publicar(sc, A().tirada(`${sc.nombre} · Parry${con && itemId ? ` · ${con.nombre}` : ''}`, C().parryValor(sc, itemId || ''), {...sc, estados: Combatiente.ciegoContraDistancia(d, sc.estados)}, 'parry'));   // 🙈🛡
            ui.toast(x.aviso);
          });
          return pagar();
        }
        const ee = evaEsp(sc, d);
        ui.publicar(sc, A().tirada(`${sc.nombre} · Evasión${ee.txt ? ` (${ee.txt})` : ''}`, C().statValor(sc, 'eva') + ee.val, {...sc, estados: Combatiente.ciegoContraDistancia(d, sc.estados)}, 'eva', ee.fijo));   // 🙈 ciego contra un ataque a distancia: la mitad
        Combatiente.gastarPasoFantasma(d, ee);
      },
      fuerza: d => {
        const sc = deLado(d.atacante);
        if(sc) ui.publicar(sc, A().tirada(`${sc.nombre} · Fuerza del golpe`, C().fuerzaGolpeValor(sc) + num(d.ataque && d.ataque.mods && d.ataque.mods.fuerza)));   // + lo de la habilidad (el Dash, 2026-10-26)
      },
      bloquear: d => {
        const sc = deLado(d.defensor);
        const firme = sc ? A().bloqueoFirmeCreep(sc) : 0;   // Bloqueo firme (2026-10-06)
        const con = d.defensa && d.defensa.itemNombre || '';   // 🛡 con lo que paró (2026-11-03)
        if(sc) ui.publicar(sc, A().tirada(`${sc.nombre} · Bloqueo${con ? ` · ${con}` : ''}${firme ? ` (+${fmt(firme)} Bloqueo firme)` : ''}`, C().bloqueoValor(sc, con) + firme, sc, 'bloqueo'));
      },
      armaContra: d => {
        const sc = deLado(d.defensor);
        // ⚔ Solo con un arma cuerpo a cuerpo (dueño, 2026-11-27): la de la mano si sirve; si no, la otra que tenga en la mano (`armaCreepId`: el
        // duelo nuevo la pone en la mano al contraatacar, gancho `contraPreparar`); con solo un arco, una ballesta o una varita, `sinCuerpo`.
        const x = Combatiente.contraArmaDe(sc);
        if(!x) return {armaId: '', armaNombre: '', tipoDado: 0, sinCuerpo: true};
        const a = Combatiente.ataqueConSuArma(x.sc, 'contra', undefined, st => C().modTotal(x.sc, st));
        return {armaId: '', armaNombre: a.armaNombre, tipoDado: a.tipoDado, ...(x.otra ? {armaCreepId: x.otra} : {}), ...(a.maestria ? {maestria: a.maestria} : {})};
      },
      contraPreparar: async (d, arma) => {   // ⚔ contraataca con la otra arma de la mano: esa queda en la mano (como «Atacar con…»)
        if(!arma || !arma.armaCreepId) return;
        await ui.cambiar(d.defensor.ref, c => { if(Combatiente.armasDeMano(c).some(it => it.id === arma.armaCreepId)) c.armaActiva = arma.armaCreepId; return {ok: true}; });
      },
    };
  }

  return {hooks, pagarFlash, costoFlash, costoFlashTxt, pdgDeArreglos, atacarCon, habStat};
})();
