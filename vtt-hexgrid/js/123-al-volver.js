// js/123-al-volver.js — ☥ Alguien volvió de la muerte: el mapa lo cuenta (2026-11-20).
//
// Dueño: «cuando un personaje muere y resucita, de cualquier forma, ya sea resurrección automática con un Pacto, con un Ankh, con la poción de Fénix, o
// que lo resuciten con un Revive. Al resucitar se le borran todos los estados alterados… Tanto los buenos como los malos».
//
// Los estados los saca UN solo lugar: Combatiente.volverLimpio (comun/combatiente.js), que llaman todas las formas de volver. Lo que se VE en el mapa
// pasa por UN solo lugar también, este:
//
//   ▶ resurreccionAnunciar({t | fichaId, nombre?, forma, sacados, de?})   (de: el token de quien usó el Revive, para el frasquito)
//       forma: 'llama' (la Llama de Fénix) | 'pacto' | 'ankh' | 'revive' (el ✚ del token, el ✚ de la pantalla roja o el consumible Revive)
//       sacados: [{nombre, polaridad}] — los estados que se le fueron al volver (puede venir vacío)
//
// Llega acá: un personaje, desde editarPersonajeMapa y bnRevisarVida (js/11) por resurreccionRevisarPj (cualquier camino que pase por FichaAcciones) y
// desde danioPj (js/10: el Pacto o la Llama que saltan con el golpe); un creep o una invocación, desde danioCreep (js/10), revivirToken (js/98) y
// revivirElegido (js/22).
// ✨ LAS ANIMACIONES DE RESURRECCIÓN SALEN DE ACÁ (js/125-resurreccion-fx.js, 2026-11-20): con el token y la forma, publica la animación para todas
// las pantallas. Después (cuando la animación terminó) cuenta los estados que se fueron: un toast en esta pantalla, la línea de la Mesa («☥ X volvió:
// se le fueron N estados (…)») y el Aviso al centro para el jugador dueño. Un creep oculto para los jugadores no deja línea en la Mesa.

function resurreccionTokenDe(fichaId){
  for(const x of tokens.values()) if(x && x.fichaId === fichaId) return x;
  return null;
}
function resurreccionAnunciar(o){
  try{
    o = o || {};
    const t = o.t || (o.fichaId ? resurreccionTokenDe(o.fichaId) : null);
    const fichaId = o.fichaId || (t && t.fichaId) || '';
    const base = String(fichaId).split(SEP_INVOCACION)[0];
    const f = typeof fichasPub !== 'undefined' && base ? fichasPub.get(base) : null;
    const esCreep = !!(t && t.tipo === 'creep');
    const nombre = o.nombre || (t ? nombreDe(t) : '') || (f && (f.nombre || (f.resumen && f.resumen.nombre))) || 'Tu personaje';
    const sacados = Array.isArray(o.sacados) ? o.sacados : [];
    // ✨ La animación de `o.forma` sobre `t` (js/125: Ankh, Fénix, Revive, Pacto), en todas las pantallas. `o.de`: el token de quien usó el Revive.
    let dura = 0;
    try{ if(t && typeof resuFxPublicar === 'function') dura = num(resuFxPublicar({a: resuFxIdDe(t), forma: o.forma, de: o.de || ''})); }catch(err){ console.error('Al volver (animación):', err); }
    if(!sacados.length) return;
    const txt = Combatiente.vueltaTxt(nombre, sacados);
    // Primero la animación; el toast, la línea de la Mesa y el cartel «Volviste…», cuando terminó.
    const contar = () => { try{
      toast(txt);
      const escondido = esCreep && t && (t.oculto || (typeof enSigilo === 'function' && enSigilo(t)));
      if(!escondido){ try{ mesaLinea(txt, 'recordatorio'); }catch(e){} }
      if(esCreep) return;
      const duenoUid = (f && f.duenoUid) || (t && t.duenoUid) || '';
      try{ momentoAbrir({tipo: 'buff', icono: '☥', titulo: `${nombre} volvió: se le fueron los estados`, resultado: txt, estado: 'listo',
        datos: {...(duenoUid ? {paraUid: duenoUid} : {}), aviso: true, boton: 'Entendido', tituloAviso: 'Volviste: se te fueron los estados', textoAviso: Combatiente.vueltaAviso(sacados)}}); }catch(e){}
    }catch(err){ console.error('Al volver:', err); } };
    // (si la animación espera el «Aceptar» del cartel en esta pantalla, js/148, el aviso espera a que termine: 40 s como mucho)
    const luego = (n) => { if(n < 160 && typeof resuFxOcupado === 'function' && resuFxOcupado()) setTimeout(() => luego(n + 1), 250); else contar(); };
    if(dura > 0) setTimeout(() => luego(0), dura + 350); else contar();
  }catch(err){ console.error('Al volver:', err); }
}
// Un personaje que el mapa acaba de cambiar (js/11): si en ese cambio volvió de la muerte, lo cuenta. Una sola vez (vueltaTomar la olvida).
function resurreccionRevisarPj(fichaId, S){
  const v = S ? Combatiente.vueltaTomar(S) : null;
  if(!v) return;
  resurreccionAnunciar({fichaId, nombre: ((S.meta && S.meta.nombre) || '').trim(), forma: v.forma, sacados: v.sacados});
}

