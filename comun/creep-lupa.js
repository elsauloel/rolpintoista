/* =========================================================
   CREEP-LUPA — la 🔍 y el "Ver" de una habilidad de un creep, fuera de GM Tools (paso 4, etapa 4c, tanda 6 de
   docs/plan-paso4-etapa4.md, 2026-10-01)
   Copiado tal cual de gm-toolset (lupaStatCreep, lupaHtmlCreep y lo que arma abrirVerHabAccion en js/03; paraHabHtml en js/05).
   Solo arma el HTML: el cuadro de la 🔍 lo abre comun/lupa.js (cada pantalla define lupaContenido) y la ventana de Ver, cada
   pantalla. Así la ven igual GM Tools y el mapa.
   contenido(sc, clave) → {titulo, html}: clave = "creepId|tipo|ref" (la de los data-lupa de comun/creep-botonera.js).
   verHab(sc, h) → {titulo, html}: la tarjeta de Ver de una habilidad del creep. paraHtml(h): para quién es (🐾 / 🧙).
   stat(sc, statId, o): el desglose de un stat.
   Necesita comun/creep-calculo.js y lupa.js (lupaFila, lupaSeccion, lupaNota, lupaSigno, lupaTirada).
   ========================================================= */
const CreepLupa = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n*100)/100;
  const esc = s => String(s??'').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const K = CreepCalculo;
  const PARA_TXT = {creep: '🐾 Creep · cooldown', jugador: '🧙 Jugador · SP'};

  /* 🔨 Lo que suma la familia del arma (2026-11-20, Maestría en armas pesadas y los guantes): al atacar, el PdG con el Tipo de su arma (pdgt4/6/8/10) o a
     distancia (pdgdist); al parar, el Parry con el Tipo del arma con que para (parryt…, nunca con un escudo). → {filas, extra, pieza}. */
  function familia(sc, statId, ataque){
    const fila = (st, cuando) => K.aportesMod(sc, st).map(a => lupaFila(`${esc(a.nombre)} <span class="lupa-gris">(${a.tipo} · ${esc(K.STAT_LABEL[st] || st)}: ${cuando})</span>`, lupaSigno(a.val))).join('');
    if(statId === 'pdg' && ataque){
      const a = Combatiente.armaEnMano(sc), t = num(a.tipoDado);
      return {filas: ([4, 6, 8, 10].includes(t) ? fila('pdgt' + t, 'con esta arma') : '') + (a.armaDeRango ? fila('pdgdist', 'a distancia') : '') + (Combatiente.statFamilia('pdg', a) ? fila(Combatiente.statFamilia('pdg', a), 'con esta arma') : ''), extra: K.pdgExtra(sc)};
    }
    if(statId === 'parry'){
      const d = K.defensa(sc), st = Combatiente.parryStatDe(Combatiente.piezaDeDefensa(sc, d));
      return {filas: st ? fila(st, `solo al parar con ${d.nombre}`) : '', extra: K.parryExtra(sc), pieza: d ? (d.id || d.nombre) : undefined};
    }
    // ⚔ Las maestrías (2026-11-20): el Bloqueo con la pieza con que bloquea (cortantes, hachas) y, con `statId` = 'maestria' / 'dmgfam', lo demás.
    if(statId === 'bloqueo'){
      const d = K.defensa(sc), pieza = Combatiente.piezaDeDefensa(sc, d), st = Combatiente.statFamilia('bloqueo', pieza);
      return {filas: st ? fila(st, `solo al bloquear con ${d.nombre}`) : '', extra: K.famExtra(sc, 'bloqueo', pieza), pieza: d ? (d.id || d.nombre) : undefined};
    }
    if(statId === 'maestria' || statId === 'dmgfam'){
      const a = Combatiente.armaEnMano(sc);
      return {filas: (statId === 'dmgfam' ? [['dmg', 'con esta arma']] : [['pdgopor', 'solo en un ataque de oportunidad'], ['pdgcontra', 'solo en un contraataque'], ['espalda', 'solo al pegar por la espalda (lo suma el mapa)'], ['dmg', 'al daño de cada golpe'], ['critpot', 'si el golpe es crítico'], ['perfora', 'en cada disparo'], ['ahorro', 'No2 de menos desde el segundo ataque del turno con esta arma'], ['bloqueo', 'al bloquear con esta arma']])
        .map(([cual, cuando]) => Combatiente.statFamilia(cual, a) ? (cual === 'ahorro' ? fila(Combatiente.statFamilia(cual, a), cuando).replace(/\+(\d)/g, '−$1') : fila(Combatiente.statFamilia(cual, a), cuando)) : '').join(''), extra: 0};
    }
    return {filas: '', extra: 0};
  }
  function stat(sc, statId, {sinTirada = false, ataque = false} = {}){
    const d = K.STAT_LOOKUP[statId];
    const attr = d.attr;
    const fam = familia(sc, statId, ataque);
    let h = lupaFila(`${K.ATTR_NOMBRE[attr]} base`, fmt(num(sc[attr])));
    K.aportesMod(sc, attr).forEach(a => { h += lupaFila(`${esc(a.nombre)} <span class="lupa-gris">(${a.tipo} · ${K.ATTR_NOMBRE[attr]})</span>`, lupaSigno(a.val)); });
    if(statId !== attr) K.aportesMod(sc, statId, fam.pieza).forEach(a => { h += lupaFila(`${esc(a.nombre)} <span class="lupa-gris">(${a.tipo} · ${esc(d.label)})</span>`, lupaSigno(a.val)); });
    h += fam.filas;
    if(!fam.filas && !K.aportesMod(sc, attr).length && (statId === attr || !K.aportesMod(sc, statId, fam.pieza).length)) h += lupaFila('<span class="lupa-gris">Sin modificadores</span>', '–');
    if(['pdg', 'pdgmg', 'eva'].includes(statId) && K.estadoActivo(sc, 'mitadPdgEva')) h += lupaFila('Pajaritos <span class="lupa-gris">(al resultado de la tirada: ÷ 2, para abajo, mínimo 1)</span>', '÷ 2');
    if((statId === 'pdg' || statId === 'parry') && K.estadoActivo(sc, 'lisiado')) h += lupaFila('Lisiado <span class="lupa-gris">(al resultado de la tirada: ÷ 2, para abajo, mínimo 1)</span>', '÷ 2');
    if(statId === 'resmg' && sc.jefe) h += lupaFila('Protección de jefe', '+1');
    const valor = K.statValor(sc, statId, fam.pieza) + fam.extra;
    h += lupaFila(esc(d.label), fmt(valor), 'lupa-total');
    let out = lupaSeccion('De dónde sale', h);
    if(sinTirada) return out;
    out += lupaTirada(valor, statId === 'ini' ? K.iniFijo(sc) : null);   // 💨 la Prisa, al resultado (2026-11-22)
    const afortunado = ['pdg', 'parry', 'eva'].includes(statId) && (sc.estados || []).find(e => e.activo !== false && e.afortunado);
    if(afortunado) out += lupaNota(`Ventaja por ${esc(afortunado.nombre)}: se tira dos veces y queda la mejor.`);
    return out;
  }

  function contenido(sc, clave){
    const [, tipo, ref] = clave.split('|');
    if(!sc) return {titulo: '', html: ''};
    const sinCosto = lupaSeccion('Costo', lupaFila('Esta tirada', 'sin costo'));
    if(tipo === 'stat') return {titulo: `${sc.nombre} · ${K.STAT_LOOKUP[ref].label}`, html: stat(sc, ref) + sinCosto};
    if(tipo === 'defensa'){
      // Defensa, Defensa especial y resistencia a crítico: de dónde sale cada número (equipo, base a mano, armadura rota).
      const esDef = ref === 'def', esArmadmg = ref === 'armadmg';
      const i = (esDef || esArmadmg) ? 0 : num(String(ref).replace('tipo', '')) - 1;
      const texto = esDef ? K.defensaOrigenTxt(sc) : esArmadmg ? K.armadmgOrigenTxt(sc) : K.critOrigenTxt(sc, i);
      const titulo = esDef ? 'Defensa' : esArmadmg ? 'Defensa especial' : 'Res. a crítico Tipo ' + (4 + 2 * i);
      const nota = esArmadmg ? 'No se tira: se resta al daño de casteo que ignora la Defensa (Paso 3 del casteo).' : 'No se tira: se resta al daño (Defensa) o baja la chance de un crítico.';
      return {titulo: `${sc.nombre} · ${titulo}`, html: lupaSeccion('De dónde sale', texto.split('\n').map(l => lupaNota(esc(l))).join('')) + lupaNota(nota)};
    }
    if(tipo === 'atacar'){
      const tipoArma = Combatiente.armaEnMano(sc).tipoDado;
      const dosArmas = Combatiente.armasDeMano(sc).length > 1;   // ⚔⚔ con dos armas, la cuenta es por arma (2026-11-03)
      const hechos = Combatiente.ataquesConArmaCreep(sc);
      const costo = K.costoAtaque(sc);
      let h = lupaFila(`Tipo del arma${Combatiente.armaEnMano(sc).nombre ? ` (${esc(Combatiente.armaEnMano(sc).nombre)})` : ''}: d${fmt(tipoArma)}`, fmt(tipoArma));
      h += lupaFila(dosArmas ? 'Ataques con esta arma este turno' : 'Ataques este turno', fmt(hechos));
      h += hechos === 0
        ? lupaFila(`Primer ataque: Tipo ÷ 2${tipoArma % 2 ? ', para arriba' : ''}`, `${fmt(costo)} No2`, 'lupa-total')
        : lupaFila(`Ya atacó: Tipo completo${K.famExtra(sc, 'ahorro') ? ` − ${fmt(K.famExtra(sc, 'ahorro'))} (🪓 Maestría en hachas)` : ''}`, `${fmt(costo)} No2`, 'lupa-total');
      h += lupaFila('No2 disponibles', fmt(num(sc.nitros)), Combatiente.faltaNo2(sc.nitros, costo) ? 'lupa-falta' : '');
      h += lupaNota('El primer ataque del turno cuesta la mitad. Se reinicia en el Mantenimiento.');
      return {titulo: `${sc.nombre} · Atacar`, html: stat(sc, 'pdg', {ataque: true}) + (familia(sc, 'maestria').filas ? lupaSeccion('Maestría con esta arma', familia(sc, 'maestria').filas) : '') + lupaSeccion('Costo', h)};
    }
    if(tipo === 'danio'){
      const dmg = K.statValor(sc, 'dmg');
      let h = lupaFila('Peso del arma (cantidad de dados)', fmt(Combatiente.armaEnMano(sc).peso));
      if(Combatiente.armaEnMano(sc).danoAmplificado > 0) h += lupaFila('Daño amplificado (dados extra)', lupaSigno(Combatiente.armaEnMano(sc).danoAmplificado));
      h += lupaFila('Tipo (caras del dado)', `d${fmt(Combatiente.armaEnMano(sc).tipoDado)}`);
      if(Combatiente.armaEnMano(sc).danoFijo) h += lupaFila('Daño fijo del arma', lupaSigno(Combatiente.armaEnMano(sc).danoFijo));
      h += !Combatiente.armaEnMano(sc).armaDeRango ? lupaFila('Dmg (de Fuerza)', lupaSigno(dmg))   // un arco suma la mitad (Combatiente.dmgDelArma); otra de rango, nada
        : Combatiente.esArco(sc) ? lupaFila('Dmg <span class="lupa-gris">(arco: la mitad, para arriba)</span>', lupaSigno(Combatiente.dmgDelArma(sc, dmg)))
        : Combatiente.esHonda(Combatiente.armaEnMano(sc)) ? lupaFila('Dmg <span class="lupa-gris">(honda: entero)</span>', lupaSigno(dmg))   // 🪨 (2026-12-08)
        : lupaFila('Dmg <span class="lupa-gris">(arma de rango: no suma)</span>', '–', 'lupa-tachado');
      h += familia(sc, 'dmgfam').filas;   // ⚔ la maestría de su arma (punzantes)
      h += lupaFila('Daño', esc(K.danoTxt(sc, dmg)), 'lupa-total');
      let out = lupaSeccion('De dónde sale', h);
      if(!Combatiente.armaEnMano(sc).armaDeRango || Combatiente.esArco(sc)) out += stat(sc, 'dmg', {sinTirada: true}).replace('De dónde sale', 'Dmg (de Fuerza)');
      return {titulo: `${sc.nombre} · Daño${Combatiente.armaEnMano(sc).nombre ? ` (${Combatiente.armaEnMano(sc).nombre})` : ''}`, html: out + sinCosto};
    }
    if(tipo === 'hab'){
      const h0 = (sc.habilidades || []).find(x => x.id === ref);
      if(!h0) return {titulo: '', html: ''};
      const n = K.costoNitrosHab(sc, h0);
      const porDefecto = h0.nitrosCosto === undefined || h0.nitrosCosto === null || h0.nitrosCosto === '';
      let h = lupaFila(K.habAtaque(h0) ? `No2 · como un ataque <span class="lupa-gris">(${num(sc.ataquesTurno) ? "Tipo completo" : "primer ataque, Tipo ÷ 2"})</span>` : porDefecto ? `No2 (por defecto, ${fmt(K.IT2_CREEP.nitrosHabilidad)})` : "No2 de la habilidad", `${fmt(n)} No2`, "lupa-total");
      if(num(h0.cd) > 0) h += lupaFila('Cooldown', `${fmt(num(h0.cd))} turno(s)${num(h0.cdActual) > 0 ? ` · faltan ${fmt(num(h0.cdActual))}` : ''}`);
      h += lupaFila('No2 disponibles', fmt(num(sc.nitros)), Combatiente.faltaNo2(sc.nitros, n) ? 'lupa-falta' : '');
      let out = lupaSeccion('Costo', h);
      if(h0.tiradaStat && K.STAT_LOOKUP[h0.tiradaStat]) out += lupaSeccion("Tirada del stat", lupaFila(esc(K.STAT_LOOKUP[h0.tiradaStat].label), fmt(K.statValor(sc, h0.tiradaStat))));
      if((h0.tiradaExtra || '').trim()) out += lupaSeccion('Tirada', lupaFila('Fórmula de la habilidad', esc(h0.tiradaExtra)));
      return {titulo: `${sc.nombre} · ${h0.nombre || 'Habilidad'}`, html: out};
    }
    return {titulo: '', html: ''};
  }

  function paraHtml(h){
    if(h.para !== 'jugador') return `<div class="hint" style="margin-bottom:6px"><b>${PARA_TXT.creep}</b></div>`;
    return `<div class="hint" style="margin-bottom:6px;color:#e0a040"><b>${PARA_TXT.jugador}</b> — es una habilidad de jugador: paga con SP, que un creep no tiene. Revisale el costo y, si hace falta, ponele cooldown.</div>`;
  }

  // Lo que hace arriba y lo técnico (⚙ / ✋) aparte, en «Detalles técnicos» (2026-10-15, dueño: «está mezclada la info de lo que hace con lo
  // técnico»): la misma pieza que el «Ver» de un ítem o de una habilidad de personaje (ItemCorto.verHtml). La usa también inv-lupa.js.
  function detalleHab(h, vacio){
    if(!h.detalle) return `<div>${esc(vacio)}</div>`;
    if(typeof ItemCorto !== 'undefined') return ItemCorto.verHtml(h, {hab: true});   // la descripción y el cuadro único de detalle (P361)
    return `<div>${typeof Glosario !== 'undefined' ? Glosario.marcar(h.detalle) : esc(h.detalle)}</div>`;
  }
  function verHab(sc, h){
    const costo = K.costoNitrosHab(sc, h);
    const costoTxt = K.costoHabTxt(sc, h);
    const cdTxt = num(h.cd) > 0 ? `${fmt(num(h.cd))} turno(s) de cooldown` : 'Sin cooldown';
    return {titulo: h.nombre || 'Sin nombre', html: `
    ${paraHtml(h)}
    <div class="hint" style="margin-bottom:10px">${esc(costoTxt)} · ${esc(cdTxt)}</div>
    ${detalleHab(h, 'Sin detalle cargado — tocá ✎ en la habilidad para escribir uno.')}`};
  }

  /* ---------- El «Ver» de un creep entero (2026-10-02, hoja de ruta A6a) ----------
     Copiado tal cual de gm-toolset/js/05 (verCreepDatos) y js/01-02 (derivadosHtml, recompensasVerHtml): lo usan GM Tools (su
     ventana «Ver») y el mapa (🔍 Ver todo de la ficha lite, adentro del recuadro de las Acciones). Solo arma el HTML, con las
     clases de gm-tools.css. verCreep(sc, {habilidades}) → {titulo, html}: `habilidades` reemplaza la lista de chips (GM Tools
     la arma con sus botones cuando muestra un creep de la biblioteca). */
  const ATTR_IDS = ['con','fue','agl','des','esp'];
  const ATTR_LABELS = {con:'Con', fue:'Fue', agl:'Agi', des:'Des', esp:'Esp'};
  function derivadosHtml(sc, attr){
    return `<div class="derivados">${K.DERIVADOS_POR_ATTR[attr].map(([id, label]) => `
    <div class="derivado con-tip" data-deriv="${id}" data-tip="${esc(K.statOrigenTxt(sc, id, label))}">
      <span>${label}</span><b>${fmt(K.statValor(sc, id))}</b>
    </div>`).join('')}${attr === 'des' && Combatiente.soloBonoTxt(id => K.statValor(sc, id)) ? `<div class="hint" style="font-size:11px">${esc(Combatiente.soloBonoTxt(id => K.statValor(sc, id)))}</div>` : ''}</div>`;
  }
  function recompensasVerHtml(sc){
    const t = K.tipoDe(sc);
    return `<div class="vc-cajas vc-2">
      <div class="vc-caja"><span class="vc-caja-label">Oro</span><span class="vc-caja-valor">${fmt(num(sc.oroBase))} DDE</span></div>
      <div class="vc-caja${K.tipoAyuda && K.tipoAyuda(t) ? ' con-tip' : ''}"${K.tipoAyuda && K.tipoAyuda(t) ? ` data-tip="${esc(K.tipoAyuda(t))}"` : ''}><span class="vc-caja-label">Tipo</span><span class="vc-caja-valor">${esc((K.tipoNombre ? K.tipoNombre(t) : t) || '—')}${sc.jefe ? ' · jefe' : ''}</span></div>
    </div>
    <div class="hint" style="margin-top:6px"><b>Al morir suelta:</b> ${esc(K.dropsResumen(sc))}</div>`;
  }
  function verCreep(sc, {habilidades: habsHtml} = {}){
    // Recuadro con título chico y valor destacado; tip = texto al pasar el mouse.
    const caja = (label, valor, tip) => `<div class="vc-caja${tip ? ' con-tip' : ''}"${tip ? ` data-tip="${esc(tip)}"` : ''}>
      <span class="vc-caja-label">${esc(label)}</span><span class="vc-caja-valor">${esc(valor)}</span></div>`;
    const seccion = (titulo, contenido) => `<div class="vc-seccion"><div class="sect-label">${esc(titulo)}</div>${contenido}</div>`;

    const critLabels = ['Tipo 4','Tipo 6','Tipo 8','Tipo 10','Tipo 12'];
    const crits = sc.crit.map((v, i) => i < 4 && (num(v) || K.critEfectivo(sc, i)) ? caja(`Res. ${critLabels[i]}`, K.conSigno(K.critEfectivo(sc, i)), K.critOrigenTxt(sc, i)) : '').join('');

    const habilidades = sc.habilidades.map(h => {
      const partes = [];
      partes.push(K.costoHabTxt(sc, h));
      if(num(h.cd) > 0) partes.push(`CD ${fmt(num(h.cd))}`);
      const IC = typeof ItemCorto !== 'undefined' && ItemCorto.detalleLista ? ItemCorto : null;   // 📋 la descripción y el cuadro único de detalle (P361)
      const reglas = IC ? IC.detalleLista(h) : [];
      // 📋 En lista, con la descripción a la vista (dueño, 2026-12-16: «quisiera que estén en lista con descripción sin tener que poner el
      // cursor... ahí pasan muy desapercibidas»); antes, chips con todo en el globo.
      if(h.cdArranca) partes.push('lenta (arranca en cooldown)');
      const desc = (IC ? IC.descripcion(h) : h.detalle) || '';
      return `<div class="vc-equipo">
          <div class="equipo-item-top"><span class="equipado-nombre">${esc(h.nombre || '(sin nombre)')}</span></div>
          <div class="equipo-item-meta">${esc(partes.filter(Boolean).join(' · '))}</div>
          ${desc ? `<div class="arma-detalle">${esc(desc)}</div>` : '<div class="hint">Sin descripción.</div>'}
          ${IC && IC.reglasHtml ? IC.reglasHtml(h, {plegable: true}) : reglas.length ? `<div class="arma-detalle" style="opacity:.8">${reglas.map(r => '· ' + esc(r)).join('<br>')}</div>` : ''}
        </div>`;
    }).join('');

    const estados = sc.estados.filter(Combatiente.estadoVisible).map(es => {
      const dura = es.permanente ? 'permanente' : `${fmt(num(es.turnos))}t`;
      return `<span class="vc-chip vc-estado-${es.polaridad || 'otro'} con-tip" data-tip="${esc(es.detalle || 'Sin descripción.')}">${esc(es.nombre || '(sin nombre)')} · ${dura}</span>`;
    }).join('');

    // Todo lo equipado: el arma y cada pieza de armadura, con su número destacado.
    const equipado = (nombre, tipo, valor, detalle) => `<div class="vc-equipo">
      <div class="equipo-item-top">
        <span class="equipado-nombre">${esc(nombre)}</span>
        <span class="valor-caja">${valor}</span>
      </div>
      <div class="equipo-item-meta">${esc(tipo)}</div>
      ${detalle ? `<div class="arma-detalle">${esc(detalle)}</div>` : ''}
    </div>`;
    const efectos = Combatiente.armaEnMano(sc).efectosGolpe.length && typeof EfectosGolpe !== 'undefined' ? `Al golpear: ${EfectosGolpe.resumenLista(Combatiente.armaEnMano(sc).efectosGolpe)}` : '';
    // Las armas (lo que va en las manos: el arma, y una varita, un báculo, un escudo, un orbe) y aparte el equipo (2026-10-17, dueño).
    // ✨ Una varita o un báculo es un arma (especial): su daño en vez de «DEF +0» (2026-10-28, dueño). Lo que no da Defensa no la muestra.
    const pieza = it => it.especial
      ? equipado(it.nombre || '(sin nombre)', `✨ Arma especial · ${K.TIPOITEM_LABEL[it.tipoItem] || it.tipoItem || ''}`, esc(K.especialDanoTxt(sc, it)), it.detalle)
      : equipado(it.nombre || '(sin nombre)', (K.TIPOITEM_LABEL[it.tipoItem] || it.tipoItem || '') + (it.natural ? ' · 🐾 natural (no se suelta)' : ''), num(it.def) ? `<small>DEF</small>+${fmt(num(it.def))}` : '', it.detalle);
    const armas = [
      // Sin arma pero con una varita: no se muestra «Sin arma» (pega con la varita; a mano limpia, desde las Acciones).
      K.sinNadaEnMano(sc) || !Combatiente.sinArmaEnMano(sc)
        ? equipado(Combatiente.armaEnMano(sc).nombre || (Combatiente.armaEnMano(sc).sinArma ? 'Sin arma (nada en la mano)' : 'Arma sin nombre'), Combatiente.armaEnMano(sc).armaDeRango ? 'Arma de rango' : 'Arma', esc(K.danoTxt(sc)),
          [Combatiente.armaEnMano(sc).detalle, efectos].filter(Boolean).join(' · ')) : '',
      ...Combatiente.equipoSinArma(sc).filter(K.enLasManos).sort((x, y) => (y.especial ? 1 : 0) - (x.especial ? 1 : 0)).map(pieza),
    ].join('');
    const equipo = (sc.equipo || []).filter(it => !K.enLasManos(it)).map(pieza).join('');

    return {titulo: sc.nombre || 'Creep', html: `
    <div class="view-wrap">
      <div class="view-image-wrap">${sc.imagen ? `<img src="${esc(sc.imagen)}" class="view-image" alt="">` : `<span class="view-image-empty">Sin imagen</span>`}</div>
      <div class="view-info">
        <div class="view-title">${esc(sc.nombre)} <span class="vc-nivel">Lv ${fmt(num(sc.nivel))}</span></div>
        <div class="vc-cajas vc-2"${K.modoSP && (K.modoSP(sc) || K.SOLO_CD && K.spMax(sc) > 0) ? ' style="grid-template-columns:repeat(3,1fr)"' : ''}>
          ${caja('HP', `${fmt(num(sc.hp) + (typeof Combatiente !== 'undefined' && Combatiente.vidaExtraDe ? Combatiente.vidaExtraDe(sc.estados) : 0))} / ${fmt(num(sc.hpMax))}`)}
          ${caja('No2', `${fmt(num(sc.nitros))} / ${fmt(K.nitrosMax(sc))}`)}
          ${K.modoSP && (K.modoSP(sc) || K.SOLO_CD && K.spMax(sc) > 0) ? caja('SP', `${fmt(K.spActual(sc))} / ${fmt(K.spMax(sc))}`) : ''}
        </div>
        <div class="sect-label" style="margin-top:12px">Estados alterados</div>
        ${estados ? `<div class="vc-chips" style="margin-top:6px">${estados}</div>` : '<div class="hint" style="margin-top:4px">Sin estados.</div>'}
      </div>
    </div>
    <div class="vc-cuerpo">
      ${seccion('Atributos', `<div style="margin:-2px 0 6px">${K.presupuestoHtml(sc)}</div><div class="vc-cajas vc-5">${ATTR_IDS.map(a => {
        const mod = K.modTotal(sc, a);
        return `<div class="attr-col">${caja(ATTR_LABELS[a], fmt(num(sc[a]) + mod), mod ? `Base ${fmt(num(sc[a]))} ${K.conSigno(mod)} por ${K.origenesMod(sc, a).join(', ')}` : '')}${derivadosHtml(sc, a)}</div>`;
      }).join('')}</div>`)}
      ${seccion('Daño y defensa', `<div class="vc-cajas vc-2">
        ${caja('Daño', K.ataqueTxt(sc), K.ataqueOrigenTxt(sc))}
        ${caja('Defensa', fmt(K.defensaEfectiva(sc)), K.defensaOrigenTxt(sc))}
        ${K.armadmgEfectiva(sc) ? caja('Defensa especial', fmt(K.armadmgEfectiva(sc)), K.armadmgOrigenTxt(sc)) : ''}
      </div>
      ${crits ? `<div class="vc-cajas vc-5">${crits}</div>` : ''}`)}
      ${(sc.pasivas || []).length ? seccion('Pasivas', `<div class="vc-chips">${sc.pasivas.map(p => `<span class="vc-chip" title="${esc(p.detalle || '')}">${esc(p.nombre)}${K.pasivaComprasCreep(p) > 1 ? ' ×' + K.pasivaComprasCreep(p) : ''}</span>`).join('')}</div>`) : ''}
      ${seccion('Habilidades', habsHtml !== undefined ? habsHtml : (habilidades ? `<div class="vc-equipos">${habilidades}</div>` : '<div class="hint">Sin habilidades.</div>'))}
      ${seccion('Manos (armas, escudos y otros)', `<div class="vc-equipos">${armas}</div>`)}
      ${seccion('Equipo', equipo ? `<div class="vc-equipos">${equipo}</div>` : '<div class="hint">Sin equipo.</div>')}
      ${seccion('Cinturón', (sc.cinturon || []).length ? `<div class="vc-chips">${sc.cinturon.map(c => `<span class="vc-chip con-tip" data-tip="${esc(c.detalle || c.efectoDetalle || '')}">${esc(c.nombre || '(sin nombre)')}${num(c.unidades) > 1 ? ` ×${fmt(num(c.unidades))}` : ''}</span>`).join('')}</div>` : '<div class="hint">Sin consumibles.</div>')}
      ${seccion('Recompensas', recompensasVerHtml(sc))}
    </div>
    ${sc.notas ? `<div class="view-detalle"><span class="view-label">Notas</span>${esc(sc.notas)}</div>` : ''}
  `};
  }

  /* El «Ver» de un ítem visto por el GM (el arma o una pieza de un creep, un ítem del catálogo, una plantilla del botín). Copiado tal
     cual de gm-toolset/js/04 (verItemDatos, 2026-10-02, A6a). verItem(item) → {titulo, html}. */
  function verItem(item){
    item = {tipoItem: 'otros', ...item};
    const linea = (label, val) => (val === '' || val === null || val === undefined)
      ? '' : `<div class="view-line"><span class="view-label">${esc(label)}</span><span class="view-value">${esc(val)}</span></div>`;
    const esArma = item.tipoItem.startsWith('arma_');
    const esCons = item.tipoItem === 'consumibles';
    const L = [];
    L.push(linea('Categoría', K.TIPOITEM_LABEL[item.tipoItem] || item.tipoItem));
    if(item.tier) L.push(linea('Rareza', item.tier));
    if(esArma) L.push(linea('Daño', `${Math.max(1,num(item.peso)||1)+Math.max(0,num(item.danoAmplificado))}d${num(item.tipoDado)||8}${num(item.danoFijo)?` +${fmt(num(item.danoFijo))}`:''}`));
    if(item.def) L.push(linea('Defensa', `${num(item.def)>0?'+':''}${fmt(num(item.def))}`));
    L.push(linea('Peso', fmt(num(item.peso))));
    // Durabilidad (variable de diseño del ítem, comun/combatiente.js). Los creeps no la gastan: importa si lo sueltan o se publica.
    if(Combatiente.durTexto(item)) L.push(linea('Durabilidad', Combatiente.durTexto(item)));
    if(item.precioCompra !== undefined) L.push(linea('Precio', `${fmt(num(item.precioCompra))} DDE${item.estimado ? ' (estimado por comparación con el catálogo)' : ''}`));
    if(item.trofeo) L.push(linea('Trofeo', 'No se equipa: se vende en una tienda o se convierte en despojos'));
    if(esArma && (item.efectosGolpe || []).length && typeof EfectosGolpe !== 'undefined') L.push(linea('Al golpear', EfectosGolpe.resumenLista(item.efectosGolpe)));
    if(esCons) L.push(linea('Consumible', item.curahp ? `${num(item.curahp)>0?'+':''}${fmt(num(item.curahp))} HP al consumir` : 'Sin efecto numérico'));
    const otros = (item.mods || []).filter(m => m.stat && m.stat !== 'def');
    if(otros.length) L.push(linea('Otros modificadores', otros.map(m => `${K.STAT_LABEL[m.stat]||m.stat} ${num(m.val)>0?'+':''}${fmt(num(m.val))}`).join(', ')));

    return {titulo: item.nombre || 'Ítem', html: `
    <div class="view-wrap">
      <div class="view-image-wrap">${item.imagen ? `<img src="${esc(item.imagen)}" class="view-image" alt="">` : `<span class="view-image-empty">Sin imagen</span>`}</div>
      <div class="view-info">
        <div class="view-title">${esc(item.nombre)}</div>
        <div class="view-lines">${L.filter(Boolean).join('')}</div>
      </div>
    </div>
    ${ItemCorto.verHtml(item)}
    ${(item.descripcionNarrativa||'').trim() ? `<div class="view-detalle view-narrativa">${esc(item.descripcionNarrativa)}</div>` : ''}
  `};
  }

  return {contenido, verHab, detalleHab, paraHtml, stat, derivadosHtml, recompensasVerHtml, verCreep, verItem};
})();
