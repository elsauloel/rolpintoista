/* =========================================================
   💥 EXPLOTA AL MORIR — la pasiva configurable de los creeps (2026-12-17, dueño: «que "explota al morir", al seleccionarlo te pida que le
   configures: daño (cantidad y tipo), efectos adicionales, tamaño de la explosión»; para las ratas de la pelea final de las minas: «daño tóxico en
   flor alrededor, y dejando veneno»). Respuestas del dueño (P477): «se puede esquivar con dodge roll, siempre que tenga No2 disponibles»; les pega
   también a sus aliados; «puede ser una de las opciones: deja una zona (de acuerdo a su elemento)».

   La pasiva (comun/pasivas.js, poolId 'explota-al-morir') lleva `explota` = la configuración:
     {dano: '2d6', tipo: 'toxico', directo: false, radio: 1, efectos: [{nombre, pct, turnos, stacks}], zona: null | {turnos, dano, estado}}
   GM Tools la pide al sumarla y con «⚙ Configurar» (gm-toolset/js/02). El mapa (vtt-hexgrid/js/175) la hace estallar cuando el creep cae: la
   secuencia del Meteoro (js/118, `estalla`): de a uno, «¿esquiva?» (dodge roll, si le quedan No2), una sola tirada de daño para todos y los efectos.

   ExplotaMorir.normalizar(cfg) · texto(cfg, {revienta}) · hab(cfg, nombre, statDe, con, verbo) · zonaDe(tipo) · pedir(cfg, {titulo, revienta}) → Promise<cfg | null>

   💥 Revienta (2026-12-21, dueño, P484): la misma configuración como efecto de una HABILIDAD de creep (`h.revienta`, con `sobrevive` opcional). La
   arma el editor de habilidades de creep (comun/creep-editor.js, paso «🪤 Trampa · 💥»); el mapa la hace estallar en su casilla al usarla
   (vtt-hexgrid/js/175 `reventarDeHabilidad`): muere al reventar salvo `sobrevive`, y si además tiene «Explota al morir» no explota dos veces.
   ========================================================= */
