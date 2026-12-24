/* 🙈 Ceguera borrosa (2026-12-17, dueño: «un jugador que se ve afectado por ceguera comparte la visión de todos, pero por fuera de los dos
   casilleros donde puede ver efectivamente, lo demás se ve como blureado»). Solo en la pantalla del jugador dueño de un personaje ciego: una capa
   encima del lienzo (debajo de los carteles y botones del mapa) que desenfoca todo menos un círculo de 2 casillas alrededor de su token. El GM no la
   ve (ni con «Ver como jugador»). Las reglas de la Ceguera no cambian (comun/combatiente.js, js/03 ciegoDe): esto es solo cómo se ve.
   Se pone al día después de cada dibujo del mapa (envuelve a dibujar): sigue al token y al zoom; con nada que mostrar, la capa no está. */
const CIEGO_BORROSO = {px: 5, oscuro: 0.18, borde: 0.45};   // desenfoque (px de pantalla), velo oscuro, borde suave (en casillas)
let ciegoVelo = null, ciegoVeloFirma = '';

// El token propio ciego (un personaje del jugador, no una invocación) en el mapa que se está viendo; null si no hay.
function ciegoTokenPropio(){
  if(soyGM || !fbUsuario) return null;
  for(const t of tokens.values()){
    if(t.tipo === 'pj' && t.duenoUid === fbUsuario.uid && !String(t.fichaId || '').includes(SEP_INVOCACION) && ciegoDe(t)) return t;
  }
  return null;
}

function ciegoVeloActualizar(){
  const t = ciegoTokenPropio();
  if(!t){
    if(ciegoVelo){ ciegoVelo.remove(); ciegoVelo = null; ciegoVeloFirma = ''; }
    return;
  }
  if(!ciegoVelo){
    ciegoVelo = document.createElement('div');
    ciegoVelo.id = 'ciego-velo';
    ciegoVelo.title = '';
    ciegoVelo.style.cssText = `position:absolute;inset:0;pointer-events:none;background:rgba(10,8,12,${CIEGO_BORROSO.oscuro});`
      + `backdrop-filter:blur(${CIEGO_BORROSO.px}px);-webkit-backdrop-filter:blur(${CIEGO_BORROSO.px}px)`;
    lienzo.insertAdjacentElement('afterend', ciegoVelo);   // justo encima del lienzo: lo que viene después (carteles, botones) queda nítido
  }
  const c = hexCentro(t.col, t.fila), z = vista.zoom || 1;
  const x = Math.round(vista.x + c.x * z), y = Math.round(vista.y + c.y * z);
  const paso = SQ3 * HEX * z;   // de centro a centro de dos casillas vecinas
  const r = Math.round((Combatiente.CEGUERA_VISION + 0.5) * paso), b = Math.max(4, Math.round(CIEGO_BORROSO.borde * paso));
  const firma = [x, y, r, b].join(',');
  if(firma === ciegoVeloFirma) return;
  ciegoVeloFirma = firma;
  const m = `radial-gradient(circle at ${x}px ${y}px, transparent ${r}px, #000 ${r + b}px)`;
  ciegoVelo.style.maskImage = m;
  ciegoVelo.style.webkitMaskImage = m;
}

// Después de cada dibujo del mapa (pedirDibujo llama a dibujar por su nombre).
{
  const dibujarSinVelo = dibujar;
  dibujar = function(){
    const r = dibujarSinVelo.apply(this, arguments);
    try{ ciegoVeloActualizar(); }catch(err){ console.error(err); }
    return r;
  };
}
