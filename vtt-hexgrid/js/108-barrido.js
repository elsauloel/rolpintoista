/* ---------- 🌀 Barrido, Coletazo y Remolino: un ataque por cada rival al lado, uno por uno (dueño, 2026-11-08) ----------
   «El barrido debe aplicar los efectos del arma a cada personaje que golpee. A fines prácticos es como si fueran múltiples ataques continuados
   uno de otro y van a aplicar las mismas reglas de un ataque. Si esquiva, esquiva, si pega, pega… solo que el contexto del ataque, el inicio,
   es el barrido.» «Cuando uno aprieta barrido, lo primero que debe elegir es el primer objetivo del barrido. Y a partir de ahí, se sigue … en
   el mismo sentido de la animación» (el giro dibuja la hoja en el sentido de las agujas del reloj: js/94, ondaFxDibujarGiro). «El objetivo
   brilla con un pulso, desde el token se despliega el menú del duelo… cuando se termina ese duelo, el menú se repliega … y pasa al siguiente.»
   El Remolino del Warrior (dueño, el mismo día: «que sea prácticamente lo mismo visualmente que el barrido») hace lo mismo, con su paso de más:
   antes de pegar elige si se mueve 1 casilla (ondaConGiro, js/43) y alcanza a los que estaban al lado de las dos posiciones.

   Cómo va: el ataque es uno con el arma (`habilidad-arma`, comun/combatiente.js ataqueConArreglos, con `barrido`; `barridoPaso` el del Remolino),
   así que cada golpe es un duelo común: su tirada de PdG, Evasión / Parry / Bloqueo, crítico, los efectos del arma, las Espinas (es un golpe
   cuerpo a cuerpo directo), el Aguante del que lo recibe y los bonos del arma con la que se pega. Lo cobrado por la habilidad va con el primero.
   La pantalla de quien lo hace arma la cascada: elige el primero, se ve el giro (arranca en ese rival), y por cada rival crea su duelo con
   dueloElegirObjetivoMapa (js/13, `barridoObjetivo`: con todos los bonos de un ataque común) y espera a que se resuelva antes del siguiente.
   El cuadro del duelo ya hace lo visual: el pulso en el token y el despliegue al abrirse, y el repliegue hacia su token cuando se abre el
   siguiente (comun/duelo.js animarEntrada / animarSalida). Los dados del Aguante van solo al primer rival (`aguanteDados`, js/56). */
const BARRIDO_PAUSA_MS = 1400;   // entre un duelo resuelto y el siguiente: que se alcance a leer el resultado antes de que se repliegue
const BARRIDO_TOPE_MS = 20 * 60 * 1000;   // si un duelo nunca termina (se cerró la pestaña…), la cascada no queda esperando para siempre

