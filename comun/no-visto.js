/* comun/no-visto.js — 🙈 «Lo que hace alguien que no se ve, no lo nombra» (2026-11-20, dueño: «no puede suceder que la rata haga algo y
   se revele»; «si la rata está bajo la niebla… no tiene que decir "la rata usó Polvareda"; si está a la vista, ahí sí»).
   El criterio único para TODO texto que le llega a una pantalla (la Mesa, la Crónica, un Aviso): se mira a quién NOMBRA el texto.
   - No nombra a ningún escondido → se ve tal cual.
   - Nombra a un escondido y además a alguien que sí se ve (un personaje, un creep a la vista) → se ve, con «Alguien» en lugar del
     nombre del escondido (lo que le pasa a un personaje no se esconde: solo no se dice quién fue).
   - Solo nombra escondidos → no aparece; si alguno ya es conocido (lo vieron alguna vez), queda «🎭 Alguien está realizando una acción
     incierta», sin el nombre ni el detalle. Lo del Mantenimiento de un escondido no aparece nunca.
   Acá van solo las cuentas con textos (sin mapa ni Firebase, con sus pruebas en comun/pruebas.html). Quién está escondido para cada
   pantalla lo decide el mapa (vtt-hexgrid/js/29-accion-incierta.js), que es el único que sabe qué ve cada uno. */
