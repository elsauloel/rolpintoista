/* ---------- ⚔ Las animaciones del ataque común (2026-12-09, dueño) ----------
   «Después de cada resultado de los pasos del ataque, en los tokens aparezca un mensajito o algún tipo de animación.» Solo el ataque común con un arma
   cuerpo a cuerpo (no una habilidad ni un disparo). La cuenta pura, en comun/fx-ataque.js (`FxAtaque`). Cada pantalla mira su lista de duelos y anima lo
   que ve, cuando el resultado ya se muestra (espera a que los dados 3D queden quietos, como el cuadro del duelo):
     · pegó (el PdG ganó): la espada sale del atacante, hace el swing y choca contra el defensor (destello y una sacudida);
     · esquivó (ganó la Evasión): el swing pasa de largo, el defensor se corre al costado bamboleándose y arriba «¡ESQUIVÓ!»;
     · parry (ganó el Parry): dos espadas que se chocan, con chispas (espada contra escudo si paró con un escudo) y «¡PARRY!»;
     · bloqueado (después del Parry ganó el Bloqueo): el mismo choque y «¡BLOQUEADO!»;
     · al aplicarse el daño (el final de todo): el chasquido del golpe, un tajo que cruza al defensor, que se sacude; el número en rojo lo pone js/156
       un instante después (`ATAQUE_FX_DEMORA_NUM`).
   Con «reducir movimiento», solo los carteles. Lo que esta pantalla no ve no se dibuja (`dcVisible`, js/155). Los duelos que ya estaban al abrir el mapa
   no se repiten. */
const ATAQUE_FX_DEMORA_NUM = 260;   // el «−N» de js/156, después del tajo
const ataqueFx = [];   // {tipo, at, de, escudo, t0}
const ataqueVistos = new Set();
let ataquePrimera = true;
const ataqueEsDisparo = d => typeof Combatiente !== 'undefined' && Combatiente.contraDisparo ? Combatiente.contraDisparo(d) : !!(d.ataque && d.ataque.rango);
const ataquePoco = () => (typeof menosAnimaciones === 'function' && menosAnimaciones()) || (typeof mapaMenosAnim === 'function' && mapaMenosAnim());
const ataqueVeo = id => { const t = tokens.get(id); return !!t && (typeof dcVisible !== 'function' || dcVisible(t)); };

// Espera a que los dados que estén rodando queden quietos (lo mismo que espera el cuadro del duelo antes de mostrar quién ganó).
function ataqueTrasDados(cb){
  const activos = typeof dadosActivos === 'function' && dadosActivos() && !document.hidden;
  if(!activos){ setTimeout(cb, 150); return; }
  let hecho = false, empezo = typeof dados !== 'undefined' && dados.rodando > 0;
  const fin = () => { if(hecho) return; hecho = true; window.removeEventListener('dados-inicio', ini); window.removeEventListener('dados-quietos', q); setTimeout(cb, 450); };
  const ini = () => { empezo = true; }, q = () => { if(empezo) fin(); };
  window.addEventListener('dados-inicio', ini); window.addEventListener('dados-quietos', q);
  setTimeout(() => { if(!empezo) fin(); }, 1400);
  setTimeout(fin, 7000);
}

function ataqueLanzar(d, paso){
  const at = d.atacante.tokenId, de = d.defensor.tokenId;
  if(!ataqueVeo(de)) return;
  const fx = {tipo: paso.tipo, at, de, escudo: paso.escudo, t0: performance.now(), conAt: ataqueVeo(at)};
  const c = FxAtaque.CARTEL[paso.tipo];
  const demCartel = {esquivo: 280, parry: 380, bloqueado: 380}[paso.tipo] || 0;
  if(c && typeof resAgregar === 'function') resAgregar(de, c.txt, c.color, {tam: 0.78, dy: 0.25, demora: demCartel});
  if(ataquePoco()) return;
  ataqueFx.push(fx);
  if(typeof pedirDibujo === 'function') pedirDibujo();
}

