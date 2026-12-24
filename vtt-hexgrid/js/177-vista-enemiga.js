/* 👹 Ver como los creeps (2026-12-18, dueño: «que los jugadores tengan un botón donde puedan ver como los creeps… que les aparezca la niebla de
   guerra desde la perspectiva de los creeps, siempre dentro de lo que ellos mismos pueden ver… No es que muestre la ubicación de los creeps debajo
   de la niebla, pero cuál es la visión compartida que tienen… para ubicarse tras la niebla para que no le agarren los ataques de rango»).
   Solo jugadores y solo con la niebla de guerra: sobre lo que el grupo ve ahora (`nieblaVista`), en rojo lo que ve el bando de los creeps (la misma
   cuenta que `creepsVen`, js/03: su luz, su cono, lo que tapa la vista) y en gris lo que no ven («su niebla»; solo la gris: dueño, 2026-12-18: «los enemigos solo van a ver la niebla gris. La niebla negra no
   tiene sentido porque el GM ya sabe la forma del mapa»).
   - Cuentan solo los creeps que esta pantalla ve (`tokenVisiblePorNiebla`), vivos: uno escondido o en la oscuridad no aporta nada (no se delata).
   - Fuera de lo que el grupo ve no se pinta nada.
   - 🔥 Lo que alumbra un personaje también se pinta: lo ven de lejos (N31, 2026-12-24).
   Se prende y se apaga con el 👹 de arriba a la derecha (`#btn-vista-enemiga`); se recuerda por navegador (`vista-enemiga`). */
let vistaEnemigaActiva = false;
try{ vistaEnemigaActiva = localStorage.getItem('vista-enemiga') === '1'; }catch(e){}
let vistaEnemigaCache = {firma: null, vistas: new Set(), cuantos: 0};

const vistaEnemigaDisponible = () => !soyGM && typeof nieblaAplica === 'function' && nieblaAplica();
// Los creeps que esta pantalla ve, vivos y despiertos.
function vistaEnemigaCreeps(){
  return [...tokens.values()].filter(c => {
    if(!c || c.tipo !== 'creep' || c.oculto) return false;
    if(!tokenVisiblePorNiebla(c)) return false;
    const e = estadoDe(c);
    return !(e && (e.muerto || e.dormida));
  });
}
// → {vistas: Set de casillas que ve algún creep visible, cuantos}
function vistaEnemigaCalcular(){
  const creeps = vistaEnemigaCreeps();
  const delat = typeof delatadasPjCeldas === 'function' ? delatadasPjCeldas() : new Set();   // 🔦 desde donde atacó alguien del grupo: la ven hasta que pase la ronda (js/82)
  const firma = creeps.map(c => `${c.col},${c.fila},${c.rotacion || 0},${radioVisionDe(c)},${luzPortadaDe(c)}`).join('|') + '#' + solidosFirma() + '#' + lucesFirma() + '#' + [...delat].join(',');
  if(firma === vistaEnemigaCache.firma) return vistaEnemigaCache;
  const vistas = new Set(delat);
  creeps.forEach(c => celdasVisionDe(c).forEach(k => vistas.add(k)));
  return (vistaEnemigaCache = {firma, vistas, cuantos: creeps.length});
}
// Para las pruebas: 'ven' | 'no' | '' (fuera de lo que el grupo ve, o el modo apagado).
function vistaEnemigaEstadoDe(col, fila){
  if(!vistaEnemigaDisponible()) return '';
  const k = nbPack(col, fila);
  if(!nieblaVista.has(k)) return '';
  return vistaEnemigaCalcular().vistas.has(k) ? 'ven' : 'no';
}
// Lo llama `dibujar` (js/05), antes de los tokens.
function vistaEnemigaDibujar(z){
  renderBotonVistaEnemiga();
  const on = vistaEnemigaActiva && vistaEnemigaDisponible();
  const c = on ? vistaEnemigaCalcular() : null;
  vistaEnemigaLeyenda(c);
  if(!c) return;
  const ven = [], no = [];
  nieblaVista.forEach(k => (c.vistas.has(k) ? ven : no).push(nbUnpack(k)));
  const camino = lista => { ctx.beginPath(); lista.forEach(h => { const p = hexCentro(h.col, h.fila); trazarHex(p.x, p.y); }); };
  vistaEnemigaNo = no;   // la gris va encima de los tokens: `vistaEnemigaGrisEncima`
  if(ven.length){
    camino(ven);
    ctx.fillStyle = 'rgba(225,35,35,.22)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,90,80,.55)'; ctx.lineWidth = 1.5 / z; ctx.stroke();
  }
}
let vistaEnemigaNo = [];
/* La gris, ENCIMA de los tokens (2026-12-18, dueño: «la niebla gris debería tapar al token de los propios, aún dejándola ver, para que sea muy claro
   que la niebla sí ocupa ese hex»): lo llama `dibujar` (js/05) después de los tokens. Semitransparente: el token se sigue viendo. Lo rojo queda abajo. */
