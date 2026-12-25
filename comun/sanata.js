/* =========================================================
   🤥 SANATA (2026-12-25, dueño): el segundo juego de la taberna, el grupo contra el tabernero (el GM). Reglas puras, sin pantalla.
   Usa la misma mesa que Tres copas (sillas, plata, pagos: comun/tres-copas.js) con `D.juego = 'sanata'`.

   Una mano (`D.fase = 'sanata'`, y al final 'fin', como en Tres copas, para que se pague igual). `D.sa.paso`:
   - poner:   cada uno pone lo que quiere, hasta la mitad de lo que tiene en la mesa (así, si se pierde el doble, nadie queda debiendo).
   - gm:      el tabernero tira 3d6 tapados.
   - anuncio: dice un número («Tengo 13»), cierto o no, y si quiere hace un gesto.
   - voto:    cada uno dice si le cree o grita «¡Sanata!». Gana la mayoría; empate: lo que dijo el que más puso.
       · Sanata: se levantan los dados. Si tenía menos de lo que dijo, ganan; si tenía eso o más, pierden el doble.
       · Le creen: tiran 3d6 entre todos (`dados`) y, si no llegan, vuelven a tirar uno que elige el que más puso (`repetir`). Llegar es ganar.
   Diseño y números: docs/minijuego-sanata.md.
   ========================================================= */
