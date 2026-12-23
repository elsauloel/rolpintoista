// js/17-oportunidad.js — el ataque de oportunidad (2026-10-02, pedido del dueño). Solo funciones (las usan js/06, js/08 y js/16).
/* ---------- Ataque de oportunidad ----------
   Cuando un token se aleja (deja de estar al lado) de un rival que PUEDE aprovecharlo —le alcanzan los No2 para un ataque de
   oportunidad con alguna de sus manos: `opor` en el resumen de un creep (sus No2 no son públicos), `nitros ≥ oporCosto` en el de un
   personaje o una invocación; sin el dato, se pregunta igual—, el movimiento se FRENA en el último casillero al lado de ese rival
   (`oportunidadCorte`, desde rutaSoltada) y queda guardado el resto del camino. Es un momento (js/16):
   - quien controla al rival (el GM si es un creep o si tiene 🎮 el control; si no, el jugador dueño) ve al centro «⚔ Fulano se aleja de
     vos. ¿Ataque de oportunidad?» → No: el otro sigue su camino tal como lo había marcado; Sí: si tiene más de un arma con No2
     suficientes, «¿con qué arma?»; y se abre el duelo (tipo 'oportunidad': siempre Tipo ÷ 2, lo paga al tirar su PdG en el duelo);
   - quien se aleja ve al centro «esperando…» (con «Seguir sin esperar», por si nadie contesta); si lo atacan, su camino se descarta: al
     terminar el duelo sigue su turno como quiera;
   - el resto, en la esquina.
   La oportunidad dura lo que dura el contacto cuerpo a cuerpo (regla del dueño, 2026-10-02): una vez ofrecida (pegue, falle, la dejen
   pasar o no alcancen los No2) queda usada MIENTRAS los dos sigan pegados — quien se frenó puede alejarse después sin otro ataque —;
   apenas dejan de estar al lado (se mueva quien se mueva), se renueva: volver a pegarse y alejarse, aunque sea en el mismo turno o en el
   mismo arrastre, es otro ataque de oportunidad. Sin tope: tantos como alcancen los No2. 🕊 El que vuela (2026-10-16) puede cruzar por
   encima de un rival: la oportunidad se le ofrece antes de pasar (y al otro lado ya está usada). No aplica en modo narrativo, con 🦶 Mover libre,
   a un token oculto, ni a un rival para el que quien se aleja está escondido (Sigilo, invisible, una nube: `oporEscondidoPara`, P395).
   🥷 Un rival que quien se aleja NO ve (en sigilo, oculto o en la niebla: P235, dueño 2026-10-30: «que solo avises si la persona decide hacer el
   ataque de oportunidad»): el camino no se frena ni se avisa nada; al terminar de moverse, a quien maneja al escondido le sale la pregunta en
   silencio (`datos.secreto`: la Crónica no la muestra). Si ataca, se abre el duelo y recién ahí queda en la Mesa y la Crónica; si no, nada. */
let oportunidadPendiente = null;          // {tokenId, rivalId, resto} frenado acá, a resolver al llegar
const oportunidadUsadas = new Set();      // 'mover|rival': ya se ofreció y siguen pegados (se borra apenas dejan de estar al lado)
let oporEspera = null;                    // pantalla de quien se aleja: {momentoId, tokenId, rivalId, resto, resultado}
let oporDecision = null;                  // pantalla de quien decide: {id, d, armas, paso}
let oportunidadSecretas = [];             // 🥷 {tokenId, rivalId}: rivales que no se ven, a preguntar en silencio al terminar de moverse
// ¿Quien se mueve ve al rival? (lo mismo que tapa una línea de tiro: oculto, niebla, sigilo — js/32)
const oporRivalVisible = r => typeof tiroTokenVisible === 'function' ? tiroTokenVisible(r) : !(r.oculto && !soyGM);
// 🥷 ¿Quien se aleja está escondido para ESE rival? (2026-11-29, P395, dueño: «un personaje escondido que se aleja de un rival no debe ofrecer ataque
// de oportunidad»): Sigilo, invisible o una nube que lo tapa, mirado desde el bando del rival (js/03 `escondidoParaBando`, el mismo criterio que no
// deja elegirlo de objetivo). A ese rival no se le ofrece ni se le avisa nada (ni cartel, ni brillo, ni Mesa); a otro que sí lo vea, sí.
const oporEscondidoPara = (t, r) => !!(t && r) && typeof escondidoParaBando === 'function' && escondidoParaBando(t, r.tipo === 'creep' ? 'creep' : 'pj');

const oporClave = (m, r) => m + '|' + r;
const oporAlLado = (m, r) => { const a = tokens.get(m), b = tokens.get(r); return !!(a && b) && distanciaHex({col: a.col, fila: a.fila}, {col: b.col, fila: b.fila}) === 1; };
const oporUsada = (m, r) => { oporLimpiar(); return oportunidadUsadas.has(oporClave(m, r)); };
const oporMarcar = (m, r) => oportunidadUsadas.add(oporClave(m, r));
// 👁 La vigilancia que lo dejó pasar no lo vuelve a frenar en este turno: su marca lleva el número de turno (2026-10-24: antes oporLimpiar
// la borraba enseguida, porque no son pares pegados, y la Bruja preguntaba en cada paso del mismo camino).
const vigClave = (m, r) => 'vig|' + oporClave(m, r) + '@' + Math.round(num(mantenimientoNumero));
// Se olvidan los pares que ya no están pegados (lo llama la llegada de los tokens, js/09: también si se movió el rival).
function oporLimpiar(){
  const turno = '@' + Math.round(num(mantenimientoNumero));
  for(const k of [...oportunidadUsadas]){
    if(k.startsWith('vig|')){ if(!k.endsWith(turno)) oportunidadUsadas.delete(k); continue; }
    const [m, r] = k.split('|'); if(!oporAlLado(m, r)) oportunidadUsadas.delete(k);
  }
}
const rutaTokenId = t => { for(const [id, x] of tokens) if(x === t) return id; return ''; };   // la clave de un token (no la lleva adentro)
// ¿Le alcanzan los No2? (lo público; sin el dato, sí: mejor preguntar que perderlo)
// Expuesto (Degollar, 2026-10-10): no reacciona con No2 — lo publica su resumen (un creep, `expuesto`; un personaje o invocación, en sus estados).
const expuestoPub = rs => !!(rs && (rs.expuesto || (rs.estados || []).some(e => e && e.expuesto)));
// 🪑 No puede atacar (2026-11-03, dueño: el aviso de oportunidad negada le salía a un rival Sentado): Sentado, Stun o Sueño, caído o muerto. Vale
// para la oportunidad y para su aviso (oporNegadaAvisar): si no hubiera podido atacar, no se lo frena ni se le avisa.
const oporNoPuedeAtacarPub = rs => !!rs && (!!rs.muerto || (rs.hp !== undefined && rs.hp !== null && num(rs.hp) <= 0)
  || (Array.isArray(rs.estados) && (rs.estados.some(e => e && /^sentado$/i.test(String(e.nombre || '').trim())) || Combatiente.stuneado(rs.estados))));
