/* =========================================================
   ♟️ LA TABERNA · AJEDREZ PINTOÍSTA (2026-12-26): la pantalla del tercer juego. Reglas: comun/ajedrez.js · el tablero en 3D: ajedrez-3d.js.
   Se apoya en taberna.js (la mesa en vivo, la plata, los pagos), pero con su propio tablero (`#tablero`) en lugar de la mesa redonda: cuando
   `D.juego` es 'ajedrez', `llegoMesa` y `pintar` le pasan todo a `ajLlego` y `ajPintar`.
   ========================================================= */
let AJ = Ajedrez;   // (`Ajedrez.de(D)`: con las casillas del tablero de esta partida; se cambia al llegar cada versión de la mesa)
const ajEs = () => AJ.es(D);
const ajMias = () => D && AJ.jugando(D) ? AJ.activos(D).filter(s => esMia(s.id)) : [];
// Los modos (T16, dueño, 2026-12-26): contra la casa, el lado 1 es del GM; en duelo y por equipos, de jugadores; en la práctica, de la compu. `ajMiro`: no juego, miro.
const ajCasa = () => AJ.modo(D) === 'casa', ajPrac = () => ajEs() && AJ.modo(D) === 'practica', ajLibre = () => !AJ.plata(D);
const ajMis = () => { const m = ajMias(); return m.length || !D ? m : D.sillas.filter(s => !s.sale && esMia(s.id) && !(AJ.jugando(D) && !s.juega)); };
const ajEquipo = e => e && ajCasa() ? soyGM : ajMias().some(s => AJ.lado(D, s) === e);   // ¿muevo las de ese equipo? (cualquiera del equipo)
const ajMiLado = () => { if(!D) return 0; const m = ajMis(); return m.length ? AJ.lado(D, m[0]) : soyGM && ajCasa() ? 1 : 0; };
const ajMiro = () => !ajMis().length && !(soyGM && ajCasa());
const ajVeDe = e => e === ajMiLado() && !(ajMiro() && !ajCasa());   // ¿veo lo escondido de ese lado? (el consumible, el cepo)
const ajSolo = e => { const l = AJ.delLado(D, e); return l.length > 0 && l.every(s => esMia(s.id)); };   // ¿ese lado lo juego yo solo?
// Quién acomoda la mesa (el modo, el escenario, arrancar): el GM; y si la abrió un jugador, o es amistosa entre jugadores, cualquiera de los sentados.
const ajMando = () => ajEs() && (soyGM || ajPrac() || D.ajAbre === yo || mios().length > 0 && !!(D.ajAbre || AJ.dos(D) && ajLibre()));
// Qué pantallas llevan el reloj: la del GM y, entre jugadores, también las de ellos (el que llega segundo no hace nada: `AJ.tiempo` es una vez por turno).
const ajLleva1 = () => ajEs() && (soyGM || ajPrac() || AJ.dos(D) && mios().length > 0);
const ajMay = t => t.charAt(0).toUpperCase() + t.slice(1);
let ajT = null, ajCarga = null, ajFalla = '';   // el tablero 3D
let ajVisto = null;        // {mano, n}: la última jugada que ya se mostró
let ajCorre = false;       // se está mostrando una jugada
let ajVida = [];           // la vida que se ve (baja en el momento del golpe)
let ajSel = null;          // {i, at, via, arma, salta}: la jugada que se está armando en esta pantalla
let ajPone = '', ajPo = {k: ''}, ajCam = null, ajEquipa = false;   // el héroe que se va a poner, con qué va ({it, da, bi}) y si está abierta su ficha
let ajEncima = null;       // {c, f} bajo el mouse
let ajMonto = {}, ajDesde = 0, ajTurnoClave = '', ajManda = false;
const ajP = () => D && D.aj && D.aj.P || [];
// ¿La manejo yo? La propia, o la del equipo cuando me toca (se turnan por ronda). Las del tabernero, el GM.
const ajManejo = i => { const p = ajP()[i]; return !!p && (p.e && ajCasa() ? soyGM : esMia(AJ.maneja(D, i))); };
// ¿Puede jugar ahora? (Si el Summoner acaba de jugar y su bicho está en el tablero, solo el bicho.)
const ajBicho = () => AJ.TIPOS[ajP()[D.aj.sigue >= 0 ? D.aj.sigue : ajSel.i].rol].n.toLowerCase();   // «avispón», «lobo», «sapo»: el que juega ahora
const ajPuede = i => AJ.pueden(D).includes(i);
// 📱 En el teléfono (dueño, 2026-12-27): la misma pantalla con ajedrez-celular.css. Con el dedo no hay «pasar por encima»: el primer toque muestra lo que va a pasar y el segundo, o el ✔ que sale ahí mismo, lo confirma (`ajPend`).
const AJ_CEL = window.matchMedia('(max-width:820px),(max-height:520px) and (pointer:coarse)'), ajCel = () => AJ_CEL.matches;
let ajPend = null;   // {k, q (qué tocó), paso}: lo que espera el segundo toque
const ajPendiente = () => !!(ajPend && D && ajPend.paso === D.paso);
function ajSoltarPend(){ if(ajPend){ ajPend = null; ajEncima = null; } }
function ajDosToques(q, dedo){
  if(!dedo) return true; const k = q.c + '|' + q.f + '|' + (ajSel ? ajSel.i + ajSel.arma + ajSel.at : ajPone); if(ajPendiente() && ajPend.k === k){ ajSoltarPend(); return true; }
  ajPend = {k, q, paso: D.paso}; ajEncima = q; ajPintarTablero(); ajPintarHud(); return false;
}
// 👣 Hasta dónde puede moverse un héroe que no es el que juega (dueño, 2026-12-26): se lo toca y sus casillas quedan en amarillo; otro toque, o cualquier otra cosa, lo saca. `ajMira` = {i, paso}.
let ajMira = null;
// 🔴 Su zona de peligro (dueño, 2026-12-31): hasta dónde puede pegar en su próximo turno. Desde el 2027-01-01 (dueño), también la de los propios: al elegir un héroe suyo se ve en rojizo hasta dónde llegan su ataque y sus habilidades.
// Dos tonos (dueño, 2027-01-01): el fuerte, adonde llega con el ataque; el claro, adonde solo llega con una habilidad.
const AJ_ROJO = 0xe5143c, AJ_ROJO_HAB = [0xff86b4, .66], AJ_ROJO_MIO = [0xdc2f4e, .42], AJ_ROJO_MIO_HAB = [0xff8fbc, .46], ajPeligro = i => AJ.peligro(D.aj, i);
// 🥷 ¿Está en sigilo y es del otro equipo? Acá no se ve, ni él ni nada que lo delate.
const ajOculto = i => { const p = ajP()[i]; return !!p && !!p.sig && AJ.viva(p) && !ajVeDe(p.e); };
const ajMirado = () => ajMira && D && ajMira.paso === D.paso && AJ.enTablero(D) && ajP()[ajMira.i] && AJ.viva(ajP()[ajMira.i]) && !ajOculto(ajMira.i) ? ajMira.i : -1;
// ✕ La placa que se abrió a propósito (tocando, dejando el dedo o con «¿Qué es?») queda fija, con su ✕ en la esquina (dueño, 2026-12-27: cerrarla tocando afuera hacía dudar de si se activaba algo). La del mouse que pasa se va sola.
let ajFija = null; const AJ_X = '<button type="button" class="aj-x" data-aj-x="1" aria-label="Cerrar">✕</button>';
function ajCierraPlaca(){ ajFija = ajEncima = ajMira = null; ajDetalle(null); if(ajEs() && !ajCorre) ajPintarTablero(); ajPintarHud(); ajInfo(); }
function ajMirar(q){ ajMira = {i: q.f, paso: D.paso}; ajFija = ajEncima = q; ajPintarTablero(); ajPintarHud(); ajInfo(); }
let ajExp = false, ajAlc = null;   // «¿Qué es?» prendido, y el alcance que se está mostrando: {n, at}
const ajMiTurno = () => !!D && !ajCorre && !ajManda && !ajPPT.u && (AJ.enTablero(D) || AJ.ubicando(D)) && ajEquipo(D.aj.turno);

function ajTablero(){
  if(ajT || ajCarga) return ajCarga;
  ajEnganchar();
  ajCarga = import('./ajedrez-3d.js?v=ajedrez0103h').then(m => {
    ajT = m.crear($('#aj-3d'), {dormir, sonar: MusicaAjedrez.efecto, alTocar: ajToca, alPasar: (q, largo) => { if(ajPendiente() && !largo) return; if(ajPend){ ajPend = null; ajPintarHud(); } if(largo) ajFija = q; ajEncima = q; ajPintarTablero(); ajInfo(); }, sirve: ajSirve, quieto: sinMovimiento()});
    window.ajT = ajT;
  }).catch(e => { console.error(e); ajFalla = 'Este navegador no pudo mostrar el tablero en 3D. Probá con Chrome, y con la aceleración por hardware prendida.'; }).then(() => { if(ajEs()) pintar(); });
  return ajCarga;
}
// Muestra u oculta el tablero (la mesa redonda queda para los otros dos juegos).
function ajModo(){
  const es = ajEs(), t = $('#tablero'); if(t.hidden === !es) return;
  t.hidden = !es; $('#sala').hidden = es; document.body.classList.toggle('con-ajedrez', es); if(ajCel()) document.body.classList.toggle('sin-lado', es);   // (en el teléfono el panel va guardado)
  (es ? t : $('#sala')).appendChild($('#cartel-fase'));
  if(es){ ajTablero(); const q = $('#pillometro'); if(q) q.hidden = true; } else { ajVisto = null; ajSel = null; ajPPT.u = null; ajPintarPPT(); MusicaAjedrez.pone({t: ''}); MusicaAjedrez.ambiente(''); if(ajT) ajT.limpiar(); }   // (si cierran la mesa en pleno piedra, papel o tijera, la ventana no queda tapando)
}

// ---------- Llega la mesa ----------
function ajLlego(antes){
  // Una partida empezada con el tablero anterior, más chico: no se puede seguir (`Ajedrez.alDia`). La del GM la corta en la mesa y las demás lo ven enseguida.
  if(AJ.vieja(D)){ if(soyGM && AJ.jugando(D)) conMesa(M => AJ.alDia(M) ? {} : {error: ''}); AJ.alDia(D); }
  ajModo();
  const G = D.aj, A = antes && antes.aj && antes.mano === D.mano ? antes.aj : null, clave = D.mano;
  if(AJ.armando(D) && !(A && A.paso === 'armar') && antes && AJ.plata(D)) cartelFase('¡HAGAN SUS APUESTAS!');
  if(AJ.enPPT(D) && !(A && A.paso === 'ppt') && antes) cartelFase('PIEDRA, PAPEL O TIJERA');
  if(AJ.ubicando(D) && A && A.paso === 'ppt' && G.pptUlt && G.pptUlt.que){ const q = G.pptUlt, o = 1 - q.g, k = 'm' in q.una ? 'p' : 'm'; if(ajMiro() || ajMiLado() !== o) toast(`${ajMay(ajQuienes(o))} eligió ${ajUna({[k]: 3 - q.que[k]})}.`); }   // (lo que quedaba lo eligió el otro equipo)
  const u = G && G.pptUlt, dd = G && G.dados, uc = u ? D.mano + '|' + u.n : dd ? D.mano + '|dado' : '';   // (entre más de dos equipos, el dado)
  if(uc !== ajPPT.visto){ if(antes && u) ajRevelar(u); else if(antes && dd && AJ.ubicando(D)) ajTiraDados(dd); ajPPT.visto = uc; }
  if(!G || !G.ult){ ajVisto = null; ajSel = null; if(ajT && !ajCorre) ajT.limpiar(); }
  else if(!ajVisto || ajVisto.mano !== clave) ajVisto = {mano: clave, n: antes && G.paso === 'ubicar' ? 0 : G.ult.n};
  if(ajSel && (D.paso !== ajSel.paso)) ajSel = null;
  if(A && G && G.paso === 'jugar' && G.vuelve === G.ult.n && A.ult && A.ult.n !== G.ult.n && ajEquipo(G.turno)) toast('🔄 Ya jugaron todos los tuyos: vuelven a jugar, hasta que termine la ronda.');
  pintar();
  if(A && G && (G.apuro || 0) > (A.apuro || 0)) ajSeAdelanta(A);
  ajCola();
  if(soyGM) reloj.en(anfitrion, 0);
}
// 🎥 La cámara sigue al que le toca (dueño, 2026-12-27): al cambiar el turno encuadra a los héroes en pie de ese equipo. Se apaga en 🎥 Cámara. Al rival en sigilo no lo delata.
let ajSigueCam = true; try{ ajSigueCam = localStorage.getItem('ajCamSigue') !== '0'; }catch(_){}
const ajCuadro = () => ajGuia.va() ? ajGuia.cuadro() : ajP().filter((p, i) => p.e === D.aj.turno && AJ.viva(p) && !ajOculto(i)).map(p => p.p);
const ajEnfoca = () => { if(ajSigueCam && ajT && D.aj && AJ.enTablero(D)) ajT.enfoca(ajCuadro()); };
// En una jugada, si algo de lo que pasa quedó fuera de cuadro, la cámara se abre para mostrarlo.
function ajEnfocaJugada(ev){
  if(!ajSigueCam || !AJ.enTablero(D) && D.fase !== 'fin') return; const s = new Set(), f = i => { const g = ajT.figuras[i]; if(g && !g.oculto) s.add(g.casilla); };
  ev.forEach(x => { if(x.t === 'ronda' || x.t === 'corre') return; if(x.p >= 0) f(x.p); if(x.b >= 0) f(x.b); (x.ob || []).forEach(o => f(o.i)); (Array.isArray(x.c) ? x.c : [x.c]).concat(x.zona || []).forEach(c => { if(c >= 0) s.add(c); }); });
  const l = [...s].filter(c => AJ.de(D).CEL.includes(c)); if(l.length) ajT.enfoca([...new Set([...ajT.figuras.filter(g => g && !g.oculto && !g.muerto).map(g => g.casilla).filter(c => c >= 0), ...l])], l);
}
async function ajCola(){
  if(ajCorre || !ajT || !D || !D.aj || !D.aj.ult || !ajVisto || ajVisto.n >= D.aj.ult.n) return;
  ajCorre = true; anim = {copa: 0, aj: true}; const mano = D.mano; let nuevo1 = null;
  let de = -1, cayo = false; try{
    while(ajEs() && D.mano === mano && D.aj && D.aj.ult && ajVisto.n < D.aj.ult.n){
      const seguida = ajVisto.n === D.aj.ult.n - 1, P = D.aj.P, U = D.aj.ult; ajVisto.n = U.n;
      if(!seguida || (document.hidden && !ajLleva1())) continue;   // se perdió alguna (o no se está mirando): queda como está ahora
      U.ev.forEach(x => { if(x.n != null && x.t === 'hab') ajVida[x.n] = P[x.n].v; if(x.k === 'revive') ajVida[x.b] = 0; });
      ajPintarHud();
      const ev = U.ev.filter(x => !(x.k === 'cepo' && !ajVeDe(x.e))); if(!ev.length) continue;   // el rival puso un cepo: acá no se ve nada
      ev.forEach(x => { if(x.t === 'queda' && x.igual && ajVeDe(x.e)) nuevo1 = {i: x.p, t: `🎁 Trae ${AJ.ITEMS[P[AJ.destino(D.aj, x.p)].it].ico}, igual al ${AJ.esInv(P[x.p]) ? 'del Summoner' : 'suyo'}: la deja`}; if(x.t === 'caja' && !x.mala && ajVeDe(x.e)){ const d = AJ.destino(D.aj, x.p), it = P[x.p].nue || P[d].it; if(it) nuevo1 = {i: P[x.p].nue ? x.p : d, t: `🎁 ¡${AJ.ITEMS[it].ico} ${AJ.ITEMS[it].n}!`}; } });   // qué salió: lo ve solo su equipo
      const act = ev.find(x => x.p != null); if(act && P[act.p]) de = P[act.p].e; ajT.apura(AJ.cuantosEq(D.aj) > 2 && act && AJ.compu(D, P[act.p].e) ? .7 : 1);
      const todo = ajVelar(ev, P), kc = todo.findIndex(x => x.t === 'cae'), ver = kc < 0 ? todo : todo.slice(0, kc); ajEnfocaJugada(ver);
      const muestra = l => ajT.reproducir(l, P, {et: i => ajEtiqueta(i, P), alVida: (i, d) => { ajVida[i] = (ajVida[i] || 0) - d; ajT_et(i, P); },
        alRonda: x => { const nuevo = x.fuego > AJ.limite(D.aj, x.n - 1); if(ajT) ajT.fuego(x.fuego || 0); MusicaAjedrez.pone(AJ.musica(D)); if(nuevo && x.fuego > 1) MusicaAjedrez.efecto('fuego'); if(nuevo) cartelFase(x.fuego > 1 ? '🔥 ¡EL FUEGO AVANZA!' : '🔥 ¡ARDE EL BORDE!', 1300); return nuevo; },
        alNueva: x => { if(!ajEs() || D.fase === 'fin') return 0; ajPagina(); cartelFase(`RONDA ${x.n}${ajFaltan3(D.aj)}`, 2300); return 2250; }});
      await muestra(ver);
      // 🎁 La caja que cae tiene su propio momento (dueño, 2026-12-27): termina el turno, una pausa, la cámara va hasta ahí, cae, una pausa más corta, y sigue el próximo.
      if(kc >= 0){ await ajT.calma(); await dormir(450); if(!ajEs() || !ajT) break; if(ajSigueCam){ ajT.enfoca([todo[kc].c]); await dormir(950); } await muestra(todo.slice(kc)); await ajT.calma(); cayo = true; }
    }
    // Un respiro entre un equipo y el siguiente (dueño, 2026-12-27: «que haya un poquito de pausa entre turno y turno… que no se superpongan»): recién cuando todo quedó quieto se mueve la cámara.
    if(de >= 0 && ajEs() && AJ.enTablero(D) && D.aj.turno !== de){ await ajT.calma(); if(ajVisto.n >= D.aj.ult.n) await dormir(cayo ? 350 : AJ.cuantosEq(D.aj) > 2 ? 500 : 700); }
    // La jugada que termina la partida: hasta que todo quedó quieto y una pausa más, no aparece el resultado (dueño, 2026-12-28).
    if(ajEs() && D.fase === 'fin' && ajVisto.n >= D.aj.ult.n){ await ajT.calma(); await dormir(700); }
  }catch(e){ console.error(e); }
  ajCorre = false; anim = null; if(D && D.aj && D.aj.ult && ajVisto && ajVisto.n < D.aj.ult.n && ajEs()) return ajCola(); if(nuevo1 && ajEs()) ajAvisaFicha(nuevo1.i, nuevo1.t);
  if(ajEs()) pintar();
}
// Lo que hacen los que están en sigilo no se muestra en la pantalla del rival (dueño, 2026-12-27): ni por dónde caminan, ni lo que usan sobre sí mismos. Reaparecen al pegar, o cuando los descubren.
function ajVelar(ev, P){
  const h = new Set(); ajT.figuras.forEach((g, i) => { if(g && g.oculto) h.add(i); }); const out = [], sale = i => { if(h.delete(i)) out.push({t: 'sale', p: i}); };
  ev.forEach(x => {
    if(h.has(x.p)){
      if(x.t === 'mov' || x.t === 'salto') return out.push({t: 'corre', p: x.p, c: x.c[x.c.length - 1]});
      if(x.t === 'pasa') return;
      if(x.t === 'hab' || x.t === 'cepo' || x.t === 'ankh' || x.t === 'choca' || x.mala) sale(x.p);
      if(x.t === 'item'){ if(x.fin != null) return out.push({t: 'corre', p: x.p, c: x.fin}); if(!x.zona && !x.ob.some(o => !h.has(o.i))) return; }
    }
    const da = o => o.d > 0; let y = x;
    if(x.t === 'ronda'){ const l = [...x.ven, ...x.borde]; l.filter(o => o.m).forEach(o => sale(o.i)); const v = o => !h.has(o.i); y = {...x, ven: x.ven.filter(v), borde: x.borde.filter(v)}; }
    else if(x.ob){
      if(x.des && !x.ob.some(da)) sale(x.b);   // (con el Amuleto no le hace daño, pero igual lo descubre)
      const le = x.ob.filter(o => h.has(o.i) && da(o)).map(o => o.i); if(x.b >= 0 && h.has(x.b) && !le.length) return;
      x.ob.filter(o => o.m).forEach(o => sale(o.i)); y = {...x, ob: x.ob.filter(o => !h.has(o.i) || da(o)), ...(x.pv ? {pv: x.pv.filter(i => !h.has(i))} : {})}; out.push(y); return le.forEach(sale), x.k === 'sigilo' && !ajVeDe(P[x.p].e) && (h.add(x.p), out.push({t: 'esconde', p: x.p}));
    }
    out.push(y); if(x.t === 'choca') sale(x.b);
  });
  [...h].filter(i => P[i] && !P[i].sig).forEach(sale); return out;
}
const ajT_et = (i, P) => { const e = document.querySelectorAll('#aj-3d .aj-et')[i]; if(e){ e.innerHTML = ajEtiqueta(i, P); e.dataset.h = ''; } };

// ---------- El cartelito sobre cada ficha ----------
const AJ_EST = [['ven', '🐍', 'Envenenado'], ['raiz', '🌿', 'Atrapado: no se mueve en su próximo turno'], ['mal', '🐈‍⬛', 'Con la Maldición: pega 1 menos y cada golpe que recibe le saca 1 más'], ['esc', '🛡️', 'Con escudo: recibe 1 menos por golpe'], ['sig', '🥷', 'En sigilo: los rivales no lo ven'], ['cue', '📯', 'Con el Cuerno de guerra: 1 más de daño en su próximo golpe'], ['ojo', '🧿', 'Con el Amuleto: el próximo golpe no le hace nada'], ['tit', '✨', 'Titilando: nadie le puede hacer nada hasta que se mueva o actúe'], ['ben', '💧', 'Bendito: no le entran veneno, raíces, maldición ni provocación']];
const ajIcoMal = k => k === 'prov' ? '😡' : AJ_EST.find(y => y[0] === k)[1];
const ajEstados = p => AJ_EST.filter(([k]) => p[k]).map(([k, ico, txt]) => [k === 'ven' && p.venB ? '🐝' : ico, ['esc', 'mal', 'cue', 'ben'].includes(k) ? txt + (p[k] > 1 ? `, hasta el final de la ronda ${D.aj.ronda + p[k] - 1}` : ', hasta el final de esta ronda') : txt]).concat(p.prov >= 0 && ajP()[p.prov] && AJ.viva(ajP()[p.prov]) ? [['😡', 'Provocado: lo hostil, solo contra el que lo provocó. Moverse, curar y ayudar, sí']] : []);
// Quién la maneja, cortito (el primer nombre): la mesa quiere saber de quién es cada una (dueño, 2026-12-26).
function ajDueno(i, p){
  if(AJ.quieta(p)) return ''; if(p.e && ajCasa()) return 'Tabernero'; if(ajPrac() || AJ.compu(D, p.e)) return '';   // (lo dice el color)
  const n = nombreSilla(AJ.maneja(D, i)).trim(); return n === 'El tabernero' ? 'Tabernero' : (n.split(/\s+/).find(x => x.length > 3) || n).slice(0, 14);
}
// La barra: 'lista' brilla (se la puede elegir ahora), 'jugo' va apagada (ya jugó, o todavía no le toca). El bicho del Summoner, igual que los héroes.
function ajBarraClase(i, p){
  const G = D.aj; if(G.paso !== 'jugar' || AJ.quieta(p)) return ''; const elige = ajMiTurno() && p.e === G.turno, puede = elige && ajPuede(i);
  return puede ? !ajSel || ajSel.i === i ? ' lista' : '' : (p.jugo || AJ.esInv(p) || elige) ? ' jugo' : '';
}
let ajGlobo = null;   // un cartelito que flota un ratito sobre una ficha: {i, t}
function ajAvisaFicha(i, t){ clearTimeout(ajAvisaFicha.t); ajGlobo = {i, t}; ajPintarTablero(); requestAnimationFrame(() => requestAnimationFrame(() => { const g = document.querySelector('.aj-globo'), c = $('#aj-3d'); if(!g || !c) return; const r = g.getBoundingClientRect(), q = c.getBoundingClientRect(), d = Math.max(0, q.left + 6 - r.left) - Math.max(0, r.right - q.right + 6); if(d) g.style.transform = `translateX(${d}px)`; })); ajAvisaFicha.t = setTimeout(() => { ajGlobo = null; if(ajEs() && !ajCorre) ajPintarTablero(); }, 2400); }
// 🎒 Qué lleva cada uno de los míos, sobre su ficha (dueño, 2026-12-26): un botón que se prende y se apaga, y queda como se lo dejó. Las invocaciones no llevan nada; lo de los rivales sigue siendo secreto.
let ajVeIt = false; try{ ajVeIt = localStorage.getItem('ajVeItems') === '1'; }catch(_){}
const AJ_ITN = {antidoto: 'Agua', cuerno: 'Cuerno', ankh: 'Ankh', botella: 'Botella', revive: 'Revivir'};
const ajItChapa = p => !ajVeIt || AJ.esInv(p) || !ajVeDe(p.e) ? '' : p.it ? `<span class="aj-lleva">${AJ.ITEMS[p.it].ico} ${AJ_ITN[p.it] || AJ.ITEMS[p.it].n}</span>` : '<span class="aj-lleva nada">🎒 libre</span>';
function ajVerItems(si){ if(si && ajCel() && ajVeCd) ajVerCd(false); ajVeIt = si;   // en el teléfono, de a uno: los dos juntos tapan el tablero
  try{ localStorage.setItem('ajVeItems', si ? '1' : '0'); }catch(_){} if(ajEs() && !ajCorre) ajPintarTablero(); ajPintarHud(); }
