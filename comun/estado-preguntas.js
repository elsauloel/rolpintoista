/* =========================================================
   PREGUNTAS AL ACTIVAR UN ESTADO ALTERADO PRESET (2026-09-24, pedido del dueño)
   Cada preset de estado alterado ya trae definido QUÉ hace (su efecto), pero no sus cantidades: al elegirlo aparece un cartelito
   que pregunta de a una: cuánto HP (cura o daña por turno), cuántos HP tiene el escudo, cuántos stacks, cuánto suma o resta
   cada bono y, al final, cuántos turnos dura — o "sin límite" (no vence). Recién con las respuestas se crea el estado.

   Uso (lo llaman la ficha y gm-tools cuando se activa un preset estándar):
     const armado = await EstadoPreguntas.pedir(preset, {hp: 'hpturno', statLabel: id => 'Daño'});   // null = canceló
   `cfg.hp` es el nombre del campo de HP por turno del preset (la ficha usa `hpturno`, gm-tools `hpTurno`) y `cfg.statLabel`
   traduce el id de un stat a su nombre. Devuelve una copia del preset con las respuestas puestas; si no hay nada que preguntar,
   devuelve el preset tal cual. `EstadoPreguntas.chips(preset, cfg)` da lo que se va a preguntar, para mostrar en la tarjeta.
   Desde 2026-10-02 (tanda 5 de docs/plan-paso-a-paso.md) las preguntas se hacen en la ventana común paso a paso
   (comun/paso-a-paso.js): una pregunta por paso, con su pestaña («HP del escudo», «Turnos»…) y «✔ Listo» en el último.
   ========================================================= */
