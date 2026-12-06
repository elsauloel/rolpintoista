/* ---------- 🚶 El token camina su recorrido (dueño, 2026-12-06) ----------
   «Que el movimiento no solo marque la estela, sino que marque el mismo movimiento del token: al soltar el token se desplace de hexágono en
   hexágono, y a medida que va desplazando va borrando la línea con numeritos».
   - Al arrastrar (js/05 calcularDisposicion): el token se queda en su casilla; al mouse lo sigue una sombra (`caminataSombra`).
   - Al soltar (js/07 moverToken, la propia) o al llegar el movimiento de otro con su camino (js/09): `caminataEmpezar(id, celdas)`; el token
     recorre las casillas una por una (CAMINA_PASO_MS cada paso, con un leve salto) y la línea con los numeros se borra detrás de él
     (js/05: `caminataDesde(id)` = desde qué paso se sigue dibujando la estela).
   Con «Menos animaciones» el token salta a su casilla, como antes. */
const CAMINA_PASO_MS = 190;
const caminatas = new Map();   // tokenId → {celdas, t0, fin}
function caminataEmpezar(id, celdas){
  if(!id || !celdas || celdas.length < 2 || (typeof mapaMenosAnim === 'function' && mapaMenosAnim())) return;
  const cs = celdas.map(c => ({col: c.col, fila: c.fila}));
  const t0 = performance.now();
  caminatas.set(id, {celdas: cs, t0, fin: t0 + (cs.length - 1) * CAMINA_PASO_MS});
  pedirDibujo();
}
// → {i, k}: el paso en curso (i: de la casilla i a la i+1) y cuánto va de él (0..1); null si no camina.
function caminataEstado(id){
  const c = caminatas.get(id);
  if(!c) return null;
  const ahora = performance.now();
  if(ahora >= c.fin){ caminatas.delete(id); return null; }
  const u = (ahora - c.t0) / CAMINA_PASO_MS, i = Math.min(c.celdas.length - 2, Math.floor(u));
  return {c, i, k: u - i};
}
// Dónde se dibuja el token mientras camina (js/05 calcularDisposicion), o null.
function caminataPosToken(id){
  const e = caminataEstado(id);
  if(!e) return null;
  const a = hexCentro(e.c.celdas[e.i].col, e.c.celdas[e.i].fila), b = hexCentro(e.c.celdas[e.i + 1].col, e.c.celdas[e.i + 1].fila);
  const k = e.k < 0.5 ? 2 * e.k * e.k : 1 - Math.pow(-2 * e.k + 2, 2) / 2;   // suave al salir y al llegar a cada casilla
  return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(Math.PI * e.k) * HEX * 0.12};
}
// Desde qué casilla de su recorrido se sigue dibujando la estela (las que ya pisó, borradas); −1 si no camina.
function caminataDesde(id){
  const e = caminataEstado(id);
  return e ? e.i + (e.k >= 0.5 ? 1 : 0) : -1;
}
// La sombra del token al mouse mientras se arrastra (js/05, después de las estelas).
function caminataSombra(z){
  if(!arrastre || arrastre.libre || !tokens.has(arrastre.id) || !arrastre.movio) return;
  const t = tokens.get(arrastre.id);
  ctx.save();
  ctx.globalAlpha = 0.45;
  trazarPuntos(verticesHex(arrastre.x, arrastre.y, HEX * 0.68));
  ctx.fillStyle = t && t.color ? t.color : '#888'; ctx.fill();
  ctx.setLineDash([6 / z, 4 / z]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / z; ctx.stroke();
  ctx.restore();
}
// ⏳ Lo que pasa al llegar (dueño, 2026-12-06: «que la trampa solo se dispare visualmente cuando el token ocupa el hexágono que la activa, para
// tener la sensación de iba caminando lo más bien y de pronto caí en una trampa»): las trampas, las zonas de la casilla de llegada, la
// oportunidad y sus avisos esperan a que el token termine de caminar. → una promesa que se cumple al llegar (enseguida si no camina).
function caminataEspera(id){
  const c = caminatas.get(id);
  if(!c) return Promise.resolve();
  return new Promise(ok => setTimeout(ok, Math.max(0, c.fin - performance.now()) + 60));
}
