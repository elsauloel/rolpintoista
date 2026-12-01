/* ---------- 🔮 Telekinesis (Mago, auditada por el dueño el 2026-12-01, P438) ----------
   Etapa 1: el arrebato y el arma flotando. El duelo de la habilidad (Efecto especial contra Fuerza) trae el efecto {nombre: 'Desarmado', tele: true};
   lo aplica la pantalla que resuelve el duelo (la del GM para un creep), como el Desarmado de siempre (js/13 dueloAplicarEfecto), pero en vez de la
   ruleta: `teleArrebatar` deja lo que tenía en la mano (un arma, un escudo o un orbe; nada natural) en la casilla libre de al lado suyo más cercana al
   mago, como un arma en el piso (js/27), con quién la controla adentro del ítem (`_tele`: las reglas de Firestore no aceptan un campo nuevo en el
   elemento). En el mapa se ve con un halo violáceo que gira en espiral y un hilo de luz violácea y magenta hasta el mago (`teleDibujar`, lo llama
   armaDibujar). Mientras está bajo control, nadie la levanta con el clic de siempre (la recuperación, en dos tiradas, es de la etapa 3).
   Etapas que siguen (P438): 2) moverla (los No2 del mago, dentro de su Rango) y el botón «⚔ Atacar» con su duelo (PdG.Esp contra Evasión, o Parry o
   Bloqueo si el arma lo permite; daño del arma + Ef.Esp; los No2 del ataque y 1 SP por No2); 3) recuperarla (PdG contra el Especial del mago para
   atraparla, Fuerza contra el Especial para arrancarla, sin No2); conservarla (1 SP al empezar cada turno del mago) y que caiga con Stun o caído. */

// El control de un arma flotando → {ref, tokenId, uid, nombre} o null. (Se lee del ítem; se guarda el último leído.)
function teleDe(el){
  if(!el || !el.arma || !el.armaItem) return null;
  if(el._teleJson === el.armaItem) return el._tele || null;
  let t = null;
  try{ const it = JSON.parse(el.armaItem); t = it && it._tele && typeof it._tele === 'object' ? it._tele : null; }catch(e){}
  el._teleJson = el.armaItem; el._tele = t;
  return t;
}
// El token del mago que la controla (o null si ya no está).
function teleTokenDe(tele){
  if(!tele) return null;
  if(tele.tokenId && tokens.get(tele.tokenId)) return tokens.get(tele.tokenId);
  const [ref, tipo] = String(tele.ref || '').split('|');
  for(const t of tokens.values()) if(t.fichaId === ref && (t.tipo === 'creep' ? 'creep' : 'pj') === (tipo || 'pj')) return t;
  return null;
}
// ¿Hay alguna flotando? (js/05 sigue dibujando para la animación)
function teleAnima(){ for(const el of elementos.values()) if(teleDe(el)) return true; return false; }

