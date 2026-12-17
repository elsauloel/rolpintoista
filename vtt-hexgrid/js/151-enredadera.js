/* ---------- 🌿 La Enredadera del Summoner (2026-12-05, dueño) ----------
   Solo el dibujo y el fuego; la habilidad (5 SP, 3 turnos, atrapa con el Especial contra la Fuerza…) está en docs/lista-de-diseno.md.
   Una zona es enredadera si su estado lleva `superficie: 'enredadera'` o si se llama «Enredadera…».
     🌱 Aparece creciendo de un hexágono al siguiente: si la dibujó con un trazo (forma libre), en el orden del trazo, como la lava; si no,
        desde el centro hacia afuera. En cada casilla brotan raíces que se enroscan y se tocan con las de la casilla vecina, y les salen hojas.
     🍂 Al irse (vence, la anulan, la sacan): se seca (de verde a marrón) y se mete en el suelo, de la última casilla a la primera (js/149).
     🔥 Con fuego: si una zona de fuego pisa aunque sea una casilla, se quema entera (lo hace el GM: la borra). El fuego la recorre casilla por
        casilla desde donde la tocó, despacio al principio y cada vez más rápido; quedan brasas y humo (js/149).
   Referencias del dueño y de Claude: Entangle de Baldur's Gate 3, las Entangling Roots de Malfurion (Heroes of the Storm), las raíces de God of War. */
function esEnredadera(el){
  if(!el || !el.zona) return false;
  if(typeof superficieDe === 'function' && superficieDe(el) === 'enredadera') return true;
  return /^enredadera/i.test(String(el.zonaNombre || '').trim());
}
const ENR_PASO = 380, ENR_CRECE = 950;   // ms entre una casilla y la siguiente, y lo que tarda cada una en crecer
const enrClave = c => c.col + ',' + c.fila;
// El orden en que crece: el del trazo (forma libre) o, si no, por anillos desde la casilla del centro.
function enredaderaOrden(el, celdas){
  if(el && el.tipo === 'libre') return new Map(celdas.map((c, i) => [enrClave(c), i]));
  const ps = celdas.map(c => hexCentro(c.col, c.fila));
  const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length, cy = ps.reduce((s, p) => s + p.y, 0) / ps.length;
  let c0 = celdas[0], dm = Infinity;
  celdas.forEach((c, i) => { const d = Math.hypot(ps[i].x - cx, ps[i].y - cy); if(d < dm){ dm = d; c0 = c; } });
  return enrDistancias(celdas, [c0]);
}
function enrDistancias(celdas, semillas){
  const mias = new Set(celdas.map(enrClave)), dist = new Map(semillas.map(c => [enrClave(c), 0])), cola = semillas.slice();
  while(cola.length){
    const c = cola.shift(), d = dist.get(enrClave(c));
    vecinosDeCasilla(c).forEach(v => { const k = enrClave(v); if(mias.has(k) && !dist.has(k)){ dist.set(k, d + 1); cola.push(v); } });
  }
  celdas.forEach(c => { if(!dist.has(enrClave(c))) dist.set(enrClave(c), 0); });
  return dist;
}
const enrMezcla = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const ENR_VERDE = [70, 128, 46], ENR_VERDE_OSC = [30, 62, 24], ENR_SECO = [122, 92, 52], ENR_SECO_OSC = [62, 44, 26], ENR_QUEMADO = [26, 20, 18];
// El color del tallo: verde → seco (w) → carbón (q).
function enrColor(w, quemado, oscuro){
  let c = enrMezcla(oscuro ? ENR_VERDE_OSC : ENR_VERDE, oscuro ? ENR_SECO_OSC : ENR_SECO, w);
  if(quemado > 0) c = enrMezcla(c, ENR_QUEMADO, quemado);
  return c;
}
// Un tallo: de (x0,y0) a (x1,y1), ondulado, dibujado hasta la fracción `q`. Devuelve la punta y el rumbo.
function enrTallo(x0, y0, x1, y1, q, sem, onda){
  const n = 14, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const fase = sem * Math.PI * 2, amp = HEX * onda;
  let px = x0, py = y0, ang = Math.atan2(dy, dx);
  ctx.moveTo(x0, y0);
  const hasta = Math.max(0, Math.min(1, q)) * n;
  for(let i = 1; i <= Math.ceil(hasta); i++){
    const t = Math.min(i, hasta) / n, o = Math.sin(t * Math.PI * 2.2 + fase) * amp * Math.sin(t * Math.PI);
    const x = x0 + dx * t + nx * o, y = y0 + dy * t + ny * o;
    ang = Math.atan2(y - py, x - px); px = x; py = y;
    ctx.lineTo(x, y);
  }
  return {x: px, y: py, ang};
}
function enrHoja(x, y, ang, s, color){
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(s * 0.5, -s * 0.42, s, 0); ctx.quadraticCurveTo(s * 0.5, s * 0.42, 0, 0);
  ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}
