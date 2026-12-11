// js/142-volver-en-zona.js — ☥ Volver a la vida adentro de una zona cuenta como entrar (cola 2026-11-29, dueño; P388 → P401).
//
// Dueño (2026-11-28): «si alguien revive en una zona, es como si entrara a esa zona. Así que cualquier zona que se triggerea al entrar, también se
// triggerea cuando alguien revive en esa zona». Y al aprobarla (2026-11-29): «hay que contemplar que cuando alguien revive queda titilando, así que los
// efectos negativos no lo afectan… si alguien resucita y está parado en un muro de fuego, le aparece la notificación invulnerable».
//
// Una sola regla, para cualquier forma de volver (Ankh, Llama de Fénix, Pacto, ✚ Revivir, el Revive, la vida subida a mano, GM Tools…): cada pantalla
// mira cada medio segundo quién está fuera de combate (`tokenFueraDeCombate`, el criterio común de caído, js/98). Al que pasa de caído a vivo, la
// pantalla que resuelve sus zonas (`zonaResuelvoYo`: un creep, el GM; un personaje o una invocación, quien tiene 🎮 el control o su dueño) le revisa
// las zonas donde está parado con la MISMA lógica de entrar desde afuera (`zonaRevisarToken` sin casilla de salida: ZonaDetalle.entraDesdeAfuera
// cuenta como entrar), una vez, cuando terminó la animación de la resurrección (js/125) y se cerró el aviso al centro («… vuelve a pie»). Lo que pega en el Mantenimiento o al empezar el turno sigue
// igual. Como al volver queda Titilando, lo malo de la zona no le hace nada y sale el cartel «INVULNERABLE» (zonaInvulnerableFrena, js/08); lo bueno
// (un estado bueno de una zona amiga) le entra.
// Al cargar la página no cuenta nada: quien ya estaba vivo la primera vez que se lo ve no «volvió» (ZonaDetalle.volvieron).

let volverZonaAntes = null;                 // {tokenId: true si estaba fuera de combate} de la vuelta anterior
const volverZonaEsperando = new Set();      // los que esperan a que termine su animación
const VOLVER_ZONA_ESPERA_MS = 1500, VOLVER_ZONA_TOPE_MS = 30000, VOLVER_ZONA_QUIETO_MS = 1500;

function volverZonaFoto(){
  const f = {};
  tokens.forEach((t, id) => { if(t && t.fichaId) f[id] = !!tokenFueraDeCombate(t); });
  return f;
}
function volverZonaRevisar(){
  if(typeof fbUsuario === 'undefined' || !fbUsuario || typeof tokens === 'undefined') return;
  const ahora = volverZonaFoto();
  const ids = ZonaDetalle.volvieron(volverZonaAntes, ahora);
  volverZonaAntes = ahora;
  ids.forEach(volverZonaEntrar);
}
function volverZonaEntrar(id){
  if(volverZonaEsperando.has(id)) return;
  volverZonaEsperando.add(id);
  const t0 = performance.now();
  let quieto = 0;
  const paso = () => {
    const t = tokens.get(id);
    if(!t || tokenFueraDeCombate(t)){ volverZonaEsperando.delete(id); return; }
    // ✨ Primero la animación de la resurrección (js/125) y el aviso al centro («… vuelve a pie», que taparía el token y el cartel); la zona, cuando
    // terminó todo eso (como mucho VOLVER_ZONA_TOPE_MS).
    // El aviso llega un momento después de la animación: hace falta que esté todo quieto VOLVER_ZONA_QUIETO_MS seguidos.
    const ocupado = (typeof resuFxOcupado === 'function' && resuFxOcupado()) || (typeof AvisoCombate !== 'undefined' && AvisoCombate.abierto && AvisoCombate.abierto())
      || [...document.querySelectorAll('.aviso-combate-fondo')].some(x => x.getClientRects().length);
    if(ocupado) quieto = 0; else if(!quieto) quieto = performance.now();
    if((ocupado || performance.now() - quieto < VOLVER_ZONA_QUIETO_MS) && performance.now() - t0 < VOLVER_ZONA_TOPE_MS){ setTimeout(paso, 300); return; }
    volverZonaEsperando.delete(id);
    if(!zonaResuelvoYo(t)) return;
    try{ zonaRevisarToken(t, false, false, false, null); }catch(err){ console.error('Volver en una zona:', err); }
  };
  setTimeout(paso, VOLVER_ZONA_ESPERA_MS);
}
setInterval(() => { try{ volverZonaRevisar(); }catch(err){ console.error('Volver en una zona:', err); } }, 500);