function ataqueVigilar(){
  try{
    if(typeof Duelo === 'undefined' || !Duelo.lista || !Duelo.cargada() || typeof FxAtaque === 'undefined') return;   // (sin la lista del servidor, lo viejo parecería nuevo)
    const primera = ataquePrimera; ataquePrimera = false;
    for(const d of Duelo.lista()){
      const pasos = FxAtaque.pasos(d, ataqueVistos, ataqueEsDisparo);
      for(const p of pasos){
        ataqueVistos.add(p.clave);
        if(primera) continue;
        if(p.tipo === 'golpe') ataqueLanzar(d, p);   // el daño ya se tiró antes: va enseguida, con el número
        else ataqueTrasDados(() => ataqueLanzar(d, p));
      }
    }
  }catch(err){ console.error('Animaciones del ataque:', err); }
}
setInterval(ataqueVigilar, 250);

// 💀 La ✕ de «caído» espera al tajo (2026-12-09, dueño): la vida en 0 suele llegar antes que el «daño aplicado» del duelo; mientras tanto
// (y la primera mitad del tajo) el token se dibuja todavía en pie. Solo el dibujo, y como mucho 2 s.
// 💤 El cartel «¡INCONSCIENTE!» (2026-12-09, dueño): cuando un token que esta pantalla ve pasa a caído (por lo que sea), debajo del token; si el
// tajo de un ataque común todavía no salió, espera a que la ✕ aparezca (ataqueCaidaEspera). Los que ya estaban caídos al abrir el mapa (o al pasar a otro)
// no lo muestran: hace falta haberlo visto en pie, con su vida ya cargada (los tokens llegan antes que las fichas; dueño, 2026-12-24: «apenas carga
// saltan… los carteles flotantes de INCONSCIENTE»).
const ATAQUE_INCONSCIENTE_TXT = '¡INCONSCIENTE!';
const ataqueEnPie = new Set();   // los que esta pantalla vio en pie
const ataqueVidaCargada = t => t.tipo === 'creep' && soyGM ? !!creepPrivadoDe(t.fichaId) : !!(vinculo(t) || {}).resumen;
function ataqueVigilarCaidas(){
  try{
    if(typeof tokenFueraDeCombate !== 'function' || typeof tokens === 'undefined') return;
    ataqueEnPie.forEach(id => { if(!tokens.has(id)) ataqueEnPie.delete(id); });
    for(const [id, t] of tokens){
      if(!t || !t.fichaId || !ataqueVidaCargada(t)) continue;
      if(!tokenFueraDeCombate(t)){ ataqueEnPie.add(id); continue; }
      if(!ataqueEnPie.has(id) || ataqueCaidaEspera(id)) continue;   // ya estaba caído, o todavía en pie en el dibujo: se mira en la vuelta siguiente
      ataqueEnPie.delete(id);
      if(ataqueVeo(id) && typeof resAgregar === 'function') resAgregar(id, ATAQUE_INCONSCIENTE_TXT, '#C9B8FF', {tam: 0.72, dy: -1.65, demora: 150});
    }
  }catch(err){ console.error('Cartel de inconsciente:', err); }
}
setInterval(ataqueVigilarCaidas, 250);
const ataqueCaidaDesde = new Map();
function ataqueCaidaEspera(id){
  if(ataquePoco()) return false;
  const ahora = performance.now();
  if(ataqueFx.some(f => f.tipo === 'golpe' && f.de === id && ahora - f.t0 < 450)) return true;
  if(typeof Duelo === 'undefined' || !Duelo.lista || typeof FxAtaque === 'undefined') return false;
  const pend = Duelo.lista().some(d => d.defensor && d.defensor.tokenId === id && d.dano
    && FxAtaque.esComun(d, ataqueEsDisparo) && !ataqueVistos.has(d.id + ':golpe'));
  if(!pend){ ataqueCaidaDesde.delete(id); return false; }
  if(!ataqueCaidaDesde.has(id)) ataqueCaidaDesde.set(id, ahora);
  return ahora - ataqueCaidaDesde.get(id) < 2000;
}