function vistaEnemigaGrisEncima(z){
  if(!(vistaEnemigaActiva && vistaEnemigaDisponible()) || !vistaEnemigaNo.length) return;
  ctx.beginPath();
  vistaEnemigaNo.forEach(h => { const p = hexCentro(h.col, h.fila); trazarHex(p.x, p.y); });
  ctx.fillStyle = 'rgba(58,60,70,.6)'; ctx.fill();   // gris: los creeps no tienen niebla negra (dueño: «el GM ya sabe la forma del mapa»)
}
function vistaEnemigaLeyenda(c){   // 🗂 su explicación, en la columna de la derecha (js/179), abajo de su bolita
  avisoVista('vista-enemiga', !c ? null : c.cuantos
    ? {icono: '❔', titulo: 'Lo que ven los creeps que ves', color: '#e0453f',
      detalle: '<span class="ve-rojo">rojo</span>: te ven · <span class="ve-oscuro">gris</span>: fuera de su vista. Si llevás luz, te ven de más lejos; desde donde atacás quedás a su vista hasta que pase la ronda. Un creep que no ves no cuenta.'}
    : {icono: '❔', titulo: 'No ves ningún creep', detalle: 'No hay visión enemiga para mostrar.', color: '#e0453f'});
}
/* 🔘 (2026-12-18, dueño: «para los jugadores quiero que este botón de ver como creeps también sea un botón redondo en el lateral derecho que se
   enciende y se apaga, con el menú desplegándose con la explicación»): una bolita fija (`ve-boton`) arriba de la columna de avisos; prendida, abajo
   sale la explicación ya desplegada (un clic la achica). El 👹 cuadrado de arriba quedó escondido. */
function renderBotonVistaEnemiga(){
  const b = $('#btn-vista-enemiga');
  if(b && !b.hidden) b.hidden = true;
  const hay = vistaEnemigaDisponible();
  const act = hay && vistaEnemigaActiva;
  // 👀 (2026-12-22, dueño: «aparecen dos botones con el diablito que no termino de entender la diferencia»): el 👹 es solo la niebla de los creeps del GM.
  avisoVista('ve-boton', hay ? {icono: '👀', titulo: act ? 'Viendo dónde te ven los creeps' : 'Dónde te ven los creeps', color: '#e0453f', toggle: true, on: act,
    globo: act ? 'Dónde te ven los creeps, prendido: en rojo, lo que ven los que tenés a la vista — tocá para apagarlo'
      : 'Dónde te ven los creeps: en rojo lo que ven los creeps que tenés a la vista y en gris lo que está fuera de su vista — tocá para prenderlo',
    alAccion: () => alternarVistaEnemiga()} : null);
}
function alternarVistaEnemiga(prender){
  vistaEnemigaActiva = typeof prender === 'boolean' ? prender : !vistaEnemigaActiva;
  try{ localStorage.setItem('vista-enemiga', vistaEnemigaActiva ? '1' : ''); }catch(e){}
  if(typeof avisosAbiertos !== 'undefined'){ if(vistaEnemigaActiva) avisosAbiertos.add('vista-enemiga'); else avisosAbiertos.delete('vista-enemiga'); }   // la explicación, desplegada
  renderBotonVistaEnemiga();
  pedirDibujo();
}
if($('#btn-vista-enemiga')) $('#btn-vista-enemiga').onclick = () => alternarVistaEnemiga();
