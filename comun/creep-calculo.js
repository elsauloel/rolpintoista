/* =========================================================
   CREEP-CALCULO — las reglas de un creep, fuera de GM Tools (paso 4, etapa 4a de docs/plan-paso4-etapa4.md, 2026-10-01)
   Lo que antes vivía en gm-toolset/js/01 y js/02 (creepStatValor, creepModTotal, Defensa, Defensa especial, críticos, No2
   máximo, costos de atacar / Parry / habilidades, Bloqueo, Fuerza del golpe, daño del arma, normalizarCreep y sus
   migraciones, los textos de "de dónde sale"), copiado tal cual: todo recibe el creep (`sc`). Así calculan igual GM Tools y
   el mapa (que tenía copias parciales: creepModTotalMapa, creepDefensaMapa, zonaStatCreep…). No toca pantalla ni Firebase.
   Necesita comun/combatiente.js.
   ========================================================= */
const CreepCalculo = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n*100)/100;

  const IT2_CREEP = {
    nitrosHabilidad: 1,            // costo por defecto de una habilidad (el de atacar es Combatiente.costoAtaque)
  };
  const DADOS_ARMA = [4, 6, 8, 10, 12];

  /* ---------- Escala de Tipos de arma +2 ----------
     Los Tipos pasaron de 2/4/6/8/10 a 4/6/8/10/12 (igual que en ficha.html).
     Los creeps guardados antes traen armaTipo, el equipo y los textos con la
     escala vieja: normalizarCreep los corre +2 una sola vez y los marca con
     escalaTipos. Los creeps nuevos ya nacen marcados. */
  const ESCALA_TIPOS = 2;
  const RE_TIPOS_LISTA = /(?<![Áá]rea )(\b(?:[Tt]ipos?|[Cc]r[ií]tic[oa]s?|[Cc]rit)\s+(?:de\s+)?)((?:10|[2468])\b(?:\s*(?:,|y)\s*(?:10|[2468])\b)*)(?!\s*%)/g;
  const RE_TIPOS_T = /\bT(10|[2468])(?=\s*,?\s*P\d)|(?<=\dd ?)T(10|[2468])\b/g;

  function correrTiposTexto(txt){
    if(typeof txt !== 'string' || !txt) return txt;
    return txt
      .replace(RE_TIPOS_LISTA, (m, pre, lista) => pre + lista.replace(/\d+/g, n => +n + 2))
      .replace(RE_TIPOS_T, (m, a, b) => 'T' + (+(a || b) + 2));
  }

  function migrarObjTipos(o){
    if(!o || typeof o !== 'object') return;
    if(num(o.tipoDado) > 0) o.tipoDado = num(o.tipoDado) + 2;
    ['detalle', 'descripcionNarrativa', 'efectoDetalle', 'equipoEstadoDetalle', 'notas']
      .forEach(k => { if(typeof o[k] === 'string') o[k] = correrTiposTexto(o[k]); });
  }

  function migrarCreepTipos(sc){
    if(num(sc.escalaTipos) >= ESCALA_TIPOS) return;
    migrarObjTipos(sc);
    ['equipo', 'habilidades', 'estados'].forEach(k => (Array.isArray(sc[k]) ? sc[k] : []).forEach(migrarObjTipos));
    sc.escalaTipos = ESCALA_TIPOS;
  }

  // El atributo Inteligencia se renombró a Especial (id 'int' -> 'esp',
  // 2026-09-18) para poder reusar el nombre después con un significado
  // distinto — ver la misma migración en ficha.html. Se puede correr varias
  // veces sin cambiar nada.
  function migrarObjEspecial(o){
    if(!o || typeof o !== 'object') return;
    (Array.isArray(o.mods) ? o.mods : []).forEach(m => { if(m && m.stat === 'int') m.stat = 'esp'; });
    (Array.isArray(o.efectoMods) ? o.efectoMods : []).forEach(m => { if(m && m.stat === 'int') m.stat = 'esp'; });
    if(o.tiradaStat === 'int') o.tiradaStat = 'esp';
    ['detalle', 'descripcionNarrativa', 'efectoDetalle', 'equipoEstadoDetalle', 'notas'].forEach(k => {
      if(typeof o[k] === 'string') o[k] = o[k].replace(/Inteligencia/g, 'Especial').replace(/inteligencia/g, 'especial');
    });
  }

  // 2026-09-24: las habilidades de creep armadas por el programa que tiran daño ("⚙ Automatizado: ... tira 2d6+3 de daño")
  // ahora traen vinculada la tirada de PdG (o PdG.Esp si es mágica) para que Ejecutar tire primero la probabilidad de golpe.
  // A las ya guardadas se les agrega al cargar; a las que ya tienen un stat elegido a mano no se las toca.
  function migrarHabPdg(sc){
    const U = window.CreepsBaseUtil;
    (Array.isArray(sc.habilidades) ? sc.habilidades : []).forEach(h => {
      if(!h || h.tiradaStat || !String(h.tiradaExtra || '').trim() || h.trampaColocar) return;
      if(!/tira [^;]*? de daño/i.test(String(h.detalle || '') + ' ' + String(h.reglas || ''))) return;   // (la línea ⚙, en la descripción o en el detalle: P361)
      h.tiradaStat = U && U.esHabMagica && U.esHabMagica(h.nombre, h.detalle) ? 'pdgmg' : 'pdg';
    });
  }

  // 🌀 El Barrido y el Coletazo guardados como un área (la onda con una sola tirada) pasan a la versión nueva (dueño, 2026-11-08: un ataque con su arma
  // por cada rival al lado, uno por uno): se arman de nuevo desde la biblioteca, conservando su cooldown en curso. → true si cambió algo.
  function migrarBarrido(sc){
    let cambio = false;
    if(typeof window === 'undefined' || typeof window.armarHabilidadDeCreep !== 'function' || !Array.isArray(window.HABILIDADES_CREEP_BASE)) return false;
    (sc.habilidades || []).forEach((h, i) => {
      if(!h || !['Barrido', 'Coletazo'].includes(h.nombre) || !h.duelo || h.duelo.objetivo !== 'onda') return;
      const e = window.HABILIDADES_CREEP_BASE.find(x => x.nombre === h.nombre && x.datos && x.datos.sp && x.datos.sp.auditada);
      if(!e) return;
      const nuevo = window.armarHabilidadDeCreep(e.datos, sc.nivel);
      if(!nuevo || !nuevo.duelo || nuevo.duelo.objetivo === 'onda') return;
      if(h.id !== undefined) nuevo.id = h.id;
      if(h.cdActual !== undefined) nuevo.cdActual = h.cdActual;
      sc.habilidades[i] = nuevo;
      cambio = true;
    });
    return cambio;
  }

  // 🛡⏳ (2026-11-03, decisiones del dueño del 2026-11-02): la Piel de hierro guardada con +6 fijo pasa a +(3 + su nivel) a la Defensa y a la
  // Def. especial (nivel 3 queda igual), y los misiles guardados con cooldown 2 pasan a lentas de cooldown 4 (sin arrancar en cooldown). Una vez:
  // lo que ya está al día no se toca. → true si cambió algo.
  /* ⏱ Revisión de los cooldowns (dueño, 2026-12-17, docs/revision-cooldowns-creep.md): las habilidades guardadas en un creep se ponen al día solas,
     una vez (`cdRev1217`), SOLO si su cooldown sigue siendo el de fábrica de antes (la receta, o la receta + 1 desde el 2026-12-10): si el GM lo cambió a
     mano, no se toca. [receta vieja, cooldown nuevo del juego, arranca en cooldown]. El cooldown activo no sube (si pasa el nuevo, baja). */
  const CD_REV_1217 = {'Bola de fuego': [3, 5], 'Hálito polar': [3, 5], 'Aliento helado': [3, 5], 'Andanada arcana': [3, 5], 'Cadena de rayos': [3, 5],
    'Lanza arcana': [3, 5], 'Nova arcana': [3, 5], 'Ráfaga de viento': [3, 5], 'Grito espeluznante': [3, 5], 'Abanico': [3, 5], 'Muro de fuego': [3, 5],
    'Nube tóxica': [3, 5], 'Nube de metano': [3, 5], 'Avalancha': [3, 5], 'Prisión de hielo': [3, 5], 'Zap': [3, 5], 'Chispazo': [3, 5],
    'Clavar a la pared': [3, 5], 'Takle': [3, 5], 'Estampida': [3, 5], 'Arenga': [3, 5], '¡A la carga!': [3, 5], 'Zumbido de la colmena': [3, 5],
    'Redoble de tambores': [3, 5], 'Smite': [2, 4], 'Blindaje': [2, 4], 'Arrastrar': [2, 4], 'Lianas': [2, 4], 'Fotosíntesis voraz': [4, 4], 'Polvareda': [2, 4], 'Chorro de ácido': [2, 4],
    // (2026-12-17, las que eran 5 y arrancaban → 4 y arrancan)
    'Adrenalina': [4, 4, true], 'Aguja del desamparo': [4, 4, true], 'Anulación': [4, 4, true], 'Aura sanadora': [4, 4, true], 'Confusión': [4, 4, true], 'Círculo de sanación': [4, 4, true], 'Degollar': [4, 4, true], 'Destripar': [4, 4, true], 'Golpe en la sien': [4, 4, true], 'Llamar al rayo': [4, 4, true], 'Mandíbula trituradora': [4, 4, true], 'Oleada sanadora': [4, 4, true], 'Polen somnífero': [4, 4, true], 'Puñalada trapera': [4, 4, true], 'Red': [4, 4, true], 'Tajo de carnicero': [4, 4, true], 'Tela de araña': [4, 4, true], 'Tormenta arcana': [4, 4, true], 'Esporas somníferas': [4, 4, true], 'Red de seda': [4, 4, true], 'Milagro': [5, 4, true],
    'Lluvia de escarcha': [3, 4, true]};
  function migrarCooldowns1217(sc){
    let cambio = false;
    (sc.habilidades || []).forEach(h => {
      const r = h && CD_REV_1217[h.nombre];
      if(!r || h.cdRev1217) return;
      h.cdRev1217 = true; cambio = true;
      const [rec, nuevo, arranca] = r, cd = num(h.cd);
      if(cd !== rec && cd !== rec + 1) return;   // lo cambió el GM a mano: no se toca
      if(cd !== nuevo){
        const re = new RegExp('(cooldown )' + cd + '(?!\\d)', 'g');
        ['detalle', 'reglas', 'ataqueTxt'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace(re, '$1' + nuevo); });
        h.cd = nuevo; if(num(h.cdActual) > nuevo) h.cdActual = nuevo;
      }
      if(arranca) h.cdArranca = true;
    });
    return cambio;
  }
  const MISILES_LENTOS = ['Misil arcano', 'Lengua de fuego', 'Dardo helado', 'Centella', 'Mancha corrosiva', 'Ponzoña', 'Misil elemental'];
  function migrarPielYMisiles(sc){
    let cambio = false;
    const nivel = Math.max(1, Math.round(num(sc.nivel)) || 1), N = 3 + nivel;
    (sc.habilidades || []).forEach(h => {
      if(!h) return;
      if(h.nombre === 'Piel de hierro' && Array.isArray(h.efectoMods)){
        const def = h.efectoMods.find(m => m && m.stat === 'def'), esp = h.efectoMods.find(m => m && m.stat === 'armadmg');
        if(def && esp && num(def.val) === 6 && num(esp.val) === 6 && N !== 6 && !h.pielNivel){
          def.val = N; esp.val = N;
          ['detalle', 'efectoDetalle'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace(/\+6 a la Defensa, \+6 a la Defensa especial/g, `+${N} a la Defensa, +${N} a la Defensa especial`)
            .replace(/\+6 Defensa, \+6 Def\. especial/g, `+${N} Defensa, +${N} Def. especial`); });
          cambio = true;
        }
        if(!h.pielNivel){ h.pielNivel = true; cambio = true; }
      }
      // ❄ La Lluvia de escarcha también les pega a sus aliados (2026-11-10, probado en el mapa: la guardada antes solo les llegaba a los rivales).
      if(h.nombre === 'Lluvia de escarcha' && h.duelo && h.duelo.objetivo === 'area' && h.duelo.fuegoAmigo === undefined){ h.duelo.fuegoAmigo = true; cambio = true; }
      // 🔥 El Muro de fuego, siempre con fuego amigo (dueño, 2026-11-27): el guardado antes solo les llegaba a los rivales.
      if(h.nombre === 'Muro de fuego' && h.duelo && h.duelo.objetivo === 'zona' && !(h.duelo.zonaAmiga && h.duelo.zonaAutor)){
        h.duelo.zonaAmiga = true; h.duelo.zonaAutor = true;   // (y a quien lo puso: dueño, 2026-12-01)
        ['detalle'].forEach(k => { if(typeof h[k] === 'string'){ h[k] = h[k].replace(/\s*Fuego amigo: le pega a cualquiera[^.]*\./, ''); h[k] = h[k].replace(/\s*$/, ' Fuego amigo: le pega a cualquiera, también a los aliados de quien lo puso y a él mismo.'); } });
        cambio = true;
      }
      // ⚡ La Aguja siniestra pasa a rápida (dueño, 2026-11-03): de cooldown 3, 2 No2 y 3 SP a cooldown 2, 1 No2 y 2 SP. Una vez (`agujaRapida`).
      if(h.nombre === 'Aguja siniestra' && !h.agujaRapida){
        if(num(h.cd) === 3){ h.cd = 2; if(num(h.cdActual) > 2) h.cdActual = 2; }
        if(num(h.nitrosCosto) === 2) h.nitrosCosto = 1;
        // (el SP queda en 3 desde el 2026-12-11, P460: lo que usa el Especial cuesta como mínimo 3 SP)
        ['detalle', 'reglas'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace(/cuesta 2 No2/g, 'cuesta 1 No2').replace(/cooldown 3 \(con SP: 3 SP\)/g, 'cooldown 2 (con SP: 3 SP)'); });   // (lo técnico, en la descripción o en el detalle: P361)
        h.agujaRapida = true; cambio = true;
      }
      // 🦘 El Salto aplastante arranca disponible (dueño, 2026-11-09: «que tenga cooldown 4, pero que empiece disponible»). Una vez (`saltoApDisp`).
      if(h.nombre === 'Salto aplastante' && !h.saltoApDisp){
        if(h.cdArranca){ delete h.cdArranca; if(num(h.cdActual) === num(h.cd)) h.cdActual = 0; }
        ['detalle', 'reglas'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace(/ \(habilidad lenta: el combate arranca con el cooldown activo\)/g, ''); });
        h.saltoApDisp = true; cambio = true;
      }
      if(MISILES_LENTOS.includes(h.nombre) && num(h.cd) === 2){
        h.cd = 4; if(num(h.cdActual) > 4) h.cdActual = 4;
        ['detalle', 'reglas'].forEach(k => { if(typeof h[k] === 'string') h[k] = h[k].replace(/cooldown 2\b/g, 'cooldown 4'); });
        cambio = true;
      }
    });
    /* 🧩 Excavar por piezas (dueño, 2026-12-11): la guardada antes (meterse y salir golpeando, todo en una: `excavar` + `emerger`) se parte en la base
       (meterse y salir, cooldown 1 al salir) y la pieza Golpe subterráneo (el golpe, cooldown 3 y 2 SP), con los textos de las recetas. Una vez. */
    {
      const hs = sc.habilidades || [], rec = n => { try{ const e = (window.HABILIDADES_CREEP_BASE || []).find(x => x.nombre === n); return e ? armarHabilidadDeCreep(e.datos, nivel) : null; }catch(err){ return null; } };
      for(let k = hs.length - 1; k >= 0; k--){
        const h = hs[k];
        if(!h || !h.excavar || !h.emerger) continue;
        const rb = rec('Excavar'), rg = rec('Golpe subterráneo');
        const golpe = {...JSON.parse(JSON.stringify(h)), id: (h.id || 'h') + '-golpe', nombre: 'Golpe subterráneo', cd: 3, cdActual: 0, piezaDe: 'Excavar', spCosto: 2};
        ['excavar', 'excavarNo2', 'excavarSp', 'excavarCd1', 'apuroClave'].forEach(x => delete golpe[x]);
        if(rg){ golpe.detalle = rg.detalle; golpe.reglas = rg.reglas; if(rg.ataqueTxt) golpe.ataqueTxt = rg.ataqueTxt; }
        if(/zarpazo/i.test(String(h.detalle || ''))) golpe.nombre = 'Zarpazo subterráneo';   // (el Topo excavador)
        delete h.emerger; delete h.excavarCd1;
        Object.assign(h, {cd: 1, nitrosCosto: 1, spCosto: 1, modo: 'auto', duelo: {objetivo: 'uno mismo', tira: '', contra: [], efectos: []}, cdActual: Math.min(1, num(h.cdActual))});
        delete h.tiradaStat; delete h.tiradaExtra;
        if(rb){ h.detalle = rb.detalle; h.reglas = rb.reglas; if(rb.ataqueTxt) h.ataqueTxt = rb.ataqueTxt; }
        hs.splice(k + 1, 0, golpe);
        cambio = true;
      }
    }
    // ⚡ El Temblor subterráneo guardado con 1 No2 (dueño, 2026-12-11: «si tiene flash nunca cuesta nitros»): sin No2.
    (sc.habilidades || []).forEach(h => {
      if(!h || !h.temblorAbajo || !(num(h.nitrosCosto) > 0)) return;
      h.nitrosCosto = 0; if(typeof h.detalle === 'string') h.detalle = h.detalle.replace('Cuesta 1 No2 y 2 SP', 'Cuesta 2 SP'); cambio = true;
    });
    // 🕳 «Desde abajo» → «subterráneo» (dueño, 2026-12-11: «en vez de bajo tierra le ponemos subterráneo»): las piezas guardadas con el nombre de antes.
    (sc.habilidades || []).forEach(h => {
      if(!h || !h.piezaDe || !/ desde abajo$/.test(String(h.nombre || ''))) return;
      h.nombre = String(h.nombre).replace(/ desde abajo$/, ' subterráneo');
      ['detalle', 'reglas', 'ataqueTxt'].forEach(x => { if(typeof h[x] === 'string') h[x] = h[x].replace(/(Golpe|Temblor|Zarpazo) desde abajo/g, '$1 subterráneo'); });
      cambio = true;
    });
    // (al final, después de las demás puestas al día: así el texto sale con el cooldown y los costos ya corregidos)
    (sc.habilidades || []).forEach(h => {
      if(!h) return;
      // 🧹 Las descripciones cortas (2026-12-01, rol por rol: comun/skills-creep-base.js SINTESIS): si la copia guardada sigue con la descripción vieja (sin
      // tocar a mano), se vuelve a armar desde la receta nueva, con su nivel: la descripción corta y el «📋 Detalle». Una vez por habilidad (`sintesis`).
      // ⛓ (N27, dueño, 2026-12-24) Lo que inmoviliza sin tirada al empezar cada turno dura 1 turno: las copias ya guardadas, una sola vez.
      if(!h.inmo1 && ['Red tendida', 'Cepo del cazador', 'Trampa de raíces', 'Trampa de raíces (El origen)', 'Clavar al suelo'].includes(h.nombre)){
        h.inmo1 = true; cambio = true;
        const tc = h.trampaColocar;
        if(tc && tc.estado === 'Inmovilizado' && num(tc.estadoTurnos) > 1) tc.estadoTurnos = 1;
        if(tc && tc.estado && tc.estado.nombre === 'Inmovilizado' && num(tc.estado.turnos) > 1) tc.estado.turnos = 1;
        if(h.efectoNombre === 'Inmovilizado' && num(h.efectoTurnos) > 1) h.efectoTurnos = 1;
        const corto = t => typeof t === 'string' ? t.replace(/Inmovilizado (\(?)[23] turnos/g, 'Inmovilizado $11 turno').replace('su movimiento queda en 0 3 turnos', 'no se puede mover 1 turno') : t;
        h.detalle = corto(h.detalle); if(h.reglas !== undefined) h.reglas = corto(h.reglas); if(tc && tc.detalle) tc.detalle = corto(tc.detalle);
      }
      const SIN = typeof window !== 'undefined' && window.HABS_CREEP_SINTESIS, s0 = SIN && SIN[h.nombre];
      // `v`: la versión del texto (una síntesis corregida después sube la versión y vuelve a poner al día las copias); `antes`: uno o varios comienzos
      // (el texto original y los cortos de versiones anteriores).
      const ver = num(s0 && s0.v) || 1, tiene = h.sintesis === true ? 1 : num(h.sintesis);
      if(s0 && tiene < ver && typeof window.HABILIDADES_CREEP_BASE !== 'undefined' && window.CreepsBaseUtil){
        h.sintesis = ver; cambio = true;
        const receta = (window.HABILIDADES_CREEP_BASE.find(e => e.nombre === h.nombre) || {}).datos;
        if(receta && receta.sp && [].concat(s0.antes).some(p => String(h.detalle || '').startsWith(p))){
          // (2026-12-11) El texto de la receta lleva el cooldown «de base»: se le suma el +1 de siempre (cdTxtMas), como al armarla (armarHab).
          const U = window.CreepsBaseUtil, mas = receta.sp.cdExacto || !U.cdTxtMas ? (t => t) : U.cdTxtMas;
          const spTxt = {...receta.sp, detalle: mas(receta.sp.detalle), ...(receta.sp.ataqueTxt !== undefined ? {ataqueTxt: mas(receta.sp.ataqueTxt)} : {}), ...(receta.sp.reglas !== undefined ? {reglas: mas(receta.sp.reglas)} : {})};
          const ad = U.armarDetalle(spTxt, nivel, num(h.cd) || num(receta.cd), !!h.cdArranca);
          h.detalle = ad.descripcion;
          h.reglas = [...(spTxt.reglas ? [String(spTxt.reglas)] : []), ...ad.tecnico].join('\n');
        }
      }
      // 🔧 (2026-12-11) Las copias que ya se pusieron al día con el cooldown de base en el texto («o cooldown 3» con cooldown 4): el texto dice el de verdad.
      if(s0 && num(h.cd) > 0 && typeof h.detalle === 'string'){
        const m = h.detalle.match(/o cooldown (\d+)\.$/);
        if(m && num(m[1]) === num(h.cd) - 1){ h.detalle = h.detalle.replace(/o cooldown \d+\.$/, `o cooldown ${num(h.cd)}.`); cambio = true; }
      }
    });
    return cambio;
  }
  function migrarCreepEspecial(sc){
    if(sc.int !== undefined){
      if(sc.esp === undefined) sc.esp = sc.int;
      delete sc.int;
    }
    (Array.isArray(Combatiente.armaEnMano(sc).mods) ? Combatiente.armaEnMano(sc).mods : []).forEach(m => { if(m && m.stat === 'int') m.stat = 'esp'; });
    ['equipo', 'habilidades', 'estados'].forEach(k => (Array.isArray(sc[k]) ? sc[k] : []).forEach(migrarObjEspecial));
  }

  /* ---------- Ranuras del equipo ---------- */
  const SLOT_MAP = {
    arma_1m:'mano', arma_2m:'mano',
    escudo_1m:'escudo', escudo_2m:'escudo',
    armadura_blanda:'armadura', armadura_rigida:'armadura',
    cabeza:'cabeza', manos:'manos', piernas:'piernas', pies:'pies',
    cinturon:'cinturon', mochila:'mochila', carcaj:'carcaj',
  };
  function slotDe(tipoItem){ return SLOT_MAP[tipoItem] || 'otro'; }

  /* ---------- Stats ---------- */
  // 🗡 Su arma: siempre por la puerta única (Combatiente.armaEnMano, docs/plan-inventario-creeps.md), nunca por los campos arma* sueltos.
  const armaDe = sc => Combatiente.armaEnMano(sc);
  function danoTxt(sc, extra, dadosMas){   // dadosMas: dados del arma de más en este golpe (el Mordisco feroz)
    const a = armaDe(sc);
    const dados = a.peso + a.danoAmplificado + Math.max(0, num(dadosMas));
    const tipo = a.tipoDado;
    const fijo = a.danoFijo + Combatiente.dmgDelArma(a, num(extra)) + famExtra(sc, 'dmg');   // cuerpo a cuerpo el Dmg entero; un arco, la mitad; otra de rango, nada · + la maestría de su arma (2026-11-20)
    return `${dados}d${tipo}${fijo?` + ${fmt(fijo)}`:''}`;
  }
  // ⚔ Lo que suma la familia del arma (las maestrías, 2026-11-20; Combatiente.extraFamilia): `pieza` = con qué (por defecto, el arma en la mano).
  function famExtra(sc, cual, pieza){ return Combatiente.extraFamilia(st => modTotal(sc, st), cual, pieza === undefined ? armaDe(sc) : pieza); }

  // Lo que el creep tiene puesto y da bonos (su arma adentro; lo guardado no: paso 4).
  // ⚔⚔ Con dos armas (2026-11-03; regla general del dueño, 2026-11-07): los bonos de ataque de un arma cuentan solo con esa arma (la de la mano);
  // los de Parry y Bloqueo, solo con la pieza con la que ataja (`pieza`); el resto (Iniciativa, Evasión, Defensa…), siempre. Combatiente.fuentesParaStat.
  const fuentesEquipo = (sc, statId, pieza) => Combatiente.fuentesParaStat(sc, statId, pieza);

  // Suma los modificadores que apuntan a un stat puntual, vengan del equipo
  // puesto o de estados activos — mismo criterio que collectMods()+modTotal
  // en ficha.html, para que un ítem con "bloqueo +N" o un estado que suba
  // Fuerza afecten al creep de verdad y no solo la Res. a crítico.
  function modTotal(sc, statId, pieza){
    let total = 0;
    // Un «+Rango de casteo» viejo suma al Rango (2026-10-07: el rango lo da la Destreza, siempre).
    fuentesEquipo(sc, statId, pieza).forEach(it => (it.mods||[]).forEach(m => { if(m.stat === statId || (statId === 'rng' && m.stat === 'rangocasteo')) total += num(m.val); }));
    (typeof Combatiente !== 'undefined' && Combatiente.sinPresasDebiles ? Combatiente.sinPresasDebiles(sc.estados||[]) : (sc.estados||[])).forEach(es => {   // (dos Presas: solo la más fuerte, 2026-10-25)
      if(es.activo === false) return;
      const stacks = Math.max(1, num(es.stacks)||1);
      (es.mods||[]).forEach(m => { if(m.stat === statId || (statId === 'rng' && m.stat === 'rangocasteo')) total += num(m.val) * stacks; });
    });
    // Pasivas (2026-10-15, dueño: «habilitemos habilidades pasivas para creeps, no hacemos una excepción»): las mismas del catálogo de los
    // personajes, con sus compras.
    (sc.pasivas||[]).forEach(p => { const c = pasivaComprasCreep(p); Combatiente.modsPasiva(p).forEach(m => { if(m.stat === statId) total += num(m.val) * c; }); });   // (modsPasiva: la Prisa vieja ya cuenta como +5 a Iniciativa)
    return total;
  }
  const pasivaComprasCreep = p => Math.max(1, Math.round(num(p && p.compras)) || 1);
  // La vida que recuperan sus pasivas por turno (Regeneración…).
  const regenPasivas = sc => (sc.pasivas||[]).reduce((a, p) => a + num(p.regenHp) * pasivaComprasCreep(p), 0);
  /* 💍 Cuánto suma un creep al daño de un elemento (`masDanoElem` = {el, n}): de los anillos de su equipo y de sus pasivas (una pasiva propia
     con el efecto del anillo que no se suelta, dueño 2026-10-18: el Chamán del cristal). → {n, fuentes: [nombres]}. */
  function masDanoElem(sc, el){
    const fuentes = [];
    let n = 0;
    const sumar = (x, mult) => { if(x && x.masDanoElem && x.masDanoElem.el === el && num(x.masDanoElem.n)){ n += num(x.masDanoElem.n) * mult; fuentes.push(x.nombre || '?'); } };
    Combatiente.equipoPuesto(sc).forEach(i => sumar(i, 1));
    (sc && sc.pasivas || []).forEach(p => sumar(p, pasivaComprasCreep(p)));
    return {n, fuentes};
  }
  /* 💍 Todos sus anillos elementales juntos, {el: {n, de}} (2026-11-10): va a lo público (tarjetaPublica), porque el daño del duelo lo cuenta
     también la pantalla del jugador que lo recibe, que no ve la ficha privada del creep (antes ahí le faltaba el +2 del Anillo de escarcha). */
  function masDanoElemTodos(sc){
    const out = {};
    const els = new Set();
    const mirar = x => { if(x && x.masDanoElem && x.masDanoElem.el) els.add(x.masDanoElem.el); };
    Combatiente.equipoPuesto(sc).forEach(mirar);
    (sc && sc.pasivas || []).forEach(mirar);
    els.forEach(el => { const r = masDanoElem(sc, el); if(r.n) out[String(el).slice(0, 20)] = {n: r.n, de: r.fuentes.join(' y ').slice(0, 80)}; });
    return out;
  }

  // Armadura rota activa reduce la Defensa — igual que en ficha.html.
  function estadosArmadura(sc){
    const activos = (sc.estados||[]).filter(e => e.activo !== false);
    return {
      rota: activos.filter(e => e.armaduraRota).reduce((a, e) => a + Math.max(1, num(e.stacks) || 1), 0),  // puntos de Defensa que quita
    };
  }
  function aporteArmadura(sc, statId){
    return Combatiente.equipoPuesto(sc).filter(it => slotDe(it.tipoItem) === 'armadura')
      .reduce((a,it) => a + (statId === 'def' ? num(it.def) : (it.mods||[]).filter(m=>m.stat===statId).reduce((s,m)=>s+num(m.val),0)), 0);
  }
  function defensaEfectiva(sc){
    const {rota} = estadosArmadura(sc);
    let v = num(sc.defensa) + (num(sc.equipoVivo) >= 1 ? Combatiente.defDeEquipo(sc) : 0);   // 🛡 la base + lo equipado (paso 3; un creep sin convertir la trae sumada)
    // Bonos de Defensa de los estados (ej. Piel de escoria): se suman por stack.
    (sc.estados || []).forEach(es => { if(es.activo === false) return; const st = Math.max(1, num(es.stacks) || 1); (es.mods || []).forEach(m => { if(m.stat === 'def') v += num(m.val) * st; }); });
    // (2026-11-06) Las pasivas que dan Defensa (Piel curtida) también: antes la Defensa de un creep no las miraba.
    (sc.pasivas || []).forEach(p => { const c = pasivaComprasCreep(p); (p.mods || []).forEach(m => { if(m.stat === 'def') v += num(m.val) * c; }); });
    v -= rota;
    return Math.max(0, v);
  }
  // Defensa especial (Paso 3 de las reglas de casteo, docs/reglas-casteo.md):
  // stat general, fijo, que NO sale de ningún atributo (base a mano, 0 por
  // defecto) — solo la dan ítems Raros o mejores, vía sus bonos genéricos
  // (no tiene un campo propio como "def" en las piezas de armadura). Protege
  // el daño de casteo que "ignora la Defensa" (Paso 1); no tiene nada que ver
  // con Vida extra ni con la habilidad "Armadura arcana" del Mago.
  // Resistencia elemental de un creep (2026-10-04): la base que le pone el GM (sc.resfuego…) + lo que dan su equipo y sus estados.
  function resElemental(sc, el){
    const id = 'res' + el;
    return num(sc[id]) + modTotal(sc, id);   // negativa = vulnerable: recibe más daño de ese elemento (Coraza de acero pulido, 2026-10-06)
  }
  function armadmgEfectiva(sc){
    return Combatiente.pisoDefensa(num(sc.armadmg) + modTotal(sc, 'armadmg'), sc.estados);   // piso 0, salvo `permiteNegativa` (2026-11-03)
  }
  // La resistencia a crítico: la base + lo equipado (paso 3, en vivo; un creep sin convertir la trae sumada) + los estados (Endurecido…, 2026-10-12).
  const critDeEstados = (estados, i) => (estados || []).filter(e => e && e.activo !== false).reduce((a, e) => a + (e.mods || []).filter(m => m.stat === 'tipo' + (i + 1)).reduce((x, m) => x + num(m.val), 0) * Math.max(1, num(e.stacks) || 1), 0);
  function critEfectivo(sc, i){
    return num((sc.crit || [])[i]) + (num(sc.equipoVivo) >= 1 ? Combatiente.critDeEquipo(sc, i) : 0) + critDeEstados(sc.estados, i);
  }
  /* Stats secundarios de los creeps: los mismos que un PJ, cada uno sale de
     su atributo (fórmula base = el atributo) + mods (ver statValor).
     Hp.Max y No2 ya se ven arriba; Crg.Max y SP no aplican a los creeps. */
  const DERIVADOS_POR_ATTR = {
    con: [['resmg', 'Res.Esp'], ['rescc', 'Res.CC']],
    fue: [['dmg', 'Dmg'], ['bloqueo', 'Bloqueo']],
    agl: [['eva', 'Eva'], ['ini', 'Iniciativa']],
    des: [['rng', 'Rng'], ['pdg', 'PdG'], ['parry', 'Parry'], ['percepcion', 'Percep.'], ['sigilo', 'Sigilo']],   // (crit/critpot: bonos de regla, 2026-10-20)
    esp: [['pdgmg', 'PdG.Esp'], ['dmgesp', 'Ef.Esp'], ['resm', 'Res.Mt']],   // (el Rango de casteo se fue, 2026-10-07: el rango es de la Destreza)
  };
  const ATTR_NOMBRE = {con:'Constitución', fue:'Fuerza', agl:'Agilidad', des:'Destreza', esp:'Especial'};

  // Los 5 atributos base (entradas con attr apuntando a sí mismas) más los
  // stats secundarios derivados de un PJ (Res.Esp/Res.CC de Con, Dmg/
  // Potencia de Fue, Eva/Ini/Mov de Agl, Rango/PdG/Crítico/Parry/Percepción
  // de Des, PdG.Esp/Res.M de Especial). STATS_TIRADA_IDS
  // recorta cuáles se muestran como botón en las Acciones.
  const DERIVED_STATS = [
    {id:'con', label:'Con', attr:'con'}, {id:'fue', label:'Fue', attr:'fue'},
    {id:'agl', label:'Agi', attr:'agl'}, {id:'des', label:'Des', attr:'des'}, {id:'esp', label:'Esp', attr:'esp'},
    {id:'resmg', label:'Res.Esp', attr:'con'}, {id:'rescc', label:'Res.CC', attr:'con'},
    {id:'dmg', label:'Dmg', attr:'fue'}, {id:'bloqueo', label:'Bloqueo', attr:'fue'},
    {id:'eva', label:'Eva', attr:'agl'}, {id:'ini', label:'Iniciativa', attr:'agl'}, {id:'mov', label:'Mov', attr:'agl'},
    {id:'rng', label:'Rango', attr:'des'}, {id:'pdg', label:'PdG', attr:'des'}, {id:'crit', label:'Crítico frecuente', attr:'des'}, {id:'critpot', label:'Crítico potente', attr:'des'}, {id:'parry', label:'Parry', attr:'des'}, {id:'percepcion', label:'Percepción', attr:'des'}, {id:'sigilo', label:'Sigilo', attr:'des'},
    {id:'pdgmg', label:'PdG.Esp', attr:'esp'}, {id:'dmgesp', label:'Ef.Esp', attr:'esp'}, {id:'resm', label:'Res.Mt', attr:'esp'},
  ];
  // Mismo criterio que STATS_CON_TIRADA_IDS/STATS_REDUNDANTES_COMBATE en la
  // Botonera de la ficha: los 5 atributos base + los secundarios que no
  // tienen ya su propio botón en la caja de Combate.
  const STATS_TIRADA_IDS = ['con', 'fue', 'agl', 'des', 'esp', 'resmg', 'rescc', 'ini', 'pdgmg', 'dmgesp', 'resm', 'percepcion', 'sigilo', 'pdg', 'eva', 'parry', 'bloqueo'];   // (los cuatro últimos, sueltos: N14)
  const STAT_LOOKUP = Object.fromEntries(DERIVED_STATS.map(d => [d.id, d]));
  function statValor(sc, statId, pieza){   // pieza: con qué ataja (Parry/Bloqueo), su id, nombre o el ítem
    const d = STAT_LOOKUP[statId];
    if(!d) return 0;
    if(Combatiente.SOLO_BONO.includes(statId)) return modTotal(sc, statId);   // bonos de regla: no salen de la Destreza (2026-10-20)
    // Suma tanto lo que sube el atributo que lo gobierna (fue, des, etc.,
    // que arrastra a todos sus derivados) como lo que apunta directo al
    // derivado (p.ej. un ítem con "bloqueo +N" que no toca Fuerza). Para un
    // atributo base tirado directo (statId === d.attr) no hay que sumar el
    // mod dos veces.
    let v = num(sc[d.attr]) + modTotal(sc, d.attr);
    if(statId !== d.attr) v += modTotal(sc, statId, pieza);
    // Pajaritos (PdG/Eva) y Lisiado (PdG/Parry) ya no achican el stat: parten el resultado de la tirada (mitadesDeTirada, en tirarValorStat).
    if(statId === 'resmg' && sc.jefe) v += 1;   // protección de jefe: +1 Res.Esp (la tirada contra los debuffs)
    if(statId === 'mov'){
      const activos = (sc.estados||[]).filter(e => e.activo !== false);
      if(activos.some(e => e.inmovilizado)) v = 0;
      else if(activos.some(e => e.rengo)) v = Math.floor(v / 2);
    }
    return v;
  }
  function estadoActivo(sc, flag){
    return (sc.estados || []).some(e => e.activo !== false && e[flag]);
  }
  // Cada fuente (equipo o estado activo) que le suma a un stat, con su valor.
  function aportesMod(sc, statId, pieza){
    const out = [];
    fuentesEquipo(sc, statId, pieza).forEach(it => {
      const v = (it.mods||[]).filter(m => m.stat === statId).reduce((a, m) => a + num(m.val), 0);
      if(v) out.push({nombre: it.nombre || '(sin nombre)', val: v, tipo: 'equipado'});
    });
    (sc.estados||[]).forEach(es => {
      if(es.activo === false) return;
      const stacks = Math.max(1, num(es.stacks)||1);
      const v = (es.mods||[]).filter(m => m.stat === statId).reduce((a, m) => a + num(m.val) * stacks, 0);
      if(v) out.push({nombre: es.nombre || '(sin nombre)', val: v, tipo: 'estado alterado'});
    });
    // Las pasivas (2026-11-18: la 🔍 del PdG del Hunter 4 decía «Sin modificadores» con la Puntería sumada; modTotal ya las cuenta).
    (sc.pasivas||[]).forEach(p => { const v = Combatiente.modsPasiva(p).filter(m => m.stat === statId).reduce((a, m) => a + num(m.val), 0) * pasivaComprasCreep(p); if(v) out.push({nombre: p.nombre || '(sin nombre)', val: v, tipo: 'pasiva'}); });
    return out;
  }
  // Nombres de los estados activos que aportan un mod a ese stat, para
  // poder mostrar "de dónde sale" al tocar el indicador +/-.
  function origenesMod(sc, statId){
    const deEquipo = fuentesEquipo(sc, statId)
      .filter(it => (it.mods||[]).some(m => m.stat === statId))
      .map(it => it.nombre || '(sin nombre)');
    const deEstados = (typeof Combatiente !== 'undefined' && Combatiente.sinPresasDebiles ? Combatiente.sinPresasDebiles(sc.estados||[]) : (sc.estados||[]))
      .filter(es => es.activo !== false && (es.mods||[]).some(m => m.stat === statId))
      .map(es => es.nombre || '(sin nombre)');
    return [...deEquipo, ...deEstados];
  }

  /* ---------- De dónde sale cada cosa (textos para la 🔍 y los globitos) ---------- */
  const conSigno = v => `${v > 0 ? '+' : ''}${fmt(v)}`;
  // De dónde sale un stat secundario: su atributo y lo que lo modifica.
  function statOrigenTxt(sc, statId, label){
    const attr = STAT_LOOKUP[statId].attr;
    const L = [`${ATTR_NOMBRE[attr]} base: ${fmt(num(sc[attr]))}`];
    aportesMod(sc, attr).forEach(a => L.push(`${conSigno(a.val)} ${ATTR_NOMBRE[attr]} por ${a.nombre}`));
    aportesMod(sc, statId).forEach(a => L.push(`${conSigno(a.val)} ${label} por ${a.nombre}`));
    if(['pdg', 'pdgmg', 'eva'].includes(statId) && estadoActivo(sc, 'mitadPdgEva')) L.push('Pajaritos: a la mitad');
    if((statId === 'pdg' || statId === 'parry') && estadoActivo(sc, 'lisiado')) L.push('Lisiado: a la mitad');
    if(['pdg', 'parry', 'eva'].includes(statId) && estadoActivo(sc, 'paralisis')) L.push('Parálisis: a la mitad');
    L.push(`= ${fmt(statValor(sc, statId))}`);
    return L.join('\n');
  }
  function armadmgOrigenTxt(sc){
    const L = [];
    let deItems = 0;
    fuentesEquipo(sc, 'armadmg').forEach(it => {
      const v = (it.mods || []).filter(m => m.stat === 'armadmg').reduce((a, m) => a + num(m.val), 0);
      if(!v) return;
      deItems += v;
      L.push(`${conSigno(v)} por ${it.nombre || '(sin nombre)'}`);
    });
    const resto = num(sc.armadmg);   // la base (armadmgEfectiva = base + lo de los ítems y estados; antes se le restaban otra vez los ítems: 2026-10-30)
    if(resto || !L.length) L.push(`${conSigno(resto)} base (cargada a mano)`);
    const otros = armadmgEfectiva(sc) - resto - deItems;
    if(otros) L.push(`${conSigno(otros)} por estados`);
    L.push(`= ${fmt(armadmgEfectiva(sc))}`);
    return L.join('\n');
  }
  // Ataque = daño del arma + Fuerza (Dmg), el mismo que tira "Daño Arma".
  function ataqueTxt(sc){
    return danoTxt(sc, statValor(sc, 'dmg'));
  }
  // De dónde sale el Ataque: dados y fijo del arma, Fuerza y lo que la sube,
  // mods directos de Dmg. Un arma de rango no suma Fuerza (ver danoTxt).
  function ataqueOrigenTxt(sc){
    const a = armaDe(sc);
    const dados = a.peso + a.danoAmplificado;
    const L = [`${dados}d${a.tipoDado} por ${a.nombre || 'el arma'}`];
    if(a.danoFijo) L.push(`${conSigno(a.danoFijo)} fijo del arma`);
    if(a.armaDeRango){
      L.push('Arma de rango: no suma Fuerza');
    }else{
      L.push(`${conSigno(num(sc.fue))} Fuerza base`);
      aportesMod(sc, 'fue').forEach(a => L.push(`${conSigno(a.val)} Fuerza por ${a.nombre}`));
      aportesMod(sc, 'dmg').forEach(a => L.push(`${conSigno(a.val)} Daño por ${a.nombre}`));
    }
    L.push(`= ${ataqueTxt(sc)}`);
    return L.join('\n');
  }
  // De dónde sale la Defensa: lo que da cada pieza de armadura, el resto
  // cargado a mano, y si la armadura está rota o arruinada.
  function defensaOrigenTxt(sc){
    const L = [];
    let deItems = 0;
    (sc.equipo||[]).filter(it => it && it.equipado !== false).forEach(it => {
      const v = Combatiente.defDeItem(it);
      if(!v) return;
      deItems += v;
      L.push(`${conSigno(v)} por ${it.nombre || '(sin nombre)'}`);
    });
    const resto = num(sc.equipoVivo) >= 1 ? num(sc.defensa) : num(sc.defensa) - deItems;   // (la base)
    if(resto || !L.length) L.push(`${conSigno(resto)} base (cargada a mano)`);
    const {rota} = estadosArmadura(sc);
    if(rota) L.push(`Armadura rota: -${rota} de Defensa`);
    L.push(`= ${fmt(defensaEfectiva(sc))}`);
    return L.join('\n');
  }
  // De dónde sale una resistencia a crítico (i = 0..4 → Tipo 4..12): lo que
  // da cada pieza de equipo (se suma a sc.crit al equiparla), el resto cargado
  // a mano, y si la armadura está rota o arruinada (ver critEfectivo).
  function critOrigenTxt(sc, i){
    const stat = 'tipo' + (i + 1);
    const L = [];
    let deItems = 0;
    (sc.equipo||[]).filter(it => it && it.equipado !== false).forEach(it => {
      const v = Combatiente.critDeItem(it, i);
      if(!v) return;
      deItems += v;
      L.push(`${conSigno(v)} por ${it.nombre || '(sin nombre)'}`);
    });
    const resto = num(sc.equipoVivo) >= 1 ? num(sc.crit[i]) : num(sc.crit[i]) - deItems;   // (la base)
    if(resto || !L.length) L.push(`${conSigno(resto)} base (cargada a mano)`);
    const deEst = critDeEstados(sc.estados, i);
    if(deEst) L.push(`${conSigno(deEst)} por estados`);
    L.push(`= ${conSigno(critEfectivo(sc, i))}`);
    return L.join('\n');
  }
  function armaduraOrigenTxt(sc){
    const activos = (sc.estados||[]).filter(e => e.activo !== false && e.armaduraRota);
    const nombres = activos.map(e => e.nombre || '(sin nombre)').join(', ');
    return `Reducido por: ${nombres || 'estado activo'}`;
  }

  /* ---------- Vida y No2 ---------- */
  // ¿Estos modificadores cambian el Hp.Max? (Con, o Hp.Max directo)
  function modsAfectanHp(mods){
    return (mods || []).some(m => m.stat === 'con' || m.stat === 'hpmax');
  }
  // Recalcula hpMax = con*5 + mods de Hp.Max (con efectivo; equipo y estados
  // incluidos, igual que en la ficha) cuando cambia con o algo que da Hp.Max.
  // Si el creep estaba a HP lleno lo deja lleno; si no, sólo recorta hp si se
  // pasa del nuevo máximo.
  // `o.equipo` (P448 la C): el cambio es por una pieza que se puso o se sacó → la vida no sube; si se pasa, se recorta.
  function actualizarHpMaxPorCon(sc, o){
    const conEfectivo = num(sc.con) + modTotal(sc, 'con');
    const nuevoHpMax = Math.max(0, conEfectivo * 5 + modTotal(sc, 'hpmax'));
    const viejo = num(sc.hpMax), ahora = vidaEstDe(sc), antes = vidaEstValida(sc.vidaEst);
    // ❤ (P386 la B, 2026-11-29) lo que cambió por los estados sube o baja la vida lo mismo (Combatiente.vidaTrasMax); lo demás, como siempre
    const dEst = antes ? vidaEstValor(ahora) - vidaEstValor(antes) : null;
    sc.hp = Combatiente.vidaTrasMax(sc.hp, viejo, dEst, nuevoHpMax - viejo - (dEst || 0), o);
    sc.hpMax = nuevoHpMax;
    sc.vidaEst = ahora;
    sc.hpEquipo = modTotal(sc, 'hpmax');   // lo que ya quedó sumado (vidaAlDia)
  }
  /* ❤ Lo que los estados le suman al máximo (P386 la B, 2026-11-29): {con, hp} de los estados que cuentan (Combatiente.cuentaParaVida: no lo del
     equipo, los anillos ni lo derivado). `vidaEst` del creep es lo que su vida ya trae sumado por ellos (null = no se sabe todavía). */
  function modDeEstados(x, stat){
    const sin = {...x, estados: (x.estados || []).filter(e => !Combatiente.cuentaParaVida(e))};
    return modTotal(x, stat) - modTotal(sin, stat);
  }
  function vidaEstDe(x){ return {con: modDeEstados(x, 'con'), hp: modDeEstados(x, 'hpmax')}; }
  const vidaEstValor = v => num(v && v.con) * 5 + num(v && v.hp);
  const vidaEstValida = v => v && typeof v === 'object' && Number.isFinite(Number(v.con)) && Number.isFinite(Number(v.hp)) ? v : null;
  /* ❤ La vida que dan el equipo, los estados y las pasivas, en vivo (2026-11-06, dueño: «la vida que dan los ítems tiene que aplicar a los creeps del
     mismo modo que a los jugadores y a las invocaciones»). `hpMax` sigue siendo la vida máxima guardada (la que ven y usan todos, y la que el GM puede
     escribir a mano); `hpEquipo` anota cuánto de Vida +N del equipo/estados/pasivas ya trae sumado. Si eso cambia (se pone o se saca una pieza, vence
     un estado, una plantilla que nunca lo sumó), se corrige la diferencia: a vida llena sigue llena; si no, solo se recorta lo que se pase.
     La primera vez (sin `hpEquipo`): si su máximo ya es exactamente Con × 5 + lo del equipo, lo traía sumado; si no, no (le suma lo del equipo).
     ❤ (2026-11-29, P386 la B) Lo que cambió por un ESTADO (Hp.Max o Con) sube o baja también la vida, lo mismo (`vidaEst`, Combatiente.vidaTrasMax):
     un estado de Con que llega o se va recalcula el máximo entero (actualizarHpMaxPorCon). */
  function vidaAlDia(sc){
    if(!sc) return sc;
    const m = modTotal(sc, 'hpmax');
    const primeraVez = sc.hpEquipo === undefined || sc.hpEquipo === null || !Number.isFinite(Number(sc.hpEquipo));
    if(primeraVez){
      const conEf = num(sc.con) + modTotal(sc, 'con');
      sc.hpEquipo = m !== 0 && num(sc.hpMax) === conEf * 5 + m ? m : 0;
    }
    const ahora = vidaEstDe(sc), antes = vidaEstValida(sc.vidaEst);
    if(antes && num(antes.con) !== ahora.con){ actualizarHpMaxPorCon(sc); if(Combatiente.recortarVidaExtra) Combatiente.recortarVidaExtra(sc.estados, sc.hpMax, sc.nombre); return sc; }
    const dif = m - num(sc.hpEquipo), dEst = antes ? ahora.hp - num(antes.hp) : null;
    if(dif || dEst){
      const viejo = num(sc.hpMax);
      // ❤ (P448 la C, 2026-12-03) lo que no es de los estados (el equipo, las pasivas): la vida no sube; si se pasa del máximo nuevo, se recorta.
      // (la primera vez —un creep recién armado que nunca lo sumó—, como antes: lleno sigue lleno)
      if(dEst === null){ const lleno = primeraVez && num(sc.hp) >= viejo && viejo > 0; sc.hpMax = Math.max(0, viejo + dif); sc.hp = lleno ? sc.hpMax : Math.min(num(sc.hp), sc.hpMax); }
      else{ sc.hp = Combatiente.vidaTrasMax(sc.hp, viejo, dEst, dif - dEst, {equipo: true}); sc.hpMax = Math.max(0, viejo + dif); }
    }
    sc.hpEquipo = m;
    sc.vidaEst = ahora;
    if(Combatiente.recortarVidaExtra) Combatiente.recortarVidaExtra(sc.estados, sc.hpMax, sc.nombre);   // ❤ (P355) la Vida extra, al tope nuevo
    return sc;
  }
  function nitrosMax(sc){
    // Natural = Agilidad efectiva + bonos a Nitros (los viejos de Movimiento y Acciones máx. cuentan como No2); los estados
    // (Cansado, Hypeado, Exhausto, Stun) los aplica el motor común (comun/combatiente.js), igual que a personajes e invocaciones.
    return Combatiente.nitrosMax(num(sc.agl) + modTotal(sc, 'agl') + modTotal(sc, 'nitros') + modTotal(sc, 'mov') + modTotal(sc, 'accionesmax'), sc.estados);
  }
  function actualizarNo2PorAgl(sc, antes){
    if(sc.nitros === null || sc.nitros === undefined) return;  // todavía no se solidificó: arranca lleno solo
    const nuevoMax = nitrosMax(sc);
    sc.nitros = antes.full ? nuevoMax : Math.min(num(sc.nitros), nuevoMax);
  }

  /* ---------- Costos ---------- */
  // Primer ataque del turno: Tipo ÷ 2 (redondeado para arriba); los demás, Tipo completo.
  function costoAtaque(sc){ return Combatiente.conExtenuado(sc.estados, costoAtaque0(sc)); }
  // ⚔⚔ Lo que costaría atacar con un arma puntual (las Acciones con dos armas: un «Atacar con…» por arma).
  function costoAtaqueCon(sc, armaId){ return costoAtaque({...sc, armaActiva: armaId}); }   // + Extenuado (2026-10-12)
  function costoAtaque0(sc){ const a = armaDe(sc), hechos = Combatiente.ataquesConArmaCreep(sc); if(Combatiente.cargadaGratis(a, hechos, sc.descargada)) return 0; return Math.max(0, Combatiente.costoConAhorro(Combatiente.costoAtaque(a.tipoDado, hechos, a), a, hechos, st => modTotal(sc, st)) - Combatiente.ahorroArco(a, hechos, sc.descargada, sc.ultimoPego)); }   // regla común (comun/combatiente.js)   // + Flecha en la cuerda / Encadenar (2026-10-11)
  // Nitros de una habilidad: un número, o "ATAQUE" = lo que le cuesta un
  // ataque con su arma (Tipo ÷ 2 el primero del turno) y cuenta como ese ataque.
  function habAtaque(h){ return String((h && h.nitrosCosto) ?? "").trim().toUpperCase() === "ATAQUE"; }
  function costoNitrosHab(sc, h){ if(Combatiente.esFlash(h)) return 0;   // ⚡ un Flash nunca cuesta No2 (P136; dueño, 2026-12-11: «si tiene flash nunca cuesta nitros, por regla general»)
    const c = Combatiente.costoNitrosHab(h, () => costoAtaque(sc), IT2_CREEP.nitrosHabilidad); return habAtaque(h) ? c : Combatiente.conExtenuado(sc.estados, c); }   // + Extenuado   // comun/combatiente.js
  /* La descripción de las habilidades del catálogo termina con un aviso para el GM: "⚙ Automatizado: … ✋ A mano: …".
     Eso es cosa de la herramienta (se ve en Ver y en la tarjeta), no de la mesa: a la Mesa, que lee todo el mundo,
     va solo lo que hace la habilidad (la descripción más lo que se resuelve a mano, que también es lo que hace). */
  function habPartes(h){
    // La línea ⚙/✋ puede venir pegada a la descripción (las guardadas de antes) o, desde P361, en renglones del detalle (`reglas`).
    const t0 = textoSinSP(String((h && (h.detalle || h.descripcion)) || ''));
    const deReglas = (Array.isArray(h && h.reglas) ? h.reglas : String((h && h.reglas) || '').split(/\n+/)).map(x => textoSinSP(String(x || '').trim())).filter(x => /^[⚙✋]/.test(x));
    const i0 = t0.search(/[⚙✋]/);
    const t = (i0 < 0 ? t0 : t0.slice(0, i0)).trim() + ' ' + [...(i0 < 0 ? [] : [t0.slice(i0)]), ...deReglas].join(' ');
    const i = t.search(/[⚙✋]/);
    if(i < 0) return {descripcion: t.trim(), auto: '', mano: ''};
    const resto = t.slice(i).replace(/^⚙\s*Automati[a-z]*:?\s*/i, '');
    const j = resto.indexOf('✋');
    const auto = (j < 0 ? resto : resto.slice(0, j)).replace(/\.?\s*⚙\s*Automati[a-z]*:?\s*/gi, '; ').trim().replace(/\.$/, '');
    const mano = j < 0 ? '' : resto.slice(j).replace(/✋\s*A mano:?\s*/gi, ' ').replace(/nada, todo está automatizado\.?/gi, ' ').replace(/\s+/g, ' ').trim();
    return {descripcion: t.slice(0, i).trim(), auto, mano};
  }
  function habTextoMesa(h){
    const p = habPartes(h);
    return [p.descripcion, p.mano].filter(Boolean).join(' ');
  }
  function costoHabTxt(sc, h){
    const n = costoNitrosHab(sc, h), sp = modoSP(sc) ? `${fmt(costoSpHab(sc, h))} SP · ` : '';   // 💧 en modo SP, también su SP
    // 💧 En modo cooldown se muestra lo que cuesta apurarla (dueño, 2026-12-11: «hay que ponerle el costo de SP también en modo cooldown»):
    // un SP fijo según el rol de la habilidad y su cooldown (`costoApurar`, P479).
    const ap = !modoSP(sc) && num(h && h.cd) > 0 ? ` · apurar ${fmt(costoApurar(sc, h))} SP` : '';
    if(habAtaque(h)) return `${sp}${fmt(n)} No2 (como un ataque)${ap}`;
    return (n ? `${sp}${fmt(n)} No2` : sp ? sp.replace(/ · $/, '') : "sin costo") + ap;
  }
  // Parry y Bloqueo de un creep (2026-09-24, pedido del dueño; igual que en la ficha): el Parry cuesta 1 No2 (2026-09-26; antes el Peso de su arma);
  // el Bloqueo suma su Bloqueo + el Peso del arma y ESA SUMA es el dado.
  function pesoArma(sc){ return armaDe(sc).peso; }
  function costoParry(sc){ return Combatiente.conExtenuado(sc && sc.estados, Combatiente.costoParry()); }   // + Extenuado   // siempre 1 No2, sin importar el arma (comun/combatiente.js)
  // Con qué para el creep (Parry y Bloqueo): su arma si no es natural, si no un escudo de su equipo; null = no puede
  // (regla del dueño 2026-09-30, comun/combatiente.js). El Bloqueo suma el peso de eso.
  // o.soloEscudo: contra un disparo, solo un escudo (2026-10-09). Con un arco no se parrea.
  function defensa(sc, o){
    if(!sc) return null;
    if(o && o.nombre){ const x = defensas(sc, o).find(d => d.nombre === o.nombre || (d.id && d.id === o.nombre)); if(x) return x; }   // 🛡 con la que eligió (2026-11-03; por nombre o id)
    const a = armaDe(sc);
    return Combatiente.armaParaDefensa({arma: a.nombre ? {nombre: a.nombre, peso: a.peso} : null, natural: a.natural,
      arco: a.armaDeRango, soloEscudo: !!(o && o.soloEscudo),
      escudos: Combatiente.piezasParaParry(Combatiente.puestoSinArma(sc), slotDe, pesoPieza)});   // un báculo sí, un orbe no (2026-10-17)
  }
  /* 🛡 Todo con lo que puede hacer Parry (2026-11-03, dueño: «creeps, jugadores e invocaciones juegan con las mismas reglas, y pueden hacer parry con
     armas o escudos»): su arma y su escudo (y lo otro que tenga en la mano), como un personaje elige con cuál. Lo natural, solo si no hay otra cosa.
     → [{nombre, peso, escudo?, natural?}], el primero es el de siempre (defensa). */
  function defensas(sc, o){
    if(!sc) return [];
    const a = armaDe(sc), solo = !!(o && o.soloEscudo), lista = [];
    if(a.nombre && !a.natural && !a.armaDeRango && !solo) lista.push({nombre: a.nombre, peso: a.peso});
    Combatiente.piezasParaParry(Combatiente.puestoSinArma(sc), slotDe, pesoPieza)
      .filter(e => e && e.nombre && !e.natural && (!solo || e.escudo !== false) && !lista.some(x => x.nombre === e.nombre)).forEach(e => lista.push(e));
    if(!lista.length){ const d = defensa(sc, {soloEscudo: solo}); if(d) lista.push(d); }
    // el id de la pieza (para que el duelo distinga «Parry con el arma» de «Parry con el escudo» y el Desarmar sepa qué se cae)
    return lista.map(x => { const it = (sc.equipo || []).find(e => e && e.nombre === x.nombre && e.equipado !== false); return it && it.id ? {...x, id: it.id} : x; });
  }
  // El peso de una pieza del equipo (2026-10-13): las equipadas antes no lo guardaban; si falta, el del catálogo con ese nombre.
  function pesoPieza(it){
    if(num(it && it.peso) > 0) return num(it.peso);
    const c = typeof CATALOGO_BASE !== 'undefined' && it ? CATALOGO_BASE.find(x => x && x.nombre === it.nombre) : null;
    return c ? num(c.peso) : 0;
  }
  function bloqueoValor(sc, con){ const d = defensa(sc, con ? {nombre: con} : undefined); return statValor(sc, 'bloqueo', d && (d.id || d.nombre)) + (d ? num(d.peso) : 0) + famExtra(sc, 'bloqueo', Combatiente.piezaDeDefensa(sc, d)); }   // `con`: el nombre de lo que paró (2026-11-03); sus bonos de Bloqueo, solo los de esa pieza (2026-11-07)
  // 🛡 El Parry con una pieza puntual (dueño, 2026-11-07: los bonos de Parry de un arma o un escudo, solo al atajar con esa pieza). Sin `con`, la de siempre.
  function parryValor(sc, con){ const d = defensa(sc, con ? {nombre: con} : undefined); return statValor(sc, 'parry', d && (d.id || d.nombre)) + parryExtra(sc, con); }
  // 🔨 El Parry de más por la familia del arma con que para (Maestría en armas pesadas, 2026-11-20): solo con un arma de ese Tipo, no con un escudo.
  function parryExtra(sc, con){ const d = defensa(sc, con ? {nombre: con} : undefined); return Combatiente.parryExtraArma(st => modTotal(sc, st), Combatiente.piezaDeDefensa(sc, d)); }
  // El PdG de más por la familia del arma en la mano o a distancia (pdgt4/6/8/10, pdgdist; guantes y Maestría en armas pesadas).
  function pdgExtra(sc){ return Combatiente.pdgExtraArma(st => modTotal(sc, st), Combatiente.armaEnMano(sc)); }
  // Fuerza del golpe (reglas del escudo, 2026-09-26): la tirada del atacante contra el Bloqueo del defensor = su Fuerza (con los estados activos) + el peso de su arma; la SUMA es el dado.
  function fuerzaGolpeValor(sc){ return num(sc.fue) + (sc.estados || []).filter(e => e.activo !== false).reduce((a, e) => a + (e.mods || []).filter(m => m.stat === 'fue').reduce((x, m) => x + num(m.val) * Math.max(1, num(e.stacks) || 1), 0), 0) + pesoArma(sc); }
  // Contraataque (regla a prueba, 2026-09-26): tras un Parry, siempre cuesta lo de un primer ataque y no suma al conteo de ataques del turno.
  function costoContraataque(sc){ return Combatiente.conExtenuado(sc.estados, Math.max(0, Combatiente.costoPrimerAtaque(armaDe(sc).tipoDado) - Combatiente.ahorroEspecial('contra', st => modTotal(sc, st)))); }   // regla común (comun/combatiente.js)
  // ¿Le alcanzan los No2 para un ataque de oportunidad (lo de un primer ataque con su arma)? (2026-10-02, pedido del dueño: el mapa solo
  // frena a quien se aleja si el que se queda puede aprovecharlo.) Se publica en su resumen (`opor`): los jugadores no ven sus No2.
  // El ataque de oportunidad: lo de un primer ataque, o nada si su arma es oporGratis.
  function costoOportunidad(sc){ return Combatiente.conExtenuado(sc.estados, Math.max(0, Combatiente.costoEspecial(armaDe(sc).tipoDado, armaDe(sc), 'oportunidad') - Combatiente.ahorroEspecial('oportunidad', st => modTotal(sc, st)))); }
  // ¿Su arma no sirve de oportunidad? (un arco: 2026-10-09) — lo publica el creep para que el mapa diga el motivo.
  const sinOportunidad = sc => !Combatiente.sirveDeOportunidad(armaDe(sc));
  function oportunidadPosible(sc){
    const n = sc.nitros === null || sc.nitros === undefined ? nitrosMax(sc) : num(sc.nitros);
    return !(num(sc.hp) <= 0) && (n >= 0 || !costoOportunidad(sc)) && Combatiente.sirveDeOportunidad(armaDe(sc))   // con un arco, no (2026-10-09); sin No2 va a negativo, ya en negativo no (2026-11-01)
      && !Combatiente.expuesto(sc.estados);   // Expuesto (Degollar, 2026-10-10): no reacciona con No2
  }
  // Lo que muestra la 🪪 tarjeta del creep en el mapa a cualquier jugador (2026-10-09): solo NOMBRES — el arma (también la natural,
  // marcada) y cada pieza de equipo, sin defensa, bonos ni detalle — y la nota. Lo publican GM Tools (creepPublico) y el mapa al
  // cambiar un creep (modificarCreep), en el documento público del creep; el resto de la ficha sigue siendo privada del GM.
  /* Los puntos de atributo de un creep (2026-10-13, dueño: «en Ver o Editar no dice en ningún lado si faltan o sobran puntos»): 33 + 3 por
     cada nivel después del primero, repartidos entre Con, Fue, Agl, Des y Esp. Es una guía: avisa, no bloquea. */
  function presupuesto(sc){
    const nivel = Math.max(1, num(sc && sc.nivel) || 1), total = 33 + 3 * (nivel - 1);
    const usado = ['con', 'fue', 'agl', 'des', 'esp'].reduce((a, k) => a + num(sc && sc[k]), 0);
    return {nivel, total, usado, pend: total - usado};
  }
  function presupuestoTxt(sc){
    const b = presupuesto(sc);
    return `Puntos de atributo: ${b.usado} de ${b.total}${b.pend > 0 ? ` · faltan ${b.pend}` : b.pend < 0 ? ` · ${-b.pend} de más` : ' ✓'}`;
  }
  // Verde si está justo, ámbar si faltan, rojo si sobran.
  function presupuestoHtml(sc){
    const b = presupuesto(sc), color = b.pend > 0 ? '#e0b84a' : b.pend < 0 ? '#e0685a' : '#6fcf8a';
    return `<span class="creep-puntos" title="Nivel ${b.nivel}: 33 + 3 por cada nivel después del primero = ${b.total}. Es una guía: solo avisa." style="font-size:12px;font-weight:700;color:${color};text-transform:none;letter-spacing:0">${presupuestoTxt(sc)}</span>`;
  }
  /* Lo que se ve de una pieza de un creep vivo (2026-10-13, dueño: «que vean que tiene una varita, un pico, pero no el detalle hasta que
     mueran»): solo qué es — la primera palabra que nombra la cosa («Varita del susurro» → «Varita», «Chaleco de cuero» → «Chaleco»),
     salteando lo que la califica («Buena», «Gran», «El»…). */
  const NO_NOMBRA = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'buen', 'buena', 'buenas', 'buenos', 'gran', 'grande', 'pequeño', 'pequeña',
    'viejo', 'vieja', 'nuevo', 'nueva', 'mi', 'su', 'mayor', 'menor', 'doble', 'falso', 'falsa']);
  function nombreGenerico(nombre){
    const palabras = String(nombre || '').trim().split(/\s+/).filter(Boolean);
    const p = palabras.find(w => !NO_NOMBRA.has(w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) || palabras[0] || '';
    return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : '';
  }
  // Vivo, se publica solo qué es cada cosa; derrotado (vida 0), los nombres de verdad. El arma natural (es su cuerpo) se ve siempre.
  // Lo que va en las manos (2026-10-17, dueño: «las varitas, los báculos, las armas especiales son armas, no son equipo; lo mismo los orbes…
  // lo que tiene en las manos son las armas y los escudos»): armas (también varitas y báculos), escudos, orbes y talismanes.
  const enLasManos = it => /^(arma_|escudo_)/.test(String((it && it.tipoItem) || ''));
  // 💀 El radio del aura espeluznante (la Calavera con vela, 2026-10-18): lo más grande de lo que tiene equipado.
  // 💀 El aura espeluznante (el radio): de la Calavera con vela del equipo o de una pasiva propia con su efecto (dueño 2026-10-18: El ocultista).
  // 🚩 Un estandarte puede dar varios bonos (2026-11-10, el Estandarte de la vanguardia: +1 Defensa y +1 PdG): `mods` [{stat, val}]; sin `mods`,
  // el `stat`/`val` de siempre. → {stat, val, mods} (stat/val = el primero, para lo viejo que lee uno solo).
  const estandarteMods = e => {
    const mods = (Array.isArray(e && e.mods) && e.mods.length ? e.mods : [{stat: e && e.stat, val: e && e.val}])
      .filter(m => m && m.stat).map(m => ({stat: String(m.stat), val: num(m.val)}));
    return {stat: mods[0] ? mods[0].stat : '', val: mods[0] ? mods[0].val : 0, mods};
  };
  // 🚩 Los estandartes de un creep (los aliados cerca, con el bono): de su equipo y de sus pasivas (dueño 2026-10-18: el Kobold hongero, rango 2).
  // `rango`: hasta cuántas casillas llega (sin él, 1: al lado). → [{stat, val, rango, nombre}].
  const estandartes = sc => [...Combatiente.equipoPuesto(sc), ...(Array.isArray(sc && sc.pasivas) ? sc.pasivas : [])]
    .filter(x => x && x.estandarte && (x.estandarte.stat || Array.isArray(x.estandarte.mods)))
    .map(x => ({...estandarteMods(x.estandarte), rango: Math.max(1, Math.round(num(x.estandarte.rango)) || 1), nombre: String(x.nombre || '').slice(0, 40)}));
  const auraMiedo = sc => [...Combatiente.equipoPuesto(sc), ...(Array.isArray(sc && sc.pasivas) ? sc.pasivas : [])]
    .reduce((a, it) => Math.max(a, num(it && it.auraMiedo)), 0);
  // 🔮 Un talismán de su equipo (2026-10-18): lo más grande de ese campo (`espejito`, `relicario`).
  const talisman = (sc, campo) => Combatiente.equipoPuesto(sc).reduce((a, it) => Math.max(a, num(it && it[campo])), 0);
  /* ✨ Las armas especiales que tiene puestas (varitas, báculos: un ítem con `especial`; 2026-10-28, dueño: «el sistema sigue sin entender que varitas y
     báculos son armas especiales»): las muestran como armas la ficha del creep, el asistente y el Resumen, y con una no está «sin nada en la mano». */
  const especialesEnMano = sc => Combatiente.equipoPuesto(sc).filter(it => it && it.especial);
  // Lo que pega una, en corto: «✨ 1d6 + 2 arcano» (el dado del hechizo, lo que suma del Efecto especial y el tipo de daño).
  function especialDanoTxt(sc, it){
    const e = (it && it.especial) || {}, d = String(e.dano || '').trim(), tipo = String((e.duelo && e.duelo.tipoDano) || '').toLowerCase();
    const mas = e.sumaEspecial ? Combatiente.sumaEspecialDe(statValor(sc, 'dmgesp'), e.sumaEspecial) : 0;
    return `✨ ${d || 'especial'}${mas ? ` + ${mas}` : ''}${d && tipo ? ' ' + tipo : ''}`;
  }
  // Sin arma y sin una especial: lo único que le queda es pegar con las manos vacías.
  const sinNadaEnMano = sc => Combatiente.sinArmaEnMano(sc) && !especialesEnMano(sc).length;
  // ✨ La luz que lleva encima y la visión de más (2026-12-18, el Gusano de luz): va a lo público (resumen.luz, resumen.visionMas) para que
  // el mapa la dibuje en todas las pantallas (ilumina alrededor y se lo ve en la oscuridad) y la sume a lo que ve el bando del GM.
  function vistaPub(sc){
    const n = st => Math.max(0, Math.min(30, Math.round(Number(modTotal(sc, st)) || 0)));
    return {luz: n('luz'), visionMas: n('vision')};
  }
  function tarjetaPublica(sc){
    const nom = x => String(x || '').trim().slice(0, 60);
    const vivo = num(sc.hp) > 0;
    const ver = x => vivo ? nombreGenerico(x) : nom(x);
    const a = armaDe(sc);
    return {
      armaNombre: a.natural ? nom(a.nombre) : ver(a.nombre),
      armaNatural: a.natural,
      ...(sc.jefe === true ? {jefePuntas: [Combatiente.jefeQuedan(sc), Combatiente.jefeMax(sc)]} : {}),   // 👑 las cargas de la protección = las puntas de la corona (N24)
      jefe: sc.jefe === true,   // 👑 el mapa le pone la corona (vtt-hexgrid/js/174, 2026-12-16)
      sinArma: !!a.sinArma && !especialesEnMano(sc).length,   // ✋ nada en la mano (paso 5): el mapa lo marca en el token (con una varita, no)
      // Lo de las manos (además del arma) va aparte del equipo (2026-10-17): una varita, un escudo, un orbe.
      // 🐾 Lo natural que no es el arma (piel dura, caparazón…) no se nombra (2026-10-26, dueño: «las armaduras simplemente den los efectos, los
      // usuarios no necesitan ver el nombre»): da sus bonos y nada más. El arma natural sí se ve (Garras, Colmillos).
      manosNombres: Combatiente.puestoSinArma(sc).filter(it => enLasManos(it) && !it.natural).map(it => ver(it.nombre)).filter(Boolean).slice(0, 6),
      equipoNombres: Combatiente.puestoSinArma(sc).filter(it => it && !enLasManos(it) && !it.natural).map(it => ver(it.nombre)).filter(Boolean).slice(0, 30),
      notas: String(sc.notas || '').trim().slice(0, 600),
      tipoCriatura: tipoDe(sc).slice(0, 30),   // el tipo de criatura (Matabestias de los arcos, 2026-10-11)
      pasosSilenciosos: num(modTotal(sc, 'pasossilenciosos')) > 0,
      zumbido: num(modTotal(sc, 'zumbido')) > 0,
      asfixia: num(modTotal(sc, 'asfixia')) > 0,   // 🍄 Esporas que asfixian (el Hongo de galería, 2026-12-10, js/161)
      esporas: num(modTotal(sc, 'esporas')) > 0,   // 🍄 Esporas de confusión (el Hongo, 2026-12-09): cada golpe físico, confunde a los rivales pegados (js/161)   // 🐝 Zumbido (el Avispón, 2026-12-09): el mapa abre su Destreza contra la Res.CC de quien queda pegado (js/160)
      masDanoElem: masDanoElemTodos(sc),   // 💍 los anillos elementales (2026-11-10): el +N lo cuenta también la pantalla del jugador golpeado
      // 😈 La Botella con un diablito (2026-11-26, cola: el jugador golpeado por una habilidad del creep veía «te va a entrar 14» y le entraban 16):
      // el +N al daño especial, para que la cuenta del duelo en la pantalla del jugador dé lo mismo que en la del GM (talismanDe, vtt-hexgrid/js/53).
      botella: talisman(sc, 'botella'),
      percepcionAumentada: (sc.pasivas || []).some(p => p && (p.percepcionAumentada || p.poolId === 'percepcion-aumentada' || String(p.nombre || '').trim() === 'Percepción aumentada')),   // 👁 sin punto ciego para el sigilo (js/02, 2026-11-09)   // 👣 (2026-10-15): el mapa de los jugadores no lo hace oír a 3 casilleros
      // 💀 La Calavera con vela (2026-10-18): el aura y el Ef.Esp con que asusta (lo tira la pantalla del jugador que entra, js/52).
      // Siempre se escribe (2026-10-19: si no, al sacarle el aura el documento público seguía con la vieja y el creep seguía asustando).
      auraMiedo: auraMiedo(sc), auraEfEsp: auraMiedo(sc) > 0 ? (v => Number.isFinite(v) ? Math.round(v) : 0)(statValor(sc, 'dmgesp')) : 0,
      // 🚩 Es un estandarte de guerra (2026-10-24, vtt-hexgrid/js/73): su aura y su bonus, para que todas las pantallas lo dibujen (0 = no lo es).
      estandarteRadio: sc.estandarte ? Math.max(0, Math.round(num(sc.estandarte.radio))) : 0,
      estandartePdg: sc.estandarte ? Math.max(0, Math.round(num(sc.estandarte.pdg))) : 0,
      estandarteDano: sc.estandarte ? Math.max(0, Math.round(num(sc.estandarte.dano))) : 0,
      estandarteSilencio: sc.estandarte && sc.estandarte.silencio ? 1 : 0,
      // 🔍 De quién es y con qué se clavó (2026-11-22, P259 (4): «Ver detalle» de los tótems y estandartes, vtt-hexgrid/js/127). '' si no es uno.
      estandarteDe: sc.estandarte ? String(sc.estandarte.deNombre || '').slice(0, 60) : '', estandarteDeId: sc.estandarte ? String(sc.estandarte.de || '').slice(0, 64) : '',
      estandarteCon: sc.estandarte ? String(sc.estandarte.con || '').slice(0, 60) : '',   // 🤐 un Tótem de silencio (2026-10-25): silencia a los rivales del aura
      // ☄ La sombra de el Meteoro que está por caer (2026-10-24, vtt-hexgrid/js/74): dónde y de qué tamaño (radio 0 = ninguna).
      meteoroCol: sc.meteoro ? Math.round(num(sc.meteoro.col)) : 0, meteoroFila: sc.meteoro ? Math.round(num(sc.meteoro.fila)) : 0, meteoroRadio: sc.meteoro ? Math.max(0, Math.round(num(sc.meteoro.radio))) : 0,
      meteoroRayo: sc.meteoro && sc.meteoro.rayo ? 1 : 0,   // ⚡ Llamar al rayo (2026-12-15): un nubarrón en vez de la sombra
    };
  }
  // Alcance de su arma, en casilleros: un arma de rango usa su Rango; una de cuerpo a cuerpo, 1 + lo que le sume a Rango.
  function alcance(sc){
    const a = armaDe(sc);
    if(a.armaDeRango){ const v = statValor(sc, 'rng'); return Number.isNaN(v) ? 0 : Combatiente.alcanceArmaRango(a, v, statValor(sc, 'fue')); }   // la honda: el promedio con la Fuerza
    const bono = a.mods.filter(m => m.stat === 'rng').reduce((a, m) => a + num(m.val), 0);
    return 1 + Math.max(0, Math.round(bono));
  }

  /* ---------- Habilidades: modo y si se pueden usar ---------- */
  function modoHab(h){ return Combatiente.modoHab(h, h && h.duelo && typeof h.duelo === 'object' ? h.duelo : null); }   // la regla común
  // ¿Se puede usar ahora? La regla común (P133): cooldown, No2 y vida (una 📣 manual no cobra nada).
  function bloqueoHab(sc, h){ return Combatiente.bloqueoHab(modoSP(sc) && !(h && h.excavar) ? {...h, cdActual: 0} : h, {modo: modoHab(h), nitros: sc.nitros, costo: costoNitrosHab(sc, h), hp: sc.hp}); }   // (en modo SP no hay cooldown; 🕳 salvo el de Excavar, que es «hasta su próximo turno», 2026-12-11)
  /* 💧 SP para creeps (dueño, 2026-10-20: «que las skills puedan usar SP en vez de cooldown, con un switch, para probar las dos en simultáneo»).
     `sc.modoSP`: sus habilidades cuestan SP (además de sus No2) y no tienen cooldown. Máximo como un personaje: Especial × 3 (+ lo que sume el
     equipo o un estado al stat `sp`); recarga al empezar su turno la mitad del Especial, **nunca menos de 1** (dueño). El SP de una habilidad:
     `h.spCosto` si lo trae; si no, un número en `h.costo`; si no, su cooldown (sin cooldown: 1). `sc.sp` = el que le queda (sin dato: lleno). */
  /* ⏳ Un solo modo (dueño, 2026-12-16: «vamos a probar centralizar los dos modos en modo CD con uso de SP para acelerar el proceso»): todos los
     creeps juegan con cooldown y el SP sirve para apurar una espera (`costoApurar`). `sc.modoSP` se conserva en los datos; para volver a ofrecer
     el modo SP, `SOLO_CD = false`. */
  const SOLO_CD = true;
  const modoSP = sc => !SOLO_CD && !!(sc && sc.modoSP);
  // 💧 Un solo modo (2026-12-16, dueño): los textos de las habilidades dicen «Cuesta 2 No2 y 3 SP, o cooldown 3» (de cuando había dos modos). Al
  // mostrarlos se les saca el SP: «Cuesta 2 No2, cooldown 3». No toca lo guardado (con SOLO_CD en false vuelve el texto de antes).
  function textoSinSP(t){
    if(!SOLO_CD || t == null) return t;
    return String(t)
      .replace(/\s*(?:y|\+)\s*(?:su Especial \+ )?\d+ SP(?: en modo SP)?,? o cooldown/g, ', cooldown')
      .replace(/\b(C|c)uesta (\d+) SP,? o cooldown (\d+)/g, (m, c, sp, cd) => (c === 'C' ? 'Cooldown ' : 'cooldown ') + cd)
      .replace(/\b\d+ SP,? o cooldown/g, 'cooldown')
      .replace(/\s*\((?:con SP|en modo SP)[^)]*\)/g, '');
  }
  function spMax(sc){ return Math.max(0, Math.round(num(statValor(sc, 'esp')) * 3 + num(modTotal(sc, 'sp')))); }
  function spRegen(sc){ return Math.max(1, Math.floor(num(statValor(sc, 'esp')) / 2) + Math.round(num(modTotal(sc, 'spregen')))); }
  // 💧 La barra de SP del token (dueño, 2026-10-29: «cuando un creep tenga modo SP se le vea la barra de SP»): solo el porcentaje, como la vida; null sin modo SP.
  function spPct(sc){ const mx = spMax(sc); return (SOLO_CD || modoSP(sc)) && mx > 0 ? Math.round(Math.max(0, Math.min(1, spActual(sc) / mx)) * 100) : null; }
  function spActual(sc){ return sc && sc.sp !== undefined && sc.sp !== null && sc.sp !== '' ? Math.max(0, num(sc.sp)) : spMax(sc); }
  /* 💧 Apurar una habilidad (−1 de cooldown al empezar el turno) cuesta un SP FIJO según el rol para el que está pensada (dueño, 2026-12-17, P479;
     reemplaza «tanto SP como su Especial», P462). El nivel sale de las etiquetas de rol de la habilidad en el catálogo: **alto** si es solo de los que
     viven del Especial (mago, support, debuffer), **bajo** si es solo de los que casi no lo usan (melee, tanque, asalto, rango), **medio** si mezcla o no
     tiene rol (también una habilidad propia). Base = el Especial de referencia de nivel 1 (alto 12, medio 6); y según el efecto, por su cooldown
     (3 o menos / 4 / 5 o más): alto 9·12·15, medio 5·6·8, bajo 2·3·4 (dueño: «que el bajo sea 2, 3 o 4»). Nunca más que el SP máximo del creep (dueño). */
  const APURAR_COSTO = {alto: [9, 12, 15], medio: [5, 6, 8], bajo: [2, 3, 4]};
  // (las etiquetas de rol del pool, las mismas con las que se midió la lista que vio el dueño: 89 altas, 137 bajas, 10 medias)
  const APURAR_ROL_ESP = ['mago', 'support', 'debuffer', 'summoner', 'invocador'];
  const APURAR_ROL_FIS = ['warrior', 'tanque', 'asalto', 'rango', 'melee', 'choque liviano', 'choque pesado', 'shooter'];
  function nivelApurar(h){
    if(!h) return 'medio';
    if(APURAR_COSTO[h.apurarNivel]) return h.apurarNivel;   // (a mano, si alguna vez hace falta)
    const L = typeof window !== 'undefined' && window.HABILIDADES_CREEP_BASE || [];
    const de = n => n && (L.find(e => e.nombre === n && !e.archivada) || L.find(e => e.nombre === n));
    const e = de(h.nombre) || de(h.nombreOriginal) || de(h.piezaDe);
    const et = e && e.etiquetas || [];
    const esp = et.some(t => APURAR_ROL_ESP.includes(t)), fis = et.some(t => APURAR_ROL_FIS.includes(t));
    return esp && !fis ? 'alto' : fis && !esp ? 'bajo' : 'medio';
  }
  function costoApurar(sc, h){
    const cd = h ? Math.round(num(h.cd)) : 4, col = cd >= 5 ? 2 : cd === 4 ? 1 : 0, c = APURAR_COSTO[nivelApurar(h)][col], mx = spMax(sc);
    return Math.max(1, mx > 0 ? Math.min(c, mx) : c);
  }
  function costoSpHab(sc, h){
    if(h && h.spCosto === 'esp') return Math.max(1, Math.round(num(statValor(sc, 'esp'))));   // cuesta tanto SP como su Especial (2026-10-21, la Bola de fuego; P216)
    { const m = /^esp\+(\d+)$/.exec(String((h && h.spCosto) || '')); if(m) return Math.max(1, Math.round(num(statValor(sc, 'esp')))) + Number(m[1]); }   // su Especial + N (el Misil elemental, 2026-10-25)
    if(h && h.spCosto !== undefined && h.spCosto !== null && h.spCosto !== '' && Number.isFinite(Number(h.spCosto))) return Math.max(0, Math.round(Number(h.spCosto)));
    const c = parseInt(String((h && h.costo) || '').trim(), 10);
    if(Number.isFinite(c) && c > 0) return c;
    const cd = Math.round(num(h && h.cd));
    return cd > 0 ? cd : 1;
  }

  /* ---------- Normalizar un creep guardado ---------- */
  // Estados de creeps guardados antes de los No2: los presets que tocaban
  // Acciones pasan a tocar No2 (solo si el estado no trae ya ese efecto).
  const ESTADOS_NITROS_MIGRAR = {
    Cansado: {mods:[{stat:'nitros', val:-1}]},
    Hypeado: {mods:[{stat:'nitros', val:1}]},
    Exhausto: {forzarNitros:1},
    Stun: {forzarNitros:0},
  };
  // Rellena campos que creeps viejos (guardados antes de una función nueva)
  // pueden no tener, para que el resto del código no se tope con undefined.
  /* El cinturón de un creep (dueño, 2026-10-04: «los creeps vienen por default con 5 ranuras de consumibles, aunque rara vez se usen»): la
     misma regla que un personaje — 1 ranura = 1 unidad, base 5 + las ranuras que le dé su equipo (capcinturon). */
  const BASE_CINTURON = 5;
  // Portapergaminos y ranuras exclusivas (2026-10-05): la cuenta común, Combatiente.ranurasCinturon.
  const opcionesCinturon = sc => ({portapergaminos: num(modTotal(sc, 'portapergaminos')),
    excl: {pocion: num(modTotal(sc, 'ranurapocion')), pergamino: num(modTotal(sc, 'ranurapergamino')), trampa: num(modTotal(sc, 'ranuratrampa')), ankh: num(modTotal(sc, 'ranuraankh'))}});
  const cinturonUsado = sc => Combatiente.ranurasCinturon(sc.cinturon || [], opcionesCinturon(sc));
  const capCinturon = sc => BASE_CINTURON + num(modTotal(sc, 'capcinturon'));
  const cinturonLibre = sc => Math.max(0, capCinturon(sc) - cinturonUsado(sc));
  const cuantasEntran = (sc, it, cuantas) => Combatiente.entranEnCinturon(sc.cinturon || [], it, cuantas, capCinturon(sc), opcionesCinturon(sc));

  function normalizar(sc){
    const crit = Array.isArray(sc.crit) ? sc.crit.map(v=>num(v)) : [];
    while(crit.length < 5) crit.push(0);
    sc.crit = crit.slice(0, 5);
    sc.equipo = Array.isArray(sc.equipo) ? sc.equipo : [];
    // 🔑 Cada pieza con su id (2026-11-05: la Bruja del pantano tenía piezas sin id —vaya a saber de qué carga vieja— y el 🎒 y la × de sus manos no
    // hacían nada, porque buscan la pieza por el id). Se le da uno a la que no lo tenga; queda guardado la próxima vez que se guarde el creep.
    sc.equipo.forEach(it => { if(it && typeof it === 'object' && (it.id === undefined || it.id === null || it.id === '')) it.id = 'eq' + Math.random().toString(36).slice(2, 9); });
    sc.estados = Array.isArray(sc.estados) ? sc.estados : [];
    sc.habilidades = Array.isArray(sc.habilidades) ? sc.habilidades : [];
    Combatiente.pasivasAlDia(sc.pasivas);   // 💨 la Prisa vieja → +5 a Iniciativa (2026-11-20)
    Combatiente.migrarArmasElementales(sc.habilidades);   // 🔥 las cinco Armas elementales de antes → una «Arma elemental» (2026-10-31)
    Combatiente.migrarArmaElementalAzar(sc.habilidades);
    Combatiente.migrarGritoEspeluznante(sc.habilidades);   // 😱 «Grito de pánico» → «Grito espeluznante», con Pánico (2026-11-01)
    Combatiente.migrarAdrenalina(sc.habilidades);   // 💉 la Adrenalina de fábrica vieja (Hypeado) → la del jugador (2026-11-01)   // 🎰 al azar (1 SP) o eligiendo (2 SP) (2026-11-01)
    Combatiente.migrarLuzSanadora(sc.habilidades);   // ☀ Smite y Destello revelador: Luz sanadora; Lanza arcana y Destello revelador, los nombres nuevos (2026-10-31)
    Combatiente.ponerAlDiaItemsFabrica(sc.equipo);
    if(Array.isArray(sc.cinturon)) Combatiente.ponerAlDiaItemsFabrica(sc.cinturon);   // 💤 los consumibles del cinturón (el Gas adormecedor, P295, 2026-11-25)   // 🔄 ítems de fábrica que cambiaron (la Varita del destello, 2026-10-31)
    migrarBarrido(sc);   // 🌀 el Barrido / Coletazo de antes (un área) → un ataque por rival (2026-11-08)
    migrarCooldowns1217(sc);   // ⏱ la revisión de los cooldowns (2026-12-17)
    migrarPielYMisiles(sc);   // 🛡 Piel de hierro +(3 + nivel) y ⏳ los misiles lentos, cooldown 4 (2026-11-03)
    sc.pasivas = Array.isArray(sc.pasivas) ? sc.pasivas : [];   // (2026-10-15)
    if(typeof estadosPresetCreep === 'function') Combatiente.sincronizarEstadosDePasivas(sc.estados, sc.pasivas, estadosPresetCreep());   // la pasiva que da un estado (2026-10-16)
    sc.cinturon = Array.isArray(sc.cinturon) ? sc.cinturon : [];   // consumibles a mano (2026-10-04)
    migrarCreepTipos(sc);
    migrarCreepEspecial(sc);
    migrarHabPdg(sc);
    Combatiente.pasarEquipoVivo(sc);   // 🛡 paso 3: la Defensa y la Res. a crítico del equipo, en vivo (una vez: le resta lo que ya traía sumado)
    if(Array.isArray(sc.estados)) sc.estados = sc.estados.filter(e => !Combatiente.esDesarmado(e));   // ✋ paso 5: Desarmado ya no es un estado (P217)
    // Recompensas (2026-09-20): los creeps viejos no las traen.
    if(typeof sc.mapa !== 'string') sc.mapa = '';   // en qué mapa está (comun/creeps-mapas.js; '' = la Reserva)
    if(sc.tipoCriatura === undefined) sc.tipoCriatura = '';
    if(sc.tipoCriaturaOtro === undefined) sc.tipoCriaturaOtro = '';
    sc.jefe = sc.jefe === true;
    sc.oroBase = Math.max(0, num(sc.oroBase));
    if(!sc.trofeoEspecial || typeof sc.trofeoEspecial !== 'object') sc.trofeoEspecial = {nombre: '', precio: 0};
    // Acciones → No2.
    if(sc.acc !== undefined || sc.accMax !== undefined){
      delete sc.acc;
      delete sc.accMax;
      delete sc.nitros;  // arranca lleno (abajo), aunque la carga haya traído un valor por defecto
      sc.estados.forEach(es => {
        const m = ESTADOS_NITROS_MIGRAR[es.nombre];
        if(!m) return;
        const yaTiene = (es.forzarNitros !== undefined && es.forzarNitros !== '') || (es.mods || []).some(x => x.stat === 'nitros');
        if(yaTiene) return;
        if(m.mods) es.mods = [...(es.mods || []), ...structuredClone(m.mods)];
        if(m.forzarNitros !== undefined) es.forzarNitros = m.forzarNitros;
      });
    }
    // La habilidad Movimiento se quitó: moverse se cobra desde el mapa. Se
    // saca siempre, por si una pestaña con la versión vieja la vuelve a meter.
    sc.habilidades = sc.habilidades.filter(h => h && h.nombre !== 'Movimiento');
    delete sc.sinMovimiento;
    sc.habilidades.forEach(h => {
      if(h.accionesCosto === undefined) return;
      if(h.nitrosCosto === undefined) h.nitrosCosto = h.accionesCosto;
      delete h.accionesCosto;
    });
    if(sc.nitros === undefined || sc.nitros === null) sc.nitros = nitrosMax(sc);
    if(sc.ataquesTurno === undefined) sc.ataquesTurno = 0;
    delete sc.compacto;  // la tarjeta ya no se despliega: se edita en una ventana
    vidaAlDia(sc);   // ❤ la Vida +N del equipo, los estados y las pasivas (2026-11-06)
    return sc;
  }

  /* ---------- Recompensas del creep: oro, arma natural y trofeo (2026-10-02, hoja de ruta A6a) ----------
     Copiado tal cual de gm-toolset/js/02 (tipoDeCreep, oroSugeridoCreep, trofeoDeCreep, dropsResumenCreep…): lo usan GM Tools y
     el «Ver» de un creep (comun/creep-lupa.js), también en el mapa. */
  // demonio, interdimensional y adefesio (dueño, 2026-10-11, con «Contra lo sobrenatural» de los arcos).
  const TIPOS_CRIATURA = ['humano', 'humanoide', 'feérico', 'bestia', 'planta', 'elemental', 'constructo', 'no-muerto', 'alienígena', 'demonio', 'interdimensional', 'adefesio'];
  const TIPOS_CON_ARMA_NATURAL = ['bestia', 'planta', 'elemental', 'alienígena', 'constructo', 'no-muerto', 'demonio', 'interdimensional', 'adefesio'];
  const TIPOITEM_LABEL = {
    arma_1m:'Arma de 1 mano', arma_2m:'Arma de 2 manos',
    escudo_1m:'Escudo 1 mano', escudo_2m:'Escudo 2 manos',
    armadura_blanda:'Armadura blanda', armadura_rigida:'Armadura rígida',
    manos:'Manos (guantes / defensa)', cabeza:'Cabeza', pies:'Pies', piernas:'Piernas',
  };
  // Etiquetas cortas de los stats de un ítem de creep (antes STAT_LABEL_GM de GM Tools).
  const STAT_LABEL = {
    tipo1:'Tipo 4', tipo2:'Tipo 6', tipo3:'Tipo 8', tipo4:'Tipo 10', tipo5:'Tipo 12',
    pdg:'PdG', eva:'Evasión', ini:'Iniciativa', mov:'Mov', parry:'Parry', crit:'Crítico frecuente', critpot:'Crítico potente',
    bonos:'Bonos', rangocasteo:'Rango', accionesmax:'Acciones máx.', nitros:'No2',
    resm:'Res.Mt', resmg:'Res.Esp', rescc:'Res.CC',
    con:'Con', fue:'Fue', agl:'Agi', des:'Des', esp:'Esp',
    // Los que dan las piezas defensivas (2026-10-06: en GM Tools se veían con su nombre interno, «oporahorro +1»).
    dmg:'Dmg', bloqueo:'Bloqueo', pdgopor:'PdG en oportunidad', pdgcontra:'PdG en contraataque', pdgmg:'PdG.Esp', dmgesp:'Ef.Esp',
    percepcion:'Percepción', vision:'Visión', luz:'Luz', sigilo:'Sigilo', spregen:'SP Regen', boticario:'Mano de boticario',
    resfuego:'Res. fuego', reshielo:'Res. hielo', resrayo:'Res. eléctrica', restoxico:'Res. tóxico', resacido:'Res. ácido', resluz:'Res. luz', ressiniestro:'Res. siniestro', armadmg:'Defensa especial', hpregen:'Regeneración de vida',
    pisadaatenta:'Pisada atenta', recuperarse:'Recuperarse rápido (%)', capcinturon:'Ranuras de cinturón', inamovible:'Inamovible (%)', guardian:'Guardián', escolta:'Escolta (a mano)', levantarse:'Levantarse rápido', levitar:'Levitar', suelagruesa:'Suela gruesa', meditar:'Meditar',
    pdgt4:'PdG con punzantes', pdgt6:'PdG con cortantes', pdgt8:'PdG con hachas', pdgt10:'PdG con contundentes', pdgdist:'PdG a distancia', parryt10:'Parry con contundentes', trinchera:'Aguante de trinchera', dmgt4:'Daño con punzantes', oport4:'PdG de oportunidad con punzantes', espaldat4:'PdG por la espalda con punzantes', parryt6:'Parry con cortantes', bloqueot6:'Bloqueo con cortantes', contrat6:'PdG de contraataque con cortantes', ahorrot8:'Hachas: ataques seguidos más baratos', bloqueot8:'Bloqueo con hachas', pdgarco:'PdG con arcos', critpotarco:'Crítico potente con arcos', pdgballesta:'PdG con ballestas', perforaballesta:'Perfora con ballestas', evadisparo:'Evasión contra disparos',
    oporahorro:'Oportunidad: No2 de menos', contraahorro:'Contraataque: No2 de menos', soltarse:'Soltarse', trampaoculta:'Trampas mejor escondidas',
    ahorroespsp:'Primer conjuro: SP de menos', venenista:'Envenenador: stacks de más',
    caracol:'Caparazón del caracol', espejocolores:'Espejito de colores (%)', transmutacion:'Transmutación (%)', pastor:'Pastor', pendulo:'Péndulo', regateo:'Regateo (%)', hambre:'Hambre', hambrepierde:'Hambre: lo que saca', pulsodano:'Puntería certera: daño', focoefesp:'Foco: Ef.Esp', concentra:'Concentración', ecoarcano:'Eco arcano', precisionarc:'Precisión arcana', hechizoveloz:'Hechizo veloz', sangremana:'Sangre por maná', bendicion:'Bendición duradera', aliento:'Escudo de aliento', desborda:'Cura desbordante',
  };
  // Un ítem del catálogo en la forma del equipo de un creep (antes itemParaCreep de GM Tools, js/01): sin id, la Defensa separada de los
  // otros bonos (`def`), sin los campos que un creep no usa. Es la forma de CATALOGO_EQUIPO (GM Tools) y del catálogo del fin del combate.
  // Lo mágico de un ítem (2026-10-05): el hechizo de un arma especial y lo de un orbe. Va igual en el equipo de un creep que en una ficha.
  const TALISMAN_CAMPOS = ['talisman', 'auraMiedo', 'espejito', 'relicario', 'alDanoEspecial', 'botella', 'masDanoElem', 'saltoMas', 'saltoDano', 'estandarte', 'bezoar', 'contrahechizo'];
  function magiaDeItem(it){
    const o = {};
    if(it && it.especial) o.especial = structuredClone(it.especial);
    if(it && it.orbe){ o.orbe = true; if(it.orbeResguardo) o.orbeResguardo = it.orbeResguardo; if(it.orbeSalvaje) o.orbeSalvaje = it.orbeSalvaje === 'domado' ? 'domado' : true; if(it.orbeCustodio) o.orbeCustodio = it.orbeCustodio; }   // (la absorción: solo personajes, que tienen SP)
    // 🔮 Los talismanes (2026-10-18): sus marcas viajan acá para que lleguen por todos los caminos que le equipan algo a un creep (el catálogo de
    // GM Tools, «Poner en el creep», la copia al catálogo), no solo por itemParaCreep (antes se perdían: quedaban los stats y no la mecánica).
    if(it) TALISMAN_CAMPOS.forEach(k => { if(it[k]) o[k] = structuredClone(it[k]); });
    return o;
  }
  // ¿Va en el equipo del creep (y no como su arma)? Todo lo que no es arma, y las armas especiales (2026-10-05: una varita no le cambia el arma).
  const vaAlEquipo = it => !String((it && it.tipoItem) || '').startsWith('arma_') || !!(it && it.especial);
  function itemParaCreep(it){
    const arma = it.tipoItem.startsWith('arma_');
    const o = {nombre: it.nombre, tipoItem: it.tipoItem, tier: it.tier, tipoDado: arma ? (it.tipoDado || 0) : 0, danoFijo: arma ? (it.danoFijo || 0) : 0,
      peso: it.peso || 0, precioCompra: it.precioCompra || 0, def: (it.mods || []).filter(m => m.stat === 'def').reduce((a, m) => a + (Number(m.val) || 0), 0)};
    if(arma && it.danoAmplificado) o.danoAmplificado = it.danoAmplificado;
    if(it.durPorPeso) o.durPorPeso = it.durPorPeso;   // durabilidad de diseño (si no es la de siempre)
    if(it.durExtra) o.durExtra = it.durExtra;         // Resistente / Frágil (2026-10-04)
    if(arma && it.armaDeRango) o.armaDeRango = true;
    if(arma) Object.assign(o, Combatiente.rasgosDeItem(it));   // los rasgos del arma (por la espalda, ignora, sin Parry, firmas…)
    if(arma && (it.efectosGolpe || []).length) o.efectosGolpe = structuredClone(it.efectosGolpe);
    Object.assign(o, magiaDeItem(it));   // ✨ arma especial / 🔮 orbe: viaja tal cual (si la saquean, vuelve a costar SP)
    if(it.tipoItem === 'consumibles'){ o.consumible = true; if(it.curahp) o.curahp = it.curahp; if(it.legacy) o.legacy = true;
      if(it.flecha) o.flecha = structuredClone(it.flecha); }   // la munición (2026-10-19): el botín la reconoce (flechas para el arco, virotes para la ballesta)
    const otros = (it.mods || []).filter(m => m.stat !== 'def');
    if(otros.length) o.mods = structuredClone(otros);
    // 🌵 El estado que da la pieza mientras está puesta (Espinas del Escudo de pinchos, Espejo del Poncho…; 2026-11-08: antes se perdía en un creep).
    ['equipoEstadoNombre', 'equipoEstadoPreset', 'equipoEstadoDetalle', 'equipoEstadoHpTurno'].forEach(k => { if(it[k]) o[k] = it[k]; });
    o.detalle = it.detalle || '';
    if(it.descripcionNarrativa) o.descripcionNarrativa = it.descripcionNarrativa;
    return o;
  }
  function nombreLimpio(sc){ return String(sc.nombre || 'Creep').replace(/\s*\(auditar\)\s*$/i, '').trim(); }
  /* 🧝 Humanos+ (dueño, 2026-12-04, P450): el tipo `humano` se muestra «Humanos+» (humanos, elfos, enanos, alienígenas con idioma, economía y
     gobierno, al tanto de la Federación Galáctica); los humanoides son los primitivos. El valor guardado sigue siendo `humano` (no cambia nada más). */
  const TIPO_NOMBRE = {humano: 'Humanos+'};
  const TIPO_AYUDA = {
    humano: 'Humanos+: humanos, elfos, enanos, especies alienígenas… Tienen idioma, economía y gobierno, y están conectados con la Federación Galáctica (saben que existe).',
    humanoide: 'Humanoides: goblins, kobolds, hombres cabra, ogros, trolls, gigantes… Tienen un idioma, pero son primitivos: solo comercian con la economía del lugar y no saben de la Federación Galáctica.',
    'feérico': 'Feéricos: hadas, duendes… Criaturas mágicas que no se valen de la economía.',
  };
  const tipoNombre = t => TIPO_NOMBRE[t] || t;
  const tipoAyuda = t => TIPO_AYUDA[t] || '';
  function tipoDe(sc){
    return sc.tipoCriatura === 'otros' ? String(sc.tipoCriaturaOtro || '').trim().toLowerCase() : String(sc.tipoCriatura || '');
  }
  /* 💰 El oro va por detrás, según el tipo (dueño, 2026-12-04: «las razas ya vienen configuradas con el oro que dejan»): Humanos+ completo,
     humanoides la mitad, los demás nada; en «otros…» el GM marca «Deja oro» (`sc.dejaOro`) y deja el completo. → 'humano' | 'humanoide' | ''. */
  function tipoOro(sc){
    const t = tipoDe(sc);
    if(t === 'humano' || t === 'humanoide') return t;
    if(t === 'feérico') return 'humanoide';   // 🧚 poco oro: criaturas mágicas que no se valen de la economía (dueño, 2026-12-04)
    return sc.tipoCriatura === 'otros' && sc.dejaOro ? 'humano' : '';
  }
  function oroSugerido(sc){
    const n = Math.max(1, Math.round(num(sc.nivel)) || 1);
    const humano = 5 * n * n + 10 * n;   // 15, 40, 75, 120, 175
    const t = tipoOro(sc);
    let v = 0;
    if(t === 'humano') v = humano;
    else if(t === 'humanoide') v = Math.floor(humano / 2 / 5 + 0.5) * 5;   // la mitad, a múltiplos de 5
    return sc.jefe ? v * 2 : v;
  }
  /* 🐾 Lo natural que lleva (2026-10-26, dueño: «que el trofeo que deja la bestia tenga algún tipo de equivalencia en valor de venta al equipo
     que tuvo»; y el mismo día: «al trofeo le vamos a quitar el valor por nivel: solamente va a ser lo que haya sido el equipo adaptado»): el arma
     natural y las piezas naturales (no lo invocado). `valorNatural(sc, precioDe)` = lo que valdría todo eso en la tienda (precio de compra) y es
     el precio del trofeo: venderlo da lo mismo que vender ese equipo. `precioDe(it)` lo pone quien llama; si no, `CombateFin.precioNatural`
     (el catálogo, o estimado como cualquier pieza propia de un creep: las armas naturales de la biblioteca 🐾) y, sin esa pieza, el precio de
     la pieza o el del ítem del catálogo de fábrica con ese nombre (el del catálogo: `nombreOriginal`, si se renombró al marcarla natural). */
  const nombreBase = x => String(x || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const naturales = sc => (Array.isArray(sc && sc.equipo) ? sc.equipo : []).filter(it => it && it.natural === true && !it.invocadaDe && (it.nombre || it.nombreOriginal));
  function precioDeFabrica(it){
    if(num(it.precioCompra) > 0) return num(it.precioCompra);
    const nb = nombreBase(it.nombreOriginal || it.nombre), arma = /^arma_/.test(String(it.tipoItem || ''));
    const c = typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE.find(i => nombreBase(i.nombre) === nb && (arma ? /^arma_/.test(String(i.tipoItem || '')) : i.tipoItem === it.tipoItem)) : null;
    return c ? num(c.precioCompra) : 0;
  }
  const precioPorDefecto = sc => typeof CombateFin !== 'undefined' && CombateFin.precioNatural ? (it => CombateFin.precioNatural(null, it, sc)) : precioDeFabrica;
  const valorNatural = (sc, precioDe) => naturales(sc).reduce((a, it) => a + Math.max(0, num((precioDe || precioPorDefecto(sc))(it))), 0);
  // El trofeo que suelta al morir (o null). El "especial" reemplaza al automático (y su precio, si tiene uno, también).
  function trofeo(sc, precioDe){
    const esp = sc.trofeoEspecial || {};
    const nombreEsp = String(esp.nombre || '').trim();
    const a = armaDe(sc);
    if(!nombreEsp && !a.natural && !naturales(sc).length) return null;
    const nombre = nombreEsp || (a.natural ? `${a.nombre || 'Arma natural'} de ${nombreLimpio(sc)}` : `Trofeo de ${nombreLimpio(sc)}`);
    const precio = num(esp.precio) > 0 ? num(esp.precio) : valorNatural(sc, precioDe);
    if(!(precio > 0)) return null;   // nada que valga (sin equipo natural ni precio especial): no deja trofeo
    return {nombre, precioCompra: precio, especial: !!nombreEsp, natural: !(num(esp.precio) > 0)};   // natural: su precio es el del equipo natural
  }
  function despojosDePrecio(precioCompra){ return Math.ceil(num(precioCompra) / 4); }   // un cuarto del precio de compra
  /* Drops fijos (2026-10-14, dueño, la Grapa del capataz: «aunque la consuma, quiero que esté entre sus drops»): nombres de ítems del
     catálogo que el creep suelta siempre al morir, además de su arma, su equipo, el trofeo y el consumible al azar (comun/combate-fin.js). */
  const dropsFijos = sc => (Array.isArray(sc && sc.dropsFijos) ? sc.dropsFijos : []).map(n => String(n || '').trim()).filter(Boolean).slice(0, 10);
  /* 🎁 Arquetipos (2026-10-19, dueño: «puede haber creeps que tengan más de un arquetipo»): qué familias de consumibles suelta más
     (comun/combate-fin.js). Se deducen de sus datos —coloca trampas → trampero; arma de rango → tirador; Especial más alto que Fuerza y Destreza,
     o una varita o un foco → mago; si no es mago ni tirador → guerrero— y el GM los cambia en Recompensas (`sc.arquetipos`; vacío = automático). */
  /* (2026-10-20, dueño: «guerrero hace mucha referencia a la clase»): cuatro arquetipos. Choque pesado (va de frente: Fuerza y Constitución),
     choque liviano (Destreza y Agilidad), caster (Especial: magos, supports, debuffers) y rango (arma a distancia, física). Se deducen así: arma de
     rango → rango; Especial más alto que Fuerza, Destreza y Agilidad, o una varita o un foco → caster; si no es ninguno de los dos, cuerpo a
     cuerpo: pesado si Fuerza + Constitución ≥ Destreza + Agilidad, si no liviano. Los nombres viejos (guerrero, mago, tirador, trampero) se leen. */
  const ARQUETIPOS = {pesado: '🛡 Choque pesado', liviano: '🗡 Choque liviano', caster: '✨ Caster', rango: '🏹 Rango'};
  const ARQ_VIEJOS = {guerrero: 'pesado', mago: 'caster', tirador: 'rango', trampero: 'liviano'};
  function arquetiposAuto(sc){
    if(!sc) return ['pesado'];
    const out = [];
    const caster = num(sc.esp) > Math.max(num(sc.fue), num(sc.des), num(sc.agl)) || (sc.equipo || []).some(i => i && (i.especial || /^foco-/.test(String(i.id || ''))));
    const rango = armaDe(sc).armaDeRango;
    if(!caster && !rango) out.push(num(sc.fue) + num(sc.con) >= num(sc.des) + num(sc.agl) ? 'pesado' : 'liviano');
    if(caster) out.push('caster');
    if(rango) out.push('rango');
    return out;
  }
  const arquetiposManual = sc => [...new Set((Array.isArray(sc && sc.arquetipos) ? sc.arquetipos : []).map(a => ARQ_VIEJOS[a] || a).filter(a => ARQUETIPOS[a]))];
  function arquetipos(sc){ const m = arquetiposManual(sc); return m.length ? m : arquetiposAuto(sc); }
  const arquetiposTxt = lista => lista.map(a => ARQUETIPOS[a] || a).join(' + ');
  // o.nombre(nombre, item?) (2026-10-30, dueño: «que cada nombre de ítem listado tenga el hover para ver su detalle»): cómo se escribe cada ítem; o.texto(t),
  // lo demás (GM Tools lo usa para armar HTML con un globo por ítem). Sin `o`, el texto de siempre.
  function dropsResumen(sc, o){
    const N = (o && o.nombre) || (x => x), T = (o && o.texto) || (x => x);
    const partes = [];
    const a = armaDe(sc);
    if(a.nombre && !a.natural) partes.push(`${N(a.nombre, a)} (arma equipable)`);
    Combatiente.equipoSinArma(sc).filter(it => !it.natural).forEach(it => partes.push(`${N(it.nombre, it)} (equipo)`));   // 🐾 lo natural no se suelta (2026-10-14)
    const tr = trofeo(sc);
    if(tr) partes.push(`${T(tr.nombre)} (trofeo${tr.natural ? ', lo que vale su equipo natural' : ''}: compra ${fmt(tr.precioCompra)}, venta ${fmt(tr.precioCompra / 2)}, ${fmt(despojosDePrecio(tr.precioCompra))} despojos)`);
    dropsFijos(sc).forEach(n => partes.push(`${N(n)} (drop fijo)`));
    if(num(sc.oroBase) > 0) partes.push(`${fmt(num(sc.oroBase))} DDE de oro (±20% al final del combate)`);
    if(Array.isArray(sc.consumibleAzar) && sc.consumibleAzar.length) partes.push(`${sc.consumibleAzar.map(n => N(n)).join(', ')} (consumible al azar, en el cinturón: si lo usa, lo suelta seguro; si no, a veces)`);
    if(sc.municionAzar) partes.push(`${N(sc.municionAzar)} (munición al azar, en el cinturón: la suelta seguro)`);
    // 🎒 Lo demás del cinturón (2026-10-28, dueño: «no aparecen los consumibles»): al morir van todos al botín; los que usó, ofrecidos; los que no,
    // los ofrece el GM si quiere (CombateFin.dropDeCreep).
    const azar = new Set(Array.isArray(sc.consumibleAzar) ? sc.consumibleAzar : []);
    const delCinturon = (Array.isArray(sc.cinturon) ? sc.cinturon : []).filter(c => c && c.nombre && !azar.has(c.nombre) && c.nombre !== sc.municionAzar)
      .map(c => `${N(c.nombre, c)}${num(c.unidades) > 1 ? ` ×${fmt(num(c.unidades))}` : ''}`);
    if(delCinturon.length) partes.push(`${delCinturon.join(', ')} (en el cinturón: lo que use, lo suelta; lo que no, si el GM lo ofrece)`);
    else if(['humano', 'humanoide', 'feérico'].includes(tipoDe(sc))) partes.push(`a veces un consumible, según su arquetipo (${arquetiposTxt(arquetipos(sc))})`);
    return partes.length ? partes.join(' · ') : 'nada';
  }

  // 💨 Lo fijo que se suma al resultado de la tirada de Iniciativa (la Prisa: +5), con de dónde sale → {val, de} (2026-11-22).
  function iniFijo(sc){ return Combatiente.iniFijoDe(aportesMod(sc, Combatiente.INI_FIJO)); }
  /* ↺ Resetear un creep (2026-12-18, dueño: «un botón que sea resetear creep, que lo deja como si estuviera recién creado, full vida, sin estados,
     sin modificaciones… quise reciclar algunos creeps que había importado de un mapa anterior… tuve que cargarle manualmente el SP, el HP, alguno
     me olvidé de resetearle los nitros, los cooldowns»). Sobre el creep (lo cambia y lo devuelve): vida, SP y No2 llenos; sin los estados que le
     pusieron (quedan los que vienen con él, marcados «no vence», como el Cuero duro de una bestia); los cooldowns como al empezar un combate (las
     lentas, activas); y se borra lo que anota un combate (ataques del turno, usos y cargas, el oro robado o perdido, la bronca, el golpe o el aguante
     anunciado, el meteoro, ya cobrado). No toca su nombre, nivel, atributos, equipo, habilidades, imagen ni mapa. → cuántos estados le sacó. */
  const RESET_BORRAR = ['ataquesArma', 'armaActiva', 'usosEspecial', 'cargasEsp', 'saqueUsado', 'descargada', 'oroRobado', 'oroPerdido', 'golpeListo',
    'aguanteListo', 'finTurnoEn', 'inicioTurnoClave', 'finTurnoClave', 'emergenciaUsada', 'ultimoPego', 'resguardoTurno', 'meteoro', 'recompensado', 'jefeRota', 'jefeCargas'];
  function resetear(sc){
    if(!sc) return 0;
    const antes = (sc.estados || []).length;
    sc.estados = (sc.estados || []).filter(e => e && e.permanente && !e.jefeUnTurno && !/^sigilo$/i.test(String(e.nombre || '').trim()));
    RESET_BORRAR.forEach(k => { delete sc[k]; });
    sc.ataquesTurno = 0;
    if(sc.bronca && typeof sc.bronca === 'object') sc.bronca = {...sc.bronca, cuenta: 0};
    sc.habilidades = (sc.habilidades || []).map(h => { if(!h || typeof h !== 'object') return h; const x = {...h, cdActual: h.cdArranca ? num(h.cd) : 0}; delete x.unaVezUsada; return x; });
    let n = sc;
    try{ n = normalizar(JSON.parse(JSON.stringify(sc))); }catch(err){}
    sc.hp = num(n.hpMax) || num(sc.hpMax);
    sc.nitros = nitrosMax(n);
    sc.sp = spMax(n);
    return antes - sc.estados.length;
  }
  return {resetear, textoSinSP, iniFijo, defensas, migrarPielYMisiles, migrarCooldowns1217, CD_REV_1217, SOLO_CD, modoSP, spPct, spMax, spRegen, spActual, costoSpHab, costoApurar, nivelApurar, APURAR_COSTO, especialesEnMano, especialDanoTxt, sinNadaEnMano, talisman, auraMiedo, estandartes, estandarteMods, enLasManos, regenPasivas, masDanoElem, masDanoElemTodos, pasivaComprasCreep, BASE_CINTURON, cinturonUsado, capCinturon, cinturonLibre, cuantasEntran, opcionesCinturon, IT2_CREEP, DADOS_ARMA, ESCALA_TIPOS, DERIVED_STATS, STATS_TIRADA_IDS, STAT_LOOKUP, DERIVADOS_POR_ATTR, ATTR_NOMBRE, SLOT_MAP,
    ARQUETIPOS, arquetiposAuto, arquetiposManual, arquetipos, arquetiposTxt, TIPOS_CRIATURA, TIPO_NOMBRE, TIPO_AYUDA, tipoNombre, tipoAyuda, tipoOro, TIPOS_CON_ARMA_NATURAL, TIPOITEM_LABEL, STAT_LABEL, itemParaCreep, magiaDeItem, vaAlEquipo, nombreLimpio, tipoDe, oroSugerido, valorNatural,
    trofeo, despojosDePrecio, dropsResumen, dropsFijos,
    correrTiposTexto, migrarObjTipos, migrarCreepTipos, migrarObjEspecial, migrarHabPdg, migrarCreepEspecial, slotDe,
    danoTxt, fuentesEquipo, modTotal, estadosArmadura, aporteArmadura, defensaEfectiva, armadmgEfectiva, resElemental, critEfectivo, critDeEstados,
    statValor, estadoActivo, aportesMod, origenesMod, conSigno, statOrigenTxt, armadmgOrigenTxt, ataqueTxt, ataqueOrigenTxt,
    defensaOrigenTxt, critOrigenTxt, armaduraOrigenTxt, modsAfectanHp, actualizarHpMaxPorCon, vidaAlDia, vidaEstDe, nitrosMax, actualizarNo2PorAgl,
    costoAtaque, costoAtaqueCon, habAtaque, costoNitrosHab, habPartes, habTextoMesa, costoHabTxt, pesoArma, costoParry, defensa, bloqueoValor, parryValor, parryExtra, pdgExtra, famExtra,
    fuerzaGolpeValor, costoContraataque, costoOportunidad, oportunidadPosible, sinOportunidad, tarjetaPublica, vistaPub, nombreGenerico, presupuesto, presupuestoTxt, presupuestoHtml, alcance, modoHab, bloqueoHab, ESTADOS_NITROS_MIGRAR, normalizar};
})();