function oporPuede(r){
  const v = vinculo(r), rs = v && v.resumen;
  if(!rs) return true;
  if(expuestoPub(rs)) return false;
  if(oporNoPuedeAtacarPub(rs)) return false;
  if(rs.sinOpor) return false;   // solo tiene un arco: con el arco no hay oportunidad (2026-10-09)
  if(r.tipo === 'creep') return rs.opor !== false;
  if(rs.oporCosto === undefined || rs.nitros === undefined || rs.nitros === null) return true;
  return num(rs.nitros) >= 0 || !num(rs.oporCosto);   // sin No2 va a negativo; ya en negativo, no (2026-11-01)
}
// El primer punto del camino en que se aleja de un rival que puede aprovecharlo → {indice (último casillero al lado), rivalId} o null.
function oportunidadCorte(t, id, ruta){
  if(modoMapa !== 'combate') return null;
  const dop = typeof dodgeOporDe === 'function' ? dodgeOporDe(id) : null;   // 🏃 el dodge roll: no a quien lo originó (js/13, 2026-11-14)
  if(dop && dop.todos) return null;   // 💨 un movimiento libre (Hit and run…): a nadie   // en modo narrativo no hay ataques de oportunidad: se mueve sin frenar
  if(!t || t.oculto || t.bajoTierra || etereoDe(t) || nubeLibre(t) || !ruta || ruta.length < 2) return null;   // (🦟 la Nube tampoco) (🥷 escondido: por rival, abajo)
  if(typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(id)) return null;   // 💀 en 0 de vida no da oportunidad (lo arrastren o se mueva; dueño, 2026-11-14)   // (👁 etéreo: tampoco)   // 🕳 por abajo de la tierra no da oportunidad
  const rivales = new Set(rivalesDe(t));
  oportunidadSecretas = [];
  const ids = [...tokens.entries()].filter(([rid, r]) => rivales.has(r) && !(dop && dop.excluir && rid === dop.excluir) && !r.bajoTierra && !etereoDe(r) && !nubeLibre(r) && !(typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(rid)) && !oporEscondidoPara(t, r) && oporPuede(r)).map(([rid, r]) => ({rid, r, usada: oporUsada(id, rid), escondido: !oporRivalVisible(r)}));
  const vig = typeof vigilantesDe === 'function' ? vigilantesDe(t, id).filter(o => !oportunidadUsadas.has(vigClave(id, o.rid)) && !oporEscondidoPara(t, o.r)) : [];   // 👁 Vigilancia (js/58)
  if(!ids.length && !vig.length) return null;
  for(let i = 1; i < ruta.length; i++){
    const antes = ruta[i - 1], despues = ruta[i];
    for(const o of vig) if(vigilanciaLoVe(o, despues) && vigilanciaSeVe(t, despues, o.r)) return {indice: i, rivalId: o.rid, vigilancia: true, ...(o.acecho ? {acecho: true} : {})};   // (🌱 Al acecho: un ataque de oportunidad)   // se mueve en la mira: se frena ahí
    for(const o of ids){
      const c = {col: o.r.col, fila: o.r.fila};
      // 🕊 Vuela (2026-10-16, dueño): el que cruza por encima de un rival, antes de pasar le da su oportunidad (se frena al lado).
      if(distanciaHex(antes, c) === 1 && distanciaHex(despues, c) === 0){ if(!o.usada) return {indice: i - 1, rivalId: o.rid, cruza: true}; continue; }
      if(distanciaHex(antes, c) === 1 && distanciaHex(despues, c) > 1){
        if(o.escondido){ if(!o.usada && !oportunidadSecretas.some(s => s.rivalId === o.rid)) oportunidadSecretas.push({tokenId: id, rivalId: o.rid}); o.usada = false; continue; }   // 🥷 no lo frena
        if(!o.usada) return {indice: i - 1, rivalId: o.rid};
        o.usada = false;   // se alejó con la oportunidad ya usada: si se vuelve a pegar, es otra
      }
    }
  }
  return null;
}
/* 💨 Oportunidad negada (2026-11-03, dueño: «a la persona a la que se le niega la oportunidad de ataque de oportunidad le tiene que aparecer una
   notificación: fulanito se alejó de vos con Disparo y repliegue. No permite ataque de oportunidad. Se le tiene que avisar para que no pregunte»).
   Un movimiento que no da ataque de oportunidad (el cartel del movimiento libre —Hit and run, Disparo y repliegue, Bomba de humo, el dodge roll libre,
   la huida del robo— al soltar el token, js/06; el Parpadeo / blink, js/13; el Salto y la embestida, js/55; el Dash, js/76): a cada rival que SÍ la
   hubiera tenido (estaba pegado, deja de estarlo, le alcanzan los No2, no la había usado; lo mismo que mira oportunidadCorte) le llega el Aviso al
   centro —a quien lo maneja: el GM si es un creep o tiene 🎮 el control— y queda la línea en la Mesa. Un rival que quien se mueve no ve (oculto, en
   sigilo, en la niebla) no se nombra: no se avisa. `ruta` = las casillas, de la de salida a la de llegada (un teletransporte: [desde, hasta]);
   `excluir` = el id de un rival que no cuenta (el que atraviesa un Dash: a ese le pega). */