// La geometría de cada token (centro en el mapa, sin el corrimiento de la propia animación).
function ataqueCentro(id){ const t = tokens.get(id); return t ? hexCentro(t.col, t.fila) : null; }
function ataqueDir(fx){
  const a = ataqueCentro(fx.at), b = ataqueCentro(fx.de);
  if(!b) return null;
  if(!a || (a.x === b.x && a.y === b.y)) return {a: {x: b.x, y: b.y - HEX * 1.7}, b, ux: 0, uy: 1, dist: HEX * 1.7};
  const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
  return {a, b, ux: dx / dist, uy: dy / dist, dist};
}

// 🦶 El corrimiento del token mientras dura (js/05, calcularDisposicion): el bamboleo del que esquiva y la sacudida del golpe.
function ataqueFxPosToken(id){
  if(!ataqueFx.length) return null;
  const ahora = performance.now();
  let ox = 0, oy = 0;
  for(const fx of ataqueFx){
    if(fx.de !== id) continue;
    const ms = ahora - fx.t0, g = ataqueDir(fx); if(!g) continue;
    const px = -g.uy, py = g.ux;   // perpendicular al golpe
    if(fx.tipo === 'esquivo'){ const k = FxAtaque.bamboleo(ms) * HEX; ox += px * k; oy += py * k; }
    else if(fx.tipo === 'pego' || fx.tipo === 'golpe'){
      const k = FxAtaque.sacudida(ms, fx.tipo === 'pego' ? 520 : 60) * HEX;
      ox += g.ux * k * 0.8 + px * k * 0.5; oy += g.uy * k * 0.8 + py * k * 0.5;
    }
  }
  return ox || oy ? {dx: ox, dy: oy} : null;
}

// Una espada dibujada (la hoja hacia +x desde la empuñadura en 0,0), de largo L.
function ataqueEspada(c2, L, alfa){
  c2.save();
  c2.globalAlpha *= alfa;
  c2.lineJoin = 'round'; c2.lineCap = 'round';
  // hoja
  c2.beginPath(); c2.moveTo(L * 0.16, -L * 0.055); c2.lineTo(L * 0.88, -L * 0.04); c2.lineTo(L, 0); c2.lineTo(L * 0.88, L * 0.04); c2.lineTo(L * 0.16, L * 0.055); c2.closePath();
  const gr = c2.createLinearGradient(0, -L * 0.06, 0, L * 0.06);
  gr.addColorStop(0, '#F4F8FF'); gr.addColorStop(0.5, '#B9C3D3'); gr.addColorStop(1, '#7E8899');
  c2.fillStyle = gr; c2.fill();
  c2.lineWidth = Math.max(1, L * 0.018); c2.strokeStyle = 'rgba(20,22,30,.85)'; c2.stroke();
  c2.beginPath(); c2.moveTo(L * 0.18, 0); c2.lineTo(L * 0.86, 0); c2.lineWidth = Math.max(1, L * 0.012); c2.strokeStyle = 'rgba(255,255,255,.7)'; c2.stroke();
  // guarda
  c2.beginPath(); c2.moveTo(L * 0.15, -L * 0.15); c2.lineTo(L * 0.15, L * 0.15);
  c2.lineWidth = L * 0.06; c2.strokeStyle = '#2A1C10'; c2.stroke();
  c2.lineWidth = L * 0.04; c2.strokeStyle = '#D9A93B'; c2.stroke();
  // mango y pomo
  c2.beginPath(); c2.moveTo(-L * 0.08, 0); c2.lineTo(L * 0.14, 0); c2.lineWidth = L * 0.07; c2.strokeStyle = '#2A1C10'; c2.stroke();
  c2.lineWidth = L * 0.05; c2.strokeStyle = '#6B4325'; c2.stroke();
  c2.beginPath(); c2.arc(-L * 0.1, 0, L * 0.045, 0, Math.PI * 2); c2.fillStyle = '#D9A93B'; c2.fill(); c2.lineWidth = Math.max(1, L * 0.015); c2.strokeStyle = '#2A1C10'; c2.stroke();
  c2.restore();
}
// Un escudo redondo (de frente), radio R.
function ataqueEscudo(c2, R, alfa){
  c2.save();
  c2.globalAlpha *= alfa;
  c2.beginPath(); c2.arc(0, 0, R, 0, Math.PI * 2);
  const gr = c2.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
  gr.addColorStop(0, '#C98A4B'); gr.addColorStop(1, '#6E3F1C');
  c2.fillStyle = gr; c2.fill();
  c2.lineWidth = R * 0.16; c2.strokeStyle = '#9AA4B4'; c2.stroke();
  c2.lineWidth = Math.max(1, R * 0.05); c2.strokeStyle = 'rgba(20,14,8,.9)'; c2.beginPath(); c2.arc(0, 0, R * 1.08, 0, Math.PI * 2); c2.stroke();
  c2.beginPath(); c2.arc(0, 0, R * 0.25, 0, Math.PI * 2); c2.fillStyle = '#D9D2C2'; c2.fill(); c2.stroke();
  c2.restore();
}
// Chispas que salen de (x, y), k de 0 a 1.
function ataqueChispas(c2, x, y, k, r, color, n){
  c2.save();
  c2.globalAlpha = Math.max(0, 1 - k);
  c2.strokeStyle = color; c2.lineCap = 'round'; c2.lineWidth = Math.max(1.5, r * 0.07);
  for(let i = 0; i < n; i++){
    const an = i / n * Math.PI * 2 + 0.4, r0 = r * (0.15 + k * 0.6), r1 = r * (0.35 + k * 1.05);
    c2.beginPath(); c2.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); c2.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); c2.stroke();
  }
  c2.beginPath(); c2.arc(x, y, r * (0.2 + k * 0.5), 0, Math.PI * 2); c2.fillStyle = 'rgba(255,248,210,' + (0.7 * (1 - k)) + ')'; c2.fill();
  c2.restore();
}

