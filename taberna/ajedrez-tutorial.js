/* =========================================================
   🎓 APRENDER A JUGAR: la pantalla (dueño, 2026-12-30). Una pelea corta y armada (los datos: comun/ajedrez-tutorial.js), con el juego de verdad.
   Un cartelito dice qué hacer y brilla lo que hay que tocar. Mientras enseña, lo demás no hace nada: el brillo salta de nuevo. El último rival se voltea sin ayuda.
   Se entra con jugar.html?practica=1&tutorial=1 (o taberna.html?…). No guarda en qué paso iba: qué falta se mira siempre en la partida (`toca`), así no se puede desfasar.
   Los enganches en ajedrez.js: `ajGuia.frena(…)` antes de cada toque, `ajGuia.rojo()` en el turno del rival, `ajGuia.finHtml()` al terminar.
   ========================================================= */
const ajGuia = (() => {
  const X = AjedrezTutorial, PIDE = new URLSearchParams(location.search).get('tutorial') === '1';
  const S = {va: false, k: 0, rojo: '', aviso: '', paso: 0, fuego: false, sale: false, cam: -1};
  const va = () => S.va && !!D && !!mesaDoc && mesaDoc.id === 'tutorial', paso = () => X.PASOS[S.k], libre = () => !!paso().libre;
  function abrir(){
    const M = {...AJ.mesaNueva({ajMapa: 'bosque', ajModo: 'practica', ajPlata: false, ajReloj: false, ajCajas: 'no', log: ['Una pelea corta para aprender.']}), ver: TABERNA_VER};
    AJ.sentar(M, TC.silla({tipo: 'pj', uid: yo, n: 'Vos', f: 0})); AJ.nuevaMano(M); M.aj = X.escena(); M.aj.P.forEach(p => { if(!p.e) p.de = M.sillas[0].id; });
    Object.assign(S, {va: true, k: 0, rojo: '', aviso: '', paso: M.paso, fuego: false, cam: /[?&]camara=0/.test(location.search) ? -1 : 0}); mesaReal = null; ajVeRol = true;
    cambiarDeMesa({id: 'tutorial', local: true, data: {datos: M, creadoPor: yo}}); document.body.classList.add('aj-tuto', 'sin-lado'); try{ localStorage.setItem('ajAprendio', '1'); }catch(_){}
  }
  // ¿Ya se hizo lo de ese paso?
  function hecho(s){
    const p = D.aj.P[s.i], ya = p.jugo || p.hizo; if(s.libre) return false;
    return s.fin ? !!p.jugo : s.t === 'item' ? !p.it : s.t === 'bola' ? p.cd[0] > 0 : s.t ? !!ya : p.p === s.at;
  }
  function avanza(){
    while(!libre() && hecho(paso())){ const s = paso(); S.rojo = s.rojo || ''; S.k++; if(s.cierra) S.cierra = s.i; if(libre()) S.aviso = 'Queda solo el <b>Tanque</b>, y ya sabés todo lo que hace falta. Este lo pensás vos: <b>¡volteálo!</b>'; }
    if(libre() && !S.fuego && AJ.limite(D.aj, D.aj.ronda) > 0){ S.fuego = true; S.aviso = '🔥 <b>¡Se prendió fuego el borde!</b> Al que quede ahí le saca 2 por ronda, y cada dos rondas avanza hacia el centro.'; }
    if(libre() && S.paso !== D.paso && D.aj.turno === 0 && ajQuieto()) S.paso = D.paso;
  }
  const ajQuieto = () => !ajCorre && !ajManda && !ajFalta() && !!ajT;
  // Qué hay que tocar ahora: {k, txt, f: el héroe, c: la casilla, b: [los botones]}. `null`: nada (juega el rival, o se está moviendo algo).
  function toca(){
    if(!va() || S.cam >= 0 || libre() || !AJ.enTablero(D) || !ajMiTurno() || !ajQuieto() || S.cierra != null) return null;
    const s = paso(), G = D.aj, p = G.P[s.i], acc = t => `[data-aj-acc="${t}"]`;
    if(!ajSel || ajSel.i !== s.i) return {k: 'h', txt: s.h, f: s.i, c: p.p, b: [`[data-aj-heroe="${s.i}"]`]};
    if(s.at != null && p.p !== s.at){
      if(ajSel.at !== s.at) return {k: 'c', txt: s.c, c: s.at, b: []};
      if(!s.t) return {k: 'ok', txt: s.ok, b: [acc('si')]};
    }
    if(s.fin) return {k: 'f', txt: s.f, b: [acc('nada')]};
    if(ajPendiente() || ajUsando()) return {k: 'ok', txt: s.ok, c: ajPendiente() ? ajPend.q.c : -9, b: [acc('si'), acc(s.t)], brilla: 1};
    if(s.t !== 'ataque' && (ajSel.arma !== s.t || ajSel.salta)) return {k: 'a', txt: s.a, b: [acc(s.t)]};
    return {k: 'b', txt: s.b_, f: s.b, c: G.P[s.b].p, b: [`[data-aj-blanco="${s.b}"]`, ...(s.t === 'ataque' ? [acc('ataque')] : [])], brilla: 1};
  }
  // ¿No es lo que toca? Entonces no pasa nada, y lo que hay que tocar brilla de nuevo. `que`: 'toque' (del tablero), 'boton' o 'tecla'.
  function frena(que, x){
    if(!va() || libre() || D.fase === 'fin') return false; const t = toca(); let bien = false;
    if(t && que === 'toque') bien = !!x && (x.f >= 0 && x.f === t.f || x.c === t.c);
    if(t && que === 'boton') bien = t.b.some(q => x.matches(q)) || x.matches('.gi');
    if(t && que === 'acc') bien = t.b.some(q => q.includes(`"${x}"`));
    if(!bien && t) llama(); return !bien;
  }
  // Tocar adentro del círculo que brilla vale, aunque haya una figura adelante o el dedo caiga corrido.
  let dedo = {x: -99, y: -99}; const bajos = new Set(); if(PIDE){ document.addEventListener('pointerdown', ev => bajos.add(ev.pointerId), true); ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, ev => { dedo = {x: ev.clientX, y: ev.clientY}; bajos.delete(ev.pointerId); }, true)); }
  function toque(q){
    const t = va() && !libre() ? toca() : null; if(!t || !(t.c >= 0) || !focos[0] || focos[0].hidden || !focos[0].classList.contains('piso')) return q;
    const r = focos[0].getBoundingClientRect(); return Math.hypot((dedo.x - r.left - r.width / 2) / r.width, (dedo.y - r.top - r.height / 2) / r.height) < .62 ? {f: t.f >= 0 ? t.f : -1, c: t.c} : q;
  }
  function llama(){ [$('#aj-guia'), ...focos].forEach(e => { if(!e || e.hidden) return; e.classList.remove('salta'); void e.offsetWidth; e.classList.add('salta'); }); }
  // El turno del rival. Espera a que se lea lo que dice el cartel.
  const espera = () => D.aj.sigue >= 0 ? 300 : S.rojo ? 1900 : 1000;
  function rojo(){ const paso = D.paso; ajHace(M => M.paso !== paso ? {error: ''} : X.contesta(M), true); }
  // La cámara: siempre los que están en pie de los dos lados (y la cajita).
  const cuadro = () => S.cam >= 0 ? [] : ajP().filter((p, i) => AJ.viva(p) && !ajOculto(i)).map(p => p.p).concat(D.aj.ronda === 2 && !libre() ? (D.aj.sue || []).filter(x => x.t === 'caja').map(x => x.c) : []);

  // ---------- 🎥 La cámara, antes de la pelea (dueño, 2026-12-30: «algún instructivo de cómo manejar la cámara… quizás primero de todo») ----------
  // Cada movimiento se aprende haciéndolo: una mano (o un mouse) lo muestra sobre el tablero, y cuando sale pasa al que sigue. `ya(m, b)`: cómo está la cámara ahora y cómo estaba al empezar ese paso. `lejos`: hace falta estar acercado.
  const TACTIL = matchMedia('(pointer:coarse)').matches, gira = (m, b) => Math.abs(m.a - b.a) > .35, pica = (m, b) => Math.abs(m.inc - b.inc) > .15, corre = (m, b) => Math.hypot(m.x - b.x, m.y - b.y) > .09;
  const CAMARA = TACTIL ? [
    {n: 'Girar', g: 'lados', txt: '<b>Girá</b> el tablero: arrastralo con un dedo, para los costados.', ya: gira},
    {n: 'Acercar', g: 'abre', txt: '<b>Acercate</b>: poné dos dedos y separalos.', ya: m => m.z < .74},
    {n: 'Mover', g: 'corre', txt: 'De cerca, con un dedo <b>movés</b> el mapa. Arrastralo.', ya: corre, cerca: 1},
    {n: 'Ángulo', g: 'junta', txt: '<b>Cambiá el ángulo</b>: dos dedos juntos, para arriba o para abajo.', ya: pica},
    {n: 'Alejar', g: 'cierra', txt: '<b>Alejate</b>: juntá los dos dedos. También hay botones, en <b>🎥</b>.', ya: m => m.z > .93, cerca: 1}
  ] : [
    {n: 'Girar', g: 'lados', txt: '<b>Girá</b> el tablero: arrastralo con el mouse, para los costados.', ya: gira},
    {n: 'Ángulo', g: 'junta', txt: '<b>Cambiá el ángulo</b>: ahora arrastrá para arriba o para abajo.', ya: pica},
    {n: 'Acercar', g: 'rueda', txt: '<b>Acercate</b>: girá la rueda del mouse para adelante.', ya: m => m.z < .74},
    {n: 'Mover', g: 'corre', txt: '<b>Mové</b> el mapa: arrastrá apretando la rueda.', ya: corre},
    {n: 'Alejar', g: 'rueda atras', txt: '<b>Alejate</b>: la rueda para atrás. También hay botones, en <b>🎥 Cámara</b>.', ya: m => m.z > .93, cerca: 1}
  ];
  let base = null, listo = 0, gesto = null;
  function camaraTic(){
    if(!ajT || !ajT.mirada || ajCorre) return; const s = CAMARA[S.cam], m = ajT.mirada();
    if(!base){ if(s.cerca && m.z > .8){ if(!camaraTic.t || Date.now() - camaraTic.t > 260){ camaraTic.t = Date.now(); ajT.camaraMueve('acerca'); } return; } base = m; }
    if(!listo && s.ya(m, base)) listo = Date.now();
    if(listo && !bajos.size && Date.now() - listo > 650) return sigueCam();
    if(!gesto){ gesto = document.createElement('div'); gesto.innerHTML = TACTIL ? '<i></i><i></i>' : '<svg viewBox="0 0 40 60" aria-hidden="true"><rect x="3" y="3" width="34" height="54" rx="17"/><path d="M20 3v20M3 24h34"/><rect class="r" x="15.5" y="10" width="9" height="16" rx="4.5"/></svg>'; $('#tablero').appendChild(gesto); }
    const k = `aj-gesto ${TACTIL ? 'dedos' : 'raton'} ${s.g}`; if(gesto.className !== k) gesto.className = k; gesto.hidden = !!listo || bajos.size > 0;
  }
  function sigueCam(){ base = null; listo = 0; if(++S.cam < CAMARA.length) return; S.cam = -1; if(gesto) gesto.hidden = true; ajT.camaraMueve('todo'); setTimeout(() => { if(va()) ajEnfoca(); }, 300); }

  // ---------- El cartel y lo que brilla ----------
  const focos = [];
  function foco(n){ if(!focos[n]){ const e = focos[n] = document.createElement('div'); e.className = 'aj-foco'; e.innerHTML = '<i></i><b>👇</b>'; e.hidden = true; document.body.appendChild(e); } return focos[n]; }
  const visible = e => { const r = e.getBoundingClientRect(); return !e.disabled && r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight; };
  function brilla(t){
    const l = []; $('#tablero').classList.toggle('guia-firme', !libre() && D.fase !== 'fin'); $('#tablero').classList.toggle('guia-ok', !!t && t.k === 'ok'); if(t){
      const cel = ajCel(), bot = t.b.map(q => [...document.querySelectorAll('#tablero ' + q)].filter(visible)).find(x => x.length) || [];
      if((t.k === 'h' || t.k === 'c' || t.k === 'b') && t.c >= 0){ const v = X.AJ.CEL.filter(c => X.AJ.dist(c, t.c) === 1).map(c => ajT.pantalla(c)), o = ajT.pantalla(t.c), w = Math.max(...v.map(q => Math.abs(q.x - o.x))) * 1.12, h = Math.max(...v.map(q => Math.abs(q.y - o.y))) * 1.12; l.push({x: o.x - w / 2, y: o.y - h / 2, w, h, alto: t.f >= 0 ? w * 1.15 : w * .1, piso: 1}); }
      bot.forEach(b => b.classList.add('guia-si')); if(bot.length){ const enFicha = bot.find(b => b.closest('.aj-tic')), b = t.k === 'ok' && !cel && enFicha || bot.find(b => b.closest('#aj-barra')) || bot[0]; if(t.k !== 'b' || b.dataset.ajBlanco){ const r = b.getBoundingClientRect(); l.push({x: r.left - 4, y: r.top - 4, w: r.width + 8, h: r.height + 8, alto: 0}); } }
    }
    for(let n = 0; n < Math.max(l.length, focos.length); n++){ const e = foco(n), q = l[n]; e.hidden = !q; if(!q) continue; e.classList.toggle('piso', !!q.piso); e.style.cssText = `transform:translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px);width:${q.w.toFixed(1)}px;height:${q.h.toFixed(1)}px;--alto:${q.alto.toFixed(0)}px`; }
  }
  function cartel(txt){
    let e = $('#aj-guia'); if(!e){ e = document.createElement('div'); e.id = 'aj-guia'; e.className = 'aj-guia'; e.setAttribute('role', 'status'); e.innerHTML = '<div class="aj-guia-cab"><span></span><button type="button">Saltear</button></div><p></p><button type="button" class="sig" hidden>Siguiente ›</button>'; e.querySelector('.sig').onclick = () => { if(S.cam >= 0) sigueCam(); }; e.querySelector('button').onclick = () => salir('?practica=1'); $('#tablero').appendChild(e); }
    e.hidden = !txt; $('#tablero').classList.toggle('con-guia', !!txt); if(!txt) return;
    const cam = S.cam >= 0, n = cam ? 'c' + S.cam + (listo ? 'x' : '') : (S.rojo && S.k ? X.PASOS[S.k - 1] : paso()).n, p = e.querySelector('p'), cab = cam ? CAMARA.map((q, k) => `<em class="${k < S.cam || k === S.cam && listo ? 'ya' : k === S.cam ? 'va' : ''}">${k < S.cam || k === S.cam && listo ? '✔ ' : ''}${q.n}</em>`).join('') : Array.from({length: X.TOTAL}, (_, k) => `<i class="${k + 1 < n ? 'ya' : k + 1 === n ? 'va' : ''}"></i>`).join(''), sp = e.querySelector('span');
    if(sp.dataset.n !== String(n)){ sp.dataset.n = n; sp.innerHTML = cab; sp.setAttribute('aria-label', cam ? `La cámara: ${CAMARA[S.cam].n}` : `Turno ${n} de ${X.TOTAL}`); sp.classList.toggle('cam', cam); e.querySelector('.sig').hidden = !cam; } if(p.dataset.t !== txt){ p.dataset.t = txt; p.innerHTML = txt; e.classList.remove('nuevo'); void e.offsetWidth; e.classList.add('nuevo'); }
    $('#tablero').style.setProperty('--guia', e.offsetHeight + 'px');
  }
  let ult = '';
  function tic(){
    if(!S.va) return; requestAnimationFrame(tic); if(!va() || !D.aj || !D.aj.P){ return; }
    if(D.fase === 'fin'){ cartel(''); brilla(null); return; }
    $('#tablero').classList.toggle('guia-cam', S.cam >= 0); if(S.cam >= 0){ camaraTic(); $('#tablero').classList.add('guia-firme'); if(S.cam >= 0) cartel(CAMARA[S.cam].txt); return; }
    avanza();
    // Termina el turno solo, cuando lo que queda (caminar) no enseña nada nuevo.
    if(S.cierra != null && ajQuieto()){ const i = S.cierra, G = D.aj; S.cierra = null; if(G.turno === 0 && G.sigue === i) ajHace(M => AJ.mover(M, 0, {i, at: M.aj.P[i].p, via: '', t: '', b: -1}), true); }
    const t = toca(); if(t) S.rojo = ''; brilla(t);
    if(libre()){ if(S.aviso && D.aj.turno === 0 && ajQuieto() && !S.leido) S.leido = D.paso; if(S.leido && S.leido !== D.paso){ S.aviso = ''; S.leido = 0; } }
    cartel(S.rojo && !(libre() && D.aj.turno === 0 && ajQuieto()) ? S.rojo : libre() ? (S.rojo = '', S.aviso) : t ? t.txt : ult); if(t) ult = t.txt;
  }
  function salir(a){ S.sale = true; location.assign(a); }
  // Al terminar: los dos caminos.
  function finHtml(){
    const gano = D.aj.gana === 0, dos = SITIO ? '<a class="boton" href="?sala=nuevo">📨 Invitar a un amigo</a>' : `<a class="boton" href="${INICIO}">Volver al inicio</a>`;
    return `<div class="aj-res bien">${gano ? '🎓 ¡Ya sabés jugar!' : '🎓 Casi casi'}</div><div class="aj-tit">${gano ? 'Hay ocho héroes, tres lugares y un montón de objetos para descubrir. El resto está en el <b>?</b>, arriba.' : 'El Tanque aguantó. Con lo que ya sabés, la próxima cae.'}</div><div class="aj-pie aj-guia-fin">${gano ? '' : '<a class="boton prin" href="?practica=1&tutorial=1&camara=0">↻ Probar de nuevo</a>'}<a class="boton${gano ? ' prin' : ''}" href="?practica=1">🤖 Jugar contra la compu</a>${gano ? dos : ''}</div>`;
  }
  return {PIDE, va, abrir: () => { abrir(); tic(); }, toque, frena, rojo, espera, cuadro, finHtml, toca, estado: S};
})();
