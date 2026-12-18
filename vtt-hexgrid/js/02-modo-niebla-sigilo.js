// js/02-modo-niebla-sigilo.js — tramo 2 de 14 del script de mapa.html (paso 5, nivel A: mismo código, en el mismo orden): modo narrativo/combate, niebla, sigilo, rango, polilla, detección, oportunidad, menú de trampas.
/* ---------- Modo del mapa: narrativo / combate ----------
   campanas/<partida>/mapa/modo = {modo}. Lo cambia el GM y lo ven todos.
   Narrativo (verde): la estela se ve pero moverse no gasta No2.
   Combate (rojo): cada casillero gasta No2; solo se pide confirmar si el
   movimiento se pasa de los No2 que quedan. */
let modoMapa = 'narrativo';
/* ⏱ Narrativo con rondas (2026-12-17, dueño, P478: «un punto medio entre el modo combate y el modo narrativo… que se cuenten los nitros, y cuando
   llegás al final te dice que te estás pasando… y un conteo de ronda», para la antorcha, los estados por turno, el Veneno, las regeneraciones).
   Para todo lo demás del juego sigue siendo narrativo (`modoMapa` = 'narrativo': sin oportunidad, sin orden de turnos…); lo que cambia: moverse
   gasta No2 (`cuentaNo2Mover`) y el GM pasa la ronda (⟳). El documento del modo lleva `rondas: true` y `rondaDesde` (el número del Mantenimiento al
   entrar): la ronda que se muestra es la cuenta de Mantenimientos desde ahí. En «Narrativo libre» el tiempo no corre: no está «⟳ Pasar de ronda». */
let modoRondas = false, modoRondaDesde = 0;
function cuentaNo2Mover(){ return modoMapa === 'combate' || modoRondas; }
function modoRondaActual(){ return Math.max(1, num(mantenimientoNumero) - num(modoRondaDesde) + 1); }
function modoActualId(){ return modoMapa === 'combate' ? 'combate' : modoRondas ? 'rondas' : 'libre'; }

function renderModo(){
  bnModoCambio();   // ⚗ Botonera nueva: los Talentos cambian de lugar
  const b = $('#modo-switch'), actual = modoActualId();
  b.dataset.modo = actual;
  b.querySelectorAll('[data-modo-ir]').forEach(x => {
    const es = x.dataset.modoIr === actual;
    x.classList.toggle('activo', es); x.setAttribute('aria-checked', es ? 'true' : 'false');
    x.disabled = !soyGM;
  });
  $('#modo-ronda').textContent = actual === 'rondas' && mantenimientoNumero !== null ? String(modoRondaActual()) : '';
  b.title = soyGM ? 'Modo del mapa: tocá el que quieras' : 'Modo del mapa (lo cambia el GM)';
  renderLinkHerramienta();
  if(typeof mantBotonActualizar === 'function') mantBotonActualizar();
}

// Acceso directo en otra pestaña: el GM a gm-tools, el jugador a su ficha
// (abre la última que usó en esta partida, o la lista de personajes).
function renderLinkHerramienta(){
  const a = $('#link-herramienta');
  if(!fbMiembro || !FB_CAMPANA){ a.hidden = true; return; }
  const partida = '?partida=' + encodeURIComponent(FB_CAMPANA);
  a.href = soyGM ? '../gm-toolset/gm-tools.html' + partida : '../ficha-personaje/ficha.html' + partida;
  a.textContent = soyGM ? '⚔ GM Tools' : '📜 Mi ficha';
  a.title = soyGM ? 'Abrir GM Tools en una pestaña nueva' : 'Abrir tu ficha en una pestaña nueva';
  a.hidden = false;
}

/* ---------- Niebla de guerra ----------
   Doc `mapa/niebla` (o `mapas/{id}/estado/niebla`): {activa, descubiertas:
   [celdas empaquetadas]}. Doble niebla: NEGRA (nunca vista: no se ve ni el
   mapa ni los tokens) y GRIS semitransparente (ya descubierta, pero fuera del
   campo de visión de ahora: se ve el mapa, no los tokens). Todos los
   personajes jugadores ven lo mismo (la unión de sus campos de visión) y lo
   descubierto es del grupo y queda guardado. El GM lo ve todo, con la opción
   de "Como jugador". Campo de visión por defecto: radio de 6 hexágonos menos
   una cuña ciega de 120° hacia atrás (ver docs/preguntas-abiertas.md, P47). */
const NB_OFF = 100000, NB_K = 200001;
const VISION_RADIO = 6;        // radio de visión normal (luz «Normal» de la escena)
const LUZ_MIN = 1, LUZ_MAX = 20;
let luzEscena = VISION_RADIO;   // radio de visión base de ESTE mapa (lo fija el GM en 👁 → 💡 Luz de la escena): a más luz, más se ve
const LUZ_PRESETS = [[1, "Ceguera casi total"], [2, "Oscuridad"], [3, "Penumbra"], [4, "Noche de luna"], [5, "Anochecer"], [6, "Normal"], [8, "Día claro"], [10, "Pleno día"], [12, "Cielo despejado"]];
const VISION_CUNA_CIEGA = 60;   // grados a cada lado de "atrás" que no se ven (120° en total)
let nieblaActiva = false;
let nieblaDescubierta = new Set();   // claves empaquetadas (col, fila)
let nieblaLiberada = new Set();   // 🌫 destapadas del todo por el GM (`liberadas`, 2026-12-16): siempre a la vista, sin la gris, hasta que las vuelva a tapar
let nieblaLiberar = true;   // el pincel de Destapar saca también la gris (la casilla de su ventanita)
let nieblaEnteros = new Set();      // 👁 Se ve entero (2026-11-03): casillas de Sólidos que se ven completos (se pintan sin niebla; los tokens de adentro siguen sin verse)
let nieblaVista = new Set();         // lo que ven ahora los personajes jugadores
/* 👂 El oído (2026-10-15, regla del dueño): «si alguien se acerca por la espalda, el personaje lo escucha». Un rival a OIDO_RADIO casilleros o
   menos de un personaje se ve aunque esté en su punto ciego (o fuera de su visión por la luz), salvo que esté en sigilo (eso lo maneja el sigilo)
   o tenga pasos silenciosos (`pasosSilenciosos`: un «sigilo suave» que dan las habilidades). Las paredes y los Sólidos tapan. Solo deja ver al
   token: no descubre la niebla del terreno. */
const OIDO_RADIO = 3;
let nieblaOida = new Set();          // las casillas que oyen ahora los personajes jugadores
let nieblaOida1 = new Set();         // las de al lado (a quien camina con pasos silenciosos se lo oye recién pegado)
let nieblaFirma = '';                // para recalcular solo cuando algo se movió
let nieblaFantasmas = new Map();     // tokenId -> {col, fila}: última posición vista
let nieblaComoJugador = false;       // solo GM, por navegador
let visionCreepsActiva = false;      // solo GM, por navegador: ver lo que ven los creeps (niebla semitransparente + lo que tapan los sólidos)
let nieblaPendientes = new Set(), nieblaTimer = null;
let nieblaSeq = 0;                    // lotes de celdas que ESTA pantalla descubrió (para Ctrl+Z)
const nieblaLog = [];
let cortarNiebla = null;
try{ nieblaComoJugador = localStorage.getItem('niebla-como-jugador') === '1'; }catch(e){}
// (2026-12-18, dueño) «Visión de los creeps» salió del menú del 👁: la niebla del GM ya muestra lo que ven sus creeps (js/05). Queda apagada.
try{ localStorage.removeItem('vision-creeps'); }catch(e){}
let nieblaPropiaGM = false;          // 🌫 solo GM, por navegador: jugar con la niebla gris de sus creeps (js/178)
try{ nieblaPropiaGM = localStorage.getItem('niebla-propia-gm') === '1'; }catch(e){}
let nieblaPropiaVerPj = false;      // 👥 con la niebla propia: ver igual a los personajes de los jugadores (js/178, dueño 2026-12-18)
try{ nieblaPropiaVerPj = localStorage.getItem('niebla-propia-ver-pj') === '1'; }catch(e){}

const nbPack = (col, fila) => (col + NB_OFF) * NB_K + (fila + NB_OFF);
const nbUnpack = k => ({col: Math.floor(k / NB_K) - NB_OFF, fila: (k % NB_K) - NB_OFF});
// La niebla tapa para los jugadores, y para el GM solo si eligió "Como jugador".
function nieblaAplica(){ return nieblaActiva && (!soyGM || nieblaComoJugador); }
// Sigilo (paso 1, todo visual): un token con el estado alterado "Sigilo"
// se ve semitransparente; un creep en sigilo no lo ven los jugadores. (Más
// adelante: el GM tampoco verá a los personajes en sigilo salvo con su 👁, y
// el cono y la alerta — ver docs/plan-sistema-nuevo.md, "Sigilo".)
function enSigilo(t){
  const e = estadoDe(t);
  if(!e) return false;
  const nom = s => String((s && s.nombre) || '').trim().toLowerCase();
  // Marcado (2026-10-05): no puede estar en sigilo (la marca se lo saca; esto cubre el ratito hasta que se guarda).
  return e.estados.some(s => nom(s) === 'sigilo') && !e.estados.some(s => s && s.activo !== false && (s.marcado || nom(s) === 'marcado'));
}
// 👣 Pasos silenciosos (2026-10-15, dueño): la pasiva (un personaje la publica en su resumen; un creep, en su tarjeta pública; el GM la ve en la
// ficha privada) o un estado con `pasosSilenciosos` (o que se llama así). Se lo oye recién pegado y atacar por la espalda le suma +1 PdG más (js/13).
function pasosSilenciosos(t){
  if(!t) return false;
  const e = estadoDe(t);
  if(e && e.estados.some(s => s && s.activo !== false && (s.pasosSilenciosos || ['pasos silenciosos', 'paso ligero'].includes(String(s.nombre || '').trim().toLowerCase())))) return true;   // (se llama Paso ligero desde el 2026-10-21)
  const v = vinculo(t);
  if(t.tipo === 'creep'){
    if(v && v.pasosSilenciosos) return true;
    const sc = soyGM && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null;
    return !!(sc && typeof CreepCalculo !== 'undefined' && num(CreepCalculo.modTotal(sc, 'pasossilenciosos')) > 0);
  }
  return !!(v && v.resumen && num(v.resumen.pasosSilenciosos) > 0);
}
// ¿Lo oyen los personajes? (está a OIDO_RADIO o menos de alguno, sin una pared en el medio; con pasos silenciosos, recién pegado).
const oidoPorJugadores = t => !!t && (pasosSilenciosos(t) ? nieblaOida1 : nieblaOida).has(nbPack(t.col, t.fila));
// Marcado (2026-10-05, Varita del rastreador y de la luz): brilla y se lo ve también a través de la niebla.
function marcado(t){
  const e = estadoDe(t);
  return !!(e && e.estados.some(s => s && s.activo !== false && (s.marcado || String(s.nombre || '').trim().toLowerCase() === 'marcado')));
}
/* 🌫 Niebla de una varita (2026-10-05): las casillas cubiertas (claves nbPack), recalculadas solo si cambian. Un rival adentro no se ve (salvo
   Marcado, o con un token de tu bando a 1 casilla: adentro se ve a 1); no se ve a través (con la niebla de guerra) ni se lo elige como objetivo. */