function enrRulo(x, y, ang, s, q){   // el zarcillo enroscado en la punta
  if(q <= 0) return;
  const vueltas = 1.6 * q;
  ctx.moveTo(x, y);
  for(let i = 1; i <= 16; i++){
    const t = i / 16 * vueltas, r = s * (1 - t / 2.2);
    ctx.lineTo(x + Math.cos(ang + t * Math.PI * 2) * r - Math.cos(ang) * s, y + Math.sin(ang + t * Math.PI * 2) * r - Math.sin(ang) * s);
  }
}
/* El dibujo. `crece(c)` → 0..1 (cuánto creció cada casilla), `seco(c)` → 0..1 (verde → marrón), `quema(c)` → 0..1 (se carboniza),
   `alfa(c)` → 0..1. Sin opciones: entera, verde. */
function enredaderaDibujar(celdas, z, o){
  o = o || {};
  const crece = o.crece || (() => 1), seco = o.seco || (() => 0), quema = o.quema || (() => 0), alfa = o.alfa || (() => 1);
  const mias = new Set(celdas.map(enrClave));
  const lw = Math.max(1.2 / z, HEX * 0.07);
  // 1) El suelo removido, oscuro y verdoso.
  ctx.save();
  celdas.forEach(c => {
    const q = crece(c), a = alfa(c); if(q <= 0 || a <= 0) return;
    const p = hexCentro(c.col, c.fila), r = HEX * 1.02 * Math.min(1, q * 1.25);
    const col = enrColor(seco(c), quema(c), true);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(${col},${(0.55 * a).toFixed(3)})`); g.addColorStop(0.75, `rgba(${col},${(0.4 * a).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
  // 2) Los tallos: los que unen con las casillas vecinas (gruesos) y los que salen sueltos (finos, con rulo).
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const puntas = [];
  for(const pasada of [0, 1]){   // 0: el borde oscuro; 1: el tallo
    celdas.forEach(c => {
      const q = crece(c), a = alfa(c); if(q <= 0 || a <= 0) return;
      const p = hexCentro(c.col, c.fila), w = seco(c), qm = quema(c);
      const col = enrColor(w, qm, pasada === 0);
      ctx.strokeStyle = `rgba(${col},${a.toFixed(3)})`;
      // hacia las vecinas de la enredadera: cada una dibuja su mitad
      ctx.lineWidth = (pasada === 0 ? lw * 1.9 : lw * 1.25) * (0.6 + 0.4 * q);
      ctx.beginPath();
      vecinosDeCasilla(c).forEach(v => {
        if(!mias.has(enrClave(v))) return;
        const pv = hexCentro(v.col, v.fila), mx = (p.x + pv.x) / 2, my = (p.y + pv.y) / 2;
        const sem = superficieAzar(Math.min(c.col, v.col) * 7 + Math.max(c.col, v.col), Math.min(c.fila, v.fila) * 5 + Math.max(c.fila, v.fila), 801);
        enrTallo(p.x, p.y, mx, my, q, sem, 0.12);
      });
      ctx.stroke();
      // los sueltos, que se enroscan
      ctx.lineWidth = pasada === 0 ? lw * 1.35 : lw * 0.8;
      ctx.beginPath();
      const n = 4;
      for(let i = 0; i < n; i++){
        const sem = superficieAzar(c.col, c.fila, 810 + i), ang = (i / n + sem * 0.22) * Math.PI * 2, largo = HEX * (0.55 + 0.35 * superficieAzar(c.col, c.fila, 820 + i));
        const qi = Math.max(0, Math.min(1, (q - 0.12 * i / n) / (1 - 0.12)));
        const t = enrTallo(p.x, p.y, p.x + Math.cos(ang) * largo, p.y + Math.sin(ang) * largo, qi, sem, 0.18);
        if(qi > 0.75){ enrRulo(t.x, t.y, t.ang + (sem > 0.5 ? 1 : -1) * 1.2, HEX * 0.11, (qi - 0.75) / 0.25); }
        if(pasada === 1) puntas.push({c, x: t.x, y: t.y, ang: t.ang, q: qi, sem, w, qm, a, p});
      }
      ctx.stroke();
    });
  }
  // 3) Las hojas (aparecen al final del crecimiento) y unas espinas.
  puntas.forEach(t => {
    if(t.q < 0.45) return;
    const k = Math.min(1, (t.q - 0.45) / 0.45), quedan = 1 - t.qm;
    if(quedan <= 0.05) return;
    const verde = enrMezcla([86, 156, 58], [150, 112, 60], t.w), col = t.qm > 0 ? enrMezcla(verde, ENR_QUEMADO, t.qm) : verde;
    const s = HEX * 0.2 * k * quedan;
    const xm = (t.p.x + t.x) / 2, ym = (t.p.y + t.y) / 2;
    enrHoja(xm, ym, t.ang + (t.sem > 0.5 ? 0.9 : -0.9), s, `rgba(${col},${(t.a * 0.95).toFixed(3)})`);
    enrHoja(t.x, t.y, t.ang - (t.sem > 0.5 ? 0.6 : -0.6), s * 0.8, `rgba(${enrMezcla(col, [20, 40, 16], 0.15)},${(t.a * 0.95).toFixed(3)})`);
    // espina
    ctx.beginPath();
    const ex = t.p.x + (t.x - t.p.x) * 0.3, ey = t.p.y + (t.y - t.p.y) * 0.3, a2 = t.ang + Math.PI / 2;
    ctx.moveTo(ex - Math.cos(t.ang) * HEX * 0.03, ey - Math.sin(t.ang) * HEX * 0.03);
    ctx.lineTo(ex + Math.cos(a2) * HEX * 0.08 * k, ey + Math.sin(a2) * HEX * 0.08 * k);
    ctx.lineTo(ex + Math.cos(t.ang) * HEX * 0.03, ey + Math.sin(t.ang) * HEX * 0.03);
    ctx.fillStyle = `rgba(${enrColor(t.w, t.qm, true)},${t.a.toFixed(3)})`; ctx.fill();
  });
  ctx.restore();
}
// Lo llama superficieDibujar (js/50): la enredadera quieta, o creciendo si es nueva.
function enredaderaSuperficie(el, celdas, z){
  if(typeof zonaEnPantalla === 'function' && typeof zonaForma === 'function' && !zonaEnPantalla(zonaForma(celdas))) return {anima: false, sinBorde: true};
  const orden = enredaderaOrden(el, celdas), max = Math.max(0, ...orden.values());
  const total = ENR_PASO * max + ENR_CRECE;
  const ap = zonaApareceK(el, celdas, total);
  if(ap){
    const t = ap.k * total;
    enredaderaDibujar(celdas, z, {crece: c => Math.max(0, Math.min(1, (t - (orden.get(enrClave(c)) || 0) * ENR_PASO) / ENR_CRECE))});
    return {anima: true, sinBorde: true};
  }
  enredaderaDibujar(celdas, z);
  return {anima: false, sinBorde: true};
}

/* 🍂 Se va (js/149, tipo 'enredadera'): primero se seca toda, después se mete en el suelo de la última casilla a la primera. */
const ENR_SE_VA_MS = 3000;
function enredaderaSeVaDibujar(f, k, z){
  if(!f.orden) f.orden = enredaderaOrden(f.el, f.celdas);
  const max = Math.max(0, ...f.orden.values()) || 1;
  const w = zsvSuave(zsvEntra(k, 0, 0.35));
  enredaderaDibujar(f.celdas, z, {
    seco: () => w,
    crece: c => { const d = 1 - (f.orden.get(enrClave(c)) || 0) / max, a = 0.3 + 0.35 * d; return 1 - zsvSuave(zsvEntra(k, a, a + 0.35)); },
    alfa: c => { const d = 1 - (f.orden.get(enrClave(c)) || 0) / max, a = 0.45 + 0.35 * d; return 1 - zsvEntra(k, a, a + 0.25); },
  });
}
/* 🔥 Se quema (js/149, tipo 'enredaquema'): el fuego arranca en las casillas que pisa el fuego y corre por la enredadera; cada anillo tarda un
   poco menos que el anterior (lento al principio, cada vez más rápido). En cada casilla: llamarada, el tallo se carboniza y se encoge, brasas y humo. */
const ENR_QUEMA_T0 = 750, ENR_QUEMA_ACELERA = 0.72, ENR_QUEMA_ARDE = 1000, ENR_QUEMA_COLA = 1400;
function enrQuemaInicio(d){ let s = 0; for(let i = 0; i < d; i++) s += ENR_QUEMA_T0 * Math.pow(ENR_QUEMA_ACELERA, i); return s; }
function enredaderaQuemaPreparar(f){
  const fuego = new Set();
  elementos.forEach(x => { if(esFuego(x)) try{ celdasDeElemento(x).forEach(c => fuego.add(enrClave(c))); }catch(err){} });
  let sem = f.celdas.filter(c => fuego.has(enrClave(c)));
  if(!sem.length) sem = f.celdas.filter(c => vecinosDeCasilla(c).some(v => fuego.has(enrClave(v))));
  if(!sem.length) sem = [f.celdas[0]];
  f.dist = enrDistancias(f.celdas, sem);
  const max = Math.max(0, ...f.dist.values());
  f.ms = enrQuemaInicio(max) + ENR_QUEMA_ARDE + ENR_QUEMA_COLA;
}
function enredaderaQuemaDibujar(f, k, z){
  if(!f.dist) enredaderaQuemaPreparar(f);
  const t = k * f.ms, b = c => (t - enrQuemaInicio(f.dist.get(enrClave(c)) || 0)) / ENR_QUEMA_ARDE;
  enredaderaDibujar(f.celdas, z, {
    seco: c => Math.max(0, Math.min(1, b(c) + 0.6)),
    quema: c => Math.max(0, Math.min(1, b(c) * 1.3)),
    crece: c => 1 - 0.85 * zsvSuave(Math.max(0, Math.min(1, b(c) - 0.15))),
    alfa: c => 1 - zsvEntra(b(c), 0.7, 1.5),
  });
  // Las llamaradas y las brasas, casilla por casilla.
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  f.celdas.forEach(c => {
    const x = b(c); if(x < -0.15 || x > 2.4) return;
    const p = hexCentro(c.col, c.fila);
    if(x < 1.3){
      const g = Math.max(0, Math.min(1, (x + 0.15) / 0.5)), al = x < 0.9 ? 0.85 * g : 0.85 * (1.3 - x) / 0.4, rad = HEX * (0.4 + 0.7 * g);
      const gr = ctx.createRadialGradient(p.x, p.y - HEX * 0.1, 0, p.x, p.y, rad);
      gr.addColorStop(0, `rgba(255,236,160,${al.toFixed(3)})`); gr.addColorStop(0.45, `rgba(255,140,36,${(al * 0.8).toFixed(3)})`); gr.addColorStop(1, 'rgba(190,40,0,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.fill();
      const ahora = performance.now() / 1000;
      for(let i = 0; i < 5; i++){   // lenguas que suben y titilan
        const sem = superficieAzar(c.col, c.fila, 840 + i), ang = sem * Math.PI * 2, d = HEX * 0.45 * sem;
        const tit = 0.75 + 0.25 * Math.sin(ahora * (9 + 4 * sem) + sem * 20);
        const lx = p.x + Math.cos(ang) * d, ly = p.y + Math.sin(ang) * d * 0.7 - HEX * 0.45 * g * tit;
        ctx.beginPath(); ctx.ellipse(lx, ly, HEX * 0.09 * (1 + g), HEX * 0.26 * g * tit, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,${170 + 70 * sem | 0},70,${(al * 0.7).toFixed(3)})`; ctx.fill();
      }
    }
    if(x > 0.6){   // brasas que se apagan
      const al = Math.max(0, 1 - (x - 0.6) / 1.8);
      for(let i = 0; i < 6; i++){
        const sx = p.x + (superficieAzar(c.col, c.fila, 860 + i) - 0.5) * HEX * 1.2, sy = p.y + (superficieAzar(c.col, c.fila, 870 + i) - 0.5) * HEX * 1.0;
        const tit = 0.6 + 0.4 * Math.sin(performance.now() / 160 + i * 1.7 + c.col);
        ctx.fillStyle = `rgba(255,${90 + 60 * tit | 0},20,${(0.8 * al * tit).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(sx, sy, HEX * 0.035, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
  ctx.restore();
  // El humo, por casilla, cuando ya se quemó.
  ctx.save();
  f.celdas.forEach(c => {
    const x = b(c); if(x < 0.4 || x > 2.6) return;
    const p = hexCentro(c.col, c.fila), s = (x - 0.4) / 2.2;
    for(let i = 0; i < 2; i++){
      const sem = superficieAzar(c.col, c.fila, 880 + i), y = p.y - HEX * (0.2 + 1.3 * s) - i * HEX * 0.3, xx = p.x + (sem - 0.5) * HEX * 0.6 + Math.sin(s * 4 + i) * HEX * 0.15;
      const r = HEX * (0.25 + 0.45 * s), al = 0.32 * Math.sin(Math.PI * s);
      const g = ctx.createRadialGradient(xx, y, 0, xx, y, r);
      g.addColorStop(0, `rgba(105,100,108,${al.toFixed(3)})`); g.addColorStop(1, 'rgba(105,100,108,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(xx, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
}

/* 🔥 El fuego quema la enredadera: lo hace la pantalla del GM, como el fuego que seca el agua o prende el aceite (js/50). Si una zona de fuego
   pisa aunque sea una casilla, la enredadera se borra entera; cada pantalla la ve quemarse (js/149, 'enredaquema'). */
const enredaderaQuemando = new Set();
async function enredaderaRevisarFuego(){
  if(typeof soyGM === 'undefined' || !soyGM || !elementos || !elementos.size) return;
  const fuego = new Set();
  elementos.forEach(el => { if(esFuego(el)) celdasDeElemento(el).forEach(c => fuego.add(enrClave(c))); });
  if(!fuego.size) return;
  for(const [id, el] of [...elementos.entries()]){
    if(!esEnredadera(el) || enredaderaQuemando.has(id)) continue;
    if(!celdasDeElemento(el).some(c => fuego.has(enrClave(c)))) continue;
    enredaderaQuemando.add(id);
    try{
      await borrarElemento(id);
      if(typeof momentoAbrir === 'function') momentoAbrir({tipo: 'zona-renueva', icono: '🔥', titulo: 'El fuego quema la enredadera', estado: 'listo',
        resultado: 'La enredadera se prendió fuego y se quemó entera: ya no atrapa ni cobra los 2 No2 por paso.', datos: {}});
    }catch(err){ console.error('No se pudo quemar la enredadera:', err); }
    finally{ setTimeout(() => enredaderaQuemando.delete(id), 4000); }
  }
}
setInterval(() => { enredaderaRevisarFuego().catch(err => console.error(err)); }, 1500);

/* ---------- 🌿 La habilidad (2026-12-06): atrapar al empezar el turno y las raíces sobre el atrapado ----------
   Lo de la zona (comun/skills-clase.js, `summoner-enredadera`): duelo por token (js/112), el Especial del summoner contra la Fuerza; si gana,
   Inmovilizado hasta 2 turnos con `soltar` (Fuerza contra su Especial al empezar cada turno, js/54) y `visual: 'enredadera'`. Atrapa al aparecer
   (zonaDueloAlCrear) y al entrar (aunque ya la haya atrapado antes: `reatrapa`, js/08 zonaLeFalta); 2 No2 por paso solo a los rivales
   (`lento: 2` + `lentoRival`, js/04 lentoEn); sin Mantenimiento.
   🔁 «A quien empieza su turno adentro» (`atrapaAlEmpezar`): cuando empieza el turno de un rival que está adentro y NO está atrapado en ese momento,
   la pantalla que lo maneja le pide su duelo. Si empieza atrapado, ese turno es para soltarse (js/54): si zafa, puede salir (pagando los 2 No2 por
   paso); si se le terminan los 2 turnos sin zafar, ese turno queda libre. Lo llama js/04 al cambiar el turno, antes que el «¿se suelta?». */
const enrTurnoVisto = new Set();
function enredaderaAlEmpezarTurno(){
  if(typeof modoMapa === 'undefined' || modoMapa !== 'combate' || iniciativa.libre) return;
  const o = iniciativa.orden[iniciativa.turno];
  if(!o || iniciativa.repite === o.id) return;
  const k = `${mapaMostrado}:${o.id}@${iniciativa.ronda}:${iniciativa.paso}`;
  if(enrTurnoVisto.has(k)) return;
  enrTurnoVisto.add(k);
  const t = tokens.get(o.id);
  if(!t || !zonaDueloResuelvoYo(t)) return;
  const adentro = (el, x) => celdasDeElemento(el).some(c => c.col === x.col && c.fila === x.fila);
  // (lo que tenía al empezar: se mira ya, antes de que el «¿se suelta?» o el fin de los turnos le saquen el estado)
  const zonas = [];
  elementos.forEach(el => {
    if(!el || !el.zona || !zonaSpecDe(el).atrapaAlEmpezar || !zonaAplicaA(el, t) || !adentro(el, t)) return;
    if(zonaTieneEstado(t, zonaSpecDe(el).nombre)) return;
    zonas.push(el.id);
  });
  if(!zonas.length) return;
  setTimeout(() => {
    const t2 = tokens.get(o.id);
    if(!t2 || (typeof etereoDe === 'function' && etereoDe(t2)) || tokenFueraDeCombate(o.id)) return;
    if(typeof vuelaToken === 'function' && vuelaToken(t2)) return;
    zonas.forEach(id => {
      const el = elementos.get(id);
      if(!el || !adentro(el, t2) || zonaDueloEscondido(el, t2) || zonaInvulnerableFrena(el, t2)) return;
      zonaDueloPedir(el, t2);
    });
  }, 1200);
}

// 🌿 El atrapado: tallos que salen del piso por debajo del token y le trepan enroscándose, con hojas; brotan en ~1 s y quedan apretando, con un
// leve vaivén. Lo llama js/05 al dibujar el token (atrapa === 'enredadera').
const enrAtrapaDesde = new Map();   // tokenId → performance.now() de cuando empezó a verse atrapado
function enredaderaAtrapaDibujar(id, x, y, rad, z){
  const ahora = performance.now();
  if(!enrAtrapaDesde.has(id)) enrAtrapaDesde.set(id, ahora);
  const q = Math.min(1, (ahora - enrAtrapaDesde.get(id)) / 1100), qq = 1 - Math.pow(1 - q, 2);
  const vaiven = Math.sin(ahora / 520) * 0.04;
  const lw = Math.max(1.3 / z, rad * 0.075);
  const N = 5, puntas = [];
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for(const pasada of [0, 1]){
    for(let i = 0; i < N; i++){
      const sem = superficieAzar(i * 3 + 1, i * 5 + 2, 901), dir = i % 2 ? 1 : -1;
      const fase = (i / N) * Math.PI * 2 + sem;
      const alto = rad * (1.55 + 0.35 * sem), giros = 1.05 + 0.35 * sem;
      const qi = Math.max(0, Math.min(1, (qq - 0.08 * i) / (1 - 0.08 * (N - 1) / N)));
      if(qi <= 0) continue;
      ctx.beginPath();
      const pasos = 28, hasta = Math.ceil(pasos * qi);
      let px = 0, py = 0, ang = 0;
      for(let s = 0; s <= hasta; s++){
        const u = Math.min(s / pasos, qi);
        const a = fase + dir * u * giros * Math.PI * 2 + vaiven;
        const r = rad * (1.02 - 0.18 * u);
        const xx = x + Math.cos(a) * r, yy = y + rad * 0.95 - alto * u + Math.sin(a) * r * 0.28;
        if(s) ang = Math.atan2(yy - py, xx - px);
        if(!s) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        px = xx; py = yy;
        if(pasada === 1 && s && s % 7 === 0) puntas.push({x: xx, y: yy, ang, s: rad * 0.26 * Math.min(1, qi * 1.4), lado: (s / 7) % 2 ? 1 : -1});
      }
      ctx.strokeStyle = pasada === 0 ? `rgb(${ENR_VERDE_OSC})` : `rgb(${ENR_VERDE})`;
      ctx.lineWidth = pasada === 0 ? lw * 2 : lw * 1.2;
      ctx.stroke();
      if(pasada === 1 && qi > 0.85){ ctx.beginPath(); enrRulo(px, py, ang + dir * 1.2, rad * 0.13, (qi - 0.85) / 0.15); ctx.lineWidth = lw * 0.8; ctx.stroke(); }
    }
  }
  puntas.forEach(p => enrHoja(p.x, p.y, p.ang + p.lado * 0.9, p.s, 'rgba(96,168,64,.95)'));
  ctx.restore();
}
// Al soltarse (o al irse el estado), la próxima vez vuelve a brotar desde cero.
setInterval(() => {
  if(typeof tokens === 'undefined') return;
  enrAtrapaDesde.forEach((_, id) => { const t = tokens.get(id); if(!t || (typeof atrapaDeToken === 'function' && atrapaDeToken(estadoDe(t)) !== 'enredadera')) enrAtrapaDesde.delete(id); });
}, 800);

// 🌿 P451 b (dueño, 2026-12-06): ¿en qué paso de la ruta entra por primera vez a una enredadera que lo frena (`frena` en su zonaEstado)? → el índice de
// esa casilla, o −1. Solo si la zona le aplica (un rival), no vuela ni levita en ese paso, no es etéreo y la ruta empieza afuera de esa enredadera.
function enredaderaCorte(t, ruta, levita){
  if(!t || !ruta || ruta.length < 2 || (typeof etereoDe === 'function' && etereoDe(t)) || (typeof vuelaToken === 'function' && vuelaToken(t))) return -1;
  let corte = -1;
  elementos.forEach(el => {
    if(!el || !el.zona || !zonaSpecDe(el).frena || !zonaAplicaA(el, t)) return;
    const cs = new Set(celdasDeElemento(el).map(enrClave));
    if(cs.has(enrClave(ruta[0]))) return;
    for(let i = 1; i < ruta.length; i++){
      if(i <= num(levita)) continue;
      if(cs.has(enrClave(ruta[i]))){ if(corte < 0 || i < corte) corte = i; break; }
    }
  });
  return corte;
}
