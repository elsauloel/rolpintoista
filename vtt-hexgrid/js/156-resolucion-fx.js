/* ---------- 💥 Lo que pasó, sobre el token, al aplicar (2026-12-06, dueño) ----------
   «Que la animación aparezca cuando se pone a aplicar, cuando ya está resuelta toda la acción… y que en el momento en que se aplica, tanto el daño
   como una curación, aparezca el número en verde, flotante, o en rojo, y el cartel de es crítico o de resistente, en el momento en el que se aplica
   el último paso del ataque o de la acción.» Para todos los duelos del cuadro (comun/duelo.js), en cada pantalla que ve al token:
     · al aplicarse el daño (`dano.aplicado`): «−N» en rojo sobre el defensor (lo que le bajó de vida, con la Vida extra); 0 en gris si no le hizo
       nada; «INVULNERABLE» si lo era. Arriba, «¡CRÍTICO ×N!» si fue crítico; entre los dos, «RESISTENTE» / «DÉBIL» si el elemento lo frenó o le pegó de
       más (sin el número: P297). Drena y Luz sanadora: «+N» en verde sobre quien se cura;
     · al aplicarse una curación de los efectos: «+N» en verde sobre quien la recibe (la del Duende aguatero ya trae su número: js/154).
   Los duelos que ya estaban aplicados al abrir el mapa no se repiten. Solo local (cada pantalla lo dibuja de su lista de duelos). */
const RES_MS = 2300;
const RES_DEMORA_ANIM = {raiz: 950};   // 🌱 el latigazo de la Raíz pega a los ~0,95 s (js/153)
const resFx = [];   // {id (token), txt, color, tam, dy, t0}
const resVistos = new Set();   // 'duelo:dano' / 'duelo:ef:i'
let resPrimera = true;
function resAgregar(tokenId, txt, color, o){
  const t = tokens.get(tokenId);
  if(!t || (typeof dcVisible === 'function' && !dcVisible(t))) return;
  o = o || {};
  resFx.push({id: tokenId, txt: String(txt), color, tam: o.tam || 1, dy: o.dy || 0, t0: performance.now() + (o.demora || 0)});
  if(typeof pedirDibujo === 'function') pedirDibujo();
}
const resNum = x => Math.max(0, Math.round(Number(x) || 0));
function resDano(d){
  const dn = d.dano, id = d.defensor && d.defensor.tokenId;
  if(!id) return;
  const crit = d.resultado === 'pego' && d.crit && d.crit.critico;
  const dem = (RES_DEMORA_ANIM[(d.hab && d.hab.anim) || ''] || 0)   // que salga cuando la animación pega
    + (typeof ataqueEsDisparo === 'function' && typeof FxAtaque !== 'undefined' && FxAtaque.esComun(d, ataqueEsDisparo) && !ataquePoco() ? ATAQUE_FX_DEMORA_NUM : 0);   // ⚔ después del tajo (js/159)
  if(dn.invulnerable) resAgregar(id, 'INVULNERABLE', '#BFD8FF', {tam: 0.8, demora: dem});
  else{
    const mg = dn.magico || null;
    const n = dn.manual ? resNum(dn.golpe) : resNum(dn.recibido) + resNum(dn.vidaAbs) + (mg ? resNum(mg.recibido) + resNum(mg.vidaAbs) : 0);
    resAgregar(id, n > 0 ? `−${n}` : '0', n > 0 ? '#FF4D4D' : '#B8B0A4', {tam: crit && n > 0 ? 1.35 : 1.1, demora: dem});
  }
  if(crit) resAgregar(id, `¡CRÍTICO${d.crit.mult ? ' ×' + d.crit.mult : ''}!`, '#FFD23F', {tam: 0.75, dy: 1.15, demora: 120 + dem});
  const mgR = dn.magico || {};   // (la parte de fuego del Arma elemental, aparte: `magico.resiste` / `magico.debil`)
  if(dn.resiste || mgR.resiste) resAgregar(id, 'RESISTENTE', '#7FC8FF', {tam: 0.62, dy: 0.62, demora: 200 + dem});
  else if(dn.debil || mgR.debil) resAgregar(id, 'DÉBIL', '#FF9A3C', {tam: 0.62, dy: 0.62, demora: 200 + dem});
  const at = d.atacante && d.atacante.tokenId;
  if(at && dn.drena && resNum(dn.drena.monto) > 0) resAgregar(at, `+${resNum(dn.drena.monto)}`, '#4BE37A', {demora: 350 + dem});
  if(at && dn.luzSanadora && resNum(dn.luzSanadora.monto) > 0) resAgregar(at, `+${resNum(dn.luzSanadora.monto)}`, '#4BE37A', {demora: 350 + dem});
}
function resCura(d, ef){
  const id = d.defensor && d.defensor.tokenId;
  if(!id) return;
  if(typeof duendeEs === 'function' && d.atacante && duendeEs(d.atacante.tokenId)) return;   // 💧 ya trae su número (js/154)
  const nota = String(ef.nota || ''), m = nota.match(/^\+\s*(\d+)/);
  const n = m ? Number(m[1]) : resNum(ef.cura) || resNum(ef.spec && ef.spec.cura);
  if(n > 0) resAgregar(id, `+${n}`, '#4BE37A', {tam: 1.1});
}
const resEsCura = ef => ef && ((ef.spec && ef.spec.cura) || ef.cura) && !ef.omitido && !ef.sinEfecto;
function resVigilar(){
  try{
    if(typeof Duelo === 'undefined' || !Duelo.lista || !Duelo.cargada()) return;   // (sin la lista del servidor, lo viejo parecería nuevo)
    const primera = resPrimera; resPrimera = false;
    for(const d of Duelo.lista()){
      if(!d || !d.id || d.estado === 'cancelado') continue;
      if(d.dano && d.dano.aplicado && !resVistos.has(d.id + ':dano')){ resVistos.add(d.id + ':dano'); if(!primera) resDano(d); }
      (d.efectos || []).forEach((ef, i) => {
        const k = `${d.id}:ef:${i}`;
        if(!resEsCura(ef) || !ef.aplicado || resVistos.has(k)) return;
        resVistos.add(k); if(!primera) resCura(d, ef);
      });
    }
  }catch(err){ console.error('Lo que pasó, sobre el token:', err); }
}
setInterval(resVigilar, 300);

