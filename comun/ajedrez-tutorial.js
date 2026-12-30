/* =========================================================
   🎓 LA PELEA PARA APRENDER (dueño, 2026-12-30: «el tutorial/partida guiada»). Los datos y las cuentas, sin pantalla (la pantalla: taberna/ajedrez-tutorial.js).
   Seis turnos armados, con las reglas de verdad (`Ajedrez.mover`). Vos: Warrior, Mago y Support. Enfrente: Shooter, Tanque y Asalto, que ya vienen golpeados. En el bosque, siempre igual.
   1 moverse y pegar · 2 de lejos · 3 curar · 4 la cajita · 5 la habilidad · 6 el fuego, y el último lo decide el que juega.
   Si cambian los números de un héroe de estos, mirar que la cuenta siga cerrando: lo prueba comun/pruebas.html.
   ========================================================= */
const AjedrezTutorial = (() => {
  const J = typeof Ajedrez !== 'undefined' ? Ajedrez : require('./ajedrez.js'), AJ = J.para(5), en = (c, f) => AJ.id(c, f), W = 0, M = 1, S = 2, SH = 3, T = 4, A = 5;
  const LUGAR = {warrior: en(5, 7), mago: en(3, 8), support: en(5, 9), shooter: en(4, 5), tanque: en(2, 5), asalto: en(1, 4)};
  const CAJA = en(7, 6), LEJOS = en(5, 8);
  const ALTO = [en(0, 5), en(3, 1), en(7, 2), en(2, 9)], BAJO = [en(8, 4), en(5, 2), en(1, 7)];
  // La partida armada (`D.aj`), lista para jugar.
  function escena(){
    const P = [['warrior', 0], ['mago', 0], ['support', 0], ['shooter', 1], ['tanque', 1], ['asalto', 1]].map(([r, e]) => ({...AJ.ficha(r, e, LUGAR[r]), it: ''}));
    P[T].v = 6; P[A].v = 2; P[A].sig = 2;
    return {...AJ.vacia('bosque', 3, 0), paso: 'jugar', ronda: 1, prim: 0, P, ter: Object.fromEntries([...ALTO.map(c => [c, 'alto']), ...BAJO.map(c => [c, 'bajo'])]), pptUlt: null, fg: 'normal', fgIni: 3, cj: 'no', sue: [{c: CAJA, t: 'caja', h: 999, it: 'potas', ve: []}], ult: {n: 1, ev: []}};
  }
  // Lo que hay que hacer, en orden. `at`: hasta dónde camina; `t`, con qué (y `b` o `c`, a quién o dónde). `cierra`: el turno se termina solo. `fin`: terminarlo a mano. `libre`: sin guía.
  // Los textos, según qué falte tocar: h (el héroe), c (la casilla), a (el botón), b_ (el blanco), ok (el ✔), f (terminar el turno). `rojo`: mientras contesta el rival.
  const PASOS = [
    {n: 1, i: W, at: en(4, 6), t: 'ataque', b: SH, h: 'Los verdes son tuyos. Tocá al <b>Warrior</b>.', c: 'Caminá hasta la casilla que brilla.', b_: 'Ya lo tenés al lado. Tocá al <b>Shooter</b> para pegarle.', ok: 'Le saca 3 de vida. Confirmá con el <b>✔</b>.', rojo: 'En cada turno juega un héroe: un movimiento y una acción. Ahora contesta el rojo.'},
    {n: 2, i: M, t: 'ataque', b: SH, h: 'Ahora juega otro de los tuyos. Tocá al <b>Mago</b>.', b_: 'El Mago pega de lejos. Tocá al <b>Shooter</b>.', ok: 'Con esto lo voltea. Confirmá con el <b>✔</b>.'},
    {n: 2, i: M, fin: 1, f: '¡Uno menos! Al Mago le queda caminar, pero acá está bien. <b>Terminá el turno</b>.', rojo: '¡Ojo! Había un <b>Asalto</b> escondido.'},
    {n: 3, i: S, t: 'curar', b: M, cierra: 1, h: 'El Mago quedó golpeado. Tocá al <b>Support</b>.', a: 'El Mago quedó golpeado. Te queda el <b>Support</b>: tocá <b>Curar</b>.', b_: 'Tocá al <b>Mago</b> para curarlo.', ok: 'Recupera 3 de vida. Confirmá con el <b>✔</b>.', rojo: 'Como nuevo. Ahora se acerca el <b>Tanque</b>.'},
    {n: 4, i: W, at: CAJA, h: 'Hay una cajita sorpresa. Tocá al <b>Warrior</b>.', c: 'Se junta con solo pasar por ahí. Tocá la <b>cajita</b>.', ok: 'Confirmá con el <b>✔</b>.'},
    {n: 4, i: W, t: 'item', cierra: 1, a: '¡Una Pota! Cura hasta 3 y no gasta la acción. <b>Tocala</b>.', ok: 'Confirmá con el <b>✔</b>.', rojo: '¡Salud! Cuidado con el Asalto…'},
    {n: 5, i: M, at: LEJOS, t: 'bola', b: A, h: 'Los dos rojos quedaron pegados. Tocá al <b>Mago</b>.', c: 'La Bola de fuego quema a todos, también a los tuyos. Primero <b>alejate</b>.', a: 'Ahora sí: tocá <b>Bola de fuego</b>.', b_: 'Tirásela al <b>Asalto</b>: agarra también al de al lado.', ok: 'Confirmá con el <b>✔</b>.', rojo: '¡Qué golpe! Las habilidades tienen <b>espera</b>: esta vuelve en unas rondas.'},
    {n: 6, libre: 1}
  ];
  const TOTAL = 6;
  // ---------- 🧰 La segunda parte: las herramientas (dueño, 2026-12-30) ----------
  // Primero los botones (eso es de la pantalla: `HERR` en taberna/ajedrez-tutorial.js) y después una ronda entera, con lo que la pelea no enseña: el consumible no gasta la acción · los estados y cómo se sacan · invocar · el bicho juega al final de la ronda.
  // Vos: Warrior (con el Cuerno), Support y Summoner (con el lobo). Enfrente: Tanque, Asalto y Shooter. Sin incendio, y termina ahí: no hace falta ganarla.
  const TQ = 3, AS = 4, TI = 5, LOBO = 6;
  function escena2(){
    const P = [['warrior', 0, en(4, 6)], ['support', 0, en(5, 9)], ['summoner', 0, en(3, 8)], ['tanque', 1, en(4, 5)], ['asalto', 1, en(7, 4)], ['shooter', 1, en(2, 3)]].map(([r, e, p]) => ({...AJ.ficha(r, e, p), it: ''}));
    P[0].it = 'cuerno'; P[1].it = 'potas'; P[2].it = 'bomba'; P[2].bi = 'lobo'; P[TQ].it = 'ankh'; P[TI].it = 'cepo'; P[0].cd = [0, 1]; P[TQ].cd = [2, 0]; P[TI].cd = [1, 0];
    return {...AJ.vacia('bosque', 3, 0), paso: 'jugar', ronda: 4, prim: 0, P, ter: Object.fromEntries([...[en(0, 5), en(3, 1), en(8, 5), en(2, 9)].map(c => [c, 'alto']), ...[en(8, 3), en(5, 2), en(1, 7)].map(c => [c, 'bajo'])]), pptUlt: null, fg: 'no', cj: 'no', sue: [{c: en(7, 7), t: 'caja', h: 999, it: 'potas', ve: []}], mas: 1, ult: {n: 1, ev: []}};
  }
  const PASOS2 = [
    {n: 1, i: 0, t: 'item', h: 'Ahora, un turno completo. Tocá al <b>Warrior</b>.', a: 'Los consumibles <b>no gastan la acción</b> ni el movimiento. Tocá el <b>Cuerno de guerra</b>.', ok: 'Él y los que tenga cerca van a pegar 1 más. Confirmá con el <b>✔</b>.'},
    {n: 1, i: 0, t: 'ataque', b: TQ, b_: 'Todavía tiene la acción. Tocá al <b>Tanque</b>: con el Cuerno le saca 4, no 3.', ok: 'Le saca 4 en vez de 3. Confirmá con el <b>✔</b>.'},
    {n: 1, i: 0, at: en(5, 7), cierra: 1, c: 'Y le queda el movimiento: el orden lo elegís vos. <b>Alejate</b>.', ok: 'Confirmá con el <b>✔</b>.', rojo: '¡Todo eso, en un turno! Ahora viene el <b>Asalto</b>…'},
    {n: 2, i: 1, t: 'curar', b: 0, cierra: 1, h: 'Lo envenenó: pierde 1 por ronda. Tocá al <b>Support</b>.', a: '<b>Curar</b> también saca lo malo: veneno, raíces, maldición. Tocalo.', b_: 'Tocá al <b>Warrior</b>.', ok: 'Se cura, y chau veneno. Confirmá con el <b>✔</b>.', rojo: 'También lo saca el <b>Agua bendita</b>, que es un consumible.'},
    {n: 3, i: 2, t: 'invocar', donde: en(4, 7), cierra: 1, h: 'Te queda el <b>Summoner</b>. Tocalo.', a: 'Te queda el <b>Summoner</b>, que trae un bicho. Tocá <b>Lobo</b>.', b_: 'Elegí dónde aparece: la casilla que brilla.', ok: 'Confirmá con el <b>✔</b>.', rojo: 'Los bichos juegan <b>al final de la ronda</b>. El recién invocado espera a la siguiente: vamos hasta ahí.'},
    {n: 4, i: LOBO, t: 'ataque', b: TQ, at: en(4, 6), ronda: 6, h: 'Le toca a tu <b>Lobo</b>. Tocalo.', c: 'Le toca a tu <b>Lobo</b>: se mueve y ataca, como un héroe. Acercalo al <b>Tanque</b>.', b_: 'Tocá al <b>Tanque</b>.', ok: 'Confirmá con el <b>✔</b>.', rojo: 'Así juega un bicho: <b>una vez por ronda</b>, sin gastarte el turno.'},
    {n: 4, listo: 1}
  ];
  const RIVAL2 = [{i: AS, at: en(6, 7), t: 'daga', b: 0}, {i: TI, at: en(2, 5)}, {i: TQ}];
  // ---------- 🪤 La tercera: los trucos (dueño, 2026-12-30: «las que quedaron afuera, en un tercer episodio») ----------
  // Primero se pone un héroe, con la pantalla de verdad (`escenaPoner`: el Summoner, con el sapo y la Botella; ahí se ven los tres bichos). Después, una ronda de dos contra dos: la Botella · la Wallnut · el cepo · el sapo trae al Tanque al fuego.
  const PONE = {rol: 'summoner', bi: 'sapo', it: 'botella', c: en(5, 9), trae: {it: 'potas'}};   // `trae`: con qué viene (se le cambia); el bicho se elige
  const escenaPoner = () => ({...AJ.vacia('bosque', 3, 0), paso: 'ubicar', ter: Object.fromEntries([[en(1, 5), 'alto'], [en(8, 6), 'alto'], [en(5, 5), 'bajo'], [en(3, 3), 'bajo']]), P: [{...AJ.ficha('tanque', 1, en(4, 2)), it: 'ankh'}], fg: 'no', cj: 'no', sue: [], ult: {n: 1, ev: []}});
  const TA = 2, AA = 3, SAPO = 4, NUEZ = en(5, 4), MURO = en(5, 6), CEPO = en(8, 6);
  function escena3(){
    const P = [['summoner', 0, en(6, 7)], ['mago', 0, en(7, 7)], ['tanque', 1, en(3, 2)], ['asalto', 1, en(8, 3)]].map(([r, e, p]) => ({...AJ.ficha(r, e, p), it: ''})); P[0].bi = 'sapo'; P[0].it = 'botella'; P[0].cd = [1, 0]; P[1].it = 'cepo'; P[TA].v = 7;
    P.push({...AJ.ficha('sapo', 0, en(5, 7)), inv: 0});
    return {...AJ.vacia('bosque', 3, 0), paso: 'jugar', ronda: 3, prim: 0, P, ter: Object.fromEntries([...[en(1, 6), en(6, 2), en(2, 9)].map(c => [c, 'alto']), ...[en(2, 4), en(8, 5)].map(c => [c, 'bajo'])]), pptUlt: null, fg: 'no', cj: 'no', sue: [], mas: 2, ult: {n: 1, ev: []}};
  }
  const PASOS3 = [
    {n: 2, i: 0, t: 'item', donde: MURO, h: 'Ahora, una ronda. El Tanque se viene: tocá a tu <b>Summoner</b>.', a: 'Tocá la <b>Botella incendiaria</b>.', b_: 'Prende un muro de tres casillas. Tocá la que brilla.', ok: 'Con <b>↺ ↻</b> lo girás. Cuando te guste, confirmá con el <b>✔</b>.'},
    {n: 2, i: 0, t: 'wallnut', donde: NUEZ, cierra: 1, a: '¡Fuego! Y todavía tiene la acción: tocá <b>Wallnut</b>.', b_: 'Es una nuez que tapa el paso y los tiros. Plantala delante del <b>Tanque</b>.', ok: 'Provoca a los rivales que tenga hasta a 2 casillas. Confirmá con el <b>✔</b>.', rojo: 'El Tanque quedó <b>provocado</b>: solo puede atacar a la nuez.'},
    {n: 3, i: 1, t: 'item', donde: CEPO, cierra: 1, h: 'La nuez se comió el golpe. Tocá al <b>Mago</b>.', a: 'La nuez se comió el golpe. Te queda el <b>Mago</b>, y el Asalto lo busca: tocá el <b>Cepo</b>.', b_: 'Es una trampa. Ponela en el camino: tocá la casilla que brilla.', ok: 'Tapa tres casillas, y también se gira. Confirmá con el <b>✔</b>.', rojo: 'El rival no la ve…'},
    {n: 4, i: SAPO, t: 'lengua', b: TA, cierra: 1, h: '¡Cayó! El que pisa un cepo <b>pierde el turno</b>. Ahora juega tu <b>Sapo</b>: tocalo.', a: '¡Cayó! El que pisa un cepo <b>pierde el turno</b>. Ahora juega tu Sapo: tocá <b>Lengua</b>.', b_: '¡Cayó! El que pisa un cepo <b>pierde el turno</b>. Ahora tu Sapo: su lengua trae a un rival 2 casillas. Tocá al <b>Tanque</b>.', ok: 'Lo va a dejar <b>en el fuego</b>. Confirmá con el <b>✔</b>.', rojo: '🔥 ¡La lengua, y encima se quema! <b>Los trucos se combinan.</b>'},
    {n: 4, listo: 1}
  ];
  const RIVAL3 = [{i: TA, at: en(4, 4), t: 'ataque', b: 5}, {i: AA, at: CEPO}];
  const parte = n => n === 3 ? {escena: escena3, PASOS: PASOS3, TOTAL: 4} : n === 2 ? {escena: escena2, PASOS: PASOS2, TOTAL: 4} : {escena, PASOS, TOTAL};
  // Lo que contesta el rival: lo escrito mientras se enseña; después, un Tanque sencillo (camina hacia el más cercano y pega, sin Provocar ni Escudo: son cosas que todavía no se explicaron).
  const RIVAL = [{i: SH, t: 'ataque', b: W}, {i: A, at: en(3, 7), t: 'ataque', b: M}, {i: T, at: en(3, 6)}, {i: A, t: 'ataque', b: M}];
  function rival(G){
    if(G.sigue >= 0) return {i: G.sigue, at: G.P[G.sigue].p, via: '', t: '', b: -1};   // (pegó sin moverse: ahí se queda)
    const j = [RIVAL, RIVAL2, RIVAL3][G.mas || 0][G.guion || 0];   // (`guion`: cuántas lleva)
    if(j) return {at: G.P[j.i].p, via: '', t: '', b: -1, ...j};
    const i = AJ.libres(G, 1)[0], l = AJ.limite(G, G.ronda + 1), mios = G.P.map((p, k) => k).filter(k => !G.P[k].e && AJ.viva(G.P[k])), cel = [...AJ.pasos(G, i).keys()];
    const v = c => { const d = Math.min(...mios.map(k => AJ.dist(c, G.P[k].p))); return (d === 1 ? 0 : d) + (AJ.anillo(c) < l ? 20 : 0) + ((G.sue || []).some(x => x.t === 'brasa' && x.c === c) ? 6 : 0); };
    const at = cel.sort((a, b) => v(a) - v(b) || a - b)[0], o = AJ.opciones(G, i, at).filter(x => x.t === 'ataque').sort((a, b) => G.P[b.b].v - G.P[a.b].v)[0];   // (al que más vida tiene: nadie pierde su primera pelea)
    return {i, at, via: '', t: o ? 'ataque' : '', b: o ? o.b : -1};
  }
  // La juega en la mesa.
  // El recién invocado no juega esa ronda (dueño, 2026-12-30): en la segunda parte, para que el lobo se use igual, se adelanta hasta el final de la siguiente.
  function adelanta(G){ if(G.mas !== 1 || G.ronda !== 5 || G.salto || !(G.P[LOBO] && AJ.viva(G.P[LOBO]))) return; G.salto = 1; G.P.forEach((p, i) => { p.jugo = i !== LOBO; }); G.turno = 0; G.bic = {va: 0, ya: [LOBO], i: LOBO}; G.ult.ev = [...G.ult.ev, {t: 'bichos'}]; }
  function contesta(D){ const nueva = !(D.aj.sigue >= 0), r = J.mover(D, 1, rival(D.aj)); if(!r.error && nueva) D.aj.guion = (D.aj.guion || 0) + 1; if(!r.error) adelanta(D.aj); return r; }
  return {AJ, contesta, adelanta, parte, escenaPoner, PONE, TI, TQ, escena, PASOS, TOTAL, RIVAL, rival, W, M, S, SH, T, A, CAJA};
})();
if(typeof module !== 'undefined') module.exports = AjedrezTutorial;
