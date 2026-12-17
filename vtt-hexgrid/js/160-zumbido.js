// js/160-zumbido.js — 🐝 La pasiva Zumbido (el Avispón del bestiario, 2026-12-09). Dueño: «cualquier persona que esté adyacente tiene que tirar su
// resistencia al crowd control contra un valor fijo de 10, y si pierde tiene -2 a la probabilidad de golpe»; el mismo día cambió: «que sea una tirada
// de destreza contra la tirada de resistencia al control». Decidido con el dueño: se tira al quedar pegado; el −2 dura mientras siga pegado; solo a los rivales del que zumba; dos que zumban se suman (−2 por cada uno al que no resistió).
/* Cómo anda:
   - Quién zumba: un creep con la pasiva (su tarjeta pública publica `zumbido`, CreepCalculo; el GM lo ve también en la ficha privada) o un personaje
     (su resumen, FichaResumen: `zumbido`). Caído, bajo tierra o inerte, no zumba.
   - En modo combate, cada pantalla mira los tokens que maneja (una sola por token, como el Tótem de silencio, js/134: un creep, el GM; un personaje
     o una invocación, quien lo maneja). Cuando uno queda pegado (a 1 casillero) a un rival que zumba y antes no lo estaba, se abre en el cuadro del
     duelo de siempre la Destreza del que zumba (la tira quien lo maneja: el GM por un creep) contra su Res.CC (contiendaDuelo, js/78; el empate lo
     resiste: `empatePierde`). La primera pasada solo anota (al abrir el
     mapa no se tira por lo que ya estaba pegado).
   - Si no llega: el estado «Zumbido» (−2 PdG por stack), `permanente` con `hasta` ZUMB_HASTA y `zumbidoDe` = los tokens de los que zumban a los que
     no resistió; un stack por cada uno (se suma). Uno solo por token: un segundo avispón le suma un stack al mismo estado (agregarEstado renovaría
     uno con el mismo nombre).
   - Al despegarse de uno (o si ese cae o deja de zumbar), se le saca de `zumbidoDe` y un stack; sin ninguno, se va el estado. Al volver a pegarse,
     vuelve a tirar.
   - Inmunidades: las de siempre (Combatiente.inmunidad: Invulnerable…). Si el duelo no se pudo abrir, una línea en la Mesa para resolverlo a mano. */

const ZUMB_HASTA = 'mientras siga pegado al que zumba';
const ZUMB_PENA = 2;
const ZUMB_ESPERA_MS = 6000;
const zumbPegados = new Map();   // tokenId que maneja esta pantalla → Set de los ids de los que zumban pegados
const zumbCola = [];
const zumbPend = new Map();      // tokenId → hora del último guardado
let zumbOcupado = false;
const zumbDesde = Date.now();

const zumbEsDelZumbido = e => !!e && e.activo !== false && (Array.isArray(e.zumbidoDe) || String(e.hasta || '').trim() === ZUMB_HASTA) && /^zumbido$/i.test(String(e.nombre || '').trim());

