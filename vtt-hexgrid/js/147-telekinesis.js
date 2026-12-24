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
function teleAnima(){ for(const el of elementos.values()) if(teleDe(el) || teleObjDe(el)) return true; return false; }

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

/* ✨ La animación (dueño, 2026-12-01, sobre el primer video: «que no sea tan recta la línea, que tenga algún tipo de ondulación, nada demasiado
   exagerado… cliquea la habilidad, selecciona el objetivo… se dirige este haz de luz, hace contacto con el token objetivo, que es rodeado de parte
   de esta luz, y recién ahí se despliega el duelo… si falla, se cierra el duelo y el haz… se disuelve alrededor del mismo haz y alrededor del
   personaje. Pero si gana, el token del arma aparece como desde el centro del token de quien la porta, cubriendo el token… es rodeado por la luz y
   se desliza… hacia el hexágono de al lado»).
   · El haz (`tele-haz`, un momento sin tarjeta que ven todas las pantallas): lo publica quien la usa (js/13) ANTES de crear el duelo, y el duelo
     se crea cuando el haz ya llegó y envolvió al objetivo (TELE_HAZ_ESPERA). El haz queda puesto mientras dura el duelo.
   · El final (`tele-fin` {clave, gano}): la pantalla de quien la usó mira el duelo y, al resolverse (o cancelarse), lo publica. Si falló, el haz se
     deshace en chispas a lo largo del hilo y alrededor del objetivo. Si ganó, el haz se apaga cuando aparece el arma (sin chispas).
   · El arrebato: la primera vez que esta pantalla ve un arma flotando recién puesta (menos de 6 s), el arma nace en el centro de quien la tenía (la
     tapa), envuelta en luz, y se desliza a su casilla; recién ahí aparecen el halo y el hilo hasta el mago. Mientras tanto se dibuja en la capa de
     arriba de los tokens (teleFxDibujar), no en el piso.
   Todo ondula: el hilo de control y el haz son una curva suave (teleOnda). «Reducir movimiento»: más corto. */
const TELE_ANIM = 1.9;          // s, el arrebato (aparece, se queda envuelto, se desliza)
const TELE_HAZ_VIAJE = 650;     // ms, el haz va del mago al objetivo
const TELE_HAZ_ENVUELVE = 550;  // ms, la luz lo rodea
const TELE_HAZ_ESPERA = TELE_HAZ_VIAJE + TELE_HAZ_ENVUELVE + 250;   // lo que espera el duelo
const TELE_DISUELVE = 1400, TELE_APAGA = 700;
const TELE_CORRE = 480;   // ms que tarda el cuadro del duelo en correrse (Duelo.apartar): el final espera eso para que se vea
const TELE_HACES = new Map();   // clave → {de, a, t0, fin: null | {t, gano}}
const teleVistos = new Set();
const telePoco = () => { try{ return menosAnimaciones(); }catch(e){ return false; } };
const teleNace = new Map();   // id del elemento → cuándo empezó el arrebato en esta pantalla (−1: ya estaba)
// ¿La habilidad es la Telekinesis? (su efecto Desarmado con `tele`)
const teleEsHab = hab => !!(hab && (hab.efectos || []).some(e => e && e.tele));

function teleProgreso(el){
  if(!teleNace.has(el.id)){
    const creado = el.creado && el.creado.toMillis ? el.creado.toMillis() : null;
    const nuevo = creado === null || Date.now() - creado < 6000;
    teleNace.set(el.id, nuevo ? performance.now() / 1000 : -1);
    if(nuevo) teleArrebatoEmpieza(el);
  }
  const t0 = teleNace.get(el.id), dur = telePoco() ? 0.5 : TELE_ANIM;
  return t0 < 0 ? 1 : Math.max(0, Math.min(1, (performance.now() / 1000 - t0) / dur));
}
// Empieza el arrebato en esta pantalla: el haz que lo trajo se apaga (ya ganó) y el cuadro del duelo se corre mientras dura, para que se vea.
function teleArrebatoEmpieza(el){
  const due = (teleDe(el) || {}).piso ? null : teleDuenoDe(el), dueId = due ? ([...tokens.entries()].find(([, x]) => x === due) || [''])[0] : '';
  for(const h of TELE_HACES.values()) if(!h.fin && (!dueId || h.a === dueId)) h.fin = {t: performance.now(), gano: true};
  let corre = false;
  try{ const ab = typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId(); if(ab && Duelo.apartar) corre = num(Duelo.apartar(ab, TELE_CORRE + TELE_ANIM * 1000 + 900)) > 0; }catch(e){}
  if(corre) teleNace.set(el.id, (performance.now() + TELE_CORRE) / 1000);   // (arranca cuando el cuadro ya se corrió)
}
// El token de quien la tenía (armaDe = "fichaId|tipo").
function teleDuenoDe(el){
  const [ref, tipo] = String(el.armaDe || '').split('|');
  for(const t of tokens.values()) if(t.fichaId === ref && (t.tipo === 'creep' ? 'creep' : 'pj') === (tipo || 'pj')) return t;
  return null;
}
// ¿El arma se está arrebatando ahora? (armaDibujar no la dibuja en el piso: va arriba, en teleFxDibujar)
function teleArrebatando(el){ return !!(el && el.arma && teleDe(el) && teleProgreso(el) < 1); }

