// js/145-revelado-fx.js — 🥷 «👁 ¡Revelado!»: la sombra que se deshace al perder el Sigilo (2026-11-30, dueño: «en vez de que el token simplemente
// haga un blink in, quiero que haya algún tipo de animación… y que aparezca un cartel que diga revelado»; elegida la B, «se quita la sombra»).
/* Cuando un personaje, una invocación o un creep pasa a verse en ESTA pantalla porque dejó de estar escondido para ella (salió del Sigilo, se delató,
   lo revelaron, dejó de ser invisible, salió de una nube, el GM lo mostró), en vez de aparecer de golpe:
   - el token aparece en ~0,5 s (`reveladoFxAlfa`, lo usa el dibujo de cada token, js/05);
   - unas manchas de humo oscuro se abren hacia afuera y se desvanecen en ~0,9 s (`reveladoFxDibujar`, encima de los tokens);
   - arriba sale el cartel «👁 ¡Revelado!» con el estilo de «INVULNERABLE» (el texto flotante de js/96, color 'revelado'), que sube y se apaga en ~2 s.
   Es de cada pantalla (no se publica): la ve quien pasa a verlo en ese momento, no quien ya lo veía (el GM con un creep en Sigilo, un compañero con un
   personaje en Sigilo, el GM con el 👁 prendido). No cuenta el que entra al campo de visión por la niebla de guerra ni el que sale de bajo tierra.
   Con «reducir movimiento»: solo el cartel. Liviano: cada 250 ms se anota quién está escondido para esta pantalla; al dibujar, se compara qué tokens
   se dibujan (calcularDisposicion, js/05); nada por cuadro cuando no hay animación. La cuenta pura: comun/fx-revelado.js. Dudas: P429. */
const REVELADO_FX = new Map();          // tokenId → {t0, semilla, poco, manchas}
const reveladoEscondidoEn = new Map();  // tokenId → performance.now() de la última vez que estaba escondido para esta pantalla
let reveladoDibujados = null;           // los tokens que se dibujaron la última vez (null: todavía ninguno)

// ¿Está escondido para esta pantalla? (oculto por el GM, en Sigilo o invisible para mí, tapado por una nube). No la niebla de guerra ni bajo tierra.
function reveladoEscondidoParaMi(t){
  if(!t || t.bajoTierra) return false;
  if(t.oculto) return !soyGM;
  return (typeof ocultoPorSigiloParaMi === 'function' && ocultoPorSigiloParaMi(t)) || (typeof tapadoPorNiebla === 'function' && tapadoPorNiebla(t));
}
function reveladoAnotar(){
  const ahora = performance.now();
  tokens.forEach((t, id) => { try{ if(reveladoEscondidoParaMi(t)) reveladoEscondidoEn.set(id, ahora); }catch(e){} });
  [...reveladoEscondidoEn.keys()].forEach(id => { if(!tokens.has(id)) reveladoEscondidoEn.delete(id); });
}
setInterval(reveladoAnotar, 250);

// La llama calcularDisposicion (js/05) con los ids de los tokens que esta pantalla dibuja.
function reveladoFxRevisar(ids){
  const ahora = performance.now();
  const nuevos = reveladoDibujados && typeof FxRevelado !== 'undefined'
    ? FxRevelado.revelados({antes: reveladoDibujados, ahora: ids, escondidoEn: reveladoEscondidoEn, ahoraMs: ahora}) : [];
  reveladoDibujados = new Set(ids);
  nuevos.forEach(id => {
    const t = tokens.get(id);
    if(!t || (typeof reveladoPorOjo === 'function' && reveladoPorOjo(t))) return;   // 👁 el GM lo ve solo por el ojo: no se reveló
    reveladoFxEmpezar(id);
  });
}
function reveladoFxEmpezar(id){
  if(typeof FxRevelado === 'undefined') return;
  reveladoEscondidoEn.delete(id);
  const poco = typeof ganchoPocoMovimiento === 'function' && ganchoPocoMovimiento();
  const semilla = Math.floor(Math.random() * 1e9);
  if(!poco) REVELADO_FX.set(id, {t0: performance.now(), semilla, poco, manchas: FxRevelado.manchas(semilla, 14)});
  if(typeof ganchoEvaEmpezar === 'function') ganchoEvaEmpezar({a: id, texto: FxRevelado.CARTEL_TXT, color: 'revelado', dur: FxRevelado.CARTEL});
  pedirDibujo();
}
// Cuánto se ve el token mientras aparece (1 = entero).
function reveladoFxAlfa(id){
  const fx = REVELADO_FX.size ? REVELADO_FX.get(id) : null;
  return fx ? FxRevelado.alfaToken(performance.now() - fx.t0, fx.poco) : 1;
}
// El humo, encima de los tokens. true mientras quede alguno.
function reveladoFxDibujar(z){
  if(!REVELADO_FX.size) return false;
  const ahora = performance.now();
  REVELADO_FX.forEach((fx, id) => {
    const ms = ahora - fx.t0, t = tokens.get(id);
    if(ms >= FxRevelado.HUMO + 60 || !t){ REVELADO_FX.delete(id); return; }
    if(typeof ganchoFxVe === 'function' && !ganchoFxVe(t)) return;
    const c = hexCentro(t.col, t.fila);
    ctx.save();
    fx.manchas.forEach(m => {
      const p = FxRevelado.mancha(m, ms, fx.poco);
      if(!p) return;
      const x = c.x + p.dx * HEX, y = c.y + p.dy * HEX, r = Math.max(2 / z, p.r * HEX);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      // humo gris violáceo, más claro que el piso (sobre un mapa oscuro, uno negro no se ve), con el centro más denso
      const c0 = Math.round(70 + m.tono * 30), c1 = Math.round(105 + m.tono * 35);
      g.addColorStop(0, `rgba(${c0},${c0 - 8},${c0 + 22},${p.alfa})`);
      g.addColorStop(0.5, `rgba(${c1},${c1 - 10},${c1 + 30},${p.alfa * 0.6})`);
      g.addColorStop(1, `rgba(${c1},${c1 - 10},${c1 + 30},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
    });
    ctx.restore();
  });
  return REVELADO_FX.size > 0;
}
