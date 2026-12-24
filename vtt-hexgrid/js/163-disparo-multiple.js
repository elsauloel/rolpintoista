/* ---------- 🏹 Disparo múltiple (Shooter, P469, dueño 2026-12-13: «el disparo múltiple hay que programarlo y en nivel 2 mismo costo») ----------
   Un disparo con un arma a distancia que se abre en abanico: se elige al primer rival (dentro del alcance del arma) y, dentro de un cono hacia él
   (60° para cada lado, `MULTIPLE_CONO`), hasta N rivales más (`ataque.multiple`: 2 en nivel 1, 3 en nivel 2). Cada uno es un disparo común: su
   propia tirada de PdG, su defensa, crítico y los efectos del arma (como un golpe del Barrido: dueloElegirObjetivoMapa con `barridoObjetivo`,
   js/108 barridoUnGolpe), de a uno. Lo cobrado por la habilidad (2 SP y el No2 de un disparo) va con el primero; cada rival de más después del
   primero de más suma 2 SP, que se descuentan al elegirlo (a un personaje, de su ficha; a otro, un recordatorio en la Mesa). */
const MULTIPLE_CONO = Math.PI / 3;   // 60° para cada lado de la línea hacia el primero

// Los rivales a la vista dentro del alcance (los mismos filtros que el giro del Barrido, sin el «al lado»).
function multipleRivales(yo, mio, alcance){
  const propio = t => t.fichaId === yo.ref && t.tipo === yo.tipo;
  return [...tokens.entries()].map(([id, t]) => ({...t, id}))
    .filter(t => !propio(t) && (!t.oculto || soyGM) && !t.bajoTierra && !etereoDe(t) && !(typeof tapadoPorNiebla === 'function' && sinOjo(() => tapadoPorNiebla(t))))
    .filter(t => !tokenFueraDeCombate(t.id) && dueloEsRival(yo, t) && !sueltoNoAtacable(t))
    .filter(t => !(typeof escondidoParaMi === 'function' && escondidoParaMi(t)))
    .filter(t => { const d = distanciaHex(mio, t); return d >= 1 && d <= alcance; });
}
// ¿Está `t` dentro del cono que va de `mio` hacia `primero`?
function multipleEnCono(mio, primero, t){
  const a0 = barridoAngulo(mio, primero), a = barridoAngulo(mio, t);
  let d = Math.abs(a - a0) % (2 * Math.PI);
  if(d > Math.PI) d = 2 * Math.PI - d;
  return d <= MULTIPLE_CONO + 1e-6;
}
function multipleIniciar(msg0){
  const msg = {...msg0}, yo = msg.yo, ataque = msg.ataque, nombre = String(ataque.habNombre || 'Disparo múltiple');
  const tope = Math.max(1, Math.round(num(ataque.multiple)) || 1);
  cerrarBotonera();
  seleccion = null; hudCerrar(); pedirDibujo();
  const mio = [...tokens.entries()].map(([id, t]) => ({...t, id})).find(t => t.fichaId === yo.ref && t.tipo === yo.tipo);
  if(!mio){ toast(`${nombre}: no encontré tu token en este mapa`); barridoCancelado(msg); return; }
  let alcance = Math.round(num(ataque.alcance));
  if(!(alcance > 0)){ try{ alcance = Math.round(num(rangoDeToken(mio).rng)); }catch(e){} }
  alcance = Math.max(1, alcance || 1);
  const rivales = multipleRivales(yo, mio, alcance);
  if(!rivales.length){ toast(`🏹 ${nombre}: no hay rivales a la vista dentro de tu alcance (${alcance})`); barridoCancelado(msg); return; }
  const elegidos = [];
  const terminar = () => { objetivosResaltados = null; pedirDibujo(); };
  const pedirPrimero = () => {
    objetivosResaltados = new Set(rivales.map(t => t.id)); pedirDibujo();
    elegirDestino(h => {
      const t = rivales.find(x => x.col === h.col && x.fila === h.fila);
      if(!t){ toast(`🏹 ${nombre}: elegí a uno de los rivales que brillan`); pedirPrimero(); return; }
      elegidos.push(t);
      pedirOtro();
    }, `<b>🏹 ${esc(nombre)}: elegí al primer rival</b> <span>brillan los que tenés a tiro (alcance ${alcance}) · Esc o clic derecho cancelan</span>`,
    true, () => { terminar(); barridoCancelado(msg); });
  };
  const pedirOtro = () => {
    const cono = rivales.filter(t => !elegidos.some(x => x.id === t.id) && multipleEnCono(mio, elegidos[0], t));
    if(elegidos.length > tope || !cono.length){ terminar(); multipleCorrer(msg, mio, elegidos); return; }
    objetivosResaltados = new Set(cono.map(t => t.id)); pedirDibujo();
    const n = elegidos.length;   // los de más elegidos hasta ahora + 1
    const costo = n >= 2 ? ' (+2 SP)' : '';
    elegirDestino(h => {
      const t = cono.find(x => x.col === h.col && x.fila === h.fila);
      if(!t){ toast(`🏹 ${nombre}: elegí a uno de los que brillan, dentro del cono`); pedirOtro(); return; }
      elegidos.push(t);
      pedirOtro();
    }, `<b>🏹 ${esc(nombre)}: rival de más ${n} de ${tope}${costo}</b> <span>brillan los que están en el cono hacia ${esc(nombreDe(elegidos[0]))} · Esc o clic derecho: disparar así</span>`,
    true, () => { terminar(); multipleCorrer(msg, mio, elegidos); });
  };
  pedirPrimero();
}
// Los 2 SP de cada rival de más después del primero (el primero ya lo cobró la habilidad).
async function multipleCobrar(yo, sp, nombre){
  if(!(sp > 0)) return;
  if(yo.tipo === 'pj' && yo.ref && !String(yo.ref).includes(SEP_INVOCACION) && typeof editarPersonajeMapa === 'function'){
    try{ await editarPersonajeMapa(yo.ref, S => { S.spGastado = num(S.spGastado) + sp; return true; }); mesaLinea(`🏹 ${yo.nombre || 'Alguien'}: ${nombre}, −${sp} SP por los rivales de más`, 'recordatorio'); return; }
    catch(err){ console.error('Disparo múltiple: no se pudo cobrar el SP', err); }
  }
  mesaLinea(`🏹 ${yo.nombre || 'Alguien'}: ${nombre}, descontale ${sp} SP a mano (rivales de más)`, 'recordatorio');
}
async function multipleCorrer(msg, mio, elegidos){
  const yo = msg.yo, ataque = msg.ataque, nombre = String(ataque.habNombre || 'Disparo múltiple'), quien = yo.nombre || nombreDe(mio);
  if(!elegidos.length){ barridoCancelado(msg); return; }
  const deMas = elegidos.length - 1;
  if(deMas >= 2) await multipleCobrar(yo, 2 * (deMas - 1), nombre);
  mesaLinea(`🏹 ${quien}: ${nombre} — ${elegidos.map(t => nombreDe(t)).join(', ')}${deMas ? '' : ' (sin rivales de más)'}`, 'recordatorio');
  for(let i = 0; i < elegidos.length; i++){
    const id = elegidos[i].id;
    if(!tokens.get(id) || tokenFueraDeCombate(id)){ mesaLinea(`🏹 ${nombre}: ${nombreDe(elegidos[i])} ya no está — sigue con el próximo`, 'recordatorio'); continue; }
    // (sin `multiple`: cada golpe es un disparo común; los dados del Aguante, solo al primero)
    const atq = {...(i === 0 ? ataque : barridoSinAguante(ataque)), multiple: 0};
    const r = await barridoUnGolpe({...msg, ataque: atq}, atq, id, null);
    if(r === 'cancelado'){
      const quedan = elegidos.length - i - 1;
      mesaLinea(`✖ Se canceló ${nombre}${quedan ? ` (no le llega a ${quedan === 1 ? 'el que faltaba' : `los ${quedan} que faltaban`})` : ''}`, 'recordatorio');
      return;
    }
    if(i < elegidos.length - 1) await new Promise(res => setTimeout(res, BARRIDO_PAUSA_MS));
  }
}
