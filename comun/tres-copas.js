/* =========================================================
   🍺 TRES COPAS — las reglas del minijuego de la taberna, puras (2026-12-18)
   Sin pantalla ni Firebase: reciben la mesa (`D`, lo que se guarda en `datos` del momento tipo 'taberna') y la cambian.
   Las usa taberna/taberna.js; probadas en comun/pruebas.html. Diseño: docs/minijuego-tres-copas.md (con las avivadas: espiar y volver a tirar).

   - Entrada (`ante`) cada uno; el tabernero se guarda `casa` (1) del pozo.
   - Tres copas: d20 escondido → ronda de apuestas → d12 escondido → ronda → d6 a la vista → última ronda.
   - «Invita la casa»: un dado en su máximo se vuelve a tirar y se suma (`x[k]`, la segunda tirada aparte).
   - Gana la suma más alta. Quien va con todo con menos solo gana, de cada uno, hasta lo que puso él (pozos aparte).
   - Parroquianos (`tipo: 'parro'`): juegan solos con su personalidad. Tope del dueño: en una mano no ponen (entrada incluida) más que
     lo que tenía al empezarla el jugador más pobre de la mesa.
   - `rnd` es una función que devuelve [0, 1) (Math.random si no se pasa): las pruebas pasan una fija.
   ========================================================= */
