/* =========================================================
   FICHA-BOTONERA — el dibujo de la Botonera de un personaje, fuera de la ficha (paso 4, etapa 3b de
   docs/plan-paso4-etapa3.md, 2026-10-01)
   Lo que antes vivía en ficha-personaje (renderBotonera en js/05 y sus ayudantes de js/02, js/03, js/05 y js/11), movido
   tal cual: arma el HTML de la Botonera (Percepción, Levantarse, Sigilo, Combate, Tiradas de stats, Habilidades,
   Consumibles, Talentos) a partir de la ficha (`S`) y de un contexto, en vez de leerlos de variables globales. Así la
   dibujan igual la ficha y el mapa. No hace nada al tocar los botones: cada pantalla engancha los `data-*` de siempre.
   html(S, o) → {html, nitros, sp, def} (los tres últimos son los textos de las insignias de la cabecera).
   o: {modoMapa: 'combate'|'narrativo', parryArmaPendiente: id del arma/escudo del último Parry (o null), lupa: false
       para no dibujar las 🔍 (por ahora el mapa no tiene la lupa de la ficha)}.
   Necesita comun/combatiente.js, ficha-calculo.js, ficha-combate.js, ficha-habilidades.js, modificadores-tirada.js y
   tiradas.js (formulaParaValor); la 🔍, lupa.js.
   ========================================================= */