function barridoNombre(ataque){ return String((ataque && ataque.habNombre) || 'Barrido'); }
// Los rivales que puede alcanzar: pegados a `centros` (la casilla donde está y, en el Remolino que se movió, también la de salida).
function barridoRivales(yo, centros){
  const propio = t => t.fichaId === yo.ref && t.tipo === yo.tipo;
  return [...tokens.entries()].map(([id, t]) => ({...t, id}))
    .filter(t => !propio(t) && (!t.oculto || soyGM) && !t.bajoTierra && !etereoDe(t) && !(typeof tapadoPorNiebla === 'function' && sinOjo(() => tapadoPorNiebla(t))))   // 👁 sin el ojo del GM (P322)
    .filter(t => !(tokenFueraDeCombate(t.id)))   // 💀 un caído no recibe el giro
    .filter(t => dueloEsRival(yo, t) && !sueltoNoAtacable(t))   // 📦 un objeto sin vida, no (2026-11-25)
    .filter(t => typeof objetoFueraDelArea !== 'function' || !objetoFueraDelArea(t))   // 🚩 ni uno con vida (tótem, estandarte, suelto): «¿Lo afecta?» a quien lo decide (js/139, P372)
    .filter(t => centros.some(c => distanciaHex(c, t) === 1));
}
// El ángulo en pantalla (y hacia abajo): crece en el sentido de las agujas del reloj, como la hoja del giro.
function barridoAngulo(centro, t){
  const a = hexCentro(centro.col, centro.fila), b = hexCentro(t.col, t.fila);
  return Math.atan2(b.y - a.y, b.x - a.x);
}
// El orden: desde el primero, en el sentido de las agujas del reloj alrededor de donde gira.
function barridoOrden(centro, primero, rivales){
  const dos = 2 * Math.PI, a0 = barridoAngulo(centro, primero);
  return rivales.map(t => ({t, d: t.id === primero.id ? -1 : (((barridoAngulo(centro, t) - a0) % dos) + dos) % dos}))
    .sort((x, y) => x.d - y.d).map(x => x.t);
}
function barridoCancelado(msg){
  dueloAvisoObjetivoOcultar();
  if(msg.alCancelar){ msg.alCancelar(); return; }
  try{ MensajesMapa.alMarco($('#botonera-marco'), 'duelo-cancelado'); }catch(e){}
}
/* 🌀 La pregunta «¿Querés ejecutarlo igual?», ANTES de cualquier cosa del giro (2026-11-29, P402 punto 4, dueño: «antes de que se ejecute cualquier
   acción vinculada al remolino, se tiene que responder si sí o no. Así que el paso no lo puede dar antes de responder»; lo elegido, en P405):
   1. Al tocar Ejecutar, antes de cobrar (barridoAvisoHab, desde js/11 y js/12): si no hay ningún rival a la vista que pueda alcanzar (al lado de
      donde está o, en el Remolino, al lado de alguna casilla a la que puede dar el paso), pregunta ahí. No → no usa nada (no cobra, no se mueve,
      no gira). Sí → sigue como siempre (cobra, aguante, paso, giro) y no se vuelve a preguntar. Si llegara por otro camino sin esa pregunta,
      la misma sale en dueloElegirObjetivoMapa (js/13, barridoPreguntaAntes), antes del aguante y del paso; con No se devuelve lo cobrado.
   2. Si había alguno al alcance y en el Remolino elige una casilla que lo deja sin nadie a la vista al lado (de la salida ni de la llegada),
      pregunta con la casilla ya elegida y antes de moverse (ondaConGiro, js/43, `antesDeMover`). No → no se mueve (y se devuelve lo cobrado).
   3. Si gira sin moverse y no tiene a nadie al lado, la pregunta de siempre, antes del giro (barridoElegirPrimero): todavía no se hizo nada.
   Vale igual para personajes, invocaciones y creeps (es el mismo camino). */
function barridoTokenPropio(yo){
  const e = [...tokens.entries()].find(([, t]) => t.fichaId === yo.ref && t.tipo === yo.tipo);
  return e ? {id: e[0], t: e[1]} : null;
}
function barridoAirePreguntar(nombre){
  return Confirmar.preguntar(NoVisto.BARRIDO_AIRE_PREGUNTA, {titulo: nombre, icono: '🌀', si: 'Sí', no: 'No'})
    .then(si => !!si, err => { console.error(`${nombre}: la pregunta`, err); return false; });
}
// Los rivales a la vista que alcanzaría el giro desde `centros` (las casillas donde puede quedar; en el Remolino, también la de salida).
function barridoVisiblesDesde(yo, centros){
  return NoVisto.barridoSeparar(barridoRivales(yo, centros), barridoEscondido).visibles;
}
// Los que ya contestaron que sí al tocar Ejecutar (token → cuándo): el giro no les vuelve a preguntar.
const barridoAireSi = new Map();
const BARRIDO_AIRE_SI_MS = 5 * 60 * 1000;
function barridoAireSiTomar(tokenId){
  const t0 = barridoAireSi.get(tokenId);
  barridoAireSi.delete(tokenId);
  return !!t0 && Date.now() - t0 <= BARRIDO_AIRE_SI_MS;
}
// ¿Pregunta al apretar? → true si no hay ningún rival a la vista al alcance (al lado, o al lado de una casilla del paso).
function barridoSinNadieAlAlcance(yo, t, conPaso){
  const pasos = conPaso && typeof ondaGiroPasos === 'function' ? ondaGiroPasos(t) : [];
  return NoVisto.barridoAireCuando({momento: 'inicio', visibles: barridoVisiblesDesde(yo, [{col: t.col, fila: t.fila}, ...pasos]).length}) === 'preguntar';
}
/* Al tocar Ejecutar, ANTES de cobrar (como el aviso del anillo, js/126): personajes y sus invocaciones (js/11) y creeps (js/12). `id` = el token
   de quien la usa; `h` = la habilidad (`duelo.barrido`; `duelo.giro` = el Remolino, con su paso). → true = sigue (con Sí, o si hay alguien al alcance). */