function oporNegadaAvisar(t, id, ruta, motivo, excluir, solo){   // `solo`: el único rival a avisar (el dodge roll: a quien lo originó, 2026-11-14)
  try{
    if(modoMapa !== 'combate' || !t || !Array.isArray(ruta) || ruta.length < 2) return [];
    if(t.oculto || t.bajoTierra || etereoDe(t) || nubeLibre(t)) return [];   // ahí tampoco había oportunidad (🥷 escondido: por rival, abajo)
    if(typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(id)) return [];   // 💀 en 0 de vida tampoco
    const rivales = new Set(rivalesDe(t)), negados = [];
    for(const [rid, r] of tokens){
      if(rid === id || rid === excluir || (solo && rid !== solo) || !rivales.has(r) || r.oculto || r.bajoTierra || etereoDe(r) || nubeLibre(r) || (typeof tokenFueraDeCombate === 'function' && tokenFueraDeCombate(rid)) || !oporRivalVisible(r) || oporEscondidoPara(t, r) || !oporPuede(r)) continue;
      if(oportunidadUsadas.has(oporClave(id, rid))) continue;   // ya se le ofreció por esta misma salida y siguen pegados (no es un tope por ronda: el único límite son los No2)
      const c = {col: r.col, fila: r.fila};
      if(ruta.some((b, i) => i > 0 && distanciaHex(ruta[i - 1], c) === 1 && distanciaHex(b, c) !== 1)) negados.push([rid, r]);
    }
    const quien = nombreDe(t), con = String(motivo || 'un movimiento que no da ataque de oportunidad');
    negados.forEach(([, r]) => {
      const decide = oporDecide(r), uid = decide === 'gm' ? ((fbPartida && fbPartida.gmUid) || (soyGM ? fbUsuario.uid : '')) : decide;
      const texto = `${quien} se alejó de ${nombreDe(r)} con ${con}: no permite ataque de oportunidad.`;
      try{ mesaLinea(`💨 ${texto}`, 'recordatorio'); }catch(err){}
      try{ momentoAbrir({tipo: 'oportunidad-negada', icono: '💨', titulo: `${quien} se alejó de ${nombreDe(r)}`, resultado: 'No permite ataque de oportunidad', estado: 'listo',
        datos: {...(uid ? {paraUid: uid} : {}), aviso: true, boton: 'Entendido',
          pasos: [{titulo: 'Sin ataque de oportunidad', texto: `${quien} se alejó de ${nombreDe(r)} con ${con}: no permite ataque de oportunidad.`}]}}); }catch(err){}
    });
    return negados.map(([rid]) => rid);
  }catch(err){ console.error('No se pudo avisar la oportunidad negada:', err); return []; }
}
// Quién decide por el rival: 'gm' (un creep, o un personaje con 🎮 el control del GM) o el uid del jugador dueño.
function oporDecide(r){
  if(r.tipo === 'creep') return 'gm';
  const f = fichasPub.get(String(r.fichaId || '').split(SEP_INVOCACION)[0]);
  return (f && f.resumen && f.resumen.control) || (f && f.duenoUid) || r.duenoUid || 'gm';
}
// El registro en la Mesa (el dueño quiere que el evento quede en el log, no solo en el momento): la línea roja de siempre al frenarse,
// y una línea con cómo terminó.
const oporMesa = (texto, desde) => mesaLinea('⚔ ' + texto, desde);   // la línea común de la Mesa (comun/mesa.js)
const oporSoyDecisor = d => !!(d && d.datos) && (d.datos.decide === 'gm' ? soyGM : d.datos.decide === fbUsuario.uid);

// En la pantalla de quien se aleja, al llegar al casillero donde se frenó.
async function oportunidadResolver(){
  let p = oportunidadPendiente;
  oportunidadPendiente = null;
  if(!p) return;
  const t = tokens.get(p.tokenId), r = tokens.get(p.rivalId);
  if(!t || !r) return;
  /* 🌱 Al acecho (la Raíz Tentacular, P474, dueño 2026-12-14: «si alguien pasa dentro de esa área, tiene un ataque de oportunidad»): se frena como en la
     vigilancia (una vez por turno a cada uno) y sigue como un ataque de oportunidad común, con su arma, sin que se le vaya nada. */
  if(p.vigilancia && p.acecho){ oportunidadUsadas.add(vigClave(p.tokenId, p.rivalId)); p = {...p, vigilancia: false}; }
  else if(p.vigilancia) oportunidadUsadas.add(vigClave(p.tokenId, p.rivalId));   // 👁 la vigilancia: una vez por camino (si lo deja pasar, no vuelve a frenarlo en este turno)
  else oporMarcar(p.tokenId, p.rivalId);
  if(!p.vigilancia && !p.acecho && await oporRetirada(t, r, p)) return;   // Retirada limpia: se fue sin darle la oportunidad
  const decide = oporDecide(r);
  oporEspera = {...p, momentoId: null, resultado: null};
  const e = oporEspera;
  oporMesa(p.vigilancia ? `👁 ${nombreDe(t)} se mueve en la mira de ${nombreDe(r)}, que está en vigilancia` : `${nombreDe(t)} ${p.acecho ? 'pasa al alcance de' : p.cruza ? 'pasa por encima de' : 'se alejó de'} ${nombreDe(r)}: posible ataque de oportunidad`, 'alerta-roja');
  renderOporEspera();
  e.momentoId = await momentoAbrir({tipo: 'oportunidad', icono: p.vigilancia ? '👁' : '⚔', titulo: p.vigilancia ? `${nombreDe(t)} se mueve en la mira de ${nombreDe(r)}…` : `${nombreDe(t)} ${p.acecho ? 'pasa al alcance de' : p.cruza ? 'pasa por encima de' : 'se aleja de'} ${nombreDe(r)}…`, estado: 'esperando', resuelve: decide,
    datos: {centro: true, moverId: p.tokenId, rivalId: p.rivalId, decide, ...(p.cruza ? {cruza: true} : {}), ...(p.acecho ? {acecho: true} : {}), ...(p.vigilancia ? {vigilancia: true} : {})}});   // 🕊 cruza: el que vuela pasa por encima
  if(!e.momentoId && oporEspera === e){ oporEspera = null; renderOporEspera(); oporContinuar(e); }   // sin reglas publicadas: sigue como antes
}
/* 💍 P266 (dueño, 2026-11-23: «el aviso del anillo sale primero»): quien se frena en el primer paso (se aleja de un rival pegado) con Puntería
   certera, el Foco de un anillo o una Apuntada activos ve antes «Si te movés, lo perdés. [Moverme igual] [Cancelar]» (`quietoAvisoAntes`, js/126).
   Cancelar: no se mueve, no hay oportunidad (el par no se marca como usado) y no pierde nada. Moverme igual: el bono se da por perdido ya
   (`quietoMarcar`: aunque el rival lo ataque y no termine de moverse) y recién ahí se le ofrece la oportunidad; al seguir el camino no se vuelve
   a preguntar. Sin bono activo (o en un dodge roll), como siempre. Si el camino se frena más adelante (no en el primer paso), el aviso ya sale
   antes, en confirmarRuta (js/08), porque ahí se mueve antes de ofrecer la oportunidad. */