/* ---------- ☠ Alguien cayó (la vida a 0): se le fueron los estados, y el mapa lo cuenta (2026-11-28, dueño: «que cuando mueran se le borren los estados
   alterados») ----------
   Los estados los saca UN solo lugar: Combatiente.caerLimpio (comun/combatiente.js), con el mismo criterio que al volver (`quedaAlVolver`: queda lo del
   equipo, lo de las pasivas, la Llama de Fénix sin usar, Vuela, Armadura rota, Desarmado, la Bronca, los Toques de carga…; el Pacto y el Ankh del cinturón
   no son estados). Lo llaman FichaAcciones.revisarMuerte (un personaje que queda inconsciente, y sus invocaciones en 0: caerInvLimpio), modificarCreep
   (js/09, caerSiCayo) y los golpes y la vida a mano de una invocación (danioInv js/10, cambiarVidaPj js/09). Lo que se VE pasa por acá:

   ▶ caidaAnunciar({t | fichaId, nombre?, sacados, demora?})
       un toast en esta pantalla, la línea de la Mesa («💀 X cayó: se le fueron N estados (…)») y el Aviso al centro para el jugador dueño (un personaje o
       una invocación). Un creep que los jugadores no conocen (oculto, sin ver todavía o en Sigilo al caer) no deja línea en la Mesa: solo el toast del GM.
   ▶ caidaRevisarPj(fichaId, S): después de cambiar a un personaje (editarPersonajeMapa, bnRevisarVida, js/11), cuenta lo que se le fue a él y a cada
       invocación suya (Combatiente.caidaTomar: una sola vez). */
function caidaAnunciar(o){
  try{
    o = o || {};
    const sacados = Array.isArray(o.sacados) ? o.sacados : [];
    if(!sacados.length) return;
    const t = o.t || (o.fichaId ? resurreccionTokenDe(o.fichaId) : null);
    const fichaId = o.fichaId || (t && t.fichaId) || '';
    const esCreep = !!(t ? t.tipo === 'creep' : o.creep);
    const esInv = !esCreep && String(fichaId).includes(SEP_INVOCACION);
    const base = String(fichaId).split(SEP_INVOCACION)[0];
    const f = !esCreep && typeof fichasPub !== 'undefined' && base ? fichasPub.get(base) : null;
    const nombre = o.nombre || (t ? nombreDe(t) : '') || (f && (f.nombre || (f.resumen && f.resumen.nombre))) || (esCreep ? 'Un creep' : 'Tu personaje');
    const txt = Combatiente.caidaTxt(nombre, sacados);
    if(!txt) return;
    setTimeout(() => { try{
      toast(txt);
      if(esCreep){
        const publico = !!t && !t.oculto && (typeof creepConocido !== 'function' || creepConocido(t)) && !(typeof enSigilo === 'function' && enSigilo(t));
        if(publico){ try{ mesaLinea(txt, 'recordatorio'); }catch(e){} }
        return;
      }
      try{ mesaLinea(txt, 'recordatorio'); }catch(e){}
      const duenoUid = (f && f.duenoUid) || (t && t.duenoUid) || '';
      try{ momentoAbrir({tipo: 'buff', icono: '💀', titulo: `${nombre} cayó: se le fueron los estados`, resultado: txt, estado: 'listo',
        datos: {...(duenoUid ? {paraUid: duenoUid} : {}), aviso: true, boton: 'Entendido', tituloAviso: esInv ? `${nombre} cayó: se le fueron los estados` : 'Caíste: se te fueron los estados',
          textoAviso: Combatiente.caidaAviso(sacados, esInv)}}); }catch(e){}
    }catch(err){ console.error('Al caer:', err); } }, num(o.demora) || 0);   // `demora`: después de la línea del golpe (danioPj / danioInv)
  }catch(err){ console.error('Al caer:', err); }
}
function caidaRevisarPj(fichaId, S){
  if(!S) return;
  const nombre = ((S.meta && S.meta.nombre) || '').trim();
  const pj = Combatiente.caidaTomar(S);
  if(pj) caidaAnunciar({fichaId, nombre, sacados: pj});
  (S.invocaciones || []).forEach(inv => {
    const s = inv && Combatiente.caidaTomar(inv);
    if(s) caidaAnunciar({fichaId: `${fichaId}${SEP_INVOCACION}${inv.id}`, nombre: String(inv.nombre || '').trim(), sacados: s});
  });
}
