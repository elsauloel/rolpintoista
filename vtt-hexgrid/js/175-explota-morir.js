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
const explotaReventados = new Set();   // 💥 los que acaban de reventar con la habilidad: su caída no vuelve a explotar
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
    if(explotaReventados.delete(id)) return;   // cayó reventando (Revienta): una sola explosión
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
  const item = explotaCola.shift();
  try{ await (item.hacer ? item.hacer() : explotaEstallar(item.id)); }catch(err){ console.error('Explota al morir:', err); }
  setTimeout(() => { explotaOcupado = false; explotaSiguiente(); }, 3000);
}

async function explotaEstallar(id){
  const t = tokens.get(id), sc = t && creepPrivadoDe(t.fichaId), cfg = explotaConfigDe(sc);
  if(!t || !sc || !cfg) return;
  return explotaHacer(t, cfg, {ref: sc.id, tipo: 'creep'}, 'id' + id, false, id);
}
/* 💥 Una invocación con la pasiva (2026-12-17, dueño: «disponible tanto para creeps como para invocaciones»): su configuración viaja en el resumen
   público de la ficha de su dueño (`explotaPasiva`, comun/ficha-resumen.js). La dispara js/54 al sacar del mapa a la invocación que murió (lo hace
   una sola pantalla: la que se queda con el borrado, la del dueño o la del GM). El área la lanza su invocador (`yo` = el personaje dueño), con el
   centro fijo donde estaba la invocación (así su token se puede ir enseguida), como el elemental del Summoner (elementalExplotar). */
function explotaInvocacionEstallar(t, cfg, ficha, yaAnimada){
  if(!t || !cfg || typeof ExplotaMorir === 'undefined') return;
  const tq = [...tokens.values()].find(x => x && x.tipo === 'pj' && String(x.fichaId) === String(ficha || ''));
  const dueno = String(tq ? nombreDe(tq) : 'Su invocador').slice(0, 40);
  const id = 'inv' + String(t.fichaId || '').replace(/[^\w-]/g, '');
  explotaCola.push({id, desde: Date.now(), hacer: () => explotaHacer(t, cfg, {ref: String(ficha), tipo: 'pj', nombre: dueno}, id, yaAnimada)});
  setTimeout(explotaSiguiente, 1500);
}
/* 💥 Revienta (2026-12-21, dueño, P484): una HABILIDAD de creep con `h.revienta` (la misma configuración). Respuestas del dueño: muere al reventar
   (salvo `sobrevive`, una bomba que lanza y sigue en pie); estalla en su propia casilla; se esquiva con dodge roll y les pega a los aliados, igual que
   la pasiva; y si además tiene «Explota al morir», una sola explosión: se lo marca como ya caído antes de bajarle la vida, así el vigilante no lo ve
   pasar de en pie a caído. Lo llama el gancho `revienta` de las Acciones (js/12), después de cobrar. */
function reventarDeHabilidad(sc, h){
  const orig = [...tokens.entries()].find(([, t]) => t && t.tipo === 'creep' && t.fichaId === sc.id);
  if(!orig){ toast(`💥 ${sc.nombre}: no tiene token en este mapa, así que no puede reventar`); return; }
  const [tokenId, t] = orig;
  const cfg = ExplotaMorir.normalizar(h.revienta), muere = !cfg.sobrevive;
  const id = 'rev' + tokenId;
  explotaCola.push({id, desde: Date.now(), hacer: async () => {
    if(muere){
      // Una sola explosión: el vigilante de Explota al morir puede volver a ver la vida vieja antes de que llegue el 0, así que la marca va aparte.
      explotaReventados.add(tokenId); setTimeout(() => explotaReventados.delete(tokenId), 120000);
      try{ await modificarCreep(sc.id, x => { x.hp = 0; }); }
      catch(err){ console.error('Revienta:', err); toast(`No se pudo dejar caído a ${sc.nombre} — mirá la consola`); }
    }
    return explotaHacer(tokens.get(tokenId) || t, cfg, {ref: sc.id, tipo: 'creep'}, id, false, tokenId, muere ? 'revienta' : 'revienta (y sigue en pie)');
  }});
  explotaSiguiente();
}
async function explotaHacer(t, cfg, yo, id, yaAnimada, tokenId, verbo){
  const c = ExplotaMorir.normalizar(cfg);
  /* 🧪 La animación de la abeja (js/158), del color de su elemento (dueño, 2026-12-17): se hincha, se agrieta y estalla; recién ahí arranca el área.
     La invocación ya la hizo js/54 antes de sacar su token (yaAnimada). Al creep caído, el cuerpo vuelve a verse cuando se seca el charco. */
  const animada = !!yaAnimada || typeof acidoFxPublicar === 'function';
  if(!yaAnimada && typeof acidoFxPublicar === 'function'){
    try{ await acidoFxPublicar(t, tokenId || '', c.tipo); }catch(err){}
    await new Promise(ok => setTimeout(ok, typeof acidoEstallaMs === 'function' ? acidoEstallaMs() : 0));
  }
  const nombre = t.oculto ? 'Algo' : nombreDe(t);
  // 🎯 La tirada contra la Evasión: la Constitución de quien explota (el creep, de su ficha privada; la invocación, la que publica su dueño).
  const sc = yo.tipo === 'creep' && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null;
  const con = sc && typeof CreepCalculo !== 'undefined' ? num(CreepCalculo.statValor(sc, 'con')) : num(cfg.con);
  const hab = ExplotaMorir.hab(c, nombre, null, con, verbo ? 'revienta' : '');
  const dice = verbo || 'explota al caer';
  const celdas = typeof meteoroCeldas === 'function' ? meteoroCeldas({col: t.col, fila: t.fila}, c.radio) : [{col: t.col, fila: t.fila}];
  const explota = {clave: 'explota:' + id + ':' + Date.now(), celdas: celdas.flatMap(x => [x.col, x.fila])};
  const resumen = ExplotaMorir.texto(c, {revienta: !!verbo}).replace(/ ⚙ Automatizado.*$/, '');
  // Una sola explosión (dueño, 2026-12-17: «se ven como dos o tres explosiones, una atrás de la otra»): con la de la abeja, sin el estallido del Meteoro.
  try{ await momentoAbrir({tipo: 'estallido', icono: '💥', titulo: `¡${nombre} ${dice}!`, estado: 'listo', resultado: resumen, ...(animada ? {} : {datos: {explota}})}); }catch(err){}
  try{ mesaLinea(`💥 ¡${nombre} ${dice}! ${resumen} (su Constitución: ${con})`, 'recordatorio'); }catch(err){}
  if(!animada && typeof explosionEmpezar === 'function') explosionEmpezar(explota);
  if(typeof dueloElegirAreaMapa !== 'function'){ mesaLinea(`💥 ${nombre} explota: resolvelo a mano con la mesa`, 'recordatorio'); return; }
  try{ dueloElegirAreaMapa({yo: {ref: yo.ref, tipo: yo.tipo, nombre: yo.nombre || nombre}, ataque: {hab}, centroFijo: {col: t.col, fila: t.fila}}); }
  catch(err){ console.error('Explota al morir:', err); mesaLinea(`💥 ${nombre} explota: resolvelo a mano con la mesa`, 'recordatorio'); }
}