// El dibujo (js/05, encima de los tokens): sube, crece de golpe y se desvanece.
function resDibujar(z){
  if(!resFx.length) return false;
  const ahora = performance.now(), c2 = ctx;
  for(let i = resFx.length - 1; i >= 0; i--){
    const f = resFx[i], ms = ahora - f.t0;
    if(ms > RES_MS){ resFx.splice(i, 1); continue; }
    if(ms < 0) continue;
    const t = tokens.get(f.id); if(!t) continue;
    const p = hexCentro(t.col, t.fila), k = ms / RES_MS;
    const pop = ms < 180 ? 0.6 + 0.6 * (ms / 180) : ms < 320 ? 1.2 - 0.2 * ((ms - 180) / 140) : 1;
    const alfa = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    const y = p.y - HEX * (0.9 + f.dy) - HEX * 0.7 * Math.min(1, k * 1.4);
    const tam = Math.max(26 * f.tam * pop / z, HEX * 0.62 * f.tam * pop);   // (con la cámara lejos, que se siga leyendo)
    c2.save();
    c2.globalAlpha = Math.max(0, alfa);
    c2.font = `900 ${tam}px system-ui, sans-serif`;
    c2.textAlign = 'center'; c2.textBaseline = 'middle';
    c2.lineJoin = 'round'; c2.lineWidth = tam * 0.16; c2.strokeStyle = 'rgba(10,6,4,.9)';
    c2.strokeText(f.txt, p.x, y);
    c2.fillStyle = f.color; c2.fillText(f.txt, p.x, y);
    c2.restore();
  }
  return resFx.length > 0;
}