const Sanata = (() => {
  const TC = typeof TresCopas !== 'undefined' ? TresCopas : require('./tres-copas.js');
  const GESTOS = ['se rasca la nariz', 'no pestañea', 'se seca la transpiración', 'sonríe de costado', 'mira para otro lado', 'tamborilea los dedos en la mesa',
    'traga saliva', 'bosteza', 'se acomoda el delantal', 'silba bajito'];
  // De cada 100 veces, cuántas gana el grupo si le cree (3d6, repitiendo uno): para la ayuda del tabernero.
  const CHANCE = {10: 82, 11: 73, 12: 62, 13: 49, 14: 35, 15: 23, 16: 13, 17: 6, 18: 2};
  const d6 = rnd => 1 + Math.floor((rnd || Math.random)() * 6);
  const suma = a => a.reduce((x, y) => x + (y || 0), 0);
  const es = D => !!D && D.juego === 'sanata';
  const jugando = D => es(D) && D.fase === 'sanata';
  const nombre = (D, id) => (D.sillas.find(s => s.id === id) || {}).n || 'Alguien';
  const juegan = D => D.sillas.filter(s => s.juega);
  const activos = D => juegan(D).filter(s => !s.sale);   // los que siguen decidiendo (el que se levanta deja lo suyo en juego)
  const maximo = s => Math.floor((s.f + (s.puesto || 0)) / 2);
  const mal = error => ({error});
  function mesaNueva(){
    return {...TC.mesaNueva({aMano: true, ante: 2}), juego: 'sanata', sa: null, log: ['El tabernero abre la mesa de Sanata.']};
  }
  function puedeEmpezar(D){
    if(D.fase === 'sanata') return mal('Ya hay una mano en juego.');
    if(D.fase === 'fin' && !D.liquidada) return mal('Falta que el tabernero pague la mano anterior.');
    if(!D.sillas.some(s => !s.sale && s.f >= 2)) return mal('Hace falta al menos un personaje con 2 doblones.');
    return {ok: true};
  }
  function nuevaMano(D){
    const p = puedeEmpezar(D); if(p.error) return p;
    D.sillas = D.sillas.filter(s => !s.sale);
    D.mano++; D.paso++; D.fase = 'sanata'; D.liquidada = false; D.mostrar = false; D.ganan = []; D.premios = []; D.pagos = []; D.pozo = 0; D.pozoFin = 0; D.turno = -1; D.pideMano = [];
    D.sillas.forEach(s => { s.juega = s.f >= 2; s.fuera = false; s.fIni = s.f; s.puesto = 0; s.total = 0; });
    D.sa = {paso: 'poner', orden: [], gm: null, dice: 0, gesto: '', votos: {}, d: [], rep: null};
    TC.log(D, `— Mano ${D.mano} —`);
    return {ok: true};
  }
  // El que más puso (empate: el que puso primero), entre los que siguen.
  function jefe(D, entre){
    const o = D.sa.orden;
    return (entre || activos(D)).slice().sort((a, b) => b.total - a.total || o.indexOf(a.id) - o.indexOf(b.id))[0] || null;
  }
  function poner(D, id, n){
    if(!jugando(D) || D.sa.paso !== 'poner') return mal('Ya no se puede cambiar lo que pusiste.');
    const s = activos(D).find(x => x.id === id); if(!s) return mal('No jugás esta mano.');
    if(s.total) return mal('Ya pusiste.');
    n = Math.round(Number(n) || 0);
    if(n < 1) return mal('Hay que poner al menos 1.');
    if(n > maximo(s)) return mal(`Podés poner hasta ${maximo(s)}: la mitad de lo que tenés, por si pierden el doble.`);
    s.f -= n; s.puesto = s.total = n; D.sa.orden.push(id); D.pozo += n * 2;
    TC.log(D, `${s.n} pone ${n}; la casa pone otro tanto.`);
    revisar(D);
    return {ok: true};
  }
  function tirarGM(D, rnd){
    if(!jugando(D) || D.sa.paso !== 'gm') return mal('Ahora no.');
    D.sa.gm = [d6(rnd), d6(rnd), d6(rnd)]; D.sa.paso = 'anuncio'; D.paso++;
    TC.log(D, 'El tabernero tira tres dados y los tapa.');
    return {ok: true};
  }
  function anunciar(D, n, gesto){
    if(!jugando(D) || D.sa.paso !== 'anuncio') return mal('Ahora no.');
    n = Math.round(Number(n) || 0);
    if(n < 3 || n > 18) return mal('Con tres dados se saca entre 3 y 18.');
    D.sa.dice = n; D.sa.gesto = GESTOS.includes(gesto) ? gesto : ''; D.sa.paso = 'voto'; D.paso++;
    TC.log(D, `El tabernero dice: «Tengo ${n}»${D.sa.gesto ? ` y ${D.sa.gesto}` : ''}.`);
    return {ok: true};
  }
  function votar(D, id, v){
    if(!jugando(D) || D.sa.paso !== 'voto') return mal('Ya se decidió.');
    if(!['cree', 'sanata'].includes(v) || !activos(D).some(s => s.id === id)) return mal('No podés votar.');
    D.sa.votos[id] = v;
    revisar(D);
    return {ok: true};
  }
  function decidir(D){
    const S = D.sa, vs = juegan(D).filter(s => S.votos[s.id]), c = vs.filter(s => S.votos[s.id] === 'cree').length, g = vs.length - c;
    const empate = c === g && vs.length > 0, manda = empate ? jefe(D, vs) : null;
    S.modo = !vs.length ? 'cree' : empate ? S.votos[manda.id] : c > g ? 'cree' : 'sanata';
    S.empate = manda ? manda.id : ''; D.paso++;
    const como = manda ? ` (${c} a ${g}: decide ${manda.n}, que puso más)` : vs.length > 1 ? ` (${Math.max(c, g)} a ${Math.min(c, g)})` : '';
    if(S.modo === 'sanata'){
      const t = suma(S.gm); S.muestra = true;
      TC.log(D, `¡Sanata!${como} Se levantan los dados: el tabernero tenía ${t}.`);
      return cerrar(D, t < S.dice, t >= S.dice);
    }
    TC.log(D, `Le creen al tabernero${como}: hay que sacar ${S.dice} o más.`);
    // Los tres dados se reparten entre los que siguen; con menos o más de tres, van rotando mano a mano.
    const a = activos(D), n = a.length, r = D.mano * 3;
    S.d = [0, 1, 2].map(i => ({id: a[(r + i) % n].id, v: null}));
    S.paso = 'dados';
  }
  // Tira todos los que le tocan a esa silla.
  function tirar(D, id, rnd){
    if(!jugando(D) || D.sa.paso !== 'dados') return mal('Ahora no se tira.');
    const m = D.sa.d.filter(x => x.id === id && x.v == null); if(!m.length) return mal('No te falta tirar ninguno.');
    m.forEach(x => { x.v = d6(rnd); });
    TC.log(D, `${nombre(D, id)} saca ${m.map(x => x.v).join(' y ')}.`);
    revisar(D);
    return {ok: true};
  }
  const sumaGrupo = D => suma(D.sa.d.map(x => x.v));
  // ¿Con qué dados todavía se puede llegar, sacando 6?
  const sirve = (D, k) => sumaGrupo(D) - D.sa.d[k].v + 6 >= D.sa.dice;
  function repetir(D, id, k, rnd){
    const S = D.sa;
    if(!jugando(D) || S.paso !== 'repetir') return mal('Ahora no se tira.');
    const j = jefe(D); if(!j || j.id !== id) return mal('Lo elige el que más puso.');
    if(!S.d[k]) return mal('Elegí uno de los tres dados.');
    S.rep = {k, antes: S.d[k].v}; S.d[k].v = d6(rnd); D.paso++;
    TC.log(D, `${nombre(D, id)} vuelve a tirar el ${S.rep.antes}: sale ${S.d[k].v}. Suman ${sumaGrupo(D)}.`);
    cerrar(D, sumaGrupo(D) >= S.dice, false);
    return {ok: true};
  }
  // Pasa al paso siguiente si ya están todos (también cuando alguien se levanta).
  function revisar(D){
    if(!jugando(D)) return;
    const S = D.sa, a = activos(D);
    if(!a.length){
      if(S.paso === 'poner'){ D.fase = 'espera'; D.liquidada = true; D.sa = null; D.pozo = 0; return; }
      TC.log(D, 'No queda nadie del grupo en la mesa.'); return cerrar(D, false, false);
    }
    if(S.paso === 'poner'){ if(a.every(s => s.total)){ S.paso = 'gm'; D.paso++; } }
    else if(S.paso === 'voto'){ if(a.every(s => S.votos[s.id])) decidir(D); }
    else if(S.paso === 'dados'){
      let n = 0; S.d.forEach(x => { if(x.v == null && !a.some(s => s.id === x.id)) x.id = a[n++ % a.length].id; });
      if(S.d.some(x => x.v == null)) return;
      D.paso++; const t = sumaGrupo(D);
      if(t >= S.dice) return cerrar(D, true, false);
      if(![0, 1, 2].some(k => sirve(D, k))){ S.corto = true; return cerrar(D, false, false); }
      S.paso = 'repetir';
      TC.log(D, `Suman ${t} y hacen falta ${S.dice}: vuelven a tirar un dado.`);
    }
  }
  function cerrar(D, gana, doble){
    const S = D.sa, ps = juegan(D).filter(s => s.total);
    S.paso = 'fin'; S.gana = gana; S.doble = !!doble; D.fase = 'fin'; D.liquidada = false; D.mostrar = !!S.muestra; D.pozoFin = D.pozo; D.pozo = 0; D.paso++;
    ps.forEach(s => { if(gana) s.f += s.total * 2; else if(doble) s.f = Math.max(0, s.f - s.total); });
    D.ganan = gana ? ps.map(s => D.sillas.indexOf(s)) : [];
    D.premios = gana ? ps.map(s => ({id: s.id, gana: s.total})) : [];
    TC.log(D, gana ? '🏆 Gana el grupo: cada uno recupera lo suyo y se lleva otro tanto.' : doble ? '🍺 Gana la casa: era verdad, y pierden el doble de lo que pusieron.' : '🍺 Gana la casa: pierden lo que pusieron.');
  }
  // Antes de que el tabernero tire se va con todo lo suyo; después, lo que puso sigue en juego y se levanta al terminar.
  function levantar(D, id){
    const s = D.sillas.find(x => x.id === id);
    if(!s) return mal('No está sentado.');
    if(!jugando(D) || !s.juega) return TC.levantar(D, id);
    if(D.sa.paso === 'poner'){
      D.pozo -= s.total * 2; D.sa.orden = D.sa.orden.filter(x => x !== id); D.sillas = D.sillas.filter(x => x !== s);
      TC.log(D, `${s.n} se levanta de la mesa.`);
    } else { s.sale = true; delete D.sa.votos[id]; TC.log(D, `${s.n} se levanta: lo que puso sigue en juego.`); }
    revisar(D);
    return {ok: true};
  }
  // El tabernero apura: hace lo que falta por los que no contestan.
  function apurar(D, rnd){
    if(!jugando(D)) return mal('No hay una mano en juego.');
    const S = D.sa, a = activos(D);
    if(S.paso === 'poner'){
      if(!a.some(s => s.total)) return mal('Todavía no puso nadie.');
      a.filter(s => !s.total).forEach(s => { s.juega = false; TC.log(D, `${s.n} no juega esta mano.`); });
      revisar(D);
    } else if(S.paso === 'voto'){ TC.log(D, 'El tabernero apura la votación.'); decidir(D); }
    else if(S.paso === 'dados'){ TC.log(D, 'El tabernero tira los dados que faltan.'); [...new Set(S.d.filter(x => x.v == null).map(x => x.id))].forEach(id => tirar(D, id, rnd)); }
    else if(S.paso === 'repetir'){ TC.log(D, 'El tabernero vuelve a tirar el más bajo.'); return repetir(D, jefe(D).id, S.d.reduce((m, x, k) => x.v < S.d[m].v ? k : m, 0), rnd); }
    else return mal('Te toca a vos.');
    return {ok: true};
  }
  // El tabernero puede mostrar sus dados después de una mano en la que le creyeron.
  function mostrar(D){
    if(!es(D) || D.fase !== 'fin' || !D.sa || !D.sa.gm || D.sa.muestra) return mal('No hay nada para mostrar.');
    D.sa.muestra = true; const t = suma(D.sa.gm);
    TC.log(D, `El tabernero muestra sus dados: tenía ${t}${t < D.sa.dice ? '. ¡Era sanata!' : '. Decía la verdad.'}`);
    return {ok: true};
  }
  return {GESTOS, CHANCE, es, jugando, mesaNueva, puedeEmpezar, nuevaMano, maximo, poner, tirarGM, anunciar, votar, tirar, repetir, sirve, jefe, activos, juegan, suma, sumaGrupo, levantar, apurar, mostrar};
})();
if(typeof module !== 'undefined') module.exports = Sanata;