const TresCopas = (() => {
  const CARAS = [20, 12, 6];
  const COPA = ['Primera copa', 'Segunda copa', 'Tercera copa'];
  const DADO = ['d20', 'd12', 'd6'];
  const CASA = 1;
  const MAX_SILLAS = 6, maxSillas = D => D && D.juego === 'ajedrez' ? 8 : MAX_SILLAS;   // (en el ajedrez, hasta ocho equipos: dueño, 2026-12-29)
  const LOG_MAX = 40;
  // Lo que se espera de cada dado contando «invita la casa» (promedio + promedio / caras).
  const ESPERADO = CARAS.map(c => (c + 1) / 2 * (1 + 1 / c));

  const azar = (a, rnd) => a[Math.floor((rnd || Math.random)() * a.length)];
  const tir = (n, rnd) => 1 + Math.floor((rnd || Math.random)() * n);

  // 🎭 Las personalidades de los parroquianos. `tic`: lo que dice según cómo viene ('bien' | 'mal'); `mienteTic`: dice lo contrario;
  // `ticAzar`: no tiene nada que ver con su mano.
  const PERSONAS = {
    // (auditoría del dueño, 2026-12-20: sube siempre la mitad de la entrada; avivadas, ver `chanceMana`; nunca roba del pozo)
    prudente: {nombre: 'El Prudente', icono: '🧐', actitud: 'Juega con cuidado: arriesga poco y no le gusta perder. Cuando sube, algo tiene. Lo que deja ver suele ser cierto.', desc: 'Juega seguro. Si viene peor que el mejor rival y le toca poner, se retira. Sube poco (siempre la mitad de la entrada) y solo si viene muy bien: si sube, ojo. Lo que deja ver y lo que dice es verdad. Pocas avivadas, y nunca roba del pozo.',
      tic: {bien: ['{n} se acomoda en la silla, sin apuro.', '{n} deja de golpetear la mesa.', '{n} acomoda sus monedas en pilas prolijas.', '{n} pide un vaso de agua y se lo toma despacio.',
          '{n}: «Vamos despacito.»', '{n}: «No hay apuro.»', '{n}: «Esta la podemos pelear.»', '{n}: «Pongo poquito, por las dudas.»', '{n}: «Paso a paso se llega lejos.»', '{n}: «De a uno come la gallina y se llena.»'],
        mal: ['{n} mira la puerta.', '{n} calcula en voz baja cuánto lleva perdido.', '{n} se abrocha el saco, como para irse.',
          '{n}: «Mejor no hacerse ilusiones.»', '{n}: «Hoy no es mi noche.»', '{n}: «Con esto no se va a ningún lado.»', '{n}: «Hay que saber retirarse a tiempo.»', '{n}: «Lo que se pierde no vuelve, decía mi abuela.»']}},
    // (auditoría del dueño, 2026-12-20: sube siempre una entrada entera; se retira solo si le piden más de media entrada; prefiere espiar)
    bocon: {nombre: 'El Bocón', icono: '🗣', actitud: 'Habla de más y le cuesta guardarse lo que sabe, propio o ajeno. Cuando le va bien, se le nota y se agranda.', desc: 'Habla de más y lo que dice es verdad; lo que espía, lo grita. Si viene bien, sube una entrada entera. Casi nunca se retira: solo si viene muy mal y le piden más de media entrada. En las avivadas prefiere espiar, para después contarlo.',
      tic: {bien: ['{n}: «¡Estas sí son tiradas, gurises!»', '{n} se ríe fuerte y pide otra ronda para todos.', '{n}: «¡Vayan juntando para pagarme!»', '{n} le guiña el ojo a toda la mesa.',
          '{n}: «¡Tabernero, prepará la bolsa que me la llevo!»', '{n}: «¡Ni se gasten, gurises!»'],
        mal: ['{n}: «Bah, la suerte es para los giles».', '{n} putea bajito a sus dados.', '{n}: «¿Quién mezcló estos dados, el tabernero?»', '{n}: «Esto no es justo, che.»', '{n} se queja en voz alta de su suerte.', '{n}: «¡Estos dados están meados por los gauchos!»']}},
    // 🦊 El Astuto (antes «El Ventajero»; auditoría del dueño, 2026-12-20). La clave interna sigue siendo `ventajera`.
    // `mienteTic`: la chance de que lo que deja ver sea al revés de lo que tiene («la mayoría invertidas, pero cada tanto las correctas»).
    ventajera: {nombre: 'El Astuto', icono: '🦊', actitud: 'Juega fino y sabe disimular: lo que muestra puede ser al revés de lo que tiene, y a veces apuesta como si tuviera más. Le gustan las avivadas.', desc: 'Es el que mejor juega. Lo que deja ver casi siempre es al revés de lo que tiene, pero cada tanto es verdad, para que no le saquen la ficha. Una de cada cinco veces juega como si tuviera mucho más (chamulla). Si viene bien, sube según lo bien que viene, entre una y dos entradas. Es el que más avivadas hace y, cuando roba, roba fuerte: entre media y una entrada.', mienteTic: 0.7,
      tic: {bien: ['{n} sonríe de costado.', '{n} juega con una moneda entre los dedos.', '{n} se acomoda el sombrero sin mirar a nadie.', '{n} mira a cada uno a los ojos, tranquilo.', '{n}: «Linda noche para ganar.»', '{n}: «Yo no me apuro, che.»'],
        mal: ['{n} frunce el ceño y mira sus copas.', '{n} tamborilea con los dedos, sin parar.', '{n} se rasca la nuca.', '{n} pide una copa y no la toca.', '{n} suspira, apenas.', '{n}: «Hoy no es mi noche…»', '{n}: «Estos dados me quedan grandes.»']}},
    timbero: {nombre: 'El Timbero', icono: '🎰', actitud: 'Le cuesta soltar una mano y, cuando viene de racha, se agranda. Lo que deja ver suele ser cierto.', desc: 'No se sabe retirar: casi siempre iguala, y nunca se va de la mesa por su cuenta. Sube si viene aunque sea un poco mejor, y cuantas más manos seguidas gana, más sube y más se arriesga. Lo que deja ver es verdad. De lo que espía, solo usa las buenas noticias. Hace bastantes avivadas (25 de cada 100 turnos) y le gusta robar del pozo.',
      tic: {bien: ['{n} se frota las manos.', '{n}: «¡Hoy estoy de racha!»', '{n}: «La última y me voy.»', '{n}: «¡Hoy vine cargadísimo!»'],
        mal: ['{n}: «Ya va a dar vuelta…»', '{n}: «Ya sale, ya sale…»', '{n}: «No me voy a retirar ahora: pierdo todo lo que puse.»', '{n} besa sus dados.', '{n} prende un cigarro con otro.', '{n} se come las uñas.', '{n} no deja de mover la pierna.', '{n} cuenta sus monedas una y otra vez.']}},
    borracho: {nombre: 'El Borracho', icono: '🍺', actitud: 'Mira sus dados, pero ve doble: se entusiasma de más y le cuesta soltar una mano. Cuanto más avanza la noche, peor ve.', desc: 'Mira sus dados, pero ve doble: juega según cómo CREE que viene, con un error que crece con cada mano de la noche. Cuando se cree ganador, sube al azar (de un poco a casi dos entradas) y se agranda. Le cuesta retirarse: solo si se ve muy mal, y no siempre. Lo que deja ver es lo que él cree, no lo que tiene. Hace muchas avivadas (35 de cada 100 turnos), y lo que espía a veces se le escapa en voz alta. Ya tarde en la noche, a veces se va a dormir.', veDoble: true,
      tic: {bien: ['{n} abraza al de al lado.', '{n} brinda con nadie.', '{n}: «¡Esta es mía, hip!»', '{n} confunde al de al lado con un primo y le promete la mitad del pozo.', '{n}: «¡Yo pago la próxima vuelta!»', '{n}: «¡Los quiero a todos, eh! ¡A todos!»'],
        mal: ['{n} mira su jarra vacía con tristeza.', '{n}: «Hip… ¿quién me cambió los dados?»', '{n} se pone sentimental y habla de su madre.', '{n} le habla a su jarra.', '{n}: «Estos dados se mueven solos…»', '{n}: «Yo estoy bien, eh. Los dados están borrachos.»']}},
    loco: {nombre: 'El Loco', icono: '🌀', actitud: 'No hay forma de saber qué va a hacer: ni él lo sabe. Sube, se retira o hace una avivada porque sí, y en cualquier momento se levanta y se va.', desc: 'Juega al azar puro, sin mirar sus dados. De entrada pone cualquier cosa, de un quinto a tres entradas. En cada ronda: se retira 14 de cada 100 veces (aunque pueda pasar gratis), sube 32 (de un quinto de entrada a tres entradas), va con todo 8, y el resto iguala. Hace avivadas 35 de cada 100 veces, de cualquier tipo. Lo que dice y hace no tiene nada que ver con sus dados. Se puede ir de la mesa sin motivo: 20 de cada 100 veces que termina un pozo.', ticAzar: true,
      tic: {bien: ['{n}: «¡Las monedas me hablan!»', '{n} le pregunta la hora a una silla.', '{n} apuesta un botón y después se arrepiente.', '{n}: «¡Que siga la fiesta de los dados!»', '{n} se pone la jarra de sombrero.'], mal: ['{n}: «Los dados están en mi contra desde el martes.»', '{n} le pide perdón al d20.', '{n}: «¿Y si jugamos a otra cosa?»', '{n} discute con alguien que no está.', '{n} se tapa los ojos: «Si no lo veo, no pasó.»']}},
    rico: {nombre: 'El Rico aburrido', icono: '💎', actitud: 'Le sobra la plata y se aburre: apuesta fuerte por diversión y no se le mueve un pelo. Cuanto más se aburre, más apuesta. Es orgulloso: si pierde mucho, se ofende y se va; y si la mesa no lo entretiene, también.', desc: 'Le sobra la plata. De entrada pone el doble de la mano anterior. Sube fuerte (de una a dos entradas y media) 30 de cada 100 turnos, y 10 más por cada turno seguido que pasa sin subir, hasta 90: cuanto más se aburre, más sube. Si sus dados vienen flojos y hay que poner algo, se retira la mitad de las veces. Si alguien lo quiso espiar, se ofende y sube fuerte por orgullo. Sus gestos salen al azar: no hay forma de leerle la cara. Hace avivadas 10 de cada 100 turnos. Se va de la mesa aburrido desde la mano 5 (15 de cada 100) u ofendido si le queda menos de la mitad de lo que trajo (30 de cada 100).', ticAzar: true,
      tic: {bien: ['{n} bosteza.', '{n} mira su reloj, con fastidio.', '{n} se mira las uñas.', '{n} le deja una moneda de propina al tabernero.'], mal: ['{n} bosteza.', '{n} pide que le cambien el vino.', '{n}: «¿Siempre es tan lento esto?»', '{n} pregunta si no hay un lugar más fino.', '{n} hace girar un anillo de oro.']}},
  };
  // Gestos y frases que puede tener cualquier personalidad (dueño, 2026-12-20): salen 1 de cada 4 veces que un parroquiano dice o hace algo,
  // con las mismas reglas de su personalidad (el Ventajero al revés; el Borracho y el Rico, al azar).
  const TIC_COMUN = {
    bien: ['{n} se tira para atrás en la silla.', '{n} tararea bajito.', '{n}: «¿Y? ¿Quién pone?»', '{n} se acomoda las mangas.', '{n} mira el pozo y se relame.', '{n} se sirve otro trago, contento.',
      '{n}: «Estos dados me gustan.»', '{n}: «Vamos que se puede.»'],
    mal: ['{n} mira sus copas dos veces.', '{n}: «Mmm…»', '{n} chasquea la lengua.', '{n} se queda callado un rato largo.', '{n} se seca la frente.', '{n}: «Uf…»', '{n}: «Qué mala leche.»'],
  };
  // 🤏 Gestos sueltos, también fuera de su turno (dueño, 2026-12-20): sin palabras, cada tanto según la personalidad. Unos la delatan
  // («claro»), otros dan una pista («indicio») y otros los haría cualquiera («neutro»). Cada uno: [texto, dibujito, movimiento].
  // `cada`: cada cuántos segundos hace uno, más o menos.
  const GESTOS_LIBRES = {
    prudente: {cada: 40,
      claro: [['{n} alinea sus monedas en pilas exactas.', '🪙', 'lento'], ['{n} repasa unas cuentas en una libretita.', '📒', 'lento'], ['{n} limpia el borde de su copa con la servilleta.', '🧻', 'lento'], ['{n} aparta una moneda «para la vuelta» y no la toca.', '🪙', 'lento']],
      indicio: [['{n} mira de reojo cuánto le queda.', '👀', 'lento'], ['{n} toma un sorbito de agua.', '💧', 'lento'], ['{n} se queda quieto, con las manos juntas.', '🤲', 'lento'], ['{n} vuelve a leer el cartel de las reglas de la pared.', '📜', 'lento']]},
    bocon: {cada: 16,
      claro: [['{n} le cuenta un chiste a toda la mesa, a los gritos.', '😆', 'salta'], ['{n} saluda a los gritos a alguien de la barra.', '👋', 'salta'], ['{n} golpea la mesa muerto de risa.', '🤣', 'salta'], ['{n} cuenta a los gritos cómo ganó anoche.', '📣', 'salta']],
      indicio: [['{n} silba fuerte.', '😗', 'salta'], ['{n} le habla al oído a {vecino}.', '🗣', 'salta'], ['{n} aplaude solo.', '👏', 'salta'], ['{n} se ríe tan fuerte que se ahoga con la cerveza.', '🍺', 'tiembla']]},
    ventajera: {cada: 28,
      claro: [['{n} hace desaparecer una moneda entre los dedos.', '🪄', 'lento'], ['{n} mira las manos de los demás, una por una.', '👁', 'lento'], ['{n} se acomoda algo en la manga.', '🃏', 'lento']],
      indicio: [['{n} cuenta las monedas del pozo con la mirada.', '👀', 'lento'], ['{n} se baja el ala del sombrero.', '🎩', 'lento'], ['{n} observa al tabernero un rato largo.', '🧐', 'lento']]},
    timbero: {cada: 20,
      claro: [['{n} cuenta sus monedas una y otra vez.', '🪙', 'tiembla'], ['{n} besa un amuleto.', '🍀', 'salta'], ['{n} mira el pozo sin pestañear.', '🤑', 'tiembla']],
      indicio: [['{n} mueve la pierna sin parar.', '🦵', 'tiembla'], ['{n} se come las uñas.', '😬', 'tiembla'], ['{n} prende un cigarro con otro.', '🚬', 'tiembla']]},
    borracho: {cada: 12,
      claro: [['{n} cabecea, se duerme un segundo y se despierta de golpe.', '😴', 'tambalea'], ['{n} brinda con su propia sombra.', '🍻', 'tambalea'], ['A {n} se le vuelca la cerveza sobre la mesa.', '🍺', 'tambalea'], ['{n} mira sus dados de muy cerca, entrecerrando un ojo.', '🥴', 'tambalea']],
      indicio: [['{n} hipa.', '🥴', 'tambalea'], ['{n} balbucea una canción de marineros.', '🎶', 'tambalea'], ['{n} le pide otra jarra al tabernero con señas.', '🙋', 'tambalea'], ['{n} se apoya en la mesa para no irse de costado.', '🫠', 'tambalea']]},
    loco: {cada: 11,
      claro: [['{n} se para arriba de la silla y vuelve a sentarse como si nada.', '🌀', 'salta'], ['{n} le habla a una moneda y la escucha con atención.', '🪙', 'tiembla'], ['{n} hace equilibrio con una jarra en la cabeza.', '🍺', 'tambalea'], ['{n} grita «¡bingo!» sin ningún motivo.', '📢', 'salta']],
      indicio: [['{n} cuenta los dedos de la mano y le da siete.', '🖐', 'tiembla'], ['{n} se ríe de algo que nadie dijo.', '😜', 'salta'], ['{n} mira fijo al techo un rato largo.', '👀', 'lento'], ['{n} le pone nombre a cada uno de sus dados.', '🎲', 'tiembla']]},
    rico: {cada: 26,
      claro: [['{n} se limpia los dedos con un pañuelo de seda.', '🧣', 'lento'], ['{n} mira su reloj, con fastidio.', '⌚', 'lento'], ['{n} le tira una moneda de propina al tabernero.', '💰', 'lento'], ['{n} paga la vuelta de toda la mesa sin que nadie se lo pida.', '🍻', 'lento']],
      indicio: [['{n} bosteza.', '🥱', 'lento'], ['{n} hace girar un anillo en el dedo.', '💍', 'lento'], ['{n} se mira las uñas.', '💅', 'lento'], ['{n} pide el vino más caro y no lo toca.', '🍷', 'lento']]},
    neutro: [['{n} estira la espalda.', '🙆', 'lento'], ['{n} se rasca la oreja.', '🤔', 'lento'], ['{n} toma un trago.', '🍷', 'lento'], ['{n} mira por la ventana.', '🪟', 'lento'],
      ['{n} se acomoda en la silla.', '🪑', 'lento'], ['{n} tose.', '😷', 'tiembla'], ['{n} se arremanga.', '💪', 'lento'], ['{n} se rasca la cabeza.', '🤨', 'lento'],
      ['{n} se suena la nariz.', '🤧', 'tiembla'], ['{n} saluda con la cabeza a alguien de la barra.', '🙂', 'lento'], ['A {n} le crujen los dedos.', '🤜', 'tiembla'], ['{n} espanta una mosca.', '🪰', 'salta']],
  };
  // Algunos parroquianos tienen gestos propios (dueño, 2026-12-20: «que cada uno tenga su propia gestualidad»): salen en lugar de la mitad de
  // los «claros» de su personalidad.
  const GESTOS_DE = {
    // El que no sabe que tiene un pato en la cabeza, y lo niega (dueño, 2026-12-21: un homenaje al de Terry Pratchett).
    'Patricio, un linyera con un pato en la cabeza': [['El pato de {n} le picotea la oreja.', '🦆', 'tiembla'], ['El pato de {n} hace «cuac» justo cuando alguien apuesta.', '🦆', 'salta'],
      ['Alguien le señala el pato a {n}, que se da vuelta para ver qué hay atrás.', '🦆', 'lento'], ['El pato de {n} se come una moneda del pozo; {n} acusa a {otro}.', '🦆', 'salta'],
      ['{n} se acomoda el sombrero… y el pato se acomoda con él.', '🎩', 'lento'], ['El pato de {n} pone un huevo en la mesa; {n} lo guarda en el bolsillo sin decir nada.', '🥚', 'lento']],
    // Los del Rico (dueño, 2026-12-21). Mirtha: sus preguntas incómodas, sin que se le mueva un pelo.
    'Mirtha Legrand': [['{n} le pregunta a {otro}: «¿Y vos de qué vivís?»', '🎙', 'lento'], ['{n} le pregunta a {otro}: «¿Te hiciste algo en la cara? Te veo distinto.»', '🎙', 'lento'],
      ['{n} le pregunta a {otro}: «¿Y para cuándo el casamiento?»', '💍', 'lento'], ['{n} le pregunta a {otro}, sin que se le mueva un pelo: «¿Por qué mataste a tus padres?»', '🎙', 'lento'],
      ['{n} se acomoda el peinado.', '💇', 'lento']],
    'Una señora con sombrero': [['{n} se acomoda el sombrero de plumas.', '👒', 'lento'], ['{n} le pide a {otro} que no le tape la vista.', '👒', 'lento'], ['{n} abanica sus monedas.', '🪭', 'lento']],
    'Un mercader enano pelado': [['{n} muerde cada moneda que gana.', '🪙', 'lento'], ['{n} pesa el pozo con una balancita.', '⚖', 'lento'], ['{n} se lustra la pelada.', '✨', 'lento']],
    'Una mujer voluptuosa': [['{n} se abanica con un abanico de plumas.', '🪭', 'lento'], ['{n} le pide fuego a {otro} con una sonrisa.', '🔥', 'lento'],
      ['{n} se pinta los labios mirando su reflejo en la jarra.', '💄', 'lento'], ['{n} le guiña un ojo a {otro} justo cuando le toca apostar.', '😉', 'lento'], ['{n} juega con su collar mientras mira el pozo.', '📿', 'lento']],
    'Un capitán pirata retirado': [['{n} apoya la bota arriba de la mesa.', '🥾', 'lento'], ['{n} le cuenta a {otro} cómo hundió tres barcos.', '🏴‍☠️', 'lento'],
      ['{n} se acaricia la barba gris, mirando lejos.', '🧔', 'lento'], ['{n} le muestra a {otro} el mapa de un tesoro que ya desenterró.', '🗺', 'lento']],
    'Una gitana con anillos': [['{n} le lee la mano a {otro} sin que se la pida.', '🖐', 'lento'], ['{n} hace sonar las pulseras.', '📿', 'tiembla'], ['{n} mira el pozo como a una bola de cristal.', '🔮', 'lento'],
      ['{n} les sopla a los dados antes de tirar, murmurando algo.', '🌬', 'lento'], ['{n} prende un sahumerio en la mesa.', '🪔', 'lento']],
    // Fabián Show: el de Pozo del Molle y la «Conga» con Rosalía (dueño, 2026-12-21).
    'Fabián Show': [['{n} se para y baila la conga solo, muy mal.', '💃', 'tambalea'], ['{n} le grita a {otro}: «¡Vas en contramano!»', '📢', 'salta'],
      ['{n} presenta la mesa como su programa: «¡Bienvenidos al Rincón de Amigos!»', '📺', 'salta'], ['{n} arma un trencito de conga con una silla.', '🪑', 'tambalea'],
      ['{n} saluda a la cámara, que no existe.', '👋', 'lento'], ['{n} canta una canción propia sobre el pozo, desafinando.', '🎤', 'tiembla']],
    // (dueño, 2026-12-20: «un loquito de Gualeguaychú que se comportaba como si anduviera en un auto invisible»)
    'Coco Auto': [['{n} hace ruido de motor con la boca.', '🚗', 'tiembla'], ['{n} toca bocina con la nariz del de al lado.', '📯', 'salta'], ['{n} cambia de marcha con la jarra.', '🕹', 'tambalea'],
      ['{n} pone el guiño antes de girar en la silla.', '🚦', 'lento'], ['{n} le pide nafta al tabernero.', '⛽', 'lento'], ['{n} da marcha atrás haciendo «pi, pi, pi».', '🚗', 'tambalea']],
    'Un petiso vestido de Napoleón': [['{n} se mete la mano adentro del chaleco y mira el horizonte.', '🎩', 'lento'], ['{n} arma la batalla de Austerlitz con sus dados.', '🎲', 'lento'], ['{n} les da órdenes a sus monedas: «¡Firmes!»', '🪙', 'salta'], ['{n} le declara la guerra a {otro}.', '⚔', 'salta']],
    'Un tipo con banda presidencial': [['{n} golpea el piso con el bastón y pide silencio.', '🦯', 'salta'], ['{n} saluda a una multitud que no existe.', '👋', 'lento'], ['{n} le promete un aumento a toda la mesa.', '📜', 'salta'], ['{n} le pone la banda al pozo, emocionado.', '🎗', 'lento'], ['{n} nombra ministro a {otro}.', '🏛', 'salta']],
    // El que se cree Jesús, sin decirlo (dueño, 2026-12-20: «que dé el indicio de que esa es su locura»).
    'Barbudo de túnica y sandalias': [['{n} mira fijo su vaso de agua esperando que se haga vino, y suspira.', '🍷', 'lento'], ['{n} bendice los dados.', '🙏', 'lento'], ['{n} parte un pan y lo reparte en la mesa.', '🍞', 'lento'], ['{n} perdona en voz alta a {otro}.', '🕊', 'lento'], ['{n} intenta caminar sobre la cerveza derramada.', '🦶', 'tambalea'], ['{n} multiplica sus monedas… en voz baja, y no pasa nada.', '🪙', 'lento']],
    // La loca que no parece (dueño, 2026-12-20: «que tenga como un romance imaginario, o con sus monedas, o con otro personaje»).
    // (dueño, 2026-12-21: «dejale algo de coqueteo sobre la mesa, pero con algún detalle absurdo»)
    'Señora con collar de perlas': [['{n} ordena las monedas por color y les canta.', '🎶', 'lento'], ['{n} le sirve té a una silla vacía.', '🫖', 'lento'], ['{n} le susurra a su doblón preferido: «Vos y yo, para siempre».', '🪙', 'lento'],
      ['{n} se pone celosa cuando una de sus monedas va al pozo.', '😤', 'tiembla'], ['{n} le pide al tabernero «lo de siempre para mi marido».', '🍸', 'lento'],
      ['{n} le manda un beso con la mano a {otro}… y otro a su moneda preferida, para que no se ponga celosa.', '😘', 'salta']],
    // El borracho que no parece.
    'Un elfo de traje impecable': [['{n} habla muy correcto y de golpe se le traba la lengua.', '👔', 'tambalea'], ['{n} se acomoda la corbata… contra la oreja.', '👔', 'tambalea'], ['{n} le da la mano a {otro} por tercera vez.', '🤝', 'tambalea'], ['{n} se sirve con mucha elegancia y se vuelca la mitad.', '🥃', 'tambalea']],
    // Los del Prudente (auditoría del dueño, 2026-12-20).
    'Un enano barbudo': [['{n} muerde una moneda para ver si es de oro.', '🪙', 'lento'], ['{n} guarda una moneda adentro de la barba.', '🧔', 'lento'], ['{n} se peina la barba con los dedos mientras piensa.', '🧔', 'lento'], ['{n} tapa sus monedas con la mano: lo está mirando {vecino}.', '✋', 'tiembla']],
    'Un pibe flaquito': [['{n} mira a {otro} para copiar lo que hace.', '👀', 'lento'], ['{n} pregunta bajito cuánto vale cada dado.', '🤔', 'lento'], ['{n} se sienta en el borde de la silla.', '🪑', 'tiembla'], ['Lo mira {otro} y {n} se pone colorado.', '😳', 'tiembla']],
    'Un robot oxidado': [['A {n} le chirría el brazo y se pone aceite.', '🛢', 'tiembla'], ['A {n} le parpadea una lucecita en el pecho.', '💡', 'lento'], ['{n} se reinicia: «bip».', '🤖', 'tiembla'], ['A {n} le sale un poco de humo de la oreja.', '💨', 'tiembla'],
      ['{n} gira la cabeza entera, una vuelta completa.', '🤖', 'tambalea'], ['A {n} se le cae un tornillo y lo vuelve a enroscar.', '🔩', 'tiembla']],
    // (dueño: «un pibe de Gualeguaychú medio nerd, medio bobalicón, medio llorón, medio tontolón»)
    'Damián Rieme': [['{n} le explica las reglas a {otro}, aunque nadie le preguntó.', '🤓', 'salta'], ['A {n} se le caen los dados al piso y se agacha a buscarlos.', '🎲', 'tambalea'], ['{n} hace pucheros mientras pone sus monedas.', '🥺', 'tiembla'],
      ['{n} se ríe solo de un chiste que contó él.', '🤭', 'salta'], ['{n} le pregunta a {otro} si quiere ser su amigo.', '🫶', 'lento']],
    'Un oficinista pelado': [['{n} ordena sus monedas como expedientes.', '🗂', 'lento'], ['{n} se lustra la pelada con el pañuelo.', '🧑‍🦲', 'lento'], ['{n} le pide a {otro} que llene un formulario.', '📋', 'lento']],
    'Un contador con su libreta': [['{n} anota cada jugada de la mesa en su libreta.', '📒', 'lento'], ['{n} saca cuentas con los dedos.', '🧮', 'lento'], ['{n} le reclama al tabernero el redondeo.', '🪙', 'lento'],
      ['{n} anota en su libreta: «No olvidarme de pagar el monotributo».', '📒', 'lento'], ['{n} anota en su libreta: «Vence el formulario del martes».', '📒', 'lento']],
    'Una bibliotecaria con anteojos': [['{n} le chista «shhh» a {otro}.', '🤫', 'salta'], ['{n} lee un libro entre turno y turno.', '📖', 'lento'], ['{n} mira a {otro} por encima de los anteojos.', '👓', 'lento'], ['{n} marca la página con una moneda.', '🔖', 'lento']],
    // (dueño, 2026-12-20: «el tranza más conocido de Gualeguaychú desde hace años»: pícaro, carismático; guiños, nunca dicho en claro)
    'El Mosqui': [['{n} le pasa algo a {otro} por abajo de la mesa, con un apretón de manos.', '🤝', 'lento'], ['{n} atiende el celular: «¿Cuántas querés?… De empanadas, digo».', '📱', 'lento'],
      ['{n} mira por la ventana cada vez que pasa un patrullero.', '🚓', 'tiembla'], ['{n} va un minuto al baño y vuelve con más plata.', '🚪', 'lento']],
    // Los del Astuto (dueño, 2026-12-21).
    'El Tuerto': [['{n} se acomoda el parche.', '🏴‍☠️', 'lento'], ['{n} mira fijo a {otro} con el ojo bueno.', '👁', 'lento'], ['{n} se levanta el parche para mirar los dados y se lo vuelve a bajar.', '👁', 'lento']],
    'Un goblin con un garfio': [['{n} rasca la mesa con el garfio.', '🪝', 'tiembla'], ['{n} pincha una aceituna con el garfio.', '🫒', 'lento'], ['{n} se rasca la espalda con el garfio.', '🪝', 'lento']],
    'Un contrabandista de especias': [['{n} huele una bolsita de especias.', '🌶', 'lento'], ['{n} le ofrece a {otro} pimienta «importada».', '🧂', 'lento'], ['{n} esconde una bolsita debajo de la silla.', '👜', 'lento']],
    'Un cura sospechoso': [['{n} bendice sus dados.', '✝', 'lento'], ['A {n} se le cae un dado de más de la manga de la sotana.', '🎲', 'tiembla'], ['{n} se persigna antes de tirar.', '🙏', 'lento']],
    'Un personaje misterioso': [['{n} mira a {otro} como si lo conociera de antes.', '🕵', 'lento'], ['{n} deja sobre la mesa una moneda de una tierra que nadie conoce.', '🪙', 'lento'], ['La vela del lado de {n} se apaga sola.', '🕯', 'lento']],
    'Una elfa oscura encapuchada': [['A {n} no se le ve la cara: solo una sonrisa.', '😏', 'lento'], ['{n} hace rodar un dado entre los dedos.', '🎲', 'lento'], ['{n} se acomoda la capucha cuando la miran.', '🧥', 'lento']],
    // Los del Borracho (dueño, 2026-12-21).
    'Un viejo lobo de mar': [['{n} se acomoda la pipa apagada.', '🧔', 'lento'], ['{n} mira el horizonte por la ventana.', '🌊', 'tambalea'], ['{n} le muestra a {otro} una cicatriz y le cuenta cómo se la hizo.', '⚓', 'tambalea']],
    'Un sacerdote con olor a vino': [['{n} bendice su jarra antes de tomar.', '✝', 'tambalea'], ['A {n} se le cae la estampita en la cerveza.', '🍺', 'tambalea'], ['{n} reparte bendiciones a todos, hasta al tabernero.', '🙏', 'tambalea']],
    'Una vieja con dos dientes': [['{n} muerde una moneda con los dos dientes.', '🪙', 'tambalea'], ['{n} se ríe con una carcajada que asusta.', '😆', 'salta'], ['{n} le guiña un ojo a {otro} y se moja los labios con la lengua.', '😉', 'lento']],
    // (dueño: «el enano Gavino es un personaje real de Gualeguaychú: de baja estatura, la nariz siempre roja, siempre muy borracho; les decía
    // piropos inofensivos, creativos, graciosos y a veces absurdos a jóvenes y viejas por igual»)
    'El enano Gavino': [['A {n} se le pone la nariz todavía más roja.', '👃', 'tambalea'], ['{n} se sube a la silla para ver la mesa.', '🪑', 'salta'], ['{n} le tira un beso a {otro}.', '😘', 'tambalea']],
    // (dueño: el cantante de Viejas Locas)
    'El Pity': [['{n} se pone los anteojos de sol adentro de la taberna.', '🕶', 'lento'], ['{n} se sienta al revés en la silla y canta con voz rasposa.', '🎤', 'tambalea'],
      ['{n} se va un rato afuera «a tomar aire» y vuelve con los ojos rojos.', '😵', 'tambalea'], ['{n} se toma su jarra y la de {otro}, sin darse cuenta.', '🍺', 'tambalea']],
    'Un medio orco gordo y sudado': [['{n} se seca la frente con la manga.', '💦', 'tambalea'], ['{n} pide algo de comer entre turno y turno.', '🍗', 'lento'], ['A {n} se le desprende un botón de la camisa.', '👔', 'tiembla']],
    // Los del Timbero (dueño, 2026-12-21).
    'Una jubilada con vestido de flores': [['{n} prende un cigarro con la colilla del anterior.', '🚬', 'lento'], ['{n} le echa el humo en la cara a {otro}, sin querer.', '💨', 'lento'], ['{n} se acomoda el vestido de flores y sigue fumando.', '🌸', 'lento']],
    'Una monja que juega fuerte': [['{n} reza el rosario a toda velocidad.', '📿', 'tiembla'], ['{n} esconde las monedas en el hábito.', '🪙', 'lento'], ['{n} se persigna y sube.', '🙏', 'salta']],
    'Un paisano de boina y facón': [['{n} clava el facón en la mesa.', '🔪', 'salta'], ['{n} se acomoda la boina.', '🧢', 'lento'], ['{n} escupe a un costado.', '💦', 'lento']],
    'Un soldado con una venda': [['{n} se ajusta la venda.', '🩹', 'lento'], ['{n} saluda al tabernero con la venia.', '🫡', 'lento'], ['{n} golpea los talones.', '🥾', 'salta']],
    'Una pelirroja tatuada': [['{n} le muestra a {otro} un tatuaje nuevo.', '💉', 'lento'], ['{n} tamborilea con los anillos en la mesa.', '💍', 'tiembla'], ['{n} se suelta el pelo.', '💇', 'lento']],
    'Un bicho verde con antenas': [['Al {n} le brillan las antenas.', '👽', 'tiembla'], ['{n} cuenta las monedas con sus seis dedos.', '🖐', 'lento'], ['{n} hace un ruidito que nadie entiende.', '📡', 'tiembla']],
    'Un viajante con ojeras': [['{n} bosteza largo.', '🥱', 'lento'], ['{n} mira el reloj de bolsillo.', '⏱', 'lento'], ['{n} le ofrece a {otro} un muestrario de enciclopedias.', '📚', 'lento']],
    'Un tipo sin afeitar con la corbata floja': [['{n} se afloja más la corbata.', '👔', 'lento'], ['{n} se rasca la barba de tres días.', '🧔', 'lento'], ['{n} revisa los bolsillos buscando algo.', '👖', 'tiembla']],
    // Los del Bocón (auditoría del dueño, 2026-12-20).
    'Un marinero con un loro': [['El loro de {n} grita «¡Doblones!».', '🦜', 'salta'], ['El loro de {n} repite lo último que dijo alguien.', '🦜', 'salta'], ['{n} le da una galletita al loro.', '🦜', 'lento'], ['El loro de {n} le picotea las monedas a {vecino}.', '🦜', 'tiembla']],
    'Una moza de la taberna': [['{n} reparte jarras entre turno y turno.', '🍺', 'lento'], ['{n} le cobra la cuenta a {otro}.', '🧾', 'salta'], ['{n} se queja de los clientes.', '😤', 'tiembla']],
    'Un paisano con su mate': [['{n} ceba un mate y se lo convida a {otro}.', '🧉', 'lento'], ['{n} chupa la bombilla hasta que hace ruido.', '🧉', 'tiembla'], ['{n} le cambia la yerba al mate.', '🧉', 'lento']],
    'Un cantor de tangos': [['{n} canta un pedacito de tango, con los ojos cerrados.', '🎶', 'lento'], ['{n} se acomoda el pañuelo del cuello.', '🧣', 'lento'], ['{n} le dedica un tango a {otro}.', '🌹', 'lento'], ['{n} se peina a la gomina.', '💈', 'lento']],
    'Lautaro Rivero': [['{n} se sienta canchero, con las piernas abiertas.', '😎', 'lento'], ['A {n} se le descose la manga de la camisa al estirarse.', '💪', 'tiembla'], ['{n} le cuenta a {otro} una anécdota que cada vez es más grande.', '🗣', 'salta']],
    'Billordo': [['{n} graba la jugada con el celular «para el próximo disco».', '📱', 'lento'], ['{n} toca una guitarrita desafinada.', '🎸', 'tiembla'], ['{n} le canta una canción improvisada a {otro}.', '🎤', 'salta'], ['{n} se arma un dado de cartón.', '🎲', 'lento']],
    'Iorio': [['{n} se acomoda el chaleco de cuero.', '🧥', 'lento'], ['{n} habla de sus caballos.', '🐴', 'lento'], ['{n} se queja de la ciudad.', '🏙', 'tiembla']],
    // (dueño, 2026-12-20: inspirado en el borracho del video viral mexicano de 2011: el fua es «sacar el carácter del estómago»)
    'El Fua': [['{n} junta fuerza en la panza, aprieta los puños y grita: «¡Fuaaa!».', '💥', 'tiembla'], ['{n} le ofrece a {otro} leerle la mano a cambio de un cigarro.', '🖐', 'lento'],
      ['{n} se pone en guardia, como para pelear con el aire.', '🥋', 'tambalea'], ['{n} cierra los ojos y tiembla entero, juntando el fua.', '🌀', 'tiembla']],
    'Un poeta con la boina torcida': [['{n} le recita unos versos a su jarra.', '📜', 'tambalea'], ['{n} llora con un brindis.', '🥲', 'tambalea'], ['{n} busca en voz alta una rima para «doblón».', '✒', 'lento'], ['{n} le dedica un poema a {otro}.', '🌹', 'tambalea']],
  };
  const GESTO_SLOT_MS = 5000;
  const FREC_GESTOS = 0.5;   // (dueño, 2026-12-20: «bajar la frecuencia de los gestos a la mitad, por ahora»): los sueltos y los de su turno
  // ¿Qué gesto hace este parroquiano en esta franja de 5 s? → null o {txt, ico, mov, clase}. Sale de su id y de la franja (sin azar
  // propio de cada pantalla), así todos ven lo mismo al mismo tiempo sin guardar nada en la mesa.
  // Con `D` e `i`, mientras juega una mano, también hay gestos de **cómo le va** (dueño, 2026-12-20: «gestos que denoten cómo le está
  // yendo, que los va a usar de una u otra forma de acuerdo a su personalidad»): los gestos sin palabras de su `tic`, con sus reglas
  // (el Prudente, el Bocón y el Timbero dicen la verdad; el Ventajero al revés; el Borracho, lo que cree que tiene; el Loco y el Rico, al azar). clase 'mano'.
  function gestoLibre(s, slot, D, i){
    const G = s && GESTOS_LIBRES[s.pers];
    if(!G) return null;
    let h = 2166136261;
    for(const c of String(s.id) + '|' + slot) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    if(r() >= FREC_GESTOS * GESTO_SLOT_MS / 1000 / G.cada) return null;
    const P = PERSONAS[s.pers], enMano = D && D.fase === 'apuesta' && s.juega && !s.fuera && i >= 0;
    if(enMano && r() < 0.4){
      let bien = fuerza(D, i) + (P.veDoble ? (r() - 0.5) * 2 * errorBorracho(D) : 0) >= 0;
      if(P.mienteTic && r() < P.mienteTic) bien = !bien;
      if(P.ticAzar) bien = r() < 0.5;
      const sin = P.tic[bien ? 'bien' : 'mal'].filter(t => !t.includes('«'));
      if(sin.length) return {txt: sin[Math.floor(r() * sin.length)].replace('{n}', s.n), ico: null, mov: null, clase: 'mano', bien};
    }
    const t = r(), clase = t < 0.3 ? 'claro' : t < 0.65 ? 'indicio' : 'neutro';
    // Los propios: 7 de cada 10 «claros» y 4 de cada 10 «indicios». Los de «{otro}» (alguien sentado a la mesa) solo con la mesa a mano.
    const otros = D && D.sillas ? D.sillas.filter(x => x.id !== s.id && !x.sale).map(x => x.n) : [];
    const vec = D && D.sillas ? vecinosDe(D, s.id) : [];
    const propios = (GESTOS_DE[s.n] || []).filter(g => (otros.length || !g[0].includes('{otro}')) && (vec.length || !g[0].includes('{vecino}')));
    const usaPropio = propios.length && (clase === 'claro' ? r() < 0.7 : clase === 'indicio' ? r() < 0.4 : false);
    const lista = (usaPropio ? propios : clase === 'neutro' ? GESTOS_LIBRES.neutro : G[clase]).filter(g => (otros.length || !g[0].includes('{otro}')) && (vec.length || !g[0].includes('{vecino}')));
    const g = lista[Math.floor(r() * lista.length)];
    const otro = otros.length ? otros[Math.floor(r() * otros.length)] : '';
    const vecino = vec.length ? vec[Math.floor(r() * vec.length)] : '';
    return {txt: g[0].replace('{n}', s.n).replace('{otro}', otro).replace('{vecino}', vecino), ico: g[1], mov: g[2], clase};
  }
  // 🤔 Lo que hace un parroquiano mientras piensa (T5, dueño, 2026-12-24): siempre algo al empezar, suyo o de cualquiera, y después otra cosa cada
  // 3 a 8 segundos al azar, sin repetir, hasta que juegue. Sale de la mesa (mano, paso y silla): todas las pantallas ven lo mismo sin guardar nada.
  // No depende de si está haciendo una avivada: la espera no lo delata. → [{ms (desde que le toca), txt, ico, mov}]
  function gestosPensando(D, i, cuantos = 14){
    const s = D.sillas[i], G = s && GESTOS_LIBRES[s.pers];
    if(!G) return [];
    let h = 2166136261;
    for(const c of `${s.id}|${D.mano}|${D.paso}|piensa`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const r = () => { h = (h + 0x6D2B79F5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };   // (sumando: la de gestoLibre, en series largas, se repite)
    const P = PERSONAS[s.pers], sirve = g => !/\{(otro|vecino)\}/.test(g[0]), suyos = [...(GESTOS_DE[s.n] || []), ...G.claro, ...G.indicio].filter(sirve), comunes = GESTOS_LIBRES.neutro.filter(sirve);
    const bien = fuerza(D, i) + (P.veDoble ? (r() - 0.5) * 2 * errorBorracho(D) : 0) >= 0;   // con sus reglas de siempre (el Astuto miente; el Loco y el Rico, al azar)
    const vistos = new Set(), l = [], conNombre = g => g[0].replace('{n}', s.n);   // (el mismo gesto puede estar en dos listas: se compara ya con el nombre)
    let ms = 700 + r() * 800;
    for(let n = 0; n < cuantos; n++){
      let g = null;
      for(let k = 0; k < 40 && (!g || vistos.has(conNombre(g))); k++){
        const t = r();
        g = t < 0.4 ? [ticSegun(D, i, bien, r), null, null] : azar(t < 0.7 ? suyos : comunes, r);
      }
      vistos.add(conNombre(g));
      l.push({ms: Math.round(ms), txt: conNombre(g), ico: g[1], mov: g[2]});
      ms += 3000 + r() * 5000;
    }
    return l;
  }
  // Los nombres de los que tiene al lado en la mesa (uno de cada lado; con dos sentados, el otro).
  function vecinosDe(D, id){
    const L = D.sillas.filter(x => !x.sale), i = L.findIndex(x => x.id === id);
    if(i < 0 || L.length < 2) return [];
    return [...new Set([L[(i + 1) % L.length].n, L[(i - 1 + L.length) % L.length].n])];
  }
  // 💬 Frases propias de algunos parroquianos (auditoría del dueño, 2026-12-20), en su turno: `bien` / `mal` según cómo le va (con las
  // reglas de su personalidad), `siempre` le venga como le venga. Salen en lugar de una de cada tres de las de su personalidad.
  const FRASES_DE = {
    // Los del Rico (dueño, 2026-12-21).
    'Mirtha Legrand': {siempre: ['{n}: «Como te ven, te tratan. Si te ven mal, te maltratan.»'], bien: ['{n} mira sus dados: «Esta mesa trae suerte.»'],
      mal: ['{n} mira su tirada: «¡Carajo, mierda!»']},
    'Una señora con sombrero': {siempre: ['{n}: «En mi época esto se jugaba con guantes.»', '{n}: «Qué gente rara viene ahora acá.»', '{n}: «Querido, traeme un té.»']},
    'Un mercader enano pelado': {siempre: ['{n}: «Todo tiene su precio.»'], bien: ['{n}: «¡Negocio redondo!»'], mal: ['{n}: «Esto lo anoto como pérdida.»']},
    'Una mujer voluptuosa': {siempre: ['{n}: «Ay, qué calor hace acá.»', '{n}: «Los hombres siempre me pagan la vuelta.»', '{n}: «No me mires así, mirá tus dados.»'],
      bien: ['{n}: «¿Ves? La suerte también me mira.»', '{n}: «Siempre gano: será mi encanto.»'], mal: ['{n}: «Ay, estos dados no saben tratar a una dama.»']},
    'Un capitán pirata retirado': {siempre: ['{n}: «Tengo un cofre enterrado que vale más que esta taberna.»'], bien: ['{n}: «Como en los viejos tiempos.»'], mal: ['{n}: «A mal tiempo, buena cara.»']},
    'Una gitana con anillos': {siempre: ['{n}: «Esto ya lo vi en el tarot.»'], bien: ['{n}: «El destino es mío, querido.»'], mal: ['{n}: «El destino me las está cobrando.»']},
    // Los del Loco (dueño, 2026-12-21).
    'Fabián Show': {siempre: ['{n}: «¡Conga, conga, conga, las chicas bailan conga!»', '{n}: «¡Vas en contramano, Rosalía!»'],
      bien: ['{n}: «¡Esto es un show, señores!»', '{n}: «¡Saludos a todo Pozo del Molle!»'], mal: ['{n}: «Che, ¿quién apagó la música?»']},
    'Coco Auto': {siempre: ['{n}: «¡Correte, que vengo en quinta!»', '{n}: «Dejame acá en la esquina.»'], bien: ['{n}: «Voy a la gomería y vuelvo.»'],
      mal: ['{n}: «Me hicieron una multa por estacionar en doble fila.»']},
    'Un petiso vestido de Napoleón': {siempre: ['{n}: «¡Soldados, desde estos dados cuarenta siglos os contemplan!»'], bien: ['{n}: «¡Avancen, mis monedas!»'],
      mal: ['{n}: «Esto es mi Waterloo.»', '{n}: «¡Retirada estratégica!»']},
    'Un tipo con banda presidencial': {siempre: ['{n}: «¡Pueblo de la taberna!»', '{n}: «Les prometo que el próximo pozo es para todos.»'],
      bien: ['{n}: «¡Por decreto, esta ronda la gano yo!»'], mal: ['{n}: «Esta derrota es herencia del gobierno anterior.»']},
    'Barbudo de túnica y sandalias': {siempre: ['{n}: «En verdad os digo: sale un seis.»', '{n}: «Dad al tabernero lo que es del tabernero.»'],
      bien: ['{n}: «Bienaventurados los que pierden, porque ellos ganarán… la próxima.»'], mal: ['{n}: «Perdónalos, que no saben lo que tiran.»']},
    'Patricio, un linyera con un pato en la cabeza': {siempre: ['{n}: «¿Qué pato?»', '{n}: «Disculpe, caballero, ¿por qué me mira la cabeza?»', '{n}: «No sé de qué pato me habla.»', 'El pato de {n}: «Cuac.»'],
      bien: ['{n}: «Siento la cabeza calentita, como protegida.»'], mal: ['{n}: «Alguien en esta mesa está graznando, y me desconcentra.»']},
    'Señora con collar de perlas': {siempre: ['{n}, a una moneda: «Saludá a la gente, Alberto.»', '{n}: «Las perlas me dicen que es puro chamullo.»', '{n}: «Silencio, que el té está escuchando.»',
      '{n}: «Cuando yo era reina de Francia, esto se jugaba con cabezas.»'], bien: ['{n}: «Las monedas vuelven a casa con mamá.»'], mal: ['{n}: «¡Alberto, volvé al bolsillo!»']},
    // (dueño: «que diga al aire unos y ceros»: «Hola», «WIN» y «SOS»)
    'Un robot oxidado': {siempre: ['{n}: «01001000 01101111 01101100 01100001»'], bien: ['{n}: «Probabilidad de victoria: alta. Bip.»', '{n}: «01010111 01001001 01001110»'],
      mal: ['{n}: «Error 404: suerte no encontrada.»', '{n}: «Batería baja…»', '{n}: «01010011 01001111 01010011»']},
    // Los del Astuto (dueño, 2026-12-21).
    'El Tuerto': {siempre: ['{n}: «Con un ojo me alcanza para verte.»'], bien: ['{n}: «Este ojo nunca me falla.»'], mal: ['{n}: «Debe ser que miré con el ojo malo.»']},
    'Un cura sospechoso': {siempre: ['{n}: «Dios ve todo… menos estos dados.»'], bien: ['{n}: «La Providencia está de mi lado.»'], mal: ['{n}: «El Señor pone a prueba a sus hijos.»']},
    'Una elfa oscura encapuchada': {siempre: ['{n}: «Mejor que no sepas mi nombre.»'], bien: ['{n}: «Las sombras están de mi lado.»'], mal: ['{n}: «…»']},
    'Un personaje misterioso': {siempre: ['{n}: «Ya sabía que iba a pasar esto.»'], bien: ['{n}: «Todo sale según lo planeado.»'], mal: ['{n}: «No todo lo que se pierde está perdido.»']},
    'Un goblin con un garfio': {siempre: ['{n}: «Siete mares recorrí para llegar a esta mesa.»'], bien: ['{n}: «Este tesoro ya tiene dueño.»'], mal: ['{n}: «Me hundieron el barco.»']},
    'Un contrabandista de especias': {siempre: ['{n}: «Todo se consigue, si sabés a quién preguntar.»'], bien: ['{n}: «Negocio redondo, como siempre.»'], mal: ['{n}: «No me cierran los números.»']},
    // Los del Borracho (dueño, 2026-12-21).
    'Un elfo de traje impecable': {siempre: ['{n}: «Disculpen, caballeros, soy un señor.»'], bien: ['{n}: «Esto merece un brindis… otro más.»'], mal: ['{n}: «Hip… perdón. No sé qué me pasa hoy.»']},
    'Un poeta con la boina torcida': {siempre: ['{n}: «La vida es un dado que rueda, amigos.»'], bien: ['{n}: «¡Oh, fortuna, por fin me miras!»'], mal: ['{n}: «Mi corazón y mis dados están rotos.»']},
    'Un sacerdote con olor a vino': {siempre: ['{n}: «El vino es sangre de Cristo, hijo.»'], bien: ['{n}: «¡Aleluya, hermanos!»'], mal: ['{n}: «Señor, ¿por qué me abandonaste?»']},
    'Una vieja con dos dientes': {siempre: ['{n}: «En mis tiempos esto era más divertido.»'], bien: ['{n}: «¡Todavía tengo con qué, nene!»'], mal: ['{n}: «Me estoy quedando sin dientes y sin monedas.»']},
    'Un medio orco gordo y sudado': {siempre: ['{n}: «¿Alguien va a terminar esas papas?»'], bien: ['{n}: «¡Esto se festeja con un asado!»'], mal: ['{n}: «Me bajó la presión, tráiganme un sándwich.»']},
    'Un viejo lobo de mar': {siempre: ['{n}: «Los dados son como el mar: nunca se sabe.»'], bien: ['{n}: «¡Viento a favor, muchachos!»'], mal: ['{n}: «Este barco se hunde, y yo con él.»']},
    'El enano Gavino': {siempre: ['{n}: «¡Si la belleza fuera delito, te daban perpetua!»', '{n}: «¡Mamita, sos más linda que una jarra llena!»', '{n}: «¡Abuela, con esos ojos me olvido dónde dejé la nariz!»', '{n}: «¡Si fueras un dado, serías el seis!»'],
      bien: ['{n}: «¡Esta noche invito yo, preciosas!»'], mal: ['{n}: «¡Esta mesa está muy alta para mí!»']},
    'El Pity': {siempre: ['{n}: «El rock es un escarabajo que carga cien veces su peso.»', '{n}: «Solo el universo me puede juzgar.»', '{n}: «¿Ya empezó? Yo pensé que no venía nadie… ni yo.»'], bien: ['{n}: «¡Está saliendo el sol!»'], mal: ['{n}: «Esto no es rock, esto es mala suerte.»']},
    // Los del Timbero (dueño, 2026-12-21).
    'Una jubilada con vestido de flores': {siempre: ['{n}: «Con la jubilación no llego ni al martes.»'], bien: ['{n}: «¡Esto va para el viaje a Termas!»'], mal: ['{n}: «Mi difunto marido jugaba peor, y mirá cómo terminó.»']},
    'Una monja que juega fuerte': {siempre: ['{n}: «El Señor ama al que arriesga.»'], bien: ['{n}: «¡Milagro, hermanos!»'], mal: ['{n}: «Esto es una penitencia.»']},
    'Un paisano de boina y facón': {siempre: ['{n}: «Yo juego a lo macho.»'], bien: ['{n}: «¡Ahijuna, qué suerte la mía!»'], mal: ['{n}: «¡Dados engualichados!»']},
    'Un soldado con una venda': {siempre: ['{n}: «Un soldado no se retira.»'], bien: ['{n}: «¡Victoria, mi sargento!»'], mal: ['{n}: «Ni en la trinchera la pasé tan mal.»']},
    'Una pelirroja tatuada': {siempre: ['{n}: «Me tatúo esta noche si gano.»'], bien: ['{n}: «¡Esta va al brazo!»'], mal: ['{n}: «Mañana no me acuerdo de nada de esto.»']},
    'Un bicho verde con antenas': {siempre: ['{n}: «En mi planeta esto es ilegal.»'], bien: ['{n}: «¡Bzzzt! ¡Ganancia!»'], mal: ['{n}: «Me abduzco solo y me voy.»']},
    'Un viajante con ojeras': {siempre: ['{n}: «Mañana tengo que estar en Paraná a las seis.»'], bien: ['{n}: «¡Hoy cerré la venta del año!»'], mal: ['{n}: «Otra noche sin dormir, y para esto.»']},
    'Un tipo sin afeitar con la corbata floja': {siempre: ['{n}: «A mi mujer le dije que estaba en la oficina.»'], bien: ['{n}: «¡Hoy cancelo todas las deudas!»'], mal: ['{n}: «Me empeño el reloj y sigo.»']},
    'El Mosqui': {siempre: ['{n}: «Tranqui, que acá somos todos amigos.»', '{n}: «Si necesitás algo, cualquier cosa, me avisás.»'],
      bien: ['{n}: «Esto es más fácil que vender caramelos.»'], mal: ['{n}: «Si cae la yuta, yo no estuve acá.»']},
    'El Fua': {siempre: ['{n}: «¡Hay que sacar el fua!»', '{n}: «El fua es sacar el carácter del estómago.»', '{n}: «Lo que se proyecta hacia el universo… eso… ¡es el fua!»'],
      bien: ['{n}: «¡Lo voy a hacer!»', '{n}: «¡Fuaaa!»'], mal: ['{n}: «Me faltó fua…»']},
    // Los del Bocón (auditoría del dueño, 2026-12-20).
    'Un marinero con un loro': {siempre: ['{n}: «¡Por las barbas de Neptuno!»'], bien: ['{n}: «¡Viento en popa, marineros!»'], mal: ['{n}: «Estas tiradas hacen agua por todos lados.»']},
    'Una moza de la taberna': {siempre: ['{n}: «¡Ya va, ya va, que tengo dos manos nomás!»'], bien: ['{n}: «Hoy la propina me la llevo yo.»'], mal: ['{n}: «Y encima de laburar, pierdo.»']},
    'Un paisano con su mate': {siempre: ['{n}: «¿Alguien quiere un amargo?»'], bien: ['{n}: «¡Ahijuna, qué lindos dados!»'], mal: ['{n}: «Más perdido que vaca en la ruta.»']},
    // «Por una cabeza» (Gardel y Le Pera, 1935: el tango de la timba)
    'Un cantor de tangos': {siempre: ['{n} canta: «Por una cabeza, todas las locuras…»', '{n} canta: «Cuántos desengaños, por una cabeza…»', '{n}: «Che, tabernero, poné algo de Gardel.»'],
      bien: ['{n} canta: «Si algún pingo llega a ser fija el domingo, yo me juego entero, ¡qué le voy a hacer!»'], mal: ['{n} canta: «Basta de carreras, se acabó la timba…»', '{n}: «Cada día canto mejor y cada tirada juego peor.»']},
    // (dueño: «un peticito medio musculoso, canchero, bocón, medio bolacero, agrandado; siempre exagera las anécdotas, siempre hablando bien de sí mismo»)
    'Lautaro Rivero': {siempre: ['{n}: «Una vez le gané a cinco piratas juntos, con un d6.»'], bien: ['{n}: «Tranqui, que esta la tengo.»', '{n}: «Esta la gano con los ojos cerrados.»']},
    // (dueño: «un músico indie argentino que es un poco ridículo»: anti-folk, discos grabados con el celular, «Gente hazlo tú mismo»)
    'Billordo': {siempre: ['{n}: «¡Hacelo vos mismo!»', '{n}: «Esto sale en el disco veinte.»'], mal: ['{n}: «Es un fracaso, pero un fracaso independiente.»']},
    // (dueño: «un cantante de metal muy conocido»; frases adaptadas de las suyas, elegidas por el dueño)
    'Iorio': {siempre: ['{n}: «Yo no chamullo: este soy yo.»', '{n}: «No puedo apostar a medias.»'], bien: ['{n}: «¡Vengan, guachos forros!»'], mal: ['{n}: «Sé que voy a perder… pero voy igual.»']},
    'Damián Rieme': {siempre: ['{n}: «¿Me explicás de nuevo cómo era?»'], bien: ['{n}: «¿Adivinen quién viene?»'], mal: ['{n}: «No vale, yo no estaba listo.»']},
    'Un contador con su libreta': {siempre: ['{n}: «Todo lo que entra, lo anoto.»'], bien: ['{n}: «¡Me compro la casa en la costa!»'], mal: ['{n}: «Esto no me cierra.»']},
    'Una bibliotecaria con anteojos': {siempre: ['{n}: «Un poco de silencio, por favor.»'], bien: ['{n}: «Como dice el libro: paciencia.»'], mal: ['{n}: «Esto no estaba en ningún libro.»']},
    'Un oficinista pelado': {siempre: ['{n}: «Esto lo tiene que firmar mi jefe.»'], bien: ['{n}: «¡Con esto me jubilo antes!»'], mal: ['{n}: «Hoy no era mi día, y encima es lunes.»']},
    'Un enano barbudo': {siempre: ['{n}: «Mi oro no se toca.»', '{n}: «En la mina se gana de a poco.»'], bien: ['{n}: «Esto brilla más que una veta de oro.»']},
    'Un pibe flaquito': {siempre: ['{n}: «¿Así se juega?»'], bien: ['{n}: «¿Gané? ¿En serio gané?»'], mal: ['{n}: «Mi vieja me va a matar.»']},
  };
  // Lo que ven los jugadores: un parroquiano cualquiera, sin su personalidad (dueño, 2026-12-18: «las personalidades es algo que los jugadores no ven»).
  const NOMBRES_PARRO = ['El Tuerto', 'Un personaje misterioso', 'Una mujer voluptuosa', 'Una vieja con dos dientes', 'Un medio orco gordo y sudado',
    'Un marinero con un loro', 'Un enano barbudo', 'Una elfa oscura encapuchada', 'Un viejo lobo de mar', 'Un goblin con un garfio', 'Una pelirroja tatuada',
    'Un pibe flaquito', 'Un robot oxidado', 'Una señora con sombrero', 'Un cura sospechoso', 'Una gitana con anillos', 'Un mercader enano pelado',
    'Un soldado con una venda', 'Una moza de la taberna', 'Un bicho verde con antenas',
    'El Mosqui', 'Damián Rieme', 'Lautaro Rivero', 'Un paisano de boina y facón', 'Un sacerdote con olor a vino', 'Un paisano con su mate',
    'Un capitán pirata retirado', 'Un cantor de tangos', 'Un contrabandista de especias', 'Una monja que juega fuerte',
    'El enano Gavino', 'Coco Auto', 'Fabián Show', 'Billordo', 'Mirtha Legrand', 'El Pity', 'Iorio', 'Patricio, un linyera con un pato en la cabeza',
    'Un petiso vestido de Napoleón', 'Un tipo con banda presidencial', 'Barbudo de túnica y sandalias', 'Señora con collar de perlas',
    'Un elfo de traje impecable', 'Un poeta con la boina torcida', 'El Fua',
    'Un oficinista pelado', 'Un contador con su libreta', 'Una bibliotecaria con anteojos', 'Un viajante con ojeras', 'Un tipo sin afeitar con la corbata floja', 'Una jubilada con vestido de flores'];

  // La personalidad sugerida de cada nombre (dueño, 2026-12-19): el GM la puede cambiar antes de sentarlo.
  const PERS_DE = {};
  Object.entries({
    borracho: ['Un viejo lobo de mar', 'Un sacerdote con olor a vino', 'Una vieja con dos dientes', 'El Pity', 'Un medio orco gordo y sudado', 'El enano Gavino', 'Un elfo de traje impecable', 'Un poeta con la boina torcida', 'El Fua'],
    loco: ['Coco Auto', 'Patricio, un linyera con un pato en la cabeza', 'Fabián Show', 'Un petiso vestido de Napoleón', 'Un tipo con banda presidencial', 'Barbudo de túnica y sandalias', 'Señora con collar de perlas'],
    rico: ['Mirtha Legrand', 'Una señora con sombrero', 'Un mercader enano pelado', 'Un capitán pirata retirado', 'Una gitana con anillos', 'Una mujer voluptuosa'],
    bocon: ['Iorio', 'Un marinero con un loro', 'Una moza de la taberna', 'Un cantor de tangos', 'Un paisano con su mate', 'Billordo', 'Lautaro Rivero'],
    ventajera: ['El Tuerto', 'Un goblin con un garfio', 'Un contrabandista de especias', 'Un cura sospechoso', 'Una elfa oscura encapuchada', 'Un personaje misterioso', 'El Mosqui'],
    timbero: ['Una monja que juega fuerte', 'Un paisano de boina y facón', 'Un soldado con una venda', 'Una pelirroja tatuada', 'Un bicho verde con antenas', 'Un viajante con ojeras', 'Un tipo sin afeitar con la corbata floja', 'Una jubilada con vestido de flores'],
    prudente: ['Un enano barbudo', 'Un robot oxidado', 'Un pibe flaquito', 'Damián Rieme', 'Un oficinista pelado', 'Un contador con su libreta', 'Una bibliotecaria con anteojos'],
  }).forEach(([k, ns]) => ns.forEach(n => { PERS_DE[n] = k; }));

  const FR = {
    pasa: ['{n} golpea la mesa con los nudillos y pasa.', '{n} pasa sin decir nada.', '{n} bosteza y pasa.'],
    iguala: ['{n} pone {m} y no dice nada.', '{n} iguala con cara de póker.', '{n} empuja sus monedas al centro: {m}.'],
    sube: ['{n} sube {m} sin dudar.', '{n} tira {m} monedas al pozo y sonríe.', '{n} sube {m}: «¿Alguien tiene miedo?»'],
    ret: ['{n} se retira y pide otra cerveza.', '{n} tapa sus copas: «Hoy no».', '{n} deja sus copas y mira desde la silla, con los brazos cruzados.'],
    todo: ['{n} va con todo lo que tiene.', '{n} empuja todas sus monedas al centro.'],
    tabernero: ['El tabernero limpia un vaso y mira de reojo.', 'Alguien en la barra pide otra ronda.', 'Afuera llueve; adentro, los dados.', 'Un perro duerme debajo de la mesa.', 'Crepita el fuego de la chimenea.',
      'Se rompe un vaso en la barra.', 'Entra un viento frío cuando se abre la puerta.', 'Un músico afina la guitarra en un rincón.'],
  };
  // Los jugadores, sin gestos ni frases inventadas (dueño, 2026-12-20: «los jugadores van a expresar sus propias cosas a través del Discord»).
  const FR_PJ = {pasa: ['{n} pasa.'], iguala: ['{n} iguala: {m}.'], sube: ['{n} sube {m}.'], ret: ['{n} se retira.'], todo: ['{n} va con todo.']};
  const fr = (k, n, m, rnd, pj) => azar((pj ? FR_PJ : FR)[k], rnd).replace('{n}', n).replace('{m}', m);

  function log(D, t){ D.log = [String(t), ...(D.log || [])].slice(0, LOG_MAX); }

  // ---------- La mesa ----------
  // `aMano` (dueño, 2026-12-19: «que no se tiren solos»): cada uno tira su dado de cada copa con un botón (ver `tirarDado`).
  function mesaNueva({ante, aMano} = {}){
    return {v: 1, dadosAMano: !!aMano, ante: Math.max(1, Math.round(Number(ante) || 5)), casa: CASA, mano: 0, dealer: 0, fase: 'espera', copa: 0, turno: -1, apuesta: 0,
      act: [], pozo: 0, tope: 0, sillas: [], log: ['El tabernero abre la mesa de Tres copas.'], ganan: [], mostrar: false, liquidada: true, paso: 0, tiro: {n: 0, copa: 0}, pagos: [], sorteo: null, abre: '', abrioAntes: ''};
  }
  function silla({tipo, uid, fichaId, n, f, pers}){
    return {id: tipo === 'parro' ? 'p-' + Math.random().toString(36).slice(2, 8) : 'f-' + String(fichaId || uid || ''), tipo: tipo === 'parro' ? 'parro' : 'pj',
      uid: String(uid || ''), fichaId: String(fichaId || ''), n: String(n || 'Parroquiano').slice(0, 30), pers: tipo === 'parro' ? (PERSONAS[pers] ? pers : 'prudente') : '',
      f: Math.max(0, Math.round(Number(f) || 0)), fIni: 0, d: [null, null, null], x: [0, 0, 0], fuera: true, juega: false, puesto: 0, total: 0, sale: false, racha: 0, pillo: 0};
  }
  // Sentarse: si hay una mano en juego, espera a la próxima (juega: false).
  function sentar(D, s){
    if(D.sillas.length >= maxSillas(D)) return {error: `La mesa está llena (${maxSillas(D)} sillas).`};
    if(s.tipo === 'pj' && D.sillas.some(x => x.tipo === 'pj' && x.id === s.id)) return {error: 'Ese personaje ya está sentado.'};
    D.sillas.push(s);
    log(D, s.tipo === 'parro' ? `${s.n} se sienta a la mesa con ${s.f} monedas.` : `${s.n} se sienta a la mesa con ${s.f} doblones.`);
    return {ok: true};
  }
  // 👋 La despedida de un parroquiano que el tabernero saca de la mesa (dueño, 2026-12-20): un globo con lo que dice o hace, según su
  // personalidad (o una común), antes de que su tarjeta se vaya. Viaja en `D.adios` = {n, id, txt} para que todos vean la misma.
  const ADIOS = {
    prudente: ['{n}: «Bueno, mejor me voy mientras pueda.»', '{n} junta sus monedas en pilas prolijas y se va.', '{n}: «Mañana madrugo. Buenas noches.»', '{n}: «Ya perdí lo que me había propuesto perder.»'],
    bocon: ['{n}: «¡Me voy, pero esto no queda así!»', '{n}: «¡Les dejo la mesa, giles!»', '{n} se despide a los gritos de toda la taberna.'],
    ventajera: ['{n} se levanta sin decir nada y se pierde entre la gente.', '{n} se toca el sombrero: «Hasta la próxima.»', '{n}: «Ya nos vamos a volver a ver.»'],
    timbero: ['{n}: «¿Ya? ¡Una más, la última!»', '{n} se va mirando la mesa por encima del hombro.', '{n}: «Vuelvo enseguida…»'],
    loco: ['{n} se va caminando para atrás.', '{n}: «¡Me llaman de la luna!»', '{n} se despide de cada silla, una por una.'],
    borracho: ['{n} se levanta y se va tambaleando.', '{n}: «Me voy a dormir… ¿dónde era mi casa?»', '{n} se va balbuceando una canción y se lleva puesta una silla.'],
    rico: ['{n} bosteza: «Me aburrí.»', '{n} deja una moneda de propina y se va sin saludar.', '{n}: «Me esperan en otro lado.»'],
  };
  const ADIOS_COMUN = ['{n} se levanta y saluda con la mano.', '{n}: «Bueno, me voy yendo.»', '{n} vuelve a la barra.'];
  const ADIOS_DE = {
    'Coco Auto': '{n} arranca y se va haciendo los cambios.',
    'Patricio, un linyera con un pato en la cabeza': '{n} se va; el pato saluda con el ala.',
    'Un petiso vestido de Napoleón': '{n}: «¡Volveré!» Y se retira a su isla.',
    'Barbudo de túnica y sandalias': '{n} bendice la mesa y se va: «Al tercer día vuelvo».',
  };
  function despedida(s, rnd){
    if(ADIOS_DE[s.n] && (rnd || Math.random)() < 0.6) return ADIOS_DE[s.n].replace('{n}', s.n);
    const l = ADIOS[s.pers] && (rnd || Math.random)() < 3 / 4 ? ADIOS[s.pers] : ADIOS_COMUN;
    return azar(l, rnd).replace('{n}', s.n);
  }
  // Levantarse: entre manos sale ya; en una mano, se retira y sale al terminarla.
  function levantar(D, id){
    const i = D.sillas.findIndex(s => s.id === id);
    if(i < 0) return {error: 'No está sentado.'};
    const s = D.sillas[i];
    if(D.maniobra && D.maniobra.a === id) D.maniobra = null;   // se fue en medio de su avivada: queda sin hacer
    if(s.tipo === 'parro' && !(D.fase === 'fin' && !D.liquidada)){
      const txt = despedida(s);
      D.adiosN = (D.adiosN || 0) + 1; D.adios = {n: D.adiosN, id, txt};
      if(D.fase === 'apuesta' && s.juega) tic(D, id, txt);   // se queda sentado hasta que termine la mano: el globo va sobre su tarjeta
    }
    if(D.fase === 'apuesta' && s.juega){
      s.sale = true;
      if(!s.fuera){
        if(D.turno === i) return accion(D, i, 'ret', 0);
        s.fuera = true; log(D, `${s.n} se levanta de la mesa y deja lo apostado.`);
        if(vivos(D).length === 1) return {ok: true, ...ganar(D)};
        return revisarTiro(D);
      }
      return {ok: true};
    }
    if(D.fase === 'fin' && !D.liquidada) return {error: 'Esperá a que el tabernero pague la mano.'};
    D.sillas.splice(i, 1);
    log(D, `${s.n} se levanta de la mesa.`);   // sin decir con cuánto: nadie ve el oro de los demás
    if(D.fase === 'sorteo' || D.fase === 'apertura') revisarSorteo(D, id);
    return {ok: true};
  }

  // ---------- La mano ----------
  const enJuego = D => D.fase === 'apuesta' || D.fase === 'sanata' || D.fase === 'ajedrez';   // hay una mano en curso (de este juego, de Sanata o del ajedrez: comun/sanata.js, comun/ajedrez.js)
  const juegan = D => D.sillas.map((s, i) => i).filter(i => D.sillas[i].juega);
  const vivos = D => juegan(D).filter(i => !D.sillas[i].fuera);
  const suma = s => s.d.reduce((a, v, k) => a + (v || 0) + (s.x[k] || 0), 0);
  // Lo que todavía puede poner en esta mano. Sin tope de mesa (dueño, 2026-12-20: «Saca el tope»): como en el póker, cada uno puede poner
  // todo lo que tiene, y el que no llega va con todo y juega por un pozo aparte (`repartir`). Solo no tiene sentido poner más de lo que
  // puede llegar a igualar algún otro que sigue en la mano: eso volvería entero.
  function efectivo(D, i){
    const s = D.sillas[i];
    if(!s) return 0;
    const otros = vivos(D).filter(j => j !== i).map(j => D.sillas[j].total + D.sillas[j].f);
    if(!otros.length) return 0;
    return Math.max(0, Math.min(s.f, Math.max(...otros) - s.total));
  }
  function puedeEmpezar(D){
    if(D.fase === 'apuesta') return {error: 'Ya hay una mano en juego.'};
    if(D.fase === 'fin' && !D.liquidada) return {error: 'Falta que el tabernero pague la mano anterior.'};
    const quedan = D.sillas.filter(s => !s.sale);
    const pjs = quedan.filter(s => s.tipo === 'pj' && s.f >= D.ante);
    if(!pjs.length) return {error: `Hace falta al menos un personaje con ${D.ante} doblones para la entrada.`};
    const listos = quedan.filter(s => s.f >= D.ante);
    if(listos.length < 2) return {error: 'Hacen falta dos con monedas para la entrada.'};
    return {ok: true};
  }
  // Una mano nueva (sobre la misma mesa): saca a los que se levantaron, cobra la entrada, tira la primera copa y abre la ronda.
  // `o.ante`: la entrada que eligió quien abre; `o.abre`: el id de su silla (reparte él: habla primero el de al lado).
  function manoNueva(D, rnd, o){
    o = o || {};
    const anteAntes = D.ante;
    if(o.ante != null) D.ante = Math.max(1, Math.round(Number(o.ante) || 1));
    const p = puedeEmpezar(D);
    if(p.error){ D.ante = anteAntes; return p; }
    const antes = D.sillas.length;
    D.sillas = D.sillas.filter(s => !s.sale);
    if(D.mano > 0 && D.sillas.length) D.dealer = (D.dealer + 1) % D.sillas.length;
    if(antes !== D.sillas.length) D.dealer = 0;
    if(o.abre){ const k = D.sillas.findIndex(s => s.id === o.abre); if(k >= 0) D.dealer = k; }
    D.mano += 1; D.fase = 'apuesta'; D.pozo = 0; D.apuesta = 0; D.subidas = 0; D.ganan = []; D.mostrar = false; D.liquidada = false; D.pagos = []; D.sabe = []; D.maniobra = null;
    D.sillas.forEach(s => {
      Object.assign(s, {d: [null, null, null], x: [0, 0, 0], puesto: 0, total: 0, fIni: s.f, mana: false, orgullo: false, robo: 0, pescado: false});
      if(s.trajo == null) s.trajo = s.f;   // con cuánto empezó la noche (para irse solo)
      s.juega = s.f >= D.ante;
      s.fuera = !s.juega;
      if(s.juega){ s.f -= D.ante; s.total = D.ante; D.pozo += D.ante; }
    });
    log(D, `— Mano ${D.mano} —`);
    if(rnd && (rnd() < 0.35)) log(D, azar(FR.tabernero, rnd));
    log(D, `Cada uno pone ${D.ante} en el pozo; el tabernero se guarda ${D.casa}.`);
    tirarCopa(D, 0, rnd);
    if(!porTirar(D).length) ronda(D, rnd);
    D.paso = (D.paso || 0) + 1;
    return {ok: true};
  }
  function tirarCopa(D, k, rnd){
    D.copa = k;
    if(D.dadosAMano){
      D.sillas.forEach(s => { if(s.juega && !s.fuera){ s.d[k] = null; s.x[k] = 0; } });
      D.porTirar = D.sillas.filter(s => s.juega && !s.fuera).map(s => s.id);
      D.turno = -1; D.esperaTiro = true;
      D.tiro = {n: ((D.tiro && D.tiro.n) || 0) + 1, copa: k, aMano: true};
      log(D, k < 2 ? `${COPA[k]} · ${DADO[k]}: cada uno tira su dado y lo espía debajo del cubilete.` : `${COPA[k]} · ${DADO[k]}: cada uno tira su dado, a la vista.`);
      return;
    }
    D.sillas.forEach(s => {
      if(!s.juega || s.fuera) return;
      const v = tir(CARAS[k], rnd);
      s.d[k] = v;
      s.x[k] = v === CARAS[k] ? tir(CARAS[k], rnd) : 0;
    });
    D.tiro = {n: ((D.tiro && D.tiro.n) || 0) + 1, copa: k};
    log(D, k < 2 ? `${COPA[k]} · ${DADO[k]}: cada uno espía su dado debajo del cubilete.` : `${COPA[k]} · ${DADO[k]}: los dados quedan a la vista.`);
    if(k === 2) D.sillas.forEach(s => { if(s.juega && !s.fuera && s.x[2]) log(D, `¡Invita la casa! ${s.n} sacó un 6 y vuelve a tirar: +${s.x[2]}.`); });
  }
  // Los que todavía tienen que tirar el dado de esta copa (mesa con dados a mano).
  function porTirar(D){
    if(!D.dadosAMano || D.fase !== 'apuesta') return [];
    return (D.porTirar || []).filter(id => D.sillas.some(s => s.id === id && s.juega && !s.fuera));
  }
  // Uno tira su dado de la copa de ahora (`v`). Si saca el máximo, invita la casa: queda en la lista y su próxima tirada es la de más
  // (dueño, 2026-12-19: «que aparezca otro botón para tirarlo a mano»); con `x` se dan las dos juntas. Cuando tiraron todos, arranca la
  // ronda de apuestas.
  function tirarDado(D, id, v, x, rnd){
    const k = D.copa, c = CARAS[k], faltan = porTirar(D);
    if(!faltan.includes(id)) return {error: D.fase === 'apuesta' ? 'Ese dado ya está tirado.' : 'No hay una mano en juego.'};
    const s = D.sillas.find(o => o.id === id), dd = n => Math.max(1, Math.min(c, Math.round(Number(n) || 1)));
    if(s.d[k] == null){
      s.d[k] = dd(v); s.x[k] = 0;
      if(k === 2) log(D, `🎲 ${s.n} saca un ${s.d[k]} en el ${DADO[k]}.`); else log(D, `🎲 ${s.n} tira su ${DADO[k]}.`);
      if(s.d[k] === c){
        // (en las copas tapadas no va a la crónica: lo ve solo el que tira, dueño, 2026-12-22)
        if(x == null){ if(k === 2) log(D, `¡Invita la casa! ${s.n} sacó el máximo en el ${DADO[k]}: tira otro y se lo suma.`); return {ok: true, extra: true}; }
        s.x[k] = dd(x);
      }
    } else s.x[k] = dd(v);   // la de más (invita la casa)
    if(s.x[k] && k === 2) log(D, `¡Invita la casa! ${s.n} suma +${s.x[k]}.`);
    D.porTirar = faltan.filter(o => o !== id);
    return revisarTiro(D, rnd);
  }
  // ¿Le falta la tirada de más (sacó el máximo)?
  const faltaExtra = (D, id) => { const s = D.sillas.find(o => o.id === id); return !!s && porTirar(D).includes(id) && s.d[D.copa] === CARAS[D.copa]; };
  // Si ya no falta nadie (tiraron todos, o se fue el que faltaba), empieza la ronda de apuestas.
  function revisarTiro(D, rnd){
    if(!D.esperaTiro || D.fase !== 'apuesta') return {ok: true};
    D.porTirar = porTirar(D);
    if(D.porTirar.length) return {ok: true};
    D.esperaTiro = false;
    D.paso = (D.paso || 0) + 1;
    return {ok: true, ...ronda(D, rnd)};
  }
  function necesita(D, i){
    const s = D.sillas[i];
    return !!s && s.juega && !s.fuera && efectivo(D, i) > 0 && (!D.act.includes(i) || s.puesto < D.apuesta);
  }
  function siguiente(D, desde){
    const n = D.sillas.length;
    for(let k = 1; k <= n; k++){ const j = (desde + k + n) % n; if(necesita(D, j)) return j; }
    return -1;
  }
  function ronda(D, rnd){
    D.subidas = (D.subidas || 0) + (D.apuesta || 0);   // 🦊 lo que se subió en la ronda que termina (para la multa del pillómetro)
    D.apuesta = 0; D.act = [];
    D.sillas.forEach(s => { if(s.juega && (s.pillo || 0) < 0) s.pillo += 1; });   // 🦊 lo negativo se va olvidando
    D.sillas.forEach(s => { s.puesto = 0; });
    // Con uno solo que todavía puede poner (los demás fueron con todo), no hay apuesta: sigue la próxima copa.
    const conFichas = vivos(D).filter(i => efectivo(D, i) > 0);
    const j = conFichas.length >= 2 ? siguiente(D, D.dealer) : -1;
    if(j < 0){ D.turno = -1; return seguir(D, rnd); }
    D.turno = j;
    return {};
  }
  function seguir(D, rnd){
    if(vivos(D).length <= 1) return ganar(D);
    const j = D.turno >= 0 ? siguiente(D, D.turno) : -1;
    if(j < 0){
      if(D.copa < 2){ tirarCopa(D, D.copa + 1, rnd); return porTirar(D).length ? {} : ronda(D, rnd); }
      return ganar(D);
    }
    D.turno = j;
    return {};
  }
  // tipo: 'igu' (pasar / igualar) | 'sub' (m: cuánto sube por encima de lo que hay que poner) | 'ret'.
  function accion(D, i, tipo, m, rnd){
    if(D.fase !== 'apuesta') return {error: 'No hay una mano en juego.'};
    if(D.turno !== i) return {error: 'No es tu turno.'};
    if(D.maniobra) return {error: 'Primero terminá la avivada.'};
    const s = D.sillas[i], dif = D.apuesta - s.puesto, ef = efectivo(D, i);
    const pj = s.tipo === 'pj';
    let hizo = {t: 'ret', m: 0};   // su última jugada, para el menú de la tarjeta (T9)
    if(tipo === 'ret'){ s.fuera = true; log(D, fr('ret', s.n, '', rnd, pj)); }
    else{
      const quiere = tipo === 'sub' ? dif + Math.max(1, Math.round(Number(m) || 0)) : dif;
      const pagar = Math.max(0, Math.min(quiere, ef));
      s.f -= pagar; s.puesto += pagar; s.total += pagar; D.pozo += pagar;
      const todo = efectivo(D, i) === 0 && pagar > 0;
      hizo = s.puesto > D.apuesta ? {t: 'sub', m: s.puesto - D.apuesta, todo} : {t: dif > 0 ? 'igu' : 'pasa', m: pagar, todo};
      if(s.puesto > D.apuesta){ log(D, fr('sube', s.n, s.puesto - D.apuesta, rnd, pj)); D.apuesta = s.puesto; D.act = []; }
      else log(D, dif > 0 ? fr('iguala', s.n, pagar, rnd, pj) : fr('pasa', s.n, '', rnd, pj));
      if(efectivo(D, i) === 0 && pagar > 0) log(D, fr('todo', s.n, '', rnd, pj));
    }
    s.orgullo = false;
    if(s.pers === 'rico') s.aburre = tipo === 'sub' ? 0 : (s.aburre || 0) + 1;   // turnos seguidos sin subir
    D.act.push(i);
    D.paso = (D.paso || 0) + 1;
    s.ult = {...hizo, mano: D.mano || 0, copa: D.copa, paso: D.paso};
    const r = seguir(D, rnd);
    return {ok: true, ...r};
  }
  // «Acaba de subir 25», «Igualó 25»…: lo último que hizo en esta copa ('' = todavía nada).
  function ultimaJugadaTxt(D, s, mio){
    const u = s && s.ult;
    if(!u || u.mano !== (D.mano || 0) || u.copa !== D.copa || D.fase !== 'apuesta') return '';
    if(u.t === 'ret') return mio ? 'Te retiraste' : 'Se retiró';
    const ya = u.paso === D.paso, todo = u.todo ? ', con todo' : '';
    const V = {sub: ['subir', 'Subió', 'Subiste'], igu: ['igualar', 'Igualó', 'Igualaste'], pasa: ['pasar', 'Pasó', 'Pasaste']}[u.t];
    if(!V) return '';
    return `${ya ? (mio ? 'Acabás de ' : 'Acaba de ') + V[0] : V[mio ? 2 : 1]}${u.m ? ' ' + u.m : ''}${todo}`;
  }
  // Lo que se lleva cada uno (pozos aparte para quien fue con todo con menos). → [{i, gana}] y `D.ganan` (los del pozo grande).
  function repartir(D){
    const js = juegan(D), vs = vivos(D);
    const total = js.reduce((a, i) => a + D.sillas[i].total, 0);
    const gana = new Map();
    let casa = Math.min(D.casa, total);
    const niveles = [...new Set(vs.map(i => D.sillas[i].total))].sort((a, b) => a - b);
    let prev = 0, ultimos = vs, repartido = 0, primeros = null;
    niveles.forEach(L => {
      let parte = js.reduce((a, i) => a + Math.min(D.sillas[i].total, L) - Math.min(D.sillas[i].total, prev), 0);
      repartido += parte;
      if(casa){ const c = Math.min(casa, parte); parte -= c; casa -= c; }
      const eleg = vs.filter(i => D.sillas[i].total >= L);
      const mejor = Math.max(...eleg.map(i => suma(D.sillas[i])));
      const ws = vs.length === 1 ? eleg : eleg.filter(i => suma(D.sillas[i]) === mejor);
      if(!primeros) primeros = ws;
      const c = Math.floor(parte / ws.length);
      ws.forEach(i => gana.set(i, (gana.get(i) || 0) + c));
      ultimos = ws; prev = L;
    });
    // Lo que sobra por encima (alguien que se retiró había puesto más): para los últimos ganadores.
    const sobra = total - repartido;
    if(sobra > 0 && ultimos.length){ const c = Math.floor(sobra / ultimos.length); ultimos.forEach(i => gana.set(i, (gana.get(i) || 0) + c)); }
    D.ganan = primeros || [];
    return js.map(i => ({i, gana: gana.get(i) || 0}));
  }
  function ganar(D){
    const mostrar = vivos(D).length > 1;
    D.mostrar = mostrar; D.fase = 'fin'; D.turno = -1; D.porTirar = []; D.esperaTiro = false;
    const robado = D.sillas.reduce((a, s) => a + (s.juega ? (s.robo || 0) : 0), 0);
    if(robado > 0) log(D, `🪙 Al contar el pozo faltan ${robado} monedas… nadie vio quién fue.`);
    if(mostrar) log(D, `Se levantan las copas. ${vivos(D).map(i => `${D.sillas[i].n}: ${suma(D.sillas[i])}`).join(' · ')}.`);
    // Recién ahora se descubre a los que espiaron sin que los pescaran, si el dado se muestra (T7, dueño, 2026-12-25).
    if(mostrar) (D.sabe || []).filter(x => x.callado).forEach(x => {
      const q = D.sillas.find(s => s.id === x.q), de = vivos(D).map(i => D.sillas[i]).find(s => s.id === x.de);
      if(q && de) log(D, `👁 ¡${q.n} le había espiado el ${DADO[x.k]} a ${de.n}!`);
    });
    const reparto = repartir(D);
    reparto.forEach(({i, gana}) => { D.sillas[i].f += gana; });
    // Para la celebración (taberna.js): lo que se lleva cada uno (por id: las sillas se pueden reacomodar) y el pozo antes de vaciarlo.
    D.premios = reparto.filter(r => r.gana > 0).map(r => ({id: D.sillas[r.i].id, gana: r.gana}));
    D.pozoFin = D.pozo;
    const entregado = reparto.reduce((a, r) => a + r.gana, 0);
    const ws = D.ganan.map(i => D.sillas[i].n);
    const g = D.ganan.length ? reparto.find(r => r.i === D.ganan[0]).gana : 0;
    log(D, `${ws.join(' y ')} se ${D.ganan.length > 1 ? 'reparten' : 'lleva'} el pozo${D.ganan.length > 1 ? '' : `: ${g}`}${D.pozo - entregado > 0 ? ` (el tabernero se queda ${D.pozo - entregado})` : ''}.`);
    reparto.filter(r => !D.ganan.includes(r.i) && r.gana > 0).forEach(r => log(D, `${D.sillas[r.i].n} recupera ${r.gana} del pozo aparte.`));
    D.sillas.forEach((s, i) => {
      if(!s.juega) return;
      s.racha = D.ganan.includes(i) ? (s.racha || 0) + 1 : 0;
      s.pierde = D.ganan.includes(i) ? 0 : (s.pierde || 0) + 1;
      if(s.tipo === 'parro' && s.f < D.ante){ s.sale = true; log(D, `${s.n} se quedó sin monedas y vuelve a la barra.`); }
    });
    irseSolos(D, reparto);
    D.pozo = 0;
    D.paso = (D.paso || 0) + 1;
    return {fin: true};
  }
  // 👋 Algunos parroquianos se van solos, según su personalidad (dueño, 2026-12-21). Al terminar la mano, nunca en la primera de la noche y a
  // lo sumo uno por mano. `trajo`: con cuánto empezó la noche (o lo que le puso el GM). El GM lo puede volver a sentar.
  const IRSE = {
    prudente: [{si: (s) => s.f >= 1.5 * s.trajo, p: 0.3, txt: '{n}: «Me llevo lo ganado, que mañana se madruga.»'},
      {si: (s) => s.f <= s.trajo / 2, p: 0.25, txt: '{n}: «Hasta acá llego; lo que queda es para la cena.»'}],
    bocon: [{si: (s) => (s.pierde || 0) >= 3 && s.f < s.trajo / 2, p: 0.15, txt: '{n} se va ofendido: «¡Esta mesa está arreglada!»'},
      {si: (s, gana, D) => gana > 3 * (Number(D.ante) || 5), p: 0.1, txt: '{n}: «¡Me voy a contarlo a la otra mesa!»'}],
    // el Astuto se esfuma si lo pescaron en una avivada y le quedó el pillo en −3 o menos (dueño)
    ventajera: [{si: (s) => s.pescado && (s.pillo || 0) <= -3, p: 0.3, txt: '{n} se esfuma antes de que le pregunten nada.'},
      {si: (s) => s.f >= 1.5 * s.trajo, p: 0.2, txt: '{n} se levanta sin decir nada y se pierde entre la gente.'}],
    // el Borracho, cuando ya es tarde (de la mano 6 en adelante)
    borracho: [{si: (s, gana, D) => (Number(D.mano) || 0) >= 6, p: 0.15, txt: '{n}: «Me voy a dormir… ¿dónde era mi casa?»'}],
    // el Loco, porque sí
    loco: [{si: () => true, p: 0.2, txt: '{n}: «¡Mi planeta me necesita!»'}],
    // el Rico, de aburrido (de la mano 5 en adelante) o si perdió más de la mitad de lo que trajo (dueño, 2026-12-21)
    rico: [{si: (s) => s.f < s.trajo / 2, p: 0.3, txt: '{n} se ofende y se levanta: «Esta mesa no está a mi altura.»'},
      {si: (s, gana, D) => (Number(D.mano) || 0) >= 5, p: 0.15, txt: '{n} bosteza y se levanta: «Me aburrí.»'}],
  };
  function irseSolos(D, reparto, rnd){
    rnd = rnd || Math.random;
    if((Number(D.mano) || 0) <= 1) return null;
    const gana = new Map((reparto || []).map(r => [r.i, r.gana]));
    const cand = D.sillas.map((s, i) => i).filter(i => { const s = D.sillas[i]; return s.tipo === 'parro' && s.juega && !s.sale && IRSE[s.pers] && s.trajo > 0; });
    for(let k = cand.length - 1; k > 0; k--){ const j = Math.floor(rnd() * (k + 1)); [cand[k], cand[j]] = [cand[j], cand[k]]; }
    for(const i of cand){
      const s = D.sillas[i];
      const r = IRSE[s.pers].find(c => c.si(s, gana.get(i) || 0, D));
      if(r && rnd() < r.p){
        const txt = r.txt.replace('{n}', s.n);
        s.sale = true; log(D, `👋 ${txt}`);
        D.adiosN = (D.adiosN || 0) + 1; D.adios = {n: D.adiosN, id: s.id, txt};
        return s.id;
      }
    }
    return null;
  }
  // Lo que ganó o perdió cada personaje en esta mano (lo que se paga con DDE reales).
  function deltas(D){
    return D.sillas.filter(s => s.tipo === 'pj' && s.juega && !s.casa).map(s => ({id: s.id, uid: s.uid, fichaId: s.fichaId, n: s.n, delta: s.f - s.fIni})).filter(x => x.delta !== 0);
  }

  // ---------- 🎲 Quién abre la mano (dueño, 2026-12-18) ----------
  // Antes de cada mano, los sentados tiran un d20: el que saca más abre la mano y elige la entrada (con ella se miden las subidas de los
  // parroquianos). Empate: piedra, papel o tijera entre los empatados. El que abrió la mano anterior no entra en la disputa (salvo que
  // no haya nadie más). Desde el 2026-12-20 (dueño) tiran también los parroquianos (el GM, o solos), y si abre uno elige la entrada con
  // `anteParro`.
  const PPT = {piedra: {icono: '✊', nombre: 'piedra', gana: 'tijera'}, papel: {icono: '✋', nombre: 'papel', gana: 'piedra'}, tijera: {icono: '✌', nombre: 'tijera', gana: 'papel'}};
  // ¿Se puede sortear? (dos con monedas, al menos un personaje).
  function puedeSortear(D){
    if(D.fase === 'apuesta') return {error: 'Ya hay una mano en juego.'};
    if(D.fase === 'fin' && !D.liquidada) return {error: 'Falta que el tabernero pague la mano anterior.'};
    const quedan = D.sillas.filter(s => !s.sale && s.f >= 1);
    if(!quedan.some(s => s.tipo === 'pj')) return {error: 'Hace falta al menos un personaje con doblones.'};
    if(quedan.length < 2) return {error: 'Hacen falta dos con monedas.'};
    return {ok: true};
  }
  function iniciarSorteo(D){
    const p = puedeSortear(D);
    if(p.error) return p;
    D.sillas = D.sillas.filter(s => !s.sale);
    // La primera mano de la mesa la abren solo los jugadores (dueño, 2026-12-20: así hay una entrada de referencia para los parroquianos);
    // desde la segunda, también los parroquianos.
    const conF = D.sillas.filter(s => s.f >= 1), soloPj = !D.mano && conF.some(s => s.tipo === 'pj');
    const pjs = conF.filter(s => !soloPj || s.tipo === 'pj').map(s => s.id);   // (el nombre quedó de cuando tiraban solo los personajes)
    const sin = pjs.filter(id => id !== D.abrioAntes);
    const quienes = sin.length ? sin : pjs;
    D.fase = 'sorteo'; D.abre = ''; D.turno = -1; D.ganan = []; D.mostrar = false; D.pozo = 0; D.sabe = [];
    D.sillas.forEach(s => { Object.assign(s, {d: [null, null, null], x: [0, 0, 0], puesto: 0, total: 0, juega: false, fuera: true}); });
    D.sorteo = {quienes, tiros: {}, ppt: null};
    log(D, `— Mano ${D.mano + 1}: ¿quién abre? —`);
    if(D.abrioAntes && sin.length && sin.length < pjs.length) log(D, `${(D.sillas.find(s => s.id === D.abrioAntes) || {}).n || 'Quien abrió'} abrió la mano anterior: esta vez no tira.`);
    D.paso = (D.paso || 0) + 1;
    return revisarSorteo(D);
  }
  const nombreDe = (D, id) => (D.sillas.find(s => s.id === id) || {}).n || '?';
  function ganaSorteo(D, id){
    D.fase = 'apertura'; D.abre = id; D.sorteo.ppt = null;
    log(D, `${nombreDe(D, id)} abre la mano: elige la entrada.`);
    return {ok: true};
  }
  // Mira si ya se puede decidir (todos tiraron, todos eligieron) y lo decide. `seFue`: la silla que se acaba de levantar.
  function revisarSorteo(D, seFue){
    if(!D.sorteo) return {};
    const S = D.sorteo, sentado = id => D.sillas.some(s => s.id === id);
    if(D.fase === 'apertura'){
      if(seFue === D.abre){ D.fase = 'sorteo'; D.abre = ''; }   // el que abría se fue: se vuelve a sortear
      else return {};
    }
    S.quienes = S.quienes.filter(sentado);
    if(!S.quienes.length){ const r = iniciarSorteo(D); return r.error ? (D.fase = 'espera', r) : r; }
    if(S.quienes.length === 1){ log(D, `${nombreDe(D, S.quienes[0])} es el único que puede abrir: no hace falta tirar.`); return ganaSorteo(D, S.quienes[0]); }
    if(S.ppt){
      S.ppt.quienes = S.ppt.quienes.filter(sentado);
      if(S.ppt.quienes.length === 1) return ganaSorteo(D, S.ppt.quienes[0]);
      if(!S.ppt.quienes.every(id => S.ppt.elige[id])) return {};
      const signos = new Set(S.ppt.quienes.map(id => S.ppt.elige[id]));
      const txt = S.ppt.quienes.map(id => `${nombreDe(D, id)} ${PPT[S.ppt.elige[id]].icono}`).join(' · ');
      // Lo que salió en esta ronda, para que cada pantalla lo revele con la animación del mapa (comun/ppt.js, dueño 2026-12-20).
      const ult = (gana, siguen) => { S.pptUlt = {n: ((S.pptUlt && S.pptUlt.n) || 0) + 1, ronda: S.ppt.ronda || 1, quienes: S.ppt.quienes.slice(), elige: {...S.ppt.elige}, gana, siguen}; };
      if(signos.size !== 2){
        ult('', S.ppt.quienes.slice());
        log(D, `${txt}: empate, otra vez.`);
        S.ppt = {quienes: S.ppt.quienes, elige: {}, ronda: (S.ppt.ronda || 1) + 1};
        D.paso = (D.paso || 0) + 1;
        return {};
      }
      const [a, b] = [...signos], gana = PPT[a].gana === b ? a : b;
      const siguen = S.ppt.quienes.filter(id => S.ppt.elige[id] === gana);
      ult(gana, siguen);
      log(D, `${txt}: ${PPT[gana].nombre} gana.`);
      if(siguen.length === 1) return ganaSorteo(D, siguen[0]);
      S.ppt = {quienes: siguen, elige: {}, ronda: (S.ppt.ronda || 1) + 1};
      log(D, `Siguen ${siguen.map(id => nombreDe(D, id)).join(' y ')}: piedra, papel o tijera.`);
      D.paso = (D.paso || 0) + 1;
      return {};
    }
    if(!S.quienes.every(id => S.tiros[id] != null)) return {};
    const max = Math.max(...S.quienes.map(id => S.tiros[id]));
    const top = S.quienes.filter(id => S.tiros[id] === max);
    log(D, `🎲 ${S.quienes.map(id => `${nombreDe(D, id)}: ${S.tiros[id]}`).join(' · ')}.`);
    if(top.length === 1) return ganaSorteo(D, top[0]);
    S.ppt = {quienes: top, elige: {}, ronda: 1};
    log(D, `Empate en ${max} entre ${top.map(id => nombreDe(D, id)).join(' y ')}: piedra, papel o tijera.`);
    D.paso = (D.paso || 0) + 1;
    return {};
  }
  function tirarSorteo(D, id, v){
    if(D.fase !== 'sorteo' || !D.sorteo || D.sorteo.ppt) return {error: 'No es momento de tirar.'};
    if(!D.sorteo.quienes.includes(id)) return {error: 'Esta vez no tirás.'};
    if(D.sorteo.tiros[id] != null) return {error: 'Ya tiraste.'};
    D.sorteo.tiros[id] = Math.max(1, Math.min(20, Math.round(Number(v) || 1)));
    D.paso = (D.paso || 0) + 1;
    return {ok: true, ...revisarSorteo(D)};
  }
  function elegirPPT(D, id, signo){
    const P = D.sorteo && D.sorteo.ppt;
    if(D.fase !== 'sorteo' || !P) return {error: 'No hay piedra, papel o tijera.'};
    if(!P.quienes.includes(id)) return {error: 'No estás en el desempate.'};
    if(P.elige[id]) return {error: 'Ya elegiste.'};
    if(!PPT[signo]) return {error: '¿Piedra, papel o tijera?'};
    P.elige[id] = signo;
    D.paso = (D.paso || 0) + 1;
    return {ok: true, ...revisarSorteo(D)};
  }
  // La entrada que elige un parroquiano que abre: la de la mano anterior (dueño, 2026-12-20: «se va a usar como referencia de alto, bajo,
  // mediano la entrada de la mesa anterior»; la primera mano la abren los jugadores y la referencia es 5; una mesa solo de parroquianos no se puede repartir), según su personalidad: el Prudente la mitad, el Bocón y el Ventajero eso (el Ventajero, una de cada cinco, una vez y media:
  // chamulla), el Timbero una vez y media y un cuarto más por cada mano seguida que viene ganando, el Borracho al azar entre la mitad y el
  // doble, y el Rico aburrido el doble. Mínimo 1, sin pasar la entrada más alta (`anteMax`).
  const ANTE_PERS = {prudente: 0.5, bocon: 1, ventajera: 1, timbero: 1.5, borracho: 1, rico: 2, loco: 1};
  const anteBase = D => D.mano ? Math.max(1, Number(D.ante) || 5) : 5;
  function anteParro(D, id, rnd){
    rnd = rnd || Math.random;
    const s = D.sillas.find(x => x.id === id);
    let m = ANTE_PERS[s && s.pers] || 1;
    if(s && s.pers === 'ventajera' && rnd() < 0.2) m = 1.5;
    if(s && s.pers === 'timbero') m += 0.25 * (s.racha || 0);
    if(s && s.pers === 'borracho') m = 0.5 + rnd() * 1.5;
    if(s && s.pers === 'loco') m = 0.2 + rnd() * 2.8;
    return Math.max(1, Math.min(anteMax(D), Math.round(anteBase(D) * m)));
  }
  // Lo más alto que puede elegir de entrada quien abre: lo que tiene el personaje sentado que menos tiene, para que ninguno quede afuera de
  // la mano por no poder pagarla. Es solo para la entrada: después cada uno apuesta lo que quiera (sin tope, 2026-12-20).
  function anteMax(D){
    const pjs = D.sillas.filter(s => s.tipo === 'pj' && s.f >= 1);
    return pjs.length ? Math.min(...pjs.map(s => s.f)) : 1;
  }
  function abrirMano(D, id, ante, rnd){
    if(D.fase !== 'apertura' || D.abre !== id) return {error: 'No te toca abrir.'};
    const a = Math.round(Number(ante) || 0);
    if(a < 1) return {error: 'La entrada es de al menos 1.'};
    if(a > anteMax(D)) return {error: `La entrada no puede pasar de ${anteMax(D)} (lo que tiene el personaje que menos tiene, para que nadie quede afuera).`};
    log(D, `${nombreDe(D, id)} pone la entrada en ${a}.`);
    D.abrioAntes = id; D.sorteo = null;
    return manoNueva(D, rnd, {ante: a, abre: id});
  }
  // Las subidas de los parroquianos se miden con la entrada (P483: con entrada 5, como siempre; con 20, cuatro veces más).
  const escala = D => Math.max(0.2, (Number(D.ante) || 5) / 5);

  // ---------- Los parroquianos ----------
  // Qué tan bien viene (lo que sabe de su mano contra lo que se ve de los demás): positivo = mejor que el mejor rival.
  // `conSabe`: los dados ajenos que espió (o que le mostraron) cuentan con su valor; los demás, con lo esperado.
  function fuerza(D, i, conSabe = true){
    const s = D.sillas[i];
    const mio = [0, 1, 2].reduce((a, k) => a + (s.d[k] != null ? s.d[k] + s.x[k] : ESPERADO[k]), 0);
    const rivales = vivos(D).filter(j => j !== i).map(j => {
      const r = D.sillas[j];
      return [0, 1, 2].reduce((a, k) => a + (r.d[k] != null && (k === 2 || (conSabe && sabe(D, s.id, r.id, k))) ? r.d[k] + r.x[k] : ESPERADO[k]), 0);
    });
    return rivales.length ? mio - Math.max(...rivales) : 0;
  }
  // 🍺 El Borracho ve doble (dueño, 2026-12-20: «al borracho podemos buscarle algún matiz»): mira sus dados, pero con un error de hasta
  // ±N en cómo cree que viene, que crece con cada mano de la noche (de ±6 en la primera hasta ±18).
  const errorBorracho = D => 6 + 1.5 * Math.min(8, Math.max(0, (Number(D && D.mano) || 1) - 1));
  // Una frase o un gesto de su turno, según cómo cree que le va (`bien`), con las reglas de su personalidad (el Astuto al revés; el Rico, al azar).
  function ticSegun(D, i, bien, rnd){
    rnd = rnd || Math.random;
    const s = D.sillas[i], P = PERSONAS[s.pers] || PERSONAS.prudente;
    if(P.mienteTic && rnd() < P.mienteTic) bien = !bien;
    if(P.ticAzar) bien = rnd() < 0.5;
    const F = FRASES_DE[s.n], propias = F ? [...(F.siempre || []), ...(F[bien ? 'bien' : 'mal'] || [])] : [];
    return azar(propias.length && rnd() < 1 / 3 ? propias : (rnd() < 1 / 4 ? TIC_COMUN : P.tic)[bien ? 'bien' : 'mal'], rnd).replace('{n}', s.n);
  }
  // (dueño, 2026-12-21) El GM que juega a mano a un parroquiano: el gesto que va con la jugada que eligió (subir = cree que le va bien;
  // retirarse = mal; pasar o igualar = lo que cree de sus dados), con las reglas de su personalidad.
  function ticPara(D, i, tipo, rnd){
    const s = D.sillas[i], P = PERSONAS[s.pers] || PERSONAS.prudente;
    let q = s.pers === 'timbero' ? Math.max(fuerza(D, i), fuerza(D, i, false)) : fuerza(D, i);
    if(P.veDoble) q += ((rnd || Math.random)() - 0.5) * 2 * errorBorracho(D);
    return ticSegun(D, i, tipo === 'sub' ? true : tipo === 'ret' ? false : q >= 0, rnd);
  }
  // Todo lo que puede decir o hacer en su turno, para la botonera del GM: lo de cuando le va bien, lo de cuando le va mal y lo suyo.
  function ticsDe(D, i){
    const s = D.sillas[i], P = PERSONAS[s.pers] || PERSONAS.prudente, F = FRASES_DE[s.n] || {}, n = t => t.replace('{n}', s.n);
    const otros = D.sillas.filter(x => x.id !== s.id && !x.sale).map(x => x.n), vec = vecinosDe(D, s.id);
    const suyo = (GESTOS_DE[s.n] || []).filter(g => (otros.length || !g[0].includes('{otro}')) && (vec.length || !g[0].includes('{vecino}')))
      .map(g => n(g[0]).replace('{otro}', azar(otros, Math.random) || '').replace('{vecino}', azar(vec, Math.random) || ''));
    return {bien: [...(F.bien || []), ...P.tic.bien].map(n), mal: [...(F.mal || []), ...P.tic.mal].map(n), suyo: [...(F.siempre || []).map(n), ...suyo]};
  }
  // La avivada que haría ahora si jugara solo (sin tirar la chance: la que elegiría si se anima), o null. No toca la mesa.
  function avivadaSugerida(D, i, rnd){
    const C = JSON.parse(JSON.stringify(D)), s = C.sillas[i];
    if(!s || s.tipo !== 'parro' || puedeMana(C, i).error || C.maniobra) return null;
    const r0 = rnd || Math.random;
    let primero = true;
    manaParro(C, i, () => { if(primero){ primero = false; return 0; } return r0(); });
    return C.maniobra ? {tipo: C.maniobra.tipo, b: C.maniobra.b, cuanto: C.maniobra.cuanto} : null;
  }
  // → {tipo, m, tic} (tic: una frase para la crónica, o '').
  function decidir(D, i, rnd){
    rnd = rnd || Math.random;
    const s = D.sillas[i], P = PERSONAS[s.pers] || PERSONAS.prudente;
    const dif = D.apuesta - s.puesto, ef = efectivo(D, i), libre = Math.max(0, ef - dif);
    // El Timbero solo usa lo que espió si es una buena noticia (dueño, 2026-12-19); el Borracho mira sus dados pero ve doble; el Loco, ni los mira.
    let q = s.pers === 'timbero' ? Math.max(fuerza(D, i), fuerza(D, i, false)) : fuerza(D, i);
    if(P.veDoble) q += (rnd() - 0.5) * 2 * errorBorracho(D);   // lo que cree, no lo que tiene
    const q0 = q;   // antes del chamullo del Astuto (para `porqueDe`)
    let tipo = 'igu', m = 0;
    const k = escala(D);
    const sube = n => { const v = Math.min(libre, Math.max(1, Math.round(n * k))); if(v > 0){ tipo = 'sub'; m = v; } };
    const subeFijo = f => { const v = Math.min(libre, Math.max(1, Math.round((Number(D.ante) || 5) * f))); if(v > 0){ tipo = 'sub'; m = v; } };   // en entradas
    switch(s.pers){
      // 🗣 El Bocón (auditoría del dueño, 2026-12-20): sube siempre una entrada entera; se retira solo si le piden más de media entrada.
      case 'bocon': if(q > 2) subeFijo(1); else if(q < -6 && dif > (Number(D.ante) || 5) / 2) tipo = 'ret'; break;
      case 'ventajera': if(rnd() < 0.2) q += 8; if(q > 3) sube(2 + q / 2 + rnd() * 3); else if(q < -4 && dif > 2 * k) tipo = 'ret'; break;
      case 'timbero': { const r = s.racha || 0; if(q > 0 || rnd() < 0.15 * r) sube(2 + r * 2 + rnd() * 3); else if(dif > ef * 0.6 && q < -8) tipo = 'ret'; break; }
      case 'borracho': if(q > 2 || (q > -2 && rnd() < 0.25)) sube(1 + rnd() * 8); else if(q < -8 && dif > 0 && rnd() < 0.4) tipo = 'ret'; break;
      // 🌀 El Loco (dueño, 2026-12-20: «su comportamiento es absurdo… hay veces que se retiran, hay veces que apuestan… aleatorio»).
      case 'loco': { const t = rnd(); if(t < 0.14) tipo = 'ret'; else if(t < 0.46) sube(1 + rnd() * 14); else if(t < 0.54 && libre > 0){ tipo = 'sub'; m = libre; } break; }
      // 💎 El Rico: cuanto más se aburre (turnos seguidos sin subir), más chances de subir fuerte (dueño, 2026-12-21).
      case 'rico': if(rnd() < Math.min(0.9, 0.3 + 0.1 * (s.aburre || 0))) sube(5 + rnd() * 8); else if(q < -5 && dif > 0 && rnd() < 0.5) tipo = 'ret'; break;
      // 🧐 El Prudente sube siempre la mitad de la entrada (auditoría del dueño, 2026-12-20: «anclamos sobre el valor inicial y trabajamos en
      // proporciones»; fijo, «para que sea más fácil de deducir un patrón»).
      default: if(q < -2 && dif > 0) tipo = 'ret'; else if(q > 6) subeFijo(1 / 2);
    }
    // El Rico aburrido, si lo quisieron espiar, sube por orgullo.
    if(s.orgullo && libre > 0){ tipo = 'igu'; m = 0; sube(5 + rnd() * 8); }
    const gratis = tipo === 'ret' && dif === 0 && s.pers !== 'loco';
    if(gratis) tipo = 'igu';   // nadie se retira si puede pasar gratis (salvo el Loco)
    let tic = '';
    if(rnd() < FREC_GESTOS * 2 / 3) tic = ticSegun(D, i, q >= 0, rnd);   // uno de cada tres turnos dice o hace algo (dueño, 2026-12-20: la mitad de los dos de cada tres de antes)
    return {tipo, m, tic, porque: porqueDe(D, i, {tipo, q: q0, chamullo: q > q0, gratis})};
  }
  // Por qué hace lo que hace (T1, dueño, 2026-12-24): solo para la pantalla del GM, en una frase, según su personalidad y lo que cree de su mano.
  function porqueDe(D, i, {tipo, q, chamullo, gratis}){
    const s = D.sillas[i], dif = D.apuesta - s.puesto, sin = efectivo(D, i) - dif <= 0;
    const mano = q > 6 ? 'cree que viene muy por encima de los demás' : q > 2 ? 'cree que viene mejor que los demás' : q >= -2 ? 've la mano pareja' : q >= -6 ? 'cree que viene por debajo' : 'cree que viene muy por debajo';
    if(s.pers === 'loco') return 'ni mira sus dados: hace lo primero que se le ocurre';
    if(s.orgullo && tipo === 'sub') return 'por orgullo: lo quisieron espiar';
    let doble = '';
    if(s.pers === 'borracho'){ const real = fuerza(D, i); if(Math.abs(q - real) > 3) doble = ` (ve doble: en realidad viene ${real > q ? 'mejor' : 'peor'} de lo que cree)`; }
    if(tipo === 'sub') switch(s.pers){
      case 'bocon': return `${mano}, y cuando sube, sube una entrada entera`;
      case 'ventajera': return chamullo && q <= 3 ? `es un chamullo: en realidad ${mano}` : mano;
      case 'timbero': return q > 0 ? mano + (s.racha ? `, y viene de racha (${s.racha})` : '') : `viene de racha (${s.racha || 0}) y se tienta, aunque ${mano}`;
      case 'borracho': return (q > 2 ? mano : `${mano}, pero se entusiasma`) + doble;
      case 'rico': return s.aburre ? `se aburre: lleva ${s.aburre} ${s.aburre === 1 ? 'turno' : 'turnos'} sin subir` : 'le sobra la plata y le divierte subir';
      default: return `${mano}, y siempre sube media entrada`;
    }
    if(tipo === 'ret') return `${mano}, y seguir cuesta ${dif}${doble}`;
    if(gratis) return `${mano}, pero pasar es gratis${doble}`;
    return mano + (sin ? ', y no le queda con qué subir' : dif > 0 ? ': sigue, sin subir' : ': no sube') + doble;
  }

  // ---------- 🫣 Las avivadas (dueño, 2026-12-19) ----------
  // Una por copa (dueño, 2026-12-20; antes era una por mano), en tu turno, mientras la copa de ahora sigue tapada (d20 o d12). Todo de igual a igual: d20 contra d20, y el empate lo
  // gana el que se defiende. Si te pescan, se entera toda la mesa; si sale bien, nadie (solo vos y el tabernero).
  //  - Espiar: el dado de esta copa de un vecino (el más cercano que sigue en la mano, de cada lado), contra el tabernero (dueño,
  //    2026-12-20: «me arrepentí»; un día fue contra el espiado). Si sale bien, el espiado no se entera; si te pescan, él ve el tuyo y se
  //    entera toda la mesa (con lo del pillómetro).
  //  - Volver a tirar tu dado de esta copa, contra el tabernero. Si te pesca, lo tirás igual y te quedás con el peor de los dos.
  // `D.sabe`: [{q: quien sabe, de: de quién, k: qué copa, callado: lo espió sin que lo pescaran, así que el dueño no lo sabe hasta que se
  // muestran los dados (T7, dueño, 2026-12-25; `vistoPor`)}] (se borra en cada mano). `D.manaEv`: la última avivada, para los carteles.
  // Quiénes le vieron ese dado, según quién mira: el GM (`todo`) siempre; con los dados a la vista (`revela`), toda la mesa; el dueño, durante
  // la mano, solo lo que sabe que mostró porque lo pescaron. → [ids]
  const vistoPor = (D, de, k, {todo, revela, mio} = {}) => [...new Set((D.sabe || []).filter(x => x.de === de && x.k === k && (todo || revela || (mio && !x.callado))).map(x => x.q))];
  const sabe = (D, q, de, k) => (D.sabe || []).some(x => x.q === q && x.de === de && x.k === k);
  function vecinos(D, i){
    const n = D.sillas.length, vs = [];
    [-1, 1].forEach(dir => {
      for(let p = 1; p < n; p++){
        const j = (i + dir * p + n * n) % n, s = D.sillas[j];
        if(j === i) break;
        if(s.juega && !s.fuera){ if(!vs.includes(j)) vs.push(j); break; }
      }
    });
    return vs;
  }
  // Qué dado se espía (dueño, 2026-12-20: también hay avivadas con el d6): el de la copa de ahora; con el d6 —que está a la vista— uno de los
  // tapados que todavía no le viste, primero el d12. -1 = ya le viste los dos.
  function kEspiar(D, i, b){
    if(D.copa < 2) return D.copa;
    const a = D.sillas[i] && D.sillas[i].id;
    return [1, 0].find(k => !sabe(D, a, b, k)) ?? -1;
  }
  function puedeMana(D, i){
    const s = D.sillas[i];
    if(D.fase !== 'apuesta' || D.turno !== i || !s || !s.juega || s.fuera) return {error: 'Las avivadas, en tu turno.'};
    if(s.mana === D.copa + 1) return {error: 'Ya hiciste una avivada en esta copa.'};   // una por copa (dueño, 2026-12-20; antes, una por mano)
    const vs = vecinos(D, i).map(j => D.sillas[j].id);
    return {ok: true, vecinos: vs, espiables: vs.filter(b => kEspiar(D, i, b) >= 0), kDe: b => kEspiar(D, i, b), k: D.copa};
  }
  function tic(D, id, txt){
    D.ticN = (D.ticN || 0) + 1;
    D.tics = [...(D.tics || []), {n: D.ticN, id, txt}].slice(-4);
  }
  // Sin campos `undefined`: Firestore no los guarda y la transacción entera falla.
  function evento(D, ev){ D.manaN = (D.manaN || 0) + 1; D.manaEv = {n: D.manaN}; for(const k in ev) if(ev[k] !== undefined) D.manaEv[k] = ev[k]; }
  const valor = (s, k) => s.d[k] + (s.x[k] || 0);
  // Un parroquiano se entera de un dado (lo espió, o se lo mostraron): lo usa según su personalidad.
  function enterarse(D, iq, ide, k, rnd){
    const q = D.sillas[iq], o = D.sillas[ide];
    if(q.tipo !== 'parro') return;
    const dice = `«¡${o.n} tiene un ${valor(o, k)} en el ${DADO[k]}!»`;
    if(q.pers === 'bocon'){ log(D, `🗣 ${q.n}: ${dice}`); tic(D, q.id, `${q.n}: ${dice}`); }
    else if(q.pers === 'loco'){
      const r = rnd || Math.random, falso = 1 + Math.floor(r() * CARAS[k]);
      if(r() < 1 / 2){ const t = `${q.n}: «¡${o.n} tiene un ${r() < 0.5 ? valor(o, k) : falso} en el ${DADO[k]}! ¿O era el ${falso}?»`; log(D, '🌀 ' + t); tic(D, q.id, t); }
    }
    else if(q.pers === 'borracho'){
      if((rnd || Math.random)() < 1 / 3){ log(D, `🍺 A ${q.n} se le escapa en voz alta: ${dice}`); tic(D, q.id, `${q.n}: ${dice}`); }
      else tic(D, q.id, `${q.n}: «¿Qué te vi? Ya ni me acuerdo…»`);
    }
  }
  // 🦊 El pillómetro (dueño, 2026-12-19, «hacerse el pillo»): va de −3 a +3 y se guarda mientras estés sentado (no se borra entre manos).
  // Cada avivada que sale bien suma uno (hasta +3). Si te pescan con el pillómetro en positivo, «te pasaste de pillo»: se da vuelta a negativo
  // (+2 → −2) y dejás de tu fondo en el pozo la mitad de lo que va de la mano: la entrada más todas las subidas hasta ese momento (dueño,
  // 2026-12-21; `apuestaMano`; antes, la mitad de la apuesta de la ronda). Si te pescan en 0 o en
  // negativo, baja uno (0 → −1, −1 → −2), hasta −3, sin multa (dueño, 2026-12-20). En negativo se recupera de a uno por ronda de apuestas hasta 0, y si hacés una avivada y ganás se da vuelta
  // otra vez a positivo con el mismo valor (−3 → +3). Cada punto es +1 (o −1) a la tirada de tus avivadas (`bono`).
  const PILLO_MAX = 3;
  const PILLO = {1: 'Pillo', 2: 'Zarpado', 3: 'El más capito', '-1': 'Medio pete', '-2': 'Salame', '-3': 'Pobre diablo'};   // (dueño, 2026-12-19)
  const tituloPillo = v => PILLO[Math.max(-PILLO_MAX, Math.min(PILLO_MAX, Number(v) || 0))] || '';
  const bono = s => s.pillo || 0;
  const apuestaMano = D => (Number(D.ante) || 0) + (Number(D.subidas) || 0) + (Number(D.apuesta) || 0);   // la entrada + todas las subidas de la mano
  function pillar(D, i, ok){
    const s = D.sillas[i], antes = s.pillo || 0;
    if(ok && antes < 0){ s.pillo = -antes; return {pillo: s.pillo, vuelta: true}; }   // pillo en negativo que gana: se da vuelta a positivo
    if(ok){ s.pillo = Math.min(PILLO_MAX, antes + 1); return {pillo: s.pillo}; }
    s.pescado = true;
    if(antes <= 0){ s.pillo = Math.max(-PILLO_MAX, antes - 1); return {pillo: s.pillo, baja: s.pillo !== antes}; }
    s.pillo = -antes;
    const multa = Math.min(Math.floor(apuestaMano(D) / 2), s.f);
    if(multa > 0){ s.f -= multa; s.total += multa; D.pozo += multa; }
    log(D, `🦊 ¡${s.n} se pasó de pillo!${multa > 0 ? ` Deja ${multa} de su fondo en el pozo.` : ''}`);
    tic(D, s.id, `🦊 ¡${s.n} se pasó de pillo!`);
    return {pillo: s.pillo, pasado: true, multa, antes};
  }
  // ---- Paso a paso (dueño, 2026-12-19: «la tirada contra el tabernero tiene que lanzarse a mano y verse… cada paso tiene que tener su
  // momento»): `iniciarMana` deja la avivada en `D.maniobra` (paso 'duelo'); el que la hace tira su d20 (`tirarMana(D, 'a', v)`) y el
  // tabernero el suyo (`tirarMana(D, 'b', v)`: también defiende al espiado, así el espiado no se entera si sale bien). Con las dos tiradas se
  // resuelve. En «volver a tirar» queda el paso 'retiro': el que la hizo vuelve a tirar su dado a mano (`retirarMana`). Mientras hay una
  // maniobra, no se apuesta. Las versiones de un solo golpe (`espiar`, `volverATirar`, `robar`, con `rnd`) quedan para las pruebas.
  function validarMana(D, i, tipo, o){
    const p = puedeMana(D, i);
    if(p.error) return p;
    if(D.maniobra) return {error: 'Hay una avivada en curso.'};
    if(tipo === 'espiar'){
      const j = D.sillas.findIndex(x => x.id === o.b);
      if(j < 0 || !p.vecinos.includes(o.b)) return {error: 'Solo se espía a un vecino de silla que siga en la mano.'};
      const k = kEspiar(D, i, o.b);
      if(k < 0) return {error: 'Ya le viste los dos dados tapados.'};
      return {ok: true, j, k};
    }
    if(tipo === 'robar'){
      const max = maxRobo(D, i), n = Math.round(Number(o.cuanto) || 0);
      if(max < 1) return {error: 'Ahora no hay de dónde robar.'};
      if(n < 1 || n > max) return {error: `Podés intentar robar entre 1 y ${max}.`};
      return {ok: true, n};
    }
    if(tipo === 'tirar') return {ok: true};
    return {error: '¿Qué avivada?'};
  }
  function iniciarMana(D, i, tipo, o = {}){
    const v = validarMana(D, i, tipo, o);
    if(v.error) return v;
    const s = D.sillas[i], manaAntes = s.mana || 0;
    s.mana = D.copa + 1;   // en qué copa la hizo (1 = d20, 2 = d12, 3 = d6: dueño, 2026-12-20)
    D.maniobraN = (D.maniobraN || 0) + 1;
    D.maniobra = {n: D.maniobraN, tipo, a: s.id, b: tipo === 'espiar' ? o.b : '', cuanto: v.n || 0, k: tipo === 'espiar' ? v.k : D.copa, paso: 'duelo', ta: null, tb: null, bono: bono(s), manaAntes};
    return {ok: true};
  }
  // ✖ Cancelar la avivada antes de tirar tu d20 (dueño, 2026-12-20: «cambié de opinión antes de tirar el dado»): no pasa nada y te queda
  // la avivada de esta copa para usar.
  function cancelarMana(D){
    const m = D.maniobra;
    if(!m || m.paso !== 'duelo' || m.ta != null) return {error: 'Ya tiraste: la avivada sigue.'};
    const s = D.sillas.find(x => x.id === m.a);
    if(s) s.mana = m.manaAntes || 0;
    D.maniobra = null;
    return {ok: true};
  }
  // quien: 'a' (el que hace la avivada) | 'b' (el que defiende: el espiado al espiar, el tabernero en las otras). `v`: lo que salió en el d20 (sin el bono).
  function tirarMana(D, quien, v, rnd){
    const m = D.maniobra;
    if(!m || m.paso !== 'duelo') return {error: 'No hay una tirada de avivada pendiente.'};
    const t = Math.max(1, Math.min(20, Math.round(Number(v) || 1)));
    if(quien === 'a'){ if(m.ta != null) return {error: 'Ya tiraste.'}; m.ta = t + (m.bono || 0); m.da = t; }
    else{ if(m.tb != null) return {error: 'Ya tiró.'}; m.tb = t; }
    if(m.ta == null || m.tb == null) return {ok: true};
    return resolverDuelo(D, rnd);
  }
  function resolverDuelo(D, rnd){
    const m = D.maniobra, i = D.sillas.findIndex(x => x.id === m.a);
    if(i < 0){ D.maniobra = null; return {ok: true}; }
    const s = D.sillas[i], k = m.k, ok = m.ta > m.tb;
    m.ok = ok;
    if(m.tipo === 'espiar'){
      const j = D.sillas.findIndex(x => x.id === m.b), o = D.sillas[j];
      if(j >= 0){
        D.sabe = D.sabe || [];
        if(ok){ D.sabe.push({q: s.id, de: o.id, k, callado: true}); enterarse(D, i, j, k, rnd); }
        else{
          D.sabe.push({q: o.id, de: s.id, k});
          log(D, `👀 ¡El tabernero pescó a ${s.n} queriendo espiarle los dados a ${o.n}!`);
          tic(D, o.id, `${o.n}: «¡Eh! ¿Qué mirás?»`);
          if(o.tipo === 'parro' && o.pers === 'rico'){ o.orgullo = true; tic(D, o.id, `${o.n} se ofende: «¿A mí me vas a espiar?»`); }
          enterarse(D, j, i, k, rnd);
        }
      }
      evento(D, {bono: m.bono, tipo: 'espiar', a: s.id, b: m.b, ok, ta: m.ta, tb: m.tb, k, ...pillar(D, i, ok)});
      D.maniobra = null;
    } else if(m.tipo === 'robar'){
      const n = m.cuanto;
      if(ok){ s.f += n; s.total -= n; D.pozo -= n; s.robo = (s.robo || 0) + n; }
      else{
        const pone = Math.min(n, s.f);
        s.f -= pone; s.total += pone; D.pozo += pone;
        log(D, `🚨 ¡El tabernero pescó a ${s.n} con la mano en el pozo! Pone ${pone} de multa.`);
        tic(D, s.id, `🚨 ¡Pescaron a ${s.n}!`);
      }
      evento(D, {bono: m.bono, tipo: 'robar', a: s.id, ok, ta: m.ta, tb: m.tb, k, cuanto: n, ...pillar(D, i, ok)});
      D.maniobra = null;
    } else {
      if(!ok){
        // Castigo (dueño, 2026-12-19): vuelve a tirar el dado más grande que tiene (el d20), no el que quería: ese ya era bajo.
        m.kQuiso = k; m.k = 0;
        log(D, `🚨 ¡El tabernero pescó a ${s.n} queriendo volver a tirar! Tira de nuevo su ${DADO[0]} y se queda con el peor.`);
        tic(D, s.id, `🚨 ¡Pescaron a ${s.n}!`);
      }
      Object.assign(m, pillar(D, i, ok));
      m.paso = 'retiro';
      evento(D, {bono: m.bono, tipo: 'duelo', a: s.id, ok, ta: m.ta, tb: m.tb, k: m.k, kQuiso: m.kQuiso, pillo: m.pillo, pasado: m.pasado, multa: m.multa, antes: m.antes, vuelta: m.vuelta});
    }
    return {ok: true, gana: ok};
  }
  // Volver a tirar el dado (el que hizo la avivada, a mano). `v`: lo que salió; `x`: la tirada de «invita la casa» si salió el máximo.
  function retirarMana(D, v, x){
    const m = D.maniobra;
    if(!m || m.paso !== 'retiro') return {error: 'No hay un dado para volver a tirar.'};
    const i = D.sillas.findIndex(y => y.id === m.a);
    if(i < 0){ D.maniobra = null; return {ok: true}; }
    const s = D.sillas[i], k = m.k, c = CARAS[k], d = Math.max(1, Math.min(c, Math.round(Number(v) || 1)));
    const antes = {d: s.d[k], x: s.x[k] || 0}, nuevo = {d, x: d === c ? Math.max(1, Math.min(c, Math.round(Number(x) || 1))) : 0};
    const queda = m.ok || nuevo.d + nuevo.x < antes.d + antes.x ? nuevo : antes;
    s.d[k] = queda.d; s.x[k] = queda.x;
    if(queda !== antes) D.sabe = (D.sabe || []).filter(y => !(y.de === s.id && y.k === k));   // el que lo había visto ya no sabe el nuevo
    evento(D, {tipo: 'tirar', a: s.id, ok: m.ok, ta: m.ta, tb: m.tb, k, antes: antes.d + antes.x, nuevo: nuevo.d + nuevo.x, queda: queda.d + queda.x});
    D.maniobra = null;
    return {ok: true};
  }
  // De un solo golpe (las pruebas): la misma avivada con las tiradas de `rnd`.
  function deUnGolpe(D, i, tipo, o, rnd){
    const r = iniciarMana(D, i, tipo, o);
    if(r.error) return r;
    tirarMana(D, 'a', tir(20, rnd), rnd);
    const g = tirarMana(D, 'b', tir(20, rnd), rnd);
    if(D.maniobra && D.maniobra.paso === 'retiro'){ const c = CARAS[D.maniobra.k], v = tir(c, rnd); retirarMana(D, v, v === c ? tir(c, rnd) : 0); }
    return {ok: true, gana: g.gana};
  }
  const espiar = (D, i, idObj, rnd) => deUnGolpe(D, i, 'espiar', {b: idObj}, rnd);
  const volverATirar = (D, i, rnd) => deUnGolpe(D, i, 'tirar', {}, rnd);
  // 🪙 Robar del pozo (dueño, 2026-12-19): elegís cuánto, hasta una entrada (dueño, 2026-12-20; antes, la mitad
  // de la apuesta de la ronda), y nunca más de lo que todavía podés poner ni de lo que ya pusiste en la mano. d20 contra el
  // tabernero. Si ganás, te lo llevás (cuenta como que pusiste menos) y nadie se entera hasta contar el pozo al final; si te pesca, ponés
  // vos esa cantidad en el pozo.
  function maxRobo(D, i){
    const s = D.sillas[i];
    if(!s) return 0;
    // Hasta una entrada (dueño, 2026-12-20: «alguien que roba mucho roba una entrada completa; la mitad es moderado»).
    return Math.max(0, Math.min(Math.floor(Number(D.ante) || 5), efectivo(D, i), s.total));
  }
  const robar = (D, i, cuanto, rnd) => deUnGolpe(D, i, 'robar', {cuanto}, rnd);
  // ¿Hace una avivada el parroquiano en su turno? (algunos más que otros). La empieza (queda en D.maniobra: las tiradas las hace el
  // tabernero) y devuelve {ok}, o null si no hace ninguna.
  const MANA_PERS = {ventajera: 0.4, loco: 0.35, timbero: 0.25, borracho: 0.35, bocon: 0.15, rico: 0.1, prudente: 0.1};   // (dueño, 2026-12-20: «subiles un poco las chances»; 2026-12-21: el Timbero, 25; el Borracho, 35)
  // 🧐 El Prudente (auditoría del dueño, 2026-12-20): 10 de cada 100, y 5 más por cada punto de pillo; con el pillo en negativo, ninguna.
  function chanceMana(s){
    if(s.pers === 'prudente') return (s.pillo || 0) < 0 ? 0 : 0.10 + 0.05 * (s.pillo || 0);
    return MANA_PERS[s.pers] || 0.05;
  }
  function manaParro(D, i, rnd){
    rnd = rnd || Math.random;
    const s = D.sillas[i], p = puedeMana(D, i);
    if(p.error || D.maniobra || !s || s.tipo !== 'parro' || rnd() >= chanceMana(s)) return null;
    const k = D.copa, mr = maxRobo(D, i);
    if(s.pers === 'loco'){   // cualquiera, porque sí
      const t = rnd();
      if(t < 1 / 3 && mr >= 1) return iniciarMana(D, i, 'robar', {cuanto: 1 + Math.floor(rnd() * mr)});
      if(t < 2 / 3 && p.espiables.length) return iniciarMana(D, i, 'espiar', {b: azar(p.espiables, rnd)});
      return iniciarMana(D, i, 'tirar');
    }
    if(s.pers === 'bocon'){   // (auditoría 2026-12-20) prefiere espiar, para después contarlo; roba poco
      if(mr >= 2 && rnd() < 0.1) return iniciarMana(D, i, 'robar', {cuanto: 1 + Math.floor(rnd() * mr)});
      if(p.espiables.length && rnd() < 0.75) return iniciarMana(D, i, 'espiar', {b: azar(p.espiables, rnd)});
      return iniciarMana(D, i, 'tirar');
    }
    // 🦊 El Astuto roba fuerte: entre media y una entrada (lo que alcance).
    if(s.pers === 'ventajera' && mr >= 2 && rnd() < 0.4){ const lo = Math.min(mr, Math.max(1, Math.ceil((Number(D.ante) || 5) / 2))); return iniciarMana(D, i, 'robar', {cuanto: lo + Math.floor(rnd() * (mr - lo + 1))}); }
    if(mr >= 2 && s.pers !== 'prudente' && s.pers !== 'ventajera' && rnd() < (s.pers === 'timbero' ? 0.4 : 0.2)) return iniciarMana(D, i, 'robar', {cuanto: 1 + Math.floor(rnd() * mr)});
    if((s.d[k] + (s.x[k] || 0) < CARAS[k] / 2 && rnd() < 0.6) || !p.espiables.length) return iniciarMana(D, i, 'tirar');
    return iniciarMana(D, i, 'espiar', {b: azar(p.espiables, rnd)});
  }
  function nombreParro(D, rnd, pers){   // con `pers`: primero uno de esa personalidad
    const usados = new Set(D.sillas.map(s => s.n));
    const todos = NOMBRES_PARRO.filter(n => !usados.has(n)), deEsa = todos.filter(n => PERS_DE[n] === pers);
    const libres = deEsa.length ? deEsa : todos;
    return libres.length ? azar(libres, rnd) : 'Parroquiano ' + (D.sillas.length + 1);
  }

  // El GM edita un parroquiano sentado (dueño, 2026-12-18): nombre y personalidad cuando quiera; las monedas, salvo en medio de una mano
  // que está jugando (ahí lo puesto ya cuenta).
  function editarParro(D, id, {n, pers, f} = {}){
    const s = D.sillas.find(x => x.id === id);
    if(!s || s.tipo !== 'parro') return {error: 'No es un parroquiano de la mesa.'};
    const nn = String(n == null ? s.n : n).trim().slice(0, 30) || s.n;
    if(nn !== s.n && D.sillas.some(x => x !== s && x.n === nn)) return {error: 'Ya hay alguien con ese nombre en la mesa.'};
    if(f != null && Math.round(Number(f)) !== s.f){
      if(D.fase === 'apuesta' && s.juega) return {error: 'Está jugando esta mano: las monedas se cambian al terminarla.'};
      s.f = Math.max(0, Math.round(Number(f) || 0)); s.trajo = s.f;
    }
    if(nn !== s.n){ log(D, `${s.n} ahora es ${nn}.`); s.n = nn; }
    if(pers && PERSONAS[pers]) s.pers = pers;
    return {ok: true};
  }
  // Entre manos, un personaje trae más doblones de su ficha a la mesa o se guarda parte (dueño, 2026-12-19). `f`: lo que queda en la mesa.
  // La ficha guarda todo: a la mesa solo va lo que se arriesga, y al final de cada mano llega la diferencia. Que la ficha alcance lo mira la pantalla.
  function cambiarFondo(D, id, f){
    const s = D.sillas.find(x => x.id === id);
    if(!s || s.tipo !== 'pj') return {error: 'No es un personaje de la mesa.'};
    if(enJuego(D) && s.juega) return {error: 'En medio de la mano no: esperá a que termine.'};
    if(D.fase === 'fin' && !D.liquidada) return {error: 'Falta que el tabernero pague la mano.'};
    const nf = Math.max(0, Math.round(Number(f) || 0));
    if(nf === s.f) return {ok: true};
    log(D, nf > s.f ? `${s.n} trae más doblones a la mesa.` : `${s.n} se guarda parte de sus doblones.`);
    s.fIni += nf - s.f; s.f = nf;   // lo de la mano pasada ya se pagó: que el +N / −N no cambie
    return {ok: true};
  }
  // 🪙 Entre qué se puede elegir al sentarse, traer o guardar (T8, dueño, 2026-12-25). Los números son lo que queda en la mesa.
  // modo 'sentar' | 'traer' | 'guardar'; total = todo lo suyo (ficha + mesa); f = lo que ya tiene en la mesa. → {total, min, max, def, chips:[{v, txt}]} | {error}
  function opcionesPlata(modo, total, f, ante){
    if(modo === 'sentar' && total < ante) return {error: `Tiene ${total} DDE en la ficha: para sentarse hacen falta al menos ${ante}.`};
    if(modo === 'traer' && total <= f) return {error: 'No te queda plata en la ficha para traer.'};
    if(modo === 'guardar' && f < 2) return {error: 'No tenés plata para guardar: si no querés seguir, levantate.'};
    const min = modo === 'sentar' ? ante : modo === 'traer' ? f : 1, max = modo === 'guardar' ? f : total;
    const cs = modo === 'sentar' ? [[30, '30'], [60, '60'], [Math.floor(total / 2), 'La mitad'], [total, `Todo (${total})`]]
      : modo === 'traer' ? [[f + 10, '+10'], [f + 30, '+30'], [f + 60, '+60'], [total, `Todo (+${total - f})`]]
      : [[f - 10, 'Guardar 10'], [f - 30, 'Guardar 30'], [Math.floor(f / 2), 'Guardar la mitad']];
    const vistos = new Set(), chips = cs.filter(([v]) => v >= min && v <= max && (modo === 'sentar' || v !== f)).reverse().filter(([v]) => !vistos.has(v) && vistos.add(v)).reverse().map(([v, txt]) => ({v, txt}));
    return {total, min, max, def: modo === 'guardar' ? Math.max(1, Math.floor(f / 2)) : Math.min(total, modo === 'traer' ? f + 30 : Math.max(30, ante)), chips};
  }
  // El GM cambia de lugar a alguien (paso = -1 o +1 en la ronda de la mesa). No en medio de una mano: el turno va por lugar.
  function moverSilla(D, id, paso){
    if(enJuego(D)) return {error: 'Hay una mano en juego: se cambia de lugar al terminarla.'};
    const n = D.sillas.length, i = D.sillas.findIndex(x => x.id === id);
    if(i < 0 || n < 2) return {error: 'No se puede mover.'};
    const j = (i + (paso < 0 ? -1 : 1) + n) % n;
    const ids = D.sillas.map(x => x.id), gan = D.ganan.map(k => ids[k]), dea = ids[D.dealer];
    [D.sillas[i], D.sillas[j]] = [D.sillas[j], D.sillas[i]];
    const pos = x => D.sillas.findIndex(y => y.id === x);
    D.ganan = gan.map(pos).filter(k => k >= 0); D.dealer = Math.max(0, pos(dea));
    D.mezcla = {n: ((D.mezcla || {}).n || 0) + 1, antes: ids, cambio: true};   // las dos tarjetas se deslizan a su lugar nuevo (dueño, 2026-12-19)
    return {ok: true};
  }
  // 🎲 Ubicación al azar (dueño, 2026-12-19): el GM mezcla los lugares mientras se arma la mesa. `D.mezcla` le dice a las pantallas
  // de dónde venía cada uno, para la animación.
  function mezclarSillas(D, rnd){
    if(enJuego(D)) return {error: 'Hay una mano en juego: se mezcla al terminarla.'};
    const n = D.sillas.length;
    if(n < 2) return {error: 'Hacen falta dos en la mesa.'};
    rnd = rnd || Math.random;
    const ids = D.sillas.map(x => x.id), gan = D.ganan.map(k => ids[k]), dea = ids[D.dealer];
    let orden;
    for(let t = 0; t < 20; t++){   // que cambie algo (con dos, es darlos vuelta)
      orden = D.sillas.slice();
      for(let i = n - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]]; }
      if(orden.some((x, i) => x.id !== ids[i])) break;
    }
    D.sillas = orden;
    const pos = x => D.sillas.findIndex(y => y.id === x);
    D.ganan = gan.map(pos).filter(k => k >= 0); D.dealer = Math.max(0, pos(dea));
    D.mezcla = {n: ((D.mezcla || {}).n || 0) + 1, antes: ids};
    log(D, '🎲 El tabernero mezcla los lugares.');
    return {ok: true};
  }
  return {enJuego, CARAS, COPA, DADO, CASA, MAX_SILLAS, maxSillas, ESPERADO, PERSONAS, NOMBRES_PARRO, mesaNueva, silla, sentar, levantar, puedeEmpezar, manoNueva, accion, efectivo,
    suma, vivos, porTirar, tirarDado, faltaExtra, juegan, repartir, deltas, fuerza, decidir, nombreParro, log,
    PPT, sabe, vistoPor, ultimaJugadaTxt, opcionesPlata, vecinos, kEspiar, puedeMana, espiar, volverATirar, maxRobo, robar, manaParro, TIC_COMUN, GESTOS_LIBRES, GESTO_SLOT_MS, FREC_GESTOS, gestoLibre, gestosPensando, ADIOS, despedida, iniciarMana, cancelarMana, tirarMana, retirarMana, tituloPillo, PILLO_MAX, apuestaMano, puedeSortear, iniciarSorteo, anteBase, anteParro, tirarSorteo, elegirPPT, anteMax, abrirMano, revisarSorteo, editarParro, moverSilla, cambiarFondo, mezclarSillas, PERS_DE, GESTOS_DE, FRASES_DE, chanceMana, vecinosDe, irseSolos, ticSegun, ticPara, ticsDe, avivadaSugerida};
})();
if(typeof module !== 'undefined') module.exports = TresCopas;