// El arrebato (lo llama js/13 al aplicar el efecto del duelo). d = el duelo; t = el token de quien la pierde. → {nota, cayo, manual?}
async function teleArrebatar(d, t){
  const mago = d && d.atacante && d.atacante.tokenId ? tokens.get(d.atacante.tokenId) : null;
  if(!mago) return {manual: true, nota: 'no encuentro al mago en el mapa: dejá el arma a mano'};
  // Qué le saca: el arma de la mano; si no tiene (o es natural), el escudo o el orbe.
  let itemId = '', itemNombre = '';
  try{
    if(t.tipo === 'creep' || String(t.fichaId).includes(SEP_INVOCACION)){
      const c = t.tipo === 'creep' ? creepPrivadoDe(t.fichaId) : await invDeToken(t);
      const enMano = c ? Combatiente.equipoPuesto(c).filter(e => e && Combatiente.vaEnLaMano(e) && !e.natural) : [];
      const pieza = enMano.find(e => !Combatiente.esEscudo(e) && !e.orbe) || enMano[0] || null;
      if(!pieza) return {nota: 'no tenía nada en la mano que se pueda arrebatar'};
      itemId = pieza.id || ''; itemNombre = pieza.nombre || '';
    }else{
      const p = await fbDb.doc(fbRutaCampana(`fichas/${t.fichaId}/partes/inventario`)).get();
      const inv = p.exists ? (JSON.parse(p.data().json || '{}').inventario || []) : [];
      const enMano = inv.filter(x => x && x.equipado && !x.natural && Combatiente.vaEnLaMano(x));
      const pieza = enMano.find(x => !Combatiente.esEscudo(x) && !x.orbe) || enMano[0] || null;
      if(!pieza) return {nota: 'no tenía nada en la mano que se pueda arrebatar'};
      itemId = pieza.id || ''; itemNombre = pieza.nombre || '';
    }
  }catch(err){ console.error('Telekinesis: qué tiene en la mano', err); }
  // Dónde queda flotando: la casilla libre de al lado suyo más cercana al mago (si no hay, en la suya).
  const ocupada = c => [...tokens.values()].some(x => x.col === c.col && x.fila === c.fila) || (typeof elementoSolidoEn === 'function' && elementoSolidoEn(c.col, c.fila))
    || [...elementos.values()].some(x => x.arma && x.origen && x.origen.col === c.col && x.origen.fila === c.fila);
  const libres = vecinosDeCasilla(t).filter(c => !ocupada(c)).sort((a, b) => distanciaHex(a, mago) - distanciaHex(b, mago));
  const celda = libres[0] || {col: t.col, fila: t.fila};
  const tele = {ref: `${mago.fichaId}|${mago.tipo === 'creep' ? 'creep' : 'pj'}`, tokenId: d.atacante.tokenId, uid: String(mago.duenoUid || ''), nombre: String(nombreDe(mago) || '').slice(0, 40)};
  const s = await armaSoltar(t, 0, {celda, itemId, itemNombre, tele});
  if(s && s.cayo) s.nota = `🔮 ${tele.nombre} le arrebató ${itemNombre || 'lo que tenía en la mano'}: queda flotando, bajo su control`;
  return s || {nota: ''};
}

/* ✨ El arrebato (dueño, 2026-12-01: «mandame una animación de cómo se ve el arrebato»): la primera vez que esta pantalla ve un arma flotando recién
   puesta (menos de 6 s), durante 1,4 s sale de la mano de quien la tenía con una estela violácea en espiral y un destello, y el halo y el hilo crecen.
   `el._teleNace` = cuándo empezó (en esta pantalla). */