// ⏳ Los dos skills de cada héroe, de los dos equipos, sobre su ficha (dueño, 2026-12-27): el emoji con un ✔ verde si lo puede usar, o las rondas que faltan. «–»: no le falta espera, pero hoy no puede (ya tiene ese bicho en el tablero).
let ajVeCd = false; try{ ajVeCd = localStorage.getItem('ajVeCooldowns') === '1'; }catch(_){}
const ajBi = i => AJ.biDe(D.aj, i);   // el bicho que tiene ese Summoner en el tablero ('' si no tiene: se elige al invocar; dueño, 2027-01-02)
const ajCdChapa = (i, p) => !ajVeCd || AJ.esInv(p) ? '' : `<span class="aj-cds">${AJ.TIPOS[p.rol].sk.map(s => AJ.skDe(ajBi(i), s)).map((s, k) => { const n = p.cd[k], no = s.t === 'invocar' && !!ajBi(i); return `<span class="${n ? 'falta' : no ? 'no' : 'ya'}">${s.ico}<b>${n ? '<i>⏳</i>' + n : no ? '–' : '✔'}</b></span>`; }).join('')}</span>`;
function ajVerCd(si){ if(si && ajCel() && ajVeIt) ajVerItems(false); ajVeCd = si; try{ localStorage.setItem('ajVeCooldowns', si ? '1' : '0'); }catch(_){} if(ajEs() && !ajCorre) ajPintarTablero(); ajPintarHud(); }
// Mientras se ponen los héroes, y hasta la primera jugada, el emoji del rol al lado de la vida (dueño, 2026-12-27: «para no tener que hacer zoom»).
const ajPoniendo = () => { const G = D.aj; return AJ.ubicando(D) || (G.paso === 'jugar' && G.ronda === 1 && !(G.sigue >= 0) && !G.P.some(p => p.jugo)); };
// 🎭 Y durante la partida, con el botón (dueño, 2026-12-27); se acuerda.
// 🚨 Las zonas de todos los rivales a la vez (dueño, 2026-12-31): amarillo, hasta dónde se mueven; rojo, hasta dónde más pueden pegar. No se guarda: se prende cuando hace falta.
let ajVeZona = false, ajZonaMemo = ['', null];
function ajVerZona(si){ ajVeZona = si; if(ajEs() && !ajCorre) ajPintarTablero(); ajPintarHud(); }
function ajZonas(G){
  const yo = ajMiLado(), l = G.P.map((p, i) => i).filter(i => G.P[i].e !== yo && AJ.viva(G.P[i]) && !(ajT.figuras[i] && ajT.figuras[i].oculto));
  const k = G.ronda + '|' + G.turno + '|' + yo + '|' + l.join() + '|' + G.P.map(p => [p.p, p.v, p.cd, p.raiz, p.jugo, p.prov, p.mal, p.sig].join()).join(';') + '|' + JSON.stringify(G.ter || 0);
  if(ajZonaMemo[0] !== k){ const mu = new Set(), pe = new Set(), at = new Set(); l.forEach(i => { AJ.pasos(G, i).forEach((_, c) => mu.add(c)); mu.add(G.P[i].p); const z = AJ.peligro(G, i); z.forEach(c => pe.add(c)); z.at.forEach(c => at.add(c)); }); l.forEach(i => mu.delete(G.P[i].p)); ajZonaMemo = [k, {mu, pe, at}]; }
  return ajZonaMemo[1];
}
let ajVeRol = false; try{ ajVeRol = localStorage.getItem('ajVeRoles') === '1'; }catch(_){}
const ajRolVa = () => ajVeRol || !!(D && D.aj && D.aj.P && ajPoniendo());
function ajVerRol(si){ if(D.aj && D.aj.P && ajPoniendo()) toast(si ? '🎭 Los roles van a quedar a la vista toda la partida.' : '🎭 Los roles se ven hasta la primera jugada.'); ajVeRol = si; try{ localStorage.setItem('ajVeRoles', si ? '1' : '0'); }catch(_){} if(ajEs() && !ajCorre) ajPintarTablero(); ajPintarHud(); }
function ajEtiqueta(i, P){
  const p = P[i], v = Math.max(0, ajVida[i] == null ? p.v : ajVida[i]), mx = AJ.TIPOS[p.rol].v, ob = ajBlancos().get(i);
  if(v <= 0 && !AJ.viva(p)){ const n = AJ.cadaver(D.aj, i); return n ? `<span class="aj-cadaver" title="Se lo puede levantar">🪦 ${n}</span>` : ''; }   // las rondas que quedan para levantarlo
  const est = ajEstados(p).map(x => x[0]).join('');
  const du = ajDueno(i, p), mia = !ajPrac() && ajManejo(i);
  return ajCruz(`${ajItChapa(p)}${ajCdChapa(i, p)}${ajPareja() === i ? '<span class="aj-par">🔗 Actúa después</span>' : ''}${ajGlobo && ajGlobo.i === i ? `<span class="aj-globo">${esc(ajGlobo.t)}</span>` : ''}${ob ? `<span class="aj-dano${ob.d < 0 || ob.sana || !(ob.d > 0) && !ob.prov && ajSel && ['envion', 'escudo', 'sigilo', 'item'].includes(ajSel.arma) && p.e === D.aj.turno ? ' cura' : ''}">${ob.prov ? '😡' : ajIcoAcc()}${ob.prov ? '' : ob.saca ? ' ' + ob.saca.map(k => AJ_EST.find(y => y[0] === k)[1] + '✕').join(' ') : ob.tit ? ' ✨' : ob.ojo ? ' 🧿' : ob.m ? ' 🪦' : ob.sana ? ' ' + (ob.d ? '+' + -ob.d + ' ' : '') + ob.sana.map(ajIcoMal).join('') + '✕' : ob.d ? (ob.d > 0 ? ' −' + ob.d : ' +' + -ob.d) : ''}</span>` : ''}${!ob && ajMarcaLejos().includes(i) ? '<span class="aj-dano lejos">lejos</span>' : ''}${est ? `<span class="aj-est">${est}</span>` : ''}${ajRolVa() && !AJ.esInv(p) ? `<span class="aj-fv"><span class="aj-rolico">${AJ.icoDe(p)}</span>` : ''}<span class="aj-vida${ajBarraClase(i, p)}"><i style="width:${Math.round(v / mx * 100)}%"></i><b>${v}</b></span>${ajRolVa() && !AJ.esInv(p) ? '</span>' : ''}${du ? `<span class="aj-dueno${mia ? ' mia' : ''}">${esc(du)}</span>` : ''}`);
}

// 🔗 El Summoner y su bicho comparten el turno (dueño, 2026-12-31): con uno elegido, quién juega después (el otro), o -1. Lo une una línea de puntos y lleva el cartelito.
function ajPareja(){
  if(!ajSel || !ajMiTurno() || !AJ.enTablero(D) || !ajP()[ajSel.i]) return -1; const G = D.aj, p = ajP()[ajSel.i];
  if(AJ.esInv(p)) return !G.hecho && AJ.viva(ajP()[p.inv]) && !ajP()[p.inv].jugo ? p.inv : -1;
  return G.debe ? -1 : AJ.suBicho(G, ajSel.i);
}
// ---------- La jugada que se está armando ----------
const ajSinOc = l => l.map(o => o.ob.some(ajOculto) ? {...o, ob: o.ob.filter(i => !ajOculto(i))} : o);   // (los escondidos no se cuentan)
const ajOpc = () => ajSel ? ajSinOc(AJ.opciones(D.aj, ajSel.i, ajSel.at)) : [];
// 🪤 El cepo que se está por poner, y el muro de la botella, se pueden girar (dueño, 2026-12-27): la forma elegida queda en `ajPend.g`.
const ajGiros = () => ajPendiente() && ajSel && !ajSel.salta && ajSel.arma === 'item' && ['cepo', 'botella'].includes(ajP()[ajSel.i].it) ? AJ.giros(D.aj, ajSel.i, ajSel.at, ajPend.q.c) : [];
const ajGirado = l => { const x = ajPend && ajPend.g != null && ajGiros().find(y => y.g === ajPend.g); return x ? l.map(o => (o.it === 'cepo' || o.it === 'botella') && o.c === ajPend.q.c ? {...o, ...x} : o) : l; };
function ajGira(n){ const l = ajGiros(); if(!l.length) return; if(l.length < 2) return toast('Ahí entra de una sola forma.'); const s = l.slice().sort((a, b) => a.g - b.g), k = Math.max(0, s.findIndex(x => x.g === (ajPend.g == null ? l[0].g : ajPend.g))); ajPend.g = s[(k + n + s.length) % s.length].g; ajPintarTablero(); ajPintarHud(); }
const ajDe = t => !ajSel ? [] : t === 'item' ? ajGirado(ajSinOc(AJ.usos(D.aj, ajSel.i, ajSel.at))) : ajOpc().filter(o => o.t === t);   // lo que puede hacer con esa acción (o con su consumible)
const ajArmadas = () => ajSel && !ajSel.salta ? ajDe(ajSel.arma) : [];
// Dónde puede aparecer lo que se invoca con el skill elegido: Map casilla → opción.
// 💧 Con el Agua bendita elegida se marcan todos los que tienen algo de lo que saca (los suyos, lo malo; los rivales, lo bueno), aunque estén lejos (dueño, 2026-12-27): esos, en naranja y con «lejos».
const ajLejos = () => { if(!ajSel || ajSel.salta || !ajP()[ajSel.i] || ajP()[ajSel.i].it !== 'antidoto') return []; const cerca = ajDe('item').map(o => o.b); return ajP().map((p, j) => j).filter(j => AJ.viva(ajP()[j]) && !AJ.quieta(ajP()[j]) && (ajP()[j].e === D.aj.turno ? AJ.enfermo(D.aj, j) : AJ.bueno(D.aj, j).length > 0) && !cerca.includes(j)); };
const ajMarcaLejos = () => ajSel && ajSel.arma === 'item' && ajMiTurno() ? ajLejos() : [];
const ajPropia = o => o.t === 'ataque' && ajP()[o.b].e === D.aj.turno;   // romper la Wallnut propia: se puede, pero no se ofrece (se ve al pasar el mouse) y pregunta antes
const ajDonde = () => ajSel && ajSel.arma === 'invocar' && !ajSel.salta && !ajSel.bi ? new Map() : new Map(ajArmadas().filter(o => o.c != null).map(o => [o.c, o]));
// A quiénes les pega lo que está elegido: Map ficha → {d, m}. Con un área, los del blanco que está bajo el mouse.
// 🥜 A quiénes provocaría la Wallnut plantada en esa casilla (dueño, 2026-12-29: que se vea antes de confirmar).
const ajProvocaria = c => ajP().map((_, k) => k).filter(k => { const z = ajP()[k]; return AJ.viva(z) && !ajOculto(k) && z.e !== ajP()[ajSel.i].e && !AJ.quieta(z) && !z.tit && AJ.dist(z.p, c) <= AJ.NUEZ; });
// El emoji de lo que está por hacer: va en el cartelito de cada blanco (dueño, 2026-12-29).
function ajIcoAcc(){
  if(!ajSel || !ajSel.arma) return '🎯'; if(ajSel.arma === 'ataque') return '⚔️';
  const p = ajP()[ajSel.i], x = ajSel.arma === 'item' ? AJ.ITEMS[p.it] : AJ.TIPOS[p.rol].sk.find(s => s.t === ajSel.arma); return x && x.ico || '🎯';
}
function ajBlancos(){
  const m = new Map(); if(!ajSel || ajCorre || !D.aj || D.aj.paso !== 'jugar') return m;
  const l = ajArmadas(), cual = ajEncima && l.find(o => o.b >= 0 && o.b === ajEncima.f || o.c != null && o.c === ajEncima.c);
  if(cual && cual.t === 'wallnut') ajProvocaria(cual.c).forEach(i => m.set(i, {i, d: 0, prov: 1}));
  else if(cual) AJ.efecto(D.aj, cual).forEach(x => m.set(x.i, x));
  else l.filter(o => o.c == null && !ajPropia(o)).forEach(o => { const ef = AJ.efecto(D.aj, o); (o.b < 0 ? ef : ef.filter(x => x.i === o.b)).forEach(x => m.set(x.i, x)); });
  return m;
}
// 👆 Elegir con quién jugar desde el menú (dueño, 2026-12-27): en tu turno, tocar el panel de tu equipo abre un botón por cada héroe que puede actuar, en vez de tener que acertarle al token.
let ajAbrio = '', ajLista = '';   // el paso en que se abrió (al pasar el turno, se cierra)
const ajConLista = () => ajMiTurno() && AJ.enTablero(D) && !ajSel && !(D.aj.sigue >= 0), ajListaVa = () => ajConLista() && (!!D.aj.hecho || ajLista === D.mano + '|' + D.paso);   // (si solo falta el bicho, queda a la vista: ahí está cómo terminar el turno)
const ajNomBicho = i => AJ.TIPOS[ajP()[i].rol].n.toLowerCase();
// 🪪 Las tarjetas de un equipo (dueño, 2026-12-27): tocar el panel de cualquiera muestra a los suyos: la vida, los estados con lo que les queda, los skills, el consumible y si ya jugó. De un rival se sabe si lleva algo, no qué.
let ajVeEq = -1;
const ajVeEqVa = () => ajVeEq >= 0 && !ajPendiente() && !!D && !!D.aj && !!D.aj.P && AJ.enTablero(D) && ajVeEq < AJ.cuantosEq(D.aj);
// Cada estado, corto y con lo que dura: en rondas los que cuentan rondas; 1 los que se van en su próximo turno; sin número, los que duran hasta que pase algo.
const AJ_CORTO = {ven: 'Veneno', raiz: 'Atrapado', mal: 'Maldición', esc: 'Escudo', sig: 'Sigilo', cue: 'Cuerno', ojo: 'Amuleto', tit: 'Titila', ben: 'Bendito'};
const ajEstCortos = p => AJ_EST.filter(([k]) => p[k]).map(([k, ico]) => `${k === 'ven' && p.venB ? '🐝' : ico} ${AJ_CORTO[k]}${k === 'ven' || k === 'sig' ? ' · ' + p[k] : ['raiz', 'mal', 'esc'].includes(k) ? ' · 1' : ''}`).concat(p.prov >= 0 && ajP()[p.prov] && AJ.viva(ajP()[p.prov]) ? ['😡 Provocado · 1'] : []);
function ajTarjeta(i, ver){
  const p = ajP()[i], R = AJ.TIPOS[p.rol], v = ajCorre && ajVida[i] != null ? Math.max(0, ajVida[i]) : p.v, inv = AJ.esInv(p), nom = `<b>${ajNombre(i)}</b>`;
  if(v <= 0){ const n = AJ.cadaver(D.aj, i); return `${nom}<small>${n ? `🪦 ${n} ronda${n > 1 ? 's' : ''} para levantarlo` : '🪦 ya no se levanta'}</small>`; }
  const sk = R.sk.map(s => AJ.skDe(ajBi(i), s)).map((s, k) => `<span class="${p.cd[k] ? 'falta' : 'ya'}">${s.ico}${p.cd[k] ? '⏳' + p.cd[k] : '✔'}</span>`).join(' '), mo = (c, x) => `<small class="mo${c}">${x}</small>`, escondido = p.uso && AJ.escondido(D.aj, i);
  const it = inv ? '' : ajVeDe(p.e) ? p.it ? mo('', `${AJ.ITEMS[p.it].ico} ${AJ.ITEMS[p.it].n}`) : mo(' nada', '🎒 vacía') : p.it || escondido ? mo('', '🎒 lleva algo') : mo(' nada', p.uso ? `🎒 vacía · usó ${AJ.ITEMS[p.uso].ico}` : '🎒 vacía');
  return `${nom}<small>❤️ ${v}/${R.v}${ver && !AJ.quieta(p) ? inv && AJ.nuevo(D.aj, p) ? ' · recién llegó: juega la ronda que viene' : inv && !p.jugo ? ' · juega con su Summoner' : p.jugo ? ' · ya jugó' : ' · no jugó' : ''}</small>${ajEstCortos(p).map(x => `<small class="es">${x}</small>`).join('')}${sk ? `<small class="cds">${sk}</small>` : ''}${it}`;
}
function ajVeEqHtml(){
  const e = ajVeEq, G = D.aj, l = G.P.map((p, i) => i).filter(i => G.P[i].e === e && !(AJ.esInv(G.P[i]) && !AJ.viva(G.P[i]))), fl = (d, t, n) => `<button type="button" class="mini" data-aj-eq="${ajOtroEq(d)}" aria-label="${n}" title="${n}">${t}</button>`;
  return `<div class="aj-que siempre aj-eq-nav">${fl(-1, '‹', 'El equipo anterior')}<b class="aj-lado e${e}">${ajLadoN(e)}</b>${fl(1, '›', 'El equipo siguiente')}<button type="button" class="mini x" data-aj-eq="${e}" aria-label="Cerrar" title="Cerrar">✕</button></div><div class="aj-mis ver">${l.map(i => `<button type="button" class="aj-acc e${e}${AJ.viva(G.P[i]) ? '' : ' cayo'}" data-aj-ver="${i}">${ajTarjeta(i, true)}</button>`).join('')}</div>`;
}
// Con las flechas se pasa de un equipo a otro (los que siguen en pie).
function ajOtroEq(d){ const n = AJ.cuantosEq(D.aj), pie = AJ.enPie(D.aj); let e = ajVeEq; do e = (e + d + n) % n; while(e !== ajVeEq && !pie.includes(e)); return e; }
// Tocar una tarjeta: la cámara va hasta ahí y se ve hasta dónde llega. Al que está en sigilo no se lo muestra.
function ajVerHeroe(i){
  const p = ajP()[i]; if(ajCorre || !p) return; if(ajOculto(i)) return toast('🥷 Está en sigilo: no se sabe dónde.');
  if(!AJ.viva(p) && !AJ.cadaver(D.aj, i)) return toast('Ya no está en el tablero.');
  ajT.enfoca([p.p], [p.p]); if(AJ.viva(p) && ajMirado() !== i) ajMirar({f: i, c: p.p});
}
function ajListaHtml(){
  const l = ajP().map((p, i) => i).filter(ajPuede), mio = i => ajManejo(i) ? '' : ' otro'; if(!l.length) return '';
  const he = D.aj.hecho;
  return `<div class="aj-que siempre">${he ? `¿Juega también el ${ajNomBicho(l[0])}?` : D.aj.debe ? 'Ahora, su Summoner' : '¿Con quién jugás?'}</div><div class="aj-mis">${l.sort((a, b) => !ajManejo(a) - !ajManejo(b) || a - b).map(i => `<button type="button" class="aj-acc${mio(i)}" data-aj-heroe="${i}">${ajTarjeta(i)}${AJ.esInv(ajP()[i]) && !he ? '<small class="mo">🦌 y después, su Summoner</small>' : ''}</button>`).join('')}${he ? `<button type="button" class="aj-acc fin" data-aj="guarda"><b>🏁 Terminar turno</b><small>sin usar al ${ajNomBicho(l[0])}</small></button>` : '<button type="button" class="aj-acc no" data-aj="lista" aria-label="Cerrar">✕</button>'}</div>`;
}
// 👆 En el teléfono, a quién se le pega se elige también desde los botones (dueño, 2026-12-27): con un solo blanco, tocar la acción ya lo marca y tocarla de nuevo la confirma; con varios, sale un botón por cada uno.
// Vale para lo que elige a alguien (el ataque, Curar, la Daga, el Agua bendita…); lo que apunta a una casilla (la Bola de fuego, el cepo) sigue siendo en el tablero.
// La Embestida, las dos cosas (dueño, 2026-12-30): un botón por cada rival al que le puede pegar, y en el tablero, hasta dónde correr para los otros lados.
const ajYCorre = t => t === 'embestida' && ajDe(t).some(o => o.c != null);
function ajAQuien(t){ const l = ajDe(t).filter(o => !ajPropia(o) && (t !== 'embestida' || o.b >= 0)); return l.length && l.every(o => o.b >= 0) ? l : []; }
const ajMenuVa = () => !!ajSel && !!ajSel.menu && ajSel.menu === ajSel.arma && !ajSel.salta && !(ajPendiente() && ajPend.q.f < 0) && ajAQuien(ajSel.arma).length > (ajYCorre(ajSel.arma) ? 0 : 1);   // (si marcó una casilla, los botones de siempre, con el de confirmar)
const ajTocado = o => o.c != null ? {f: -1, c: o.c} : {f: o.b, c: ajP()[o.b].p};
// Cómo queda ese blanco: la vida de ahora y la de después (🪦 si cae). `ajEstBlanco`: lo que tiene encima, para que se vea también en el botón (dueño, 2026-12-30: el amuleto se veía en el token y no ahí).
const ajEstBlanco = o => { const x = AJ.efecto(D.aj, o).find(y => y.i === o.b), q = ajP()[o.b], l = ajEstCortos(x && x.ojo ? {...q, ojo: 0} : q); return l.length ? ` · ${l.join(' · ')}` : ''; };
// 💀 El blanco que cae con eso: su botón late y la tumba también, para que se distinga de los demás (dueño, 2027-01-01). Solo rivales.
const ajMata = o => { if(o.saca || o.it === 'revive') return false; const q = ajP()[o.b], x = AJ.efecto(D.aj, o).find(y => y.i === o.b); return !!x && !!x.d && !!x.m && q.e !== D.aj.turno; };
function ajQuedaria(o){ const q = ajP()[o.b], x = AJ.efecto(D.aj, o).find(y => y.i === o.b); if(o.saca) return `pierde ${o.saca.map(k => `${AJ_EST.find(y => y[0] === k)[1]} ${AJ_CORTO[k]}`).join(' y ')}`; return `❤️ ${q.v}${o.it === 'revive' || !x || !x.d ? '' : x.m ? ' → <span class="aj-tumba">🪦</span>' : ` → ${q.v - x.d}`}${x && x.ojo ? ' · 🧿 <u>el amuleto lo frena</u>' : ''}${x && x.sana ? ` · sin ${x.sana.map(ajIcoMal).join(' ')}` : ''}`; }
// A quién se le va a hacer, cuando ya está marcado y falta confirmar (dueño, 2026-12-28: «aunque haya un solo objetivo, que me muestre la tarjeta, para tener súper claro a quién estoy atacando»). Tocar la tarjeta confirma.
function ajBlancoPend(){ if(!ajPendiente() || !ajSel || ajSel.salta || !D.aj.P || D.aj.paso !== 'jugar') return null; const c = ajPend.q.c; return ajArmadas().find(o => o.b >= 0 && ajTocado(o).c === c) || null; }
function ajBlancoHtml(o, que){
  const q = ajP()[o.b];
  return `<div class="aj-blanco pide"><button type="button" class="aj-acc si e${q.e}${ajMata(o) ? ' mata' : ''}" data-aj-acc="si"><i>${que} a</i><b>${ajNombre(o.b)}</b><small>${ajQuedaria(o)}${ajEstBlanco(o)}</small><strong>✔ Confirmar</strong></button><button type="button" class="aj-acc no" data-aj-acc="no" aria-label="Cancelar" title="Cancelar"><b>✕</b></button></div>`;
}
function ajMenuHtml(){
  const pd = ajPendiente() ? ajPend.q.c : -1;
  return `<div class="aj-que siempre">${ajYCorre(ajSel.arma) ? '¿A quién embiste? O tocá en el mapa hasta dónde corre' : '¿A quién?'}</div><div class="aj-mis blancos">${ajAQuien(ajSel.arma).map(o => { const q = ajP()[o.b], va = ajTocado(o).c === pd;
    return `<button type="button" class="aj-acc e${q.e}${va ? ' va ok' : ''}${ajMata(o) ? ' mata' : ''}" data-aj-blanco="${o.b}"><b>${ajNombre(o.b)}</b><small>${va ? '✔ confirmar · ' : ''}${ajQuedaria(o)}${ajEstBlanco(o)}</small></button>`; }).join('')}<button type="button" class="aj-acc no" data-aj="blancos" aria-label="Cerrar">✕</button></div>`;
}
// 🎁 El camino de lo que está por confirmar (o de la casilla que está bajo el mouse) y las cajitas que junta.
function ajRecorre(){
  const no = {l: [], cj: []}; if(!ajSel || !ajMiTurno() || !D.aj || D.aj.paso !== 'jugar' || ajManda) return no; const G = D.aj, i = ajSel.i, p = G.P[i], q = ajEncima; if(!p) return no;
  let l = ajSel.at !== p.p && ajSel.cam || []; const o = q && ajDonde().get(q.c);
  if(o && o.t === 'embestida') l = [...(l.length ? l : [ajSel.at]), ...AJ.linea(ajSel.at, o.fin, 1), o.fin];
  else if(q && q.f < 0 && !ajDonde().size && !ajCorre && ajSel.at === p.p){ if(ajSel.salta) l = AJ.saltos(G, i).includes(q.c) ? [p.p, q.c] : []; else if(AJ.pasos(G, i).has(q.c)) l = AJ.camino(G, i, q.c); }
  const cj = AJ.cajasDe(G, i, l); return cj.length ? {l, cj} : no;
}
// Con el Avispón elegido, un cartel sobre cada cajita a la que llega, para que se sepa que las junta (dueño, 2026-12-29).
const ajOfrece = () => { const p = ajSel && ajMiTurno() && !ajCorre && !ajManda && D.aj && D.aj.paso === 'jugar' && ajP()[ajSel.i]; return p && AJ.esInv(p) && ajSel.at === p.p && !p.nue && !ajPendiente() ? AJ.cajasCerca(D.aj, ajSel.i) : []; };
// ¿Hay que preguntar? Pasa por una cajita y también puede llegar sin tocarla (dueño, 2026-12-28).
const ajDuda = () => !!ajSel && !ajSel.via && ajSel.at !== ajP()[ajSel.i].p && ajSel.sin == null && !!ajSel.cam && AJ.cajasDe(D.aj, ajSel.i, ajSel.cam).length > 0 && !!AJ.sinCajas(D.aj, ajSel.i, ajSel.at), ajDudaVa = () => ajDuda() && !ajPendiente() && !ajUsando();
function ajElegirFicha(i){
  ajVeEq = -1;
  ajSel = {i, at: ajP()[i].p, via: '', arma: 'ataque', salta: false, paso: D.paso};
  ajLenguaSola();
}
// El sapo, si no tiene a nadie al lado pero sí a tiro de lengua, ya la trae elegida.
function ajLenguaSola(){ if(ajSel.arma === 'ataque' && !ajOpc().some(o => o.t === 'ataque') && ajOpc().some(o => o.t === 'lengua')) ajSel.arma = 'lengua'; }
async function ajMoverA(c, via){
  const de = AJ.camino(D.aj, ajSel.i, c);
  Object.assign(ajSel, {at: c, via, sin: null, cam: via ? [ajSel.at, c] : de, salta: false, menu: ''}); if(ajSel.arma === 'lengua') ajSel.arma = 'ataque'; ajLenguaSola(); const i = ajSel.i, paso = D.paso;
  ajPintarHud();
  ajCorre = true; ajPintarTablero(); try{ await (via ? ajT.saltar(i, c) : ajT.andar(i, de)); }finally{ ajCorre = false; }
  if(!D || D.paso !== paso){ ajSel = null; pintar(); return ajCola(); }
  ajPintarTablero(); ajPintarHud();
}
// Las fichas que se pueden tocar ahora: los blancos de lo que está elegido y las que todavía no jugaron.
function ajSirve(f){
  if(!ajMiTurno() || D.aj.paso !== 'jugar') return false;
  const p = ajP()[f]; if(ajDonde().size && ajSel.arma !== 'embestida') return false; return ajArmadas().some(o => o.b === f) || (ajPuede(f) && !(ajSel && ajSel.i === f));
}
async function ajToca(q, dedo){
  q = ajGuia.toque(q); if(ajGuia.frena('toque', q)) return;   // 🎓 en el tutorial, solo lo que toca
  const miraba = ajMirado(); ajMira = null; if(ajFija){ ajFija = null; ajInfo(); }
  if(ajExp){ ajSoltarPend(); ajFija = ajEncima = q && {...q, exp: true}; if(q && q.f >= 0 && AJ.enTablero(D)) ajMira = {i: q.f, paso: D.paso}; ajPintarTablero(); return ajInfo(); }
  if(miraba >= 0){ ajPintarTablero(); ajPintarHud(); }
  if(dedo && !ajPendiente() && ajEncima){ ajEncima = null; ajPintarTablero(); ajInfo(); }   // se va lo que mostraba
  if(!q){ return; }
  if(!ajMiTurno()){ if(q.f >= 0 && AJ.enTablero(D) && q.f !== miraba) ajMirar(q); else if(dedo && q.f >= 0 && !AJ.enTablero(D)){ ajFija = ajEncima = q; ajInfo(); } return; }
  const G = D.aj;
  if(AJ.ubicando(D)){
    if(q.f >= 0 && ajPuse().includes(ajP()[q.f]) && !ajGuia.va()) return ajCambia(q.f);   // tocar a uno propio ya puesto: cambiarle el consumible
    if(!ajPone) return toast('Primero elegí abajo qué héroe ponés.');
    if(q.f >= 0 || !AJ.zona(G.turno, AJ.cuantosEq(G)).includes(q.c) || AJ.obstaculos(G)[q.c]) return toast('Ponelo en una casilla libre de tu zona (las doradas).');
    if(ajFaltaBicho()) return toast('Primero elegí con qué bicho va el Summoner.');
    if(!ajPoListo()){ ajEquipa = true; return ajPintarHud(); }
    if(!ajDosToques(q, dedo)) return; const r = ajPone, e = G.turno, o = {...ajPoAhora(), id: ajQuienPone()}; ajPone = ''; ajEquipa = false; return ajHace(M => AJ.poneFicha(M, e, r, q.c, o));
  }
  if(ajSel && ajP()[ajSel.i].nue && ajSel.i !== q.f && !ajPuede(q.f)) return toast('Primero elegí con cuál te quedás.');
  if(ajSel){
    const don = ajDonde(); if(don.size){ if(don.has(q.c)) return ajDosToques(q, dedo || ajAlAire(don.get(q.c))) && ajConfirmar(don.get(q.c)); if(ajSel.arma !== 'embestida') return toast(ajNoZona(q.c) || 'Tocá una de las casillas violetas, o elegí otra acción.'); }
    if(ajMarcaLejos().includes(q.f)) return toast(`Está a ${AJ.dist(ajSel.at, ajP()[q.f].p)}: el Agua bendita llega a ${AJ.ITEMS.antidoto.alc}. Acercate primero.`);
    const o = ajArmadas().find(x => x.b >= 0 && x.b === q.f) || ajArmadas().find(x => x.b < 0 && ajSel.usa && x.ob.includes(q.f));
    if(o && !ajDosToques(q, dedo)) return;
    if(o && ajPropia(o)){ const paso = D.paso; if(!(await Confirmar.preguntar('Es de tu equipo. Gastás la acción en romperla.', {titulo: '¿Romper la Wallnut?', si: 'Romperla'})) || !D || D.paso !== paso || !ajSel) return; }
    if(o) return ajConfirmar(o);
    if(ajSel.salta){ if(AJ.saltos(G, ajSel.i).includes(q.c)) return ajMoverA(q.c, 'salto'); return toast('Hasta ahí no llega.'); }
  }
  if(dedo && ajPend){ ajSoltarPend(); ajPintarTablero(); ajPintarHud(); }   // tocó otra cosa
  if(q.f >= 0){
    const p = ajP()[q.f];
    if(ajPuede(q.f)){ if(!ajSel || ajSel.i !== q.f){
      if(!ajManejo(q.f)){ const paso = D.paso, quien = nombreSilla(AJ.maneja(D, q.f)); if(!(await Confirmar.preguntar(p.de && p.de === AJ.maneja(D, q.f) ? `Es el héroe de ${quien}.` : `Es el héroe del equipo, y esta ronda lo maneja ${quien}.`, {titulo: `¿Movés vos al ${AJ.TIPOS[p.rol].n}?`, si: 'Lo muevo yo'})) || !D || D.paso !== paso) return; }
 ajDeshacer(); ajElegirFicha(q.f); ajPintarTablero(); ajPintarHud(); } return; }
    if(p.e === G.turno && AJ.esInv(p) && !AJ.quieta(p) && G.sigue < 0) return ajAvisaFicha(q.f, AJ.nuevo(G, p) ? 'Recién llegó: juega la ronda que viene' : p.jugo ? 'Ya jugó esta ronda' : 'Juega en el turno de su Summoner');
    if(p.e === G.turno && G.sigue >= 0 && !AJ.quieta(p)) return ajAvisaFicha(G.sigue, 'Ahora actúa este');
    if(p.e === G.turno && (G.debe || G.hecho) && !AJ.quieta(p)) return ajAvisaFicha(AJ.libres(G, G.turno)[0], G.debe ? 'Ahora juega este' : 'Falta este, o terminar el turno');
    if(p.e === G.turno && p.jugo) return ajAvisaFicha(q.f, 'Ya jugó: primero van los otros');
    if(p.e === G.turno && !(ajSel && AJ.quieta(p))) return toast(AJ.quieta(p) ? 'La Wallnut no juega: tapa el paso y los tiros.' : G.sigue >= 0 ? `Primero juega el ${ajBicho()}: terminá su turno.` : AJ.repite(D, q.f) ? `Nadie repite hasta que todos jueguen una: falta ${ajFaltan()}.` : 'Ese ya jugó esta ronda.');
    // Un rival al que ahora no se le puede hacer nada: hasta dónde se mueve (y, si hay uno elegido, por qué no).
    if(p.e !== G.turno){ if(q.f !== miraba) ajMirar(q); if(ajSel && q.f !== miraba) toast(ajPorQueNo(q.f)); return; }
    if(ajSel) return toast(ajPorQueNo(q.f));
    return toast('Primero elegí uno de tus héroes (los que brillan).');
  }
  if(ajSel && ajSel.at === ajP()[ajSel.i].p){ if(q.c !== ajSel.at && AJ.pasos(G, ajSel.i).has(q.c)) return ajMoverA(q.c, ''); }
  else if(ajSel){ if(q.c === ajP()[ajSel.i].p || AJ.pasos(G, ajSel.i).has(q.c)){ const i = ajSel.i; ajDeshacer(); ajElegirFicha(i); if(q.c !== ajSel.at) return ajMoverA(q.c, ''); ajPintarTablero(); ajPintarHud(); return; } }
  if(ajSel && AJ.pisaCaido(G, q.c)) toast('Ahí hay un caído: se puede pasar por encima, pero no quedarse.');
}
// La Bola de fuego y la Bomba se tiran donde uno quiera (dueño, 2026-12-27). Si ahí no agarra a ningún rival, también con el mouse pide el ✔, para no gastarla con un clic de más.
const ajAlAire = o => !!o.corre || o.it === 'cepo' || o.it === 'botella' || (o.t === 'bola' || o.it === 'bomba') && !o.ob.some(i => ajP()[i].e !== D.aj.turno && !ajP()[i].tit);
function ajNoZona(c){
  const G = D.aj, p = ajP()[ajSel.i], bola = ajSel.arma === 'bola'; if(!bola && !(ajSel.arma === 'item' && p.it === 'bomba')) return '';
  const n = AJ.dist(ajSel.at, c), alc = bola ? AJ.TIPOS[p.rol].sk.find(s => s.t === 'bola').alc : AJ.ITEMS.bomba.alc;
  return n > alc ? `Está a ${n}: el rango es ${alc}.` : !n ? 'Ahí está parado.' : bola && n > 1 && !AJ.ve(G, ajSel.at, c) ? 'Algo le tapa el tiro.' : p.prov >= 0 && AJ.viva(ajP()[p.prov]) ? `Está provocado: tiene que agarrar ${AJ.quieta(ajP()[p.prov]) ? 'a la Wallnut' : 'al Tanque'}.` : '';
}
function ajPorQueNo(f){
  const G = D.aj, p = ajP()[ajSel.i], q = ajP()[f], R = AJ.TIPOS[p.rol], s = R.sk.find(x => x.t === ajSel.arma), alc = s ? s.alc : R.r;
  if(q.sig) return 'Está en sigilo: no se lo puede elegir como blanco.'; if(q.tit) return 'Está titilando: nadie le puede hacer nada hasta que se mueva o actúe.';
  if(p.prov >= 0 && p.prov !== f && AJ.viva(ajP()[p.prov])) return `Está provocado: solo le puede pegar ${AJ.quieta(ajP()[p.prov]) ? 'a la Wallnut' : 'al Tanque'}. Curar y ayudar, sí.`;
  if(ajSel.arma === 'embestida' && AJ.linea(ajSel.at, q.p, 1).slice(-1).some(c => AJ.pisaCaido(G, c))) return 'Frenaría justo sobre un caído.';
  if(ajSel.arma === 'tiro' && ajSel.at !== p.p) return 'El tiro cargado es solo sin moverse.';
  if(ajSel.arma === 'lengua' && AJ.dist(ajSel.at, q.p) === 1) return 'Ya lo tenés al lado: usá el lengüetazo.';
  if(AJ.dist(ajSel.at, q.p) > alc) return `Está a ${AJ.dist(ajSel.at, q.p)}: el rango es ${alc}.`;
  return AJ.ve(G, ajSel.at, q.p) ? 'Eso no se puede desde ahí.' : 'Algo le tapa el tiro.';
}
// Vuelve la ficha a donde estaba.
function ajDeshacer(){ ajSoltarPend(); if(!ajSel) return; ajSel = null; if(ajT && D.aj && D.aj.P && !ajCorre) ajT.sincronizar(ajP(), ajSinc()); }
async function ajHace(fn, callado){
  if(ajManda) return; ajManda = true; const paso = D.paso; ajPintarHud(); ajPintarTablero();
  try{ const r = await conMesa(M => M.paso !== paso ? {error: 'La partida cambió: mirá de nuevo.'} : fn(M)); if(!callado) avisar(r); if(!r || r.error){ ajSel = null; } }finally{ ajManda = false; if(ajEs() && !ajCorre) pintar(); }
}
async function ajConfirmar(o){
  // Va a hacer algo sin haber contestado lo de la cajita: se lo pregunta acá.
  if(ajDuda()){
    const paso = D.paso, s = ajSel, r = await Confirmar.elegir(`Le queda${ajP()[s.i].v > 1 ? 'n' : ''} ${ajP()[s.i].v} de vida${ajTrampa() ? ', y puede ser una trampa (saca 1)' : '. La dejó un héroe: no es una trampa'}.`, {icono: '🎁', titulo: '¿Junta la cajita de paso?', opciones: [{valor: 'si', texto: '🎁 Juntarla'}, {valor: 'no', texto: '↪ No juntarla', detalle: 'Va por otro lado'}], no: 'Cancelar'});
    if(!r || !D || D.paso !== paso || ajSel !== s) return; s.sin = r === 'no';
  }
  // 🪝 El Gancho sobre un héroe: ¿viaja él o lo trae? (dueño, 2026-12-31)
  let trae = false;
  if(o && o.it === 'gancho' && o.trae != null){
    trae = o.fin == null;
    if(!trae){ const paso = D.paso, s = ajSel, q = ajP()[o.tb], r = await Confirmar.elegir(q.e === ajP()[s.i].e ? 'Es de tu equipo.' : 'Es un rival.', {icono: '🪝', titulo: '¿Viajar vos o traerlo?', opciones: [{valor: 'va', texto: '🪝 Viajar hasta él', detalle: 'Queda a su lado'}, {valor: 'trae', texto: '🧲 Traerlo', detalle: 'Lo deja al lado tuyo'}], no: 'Cancelar'});
      if(!r || !D || D.paso !== paso || ajSel !== s) return; trae = r === 'trae'; }
  }
  const {i, at, via, sin, bi} = ajSel, e = D.aj.turno;
  return ajHace(M => AJ.mover(M, e, {i, at, via, ...(o && o.t === 'invocar' && bi ? {bi} : {}), ...(sin ? {sin} : {}), ...(trae ? {trae: true} : {}), t: o ? o.t : '', ...(o ? {espera: true} : {}), ...(o && o.it ? {usa: true} : {}), ...(o && o.g != null ? {g: o.g} : {}), b: o ? o.b : -1, ...(o && o.c != null ? {c: o.c} : {})}));
}

