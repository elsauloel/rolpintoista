/* ---------- ↻ Darse vuelta (2026-10-15, regla del dueño) ----------
   «En el caso de que un enemigo se acerque por la espalda sin pasos silenciosos, al aparecer en el campo a distancia hex 3, el personaje debe tener
   la opción de darse vuelta para no darle la espalda, sin costo de nitros. Esta posibilidad sin embargo se anula si está enfrentando a otro rival,
   por lo que se lo considera flanqueado.»
   - Cada pantalla mira los personajes (y sus invocaciones) que maneja (bnManejo): si un rival entra en su cuña ciega a ESPALDA_RADIO casilleros o
     menos (sin pared en el medio; ver los dos avisos abajo), le pregunta si se da vuelta; sí → gira hacia él, gratis.
   - Solo en modo combate, y solo cuando se acerca el otro: si el propio se movió o giró, no se pregunta (lo hizo él).
   - Y el otro tiene que haberse movido (2026-11-30, cola: «Protector 4 oye pasos…» le salió al GM cuando un escondido se delató sin moverse, con el
     Muro de fuego): quien aparece en la cuña sin cambiar de casilla (sale del sigilo, el GM lo muestra, sale de bajo tierra en el lugar) no da pasos.
     Dudas: P427. (Un token que recién llega al mapa contaba como si caminara; desde el 2026-11-30 da «apareció», P429.)
   - Dos avisos (2026-11-30, cola, dueño: «a alguien en sigilo no se lo escucha llegar»; P429), a ESPALDA_RADIO = 2 casillas (el oído de la niebla,
     OIDO_RADIO de js/02, sigue en 3): «👂 Se oyen pasos» solo para quien se acerca caminando y a la vista (sin Sigilo, sin pasos silenciosos); quien
     se acerca en Sigilo no da ningún aviso; quien queda a la vista a tu espalda sin haberse acercado a la vista (se delata, lo descubren, sale del
     Sigilo, el GM lo muestra, recién llega al mapa) da «👀 Alguien apareció a tus espaldas: ¿te das vuelta?». La cuenta: NoVisto.espaldaAviso.
     «A la vista» = para el bando de quien recibe el aviso (escondidoParaBando, js/03: Sigilo, invisible, una nube; delatado lo deja a la vista).
   - Flanqueado: si ya tiene otro rival pegado y a la vista (fuera de su cuña ciega), no hay oferta; solo el aviso.
   - Quien camina con pasos silenciosos se ve recién pegado (js/02) y no da esta oportunidad.
   Los creeps también (dueño, 2026-10-30, P201): la pantalla del GM pregunta por los suyos (visibles) cuando un personaje se les acerca por atrás. */
const VUELTA_REVISAR_MS = 700;
const ESPALDA_RADIO = 2;   // 👂👀 el aviso de la espalda, a 2 casillas (2026-11-30; antes usaba OIDO_RADIO = 3, que sigue para la niebla)
const vueltaPrevios = new Map();   // id del token propio → {pos: 'col,fila,rot', rivales: Set de ids}
const vueltaPosTokens = new Map();   // id de cada token → 'col,fila' en la vuelta anterior (para saber quién se movió)
const vueltaALaVista = {pj: new Set(), creep: new Set()};   // por bando: los rivales que ese bando tenía a la vista en la vuelta anterior
// ¿Se movió desde la vuelta anterior? (o recién llega al mapa)
const vueltaSeMovio = (rid, r, antes) => !antes.has(rid) || antes.get(rid) !== `${r.col},${r.fila}`;
const vueltaBando = t => t && t.tipo === 'creep' ? 'creep' : 'pj';
const pasoLigeroAvisados = new Set();   // 🥷 'idPropio|idRival': ya se avisó que llegó con Paso ligero (hasta que deje de estar pegado a la espalda)
const pasoLigeroTraba = new Map();      // 🥷 'idPropio|idRival' → ids de duelo que ya había: no se puede dar vuelta hasta que lo ataque (después, se le ofrece)
const vueltaDuelos = () => typeof Duelo !== 'undefined' && Duelo.lista ? Duelo.lista() : [];
let vueltaAbierta = false;

