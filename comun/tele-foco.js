/* comun/tele-foco.js — 📺 La cámara durante la tele de un teletransporte (2026-11-29, cola «El cartel de la trampa tapa la tele del Portal
   cósmico»; dueño: «se tendrían que minimizar los menús, enfocar en los tokens durante la animación, y después volver a abrir el menú»).
   Solo las cuentas de la vista, puras (sin pantalla): las usa el mapa (vtt-hexgrid/js/141-tele-foco.js) y las prueba comun/pruebas.html.
   Una vista es {x, y, zoom} como la del mapa: un punto del mapa (mx, my) se ve en la pantalla en (x + mx·zoom, y + my·zoom).

   TeleFoco.vistaPara({puntos, ancho, alto, vista, margen?, zoomMin?}) → la vista centrada entre los puntos (la salida y la llegada), con el
     mismo zoom si entran con `margen` píxeles de aire a cada lado; si no, se aleja lo justo (nunca se acerca, nunca menos que `zoomMin`).
   TeleFoco.casiIgual(a, b) → ¿dos vistas son la misma? (para no mover la cámara por un pelo, y para saber si el usuario la movió).
   TeleFoco.interpolar(a, b, u, ancho, alto) → la vista en el momento u (0–1) del viaje de a a b, con el centro en línea recta y el zoom parejo.
   TeleFoco.suave(u) → la curva del viaje (arranca y frena suave).
   TeleFoco.pulsos({veoSale, veoLlega, poco}) → qué se dibuja de los pulsos violeta/azul de un portal en esta pantalla (2026-11-30, P323 ✅, P423):
     null si no ve al token en ningún lado; si no, {sale, llega, hilo, corto, ms}: cada punto solo si lo ve ahí, el hilo punteado solo si lo ve en los
     dos (si no, diría hacia dónde fue), y con «reducir movimiento» (`poco`) un destello corto, sin ondas (PULSO_CORTO_MS). */
const TeleFoco = (() => {
  const MARGEN = 140;   // píxeles de aire alrededor de la salida y la llegada (el token y su tele entran enteros)
  const n = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const centroDe = (v, ancho, alto) => ({x: (ancho / 2 - n(v.x)) / (n(v.zoom) || 1), y: (alto / 2 - n(v.y)) / (n(v.zoom) || 1)});
  const vistaDesde = (c, zoom, ancho, alto) => ({x: ancho / 2 - c.x * zoom, y: alto / 2 - c.y * zoom, zoom});
  function vistaPara(o){
    o = o || {};
    const pts = (o.puntos || []).filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y));
    const ancho = n(o.ancho), alto = n(o.alto), v = o.vista || {};
    const z0 = n(v.zoom) || 1;
    if(!pts.length || ancho <= 0 || alto <= 0) return {x: n(v.x), y: n(v.y), zoom: z0};
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const c = {x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2};
    const m = o.margen == null ? Math.min(MARGEN, ancho / 4, alto / 4) : Math.max(0, n(o.margen));
    const dx = (Math.max(...xs) - Math.min(...xs)) / 2, dy = (Math.max(...ys) - Math.min(...ys)) / 2;
    let zoom = z0;
    const libreX = Math.max(1, ancho / 2 - m), libreY = Math.max(1, alto / 2 - m);
    if(dx > 0) zoom = Math.min(zoom, libreX / dx);
    if(dy > 0) zoom = Math.min(zoom, libreY / dy);
    if(o.zoomMin != null) zoom = Math.max(n(o.zoomMin), zoom);
    zoom = Math.min(z0, zoom);
    return vistaDesde(c, zoom, ancho, alto);
  }
  function casiIgual(a, b, tol){
    if(!a || !b) return false;
    const t = tol == null ? 1 : tol;
    return Math.abs(n(a.x) - n(b.x)) <= t && Math.abs(n(a.y) - n(b.y)) <= t && Math.abs(n(a.zoom) - n(b.zoom)) <= 0.001;
  }
  const suave = u => { const t = Math.max(0, Math.min(1, n(u))); return t * t * (3 - 2 * t); };
  function interpolar(a, b, u, ancho, alto){
    const t = Math.max(0, Math.min(1, n(u)));
    const za = n(a.zoom) || 1, zb = n(b.zoom) || 1;
    const zoom = za * Math.pow(zb / za, t);
    const ca = centroDe(a, ancho, alto), cb = centroDe(b, ancho, alto);
    return vistaDesde({x: ca.x + (cb.x - ca.x) * t, y: ca.y + (cb.y - ca.y) * t}, zoom, ancho, alto);
  }
  const PULSO_MS = 4200, PULSO_CORTO_MS = 700;
  function pulsos(o){
    o = o || {};
    const sale = !!o.veoSale, llega = !!o.veoLlega;
    if(!sale && !llega) return null;
    const corto = !!o.poco;
    return {sale, llega, hilo: sale && llega, corto, ms: corto ? PULSO_CORTO_MS : PULSO_MS};
  }
  return {MARGEN, PULSO_MS, PULSO_CORTO_MS, pulsos, vistaPara, casiIgual, interpolar, suave, centroDe, vistaDesde};
})();
if(typeof window !== 'undefined') window.TeleFoco = TeleFoco;