const NoVisto = (() => {
  const ALGUIEN = 'Alguien';
  const INCIERTA = '🎭 Alguien está realizando una acción incierta';
  const esLetra = c => !!c && /[\p{L}\p{N}]/u.test(c);
  // Dónde aparece el nombre como palabra entera (sin importar mayúsculas): «Rata» no está en «Pirata».
  function buscar(texto, nombre, desde){
    const T = texto.toLowerCase(), N = nombre.toLowerCase();
    if(!N || T.length !== texto.length) return -1;
    let i = desde || 0;
    while((i = T.indexOf(N, i)) >= 0){
      if(!esLetra(texto[i - 1]) && !esLetra(texto[i + N.length])) return i;
      i++;
    }
    return -1;
  }
  // Todas las apariciones, los nombres más largos primero: «Rata 2 (copia)» no cuenta además como «Rata 2».
  function hallar(texto, nombres){
    let t = String(texto || '');
    const out = [];
    [...new Set((nombres || []).map(n => String(n || '').trim()).filter(Boolean))].sort((a, b) => b.length - a.length).forEach(n => {
      let i = 0;
      while((i = buscar(t, n, i)) >= 0){
        out.push({i, n});
        t = t.slice(0, i) + '\u0000'.repeat(n.length) + t.slice(i + n.length);
        i += n.length;
      }
    });
    return out;
  }
  const nombrados = (texto, nombres) => [...new Set(hallar(texto, nombres).map(x => x.n))];
  // El texto con «Alguien» en lugar de los nombres de `esconder` (`todos`: todos los nombres que hay, para no cortar uno más largo).
  function anonimo(texto, todos, esconder, por){
    let t = String(texto || '');
    const fuera = new Set(esconder || []);
    hallar(t, [...(todos || []), ...fuera]).filter(x => fuera.has(x.n)).sort((a, b) => b.i - a.i)
      .forEach(x => { t = t.slice(0, x.i) + (por || ALGUIEN) + t.slice(x.i + x.n.length); });
    return t;
  }
  /* ¿Qué se hace con un texto? ctx = {escondidos: [{nombre, conocido}], visibles: [nombre], mantenimiento?}
     → {modo: 'ver' | 'anon' | 'incierta' | 'nada', esconder: [nombres], todos: [nombres]} */
  function decidir(texto, ctx){
    const escondidos = (ctx && ctx.escondidos) || [], visibles = (ctx && ctx.visibles) || [];
    const todos = [...escondidos.map(e => e.nombre), ...visibles];
    const n = nombrados(texto, todos);
    const esc = escondidos.filter(e => n.includes(e.nombre));
    if(!esc.length) return {modo: 'ver', esconder: [], todos};
    const esconder = esc.map(e => e.nombre);
    if(n.some(x => !esconder.includes(x))) return {modo: 'anon', esconder, todos};
    if(ctx && ctx.mantenimiento) return {modo: 'nada', esconder, todos};
    return {modo: esc.some(e => e.conocido) ? 'incierta' : 'nada', esconder, todos};
  }
  // Un objeto con sus textos anonimizados (campos de texto, o listas de textos); no toca el original.
  function anonimoEn(obj, campos, dec){
    const x = {...obj};
    campos.forEach(k => {
      if(typeof x[k] === 'string') x[k] = anonimo(x[k], dec.todos, dec.esconder);
      else if(Array.isArray(x[k])) x[k] = x[k].map(v => typeof v === 'string' ? anonimo(v, dec.todos, dec.esconder) : v);
    });
    return x;
  }
  /* 👑 «Es el turno de X» (2026-11-30, P425): un creep que esa pantalla ya conoce se nombra en esa frase aunque no se lo vea ahora (lo ve en su tabla
     de turnos). `permitirTurno(ctx, texto)` pasa de escondido a visible, para ese texto, a los conocidos que el texto nombra justo después de «Es el
     turno de » (el nombre entero: «Liviano · Sangrador» lleva « · »). A uno que no conoce no se le permite (para él, «Es el turno del GM»). */
  const TURNO_DE = 'es el turno de ';
  function permitirTurno(ctx, texto){
    const T = String(texto || '').toLowerCase();
    if(!ctx || !T.includes(TURNO_DE)) return ctx;
    const pasan = (ctx.escondidos || []).filter(e => {
      if(!e.conocido) return false;
      const q = TURNO_DE + String(e.nombre || '').toLowerCase();
      let k = T.indexOf(q);
      while(k >= 0){ if(!esLetra(String(texto)[k + q.length])) return true; k = T.indexOf(q, k + 1); }
      return false;
    });
    if(!pasan.length) return ctx;
    return {...ctx, escondidos: ctx.escondidos.filter(e => !pasan.includes(e)), visibles: [...(ctx.visibles || []), ...pasan.map(e => e.nombre)]};
  }
  /* 🙈 Quién ve a quién (2026-11-23, dueño, sobre el inicio de turno de una rata escondida y envenenada: «a los rivales no les debería salir
     nada, a sus aliados sí»). UNA regla para todo lo que le pasa a alguien escondido (su inicio y su fin de turno, sus líneas de la Mesa, un
     duelo o un área oculta): lo ve su bando (un personaje o una invocación → los jugadores; un creep → el GM, que ve sus creeps siempre), el GM
     con 👁 Revelar lo oculto y quien lo esté viendo ahora (`loVe`: lo decide el mapa, que sabe qué ve cada pantalla). Al resto, nada.
     o = {tipo: 'pj' | 'creep', soyGM, ojo, loVe} → true / false */
  function loVeElEscondido(o){
    if(!o) return true;
    if((o.tipo === 'creep') === !!o.soyGM) return true;
    if(o.soyGM && o.ojo) return true;
    return !!o.loVe;
  }
  /* ¿Está escondido para el bando rival? o = {tipo, oculto (el GM lo ocultó), filaOculta (su fila del orden, 🙈), sigilo, tapado (adentro de una
     nube o una niebla), invisible (un personaje), aLaVista (un creep: ¿lo ve algún jugador? undefined = no se sabe)} → true / false */
  function escondido(o){
    if(!o) return false;
    if(o.oculto || o.filaOculta || o.sigilo || o.tapado) return true;
    return o.tipo === 'creep' ? o.aLaVista === false : !!o.invisible;
  }
  /* El cambio de turno, en tarjetas de la Crónica según quién ve a quién. sig = {tokenId, escondido} (al que le empieza el turno);
     grupos = [{tokenId, escondido, lineas}] en orden (lo que terminó el anterior, los salteados, lo de sig).
     → {sig: las líneas de su tarjeta (si sig está escondido, va marcada: la ven solo los que lo ven), rivales: lo que les llega aparte a los que no
        ven a sig (sin lo suyo; null si sig se ve), otras: [{tokenId, lineas}] (otro escondido: su propia tarjeta, marcada con él)} */
  function tarjetasTurno(sig, grupos){
    const gs = (grupos || []).filter(g => g && Array.isArray(g.lineas) && g.lineas.length);
    const deSig = g => !!sig && g.tokenId === sig.tokenId;
    const sigEsc = !!(sig && sig.escondido);
    const lin = l => l.flatMap(g => g.lineas);
    const otras = new Map();
    gs.filter(g => g.escondido && !deSig(g)).forEach(g => otras.set(g.tokenId, [...(otras.get(g.tokenId) || []), ...g.lineas]));
    return {
      sig: lin(gs.filter(g => !g.escondido || deSig(g))),
      rivales: sigEsc ? lin(gs.filter(g => !g.escondido)) : null,
      otras: [...otras].map(([tokenId, lineas]) => ({tokenId, lineas})),
    };
  }
  /* 👁 El ojo del GM es solo para mirar (P322, 2026-11-28, dueño: «tenés razón»): lo que decide algo del juego (a quién alcanza un área y si va
     aparte, a quién se puede elegir de objetivo, quién tapa la línea de tiro o el paso, quién mira la casilla de una trampa…) se decide como con el
     ojo apagado, con el estado real (escondido o no). `conValor(leer, poner, valor, f)` corre `f` (sincrónica) con la bandera en `valor` y la
     vuelve a dejar como estaba, aunque `f` falle; `sinOjo(leer, poner, f)` = con el ojo apagado. El mapa la usa con su `ojoRevelando` (js/03). */
  function conValor(leer, poner, valor, f){
    const antes = leer();
    if(antes === valor) return f();
    poner(valor);
    try{ return f(); } finally { poner(antes); }
  }
  const sinOjo = (leer, poner, f) => conValor(leer, poner, false, f);
  /* ¿Se lo puede elegir de objetivo directo (con un clic)? Lo propio y lo que maneja esta pantalla, siempre; lo demás, si no está escondido para
     ella (en sigilo, invisible o adentro de una nube, sin estar delatado), mirado sin el ojo. o = {propio, maneja, escondido} → true / false. */
  function elegible(o){
    if(!o) return false;
    return !!(o.propio || o.maneja || !o.escondido);
  }
  /* 🥷 El Barrido / Remolino contra un escondido (2026-11-29, P391 y P394, dueño: «está bien que le peguen, e inclusive si le pegan se revela. Si
     esquiva no se revela»; y que su duelo vaya aparte, «sí»). `barridoSeparar(rivales, esEscondido)` → {visibles, escondidos}: los que esta
     pantalla ve van en la cascada de siempre (brillan, se cuentan, se nombran); los escondidos, cada uno con su duelo aparte. `golpeRevela(resultado)`:
     el golpe le entró (pegó entero o a medias) → se revela; esquivó o lo paró → sigue escondido. */
  function barridoSeparar(rivales, esEscondido){
    const visibles = [], escondidos = [];
    (rivales || []).forEach(t => (esEscondido && esEscondido(t) ? escondidos : visibles).push(t));
    return {visibles, escondidos};
  }
  /* 🥷 ¿Está escondido para un rival? (2026-11-29, dueño: «un personaje escondido que se aleja de un rival no debe ofrecer ataque de
     oportunidad»; P395). Lo mismo que no deja elegirlo de objetivo, mirado desde el bando de ESE rival (el mapa arma los datos):
     o = {sigilo, invisible, tapado (adentro de una nube y sin nadie del bando del rival pegado: a 1 casilla se lo ve), delatado (atacó desde ahí),
     revelado (Ve lo oculto de alguien de ese bando, o una luz que revela, sobre su casilla)} → true / false.
     Delatado gana sobre todo (P396 la A, 2026-11-29: atacar desde una nube te delata, como en la niebla de guerra): le saca la nube, el Sigilo y la
     invisibilidad hasta que se mueva o pase la ronda; lo revelado solo le saca el Sigilo (como al dibujarlo). */
  function escondidoParaRival(o){
    if(!o) return false;
    if(o.delatado) return false;
    if(o.tapado) return true;
    return !!(o.invisible || (o.sigilo && !o.revelado));
  }
  /* 👂👀 El aviso de la espalda (2026-11-30, dueño: «a alguien en sigilo no se lo escucha llegar»; P427 1, P429): un rival que entra a la cuña ciega
     de alguien, a 2 casillas o menos (vtt-hexgrid/js/49), da uno de dos avisos, o ninguno:
     · 'pasos' («👂 Se oyen pasos…»): se acercó caminando y a la vista (cambió de casilla, ya se lo veía, sin pasos silenciosos);
     · 'aparecio' («👀 Alguien apareció a tus espaldas»): quedó a la vista ahí sin haberse acercado a la vista (salió del Sigilo, se delató, lo
       descubrieron, el GM lo mostró, salió de bajo tierra o de una nube) o recién llega al mapa;
     · '' : nada (quien camina en Sigilo no está a la vista, así que ni entra; quien ya se veía y no se movió —se corrió una pared—, o tiene pasos
       silenciosos, tampoco).
     o = {nuevoEnMapa, estabaALaVista (en la vuelta anterior, para el bando de quien lo recibe), seMovio, pasosSilenciosos} → 'pasos' | 'aparecio' | '' */
  /* 🥷 Paso ligero (2026-12-09, dueño: «que aparezca un cartel… y en la crónica… y el cartelito flotante que sale del token que aparece, que diga paso
     ligero y un emoji de un ninja»): un rival con Paso ligero que recién queda pegado a tu espalda (se movió hasta ahí, a la vista, en tu cuña ciega)
     no te dio tiempo a darte vuelta: se avisa una vez (`yaAvisado`) hasta que deje de estar pegado a tu espalda. o = {pasosSilenciosos, dist, enCuna,
     seMovio, aLaVista, yaAvisado} → true si hay que avisar. */
  function pasoLigeroLlega(o){
    return !!(o && o.pasosSilenciosos && o.dist === 1 && o.enCuna && o.seMovio && o.aLaVista && !o.yaAvisado);
  }
  /* …y después del primer ataque ya se puede dar vuelta (dueño, 2026-12-09: «si alguien se acerca por la espalda con paso ligero, no te permite
     darte vuelta. Después del primer ataque, ya te podés dar vuelta»). ¿Hay un duelo terminado de `rid` contra `id` que no estaba cuando llegó
     (`antes`: los ids de duelo que ya había)? */
  function pasoLigeroAtaco(duelos, id, rid, antes){
    return (duelos || []).some(d => d && d.estado === 'resuelto' && d.atacante && d.defensor && d.atacante.tokenId === rid && d.defensor.tokenId === id
      && !(antes && antes.has(d.id)));
  }
  const pasoLigeroTxt = (quien, aQuien) => `${quien} llegó a la espalda de ${aQuien} sin hacer ruido (Paso ligero): no le dio tiempo a darse vuelta.`;
  function espaldaAviso(o){
    if(!o) return '';
    if(o.nuevoEnMapa || !o.estabaALaVista) return 'aparecio';
    return o.seMovio && !o.pasosSilenciosos ? 'pasos' : '';
  }
  /* ☁ El estado «En la nube» (2026-11-29, dueño: «mientras estés parado en la nube te aparece el estado alterado, pero cuando caminás afuera se borra
     solo»; P398). Se arma según dónde está parado (no se guarda, como las auras): solo en las nubes que ocultan (la niebla de una varita, la Bomba de
     humo), no en las de daño. Lo ven su bando y el GM, nunca el rival. o = {enNube, suBando (esta pantalla es de su bando o del GM), marcado,
     delatado (atacó desde ahí), rivalPegado} → {nombre, polaridad, detalle} | null */
  const NUBE_NOMBRE = 'En la nube';
  function estadoNube(o){
    if(!o || !o.enNube || !o.suBando) return null;
    const pie = ' Se va al salir de la nube.';
    if(o.marcado) return {nombre: NUBE_NOMBRE, polaridad: '', detalle: 'Estás Marcado: la nube no te oculta.' + pie};
    if(o.delatado) return {nombre: NUBE_NOMBRE, polaridad: '', detalle: 'Atacaste desde la nube: los rivales te ven hasta que te muevas o pase la ronda.' + pie};
    // (la primera frase es la que sale en el globo del iconito: corta, ≤ 110 letras; el resto, en ◎ Estados alterados)
    return {nombre: NUBE_NOMBRE, polaridad: 'buff', detalle: 'Los rivales no te ven (solo los pegados a vos); si atacás, te ven hasta que te muevas o pase la ronda.'
      + ' Mientras no te vean, no te pueden elegir de objetivo.' + (o.rivalPegado ? ' Ahora tenés un rival pegado: ese te ve.' : '') + pie};
  }
  /* 🌀 El Barrido / Remolino «contra el aire» (2026-11-29, P394, dueño: «sí, quiero que se pueda hacer contra el aire… que aparezca una
     notificación: "No tenés ningún rival visible adyacente. ¿Querés ejecutarlo igual?" Sí / No»; detalles en P402). Con nadie a la vista al lado se
     pregunta; con No no pasa nada (se devuelve lo cobrado); con Sí gira igual: cobra, se anuncia sin nombrar a nadie y el escondido que esté al lado
     recibe su duelo aparte. `barridoAire({visibles, respuesta})` (visibles = cuántos rivales se ven al lado; respuesta = true / false / undefined si
     todavía no se preguntó) → 'cascada' (hay a quién elegir: como siempre) | 'preguntar' | 'girar' | 'nada'. */
  const BARRIDO_AIRE_PREGUNTA = 'No tenés ningún rival visible adyacente. ¿Querés ejecutarlo igual?';
  function barridoAire(o){
    o = o || {};
    if(Number(o.visibles) > 0) return 'cascada';
    if(o.respuesta === true) return 'girar';
    if(o.respuesta === false) return 'nada';
    return 'preguntar';
  }
  /* 🌀 La pregunta, ANTES de cualquier cosa del giro (2026-11-29, P402 punto 4, dueño: «antes de que se ejecute cualquier acción vinculada al
     remolino, se tiene que responder si sí o no. Así que el paso no lo puede dar antes de responder»; lo elegido, en P405). Tres momentos:
     'inicio' (apenas se aprieta, antes del cartel del aguante y del paso: visibles = los rivales a la vista que podría alcanzar, al lado de donde
     está o, en el Remolino, de alguna casilla a la que puede dar el paso) → 'preguntar' | 'seguir';
     'casilla' (el Remolino, ya elegida la casilla y antes de moverse: visibles = los que quedarían al lado de la salida o de la llegada) →
     'preguntar' | 'mover';
     'giro' (antes de elegir al primero: visibles = los que tiene al lado) → lo de barridoAire ('cascada' | 'girar' | 'nada' | 'preguntar').
     `respuesta` = lo que ya contestó (true / false), o undefined si todavía no se le preguntó: nunca se pregunta dos veces. */
  function barridoAireCuando(o){
    o = o || {};
    const hay = Number(o.visibles) > 0, ya = o.respuesta === true || o.respuesta === false;
    if(o.momento === 'inicio') return hay || ya ? 'seguir' : 'preguntar';
    if(o.momento === 'casilla') return hay || o.respuesta === true ? 'mover' : (o.respuesta === false ? 'nada' : 'preguntar');
    return barridoAire({visibles: o.visibles, respuesta: o.respuesta});
  }
  // La línea de la Mesa del giro contra el aire: la misma de siempre, sin nombrar a nadie (ni al escondido, si lo hay).
  function barridoAireLinea(quien, nombre){
    return `🌀 ${String(quien || '').trim() || 'Alguien'}: ${String(nombre || '').trim() || 'Barrido'} — gira sin ningún rival a la vista`;
  }
  const golpeRevela = resultado => resultado === 'pego' || resultado === 'mitad';
  /* 🥷 El cartel del duelo aparte de un escondido, solo en la pantalla de quien lo maneja (dueño, 2026-11-29: «que se le comunique al usuario:
     tirá para esquivar, este duelo lo ves solo vos, <rival> no sabe…»). o = {rival, escondido, creep (el escondido es un creep: lo maneja el GM),
     tirar: '' | 'esquivar' | 'resistir' | 'defenderte', etq (con qué resiste), revela (el golpe lo revela si entra: el Barrido)} → texto. */
  function cartelDueloOculto(o){
    o = o || {};
    const rival = String(o.rival || '').trim() || 'El rival', esc = String(o.escondido || '').trim() || 'tu personaje';
    const base = o.creep ? `🥷 Este duelo lo ves solo vos (el GM): ${rival} no sabe dónde está ${esc}.` : `🥷 Este duelo lo ves solo vos: ${rival} no sabe dónde estás.`;
    const etq = String(o.etq || '').trim();
    const pedir = o.tirar === 'resistir' ? ` Tirá ${etq ? etq : 'tu resistencia'} para resistir.` : o.tirar === 'esquivar' ? ` Tirá ${etq && !/^evasi/i.test(etq) ? etq : 'tu Evasión'} para esquivar.`
      : o.tirar === 'defenderte' ? ' Elegí cómo defenderte (Evasión o Parry) y tirá.' : '';
    const sigue = o.revela ? (o.creep ? ' Si el golpe le entra, se revela; si lo esquiva o lo para, sigue escondido.' : ' Si el golpe te entra, te revelás; si lo esquivás o lo parás, seguís escondido.') : '';
    return base + pedir + sigue;
  }
  /* ⏱ La cuenta del duelo aparte (2026-11-30, P421 ✅): q = Duelo.ocultoQueda → {ms, por, topeMs}; aTirar = le toca tirar su resistencia.
     cuentaOcultoTxt: el renglón del cartel; cuentaOcultoChip: lo corto que se suma al botón del duelo minimizado. segTxt(ms): «25 s», «2 min 10 s». */
  function segTxt(ms){
    const s = Math.max(0, Math.ceil(Number(ms) / 1000) || 0);
    if(s < 60) return `${s} s`;
    const m = Math.floor(s / 60), r = s % 60;
    return r ? `${m} min ${r} s` : `${m} min`;
  }
  function cuentaOcultoTxt(o){
    o = o || {};
    if(o.por === 'ocupado') return `⏸ Esperando: terminá el otro duelo. Después tenés 40 s (si no, en ${segTxt(o.topeMs)} se tira solo por vos igual).`;
    if(!(Number(o.ms) > 0)) return o.aTirar ? '⏱ Se está tirando solo por vos…' : '⏱ Se está siguiendo solo por vos…';
    return o.aTirar ? `⏱ Si no tirás, en ${segTxt(o.ms)} se tira solo por vos.` : `⏱ Si no seguís, en ${segTxt(o.ms)} se sigue solo por vos.`;
  }
  function cuentaOcultoChip(o){
    o = o || {};
    if(o.por === 'ocupado') return ' · ⏸ esperando: terminá el otro duelo';
    return Number(o.ms) > 0 ? ` · ⏱ ${segTxt(o.ms)}` : ' · ⏱ ya';
  }
  /* ☁ ¿La nube que tapa corta la vista de una casilla? (P412, 2026-11-29: el cono del Sigilo se corta como con una pared). `linea` = las claves de las
     casillas de la línea, de quien mira (la primera) a la mirada (la última); `nube` = un Set con las casillas de las nubes. Lo pegado (distancia 1) se ve
     siempre (adentro se ve a 1, y un rival pegado te ve); más lejos, si alguna casilla después de la de quien mira (la mirada incluida) es nube, no se ve.
     Quien está adentro de una nube ve solo lo pegado. */
  function nubeCortaVista(linea, nube){
    if(!Array.isArray(linea) || linea.length <= 2 || !nube || !nube.size) return false;
    return linea.slice(1).some(k => nube.has(k));
  }
  /* 😈 Lo que le pasa a quien atacó por pegarle a alguien oculto, al final del turno y con una mini explicación (2026-11-29, dueño: «si aparece ese
     mensaje así sin nadie, va a ser confuso… que aparezca una mini explicación: había alguien oculto, te hizo esta tirada a escondidas, sacaste uno
     y el diablito te hace daño. Pero que lo diga de última, al final del turno»; P420).
     · finTurnoMarca(ini, enCurso): la marca que viaja con el aviso. Con el orden de turnos andando, el `paso` del turno en curso; sin orden, `sinOrden`.
     · finTurnoListo(marca, ahora, o): ¿ya se puede mostrar? ahora = {enCurso, paso}; o = {libre (sin duelo ni aviso abierto a la vista), esperaMs
       (desde que llegó a esta pantalla)}. Con orden: cuando cambió el turno (o el combate dejó de estar en curso) y la pantalla está libre. Sin orden:
       cuando la pantalla está libre y pasaron 3 s. Tope: a los 30 minutos sale igual; y si la pantalla no se libera, a los 90 s del fin del turno. */
  const FIN_SIN_ORDEN_MS = 3000, FIN_TOPE_MS = 30 * 60000, FIN_LIBRE_TOPE_MS = 90000;
  function finTurnoMarca(ini, enCurso){
    return enCurso && ini && Number.isFinite(Number(ini.paso)) ? {paso: Math.round(Number(ini.paso))} : {sinOrden: true};
  }
  function finTurnoListo(marca, ahora, o){
    const m = marca || {}, a = ahora || {}, x = o || {};
    const espera = Math.max(0, Number(x.esperaMs) || 0);
    if(espera >= FIN_TOPE_MS) return true;
    if(m.sinOrden || !Number.isFinite(Number(m.paso))) return !!x.libre && espera >= FIN_SIN_ORDEN_MS;
    const termino = !a.enCurso || Math.round(Number(a.paso)) !== Math.round(Number(m.paso));
    if(!termino) return false;
    const desdeFin = Math.max(0, Number(x.desdeFinMs) || 0);
    return !!x.libre || desdeFin >= FIN_LIBRE_TOPE_MS;
  }
  /* El texto (segunda persona para quien maneja a quien atacó; con `creep`, en tercera, porque lo lee el GM). Nunca dice quién ni dónde.
     que: 'diablito' {n} · 'espejito' {n} · 'salvaje' {n, orbe} · 'relicario' {txt} · 'cruz' {hab, notas}. */
  function ocultoExplica(que, o){
    const x = o || {}, c = !!x.creep, q = String(x.quien || '').trim() || 'quien atacó';
    const n = Math.max(0, Math.round(Number(x.n) || 0));
    const pre = c ? `Había alguien oculto y el ataque de ${q} lo alcanzó: esa tirada se hizo a escondidas.` : 'Había alguien oculto y tu ataque lo alcanzó: esa tirada se hizo a escondidas.';
    const te = c ? 'le' : 'te', tu = c ? 'su' : 'tu';
    const resto = {
      diablito: `En el daño salió un 1: el diablito de la Botella se ${te} ríe y ${te} hace ${n} de daño de fuego.`,
      espejito: `Llevaba un Espejito: ${te} devolvió ${n} de daño.`,
      salvaje: `${c ? 'Su' : 'Tu'} ${String(x.orbe || 'Orbe salvaje')} salió con 1: ${te} entró también el mismo daño, ${n}.`,
      relicario: `${c ? 'Lo dejó' : 'Lo dejaste'} en 0 con daño especial y ${tu} Relicario late: ${String(x.txt || '').trim() || 'se cura'}.`,
      cruz: `Resistió ${String(x.hab || 'la habilidad').trim()} con una Cruz de plata y ${te} rebota: ${String(x.notas || '').trim() || 'sus estados'} (1 turno).`,
    }[que];
    return resto ? `${pre} ${resto}` : pre;
  }
  /* 🦶 Un token que se mueve fuera de su turno (cola, 2026-11-30, dueño: «si un jugador mueve su token fuera de su turno, también debe aparecer un
     mensaje en la mesa. No importa que se "revele" que hay un jugador escondido, porque el GM siempre sabe que hay un jugador escondido; no debe saber
     dónde… a diferencia de los jugadores, que quizás no tienen por qué saber cuántos creeps hay hasta que se revelan»).
     o = {nombre, libre (con 🦶 Mover libre), escondido (Sigilo, invisible, nube, oculto o su fila del orden escondida), creep, ficha (la del escondido)}
     → las líneas de la Mesa [{origen, desde, ficha?}] (vacío = ninguna):
       · a la vista: la de siempre, «⏱ X actúa fuera de su turno: se mueve» (el Mover libre de uno a la vista no se anuncia, como siempre);
       · un personaje (o invocación) escondido: dos caras de la misma línea (mesaOcultaVer, vtt-hexgrid/js/29): `oculta-pj` = la de siempre, para los
         que lo ven (sus aliados, el GM con 👁; con Mover libre, ninguna, como a la vista); `sinoculta-pj` = para los que no (el GM con el ojo apagado), con el nombre y «(escondido)», sin casilla;
       · un creep escondido: nada (los jugadores no se enteran ni de que está). */
  function fueraDeTurnoMover(o){
    const x = o || {}, n = String(x.nombre || '').trim() || 'Alguien';
    const comun = `⏱ ${n} actúa fuera de su turno: ${x.libre ? 'se mueve (con 🦶 Mover libre)' : 'se mueve'}`;
    if(!x.escondido) return x.libre ? [] : [{origen: comun, desde: 'recordatorio'}];
    if(x.creep || !x.ficha) return [];
    const ficha = String(x.ficha).slice(0, 80);
    return [...(x.libre ? [] : [{origen: comun, desde: 'oculta-pj:recordatorio', ficha}]),
      {origen: `🦶 ${n} se movió fuera de su turno${x.libre ? ', con 🦶 Mover libre' : ''} (escondido)`, desde: 'sinoculta-pj:recordatorio', ficha}];
  }
  /* 👑 El GM siempre sabe quiénes son los jugadores (cola, aprobada el 2026-11-30; dueño: «el GM nunca deja de ver los nombres de los jugadores en la
     tabla, porque el GM sí sabe lo que está pasando. Esconderlos de la tabla de turnos es solamente creeps para jugadores»). EL criterio, uno solo:
     de un personaje (o una invocación de jugador) escondido, el GM ve siempre QUIÉN es —su fila del orden de turnos, su nombre en todos los avisos de
     turno, su vida, sus estados y lo que le pasa al empezar o terminar su turno—; lo que no ve sin 👁 es DÓNDE está (token, casilla, rastro, «?»,
     brillo) ni a quién le pegó mientras no se delate (eso sigue con `loVeElEscondido`). Los jugadores son todos de su bando: lo del turno de un
     personaje escondido lo ven todos. Un creep escondido, como siempre (los jugadores no lo ven ni lo conocen hasta verlo).
     · identidadALaVista({tipo, soyGM}) → ¿esta pantalla sabe quién es, aunque no sepa dónde está? (el GM, todos; un jugador, los personajes).
     · marcaTurno(esc) → la marca de escondido para lo del turno (tarjetas de la Crónica, Mesa, «▶ Empieza tu turno», Provocado): la de un creep;
       la de un personaje, null (lo ven todos).
     · nombreEnOrden({tipo, oculto, conocido}) → ¿se lo nombra en lo del orden de turnos que ven todos? Un token o una fila que ocultó el GM, no; un
       creep, si los jugadores ya lo conocen; un personaje, siempre. */
  const identidadALaVista = o => !!o && (!!o.soyGM || o.tipo !== 'creep');
  const marcaTurno = esc => esc && esc.tipo === 'creep' ? esc : null;
  const nombreEnOrden = o => !!o && !o.oculto && (o.tipo === 'creep' ? !!o.conocido : true);
  // 📣 ¿Esta línea de la Mesa es de `nombre` (la escribe o lo nombra)? Para guardar los anuncios de un creep escondido hasta delatarlo (P264).
  const esDe =(nombre, quien, texto) => !!nombre && (String(quien || '').trim() === String(nombre).trim() || nombrados(String(texto || ''), [nombre]).length > 0);
  return {pasoLigeroLlega, pasoLigeroAtaco, pasoLigeroTxt, identidadALaVista, marcaTurno, nombreEnOrden, permitirTurno, ALGUIEN, INCIERTA, hallar, nubeCortaVista, esDe, finTurnoMarca, finTurnoListo, ocultoExplica, FIN_SIN_ORDEN_MS, FIN_TOPE_MS, FIN_LIBRE_TOPE_MS, nombrados, anonimo, decidir, anonimoEn, loVeElEscondido, escondido, tarjetasTurno, conValor, sinOjo, elegible, barridoSeparar, barridoAire, barridoAireCuando, BARRIDO_AIRE_PREGUNTA, barridoAireLinea, golpeRevela, cartelDueloOculto, segTxt, cuentaOcultoTxt, cuentaOcultoChip, escondidoParaRival, espaldaAviso, estadoNube, NUBE_NOMBRE, fueraDeTurnoMover};
})();
if(typeof window !== 'undefined') window.NoVisto = NoVisto;
