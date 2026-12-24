/* =========================================================
   GLOSARIO — los términos del juego que se explican al pasar el mouse (2026-10-09, pedido del dueño: «que el bono Pasos de baile, Perfora o
   Crítico frecuente aparezca como un vínculo, con otro color, y al pasar el mouse se abra la descripción de cómo funciona»).
   Un solo lugar con cada término y su explicación corta, armado de lo que ya está escrito:
   - los estados alterados (comun/estados-presets.js: su `detalle`, sin las notas ⚙/✋),
   - los bonos de las piezas (comun/ficha-calculo.js: el `full` de cada stat),
   - las mecánicas de armas y flechas (`MECANICAS`, acá abajo; antes vivían en «Detalles técnicos» de comun/item-corto.js).
   Glosario.marcar(texto) → HTML con cada término conocido (la primera vez que aparece) en un <span class="glo">; el globo lo muestra este
   archivo solo, en cualquier pantalla (también adentro de los recuadros aislados del mapa: mira `composedPath`).
   Glosario.def(termino) → {titulo, texto} | null. Glosario.CSS: el estilo del término (va también en ItemCorto.CSS, que el mapa copia en sus
   recuadros). Un término nuevo: sumarlo en `MECANICAS` (o darle `full` a su stat, o `detalle` a su estado).
   ========================================================= */
