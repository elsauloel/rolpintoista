/* ⚔ Las animaciones del ataque común (2026-12-09, dueño: «después de cada resultado de los pasos del ataque, en los tokens aparezca un mensajito o
   algún tipo de animación»). La cuenta pura (sin dibujo): qué paso del duelo toca animar y la geometría de cada cuadro. El dibujo, en el mapa
   (vtt-hexgrid/js/159-ataque-fx.js).
   Solo el ataque común con un arma cuerpo a cuerpo (no una habilidad ni un disparo). Los pasos:
     · 'pego'      — ganó el PdG: la espada sale del atacante, hace el swing y choca contra el defensor (un destello);
     · 'esquivo'   — ganó la Evasión: el swing pasa de largo, el defensor se corre al costado bamboleándose y arriba «¡ESQUIVÓ!»;
     · 'parry'     — ganó el Parry: dos espadas que se chocan (o espada contra escudo) y «¡PARRY!»;
     · 'bloqueado' — después del Parry, ganó el Bloqueo: el choque otra vez y «¡BLOQUEADO!»;
     · 'golpe'     — ya se aplicó el daño (al final de todo): el chasquido del golpe sobre el defensor, que se sacude, y el número en rojo
                     (el número lo pone js/156). */
const FxAtaque = (() => {
  const DUR = {pego: 1000, esquivo: 1300, parry: 1100, bloqueado: 1100, golpe: 800};
  // ¿Es un ataque común cuerpo a cuerpo? `esDisparo(d)`: Combatiente.contraDisparo (lo pone quien llama).
  function esComun(d, esDisparo){
    if(!d || !d.id || d.hab || !d.ataque || d.ataque.tipo === 'habilidad' || d.estado === 'cancelado') return false;
    if(!d.atacante || !d.defensor || !d.atacante.tokenId || !d.defensor.tokenId) return false;
    try{ if(esDisparo && esDisparo(d)) return false; }catch(e){}
    return !(d.defensa && d.defensa.modo === 'parrydist');
  }
  /* Los pasos de este duelo que ya se pueden animar, en orden: [{clave, tipo, escudo}]. `vistos`: las claves ya animadas (no se repiten). */
  function pasos(d, vistos, esDisparo){
    if(!esComun(d, esDisparo)) return [];
    const out = [], ya = k => vistos && vistos.has(k), escudo = !!(d.defensa && d.defensa.escudo);
    const c = d.contacto;
    if(c && c.gana && !ya(d.id + ':contacto')){
      const parry = d.defensa && d.defensa.modo === 'parry';
      out.push({clave: d.id + ':contacto', tipo: c.gana === 'atacante' ? 'pego' : parry ? 'parry' : 'esquivo', escudo});
    }
    if(d.bloq && d.resultado === 'bloqueado' && !ya(d.id + ':bloq')) out.push({clave: d.id + ':bloq', tipo: 'bloqueado', escudo});
    if(d.dano && d.dano.aplicado && (d.resultado === 'pego' || d.resultado === 'mitad') && !ya(d.id + ':golpe')) out.push({clave: d.id + ':golpe', tipo: 'golpe', escudo});
    return out;
  }
  const lim = k => Math.max(0, Math.min(1, k));
  const suave = k => { k = lim(k); return k * k * (3 - 2 * k); };
  /* El swing de la espada: el ángulo de la hoja (en radianes, 0 = hacia el defensor) y qué tan lejos del atacante está (0 = sobre el atacante,
     1 = sobre el defensor), a los `ms` de empezar. Arranca levantada (−100°), baja en un arco y, si pega, termina sobre el defensor; si no, pasa
     de largo (+60°) más cerca del medio. */
  function swing(ms, pega){
    const k = lim(ms / 600);
    const ang = (-100 + (pega ? 100 : 160) * suave(k)) * Math.PI / 180;
    const lejos = (pega ? 0.78 : 0.62) * suave(Math.min(1, k * 1.25));
    const alfa = ms < 80 ? ms / 80 : ms > 780 ? Math.max(0, 1 - (ms - 780) / 220) : 1;
    return {ang, lejos, alfa};
  }
  /* El bamboleo del que esquiva: cuánto se corre al costado (en radios del hexágono, perpendicular al golpe), un vaivén que se apaga. */
  function bamboleo(ms){
    if(ms < 180 || ms > 1180) return 0;
    const k = (ms - 180) / 1000;
    return 0.42 * Math.sin(k * Math.PI * 3) * (1 - k);
  }
  /* La sacudida del que recibe el golpe (en radios): corta y rápida. */
  function sacudida(ms, desde){
    const t = ms - (desde || 0);
    if(t < 0 || t > 360) return 0;
    return 0.12 * Math.sin(t / 360 * Math.PI * 6) * (1 - t / 360);
  }
  /* El choque de dos armas (parry / bloqueado): cada una se acerca desde su lado hasta el medio (0 → 1) y rebota. */
  function choque(ms){
    const k = lim(ms / 380);
    const acerca = suave(k), rebote = ms > 380 ? Math.min(1, (ms - 380) / 300) : 0;
    const alfa = ms > 850 ? Math.max(0, 1 - (ms - 850) / 250) : 1;
    return {acerca: acerca - 0.18 * Math.sin(rebote * Math.PI), chispa: ms >= 360 && ms < 700 ? (ms - 360) / 340 : -1, alfa};
  }
  /* El chasquido del golpe: un tajo que cruza el token (0 → 1) y se desvanece. */
  function tajo(ms){
    const k = lim(ms / 220);
    return {largo: suave(k), alfa: ms < 220 ? 1 : Math.max(0, 1 - (ms - 220) / 380), destello: ms < 260 ? 1 - ms / 260 : 0};
  }
  const CARTEL = {esquivo: {txt: '¡ESQUIVÓ!', color: '#8FD3FF'}, parry: {txt: '¡PARRY!', color: '#E6ECF5'}, bloqueado: {txt: '¡BLOQUEADO!', color: '#E6ECF5'}};
  return {DUR, esComun, pasos, swing, bamboleo, sacudida, choque, tajo, CARTEL};
})();
if(typeof window !== 'undefined') window.FxAtaque = FxAtaque;