// ---------- El tablero ----------
function ajSinc(){
  const G = D.aj, mt = ajMiTurno() && G.paso === 'jugar';
  return {et: i => ajEtiqueta(i, G.P), cad: i => AJ.cadaver(G, i), puede: i => mt && ajPuede(i) && ajManejo(i), at: ajSel && {i: ajSel.i, c: ajSel.at}, oc: ajOculto};
}
// Hay una jugada recién llegada que todavía no se animó: el tablero espera (si no, salta al resultado y el que cae desaparece antes del golpe).
const ajFalta = () => !!(ajVisto && ajVisto.mano === D.mano && ajVisto.n > 0 && D.aj.ult && ajVisto.n < D.aj.ult.n);
// ¿Ya se vio cómo terminó? El resultado y el festejo esperan a la última jugada entera (dueño, 2026-12-28).
const ajSeVioFin = () => !!D && D.fase === 'fin' && !ajCorre && !anim && !(ajT && ajFalta());
let ajAvispon = -1;   // el paso en el que ya se eligió solo (si lo sueltan con ✕, no insiste)
function ajPintarTablero(){
  if(!ajT || !ajEs()) return;
  const G = D.aj;
  // El turno del bicho: queda elegido solo, para no gastar un clic.
  if(!ajSel && ajMiTurno() && G.paso === 'jugar' && G.sigue >= 0 && ajAvispon !== D.paso && ajManejo(G.sigue)){ ajAvispon = D.paso; ajElegirFicha(G.sigue); }
  // Al empezar el turno se abre solo «¿Con quién jugás?»; si hay uno solo para elegir, ya queda elegido (dueño, 2026-12-28). Una vez por turno: si se cierra, queda cerrado.
  if(ajConLista() && G.paso === 'jugar' && ajAbrio !== D.mano + '|' + D.paso){
    ajAbrio = D.mano + '|' + D.paso; const l = ajP().map((_, i) => i).filter(ajPuede), m = l.filter(i => ajManejo(i));
    if(l.length === 1 && m.length){ ajElegirFicha(l[0]); if(ajSigueCam) ajT.enfoca(ajCuadro(), [ajP()[l[0]].p]); } else if(m.length) ajLista = ajAbrio;
  }
  ajT.mapa(G ? G.mapa : AJ.MAPAS[D.ajMapa] ? D.ajMapa : 'taberna', D.mano, G && {...AJ.obstaculos(G), ...Object.fromEntries((G.rot || []).map(x => [x.c, x.t]))}, AJ.RAD, G && G.P ? AJ.cuantosEq(G) : AJ.eqMesa(D));   // (con los que rompió la bomba, para que los demás no cambien de lugar; `rotos` los saca)
  ajT.zonas(G && G.P && G.paso !== 'ubicar' ? .1 : .62); ajT.lado(ajMiLado(), G && G.P ? AJ.cuantosEq(G) : AJ.eqMesa(D));
  const luz = {}, bla = {}, quieto = !ajCorre && !(G && G.P && ajFalta());
  if(!G || !G.P){ ajT.pintarLuces(luz); ajT.blancos(bla); ajT.elegir(-1); ajT.une(-1, -1); return; }
  if(quieto){ ajVida = G.P.map(p => p.v); ajT.sincronizar(G.P, ajSinc()); }
  if(quieto) ajT.rotos((G.rot || []).map(x => x.c), (G.rot || []).filter(x => x.q).map(x => x.c));
  if(quieto) ajT.suelo((G.sue || []).filter(x => x.t !== 'cepo' || ajVeDe(x.e)).map(x => x.t === 'caja' ? {...x, bajo: G.P.some((p, i) => p.p === x.c && (AJ.viva(p) || AJ.cadaver(G, i)))} : x).concat(G.cae >= 0 ? [{t: 'sombra', c: G.cae}] : []));
  if(quieto) ajT.fuego(G.paso === 'ubicar' ? 0 : AJ.limite(G, G.ronda));
  if(G.paso === 'jugar'){ const ya = AJ.limite(G, G.ronda), l = AJ.limite(G, G.ronda + 1); if(l > ya) AJ.CEL.forEach(c => { if(AJ.anillo(c) < l && AJ.anillo(c) >= ya) luz[c] = 0xb02408; }); }   // lo que se prende al terminar la ronda
  if(ajMiTurno()){
    if(G.paso === 'ubicar' && ajPendiente() && ajEncima) luz[ajEncima.c] = 0xffffff;
    if(G.paso === 'ubicar') AJ.zona(G.turno, AJ.cuantosEq(G)).forEach(c => { if(!AJ.obstaculos(G)[c] && !G.P.some(p => p.p === c) && !luz[c]) luz[c] = 0xf09000; });
    else if(ajSel){
      const p = G.P[ajSel.i];
      const don = ajDonde(); if(!ajGiros().length) don.forEach((_, c) => { luz[c] = 0x7a30e8; }); const q = ajEncima && don.get(ajEncima.c);
      if(q){ (q.zona || []).forEach(c => { luz[c] = {bomba: 0xf02008, botella: 0xf02008, cepo: 0xff5a00, revive: 0x14b048, bola: 0xf02008}[q.it || q.t]; }); if(q.t === 'bola' || q.it === 'bomba') q.zona.slice(1).forEach(c => { luz[c] = 0xff6a00; }); if(q.trae != null) luz[q.trae] = 0x7a30e8; if(q.fin != null) luz[q.fin] = 0x14b048; if(q.t === 'wallnut'){ AJ.CEL.forEach(c => { if(c !== q.c && AJ.dist(c, q.c) <= AJ.NUEZ && !AJ.obstaculos(G)[c]) luz[c] = 0xff6a00; }); luz[q.c] = 0xffffff; ajProvocaria(q.c).forEach(k => { luz[G.P[k].p] = 0xf02008; bla[k] = {c: 0xff3a14, f: true}; }); } }   // qué va a tocar
      if(don.size && ajSel.arma !== 'embestida'){ /* solo dónde aparece */ }
      else if(ajSel.salta) AJ.saltos(G, ajSel.i).forEach(c => { luz[c] = 0x7a30e8; });
      else if(ajSel.at === p.p) AJ.pasos(G, ajSel.i).forEach((_, c) => { if(c !== p.p && !luz[c]) luz[c] = 0x0aa585; });
      const l = ajArmadas().filter(o => o.c == null), cual = ajEncima && l.find(o => o.b >= 0 && o.b === ajEncima.f), bien = ['curar', 'envion', 'escudo', 'sigilo', 'item'].includes(ajSel.arma);
      const de = i => i === ajSel.i ? ajSel.at : G.P[i].p, tr = cual || l.length === 1 && l[0]; if(tr && tr.trae != null) luz[tr.trae] = 0x7a30e8;   // adónde lo trae la lengua
      if(tr && tr.emp != null) luz[tr.emp] = 0x7a30e8; if(tr && tr.cho >= 0) bla[tr.cho] = {c: 0xff3a14, f: false};   // adónde lo empuja la Embestida, y contra quién
      (cual ? [cual] : l.filter(o => !ajPropia(o))).forEach(o => (cual || o.b < 0 ? o.ob : [o.b]).forEach(i => { luz[de(i)] = bien ? 0x14b048 : 0xf02008; }));
      ajMarcaLejos().forEach(i => { bla[i] = {c: 0xff9a1e, f: false}; });
      // Brillan todos los que se pueden elegir; más fuerte, a los que les pega lo que está bajo el mouse.
      const bri = (i, f) => { bla[i] = {c: bien ? 0x3dff7a : 0xff3a14, f}; }; l.filter(o => !ajPropia(o)).forEach(o => (o.b < 0 ? o.ob : [o.b]).forEach(i => bri(i, false))); if(cual) cual.ob.forEach(i => bri(i, true));
    }
  }
  // Hasta dónde llega lo que se está leyendo: tapa por un momento las otras luces (menos lo que se está por prender).
  if(ajAlc && ajSel && !ajCorre){ Object.keys(luz).forEach(c => { if(luz[c] !== 0xb02408) delete luz[c]; }); AJ.CEL.forEach(c => { if(c !== ajSel.at && AJ.dist(c, ajSel.at) <= ajAlc.n && !AJ.obstaculos(G)[c]) luz[c] = 0x2f7bff; }); }
  // Hasta dónde se mueve el rival que se tocó: solo eso. Si quedó marcado como blanco (en el teléfono espera el ✔), además del rojo.
  const pq = ajPendiente() && ajPend.q, mi = ajCorre ? -1 : ajMirado() >= 0 ? ajMirado() : pq && pq.f >= 0 && G.paso === 'jugar' && G.P[pq.f].e !== G.turno && ajSel && !ajDonde().size ? pq.f : -1;
  if(mi >= 0){ Object.keys(luz).forEach(c => { if(luz[c] !== 0xb02408 && !(pq && luz[c] === 0xf02008)) delete luz[c]; }); AJ.pasos(G, mi).forEach((_, c) => { if(c !== G.P[mi].p && !luz[c]) luz[c] = 0xffc400; }); const z = ajPeligro(mi); z.forEach(c => { if(!luz[c]) luz[c] = z.at.has(c) ? AJ_ROJO : AJ_ROJO_HAB; }); }   // (amarillo, hasta dónde se mueve; rojo, hasta dónde más puede pegar)
  if(ajSel && mi < 0 && !ajCorre && !ajAlc && ajMiTurno() && G.paso === 'jugar' && !ajPendiente() && !ajSel.salta && ajSel.at === G.P[ajSel.i].p && !(ajDonde().size && ajSel.arma !== 'embestida')){ const z = ajPeligro(ajSel.i); z.forEach(c => { if(!luz[c]) luz[c] = z.at.has(c) ? AJ_ROJO_MIO : AJ_ROJO_MIO_HAB; }); }   // el propio elegido: hasta dónde llega a pegar, en un rojizo más suave que el peligro de los rivales (dueño, 2027-01-01)
  if(ajVeZona && mi < 0 && !ajCorre && G.paso === 'jugar'){ const z = ajZonas(G); z.mu.forEach(c => { if(!luz[c]) luz[c] = 0xffc400; }); z.pe.forEach(c => { if(!luz[c]) luz[c] = z.at.has(c) ? AJ_ROJO : AJ_ROJO_HAB; }); }
  { const r = mi >= 0 ? {l: [], cj: []} : ajRecorre(); if(!ajSel || !ajSel.salta) r.l.slice(1).forEach(c => { if(luz[c] !== 0xf02008) luz[c] = 0xffe9a8; }); r.cj.forEach(c => { luz[c] = 0xffb400; }); const ofrece = r.cj.length ? [] : ajOfrece(); ajT.lleva(r.cj.length ? r.cj : ofrece, ofrece.length ? '🎁 ¡La puede juntar!' : ajDudaVa() ? '🎁 ¿La junta?' : ajSel && AJ.esInv(ajP()[ajSel.i]) ? '🎁 ¡Para el Summoner!' : '🎁 ¡Se la lleva!', ofrece.length > 0); ajT.duda(!ajCorre && ajDudaVa()); }   // por dónde pasa, si junta una cajita
  ajT.pintarLuces(luz, G.paso === 'ubicar' && ajMiTurno() && !!ajPone && !ajFaltaBicho() && !ajPendiente()); ajT.blancos(bla); ajT.elegir(ajSel ? ajSel.i : -1); ajT.une(ajSel ? ajSel.i : -1, ajPareja()); const pd = ajPendiente() && ajMiTurno() ? ajPend.q : null; if(pd) ajT.confirma(ajGiros().length ? -1 : pd.f, pd.c, ajGiros().length > 0, ajCel()); else ajT.confirma(ajSel && !ajCorre && !ajManda && ajMiTurno() && G.paso === 'jugar' && (ajSel.at !== G.P[ajSel.i].p || ajUsando()) ? ajSel.i : -1);
}