// El dibujo (js/05, encima de los tokens).
function ataqueFxDibujar(z){
  if(!ataqueFx.length) return false;
  const ahora = performance.now(), c2 = ctx;
  for(let i = ataqueFx.length - 1; i >= 0; i--){
    const fx = ataqueFx[i], ms = ahora - fx.t0;
    if(ms > (FxAtaque.DUR[fx.tipo] || 1000)){ ataqueFx.splice(i, 1); continue; }
    const g = ataqueDir(fx); if(!g) continue;
    const ang0 = Math.atan2(g.uy, g.ux);
    if(fx.tipo === 'pego' || fx.tipo === 'esquivo'){
      if(!fx.conAt) continue;   // sin ver al atacante no se dibuja de dónde sale
      const pega = fx.tipo === 'pego', s = FxAtaque.swing(ms, pega);
      const L = HEX * 1.45;
      const px = g.a.x + g.ux * g.dist * s.lejos * 0.35, py = g.a.y + g.uy * g.dist * s.lejos * 0.35;
      // la estela del arco
      if(ms > 60 && ms < 620){
        c2.save();
        c2.globalAlpha = 0.35 * s.alfa;
        c2.beginPath();
        const desde = ang0 - 100 * Math.PI / 180, hasta = ang0 + s.ang;
        c2.arc(px, py, L * 0.9, Math.min(desde, hasta), Math.max(desde, hasta));
        c2.lineWidth = L * 0.12; c2.strokeStyle = pega ? '#FFE2A8' : '#CFE6FF'; c2.lineCap = 'round'; c2.stroke();
        c2.restore();
      }
      c2.save(); c2.translate(px, py); c2.rotate(ang0 + s.ang); ataqueEspada(c2, L, s.alfa); c2.restore();
      if(pega && ms >= 500 && ms < 950) ataqueChispas(c2, g.b.x - g.ux * HEX * 0.35, g.b.y - g.uy * HEX * 0.35, (ms - 500) / 450, HEX * 0.9, '#FFD36B', 9);
      if(pega && ms >= 500 && ms < 770){
        const k = (ms - 500) / 270;
        c2.save(); c2.globalAlpha = 0.8 * (1 - k);
        c2.beginPath(); c2.arc(g.b.x, g.b.y, HEX * (0.5 + k * 0.6), 0, Math.PI * 2);
        c2.lineWidth = HEX * 0.12 * (1 - k) + 1; c2.strokeStyle = '#FFF2C4'; c2.stroke(); c2.restore();
      }
    } else if(fx.tipo === 'parry' || fx.tipo === 'bloqueado'){
      const ch = FxAtaque.choque(ms);
      const mx = (g.a.x + g.b.x) / 2, my = (g.a.y + g.b.y) / 2 - HEX * 0.45;   // un poco arriba, para que no lo tapen los tokens
      const L = HEX * 1.35;
      const perp = ang0 + Math.PI / 2;
      // la del atacante entra desde su lado, inclinada
      const ex = mx - g.ux * L * (1 - ch.acerca) * 0.9, ey = my - g.uy * L * (1 - ch.acerca) * 0.9;
      if(fx.conAt){ c2.save(); c2.translate(ex - Math.cos(ang0 - 0.6) * L * 0.75, ey - Math.sin(ang0 - 0.6) * L * 0.75); c2.rotate(ang0 - 0.6); ataqueEspada(c2, L, ch.alfa); c2.restore(); }
      // la del defensor (o su escudo) desde el otro lado
      const dx2 = mx + g.ux * L * (1 - ch.acerca) * 0.9, dy2 = my + g.uy * L * (1 - ch.acerca) * 0.9;
      if(fx.escudo){ c2.save(); c2.translate(dx2 + g.ux * HEX * 0.25, dy2 + g.uy * HEX * 0.25); ataqueEscudo(c2, HEX * 0.58, ch.alfa); c2.restore(); }
      else{ const an2 = ang0 + Math.PI + 0.6; c2.save(); c2.translate(dx2 - Math.cos(an2) * L * 0.75, dy2 - Math.sin(an2) * L * 0.75); c2.rotate(an2); ataqueEspada(c2, L, ch.alfa); c2.restore(); }
      if(ch.chispa >= 0) ataqueChispas(c2, mx, my, ch.chispa, HEX * 0.8, '#FFE58A', 10);
      void perp;
    } else if(fx.tipo === 'golpe'){
      const tj = FxAtaque.tajo(ms), R = HEX * 0.75;
      const a1 = ang0 + Math.PI / 2 + 0.7;   // en diagonal al golpe
      const x0 = g.b.x - Math.cos(a1) * R, y0 = g.b.y - Math.sin(a1) * R;
      const x1 = x0 + Math.cos(a1) * R * 2 * tj.largo, y1 = y0 + Math.sin(a1) * R * 2 * tj.largo;
      c2.save();
      c2.globalAlpha = tj.alfa; c2.lineCap = 'round';
      c2.beginPath(); c2.moveTo(x0, y0); c2.lineTo(x1, y1); c2.lineWidth = HEX * 0.22; c2.strokeStyle = 'rgba(200,20,20,.75)'; c2.stroke();
      c2.beginPath(); c2.moveTo(x0, y0); c2.lineTo(x1, y1); c2.lineWidth = HEX * 0.09; c2.strokeStyle = '#FFF6F0'; c2.stroke();
      c2.restore();
      if(tj.destello > 0){
        c2.save(); c2.globalAlpha = 0.55 * tj.destello;
        c2.beginPath(); c2.arc(g.b.x, g.b.y, HEX * (0.9 - 0.3 * tj.destello), 0, Math.PI * 2); c2.fillStyle = '#FFE9E0'; c2.fill(); c2.restore();
      }
      if(ms < 520) ataqueChispas(c2, g.b.x, g.b.y, ms / 520, HEX * 1.0, '#FF6B5A', 8);
    }
  }
  void z;
  return ataqueFx.length > 0;
}
