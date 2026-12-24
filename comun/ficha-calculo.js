/* =========================================================
   FICHA-CALCULO — el cálculo de un personaje, fuera de la ficha (paso 5, nivel B, área 1 de docs/plan-paso5.md, 2026-09-30)
   Lo que antes vivía adentro de ficha-personaje (js/01-modelo-y-reglas.js): la lista de atributos y stats con sus
   etiquetas, las ranuras del equipo, la durabilidad de los ítems, las compras de pasivas, el presupuesto de Job y el CÁLCULO
   de los stats finales (`calcular(S)`, el viejo `compute()`), que ahora recibe la ficha (`S`) en vez de leerla de una
   variable global. Mismo código de siempre (copiado tal cual), así que da exactamente lo mismo; lo puede usar cualquier
   pantalla que tenga los datos de un personaje (la ficha hoy; el mapa cuando dibuje la Botonera, paso 4 etapa 3).
   Necesita comun/combatiente.js (durabilidad y No2 máximo). Ojo: las fórmulas de stats de cada ficha (`S.formulas`) se
   evalúan como código (`evalFormula`), igual que siempre.
   ========================================================= */
const FichaCalculo = (() => {
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

  /* ---------- Atributos y stats ---------- */
  const GRUPOS = [
    {id:'con', label:'Con', full:'Constitución', color:'#C4485A', derived:[
      {id:'resmg', label:'Res.Esp', full:'Resistencia especial'},
      {id:'rescc', label:'Res.CC', full:'Resistencia al crowd control'},
      {id:'hpmax', label:'Hp.Max', full:'Health points máximos'}]},
    {id:'fue', label:'Fue', full:'Fuerza', color:'#D07B3A', derived:[
      {id:'dmg', label:'Dmg', full:'Damage'},
      {id:'bloqueo', label:'Bloqueo', full:'Bloqueo'},
      {id:'crgmax', label:'Crg.Max', full:'Carga máxima'}]},
    {id:'agl', label:'Agi', full:'Agilidad', color:'#8FB84F', derived:[
      {id:'eva', label:'Eva', full:'Evasión'},
      {id:'ini', label:'Iniciativa', full:'Iniciativa'},
      {id:'nitros', label:'No2', full:'Nitros'}]},
    {id:'des', label:'Des', full:'Destreza', color:'#4FA88C', derived:[
      {id:'rng', label:'Rng', full:'Rango'},
      {id:'pdg', label:'PdG', full:'Probabilidad de golpe'},
      {id:'pdgopor', label:'PdG Oport.', full:'PdG en ataque de oportunidad: solo suma cuando hacés un ataque de oportunidad; vale mucho menos que un PdG normal'},
      {id:'pdgcontra', label:'PdG Contra', full:'PdG en contraataque: solo suma cuando contraatacás (tras un Parry); vale mucho menos que un PdG normal'},
      {id:'critpot', label:'Crít.Pot.', full:'Crítico potente (baja los umbrales del d20: doble, triple y cuádruple daño)'},
      {id:'crit', label:'Crít.Frec.', full:'Crítico frecuente (baja el rango del crítico; ver Calculadora de crítico)'},
      {id:'parry', label:'Parry', full:'Parry'},
      {id:'percepcion', label:'Percep.', full:'Percepción'},
      // Sigilo (2026-10-04, dueño): la tirada para NO ser descubierto (Destreza + bonos) contra la Percepción de quien busca.
      {id:'sigilo', label:'Sigilo', full:'Sigilo: tu tirada para no ser descubierto (Destreza + bonos) contra la Percepción de quien te busca'}]},
    {id:'esp', label:'Esp', full:'Especial', color:'#9B7BD4', derived:[
      {id:'pdgmg', label:'PdG.Esp', full:'Probabilidad de golpe especial'},
      // Efecto especial (2026-10-02, pedido del dueño; se llamó "Daño especial" unas horas — el id quedó `dmgesp`): la potencia de los
      // efectos del Especial —daño u otros—, el par del Dmg de Fuerza. Para tiradas puntuales que miden "cuánto" en vez de "si pega"
      // (ej. Pedos Tóxicos tira Ef.Esp contra Res.Esp) y la dificultad de las trampas mágicas que coloca una habilidad.
      {id:'dmgesp', label:'Ef.Esp', full:'Efecto especial: la potencia de los efectos del Especial (daño u otros), para habilidades y trampas mágicas'},
      {id:'resm', label:'Res.Mt', full:'Resistencia mental'},
      {id:'sp', label:'SP', full:'Special Power'},
      {id:'spregen', label:'SP Regen', full:'Regeneración de SP por turno'}]},
    // (El Rango de casteo se fue, 2026-10-07, dueño: «el rango lo da Destreza, siempre; no existe el rango mágico por Especial».)
  ];
  const EXTRA = [
    {id:'def', label:'Defensa', full:'Defensa'},
    // Defensa especial (Paso 3 de las reglas de casteo, docs/reglas-casteo.md):
    // stat general, fijo, que NO sale de ningún atributo (arranca en 0) — solo
    // lo dan ítems Raros o mejores. Protege el daño de casteo que "ignora la
    // Defensa" (Paso 1); no tiene nada que ver con la Vida extra (HP
    // temporal) ni con la skill del Mago "Armadura arcana".
    // Defensa especial (2026-10-07, dueño, P169): es la ex Defensa especial, renombrada y sin escasez — se equipa como la Defensa.
    // Regeneración de vida (2026-10-07, dueño: la piel de troll): la vida que recupera al empezar cada turno, igual para personajes, creeps e invocaciones.
    {id:'hpregen', label:'Regen. vida', full:'Regeneración de vida: recuperás esta vida al empezar cada turno (sin pasar del máximo; no levanta a un caído)'},
    {id:'armadmg', label:'Def. especial', full:'Defensa especial: se resta al daño especial (arcano, eléctrico, fuego, hielo, tóxico, ácido), como la Defensa al físico. No la frena: el daño directo (proyectiles chicos) ni el True Damage. No sale de ningún atributo: la da el equipo.'},
    // Los ids tipo1..tipo5 quedaron de antes de correr la escala +2 (eran
    // Tipo 2..10): no se renombran para no tocar los mods ya guardados.
    {id:'tipo1', label:'Tipo 4', full:'Resistencia a crítico — armas Tipo 4 (d4)'},
    {id:'tipo2', label:'Tipo 6', full:'Resistencia a crítico — armas Tipo 6 (d6)'},
    {id:'tipo3', label:'Tipo 8', full:'Resistencia a crítico — armas Tipo 8 (d8)'},
    {id:'tipo4', label:'Tipo 10', full:'Resistencia a crítico — armas Tipo 10 (d10)'},
    {id:'tipo5', label:'Tipo 12', full:'Resistencia a crítico — armas Tipo 12 (d12, explosivos/modernas)'},
    {id:'capcinturon', label:'Ranuras cinturón', full:'Ranuras extra para consumibles que da el cinturón equipado'},
    {id:'emergencia', label:'Bolsillo de emergencia', full:'Al bajar del 25 % de la vida, se toma sola la mejor poción de curación del cinturón, sin No2; una vez por combate'},
    {id:'capmochila', label:'Ranuras mochila', full:'Ranuras extra de la mochila que da la mochila equipada'},
    {id:'luz', label:'Visión (💡 alumbra)', full:'Visión que da algo que alumbra (antorcha, farol): con poca luz ves esos casilleros más lejos y también a tu espalda, pero los enemigos te ven de lejos, a vos y a quien esté a esa distancia o menos. Se apaga tocando la 💡 de tu token. De día no hace nada'},
    {id:'veoculto', label:'Ve lo oculto', full:'Radio (dentro de tu campo de visión) en el que ves lo oculto: creeps en sigilo y trampas escondidas'},
    // Radio del campo de visión en hexágonos (base 6, decidido con la niebla de
    // guerra: P47). Se ve en un cuadro junto a Defensa; lo modifican pasivas,
    // ítems y estados. La niebla del mapa todavía no lo lee.
    {id:'vision', label:'Campo de visión', full:'Campo de visión (radio en hexágonos)'},
    // Pasos gratis (2026-10-04, dueño: un bono al movimiento que no sea dar No2): los primeros N casilleros de cada turno (de Mantenimiento a
    // Mantenimiento) no cuestan No2. Lo dan sobre todo las piernas; sube con la calidad (1, 2, 3).
    {id:'pasosgratis', label:'Pasos gratis', full:'Casilleros que te movés gratis al comienzo de cada turno (sin gastar No2)'},
    // Mecánicas de las piernas (2026-10-04, dueño): Evasión solo contra un tipo de ataque, y la chance de alejarse sin ataque de oportunidad.
    {id:'evaopor', label:'Evasión contra oportunidad', full:'Evasión extra cuando te atacan de oportunidad (no suma al Parry)'},
    {id:'evacontra', label:'Evasión contra contraataque', full:'Evasión extra cuando te contraatacan (no suma al Parry)'},
    // (2026-10-16, dueño: lo que vuela, −1 contra los ataques de rango) — Combatiente.evaExtraDuelo, con contraDisparo.
    {id:'evadisparo', label:'Evasión contra disparos', full:'Evasión extra (o de menos, si es negativa) cuando te disparan con un arma a distancia: arco, ballesta, honda o arrojadiza (no suma al Parry)'},
    // Mecánicas de los pies (2026-10-04, dueño). Las de chance van en % (33 = 5–6 en d6, 50 = 4–6 en d6, 20 = 9–10 en d10…: Combatiente.chanceDado; 100 = siempre).
    {id:'pasosbaile', label:'Pasos de baile', full:'Evasión extra si ya te moviste en la ronda'},
    {id:'pisadaatenta', label:'Pisada atenta', full:'Al pasar al lado de una trampa escondida, tirás Percepción para descubrirla (como la Percepción aumentada, solo trampas)'},
    {id:'inamovible', label:'Inamovible (%)', full:'Chance (en %) de que no te muevan contra tu voluntad (empujes, portales): 33 = 5–6 en d6, 50 = 4–6, 100 = siempre'},
    {id:'recuperarse', label:'Recuperarse rápido (%)', full:'Chance (en %) de que Inmovilizado, Rengo, Sentado o Lento te duren 1 turno menos: 50 = 4–6 en d6, 100 = siempre'},
    {id:'reflejos', label:'Reflejos de mangosta (%)', full:'Al pisar una trampa, chance (en %) de un dodge roll hacia donde quieras (hasta 2 casilleros) para esquivarla: 33 = 5–6 en d6, 100 = siempre'},
    // Cinturón y mochila (2026-10-05, dueño).
    {id:'saquerapido', label:'Saque rápido (%)', full:'Chance (en %) de que el primer consumible del turno sacado del cinturón no cueste No2: 50 = 4–6 en d6, 100 = siempre'},
    {id:'boticario', label:'Mano de boticario', full:'Lo que suma a la curación de cada poción'},
    {id:'saquepocion', label:'Saque rápido de pociones', full:'La primera poción del turno sacada del cinturón no cuesta No2'},   // (2026-12-17, el Cinturón de aprendiz de boticario)
    {id:'sppocion', label:'SP de pociones', full:'Lo que suma al SP que devuelve cada poción de SP'},   // (2026-12-17, el Cinto del arcanista)
    {id:'regenpocion', label:'Regeneración de pociones', full:'Lo que suma por turno a la regeneración de cada poción que tomás'},   // (2026-12-17, la Faja del fogonero)
    {id:'ankhvida', label:'Ankh: vida al volver (%)', full:'Lo que suma al 25 % de vida con que te revive el Ankh'},   // (2026-12-17, el Cinto de peregrino)
    {id:'portapergaminos', label:'Portapergaminos', full:'Portapergaminos: una ranura aparte del cinturón donde entran N pergaminos'},
    {id:'ranurapocion', label:'Ranuras para pociones', full:'Ranuras del cinturón solo para pociones'},
    {id:'ranurapergamino', label:'Ranuras para pergaminos', full:'Ranuras del cinturón solo para pergaminos'},
    {id:'ranuratrampa', label:'Ranuras para trampas', full:'Ranuras del cinturón solo para trampas'},
    {id:'ranuraankh', label:'Ranura para el Ankh', full:'Ranura del cinturón solo para el Ankh'},
    {id:'vainas', label:'Vainas', full:'Armas que podés llevar envainadas: se equipan o se guardan sin gastar No2'},
    {id:'correas', label:'Correas laterales', full:'Armas o escudos colgados de la mochila: se equipan o se guardan sin gastar No2'},
    {id:'bolsilloext', label:'Bolsillo exterior', full:'El primer consumible del turno sacado de la mochila cuesta 1 No2 en vez de 2'},
    {id:'rescritmitad', label:'Mañas de sobreviviente', full:'Con la vida a la mitad o menos: + a la Resistencia a crítico contra todos los Tipos (se suma en el duelo)'},
    {id:'rescritcuarto', label:'Contra las cuerdas', full:'Con la vida en menos de un cuarto: + a la Resistencia a crítico contra todos los Tipos (se suma en el duelo)'},
    {id:'pasossilenciosos', label:'Paso ligero', full:'Paso ligero: no te oyen acercarte por la espalda (se te ve recién al quedar pegado, sin darle tiempo a darse vuelta) y atacar por la espalda te suma +1 PdG más'},
    {id:'asfixia', label:'Esporas que asfixian', full:'Esporas que asfixian: cada golpe físico que te pega, tu PdG.Esp contra la Res.Esp de cada uno pegado (rivales y aliados); si no la resiste, 1d6 tóxico y pierde 1 No2 + 1 cada 5 de diferencia (el mapa)'},
    {id:'esporas', label:'Esporas de confusión', full:'Esporas de confusión: cada golpe físico que te pega, tu Ef.Esp contra la Res.Mt de cada rival pegado; si no la resiste, Confusión 1 turno (el mapa)'},
    {id:'zumbido', label:'Zumbido', full:'Zumbido: cada rival que queda pegado tira su Res.CC contra tu Destreza; si no la resiste, −2 PdG mientras siga pegado (el mapa)'},
    {id:'ritmo', label:'Marcar el ritmo', full:'Marcar el ritmo: al empezar la ronda, los aliados pegados a vos suben ese número de lugares en el orden de turnos'},
    {id:'gentileza', label:'Devolver gentileza', full:'Devolver gentileza: si ganás el Parry y el Bloqueo, podés contraatacar (lo de un primer ataque, sin bonus)'},
    {id:'curamas', label:'Manos de curandero', full:'Manos de curandero: cada cura a uno solo que das cura ese número de vida más'},
    {id:'curamasarea', label:'Manos de curandero (área)', full:'Manos de curandero: cada cura en área o por turno que das cura ese número de vida más a cada uno'},
    {id:'escurridizo', label:'Escurridizo', full:'Escurridizo: si ganás la Evasión contra un golpe cuerpo a cuerpo, podés moverte 1 casilla sin dar ataques de oportunidad (pagando su No2)'},
    {id:'huelemuerte', label:'Huele la muerte', full:'Huele la muerte: + ese número a la Probabilidad de Golpe especial (PdG.Esp) contra un rival con la mitad de la vida o menos'},
    {id:'ojocarancho', label:'Ojo de carancho', full:'Ojo de carancho: + ese número a la Probabilidad de Golpe (PdG o PdG.Esp, armas y hechizos) contra un rival que tenga algún estado malo encima'},
    {id:'ensana', label:'Ensañamiento', full:'Ensañamiento: + ese número al daño contra quien tenga algún estado alterado negativo (lo suma el mapa)'},
    {id:'enjambre', label:'Táctica de enjambre', full:'Táctica de enjambre: + ese número a la Probabilidad de Golpe por cada aliado pegado a vos al atacar con tu arma (lo suma el mapa)'},
    {id:'trinchera', label:'Aguante de trinchera', full:'Aguante de trinchera: + ese número a la Defensa y a la Defensa especial por cada enemigo pegado a vos cuando te llega el golpe (lo suma el mapa)'},
    {id:'sedbatalla', label:'Sed de batalla', full:'Sed de batalla: cuando un rival cae por tu golpe, ganás ese número de No2 (aunque pases de tu máximo)'},
    {id:'drenaesencia', label:'Drenar esencia', full:'Drenar esencia: cada crítico tuyo le roba al golpeado ese número de SP (si los tiene) y te los pasa (sin pasar de tu máximo)'},
    {id:'sedsangre', label:'Sed de sangre', full:'Sed de sangre: cuando un rival cae por tu golpe, subís ese número de lugares en el orden de turnos'},
    {id:'prisa', label:'Prisa (versión vieja)', full:'Prisa, versión vieja: ya no hace nada. Desde el 2026-11-22 la pasiva Prisa da +5 fijo al resultado de la Iniciativa (la copia vieja se convierte sola)'},
    // 💨 Iniciativa fija (2026-11-22, dueño: la Prisa «+5 al resultado de la tirada. Fijo»): se suma al RESULTADO de la tirada de Iniciativa, no al número
    // que da el tamaño del dado (Combatiente.conIniFijo). La da la Prisa (+5).
    {id:'inifijo', label:'Iniciativa fija', full:'Iniciativa fija: + ese número al resultado de tu tirada de Iniciativa (el dado no cambia). La Prisa da +5'},
    {id:'morral', label:'Morral de cazador', full:'Los trofeos no ocupan ranuras de la mochila'},
    {id:'pasamanos', label:'Pasamanos', full:'En combate, pasarle a un aliado al lado algo del cinturón no cuesta No2'},
    {id:'alforja', label:'Alforja compartida', full:'En combate, un aliado al lado puede sacar un consumible de tu mochila por 1 No2'},
    // Guantes de Buena calidad (2026-10-05, dueño): PdG con una familia de armas o a distancia, ataques especiales más baratos, soltarse, trampas
    // mejor escondidas, el primer conjuro más barato y los venenos con un stack más. Mismos ids para personajes, invocaciones y creeps.
    {id:'pdgt4', label:'PdG con punzantes', full:'PdG extra al atacar con un arma punzante (Tipo 4)'},
    {id:'pdgt6', label:'PdG con cortantes', full:'PdG extra al atacar con un arma cortante (Tipo 6)'},
    {id:'pdgt8', label:'PdG con hachas', full:'PdG extra al atacar con un hacha (Tipo 8)'},
    {id:'pdgt10', label:'PdG con contundentes', full:'PdG extra al atacar con un arma contundente (Tipo 10)'},
    {id:'pdgdist', label:'PdG a distancia', full:'PdG extra al atacar con un arma a distancia'},
    // 🔨 Maestría en armas pesadas (2026-11-20, dueño): Parry extra solo al parar con un arma de esa familia (no con un escudo).
    {id:'parryt10', label:'Parry con contundentes', full:'Parry extra al parar con un arma contundente (Tipo 10); no con un escudo'},
    // ⚔ Las maestrías por familia de arma (2026-11-20, dueño): cada una vale solo con un arma de esa familia en la mano (Combatiente.MAESTRIA_STATS).
    {id:'dmgt4', label:'Daño con punzantes', full:'Daño extra al pegar con un arma punzante cuerpo a cuerpo (Tipo 4; no arcos ni ballestas)'},
    {id:'oport4', label:'PdG de oportunidad con punzantes', full:'PdG extra en un ataque de oportunidad con un arma punzante cuerpo a cuerpo (Tipo 4)'},
    {id:'espaldat4', label:'PdG por la espalda con punzantes', full:'PdG extra al pegar por la espalda con un arma punzante cuerpo a cuerpo (Tipo 4); lo suma el mapa'},
    {id:'parryt6', label:'Parry con cortantes', full:'Parry extra al parar con un arma cortante (Tipo 6); no con un escudo'},
    {id:'bloqueot6', label:'Bloqueo con cortantes', full:'Bloqueo extra al bloquear con un arma cortante (Tipo 6); no con un escudo'},
    {id:'contrat6', label:'PdG de contraataque con cortantes', full:'PdG extra en un contraataque con un arma cortante (Tipo 6)'},
    {id:'ahorrot8', label:'Hachas: ataques seguidos más baratos', full:'No2 de menos que cuesta cada ataque con un hacha (Tipo 8) desde el segundo del turno con ella'},
    {id:'bloqueot8', label:'Bloqueo con hachas', full:'Bloqueo extra al bloquear con un hacha (Tipo 8); no con un escudo'},
    {id:'pdgarco', label:'PdG con arcos', full:'PdG extra al disparar con un arco'},
    {id:'critpotarco', label:'Crítico potente con arcos', full:'Crítico potente extra al disparar con un arco'},
    {id:'pdgballesta', label:'PdG con ballestas', full:'PdG extra al disparar con una ballesta'},
    {id:'perforaballesta', label:'Perfora con ballestas', full:'Perfora extra al disparar con una ballesta (se suma a la del arma y a la del virote)'},
    {id:'oporahorro', label:'Oportunidad más barata', full:'No2 de menos que cuesta tu ataque de oportunidad (nunca menos de 0)'},
    {id:'contraahorro', label:'Contraataque más barato', full:'No2 de menos que cuesta tu contraataque, el que hacés después de ganar un Parry (nunca menos de 0)'},
    {id:'soltarse', label:'Soltarse', full:'Suma a la tirada para soltarte de una red, un cepo o una telaraña'},
    {id:'trampaoculta', label:'Trampas mejor escondidas', full:'Suma a la dificultad para detectar las trampas que colocás'},
    {id:'ahorroespsp', label:'Primer conjuro', full:'SP de menos que cuesta el primer uso de un arma especial en el turno'},
    {id:'venenista', label:'Envenenador', full:'Stacks de más en los venenos que ponés: cada stack es un turno más y 1 de daño más por turno'},
    // Torso blando de Buena calidad (2026-10-06, dueño).
    // Torso rígido de Buena calidad (2026-10-06, dueño).
    // Pies de Buena calidad (2026-10-06, dueño).
    {id:'levantarse', label:'Levantarse rápido', full:'Levantarse de Sentado cuesta esta cantidad de No2 menos (nunca menos de 0)'},
    {id:'levitar', label:'Levitar', full:'Los primeros N casilleros que te movés en cada turno no tocan el piso: no te frena el terreno lento, no pisás ni detectás trampas y no te toca lo que es solo del piso (el terreno incendiado y las zonas del aire sí te alcanzan: pueden ser fuego o nubes); al terminar el turno tocás el piso'},
    {id:'suelagruesa', label:'Suela gruesa', full:'Lo que pisás (zonas y trampas) te hace esta cantidad menos de daño'},
    {id:'meditar', label:'Meditar', full:'Si no te moviste en tu turno anterior, al empezar el tuyo recuperás esta cantidad de SP'},
    // Piernas de Buena calidad (2026-10-06, dueño).
    {id:'embestida', label:'Embestida', full:'PdG extra en tu primer ataque del turno si llegaste al rival con tus últimos 2 pasos (o más) en línea recta hacia él'},
    // Anillos Comunes (2026-10-06, dueño).
    {id:'cascara', label:'Cáscara protectora', full:'Al empezar cada combate, un escudo de esta cantidad que no se recarga'},
    {id:'primerasangre', label:'Primera sangre', full:'Daño extra en tu primer ataque del combate, si pega'},
    {id:'calma', label:'Calma', full:'Si no atacaste en tu turno, al terminarlo recuperás esta cantidad de No2'},
    {id:'hechizoveloz', label:'Hechizo veloz', full:'Hechizo veloz: el primer hechizo (habilidad que cuesta SP) de cada turno cuesta ese número de No2 menos'},
    {id:'sangremana', label:'Sangre por maná', full:'Sangre por maná: si te falta SP para una habilidad, pagás lo que falta con vida (ese número de vida por cada SP)'},
    {id:'ecoarcano', label:'Eco arcano', full:'Eco arcano: si un área tuya le pega a 3 o más, recuperás 2 SP por cada uno de este número (el mapa)'},
    {id:'precisionarc', label:'Precisión arcana', full:'Precisión arcana: tus áreas no le pegan a esa cantidad de aliados que elegís (el mapa)'},
    {id:'bendicion', label:'Bendición duradera', full:'Bendición duradera: los estados buenos que das duran ese número de turnos más'},
    {id:'aliento', label:'Escudo de aliento', full:'Escudo de aliento: a quien curás le das +1 Defensa y +1 Res.Esp por 1 turno'},
    {id:'desborda', label:'Cura desbordante', full:'Cura desbordante: tus curas pueden pasar el máximo como Vida extra'},
    {id:'concentra', label:'Concentración', full:'Concentración: PdG.Esp extra en una habilidad que tira PdG.Esp si no te moviste en esta ronda (el mapa)'},
    {id:'foco', label:'Foco', full:'PdG.Esp extra si no te moviste ni en esta ronda ni en la anterior'},
    {id:'pulso', label:'Puntería certera', full:'PdG extra si no te moviste ni en esta ronda ni en la anterior'},
    {id:'pulsodano', label:'Puntería certera: daño', full:'Daño extra con un arma si no te moviste ni en esta ronda ni en la anterior (el Anillo de Puntería Certera Bueno)'},
    {id:'focoefesp', label:'Foco: Ef.Esp', full:'Ef.Esp extra en una habilidad que tira PdG.Esp si no te moviste ni en esta ronda ni en la anterior (el Anillo de Foco Arcano Bueno)'},
    {id:'pasofantasma', label:'Paso fantasma', full:'Evasión extra en tu próxima Evasión después de moverte 3 casilleros o más seguidos, sin otra acción en el medio, aunque sean varios movimientos: 1 + 2 suman (una sola tirada; una vez por ronda, de tu turno a tu turno siguiente, y si no lo usaste se vence al empezar tu turno; no se acumula: moverte 6 da lo mismo; cuentan caminar, la Carga y el Takle; el Salto y el Dash no cuentan y cortan la cuenta, igual que cualquier otra acción)'},
    {id:'cambiante', label:'Cambiante', full:'Al empezar el combate elegís Res. fuego, hielo o eléctrica: suma esta cantidad'},
    {id:'absorbearmadura', label:'Armadura indestructible', full:'La primera Armadura rota de cada combate se absorbe'},
    {id:'impulsofue', label:'Fuerza del Toro', full:'Una vez por combate, +N a tu última tirada de Fuerza (como la Polilla)'},
    {id:'impulsodes', label:'Manos Ligeras', full:'Una vez por combate, +N a tu última tirada de Destreza (como la Polilla)'},
    {id:'impulsoesp', label:'Clarividencia', full:'Una vez por combate, +N a tu última tirada de Especial (como la Polilla)'},
    {id:'impulsocon', label:'Piel de Roble', full:'Una vez por combate, +N a tu última tirada de Constitución (como la Polilla)'},
    {id:'polillaanillo', label:'Polilla mística (anillo)', full:'En cada combate empezás con la Polilla mística revoloteando: una vez, +2 a una tirada (el mapa la pone al empezar el combate)'},   // 🦋 (2026-12-02)
    // 💍 Los anillos del 2026-12-08 (dueño): el mapa y el turno los aplican solos.
    {id:'caracol', label:'Caparazón del caracol', full:'Si en tu turno no te moviste, al terminarlo ganás un escudo de esta cantidad (se acumula hasta 3 veces eso; se va al terminar el combate)'},
    {id:'espejocolores', label:'Espejito de colores (%)', full:'Chance (en %) de que un estado malo que te pone otro en un duelo le rebote a quien te lo puso'},
    {id:'transmutacion', label:'Transmutación (%)', full:'De cada daño especial (mágico o elemental) que te entra, este % vuelve como SP (mínimo 1)'},
    {id:'pastor', label:'Pastor', full:'Una de tus invocaciones (la primera) cuesta esta cantidad menos de SP para mantenerla y de No2 para jugar su turno'},
    {id:'pendulo', label:'Péndulo', full:'Al empezar tu turno, 1d6: par, PdG +N; impar, Evasión +N, hasta tu próximo turno'},
    {id:'regateo', label:'Regateo (%)', full:'En las tiendas pagás este % menos y te pagan este % más cuando vendés'},
    {id:'hambre', label:'Hambre', full:'Cada golpe que das te cura N; cada turno que terminás sin haber pegado perdés vida (lo que diga «Hambre: lo que saca», o N si no dice; no baja de 1)'},
    {id:'hambrepierde', label:'Hambre: lo que saca', full:'Con el Anillo del hambre: cuánta vida perdés al terminar un turno sin haber pegado'},
    {id:'vaquita', label:'Vaquita de San Antonio', full:'En cada combate, el primer estado malo que te pone otro se cancela solo (el mapa pone la vaquita al empezar el combate)'},   // 🐞 (2026-11-10)
    {id:'pasodoble', label:'Primer paso doble', full:'El primer casillero que te movés en cada turno cuesta el doble (como Lento): la contra de las piernas pesadas'},
    {id:'guardian', label:'Guardián', full:'Los aliados que están al lado tuyo tienen +N Defensa (el mapa la suma sola al aplicarles el daño; no se acumula con otro guardián)'},
    {id:'escolta', label:'Escolta (a mano)', full:'Una vez por turno podés recibir vos el golpe dirigido a un aliado al lado (1 No2). Se resuelve a mano'},
    // Escudos de Buena calidad (2026-10-06): el mapa y el duelo los aplican solos.
    {id:'paradafacil', label:'Parada fácil', full:'Tu primer Parry de cada turno no cuesta No2'},
    {id:'bloqueofirme', label:'Bloqueo firme', full:'Bloqueo +N contra el primer golpe que recibís en cada turno'},
    {id:'muroescudos', label:'Muro de escudos', full:'Defensa +N si tenés al lado un aliado con escudo (el mapa la suma sola al aplicarte el daño)'},
    {id:'empujon', label:'Empujón', full:'Si tu Bloqueo frena todo el daño de un golpe cuerpo a cuerpo, el atacante queda con Demora (baja 1 lugar en el orden de turnos)'},
    {id:'defprimer', label:'Defensa contra el primer golpe', full:'Defensa extra contra el primer golpe que recibís en cada ronda'},
    {id:'defdist', label:'Defensa contra armas a distancia', full:'Defensa extra contra los golpes de armas a distancia'},
    {id:'pagarhp', label:'Pagar con vida', full:'Con un arma especial, elegís cada vez si pagás el SP con SP o con vida (1 HP por SP)'},
    {id:'retirada', label:'Retirada limpia (%)', full:'Chance (en %) de alejarte de un rival sin darle ataque de oportunidad: 33 = 5–6 en d6, 50 = 4–6, 100 = siempre'},
    // Resistencias elementales (2026-10-04, dueño): cada una se resta al daño de su elemento (además de la Defensa especial). Situacionales: pesan poco.
    {id:'resfuego', label:'Res. fuego', full:'Resistencia al fuego: se resta a todo daño de fuego'},
    {id:'reshielo', label:'Res. hielo', full:'Resistencia al hielo: se resta a todo daño de hielo'},
    {id:'resrayo', label:'Res. eléctrica', full:'Resistencia eléctrica: se resta a todo daño eléctrico'},
    {id:'restoxico', label:'Res. tóxico', full:'Resistencia a lo tóxico: se resta a todo daño tóxico'},
    {id:'resacido', label:'Res. ácido', full:'Resistencia al ácido: se resta a todo daño de ácido'},
    {id:'resluz', label:'Res. luz', full:'Resistencia a la luz: se resta a todo daño de luz'},   // ☀🌑 (2026-10-26)
    {id:'ressiniestro', label:'Res. siniestro', full:'Resistencia a lo siniestro: se resta a todo daño siniestro'},
  ];
  const STAT_LIST = [...GRUPOS.flatMap(g=>g.derived), ...EXTRA];
  const ATTR_LIST = GRUPOS.map(g => ({id:g.id, label:g.label, full:g.full}));
  const MOD_TARGETS = [...ATTR_LIST, ...STAT_LIST];
  const STAT_LABEL = Object.fromEntries(MOD_TARGETS.map(s=>[s.id,s.label]));
  const STAT_FULL = Object.fromEntries(MOD_TARGETS.map(s=>[s.id,s.full]));
  const ES_ATTR = id => ATTR_LIST.some(a => a.id === id);

  /* ---------- Ranuras del equipo ---------- */
  const SLOT_MAP = {
    arma_1m:'mano', arma_2m:'mano',
    escudo_1m:'escudo', escudo_2m:'escudo',
    armadura_blanda:'armadura', armadura_rigida:'armadura',
    cabeza:'cabeza', manos:'manos', piernas:'piernas', pies:'pies',
    cinturon:'cinturon', mochila:'mochila', carcaj:'carcaj',
  };
  const SLOT_LABEL = {mano:'Mano (una mano)', escudo:'Escudo', armadura:'Armadura', cabeza:'Cabeza', manos:'Manos (guantes / defensa)', piernas:'Piernas', pies:'Pies', cinturon:'Cinturón', mochila:'Mochila', carcaj:'Carcaj', otro:'Otro'};
  function slotDe(tipoItem){ return SLOT_MAP[tipoItem] || 'otro'; }

  /* ---------- Durabilidad (docs/durabilidad.md; cuánta tiene cada ítem: comun/combatiente.js) ---------- */
  const SLOTS_DURABLES = ['mano', 'escudo', 'armadura', 'cabeza', 'manos', 'piernas', 'pies'];
  const SLOTS_ARMADURA = ['armadura', 'cabeza', 'manos', 'piernas', 'pies'];
  const durableItem = i => !!i && !i.consumible && SLOTS_DURABLES.includes(slotDe(i.tipoItem));
  const esArmaduraItem = i => durableItem(i) && SLOTS_ARMADURA.includes(slotDe(i.tipoItem));
  // Un escudo (no un orbe): abollado, pierde Defensa como la armadura rota (dueño, 2026-10-12).
  const esEscudoItem = i => durableItem(i) && ['escudo_1m', 'escudo_2m'].includes(i.tipoItem) && !i.orbe;
  const pierdeDefPorRotura = i => esArmaduraItem(i) || esEscudoItem(i);
  const durMax = i => Combatiente.durMax(i);
  const durActual = i => (i.dur === undefined || i.dur === null) ? durMax(i) : Math.max(0, Math.min(durMax(i), Math.round(num(i.dur))));
  const itemRoto = i => durableItem(i) && durActual(i) <= 0;
  const armRotaDe = i => Math.max(0, Math.min(durMax(i), Math.round(num(i.armRota))));

  /* ---------- Pasivas y Job ---------- */
  // Cuántas veces se compró una pasiva (las que se compran varias veces suman sus bonos).
  const pasivaCompras = x => Math.max(1, Math.floor(num(x && x.compras)) || 1);
  // Presupuesto total de Job: 3 al nivel 1 y 3 más por cada nivel.
  const jobTotal = nivel => 3 + 3 * (Math.max(1, num(nivel) || 1) - 1);
  /* 💼 Job a mano (N16, dueño, 2026-12-23): lo que el GM o el dueño del personaje le sumó o sacó por fuera del nivel, siempre con su porqué.
     `meta.jobAjustes` = [{n: 2, por: 'premio por…', cuando: 'AAAA-MM-DD', quien: 'el GM'}]. El nivel sigue sumando lo suyo aparte.
       jobAMano(meta) → la suma · jobTotalDe(S) → nivel + a mano · jobAjustar(S, n, por, quien) → el renglón anotado, o null (sin cantidad o sin porqué) */
  const jobAMano = meta => (Array.isArray(meta && meta.jobAjustes) ? meta.jobAjustes : []).reduce((a, x) => a + Math.round(num(x && x.n)), 0);
  const jobTotalDe = S => jobTotal(S.meta.nivel) + jobAMano(S.meta);
  function jobAjustar(S, n, por, quien){
    n = Math.round(num(n)); por = String(por || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if(!n || !por) return null;
    const f = new Date(), dd = x => String(x).padStart(2, '0');
    const r = {n, por, cuando: `${f.getFullYear()}-${dd(f.getMonth() + 1)}-${dd(f.getDate())}`, quien: String(quien || '').slice(0, 30)};
    S.meta.jobAjustes = [...(Array.isArray(S.meta.jobAjustes) ? S.meta.jobAjustes : []), r];
    return r;
  }

  /* ---------- 💡 Lo que alumbra (N31, dueño, 2026-12-24) ----------
     Un ítem equipado o un estado con el bono `luz` alumbra. Se puede apagar, salvo un destello (bengala) o lo pintado con pintura fluorescente
     (`luzFija`, o por el nombre: así vale también para las copias viejas). S.luzApagada = las claves de lo que está apagado: algo nuevo que alumbra
     arranca prendido. Apagado no da ni su `luz` ni su `veoculto`; los turnos le siguen corriendo. */
  const RE_LUZ_FIJA = /^Destello \(|fluorescente|^Rodela del sereno$/i;
  const nombreLuz = n => { const m = /^(?:Iluminado|Destello) \((.*)\)$/.exec(n); return m ? m[1][0].toUpperCase() + m[1].slice(1) : n; };   // «Iluminado (antorcha de brea)» → «Antorcha de brea»
  const claveLuz = (x, tipo) => tipo + ':' + String(x.id || x.nombre || '');
  // Un arma encantada con fuego (Arma ígnea) alumbra 1 y no se apaga mientras arda (dueño, 2026-12-24). La Quemadura no: «es un estado sobre el cuerpo,
  // no es que está encendido fuego».
  const luzDeFuego = e => e && e.armaElemental === 'fuego' ? 1 : 0;
  function lucesDe(S){
    const L = [], off = new Set(Array.isArray(S && S.luzApagada) ? S.luzApagada : []);
    const mira = (x, tipo, mods, stacks) => {
      const luz = (mods || []).reduce((a, m) => a + (m && m.stat === 'luz' ? num(m.val) : 0), 0) * stacks || (tipo === 'e' ? luzDeFuego(x) : 0);
      if(!(luz > 0)) return;
      const fija = !!x.luzFija || (tipo === 'e' && luzDeFuego(x) > 0) || RE_LUZ_FIJA.test(String(x.nombre || '')), clave = claveLuz(x, tipo);
      L.push({clave, nombre: nombreLuz(String(x.nombre || '')), luz, fija, apagada: !fija && off.has(clave), turnos: tipo === 'e' && !x.permanente ? num(x.turnos) : 0});
    };
    ((S && S.inventario) || []).filter(i => i && i.equipado && !itemRoto(i)).forEach(i => mira(i, 'i', i.mods, 1));
    ((S && S.efectos) || []).filter(e => e && e.activo !== false).forEach(e => mira(e, 'e', e.mods, Math.max(1, num(e.stacks) || 1)));
    return L;
  }
  // Apaga (o prende) todo lo que se puede. → {ok, prendida, luces (las que cambiaron), fijas (las que siguen prendidas igual)}
  function luzCambiar(S, prender){
    const L = lucesDe(S), sePuede = L.filter(x => !x.fija), fijas = L.filter(x => x.fija);
    const luces = sePuede.filter(x => x.apagada === !!prender);
    S.luzApagada = prender ? [] : sePuede.map(x => x.clave);
    return {ok: luces.length > 0, prendida: !!prender, luces, fijas};
  }
  const luzPrendida = S => lucesDe(S).filter(x => !x.apagada);
  const luzSirve = () => typeof lucesSirven === 'function' ? !!lucesSirven() : true;   // la luz del mapa (vtt-hexgrid/js/02): de día no alumbran
  // El aviso al apagar: los turnos siguen corriendo.
  function luzApagadaTxt(r){
    const t = (r.luces || []).filter(x => x.turnos > 0).map(x => `${x.nombre}: ${x.turnos === 1 ? 'le queda 1 turno' : `le quedan ${x.turnos} turnos`}`);
    return '🌑 Apagaste la luz: ya no te ven por ella.' + (t.length ? ` Se sigue gastando igual, aunque esté apagada (${t.join(' · ')}).` : '');
  }

  /* ---------- Cálculo ---------- */
  function modsDe(S){
    const out = {};
    const apagadas = new Set(S && Array.isArray(S.luzApagada) && S.luzApagada.length ? lucesDe(S).filter(x => x.apagada).map(x => x.clave) : []);   // 💡
    const daIgual = (x, tipo, m) => !(apagadas.size && m && (m.stat === 'luz' || m.stat === 'veoculto') && apagadas.has(claveLuz(x, tipo)));
    // tipo: de dónde viene (lo muestra la 🔍); itemId: para el PdG propio de cada arma.
    const push = (m, origen, tipo, itemId) => {
      if(!m || !m.stat) return;
      const stat = m.stat === 'rangocasteo' ? 'rng' : m.stat;   // una copia vieja con «+Rango de casteo» suma al Rango (2026-10-07)
      (out[stat] = out[stat] || []).push({val:num(m.val), origen, tipo, itemId});
    };
    (S.inventario || []).filter(i=>i.equipado).forEach(i => {
      if(itemRoto(i)) return;   // roto: ocupa el lugar pero no da ningún efecto
      if(typeof Combatiente !== 'undefined' && Combatiente.equipoFueraPorForma && Combatiente.equipoFueraPorForma(S, i)) return;   // 🐺 transformado: pelea con lo natural
      (i.mods||[]).filter(m => daIgual(i, 'i', m)).forEach(m => push(m, i.nombre, 'equipado', i.id));
      // Armadura rota de la pieza (o un escudo abollado, 2026-10-12): cada punto baja 1 su Defensa (sin pasar de lo que la pieza da).
      const ar = pierdeDefPorRotura(i) ? armRotaDe(i) : 0;
      if(ar > 0){
        const defPieza = (i.mods || []).filter(m => m.stat === 'def').reduce((a, m) => a + num(m.val), 0);
        const r = Math.min(ar, Math.max(0, defPieza));
        if(r > 0) push({stat: 'def', val: -r}, `${i.nombre} · ${esEscudoItem(i) ? 'abollado' : 'Armadura rota'} ×${ar}`, 'equipado', i.id);
      }
    });
    (S.pasivas || []).forEach(p => {
      const compras = pasivaCompras(p);
      (typeof Combatiente !== 'undefined' && Combatiente.modsPasiva ? Combatiente.modsPasiva(p) : (p.mods||[])).forEach(m => push({stat:m.stat, val:num(m.val)*compras}, p.nombre + (compras>1 ? ' ×'+compras : ''), 'pasiva'));   // (la Prisa vieja ya cuenta como +5 a Iniciativa)
    });
    (S.efectos || []).forEach(e => { if(e && e.activo !== false && luzDeFuego(e) && !(e.mods || []).some(m => m && m.stat === 'luz')) push({stat: 'luz', val: luzDeFuego(e)}, e.nombre, 'estado alterado'); });
    (typeof Combatiente !== 'undefined' && Combatiente.sinPresasDebiles ? Combatiente.sinPresasDebiles(S.efectos || []) : (S.efectos || [])).filter(e=>e.activo !== false).forEach(e => (e.mods||[]).filter(m => daIgual(e, 'e', m)).forEach(m => {   // (dos Presas: solo la más fuerte, 2026-10-25)
      const stacks = Math.max(1, num(e.stacks) || 1);
      push({stat:m.stat, val:num(m.val)*stacks}, e.nombre + (stacks>1 ? ' ×'+stacks : ''), 'estado alterado');
    }));
    return out;
  }

  function evalFormula(expr, ctx){
    try{
      const keys = Object.keys(ctx);
      const fn = new Function(...keys, 'return ('+(expr||'0')+');');
      const v = fn(...keys.map(k=>ctx[k]));
      return Number.isFinite(v) ? v : NaN;
    }catch(e){ return NaN; }
  }

  function calcular(S){
    const mods = modsDe(S);
    const modTotal = {};
    MOD_TARGETS.forEach(s => modTotal[s.id] = (mods[s.id]||[]).reduce((a,b)=>a+b.val,0));

    const attrFinal = {};
    ATTR_LIST.forEach(a => attrFinal[a.id] = num(S.attrs[a.id]) + modTotal[a.id]);

    const ctx = {
      ...attrFinal,
      nivel:num(S.meta.nivel), job:jobTotalDe(S),
      sobrecarga:0,
      floor:Math.floor, ceil:Math.ceil, round:Math.round,
      min:Math.min, max:Math.max, abs:Math.abs
    };
    STAT_LIST.forEach(s => ctx[s.id] = 0);

    const pesoEquipado = (S.inventario || []).filter(i=>i.equipado).reduce((a,i)=>a+num(i.peso),0);
    // 🎒 La mochila pasada de ranuras también pesa (2026-11-23, dueño, P312 (a)): cada ranura de más cuenta como 1 de peso y se suma a lo equipado
    // contra la Carga máxima. Las ranuras que da la mochila equipada y el Morral de cazador salen de las mismas cuentas (por eso, en cada pasada).
    let ranurasDeMas = 0;

    const base = {};
    for(let pass=0; pass<4; pass++){
      ranurasDeMas = ranurasDeMasDe(S, ctx.capmochila, ctx.morral);
      ctx.sobrecarga = Math.max(0, pesoEquipado + ranurasDeMas - (ctx.crgmax||0));
      STAT_LIST.forEach(s => {
        const v = evalFormula(S.formulas[s.id], ctx);
        base[s.id] = Number.isNaN(v) ? NaN : v;
        ctx[s.id] = (Number.isNaN(v) ? 0 : v) + modTotal[s.id];
      });
    }

    const final = {};
    STAT_LIST.forEach(s => final[s.id] = Number.isNaN(base[s.id]) ? NaN : base[s.id] + modTotal[s.id]);
    ATTR_LIST.forEach(a => { base[a.id] = num(S.attrs[a.id]); final[a.id] = attrFinal[a.id]; });

    // Efectos activos que fuerzan/alteran un stat más allá de un modificador sumable.
    const efectosActivos = (S.efectos || []).filter(e => e.activo !== false);
    // No2 máximo con Cansado, Hypeado, Exhausto y Stun/forzados (topes): regla común de personajes, invocaciones y creeps.
    final.nitros = Combatiente.nitrosMax(final.nitros, efectosActivos);
    // 💧 La recarga de SP por turno nunca baja de 1 (dueño, 2026-10-20, P215: la misma regla que los creeps con SP).
    if(!Number.isNaN(final.spregen)) final.spregen = Math.max(1, final.spregen);
    // 🛡 La Defensa y la Defensa especial no bajan de 0 (dueño, 2026-11-03), salvo un estado con `permiteNegativa` (como creeps e invocaciones).
    ['def', 'armadmg'].forEach(k => { if(!Number.isNaN(final[k]) && typeof Combatiente !== 'undefined' && Combatiente.pisoDefensa) final[k] = Combatiente.pisoDefensa(final[k], efectosActivos); });
    // Pajaritos y Lisiado ya no achican el stat: parten el RESULTADO de la tirada (ver mitadesDeTirada / tirarValorStat).
    // Inmovilizado y Rengo ya no tocan un stat: Movimiento se fundió en
    // Nitros, así que actúan al moverse (ver costoMoverCasillero).
    // Armadura arruinada se sacó (2026-09-21, repaso de debuffs): lo que la aplicaba pasó a sumar stacks de Armadura rota.

    ranurasDeMas = ranurasDeMasDe(S, final.capmochila, final.morral);
    return {base, mods, modTotal, final, pesoEquipado, ranurasDeMas, pesoTotal: pesoEquipado + ranurasDeMas, sobrecarga: Math.max(0, pesoEquipado + ranurasDeMas - (Number.isNaN(final.crgmax) ? 0 : num(final.crgmax)))};
  }
  /* 🎒 Las ranuras de la mochila (las mismas cuentas que FichaEquipo, que las usa): lo que ocupa un ítem (al menos 1, salvo `sinRanura`; P158), lo
     que ocupa la mochila (lo no equipado; con el Morral de cazador, los trofeos no) y su capacidad (S.caps.mochila + lo que da la mochila equipada).
     Una capacidad de 0 o menos es «sin límite» (nunca queda pasada). */
  const ranurasItem = i => (i && i.sinRanura) ? 0 : Math.max(1, Math.round(num(i && i.ranuras)) || 1);
  const mochilaUsadaDe = (S, morral) => (S.inventario || []).filter(i => i && !i.equipado && !(num(morral) > 0 && i.trofeo)).reduce((a, i) => a + ranurasItem(i), 0);
  const capMochilaDe = (S, capmochila) => num(S.caps && S.caps.mochila) + (Number.isNaN(Number(capmochila)) ? 0 : num(capmochila));
  function ranurasDeMasDe(S, capmochila, morral){
    const cap = capMochilaDe(S, capmochila);
    return cap > 0 ? Math.max(0, mochilaUsadaDe(S, morral) - cap) : 0;
  }

  /* ---------- Iteración 2 — Nitros (No2) y SP: los costos (movido tal cual de ficha-personaje/js/01, 2026-10-01) ----------
     Lo marcado PLACEHOLDER está sin confirmar: se ajusta acá y en la pantalla de la ficha aparece con ⚠. */
  const IT2 = {
    // Costos confirmados.
    nitrosMover: 1,               // por casillero
    nitrosConsumirCinturon: 1,
    nitrosConsumirMochila: 2,
    nitrosHabilidad: 1,           // costo por defecto de una habilidad nueva
    nitrosSigilo: 1,              // entrar en sigilo (a revisar, P1)
    nitrosLevantarse: 1,          // pararse estando Sentado (decidido 2026-09-24)
    nitrosEquipar: 1,             // equipar o desequipar un ítem, solo en modo combate del mapa
    // PLACEHOLDER: equipo, estados y catálogo viejos que daban "+N Bonos"
    // pasan a dar "+N × esto" de SP.
    spPorBono: 1,
    // PLACEHOLDER: Tipo con el que se cobra un ataque sin arma equipada.
    tipoSinArma: 4,
    // (El costo de atacar —Tipo ÷ 2 para arriba el primero— pasó al motor común: Combatiente.costoAtaque, comun/combatiente.js.)
    // PLACEHOLDER: Rengo cobra esto por casillero; Inmovilizado no deja moverse.
    nitrosMoverRengo: 2,
    inmovilizadoBloqueaMover: true,
    // PLACEHOLDER: tope de X en costos variables. null = solo frena lo
    // disponible. Si se confirma, poner una función: c => c.final.esp
    limiteXNitros: null,
    limiteXSp: null,
    // PLACEHOLDER: penalidad por peso de más. Hoy no resta nada (antes
    // restaba de Bonos); se puede sumar en la fórmula de SP (clic en el stat → fx), ej. esp*3 - sobrecarga.
    penalidadSobrecargaDefinida: false,
  };

  // 💨 Lo fijo que se suma al resultado de la tirada de Iniciativa (la Prisa: +5), con de dónde sale → {val, de} (Combatiente.iniFijoDe).
  function iniFijo(S, c){
    c = c || calcular(S);
    return Combatiente.iniFijoDe(((c.mods || {}).inifijo || []).map(m => ({nombre: m.origen, val: m.val})));
  }
  /* ❤ La vida sigue a los estados que suben o bajan la vida máxima (2026-11-29, P386 la B, P404): lo que le suman al máximo los estados que
     cuentan (Combatiente.cuentaParaVida: no lo del equipo, los anillos, las pasivas ni lo derivado), medido con el cálculo entero (con y sin ellos). */
  function vidaDeEstados(S){
    if(!S) return 0;
    const con = calcular(S).final.hpmax;
    const sin = calcular({...S, efectos: (S.efectos || []).filter(e => !Combatiente.cuentaParaVida(e))}).final.hpmax;
    const d = Math.round(num(con) - num(sin));
    return Number.isFinite(d) ? d : 0;
  }
  /* EL lugar común de un personaje y sus invocaciones: lo llama el guardado (comun/ficha-sesion.js, `o.vidaAlDia`) cada vez que esta pantalla cambió
     sus estados. `S.vidaEstados` (en la parte de los estados, viaja con ellos) = lo que la vida ya trae sumado por los estados; si ahora suman otra
     cosa, la vida sube o baja esa diferencia (Combatiente.vidaPorEstados: no baja de 1 por esto; a un caído no se le toca). null = no se sabe
     (la primera vez, o se le fueron los estados al caer): solo se anota. Las invocaciones, con InvCalculo.vidaEstadosAlDia. → true si cambió
     la vida o el máximo de alguien. */
  function vidaEstadosAlDia(S){
    if(!S) return false;
    let cambio = false;
    try{
      const ahora = vidaDeEstados(S), antes = S.vidaEstados;
      if(antes === null || antes === undefined || !Number.isFinite(Number(antes))) S.vidaEstados = ahora;
      else if(ahora !== Number(antes)){
        S.vidaEstados = ahora;
        const h = Combatiente.vidaPorEstados(S.hp, ahora - Number(antes));
        if(h !== num(S.hp)){ S.hp = h; cambio = true; }
      }
      // ❤ (P448 la C, dueño, 2026-12-03) Al sacarse una pieza que da vida (o lo que sea que no es un estado: la vida de los estados ya se movió
      // arriba), si la vida quedó por encima del máximo, se recorta al máximo, como con la Con. Al ponérsela no sube. A un caído no se le toca.
      const max = num(calcular(S).final.hpmax);
      if(Number.isFinite(max) && max > 0 && num(S.hp) > max){ S.hp = max; cambio = true; }
    }catch(err){ console.error('La vida de los estados (personaje):', err); }
    if(typeof InvCalculo !== 'undefined' && InvCalculo.vidaEstadosAlDia)
      (S.invocaciones || []).forEach(inv => { try{ if(InvCalculo.vidaEstadosAlDia(inv)) cambio = true; }catch(err){ console.error('La vida de los estados (invocación):', err); } });
    // ❤ (P355) si bajó la vida máxima, la Vida extra que pasa el tope nuevo se recorta (el personaje y cada invocación)
    try{
      if(Combatiente.recortarVidaExtra && Combatiente.recortarVidaExtra(S.efectos, calcular(S).final.hpmax, S.meta && S.meta.nombre)) cambio = true;
      (S.invocaciones || []).forEach(inv => { if(inv && Combatiente.recortarVidaExtra(inv.estados, inv.hpMax, inv.nombre)) cambio = true; });
    }catch(err){ console.error('El tope de la Vida extra:', err); }
    return cambio;
  }
  return {vidaDeEstados, vidaEstadosAlDia, iniFijo, IT2, GRUPOS, EXTRA, STAT_LIST, ATTR_LIST, MOD_TARGETS, STAT_LABEL, STAT_FULL, ES_ATTR,
    SLOT_MAP, SLOT_LABEL, slotDe, SLOTS_DURABLES, SLOTS_ARMADURA, durableItem, esArmaduraItem, esEscudoItem, pierdeDefPorRotura, durMax, durActual, itemRoto, armRotaDe,
    pasivaCompras, jobTotal, jobAMano, jobTotalDe, jobAjustar, lucesDe, luzCambiar, luzPrendida, luzSirve, luzApagadaTxt, modsDe, evalFormula, calcular, ranurasItem, mochilaUsadaDe, capMochilaDe, ranurasDeMasDe};
})();