let nieblaVaritaCache = {firma: '', set: new Set()};
function nieblaSet(){
  let f = '';
  elementos.forEach((el, id) => { if(el.niebla) f += `${id}:${el.origen.col},${el.origen.fila},${el.celdas.length};`; });
  if(f !== nieblaVaritaCache.firma){
    const s = new Set();
    elementos.forEach(el => { if(el.niebla) celdasDeElemento(el).forEach(c => s.add(nbPack(c.col, c.fila))); });
    nieblaVaritaCache = {firma: f, set: s};
  }
  return nieblaVaritaCache.set;
}
function tapadoPorNiebla(t){
  if(!t || !nieblaSet().has(nbPack(t.col, t.fila)) || marcado(t)) return false;
  // ☁🔦 Atacó desde adentro (P396 la A, 2026-11-29, dueño: «con la nube debería pasar lo mismo» que en la niebla de guerra): la marca de delatado
  // (js/82) gana sobre la nube: se lo ve en esa casilla hasta que se mueva o pase la ronda. La misma regla que NoVisto.escondidoParaRival.
  if(typeof delatadoToken === 'function' && delatadoToken(t)) return false;
  if(soyGM ? (t.tipo !== 'pj' || ojoRevelando) : t.tipo !== 'creep') return false;   // solo tapa a los rivales (el GM, como con el sigilo: con el 👁 ve)
  const mio = soyGM ? 'creep' : 'pj';
  for(const x of tokens.values()) if(x !== t && x.tipo === mio && !x.oculto && distanciaHex(x, t) <= 1) return false;
  return true;
}
/* ---------- Sigilo: cono de detección y zona de alerta ----------
   Cono (16 hexágonos azules): un rombo de 4 × 4 que arranca en el hexágono
   de justo delante del token. Alerta (naranja y rojo): el anillo alrededor del
   cono más los vecinos del token, salvo el de atrás. Los elementos Sólidos
   tapan la vista: lo que queda detrás de uno no cuenta. Los tienen los
   personajes, los creeps y las invocaciones por igual. */
const CONO_LADO = 4;
let solidosCache = {firma: '', set: new Set()};
function solidosFirma(){
  let f = '';
  elementos.forEach((el, id) => { if(el.solido) f += `${id}:${el.origen.col},${el.origen.fila},${el.rotacion},${el.celdas.length}${el.verEntero ? 'v' : ''};`; });
  return f + '|' + (typeof paredesFirma === 'function' ? paredesFirma() : '');   // las paredes de línea (js/34) también cambian lo que se ve
}
// Casillas ocupadas por elementos Sólidos (claves nbPack), recalculadas solo si cambian.
function solidosSet(){
  const f = solidosFirma();
  if(f !== solidosCache.firma){
    const s = new Set();
    elementos.forEach(el => { if(el.solido) celdasDeElemento(el).forEach(c => s.add(nbPack(c.col, c.fila))); });
    solidosCache = {firma: f, set: s};
  }
  return solidosCache.set;
}
// ¿Se ve `hasta` desde `desde`? No si hay un sólido en el medio (el propio
// sólido de destino sí: se ve la pared, no lo que hay detrás).
// Las paredes de línea fina (js/34) también tapan; `sinParedes` las ignora (la visión de los creeps «sin sólidos»).
function lineaLibre(desde, hasta, solidos, sinParedes){
  if(!sinParedes && typeof paredCorta === 'function' && paredCorta(desde, hasta, {vista: true})) return false;   // (👁 las que dejan ver, no tapan)
  if(!solidos.size) return true;
  const l = lineaHex(desde, hasta);
  for(let i = 0; i < l.length - 1; i++) if(solidos.has(nbPack(l[i].col, l[i].fila))) return false;
  return true;
}
// 👁 Percepción aumentada (dueño, 2026-11-09: «con percepción aumentada, aún el casillero de la espalda le otorga la chance de tirar para detectar»):
// quien la tiene no tiene punto ciego para el sigilo: su casilla de atrás también es zona de alerta. Personajes (resumen), creeps (tarjeta pública;
// el GM, la privada) e invocaciones (el resumen de su dueño).
function sinPuntoCiego(t){
  if(!t || !t.fichaId) return false;
  try{
    if(t.tipo === 'creep'){
      const v = vinculo(t); if(v && v.percepcionAumentada) return true;
      const sc = soyGM && typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null;
      return !!(sc && (sc.pasivas || []).some(p => p && (p.percepcionAumentada || p.poolId === 'percepcion-aumentada')));
    }
    if(typeof resumenDeInv === 'function'){ const ri = resumenDeInv(t); if(ri) return !!ri.percepcionAumentada; }
    const v = vinculo(t), r = v && v.resumen;
    return !!(r && r.percepcionAumentada);
  }catch(e){ return false; }
}
// {cono:[{col,fila}], alerta:[{col,fila}]} de un token, según hacia dónde mira.
// ☁ La nube que tapa corta el cono y la alerta como una pared (P412, dueño, 2026-11-29: «correcto»): lo que queda detrás o adentro de una nube no
// cuenta, salvo lo pegado (adentro se ve a 1; NoVisto.nubeCortaVista). `o.area` (el cono de un ataque o una habilidad: Sonic Boom, el cono que se
// dibuja) no se corta: un área le llega igual a quien está adentro (regla 7 de docs/nubes-que-tapan.md).
function zonasSigilo(t, o){
  const k = ((Math.round(num(t.rotacion || 0) / 60) % 6) + 6) % 6;
  const fi = (k + 1) % 6;   // lado del frente (0° = abajo = lado 1)
  const F = VECINO_LADO[fi], A = VECINO_LADO[(fi + 1) % 6], B = VECINO_LADO[(fi + 5) % 6], atras = VECINO_LADO[(fi + 3) % 6];
  const c0 = hexACubo({col: t.col, fila: t.fila});
  const solidos = solidosSet();
  const origen = {col: t.col, fila: t.fila};
  const pos = (q, r) => ({col: cuboACol(q, r), fila: cuboAFila(q, r)});
  const cono = new Map();
  for(let a = 0; a < CONO_LADO; a++){
    for(let b = 0; b < CONO_LADO; b++){
      const c = pos(c0.q + F[0] + a * A[0] + b * B[0], c0.r + F[1] + a * A[1] + b * B[1]);
      cono.set(nbPack(c.col, c.fila), c);
    }
  }
  const propia = nbPack(t.col, t.fila);
  const alerta = new Map();
  const sumarVecinos = (q, r, sinAtras) => {
    VECINO_LADO.forEach(([dq, dr]) => {
      if(sinAtras && dq === atras[0] && dr === atras[1]) return;
      const c = pos(q + dq, r + dr), key = nbPack(c.col, c.fila);
      if(key !== propia && !cono.has(key)) alerta.set(key, c);
    });
  };
  cono.forEach(c => { const cu = hexACubo(c); sumarVecinos(cu.q, cu.r, false); });
  sumarVecinos(c0.q, c0.r, !sinPuntoCiego(t));   // la de atrás no, salvo con Percepción aumentada
  const nube = o && o.area ? null : nieblaSet();
  const nubeLibre = c => !nube || !nube.size || !NoVisto.nubeCortaVista(lineaHex(origen, c).map(x => nbPack(x.col, x.fila)), nube);
  const libre = c => !solidos.has(nbPack(c.col, c.fila)) && lineaLibre(origen, c, solidos) && nubeLibre(c);
  return {cono: [...cono.values()].filter(libre), alerta: [...alerta.values()].filter(libre)};
}
// Quien está en sigilo ve las zonas de los rivales que ve: un jugador, las de los
// creeps; el GM con un creep en sigilo, las de los personajes.
// 👓 Lentes (grupo flotante del mapa): un menú que prende el modo lentes y deja elegir qué conos y
// zonas se ven — todos, solo aliados, rivales o NPC, o solo los de los tokens que se marquen.
// Apagado, el mapa funciona exactamente igual que siempre.
/* ---------- 📏 Visualizador de rango ----------
   Muestra, alrededor del token, el área de su Rango (Destreza; también el de lo especial: el Rango de casteo del Especial se fue el
   2026-10-07) — el número que publica la ficha en resumen.rng. Modo local, no se sincroniza con nadie más; se apaga tocando el botón de vuelta, con Esc o cambiando
   de token seleccionado. */
let rangoActivo = false;
function miTokenPrincipal(){
  if(!fbUsuario) return null;
  for(const t of tokens.values()){
    if(t.tipo === 'pj' && t.duenoUid === fbUsuario.uid && t.fichaId && !t.fichaId.includes(SEP_INVOCACION)) return t;
  }
  return null;
}

/* ---------- 🦋 Polilla mística (2026-09-27) ----------
   Mismo botón flotante que ya existe en ficha-personaje/ficha.html, portado acá para que
   también se pueda usar sin tener que abrir la Botonera: mientras el estado «Polilla
   revoloteando» esté activo en TU personaje, un botón fijo abajo a la izquierda (mismo lugar y
   estilo que en la ficha) deja sumarle +2 a tu última tirada de la Mesa — mesaMiUltima, la sigue
   comun/mesa.js — y se anuncia; el estado se saca con hudEstadoCambiar, la misma transacción que
   usa el HUD para sacarle cualquier estado a tu propia ficha. */
