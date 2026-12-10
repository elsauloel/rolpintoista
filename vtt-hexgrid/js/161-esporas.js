// js/161-esporas.js — 🍄 La pasiva Esporas de confusión (el Hongo de esporas del bestiario, 2026-12-09). Dueño: «quiero que, y esto no se ha usado
// nunca, las esporas de confusión exploten a su alrededor cada vez que le pegan. Con un golpe físico»; «está bien cada golpe, le llega solo a los
// rivales, cualquier golpe físico».
/* Cómo anda:
   - Quién la tiene: un creep con la pasiva (su tarjeta pública publica `esporas`, CreepCalculo; el GM lo ve también en la ficha privada) o un
     personaje (su resumen, FichaResumen: `esporas`). Caído, no.
   - El gancho: el duelo, al aplicar un golpe físico que pegó (el mismo lugar que las Espinas, js/13 `dueloEspinas`: no una habilidad mágica), llama a
     `esporasAlGolpe(d, t)`. De cerca o de lejos: explota igual.
   - Cada golpe: una explosión, cuando se terminó el duelo del golpe, como un Shockwave: la onda alrededor y la cascada del área (radio 1, solo
     rivales): el Ef.Esp del que tiene las esporas contra la Res.Mt de cada uno (el empate lo resiste); si no la resiste, Confusión 1 turno (por
     el camino de siempre: inmunidades, «Aplicar»). Una explosión detrás de otra, sin pisarse. */
// 🍄 (2026-12-10) Las Esporas que asfixian del Hongo de galería (dueño: «solo alrededor. A rivales y a aliados. Y el daño es tóxico»; «reduce un nitro
// más un nitro por cada 5 puntos de diferencia»): el mismo mecanismo, con otra tirada y otro efecto. Cada clase de esporas, un renglón de ESP_TIPOS.
const ESP_TIPOS = {
  esporas: {nombre: 'Esporas de confusión', icono: '🍄', amigos: false,
    hab: quien => ({nombre: '🍄 Esporas de confusión', objetivo: 'onda', radio: 1, fxOnda: 'esporas', tira: {stat: 'dmgesp', etq: 'Ef.Esp'},
      contra: [{modo: 'resm', stat: 'resm', etq: 'Res.Mt'}], dano: null, empatePierde: true, sinOposicion: false,
      detalle: `A ${quien} le pegaron y le explotaron las esporas alrededor: su Ef.Esp contra la Res.Mt de cada rival pegado (el empate lo resiste). Si no la resiste, Confusión 1 turno.`,
      efectos: [{nombre: 'Confusión', caras: 1, exitos: 1, spec: {nombre: 'Confusión', turnos: 1}, detalle: 'Confusión 1 turno (las esporas).'}]}),
    aMano: quien => `el Ef.Esp de ${quien} contra la Res.Mt de cada rival pegado; si no la resiste, Confusión 1 turno`},
  asfixia: {nombre: 'Esporas que asfixian', icono: '🍄', amigos: true,
    hab: quien => ({nombre: '🍄 Esporas que asfixian', objetivo: 'onda', radio: 1, fxOnda: 'esporas', fuegoAmigo: true, tira: {stat: 'pdgmg', etq: 'PdG.Esp'},
      contra: [{modo: 'resmg', stat: 'resmg', etq: 'Res.Esp'}], dano: {formula: '1d6', tipo: 'toxico', ignoraDef: true}, empatePierde: true, sinOposicion: false,
      detalle: `A ${quien} le pegaron y le explotaron esporas que asfixian alrededor: su PdG.Esp contra la Res.Esp de cada uno pegado, rivales y aliados (el empate lo resiste). Si no la resiste, 1d6 de daño tóxico y pierde 1 No2 más 1 por cada 5 de diferencia.`,
      efectos: [{nombre: 'Pierde No2', caras: 1, exitos: 1, spec: null, no2: 1, no2Dif: true, no2DifCada: 5, detalle: 'Pierde 1 No2 + 1 por cada 5 de diferencia (las esporas).'}]}),
    aMano: quien => `el PdG.Esp de ${quien} contra la Res.Esp de cada uno pegado (rivales y aliados); si no la resiste, 1d6 tóxico y pierde 1 No2 + 1 cada 5 de diferencia`}
};
const espCola = [];
let espOcupado = false;
const espVistos = new Set();

