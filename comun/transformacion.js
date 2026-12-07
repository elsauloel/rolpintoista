/* 🐺 La Transformación del Summoner (dueño, 2026-12-07). La forma se arma UNA vez en la ficha y queda guardada (`S.meta.transformacion`: viaja en la parte «general», editable):
   su arma natural (el tipo primero, después los puntos) y 10 puntos de armamento natural para repartir (docs/lista-de-diseno.md, «⚖ Armamento
   natural por puntos»: costos de prueba, «probemos así como sugerís»): +1 de peso del arma, 3 puntos; +1 Defensa, +1 Defensa especial,
   +1 Resistencia especial y +1 de Res. a crítico de un tipo, 1 punto cada uno.
   Transformado (el estado «Transformado», con `transformado: true`): F, C, D y A en 9 (conserva su Especial; la vida la comparte: su máximo es el
   que da la C 9 y, como con cualquier estado que la sube, la vida sigue al máximo); pelea con lo natural (Combatiente.equipoFueraPorForma: sus
   armas y armaduras no cuentan; lo demás del equipo sí); no puede usar sus otras habilidades (se avisa y se puede seguir: la mesa decide), pero
   sigue comandando a sus invocaciones. Dura hasta que la corta (la misma habilidad, sin costo) o cae (al caer se van los estados: el arma natural
   se va con él, alDia). Falta (tanda 2): la pasiva y la habilidad de cualquier clase de la forma. */
