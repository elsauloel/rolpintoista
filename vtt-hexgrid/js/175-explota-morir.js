// js/175-explota-morir.js — 💥 La pasiva Explota al morir de los creeps (2026-12-17, dueño, P477; para las ratas de la pelea final de las minas).
/* Cómo anda:
   - Quién la tiene: un creep con la pasiva (`sc.pasivas[].explota`, la configuración de comun/explota-morir.js, que se elige en GM Tools al sumarla).
   - Lo vigila la pantalla del GM (la única que ve la ficha privada del creep): cuando lo ve pasar de en pie a caído (tokenFueraDeCombate), estalla.
     Solo el paso que ve en vivo: al abrir el mapa con el creep ya caído, no explota de nuevo.
   - El estallido: el anuncio y la explosión para todas las pantallas (un momento `estallido`, como el Meteoro) y el área con centro en su casilla
     (js/13 dueloElegirAreaMapa con `centroFijo`), que sigue la secuencia del Meteoro (js/118, `estalla`): de a uno, en el orden de la iniciativa,
     «¿esquiva?» con un dodge roll (si le quedan No2: dueño, «se puede esquivar con dodge roll, siempre que tenga No2 disponibles»); a los que siguen
     adentro, una sola tirada de daño para todos y los efectos. Les pega a rivales y aliados («sí»). Si se configuró, deja la zona en el piso. */
const explotaVisto = new Map();   // tokenId → caído (lo último que se vio)
const explotaCola = [];
let explotaOcupado = false;

function explotaConfigDe(sc){
  const p = sc && (sc.pasivas || []).find(x => x && x.explota && typeof x.explota === 'object');
  return p ? p.explota : null;
}
setInterval(() => {
  if(typeof soyGM === 'undefined' || !soyGM || typeof tokens === 'undefined' || typeof creepPrivadoDe !== 'function' || typeof ExplotaMorir === 'undefined') return;
  tokens.forEach((t, id) => {
    if(!t || t.tipo !== 'creep' || !t.fichaId) return;
    const sc = creepPrivadoDe(t.fichaId);
    if(!sc) return;
    const caido = !!tokenFueraDeCombate(id), antes = explotaVisto.get(id);
    explotaVisto.set(id, caido);
    if(antes !== false || !caido) return;
    const cfg = explotaConfigDe(sc);
    if(!cfg) return;
    explotaCola.push({id, desde: Date.now()});
    setTimeout(explotaSiguiente, 1500);   // después de la línea del golpe que lo tiró
  });
}, 700);

async function explotaSiguiente(){
  if(explotaOcupado || !explotaCola.length) return;
  // que se cierre antes el duelo del golpe que lo tiró (el cuadro es uno por vez) y cualquier área en curso
  const areaViva = typeof areasActivas !== 'undefined' && typeof areaEnCurso === 'function' && [...areasActivas.values()].some(a => areaEnCurso(a));
  if(((typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId()) || areaViva) && Date.now() - explotaCola[0].desde < 90000){ setTimeout(explotaSiguiente, 800); return; }
  explotaOcupado = true;
  const {id} = explotaCola.shift();
  try{ await explotaEstallar(id); }catch(err){ console.error('Explota al morir:', err); }
  setTimeout(() => { explotaOcupado = false; explotaSiguiente(); }, 3000);
}

async function explotaEstallar(id){
  const t = tokens.get(id), sc = t && creepPrivadoDe(t.fichaId), cfg = explotaConfigDe(sc);
  if(!t || !sc || !cfg) return;
  const c = ExplotaMorir.normalizar(cfg);
  const nombre = t.oculto ? 'Algo' : nombreDe(t);
  const hab = ExplotaMorir.hab(c, nombre);
  const celdas = typeof meteoroCeldas === 'function' ? meteoroCeldas({col: t.col, fila: t.fila}, c.radio) : [{col: t.col, fila: t.fila}];
  const explota = {clave: 'explota:' + id + ':' + Date.now(), celdas: celdas.flatMap(x => [x.col, x.fila])};
  const resumen = ExplotaMorir.texto(c).replace(/ ⚙ Automatizado.*$/, '');
  try{ await momentoAbrir({tipo: 'estallido', icono: '💥', titulo: `¡${nombre} explota al caer!`, estado: 'listo', resultado: resumen, datos: {explota}}); }catch(err){}
  try{ mesaLinea(`💥 ¡${nombre} explota al caer! ${resumen} De a uno, cada uno elige si esquiva (dodge roll) y después el daño.`, 'recordatorio'); }catch(err){}
  if(typeof explosionEmpezar === 'function') explosionEmpezar(explota);
  if(typeof dueloElegirAreaMapa !== 'function'){ mesaLinea(`💥 ${nombre} explota: resolvelo a mano con la mesa`, 'recordatorio'); return; }
  try{ dueloElegirAreaMapa({yo: {ref: sc.id, tipo: 'creep', nombre}, ataque: {hab}, centroFijo: {col: t.col, fila: t.fila}}); }
  catch(err){ console.error('Explota al morir:', err); mesaLinea(`💥 ${nombre} explota: resolvelo a mano con la mesa`, 'recordatorio'); }
}