function esporasTiene(t, stat = 'esporas'){
  if(!t || !t.fichaId || t.bajoTierra || (typeof esInerte === 'function' && esInerte(t))) return false;
  const v = vinculo(t);
  if(t.tipo === 'creep'){
    if(v && v[stat]) return true;
    const sc = soyGM && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null;
    return !!(sc && typeof CreepCalculo !== 'undefined' && num(CreepCalculo.modTotal(sc, stat)) > 0);
  }
  if(String(t.fichaId).includes(SEP_INVOCACION)) return false;
  return !!(v && v.resumen && num(v.resumen[stat]) > 0);
}
// Lo llama el duelo (js/13) después de un golpe físico que pegó.
function esporasAlGolpe(d, t){
  const id = d && d.defensor && d.defensor.tokenId;
  if(!id || !t) return;
  Object.keys(ESP_TIPOS).forEach(stat => {
    if(!esporasTiene(t, stat)) return;
    // una sola explosión por golpe: el aplicar del duelo puede pasar dos veces por acá (lo vio la prueba del 2026-12-09)
    const clave = String((d && d.id) || '') + ':' + id + ':' + stat;
    if(d && d.id){ if(espVistos.has(clave)) return; espVistos.add(clave); }
    espCola.push({id, stat, desde: Date.now()});
    setTimeout(esporasSiguiente, 1200);
  });
}
async function esporasSiguiente(){
  if(espOcupado || !espCola.length) return;
  // que se cierre antes el duelo del golpe (el cuadro es uno por vez)
  const areaViva = typeof areasActivas !== 'undefined' && typeof areaEnCurso === 'function' && [...areasActivas.values()].some(a => areaEnCurso(a));
  if(((typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId()) || areaViva) && Date.now() - espCola[0].desde < 60000){ setTimeout(esporasSiguiente, 800); return; }
  espOcupado = true;
  const {id, stat} = espCola.shift();
  try{ await esporasExplotar(id, stat); }catch(err){ console.error('Las esporas:', err); }
  espOcupado = false;
  esporasSiguiente();
}
async function esporasExplotar(id, stat = 'esporas'){
  const h = tokens.get(id), tp = ESP_TIPOS[stat];
  if(!h || !tp || !esporasTiene(h, stat)) return;
  if(typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(id)) return;
  const quien = h.oculto ? 'Alguien' : nombreDe(h), nomL = tp.nombre.toLowerCase();
  const alcanza = [...tokens.entries()].filter(([pid, p]) => pid !== id && p.fichaId && !p.bajoTierra && (tp.amigos || dueloEsRival(h, p)) && distanciaHex(h, p) === 1
    && !(typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(pid)));
  if(!alcanza.length){ try{ mesaLinea(`${tp.icono} A ${quien} le pegaron y le explotaron las ${nomL}, pero no tenía a nadie pegado`, 'recordatorio'); }catch(err){} return; }
  try{ mesaLinea(`${tp.icono} A ${quien} le pegaron: le explotan las ${nomL} alrededor (${alcanza.map(([, p]) => p.oculto ? 'alguien' : nombreDe(p)).join(', ')})`, 'recordatorio'); }catch(err){}
  // 💥 Como un Shockwave (dueño, 2026-12-09: «le pegan, se resuelve todo el duelo y cuando se termina el duelo se activa la habilidad como si fuera
  // un shockwave, digamos, alrededor»): la onda alrededor del que la tiene (variante 'esporas', comun/fx-onda.js) y la cascada del área de siempre
  // (js/13 dueloElegirAreaMapa, como la explosión de explotarAlTerminar): una sola tirada contra la resistencia de cada uno pegado.
  if(typeof dueloElegirAreaMapa !== 'function'){
    try{ mesaLinea(`${tp.icono} ${tp.nombre} de ${quien}: ${tp.aMano(quien)} (a mano)`, 'recordatorio'); }catch(err){}
    return;
  }
  dueloElegirAreaMapa({yo: {ref: h.fichaId, tipo: h.tipo === 'creep' ? 'creep' : 'pj', nombre: nombreDe(h)}, ataque: {hab: tp.hab(quien)}});
}
