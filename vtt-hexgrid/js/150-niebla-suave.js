/* 🌫 La niebla de guerra que se abre y se cierra suave (2026-12-05, dueño: «hacelo y mostrame un videito»). Lo descubierto (nieblaDescubierta)
   cambia con el pincel del GM (destapar / tapar), con «Reiniciar (tapar todo)» y con lo que destapan los tokens al caminar: en vez de saltar,
   cada casilla que se destapa se aclara de a poco (la oscuridad se disipa) y cada una que se tapa se va oscureciendo; cada casilla con un
   pequeño desfase, para que se vea como niebla que se mueve y no como un bloque. Solo dibujo, en cada pantalla (no escribe nada).
   No anima: lo que llega al abrir el mapa o al cambiar de mapa (nieblaSuaveBase, desde escucharNiebla en js/03), ni con «Menos animaciones». */
const NIEBLA_SUAVE_MS = 900, NIEBLA_SUAVE_DEMORA = 350;
let nsPrev = null, nsRef = null, nsMapa = null;
const nsFx = new Map();   // casilla empaquetada → {t0, abre}
// La primera foto de lo descubierto en este mapa: no se anima.
function nieblaSuaveBase(){
  nsPrev = new Set(nieblaDescubierta); nsRef = nieblaDescubierta; nsFx.clear();
  nsMapa = typeof mapaMostrado !== 'undefined' ? mapaMostrado : null;
}
// Lo llama pintarNiebla (js/05) en cada cuadro: anota lo que cambió y devuelve las que se están animando (o null).
function nieblaSuaveRevisar(){
  const mapa = typeof mapaMostrado !== 'undefined' ? mapaMostrado : null;
  if(mapa !== nsMapa){ nsPrev = null; nsFx.clear(); nsMapa = mapa; }   // cambió de mapa: espera la primera foto (nieblaSuaveBase)
  if(!nsPrev) return null;
  const cur = nieblaDescubierta;
  if(cur !== nsRef || cur.size !== nsPrev.size){
    const ahora = performance.now(), quieta = typeof mapaMenosAnim === 'function' && mapaMenosAnim();
    if(!quieta){
      cur.forEach(k => { if(!nsPrev.has(k)) nsFx.set(k, {t0: ahora, abre: true}); });
      nsPrev.forEach(k => { if(!cur.has(k)) nsFx.set(k, {t0: ahora, abre: false}); });
    }
    nsPrev = new Set(cur); nsRef = cur;
  }
  if(!nsFx.size) return null;
  const ahora = performance.now();
  nsFx.forEach((f, k) => { if(ahora - f.t0 >= NIEBLA_SUAVE_MS + NIEBLA_SUAVE_DEMORA) nsFx.delete(k); });
  if(!nsFx.size) return null;
  if(typeof pedirDibujo === 'function') pedirDibujo();
  return nsFx;
}
// Cuánto le falta a una casilla (0 = recién empieza, 1 = terminó), con su desfase propio.
function nieblaSuaveK(k, f, ahora){
  const c = nbUnpack(k);
  const dem = NIEBLA_SUAVE_DEMORA * (typeof superficieAzar === 'function' ? superficieAzar(c.col, c.fila, 777) : 0.5);
  const u = Math.max(0, Math.min(1, (ahora - f.t0 - dem) / NIEBLA_SUAVE_MS));
  return u * u * (3 - 2 * u);
}
