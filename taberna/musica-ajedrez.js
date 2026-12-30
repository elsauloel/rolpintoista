/* =========================================================
   🎵 LA MÚSICA Y LOS SONIDOS DEL AJEDREZ (dueño, 2026-12-26). Qué va en cada momento lo dice `Ajedrez.musica(D)`; acá solo se toca:
   · menú (la del tráiler, estirada) mientras se eligen las fichas · al empezar la partida, el final de ese tema
   · la pelea, una por mapa (herramientas/musica_mapas.py), en tres capas que van juntas y se suman (`nivel`) · el fuego, también una por mapa, más urgente, con su golpe de entrada.
   Los demás mp3 (taberna/musica/) los arma herramientas/musica_ajedrez.py. Los que se repiten llevan un pedacito de más, que es su propio principio:
   se repite desde AIRE hasta AIRE + lo que dura, y no se nota el empalme.
   Los efectos (`efecto(cuál, dentro de cuántos segundos, qué tan fuerte)`) van todos en efectos.mp3 (herramientas/efectos_ajedrez.py); cada vez salen un poquito distintos, para que no cansen.
   El ambiente (`ambiente(mapa)`): el fondo de ese lugar, muy bajito, y cada tanto uno de sus sonidos sueltos, al azar (herramientas/ambiente_ajedrez.py). Va con el 🔊.
   🎵 calla la música, 🔊 los efectos, y la barrita es el volumen de los dos. En el teléfono, cualquiera de los dos botones abre un menú con el volumen de cada uno y para silenciarlo (`menu`; dueño, 2026-12-28). Todo eso es de cada uno (localStorage). Los navegadores no dejan sonar nada hasta el primer clic.
   ========================================================= */
