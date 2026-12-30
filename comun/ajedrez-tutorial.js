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
  // Lo que contesta el rival: lo escrito mientras se enseña; después, un Tanque sencillo (camina hacia el más cercano y pega, sin Provocar ni Escudo: son cosas que todavía no se explicaron).
  const RIVAL = [{i: SH, t: 'ataque', b: W}, {i: A, at: en(3, 7), t: 'ataque', b: M}, {i: T, at: en(3, 6)}, {i: A, t: 'ataque', b: M}];
  function rival(G){
    if(G.sigue >= 0) return {i: G.sigue, at: G.P[G.sigue].p, via: '', t: '', b: -1};   // (pegó sin moverse: ahí se queda)
    const j = RIVAL[G.guion || 0];   // (`guion`: cuántas lleva)
    if(j) return {at: G.P[j.i].p, via: '', t: '', b: -1, ...j};
    const i = AJ.libres(G, 1)[0], l = AJ.limite(G, G.ronda + 1), mios = G.P.map((p, k) => k).filter(k => !G.P[k].e && AJ.viva(G.P[k])), cel = [...AJ.pasos(G, i).keys()];
    const v = c => { const d = Math.min(...mios.map(k => AJ.dist(c, G.P[k].p))); return (d === 1 ? 0 : d) + (AJ.anillo(c) < l ? 20 : 0) + ((G.sue || []).some(x => x.t === 'brasa' && x.c === c) ? 6 : 0); };
    const at = cel.sort((a, b) => v(a) - v(b) || a - b)[0], o = AJ.opciones(G, i, at).filter(x => x.t === 'ataque').sort((a, b) => G.P[b.b].v - G.P[a.b].v)[0];   // (al que más vida tiene: nadie pierde su primera pelea)
    return {i, at, via: '', t: o ? 'ataque' : '', b: o ? o.b : -1};
  }
  // La juega en la mesa.
  function contesta(D){ const nueva = !(D.aj.sigue >= 0), r = J.mover(D, 1, rival(D.aj)); if(!r.error && nueva) D.aj.guion = (D.aj.guion || 0) + 1; return r; }
  return {AJ, contesta, escena, PASOS, TOTAL, RIVAL, rival, W, M, S, SH, T, A, CAJA};
})();
if(typeof module !== 'undefined') module.exports = AjedrezTutorial;