// ¿Zumba? (la pasiva, en pie y en el mapa)
function zumbZumba(id, t){
  if(!t || !t.fichaId || t.bajoTierra || (typeof esInerte === 'function' && esInerte(t)) || tokenFueraDeCombate(id)) return false;
  const v = vinculo(t);
  if(t.tipo === 'creep'){
    if(v && v.zumbido) return true;
    const sc = soyGM && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null;
    return !!(sc && typeof CreepCalculo !== 'undefined' && num(CreepCalculo.modTotal(sc, 'zumbido')) > 0);
  }
  if(String(t.fichaId).includes(SEP_INVOCACION)) return false;
  return !!(v && v.resumen && num(v.resumen.zumbido) > 0);
}
// Una sola pantalla por token (como el Tótem de silencio).
function zumbManejo(t){
  if(!t || !t.fichaId || !fbUsuario) return false;
  if(t.tipo === 'creep') return !!soyGM;
  return typeof bnManejo === 'function' && bnManejo(String(t.fichaId).split(SEP_INVOCACION)[0]);
}
// Los que zumban pegados a `t` (sus rivales).
function zumbPegadosA(id, t){
  const s = new Set();
  if(!t || tokenFueraDeCombate(id) || t.bajoTierra) return s;
  tokens.forEach((p, pid) => { if(pid !== id && dueloEsRival(p, t) && distanciaHex(p, t) === 1 && zumbZumba(pid, p)) s.add(pid); });
  return s;
}
// El estado que tiene (lo que ve esta pantalla).
function zumbEstado(t){ return (typeof confusionEstadosDe === 'function' ? confusionEstadosDe(t) : []).find(zumbEsDelZumbido) || null; }
const zumbDe = e => (e && Array.isArray(e.zumbidoDe) ? e.zumbidoDe.map(String) : []);
function zumbContar(t, txt){
  if(t.oculto){ toast(txt); return; }
  try{ mesaLinea(txt, 'recordatorio'); }catch(err){}
}
// Arma el estado con la lista de los que zumban.
function zumbArmar(e, de){
  const n = de.length;
  e.nombre = 'Zumbido'; e.polaridad = 'debuff'; e.activo = true;
  e.mods = [{stat: 'pdg', val: -ZUMB_PENA}]; e.stacks = n;
  e.permanente = true; e.turnos = 0; e.hasta = ZUMB_HASTA; e.zumbidoDe = de.slice(0, 8);
  e.detalle = `Un zumbido que no deja concentrarse: −${ZUMB_PENA} PdG${n > 1 ? ` por cada uno (×${n}: −${ZUMB_PENA * n})` : ''} mientras siga pegado al que zumba.`;
  return e;
}
/* Cambia la lista de los que zumban de un token, en su ficha (o la del creep): `cambio(lista) → lista nueva`. Vuelve a mirar los pegados de AHORA
   antes de escribir (Guardar puede tardar). → {antes, despues} (cantidades). */
async function zumbGuardar(id, t, cambio, o){
  let antes = 0, despues = 0, inmune = '';
  const ahoraPeg = () => { const ya = tokens.get(id); return ya ? zumbPegadosA(id, ya) : new Set(); };
  const arreglar = lista => {
    const i = lista.findIndex(zumbEsDelZumbido), e = i >= 0 ? lista[i] : null;
    const de0 = zumbDe(e);
    antes = de0.length;
    const peg = ahoraPeg();
    const de = [...new Set(cambio(de0))].filter(x => peg.has(x));
    despues = de.length;
    if(!de.length){ if(i >= 0) lista.splice(i, 1); return i >= 0; }
    if(e){ zumbArmar(e, de); return true; }
    const nuevo = zumbArmar({id: Math.random().toString(36).slice(2, 9)}, de);
    const inm = Combatiente.inmunidad(lista, nuevo);
    if(inm){ inmune = inm; despues = 0; return false; }
    lista.push(nuevo);
    return true;
  };
  if(t.tipo === 'creep'){
    await modificarCreep(t.fichaId, sc => { sc.estados = Array.isArray(sc.estados) ? sc.estados : []; arreglar(sc.estados); });
  }else{
    const [base, invId] = String(t.fichaId).split(SEP_INVOCACION);
    await editarPersonajeMapa(base, S => {
      if(invId){
        const inv = (S.invocaciones || []).find(x => x && x.id === invId);
        if(!inv) return false;
        inv.estados = Array.isArray(inv.estados) ? inv.estados : [];
        return arreglar(inv.estados);
      }
      S.efectos = Array.isArray(S.efectos) ? S.efectos : [];
      return arreglar(S.efectos);
    });
  }
  return {antes, despues, inmune};
}