function polillaIndice(){
  const t = miTokenPrincipal();
  if(!t) return -1;
  const f = fichasPub.get(t.fichaId);
  const estados = (f && f.resumen && f.resumen.estados) || [];
  return estados.findIndex(e => e && e.activo !== false && /^Polilla revoloteando/i.test(String(e.nombre || '')));
}
function renderPolillaBoton(){
  const idx = polillaIndice();
  let b = document.getElementById('polilla-flotante');
  if(idx < 0){ if(b){ b.remove(); if(typeof Flotantes !== 'undefined') Flotantes.apilar(); } return; }
  if(!b){
    b = document.createElement('button');
    b.type = 'button';
    b.id = 'polilla-flotante';
    b.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:999999;background:#3a1f4a;color:#e9d6ff;border:2px solid #b98cff;border-radius:16px;padding:10px 16px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.6),0 0 14px rgba(180,120,255,.5);animation:polilla-latido 2.6s ease-in-out infinite alternate;text-align:left;transform-origin:left bottom';
    b.innerHTML = '<div>🦋 Polilla mística</div><small style="display:block;font-weight:500;font-size:11px;opacity:.9" id="polilla-flotante-sub"></small>';
    b.onclick = usarPolillaMapa;
    document.body.appendChild(b);
    if(!document.getElementById('polilla-css')){
      const s = document.createElement('style');
      s.id = 'polilla-css';
      s.textContent = '@keyframes polilla-latido{0%{transform:scale(1);box-shadow:0 8px 26px rgba(0,0,0,.6),0 0 10px rgba(180,120,255,.4)}100%{transform:scale(1.025);box-shadow:0 8px 26px rgba(0,0,0,.6),0 0 18px rgba(190,130,255,.65)}}';
      document.head.appendChild(s);
    }
  }
  $('#polilla-flotante-sub').textContent = mesaMiUltima ? `+2 a tu última tirada: ${mesaMiUltima.origen} (${fmt(num(mesaMiUltima.total))})` : 'todavía no hiciste ninguna tirada';
  if(typeof Flotantes !== 'undefined') Flotantes.apilar();
}
async function usarPolillaMapa(){
  const idx = polillaIndice();
  const t = miTokenPrincipal();
  if(idx < 0 || !t) return;
  // En un duelo (dueño, 2026-10-08): el +2 va a tu última tirada del duelo y el duelo se vuelve a resolver — puede dar vuelta el resultado.
  let dueloPolilla = null, otro = null;
  try{
    const miId = ([...tokens.entries()].find(([, x]) => x === t) || [])[0];
    const q = await fbDb.collection(fbRutaCampana('duelos')).orderBy('creado', 'desc').limit(6).get();
    const doc = q.docs.find(x => { const d = x.data(); return miId && ((d.atacante && d.atacante.tokenId === miId) || (d.defensor && d.defensor.tokenId === miId)); });
    const d = doc && doc.data();
    if(d && d.creado && d.creado.toMillis && Date.now() - d.creado.toMillis() < 10 * 60 * 1000 && d.estado !== 'cancelado'){
      const lado = d.atacante.tokenId === miId ? 'atacante' : 'defensor';
      otro = lado === 'atacante' ? d.defensor : d.atacante;
      dueloPolilla = await Duelo.sumarATirada(doc.id, lado, 2, '🦋');
    }
  }catch(err){ console.error('No se pudo ver el duelo de la Polilla:', err); }
  if(dueloPolilla){ await polillaDespues(t, idx, dueloPolilla, otro); return; }
  await polillaSinDuelo(t, idx, otro);
}
// 🦋 Lo que pasa después de sumarle el +2 a una tirada de un duelo (el botón de arriba o la fila del duelo, 2026-11-27 A2): se gasta la Polilla,
// la línea de la Mesa y el aviso a los dos.
async function polillaDespues(t, idx, p, otro){
  const uidOtro = otro ? (otro.tipo === 'creep' ? ((fbPartida && fbPartida.gmUid) || otro.uid) : otro.uid) : '';
  {
    try{ await hudEstadoCambiar(t, idx, 'quitar'); }catch(err){ console.error('No se pudo sacar el estado de la Polilla mística:', err); }
    const texto = `${nombreDe(t)} usó la Polilla mística en su ${p.etq}: ${fmt(p.antes)} → ${fmt(p.ahora)}${p.contra !== null ? ` contra ${fmt(p.contra)}` : ''}. ${p.empate ? ` Quedó empatado: quien usa la Polilla pierde los empates, así que gana ${otro.nombre || 'el otro'}.` : ` El duelo contra ${otro.nombre || 'el otro'} se volvió a resolver con el número nuevo.`}`;
    try{ await fbDb.collection(fbRutaCampana('tiradas')).add({uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: nombreDe(t), origen: `🦋 ${nombreDe(t)} usó la Polilla mística`,
      formula: `+2 a su ${p.etq} del duelo: ${fmt(p.antes)} → ${fmt(p.ahora)}`, rolls: [], mod: 0, total: 0, desde: 'recordatorio', cuando: firebase.firestore.FieldValue.serverTimestamp()}); }
    catch(err){ console.error('No se pudo avisar el uso de la Polilla mística:', err); }
    momentoAbrir({tipo: 'polilla', icono: '🦋', titulo: `${nombreDe(t)} usó la Polilla mística`, resultado: texto, estado: 'listo',
      datos: {paraUids: [fbUsuario.uid, uidOtro].filter(Boolean), aviso: true, boton: 'Entendido', pasos: [{titulo: '🦋 Polilla mística', texto}]}});
    mesaMiUltima = null;
    renderPolillaBoton();
  }
}
async function polillaSinDuelo(t, idx, otro){
  const uidOtro = otro ? (otro.tipo === 'creep' ? ((fbPartida && fbPartida.gmUid) || otro.uid) : otro.uid) : '';
  if(!mesaMiUltima){ toast('Todavía no hiciste ninguna tirada para sumarle el +2'); return; }
  const origen = mesaMiUltima.origen, nuevoTotal = num(mesaMiUltima.total) + 2;
  try{ await hudEstadoCambiar(t, idx, 'quitar'); }   // la polilla se gasta
  catch(err){ console.error('No se pudo sacar el estado de la Polilla mística:', err); return; }
  try{
    await fbDb.collection(fbRutaCampana('tiradas')).add({
      uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: nombreDe(t),
      origen: `🦋 ${nombreDe(t)} usó la Polilla mística`, formula: `+2 a su última tirada — ${origen}: ahora ${fmt(nuevoTotal)}`,
      rolls: [], mod: 0, total: 0, desde: 'recordatorio',
      cuando: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }catch(err){ console.error('No se pudo avisar el uso de la Polilla mística:', err); }
  // El anuncio (dueño, 2026-10-08): al centro para quien la usó (y para el otro, si había un duelo que ya no se puede reabrir); el resto, Crónica.
  const texto = `${nombreDe(t)} usó la Polilla mística en «${origen}»: +2, el resultado final es ${fmt(nuevoTotal)}.${otro ? ` ✋ El duelo contra ${otro.nombre || 'el otro'} ya siguió (daño, crítico o efectos): si cambia algo, a mano.` : ''}`;
  momentoAbrir({tipo: 'polilla', icono: '🦋', titulo: `${nombreDe(t)} usó la Polilla mística`, resultado: texto, estado: 'listo',
    datos: {paraUids: [fbUsuario.uid, uidOtro].filter(Boolean), aviso: true, boton: 'Entendido', pasos: [{titulo: '🦋 Polilla mística', texto}]}});
  mesaMiUltima = null;   // hace falta una tirada nueva para la próxima
  renderPolillaBoton();
}
function renderBotonesRango(){
  const b1 = $('#btn-rango');
  if(b1) b1.classList.toggle('activo', rangoActivo);
}
// El Rango (Destreza) de un token: el de un personaje sale de su ficha (resumen.rng); el de un creep, solo para el GM, de su Destreza
// más lo que la sube y lo que suma al Rango. null = no se sabe (invocación, todavía sin leer…).
// Calculadora de crítico (comun/critico.js): los tokens con sus datos de crítico, para elegir quién ataca y quién defiende y que se complete solo.
// Personajes: lo que publica su ficha (resumen.crit, critpot, armaTipo, rescrit, def); creeps (solo el GM): su parte privada.
function criticoFuentes(){
  const lista = [];
  tokens.forEach((t, id) => {
    if(!t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) return;
    if(t.oculto && !soyGM) return;
    if(t.tipo === 'creep'){
      if(!soyGM) return;
      const sc = creepPrivadoDe(t.fichaId);
      if(!sc) return;
      lista.push({id, nombre: nombreDe(t) + ' (creep)', tipo: Combatiente.armaEnMano(sc).tipoDado || 0, frecuente: creepModTotalMapa(sc, 'crit'), potente: creepModTotalMapa(sc, 'critpot'),
        resistencias: [0, 1, 2, 3, 4].map(i => CreepCalculo.critEfectivo(sc, i)), defensa: creepDefensaMapa(sc)});
      return;
    }
    const f = fichasPub.get(t.fichaId), r = f && f.resumen;
    if(!r) return;
    lista.push({id, nombre: nombreDe(t), tipo: num(r.armaTipo) || 0, frecuente: r.crit === undefined ? undefined : num(r.crit), potente: r.critpot === undefined ? undefined : num(r.critpot),
      resistencias: Array.isArray(r.rescrit) ? r.rescrit.map(num) : undefined, defensa: r.def === undefined ? undefined : num(r.def)});
  });
  return lista;
}
function rangoDeToken(t){
  if(!t || !t.fichaId) return null;
  if(t.tipo === 'creep'){
    const sc = creepPrivadoDe(t.fichaId);
    if(!sc) return null;
    return {rng: num(sc.des) + creepModTotalMapa(sc, 'des') + creepModTotalMapa(sc, 'rng')};
  }
  if(t.fichaId.includes(SEP_INVOCACION)) return null;
  const f = fichasPub.get(t.fichaId);
  return f && f.resumen ? {rng: num(f.resumen.rng)} : null;
}
// R (o el botón 📏): muestra el rango del TOKEN SELECCIONADO (2026-09-24, cambio pedido por el dueño: antes
// buscaba "tu" personaje y al GM no le mostraba nada). Sin token seleccionado avisa "Seleccioná un token". Prendido, sigue a
// la selección: si elegís otro token, muestra el de ese.
function alternarRango(){
  if(!rangoActivo){
    const t = seleccion ? tokens.get(seleccion) : null;
    if(!t){ toast('Seleccioná un token para ver su rango'); return; }
    const r = rangoDeToken(t);
    if(!r || !(r.rng > 0)){ toast(`${nombreDe(t)} no tiene rango para mostrar`); return; }
  }
  rangoActivo = !rangoActivo;
  renderBotonesRango();
  pedirDibujo();
}
$('#btn-rango').onclick = () => alternarRango();
$('#btn-ppt').onclick = () => PPT.retar();   // ✊ piedra, papel o tijera (comun/ppt.js, 2026-10-08)
// 🪙 Apagado (gris y tachado) si el personaje no tiene una Moneda Re-Roll (2026-10-09, dueño). Lo dice el resumen público de su ficha
// (`resumen.moneda`); una ficha que todavía no lo publicó (sin el dato) queda encendida, como antes.
function rerollTieneMoneda(){
  const f = fichasPub.get(fichaPrincipalId());
  return !f || !f.resumen || f.resumen.moneda !== false || num(f.resumen.wildcards) > 0;   // 🃏 una wildcard también sirve (2026-10-15)
}
function renderRerollBoton(){
  // 🪙 Con una moneda, además, el botón del rincón (como la Polilla, 2026-10-09, dueño): un recordatorio de que se puede repetir una tirada.
  const fp = fichaPrincipalId(), fr = fp && fichasPub.get(fp);
  if(typeof Flotantes !== 'undefined') Flotantes.moneda({mostrar: !soyGM && !!(fr && fr.resumen && fr.resumen.moneda === true), alClic: () => $('#btn-reroll').onclick()});
  const nw = !soyGM && fr && fr.resumen ? Math.max(0, Math.round(num(fr.resumen.wildcards))) : 0;   // 🃏 la carta (2026-10-15)
  // 🃏 Siempre a la vista para un jugador con personaje (dueño, 2026-11-27): encendida con wildcards, apagada sin; al tocarla, wildcardMenu.
  if(typeof Flotantes !== 'undefined' && Flotantes.wildcard) Flotantes.wildcard({mostrar: !soyGM && !!(fr && fr.resumen), n: nw, apagado: nw === 0, alClic: () => wildcardMenu(fp, nw)});
  const b = $('#btn-reroll');
  if(!b || b.hidden) return;
  const tiene = rerollTieneMoneda();
  b.classList.toggle('sin-moneda', !tiene);
  b.title = tiene ? 'Repetir una tirada: con una Moneda Re-Roll equipada (cinturón o mochila) o una 🃏 wildcard, sin costo de No2'
    : 'Repetir una tirada: no tenés Moneda Re-Roll (cinturón o mochila) ni wildcards';
}
setInterval(renderRerollBoton, 1500);
/* 🃏 Las wildcards desde su botón (dueño, 2026-12-02: «cuando está activo, el jugador lo puede usar solo para usarla. Cuando está desactivo, para
   reactivarla, pero siempre mediante el master… le tiene que llegar al master la solicitud, el master dice sí o no… el master tiene que poder
   gestionar la cantidad de wildcards. No hay un límite, el master define cuál es… Probablemente como un mensaje desde la palomita, con una
   notificación»). Encendida: usar una (lo de siempre). Apagada: pedírsela al GM: le llega un 🕊️ mensaje y, en su mapa, un cartel «Sí / No»
   (momento `wc-pedido`). El GM suma o resta desde el ⋯ del token (🃏, js/10). Se guarda en la ficha (`meta.wildcards`) y queda en la Mesa.
   La recarga del descanso sigue igual (js/41: normal, 1; reparador, hasta 2). */
async function wildcardsCambiar(fichaId, delta, por){
  let quedan = null;
  try{ await editarPersonajeMapa(fichaId, S => { S.meta = S.meta || {}; quedan = Math.max(0, Math.round(num(S.meta.wildcards)) + delta); S.meta.wildcards = quedan; return true; }); }
  catch(err){ console.error('Wildcards: no se pudo guardar', err); toast('No se pudo cambiar la wildcard'); return null; }
  const nom = (fichasPub.get(fichaId) || {}).nombre || 'Alguien';
  try{ mesaLinea(`🃏 ${por ? `${por} le ${delta > 0 ? 'sumó' : 'sacó'} ${Math.abs(delta) === 1 ? 'una wildcard' : `${Math.abs(delta)} wildcards`} a ${nom}` : `${nom} ${delta > 0 ? 'recuperó' : 'perdió'} una wildcard`} (${quedan === 1 ? 'tiene' : 'tiene'} ${quedan})`, 'recordatorio'); }catch(e){}
  renderRerollBoton();
  return quedan;
}
const gmUidPartida = () => { for(const [uid, m] of (typeof miembros !== 'undefined' ? miembros : new Map())) if(m && m.gm) return uid; return (typeof fbPartida !== 'undefined' && fbPartida && fbPartida.gmUid) || ''; };
function wildcardMenu(fichaId, n){
  if(!fichaId) return;
  if(n > 0){ $('#btn-reroll').onclick(); return; }   // encendida: solo para usarla
  AvisoCombate.preguntar('No tenés wildcards. ¿Le pedís al GM que te reactive una?', {icono: '🃏', titulo: 'Wildcard', si: '🃏 Pedírsela al GM', no: 'Cancelar'})
    .then(si => { if(si) wildcardPedir(fichaId); });
}
const wcPedidos = new Set();   // los pedidos que esta pantalla ya mostró o contestó
async function wildcardPedir(fichaId){
  const nom = (fichasPub.get(fichaId) || {}).nombre || 'Un jugador', gm = gmUidPartida();
  const id = await momentoAbrir({tipo: 'wc-pedido', icono: '🃏', titulo: `${nom} pide reactivar una wildcard`, estado: 'esperando', resultado: 'Esperando la respuesta del GM…',
    datos: {fichaId: String(fichaId), nombre: String(nom).slice(0, 40), deUid: fbUsuario.uid}});
  if(!id){ toast('No se pudo mandar el pedido al GM'); return; }
  wcPedidos.add(id);
  try{ if(gm && typeof Mensajes !== 'undefined' && Mensajes.enviar) await Mensajes.enviar([gm], `🃏 ${nom} te pide reactivar una wildcard. Respondé en el cartel del mapa (Sí / No).`); }catch(e){}
  toast('🃏 Se lo pediste al GM: te avisa cuando conteste');
}
// El pedido llega a cada pantalla (js/16): el GM ve el cartel con Sí / No; quien lo pidió, la respuesta.
function wcPedidoMomento(id, d){
  if(!d || !d.datos) return;
  const x = d.datos, edad = Date.now() - ((d.creado && d.creado.toMillis) ? d.creado.toMillis() : Date.now());
  if(soyGM && d.estado === 'esperando' && !wcPedidos.has(id) && edad < 6 * 3600000){
    wcPedidos.add(id);
    const cerrar = () => AvisoCombate.cartel('wc-' + id, null);
    const responder = async si => {
      cerrar();
      let quedan = null;
      if(si) quedan = await wildcardsCambiar(x.fichaId, 1, 'El GM');
      try{ await momentoActualizar(id, {estado: 'listo', resultado: si ? `✔ El GM le reactivó una wildcard${quedan !== null ? ` (tiene ${quedan})` : ''}` : '✖ El GM dijo que no'}); }catch(e){}
      try{ if(x.deUid && typeof Mensajes !== 'undefined' && Mensajes.enviar) await Mensajes.enviar([x.deUid], si ? '🃏 El GM te reactivó una wildcard.' : '🃏 El GM no te reactivó la wildcard.'); }catch(e){}
    };
    AvisoCombate.cartel('wc-' + id, {icono: '🃏', titulo: 'Pedido de wildcard', texto: `${x.nombre || 'Un jugador'} pide que le reactives una wildcard.`,
      botones: [{texto: '✔ Sí, reactivarla', alClic: () => responder(true)}, {texto: '✖ No', sec: true, alClic: () => responder(false)}]});
    return;
  }
  if(!soyGM && d.estado === 'listo' && x.deUid === (fbUsuario && fbUsuario.uid) && !wcPedidos.has(id + ':r') && edad < 3600000){
    wcPedidos.add(id + ':r');
    toast(d.resultado || '🃏 El GM contestó tu pedido');
  }
}
// 🃏 El GM: sumar o restar wildcards desde el ⋯ del token de un personaje (js/10).
function wildcardGmAbrir(t){
  if(!soyGM || !t || !t.fichaId) return;
  const fichaId = String(t.fichaId).split(SEP_INVOCACION)[0];
  const dibujar = () => {
    const n = Math.max(0, Math.round(num(((fichasPub.get(fichaId) || {}).resumen || {}).wildcards)));
    AvisoCombate.mostrar({clave: 'wc-gm', icono: '🃏', titulo: `Wildcards · ${nombreDe(t)}`, texto: `Tiene ${n} wildcard${n === 1 ? '' : 's'}.`, botones: [
      {texto: '➖ Sacarle una', deshabilitado: n < 1, alClic: async () => { await wildcardsCambiar(fichaId, -1, 'El GM'); setTimeout(dibujar, 4500); }},
      {texto: '➕ Sumarle una', alClic: async () => { await wildcardsCambiar(fichaId, 1, 'El GM'); setTimeout(dibujar, 4500); }},
      {texto: 'Listo', sec: true, alClic: () => AvisoCombate.cerrar()}]});
  };
  dibujar();
}
$('#btn-reroll').onclick = () => {
  const fid = fichaPrincipalId();
  if(!fid){ toast('Necesitás un personaje para usar la Moneda Re-Roll'); return; }
  if(!rerollTieneMoneda()){ toast('🪙 No tenés una Moneda Re-Roll (hace falta una en el cinturón o la mochila) ni wildcards'); return; }
  // ↩ Enyetar C (P366 2): si estuvo en el último duelo terminado, primero sus tiradas de ese duelo (js/138); si no, la lista de siempre.
  Promise.resolve(typeof monedaUltimoAbrir === 'function' ? monedaUltimoAbrir(fid) : false).catch(() => false)
    .then(ya => { if(!ya) abrirRerollMapa(fid); });   // el mapa (js/11, A6a)
};

let verZonas = false;          // modo lentes prendido
let lentesTodos = false;       // 👁 Ver todas las zonas (si no, hace falta seleccionar un token)
// El modo lentes arranca apagado al cargar (2026-10-02, pedido del dueño: con F5 aparecía prendido); se sigue recordando "Ver todas".
try{ lentesTodos = localStorage.getItem('mapa-lentes-todos') === '1'; }catch(e){}
// Con un token seleccionado se ven solo sus zonas (cualquiera, para poder revisar la de un
// aliado o un NPC si hace falta). Sin selección, nada, salvo que se pida expresamente "Ver
// todas las zonas" (2026-09-22) — y ahí sí, solo las de riesgo, nunca las de tus propios
// aliados: para un jugador, los rivales son los creeps; para el GM (mirando el riesgo de un
// creep suyo en sigilo), los rivales son los personajes de los jugadores.
function lentesMuestra(id, t){
  if(seleccion) return id === seleccion;
  if(!lentesTodos) return false;
  return soyGM ? t.tipo === 'pj' : claseToken(t) === 'creep';
}
function renderBotonZonas(){
  const b = $('#btn-zonas');
  if(!b) return;
  b.classList.toggle('activo', verZonas);
  $('#lentes-activar').textContent = verZonas ? '👓 Modo lentes: sí' : '👓 Modo lentes: no';
  $('#lentes-activar').classList.toggle('primary', verZonas);
  $('#lentes-opciones').classList.toggle('apagado', !verZonas);
  $('#lentes-todos').textContent = lentesTodos ? '👁 Ver todas las zonas de riesgo: sí' : '👁 Ver todas las zonas de riesgo';
  $('#lentes-todos').classList.toggle('primary', lentesTodos);
  // Acceso directo flotante (2026-09-22): con el modo prendido y el menú cerrado, no hace
  // falta abrirlo para tocar "Ver todas" — el botón 👁 queda flotando debajo del 👓.
  const bt = $('#btn-zonas-todas');
  bt.hidden = !(verZonas && $('#lentes-menu').hidden);
  bt.classList.toggle('activo', lentesTodos);
  renderLentesControl();
}
// 🎮 Tomar / devolver el control desde el mapa (2026-10-02, pedido del dueño; antes solo desde la ficha): en el menú de los lentes, para
// el GM con el token de un personaje seleccionado. Hace lo mismo que la ficha (fichaTomarControl / fichaDevolverControl): la parte
// `control` de la ficha y `resumen.control`, y el aviso en la Mesa. La ficha de ese personaje (y su dueño) se entera sola.
function renderLentesControl(){
  const caja = $('#lentes-control');
  if(!caja) return;
  const t = seleccion ? tokens.get(seleccion) : null;
  const fichaId = t && t.tipo === 'pj' && t.fichaId ? String(t.fichaId).split(SEP_INVOCACION)[0] : '';
  const f = fichaId ? fichasPub.get(fichaId) : null;
  if(!soyGM || !f){ caja.hidden = true; caja.innerHTML = ''; return; }
  const nombre = f.nombre || (f.resumen && f.resumen.nombre) || 'el personaje';
  const lo = controloFicha(fichaId);
  caja.hidden = false;
  caja.innerHTML = lo
    ? `<button type="button" class="btn chico" id="lentes-control-btn" style="width:100%">↩ Devolver el control de ${esc(nombre)}</button>`
    : `<button type="button" class="btn chico" id="lentes-control-btn" style="width:100%" title="Lo usás como si fueras su jugador (Botonera, duelos, habilidades, token, Mantenimiento). Su jugador queda en solo lectura hasta que se lo devuelvas.">🎮 Tomar el control de ${esc(nombre)}</button>`;
  $('#lentes-control-btn').onclick = () => mapaCambiarControl(fichaId, nombre, !lo);
}
/* 🎮 El joystick a la vista (dueño, 2026-12-01: «cuando el gm selecciona un token de un jugador, el botón de controlarlo, el joystick, debería
   aparecer visible en este mismo menú»): en la barra flotante de arriba, al lado del 👁, mientras el GM tiene seleccionado el token de un personaje
   (o una invocación: el control es de su personaje). Resaltado si ya lo controla: el mismo botón lo devuelve. */
function renderControlBoton(){
  const b = document.getElementById('btn-control');
  if(!b) return;
  const t = soyGM && seleccion ? tokens.get(seleccion) : null;
  const fichaId = t && t.tipo === 'pj' && t.fichaId ? String(t.fichaId).split(SEP_INVOCACION)[0] : '';
  const f = fichaId ? fichasPub.get(fichaId) : null;
  if(!f){ if(!b.hidden) b.hidden = true; return; }
  const nombre = f.nombre || (f.resumen && f.resumen.nombre) || 'el personaje', lo = controloFicha(fichaId);
  const tit = lo ? `↩ Devolverle el control de ${nombre} a su jugador` : `🎮 Tomar el control de ${nombre} (lo usás como si fueras su jugador)`;
  b.hidden = false;
  if(b.title !== tit) b.title = tit;
  b.classList.toggle('activo', !!lo);
  b.onclick = () => mapaCambiarControl(fichaId, nombre, !lo);
}
setInterval(renderControlBoton, 400);
async function mapaCambiarControl(fichaId, nombre, tomar){
  if(!soyGM || !fbDb) return;
  // El cartel del juego, no un confirm() nativo (2026-10-09).
  if(tomar && !(await AvisoCombate.preguntar(`¿Tomar el control de ${nombre}? Lo vas a usar como si fueras su jugador (Botonera, duelos, habilidades, token, Mantenimiento). Su jugador queda en solo lectura hasta que se lo devuelvas, y la Mesa avisa.`,
    {icono: '🎮', titulo: 'Tomar el control', si: 'Tomar el control', no: 'Cancelar'}))) return;
  const base = fbDb.doc(fbRutaCampana(`fichas/${fichaId}`));
  const control = {uid: fbUsuario.uid, nombre: fbMiembro.nombre || 'GM', desde: Date.now()};
  try{
    await base.collection('partes').doc('control').set({json: tomar ? JSON.stringify(control) : 'null', actualizado: firebase.firestore.FieldValue.serverTimestamp()});
    await base.update({'resumen.control': tomar ? fbUsuario.uid : firebase.firestore.FieldValue.delete()});
  }catch(err){ console.error('No se pudo cambiar el control:', err); toast('No se pudo cambiar el control — revisá la consola'); return; }
  try{
    await fbDb.collection(fbRutaCampana('tiradas')).add({uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: nombre,
      origen: (tomar ? `🎮 El GM (${control.nombre}) tomó el control de ${nombre}` : `↩ El GM devolvió el control de ${nombre} a su jugador`).slice(0, 80),
      formula: '', rolls: [], mod: 0, total: 0, desde: 'recordatorio', cuando: firebase.firestore.FieldValue.serverTimestamp()});
  }catch(err){ console.error('No se pudo avisar en la Mesa:', err); }
  // Su momento (P146): el jugador dueño lo ve al centro; el resto, en la esquina (js/16).
  const f = fichasPub.get(fichaId);
  momentoAbrir({tipo: 'control', icono: tomar ? '🎮' : '↩', titulo: tomar ? `El GM tomó el control de ${nombre}` : `El GM devolvió el control de ${nombre}`,
    resultado: tomar ? 'Su jugador queda en solo lectura hasta que se lo devuelva.' : 'Lo vuelve a manejar su jugador.', estado: 'listo',
    datos: {centro: true, paraUid: (f && f.duenoUid) || ''}});
  toast(tomar ? `🎮 Tenés el control de ${nombre}: lo usás como si fueras su jugador` : `↩ Le devolviste el control de ${nombre} a su jugador`);
  setTimeout(renderLentesControl, 800);   // cuando llega el resumen nuevo
}
// Cartel fijo: con el modo prendido, nada seleccionado y "Ver todas" apagado, recuerda cómo ver algo.
function actualizarAvisoLentes(){
  const ver = verZonas && !seleccion && !lentesTodos && !(typeof zonasRiesgoPrendidas === 'function' && zonasRiesgoPrendidas());   // 🕵 con las Zonas de riesgo manda su aviso (js/124)
  avisoVista('lentes', ver ? {icono: '👓', titulo: 'Modo lentes', detalle: 'Seleccioná un token para ver su zona de riesgo, o tocá 👁 (debajo del 👓) para ver todas.', color: '#C98A4B'} : null);   // 🗂 js/179
}

/* ---------- Sigilo, paso 4: detección automática y avisos ----------
   Un token en sigilo que pisa el CONO de un rival (creep si es personaje,
   personaje si es creep) pierde el sigilo solo — y al soltarlo, la ruta se
   corta en esa casilla: aparece donde lo detectaron. Cada paso dentro de la
   ZONA DE ALERTA de un rival pide una tirada de detección, que es manual: el
   mapa solo cuenta y avisa en la Mesa. Solo cuenta lo efectivo (lo que se
   suelta), no lo que se arrastra para evaluar rutas. */
const sigiloAvisosPendientes = new Map();   // tokenId -> [{rival, pasos}] a publicar cuando el movimiento se guarda
const percepcionAvisosPendientes = new Map();   // tokenId (quien camina) -> Map(ocultoId -> pasos en su zona de alerta)
const sigiloRompiendo = new Set();
let sigiloFirmaRev = '';

/* ---------- Ataque de oportunidad: el rival no tiene No2 (2026-10-02, pedido del dueño) ----------
   Cuando un token se aleja de un rival que PUEDE aprovecharlo, el movimiento se frena y se le pregunta (js/17). Si el rival NO tiene
   No2 suficientes (`oporPuede`), no se frena, pero queda dicho: una línea en la Mesa y un momento en la esquina (js/16), «no hay ataque
   de oportunidad: Fulano no tiene No2 suficientes». Solo en modo combate, no con un token oculto o en sigilo. Cuenta como oportunidad
   usada (no se avisa de nuevo mientras sigan pegados); cada vez que se pega y se aleja, otra (js/17). Se cuenta sobre el camino que de
   verdad se hizo (después de los cortes). */
function oportunidadEvaluarRuta(t, ruta){
  if(modoMapa !== 'combate') return [];
  if(!ruta || ruta.length < 2) return [];
  if(t.oculto || etereoDe(t)) return [];  // un token oculto no delata su movimiento (👁 uno etéreo no da oportunidad; 🥷 escondido para ese rival: abajo, P395)
  const id = rutaTokenId(t);
  const dop = typeof dodgeOporDe === 'function' ? dodgeOporDe(id) : null;   // 🏃 el dodge roll: no a quien lo originó (js/13, 2026-11-14)
  if(dop && dop.todos) return [];   // 💨 un movimiento libre (Hit and run…): a nadie
  const rivales = new Set(rivalesDe(t));
  const ids = [...tokens.entries()].filter(([rid, r]) => rivales.has(r) && !(dop && dop.excluir && rid === dop.excluir) && !oporPuede(r) && oporRivalVisible(r) && !(typeof oporEscondidoPara === 'function' && oporEscondidoPara(t, r))).map(([rid, r]) => ({rid, r, usada: oporUsada(id, rid)}));   // 🥷 del que no se ve, ni el aviso (P235)
  const salidos = [];
  for(let i = 1; i < ruta.length; i++){
    const antes = ruta[i - 1], despues = ruta[i];
    ids.forEach(o => {
      const c = {col: o.r.col, fila: o.r.fila};
      if(distanciaHex(antes, c) === 1 && distanciaHex(despues, c) > 1){
        if(!o.usada) salidos.push({rid: o.rid, r: o.r});
        o.usada = false;   // se alejó: si se vuelve a pegar y a alejar en el mismo camino, es otra
      }
    });
  }
  return salidos;
}
async function oportunidadPublicarAvisos(t, salidos){
  if(!salidos || !salidos.length || !fbDb || !fbUsuario || !fbMiembro) return;
  for(const {r} of salidos){
    const rs = (vinculo(r) || {}).resumen || {};
    const motivo = expuestoPub(rs) ? 'está Expuesto: no puede reaccionar con No2' : rs.sinOpor ? 'tiene un arco, que no sirve de oportunidad' : r.tipo === 'creep' ? 'no puede aprovecharlo' : 'no tiene No2 suficientes';
    const texto = `${nombreDe(t)} se alejó de ${nombreDe(r)}: no hay ataque de oportunidad (${nombreDe(r)} ${motivo})`;
    try{
      await fbDb.collection(fbRutaCampana('tiradas')).add({
        uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: '',
        origen: '⚔ ' + texto,
        formula: '', rolls: [], mod: 0, total: 0, desde: 'alerta-roja',
        cuando: firebase.firestore.FieldValue.serverTimestamp(),
      });
    }catch(err){ console.error('No se pudo avisar el ataque de oportunidad:', err); }
    momentoAbrir({tipo: 'oportunidad-sin', icono: '⚔', titulo: `${nombreDe(t)} se aleja de ${nombreDe(r)}`,
      resultado: `No hay ataque de oportunidad: ${nombreDe(r)} ${motivo}.`, estado: 'listo'});   // el mismo motivo que la Mesa (antes decía siempre «No2»)
  }
}

function rivalesDe(t){
  const lista = [];
  tokens.forEach(r => {
    if(r === t || r.oculto) return;
    if(t.tipo === 'pj' ? r.tipo !== 'creep' : r.tipo !== 'pj') return;
    const e = estadoDe(r);
    if(e && e.muerto) return;
    lista.push(r);
  });
  return lista;
}
function zonasClaves(r){
  const z = zonasSigilo(r);
  return {nombre: nombreDe(r), cono: new Set(z.cono.map(c => nbPack(c.col, c.fila))), alerta: new Set(z.alerta.map(c => nbPack(c.col, c.fila)))};
}
async function sigiloAviso(origen, formula){
  try{
    await fbDb.collection(fbRutaCampana('tiradas')).add({
      uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: '',
      origen, formula: formula || '', rolls: [], mod: 0, total: 0,
      desde: 'recordatorio', cuando: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }catch(err){ console.error('No se pudo avisar del sigilo en la Mesa:', err); }
}
// Lista de trampas guardadas en el panel de creación: tocar el nombre la carga, ✕ la borra.
function trampasGuardadasHtml(){
  if(!trampasGuardadas.length) return `<label class="etiqueta">Trampas</label><button type="button" class="btn chico" id="trampas-catalogo" title="Elegir una trampa del catálogo">📚 Catálogo de trampas</button>`;
  return `<label class="etiqueta">Trampas guardadas</label><button type="button" class="btn chico" id="trampas-catalogo" style="margin-bottom:4px" title="Elegir una trampa del catálogo">📚 Catálogo de trampas</button><div class="trampas-guardadas">${trampasGuardadas.map((g, i) => `<div class="tg-fila"><button type="button" class="btn chico tg-usar" data-tg-usar="${i}" title="${esc(g.detalle || '')}">${esc(g.nombre)}${g.amiga ? ' · 🔥' : ''}</button>${versionNuevaDeTrampa(g) ? `<button type="button" class="btn chico" data-tg-version="${i}" title="Alguien corrigió la trampa del catálogo de la que salió esta: ver y decidir si actualizarla">🔔</button>` : ''}<button type="button" class="btn chico" data-tg-proponer="${i}" title="Subirla al catálogo compartido de trampas: queda disponible para todos al instante">⬆</button><button type="button" class="btn chico peligro" data-tg-borrar="${i}" title="Borrar de las guardadas">✕</button></div>`).join('')}</div>`;
}
// Estado automático de una trampa (2026-09-24): los debuffs de EstadosAplicar con duración (Escarcha, Pajaritos, Rengo, Stun…).
// Al pisarla se aplica solo a quien la activa (y a los de adentro si es de área), con los turnos que se elijan al colocarla.
function trampaEstadoPresets(){
  return (typeof EstadosAplicar !== 'undefined' ? EstadosAplicar.DEBUFFS : []).filter(p => !p.permanente && num(p.turnos) > 0 && !p.esVeneno && !p.soloSistema);
}
function trampaEstadoTurnosPreset(nombre){
  const p = trampaEstadoPresets().find(x => x.nombre === nombre);
  return p ? num(p.turnos) : 0;
}
function trampaEstadoOpcionesHtml(elegido){
  return `<option value="">Ninguno</option>` + trampaEstadoPresets().map(p => `<option value="${esc(p.nombre)}"${p.nombre === elegido ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('');
}
// El JSON que se guarda en la trampa (trampaEstado): {nombre?, turnos?, stacks?, hp?, salva?}. '' si no deja ningún estado ni se puede evitar.
// Cualquier estado de la lista (también los que no vencen solos, como Sentado, o el Veneno con sus stacks) o uno propio con daño por turno
// (Quemadura); `salva`: la tirada para evitarla, que el mapa tira sola (TokensAuto.estadoJson).
function trampaEstadoSpec(){
  let estado = null;
  if(elemTrampaEstado){
    const p = (typeof EstadosAplicar !== 'undefined' ? EstadosAplicar.DEBUFFS : []).find(x => x.nombre === elemTrampaEstado);
    if(p || elemTrampaEstadoHp){
      estado = {nombre: elemTrampaEstado};
      const t = elemTrampaEstadoTurnos > 0 ? elemTrampaEstadoTurnos : (p && !p.permanente && !p.esVeneno ? num(p.turnos) : 0);
      if(t) estado.turnos = t;
      if(elemTrampaEstadoStacks > 0) estado.stacks = elemTrampaEstadoStacks;
      if(elemTrampaEstadoHp) estado.hp = elemTrampaEstadoHp;
    }
  }
  return TokensAuto.estadoJson(estado, elemTrampaSalva, null, null, '', 0, {altura: elemTrampaAltura, explota: elemTrampaExplota, disparo: elemTrampaDisparo});
}
/* ---------- Menú paso a paso de trampas (comun/asistente-trampa.js, 2026-09-25) ----------
   Se abre al tildar "Trampa" en Terreno y Formas, desde el botón "Armar paso a paso" del panel, desde el catálogo ("crear custom") y
   desde el ⚙ de una trampa ya colocada (modo edición: la forma no cambia). Devuelve un resultado neutro que acá se convierte en campos. */
// Pulsos de la trampa de teleport: unos segundos, en los dos puntos, con un hilo entre ellos (violeta donde se activó, azul donde llegó).
// 🌀 Desde el 2026-11-30 (P323 ✅) los arranca la tele del token (`teleportPulsosTele`, js/111, con `datos.pulsos` del momento «blink-tv»): solo en las
// pantallas que ven al token, cada punto donde lo ven, y con «reducir movimiento» un destello corto (TeleFoco.pulsos). `teleportEfecto` queda sin uso.
const efectosTeleport = [];
const TELEPORT_FX_MS = 4200;
function teleportEfecto(el, destinoTxt){
  const celdas = celdasDeElemento(el), d = destinoParsear(destinoTxt || el.trampaDestino);
  if(!celdas.length || !d) return;
  const c = celdas[Math.floor(celdas.length / 2)];
  efectosTeleport.push({a: hexCentro(c.col, c.fila), b: hexCentro(d.col, d.fila), desde: Date.now()});
  pedirDibujo();
}
function dibujarEfectosTeleport(){
  const ahora = Date.now();
  let activo = false;
  for(let i = efectosTeleport.length - 1; i >= 0; i--){
    const fx = efectosTeleport[i], edad = ahora - fx.desde, dur = fx.ms || TELEPORT_FX_MS;
    if(edad > dur){ efectosTeleport.splice(i, 1); continue; }
    activo = true;
    if(edad < 0) continue;   // (espera a que la cámara llegue, como la tele: js/111)
    // 🌀 (2026-11-30, P323 ✅) con «reducir movimiento», un destello corto que se apaga, sin ondas
    const apagar = fx.corto ? 1 - edad / dur : Math.min(1, (dur - edad) / 900);
    ctx.save();
    // hilo punteado entre los dos puntos (solo si esta pantalla vio al token en los dos: si no, diría hacia dónde fue)
    if(fx.hilo !== false){
      ctx.setLineDash([10 / vista.zoom, 8 / vista.zoom]);
      ctx.strokeStyle = `rgba(160,140,255,${0.55 * apagar})`; ctx.lineWidth = 3 / vista.zoom;
      ctx.beginPath(); ctx.moveTo(fx.a.x, fx.a.y); ctx.lineTo(fx.b.x, fx.b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
    [[fx.a, '150,110,255', fx.sale !== false], [fx.b, '90,170,255', fx.llega !== false]].forEach(([p, rgb, ver]) => {
      if(!ver) return;
      // brillo central + tres ondas que se expanden y se desvanecen
      const rad = HEX * (fx.corto ? 1.25 : 0.9);   // (el destello corto, más grande y fuerte: tiene que leerse sin las ondas)
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
      if(fx.corto) g.addColorStop(0, `rgba(255,255,255,${0.9 * apagar})`);
      g.addColorStop(fx.corto ? 0.25 : 0, `rgba(${rgb},${(fx.corto ? 0.9 : 0.55) * apagar})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 2 * Math.PI); ctx.fill();
      if(fx.corto) return;
      [0, 1 / 3, 2 / 3].forEach(desfase => {
        const fase = ((edad / 1100) + desfase) % 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, HEX * (0.35 + 2.1 * fase), 0, 2 * Math.PI);
        ctx.strokeStyle = `rgba(${rgb},${(1 - fase) * 0.95 * apagar})`; ctx.lineWidth = 4 / vista.zoom; ctx.stroke();
      });
    });
    ctx.restore();
  }
  return activo;   // true mientras haya pulsos: el dibujo tiene que seguir animándose
}
// Trampa de TELEPORT (2026-09-25): al saltar, mueve a quien la pisó a la casilla libre más cercana al destino (`trampaDestino`: "col,fila").
function destinoParsear(txt){
  const m = /^(-?\d+),(-?\d+)$/.exec(String(txt || ''));
  return m ? {col: parseInt(m[1], 10), fila: parseInt(m[2], 10)} : null;
}
// El destino fijo de una trampa de portal (2026-10-05, Varita del portal): va adentro de su trampaEstado ({portal: {rango, destino}}).
function portalFijoDe(el){
  if(!el || !el.trampaEstado || el.trampaEstado.indexOf('destino') < 0) return null;
  try{ const p = JSON.parse(el.trampaEstado).portal; return p ? destinoParsear(p.destino) : null; }catch(e){ return null; }
}
let elegirDestinoLibre = false;   // true: vale cualquier casilla (elegir un token, no un destino a pie)
let elegirDestinoCancel = null;   // qué hacer si se cancela con Esc o clic derecho
// `marca` (2026-11-29, js/144): qué casillas valen, para pintarlas mientras se elige ({desde, rango, libre, ver, ok, lista…}; ver casillasValidas).
function elegirDestino(cb, texto, libre, alCancelar, marca){
  // ↩ (2026-11-09, cola de pruebas 14) Si ya había otra elección pendiente (por ejemplo, una habilidad de un creep esperando su objetivo, y el GM
  // aprieta Atacar con un personaje), la de antes se cancela como con Esc —se le devuelve lo cobrado— en vez de pisarla sin devolver nada.
  if(elegirDestinoCb){ const antes = elegirDestinoCancel; elegirDestinoTerminar(); if(antes) try{ antes(); }catch(err){ console.error('No se pudo cancelar la elección anterior', err); } }
  elegirDestinoCb = cb;
  elegirDestinoLibre = !!libre;
  elegirDestinoCancel = alCancelar || null;
  lienzo.style.cursor = 'crosshair';
  const av = $('#colocando-aviso');
  if(av){ av.hidden = false; av.innerHTML = texto || '<b>🌀 Elegí el destino del teleport</b> <span>clic en una casilla transitable a pie (sin Sólido ni pared) adonde va a parar quien la pise · Esc o clic derecho cancelan</span>'; }
  if(marca && typeof casillasMarcar === 'function') casillasMarcar(marca);   // 🟦 las casillas que valen, a la vista (js/144)
  pedirDibujo();
}
function elegirDestinoCancelar(){
  const cb = elegirDestinoCancel;
  elegirDestinoTerminar();
  toast('Cancelado');
  if(cb) cb();
}
function elegirDestinoTerminar(){
  elegirDestinoCb = null;
  elegirDestinoLibre = false;
  elegirDestinoCancel = null;
  lienzo.style.cursor = 'default';
  const av = $('#colocando-aviso'); if(av && !colocando){ av.hidden = true; av.innerHTML = ''; }
  pedirDibujo();
}
function casillaLibreCerca(d){
  const ocupada = c => elementoSolidoEn(c.col, c.fila) || [...tokens.values()].some(x => x.col === c.col && x.fila === c.fila);
  if(!ocupada(d)) return d;
  const vistos = new Set([d.col + ',' + d.fila]);
  let borde = [d];
  for(let r = 0; r < 4; r++){
    const sig = [];
    for(const c of borde) for(const v of vecinosDeCasilla(c)){
      const k = v.col + ',' + v.fila;
      if(vistos.has(k)) continue;
      vistos.add(k); sig.push(v);
      if(!ocupada(v)) return v;
    }
    borde = sig;
  }
  return d;   // sin lugar cerca: lo deja en el destino
}
async function trampaTeleportar(id, t, el, avisar){
  const d = destinoParsear(el.trampaDestino);
  if(!d || !t) return;
  const c = casillaLibreCerca(d);
  if(elementoSolidoEn(d.col, d.fila)) toast('El destino del teleport ya no es transitable a pie: se usó la casilla libre más cercana');
  const antes = {col: t.col, fila: t.fila, rutaJson: t.rutaJson};
  // 📺 Primero el televisor (js/111, 2026-11-23): se apaga donde estaba y se prende donde llega, en todas las pantallas a la vez; recién
  // después se mueve, así nadie lo ve saltar antes de tiempo.
  if(typeof blinkTvPublicar === 'function') await blinkTvPublicar(id, {col: t.col, fila: t.fila}, c, {pulsos: {de: {col: t.col, fila: t.fila}, a: d}}).catch(err => console.error('Teleport: la animación', err));
  t.col = c.col; t.fila = c.fila; t.rutaJson = '[]';
  estelas.delete(id);
  renderPanel(); pedirDibujo();
  try{
    await coleccionTokens().doc(id).update({col: c.col, fila: c.fila, ruta: firebase.firestore.FieldValue.delete()});
    if(avisar !== false) alertaRojaAnonima(`🌀 ${el.trampaNombre || 'Trampa de teleport'}`, `${t.oculto ? 'Alguien' : nombreDe(t)} fue teletransportado a otro punto del mapa`);
  }catch(err){
    console.error('No se pudo teletransportar el token:', err);
    Object.assign(t, antes); visibles.delete(id); pedirDibujo();
    toast('No se pudo teletransportar el token (¿faltan publicar las reglas?)');
  }
}
function trampaEstadosParaAsistente(){
  return trampaEstadoPresets().map(p => ({nombre: p.nombre, detalle: p.detalle || '', turnos: num(p.turnos), permanente: !!p.permanente}));
}
function trampaResumenFrase(nombre, dano, ignoraDef, estado, estadoTurnos, amiga, destino){
  const p = [];
  if(destino) p.push('🌀 teletransporta a ' + destino);
  if(dano) p.push(`${dano} de daño ${ignoraDef ? '(directo a la vida)' : '(contempla la armadura)'}`);
  if(estado) p.push(`deja ${estado}${estadoTurnos ? ' ' + estadoTurnos + ' turnos' : ''}`);
  if(!p.length) p.push('solo avisa cuando se activa');
  p.push(amiga ? 'daña también a aliados en el área' : 'el efecto solo alcanza a rivales');
  return p.join(' · ');
}
function abrirAsistenteTrampaPanel(){
  AsistenteTrampa.abrir({
    contexto: 'mapa', marcar: true, editando: false, colores: COLORES, estados: trampaEstadosParaAsistente(),
    inicial: {nombre: elemTrampaNombre, descripcion: elemTrampaDetalle, forma: elemTipo, color: elemColor, alfa: elemAlfa, amiga: elemTrampaAmiga,
      dano: trampaDanoValido(elemTrampaDano) ? elemTrampaDano.trim() : '', contemplaArmadura: !elemTrampaIgnoraDef, estado: elemTrampaEstado, estadoTurnos: elemTrampaEstadoTurnos, turnos: elemTurnos, teleport: elemTrampaTeleport,
      dejaZona: elemTrampaDejaZona, zonaTurnos: elemTrampaZonaTurnos, zonaEnMant: elemTrampaZonaEnMant, zonaCadaPaso: elemTrampaZonaCadaPaso, zonaResistStat: elemTrampaZonaResistStat, zonaResistValor: elemTrampaZonaResistValor, detectar: elemTrampaDetectar, altura: elemTrampaAltura, explota: elemTrampaExplota, disparo: elemTrampaDisparo},
    alTerminar: res => {
      elemTrampaAltura = ['piso', 'aire', 'ambos'].includes(res.altura) ? res.altura : 'piso';
      elemTrampaExplota = !!res.explota;
      elemTrampaDisparo = ['centro', 'marcar'].includes(res.disparo) ? res.disparo : 'area';
      elemTrampa = true; elemTrampaNombre = res.nombre.trim().slice(0, 40); elemTrampaDetalle = AsistenteTrampa.detalleFinal(res); elemTrampaAmiga = !!res.amiga;
      elemTrampaDano = res.dano || ''; elemTrampaIgnoraDef = !res.contemplaArmadura; elemTrampaEstado = res.estado || ''; elemTrampaEstadoTurnos = num(res.estadoTurnos);
      elemTrampaEstadoStacks = num(res.estadoStacks) || 0; elemTrampaEstadoHp = 0; elemTrampaSalva = res.salvacion || null;
      if(['flor', 'linea', 'libre'].includes(res.forma)) elemTipo = res.forma;
      if(/^#[0-9a-fA-F]{6}$/.test(res.color || '')) elemColor = res.color;
      if(Number.isFinite(res.alfa)) elemAlfa = Math.max(0, Math.min(100, res.alfa));
      elemTurnos = Math.max(0, Math.min(99, num(res.turnos)));
      elemTrampaTeleport = !!res.teleport;
      if(!elemTrampaTeleport) elemTrampaDestino = '';
      elemTrampaDejaZona = !!res.dejaZona; elemTrampaZonaTurnos = Math.max(1, Math.round(num(res.zonaTurnos)) || 3);
      elemTrampaZonaEnMant = res.zonaEnMant !== false; elemTrampaZonaCadaPaso = !!res.zonaCadaPaso;
      elemTrampaZonaResistStat = res.zonaResistStat || ''; elemTrampaZonaResistValor = Math.round(num(res.zonaResistValor)) || 12;
      elemTrampaDetectar = Math.max(1, Math.round(num(res.detectar)) || 6);
      if(res.guardar) guardarTrampaRecurrente({nombre: elemTrampaNombre, detalle: elemTrampaDetalle, amiga: elemTrampaAmiga, tipo: elemTipo, tamano: elemTamano, color: elemColor, alfa: elemAlfa,
        dano: elemTrampaDano, ignoraDef: elemTrampaIgnoraDef, estado: elemTrampaEstado, estadoTurnos: elemTrampaEstadoTurnos, detectar: elemTrampaDetectar,
        ...(elemTrampaEstadoStacks ? {estadoStacks: elemTrampaEstadoStacks} : {}), ...(elemTrampaSalva ? {salvacion: elemTrampaSalva} : {})});
      renderHerramientaFlotante(); pedirDibujo();
      if(elemTrampaTeleport && !elemTrampaDestino) elegirDestino(h => { elemTrampaDestino = h.col + ',' + h.fila; renderHerramientaFlotante(); toast(`Destino marcado: ahora elegí dónde poner la trampa`); });
      else toast(`Trampa "${elemTrampaNombre}" lista: elegí dónde ponerla`);
    },
    alCancelar: () => { if(!elemTrampaNombre.trim()){ elemTrampa = false; renderHerramientaFlotante(); pedirDibujo(); } },   // si nunca se armó, se destilda
  });
}
// ⚙ de una trampa ya colocada: mismo menú, en modo edición. Los cambios se aplican en vivo al elemento y se guardan con "Guardar".
function abrirAsistenteTrampaEditar(id, alCancelar){
  const el = elementos.get(id);
  if(!el) return;
  let est = null;
  try{ est = el.trampaEstado ? JSON.parse(el.trampaEstado) : null; }catch(e){}
  const restan = el.venceMant !== null && el.venceMant !== undefined && mantenimientoNumero !== null ? Math.max(1, el.venceMant - mantenimientoNumero) : 0;
  AsistenteTrampa.abrir({
    contexto: 'mapa', marcar: true, editando: true, colores: COLORES, estados: trampaEstadosParaAsistente(),
    inicial: {nombre: el.trampaNombre || '', descripcion: el.trampaDetalle || '', forma: el.tipo, color: el.color, alfa: el.alfa, amiga: !!el.fuegoAmigo,
      dano: trampaDanoValido(el.trampaDano) ? String(el.trampaDano).trim() : '', contemplaArmadura: !el.trampaIgnoraDef,
      estado: est && est.nombre || '', estadoTurnos: est ? num(est.turnos) : 0, turnos: restan, teleport: !!el.trampaDestino,
      dejaZona: !!el.trampaDejaZona, zonaTurnos: el.zonaTurnos, zonaEnMant: el.zonaEnMantenimiento, zonaCadaPaso: el.zonaCadaPaso, zonaResistStat: el.zonaResistStat, zonaResistValor: el.zonaResistValor, detectar: el.trampaDetectar || 6,
      estadoStacks: est ? num(est.stacks) : 0, salvacion: est && est.salva ? est.salva : null, altura: (est && est.altura) || 'piso', explota: !!(est && est.explota), disparo: est && (typeof est.gm === 'string' || typeof est.em === 'string') ? 'marcar' : est && est.dc ? 'centro' : 'area'},
    alTerminar: res => {
      const cambios = {trampa: true, trampaNombre: res.nombre.trim().slice(0, 40), trampaDetalle: AsistenteTrampa.detalleFinal(res), fuegoAmigo: !!res.amiga,
        trampaDano: res.dano || '', trampaIgnoraDef: !res.contemplaArmadura,
        trampaEstado: TokensAuto.estadoJson(res.estado ? {nombre: res.estado, turnos: res.estadoTurnos > 0 ? res.estadoTurnos : trampaEstadoTurnosPreset(res.estado), ...(num(res.estadoStacks) > 0 ? {stacks: num(res.estadoStacks)} : {}),
          ...(est && est.nombre === res.estado && est.hp ? {hp: est.hp} : {})} : null, res.salvacion, null, null, '', 0, {altura: res.altura, explota: !!res.explota, disparo: res.disparo, ...(res.disparo === 'marcar' && est ? {gm: est.gm, em: est.em} : {})}),
        trampaDestino: res.teleport ? String(el.trampaDestino || '') : '', color: res.color, alfa: res.alfa,
        trampaDejaZona: !!res.dejaZona, zonaTurnos: Math.max(1, num(res.zonaTurnos) || 3), zonaEnMantenimiento: res.zonaEnMant !== false, zonaCadaPaso: !!res.zonaCadaPaso,
        zonaResistStat: res.zonaResistStat || '', zonaResistValor: num(res.zonaResistValor) || 12, trampaDetectar: Math.max(1, Math.round(num(res.detectar)) || 6)};
      const n = Math.max(0, Math.min(99, num(res.turnos)));
      Object.assign(cambios, n > 0 ? {turnos: n, venceMant: Math.round(num(mantenimientoNumero)) + n} : {turnos: 0, venceMant: null});
      Object.assign(el, cambios);
      pedirDibujo();
      if(editandoElemento && editandoElemento.id === id) renderEditorElemento();
      if(res.teleport && !el.trampaDestino) elegirDestino(h => { el.trampaDestino = h.col + ',' + h.fila; pedirDibujo(); if(editandoElemento && editandoElemento.id === id) renderEditorElemento(); toast('Destino marcado: tocá Guardar para dejarla así'); });
      else toast('Trampa actualizada: tocá Guardar para dejarla así');
      if(res.disparo === 'marcar' && typeof trampaMarcarEmpezar === 'function') trampaMarcarEmpezar(id);   // ✍ las casillas que la disparan y las del efecto (js/173)
    },
    alCancelar: alCancelar || (() => {}),
  });
}
// Carga una trampa (guardada o del catálogo) en el panel para colocarla.
// 🪤 Una trampa del catálogo de ítems (2026-10-19, dueño: el GM la coloca «y le modifica, por ejemplo, la dificultad»): la misma que se compra
// en la tienda, con todas sus mecánicas (la coloca la pieza común, como una consumible o una de habilidad: TokensAuto.colocarTrampas). Antes
// pregunta la dificultad para detectarla (arranca en la del catálogo); después, la casilla con un clic.
async function colocarTrampaDelCatalogo(g){
  const base = Math.max(1, Math.round(num(g.detectar)) || 6);
  if(typeof EstadoPreguntas === 'undefined'){ try{ await cargarPiezas(SE_PIEZAS); }catch(err){} }
  const r = typeof EstadoPreguntas !== 'undefined'
    ? await EstadoPreguntas.preguntar({titulo: 'Colocar trampa', nombre: g.nombre},
        [{clave: 'detectar', etiqueta: 'Dificultad', min: 1, inicial: base, texto: `¿Qué tan difícil es detectarla? Percepción contra este número (el catálogo dice ${base}).`}], x => x)
    : {detectar: base};
  if(!r) return;
  const t = {...g, detectar: Math.max(1, Math.round(num(r.detectar)) || base)};
  delete t.catalogoId;   // (el `detectarStat` queda: dice si es mágica, para desarmarla; la dificultad la pone el número)
  trampaDeHabilidad({nombre: g.nombre, trampa: t});
}
function cargarTrampaEnPanel(g, meta){
  if(!g) return;
  if(g.catalogoId){ colocarTrampaDelCatalogo(g); return; }
  elemTrampaBibOrigen = g.bibOrigen || (meta && meta.id ? {tipo: 'trampas', id: meta.id, version: meta.version || 1} : null);
  // "Deja una zona al dispararse" (trampas persistentes): antes no se guardaba en las recurrentes.
  elemTrampaDejaZona = !!g.dejaZona;
  if(g.dejaZona){
    elemTrampaZonaTurnos = Math.max(1, Math.round(num(g.zonaTurnos)) || 3); elemTrampaZonaEnMant = g.zonaEnMantenimiento !== false;
    elemTrampaZonaCadaPaso = !!g.zonaCadaPaso; elemTrampaZonaResistStat = g.zonaResistStat || ''; elemTrampaZonaResistValor = Math.round(num(g.zonaResistValor)) || 12;
  }
  elemTrampaTeleport = !!g.teleport; if(!g.teleport) elemTrampaDestino = '';
  elemTrampaDetectar = Math.max(1, Math.round(num(g.detectar)) || 6);
  elemTrampa = true; elemTrampaNombre = g.nombre || ''; elemTrampaDetalle = g.detalle || ''; elemTrampaAmiga = !!g.amiga; elemTrampaDano = g.dano || ''; elemTrampaIgnoraDef = !!g.ignoraDef; elemTrampaEstado = g.estado || ''; elemTrampaEstadoTurnos = Math.max(0, Math.round(num(g.estadoTurnos)) || 0);
  elemTrampaEstadoStacks = Math.max(0, Math.round(num(g.estadoStacks)) || 0); elemTrampaEstadoHp = Math.round(num(g.estadoHp)) || 0; elemTrampaSalva = g.salvacion || null;
  if(['flor', 'linea', 'libre'].includes(g.tipo)) elemTipo = g.tipo;
  elemTamano = Math.max(1, Math.min(TAMANO_ELEMENTO_MAX, Math.round(num(g.tamano)) || 1));
  if(/^#[0-9a-fA-F]{6}$/.test(g.color || '')) elemColor = g.color;
  if(Number.isFinite(g.alfa)) elemAlfa = Math.max(0, Math.min(100, g.alfa));
  renderHerramientaFlotante();
  pedirDibujo();
  if(elemTrampaTeleport) elegirDestino(h => { elemTrampaDestino = h.col + ',' + h.fila; renderHerramientaFlotante(); toast('Destino marcado: ahora elegí dónde poner la trampa'); });
  else toast(`Trampa "${g.nombre}" cargada: elegí dónde ponerla`);
}
// Catálogo de trampas (comun/biblioteca.js, tipo 'trampas'): las oficiales que aprobó el dueño del proyecto.
async function abrirCatalogoTrampas(){
  if(typeof CATALOGO_BASE === 'undefined' && typeof bnCargarPiezas === 'function'){ try{ await bnCargarPiezas(); }catch(err){} }   // el 📚 sale del catálogo de ítems
  Biblioteca.abrir({
    tipo: 'trampas', titulo: 'Catálogo de trampas',
    base: typeof TRAMPAS_BASE !== 'undefined' ? TRAMPAS_BASE : [],
    textoCrearDeCero: '+ Crear una trampa custom (paso a paso)',
    alCrearDeCero: () => { elemTrampa = true; elemTrampaBibOrigen = null; abrirAsistenteTrampaPanel(); },
    alElegir: cargarTrampaEnPanel,
    subtitulo: e => (e.nivel ? ` · nivel ${e.nivel}` : '') + (e.datos && e.datos.detectarStat ? (e.datos.detectarStat === 'dmgesp' ? ' · ✨ mágica' : ' · ⚙ mecánica') : '') + (e.datos && e.datos.dano ? ` · 💥 ${e.datos.dano}` : ''),
    grupos: [
      {nombre: 'Efecto', tags: ['daño', 'veneno', 'explosiva', 'fuego', 'inmoviliza', 'debuff', 'control', 'alarma']},
      {nombre: 'Origen', tags: ['mecánica', 'mágica', 'natural', 'solo del mapa']},
      {nombre: 'Nivel', tags: ['nivel 1', 'nivel 2', 'nivel 3', 'nivel 4', 'nivel 5']},
      {nombre: 'Alcance', tags: ['área']},
    ],
  });
}
// Lo subido al catálogo de trampas, para el aviso 🔔 de las trampas guardadas (se lee al abrir el panel de trampas).
let trampasSubidas = null;
function cargarTrampasSubidas(){
  if(typeof Biblioteca === 'undefined' || !Biblioteca.lista) return;
  trampasSubidas = trampasSubidas || [];
  Biblioteca.lista('trampas').then(l => { trampasSubidas = l; renderHerramientaFlotante(); }).catch(() => {});
}
function versionNuevaDeTrampa(g){
  if(trampasSubidas === null) cargarTrampasSubidas();
  return typeof Biblioteca !== 'undefined' && Biblioteca.versionNueva ? Biblioteca.versionNueva(trampasSubidas || [], g.bibOrigen, g.bibIgnorada) : null;
}
function guardarTrampaRecurrente(g){
  const i = trampasGuardadas.findIndex(x => x.nombre === g.nombre);
  if(i >= 0) trampasGuardadas[i] = g; else trampasGuardadas.push(g);
  guardarTrampasGuardadas();
  renderHerramientaFlotante();
}
function trampaDanoValido(t){ return /^\d{1,2}d\d{1,3}([+-]\d{1,3})?$/i.test(String(t || '').trim()); }