async function barridoAvisoHab(id, h){
  try{
    const d = h && h.duelo;
    if(!id || !d || !d.barrido) return true;
    const t = tokens.get(id);
    if(!t) return true;
    barridoAireSi.delete(id);
    if(!barridoSinNadieAlAlcance({ref: t.fichaId, tipo: t.tipo}, t, !!d.giro)) return true;
    const si = await barridoAirePreguntar(h.nombre || 'Barrido');
    if(si) barridoAireSi.set(id, Date.now());
    else toast(`🌀 ${nombreDe(t)}: no usó ${h.nombre || 'la habilidad'}`);
    return si;
  }catch(err){ console.error('🌀 Barrido: la pregunta antes de cobrar', err); return true; }
}
// → true si se hace cargo (preguntó: con Sí vuelve a dueloElegirObjetivoMapa con `aireRespuesta`, con No cancela). Si ya contestó que sí al tocar
// Ejecutar, sigue sin volver a preguntar. (Por si llega por otro camino que no preguntó antes de cobrar: acá todavía no se movió ni giró.)
function barridoPreguntaAntes(msg){
  const yo = msg.yo, ataque = msg.ataque, nombre = barridoNombre(ataque);
  if(!yo || !ataque || msg.aireRespuesta === true || msg.aireRespuesta === false) return false;
  const p = barridoTokenPropio(yo);
  if(!p) return false;   // (barridoIniciar avisa que no está el token)
  if(barridoAireSiTomar(p.id)){ dueloElegirObjetivoMapa({...msg, aireRespuesta: true}); return true; }
  if(!barridoSinNadieAlAlcance(yo, p.t, !!ataque.barridoPaso)) return false;
  cerrarBotonera();
  seleccion = null; hudCerrar(); pedirDibujo();
  barridoAirePreguntar(nombre).then(si => {
    if(!si){ barridoCancelado(msg); return; }
    dueloElegirObjetivoMapa({...msg, aireRespuesta: true});
  });
  return true;
}
function barridoIniciar(msg0){
  const msg = {...msg0}, yo = msg.yo, ataque = msg.ataque, nombre = barridoNombre(ataque);
  cerrarBotonera();
  seleccion = null; hudCerrar(); pedirDibujo();
  const mio = [...tokens.entries()].map(([id, t]) => ({...t, id})).find(t => t.fichaId === yo.ref && t.tipo === yo.tipo);
  if(!mio){ toast(`${nombre}: no encontré tu token en este mapa`); barridoCancelado(msg); return; }
  // 🌀 El Remolino: primero el paso (o girar sin moverse); después, igual que el Barrido. Si la casilla elegida lo deja sin nadie a la vista al
  // lado, la pregunta sale antes de moverse (arriba, punto 2).
  if(ataque.barridoPaso && typeof ondaConGiro === 'function'){
    const salida = {col: mio.col, fila: mio.fila};
    const antesDeMover = async c => {
      const q = NoVisto.barridoAireCuando({momento: 'casilla', visibles: barridoVisiblesDesde(yo, [c, salida]).length, respuesta: msg.aireRespuesta});
      if(q === 'mover') return true;
      if(q === 'preguntar' && await barridoAirePreguntar(nombre)){ msg.aireRespuesta = true; return true; }
      barridoCancelado(msg);
      return false;
    };
    ondaConGiro(tokens.get(mio.id) || mio, {nombre}, h => barridoElegirPrimero(msg, {...mio, col: h.col, fila: h.fila}, h.otro ? [h, h.otro] : [h], salida), antesDeMover);
    return;
  }
  barridoElegirPrimero(msg, mio, [{col: mio.col, fila: mio.fila}]);
}
/* 🥷 Un escondido al lado (2026-11-29, P391 y P394, dueño: «está bien que le peguen, e inclusive si le pegan se revela. Si esquiva no se revela»; y su
   duelo aparte, como en las áreas: «sí»). El escondido para esta pantalla (en Sigilo o invisible, sin estar delatado; mirado sin el 👁 del GM: P322; lo
   que maneja esta pantalla no cuenta) no brilla, no se cuenta, no se elige primero ni se nombra en la Mesa: recibe el golpe en un duelo APARTE
   (`grupo.oculto` + `grupo.atq`, comun/duelo.js), que lo ve solo quien lo maneja (y quien lo vea ahora) y que no frena la cascada. Lo de quien ataca
   lo tira su pantalla sola (comun/duelo.js atqOcultoRevisar). Si el golpe le entra (pegó o pasó la mitad), se revela: sale del Sigilo (o, invisible,
   queda delatado hasta que se mueva o pase la ronda, js/82); si esquiva o lo para, sigue escondido (barridoOcultoResuelto). Un escondido adentro de
   una nube no hace falta: pegado a un rival, la nube no lo tapa (tapadoPorNiebla, js/02). Si no hay nadie a la vista, pregunta si gira igual (abajo). */