// Al quedar pegado: la tirada. Si no llega, le suma ese que zumba.
async function zumbResolver(id, pid){
  const t = tokens.get(id), p = tokens.get(pid);
  if(!t || !p || !zumbPegadosA(id, t).has(pid)) return;
  const quien = nombreDe(t), de = p.oculto ? 'Alguien' : nombreDe(p);
  if(zumbDe(zumbEstado(t)).includes(String(pid))) return;
  const aMano = () => { try{ mesaLinea(`🐝 ${quien} quedó pegado a ${de}, que zumba: su Res.CC contra la Destreza de ${de}; si no la resiste, −${ZUMB_PENA} PdG mientras siga pegado (a mano)`, 'recordatorio'); }catch(err){} };
  if(typeof contiendaDuelo !== 'function'){ aMano(); return; }
  const c = await contiendaDuelo({yo: {ref: String(p.fichaId || ''), tipo: p.tipo, nombre: nombreDe(p), uid: p.duenoUid || ''}, deTokenId: pid, aTokenId: id, esperar: true, hab: {
      nombre: 'Zumbido', objetivo: 'enemigo',
      detalle: `${quien} quedó pegado a ${de}, que zumba: la Destreza de ${de} contra la Res.CC de ${quien} (el empate lo resiste). Si no la resiste, −${ZUMB_PENA} PdG mientras siga pegado a ${de}.`,
      tira: {stat: 'des', etq: 'Destreza'}, contra: [{modo: 'rescc', stat: 'rescc', etq: 'Res.CC'}], dano: null, empatePierde: true, efectos: []}});
  if(c.falla || c.tiempo || c.aMano){ aMano(); return; }
  if(c.cancelado || c.gana !== 'atacante') return;
  const ya = tokens.get(id);
  if(!ya || !zumbPegadosA(id, ya).has(pid)) return;   // (se despegó mientras tiraba)
  zumbPend.set(id, Date.now());
  const r = await zumbGuardar(id, ya, lista => [...lista, String(pid)]);
  if(r.inmune){ try{ Combatiente.avisoInmune({motivo: r.inmune, estado: 'Zumbido', quien, id: t.tipo === 'creep' ? t.fichaId : '', ref: t.tipo === 'creep' ? '' : t.fichaId}); }catch(err){} return; }
  if(r.despues > r.antes) zumbContar(ya, `🐝 ${quien} no resistió el zumbido de ${de}: −${ZUMB_PENA * r.despues} PdG mientras siga pegado`);
}

// Lo que ya no está pegado (o dejó de zumbar) sale de la lista.
async function zumbLimpiar(id, t){
  const e = zumbEstado(t);
  if(!e) return;
  const peg = zumbPegadosA(id, t), de = zumbDe(e);
  // (lo público de un personaje puede no traer la lista: si no la trae, se arregla en la ficha cuando no queda ninguno pegado)
  const sobra = de.length ? de.some(x => !peg.has(x)) : !peg.size;
  if(!sobra) return;
  const ahora = Date.now();
  if(ahora - num(zumbPend.get(id)) < ZUMB_ESPERA_MS) return;
  if(!zumbReservar(id)) return;
  zumbPend.set(id, ahora);
  const r = await zumbGuardar(id, t, lista => lista);
  if(r.antes && !r.despues && !tokenFueraDeCombate(id)) zumbContar(t, `🐝 ${nombreDe(t)} ya no está pegado a nadie que zumbe: se le va el Zumbido`);
}
const zumbPestana = Math.random().toString(36).slice(2, 10);
function zumbReservar(id){
  try{
    const k = 'zumbido:' + id, ahora = Date.now();
    const r = JSON.parse(localStorage.getItem(k) || 'null');
    if(r && r.p !== zumbPestana && ahora - num(r.t) < ZUMB_ESPERA_MS * 3) return false;
    localStorage.setItem(k, JSON.stringify({p: zumbPestana, t: ahora}));
    return true;
  }catch(err){ return true; }
}

let zumbCorriendo = false;
async function zumbRevisar(){
  if(zumbCorriendo || !fbUsuario || typeof tokens === 'undefined') return;
  if(Date.now() - zumbDesde < 5000) return;   // que lleguen primero los tokens, las fichas y los creeps
  zumbCorriendo = true;
  try{
    const combate = modoMapa === 'combate';
    for(const id of [...tokens.keys()]){
      const t = tokens.get(id);
      if(!t || !zumbManejo(t)) continue;
      const ahora = combate ? zumbPegadosA(id, t) : new Set();
      const antes = zumbPegados.get(id);
      if(antes) ahora.forEach(pid => { if(!antes.has(pid) && !zumbCola.some(x => x.id === id && x.pid === pid)) zumbCola.push({id, pid}); });
      zumbPegados.set(id, ahora);
      try{ await zumbLimpiar(id, t); }catch(err){ console.error('El Zumbido:', err); }
    }
  }finally{ zumbCorriendo = false; }
  zumbSiguiente();
}
async function zumbSiguiente(){
  if(zumbOcupado || !zumbCola.length) return;
  zumbOcupado = true;
  const {id, pid} = zumbCola.shift();
  try{ await zumbResolver(id, pid); }catch(err){ console.error('El Zumbido:', err); }
  zumbOcupado = false;
  zumbSiguiente();
}
setInterval(() => { zumbRevisar().catch(err => console.error('El Zumbido:', err)); }, 700);