// Una curva suave de a a b: ondula hasta `amp` (se achica en las puntas), `ondas` ondas, corriendo con el tiempo. `hasta` (0–1): hasta dónde llega.
function teleOnda(a, b, amp, ondas, ahora, fase, hasta){
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, N = 48, fin = hasta === undefined ? 1 : hasta;
  ctx.beginPath();
  for(let i = 0; i <= N; i++){
    const f = (i / N) * fin, env = Math.sin(Math.PI * Math.min(1, f / Math.max(0.001, fin)));
    const o = Math.sin(f * Math.PI * 2 * ondas - ahora * 2.2 + (fase || 0)) * amp * env;
    const x = a.x + dx * f + nx * o, y = a.y + dy * f + ny * o;
    if(i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
}
// El hilo de luz (el de control y el haz): violáceo con brillo magenta que corre, más dos hebras finas enroscadas.
function teleHilo(m, p, R, z, ahora, hasta){
  const g = ctx.createLinearGradient(m.x, m.y, p.x, p.y);
  g.addColorStop(0, 'rgba(170,90,255,.8)'); g.addColorStop(1, 'rgba(255,80,210,.9)');
  ctx.strokeStyle = g; ctx.lineWidth = 3 / z; ctx.shadowColor = 'rgba(220,90,255,.9)'; ctx.shadowBlur = 14;
  ctx.setLineDash([10 / z, 7 / z]); ctx.lineDashOffset = -ahora * 40 / z;
  teleOnda(m, p, R * 0.16, 1.5, ahora, 0, hasta); ctx.stroke(); ctx.setLineDash([]);
  for(const fase of [0, Math.PI]){
    teleOnda(m, p, R * 0.3, 3, ahora * 2.3, fase, hasta);
    ctx.lineWidth = 1.4 / z; ctx.strokeStyle = 'rgba(255,140,240,.5)'; ctx.stroke();
  }
}
// La luz que envuelve algo (un token o el arma): espirales que giran. `k` (0–1): cuánto se armó.
function teleEnvoltura(p, R, z, ahora, k, alfa){
  ctx.save(); ctx.globalAlpha *= alfa === undefined ? 1 : alfa;
  ctx.shadowColor = 'rgba(180,90,255,.95)'; ctx.shadowBlur = 22;
  const rg = ctx.createRadialGradient(p.x, p.y, R * 0.95, p.x, p.y, R * 1.8);   // (un anillo: el centro queda sin teñir)
  rg.addColorStop(0, `rgba(160,80,255,${0.4 * k})`); rg.addColorStop(1, 'rgba(160,80,255,0)');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p.x, p.y, R * 1.8, 0, Math.PI * 2); ctx.arc(p.x, p.y, R * 0.95, 0, Math.PI * 2, true); ctx.fill();
  for(let b = 0; b < 3; b++){
    ctx.beginPath();
    for(let i = 0; i <= 30; i++){
      const f = (i / 30) * k, ang = ahora * 2.2 + b * (Math.PI * 2 / 3) + f * Math.PI * 1.6, r = R * (1.05 + 0.55 * f);
      const x = p.x + Math.cos(ang) * r, y = p.y + Math.sin(ang) * r;
      if(i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.lineWidth = (2.4 - b * 0.4) / z; ctx.strokeStyle = b === 1 ? 'rgba(255,90,210,.8)' : 'rgba(190,120,255,.85)'; ctx.stroke();
  }
  ctx.restore();
}
// El disco del arma (lo mismo que armaDibujar), en p con radio R.
function teleDisco(el, p, R, z){
  ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(28,24,26,.95)'; ctx.fill();
  ctx.lineWidth = 3 / z; ctx.strokeStyle = '#C9C9C9'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 ${R * 1.05}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, sans-serif`;
  ctx.fillStyle = '#EDE3D2'; ctx.fillText(iconoDeElemento(el), p.x, p.y + R * 0.06);
}

// En el piso (lo llama armaDibujar, js/27, antes del disco): el halo y el hilo hasta el mago. p = el centro del arma; R = su radio; z = el zoom.
function teleDibujar(el, p, R, z){
  const tele = teleDe(el);
  if(!tele) return;
  const ahora = performance.now() / 1000, mago = teleTokenDe(tele);
  ctx.save();
  if(mago) teleHilo(hexCentro(mago.col, mago.fila), p, R, z, ahora);
  teleEnvoltura(p, R, z, ahora, 1);
  ctx.restore();
}

// ---------- El haz y el final (los momentos sin tarjeta, js/16) ----------
async function teleHazPublicar(deId, aId){
  const datos = {de: String(deId), a: String(aId), clave: `${deId}-${Date.now().toString(36)}`};
  let id = null;
  try{ id = typeof momentoAbrir === 'function' ? await momentoAbrir({tipo: 'tele-haz', icono: '', titulo: '', estado: 'listo', datos}) : null; }
  catch(err){ console.error('Telekinesis: no se pudo publicar el haz', err); }
  if(!id) teleHazEmpezar(datos);
  return datos.clave;
}
async function teleFinPublicar(clave, gano, dueloId){
  const datos = {clave: String(clave), gano: !!gano, duelo: String(dueloId || '')};
  let id = null;
  try{ id = typeof momentoAbrir === 'function' ? await momentoAbrir({tipo: 'tele-fin', icono: '', titulo: '', estado: 'listo', datos}) : null; }
  catch(err){ console.error('Telekinesis: no se pudo publicar el final', err); }
  if(!id) teleFinEmpezar(datos);
}
const teleReciente = d => { const t = d.creado && d.creado.toMillis ? d.creado.toMillis() : Date.now(); return Date.now() - t < 20000; };
function teleHazRecibido(id, d){ if(!d || !d.datos || teleVistos.has(id)) return; teleVistos.add(id); if(teleReciente(d)) teleHazEmpezar(d.datos); }
function teleFinRecibido(id, d){ if(!d || !d.datos || teleVistos.has(id)) return; teleVistos.add(id); if(teleReciente(d)) teleFinEmpezar(d.datos); }
function teleHazEmpezar(dt){
  if(!dt || !dt.clave || TELE_HACES.has(dt.clave) || !tokens.get(dt.de) || !tokens.get(dt.a)) return;
  TELE_HACES.set(dt.clave, {de: dt.de, a: dt.a, t0: performance.now(), fin: null});
  pedirDibujo();
}
/* 💨 Soltarla (dueño, 2026-12-01: «el token del arma también tiene que tener un botón para soltarla. Ahí se disipa el efecto y el arma queda en el
   suelo como el arma en el suelo con desarmar»): el hilo y el halo se deshacen en chispas, como cuando falla el duelo (un haz ya armado que termina
   en la casilla del arma). Lo publica teleSoltar (momento `tele-suelta`); lo ven todas las pantallas. */
async function teleSueltaPublicar(magoId, celda){
  const datos = {de: String(magoId || ''), en: {col: Math.round(num(celda.col)), fila: Math.round(num(celda.fila))}, clave: `s-${Date.now().toString(36)}`};
  let id = null;
  try{ id = typeof momentoAbrir === 'function' ? await momentoAbrir({tipo: 'tele-suelta', icono: '', titulo: '', estado: 'listo', datos}) : null; }
  catch(err){ console.error('Telekinesis: no se pudo publicar la disipación', err); }
  if(!id) teleSueltaEmpezar(datos);
}
function teleSueltaRecibido(id, d){ if(!d || !d.datos || teleVistos.has(id)) return; teleVistos.add(id); if(teleReciente(d)) teleSueltaEmpezar(d.datos); }
function teleSueltaEmpezar(dt){
  if(!dt || !dt.clave || !dt.en || TELE_HACES.has(dt.clave)) return;
  const ahora = performance.now();
  TELE_HACES.set(dt.clave, {de: tokens.get(dt.de) ? dt.de : '', en: dt.en, t0: ahora - TELE_HAZ_VIAJE - TELE_HAZ_ENVUELVE, fin: {t: ahora, gano: false}});
  pedirDibujo();
}
function teleFinEmpezar(dt){
  const h = dt && TELE_HACES.get(dt.clave);
  if(!h || h.fin) return;
  // Falló: el haz espera a que se cierre el cuadro de ese duelo en esta pantalla («se cierra el duelo y el haz… se disuelve»; tope 40 s).
  if(!dt.gano){ h.fin = {espera: performance.now(), duelo: String(dt.duelo || ''), gano: false}; pedirDibujo(); return; }
  // Ganó: el cuadro del duelo se aparta un momento (vuelve solo) y el final arranca cuando ya se corrió.
  let corre = false;
  try{ const ab = typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId(); if(ab && Duelo.apartar) corre = num(Duelo.apartar(ab, TELE_CORRE + (dt.gano ? TELE_APAGA : TELE_DISUELVE) + 500)) > 0; }catch(e){}
  h.fin = {t: performance.now() + (corre ? TELE_CORRE : 0), gano: !!dt.gano};
  pedirDibujo();
}
// La pantalla de quien la usó mira el duelo hasta que termina y publica el final. (Tope: 5 minutos.)
function teleVigilar(dueloId, clave){
  if(!dueloId || !clave) return;
  let listo = false, corte = null;
  const parar = fbDb.doc(fbRutaCampana(`duelos/${dueloId}`)).onSnapshot(s => {
    if(listo) return;
    const d = s.exists ? s.data() : null;
    if(!d || d.estado === 'cancelado' || d.estado === 'resuelto'){
      listo = true; parar(); clearTimeout(corte);
      teleFinPublicar(clave, !!(d && d.estado === 'resuelto' && (d.resultado === 'pego' || d.resultado === 'mitad')), dueloId);
    }
  }, () => {});
  corte = setTimeout(() => { if(!listo){ listo = true; parar(); teleFinPublicar(clave, false, dueloId); } }, 300000);
}
// Lo llama js/13 justo antes de crear el duelo de la Telekinesis: publica el haz y espera a que llegue. → la clave (para teleVigilar).
async function teleAntesDelDuelo(deId, aId){
  const clave = await teleHazPublicar(deId, aId);
  await new Promise(r => setTimeout(r, telePoco() ? 300 : TELE_HAZ_ESPERA));
  return clave;
}

// La capa de arriba de los tokens (js/05): los haces y los arrebatos en curso. → true si sigue animando.
function teleFxDibujar(z){
  const ahora = performance.now(), s = ahora / 1000, R = HEX * 0.62;
  let sigue = false;
  ctx.save();
  // 1) Los haces.
  for(const [clave, h] of TELE_HACES){
    const de = tokens.get(h.de), a = h.en ? {col: h.en.col, fila: h.en.fila} : tokens.get(h.a);
    const ms = ahora - h.t0;
    if(h.fin && h.fin.espera){   // falló: se disuelve cuando el cuadro de su duelo ya no está a la vista acá
      let abierto = false;
      try{ const ab = typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId(); abierto = !!ab && (!h.fin.duelo || ab === h.fin.duelo) && !(document.getElementById('duelo-fondo') || {classList: {contains: () => true}}).classList.contains('min'); }catch(e){}
      if(!abierto || ahora - h.fin.espera > 40000) h.fin = {t: ahora + 150, gano: false};
    }
    const finMs = h.fin && !h.fin.espera ? Math.max(0, ahora - h.fin.t) : 0;
    if((!de && !h.en) || !a || ms > 330000 || (h.fin && !h.fin.espera && finMs > (h.fin.gano ? TELE_APAGA : TELE_DISUELVE))){ TELE_HACES.delete(clave); continue; }
    sigue = true;
    const p = hexCentro(a.col, a.fila), m = de ? hexCentro(de.col, de.fila) : p;
    const llega = Math.min(1, ms / TELE_HAZ_VIAJE), env = Math.max(0, Math.min(1, (ms - TELE_HAZ_VIAJE) / TELE_HAZ_ENVUELVE));
    const alfa = !h.fin || h.fin.espera ? 1 : h.fin.gano ? 1 - finMs / TELE_APAGA : Math.max(0, 1 - finMs / (TELE_DISUELVE * 0.6));
    ctx.save(); ctx.globalAlpha = Math.max(0, alfa); ctx.globalCompositeOperation = 'lighter';
    if(de) teleHilo(m, p, R, z, s, llega);
    if(llega < 1){   // la punta del haz: un destello que viaja
      const q = {x: m.x + (p.x - m.x) * llega, y: m.y + (p.y - m.y) * llega};
      const rg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, R * 0.6);
      rg.addColorStop(0, 'rgba(255,220,255,.95)'); rg.addColorStop(1, 'rgba(220,90,255,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(q.x, q.y, R * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if(env > 0){ ctx.save(); ctx.globalAlpha = Math.max(0, alfa); teleEnvoltura(p, h.en ? R : HEX * 0.72, z, s, env); ctx.restore(); }
    // Falló: se deshace en chispas a lo largo del hilo y alrededor del objetivo.
    if(h.fin && !h.fin.gano && !h.fin.espera){
      const u = finMs / TELE_DISUELVE, az = lanzaAzarTele(clave);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for(let i = 0; i < 70; i++){
        const enHilo = !!de && i < 40, f = az(), ang = az() * Math.PI * 2, vel = 0.4 + az() * 0.8;
        const base = enHilo ? {x: m.x + (p.x - m.x) * f, y: m.y + (p.y - m.y) * f} : {x: p.x + Math.cos(ang) * HEX * 0.75, y: p.y + Math.sin(ang) * HEX * 0.75};
        const x = base.x + Math.cos(ang) * R * 1.1 * u * vel, y = base.y + Math.sin(ang) * R * 1.1 * u * vel - R * 0.5 * u;
        ctx.globalAlpha = Math.max(0, (1 - u) * (0.5 + 0.5 * az()));
        ctx.fillStyle = i % 3 ? 'rgba(190,120,255,1)' : 'rgba(255,110,220,1)';
        ctx.beginPath(); ctx.arc(x, y, (1.2 + 2.4 * (1 - u)) / z, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
  // 1b) Los objetos agarrados (una caja): el halo alrededor del objeto y el hilo hasta el mago.
  for(const el of elementos.values()){
    const o = teleObjDe(el);
    if(!o) continue;
    const t = tokens.get(o.tokenId);
    if(!t || (t.oculto && !soyGM)) continue;
    sigue = true;
    const p = hexCentro(t.col, t.fila), mago = teleTokenDe(o.mago);
    ctx.save();
    if(mago) teleHilo(hexCentro(mago.col, mago.fila), p, R, z, s);
    teleEnvoltura(p, HEX * 0.72, z, s, 1);
    ctx.restore();
  }
  // 2) Los arrebatos: el arma nace en el centro de quien la tenía (lo tapa), envuelta en luz, y se desliza a su casilla.
  for(const el of elementos.values()){
    if(!teleArrebatando(el) || !el.origen) continue;
    sigue = true;
    const k = teleProgreso(el), due = teleDuenoDe(el);
    const delPiso = !!(teleDe(el) || {}).piso;   // agarrada del piso: nace en su casilla
    const o = due && !delPiso ? hexCentro(due.col, due.fila) : hexCentro(el.origen.col, el.origen.fila), p = hexCentro(el.origen.col, el.origen.fila);
    const crece = Math.min(1, k / 0.25), desliza = Math.max(0, (k - 0.5) / 0.5), e = 1 - Math.pow(1 - desliza, 3);
    const q = {x: o.x + (p.x - o.x) * e, y: o.y + (p.y - o.y) * e};
    const Rq = R * (0.2 + 0.95 * (1 - Math.pow(1 - crece, 2))) * (1.15 - 0.15 * e);   // grande (tapa al token) → su tamaño de siempre
    if(crece < 1){   // el destello al nacer
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath(); ctx.arc(o.x, o.y, R * (0.6 + 1.6 * crece), 0, Math.PI * 2);
      ctx.lineWidth = (6 * (1 - crece) + 1) / z; ctx.strokeStyle = `rgba(230,140,255,${0.9 * (1 - crece)})`; ctx.stroke();
      ctx.restore();
    }
    teleEnvoltura(q, Rq, z, s, Math.min(1, k / 0.35));
    const mago = teleTokenDe(teleDe(el));
    if(mago && k > 0.75){ ctx.save(); ctx.globalAlpha = (k - 0.75) / 0.25; teleHilo(hexCentro(mago.col, mago.fila), q, R, z, s); ctx.restore(); }
    ctx.save(); teleDisco(el, q, Rq, z); ctx.restore();
  }
  ctx.restore();
  return sigue;
}
// Un número pseudoazar estable por clave (las chispas salen igual en todas las pantallas).
function lanzaAzarTele(clave){ let x = 0; for(const ch of String(clave)) x = (x * 31 + ch.charCodeAt(0)) | 0; x = x || 7; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; }

/* ---------- 🔮 Etapa 2 (dueño, 2026-12-01, P438): moverla y atacar con ella ----------
   Quien maneja al mago (su jugador; el GM, si es un creep) toca el arma flotando y elige:
   · «🔮 Moverla»: a una casilla libre dentro del Rango del mago; cuesta 1 No2 del mago por casilla que avanza el arma.
   · «⚔ Atacar»: a alguien al alcance del arma, medido desde donde flota (cuerpo a cuerpo: pegado al arma; de rango: dentro del Rango del mago).
     Es un duelo: PdG.Esp del mago contra la Evasión (o el Parry, si el arma es de cuerpo a cuerpo; contra un arco no). Daño (P441: la MITAD del Ef.Esp) = el del arma (sus dados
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
    if(no2 !== 0){
      if(mago.tipo === 'creep') await gastarNitrosCreep(mago.fichaId, no2);
      else await gastarNitros(mago.fichaId, no2);
    }
    if(sp !== 0){   // (negativo: se le devuelve)
      if(mago.tipo === 'creep') await modificarCreep(mago.fichaId, sc => { sc.sp = Math.min(CreepCalculo.spMax(sc), CreepCalculo.spActual(sc) - sp); });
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
  const e = [...elementos.entries()].find(([, x]) => x.arma && x.origen && x.origen.col === c.col && x.origen.fila === c.fila && teleDe(x) && (teleMagoMio(x) || teleRecuperadorPara(x)));
  if(!e) return false;
  teleMenu(e[0]);
  return true;
}
async function teleMenu(elId){
  const el = elementos.get(elId), mago = el && teleMagoMio(el), rec = el && teleRecuperadorPara(el);
  if(!mago && !rec) return;
  const it = teleItem(el), nom = el.armaNombre || it.nombre || 'El arma', magoT = teleTokenDe(teleDe(el)), duenoNom = magoT ? nombreDe(magoT) : 'un mago';
  const noAtaca = teleNoAtaca(it);
  AvisoCombate.mostrar({clave: 'tele-menu', icono: '🔮', titulo: `${nom} · Telekinesis`,
    texto: `${nom} flota bajo el control de ${duenoNom}. ¿Qué hace${mago ? '' : ` ${nombreDe(rec.t)}`}?`,
    botones: [
      ...(mago ? [
        {texto: '🔮 Moverla (1 No2 por casilla)', alClic: () => { AvisoCombate.cerrar(); teleMover(elId); }},
        {texto: noAtaca ? '⚔ Atacar (un escudo o un orbe no atacan)' : '⚔ Atacar', deshabilitado: noAtaca, alClic: () => { if(noAtaca) return; AvisoCombate.cerrar(); teleAtacar(elId); }},
        {texto: '💨 Soltarla (se disipa: queda en el piso)', sec: true, alClic: () => { AvisoCombate.cerrar(); teleSoltar(elId, 'la soltó'); }},
      ] : []),
      ...(rec ? [{texto: `✊ Recuperarla (${nombreDe(rec.t)}: PdG y Fuerza contra el Ef.Esp del mago, sin No2)`, alClic: () => { AvisoCombate.cerrar(); teleRecuperar(elId); }}] : []),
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
    // Donde un ataque común suma la Fuerza (el daño y la tirada contra el Bloqueo), acá suma la MITAD del Ef.Esp, para arriba (dueño, 2026-12-01, P441).
    const efEsp = Math.ceil(Math.max(0, await teleStat(mago, 'dmgesp')) / 2);
    const fEsp = typeof formulaParaValor === 'function' ? ((formulaParaValor(efEsp) || {}).formula || '') : '';
    const magoTid = ([...tokens.entries()].find(([, x]) => x === mago) || [''])[0];
    const tk = teleAtaquesTurno.get(magoTid) || {};
    const previos = tk.clave === teleClaveTurno() ? tk.n : 0;
    const no2 = Math.max(0, Math.round(Combatiente.costoAtaque(num(it.tipoDado) || 8, previos, it)));
    const contra = [{stat: 'eva', etq: 'Evasión'}, ...(rango ? [] : [{stat: 'parry', etq: 'Parry'}])];
    const hab = {nombre: `Telekinesis · ${nom}`.slice(0, 60), objetivo: 'enemigo', tira: {stat: 'pdgmg', etq: 'PdG.Esp'}, contra,
      dano: {formula: `${teleDanoArma(it)}${fEsp ? ` + ${fEsp}` : ''}`, tipo: 'fisico', ignoraDef: false},
      ...(rango ? {} : {conBloqueo: {formula: fEsp || '1', etq: '½ Ef.Esp'}}),   // si para con Parry, el Bloqueo: el Ef.Esp del mago contra su Bloqueo
      detalle: `🔮 Ataca con ${nom}, que flota bajo su Telekinesis: PdG.Esp contra ${rango ? 'Evasión' : 'Evasión o Parry (y si para, la mitad del Ef.Esp contra su Bloqueo)'}; daño del arma + la mitad del Ef.Esp (lo frena la Defensa). Pagó ${no2} No2 y ${no2} SP.`};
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

/* ---------- 🔮 Etapa 3 (dueño, 2026-12-01, P438): recuperarla, conservarla y que se caiga ----------
   · Recuperarla: quien esté pegado al arma (cualquiera que no sea el mago; su jugador, o el GM por un creep) la toca y elige «✊ Recuperarla»: dos
     tiradas en el cuadro del duelo, sin No2: su PdG contra el Ef.Esp del mago para atraparla y, si la atrapa, su Fuerza contra el Ef.Esp del mago
     para arrancarla («el Especial del mago es su efecto especial», dueño). Si gana las dos, queda en su mano (o en su mochila) sin pagar el No2 de
     levantarla.
   · Conservarla: al empezar cada turno del mago, quien lo maneja ve un cartel: «Pagar 1 SP y conservarla» o «Soltarla». Sin pagar, cae.
   · Que se caiga sola: con el mago caído (0 de vida), con Stun o si su token ya no está; lo revisa la pantalla del GM.
   Caer = el arma queda en el piso como cualquier otra (se puede levantar con el clic de siempre): se vuelve a crear sin el control (las reglas de
   Firestore no dejan cambiar `armaItem`). */
// La vuelve a poner en el piso sin el control. → el id del arma nueva, o null.
async function teleSoltar(elId, motivo){
  const el = elementos.get(elId);
  if(!el || !teleDe(el) || !el.origen) return null;
  const mago = teleTokenDe(teleDe(el));
  const it = teleItem(el); delete it._tele;
  let nuevoId = null;
  try{
    // En una sola escritura (crear la nueva y borrar la vieja a la vez): de a una, entre los viajes al servidor, tardaba ~5 s y se veían las dos.
    const ref = coleccionElementos().doc(), vieja = coleccionElementos().doc(elId), lote = fbDb.batch();
    lote.set(ref, {
      tipo: 'flor', origen: {col: el.origen.col, fila: el.origen.fila}, celdas: [0, 0], rotacion: 0, color: '#C9C9C9', alfa: 0, solido: false, invisible: false,
      imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true,
      arma: true, armaNombre: String(el.armaNombre || it.nombre || 'Arma').slice(0, 60), armaDe: String(el.armaDe || ''), armaItem: JSON.stringify(it).slice(0, 6000),
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
    });
    lote.delete(vieja);
    await lote.commit();
    nuevoId = ref.id;

  }catch(err){
    console.error('Telekinesis: no se pudo soltar el arma', err);
    toast('No se pudo soltar el arma (✋ sacale el control a mano)');
    return null;
  }
  try{ const mId = mago ? ([...tokens.entries()].find(([, x]) => x === mago) || [''])[0] : ''; teleSueltaPublicar(mId, el.origen); }catch(e){}
  try{ mesaLinea(`🔮 ${el.armaNombre || 'El arma'} cae al piso${mago ? ` (Telekinesis de ${nombreDe(mago)})` : ''}: ${motivo || 'se soltó'}`, 'recordatorio'); }catch(e){}
  return nuevoId;
}
// ¿Quién de los que maneja esta pantalla está pegado al arma (y no es el mago)? → {id, t} o null.
function teleRecuperadorPara(el){
  const mago = teleTokenDe(teleDe(el));
  if(!el || !el.origen || typeof puedoMover !== 'function') return null;
  for(const [id, t] of tokens){
    if(!t || t === mago || !t.fichaId) continue;
    const mio = t.tipo === 'creep' ? soyGM && !((typeof creepPrivadoDe === 'function' && creepPrivadoDe(t.fichaId)) || {}).muerto : puedoMover(t);
    if(!mio || distanciaHex(t, el.origen) > 1) continue;
    if(typeof tokenCaido === 'function' && tokenCaido(t)) continue;
    return {id, t};
  }
  return null;
}
async function teleRecuperar(elId){
  const el = elementos.get(elId), quien = el && teleRecuperadorPara(el);
  if(!quien){ toast('Para recuperarla hay que estar pegado al arma'); return; }
  const mago = teleTokenDe(teleDe(el)), magoId = mago ? ([...tokens.entries()].find(([, x]) => x === mago) || [''])[0] : '';
  if(!mago || typeof contiendaDuelo !== 'function'){ toast('No encuentro al mago: ✋ resolvelo a mano'); return; }
  const nom = el.armaNombre || 'el arma', efEsp = Math.max(1, Math.round(await teleStat(mago, 'dmgesp')));   // (un 0 no se puede tirar: como mínimo, 1)
  const fp = typeof formulaParaValor === 'function' ? formulaParaValor(efEsp) : null, f = (fp && fp.formula) || String(efEsp);
  const t = quien.t, yo = {ref: String(t.fichaId), tipo: t.tipo === 'creep' ? 'creep' : 'pj', nombre: nombreDe(t), uid: t.duenoUid || ''};
  const paso = (nombre, stat, etq, que) => contiendaDuelo({yo, deTokenId: quien.id, aTokenId: magoId, esperar: true, hab: {
    nombre: `${nombre} ${nom}`.slice(0, 60), objetivo: 'enemigo', tira: {stat, etq}, contra: [{modo: 'f0', formula: f, etq: 'Ef.Esp'}], dano: null, efectos: [],
    detalle: `🔮 ${nombreDe(t)} quiere recuperar ${nom}, que flota bajo la Telekinesis de ${nombreDe(mago)}: ${que} Sin No2.`}});
  const c1 = await paso('Atrapar', 'pdg', 'PdG', `primero su PdG contra el Ef.Esp del mago para atraparla; si la atrapa, su Fuerza contra el Ef.Esp para arrancarla.`);
  if(!c1.gana){ toast('✋ La primera tirada no se resolvió: decidilo a mano con la mesa'); return; }
  if(c1.gana !== 'atacante'){ try{ mesaLinea(`🔮 ${nombreDe(t)} no pudo atrapar ${nom}: sigue bajo la Telekinesis de ${nombreDe(mago)}`, 'recordatorio'); }catch(e){} return; }
  const c2 = await paso('Arrancar', 'fue', 'Fuerza', `ya la atrapó; ahora su Fuerza contra el Ef.Esp del mago para arrancarla.`);
  if(!c2.gana){ toast('✋ La segunda tirada no se resolvió: decidilo a mano con la mesa'); return; }
  if(c2.gana !== 'atacante'){ try{ mesaLinea(`🔮 ${nombreDe(t)} atrapó ${nom} pero no pudo arrancarla: sigue bajo la Telekinesis de ${nombreDe(mago)}`, 'recordatorio'); }catch(e){} return; }
  const nuevo = await teleSoltar(elId, `${nombreDe(t)} se la arrancó a la Telekinesis`);
  if(!nuevo) return;
  await new Promise(r => setTimeout(r, 900));   // (que llegue el arma nueva a esta pantalla)
  if(!elementos.get(nuevo)){ toast(`${nom} quedó en el piso: levantala con el clic de siempre`); return; }
  // La levanta sin pagar: se le devuelve el No2 de levantar antes (si al final no la levantó, se le vuelve a cobrar).
  const costo = num(Combatiente.COSTO_LEVANTAR_ARMA) || 0;
  const devolver = async signo => { try{ if(t.tipo === 'creep') await gastarNitrosCreep(t.fichaId, signo * costo); else await gastarNitros(t.fichaId, signo * costo); }catch(e){} };
  try{
    if(t.tipo === 'creep'){ await devolver(-1); await acLevantarArmaDe(t.fichaId, nuevo); }
    else if(!String(t.fichaId).includes(SEP_INVOCACION)){
      const fichaId = t.fichaId, visible = !!(bn && bn.host && !bn.host.hidden && bn.fichaId === fichaId);
      if(!(bn && bn.fichaId === fichaId && bn.S)){ await abrirBotoneraNueva(fichaId, ''); if(bn && !visible) bn.host.hidden = true; }
      if(!(await bnSesionLista(fichaId))){ toast(`${nom} quedó en el piso: levantala con el clic de siempre`); return; }
      if(bn && !visible) bn.host.hidden = true;
      await devolver(-1);
      await bnLevantarArma(nuevo);
    }else{ toast(`${nom} quedó en el piso, al lado: levantala desde su Botonera`); return; }
  }catch(err){ console.error('Telekinesis: no se pudo levantar lo recuperado', err); }
  await new Promise(r => setTimeout(r, 1500));
  if(elementos.get(nuevo)) await devolver(1);   // no la levantó: el No2 que se le había dado vuelve
}

// Conservarla: al empezar el turno del mago (anunciarTurnoEnMapa, js/04, en cada pantalla), quien lo maneja ve el cartel. Una vez por turno.
const teleMantVistos = new Set();
function teleTurnoEmpieza(tokenId){
  const mago = tokens.get(tokenId);
  if(!mago) return;
  const mias = [...elementos.entries()].filter(([, el]) => (el.arma && teleDe(el) && teleTokenDe(teleDe(el)) === mago && teleMagoMio(el))
    || (teleObjDe(el) && teleTokenDe(teleObjDe(el).mago) === mago && teleObjMagoMio(el)));
  if(!mias.length) return;
  const clave = `${iniciativa.ronda}|${iniciativa.turno}|${tokenId}`;
  if(teleMantVistos.has(clave)) return;
  teleMantVistos.add(clave);
  // Recién arrebatada en este mismo turno (el arrebato pasó hace menos de lo que dura un turno): todavía no se paga.
  for(const [elId, el] of mias){
    const creado = el.creado && el.creado.toMillis ? el.creado.toMillis() : 0;
    if(creado && Date.now() - creado < 20000) continue;
    teleMantCartel(elId);
  }
}
function teleSpDe(mago){
  if(mago.tipo === 'creep'){ const sc = creepPrivadoDe(mago.fichaId); return sc ? CreepCalculo.spActual(sc) : 0; }
  const r = (fichasPub.get(String(mago.fichaId).split(SEP_INVOCACION)[0]) || {}).resumen || {};
  return num(r.sp);
}
function teleMantCartel(elId){
  const el = elementos.get(elId), obj = teleObjDe(el), mago = el && teleTokenDe(obj ? obj.mago : teleDe(el));
  if(!el || !mago) return;
  const nom = obj ? (nombreDe(tokens.get(obj.tokenId) || {}) || obj.nombre || 'El objeto') : (el.armaNombre || 'El arma'), sp = teleSpDe(mago), clave = `tele-mant-${elId}`;
  const cerrar = () => AvisoCombate.cartel(clave, null);
  AvisoCombate.cartel(clave, {icono: '🔮', titulo: `Telekinesis · ${nom}`, posicion: 'abajo',
    texto: `Empieza el turno de ${nombreDe(mago)} y ${nom} ${obj ? 'sigue bajo su control. Conservarlo cuesta 1 SP' : 'sigue flotando bajo su control. Conservarla cuesta 1 SP'} (tiene ${fmt(sp)}); si no paga, ${obj ? 'queda libre' : 'cae al piso'}.`,
    botones: [
      {texto: obj ? '🔮 Pagar 1 SP y conservarlo' : '🔮 Pagar 1 SP y conservarla', deshabilitado: sp < 1, titulo: sp < 1 ? 'No le alcanza el SP' : '', alClic: async () => {
        cerrar();
        const cobro = await teleCobrar(mago, 0, 1);
        try{ mesaLinea(`🔮 ${nombreDe(mago)} conserva ${nom} con la Telekinesis${cobro ? ` (pagó ${cobro})` : ' (✋ cobrale 1 SP a mano)'}`, 'recordatorio'); }catch(e){}
      }},
      {texto: obj ? '💨 Soltarlo' : '💨 Soltarla', sec: true, alClic: () => { cerrar(); if(obj) teleObjSoltar(elId, 'no pagó para conservarlo'); else teleSoltar(elId, 'no pagó para conservarla'); }},
    ]});
}

// Que se caiga sola: la pantalla del GM revisa cada 2,5 s (el mago caído, con Stun o sin token).
const teleCayendo = new Set();
setInterval(() => {
  if(typeof soyGM === 'undefined' || !soyGM || typeof elementos === 'undefined') return;
  for(const [elId, el] of elementos){
    const obj = teleObjDe(el);
    if(obj && !teleCayendo.has(elId)){
      const mg = teleTokenDe(obj.mago);
      let mot = '';
      if(!tokens.get(obj.tokenId)) mot = 'el objeto ya no está';
      else if(!mg) mot = 'el mago ya no está en el mapa';
      else if(typeof tokenCaido === 'function' && tokenCaido(mg)) mot = `${nombreDe(mg)} cayó`;
      else{ try{ if(Combatiente.stuneado(confusionEstadosDe(mg))) mot = `${nombreDe(mg)} quedó con Stun`; }catch(e){} }
      if(mot){ teleCayendo.add(elId); teleObjSoltar(elId, mot).finally(() => setTimeout(() => teleCayendo.delete(elId), 5000)); }
      continue;
    }
    if(!el.arma || !teleDe(el) || teleCayendo.has(elId) || teleArrebatando(el)) continue;
    const mago = teleTokenDe(teleDe(el));
    let motivo = '';
    if(!mago) motivo = 'el mago ya no está en el mapa';
    else if(typeof tokenCaido === 'function' && tokenCaido(mago)) motivo = `${nombreDe(mago)} cayó`;
    else{ try{ if(Combatiente.stuneado(confusionEstadosDe(mago))) motivo = `${nombreDe(mago)} quedó con Stun`; }catch(e){} }
    if(!motivo) continue;
    teleCayendo.add(elId);
    teleSoltar(elId, motivo).finally(() => setTimeout(() => teleCayendo.delete(elId), 5000));
  }
}, 2500);

/* ---------- 🔮 Agarrar cualquier objeto inanimado (dueño, 2026-12-01: «que telequinesis permitiera agarrar cualquier objeto del mapa inanimado y
   moverlo. Por ejemplo, si un arma la suelta alguien con desarmar, telequinesis puede agarrar esa arma y usarla como un arma. Pero si hay una caja,
   también la puede mover… los tótems que están arraigados al suelo… no se pueden mover. Pero eso lo vamos a dejar a mano.») ----------
   Al usar la habilidad, en vez de un rival se puede elegir (dueloElegirObjetivoMapa, js/13):
   · un arma en el piso (sin control): no hay duelo; queda flotando bajo el control del mago, como una arrebatada (moverla, atacar, soltarla…);
   · un objeto (un token suelto, sin ficha: una caja, un cofre): se elige adónde llevarlo, dentro del Rango del mago, 1 No2 por casilla que avanza
     (como mover el arma flotando). Lo mueve quien lo puede mover (el GM, o quien lo puso); si no, lo hace la pantalla del GM (momento `tele-objeto`).
   El costo de la habilidad (10 SP y 3 No2) ya lo cobró la Botonera, como siempre. Lo arraigado (un tótem) queda a mano: ✋ la mesa decide. */
const teleArmaEn = c => [...elementos.entries()].find(([, x]) => x.arma && x.origen && x.origen.col === c.col && x.origen.fila === c.fila && !teleDe(x)) || null;
// → true si la casilla tenía un objeto para la Telekinesis (y ya se ocupó de él).
async function teleObjetivoObjeto(yo, mio, h, t){
  if(!mio) return false;
  if(!t){ const a = teleArmaEn(h); if(!a) return false; await teleAgarrarArma(yo, mio, a[0]); return true; }
  if(typeof TokensAuto !== 'undefined' && TokensAuto.esSuelto(t)){ await teleAgarrarObjeto(yo, mio, t); return true; }
  return false;
}
// 🔮 Sobre un objeto que nadie tiene agarrado, la Telekinesis cuesta 5 SP (dueño, 2026-12-01: «cuesta 10 cuando se lo tenés que arrebatar a alguien»):
// la Botonera cobró los 10 de la habilidad; se le devuelven 5.
const TELE_SP_HAB = 10, TELE_SP_SUELTO = 5;
async function teleDevolverSuelto(mio){
  const cobrado = teleSpCobrado > 0 ? teleSpCobrado : TELE_SP_HAB, suelto = Math.ceil(cobrado * TELE_SP_SUELTO / TELE_SP_HAB), sp = cobrado - suelto;
  if(!sp) return '';
  return (await teleCobrar(mio, 0, -sp)) !== null ? ` (cuesta ${suelto} SP: se le devolvieron ${sp})` : ` (✋ devolvele ${sp} SP a mano: sobre algo suelto cuesta ${suelto})`;
}
// ⬆ (P468, 2026-12-12) El nivel 2 cuesta 8 (4 sobre algo suelto): se devuelve la mitad de lo que se cobró (`Duelo.pagoHabTomar`); sin ese dato, 10 → 5.
let teleSpCobrado = 0;
const telePagoListo = yo => { teleSpCobrado = 0; try{ if(yo && yo.ref && typeof Duelo !== 'undefined'){ const p = Duelo.pagoHabTomar ? Duelo.pagoHabTomar(yo.ref) : null; if(p && Number(p.sp) > 0) teleSpCobrado = Number(p.sp); if(Duelo.pagoHab) Duelo.pagoHab(yo.ref, null); } }catch(e){} };   // ya se usó: no queda para devolver
async function teleAgarrarArma(yo, mio, elId){
  const el = elementos.get(elId);
  if(!el) return;
  const rng = Math.max(1, Math.round(await teleStat(mio, 'rng'))), d = distanciaHex(mio, el.origen);
  if(d > rng && !(await AvisoCombate.preguntar(`${el.armaNombre || 'El arma'} está a ${d} casillas y el Rango de ${nombreDe(mio)} es ${rng}. ¿Agarrarla igual? (lo decide la mesa)`, {icono: '🔮', titulo: 'Fuera de rango', si: 'Agarrarla igual'}))) return;
  const it = teleItem(el);
  it._tele = {ref: `${mio.fichaId}|${mio.tipo === 'creep' ? 'creep' : 'pj'}`, tokenId: mio.id, uid: String(mio.duenoUid || ''), nombre: String(nombreDe(mio) || '').slice(0, 40), piso: true};
  try{
    const ref = coleccionElementos().doc(), lote = fbDb.batch();
    lote.set(ref, {tipo: 'flor', origen: {col: el.origen.col, fila: el.origen.fila}, celdas: [0, 0], rotacion: 0, color: '#C9C9C9', alfa: 0, solido: false, invisible: false,
      imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true, arma: true, armaNombre: String(el.armaNombre || it.nombre || 'Arma').slice(0, 60), armaDe: String(el.armaDe || ''),
      armaItem: JSON.stringify(it).slice(0, 6000), duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp()});
    lote.delete(coleccionElementos().doc(elId));
    await lote.commit();
  }catch(err){ console.error('Telekinesis: no se pudo agarrar el arma', err); toast('No se pudo agarrar el arma (✋ a mano)'); return; }
  telePagoListo(yo);
  const dev = await teleDevolverSuelto(mio);
  try{ mesaLinea(`🔮 ${nombreDe(mio)} agarra ${el.armaNombre || 'el arma'} del piso con la Telekinesis: queda flotando, bajo su control${dev}`, 'recordatorio'); }catch(e){}
}
// El pedido de un jugador para mover un objeto que no es suyo: lo hace la pantalla del GM (una sola vez, solo si es de recién).
function teleObjetoRecibido(id, d){
  if(!d || !d.datos || teleVistos.has(id)) return;
  teleVistos.add(id);
  if(!soyGM || !teleReciente(d)) return;
  const x = d.datos;
  if(!x.tokenId || !tokens.get(x.tokenId)) return;
  coleccionTokens().doc(String(x.tokenId)).update({col: Math.round(num(x.col)), fila: Math.round(num(x.fila))}).catch(err => console.error('Telekinesis: el GM no pudo mover el objeto', err));
}

/* ---------- 🔮 Un objeto agarrado queda agarrado (dueño, 2026-12-01: «tendría que mantenerse agarrada hasta que el personaje decida soltarla, a los
   objetos inanimados») ----------
   El agarre se guarda en un elemento del mapa que no se ve (las reglas de Firestore no dejan sumarle un campo nuevo al token): `armaItem` =
   {"_teleObj": {tokenId, nombre}, "_tele": {el mago}}, sin `arma`. No se dibuja como casilla ni se elige con el clic (js/05, js/07): se dibuja como
   el halo alrededor del objeto y el hilo hasta el mago (teleFxDibujar). Igual que el arma: quien maneja al mago lo toca y elige «Moverlo» (1 No2 por
   casilla, dentro de su Rango) o «Soltarlo»; al empezar cada turno del mago, 1 SP para conservarlo; se suelta solo con el mago caído o con Stun, o si
   el objeto ya no está. Soltarlo = se borra el agarre (el halo se deshace en chispas). */
function teleObjDe(el){
  if(!el || el.arma || !el.armaItem || el.armaItem.indexOf('_teleObj') < 0) return null;
  if(el._teleJson === el.armaItem) return el._teleO || null;
  let o = null;
  try{ const x = JSON.parse(el.armaItem); o = x && x._teleObj && x._tele ? {tokenId: String(x._teleObj.tokenId || ''), nombre: String(x._teleObj.nombre || ''), mago: x._tele} : null; }catch(e){}
  el._teleJson = el.armaItem; el._teleO = o;
  return o;
}
const teleAgarreDe = tokenId => [...elementos.entries()].find(([, el]) => { const o = teleObjDe(el); return o && o.tokenId === tokenId; }) || null;
function teleObjMagoMio(el){
  const o = teleObjDe(el), mago = o ? teleTokenDe(o.mago) : null;
  if(!mago || typeof puedoMover !== 'function') return null;
  if(mago.tipo === 'creep') return soyGM ? mago : null;
  return puedoMover(mago) ? mago : null;
}
async function teleAgarrarObjeto(yo, mio, t){
  const tid = t.id || ([...tokens.entries()].find(([, x]) => x === t) || [''])[0];
  if(!tid) return;
  const rng = Math.max(1, Math.round(await teleStat(mio, 'rng'))), nom = nombreDe(t) || 'el objeto';
  if(distanciaHex(mio, t) > rng && !(await AvisoCombate.preguntar(`${nom} está fuera del Rango de ${nombreDe(mio)} (${rng}). ¿Agarrarlo igual? (lo decide la mesa)`, {icono: '🔮', titulo: 'Fuera de rango', si: 'Agarrarlo igual'}))) return;
  telePagoListo(yo);
  const viejo = teleAgarreDe(tid);
  const tele = {ref: `${mio.fichaId}|${mio.tipo === 'creep' ? 'creep' : 'pj'}`, tokenId: mio.id, uid: String(mio.duenoUid || ''), nombre: String(nombreDe(mio) || '').slice(0, 40)};
  let marcaId = null;
  try{
    const ref = coleccionElementos().doc(), lote = fbDb.batch();
    lote.set(ref, {tipo: 'flor', origen: {col: t.col, fila: t.fila}, celdas: [0, 0], rotacion: 0, color: '#000000', alfa: 0, solido: false, invisible: false,
      imagen: '', imgZoom: 1, imgDX: 0, imgDY: 0, fijado: true, armaItem: JSON.stringify({_teleObj: {tokenId: tid, nombre: String(nom).slice(0, 40)}, _tele: tele}),
      duenoUid: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp()});
    if(viejo) lote.delete(coleccionElementos().doc(viejo[0]));   // (lo tenía otro mago: ahora es de este)
    await lote.commit();
    marcaId = ref.id;
  }catch(err){ console.error('Telekinesis: no se pudo agarrar el objeto', err); toast(`No se pudo agarrar ${nom} (✋ a mano)`); return; }
  // El haz, la devolución del SP y la Mesa van en paralelo: enseguida se pide adónde llevarlo (Esc: queda donde está, agarrado).
  teleHazPublicar(mio.id, tid).then(clave => setTimeout(() => teleFinPublicar(clave, true), telePoco() ? 300 : TELE_HAZ_ESPERA)).catch(() => {});
  teleDevolverSuelto(mio).then(dev => { try{ mesaLinea(`🔮 ${nombreDe(mio)} agarra ${nom} con la Telekinesis: queda bajo su control${dev}`, 'recordatorio'); }catch(e){} }).catch(() => {});
  for(let i = 0; i < 20 && !elementos.get(marcaId); i++) await new Promise(r => setTimeout(r, 100));
  if(elementos.get(marcaId)) teleObjMover(marcaId);
}
async function teleObjMover(marcaId){
  const el = elementos.get(marcaId), o = teleObjDe(el), mago = el && teleObjMagoMio(el);
  if(!o || !mago) return;
  const t = tokens.get(o.tokenId);
  if(!t){ toast('Ese objeto ya no está'); return; }
  const rng = Math.max(1, Math.round(await teleStat(mago, 'rng'))), nom = nombreDe(t) || o.nombre || 'el objeto';
  const libre = c => ![...tokens.values()].some(x => x.col === c.col && x.fila === c.fila) && !(typeof elementoSolidoEn === 'function' && elementoSolidoEn(c.col, c.fila));
  elegirDestino(async c => {
    elegirDestinoTerminar();
    const t2 = tokens.get(o.tokenId);
    if(!t2 || !elementos.get(marcaId)) return;
    if(distanciaHex(c, mago) > rng && !(await AvisoCombate.preguntar(`Esa casilla queda fuera del Rango de ${nombreDe(mago)} (${rng}). ¿Llevarlo igual?`, {icono: '🔮', titulo: 'Fuera de rango', si: 'Sí, ahí'}))) return;
    if(!libre(c) && !(await AvisoCombate.preguntar('Esa casilla está ocupada. ¿Dejarlo ahí igual?', {icono: '🔮', titulo: 'Casilla ocupada', si: 'Sí, ahí'}))) return;
    const costo = distanciaHex(c, t2);
    let ok = false;
    try{
      if(soyGM || t2.duenoUid === fbUsuario.uid){ await coleccionTokens().doc(o.tokenId).update({col: c.col, fila: c.fila}); ok = true; }
      else ok = !!(await momentoAbrir({tipo: 'tele-objeto', icono: '', titulo: '', estado: 'listo', datos: {tokenId: o.tokenId, col: c.col, fila: c.fila, por: nombreDe(mago)}}));
    }catch(err){ console.error('Telekinesis: no se pudo mover el objeto', err); }
    if(!ok){ toast(`No se pudo mover ${nom}: ✋ movelo a mano`); return; }
    const cobro = costo > 0 ? await teleCobrar(mago, costo, 0) : '';
    try{ mesaLinea(`🔮 ${nombreDe(mago)} mueve ${nom} ${costo} casilla${costo === 1 ? '' : 's'} con la Telekinesis${costo > 0 ? (cobro ? ` (pagó ${cobro})` : ' (✋ cobrá los No2 a mano)') : ''}`, 'recordatorio'); }catch(e){}
  }, `<b>🔮 Elegí adónde llevar ${esc(nom)}</b> <span>dentro del Rango de ${esc(nombreDe(mago))} (${rng}) · 1 No2 por casilla · Esc o clic derecho: queda donde está</span>`, true, null,
  {desde: mago, rango: rng, minimo: 0, ok: c => libre(c) && !(c.col === t.col && c.fila === t.fila)});
}
async function teleObjSoltar(marcaId, motivo){
  const el = elementos.get(marcaId), o = teleObjDe(el);
  if(!o) return false;
  const t = tokens.get(o.tokenId), mago = teleTokenDe(o.mago);
  try{ await coleccionElementos().doc(marcaId).delete(); }
  catch(err){ console.error('Telekinesis: no se pudo soltar el objeto', err); toast('No se pudo soltar (✋ a mano)'); return false; }
  if(t){ try{ const mId = mago ? ([...tokens.entries()].find(([, x]) => x === mago) || [''])[0] : ''; teleSueltaPublicar(mId, t); }catch(e){} }
  try{ mesaLinea(`🔮 ${o.nombre || 'El objeto'} queda libre${mago ? ` (Telekinesis de ${nombreDe(mago)})` : ''}: ${motivo || 'lo soltó'}`, 'recordatorio'); }catch(e){}
  return true;
}
// El clic en un objeto agarrado (js/06, antes de seleccionarlo): si esta pantalla maneja al mago, el menú. → true si era eso.
function teleObjClic(tokenId){
  const a = teleAgarreDe(tokenId);
  if(!a || !teleObjMagoMio(a[1])) return false;
  const o = teleObjDe(a[1]), mago = teleObjMagoMio(a[1]), nom = nombreDe(tokens.get(tokenId) || {}) || o.nombre || 'El objeto';
  AvisoCombate.mostrar({clave: 'tele-menu', icono: '🔮', titulo: `${nom} · Telekinesis`, texto: `${nom} está bajo el control de ${nombreDe(mago)}. ¿Qué hace con él?`,
    botones: [
      {texto: '🔮 Moverlo (1 No2 por casilla)', alClic: () => { AvisoCombate.cerrar(); teleObjMover(a[0]); }},
      {texto: '💨 Soltarlo', sec: true, alClic: () => { AvisoCombate.cerrar(); teleObjSoltar(a[0], 'lo soltó'); }},
      {texto: 'Nada', sec: true, alClic: () => AvisoCombate.cerrar()},
    ]});
  return true;
}