// ---------- Lo que va encima del tablero ----------
// La cruz del Support, verde con el borde negro (dueño, 2026-12-27): no hay un emoji así, se pinta la letra. Solo en el texto, no adentro de un atributo.
const ajCruz = h => h.replace(/✚(?=[^<>]*(<|$))/g, '<span class="aj-cruz">✚</span>').replace(/🐈‍⬛(?=[^<>]*(<|$))/g, '<span class="aj-gato">🐈‍⬛</span>').replace(/🦌(?=[^<>]*(<|$))/g, '<span class="aj-sum" role="img" aria-label="Summoner"></span>');   // (el gato negro de la Maldición, con un borde claro: sobre lo oscuro no se veía)
const ajHtml = (sel, html) => { html = ajCruz(html); const e = $(sel); if(e.dataset.h !== html){ e.innerHTML = html; e.dataset.h = html; } e.hidden = !html; return e; };
const ajFaltan = () => { const n = AJ.leToca(D).filter(x => !esMia(x)).map(nombreSilla); return n.length > 1 ? n.slice(0, -1).join(', ') + ' o ' + n[n.length - 1] : n[0] || ''; };   // los otros que pueden jugar ahora
const ajQuienes = e => AJ.nombreE(D, e);
// Entre varios, de quién es cada equipo: si lo juega uno solo, con su nombre.
const ajUno = e => { const l = ajPrac() ? [] : AJ.delLado(D, e); return l.length && l.every(s => s.uid === l[0].uid) ? l[0].n : ''; };
const ajTurnoDe = e => ajQuienes(e) + (AJ.eqMesa(D) > 2 && ajUno(e) ? ` (${ajUno(e)})` : '');
const ajNombre = i => `${AJ.icoDe(ajP()[i])} ${AJ.TIPOS[ajP()[i].rol].n}`;
// 💥 El Tiro cargado y el movimiento no van juntos: lo recuerda al elegir el tiro y al estar por moverse con el tiro listo (dueño, 2026-12-31).
function ajOjoTiro(){
  if(!ajSel || !D.aj || D.aj.paso !== 'jugar') return ''; const G = D.aj, p = G.P[ajSel.i], k = AJ.TIPOS[p.rol].sk.findIndex(x => x.t === 'tiro');
  if(k < 0 || p.cd[k] || p.mov || p.gan || p.hizo || !AJ.opciones(G, ajSel.i, p.p).some(o => o.t === 'tiro')) return '';
  return ajSel.arma === 'tiro' && ajSel.at === p.p ? ' 💥 Ojo: con el Tiro cargado no te movés en este turno' : ajSel.at !== p.p ? ' 💥 Ojo: si te movés, en este turno no hay Tiro cargado' : '';
}
function ajEstadoTxt(){
  if(ajExp) return '❓ Tocá lo que quieras y te lo explico';
  if(!ajEs()) return '';
  if(ajFalla) return ajFalla;
  { const i = ajMirado(); if(i >= 0 && !ajCorre){ const p = ajP()[i], n = AJ.TIPOS[p.rol].n; const mv = AJ.pasos(D.aj, i).size > 1, pr = p.prov >= 0 && ajP()[p.prov] && AJ.viva(ajP()[p.prov]) ? AJ.TIPOS[ajP()[p.prov].rol].n : '';
    if(!ajPeligro(i).size) return mv ? `🟡 Hasta dónde puede moverse: ${n}` : `🟡 ${n}: ahora no puede moverse`;
    return (mv ? `${n}: 🟡 se mueve · 🔴 puede pegar` : `${n}: no puede moverse · 🔴 puede pegar`) + (pr ? ` (provocado: solo al ${pr})` : ''); } }
  if(ajPendiente() && ajMiTurno()) return (ajGiros().length ? `↺ ↻ para girarlo, ✔ para ${ajP()[ajSel.i].it === 'botella' ? 'prenderlo' : 'esconderlo'}, ✕ para no` : ajCel() ? '✔ para confirmar, ✕ para no' : '✔ o el mismo botón para confirmar, ✕ para no') + ajOjoTiro();
  const G = D.aj, f = D.fase;
  if(f === 'espera') return ajMando() ? '♟️ Elijan cómo se juega y, cuando estén todos, arrancá' : '⏳ Esperando que arranque la partida';
  if(ajPPT.u) return ajPPT.u.dados ? '🎲 Se tira el dado…' : '✊ Piedra, papel o tijera…';
  if(ajCorre) return D.fase === 'fin' ? '⚔️ …' : '⚔️ Mirá la jugada…';
  if(f === 'fin') return AJ.esEmpate(G) ? '🤝 Empate' : ajPrac() ? G.gana ? `🤖 Ganó ${ajQuienes(G.gana)}` : '🏆 ¡Ganaste!' : G.gana && ajCasa() ? '🍺 Ganó la casa' : `🏆 Ganó ${ajQuienes(G.gana)}`;
  const mira = ajMiro(), yoE = ajMiLado();
  if(G.paso === 'armar'){
    if(ajPrac()) return '♟️ Elegí cómo se juega y empezá';
    if(ajMias().some(s => !s.total)) return '🪙 Poné tu plata y arrancamos';
    const l = AJ.activos(D).filter(s => !s.total).map(s => s.n); return l.length ? `⏳ Falta que ponga${l.length > 1 ? 'n' : ''} ${yJunto(l)}` : '♟️ Ya está: empiecen';
  }
  if(G.paso === 'ppt') return AJ.decide(D) < 0 ? '✊ Piedra, papel o tijera: el que gana elige cómo empezar' : AJ.decide(D) === yoE && !mira ? G.pptUlt.una ? '✊ Te toca elegir lo que queda' : '✊ Ganaste: elegí una de las dos cosas' : `⏳ ${ajMay(ajQuienes(AJ.decide(D)))} elige cómo empezar`;
  const mt = ajEquipo(G.turno), solo = G.turno && ajCasa() || ajSolo(G.turno);
  if(G.paso === 'ubicar') return mt ? `👇 ${solo ? 'Te' : 'Les'} toca: ${ajPone ? !ajPoListo() ? ajFaltaBicho() ? 'elegí el bicho del Summoner' : `elegí el consumible del ${AJ.ROLES[ajPone].n}` : `poné al ${AJ.ROLES[ajPone].n} en una casilla dorada` : solo ? 'elegí un héroe' : 'elijan un héroe'}` : `⏳ Elige su héroe ${ajTurnoDe(G.turno)}`;
  if(ajAfuera()) return `👀 Mirando: juega ${ajTurnoDe(G.turno)}`;
  if(!mt) return `⏳ Juega ${ajTurnoDe(G.turno)}`;
  if(!ajSel && G.sigue >= 0) return ajManejo(G.sigue) ? `👉 Ahora el ${ajBicho()}: tocalo para moverlo` : `⏳ Ahora el ${ajBicho()}: ${nombreSilla(AJ.maneja(D, G.sigue))}`;
  if(G.hecho && !(G.sigue >= 0)){ const b = AJ.bichos(G, G.turno)[0]; if(b != null && (!ajSel || ajSel.at === ajP()[ajSel.i].p && !ajArmadas().length)) return ajManejo(b) ? `👉 Podés jugar también con el ${ajNomBicho(b)}, o terminar` : `⏳ Falta el ${ajNomBicho(b)}: ${nombreSilla(AJ.maneja(D, b))}`; }
  if(!ajSel && G.debe) return ajManejo(G.debe - 1) ? '👉 Ahora, su Summoner: tocalo' : `⏳ Falta el Summoner: ${nombreSilla(AJ.maneja(D, G.debe - 1))}`;
  if(!ajSel && solo) return '👉 Te toca: elegí uno de tus héroes';
  if(!ajSel){ const l = G.P.map((p, i) => i).filter(ajPuede), le = `Le toca ${AJ.aE(D, G.turno)}`;
    return l.some(ajManejo) ? `👉 Mové ${[l.some(i => esMia(G.P[i].de)) && (l.filter(i => esMia(G.P[i].de)).length > 1 ? 'uno de los tuyos' : 'el tuyo'), l.some(i => ajManejo(i) && !esMia(G.P[i].de)) && 'el del equipo'].filter(Boolean).join(' o ')}${ajFaltan() ? `, o juega ${ajFaltan()}` : ''}` : `⏳ ${le}: ${ajFaltan()}`; }
  if(ajSel.at !== G.P[ajSel.i].p && !ajUsando() && ajRecorre().cj.length) return ajDudaVa() ? '🎁 ¿Junta la cajita o va por otro lado?' : '🎁 Se lleva la cajita: ✔ para confirmar, ✕ para volver';
  if(G.P[ajSel.i].nue) return '🎁 ¿Juntás la cajita?';
  if(ajSel.salta) return '👆 Tocá adónde va';
  if(ajSel.arma === 'invocar' && !ajSel.salta && !ajSel.bi && !ajBi(ajSel.i) && ajArmadas().length) return '🐾 Elegí qué bicho invocás';
  if(ajUsando() && ajSel.arma !== 'item') return '✔ para usarlo, ✕ para no';
  if(ajSel.arma === 'item' && ajArmadas().length){ const it = G.P[ajSel.i].it; return ajDonde().size ? `👆 ${{bomba: 'Tocá dónde cae la bomba: 2 ahí y 1 a los de al lado', botella: 'Tocá dónde se rompe la botella', cepo: 'Tocá dónde escondés el cepo: ocupa tres casillas juntas', revive: 'Tocá al caído que querés levantar', gancho: 'Tocá qué engancha: un obstáculo o un héroe'}[it]}` : it === 'antidoto' || it === 'ojo' ? it === 'antidoto' ? '👆 Tocá a quién se la tira' : '👆 Tocá a quién se lo da' : '✔ para usarlo, ✕ para no'; }
  if(ajMarcaLejos().length && !ajArmadas().length) return '🧴 Los marcados lo necesitan, pero están lejos: acercate';
  if(ajSel.arma === 'embestida' && ajDonde().size) return `👆 Tocá ${ajArmadas().some(o => o.b >= 0) ? 'al rival que embiste, o ' : ''}hasta dónde corre (violeta)${G.P[ajSel.i].hizo ? '' : G.P[ajSel.i].mov || ajSel.at !== G.P[ajSel.i].p ? '. Con eso termina' : ': si no pega, le queda el ataque'}`;
  if(ajDonde().size) return `👆 Tocá dónde ${ajSel.arma === 'bola' ? 'cae la Bola de fuego: 2 ahí, 1 a los de al lado, y queda prendido' : ajSel.arma === 'wallnut' ? 'plantás la nuez' : 'aparece el ' + AJ.TIPOS[ajSel.bi || 'avispon'].n.toLowerCase()}`;
  if(AJ.esInv(G.P[ajSel.i]) && !G.P[ajSel.i].hizo && ajSel.at === G.P[ajSel.i].p) return `👆 Ahora el ${ajBicho()}: tocá una casilla verde, o a ${ajSel.arma === 'lengua' ? 'quién traés con la lengua' : 'quién le pega'}`;
  if(G.P[ajSel.i].hizo && G.P[ajSel.i].mov) return `🎒 Te queda ${AJ.ITEMS[G.P[ajSel.i].it] ? AJ.ITEMS[G.P[ajSel.i].it].n : 'el consumible'}: usalo, o terminá el turno`;
  if(G.P[ajSel.i].hizo) return ajSel.at === G.P[ajSel.i].p ? '👣 Ya usó la acción: te queda el movimiento' : '✔ para quedarte ahí, ✕ para volver';
  return (ajArmadas().some(o => !ajPropia(o)) ? `👆 Tocá el blanco${G.P[ajSel.i].mov ? '' : ', o una casilla verde para moverte'}` : ajSel.at === G.P[ajSel.i].p && !G.P[ajSel.i].mov ? '👣 Tocá una casilla verde para moverte' : G.P[ajSel.i].mov ? 'Ya usó el movimiento: te queda la acción' : '✔ para quedarte ahí, ✕ para volver') + ajOjoTiro();
}
const ajSkTxt = s => `<b>${s.ico} ${s.n}</b> ${s.txt} <i>${s.alc > 1 ? `🏹 ${s.alc} · ` : ''}${s.esp ? 'espera ' + s.esp : 'sin espera'}</i>`;
const ajSkills = (r, bi) => `<span class="aj-sks">${AJ.ROLES[r].sk.map(s => bi ? AJ.skDe(bi, s) : s).map(s => `<span>${ajSkTxt(s)}</span>`).join('')}</span>`;
// Con qué bicho va el Summoner: tres tarjetitas.
const ajBichosHtml = (bi, e) => `<div class="aj-bichos"><b>¿Con quién va el Summoner?</b><div>${AJ.BICHOS.map(b => { const R = AJ.TIPOS[b]; return `<button type="button" class="aj-bicho${bi === b ? ' va' : ''}" data-aj-bicho="${b}">${ajT ? `<img src="${ajT.retrato(b, e)}" alt="">` : `<span class="aj-ico">${R.ico}</span>`}<span><b>${R.n}</b><small>❤️ ${R.v} · 👣 ${R.m} · ⚔️ ${R.a}</small><small>${R.txt}${R.sk.map(x => ` ${x.txt} 🏹 ${x.alc}`).join('')}</small></span></button>`; }).join('')}</div></div>`;
const ajItRgo = t => t.solo ? 'se usa solo' : t.alc > 1 ? `🏹 ${t.alc}` : t.alc ? '✊ al lado' : 'sobre sí';   // hasta dónde llega, con los mismos signos que en la partida (dueño, 2026-12-27)
// ---------- Elegir y poner un héroe (dueño, 2026-12-27: «el primero en poner un héroe pone el token, configura con lo que sea, y el siguiente, viendo un token, decide cuál pone») ----------
const ajPuse = () => AJ.puestos(D.aj, D.aj.turno);
// Con qué va el que se está por poner: viene con uno de los que le rinden (⭐), al azar y sin repetir en el equipo, y se cambia desde su botón, que brilla (dueño, 2026-12-30: abrir la lista sola era «demasiada información»; del 2026-12-28 al 30 había que elegirlo sí o sí).
// `da`: lo que le queda al compañero, si se elige el que lleva él. `paso`: 'bi' o 'it'. Cambiar de héroe empieza de nuevo.
// El bicho del Summoner no viene elegido: son tres, y al tocarlo se abren los tres botones (dueño, 2026-12-30). Elegido uno, se pliegan y queda para cambiarlo.
const ajFaltaBicho = () => false;   // (el bicho ya no se elige al poner al Summoner)
// 🐾 Los tres bichos, al tocar Invocar (dueño, 2027-01-02: se elige en el momento, y al volver a invocar puede ser otro).
const ajTresHtml = e => `<div class="aj-tres"><b>¿Qué bicho invocás?</b><div>${AJ.BICHOS.map(b => { const R = AJ.TIPOS[b]; return `<button type="button" class="aj-uno3" data-aj-bicho="${b}">${ajT ? `<img src="${ajT.retrato(b, e)}" alt="">` : `<span class="aj-ico">${R.ico}</span>`}<b>${R.n}</b><span>❤️ ${R.v} 👣 ${R.m} ⚔️ ${R.a}</span><small>${R.corto}</small></button>`; }).join('')}</div><button type="button" class="mini" data-aj-acc="invocar">✖ Cancelar</button></div>`;
function ajPoAhora(){ const k = D.mano + '|' + D.aj.P.length, r = ajPone; if(ajPo.k !== k || ajPo.r !== r) ajPo = {k, r, it: '', da: '', bi: '', paso: 'it', ...(r ? {it: AJ.itemDe(r, ajPuse().map(p => p.it)), ...(ajGuia.va() ? AjedrezTutorial.PONE.trae : {})} : {})}; return {it: ajPo.it, da: ajPo.da, bi: ajPo.bi}; }
// Lo que se está eligiendo en la ficha abierta: lo del que se va a poner (`ajPo`) o, para cambiarle el consumible a uno ya puesto, `ajCam` ({k, i, it, da, paso}). `ajOtro`: el compañero que lleva el elegido; hay que decir qué le queda a él (dueño, 2026-12-30: se lo cambiaba sola).
const ajCamVa = () => !!ajCam && ajCam.k === D.mano + '|' + D.aj.P.length && !!D.aj.P[ajCam.i];
const ajEd = () => { if(ajCamVa()) return ajCam; ajCam = null; ajPoAhora(); return ajPo; };
const ajOtros = () => { const l = ajPuse(); return ajCamVa() ? l.filter(p => p !== D.aj.P[ajCam.i]) : l; };
const ajOtro = () => { const x = ajEd(); return x.it ? ajOtros().find(p => p.it === x.it) : null; };
function ajCambia(i){ const p = ajP()[i]; if(!p || !p.it) return; ajSoltarPend(); ajCam = {k: D.mano + '|' + D.aj.P.length, i, it: p.it, da: '', paso: 'it'}; ajEquipa = true; ajPintarTablero(); ajPintarHud(); $('#aj-centro').scrollTop = 0; }
const ajPoListo = () => { const o = ajPoAhora(); return !!ajPone && !!o.it && (!!o.da || !ajPuse().some(p => p.it === o.it)); };
// Cuál de mis sillas lo pone: una a la que le falte el suyo.
const ajQuienPone = () => { const e = D.aj.turno, m = ajMias().filter(s => AJ.lado(D, s) === e); return e && ajCasa() || !m.length ? '' : (m.find(s => AJ.falta1(D, e, s.id)) || m[0]).id; };
// De quién va a ser, si en el equipo son varios.
function ajDeQuien(){ const e = D.aj.turno; if(e && ajCasa() || ajSolo(e)) return ''; const q = AJ.esDe(D, e, ajQuienPone()); return !q ? 'Este es del equipo.' : esMia(q) ? 'Este es el tuyo.' : `Ya pusiste lo tuyo: le toca a ${nombreSilla(q)}. Si no está, ponelo vos.`; }
// La ficha del elegido, con lo que hay que elegir en este paso: el bicho (solo el Summoner) o el consumible.
function ajEquipaHtml(){
  const o = ajEd(), cam = o === ajCam, otro = ajOtro(), da = o.paso === 'da' && !!otro, e = D.aj.turno, r = da ? otro.rol : cam ? D.aj.P[o.i].rol : ajPone, R = AJ.ROLES[r], su = r === 'summoner', bi = o.paso === 'bi', va = da ? o.da : o.it, I = AJ.ITEMS[va], van = AJ.buenos(r), l = da ? ajOtros().filter(p => p !== otro) : ajOtros(), suBi = da ? otro.bi : cam ? D.aj.P[o.i].bi : o.bi, nom = x => AJ.ROLES[x].n, quien = cam ? D.aj.P[o.i].rol : ajPone;
  const items = () => `<div class="aj-items">${da ? `<b>🔁 ¿Con qué se queda el ${R.n}?</b> <small>${AJ.ITEMS[o.it].ico} ${AJ.ITEMS[o.it].n} pasa a ser del ${nom(quien)}. ⭐: le va bien al ${R.n}.</small>` : `<b>🎒 ¿Qué consumible lleva?</b> <small>Se usa una vez, en su turno y sin gastar la acción. El rival no lo ve. ⭐: le va bien a este héroe.</small><button type="button" class="mini aj-azar" data-aj="azarit" title="Más seguido los que le van bien, pero puede salir cualquiera">🎲 Al azar</button>`}
    <div class="aj-it-l">${Object.entries(AJ.ITEMS).filter(([k]) => !da || k !== o.it && !l.some(p => p.it === k)).map(([k, x]) => { const de = l.find(p => p.it === k); return `<button type="button" class="mini${k === va ? ' va' : de ? ' ocupa' : ''}" data-aj-item="${k}" aria-pressed="${k === va}" title="${esc(x.txt)}">${van.includes(k) ? '⭐ ' : ''}${x.ico} ${x.n} <em>${ajItRgo(x)}</em>${de ? ` <span>${AJ.ROLES[de.rol].n}</span>` : ''}</button>`; }).join('')}</div></div>`;
  return `<div class="aj-eq-cab">${ajT ? `<img src="${ajT.retrato(r, e, su ? suBi : '')}" alt="">` : ''}<div><b>${R.n}</b><span class="aj-num4"><span>❤️ ${R.v}</span><span>👣 ${R.m}</span><span>⚔️ ${R.a}</span><span>${R.r > 1 ? '🏹 ' + R.r : '✊ al lado'}</span></span></div></div>
    ${da || cam ? '' : `<div class="aj-pasos">${[['Héroe'], ['Consumible', 'it'], ['Al tablero']].map(([n, k], i) => `<span class="${k === o.paso ? 'va' : !i || k === 'bi' && o.bi ? 'ya' : ''}">${i + 1}. ${n}</span>`).join('')}</div>`}
    ${ajSkills(r, su ? suBi : '')}${bi ? ajBichosHtml(o.bi, e) : items()}
    <div class="aj-pie">${bi ? '' : `<p class="aj-it-que">${I ? `<b>${I.ico} ${I.n}</b> <em>${ajItRgo(I)}</em> ${I.txt}` : 'Tocá uno para ver qué hace.'}</p>${otro && !da ? `<div class="aj-it-cambio">🔁 Lo lleva el ${nom(otro.rol)}. Si se lo sacás, elegís con qué se queda él.</div>` : ''}`}<button type="button" class="mini" data-aj="atras">‹ ${da || cam || bi ? 'Volver' : su && !bi ? 'Cambiar el bicho' : 'Elegir otro héroe'}</button>${bi ? '' : `<button type="button" class="prin" data-aj="equipado" ${I ? '' : 'disabled'}>${!I ? 'Elegí un consumible' : otro && !da ? `Seguir: elegir el del ${nom(otro.rol)} ›` : cam ? '✔ Listo' : '✔ Listo, a ponerlo'}</button>`}</div>`;
}
// Abajo, en el turno de poner: las ocho clases (apagadas, las que ya están en el equipo) y con qué va la elegida.
const ajLlevaHtml = (que, x, mas) => `<button type="button" class="mini aj-lleva" data-aj="${que}"><span>${x.ico} ${x.n}</span><em class="${ajPo.vio ? '' : 'brilla'}">${mas}</em></button>`;
// El cartel sobre el mapa, arriba de la zona dorada, sin manito: parecía señalar una casilla en particular (dueño, 2026-12-30: elegido el héroe quedaba «el mapa pelado»). Sigue a la cámara mientras está.
let ajCartelVa = false;
function ajCartelPone(){
  let e = $('#aj-cartel'); const va = () => !!D && !!D.aj && ajEs() && !!ajT && AJ.ubicando(D) && ajMiTurno() && !!ajPone && !ajFaltaBicho() && !ajEquipa && !ajPendiente() && !ajGuia.va();
  if(!va()){ if(e) e.hidden = true; return; } if(!e){ e = document.createElement('div'); e.id = 'aj-cartel'; e.setAttribute('role', 'status'); $('#tablero').appendChild(e); }
  const h = `<b>Tocá una casilla dorada</b><span>para dejar ahí a tu ${AJ.ROLES[ajPone].n}</span>`; if(e.dataset.h !== h){ e.dataset.h = h; e.innerHTML = h; e.hidden = true; void e.offsetWidth; } e.hidden = false; if(ajCartelVa) return;   // (se muestra unos segundos y se va solo: quedaba encima de las casillas doradas; dueño, 2027-01-01. Al elegir otro héroe vuelve a salir) ajCartelVa = true;
  const sigue = () => { if(!va()){ ajCartelVa = false; e.hidden = true; return; } const G = D.aj, T = $('#tablero').getBoundingClientRect(), l = AJ.zona(G.turno, AJ.cuantosEq(G)).filter(c => !AJ.obstaculos(G)[c] && !G.P.some(p => p.p === c)).map(c => ajT.pantalla(c)); if(l.length){ const w = e.offsetWidth / 2 + 6, x = l.reduce((s, q) => s + q.x, 0) / l.length - T.left, y = Math.min(...l.map(q => q.y)) - T.top; e.style.transform = `translate(${Math.max(w, Math.min(T.width - w, x)).toFixed(0)}px,${Math.max(e.offsetHeight + 60, y - 44).toFixed(0)}px) translate(-50%,-100%)`; } requestAnimationFrame(sigue); };
  sigue();
}
// Al elegir un héroe, la fila de los héroes sube deslizándose para dejarles lugar a sus datos y al ítem, y el botón del ítem late tres veces, para que se note que ahí se cambia (dueño, 2026-12-30: subía «en un solo fotograma»).
// Se llama antes de pintar los botones; lo que devuelve, después.
let ajLatio = '';
function ajDesliza(){
  const fila = () => $('#aj-barra .aj-mano.ocho'), f0 = fila(), y0 = f0 ? f0.getBoundingClientRect().top : null;
  return () => {
    const f = fila(), quien = f && ajPone ? [D.mano, D.aj.P.length, ajPone, ajPoAhora().bi].join('|') : '', nuevo = quien && quien !== ajLatio; if(!f){ return; } ajLatio = quien; if(sinMovimiento() || !f.animate) return;
    const dy = y0 == null ? 0 : y0 - f.getBoundingClientRect().top;
    if(Math.abs(dy) > 2) [...$('#aj-barra').children].forEach(x => { if(x.matches('.aj-elegido,.aj-accs')) x.animate([{opacity: 0, transform: 'translateY(34px)'}, {opacity: 1, transform: 'none'}], {duration: 460, easing: 'cubic-bezier(.22,.8,.3,1)'}); else x.animate([{transform: `translateY(${dy}px)`}, {transform: 'none'}], {duration: 460, easing: 'cubic-bezier(.22,.8,.3,1)'}); });
    if(nuevo) document.querySelectorAll('#aj-barra .aj-uno3').forEach((x, i) => x.animate([{transform: 'scale(.6)', opacity: 0}, {transform: 'scale(1.08)', opacity: 1, offset: .7}, {transform: 'none', opacity: 1}], {duration: 380, delay: 120 + i * 110, easing: 'ease-out', fill: 'backwards'}));
    const it = nuevo && $('#aj-barra [data-aj=equipar]'); if(it) it.animate([{transform: 'scale(1)'}, {transform: 'scale(1.16)'}, {transform: 'scale(1)'}], {duration: 620, iterations: 3, easing: 'ease-in-out', delay: Math.abs(dy) > 2 ? 200 : 0});
  };
}
function ajEligeHtml(){
  const e = D.aj.turno, ya = ajPuse(), o = ajPoAhora(), R = ajPone && AJ.ROLES[ajPone], I = AJ.ITEMS[o.it], de = ajDeQuien(), listo = ajPoListo();
  return `<div class="aj-mano ocho">${Object.keys(AJ.ROLES).map(r => { const X = AJ.ROLES[r], no = ya.some(p => p.rol === r); return `<button type="button" class="aj-clase${r === ajPone ? ' va' : ''}" data-aj-poner="${r}" ${no ? 'disabled title="Ya está en el equipo"' : `title="❤️ ${X.v} · 👣 ${X.m} · ⚔️ ${X.a} · ${X.r > 1 ? '🏹 ' + X.r : 'al lado'}"`}>${ajT ? `<img src="${ajT.retrato(r, e, r === 'summoner' ? o.bi : '')}" alt="">` : `<span class="aj-ico">${X.ico}</span>`}<b>${X.n}</b></button>`; }).join('')}</div>
    ${ajPendiente() ? '' : `<div class="aj-yapuse">${!ya.length || ajGuia.va() ? '' : `<span>Ya puestos (tocá para cambiarles el ítem):</span>${ya.map(p => `<button type="button" class="mini" data-aj-itcam="${D.aj.P.indexOf(p)}">${AJ.ROLES[p.rol].n} · ${p.it ? `${AJ.ITEMS[p.it].ico} ${AJ.ITEMS[p.it].n}` : '🎒 nada'} <b>✎</b></button>`).join('')}`}<button type="button" class="mini aj-azar" data-aj="azar" title="Un héroe y su consumible, mirando lo que ya hay en el tablero">🎲 ${ajPo.azar && listo ? 'Otro al azar' : 'Elegir uno al azar'}</button></div>`}
    ${ajPendiente() ? `<div class="aj-accs">${ajOkHtml('ponerlo acá')}</div>` : `${R ? `<div class="aj-elegido"><span class="aj-num4"><b>${R.n}</b><span>❤️ ${R.v}</span><span>👣 ${R.m}</span><span>⚔️ ${R.a}</span><span>${R.r > 1 ? '🏹 ' + R.r : '✊ al lado'}</span></span>${ajFaltaBicho() ? ajTresHtml(e) : `${ajLlevaHtml('equipar', I, 'Más ítems')}`}</div>` : ''}<div class="aj-nota">${de ? esc(de) + ' ' : ''}${R ? listo ? `${ajPo.azar ? `${I.ico} <b>${I.n}:</b> ${I.txt}` : ''}` : ajFaltaBicho() ? '' : 'Falta elegir con qué va.' : 'Mirá lo que hay en el tablero y elegí cuál ponés.'}</div>`}`;
}
function ajMapasHtml(){
  const v = AJ.armando(D) ? D.aj.mapa : D.ajMapa, l = Object.entries(AJ.MAPAS).map(([k, m]) => [`data-aj-mapa="${k}"`, `<i>${m.ico}</i>${ajMay(m.n.split(' ')[1])}`, v === k, false, m.dice]);
  if(!AJ.armando(D)) l.push(['data-aj-mapa="azar"', '<i>🎲</i>Al azar', v === 'azar', false, 'Se sortea al empezar']);
  return ajBotones('🗺️ Mapa', l, 'mapa', {dice: AJ.MAPAS[v] ? `<b>${AJ.MAPAS[v].n}:</b> ${ajMin(AJ.MAPAS[v].dice.replace(/ \((.*?)\)/g, '').replace('; ', ', '))}.` : 'Se sortea entre los tres.', clase: 'mapas'});
}
// Uno o dos héroes por jugador, contra la casa.
const ajPorHtml = () => ajBotones('♟️ Héroes por jugador', [1, 2].map(k => [`data-aj-por="${k}"`, k === 1 ? 'Uno' : 'Dos', AJ.por(D) === k, k === 2 && !AJ.puedenDos(D), k === 2 && !AJ.puedenDos(D) ? 'Las clases son ocho: dos por jugador alcanza hasta cuatro jugadores' : '']), 'her');
// ---------- Cómo se juega: quién contra quién, si es por plata y dónde (T16, dueño, 2026-12-26) ----------
// El «?» (dueño, 2026-12-27: «para que alguien que lo juega por primera vez entienda»): abre y cierra la explicación, abajo de los botones. Uno a la vez.
let ajAyuda = '';
const AJ_AYUDA = {
  dif: () => `🤖 <b>Qué tan bien juega la compu.</b> ${Object.values(AJ.DIFICULTADES).map(x => `<br><b>${x.n}:</b> ${ajMin(x.txt)}`).join('')}`,
  mapa: () => `🗺️ <b>Dónde se juega.</b> Las reglas son las mismas en los tres: cambia lo que hay en el camino.${Object.values(AJ.MAPAS).map(x => `<br><b>${x.ico} ${x.n}:</b> ${ajMin(x.dice)}.`).join('')}<br>En la taberna se puede quemar todo; en el bosque, los árboles y las plantas; en el templo, nada.`,
  her: () => `♟️ <b>Cuántos héroes maneja ${ajCasa() ? 'cada jugador' : 'cada equipo'}.</b> Se eligen al empezar, entre ocho, y cada uno hace algo distinto. En cada turno juega uno solo. Con más héroes la partida es más larga y el tablero más grande. Para aprender, tres.`,
  modo: () => `⚔️ <b>Quién juega contra quién.</b>${(DUELO ? ['duelo', 'equipos'] : ['casa', 'duelo', 'equipos']).map(x => `<br><b>${AJ.MODOS[x].ico} ${AJ.MODOS[x].n}:</b> ${ajMin(AJ.MODOS[x].txt)}`).join('')}`,
  plata: () => '🪙 <b>Si se juega por monedas del personaje.</b> Amistoso: nadie pone nada. Por plata: se pone antes de empezar, y se la llevan los que ganan.',
  fuego: () => `🔥 <b>El tablero se prende fuego</b> de afuera hacia adentro, para que la partida no se haga eterna: cada dos rondas avanza un anillo. El que empieza la ronda parado en el fuego pierde 2 de vida. ${AJ.ritmo(D.ajFuego) === 'no' ? 'Está apagado: se juega sin apuro.' : `${AJ.FUEGOS[AJ.ritmo(D.ajFuego)].n}: ${ajFuegoTxt(AJ.ritmo(D.ajFuego)).toLowerCase()}.`} Una ronda es cuando ya jugaron todos los héroes.`,
  reloj: () => '⏱ <b>Cuánto tiempo hay para cada turno.</b> Si se acaba no se pierde el turno: se sigue jugando, pero el incendio se adelanta una ronda. Por eso, con el incendio apagado no hay reloj. Para aprender, mejor sin reloj.',
  eq: () => `👥 <b>Cuántos equipos hay en el mapa.</b> Con más de dos, es todos contra todos: ${ajPrac() ? 'vos y cada compu, por su lado' : 'cada equipo por su lado, y cada uno puede ser de una sola persona o de varias'}.${ajPrac() ? '' : ' Si es amistoso, a los equipos que queden vacíos los maneja la compu.'} Gana el último en pie. El turno da la vuelta siempre en el mismo orden, y el mapa se agranda con cada equipo. Hasta ${AJ.TOPE[AJ.eqMesa(D)]} héroes cada uno con ${AJ.eqMesa(D)} equipos.`,
  obs: () => '🪨 <b>Cuántas cosas hay en el camino</b>: barriles, árboles, columnas… Lo alto tapa el paso y el tiro; lo bajo, solo el paso. Con pocos, mandan los que pegan de lejos; con muchos, los que pegan de cerca llegan mejor. Se reparten al azar en cada partida, iguales para todos los equipos.',
  cajas: () => '🎁 <b>Caen en paracaídas</b> en el medio del tablero: la primera en la ronda 3. Pocas: una cada tres rondas. Normal: cada dos. Muchas: todas las rondas. Una ronda antes se ve la sombra donde va a caer. El héroe que la pisa, aunque sea de paso, se lleva un consumible al azar, y lo puede usar en ese mismo turno. Pero ojo: una de cada cinco es una <b>caja trampa</b>, que no trae nada y saca 1 de vida.'
};
const ajPregunta = k => k ? `<button type="button" class="aj-ayuda${ajAyuda === k ? ' va' : ''}" data-aj-ayuda="${k}" aria-expanded="${ajAyuda === k}" aria-label="Qué es">?</button>` : '', ajExplica = k => k && ajAyuda === k ? `<div class="aj-explica">${AJ_AYUDA[k]()}</div>` : '';
const ajMin = s => s.charAt(0).toLowerCase() + s.slice(1);
// Una sección del menú (dueño, 2026-12-28: «más ordenado, pensándolo en alguien que nunca jugó»): el título con su «?», los botones en fila pareja y, abajo, qué quiere decir lo que está elegido. Entre una y otra, una línea de puntos.
// l: [atributo, texto, elegido, apagado, ayuda]. o: {dice: qué quiere decir, col: cuántos por renglón}
const ajBotones = (tit, l, ay, o = {}) => `<section class="aj-sec ${o.clase || ''}"><h4>${tit}${ajPregunta(ay)}</h4>${ajExplica(ay)}<div class="aj-por" style="--col:${o.col || l.length}">${l.map(([at, txt, va, no, ayuda]) => `<button type="button" class="mini${va ? ' va' : ''}" ${at} aria-pressed="${!!va}" ${no ? 'disabled' : ''} title="${esc(ayuda || '')}">${txt}</button>`).join('')}</div>${o.dice ? `<p>${o.dice}</p>` : ''}</section>`;
const ajGrupo = (tit, ...l) => `<div class="aj-secs"><h3>${tit}</h3>${l.join('')}</div>`;
const ajFichasHtml = () => { const m = AJ.minFichas(D), v = AJ.cuantas(D), n = AJ.eqMesa(D); return ajBotones(n > 2 || !ajPrac() ? '♟️ Héroes por equipo' : '♟️ Héroes', Array.from({length: AJ.maxFichas(D) - (n > 2 ? 1 : 2)}, (_, k) => k + (n > 2 ? 2 : 3)).map(k => [`data-aj-fichas="${k}"`, k, v === k, k < m, k < m ? 'Son más jugadores que eso' : '']), 'her', {dice: `${v} de cada equipo. Los elegís después, al ponerlos en el tablero.`}); };
// Cuántos equipos (dueño, 2026-12-27: «hasta 6»): vos y una compu por cada uno de más, todos contra todos.
const ajEqDice = k => !ajPrac() ? k === 2 ? 'Dos bandos: uno contra uno, dos contra dos, tres contra tres…' : `${k} equipos, todos contra todos.` : k === 2 ? 'Vos contra una compu.' : `Vos contra ${k - 1} compus, todos contra todos.`;
const ajEqHtml = () => ajBotones('👥 Equipos', Array.from({length: AJ.EQMAX - 1}, (_, k) => k + 2).map(k => [`data-aj-eq="${k}"`, k, AJ.eqMesa(D) === k, false, ajEqDice(k)]), 'eq', {dice: ajEqDice(AJ.eqMesa(D))});
const ajFuegoTxt = k => k === 'no' ? AJ.FUEGOS.no.txt : `Con tres héroes por lado, el borde se prende en la ronda ${AJ.FUEGOS[k].desde}; una más tarde por cada héroe extra`;
const ajFuegoHtml = () => { const v = AJ.ritmo(D.ajFuego); return ajBotones('🔥 Incendio', Object.keys(AJ.FUEGOS).map(k => [`data-aj-fuego="${k}"`, AJ.FUEGOS[k].n, v === k, false, ajFuegoTxt(k)]), 'fuego', {dice: v === 'no' ? 'El tablero no se quema: se juega hasta que cae un equipo.' : `El borde se prende en la ronda ${AJ.FUEGOS[v].desde + Math.max(0, AJ.cuantas(D) - 3) + AJ.eqMesa(D) - 2}, y el fuego avanza hacia el medio.`}); };
const ajObsHtml = () => ajBotones('🪨 Obstáculos', Object.entries(AJ.OBSTACULOS).map(([k, x]) => [`data-aj-obs="${k}"`, k === 'no' ? 'Ninguno' : x.n, AJ.densidad(D.ajObs) === k, false, x.txt]), 'obs', {dice: AJ.OBSTACULOS[AJ.densidad(D.ajObs)].txt});
const ajCajasHtml = () => ajBotones('🎁 Cajitas sorpresa', Object.entries(AJ.CAJAS).map(([k, x]) => [`data-aj-cajas="${k}"`, k === 'no' ? 'Ninguna' : x.n, AJ.ritmoCajas(D.ajCajas) === k, false, x.txt]), 'cajas', {dice: {no: 'No cae ninguna.', pocas: 'Cae una cada tres rondas.', normal: 'Cae una cada dos rondas.', muchas: 'Cae una en cada ronda.'}[AJ.ritmoCajas(D.ajCajas)]});
// Lo de la práctica (dueño, 2026-12-27: «el jugador elige toda la configuración»): la dificultad y el reloj.
const ajDifHtml = () => { const v = AJ.DIFICULTADES[AJ.dificultad(D)]; return ajBotones('🤖 Dificultad de la compu', Object.entries(AJ.DIFICULTADES).map(([k, x]) => [`data-aj-dif="${k}"`, x.n, AJ.dificultad(D) === k, false, x.txt]), 'dif', {dice: `<b>${v.n}:</b> ${ajMin(v.txt)}`}); };
const ajTiempoHtml = () => { const no = AJ.ritmo(D.ajFuego) === 'no', r = AJ.conReloj(D); return ajBotones('⏱ Reloj por turno', [['data-aj-tiempo="0"', 'Sin', !r, false, 'Sin reloj'], ...AJ.SEGUNDOS.map(n => [`data-aj-tiempo="${n}"`, n + ' s', r && AJ.segundos(D) === n, no, no ? 'Sin incendio no hay reloj' : 'Si se acaba, el incendio se adelanta una ronda'])], 'reloj', {clase: 'chicos', dice: no ? 'Con el incendio apagado no hay reloj.' : r ? `${AJ.segundos(D)} segundos. Si se acaban, el incendio se adelanta una ronda.` : 'Sin reloj: cada uno piensa lo que quiera.'}); };
const ajComoTxt = () => ajPrac() ? AJ.MODOS.practica.txt : `${AJ.MODOS[AJ.modo(D)].txt} ${SITIO ? '' : ajLibre() ? 'Amistoso: nadie pone plata.' : ajCasa() ? 'Cada uno pone lo que quiere, y la casa otro tanto.' : `Cada uno pone ${AJ.monto(D)}: los que ganan se reparten lo de los que pierden.`}`;
const ajVacio = () => `<span class="aj-vacio">${AJ.hayCompu(D) ? '🤖 la compu, si no entra nadie' : 'falta alguien'}</span>`;
function ajLadosHtml(){   // quién está de cada lado, antes de empezar
  const l = D.sillas.filter(s => !s.sale), m = ajMando();
  if(AJ.eqMesa(D) > 2) return `<div class="aj-bandos varios">${Array.from({length: AJ.eqMesa(D)}, (_, e) => `<div class="aj-bando e${e}"><b>${AJ.COLOR[e].ico} ${ajMay(AJ.COLOR[e].m)}</b>${l.filter(s => AJ.lado(D, s) === e).map(s => `<span>${esc(s.n)}${m || esMia(s.id) ? ` <select data-aj-lado-a="${esc(s.id)}" aria-label="En qué equipo va ${esc(s.n)}">${Array.from({length: AJ.eqMesa(D)}, (_, x) => `<option value="${x}"${x === e ? ' selected' : ''}>${AJ.COLOR[x].ico} ${ajMay(AJ.COLOR[x].m)}</option>`).join('')}</select>` : ''}</span>`).join('') || ajVacio()}</div>`).join('')}</div>`;
  return `<div class="aj-bandos">${[0, 1].map(e => `<div class="aj-bando e${e}"><b>${AJ.modo(D) === 'duelo' ? e ? 'Del otro' : 'De un lado' : ajMay(ajQuienes(e))}</b>${l.filter(s => AJ.lado(D, s) === e).map(s => `<span>${esc(s.n)}${m || esMia(s.id) ? ` <button type="button" class="mini" data-aj-lado="${esc(s.id)}" title="Pasar al otro lado">⇄</button>` : ''}</span>`).join('') || ajVacio()}</div>`).join('<i>contra</i>')}</div>`;
}
const ajTableroYReglas = () => ajGrupo('El tablero', ajMapasHtml(), ajObsHtml()) + ajGrupo('Lo que pasa durante la partida', ajFuegoHtml(), ajTiempoHtml(), ajCajasHtml());
function ajEsperaHtml(){
  const m = ajMando(), k = AJ.modo(D), pe = AJ.puedeEmpezar(D);
  let h = `<div class="aj-cab"><b>♟️ ${AJ_NOMBRE}</b><span>${ajComoTxt()}</span></div>`;
  // En el teléfono el panel está escondido detrás del ⚙: sentarse va también acá (2026-12-26).
  const sen = ajCel() || DUELO ? ajSentarHtml(misFichas.filter(f => !D.sillas.some(s => s.tipo === 'pj' && s.fichaId === f.id))).replace('id="btn-sentar"', 'data-aj-traer') : ''; if(sen) h += `<div class="aj-sentate">${sen}</div>`;
  if(DUELO && mios().length && !(k === 'duelo' && D.sillas.filter(s => !s.sale).length >= 2)) h += dueloInvitaHtml();
  if(m){
    let q = ajBotones('⚔️ ¿Quién contra quién?', (DUELO ? ['duelo', 'equipos'] : ['casa', 'duelo', 'equipos']).map(x => [`data-aj-modo="${x}"`, `${AJ.MODOS[x].ico} ${AJ.MODOS[x].n}`, x === k, false, AJ.MODOS[x].txt]), 'modo', {dice: AJ.MODOS[k].txt})
      + (DUELO ? '' : ajBotones('🪙 ¿Por plata?', [['data-aj-plata="0"', '🤝 Amistoso', ajLibre()], ['data-aj-plata="1"', '🪙 Por plata', !ajLibre()]], 'plata'));
    if(!ajLibre() && AJ.dos(D)) q += `<div class="aj-por suelto"><span>Cada uno pone</span><button type="button" class="mini" data-aj-cada="-5">−5</button><button type="button" class="mini" data-aj-cada="-1">−</button><b class="aj-monto">${AJ.monto(D)}</b><button type="button" class="mini" data-aj-cada="1">+</button><button type="button" class="mini" data-aj-cada="5">+5</button></div>`;
    if(ajCasa()) q += ajPorHtml();
    if(AJ.dos(D)) q += (k === 'equipos' ? ajEqHtml() : '') + ajFichasHtml() + (AJ.hayCompu(D) ? ajDifHtml() : '');
    h += ajGrupo('Quiénes juegan', q) + ajTableroYReglas();
  }
  if(AJ.dos(D)) h += ajLadosHtml();
  if(!D.sillas.length && !sen) h += `<div class="aj-tit">${soyGM && ajCasa() ? 'Los jugadores se sientan desde el 🍺 del mapa.' : 'Siéntense desde el panel de la derecha.'}</div>`;
  if(m) h += `<div class="aj-pie"><button type="button" class="prin" data-aj="otra" ${pe.error ? 'disabled' : ''}>♟️ Arrancar la partida</button>${pe.error && D.sillas.length ? `<span>${esc(pe.error)}</span>` : ''}</div>`;
  if(!soyGM && (ajCasa() || !ajLibre())) h += `<div class="aj-nota">${ajCasa() ? 'El tabernero (el GM) tiene que estar conectado para jugar.' : 'La pantalla del tabernero (el GM) es la que paga: tiene que estar conectado.'}</div>`;
  return h;
}
// Antes de empezar: la plata de cada uno o, en la práctica, cómo se juega. Los héroes se eligen después, al ponerlos.
function ajArmarHtml(){
  const G = D.aj, n = AJ.cuantas(D), ms = ajMias(), casa = ajCasa();
  let h = ajPrac() ? `<div class="aj-cab"><b>🤖 Contra la compu</b><span>¿Primera vez? Dejá todo como está y tocá <b>Empezar la partida</b>. El «?» explica cada cosa.</span><a class="aj-apr" href="?practica=1&amp;tutorial=1">🎓 Aprender a jugar</a> <a class="aj-apr" href="?practica=1&amp;tutorial=2">🧰 Las herramientas</a> <a class="aj-apr" href="?practica=1&amp;tutorial=3">🪤 Los trucos</a></div>` : `<div class="aj-cab"><b>${AJ.MAPAS[G.mapa].ico} ${AJ.MAPAS[G.mapa].n}</b><span>${AJ.eqMesa(D) > 2 ? `${AJ.eqMesa(D)} equipos de ${n} héroes, todos contra todos` : `${n} héroes por lado`} · ${AJ.MAPAS[G.mapa].dice}</span></div>`;
  h += (AJ.plata(D) ? ms.filter(s => !s.total) : []).map(s => { if(!casa) return `<div class="aj-pone">${ms.length > 1 ? `<b>${esc(s.n)}</b>` : ''}<button type="button" class="prin" data-aj-pone="${esc(s.id)}">🪙 Poner ${AJ.monto(D)}</button><small>Todos ponen lo mismo. Tenés ${s.f} en la mesa.</small></div>`;
    const v = Math.max(1, Math.min(s.f, ajMonto[s.id] || Math.min(5, s.f))); ajMonto[s.id] = v;
    return `<div class="aj-pone">${ms.length > 1 ? `<b>${esc(s.n)}</b>` : ''}<span>¿Cuánto ponés?</span><button type="button" class="mini" data-aj-mas="-1" data-sid="${esc(s.id)}">−</button><b class="aj-monto">${v}</b><button type="button" class="mini" data-aj-mas="1" data-sid="${esc(s.id)}">+</button>
      <input type="range" min="1" max="${s.f}" value="${v}" data-aj-barra="${esc(s.id)}" aria-label="Cuánto ponés"><button type="button" class="prin" data-aj-pone="${esc(s.id)}">🪙 Poner ${v}</button><small>La casa pone otro tanto.</small></div>`; }).join('');
  if(ajPrac()) h += ajGrupo('Quiénes juegan', ajDifHtml(), ajEqHtml(), ajFichasHtml()) + ajTableroYReglas();
  const l = AJ.plata(D) ? AJ.activos(D).filter(s => !s.total) : [];
  if(!ajPrac()) h += `<div class="aj-nota">Los héroes se eligen después, de a uno: cada uno pone el suyo viendo lo que ya está en el tablero.</div>`;
  h += l.length ? `<div class="aj-tit">${ms.some(s => !s.total) ? 'Cuando pongan todos, arranca.' : `Falta que ponga${l.length > 1 ? 'n' : ''} ${esc(yJunto(l.map(s => s.n)))}.`}</div>` : `<div class="aj-pie"><button type="button" class="prin" data-aj="listo">♟️ Empezar la partida</button></div>`;
  return h;
}
// El piedra, papel o tijera, con la ventana del mapa (comun/ppt.js).
const ajPPT = {visto: '', u: null, fase: ''};
function ajRevelar(u){
  ajPPT.u = u; ajPPT.fase = 'agita'; ajPintarPPT();
  setTimeout(() => { if(ajPPT.u === u){ ajPPT.fase = 'muestra'; ajPintarPPT(); } }, 1150);
  setTimeout(() => { if(ajPPT.u === u){ ajPPT.u = null; ajPintarPPT(); if(ajEs()) pintar(); } }, 3600);
}
// Cómo empezar (dueño, 2026-12-28): el que gana elige una de las dos cosas, si pone 1º o 2º o si juega 1º o 2º, y el otro equipo elige la que queda. Nada viene elegido.
let ajEmp = {de: '', k: '', v: 0};
const ajEmpDe = () => D.mano + '|' + D.paso;
const ajUna = q => { const k = Object.keys(q)[0]; return `${k === 'p' ? 'poner' : 'jugar'} ${q[k] === 1 ? 'primero' : 'segundo'}`; };
function ajDecideHtml(y){
  const s = ajEmp.de === ajEmpDe() ? ajEmp : {}, b = (k, v, tx) => { const va = s.k === k && s.v === v; return `<button type="button" class="${va ? 'va' : ''}" aria-pressed="${va}" data-aj-decide="${k}:${v}"><b>${v === 1 ? 'Primero' : 'Segundo'}</b><small>${tx}</small></button>`; };
  const pone = `<div class="q">♟️ ¿Ponés los héroes primero o segundo?</div><div class="dos">${b('p', 1, 'El rival elige viendo lo tuyo.')}${b('p', 2, 'Elegís viendo lo que puso el rival.')}</div>`, juega = `<div class="q">⚔️ ¿Jugás primero o segundo?</div><div class="dos">${b('m', 1, 'Hacés la primera movida.')}${b('m', 2, 'El rival se acerca y vos le contestás.')}</div>`;
  return `<div class="aj-decide">${y ? 'm' in y ? pone : juega : `${pone}<div class="o">o</div>${juega}<div class="nota">Elegís una sola: la otra la elige el rival.</div>`}<button type="button" class="ok" data-aj-decide="ok:1" ${s.k ? '' : 'disabled'}>${s.k ? '✔ Listo' : y ? 'Elegí' : 'Elegí una'}</button></div>`;
}
// 🎲 Quién pone el primer héroe, entre más de dos equipos (dueño, 2026-12-27: «que sea un dado… de 20»): cada uno tira el suyo, del color del equipo; si empatan arriba, esos tiran de nuevo. Tocando, se saltea.
function ajTiraDados(dados){
  const u = {dados, k: 0}, sigo = () => ajPPT.u === u, quieto = sinMovimiento(), fin = () => { if(!sigo()) return; clearInterval(u.gira); ajPPT.u = null; ajPintarPPT(); if(ajEs()) pintar(); }; u.fin = fin; ajPPT.u = u;
  const tira = () => { if(!sigo()) return; ajPPT.fase = 'agita'; ajPintarPPT(); if(!quieto) u.gira = setInterval(() => { if(!sigo()) return clearInterval(u.gira); document.querySelectorAll('#aj-ppt .aj-dado.rueda').forEach(x => { x.innerHTML = ajPuntos(1 + Math.floor(Math.random() * 20)); }); MusicaAjedrez.efecto('tic', 0, .35); }, 110);
    setTimeout(() => { if(!sigo()) return; clearInterval(u.gira); ajPPT.fase = 'muestra'; ajPintarPPT(); const ult = u.k === dados.t.length - 1; setTimeout(() => { if(!sigo()) return; if(ult) return fin(); u.k++; tira(); }, ult ? 2100 : 1200); }, quieto ? 60 : 950); };
  tira();
}
// Un dado de 20 visto de frente: el triángulo del medio, con el número, y las caras de alrededor.
const ajPuntos = v => `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="c1" d="M50 3 91 27V73L50 97 9 73V27Z"/><path class="c2" d="M50 3 91 27 50 22ZM50 3 9 27 50 22Z"/><path class="c3" d="M9 73 91 73 50 97Z"/><path class="c4" d="M50 22 78 70H22Z"/><path class="l" d="M50 3V22M9 27 50 22 91 27M9 27 22 70 9 73M91 27 78 70 91 73M22 70 50 97 78 70M50 22 78 70H22ZM50 3 91 27V73L50 97 9 73V27Z"/></svg><b>${v}</b>`;
function ajDadosHtml(u){
  const r = u.dados.t[u.k].d, m = Math.max(...r), agita = ajPPT.fase === 'agita', top = r.filter(v => v === m).length, g = u.dados.g, mio = !ajMiro() && g === ajMiLado();
  return `<div class="ppt-caja"><div class="ppt-cab"><b>🎲 ¿Quién empieza?</b></div><div class="ppt-motivo">El más alto pone el primer héroe, y después actúa último</div><div class="aj-dados">${r.map((v, e) => `<div class="aj-tira e${e}${v ? !agita && v === m ? ' gana' : '' : ' no'}"><div class="aj-dado${agita && v ? ' rueda' : ''}">${ajPuntos(!v ? '' : agita ? 1 + Math.floor(Math.random() * 20) : v)}</div><small>${esc(ajLadoN(e))}</small></div>`).join('')}</div><div class="ppt-banner ${agita ? '' : top > 1 ? 'empate' : mio ? 'bien' : ''}">${agita ? u.k ? 'Desempate…' : 'Cada equipo tira el suyo…' : top > 1 ? 'Empate: tiran de nuevo' : mio ? `¡${ajSolo(g) ? 'Ponés' : 'Ponen'} el primer héroe!` : `${esc(ajMay(ajTurnoDe(g)))} pone el primer héroe`}</div></div>`;
}
function ajPintarPPT(){
  if(typeof PPT === 'undefined' || !PPT.ventana) return;
  let f = $('#aj-ppt'); const G = ajEs() && D.aj, en = G && AJ.enPPT(D);
  if(!ajPPT.u && !en){ if(f) f.remove(); return; }
  PPT.ventana.estilos();
  if(!f){ f = document.createElement('div'); f.id = 'aj-ppt'; f.className = 'ppt-fondo'; document.body.appendChild(f);
    f.addEventListener('click', ev => { const b = ev.target.closest('[data-ppt-jugada]'); if(ajPPT.u && ajPPT.u.fin) return ajPPT.u.fin(); if(!D) return; const q = ev.target.closest('[data-aj-decide]'); if(q){ const [k, v] = q.dataset.ajDecide.split(':'); if(k !== 'ok'){ ajEmp = {de: ajEmpDe(), k, v: +v}; return ajPintarPPT(); } if(ajEmp.de !== ajEmpDe()) return; const e = ajMiLado(), c = {[ajEmp.k]: ajEmp.v}; return conMesa(M => AJ.decidir(M, e, c)).then(avisar); } if(!b) return; const e = ajMiLado(), j = b.dataset.pptJugada; conMesa(M => AJ.elegirPPT(M, e, j)).then(avisar); }); }
  if(ajPPT.u && ajPPT.u.dados){ f.innerHTML = ajDadosHtml(ajPPT.u); return; }
  const yoE = ajMiro() ? -1 : ajMiLado(), N = [0, 1].map(k => esc(ajMay(ajQuienes(k)))), solo = yoE >= 0 && (yoE && ajCasa() || ajSolo(yoE)), rival = yoE < 0 ? 0 : 1 - yoE; let c;
  if(ajPPT.u){
    const u = ajPPT.u, agita = ajPPT.fase === 'agita', cara = (e, j) => PPT.ventana.caraHtml(N[e], j, agita, !agita && u.g === e);
    c = `<div class="ppt-caras">${cara(0, u.a)}<div class="ppt-vs">contra</div>${cara(1, u.b)}</div><div class="ppt-banner ${agita ? '' : u.g < 0 ? 'empate' : u.g === yoE ? 'bien' : yoE < 0 ? '' : 'mal'}">${agita ? '¡Piedra, papel o tijera!' : u.g < 0 ? 'Empate: otra vez' : `Gana ${esc(ajQuienes(u.g))}${u.una ? ' y elige ' + ajUna(u.una) : ' y elige cómo empezar'}`}</div>`;
  } else if(AJ.decide(D) >= 0){
    const g = AJ.decide(D), y = G.pptUlt.una;
    c = g === yoE ? `<div class="ppt-banner bien">${y ? `${esc(ajMay(ajQuienes(1 - g)))} ganó y eligió ${ajUna(y)}` : solo ? '¡Ganaste! Elegí una' : '¡Ganaron! Elige por todos el primero que toca'}</div>${ajDecideHtml(y)}`
      : `<div class="ppt-banner">${y ? `${esc(ajMay(ajQuienes(1 - g)))} eligió ${ajUna(y)}` : `Gana ${esc(ajQuienes(g))}`}</div><div class="ppt-estado">${y ? `Ahora ${esc(ajQuienes(g))} elige si ${'m' in y ? 'pone' : 'juega'} primero o segundo…` : 'Está eligiendo cómo empezar…'}</div>`;
  } else {
    const P = G.ppt, mia = yoE < 0 ? '' : P[yoE ? 'b' : 'a'], otro = P[yoE === 1 ? 'a' : 'b'];
    c = `<div class="ppt-contra">${solo ? `Vos contra ${esc(ajQuienes(rival))}` : `${N[Math.max(0, yoE)]} contra ${esc(ajQuienes(yoE < 0 ? 1 : rival))}`}${P.ronda > 1 ? ` · ronda ${P.ronda}` : ''}</div>${yoE < 0 ? '' : PPT.ventana.triHtml(mia)}<div class="ppt-estado">${yoE < 0 ? 'Están eligiendo…' : mia ? `${solo ? 'Elegiste' : 'Eligieron'} ${PPT.JUGADAS[mia].nombre}. Esperando ${esc(AJ.aE(D, rival))}…` : `${solo ? 'Elegí.' : 'Elige por todos el primero que toca.'} ${ajPrac() ? '' : otro ? `${N[rival]} ya eligió.` : 'Nadie ve lo del otro hasta que eligen los dos.'}`}</div>`;
  }
  f.innerHTML = `<div class="ppt-caja"><div class="ppt-cab"><b>✊ Piedra, papel o tijera</b></div><div class="ppt-motivo">♟️ El que gana elige una cosa, y el otro equipo la otra</div>${c}</div>`;
}
// Entre varios: mi equipo ya no tiene a nadie en pie, y los otros siguen.
const ajAfuera = () => AJ.enTablero(D) && AJ.cuantosEq(D.aj) > 2 && !ajMiro() && !AJ.enPie(D.aj).includes(ajMiLado());
// Abajo: las fichas para poner, o lo que puede hacer la elegida.
function ajBarraHtml(){
  if(D && ajAfuera()) return `<div class="aj-afuera"><b>☠️ ${ajSolo(ajMiLado()) ? 'Te quedaste sin héroes' : 'Tu equipo quedó afuera'}</b><span>Podés mirar cómo termina.</span>${ajPrac() ? '<button type="button" class="prin" data-aj="basta">🏁 Terminar acá</button>' : ''}</div>`;
  if(ajVeEqVa()) return ajVeEqHtml();
  if(!D || ajCorre || !D.aj) return '';
  const G = D.aj;
  if(G.paso === 'ubicar'){
    if(!ajEquipo(G.turno) || ajPPT.u) return '';
    return ajEligeHtml();
  }
  if(ajListaVa()) return ajListaHtml();
  if(G.paso !== 'jugar' || !ajSel || !ajEquipo(G.turno)) return '';
  const p = G.P[ajSel.i], R = AJ.TIPOS[p.rol], l = ajOpc(), seMovio = ajSel.at !== p.p || !!p.mov;
  // Cómo está (dueño, 2026-12-27): la vida, los estados y el consumible.
  const mx = R.v, nom = `<div class="aj-nom"><b>${ajNombre(ajSel.i)}</b><span class="hp${p.v <= mx * .35 ? ' poca' : ''}">❤️ ${p.v}/${mx}</span>${ajEstados(p).map(([ico, t]) => `<span class="est" title="${esc(t)}">${ico} ${esc(t.split(':')[0])}</span>`).join('')}${AJ.esInv(p) ? '' : p.it ? `<span class="con">🎒 ${AJ.ITEMS[p.it].ico} ${AJ.ITEMS[p.it].n}</span>` : '<span class="con nada">🎒 sin consumible</span>'}</div>`;
  if(ajMenuVa()) return nom + ajMenuHtml();
  if(p.nue) return `${nom}<div class="aj-que siempre">🎁 ${AJ.esInv(p) ? 'El Summoner ya' : 'Ya'} llevaba un consumible. ¿Junta la cajita? Si se lleva el nuevo, el que tenía cae en una casilla de al lado, y lo puede agarrar cualquiera.</div><div class="aj-accs aj-dos">${[G.P[AJ.destino(G, ajSel.i)].it, p.nue].map((k, n) => `<button type="button" class="aj-acc it" data-aj-queda="${k}"><i>${n ? '🎁 Juntar la cajita' : '🎒 No, sigue con el suyo'}</i><b>${AJ.ITEMS[k].ico} ${AJ.ITEMS[k].n}</b><small>${AJ.ITEMS[k].txt}</small></button>`).join('')}</div>`;
  // En el teléfono, un solo botón para confirmar (dueño, 2026-12-30: «que no se dupliquen»): el «✔ Confirmar» de abajo. El de la acción queda marcado, sin pedirlo él también; tocarlo de nuevo sigue valiendo.
  const unOk = ajCel(), bot = (t, ico, n, sub, no, det = '', fam = 'atq', esp = 0, alc = 0, cd = 0) => `<button type="button" class="aj-acc ${fam}${cd ? ' cd' : ''}${!no && ajSel.arma === t && !ajSel.salta || (ajSel.salta && t === 'salta') ? ' va' : ''}${!no && !unOk && ajPideOk(t) ? ' ok' : ''}" data-aj-acc="${t}" ${no ? 'disabled' : ''} data-aj-det="${esc(det)}" data-aj-alc="${alc || ''}"><b>${ico}${ico ? ' ' : ''}${n}${esp ? ` <em>⏳ ${esp}</em>` : ''}</b><small>${no || (!unOk && ajPideOk(t) ? '✔ tocá para confirmar' : sub)}</small></button>`, grupo = (n, fam, h) => `<div class="aj-grupo ${fam}"><span>${n}</span><div>${h}</div></div>`;   // ataque, skills y consumible, cada cosa en su grupo (dueño, 2026-12-27)
  const rgo = n => n > 1 ? `🏹 ${n}` : n ? '✊ al lado' : 'sobre sí', lejos = (n, t) => t && n > 1 && /^nadie/.test(t) ? `🏹 ${n} · ${t}` : t;   // apagado también dice hasta dónde llega (dueño, 2026-12-27)
  // El detalle que se abre al pasar el mouse (dueño, 2026-12-27: «rango, daño, cooldown, etc.»). `no`: por qué está apagado.
  const mas = (p.sig ? AJ.CRITICO : 0) + (p.cue || 0), masTxt = [p.sig && `${AJ.CRITICO} del sigilo`, p.cue && `${p.cue} del cuerno`].filter(Boolean).join(' y ');
  const det = (tit, txt, {d, alc, esp, no, otra}) => `<b>${tit}</b>${txt ? `<p>${txt}</p>` : ''}<ul>${[d ? `⚔️ Daño: <strong>${d + mas}</strong>${masTxt ? ` (${d}, más ${masTxt})` : ''}` : '', alc == null ? '' : alc > 1 ? `🏹 Rango: <strong>${alc} casillas</strong>` : alc ? '✊ Rango: <strong>al lado</strong>' : '✊ Rango: <strong>sobre sí</strong>', esp == null ? '' : esp ? `⏳ Cooldown: <strong>${esp} ronda${esp > 1 ? 's' : ''}</strong>${no ? '' : ` (si la usa ahora, vuelve en la ronda ${G.ronda + esp + 1})`}` : '⏳ Cooldown: <strong>no tiene</strong>', otra].filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ul>${no ? `<em>🚫 Ahora no: ${no}</em>` : ''}`;
  const prov = p.prov >= 0 && ajP()[p.prov] && AJ.viva(ajP()[p.prov]), cerca = prov ? 'no llega al que lo provocó' : R.r > 1 ? 'nadie a tiro' : 'nadie al lado';
  const pega = l.some(o => o.t === 'ataque' && !ajPropia(o));   // sin rival a tiro se apaga, como las skills (dueño, 2026-12-26)
  let h = grupo('Ataque', 'atq', bot('ataque', '', AJ.golpeDe(p, ajBi(ajSel.i)), `⚔️ ${R.a + mas}${R.manada ? ` (${R.a + R.manada + mas} en manada)` : ''} · ${rgo(R.r)}`, p.hizo ? 'ya usó la acción' : pega ? '' : lejos(R.r, cerca), det(AJ.golpeDe(p, ajBi(ajSel.i)), R.manada ? R.txt : R.golpeTxt || 'El ataque de siempre.', {d: R.a, alc: R.r, esp: 0, no: p.hizo ? 'ya usó la acción' : pega ? '' : cerca}), 'atq', 0, R.r)), sk = '';
  R.sk.map(s => AJ.skDe(ajBi(ajSel.i), s)).forEach((s, k) => {
    const hay = s.mueve ? AJ.saltos(G, ajSel.i).length : l.some(o => o.t === s.t), usa = ajSel.arma === s.t && ajSel.usa && hay;
    const no = p.cd[k] ? `vuelve en la ronda ${G.ronda + p.cd[k]}` : p.hizo && !s.mueve && !(s.t === 'embestida' && hay) ? 'ya usó la acción' : s.mueve ? (ajSel.via || seMovio ? 'ya usó el movimiento' : hay ? '' : 'no puede') : hay ? '' : s.t === 'invocar' ? (ajBi(ajSel.i) ? 'ya tenés uno' : 'no hay lugar') : s.t === 'tiro' && (seMovio || p.gan) ? 'solo si no se movió' : s.t === 'bola' ? 'no llega al que lo provocó' : s.t === 'curar' ? 'nadie a quien curar' : s.t === 'envion' ? 'nadie que ya haya jugado' : s.t === 'fuerte' ? p.emb ? 'no, si embistió' : prov ? cerca : 'nadie al lado' : s.t === 'embestida' ? seMovio ? 'solo si no se movió' : p.raiz ? 'está atrapado' : 'no tiene lugar' : prov ? 'no llega al que lo provocó' : 'nadie a tiro';
    sk += bot(s.mueve ? 'salta' : s.t, s.ico, s.n, usa && !unOk ? '✔ tocá para confirmar' : `${s.d ? `⚔️ ${s.d + mas} · ` : ''}${rgo(s.alc)}${s.mueve ? ' · no gasta la acción' : ''}`, lejos(s.alc, no), det(`${s.ico} ${s.n}`, s.txt, {d: s.d, alc: s.alc, esp: s.esp || 0, no, otra: s.mueve ? '👣 Es el movimiento del turno: <strong>no gasta la acción</strong>' : s.t === 'tiro' ? '👣 Gasta el movimiento <strong>y</strong> la acción' : s.t === 'embestida' ? '👣 Puede moverse antes, pero <strong>después no se mueve más</strong>. Si pega, gasta la acción' : ''}), 'sk', s.esp, s.alc, p.cd[k]);
  });
  if(sk) h += grupo(R.sk.length > 1 ? 'Skills · ⏳ espera' : 'Skill', 'sk', sk);
  if(p.it){ const I = AJ.ITEMS[p.it], us = ajDe('item'), usa = ajSel.arma === 'item' && ajSel.usa && us.length;
    const ya = !I.solo && AJ.yaUso(G, p), lej = !ya && !us.length && ajLejos().length, noIt = ya ? 'ya usó uno en esta ronda' : I.solo ? '🎒 se usa solo' : us.length || lej ? '' : {potas: 'está sano', antidoto: 'nadie a quien le sirva', bomba: 'no llega al que lo provocó', cepo: 'no entra en ningún lado', ojo: 'ya lo tienen', revive: AJ.quedaCaido(G, p.e) ? 'el caído está lejos' : 'ningún caído a tiempo', gancho: 'nada que enganchar'}[p.it] || 'no se puede';
    h += grupo('Consumible', 'it', bot('item', I.ico, I.n, usa && !unOk ? '✔ tocá para confirmar' : lej ? `${rgo(I.alc)} · están lejos` : `${I.alc ? rgo(I.alc) + ' · ' : ''}no gasta la acción`, noIt && I.alc ? `${rgo(I.alc)} · ${noIt}` : noIt, det(`${I.ico} ${I.n}`, I.txt, {d: 0, alc: I.alc, otra: '🎒 Se usa una sola vez y no gasta la acción. Uno por ronda cada héroe', no: I.solo ? '' : noIt}), 'it', 0, I.alc)); }
  const pide = ajFaltaOk(), sPide = pide && (ajPendiente() || ajUsando()) && (ajSel.salta ? R.sk.find(s => s.mueve) : R.sk.map(s => AJ.skDe(ajSel.arma === 'invocar' && ajSel.bi || ajBi(ajSel.i), s)).find(s => s.t === ajSel.arma));
  const okH = !pide ? '' : ajDudaVa() ? ajCajaOk() : ajOkHtml(!ajPendiente() && !ajUsando() ? ajRecorre().cj.length ? 'moverse y 🎁 juntar la cajita' : 'el movimiento' : sPide ? `${sPide.ico} ${sPide.n}` : ajSel.arma === 'item' ? `${AJ.ITEMS[p.it].ico} ${AJ.ITEMS[p.it].n}` : AJ.golpeDe(p, ajBi(ajSel.i))), cel = ajCel(), bp = pide && ajBlancoPend(), bpH = bp ? ajBlancoHtml(bp, sPide ? `${sPide.ico} ${sPide.n}` : ajSel.arma === 'item' ? `${AJ.ITEMS[p.it].ico} ${AJ.ITEMS[p.it].n}` : `⚔️ ${AJ.golpeDe(p, ajBi(ajSel.i))}`) : ''; if(cel && !bp) h += okH;   // (en la compu va al lado del nombre: entre los botones no entraba en un renglón)
  // El Summoner y su bicho comparten el turno (dueño, 2026-12-31): si va primero el bicho, después le toca al Summoner; si va primero el Summoner, el bicho puede jugar o no.
  const inv = AJ.esInv(p), nada1 = inv && !p.hizo && !seMovio, otro = AJ.bichos(G, G.turno).find(i => ajP()[i].inv === ajSel.i);
  h += `<div class="aj-grupo fin"><span>Terminar</span><div>${nada1 && !G.hecho ? '' : `<button type="button" class="aj-acc fin" data-aj-acc="nada" data-aj-det="${inv && !G.hecho ? 'Termina de jugar con él. Después juega su Summoner.' : 'Termina el turno, sin hacer nada más.'}"><b>🏁 ${inv && !G.hecho ? `Listo el ${ajNomBicho(ajSel.i)}` : !inv && otro != null ? `Listo el ${R.n}` : 'Terminar turno'}</b><small>${nada1 ? `sin usar al ${ajNomBicho(ajSel.i)}` : inv && !G.hecho ? 'después juega su Summoner' : !inv && otro != null ? `y después, si querés, el ${ajNomBicho(otro)}` : p.hizo && p.mov ? 'sin usar el consumible' : p.hizo ? ajSel.at === p.p ? 'sin usar el movimiento' : 'y quedarse acá' : seMovio ? 'sin usar la acción' : 'sin usar nada más'}</small></button>`}${pide || G.hecho && !(G.sigue >= 0) || p.hizo || p.mov ? '' : '<button type="button" class="aj-acc no" data-aj-acc="volver" title="Volver atrás (Esc)"><b>✕</b></button>'}</div></div>`;
  const s0 = R.sk.map(s => AJ.skDe(ajSel.arma === 'invocar' && ajSel.bi || ajBi(ajSel.i), s)).find(s => ajSel.salta ? s.mueve : s.t === ajSel.arma), que = ajSel.arma === 'item' && p.it ? AJ.ITEMS[p.it].txt : s0 ? s0.txt : '';   // en el teléfono no hay cartelito al pasar por encima
  if(ajSel.arma === 'invocar' && !ajSel.salta && !ajSel.bi && !ajBi(ajSel.i)) return `${nom}<div class="aj-accs">${ajTresHtml(p.e)}</div>`;
  return `${bp ? nom + bpH : cel || !pide ? nom : `<div class="aj-fila">${nom}${okH}</div>`}${que ? `<div class="aj-que">${que}</div>` : ''}<div class="aj-accs${pide && !bp ? ' pide' : ''}">${h}</div>`;
}
// El cartelito de los botones: uno solo, arriba del botón que está bajo el mouse. En el teléfono no hace falta (la acción elegida ya se explica encima de los botones).
let ajDet = null;
function ajDetalle(b, fijo, h){   // `h`: el texto, si no lo trae el botón
  if(b && !(h = h || b.dataset.ajDet)) b = null;
  const n = b && ajSel ? num(b.dataset.ajAlc) : 0; if((ajAlc ? ajAlc.n : 0) !== n){ ajAlc = n ? {n} : null; if(ajEs() && !ajCorre) ajPintarTablero(); }
  if(!b){ if(ajDet) ajDet.hidden = true; return; }
  if(!ajDet){ ajDet = document.createElement('div'); ajDet.id = 'aj-det'; document.body.appendChild(ajDet); }
  if(!ajDet.onclick) ajDet.onclick = ev => { if(ev.target.closest('.aj-x')) ajDetalle(null); };
  if(ajDet.hidden || ajDet.dataset.h !== h || !!fijo !== ajDet.classList.contains('fija')){ ajDet.innerHTML = (fijo ? AJ_X : '') + ajCruz(h); ajDet.dataset.h = h; ajDet.classList.toggle('fija', !!fijo); ajDet.hidden = false; }
  const r = b.getBoundingClientRect(), w = ajDet.offsetWidth; ajDet.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; const al = ajDet.offsetHeight, fila = b.closest('.aj-cam-fila'), ar = fila ? 0 : r.top - al - 10, ab = (fila || b).getBoundingClientRect().bottom + 10; ajDet.style.top = (ar < 20 && ab + al < innerHeight - 8 ? ab : Math.max(20, ar)) + 'px';   // (arriba del botón; los de arriba de la pantalla, abajo)
  const la = !ajCel() && b.closest('#aj-lados'); if(la){ ajDet.style.left = la.getBoundingClientRect().left - w - 22 + 'px'; ajDet.style.top = r.top + 'px'; }   // (los equipos, en la compu: al costado, para no tapar a los de abajo)
}
['pointermove', 'pointerdown', 'wheel'].forEach(t => document.addEventListener(t, ev => { if(ajDet && !ajDet.hidden && ajDet.classList.contains('fija') && (t === 'pointermove' || ev.target.closest && ev.target.closest('#aj-det'))) return; if(t === 'pointermove' && ev.pointerType !== 'touch'){ const e = document.elementFromPoint(ev.clientX, ev.clientY); ajDetalle(e && e.closest('[data-aj-det]')); } else ajDetalle(null); }, {capture: true, passive: true}));
document.addEventListener('mouseleave', () => { if(!ajDet || !ajDet.classList.contains('fija')) ajDetalle(null); });
// En el teléfono: dejar el dedo apoyado en un botón abre su detalle, también si está apagado, y no lo usa. Con «¿Qué es?» prendido alcanza con tocarlo (dueño, 2026-12-26). Se queda hasta el próximo toque.
let ajDedo = null, ajNoClic = 0;
const ajAccEn = ev => { const e = document.elementFromPoint(ev.clientX, ev.clientY); return e && e.closest('#aj-barra [data-aj-det]'); };
document.addEventListener('pointerdown', ev => {
  if(ajDedo) clearTimeout(ajDedo.t); ajDedo = null; const b = ajAccEn(ev); if(!b || ev.pointerType !== 'touch' && !ajExp) return;
  const d = ajDedo = {b, x: ev.clientX, y: ev.clientY}; d.t = setTimeout(() => { if(ajDedo === d && d.b.isConnected){ d.ya = true; ajDetalle(d.b, true); } }, ajExp ? 0 : 380);
}, {passive: true});
document.addEventListener('pointermove', ev => { if(ajDedo && !ajDedo.ya && Math.hypot(ev.clientX - ajDedo.x, ev.clientY - ajDedo.y) > 12){ clearTimeout(ajDedo.t); ajDedo = null; } }, {passive: true});
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if(!ajDedo) return; if(ajExp && !ajDedo.ya) ajDetalle(ajDedo.b, true); if(ajDedo.ya || ajExp) ajNoClic = Date.now() + 500; clearTimeout(ajDedo.t); ajDedo = null; }, {passive: true}));
document.addEventListener('contextmenu', ev => { if(ev.target.closest && ev.target.closest('#aj-barra')) ev.preventDefault(); });
// Los botones de alrededor del tablero, también (dueño, 2026-12-28): con «¿Qué es?» prendido, tocarlos explica para qué son, y no los usa.
const AJ_BOT = {
  '#aj-todo': ['⤢ Ver todo', 'De un toque, la cámara vuelve a mostrar el tablero entero. Es el mismo que está adentro de 🎥 Cámara.'],
  '#aj-ve-it': ['🎒 Consumibles', 'Muestra sobre cada héroe tuyo qué consumible lleva, o si tiene el lugar libre. Los rivales no lo ven, y vos no ves los de ellos. Se prende y se apaga.'],
  '#aj-ve-cd': ['⏳ Cooldowns', 'Después de usar un skill hay que esperar unas rondas para repetirlo. Esto muestra, sobre cada héroe de todos los equipos, sus skills: ✔ si está listo, o cuántas rondas le faltan. Sirve para saber qué te pueden hacer. Se prende y se apaga.'],
  '#aj-ve-zona': ['🚨 Zonas de los rivales', 'Pinta de una vez las zonas de todos los rivales: en amarillo, hasta dónde se pueden mover; en rojo, hasta dónde más llegan con el ataque; en rojo claro, adonde solo llegan con una habilidad. Se prende y se apaga.'],
  '#aj-ve-rol': ['🎭 Roles', 'Muestra al lado de la vida de cada héroe el dibujo de su rol, para reconocer rápido quién es el Mago, el Tanque, el Support… Se prende y se apaga.'],
  '#aj-cam': ['🎥 Cámara', 'Abre los botones para acercar, alejar y girar el tablero, y para elegir si la cámara sigue sola al equipo que le toca.'],
  '#aj-teclas': ['⌨️ Teclas', 'La lista de teclas para jugar más rápido.'],
  '#btn-musica': ['🎵 Música', 'Sirve para silenciarla o cambiarle el volumen, solo para vos.'], '#btn-efectos': ['🔊 Sonidos', 'Los golpes, los pasos y el ambiente del lugar: sirve para silenciarlos o cambiarles el volumen, solo para vos.'],
  '#btn-cronica': ['📜 Crónica', 'Todo lo que fue pasando en la partida, renglón por renglón. Sirve si te perdiste una jugada.'], '#btn-reglas': ['? Reglas', 'Cómo se juega, de principio a fin.'],
  '.aj-lado': ['👥 El equipo', 'Cada dibujo es un héroe: apagado, ya jugó en esta ronda; tachado, cayó. El recuadro brillante es el del equipo que está jugando. Al tocarlo se abren las tarjetas de sus héroes, con la vida y los estados.'],
  '.aj-ronda': ['La ronda', 'Una ronda termina cuando jugaron todos los héroes. Al lado del fuego, cuánto falta para que el incendio empiece o avance.'],
};
document.addEventListener('click', ev => {
  if(!ajExp || !ev.target.closest) return; const k = Object.keys(AJ_BOT).find(x => ev.target.closest(x)); if(!k) return;
  ev.stopPropagation(); ev.preventDefault(); if(ajFija || ajMira) ajCierraPlaca(); ajDetalle(ev.target.closest(k), true, `<b>${AJ_BOT[k][0]}</b><p>${AJ_BOT[k][1]}</p>`);
}, true);
function ajQueEs(si){ ajExp = si == null ? !ajExp : si; const b = $('#aj-que-es'); b.classList.toggle('va', ajExp); b.setAttribute('aria-pressed', ajExp); $('#tablero').classList.toggle('exp', ajExp); ajSoltarPend(); ajEncima = ajFija = null; ajDetalle(null); if(ajEs() && !ajCorre) ajPintarTablero(); ajPintarHud(); }
// Qué hay en una casilla (con «¿Qué es?»): [título, explicación].
function ajQueHay(c){
  const G = D.aj, o = AJ.obstaculos(G)[c], hay = t => (G.sue || []).find(x => x.t === t && x.c === c), k = G.P.findIndex((p, i) => p.p === c && AJ.cadaver(G, i)), r = G.paso === 'jugar' ? G.ronda : 0;
  if(k >= 0) return [`🪦 ${AJ.TIPOS[G.P[k].rol].n} caído`, `Quedan ${AJ.cadaver(G, k)} rondas para levantarlo con la Poción de revivir. Se le puede pasar por encima, pero nadie puede quedarse ahí.`];
  const cj = hay('caja'); if(cj && cj.it) return (cj.ve || []).some(ajVeDe) ? [`🎁 Cajita con ${AJ.ITEMS[cj.it].ico} ${AJ.ITEMS[cj.it].n}`, `Lo dejó un héroe, que se quedó con otro. Se la lleva el que la pise, de cualquier equipo. ${AJ.ITEMS[cj.it].txt}`] : ['🎁 Cajita que dejó un héroe', 'Adentro está el consumible que no se llevó. No es una trampa. Se la lleva el que la pise.'];
  if(cj) return ['🎁 Cajita', 'El héroe que la pisa, aunque sea de paso, se lleva un consumible al azar. Una de cada cinco es una trampa y saca 1. Las invocaciones no la abren.'];
  if(G.cae === c) return ['🎁 Acá cae una cajita', 'Cae cuando empiece la ronda que viene. Si ahí hay un héroe, es suya.'];
  const mio = hay('cepo'); if(mio && ajVeDe(mio.e)) return ['🪤 Cepo escondido', 'El primer rival que lo pise pierde el turno. Si lo arrastran o lo empujan ahí, no pierde el turno, pero en el próximo no se mueve. El rival no sabe que está.'];
  if(hay('brasa') && !hay('botella')) return ['🔥 Piso prendido', 'Lo dejó una Bola de fuego. El que esté acá cuando termine la ronda pierde 1; después se apaga.'];
  if(hay('botella')) return ['🔥 Botella incendiaria', 'El que esté acá cuando termine la ronda pierde 1.'];
  if(r && AJ.anillo(c) < AJ.limite(G, r)) return ['🔥 Fuego', 'El que esté acá cuando empiece la ronda pierde 2.'];
  if(o){ const q = AJ.arde(G, c) ? ' 🔥 Se quema con la Bola de fuego y con la Botella incendiaria.' : ' No se quema.'; return o === 'alto' ? ['🧱 Obstáculo alto', 'Tapa el paso y también el tiro.' + q] : ['🪑 Obstáculo bajo', 'Tapa el paso, pero se puede tirar por encima.' + q]; }
  if(r && AJ.anillo(c) < AJ.limite(G, r + 1)) return ['🔥 Por prenderse', 'Esta casilla se prende fuego cuando termine la ronda.'];
  return ajSel ? ['⬡ Casilla libre', `Está a ${AJ.dist(ajSel.at, c)} del ${AJ.TIPOS[G.P[ajSel.i].rol].n}.`] : ['⬡ Casilla libre', 'No hay nada.'];
}
// La ficha bajo el mouse (o la elegida), explicada.
function ajInfo(){
  const P = ajP(), f = ajFija, v = f || ajEncima, i = v && v.f >= 0 ? v.f : -1, x = f ? AJ_X : ''; $('#aj-info').classList.toggle('fija', !!f);
  if(ajEs() && ajExp && v && v.exp && P && !(i >= 0 && P[i] && AJ.viva(P[i]))){ const [t, tx] = ajQueHay(v.c), e = ajT.pantalla(v.c), L = $('#tablero').getBoundingClientRect(); $('#aj-info').classList.toggle('der', e.x < L.left + L.width * .55); return ajHtml('#aj-info', `${x}<div class="aj-i-cab"><b>${t}</b></div><div>${tx}</div>`); }
  if(!ajEs() || ajPendiente() || i < 0 || !P[i] || !AJ.viva(P[i])) return ajHtml('#aj-info', '');
  const p = P[i], R = AJ.TIPOS[p.rol], q = ajT.pantalla(p.p), L = $('#tablero').getBoundingClientRect();
  $('#aj-info').classList.toggle('der', q.x < L.left + L.width * .55);   // del lado contrario a la ficha, para no taparla
  ajHtml('#aj-info', `${x}<div class="aj-i-cab e${p.e}"><b>${AJ.icoDe(p)} ${R.n}</b><span>${p.e && !AJ.dos(D) || ajPrac() || AJ.modo(D) === 'duelo' ? esc(AJ.deE(D, p.e)) : AJ.maneja(D, i) === p.de ? 'de ' + esc(nombreSilla(p.de)) : `del equipo: ${D.aj.paso === 'jugar' ? 'esta ronda, ' + esc(nombreSilla(AJ.maneja(D, i))) : 'se turnan'}`}</span></div>
    <div class="aj-num4"><span>❤️ ${p.v} de ${R.v}</span>${R.quieta ? '' : `<span>👣 ${R.m}${R.vuela ? ' volando' : ''}</span><span>⚔️ ${R.a}</span><span>${R.r > 1 ? '🏹 ' + R.r : '✊ al lado'}</span>`}</div>
    ${ajEstados(p).map(([a, b]) => `<div class="aj-i-est">${a} ${b}</div>`).join('')}${ajCel() && !ajExp && ajMirado() === i ? '' : `${R.txt ? `<div class="aj-i-sk">${R.txt}${AJ.quieta(p) ? '' : ' Juega en el mismo turno que su Summoner, antes o después de él, y se va si él cae.'}</div>` : ''}${p.jugo && !AJ.esInv(p) ? '<div class="aj-i-est">✔ Ya jugó esta ronda</div>' : ''}
    ${p.it ? ajVeDe(p.e) ? [p.it, p.nue].filter(Boolean).map(k => `<div class="aj-i-sk"><b>🎒 ${AJ.ITEMS[k].ico} ${AJ.ITEMS[k].n}</b> ${AJ.ITEMS[k].txt}${AJ.ITEMS[k].alc > 1 ? ` <i>🏹 ${AJ.ITEMS[k].alc}</i>` : ''}</div>`).join('') : '<div class="aj-i-est">🎒 Lleva un consumible sin usar</div>' : p.uso && !ajVeDe(p.e) && AJ.escondido(D.aj, ajP().indexOf(p)) ? '<div class="aj-i-est">🎒 Lleva un consumible sin usar</div>' : p.uso ? `<div class="aj-i-sk espera">🎒 Ya usó ${AJ.ITEMS[p.uso].n}</div>` : ''}
    ${R.sk.map(s => AJ.skDe(ajBi(i), s)).map((s, k) => `<div class="aj-i-sk${p.cd[k] ? ' espera' : ''}">${ajSkTxt(s)}${p.cd[k] ? ` <u>Vuelve en la ronda ${D.aj.ronda + p.cd[k]}</u>` : ''}</div>`).join('')}`}`);   // (en el teléfono, mirando hasta dónde se mueve, solo lo corto: el cartel entero tapa las casillas)
}
const ajLadoN = e => AJ.eqMesa(D) > 2 ? !ajMiro() && e === ajMiLado() ? 'Tu equipo' : AJ.compu(D, e) ? '🤖 ' + ajMay(AJ.COLOR[e].f) : esc(ajUno(e) || ajMay(AJ.COLOR[e].m)) : esc({casa: ['👥 El grupo', '🍺 Tabernero'], practica: ['Tu equipo', '🤖 La compu'], equipos: ['👥 Equipo verde', AJ.compu(D, 1) ? '🤖 La compu' : '👥 Equipo rojo']}[AJ.modo(D)]?.[e] || ajQuienes(e));
function ajPintarHud(){
  if(!ajEs()) return;
  // El comando de girar el cepo va justo encima del nombre del héroe, tenga los renglones que tenga abajo.
  if(ajGiros().length) requestAnimationFrame(() => { const n = document.querySelector('.aj-nom'), c = $('#aj-3d'); if(n && c) c.style.setProperty('--gira', Math.max(12, Math.round(c.getBoundingClientRect().bottom - n.getBoundingClientRect().top + 8)) + 'px'); });
  { const b = $('#aj-ve-it'); b.classList.toggle('va', ajVeIt); b.setAttribute('aria-pressed', ajVeIt); const c = $('#aj-ve-cd'); c.classList.toggle('va', ajVeCd); c.setAttribute('aria-pressed', ajVeCd); const r = $('#aj-ve-rol'); r.classList.toggle('va', ajVeRol); r.setAttribute('aria-pressed', ajVeRol); const z = $('#aj-ve-zona'); z.classList.toggle('va', ajVeZona); z.setAttribute('aria-pressed', ajVeZona); }
  const G = D.aj, t = G && G.paso === 'armar' && (ajPrac() || !AJ.plata(D)) ? '' : ajEstadoTxt();   // (armando la partida sin plata, el menú del medio ya lo dice: el cartelito quedaba tapado atrás; dueño, 2026-12-31)
  // Primero, la ronda y, con un héroe elegido, cuál es (dueño, 2026-12-27); en el teléfono lo dice encima de los botones (`aj-nom`). `--mas`: cuánto baja lo que va debajo del cartel.
  const nom = ajSel && ajMiTurno() && !ajExp && ajMirado() < 0 ? ajNombre(ajSel.i) : '', cab = [G && G.P && G.paso === 'jugar' ? `<span>Ronda ${G.ronda}</span>` : '', nom].filter(Boolean).join(' · '), est = ajHtml('#aj-estado', (cab ? `<b class="aj-quien">${cab}</b>` : '') + esc(t)); est.classList.toggle('mio', /^(👉|👇|👆|👣)/.test(t)); est.classList.toggle('con', !!cab); $('#tablero').style.setProperty('--mas', Math.max(0, est.offsetHeight - 42) + 'px');
  // Las fichas de cada lado, chiquitas: quién vive y quién ya jugó.
  const nE = G ? AJ.cuantosEq(G) : 2, pie = nE > 2 && G.P ? AJ.enPie(G) : null; yo0 = nE > 2 && !ajMiro() ? ajMiLado() : 0; $('#tablero').classList.toggle('aj-varios', nE > 2);   // (`yo0`: entre varios, primero el mío, y los otros en el orden de los turnos)
  const lado = e => G && G.P ? `<div class="aj-lado e${e}${pie && !pie.includes(e) && !ajCorre ? ' fuera' : ''}${(G.paso === 'jugar' || G.paso === 'ubicar') && G.turno === e ? ' va' : ''}${ajConLista() && G.turno === e ? '" data-aj-mis="1" role="button" title="Elegir con quién jugar' : AJ.enTablero(D) ? `" data-aj-eq="${e}" role="button" title="Ver cómo están` : ''}"><b>${ajLadoN(e)}</b><span>${G.P.map((p, i) => p.e !== e || AJ.esInv(p) && !((ajCorre ? ajVida[i] : p.v) > 0) ? '' : `<i class="${(ajCorre ? ajVida[i] : p.v) > 0 ? p.jugo && !AJ.esInv(p) ? 'jugo' : '' : 'cayo'}${AJ.esInv(p) ? ' inv' : ''}" title="${AJ.TIPOS[p.rol].n}">${AJ.icoDe(p)}</i>`).join('')}</span></div>` : '';
  // En el teléfono, los equipos van abajo cuando no hay botones de acción, y arriba queda solo la ronda (dueño, 2026-12-27): los tapaban los botones de la cámara.
  const cel = ajCel(), barra = ajBarraHtml(), abajo = cel && G && G.P && D.fase !== 'fin' && !(ajCorre && ajSel) && (!barra || ajAfuera());
  ajHtml('#aj-lados', G && G.P ? `${cel ? '' : lado(yo0)}<div class="aj-ronda">${G.paso === 'ubicar' ? `Héroes <b>${G.P.length}</b> de ${G.cada * nE}` : `Ronda <b>${G.ronda}</b>`}${G.paso === 'jugar' ? ajMecha(G) : ''}</div>${cel ? '' : nE > 2 ? `<div class="aj-otros">${Array.from({length: nE - 1}, (_, k) => lado((yo0 + k + 1) % nE)).join('')}</div>` : lado(1)}` : '');
  ajMechaBaja(G);
  // Los sentados, con lo suyo.
  ajHtml('#aj-sentados', ajPrac() ? '' : D.sillas.map(s => `<div class="aj-silla${esMia(s.id) ? ' mia' : ''}${AJ.dos(D) ? ' e' + AJ.lado(D, s) : ''}"><b>${esc(s.n)}</b>${s.total && s.juega && D.fase !== 'espera' ? `<span title="Lo que puso en esta partida">🪙 ${s.total}</span>` : ''}${(esMia(s.id) || soyGM) && !ajLibre() && !s.casa ? `<span title="Lo que tiene en la mesa">💰 ${enMesaVe(s)}</span>` : ''}</div>`).join('') + (D.pozo ? `<div class="aj-silla pozo">En juego <b>${D.pozo}</b></div>` : ''));
  const desliza = ajDesliza(); ajHtml('#aj-barra', barra + (abajo ? `<div class="aj-equipos">${Array.from({length: nE}, (_, k) => lado((yo0 + k) % nE)).join('')}</div>` : '')).classList.toggle('mira', !!abajo); desliza();
  // El centro: armar, el resultado y la próxima.
  let c = '';
  if(D.fase === 'espera') c = ajEsperaHtml();
  else if(G && G.paso === 'armar') c = ajArmarHtml();
  else if(G && G.paso === 'ubicar'){ if(ajEquipa && (ajPone || ajCamVa()) && ajMiTurno()) c = ajEquipaHtml(); else { ajEquipa = false; ajCam = null; } }
  else if(ajGuia.termino() || ajSeVioFin() && celebrando === D.mano && !ajFiesta && ajGuia.va()) c = ajGuia.finHtml();
  else if(ajSeVioFin() && celebrando === D.mano && !ajFiesta){
    const g = G.gana, em = AJ.esEmpate(G), bien = !em && !ajMiro() && g === ajMiLado(), casa = ajCasa(), pr = D.premios.map(p => `${esc(nombreSilla(p.id))} <b>+${p.gana}</b>`).join(' · ');
    c = `<div class="aj-res ${em ? '' : ajMiro() || bien || casa && g === 0 ? 'bien' : 'mal'}">${em ? '🤝 Empate' : ajPrac() ? g ? `🤖 Ganó ${ajQuienes(g)}` : '🏆 ¡Ganaste!' : casa ? g ? '🍺 Ganó la casa' : '🏆 ¡Ganó el grupo!' : `🏆 ¡Ganó ${esc(ajQuienes(g))}!`}</div>${ajLibre() ? '' : `<div class="aj-tit">${pr || (em ? 'Cada uno recupera lo que puso.' : 'Pierden lo que pusieron.')}</div>`}`;
    if(D.liquidada && ajMando()){ const pe = AJ.puedeEmpezar(D);
      c += `<div class="aj-tit">¿Dónde es la próxima?</div>${ajMapasHtml()}<div class="aj-pie"><button type="button" class="prin" data-aj="otra" ${pe.error ? 'disabled' : ''}>♟️ Otra partida</button>${ajPrac() ? '<button type="button" data-aj="salir">Salir</button>' : '<button type="button" data-aj="volver">Cambiar cómo se juega</button>'}${pe.error ? `<span>${esc(pe.error)}</span>` : ''}</div>`; }
    else if(D.liquidada && mios().length) c += ajLibre() ? `<div class="aj-pie"><button type="button" class="prin" data-aj="pido" ${(D.pideMano || []).includes(yo) ? 'disabled' : ''}>🙋 ${(D.pideMano || []).includes(yo) ? 'Listo: esperando a los demás' : 'Quiero otra'}</button></div>` : `<div class="aj-plata centro-otra pregunta">${preguntaPlataHtml((D.pideMano || []).includes(yo))}</div>`;
  }
  const ce = $('#aj-centro'); if(!(ce.contains(document.activeElement) && document.activeElement.type === 'range')) ajHtml('#aj-centro', c);
  ce.classList.toggle('equipa', !!(G && G.paso === 'ubicar')); ce.classList.toggle('chico', D.fase === 'fin'); ce.classList.toggle('espera', D.fase === 'espera' || !!(G && G.paso === 'armar'));
  ajInfo(); ajReloj(); ajCartelPone();
}
function ajPintar(){
  ajModo(); if(!ajEs()) return;
  if(!ajCorre && !(D.aj && ajFalta())) MusicaAjedrez.pone(AJ.musica(D));   // (con la jugada ya mostrada: si no, la música se adelanta)
  MusicaAjedrez.ambiente(D.aj && !AJ.armando(D) ? D.aj.mapa : '');   // desde que se ve el tablero (antes, solo la música)
  ajMedir(); ajPintarTablero(); ajPintarHud(); ajPintarPPT(); if(ajSeVioFin()) ajCelebrar();
}
function ajMedir(){ const t = $('#tablero'), y = t.getBoundingClientRect().top + window.scrollY; t.style.height = (ajCel() ? Math.max(260, window.innerHeight - y) : Math.max(420, window.innerHeight - y - 14)) + 'px'; }
window.addEventListener('resize', () => { if(typeof D !== 'undefined' && ajEs()) ajMedir(); });
// Primero el cartel grande; cuando se va, el resultado con la próxima partida (dueño, 2026-12-28). El que pierde también tiene el suyo (dueño, 2026-12-29). Sin cartel (empate), el resultado sale enseguida.
let ajFiesta = null;
function ajCelebrar(){
  if(celebrando === D.mano) return; celebrando = D.mano; celebrada = D.mano; clearTimeout(ajFiesta); ajFiesta = null;
  if(ajCartelFin()) ajFiesta = setTimeout(() => { ajFiesta = null; if(ajEs()) ajPintarHud(); }, 3600); else ajPintarHud();
}
function ajCartelFin(){
  const g = D.aj.gana, mira = ajMiro(), bien = mira || g === ajMiLado(); if(AJ.esEmpate(D.aj) || g == null) return;
  MusicaAjedrez.efecto(bien ? 'gana' : 'pierde', .5);   // (el tabernero festeja lo suyo)
  const pr = D.premios.map(p => `${nombreSilla(p.id)} +${p.gana}`).join(' · ');
  const gano = `Ganó ${ajQuienes(g)}`, solo = ajSolo(ajMiLado()), mio = !mira && ajMis().length > 0;
  if(!bien){ cartelGana(solo || !mio ? '¡PERDISTE!' : '¡PERDIERON!', gano, true); return true; }
  cartelGana(mio ? solo ? '¡GANASTE!' : '¡GANARON!' : `¡${gano.toUpperCase()}!`, pr ? (ajCasa() ? 'La casa paga: ' : 'Se reparten: ') + pr : ''); if(pr && !sinMovimiento()) setTimeout(lluviaMonedas, 600); return true;
}

