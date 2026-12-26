/* =========================================================
   🎵 LA MÚSICA DEL AJEDREZ (dueño, 2026-12-26). Qué va en cada momento lo dice `Ajedrez.musica(D)`; acá solo se toca:
   · menú (la del tráiler, estirada) mientras se eligen las fichas · al empezar la partida, el final de ese tema
   · la pelea, en tres capas que van juntas y se suman (`nivel`) · el fuego, otra más urgente, con su golpe de entrada.
   Los mp3 (taberna/musica/) los arma herramientas/musica_ajedrez.py. Los que se repiten llevan un pedacito de más, que es su propio principio:
   se repite desde AIRE hasta AIRE + lo que dura, y no se nota el empalme.
   El volumen y el silencio son de cada uno (localStorage). Los navegadores no dejan sonar nada hasta el primer clic.
   ========================================================= */
const MusicaAjedrez = (() => {
  const DURA = {menu: 75.8912, pelea1: 48.128, pelea2: 48.128, pelea3: 48.128, fuego: 47.36}, AIRE = .15, VER = '1', CLAVE = 'taberna-musica';
  const TEMAS = {menu: ['menu'], pelea: ['pelea1', 'pelea2', 'pelea3'], fuego: ['fuego']};
  let pref = {v: 60, no: false}; try{ pref = {...pref, ...JSON.parse(localStorage.getItem(CLAVE) || '{}')}; }catch(_){}
  let ctx = null, maestro = null, quiere = {t: '', nivel: 0}, suena = null, turno = 0, tocaron = false;
  const cache = new Map();
  const trae = n => { if(!cache.has(n)) cache.set(n, fetch(`musica/${n}.mp3?v=${VER}`).then(r => { if(!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { cache.delete(n); throw e; })); return cache.get(n); };
  const fuerza = () => pref.no ? 0 : (pref.v / 100) ** 1.6;   // (el oído no es parejo: así la barra se siente pareja)
  function arranca(){
    if(ctx || !(window.AudioContext || window.webkitAudioContext)) return !!ctx;
    ctx = new (window.AudioContext || window.webkitAudioContext)(); maestro = ctx.createGain(); maestro.gain.value = fuerza();
    const tope = ctx.createDynamicsCompressor(); tope.threshold.value = -5; tope.ratio.value = 14; tope.attack.value = .003; tope.release.value = .2; maestro.connect(tope); tope.connect(ctx.destination); return true;
  }
  function voz(buf, cuando, vol, dura){
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g); g.connect(maestro);
    if(dura){ s.loop = true; s.loopStart = AIRE; s.loopEnd = AIRE + dura; } s.start(cuando, dura ? AIRE : 0); return {s, g};
  }
  // Se va bajando hasta callarse.
  function calla(x, en, tarda){ x.voces.forEach(({s, g}) => { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, en, tarda / 4); try{ s.stop(en + tarda); }catch(_){} }); }
  const capa = (i, nivel) => i < nivel ? .8 : 0;
  async function va(){
    if(!ctx || pref.no) return;
    const q = quiere; if(suena && suena.t === q.t){ if(q.t === 'pelea') suena.voces.forEach((x, i) => x.g.gain.setTargetAtTime(capa(i, q.nivel), Math.max(ctx.currentTime, suena.desde), .7)); return; }
    const yo = ++turno, antes = suena;
    if(!q.t){ if(antes) calla(antes, ctx.currentTime, 2.4); suena = null; return; }
    const entra = antes && antes.t === 'menu' && q.t === 'pelea' ? 'empieza' : antes && antes.t === 'pelea' && q.t === 'fuego' ? 'prende' : '';
    let b, e; try{ [b, e] = await Promise.all([Promise.all(TEMAS[q.t].map(trae)), entra ? trae(entra) : null]); }catch(_){ return; }   // (sin internet, se juega sin música)
    if(yo !== turno || quiere.t !== q.t) return;
    const ya = ctx.currentTime + .06, espera = entra === 'empieza' ? 4.4 : entra === 'prende' ? 1.1 : antes ? .8 : 0;
    if(suena) calla(suena, ya, entra === 'empieza' ? .5 : entra ? 1.2 : 1.6);
    const golpe = e && voz(e, ya, 1), voces = b.map((x, i) => voz(x, ya + espera, q.t === 'pelea' ? capa(i, quiere.nivel) : .85, DURA[TEMAS[q.t][i]]));
    suena = {t: q.t, desde: ya + espera, voces: golpe ? [...voces, golpe] : voces}; if(golpe) suena.voces = voces, golpe.s.onended = () => golpe.g.disconnect();
    // Lo que viene después se va bajando desde ahora, para que entre justo.
    (q.t === 'menu' ? ['empieza', ...TEMAS.pelea] : q.t === 'pelea' ? ['prende', 'fuego'] : []).forEach(n => trae(n).catch(() => {}));
  }
  function pone(m){ if(m.t === quiere.t && m.nivel === quiere.nivel && (suena || !m.t)) return; quiere = {t: m.t || '', nivel: m.nivel || 0}; va(); }
  // Con la pestaña tapada o en silencio, se pausa donde estaba.
  function pausa(){ if(!ctx) return; if(document.hidden || pref.no){ if(ctx.state === 'running') ctx.suspend(); } else if(tocaron) ctx.resume().then(va).catch(() => {}); }
  function guarda(){ try{ localStorage.setItem(CLAVE, JSON.stringify(pref)); }catch(_){} pinta(); }
  function silencia(no){ pref.no = no; guarda(); if(!ctx){ if(!no) primero(); return; } maestro.gain.setTargetAtTime(fuerza(), ctx.currentTime, .06); if(no) setTimeout(pausa, 350); else pausa(); }
  function volumen(v){ pref.v = Math.max(5, Math.min(100, +v || 0)); const estaba = pref.no; pref.no = false; guarda(); if(estaba) return silencia(false); if(ctx) maestro.gain.setTargetAtTime(fuerza(), ctx.currentTime, .05); }
  function pinta(){ const c = document.getElementById('aj-musica'); if(!c) return; const b = c.querySelector('button'); c.classList.toggle('no', pref.no); b.textContent = pref.no ? '🔇' : '🔊'; b.title = pref.no ? 'Poner la música' : 'Silenciar la música (solo para vos)'; b.setAttribute('aria-pressed', pref.no); c.querySelector('input').value = pref.v; }
  function primero(){ tocaron = true; if(pref.no || !arranca()) return; if(ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); va(); }
  ['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, () => { if(!tocaron || ctx && ctx.state !== 'running') primero(); }, true));
  document.addEventListener('visibilitychange', pausa);
  const c = document.getElementById('aj-musica'); if(c){ c.querySelector('button').addEventListener('click', () => silencia(!pref.no)); c.querySelector('input').addEventListener('input', ev => volumen(ev.target.value)); pinta(); }
  return {pone, silencia, volumen, estado: () => ({pref: {...pref}, quiere, suena: suena && suena.t, capas: suena && suena.voces.map(x => +x.g.gain.value.toFixed(2)), ctx: ctx && ctx.state}), mide: () => { const a = ctx.createAnalyser(); a.fftSize = 32768; maestro.connect(a); return () => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length); }; }};
})();
