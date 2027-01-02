/* =========================================================
   ♟️ AJEDREZ PINTOÍSTA (2026-12-26, dueño): el tercer juego de la taberna, el grupo contra el tabernero (el GM). Reglas puras, sin pantalla.
   Usa la misma mesa que Tres copas (sillas, plata, pagos: comun/tres-copas.js) con `D.juego = 'ajedrez'`.

   Una partida (`D.fase = 'ajedrez'`, y al final 'fin', para que se pague como las otras). `D.aj.paso`:
   - armar: cada uno pone plata y el grupo elige sus fichas (una por jugador, mínimo 3, sin repetir rol); el GM elige las suyas a ciegas.
   - ppt: piedra, papel o tijera entre el grupo y el tabernero: el que gana elige: poner la primera ficha o actuar primero (`decidir`).
   - ubicar: de a una, alternando y a la vista de todos, cada equipo pone sus fichas en su zona.
   - jugar: una ficha por turno, alternando equipos; en cada ronda juega una vez cada una (y si un equipo tiene menos, las suyas repiten: `seguir`). Mover y después una sola cosa. Sin dados.
   Los roles son datos (`ROLES`): para sumar otros (las razas del GM, que vienen después) alcanza con agregarlos ahí y su acción en `opciones`/`aplicar`.
   El tablero: los obstáculos salen al azar en cada partida (`alAzar`; alto = tapa el paso y el tiro; bajo = tapa solo el paso). Los fijos de `MAPAS` quedan de muestra y para los ilustrados.
   Casilla = fila × ANCHO + columna. El tablero es un hexágono de 6 por lado (91 casillas, once filas de 6 a 11) con tres fichas, y un anillo más por cada ficha extra (dueño, 2026-12-27): girado media vuelta es igual.
   El grupo sale de las filas de abajo y el tabernero de las de arriba (`SALIDA`, tres en el chico); las del medio son la zona neutral, y ahí van los obstáculos.
   Diseño y números: docs/minijuego-ajedrez.md. Pantalla: taberna/ajedrez.js y taberna/ajedrez-3d.js.
   ========================================================= */