const FichaBotonera = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  // Iguales a los de la ficha (el HTML tiene que salir letra por letra igual).
  function fmt(n){ return Number.isInteger(n) ? n : Math.round(n*100)/100; }
  function esc(s){ return String(s??'').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])); }
  const IT2 = () => FichaCalculo.IT2;

  // Stats que no se tiran (no tienen 🎲 en Atributos) y los de resistencia a crítico.
  /* Los stats secundarios que SÍ se tiran (2026-10-05, dueño: «¿en qué momento se puso todo esto como tiradas de stat?»). Antes era al revés —todos
     menos una lista de excluidos— y cada stat nuevo de equipo (ranuras, pasamanos, resistencias elementales, %…) aparecía como tirada en la
     Botonera y como opción de tirada en el editor de habilidades. Ahora es una lista fija, la misma de los creeps (comun/creep-calculo.js,
     STATS_TIRADA_IDS) más los de la caja de Combate (PdG, Eva, Parry, Bloqueo). Un stat nuevo que se tire hay que sumarlo acá a propósito. */
  const STATS_CON_TIRADA_IDS = ['resmg', 'rescc', 'ini', 'percepcion', 'sigilo', 'pdgmg', 'dmgesp', 'resm', 'pdg', 'eva', 'parry', 'bloqueo'];
  const TIPOS_IDS = ['tipo1','tipo2','tipo3','tipo4','tipo5'];

  /* ---------- Recursos ---------- */
  // SP máximo = el calculado (Especial × 3 + bonos) + un ajuste a mano (`S.meta.spMaxExtra`, puede ser negativo).
  function spMaximo(S, c){
    c = c || FichaCalculo.calcular(S);
    if(Number.isNaN(c.final.sp)) return 0;
    return Math.max(0, c.final.sp + num(S.meta.spMaxExtra));
  }
  function nitrosMaximo(S, c){
    c = c || FichaCalculo.calcular(S);
    return Number.isNaN(c.final.nitros) ? 0 : c.final.nitros;
  }

  /* ---------- Percepción, sigilo, sentado ---------- */
  function tienePercepcionAumentada(S){
    return (S.pasivas || []).some(p => p.poolId === 'percepcion-aumentada' || p.percepcionAumentada)
      || (S.efectos || []).some(e => /percepci[oó]n aumentada/i.test(e.nombre || ''))   // el colirio del vidente: estado con turnos
      || (S.inventario || []).some(i => i.equipado && (i.percepcionAumentada || /percepci[oó]n aumentada/i.test(i.equipoEstadoNombre || '')));   // el anillo de percepción aumentada
  }
  const tieneSigilo = S => S.habilidades.some(h => String(h.nombre || '').trim().toLowerCase() === 'sigilo');
  const efectoSigilo = S => S.efectos.find(e => e.activo !== false && String(e.nombre || '').trim().toLowerCase() === 'sigilo');
  const efectoSentado = S => S.efectos.find(e => e.activo !== false && e.sentado);

  /* ---------- Habilidades ---------- */
  function statsConTirada(){ return FichaCalculo.STAT_LIST.filter(s => STATS_CON_TIRADA_IDS.includes(s.id)); }
  function habStatTirable(it){
    const s = it.tiradaStat;
    return !!(s && (FichaCalculo.ATTR_LIST.some(a => a.id === s) || statsConTirada().some(x => x.id === s)));
  }
  function habTieneSegundaTirada(it){ return habStatTirable(it) && !!(it.tiradaExtra || '').trim(); }
  const botonSegundaHab = it => habTieneSegundaTirada(it)
    ? `<button type="button" class="mini" data-danohab="${esc(it.id)}" title="Segunda tirada de la habilidad (daño o efecto): ${esc(String(it.tiradaExtra).trim())}">🎲 ${esc(String(it.tiradaExtra).trim())}</button>` : '';
  // El duelo de una habilidad: el que se le configuró (null = se lo sacaron) o, si nunca se tocó, el de la skill de clase
  // de la que salió (así las que ya estaban en la mochila también lo traen).
  function dueloDe(it){
    if(!it) return null;
    if(it.duelo !== undefined) return it.duelo;
    const base = it.habClaseId && typeof CLASES_SKILLS !== 'undefined' ? CLASES_SKILLS.flatMap(c => c.habilidades).find(h => h.id === it.habClaseId) : null;
    return base && base.duelo ? base.duelo : null;
  }
  const modoHab = h => Combatiente.modoHab(h, h && dueloDe(h));
  const habAutomatizada = h => modoHab(h) !== 'manual';
  // Con costo de Nitros "ATAQUE": lo mismo que un ataque con el arma que se elija al ejecutarla.
  // h.soloRango (2026-10-12, Headshot): solo las armas a distancia.
  function armasParaHabilidad(S, h){
    const armas = FichaCombate.armasEquipadasConDano(S).filter(a => !(h && h.soloRango) || (a.item && a.item.armaDeRango));
    return armas.length ? armas.map(a => ({arma: a.item, mano: a.mano})) : [{arma: null, mano: null}];
  }
  const costoAtaqueNitros = (S, arma) => FichaCombate.costoAtaque(S, arma);
  function costoAtaqueMinimo(S){
    return Math.min(...armasParaHabilidad(S).map(o => costoAtaqueNitros(S, o.arma)));
  }
  function costoAtaqueHabTxt(S){
    const opciones = armasParaHabilidad(S);
    if(opciones.length === 1) return `${fmt(costoAtaqueNitros(S, opciones[0].arma))} No2 (ataque${opciones[0].arma ? ` con ${opciones[0].arma.nombre}` : ' sin arma'})`;
    return `ataque: ${opciones.map(o => `${o.arma.nombre} ${fmt(costoAtaqueNitros(S, o.arma))}`).join(' / ')} No2`;
  }
  // Nitros fijos de una habilidad (0 si son X: se eligen al usarla).
  function costoNitrosHab(S, h, arma){
    const c = Combatiente.costoNitrosHab(h, () => arma === undefined ? costoAtaqueMinimo(S) : costoAtaqueNitros(S, arma), IT2().nitrosHabilidad);
    if(FichaHabilidades.nitrosAtaque(h)) return c;
    return Combatiente.conExtenuado(S.efectos, Math.max(0, c - hechizoVeloz(S, h)));   // + Extenuado (si cuesta «como un ataque», ya viene en el ataque)
  }
  /* ⚡ Hechizo veloz (pasiva del Mago, 2026-12-21, P485): el primer hechizo de cada turno (una habilidad que cuesta SP, que no se cobra «como un
     ataque» ni es un Flash) cuesta ese número de No2 menos. La marca de «ya lo usó» es `S.ataquesArma._hechizo` (se vacía al empezar el turno). */
  const esHechizo = (S, h) => !!h && !FichaHabilidades.nitrosAtaque(h) && !Combatiente.esFlash(h) && (FichaHabilidades.spVariable(h) || num(FichaHabilidades.costoSpDe(S, h)) > 0);
  function hechizoVeloz(S, h){
    if(!S || !esHechizo(S, h) || num((S.ataquesArma || {})._hechizo) > 0 || FichaHabilidades.nitrosVariable(h)) return 0;
    return Math.max(0, Math.round(num(FichaCalculo.calcular(S).final.hechizoveloz)));
  }
  function sinNitrosPara(S, h){
    if(!habAutomatizada(h)) return false;
    // 🕳 Excavar (2026-10-28): meterse cuesta solo `excavarNo2` (1); lo de salir atacando lo revisa al ejecutarla (avisa y deja seguir), no apaga el botón.
    if(h.excavar && h.emerger) return Combatiente.faltaNo2(S.nitros, num(h.excavarNo2 !== undefined ? h.excavarNo2 : 1));
    if(num(h.hpCosto) > 0 && num(S.hp) <= num(h.hpCosto)) return true;
    if(FichaHabilidades.nitrosVariable(h)) return false;
    return Combatiente.faltaNo2(S.nitros, costoNitrosHab(S, h));
  }
  // 💧 Sin SP suficiente (dueño, 2026-10-29: «una habilidad sin SP suficiente se marca en rojo y aún así se deja ejecutar con advertencia previa»).
  const spLibre = S => spMaximo(S) - num(S.spGastado);
  function sinSpPara(S, h){
    if(!habAutomatizada(h) || FichaHabilidades.spVariable(h) || (h.excavar && h.emerger)) return false;   // (Excavar revisa lo suyo al ejecutarla)
    const costo = num(FichaHabilidades.costoSpDe(S, h));
    return costo > 0 && costo > spLibre(S);
  }
  // Lo que cuesta ejecutar una habilidad, para verlo sin abrir la tarjeta. El costo en SP es texto libre.
  function costoHabilidadTxt(S, h){ return costoHabilidadPartes(S, h).map(x => x.txt).join(' · '); }
  /* 🚫 Lo que falta, a la vista (2026-11-05, dueño: «en la botonera aparece el botón ejecutar apagado pero no te dice por qué… el valor que te impide la
     acción debería aparecer en rojo y/o con un "insuficiente" entre paréntesis»): el mismo renglón del costo, con la parte que no alcanza en rojo y
     «(insuficiente: tenés N)». `costoHabilidadFalta` arma el motivo para el cartel del botón. */
  const ROJO_FALTA = 'color:#ff8a80;font-weight:700';
  function costoHabilidadHtml(S, h){
    return costoHabilidadPartes(S, h).map(x => x.falta ? `<span style="${ROJO_FALTA}">${esc(x.txt)} (insuficiente: tenés ${esc(x.falta)})</span>` : esc(x.txt)).join(' · ');
  }
  function costoHabilidadFalta(S, h){
    const f = costoHabilidadPartes(S, h).filter(x => x.falta);
    return f.length ? `No te alcanza: ${f.map(x => `${x.txt} (tenés ${x.falta})`).join(' · ')}` : '';
  }
  function costoHabilidadPartes(S, h){
    if(!habAutomatizada(h)) return [];
    if(h.excavar && h.emerger && !h._costoExcavarAbajo){   // 🕳 los dos tiempos (2026-10-28)
      const arriba = [num(h.excavarNo2 !== undefined ? h.excavarNo2 : 1) ? `${fmt(num(h.excavarNo2 !== undefined ? h.excavarNo2 : 1))} No2` : '', num(h.excavarSp) ? `${fmt(num(h.excavarSp))} SP` : ''].filter(Boolean).join(' y ');
      const fNo2 = Combatiente.faltaNo2(S.nitros, num(h.excavarNo2 !== undefined ? h.excavarNo2 : 1)) ? `${fmt(num(S.nitros))} No2` : '';
      const pz = Combatiente.excavarPiezas(h), tb = h.temblorAbajo;   // 🧩 solo lo que eligió (2026-12-15)
      return [{txt: `meterse: ${arriba || 'sin costo'}`, falta: fNo2}, ...(pz.golpe ? [{txt: `salir atacando: ${costoHabilidadTxt(S, {...h, _costoExcavarAbajo: true})}`}] : []),
        ...(!pz.golpe && pz.temblor && tb ? [{txt: `temblor: ${fmt(num(tb.costo))} SP${tb.flash ? ' (⚡ Flash)' : ''}`}] : []), ...(!pz.golpe ? [{txt: 'salir: sin costo'}] : [])];
    }
    const partes = [], P = (txt, falta) => partes.push({txt, falta: falta || ''});
    const nitros = costoNitrosHab(S, h), tieneNo2 = num(S.nitros);
    const faltaNo2 = !h._costoExcavarAbajo && Combatiente.faltaNo2(tieneNo2, nitros) ? `${fmt(tieneNo2)} No2` : '';
    if(Combatiente.esFlash(h)) P('⚡ Flash (sin No2; el doble en turno ajeno)');   // un Flash nunca cobra No2 (P136)
    else if(FichaHabilidades.nitrosAtaque(h)) P(costoAtaqueHabTxt(S), faltaNo2);
    else if(FichaHabilidades.nitrosVariable(h)) P("X No2");
    else if(nitros || hechizoVeloz(S, h)) P(`${fmt(nitros)} No2${hechizoVeloz(S, h) ? ` (−${fmt(hechizoVeloz(S, h))} por Hechizo veloz)` : ''}`, faltaNo2);
    const costo = String(h.costo || '').trim();
    const faltaSp = !h._costoExcavarAbajo && sinSpPara(S, h) ? `${fmt(Math.max(0, spLibre(S)))} SP` : '';
    const sube = FichaHabilidades.spSube(S, h);   // Enfocado: cada uso seguido cuesta 1 SP más
    const porInv = num(h.costoPorInvocacion) > 0 ? FichaHabilidades.invocacionesActivas(S) : -1;   // 🔥 el Frenesí: +1 SP por invocación activa
    const deStat = FichaHabilidades.spDeStat ? FichaHabilidades.spDeStat(S, h) : 0;   // 🔮 la mitad de tu Especial (el Toque mágico)
    if(deStat) P(`${fmt(FichaHabilidades.costoSpDe(S, h))} SP (la mitad de tu ${h.costoMitadStat === 'esp' ? 'Especial' : h.costoMitadStat})`, faltaSp);
    else if(porInv >= 0) P(`${fmt(FichaHabilidades.costoSpDe(S, h))} SP (${fmt(parseFloat(costo) || 0)} + ${fmt(num(h.costoPorInvocacion))} por cada invocación activa: ${fmt(porInv)})`, faltaSp);
    else if(sube) P(`${fmt(FichaHabilidades.costoSpDe(S, h))} SP (+${fmt(sube)} por usarla seguida)`, faltaSp);
    else if(costo) P(/sp|bono/i.test(costo) ? costo : `${costo} SP`, faltaSp);
    if(FichaHabilidades.hpVariable(h)) P('X HP');
    else if(num(h.hpCosto) > 0) P(`${fmt(num(h.hpCosto))} HP`, num(S.hp) <= num(h.hpCosto) ? `${fmt(num(S.hp))} de vida` : '');
    if(num(h.curaHp) > 0) P(`cura ${fmt(num(h.curaHp))} HP`);
    return partes;
  }

  /* ---------- Parry ---------- */
  function costoParryTxt(S){
    const armas = FichaCombate.armasYEscudosParaParry(S);
    if(!armas.length) return 'no podés parriar sin un arma o escudo equipado';
    // ⚖ Con sobrepeso, +1 No2 (2026-11-11): «2 No2 (1 + 1 por sobrepeso)».
    const c = FichaCalculo.calcular(S), gratis = Combatiente.parryGratis(st => c.final[st], num((S.ataquesArma || {})._parry));
    return armas.map(a => `${a.item.nombre}: ${Combatiente.costoParryTxt(gratis, c.sobrecarga)}`).join(' · ');
  }

  /* ---------- Consumibles ---------- */
  function costoConsumirNitros(key){
    return key === 'cinturon' ? IT2().nitrosConsumirCinturon : IT2().nitrosConsumirMochila;
  }
  // conLupa: en la Botonera la 🔍 va dentro del botón (sin "disabled", que no deja abrirla).
  // 💬 Qué hace, al pasar el mouse (2026-12-17, dueño: «en la botonera, necesitaría poder leer qué hacen los consumibles sólo con hover, ya sea en el
  // botón de consumir o sobre el nombre del ítem»): el mismo globo que el «Ejecutar» de las habilidades (comun/tip-ejecutar.js).
  const tipConsumible = i => typeof TipEjecutar !== 'undefined' ? TipEjecutar.attrs(i.nombre, i.detalle || i.descripcionNarrativa || '', i) : '';
  function consumeButton(i, key, conLupa, lupa, S){
    if(!i.consumible) return '';
    const tip = tipConsumible(i);
    // ☥ El Ankh se consume como un Revive, sobre un aliado caído (dueño, 2026-12-22); en el cinturón, además, se activa solo si el que cae es uno.
    const ankhSolo = i.nombre === 'Ankh de Reencarnación' && key === 'cinturon' ? '<span class="hint">Si caés vos, se activa solo</span>' : '';
    const partes = [];
    if(i.trampaDatos) partes.push('🪤 se coloca en el mapa');
    if(i.curahp) partes.push(`${num(i.curahp)>0?'+':''}${fmt(num(i.curahp))} HP`);
    if(num(i.curaspPct) > 0) partes.push(`${fmt(num(i.curaspPct))}% SP`);
    // 💍 El Anillo del alquimista (2026-10-18): el primero del turno sacado del cinturón no cuesta No2 (comun/ficha-acciones.js, costoDeSacar).
    const alq = S && key === 'cinturon' && (S.meta || {}).alquimistaTurno !== (Number(S.turno) || 1) && (S.inventario || []).some(x => x && x.equipado && x.alquimista && !FichaCalculo.itemRoto(x));
    // 🧪 El saque rápido de pociones (el Cinturón de aprendiz de boticario, 2026-12-17): la primera poción del turno del cinturón tampoco.
    const poc = !alq && S && typeof FichaAcciones !== 'undefined' && FichaAcciones.saquePocionListo && FichaAcciones.saquePocionListo(S, key, i);
    partes.push(alq ? '0 No2 💍' : poc ? '0 No2 🧪' : `-${S ? Combatiente.conExtenuado(S.efectos, costoConsumirNitros(key)) : costoConsumirNitros(key)} No2`);   // + Extenuado
    const agotado = num(i.unidades) <= 0;
    if(conLupa){
      return `<button class="consume-btn con-lupa${agotado ? " sin-recursos" : ""}" ${tip} data-consume="${i.id}"${agotado ? ' aria-disabled="true"' : ""}>
      Consumir <span class="consume-fx">(${partes.join(" · ")})</span>${lupa(`cons:${key}:${i.id}`, "en-boton")}
    </button>${ankhSolo}`;
    }
    return `<button class="consume-btn" ${tip} data-consume="${i.id}" ${agotado?"disabled":""}>
    Consumir <span class="consume-fx">(${partes.join(" · ")})</span>
  </button>`;
  }

  /* ---------- Talentos (habilidades sociales) e Inteligencia ---------- */
  function inteligenciaAuto(S){
    const nivel = Math.max(1, num(S.meta.nivel) || 1);
    return 6 + 3 * (nivel - 1);
  }
  function inteligenciaManual(S){
    const m = S.meta.inteligenciaManual;
    return (m !== null && m !== undefined && m !== '' && Number.isFinite(Number(m))) ? Number(m) : null;
  }
  function inteligenciaValor(S){
    const m = inteligenciaManual(S);
    return m !== null ? m : inteligenciaAuto(S);
  }
  function inteligenciaBudget(S){
    const total = inteligenciaValor(S);
    const gastado = S.sociales.reduce((a, x) => a + Math.max(0, num(x.puntosInt)), 0);
    return {total, gastado, resto: total - gastado};
  }
  function nivelSocial(i){ return Math.max(0, num(i.puntosInt)) + Math.max(0, num(i.nivelExtra)); }
  function dadoCarasSocial(i){ return nivelSocial(i) * 2; }
  function nivelSocialTxt(i){
    const n = nivelSocial(i);
    const caras = dadoCarasSocial(i);
    return `Nivel ${fmt(n)}${caras ? ` · d${fmt(caras)}` : ''}`;
  }
  function tiradaSocialTxt(S, i){
    const caras = dadoCarasSocial(i);
    return `Tira ${caras ? `1d${caras} + ` : ''}Inteligencia sin invertir (${fmt(inteligenciaBudget(S).resto)})`;
  }
  /* 🐺 Transformado (dueño, 2026-12-14: «primero debe aparecer "transformar", con el botón que en vez de decir "ejecutar" diga "volver a la normalidad";
     de esa habilidad se debe desprender como ramificada la skill que viene asociada a la transformación. El resto de habilidades deben aparecer como
     opacas, dando a entender que no están habilitadas»). Opacas pero tocables: siguen avisando y dejando seguir (FichaAcciones, la mesa decide). */
  const transformadoYa = S => typeof Transformacion !== 'undefined' && !!Transformacion.activo && Transformacion.activo(S);
  function habsEnOrden(S){
    const habs = S.habilidades || [];
    if(!transformadoYa(S)) return habs;
    const tr = habs.filter(h => h && h.transformacion), deF = h => !!(h && (h.deForma || (Transformacion.esDeForma && Transformacion.esDeForma(h)))), forma = habs.filter(h => deF(h) && !h.transformacion);
    return [...tr, ...forma, ...habs.filter(h => h && !h.transformacion && !deF(h))];
  }
  function formaFila(S, i){
    const nada = {estilo: '', titulo: '', rama: '', volver: false};
    if(!i || !transformadoYa(S)) return nada;
    if(i.transformacion) return {...nada, volver: true};
    if(i.deForma || (Transformacion.esDeForma && Transformacion.esDeForma(i))) return {...nada, estilo: ' style="margin-left:22px;border-left:2px solid rgba(201,162,39,.55)"', rama: '<span style="opacity:.7">↳ </span>'};
    return {...nada, estilo: ' style="opacity:.42"', titulo: ' title="Estás transformado: en esta forma no usás tus otras habilidades (si la tocás, te avisa y la mesa decide)"'};
  }
  // Fila de una habilidad social en la Botonera: nivel/dado a la izquierda, Ejecutar (con su 🔍) a la derecha.
  function filaSocialBotonera(S, i, lupa){
    return `<div class="cat-row bot-fila">
    <div class="bot-fila-info">
      <div class="cat-nombre">${esc(i.nombre)}</div>
      <div class="bot-fila-costo" title="${esc(tiradaSocialTxt(S, i))}">${esc(nivelSocialTxt(i))}</div>
    </div>
    <div class="bot-fila-btns">
      <button class="mini" data-view="sociales:${i.id}">Ver</button>
      <button class="ejecutar-btn con-lupa" data-tirarsocial="${i.id}">Ejecutar${lupa(`social:${i.id}`, "en-boton")}</button>
    </div>
  </div>`;
  }

  /* ---------- Tiradas de la Botonera (paso 4, etapa 3c, 2026-10-01) ----------
     Las arma cualquiera que tenga los datos del personaje (la ficha, o el mapa con la Botonera nueva) y después las publica
     a su manera. Devuelven {origen, r} (r: lo que va a la Mesa) o {error}. */
  // Un stat (no la Evasión, que lleva el cartel de sobrepeso de la ficha): la tirada del motor común (Afortunado, mitades).
  function tiradaStat(S, statId){
    const c = FichaCalculo.calcular(S);
    const nombre = FichaCalculo.STAT_LABEL[statId] || statId, valor = c.final[statId];
    let r = Combatiente.tirarStat(valor, S.efectos, statId, {extra: undefined});   // en 0 o negativo: el valor, sin dados
    if(r && statId === 'ini') r = Combatiente.conIniFijo(r, FichaCalculo.iniFijo(S, c));   // 💨 la Prisa: +5 fijo al resultado (2026-11-22)
    if(r && statId === 'ini') r = Combatiente.conSobrepesoIni(r, c.sobrecarga);   // ⚖ el sobrepeso resta a la Iniciativa (2026-11-23, P312)
    return r ? {origen: nombre, r} : {error: `${nombre}: ${fmt(num(valor))} no se puede tirar con dados reales`};
  }
  // Percepción (de Destreza): con Percepción aumentada, cada dado sube un escalón (d6 → d8, d8 → d10…). azar: para las pruebas.
  const PERCEPCION_DADO_SUBE = {2: 4, 3: 4, 4: 6, 6: 8, 8: 10, 10: 12, 12: 20, 20: 20};
  // La tirada a partir del valor (2026-10-02: la usa también el mapa, con el valor que publica la ficha, para «algo está fuera de lugar», P145).
  function tiradaPercepcionValor(valor, mejor, azar){
    azar = azar || Math.random;
    const f = formulaParaValor(valor);
    if(!f) return null;
    const combo = f.combo.map(d => mejor ? (PERCEPCION_DADO_SUBE[d] || d) : d);
    const rolls = combo.map(d => 1 + Math.floor(azar() * d));
    const cuenta = {};
    combo.forEach(d => { cuenta[d] = (cuenta[d] || 0) + 1; });
    const formula = Object.keys(cuenta).map(Number).sort((a, b) => a - b).map(d => `${cuenta[d]}d${d}`).join('+') + (f.mod ? `+${f.mod}` : '');
    return {formula, rolls, mod: f.mod, total: rolls.reduce((a, b) => a + b, 0) + f.mod};
  }
  function tiradaPercepcion(S, azar){
    const valor = FichaCalculo.calcular(S).final.percepcion;
    const mejor = tienePercepcionAumentada(S);
    const r = tiradaPercepcionValor(valor, mejor, azar);
    if(!r) return {error: `Percepción: ${fmt(num(valor))} no se puede tirar con dados reales`};
    return {origen: mejor ? 'Percepción (aumentada)' : 'Percepción', r};
  }

  /* ---------- La Botonera ---------- */
  // 📝 El texto vigente de una habilidad de personaje (2026-11-09, dueño: los Pedos Tóxicos cambiaron y la copia de Larry seguía con el texto viejo
  // en el globo de «Ejecutar» y en «Ver»). Una copia que vino del pool (`habClaseId`) ya se pone al día sola (FichaGuardado.migrarHabsDeClase). Las
  // copias hechas a mano que el juego reconoce POR EL NOMBRE para su comportamiento (Combatiente.zonaDeHab) muestran también el texto del pool, para
  // que lo que se lee coincida con lo que hace. Solo las de esta lista: el resto de lo escrito a mano se respeta tal cual.
  const HAB_POR_NOMBRE = [{re: /^pedos t[oó]xicos$/i, id: 'custom-pedos-toxicos'}];
  function habDelPool(id){
    const pools = [...(typeof CLASES_SKILLS !== 'undefined' ? CLASES_SKILLS.flatMap(c => (c && c.habilidades) || []) : []),
      ...(typeof SKILLS_CUSTOM !== 'undefined' ? SKILLS_CUSTOM : [])];
    return pools.find(b => b && b.id === id) || null;
  }
  function detalleVigente(h){
    if(!h) return '';
    const propio = h.detalle || h.descripcion || '';
    if(h.habClaseId) return propio;
    const m = HAB_POR_NOMBRE.find(x => x.re.test(String(h.nombre || '').trim()));
    const b = m ? habDelPool(m.id) : null;
    return b && b.detalle ? b.detalle : propio;
  }
  function html(S, o){
    o = o || {};
    const modoMapa = o.modoMapa || 'combate';
    const parryArmaPendiente = o.parryArmaPendiente || null;
    const lupaBotonHtml = (clave, cls) => o.lupa === false || typeof window.lupaBotonHtml !== 'function' ? '' : window.lupaBotonHtml(clave, cls);
    const c = FichaCalculo.calcular(S);
    let html = '';

    const badgeNitros = `No2 ${fmt(num(S.nitros))}/${fmt(nitrosMaximo(S, c))}`;
    const spMax = spMaximo(S, c);
    const badgeSp = `SP ${fmt(spMax - num(S.spGastado))}/${fmt(spMax)}`;
    const badgeDef = `Def ${Number.isNaN(c.final.def) ? '?' : fmt(c.final.def)} · Def.Esp ${Number.isNaN(c.final.armadmg) ? '?' : fmt(c.final.armadmg || 0)}`;   // las dos juntas (dueño, 2026-10-12)

    // Habilidades sociales: arriba de todo en modo narrativo, al final (con el resto de las habilidades) en modo combate —
    // según lo que publique el mapa (modoMapa; 'combate' si todavía no se sabe).
    const socialesHtml = `<div class="botonera-caja">
    <div class="cat-grouphead botonera-caja-head" style="margin-top:0"><button type="button" class="colapsar-btn" data-colapsar="botonera-sociales" title="Contraer/expandir">👁</button><span>Talentos</span></div>
    <div class="botonera-list-grid">
      ${S.sociales.length ? S.sociales.map(i => filaSocialBotonera(S, i, lupaBotonHtml)).join('') : `<div class="hint">Sin talentos cargados.</div>`}
    </div>
  </div>`;
    if(modoMapa === 'narrativo') html += socialesHtml;

    // PdG, Eva, Parry y Bloqueo van también acá, sueltos (N14, dueño, 2026-12-23): sin costo ni duelo (ModTirada.elegirSuelta pregunta con dos armas). La
    // Defensa especial (no se tira) va con la Defensa, en los valores de Combate (2026-10-02).
    // Los 5 principales (Con, Fue, Agi, Des, Esp) van siempre, igual que en el contenedor de Atributos.
    const STATS_REDUNDANTES_COMBATE = ['armadmg'];
    const statsRollables = [
      ...FichaCalculo.ATTR_LIST,
      ...statsConTirada().filter(s => !STATS_REDUNDANTES_COMBATE.includes(s.id)),
    ];
    const fCombate = FichaCombate.formulasCombate(S);
    // Parry y Bloqueo solo con un arma o un escudo equipado (regla del dueño, 2026-09-30): sin eso quedan apagados.
    const armasParry = FichaCombate.armasYEscudosParaParry(S);
    const sinDefArma = !armasParry.length;
    // El Bloqueo solo existe después de un Parry, con esa misma arma o escudo (regla del dueño, 2026-09-30).
    const armaBloqueo = parryArmaPendiente ? S.inventario.find(x => x.id === parryArmaPendiente && x.equipado) || null : null;
    // Aunque todavía no se pueda tirar, se ve QUÉ tirarías con cada arma o escudo, para decidir entre Parry y Evasión.
    const fBloq = it => (formulaParaValor(FichaCombate.bloqueoValor(S, it)) || {}).formula || '';
    const bloqueoPrevio = armaBloqueo ? fBloq(armaBloqueo)
      : (() => { const l = FichaCombate.armasYEscudosParaParry(S); return l.length === 1 ? fBloq(l[0].item) : l.map(a => `${a.item.nombre} ${fBloq(a.item)}`).join(' · '); })();
    // El Parry también se muestra por arma o escudo: cada uno suma solo sus propios bonos a Parry (P129).
    const fParryIt = it => { const f = formulaParaValor(FichaCombate.statParaArma(S, 'parry', it)); return f ? f.formula + ' ÷2'.repeat(Combatiente.mitadesDeTirada(S.efectos, 'parry')) : ''; };
    const parryPrevio = (() => { const l = FichaCombate.armasYEscudosParaParry(S); return l.length === 1 ? fParryIt(l[0].item) : l.map(a => `${a.item.nombre} ${fParryIt(a.item)}`).join(' · '); })();
    // Con dos armas, Atacar y Daño se desdoblan: uno por arma.
    const armasBotonera = FichaCombate.armasEquipadasConDano(S);
    // Estados alterados que modifican cada tirada: el botón se pinta de verde/rojo y dice cuáles (comun/modificadores-tirada.js).
    const mtEva = ModTirada.tile(S.efectos, 'eva'), mtParry = ModTirada.tile(S.efectos, 'parry'), mtBloqueo = ModTirada.tile(S.efectos, 'bloqueo');

    // Percepción: tirada de Destreza (con dado más alto si tiene la pasiva Percepción aumentada).
    // (2026-10-18, dueño: abajo de la caja de las Tiradas de stats; se arma acá y se pone allá)
    const btnPercepcion = `<div style="margin-top:8px"><button type="button" class="ejecutar-btn" data-botoneraaccion="percepcion" style="width:100%" title="Tirada de percepción: tu Destreza${tienePercepcionAumentada(S) ? ', con un dado más alto (Percepción aumentada)' : ''}">🔎 Tirar percepción${tienePercepcionAumentada(S) ? ' · dado más alto' : ''}</button></div>`;

    // Sentado: levantarse cuesta 1 No2.
    if(efectoSentado(S)){
      const falta = Combatiente.faltaNo2(S.nitros, Math.max(0, num(IT2().nitrosLevantarse) - num(c.final.levantarse)));
      html += `<div class="botonera-caja" style="margin-bottom:8px"><button class="ejecutar-btn${falta ? ' sin-recursos' : ''}" data-levantarse="1" style="width:100%" ${falta ? 'aria-disabled="true" title="No te alcanzan los Nitros"' : ''}>🧍 Levantarse · ${fmt(num(IT2().nitrosLevantarse))} No2</button></div>`;
    }

    // Las armas en el piso al lado (el mapa las pasa, 2026-10-07): las levanta cualquiera, 1 No2 cada una.
    (o.armasCerca || []).forEach(a => {
      const falta = num(S.nitros) < Combatiente.COSTO_LEVANTAR_ARMA;
      html += `<div class="botonera-caja" style="margin-bottom:8px"><button class="ejecutar-btn${falta ? ' sin-recursos' : ''}" data-levantararma="${esc(a.id)}" style="width:100%">🗡️ Levantar ${esc(a.nombre)}${a.propia ? ' (la tuya)' : ''} · ${fmt(Combatiente.COSTO_LEVANTAR_ARMA)} No2</button></div>`;
    });
    // 🤝 Ayudar a un aliado atrapado al lado (2026-10-20, la Red Nerubian): 1 No2 y tu propia tirada (el mapa los pasa, js/54).
    (o.atrapadosCerca || []).forEach(a => {
      const falta = Combatiente.faltaNo2(S.nitros, a.no2);
      html += `<div class="botonera-caja" style="margin-bottom:8px"><button class="ejecutar-btn${falta ? ' sin-recursos' : ''}" data-ayudarsoltar="${esc(a.tokenId)}" style="width:100%" title="${esc(`${a.nombre} está atrapado (${a.est}): tirás tu ${a.etq} contra ${a.dif}; si llegás, se suelta. Cuesta ${a.no2} No2 aunque no lo logres.`)}">🤝 Ayudar a soltar a ${esc(a.nombre)} · ${esc(a.etq)} contra ${fmt(a.dif)} · ${fmt(a.no2)} No2</button></div>`;
    });
    // Soltarse (2026-10-03): un estado que dejó una trampa de Atrapar; el botón dice qué tira y cuánto cuesta.
    const soltable = Combatiente.estadoZafable(S.efectos);
    if(soltable){   // (N39: también lo que trae su tirada gratis al empezar el turno, para volver a intentar)
      const s = Combatiente.soltarPago(soltable), espera = Combatiente.soltarEspera(soltable), falta = !!espera || Combatiente.faltaNo2(S.nitros, s.no2);
      html += `<div class="botonera-caja" style="margin-bottom:8px"><button class="ejecutar-btn${falta ? ' sin-recursos' : ''}" data-soltarse="1" style="width:100%" title="${esc(espera || `${soltable.nombre}: tirás ${Combatiente.soltarTira(s)} contra ${s.dif}; si llegás, te soltás. Cuesta ${s.no2} No2 aunque no lo logres; cada intento más en el turno, −1 y 1 No2 más.`)}"${falta ? ' aria-disabled="true"' : ''}>${esc(espera ? '🔓 Soltarse · desde tu próximo turno' : Combatiente.textoSoltarse(soltable))}</button></div>`;
    }

    // Sigilo: botón directo para quien tiene la habilidad.
    if(tieneSigilo(S)){
      const dentro = !!efectoSigilo(S);
      const falta = !dentro && Combatiente.faltaNo2(S.nitros, num(IT2().nitrosSigilo));
      html += `<div class="botonera-caja" style="margin-bottom:8px"><button class="ejecutar-btn${dentro ? ' usada' : ''}${falta ? ' sin-recursos' : ''}" data-sigilo="1" style="width:100%" ${falta ? 'aria-disabled="true" title="No te alcanzan los Nitros"' : ''}>🕶 ${dentro ? 'Salir del sigilo' : `Entrar en sigilo · ${fmt(num(IT2().nitrosSigilo))} No2`}</button></div>`;
    }

    // 🔮 Los talismanes con un botón (2026-10-18): la Campana de bronce y el Matelisto Taragüí. Los hace el mapa (vtt-hexgrid/js/53).
    const TAL_ACCION = {campana: {icono: '🔔', texto: 'Tocar la campana', costo: '1 No2 · una vez por combate'}, mate: {icono: '🧉', texto: 'Pasar el mate', costo: 'una vez por ronda'}};
    (S.inventario || []).filter(i => i && i.equipado && TAL_ACCION[i.accionTalisman] && !FichaCalculo.itemRoto(i)).forEach(i => {
      const t = TAL_ACCION[i.accionTalisman];
      html += `<div class="botonera-caja" style="margin-bottom:8px"><button type="button" class="ejecutar-btn" data-talisman="${esc(i.id)}" style="width:100%" title="${esc(i.detalle || '')}">${t.icono} ${esc(t.texto)} <span style="opacity:.75;font-size:11px">· ${esc(t.costo)}</span></button></div>`;
    });

    const especiales = typeof FichaAcciones !== 'undefined' && FichaAcciones.armasEspeciales ? FichaAcciones.armasEspeciales(S) : [];   // ✨ armas especiales equipadas
    html += `<div class="botonera-grid botonera-grid-even">
    <div class="botonera-caja">
      <div class="cat-grouphead botonera-caja-head" style="margin-top:0"><button type="button" class="colapsar-btn" data-colapsar="botonera-combate" title="Contraer/expandir">👁</button><span>Combate</span></div>
      <div class="botonera-combate-wrap">
        <div class="botonera-combate-grid">
          ${/* Solo los ataques posibles (dueño, 2026-10-05): a mano limpia, solo si no lleva ninguna arma (ni física ni especial). */ ''}
          ${(armasBotonera.length ? armasBotonera : especiales.length ? [] : [null]).map(a => {
            const arma = a && a.item;
            const nombre = armasBotonera.length > 1 ? ` · ${esc(arma.nombre)}` : '';
            const fPdg = formulaParaValor(FichaCombate.pdgParaArma(S, arma, c).valor);
            const costo = costoAtaqueNitros(S, arma);
            const sinNitros = Combatiente.faltaNo2(S.nitros, costo);
            const mtP = ModTirada.tile(S.efectos, 'pdg');
            return `
          <button type="button" class="botonera-tile${sinNitros ? ' bt-sin-nitros' : ''}${mtP.clase}" data-botoneraaccion="atacar" data-arma="${arma ? arma.id : ''}" title="Atacar${arma ? ` con ${esc(arma.nombre)}` : ''} · ${fmt(costo)} No2${esc(mtP.titulo)}">
            ${lupaBotonHtml(`atacar:${arma ? arma.id : ''}`)}
            <span class="bt-label">Atacar (PdG)${nombre}</span><span class="bt-value bt-value-formula">🎲 ${esc(fPdg ? fPdg.formula : '')}</span>
            <span class="bt-mod">${fmt(costo)} No2${FichaCombate.ataquesConArma(S, arma) ? '' : ' · 1.º ataque'}</span>${mtP.html}
          </button>
          <button type="button" class="botonera-tile" data-botoneraaccion="danio" data-arma="${arma ? arma.id : ''}" title="Daño${arma ? ` · ${esc(arma.nombre)}` : ''}" ${arma ? '' : 'disabled'}>
            ${arma ? lupaBotonHtml(`danio:${arma.id}`) : ''}
            <span class="bt-label">Daño${nombre || ' Arma'}</span><span class="bt-value bt-value-formula">🎲 ${esc(arma ? FichaCombate.armaDanoTxt(arma, FichaCombate.dmgParaArma(S, arma, c)) : 'sin arma equipada')}</span>
          </button>
          ${/* Atacar es siempre un ataque normal (dueño, 2026-10-06): la oportunidad y el contraataque los ofrece el mapa solo; esto, a mano. */ ''}
          <button type="button" class="botonera-tile" data-botoneraaccion="otroataque" data-arma="${arma ? arma.id : ''}" title="A mano, por si el mapa no lo detectó: el ataque de oportunidad se ofrece solo cuando un rival se aleja, y el contraataque después de ganar el Parry y el Bloqueo. Atacar es siempre un ataque normal." style="opacity:.75;min-height:0">
            <span class="bt-label">↪ Oportunidad o contraataque, a mano${nombre}</span>
          </button>`;
          }).join('')}
          ${especiales.map(i => {
            // ✨ Un arma especial (2026-10-05, dueño): se usa desde Atacar, como un ataque más — «¿Qué ataque es?» → Ataque normal → sus reglas.
            const e = i.especial || {}, costo = FichaAcciones.costoEspecialTxt(S, i), falta = Combatiente.faltaNo2(S.nitros, FichaAcciones.costoEspecial(S, i).no2);
            const tipo = e.duelo && e.duelo.tipoDano ? ` ${e.duelo.tipoDano}` : '';
            return `
          <button type="button" class="botonera-tile${falta ? ' bt-sin-nitros' : ''}${e.flash ? ' bt-flash' : ''}" data-botoneraaccion="atacar" data-arma="${i.id}" title="Atacar con ${esc(i.nombre)} (arma especial) · ${esc(costo)}${e.flash ? ' · ⚡ Flash: se puede usar en turno ajeno (el SP cuesta el doble)' : ''}${e.unaVezPorTurno ? ' · una vez por turno' : ''}">
            <span class="bt-label">${e.flash ? '⚡' : '✨'} Atacar · ${esc(e.nombre || i.nombre)}</span><span class="bt-value bt-value-formula">${e.dano ? `🎲 ${esc(e.dano)}${esc(tipo)}` : '✨ sin daño'}</span>
            <span class="bt-mod">${esc(costo)}</span>
          </button>
          <button type="button" class="botonera-tile" data-view="inventario:${i._modoDe || i.id}" title="Qué hace ${esc(i.nombre)}">
            <span class="bt-label">Qué hace · ${esc(e.nombre || i.nombre)}</span><span class="bt-value" style="font-size:11px;line-height:1.3;white-space:normal">${esc(FichaAcciones.ataqueEspecialMenu(S, i).que)}</span>
          </button>`;
          }).join('')}
        </div>
        <div class="botonera-combate-grid botonera-combate-bottom">
          <button type="button" class="botonera-tile${mtEva.clase}" data-botoneraaccion="esquivar" title="Esquivar${esc(mtEva.titulo)}">
            ${lupaBotonHtml('stat:eva')}${ModTirada.ayuda('eva')}
            <span class="bt-label">Esquivar (Eva)</span><span class="bt-value bt-value-formula">${Combatiente.stuneado(S.efectos) ? '1 (Stun)' : `🎲 ${esc(fCombate.eva)}`}</span>${mtEva.html}
          </button>
          <button type="button" class="botonera-tile${mtParry.clase}${sinDefArma ? ' bt-sin-nitros' : ''}" data-botoneraaccion="parry" title="${esc(sinDefArma ? Combatiente.SIN_ARMA_DEFENSA : 'Parry con arma o escudo: cuesta 1 No2, 2 con sobrepeso (' + costoParryTxt(S) + ')' + mtParry.titulo)}">
            ${lupaBotonHtml('stat:parry')}${ModTirada.ayuda('parry')}
            <span class="bt-label">Parry</span><span class="bt-value bt-value-formula">${sinDefArma ? 'sin arma ni escudo' : `🎲 ${esc(parryPrevio)}`}</span>${sinDefArma ? '' : mtParry.html}
          </button>
          <button type="button" class="botonera-tile${mtBloqueo.clase}${!armaBloqueo ? ' bt-sin-nitros' : ''}" data-botoneraaccion="bloqueo" title="${esc(sinDefArma ? Combatiente.SIN_ARMA_DEFENSA : !armaBloqueo ? Combatiente.BLOQUEO_SOLO_TRAS_PARRY + ': si ganaste el Parry, aguantás la fuerza del golpe con tu Fuerza + el peso de tu arma o escudo' : `Bloqueo con ${armaBloqueo.nombre} (tras el Parry): tu Bloqueo (de Fuerza) MÁS su peso; esa suma es el dado que tirás` + mtBloqueo.titulo)}">
            ${lupaBotonHtml('stat:bloqueo')}${ModTirada.ayuda('bloqueo')}
            <span class="bt-label">Bloqueo${armaBloqueo ? ` · ${esc(armaBloqueo.nombre)}` : sinDefArma ? '' : ' · tras el Parry'}</span><span class="bt-value bt-value-formula">${sinDefArma ? 'sin arma ni escudo' : `🎲 ${esc(bloqueoPrevio)}`}</span>${sinDefArma ? '' : mtBloqueo.html}
          </button>
          <button type="button" class="botonera-tile" data-botoneraaccion="fuerzagolpe" style="grid-column:1/-1" title="Fuerza del golpe: tu Fuerza + el peso de tu arma; esa suma es el dado. Es tu tirada contra el Bloqueo del defensor cuando gana el Parry.">
            <span class="bt-label">Fuerza del golpe (contra su Bloqueo)</span><span class="bt-value bt-value-formula">🎲 Fue + peso</span>
          </button>
        </div>
        <div class="botonera-valores">
          <div class="botonera-valores-t">Valores (no se tiran)</div>
          <div class="botonera-valores-fila">
            <div class="botonera-tile bt-info" title="Defensa (no se tira)">
              ${lupaBotonHtml('defensa:def')}
              <span class="bt-label">Defensa</span><span class="bt-value">${Number.isNaN(c.final.def) ? '?' : fmt(c.final.def)}</span>
            </div>
            <div class="botonera-tile bt-info" title="Defensa especial: se resta al daño de casteo que ignora la Defensa (no se tira)">
              ${lupaBotonHtml('defensa:armadmg')}
              <span class="bt-label">Def. especial</span><span class="bt-value">${Number.isNaN(c.final.armadmg) ? '?' : fmt(c.final.armadmg || 0)}</span>
            </div>
          </div>
          <div class="botonera-crit">
            <div class="botonera-crit-t">Resistencia a críticos</div>
            <div class="botonera-crit-grid">
              ${TIPOS_IDS.filter(id => id !== 'tipo5').map(id => `
              <div class="botonera-tile bt-info" title="${esc(FichaCalculo.STAT_FULL[id])} (no se tira)">
                ${lupaBotonHtml(`defensa:${id}`)}
                <span class="bt-label">${esc(FichaCalculo.STAT_LABEL[id])}</span><span class="bt-value">${Number.isNaN(c.final[id]) ? '?' : fmt(c.final[id])}</span>
              </div>`).join('')}
            </div>
          </div>
          ${Combatiente.resElementalesHtml(el => c.final['res' + el], el => lupaBotonHtml(`defensa:res${el}`))}
        </div>
      </div>
    </div>
    <div class="botonera-caja">
      <div class="cat-grouphead botonera-caja-head" style="margin-top:0"><button type="button" class="colapsar-btn" data-colapsar="botonera-stats" title="Contraer/expandir">👁</button><span>Tiradas de stats</span></div>
      <div class="botonera-stats-cols">
        ${/* Cada atributo con sus secundarios debajo (dueño, 2026-10-05: «PdG.Esp y Ef.Esp deberían estar abajo de Esp»): una columna por atributo,
             con los que salen de él según FichaCalculo.GRUPOS. */ ''}
        ${FichaCalculo.GRUPOS.map(g => `<div class="botonera-stats-col">${[g, ...g.derived].filter(s => statsRollables.some(x => x.id === s.id)).map(s => {
          const m = c.modTotal[s.id];
          const valCls = m>0 ? 'mod-plus' : m<0 ? 'mod-minus' : '';
          const origins = c.mods[s.id] || [];
          const origenTxt = origins.length===1 ? origins[0].origen : origins.length>1 ? `${origins.length} orígenes` : '';
          const tituloMod = m ? ` — ${m>0?'+':''}${fmt(m)}${origenTxt?` (${esc(origenTxt)})`:''}` : '';
          const fijo = s.id === 'ini' ? FichaCalculo.iniFijo(S, c) : null;   // 💨 la Prisa: +5 al resultado, no al número del dado (2026-11-22)
          const tituloFijo = (fijo && fijo.val ? ` — al tirar, ${fijo.val>0?'+':''}${fmt(fijo.val)} fijo al resultado (${esc(fijo.de)})` : '')
            + (s.id === 'ini' && c.sobrecarga > 0 ? ` — ⚖ sobrepeso: −${fmt(c.sobrecarga)} al resultado` : '');
          return `
          <button type="button" class="botonera-tile" data-tirarstat="${s.id}" title="${esc(s.full || s.label)}${tituloMod}${tituloFijo}">
            ${lupaBotonHtml(`stat:${s.id}`)}
            <span class="bt-label">${esc(s.label)}</span>
            <span class="bt-value ${valCls}">${fmt(c.final[s.id])}</span>
            ${m ? `<span class="bt-mod">${m>0?'+':''}${fmt(m)}</span>` : tituloFijo ? `<span class="bt-mod">🎲${fijo.val>0?'+':''}${fmt(fijo.val)}</span>` : ''}
          </button>`;
        }).join('')}</div>`).join('')}
      </div>
      ${btnPercepcion}
    </div>
  </div>`;

    const consumiblesCinturon = S.cinturon.filter(i => i.consumible && !i.flecha);
    const consumiblesMochila = S.inventario.filter(i => i.consumible && !i.flecha);   // las flechas especiales se disparan desde el carcaj (2026-10-09)
    // ⌨ Los atajos (2026-11-03, dueño): el cuadradito a la izquierda (solo si la pantalla lo pide: el mapa). comun/atajos.js
    const at = o.atajos && typeof Atajos !== 'undefined' ? ((S.meta && S.meta.atajos) || {}) : null;
    const cuadro = (tipo, id) => at ? Atajos.cuadroHtml(at, tipo, id) : '';
    const filaConsumible = (i, key) => `<div class="cat-row bot-fila">
    ${cuadro('cons', key + ':' + i.id)}<div class="bot-fila-info"><div class="cat-nombre" ${tipConsumible(i)}>${esc(i.nombre)}</div></div>
    <div class="bot-fila-btns">
      <button class="mini" data-view="${key}:${i.id}">Ver</button>
      ${consumeButton(i, key, true, lupaBotonHtml, S)}
    </div>
  </div>`;

    if(at) html += `<style>${Atajos.CSS}</style>`;
    html += `<div class="botonera-grid botonera-grid-even">
    <div class="botonera-caja">
      <div class="cat-grouphead botonera-caja-head" style="margin-top:0"><button type="button" class="colapsar-btn" data-colapsar="botonera-habilidades" title="Contraer/expandir">👁</button><span>Habilidades</span></div>
      <div class="botonera-list-grid">
        ${S.habilidades.length ? habsEnOrden(S).map(i => {
          const sinNitros = sinNitrosPara(S, i), sinSp = !sinNitros && sinSpPara(S, i);
          const fm = formaFila(S, i);
          // Nombre y costo a la izquierda; Ver y Ejecutar siempre juntos a la derecha.
          return `<div class="cat-row bot-fila"${fm.estilo}${fm.titulo}>
            ${cuadro('hab', i.id)}<div class="bot-fila-info">
              <div class="cat-nombre">${fm.rama}${esc(i.nombre)}</div>
              ${costoHabilidadTxt(S, i) ? `<div class="bot-fila-costo${sinSp ? ' sin-sp' : ''}" title="${esc(costoHabilidadFalta(S, i) || 'Lo que cuesta ejecutarla')}${sinSp ? ' — te avisa antes y la podés usar igual' : ''}">${costoHabilidadHtml(S, i)}</div>` : ''}
            </div>
            <div class="bot-fila-btns">
              <button class="mini" data-view="habilidades:${i.id}">Ver</button>
              <button class="ejecutar-btn${habAutomatizada(i) ? ' con-lupa' : ''}${sinNitros?" sin-recursos":sinSp?" sin-sp":""}${Combatiente.esFlash(i) ? ' bt-flash' : ''}" data-ejecutar="${i.id}" ${typeof TipEjecutar !== 'undefined' ? TipEjecutar.attrs(i.nombre, detalleVigente(i), i) : ''} ${sinNitros?`aria-disabled="true" title="${esc(costoHabilidadFalta(S, i) || 'No te alcanzan los recursos')}"`:sinSp?'title="No te alcanza el SP: te avisa antes y la podés usar igual"':Combatiente.esFlash(i) ? 'title="⚡ Flash: se puede usar en turno ajeno (cuesta el doble)"' : ''}>${fm.volver ? '🐺 Volver a la normalidad' : habAutomatizada(i) ? 'Ejecutar' + lupaBotonHtml(`habx:${i.id}`, "en-boton") : 'Anunciar'}</button>
              ${botonSegundaHab(i)}
            </div>
          </div>`;
        }).join('') : `<div class="hint">Sin habilidades cargadas.</div>`}
      </div>
    </div>
    <div class="botonera-caja">
      <div class="cat-grouphead botonera-caja-head" style="margin-top:0"><button type="button" class="colapsar-btn" data-colapsar="botonera-consumibles" title="Contraer/expandir">👁</button><span>Consumibles en cinturón</span></div>
      <div class="botonera-list-grid">
        ${consumiblesCinturon.length ? consumiblesCinturon.map(i => filaConsumible(i, 'cinturon')).join('') : `<div class="hint">Sin consumibles en el cinturón.</div>`}
      </div>
    </div>
  </div>`;

    html += `<div class="botonera-caja">
    <div class="cat-grouphead botonera-caja-head" style="margin-top:0"><button type="button" class="colapsar-btn" data-colapsar="botonera-consumibles-mochila" title="Contraer/expandir">👁</button><span>Consumibles en mochila</span></div>
    <div class="botonera-list-grid">
      ${consumiblesMochila.length ? consumiblesMochila.map(i => filaConsumible(i, 'inventario')).join('') : `<div class="hint">Sin consumibles en la mochila.</div>`}
    </div>
  </div>`;

    if(modoMapa !== 'narrativo') html += socialesHtml;

    html += Combatiente.FLASH_CSS;   // el brillo de las habilidades con ⚡ Flash
    return {html, nitros: badgeNitros, sp: badgeSp, def: badgeDef};
  }

  return {esHechizo, hechizoVeloz, costoHabilidadPartes, detalleVigente, HAB_POR_NOMBRE, STATS_CON_TIRADA_IDS, TIPOS_IDS, PERCEPCION_DADO_SUBE, sinSpPara, spLibre, html, tiradaStat, tiradaPercepcion, tiradaPercepcionValor,
    spMaximo, nitrosMaximo, tienePercepcionAumentada, tieneSigilo, efectoSigilo, efectoSentado,
    statsConTirada, habStatTirable, habTieneSegundaTirada, botonSegundaHab, dueloDe, modoHab, habAutomatizada,
    armasParaHabilidad, costoAtaqueMinimo, costoAtaqueHabTxt, costoNitrosHab, sinNitrosPara, costoHabilidadTxt, costoHabilidadHtml, costoHabilidadFalta,
    costoParryTxt, costoConsumirNitros, consumeButton,
    inteligenciaAuto, inteligenciaManual, inteligenciaValor, inteligenciaBudget, nivelSocial, dadoCarasSocial,
    nivelSocialTxt, tiradaSocialTxt, filaSocialBotonera};
})();