const barridoEscondido = t => !!t && !areaManejoToken(t) && escondidoParaMi(t);
function barridoElegirPrimero(msg, mio, centros){
  const yo = msg.yo, nombre = barridoNombre(msg.ataque);
  const {visibles: rivales, escondidos} = NoVisto.barridoSeparar(barridoRivales(yo, centros), barridoEscondido);
  const aire = NoVisto.barridoAireCuando({momento: 'giro', visibles: rivales.length, respuesta: msg.aireRespuesta});
  if(aire === 'nada'){ barridoCancelado(msg); return; }
  if(aire === 'preguntar' || aire === 'girar'){ barridoContraElAire(msg, mio, centros, escondidos); return; }
  const ids = new Set(rivales.map(t => t.id));
  const pedir = () => {
    objetivosResaltados = new Set(ids); pedirDibujo();
    elegirDestino(h => {
      const t = rivales.find(x => x.col === h.col && x.fila === h.fila);
      if(!t){ toast(`🌀 ${nombre}: elegí a uno de los rivales que tenés al lado (brillan)`); pedir(); return; }
      objetivosResaltados = null; pedirDibujo();
      const centro = {col: mio.col, fila: mio.fila};
      // 🚩 (js/139) El cartel espera a que termine el giro (o se corte): 2026-11-28, dueño, opción A (P375).
      const avisados = typeof objetosEnAreaAvisar === 'function' ? objetosEnAreaAvisar(objetosAlLado(centros, mio.id).filter(x => dueloEsRival(yo, x) && (!x.oculto || soyGM)), {efecto: nombre, quienTokenId: mio.id, quienNombre: yo.nombre, espera: {seq: true}}) : Promise.resolve([]);
      barridoCorrer(msg, mio, barridoOrden(centro, t, rivales), escondidos).catch(err => console.error(`${nombre}: la cascada`, err)).then(() => avisados.then(objetosEnAreaSoltar));
    }, `<b>🌀 ${esc(nombre)}: elegí el primer rival</b> <span>brillan los que tenés al lado (${rivales.length}) · el giro sigue en el sentido de las agujas del reloj · Esc o clic derecho cancelan</span>`,
    true, () => { objetivosResaltados = null; pedirDibujo(); barridoCancelado(msg); });
  };
  pedir();
}
/* 🌀 Contra el aire (2026-11-29, P394, dueño: «sí, quiero que se pueda hacer contra el aire»; P402): sin ningún rival a la vista al lado, pregunta.
   No → como cancelar (se devuelve lo cobrado). Sí → gira igual: lo cobrado queda (no lo lleva ningún duelo: ni el del escondido, para que su
   cancelación no le pregunte nada a quien atacó), la línea de la Mesa sin nombrar a nadie, el giro para todas las pantallas y, si hay un escondido
   al lado, su duelo aparte como siempre (se revela si le entra). */
