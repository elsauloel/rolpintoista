// js/162-gas-explota.js — 💨🔥 Toda nube de gas explota con el fuego (P459, dueño, 2026-12-10: «dejaría como regla que cualquier nube de gas explote
// al contacto con el fuego»; empezó con la Nube de metano de la Luciérnaga de gas).
/* Cómo anda:
   - Qué es gas lo dice el nombre de la zona (`ZonaDetalle.esGas`, comun/zona-detalle.js): la Nube tóxica, los Pedos tóxicos, la Nube de metano, la Nube
     de veneno, el Gas somnífero / adormecedor y el miasma. La niebla, el humo y las esporas no. Una trampa de gas cuenta recién cuando se disparó y
     dejó la nube. No hace falta un campo nuevo en las reglas.
   - La pantalla del GM mira cada 1,5 s, como el fuego que prende el aceite (js/50 aceiteRevisarFuego): si una zona de fuego (la chispa de la
     luciérnaga, un Muro de fuego, una molotov, el napalm, el aceite encendido…) toca aunque sea una casilla de la nube, la nube explota.
   - Al explotar: se borra la nube, la explosión en todas las pantallas (el momento «estallido») y un área con el centro fijo en la nube
     (js/13 dueloElegirAreaMapa, como el Meteoro) sin tirada (`sinOposicion`): 2d6 de fuego a todos los de adentro, amigos y enemigos, también a quien
     la puso; lo frenan la Defensa especial y la resistencia al fuego.
   - ✋ A mano: un golpe de fuego que no deja fuego en el piso (una espada de fuego, la Llamarada) no la prende solo: lo decide la mesa. */
const GAS_DANO = '2d6';
const gasExplotando = new Set();
const gasNombre = el => String((el && (el.zonaNombre || el.trampaNombre)) || '').trim();
const esGasZona = el => !!(el && el.zona && (!el.trampa || el.disparada) && typeof ZonaDetalle !== 'undefined' && ZonaDetalle.esGas(gasNombre(el)));

// El centro de la nube (la casilla desde donde todas quedan más cerca) y su radio.
function gasCentro(celdas){
  let mejor = celdas[0], radio = Infinity;
  celdas.forEach(c => { const r = Math.max(...celdas.map(x => distanciaHex(c, x))); if(r < radio){ radio = r; mejor = c; } });
  return {centro: {col: mejor.col, fila: mejor.fila}, radio: Math.max(1, radio)};
}

async function gasRevisarFuego(){
  if(!soyGM || !elementos || !elementos.size) return;
  const nubes = [...elementos.entries()].filter(([id, el]) => esGasZona(el) && !gasExplotando.has(id));
  if(!nubes.length) return;
  const fuego = new Set();
  elementos.forEach(el => { if(typeof esFuego === 'function' && esFuego(el)) celdasDeElemento(el).forEach(c => fuego.add(c.col + ',' + c.fila)); });
  if(!fuego.size) return;
  for(const [id, el] of nubes){
    const cs = celdasDeElemento(el);
    if(!cs.length || !cs.some(c => fuego.has(c.col + ',' + c.fila))) continue;
    gasExplotando.add(id);
    try{ await gasExplotar(id, el, cs); }
    catch(err){ console.error('La nube de gas:', err); try{ mesaLinea(`💨🔥 «${gasNombre(el) || 'La nube de gas'}» tocó el fuego: resolvé la explosión a mano (2d6 de fuego a los de adentro)`, 'recordatorio'); }catch(e){} }
    finally{ setTimeout(() => gasExplotando.delete(id), 4000); }
  }
}

async function gasExplotar(id, el, cs){
  const {centro, radio} = gasCentro(cs);
  const ref = String(el.zonaCasteadorRef || ''), tipo = el.zonaCasteadorTipo === 'creep' ? 'creep' : 'pj';
  const sc = tipo === 'creep' && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(ref) : null;
  const nom = gasNombre(el) || 'La nube de gas';
  // Quien la creó, por su nombre (un personaje: el de su token; 2026-12-10, en el clon el área de los Pedos de Larry decía «Pedos Tóxicos»).
  const tokQuien = ref ? [...tokens.values()].find(t => t.fichaId === ref && t.tipo === tipo) : null;
  const quien = (sc && sc.nombre) || (tokQuien && typeof nombreDe === 'function' ? nombreDe(tokQuien) : '') || nom;
  await borrarElemento(id);
  const explota = {clave: 'gas:' + id + ':' + Date.now(), celdas: cs.flatMap(c => [c.col, c.fila])};
  const txt = `${GAS_DANO} de fuego a todos los que estaban adentro, amigos y enemigos (lo frenan la Defensa especial y la resistencia al fuego).`;
  try{ await momentoAbrir({tipo: 'estallido', icono: '💥', titulo: `¡«${nom}» explota!`, estado: 'listo', resultado: `El fuego tocó «${nom}», que es gas: ` + txt, datos: {explota}}); }catch(err){}
  try{ mesaLinea(`💥 ¡«${nom}» tocó el fuego y explota! ${txt}`, 'recordatorio'); }catch(err){}
  if(typeof explosionEmpezar === 'function') explosionEmpezar(explota);
  const hab = {nombre: '💥 ' + nom, objetivo: 'area', radio, tira: null, contra: [], sinOposicion: true, fuegoAmigo: true, incluyePropio: true,
    detalle: `«${nom}» es gas: tocó el fuego y explotó. ` + txt,
    dano: {formula: GAS_DANO, tipo: 'fuego', ignoraDef: true}, efectos: []};
  setTimeout(() => {
    try{ dueloElegirAreaMapa({yo: {ref, tipo, nombre: quien}, ataque: {hab}, centroFijo: centro}); }
    catch(err){ console.error('La explosión del gas:', err); mesaLinea(`💥 «${nom}» explota: resolvelo a mano (2d6 de fuego a los de adentro)`, 'recordatorio'); }
  }, 400);
}
setInterval(() => { gasRevisarFuego().catch(err => console.error(err)); }, 1500);