// ---------- El reloj: 30 segundos por turno, o los que elija el GM (`D.ajSeg`) ----------
// Cada pantalla cuenta desde que terminó de ver la jugada anterior; el que avisa que se acabó es el GM. No se pierde el turno: se adelanta el incendio, una vez (dueño, 2026-12-26).
function ajSeAdelanta(A){
  const G = D.aj, prende = G.paso === 'jugar' && AJ.limite(G, G.ronda) > AJ.limite(A, G.ronda), t = $('#tablero');
  cartelFase(prende ? '🔥 ¡TARDE! EL FUEGO AVANZA YA' : `🔥 ¡TARDE! EL FUEGO SE ACERCA${ajFaltan3(G).replace(' 🔥', '')}`, 2200);
  MusicaAjedrez.efecto('tarde'); if(prende) MusicaAjedrez.efecto('fuego', .3);
  t.classList.remove('aj-tarde'); void t.offsetWidth; t.classList.add('aj-tarde'); clearTimeout(ajSeAdelanta.t); ajSeAdelanta.t = setTimeout(() => t.classList.remove('aj-tarde'), 2400);
}
// 🔥 El contador del incendio (dueño, 2026-12-27): cuántas rondas faltan. Se pone más intenso cuanto menos queda y, cada vez que baja, pega un salto (`ajMechaBaja`), más grande cuanto más cerca del cero.
function ajMecha(G){
  if(AJ.ritmo(G.fg) === 'no') return '<small>sin incendio</small>';
  const n = AJ.faltaFuego(G), ya = AJ.limite(G, G.ronda) > 0; if(!n) return '<small>🔥 quedarse en el fuego saca 2 por ronda</small>';
  return `<div class="aj-mecha n${Math.min(5, n)}"><i>${n}</i><small>${n === 1 ? ya ? '🔥 ¡avanza al terminar la ronda!' : '🔥 ¡se prende al terminar la ronda!' : `🔥 rondas para que ${ya ? 'avance el fuego' : 'se prenda el borde'}`}</small></div>`;
}
let ajMechaVa = {mano: -1, n: 0, t: 0, el: null};
function ajMechaBaja(G){
  const n = G && G.P && G.paso === 'jugar' ? AJ.faltaFuego(G) : 0, v = ajMechaVa; if(v.mano === D.mano && n && n < v.n) v.t = Date.now(); if(v.mano !== D.mano) v.t = 0; v.mano = D.mano; v.n = n;
  const e = document.querySelector('.aj-mecha i'), va = Date.now() - v.t; if(!e || e === v.el || va > 1300 || sinMovimiento()) return; v.el = e; const k = n <= 1 ? 2.6 : n === 2 ? 2.2 : n === 3 ? 1.9 : 1.5;   // (si el cuadro se vuelve a dibujar en el medio, sigue donde iba)
  const an = e.animate([{transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255,170,60,1)', filter: 'brightness(1)'}, {transform: `scale(${k})`, boxShadow: `0 0 ${14 * k}px ${5 * k}px rgba(255,110,30,.95)`, filter: 'brightness(1.7)', offset: .22}, {transform: `scale(${k * .85})`, offset: .55}, {transform: 'scale(1)', boxShadow: '0 0 0 22px rgba(255,120,40,0)', filter: 'brightness(1)'}], {duration: 1300, easing: 'ease-out'}); an.currentTime = va;
}
const ajFaltan3 = G => { const n = AJ.faltaFuego(G); return n > 0 && n <= 3 ? n === 1 ? ' · 🔥 FALTA 1' : ` · 🔥 FALTAN ${n}` : ''; };
const ajMeToca = () => D.aj.turno && ajCasa() ? soyGM : AJ.ubicando(D) ? ajEquipo(D.aj.turno) : AJ.leToca(D).some(esMia);
function ajReloj(){
  const e = $('#aj-reloj'), va = ajEs() && !ajCorre && !ajPPT.u && !ajFalta() && (AJ.enTablero(D) || AJ.ubicando(D)), con = ajEs() && AJ.conReloj(D), corre = va && con;
  if(con !== ajCon){ ajCon = con; if(con) ajDesde = Date.now(); }   // recién prendido en pleno turno: arranca entero
  // Un turno: desde que se terminó de ver la jugada anterior. Probar una casilla o usar un consumible no lo empieza de nuevo.
  const turno = va ? D.mano + '|' + (D.paso - (D.aj.usos || 0)) : ''; if(turno && turno !== ajTurno){ ajTurno = turno; ajDesde = Date.now(); if(D.aj.turno !== ajEnfoca.e || !(D.aj.sigue >= 0)) ajEnfoca(); ajEnfoca.e = D.aj.turno; if(ajMeToca()) MusicaAjedrez.efecto('turno'); }
  ajTurnoClave = corre ? turno : ''; ajAusente(va);
  const L = $('#tablero').classList, av = $('#aj-apuro');
  const cu = $('#aj-cuenta'); if(!corre){ cu.hidden = e.hidden = av.hidden = true; L.remove('aj-corre'); return; }
  const ya = D.aj.tarde === D.paso;
  const q = Math.max(0, Math.ceil(AJ.plazo(D) - (Date.now() - ajDesde) / 1000));
  e.hidden = false; if(e.textContent !== String(q)){ e.textContent = q; if(!ya && q > 0 && q <= 5) { MusicaAjedrez.efecto('tic', 0, ajMeToca() ? 1 : .5); if(q <= 3 && ajMeToca()) MusicaAjedrez.efecto('tic', .12, 1); } } const poco = !ya && q > 0 && q <= 10; e.classList.toggle('poco', !ya && q <= 10); L.toggle('aj-corre', poco);
  e.classList.toggle('ya', ya); if(ya) e.textContent = '🔥'; av.hidden = !poco && !ya;
  const tx = ya ? (ajEquipo(D.aj.turno) ? 'Se adelantó el incendio. Seguís jugando' : 'Se adelantó el incendio') : `🔥 En ${q} se adelanta el incendio`; if(av.textContent !== tx) av.textContent = tx; av.classList.toggle('ya', ya);
  // 3… 2… 1… en grande, en el medio (dueño, 2026-12-27). En el turno del otro, más suave.
  const tres = !ya && q > 0 && q <= 3; cu.classList.toggle('otro', !ajMeToca()); if(!tres) cu.hidden = true; else if(cu.hidden || cu.textContent !== String(q)){ cu.hidden = true; void cu.offsetWidth; cu.textContent = q; cu.hidden = false; }
  e.style.setProperty('--q', (q / AJ.plazo(D) * 360) + 'deg');
}
// «Que juegue la compu»: hace el turno entero, aunque sean dos o tres jugadas (el consumible, el ataque y el bicho del Summoner).
let ajCompu = null, ajCompuE = -1;
function ajCompuJuega(){ ajCompu = D.paso; ajCompuE = AJ.ubicando(D) ? -1 : D.aj.turno; ajHace(M => AJ.ubicando(M) ? AJ.poneSola(M) : AJ.mover(M, M.aj.turno, AJ.sigiloPrimero(M.aj, AJ.sugerir(M.aj, .3))), ajCompuVa()); }
// Los equipos de la compu los juega la pantalla de quien abrió la mesa; si no contesta (la cerró, se le durmió el teléfono), a los 8 segundos sigue la del que viene, y así. En la práctica, la única que hay.
const ajCompuVa = () => !!D && !!D.aj && AJ.compu(D, D.aj.turno);
function ajCompuTardo(){ if(ajPrac()) return 0; const l = [...new Set(AJ.activos(D).map(s => s.uid))].sort((a, b) => (b === D.ajAbre) - (a === D.ajAbre)), k = l.indexOf(yo); return k < 0 ? Infinity : k * 8000; }
// En la práctica juega según la dificultad. Las difíciles piensan de a ratitos (10 ms por vez, para que no se trabe la pantalla) hasta su tope de tiempo.
let ajPiensa = -1;
async function ajCompuPiensa(){
  if(ajPiensa === D.paso) return; const paso = ajPiensa = D.paso, niv = AJ.dificultad(D), g = AJ.pensar(JSON.parse(JSON.stringify(D.aj)), niv), tope = Date.now() + (AJ.DIFICULTADES[niv].ms || 200) * (AJ.eqMesa(D) > 2 ? .6 : 1); let r, ult = null;
  try{
    do { const t = Date.now(); do { r = g.next(Date.now() > tope); } while(!r.done && Date.now() - t < 10); if(!r.done) await dormir(4); if(!D || D.paso !== paso || !ajCompuVa()) return; } while(!r.done);
    const j = r.value; if(ajCompuVa()) await ajHace(M => AJ.mover(M, M.aj.turno, j), true);
  }catch(e){ console.error(e); if(D && D.paso === paso && ajCompuVa()) ajCompuJuega(); }
  finally{ if(ajPiensa === paso) ajPiensa = -1; }
}
setInterval(() => { if(ajCompu == null || !D || !ajEs() || ajCorre || ajManda || D.paso === ajCompu) return; if(AJ.enTablero(D) && D.aj.turno > 0 && D.aj.turno === ajCompuE) ajCompuJuega(); else ajCompu = null; }, 250);
// «Hace rato que no juega alguien» (dueño, 2026-12-26): pasado un minuto sin jugada, a los demás se les recuerda que pueden mover su ficha, y al GM, que puede pasar el turno. No le quita nada a nadie.
const AUSENTE_S = 60; let ajTurno = '', ajCon = false;
function ajAusente(va){
  const e = $('#aj-ausente'), ya = va && Date.now() - ajDesde > AUSENTE_S * 1000, b = $('#aj-saltear'); if(b){ b.classList.toggle('llama', !!ya); b.hidden = !soyGM && !ya; }
  let t = '';
  // (En la práctica no hay nadie esperando, y al que juega solo su equipo ya le dice «Te toca» el cartel de arriba: ahí no sale; dueño, 2027-01-01.)
  if(ya && !ajCompuVa() && !ajPrac()){ const G = D.aj, casa = G.turno && ajCasa(), pone = G.paso === 'ubicar', l = !casa && !pone ? AJ.leToca(D) : [], q = l.filter(x => !esMia(x)).map(nombreSilla), quien = q.length > 1 ? q.slice(0, -1).join(', ') + ' ni ' + q[q.length - 1] : q[0], mio = ajEquipo(G.turno), pasa = b ? ' Podés pasarle el turno' : '';
    if(casa) t = soyGM ? '⌛ El grupo te está esperando' : '⌛ Hace rato que no juega el tabernero';
    else if(pone) t = mio ? ajSolo(G.turno) ? '' : '⌛ Hace rato que falta poner un héroe: lo pone cualquiera de su equipo' : `⌛ Hace rato que ${ajQuienes(G.turno)} no pone su héroe.${pasa}`;
    else if(l.some(esMia)) t = '⌛ Te están esperando: te toca jugar';
    else t = `⌛ Hace rato que no juega ${quien}. ${mio ? `Pueden mover su héroe: toquen ${G.sigue >= 0 || G.hecho || G.debe ? 'al ' + AJ.TIPOS[G.P[AJ.libres(G, G.turno)[0]].rol].n : 'uno de los suyos'}` : pasa.trim()}`; }
  if(e.textContent !== t) e.textContent = t; e.hidden = !t;
}
setInterval(() => { if(typeof D !== 'undefined' && D && ajEs()){ ajReloj(); ajPracJuega(); const c = $('#aj-camara'); c.hidden = !(ajT && D.aj && D.aj.P); if(c.hidden){ ajCamara(false); ajTeclas(false); if(ajExp) ajQueEs(false); } } }, 300);
// En la práctica, la compu juega sola las suyas, con un respiro para que se llegue a ver.
const ajEspera = () => ajGuia.va() ? ajGuia.espera() : AJ.ubicando(D) ? AJ.eqMesa(D) > 2 ? 250 : 500 : D.aj.sigue >= 0 || D.aj.hecho || D.aj.debe ? 300 : ajSigueCam ? 1050 : AJ.eqMesa(D) > 2 ? 500 : 900;   // (que la cámara termine de llegar)
function ajPracJuega(){ if(ajCompuVa() && ajT && !ajCorre && !ajManda && !ajPPT.u && !ajFalta() && (AJ.enTablero(D) || AJ.ubicando(D)) && Date.now() - ajDesde > ajEspera() + ajCompuTardo()) AJ.ubicando(D) ? ajGuia.va() || ajCompuJuega() : ajGuia.va() ? ajGuia.rojo() : ajCompuPiensa(); }
let ajAvisa = false;
function ajAnfitrion(){
  if(!ajLleva1()) return; ajReloj();
  if(!ajTurnoClave || ajManda || ajAvisa || D.aj.tarde === D.paso || Date.now() - ajDesde < AJ.plazo(D) * 1000 + (soyGM || ajPrac() ? 900 : 2200)) return;
  const paso = D.paso; ajAvisa = true; conMesa(M => M.paso !== paso ? {error: ''} : AJ.tiempo(M)).catch(() => {}).then(() => { ajAvisa = false; });
}

// 🎥 El botón de la cámara (dueño, 2026-12-27): abre los controles, y dice cómo se hace con el mouse o con los dedos.
const ajCamSigue = () => { const b = $('#aj-cam-sigue'); b.classList.toggle('va', ajSigueCam); b.setAttribute('aria-pressed', ajSigueCam); b.textContent = `🎯 Seguir al que le toca: ${ajSigueCam ? 'sí' : 'no'}`; };
function ajCamara(si){ ajCamSigue(); if(si !== false) ajTeclas(false); const c = $('#aj-cam-caja'), b = $('#aj-cam'), va = si == null ? c.hidden : si; if(c.hidden === !va) return; c.hidden = !va; b.classList.toggle('va', va); b.setAttribute('aria-expanded', va);
  $('#aj-cam-nota').textContent = matchMedia('(pointer:coarse)').matches ? 'También con dos dedos, en cualquier momento: abrilos o cerralos para acercar o alejar, y giralos para girar el tablero; los dos juntos para arriba o para abajo, más o menos desde arriba.' : 'También con el mouse: la rueda acerca, arrastrar gira, y arrastrar apretando la rueda corre el mapa. Doble clic: ver todo.'; }
// ⌨️ Las teclas, en la compu (dueño, 2026-12-27: «que haya algún lugar en el mapa para ver los hotkeys»). La lista sale de acá, y las teclas hacen lo que dice cada renglón.
const AJ_TECLAS = [
  ['Tu turno', [['Tab', 'Elegir al siguiente héroe'], ['A', 'Ataque'], ['1', 'Primer skill'], ['2', 'Segundo skill'], ['3', 'Consumible'], ['Enter', 'Confirmar'], ['← →', 'Girar el cepo o el muro'], ['F', 'Terminar el turno'], ['Esc', 'Cancelar']]],
  ['Para ver', [['Q', 'Consumibles'], ['W', 'Cooldowns'], ['E', '¿Qué es?'], ['R', 'Todo el tablero'], ['T', 'Roles'], ['Z', 'Zonas de los rivales'], ['C', 'Crónica'], ['M', 'Música']]],
  ['Con el mouse', [['Clic derecho', 'Cancelar'], ['Rueda', 'Acercar y alejar'], ['Arrastrar', 'Girar la cámara'], ['Arrastrar con rueda', 'Mover el mapa']]]];
function ajTeclas(si){ const c = $('#aj-teclas-caja'), b = $('#aj-teclas'), va = si == null ? c.hidden : si; if(c.hidden === !va) return; if(va) ajCamara(false); c.hidden = !va; b.classList.toggle('va', va); b.setAttribute('aria-expanded', va);
  if(va) c.innerHTML = AJ_TECLAS.map(([t, l]) => `<section><b>${t}</b><dl>${l.map(([k, q]) => `<dt><kbd>${k}</kbd></dt><dd>${q}</dd>`).join('')}</dl></section>`).join(''); }
// ---------- Clics ----------
function ajClic(ev){
  if(ev.target.closest('[data-plata]')) return clicPlata(ev);
  if(ajGuia.va() && ev.target.closest('#aj-guia,a')) return; if(ev.target.closest('[data-aj-eq],[data-aj-mis]') && ajGuia.frena('boton', ev.target)) return;
  { const q = ev.target.closest('[data-aj-eq]'); if(q && D && D.aj && AJ.enTablero(D)){ const e = +q.dataset.ajEq; ajSoltarPend(); ajLista = ''; if(ajFija || ajMira) ajCierraPlaca(); ajVeEq = ajVeEq === e ? -1 : e; return ajPintarHud(); } const v = ev.target.closest('[data-aj-ver]'); if(v && ajVeEqVa()) return ajVerHeroe(+v.dataset.ajVer); }
  if(ev.target.closest('[data-aj-mis],[data-aj="lista"]')){ ajVeEq = -1; if(!ajConLista()) return; ajLista = ajListaVa() ? '' : D.mano + '|' + D.paso; if(ajFija || ajMira) ajCierraPlaca(); return ajPintarHud(); }
  const b = ev.target.closest('button'); if(!b || !D || b.disabled) return; if(ajGuia.frena('boton', b)) return;
  if(b.dataset.ajHeroe){ const i = +b.dataset.ajHeroe, p = ajP()[i]; if(!p || !ajConLista() || !ajPuede(i)) return; if(ajSigueCam) ajT.enfoca(ajCuadro(), [p.p]); return ajToca({f: i, c: p.p}); }
  if(b.dataset.ajBlanco){ const o = ajMenuVa() && ajMiTurno() && ajAQuien(ajSel.arma).find(x => x.b === +b.dataset.ajBlanco); if(!o) return; const q = ajTocado(o); if(ajPendiente() && ajPend.q.c === q.c && Date.now() - ajElegidoA < 350) return; ajElegidoA = Date.now(); return ajToca(q, true); }
  if(b.dataset.aj === 'blancos'){ if(!ajSel) return; ajSoltarPend(); ajSel.menu = ''; ajSel.arma = 'ataque'; ajPintarTablero(); return ajPintarHud(); }
  if(b.dataset.ajX) return ajCierraPlaca(); if(b.closest('#aj-barra') && b.dataset.ajDet && Date.now() < ajNoClic){ ajNoClic = 0; return; } const q = b.dataset; if(!/^gira/.test(q.ajAcc || '') && q.ajAcc !== 'si' && q.ajAcc !== 'no' && !(q.ajAcc && ajPideOk(q.ajAcc))) ajSoltarPend();
  if(q.ajModo) return conMesa(M => AJ.configurar(M, {modo: q.ajModo})).then(avisar);
  if(q.ajQueda){ if(!ajSel || !ajMiTurno()) return; const i = ajSel.i, e = D.aj.turno, it = q.ajQueda; return ajHace(M => AJ.mover(M, e, {i, elige: it})); }
  if(q.ajAyuda){ ajAyuda = ajAyuda === q.ajAyuda ? '' : q.ajAyuda; return ajPintarHud(); }
  if(b.dataset.ajSentar != null && b.closest('.aj-sentate')) return ajSentarme(b.dataset.ajSentar);
  if(q.ajInvita) return dueloInvita(q.ajInvita);
  if(b.dataset.ajTraer != null) return abrirPlata('sentar');
  if(b.id === 'aj-que-es') return ajQueEs(); if(b.id === 'aj-ve-it') return ajVerItems(!ajVeIt); if(b.id === 'aj-ve-cd') return ajVerCd(!ajVeCd); if(b.id === 'aj-ve-rol') return ajVerRol(!ajVeRol); if(b.id === 'aj-ve-zona') return ajVerZona(!ajVeZona);
  if(b.id === 'aj-teclas') return ajTeclas(); if(b.id === 'aj-cam'){ ajCamara(); return; } if(b.id === 'aj-cam-sigue'){ ajSigueCam = !ajSigueCam; try{ localStorage.setItem('ajCamSigue', ajSigueCam ? '1' : '0'); }catch(_){} ajCamSigue(); return ajSigueCam ? ajEnfoca() : ajT.camaraMueve('todo'); } if(q.ajCam) return ajT.camaraMueve(q.ajCam);
  if(q.ajObs) return conMesa(M => AJ.ponerObstaculos(M, q.ajObs)).then(avisar);
  if(q.ajCajas) return conMesa(M => AJ.ponerCajas(M, q.ajCajas)).then(avisar);
  if(q.ajFuego) return conMesa(M => AJ.ponerFuego(M, q.ajFuego)).then(avisar);
  if(q.ajPlata) return conMesa(M => AJ.configurar(M, {plata: q.ajPlata === '1'})).then(avisar);
  if(q.ajCada){ const k = num(q.ajCada); return conMesa(M => AJ.configurar(M, {monto: Math.max(1, AJ.monto(M) + k)})).then(avisar); }
  if(q.ajDif) return conMesa(M => { M.ajDif = q.ajDif; return {}; }).then(avisar);
  if(q.ajTiempo) return conMesa(M => { const n = num(q.ajTiempo); M.ajReloj = n > 0; if(n) M.ajSeg = n; return {}; }).then(avisar);
  if(q.ajEq) return conMesa(M => AJ.configurar(M, {eq: num(q.ajEq)})).then(avisar);
  if(q.ajFichas) return conMesa(M => AJ.configurar(M, {fichas: num(q.ajFichas)})).then(avisar);
  if(q.ajLado) return conMesa(M => AJ.cambiarLado(M, q.ajLado)).then(avisar);
  if(q.ajMapa) return conMesa(M => AJ.elegirMapa(M, q.ajMapa)).then(avisar);
  if(q.ajMas){ const s = D.sillas.find(x => x.id === q.sid); ajMonto[s.id] = Math.max(1, Math.min(s.f, (ajMonto[s.id] || 1) + num(q.ajMas))); return ajPintarHud(); }
  if(q.ajPone){ const n = ajMonto[q.ajPone]; return conMesa(M => AJ.poner(M, q.ajPone, n)).then(avisar); }
  if(q.ajPor){ const k = num(q.ajPor); return k === AJ.por(D) ? null : conMesa(M => AJ.porJugador(M, k)).then(avisar); }
  if(q.ajBicho){ if(ajMiTurno() && ajSel && ajSel.arma === 'invocar' && AJ.enTablero(D)){ ajSel.bi = q.ajBicho; ajPintarTablero(); ajPintarHud(); } return; }
  if(q.ajItem){ if(!ajMiTurno()) return; ajPoAhora(); const x = ajEd(); if(x.paso === 'da' && ajOtro()) x.da = q.ajItem; else { if(x.it !== q.ajItem) x.da = ''; x.it = q.ajItem; } return ajPintarHud(); }
  if(q.ajItcam){ if(ajMiTurno() && AJ.ubicando(D)) ajCambia(+q.ajItcam); return; }
  if(q.aj === 'azar'){ if(!ajMiTurno() || !AJ.ubicando(D)) return; const x = AJ.heroeAlAzar(D.aj, D.aj.turno, ajPone); ajSoltarPend(); ajPone = x.r; ajPoAhora(); Object.assign(ajPo, {it: x.it, da: '', bi: x.bi, paso: 'it', azar: true}); ajEquipa = false; ajPintarTablero(); return ajPintarHud(); }
  if(q.aj === 'azarit'){ if(!ajMiTurno() || !ajPone && !ajCamVa()) return; const x = ajEd(); Object.assign(x, {it: AJ.itemAlAzar(D.aj, D.aj.turno, x === ajCam ? D.aj.P[x.i].rol : ajPone, [...ajOtros().map(p => p.it), x.it]), da: ''}); return ajPintarHud(); }
  if(q.ajPoner){ ajPone = q.ajPoner; ajPoAhora(); ajEquipa = false; ajSoltarPend(); ajPintarTablero(); return ajPintarHud(); }
  if(q.aj === 'atras'){ const x = ajEd(); if(x.paso === 'da'){ x.paso = 'it'; x.da = ''; } else if(x === ajCam){ ajCam = null; ajEquipa = false; } else { ajPone = ''; ajEquipa = false; ajPintarTablero(); } return ajPintarHud(); }
  if(q.aj === 'equipado'){
    const x = ajEd(); if(ajOtro() && x.paso !== 'da'){ x.paso = 'da'; x.da = ''; ajPintarHud(); $('#aj-centro').scrollTop = 0; return; } if(x.paso === 'da' && !x.da) return;
    if(x === ajCam){ const e = D.aj.turno, {i, it, da} = x; ajCam = null; ajEquipa = false; ajPintarHud(); return it === ajP()[i].it ? null : conMesa(M => AJ.cambiaItem(M, e, i, it, da)).then(avisar); }
  }
  if(q.aj === 'equiparbi'){ ajPoAhora(); ajPo.bi = ''; ajPintarTablero(); return ajPintarHud(); }   // vuelven los tres botones
  if(q.aj === 'equipar' || q.aj === 'verbi' || q.aj === 'equipado'){ ajCam = null; ajPoAhora(); ajEquipa = q.aj !== 'equipado'; if(ajEquipa){ ajPo.vio = true; ajPo.paso = q.aj === 'verbi' ? 'bi' : 'it'; } ajPintarHud(); if(ajEquipa) $('#aj-centro').scrollTop = 0; return; }
  if(q.aj === 'listo') return conMesa(M => AJ.listo(M)).then(avisar);
  if(q.aj === 'volver') return conMesa(M => AJ.volver(M)).then(avisar);
  if(q.aj === 'salir') return salirPractica();
  if(q.aj === 'basta') return conMesa(M => AJ.rendirse(M, 0)).then(avisar);
  if(q.aj === 'pido') return pedirMano();
  if(q.aj === 'otra') return otraMano();
  if(q.ajAcc) return ajAccion(q.ajAcc);
}
// La skill o el consumible sin blanco (Sigilo, Provocar, la Pota…) que está esperando el ✔ sobre la ficha (dueño, 2026-12-27).
const ajUsando = () => ajSel && ajSel.usa && !ajSel.salta ? ajDe(ajSel.arma).find(o => o.b < 0 && o.c == null) || null : null;
// ¿Lo que está por confirmarse es lo de ese botón? Se confirma con el ✔ de la ficha o tocando el mismo botón (dueño, 2026-12-26).
// ¿Hay algo por confirmar? El ✔ y el ✕ están sobre el tablero y también abajo, entre los botones (dueño, 2026-12-27: «hay veces que es más fácil tocar el menú»).
const ajFaltaOk = () => ajPendiente() || !!ajSel && (ajSel.at !== ajP()[ajSel.i].p || !!ajUsando());
const ajOkHtml = que => `<div class="aj-grupo pide"><span>Confirmar</span><div><button type="button" class="aj-acc si" data-aj-acc="si"><b>✔ Confirmar</b><small>${que}</small></button><button type="button" class="aj-acc no" data-aj-acc="no" aria-label="Cancelar" title="Cancelar"><b>✕</b></button></div></div>`;
// (La que dejó un héroe nunca es una trampa.)
const ajTrampa = () => AJ.cajasDe(D.aj, ajSel.i, ajSel.cam).some(c => !AJ.caja(D.aj, c).it);
const ajCajaOk = () => `<div class="aj-grupo pide"><span>¿Junta la cajita?</span><div><button type="button" class="aj-acc si" data-aj-acc="si"><b>🎁 Juntarla</b><small>${ajTrampa() ? 'puede ser trampa: −1' : 'no es una trampa'}</small></button><button type="button" class="aj-acc sin" data-aj-acc="sin"><b>↪ No juntarla</b><small>va por otro lado</small></button><button type="button" class="aj-acc no" data-aj-acc="no" aria-label="Cancelar" title="Cancelar"><b>✕</b></button></div></div>`;
const ajPideOk = t => !!ajSel && t !== 'si' && t !== 'sin' && t !== 'no' && (ajPendiente() ? t === (ajSel.salta ? 'salta' : ajSel.arma) : t === ajSel.arma && !!ajUsando());
let ajElegidoA = 0;   // cuándo se eligió: un doble toque sin querer no confirma
function ajAccion(t){
  if(!t || ajGuia.frena('acc', t === 'nada?' ? 'nada' : t)) return; if(t === 'girai' || t === 'girad') return ajGira(t === 'girai' ? 1 : -1); if(t === 'nada?') return ajTerminaEnter();
  if(ajPideOk(t)){ if(Date.now() - ajElegidoA < 350) return; t = 'si'; }
  if(ajPendiente() && (t === 'si' || t === 'no')){ const q = ajPend.q; if(t === 'si') return ajToca(q, true); ajSoltarPend(); ajPintarTablero(); return ajPintarHud(); }
  if(!ajSel || !ajMiTurno()) return; if(ajP()[ajSel.i].nue) return toast('Primero elegí con cuál te quedás.');
  if(t === 'sin'){ if(!ajDudaVa()) return; ajSel.sin = true; t = 'queda'; }   // va por el otro lado
  // El ✔ y el ✕ de la ficha: lo que se está por usar; si no, la casilla.
  const us = ajUsando(); if(t === 'si'){ if(us) return ajConfirmar(us); t = 'queda'; }
  if(t === 'no'){ if(us){ ajSel.arma = 'ataque'; ajSel.usa = false; ajLenguaSola(); ajPintarTablero(); return ajPintarHud(); } t = 'volver'; }
  if(t === 'nada') return ajSel && D.aj.hecho && !(D.aj.sigue >= 0) && ajSel.at === ajP()[ajSel.i].p ? ajGuarda() : ajConfirmar(null);
  // El ✔: se queda en esa casilla. Si todavía no actuó, le sigue tocando; si ya actuó, con esto terminó.
  if(t === 'queda'){ const {i, at, via, sin} = ajSel, e = D.aj.turno; return ajHace(M => AJ.mover(M, e, {i, at, via, ...(sin ? {sin} : {}), t: '', b: -1, queda: true, espera: true})); }
  if(t === 'volver'){ const i = ajSel.i; ajDeshacer(); if(ajP()[i].hizo) ajElegirFicha(i); ajPintarTablero(); return ajPintarHud(); }
  const bl = ajCel() ? ajAQuien(t) : [];
  if(bl.length){ const solo = bl.length === 1 && !ajYCorre(t); ajSoltarPend(); ajElegidoA = Date.now(); Object.assign(ajSel, {arma: t, salta: false, usa: false, menu: solo ? '' : t}); if(solo) return ajToca(ajTocado(bl[0]), true); ajPintarTablero(); return ajPintarHud(); }
  if(t === 'salta'){ ajSel.salta = !ajSel.salta; ajSel.usa = false; }
  else {
    const o = ajDe(t)[0];   // (se confirma con el ✔ sobre la ficha, no acá: dueño, 2026-12-27)
    // Ya estaba elegida: el ataque recuerda qué falta; una skill o un consumible se sueltan (y se puede volver a caminar).
    if(ajSel.arma === t && !ajSel.salta){ if(t === 'ataque') return toast('Ahora tocá en el tablero a quién le pega.'); ajSel.arma = 'ataque'; ajSel.usa = false; ajPintarTablero(); return ajPintarHud(); }
    ajElegidoA = Date.now(); ajSel.arma = t; ajSel.bi = ''; ajSel.salta = false; ajSel.usa = !!(o && o.b < 0 && o.c == null);
  }
  ajPintarTablero(); ajPintarHud();
}
document.addEventListener('keydown', ev => {
  if(!ajEs() || /INPUT|SELECT|TEXTAREA/.test((ev.target || {}).tagName) || !ajSel) return;
  if(ev.key === 'Escape'){ if(!document.querySelector('.cfj-fondo')) ajCancela(); } else if(ev.key === 'Enter' && document.activeElement.tagName !== 'BUTTON'){ ev.preventDefault(); if(ajPendiente() || ajUsando() || ajSel.at !== ajP()[ajSel.i].p) ajAccion('si'); else if(!ev.repeat && ajMiTurno() && !document.querySelector('.cfj-fondo')) toast('No hay nada que confirmar. Para terminar el turno: F.'); }   // (sin `preventDefault`, la misma pulsación contestaba la pregunta)
});
// El Summoner ya jugó y se termina el turno sin usar al bicho.
const ajGuarda = () => { const e = D.aj.turno; ajDeshacer(); return ajHace(M => AJ.mover(M, e, {guarda: true})); };
// Con la F se termina el turno (Enter solo confirma): pregunta antes (dueño, 2026-12-27).
async function ajTerminaEnter(){
  if(!ajMiTurno() || document.querySelector('.cfj-fondo')) return; const paso = D.paso, i = ajSel.i, p = ajP()[i], inv = AJ.esInv(p);
  if(inv && !D.aj.hecho && !p.hizo && !p.mov && ajSel.at === p.p) return toast('Todavía no hizo nada. Para elegir a otro, cancelá.');
  const falta = p.hizo && p.mov ? 'Ya se movió y usó la acción' : p.hizo ? 'Todavía le queda el movimiento' : p.mov ? 'Todavía le queda la acción' : 'Todavía no se movió ni usó la acción';
  if(!(await Confirmar.preguntar(`${falta}${p.it && !AJ.ITEMS[p.it].solo ? '. También tiene un consumible' : ''}.`, {icono: '🏁', titulo: inv && !D.aj.hecho ? `¿Listo el ${ajNomBicho(i)}?` : `¿Terminar el turno del ${AJ.TIPOS[p.rol].n}?`, si: inv && !D.aj.hecho ? 'Listo' : 'Terminar turno', no: 'Seguir jugando'})) || !D || D.paso !== paso || !ajSel || ajSel.i !== i) return;
  ajAccion('nada');
}
// Teclas de los botones, en la compu (dueño, 2026-12-27): A el ataque, 1 y 2 los skills, 3 el consumible. Lo mismo que tocar el botón; si está apagado, dice por qué.
const AJ_TECLA = {a: ['.atq', 0], 1: ['.sk', 0], 2: ['.sk', 1], 3: ['.it', 0]};
document.addEventListener('keydown', ev => { if(/^Arrow(Left|Right)$/.test(ev.key) && ajEs() && ajGiros().length && !document.querySelector('.cfj-fondo')){ ev.preventDefault(); ajGira(ev.key === 'ArrowLeft' ? 1 : -1); } });
document.addEventListener('keydown', ev => {
  const t = AJ_TECLA[ev.key.toLowerCase()]; if(!t || ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || ajCel() || !ajEs() || !AJ.enTablero(D) || !ajMiTurno() || /INPUT|SELECT|TEXTAREA/.test((ev.target || {}).tagName)) return;
  if(document.querySelector('.cfj-fondo') || !$('#velo-reglas').hidden || !$('#cronica').hidden) return;
  if(!ajSel) return toast('Primero elegí un héroe: tocalo, o con Tab.');
  const b = document.querySelectorAll('#aj-barra .aj-acc' + t[0])[t[1]]; if(!b) return t[0] === '.it' ? toast('No lleva ningún consumible.') : undefined;
  if(b.disabled) return toast(`${b.querySelector('b').firstChild.textContent.trim()}: ${b.querySelector('small').textContent}`); b.click();
});
// Las de mirar: sirven también en el turno del otro. La F termina el turno. Con la Crónica abierta, la C la cierra.
document.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase(); if(!'qwertzfcm'.includes(k) || k.length > 1 || ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || ajCel() || !ajEs() || /INPUT|SELECT|TEXTAREA/.test((ev.target || {}).tagName)) return;
  if(document.querySelector('.cfj-fondo') || !$('#velo-reglas').hidden) return; if(k === 'm') return $('#btn-musica').click(); if(k === 'c') return $('#btn-cronica').click();
  if(!$('#cronica').hidden || $('#aj-camara').hidden) return;
  if(k === 'f'){ if(ajGuia.va() && ajGuia.estado.her >= 0 || !ajMiTurno() || !AJ.enTablero(D)) return; if(!ajSel) return toast('Primero elegí un héroe: tocalo, o con Tab.'); ev.preventDefault(); return ajAccion('nada?'); }
  if(k === 'r') return ajT.camaraMueve('todo'); $({q: '#aj-ve-it', w: '#aj-ve-cd', e: '#aj-que-es', t: '#aj-ve-rol', z: '#aj-ve-zona'}[k]).click();
});
document.addEventListener('keydown', ev => { if(ev.key === 'Escape' && !$('#aj-teclas-caja').hidden) ajTeclas(false); });
// Tab, en la compu (dueño, 2026-12-27): en tu turno, elige al siguiente héroe tuyo que puede jugar, de izquierda a derecha (con Mayúsculas, al revés). Los de un compañero no: esos se piden tocándolos.
document.addEventListener('keydown', ev => {
  if(ev.key !== 'Tab' || ev.ctrlKey || ev.altKey || ev.metaKey || ajCel() || !ajEs() || !AJ.enTablero(D) || !ajMiTurno() || !ajT || /INPUT|SELECT|TEXTAREA/.test((ev.target || {}).tagName)) return;
  if(document.querySelector('.cfj-fondo') || !$('#velo-reglas').hidden || !$('#cronica').hidden) return;   // (con algo abierto, el Tab de siempre)
  const l = ajP().map((p, i) => i).filter(i => ajPuede(i) && ajManejo(i)).sort((a, b) => ajT.pantalla(ajP()[a].p).x - ajT.pantalla(ajP()[b].p).x || a - b); if(!l.length) return;
  ev.preventDefault(); if(ajGuia.frena('tecla')) return; if(document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const k = ajSel ? l.indexOf(ajSel.i) : -1, i = l[k < 0 ? ev.shiftKey ? l.length - 1 : 0 : (k + (ev.shiftKey ? l.length - 1 : 1)) % l.length];
  if(ajSel && ajSel.i === i) return;   // es el único: no se le deshace nada
  ajMira = null; ajFija = null; ajDeshacer(); ajElegirFicha(i); ajPintarTablero(); ajPintarHud(); ajInfo();
});
// ✕ con el botón derecho, en la compu (dueño, 2026-12-27), o con Esc: deshace de a un paso, de lo último a lo primero. La placa abierta, lo que espera el ✔, la skill o el consumible elegidos, los pasos dados y, por último, suelta al héroe.
function ajCancela(){
  if(!ajEs() || ajCorre || ajManda) return;
  if(ajFija || ajMira) return ajCierraPlaca(); if(ajGuia.frena('tecla')) return;
  if(ajVeEqVa()){ ajVeEq = -1; if(ajFija || ajMira) ajCierraPlaca(); return ajPintarHud(); }
  if(ajListaVa()){ ajLista = ''; return ajPintarHud(); }
  if(ajExp) return ajQueEs(false);
  if(ajPendiente() || ajUsando()) return ajAccion('no');
  if(!ajSel || !ajMiTurno()) return;
  const i = ajSel.i, p = ajP()[i];
  const de = ajSel.salta ? '' : ajSel.arma; ajSel.salta = ajSel.usa = false; ajSel.arma = 'ataque'; ajLenguaSola();
  if(ajSel.arma !== de){}   // soltó la skill o el consumible
  else if(ajSel.at !== p.p){ ajDeshacer(); ajElegirFicha(i); }
  else if(!p.hizo && !p.mov) ajDeshacer();
  ajPintarTablero(); ajPintarHud();
}
{ let baja = null; const en = ev => ev.pointerType === 'mouse' && ev.button === 2 && ev.target.closest && ev.target.closest('#tablero') && ajEs();   // (arrastrando con el derecho, gira la cámara: eso no cancela)
  document.addEventListener('pointerdown', ev => { baja = en(ev) ? {x: ev.clientX, y: ev.clientY} : null; }, true);
  document.addEventListener('pointerup', ev => { const b = baja; if(ev.button !== 2) return; baja = null; if(b && en(ev) && Math.hypot(ev.clientX - b.x, ev.clientY - b.y) < 8) ajCancela(); });
  document.addEventListener('contextmenu', ev => { if(!ajCel() && ajEs() && AJ.enTablero(D) && ev.target.closest && ev.target.closest('#tablero')) ev.preventDefault(); }); }
function ajEnganchar(){ const t = $('#tablero'); t.addEventListener('click', ajClic);
  t.addEventListener('input', ev => { const i = ev.target.dataset.ajBarra; if(!i) return; ajMonto[i] = num(ev.target.value); const c = ev.target.closest('.aj-pone'); c.querySelector('.aj-monto').textContent = ev.target.value; c.querySelector('[data-aj-pone]').textContent = `🪙 Poner ${ev.target.value}`; }); 
  t.addEventListener('change', ev => { if(ev.target.dataset.ajLadoA){ const i = ev.target.dataset.ajLadoA, a = num(ev.target.value); ev.target.blur(); return void conMesa(M => AJ.cambiarLado(M, i, a)).then(avisar); } if(ev.target.dataset.ajBarra){ ev.target.blur(); ajPintarHud(); } }); }

// ---------- El panel del costado ----------
function ajPanelHtml(){
  const G = D.aj;
  if(D.fase === 'espera') return `<h2>${AJ.MODOS[AJ.modo(D)].ico} ${AJ.MODOS[AJ.modo(D)].n}</h2><p>${ajComoTxt()} ${ajCasa() ? 'Son mínimo tres héroes, entre todos, y el tabernero pone la misma cantidad. ' : AJ.eqMesa(D) > 2 ? 'Todos los equipos llevan los mismos héroes, y es todos contra todos. ' : 'Los dos lados llevan los mismos héroes. '}${AJ.eqMesa(D) > 2 ? 'Gana el último en pie.' : 'Gana el que voltea a todos los del otro.'}</p>`;
  if(D.fase === 'fin') return `<h2>Partida terminada</h2>${ajSeVioFin() && !D.liquidada ? '<p class="chico">El tabernero está pagando… (hace falta que el GM tenga abierta la taberna)</p>' : ''}`;
  if(G.paso === 'armar') return `<h2>Antes de empezar</h2><p class="chico">${AJ.cuantas(D)} héroes por ${AJ.eqMesa(D) > 2 ? 'equipo' : 'lado'}, sin repetir dentro del equipo. Se eligen de a uno, al ponerlos, viendo lo que ya pusieron los demás.</p>`;
  return `<h2>${esc(ajEstadoTxt().replace(/^[^\p{L}¿¡]+/u, ''))}</h2><p class="chico">Un héroe por turno: tiene un movimiento y una acción (un ataque o un skill), en el orden que quieras. Caminando se puede pasar por donde hay un aliado, sin quedarse ahí. El Summoner y su bicho comparten el turno: juegan los dos, en el orden que quieras; el recién invocado, desde la ronda siguiente; el avispón, en la misma. Los equipos se turnan siempre: si uno tiene menos héroes, los suyos vuelven a jugar hasta que termina la ronda. ${ajCel() ? 'Dejá el dedo apoyado en un héroe para ver qué hace. Con dos dedos movés la cámara: abrilos para acercar, y los dos juntos para arriba, abajo o los costados cambian el ángulo.' : 'Pasá el mouse por un héroe para ver qué hace. El tablero se gira arrastrando, se acerca con la rueda y se corre arrastrando con la rueda apretada. Tab pasa de un héroe tuyo a otro, A es el ataque, 1 y 2 los skills, 3 el consumible, y el botón derecho cancela, de a un paso.'}</p>`;
}
// Sentarse: por plata, con el cartel de siempre; amistoso, directo. El GM también puede sentarse, entre jugadores.
function ajSentarHtml(libres){
  if(ajPrac()) return '';
  const tengo = mios().length, lleno = AJ.modo(D) === 'duelo' ? D.sillas.filter(s => !s.sale).length >= 2 : D.sillas.length >= TC.MAX_SILLAS;
  if(lleno) return tengo ? '' : `<p class="chico">${AJ.modo(D) === 'duelo' ? 'Es un duelo y ya están los dos: podés mirar.' : 'La mesa está llena (6 sillas).'}</p>`;
  if(tengo && AJ.modo(D) === 'duelo') return '';
  if(DUELO) return tengo ? '' : '<h3>Sentarse a la mesa</h3><div class="botones"><button type="button" class="prin" data-aj-sentar="">🪑 Sentarme</button></div>';
  const gm = soyGM && AJ.dos(D) && !D.sillas.some(s => s.casa) ? '<button type="button" data-aj-sentar="">🍺 Sentarme como el tabernero</button>' : '';
  if(!libres.length && !gm) return !tengo && !misFichas.length && !soyGM ? '<p class="chico">No tenés personajes en esta partida.</p>' : '';
  return `<h3>Sentarse a la mesa</h3><div class="botones">${ajLibre() ? libres.map(f => `<button type="button" class="${libres.length < 3 ? 'prin' : ''}" data-aj-sentar="${esc(f.id)}">🪑 ${esc(f.nombre)}</button>`).join('') : libres.length ? '<button class="prin" id="btn-sentar">🪑 Sentarme</button>' : ''}${gm}</div>${ajLibre() ? '' : '<p class="chico">Elegís con cuánta plata de tu ficha entrás.</p>'}`;
}
function ajSentarme(id){
  if(DUELO) return conMesa(M => AJ.sentar(M, dueloSilla())).then(avisar);
  const f = misFichas.find(x => x.id === id), s = TC.silla({tipo: 'pj', uid: yo, fichaId: f ? id : '', n: f ? f.nombre : 'El tabernero', f: 0}); if(!f) s.casa = true;
  return conMesa(M => AJ.sentar(M, s)).then(avisar);
}
function ajPintarGM(p){
  const prac = ajPrac(), casa = ajCasa(), juega = !ajCorre && (AJ.enTablero(D) || AJ.ubicando(D)), mt = juega && casa && D.aj.turno === 1;
  p.hidden = false;
  p.innerHTML = `<h2>${prac ? '🤖 La práctica' : soyGM ? '🍺 El tabernero' : '♟️ La mesa'}</h2><p class="chico">${prac ? AJ.eqMesa(D) > 2 ? `Vos contra ${AJ.eqMesa(D) - 1} compus, cada una por su lado: gana el último en pie.` : 'Vos contra la compu, en tu pantalla.' : soyGM ? casa ? `Jugás contra el grupo. Esta pantalla lleva el reloj${ajLibre() ? '' : ' y paga cada partida'}: dejala abierta.` : ajLibre() ? 'Juegan entre ellos. Podés mirar o sentarte.' : 'Juegan entre ellos. Esta pantalla paga cada partida: dejala abierta.' : 'La acomoda cualquiera de los sentados.'}</p>
    <label class="aj-check">🔥 Incendio <select id="aj-fuego">${Object.entries(AJ.FUEGOS).map(([k, f]) => `<option value="${k}"${k === AJ.ritmo(D.ajFuego) ? ' selected' : ''}>${f.n}${f.desde ? ` (ronda ${f.desde})` : ''}</option>`).join('')}</select></label>
    <label class="aj-check"><input type="checkbox" id="aj-con-reloj" ${AJ.conReloj(D) ? 'checked' : ''} ${AJ.ritmo(D.ajFuego) === 'no' ? 'disabled' : ''}> ⏱ Turnos con reloj</label>
    <label class="aj-check">Duración <select id="aj-seg" ${AJ.conReloj(D) ? '' : 'disabled'}>${AJ.SEGUNDOS.map(n => `<option value="${n}"${n === AJ.segundos(D) ? ' selected' : ''}>${n} segundos</option>`).join('')}</select></label>
    <label class="aj-check">🎁 Cajitas <select id="aj-cajas">${Object.entries(AJ.CAJAS).map(([k, x]) => `<option value="${k}"${k === AJ.ritmoCajas(D.ajCajas) ? ' selected' : ''}>${x.n}${x.cada ? x.cada > 1 ? ` (cada ${x.cada} rondas)` : ' (todas las rondas)' : ''}</option>`).join('')}</select></label>
    <p class="chico">${AJ.ritmo(D.ajFuego) === 'no' ? `Sin incendio no hay reloj.${D.ajReloj ? ' Si lo prendés, el reloj vuelve.' : ''}` : 'Al que se le acaba el tiempo no pierde el turno, pero el incendio se adelanta una ronda.'} El incendio se puede cambiar en plena partida.</p>
    ${prac ? `<label class="aj-check">🤖 La compu <select id="aj-dif">${Object.entries(AJ.DIFICULTADES).map(([k, x]) => `<option value="${k}"${k === AJ.dificultad(D) ? ' selected' : ''}>${x.n}</option>`).join('')}</select></label>` : ''}
    ${soyGM && !prac && D.sillas.length ? `<h3>En la mesa</h3><ul class="lista-gm">${D.sillas.map(s => `<li><span>🧑 ${esc(s.n)}${ajLibre() || s.casa ? '' : ` · <b>${enMesaVe(s)}</b> doblones en la mesa${bolsaCache.has(s.fichaId) ? ` · ${bolsaCache.get(s.fichaId)} en la ficha` : ''}`}</span></li>`).join('')}</ul>` : ''}
    <div class="botones">${mt ? '<button id="aj-compu" title="Hace por vos la jugada de este turno">🤖 Que juegue la compu</button>' : juega && !prac && (soyGM || ajLibre() && !ajEquipo(D.aj.turno)) ? `<button id="aj-saltear" ${soyGM ? '' : 'hidden'} title="Si el que tiene que jugar no contesta: pasa su turno (o su héroe se pone solo)">⏩ Pasar el turno ${esc(AJ.deE(D, D.aj.turno))}</button>` : ''}${!prac && AJ.armando(D) && AJ.faltaPlata(D) && (soyGM || AJ.dos(D)) && AJ.activos(D).some(s => s.total) ? `<button id="aj-apurar" title="Los que no pusieron plata no juegan">⏩ Apurar</button>` : ''}
      ${prac ? '<button class="peligro" id="btn-salir-practica">Salir de la práctica</button>' : soyGM || ajLibre() || !TC.enJuego(D) ? '<button class="peligro" id="btn-cerrar">Cerrar la mesa</button>' : ''}</div>`;
  $('#aj-con-reloj').onchange = ev => { const v = ev.target.checked; conMesa(M => { M.ajReloj = v; return {}; }).then(avisar); };
  $('#aj-seg').onchange = ev => { const v = num(ev.target.value); conMesa(M => { M.ajSeg = v; return {}; }).then(avisar); };
  if($('#aj-dif')) $('#aj-dif').onchange = ev => { const v = ev.target.value; conMesa(M => { M.ajDif = v; return {}; }).then(avisar); };
  $('#aj-cajas').onchange = ev => { const v = ev.target.value; conMesa(M => AJ.ponerCajas(M, v)).then(avisar); };
  $('#aj-fuego').onchange = ev => { const v = ev.target.value; conMesa(M => AJ.ponerFuego(M, v)).then(avisar); };
  if($('#aj-compu')) $('#aj-compu').onclick = () => { ajDeshacer(); ajCompuJuega(); };
  if($('#aj-saltear')) $('#aj-saltear').onclick = () => ajHace(M => AJ.saltear(M));
  if($('#aj-apurar')) $('#aj-apurar').onclick = () => conMesa(M => AJ.apurar(M)).then(avisar);
  if($('#btn-cerrar')) $('#btn-cerrar').onclick = cerrarMesa; if($('#btn-salir-practica')) $('#btn-salir-practica').onclick = salirPractica;
}

// 📖 Ronda nueva: pasa una página (dueño, 2027-01-03). Una hoja cubre el tablero un instante y se levanta desde la punta de abajo a la derecha, con su sombra.
function ajPagina(){
  const t = $('#tablero'); if(!t || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  t.querySelectorAll('.aj-pagina').forEach(e => e.remove());
  const e = document.createElement('div'); e.className = 'aj-pagina'; e.innerHTML = '<i></i>'; t.appendChild(e); setTimeout(() => e.remove(), 2500);
}
