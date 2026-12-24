/* =========================================================
   CREEP-ACCIONES — los botones de las Acciones de un creep, fuera de GM Tools (paso 4, etapa 4c de docs/plan-paso4-etapa4.md,
   2026-10-01)
   Lo que antes hacía gm-toolset/js/06 (los clics de data-tirarstatcreep, -levantarcreep, -esquivarcreep, -parrycreep,
   -bloqueocreep, -fuerzacreep, -daniocreep) y js/01 (tirarValorStat), copiado tal cual y partido en dos: lo que CAMBIA al
   creep (pagar el Parry, levantarse: devuelven {error} o {aviso}) y las TIRADAS (devuelven {origen, r} para publicar, o
   {error}). Así GM Tools lo hace con su creep en memoria y el mapa adentro de una transacción (modificarCreep), y cada uno
   publica a su manera. El Parry que espera su Bloqueo lo lleva cada pantalla.
   Necesita comun/combatiente.js, creep-calculo.js y tiradas.js.
   ========================================================= */
const CreepAcciones = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n*100)/100;
  const C = () => CreepCalculo;

  /* ---------- Tiradas ---------- */
  // La tirada de un stat del creep es la misma que la de un personaje o una invocación (comun/combatiente.js): Afortunado
  // (dos veces, queda la mejor), mitades y Evasión mínimo 1.
  function tirada(nombre, valor, sc, statId, extra){   // extra: un fijo que se suma después del dado (el Paso fantasma)
    let r = Combatiente.tirarStat(valor, sc ? sc.estados : [], statId, extra ? {extra} : undefined);
    if(!r) return {error: `${nombre}: ${fmt(num(valor))} no se puede tirar con dados reales`};
    if(sc && statId === 'ini') r = Combatiente.conIniFijo(r, C().iniFijo(sc));   // 💨 la Prisa: +5 fijo al resultado (2026-11-22)
    return {origen: nombre, r};
  }
  // 💪 Lo que dura una sola tirada (Empower, `unaTirada`; la Potencia del Support —antes «Empuje»—, 2026-10-26): la tirada que lo sumó lo gasta, como en un personaje
  // (FichaAcciones.gastarUnaTirada). `r.estados` dice qué estados entraron en esa tirada. → true si lo gastó (cambia `sc`; guardarlo es de cada pantalla).
  // 👣 (2026-11-07) Lo mismo con lo que dura una sola Evasión (`unaEvasion`, el Paso atrás): la tirada que lo sumó (su +2 va en los mods de 'eva') lo gasta.
  const nombresDe = r => (r && r.estados || []).map(e => e && e.n).filter(Boolean);
  const usaEmpower = (sc, r) => { const emp = sc && Combatiente.unaTiradaDe(sc.estados), ns = nombresDe(r); return !!(emp && emp.nombres.some(n => ns.includes(n))); };
  const usaEvasion = (sc, r) => { const ns = nombresDe(r); return !!(sc && Combatiente.unaEvasionDe(sc.estados).some(e => ns.includes(e.nombre))); };
  function usaUnaTirada(sc, r){ return !!(r && (usaEmpower(sc, r) || usaEvasion(sc, r))); }
  const gastarUnaTirada = (sc, r) => {
    if(!usaUnaTirada(sc, r)) return false;
    const emp = usaEmpower(sc, r), eva = usaEvasion(sc, r);
    let hubo = false;
    if(emp) hubo = Combatiente.gastarUnaTirada(sc.estados) || hubo;
    if(eva) hubo = Combatiente.gastarUnaEvasion(sc.estados) || hubo;
    return hubo;
  };
  // Una de las Tiradas de stats de las Acciones (null si el stat no existe).
  function tiradaStat(sc, statId){
    const d = C().STAT_LOOKUP[statId];
    if(!sc || !d) return null;
    return tirada(`${sc.nombre} · ${d.label}`, C().statValor(sc, statId), sc, statId);
  }
  // 🎲 PdG, Evasión, Parry o Bloqueo sueltos (N14, 2026-12-23): sin costo; con dos armas que dan distinto, pregunta neto o con cuál. → la tirada, o null si canceló.
  async function tiradaSuelta(sc, stat, elegir){
    const x = await ModTirada.elegirSuelta({stat, ...ModTirada.opcionesCriatura(sc, stat, C()), elegir});
    return x && tirada(`${sc.nombre} · ${x.nombre}`, x.valor, sc, stat);
  }
  const esquivar = sc => tirada(`${sc.nombre} · Esquivar`, C().statValor(sc, 'eva'), sc, 'eva');
  /* 🛡 Con qué para (2026-11-03, dueño: Parry con un arma o un escudo, como un personaje): con más de una, se elige (la pieza común Confirmar);
     queda anotado para el Bloqueo que sigue. → el nombre, '' (no hay nada) o null (canceló). */
  const PARRY_CON = new Map();
  async function elegirParryCon(sc){
    const lista = C().defensas(sc);
    if(lista.length <= 1 || typeof Confirmar === 'undefined'){ const n = lista[0] ? lista[0].nombre : ''; PARRY_CON.set(sc.id, n); return n; }
    const v = await Confirmar.elegir(`¿Con qué hace Parry ${sc.nombre}?`, {titulo: 'Parry', icono: '🛡',
      opciones: lista.map(x => ({texto: `${x.escudo ? '🛡' : '🗡'} ${x.nombre}`, detalle: `si gana, Bloqueo con su peso (${fmt(num(x.peso))})`, valor: x.nombre}))});
    if(v !== null) PARRY_CON.set(sc.id, v);
    return v;
  }
  const parry = sc => { const con = PARRY_CON.get(sc.id) || ''; return tirada(`${sc.nombre} · Parry${con ? ` · ${con}` : ''}`, C().parryValor(sc, con), sc, 'parry'); };   // los bonos de Parry de esa pieza (2026-11-07)
  const fuerzaGolpe = sc => tirada(`${sc.nombre} · Fuerza del golpe`, C().fuerzaGolpeValor(sc));
  // El Bloqueo solo después de un Parry (regla del dueño, 2026-09-30), con el arma o el escudo con que para.
  // Bloqueo firme (escudos de Buena calidad, 2026-10-06): +N contra el primer golpe que recibe en el turno (la marca `_golpe` la pone el daño).
  const bloqueoFirmeCreep = sc => Combatiente.bloqueoFirme(st => C().modTotal(sc, st), num((sc.usosEspecial || {})._golpe));
  function bloqueo(sc, parryPendiente){
    const con = PARRY_CON.get(sc.id) || '', def = C().defensa(sc, con ? {nombre: con} : undefined);   // 🛡 con lo que paró (2026-11-03)
    if(!def) return {error: `${sc.nombre}: ${Combatiente.SIN_ARMA_DEFENSA}`};
    if(!parryPendiente) return {error: `${sc.nombre}: ${Combatiente.BLOQUEO_SOLO_TRAS_PARRY}`};
    const firme = bloqueoFirmeCreep(sc);
    return tirada(`${sc.nombre} · Bloqueo · ${def.nombre}${firme ? ` (+${fmt(firme)} Bloqueo firme)` : ''}`, C().bloqueoValor(sc, def.nombre) + firme, sc, 'bloqueo');
  }
  // El daño de su arma (los efectos al golpear los publica cada pantalla después, con comun/efectos-golpe.js).
  function dano(sc){
    const r = tirarDados(C().danoTxt(sc, C().statValor(sc, 'dmg')));
    return r ? {origen: `${sc.nombre} · Daño`, r} : null;
  }

  /* ---------- Lo que cambia al creep ---------- */
  // Levantarse (Sentado): cuesta 1 No2 y saca el estado.
  function levantarse(sc){
    const lv = Combatiente.levantable(sc.estados);
    if(!lv) return {error: `${sc.nombre}: no tiene nada que levantar`};
    const costo = Combatiente.conExtenuado(sc.estados, Combatiente.costoLevantarse(st => C().modTotal(sc, st)));   // + Extenuado   // Levantarse rápido (2026-10-06)
    if(Combatiente.faltaNo2(sc.nitros, costo)) return {error: `${sc.nombre}: no le alcanzan los No2 — ${'levantarse'} cuesta ${costo}`};
    sc.nitros = num(sc.nitros) - costo;
    Combatiente.aplicarTormenta(sc, sc.estados, costo, {motivo: 'levantarse'});
    sc.estados = (sc.estados || []).filter(e => e !== lv.est);
    return {aviso: `${sc.nombre} se levantó${costo ? ` · −${fmt(costo)} No2 · quedan ${fmt(sc.nitros)}` : ' (gratis)'}`};
  }
  // Soltarse (2026-10-03): primero la tirada (afuera de cualquier transacción: se tira una sola vez) y después aplicarla (cobra y, si salió,
  // saca el estado). tiradaSoltarse → {s, r, ok, estId, origen} o null; aplicarSoltarse → {error} o {aviso}.
  // `gratis`: la tirada de al empezar el turno (js/54). Si no, un intento pago (N39: cada uno más, −1 y 1 No2 más; Combatiente.soltarPago).
  function tiradaSoltarse(sc, gratis){
    const est = gratis ? Combatiente.estadoSoltable(sc.estados) : Combatiente.estadoZafable(sc.estados);
    if(!est) return null;
    const s0 = gratis ? Combatiente.soltarNorm(est.soltar) : Combatiente.soltarPago(est), s = {...s0, no2: Combatiente.conExtenuado(sc.estados, s0.no2)};   // + Extenuado
    const t = Combatiente.tiradaSoltarse(est, C().statValor(sc, s.stat) + Math.max(0, num(C().modTotal(sc, 'soltarse'))) - num(s.menos), sc.estados);
    return {...t, s, estId: est.id, origen: `${sc.nombre} · Soltarse (${est.nombre}) · ${Combatiente.soltarTira(s)} contra ${s.dif}`};
  }
  function aplicarSoltarse(sc, t, forzar){
    if(!forzar && Combatiente.faltaNo2(sc.nitros, t.s.no2)) return {error: `${sc.nombre}: no le alcanzan los No2 — soltarse cuesta ${t.s.no2}`};
    sc.nitros = num(sc.nitros) - t.s.no2;
    Combatiente.aplicarTormenta(sc, sc.estados, t.s.no2, {motivo: 'intentar soltarse'});
    if(t.ok) sc.estados = (sc.estados || []).filter(e => e.id !== t.estId);
    else if(t.s.pago) (sc.estados || []).forEach(e => { if(e.id === t.estId) e.soltarPagos = num(e.soltarPagos) + 1; });
    const hundio = Combatiente.hundirSiFalla((sc.estados || []).find(e => e.id === t.estId), t);
    // 🪤 Si falla y lo que lo agarra lastima (el Cepo del cazador, 2026-10-27): ese daño, directo a la vida.
    let herida = null;
    if(!t.ok && t.s.hiere && typeof tirarDados === 'function'){ herida = tirarDados(t.s.hiere); if(herida) sc.hp = Math.max(0, num(sc.hp) - herida.total); }
    return {aviso: `${sc.nombre} ${t.ok ? 'se soltó' : 'no se soltó'} (${t.r ? t.r.total : '—'} contra ${t.s.dif}) · −${fmt(t.s.no2)} No2 · quedan ${fmt(sc.nitros)}${hundio ? ` · se hundió más: +${t.s.hunde} turno${t.s.hunde === 1 ? '' : 's'}` : ''}${herida ? ` · se lastima: ${t.s.hiere} = ${herida.total} directo` : ''}`, ...(herida ? {herida} : {})};
  }
  // Pagar el Parry (siempre 1 No2, solo con un arma de verdad o un escudo). Después: la tirada (parry) y anotar el Parry pendiente.
  function pagarParry(sc){
    if(!C().defensa(sc)) return {error: `${sc.nombre}: ${Combatiente.SIN_ARMA_DEFENSA}`};
    const gratis = Combatiente.parryGratis(st => C().modTotal(sc, st), num((sc.usosEspecial || {})._parry));   // Parada fácil (2026-10-06)
    const costo = gratis ? 0 : C().costoParry(sc);
    if(Combatiente.defensaSinNo2(sc.nitros, costo)) return Combatiente.errorNo2(sc.nombre, sc.nitros, 'Parry');   // ya en negativo (2026-10-23) · ⚖ (2026-11-03)
    sc.usosEspecial = {...(sc.usosEspecial || {}), _parry: 1};   // (se vacía al empezar su turno)
    sc.nitros = num(sc.nitros) - costo;   // sin No2 queda en negativo: se descuenta en su próxima recarga (2026-10-06)
    Combatiente.aplicarTormenta(sc, sc.estados, costo, {motivo: 'el Parry'});
    const deuda = sc.nitros < 0 ? {nombre: sc.nombre, accion: 'Parry', costo, quedan: sc.nitros} : null;
    return {aviso: `${sc.nombre}: Parry ${gratis ? 'gratis (Parada fácil)' : `−${fmt(costo)} No2`} · quedan ${fmt(sc.nitros)} · si lo gana, tirá el Bloqueo`, deuda};
  }

  /* ---------- Atacar (menú de Atacar del creep, 2026-09-26) ----------
     'normal': el primero del turno cuesta Tipo ÷ 2 y los siguientes el Tipo completo, y suma al conteo de ataques;
     'oportunidad' y 'contra' (contraataque): siempre Tipo ÷ 2 y no suman al conteo. Cobrar (pagarAtaque → {error} o {aviso}) y
     después la tirada de PdG (tiradaAtaque). Un ataque normal cierra el Parry que esperaba su Bloqueo: lo borra cada pantalla.
     Sin No2 suficientes (2026-10-02, como con los personajes: avisar y dejar seguir): costoAtaqueDe dice cuánto cuesta; con
     `forzar`, pagarAtaque gasta los que tenga (hasta 0) y devuelve `forzado: {costo, tenia}`, y alertaSinNitros deja la línea roja
     en la Mesa. Cada pantalla pregunta antes («¿Atacar igual?», preguntaSinNitros). */
  const NOMBRE_ESPECIAL = {oportunidad: 'Ataque de oportunidad', contra: 'Contraataque'};
  // PdG en contraataque (o en oportunidad): la regla universal (Combatiente.statAtaqueEspecial), venga de su arma, su equipo o sus estados.
  // ⚔ El Contraataque del creep (2026-10-27, dueño: «+1 PdG»): con la habilidad, su contraataque suma +1 más.
  const contraHab = sc => (sc.habilidades || []).some(h => h && h.contraEsquiva);
  const bonoEspecial = (sc, tipo) => { const st = Combatiente.statAtaqueEspecial(tipo); return st ? C().modTotal(sc, st) + C().famExtra(sc, st) : 0; };   // + la maestría de su arma (punzantes en oportunidad, cortantes en contraataque; 2026-11-20)   // (el +2 del Contraataque va en el duelo: `ataque.contraHab`, 2026-11-05)
  const costoAtaqueDe = (sc, tipo) => tipo === 'normal' ? C().costoAtaque(sc) : tipo === 'oportunidad' ? C().costoOportunidad(sc) : C().costoContraataque(sc);
  // 💸 (2026-11-01, dueño): el ataque de oportunidad y el contraataque, sin No2, se hacen igual y dejan en negativo (como una defensa): no se pregunta.
  // Ya en negativo no se pregunta tampoco: pagarAtaque lo frena con el aviso.
  const especialTipo = tipo => tipo === 'oportunidad' || tipo === 'contra';
  const faltanNitros = (sc, tipo) => !especialTipo(tipo) && num(sc.nitros) >= 0 && Combatiente.faltaNo2(sc.nitros, costoAtaqueDe(sc, tipo));
  // Un duelo cancelado que no cuenta como ataque (2026-10-15): se descuenta del conteo y se devuelven los No2. → los No2 devueltos.
  // `pagado` (2026-10-28): lo que se pagó de verdad (Combatiente.pagoDeDuelo); sin él, el costo entero.
  // ⚔⚔ La cuenta por arma (dos armas, 2026-11-03): sube o baja la del arma de la mano (`armaActiva`).
  function contarConArma(sc, d){
    if(Combatiente.armasDeMano(sc).length < 2) return;
    const a = Combatiente.armaPrincipal(sc); if(!a || !a.id) return;
    const m = {...(sc.ataquesArma || {})}; m[a.id] = Math.max(0, num(m[a.id]) + d); if(!m[a.id]) delete m[a.id];
    sc.ataquesArma = m;
  }
  function devolverAtaque(sc, tipo, pagado, armaId){
    if(armaId && Combatiente.armasDeMano(sc).some(it => it.id === armaId)) sc.armaActiva = armaId;   // lo de esa arma (dos armas)
    const costo0 = pagado !== null && pagado !== undefined ? null : costoAtaqueDe(sc, tipo);   // (sin lo pagado: lo que costaba antes de descontarlo)
    if(tipo === 'normal'){ sc.ataquesTurno = Math.max(0, num(sc.ataquesTurno) - 1); contarConArma(sc, -1); }
    const costo = pagado !== null && pagado !== undefined ? Math.max(0, num(pagado)) : (tipo === 'normal' ? costoAtaqueDe(sc, tipo) : costo0);
    sc.nitros = num(sc.nitros) + costo;
    return costo;
  }
  // El texto de «¿Atacar igual?» (cada pantalla lo muestra a su manera).
  function preguntaSinNitros(sc, tipo){
    const nombre = tipo === 'normal' ? 'este ataque' : `el ${(NOMBRE_ESPECIAL[tipo] || 'Contraataque').toLowerCase()}`;
    return `${sc.nombre} no tiene No2 suficientes: ${nombre} cuesta ${fmt(costoAtaqueDe(sc, tipo))} y tiene ${fmt(Math.max(0, num(sc.nitros)))}.\n\n¿Atacar igual? Gasta los No2 que tenga y queda anotado en rojo en la Mesa.`;
  }
  function pagarAtaque(sc, tipo, forzar){
    const costo = costoAtaqueDe(sc, tipo), tenia = Math.max(0, num(sc.nitros));
    const deuda = forzar === 'deuda';   // 👁 el disparo de la vigilancia (N20): fuera de turno, paga entero y queda debiendo (la regla ya se preguntó en su cartel)
    if(!deuda && Combatiente.defensaSinNo2(sc.nitros, costo)) return Combatiente.errorNo2(sc.nombre, sc.nitros, tipo === 'normal' ? 'atacar' : `el ${(NOMBRE_ESPECIAL[tipo] || 'Contraataque').toLowerCase()}`);   // ya en negativo (2026-11-01) · ⚖
    const forzado = !deuda && costo > tenia && !especialTipo(tipo) ? {costo, tenia} : null;   // la oportunidad / el contraataque no se fuerzan: van a negativo
    if(tipo === 'normal'){
      if(forzado && !forzar && !Combatiente.permisoNo2()) return {error: `${sc.nombre}: no le alcanzan los No2 — este ataque cuesta ${fmt(costo)} y tiene ${fmt(num(sc.nitros))}`};
      const dosArmas = Combatiente.armasDeMano(sc).length > 1, conArma = dosArmas ? Combatiente.armaPrincipal(sc) : null;
      const primero = Combatiente.ataquesConArmaCreep(sc) === 0;   // ⚔⚔ con dos armas, el primero con ESTA arma (2026-11-03)
      sc.nitros = forzado ? Math.min(0, num(sc.nitros)) : num(sc.nitros) - costo;   // (en negativo, con «Hacerlo igual»: queda como estaba, no vuelve a 0)
      if(deuda) Combatiente.avisarDeudaNo2({nombre: sc.nombre, accion: 'el disparo de la vigilancia', costo, quedan: num(sc.nitros)});
      Combatiente.aplicarTormenta(sc, sc.estados, costo, {motivo: 'atacar'});
      sc.ataquesTurno = num(sc.ataquesTurno) + 1;
      contarConArma(sc, 1);
      if(conArma) return {forzado, paga: forzado ? tenia : costo, armaId: conArma.id, aviso: `${sc.nombre}: −${fmt(forzado ? tenia : costo)} No2${forzado ? ` (costaba ${fmt(costo)})` : ''} · con ${conArma.nombre}: ${primero ? 'primer ataque con esta arma' : `ataque ${fmt(Combatiente.ataquesConArmaCreep(sc))} con esta arma`} · quedan ${fmt(num(sc.nitros))}`};
      return {forzado, paga: forzado ? tenia : costo, aviso: `${sc.nombre}: −${fmt(forzado ? tenia : costo)} No2${forzado ? ` (costaba ${fmt(costo)})` : ''} · ${primero ? 'primer ataque del turno' : `ataque ${fmt(sc.ataquesTurno)} del turno`} · quedan ${fmt(sc.nitros)}`};
    }
    const nombre = NOMBRE_ESPECIAL[tipo] || 'Contraataque';
    sc.nitros = num(sc.nitros) - costo;   // sin No2, queda en negativo (2026-11-01)
    Combatiente.avisarDeudaNo2({nombre: sc.nombre, accion: 'el ' + nombre.toLowerCase(), costo, quedan: num(sc.nitros)});
    Combatiente.aplicarTormenta(sc, sc.estados, costo, {motivo: 'el ' + nombre.toLowerCase()});
    const bono = bonoEspecial(sc, tipo);
    return {forzado, paga: forzado ? tenia : costo, aviso: `${sc.nombre}: ${nombre.toLowerCase()} −${fmt(forzado ? tenia : costo)} No2 ${forzado ? `(costaba ${fmt(costo)})` : '(lo de un primer ataque)'}${bono ? ` · PdG +${fmt(bono)} por ${tipo === 'contra' ? 'contraataque' : 'oportunidad'}` : ''} · quedan ${fmt(sc.nitros)}`};
  }
  // La línea roja de la Mesa (la misma que la de un personaje: FichaAcciones.gastoNitrosForzado).
  function alertaSinNitros(sc, tipo, forzado){
    if(!forzado || typeof fbDb === 'undefined' || !fbDb || typeof fbUsuario === 'undefined' || !fbUsuario || typeof fbMiembro === 'undefined' || !fbMiembro) return;
    const hizo = tipo === 'normal' ? 'atacó' : `hizo un ${(NOMBRE_ESPECIAL[tipo] || 'Contraataque').toLowerCase()}`;
    fbDb.collection(fbRutaCampana('tiradas')).add({
      uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: '',
      origen: `⚠ ${sc.nombre} ${hizo} sin No2 suficientes`, formula: `Costaba ${fmt(forzado.costo)} No2 y tenía ${fmt(forzado.tenia)}`,
      rolls: [], mod: 0, total: 0, desde: 'alerta-roja',
      cuando: firebase.firestore.FieldValue.serverTimestamp(),
    }).catch(err => console.error('No se pudo publicar la alerta de No2:', err));
  }
  const pdgExtraCreep = sc => Combatiente.pdgExtraArma(st => C().modTotal(sc, st), Combatiente.armaEnMano(sc));
  function tiradaAtaque(sc, tipo, bonoHab){
    const extra = pdgExtraCreep(sc) + (Number(bonoHab) || 0);   // guantes: PdG con esa familia de armas o a distancia (2026-10-05)
    if(tipo === 'normal') return tirada(`${sc.nombre} · PdG`, C().statValor(sc, 'pdg') + extra, sc, 'pdg');
    const nombre = NOMBRE_ESPECIAL[tipo] || 'Contraataque';
    return tirada(`${sc.nombre} · ${nombre} (PdG)`, C().statValor(sc, 'pdg') + bonoEspecial(sc, tipo) + extra, sc, 'pdg');
  }

  /* ---------- Habilidades (paso 4c, tanda 5; antes el clic de data-ejecutar en js/06, y js/03, js/04 y js/10) ----------
     Ejecutar se parte en dos: ejecutarHab (lo que CAMBIA al creep: cobrar No2, cooldown y vida, la cura y el estado del sistema
     anterior, y el atajo ✨ «solo sobre sí, sin tiradas») y terminarHab (lo que pasa DESPUÉS: la Mesa, el duelo, la trampa, la
     zona, a quién le pegó, el aviso), que cada pantalla hace a su manera con su `ui`. Las 📣 manuales y los ⚡ Flash no pasan por
     acá (los resuelve cada pantalla antes). */
  const uid = () => Math.random().toString(36).slice(2,9);
  const ATTR_LABELS = {con:'Con', fue:'Fue', agl:'Agi', des:'Des', esp:'Esp'};
  // (2026-11-01) 'apila' y 'turnosCompletos': sin ellos, un estado puesto a mano desde el selector no se acumulaba (Adrenalina ×2) ni duraba bien.
  const FLAGS_ESTADO = ['apila', 'turnosCompletos', 'sinCura', 'robaCura', 'fenix', 'pierdeAlDano', 'armaduraRota','silencio','confusion','lisiado','paralisis','esEscarcha','mitadPdgEva','inmovilizado','rengo','lento','cansado','exhausto','hypeado','sentado','excedenteVida','invulnerable','inmunidadCC','inmunidadMental','esMental','sangrePura','coagulacionExtrema','afortunado','blindado','espinas','espejo','desarmado','ceguera','esCC','esVeneno','esSangrado','stun','expuesto','mitadEva','alEmpezarTurno','volador','sangraSp','aguante','vigilancia','golpeAnunciado','marcado','sequia','repetir','sueno','miedo','panico','esQuemadura','acelera','alTerminarTurno','extenuante','tormenta','unaTirada','unGolpe','sinRecarga','seGasta','etereo','golpePorTurnos', 'soloSiPega', 'finCombate','mareado'];   // (2026-11-01: faltaban; el selector ya copia todo el preset)   // repetir: la Ráfaga encadenada (2026-10-25), la Repetición del Shooter en un creep (vtt-hexgrid/js/35)   // marcado: el Rayo cargado (se lo ve en la niebla, 2026-10-24)   // aguante: el modo aguante (2026-10-21)   // golpeAnunciado: El que avisa no traiciona (2026-10-21)
  const habEtq = stat => (C().STAT_LOOKUP[stat] && C().STAT_LOOKUP[stat].label) || ATTR_LABELS[stat] || stat;
  // La Ejecución de un creep: la misma regla que personajes e invocaciones (comun/combatiente.js, habEjecucion). Sin costo variable.
  function habEjecucion(sc, h){
    return Combatiente.habEjecucion(h, h && h.duelo, {stat: s => C().statValor(sc, s), etq: habEtq, armaDano: C().ataqueTxt(sc), armaPerfora: num((Combatiente.armaEnMano(sc) || {}).perfora), nivel: num(sc.nivel) || 1});   // nivel: el Provocar (+ su nivel)
  }
  // «Ataque con mi arma, con arreglos» de un creep (Golpe brutal, Carga…; P134): el mismo armado que el personaje, con su arma.
  // `o.arma` (opcional): otra arma que la de la mano, en el formato de Combatiente.armaParaArreglos (🕳 salir de abajo de la tierra: armaParaEmerger).
  function ataqueDeHab(sc, h, o){
    const c = h && h.duelo;
    const atq = ataqueDeHabBase(sc, h, c, o);
    // 🛡 El Golpe de escudo (2026-10-27, dueño: «como si el escudo fuera un arma contundente»): pega con el escudo que tiene puesto (Tipo 10, el contundente;
    // sin Parry: es su Destreza contra la Evasión); el daño, tantos d10 como el peso del escudo + su Dmg (comun/creep-duelo.js; dueño, 2026-10-27). Sin escudo, 1d10 (avisa el mapa).
    if(atq && c && c.escudoGolpe){
      const e = C().defensa(sc, {soloEscudo: true});
      atq.escudoGolpe = {nombre: e ? e.nombre : '', peso: e ? num(e.peso) : 0};
      if(e) atq.armaNombre = e.nombre;
      atq.armaId = ''; atq.tipoDado = 10; atq.sinParry = true; atq.rango = false;
    }
    return atq;
  }
  function ataqueDeHabBase(sc, h, c, o){
    return Combatiente.ataqueConArreglos(h, c, {arma: (o && o.arma) || Combatiente.armaParaArreglos(sc), valorDe: st => C().modTotal(sc, st),
      // (con otra arma —🕳 la de salir de abajo, cuerpo a cuerpo—: 1 más su +Rng, no el alcance del arco que tenga en la mano)
      alcance: c && c.alcance !== undefined && c.alcance !== 'auto' ? Combatiente.alcanceHab(c, 'pdg', s => C().statValor(sc, s))
        : o && o.arma ? 1 + Math.max(0, Math.round((o.arma.mods || []).filter(m => m && m.stat === 'rng').reduce((a, m) => a + num(m.val), 0))) : C().alcance(sc),
      valorDe: s => C().statValor(sc, s),   // 🔓 un estado que se suelta contra un stat suyo (el Mordisco feroz: Fuerza contra su Fuerza)
      danoGolpe: extra => String(C().danoTxt(sc, C().statValor(sc, 'dmg'), num(extra))).replace(/\s+/g, '')});   // el daño de este golpe, otra vez
  }
  // ¿Tira algo? El stat vinculado (con su valor del momento) y/o la fórmula.
  function habTira(h){
    return !!(h && (String(h.tiradaExtra || "").trim() || (h.tiradaStat && C().STAT_LOOKUP[h.tiradaStat])));
  }
  // El estado «del sistema anterior» que la habilidad le pone al propio creep (h.efectoNombre…). Devuelve {estado} (null si no
  // tiene) y, si no le hizo efecto, {aviso}.
  function efectoDeHab(sc, h, presets){
    const nombre = (h.efectoNombre || '').trim();
    if(!nombre) return {estado: null};
    // La habilidad no sabe de categorías/inmunidades — se infiere buscando un preset con el mismo nombre, igual que en ficha.html.
    const preset = (presets || []).find(p => p.nombre === nombre || (p.alias || []).includes(nombre));
    const turnos = num(h.efectoTurnos);
    const stacks = Math.max(1, num(h.efectoStacks) || 1);
    const hpTurno = num(h.efectoHpTurno) + (num(h.efectoHpTurno) > 0 ? Math.max(0, num(C().modTotal(sc, 'curamasarea'))) : 0);   // 💚 Manos de curandero: +2 por turno a una regeneración suya (2026-11-06)
    const polaridad = h.efectoPolaridad || (preset ? preset.polaridad : 'otro');
    const detalle = h.efectoDetalle || '';
    const mods = structuredClone(h.efectoMods || []);
    // Con un preset conocido (Invulnerable, Espinas, Vida extra, Sigilo…) el estado lleva todas sus marcas, no solo las categorías.
    const categorias = preset ? {esCC:preset.esCC, esVeneno:preset.esVeneno, esSangrado:preset.esSangrado, esQuemadura:preset.esQuemadura,
      stacksTurno: preset.stacksTurno ?? 0, permanente: !!preset.permanente, escudoMagico: preset.escudoMagico ?? 0, forzarNitros: preset.forzarNitros ?? ''} : {};
    if(preset) FLAGS_ESTADO.forEach(f => { categorias[f] = !!preset[f]; });
    if(preset && preset.golpe){ categorias.golpe = structuredClone(preset.golpe); categorias.cargas = preset.cargas; }
    if(preset && num(preset.cortaDano) > 0) categorias.cortaDano = num(preset.cortaDano);   // 🪓 Golpe anunciado (2026-10-21): se corta con N de daño acumulado
    if(preset && preset.apunta) categorias.apunta = structuredClone(preset.apunta);   // 🎯 Apuntando a la cabeza (2026-10-21): el bono de su próximo disparo   // las cargas (2026-10-10: los óleos)
    // P137 (2026-10-01): "no vence" lo decide la habilidad si lo marca (como en personajes e invocaciones); si no, el estado.
    const nuevo = {id: uid(), nombre, hpTurno, stacks, turnos, polaridad, detalle, mods, ...categorias, permanente: Combatiente.efectoPermanente(h, preset)};
    if(num(h.efectoEscudo) > 0){   // la habilidad da HP de escudo o de Vida extra (Absorber vida, Coraza de huesos…)
      // P137: la Vida extra nuevo reemplaza al que tenía (antes se sumaba), igual que en personajes e invocaciones.
      nuevo.escudoMagico = num(h.efectoEscudo); nuevo.escudoMagicoActual = num(h.efectoEscudo);
    }
    if(nuevo.excedenteVida) Combatiente.vidaExtraConFuente(nuevo, h.nombre);   // ❤ la Vida extra dice de qué habilidad (o consumible) viene (2026-11-26)
    // 🧪 Los escudos de poción (2026-11-03, como en los personajes: ficha-habilidades.js): solo contra lo físico o lo especial, se van al
    // gastarse, al pasar el día o al terminar el combate. Antes un creep los recibía sin esas marcas (Cuero duro paraba también la magia).
    if(h.efectoSoloFisico) nuevo.soloFisico = true;
    if(h.efectoSoloEspecial) nuevo.soloEspecial = true;
    if(h.efectoSeGasta){ nuevo.seGasta = true; nuevo.sinRecarga = true; }
    if(h.efectoFinDia) nuevo.finDia = true;
    if(h.efectoFinCombate) nuevo.finCombate = true;
    // Ponerlo: la regla común (comun/combatiente.js, agregarEstado) — inmunidades (con la de jefe), Veneno que se acumula y,
    // si ya tiene uno igual, se renueva (P132).
    const r = Combatiente.agregarEstado(sc.estados, nuevo, sc);
    if(!r.ok) return {estado: null, aviso: `${sc.nombre}: inmune ahora mismo (${r.motivo}) — ${nombre} no hizo efecto`};
    // Lo que se dispara (regeneración, veneno…) pega apenas se lo pone (2026-10-06, P161).
    const dis = Combatiente.dispararAlAplicar(r, sc.estados, {hp: 'hpTurno', resFuego: C().resElemental(sc, 'fuego'), hpActual: sc.hp, quien: sc.nombre});
    if(dis.hp) sc.hp = Math.max(0, Math.min(num(sc.hpMax) || Infinity, num(sc.hp) + dis.hp));
    return {estado: r.estado, disparo: dis};
  }
  /* ---------- El cinturón (2026-10-04, dueño: 5 ranuras de consumibles para los creeps también) ----------
     La misma regla que un personaje: 1 ranura = 1 unidad; usar uno cuesta 1 No2 (lo del cinturón: FichaCalculo.IT2); cura, deja su estado
     (efectoDeHab, los mismos campos que una habilidad) y tira lo suyo. Sin No2 pregunta («¿Usarlo igual?») y, forzado, gasta los que tenga. */
  const costoConsumir = () => typeof FichaCalculo !== 'undefined' ? num(FichaCalculo.IT2.nitrosConsumirCinturon) || 1 : 1;
  // Carga `cantidad` unidades (1 si no se dice) de un consumible del catálogo en el cinturón, las que entren. → {error} o {aviso}.
  function alCinturon(sc, item, cantidad){
    if(!item || !item.consumible && item.tipoItem !== 'consumibles') return {error: 'Al cinturón solo van consumibles'};
    const quiere = Math.max(1, Math.round(num(cantidad) || 1)), entran = C().cuantasEntran(sc, item, quiere);
    if(!entran) return {error: `${sc.nombre}: el cinturón está lleno (${C().cinturonUsado(sc)}/${C().capCinturon(sc)})`};
    sc.cinturon = sc.cinturon || [];
    const pila = sc.cinturon.find(x => x.consumible && x.nombre === item.nombre);
    if(pila) pila.unidades = num(pila.unidades) + entran;
    else{
      const c = structuredClone(item);
      delete c.imagen; delete c._bib; delete c.equipado;
      c.id = uid(); c.consumible = true; c.unidades = entran; c.cargaActual = Math.max(1, num(item.cargaMax) || 1);
      sc.cinturon.push(c);
    }
    return {aviso: `${sc.nombre}: ${item.nombre} ×${entran} al cinturón (${C().cinturonUsado(sc)}/${C().capCinturon(sc)})${entran < quiere ? ' · no entraban más' : ''}`};
  }
  function quitarDelCinturon(sc, id){
    const it = (sc.cinturon || []).find(x => x.id === id);
    if(!it) return {error: 'Ese consumible ya no está'};
    sc.cinturon = sc.cinturon.filter(x => x !== it);
    return {aviso: `${sc.nombre}: ${it.nombre} salió del cinturón`};
  }
  // Una trampa consumible: se coloca junto al token del creep (como la de un personaje); si no se puede, no se gasta. → {ok, aviso}.
  // `sc` (2026-10-19): el creep, para que la dificultad sea la suya (Destreza o Efecto especial, como una trampa de habilidad).
  async function colocarTrampaDeItem(creepId, it, sc){
    const d0 = it && it.trampaDatos;
    const d = d0 && sc ? Combatiente.trampaDeHab({nombre: it.nombre, trampaColocar: {...d0, detectarMin: Combatiente.detectarMinDe(it.tier)}}, st => C().statValor(sc, st)) : d0;   // + el mínimo por calidad (2026-10-23)
    if(!d || typeof TokensAuto === 'undefined' || (d.portal && d.portal.colocador)) return {ok: false, aviso: 'Esta trampa se coloca desde el mapa'};   // (el glifo: dos clics en el mapa)
    try{
      const dano = /^\d{1,2}d\d{1,3}([+-]\d{1,3})?$/i.test(String(d.dano || '').trim()) ? String(d.dano).trim() : '';
      const r = await TokensAuto.colocarTrampas({fichaId: creepId, tipoToken: 'creep', trampa: {...d, nombre: String(d.nombre || it.nombre).slice(0, 40), dano, cant: 1}});
      if(r.colocadas) return {ok: true, aviso: `🪤 ${it.nombre} colocada junto al creep: arrastrala a donde la quieras`};
      return {ok: false, aviso: r.motivo === 'sin-token' ? `🪤 ${it.nombre}: el creep no tiene token en el mapa — no se usó` : `🪤 ${it.nombre}: no hay lugar libre al lado del creep — no se usó`};
    }catch(err){ console.error('No se pudo colocar la trampa:', err); return {ok: false, aviso: 'No se pudo colocar la trampa'}; }
  }
  // Los consumibles del catálogo para el desplegable del cinturón: [{id, nombre, tier}], por nombre. `cat`: la lista del catálogo.
  const consumiblesDe = cat => (cat || []).filter(it => it && it.tipoItem === 'consumibles' && !it.trofeo && !it.archivo)
    .map(it => ({id: it.id, nombre: it.nombre, tier: it.tier || ''})).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  function faltanNitrosConsumir(sc){ return Combatiente.faltaNo2(sc.nitros, Combatiente.conExtenuado(sc.estados, costoConsumir())); }
  /* 💧 Una poción de SP en un creep (2026-11-03, dueño: «los creeps también tienen el modo SP… cuando juegan con CD, sí, que le bajen 1 turno»): en modo
     SP le devuelve SP como a un personaje; con cooldowns, le baja 1 turno de espera a una habilidad. → null (no es de SP) | {modo: 'sp'} |
     {modo: 'cd', enEspera: [{i, nombre, cd}]} (i: el lugar de la habilidad en sc.habilidades). */
  function spDeConsumible(sc, it){
    if(!(num(it && it.curaspPct) > 0)) return null;
    if(C().modoSP(sc)) return {modo: 'sp'};
    return {modo: 'cd', enEspera: (sc.habilidades || []).map((h, i) => ({i, nombre: h && h.nombre || 'Habilidad', cd: num(h && h.cdActual)})).filter(x => x.cd > 0)};
  }
  /* La pregunta antes de gastarla (con la pieza común Confirmar): sin nada en espera, «¿usarla igual?»; con varias, cuál. → {habCd} | {} | null (no la usa). */
  /* 🩸 La Transfusión sanguínea de un creep (2026-11-03): cuánto puede pasar como mucho (su Especial; quien da queda con 1; quien recibe hasta su
     máximo) y aplicarla sobre los dos creeps (objetos ya leídos). Lo que recibe es una cura (Combatiente.curaQueEntra / curaRobada): caído no se
     levanta, con Herida sombría no entra y con Sanguijuela se la lleva quien la lanzó. → {dio, recibio, robo, txt}. */
  function transfusionMax(sc, da, recibe){
    const esp = Math.max(1, Math.round(num(C().statValor(sc, 'esp'))));
    return Math.max(0, Math.min(esp, num(da.hp) - 1, Math.max(0, num(recibe.hpMax) - num(recibe.hp))));
  }
  function transfusionDar(da, n){ const antes = num(da.hp); da.hp = Math.max(Math.min(antes, 1), antes - Math.max(0, Math.round(num(n)))); return antes - da.hp; }
  function transfusionRecibir(recibe, n, nombre){
    const m = Math.max(0, Math.round(num(n))), antes = num(recibe.hp);
    const robo = Combatiente.curaRobada(antes, m, recibe.estados);
    if(robo) return {recibio: 0, robo, txt: (typeof EstadosAplicar !== 'undefined' && EstadosAplicar.curaRobadaEnviar ? EstadosAplicar.curaRobadaEnviar(robo, recibe.nombre || nombre || '') : Combatiente.curaRobadaTxt(robo, recibe.nombre || nombre || ''))};
    const entra = Combatiente.curaQueEntra(antes, m, recibe.estados);
    recibe.hp = Math.min(num(recibe.hpMax) > 0 ? num(recibe.hpMax) : antes + entra, antes + entra);
    const recibio = recibe.hp - antes;
    return {recibio, robo: null, txt: recibio > 0 ? '' : recibio < 0 ? Combatiente.sequiaTxt(recibio) : antes <= 0 ? 'está caído: no se levanta' : `🌑 ${Combatiente.SIN_CURA_TXT}`};
  }
  async function preguntarPocionSp(sc, it){
    const p = spDeConsumible(sc, it);
    if(!p || p.modo !== 'cd') return {};
    const C2 = typeof Confirmar !== 'undefined' ? Confirmar : null;
    if(!p.enEspera.length){
      if(!C2) return {};
      return (await C2.preguntar(`${sc.nombre} juega con cooldowns: ${it.nombre} le baja 1 turno de espera a una habilidad, pero no tiene nada en espera. ¿Usarla igual?`, {titulo: 'No tiene nada en espera', icono: '⏳', si: 'Usarla igual', no: 'No usarla'})) ? {} : null;
    }
    if(p.enEspera.length === 1 || !C2) return {habCd: p.enEspera[0].i};
    const v = await C2.elegir(`${it.nombre}: ¿a qué habilidad de ${sc.nombre} le baja 1 turno de espera?`, {titulo: 'Bajar 1 turno de espera', icono: '⏳',
      opciones: p.enEspera.map(x => ({texto: x.nombre, detalle: `en espera ${fmt(x.cd)} turno${x.cd === 1 ? '' : 's'} → ${fmt(x.cd - 1)}`, valor: String(x.i)}))});
    return v === null ? null : {habCd: Number(v)};
  }
  // Usar un consumible del cinturón: → {error} | {aviso, tiradas: [{origen, r}], trampa} (trampa: el ítem, para que la pantalla la coloque).
  function consumir(sc, id, presets, forzar, o){
    const it = (sc.cinturon || []).find(x => x.id === id);
    if(!it || num(it.unidades) <= 0) return {error: 'Ese consumible ya no está'};
    // Saque rápido (2026-10-05): el primero del turno puede no costar (la chance se tira a la vista: va en las tiradas).
    let costo = Combatiente.conExtenuado(sc.estados, costoConsumir()), saque = null;   // + Extenuado
    const pctSaque = Combatiente.chancePct(C().modTotal(sc, 'saquerapido'));
    if(pctSaque > 0 && !sc.saqueUsado){   // sin dado que rueda: se tira callado y se anuncia en texto (dueño, 2026-10-05)
      const d = Combatiente.chanceDado(pctSaque);
      let sale = pctSaque >= 100, txt = '⚡ Saque rápido: no costó No2';
      if(d){ const r = tirarDados('1d' + d.caras); if(r){ sale = r.total >= d.caras - d.exitos + 1; txt = `⚡ Saque rápido (${Combatiente.chanceTexto(pctSaque)}): 1d${d.caras} = ${r.total} → ${sale ? 'salió, no costó No2' : 'no salió'}`; } }
      sc.saqueUsado = true;
      saque = {sale, txt};
      if(sale) costo = 0;
    }
    if(Combatiente.defensaSinNo2(sc.nitros, costo)) return Combatiente.errorNo2(sc.nombre, sc.nitros, `usar ${it.nombre}`);   // ya en negativo (2026-11-01) · ⚖ la regla, o hacerlo igual (2026-11-03)
    const deuda = costo > 0 && num(sc.nitros) < 0;   // ⚖ en negativo con el permiso de la mesa: paga y la deuda crece
    if(Combatiente.faltaNo2(sc.nitros, costo) && !forzar && !deuda) return {error: `${sc.nombre}: no le alcanzan los No2 — usar ${it.nombre} cuesta ${fmt(costo)}`};
    const pagado = deuda ? costo : Math.min(costo, Math.max(0, num(sc.nitros)));
    sc.nitros = num(sc.nitros) - pagado;
    Combatiente.aplicarTormenta(sc, sc.estados, costo, {motivo: `usar ${it.nombre}`});
    const cargaMax = Math.max(1, num(it.cargaMax) || 1);
    let carga = num(it.cargaActual ?? cargaMax);
    if(carga <= 0) carga = cargaMax;
    carga -= 1;
    if(carga <= 0){ it.unidades = num(it.unidades) - 1; carga = cargaMax; }
    it.cargaActual = carga;
    if(num(it.unidades) <= 0) sc.cinturon = sc.cinturon.filter(x => x !== it);
    const partes = [];
    if(num(it.curahp)){
      const boticario = num(it.curahp) > 0 ? num(C().modTotal(sc, 'boticario')) + Math.max(0, num(C().modTotal(sc, 'curamas'))) : 0;   // Mano de boticario (2026-10-05) · 💚 Manos de curandero, +5 a la poción (2026-11-06)
      const tope = num(sc.hpMax) > 0 ? num(sc.hpMax) : Infinity, antes = num(sc.hp);
      const entra = Combatiente.curaQueEntra(antes, num(it.curahp) + boticario, sc.estados);
      const robo = Combatiente.curaRobada(antes, num(it.curahp) + boticario, sc.estados);   // 🪱 la Sanguijuela se la lleva (2026-11-03)
      sc.hp = Math.max(0, Math.min(tope, antes + entra));   // 🌑 con una herida que no deja curarse, la cura no entra
      partes.push(robo ? (typeof EstadosAplicar !== 'undefined' && EstadosAplicar.curaRobadaEnviar ? EstadosAplicar.curaRobadaEnviar(robo, sc.nombre) : Combatiente.curaRobadaTxt(robo, sc.nombre)) : num(it.curahp) > 0 && entra < 0 ? Combatiente.sequiaTxt(entra) : num(it.curahp) > 0 && !entra ? `❌ ${antes > 0 ? 'no se cura (Herida sombría)' : 'está caído: una cura no lo levanta'}` : `${num(it.curahp) >= 0 ? '+' : ''}${fmt(num(it.curahp) + boticario)} HP`);
    }
    let spTxt = '';   // 💧 la poción de SP (2026-11-03)
    const spc = spDeConsumible(sc, it);
    if(spc && spc.modo === 'sp'){
      const mx = C().spMax(sc), antes = C().spActual(sc);
      sc.sp = Math.min(mx, antes + Math.ceil(mx * Math.min(100, num(it.curaspPct)) / 100));
      partes.push(`+${fmt(sc.sp - antes)} SP`);
    } else if(spc){
      const elegida = o && o.habCd !== undefined ? spc.enEspera.find(x => x.i === Number(o.habCd)) : spc.enEspera[0];
      if(elegida){
        const h = sc.habilidades[elegida.i];
        h.cdActual = Math.max(0, num(h.cdActual) - 1);
        spTxt = `⏳ ${elegida.nombre}: espera ${fmt(elegida.cd)} → ${fmt(h.cdActual)}`;
      } else spTxt = '⏳ no tenía nada en espera';
      partes.push(spTxt);
    }
    const ef = efectoDeHab(sc, it, presets);
    if(ef.estado){ if(C().modsAfectanHp(ef.estado.mods)) C().actualizarHpMaxPorCon(sc); partes.push(`${ef.estado.nombre}${ef.estado.permanente ? '' : ` (${fmt(ef.estado.turnos)} turnos)`}`); }
    if(ef.aviso) partes.push(ef.aviso);
    if(num(it.reparaArmRota) > 0){ const ar = Combatiente.repararArmRotaEstados(sc.estados, it.reparaArmRota); if(ar.r){ sc.estados = ar.estados; partes.push(`🔨 −${fmt(ar.r)} de Armadura rota`); } else partes.push('🔨 no tenía Armadura rota'); }   // Ungüento del herrero (2026-11-05)
    // Cura estados por grupo (P180).
    const curados = Combatiente.curaDeItem(it).length ? Combatiente.curarEstados(sc.estados, Combatiente.curaDeItem(it)) : null;
    if(curados){ if(curados.sacados.length){ sc.estados = curados.quedan; partes.push(`🩹 se le fue: ${curados.sacados.join(', ')}`); } else partes.push('🩹 no tenía nada que curar'); }
    const tiradas = [];
    const stat = it.tiradaStat;
    const ATRIB = {fue: 'Fuerza', con: 'Constitución', agl: 'Agilidad', des: 'Destreza', esp: 'Especial'};
    if(stat && (C().STAT_LOOKUP[stat] || ATRIB[stat])){ const valor = C().statValor(sc, stat) + num(it.tiradaBono); tiradas.push(tirada(`${sc.nombre} · ${it.nombre} · ${ATRIB[stat] || C().STAT_LOOKUP[stat].label || stat}`, valor, sc, stat)); }
    const formula = String(it.tiradaExtra || '').trim();
    if(formula){ const r = tirarDados(formula); if(r) tiradas.push({origen: `${sc.nombre} · ${it.nombre}`, r}); }
    partes.push(`−${fmt(pagado)} No2${pagado < costo ? ' (no le alcanzaban)' : saque && saque.sale ? ' (Saque rápido)' : ''}`);
    // El anuncio para la Mesa y la Crónica: sin la vida del creep (es privada), con el estado que le dejó y el Saque rápido.
    const publico = [ef.estado ? ef.estado.nombre : '', spTxt, curados && curados.sacados.length ? `🩹 se le fue ${curados.sacados.join(', ')}` : '', saque ? saque.txt : ''].filter(Boolean).join(' · ');
    const anuncio = {titulo: `${sc.nombre} usó ${it.nombre}`, resultado: publico, texto: `🧪 ${sc.nombre} usó ${it.nombre}${publico ? ': ' + publico : ''}`, item: it.nombre, saqueSalio: !!(saque && saque.sale)};
    return {aviso: `${sc.nombre} usó ${it.nombre}: ${partes.join(' · ')}`, anuncio, tiradas: tiradas.filter(t => t && !t.error), forzado: pagado < costo ? {costo, tenia: pagado} : null,
      trampa: it.trampaDatos ? structuredClone(it) : null};
  }

  // ✨ Automática, solo sobre el propio creep y sin tiradas: aplica los efectos del cuadro de Ejecución directo. Devuelve null si
  // no es ese caso; si no, {hechos} (para el aviso del GM) y {nota} (los textos «a mano», para la Mesa).
  function sobreSi(sc, h){
    const hab = habEjecucion(sc, h);
    if(!Combatiente.sobreSiSinTiradas(hab)) return null;
    const hechos = hab.efectos.map(ef => {
      if(!ef.spec){ sc.hp = Math.min(num(sc.hpMax) > 0 ? num(sc.hpMax) : Infinity, num(sc.hp) + num(ef.cura));
        if(num(ef.cura) > 0 && num(C().modTotal(sc, 'aliento')) > 0 && typeof PasivasSupport !== 'undefined') EstadosAplicar.aplicarACreep(sc, {...PasivasSupport.ALIENTO}, {propio: true});   // 🕊 Escudo de aliento (P486)
        return `+${fmt(num(ef.cura))} HP`; }
      const spec = typeof PasivasSupport !== 'undefined' ? PasivasSupport.conBendicion(ef.spec, C().modTotal(sc, 'bendicion')) : ef.spec;   // 🕊 Bendición duradera (P486)
      const r = EstadosAplicar.aplicarACreep(sc, spec, {propio: true});
      if(!r.ok) return `${ef.nombre}: no le hizo efecto (${r.motivo})`;
      if(C().modsAfectanHp(r.estado.mods)) C().actualizarHpMaxPorCon(sc);
      return r.que === 'renovado' ? `${r.estado.nombre} renovado` : EstadosAplicar.texto(spec);
    });
    return {hechos, nota: [hab.efectoLibre || '', hab.efectosNota || ''].filter(Boolean).join(' ')};
  }
  // Silencio (2026-10-04): avisa y deja seguir. La pregunta la hace quien llama ANTES de ejecutarHab, con el cartel del juego (no el
  // confirm() nativo): ejecutarHab corre adentro de una transacción en el mapa y no puede esperar. true = sigue (o no había nada que preguntar).
  // `h.soloVidaMenos = N` (2026-10-16, dueño: la Plaga de las ratas, «solamente lo puede ejecutar si tiene menos del 50 % de la vida»): con
  // la vida en N % o más, avisa y pregunta (no bloquea: la mesa decide). → el texto de la pregunta, o ''.
  function preguntaVida(sc, h){
    // `h.soloVidaHasta = N` (el Chillido, 2026-10-30: «cuando esté en 50 % de vida o menos»): lo mismo, con N % incluido.
    const hasta = Math.round(num(h && h.soloVidaHasta)), n = hasta || Math.round(num(h && h.soloVidaMenos)), max = num(sc.hpMax);
    if(!(n > 0) || !(max > 0)) return '';
    const pct = 100 * num(sc.hp) / max;
    if(hasta ? pct <= n : pct < n) return '';
    return `${sc.nombre} tiene ${fmt(num(sc.hp))} de ${fmt(max)} de vida (${Math.round(pct)} %): ${h.nombre || 'esta habilidad'} se usa solo con ${hasta ? `el ${n} % de la vida o menos` : `menos del ${n} % de la vida`}. ¿Usarla igual?`;
  }
  // Lo que se pregunta antes de cobrar (el Silencio y la condición de vida). → true si sigue.
  async function confirmarSilencio(sc, h){
    const vida = preguntaVida(sc, h);
    if(vida && !(await Confirmar.preguntar(vida, {titulo: h.nombre || 'Habilidad', icono: '❤', si: 'Usarla igual'}))) return false;
    const sil = Combatiente.preguntaSilencio(sc.estados, h, sc.nombre, sc.id);
    return !sil || !!(await Confirmar.preguntar(sil, {titulo: 'Silencio', icono: '🤐', si: 'Usarla igual'}));
  }
  // ⏭ ¿Usarla termina el turno del creep? (el Apuntar a la cabeza; dueño, 2026-12-22). Se mira en el estado que pone (`cierraTurno` del preset), así vale
  // también para las copias ya guardadas en las partidas. El mapa pregunta antes de cobrar y pasa el turno (vtt-hexgrid/js/12).
  const cierraTurno = (h, presets) => !!(h && h.efectoNombre && (presets || []).some(p => p && p.nombre === h.efectoNombre && p.cierraTurno));
  // Lo que cambia al ejecutar una 💰 o ✨ (no manual ni Flash): {error} o el plan para terminarHab.
  // `silencioOk`: ya se preguntó con confirmarSilencio y dijo que sí; sin eso, en Silencio no la usa.
  // 🩸 Maldito en un creep (2026-10-18, dueño, hasta que los creeps gasten SP): cada habilidad que usa le saca tanta vida como su cooldown.
  function malditoCreep(sc, h){
    const mal = (sc.estados || []).some(e => e && e.activo !== false && (e.sangraSp || e.nombre === 'Maldito'));
    const cd = C().modoSP(sc) ? C().costoSpHab(sc, h) : Math.max(0, Math.round(num(h && h.cd)));   // (en modo SP, su SP)
    if(!mal || !cd) return 0;
    sc.hp = Math.max(0, num(sc.hp) - cd);
    return cd;
  }
  /* ✨ La variante a elegir al usar una habilidad (`h.variantes`: el elemento del Misil elemental, 2026-10-25; el del Arma elemental, 2026-10-31):
     pregunta cuál antes de cobrar. → Promise<variante | null> (null = canceló). `conVariante(h, v)`: la habilidad con la Ejecución de esa variante,
     para lo que sigue (terminarHab). Lo usan el mapa (vtt-hexgrid/js/12) y GM Tools (gm-toolset/js/06): antes GM Tools no preguntaba. */
  async function elegirVariante(sc, h){
    if(!Array.isArray(h && h.variantes) || !h.variantes.length) return null;
    // 🎰 Al azar o eligiendo (el Arma elemental, 2026-11-01): elegir cuesta `azarElegir` de más (`v._extra`, para ejecutarHab: o.extra).
    if(h.azarElegir){
      const sp = C().modoSP(sc), ae = h.azarElegir, base = sp ? C().costoSpHab(sc, h) : Math.round(num(h.cd));
      const r = await Combatiente.elegirVarianteAzar({quien: sc.nombre, nombre: h.nombre || 'la habilidad', variantes: h.variantes,
        costoAzar: sp ? `${fmt(base)} SP` : `cooldown ${fmt(base)}`, costoElegir: sp ? `${fmt(base + num(ae.sp))} SP` : `cooldown ${fmt(base + num(ae.cd))}`});
      if(!r) return null;
      return {...r.variante, _modo: r.elegido ? 'elegir' : 'azar', ...(r.elegido ? {_extra: {sp: num(ae.sp), cd: num(ae.cd)}} : {})};
    }
    const clave = await Confirmar.elegir(`${sc.nombre}: ¿de qué elemento es ${h.nombre || 'la habilidad'}?`, {titulo: h.nombre || 'Elegí el elemento', icono: '✨', no: 'Cancelar',
      opciones: h.variantes.map(v => ({valor: v.clave, texto: `${v.icono || ''} ${v.nombre}`.trim(), detalle: v.que || ''}))});
    return clave ? h.variantes.find(v => v.clave === clave) || null : null;
  }
  const conVariante = (h, v) => v && h ? {...h, nombre: `${h.nombre}: ${v.nombre}`, duelo: Combatiente.conArmaDado(JSON.parse(JSON.stringify(v.duelo)), h.armaDado)} : h;   // 🎲 su dado (2026-12-05)
  const varianteTxt = (sc, h, v) => `${v.icono || '✨'} ${sc.nombre}: ${h.nombre}, de ${v.nombre}${v._modo === 'azar' ? ' (🎰 al azar)' : v._modo === 'elegir' ? ' (✋ elegido)' : ''} (${v.que})`;
  // 💧 Modo SP (2026-10-20): si no le alcanza el SP, pregunta y deja seguir (queda en 0). → Promise<bool>.
  // 💧 Pagan con SP: todo en modo SP y, en modo cooldown, las varitas (dueño, 2026-12-11: «que las varitas que cuestan SP no tengan cooldown, que se
  // paguen con SP»; `deItem` = la habilidad de un arma especial, habDeEspecialCreep).
  const pagaConSp = (sc, h) => C().modoSP(sc) || !!(h && h.deItem);
  // ⚡ `flashAjeno` (dueño, 2026-12-11): un Flash en turno ajeno también paga su SP con cooldown (y con SP, el doble).
  async function confirmarSP(sc, h, flashAjeno){
    if(!pagaConSp(sc, h) && !flashAjeno) return true;
    if(sc && sc._controlMental) return true;   // 🧠 controlado (vtt-hexgrid/js/164): los SP los paga quien lo controla, no el creep
    const cuesta = C().costoSpHab(sc, h) * (flashAjeno && pagaConSp(sc, h) ? 2 : 1), tiene = C().spActual(sc);
    if(tiene >= cuesta) return true;
    const t = `${sc.nombre} tiene ${fmt(tiene)} de SP y ${h.nombre || 'la habilidad'} cuesta ${fmt(cuesta)}. ¿Usarla igual? (queda en 0)`;
    return typeof Confirmar !== 'undefined' ? Confirmar.preguntar(t, {titulo: 'No le alcanza el SP', icono: '💧', si: 'Usarla igual', no: 'No'}) : confirm(t);
  }
  // `o.doble` (2026-10-24): una habilidad Flash usada en turno ajeno cuesta más — el SP el doble; el cooldown, un 50 % más (mínimo +1; 2026-11-03) (P136; lo decide el mapa, que sabe de quién es el turno).
  function ejecutarHab(sc, h, presets, silencioOk, o = {}){
    const sil = Combatiente.preguntaSilencio(sc.estados, h, sc.nombre, sc.id);   // Silencio (2026-10-04): avisa y deja seguir (también el Tótem de silencio)
    if(sil && !silencioOk) return {error: `${sc.nombre}: en Silencio, no usó ${h.nombre || 'la habilidad'}`};
    const modo = C().modoHab(h);
    const bloqueo = C().bloqueoHab(sc, h);
    if(bloqueo) return {error: `${sc.nombre}: ${h.nombre || 'Habilidad'} no se puede usar — ${bloqueo}`};
    // Se cobra lo que la habilidad tenga cargado (P133): No2, cooldown y vida; y la cura del sistema anterior, si la trae.
    const costo = Combatiente.esFlash(h) ? 0 : C().costoNitrosHab(sc, h), costoHp = num(h.hpCosto);   // ⚡ un Flash nunca cuesta No2 (P136; dueño, 2026-12-11)
    sc.nitros = num(sc.nitros) - costo;
    Combatiente.aplicarTormenta(sc, sc.estados, costo, {motivo: `usar ${h.nombre || 'una habilidad'}`});
    // 💧 En modo SP (2026-10-20): paga su SP y no queda en cooldown. Sin SP suficiente, la pantalla ya preguntó (confirmarSP): queda en 0.
    let costoSp = 0;
    const veces = o.doble ? 2 : 1, ex = o.extra || {};   // `o.extra` (2026-10-24, el largo del Muro de fuego): {sp, no2, cd} de más
    if(num(ex.no2) > 0) sc.nitros = num(sc.nitros) - num(ex.no2);
    if(pagaConSp(sc, h)){ costoSp = C().costoSpHab(sc, h) * veces + Math.max(0, num(ex.sp)); sc.sp = Math.max(0, C().spActual(sc) - costoSp); }
    else{
      h.cdActual = (o.doble ? Combatiente.cdFlash(num(h.cd), false) : num(h.cd)) + Math.max(0, num(ex.cd));   // ⏳ en turno ajeno, un 50 % más (mínimo +1; 2026-11-03)
      // ⚡ Y paga su SP (dueño, 2026-12-11: «el aumento del cooldown es el mismo, pero además se paga el SP… cuando la jugás con flash, se paga el costo en SP»).
      if(o.doble){ costoSp = C().costoSpHab(sc, h); sc.sp = Math.max(0, C().spActual(sc) - costoSp); }
    }
    const malditoDano = malditoCreep(sc, h);   // 🩸 Maldito: su cooldown en vida (2026-10-18)
    if(C().habAtaque(h)) sc.ataquesTurno = num(sc.ataquesTurno) + 1;  // cuenta como su ataque
    if(costoHp > 0) sc.hp = Math.max(0, num(sc.hp) - costoHp);   // 🩸 no baja de 0 (P292)
    const curaMas = Math.max(0, num(C().modTotal(sc, 'curamas')));   // 💚 Manos de curandero (2026-11-06): +5 a cada cura que da, también sobre sí mismo
    if(num(h.curaHp) > 0) sc.hp = Math.min(num(sc.hpMax) > 0 ? num(sc.hpMax) : Infinity, num(sc.hp) + num(h.curaHp) + curaMas);   // cura sobre sí mismo
    // 💨 El Segundo aliento (2026-10-27, dueño: «que quite cualquier debuff»): se cura N + su Constitución, le saca el debuff que se eligió antes de cobrar
    // (`o.quitar`, el nombre; lo pregunta el mapa) y queda usada para este combate (`unaVez`). `curaSinCon` (2026-12-09, la Fotosíntesis voraz del Musgo
    // carnívoro: «que se cure 10»): cura N fijo, sin sumar la Constitución.
    let curaCon = 0, quitado = '';
    if(num(h.curaMasCon) > 0){ const antes = num(sc.hp); sc.hp = Math.min(num(sc.hpMax) > 0 ? num(sc.hpMax) : Infinity, antes + num(h.curaMasCon) + (h.curaSinCon ? 0 : Math.max(0, num(C().statValor(sc, 'con')))) + curaMas); curaCon = sc.hp - antes; }
    if(h.quitaDebuff && o.quitar){ const i = (sc.estados || []).findIndex(e => e && e.nombre === o.quitar && e.polaridad === 'debuff'); if(i >= 0){ quitado = sc.estados[i].nombre; sc.estados.splice(i, 1); } }
    if(h.unaVez) h.unaVezUsada = true;
    const ef = efectoDeHab(sc, h, presets);
    const efecto = ef.estado;
    if(efecto && C().modsAfectanHp(efecto.mods)) C().actualizarHpMaxPorCon(sc);
    // Lo que todavía no anda para creeps o una ✨ sin la Ejecución armada: avisa y va como 💰.
    const falta = modo === 'auto' && !h.trampaColocar && !h.refuerzos && !h.estandarte && !h.meteoro && !h.dash && !h.blink && !h.bombaHumo && !h.cebo && !h.provocarAliado && !h.transfusion && !h.cambioGuardia && !h.revienta ? Combatiente.ejecucionNoDisponible(h.duelo, 'creep') : '';   // 📣 refuerzos y 🚩 el estandarte: no llevan Ejecución
    const auto = modo === 'auto' && !falta;
    const esZona = auto && h.duelo && typeof h.duelo === 'object' && h.duelo.objetivo === 'zona';
    // ✨ Solo sobre el creep y sin nada que tirar: se aplica directo, sin abrir el cuadro.
    const directo = auto && !h.trampaColocar && !h.refuerzos && !h.estandarte && !h.meteoro && !h.dash && !h.blink && !h.bombaHumo && !h.cebo && !h.provocarAliado && !h.transfusion && !h.cambioGuardia && !h.revienta ? sobreSi(sc, h) : null;
    return {costo: costo + Math.max(0, num(ex.no2)), costoSp, costoHp, efecto, aviso: [ef.aviso || '', malditoDano ? `🩸 Maldito: usar ${h.nombre || 'la habilidad'} le saca ${fmt(malditoDano)} de vida` : ''].filter(Boolean).join(' · '), falta, auto, esZona, directo, nitros: sc.nitros, malditoDano,
      ...(num(h.curaMasCon) > 0 ? {curaCon, hpAhora: sc.hp} : {}), ...(quitado ? {quitado} : {})};
  }
  /* Lo que pasa después de cobrar. ui = {mesaHabilidad(sc, h, extra), mesaConTexto(texto), publicar(sc, t), toast(t),
       habDuelo(sc, h) (la Ejecución para el duelo, o null si no hay duelo), lanzarAtaque(sc, h), lanzarDuelo(sc, h, hab),
       colocarTrampa(sc, h, auto), colocarZona(sc, h) → bool, elegirObjetivo(sc, h) (el estado sobre el objetivo), excavar(sc, h) (🕳, solo el mapa),
       refuerzos(sc, h) (📣 llamar refuerzos: `h.refuerzos = {cant}`; el GM elige en el mapa dónde aparece cada copia, solo el mapa),
       estandarte(sc, h) (🚩 el Estandarte de guerra: `h.estandarte`; el GM elige en el mapa dónde lo clava, solo el mapa),
       meteoro(sc, h) (☄ el Meteoro: `h.meteoro`; el GM marca la sombra en el mapa, solo el mapa),
       revienta(sc, h) (💥 Revienta: `h.revienta`, la configuración de comun/explota-morir.js; estalla en su casilla, solo el mapa)} */
  function terminarHab(sc, h, p, ui){
    const {costo, costoHp, efecto, falta, auto, esZona, directo} = p;
    if(h.excavar && !h.emerger && ui.excavar) ui.excavar(sc, h);   // 🕳 Bajo tierra (2026-10-13): el mapa mete el token bajo tierra (vtt-hexgrid/js/46); con `emerger` (la Excavar única, 2026-10-27) meterse lo resuelve el mapa antes de cobrar
    if(directo){ ui.mesaHabilidad(sc, h, directo.nota); ui.toast(`${h.nombre || 'Habilidad'} ejecutada sobre ${sc.nombre}${directo.hechos.length ? ' → ' + directo.hechos.join(' · ') : ''}${costoHp > 0 ? ` · −${fmt(costoHp)} HP` : ''}`); return; }
    // Una trampa se coloca en secreto: la habilidad no se anuncia en la Mesa (los jugadores no deben enterarse).
    const hDuelo = (!auto || h.trampaColocar || esZona || h.refuerzos || h.estandarte || h.meteoro || h.dash || h.blink || h.bombaHumo || h.cebo || h.provocarAliado || h.transfusion || h.cambioGuardia || h.revienta) ? null : ui.habDuelo(sc, h);   // habilidad dirigida: la contienda va en el cuadro del duelo
    const esArma = auto && !h.trampaColocar && !h.dash && Combatiente.tipoEjecucion(h.duelo) === 'arma';   // ataque con arreglos: al duelo como un ataque
    if(esArma) ui.lanzarAtaque(sc, h);
    else if(h.trampaColocar) ui.colocarTrampa(sc, h, auto);
    else if(h.caos){ ui.mesaHabilidad(sc, h); if(ui.caos) ui.caos(sc, h); else ui.toast(`${h.nombre}: el objetivo se elige en el mapa (⚔ Acciones)`); }   // 🎲 la Varita del caos (2026-10-18)
    else if(auto && h.refuerzos){ ui.mesaHabilidad(sc, h); if(ui.refuerzos) ui.refuerzos(sc, h); else ui.toast(`${h.nombre}: los refuerzos se eligen desde el mapa (⚔ Acciones)`); }
    else if(auto && h.transfusion){ ui.mesaHabilidad(sc, h); if(ui.transfusion) ui.transfusion(sc, h); else ui.toast(`${h.nombre}: quién da y quién recibe se eligen desde el mapa (⚔ Acciones)`); }   // 🩸 (2026-11-03, vtt-hexgrid/js/45)
    else if(auto && h.cambioGuardia){ ui.mesaHabilidad(sc, h); if(ui.cambioGuardia) ui.cambioGuardia(sc, h); else ui.toast(`${h.nombre}: los dos se eligen desde el mapa (⚔ Acciones)`); }   // 🔄 (2026-11-07, vtt-hexgrid/js/102)
    else if(auto && h.provocarAliado){ ui.mesaHabilidad(sc, h); if(ui.provocarAliado) ui.provocarAliado(sc, h); else ui.toast(`${h.nombre}: el aliado se elige desde el mapa (⚔ Acciones)`); }   // 😤 Tirar la bronca (2026-10-26, vtt-hexgrid/js/77)
    else if(auto && h.blink){ ui.mesaHabilidad(sc, h); if(ui.blink) ui.blink(sc, h); else ui.toast(`${h.nombre}: el salto se hace desde el mapa (⚔ Acciones)`); }
    else if(auto && h.bombaHumo){ ui.mesaHabilidad(sc, h); if(ui.bombaHumo) ui.bombaHumo(sc, h); else ui.toast(`${h.nombre}: el humo se hace desde el mapa (⚔ Acciones)`); }   // 💨 la Bomba de humo (vtt-hexgrid/js/57)   // ✨ el Parpadeo (2026-10-26, vtt-hexgrid/js/13 blinkDeHabilidad)
    else if(auto && h.cebo){ if(ui.cebo) ui.cebo(sc, h); else ui.toast(`${h.nombre}: el cebo se pone desde el mapa (⚔ Acciones)`); }   // 💎 el Cebo (2026-10-27, vtt-hexgrid/js/80): sin anunciarlo en la Mesa (lo delataría); el mapa deja «Algo brilla…»
    else if(auto && h.dash){ ui.mesaHabilidad(sc, h); if(ui.dash) ui.dash(sc, h); else ui.toast(`${h.nombre}: el Dash se hace desde el mapa (⚔ Acciones)`); }   // 💨 (2026-10-26, vtt-hexgrid/js/76)
    else if(auto && h.revienta){ ui.mesaHabilidad(sc, h); if(ui.revienta) ui.revienta(sc, h); else ui.toast(`${h.nombre}: revienta desde el mapa (⚔ Acciones)`); }   // 💥 (2026-12-21, P484, vtt-hexgrid/js/175)
    else if(auto && h.meteoro){ ui.mesaHabilidad(sc, h); if(ui.meteoro) ui.meteoro(sc, h); else ui.toast(`${h.nombre}: la sombra se marca desde el mapa (⚔ Acciones)`); }   // ☄ (2026-10-24, vtt-hexgrid/js/74)
    else if(auto && h.estandarte){ ui.mesaHabilidad(sc, h); if(ui.estandarte) ui.estandarte(sc, h); else ui.toast(`${h.nombre}: el estandarte se clava desde el mapa (⚔ Acciones)`); }   // 🚩 (2026-10-24, vtt-hexgrid/js/73)
    else if(esZona){ ui.mesaHabilidad(sc, h); if(!ui.colocarZona(sc, h)) ui.toast(`${h.nombre}: para colocar la zona hace falta ejecutarla desde el mapa (⚔ Acciones)`); }
    // Con tirada, la descripción viaja con ella (una sola línea en la Mesa).
    else if(habTira(h) && !hDuelo) ui.mesaConTexto(C().habTextoMesa(h));
    else if(hDuelo && roboEnSigilo(sc, h)){ /* 🫳 un robo en sigilo no se anuncia (2026-10-14, dueño; vtt-hexgrid/js/47) */ }
    else ui.mesaHabilidad(sc, h);
    if(esArma){ /* ya fue al duelo */ }
    else if(hDuelo && !h.caos) ui.lanzarDuelo(sc, h, hDuelo);
    else if(habTira(h) && !h.trampaColocar && !esZona && !h.refuerzos && !h.estandarte && !h.meteoro && !h.dash && !h.blink && !h.bombaHumo && !h.cebo && !h.provocarAliado && !h.revienta) ui.publicar(sc, tiradaPrimeraHab(sc, h));
    if(h.estadoObjetivo) ui.elegirObjetivo(sc, h);   // a quién le pegó: se le aplica el estado solo
    const partes = [`ejecutada`, costo ? `−${fmt(costo)} No2 (quedan ${fmt(p.nitros)})` : 'sin costo de No2'];
    if(costoHp > 0) partes.push(`−${fmt(costoHp)} HP`);
    if(num(h.curaHp) > 0) partes.push(`+${fmt(num(h.curaHp))} HP`);
    if(falta) partes.push(`⚠ ${falta}: se ejecutó como semiautomática`);
    if(p.costoSp && sc._controlMental) partes.push(`−${fmt(p.costoSp)} SP (los pagás vos)`);   // 🧠 controlado (vtt-hexgrid/js/164)
    else if(p.costoSp) partes.push(`−${fmt(p.costoSp)} SP (quedan ${fmt(C().spActual(sc))})`);   // 💧 modo SP
    else if(h.cd > 0) partes.push(`cooldown ${fmt(Math.max(num(h.cd), num(h.cdActual)))} turno(s)`);   // (el de más de elegir el elemento, 2026-11-01)
    if(efecto) partes.push(efecto.permanente || !num(efecto.turnos) ? `${efecto.nombre} (sin límite)` : `${efecto.nombre} (${fmt(efecto.turnos)}t)`);   // (2026-10-24: Carga arcana decía «0t»)
    ui.toast(`${h.nombre||'Habilidad'} ${partes.join(' · ')}`);
  }
  /* 📣 ¿El anuncio de esta habilidad espera a que el creep quede delatado? (P264, dueño, 2026-11-29: «hacé lo que sugerís»: el anuncio sale después de
     delatarlo, así lo nombra igual en todas las pantallas). Solo lo que delata (vtt-hexgrid/js/82): una zona que deja en el piso, un ataque con su arma o
     una habilidad dirigida con su duelo. Lo que no delata (una trampa, el Cebo, la Bomba de humo, moverse, sobre sí mismo…) se anuncia como siempre.
     h = la habilidad; p = lo que devolvió ejecutarHab; hayDuelo = si tiene duelo dirigido (habEjecucion: lo sabe quien llama). */
  function anuncioTrasDelatar(h, p, hayDuelo){
    if(!h || !p || !p.auto || p.directo) return false;
    if(h.trampaColocar || h.cebo || h.bombaHumo || h.dash || h.blink || h.refuerzos || h.estandarte || h.meteoro || h.transfusion || h.cambioGuardia || h.revienta
      || h.provocarAliado || h.caos || h.excavar || h.emerger) return false;
    if(p.esZona) return true;
    if(typeof Combatiente !== 'undefined' && Combatiente.tipoEjecucion && Combatiente.tipoEjecucion(h.duelo) === 'arma') return true;
    return !!hayDuelo;
  }
  // 🫳 ¿Es un robo (efecto «Robo» en su Ejecución) y el creep está en sigilo? Entonces es secreto: ni la Mesa ni el duelo a la vista.
  function roboEnSigilo(sc, h){
    const ef = (h && h.duelo && h.duelo.efectos) || [];
    return ef.some(e => e && /^robo$/i.test(String(e.nombre || '').trim()))
      && (sc.estados || []).some(e => e && e.activo !== false && /^sigilo$/i.test(String(e.nombre || '').trim()));
  }
  // La primera tirada (Ejecutar): el stat vinculado o, si no tiene, la fórmula. null si no tira nada.
  function tiradaPrimeraHab(sc, h){
    const prefijo = `${sc ? sc.nombre + " · " : ""}${h.nombre || "Habilidad"}`;
    if(sc && h.tiradaStat && C().STAT_LOOKUP[h.tiradaStat]) return tirada(`${prefijo} · ${C().STAT_LOOKUP[h.tiradaStat].label}`, C().statValor(sc, h.tiradaStat), sc, h.tiradaStat);
    if(String(h.tiradaExtra || "").trim()){
      const r = tirarDados(h.tiradaExtra);
      if(r) return {origen: prefijo, r};
    }
    return null;
  }
  // La segunda tirada (🎲 <fórmula>, el daño o el efecto).
  function tiradaSegundaHab(sc, h){
    const r = tirarDados(String(h.tiradaExtra || "").trim());
    return r ? {origen: `${sc ? sc.nombre + " · " : ""}${h.nombre || "Habilidad"} · Efecto`, r} : {error: 'La fórmula de la habilidad no es válida'};
  }
  // Zona persistente: si hay tirada («tira» del ✨), se tira UNA vez (con los stats del creep) y viaja el total. {tirada, zona} o null.
  function zonaDeHab(sc, h){
    const c = h && h.duelo;
    if(!c || typeof c !== 'object' || c.objetivo !== 'zona') return null;
    // La tirada es de la zona, no de la habilidad (2026-10-02, P143): se manda el valor del stat y el mapa lo tira en cada exposición.
    const stat = c.tira || '';
    const v = stat ? CreepDuelo.habStat(sc, stat) : NaN;
    // El mensaje lo arma la regla común (comun/combatiente.js, zonaDeHab), el mismo que manda un personaje.
    return {tirada: null, zona: Combatiente.zonaDeHab(h, c, {fichaId: sc.id, tipo: 'creep', tiraValor: Number.isFinite(v) ? v : undefined})};
  }
  // Cooldown a mano (− / + / ↺).
  // 💧 Apurar con SP (dueño, 2026-12-10, P456: «que pueda pagar el costo en SP de la habilidad para bajarle en 1 el valor del CD… que los creeps no
  // regeneren SP»): un creep con turnos de espera paga el SP de la habilidad (el «N SP» de su costo, `costoSpHab`) y le baja 1 turno de espera. Su SP es
  // el de siempre (Especial × 3 + equipo) y con cooldowns no se recarga por turno (solo al descansar, Pasar de día): así el Especial cuenta.
  // ▶ Una vez por turno, al empezarlo (dueño, 2026-12-10: «que eso se pueda hacer una vez por turno, un solo punto, en el momento del inicio del turno,
  // en el mismo menú donde se muestra la regeneración»): lo ofrece el cartel «▶ Empieza el turno de…» del GM (vtt-hexgrid/js/04, creepApurarOfrecer).
  // La marca `apuroClave` = la clave del inicio de turno en que se usó; sin inicio de turno (fuera del orden) no se puede.
  // ✏ Ajuste (dueño, 2026-12-11: «que no sea solamente una habilidad por turno, sino a cualquier cantidad de habilidades, pero solamente una vez por
  // turno. A la misma habilidad no se le puede acelerar 3 puntos»): la marca va en cada habilidad (`h.apuroClave`): todas las que quiera, −1 cada una.
  // Y el SP se recarga por turno también en modo cooldown (mantenimiento).
  function apurables(sc){
    if(!sc || C().modoSP(sc) || !sc.inicioTurnoClave) return [];
    const sp = C().spActual(sc);
    return (sc.habilidades || []).filter(h => h && num(h.cdActual) > 0 && h.apuroClave !== sc.inicioTurnoClave).map(h => { const costo = costoApurar(sc, h);
      return {id: h.id, nombre: h.nombre, cd: num(h.cdActual), costo, alcanza: sp >= costo, detalle: String(h.detalle || h.descripcion || '').trim().slice(0, 600)}; }).filter(x => x.costo > 0);
  }
  // 💧 Apurar cuesta un SP fijo según el rol de la habilidad y su cooldown, nunca más que su SP máximo (dueño, 2026-12-17, P479; `CreepCalculo.costoApurar`).
  // Antes: el SP de la habilidad (2026-12-11) y el doble de ese SP (2026-12-10).
  const costoApurar = (sc, h) => num(C().costoApurar(sc, h));
  function apurarConSp(sc, h){
    if(C().modoSP(sc)) return {error: `${sc.nombre}: juega con SP, no tiene espera que apurar`};
    const cd = num(h.cdActual), costo = costoApurar(sc, h), sp = C().spActual(sc);
    if(cd <= 0) return {error: `${h.nombre}: no está en espera`};
    if(!sc.inicioTurnoClave) return {error: `${sc.nombre}: se apura solo al empezar su turno`};
    if(h.apuroClave === sc.inicioTurnoClave) return {error: `${sc.nombre}: ya apuró ${h.nombre} este turno (una vez por habilidad)`};
    if(sp < costo) return {error: `${sc.nombre}: no le alcanza el SP para apurar ${h.nombre} (cuesta ${fmt(costo)}, tiene ${fmt(sp)})`};
    sc.sp = sp - costo;
    h.apuroClave = sc.inicioTurnoClave;
    h.cdActual = cd - 1;
    return {aviso: `💧 ${sc.nombre} paga ${fmt(costo)} SP: ${h.nombre} espera ${fmt(cd)} → ${fmt(h.cdActual)} (le quedan ${fmt(sc.sp)} SP)`, apuro: true};
  }
  function cdMod(sc, habId, accion){
    const h = (sc.habilidades || []).find(x => x.id === habId);
    if(!h) return {error: 'No encontré esa habilidad'};
    if(accion === 'sp') return apurarConSp(sc, h);
    h.cdActual = accion === 'reset' ? 0 : Math.max(0, Math.min(99, num(h.cdActual) + num(accion)));
    return {aviso: ''};
  }

  /* ---------- ⟳ Mantenimiento (2026-10-02, hoja de ruta A2b: lo hace también el mapa, sin cargar GM Tools) ----------
     mantenimiento(sc): el pase de turno de UN creep — copia textual de lo que hacía mantenimiento() de GM Tools (js/07) por cada
     creep: ataques del turno a 0, cooldowns −1, los estados (Combatiente.pasarTurnoEstados), la vida con tope, el HP máximo si
     venció algo que lo tocaba, y No2 a full DESPUÉS de los estados (un Stun que venció ya no los topea). → {rep (para el 📜
     Historial del GM; no va a la Mesa: el HP de un creep es secreto), enCooldown, hpAplicado, vencidos}.
     reclamarMantenimiento(db, ref, objetivo, marca): la transacción sobre gm/mantenimiento = {aplicado}: cuántos turnos aplicarles a
     los creeps (0 si ya los aplicó otra pantalla; si nunca se registró, arranca desde el actual), máximo 10. */
  const MANT_MAX_SEGUIDOS = 10;
  /* ---------- ✨ Armas especiales de un creep (2026-10-05: las reglas de combate son las mismas para todos) ----------
     La misma habilidad que arma la ficha con una varita equipada (su Ejecución ✨, su daño + Ef.Esp, su trampa), mandada por el camino de las
     habilidades del creep (ejecutarHab / terminarHab). Los No2 igual que un personaje: 1 el primer uso del turno + 1 por cada uso más. Los creeps no
     tienen SP: el SP de la varita se paga con ESPERA (dueño: «adaptar, medio a ojo, SP en CD»; provisorio hasta pasar los creeps a SP, ver la hoja de
     ruta): ESPERA_POR_SP. Los orbes de la otra mano también valen (resguardo: Vida extra; salvaje: 1d6). */
  const ESPERA_POR_SP = sp => sp <= 0 ? 0 : sp <= 2 ? 1 : 2;   // SP 1–2 → 1 turno de espera; SP 3 o más → 2
  const especialesCreep = sc => Combatiente.especialesConModos(Combatiente.equipoPuesto(sc).filter(it => it && it.especial));   // (lo guardado no: paso 4)   // (los modos de una varita, 2026-10-08)
  const claveEspCreep = it => it._modoDe || it.id;
  function costoEspecialCreep(sc, it){
    const k = claveEspCreep(it), e = (it && it.especial) || {}, usos = num((sc.usosEspecial || {})[k]);
    const ahorro = usos ? 0 : Math.max(0, Math.round(num(C().modTotal(sc, 'ahorroespsp'))));   // primer conjuro: el SP de menos baja la espera
    // Las cargas (2026-10-08): mientras le queden, no hay espera (el SP de un creep).
    const cargas = Math.max(0, Math.round(num(e.cargas))), conCarga = cargas > 0 && num((sc.cargasEsp || {})[k]) < cargas;
    const sp = conCarga || num(e.spVidaPct) > 0 ? 0 : Math.max(0, num(e.sp) - ahorro);   // 💧 su SP de verdad (modo SP)
    return {sp, no2: Combatiente.conExtenuado(sc.estados, Math.max(0, num(e.no2 ?? 1)) + usos * Math.max(0, num(e.sube ?? 1))), espera: 0, usos, enEspera: 0,
      ...(cargas ? {cargas, cargaUsadas: num((sc.cargasEsp || {})[k])} : {})};
  }
  // 🔮 Los talismanes de su equipo que le suman algo a cada varita (la Cabeza reducida, el Muñeco vudú).
  const conTalismanesVarita = (duelo, items) => {
    const extra = Combatiente.efectosVarita(items);
    if(extra.length && duelo && duelo.objetivo !== 'zona') duelo.efectos = [...(Array.isArray(duelo.efectos) ? duelo.efectos : []), ...extra];
    return duelo;
  };
  function habDeEspecialCreep(sc, it){
    const e = it.especial || {}, dano = String(e.dano || '').trim();
    const suma = Combatiente.sumaEspecialDe(C().statValor(sc, 'dmgesp'), e.sumaEspecial);   // para arriba (2026-10-17)
    return {id: 'esp:' + it.id, deItem: it.id, nombre: e.nombre || it.nombre, detalle: it.detalle || '', modo: 'auto', duelo: e.duelo ? structuredClone(e.duelo) : null,
      tiradaStat: (e.duelo && e.duelo.tira) || 'pdgmg', tiradaExtra: dano ? dano + (suma > 0 ? '+' + suma : '') : '',
      ...(e.trampaColocar ? {trampaColocar: structuredClone(e.trampaColocar)} : {}), ...(e.caos ? {caos: structuredClone(e.caos)} : {}),   // la Varita del caos (2026-10-18)
      nitrosCosto: costoEspecialCreep(sc, it).no2, spCosto: costoEspecialCreep(sc, it).sp, cd: 0};
  }
  // Cobra y arma el plan (lo mismo que ejecutarHab, con la espera y los orbes). {error} o el plan, con `hab` (la habilidad de la varita).
  function usarEspecialCreep(sc, itemId, presets, silencioOk){
    const it = especialesCreep(sc).find(x => x.id === itemId);
    if(!it) return {error: `${sc.nombre}: esa arma especial ya no está en su equipo`};
    const c = costoEspecialCreep(sc, it);
    const h = habDeEspecialCreep(sc, it);
    const p = ejecutarHab(sc, h, presets, silencioOk);
    if(p.error) return p;
    const kEsp = claveEspCreep(it);
    if(sc.esperaEspecial && sc.esperaEspecial[kEsp]) delete sc.esperaEspecial[kEsp];   // (2026-12-11: las varitas ya no dejan espera; la de antes se borra)   // (en modo SP, pagó su SP: sin espera)   // en el creep: la varita queda igual (si la saquean, vuelve a costar SP)
    sc.usosEspecial = {...(sc.usosEspecial || {}), [kEsp]: c.usos + 1};
    if(c.cargas && c.cargaUsadas < c.cargas) sc.cargasEsp = {...(sc.cargasEsp || {}), [kEsp]: c.cargaUsadas + 1};   // una carga menos
    // El báculo de sangre (2026-10-08): el % de su vida máxima en vez de SP (y sin espera).
    const vida = num(it.especial.spVidaPct) > 0 ? Math.max(1, Math.ceil(num(sc.hpMax) * num(it.especial.spVidaPct) / 100)) : 0;
    if(vida) sc.hp = Math.max(0, num(sc.hp) - vida);
    const propio = it.especial.estadoPropio;   // lo que se pone quien la usa (la luz)
    if(propio && propio.nombre) EstadosAplicar.aplicarACreep(sc, structuredClone(propio), {propio: true});
    const avisos = [];
    Combatiente.equipoPuesto(sc).filter(o => o && o.orbe).forEach(o => {
      // El Orbe salvaje, el del custodio y el de resguardo (2026-10-18): ya no al usar la varita — el mapa (vtt-hexgrid/js/53), con el daño
      // especial y el PdG.Esp ganado.
    });
    if(vida) avisos.push(`🩸 cuesta vida: −${fmt(vida)} HP (el ${fmt(num(it.especial.spVidaPct))} % de su vida máxima)`);
    p.hab = h; p.avisosOrbe = avisos; p.espera = c.espera;
    // ✋ La parte a mano: el texto y, si hay, su tirada ya hecha (la publica cada pantalla con acPublicar / su Mesa).
    const am = Combatiente.aManoEspecial(it.especial);
    if(am){
      const r = am.tirada && typeof tirarDados === 'function' ? tirarDados(am.tirada) : null;
      p.aMano = {texto: am.texto, tirada: r ? {origen: `${it.nombre} · ${am.etiqueta}`, r} : null};
    }
    return p;
  }
  // La habilidad de la varita para lo que sigue (terminarHab), con el «doble» del orbe salvaje si salió.
  function habEspecialParaTerminar(sc, itemId, doble){
    const it = especialesCreep(sc).find(x => x.id === itemId);
    if(!it) return null;
    const h = habDeEspecialCreep(sc, it);
    if(doble) h.tiradaExtra = String(h.tiradaExtra || '').replace(/(\d+)d(\d+)/g, (m, n, k) => `${2 * num(n)}d${k}`);
    return h;
  }
  // Lo de un creep al empezar su vuelta: ataques, armas especiales y su espera, Saque rápido, cooldowns, lo que se dispara y No2 al máximo.
  // `mant` = el ⟳ Mantenimiento de la ronda: solo dispara (el fin cuenta), como antes. Sin él, el turno propio (P177: cuenta y dispara).
  // 💀 Derrotado (la vida en 0, P257, dueño, 2026-11-21: «un caído queda como estaba al caer… no hay recarga ni regeneración de nada»): no recarga No2 ni
  // SP, no bajan cooldowns ni estados, no regenera. Solo la Llama de Fénix (que lo revive al empezar su turno) sigue andando.
  const caidoSinFenix = sc => Combatiente.estaCaido(sc.hp, sc.hpMax) && !Combatiente.fenixActivo(sc.estados);
  // 🪱 La cura del inicio del turno que se lleva la Sanguijuela (N25, 2026-12-24): se manda diciendo de dónde venía; en el reporte, un renglón solo.
  function roboAlEmpezar(robo, nombre, rep){
    const f = Combatiente.curaRobadaFuentes(rep), E = typeof EstadosAplicar !== 'undefined' ? EstadosAplicar : null;
    const perdido = E && E.lanzadorPerdido ? E.lanzadorPerdido(robo.estado) : null;
    if(E && E.curaRobadaEnviar) E.curaRobadaEnviar(robo, nombre, f.length ? `su ${f.join(' y su ')}` : '', {inicioTurno: true});
    return perdido ? Combatiente.curaPerdidaTxt(robo, perdido) : Combatiente.curaRobadaInicioTxt(robo, f);
  }
  function inicioCreep(sc, mant){
    if(caidoSinFenix(sc)) return {rep: [], enCooldown: 0, hpAplicado: 0, caido: true};
    sc.descargada = num(sc.ataquesTurno) > 0;   // llega cargada (2026-10-10): si disparó este turno, el próximo no es gratis
    sc.ataquesTurno = 0;
    sc.ataquesArma = {}; delete sc.armaActiva;   // ⚔⚔ dos armas: cada una vuelve a su primer ataque, y en la mano, la primera (2026-11-03)
    sc.usosEspecial = {};   // el No2 de las armas especiales vuelve a 1 (y los orbes, a su uso por turno); también la marca del primer golpe
    Object.keys(sc.esperaEspecial || {}).forEach(k => { sc.esperaEspecial[k] = Math.max(0, num(sc.esperaEspecial[k]) - 1); if(!sc.esperaEspecial[k]) delete sc.esperaEspecial[k]; });   // la espera de sus varitas
    sc.saqueUsado = false;   // Saque rápido: vuelve con el turno (2026-10-05)
    let enCooldown = 0;
    (sc.habilidades || []).forEach(h => { if(num(h.cdActual) > 0){ h.cdActual = Math.max(0, num(h.cdActual) - 1); enCooldown++; } });
    const ag = (sc.estados || []).find(e => e && e.activo !== false && e.aguante);   // 🛡 Aguante (2026-10-21): los golpes que contó pasan a su ataque de este turno
    sc.aguanteListo = ag ? Math.max(0, Math.round(num(ag.golpes))) : 0;
    const ga = (sc.estados || []).find(e => e && e.activo !== false && e.golpeAnunciado);   // 🪓 el golpe que anunció: lo descarga en este turno (vtt-hexgrid/js/63)
    sc.golpeListo = ga ? {objetivo: ga.objetivo || '', objetivoNombre: ga.objetivoNombre || '', hab: ga.hab || ''} : null;
    const v = Combatiente.vencerAlEmpezar(sc.estados); sc.estados = v.quedan;   // Titilando se va al empezar su turno
    const d = mant ? Combatiente.dispararEstados(sc.estados, {hp: 'hpTurno', stacks: 'stacksTurno', resFuego: C().resElemental(sc, 'fuego')})
      : Combatiente.empezarTurnoEstados(sc.estados, {hp: 'hpTurno', stacks: 'stacksTurno', resFuego: C().resElemental(sc, 'fuego')});
    if(d.terminados && d.terminados.length){ sc.estados = d.quedan; if(d.terminados.some(es => C().modsAfectanHp(es.mods))) C().actualizarHpMaxPorCon(sc); }
    const rep = Combatiente.reporteTurno([...v.eventos, ...d.eventos]);
    const rg = Math.max(0, Math.floor(num(C().modTotal(sc, 'hpregen'))));   // Regeneración de vida del equipo (2026-10-07)
    const rp = Math.max(0, Math.floor(num(C().regenPasivas(sc))));   // sus pasivas (2026-10-15)
    const seca = Combatiente.sequia(sc.estados);   // 🏜 la Sequía corta la regeneración propia, de vida y de SP (2026-10-24)
    if(seca){ if(rg + rp > 0 && num(sc.hp) > 0){ d.hp -= rg + rp; rep.push(`🏜 Sequía: su regeneración le saca ${rg + rp} de vida`); } }   // (2026-12-09: negativa)
    else{
      if(rg > 0 && num(sc.hp) > 0){ d.hp += rg; rep.push(`Regeneración de vida: +${rg} HP`); }
      if(rp > 0 && num(sc.hp) > 0){ d.hp += rp; rep.push(`Pasivas: +${rp} HP`); }
    }
    const dh = Combatiente.curaQueEntra(sc.hp, d.hp, sc.estados);
    if(dh < 0 && d.hp > 0) rep.push(Combatiente.sequiaTxt(dh));
    const robo = Combatiente.curaRobada(sc.hp, d.hp, sc.estados);   // 🪱 la Sanguijuela se la lleva (2026-11-03)
    if(robo) rep.push(roboAlEmpezar(robo, sc.nombre, rep));
    else if(d.hp > 0 && !dh) rep.push(num(sc.hp) > 0 ? `🌑 ${Combatiente.SIN_CURA_TXT}` : 'Caído: la cura de este turno no lo levanta');
    if(dh){ const antes = num(sc.hp); sc.hp = Math.max(0, Math.min(num(sc.hpMax), antes + dh)); rep.push(`HP total: ${antes} → ${sc.hp}`); }
    if(fenixCreep(sc)){ rep.push(`🔥 Llama de Fénix: revive con ${sc.hp} HP y queda Titilando`); const vta = Combatiente.vueltaTomar(sc); if(vta && vta.sacados.length) rep.push(Combatiente.vueltaTxt(sc.nombre, vta.sacados)); }
    sc.nitros = Combatiente.recargarNo2(C().nitrosMax(sc), sc.nitros, sc.estados);
    if(seca){ const a = C().spActual(sc), b = Math.max(0, a - C().spRegen(sc)); if(b !== a){ sc.sp = b; rep.push(`🏜 Sequía: pierde SP (${fmt(a)} → ${fmt(b)})`); } }   // (2026-12-09)
    else {   // 💧 recarga su SP (mínimo 1 por turno; desde el 2026-12-11 también en modo cooldown, dueño: «que sí se regenere SP»)
      const a = C().spActual(sc), b = Math.min(C().spMax(sc), a + C().spRegen(sc));
      if(b !== a) rep.push(`SP: ${fmt(a)} → ${fmt(b)}`);
      sc.sp = b;
    }
    return {rep, enCooldown, hpAplicado: d.eventos.filter(ev => ev.tipo === 'hp').length};
  }
  // 🔥 Llama de Fénix (2026-10-20): un creep caído con la llama revive con toda la vida y Titilando. → true si revivió.
  function fenixCreep(sc){
    if(!sc || num(sc.hp) > 0) return false;
    const q = Combatiente.revivirFenix(sc.estados, typeof estadosPresetCreep === 'function' ? estadosPresetCreep() : []);
    if(!q) return false;
    sc.estados = q;
    Combatiente.volverLimpio(sc, 'estados', 'llama');   // ☥ al volver se van los estados
    sc.hp = Math.max(1, num(sc.hpMax));
    return true;
  }
  function finCreep(sc, mant){
    if(Combatiente.estaCaido(sc.hp, sc.hpMax)) return {rep: [], vencidos: 0};   // 💀 derrotado: nada al terminar (P257)
    if(!mant) sc.aguanteListo = 0;   // 🛡 si no atacó en su turno, perdió el aguante
    if(!mant) sc.golpeListo = null;   // 🪓 lo mismo con el golpe anunciado
    const k = mant ? Combatiente.contarEstados(sc.estados, {hp: 'hpTurno', stacks: 'stacksTurno'}) : Combatiente.terminarTurnoEstados(sc.estados);
    sc.estados = k.quedan;
    if(k.terminados.some(es => C().modsAfectanHp(es.mods))) C().actualizarHpMaxPorCon(sc);
    const rep = Combatiente.reporteTurno(k.eventos);
    const calma = num(C().modTotal(sc, 'calma'));   // Calma (anillo, 2026-10-06): si no atacó en su turno, recupera No2
    if(calma > 0 && !num(sc.ataquesTurno)){ const max = C().nitrosMax(sc), antes = num(sc.nitros); if(antes < max){ sc.nitros = Math.min(max, antes + calma); rep.push(`Calma: no atacó, +${sc.nitros - antes} No2`); } }
    return {rep, vencidos: k.terminados.length};
  }
  // ⟳ Mantenimiento de la ronda (fuera de combate, o si no está en el orden de turnos). Con turno propio reciente no hace nada (lo hace su turno).
  function mantenimiento(sc, numero){   // `numero` = el de ese Mantenimiento (sin él, se aplica siempre, como antes)
    if(numero !== undefined && !Combatiente.estadosEnMantenimiento(sc.finTurnoEn, numero)) return {rep: [], enCooldown: 0, hpAplicado: 0, vencidos: 0, enTurno: true};
    if(caidoSinFenix(sc)) return {rep: [], enCooldown: 0, hpAplicado: 0, vencidos: 0, caido: true};   // 💀 derrotado: queda como cayó (P257)
    // Lo que se dispara va antes de recargar No2 (un Stun que vence ya no los topea): dispara, cuenta y recién ahí No2.
    const previo = num(sc.nitros), deuda = Math.min(0, previo);
    const a = inicioCreep(sc, true), b = finCreep(sc, true), max = C().nitrosMax(sc);
    sc.nitros = Combatiente.recargarNo2(max, previo > max ? previo : deuda, sc.estados);   // (2026-11-06) los de más de su máximo no se bajan
    return {rep: [...a.rep, ...b.rep], enCooldown: a.enCooldown, hpAplicado: a.hpAplicado, vencidos: b.vencidos};
  }
  // El turno propio de un creep en el orden de turnos (2026-10-06, P161). `clave` = «mapa:paso:…»; si ya se aplicó → null. `numero` = el
  // Mantenimiento en curso (para que el ⟳ de la ronda sepa que ya lo atiende su turno).
  function inicioTurno(sc, clave, numero){
    if(sc.inicioTurnoClave === clave) return null;
    sc.inicioTurnoClave = clave; sc.finTurnoEn = num(numero);
    return inicioCreep(sc);
  }
  function finTurno(sc, clave, numero){
    if(sc.finTurnoClave === clave) return null;
    sc.finTurnoClave = clave; sc.finTurnoEn = num(numero);
    return finCreep(sc);
  }
  async function reclamarMantenimiento(db, ref, objetivo, marca){
    return db.runTransaction(async tx => {
      const doc = await tx.get(ref);
      const hecho = doc.exists ? Math.round(num(doc.data().aplicado)) : null;
      if(hecho !== null && hecho >= objetivo) return 0;
      tx.set(ref, {aplicado: objetivo, actualizado: marca()});
      return hecho === null ? 0 : Math.min(MANT_MAX_SEGUIDOS, objetivo - hecho);
    });
  }

  /* ↩ Una habilidad cancelada que no cuenta (P233, 2026-10-29): se le devuelve lo que pagó (`p` = el `ataque.pagoHab` del duelo). → qué se devolvió. */
  function devolverHab(c, p){
    if(!c || !p) return '';
    const hechos = [];
    if(num(p.no2) > 0){ c.nitros = num(c.nitros) + num(p.no2); hechos.push(`${fmt(num(p.no2))} No2`); }
    if(num(p.sp) > 0){ c.sp = Math.min(C().spMax(c), C().spActual(c) + num(p.sp)); hechos.push(`${fmt(num(p.sp))} SP`); }   // (con turnos de espera no hay SP que devolver: 2026-11-03)
    if(num(p.hp) > 0){ c.hp = num(c.hp) + num(p.hp); hechos.push(`${fmt(num(p.hp))} de vida`); }
    const h = (c.habilidades || []).find(x => x && x.id === p.habId);
    if(h && num(p.cd) >= 0 && num(h.cdActual) !== num(p.cd)){ h.cdActual = num(p.cd); hechos.push('el cooldown'); }
    if(devolverAtaqueDeHab(c, p)) hechos.push('el ataque del turno');
    return hechos.join(', ');
  }
  /* ⚔ Una habilidad «como un ataque» (`nitrosCosto: 'ATAQUE'`) cuenta como el ataque del turno al cobrarse (ejecutarHab). Si se cancela y no cuenta
     (2026-11-29, cola: «queda con el ataque del turno contado»), también se descuenta: `p.ataque` lo anota quien la ejecuta (Duelo.pagoHab, o la
     devolución de js/12). Va junto con lo demás que se devuelve: si la mesa dice que cuenta, no se toca. → si lo descontó. Sirve para creeps e invocaciones. */
  function devolverAtaqueDeHab(c, p){
    if(!c || !p || !(num(p.ataque) > 0) || !(num(c.ataquesTurno) > 0)) return false;
    c.ataquesTurno = Math.max(0, num(c.ataquesTurno) - 1);
    return true;
  }
  return {tiradaSuelta, elegirVariante, conVariante, varianteTxt, devolverHab, devolverAtaqueDeHab, confirmarSP,fenixCreep, bloqueoFirmeCreep, ESPERA_POR_SP, especialesCreep, costoEspecialCreep, habDeEspecialCreep, usarEspecialCreep, habEspecialParaTerminar, mantenimiento, inicioTurno, finTurno, reclamarMantenimiento, elegirParryCon, alCinturon, quitarDelCinturon, consumir, spDeConsumible, preguntarPocionSp, faltanNitrosConsumir, costoConsumir, colocarTrampaDeItem, consumiblesDe,
    tirada, usaUnaTirada, gastarUnaTirada, tiradaStat, esquivar, parry, fuerzaGolpe, bloqueo, dano, levantarse, tiradaSoltarse, aplicarSoltarse, pagarParry, pagarAtaque, tiradaAtaque, NOMBRE_ESPECIAL,
    costoAtaqueDe, devolverAtaque, faltanNitros, preguntaSinNitros, alertaSinNitros,
    FLAGS_ESTADO, habEtq, habEjecucion, ataqueDeHab, habTira, efectoDeHab, sobreSi, confirmarSilencio, preguntaVida, cierraTurno, ejecutarHab, terminarHab, anuncioTrasDelatar, tiradaPrimeraHab, tiradaSegundaHab,
    zonaDeHab, cdMod, apurarConSp, apurables, costoApurar, transfusionMax, transfusionDar, transfusionRecibir};
})();