async function oportunidadTrasAvisoQuieto(id){
  const p = oportunidadPendiente;
  if(!p || typeof quietoAvisoAntes !== 'function') return oportunidadResolver();
  const o = {};
  let si = true;
  try{ si = await quietoAvisoAntes(id, o); }catch(err){ console.error('💍 P266: el aviso antes de la oportunidad', err); si = true; }
  if(!si){
    if(oportunidadPendiente === p) oportunidadPendiente = null;
    if(typeof dodgeFrenado !== 'undefined') dodgeFrenado.delete(id);
    pedirDibujo();
    return;
  }
  if(o.pregunto && typeof quietoMarcar === 'function') quietoMarcar(id);
  oportunidadPendiente = p;
  return oportunidadResolver();
}
/* Retirada limpia (2026-10-04, dueño, mecánica de las piernas): quien se aleja tiene una chance de no darle el ataque de oportunidad al
   rival. Antes de preguntarle nada al rival, a quien se aleja se le abre un cartel paso a paso (la estética del duelo, como las trampas):
   qué chance tiene y con qué número sale, y el botón «🎲 Tirar 1d6» — no se tira solo ni en silencio (dueño: «el anuncio y la tirada no
   pueden ser silenciosas y automáticas en el log»). Los dados ruedan, el cartel muestra el resultado y el resto de la mesa lo ve en la
   Crónica. Con 100 % sale siempre: el cartel lo anuncia, sin tirar. Si sale, sigue su camino como lo marcó; si no, el rival decide como
   siempre. Igual para personajes, invocaciones y creeps (chanceDe, js/21). */