async function barridoContraElAire(msg, mio, centros, escondidos){
  const yo = msg.yo, nombre = barridoNombre(msg.ataque), quien = yo.nombre || nombreDe(mio);
  // Si ya contestó que sí (al apretar o antes del paso, P405), no se le vuelve a preguntar.
  const si = msg.aireRespuesta === true ? true : await barridoAirePreguntar(nombre);
  if(NoVisto.barridoAire({visibles: 0, respuesta: si}) !== 'girar'){ barridoCancelado(msg); return; }
  dueloAvisoObjetivoOcultar();
  try{ if(yo && yo.ref && typeof Duelo !== 'undefined' && Duelo.pagoHab) Duelo.pagoHab(yo.ref, null); }catch(e){}   // ya se usó: no queda para devolver
  mesaLinea(NoVisto.barridoAireLinea(quien, nombre), 'recordatorio');
  const avisados = typeof objetosEnAreaAvisar === 'function' ? objetosEnAreaAvisar(objetosAlLado(centros, mio.id).filter(x => dueloEsRival(yo, x) && (!x.oculto || soyGM)), {efecto: nombre, quienTokenId: mio.id, quienNombre: yo.nombre, espera: {seq: true}}) : Promise.resolve([]);
  try{
    if(typeof ondaFxPublicar === 'function' && typeof ondaFxVariante === 'function' && ondaFxVariante({nombre})){
      await ondaFxPublicar(mio.id, 1, `${quien}: ${nombre}`, {variante: ondaFxVariante({nombre})});
      await new Promise(r => setTimeout(r, ((window.FxOnda && FxOnda.DURACION) || 1700) + 300));
    }
  }catch(err){ console.error('No se pudo mostrar el giro:', err); }
  try{ if(escondidos && escondidos.length) await barridoOcultosLanzar(msg, escondidos); }
  catch(err){ console.error('Barrido: los escondidos', err); }
  avisados.then(objetosEnAreaSoltar);
}
// Los rivales que siguen al primero: sin los dados del Aguante (van solo al primero, dueño, 2026-11-08) ni lo cobrado por la habilidad.
function barridoSinAguante(ataque){
  const n = Math.round(num(ataque.aguanteDados));
  if(!(n > 0)) return ataque;
  const mods = {...(ataque.mods || {}), dados: Math.max(0, num(ataque.mods && ataque.mods.dados) - n)};
  return {...ataque, mods, aguanteDados: 0, ...(ataque.habDetalle ? {habDetalle: String(ataque.habDetalle).replace(/ 🛡 Modo aguante: [^.]*\./, '')} : {})};
}
// 🥷 Los golpes a los escondidos: cada uno su duelo aparte, de a uno (sin esperar a que se resuelvan), recién cuando ya se creó el primero de la
// cascada (así lo cobrado por la habilidad va con ese, como siempre). Sin los dados del Aguante (van solo al primero).
async function barridoOcultosLanzar(msg, escondidos){
  for(const t of escondidos || []){
    if(!tokens.get(t.id) || tokenFueraDeCombate(t.id)) continue;
    const grupo = {id: `barrido-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, indice: 1, total: 1, oculto: true, atq: true};
    await new Promise(res => {
      let listo = false;
      const fin = () => { if(!listo){ listo = true; res(); } };
      try{ dueloElegirObjetivoMapa({...msg, ataque: barridoSinAguante(msg.ataque), barridoObjetivo: t.id, barridoOculto: grupo, aguanteHecho: true, alDuelo: fin, alSaltear: fin, alCancelar: fin}); }
      catch(err){ console.error('Barrido: el golpe al escondido', err); fin(); }
      setTimeout(fin, 15000);
    });
  }
}
// 🥷 Terminó el duelo aparte de un escondido (comun/duelo.js → cfg.ocultoResuelto): si el golpe le entró, se revela. Lo hace la pantalla de quien
// lo maneja (su jugador; el GM, sus creeps) y, si a los 6 s sigue escondido (su jugador no está), la del GM.
function barridoOcultoResuelto(d){
  if(!d || !d.defensor || !NoVisto.golpeRevela(d.resultado)) return;
  const id = d.defensor.tokenId, t = tokens.get(id);
  if(!t) return;
  const yo = areaManejoToken(t);
  if(!yo && !soyGM) return;
  setTimeout(() => barridoRevelar(id, d).catch(err => console.error('Barrido: revelar al escondido', err)), yo ? 0 : 6000);
}
async function barridoRevelar(id, d){
  const t = tokens.get(id);
  if(!t) return;
  const nombre = (d.ataque && d.ataque.habNombre) || 'el giro';
  if(enSigilo(t)){
    if(sigiloRompiendo.has(id) || !puedoCambiarEstados(t)) return;
    const e = estadoDe(t);
    const idx = e ? e.estados.findIndex(s => String((s && s.nombre) || '').trim().toLowerCase() === 'sigilo') : -1;
    if(idx < 0) return;
    sigiloRompiendo.add(id);
    try{
      await hudEstadoCambiar(t, idx, 'quitar');
      sigiloAviso(`🕶 ${nombreDe(t)} recibió el golpe de ${nombre} y salió del sigilo`, `${d.atacante && d.atacante.nombre ? d.atacante.nombre + ': ' : ''}el golpe le entró (si lo esquivaba, seguía escondido)`);
    }catch(err){ console.error('Barrido: no se pudo sacar el sigilo', err); toast(`✋ A ${nombreDe(t)} le entró el golpe de ${nombre}: sacale el Sigilo a mano`); }
    finally{ setTimeout(() => sigiloRompiendo.delete(id), 3000); }
    return;
  }
  if(soyGM && typeof invisibleParaRivales === 'function' && invisibleParaRivales(t) && typeof delatar === 'function') await delatar(id);   // invisible: a la vista hasta que se mueva o pase la ronda
}
async function barridoCorrer(msg, mio, orden, escondidos){
  const yo = msg.yo, ataque = msg.ataque, nombre = barridoNombre(ataque), quien = yo.nombre || nombreDe(mio);
  mesaLinea(`🌀 ${quien}: ${nombre} — ${orden.map(t => nombreDe(t)).join(' → ')}`, 'recordatorio');
  // El giro, para todas las pantallas, arrancando en el primer rival (js/94); los duelos, cuando se terminó de ver.
  try{
    if(typeof ondaFxPublicar === 'function' && typeof ondaFxVariante === 'function' && ondaFxVariante({nombre})){
      await ondaFxPublicar(mio.id, 1, `${quien}: ${nombre}`, {variante: ondaFxVariante({nombre}), ang: barridoAngulo(mio, orden[0])});
      await new Promise(r => setTimeout(r, ((window.FxOnda && FxOnda.DURACION) || 1700) + 300));
    }
  }catch(err){ console.error('No se pudo mostrar el giro:', err); }
  for(let i = 0; i < orden.length; i++){
    const id = orden[i].id;
    if(!tokens.get(id) || (tokenFueraDeCombate(id))){
      mesaLinea(`🌀 ${nombre}: ${nombreDe(orden[i])} ya no está para recibir el golpe — sigue con el próximo`, 'recordatorio');
      continue;
    }
    const r = await barridoUnGolpe(msg, i === 0 ? ataque : barridoSinAguante(ataque), id, i === 0 && escondidos && escondidos.length ? () => barridoOcultosLanzar(msg, escondidos).catch(err => console.error('Barrido: los escondidos', err)) : null);
    if(r === 'cancelado'){
      const quedan = orden.length - i - 1;
      mesaLinea(`✖ Se canceló ${nombre}${quedan ? ` (no alcanza a ${quedan === 1 ? 'el rival que faltaba' : `los ${quedan} rivales que faltaban`})` : ''}`, 'recordatorio');
      return;
    }
    if(i < orden.length - 1) await new Promise(res => setTimeout(res, BARRIDO_PAUSA_MS));
  }
}
// Un golpe del giro: el duelo de un ataque común contra ese rival; termina cuando el duelo se resuelve o se cancela ('resuelto' / 'cancelado' /
// 'salteado': no se llegó a abrir).
function barridoUnGolpe(msg, ataque, tokenId, alCreado){
  return new Promise(resolve => {
    let listo = false, baja = null;
    const fin = r => { if(listo) return; listo = true; try{ if(baja) baja(); }catch(e){} resolve(r); };
    const alDuelo = id => {
      if(alCreado){ const f = alCreado; alCreado = null; setTimeout(f, 300); }   // 🥷 los escondidos, después del primero (aunque ese se saltee)
      if(!id){ fin('salteado'); return; }
      baja = fbDb.collection(fbRutaCampana('duelos')).doc(id).onSnapshot(doc => {
        if(!doc.exists){ fin('cancelado'); return; }
        const x = doc.data(), e = x.estado;
        if(e === 'resuelto') fin('resuelto');
        else if(e === 'cancelado') fin(x.resultado === 'a-mano' ? 'resuelto' : 'cancelado');   // ✋ «Terminar a mano»: ese golpe lo resuelve la mesa y el giro sigue
      }, err => { console.error('Barrido: no se pudo seguir el duelo', err); fin('salteado'); });
    };
    const saltear = () => { if(alCreado){ const f = alCreado; alCreado = null; setTimeout(f, 300); } fin('salteado'); };
    dueloElegirObjetivoMapa({...msg, ataque, barridoObjetivo: tokenId, aguanteHecho: true, alDuelo, alSaltear: saltear, alCancelar: saltear});
    setTimeout(() => fin('salteado'), BARRIDO_TOPE_MS);
  });
}