const TELE_ANIM = 1.4;
const teleNace = new Map();   // id del elemento → cuándo empezó la animación en esta pantalla (−1: ya estaba; sobrevive a que el elemento se relea)
function teleProgreso(el){
  if(!teleNace.has(el.id)){
    const creado = el.creado && el.creado.toMillis ? el.creado.toMillis() : null;
    teleNace.set(el.id, creado === null || Date.now() - creado < 6000 ? performance.now() / 1000 : -1);
  }
  const t0 = teleNace.get(el.id);
  return t0 < 0 ? 1 : Math.min(1, (performance.now() / 1000 - t0) / TELE_ANIM);
}
// El token de quien la tenía (armaDe = "fichaId|tipo").
function teleDuenoDe(el){
  const [ref, tipo] = String(el.armaDe || '').split('|');
  for(const t of tokens.values()) if(t.fichaId === ref && (t.tipo === 'creep' ? 'creep' : 'pj') === (tipo || 'pj')) return t;
  return null;
}
// El halo y el hilo (lo llama armaDibujar, js/27, antes del círculo del arma). p = el centro del arma; R = su radio; z = el zoom.
function teleDibujar(el, p, R, z){
  const tele = teleDe(el);
  if(!tele) return;
  const ahora = performance.now() / 1000, mago = teleTokenDe(tele), k = teleProgreso(el);
  ctx.save();
  // El arrebato: la estela desde la mano de quien la tenía y el destello al llegar.
  if(k < 1){
    const due = teleDuenoDe(el), d0 = due ? hexCentro(due.col, due.fila) : p;
    const e = 1 - Math.pow(1 - Math.min(1, k / 0.55), 3);   // (los primeros 0,8 s: el vuelo)
    const x = d0.x + (p.x - d0.x) * e, y = d0.y + (p.y - d0.y) * e;
    ctx.shadowColor = 'rgba(220,90,255,.95)'; ctx.shadowBlur = 24;
    for(let i = 0; i < 18; i++){
      const f = i / 18, ang = f * Math.PI * 5 + ahora * 8, r = R * 0.5 * (1 - f);
      const px = d0.x + (x - d0.x) * f + Math.cos(ang) * r, py = d0.y + (y - d0.y) * f + Math.sin(ang) * r;
      ctx.beginPath(); ctx.arc(px, py, (1.5 + 3 * f) / z, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? 'rgba(255,100,220,.8)' : 'rgba(180,110,255,.85)'; ctx.fill();
    }
    if(k > 0.5){   // el destello al llegar
      const f = (k - 0.5) / 0.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, R * (1 + 2.2 * f), 0, Math.PI * 2);
      ctx.lineWidth = (6 * (1 - f) + 1) / z; ctx.strokeStyle = `rgba(230,140,255,${0.9 * (1 - f)})`; ctx.stroke();
    }
    ctx.globalAlpha = Math.max(0, (k - 0.45) / 0.55);   // el halo y el hilo aparecen al llegar
  }
  // El hilo de luz: del mago al arma, violáceo con un brillo magenta que corre.
  if(mago){
    const m = hexCentro(mago.col, mago.fila);
    const g = ctx.createLinearGradient(m.x, m.y, p.x, p.y);
    g.addColorStop(0, 'rgba(170,90,255,.75)'); g.addColorStop(1, 'rgba(255,80,210,.85)');
    ctx.strokeStyle = g; ctx.lineWidth = 3 / z; ctx.shadowColor = 'rgba(220,90,255,.9)'; ctx.shadowBlur = 14;
    ctx.setLineDash([10 / z, 7 / z]); ctx.lineDashOffset = -ahora * 40 / z;
    ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.setLineDash([]);
    // dos hilos finos que se enroscan alrededor del principal
    const dx = p.x - m.x, dy = p.y - m.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for(const fase of [0, Math.PI]){
      ctx.beginPath();
      for(let i = 0; i <= 40; i++){
        const f = i / 40, a = Math.sin(f * Math.PI * 6 - ahora * 5 + fase) * R * 0.22;
        const x = m.x + dx * f + nx * a, y = m.y + dy * f + ny * a;
        if(i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.lineWidth = 1.4 / z; ctx.strokeStyle = 'rgba(255,140,240,.55)'; ctx.stroke();
    }
  }
  // El halo: un disco violáceo que late y espirales que giran alrededor del arma.
  ctx.shadowColor = 'rgba(180,90,255,.95)'; ctx.shadowBlur = 22;
  const late = 0.5 + 0.5 * Math.sin(ahora * 3);
  const rg = ctx.createRadialGradient(p.x, p.y, R * 0.6, p.x, p.y, R * (1.7 + 0.15 * late));
  rg.addColorStop(0, 'rgba(160,80,255,.45)'); rg.addColorStop(1, 'rgba(160,80,255,0)');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p.x, p.y, R * (1.7 + 0.15 * late), 0, Math.PI * 2); ctx.fill();
  for(let b = 0; b < 3; b++){
    ctx.beginPath();
    for(let i = 0; i <= 30; i++){
      const f = i / 30, ang = ahora * 2.2 + b * (Math.PI * 2 / 3) + f * Math.PI * 1.6, r = R * (1.05 + 0.55 * f);
      const x = p.x + Math.cos(ang) * r, y = p.y + Math.sin(ang) * r;
      if(i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.lineWidth = (2.4 - b * 0.4) / z; ctx.strokeStyle = b === 1 ? 'rgba(255,90,210,.8)' : 'rgba(190,120,255,.85)'; ctx.stroke();
  }
  ctx.restore();
}

/* ---------- 🔮 Etapa 2 (dueño, 2026-12-01, P438): moverla y atacar con ella ----------
   Quien maneja al mago (su jugador; el GM, si es un creep) toca el arma flotando y elige:
   · «🔮 Moverla»: a una casilla libre dentro del Rango del mago; cuesta 1 No2 del mago por casilla que avanza el arma.
   · «⚔ Atacar»: a alguien al alcance del arma, medido desde donde flota (cuerpo a cuerpo: pegado al arma; de rango: dentro del Rango del mago).
     Es un duelo: PdG.Esp del mago contra la Evasión (o el Parry, si el arma es de cuerpo a cuerpo; contra un arco no). Daño = el del arma (sus dados
     y su daño fijo, sin la Fuerza del mago) + el Ef.Esp del mago, físico (lo frena la Defensa). El mago paga los No2 del ataque del arma y 1 SP por
     cada No2. Un escudo o un orbe no atacan. El Bloqueo todavía no entra en este duelo (✋ a mano, anotado en la cola). */
// ¿Esta pantalla maneja al mago que la controla? → el token del mago o null.
function teleMagoMio(el){
  const mago = teleTokenDe(teleDe(el));
  if(!mago || typeof puedoMover !== 'function') return null;
  if(mago.tipo === 'creep') return soyGM ? mago : null;
  return puedoMover(mago) ? mago : null;
}
function teleItem(el){ try{ return JSON.parse(el.armaItem || '{}') || {}; }catch(e){ return {}; } }
const teleNoAtaca = it => !!(it && (Combatiente.esEscudo(it) || it.orbe));
// El daño del arma sola: dados = Peso (+ amplificado), caras = Tipo, + su daño fijo (lo mismo que FichaCombate.armaDanoTxt sin el Dmg de quien la usa).
function teleDanoArma(it){
  const dados = Math.max(1, num(it.peso) || 1) + Math.max(0, num(it.danoAmplificado)), tipo = num(it.tipoDado) || 8, fijo = num(it.danoFijo);
  return `${dados}d${tipo}${fijo ? ` + ${fmt(fijo)}` : ''}`;
}
async function teleStat(mago, st){ try{ return num((await statYEstadosDe(mago, st)).valor); }catch(e){ return 0; } }
// Cobra No2 (y SP) al mago. → texto de lo cobrado, o null si no se pudo.
async function teleCobrar(mago, no2, sp){
  try{
    if(no2 > 0){
      if(mago.tipo === 'creep') await gastarNitrosCreep(mago.fichaId, no2);
      else await gastarNitros(mago.fichaId, no2);
    }
    if(sp > 0){
      if(mago.tipo === 'creep') await modificarCreep(mago.fichaId, sc => { sc.sp = CreepCalculo.spActual(sc) - sp; });
      else if(!String(mago.fichaId).includes(SEP_INVOCACION)){
        const base = fbDb.doc(fbRutaCampana(`fichas/${mago.fichaId}`)), parteRef = base.collection('partes').doc('general');
        const ts = firebase.firestore.FieldValue.serverTimestamp();
        await fbDb.runTransaction(async tx => {
          const [parte, ficha] = await Promise.all([tx.get(parteRef), tx.get(base)]);
          if(!parte.exists || !ficha.exists) throw new Error('La ficha todavía no se guardó en la mesa');
          const datos = JSON.parse(parte.data().json || '{}'), r = ficha.data().resumen || {};
          datos.spGastado = Math.max(0, num(datos.spGastado)) + sp;
          tx.set(parteRef, {json: JSON.stringify(datos), actualizado: ts});
          tx.update(base, {actualizado: ts, 'resumen.sp': num(r.sp) - sp});
        });
      }else return `${no2} No2 (los ${sp} SP, a mano: una invocación)`;
    }
    return [no2 > 0 ? `${no2} No2` : '', sp > 0 ? `${sp} SP` : ''].filter(Boolean).join(' y ');
  }catch(err){ console.error('Telekinesis: no se pudo cobrar', err); return null; }
}
const teleOcupada = (c, sinEl) => [...tokens.values()].some(x => x.col === c.col && x.fila === c.fila) || (typeof elementoSolidoEn === 'function' && elementoSolidoEn(c.col, c.fila))
  || [...elementos.entries()].some(([id, x]) => id !== sinEl && x.arma && x.origen && x.origen.col === c.col && x.origen.fila === c.fila);
// Los ataques con armas flotando de este mago en este turno (el primero cuesta Tipo ÷ 2, los demás el Tipo entero, como un ataque común).
const teleAtaquesTurno = new Map();   // tokenId del mago → {clave, n}
function teleClaveTurno(){ return `${iniciativa && iniciativa.ronda || 0}|${iniciativa && iniciativa.turno || 0}`; }

// El clic en el mapa (js/06): si en esa casilla flota un arma que esta pantalla controla, el menú. → true si era eso.
function teleClic(m){
  const c = mundoAHex(m.x, m.y);
  const e = [...elementos.entries()].find(([, x]) => x.arma && x.origen && x.origen.col === c.col && x.origen.fila === c.fila && teleDe(x) && teleMagoMio(x));
  if(!e) return false;
  teleMenu(e[0]);
  return true;
}
async function teleMenu(elId){
  const el = elementos.get(elId), mago = el && teleMagoMio(el);
  if(!mago) return;
  const it = teleItem(el), nom = el.armaNombre || it.nombre || 'El arma';
  const noAtaca = teleNoAtaca(it);
  AvisoCombate.mostrar({clave: 'tele-menu', icono: '🔮', titulo: `${nom} · Telekinesis`,
    texto: `${nom} flota bajo el control de ${nombreDe(mago)}. ¿Qué hace con ella?`,
    botones: [
      {texto: '🔮 Moverla (1 No2 por casilla)', alClic: () => { AvisoCombate.cerrar(); teleMover(elId); }},
      {texto: noAtaca ? '⚔ Atacar (un escudo o un orbe no atacan)' : '⚔ Atacar', deshabilitado: noAtaca, alClic: () => { if(noAtaca) return; AvisoCombate.cerrar(); teleAtacar(elId); }},
      {texto: 'Nada', sec: true, alClic: () => AvisoCombate.cerrar()},
    ]});
}
async function teleMover(elId){
  const el = elementos.get(elId), mago = el && teleMagoMio(el);
  if(!mago) return;
  const rng = Math.max(1, Math.round(await teleStat(mago, 'rng')));
  const ok = c => distanciaHex(c, mago) <= rng && !teleOcupada(c, elId);
  elegirDestino(async c => {
    elegirDestinoTerminar();
    const el2 = elementos.get(elId);
    if(!el2 || !teleDe(el2)){ toast('Esa arma ya no flota'); return; }
    if(c.col === el2.origen.col && c.fila === el2.origen.fila) return;
    if(distanciaHex(c, mago) > rng && !(await AvisoCombate.preguntar(`Esa casilla queda fuera del Rango de ${nombreDe(mago)} (${rng}). ¿Moverla igual? (lo decide la mesa)`, {icono: '🔮', titulo: 'Fuera de rango', si: 'Moverla igual'}))) return;
    if(teleOcupada(c, elId) && !(await AvisoCombate.preguntar('Esa casilla está ocupada. ¿Dejarla ahí igual?', {icono: '🔮', titulo: 'Casilla ocupada', si: 'Sí, ahí'}))) return;
    const costo = distanciaHex(c, el2.origen);
    const tiene = mago.tipo === 'creep' ? num((creepPrivadoDe(mago.fichaId) || {}).nitros) : num(((fichasPub.get(String(mago.fichaId)) || {}).resumen || {}).nitros);
    if(tiene < costo && !(await AvisoCombate.preguntar(`Moverla ${costo} casillas cuesta ${costo} No2 y ${nombreDe(mago)} tiene ${fmt(tiene)}. ¿Moverla igual?`, {icono: '🔮', titulo: 'No le alcanzan los No2', si: 'Moverla igual'}))) return;
    try{ await coleccionElementos().doc(elId).update({origen: {col: c.col, fila: c.fila}}); }
    catch(err){
      console.error('Telekinesis: no se pudo mover el arma', err);
      toast(err && err.code === 'permission-denied' ? 'No se pudo mover: faltan pegar las reglas nuevas de Firebase (Telekinesis)' : 'No se pudo mover el arma');
      return;
    }
    const cobro = await teleCobrar(mago, costo, 0);
    try{ mesaLinea(`🔮 ${nombreDe(mago)} movió ${el2.armaNombre || 'el arma'} ${costo} casilla${costo === 1 ? '' : 's'} con la Telekinesis${cobro ? ` (pagó ${cobro})` : ' (✋ cobrá los No2 a mano)'}`, 'recordatorio'); }catch(e){}
  }, `<b>🔮 Elegí adónde mover ${esc(el.armaNombre || 'el arma')}</b> <span>dentro del Rango de ${esc(nombreDe(mago))} (${rng}) · 1 No2 por casilla · Esc o clic derecho cancelan</span>`, true, null,
  {desde: mago, rango: rng, minimo: 0, ok: c => ok(c) && !(c.col === el.origen.col && c.fila === el.origen.fila)});
}
async function teleAtacar(elId){
  const el = elementos.get(elId), mago = el && teleMagoMio(el);
  if(!mago) return;
  const it = teleItem(el), nom = el.armaNombre || it.nombre || 'el arma';
  if(teleNoAtaca(it)){ toast('Un escudo o un orbe no atacan'); return; }
  const rango = !!it.rango;
  const rng = Math.max(1, Math.round(await teleStat(mago, 'rng')));
  const alcance = rango ? rng : 1;
  const desde = {col: el.origen.col, fila: el.origen.fila};
  const blancoEn = c => [...tokens.entries()].find(([id, t]) => t.col === c.col && t.fila === c.fila && t !== mago && !(t.oculto && !soyGM));
  elegirDestino(async c => {
    elegirDestinoTerminar();
    const b = blancoEn(c);
    if(!b){ toast('Ahí no hay nadie'); return; }
    const [tid, t] = b;
    const d = distanciaHex(desde, t);
    if(d > alcance && !(await AvisoCombate.preguntar(`${nombreDe(t)} está a ${d} casillas del arma y llega a ${alcance}${rango ? '' : ' (cuerpo a cuerpo: tiene que estar pegado al arma)'}. ¿Atacar igual? (lo decide la mesa)`, {icono: '📏', titulo: 'Fuera de alcance', si: 'Atacar igual'}))) return;
    const efEsp = await teleStat(mago, 'dmgesp');
    const fEsp = typeof formulaParaValor === 'function' ? ((formulaParaValor(efEsp) || {}).formula || '') : '';
    const magoTid = ([...tokens.entries()].find(([, x]) => x === mago) || [''])[0];
    const tk = teleAtaquesTurno.get(magoTid) || {};
    const previos = tk.clave === teleClaveTurno() ? tk.n : 0;
    const no2 = Math.max(0, Math.round(Combatiente.costoAtaque(num(it.tipoDado) || 8, previos, it)));
    const contra = [{stat: 'eva', etq: 'Evasión'}, ...(rango ? [] : [{stat: 'parry', etq: 'Parry'}])];
    const hab = {nombre: `Telekinesis · ${nom}`.slice(0, 60), objetivo: 'enemigo', tira: {stat: 'pdgmg', etq: 'PdG.Esp'}, contra,
      dano: {formula: `${teleDanoArma(it)}${fEsp ? ` + ${fEsp}` : ''}`, tipo: 'fisico', ignoraDef: false},
      detalle: `🔮 Ataca con ${nom}, que flota bajo su Telekinesis: PdG.Esp contra ${rango ? 'Evasión' : 'Evasión o Parry'}; daño del arma + Ef.Esp (lo frena la Defensa). Pagó ${no2} No2 y ${no2} SP.`};
    const yo = {ref: String(mago.fichaId), tipo: mago.tipo === 'creep' ? 'creep' : 'pj', nombre: nombreDe(mago), uid: mago.duenoUid || ''};
    try{
      await Duelo.crear({yo, ataque: {tipo: 'habilidad', hab, alcance}}, {id: tid, nombre: nombreDe(t), tipo: t.tipo, fichaId: t.fichaId, duenoUid: t.duenoUid}, magoTid);
    }catch(err){ console.error('Telekinesis: no se pudo abrir el duelo', err); toast('No se pudo abrir el duelo: ' + String((err && err.message) || err)); return; }
    teleAtaquesTurno.set(magoTid, {clave: teleClaveTurno(), n: previos + 1});
    const cobro = await teleCobrar(mago, no2, no2);
    if(!cobro) toast(`✋ Cobrá a mano ${no2} No2 y ${no2} SP a ${nombreDe(mago)}`);
  }, `<b>⚔ Elegí a quién ataca ${esc(nom)}</b> <span>${rango ? `hasta ${alcance} casillas del arma` : 'pegado al arma'} · Esc o clic derecho cancelan</span>`, true, null,
  {desde, rango: alcance, minimo: 1, lista: [...tokens.values()].filter(t => t !== mago && !(t.oculto && !soyGM) && distanciaHex(desde, t) <= alcance).map(t => ({col: t.col, fila: t.fila}))});
}