const EstadoPreguntas = (() => {
  const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const conf = cfg => ({hp: 'hpturno', statLabel: id => id, ...(cfg || {})});

  // Qué hay que preguntar de un preset, en orden: HP, escudo, stacks, bonos y por último la duración.
  function preguntas(p, cfg){
    cfg = conf(cfg);
    const qs = [];
    if(p.eligeElem) qs.push({clave: 'elementos', tipo: 'elementos', etiqueta: 'Elemento', texto: '¿A qué elemento? (podés marcar más de uno)'});   // 🧪 (dueño, 2026-12-22)
    const hp = num(p[cfg.hp]);
    // Veneno (regla del dueño, 2026-09-25): el daño por stack es SIEMPRE 1 HP, así que no se pregunta: solo cuántos stacks (y los turnos).
    if(hp && !p.esVeneno){
      qs.push({clave: 'hp', etiqueta: hp > 0 ? 'HP que cura' : 'Daño (HP)', min: 1, inicial: (p.esSangrado || p.esQuemadura) && num(p.stacks) > 0 ? num(p.stacks) : Math.abs(hp),
        texto: hp > 0 ? '¿Cuánto HP cura por turno?' : (p.esVeneno && num(p.stacks) > 1 ? '¿Cuánto daño (HP) hace por turno, por cada stack?' : '¿Cuánto daño (HP) hace por turno?')});
    }
    if(num(p.escudoMagico) > 0) qs.push(p.excedenteVida ? {clave: 'escudo', etiqueta: 'Excedente', min: 1, inicial: num(p.escudoMagico), texto: '¿Cuántos HP de vida extra tiene?'} : {clave: 'escudo', etiqueta: 'HP del escudo', min: 1, inicial: num(p.escudoMagico), texto: '¿Cuántos HP tiene el escudo?'});
    // ❤ El tope de la Vida extra ya no se pregunta (P354, 2026-11-26: «que la vida extra siempre tenga el tope de 50%»): es siempre el 50 % de la vida
    // máxima y lo hace cumplir Combatiente.agregarEstado. Antes (2026-09-27) se preguntaba uno, solo como recordatorio (`excedenteTope`, «Sin tope»).
    { const std = typeof ESTADOS_DURACION !== 'undefined' && p && ESTADOS_DURACION[p.nombre]; if(std && num(std.escudo) > 0 && num(p.escudoMagico) > 0) qs[qs.length - 1].inicial = num(std.escudo); }   // ⭐ la cantidad estándar
    if(num(p.escudoMagico) > 0 && p.excedenteVida) qs[qs.length - 1].texto = '¿Cuántos HP de vida extra tiene? (tope: el 50 % de su vida máxima)';
    // Sangrado no: sus stacks SON el daño (N de daño = N stacks de 1 HP), ya salen de la pregunta de HP.
    // ❄ La Escarcha (dueño, 2026-12-01: «tienen un número que puede ser variable (1 o más)… deberían tener ese valor como variable»): se preguntan sus stacks.
    // (y «un paso de acomodarlo al cargarlo desde +Estado: esa variable, cantidad de turnos, y después Listo»): todos los que van por stacks
    // (Combatiente.stacksAMano) lo preguntan; el Sangrado y la Quemadura, como «Daño» (sus stacks son el daño).
    const vaPorStacks = p.esEscarcha || (typeof Combatiente !== 'undefined' && Combatiente.stacksAMano && Combatiente.stacksAMano(p));
    if(vaPorStacks && !p.esSangrado && !p.esQuemadura) qs.push({clave: 'stacks', etiqueta: 'Stacks', min: 1, inicial: Math.max(1, num(p.stacks) || 1),
      texto: p.esEscarcha ? '¿Cuántos stacks? (cada uno: −1 a sus No2 máximos)' : p.esVeneno ? '¿Cuántos stacks? (cada uno: 1 de daño por turno)' : '¿Cuántos stacks?'});
    else if(num(p.stacks) > 1 && !p.esSangrado && !p.esQuemadura) qs.push({clave: 'stacks', etiqueta: 'Stacks', min: 1, inicial: num(p.stacks), texto: '¿Cuántos stacks?'});
    /* (dueño, 2026-12-01: «hacelo así por ahora») Los bonos de un estado de fábrica ya traen su número (Bendecido +1 a todo, Endurecido +3…): no se
       pregunta cada uno —se usan tal cual; para cambiarlos, «Editar» en la tarjeta—. Solo con cfg.preguntarMods (nadie lo usa hoy) se vuelven a preguntar. */
    if(!p.armaduraRota && cfg.preguntarMods){   // Armadura rota resta 1 por acumulación: es la regla, no una cantidad a elegir
      (p.mods || []).forEach((m, i) => {
        if(!m || !m.stat) return;
        const v = num(m.val), nombre = cfg.statLabel(m.stat);
        qs.push({clave: 'mod' + i, etiqueta: nombre, min: 1, inicial: Math.abs(v) || undefined, texto: v < 0 ? `¿Cuánto resta a ${nombre}?` : `¿Cuánto suma a ${nombre}?`});
      });
    }
    // ❤ Vida máxima + / − (N28, dueño, 2026-12-24): cuánto, el primer mod.
    if(p.preguntaCuanto && (p.mods || [])[0] && !cfg.preguntarMods) qs.push({clave: 'mod0', etiqueta: 'Cuánto', min: 1, inicial: Math.abs(num(p.mods[0].val)), texto: p.preguntaCuanto});
    // 🛡 La Piel de hierro (P433, dueño 2026-12-01: «es 3 + el nivel de quien la castea»): el nivel de quien la lanza (cfg.nivel: el propio en la ficha,
    // el del creep en GM Tools, el de quien la recibe en el mapa; se cambia igual).
    if(p.nivelLanza) qs.push({clave: 'nivel', etiqueta: 'Nivel de quien la lanza', min: 1, inicial: num(cfg.nivel) > 0 ? num(cfg.nivel) : undefined,
      texto: `¿Qué nivel tiene quien la lanza? (suma ${num(p.nivelLanza.base)} + ese nivel a ${(p.nivelLanza.stats || []).map(s => cfg.statLabel(s)).join(' y ')})`});
    // ⭐ La duración estándar de un estado del core (2026-12-01, ESTADOS_DURACION en comun/estados-presets.js): el recuadro viene con ese número (se cambia igual).
    const std = typeof ESTADOS_DURACION !== 'undefined' && p && ESTADOS_DURACION[p.nombre];
    const stdT = std && num(std.turnos) > 0 ? num(std.turnos) : 0;
    qs.push({clave: 'turnos', etiqueta: 'Turnos', min: 1, turnos: true, sinLimiteInicial: stdT ? false : !!p.permanente, ...(p.eligeElem || p.preguntaCuanto ? {sinLimiteTexto: 'Permanente (no vence: dura hasta que se lo saquen)'} : {}), inicial: stdT || (num(p.turnos) > 0 ? num(p.turnos) : undefined), texto: '¿Cuántos turnos dura?'});
    return qs;
  }

  // Lo que el preset va a preguntar, en palabras cortas (para la tarjeta del selector).
  const chips = (p, cfg) => preguntas(p, cfg).map(q => q.etiqueta);
  /* Lo que muestra la tarjeta del selector (2026-12-01): lo que hace en corto («Defensa +3», «+1 a todas sus tiradas», «Res. crítico +1»), lo que se
     va a preguntar («HP que cura: a elegir») y la duración estándar («2 turnos»). */
  function tarjeta(p, cfg){
    cfg = conf(cfg);
    const out = [], sg = v => (v > 0 ? '+' : '') + v;
    const mods = p.armaduraRota ? [] : (p.mods || []).filter(m => m && m.stat && num(m.val));
    if(mods.length >= 8 && mods.every(m => num(m.val) === num(mods[0].val))) out.push(`${sg(num(mods[0].val))} a todas sus tiradas`);
    else{
      const tipos = mods.filter(m => /^tipo\d+$/.test(m.stat)), resto = mods.filter(m => !/^tipo\d+$/.test(m.stat));
      const porStack = p.esEscarcha || (typeof Combatiente !== 'undefined' && Combatiente.stacksAMano && Combatiente.stacksAMano(p)) ? ' por stack' : '';   // (2026-12-01)
      const nl = p.nivelLanza && (p.nivelLanza.stats || []);
      resto.forEach(m => out.push(p.preguntaCuanto ? `Vida máxima ${sg(num(m.val))} (se elige)` : nl && nl.includes(m.stat) ? `${cfg.statLabel(m.stat)} +(${num(p.nivelLanza.base)} + nivel)` : `${cfg.statLabel(m.stat)} ${sg(num(m.val))}${porStack}`));
      if(tipos.length){
        const v = num(tipos[0].val);
        out.push(tipos.every(m => num(m.val) === v) && tipos.length >= 5 ? `Res. crítico ${sg(v)}` : tipos.map(m => `${cfg.statLabel(m.stat)} ${sg(num(m.val))}`).join(' · '));
      }
    }
    preguntas(p, cfg).filter(q => !q.turnos && q.clave !== 'nivel' && !p.preguntaCuanto).forEach(q => out.push(`${q.etiqueta}: a elegir`));
    const std = typeof ESTADOS_DURACION !== 'undefined' && p && ESTADOS_DURACION[p.nombre];
    if(std && std.sinTurnos) out.push(String(std.sinTurnos));
    else{ const t = std && num(std.turnos) > 0 ? num(std.turnos) : num(p.turnos); out.push(t > 0 ? `${t} turno${t === 1 ? '' : 's'}` : p.permanente ? 'Sin límite' : 'Turnos: a elegir'); }
    return out;
  }

  // Copia del preset con las respuestas puestas. resp = {clave: número} (turnos: null = sin límite).
  function aplicar(p, resp, cfg){
    cfg = conf(cfg);
    const r = structuredClone(p);
    if(p.eligeElem && resp.elementos){ const e = Combatiente.estadoElemental(p.eligeElem, resp.elementos); if(e){ r.nombre = e.nombre; r.detalle = e.detalle; } delete r.eligeElem; }
    if('hp' in resp){
      if(p.esSangrado || p.esQuemadura){ r[cfg.hp] = -1; r.stacks = resp.hp; }   // Sangrado sube de a 1 con cada aplicación: N stacks de 1 HP
      else r[cfg.hp] = (num(p[cfg.hp]) < 0 ? -1 : 1) * resp.hp;
    }
    if('escudo' in resp) r.escudoMagico = resp.escudo;
    if('tope' in resp) r.excedenteTope = resp.tope;   // null = sin tope
    if('stacks' in resp) r.stacks = resp.stacks;
    (p.mods || []).forEach((m, i) => { if(('mod' + i) in resp) r.mods[i].val = (num(m.val) < 0 ? -1 : 1) * resp['mod' + i]; });
    if('nivel' in resp && p.nivelLanza){ (r.mods || []).forEach(m => { if(m && (p.nivelLanza.stats || []).includes(m.stat)) m.val = num(p.nivelLanza.base) + num(resp.nivel); }); delete r.nivelLanza; }
    delete r.preguntaCuanto;
    if('turnos' in resp){
      if(resp.turnos === null){ r.permanente = true; r.turnos = 0; }
      else{ r.permanente = false; r.turnos = resp.turnos; }
    }
    return r;
  }

  function estilos(){
    if(document.getElementById('estado-preguntas-css')) return;
    const s = document.createElement('style');
    s.id = 'estado-preguntas-css';
    s.textContent = `
.ep-c .ep-pregunta{font-size:16px;font-weight:600;margin:4px 0 10px}
.ep-c .ep-detalle{font-size:13px;line-height:1.45;color:#B7A79E;background:rgba(255,255,255,.04);border-left:3px solid #6b5646;padding:8px 10px;border-radius:4px;margin:0 0 12px;white-space:pre-wrap}
.ep-c input[type=number],.ep-c input[type=text]{width:100%;box-sizing:border-box;font-size:18px}
.ep-c input:disabled{opacity:.4}
.ep-c .ep-sin{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px;cursor:pointer}
.ep-c .ep-sin input{width:auto;flex:none;margin:0}
.ep-c .ep-elems{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.ep-c .ep-elem{display:flex;gap:8px;align-items:center;padding:9px 10px;border:1px solid rgba(255,255,255,.18);border-radius:6px;font-size:15px;cursor:pointer}
.ep-c .ep-elem:has(input:checked){border-color:#D9A441;background:rgba(217,164,65,.14)}
.ep-c .ep-elem input{width:auto;flex:none;margin:0}`;
    document.head.appendChild(s);
  }

  // Muestra el cartelito, de a una pregunta. Devuelve una promesa: el preset armado, o null si se cancela.
  function pedir(preset, cfg){
    const qs = preguntas(preset, cfg);
    if(!qs.length) return Promise.resolve(preset);
    // (dueño, 2026-11-04: «en la grilla no se lee el texto entero… en ese menú debe estar la descripción completa»)
    return preguntar({titulo: 'Estado alterado', nombre: preset.nombre, detalle: String(preset.detalle || '').trim()}, qs, resp => aplicar(preset, resp, cfg));
  }

  // El cartelito genérico (2026-09-24): preguntas de a una con Siguiente/Atrás/Listo. cab = {titulo, nombre}. Cada pregunta:
  // tipo 'elementos' (2026-12-22): casillas con los 7 elementos; la respuesta es la lista (['fuego', 'acido']). `casilla: {clave, texto, inicial}`: una casilla
  // aparte en ese paso (la pasiva «Es racial»), que se responde en su propia clave. `alPie(crudo)`: un renglón que se actualiza al marcar.
  // {clave, texto, min, tipo?: 'numero' (por defecto) | 'texto', patron?, error?, opcional?, turnos?, sinLimiteInicial?}.
  // Al terminar llama a alTerminar(respuestas) y devuelve lo que ella devuelva (o null si se cancela).
  function preguntar(cab, qs, alTerminar){
    estilos();
    return new Promise(resolver => {
      // Lo escrito en cada pregunta (texto crudo) y si está marcado "sin límite"; se valida al pasar de paso y al terminar.
      const crudo = {}, sin = {};
      // Cada pregunta arranca con el valor del preset (2026-10-09: «Afortunado arranca en 3 turnos»), y se cambia igual.
      qs.forEach(q => { sin[q.clave] = !!((q.turnos || q.sinLimite) && q.sinLimiteInicial); if(q.casilla) crudo[q.casilla.clave] = !!q.casilla.inicial; crudo[q.clave] = q.tipo === 'elementos' ? [...(q.inicial || [])] : q.inicial !== undefined && q.inicial !== null && q.inicial !== '' ? String(q.inicial) : ''; });
      // Se resuelve una sola vez: con lo armado (Listo) o null (Cancelar, Escape). El aviso 'ep-cerrado' sale después de que la ventana
      // se cerró (la Botonera/Acciones del mapa se fijan si quedó algo abierto).
      let resuelta = false;
      const listo = valor => { if(resuelta) return; resuelta = true; resolver(valor); setTimeout(() => window.dispatchEvent(new Event('ep-cerrado')), 0); };
      // La respuesta de la pregunta k: {v} o {error}.
      const leer = k => {
        const q = qs[k];
        if((q.turnos || q.sinLimite) && sin[q.clave]) return {v: null};
        if(q.tipo === 'elementos') return crudo[q.clave].length ? {v: [...crudo[q.clave]]} : {error: 'Marcá al menos uno.'};
        const t = String(crudo[q.clave] ?? '').trim();
        if(q.tipo === 'texto'){
          if(!t && !q.opcional) return {error: 'Escribí algo.'};
          if(t && q.patron && !q.patron.test(t)) return {error: q.error || 'No es válido.'};
          return {v: t};
        }
        if(t === '' || !Number.isFinite(Number(t))) return {error: 'Escribí un número.'};
        const v = Math.round(num(t));
        if(v < q.min) return {error: `Tiene que ser ${q.min} o más.`};
        return {v};
      };
      const faltaAntes = i => { for(let k = 0; k < Math.min(i, qs.length); k++){ const x = leer(k); if(x.error) return `${qs[k].etiqueta || qs[k].texto}: ${x.error}`; } return ''; };
      function terminar(){
        const problema = faltaAntes(qs.length);
        if(problema){ api.aviso(problema); return false; }
        const resp = {};
        qs.forEach((q, k) => { resp[q.clave] = leer(k).v; if(q.casilla) resp[q.casilla.clave] = !!crudo[q.casilla.clave]; });
        listo(alTerminar(resp));
      }
      const campoDe = () => api.raiz.querySelector('#ep-valor');
      const api = PasoAPaso.abrir({
        titulo: `${cab.titulo} · ${cab.nombre}`, crear: true, z: 99990, ancho: 640, textoCrear: '✔ Listo',
        pasos: qs.map((q, k) => ({id: q.clave, nombre: q.etiqueta || 'Pregunta ' + (k + 1), html: () => {
          const conCheckSin = q.turnos || q.sinLimite, marcado = conCheckSin && sin[q.clave];
          return `<div class="ep-c">${cab.detalle ? `<div class="ep-detalle">${esc(cab.detalle)}</div>` : ''}<div class="ep-pregunta">${esc(q.texto)}</div>
            ${q.tipo === 'elementos'
              ? `<div class="ep-elems">${Object.entries(Combatiente.ELEMENTOS).map(([el, x]) => { const n = el === 'rayo' ? 'eléctrico' : x.etq.replace('Res. ', ''); return `<label class="ep-elem"><input type="checkbox" data-ep-elem="${el}"${crudo[q.clave].includes(el) ? ' checked' : ''}> ${x.icono} ${esc(n.charAt(0).toUpperCase() + n.slice(1))}</label>`; }).join('')}</div>
                ${q.casilla ? `<label class="ep-sin"><input type="checkbox" data-ep-casilla="${esc(q.casilla.clave)}"${crudo[q.casilla.clave] ? ' checked' : ''}> ${esc(q.casilla.texto)}</label>` : ''}
                ${q.alPie ? `<div class="hint" id="ep-pie" style="margin-top:10px">${esc(q.alPie(crudo))}</div>` : ''}`
              : q.tipo === 'texto'
              ? `<input type="text" id="ep-valor" placeholder="${esc(q.placeholder || 'Escribí acá')}" value="${esc(crudo[q.clave])}">`
              : `<input type="number" id="ep-valor" min="${q.min}" step="1" inputmode="numeric" placeholder="Escribí un número" value="${esc(crudo[q.clave])}"${marcado ? ' disabled' : ''}>`}
            ${conCheckSin ? `<label class="ep-sin"><input type="checkbox" id="ep-sin"${marcado ? ' checked' : ''}> ${esc(q.sinLimiteTexto || 'Sin límite (no vence: dura hasta que se lo saquen)')}</label>` : ''}</div>`;
        }, alMontar: (cuerpo, a) => { const c = a.raiz.querySelector('#ep-valor'); if(c && !c.disabled) setTimeout(() => c.focus(), 20); }})),
        puedeIr: i => faltaAntes(i),
        alInput: e => { const t = e.target; if(t.id === 'ep-valor') crudo[qs[api.paso()].clave] = t.value; },
        alCambio: e => {
          const t = e.target, q0 = qs[api.paso()];
          if(t.dataset.epElem || t.dataset.epCasilla){
            if(t.dataset.epElem){ const l = crudo[q0.clave].filter(x => x !== t.dataset.epElem); if(t.checked) l.push(t.dataset.epElem); crudo[q0.clave] = l; }
            else crudo[t.dataset.epCasilla] = t.checked;
            const pie = api.raiz.querySelector('#ep-pie'); if(pie && q0.alPie) pie.textContent = q0.alPie(crudo);
            return;
          }
          if(t.id !== 'ep-sin') return;
          sin[qs[api.paso()].clave] = t.checked;
          const c = campoDe();
          if(c){ c.disabled = t.checked; if(!t.checked) c.focus(); }
        },
        alTecla: e => {
          if(e.key !== 'Enter' || e.target.id !== 'ep-valor') return;
          e.preventDefault();
          if(api.paso() < qs.length - 1) api.irA(api.paso() + 1);
          else if(terminar() !== false) api.cerrar();
        },
        confirmarCancelar: '',
        alCrear: () => terminar(),
        alCancelar: () => listo(null),
      });
    });
  }

  return {preguntas, chips, tarjeta, aplicar, pedir, preguntar};
})();