// El tamaño del tablero sale de la cantidad de fichas (dueño, 2026-12-27: «un mínimo con 3 fichas, y cada héroe adicional aumenta en 1 el tamaño del mapa»): con tres, el hexágono de 6 por lado (radio 5); una
// ficha más, un anillo más. Todo lo de abajo se arma una vez por radio (`tablero(rad)`), y cada función usa el de la partida que le pasan (`ancho`). `Ajedrez.de(D)`: el mismo, con las casillas (`CEL`, `zona`,
// `anillo`, `id`…) de esa partida; `Ajedrez` a secas trae las del más chico.
const Ajedrez = (() => {
  const CHICO = 5, GRANDE = 10, hechos = {}, crudo = r => hechos[r] = hechos[r] || tablero(r);
  const radioDe = (n, eq) => Math.max(CHICO, Math.min(GRANDE, CHICO + n - 3 + (eq || 2) - 2));   // (y un anillo más por cada equipo que pase de dos; dueño, 2026-12-27)
  const radio = o => { const a = o && (o.ancho || o.aj && o.aj.ancho), r = (a - 1) / 2; return Number.isInteger(r) && r >= CHICO && r <= GRANDE ? r : 0; };
  const con = {}, para = r => { if(con[r]) return con[r]; const X = con[r] = {...crudo(r)};
    Object.keys(X).forEach(k => { if(typeof X[k] === 'function') X[k] = (o, ...a) => crudo(o && typeof o === 'object' && radio(o) || r)[k](o, ...a); }); return Object.assign(X, {para, de: D => para(radio(D) || CHICO), radioDe}); };
const tablero = RAD => {
  const TC = typeof TresCopas !== 'undefined' ? TresCopas : require('./tres-copas.js');
  const MIN = 3, TURNO_S = 30, CRITICO = 1, NUEZ = 2, BORDE = 2;
  // v vida · m pasos · a daño · r alcance del ataque. De cada skill: esp = rondas de espera · alc = a qué distancia (0 = sobre sí) · d = daño.
  const ROLES = {
    warrior: {n: 'Warrior', ico: '🪓', v: 6, m: 3, a: 3, r: 1, golpe: 'Hachazo', sk: [
      {t: 'fuerte', n: 'Pegar fuerte', ico: '💪', esp: 2, alc: 1, d: 4, txt: 'Un golpe con todo al rival de al lado: 4 de daño, 1 más que el Hachazo.'},
      {t: 'embestida', n: 'Embestida', ico: '🐂', esp: 2, alc: 5, d: 1, empuja: 2, txt: 'Corre en línea recta, hasta 4 casillas, le pega 1 al rival con el que choca y lo empuja 2 para atrás. Si en el empujón da contra un obstáculo, pierde 1 más; si da contra otro, pierden 1 cada uno. Rompe los obstáculos que cruza y descubre al que está en sigilo. También sirve para salir: puede correr sin pegarle a nadie. Puede moverse y después embestir, pero después de embestir ya no se mueve. Si pega, gasta la acción. Si solo corre y no se había movido, todavía puede hacer su ataque, pero no Pegar fuerte.'}]},
    asalto: {n: 'Asalto', ico: '🗡️', v: 7, m: 5, a: 2, r: 1, golpe: 'Puñalada', sk: [
      {t: 'sigilo', n: 'Sigilo', ico: '🌫️', esp: 2, alc: 0, txt: 'Los rivales no lo ven, y su próximo golpe es crítico: +1. Dura hasta que pega o hasta el final de la ronda siguiente. Lo descubren si lo agarra un golpe en área, si pisa un cepo o si un rival se lo choca.'},
      {t: 'daga', n: 'Daga envenenada', ico: '🐍', esp: 2, alc: 1, d: 2, txt: '2 de daño, y 1 más de veneno en cada una de las dos rondas siguientes.'}]},
    tanque: {n: 'Tanque', ico: '🛡️', v: 11, m: 3, a: 2, r: 1, golpe: 'Escudazo', sk: [
      {t: 'provocar', n: 'Provocar', ico: '😡', esp: 2, alc: 3, txt: 'Los rivales a 3 casillas o menos no pueden hacerle nada hostil a nadie más que a él en su próximo turno. Moverse, curar y ayudar a los suyos, sí.'},
      {t: 'escudo', n: 'Escudo', ico: '🛡️', esp: 2, alc: 1, txt: 'Él y los aliados que tenga al lado reciben 1 menos por golpe. A los aliados les dura hasta el final de la ronda siguiente; a él, una ronda más.'}]},
    shooter: {n: 'Shooter', ico: '🎯', v: 5, m: 2, a: 2, r: 4, golpe: 'Disparo', sk: [
      {t: 'tiro', n: 'Tiro cargado', ico: '💥', esp: 2, alc: 5, d: 4, txt: '4 de daño. Gasta la acción y también el movimiento: solo si no se mueve en todo el turno.'},
      {t: 'salto', n: 'Salto', ico: '🦘', esp: 2, alc: 3, mueve: true, txt: 'En vez de caminar, salta por encima de todo. Es su movimiento y no gasta la acción: puede disparar antes o después.'}]},
    mago: {n: 'Mago', ico: '🧙', v: 5, m: 2, a: 2, r: 3, golpe: 'Chispazo', salta: true, golpeTxt: 'La chispa salta: además le saca 1 a un rival que esté pegado al blanco (el de menos vida). A los tuyos no.', sk: [   // ⚡ el Chispazo salta (dueño, 2027-01-02; medido: de 44 a 51 de cada 100)
      {t: 'bola', n: 'Bola de fuego', ico: '☄️', esp: 2, alc: 4, d: 2, txt: 'La tira a cualquier casilla que vea, hasta a 4: 2 al que esté justo ahí y 1 a los de las seis casillas de al lado, también a los propios. Quema lo que haya de madera, las plantas y las cajitas. El piso queda prendido hasta el final de la ronda: el que siga ahí cuando se apaga pierde 1.'},
      {t: 'teletransporte', n: 'Teletransporte', ico: '✨', esp: 2, alc: 4, mueve: true, txt: 'En vez de caminar, aparece en cualquier casilla libre. Es su movimiento y no gasta la acción: puede atacar o usar la Bola de fuego antes o después.'}]},
    support: {n: 'Support', ico: '✚', v: 8, m: 3, a: 2, r: 2, golpe: 'Destello', sk: [
      {t: 'curar', n: 'Curar', ico: '💚', esp: 2, alc: 3, txt: 'Un aliado (o él mismo) recupera 3 de vida y se le va todo lo malo: veneno, raíces, maldición y provocación. También sirve si está sano pero tiene algo de eso.'},
      {t: 'envion', n: 'Envión', ico: '⏩', esp: 3, alc: 3, txt: 'Un aliado que ya jugó esta ronda vuelve a jugar.'}]},
    debuffer: {n: 'Debuffer', ico: '💀', v: 7, m: 3, a: 2, r: 3, golpe: 'Maleficio', sk: [
      {t: 'raices', n: 'Raíces', ico: '🌿', esp: 2, alc: 3, d: 1, txt: '1 de daño, y no se mueve en su próximo turno. Al que las lanza le devuelven 1 de vida. Si hay rivales justo en la línea, 1 de daño a cada uno.'},
      {t: 'maldicion', n: 'Maldición', ico: '🐈‍⬛', esp: 2, alc: 4, txt: 'No hace daño. Hasta el final de la ronda siguiente, el maldito pega 1 menos y cada golpe que recibe le saca 1 más.'}]},
    summoner: {n: 'Summoner', ico: '🦌', v: 6, m: 2, a: 2, r: 2, golpe: 'Espinas', sk: [
      {t: 'invocar', n: 'Invocar', ico: '🐾', esp: 2, alc: 1, crea: 'bicho', txt: 'Elegís un bicho en el momento —avispón, lobo o sapo— y aparece a su lado. Juega en el mismo turno que él, antes o después (el lobo y el sapo, desde la ronda siguiente). Uno solo a la vez; si cae, podés invocar otro, el mismo o uno distinto.'},
      {t: 'wallnut', n: 'Wallnut', ico: '🥜', esp: 2, alc: 3, crea: 'wallnut', txt: 'Planta una nuez de 1 de vida que tapa el paso y los tiros de los dos equipos, hasta que alguien la rompa. Al plantarla provoca a los rivales que tenga hasta a 2 casillas. Una sola a la vez.'}]}
  };
  // Lo que invoca el Summoner (dueño, 2026-12-26): la Wallnut siempre, y uno de los tres bichos, que se elige junto con él (`BICHOS`; en la ficha, `bi`). No se eligen como ficha, no cuentan para ganar ni para el incendio, y se van si él cae. En `G.P` llevan `inv`: el índice de su Summoner.
  // **El Summoner y su bicho comparten el turno** (dueño, 2026-12-31: «el turno es de summoner más invocación juntos»; antes, al final de la ronda, y antes, de regalo en cualquier turno): juega uno y después el otro, en el orden que se quiera.
  // `G.sigue`: la ficha que quedó a mitad de su jugada. `G.debe`: ya jugó el bicho, falta su Summoner (ese índice + 1). `G.hecho`: ya jugó el Summoner (índice + 1) y su bicho todavía puede. La Wallnut no juega nunca (`quieta`).
  const INVOCA = {
    avispon: {n: 'Avispón', ico: '🐝', v: 3, m: 4, a: 1, r: 1, golpe: 'Aguijón', vuela: true, ya: true, sk: [], txt: 'Vuela por encima de todo: obstáculos, rivales y cepos. Sale volando de una: juega en la misma ronda en que aparece. Junta las cajitas, y lo que traen es para su Summoner. Cuando cae, explota: 1 de daño a todos los que tenga al lado, de cualquier equipo.', corto: 'Vuela, junta las cajitas y explota al caer'},
    lobo: {n: 'Lobo', ico: '🐺', v: 4, m: 3, a: 1, r: 1, golpe: 'Mordida', manada: 1, sk: [], txt: 'En manada muerde 2: cuando al rival que muerde lo tiene al lado, además, otro héroe del equipo del lobo.', corto: 'Muerde más si un compañero también está al lado del rival'},
    sapo: {n: 'Sapo', ico: '🐸', v: 4, m: 2, a: 1, r: 1, golpe: 'Lengüetazo', sk: [{t: 'lengua', n: 'Lengua', ico: '👅', esp: 0, alc: 3, d: 1, tira: 2, txt: '1 de daño: agarra a un rival y lo trae 2 casillas.'}], txt: 'De lejos, usa la lengua.', corto: 'Con la lengua, arrastra al rival'},
    wallnut: {n: 'Wallnut', ico: '🥜', v: 1, m: 0, a: 0, r: 0, golpe: '', quieta: true, sk: [], txt: 'Tapa el paso y los tiros de los dos equipos. Cualquier golpe la rompe, también los de su equipo.'}
  };
  const TIPOS = {...ROLES, ...INVOCA}, BICHOS = ['avispon', 'lobo', 'sapo'], bichoDe = p => BICHOS.includes(p.bi) ? p.bi : 'avispon';
  // 🐾 El bicho se elige al invocar (dueño, 2027-01-02; antes, al armar el equipo), y al volver a invocar puede ser otro. El que tiene un Summoner es el que está vivo en el tablero: no se guarda en su ficha.
  const biDe = (G, i) => { const q = G.P.find(q => q.inv === i && BICHOS.includes(q.rol) && q.v > 0); return q ? q.rol : ''; };
  // Un skill como lo tiene esa ficha: el de invocar lleva el nombre y lo que hace su bicho. `bi`: cuál.
  const skDe = (bi, s) => { if(s.t !== 'invocar' || !BICHOS.includes(bi)) return s; const b = INVOCA[bichoDe({bi})]; const mas = b.sk.map(x => ' ' + x.txt).join(''); return {...s, n: b.n, ico: b.ico, txt: b.ya ? `Aparece a su lado: ${b.v} de vida, ${b.m} pasos, pega ${b.a}. ${b.txt}${mas} Juega en el mismo turno que él, antes o después. Uno solo a la vez.` : `Aparece a su lado: ${b.v} de vida, ${b.m} pasos, pega ${b.a}. ${b.txt}${mas} Juega en el mismo turno que él, antes o después, desde la ronda siguiente. Uno solo a la vez.`}; };
  // El emoji de un héroe: el de su rol. El Summoner, el ciervo (dueño, 2026-12-29; antes, la cara de su bicho, y se confundían).
  const icoDe = p => TIPOS[p.rol].ico;
  const CURA = 3;
  const MAPAS = {
    taberna: {n: 'La taberna', ico: '🍺', alto: [[2, 3], [7, 4], [3, 5]], bajo: [[5, 5], [4, 3], [0, 4]], dice: 'Barriles, estantes y cajones (tapan el paso y el tiro); mesas, bancos y bolsas (se tira por encima)'},
    bosque: {n: 'El bosque', ico: '🌲', alto: [[1, 3], [4, 4], [7, 3], [2, 5]], bajo: [[8, 4], [5, 3]], dice: 'Árboles y peñascos (tapan el paso y el tiro); troncos, arbustos y hongos (se tira por encima)'},
    templo: {n: 'El templo abandonado', ico: '🏛️', alto: [[1, 4], [5, 3], [3, 5], [8, 4]], bajo: [[5, 5], [3, 3]], dice: 'Columnas, estatuas y paredes (tapan el paso y el tiro); un altar, vasijas y escombros (se tira por encima)'}
  };

  // 🎒 Los consumibles (T18, dueño, 2026-12-26: «un consumible por personaje… que no se puedan repetir en el equipo»). Cada ficha lleva uno (`it`), a ciegas; se usa una vez, en el turno de esa ficha y sin gastar su
  // acción (`usar`), antes o después de moverse. Si la ficha cae sin usarlo, se pierde. Son más de ocho porque puede haber ocho fichas por lado. `alc`: a cuántas casillas.
  const ITEMS = {   // (`ojo` es el Amuleto: primero se llamó Ojo turco)
    potas: {n: 'Pota', ico: '🍺', cura: 3, txt: 'Se la toma él y se cura 3.'},
    antidoto: {n: 'Agua bendita', ico: '💧', alc: 2, cura: 1, txt: 'Hasta a 2 casillas. A él o a un aliado: le saca veneno, raíces, maldición y provocación, le cura 1 y lo deja bendito: hasta el final de la ronda siguiente no le entra ninguno de esos males. A un rival: le rompe el escudo, el amuleto y el cuerno.'},
    cuerno: {n: 'Cuerno de guerra', ico: '📯', alc: 2, txt: 'Él y los suyos que estén hasta a 2 casillas hacen 1 más de daño en su próximo golpe. Si no pegan, se les va al final de la ronda siguiente.'},
    ankh: {n: 'Ankh de Reencarnación', ico: '☥', solo: true, txt: 'Se usa solo: la primera vez que caería, queda con 1 de vida y titilando: nadie le puede hacer nada hasta que se mueva o actúe.'},
    bomba: {n: 'Bomba', ico: '💣', alc: 3, d: 2, txt: 'La tira hasta a 3 casillas: 2 al que esté justo ahí y 1 a los de las seis casillas de al lado, también a los suyos. Rompe cualquier obstáculo, hasta los de piedra, y las cajitas que agarre.'},
    botella: {n: 'Botella incendiaria', ico: '🔥', alc: 3, d: 1, txt: 'Un muro de fuego de tres casillas, a rango 3: se elige el centro y se puede girar. Al caer, 1 de daño a los que estén ahí, también a los suyos. Quema lo que haya de madera, las plantas y las cajitas. Al terminar esta ronda y la siguiente, el que siga ahí pierde 1.'},
    revive: {n: 'Poción de revivir', ico: '⚗️', alc: 3, txt: 'Se la tira al cadáver de un aliado que esté hasta a 3 casillas: se levanta ahí mismo con 1 de vida y sin consumible, y juega desde la ronda siguiente. Hasta que se mueva o actúe queda titilando: nadie le puede hacer nada. Hay 3 rondas para usarla.'},
    ojo: {n: 'Amuleto', ico: '🧿', alc: 2, txt: 'A él o a un aliado hasta a 2 casillas: el próximo golpe que reciba no le hace nada.'},
    cepo: {n: 'Cepo', ico: '🪤', alc: 3, txt: 'Lo esconde en tres casillas juntas, a rango 3, donde no haya rivales. El primer rival que pise una pierde el turno: queda ahí. Si lo empujan o lo arrastran, no se mueve en su próximo turno. El rival no se entera de que está.'},
    gancho: {n: 'Gancho', ico: '🪝', alc: 4, txt: 'Hasta a 4 casillas. De un obstáculo: se cuelga y queda a su lado. De un héroe, aliado o rival: elige entre viajar hasta él o traerlo a su lado. Si engancha a uno en sigilo, lo descubre y lo trae. No le gasta el movimiento.'}
  };
  // (el que se salva con el Ankh también queda titilando; dueño, 2026-12-27)
  const ANKH = 1;
  // Qué consumible le rinde a cada rol (dueño, 2026-12-27): cuántas partidas de más o de menos gana, de cada 100, contra llevar uno cualquiera. Medido con la compu jugando contra sí misma (de nuevo el 2027-01-01:
  // 28.700 partidas de tres, cuatro y cinco héroes; ±1,4); en el orden de `ITEMS`. Si cambian los números de una ficha o de un consumible, hay que volver a medir.
  const RINDE = {   // pota, agua bendita, cuerno, ankh, bomba, botella, revivir, amuleto, cepo, gancho
    warrior: [-1, -2, 0, 10, 5, -1, -4, -2, 0, -6], asalto: [4, -1, 2, 3, 4, -2, 0, -1, 0, -7], tanque: [1, -2, 4, -2, 3, -1, 3, -2, 0, -5], shooter: [6, -1, 2, 4, 0, -2, -1, 2, -1, -9],
    mago: [-1, -1, 4, 4, 2, -1, -2, 0, -1, -4], support: [4, -2, 4, -2, 2, 1, 1, -1, -1, -6], debuffer: [4, 1, 2, -2, 2, -2, 2, 0, -1, -6], summoner: [5, 0, 4, 2, 4, 0, 2, -2, -2, -12]
  };
  const rinde = (r, it) => RINDE[r][Object.keys(ITEMS).indexOf(it)];
  // Reparte los consumibles entre esos roles, sin repetir: primero la pareja que más rinde. `duda`: cuánto se equivoca. Devuelve {rol: consumible}.
  // Cuántas más de 50 de cada 100 gana un equipo con esa clase contra uno que tenga la otra (en el orden de `ROLES`; 25.000 partidas de la compu contra sí misma, 2026-12-27).
  const CONTRA = {warrior: [0, 4, 8, 13, 13, 12, 11, 6], asalto: [-4, 0, 4, 8, 10, 7, 6, 3], tanque: [-8, -4, 0, 3, 5, 2, 0, -3], shooter: [-13, -8, -3, 0, 3, -1, -2, -7], mago: [-13, -10, -5, -3, 0, -2, -5, -7], support: [-12, -7, -2, 1, 2, 0, -1, -6], debuffer: [-11, -6, 0, 2, 5, 1, 0, -5], summoner: [-6, -3, 3, 7, 7, 6, 5, 0]};   // (medido de nuevo el 2026-12-29: 20.000 partidas de la compu contra sí misma)
  // Para la Muy difícil (dueño, 2027-01-01), separado: cuánto suma cada clase de por sí, cuánto más o menos contra cada rival y con cada compañero, y con cada consumible (en el orden de `ITEMS`). Medido con 885 partidas entre dos
  // Difíciles (±5) sobre 28.700 entre dos Normales: cuando se juega mejor convienen otros (la Normal exagera al Tanque), y con los números de la Normal armar el equipo no le servía de nada contra la Difícil.
  const FUERZA = [-1, 2.5, 3, -1, 1, 2.5, 1.5, -1],   // (medido de nuevo al cerrar el balance, 2027-01-03: ~500 partidas por clase entre dos Difíciles; antes [7.5, 2.5, -1, -2, -6, 3.5, 5, -9]. Los cruces y los consumibles siguen con lo del 2027-01-01)
    DUELO = {warrior: [0, -1.5, 0, -3.5, -0.5, -1.5, -1.5, -1], asalto: [1.5, 0, -0.5, 0, 1, -4, 1.5, 0], tanque: [0, 0.5, 0, 0.5, 0, 1, -2, -2.5], shooter: [3.5, 0, -0.5, 0, -4, 2.5, 2.5, -0.5], mago: [0.5, -1, 0, 4, 0, -1, -2.5, 2.5], support: [1.5, 4, -1, -2.5, 1, 0, 0.5, -2], debuffer: [1.5, -1.5, 2, -2.5, 2.5, -0.5, 0, -1], summoner: [1, 0, 2.5, 0.5, -2.5, 2, 1, 0]},
    JUNTO = {warrior: [0, 0.5, -1, -0.5, 0.5, 0, 0, 0.5], asalto: [0.5, 0, 0, -0.5, 0, -0.5, 0, 0], tanque: [-1, 0, 0, 0.5, 0, 0, 0, 0], shooter: [-0.5, -0.5, 0.5, 0, 0, 0.5, 0, 0], mago: [0.5, 0, 0, 0, 0, 0, 0, -0.5], support: [0, -0.5, 0, 0.5, 0, 0, 0, 0], debuffer: [0, 0, 0, 0, 0, 0, 0, 0], summoner: [0.5, 0, 0, 0, -0.5, 0, 0, 0]},
    RINDE_D = {warrior: [-3, 2, 0, 7.5, 8, 1, -6, -0.5, -3.5, -6], asalto: [1, 2, 1, 1.5, 7.5, 0, -2.5, 0, -3.5, -7], tanque: [-1.5, 1.5, 3.5, -2.5, 6.5, 1.5, 0, -0.5, -3, -5.5], shooter: [3, 2.5, 1.5, 2.5, 4, 0.5, -3.5, 3, -4, -9], mago: [-3, 2.5, 3, 2.5, 5.5, 1, -4, 1, -4.5, -4], support: [1, 1.5, 3.5, -2.5, 5.5, 3.5, -2, 0.5, -4, -6.5], debuffer: [1, 4, 1.5, -2.5, 5.5, 0.5, -0.5, 1, -4, -6.5], summoner: [2, 3.5, 3, 1, 7, 2, -1, -0.5, -4.5, -11.5]};
  // Qué tan bien le va a un equipo entero `T` contra los que ya puso el rival (`R`) y los `faltan` que no se saben (uno cualquiera).
  const LR = Object.keys(ROLES), equipoVale = (T, R, faltan) => T.reduce((s, r, i) => { const d = DUELO[r]; return s + FUERZA[LR.indexOf(r)] + T.slice(i + 1).reduce((t, q) => t + JUNTO[r][LR.indexOf(q)], 0) + R.reduce((t, q) => t + d[LR.indexOf(q)], 0) + faltan * d.reduce((t, x) => t + x, 0) / 8; }, 0);
  // Lo que vale elegir `r`: el mejor equipo de `cada` que se puede completar con él y con los que ya están (`S`), con al menos uno de cerca y uno de lejos.
  function bien(r, S, R, cada, faltan){
    const l = LR.filter(q => q !== r && !S.includes(q)); let m = -Infinity;
    (function va(T, d){ if(T.length >= cada){ if(new Set(T.map(q => ROLES[q].r > 1)).size > 1) m = Math.max(m, equipoVale(T, R, faltan)); return; } for(let i = d; i < l.length; i++) va([...T, l[i]], i + 1); })([...S, r], 0);
    return m;
  }
  const contra = (r, l) => l.reduce((s, q) => s + CONTRA[r][Object.keys(ROLES).indexOf(q)], 0);
  // El que mejor le va a esa clase entre los que no estén usados (`duda`: cuánto se equivoca).
  const itemPara = (r, usados, duda, rnd, arma) => { const z = rnd || Math.random; return Object.keys(ITEMS).filter(k => !usados.includes(k)).map(it => ({it, s: (arma ? RINDE_D[r][Object.keys(ITEMS).indexOf(it)] : rinde(r, it)) + (z() * 2 - 1) * duda})).sort((a, b) => b.s - a.s)[0].it; };

  // 💧 El Agua bendita que lleva la compu (dueño, 2026-12-29): si un rival ya puso al Debuffer, cada héroe suyo tiene esta chance de llevarla (una por equipo), y más si además está el Tanque o el Asalto: muchos estados para sacar.
  const conAgua = (G, e) => { const hay = r => G.P.some(p => p.e !== e && p.rol === r); return hay('debuffer') ? .25 + (hay('tanque') ? .15 : 0) + (hay('asalto') ? .15 : 0) : 0; };

  // Los que mejor le rinden a cada héroe: la pantalla los marca con ⭐. Quien pone uno elige sí o sí (dueño, 2026-12-28; antes venía cargado); `itemDe` es para los que pone la compu, o para el compañero al que le sacan el suyo: uno de esos al azar (`buenos`,
  // hasta cuatro) que nadie de su equipo lleve; si están todos tomados, el mejor de los que quedan.
  const buenos = r => Object.keys(ITEMS).filter(k => rinde(r, k) >= 2).sort((a, b) => rinde(r, b) - rinde(r, a)).slice(0, 4);
  const itemDe = (r, usados, rnd) => { const l = buenos(r).filter(k => !usados.includes(k)); return l.length ? l[Math.floor((rnd || Math.random)() * l.length)] : itemPara(r, usados, 0, rnd); };

  // 🎲 «Al azar» para el que juega (dueño, 2026-12-30): el héroe, mirando lo que ya hay en el tablero como la compu (`eligeRol`); el consumible, más seguido los que le rinden, pero puede salir cualquiera que no lleve otro del equipo (para probarlos todos).
  const itemAlAzar = (G, e, r, usados, rnd) => {
    const z = rnd || Math.random, l = Object.keys(ITEMS).filter(k => !usados.includes(k)), p = k => Math.exp(rinde(r, k) / 8) + (k === 'antidoto' ? conAgua(G, e) * 6 : 0); if(!l.length) return itemDe(r, usados, z);
    let x = z() * l.reduce((s, k) => s + p(k), 0); return l.find(k => (x -= p(k)) < 0) || l[l.length - 1];
  };
  // `sin`: el héroe que salió recién, para que al volver a tocar salga otro.
  function heroeAlAzar(G, e, sin, rnd){
    const z = rnd || Math.random; let r = eligeRol(G, e, 40, z); for(let k = 0; k < 20 && r === sin; k++) r = eligeRol(G, e, 40, z);
    return {r, it: itemAlAzar(G, e, r, puestos(G, e).map(p => p.it), z), bi: ''};
  }

  // ---------- El tablero ----------
  // Las filas de salida crecen con el tablero, para que el medio no quede larguísimo: 3 con radio 5, 4 con 6 y 7, 5 con 8 y 9, 6 con 10 (en el medio quedan 5, 5, 7, 7, 9 y 9).
  const F = 2 * RAD + 1, ANCHO = F, SALIDA = 3 + Math.ceil((RAD - CHICO) / 2), W = f => ANCHO - Math.abs(f - RAD), id = (c, f) => f * ANCHO + c, CEL = [];
  for(let f = 0; f < F; f++) for(let c = 0; c < W(f); c++) CEL.push(id(c, f));
  const espejo = i => { const f = i / ANCHO | 0; return id(W(f) - 1 - i % ANCHO, F - 1 - f); };
  const C = [], DE = {};
  CEL.forEach(i => { const f = i / ANCHO | 0, y = f - RAD, x = i % ANCHO + Math.max(-RAD, -RAD - y); C[i] = [x, y, -x - y]; DE[x + ',' + y] = i; });
  // Dónde pone sus fichas cada equipo. Con dos, las filas de abajo y las de arriba. Con más (`n`; hasta seis, dueño, 2026-12-27), un rincón cada uno, repartidos parejo por el borde: el 0 abajo, y los demás dando la vuelta.
  const zona = (e, n) => { if(!(n > 2)) return CEL.filter(i => { const f = i / ANCHO | 0; return e ? f < SALIDA : f >= F - SALIDA; }); const k = n + '|' + e; return ZON[k] = ZON[k] || CEL.filter(i => dist(i, rincon(e, n)) <= HONDO); };
  const ZON = {}, HONDO = 2;
  let BOR = null; const rincon = (e, n) => { BOR = BOR || CEL.filter(i => anillo(i) === 0).map(i => ({i, a: (Math.atan2(xy(i).z, xy(i).x) - Math.PI / 2 + 4 * Math.PI + 1e-9) % (2 * Math.PI)})).sort((a, b) => a.a - b.a).map(x => x.i); return BOR[Math.round(e * BOR.length / n) % BOR.length]; };
  // La casilla que queda ahí si se gira el tablero `k` sextos de vuelta.
  const girada = (i, k) => { let q = C[i]; for(; k > 0; k--) q = [-q[1], -q[2], -q[0]]; return DE[q[0] + ',' + q[1]]; };
  const xy = i => ({x: C[i][0] + C[i][1] / 2, z: C[i][1] * Math.sqrt(3) / 2});   // el centro de la casilla, para dibujarla
  const dist = (a, b) => Math.max(Math.abs(C[a][0] - C[b][0]), Math.abs(C[a][1] - C[b][1]), Math.abs(C[a][2] - C[b][2]));
  const DIR = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const paso1 = (i, d) => DE[(C[i][0] + DIR[d][0]) + ',' + (C[i][1] + DIR[d][1])];
  const VEC = []; CEL.forEach(i => { VEC[i] = DIR.map((_, d) => paso1(i, d)).filter(x => x != null); });
  // Las casillas que cruza el tiro, sin las puntas. Cuando pasa justo por el borde entre dos, hay dos caminos (`m` = 1 o −1): alcanza con uno libre.
  const LIN = {};
  function linea(a, b, m){
    const k = (a * 999 + b + 1) * m; if(LIN[k]) return LIN[k];
    const n = dist(a, b), out = [];
    for(let t = 1; t < n; t++){
      const p = [0, 1, 2].map(j => C[a][j] + (C[b][j] - C[a][j]) * t / n + [1e-6, 2e-6, -3e-6][j] * m), r = p.map(Math.round), e = p.map((v, j) => Math.abs(v - r[j]));
      const x = e.indexOf(Math.max(...e)); r[x] = -(r[(x + 1) % 3] + r[(x + 2) % 3]);
      out.push(DE[(r[0] || 0) + ',' + (r[1] || 0)]);
    }
    return LIN[k] = out;
  }
  const anillo = i => RAD - Math.max(...C[i].map(Math.abs));
  const terreno = {};
  Object.entries(MAPAS).forEach(([k, m]) => { const T = terreno[k] = {}; ['alto', 'bajo'].forEach(q => m[q].forEach(([c, f]) => { const y = f - CHICO, i = DE[(c + Math.max(-CHICO, -CHICO - y)) + ',' + y]; T[i] = q; T[espejo(i)] = q; })); });
  const T = G => G.ter || terreno[G.mapa] || {};
  // 🔥 Qué objeto es cada obstáculo (dueño, 2026-12-27: «que haya determinados obstáculos que se quemen»): la madera y las plantas arden con la Bola de fuego y la Botella; la piedra, los hongos y los huesos, no.
  // Un 1 por cada variante que arde, en el mismo orden que `OBS` (taberna/ajedrez-3d.js): si se suma o se saca un dibujo, tocar los dos. En el templo es todo de piedra.
  const ARDE = {
    taberna: {alto: [1, 1, 1, 1, 1], bajo: [1, 1, 1, 1, 1, 1]},
    bosque: {alto: [1, 1, 1, 1, 1, 0], bajo: [1, 1, 1, 1, 0, 0, 0]},   // el peñasco · piedras, ronda de hongos, cabeza de vaca
    templo: {alto: [0, 0, 0, 0, 0], bajo: [0, 0, 0, 0, 0, 0, 0]}
  };
  // {casilla: número de variante}, siempre igual para el mismo tablero (`ter`: con los que ya se rompieron), así todas las pantallas dibujan lo que dicen las reglas. Cada variante sale una vez antes de repetirse.
  let objVisto = ['', {}];
  function objetos(mapa, ter){
    const l = Object.keys(ter).map(Number).sort((a, b) => a - b), k = mapa + l.map(c => c + ter[c]).join(); if(objVisto[0] === k) return objVisto[1];
    let a = 7; for(const c of k) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0;
    const az = () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, bolsa = {}, r = {};
    l.forEach(c => { const q = ter[c], b = bolsa[q] = (bolsa[q] || []).length ? bolsa[q] : ARDE[mapa][q].map((_, n) => [az(), n]).sort((x, y) => x[0] - y[0]).map(x => x[1]); r[c] = b.pop(); });
    objVisto = [k, r]; return r;
  }
  const arde = (G, c) => { const q = T(G)[c]; return !!q && !!ARDE[G.mapa][q][objetos(G.mapa, {...T(G), ...Object.fromEntries((G.rot || []).map(x => [x.c, x.t]))})[c]]; };
  // Los obstáculos de una partida (dueño, 2026-12-26: al azar, y «que no estén solo en la zona neutral, que estén en todo el mapa»). Iguales de los dos lados, para que sea justo;
  // a cada casilla libre se puede llegar, y tiene al menos dos salidas. El templo lleva siempre el altar en el centro.
  // Desparejos (dueño, 2026-12-27: «todos distribuidos muy homogéneamente… un poquito más caótico»): se amontonan alrededor de unos focos, hasta cuatro pegados, dejan claros, y unos pocos caen sueltos en
  // cualquier lado. En los mapas grandes hay menos por casilla. `den` (`D.ajObs`): cuántos.
  const OBSTACULOS = {no: {n: 'Sin obstáculos', k: 0, txt: 'Campo abierto: nada tapa el paso ni el tiro.'}, pocos: {n: 'Pocos', k: .5, txt: 'La mitad de lo normal.'}, normal: {n: 'Normal', k: 1, txt: 'Algunos grupos de cosas y lugar para pasar.'}, muchos: {n: 'Muchos', k: 1.6, txt: 'Bien cargado: hay dónde cubrirse en todos lados.'}};
  const densidad = k => OBSTACULOS[k] ? k : 'normal';
  function alAzar(mapa, rnd, n, den){   // (con tres equipos, iguales en los tres tercios; con seis, en los seis sextos; si no, de los dos lados)
    const kd = OBSTACULOS[densidad(den)].k, tam = CEL.length / 91; if(!kd) return {};
    const giros = n === 3 ? [0, 2, 4] : n === 6 ? [0, 1, 2, 3, 4, 5] : [0, 3], orb = i => giros.map(k => girada(i, k)), por2 = 2 / giros.length, llenas = t => n > 2 ? [...Array(n).keys()].some(e => zona(e, n).filter(c => t[c]).length > 2) : zona(0).filter(c => t[c]).length > 5 * tam;
    const z = rnd || Math.random, medio = id(RAD, RAD), libre = (t, i) => !t[i], mas = Math.pow(tam, .72) * por2 * kd; let mejor = {}, falta = 1e9;
    const monton = (t, c) => { const s = new Set([c]); s.forEach(x => VEC[x].forEach(v => { if(t[v]) s.add(v); })); return s.size; };
    for(let vez = 0; vez < 40; vez++){
      const t = {}; if(mapa === 'templo' || z() < .4) t[medio] = 'bajo';
      const pares = [...Array(Math.max(1, Math.round((z() < .5 ? 5 : 4) * mas))).fill('alto'), ...Array(Math.max(1, Math.round((z() < .5 ? 4 : 3) * mas))).fill('bajo')].map(q => [z(), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      const uno = CEL.filter(i => i !== medio && orb(i).every(j => i <= j)), focos = Array.from({length: Math.max(2, Math.round(pares.length / 3.5))}, () => ({c: uno[Math.floor(z() * uno.length)], r: .6 + z() * 1.1}));
      const l = uno.map(i => [z() < .22 ? z() * 1.6 : Math.min(...focos.map(f => Math.min(...orb(i).map(j => dist(j, f.c))) / f.r)) + z() * 1.1, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      for(const i of l){
        if(!pares.length) break;
        const o = orb(i); if(t[i]) continue;
        o.forEach(j => { t[j] = pares[0]; });
        const mal = o.some(c => monton(t, c) > 4 || VEC[c].some(v => libre(t, v) && VEC[v].filter(w => libre(t, w)).length < 2)) || llenas(t);
        if(mal) o.forEach(j => { delete t[j]; }); else pares.shift();
      }
      const libres = CEL.filter(c => libre(t, c)), va = new Set([libres[0]]); va.forEach(c => VEC[c].forEach(v => { if(libre(t, v)) va.add(v); }));   // (al recorrer un Set, lo que se suma también se recorre)
      if(va.size !== libres.length || libres.some(c => VEC[c].filter(v => libre(t, v)).length < 2)) continue;
      if(!pares.length) return t; if(pares.length < falta){ falta = pares.length; mejor = t; }
    }
    return mejor;
  }
  // 🔥 El incendio (dueño, 2026-12-26): el tablero se prende fuego desde afuera hacia adentro. Con tres fichas por lado, en la ronda 7; una ronda más tarde por cada ficha
  // que pase de tres. Después, un anillo más cada dos rondas. `fuego`: en qué ronda empieza; `limite`: cuántos anillos están prendidos en la ronda `r`.
  // Con el reloj, cada turno que se pasa de tiempo lo adelanta una ronda; el turno no se pierde (dueño, 2026-12-26; `G.apuro`, `tiempo`).
  // Se puede apagar o cambiarle el ritmo (dueño, 2026-12-26: «para empezar jugando bien tranqui y después ir acelerándolo»): `G.fg` = 'no' | 'tranqui' | 'normal' | 'rapido'. `G.fgIni`: desde qué ronda, si lo cambiaron con la partida andando.
  const FUEGOS = {no: {n: 'Apagado', txt: 'El tablero no se incendia: se juega hasta que cae un equipo.'}, tranqui: {n: 'Tranqui', desde: 10}, normal: {n: 'Normal', desde: 7}, rapido: {n: 'Rápido', desde: 5}};
  const ritmo = x => FUEGOS[x] ? x : 'normal', extras = G => Math.max(0, ((G && G.P) || []).filter(p => !p.e && p.inv == null).length - 3) + cuantosEq(G) - 2;
  const fuego = G => ritmo(G.fg) === 'no' ? Infinity : Math.max(1, (G.fgIni || FUEGOS[ritmo(G.fg)].desde + extras(G)) - (G.apuro || 0));
  const limite = (G, r) => { const f = fuego(G); return r < f ? 0 : Math.min(RAD + 1, Math.floor((r - f) / 2) + 1); };

  // Cuántas rondas faltan para que el fuego avance (la primera vez, para que se prenda el borde). 0: no hay incendio, o ya no le queda qué quemar.
  const faltaFuego = G => { if(ritmo(G.fg) === 'no') return 0; for(let n = 1; n < 60; n++) if(limite(G, G.ronda + n) > limite(G, G.ronda)) return n; return 0; };

  // ---------- Una partida (G = D.aj) ----------
  // Los equipos (dueño, 2026-12-27: «que se pueda jugar más de dos equipos por mapa, hasta 6»): `G.n` (sin él, dos). Las fichas de cada uno esperan en `mano[CLAVE[e]]` (y en `D.aj[CLAVE[e]]` mientras se arma).
  // `TOPE`: cuántos héroes por equipo entran, según cuántos equipos son; con más de dos, desde 2. El turno da la vuelta siempre en el mismo orden. Gana el último en pie.
  const CLAVE = ['el', 'gm', 'e2', 'e3', 'e4', 'e5'], EQMAX = 6, TOPE = {2: 8, 3: 5, 4: 4, 5: 3, 6: 3}, EMPATE = 9;
  const cuantosEq = G => (G && G.n) || 2, losEq = n => [...Array(n).keys()], esEmpate = G => G.gana === EMPATE || G.gana === 2 && cuantosEq(G) === 2;
  const viva = p => p.v > 0, rol = p => TIPOS[p.rol], esInv = p => p.inv != null, quieta = p => !!rol(p).quieta;
  const ocupa = (G, i) => G.P.find(p => viva(p) && p.p === i);
  // Lo que dejan en el piso los consumibles, y la Bola de fuego (`brasa`; dueño, 2026-12-29): `G.sue` = [{c, t: 'botella' | 'brasa' | 'cepo', h}] (h: hasta qué ronda; el cepo lleva además `e`, de qué equipo es, `de`, quién lo puso, y `m` en la del medio).
  const sucio = (G, c, t) => (G.sue || []).some(x => x.c === c && x.t === t), prendida = (G, c) => sucio(G, c, 'botella') || sucio(G, c, 'brasa');
  const ve = (G, a, b) => [1, -1].some(m => !linea(a, b, m).some(x => T(G)[x] === 'alto' || G.P.some(q => q.p === x && viva(q) && quieta(q))));
  const ficha = (r, e, p, de) => ({rol: r, e, p, de: de || '', v: TIPOS[r].v, cd: TIPOS[r].sk.map(() => 0), jugo: false, raiz: 0, mal: 0, prov: -1, esc: 0, sig: 0, ven: 0});
  // Dónde conviene ponerla (la compu, o si se acaba el tiempo): los que pegan de cerca adelante, el resto atrás; cerca del medio.
  // `sep`: enfrente hay un Mago, así que no los pone pegados (dueño, 2026-12-29).
  function dondePoner(G, e, r, rnd, sep){
    const n = cuantosEq(G), k = G.cada > 4 ? 1 : 4, pg = i => sep && hayMago(G, e) ? G.P.reduce((s, p) => s + (p.e === e && viva(p) ? dist(p.p, i) === 1 ? k : dist(p.p, i) === 2 ? k * .35 : 0 : 0), 0) : 0;   // (con cinco o más, apenas: desparramarlos demás le hacía perder)
    if(n > 2){ const q = rincon(e, n), h = ROLES[r].r > 1 ? 0 : HONDO; return zona(e, n).filter(i => !ocupa(G, i) && !T(G)[i]).map(i => ({i, s: Math.abs(anillo(i) - h) * 3 + dist(i, q) * .5 + pg(i) + (rnd || Math.random)() * 2})).sort((a, b) => a.s - b.s)[0].i; }
    const fr = ROLES[r].r > 1 ? (e ? SALIDA - 2 : F - SALIDA + 1) : (e ? SALIDA - 1 : F - SALIDA);
    return zona(e).filter(i => !ocupa(G, i) && !T(G)[i]).map(i => ({i, s: Math.abs((i / ANCHO | 0) - fr) * 3 + Math.abs(xy(i).x) + pg(i) + (rnd || Math.random)() * 2.5})).sort((a, b) => a.s - b.s)[0].i;
  }
  // Con qué clase contesta la compu. Va variando (dueño, 2026-12-29: «que pruebe variantes distintas»; antes elegía siempre al Mago): al azar, con una ayudita para las que mejor van contra las que ya pusieron los rivales
  // (`CONTRA`; cuánto pesa el azar es `varia`, en `DIFICULTADES`), y siempre con al menos uno de cerca y uno de lejos.
  // `arma` (la Muy difícil): suma cuánto vale cada uno de por sí y con los que ya tiene (`FUERZA`, `JUNTO`).
  function eligeRol(G, e, varia, z, arma){
    const S = puestos(G, e), R = G.P.filter(p => p.e !== e && !esInv(p)), lejos = r => ROLES[r].r > 1, falta = [true, false].filter(x => !S.some(p => lejos(p.rol) === x)), justo = falta.length === 1 && G.cada - S.length === 1;
    const l = Object.keys(ROLES).filter(r => !S.some(p => p.rol === r) && (!justo || lejos(r) === falta[0]));
    return l.map(r => ({r, s: (arma ? bien(r, S.map(p => p.rol), R.map(p => p.rol), G.cada, Math.max(0, G.cada * (cuantosEq(G) - 1) - R.length)) : contra(r, R.map(p => p.rol)) / Math.max(1, R.length)) + (z() * 2 - 1) * varia})).sort((a, b) => b.s - a.s)[0].r;
  }
  const vacia = (mapa, cada, turno, n) => ({mapa, ancho: ANCHO, ...(n > 2 ? {n} : {}), P: [], cada, ronda: 0, turno, abre: turno, pum: 1, ult: {n: 0, ev: []}});
  const puestos = (G, e) => G.P.filter(p => p.e === e && !esInv(p));
  // El que le toca elige una clase y la pone, viendo lo que ya está en el tablero (dueño, 2026-12-27: «que uno puede responder qué token elegir de acuerdo a la elección del rival»). Con la última (`G.cada` por equipo) arranca la ronda 1.
  // `o`: {id: de quién es, it: su consumible, da: el que le queda al que ya lo llevaba, bi: el bicho del Summoner}.
  function ubicar(G, r, i, o){
    const e = G.turno, n = cuantosEq(G), S = puestos(G, e); o = o || {};
    if(!ROLES[r]) return {error: 'Ese héroe no existe.'};
    if(S.some(p => p.rol === r)) return {error: `Ya hay un ${ROLES[r].n} en el equipo.`};
    if(!zona(e, n).includes(i) || ocupa(G, i) || T(G)[i]) return {error: 'Ponelo en una casilla libre de tu zona.'};
    const y = o.it && S.find(p => p.it === o.it); if(y) y.it = ITEMS[o.da] && o.da !== o.it && !S.some(p => p.it === o.da) ? o.da : itemLibre(S);   // (se los cambian)
    G.P.push({...ficha(r, e, i, o.id || ''), ...(o.it ? {it: o.it} : {})});
    G.turno = (e + 1) % n;
    if(losEq(n).every(x => puestos(G, x).length >= G.cada)){ G.ronda = 1; G.turno = G.prim != null ? G.prim : quienEmpieza(G.abre, n); G.P.forEach(p => { p.cd = TIPOS[p.rol].sk.map(s => s.ini || 0); }); }   // (`ini`: el skill arranca en espera, esas rondas. Lo tuvo la Bola de fuego del 2026-12-28 al 29; hoy, ninguno)
    const ev = [{t: 'pone', p: G.P.length - 1}]; G.ult = {n: G.ult.n + 1, ev};
    return {ev};
  }
  // El que puso la primera ficha actúa segundo (a criterio, dueño, 2026-12-26): mostró antes lo suyo, y actuar segundo es una ventaja chica
  // (simulado: el que actúa primero gana unas 44 de cada 100).
  const quienEmpieza = (abre, n) => (abre + 1) % (n || 2);   // (con más equipos: el que puso primero actúa último)
  // Para probar: una partida con todo puesto.
  const nueva = (mapa, A, B, rnd) => nuevaDe(mapa, [A, B], rnd);
  function nuevaDe(mapa, listas, rnd){
    const n = listas.length, X = crudo(radioDe(listas[0].length, n)); if(X.RAD !== RAD) return X.nuevaDe(mapa, listas, rnd);
    const mano = listas.map(l => l.map(r => ({rol: r.rol || r, id: r.id || '', it: r.it, bi: r.bi})));
    const G = vacia(mapa, mano[0].length, Math.floor((rnd || Math.random)() * n), n); G.ter = alAzar(mapa, rnd, n);
    while(!G.ronda){ const m = mano[G.turno], x = m.splice(Math.floor((rnd || Math.random)() * m.length), 1)[0]; ubicar(G, x.rol, dondePoner(G, G.turno, x.rol, rnd), x); }
    return G;
  }
  // Adónde llega caminando: Map casilla → de dónde viene. El que vuela pasa por encima de todo, pero tiene que terminar en una casilla libre.
  // Entre los suyos se pasa caminando, pero cada uno termina en su casilla (dueño, 2026-12-27). Los rivales y la Wallnut (es un tapón) cortan el paso.
  // 🥷 El rival en sigilo no se ve (dueño, 2026-12-27): para el otro equipo (`e`), su casilla parece libre. El que va hacia ahí se lo choca (`choque`): frena antes, los dos quedan a la vista y, como con el cepo, lo que iba a hacer no sale.
  const oculto = (G, e, j) => { const q = G.P[j]; return !!q && !!q.sig && viva(q) && q.e !== e; };
  const ahi = (G, i, c) => G.P.findIndex((q, j) => j !== i && q.p === c && oculto(G, G.P[i].e, j));   // el escondido con el que se chocaría `i`, o −1
  const llena = (G, i, c) => { const q = ocupa(G, c); return !!q && !(q.sig && q.e !== G.P[i].e); };   // ocupada, hasta donde `i` sabe
  const corta = (G, i, c) => { const q = ocupa(G, c); return llena(G, i, c) && (q.e !== G.P[i].e || quieta(q)); };
  const cerca = (G, i, c) => VEC[c].filter(y => !T(G)[y] && !G.P.some((q, j) => j !== i && viva(q) && q.p === y) && !pisaCaido(G, y)).sort((x, y) => dist(G.P[i].p, x) - dist(G.P[i].p, y) || x - y)[0];
  function choque(G, i, b, ev){ ev.push({t: 'choca', p: i, b, c: G.P[b].p}); G.P[i].sig = G.P[b].sig = 0; }
  function rutas(G, i){
    const p = G.P[i], de = new Map([[p.p, -1]]);
    if(p.raiz || p.mov) return de;
    let b = [p.p];
    for(let k = 0; k < rol(p).m; k++){ const s = []; b.forEach(x => VEC[x].forEach(y => { if(!de.has(y) && (rol(p).vuela || !T(G)[y] && !corta(G, i, y))){ de.set(y, x); s.push(y); } })); b = s; }
    return de;
  }
  // ---------- 🎁 La cajita en paracaídas (dueño, 2026-12-27) ----------
  // Cae una en la ronda 3 y después cada dos. La ronda anterior ya se ve la sombra (`G.cae` = la casilla), para que los dos corran. Cae en la zona neutral, más o menos a la misma distancia de los dos equipos y lejos del
  // fuego. La abre el héroe que la pisa, también de paso (dueño, 2026-12-27: «que se puedan juntar simplemente pasando»): se lleva un consumible al azar (`p.it`; si ya tenía uno, el nuevo espera en `p.nue` hasta que elija). Las invocaciones no la abren ni se quedan encima, salvo el Avispón (dueño, 2026-12-29): vuela por encima, la junta y lo que trae es de su Summoner (`destino`); la trampa la sufre él.
  // En el piso es `{t: 'caja', c}` en `G.sue`. `G.cj` (`D.ajCajas`): cada cuánto, o 'no'. Una de cada cinco es una **caja trampa** (dueño, 2026-12-26): no trae nada y saca 1; no se sabe hasta abrirla.
  // La que deja un héroe con el consumible que no se lleva (dueño, 2026-12-27) lleva además `it` (lo que hay adentro) y `ve` (los equipos que lo saben): no es trampa, y el rival no sabe qué trae.
  const CAJA0 = 3, CAJA_MALA = .2, CAJA_D = 1;
  const CAJAS = {no: {n: 'Sin cajitas', txt: 'No cae ninguna.'}, pocas: {n: 'Pocas', cada: 3, txt: 'Una cada tres rondas, desde la ronda 3.'}, normal: {n: 'Normal', cada: 2, txt: 'Una cada dos rondas, desde la ronda 3.'}, muchas: {n: 'Muchas', cada: 1, txt: 'Una por ronda, desde la ronda 3.'}};
  const ritmoCajas = k => CAJAS[k] ? k : k === false ? 'no' : 'normal', tocaCaja = (n, k) => { const c = CAJAS[ritmoCajas(k)].cada; return !!c && n >= CAJA0 && (n - CAJA0) % c === 0; };
  const caja = (G, c) => (G.sue || []).find(x => x.t === 'caja' && x.c === c);
  const abreCaja = (G, i) => (!esInv(G.P[i]) || !!rol(G.P[i]).vuela) && viva(G.P[i]);
  // Para quién es lo que junta la ficha `i`: ella misma o, si es el Avispón, su Summoner. `dest`: esa ficha. La elección pendiente (`nue`) queda en el que la juntó.
  const destino = (G, i) => esInv(G.P[i]) && rol(G.P[i]).vuela ? G.P[i].inv : i, dest = (G, p) => esInv(p) && rol(p).vuela ? G.P[p.inv] : p;
  // Había que elegir, pero mientras tanto gastó el que tenía: se queda con el nuevo.
  const pasaNue = G => G.P.forEach(p => { const d = p.nue && viva(p) && dest(G, p); if(d && !d.it){ d.it = p.nue; p.nue = ''; delete p.nueC; } });
  const tapada = (G, c) => T(G)[c] || ocupa(G, c) || pisaCaido(G, c) || caja(G, c);
  function dondeCae(G, rnd){
    const n = cuantosEq(G), q = G.P.filter(p => viva(p) && !esInv(p)), z = new Set(losEq(n).flatMap(e => zona(e, n))), l = CEL.filter(c => !z.has(c) && !tapada(G, c) && anillo(c) >= limite(G, G.ronda + 3) && VEC[c].some(v => !T(G)[v]));
    if(!l.length) return -1;
    const lejos = c => { const d = enPie(G).map(e => Math.min(...q.filter(p => p.e === e).map(p => dist(p.p, c)))); return Math.max(...d) - Math.min(...d) + (Math.min(...d) < 2 ? 2 : 0); }, m = Math.min(...l.map(lejos)), k = l.filter(c => lejos(c) <= m + 1);
    return k[Math.floor((rnd || Math.random)() * k.length)];
  }
  // Al empezar la ronda: aterriza la anunciada (si ahí hay un héroe, es suya; si hay algo que tapa, cae al lado) y se anuncia la próxima.
  function cajitas(G, x, ev, rnd){
    if(G.sue) G.sue = G.sue.filter(q => { const va = q.t === 'caja' && anillo(q.c) < limite(G, G.ronda); if(va) (x.quema = x.quema || []).push(q.c); return !va; });
    if(ritmoCajas(G.cj) === 'no'){ delete G.cae; return; }
    if(G.cae >= 0){
      const h = G.P.findIndex((p, i) => p.p === G.cae && abreCaja(G, i)); let c = G.cae; if(h < 0 && tapada(G, c)) c = CEL.filter(y => !tapada(G, y) && anillo(y) >= limite(G, G.ronda)).sort((a, b) => dist(a, c) - dist(b, c) || a - b)[0];
      delete G.cae; if(c != null && anillo(c) >= limite(G, G.ronda)){ G.sue = (G.sue || []).concat({c, t: 'caja', h: 999}); ev.push({t: 'cae', c}); if(h >= 0) abre(G, h, ev, rnd); }
    } else delete G.cae;
    if(tocaCaja(G.ronda + 1, G.cj)){ const c = dondeCae(G, rnd); if(c >= 0){ G.cae = c; ev.push({t: 'sombra', c}); } }
  }
  // Abre la que está pisando. El evento no dice qué salió: lo ve solo su equipo, en la ficha.
  // `c`: dónde está, si la juntó de paso. Con una elección pendiente (`nue`), la siguiente la deja.
  function abre(G, i, ev, rnd, c){
    const p = G.P[i], q = dest(G, p); if(c == null) c = p.p; const x = caja(G, c); if(!x || !abreCaja(G, i) || p.nue) return false;
    if(x.it && x.it === q.it){ if(!x.ve.includes(p.e)) x.ve = x.ve.concat(p.e); ev.push({t: 'queda', p: i, e: p.e, igual: 1}); return true; }   // adentro hay uno igual al suyo: la deja
    G.sue = G.sue.filter(x => !(x.t === 'caja' && x.c === c));
    if(!x.it && !p.tit && (rnd || Math.random)() < (G.tr == null ? CAJA_MALA : G.tr)){ p.v -= CAJA_D; p.sig = 0; ev.push({t: 'caja', p: i, c, e: p.e, mala: 1, ob: [{i, d: CAJA_D, m: p.v <= 0}]}); barrer(G, ev); return true; }   // (`G.tr`: para probar)
    const l = Object.keys(ITEMS).filter(k => k !== q.it), it = x.it || l[Math.floor((rnd || Math.random)() * l.length)];
    const da = !q.it; if(da) q.it = it; else { p.nue = it; p.nueC = c; }
    ev.push({t: 'caja', p: i, c, e: p.e, ...(q !== p ? {d: p.inv, ...(da ? {da: 1} : {})} : {})}); return true;   // (`d`: para quién la juntó el Avispón; `da`: ya se la llevó)
  }
  // Tenía uno y encontró otro: con cuál se queda. No gasta nada del turno. Lo que no se lleva queda ahí mismo, en una cajita, para el que la pise después (dueño, 2026-12-27); también si termina el turno sin elegir.
  // (Queda donde estaba la cajita, aunque la haya juntado de paso: `nueC`.)
  const suelta = (G, p, it) => { const c = p.nueC >= 0 ? p.nueC : p.p; if(it && !caja(G, c)) G.sue = (G.sue || []).concat({c, t: 'caja', h: 999, it, ve: [p.e]}); p.nue = ''; delete p.nueC; };
  // Si se lleva el nuevo, el suyo cae en una casilla libre de alrededor, al azar (dueño, 2026-12-29); si no hay ninguna, a sus pies. Antes quedaba siempre donde estaba la cajita.
  function alLado(G, i, rnd){
    const p = G.P[i], libre = c => !T(G)[c] && !caja(G, c) && c !== G.cae && anillo(c) >= limite(G, G.ronda) && !pisaCaido(G, c) && !G.P.some(q => viva(q) && q.p === c), l = VEC[p.p].filter(libre);
    return l.length ? l[Math.floor((rnd || Math.random)() * l.length)] : !caja(G, p.p) ? p.p : p.nueC >= 0 ? p.nueC : p.p;
  }
  function quedarse(G, i, it, rnd){
    const p = G.P[i], q = dest(G, p), no = noToca(G, i); if(no) return {error: no}; if(!p.nue || it !== q.it && it !== p.nue) return {error: 'No hay nada que elegir.'};
    const c0 = p.nueC >= 0 ? p.nueC : p.p, c = it === q.it ? c0 : alLado(G, i, rnd), ev = [{t: 'queda', p: i, e: p.e, c, ...(it === q.it ? {} : {tira: 1})}]; p.nueC = c; suelta(G, p, it === q.it ? p.nue : q.it); q.it = it; if(c0 !== p.p) abre(G, i, ev); if(!viva(p)) return sigueElla(G, i, ev); if(p.hizo) return sigueOCierra(G, i, ev); G.ult = {n: G.ult.n + 1, ev}; return {ev, sigue: true};
  }
  // Hay un caído en esa casilla: se le pasa por encima, pero nadie se puede quedar ahí, ni los suyos (dueño, 2026-12-26). Por eso tampoco salta un cepo que haya quedado debajo.
  const pisaCaido = (G, c) => G.P.some((q, j) => q.p === c && cadaver(G, j));
  function pasos(G, i){ const de = rutas(G, i), p = G.P[i]; [...de.keys()].forEach(c => { if(c !== p.p && (pisaCaido(G, c) || llena(G, i, c))) de.delete(c); }); if(rol(G.P[i]).vuela) [...de.keys()].forEach(c => { if(c !== G.P[i].p && (T(G)[c] || llena(G, i, c))) de.delete(c); }); if(!abreCaja(G, i)) [...de.keys()].forEach(c => { if(c !== p.p && caja(G, c)) de.delete(c); }); return de; }
  // 🎁 Las cajitas que ese héroe juntaría de paso (no, la que ya sabe que trae lo mismo que lleva).
  const junta = (G, i, c) => { const p = G.P[i], x = abreCaja(G, i) && !p.nue && caja(G, c); return !!x && !(x.it && x.it === dest(G, p).it && x.ve.includes(p.e)) && !(rol(p).vuela && G.P.some((q, j) => j !== i && q.p === c && viva(q) && !oculto(G, p.e, j))); };   // (volando, no la saca de abajo de otro)
  // Los caminos que pasan por cajitas, para todas las casillas a las que llega (dueño, 2026-12-27: «si alguna variante incluye la cajita, que siempre elija la cajita»): {casilla: camino}. Puede dar un rodeo o ir y volver,
  // mientras le alcance el movimiento. Gana el que junta más (dos como mucho; una, si ya lleva algo, porque ahí tiene que elegir) y después el más corto.
  function porCajas(G, i){
    const p = G.P[i], out = new Map(); if(!G.sue || p.raiz || p.mov) return out;
    const cj = G.sue.filter(x => x.t === 'caja' && x.c !== p.p && dist(x.c, p.p) <= rol(p).m && junta(G, i, x.c)).map(x => x.c); if(!cj.length) return out;
    const tope = dest(G, p).it ? 1 : 2, vistos = new Set([p.p + '|']), mejor = new Map(); let b = [{c: p.p, q: [], de: null}];
    for(let k = 0; k < rol(p).m; k++){
      const s = [];
      b.forEach(n => VEC[n.c].forEach(y => {
        if(!rol(p).vuela && (T(G)[y] || corta(G, i, y))) return; const q = cj.includes(y) && !n.q.includes(y) && n.q.length < tope ? n.q.concat(y).sort((a, z) => a - z) : n.q, id = y + '|' + q.join(); if(vistos.has(id)) return;
        vistos.add(id); const x = {c: y, q, de: n}; s.push(x); if(q.length && y !== p.p && !(mejor.get(y) && mejor.get(y).q.length >= q.length)) mejor.set(y, x);
      })); b = s;
    }
    mejor.forEach((x, c) => { const l = []; for(let n = x; n; n = n.de) l.unshift(n.c); out.set(c, l); }); return out;
  }
  // Qué cajitas junta si hace ese camino.
  const cajasDe = (G, i, l) => { const r = []; l.slice(1).forEach(c => { if(!r.includes(c) && r.length < (dest(G, G.P[i]).it ? 1 : 2) && junta(G, i, c)) r.push(c); }); return r; };
  // Todas las que podría juntar en este movimiento.
  const cajasCerca = (G, i) => [...new Set([...porCajas(G, i).values()].flatMap(l => cajasDe(G, i, l)))];
  // El camino más corto sin juntar ninguna, o null si no hay otra forma de llegar (dueño, 2026-12-28: con 1 de vida, uno puede preferir no arriesgarse a una trampa). Se pide con `j.sin`.
  function sinCajas(G, i, at){
    const p = G.P[i], de = new Map([[p.p, -1]]); if(at === p.p || p.raiz || p.mov) return null; let b = [p.p];
    for(let k = 0; k < rol(p).m && !de.has(at); k++){ const s = []; b.forEach(x => VEC[x].forEach(y => { if(!de.has(y) && (rol(p).vuela || !T(G)[y] && !corta(G, i, y)) && !junta(G, i, y)){ de.set(y, x); s.push(y); } })); b = s; }
    if(!de.has(at)) return null; const l = []; for(let x = at; x !== -1; x = de.get(x)) l.unshift(x); return l;
  }
  function camino(G, i, at){ const por = at === G.P[i].p ? null : porCajas(G, i).get(at); if(por) return por; const de = rutas(G, i), out = []; for(let x = at; x != null && x !== -1; x = de.get(x)) out.unshift(x); return out; }
  const saltoDe = p => rol(p).sk.findIndex(s => s.mueve);
  function saltos(G, i){
    const p = G.P[i], k = saltoDe(p); if(k < 0 || p.mov || p.cd[k] || p.raiz && rol(p).sk[k].t === 'salto') return [];
    return CEL.filter(x => x !== p.p && dist(x, p.p) <= rol(p).sk[k].alc && !T(G)[x] && !llena(G, i, x) && !pisaCaido(G, x));
  }
  // 🔴 La zona de peligro de una ficha (dueño, 2026-12-31): todas las casillas donde le puede sacar vida a un rival en su próximo turno, caminando o con el Salto, el Teletransporte o la Embestida, y con el ataque o los
  // skills de daño que ya tenga listos. Si ya jugó, su próximo turno es en la ronda que viene: le falta una menos de espera. No cuenta el consumible (el otro equipo no sabe cuál lleva) ni lo que no saca vida.
  // `z.at`: las que alcanza con el ataque común, caminando (dueño, 2027-01-01: dos tonos); el resto de la zona es solo con una habilidad.
  function peligro(G, i){
    const p0 = G.P[i], R = rol(p0), z = new Set(); z.at = new Set(); if(!viva(p0) || quieta(p0) || p0.hizo) return z;
    const p = {...p0, cd: p0.jugo ? p0.cd.map(c => Math.max(0, c - 1)) : p0.cd}, H = {...G, P: G.P.map((q, j) => j === i ? p : q)}, V = H.P.filter((q, j) => j !== i && viva(q) && !oculto(H, p.e, j));
    const des = [...pasos(H, i).keys()], salta = saltos(H, i), hay = c => V.some(q => q.p === c), cen = new Set();
    const tira = (at, n, s) => CEL.forEach(c => { const d = dist(at, c); if(d && d <= n && !s.has(c) && (d === 1 || ve(H, at, c))) s.add(c); });
    // La Embestida: por cada línea, hasta el primero que se cruce. `da`: la casilla y cuántas lleva corridas.
    const corre = (at, n, da) => { for(let d = 0; d < 6; d++){ let x = at; for(let k = 1; k <= n; k++){ const y = paso1(x, d); if(y == null) break; if(da(y, k, x) === false || hay(y)) break; x = y; } } };
    if(R.a){ des.forEach(at => tira(at, R.r, z.at)); z.at.forEach(c => z.add(c)); salta.forEach(at => tira(at, R.r, z)); }
    R.sk.forEach((s, k) => {
      if(!s.d || p.cd[k] || p.emb && ['fuerte', 'embestida'].includes(s.t)) return;
      if(s.t === 'tiro'){ if(!p.mov && !p.gan) tira(p.p, s.alc, z); }
      else if(s.t === 'embestida'){ if(p.raiz) return; des.forEach(at => corre(at, s.alc, (y, n, x) => { if(n > 1 && !pisaCaido(H, x)) z.add(y); })); if(!p.mov) corre(p.p, s.alc - 1, y => { if(!hay(y) && !pisaCaido(H, y)) tira(y, R.r, z); }); }   // (si corre sin pegar y no se había movido, le queda el ataque)
      else if(s.t === 'bola') des.concat(salta).forEach(at => tira(at, s.alc, cen));
      else des.concat(salta).forEach(at => tira(at, s.alc, z));
    });
    cen.forEach(c => { z.add(c); VEC[c].forEach(y => z.add(y)); });
    [...z].forEach(c => { if(T(G)[c] || c === p.p || pisaCaido(G, c)) { z.delete(c); z.at.delete(c); } }); return z;
  }
  // 🛡️ El escudo dura por rondas, no por turnos (dueño, 2027-01-03: «que la duración de los estados sea por ronda»): a los aliados, hasta el final de la ronda siguiente (`esc` 2); al Tanque que lo puso, una más (`esc` 3). Baja de a 1 al cambiar la ronda.
  const bajaEsc = () => {};   // (antes se caía cuando su dueño volvía a jugar)
  const pega = (q, d) => Math.max(0, d + (q.mal ? 1 : 0) - (q.esc ? 1 : 0));
  // 🐈‍⬛ La Maldición del Debuffer (dueño, 2026-12-28; antes, Silencio): `mal` 2 al echarla, 1 cuando termina ese turno, y se va cuando termina el siguiente (`malDe`: quién la echó). No se suma con otra: vale la última.
  // Además, el maldito pega 1 menos, y echarla ya no saca 1 (dueño, 2026-12-29). Para que eso siempre le toque, no se va hasta que el maldito haya jugado un turno (`malJ`: todavía no jugó; `malV`: ya venció y espera eso).
  // Desde el 2027-01-03 dura por rondas, como el Escudo (dueño: «tienen un efecto pasivo… necesito que duren la ronda completa»): `mal` 2 al echarla, baja 1 al cambiar la ronda → hasta el final de la ronda siguiente.
  const gastaMal = () => {};   // (antes se iba por turnos: el del que la echó y el del maldito)
  // Lo que tiene invocado la ficha `i` de ese tipo (su índice, o −1).
  // Con cuál va la compu (y el que invoca sin decir cuál): el lobo si ahí ya muerde en manada, el sapo si tiene a tiro de lengua a uno que pega de lejos, y si no el avispón.
  const queBicho = (G, i, c) => { const p = G.P[i], riv = G.P.filter(q => viva(q) && q.e !== p.e && !quieta(q)), mios = G.P.filter((q, k) => viva(q) && q.e === p.e && !quieta(q) && k !== i);
    if(riv.some(q => dist(q.p, c) <= INVOCA.lobo.m + 1 && mios.some(z => dist(z.p, q.p) === 1))) return 'lobo';
    return riv.some(q => rol(q).r > 1 && dist(q.p, c) > 1 && dist(q.p, c) <= 3) ? 'sapo' : 'avispon'; };
  const invocada = (G, i, r) => G.P.findIndex(q => q.inv === i && q.rol === r && viva(q));
  // Todo lo que puede hacer la ficha `i` parada en `at`. {t, k (qué skill; -1 el ataque), b (el blanco), ob (a quiénes les toca), d (daño), fin (dónde queda), c (la casilla donde invoca)}
  // `util`: para la compu, las áreas solo donde agarran a un rival que se ve.
  const opciones = (G, i, at, util) => { const h = G.P[i].hizo; if(h && G.P[i].rol !== 'warrior') return []; const l = opciones0(G, i, at, util).filter(o => !h || o.corre);   // (con la acción gastada, el Warrior todavía puede correr con la Embestida, sin pegar; dueño, 2026-12-29)
    const mas = masPega(G.P[i]); return (mas ? l.map(o => o.d ? {...o, d: Math.max(0, o.d + mas)} : o) : l).map(o => o.t === 'embestida' && o.b >= 0 ? {...o, ...empujon(G, i, o, at)} : o); };
  // 🐂 El empujón de la Embestida (dueño, 2026-12-31): 2 casillas para atrás, en la misma línea. {emp: dónde termina, cho: contra qué da: 'algo' (un obstáculo) o la ficha}. Contra algo, pierde CHOCA; contra otro, los dos (de
  // cualquier equipo). El borde del tablero lo frena sin daño, y un cepo también (`muerde`). Al que cae con el golpe no lo empuja. `todo`: con lo que no se ve (los escondidos y los cepos ajenos), para resolverlo.
  const CHOCA = 1;
  function empujon(G, i, a, at, todo){
    const p = G.P[i], q = G.P[a.b], n = (rol(p).sk[a.k] || {}).empuja || 0; if(!n || quieta(q) || q.tit || !q.ojo && pega(q, a.d) >= q.v) return {};
    const d = [0, 1, 2, 3, 4, 5].find(k => { for(let x = at; x != null; x = paso1(x, k)) if(x === q.p) return true; return false; }); if(d == null) return {};
    let x = q.p, fin = q.p, cho; for(let k = 0; k < n; k++){
      x = paso1(x, d); if(x == null) break; if(T(G)[x]){ cho = 'algo'; break; }
      const j = G.P.findIndex((z, y) => y !== i && y !== a.b && viva(z) && z.p === x && (todo || !oculto(G, p.e, y))); if(j >= 0){ cho = j; break; }
      if(!pisaCaido(G, x)) fin = x; const c = cepo(G, a.b, x); if(c && (todo || c.e === p.e)) break; }
    return {...(fin !== q.p ? {emp: fin} : {}), ...(cho != null ? {cho} : {})};
  }
  const masPega = p => (p.cue ? 1 : 0) - (p.mal ? 1 : 0);   // (con el Cuerno de guerra, 1 más; maldito, 1 menos)
  const arrastra = (G, at, x, tira, hay, para) => { for(let n = 0; n < tira && dist(x, at) > 1; n++){ const y = VEC[x].filter(c => dist(c, at) < dist(x, at) && !T(G)[c] && !hay(c) && !pisaCaido(G, c)).sort((a, b) => a - b)[0]; if(y == null) break; x = y; if(para && para(x)) break; } return x; };   // (`para`: un cepo corta el arrastre ahí; dueño, 2026-12-27)
  function opciones0(G, i, at, util){
    const p = G.P[i], R = rol(p), out = [], N = G.P.map((_, j) => j).filter(j => viva(G.P[j]));
    const riv = N.filter(j => G.P[j].e !== p.e), ami = N.filter(j => G.P[j].e === p.e), pos = j => j === i ? at : G.P[j].p, V = N.filter(j => !oculto(G, p.e, j)), nadie = o => util && !o.some(j => V.includes(j) && !G.P[j].tit);   // V: los que ve
    const nada = j => !!G.P[j].tit;   // ✨ titilando (recién levantado con la poción): no se lo puede elegir, y las áreas no le hacen nada
    // Provocado (dueño, 2026-12-27): nada hostil contra otro que no sea el que lo provocó; lo demás (moverse, curar, escudar, invocar, sus consumibles…) sí. Un área puede agarrar a otros, si también lo agarra a él.
    const prov = p.prov >= 0 && viva(G.P[p.prov]) ? p.prov : -1, puede = j => prov < 0 || j === prov;
    const llega = (j, n) => dist(at, pos(j)) <= n && (n === 1 || ve(G, at, pos(j)));
    const enManada = j => R.manada && ami.some(q => q !== i && !quieta(G.P[q]) && dist(pos(q), pos(j)) === 1);   // (el lobo)
    const blanco = j => !G.P[j].sig && !nada(j) && puede(j), mas = p.sig ? CRITICO : 0;
    riv.forEach(j => { if(blanco(j) && llega(j, R.r)) out.push({t: 'ataque', k: -1, b: j, ob: R.salta ? [j, ...riv.filter(x => x !== j && !G.P[x].sig && !nada(x) && dist(pos(x), pos(j)) === 1).sort((x, y) => G.P[x].v - G.P[y].v || x - y).slice(0, 1)] : [j], ...(R.salta ? {salta: 1, cen: j} : {}), d: R.a + mas + (enManada(j) ? R.manada : 0), ...(enManada(j) ? {manada: true} : {})}); });
    if(R.a) ami.forEach(j => { if(quieta(G.P[j]) && llega(j, R.r)) out.push({t: 'ataque', k: -1, b: j, ob: [j], d: R.a + mas}); });   // (la Wallnut propia también se puede romper)
    R.sk.forEach((s, k) => {
      if(p.cd[k] || s.mueve || p.emb && ['fuerte', 'embestida'].includes(s.t)) return;   // (`emb`: en un mismo turno, la Embestida o Pegar fuerte, las dos no; dueño, 2026-12-29)
      const uno = (j, d) => out.push({t: s.t, k, b: j, ob: [j], ...(d ? {d} : {})});
      if(s.crea){ if(s.crea === 'wallnut' || !biDe(G, i)) CEL.forEach(c => { if(c !== at && dist(at, c) <= s.alc && !T(G)[c] && !V.some(j => pos(j) === c) && !pisaCaido(G, c) && !caja(G, c)) out.push({t: s.t, k, b: -1, ob: [], c}); }); }
      else if(s.t === 'lengua') riv.forEach(j => {   // trae al rival hacia él, hasta quedar al lado o hasta que algo lo frene
        if(!blanco(j) || quieta(G.P[j]) || dist(at, pos(j)) < 2 || !llega(j, s.alc)) return; const x = arrastra(G, at, pos(j), s.tira, c => V.some(q => pos(q) === c), c => { const z = cepo(G, j, c); return z && z.e === p.e; });   // (solo los cepos suyos: los de otro no los ve)
        if(x !== pos(j)) out.push({t: s.t, k, b: j, ob: [j], d: s.d, trae: x});
      });
      else if(s.t === 'embestida'){
        if(!p.raiz && (!p.hizo || !p.mov && at === p.p)) for(let d = 0; d < 6; d++){ let x = at, fondo = null; for(let n = 1; n <= s.alc; n++){ const y = paso1(x, d); if(y == null) break;   // (los obstáculos los rompe al pasar; dueño, 2026-12-27)
          const j = V.find(q => q !== i && G.P[q].p === y); if(j != null){ if(n > 1 && G.P[j].e !== p.e && blanco(j) && !pisaCaido(G, x)) out.push({t: s.t, k, b: j, ob: [j], d: s.d, fin: x}); break; } x = y;
          // Sin nadie a quien pegarle también corre, para acercarse o escapar (dueño, 2026-12-27): hasta la casilla que elija de esa línea. (La compu, solo hasta el final.)
          if(n < s.alc && !pisaCaido(G, x)){ const o = {t: s.t, k, b: -1, ob: [], c: x, fin: x, corre: 1}; if(!util) out.push(o); else fondo = o; } } if(fondo) out.push(fondo); }
      }
      else if(s.t === 'sigilo'){ if(!p.sig) out.push({t: s.t, k, b: -1, ob: [i]}); }
      else if(s.t === 'provocar'){ const o = riv.filter(j => dist(at, pos(j)) <= s.alc && !quieta(G.P[j]) && !nada(j)); if(!nadie(o) && (prov < 0 || !o.length || o.includes(prov))) out.push({t: s.t, k, b: -1, ob: o}); }
      else if(s.t === 'escudo') out.push({t: s.t, k, b: -1, ob: ami.filter(j => j === i || dist(at, pos(j)) === 1 && !quieta(G.P[j]))});
      else if(s.t === 'tiro'){ if(at === p.p && !p.mov && !p.gan) riv.forEach(j => { if(blanco(j) && llega(j, s.alc)) uno(j, s.d); }); }
      else if(s.t === 'bola') CEL.forEach(c => {   // a cualquier casilla que vea, pegue o no (dueño, 2026-12-27); provocado, tiene que agarrar al que lo provocó
        const n = dist(at, c); if(!n || n > s.alc || util && !riv.some(j => !G.P[j].sig && !nada(j) && dist(pos(j), c) <= 1) || n > 1 && !ve(G, at, c)) return;
        const o = N.filter(q => dist(pos(q), c) <= 1); if(prov < 0 || o.includes(prov)) out.push({t: s.t, k, b: -1, ob: o, d: s.d, c, cen: o.find(q => pos(q) === c) ?? -1, zona: [c, ...VEC[c]]}); });   // (`cen`: al que le da de lleno; a los demás, 1 menos; dueño, 2026-12-29)
      else if(s.t === 'curar') ami.forEach(j => { if((G.P[j].v < rol(G.P[j]).v || enfermo(G, j)) && (j === i || llega(j, s.alc))) uno(j); });
      else if(s.t === 'envion') ami.forEach(j => { if(j !== i && G.P[j].jugo && G.P[j].rol !== 'support' && !esInv(G.P[j]) && dist(at, pos(j)) <= s.alc) uno(j); });
      // 🌿 Las Raíces (dueño, 2026-12-31, programa de balance): le devuelven 1 de vida al que las lanza (`de`) y, de paso, le sacan 1 a cada rival que esté justo en la línea (`paso`): solo las casillas
      // por las que la línea pasa de lleno; donde pasa entre dos (las dos lecturas de `linea` no coinciden), a ninguna. A los de paso no los frena ni les drena.
      else if(s.t === 'raices') riv.forEach(j => { if(!blanco(j) || !llega(j, s.alc)) return; const L = linea(at, pos(j), 1), L2 = linea(at, pos(j), -1), paso = riv.filter(q => q !== j && V.includes(q) && !quieta(G.P[q]) && L.includes(pos(q)) && L2.includes(pos(q))); out.push({t: s.t, k, b: j, ob: [j], d: s.d + mas, de: i, ...(paso.length ? {paso} : {})}); });
      else riv.forEach(j => { if(blanco(j) && llega(j, s.alc)) uno(j, s.d ? s.d + mas : 0); });   // daga, maldición, Pegar fuerte
    });
    return out;
  }
  // Qué le haría a cada uno (para mostrarlo antes de confirmar): [{i, d, m}] (d negativo = cura · m = cae).
  const efecto = (G, a) => a.t === 'raices' && a.de != null ? conRaices(G, a, efecto0(G, a)) : a.cho == null ? efecto0(G, a) : chocan(G, a, efecto0(G, a));
  function conRaices(G, a, ef){
    (a.paso || []).forEach(j => { const q = G.P[j], d = q.ojo || q.tit ? 0 : Math.min(q.v, pega(q, 1)); ef.push({i: j, d, m: d >= q.v, paso: 1, ...(q.tit ? {tit: 1} : q.ojo ? {ojo: 1} : {})}); });
    const p = G.P[a.de]; if(ef[0].d > 0 && p.v < rol(p).v) ef.push({i: a.de, d: -1, m: false, drena: 1});
    return ef;
  }
  // Lo que suma el choque del empujón (`g`: cuánto de `d`). El Amuleto se come el golpe entero, con el choque.
  const chocan = (G, a, l) => l.map(x => x.ojo ? x : {...x, d: Math.min(G.P[x.i].v, x.d + CHOCA), g: CHOCA, m: x.d + CHOCA >= G.P[x.i].v}).concat(a.cho === 'algo' ? [] : [a.cho].map(i => { const q = G.P[i], d = q.ojo || q.tit ? 0 : CHOCA; return {i, d, m: d >= q.v, g: d, ...(q.tit ? {tit: 1} : q.ojo ? {ojo: 1} : {})}; }));
  const efecto0 = (G, a) => a.ob.map(j => { const q = G.P[j], d = a.d ? q.ojo || q.tit ? 0 : Math.min(q.v, pega(q, a.d - ((a.t === 'bola' || a.it === 'bomba' || a.salta) && j !== a.cen ? 1 : 0))) : a.t === 'curar' || a.cura ? -Math.min(a.cura || CURA, rol(q).v - q.v) : 0; return {i: j, d, m: d >= q.v, ...(a.saca ? {saca: a.saca} : {}), ...(!a.saca && (a.t === 'curar' || a.it === 'antidoto') && enfermo(G, j) ? {sana: males(G, j)} : {}), ...(a.d && q.tit ? {tit: 1} : a.d && q.ojo ? {ojo: 1} : {})}; });   // (con el Amuleto, ese golpe no hace nada)
  // El que cae queda tirado en su casilla (se le puede pasar por encima; quedarse ahí, no: `pisaCaido`). Hay CADAVER rondas, contando desde la siguiente, para levantarlo; si antes llega el fuego, se quema. Devuelve cuántas le quedan (0: ya no está).
  const CADAVER = 3;
  const cadaver = (G, i) => { const p = G.P[i]; return !p || viva(p) || esInv(p) || anillo(p.p) < limite(G, G.ronda) ? 0 : Math.max(0, Math.min(CADAVER, CADAVER + 1 + (p.cae || G.ronda) - G.ronda)); };
  const quedaCaido = (G, e) => G.P.some((q, i) => q.e === e && cadaver(G, i));
  const golpear = (G, ef) => ef.forEach(x => { G.P[x.i].v -= x.d; if(x.d > 0) G.P[x.i].sig = 0; if(x.ojo) G.P[x.i].ojo = 0; });
  // Si cae el Summoner, se va con él todo lo que invocó.
  // ☠️ Morir limpia todo (dueño, 2026-12-29: «morir debe limpiar todo estado»), lo malo y lo bueno, también si lo levanta el Ankh. Los que había provocado quedan libres.
  const limpia = (G, i) => { const p = G.P[i]; Object.assign(p, {ven: 0, raiz: 0, mal: 0, esc: 0, sig: 0, prov: -1}); delete p.venB; delete p.ben; ['cue', 'ojo'].forEach(k => { if(p[k]) p[k] = 0; }); ['malJ', 'malV', 'tit'].forEach(k => delete p[k]); G.P.forEach(q => { if(q.prov === i) q.prov = -1; }); };
  // 🐝💥 El avispón explota al caer (dueño, 2026-12-31): 1 de daño a todos los que tenga al lado, de cualquier equipo (el escudo, el amuleto y el titilar valen como con cualquier golpe). Muera de lo que muera,
  // menos cuando se va porque cayó su Summoner. `q.pum`: ya explotó (o no le toca). `G.pum`: la partida se armó con esta regla (las que ya estaban empezadas, no).
  const EXPLOTA = 1;
  function explota(G, ev){
    for(let n = 0; n < 12; n++){
      const i = G.P.findIndex(q => q.rol === 'avispon' && !viva(q) && !q.pum); if(i < 0) return; const q = G.P[i]; q.pum = 1; if(!G.pum || !G.P[q.inv] || !viva(G.P[q.inv])) continue;
      const ob = []; G.P.forEach((y, k) => { if(k === i || !viva(y) || dist(y.p, q.p) !== 1) return; const libra = y.tit ? 'tit' : y.ojo ? 'ojo' : '', d = libra ? 0 : Math.min(y.v, pega(y, EXPLOTA)); if(y.ojo) y.ojo = 0; y.v -= d; if(d > 0) y.sig = 0; ob.push({i: k, d, m: !viva(y), ...(libra ? {[libra]: 1} : {})}); });
      ev.push({t: 'pum', p: i, c: q.p, ob});
    }
  }
  const barrer = (G, ev) => { explota(G, ev); G.P.forEach((p, i) => { if(!viva(p) && p.it === 'ankh'){ limpia(G, i); p.v = ANKH; p.it = ''; p.uso = 'ankh'; p.tit = 1; ev.push({t: 'ankh', p: i, d: ANKH}); } }); barrer0(G, ev); pasaNue(G); };   // (primero, el que tenía el Ankh)
  const barrer0 = (G, ev) => G.P.forEach((q, i) => { if(!viva(q) && !esInv(q) && !q.cae){ q.cae = G.ronda; limpia(G, i); } if(esInv(q) && viva(q) && !viva(G.P[q.inv])){ q.v = 0; q.pum = 1; ev.push({t: 'seva', p: i}); } });
  // Tres casillas atravesadas a la tirada: la elegida y las dos de los costados (la botella).
  function pared(G, at, c){
    const a = xy(at), b = xy(c), dx = b.x - a.x, dz = b.z - a.z, l = [0, 1, 2].map(d => { const u = paso1(c, d), w = paso1(c, d + 3), q = xy(u != null ? u : w), s = Math.abs((q.x - b.x) * dx + (q.z - b.z) * dz); return {s, l: [u, w]}; }).sort((x, y) => x.s - y.s)[0].l;
    return [c, ...l].filter(x => x != null && (!T(G)[x] || arde(G, x)));
  }
  // Tres casillas en triángulo: la elegida y dos pegadas a ella y entre sí, las que quedan más lejos de `de`; si así no `vale` (hay un rival), gira hasta que entre (el cepo; dueño, 2026-12-26).
  const triangulo = (G, de, c, vale) => [0, 1, 2, 3, 4, 5].map(d => [c, paso1(c, d), paso1(c, (d + 1) % 6)]).filter(l => l.every(x => x != null && !T(G)[x]) && (!vale || vale(l))).map(l => ({l, s: l.reduce((n, x) => n + dist(de, x), 0)})).sort((a, b) => b.s - a.s).map(x => x.l)[0];
  // El cepo se puede girar (dueño, 2026-12-27): las formas en que entra en esa casilla, [{g: 0 a 5, zona}], en orden; la primera es la que sale sola.
  const cepoVale = (G, i, at) => { const riv = G.P.map((_, j) => j).filter(j => viva(G.P[j]) && G.P[j].e !== G.P[i].e); return l => !l.some(x => pisaCaido(G, x) || riv.some(j => G.P[j].p === x && !G.P[j].sig)); };
  // La botella también (dueño, 2026-12-27): la casilla elegida es el centro del muro, y tiene tres direcciones (g: 0 a 2).
  function muros(G, i, at, c){
    const p = G.P[i], prov = p.prov >= 0 && viva(G.P[p.prov]) ? G.P[p.prov].p : -1, riv = G.P.filter((q, j) => viva(q) && q.e !== p.e && !oculto(G, p.e, j)).map(q => q.p), z = pared(G, at, c).slice().sort().join(), l = [];
    [0, 1, 2].forEach(g => { const zona = [c, paso1(c, g), paso1(c, g + 3)].filter(x => x != null && (!T(G)[x] || arde(G, x))), k = zona.slice().sort().join(); if(!l.some(x => x.k === k) && (prov < 0 || zona.includes(prov) || !zona.some(x => riv.includes(x)))) l.push({g, zona, k}); });
    const n = Math.max(0, l.findIndex(x => x.k === z)); return l.slice(n).concat(l.slice(0, n)).map(({g, zona}) => ({g, zona}));
  }
  const giros = (G, i, at, c) => { if(G.P[i].it === 'botella') return muros(G, i, at, c); const v = cepoVale(G, i, at), l = [0, 1, 2, 3, 4, 5].map(g => ({g, zona: [c, paso1(c, g), paso1(c, (g + 1) % 6)]})).filter(x => x.zona.every(y => y != null && !T(G)[y]) && v(x.zona)), z = triangulo(G, at, c, v), n = l.findIndex(x => z && x.zona.join() === z.join()); return n < 0 ? [] : l.slice(n).concat(l.slice(0, n)); };
  // Cómo puede usar su consumible la ficha `i` parada en `at`: como `opciones`, con t 'item', `it`, y `zona` (las casillas que toca) o `fin` (dónde queda con el Gancho; `c` es de qué se cuelga).
  // 💧 El Agua bendita (dueño, 2026-12-28; antes, Antídoto; adentro sigue siendo `antidoto`): a los suyos les saca lo malo y a los rivales les rompe lo bueno. Qué le rompería a cada uno (el sigilo no: no se lo ve; titilando no se le puede hacer nada).
  const bueno = (G, j) => { const q = G.P[j]; return q.sig || q.tit ? [] : ['esc', 'ojo', 'cue'].filter(k => q[k]); };
  // Lo malo que tiene encima; lo sacan el Agua bendita y el Curar del Support (dueño, 2026-12-29).
  const males = (G, j) => { const q = G.P[j]; return ['ven', 'raiz', 'mal'].filter(k => q[k]).concat(q.prov >= 0 && viva(G.P[q.prov]) ? ['prov'] : []); }, sana = q => { Object.assign(q, {ven: 0, raiz: 0, mal: 0, prov: -1}); delete q.venB; delete q.malJ; delete q.malV; };
  const enfermo = (G, j) => { const q = G.P[j]; return !!(q.ven || q.raiz || q.mal || q.prov >= 0 && viva(G.P[q.prov])); };
  // Uno por ronda cada héroe (dueño, 2026-12-30: usó el suyo, juntó una cajita y usó el otro en el mismo turno). El Ankh se usa solo: no cuenta. `usoR`: en qué ronda usó el último.
  const yaUso = (G, p) => !!p.usoR && p.usoR === G.ronda;
  function usos(G, i, at){
    const p = G.P[i], it = p.it, I = ITEMS[it]; if(!I || I.solo || yaUso(G, p)) return [];
    const N = G.P.map((_, j) => j).filter(j => viva(G.P[j])), pos = j => j === i ? at : G.P[j].p, ami = N.filter(j => G.P[j].e === p.e && !quieta(G.P[j])), riv = N.filter(j => G.P[j].e !== p.e), out = [];
    const uno = o => out.push({t: 'item', it, k: -1, b: -1, ob: [], ...o}), a = n => CEL.filter(c => dist(at, c) <= n && c !== at), falta = j => G.P[j].v < rol(G.P[j]).v;
    if(it === 'potas' && falta(i)) uno({ob: [i], cura: I.cura});
    if(it === 'cuerno') uno({ob: ami.filter(j => dist(at, pos(j)) <= I.alc)});
    if(it === 'antidoto') ami.forEach(j => { const q = G.P[j]; if(dist(at, pos(j)) <= I.alc && !(q.ben > 1 && !falta(j) && !enfermo(G, j))) uno({b: j, ob: [j], cura: I.cura}); });   // (también al sano: lo deja bendito; dueño, 2027-01-03)
    if(it === 'antidoto') riv.forEach(j => { const l = dist(at, pos(j)) <= I.alc && !(p.prov >= 0 && viva(G.P[p.prov]) && p.prov !== j) ? bueno(G, j) : []; if(l.length) uno({b: j, ob: [j], saca: l}); });
    if(it === 'bomba') a(I.alc).forEach(c => { const o = N.filter(j => dist(c, pos(j)) <= 1); if(!(p.prov >= 0 && viva(G.P[p.prov]) && !o.includes(p.prov))) uno({c, ob: o, cen: N.find(j => pos(j) === c), d: I.d, zona: [c, ...VEC[c]]}); });
    if(it === 'revive') G.P.forEach((q, j) => { if(q.e === p.e && cadaver(G, j) && dist(at, q.p) <= I.alc && !N.some(x => pos(x) === q.p)) uno({b: j, c: q.p}); });
    if(it === 'ojo') ami.forEach(j => { if(dist(at, pos(j)) <= I.alc && !G.P[j].ojo) uno({b: j, ob: [j]}); });
    if(it === 'cepo') CEL.forEach(c => { if(dist(at, c) > I.alc || T(G)[c]) return; const zona = triangulo(G, at, c, cepoVale(G, i, at)); if(zona) uno({c, zona}); });   // (desde donde se lo llevó; si caminó, el rival ve la caminata pero no el cepo)
    if(it === 'botella') a(I.alc).forEach(c => { if(T(G)[c] && !arde(G, c)) return; const m = muros(G, i, at, c)[0]; if(m) uno({c, zona: m.zona, d: I.d, ob: N.filter(j => m.zona.includes(pos(j)))}); });   // (al caer, 1 a los que estén ahí; dueño, 2026-12-31: medía 43 de cada 100 y pasó a 49)
    // 🪝 El Gancho (dueño, 2026-12-31, auditoría de consumibles: medía 40 de cada 100): de un obstáculo se cuelga y viaja (`fin`); de un héroe que vea, aliado o rival, puede viajar hasta él o traerlo a su lado
    // (`trae`: la casilla libre pegada a él que al otro le quede más cerca; `tb`: quién). A la Wallnut y al que titila no los trae. Con raíces, o después del Tiro cargado, no viaja, pero sí trae. Provocado, solo trae al que lo provocó.
    if(it === 'gancho'){ const libre = y => !T(G)[y] && !N.some(k => pos(k) === y && !oculto(G, p.e, k)) && !pisaCaido(G, y), viaja = !p.raiz && p.hizo !== 3, pv = p.prov >= 0 && viva(G.P[p.prov]) ? p.prov : -1;
      a(I.alc).forEach(c => { if(dist(at, c) < 2) return; const k = N.find(x => x !== i && pos(x) === c && !oculto(G, p.e, x)); if(!T(G)[c] && k == null) return; const q = k == null ? null : G.P[k];
        const fin = viaja ? VEC[c].filter(libre).sort((x, y) => dist(at, x) - dist(at, y) || x - y)[0] : null, trae = q && !quieta(q) && !q.tit && (q.e === p.e || pv < 0 || pv === k) ? VEC[at].filter(libre).sort((x, y) => dist(c, x) - dist(c, y) || x - y)[0] : null;
        if(fin != null || trae != null) uno({c, ...(fin != null ? {fin} : {}), ...(trae != null ? {trae, tb: k} : {})}); }); }
    return out;
  }
  // ¿Le toca a esa ficha? '' o por qué no.
  function noToca(G, i){
    const p = G.P[i];
    if(!p || !viva(p) || p.e !== G.turno) return 'No le toca a ese héroe.';
    if(G.sigue >= 0 && i !== G.sigue) return `Primero termina el turno del ${rol(G.P[G.sigue]).n}.`;
    if(quieta(p)) return 'La Wallnut no juega.';
    if(esInv(p) && nuevo(G, p)) return `El ${rol(p).n.toLowerCase()} recién llegó: juega desde la ronda que viene.`;
    if(G.debe ? i !== G.debe - 1 : G.hecho ? p.inv !== G.hecho - 1 : false) return G.debe ? `Ahora juega su ${rol(G.P[G.debe - 1]).n}.` : `El ${rol(G.P[G.hecho - 1]).n} ya jugó: falta su bicho.`;
    if(esInv(p) && !bichos(G, p.e).includes(i)) return `El ${rol(p).n.toLowerCase()} juega en el turno de su Summoner.`;
    if(p.jugo) return 'Ese héroe ya jugó: primero van los otros.';
    return '';
  }
  // 🪤 El cepo del otro equipo que hay en esa casilla. El que vuela no lo pisa.
  const cepo = (G, i, c) => pisaCaido(G, c) || rol(G.P[i]).vuela ? null : (G.sue || []).find(x => x.t === 'cepo' && x.c === c && x.e !== G.P[i].e);
  const frena = (G, i, c) => !G.P.some((q, j) => j !== i && viva(q) && q.p === c) && cepo(G, i, c);   // (en la casilla de otro no se puede frenar)
  function muerde(G, i, ev, traido){
    const p = G.P[i], x = viva(p) && !quieta(p) && cepo(G, i, p.p); if(!x) return false;
    const l = G.sue.filter(y => y.t === 'cepo' && y.de === x.de); G.sue = G.sue.filter(y => !l.includes(y));
    const arr = !!traido || p.e !== G.turno;   // lo trajeron con la Lengua o lo empujó la Embestida: no pierde su turno, pero en el próximo no se puede mover, como con las Raíces (dueño, 2026-12-31; antes le sacaba 1). El que lo pisa caminando pierde el turno. Nunca saca vida (dueño, 2026-12-27)
    p.sig = 0; if(arr && !p.ben) p.raiz = 1; ev.push({t: 'cepo', p: i, e: x.e, ...(arr ? {arr: 1} : {}), zona: l.map(y => y.c), ob: [{i, d: 0, m: false}]}); barrer(G, ev); return true;
  }
  // Recorre esas casillas (o salta a la última). Las cajitas las junta al pasar, y sigue. Si pisa un cepo, frena ahí. Devuelve si algo lo frenó (también si una caja trampa lo voltea).
  // `carga`: la Embestida, que se muestra de un tirón y abre las cajitas al final.
  function anda(G, i, l, salta, ev, carga){
    const p = G.P[i], k = salta ? -1 : l.findIndex((c, n) => n && frena(G, i, c)), z = l.length - 1, n = l.findIndex((c, m) => m && (m === z || !rol(p).vuela) && ahi(G, i, c) >= 0); let b = -1;
    if(n > 0 && (k < 0 || n < k)){   // hay uno escondido: hasta la última casilla libre de antes; saltando, a la de al lado
      b = ahi(G, i, l[n]); if(salta){ const y = cerca(G, i, l[n]); l = y == null || y === p.p ? [p.p] : [p.p, y]; } else { let f = n - 1; while(f > 0 && (T(G)[l[f]] || pisaCaido(G, l[f]) || G.P.some((q, j) => j !== i && viva(q) && q.p === l[f]))) f--; l = l.slice(0, f + 1); }
    } else if(k > 0) l = l.slice(0, k + 1);
    const fin = l[l.length - 1], n0 = ev.length, cayo = () => !viva(p) || ev.slice(n0).some(x => x.t === 'ankh' && x.p === i); let a = 0;
    if(!salta && !carga) for(let m = 1; m < l.length - 1; m++) if(junta(G, i, l[m])){ ev.push({t: 'mov', p: i, c: l.slice(a, m + 1), va: fin}); p.p = l[m]; a = m; abre(G, i, ev); if(cayo()) return true; }   // (`va`: hasta dónde sigue)
    if(l.length > 1) ev.push(salta ? {t: 'salto', p: i, c: [fin]} : {t: 'mov', p: i, c: l.slice(a)}); p.p = fin;
    if(salta){ const q = saltoDe(p); p.cd[q] = rol(p).sk[q].esp + 1; }
    if(b >= 0) choque(G, i, b, ev);
    if(l.length < 2) return b >= 0; const m = muerde(G, i, ev); if(carga) recoge(G, i, l, ev); else abre(G, i, ev); return m || b >= 0 || cayo();
  }
  // Las cajitas que la Embestida se lleva puestas.
  const recoge = (G, i, l, ev) => l.slice(1).forEach(c => { if(viva(G.P[i]) && gana(G) < 0 && junta(G, i, c)) abre(G, i, ev, null, c); });
  // ¿La ficha `i` escondió un cepo que todavía nadie pisó? Al rival se le sigue mostrando como que lleva el consumible.
  const escondido = (G, i) => (G.sue || []).some(x => x.t === 'cepo' && x.de === i);
  // Pisó un cepo: pierde el turno, haya hecho lo que haya hecho (dueño, 2026-12-27). El bicho, si no fue él, puede jugar igual.
  const cayoEnCepo = (ev, i) => ev.some(x => x.t === 'cepo' && x.p === i);
  // El turno no terminó: le sigue tocando a la misma (salvo que haya caído, o pisado un cepo).
  function sigueElla(G, i, ev){
    if(viva(G.P[i]) && cayoEnCepo(ev, i)) return cierra(G, i, ev);
    if(viva(G.P[i]) && gana(G) < 0){ G.usos = (G.usos || 0) + 1; G.sigue = i; G.ult = {n: G.ult.n + 1, ev}; return {ev, sigue: true}; }
    G.P[i].jugo = true; if(G.P[i].nue) suelta(G, G.P[i], G.P[i].nue); return termino(G, i, ev);
  }
  // Terminó de jugar esa ficha. Si era el bicho y falta su Summoner, o era el Summoner y su bicho todavía puede jugar, el turno sigue abierto (y es el mismo: `usos`). Si el Summoner pisó un cepo, el turno se pierde para los dos.
  function termino(G, i, ev){
    G.sigue = -1; const p = G.P[i], inv = esInv(p), d = inv ? p.inv : i; delete G.debe;
    if(gana(G) < 0 && (inv ? !G.hecho && viva(G.P[d]) && !G.P[d].jugo : !cayoEnCepo(ev, i) && suBicho(G, i) >= 0)){ G[inv ? 'debe' : 'hecho'] = d + 1; G.usos = (G.usos || 0) + 1; G.ult = {n: G.ult.n + 1, ev}; return {ev, sigue: true}; }
    seguir(G, ev); return {ev};
  }
  // Usa su consumible: no termina el turno (`G.sigue`: tiene que seguir la misma). Si antes caminó, eso ya queda (`mov`).
  // Por dónde va: saltando, derecho; si pidió esquivar la cajita (`sin`), por el otro lado.
  const ruta = (G, j, at, salta) => salta ? [G.P[j.i].p, at] : j.sin && at !== G.P[j.i].p ? sinCajas(G, j.i, at) : camino(G, j.i, at);
  function usar(G, j){
    const p = G.P[j.i], at = j.at == null ? p.p : j.at, ev = [], salta = j.via === 'salto' && at !== p.p;
    if(at !== p.p && !(salta ? saltos(G, j.i).includes(at) : pasos(G, j.i).has(at))) return {error: 'No llega hasta ahí.'};
    const va = ruta(G, j, at, salta); if(!va) return {error: 'No hay otro camino.'};
    if(yaUso(G, p)) return {error: 'Ya usó un consumible en esta ronda: el otro, desde la próxima.'};
    const a = usos(G, j.i, at).find(o => (o.b < 0 || o.b === j.b) && (o.c == null || o.c === j.c)); if(!a) return {error: 'Eso no se puede usar así.'};
    if(a.it === 'gancho'){ a.modo = j.trae || a.fin == null ? 'trae' : 'va'; if(a.modo === 'trae' && a.trae == null) return {error: 'No lo puede traer: no hay lugar a su lado.'}; }
    if((a.it === 'cepo' || a.it === 'botella') && j.g != null){ const x = giros(G, j.i, at, a.c).find(y => y.g === j.g); if(!x) return {error: 'Así no entra: giralo.'}; a.zona = x.zona; }
    if(at !== p.p){ const pisa = anda(G, j.i, va, salta, ev); p.mov = 1; if(pisa) return sigueElla(G, j.i, ev); }
    if(a.it === 'botella') a.ob = G.P.map((_, k) => k).filter(k => viva(G.P[k]) && a.zona.includes(G.P[k].p));   // (por si la giró)
    const ef = efecto(G, a), it = a.it; p.it = ''; p.uso = it; p.usoR = G.ronda; if(p.nue){ p.it = p.nue; p.nue = ''; delete p.nueC; }   // (juntó una de paso: usa la suya y se queda con la otra)
    pasaNue(G);
   
    golpear(G, ef);
    if(it === 'ojo') G.P[a.b].ojo = 1;
    if(it === 'revive'){ const q = G.P[a.b]; Object.assign(q, {...ficha(q.rol, q.e, q.p, q.de), v: ANKH, jugo: true, cd: q.cd.map(() => 0), it: '', uso: q.uso || '', cae: 0, ojo: 0, cue: 0, env: 0, mov: 0, gan: 0, hizo: 0, emb: 0, tit: 1}); G.P.forEach(x => { if(x.prov === a.b) x.prov = -1; }); }   // (titila hasta que se mueva o actúe; dueño, 2026-12-27. El que él había provocado queda libre)
    if(it === 'cuerno') a.ob.forEach(x => { G.P[x].cue = 2; });   // (2: hasta el final de la ronda siguiente; dueño, 2027-01-03: «me parece un poco fuerte»)
    if(it === 'antidoto'){ if(a.saca) Object.assign(G.P[a.b], Object.fromEntries(a.saca.map(k => [k, 0]))); else { sana(G.P[a.b]); G.P[a.b].ben = 2; } }   // 💧 bendito (`ben` 2, baja con la ronda): hasta el final de la ronda siguiente no le entran veneno, raíces, maldición ni provocación
    // Si en el camino del gancho (o donde iba a caer) hay un rival en sigilo, lo engancha a él: lo descubre y lo trae (dueño, 2026-12-31: «que lo capture y lo revele»). Si no, viaja o trae, según eligió.
    let ch = -1; if(it === 'gancho'){ const cap = [...linea(p.p, a.c, 1), ...(a.modo === 'va' ? [a.fin] : [])].map(c => ahi(G, j.i, c)).find(h => h >= 0);
      if(cap != null || a.modo === 'trae'){ const b = cap != null ? cap : a.tb, q = G.P[b], de = q.p, y = VEC[p.p].filter(x => !T(G)[x] && !G.P.some(z => viva(z) && z.p === x) && !pisaCaido(G, x)).sort((x, z) => dist(de, x) - dist(de, z) || x - z)[0];
        delete a.fin; a.b = b; a.trae = dist(p.p, de) > 1 && y != null ? y : null; if(a.trae != null) q.p = a.trae; q.sig = 0; if(cap != null) a.cap = 1; a.modo = 'trae'; }
      else { delete a.trae; p.p = a.fin; p.gan = 1; } }
    if(it === 'botella') G.sue = (G.sue || []).filter(x => !(x.t === it && a.zona.includes(x.c))).concat(a.zona.map(c => ({c, t: it, h: G.ronda + 1})));
    // La bomba también rompe los obstáculos y las cajitas de su zona (dueño, 2026-12-27); la botella las quema.
    const rot = it === 'bomba' ? rompe(G, a.zona) : it === 'botella' ? quema(G, a.zona) : [], cj = it === 'bomba' || it === 'botella' ? sacaCajas(G, a.zona) : [];
    if(it === 'cepo') G.sue = (G.sue || []).concat(a.zona.map(c => ({c, t: it, h: 999, e: p.e, de: j.i, ...(c === a.c ? {m: 1} : {})})));
    ev.push({t: 'item', k: it, p: j.i, ...(it === 'cepo' ? {e: p.e} : {}), b: a.b, ob: ef, ...(a.c != null ? {c: a.c} : {}), ...(a.fin != null ? {fin: a.fin} : {}), ...(it === 'gancho' && a.modo === 'trae' ? {trae: a.trae, ...(a.cap ? {cap: 1} : {})} : {}), ...(a.zona ? {zona: a.zona} : {}), ...(rot.length ? {rot} : {}), ...(cj.length ? {cj} : {})});
    if(ch >= 0) choque(G, j.i, ch, ev);
    barrer(G, ev); if(it === 'gancho'){ const quien = a.modo === 'trae' ? a.b : j.i; if(viva(G.P[quien])){ muerde(G, quien, ev, a.modo === 'trae'); abre(G, quien, ev); } }
    return sigueOCierra(G, j.i, ev);
  }
  // Rompe los obstáculos de esas casillas. `rot`: los rotos de la partida, para dibujar el mismo mapa sin ellos. `ter` se copia: la compu, al pensar, lo comparte con la partida.
  function rompe(G, l){ const r = l.filter(c => T(G)[c]); if(r.length){ const t = {...T(G)}; G.rot = (G.rot || []).concat(r.map(c => ({c, t: t[c]}))); r.forEach(c => { delete t[c]; }); G.ter = t; } return r; }
  // Las cajitas de esas casillas se pierden, con lo que tengan adentro: la Bomba, la Bola de fuego (dueño, 2026-12-28) y la Botella.
  const sacaCajas = (G, l) => { const r = l.filter(c => caja(G, c)); if(r.length) G.sue = G.sue.filter(x => !(x.t === 'caja' && r.includes(x.c))); return r; };
  const quema = (G, l) => { const r = rompe(G, l.filter(c => arde(G, c))); if(r.length) G.rot = G.rot.map(x => r.includes(x.c) ? {...x, q: 1} : x); return r; };   // (`q`: quedan cenizas)
  // Por dónde pasa la Embestida de verdad: rompe obstáculos, frena en un cepo (`fr`) y se lleva puesto al que estaba en sigilo (`h`; dueño, 2026-12-27).
  function carrera(G, i, at, fin){
    const l = [at], rot = []; let h = -1, fr = false;
    for(const c of fin === at ? [] : [...linea(at, fin, 1), fin]){ h = ahi(G, i, c); if(h >= 0) break; if(T(G)[c]) rot.push(c); l.push(c); if(frena(G, i, c)){ fr = true; break; } }
    if(h >= 0) while(l.length > 1 && pisaCaido(G, l[l.length - 1])) l.pop();
    return {l, rot, h, fr};
  }
  // j = {i, at, via: '' | 'salto', t: '' | acción, b, c, usa: usa el consumible}. Devuelve {error} o los eventos para la pantalla.
  // ✨ Al moverse o actuar deja de titilar.
  // `guarda`: el Summoner ya jugó y el bicho no va a jugar en este turno.
  function jugar(G, j){
    if(j.guarda){ if(!G.hecho || G.sigue >= 0) return {error: 'Todavía falta jugar.'}; const ev = []; seguir(G, ev); return {ev}; }
    const p = G.P[j.i], tit = p && p.tit; if(tit) delete p.tit;
    const r = jugar0(G, j); if(tit && r.error) p.tit = tit; if(!r.error && viva(p) && (r.ev || []).some(x => x.t === 'ankh' && x.p === j.i)) p.tit = 1; return r;   // (si el Ankh lo salvó en su propia jugada, le dura hasta la próxima)
  }
  function jugar0(G, j){
    const p = G.P[j.i];
    const no = noToca(G, j.i); if(no) return {error: no};
    if(j.elige) return quedarse(G, j.i, j.elige);
    if(j.usa && p.nue) return {error: 'Primero elegí con cuál te quedás.'};
    if(j.usa) return usar(G, j);
    const at = j.at == null ? p.p : j.at, ev = [], salta = j.via === 'salto' && at !== p.p;
    if(at !== p.p && !(salta ? saltos(G, j.i).includes(at) : pasos(G, j.i).has(at))) return {error: 'No llega hasta ahí.'};
    const va = ruta(G, j, at, salta); if(!va) return {error: 'No hay otro camino.'};
    let a = null; const de0 = p.p;
    if(j.t === 'bola' && j.c == null && G.P[j.b]) j = {...j, c: G.P[j.b].p};   // (a un héroe: la casilla donde está)
    if(j.t){ a = opciones(G, j.i, at).find(o => o.t === j.t && (o.b < 0 || o.b === j.b) && (o.c == null || o.c === j.c)); if(!a) return {error: 'Eso no se puede hacer desde ahí.'}; }
    // Lo que recorre: caminar o saltar, y la Embestida. Las cajitas las junta y sigue. Si choca con uno escondido, frena ahí, lo que iba a hacer no sale y elige de nuevo desde esa casilla; con un cepo, pierde el turno (`sigueElla`).
    if(at !== p.p && anda(G, j.i, va, salta, ev) && !p.hizo){ p.mov = 1; bajaEsc(G, p); return sigueElla(G, j.i, ev); }
    let rec = null, rot = [];
    if(a && a.t === 'embestida'){
      rec = carrera(G, j.i, at, a.fin);
      if(rec.fr && !a.corre && !rec.rot.length){ anda(G, j.i, rec.l, false, ev); p.mov = 1; bajaEsc(G, p); return sigueElla(G, j.i, ev); }   // la frenó un cepo antes de llegar al rival: no la gasta
      rot = rompe(G, rec.rot);
      a = rec.h >= 0 ? {t: a.t, k: a.k, b: rec.h, ob: [rec.h], d: Math.max(0, rol(p).sk[a.k].d + masPega(p)), fin: rec.l[rec.l.length - 1], des: 1} : rec.fr ? {...a, b: -1, ob: [], corre: 1} : a;
      if(a.b >= 0){ const {emp, cho, ...x} = a; a = {...x, ...empujon(G, j.i, x, at, true)}; }   // (de nuevo, con lo que no se veía y los obstáculos ya rotos)
    }
    if(a && a.c != null && !a.zona && !a.corre && ahi(G, j.i, a.c) >= 0){ choque(G, j.i, ahi(G, j.i, a.c), ev); if(at !== de0){ p.mov = 1; bajaEsc(G, p); } return sigueElla(G, j.i, ev); }   // quiso invocar justo donde había uno escondido
    if(a && a.trae != null){ const x = arrastra(G, at, G.P[a.b].p, rol(p).sk[a.k].tira, c => G.P.some(q => viva(q) && q.p === c), c => cepo(G, a.b, c)); a = {...a, trae: x === G.P[a.b].p ? null : x}; }
    // Moverse no termina el turno (dueño, 2026-12-27): con `queda` se confirma la casilla y le sigue tocando para actuar. El turno termina cuando hizo las dos cosas, o cuando lo termina a propósito (sin `queda` ni acción).
    const abrio = ev.some(x => x.t === 'caja' && x.p === j.i);
    if((j.queda || abrio) && !a && !p.hizo && at !== de0){ p.mov = 1; bajaEsc(G, p); return sigueElla(G, j.i, ev); }
    const ef = a ? efecto(G, a) : [], quieta0 = at === de0 && !p.mov;
    if(!p.hizo) bajaEsc(G, p);
    if(a && a.corre){   // la Embestida sin blanco: corre. Se gasta aunque frene antes (un cepo, uno en sigilo)
      if(!quieta0 && !p.hizo) p.hizo = 1;   // si ya se había movido, correr le cuesta la acción (dueño, 2026-12-29: «moverme y embestir, pero no embestir y moverme»)
      p.cd[a.k] = rol(p).sk[a.k].esp + 1; const n = ev.length; anda(G, j.i, rec.l, false, ev, true); Object.assign(ev[n], {carga: 1, ...(rot.length ? {rot} : {})});
      barrer(G, ev); p.mov = p.emb = 1; return p.hizo ? sigueOCierra(G, j.i, ev) : sigueElla(G, j.i, ev);   // si no pega, es solo el movimiento: le queda el ataque (dueño, 2026-12-29)
    } else if(a){
      const crit = !!(p.sig && a.d);
      if(a.k >= 0) p.cd[a.k] = rol(p).sk[a.k].esp + 1;
      if(a.d) p.sig = p.cue = 0;
      if(a.fin != null) p.p = a.fin;
      if(a.trae != null) G.P[a.b].p = a.trae;
      if(a.emp != null) G.P[a.b].p = a.emp;
      golpear(G, ef);
      const o = a.ob.map(x => G.P[x]);
      const cj = a.t === 'bola' ? sacaCajas(G, a.zona) : []; let br = []; if(a.t === 'bola'){ rot = quema(G, a.zona); br = a.zona.filter(c => !T(G)[c]); G.sue = (G.sue || []).filter(x => !(x.t === 'brasa' && br.includes(x.c))).concat(br.map(c => ({c, t: 'brasa', h: G.ronda}))); }
      if(a.t === 'fuerte') p.emb = 1;
      if(a.t === 'sigilo') p.sig = 2;
      else if(a.t === 'daga' || a.t === 'ataque' && rol(p).ven){ if(!ef[0].ojo && !ef[0].tit){ if(o[0].ben){} else { if(a.t === 'daga') delete o[0].venB; else if(!o[0].ven) o[0].venB = 1; } if(!o[0].ben) o[0].ven = Math.max(o[0].ven || 0, a.t === 'daga' ? 2 : rol(p).ven); } }   // (`venB`: es el del aguijón, y se ve como una avispita; dueño, 2027-01-02)
      else if(a.t === 'raices'){ if(!o[0].ben) o[0].raiz = 1; }
      else if(a.t === 'curar') sana(o[0]);
      else if(a.t === 'maldicion' && o[0].ben){} else if(a.t === 'maldicion'){ o[0].mal = 2; o[0].malDe = j.i; delete o[0].malJ; delete o[0].malV; }
      else if(a.t === 'provocar') o.forEach(q => { if(!q.ben) q.prov = j.i; });
      let n = -1, pv = [];
      if(a.c != null && !a.zona){   // aparece la invocación, en el lugar de la anterior si la había
        const q = a.t === 'invocar' ? BICHOS.includes(j.bi) ? j.bi : queBicho(G, j.i, a.c) : rol(p).sk[a.k].crea, x = {...ficha(q, p.e, a.c, p.de), inv: j.i, nac: G.ronda}; n = G.P.findIndex(y => y.inv === j.i && y.rol === q);
        if(n >= 0){ if(viva(G.P[n])) ev.push({t: 'seva', p: n}); G.P[n] = x; } else n = G.P.push(x) - 1;
        if(q === 'wallnut') G.P.forEach((z, y) => { if(viva(z) && z.e !== p.e && !quieta(z) && !z.tit && !z.ben && dist(z.p, a.c) <= NUEZ){ z.prov = n; pv.push(y); } });   // al plantarla, provoca a los que tenga hasta a 2 (dueño, 2026-12-29; antes, al lado)
      }
      if(a.des) G.P[a.b].sig = 0;
      ev.push({t: 'hab', k: a.t, p: j.i, b: a.b, ob: ef, ...(a.des ? {des: 1} : {}), ...(rot.length ? {rot} : {}), ...(cj.length ? {cj} : {}), ...(br.length ? {br} : {}), ...(n >= 0 ? {n, c: a.c} : {}), ...(a.zona ? {c: a.c, zona: a.zona} : {}), ...(a.fin != null ? {fin: a.fin} : {}), ...(a.trae != null ? {trae: a.trae} : {}), ...(a.emp != null ? {emp: a.emp} : {}), ...(a.cho != null ? {cho: a.cho} : {}), ...(a.manada ? {manada: true} : {}), ...(pv.length ? {pv} : {}), ...(crit ? {crit} : {})});
      if((a.trae != null || a.emp != null) && viva(G.P[a.b])){ muerde(G, a.b, ev); abre(G, a.b, ev); }
    }
    if(a && a.t === 'escudo'){ a.ob.forEach(x => { G.P[x].esc = Math.max(G.P[x].esc || 0, 2); }); p.esc = 3; }
    if(a && a.t === 'envion') Object.assign(G.P[a.b], {jugo: false, env: 1});
    barrer(G, ev); if(rec && !a.corre) recoge(G, j.i, rec.l, ev);
    // Actuar y moverse van en cualquier orden (dueño, 2026-12-27): si actuó sin haberse movido y todavía puede, le sigue tocando para caminar (`hizo`: 1 ya actuó · 2 además recién invocó · 3 con el Tiro cargado). El Tiro cargado es quieto y la Embestida que pega ya es el movimiento (dueño, 2026-12-28): cierran el turno.
    if(a && quieta0 && !['tiro', 'embestida'].includes(a.t) && viva(p) && gana(G) < 0 && (pasos(G, j.i).size > 1 || saltos(G, j.i).length)){ p.hizo = a.t === 'invocar' ? 2 : 1; return sigueElla(G, j.i, ev); }
    // Ya gastó el movimiento y la acción, pero le queda un consumible que puede usar (o elegir): el turno sigue abierto (dueño, 2026-12-26). Lo pide la pantalla con `espera`; la compu no, porque ya lo pensó antes.
    if((j.espera || p.nue || abrio) && (a || at !== de0) && viva(p) && gana(G) < 0){ const h = a ? a.t === 'invocar' ? 2 : a.t === 'tiro' ? 3 : 1 : p.hizo, era = [p.hizo, p.mov]; p.hizo = h; p.mov = 1; if(leQueda(G, j.i)) return sigueElla(G, j.i, ev); [p.hizo, p.mov] = era; }
    return cierra(G, j.i, ev);
  }
  const leQueda = (G, i) => !!G.P[i].nue || usos(G, i, G.P[i].p).length > 0;
  // Termina la jugada de esa ficha.
  function cierra(G, i, ev){
    const p = G.P[i];
    p.jugo = true; p.env = p.mov = p.gan = p.hizo = p.emb = 0; p.raiz = 0; p.prov = -1; gastaMal(G, i); if(p.nue) suelta(G, p, p.nue);   // (no eligió: se queda con lo que tenía)
    return termino(G, i, ev);
  }
  // Después de usar o elegir un consumible: si ya no le queda nada (ni movimiento, ni acción, ni consumible), el turno se cierra solo.
  function sigueOCierra(G, i, ev){
    const p = G.P[i]; if(viva(p) && gana(G) < 0 && p.hizo && pasos(G, i).size < 2 && !saltos(G, i).length && !leQueda(G, i)) return cierra(G, i, ev);
    return sigueElla(G, i, ev);
  }
  const valor = p => quieta(p) ? -4 : esInv(p) ? 0 : rol(p).a * 2 + ({mago: 4, shooter: 4, support: 4, asalto: 4, debuffer: 3, warrior: 3, summoner: 4, tanque: 1}[p.rol] || 2);
  // Los héroes que todavía no jugaron en la ronda.
  const quedan = (G, e) => G.P.map((_, i) => i).filter(i => viva(G.P[i]) && !esInv(G.P[i]) && !G.P[i].jugo && G.P[i].e === e);
  // El recién invocado no juega en esa misma ronda (dueño, 2026-12-30): `nac`, en cuál apareció. Menos el avispón (`ya`), que además envenena al picar (`ven`) y tiene 2 de vida en vez de 3 (dueño, 2027-01-02: medido entre dos Difíciles, el equipo con Summoner y avispón pasa de ganar 43 de 100 a 53).
  const nuevo = (G, p) => p.nac === G.ronda && esInv(p) && !quieta(p) && !rol(p).ya;   // (el avispón sale volando de una: `ya`; dueño, 2027-01-02)
  const suBicho = (G, d) => G.P.findIndex(p => p.inv === d && viva(p) && !quieta(p) && !p.jugo && !nuevo(G, p));
  // Los bichos que pueden jugar ahora: si ya jugó su Summoner en este turno, ese; si no, los de los Summoners que todavía no jugaron.
  const bichos = (G, e) => { const h = e === G.turno && G.hecho; return (h ? [h - 1] : quedan(G, e)).map(d => suBicho(G, d)).filter(i => i >= 0); };
  // Las que pueden jugar ahora: la que quedó a mitad de su jugada, la otra mitad del par Summoner y bicho, o los héroes y los bichos.
  const libres = (G, e) => G.sigue >= 0 ? (G.P[G.sigue].e === e ? [G.sigue] : []) : e === G.turno && G.debe ? [G.debe - 1] : [...(G.hecho && e === G.turno ? [] : quedan(G, e)), ...bichos(G, e)];
  // Alguien no contesta y el GM hace pasar el turno: pasa una ficha que no jugó (la que menos se pierde).
  function pasar(G, l){
    if(G.hecho && !(G.sigue >= 0)) return jugar(G, {guarda: true});
    const i = (l || libres(G, G.turno)).filter(j => G.sigue >= 0 || !esInv(G.P[j])).sort((a, b) => valor(G.P[a]) - valor(G.P[b]))[0]; if(i == null) return {error: 'No hay a quién pasar.'};
    const p = G.P[i], ev = [{t: 'pasa', p: i}];
    p.jugo = true; p.env = p.mov = p.gan = p.hizo = p.emb = 0; p.raiz = 0; p.prov = -1; gastaMal(G, i); bajaEsc(G, p); delete p.tit; if(p.nue) suelta(G, p, p.nue); G.sigue = -1; if(esInv(p)) return termino(G, i, ev);
    seguir(G, ev);
    return {ev};
  }
  // Saca del tablero a un equipo entero (se fueron los que lo jugaban).
  function retira(G, e){
    const ev = []; G.P.forEach(p => { if(p.e === e && viva(p)){ p.v = 0; if(!esInv(p)) p.cae = G.ronda; } });
    if(gana(G) < 0 && G.turno === e){ G.sigue = -1; seguir(G, ev); }
    return {ev};
  }
  // Los equipos a los que les queda algún héroe. `gana`: -1 sigue · 0 el grupo · 1 el tabernero (o el número del equipo) · empate: 2 entre dos, `EMPATE` entre más (`esEmpate`).
  const enPie = G => losEq(cuantosEq(G)).filter(e => G.P.some(p => p.e === e && viva(p) && !esInv(p)));
  const gana = G => { const l = enPie(G); return l.length > 1 ? -1 : l.length ? l[0] : cuantosEq(G) > 2 ? EMPATE : 2; };
  // Los equipos se alternan siempre, también de una ronda a la otra (dueño, 2026-12-27: «la alternancia de turnos debe seguir pasando entre equipo y equipo»). Si al que le toca ya le jugaron todos y al otro no,
  // los suyos vuelven a quedar libres (`G.rep[e]`: ya dio la vuelta en esta ronda). La ronda termina cuando todos dieron al menos una vuelta: dura lo que tarda el equipo más grande.
  function seguir(G, ev){
    delete G.hecho; delete G.debe; delete G.bic; G.P.forEach(p => { if(esInv(p) && !quieta(p) && G.P[p.inv].jugo) p.jugo = true; });   // (el bicho que no jugó con su Summoner, tampoco después)
    if(gana(G) < 0){
      const n = cuantosEq(G), rep = G.rep || losEq(n).map(() => false), pie = enPie(G), dio = e => rep[e] || !quedan(G, e).length, fin = pie.every(dio), otro = () => { do G.turno = (G.turno + 1) % n; while(!enPie(G).includes(G.turno)); };
      otro();
      if(!fin && !quedan(G, G.turno).length){ G.P.forEach(p => { if(p.e === G.turno && !quieta(p)){ p.jugo = false; p.env = 0; } }); G.rep = rep.map((x, e) => x || e === G.turno); G.vuelve = G.ult.n + 1; }   // (`vuelve`: en qué jugada se liberaron, para avisarlo una vez)
      if(fin){
        G.ronda++; delete G.rep;
        const x = {t: 'ronda', n: G.ronda, ven: [], borde: []}, l = limite(G, G.ronda); x.fuego = l;
        G.P.forEach((p, i) => {
          p.jugo = quieta(p); p.env = 0; if(p.mal) p.mal--;
          p.cd = p.cd.map(c => Math.max(0, c - 1)); if(p.sig) p.sig--; if(p.esc) p.esc--; if(p.cue) p.cue--; if(p.ben) p.ben--; delete p.escR;
          if(p.tit){ if(p.ven && !--p.ven) delete p.venB; return; }   // (titilando: ni el veneno ni el fuego)
          if(viva(p) && p.ven){ p.ven--; p.v--; x.ven.push({i, d: 1, m: p.v <= 0}); if(!p.ven) delete p.venB; }
          if(viva(p) && anillo(p.p) < l){ const d = Math.min(p.v, BORDE); p.v -= d; x.borde.push({i, d, m: p.v <= 0}); }
          else if(viva(p) && prendida(G, p.p)){ p.v--; x.borde.push({i, d: 1, m: p.v <= 0}); }
        });
        if(G.sue) G.sue = G.sue.filter(q => q.h >= G.ronda);
        if(l){ const r = quema(G, CEL.filter(c => anillo(c) < l)); if(r.length) x.rot = r; }   // el incendio también quema los obstáculos (dueño, 2026-12-27)
        ev.push(x); barrer(G, ev); if(gana(G) < 0){ cajitas(G, x, ev); if(gana(G) < 0 && !enPie(G).includes(G.turno)) otro(); }   // (al que seguía se le quemó el último, o le explotó la cajita: le toca al siguiente)
      }
    }
    G.ult = {n: G.ult.n + 1, ev};
  }

  // ---------- La compu (para ayudar al tabernero y para probar el balance): la jugada que mejor le parece, sin mirar más adelante ----------
  // Las cajitas que le interesan a ese héroe. No la que está pisando (es la que acaba de dejar) ni una que ya sabe que trae algo peor que lo suyo.
  const sirveCaja = (G, p, x) => { const q = dest(G, p); return x.c !== p.p && !(q.it && x.it && x.ve.includes(p.e) && leRinde(q, x.it) <= leRinde(q, q.it)); };
  const cajasEn = (G, p) => (G.sue || []).filter(x => x.t === 'caja' && sirveCaja(G, p, x)).map(x => x.c).concat(G.cae >= 0 ? [G.cae] : []);
  // Con cuál se queda: el que mejor le viene a esa clase; el Ankh y las pociones, si está golpeado.
  // Los rivales que ve la compu: a los que están en sigilo no los espía (si no ve a ninguno, los busca).
  const rivales = (G, e) => { const l = G.P.filter(q => viva(q) && q.e !== e && !quieta(q)), v = l.filter(q => !q.sig && !q.tit); return v.length ? v : l; }, seVe = (G, e, i) => !oculto(G, e, i);
  const leRinde = (p, it) => rinde(p.rol, it) + (p.v <= 4 && (it === 'ankh' || it === 'potas') ? 8 : 0);
  const eligeUno = (G, i) => { const p = G.P[i], q = dest(G, p); return leRinde(q, p.nue) > leRinde(q, q.it) ? p.nue : q.it; };
  // Qué tan buen lugar es `f` para quedarse. `esc`: en sigilo casi no importa quién lo alcance.
  // `por`: el camino hasta ahí, si junta una cajita al pasar.
  const bonoCaja = (G, p, x) => p.v <= CAJA_D && p.it !== 'ankh' && !(x.it && x.ve.includes(p.e)) ? -2 : dest(G, p).it ? .9 : 2.1;
  const dePaso = (G, i, por) => { if(!por) return 0; const p = G.P[i], l = cajasEn(G, p), c = cajasDe(G, i, por).find(x => x !== por[por.length - 1] && l.includes(x)); return c == null ? 0 : bonoCaja(G, p, caja(G, c)); };
  // ☄️ Con un Mago enfrente, la compu no amontona a los suyos (dueño, 2026-12-29): cuántos compañeros agarraría la misma Bola de fuego si se queda en `f`. Solo si la puede tirar pronto y llega. Las fáciles no se fijan (`G.bobo`).
  const JUNTOS = 1.2, hayMago = (G, e) => G.P.some(q => q.e !== e && q.rol === 'mago' && viva(q));
  function juntos(G, i, f){
    const p = G.P[i]; if(G.bobo || !G.P.some(q => q.e !== p.e && q.rol === 'mago' && viva(q) && q.cd[0] <= 1 && !oculto(G, p.e, G.P.indexOf(q)) && dist(q.p, f) <= 9)) return 0;
    return G.P.reduce((s, q, j) => { if(j === i || q.e !== p.e || !viva(q) || quieta(q)) return s; const d = dist(q.p, f); return s + (d === 1 ? 1 : d === 2 ? .35 : 0) * (esInv(q) || esInv(p) ? .4 : 1); }, 0);
  }
  function lugar(G, i, f, esc){
    const p = G.P[i], riv = rivales(G, p.e), r = rol(p).r, d = Math.min(...riv.map(q => dist(f, q.p))); let s = 0;
    s -= Math.abs(d - r) * (d > r ? .5 : .35);
    s -= riv.filter(q => dist(f, q.p) <= rol(q).m + rol(q).r).length * (p.v <= 3 ? 1.1 : .3) * (p.rol === 'tanque' ? .2 : 1) * (esc ? .1 : 1);
    if(abreCaja(G, i)){ const x = caja(G, f), l = cajasEn(G, p); if(x && l.includes(f)) s += bonoCaja(G, p, x); else if(l.length) s -= Math.min(4, Math.min(...l.map(c => dist(f, c)))) * (dest(G, p).it ? .1 : .25); }   // 🎁
    s -= JUNTOS * juntos(G, i, f);
    if(anillo(f) < limite(G, G.ronda + 1)) s -= 4; else if(prendida(G, f)) s -= 2;
    return s;
  }
  // `mejor`: lo que vale el mejor lugar al que podría irse después, si actúa sin moverse.
  function puntaje(G, i, at, a, mejor){
    const p = G.P[i], riv = rivales(G, p.e); if(a) a = {...a, ob: a.ob.filter(x => seVe(G, p.e, x))}; const o = a ? a.ob.map(x => G.P[x]) : []; let s = 0;
    if(a){
      if(a.d) efecto(G, a).forEach(x => { const q = G.P[x.i], sg = q.e === p.e ? -1.3 : 1; s += sg * ((x.ojo ? 2 : 0) + x.d * 3 + (x.m ? 6 + valor(q) : 0) + (rol(q).v - q.v + x.d) * .3); });
      if(a.t === 'invocar') s += 7 - Math.min(...riv.map(q => dist(a.c, q.p))) * .35;
      if(a.t === 'wallnut'){ let n = 0; riv.forEach(q => { if(rol(q).r > 1) G.P.forEach(z => { if(viva(z) && z.e === p.e && !quieta(z)){ const w = z === p ? at : z.p; if(dist(q.p, w) > 1 && dist(q.p, w) <= rol(q).r + 1 && ve(G, q.p, w) && [1, -1].every(m => linea(q.p, w, m).some(k => k === a.c || T(G)[k] === 'alto'))) n += z.v <= 3 ? 1.6 : 1; } }); }); s += n * 1.7; const c = riv.filter(q => dist(q.p, a.c) <= NUEZ); s += c.reduce((t, q) => t + (q.jugo ? .4 : .9), c.some(q => !q.jugo) ? 1.6 : c.length ? .6 : 0); }
      if(a.t === 'lengua'){   // traerlo adonde le lleguen los suyos, o meterlo en el fuego
        const c = a.trae, q = o[0], arde = x => anillo(x) < limite(G, G.ronda + 1), mios = G.P.filter(z => viva(z) && z.e === p.e && !quieta(z) && z !== p), nm = x => mios.filter(z => !z.jugo && dist(z.p, x) <= rol(z).m + rol(z).r).length;
        s += .6 + (nm(c) - nm(q.p)) * 2 + (rol(q).r > 1 ? 1.6 : -1) + (arde(c) - arde(q.p)) * 5;
      }
      if(a.emp != null){ const q = G.P[a.b], arde = x => anillo(x) < limite(G, G.ronda + 1) || prendida(G, x); s += (arde(a.emp) - arde(q.p)) * 4 + (rol(q).r === 1 ? .5 : 0) + ((G.sue || []).some(x => x.t === 'cepo' && x.e === p.e && x.c === a.emp) ? 3 : 0); }   // (al fuego o a un cepo suyo)
      if(a.t === 'bola') a.zona.forEach(c => { const q = G.P.find((z, k) => viva(z) && !quieta(z) && (k === i ? at : z.p) === c); if(q) s += (q.e === p.e ? -1.3 : 1) * (q.jugo || q === p || q.raiz ? 2.7 : .5); });   // (el que ya jugó no se puede correr: se va a quemar)
      if(a.t === 'sigilo') s += 4 + (Math.min(...riv.map(q => dist(at, q.p))) <= 5 ? 1.5 : 0);
      if(a.t === 'daga') s += o[0].ven || o[0].ojo ? 0 : Math.min(2, Math.max(0, o[0].v - pega(o[0], a.d))) * 2.4;
      if(a.t === 'raices') s += o[0].jugo ? 1 : ['warrior', 'tanque', 'asalto'].includes(o[0].rol) ? 4 : 2;
      if(a.t === 'maldicion' && !o[0].mal) s += Math.min(4, G.P.filter(z => viva(z) && z.e === p.e && z !== p && !quieta(z) && dist(z.p, o[0].p) <= rol(z).m + rol(z).r).length * 1.6) + (G.P.some(z => viva(z) && z.e === p.e && dist(z === p ? at : z.p, o[0].p) <= rol(o[0]).m + rol(o[0]).r + 1) ? 3.6 : 1.1) + (esInv(o[0]) ? -2 : .6);   // (los que le pueden pegar mientras dura, y si le puede pegar él a alguno)
      if(a.t === 'provocar') o.forEach(q => { s += q.jugo ? .8 : 2.6; });
      if(a.t === 'escudo') s += o.length * 1.5 - 1 + (riv.some(q => !q.jugo && dist(q.p, at) <= 4) ? 1 : -2);
      if(a.t === 'curar') s += Math.min(CURA, rol(o[0]).v - o[0].v) * 2.6 + (o[0].raiz && !o[0].jugo ? 2 : 0) + (o[0].mal ? 1.5 : 0) + (o[0].ven || 0) * 2.6 + (o[0].prov >= 0 && !o[0].jugo ? 1 : 0);
      if(a.t === 'envion') s += riv.some(q => dist(q.p, o[0].p) <= rol(o[0]).m + rol(o[0]).r) ? rol(o[0]).a * 3 + 2 : 0;
      if(a.corre && !p.hizo && riv.some(q => dist(q.p, a.fin) === 1)) s += rol(p).a * 2.4;   // (corre, y todavía puede pegar)
      if(a.k >= 0) s -= .6;
    }
    const f = a && a.fin != null ? a.fin : at, l = lugar(G, i, f, a ? a.t === 'sigilo' : p.sig); if(!a && p.sig && p.hizo && at === p.p && !G.bobo) s -= .8; s += a && at === p.p && !p.mov && a.t !== 'tiro' && a.fin == null && mejor > l ? mejor : l;
    return s;
  }
  // Cuánto le sirve usar el consumible ahora, desde donde está (más de 0: lo usa).
  let pideTraer = false;   // lo que deja `vale` del Gancho: si le conviene traer en vez de viajar
  function vale(G, i, u){ pideTraer = false;
    const p = G.P[i], riv = rivales(G, p.e), viv = G.P.filter(q => viva(q) && !quieta(q) && (q.e === p.e || !q.sig)); u = {...u, ob: u.ob.filter(x => seVe(G, p.e, x))}; const ami = viv.filter(q => q.e === p.e), o = u.ob.map(x => G.P[x]), tarde = G.ronda >= 5 ? 1.5 : 0;
    const alcanza = (q, x) => dist(q.p, x) <= rol(q).m + rol(q).r;
    if(u.it === 'revive') return 1 + valor(G.P[u.b]) * .1 + Math.min(...riv.map(q => dist(q.p, u.c))) * .05 - (anillo(u.c) < limite(G, G.ronda + 1) || prendida(G, u.c) ? 3 : 0);
    if(u.it === 'potas') return efecto(G, u).reduce((s, x) => s - x.d, 0) - 2.9 + tarde;
    if(u.it === 'cuerno') return o.filter(q => !q.jugo && riv.some(r => alcanza(q, r.p))).length - (ami.length > 2 && !tarde ? 2.5 : 1.5);
    if(u.it === 'antidoto' && u.saca){ const q = o[0], pegan = ami.filter(z => z !== p && !z.jugo && alcanza(z, q.p)).length + (p.hizo ? 0 : alcanza(p, q.p) ? 1 : 0); return (q.ojo && pegan ? 1.8 + pegan * .3 : 0) + (q.esc ? Math.min(3, pegan) * .6 : 0) + (q.cue && !q.jugo ? 1 : 0) - 1.7 + tarde * .5; }
    if(u.it === 'antidoto') return (o[0].raiz && !o[0].jugo ? 2 : 0) + (o[0].mal ? 1.5 : 0) + (o[0].ven || 0) * 1.5 + (o[0].v < rol(o[0]).v ? 1 : 0) - 2.4 + tarde;
    if(u.it === 'bomba') return efecto(G, u).reduce((s, x) => { const q = G.P[x.i], k = q.e === p.e ? -1.4 : 1; return s + (quieta(q) ? .5 * k : k * (x.d * 1.5 + (x.m ? 3 : 0))); }, 0) - 2.9 + tarde;
    if(u.it === 'botella') return u.zona.reduce((s, c) => { const q = viv.find(z => z.p === c); return s + (!q ? 0 : (q.e === p.e ? -2 : 1) * ((q.jugo ? 1.6 : .5) + 1.5 + (q.v <= 1 ? 3 : 0))); }, 0) - 2.4;
    if(u.it === 'ojo') return Math.min(3, riv.filter(q => !q.jugo && alcanza(q, o[0].p)).length) + (o[0].v <= 4 ? 1 : 0) - 2.2 + tarde;
    if(u.it === 'cepo') return riv.filter(q => !rol(q).vuela && u.zona.some(c => dist(q.p, c) <= rol(q).m && ami.some(a => dist(q.p, c) + dist(c, a.p) <= dist(q.p, a.p)))).length * .9 + u.zona.length * .05 - 1.5;
    if(u.it === 'gancho'){ const L = limite(G, G.ronda + 1); let st = -9;   // (`u.pide`: le conviene traerlo)
      if(u.trae != null){ const q = G.P[u.tb];
        if(q.e === p.e){ const am = riv.filter(r => !r.jugo && alcanza(r, q.p)).length, de = riv.filter(r => !r.jugo && alcanza(r, u.trae)).length; st = anillo(q.p) < L && anillo(u.trae) >= L ? 2 : (am - de) * (q.v <= 4 ? 1.1 : .3) - 1; }
        else { const pg = x => ami.filter(z => z !== p && !z.jugo && dist(z.p, x) <= rol(z).m + rol(z).r).length + (p.hizo ? 0 : dist(p.p, x) <= rol(p).m + rol(p).r ? 1 : 0), d = pg(u.trae); st = (d - pg(q.p)) * .9 + (q.v <= 4 ? .6 : 0) + (d >= 2 ? .5 : 0) - (!q.jugo && rol(q).r === 1 ? .5 : 0) - 1.3; } }
      const sv = u.fin == null ? -9 : (() => { if(G.P.some(q => q.p === u.c && viva(q) && q.e === p.e)) return -1; if(anillo(p.p) < L && anillo(u.fin) >= L) return 2; if(p.v < 4 || riv.some(q => alcanza(p, q.p))) return -1; const b = riv.filter(q => alcanza(p, q.p) || dist(u.fin, q.p) <= rol(p).m + rol(p).r); return b.length ? 1 + b.length * .1 - riv.filter(q => !q.jugo && alcanza(q, u.fin)).length * .4 : -1; })();
      pideTraer = st > sv; return Math.max(st, sv); }
    return -1;
  }
  // `todas`: si viene una lista, deja ahí todas las jugadas posibles con su puntaje (para el que piensa más adelante).
  function sugerir(G, ruido, rnd, l, todas, sinIt){
    let m = null; rnd = rnd || Math.random;
    const dos = (l || libres(G, G.turno)).find(i => G.P[i].nue && !noToca(G, i)); if(dos != null) return {s: 99, i: dos, elige: eligeUno(G, dos)};
    if(!sinIt) (l || libres(G, G.turno)).forEach(i => { const at = G.P[i].p; usos(G, i, at).forEach(u => { const s = vale(G, i, u), j = {s, i, at, via: '', t: '', usa: true, b: u.b, ...(u.c != null ? {c: u.c} : {}), ...(pideTraer ? {trae: true} : {})}; if(todas && s > -1.5) todas.push(j); if(s > 0 && (!m || s > m.s)) m = j; }); });
    if(m && !todas) return m; m = null; const guarda = !l && G.hecho && !(G.sigue >= 0);
    (l || libres(G, G.turno)).forEach(i => {
      const soloPega = !l && i !== G.sigue && esInv(G.P[i]) && !G.hecho;   // (el bicho va antes que su Summoner solo si tiene algo que hacer; después, al menos se acerca)
      const anda = [...pasos(G, i).keys()], salta = saltos(G, i).filter(x => !anda.includes(x)); const por = porCajas(G, i), sin = new Set([...por.keys()].filter(x => dePaso(G, i, por.get(x)) < 0 && sinCajas(G, i, x))); sin.forEach(x => por.delete(x)); const mejor = G.P[i].hizo ? null : Math.max(...anda.map(x => lugar(G, i, x) + dePaso(G, i, por.get(x))));
      [...anda, ...salta].forEach((at, n) => [null, ...opciones(G, i, at, true)].forEach(a => {
        if(soloPega && !a && !(n < anda.length && (dePaso(G, i, por.get(at)) > 0 || at !== G.P[i].p && caja(G, at) && cajasEn(G, G.P[i]).includes(at) && bonoCaja(G, G.P[i], caja(G, at)) > 0))) return;   // (el Avispón, también va por una cajita)
        if(a && a.t === 'ataque' && G.P[a.b].e === G.P[i].e) return;   // (romper la nuez propia: que lo decida una persona)
        const via = n >= anda.length ? 'salto' : '', s = puntaje(G, i, at, a, mejor) - (via ? 1 : 0) + (via ? 0 : dePaso(G, i, por.get(at))) + rnd() * (ruido == null ? 1.5 : ruido);
        if(!todas && m && s <= m.s) return; const j = {s, i, at, via, t: a ? a.t : '', b: a ? a.b : -1, ...(a && a.c != null ? {c: a.c} : {}), ...(!via && sin.has(at) ? {sin: true} : {})}; if(todas) todas.push(j); if(!m || s > m.s) m = j;
      }));
    });
    if(guarda){ const j = {s: 0, guarda: true}; if(todas) todas.push(j); if(!m) m = j; }
    return m;
  }

  // ---------- La dificultad de la compu en la práctica (dueño, 2026-12-27) ----------
  // Las fáciles se distraen (`azar`: cuántas veces juega cualquier cosa; `ruido`: cuánto duda). Las difíciles prueban en su cabeza las mejores jugadas (`ramas`) y cómo seguiría la partida `hondo` vueltas,
  // tantas veces como puedan (`vueltas`) hasta `ms`. No espía: no mira los consumibles del otro ni los cepos escondidos.
  const DIFICULTADES = {
    muyfacil: {n: 'Muy fácil', txt: 'Se distrae seguido y casi no usa sus consumibles.', azar: .5, ruido: 6, sinIt: true, duda: 99},
    facil: {n: 'Fácil', txt: 'Juega bien de a ratos: duda y se equivoca.', azar: .4, ruido: 5, duda: 99},
    normal: {n: 'Normal', txt: 'Hace la jugada que mejor le parece, sin pensar más adelante.', ruido: .3, duda: 6, varia: 90},
    dificil: {n: 'Difícil', txt: 'Prueba varias jugadas en su cabeza y piensa cómo le vas a contestar.', ramas: 8, hondo: 1, vueltas: 3, ms: 900, duda: 1, varia: 40},
    // (dueño, 2027-01-01.) Elige cada héroe contra los que ya puso el rival y para que se lleve bien con los suyos (`arma`), y piensa más jugadas, más lejos y más veces.
    muydificil: {n: 'Muy difícil', txt: 'Arma su equipo en contra del tuyo y piensa todavía más lejos.', ramas: 12, hondo: 2, vueltas: 10, ms: 2600, duda: 2, varia: 5, arma: true}
  };
  const dificultad = D => DIFICULTADES[D.ajDif] ? D.ajDif : 'normal';
  const copiaG = G => ({...G, P: G.P.map(p => ({...p, cd: [...p.cd]})), sue: (G.sue || []).slice(), ult: {n: 0, ev: []}});
  const sinSecretos = (G, e) => { const g = copiaG(G); g.P.forEach(p => { if(p.e !== e) p.it = p.nue = ''; }); g.sue = g.sue.filter(x => x.t !== 'cepo' || x.e === e).map(x => x.it && !x.ve.includes(e) ? {t: x.t, c: x.c, h: x.h} : x); return g; };
  // Cómo va la partida para el equipo `e`: las que quedan, su vida y lo que les cuelga.
  function balance(G, e){
    const g = gana(G); if(g >= 0) return g === (cuantosEq(G) > 2 ? EMPATE : 2) ? 0 : (g === e ? 1 : -1) * (90 - Math.min(20, G.ronda));
    const otros = cuantosEq(G) > 2 ? -.6 : -1;   // (entre varios, cuidarse vale más que pegarle a uno: el golpe también les sirve a los demás)
    return G.P.reduce((s, p) => { if(!viva(p) || quieta(p)) return s; const v = Math.max(0, p.v - (p.ven || 0)); return s + (p.e === e ? 1 : otros) * (esInv(p) ? .8 + v * .4 : 7 + valor(p) * .8 + v * 1.7 + (p.it ? 1 : 0) + (p.esc ? .4 : 0)); }, 0);
  }
  // Va pensando de a un cachito (un `yield` por partida imaginada), para no trabar la pantalla. Lo que devuelve es la jugada, como `sugerir`.
  // 🥷 El Sigilo, antes de moverse (dueño, 2026-12-30: caminaba y recién ahí se escondía, y se sabía dónde quedaba). Como todavía le toca, después elige adónde ir.
  const sigiloPrimero = (G, j) => { const p = j && G.P[j.i]; return p && j.t === 'sigilo' && j.at !== p.p && !p.mov && !p.hizo && opciones(G, j.i, p.p).some(o => o.t === 'sigilo') ? {i: j.i, s: j.s, at: p.p, via: '', t: 'sigilo', b: -1} : j; };
  // (Las fáciles no: se distraen.)
  function* pensar(G, nivel, rnd){ const j = yield* piensa(G, nivel, rnd); return (DIFICULTADES[nivel] || DIFICULTADES.normal).azar ? j : sigiloPrimero(G, j); }
  function* piensa(G, nivel, rnd){
    const N = DIFICULTADES[nivel] || DIFICULTADES.normal, e = G.turno; rnd = rnd || Math.random;
    if(!N.ramas) return sugerir(N.azar ? {...G, bobo: 1} : G, N.azar && rnd() < N.azar ? 25 : N.ruido, rnd, null, null, N.sinIt);
    if(libres(G, e).some(i => G.P[i].nue)) return sugerir(G, 0, rnd); const V = sinSecretos(G, e), l = [], n = {}; sugerir(V, 0, rnd, null, l); l.sort((a, b) => b.s - a.s);
    const it = {}, cand = [...l.filter(x => x.usa && (it[x.i] = (it[x.i] || 0) + 1) <= 2).slice(0, 4), ...l.filter(x => { if(x.usa) return false; const k = x.i + x.t + '|' + x.b; n[k] = (n[k] || 0) + 1; return n[k] <= 2; }).slice(0, N.ramas)].map(j => ({j, s: 0, n: 0}));
    let vivos = cand; if(vivos.length < 2) return cand[0] ? cand[0].j : sugerir(G, .3, rnd);
    for(let q = 0; q < N.vueltas; q++){
      const sem = Math.floor(rnd() * 2147483645) + 1;
      for(const x of vivos){
        const g = copiaG(V); let z = sem; const r1 = () => (z = z * 16807 % 2147483647) / 2147483647;
        if(jugar(g, x.j).error){ x.n++; x.s -= 999; continue; }
        const largo = Math.min(cuantosEq(g) > 2 ? 8 : 99, g.P.filter(p => viva(p) && !quieta(p)).length * N.hondo);
        for(let k = 0; k < largo && gana(g) < 0; k++){ const m = sugerir(g, .4, r1); if(!m || jugar(g, m).error) break; }
        x.s += balance(g, e); x.n++; if((yield q) && q > 0) return vivos.sort((a, b) => b.s / b.n - a.s / a.n)[0].j;   // (se acabó el tiempo: la mejor hasta ahora)
      }
      vivos.sort((a, b) => b.s / b.n - a.s / a.n); if(q > 0) vivos = vivos.slice(0, Math.max(3, Math.ceil(vivos.length * .7)));
    }
    return vivos[0].j;
  }

  // ---------- La mesa (D) ----------
  const mal = error => ({error});
  const es = D => !!D && D.juego === 'ajedrez', jugando = D => es(D) && D.fase === 'ajedrez';
  const juegan = D => D.sillas.filter(s => s.juega), activos = D => juegan(D).filter(s => !s.sale);
  const armando = D => jugando(D) && D.aj.paso === 'armar', enTablero = D => jugando(D) && D.aj.paso === 'jugar', ubicando = D => jugando(D) && D.aj.paso === 'ubicar', enPPT = D => jugando(D) && D.aj.paso === 'ppt';
  // Una o dos fichas por jugador (dueño, 2026-12-26: «se puede elegir una ficha o 2 fichas por jugador y listo»; `D.ajPor`, queda para la próxima). Las que falten para tres son del equipo
  // (sin dueño: `id` vacío) y se las turnan. El tabernero pone siempre las mismas. Las clases no se repiten y son ocho: dos por cabeza, hasta cuatro jugadores.
  // Los modos (T16, dueño, 2026-12-26; `D.ajModo`): 'casa' (el grupo contra el tabernero; lo de siempre, y lo que vale si no dice nada), 'duelo' (uno contra uno), 'equipos' (los jugadores en dos
  // bandos) y 'practica' (uno solo contra la compu, en su pantalla, sin plata). En duelo y equipos cada silla tiene su `lado` (0 o 1) y los dos lados llevan las mismas fichas (`D.ajFichas`), que
  // se reparten entre los que haya: el que está solo las maneja todas. Con plata (`D.ajPlata`), contra la casa cada uno pone lo que quiere; entre jugadores, todos lo mismo (`D.ajMonto`).
  const MODOS = {casa: {ico: '🍺', n: 'Contra la casa', txt: 'El grupo contra el tabernero.'}, duelo: {ico: '⚔️', n: 'Duelo', txt: 'Uno contra uno.'}, equipos: {ico: '👥', n: 'Por equipos', txt: 'Los jugadores, de dos a seis equipos.'}, practica: {ico: '🤖', n: 'Práctica', txt: 'Vos solo contra la compu.'}};
  const modo = D => D && MODOS[D.ajModo] ? D.ajModo : 'casa', dos = D => modo(D) === 'duelo' || modo(D) === 'equipos';
  const plata = D => modo(D) !== 'practica' && D.ajPlata !== false, monto = D => Math.max(1, Math.round(Number(D.ajMonto) || 5));
  const lado = (D, s) => dos(D) && s ? s.lado || 0 : 0, delLado = (D, e) => activos(D).filter(s => lado(D, s) === e);
  // Cuántos equipos (`D.ajEq`): en la práctica, vos y hasta cinco compus, cada una por su lado; por equipos, entre jugadores, hasta uno cada uno (`silla.lado`: de cuál es).
  const eqMesa = D => ['practica', 'equipos'].includes(modo(D)) ? Math.max(2, Math.min(EQMAX, Math.round(Number(D.ajEq) || 2))) : 2;
  // De a cuántas fichas por lado se puede (entre jugadores y en la práctica): de tres a cinco, y nunca menos que los que haya en un lado.
  const maxFichas = D => TOPE[eqMesa(D)];   // (en la práctica, hasta las ocho clases; dueño, 2026-12-27)
  const minFichas = D => dos(D) ? Math.max(eqMesa(D) > 2 ? 2 : MIN, ...losEq(eqMesa(D)).map(e => (jugando(D) ? activos(D) : D.sillas).filter(s => lado(D, s) === e).length)) : eqMesa(D) > 2 ? 2 : MIN;
  // Cómo se llama cada lado, y con «de» y «a» adelante. Con más de dos, por el color.
  const COLOR = [{f: 'verde', m: 'verde', ico: '🟢'}, {f: 'roja', m: 'rojo', ico: '🔴'}, {f: 'azul', m: 'azul', ico: '🔵'}, {f: 'amarilla', m: 'amarillo', ico: '🟡'}, {f: 'violeta', m: 'violeta', ico: '🟣'}, {f: 'naranja', m: 'naranja', ico: '🟠'}];
  // 🤖 Los equipos que maneja la compu: en la práctica, todos menos el tuyo; por equipos y amistoso, los que quedaron sin nadie al arrancar (`D.ajCp`; dueño, 2026-12-29: «si alguno no entra, a ese equipo lo maneja una compu»).
  const compu = (D, e) => modo(D) === 'practica' ? e > 0 : modo(D) === 'equipos' && D.fase !== 'espera' && (D.ajCp || []).includes(e);
  const vacios = D => losEq(eqMesa(D)).filter(e => !D.sillas.some(s => !s.sale && lado(D, s) === e)), hayCompu = D => modo(D) === 'practica' || modo(D) === 'equipos' && !plata(D) && vacios(D).length > 0;
  const nombreE = (D, e) => { const m = modo(D); if(m === 'duelo'){ const s = D.sillas.find(x => lado(D, x) === e && (x.juega || !jugando(D))); return s ? s.n : 'el otro'; } if(m === 'equipos') return compu(D, e) ? 'la compu ' + COLOR[e].f : 'el equipo ' + COLOR[e || 0].m; if(m === 'practica' && eqMesa(D) > 2) return e ? 'la compu ' + COLOR[e].f : 'tu equipo'; return {casa: ['el grupo', 'el tabernero'], practica: ['tu equipo', 'la compu']}[m][e ? 1 : 0]; };
  const deE = (D, e) => ('de ' + nombreE(D, e)).replace(/^de el /, 'del '), aE = (D, e) => ('a ' + nombreE(D, e)).replace(/^a el /, 'al ');
  const enMesa = D => jugando(D) ? activos(D) : D.sillas.filter(s => !s.sale);   // (antes de arrancar, los sentados)
  const puedenDos = D => enMesa(D).length * 2 <= Object.keys(ROLES).length;
  const cuantas = D => modo(D) === 'casa' ? Math.max(MIN, enMesa(D).length * por(D)) : Math.max(minFichas(D), Math.min(maxFichas(D), Math.round(Number(D.ajFichas) || MIN)));
  const por = (D, e) => modo(D) === 'casa' ? D.ajPor === 2 && puedenDos(D) ? 2 : 1 : Math.floor(cuantas(D) / Math.max(1, delLado(D, e || 0).length));
  const delEquipo = (D, e) => cuantas(D) - (modo(D) === 'casa' ? activos(D).length : delLado(D, e || 0).length) * por(D, e);
  const nombre = (D, i) => (D.sillas.find(s => s.id === i) || {}).n || 'Alguien';
  // El mapa que viene marcado: uno al azar cada vez (dueño, 2026-12-28), y al terminar una partida, otro que el que se jugó.
  const mapaAlAzar = (no, rnd) => { const l = Object.keys(MAPAS).filter(k => k !== no); return l[Math.floor((rnd || Math.random)() * l.length)]; };
  function mesaNueva(o){ return {...TC.mesaNueva({aMano: true, ante: 1}), juego: 'ajedrez', aj: null, ajMapa: mapaAlAzar(), ajReloj: true, ajSeg: TURNO_S, ajModo: 'casa', ajPlata: true, ajMonto: 5, ajFichas: MIN, log: ['El tablero está sobre la mesa.'], ...o}; }
  // Sentarse: entre jugadores, del lado que tenga menos (los personajes de una misma persona van juntos).
  function sentar(D, s){
    if(modo(D) === 'duelo'){ if(D.sillas.filter(x => !x.sale).length >= 2) return mal('Es un duelo y ya están los dos: podés mirar.'); if(D.sillas.some(x => x.uid === s.uid)) return mal('En un duelo va un personaje por persona.'); }
    const r = TC.sentar(D, s); if(r.error) return r;
    delete s.lado; acomodar(D);
    return r;
  }
  function acomodar(D){
    if(!dos(D)) return;
    const E = losEq(eqMesa(D)), n = e => D.sillas.filter(x => x.lado === e && !x.sale).length;
    D.sillas.forEach(s => { if(E.includes(s.lado)) return;
      const mio = D.sillas.find(x => x !== s && x.uid === s.uid && E.includes(x.lado)); s.lado = mio ? mio.lado : E.reduce((a, b) => n(b) < n(a) ? b : a); });
  }
  const trabada = D => jugando(D) ? mal('Ya hay una partida en juego.') : D.fase === 'fin' && !D.liquidada ? mal('Falta que el tabernero pague la partida anterior.') : null;
  // Cómo se juega: el modo, si es por plata y cuánto, y cuántas fichas. Entre partidas.
  function configurar(D, o){
    const t = trabada(D); if(t && !(modo(D) === 'practica' && armando(D))) return t;
    if(o.modo && MODOS[o.modo] && o.modo !== 'practica'){ const era = dos(D); D.ajModo = o.modo; if(!era || o.modo === 'duelo' || eqMesa(D) > 2) D.sillas.forEach(s => { delete s.lado; }); if(!dos(D)) D.sillas = D.sillas.filter(s => !s.casa); acomodar(D); }
    if(o.plata != null) D.ajPlata = !!o.plata;
    if(o.monto != null) D.ajMonto = Math.max(1, Math.min(999, Math.round(Number(o.monto) || 1)));
    if(o.fichas != null || o.eq != null){
      if(o.eq != null){ D.ajEq = Math.max(2, Math.min(EQMAX, Math.round(Number(o.eq) || 2))); if(dos(D)){ D.sillas.forEach(s => { delete s.lado; }); acomodar(D); } }   // (entre jugadores, se reparten de nuevo)
      D.ajFichas = Math.max(minFichas(D), Math.min(maxFichas(D), Math.round(Number(o.fichas != null ? o.fichas : D.ajFichas) || MIN))); if(armando(D)) medir(D, null, true);
    }
    return {ok: true};
  }
  // El incendio: apagado, o desde qué ronda. También con la partida andando: nunca se prende de golpe (lo antes, al terminar esta ronda, y se ve en rojo), y si ya hay fuego sigue como iba.
  function ponerFuego(D, k){
    if(!FUEGOS[k]) return mal('Ese ritmo no existe.'); const G = jugando(D) ? D.aj : null, era = ritmo(G ? G.fg : D.ajFuego); D.ajFuego = k; if(!G) return {ok: true};
    if(enTablero(D) && k !== era){
      const ap = G.apuro || 0, sigue = limite(G, G.ronda) > 0 ? fuego(G) : 0; delete G.fgIni;
      if(k !== 'no') G.fgIni = (sigue || Math.max(FUEGOS[k].desde + extras(G) - ap, G.ronda + 1)) + ap;
      TC.log(D, k === 'no' ? `🔥 El incendio queda apagado${D.ajReloj ? ', y el reloj también' : ''}.` : `🔥 El incendio va ${FUEGOS[k].n.toLowerCase()}: ${sigue ? 'el fuego sigue como iba' : `empieza en la ronda ${G.fgIni - ap}`}.`);
    }
    G.fg = k; return {ok: true};
  }
  // 🎁 Las cajitas: prendidas salvo que se apaguen. Con la partida andando, la que ya está en el piso queda; la anunciada no cae.
  const conCajas = D => ritmoCajas(D.ajCajas) !== 'no';
  function ponerCajas(D, k){
    k = ritmoCajas(k); const si = k !== 'no'; D.ajCajas = k; const G = jugando(D) ? D.aj : null; if(!G || !G.P) return {ok: true};
    const x = k; if(enTablero(D) && ritmoCajas(G.cj) !== x){ if(!si) delete G.cae; TC.log(D, si ? `🎁 Cajitas: ${CAJAS[k].n.toLowerCase()}. ${CAJAS[k].txt}` : '🎁 No caen más cajitas.'); }
    G.cj = x; return {ok: true};
  }
  // Pasarse al otro lado, o al equipo `a` (con todos los personajes de esa persona). En el duelo, se cambian.
  function cambiarLado(D, i, a){
    const t = trabada(D); if(t) return t; const s = D.sillas.find(x => x.id === i); if(!dos(D) || !s) return mal('No se puede.');
    const n = eqMesa(D), l = a != null && a >= 0 && a < n ? Math.floor(a) : (lado(D, s) + 1) % n; if(modo(D) === 'duelo') D.sillas.forEach(x => { x.lado = lado(D, x) ? 0 : 1; }); else D.sillas.forEach(x => { if(x.uid === s.uid) x.lado = l; });
    return {ok: true};
  }
  // Vuelve a la pantalla de antes de empezar, para cambiar el modo.
  function volver(D){ const t = trabada(D); if(t) return t; D.sillas = D.sillas.filter(s => !s.sale); Object.assign(D, {fase: 'espera', aj: null, paso: D.paso + 1}); return {ok: true}; }
  function puedeEmpezar(D){
    if(jugando(D)) return mal('Ya hay una partida en juego.');
    if(D.fase === 'fin' && !D.liquidada) return mal('Falta que el tabernero pague la partida anterior.');
    const van = D.sillas.filter(s => !s.sale);
    if(dos(D)){
      const n = losEq(eqMesa(D)).map(e => van.filter(s => lado(D, s) === e).length);
      if(modo(D) === 'duelo' && van.length !== 2) return mal(van.length < 2 ? 'Para un duelo hacen falta dos sentados.' : 'Para un duelo tienen que quedar dos sentados.');
      if(!van.length) return mal('Hace falta al menos uno sentado.');
      if(modo(D) === 'equipos' && !plata(D)) return {ok: true};   // (a los equipos vacíos los maneja la compu)
      if(n.length > 2 && n.includes(0)) return mal(van.length < n.length ? `Para ${n.length} equipos hacen falta al menos ${n.length} sentados.` : `Falta alguien en ${nombreE(D, n.indexOf(0))}.`);
      if(n.includes(0)) return mal('Hace falta al menos uno de cada lado.');
      const f = plata(D) && van.find(s => !s.casa && s.f < monto(D)); if(f) return mal(`${f.n} no llega a los ${monto(D)}: tiene ${f.f} en la mesa.`);
    } else if(!van.some(s => !plata(D) || s.f >= 1)) return mal(plata(D) ? 'Hace falta al menos un personaje con plata en la mesa.' : 'Hace falta al menos un personaje sentado.');
    return {ok: true};
  }
  function nuevaMano(D, rnd){
    const p = puedeEmpezar(D); if(p.error) return p;
    D.sillas = D.sillas.filter(s => !s.sale);
    Object.assign(D, {mano: D.mano + 1, paso: D.paso + 1, fase: 'ajedrez', liquidada: false, mostrar: false, ganan: [], premios: [], pagos: [], pozo: 0, pozoFin: 0, turno: -1, pideMano: []});
    acomodar(D);
    if(modo(D) === 'equipos'){ if(eqMesa(D) === 2 && vacios(D).includes(0)) D.sillas.forEach(s => { s.lado = 0; }); D.ajCp = vacios(D); }   // (de a dos, la compu siempre es el rojo)
    D.sillas.forEach(s => { if(s.casa) s.f = Math.max(s.f, monto(D)); s.juega = !plata(D) || s.f >= 1; s.fuera = false; s.fIni = s.f; s.puesto = 0; s.total = 0; });
    D.aj = {paso: 'armar', mapa: MAPAS[D.ajMapa] ? D.ajMapa : mapaAlAzar('', rnd)};
    medir(D, rnd);
    TC.log(D, `— Partida ${D.mano}: ${MAPAS[D.aj.mapa].n} —`);
    return plata(D) || modo(D) === 'practica' ? {ok: true} : arrancar(D, rnd);   // (por plata, antes ponen; la práctica se configura ahí)
  }
  // El tablero de esta partida, según cuántas fichas van: se rehace si cambió la cantidad mientras se arma (`solo`: nada más que en ese caso).
  function medir(D, rnd, solo){ const n = eqMesa(D), X = crudo(radioDe(cuantas(D), n)); if(solo && D.aj.ancho === X.ANCHO && cuantosEq(D.aj) === n) return; D.aj.ancho = X.ANCHO; if(n > 2) D.aj.n = n; else delete D.aj.n; D.aj.ter = X.alAzar(D.aj.mapa, rnd, n, D.ajObs); }
  // 🪨 Cuántos obstáculos (dueño, 2026-12-27): se elige antes de empezar; se sortean de nuevo.
  function ponerObstaculos(D, k){ if(jugando(D) && !armando(D)) return {error: 'Los obstáculos se eligen antes de empezar.'}; D.ajObs = densidad(k); if(armando(D)) medir(D); return {ok: true}; }
  function elegirMapa(D, k){
    if(k !== 'azar' && !MAPAS[k]) return mal('Ese escenario no existe.');
    if(jugando(D) && !armando(D)) return mal('La partida ya empezó.');
    D.ajMapa = k; if(armando(D) && k !== 'azar' && k !== D.aj.mapa){ D.aj.mapa = k; medir(D); }
    return {ok: true};
  }
  const silla = (D, i) => activos(D).find(s => s.id === i);
  function poner(D, i, n, rnd){
    if(!armando(D)) return mal('Ya no se puede cambiar lo que pusiste.');
    const s = silla(D, i); if(!s) return mal('No jugás esta partida.');
    if(s.total) return mal('Ya pusiste.');
    if(!plata(D)) return mal('Es amistoso: no se pone nada.');
    n = dos(D) ? monto(D) : Math.round(Number(n) || 0);
    if(n < 1) return mal('Hay que poner al menos 1.');
    if(n > s.f) return mal(`Tenés ${s.f} en la mesa.`);
    s.f -= n; s.puesto = s.total = n; D.pozo += dos(D) ? n : n * 2;
    TC.log(D, `${s.n} pone ${n}${dos(D) ? '' : '; la casa pone otro tanto'}.`);
    return faltaPlata(D) ? {ok: true} : arrancar(D, rnd);
  }
  // Un consumible que no lleve nadie de esa lista (al elegir la ficha ya viene con uno, para que nadie quede trabado; después se cambia).
  const itemLibre = (l, rnd) => { const q = Object.keys(ITEMS).filter(k => !l.some(x => x.it === k)); return q[Math.floor((rnd || Math.random)() * q.length)]; };
  // Cómo se llama el ataque: el del Summoner cambia con el bicho que lleva (el número es el mismo).
  const golpeDe = (p, bi) => p.rol === 'summoner' && {avispon: 'Abejas', lobo: 'Colmillos', sapo: 'Burbujas'}[bi] || rol(p).golpe;   // (sin bicho, Espinas; con uno, el ataque de ese bicho)
  // Una o dos fichas por jugador, contra la casa: se elige antes de arrancar.
  function porJugador(D, k){
    const t = trabada(D); if(t) return t;
    if(modo(D) !== 'casa') return mal('Acá se elige cuántos héroes van por lado.');
    if(k === 2 && !puedenDos(D)) return mal('Las clases son ocho: dos por jugador alcanza hasta cuatro jugadores.');
    D.ajPor = k === 2 ? 2 : 1; return {ok: true};
  }
  // Quién maneja cada ficha del grupo: la suya cada uno, y las del equipo se turnan, una ronda cada jugador. (Es un acuerdo de la mesa: `mover` no lo exige.)
  function maneja(D, i){
    const p = D.aj.P[i]; if(!p || p.e && !dos(D)) return ''; const a = delLado(D, p.e); if(!a.length) return '';
    if(esInv(p)) return maneja(D, p.inv);
    const suya = q => a.some(s => s.id === q.de); if(suya(p)) return p.de;
    const k = D.aj.P.filter((q, j) => q.e === p.e && !esInv(q) && !suya(q) && j < i).length;
    return a[(Math.max(1, D.aj.ronda) - 1 + k) % a.length].id;
  }
  const faltaPlata = D => plata(D) && activos(D).some(s => !s.total);
  // «Empezar la partida»: de la configuración al piedra, papel o tijera (o al dado). Los héroes se eligen al ponerlos.
  function listo(D, rnd){ return !armando(D) ? mal('La partida ya empezó.') : faltaPlata(D) ? mal(activos(D).length > 1 ? 'Falta que pongan todos.' : 'Falta poner la plata.') : arrancar(D, rnd); }
  function arrancar(D, rnd){
    if(eqMesa(D) > 2){ const x = dados(eqMesa(D), rnd), g = x.g; aUbicar(D, g, null, rnd); D.aj.dados = x; D.paso++;
      x.t.forEach((r, k) => TC.log(D, `🎲 ${k ? 'Desempate' : 'Se tira el dado'}: ${r.d.map((v, e) => v ? `${COLOR[e].ico} ${v}` : '').filter(Boolean).join(' · ')}`)); TC.log(D, `El primer héroe lo pone ${nombreE(D, g)}, que después actúa último. Se sigue en ronda.`); return {ok: true}; }   // (piedra, papel o tijera es de a dos)
    medir(D, rnd, true); const {mapa, ter} = D.aj;
    D.aj = {paso: 'ppt', mapa, ancho: D.aj.ancho, ter: ter || null, ppt: {a: '', b: '', ronda: 1}, pptUlt: null}; D.paso++;
    TC.log(D, 'Piedra, papel o tijera para ver quién pone el primer héroe.');
    return {ok: true};
  }
  // Entre más de dos, un dado de 20 cada uno (dueño, 2026-12-27: «que sea un dado… de 20»): el más alto pone el primer héroe; los que empatan arriba tiran de nuevo. `t`: cada tirada, {d: [lo de cada equipo; 0, no tiró]}. `g`: quién ganó.
  function dados(n, rnd){
    const z = rnd || Math.random, t = []; let q = losEq(n);
    while(q.length > 1 && t.length < 12){ const d = losEq(n).map(e => q.includes(e) ? 1 + Math.floor(z() * 20) : 0), m = Math.max(...d); t.push({d}); q = q.filter(e => d[e] === m); }
    return {t, g: q[0]};
  }
  const VENCE = {piedra: 'tijera', papel: 'piedra', tijera: 'papel'};
  // Por el grupo elige el primero que toca.
  function elegirPPT(D, e, j, rnd){
    if(!enPPT(D) || !VENCE[j]) return mal('Ahora no.');
    const P = D.aj.ppt, l = e ? 'b' : 'a';
    if(P.gana != null) return mal('Ya hay un ganador.');
    if(P[l]) return mal(e ? 'Ya elegiste.' : 'Tu equipo ya eligió.');
    P[l] = j; if(compu(D, 1)) P.b = Object.keys(VENCE).filter(x => x !== j)[Math.floor((rnd || Math.random)() * 2)];   // (la compu elige una de las otras dos, mitad y mitad: así nunca empatan; dueño, 2026-12-28)
    if(!P.a || !P.b) return {ok: true};
    const g = P.a === P.b ? -1 : VENCE[P.a] === P.b ? 0 : 1;
    const ult = {n: P.ronda, a: P.a, b: P.b, g}; D.paso++;
    if(g < 0){ D.aj.ppt = {a: '', b: '', ronda: P.ronda + 1}; D.aj.pptUlt = ult; TC.log(D, 'Empate: otra vez.'); return {ok: true}; }
    D.aj.pptUlt = ult; P.gana = g;
    return compu(D, 1) && g ? decidir(D, 1, eligeCompu(D, rnd || Math.random), rnd) : {ok: true};
  }
  function aUbicar(D, abre, pptUlt, rnd){
    medir(D, rnd, true); const {mapa, ter} = D.aj, n = eqMesa(D);
    D.aj = {paso: 'ubicar', ...crudo(radioDe(cuantas(D), n)).vacia(mapa, cuantas(D), abre, n), ter: ter || null, pptUlt, fg: ritmo(D.ajFuego), cj: ritmoCajas(D.ajCajas)};
  }
  // Cómo empezar (dueño, 2026-12-28): el que gana elige **una** de las dos cosas y el otro equipo, la que queda. `{p}`: pone los héroes 1º o 2º; `{m}`: juega 1º o 2º, siempre desde el que elige.
  // Lo que eligió el que ganó queda en `pptUlt.una` (p. ej. {m: 2}); con las dos, `pptUlt.que` = {p, m}, desde el que ganó. La compu elige lo que más gana, medido (2026-12-29, con la Bola en triángulo: el que juega primero gana 57 de cada 100): jugar primera y, si eso ya está decidido, poner segunda. Las fáciles, al azar.
  const una = q => { const k = q && ['p', 'm'].filter(k => q[k] != null); return k && k.length === 1 && [1, 2].includes(q[k[0]]) ? {[k[0]]: q[k[0]]} : null; };
  const eligeCompu = (D, z) => { const facil = DIFICULTADES[dificultad(D)].duda > 9, y = D.aj.pptUlt.una, k = y ? 'm' in y ? 'p' : 'm' : facil && z() < .5 ? 'p' : 'm'; return {[k]: facil ? z() < .5 ? 1 : 2 : k === 'm' ? 1 : 2}; };
  const decide = D => enPPT(D) && D.aj.ppt.gana != null ? D.aj.pptUlt.una ? 1 - D.aj.ppt.gana : D.aj.ppt.gana : -1;
  function decidir(D, e, que, rnd){
    const q = decide(D), c = una(que); if(q < 0 || !c) return mal('Ahora no.');
    if((e ? 1 : 0) !== q) return mal('Elige el otro equipo.');
    const g = D.aj.ppt.gana, y = D.aj.pptUlt.una, k = Object.keys(c)[0], dice = (e, k, v) => TC.log(D, `${nombreE(D, e)} elige ${k === 'p' ? 'poner' : 'jugar'} ${v === 1 ? 'primero' : 'segundo'}.`);
    if(!y){
      D.aj.pptUlt = {...D.aj.pptUlt, una: c}; D.paso++; dice(q, k, c[k]);
      return compu(D, 1) && !g ? decidir(D, 1, eligeCompu(D, rnd || Math.random), rnd) : {ok: true};
    }
    if(k in y) return mal('Eso ya lo eligió el otro equipo.');
    const t = {...y, [k]: 3 - c[k]};
    aUbicar(D, t.p === 1 ? g : 1 - g, {...D.aj.pptUlt, que: t}, rnd); D.aj.prim = t.m === 1 ? g : 1 - g; D.paso++; dice(q, k, c[k]);
    return {ok: true};
  }
  // De quién es el héroe que se pone: del que lo pone, hasta que tenga los suyos; después, del equipo; y si no queda lugar, del compañero al que le falta (lo pone por él).
  const falta1 = (D, e, i) => puestos(D.aj, e).filter(p => p.de === i).length < por(D, e);
  function esDe(D, e, i){
    if(e && !dos(D)) return ''; const a = delLado(D, e), q = D.aj.cada - a.length * por(D, e), s = a.find(x => x.id === i);
    if(s && falta1(D, e, i)) return i; if(puestos(D.aj, e).filter(p => !a.some(x => x.id === p.de)).length < q) return ''; return (a.find(x => falta1(D, e, x.id)) || {id: ''}).id;
  }
  // `o`: {id: la silla del que lo pone, it, da, bi}. Sin consumible elegido, va con uno de los que le rinden.
  function poneFicha(D, e, r, i, o){
    if(!ubicando(D)) return mal('Ahora no se ponen héroes.');
    if(D.aj.turno !== e) return mal(`Le toca poner ${aE(D, D.aj.turno)}.`);
    o = o || {}; const x = ubicar(D.aj, r, i, {...o, id: esDe(D, e, o.id), it: ITEMS[o.it] || !ROLES[r] ? o.it : itemDe(r, puestos(D.aj, e).map(p => p.it))}); if(x.error) return x;
    D.paso++; TC.log(D, `${quien(D, D.aj.P[D.aj.P.length - 1])} entra al tablero.`);
    if(D.aj.ronda){ D.aj.paso = 'jugar'; TC.log(D, `Ronda 1. Actúa primero ${nombreE(D, D.aj.turno)}.`); }
    if(dos(D) && eqMesa(D) > 2 && D.fase !== 'fin'){ if(ubicando(D) && !compu(D, D.aj.turno) && !delLado(D, D.aj.turno).length) return poneSola(D); if(enTablero(D)) losEq(eqMesa(D)).filter(x => !compu(D, x) && !delLado(D, x).length).forEach(x => abandona(D, x)); }   // (un equipo del que se levantaron todos: se terminan de poner solos, y al empezar quedan afuera)
    return {ok: true};
  }
  // Cambiarle el consumible a uno que ya está puesto, mientras se arma el equipo y es su turno (dueño, 2026-12-30: «en ningún momento me dio la opción de cambiar de opinión»). No gasta el turno.
  // Si lo llevaba un compañero, a él le queda `da` (o, si no vale, el que deja este).
  function cambiaItem(D, e, i, it, da){
    if(!ubicando(D) || D.aj.turno !== e) return mal('Se cambia en tu turno de poner.');
    const S = puestos(D.aj, e), p = D.aj.P[i]; if(!p || !S.includes(p) || !ITEMS[it]) return mal('Eso no se puede cambiar.');
    const y = S.find(q => q !== p && q.it === it); if(y) y.it = ITEMS[da] && da !== it && !S.some(q => q !== p && q !== y && q.it === da) ? da : p.it;
    p.it = it; return {ok: true};
  }
  function poneSola(D, rnd){
    if(!ubicando(D)) return mal('Ahora no se ponen héroes.');
    const z = rnd || Math.random, e = D.aj.turno, N = DIFICULTADES[dificultad(D)], du = compu(D, e) ? N.duda : 99, r = eligeRol(D.aj, e, du === 99 ? 999 : N.varia, z, du !== 99 && N.arma), s = delLado(D, e).find(x => falta1(D, e, x.id));
    const us = puestos(D.aj, e).map(p => p.it);
    return poneFicha(D, e, r, dondePoner(D.aj, e, r, rnd, du <= 9), {id: s && dos(D) || s && !e ? s.id : '', it: du === 99 ? itemDe(r, us, z) : N.arma ? itemPara(r, us, du, z, true) : !us.includes('antidoto') && z() < conAgua(D.aj, e) ? 'antidoto' : itemPara(r, us, du, z)});
  }
  const quien = (D, p) => `${rol(p).n} ${deE(D, p.e)}`;
  function anotar(D, ev){
    ev.forEach(x => {
      const rompio = x => x.rot || x.cj ? ` · ${['bola', 'botella'].includes(x.k) ? 'quema' : 'rompe'} ${[x.rot && (x.rot.length > 1 ? x.rot.length + ' obstáculos' : 'un obstáculo'), x.cj && (x.cj.length > 1 ? x.cj.length + ' cajitas' : 'una cajita')].filter(Boolean).join(' y ')}` : '';
      const saca = y => `${rol(D.aj.P[y.i]).n} ${y.d > 0 ? '−' + y.d : '+' + -y.d}`;   // (se arma adentro del renglón: en el sitio propio, el renglón se escribe en los dos idiomas)
      const cae = o => { o.filter(y => y.ojo).forEach(y => TC.log(D, `🧿 El Amuleto protege al ${rol(D.aj.P[y.i]).n}: no le hace nada.`)); o.filter(y => y.tit).forEach(y => TC.log(D, `✨ ${rol(D.aj.P[y.i]).n} está titilando: no le hace nada.`)); cae0(o); }, cae0 = o => o.filter(y => y.m && !ev.some(z => z.t === 'ankh' && z.p === y.i)).forEach(y => TC.log(D, quieta(D.aj.P[y.i]) ? '🥜 Se rompe la Wallnut.' : `🪦 Cae: ${quien(D, D.aj.P[y.i])}.`));
      if(x.t === 'mov' && x.carga) TC.log(D, `${quien(D, D.aj.P[x.p])}: Embestida, sin pegarle a nadie${rompio(x)}.`);
      if(x.t === 'pasa') TC.log(D, `⏩ Pasa ${quien(D, D.aj.P[x.p])}.`);
      if(x.t === 'ankh') TC.log(D, `☥ ${quien(D, D.aj.P[x.p])} caía, y el Ankh lo deja con ${x.d}.`);
      if(x.t === 'queda' && x.c != null) TC.log(D, `🎁 ${quien(D, D.aj.P[x.p])} ${x.tira ? 'se lleva el de la cajita, y el que tenía cae al lado' : 'se queda con el que tenía y deja la cajita'}.`);
      if(x.t === 'queda' && x.igual) TC.log(D, `🎁 ${quien(D, D.aj.P[x.p])} mira la cajita y la deja donde estaba.`);
      if(x.t === 'sombra') TC.log(D, '🎁 Se ve una sombra en el piso: la ronda que viene cae una cajita.');
      if(x.t === 'cae') TC.log(D, '🎁 ¡Cae una cajita en paracaídas!');
      if(x.t === 'caja' && x.mala){ TC.log(D, `💥 ${quien(D, D.aj.P[x.p])} abre la cajita… ¡y era una trampa! · −${CAJA_D}.`); cae(x.ob); }
      else if(x.t === 'caja') TC.log(D, `🎁 ${quien(D, D.aj.P[x.p])} abre la cajita: ${x.d != null ? 'el consumible es para su Summoner' : 'se lleva un consumible'}.`);
      if(x.t === 'choca') TC.log(D, `💥 ${quien(D, D.aj.P[x.p])} se choca con ${rol(D.aj.P[x.b]).n} en sigilo: ¡lo descubre!`);
      if(x.t === 'cepo'){ TC.log(D, `🪤 ${quien(D, D.aj.P[x.p])} pisa un cepo ${deE(D, x.e)} ${x.arr ? 'y en su próximo turno no se mueve' : 'y pierde el turno'}.`); cae(x.ob); }
      if(x.t === 'item' && x.k === 'gancho' && x.b >= 0 && x.trae !== undefined) TC.log(D, x.cap ? `🪝 ${quien(D, D.aj.P[x.p])} tira el Gancho… ¡y engancha al ${rol(D.aj.P[x.b]).n}, que estaba en sigilo!` : `🪝 ${quien(D, D.aj.P[x.p])} tira el Gancho y trae al ${rol(D.aj.P[x.b]).n}.`);
      else if(x.t === 'item' && x.k !== 'cepo'){ const I = ITEMS[x.k], a = x.ob.filter(y => y.d); TC.log(D, `${I.ico} ${quien(D, D.aj.P[x.p])} usa ${I.n}${x.k === 'revive' ? ` y levanta al ${rol(D.aj.P[x.b]).n}` : ''}${['antidoto', 'ojo'].includes(x.k) && x.b !== x.p ? ` en el ${rol(D.aj.P[x.b]).n}` : ''}${x.ob[0] && x.ob[0].saca ? ` y le rompe ${x.ob[0].saca.map(k => ({esc: 'el escudo', ojo: 'el amuleto', cue: 'el cuerno'})[k]).join(' y ')}` : ''}${a.length ? ` · ${a.map(saca).join(', ')}` : ''}${rompio(x)}${x.k === 'bomba' && !x.ob.length && !x.rot && !x.cj ? ' · no agarra nada' : ''}.`); cae(x.ob); }
      if(x.t === 'pum'){ const a = x.ob.filter(y => y.d); TC.log(D, a.length ? `🐝 El avispón explota al caer · ${a.map(saca).join(', ')}.` : '🐝 El avispón explota al caer.'); cae(x.ob); }
      if(x.t === 'seva') TC.log(D, `${rol(D.aj.P[x.p]).ico} Se va ${rol(D.aj.P[x.p]).n === 'Wallnut' ? 'la Wallnut' : 'el ' + rol(D.aj.P[x.p]).n.toLowerCase()} del Summoner.`);
      if(x.t === 'ronda' && x.rot) TC.log(D, `🔥 El incendio quema ${x.rot.length > 1 ? x.rot.length + ' obstáculos' : 'un obstáculo'}.`);
      if(x.t === 'ronda' && x.quema) TC.log(D, '🔥 El fuego se come una cajita.');
      if(x.t === 'ronda'){ TC.log(D, `Ronda ${x.n}.${x.fuego ? ` 🔥 ${x.fuego > limite(D.aj, x.n - 1) ? (x.fuego > 1 ? 'El fuego avanza.' : 'Se prende fuego el borde.') : 'El fuego sigue.'}` : ''}`); cae(x.ven); if(x.borde.length) TC.log(D, `🔥 Se quema: ${x.borde.map(y => `${rol(D.aj.P[y.i]).n} −${y.d}`).join(', ')}.`); cae(x.borde); }
      if(x.t !== 'hab') return;
      const p = D.aj.P[x.p], s0 = rol(p).sk.find(y => y.t === x.k), sn = () => s0.t === 'invocar' && x.n >= 0 ? rol(D.aj.P[x.n]).n : s0.n, a = x.ob.filter(y => y.d);
      TC.log(D, `${quien(D, p)}${s0 && s0.t === 'invocar' ? ' invoca al ' + sn().toLowerCase() : ': ' + (s0 ? sn() : golpeDe(p, biDe(D.aj, x.p)))}${x.crit ? ' (¡crítico!)' : x.manada ? ' (¡en manada!)' : ''}${x.ob[0] && x.ob[0].sana ? ` · le saca ${x.ob[0].sana.map(k => ({ven: 'el veneno', raiz: 'las raíces', mal: 'la maldición', prov: 'la provocación'})[k]).join(', ').replace(/, ([^,]*)$/, ' y $1')}` : ''}${x.trae != null ? ` · trae al ${rol(D.aj.P[x.b]).n}` : ''}${x.emp != null || x.cho != null ? ` · empuja al ${rol(D.aj.P[x.b]).n}` : ''}${x.cho === 'algo' ? ', que choca' : x.cho != null ? `, que choca con ${rol(D.aj.P[x.cho]).n}` : ''}${x.pv ? ` · provoca al ${x.pv.map(y => rol(D.aj.P[y]).n).join(' y al ')}` : ''}${a.length ? ` · ${a.map(saca).join(', ')}` : ''}${['bola', 'provocar'].includes(x.k) && !x.ob.length ? ' · no agarra a nadie' : ''}${x.des ? ' · ¡estaba en sigilo!' : ''}${rompio(x)}.`); cae(x.ob);
    });
  }
  function terminar(D, r){
    if(r.error) return r;
    if(r.sigue && D.aj.tarde === D.paso) D.aj.tarde++;   // (usar un consumible, moverse, actuar antes de moverse, o que falte el bicho, no termina el turno: el incendio no se adelanta dos veces)
    D.paso++; anotar(D, r.ev); if(D.aj.vuelve === D.aj.ult.n && gana(D.aj) < 0) TC.log(D, `🔄 Ya jugaron todos los héroes ${deE(D, D.aj.turno)}: vuelven a jugar, hasta que termine la ronda.`);
    const g = gana(D.aj), n = cuantosEq(D.aj);
    if(n > 2){ const pie = enPie(D.aj), ya = D.aj.fuera || [], cae = losEq(n).filter(e => !pie.includes(e) && !ya.includes(e)); if(cae.length){ D.aj.fuera = ya.concat(cae); cae.forEach(e => TC.log(D, `☠️ Queda afuera ${nombreE(D, e)}.${g < 0 ? ` Siguen ${pie.length}.` : ''}`)); } }   // (`fuera`: en qué orden fueron quedando afuera)
    if(g >= 0) cerrar(D, g);
    return {ok: true};
  }
  const SEGUNDOS = [15, 20, 30, 45, 60, 90], segundos = D => SEGUNDOS.includes(D.ajSeg) ? D.ajSeg : TURNO_S;
  // Las que pueden jugar ahora en la mesa. En el grupo, **nadie repite hasta que todos hayan jugado una ficha** (dueño, 2026-12-26); dentro de eso eligen ellos quién va. Se cuenta por quién maneja cada una
  // (dos fichas por jugador, o la propia y la del equipo). La que recibió un Envión puede jugar siempre, y no frena a nadie. El tabernero, solo, no tiene ese límite (medido: el grupo gana unas 48 de cada 100).
  function pueden(D){
    const G = D.aj, l = libres(G, G.turno); if(G.turno && !dos(D) || G.sigue >= 0) return l;
    const n = {}; G.P.forEach((p, i) => { if(p.e === G.turno && !esInv(p) && (p.jugo || p.env)){ const q = maneja(D, i); n[q] = (n[q] || 0) + 1; } });
    const de = i => n[maneja(D, i)] || 0, m = Math.min(...l.filter(i => !G.P[i].env && !esInv(G.P[i])).map(de)), va = i => G.P[i].env || de(i) === m; if(G.hecho || G.debe) return l; return l.filter(i => va(esInv(G.P[i]) ? G.P[i].inv : i));   // (el bicho, si puede su Summoner)
  }
  // A quiénes les toca, sin repetir: ids de silla.
  const leToca = D => { const l = pueden(D), h = l.filter(i => !esInv(D.aj.P[i])); return [...new Set((h.length ? h : l).map(i => maneja(D, i)))]; };
  const repite = (D, i) => libres(D.aj, D.aj.turno).includes(i) && !pueden(D).includes(i);
  const mover = (D, e, j) => !enTablero(D) ? mal('No hay una partida en juego.') : D.aj.turno !== e ? mal('No es el turno de tu equipo.') : repite(D, j.i) ? mal('Nadie repite hasta que todos hayan jugado un héroe.') : terminar(D, jugar(D.aj, j));
  // Sin incendio tampoco hay reloj (dueño, 2026-12-26: «apagá los dos juntos»). Lo que eligió el GM queda guardado (`ajReloj`): al prender el fuego, vuelve.
  const conReloj = D => !!D.ajReloj && ritmo(D.ajFuego) !== 'no';
  // Se acabó el tiempo: el incendio se adelanta una ronda, una sola vez por turno (`aj.tarde`: el paso en el que ya pasó). No toca `paso`: el que está pensando no pierde lo que tiene elegido.
  // Poner un héroe es elegirlo, equiparlo y ubicarlo: el doble de tiempo.
  const plazo = D => segundos(D) * (ubicando(D) ? 2 : 1);
  function tiempo(D){
    if(!ubicando(D) && !enTablero(D)) return mal('No hay una partida en juego.');
    if(D.aj.tarde === D.paso) return mal('Ya se adelantó en este turno.');
    if(ritmo(D.aj.fg) === 'no') return mal('Sin incendio no hay reloj.');
    D.aj.tarde = D.paso; D.aj.apuro = (D.aj.apuro || 0) + 1; TC.log(D, `⏱ Se acabó el tiempo ${deE(D, D.aj.turno)}: 🔥 el incendio se adelanta una ronda.`);
    return {ok: true};
  }
  const saltear = (D, rnd) => ubicando(D) ? poneSola(D, rnd) : !enTablero(D) ? mal('No hay una partida en juego.') : terminar(D, pasar(D.aj, pueden(D)));
  // La plata. Contra la casa: si gana el grupo, cada uno recobra lo suyo y otro tanto. Entre jugadores la casa no pone nada: los que ganan recobran lo suyo y se reparten lo de los que perdieron
  // (si no da justo, la moneda que sobra es del que se sentó antes). Amistoso: no hay nada que pagar.
  function cerrar(D, g){
    const ps = juegan(D).filter(s => s.total), em = esEmpate({gana: g, n: D.aj.n}), gan = juegan(D).filter(s => lado(D, s) === g && !em);
    D.ajMapa = mapaAlAzar(D.aj.mapa); D.aj.paso = 'fin'; D.aj.gana = g; D.fase = 'fin'; D.liquidada = !plata(D); D.pozoFin = D.pozo; D.pozo = 0; D.paso++; D.premios = [];
    if(em) ps.forEach(s => { s.f += s.total; });
    else if(dos(D)){ const w = ps.filter(s => lado(D, s) === g), l = ps.filter(s => lado(D, s) !== g).reduce((n, s) => n + s.total, 0); w.forEach((s, k) => { const x = Math.floor(l / w.length) + (k < l % w.length ? 1 : 0); s.f += s.total + x; D.premios.push({id: s.id, gana: x}); }); }
    else if(g === 0) ps.forEach(s => { s.f += s.total * 2; D.premios.push({id: s.id, gana: s.total}); });
    D.ganan = gan.map(s => D.sillas.indexOf(s));
    TC.log(D, em ? `🤝 Empate${plata(D) ? ': cada uno recupera lo que puso' : ''}.` : dos(D) || !plata(D) ? `${modo(D) === 'casa' && g ? '🍺' : '🏆'} Gana ${modo(D) === 'casa' && g ? 'la casa' : nombreE(D, g)}${D.premios.length ? ': ' + D.premios.map(p => `${nombre(D, p.id)} +${p.gana}`).join(', ') : ''}.` : g === 0 ? '🏆 Gana el grupo: cada uno recupera lo suyo y se lleva otro tanto.' : '🍺 Gana la casa: pierden lo que pusieron.');
  }
  function rendirse(D, e){ if(!jugando(D) || armando(D)) return mal('No hay una partida en juego.'); e = e ? 1 : 0; TC.log(D, `🏳️ Se rinde ${nombreE(D, e)}.`); cerrar(D, cuantosEq(D.aj) > 2 ? masFuerte(D.aj, e) : 1 - e); return {ok: true}; }
  // Entre varios, si uno se rinde gana el que venía mejor.
  const masFuerte = (G, e) => { const l = (G.P ? enPie(G) : losEq(cuantosEq(G))).filter(x => x !== e), v = x => (G.P || []).reduce((s, p) => s + (p.e === x && viva(p) && !esInv(p) ? 7 + p.v : 0), 0); return l.sort((a, b) => v(b) - v(a) || a - b)[0]; };
  // Antes de empezar se va con lo suyo; después, lo que puso sigue en juego y sus fichas las mueven los demás.
  function levantar(D, i){
    const s = D.sillas.find(x => x.id === i); if(!s) return mal('No está sentado.');
    if(!jugando(D) || !s.juega) return TC.levantar(D, i);
    if(armando(D)){
      D.pozo -= dos(D) ? s.total : s.total * 2; D.sillas = D.sillas.filter(x => x !== s);
      TC.log(D, `${s.n} se levanta de la mesa.`);
      return revisarArmado(D);
    }
    if(modo(D) === 'equipos' && (D.ajCp || []).length && activos(D).every(x => x === s)){ TC.log(D, `${s.n} se levanta: no queda nadie jugando.`); D.sillas = D.sillas.filter(x => x !== s && !x.sale); Object.assign(D, {fase: 'espera', liquidada: true, aj: null, paso: D.paso + 1}); return {ok: true}; }   // (quedaban solo compus)
    s.sale = true; TC.log(D, `${s.n} se levanta${s.total ? ': lo que puso sigue en juego' : ''}.`);
    if(eqMesa(D) > 2){ const e = lado(D, s); if(!delLado(D, e).length){ if(ubicando(D) && D.aj.turno === e) return poneSola(D); if(enTablero(D)) abandona(D, e); } return {ok: true}; }   // (entre varios, los demás siguen)
    if(!delLado(D, lado(D, s)).length){ TC.log(D, dos(D) ? 'No queda nadie de su lado.' : 'No queda nadie del grupo en la mesa.'); cerrar(D, 1 - lado(D, s)); }
    return {ok: true};
  }
  // Un equipo se va en plena partida (entre más de dos): caen sus héroes y siguen los otros.
  function abandona(D, e){ if(!enTablero(D) || !enPie(D.aj).includes(e)) return; TC.log(D, `🏳️ No queda nadie jugando en ${nombreE(D, e)}.`); terminar(D, retira(D.aj, e)); }
  // Se fue uno mientras ponían la plata: si un lado queda vacío, se vuelve al principio; si los que quedan ya pusieron, arranca.
  function revisarArmado(D){
    if((dos(D) ? losEq(eqMesa(D)) : [0]).some(e => !delLado(D, e).length)){ activos(D).forEach(s => { s.f += s.total; s.total = s.puesto = 0; s.juega = false; }); D.fase = 'espera'; D.liquidada = true; D.aj = null; D.pozo = 0; return {ok: true}; }
    return faltaPlata(D) || !plata(D) ? {ok: true} : arrancar(D);
  }
  // Apurar (el tabernero, o el que abrió la mesa): los que no pusieron plata no juegan, y arranca.
  function apurar(D, rnd){
    if(!armando(D)) return mal('Ahora no.');
    if(plata(D) && (dos(D) ? losEq(eqMesa(D)) : [0]).some(e => !delLado(D, e).some(s => s.total))) return mal(dos(D) ? eqMesa(D) > 2 ? 'Hay un equipo en el que todavía no puso nadie.' : 'Todavía no puso nadie de uno de los lados.' : 'Todavía no puso nadie.');
    if(plata(D)) activos(D).filter(s => !s.total).forEach(s => { s.juega = false; TC.log(D, `${s.n} no juega esta partida.`); });
    return arrancar(D, rnd);
  }
  // Una partida empezada antes de agrandar el tablero (2026-12-26): las casillas ya no son las mismas. Se corta y cada uno recupera lo que puso; si ya había terminado, se dejan de mostrar las fichas.
  const vieja = D => !!(D && D.aj && D.aj.P && (D.aj.ancho !== ANCHO || D.aj.paso === 'ubicar' && !D.aj.cada || D.aj.P.some(p => [p.it, p.uso].some(k => k && !ITEMS[k]))));   // (o con un consumible que ya no está, o de cuando los héroes se elegían antes)
  function alDia(D){
    if(!vieja(D)) return false;
    if(!jugando(D)){ D.aj.P = []; D.aj.ancho = ANCHO; return true; }
    D.sillas.forEach(s => { s.f += s.total || 0; s.total = s.puesto = 0; }); Object.assign(D, {aj: null, pozo: 0, fase: 'espera', liquidada: true, paso: D.paso + 1});
    return true;
  }
  // 🎵 Qué música va: {t: 'menu' | 'pelea' | 'fuego' | '', nivel}. La pelea sube de nivel con las rondas y los caídos (dueño, 2026-12-26: «que pueda cambiar o intensificarse a medida que avanza»).
  function musica(D){
    if(!es(D) || D.fase === 'fin') return {t: '', nivel: 0};
    if(!jugando(D) || armando(D)) return {t: 'menu', nivel: 0, mapa: D.aj && D.aj.mapa || ''};
    const G = D.aj; if(!enTablero(D)) return {t: 'pelea', nivel: 1, mapa: G.mapa};
    if(limite(G, G.ronda) > 0) return {t: 'fuego', nivel: 0, mapa: G.mapa};
    const f = G.P.filter(p => !esInv(p)), c = f.filter(p => !viva(p)).length, solo = losEq(cuantosEq(G)).some(e => f.filter(p => p.e === e && viva(p)).length === 1);
    return {t: 'pelea', nivel: c * 3 >= f.length || c && solo ? 3 : c || G.ronda >= 3 ? 2 : 1, mapa: G.mapa};
  }
  return {biDe, queBicho, peligro, suBicho, nuevo, sigiloPrimero, yaUso, cambiaItem, compu, hayCompu, vacios, NUEZ, mapaAlAzar, sinCajas, cajasDe, cajasCerca, icoDe, objetos, arde, giros, dados, retira, eqMesa, cuantosEq, enPie, esEmpate, CLAVE, COLOR, EQMAX, TOPE, rincon, nuevaDe, oculto, faltaFuego, CAJAS, ritmoCajas, conCajas, ponerCajas, OBSTACULOS, densidad, ponerObstaculos, tocaCaja, caja, destino, quedarse, bueno, rinde, itemPara, conAgua, buenos, itemDe, itemAlAzar, heroeAlAzar, eligeRol, puestos, esDe, falta1, faltaPlata, plazo, vacia, maxFichas, DIFICULTADES, dificultad, pensar, conReloj, FUEGOS, ritmo, ponerFuego, MODOS, modo, dos, plata, monto, lado, delLado, minFichas, nombreE, deE, aE, sentar, configurar, cambiarLado, volver, musica, golpeDe, pisaCaido, quedaCaido, cadaver, CADAVER, ITEMS, enfermo, usos, usar, sucio, escondido, itemLibre, BICHOS, bichoDe, skDe, por, puedenDos, porJugador, SEGUNDOS, segundos, TIPOS, INVOCA, esInv, quieta, invocada, quedan, bichos, vieja, alDia, MIN, TURNO_S, CRITICO, BORDE, ROLES, MAPAS, CEL, RAD, ANCHO, F, W, id, espejo, dist, linea, ve, anillo, zona, xy, dondePoner, ubicar, fuego, limite, terreno, alAzar, obstaculos: T, viva, nueva, ficha, pasos, camino, saltos, opciones, efecto, jugar, pasar, gana, libres, sugerir,
    es, jugando, armando, enTablero, ubicando, enPPT, elegirPPT, decide, decidir, poneFicha, poneSola, juegan, activos, cuantas, mesaNueva, puedeEmpezar, nuevaMano, elegirMapa, poner, delEquipo, maneja, listo, pueden, leToca, repite, mover, tiempo, saltear, rendirse, levantar, apurar};
};
  return para(CHICO);
})();
if(typeof module !== 'undefined') module.exports = Ajedrez;
