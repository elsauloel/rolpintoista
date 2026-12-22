/* =========================================================
   ESTADOS SOBRE OTROS (compartido: gm-tools, mapa, ficha)
   Una habilidad de creep, o una trampa, puede dejar un estado alterado a quien golpea o a quien la pisa
   (Veneno, Sangrado, Stun, Inmovilizado, o uno propio con bonos/penalizaciones: "−2 de Daño 3 turnos"). Acá vive:
   - `componer(spec)`: arma el estado en la forma de un creep (los mismos presets de gm-tools).
   - `aplicarACreep(sc, spec)`: lo pone en un creep (respeta Invulnerable, Inmunidad a CC, Sangre pura…).
   - `encolarPj({fichaId, duenoUid, spec, origen})`: para un personaje NO se escribe en su ficha desde afuera: se deja un
     aviso en campanas/<id>/estados y la ficha del dueño lo aplica sola, una vez (mismo mecanismo que las recompensas).
   spec = {nombre, turnos?, mods?: [{stat, val}], hp?, detalle?, polaridad?}. Si el nombre es el de un preset de
   `comun/estados-presets.js` (Veneno, Sangrado, Stun, Vida extra…) se usa ese preset con sus marcas; si no, es
   un estado propio con lo que traiga la spec.
   Aplicar sobre el rival sigue pasando por una decisión del GM (elegir a quién le pegó) o por una trampa que alguien pisó.
   ========================================================= */