const ExplotaMorir = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const n = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const TIPOS = [['fisico', 'Físico'], ['fuego', 'Fuego'], ['hielo', 'Hielo'], ['rayo', 'Eléctrico'], ['toxico', 'Tóxico'], ['acido', 'Ácido'],
    ['arcano', 'Arcano'], ['siniestro', 'Siniestro'], ['luz', 'Luz']];
  const NOMBRE = {fisico: 'físico', fuego: 'de fuego', hielo: 'de hielo', rayo: 'eléctrico', toxico: 'tóxico', acido: 'ácido', arcano: 'arcano', siniestro: 'siniestro', luz: 'de luz'};
  const ICONO = {fisico: '💥', fuego: '🔥', hielo: '❄', rayo: '⚡', toxico: '☣', acido: '🧪', arcano: '✨', siniestro: '🌑', luz: '☀'};
  // Lo que deja en el piso cada elemento (se puede cambiar): el daño y/o el estado a quien empieza el turno adentro.
  const ZONA = {
    fisico: {nombre: 'escombros', dano: '', estado: 'Lento', color: '#8a7a66'},
    fuego: {nombre: 'fuego', dano: '1d4', estado: '', color: '#D9531E'},
    hielo: {nombre: 'suelo congelado', dano: '', estado: 'Lento', color: '#9FD3E8'},
    rayo: {nombre: 'chispas', dano: '1d4', estado: '', color: '#e8d84a'},
    toxico: {nombre: 'charco de veneno', dano: '', estado: 'Veneno', color: '#6fbf4a'},
    acido: {nombre: 'charco de ácido', dano: '1d4', estado: '', color: '#a6d63a'},
    arcano: {nombre: 'restos arcanos', dano: '1d4', estado: '', color: '#9B7BD4'},
    siniestro: {nombre: 'sombras', dano: '1d4', estado: '', color: '#6b4a8a'},
    luz: {nombre: 'resplandor', dano: '', estado: 'Encandilado', color: '#f3e7a8'}
  };
  const DEF = {dano: '2d6', tipo: 'fisico', directo: false, radio: 1, efectos: [], zona: null};
  const tipoOk = t => TIPOS.some(([k]) => k === t) ? t : 'fisico';
  const formulaOk = f => { const s = String(f || '').replace(/\s+/g, '').slice(0, 20); return /^(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/i.test(s) ? s : ''; };
  function zonaDe(tipo){ const z = ZONA[tipoOk(tipo)]; return {turnos: 2, dano: z.dano, estado: z.estado}; }
  function normalizar(c){
    c = c && typeof c === 'object' ? c : {};
    const tipo = tipoOk(c.tipo);
    const efectos = (Array.isArray(c.efectos) ? c.efectos : []).filter(e => e && String(e.nombre || '').trim()).slice(0, 3).map(e => ({
      nombre: String(e.nombre).trim().slice(0, 40), pct: Math.max(10, Math.min(100, Math.round(n(e.pct) / 10) * 10 || 100)),
      turnos: Math.max(0, Math.min(10, Math.round(n(e.turnos)))), stacks: Math.max(0, Math.min(10, Math.round(n(e.stacks))))}));
    const z = c.zona && typeof c.zona === 'object' ? c.zona : null;
    return {dano: formulaOk(c.dano) || DEF.dano, tipo, directo: !!c.directo, radio: Math.max(1, Math.min(3, Math.round(n(c.radio)) || 1)), efectos,
      ...(c.sobrevive ? {sobrevive: true} : {}),   // 💥 Revienta (habilidad): no muere al reventar (2026-12-21)
      zona: z ? {turnos: Math.max(1, Math.min(6, Math.round(n(z.turnos)) || 2)), dano: formulaOk(z.dano), estado: String(z.estado || '').trim().slice(0, 40)} : null};
  }
  const casillas = r => 1 + 3 * r * (r + 1);   // 1 → 7 (la flor), 2 → 19, 3 → 37
  function efectoTxt(e){
    return `${e.pct < 100 ? e.pct + ' % de ' : ''}${e.nombre}${e.stacks ? ' ×' + e.stacks : ''}${e.turnos ? ` (${e.turnos} turno${e.turnos === 1 ? '' : 's'})` : ''}`;
  }
  function zonaTxt(c){
    const z = c.zona;
    if(!z) return '';
    const que = [z.dano ? `${z.dano} ${NOMBRE[c.tipo]}` : '', z.estado ? z.estado : ''].filter(Boolean).join(' y ');
    return `Deja ${ZONA[c.tipo].nombre} ${z.turnos} turno${z.turnos === 1 ? '' : 's'}${que ? ` (${que} a quien empiece el turno adentro)` : ''}.`;
  }
  // `o.revienta` (2026-12-21, la habilidad «💥 Revienta»: el kamikaze): el mismo estallido, al usarla en vez de al caer.
  function texto(c, o){
    c = normalizar(c); o = o || {};
    const def = c.tipo === 'fisico' ? (c.directo ? 'directo, sin la Defensa' : 'lo frena la Defensa') : (c.directo ? `directo: solo lo frena la Res. ${NOMBRE[c.tipo].replace(/^de /, '')}` : 'lo frena la Defensa especial');
    return `${o.revienta ? (c.sobrevive ? 'Al usarla, revienta (y sigue en pie)' : 'Al usarla, revienta y muere') : 'Al caer, explota'}: ${c.dano} de daño ${NOMBRE[c.tipo]} (${def}) a todos los de alrededor, rivales y aliados, en ${c.radio === 1 ? 'flor (7 casillas)' : `radio ${c.radio} (${casillas(c.radio)} casillas)`}`
      + `${c.efectos.length ? ', y ' + c.efectos.map(efectoTxt).join(', ') : ''}. Cada uno tira primero su Evasión contra la Constitución de quien explota; quien la gana puede salir con un dodge roll (si le quedan No2). ${zonaTxt(c)}`
      + (o.revienta ? ` ⚙ Automatizado: el mapa la hace estallar en su casilla${c.sobrevive ? '' : ' y lo deja caído (si además tiene «Explota al morir», no explota dos veces)'}.`
        : ' ⚙ Automatizado: el mapa la hace estallar cuando cae.');
  }
  // El área para el mapa (vtt-hexgrid/js/13 dueloElegirAreaMapa → la secuencia de js/118 con `estalla`).
  // `con`: la Constitución de quien explota (dueño, 2026-12-17: «la determina la constitución del personaje que explota»): la tirada contra la Evasión.
  function hab(c, nombre, statDe, con, verbo){
    c = normalizar(c);
    const nom = `💥 ${String(nombre || 'El creep').slice(0, 40)} ${verbo || 'explota'}`;
    const z = c.zona, zb = ZONA[c.tipo];
    return {nombre: nom.slice(0, 60), objetivo: 'area', radio: c.radio, tira: null, contra: [{modo: 'eva', stat: 'eva', etq: 'Evasión'}],
      dano: {formula: c.dano, tipo: c.tipo, ignoraDef: c.tipo !== 'fisico' || c.directo, ...(c.directo ? {directo: true} : {})},
      efectos: c.efectos.map(e => ({nombre: e.nombre, caras: e.pct >= 100 ? 1 : 10, exitos: e.pct >= 100 ? 1 : Math.round(e.pct / 10),
        ...(e.turnos ? {turnos: e.turnos} : {}), ...(e.stacks ? {stacks: e.stacks} : {}),
        spec: {nombre: e.nombre, ...(e.turnos ? {turnos: e.turnos} : {}), ...(e.stacks ? {stacks: e.stacks} : {})}})),   // el estado que pone (si no, sale «a mano»)
      soloDodge: true, meteoro: true, estalla: {tipo: c.tipo, icono: ICONO[c.tipo]}, explotaPdg: Math.max(1, Math.min(60, Math.round(n(con)) || 1)), fuegoAmigo: true,
      ...(z ? {zonaQueda: {turnos: z.turnos, nombre: zb.nombre, color: zb.color, altura: 'piso', ...(z.dano ? {dano: z.dano, tipoDano: c.tipo} : {}),
        ...(z.estado ? {estado: {nombre: z.estado}} : {}), ...(c.directo ? {directo: true} : {})}} : {})};
  }

  /* ---------- El cuadro para configurarla ---------- */
  const CSS = `
.exm-fondo{position:fixed;inset:0;z-index:100030;background:rgba(6,8,14,.62);display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,sans-serif}
.exm-caja{width:min(560px,100%);max-height:92vh;overflow:auto;background:#141a26;color:#e6e9f2;border:1px solid #39435c;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.6)}
.exm-cab{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#1b2232;border-bottom:1px solid #2a3348;font-weight:800;font-size:16px}
.exm-cab button{background:none;border:none;color:#9aa6c4;font-size:18px;cursor:pointer}
.exm-cuerpo{padding:12px 16px 16px;display:flex;flex-direction:column;gap:10px;font-size:14px}
.exm-fila{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.exm-fila>b{min-width:120px}
.exm-caja input,.exm-caja select{background:#1f2a40;color:#e6e9f2;border:1px solid #39435c;border-radius:8px;padding:5px 8px;font-size:14px}
.exm-caja input[type=number]{width:64px}
.exm-sep{font-weight:800;color:#ffd25a;margin-top:4px;border-top:1px solid #2a3348;padding-top:8px}
.exm-hint{font-size:12.5px;opacity:.8}
.exm-prev{background:#1a2030;border:1px solid #2a3348;border-radius:10px;padding:10px 12px;line-height:1.45;font-size:13px}
.exm-pie{display:flex;gap:8px;justify-content:center;margin-top:6px}
.exm-pie button{border:none;border-radius:10px;padding:9px 18px;font-size:14.5px;font-weight:700;cursor:pointer;background:#2d6cdf;color:#fff}
.exm-pie button.sec{background:#2a3348;color:#d6dcea}`;
  function estilos(){
    if(document.getElementById('explota-morir-css')) return;
    const s = document.createElement('style'); s.id = 'explota-morir-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function nombresEstados(){
    const base = typeof ESTADOS_PRESET !== 'undefined' ? ESTADOS_PRESET.map(e => e && !e.eligeElem && e.nombre).filter(Boolean) : ['Veneno', 'Sangrado', 'Quemadura', 'Lento', 'Ceguera', 'Stun', 'Armadura rota'];
    return [...new Set(base)].sort((a, b) => a.localeCompare(b, 'es'));
  }
  function pedir(cfg, o){
    o = o || {};
    estilos();
    const c0 = cfg ? normalizar(cfg) : {...DEF, efectos: []};
    const est = nombresEstados();
    const opsEst = sel => `<option value="">— ninguno —</option>` + est.map(x => `<option${x === sel ? ' selected' : ''}>${esc(x)}</option>`).join('')
      + (sel && !est.includes(sel) ? `<option selected>${esc(sel)}</option>` : '');
    const filaEf = (e, i) => `<div class="exm-fila" data-exm-ef="${i}"><select data-k="nombre">${opsEst(e && e.nombre)}</select>
      <input type="number" data-k="pct" min="10" max="100" step="10" value="${e ? e.pct : 100}" title="Chance"> %
      <input type="number" data-k="stacks" min="0" max="10" value="${e ? e.stacks : 0}" title="Stacks (0 = los del estado)"> stacks
      <input type="number" data-k="turnos" min="0" max="10" value="${e ? e.turnos : 0}" title="Turnos (0 = los del estado)"> turnos</div>`;
    const zi = c0.zona || zonaDe(c0.tipo);
    const fondo = document.createElement('div');
    fondo.className = 'exm-fondo';
    fondo.innerHTML = `<div class="exm-caja" role="dialog"><div class="exm-cab"><span>💥 ${esc(o.titulo || 'Explota al morir')}</span><button type="button" data-exm="no" title="Cerrar">✕</button></div>
      <div class="exm-cuerpo">
        <div class="exm-fila"><b>Daño</b><input data-exm-k="dano" value="${esc(c0.dano)}" size="8" placeholder="2d6">
          <select data-exm-k="tipo">${TIPOS.map(([k, t]) => `<option value="${k}"${k === c0.tipo ? ' selected' : ''}>${t}</option>`).join('')}</select>
          <label><input type="checkbox" data-exm-k="directo"${c0.directo ? ' checked' : ''}> directo</label></div>
        <div class="exm-hint">Directo: no lo frena la Defensa (ni la especial), solo la resistencia a ese tipo.</div>
        <div class="exm-hint">Primero cada uno tira su Evasión contra la Constitución de quien explota: quien la gana puede intentar salir con un dodge roll; quien pierde, se la come.</div>
        <div class="exm-fila"><b>Tamaño</b><select data-exm-k="radio">${[1, 2, 3].map(r => `<option value="${r}"${r === c0.radio ? ' selected' : ''}>${r === 1 ? 'Flor (7 casillas)' : `Radio ${r} (${casillas(r)} casillas)`}</option>`).join('')}</select></div>
        <div class="exm-sep">Efectos adicionales (hasta 3)</div>
        ${[0, 1, 2].map(i => filaEf(c0.efectos[i], i)).join('')}
        <div class="exm-hint">Stacks y turnos en 0: los de siempre de ese estado.</div>
        <div class="exm-sep"><label><input type="checkbox" data-exm-k="zona"${c0.zona ? ' checked' : ''}> Deja una zona en el piso</label></div>
        <div class="exm-fila"><b>Dura</b><input type="number" data-exm-z="turnos" min="1" max="6" value="${zi.turnos}"> turnos</div>
        <div class="exm-fila"><b>Daño en la zona</b><input data-exm-z="dano" value="${esc(zi.dano)}" size="8" placeholder="(nada)"></div>
        <div class="exm-fila"><b>Estado en la zona</b><select data-exm-z="estado">${opsEst(zi.estado)}</select></div>
        <div class="exm-hint">Al cambiar el tipo de daño, la zona se carga con lo de ese elemento (lo podés cambiar).</div>
        ${o.revienta ? `<div class="exm-sep"><label><input type="checkbox" data-exm-k="sobrevive"${c0.sobrevive ? ' checked' : ''}> Sobrevive: no muere al reventar</label></div>
        <div class="exm-hint">Sin tildar, el creep queda caído al reventar (un kamikaze). Tildado, lanza la explosión y sigue en pie (una bomba).</div>` : ''}
        <div class="exm-prev" data-exm-prev></div>
        <div class="exm-pie"><button type="button" class="sec" data-exm="no">Cancelar</button><button type="button" data-exm="si">Guardar</button></div>
      </div></div>`;
    document.body.appendChild(fondo);
    const q = s => fondo.querySelector(s);
    const leer = () => normalizar({
      dano: q('[data-exm-k=dano]').value, tipo: q('[data-exm-k=tipo]').value, directo: q('[data-exm-k=directo]').checked, radio: q('[data-exm-k=radio]').value,
      efectos: [...fondo.querySelectorAll('[data-exm-ef]')].map(f => ({nombre: f.querySelector('[data-k=nombre]').value, pct: f.querySelector('[data-k=pct]').value,
        stacks: f.querySelector('[data-k=stacks]').value, turnos: f.querySelector('[data-k=turnos]').value})),
      zona: q('[data-exm-k=zona]').checked ? {turnos: q('[data-exm-z=turnos]').value, dano: q('[data-exm-z=dano]').value, estado: q('[data-exm-z=estado]').value} : null,
      sobrevive: !!(q('[data-exm-k=sobrevive]') && q('[data-exm-k=sobrevive]').checked)});
    const previa = () => { q('[data-exm-prev]').textContent = texto(leer(), {revienta: !!o.revienta}); };
    previa();
    return new Promise(res => {
      const fin = v => { fondo.remove(); document.removeEventListener('keydown', tecla, true); res(v); };
      const tecla = e => { if(e.key === 'Escape'){ e.stopPropagation(); fin(null); } };
      document.addEventListener('keydown', tecla, true);
      fondo.addEventListener('input', previa);
      fondo.addEventListener('change', e => {
        if(e.target.matches('[data-exm-k=tipo]')){ const z = zonaDe(e.target.value); q('[data-exm-z=dano]').value = z.dano; q('[data-exm-z=estado]').innerHTML = opsEst(z.estado); }
        previa();
      });
      fondo.addEventListener('click', e => {
        if(e.target === fondo) return fin(null);
        const b = e.target.closest('[data-exm]');
        if(!b) return;
        if(b.dataset.exm === 'si'){
          if(!formulaOk(q('[data-exm-k=dano]').value)){ q('[data-exm-k=dano]').focus(); q('[data-exm-k=dano]').style.borderColor = '#c0394f'; return; }
          fin(leer());
        }else fin(null);
      });
    });
  }
  return {TIPOS, ZONA, DEF, normalizar, texto, hab, zonaDe, pedir, casillas};
})();
if(typeof window !== 'undefined') window.ExplotaMorir = ExplotaMorir;
