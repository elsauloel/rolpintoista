/* js/144-casillas-validas.js — 🟦 Las casillas que se pueden elegir, a la vista (2026-11-29, cola «🌀 Ajustes del Portal cósmico»; dueño: «eso de
   mostrar las casillas disponibles debería aplicar a la gran mayoría, si no todas, los efectos que tienen un área donde pueden ser ejecutados»).

   Una sola pieza para todo lo que pide «elegí una casilla» (un destino o el centro de un área): mientras se elige, se pintan las casillas válidas con
   un tinte suave y un contorno alrededor de todas juntas (no tapa el mapa: se siguen viendo los tokens y el piso). Con «reducir movimiento», quieto;
   si no, el tinte respira despacio.

   Cómo se usa: `elegirDestino(cb, texto, libre, alCancelar, marca)` (js/02) con `marca` = lo que dice qué casillas valen:
     {desde: casilla o token, rango: N (a N o menos), minimo: N (al menos a N; por defecto 1: la propia no, salvo `conDesde`),
      libre: 'token' (sin Sólido ni token que esta pantalla vea) | 'solido' (sin Sólido), quien: el token que se mueve (no se cuenta como ocupado),
      ver: token (solo las casillas que ese token ve), ok: c => bool (una regla más), lista: [{col, fila}] (las casillas, ya armadas),
      fuertes: Set 'col,fila' (más marcadas: el Salto, las pegadas a un rival), color: '#rrggbb'}
   La marca se apaga sola al elegir o cancelar (va atada a esa elección: otra `elegirDestino` sin marca no hereda la anterior). Lo que valida el clic
   sigue siendo de cada efecto: la marca solo muestra. Un token que esta pantalla no ve (escondido, en la niebla) no se descuenta: no se delata. */

/* PURAS-INICIO (las prueba comun/pruebas.html, sacándolas de este archivo) */
// Las casillas a `rango` o menos de `desde` y a `minimo` o más (función pura; la misma grilla que hexACubo / cuboAFila de js/01): las que pasan `ok`.
function casillasEnRango(desde, rango, minimo, ok){
  const R = Math.max(0, Math.min(40, Math.round(Number(rango) || 0))), m = Math.max(0, Math.round(Number(minimo) || 0));
  const q0 = desde.col, r0 = desde.fila - (desde.col - (desde.col & 1)) / 2, out = [];
  for(let dq = -R; dq <= R; dq++) for(let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++){
    if(Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) < m) continue;
    const q = q0 + dq, r = r0 + dr, c = {col: q, fila: r + (q - (q & 1)) / 2};
    if(!ok || ok(c)) out.push(c);
  }
  return out;
}
// Los lados del contorno (función pura): de cada casilla del conjunto, los lados que dan a una casilla de afuera. `claves` = Set 'col,fila'.
// → [{col, fila, lado}] (lado i = el de la esquina i a la i+1, hacia el vecino VECINO_LADO[i]).
function casillasBorde(claves){
  const L = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], out = [];
  for(const k of claves){
    const [col, fila] = String(k).split(',').map(Number), q = col, r = fila - (col - (col & 1)) / 2;
    L.forEach(([dq, dr], lado) => { const nq = q + dq, nr = r + dr; if(!claves.has(nq + ',' + (nr + (nq - (nq & 1)) / 2))) out.push({col, fila, lado}); });
  }
  return out;
}
/* PURAS-FIN */

let casillasMarca = null;   // {claves: Set 'col,fila', fuertes, color, t0, cb (la elección a la que va atada)}
const casillasPoco = () => { try{ return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; } };