const Glosario = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const sinNotas = t => String(t || '').split(/\s*[⚙✋]/)[0].trim();

  // Las mecánicas (titulo = lo que se lee; `re` si el texto que aparece no es el título tal cual).
  const MECANICAS = [
    // Habilidades (2026-10-12, dueño: el glosario también en el selector de habilidades).
    {titulo: 'Flash', re: 'Flash', texto: 'Flash: se puede usar en cualquier momento, también en el turno de otro (por ejemplo, en medio de un duelo). Si la usás en turno ajeno, cuesta el doble de SP. ⚙ Al usarla, si el mapa no sabe de quién es el turno, te pregunta si es tu turno; cobra solo lo que corresponde.'},
    {titulo: 'Maldición', re: 'Maldición(?! (?:debilitante|extenuante|tormentosa))', texto: 'Maldición: tirás tu PdG.Esp contra la Res.Esp del objetivo; si ganás, le pasa el efecto. Empate: la regla general del juego.'},
    {titulo: 'Tipo', re: 'Tipo (?:4|6|8|10|12)', texto: 'Tipo N: el dado del arma (Tipo 6 = d6) y contra qué Resistencia a crítico pega. El primer ataque del turno cuesta la mitad del Tipo en No2 y los siguientes, el Tipo entero.'},
    {titulo: 'Amplificado', re: 'amplificados?', texto: 'Daño amplificado: dados de daño de más que no pesan.'},
    {titulo: '2 manos', re: '2 manos|a dos manos', texto: 'A dos manos: ocupa las dos manos (no se puede llevar un escudo ni otra arma).'},
    {titulo: 'Honda', re: 'honda', texto: 'Honda: arma de rango contundente. Suma tu Dmg entero (la fuerza del brazo), no tiene tiro alto y no pega de cerca: necesita 2 casilleros libres en el medio (pega desde el tercer anillo). Su alcance es el promedio de tu Rango y tu Fuerza (para arriba): la fuerza del brazo cuenta. Cada tiro cuesta lo de cualquier arma de su Tipo. No hace ataques de oportunidad.'},
    {titulo: 'Arco', re: 'arco', texto: 'Arco: suma la mitad de tu Dmg (para arriba) y tiene Tiro alto (salvo que diga «Sin tiro alto»). Dispara con al menos 1 casillero libre entre vos y el objetivo (no al de al lado); con el arco no se pega cuerpo a cuerpo, no se hacen ataques de oportunidad ni se parrea.'},
    {titulo: 'A distancia', re: 'a distancia', texto: 'Arma a distancia: el daño es solo el del arma, no suma tu Dmg.'},
    {titulo: 'Recarga', re: 'Recarga \\d', texto: 'Recarga N (ballestas): el primer disparo del turno cuesta N No2, el segundo 2N, el tercero 3N… (1 = rápida, 2 = común, 3 = de asedio). Pocos tiros y fuertes. No suma tu Dmg: el daño es el del arma. A diferencia del arco, dispara con el rival al lado.'},
    {titulo: 'Apuntada', re: 'Apuntada \\+\\d', texto: 'Apuntada +N: si no te moviste en esta ronda, el disparo suma +N al PdG (el francotirador quieto). En combate vale recién desde la ronda 2. ⚙ Lo suma el mapa al apuntar, con un cartel cuando se activa y un aviso si te vas a mover.'},
    {titulo: 'Llega cargada', re: 'Llega cargada', texto: 'Llega cargada: el primer disparo del turno es gratis (0 No2) si con esta ballesta no disparaste el turno anterior. Lo lento es volver a cargarla.'},
    {titulo: 'Atraviesa escudos', re: 'Atraviesa escudos', texto: 'Atraviesa escudos: si te paran el disparo con un escudo, el escudo se abolla: el que lo paró queda con 1 stack de Armadura rota. ⚙ Lo aplica el mapa.'},
    {titulo: 'Tensar', re: 'Tensar \\+\\d', texto: 'Tensar +N: al disparar podés tensar el arco a fondo: pagás 1 No2 más y el disparo suma +N al PdG. Se elige en cada disparo. ⚙ El mapa lo pregunta al apuntar.'},
    {titulo: 'Largo alcance', re: 'Largo alcance', texto: 'Largo alcance: podés disparar hasta 4 casilleros más allá de tu alcance, con ese PdG de menos por cada casillero de más. ⚙ Lo resta el mapa al apuntar.'},
    {titulo: 'Emboscada', re: 'Emboscada', texto: 'Emboscada: tu primer disparo del combate (desde que el mapa pasa a combate) suma ese Crítico frecuente. ⚙ Lo suma el mapa.'},
    {titulo: 'Matabestias', re: 'Matabestias', texto: 'Matabestias: daño de más contra una bestia (el tipo de criatura del creep). ⚙ Lo suma el mapa.'},
    {titulo: 'Contra el Marcado', re: 'Contra el Marcado', texto: 'Contra el Marcado: PdG de más contra un objetivo Marcado (por ejemplo, con una Flecha marcadora). ⚙ Lo suma el mapa.'},
    {titulo: 'Espalda a distancia', re: 'Espalda a distancia', texto: 'Espalda a distancia: si todo el trayecto del disparo pasa por el punto ciego del objetivo (los casilleros de atrás, que no ve), suma ese bono. No hace falta estar en sigilo. ⚙ Lo mira el mapa.'},
    {titulo: 'Afinidad especial', re: 'Afinidad (?:especial|elemental)', texto: 'Afinidad especial: con este arco, el daño de las flechas especiales de fuego, hielo, eléctricas, tóxicas y de ácido suma +1.'},
    {titulo: '💡 Alumbra', re: 'Alumbra', texto: 'Alumbra: con poca luz (hasta «Luz tenue») te hace ver más lejos, y también a tu espalda; pero los enemigos te ven de lejos, a vos y a quien esté dentro de esa luz. Se apaga y se prende tocando la 💡 de tu token (un destello o la pintura fluorescente, no) y para entrar en sigilo tiene que estar apagada. De día no hace nada. ⚙ Lo hace el mapa.'},
    {titulo: 'Apuntando', re: 'Apuntando', texto: 'Apuntando (Apuntar, del Shooter): tu próximo disparo común con un arma a distancia suma +1 PdG y Crítico potente +2 por cada stack (de 1 a 3; hasta 4 en nivel 2), aunque sea en otro turno; se gasta al disparar. Los skills de disparo, como Headshot, no lo usan ni lo gastan. ⚙ Lo suma el mapa.'},
    {titulo: 'Flecha en la cuerda', re: 'Flecha en la cuerda', texto: 'Flecha en la cuerda: si no disparaste con este arco el turno anterior, el primer disparo del turno cuesta 1 No2 menos.'},
    {titulo: 'Encadenar', re: 'Encadenar', texto: 'Encadenar: si el disparo anterior de este turno pegó, el siguiente cuesta 1 No2 menos. ⚙ El mapa anota si pegó.'},
    {titulo: 'Respiración contenida', re: 'Respiración contenida', texto: 'Respiración contenida: el primer disparo del turno suma +2 PdG; si disparás de nuevo en el mismo turno, esos tienen −2.'},
    {titulo: 'Racha', re: 'Racha', texto: 'Racha: si sacás un crítico, tu próximo disparo de este turno tiene Crítico frecuente +1.'},
    {titulo: 'Lectura del viento', re: 'Lectura del viento', texto: 'Lectura del viento: +1 PdG por cada golpe seguido al mismo blanco, hasta lo que diga el arco (hasta +1 en los Comunes, +2 en los Buenos, +3 en los Raros). Si errás o le tirás a otro, vuelve a 0.'},
    {titulo: 'Tiro alto sin castigo', re: 'Tiro alto sin castigo', texto: 'Tiro alto sin castigo: el tiro alto (por encima de los tokens) no te resta PdG.'},
    {titulo: 'Blanco en movimiento', re: 'Blanco en movimiento|Contra el que corre', texto: 'Blanco en movimiento: PdG de más contra un rival que se movió 3 casilleros o más en su último turno completo (en la primera ronda, si todavía no jugó, no cuenta).'},
    {titulo: 'Abanico', re: 'Abanico', texto: 'Abanico: si en el mismo turno le disparás a un blanco distinto del anterior, ese disparo suma +1 PdG.'},
    {titulo: 'Humanos+', re: 'Humanos\\+', texto: 'Humanos+: humanos, elfos, enanos y otras especies civilizadas (un tipo de criatura de los creeps).'},
    {titulo: 'Contra humanos', re: 'Contra humanos', texto: 'Contra humanos: daño de más contra un creep Humanos+ o humanoide (el arco del cazador de recompensas).'},
    {titulo: 'Contra lo sobrenatural', re: 'Contra lo sobrenatural', texto: 'Contra lo sobrenatural: daño de más contra un creep no-muerto, demonio, interdimensional o adefesio. ⚙ Lo suma el mapa según el tipo de criatura del creep.'},
    {titulo: 'Arco duro', re: 'Arco duro', texto: 'Arco duro: si tu Fuerza es menor que la que dice, tus disparos con este arco tienen −2 PdG.'},
    {titulo: 'Mínima más larga', re: 'Mínima más larga', texto: 'Mínima más larga: este arco necesita 2 casilleros libres entre vos y el blanco (los demás, 1).'},
    {titulo: 'Flecha de más', re: 'Flecha de más', texto: 'Flecha de más: la primera flecha especial que disparás en el combate no cobra su No2.'},
    {titulo: 'Alcance con caída', re: 'Alcance con caída', texto: 'Alcance con caída: podés disparar hasta 4 casilleros más allá de tu alcance, pero el disparo pierde ese daño por cada casillero de más. ⚙ Lo resta el mapa.'},
    {titulo: 'Apuntada firme', re: 'Apuntada firme', texto: 'Apuntada firme +N: si no te moviste ni en esta ronda ni en la anterior, el disparo suma +N al PdG (desde la ronda 2 del combate). ⚙ Lo suma el mapa, con un cartel cuando se activa y un aviso si te vas a mover.'},
    {titulo: 'Tiro al vuelo', re: 'Tiro al vuelo', texto: 'Tiro al vuelo: PdG de más contra un blanco que vuela o levita. ⚙ Lo suma el mapa.'},
    {titulo: 'Tirador de apoyo', re: 'Tirador de apoyo', texto: 'Tirador de apoyo: PdG de más contra un rival que está pegado a un aliado tuyo. ⚙ Lo suma el mapa.'},
    {titulo: 'Remate', re: 'Remate', texto: 'Remate: Crítico frecuente de más contra un objetivo Sentado o Inmovilizado. ⚙ Lo suma el mapa.'},
    {titulo: 'Primer disparo', re: 'Primer disparo: \\+1 dado', texto: 'Primer disparo: el primer disparo del combate (desde que el mapa pasa a combate) tira un dado de daño más. ⚙ Lo suma el mapa.'},
    {titulo: 'Punta de diamante', re: 'Punta de diamante', texto: 'Punta de diamante: contra un objetivo con Defensa 10 o más, el disparo suma Perfora +2. ⚙ Lo aplica el mapa con el daño.'},
    {titulo: 'Remachadora', re: 'Remachadora', texto: 'Remachadora: cada golpe seguido al mismo blanco suma Perfora +1 (hasta +3). Si errás, si te lo bloquean o si le tirás a otro, vuelve a 0. ⚙ Lo lleva el mapa del GM.'},
    {titulo: 'Virote recuperable', re: 'Virote recuperable', texto: 'Virote recuperable: con esta ballesta, un virote especial que erra no se rompe contra un obstáculo: queda en el piso para levantarlo.'},
    {titulo: 'Cargador', re: 'Cargador \\d', texto: 'Cargador N: los N primeros virotes especiales que disparás en el combate no cobran su No2 de más.'},
    {titulo: 'Carcaj integrado', re: 'Carcaj integrado', texto: 'Carcaj integrado +N: mientras está equipada, tu carcaj guarda N virotes o flechas especiales más.'},
    {titulo: 'Doble cuerda', re: 'Doble cuerda', texto: 'Doble cuerda: el segundo disparo del turno cuesta como el primero y después sube de a uno (con Recarga 2: 2, 2, 4, 6, 8…).'},
    {titulo: 'Tiro rápido', re: 'Tiro rápido', texto: 'Tiro rápido: cada disparo más del turno cuesta 1 No2 más que el anterior, no la Recarga entera (con Recarga 2: 2, 3, 4…).'},
    {titulo: 'Tiro alto', re: 'Tiro alto', texto: 'Tiro alto: dispara por encima de los tokens que tapan la línea (no de los Sólidos), con el objetivo a 4 casilleros o más y PdG −2 en ese disparo. Lo tienen todos los arcos. ⚙ El mapa lo ofrece solo.'},
    {titulo: 'Sin tiro alto', re: 'Sin tiro alto', texto: 'Sin tiro alto: a diferencia del resto de los arcos, este no puede tirar por encima de los tokens que tapan la línea.'},
    {titulo: 'Distancia ideal', re: 'Distancia ideal', texto: 'Distancia ideal: si el objetivo está en esa franja, el disparo suma el bono que dice. «Cerca» = a 3 o 4 casilleros; «media distancia» = una franja en la mitad de tu alcance; «lejos» = los 3 últimos casilleros de tu alcance, nunca antes del 8. ⚙ Al apuntar, los objetivos en esa franja brillan en celeste.'},
    {titulo: 'Línea de tiro', re: 'Línea de tiro', texto: 'Línea de tiro: la tapan los Sólidos y cualquier token en el medio, aliado o rival. Si está tapada o roza, el mapa avisa y lo decide la mesa.'},
    {titulo: 'Daño directo', re: '[Dd]año [a-záéíóú ]{0,20}directo|directo a la vida', texto: 'Daño directo: va derecho a la vida. No lo frenan la Defensa ni la Defensa especial; solo la resistencia a su elemento (fuego, hielo, rayo, tóxico, ácido), si tiene uno. No hace crítico. Es el daño de las varitas y los proyectiles mágicos chicos.'},
    {titulo: 'Perfora', re: 'Perfora \\d+|perfora \\d+|Perfora', texto: 'Perfora N: N puntos del golpe pasan siempre, aunque la Defensa de quien lo recibe frene el resto. El daño nunca es menos de N (ni más que el golpe). Con un crítico no hace falta: el crítico ya ignora la Defensa entera.'},
    {titulo: 'Crítico frecuente', texto: 'Crítico frecuente (Crít.Frec.): achica el rango del crítico (críticos más seguidos). El rango no baja de 2: en un Tipo 4 sirve hasta +2.'},
    {titulo: 'Crítico potente', texto: 'Crítico potente (Crít.Pot.): hace más fuerte el crítico, no lo hace más seguido. Sin él, el d20 del crítico da ×2 con 7 o más, ×3 con 17 o más y ×4 con un 20. Cada punto baja 1 el ×2; cada 2 puntos, 1 el ×3; cada 3 puntos, 1 el ×4.'},
    {titulo: 'PdG en oportunidad', texto: 'PdG en oportunidad: solo se suma en un ataque de oportunidad (cuando un rival se aleja de tu lado).'},
    {titulo: 'PdG en contraataque', texto: 'PdG en contraataque: solo se suma en un contraataque (después de ganar un Parry y un Bloqueo).'},
    {titulo: 'Res. crítico', re: 'Res\\. crítico|Resistencia a crítico', texto: 'Resistencia a crítico (Res. crítico): sube en ese número la diferencia que hace falta para el crítico de un arma de ese Tipo, en cada nivel (Tipo 4 con Res. ×1: 5, 10, 15…). El Crítico frecuente la compensa punto por punto.'},
    {titulo: 'Por la espalda', texto: 'Por la espalda: cuenta solo si quien ataca está en sigilo y en el casillero justo de atrás del defensor (si lo ve, se da vuelta). ⚙ El mapa lo suma solo.'},
    {titulo: 'No se puede parrear', texto: 'No se puede parrear: contra esta arma el defensor solo puede esquivar.'},
    {titulo: 'Oportunidad sin No2', texto: 'Oportunidad sin No2: el ataque de oportunidad con esta arma no cuesta Nitros.'},
    {titulo: 'd20 en el crítico', re: 'd20 en el crítico', texto: '+N d20 en el crítico: cuando el golpe es crítico se tiran N d20 más para el multiplicador (más chance de ×3, ×4 y de supercrítico).'},
    {titulo: 'Primer ataque', re: 'Primer ataque −\\d+ No2', texto: 'Primer ataque −N No2: el primer ataque normal del turno con esta arma cuesta N No2 menos.'},
    {titulo: 'Si es crítico', re: 'Si es crítico', texto: '⚡ Si es crítico (Critical Matters): ese efecto solo entra si el golpe fue crítico.'},
    {titulo: 'seguro si es crítico', texto: 'Seguro si es crítico: con un golpe crítico, el efecto entra sin tirar.'},
    {titulo: 'siempre', re: '\\(siempre\\)', texto: 'Siempre: el efecto entra en todo golpe que pegue, sin tirar.'},
    {titulo: 'Atado al antebrazo', re: '[Aa]tado al antebrazo', texto: 'Atado al antebrazo: el escudo va sujeto al brazo y no ocupa la mano, así que se puede llevar con dos armas. Ataja igual que cualquier escudo (Parry, Bloqueo, Golpe de escudo).'},
    {titulo: 'Resistente', re: 'Resistente(?: ×\\d+)?', texto: 'Resistente: aguanta más desgaste antes de romperse (+1 de durabilidad por cada ×).'},
    {titulo: 'Frágil', re: 'Frágil(?: ×\\d+)?', texto: 'Frágil: aguanta menos desgaste antes de romperse (−1 de durabilidad por cada ×).'},
    {titulo: 'Durabilidad', texto: 'Durabilidad: cuánto desgaste aguanta antes de romperse (6 por punto de Peso, mínimo 6). Una pieza rota no da sus bonos y repararla cuesta el doble.'},
    {titulo: 'Daño elemental', re: '\\+\\d*d\\d+ (?:eléctrico|tóxico|de fuego|de hielo|de ácido)', texto: 'Daño elemental: se tira aparte cuando el golpe pega y va directo a la vida: no lo frenan la Defensa ni la Defensa especial, solo la resistencia a su elemento. No se multiplica con el crítico.'},
    {titulo: 'Drena vida', texto: 'Drena vida N %: quien ataca se cura el N % de la vida que el golpe le sacó de verdad (lo que frena la armadura no cuenta).'},
    {titulo: 'Rompe armadura', re: 'Rompe armadura|Armadura rota doble', texto: 'Rompe armadura: deja Armadura rota (−1 de Defensa por stack). «Doble»: 2 stacks por golpe.'},
    {titulo: 'Demora', texto: 'Demora: baja al golpeado 1 lugar en el orden de turnos. ⚙ Lo hace el mapa.'},
    {titulo: 'Aturdir', texto: 'Aturdir: lo deja con Stun.'},
    {titulo: 'Derribar', texto: 'Derribar: cae al suelo y queda Sentado (Evasión a la mitad, no puede atacar). Levantarse cuesta 1 No2.'},
    {titulo: 'Salto', re: 'salta', texto: 'Salto (rayo): pasa al rival más cercano del mismo bando, a 3 casillas o menos, una vez por objetivo. Si lleva daño, salta con la mitad (para abajo): quien recibe 1 es el último.'},
    {titulo: 'Flecha especial', texto: 'Flecha especial: va en el carcaj y se elige al disparar con un arco. Se gasta al dispararla, pegue o no (si erra, queda en el piso y se puede levantar); su efecto entra siempre que pegue.'},
    // 🔍 Para «Ver detalle» de zonas y trampas (2026-11-22, dueño: «le agregaría el glosario con hover… sumale glosario a otros términos que te
    // parezcan pertinentes»). Las tres resistencias, del manual (nota «Resistencias»; siguen en pausa: P286); antes el globo decía solo el nombre largo.
    {titulo: 'Res.Esp', re: 'Res\\.Esp|Resistencia especial', texto: 'Resistencia especial (Res.Esp): sale de la Constitución. Es la que se tira contra el daño y los efectos especiales (mágicos), por ejemplo contra el PdG.Esp o el Ef.Esp de quien lanza una maldición, una zona o una trampa mágica.'},
    {titulo: 'Res.CC', re: 'Res\\.CC|Resistencia al crowd control', texto: 'Resistencia al control (Res.CC): sale de la Constitución. Es la que se tira contra los estados que te quitan el control de lo que hacés (Stun, Inmovilizado, Rengo, Lisiado, Pajaritos, Exhausto).'},
    {titulo: 'Res.Mt', re: 'Res\\.Mt|Resistencia mental', texto: 'Resistencia mental (Res.Mt): sale del Especial. Es la que se tira contra el control mental y las maldiciones de la mente (por ejemplo, contra la Mala sombra).'},
    // Los stats que la tarjeta nombra y que salen de comun/ficha-calculo.js (el mapa no lo carga de entrada: sin esto, el globo aparecía recién después
    // de abrir una Botonera). Mismo texto que su `full` (o más claro donde era solo el nombre largo).
    {titulo: 'Ef.Esp', re: 'Ef\\.Esp|Efecto especial', texto: 'Efecto especial (Ef.Esp): la potencia de los efectos del Especial (daño u otros), para habilidades y trampas mágicas.'},
    {titulo: 'PdG.Esp', re: 'PdG\\.Esp|Probabilidad de golpe especial', texto: 'Probabilidad de Golpe especial (PdG.Esp): sale del Especial. Es lo que tira quien usa una habilidad especial para que le entre, contra la Evasión o la resistencia del objetivo.'},
    {titulo: 'Defensa especial', re: 'Defensa especial|Def\\. especial', texto: 'Defensa especial (Def. especial): se resta al daño especial (arcano, eléctrico, fuego, hielo, tóxico, ácido), como la Defensa al físico. No la frena: el daño directo (proyectiles chicos) ni el True Damage. No sale de ningún atributo: la da el equipo.'},
    {titulo: 'Resistencia elemental', re: '[Rr]esistencia (?:al fuego|al hielo|al rayo|eléctrica|a lo tóxico|al ácido|a la luz|a lo siniestro)', texto: 'Resistencia a un elemento (fuego, hielo, rayo, tóxico, ácido, luz, siniestro): se resta a todo daño de ese elemento, además de la Defensa especial. Es lo único que frena el daño directo de ese elemento.'},
    {titulo: 'Suela gruesa', texto: 'Suela gruesa: lo que pisás (zonas y trampas) te hace esta cantidad menos de daño.'},
    {titulo: 'Fuego amigo', texto: 'Fuego amigo: si un área le pega también a los aliados de quien la puso. Una trampa la disparan solo los rivales de quien la puso (los aliados le pasan por encima); con fuego amigo, al dispararse su efecto alcanza a todos los que estén adentro. Una zona con fuego amigo le pega a cualquiera que entre, menos a quien la puso.'},
    {titulo: 'Mantenimiento', texto: 'Mantenimiento: la fase que cierra cada ronda, cuando ya jugó el último del orden de turnos (el ⟳ del GM). Se recargan los No2, se recupera SP, pegan el veneno, el sangrado y lo que daña por turno, y bajan un turno los estados y lo que está puesto en el mapa con turnos contados.'},
    {titulo: 'Carcaj', re: 'carcaj', texto: 'Carcaj: guarda las flechas y los virotes especiales. Sin un carcaj puesto, cualquier arco o ballesta trae uno incluido de 5 lugares, que no pesa ni ocupa lugar.'},
  ];
  // Lo que se da por sabido (se usa en todos lados: marcarlo llenaría todo de vínculos).
  const BASICOS = new Set(['fuerza', 'destreza', 'especial', 'constitución', 'agilidad', 'pdg', 'dmg', 'evasión', 'parry', 'bloqueo', 'defensa', 'iniciativa',
    'alcance', 'rango', 'hp', 'sp', 'no2', 'vida', 'peso', 'percepción', 'visión', 'nitros', 'eva', 'def']);
  // 🔍 Los básicos que SÍ se marcan en «Ver detalle» de zonas y trampas (2026-11-22, dueño: los términos de las tiradas y stats): en el resto del juego
  // siguen sin marcarse (llenarían todo de vínculos); ahí se piden con marcar(texto, {basicos: true}). `re` evita pisar «PdG.Esp» y «Defensa especial».
  const BASICOS_TXT = [
    {titulo: 'PdG', re: 'PdG(?!\\.)|Probabilidad de [Gg]olpe(?! especial)', texto: 'Probabilidad de Golpe (PdG): es lo que tira quien ataca para pegar. Se compara con la Evasión (o el Parry) de quien se defiende: si la supera, pega. Lo que le sobra también decide si es crítico.'},
    {titulo: 'Defensa', re: 'Defensa(?! especial)', texto: 'Defensa: se le resta al daño físico de cada golpe que te pega (la da sobre todo la armadura). Un crítico la ignora entera; el daño especial lo frena la Defensa especial, y el daño directo no lo frena ninguna.'},
    {titulo: 'Evasión', texto: 'Evasión: lo que tirás para esquivar, contra el PdG (o el PdG.Esp) de quien te ataca: si no te supera, no te pega. La tirada nunca baja de 1.'},
  ];
  // Efectos de arma que conviene explicar con el texto de arma (más preciso que el del estado).
  const EF_ARMA = {
    Rengo: 'Rengo: 3 turnos en que moverse le cuesta 2 No2 por casillero.',
    Lisiado: 'Lisiado: 3 turnos con el PdG y el Parry a la mitad.',
    Sangrado: 'Sangrado: pierde 1 HP por stack en cada turno (entra con 2). El de un arma dura 2 turnos; con un golpe crítico, queda permanente. Si ya sangraba: +1 stack.',
    Veneno: 'Veneno: pierde 1 HP por stack en cada turno y un stack por turno. Los stacks nuevos se suman a los que ya tenía. Necesita que el golpe haga daño.',
  };

  // 📖 Los globos de un término con sigla arrancan «Nombre completo (Sigla): …», una sola vez (2026-11-28, dueño: el de «Probabilidad de Golpe»
  // repetía el nombre). Las de MECANICAS y BASICOS_TXT ya vienen escritas así; los stats de comun/ficha-calculo.js con sigla («Res. fuego»,
  // «Hp.Max», «Regen. vida»…) se arman acá, sin tocar su `full` (la ficha lo usa tal cual): «Resistencia al fuego (Res. fuego): se resta…».
  const esSigla = l => /\.|^[A-Z]{2}|^[A-Z][a-z]{1,2}$|^PdG [A-Z]/.test(l);
  function conSigla(label, full, m, defs){
    if(!esSigla(label)) return full;
    let largo = full, resto = '';
    const par = /^([^(:]+?)\s*\((.+)\)$/.exec(full);
    if(m){ largo = m[1]; resto = full.slice(m[0].length); }
    else if(par){ largo = par[1]; resto = par[2]; }
    if(largo.toLowerCase() === label.toLowerCase()) return full;
    const ya = defs.get(largo.toLowerCase());   // «Crít.Frec.» → el de «Crítico frecuente», si ya nombra la sigla
    const c = ya && /^([^:]{1,90}):\s+/.exec(ya.texto);
    if(c && c[1].includes(`(${label})`)) return ya.texto;
    return `${largo} (${label})` + (resto ? `: ${resto}` : '');
  }
  const reEsc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let cache = null, firma = '';
  function lista(){
    const f = [typeof ESTADOS_PRESET !== 'undefined' ? ESTADOS_PRESET.length : 0, typeof FichaCalculo !== 'undefined' ? 1 : 0].join('|');
    if(cache && firma === f) return cache;
    const defs = new Map();   // título (minúsculas) → {titulo, texto, re}
    const poner = (titulo, texto, re, pisar) => {
      const k = String(titulo || '').trim().toLowerCase();
      if(!k || !texto || BASICOS.has(k) || (defs.has(k) && !pisar)) return;
      defs.set(k, {titulo: String(titulo).trim(), texto: String(texto).trim(), re: re || reEsc(String(titulo).trim())});
    };
    MECANICAS.forEach(m => poner(m.titulo, m.texto, m.re, true));
    Object.entries(EF_ARMA).forEach(([n, t]) => poner(n, t, null, true));
    if(typeof ESTADOS_PRESET !== 'undefined') ESTADOS_PRESET.forEach(e => { if(e && e.nombre && e.detalle) poner(e.nombre, sinNotas(e.detalle)); });
    if(typeof FichaCalculo !== 'undefined'){
      const stats = [...(FichaCalculo.EXTRA || []), ...((FichaCalculo.GRUPOS || []).flatMap(g => g.derived || []))];
      stats.forEach(s => {
        if(!s || !s.label || !s.full || s.full === s.label || /^Tipo \d/.test(s.label)) return;
        const m = /^([^:]{3,40}):\s/.exec(s.full);   // «Defensa especial: se resta…» → también se reconoce «Defensa especial»
        // «PdG Contra» (el stat) no es «PdG contra la Evasión» (la búsqueda no distingue mayúsculas): solo si no sigue una palabra (2026-11-28).
        poner(s.label, conSigla(s.label, s.full, m, defs), s.label === 'PdG Contra' ? 'PdG Contra(?!\\s+\\p{L})' : null);
        if(m && m[1].toLowerCase() !== s.label.toLowerCase()) poner(m[1], conSigla(s.label, s.full, m, defs));
      });
    }
    const arr = [...defs.values()].sort((a, b) => b.re.length - a.re.length);
    const reDe = a => a.length ? new RegExp(a.map(d => `(?<![\\p{L}\\d])(${d.re})(?![\\p{L}\\d])`).join('|'), 'giu') : null;
    const bas = BASICOS_TXT.map(b => ({titulo: b.titulo, texto: b.texto, re: b.re || reEsc(b.titulo)}));
    const arrBas = [...arr, ...bas].sort((a, b) => b.re.length - a.re.length);
    const basPorTitulo = new Map(bas.map(b => [b.titulo.toLowerCase(), b]));
    cache = {arr, porTitulo: defs, re: reDe(arr), arrBas, reBas: reDe(arrBas), basPorTitulo};
    firma = f;
    return cache;
  }
  function def(termino){ const k = String(termino || '').trim().toLowerCase(), L = lista(); const d = L.porTitulo.get(k) || L.basPorTitulo.get(k); return d ? {titulo: d.titulo, texto: d.texto} : null; }

  // El texto, escapado, con cada término conocido marcado (la primera vez que aparece).
  // o = {usados: Set (compartido entre varios textos de una misma tarjeta: así un término se marca una sola vez en toda la tarjeta),
  //      basicos: true (también PdG, Defensa y Evasión: BASICOS_TXT)}.
  function marcar(texto, o){
    o = o || {};
    const t = String(texto ?? '');
    const L = lista();
    const re = o.basicos ? L.reBas : L.re, arr = o.basicos ? L.arrBas : L.arr;
    if(!t || !re) return esc(t);
    const usados = o.usados instanceof Set ? o.usados : new Set();
    let out = '', ultimo = 0;
    re.lastIndex = 0;
    for(let m; (m = re.exec(t));){
      const i = m.slice(1).findIndex(x => x !== undefined);
      const d = arr[i];
      if(!d || usados.has(d.titulo)) continue;
      usados.add(d.titulo);
      out += esc(t.slice(ultimo, m.index)) + `<span class="glo" tabindex="0" data-glo="${esc(d.titulo)}">${esc(m[0])}</span>`;
      ultimo = m.index + m[0].length;
    }
    return out + esc(t.slice(ultimo));
  }

  // El estilo del término (va también adentro de los recuadros aislados) y el del globo (en la página).
  const CSS = `.glo{color:#8FD3F0;text-decoration:underline dotted rgba(143,211,240,.7);text-underline-offset:2px;cursor:help;border-radius:2px}
.glo:hover,.glo:focus{background:rgba(143,211,240,.14);outline:none}`;
  const CSS_GLOBO = `#glo-pop{position:fixed;z-index:100200;max-width:320px;background:#1d1712;color:#EDE3D6;border:1px solid #8FD3F0;border-radius:8px;
padding:9px 12px;font:13px/1.45 system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.55);pointer-events:none;display:none;white-space:pre-line}
#glo-pop b{display:block;color:#8FD3F0;font-size:12px;letter-spacing:.03em;margin-bottom:3px}
#glo-pop b.glo-en{display:inline;font-size:inherit;letter-spacing:0;margin:0}`;
  // 📖 Lo que dice el globo (2026-11-28): el nombre una sola vez, en negrita, y la explicación a continuación —
  // «**Probabilidad de Golpe (PdG):** es lo que tira…». Si el texto arranca con el nombre del término (o con lo subrayado: «Perfora N»,
  // «Salto (rayo)», «Daño amplificado»), esa es la negrita; si no lo nombra («Arde: pierde…», de Quemadura), va el nombre arriba y el texto debajo.
  function htmlGlobo(d, marcado){
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    const nombre = String(d.titulo).replace(/\s*\([^)]*\)\s*$/, '').toLowerCase();
    const visto = String(marcado || '').trim().toLowerCase();
    const nombra = h => { h = h.toLowerCase(); return h.includes(nombre) || (!!visto && h.includes(visto)); };
    const cab = /^([^:]{1,90}):\s+/.exec(d.texto);
    if(cab && nombra(cab[1])) return `<b class="glo-en">${esc(cap(cab[1]))}:</b> ${esc(d.texto.slice(cab[0].length))}`;
    if(!/:\s/.test(d.texto) && d.texto.length <= 90 && nombra(d.texto)) return `<b class="glo-en">${esc(cap(d.texto))}</b>`;
    const titulo = String(marcado || d.titulo).trim();
    return `<b>${esc(cap(titulo))}</b>${esc(cap(d.texto))}`;
  }
  // 💥 Crítico potente con su número (2026-12-12, dueño: «que poniendo el mouse ya te muestre exactamente cómo modifica los umbrales del d20
  // con ese valor»). Los umbrales son los de comun/critico.js (Critico.umbrales; copia de la cuenta por si la página no lo carga).
  const umbralesPot = P => (typeof Critico !== 'undefined' && Critico.umbrales) ? Critico.umbrales(P)
    : {doble: Math.max(1, 7 - P), triple: Math.max(1, 17 - Math.floor(P / 2)), cuadruple: Math.max(1, 20 - Math.floor(P / 3))};
  function textoPotente(P){
    P = Math.max(0, Math.round(Number(P) || 0));
    const u = umbralesPot(P);
    const con = (n, base) => (n <= 1 ? 'con cualquier número' : n >= 20 ? 'con un 20' : `con ${n} o más`) + (n !== base ? ` (sin él, ${base >= 20 ? '20' : base + ' o más'})` : ' (igual que sin él)');
    return `Crítico potente +${P}: el d20 del crítico da\n• doble daño (×2) ${con(u.doble, 7)}\n• triple daño (×3) ${con(u.triple, 17)}\n• cuádruple daño (×4) ${con(u.cuadruple, 20)}\n`
      + 'No hace el crítico más seguido (eso es el Crítico frecuente). Si se suma con otro Crítico potente, vale el total.';
  }
  // El número escrito al lado del término: «Crítico potente +4», «Crít.Pot. 2», «+2 Crít.Pot.», «suma +3 a tu Crítico potente». null si no hay.
  function numeroAlLado(el){
    const txt = n => n ? (n.nodeType === 3 ? n.nodeValue : n.textContent) || '' : '';
    const sig = /^\s*[+×x]?\s*(\d+)(?![\d.,]?\d)/.exec(txt(el.nextSibling));
    if(sig) return Number(sig[1]);
    const ant = /\+\s*(\d+)\s*(?:a (?:tu|su|el) |al |de )?$/.exec(txt(el.previousSibling));
    return ant ? Number(ant[1]) : null;
  }
  const esPotente = d => /^crít(?:ico|\.)\s*pot/i.test(String(d && d.titulo || ''));
  let globo = null, actual = null;
  function iniciar(){
    if(globo || typeof document === 'undefined' || !document.body) return;
    const st = document.createElement('style');
    st.id = 'glosario-css';
    st.textContent = CSS + '\n' + CSS_GLOBO;
    document.head.appendChild(st);
    globo = document.createElement('div');
    globo.id = 'glo-pop';
    document.body.appendChild(globo);
    const cual = e => (e.composedPath ? e.composedPath() : [e.target]).find(n => n && n.classList && n.classList.contains('glo'));
    const mostrar = el => {
      // Un término con su propio texto (2026-10-22, el nombre de un ítem del botín: `data-glo-txt`): el globo muestra ese texto tal cual.
      if(el.dataset.gloTxt){
        actual = el;
        const titulo = (el.dataset.gloTit || el.textContent || '').trim();   // (`data-glo-tit`: el «?» de las chances, N41)
        globo.innerHTML = `<b>${esc(titulo)}</b>${esc(el.dataset.gloTxt)}`;
        globo.style.display = 'block';
        const r = el.getBoundingClientRect(), g = globo.getBoundingClientRect();
        let x = Math.min(Math.max(8, r.left), innerWidth - g.width - 8), y = r.bottom + 6;
        if(y + g.height > innerHeight - 8) y = Math.max(8, r.top - g.height - 6);
        globo.style.left = x + 'px'; globo.style.top = y + 'px';
        return;
      }
      let d = def(el.dataset.glo);
      if(!d){ esconder(); return; }
      if(esPotente(d)){ const P = numeroAlLado(el); if(P !== null) d = {titulo: 'Crítico potente', texto: textoPotente(P)}; }
      actual = el;
      globo.innerHTML = htmlGlobo(d, el.textContent);
      globo.style.display = 'block';
      const r = el.getBoundingClientRect(), g = globo.getBoundingClientRect();
      let x = Math.min(Math.max(8, r.left), innerWidth - g.width - 8), y = r.bottom + 6;
      if(y + g.height > innerHeight - 8) y = Math.max(8, r.top - g.height - 6);
      globo.style.left = x + 'px'; globo.style.top = y + 'px';
    };
    const esconder = () => { actual = null; if(globo) globo.style.display = 'none'; };
    // Lo que hay debajo del puntero, entrando en los recuadros aislados (por si el evento llega apuntado al recuadro y no al término).
    const bajo = e => {
      const c = cual(e);
      if(c) return c;
      let el = document.elementFromPoint(e.clientX, e.clientY);
      for(let i = 0; el && el.shadowRoot && i < 4; i++){ const x = el.shadowRoot.elementFromPoint(e.clientX, e.clientY); if(!x || x === el) break; el = x; }
      return el && el.closest ? el.closest('.glo') : null;
    };
    let pendiente = null;
    const revisar = e => {
      pendiente = e;
      requestAnimationFrame(() => { if(!pendiente) return; const ev = pendiente; pendiente = null; const el = bajo(ev); if(el && el !== actual) mostrar(el); else if(!el && actual) esconder(); });
    };
    document.addEventListener('mouseover', revisar, true);
    document.addEventListener('mousemove', revisar, true);
    document.addEventListener('focusin', e => { const el = cual(e); if(el) mostrar(el); }, true);
    document.addEventListener('focusout', () => esconder(), true);
    ['scroll', 'mousedown', 'keydown'].forEach(ev => document.addEventListener(ev, () => esconder(), true));
  }
  if(typeof document !== 'undefined'){
    if(document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
  }
  return {MECANICAS, marcar, def, lista, CSS, iniciar, htmlGlobo, textoPotente, numeroAlLado};
})();