const EstadosAplicar = (() => {
  const id = () => Math.random().toString(36).slice(2, 9);
  // Los presets salen de la lista única de `comun/estados-presets.js` (se carga antes que este archivo), en la forma
  // de un creep. DEBUFFS son los que se le ponen a un rival (habilidades de creep, trampas, zonas); BUFFS, los que se da
  // uno mismo o a un aliado desde el paso «Efectos» de la Ejecución (Vida extra, Barrera, Invulnerable…).
  // `escudoMagico` es el mismo campo que entiende el resto del juego (HUD del mapa, chip de la ficha): una barra
  // secundaria que absorbe daño antes que el HP real.
  const TODOS = typeof estadosPresetCreep === 'function' ? estadosPresetCreep() : [];
  const DEBUFFS = TODOS.filter(p => p.polaridad === 'debuff' && !p.eligeElem);
  const BUFFS = TODOS.filter(p => p.polaridad === 'buff' && !p.eligeElem);
  // (2026-11-04) Un estado con el nombre del arma («🔥 Arma ígnea: Lanza corta») se encuentra por su nombre de base (Combatiente.baseNombreEstado).
  const presetExacto = nombre => TODOS.find(p => p.nombre === nombre || (p.alias || []).includes(nombre));
  const presetPorNombre = nombre => presetExacto(nombre) || (typeof Combatiente !== 'undefined' && Combatiente.baseNombreEstado && /: |^[^A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(String(nombre || ''))
    ? presetExacto(Combatiente.baseNombreEstado(nombre)) : undefined);

  function limpiarSpec(spec){
    const s = spec || {};
    const out = {nombre: String(s.nombre || 'Estado').slice(0, Combatiente.elementosDeNombre && Combatiente.elementosDeNombre(s.nombre) ? 120 : 40)};   // (🧪 «Resistente al fuego, al hielo y a lo eléctrico»: el elemento va en el nombre)
    if(s.turnos !== undefined && s.turnos !== null) out.turnos = Math.max(0, Math.round(Number(s.turnos) || 0));
    if(Array.isArray(s.mods)) out.mods = s.mods.filter(m => m && m.stat).map(m => ({stat: String(m.stat), val: Number(m.val) || 0})).slice(0, 8);
    if(s.hp) out.hp = Math.round(Number(s.hp) || 0);
    if(s.vida) out.vida = Math.max(-99, Math.min(99, Math.round(Number(s.vida) || 0)));   // «Transfusión» (2026-10-13): la vida que da (−) o recibe (+); no `hp`, que una pantalla vieja tomaría como «por turno»
    if(Number(s.modsVal) > 0) out.modsVal = Math.min(20, Math.round(Number(s.modsVal)));   // ⬆ nivel 2 del Support (P470): el número de cada bono
    if(s.sp) out.sp = Math.max(-99, Math.min(99, Math.round(Number(s.sp) || 0)));   // 🔋 «Transferir SP» (2026-12-13): los SP que da (−) o recibe (+)
    if(s.detalle) out.detalle = String(s.detalle).slice(0, 200);
    if(s.polaridad) out.polaridad = s.polaridad;
    if(s.item) out.item = String(s.item).slice(0, 64);   // el ítem al que se le da el desgaste (nombre: 'Desgaste')
    if(s.secreto) out.secreto = true;   // 🫳 un robo en sigilo (2026-10-14): se descuenta callado y se avisa al empezar su turno
    if(s.oro) out.oro = Math.max(0, Math.min(999, Math.round(Number(s.oro) || 0)));   // 🫳 el oro de un robo con el cinturón vacío (2026-11-03)
    if(s.donde === 'cinturon' || s.donde === 'mochila') out.donde = s.donde;   // 🫳 dónde guarda lo robado el ladrón (2026-12-04)
    if(s.itemId) out.itemId = String(s.itemId).slice(0, 80);   // 🫳 el ítem justo (su calidad) de un robo (2026-12-04)
    if(s.ladron && s.ladron.fichaId) out.ladron = {fichaId: String(s.ladron.fichaId).slice(0, 80), duenoUid: String(s.ladron.duenoUid || '').slice(0, 80)};   // 🫳 a quién le llega el oro robado entre jugadores: solo lo que había (2026-12-04)
    if(s.stacks) out.stacks = Math.max(1, Math.min(20, Math.round(Number(s.stacks) || 1)));
    if(s.resetea) out.resetea = true;   // ☠ vuelve a esos stacks, no los suma (la Nube tóxica, 2026-10-26)
    if(s.fuente) out.fuente = String(s.fuente).trim().slice(0, 40);   // ❤ de dónde viene la Vida extra: el ítem o la habilidad (2026-11-26; sin esto, «cargado a mano»)
    if(s.finCombate) out.finCombate = true;   // 🩸 se va al «Finalizar combate» (la Vida extra del Relicario de sangre, 2026-10-27)
    if(s.golpeDado && Combatiente.armaDadoNorm && Combatiente.armaDadoNorm(s.golpeDado)) out.golpeDado = Combatiente.armaDadoNorm(s.golpeDado);   // 🎲 el dado del Arma elemental (2026-12-05)
    if(s.armaDe && (s.armaDe.id || s.armaDe.nombre)) out.armaDe = {id: String(s.armaDe.id || '').slice(0, 80), nombre: String(s.armaDe.nombre || '').slice(0, 60)};   // 🔥 el arma del Arma elemental (2026-11-04)
    // Vida extra (2026-09-28): HP de una barra secundaria que absorbe daño antes que el HP real —
    // ver BUFFS. Un valor explícito manda sobre el del preset (se resuelve en `componer`).
    if(s.escudoMagico) out.escudoMagico = Math.max(0, Math.round(Number(s.escudoMagico) || 0));
    if(s.sentadoEnCero) out.sentadoEnCero = true;
    if(s.pct) out.pct = Math.max(1, Math.min(100, Math.round(Number(s.pct) || 0)));   // «Revivir» (el consumible Revive): con qué % de la vida
    if(s.estado) out.estado = String(s.estado).slice(0, 40);   // «Acortar estado» (Recuperarse rápido, 2026-10-04): a cuál le saca turnos   // «Pierde No2» (Sonic Boom): si llega a 0, queda Sentado
    if(s.soltar && Combatiente.soltarNorm(s.soltar)) out.soltar = Combatiente.soltarNorm(s.soltar);   // cómo se suelta (trampas de Atrapar)
    if(s.protege){ out.protege = String(s.protege).slice(0, 80); out.protegeNombre = String(s.protegeNombre || '').slice(0, 40); if(Math.round(Number(s.protegeMax)) > 1) out.protegeMax = Math.min(4, Math.round(Number(s.protegeMax))); }   // (protegeMax: el Miti-Miti de nivel 2, 2 a la vez; P467)   // Miti-Miti (Tanque, 2026-10-11): a quién protege
    if(s.permanente === true) out.permanente = true;   // «no vence» (Marcar, 2026-10-12: la marca dura hasta que ataque a otro)
    if(s.permanente === true && s.hasta) out.hasta = String(s.hasta).slice(0, 80);   // ⏳ se va solo cuando pasa eso: es lo que se muestra en vez de «no vence» (Combatiente.hastaTxt, 2026-11-20)
    if(s.marcadoPor){ out.marcadoPor = String(s.marcadoPor).slice(0, 80); out.marcadoToken = String(s.marcadoToken || '').slice(0, 80); }   // Marcar (Shooter, 2026-10-12): quién lo marcó
    if(s.marca){ out.marca = String(s.marca).slice(0, 80); out.marcaNombre = String(s.marcaNombre || '').slice(0, 40); }   // y en quien marca, a quién
    if(s.miedoDe){ out.miedoDe = String(s.miedoDe).slice(0, 80); out.miedoDeNombre = String(s.miedoDeNombre || '').slice(0, 40); }
    if(s.provocaDe){ out.provocaDe = String(s.provocaDe).slice(0, 80); out.provocaDeNombre = String(s.provocaDeNombre || '').slice(0, 40); }   // 😤 Provocado por quién (2026-10-26)   // 😱 Miedo (2026-10-18): quién lo asustó
    if(s.escudoDe || s.escudoEsp){ out.escudoDe = String(s.escudoDe || '').slice(0, 80); out.escudoEsp = Math.max(0, Math.min(99, Math.round(Number(s.escudoEsp) || 0))); }   // 🛡 Escudo elemental: quién lo tiró y su Ef.Esp (2026-11-06)
    if(s.chupaDe){ out.chupaDe = String(s.chupaDe).slice(0, 120); out.chupaUid = String(s.chupaUid || '').slice(0, 80); out.chupaNombre = String(s.chupaNombre || '').slice(0, 40); }   // 🪱 la Sanguijuela: quién la lanzó (2026-11-03)
    if(s.muerdeA){ out.muerdeA = String(s.muerdeA).slice(0, 80); out.muerdeANombre = String(s.muerdeANombre || '').slice(0, 40); out.desde = Math.round(Number(s.desde) || 0); }   // 🦷 Mordiendo (2026-10-21): a quién tiene agarrado
    return out;
  }
  const esPreset = nombre => !!presetPorNombre(nombre);

  const conFuente = (s, e) => s.fuente && Combatiente.vidaExtraConFuente ? Combatiente.vidaExtraConFuente(e, s.fuente) : e;
  // Estado en la forma de un creep.
  function componer(spec){
    const s = limpiarSpec(spec);
    const p = presetPorNombre(s.nombre);
    // Sin preset (nombre propio) pero con un escudo puesto a mano: es un buff, no el debuff de siempre por
    // defecto (2026-09-28) — un «Blindaje improvisado» con escudoMagico:6 no debería quedar marcado en contra.
    const base = p ? structuredClone(p) : {nombre: s.nombre, polaridad: s.polaridad || (s.escudoMagico ? 'buff' : 'debuff'), turnos: 0, stacks: 1, hpTurno: 0, detalle: ''};
    // Los números que manda la habilidad pisan los del preset (comun/combatiente.js, la misma regla que la ficha).
    Combatiente.ajustarPreset(base, s, 'hpTurno');
    if(!p && !s.detalle){
      const partes = (base.mods || []).map(m => `${m.val > 0 ? '+' : ''}${m.val} ${m.stat}`);
      if(base.hpTurno) partes.push(`${base.hpTurno > 0 ? '+' : ''}${base.hpTurno} HP por turno`);
      if(base.escudoMagico) partes.push(`escudo de ${base.escudoMagico}`);
      base.detalle = partes.length ? partes.join(', ') + (base.turnos ? ` durante ${base.turnos} turno(s).` : '.') : '';
    }
    // ❤ La Vida extra con su origen (2026-11-26): el ítem o la habilidad que trae la spec (`fuente`); sin él, queda «cargado a mano».
    return conFuente(s, {id: id(), activo: true, stacks: 1, hpTurno: 0, stacksTurno: 0, permanente: false, escudoMagico: 0, forzarNitros: '', mods: [], ...base, ...(s.soltar ? {soltar: s.soltar} : {}),
      ...(s.protege ? {protege: s.protege, protegeNombre: s.protegeNombre, ...(Math.round(Number(s.protegeMax)) > 1 ? {protegeMax: Math.round(Number(s.protegeMax))} : {})} : {}),
      ...(s.permanente ? {permanente: true, ...(s.hasta ? {hasta: s.hasta} : {})} : {}), ...(s.marcadoPor ? {marcadoPor: s.marcadoPor, marcadoToken: s.marcadoToken} : {}), ...(s.marca ? {marca: s.marca, marcaNombre: s.marcaNombre} : {}),
      ...(s.miedoDe ? {miedoDe: s.miedoDe, miedoDeNombre: s.miedoDeNombre} : {}),
      ...(s.provocaDe ? {provocaDe: s.provocaDe, provocaDeNombre: s.provocaDeNombre} : {}),
      ...(s.muerdeA ? {muerdeA: s.muerdeA, muerdeANombre: s.muerdeANombre, desde: s.desde} : {}),
      ...(s.chupaDe ? {chupaDe: s.chupaDe, chupaUid: s.chupaUid, chupaNombre: s.chupaNombre} : {}),
      ...(s.escudoDe || s.escudoEsp ? {escudoDe: s.escudoDe, escudoEsp: s.escudoEsp} : {}),
      ...(s.resetea ? {resetea: true} : {}), ...(s.finCombate ? {finCombate: true} : {}),
      ...(s.armaDe ? {armaDe: s.armaDe, nombre: s.nombre} : {})});   // 🔥 Arma elemental en un arma: su nombre con el arma («🔥 Arma ígnea: Lanza corta»)
  }

  // Inmunidades del que recibe el estado: la regla vive en comun/combatiente.js (la misma para ficha, gm-tools y mapa).
  function bloqueadoCreep(estados, est, sc){ return Combatiente.inmunidad(estados, est, sc); }

  // Lo pone en un creep (objeto de gm-tools o de su parte privada). Devuelve {ok, estado?, motivo?}.
  // `o.propio` (2026-11-10): lo que se pone el creep a sí mismo no gasta la 🐞 Vaquita de San Antonio (lo que viene de otro, sí).
  const SIN_ARMADURA_TXT = 'no tiene armadura que romper';
  const SLOTS_ARMADURA_CREEP = ['armadura_blanda', 'armadura_rigida', 'cabeza', 'manos', 'piernas', 'pies'];
  function creepTieneArmadura(sc){
    if(!sc || !(Number(sc.equipoVivo) >= 1)) return true;   // ante la duda (un creep sin convertir), sí
    return (sc.equipo || []).some(it => it && it.equipado !== false && !it.consumible && SLOTS_ARMADURA_CREEP.includes(it.tipoItem));
  }
  function aplicarACreep(sc, spec, o){
    sc.estados = Array.isArray(sc.estados) ? sc.estados : [];
    // Inmunidades, acumulación y renovación: la regla común de comun/combatiente.js (agregarEstado).
    const nuevo = componer(spec);
    // 🛡 Sin armadura no hay nada que romper (dueño, 2026-11-14: «romper armadura a alguien sin armadura no debería ser posible»): un creep con su
    // equipo en vivo y ninguna pieza de armadura puesta no recibe la Armadura rota. Un creep viejo (la Defensa en la base, sin equipo): como siempre.
    if(nuevo && nuevo.nombre === 'Armadura rota' && !creepTieneArmadura(sc)) return {ok: false, motivo: SIN_ARMADURA_TXT, sinArmadura: true};
    if(!Combatiente.bezoar(nuevo, Combatiente.equipoPuesto(sc))) return {ok: false, motivo: 'la Piedra bezoar se tragó el Veneno'};   // 🔮 (2026-10-18)
    const r = Combatiente.agregarEstado(sc.estados, nuevo, o && o.propio ? sc : {...sc, vaquita: true});
    if(!r.ok) return {ok: false, motivo: r.motivo, ...(r.vaquita ? {vaquita: r.vaquita} : {})};
    // Lo que se dispara (veneno, regeneración…) pega apenas se lo ponen (2026-10-06, P161).
    const d = Combatiente.dispararAlAplicar(r, sc.estados, {hp: 'hpTurno', resFuego: typeof CreepCalculo !== 'undefined' ? CreepCalculo.resElemental(sc, 'fuego') : 0, hpActual: sc.hp, quien: sc.nombre});
    if(d.hp){ const tope = parseFloat(sc.hpMax) > 0 ? parseFloat(sc.hpMax) : Infinity; sc.hp = Math.max(0, Math.min(tope, (parseFloat(sc.hp) || 0) + d.hp)); }
    return {ok: true, estado: r.estado, que: r.que, disparo: d, ...(r.tope ? {tope: r.tope} : {})};   // ❤ `tope`: cómo entró una Vida extra (P354)
  }

  // Deja el aviso para que la ficha del dueño lo aplique (campanas/<id>/estados).
  /* Un estado de la lista viaja con sus datos (2026-10-24, la Coraza maldita le llegó vacía a juan: lo aplicó una pantalla con una versión vieja, que no
     conocía ese estado nuevo): los turnos, los números, la descripción y si es bueno o malo del preset, salvo lo que ya trae. Una pantalla al día lo arma
     igual (son los mismos números); una vieja, por lo menos con eso. */
  function conDatosDelPreset(spec){
    const p = presetPorNombre(spec && spec.nombre);
    if(!p) return spec;
    const s = {...spec};
    if(s.turnos === undefined && !s.stacks && Number(p.turnos) > 0) s.turnos = p.turnos;
    // Con turnos puestos, vence (2026-11-03: el Sangrado de 2 turnos de un golpe le llegaba al personaje como permanente).
    if(s.permanente === undefined && p.permanente && !(Number(s.turnos) > 0)) s.permanente = true;
    if(!s.mods && Array.isArray(p.mods) && p.mods.length) s.mods = p.mods;
    if(!s.detalle && p.detalle) s.detalle = String(p.detalle).split(/\s*[⚙✋]/)[0];
    if(!s.polaridad && p.polaridad) s.polaridad = p.polaridad;
    return s;
  }
  /* 🪱 La cura que se lleva la Sanguijuela (2026-11-03): un aviso «Cura robada» para quien la lanzó, en la misma cola de estados. A un personaje (o a una
     invocación suya, «fichaId~invId») lo aplica su dueño (la ficha o el mapa: Recibidos.estado → «Cura robada»); a un creep, el mapa del GM
     («creep:<id>», sin dueño: solo el GM lee esos avisos). `e` = el estado Sanguijuela (con `chupaDe`). → {ok, a} o {manual, motivo}. */
  async function encolarCuraRobada(e, monto, origen){
    const de = String((e && e.chupaDe) || ''), m = Math.max(0, Math.round(Number(monto) || 0));
    if(!m) return {ok: false, motivo: 'no hay cura'};
    if(!de || de.indexOf(':') < 0) return {manual: true, motivo: 'no se sabe quién lanzó la Sanguijuela: dásela a mano'};
    const tipo = de.slice(0, de.indexOf(':')), id = de.slice(de.indexOf(':') + 1);
    if(typeof fbDb === 'undefined' || !fbDb) return {manual: true, motivo: 'sin conexión: dásela a mano'};
    await fbDb.collection(fbRutaCampana('estados')).add({
      fichaId: tipo === 'creep' ? 'creep:' + id : id, duenoUid: tipo === 'creep' ? '' : String(e.chupaUid || ''),
      spec: JSON.stringify({nombre: 'Cura robada', vida: m}), origen: String(origen || 'Sanguijuela').slice(0, 80), aplicada: false,
      creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    return {ok: true, a: String(e.chupaNombre || '')};
  }
  // Para avisarlo en cada pantalla: dispara el envío (sin esperar) y devuelve la línea para la Mesa o el reporte.
  /* 🪱 ¿Quien puso la Sanguijuela está caído o fuera del mapa? (dueño, 2026-11-03: que el jugador lo sepa en el momento). Solo se puede saber en el mapa
     (sus tokens y lo que publican); sin mapa (la ficha suelta) → null y la cura se manda igual (la pantalla del lanzador la descarta si está caído).
     → 'caido' | 'fuera' | null. */
  function lanzadorPerdido(e){
    const de = String((e && e.chupaDe) || '');
    if(de.indexOf(':') < 0) return null;
    const esCreep = de.slice(0, de.indexOf(':')) === 'creep', id = de.slice(de.indexOf(':') + 1);
    let lista = null;
    try{ lista = typeof tokens !== 'undefined' && tokens && typeof tokens.values === 'function' && typeof vinculo === 'function' ? [...tokens.values()] : null; }catch(err){ lista = null; }   // eslint-disable-line no-undef
    if(!lista) return null;
    const t = lista.find(x => x && x.fichaId === id && (x.tipo === 'creep') === esCreep);
    if(!t) return 'fuera';
    let r = null; try{ const v = vinculo(t); r = v && v.resumen; }catch(err){ r = null; }   // eslint-disable-line no-undef
    if(!r) return null;
    const hp = r.hpPct !== undefined && r.hpPct !== null ? Number(r.hpPct) : Number(r.hp);
    return Number.isFinite(hp) && hp <= 0 ? 'caido' : null;
  }
  function curaRobadaEnviar(robo, quien){
    if(!robo) return '';
    const perdido = lanzadorPerdido(robo.estado);
    if(perdido) return Combatiente.curaPerdidaTxt(robo, perdido);
    encolarCuraRobada(robo.estado, robo.monto, `Sanguijuela · ${quien || ''}`.trim()).then(r => { if(r && r.manual && typeof toast === 'function') toast(`🪱 ${r.motivo}`); })
      .catch(err => console.error('Sanguijuela: no se pudo mandar la cura', err));
    return Combatiente.curaRobadaTxt(robo, quien);
  }
  async function encolarPj(o){
    await fbDb.collection(fbRutaCampana('estados')).add({
      fichaId: String(o.fichaId), duenoUid: String(o.duenoUid), spec: JSON.stringify(limpiarSpec(conDatosDelPreset(o.spec))).slice(0, 600),
      origen: String(o.origen || '').slice(0, 80), aplicada: false, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }

  // "Veneno" / "Debilitado (3 turnos: −2 Daño)" — para descripciones y avisos.
  function texto(spec){
    const s = limpiarSpec(spec);
    const p = presetPorNombre(s.nombre);
    const stacks = Number(s.stacks) > 0 ? Math.round(Number(s.stacks)) : 0;
    // El Veneno con stacks dura tantos turnos como stacks (Combatiente.ajustarPreset): se dice "Veneno ×3", sin los turnos del preset.
    const turnos = stacks && p && p.esVeneno ? 0 : s.turnos !== undefined ? s.turnos : (p ? p.turnos : 0);
    // Con el nombre del stat que ve la mesa («Defensa», «Res.Esp», «Tipo 4»), no su id interno (2026-10-02).
    const etq = id => (typeof FichaCalculo !== 'undefined' && FichaCalculo.STAT_LABEL && FichaCalculo.STAT_LABEL[id]) || id;
    const mv = Number(s.modsVal) > 0 ? Math.round(Number(s.modsVal)) : 0;   // ⬆ nivel 2 del Support (P470): cada bono con ese número
    const mods = (s.mods || (p && p.mods) || []).map(m => { const v = mv ? Math.sign(Number(m.val) || 1) * mv : m.val; return `${v > 0 ? '+' : '−'}${Math.abs(v)} ${etq(m.stat)}`; });
    const escudo = s.escudoMagico !== undefined ? s.escudoMagico : (p ? p.escudoMagico : 0);
    const extra = [turnos ? `${turnos} turno${turnos === 1 ? '' : 's'}` : '', ...mods, s.hp ? `${s.hp > 0 ? '+' : '−'}${Math.abs(s.hp)} HP por turno` : '', escudo ? `🛡${escudo}` : ''].filter(Boolean);
    return s.nombre + (stacks ? ` ×${stacks}` : '') + (extra.length ? ` (${extra.join(', ')})` : '');
  }

  return {SIN_ARMADURA_TXT, creepTieneArmadura, DEBUFFS, BUFFS, presetPorNombre, conDatosDelPreset, limpiarSpec, esPreset, componer, bloqueadoCreep, aplicarACreep, encolarPj, encolarCuraRobada, curaRobadaEnviar, lanzadorPerdido, texto};
})();

/* 🕊 Pasivas del Support (2026-12-21, P486): lo puro. `conBendicion(spec, n)`: un estado bueno que dura turnos, con n turnos más (si no, el mismo).
   `ALIENTO`: el estado del Escudo de aliento. Lo usan el mapa (js/13, js/184), la ficha (FichaAcciones) y los creeps (CreepAcciones). */
const PasivasSupport = (() => {
  const ALIENTO = {nombre: 'Escudo de aliento', turnos: 1, polaridad: 'buff', mods: [{stat: 'def', val: 1}, {stat: 'resmg', val: 1}],
    detalle: 'Escudo de aliento: +1 Defensa y +1 Res.Esp por la cura que recibió.'};
  const esBuen = spec => {
    if(!spec || !spec.nombre) return false;
    const p = typeof EstadosAplicar !== 'undefined' && EstadosAplicar.presetPorNombre ? EstadosAplicar.presetPorNombre(spec.nombre) : null;
    return (spec.polaridad || (p && p.polaridad)) === 'buff';
  };
  function conBendicion(spec, n){
    n = Math.max(0, Math.round(Number(n) || 0));
    if(!n || !esBuen(spec) || spec.permanente || spec.hasta || spec.finCombate) return spec;
    const p = typeof EstadosAplicar !== 'undefined' && EstadosAplicar.presetPorNombre ? EstadosAplicar.presetPorNombre(spec.nombre) : null;
    const t = spec.turnos !== undefined && spec.turnos !== null ? Number(spec.turnos) : p && !spec.stacks ? Number(p.turnos) : 0;
    if(!(t > 0)) return spec;
    return {...spec, turnos: t + n, bendecido: n};
  }
  return {ALIENTO, conBendicion, esBuen};
})();
if(typeof window !== 'undefined') window.PasivasSupport = PasivasSupport;