// Las casillas válidas de una marca → Set 'col,fila'.
function casillasValidas(o){
  o = o || {};
  const desde = o.desde && Number.isFinite(Number(o.desde.col)) ? {col: Math.round(o.desde.col), fila: Math.round(o.desde.fila)} : null;
  const seVe = x => soyGM || (!x.oculto && (typeof tokenVisiblePorNiebla !== 'function' || tokenVisiblePorNiebla(x)));
  const quien = o.quien || null;
  const ocupada = c => [...tokens.values()].some(x => x !== quien && x.col === c.col && x.fila === c.fila && !x.bajoTierra && seVe(x));
  let vision = null;
  if(o.ver && typeof celdasVisionDe === 'function') try{ vision = new Set(celdasVisionDe(o.ver)); }catch(e){ vision = null; }
  const sirve = c => !(o.libre && elementoSolidoEn(c.col, c.fila)) && !(o.libre === 'token' && ocupada(c))
    && !(vision && !vision.has(nbPack(c.col, c.fila))) && !(o.ok && !o.ok(c));
  let lista;
  if(Array.isArray(o.lista)) lista = o.lista.filter(sirve);
  else if(desde && num(o.rango) > 0) lista = casillasEnRango(desde, o.rango, o.minimo !== undefined ? o.minimo : (o.conDesde ? 0 : 1), sirve);
  else if(vision && (desde || o.ver)) lista = casillasEnRango(desde || {col: o.ver.col, fila: o.ver.fila}, 30, o.minimo !== undefined ? o.minimo : (o.conDesde ? 0 : 1), sirve);   // sin rango, pero «que veas»: las que ve
  else lista = [];
  return new Set(lista.map(c => c.col + ',' + c.fila));
}
// Prende la marca para la elección que está esperando (la llama elegirDestino con su `marca`).
function casillasMarcar(o){
  if(typeof elegirDestinoCb === 'undefined' || !elegirDestinoCb) return;
  try{
    const claves = o && o.claves instanceof Set ? o.claves : casillasValidas(o);
    casillasMarca = {claves, fuertes: o && o.fuertes instanceof Set ? o.fuertes : null, color: (o && o.color) || '#78C8FF', t0: performance.now(), cb: elegirDestinoCb};
  }catch(err){ console.error('Las casillas válidas:', err); casillasMarca = null; }
  pedirDibujo();
}
// Pinta un conjunto de casillas: el tinte suave en cada una (más fuerte en `o.fuertes`) y el contorno de todas juntas. → true si respira (hay que seguir).
function casillasPintar(claves, o, z){
  if(!claves || !claves.size) return false;
  o = o || {};
  const quieto = casillasPoco(), color = /^#[0-9a-fA-F]{6}$/.test(o.color || '') ? o.color : '#78C8FF';
  const pulso = quieto ? 0.5 : 0.5 + 0.5 * Math.sin((performance.now() - (o.t0 || 0)) / 520);
  ctx.save();
  ctx.beginPath();
  for(const k of claves){ const [col, fila] = k.split(',').map(Number), c = hexCentro(col, fila); trazarHex(c.x, c.y); }
  ctx.fillStyle = colorConAlfa(color, (0.10 + 0.06 * pulso).toFixed(3)); ctx.fill();
  if(o.fuertes && o.fuertes.size){
    ctx.beginPath();
    for(const k of o.fuertes){ if(!claves.has(k)) continue; const [col, fila] = k.split(',').map(Number), c = hexCentro(col, fila); trazarHex(c.x, c.y); }
    ctx.fillStyle = colorConAlfa(color, (0.16 + 0.12 * pulso).toFixed(3)); ctx.fill();
    ctx.lineWidth = 1.6 / z; ctx.strokeStyle = colorConAlfa(color, 0.7); ctx.stroke();
  }
  // El contorno: los lados que dan afuera, en una línea clara con un borde oscuro finito (se ve sobre cualquier piso).
  ctx.beginPath();
  casillasBorde(claves).forEach(({col, fila, lado}) => {
    const c = hexCentro(col, fila), a = ESQUINAS[lado], b = ESQUINAS[(lado + 1) % 6];
    ctx.moveTo(c.x + a[0], c.y + a[1]); ctx.lineTo(c.x + b[0], c.y + b[1]);
  });
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(10,20,35,.55)'; ctx.lineWidth = 4 / z; ctx.stroke();
  ctx.strokeStyle = colorConAlfa(color, 0.95); ctx.lineWidth = 2 / z; ctx.stroke();
  ctx.restore();
  return !quieto;
}
// Lo llama `dibujar` (js/05). Se apaga sola cuando se eligió, se canceló o empezó otra elección.
function casillasMarcaDibujar(z){
  const m = casillasMarca;
  if(!m) return false;
  if(typeof elegirDestinoCb === 'undefined' || !elegirDestinoCb || elegirDestinoCb !== m.cb){ casillasMarca = null; return false; }
  return casillasPintar(m.claves, m, z);
}