// Los tokens que esta pantalla maneja y que pueden darse vuelta.
function vueltaMios(){
  if(typeof bnManejo !== 'function') return [];
  return [...tokens.entries()].filter(([id, t]) => t.fichaId && !t.oculto && !t.bajoTierra && !tokenFueraDeCombate(id)
    && (t.tipo === 'pj' ? bnManejo(String(t.fichaId).split(SEP_INVOCACION)[0]) : t.tipo === 'creep' && soyGM));
}
// Un rival que el bando de quien lo recibe tiene a la vista (no oculto por el GM, no bajo tierra, no escondido para ese bando, en juego).
function vueltaRivalPresente(id, r, bando){
  if(!r || r.oculto || r.bajoTierra || tokenFueraDeCombate(id)) return false;
  return !(bando && typeof escondidoParaBando === 'function' ? escondidoParaBando(r, bando) : enSigilo(r));
}
// Los rivales a la vista que tiene a la espalda: en su cuña ciega, a ESPALDA_RADIO o menos y sin pared en el medio.
function vueltaOidos(t){
  const solidos = solidosSet(), paredes = hayParedes(), res = new Set(), bando = vueltaBando(t);
  tokens.forEach((r, rid) => {
    if(!dueloEsRival(t, r) || !vueltaRivalPresente(rid, r, bando)) return;
    if(typeof esInerte === 'function' && esInerte(r)) return;   // 🪵 un tótem o un estandarte que aparece clavado no camina: no da «Pasos a tu espalda» (2026-11-19, visto con el Tótem de silencio)
    if(distanciaHex({col: t.col, fila: t.fila}, {col: r.col, fila: r.fila}) > ESPALDA_RADIO || !enCunaCiega(r, t)) return;
    if((solidos.size || paredes) && !lineaLibre({col: t.col, fila: t.fila}, {col: r.col, fila: r.fila}, solidos, !paredes)) return;
    res.add(rid);
  });
  return res;
}
// ¿Está enfrentando a otro rival? (uno pegado y a la vista, fuera de su cuña ciega) → el que lo enfrenta, o null.
function vueltaFlanco(t, exceptoId){
  const bando = vueltaBando(t);
  for(const [rid, r] of tokens){
    if(rid === exceptoId || !dueloEsRival(t, r) || !vueltaRivalPresente(rid, r, bando)) continue;
    if(distanciaHex({col: t.col, fila: t.fila}, {col: r.col, fila: r.fila}) === 1 && !enCunaCiega(r, t)) return r;
  }
  return null;
}
function vueltaRevisar(){
  if(modoMapa !== 'combate'){ vueltaPrevios.clear(); vueltaPosTokens.clear(); vueltaALaVista.pj.clear(); vueltaALaVista.creep.clear(); return; }
  if(vueltaAbierta || !fbUsuario) return;
  let oferta = null;
  const posAntes = new Map(vueltaPosTokens), vistaAntes = {pj: vueltaALaVista.pj, creep: vueltaALaVista.creep};
  vueltaPosTokens.clear();
  vueltaALaVista.pj = new Set(); vueltaALaVista.creep = new Set();
  tokens.forEach((r, rid) => {
    vueltaPosTokens.set(rid, `${r.col},${r.fila}`);
    ['pj', 'creep'].forEach(b => { if(r.tipo !== b && vueltaRivalPresente(rid, r, b)) vueltaALaVista[b].add(rid); });
  });
  vueltaMios().forEach(([id, t]) => {
    const pos = `${t.col},${t.fila},${Math.round(num(t.rotacion))}`;
    const ahora = vueltaOidos(t), prev = vueltaPrevios.get(id), bando = vueltaBando(t), avisos = new Map();
    // 👂👀 Cada rival nuevo en la espalda: pasos (se acercó caminando a la vista), apareció (quedó a la vista ahí) o nada. Al que no da aviso no se lo
    // anota: si después da un paso a la vista, ahí sí se lo oye.
    if(prev) [...ahora].forEach(rid => {
      if(prev.rivales.has(rid)) return;
      const r = tokens.get(rid);
      const aviso = NoVisto.espaldaAviso({nuevoEnMapa: !posAntes.has(rid), estabaALaVista: vistaAntes[bando].has(rid),
        seMovio: vueltaSeMovio(rid, r, posAntes), pasosSilenciosos: pasosSilenciosos(r)});
      if(aviso) avisos.set(rid, aviso); else ahora.delete(rid);
    });
    vueltaPrevios.set(id, {pos, rivales: ahora});
    // 🥷 Paso ligero (2026-12-09): el que llega pegado a la espalda sin hacer ruido no da la oportunidad de darse vuelta, pero se avisa.
    if(prev) tokens.forEach((r, rid) => {
      const k = id + '|' + rid;
      if(!dueloEsRival(t, r)) return;
      const dist = distanciaHex({col: t.col, fila: t.fila}, {col: r.col, fila: r.fila}), enCuna = enCunaCiega(r, t);
      if(dist !== 1 || !enCuna){ pasoLigeroAvisados.delete(k); pasoLigeroTraba.delete(k); return; }
      if(NoVisto.pasoLigeroLlega({pasosSilenciosos: pasosSilenciosos(r), dist, enCuna, seMovio: vueltaSeMovio(rid, r, posAntes),
        aLaVista: vueltaRivalPresente(rid, r, bando), yaAvisado: pasoLigeroAvisados.has(k)})){
        pasoLigeroAvisados.add(k); pasoLigeroTraba.set(k, new Set(vueltaDuelos().map(d => d.id))); pasoLigeroAvisar(id, rid);
      } else if(pasoLigeroTraba.has(k) && !oferta && NoVisto.pasoLigeroAtaco(vueltaDuelos(), id, rid, pasoLigeroTraba.get(k))){
        pasoLigeroTraba.delete(k); oferta = {id, rid, aviso: 'atacado'};   // ya lo atacó: ahora sí, se le ofrece darse vuelta
      }
    });
    if(oferta || !prev || prev.pos !== pos) return;   // la primera vez, o se movió / giró él mismo
    const nuevos = [...avisos.keys()];
    if(!nuevos.length) return;
    const dist = rid => { const r = tokens.get(rid); return distanciaHex({col: t.col, fila: t.fila}, {col: r.col, fila: r.fila}); };
    const rid = nuevos.sort((a, b) => dist(a) - dist(b))[0];
    oferta = {id, rid, aviso: avisos.get(rid)};
  });
  if(oferta) vueltaOfrecer(oferta.id, oferta.rid, oferta.aviso);
}
// ¿La Crónica lo puede contar? Un personaje, siempre; un creep, solo si los jugadores lo ven (no delata a uno escondido o en sigilo).
const vueltaPublico = t => t.tipo !== 'creep' || (!enSigilo(t) && (typeof visibleParaJugadores !== 'function' || visibleParaJugadores(t)));
async function vueltaOfrecer(id, rid, aviso){
  const t = tokens.get(id), r = tokens.get(rid);
  if(!t || !r) return;
  const aparecio = aviso === 'aparecio' || aviso === 'atacado', atacado = aviso === 'atacado';
  const titulo = atacado ? 'Te atacó por la espalda' : aparecio ? 'Alguien apareció a tus espaldas' : 'Pasos a tu espalda', icono = atacado ? '🥷' : aparecio ? '👀' : '👂';
  vueltaAbierta = true;
  try{
    const flanco = vueltaFlanco(t, rid);
    if(flanco){
      AvisoCombate.mostrar({icono, titulo,
        texto: aparecio ? `${nombreDe(r)} apareció a la espalda de ${nombreDe(t)}, pero está enfrentando a ${nombreDe(flanco)}: no puede darse vuelta.`
          : `${nombreDe(t)} oye a ${nombreDe(r)} acercarse por la espalda, pero está enfrentando a ${nombreDe(flanco)}: no puede darse vuelta.`,
        veredicto: {tono: 'malo', grande: '¡Flanqueado!', chico: `${nombreDe(r)} le queda por la espalda`}});
      if(vueltaPublico(t)) momentoAbrir({tipo: 'flanqueado', icono, titulo: `${nombreDe(t)} está flanqueado: ${nombreDe(r)} ${aparecio ? 'apareció a su espalda' : 'le llega por la espalda'}`});
      return;
    }
    const si = await Confirmar.preguntar(atacado
      ? `${nombreDe(r)} atacó a ${nombreDe(t)} por la espalda: ahora sí puede darse vuelta. ¿Se da vuelta para no darle la espalda? (no cuesta No2)`
      : aparecio
      ? `${nombreDe(r)} apareció a la espalda de ${nombreDe(t)}. ¿Se da vuelta para no darle la espalda? (no cuesta No2)`
      : `${nombreDe(t)} oye pasos: ${nombreDe(r)} se acerca por la espalda. ¿Se da vuelta para no darle la espalda? (no cuesta No2)`,
      {titulo, icono, si: '↻ Darse vuelta', no: 'Seguir así'});
    const t2 = tokens.get(id), r2 = tokens.get(rid);
    if(!si || !t2 || !r2) return;
    const rot = rotacionDePaso(hexCentro(t2.col, t2.fila), hexCentro(r2.col, r2.fila));
    await editarToken(id, {rotacion: rot});
    vueltaPrevios.set(id, {pos: `${t2.col},${t2.fila},${rot}`, rivales: vueltaOidos({...t2, rotacion: rot})});
    if(vueltaPublico(t2)) momentoAbrir({tipo: 'darse-vuelta', icono: '↻', titulo: aparecio ? `${nombreDe(t2)} notó a ${nombreDe(r2)} a su espalda y se dio vuelta` : `${nombreDe(t2)} oyó a ${nombreDe(r2)} y se dio vuelta`});
  }catch(err){ console.error('No se pudo ofrecer darse vuelta:', err); }
  finally{ vueltaAbierta = false; }
}
// 🥷 ¿Está trabado por un Paso ligero (alguien pegado a su espalda que todavía no lo atacó)? → el que lo traba, o null.
function pasoLigeroTrabado(id){
  for(const k of pasoLigeroTraba.keys()){ const [a, rid] = k.split('|'); if(a === id && tokens.get(rid)) return tokens.get(rid); }
  return null;
}
// 🥷 El aviso de Paso ligero: el cartel en esta pantalla (la del que lo sufre), la Crónica (si los dos son públicos) y «🥷 Paso ligero» flotando
// sobre el que llegó (lo publica, para todas las pantallas que lo ven: js/96).
function pasoLigeroAvisar(id, rid){
  const t = tokens.get(id), r = tokens.get(rid);
  if(!t || !r) return;
  try{ AvisoCombate.mostrar({icono: '🥷', titulo: 'Paso ligero', texto: NoVisto.pasoLigeroTxt(nombreDe(r), nombreDe(t)),
    veredicto: {tono: 'malo', grande: '¡Por la espalda!', chico: `${nombreDe(r)} le queda por la espalda`}}); }catch(err){ console.error('No se pudo mostrar el Paso ligero:', err); }
  if(vueltaPublico(t) && vueltaPublico(r)) momentoAbrir({tipo: 'paso-ligero', icono: '🥷', titulo: NoVisto.pasoLigeroTxt(nombreDe(r), nombreDe(t))});
  if(typeof ganchoEvaPublicar === 'function') ganchoEvaPublicar(rid, '🥷 Paso ligero', {color: 'revelado', dur: 2200});
}
setInterval(vueltaRevisar, VUELTA_REVISAR_MS);
