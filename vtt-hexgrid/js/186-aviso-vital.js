/* 🎚 El GM cambia a mano la vida, el SP o los No2 de un personaje (N18, dueño, 2026-12-23: «que el GM pueda editar a mano desde los circulitos… Que a los
   jugadores se les notifique con un cartelito que se despliegue desde arriba, un botón aceptar y un contador de 30 segundos: si no aceptan, se cierra solo»).
   - `puedoEditarVital(t)`: quién puede tocar los círculos del token (js/10): lo de siempre (`puedoCambiarVida`, js/09) y además el GM en los personajes
     y sus invocaciones. `puedoCambiarVida` no se tocó: también decide otras cosas (quién rompe el sigilo, js/03).
   - `vitalAvisar(t, …)`: si quien cambió es el GM y el personaje es de otro, le manda el momento `vital-gm` a su dueño (`datos.paraUid`); nadie más lo ve.
   - El cartelito: arriba al centro, sin oscurecer ni frenar el mapa. Uno por personaje: si el GM cambia otra cosa mientras está abierto, se suma ahí
     (lo que se cambió dos veces queda en un renglón, del primer valor al último) y los 30 segundos vuelven a empezar. */
'use strict';
const AvisoVital = (() => {
  const NOMBRE = {hp: '❤ Vida', sp: '💧 SP', no2: '⚡ No2', spmax: '💧 SP máximo'};
  const SEGUNDOS = 30;
  const n = v => { const x = Math.round(Number(v) * 100) / 100; return String(Number.isFinite(x) ? x : 0).replace('-', '−').replace('.', ','); };
  // Suma un cambio a los renglones que ya había: la misma cosa cambiada otra vez conserva el valor del principio.
  function sumar(filas, c){
    const i = filas.findIndex(f => f.clave === c.clave);
    if(i < 0) return [...filas, {clave: c.clave, antes: c.antes, despues: c.despues, golpe: c.golpe || 0}];
    return filas.map((f, j) => j === i ? {...f, despues: c.despues, golpe: 0} : f);
  }
  function renglon(f){
    const dif = Number(f.despues) - Number(f.antes);
    return {nombre: NOMBRE[f.clave] || f.clave, valor: dif ? `${n(f.antes)} → ${n(f.despues)}` : `quedó en ${n(f.despues)}`, dif: dif ? (dif > 0 ? '+' : '') + n(dif) : '',
      nota: f.golpe ? `un golpe de ${n(f.golpe)}` : ''};
  }
  return {NOMBRE, SEGUNDOS, sumar, renglon};
})();
function puedoEditarVital(t){
  return puedoCambiarVida(t) || (!!t && soyGM && t.tipo === 'pj' && !!t.fichaId && !!fbUsuario && !pausaSoloMirar() && !!vinculo(t));
}
function vitalAvisar(t, c){   // c: {clave: 'hp' | 'sp' | 'no2' | 'spmax', antes, despues, golpe}
  if(!soyGM || !t || t.tipo !== 'pj' || !fbUsuario || c.despues === undefined || c.despues === null) return;
  const v = vinculo(t);
  if(!v || !v.duenoUid || v.duenoUid === fbUsuario.uid || (num(c.antes) === num(c.despues) && !c.golpe)) return;
  const nombre = nombreDe(t);
  toast(`🎚 ${nombre}: ${AvisoVital.NOMBRE[c.clave]} ${fmt(num(c.antes))} → ${fmt(num(c.despues))} · le avisé a su jugador`);
  momentoAbrir({tipo: 'vital-gm', icono: '🎚', titulo: 'El GM cambió un valor', estado: 'listo',
    datos: {paraUid: v.duenoUid, ref: String(t.fichaId), nombre, clave: c.clave, antes: num(c.antes), despues: num(c.despues), ...(c.golpe ? {golpe: num(c.golpe)} : {})}});
}
const vitalVistos = new Set(), vitalCartas = new Map();   // ref del personaje → {el, filas, nombre, hasta, reloj}
function vitalRecibido(id, d){
  const x = d && d.datos;
  if(!x || !fbUsuario || x.paraUid !== fbUsuario.uid || vitalVistos.has(id)) return;
  vitalVistos.add(id);
  const c = vitalCartas.get(x.ref) || {el: null, filas: [], reloj: 0};
  c.nombre = x.nombre; c.filas = AvisoVital.sumar(c.filas, x); c.hasta = Date.now() + AvisoVital.SEGUNDOS * 1000;
  vitalCartas.set(x.ref, c);
  vitalPintar(x.ref);
}
function vitalCerrar(ref){
  const c = vitalCartas.get(ref);
  if(!c) return;
  clearInterval(c.reloj); vitalCartas.delete(ref);
  c.el.classList.add('se-va');
  setTimeout(() => c.el.remove(), 260);
}
function vitalPintar(ref){
  const c = vitalCartas.get(ref);
  let col = document.getElementById('aviso-vital-col');
  if(!col){
    const s = document.createElement('style');
    s.textContent = `#aviso-vital-col{position:fixed;top:calc(62px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:99600;width:min(400px,92vw);display:flex;flex-direction:column;gap:8px;pointer-events:none}
      .aviso-vital{pointer-events:auto;overflow:hidden;background:#141a26;color:#e6e9f2;border:1px solid #39435c;border-top:3px solid var(--brass,#E0A458);border-radius:4px 4px 12px 12px;box-shadow:0 12px 30px rgba(0,0,0,.55);font:500 14px/1.4 system-ui,sans-serif;animation:aviso-vital-baja .32s cubic-bezier(.2,.9,.3,1.1)}
      .aviso-vital.se-va{opacity:0;transform:translateY(-24px);transition:opacity .24s,transform .24s}
      @keyframes aviso-vital-baja{from{transform:translateY(-120%);opacity:0}to{transform:none;opacity:1}}
      .aviso-vital .dentro{padding:12px 16px}
      .aviso-vital h4{margin:0 0 8px;font:700 14px/1.3 system-ui,sans-serif}
      .aviso-vital .fila{display:flex;align-items:baseline;gap:8px;padding:3px 0}
      .aviso-vital .fila .que{flex:1;color:#c7cee2}
      .aviso-vital .fila b{font-size:18px;font-variant-numeric:tabular-nums}
      .aviso-vital .fila .dif{min-width:34px;text-align:right;font-weight:700;font-variant-numeric:tabular-nums;color:#8fd6a0}
      .aviso-vital .fila .dif.baja{color:#ff9a8d}
      .aviso-vital .pie{display:flex;align-items:center;gap:12px;margin-top:10px}
      .aviso-vital .pie button{background:var(--brass,#E0A458);color:#14110c;border:0;border-radius:8px;padding:8px 18px;font:700 14px system-ui,sans-serif;cursor:pointer}
      .aviso-vital .pie span{color:#9aa4bd;font-size:12.5px;font-variant-numeric:tabular-nums}
      .aviso-vital .barra{height:3px;background:var(--brass,#E0A458);transform-origin:left;opacity:.75}
      @media (prefers-reduced-motion:reduce){.aviso-vital{animation:none}}`;
    document.head.appendChild(s);
    col = document.createElement('div'); col.id = 'aviso-vital-col'; document.body.appendChild(col);
  }
  if(!c.el){ c.el = document.createElement('div'); c.el.className = 'aviso-vital'; c.el.setAttribute('role', 'status'); col.appendChild(c.el); }
  c.el.innerHTML = `<div class="dentro"><h4>🎚 El GM le cambió esto a ${esc(c.nombre)}</h4>${c.filas.map(f => { const r = AvisoVital.renglon(f);
    return `<div class="fila"><span class="que">${r.nombre}${r.nota ? ` <small>(${esc(r.nota)})</small>` : ''}</span><b>${r.valor}</b><span class="dif${r.dif.startsWith('−') ? ' baja' : ''}">${r.dif}</span></div>`; }).join('')}
    <div class="pie"><button type="button">Aceptar</button><span></span></div></div><div class="barra"></div>`;
  c.el.querySelector('button').onclick = () => vitalCerrar(ref);
  const tic = () => {
    const falta = c.hasta - Date.now();
    if(falta <= 0){ vitalCerrar(ref); return; }
    c.el.querySelector('.pie span').textContent = `se cierra solo en ${Math.ceil(falta / 1000)} s`;
    c.el.querySelector('.barra').style.transform = `scaleX(${falta / (AvisoVital.SEGUNDOS * 1000)})`;
  };
  clearInterval(c.reloj); c.reloj = setInterval(tic, 250); tic();
}
