// js/76-dash.js — 💨 El Dash (2026-10-26, dueño; el del Asalto y su versión de creep, Choque liviano).
// Se elige hacia dónde (una de las 6 direcciones, con un clic hacia ese lado) y avanza `casillas` (3) en línea recta, gratis y sin ataques de
// oportunidad. Puede atravesar a UN rival: entonces avanza una casilla más y le pega al pasar (el duelo, con el ataque de la habilidad). Lo frenan los
// Sólidos, las paredes y un segundo token; nunca termina encima de nadie. Si el rival para el golpe con Parry (o lo bloquea), el Dash se corta: se queda
// en la casilla de antes del rival (dueño: «lo que se interrumpe es el movimiento»). El ataque cobra sus No2 solo si hay ataque (quien lo usa: `atacar`).
// Lo usan las Acciones de un creep (js/12, `ui.dash`) y la Botonera de un personaje (js/11, el mensaje 'dash-habilidad').
const dashPendientes = new Map();   // id del token que hace el Dash → {rivalId, fin, nombre}

// 💀 Por encima de un caído (0 de vida) se pasa sin pegarle y sin contarlo como uno de los que puede atravesar; ocupa una de las casillas que avanza y no se
// termina encima (N19, dueño, 2026-12-23). `queda`: donde se queda si ese rival lo para (la última casilla libre: `antes` puede ser la de un caído).
// El camino en la dirección `dir` (de VECINO_LADO): → {celdas, rival: [id, t] | null, antes, fin, rivales: [{id, t, antes, queda}]}.
// `maxRivales` (⬆ nivel 2, P466, 2026-12-12): cuántos rivales puede atravesar (1 de fábrica; el Dash de nivel 2, 2). Cada uno suma una casilla.
function dashCamino(origen, dir, casillas, tYo, maxRivales){
  const c0 = hexACubo(origen), maxR = Math.max(1, Math.round(num(maxRivales)) || 1);
  let q = c0.q, r = c0.r, max = casillas, prev = {col: origen.col, fila: origen.fila}, fin = {...prev};
  const celdas = [], rivales = [];
  let libre = true;   // ¿hubo una casilla donde pararse desde el último rival?
  for(let i = 0; i < max && i < 10; i++){
    q += dir[0]; r += dir[1];
    const c = {col: cuboACol(q, r), fila: cuboAFila(q, r)};
    if(elementoSolidoEn(c.col, c.fila) || (typeof paredCorta === 'function' && paredCorta(prev, c))) break;
    const ahi = [...tokens.entries()].filter(([, x]) => x !== tYo && x.col === c.col && x.fila === c.fila && !x.bajoTierra);
    const ocup = ahi.find(([xid]) => !tokenFueraDeCombate(xid));
    if(ocup){
      const [xid, x] = ocup;
      // atraviesa a uno: una casilla más (antes de él tiene que haber una casilla libre, no otro rival pegado)
      if(rivales.length < maxR && libre && dueloEsRival(tYo, x)){ rivales.push({id: xid, t: x, antes: {...prev}, queda: {...fin}, celda: c}); max++; celdas.push(c); prev = c; libre = false; continue; }
      break;
    }
    celdas.push(c); prev = c;
    if(!ahi.length){ fin = {...c}; libre = true; }   // (💀 sobre un caído se pasa, no se queda)
  }
  while(celdas.length && !mismoHex(celdas[celdas.length - 1], fin) && !(rivales.length && celdas[celdas.length - 1] === rivales[rivales.length - 1].celda)) celdas.pop();   // los caídos del final: hasta ahí no llega
  const r0 = rivales[0];
  return {celdas, rival: r0 ? [r0.id, r0.t] : null, antes: r0 ? r0.antes : null, fin, rivales};
}
function dashMover(id, c){
  if(typeof quietoMarcar === 'function') quietoMarcar(id);   // 💍 el Dash es moverse (js/126)
  return coleccionTokens().doc(id).update({col: c.col, fila: c.fila, ruta: firebase.firestore.FieldValue.delete()});
}
// o = {nombre, casillas, atacar(rivalId) → Promise<bool> (lanzó el duelo), alTerminar() (sin ataque o cancelado: reabrir la ventana)}. Pide la dirección con un clic.
function dashEjecutar(tokenId, o){
  const t = tokens.get(tokenId);
  if(!t){ toast(`${o.nombre || 'Dash'}: no hay token en este mapa`); return; }
  const casillas = Math.max(1, Math.round(num(o.casillas)) || 3);
  elegirDestino(async h => {
    const t1 = tokens.get(tokenId);
    if(!t1) return;
    // La dirección: el vecino que más se acerca a la casilla tocada.
    const dir = VECINO_LADO.map(d => { const c = hexACubo(t1); return {d, n: {col: cuboACol(c.q + d[0], c.r + d[1]), fila: cuboAFila(c.q + d[0], c.r + d[1])}}; })
      .sort((a, b) => distanciaHex(a.n, h) - distanciaHex(b.n, h))[0].d;
    const cam = dashCamino({col: t1.col, fila: t1.fila}, dir, casillas, t1, o.rivales);
    const nom = nombreDe(t1);
    const fin = () => { if(typeof o.alTerminar === 'function') o.alTerminar(); };
    if(!cam.celdas.length){ toast(`💨 ${o.nombre || 'Dash'}: no hay lugar para avanzar hacia ese lado`); fin(); return; }
    if(typeof oporNegadaAvisar === 'function') oporNegadaAvisar(t1, tokenId, [{col: t1.col, fila: t1.fila}, ...cam.celdas], o.nombre || 'Dash', cam.rival ? cam.rival[0] : '');   // 💨 sin oportunidad: el aviso (js/17)
    try{
      if(cam.rival){
        const p = {cola: cam.rivales, i: 0, fin: cam.fin, nombre: o.nombre || 'Dash', atacar: o.atacar, alTerminar: fin};
        const nombres = cam.rivales.map(x => nombreDe(x.t)).join(' y a ');
        mesaLinea(`💨 ${nom} hace ${o.nombre || 'Dash'}: atraviesa a ${nombres} y le${cam.rivales.length > 1 ? 's' : ''} pega al pasar (si lo para${cam.rivales.length > 1 ? 'n' : ''} con Parry, se frena ahí).`, 'recordatorio');
        await dashSiguiente(tokenId, p);
      }else{
        await dashMover(tokenId, cam.fin);
        mesaLinea(`💨 ${nom} hace ${o.nombre || 'Dash'}: avanza ${cam.celdas.length} casilla${cam.celdas.length === 1 ? '' : 's'} en línea recta.`, 'recordatorio');
        fin();
      }
    }catch(err){ console.error('Dash:', err); toast(`💨 ${o.nombre || 'Dash'}: no se pudo mover el token — movelo a mano`); fin(); }
  }, `<b>💨 ${esc(o.nombre || 'Dash')}: tocá hacia dónde avanza</b> <span>una casilla hacia ese lado (las 6 direcciones) · ${casillas} en línea recta; atraviesa a un rival y le pega · Esc o clic derecho cancelan</span>`, true, () => { if(typeof o.alTerminar === 'function') o.alTerminar(); });
}
// El rival que toca en la cola del Dash (p.cola[p.i]): se pone en la casilla de antes de él y le pega. Si el ataque no sale, sigue hasta el final.
async function dashSiguiente(tokenId, p){
  const rv = p.cola[p.i], t = tokens.get(tokenId);
  if(!rv || !t){ dashPendientes.delete(tokenId); return; }
  if(rv.antes && (rv.antes.col !== t.col || rv.antes.fila !== t.fila)) await dashMover(tokenId, rv.antes);
  dashPendientes.set(tokenId, {...p, rivalId: rv.id});
  const ok = await p.atacar(rv.id).catch(err => { console.error('Dash: no se pudo atacar', err); return false; });
  if(!ok){ dashPendientes.delete(tokenId); await dashMover(tokenId, p.fin); if(typeof p.alTerminar === 'function') p.alTerminar(); }
}
// Cuando el duelo del Dash se resuelve (el gancho `disparoResuelto`, js/14): si lo paró con Parry (o lo bloqueó), se queda; si no, sigue hasta el final.
function dashResuelto(d){
  const id = d && d.atacante && d.atacante.tokenId, p = id && dashPendientes.get(id);
  if(!p) return;
  // Solo el duelo del Dash (2026-10-26, visto en el mapa: un Dash cancelado quedaba pendiente y el próximo Degollar de ese creep contra el mismo
  // rival lo hacía saltar al final del camino). Otro ataque de quien lo tenía pendiente lo descarta.
  if(!d.defensor || d.defensor.tokenId !== p.rivalId || (d.ataque && d.ataque.habNombre && d.ataque.habNombre !== p.nombre) || (!d.ataque || !d.ataque.habNombre)){ dashPendientes.delete(id); return; }
  dashPendientes.delete(id);
  const paro = d.resultado === 'bloqueado' || d.resultado === 'mitad' || !!(d.defensa && /parry/.test(String(d.defensa.modo || '')) && d.contacto && d.contacto.gana === 'defensor');
  const t = tokens.get(id), nom = t ? nombreDe(t) : (d.atacante.nombre || 'Alguien');
  if(paro){
    const rv = p.cola && p.cola[p.i];
    if(rv && rv.queda && !mismoHex(rv.queda, rv.antes)) dashMover(id, rv.queda).catch(err => console.error('Dash:', err));   // 💀 lo paró parado sobre un caído: vuelve a la casilla libre
    mesaLinea(`💨 ${p.nombre}: ${d.defensor.nombre} lo paró — ${nom} se queda antes de pasarlo.`, 'recordatorio'); return;
  }
  if(p.cola && p.i + 1 < p.cola.length){   // ⬆ nivel 2: hay otro rival más adelante
    mesaLinea(`💨 ${p.nombre}: ${nom} pasa a ${d.defensor.nombre} y sigue hacia ${nombreDe(p.cola[p.i + 1].t)}.`, 'recordatorio');
    dashSiguiente(id, {...p, i: p.i + 1}).catch(err => { console.error('Dash:', err); toast(`💨 ${p.nombre}: no se pudo seguir — movelo a mano`); });
    return;
  }
  dashMover(id, p.fin).then(() => mesaLinea(`💨 ${p.nombre}: ${nom} pasa de largo y termina detrás de ${d.defensor.nombre}.`, 'recordatorio'))
    .catch(err => { console.error('Dash:', err); toast(`💨 ${p.nombre}: no se pudo terminar el movimiento — movelo a mano`); });
}