const MusicaAjedrez = (() => {
  const DURA = {menu: 75.8912, taberna: 46.944, bosque: 49.152, templo: 48.832, 'fuego-taberna': 45.056, 'fuego-bosque': 43.84, 'fuego-templo': 43.776}, AIRE = .15, VER = '1', VER_EF = '1', VER_AMB = '3', toco = [], CLAVE = 'taberna-musica';
  const PELEAS = ['taberna', 'bosque', 'templo'], deMapa = m => PELEAS.includes(m) ? m : PELEAS[0], temas = (t, m) => t === 'pelea' ? [1, 2, 3].map(i => deMapa(m) + i) : [t === 'fuego' ? 'fuego-' + deMapa(m) : t], dura = (t, m) => DURA[t === 'pelea' ? deMapa(m) : temas(t, m)[0]];
  let pref = {v: 60, no: false, sinEf: false}; try{ pref = {...pref, ...JSON.parse(localStorage.getItem(CLAVE) || '{}')}; }catch(_){} if(pref.vm == null) pref.vm = pref.v; if(pref.ve == null) pref.ve = pref.v;   // (cada uno con su volumen; antes era uno solo, `v`)
  let ctx = null, maestro = null, canal = null, canalEf = null, efectos = null, quiere = {t: '', nivel: 0, mapa: ''}, suena = null, turno = 0, tocaron = false, otraVez = 0;
  const cache = new Map();
  const DIR = new URL('musica/', document.currentScript.src).href;   // (al lado de este archivo: también lo usa el sitio propio del ajedrez, desde otra carpeta)
  const trae = n => { if(!cache.has(n)) cache.set(n, fetch(`${DIR}${n}.mp3?v=${VER}`).then(r => { if(!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { cache.delete(n); throw e; })); return cache.get(n); };
  const mudo = () => pref.no && pref.sinEf, fuerza = v => (v / 100) ** 1.6, gMus = () => pref.no ? 0 : fuerza(pref.vm), gEf = () => pref.sinEf ? 0 : fuerza(pref.ve);   // (el oído no es parejo: así la barra se siente pareja)
  function arranca(){
    if(ctx || !(window.AudioContext || window.webkitAudioContext)) return !!ctx;
    ctx = new (window.AudioContext || window.webkitAudioContext)(); maestro = ctx.createGain(); maestro.gain.value = 1;
    const tope = ctx.createDynamicsCompressor(); tope.threshold.value = -5; tope.ratio.value = 14; tope.attack.value = .003; tope.release.value = .2; maestro.connect(tope); tope.connect(ctx.destination);
    canal = ctx.createGain(); canal.gain.value = gMus(); canal.connect(maestro); canalEf = ctx.createGain(); canalEf.gain.value = gEf(); canalEf.connect(maestro); ctx.onstatechange = () => { if(ctx.state === 'running' && callada()) ctx.suspend().catch(() => {}); }; return true;
  }
  function voz(buf, cuando, vol, dura){
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(canal);
    if(dura){ s.loop = true; s.loopStart = AIRE; s.loopEnd = AIRE + dura; } s.start(cuando, dura ? AIRE : 0); return {s, g};
  }
  // Se va bajando hasta callarse.
  function calla(x, en, tarda){ x.voces.forEach(({s, g}) => { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, en, tarda / 4); try{ s.stop(en + tarda); }catch(_){} }); }
  const capa = (i, nivel) => i < nivel ? .8 : 0;
  async function va(){
    if(!ctx || pref.no) return;
    const q = quiere; if(suena && suena.t === q.t && (q.t === 'menu' || suena.mapa === deMapa(q.mapa))){ if(q.t === 'pelea') suena.voces.forEach((x, i) => x.g.gain.setTargetAtTime(capa(i, q.nivel), Math.max(ctx.currentTime, suena.desde), .7)); turno++; return; }   // (`turno++`: si se estaba bajando otra, ya no va)
    const yo = ++turno, antes = suena; clearTimeout(otraVez);
    if(!q.t){ if(antes) calla(antes, ctx.currentTime, 2.4); suena = null; return; }
    const entra = antes && antes.t === 'menu' && q.t === 'pelea' ? 'empieza' : antes && antes.t === 'pelea' && q.t === 'fuego' ? 'prende' : '';
    // La de otro mapa se va enseguida, sin esperar a que baje la nueva (dueño, 2026-12-30: jugaba en el templo con la música de la taberna).
    if(antes && antes.t !== 'menu' && antes.mapa !== deMapa(q.mapa)){ calla(antes, ctx.currentTime, 1.6); suena = null; }
    let b, e; try{ [b, e] = await Promise.all([Promise.all(temas(q.t, q.mapa).map(trae)), entra ? trae(entra) : null]); }catch(_){ if(yo === turno) otraVez = setTimeout(va, 5000); return; }   // (sin internet, se juega sin música, y prueba de nuevo cada tanto)
    if(yo !== turno || quiere.t !== q.t) return;   // (si mientras tanto cambió el nivel, abajo se usa el nuevo)
    const ya = ctx.currentTime + .06, espera = entra === 'empieza' ? 4.4 : entra === 'prende' ? 1.1 : antes ? .8 : 0;
    if(suena) calla(suena, ya, entra === 'empieza' ? .5 : entra ? 1.2 : 1.6);
    const golpe = e && voz(e, ya, 1), voces = b.map((x, i) => voz(x, ya + espera, q.t === 'pelea' ? capa(i, quiere.nivel) : .85, dura(q.t, q.mapa)));
    suena = {t: q.t, mapa: deMapa(q.mapa), desde: ya + espera, voces: golpe ? [...voces, golpe] : voces}; if(golpe) suena.voces = voces, golpe.s.onended = () => golpe.g.disconnect();
    // Lo que viene después se va bajando desde ahora, para que entre justo.
    (q.t === 'menu' ? ['empieza'] : q.t === 'pelea' ? ['prende', ...temas('fuego', q.mapa)] : []).forEach(n => trae(n).catch(() => {})); prepara();
  }
  // La pelea del mapa elegido se baja desde el menú; las de los otros mapas se sueltan (ocupan bastante memoria en un teléfono).
  function prepara(){ if(!ctx || pref.no || !quiere.mapa || !['menu', 'pelea'].includes(quiere.t)) return; const l = temas('pelea', quiere.mapa); [...cache.keys()].forEach(k => { if(/^(taberna|bosque|templo)\d$/.test(k) && !l.includes(k) || k.startsWith('fuego-') && k !== temas('fuego', quiere.mapa)[0]) cache.delete(k); }); l.forEach(n => trae(n).catch(() => {})); }
  function pone(m){ if(m.t === quiere.t && m.nivel === quiere.nivel && (m.mapa || '') === quiere.mapa && (suena || !m.t)) return; const otro = (m.mapa || '') !== quiere.mapa; quiere = {t: m.t || '', nivel: m.nivel || 0, mapa: m.mapa || ''}; va(); if(otro) prepara(); }
  // Los efectos: se bajan una vez, todos juntos. Si no llegaron, o la pestaña está tapada, no suenan (nunca después).
  function traeEfectos(){ if(!efectos && ctx){ efectos = {ya: null, ult: {}}; const q = efectos; Promise.all([fetch(DIR + 'efectos.json?v=' + VER_EF).then(r => r.json()), fetch(DIR + 'efectos.mp3?v=' + VER_EF).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b))]).then(([d, b]) => { q.ya = {d, b}; }).catch(() => { efectos = null; }); } }
  function efecto(q, seg = 0, v = 1){
    if(!q || !ctx || ctx.state !== 'running' || pref.sinEf || document.hidden) return; if(!efectos || !efectos.ya) return traeEfectos();
    const {d, b} = efectos.ya, l = d[q]; if(!l) return; const t = ctx.currentTime + Math.max(0, seg); if(Math.abs(t - (efectos.ult[q] || -9)) < .07) return; efectos.ult[q] = t; toco.push(q); if(toco.length > 60) toco.shift();   // (cuatro golpes a la vez son uno)
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = .95 + Math.random() * .1; g.gain.value = .75 * v * (.88 + Math.random() * .12); s.connect(g); g.connect(canalEf); s.start(t, Math.max(0, l[0] - .02), l[1] + .07); s.onended = () => g.disconnect();
  }
  // El ambiente del escenario. El fondo se repite; los sueltos salen cada 5 a 14 segundos, de cualquier lado, más cerca o más lejos, y nunca uno de los dos últimos.
  const FONDO = {dura: 24, vol: .42}, SUELTO = .55; let lugar = '', amb = null, ambReloj = 0;
  const traeAmb = q => { const k = 'amb-' + q; if(!cache.has(k)) cache.set(k, Promise.all([fetch(DIR + 'ambiente.json?v=' + VER_AMB).then(r => r.json()), fetch(`${DIR}ambiente-${q}.mp3?v=${VER_AMB}`).then(r => { if(!r.ok) throw new Error(q); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b))]).then(([d, b]) => ({d: d[q] || {}, b})).catch(e => { cache.delete(k); throw e; })); return cache.get(k); };
  function ambiente(q){ q = q || ''; if(q === lugar && (amb || !q)) return; lugar = q; vaAmb(); }
  async function vaAmb(){
    if(amb && amb.q !== lugar){ const x = amb; amb = null; clearTimeout(ambReloj); if(ctx){ x.g.gain.setTargetAtTime(0, ctx.currentTime, .6); try{ x.s.stop(ctx.currentTime + 3); }catch(_){} } }
    if(!ctx || !lugar || pref.sinEf || amb) return;
    const q = lugar; let t; try{ t = await traeAmb(q); }catch(_){ return; } if(q !== lugar || amb) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = t.b; s.loop = true; s.loopStart = AIRE; s.loopEnd = AIRE + FONDO.dura; g.gain.value = 0; g.gain.setTargetAtTime(FONDO.vol, ctx.currentTime, 1.2); s.connect(g); g.connect(canalEf); s.start(ctx.currentTime, AIRE + Math.random() * (FONDO.dura - 1));
    amb = {q, s, g, t, ult: []}; ambReloj = setTimeout(suelto, 3000 + Math.random() * 4000);
  }
  function suelto(){
    clearTimeout(ambReloj); if(!amb) return; ambReloj = setTimeout(suelto, 5000 + Math.random() * 9000); if(ctx.state !== 'running' || pref.sinEf || document.hidden) return;
    const {d, b} = amb.t, l = Object.keys(d).filter(n => !amb.ult.includes(n)); if(!l.length) return; const n = l[Math.floor(Math.random() * l.length)]; amb.ult = [amb.ult[amb.ult.length - 1], n];
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.buffer = b; s.playbackRate.value = .93 + Math.random() * .14; g.gain.value = SUELTO * (.35 + Math.random() * .65); s.connect(g); if(p){ p.pan.value = Math.random() * 1.6 - .8; g.connect(p); p.connect(canalEf); } else g.connect(canalEf);
    s.start(ctx.currentTime, Math.max(0, d[n][0] - .02), d[n][1] + .1); s.onended = () => { g.disconnect(); if(p) p.disconnect(); }; toco.push('~' + n); if(toco.length > 60) toco.shift();
  }
  // Con la pestaña tapada o en silencio, se pausa donde estaba. Se pide siempre, aunque todavía figure en pausa: si estaba volviendo a arrancar, quedaba sonando con el navegador minimizado (dueño, 2026-12-30).
  let seFue = false; const callada = () => document.hidden || seFue || mudo();
  function pausa(){ if(!ctx) return; maestro.gain.value = callada() ? 0 : 1; if(callada()) ctx.suspend().catch(() => {}); else if(tocaron) ctx.resume().then(() => { va(); vaAmb(); }).catch(() => {}); }
  function guarda(){ try{ localStorage.setItem(CLAVE, JSON.stringify(pref)); }catch(_){} pinta(); }
  function aplica(){ guarda(); if(!ctx){ if(!mudo()) primero(); return; } canal.gain.setTargetAtTime(gMus(), ctx.currentTime, .06); canalEf.gain.setTargetAtTime(gEf(), ctx.currentTime, .06); if(mudo()) setTimeout(pausa, 350); else pausa(); }
  const silencia = no => { pref.no = no; if(!no && !pref.vm) pref.vm = 60; aplica(); }, silenciaEf = no => { pref.sinEf = no; if(!no && !pref.ve) pref.ve = 60; aplica(); if(!no) setTimeout(() => efecto('turno'), 150); };
  function volumen(v){ pref.v = pref.vm = pref.ve = Math.max(5, Math.min(100, +v || 0)); if(mudo()) pref.no = pref.sinEf = false; aplica(); }
  // El menú del teléfono: el volumen de uno solo (en cero, queda silenciado).
  function volumenDe(q, v){ v = Math.max(0, Math.min(100, +v || 0)); if(q === 'musica'){ pref.vm = v; pref.no = !v; } else { pref.ve = v; pref.sinEf = !v; } aplica(); }
  function menu(si){ const m = document.getElementById('aj-vol'); if(m) m.hidden = si == null ? !m.hidden : !si; }
  function pinta(){ const c = document.getElementById('aj-musica'); if(!c) return; const p = (id, no, q) => { const b = c.querySelector(id); b.classList.toggle('no', no); b.title = `${no ? 'Poner' : 'Silenciar'} ${q} (solo para vos)`; b.setAttribute('aria-pressed', no); }; p('#btn-musica', pref.no, 'la música'); p('#btn-efectos', pref.sinEf, 'los sonidos'); c.classList.toggle('no', mudo()); c.querySelector('#vol-musica').value = Math.max(pref.vm, pref.ve);
    c.querySelectorAll('[data-vol]').forEach(f => { const mus = f.dataset.vol === 'musica', no = mus ? pref.no : pref.sinEf, v = mus ? pref.vm : pref.ve; f.classList.toggle('no', no); f.querySelector('input').value = no ? 0 : v; f.querySelector('i').textContent = no ? mus ? 'Silenciada' : 'Silenciados' : v + '%'; f.querySelector('button').textContent = no ? '🔈 Activar' : '🔇 Silenciar'; }); }
  function primero(){ tocaron = true; if(mudo() || !arranca()) return; traeEfectos(); if(ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); va(); vaAmb(); }
  ['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, () => { if(!tocaron || ctx && ctx.state !== 'running') primero(); }, true));
  document.addEventListener('visibilitychange', () => { if(!document.hidden) seFue = false; pausa(); }); window.addEventListener('pagehide', () => { seFue = true; pausa(); }); window.addEventListener('pageshow', () => { seFue = false; pausa(); });
  const c = document.getElementById('aj-musica'); if(c){ 
    const cel = () => ajCel();
    c.querySelector('#btn-musica').addEventListener('click', () => cel() ? menu() : silencia(!pref.no)); c.querySelector('#btn-efectos').addEventListener('click', () => cel() ? menu() : silenciaEf(!pref.sinEf)); c.querySelector('#vol-musica').addEventListener('input', ev => volumen(ev.target.value));
    c.querySelectorAll('[data-vol]').forEach(f => { const q = f.dataset.vol, i = f.querySelector('input'); i.addEventListener('input', () => volumenDe(q, i.value)); if(q === 'efectos') i.addEventListener('change', () => efecto('turno')); f.querySelector('button').addEventListener('click', () => q === 'musica' ? silencia(!pref.no) : silenciaEf(!pref.sinEf)); });
    document.addEventListener('pointerdown', ev => { if(!c.contains(ev.target)) menu(false); }, true); pinta(); }
  return {pone, ambiente, suelto, efecto, silencia, silenciaEf, volumen, volumenDe, menu, sonaron: () => toco.splice(0), estado: () => ({pref: {...pref}, quiere, suena: suena && suena.t, mapa: suena && suena.mapa, bajadas: [...cache.keys()], capas: suena && suena.voces.map(x => +x.g.gain.value.toFixed(2)), ctx: ctx && ctx.state, ambiente: amb && {q: amb.q, vol: +amb.g.gain.value.toFixed(2)}}), mide: () => { const a = ctx.createAnalyser(); a.fftSize = 32768; maestro.connect(a); return () => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length); }; }};
})();