const retiradaDe = t => chanceDe(t, 'retirada');   // js/21
async function oporRetirada(t, r, p){
  const pct = retiradaDe(t);
  if(pct <= 0) return false;
  const nomT = nombreDe(t), nomR = nombreDe(r);
  // El cartel común de las chances (js/21: cartel, dados, resultado, Crónica y Mesa).
  const sale = await chanceCartel({clave: 'retirada', icono: '🦵', titulo: 'Retirada limpia', mecanica: 'Retirada limpia', stat: 'retirada', pct, t,
    paso1: {titulo: `${p.cruza ? 'Pasás por encima de' : 'Te alejás de'} ${nomR}`, texto: pct >= 100
      ? 'Tus piernas te sacan siempre del cuerpo a cuerpo: te alejás sin darle ataque de oportunidad.'
      : `Con Retirada limpia, si sale, te alejás sin darle ataque de oportunidad; si no, ${nomR} puede atacarte.`},
    momento: `${nomT} intenta una Retirada limpia de ${nomR}`,
    exito: {grande: '¡RETIRADA LIMPIA!', chico: 'Seguís tu camino sin ataque de oportunidad', cronica: '…¡se fue limpio! Sin ataque de oportunidad.',
      mesa: `⚔ ${nomT} se alejó de ${nomR} con Retirada limpia: sin ataque de oportunidad`},
    fallo: {grande: 'NO ALCANZÓ', chico: `${nomR} puede atacarte de oportunidad`, cronica: `…no le alcanzó. ${nomR} puede atacarlo de oportunidad.`,
      mesa: `⚔ ${nomT} intentó una Retirada limpia: no le alcanzó`},
    botonOk: 'Seguir mi camino'});
  if(!sale) return false;
  oporContinuar(p);
  return true;
}
function renderOporEspera(){
  // Con la estética del cuadro del duelo (2026-10-03, pedido del dueño: unificar los carteles de combate): comun/aviso-combate.js.
  if(!oporEspera){ AvisoCombate.cartel('opor-espera', null); return; }
  const r = tokens.get(oporEspera.rivalId);
  const nomR = r ? nombreDe(r) : 'el rival';
  if(oporEspera.resultado){
    AvisoCombate.cartel('opor-espera', {icono: '⚔', titulo: 'Ataque de oportunidad', texto: oporEspera.resultado,
      botones: [{texto: 'Entendido', id: 'opor-espera-ok', alClic: () => { oporEspera = null; renderOporEspera(); }}]});
    return;
  }
  AvisoCombate.cartel('opor-espera', {icono: oporEspera.vigilancia ? '👁' : '⚔', titulo: oporEspera.vigilancia ? `Te movés en la mira de ${nomR}` : `${oporEspera.acecho ? 'Pasás al alcance de' : oporEspera.cruza ? 'Pasás por encima de' : 'Te alejás de'} ${nomR}`, texto: oporEspera.vigilancia ? 'Está en vigilancia: esperando a ver si te dispara…' : 'Esperando a ver si aprovecha el ataque de oportunidad…',
    botones: [{texto: 'Seguir sin esperar', sec: true, id: 'opor-espera-seguir', titulo: 'Si nadie contesta: seguís tu camino como lo marcaste', alClic: () => {
      const e = oporEspera; oporEspera = null; renderOporEspera();
      if(e.momentoId) momentoActualizar(e.momentoId, {estado: 'no', resultado: '…nadie contestó: sigue su camino.'});
      const t = tokens.get(e.tokenId), r2 = tokens.get(e.rivalId);
      oporMesa(`${t ? nombreDe(t) : 'Quien se alejaba'} siguió sin esperar: ${r2 ? nombreDe(r2) : 'el rival'} no contestó a tiempo`);
      oporContinuar(e);
    }}]});
}
// 🥷 Al terminar de moverse: la pregunta en silencio a quien maneja a cada rival escondido del que se alejó de verdad (si el camino se cortó
// antes, por una trampa o porque lo frenó otro, y sigue pegado, no hay nada).
async function oportunidadSecretasPublicar(tokenId){
  const lista = oportunidadSecretas.filter(s => s.tokenId === tokenId);
  oportunidadSecretas = oportunidadSecretas.filter(s => s.tokenId !== tokenId);
  for(const s of lista){
    const t = tokens.get(s.tokenId), r = tokens.get(s.rivalId);
    if(!t || !r || oporAlLado(s.tokenId, s.rivalId)) continue;
    const decide = oporDecide(r);
    await momentoAbrir({tipo: 'oportunidad', icono: '⚔', titulo: `${nombreDe(t)} se aleja de ${nombreDe(r)}…`, estado: 'esperando', resuelve: decide,
      datos: {centro: true, moverId: s.tokenId, rivalId: s.rivalId, decide, secreto: true}});
  }
}
// Sigue el camino que había marcado, desde donde se frenó (el resto pasa por las mismas reglas: trampas, percepción, otros rivales).
function oporContinuar(e){
  if(typeof dodgeFrenado !== 'undefined') dodgeFrenado.delete(e.tokenId);   // 🏃 sigue el dodge roll: al llegar, se revisa si salió (js/13)
  const t = tokens.get(e.tokenId);
  if(!t || !e.resto || e.resto.length < 2) return;
  // 🐞 (2026-11-03, pruebas en el mapa): si el token ya no está donde se frenó (lo movieron después, p. ej. el GM lo arrastró de nuevo), no se
  // retoma el camino viejo: si no, el tramo viejo volvía a «alejarse» del rival y el cartel «Te alejás de…» reaparecía para siempre.
  if(!oporSigueDondeSeFreno(t, e.resto)) return;
  const ruta = e.resto.map(c => ({col: c.col, fila: c.fila}));
  const fin = ruta[ruta.length - 1], pc = hexCentro(fin.col, fin.fila);
  rutaSoltada({id: e.tokenId, ruta, movio: true, libre: false, costo: costoMoverDe(t), x: pc.x, y: pc.y}, t);
  pedirDibujo();
}

