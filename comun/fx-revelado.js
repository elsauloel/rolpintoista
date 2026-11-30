/* 🥷 «👁 ¡Revelado!»: la sombra que se deshace (2026-11-30, dueño: «cuando un personaje está en sigilo y lo pierde, en vez de que el token simplemente
   haga un blink in, quiero que haya algún tipo de animación… y que aparezca un cartel que diga revelado, con el estilo similar al cartel de
   invulnerable»; elegida la B: «se quita la sombra»).
   Acá solo los tiempos, la forma del humo y la cuenta de quién se acaba de revelar, sin dibujar (se prueba en comun/pruebas.html); lo dibuja el mapa
   (vtt-hexgrid/js/145-revelado-fx.js).
   - `tiempos(poco)`: el token aparece en APARECE ms, el humo se abre y se va en HUMO ms, el cartel dura CARTEL ms. `poco` («reducir movimiento»):
     sin humo ni aparición, solo el cartel.
   - `alfaToken(ms, poco)`: cuánto se ve el token (0..1) a los `ms` de empezar.
   - `manchas(semilla, n)`: las manchas de humo (siempre las mismas para la misma semilla), en unidades de casilla.
   - `mancha(m, ms, poco)`: dónde está y cuánto se ve una mancha a los `ms` → {dx, dy, r, alfa} o null (ya se fue, o con `poco`).
   - `revelados({antes, ahora, escondidoEn, ahoraMs, ventana})`: de los tokens que esta pantalla dibuja ahora (`ahora`, ids), los que no dibujaba
     antes (`antes`, Set) y estaban escondidos para ella hace poco (`escondidoEn`: Map id → ms de la última vez que se los vio escondidos). Así no
     cuenta el que entra al campo de visión por la niebla de guerra, ni el que ya se veía (el GM con un creep en Sigilo, un aliado). */
const FxRevelado = (function(){
  const APARECE = 500, HUMO = 900, CARTEL = 2000, VENTANA = 1500, CARTEL_TXT = '👁 ¡Revelado!';
  const entre = (v, a, b) => Math.max(a, Math.min(b, v));
  function tiempos(poco){
    return poco ? {aparece: 0, humo: 0, cartel: CARTEL, total: 0} : {aparece: APARECE, humo: HUMO, cartel: CARTEL, total: Math.max(APARECE, HUMO)};
  }
  function alfaToken(ms, poco){
    if(poco) return 1;
    const k = entre((Number(ms) || 0) / APARECE, 0, 1);
    return 1 - (1 - k) * (1 - k);   // arranca rápido y se asienta
  }
  function azar(semilla){
    let s = (Math.floor(Number(semilla) || 0) >>> 0) || 1;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function manchas(semilla, n){
    n = Math.max(3, Math.round(Number(n) || 10));
    const r = azar(semilla), out = [];
    for(let i = 0; i < n; i++){
      out.push({ang: i / n * 2 * Math.PI + (r() - 0.5) * 0.7, d0: 0.05 + r() * 0.2, d1: 0.7 + r() * 0.5,
        r0: 0.35 + r() * 0.15, r1: 0.55 + r() * 0.35, retraso: r() * 0.18, tono: r()});
    }
    return out;
  }
  function mancha(m, ms, poco){
    if(poco || !m) return null;
    const k = ((Number(ms) || 0) / HUMO - m.retraso) / (1 - m.retraso);
    if(k < 0 || k >= 1) return null;
    const e = 1 - Math.pow(1 - k, 3), d = m.d0 + (m.d1 - m.d0) * e;
    return {dx: Math.cos(m.ang) * d, dy: Math.sin(m.ang) * d, r: m.r0 + (m.r1 - m.r0) * e, alfa: Math.pow(1 - k, 1.2)};
  }
  function revelados(o){
    if(!o || !o.antes || !o.escondidoEn) return [];
    const v = Number(o.ventana) > 0 ? Number(o.ventana) : VENTANA, ahora = Number(o.ahoraMs) || 0;
    return (o.ahora || []).filter(id => !o.antes.has(id) && o.escondidoEn.has(id) && ahora - o.escondidoEn.get(id) <= v);
  }
  return {APARECE, HUMO, CARTEL, VENTANA, CARTEL_TXT, tiempos, alfaToken, manchas, mancha, revelados};
})();
if(typeof window !== 'undefined') window.FxRevelado = FxRevelado;