const Transformacion = (() => {
  const PUNTOS = 10;
  const COSTO = {peso: 3, def: 1, defEsp: 1, resEsp: 1, crit: 1};
  const ATRIB = 9;
  const TIPOS = [4, 6, 8, 10, 12];
  const CRIT_TXT = ['Tipo 4', 'Tipo 6', 'Tipo 8', 'Tipo 10', 'Tipo 12'];
  const ARMA_ID = 'forma-arma';
  const n = v => { const x = Math.round(Number(v)); return Number.isFinite(x) && x > 0 ? x : 0; };
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  function normForma(f){
    f = f && typeof f === 'object' ? f : {};
    const crit = (Array.isArray(f.crit) ? f.crit : []).slice(0, 5).map(n);
    while(crit.length < 5) crit.push(0);
    return {nombre: String(f.nombre || '').slice(0, 40), armaNombre: String(f.armaNombre || 'Garras').slice(0, 40),
      tipoDado: TIPOS.includes(Number(f.tipoDado)) ? Number(f.tipoDado) : 8, peso: n(f.peso), def: n(f.def), defEsp: n(f.defEsp), resEsp: n(f.resEsp), crit};
  }
  const puntosDe = f => { f = normForma(f); return f.peso * COSTO.peso + f.def * COSTO.def + f.defEsp * COSTO.defEsp + f.resEsp * COSTO.resEsp + f.crit.reduce((a, v) => a + v, 0) * COSTO.crit; };
  const guardada = S => S && S.meta && S.meta.transformacion;
  const guardar = (S, f) => { S.meta = S.meta && typeof S.meta === 'object' ? S.meta : {}; S.meta.transformacion = f; return f; };
  const forma = S => guardada(S) ? normForma(guardada(S)) : null;
  const activo = S => typeof Combatiente !== 'undefined' && Combatiente.transformado ? Combatiente.transformado(S) : false;
  const dadosArma = f => Math.max(1, f.peso);
  function resumen(f){
    f = normForma(f);
    const crit = f.crit.map((v, i) => v ? `${CRIT_TXT[i]} ${v}` : '').filter(Boolean).join(', ');
    return [`${f.armaNombre}: ${dadosArma(f)}d${f.tipoDado} (peso ${f.peso})`, f.def ? `Defensa +${f.def}` : '', f.defEsp ? `Def. especial +${f.defEsp}` : '',
      f.resEsp ? `Res. especial +${f.resEsp}` : '', crit ? `Res. a crítico: ${crit}` : ''].filter(Boolean).join(' · ');
  }

  /* ✏ Armar o editar la forma: una ventanita con el tipo de arma y los puntos (no deja pasar de 10). → la forma guardada, o null si canceló. */
  function editar(S, o){
    o = o || {};
    const f = normForma(guardada(S) || {});
    if(typeof document === 'undefined') return Promise.resolve(null);
    if(!document.getElementById('trf-estilos')){
      const st = document.createElement('style'); st.id = 'trf-estilos';
      st.textContent = `.trf-fondo{position:fixed;inset:0;z-index:100020;background:rgba(6,8,14,.62);display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,sans-serif}
.trf-caja{width:min(560px,100%);max-height:92vh;overflow:auto;background:#141a26;color:#e6e9f2;border:1px solid #39435c;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.6)}
.trf-cab{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#1b2232;border-bottom:1px solid #2a3348;font-weight:800;font-size:16px}
.trf-cab button{background:none;border:none;color:#9aa6c4;font-size:18px;cursor:pointer}
.trf-cuerpo{padding:14px 16px 16px;font-size:14px;line-height:1.4}
.trf-nota{margin:0 0 10px;padding:10px 12px;background:#1a2030;border:1px solid #2a3348;border-radius:10px}
.trf-fila{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #222a3c}
.trf-fila label{flex:1}.trf-fila small{opacity:.75}
.trf-fila input[type=text]{width:180px;background:#0f1420;color:#e6e9f2;border:1px solid #39435c;border-radius:8px;padding:5px 8px}
.trf-tipos{display:flex;gap:4px}.trf-tipos button{border:1px solid #39435c;background:#1f2a40;color:#e6e9f2;border-radius:8px;padding:4px 8px;cursor:pointer;font-weight:700}
.trf-tipos button.si{background:#2d6cdf;border-color:#2d6cdf}
.trf-paso{display:flex;align-items:center;gap:6px}.trf-paso button{width:28px;height:28px;border-radius:8px;border:1px solid #39435c;background:#1f2a40;color:#e6e9f2;cursor:pointer;font-weight:800}
.trf-paso b{min-width:22px;text-align:center}
.trf-quedan{margin:12px 0 0;font-weight:800;text-align:center}.trf-quedan.mal{color:#ff8a8a}
.trf-pie{display:flex;gap:8px;justify-content:center;margin-top:12px}.trf-pie button{border:none;border-radius:10px;padding:9px 18px;font-weight:700;cursor:pointer;background:#2d6cdf;color:#fff}
.trf-pie button.sec{background:#2a3348;color:#d6dcea}.trf-pie button:disabled{opacity:.45;cursor:not-allowed}`;
      document.head.appendChild(st);
    }
    return new Promise(ok => {
      const fondo = document.createElement('div');
      fondo.className = 'trf-fondo';
      const paso = (k, etq, costo, extra) => `<div class="trf-fila"><label>${esc(etq)} <small>(${costo} punto${costo === 1 ? '' : 's'} cada uno)</small>${extra || ''}</label>
        <span class="trf-paso"><button type="button" data-menos="${k}">−</button><b data-val="${k}"></b><button type="button" data-mas="${k}">+</button></span></div>`;
      fondo.innerHTML = `<div class="trf-caja" role="dialog" aria-modal="true">
        <div class="trf-cab"><span>🐺 Tu forma transformada</span><button type="button" data-x title="Cancelar">✕</button></div>
        <div class="trf-cuerpo">
          <p class="trf-nota">Transformado tenés Fuerza, Constitución, Destreza y Agilidad 9 y conservás tu Especial. Peleás con tu arma y tu armadura naturales (lo de tu equipo que no es arma ni armadura sigue valiendo). Primero elegí el tipo de arma; después repartí ${PUNTOS} puntos.</p>
          <div class="trf-fila"><label>Nombre de la forma <small>(opcional)</small></label><input type="text" data-nombre maxlength="40" placeholder="Ej.: Lobo de las sombras"></div>
          <div class="trf-fila"><label>Tu arma natural</label><input type="text" data-arma maxlength="40" placeholder="Garras, colmillos, cuernos…"></div>
          <div class="trf-fila"><label>Tipo de arma <small>(el dado de daño)</small></label><span class="trf-tipos">${TIPOS.map(t => `<button type="button" data-tipo="${t}">d${t}</button>`).join('')}</span></div>
          ${paso('peso', 'Peso del arma', COSTO.peso, ' <small data-dados></small>')}
          ${paso('def', 'Defensa', COSTO.def)}
          ${paso('defEsp', 'Defensa especial', COSTO.defEsp)}
          ${paso('resEsp', 'Resistencia especial', COSTO.resEsp)}
          ${CRIT_TXT.map((t, i) => paso('crit' + i, `Res. a crítico ${t}`, COSTO.crit)).join('')}
          <p class="trf-quedan" data-quedan></p>
          <div class="trf-pie"><button type="button" data-ok>${esc(o.si || 'Guardar la forma')}</button><button type="button" class="sec" data-x>Cancelar</button></div>
        </div></div>`;
      const q = s => fondo.querySelector(s);
      q('[data-nombre]').value = f.nombre; q('[data-arma]').value = f.armaNombre;
      const get = k => /^crit\d$/.test(k) ? f.crit[Number(k[4])] : f[k];
      const set = (k, v) => { if(/^crit\d$/.test(k)) f.crit[Number(k[4])] = v; else f[k] = v; };
      const pintar = () => {
        fondo.querySelectorAll('[data-val]').forEach(b => { b.textContent = get(b.dataset.val); });
        fondo.querySelectorAll('[data-tipo]').forEach(b => b.classList.toggle('si', Number(b.dataset.tipo) === f.tipoDado));
        q('[data-dados]').textContent = `→ ${dadosArma(f)}d${f.tipoDado} de daño`;
        const quedan = PUNTOS - puntosDe(f), el = q('[data-quedan]');
        el.textContent = quedan >= 0 ? `Te quedan ${quedan} de ${PUNTOS} puntos` : `Te pasaste por ${-quedan} punto${quedan === -1 ? '' : 's'}`;
        el.classList.toggle('mal', quedan < 0);
        q('[data-ok]').disabled = quedan < 0;
      };
      const fin = v => { fondo.remove(); ok(v); };
      fondo.addEventListener('click', ev => {
        const t = ev.target;
        if(t.closest('[data-x]') || t === fondo) return fin(null);
        const tipo = t.closest('[data-tipo]'); if(tipo){ f.tipoDado = Number(tipo.dataset.tipo); return pintar(); }
        const mas = t.closest('[data-mas]'), menos = t.closest('[data-menos]');
        if(mas){ const k = mas.dataset.mas; set(k, get(k) + 1); if(puntosDe(f) > PUNTOS) set(k, get(k) - 1); return pintar(); }
        if(menos){ const k = menos.dataset.menos; set(k, Math.max(0, get(k) - 1)); return pintar(); }
        if(t.closest('[data-ok]')){
          if(puntosDe(f) > PUNTOS) return;
          f.nombre = q('[data-nombre]').value.trim().slice(0, 40); f.armaNombre = q('[data-arma]').value.trim().slice(0, 40) || 'Garras';
          return fin(guardar(S, normForma(f)));
        }
      });
      document.body.appendChild(fondo);
      pintar();
    });
  }

  /* 🐺 Transformarse: el estado (los atributos a 9 y lo que compró de Defensa y resistencias) y el arma natural, equipada. Los atributos se llevan a
     9 desde lo que tiene ahora (si después algo le suma, suma encima). → el estado. */
  function transformar(S){
    const f = forma(S);
    if(!f) return null;
    volver(S);
    let fin = {};
    try{ fin = (typeof FichaCalculo !== 'undefined' ? FichaCalculo.calcular(S).final : {}) || {}; }catch(e){}
    const mods = [];
    ['fue', 'con', 'des', 'agl'].forEach(k => { const v = Number(fin[k]); const d = Number.isFinite(v) ? ATRIB - v : 0; if(d) mods.push({stat: k, val: d}); });
    if(f.def) mods.push({stat: 'def', val: f.def});
    if(f.defEsp) mods.push({stat: 'armadmg', val: f.defEsp});
    if(f.resEsp) mods.push({stat: 'resmg', val: f.resEsp});
    f.crit.forEach((v, i) => { if(v) mods.push({stat: 'tipo' + (i + 1), val: v}); });
    const nom = f.nombre || 'Transformado';
    const e = {nombre: 'Transformado', polaridad: 'buff', permanente: true, turnos: 0, activo: true, stacks: 1, transformado: true, mods,
      detalle: `${nom}: Fuerza, Constitución, Destreza y Agilidad 9; pelea con lo natural (${resumen(f)}). No puede usar sus otras habilidades, pero sigue comandando a sus invocaciones. Dura hasta que la corta (la misma habilidad) o cae. ⚙ Automatizado.`};
    S.efectos = Array.isArray(S.efectos) ? S.efectos : [];
    S.efectos.push(e);
    S.inventario = Array.isArray(S.inventario) ? S.inventario : [];
    S.inventario.push({id: ARMA_ID, nombre: f.armaNombre, tipoItem: 'arma_1m', tipoDado: f.tipoDado, peso: f.peso, danoFijo: 0, danoAmplificado: 0, natural: true,
      equipado: true, transformacion: true, ranuras: 0, mods: [], efectosGolpe: [], detalle: `El arma natural de tu forma: ${dadosArma(f)}d${f.tipoDado}. Se va al volver a tu forma.`});
    return e;
  }
  // Volver a la forma normal: se van el estado y el arma natural. → true si estaba transformado.
  function volver(S){
    if(!S) return false;
    const antes = (S.efectos || []).length + (S.inventario || []).length;
    if(Array.isArray(S.efectos)) S.efectos = S.efectos.filter(e => !(e && e.transformado));
    if(Array.isArray(S.inventario)) S.inventario = S.inventario.filter(i => !(i && i.transformacion));
    return (S.efectos || []).length + (S.inventario || []).length !== antes;
  }
  // Si ya no está transformado (cayó: se le fueron los estados; o le sacaron el estado a mano), el arma natural se va. → true si sacó algo.
  function alDia(S){
    if(!S || !Array.isArray(S.inventario) || activo(S) || !S.inventario.some(i => i && i.transformacion)) return false;
    S.inventario = S.inventario.filter(i => !(i && i.transformacion));
    return true;
  }

  /* Antes de cobrar (FichaAcciones.ejecutarHabilidad): transformado → ¿volver? (sin costo); sin forma → se arma primero; con forma → transformarse
     o editarla. → 'transformar' (sigue: cobra y se transforma) o null (ya está, o canceló). */
  async function antesDeUsar(S, it, ui){
    const elegir = ui.elegir || ((t, op) => Confirmar.elegir(t, op));
    const preguntar = ui.confirmar || ((t, o) => Confirmar.preguntar(t, o));
    if(activo(S)){
      if(!(await preguntar('Estás transformado. ¿Volvés a tu forma normal? (no cuesta nada)', {titulo: it.nombre, icono: '🐺', si: 'Volver', no: 'Seguir transformado'}))) return null;
      volver(S);
      ui.cambio(['efectos', 'equipo', 'vitals', 'refresh']);
      ui.toast(`🐺 ${it.nombre}: volviste a tu forma normal`);
      if(ui.mesaHabilidad) ui.mesaHabilidad(`${it.nombre}: vuelve a su forma`, 'Deja de estar transformado: vuelve a pelear con su equipo y puede usar sus habilidades.');
      return null;
    }
    if(!forma(S)){
      const f = await (ui.editarForma || editar)(S, {si: 'Guardar y transformarme'});
      if(!f) return null;
      ui.cambio(['meta']);
      return 'transformar';
    }
    const op = await elegir(`Tu forma: ${resumen(forma(S))}`, {titulo: it.nombre, icono: '🐺', no: 'Cancelar', opciones: [
      {valor: 'transformar', texto: '🐺 Transformarme', detalle: `${it.costo || 0} SP${it.nitrosCosto ? ` y ${it.nitrosCosto} No2` : ''}`},
      {valor: 'editar', texto: '✏ Editar mi forma', detalle: 'El arma natural y los 10 puntos (no cuesta nada)'}]});
    if(op === 'editar'){ const f = await (ui.editarForma || editar)(S); if(f){ ui.cambio(['meta']); ui.toast('🐺 Tu forma quedó guardada'); } return null; }
    return op === 'transformar' ? 'transformar' : null;
  }

  return {PUNTOS, COSTO, ATRIB, TIPOS, ARMA_ID, normForma, puntosDe, forma, activo, resumen, editar, transformar, volver, alDia, antesDeUsar};
})();
if(typeof window !== 'undefined') window.Transformacion = Transformacion;
