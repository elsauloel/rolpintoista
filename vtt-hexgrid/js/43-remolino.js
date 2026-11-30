/* 🌀 REMOLINO (Warrior, 2026-10-13, dueño; docs/clases-borrador.md). Una onda con tu arma alrededor tuyo (como Daño en área del Tanque, pero
   sin dodge roll) con un paso de más: antes de pegar elegís si te movés 1 casilla, gratis, y el giro alcanza a los que estaban al lado de la
   casilla de salida y de la de llegada (a cada uno una vez). Clic en tu propia casilla = girás sin moverte. La casilla tiene que estar al lado,
   libre (sin un Sólido, una pared ni otro token); si no sirve, girás sin moverte (los costos ya se pagaron). El paso no cobra No2 ni pregunta
   la oportunidad (es parte del ataque); las trampas y zonas de la casilla de llegada no se disparan solas (a mano). Desde el 2026-11-30 (P330) cuenta
   como moverse: con un bono de «quieto» activo avisa antes del paso y, si sigue, lo pierde. */
// ¿Sirve esa casilla para el paso? Al lado, sin un Sólido, sin una pared en el medio y sin otro token.
function ondaGiroCasillaSirve(mio, salida, c){
  if(!c || distanciaHex(salida, c) !== 1 || solidosSet().has(nbPack(c.col, c.fila))) return false;
  if(typeof paredCorta === 'function' && paredCorta(salida, c)) return false;
  return ![...tokens.values()].some(t => t !== mio && t.col === c.col && t.fila === c.fila);
}
// Las casillas a las que puede dar el paso (para saber a quién alcanza el giro antes de elegir: js/108, P405).
function ondaGiroPasos(mio){
  const salida = {col: mio.col, fila: mio.fila};
  return vecinosDeCelda(salida).filter(c => ondaGiroCasillaSirve(mio, salida, c));
}
/* `antesDeMover(c)` (opcional, el Remolino del Barrido: js/108, P405): se llama con la casilla elegida ANTES de moverse; si devuelve false, no se
   mueve ni gira (se encarga de cancelar quien lo pasó). */
function ondaConGiro(mio, hab, lanzar, antesDeMover){
  const id = ([...tokens.entries()].find(([, t]) => t === mio) || [])[0];
  const salida = {col: mio.col, fila: mio.fila};
  elegirDestino(async c => {
    if(!c || (c.col === salida.col && c.fila === salida.fila)){ lanzar({col: salida.col, fila: salida.fila}); return; }
    if(!ondaGiroCasillaSirve(mio, salida, c)){
      toast(`${hab.nombre || 'Remolino'}: esa casilla no sirve (tiene que estar al lado y libre) — girás sin moverte`);
      lanzar({col: salida.col, fila: salida.fila});
      return;
    }
    if(antesDeMover){
      let sigue = false;
      try{ sigue = await antesDeMover(c); }catch(err){ console.error('Remolino: antes de moverse', err); }
      if(!sigue) return;
    }
    /* 🎯 P330 (dueño, 2026-11-24; 2026-11-30): el paso gratis cuenta como moverse. Con Puntería certera, Foco o una Apuntada activos, «Si te movés,
       lo perdés» ANTES de dar el paso (después del «¿Querés ejecutarlo igual?» de arriba, si salió: nunca los dos a la vez). Cancelar = girás sin
       moverte (lo cobrado ya se pagó); «Moverme igual» = se mueve y lo pierde (queda anotado que se movió, como al caminar). */
    if(id && typeof quietoAvisoAntes === 'function'){
      let mueve = true;
      try{ mueve = await quietoAvisoAntes(id); }catch(err){ console.error('Remolino: el aviso del bono de quieto', err); }
      if(!mueve){
        toast(`${hab.nombre || 'Remolino'}: no te movés — girás desde tu casilla`);
        lanzar({col: salida.col, fila: salida.fila});
        return;
      }
    }
    try{
      mio.col = c.col; mio.fila = c.fila;
      if(id) estelas.delete(id);
      pedirDibujo();
      if(id) await coleccionTokens().doc(id).update({col: c.col, fila: c.fila, ruta: firebase.firestore.FieldValue.delete()});
      if(id && typeof marcarMovido === 'function') marcarMovido(id);   // 🎯 P330: el paso cuenta como moverse (apaga Apuntada, Puntería certera y Foco)
      mesaLinea(`🌀 ${nombreDe(mio)} se mueve una casilla en el ${hab.nombre || 'Remolino'} y alcanza a los de las dos posiciones`, 'recordatorio');
    }catch(err){
      console.error('No se pudo mover en el Remolino:', err);
      mio.col = salida.col; mio.fila = salida.fila; pedirDibujo();
      toast('No se pudo mover el token: girás sin moverte');
      lanzar({col: salida.col, fila: salida.fila});
      return;
    }
    lanzar({col: c.col, fila: c.fila, otro: salida});
  }, `<b>🌀 ${esc(hab.nombre || 'Remolino')}: ¿te movés en el giro?</b> <span>clic en una casilla al lado (gratis: le pegás a los de las dos posiciones) · clic en tu casilla para girar sin moverte</span>`, true,
  () => lanzar({col: salida.col, fila: salida.fila}), {lista: [salida, ...ondaGiroPasos(mio)]});   // Esc: gira sin moverse (ya pagó)   // 🟦 (js/144)
}
