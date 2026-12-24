// js/187-luz.js — 💡 Lo que alumbra (N31, dueño, 2026-12-24): la lamparita alrededor del token de quien lleva una luz. Tocarla la apaga o la prende (si se puede);
// los turnos del objeto corren igual. Con una luz prendida no se está en sigilo. De día (Día claro o más) la luz no suma ni delata: la lamparita, gris.
// La cuenta de cada personaje: FichaCalculo.lucesDe (comun/ficha-calculo.js); publica resumen.luz / luzTotal / luzFija / luzOff. Lo que se ve: js/03.

// → {n: cuánto alumbra, prendida, seApaga} o null. De un creep, su luz propia (no se apaga).
function luzDeToken(t){
  if(!t || (t.tipo !== 'pj' && t.tipo !== 'creep')) return null;
  const r = (vinculo(t) || {}).resumen;
  if(!r || r.muerto) return null;
  if(t.tipo === 'creep'){ const n = luzCreepDe(t); return n ? {n, prendida: lucesSirven(), seApaga: false} : null; }
  const total = num(r.luzTotal) || num(r.luz);
  if(!(total > 0)) return null;
  const fija = num(r.luzFija), off = !!r.luzOff;
  return {n: off ? num(r.luz) || total : total, prendida: num(r.luz) > 0 && lucesSirven(), seApaga: total > fija, off};
}
const luzEsMio = t => !!t && t.tipo === 'pj' && !!t.fichaId && !String(t.fichaId).includes(SEP_INVOCACION)
  && (soyGM || (!!fbUsuario && t.duenoUid === fbUsuario.uid && !(typeof pausaSoloMirar === 'function' && pausaSoloMirar())));
function luzLlamaDibujar(px, py, r, luz, z, circulo, ahora){
  circulo(px, py, luz.prendida ? '#F2A03D' : '#8A8078');
  ctx.save();
  if(!luz.prendida){ ctx.globalAlpha *= 0.5; ctx.filter = 'grayscale(1)'; }
  const s = luz.prendida ? 1 + 0.08 * Math.sin(ahora / 160) : 1;
  ctx.font = iconosFuente(r * 1.15 * s);
  ctx.fillStyle = '#fff';
  ctx.fillText('💡', px, py + r * 0.06);
  ctx.restore();
}
function luzGlobo(t, luz){
  const cas = `${luz.n} casilla${luz.n === 1 ? '' : 's'}`;
  const pie = luz.seApaga && luzEsMio(t) ? `<div style="margin-top:4px;color:#F0D27A">Tocá la 💡 para ${luz.off ? 'prenderla' : 'apagarla'}. Los turnos corren igual.</div>` : '';
  const [tit, txt] = !lucesSirven() ? ['Lleva una luz', 'Es de día: no hace falta. Ni suma visión ni delata.']
    : luz.off && !luz.prendida ? ['Luz apagada', 'Apagada no suma visión ni delata.']
    : ['Lleva luz', `Ve ${cas} más lejos, y también a su espalda. Sus enemigos ven de lejos a quien la lleva y a quien esté a ${cas} o menos.`];
  return `<div style="font-weight:700;color:#F2A03D">💡 ${tit}</div><div>${txt}</div>${pie}`;
}
const luzCambiando = new Set();
function luzClic(m){
  const ic = typeof iconoEn === 'function' ? iconoEn(m.x, m.y) : null;
  if(!ic || !ic.luz) return false;
  const t = tokens.get(ic.id);
  if(!luzEsMio(t)) return false;   // (el clic sigue: elige el token)
  if(!ic.luz.seApaga){ toast('💡 Esa luz no se puede apagar'); return true; }
  luzAlternar(t, !!ic.luz.off);
  return true;
}
async function luzAlternar(t, prender){
  if(luzCambiando.has(t.fichaId)) return;
  luzCambiando.add(t.fichaId);
  try{
    let txt = '';
    const ok = await editarPersonajeMapa(t.fichaId, S => {
      const r = FichaCalculo.luzCambiar(S, prender);
      if(!r.ok) return false;
      txt = prender ? '💡 Prendiste la luz' : FichaCalculo.luzApagadaTxt(r);
      if(!prender && r.fijas.length) txt += ` Sigue alumbrando: ${r.fijas.map(x => x.nombre).join(', ')}.`;
      if(prender && lucesSirven() && luzSacarSigilo(S)) txt += ': saliste del sigilo';
      return true;
    });
    if(ok) toast(txt);
  }catch(err){ console.error('No se pudo cambiar la luz:', err); toast('No se pudo cambiar la luz: probá de nuevo'); }
  finally{ luzCambiando.delete(t.fichaId); }
}
function luzSacarSigilo(S){
  const e = FichaBotonera.efectoSigilo(S);
  if(!e) return false;
  S.efectos = S.efectos.filter(x => x !== e);
  return true;
}
/* Los demás caminos (una habilidad que deja en sigilo, prender una antorcha nueva estando escondido): lo mira la pantalla del dueño, cuando cambia.
   · Quedó en sigilo con una luz prendida → se apaga sola. · Prendió una luz estando en sigilo → sale del sigilo. */
const luzPrevio = new Map();   // tokenId → {luz, sigilo}
function luzVigilar(){
  if(!fbUsuario) return;
  tokens.forEach((t, id) => {
    if(!t || t.tipo !== 'pj' || t.duenoUid !== fbUsuario.uid || !luzEsMio(t)) return;
    const r = (vinculo(t) || {}).resumen;
    if(!r) return;
    const ahora = {luz: luzPortadaDe(t) > 0, sigilo: enSigilo(t)}, antes = luzPrevio.get(id);
    luzPrevio.set(id, ahora);
    if(!antes || !ahora.luz || !ahora.sigilo || luzCambiando.has(t.fichaId) || (antes.luz && antes.sigilo)) return;
    const luz = luzDeToken(t);
    if(!antes.sigilo && luz && luz.seApaga && !num(r.luzFija)){ luzAlternar(t, false); return; }
    luzCambiando.add(t.fichaId);
    editarPersonajeMapa(t.fichaId, S => luzSacarSigilo(S)).then(ok => { if(ok) toast('💡 Con la luz prendida te ven: saliste del sigilo'); })
      .catch(err => console.error('Luz y sigilo:', err)).finally(() => luzCambiando.delete(t.fichaId));
  });
}
setInterval(() => { try{ luzVigilar(); }catch(err){ console.error('Luz y sigilo:', err); } }, 800);