// ¿El token sigue en la casilla donde se frenó (la primera del resto del camino)? (función pura, la usa oporContinuar)
function oporSigueDondeSeFreno(t, resto){
  const c = Array.isArray(resto) && resto[0];
  return !!(t && c) && Math.round(num(t.col)) === Math.round(num(c.col)) && Math.round(num(t.fila)) === Math.round(num(c.fila));
}
// Llega o cambia un momento de oportunidad (lo llama momentoRecibido, js/16).
const oporUltimos = new Map(), oporTrasCaminata = new Set();   // (🚶 la pregunta que espera a que el otro termine de caminar)
const oporPorMover = new Map();   // 🏃 tokenId → estado de su último momento de oportunidad (lo mira el respaldo de la ronda de «¿Esquiva?», js/118)
function oporMomento(id, d){
  if(d.tipo !== 'oportunidad') return;
  if(d.datos && d.datos.moverId) oporPorMover.set(String(d.datos.moverId), d.estado);
  // Quien decide: la pregunta al centro.
  if(d.estado === 'si' && d.datos && d.datos.vigilancia && (oporUltimos.get(id) || {}).estado === 'esperando' && typeof vigilanciaRecien === 'function') vigilanciaRecien(d.datos.rivalId);   // 👁 ya disparó (N21)
  oporUltimos.set(id, d);
  if(d.estado === 'esperando' && oporSoyDecisor(d) && !(oporDecision && oporDecision.id === id)){
    // 🚶💢 Si en esta pantalla el que se aleja todavía camina (o amaga, js/157), la pregunta espera a que termine (dueño, 2026-12-06: «vibra un poco y ahí aparece el cartel»).
    const mv = d.datos && d.datos.moverId ? String(d.datos.moverId) : '';
    if(mv && typeof caminatas !== 'undefined' && caminatas.has(mv) && typeof caminataEspera === 'function'){
      if(!oporTrasCaminata.has(id)){ oporTrasCaminata.add(id); caminataEspera(mv).then(() => { oporTrasCaminata.delete(id); const u = oporUltimos.get(id); if(u) oporMomento(id, u); }); }
    }
    else{ oporDecision = {id, d, paso: 'pregunta', armas: null}; renderOporDecision(); if(d.datos && d.datos.vigilancia) oporVerCosto(oporDecision); }
  }
  if(d.estado !== 'esperando' && oporDecision && oporDecision.id === id && !oporDecision.cerrar){ oporDecision = null; renderOporDecision(); }   // lo contestó otra pantalla
  // Quien se aleja: la respuesta.
  if(d.datos && d.datos.secreto && d.estado === 'si' && d.creadoPor === fbUsuario.uid && !oporSoyDecisor(d) && !oporSecretosVistos.has(id)){   // 🥷 se revela
    oporSecretosVistos.add(id);
    const r = tokens.get(d.datos.rivalId);
    toast(`⚔ ¡${r ? nombreDe(r) : 'Alguien escondido'} te ataca de oportunidad desde las sombras!`);
  }
  if(oporEspera && oporEspera.momentoId === id && !oporEspera.resultado){
    if(d.estado === 'no'){ const e = oporEspera; oporEspera = null; renderOporEspera(); oporContinuar(e); toast(`⚔ ${d.resultado && /nadie/.test(d.resultado) ? 'Seguís tu camino' : 'Te dejó pasar: seguís tu camino'}`); }
    else if(d.estado === 'si'){
      const r = tokens.get(oporEspera.rivalId);
      // 🏃 En medio de un dodge roll (2026-11-14): el camino se descarta como siempre, pero el dodge roll sigue — su cartel queda para volver a arrastrar el token.
      const enDodgeRoll = typeof dodgeFrenado !== 'undefined' && dodgeFrenado.delete(oporEspera.tokenId);
      oporEspera.resultado = `${r ? nombreDe(r) : 'El rival'} ${oporEspera.vigilancia ? 'te dispara desde la vigilancia' : 'te ataca de oportunidad'}: ${enDodgeRoll ? 'resolvé el duelo y después volvé a arrastrar el token para terminar el dodge roll (o tocá «Me quedo»).' : 'resolvé el duelo y después seguí tu turno como quieras.'}`;
      renderOporEspera();
    }
  }
}
const oporSecretosVistos = new Set();
// 👁 El costo del disparo en la pregunta (N20): se lee la ficha y se vuelve a dibujar el cartel.
async function oporVerCosto(od){
  const r = tokens.get((od.d.datos || {}).rivalId);
  if(!r) return;
  let armas = null;
  try{ armas = await vigilanciaArmasDe(r); }catch(err){ console.error('No se pudo leer el costo del disparo:', err); return; }
  if(oporDecision !== od || od.paso !== 'pregunta') return;
  od.costos = armas; renderOporDecision();
}
function renderOporDecision(){
  // Con la estética del cuadro del duelo (2026-10-03, pedido del dueño: unificar los carteles de combate): comun/aviso-combate.js.
  if(!oporDecision){ AvisoCombate.cartel('opor-decision', null); return; }
  const dt = oporDecision.d.datos || {};
  const m = tokens.get(dt.moverId), r = tokens.get(dt.rivalId);
  const nomM = m ? nombreDe(m) : 'Alguien', nomR = r ? nombreDe(r) : 'tu personaje';
  if(oporDecision.paso === 'arma'){
    AvisoCombate.cartel('opor-decision', {icono: dt.vigilancia ? '👁' : '⚔', titulo: `¿Con qué arma ${dt.vigilancia ? 'dispara' : 'ataca'} ${nomR}?`, texto: dt.vigilancia ? 'Disparo desde la vigilancia: cuesta lo de un ataque. Si no le alcanzan los No2, queda debiendo.' : 'Ataque de oportunidad: cuesta lo de un primer ataque y no cuenta como ataque del turno.',
      botones: [...oporDecision.armas.map(a => ({texto: `${a.nombre} — ${a.costo} No2`, detalle: [dt.vigilancia ? vigilanciaCostoTxt(a) : '', a.detalle || ''].filter(Boolean).join(' · '), alClic: () => oporAtacar(a)})), {texto: 'Mejor no', sec: true, alClic: () => oporResponder(false)}]});
  }else{
    AvisoCombate.cartel('opor-decision', dt.vigilancia ? {icono: '👁', titulo: `${nomM} se mueve en la mira de ${nomR}`, texto: `${nomR} está en vigilancia. ¿Dispara?${(oporDecision.costos || []).map(a => ` ${oporDecision.costos.length > 1 ? a.nombre + ': c' + vigilanciaCostoTxt(a).slice(1) : vigilanciaCostoTxt(a)}.`).join('')} Después del disparo se le va la vigilancia (con el nivel 2, después del segundo, a otro rival).`,
      botones: [{texto: 'Sí, disparar', alClic: () => oporResponder(true)}, {texto: 'Dejarlo pasar', sec: true, alClic: () => oporResponder(false)}]}
    : {icono: '⚔', titulo: `${nomM} ${dt.acecho ? 'pasa al alcance de' : dt.cruza ? 'pasa por encima de' : 'se aleja de'} ${nomR}`, texto: dt.secreto ? `¿Ataque de oportunidad? (${nomM} no ve a ${nomR}: si lo dejás pasar, no se entera de nada)` : '¿Ataque de oportunidad?',
      botones: [{texto: 'Sí, atacar', alClic: () => oporResponder(true)}, {texto: 'No, dejarlo pasar', sec: true, alClic: () => oporResponder(false)}]});
  }
}
async function oporResponder(si){
  const od = oporDecision;
  if(!od) return;
  if(!si){
    oporDecision = null; renderOporDecision();
    momentoActualizar(od.id, {estado: 'no', resultado: '…y lo deja pasar.'});
    const dt = od.d.datos || {}, m = tokens.get(dt.moverId), r = tokens.get(dt.rivalId);
    if(dt.secreto) return;   // 🥷 sin rastro: el otro no se enteró de nada
    oporMesa(dt.vigilancia ? `👁 ${r ? nombreDe(r) : 'El rival'} dejó pasar a ${m ? nombreDe(m) : 'quien se movía'}: sigue en vigilancia` : `${r ? nombreDe(r) : 'El rival'} dejó pasar a ${m ? nombreDe(m) : 'quien se alejaba'}: no hubo ataque de oportunidad`);
    return;
  }
  // Con qué puede atacar: las armas (o la mano limpia) a las que les alcanzan los No2.
  const dt = od.d.datos || {}, r = tokens.get(dt.rivalId);
  if(!r){ oporDecision = null; renderOporDecision(); return; }
  let armas = [];
  try{ armas = dt.vigilancia ? await vigilanciaArmasDe(r) : await oporArmasDe(r); }catch(err){ console.error('No se pudieron leer las armas para el ataque de oportunidad:', err); }
  if(!armas.length && dt.vigilancia){   // 👁 sin un arma a distancia: avisa y el rival sigue su camino
    oporDecision = null; renderOporDecision();
    momentoActualizar(od.id, {estado: 'no', resultado: '…no tiene un arma a distancia en la mano: sigue su camino.'});
    oporMesa(`👁 ${nombreDe(r)} no tiene un arma a distancia en la mano: no puede disparar desde la vigilancia`, 'alerta-roja');
    return;
  }
  if(!dt.vigilancia && typeof golpeAnunciadoOpcion === 'function'){ const g = golpeAnunciadoOpcion(r, dt.moverId); if(g) armas = [g, ...armas]; }   // 🪓 (js/63)
  if(!armas.length){ toast('No le alcanzan los No2 para un ataque de oportunidad con ninguna mano'); return; }
  if(armas.length === 1){ oporAtacar(armas[0]); return; }
  od.armas = armas; od.paso = 'arma';
  renderOporDecision();
}
// Qué hace el arma de un creep o una invocación, en una línea (2026-10-04, dueño: «poder decidir con la información completa» al elegir con qué
// arma atacar de oportunidad, sin salir del cartel). Un personaje usa la ficha corta del arma (ItemCorto.armaEsencial).
function oporDetalle(dano, x, arma){
  const r = arma || Combatiente.armaEnMano(x) || {};
  const p = [dano ? `Daño ${dano}` : '', `Tipo ${num(r.tipoDado) || 8}`, r.armaDeRango ? 'a distancia' : ''];
  if(r.sinParry) p.push('No se puede parrear');
  if(r.oporGratis) p.push('Oportunidad sin No2');
  if(num(r.critD20)) p.push(`+${num(r.critD20)} d20 en el crítico`);
  if(num(r.ignoraResistCrit)) p.push(`Ignora ${num(r.ignoraResistCrit)} de Res. crítico`);
  return p.filter(Boolean).join(' · ');
}
// [{nombre, costo, yo, ataque, detalle}] para el duelo, de quien ataca (creep, personaje o invocación).
async function oporArmasDe(r){
  const nombre = nombreDe(r);
  if(r.tipo === 'creep'){
    const sc = creepPrivadoDe(r.fichaId);
    if(!sc) return [];
    const costo = CreepCalculo.costoOportunidad(sc);
    const n = sc.nitros === null || sc.nitros === undefined ? CreepCalculo.nitrosMax(sc) : num(sc.nitros);
    if((costo > 0 && n < 0) || !Combatiente.sirveDeOportunidad(Combatiente.armaDeCombatiente(sc))) return [];   // con un arco no hay oportunidad; sin No2 va a negativo, ya en negativo no (2026-11-01)
    return [{nombre: Combatiente.armaEnMano(sc).nombre || (Combatiente.armaEnMano(sc).sinArma ? 'sin arma' : 'su arma'), costo, yo: {ref: r.fichaId, tipo: 'creep', nombre}, detalle: oporDetalle(CreepCalculo.ataqueTxt(sc), sc, Combatiente.armaDeCombatiente(sc)),
      ataque: Combatiente.ataqueConSuArma(sc, 'oportunidad', CreepCalculo.alcance(sc), st => CreepCalculo.modTotal(sc, st))}];
  }
  await bnCargarPiezas();
  const [fichaId, invId] = String(r.fichaId).split(SEP_INVOCACION);
  const c = await FichaGuardado.cargar(fbDb, fbRutaCampana(`fichas/${fichaId}`), {mezclarCatalogo: bnMezclarCatalogo});
  if(!c || !c.S) return [];
  const S = c.S;
  if(invId){
    const inv = (S.invocaciones || []).find(x => x && x.id === invId);
    if(!inv) return [];
    const costo = Math.max(0, Combatiente.costoEspecial(Combatiente.armaEnMano(inv).tipoDado, Combatiente.armaDeCombatiente(inv), 'oportunidad') - Combatiente.ahorroEspecial('oportunidad', st => FichaResumen.invModTotal(inv, st)));
    if(costo > 0 && num(inv.nitros) < 0) return [];   // sin No2 va a negativo; ya en negativo, no (2026-11-01)
    return [{nombre: Combatiente.armaEnMano(inv).nombre || (Combatiente.armaEnMano(inv).sinArma ? 'sin arma' : 'su arma'), costo, yo: {ref: r.fichaId, tipo: 'pj', nombre}, detalle: oporDetalle(typeof InvCalculo !== 'undefined' ? InvCalculo.ataqueTxt(inv) : '', inv, Combatiente.armaDeCombatiente(inv)),
      ataque: Combatiente.ataqueConSuArma(inv, 'oportunidad', typeof InvCalculo !== 'undefined' ? InvCalculo.alcance(inv) : 1, typeof InvCalculo !== 'undefined' ? st => InvCalculo.modTotal(inv, st) : undefined)}];
  }
  const calc = FichaCalculo.calcular(S);
  const disponibles = S.nitros === null || S.nitros === undefined ? num(calc.final.nitros) : num(S.nitros);
  const todas = FichaCombate.armasEquipadasConDano(S).map(x => x.item), lista = todas.filter(Combatiente.sirveDeOportunidad);   // el arco no sirve de oportunidad
  if(todas.length && !lista.length) return [];   // solo un arco: tampoco a mano limpia (tiene las dos manos ocupadas)
  return (lista.length ? lista : [null]).map(arma => ({arma, costo: FichaCombate.costoAtaqueEspecial(arma, 'oportunidad', S)}))
    .filter(x => !x.costo || disponibles >= 0)   // sin No2 va a negativo; ya en negativo, no (2026-11-01)
    .map(({arma, costo}) => ({nombre: arma ? arma.nombre : 'sin arma', costo, yo: {ref: fichaId, tipo: 'pj', nombre},
      detalle: arma ? [`Daño ${FichaCombate.armaDanoTxt(arma, FichaCombate.dmgParaArma(S, arma, calc))}`, typeof ItemCorto !== 'undefined' ? ItemCorto.armaEsencial(arma) : ''].filter(Boolean).join(' · ') : 'A mano limpia',
      ataque: {tipo: 'oportunidad', armaId: arma ? arma.id : '', armaNombre: arma ? arma.nombre : '', tipoDado: FichaCombate.tipoAtaque(arma), rango: !!(arma && arma.armaDeRango), alcance: FichaCombate.alcanceDeArma(S, arma), ...Combatiente.ataqueDeArma(arma, st => calc.final[st], 'oportunidad')}}));
}
async function oporAtacar(a){
  const od = oporDecision;
  if(!od || !a) return;
  // ⚖ 👁 Ya en negativo (N20): la regla, o hacerlo igual con la mesa. Si la respeta, lo deja pasar y sigue en vigilancia.
  if((od.d.datos || {}).vigilancia && Combatiente.defensaSinNo2(a.no2, a.costo)){
    if(od.preguntando) return;
    od.preguntando = true;
    const si = await Combatiente.reglaNo2({nombre: a.yo.nombre, nitros: a.no2, accion: 'disparar desde la vigilancia'});
    od.preguntando = false;
    if(oporDecision !== od) return;   // mientras tanto lo contestó otra pantalla
    if(!si){ oporResponder(false); return; }
  }
  od.cerrar = true;
  oporDecision = null; renderOporDecision();
  const dt = od.d.datos || {}, m = tokens.get(dt.moverId), r = tokens.get(dt.rivalId);
  if(!m){ toast('Quien se alejaba ya no está en el mapa'); return; }
  const conArma = a.nombre && a.nombre !== 'sin arma' && a.nombre !== 'su arma' ? ` con ${a.nombre}` : '';
  await momentoActualizar(od.id, {estado: 'si', resultado: dt.vigilancia ? `…y ${r ? nombreDe(r) : 'su rival'} le dispara desde la vigilancia${conArma}.` : `…y ${r ? nombreDe(r) : 'su rival'} lo ataca de oportunidad${conArma}.`});
  oporMesa(dt.vigilancia ? `👁 ${r ? nombreDe(r) : 'El rival'} le dispara a ${nombreDe(m)} desde la vigilancia${conArma}` : `${r ? nombreDe(r) : 'El rival'} ataca de oportunidad a ${nombreDe(m)}${conArma}`);
  if(dt.vigilancia && r && typeof vigilanciaDisparo === 'function') vigilanciaDisparo(r, a, dt.moverId);   // (a la par del duelo: esperarla lo demoraba)   // un solo disparo (dos con el nivel 2, P469)
  if(typeof a.alUsar === 'function') a.alUsar();   // 🪓 el golpe anunciado se gasta (js/63)
  try{
    let espaldaPdg = 0, espalda = false;   // 🗡 quien se aleja dándole la espalda (js/13): +1 PdG (desde el sigilo, además, su Evasión vale 1)
    try{ espalda = r ? porLaEspalda(r, m) : false; espaldaPdg = r ? espaldaBono(r, m, a.ataque) : 0; }catch(err){ console.error('No se pudo ver si es por la espalda:', err); }
    let miedo = 0;
    let malviaje = false;
    try{ miedo = r ? miedoContra(r, m) : 0; malviaje = !!(miedo && miedoEsMalviaje(r, m)); }catch(err){ console.error('No se pudo ver el miedo:', err); }   // 😱 (js/52) · 🌺 malviajando
    let tiro = dt.vigilancia ? {pdg: num(a.vigPdg) > 0 ? num(a.vigPdg) : VIGILANCIA_PDG, motivo: 'desde la vigilancia'} : null;   // 👁 el disparo de la vigilancia: +2 PdG (dueño, 2026-10-21)
    // 👁 Y suma lo de un disparo normal (P469, dueño 2026-12-13): Apuntar (que se gasta), las mecánicas del arco con Tensar, y Marcar (js/35, js/36).
    if(dt.vigilancia && r && a.ataque && a.ataque.rango){
      const fichaPj = r.tipo === 'pj' && !String(r.fichaId).includes(SEP_INVOCACION) ? r.fichaId : '';
      const msgV = fichaPj ? {alTensar: c => editarPersonajeMapa(fichaPj, S => { S.nitros = num(S.nitros) - c; return true; })
        .catch(err => { console.error('No se pudo cobrar el Tensar:', err); mesaLinea(`🏹 ${nombreDe(r)}: descontale ${c} No2 a mano (tensó el arco)`); })} : null;
      try{ tiro = arcoBonos(r, m, a.ataque, tiro); tiro = await arcoTensar(a.ataque, msgV, tiro); arcoApuntarGastar(r, a.ataque); }catch(err){ console.error('No se pudieron sumar las mecánicas del arco a la vigilancia:', err); }
      try{ tiro = marcaBonos(r, m, a.ataque, tiro); }catch(err){ console.error('No se pudo sumar la marca a la vigilancia:', err); }
    }
    let estandarte = null;
    try{ estandarte = r && typeof estandarteBonus === 'function' ? estandarteBonus(r, a.yo) : null; }catch(err){ console.error('No se pudo ver el estandarte:', err); }   // 🚩 (js/73)
    let carancho = 0;
    try{ carancho = r && typeof caranchoBono === 'function' ? caranchoBono(r, m) : 0; }catch(err){ console.error('No se pudo ver el Ojo de carancho:', err); }   // 🦅 (js/13)
    await Duelo.crear({yo: a.yo, ataque: a.ataque, espalda, espaldaPdg, ...(carancho ? {carancho} : {}), miedo, ...(malviaje ? {malviaje} : {}), ...(tiro ? {tiro} : {}), ...(estandarte ? {estandarte} : {})}, {id: dt.moverId, nombre: nombreDe(m), tipo: m.tipo, fichaId: m.fichaId, duenoUid: m.duenoUid}, dt.rivalId);
  }catch(err){
    console.error('No se pudo abrir el duelo de oportunidad:', err);
    toast('No se pudo abrir el duelo: ' + String((err && err.message) || err).slice(0, 120));
  }
}
