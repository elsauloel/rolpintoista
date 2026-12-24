/* ---------- 🚶 El token camina su recorrido (dueño, 2026-12-06) ----------
   «Que el movimiento no solo marque la estela, sino que marque el mismo movimiento del token: al soltar el token se desplace de hexágono en
   hexágono, y a medida que va desplazando va borrando la línea con numeritos».
   - Al arrastrar (js/05 calcularDisposicion): el token se queda en su casilla; al mouse lo sigue una sombra (`caminataSombra`).
   - Al soltar (js/07 moverToken, la propia) o al llegar el movimiento de otro con su camino (js/09): `caminataEmpezar(id, celdas)`; el token
     recorre las casillas una por una (CAMINA_PASO_MS cada paso, con un leve salto) y la línea con los numeros se borra detrás de él
     (js/05: `caminataDesde(id)` = desde qué paso se sigue dibujando la estela).
   Con «Menos animaciones» el token salta a su casilla, como antes. */
const CAMINA_PASO_MS = 290;   // (dueño, 2026-12-06: «un poquito más lenta»; antes 190)
// 💢 Algo corta el movimiento (dueño, 2026-12-06: «el token como que va a avanzar al siguiente casillero, vuelve porque hay algo que interrumpe ese
// movimiento y vibra un poco; y ahí aparece el cartel»): al llegar, amaga hacia la casilla que seguía, vuelve y tiembla.
const FRENO_AMAGO_MS = 520, FRENO_TIEMBLA_MS = 460, FRENO_MS = FRENO_AMAGO_MS + FRENO_TIEMBLA_MS;
const caminatas = new Map();   // tokenId → {celdas, t0, llega, fin, freno: {col, fila}|null}
function caminataEmpezar(id, celdas, freno){
  if(!id || !celdas || celdas.length < 1 || (typeof mapaMenosAnim === 'function' && mapaMenosAnim())) return;
  const cs = celdas.map(c => ({col: c.col, fila: c.fila}));
  if(cs.length < 2 && !freno) return;
  const ya = caminatas.get(id);
  if(ya && ya.espera && ya.celdas.length === cs.length){ ya.espera = false; return; }   // ya venía caminando (caminataAnticipar): sigue igual
  const t0 = performance.now(), llega = t0 + (cs.length - 1) * CAMINA_PASO_MS;
  const fr = freno && Number.isFinite(Number(freno.col)) ? {col: Number(freno.col), fila: Number(freno.fila)} : null;
  caminatas.set(id, {celdas: cs, t0, llega, fin: llega + (fr ? FRENO_MS : 0), freno: fr});
  if(typeof tunelFlotantesAnotar === 'function') tunelFlotantesAnotar(id, cs, t0, CAMINA_PASO_MS);   // 🕳 el «−2 No2» al dejar la tierra removida (js/46)
  pedirDibujo();
}
// El amago sin caminar (lo frenan en el primer paso: queda en su casilla). → promesa que se cumple al terminar.
function caminataFrenoSolo(id, celda, freno){
  if(!celda || !freno) return Promise.resolve();
  caminataEmpezar(id, [celda], freno);
  return caminataEspera(id);
}
// → {i, k}: el paso en curso (i: de la casilla i a la i+1) y cuánto va de él (0..1); null si no camina. (Durante el amago: {c, frenando: 0..1}.)
function caminataEstado(id){
  const c = caminatas.get(id);
  if(!c) return null;
  const ahora = performance.now();
  if(ahora >= c.fin){
    if(c.espera) return {c, quieto: true};   // llegó antes de que se confirmara el movimiento: espera en la última casilla
    caminatas.delete(id); return null;
  }
  if(ahora >= c.llega) return {c, frenando: (ahora - c.llega) / FRENO_MS, ms: ahora - c.llega};
  const u = (ahora - c.t0) / CAMINA_PASO_MS, i = Math.min(c.celdas.length - 2, Math.floor(u));
  return {c, i, k: u - i};
}
// ⏱ Que arranque apenas se suelta (js/08 confirmarRuta): cobrar los No2 de una ficha va y vuelve de Firebase (a veces 1–2 s) y recién después se
// mueve. Camina ya; si llega antes, espera en la última casilla (`espera`) hasta que moverToken lo confirme; si el cobro falla, caminataCancelar.
function caminataAnticipar(id, celdas, vista, freno){
  if(!id || !celdas || celdas.length < 2 || (typeof mapaMenosAnim === 'function' && mapaMenosAnim())) return;
  caminataEmpezar(id, celdas, freno);
  const c = caminatas.get(id);
  if(!c) return;
  c.espera = true;
  estelas.set(id, {celdas: (vista && vista.length > celdas.length ? vista : celdas).slice(), hasta: Date.now() + ESTELA_MS, camino: true});
}
function caminataCancelar(id){
  const c = caminatas.get(id);
  if(c && c.espera){ caminatas.delete(id); estelas.delete(id); pedirDibujo(); }
}
// 💢 El amago en todas las pantallas (dueño, 2026-12-06: «hacé los cambios del amago para todos, aunque haya que cambiar las reglas de Firebase»):
// el token guarda `freno: [col, fila, n]` (la casilla que seguía y un número nuevo cada vez); js/09, al ver un `n` nuevo, amaga igual
// (con el camino nuevo, al final de la caminata; sin camino —frenado en el primer paso—, ahí nomás).
function caminataFrenoDato(t, freno){
  if(!t || !freno || !Number.isFinite(Number(freno.col))) return null;
  t.frenoN = 1 + Math.floor(Math.random() * 999998);   // (en este mismo token: así la vuelta de Firebase no lo repite acá)
  return [Math.round(Number(freno.col)), Math.round(Number(freno.fila)), t.frenoN];
}
// Guarda el movimiento; si Firebase todavía no acepta `freno` (las reglas sin pegar), lo guarda igual sin él.
async function caminataGuardar(doc, datos){
  try{ await doc.update(datos); }
  catch(err){
    if(!datos.freno || err.code !== 'permission-denied') throw err;
    const {freno, ...sin} = datos;
    console.warn('💢 El amago no se guardó para las otras pantallas (¿faltan pegar las reglas de Firebase?)');
    await doc.update(sin);
  }
}
// Frenado en el primer paso (no se movió): solo el amago, para los demás.
function caminataFrenoPublicar(id, freno){
  const t = tokens.get(id), fd = caminataFrenoDato(t, freno);
  if(!fd) return;
  coleccionTokens().doc(id).update({freno: fd}).catch(err => console.warn('💢 El amago no se guardó para las otras pantallas:', err && err.code));
}
// js/09: lo que llegó de Firebase. → la casilla del amago si es nuevo, o null.
function caminataFrenoRecibido(previo, d){
  const f = Array.isArray(d.freno) && d.freno.length === 3 ? d.freno.map(v => Math.round(Number(v) || 0)) : null;
  if(!f || !f[2] || (previo && previo.frenoN === f[2])) return null;
  return {col: f[0], fila: f[1], n: f[2]};
}
// 💢 Sacudidas sueltas (el cepo que se cierra, js/19): tokenId → {t0, dur, amp}.
const sacudidas = new Map();
function caminataSacudir(id, dur, amp){
  if(typeof mapaMenosAnim === 'function' && mapaMenosAnim()) return;
  sacudidas.set(id, {t0: performance.now(), dur: dur || 400, amp: amp || 0.07}); pedirDibujo();
}
const temblor = (ms, dur, amp) => { const u = Math.min(1, ms / dur); return Math.sin(ms / 1000 * 2 * Math.PI * 17) * HEX * amp * (1 - u); };
// Dónde se dibuja el token mientras camina (js/05 calcularDisposicion), o null.
function caminataPosToken(id){
  const e = caminataEstado(id);
  if(!e){
    const s = sacudidas.get(id), t = tokens.get(id);
    if(!s || !t) return null;
    const ms = performance.now() - s.t0;
    if(ms >= s.dur){ sacudidas.delete(id); return null; }
    const p = hexCentro(t.col, t.fila);
    return {x: p.x + temblor(ms, s.dur, s.amp), y: p.y};
  }
  if(e.quieto){ const u = e.c.celdas[e.c.celdas.length - 1]; return hexCentro(u.col, u.fila); }
  if(e.frenando !== undefined){
    const u = e.c.celdas[e.c.celdas.length - 1], a = hexCentro(u.col, u.fila), b = hexCentro(e.c.freno.col, e.c.freno.fila);
    if(e.ms < FRENO_AMAGO_MS){   // sale hacia la casilla que seguía (un tercio) y rebota para atrás
      const v = e.ms / FRENO_AMAGO_MS, k = v < 0.55 ? Math.sin(v / 0.55 * Math.PI / 2) : Math.cos((v - 0.55) / 0.45 * Math.PI / 2);
      return {x: a.x + (b.x - a.x) * 0.45 * k, y: a.y + (b.y - a.y) * 0.45 * k - Math.sin(Math.PI * Math.min(1, v / 0.55)) * HEX * 0.08};
    }
    return {x: a.x + temblor(e.ms - FRENO_AMAGO_MS, FRENO_TIEMBLA_MS, 0.11), y: a.y};   // y tiembla
  }
  const a = hexCentro(e.c.celdas[e.i].col, e.c.celdas[e.i].fila), b = hexCentro(e.c.celdas[e.i + 1].col, e.c.celdas[e.i + 1].fila);
  const k = e.k < 0.5 ? 2 * e.k * e.k : 1 - Math.pow(-2 * e.k + 2, 2) / 2;   // suave al salir y al llegar a cada casilla
  return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(Math.PI * e.k) * HEX * 0.12};
}
// Desde qué casilla de su recorrido se sigue dibujando la estela (las que ya pisó, borradas); −1 si no camina.
function caminataDesde(id){
  const e = caminataEstado(id);
  return !e ? -1 : (e.frenando !== undefined || e.quieto) ? e.c.celdas.length - 1 : e.i + (e.k >= 0.5 ? 1 : 0);
}
// La sombra del token al mouse mientras se arrastra (js/05, después de las estelas).
function caminataSombra(z){
  if(!arrastre || arrastre.libre || !tokens.has(arrastre.id) || !arrastre.movio) return;
  const t = tokens.get(arrastre.id);
  ctx.save();
  ctx.globalAlpha = 0.45;
  trazarPuntos(verticesHex(arrastre.x, arrastre.y, HEX * 0.68));
  ctx.fillStyle = t && t.color ? t.color : '#888'; ctx.fill();
  ctx.setLineDash([6 / z, 4 / z]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 / z; ctx.stroke();
  ctx.restore();
}
// ⏳ Lo que pasa al llegar (dueño, 2026-12-06: «que la trampa solo se dispare visualmente cuando el token ocupa el hexágono que la activa, para
// tener la sensación de iba caminando lo más bien y de pronto caí en una trampa»): las trampas, las zonas de la casilla de llegada, la
// oportunidad y sus avisos esperan a que el token termine de caminar. → una promesa que se cumple al llegar (enseguida si no camina).
function caminataEspera(id){
  const c = caminatas.get(id);
  if(!c) return Promise.resolve();
  return new Promise(ok => setTimeout(ok, Math.max(0, c.fin - performance.now()) + 60));
}
// Que el dibujo siga mientras hay algo en movimiento (js/05).
function caminataAnima(){
  const ahora = performance.now();
  sacudidas.forEach((s, id) => { if(ahora - s.t0 > s.dur) sacudidas.delete(id); });
  caminatas.forEach((c, id) => { if(ahora > c.fin && !c.espera) caminatas.delete(id); });
  return caminatas.size > 0 || sacudidas.size > 0 || cepos.length > 0;
}

/* ---------- 🪤 El cepo (dueño, 2026-12-06): «si se activa una trampa, que aparezca una animación como que del suelo surge una trampa de osos que se
   cierra sobre el token; y después, el cartel de pisaste una trampa». Por ahora la misma animación para todas las trampas que se pisan (después se
   verá si vale la pena una distinta por trampa). La lanza js/19 al llegar el momento de la trampa, en todas las pantallas; el cartel espera. */
const CEPO_MS = 1500, CEPO_CIERRA = 0.42;   // (a qué altura de la animación se cierra)
const cepos = [], cepoUltimo = new Map();   // {tokenId, desde}; tokenId → cuándo empezó el último (para no repetirlo)
// → cuántos ms le faltan (para que el cartel espere). El mismo token dentro de los 8 s: no se repite (quien lo movió ya lo lanzó al llegar, js/08).
function cepoEmpezar(tokenId){
  if(!tokenId || !tokens.has(tokenId) || (typeof mapaMenosAnim === 'function' && mapaMenosAnim())) return 0;
  const ahora = performance.now(), ya = cepoUltimo.get(tokenId);
  if(ya !== undefined && ahora - ya < 8000) return Math.max(0, ya + CEPO_MS - ahora);
  cepoUltimo.set(tokenId, ahora);
  cepos.push({tokenId, desde: ahora, sacudio: false});
  pedirDibujo();
  return CEPO_MS;
}
function cepoDibujar(z){
  const ahora = performance.now();
  for(let i = cepos.length - 1; i >= 0; i--){
    const fx = cepos[i], t = tokens.get(fx.tokenId), edad = ahora - fx.desde;
    if(!t || edad > CEPO_MS){ cepos.splice(i, 1); continue; }
    const u = edad / CEPO_MS;
    if(!fx.sacudio && u >= CEPO_CIERRA){ fx.sacudio = true; caminataSacudir(fx.tokenId, 420, 0.08); }
    const vt = caminataPosToken(fx.tokenId), p = vt || hexCentro(t.col, t.fila);
    const R = HEX * 0.95;
    const sube = Math.min(1, u / 0.22), subeK = 1 - Math.pow(1 - sube, 3);   // sale del suelo
    const cierra = u < 0.22 ? 0 : Math.min(1, (u - 0.22) / (CEPO_CIERRA - 0.22)), cierraK = cierra * cierra * cierra;   // se cierra de golpe
    const apaga = u < 0.78 ? 1 : Math.max(0, 1 - (u - 0.78) / 0.22);
    ctx.save();
    ctx.translate(p.x, p.y + HEX * 0.05);
    ctx.globalAlpha = apaga;
    // El agujero en el suelo.
    ctx.beginPath(); ctx.ellipse(0, R * 0.35, R * 1.05 * subeK, R * 0.38 * subeK, 0, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(20,12,8,0.55)'; ctx.fill();
    // Las dos mandíbulas: medio aro con dientes hacia adentro; abiertas, cada una lejos y acostada; al cerrar, se juntan sobre el token.
    const abre = 1 - cierraK, esc = 0.35 + 0.65 * subeK;
    [-1, 1].forEach(lado => {
      ctx.save();
      ctx.translate(lado * R * 0.95 * abre, R * 0.25 * abre);
      ctx.scale(esc, esc * (0.45 + 0.55 * cierraK));   // acostada → parada
      const a0 = lado > 0 ? -Math.PI / 2 : Math.PI / 2, a1 = lado > 0 ? Math.PI / 2 : 3 * Math.PI / 2;
      // los dientes
      ctx.beginPath();
      const nd = 5;
      for(let k = 0; k < nd; k++){
        const a = a0 + (a1 - a0) * (k + 0.5) / nd, aa = a - 0.16, ab = a + 0.16;
        ctx.moveTo(Math.cos(aa) * R * 0.86, Math.sin(aa) * R * 0.86);
        ctx.lineTo(Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5);
        ctx.lineTo(Math.cos(ab) * R * 0.86, Math.sin(ab) * R * 0.86);
      }
      ctx.fillStyle = '#e4e7ec'; ctx.fill();
      ctx.strokeStyle = '#3a3d44'; ctx.lineWidth = 1.5 / z; ctx.stroke();
      // el aro
      ctx.beginPath(); ctx.arc(0, 0, R * 0.9, a0, a1);
      ctx.strokeStyle = '#2b2d33'; ctx.lineWidth = 15 / z; ctx.stroke();
      ctx.strokeStyle = '#a3a9b3'; ctx.lineWidth = 10 / z; ctx.stroke();
      ctx.restore();
    });
    // El golpe al cerrarse: un destello y astillas de tierra.
    if(u >= CEPO_CIERRA && u < CEPO_CIERRA + 0.2){
      const w = (u - CEPO_CIERRA) / 0.2;
      ctx.beginPath(); ctx.arc(0, 0, R * (0.9 + 0.5 * w), 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(255,240,200,${0.8 * (1 - w)})`; ctx.lineWidth = 5 / z; ctx.stroke();
      for(let k = 0; k < 10; k++){
        const a = k / 10 * 2 * Math.PI + 0.3, d = R * (0.9 + 0.7 * w);
        ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.7 + R * 0.2, (4 - 3 * w) / z, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(120,90,60,${1 - w})`; ctx.fill();
      }
    }
    ctx.restore();
  }
  return cepos.length > 0;
}
