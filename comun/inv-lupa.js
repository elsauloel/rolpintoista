/* =========================================================
   INV-LUPA — la 🔍 y el "Ver" de una habilidad de una invocación, fuera de la ficha (paso 4, etapa 4e, tanda 6 de
   docs/plan-paso4-etapa4.md, 2026-10-01)
   Copiado tal cual de ficha-personaje (lupaStatInv y lupaHtmlInv en js/11; lo que arma verHabInv en js/04). Solo arma el HTML:
   el cuadro de la 🔍 lo abre comun/lupa.js (cada pantalla define lupaContenido) y la ventana de Ver, cada pantalla.
   contenido(inv, clave) → {titulo, html}: clave = "inv:invId:tipo:ref" (la de los data-lupa de comun/inv-botonera.js).
   verHab(inv, h) → {titulo, html}. stat(inv, statId, o): el desglose de un stat.
   Necesita comun/inv-calculo.js, ficha-calculo.js (STAT_LABEL) y lupa.js (lupaFila, lupaSeccion, lupaNota, lupaSigno, lupaTirada).
   ========================================================= */
const InvLupa = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? n : Math.round(n*100)/100;
  const esc = s => String(s??'').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const I = InvCalculo;

  // 🔨 Lo que suma la familia del arma (2026-11-20, Maestría en armas pesadas y los guantes), como en comun/creep-lupa.js. → {filas, extra, pieza}.
  function familia(inv, statId, ataque){
    const L = FichaCalculo.STAT_LABEL;
    const fila = (st, cuando) => I.aportesMod(inv, st).map(a => lupaFila(`${esc(a.nombre)} <span class="lupa-gris">(${esc(L[st] || st)}: ${cuando})</span>`, lupaSigno(a.val))).join('');
    if(statId === 'pdg' && ataque){
      const a = Combatiente.armaEnMano(inv), t = num(a.tipoDado);
      return {filas: ([4, 6, 8, 10].includes(t) ? fila('pdgt' + t, 'con esta arma') : '') + (a.armaDeRango ? fila('pdgdist', 'a distancia') : '') + (Combatiente.statFamilia('pdg', a) ? fila(Combatiente.statFamilia('pdg', a), 'con esta arma') : ''), extra: I.pdgExtra(inv)};
    }
    if(statId === 'parry'){
      const d = I.defensa(inv), st = Combatiente.parryStatDe(Combatiente.piezaDeDefensa(inv, d));
      return {filas: st ? fila(st, `solo al parar con ${d.nombre}`) : '', extra: I.parryExtra(inv), pieza: d ? (d.id || d.nombre) : undefined};
    }
    // ⚔ Las maestrías (2026-11-20): el Bloqueo con la pieza con que bloquea (cortantes, hachas) y, con `statId` = 'maestria' / 'dmgfam', lo demás.
    if(statId === 'bloqueo'){
      const d = I.defensa(inv), pieza = Combatiente.piezaDeDefensa(inv, d), st = Combatiente.statFamilia('bloqueo', pieza);
      return {filas: st ? fila(st, `solo al bloquear con ${d.nombre}`) : '', extra: I.famExtra(inv, 'bloqueo', pieza), pieza: d ? (d.id || d.nombre) : undefined};
    }
    if(statId === 'maestria' || statId === 'dmgfam'){
      const a = Combatiente.armaEnMano(inv);
      return {filas: (statId === 'dmgfam' ? [['dmg', 'con esta arma']] : [['pdgopor', 'solo en un ataque de oportunidad'], ['pdgcontra', 'solo en un contraataque'], ['espalda', 'solo al pegar por la espalda (lo suma el mapa)'], ['dmg', 'al daño de cada golpe'], ['critpot', 'si el golpe es crítico'], ['perfora', 'en cada disparo'], ['ahorro', 'No2 de menos desde el segundo ataque del turno con esta arma'], ['bloqueo', 'al bloquear con esta arma']])
        .map(([cual, cuando]) => Combatiente.statFamilia(cual, a) ? (cual === 'ahorro' ? fila(Combatiente.statFamilia(cual, a), cuando).replace(/\+(\d)/g, '−$1') : fila(Combatiente.statFamilia(cual, a), cuando)) : '').join(''), extra: 0};
    }
    return {filas: '', extra: 0};
  }
  function stat(inv, statId, {sinTirada = false, ataque = false} = {}){
    const attr = I.INV_STAT_ATTR[statId] || statId;
    const fam = familia(inv, statId, ataque);
    let h = lupaFila(`${FichaCalculo.STAT_LABEL[attr]} base`, fmt(num(inv[attr])));
    I.aportesMod(inv, attr).forEach(a => { h += lupaFila(`${esc(a.nombre)} <span class="lupa-gris">(${esc(FichaCalculo.STAT_LABEL[attr])})</span>`, lupaSigno(a.val)); });
    if(statId !== attr) I.aportesMod(inv, statId, fam.pieza).forEach(a => { h += lupaFila(`${esc(a.nombre)} <span class="lupa-gris">(${esc(FichaCalculo.STAT_LABEL[statId]||statId)})</span>`, lupaSigno(a.val)); });
    h += fam.filas;
    if(!fam.filas && !I.aportesMod(inv, attr).length && (statId === attr || !I.aportesMod(inv, statId, fam.pieza).length)) h += lupaFila('<span class="lupa-gris">Sin modificadores</span>', '–');
    if((statId === 'pdg' || statId === 'parry') && I.estadoActivo(inv, 'lisiado')) h += lupaFila('Lisiado <span class="lupa-gris">(la mitad, para abajo)</span>', '÷ 2');
    const valor = I.statValor(inv, statId, fam.pieza) + fam.extra;
    h += lupaFila(esc(FichaCalculo.STAT_LABEL[statId]||statId), fmt(valor), 'lupa-total');
    let out = lupaSeccion('De dónde sale', h);
    if(sinTirada) return out;
    out += lupaTirada(valor, statId === 'ini' ? I.iniFijo(inv) : null);   // 💨 la Prisa, al resultado (2026-11-22)
    return out;
  }

  function contenido(inv, clave){
    const [, , tipo, ref] = clave.split(':');
    if(!inv) return {titulo: '', html: ''};
    const sinCosto = lupaSeccion('Costo', lupaFila('Esta tirada', 'sin costo'));
    if(tipo === 'stat') return {titulo: `${inv.nombre} · ${FichaCalculo.STAT_LABEL[ref]||ref}`, html: stat(inv, ref) + sinCosto};
    if(tipo === 'atacar'){
      const tipoArma = Combatiente.armaEnMano(inv).tipoDado;
      const hechos = Combatiente.ataquesConArmaCreep(inv);   // ⚔⚔ con dos armas, los de la de la mano (2026-11-07)
      const costo = I.costoAtaque(inv);
      let h = lupaFila(`Tipo del arma${Combatiente.armaEnMano(inv).nombre ? ` (${esc(Combatiente.armaEnMano(inv).nombre)})` : ''}: d${fmt(tipoArma)}`, fmt(tipoArma));
      h += lupaFila('Ataques este turno', fmt(hechos));
      h += hechos === 0
        ? lupaFila(`Primer ataque: Tipo ÷ 2${tipoArma % 2 ? ', para arriba' : ''}`, `${fmt(costo)} No2`, 'lupa-total')
        : lupaFila('Ya atacó: Tipo completo', `${fmt(costo)} No2`, 'lupa-total');
      h += lupaFila('No2 disponibles', fmt(num(inv.nitros)), Combatiente.faltaNo2(inv.nitros, costo) ? 'lupa-falta' : '');
      h += lupaNota('El primer ataque del turno cuesta la mitad. Se reinicia en el Mantenimiento.');
      return {titulo: `${inv.nombre} · Atacar`, html: stat(inv, 'pdg', {ataque: true}) + (familia(inv, 'maestria').filas ? lupaSeccion('Maestría con esta arma', familia(inv, 'maestria').filas) : '') + lupaSeccion('Costo', h)};
    }
    if(tipo === 'danio'){
      const dmg = I.statValor(inv, 'dmg');
      let h = lupaFila('Peso del arma (cantidad de dados)', fmt(Combatiente.armaEnMano(inv).peso));
      if(Combatiente.armaEnMano(inv).danoAmplificado > 0) h += lupaFila('Daño amplificado (dados extra)', lupaSigno(Combatiente.armaEnMano(inv).danoAmplificado));
      h += lupaFila('Tipo (caras del dado)', `d${fmt(Combatiente.armaEnMano(inv).tipoDado)}`);
      if(Combatiente.armaEnMano(inv).danoFijo) h += lupaFila('Daño fijo del arma', lupaSigno(Combatiente.armaEnMano(inv).danoFijo));
      h += !Combatiente.armaEnMano(inv).armaDeRango ? lupaFila('Dmg (de Fuerza)', lupaSigno(dmg))   // un arco suma la mitad (Combatiente.dmgDelArma); otra de rango, nada
        : Combatiente.esArco(inv) ? lupaFila('Dmg <span class="lupa-gris">(arco: la mitad, para arriba)</span>', lupaSigno(Combatiente.dmgDelArma(inv, dmg)))
        : Combatiente.esHonda(Combatiente.armaEnMano(inv)) ? lupaFila('Dmg <span class="lupa-gris">(honda: entero)</span>', lupaSigno(dmg))   // 🪨 (2026-12-08)
        : lupaFila('Dmg <span class="lupa-gris">(arma de rango: no suma)</span>', '–', 'lupa-tachado');
      h += familia(inv, 'dmgfam').filas;   // ⚔ la maestría de su arma (punzantes)
      h += lupaFila('Daño', esc(I.danoTxt(inv, dmg)), 'lupa-total');
      let out = lupaSeccion('De dónde sale', h);
      if(!Combatiente.armaEnMano(inv).armaDeRango || Combatiente.esArco(inv)) out += stat(inv, 'dmg', {sinTirada: true}).replace('De dónde sale', 'Dmg (de Fuerza)');
      return {titulo: `${inv.nombre} · Daño${Combatiente.armaEnMano(inv).nombre ? ` (${Combatiente.armaEnMano(inv).nombre})` : ''}`, html: out + sinCosto};
    }
    if(tipo === 'hab'){
      const h0 = inv.habilidades.find(x => x.id === ref);
      if(!h0) return {titulo: '', html: ''};
      const n = I.costoNitrosHab(inv, h0);
      const porDefecto = h0.nitrosCosto === undefined || h0.nitrosCosto === null || h0.nitrosCosto === '';
      let h = lupaFila(I.habAtaque(h0) ? `No2 · como un ataque <span class="lupa-gris">(${num(inv.ataquesTurno) ? 'Tipo completo' : 'primer ataque, Tipo ÷ 2'})</span>` : porDefecto ? `No2 (por defecto, ${fmt(I.IT2_INV.nitrosHabilidad)})` : 'No2 de la habilidad', `${fmt(n)} No2`, 'lupa-total');
      if(num(h0.cd) > 0) h += lupaFila('Cooldown', `${fmt(num(h0.cd))} turno(s)${num(h0.cdActual) > 0 ? ` · faltan ${fmt(num(h0.cdActual))}` : ''}`);
      h += lupaFila('No2 disponibles', fmt(num(inv.nitros)), Combatiente.faltaNo2(inv.nitros, n) ? 'lupa-falta' : '');
      let out = lupaSeccion('Costo', h);
      if(h0.tiradaStat) out += lupaSeccion('Tirada del stat', lupaFila(esc(FichaCalculo.STAT_LABEL[h0.tiradaStat]||h0.tiradaStat), fmt(I.statValor(inv, h0.tiradaStat))));
      if((h0.tiradaExtra || '').trim()) out += lupaSeccion('Tirada', lupaFila('Fórmula de la habilidad', esc(h0.tiradaExtra)));
      return {titulo: `${inv.nombre} · ${h0.nombre || 'Habilidad'}`, html: out};
    }
    return {titulo: '', html: ''};
  }

  function verHab(inv, h){
    return {titulo: h.nombre || 'Sin nombre', html: `<div class="hint" style="margin-bottom:10px">${esc(I.costoHabTxt(inv,h))}${num(h.cd)>0?` · ${fmt(num(h.cd))} turno(s) de cooldown`:' · sin cooldown'}</div>
    ${!h.detalle ? '<div>Sin detalle cargado.</div>' : typeof ItemCorto !== 'undefined' ? ItemCorto.verHtml(h, {hab: true}) : `<div>${typeof Glosario !== 'undefined' ? Glosario.marcar(h.detalle) : esc(h.detalle)}</div>`}`};   // lo que hace y lo técnico (⚙ / ✋), aparte (2026-10-15, dueño)
  }

  /* 👁 El «Ver» de una invocación entera (dueño, 2026-12-07: «un botón de ver donde vea… sus stats, sus habilidades, todo el detalle. Y desde ahí
     mismo pueda ir a editar o no»). Todo de un vistazo, sin campos para tocar: vida y No2, atributos con sus secundarios, el arma, la Defensa y las
     resistencias a crítico, las habilidades (con su costo y su detalle), las pasivas, el equipo, los estados y las notas. Solo arma el HTML (con su
     propio CSS, `ivv-*`, que se inyecta una vez); la ventana y el botón ✎ Editar los pone cada pantalla. verInv(inv) → {titulo, html}. */
  const VER_CSS = `.ivv-cab{display:flex;gap:14px;align-items:center;margin-bottom:12px}
.ivv-img{width:84px;height:84px;border-radius:10px;object-fit:cover;border:3px solid var(--ivv-c,#888);flex:none;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-size:30px}
.ivv-sub{opacity:.8;font-size:13px;margin-top:3px}
.ivv-cajas{display:grid;gap:6px;margin:6px 0}.ivv-c2{grid-template-columns:repeat(2,1fr)}.ivv-c4{grid-template-columns:repeat(4,1fr)}.ivv-c5{grid-template-columns:repeat(5,1fr)}
.ivv-caja{border:1px solid var(--line,#444);border-radius:8px;padding:5px 8px;background:rgba(0,0,0,.18);text-align:center}
.ivv-caja small{display:block;font-size:11px;opacity:.75}.ivv-caja b{font-size:17px}
.ivv-sec{margin-top:12px}.ivv-sec>h4{margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--brass,#c9a24b)}
.ivv-der{font-size:11.5px;opacity:.85;margin-top:3px;line-height:1.35}
.ivv-item{border:1px solid var(--line,#444);border-radius:8px;padding:7px 9px;margin-bottom:6px;background:rgba(0,0,0,.12)}
.ivv-item b{font-size:14px}.ivv-item .ivv-meta{font-size:12px;opacity:.8;margin-top:2px}.ivv-item .ivv-det{font-size:12.5px;margin-top:4px;line-height:1.4}
.ivv-chips{display:flex;flex-wrap:wrap;gap:5px}.ivv-chip{border:1px solid var(--line,#444);border-radius:999px;padding:2px 9px;font-size:12.5px;cursor:help}
.ivv-chip.buff{border-color:#4f9d69}.ivv-chip.debuff{border-color:#c0504d}
.ivv-vacio{font-size:12.5px;opacity:.65}`;
  function verCss(){
    if(typeof document === 'undefined' || document.getElementById('ivv-estilos')) return;
    const st = document.createElement('style'); st.id = 'ivv-estilos'; st.textContent = VER_CSS; document.head.appendChild(st);
  }
  const ATTR_TXT = {con: 'Constitución', fue: 'Fuerza', agl: 'Agilidad', des: 'Destreza', esp: 'Especial'};
  function verInv(inv){
    verCss();
    const L = FichaCalculo.STAT_LABEL, sv = id => I.statValor(inv, id);
    const caja = (lab, val, tip) => `<div class="ivv-caja"${tip ? ` title="${esc(tip)}"` : ''}><small>${esc(lab)}</small><b>${esc(val)}</b></div>`;
    const sec = (t, html) => `<div class="ivv-sec"><h4>${esc(t)}</h4>${html}</div>`;
    const vacio = t => `<div class="ivv-vacio">${esc(t)}</div>`;
    const atributos = I.ATTR_IDS_INV.map(a => {
      const mod = I.modTotal(inv, a), der = (I.INV_DERIVADOS_POR_ATTR[a] || []).map(d => `${esc(L[d.id] || d.label || d.id)} ${fmt(sv(d.id))}`).join(' · ');
      return `<div>${caja(ATTR_TXT[a], fmt(num(inv[a]) + mod), mod ? `Base ${fmt(num(inv[a]))}, ${mod > 0 ? '+' : ''}${fmt(mod)} por estados o equipo` : '')}<div class="ivv-der">${der}</div></div>`;
    }).join('');
    const arma = Combatiente.armaEnMano(inv);
    const golpe = arma && (arma.efectosGolpe || []).length && typeof EfectosGolpe !== 'undefined' ? `Al golpear: ${EfectosGolpe.resumenLista(arma.efectosGolpe)}` : '';
    const armaHtml = arma && !arma.sinArma ? `<div class="ivv-item"><b>${esc(arma.nombre || 'Arma')}</b> · ${esc(I.ataqueTxt(inv))}
      <div class="ivv-meta">${arma.armaDeRango ? 'Arma de rango' : 'Cuerpo a cuerpo'}${arma.natural ? ' · 🐾 natural' : ''} · Tipo ${fmt(num(arma.tipoDado))} · peso ${fmt(num(arma.peso))}</div>
      ${[arma.detalle, golpe].filter(Boolean).length ? `<div class="ivv-det">${esc([arma.detalle, golpe].filter(Boolean).join(' · '))}</div>` : ''}</div>` : vacio('Sin arma: pega a mano limpia.');
    const tipos = ['Tipo 4', 'Tipo 6', 'Tipo 8', 'Tipo 10'];
    const crit = tipos.map((t, i) => caja(`Res. crít. ${t}`, fmt(I.critEfectivo(inv, i)))).join('');
    const IC = typeof ItemCorto !== 'undefined' ? ItemCorto : null;
    const habs = (inv.habilidades || []).map(h => {
      const desc = IC && IC.descripcion ? IC.descripcion(h) : h.detalle;
      return `<div class="ivv-item"><b>${esc(h.nombre || 'Sin nombre')}</b>
        <div class="ivv-meta">${esc(I.costoHabTxt(inv, h))}${num(h.cd) > 0 ? ` · ${fmt(num(h.cd))} turno(s) de cooldown` : ' · sin cooldown'}</div>
        ${desc ? `<div class="ivv-det">${esc(desc)}</div>` : ''}${IC && IC.detalleHtml ? IC.detalleHtml(h, {plegable: true}) : ''}</div>`;
    }).join('');
    const pasivas = (inv.pasivas || []).map(p => `<span class="ivv-chip" title="${esc(p.detalle || '')}">${esc(p.nombre || 'Pasiva')}</span>`).join('');
    const equipo = (inv.equipo || []).filter(it => it && !it.sinArma && !(arma && ((arma.id && it.id === arma.id) || (!arma.id && it.nombre === arma.nombre)))).map(it => `<span class="ivv-chip" title="${esc(it.detalle || '')}">${esc(it.nombre || 'Ítem')}${num(it.def) ? ` · Def +${fmt(num(it.def))}` : ''}</span>`).join('');
    const estados = (inv.estados || []).filter(e => e && e.activo !== false && Combatiente.estadoVisible(e)).map(e => {
      const dura = Combatiente.hastaTxt(e) || (e.permanente ? 'no vence' : num(e.turnos) ? `${fmt(num(e.turnos))} turnos` : '');
      return `<span class="ivv-chip ${esc(e.polaridad || '')}" title="${esc(e.detalle || '')}">${esc(e.nombre || 'Estado')}${dura ? ` · ${esc(dura)}` : ''}</span>`;
    }).join('');
    const dormida = inv.activa === false;
    const sub = [dormida ? '💤 No invocada (la ficha queda guardada)' : `Invocada · le quedan ${fmt(num(inv.cooldownActual))} de ${fmt(num(inv.cooldown))} turnos`,
      inv.deCreep ? '🐾 de la bolsa de creeps' : '', num(inv.no2Invocador) ? `jugar su turno: ${fmt(num(inv.no2Invocador))} No2 tuyo` : '', num(inv.mantenerSp) ? `mantenerla: ${fmt(num(inv.mantenerSp))} SP por turno` : ''].filter(Boolean).join(' · ');
    return {titulo: inv.nombre || 'Invocación', html: `
      <div class="ivv-cab" style="--ivv-c:${esc(inv.color || '#888')}">
        ${inv.imagen ? `<img class="ivv-img" src="${esc(inv.imagen)}" alt="">` : `<div class="ivv-img">🐾</div>`}
        <div style="flex:1"><div style="font-size:19px;font-weight:800">${esc(inv.nombre || 'Invocación')}</div><div class="ivv-sub">${esc(sub)}</div>
          <div class="ivv-cajas ivv-c2" style="max-width:320px">${caja('Vida', `${fmt(num(inv.hp))} / ${fmt(num(inv.hpMax))}`)}${caja('No2', `${fmt(num(inv.nitros))} / ${fmt(I.nitrosMax(inv))}`)}</div></div>
      </div>
      ${sec('Atributos', `<div class="ivv-cajas ivv-c5">${atributos}</div>`)}
      ${sec('Arma', armaHtml)}
      ${sec('Defensa', `<div class="ivv-cajas ivv-c2">${caja('Defensa', fmt(I.defensaEfectiva(inv)))}${caja('Defensa especial', fmt(sv('armadmg')))}</div><div class="ivv-cajas ivv-c4">${crit}</div>`)}
      ${sec('Habilidades', habs || vacio('Sin habilidades.'))}
      ${sec('Pasivas', pasivas ? `<div class="ivv-chips">${pasivas}</div>` : vacio('Sin pasivas.'))}
      ${equipo ? sec('Equipo', `<div class="ivv-chips">${equipo}</div>`) : ''}
      ${sec('Estados alterados', estados ? `<div class="ivv-chips">${estados}</div>` : vacio('Sin estados.'))}
      ${inv.notas ? sec('Notas', `<div class="ivv-det" style="white-space:pre-wrap">${esc(inv.notas)}</div>`) : ''}`};
  }
  return {contenido, verHab, stat, verInv};
})();
