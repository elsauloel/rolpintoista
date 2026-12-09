// js/161-esporas.js — 🍄 La pasiva Esporas de confusión (el Hongo de esporas del bestiario, 2026-12-09). Dueño: «quiero que, y esto no se ha usado
// nunca, las esporas de confusión exploten a su alrededor cada vez que le pegan. Con un golpe físico»; «está bien cada golpe, le llega solo a los
// rivales, cualquier golpe físico».
/* Cómo anda:
   - Quién la tiene: un creep con la pasiva (su tarjeta pública publica `esporas`, CreepCalculo; el GM lo ve también en la ficha privada) o un
     personaje (su resumen, FichaResumen: `esporas`). Caído, no.
   - El gancho: el duelo, al aplicar un golpe físico que pegó (el mismo lugar que las Espinas, js/13 `dueloEspinas`: no una habilidad mágica), llama a
     `esporasAlGolpe(d, t)`. De cerca o de lejos: explota igual.
   - Cada golpe: una explosión. A cada RIVAL pegado al que la tiene (a 1 casillero), en el cuadro del duelo de siempre (contiendaDuelo, js/78): el Ef.Esp
     del que tiene las esporas contra la Res.Mt del rival (el empate lo resiste); si no la resiste, Confusión 1 turno (por el camino de siempre:
     inmunidades, «Aplicar»). Uno detrás de otro, sin pisarse; se espera a que cierre el duelo del golpe. */
const ESP_STAT = 'esporas';
const espCola = [];
let espOcupado = false;

function esporasTiene(t){
  if(!t || !t.fichaId || t.bajoTierra || (typeof esInerte === 'function' && esInerte(t))) return false;
  const v = vinculo(t);
  if(t.tipo === 'creep'){
    if(v && v[ESP_STAT]) return true;
    const sc = soyGM && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null;
    return !!(sc && typeof CreepCalculo !== 'undefined' && num(CreepCalculo.modTotal(sc, ESP_STAT)) > 0);
  }
  if(String(t.fichaId).includes(SEP_INVOCACION)) return false;
  return !!(v && v.resumen && num(v.resumen[ESP_STAT]) > 0);
}
// Lo llama el duelo (js/13) después de un golpe físico que pegó.
function esporasAlGolpe(d, t){
  const id = d && d.defensor && d.defensor.tokenId;
  if(!id || !t || !esporasTiene(t)) return;
  espCola.push({id, desde: Date.now()});
  setTimeout(esporasSiguiente, 1200);
}
async function esporasSiguiente(){
  if(espOcupado || !espCola.length) return;
  // que se cierre antes el duelo del golpe (el cuadro es uno por vez)
  if(typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId() && Date.now() - espCola[0].desde < 60000){ setTimeout(esporasSiguiente, 800); return; }
  espOcupado = true;
  const {id} = espCola.shift();
  try{ await esporasExplotar(id); }catch(err){ console.error('Las esporas:', err); }
  espOcupado = false;
  esporasSiguiente();
}
async function esporasExplotar(id){
  const h = tokens.get(id);
  if(!h || !esporasTiene(h)) return;
  if(typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(id)) return;
  const quien = h.oculto ? 'Alguien' : nombreDe(h);
  const rivales = [...tokens.entries()].filter(([pid, p]) => pid !== id && p.fichaId && !p.bajoTierra && dueloEsRival(h, p) && distanciaHex(h, p) === 1
    && !(typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(pid)));
  if(!rivales.length){ try{ mesaLinea(`🍄 A ${quien} le pegaron y le explotaron las esporas de confusión, pero no tenía ningún rival pegado`, 'recordatorio'); }catch(err){} return; }
  try{ mesaLinea(`🍄 A ${quien} le pegaron: le explotan las esporas de confusión alrededor (${rivales.map(([, p]) => p.oculto ? 'alguien' : nombreDe(p)).join(', ')})`, 'recordatorio'); }catch(err){}
  for(const [pid, p] of rivales){
    const ya = tokens.get(pid);
    if(!ya || distanciaHex(tokens.get(id) || h, ya) !== 1) continue;
    const de = ya.oculto ? 'alguien' : nombreDe(ya);
    const aMano = () => { try{ mesaLinea(`🍄 Esporas de confusión de ${quien} sobre ${de}: su Res.Mt contra el Ef.Esp de ${quien}; si no la resiste, Confusión 1 turno (a mano)`, 'recordatorio'); }catch(err){} };
    if(typeof contiendaDuelo !== 'function'){ aMano(); continue; }
    const c = await contiendaDuelo({yo: {ref: String(h.fichaId || ''), tipo: h.tipo, nombre: nombreDe(h), uid: h.duenoUid || ''}, deTokenId: id, aTokenId: pid, esperar: true, hab: {
        nombre: 'Esporas de confusión', objetivo: 'enemigo',
        detalle: `A ${quien} le pegaron y le explotaron las esporas alrededor: el Ef.Esp de ${quien} contra la Res.Mt de ${de} (el empate lo resiste). Si no la resiste, Confusión 1 turno.`,
        tira: {stat: 'dmgesp', etq: 'Ef.Esp'}, contra: [{modo: 'resm', stat: 'resm', etq: 'Res.Mt'}], dano: null, empatePierde: true,
        efectos: [{nombre: 'Confusión', caras: 1, exitos: 1, spec: {nombre: 'Confusión', turnos: 1}, detalle: 'Confusión 1 turno (las esporas).'}]}});
    if(c && (c.falla || c.tiempo || c.aMano)) aMano();
  }
}
