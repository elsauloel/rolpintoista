/* Catálogo base de HABILIDADES PARA CREEPS (nombres generales, no atados a un creep puntual).
   Se abre desde gm-tools ("+ Habilidad" de un creep → biblioteca de habilidades) y se filtra por
   función (daño, defensa, buff, debuff, curación, control, movilidad, invocación, área), mecánica del juego que usa (sigilo, trampas, terreno y formas, niebla y visión, iniciativa, aura, estados alterados, orientación, percepción, movimiento, botín, jefe), a quién apunta (sí mismo, un enemigo, zona, aliados, terreno), velocidad
   (rápida = cooldown 2 o 3; lenta = cooldown 4 a 6, arranca el combate en cooldown), raza/tipo de criatura,
   rol ideal y si está toda automatizada o queda algo a mano.

   Cada entrada guarda la "receta" ({sp, cd, lenta}); al elegirla se calcula con el NIVEL del creep
   (daño 1d6/2d6/3d6 + nivel, cura y bonos según el nivel) usando armarHab de comun/creeps-base.js,
   así la misma habilidad sirve para un creep de nivel 1 o de nivel 5.
   Regla del proyecto: lo que se puede automatizar va automatizado (costo en No2, cooldown, daño, cura,
   bonos a sí mismo); lo que le pasa a otros queda escrito y se resuelve a mano. Todas son un punto de
   partida: se editan como cualquier habilidad.
   Requiere que comun/creeps-base.js se cargue antes (expone window.CreepsBaseUtil). */
(function(){
  const U = window.CreepsBaseUtil;
  if(!U) return;
  const RZ = {'*': 'cualquiera', b: 'bestia', h: 'humano', d: 'humanoide', p: 'planta', e: 'elemental', m: 'no-muerto', c: 'constructo', a: 'alienígena'};
  const RO = {m: 'melee', t: 'tanque', e: 'asalto', r: 'rango', g: 'mágico', a: 'apoyo', x: 'debuffer'};
  const FN = {D: 'daño', T: 'defensa', B: 'buff', X: 'debuff', C: 'curación', K: 'control', M: 'movilidad', I: 'invocación', A: 'área'};
  const aT = (detalle, dano) => ({detalle, no2: 'ATAQUE', dano});
  const zO = (detalle, no2, dano) => ({detalle, no2, dano});
  const RG = [{nombre: 'Rengo', turnos: 2, detalle: 'Rengo 2 turnos: moverse le cuesta 2 No2 por casillero.'}];   // el Rengo de los golpes a las piernas (2026-10-21)
  const SGF = [{nombre: 'Sangrado', turnos: 3, stacks: 3, detalle: 'Sangrado fuerte: 3 de daño por turno durante 3 turnos (se acumula; con crítico, permanente).'}];   // la versión fuerte
  const AR = n => [{nombre: 'Armadura rota', stacks: n, detalle: n > 1 ? 'Armadura rota doble: 2 acumulaciones.' : 'Armadura rota: 1 acumulación.'}];   // romper armadura (2026-10-21)
  const AR_NOTA = 'Alcanza con que el golpe pegue (también un crítico), aunque la armadura frene todo el daño. A un personaje le cae en una pieza equipada al azar (pierde Defensa y durabilidad hasta repararla); a un creep, −1 Defensa por acumulación.';
  const SG = [{nombre: 'Sangrado', turnos: 2, detalle: 'Sangrado: 2 de daño por turno durante 2 turnos (se acumula; con crítico, permanente).'}];   // el Sangrado de los golpes que sangran (2026-10-21)
  const tA = (detalle, no2) => ({detalle, no2});
  // Un ataque con su arma, con arreglos (`arma`: los de la Ejecución ✨ — dados, pdg, fijo, perfora, critBono…), que va al duelo como un ataque.
  const aA = (detalle, arma, ataqueTxt, spCosto, efectos, extra) => ({detalle, no2: 'ATAQUE', ataqueTxt, auditada: true, ...(spCosto !== undefined ? {spCosto} : {}),
    duelo: {modo: 'arma', objetivo: 'enemigo', x: 'nitros', arma: {pdg: 0, dados: 0, fijo: 0, ...arma}, efectos: efectos || [], ...(extra || {})}});   // `extra`: más datos de la Ejecución (la carrera de la Cornada)
  const bU = (detalle, no2, mods, turnos) => ({detalle, no2, efecto: {mods, turnos}});
  const cU = (detalle, no2, k) => ({detalle, no2, cura: k});
  const dC = (detalle, no2, dano, k) => ({detalle, no2, dano, cura: k});
  // 🔥 Arma elemental (2026-10-21, el Support; 2026-10-31, dueño: «lo vamos a unificar en un skill … que uno puede elegir el elemento y que cada
  // elemento ofrezca sus características», «un dado de 6 de daño, no un dado de 4»): le pone a un aliado (o a sí mismo) el estado del elemento
  // elegido (Arma ígnea, helada… en comun/estados-presets.js), 3 turnos; es su acción de ataque del turno. El elemento se elige al usarla
  // (`variantes`: el mapa, vtt-hexgrid/js/12, y GM Tools, gm-toolset/js/06).
  const ARMAS_ELEM = Combatiente.ARMAS_ELEMENTALES, duAE = Combatiente.armaElementalDuelo;   // la lista vive en comun/combatiente.js (la usa la migración)
  // 🌀 Barrido y Coletazo (2026-10-21, choque pesado): la onda alrededor (el Remolino del Warrior, sin moverse): su PdG una vez contra la Evasión de
  // cada uno, el daño de su arma (dados + Dmg) a quien no le gana; sin dodge roll. Lo de un ataque y 2 SP, o cooldown 3; es su ataque del turno.
  // (Sin `cuentaComoAtaque`: cobrar «lo de un ataque» ya lo cuenta como su ataque del turno; con las dos, contaba dos. Probado en el mapa, 2026-10-21.)
  const oB = (detalle, ataqueTxt, efectos) => ({detalle, no2: 'ATAQUE', spCosto: 2, auditada: true, ataqueTxt,
    duelo: {objetivo: 'onda', radio: 1, tira: 'pdg', contra: ['eva'], dano: true, danoArma: true, tipoDano: 'fisico', ignoraDano: false, giro: true, efectos: efectos || []}});   // giro: devuelve Espinas (dueño, 2026-11-08)
  const slug = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // Estado del juego sobre sí mismo (preset de GM Tools: Sigilo, Invulnerable, Espinas…). turnos 0 = hasta que se lo saquen.
  const eS = (detalle, no2, nombre, polaridad, turnos, extra) => ({detalle, no2, efecto: {mods: (extra && extra.mods) || {}, turnos, nombre, polaridad, hp: (extra && extra.hp) || 0}});
  // Trampa: el daño ({T} en la descripción) escala con el nivel; se coloca con Terreno y Formas → Trampa.
  const tR = (detalle, no2, codigo) => ({detalle, no2, trampa: codigo});
  const tS = (detalle, no2) => ({detalle, no2, colocar: true});   // trampa sin daño (alarma, red, humo…)
  const lista = [];
  // 🧭 El rol en la batalla y el grupo de mecánica de las auditadas (dueño, 2026-10-21: «que el editor te diga qué rol cumple y te muestre los skills
  // agrupados por mecánica»; los grupos son los de docs/diseno-roles-creep.md). Se suman a las etiquetas para filtrar la biblioteca.
  const MECANICA = {
    'Pegar fuerte': ['choque pesado', 'más daño'], 'Puño de roca': ['choque pesado', 'más daño'], 'Cornada': ['choque pesado', 'empujar'],
    'Mordisco feroz': ['choque pesado', 'atrapar'], 'Agarrón': ['choque pesado', 'atrapar'], 'Abrazo aplastante': ['choque pesado', 'atrapar'],
    'Aguante': ['choque pesado', 'guardia'],
    'Tajo veloz': ['choque liviano', 'golpe preciso'], 'Estocada': ['choque liviano', 'golpe preciso'], 'Zarpazo': ['choque liviano', 'golpe preciso'],
    'Golpe que sangra': ['choque liviano', 'sangrado'], 'Zarpazo desgarrador': ['choque liviano', 'sangrado'],
    'Colmillos que perforan': ['choque liviano', 'sangrado'], 'Tajo al tendón': ['choque liviano', 'sangrado'], 'Desgarro': ['choque liviano', 'sangrado'],
    'Corte en la arteria': ['choque liviano', 'sangrado'], 'Paso atrás': ['choque liviano', 'esquivar'], 'Cambiar de lugar': ['choque liviano', 'reposicionar'], 'Zarpa certera': ['choque liviano', 'sangrado'], 'Tajo de carnicero': ['choque liviano', 'sangrado'],
    'Destripar': ['choque liviano', 'sangrado'],
    'Golpe a la rodilla': ['choque liviano', 'trabar'], 'Tarascón al tobillo': ['choque liviano', 'trabar'], 'Tiro a la rodilla': ['rango', 'trabar'], 'Mantener a raya': ['rango', 'mantener a raya'], 'Flecha que atraviesa': ['rango', 'atravesar'], 'Disparo y repliegue': ['rango', 'disparar y replegarse'], 'Nube tóxica': ['debuffer', 'nube tóxica'], 'Potencia': ['support', 'empower'], 'Transfusión sanguínea': ['support', 'debuffer', 'transfusión'], 'Sanguijuela': ['debuffer', 'sanguijuela'], 'Destello revelador': ['support', 'destello revelador'], 'Finta': ['choque liviano', 'finta'], 'Dash': ['choque liviano', 'dash'], 'Aguja siniestra': ['debuffer', 'punto débil'], 'Escalofrío': ['debuffer', 'torpeza'], 'Punzada mental': ['debuffer', 'abrir la mente'], 'Espina tóxica': ['debuffer', 'veneno a distancia'], 'Parpadeo': ['mago', 'parpadeo'], 'Tiro que derriba': ['rango', 'tiro que derriba'], 'Ojo de asesino': ['choque liviano', 'buscar el crítico'], 'Pisotón': ['choque pesado', 'aturdir'], 'Tirar la bronca': ['support', 'provocar para un aliado'], 'Nova arcana': ['mago', 'nova arcana'], 'Ráfaga de viento': ['mago', 'ráfaga de viento'], 'Tiro al arma': ['rango', 'tiro al arma'], 'Tiro certero': ['rango', 'tiro certero'], 'Tormenta arcana': ['mago', 'tormenta arcana'], 'Cascotazo': ['mago', 'proyectil de piedra'], 'Abanico': ['rango', 'abanico'], 'Smite': ['support', 'smite'], 'Prisión de hielo': ['mago', 'prisión de hielo'], 'Degollar': ['choque liviano', 'todo al ataque'], 'Clavar a la pared': ['rango', 'clavar a la pared'], 'Maldición debilitante': ['debuffer', 'debilitar'], 'Maldición tormentosa': ['debuffer', 'atormentar'], 'Robar el aliento': ['debuffer', 'drenar no2'], 'Arrojo': ['support', 'envión'], 'Red tendida': ['rango', 'trampas'], 'Cebo': ['rango', 'cebo'], 'Cepo del cazador': ['rango', 'trampas'], 'Mina del cazador': ['rango', 'trampas'], 'Aguja en el piso': ['choque liviano', 'trampas'], 'Abrojos': ['choque liviano', 'trampas'], 'Cordón oculto': ['choque liviano', 'trampas'], 'Polvo cegador': ['choque liviano', 'trampas'], '¡Al frente!': ['support', 'llevar al lado de un rival'], 'Bomba de humo': ['choque liviano', 'desaparecer en la pelea'], 'Bolsillo ajeno': ['choque liviano', 'robar'], 'Golpe desesperado': ['choque liviano', 'golpe desesperado'], 'Takle': ['choque pesado', 'takle'], 'Furia': ['choque pesado', 'furia'], 'Ráfaga encadenada': ['rango', 'disparos encadenados'], 'Extenuar': ['debuffer', 'extenuar'], 'Cegar': ['debuffer', 'cegar'], 'Hoja envenenada': ['choque liviano', 'veneno'], 'Mordisco infectado': ['choque liviano', 'veneno'], 'Grito espeluznante': ['debuffer', 'grito espeluznante'], 'Polen somnífero': ['debuffer', 'dormir'],
    // ⚔🛡 La tanda del Choque pesado (2026-10-27): 10 warrior · 10 tanque · 10 ambiguas.
    'Golpe brutal': ['choque pesado', 'golpe brutal'], 'Arte de la guerra': ['choque pesado', 'arte de la guerra'], 'Contraataque': ['choque pesado', 'contraataque'],
    'Dos al hilo': ['choque pesado', 'golpe que sigue'], '¡Tu vieeeeja! 😜': ['choque pesado', 'provocar'], 'Piel de hierro': ['choque pesado', 'piel de piedra'],
    'Blindaje': ['choque pesado', 'blindaje'], 'Segundo aliento': ['choque pesado', 'segundo aliento'], 'Escudo humano': ['choque pesado', 'proteger a un aliado'],
    'Interponerse': ['choque pesado', 'interponerse'], 'Golpe de escudo': ['choque pesado', 'derribar'], 'Carga que derriba': ['choque pesado', 'carga que derriba'],
    'Sonic Boom': ['choque pesado', 'sonic boom'], 'Arrastrar': ['choque pesado', 'arrastrar'],
    'Red': ['hunter', 'trabar'], 'Tela de araña': ['hunter', 'trabar'],
    'Doble mordida': ['choque liviano', 'golpe que repite'], 'Hit and run': ['choque liviano', 'golpear y alejarse'], 'Excavar': ['misceláneas', 'bajo tierra'], 'Golpe subterráneo': ['misceláneas', 'bajo tierra'], 'Temblor subterráneo': ['misceláneas', 'bajo tierra', 'control'],   // (dueño, 2026-10-27: «yo lo pondría en habilidades misceláneas»)
    'Salto': ['choque liviano', 'salto'], 'Salto aplastante': ['choque pesado', 'salto'], 'Vigilancia': ['rango', 'vigilancia'], 'Bola de fuego': ['mago', 'daño en área'], 'Confusión': ['debuffer', 'control mental'],
    'Arma elemental': ['support', 'arma elemental'], 'Adrenalina': ['support', 'empujón'], 'Pila pila': ['support', 'empujón'], '¡A la carga!': ['support', 'grito de guerra'], 'Arenga': ['support', 'grito de guerra'], 'Sanar': ['support', 'curar'], 'Oleada sanadora': ['support', 'curar'], 'Bálsamo': ['support', 'curar'], 'Círculo de sanación': ['support', 'curar'], 'Aura sanadora': ['support', 'curar'],
    'Barrido': ['choque pesado', 'barrido'], 'Coletazo': ['choque pesado', 'barrido'], 'Chillido de arpía': ['debuffer', 'miedo'], 'Sacudón de púas': ['rango', 'barrido'],
    'Apuntar a la cabeza': ['rango', 'tiro apuntado'], 'Desarmar': ['choque pesado', 'desarmar'], 'El que avisa no traiciona': ['choque pesado', 'golpe anunciado'], 'Sal en la herida': ['choque liviano', 'abrir la herida'], 'Remate': ['choque pesado', 'remate'], 'Ir por el herido': ['choque pesado', 'remate'], 'Morder la herida': ['choque liviano', 'abrir la herida'], 'Patotear': ['choque liviano', 'manada'], 'Jauría': ['choque liviano', 'manada'], 'Zarpazo erguido': ['choque pesado', 'golpe anunciado'], 'Mal de ojo': ['debuffer', 'maleficio'], 'Disparo señalador': ['rango', 'señalar'], 'Ráfaga de cortes': ['choque liviano', 'ráfaga'], 'Ráfaga de zarpazos': ['choque liviano', 'ráfaga'],
    'Romper armadura': ['choque pesado', 'romper armadura'], 'Arrancar la coraza': ['choque pesado', 'romper armadura'],
    'Golpe demoledor': ['choque pesado', 'romper armadura'], 'Mandíbula trituradora': ['choque pesado', 'romper armadura'], 'Cadena de rayos': ['mago', 'rayo en cadena'], 'Zap': ['mago', 'rayo paralizante'], 'Lluvia de escarcha': ['mago', 'lluvia de escarcha'], 'Andanada arcana': ['mago', 'andanada arcana'], 'Misil arcano': ['mago', 'misil elemental'], 'Lengua de fuego': ['mago', 'misil elemental'], 'Dardo helado': ['mago', 'misil elemental'], 'Centella': ['mago', 'misil elemental'], 'Mancha corrosiva': ['mago', 'misil elemental'], 'Ponzoña': ['mago', 'misil elemental'], 'Misil elemental': ['mago', 'misil elemental'], 'Portal trampa': ['mago', 'portal trampa'], 'Intercambio arcano': ['mago', 'reposicionar'], 'Tótem de silencio': ['debuffer', 'palabra de silencio'], 'Redoble de tambores': ['support', 'redoble de tambores'], 'Frenesí inducido': ['support', 'frenesí inducido'], 'Purificar': ['support', 'limpiar estados'], 'Levitar': ['support', 'levitar'], 'Hálito polar': ['mago', 'cono de frío'], 'Muro de fuego': ['mago', 'muro de fuego'], 'Descarga arcana': ['mago', 'descarga cargada'], 'Maldición de la coraza': ['debuffer', 'bajar la armadura'], 'Maldición de la sequía': ['debuffer', 'cortar la regeneración'], 'Aguja del desamparo': ['debuffer', 'exponer'], 'Disipar': ['debuffer', 'disipar'], 'Anulación': ['debuffer', 'disipar'], 'Señalar la presa': ['support', 'señalar la presa'], 'Lanza arcana': ['mago', 'línea que atraviesa'], 'Corroer': ['debuffer', 'corroer'], 'Escupitajo ácido': ['debuffer', 'corroer'], 'Armas perforantes': ['support', 'armas perforantes'], 'Estandarte de guerra': ['support', 'estandarte'], 'Meteoro': ['mago', 'área anunciada'], 'Llamar al rayo': ['mago', 'área anunciada'], 'Aletazo de vendaval': ['mago', 'ráfaga de viento'], 'Coraza de púas': ['support', 'devolver el daño'], 'Bendecir el arma': ['support', 'bendecir el arma'], 'Ojo certero': ['support', 'ojo certero'], 'Velo espejado': ['support', 'devolver el daño'],
    'Puñalada por la espalda': ['choque liviano', 'por la espalda'], 'Mordida a traición': ['choque liviano', 'por la espalda'], 'Puñalada trapera': ['choque liviano', 'por la espalda'],
  };

  // fn: función (D T B X C K M I A); mec: mecánicas del juego que usa, separadas por coma (sigilo, trampas, terreno…);
  // el objetivo (sí mismo / un enemigo / zona / aliados / terreno) se deduce de la descripción salvo que se pase en mec.
  function H(nombre, fn, razas, roles, cd, spBase, mec){
    const sp = {nombre, ...spBase};
    if(sp.magico === undefined && roles.includes('g')) sp.magico = true;   // rol mágico: pega con PdG.Esp
    const lenta = (cd >= 4 && !sp.disponibleAlInicio) || sp.arrancaEnCooldown === true;   // (2026-10-24, el Meteoro: «cooldown 3, pero que empiece activado, tipo lento»; `disponibleAlInicio`: cooldown 4 pero arranca disponible)
    const frases = sp.detalle.split(/(?<=[.!?])\s+/);
    const aMano = U.hayManual(sp);
    const etiquetas = [...fn].map(c => FN[c]).filter(Boolean), razasTxt = [...razas].map(c => RZ[c]).filter(Boolean), rolesTxt = [...roles].map(c => RO[c]).filter(Boolean);
    const mecTags = mec ? mec.split(',').map(t => t.trim()).filter(Boolean) : [];
    const OBJ = ['a sí mismo', 'un enemigo', 'zona o área', 'aliados', 'terreno'];
    const objTags = mecTags.filter(t => OBJ.includes(t)), mecPuras = mecTags.filter(t => !OBJ.includes(t));
    if(!objTags.length){
      if(sp.efecto && !/aliado|objetivo/i.test(sp.detalle) || sp.cura) objTags.push('a sí mismo');
      if(/aliado/i.test(sp.detalle)) objTags.push('aliados');
      if(sp.dano || /objetivo|enemigo|el que |quien /i.test(sp.detalle)) objTags.push('un enemigo');
      if(fn.includes('A') || /flor de|en flor|cono|línea|adyacentes/i.test(sp.detalle)) objTags.push('zona o área');
      if(!objTags.length) objTags.push('a sí mismo');
    }
    if(sp.efecto && sp.efecto.nombre && !mecPuras.includes('estados alterados')) mecPuras.push('estados alterados');
    if(U.aplicaDe(sp) && !mecPuras.includes('estados alterados')) mecPuras.push('estados alterados');
    if(fn.includes('I')) mecPuras.push('invocación');
    lista.push({
      poolId: 'hab-' + slug(nombre) + '-' + lista.length, nombre,
      etiquetas: [...new Set([...etiquetas, lenta ? 'lenta' : 'rápida', ...razasTxt, ...rolesTxt, ...objTags, ...mecPuras, aMano ? 'con parte a mano' : 'toda automatizada',
        sp.auditada ? 'auditada' : 'sin auditar', ...(MECANICA[nombre] || [])])],   // ✅ la auditoría de 2026-10-20 (docs/auditoria-skills-creep.md): para filtrar
      detalle: sp.detalle.replace(/\{T\}/g, '(daño según el nivel)').replace(/\+\{N\}/g, '+(3 + su nivel)').replace(/\{N\}/g, '(según el nivel)').replace(/ \(3 \+ su nivel\)( y \+1)/, '$1'), datos: {sp, cd, lenta},
    });
  }

  /* ================= DAÑO CUERPO A CUERPO ================= */
  // Auditada (dueño, 2026-10-20): como el Amplificar daño del Warrior con X = 1 — +1 dado del Tipo de su arma, 1 SP (o cooldown 2).
  H('Pegar fuerte', 'D', '*', 'mt', 2, aA('Un golpe cargado con todo el peso: un ataque con su arma con +1 dado del Tipo de su arma al daño. Cuesta lo de un ataque y 1 SP, o cooldown 2.', {dados: 1},
    'va al duelo como un ataque (PdG contra Evasión o Parry, Bloqueo y crítico) con +1 dado del Tipo de su arma', 1));
  // Auditada (dueño, 2026-10-20, «la versión más afilada»): como la Carga del Warrior con X = 2, sin la carrera, más Crítico frecuente +1 (como
  // el Tajear del Asalto) — +2 PdG, +2 al daño y Crítico frecuente +1; 3 SP (o cooldown 3).
  H('Tajo veloz', 'D', '*', 'me', 3, aA('Un corte rápido y certero: un ataque con su arma con +2 a la Probabilidad de Golpe, +2 al daño y Crítico frecuente +1. Cuesta lo de un ataque y 3 SP, o cooldown 3.', {pdg: 2, fijo: 2, critBono: 1},
    'va al duelo como un ataque (PdG contra Evasión o Parry, Bloqueo y crítico) con +2 PdG, +2 al daño y Crítico frecuente +1', 3));
  // Auditada (dueño, 2026-10-21): Perfora 2 y +1 al daño, 2 SP (o cooldown 2) — la que atraviesa armadura.
  H('Estocada', 'D', 'hd', 'me', 2, aA('Una punzada directa al punto débil: un ataque con su arma con Perfora 2 (2 puntos del daño pasan siempre la Defensa) y +1 al daño. Cuesta lo de un ataque y 2 SP, o cooldown 2.', {perfora: 2, fijo: 1},
    'va al duelo como un ataque (PdG contra Evasión o Parry, Bloqueo y crítico) con Perfora 2 y +1 al daño', 2));
  H('Golpe aplastante', 'D', '*', 'mt', 4, zO('Un golpe devastador que casi no se puede esquivar.', 3, 'H'));
  H('Embestida', 'DK', 'b', 'mt', 3, zO('Carga con todo el cuerpo y empuja al objetivo un casillero (a mano).', 3, 'M'));
  // Auditada (dueño, 2026-10-21): salvaje — Crítico potente +2 y +1 al daño, 2 SP (o cooldown 2), como el Lisiar del Asalto sin la Lesión.
  // ✔ Crítico potente revisado (dueño, 2026-11-05: «La revisión de crítico potente en skills. Sugerencias me parecen bien»): Potente +2 → +5.
  H('Zarpazo', 'D', 'b', 'me', 2, aA('Un zarpazo salvaje: un ataque con su arma con Crítico potente +5 (si sale el crítico, multiplica más) y +1 al daño. Cuesta lo de un ataque y 2 SP, o cooldown 2.', {critpotBono: 5, fijo: 1},
    'va al duelo como un ataque (PdG contra Evasión o Parry, Bloqueo y crítico) con Crítico potente +5 y +1 al daño', 2));
  // Auditada (dueño, 2026-10-21): la que no suelta — si pega, el mordido y la bestia quedan trabados; al empezar su turno el mordido tira Fuerza contra
  // la Fuerza de la bestia (gratis) y, si no se suelta, el mordisco le vuelve a hacer daño; la bestia lo suelta al empezar su siguiente turno (js/54).
  H('Mordisco feroz', 'D', 'b', 'me', 3, aA('Una mordida que no suelta: un ataque con su arma con +1 dado del Tipo de su arma; si pega, el objetivo queda Mordido. Cuesta lo de un ataque y 3 SP, o cooldown 3.',
    {dados: 1}, 'va al duelo como un ataque con +1 dado del Tipo de su arma; si pega, deja Mordido (se suelta con Fuerza contra su Fuerza; si no, la bestia le vuelve a tirar el daño en el cuadro del duelo)', 3,
    [{nombre: 'Mordido', soltar: {stat: 'fue', etq: 'Fuerza', difStat: 'fue', no2: 0, alEmpezar: true, danoFalla: 'golpe'}}]));
  H('Mordisco venenoso', 'DX', 'b', 'ex', 3, zO('Muerde y, si golpea, tirá 1d4: con 1 el objetivo queda Envenenado (a mano).', 2, 'L'));
  // Auditada (dueño, 2026-10-21): la que empuja y toma carrera — al lado, +1 PdG, +1 al daño y empuja 1; si se ejecuta de lejos, corre en línea recta
  // hasta quedar al lado (1 No2 por casillero) y suma +1 a todo eso por cada casillero que corrió (vtt-hexgrid/js/55).
  H('Cornada', 'D', 'b', 'mt', 2, aA('Embiste con los cuernos: un ataque con su arma con +1 a la Probabilidad de Golpe y +1 al daño; si pega, lo empuja 1 casilla. Cuesta lo de un ataque y 2 SP, o cooldown 2.',
    {pdg: 1, fijo: 1}, 'va al duelo como un ataque con +1 PdG y +1 al daño (más 1 de cada por casillero de carrera); si pega, lo empuja', 2,
    [{nombre: 'Empujón', empuja: 1, detalle: 'Lo empuja 1 casilla, lejos de la bestia.'}], {embestida: true}));
  // 🦎 Auditada (dueño, 2026-10-21; choque pesado, «barrido»): el Barrido de las bestias, y además empuja 1.
  // 🌀 Coletazo y Barrido, rehechos (dueño, 2026-11-08: «a fines prácticos es como si fueran múltiples ataques continuados uno de otro y van a aplicar las
  // mismas reglas de un ataque… solo que el contexto del ataque, el inicio, es el barrido»): un ataque con su arma contra cada rival que tiene al lado,
  // uno por uno, cada uno con su tirada, su defensa, su crítico y los efectos del arma. Se elige el primero y sigue en el sentido del giro (el de la
  // animación: el de las agujas del reloj). La cascada la arma el mapa (vtt-hexgrid/js/108-barrido.js, `barrido`). Se paga una vez: es su ataque del turno.
  H('Coletazo', 'DA', 'bc', 'mt', 3, aA('Da un giro con la cola y le pega a cada rival que tiene al lado, uno por uno, y al que le pega lo empuja 1 casillero. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'un ataque con su arma contra cada rival al lado, uno por uno (su tirada, su defensa, su crítico y los efectos del arma); al que le pega, lo empuja 1', 2,
    [{nombre: 'Empujón', empuja: 1, detalle: 'Lo empuja 1 casilla, lejos de la bestia.'}], {barrido: true}));
  // 🪶 Chillido de arpía (dueño, 2026-12-15, la Arpía arquera: «un chillido que afecte a los rivales en una flor de distancia 2 alrededor suyo, diámetro 5»;
  // tira la Constitución, porque su Especial es 2): su Constitución contra la Res.Mt de cada rival en la flor; Miedo de ella (el duelo pone `miedoDe`) hasta su próximo turno.
  H('Chillido de arpía', 'XAK', 'b', 'rx', 3, {detalle: 'Chilla en una flor de distancia 2 alrededor suyo (19 casillas): su Constitución contra la Resistencia mental de cada rival adentro; al que pierde lo deja con Miedo de ella hasta que empieza su próximo turno. Sin daño. Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'onda de distancia 2 alrededor; su Constitución contra la Res.Mt de cada rival; Miedo de ella hasta su próximo turno, sin daño',
    reglas: 'Solo a los rivales: a sus aliados no les hace nada.\nCon Miedo, moverse cerca de ella sin alejarse cuesta el doble de No2, y lo que se haga contra ella va con −2 a la Probabilidad de Golpe y −2 al daño.',
    duelo: {objetivo: 'onda', radio: 2, tira: 'con', contra: ['resm'], dano: false, efectos: [{nombre: 'Miedo', turnos: 1}]}});
  // 🦔 Sacudón de púas (dueño, 2026-12-15, el Puercoespín de las rocas: «sacudón de púas»): el Coletazo con las púas; al que le pega, Sangrado 2 turnos.
  H('Sacudón de púas', 'DA', 'b', 'mt', 3, aA('Se sacude y les clava púas a todos los rivales que tiene al lado, uno por uno; al que le pega, Sangrado 2 turnos. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'un ataque con su arma contra cada rival al lado, uno por uno (su tirada, su defensa, su crítico y los efectos del arma); al que le pega, Sangrado 2 turnos', 2, SG, {barrido: true}));
  H('Golpe doble', 'D', '*', 'me', 3, zO('Dos ataques seguidos: se tira el daño dos veces (a mano la segunda).', 3, 'M'));
  // 🗡 Auditada (dueño, 2026-10-23; choque pesado, «remate», escalonado): un ataque con su arma; si el objetivo tiene la mitad de la vida o menos,
  // +2 dados del Tipo de su arma; un cuarto o menos, +3. Lo de un ataque y 2 SP, o cooldown 3. La vida la mira el mapa al elegir el objetivo (js/69).
  // Original: «Un golpe de gracia contra alguien herido: si el objetivo tiene menos de la mitad de HP, +1 dado (a mano).»
  [['Remate', 'hd', 'Un golpe de gracia contra alguien herido'], ['Ir por el herido', 'b', 'Huele la debilidad y va por ella']].forEach(([nombre, razas, como]) =>
    H(nombre, 'D', razas, 'me', 3, aA(`${como}: un ataque con su arma que suma dados del Tipo de su arma según la vida que le queda al objetivo: +1 si tiene más de la mitad, +2 si tiene la mitad o menos, +3 si tiene un cuarto o menos.`,
      {}, 'va al duelo como un ataque: +1 dado (más de la mitad de la vida), +2 (la mitad o menos) o +3 (un cuarto o menos)', 2, [], {remate: true})));   // (+1 con más de la mitad: dueño, 2026-12-15)
  // 🗡 Auditada (dueño, 2026-10-21; choque liviano, «por la espalda»): la versión fuerte de la Puñalada por la espalda.
  H('Puñalada trapera', 'D', 'hd', 'e', 4, aA('Un ataque con su arma desde la espalda del objetivo, con +1 dado de su arma al daño y Crítico frecuente +1; si además viene en sigilo, el doble de dados de su arma, más el dado de la espalda. Cuesta lo de un ataque y 4 SP, o cooldown 4.',
    {}, 'un ataque con su arma; por la espalda +1 dado y Crítico frecuente +1; en sigilo, el doble de dados del arma y el +1 dado', 4, [], {punalada: 'trapera'}));
  // 🩸 Las cuatro variantes del Sangrado (dueño, 2026-10-21: «un golpe simple que solamente añade sangrado; uno que añade perfora y sangrado; uno que
  // añade daño y sangrado; uno que añade crítico frecuente y sangrado»), cada una en versión de humanoide y de bestia («hacé todas»).
  // ☠ Auditadas (dueño, 2026-10-25; choque liviano, «veneno»: la propuesta de Claude con «2 perfora en vez de +1 dado»): un ataque con su arma con
  // Perfora 2; si pega, Veneno 3 stacks (1 de daño por stack al empezar cada turno, y baja uno: 3 + 2 + 1). Humanoide y bestia, como el Sangrado.
  // Costo de Claude: el ataque y 2 SP, o cooldown 3. (El viejo Golpe envenenado, a mano, queda como estaba.)
  const VN = [{nombre: 'Veneno', stacks: 3, detalle: 'Veneno 3: al empezar cada uno de sus turnos, 1 de daño por stack, y baja un stack (3 + 2 + 1).'}];
  H('Hoja envenenada', 'DX', 'hd', 'me', 3, aA('Una hoja untada en veneno: un ataque con su arma con Perfora 2; si pega, deja Veneno 3. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {perfora: 2}, 'va al duelo como un ataque con Perfora 2; si pega, Veneno 3', 2, VN));
  // 🐀 La de las bestias (dueño, 2026-10-25: el Colmillo venenoso y el Mordisco infectado de la Rata eran «muy parecidos para que haya cargadas dos»;
  // y después: «quise decir de los dos el más poderoso, y de nombre Mordisco infectado»): queda la versión fuerte (la que era el Colmillo venenoso: la
  // pareja de la Hoja) con el nombre de la Rata; sale de la lista de «El origen» y en la partida las ratas pasan a tenerla.
  H('Mordisco infectado', 'DX', 'b', 'me', 3, aA('Una mordida con los dientes sucios: un ataque con su arma con Perfora 2; si pega, deja Veneno 3. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {perfora: 2}, 'va al duelo como un ataque con Perfora 2; si pega, Veneno 3', 2, VN));
  // 🩸 La tanda del choque liviano (dueño, 2026-11-07: «me gusta atajo al tendón y me gusta corte en la arteria. Al corte profundo simplemente la
  // quitaría»): el Tajo al tendón reemplaza al Tajo brutal y el Corte en la arteria al Corte certero; el Corte profundo sale del pool (los creeps
  // guardados conservan su copia). Docs: docs/auditoria-skills-creep.md.
  // 🦵 Tajo al tendón: el Sangrado de siempre y «Tendón cortado» (comun/estados-presets.js): mientras sangre, cada casilla que se mueve le saca 1 de
  // vida (daño directo; lo cobra el mapa al moverse, vtt-hexgrid/js/107-liviano.js). Como el Sangrado, solo entra si el golpe hizo daño (`requiereDano`).
  H('Tajo al tendón', 'DX', 'hd', 'me', 3, aA('Un tajo bajo, a la parte de atrás de la pierna: un ataque con su arma; si pega, deja Sangrado y el tendón cortado. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; si pega, Sangrado y Tendón cortado (mientras sangre, 1 de vida por casilla que se mueva)', 2, [...SG, {nombre: 'Tendón cortado', requiereDano: true, detalle: 'Tendón cortado: mientras sangre, cada casilla que se mueva le cuesta 1 de vida (daño directo).'}]));
  // 🩸 Corte en la arteria (`arteria`, vtt-hexgrid/js/107-liviano.js arteriaBonos): contra uno que ya sangra, Crítico frecuente +2 y el Sangrado solo
  // entra con el crítico (y entra permanente: hace permanente el que ya tenía); contra uno que no sangra, el ataque de siempre que deja Sangrado.
  H('Corte en la arteria', 'DX', 'hd', 'me', 3, aA('Un corte que busca la arteria: un ataque con su arma; si pega, deja Sangrado, y contra alguien que ya sangra suma Crítico frecuente +2. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; si ya sangra, Crítico frecuente +2 y con crítico el Sangrado queda permanente; si no, Sangrado al pegar', 2, SG, {arteria: true}));
  // 👣 Paso atrás (dueño, 2026-11-07: «tiene flash, te da más 2 de evasión para tu próxima tirada de evasión, y si esquiva te permite moverte un
  // casillero sin gastar nitros y sin dar ataque de oportunidad»): Flash sobre sí, el estado «Paso atrás» (+2 a la Evasión, `unaEvasion`: lo gasta la
  // próxima tirada de Evasión). Si esa tirada gana, al esquivar aparece el aviso «¿Querés dar un paso?» y la casilla se elige con un clic (vtt-hexgrid/js/107-liviano.js).
  H('Paso atrás', 'TM', '*', 'e', 2, {detalle: '⚡ Flash. Se pone en guardia: +2 a su próxima tirada de Evasión y, si esquiva con ella, puede moverse 1 casilla. Cuesta 2 SP, o cooldown 2.',
    no2: 0, spCosto: 2, flash: true, auditada: true, ataqueTxt: 'Flash: sobre sí, +2 a su próxima Evasión; si esquiva con ella, 1 casilla gratis y sin ataques de oportunidad',
    duelo: {objetivo: 'uno mismo', tira: '', contra: [], efectos: [{nombre: 'Paso atrás'}]}});
  // 🔄 Cambiar de lugar (dueño, 2026-11-07: «cambiar de lugar me parece bárbaro»): un ataque con su arma; si pega, intercambian las casillas, sin
  // ataques de oportunidad para nadie; un Inamovible tira su chance y, si sale, no se mueve nadie (`cambiaLugar`, vtt-hexgrid/js/107-liviano.js).
  H('Cambiar de lugar', 'DM', 'hd', 'e', 3, aA('Gira alrededor del rival en pleno choque: un ataque con su arma; si pega, cambian de lugar. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; si pega, intercambian las casillas (sin ataques de oportunidad; un Inamovible tira su chance)', 2, [], {cambiaLugar: true}));
  // 🩸 La versión fuerte (dueño, 2026-10-21: «una versión fuerte, que salga más cara… con el sangrado como eje identitario, 4 SP»; elegida la B).
  H('Tajo de carnicero', 'DX', 'hd', 'me', 4, aA('Un tajo de carnicero que abre de lado a lado: un ataque con su arma con Perfora 1 y Crítico frecuente +1; si pega, deja un Sangrado fuerte. Cuesta lo de un ataque y 4 SP, o cooldown 4.',
    {perfora: 1, critBono: 1}, 'va al duelo como un ataque con Perfora 1 y Crítico frecuente +1; si pega, Sangrado fuerte (3 por turno, 3 turnos)', 4, SGF));
  // (Golpe de escudo, la vieja a mano: la reemplaza la de la tanda del Choque pesado, 2026-10-27.)
  // 🌀 Auditada (dueño, 2026-10-21; choque pesado, «barrido»): castiga a quien lo rodea. El daño se tira en cada duelo de la cascada (dueño: «así como está»).
  H('Barrido', 'DA', 'hd', 'mt', 3, aA('Gira con su arma y le pega a cada rival que tiene al lado, uno por uno. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'un ataque con su arma contra cada rival al lado, uno por uno (su tirada, su defensa, su crítico y los efectos del arma)', 2, [], {barrido: true}));
  H('Torbellino de acero', 'DA', 'hd', 'm', 5, zO('Gira sobre sí mismo golpeando a todos los adyacentes (a mano).', 4, 'H'));
  // 🦶 Auditada (dueño, 2026-10-26; Choque pesado, «pisotón» y «aturdir», el Shockwave del Tanque, un escalón arriba): FLASH (el botón ✨ del GM; en turno ajeno,
  // el doble). Una onda alrededor: su Fuerza contra cada rival pegado, que elige cómo defenderse: Res.CC (si gana, nada) o Evasión (si gana, el dodge roll:
  // salir de al lado; `dodgeConEva`). Al que no se salva: el daño es la diferencia (físico, directo: «el temblor sacude por dentro, la armadura no lo
  // frena») y Pajaritos 2 turnos. Costo de Claude: 3 SP (el del Shockwave), o cooldown 3.
  H('Pisotón', 'DAK', '*', 'mt', 3, {detalle: '⚡ Flash. Pisa tan fuerte que sacude el suelo: su Fuerza contra cada rival pegado; al que no se salva le hace daño y lo deja en Pajaritos 2 turnos. Cuesta 3 SP, o cooldown 3.',
    no2: 0, spCosto: 3, flash: true, auditada: true, ataqueTxt: 'Flash: onda alrededor; su Fuerza contra la Res.CC o la Evasión de cada rival pegado; la diferencia de daño (directo) y Pajaritos 2 turnos',
    duelo: {objetivo: 'onda', radio: 1, tira: 'fue', contra: ['rescc', 'eva'], dodgeConEva: true, dano: true, danoDiferencia: true, tipoDano: 'fisico', ignoraDano: true, danoDirecto: true,
      efectos: [{nombre: 'Pajaritos', turnos: 2}]}});
  // 💥 Auditada (dueño, 2026-10-26; Choque pesado, el Takle del Tanque para creeps: «el tackle por definición no usa el arma… el desplazamiento sin coste
  // de nitros y un efecto bastante similar. El costo… 2 nitros y 3 SP»): Flash; corre hasta 2 casillas, gratis y sin oportunidad, hasta quedar pegado
  // (js/55, `corre`) y lo embiste: su Constitución +2 contra la Constitución; si gana, pierde 3 No2, lo empuja 2 y se le corta el turno: al final del orden
  // (si ya era el último, pierde el turno: js/04 alFinalDelOrden). 2 No2 y 3 SP (en turno ajeno, el SP al doble), o cooldown 3.
  H('Takle', 'K', '*', 'mt', 3, {detalle: '⚡ Flash. Corre hasta 2 casillas y se le tira encima a un rival: su Constitución +2 contra la del objetivo; si gana, le saca 3 No2, lo empuja 2 casillas y le corta el turno. Cuesta 3 SP, o cooldown 3.',
    no2: 0, spCosto: 3, flash: true, auditada: true, ataqueTxt: 'Flash: corre hasta 2 y embiste — su Con +2 contra la Con; pierde 3 No2, empujado 2 y al final del orden',
    duelo: {objetivo: 'enemigo', alcance: 'fijo', alcanceN: 3, salto: 2, corre: true, tira: 'con', tiraBono: 2, contra: ['con'], dano: false, efectos: [
      {nombre: 'Pierde No2', no2: 3}, {nombre: 'Empujón', empuja: 2, detalle: 'Lo empuja 2 casillas, lejos de quien lo embiste.'},
      {nombre: 'Al final del orden', detalle: 'Se le corta el turno y pasa al final del orden de turnos; si ya era el último, pierde el turno.'}]}});
  /* ================= ⚔🛡 LA TANDA DEL CHOQUE PESADO (dueño, 2026-10-27; docs/diseno-roles-creep.md, «Tanda Choque pesado 10 · 10 · 10») =================
     «Podemos agarrar las habilidades de clase del Warrior y del tanque y ya adaptarlas todas a este grupo… 10 claras de tanque, 10 claras de Warrior y
     10 ambiguas». Cada una un escalón arriba de la de clase. Lo que hace el mapa: vtt-hexgrid/js/78 (Interponerse, Dos al hilo, Arrastrar, el
     derribo de la Carga) y js/55 (la carrera). */
  // ⚔ Golpe brutal (de clase, un escalón arriba; dueño: «+1 frecuente, +2 potente, +3 al daño»): queda en Guardia baja (−2 Evasión) hasta su próximo turno.
  // ✔ Crítico potente revisado (dueño, 2026-11-05: «La revisión de crítico potente en skills. Sugerencias me parecen bien»): Potente +2 → +4.
  H('Golpe brutal', 'D', '*', 'm', 2, {...aA('Se juega todo en un golpe: un ataque con su arma con Crítico frecuente +1, Crítico potente +4 y +3 al daño, y queda en Guardia baja. Cuesta lo de un ataque y 2 SP, o cooldown 2.',
    {critBono: 1, critpotBono: 4, fijo: 3}, 'va al duelo como un ataque con Crítico frecuente +1, Crítico potente +4 y +3 al daño; queda en Guardia baja (−2 Evasión) hasta su próximo turno', 2, []),
    efecto: {nombre: 'Guardia baja', turnos: 1, mods: {eva: -2}, polaridad: 'debuff', detalle: 'Guardia baja: se jugó todo en el golpe — −2 a la Evasión hasta su próximo turno.'}});
  // ⚔ Arte de la guerra (de clase: «+2 fijo a una tirada de PG, Parry, Bloqueo o Daño»; dueño: «está bien el más 3, está bien el flash, pero que no sea
  // después de ver los dados»): el Flash del duelo, que se marca antes de tirar (comun/creep-duelo.js flashOpciones).
  H('Arte de la guerra', 'B', 'hd', 'm', 2, {detalle: '⚡ Flash. Antes de tirar, le suma +3 fijo a una tirada suya del duelo: la Probabilidad de Golpe, el Parry, el Bloqueo o el daño. Cuesta 2 SP, o cooldown 2.',
    no2: 0, spCosto: 2, auditada: true, ataqueTxt: 'Flash en el duelo, antes de tirar: +3 fijo a su PdG, Parry, Bloqueo o daño',
    duelo: {modo: 'flash', flash: {en: ['pdg', 'parry', 'bloqueo', 'dano'], bono: 3}}});
  // ⚔ Contraataque (de clase; dueño: «que no ataque gratis sin nitros, que gaste los nitros de un primer ataque»): al ganar la Evasión o el Parry, el duelo
  // pregunta «¿Contraataca?» (comun/creep-duelo.js); +1 PdG (CreepAcciones.bonoEspecial). Flash: su SP o su cooldown, al doble (es en turno ajeno).
  H('Contraataque', 'D', '*', 'm', 2, {detalle: '⚡ Flash. Si gana la Evasión o el Parry contra un ataque cuerpo a cuerpo, contraataca con +2 a la Probabilidad de Golpe. Paga los No2 de su primer ataque del turno.',
    // 📋 el detalle aparte (dueño, 2026-11-27: «la descripción de la habilidad sea bien sintética y clara… los detalles mecánicos y de reglas y
    // excepciones que estén en un cuadro aparte»).
    reglas: ['Con un arma cuerpo a cuerpo: con un arma de rango o una varita no; si tiene una cuerpo a cuerpo en la otra mano, contraataca con esa.',
      'Tras un Parry ganado, se decide antes del Bloqueo: si contraataca, no se tira el Bloqueo y el golpe queda parado del todo, sin daño; si no, sigue el Bloqueo de siempre.',
      'En turno ajeno cuesta más, como todo Flash: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP.',
      'No cuenta como su ataque del turno.',
      '⚙ Automatizado: el duelo lo pregunta solo («¿Contraataca?»), tras un Parry antes del Bloqueo; contra un ataque a distancia o sin un arma cuerpo a cuerpo, no lo ofrece.'].join('\n'),
    no2: 0, spCosto: 2, auditada: true, contraEsquiva: true, ataqueTxt: 'al ganar la Evasión o el Parry: un contraataque con +2 PdG (lo de un primer ataque)'});
  // ⚔ Dos al hilo ✦ (antes «Golpe que sigue»; nombre nuevo del dueño, 2026-11-10: «le vamos a poner dos al hilo») (A5; dueño: «vamos así»): otro rival pegado (vtt-hexgrid/js/78). Cambio del dueño (2026-10-30): «me hace ruido que tenga que matar
  // para funcionar… si pega, pasa al siguiente. Es un golpe doble. Pero tiene que haber al menos dos adyacentes al atacante». El segundo, el siguiente del
  // círculo (dueño, 2026-11-10: «como si estuviera girando el ataque. No puede ser cualquiera adyacente si hay alguno interpuesto»): js/78, Combatiente.dosAlHiloSiguientes.
  H('Dos al hilo', 'D', '*', 'm', 2, aA('Un golpe doble: un ataque con su arma con +2 al daño y, si pega, ataca enseguida al siguiente rival pegado a él. Cuesta lo de un ataque y 2 SP, o cooldown 2.',
    {fijo: 2}, 'va al duelo como un ataque con +2 al daño; si pega, el cuadro se repliega y se elige en el mapa al siguiente rival del círculo, para un lado o el otro (brillan; quien esté en el medio, un Sólido o una pared tapan ese lado; a mano, cualquiera pegado), sin No2 de más (toda la habilidad cuesta lo de un solo ataque); necesita dos rivales pegados', 2, [], {sigue: true}));
  // 🐛 Doble mordida ✦ (2026-12-11, inventada para el Ciempiés gigante; dueño: «me gusta inventar la habilidad. Dale para adelante»): como el Dos al hilo,
  // pero si pega vuelve a morder al MISMO rival (vtt-hexgrid/js/78 dobleMordidaResuelto), con los efectos del arma otra vez; lo de un solo ataque.
  H('Doble mordida', 'D', 'b', 'me', 2, aA('Dos mordidas seguidas: un ataque con su arma y, si pega, muerde enseguida otra vez al mismo rival (otro duelo, con los efectos de su arma de nuevo), sin No2 de más. Cuesta lo de un ataque y 2 SP, o cooldown 2.',
    {}, 'va al duelo como un ataque; si pega, el cuadro se repliega y se arma enseguida la segunda mordida contra el mismo rival (si sigue pegado y en pie), sin No2 de más; la segunda no repite', 2, [], {repite: true}));
  // 🛡 Provocar (2026-11-03, dueño: «para que pegue, lo que tiene que tirar es efecto especial más 2 como parte de la habilidad»: Ef.Esp + 2, ya no PdG.Esp + nivel;
  // los guardados se ponen al día con Combatiente.migrarLuzSanadora). (El Taunt, un escalón arriba; dueño: «PdG especial más nivel contra resistencia mental… el de creep además suma 2 de defensa y 2 de defensa
  // especial»): el Provocado de Tirar la bronca (con quién provoca, vtt-hexgrid/js/13) y Desafiante para él (js/13: el efecto va a quien provoca).
  // 😜 Desde el 2026-11-14 se llama «¡Tu vieeeeja! 😜» (dueño: el nombre de la versión para creeps; funciona igual que el Provocar de siempre, y los creeps
  // ya guardados con «Provocar» se renombran solos: Combatiente.migrarLuzSanadora).
  H('¡Tu vieeeeja! 😜', 'K', '*', 't', 2, {detalle: 'Provoca a un rival dentro de su Rango: su PdG especial + su nivel contra la Resistencia mental; si gana, el rival queda Provocado 2 turnos y él, Desafiante. Cuesta 1 No2 y 2 SP, o cooldown 2.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'PdG.Esp + su nivel contra la Res.Mt; Provocado 2 turnos, y él Desafiante (+2 Defensa y +2 Def. especial)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', tiraBonoNivel: true, contra: ['resm'], alcance: 'rango', dano: false, efectos: [{nombre: 'Provocado', turnos: 2},   // PdG.Esp + nivel, como el Taunt de clase (dueño, 2026-11-03: «al revés»)
      {nombre: 'Desafiante', turnos: 2, polaridad: 'buff', detalle: 'Para quien provoca: +2 a la Defensa y +2 a la Defensa especial, 2 turnos.'}]}}, 'estados alterados');
  // 🛡 Piel de hierro (Piel resistente + Temple, un escalón arriba; dueño: «va así»).
  // (2026-11-02, dueño: «+6 puede ser mucho… quizás un +4» → «+(3 + nivel)»: nivel 1, +4; nivel 3, +6 como antes; nivel 5, +8. `masNivel`: CreepsBaseUtil.)
  H('Piel de hierro', 'T', '*', 't', 3, {detalle: 'Endurece el cuerpo como el hierro: +{N} a la Defensa, +{N} a la Defensa especial y +1 a la Resistencia a crítico, 2 turnos. Cuesta 1 No2 y 4 SP, o cooldown 3.',
    no2: 1, spCosto: 4, auditada: true, ataqueTxt: 'sobre sí: +(3 + su nivel) a la Defensa y a la Def. especial y +1 a la Resistencia a crítico de todo Tipo, 2 turnos',
    efecto: {nombre: 'Piel de hierro', turnos: 2, mods: {def: 3, armadmg: 3, tipo1: 1, tipo2: 1, tipo3: 1, tipo4: 1, tipo5: 1}, masNivel: ['def', 'armadmg'], detalle: 'Piel de hierro: +{N} a la Defensa, +{N} a la Defensa especial y +1 a la Resistencia a crítico de todo Tipo, 2 turnos.'}});
  // 🛡 Blindaje (de clase, un escalón arriba; dueño: «está bien que sea más poderosa, pero solamente contra sí mismo»): Flash, absorbe 12.
  H('Blindaje', 'T', '*', 't', 2, {detalle: '⚡ Flash. Un blindaje sobre sí que absorbe 12 de daño de la próxima fuente de daño. Cuesta 1 SP, o cooldown 2.',
    no2: 0, spCosto: 1, flash: true, auditada: true, ataqueTxt: 'Flash: sobre sí, absorbe 12 de la próxima fuente de daño',
    duelo: {objetivo: 'uno mismo', tira: '', contra: [], efectos: [{nombre: 'Barrera', turnos: 2, escudo: 12, polaridad: 'buff', detalle: 'Blindaje: absorbe 12 de daño de la próxima fuente de daño, como una barra de HP secundaria (🛡). Si la fuente hace más, el resto entra normal.'}]}});
  // 🛡 Segundo aliento (la Recuperación, un escalón arriba; dueño: «que cueste 3 SP y que quite cualquier debuff»): una vez por combate.
  H('Segundo aliento', 'C', '*', 't', 3, {detalle: 'Respira hondo y se recompone: se cura 6 + su Constitución y se saca el debuff que elija. Una vez por combate. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, curaMasCon: 6, quitaDebuff: true, unaVez: true, ataqueTxt: 'se cura 6 + su Constitución y se saca un debuff a elección; una vez por combate'});
  // 🛡 Escudo humano (el Miti-Miti, un escalón arriba; dueño: «va así. Igual puede combinar con un escudo de vida extra… de 5 HP»): el reparto, js/10.
  H('Escudo humano', 'T', 'hdc', 't', 3, {detalle: 'Protege a un aliado a 3 casillas o menos, 2 turnos: de cada golpe o área que lo daña, el creep se lleva la mitad. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'un aliado a 3 o menos, protegido 2 turnos: él se lleva la mitad de su daño; y un escudo de 5',
    efecto: {nombre: 'Escudo especial', escudo: 5, detalle: 'Escudo humano: un escudo de 5, lo primero que se gasta de lo que le llega.'},
    duelo: {objetivo: 'aliado', tira: '', contra: [], alcance: 'fijo', alcanceN: 3, efectos: [{nombre: 'Escudo humano', turnos: 2, polaridad: 'buff', detalle: 'Protegido por el Escudo humano: la mitad de su daño se la lleva el creep, 2 turnos.'}]}});
  // 🛡 Interponerse ✦ (F31; dueño: «está bien, hagámoslo así»): el botón ✨ del GM cuando atacan a un aliado (vtt-hexgrid/js/78).
  H('Interponerse', 'TM', 'hdc', 't', 3, {detalle: '⚡ Flash. Cuando atacan a un aliado a 2 casillas o menos, salta a su lado y el golpe va contra él, con +2 a la Defensa contra ese golpe. Cuesta 2 SP, o cooldown 3.',
    no2: 0, spCosto: 2, flash: true, auditada: true, interponerse: {distancia: 2}, ataqueTxt: 'Flash: salta al lado de un aliado atacado (a 2 o menos) y se come el golpe, con +2 a la Defensa'});
  // ⚖ Golpe de escudo (D22 Derribar; dueño: «como si el escudo fuera un arma contundente… y si pasa, hace el efecto»): pega con el escudo (comun/creep-acciones.js
  // ataqueDeHab, comun/creep-duelo.js formulaDano); Sentado y Demora 1 si el golpe hizo daño.
  // Costo (dueño, 2026-10-27, después de probar 4 No2 y 3 SP: «me arrepentí… en SP calculalo vos, y en nitros ponele lo que un ataque de tipo 10, 5 nitros»)
  // → 5 No2 fijos (lo de un primer ataque de Tipo 10, como pega el escudo) y 2 SP (lo de antes); sigue contando como su ataque del turno.
  // Costo (dueño, 2026-11-10, con el daño nuevo: «le subiría el costo… a 3 SP y 3 de cooldown»): cooldown 3 y 3 SP (los 5 No2 siguen).
  // Daño (dueño, 2026-11-10, opción 2 de la auditoría): 1d10 + peso del escudo + Dmg (antes, tantos d10 como el peso), y «no puede ser golpe crítico».
  H('Golpe de escudo', 'DK', 'hdc', 'mt', 3, {...aA('Pega con el escudo como si fuera un arma contundente: su PdG contra la Evasión; si el golpe pasa algo de daño, el rival queda Sentado y con Demora 1. Cuesta 5 No2 y 3 SP, o cooldown 3.',
    {}, 'pega con el escudo: PdG contra la Evasión; 1d10 + el peso del escudo + su Dmg, sin crítico; si hace daño, Sentado y Demora 1 (5 No2 y 3 SP)', 3,
    [{nombre: 'Sentado', requiereDano: true, detalle: 'Si el golpe hizo daño: queda Sentado.'}, {nombre: 'Demora', stacks: 1, requiereDano: true, detalle: 'Si el golpe hizo daño: baja 1 lugar en el orden de turnos.'}], {escudoGolpe: true}), no2: 5, cuentaComoAtaque: true});
  // ⚖ Carga que derriba (la Carga, un escalón arriba; dueño: «va así»): la carrera de hasta 4 (vtt-hexgrid/js/55) y el derribo desde 3 (js/78).
  H('Carga que derriba', 'DKM', 'hd', 'mt', 2, aA('Corre hasta 4 casillas en línea recta y ataca con su arma con +1 a la Probabilidad de Golpe y +1 al daño por casilla; con 3 o más, puede dejarlo Sentado. Cuesta lo de un ataque y 2 SP, o cooldown 2.',
    {}, 'corre hasta 4 en línea recta (sus No2) y ataca con +X PdG y +X al daño (X = casillas); desde 3, si pega, se abre en el cuadro del duelo de siempre Fuerza + X contra la Res.CC (cada uno tira con su botón): Sentado', 2, [], {embestida: true, cargaDerriba: 4}));
  // ⚖ Sonic Boom (de clase, un escalón arriba; dueño: «ok»): el cono de la clase con Fuerza +2 y la diferencia de daño (directo).
  H('Sonic Boom', 'DAK', '*', 'mt', 3, {detalle: '⚡ Flash. Golpea el piso y una onda de choque sale en cono al frente: su Fuerza + 2 contra la Constitución de cada rival del cono, que pierde No2 y vida. Cuesta 3 SP, o cooldown 3.',
    no2: 0, spCosto: 3, flash: true, auditada: true, ataqueTxt: 'Flash: cono al frente; Fuerza +2 contra la Constitución; pierde 1 + la diferencia en No2, la diferencia de daño directo y, en 0 No2, Sentado',
    duelo: {objetivo: 'cono', tira: 'fue', tiraBono: 2, contra: ['con'], dano: true, danoDiferencia: true, tipoDano: 'fisico', ignoraDano: true, danoDirecto: true, efectos: [{no2: 1, no2Dif: true, no2Sentado: true}]}});
  // ⚖ Arrastrar (C16; dueño: «va así»). El flujo (dueño, 2026-11-04; reemplaza a los dos tiempos con Con + Fuerza de P224): sale el gancho, un duelo a la
  // vista (su PdG contra la Evasión del rival; empate: no engancha) y, si engancha, lo arrastra hasta dejarlo pegado. «El arrastre es una acción en sí
  // misma»: no hay golpe. Al llegar, el arrastrado queda Desequilibrado: −2 a la Evasión hasta el final del turno de quien lo arrastró (dueño, 2026-11-05:
  // «le da −2 a la Evasión a la persona arrastrada… hasta el final del turno de la persona que ejecutó arrastrar»; antes, +2 PdG a su siguiente ataque). El texto, general y abierto
  // a cómo lo narre cada creep (dueño, 2026-10-29). El gancho va como un proyectil (dueño, 2026-10-30): con algo en el medio no se tira; si roza, la mesa.
  // Costo (dueño, 2026-11-04: «sí» a pasarla a 2 No2 fijos, como la del Tanque de clase): 2 No2 fijos, no lo de un ataque.
  H('Arrastrar', 'DK', 'hdc', 'mt', 2, {...aA('Arroja una soga a un rival a 3 casillas o menos: su Probabilidad de Golpe contra la Evasión; si lo engancha, lo trae hasta dejarlo pegado y queda Desequilibrado. Cuesta 2 No2 y 2 SP, o cooldown 2.',
    {}, 'Con la línea libre (como un proyectil), PdG contra Evasión para engancharlo a 3 casillas o menos: lo arrastra hasta quedar pegado (las trampas y zonas del camino lo tocan); queda Desequilibrado (−2 Evasión) hasta el final de su turno · 2 No2 fijos', 2, [], {alcance: 'fijo', alcanceN: 3, arrastra: 3}), no2: 2});
  // (Golpe de pomo: quitado de la biblioteca en la auditoría, dueño 2026-10-21.)
  H('Ataque de furia', 'D', '*', 'm', 5, zO('Ataca sin pensar en la defensa: daño enorme.', 4, 'H'));
  // (Tackle, el viejo a mano: lo reemplaza el Takle, 2026-10-26.)
  // 🩸 Las cuatro variantes del Sangrado (dueño, 2026-10-21: «un golpe simple que solamente añade sangrado; uno que añade perfora y sangrado; uno que
  // añade daño y sangrado; uno que añade crítico frecuente y sangrado»), cada una en versión de humanoide y de bestia («hacé todas»).
  H('Zarpazo desgarrador', 'DX', 'b', 'me', 2, aA('Garras que abren la carne: un ataque con su arma; si pega, deja Sangrado (2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente). Cuesta lo de un ataque y 1 SP, o cooldown 2.',
    {}, 'va al duelo como un ataque; si pega, Sangrado', 1, SG));
  H('Colmillos que perforan', 'DX', 'b', 'me', 3, aA('Colmillos que se hunden hondo: un ataque con su arma con Perfora 1; si pega, deja Sangrado. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {perfora: 1}, 'va al duelo como un ataque con Perfora 1 (1 punto del daño pasa siempre la Defensa); si pega, Sangrado', 2, SG));
  // 🩸 Auditada (dueño, 2026-10-21; choque liviano, «abrir la herida»: «si no está sangrando, provoca sangrado; y si está sangrando, hace más daño y
  // amplifica el sangrado»): si ya sangra, +2 dados; si pega, Sangrado (si ya sangraba, +1 al daño por turno). Lo de un ataque y 2 SP, o cooldown 3.
  // El bono lo mira el mapa al elegir el objetivo (js/64).
  [['Sal en la herida', 'hd', 'Va directo a donde duele'], ['Morder la herida', 'b', 'Huele la sangre y muerde ahí']].forEach(([nombre, razas, como]) =>
    H(nombre, 'DX', razas, 'me', 3, aA(`${como}: un ataque con su arma. Si el objetivo no sangra, si pega lo hace sangrar (Sangrado: 2 de daño por turno durante 2 turnos; con un golpe crítico, queda permanente). Si ya sangra, suma +2 dados del Tipo de su arma y, si pega, el sangrado sube (+1 al daño por turno).`,
      {}, 'va al duelo como un ataque (+2 dados si el objetivo ya sangra); si pega, Sangrado (o le sube el que tenía)', 2, SG, {abrirHerida: true})));
  // 👊 Auditada (dueño, 2026-10-21; choque liviano, «manada»): +1 dado del Tipo de su arma por cada aliado suyo pegado al objetivo. Lo de un
  // ataque y 2 SP, o cooldown 3. Los aliados los cuenta el mapa al elegir el objetivo (js/65).
  // ✔ Auditada de nuevo (dueño, 2026-11-05: «+1 a la probabilidad de golpe fijo si hay al menos un aliado pegado, y +1 al daño, pero sin tope»):
  // +1 PdG con al menos un aliado pegado y +1 dado por aliado, sin el tope de +3.
  [['Patotear', 'hd', 'Todos contra uno'], ['Jauría', 'b', 'Cazan en jauría']].forEach(([nombre, razas, como]) =>
    H(nombre, 'D', razas, 'me', 3, aA(`${como}: un ataque con su arma que, si al menos un aliado suyo también está pegado al objetivo, suma +1 a la Probabilidad de Golpe y +1 dado del Tipo de su arma por cada aliado pegado (sin tope). Él no se cuenta; tampoco un aliado caído o bajo tierra. Sin aliados al lado, va como un ataque común. ⚙ Automatizado: el mapa cuenta los aliados al elegir el objetivo.`,
      {}, 'va al duelo como un ataque: +1 PdG si hay al menos un aliado pegado al objetivo y +1 dado por cada uno (sin tope)', 2, [], {manada: 3})));
  H('Desgarro', 'DX', 'b', 'me', 3, aA('Arranca un pedazo de carne: un ataque con su arma con +2 al daño; si pega, deja Sangrado. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {fijo: 2}, 'va al duelo como un ataque con +2 al daño; si pega, Sangrado', 2, SG));
  H('Zarpa certera', 'DX', 'b', 'me', 3, aA('Un zarpazo directo a la yugular: un ataque con su arma con Crítico frecuente +1; si pega, deja Sangrado. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {critBono: 1}, 'va al duelo como un ataque con Crítico frecuente +1; si pega, Sangrado', 2, SG));
  // 🩸 La versión fuerte (dueño, 2026-10-21: «una versión fuerte, que salga más cara… con el sangrado como eje identitario, 4 SP»; elegida la B).
  H('Destripar', 'DX', 'b', 'me', 4, aA('Garras y dientes que destripan: un ataque con su arma con Perfora 1 y Crítico frecuente +1; si pega, deja un Sangrado fuerte. Cuesta lo de un ataque y 4 SP, o cooldown 4.',
    {perfora: 1, critBono: 1}, 'va al duelo como un ataque con Perfora 1 y Crítico frecuente +1; si pega, Sangrado fuerte (3 por turno, 3 turnos)', 4, SGF));
  H('Golpe de gracia', 'D', '*', 'm', 6, zO('El golpe más fuerte que sabe dar; nadie sigue igual después.', 4, 'H'));
  // 🗡 Auditadas (dueño, 2026-10-21; choque liviano, «ráfaga de cortes», la opción del golpe que vale por tres): +2 dados, los efectos del arma ×3 y la Perfora en cada corte.
  H('Ráfaga de cortes', 'D', 'hd', 'me', 3, aA('Tres cortes seguidos en un solo ataque con su arma: si pega, suma +2 dados de su arma. Cuesta lo de un ataque y 3 SP, o cooldown 3.',
    {dados: 2}, 'un ataque con su arma con +2 dados; los efectos del arma ×3 y la Perfora en cada corte', 3, [], {rafaga: 3}));
  H('Ráfaga de zarpazos', 'D', 'b', 'me', 3, aA('Tres zarpazos seguidos en un solo ataque con su arma: si pega, suma +2 dados de su arma. Cuesta lo de un ataque y 3 SP, o cooldown 3.',
    {dados: 2}, 'un ataque con su arma con +2 dados; los efectos del arma ×3 y la Perfora en cada corte', 3, [], {rafaga: 3}));
  H('Ráfaga de golpes', 'D', 'hd', 'me', 3, zO('Una lluvia de golpes rápidos (tirá el daño dos veces, a mano la segunda).', 3, 'L'));
  // 🪓 Auditada (dueño, 2026-10-21; choque pesado, «golpe que se anuncia»; antes «Golpe cargado»: «Junta fuerzas todo un turno y descarga un golpe
  // brutal»): un turno lo carga a la vista de todos (a quién apunta), al siguiente lo descarga; si el objetivo pegado se aleja, sale de oportunidad.
  [['El que avisa no traiciona', 'hd', 'Levanta el arma bien alto mirando a un rival', 'levanta el arma'], ['Zarpazo erguido', 'b', 'Se para en dos patas mirando a un rival, con la garra en alto', 'se para en dos patas']].forEach(([nombre, razas, como, verbo]) =>
    H(nombre, 'DK', razas, 'mt', 3, {detalle: `${como}: este turno no ataca (es su ataque del turno) y queda Golpe anunciado; la Mesa y la Crónica dicen a quién apunta. En su próximo turno (puede caminar antes) descarga un ataque con su arma con +3 dados del Tipo de su arma, que no se puede parrear (solo esquivar) y, si pega, lo empuja 2 casillas; cuesta los No2 de un ataque y 3 SP más (en modo cooldown, +3 turnos de cooldown). Si su objetivo está pegado y se aleja, se lo come de oportunidad: los No2 de una oportunidad y los 3 SP. Si mientras lo carga le entran 10 de daño o más (sumando los golpes), se le cae; si no ataca en su turno, se pierde.`,
      no2: 1, spCosto: 1, auditada: true, cuentaComoAtaque: true, efecto: {nombre: 'Golpe anunciado'},
      golpeAnunciado: {verbo, spGolpe: 3, detalleGolpe: 'El golpe anunciado: +3 dados del Tipo de su arma, no se puede parrear y, si pega, empuja 2 casillas.',
        duelo: {modo: 'arma', objetivo: 'enemigo', x: 'nitros', arma: {pdg: 0, dados: 3, fijo: 0, sinParry: true}, efectos: [{nombre: 'Empujón', empuja: 2, detalle: 'Lo empuja 2 casillas, lejos de quien pega.'}]}}}));
  H('Aplastar', 'D', 'c', 'mt', 3, zO('Aplasta con un brazo de piedra o metal.', 3, 'M'));
  // Auditada (dueño, 2026-10-21: «que sume daño y demora», «+2 al daño»): +2 al daño y, si pega, Demora (baja 1 lugar en el orden de turnos).
  H('Puño de roca', 'D', 'ce', 'mt', 2, aA('Un puñetazo que rompe huesos: un ataque con su arma con +2 al daño; si pega, lo atonta y queda con Demora. Cuesta lo de un ataque y 2 SP, o cooldown 2.',
    {fijo: 2}, 'va al duelo como un ataque con +2 al daño; si pega, Demora (baja 1 lugar en el orden de turnos)', 2,
    [{nombre: 'Demora', detalle: 'Baja 1 lugar en el orden de turnos.'}]));

  /* ================= DAÑO A DISTANCIA / MÁGICO ================= */
  H('Disparo certero', 'D', 'hd', 'r', 2, aT('Un tiro apuntado con calma.', 'M'));
  H('Tiro rápido', 'D', 'hd', 'r', 2, aT('Dispara sin apuntar demasiado.', 'L'));
  H('Lluvia de flechas', 'DA', 'hd', 'r', 4, zO('Dispara al cielo y las flechas caen en flor de diámetro 3 (7 casillas) (a mano).', 3, 'M'));
  // 🎯 Auditada (dueño, 2026-10-21; rango, «tiro apuntado»): un turno apunta (es su ataque del turno) y el próximo disparo va mejor; si le hacen daño, lo pierde.
  // 🎯 Auditada (dueño, 2026-10-21; rango, «señalar para todos»): un disparo que, si pega, deja al objetivo Presa (Evasión −1 y +2 al daño de todos sus
  // rivales; dueño: «menos uno la evasión en vez de más uno la probabilidad de golpe») y Marcado, 2 turnos.
  H('Disparo señalador', 'DX', 'hd', 'r', 3, aA('Un disparo con su arma que señala a la presa: si pega, además del daño, el objetivo queda Presa 2 turnos y Marcado. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'un ataque con su arma; si pega, Presa (Evasión −1, +2 al daño de todos) y Marcado 2 turnos', 2,
    [{nombre: 'Presa', turnos: 2}, {nombre: 'Marcado', turnos: 2}]));
  // ✔ Crítico potente revisado (dueño, 2026-11-05: «La revisión de crítico potente en skills. Sugerencias me parecen bien»): Potente +1 → +3.
  // (Hasta el 2026-12-22, «Tiro a la cabeza»; las guardadas se renombran en Combatiente.migrarLuzSanadora.)
  H('Apuntar a la cabeza', 'B', 'hd', 'r', 3, {detalle: 'Apunta con calma y termina su turno: su próximo disparo con un arma a distancia suma +2 a la Probabilidad de Golpe, Crítico frecuente +1 y Crítico potente +3. Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, cuentaComoAtaque: true, efecto: {nombre: 'Apuntando a la cabeza'}, anuncio: '{nombre} apunta con calma…'});
  // (El Escupitajo ácido pasó a ser la versión bestia de Corroer, 2026-10-25: más abajo, junto a ella.)
  H('Proyectil', 'D', '*', 'r', 2, aT('Lanza lo que tenga a mano.', 'L'));
  H('Lanzar piedra', 'D', 'bcd', 'r', 2, aT('Arroja una roca enorme.', 'M'));
  H('Chispa', 'D', 'eag', 'rg', 2, aT('Una chispa de energía pura.', 'L'));
  // 🔥 Auditada (dueño, 2026-10-21; el Mago): 2d6 + ¼ de su Efecto especial de fuego en flor de diámetro 3, Quemadura; cuesta tanto SP como su Especial
  // (uno sí, uno no: P216) o cooldown 2, y 4 No2. Simulada: con ¼ del Ef.Esp, ~8 por objetivo contra equipo común (½ era demasiado).
  // ⏱ Cooldown 3 en la receta, 4 en el juego con el +1 (dueño, 2026-12-16: «pensando en la bola de fuego… tendría que tener cooldown 4»).
  H('Bola de fuego', 'DA', 'ega', 'g', 3, {detalle: 'Una explosión de fuego en flor de diámetro 3, con el centro dentro de su Rango: su PdG especial contra la Evasión de cada uno; al que no se salva, 2d6 más un cuarto de su Efecto especial de fuego y Quemadura. Cuesta 4 No2 y tanto SP como su Especial, o cooldown 3.',
    no2: 4, spCosto: 'esp', auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión de cada uno en el área; 2d6 + ¼ de su Ef.Esp de fuego y Quemadura',
    duelo: {objetivo: 'area', tira: 'pdgmg', contra: ['eva'], radio: 1, centroAlcance: 'rango', dano: true, danoFormula: '2d6', danoSumaEsp: 0.25, tipoDano: 'fuego',
      efectos: [{nombre: 'Quemadura'}]}});
  H('Rayo', 'D', 'ega', 'g', 3, zO('Un rayo que atraviesa la armadura.', 3, 'M'));
  // ⚡ Auditada (dueño, 2026-10-21; el Mago): un rayo dirigido que salta (la regla general del rayo: la mitad de lo que entró, sin repetir, hasta llegar a 1)
  // y 20 % de Parálisis al primero; 2d4 sin el Efecto especial (P216 en pausa). 3 No2 y 3 SP, o cooldown 3.
  H('Cadena de rayos', 'D', 'ega', 'g', 3, {detalle: 'Lanza un rayo a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d4 de daño eléctrico y 20 % de Parálisis 1 turno, y lo que entró salta al rival más cercano. Cuesta 3 No2 y 3 SP, o cooldown 3.',
    no2: 3, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión; 2d4 eléctrico que salta (la mitad cada vez) y 20 % de Parálisis (si salta a alguien parado en el agua, su chance va en el cuadro del duelo, con su botón)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '2d4', tipoDano: 'eléctrico', cadena: {saltos: 99, rango: 4},
      efectos: [{nombre: 'Parálisis', turnos: 1, caras: 10, exitos: 2}]}});
  // ⚡ Auditada (dueño, 2026-10-25; el Mago, «rayo paralizante»: «uno que se llame Zap. Un dado de 4 de daño directo eléctrico con salto. El primero
  // parálisis seguro. Si hay un segundo salto, 50 % de parálisis. Si hay un tercer salto, 25 %»): el salto de siempre (la mitad de lo que entró: 4 → 2 → 1),
  // `cadena.paralisis` = el % de cada salto (js/13 dueloCadena). No se esquiva (dueño, el mismo día): el daño entra
  // siempre y su PdG.Esp contra la Res.Esp decide solo la Parálisis (`danoSiempre`, comun/duelo.js). El costo lo propuso Claude.
  H('Zap', 'DK', 'ega', 'g', 3, {detalle: 'Un chispazo a un rival dentro de su Rango que no se esquiva: 1d4 de daño eléctrico directo y Parálisis 1 turno, y lo que entró salta al rival más cercano. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'no se esquiva: 1d4 eléctrico directo; Parálisis si gana su PdG.Esp contra la Res.CC; salta (la mitad) con 50 % y 25 % de Parálisis (la chance de cada salto, con su botón en el cuadro del duelo)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['rescc'], danoSiempre: true, alcance: 'rango', dano: true, danoFormula: '1d4', danoDirecto: true, tipoDano: 'eléctrico', cadena: {saltos: 99, rango: 4, paralisis: [50, 25]},   // la Parálisis, con Res.CC (dueño, 2026-11-03)
      efectos: [{nombre: 'Parálisis', turnos: 1}]}});
  // ❄ Auditada (dueño, 2026-10-23; el Mago, «un cono de frío… hálito polar»): reemplaza al viejo Aliento gélido (a mano). El cono de 16 casillas de
  // siempre (el de Sonic Boom). Con dodge roll (dueño, 2026-10-24: «tirar solo Evasión no tiene sentido; sí o sí con dodge roll: cómo se esquiva un aliento,
  // hay que salir de la superficie»): quien gana la Evasión gana el derecho a salir del cono moviéndose; si sigue adentro, le pega. Pega menos que la Bola de fuego: 2d4 de hielo + ¼ de su Efecto especial
  // (dueño, 2026-10-24: «con Ef») y Escarcha (−1 a los No2 máximos, 2 turnos). Suma el Ef.Esp → cuesta su Especial en SP (P216), o cooldown 3; 3 No2.
  H('Hálito polar', 'DA', 'ega', 'g', 3, {detalle: 'Exhala un aliento helado en cono al frente: su PdG especial contra la Evasión de cada rival del cono; al que no se salva, 2d4 más un cuarto de su Efecto especial de hielo y Escarcha. Cuesta 3 No2 y tanto SP como su Especial, o cooldown 3.',
    no2: 3, spCosto: 'esp', auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión de cada rival del cono; 2d4 + ¼ de su Ef.Esp de hielo y Escarcha',
    duelo: {objetivo: 'cono', ondaDodge: true, tira: 'pdgmg', contra: ['eva'], dano: true, danoFormula: '2d4', danoSumaEsp: 0.25, tipoDano: 'hielo', efectos: [{nombre: 'Escarcha'}]}});
  // ✨ Auditada (dueño, 2026-10-25; el Mago, «daño concentrado», Andanada arcana: «sale» a la propuesta de Claude): los misiles de la Varita de misiles
  // (`reparte`: de a uno, cada uno con su duelo; el próximo, a quien elija), 3 de 1d6 arcano + ¼ de su Ef.Esp cada uno. Suma el Ef.Esp → su Especial
  // en SP (P216), 3 No2, o cooldown 3. ⚖ Recosteada (dueño, 2026-11-18: «si el daño es fijo, el sp debería ser fijo… los skills de clase como referencia»):
  // daño fijo, 1d6 + 4 cada misil, y 9 SP fijos (3 Chispazos = 3 SP; los +4 × 3 = 12 de daño, a 2 por SP como el Rayo mágico = 6 SP).
  H('Andanada arcana', 'D', 'ega', 'g', 3, {detalle: 'Tres misiles arcanos, de a uno, a rivales dentro de su Rango: cada uno es su PdG especial contra la Evasión y, si pega, 1d6 + 4 de daño arcano. Cuesta 3 No2 y 9 SP, o cooldown 3.',
    no2: 3, spCosto: 9, auditada: true, ataqueTxt: '3 misiles, de a uno: su PdG.Esp contra la Evasión de cada objetivo; 1d6 + 4 arcano cada uno',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '3d6+12', tipoDano: 'arcano', reparte: {cada: '1d6+4', total: 3}, efectos: []}});
  // 🌨 Auditada (dueño, 2026-10-25; el Mago, «una lluvia de escarcha que haga daño de hielo y que deje el piso congelado durante 2 turnos y después deje el
  // charco por tiempo indeterminado»; comparada con la Varita de la ventisca, que el mismo día pasó a 2d4): el área de la Bola de fuego, de diámetro 5
  // (radio 2), con el suelo congelado de la varita (`zonaQueda` con `superficie: 'hielo'`, vtt-hexgrid/js/50: al irse queda el charco, que no vence).
  // Suma el Ef.Esp → su Especial en SP (P216), 4 No2 como la Bola de fuego, o cooldown 3 (dueño: «sí» a la propuesta completa de Claude).
  H('Lluvia de escarcha', 'DA', 'ega', 'g', 3, {detalle: 'Una lluvia de escarcha en un área de diámetro 5, con el centro dentro de su Rango: su PdG especial contra la Evasión de cada uno; al que no se salva, 2d4 más un cuarto de su Efecto especial de hielo, y el suelo queda congelado 2 turnos. Cuesta 4 No2 y tanto SP como su Especial, o cooldown 3.',
    no2: 4, spCosto: 'esp', auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión de cada uno en un área de diámetro 5; 2d4 + ¼ de su Ef.Esp de hielo; suelo congelado 2 turnos y después charco',
    // (2026-11-10, probado en el mapa: el daño solo les llegaba a los rivales; el texto y el diseño dicen «también a sus aliados»)
    duelo: {objetivo: 'area', tira: 'pdgmg', contra: ['eva'], radio: 2, centroAlcance: 'rango', fuegoAmigo: true, dano: true, danoFormula: '2d4', danoSumaEsp: 0.25, tipoDano: 'hielo',
      zonaQueda: {turnos: 2, nombre: 'suelo congelado', estado: {nombre: 'Sentado', tiraPaso: true, superficie: 'hielo'}, contra: 'agl', tira: 'dmgesp', color: '#9FD3E8', altura: 'piso', enMantenimiento: false, inmediata: true},
      efectos: []}});
  // 🌩 Auditada (dueño, 2026-10-26; Mago, la Tormenta arcana de clase para creeps, el 19 del rol: «el costo en SP y No2 que sea igual que el original, el
  // efecto mejorado está bien»): un área de diámetro 5 con el centro en su Rango; 1d20 proyectiles de 1d4+1 (la de clase, 1d4) al azar entre todos los de
  // adentro, aliados incluidos; solo el dodge roll (js/44). 5 No2 y 15 SP, como el original; cooldown 4 (de Claude).
  H('Tormenta arcana', 'DA', 'ega', 'g', 4, {detalle: 'Sobre un área de diámetro 5 dentro de su Rango caen 1d20 proyectiles arcanos al azar sobre los que están adentro; cada uno recibe Nd4+1, directo a la vida. Cuesta 5 No2 y 15 SP, o cooldown 4.',
    no2: 5, spCosto: 15, auditada: true, ataqueTxt: '1d20 proyectiles al azar entre los que se quedan en un área de diámetro 5 (aliados incluidos): Nd4+1 arcano directo; solo el dodge roll',
    duelo: {objetivo: 'area', radio: 2, alcance: 'rango', fuegoAmigo: true, tormenta: {proyectiles: '1d20', cada: '1d4+1'}, tira: '', contra: [], dano: true, danoFormula: '1d4+1', tipoDano: 'arcano', ignoraDano: true, danoDirecto: true, efectos: []}});
  // 🪨 Auditada (dueño, 2026-10-26; Mago, «proyectil de piedra», el 20 del rol: «el siguiente cascotazo. 2d6 + ef esp, como daño físico. Tira PdG vs Eva.
  // Demora 2»): un cascote a un rival en su Rango; su PdG contra la Evasión; 2d6 + su Ef.Esp físico (lo frena la Defensa), critica como un arma de Tipo 10
  // (de la propuesta), y Demora 2 (baja 2 lugares en el orden de turnos: js/13 dueloDemora). Costo de Claude: 2 No2 y 3 SP, o cooldown 3.
  H('Cascotazo', 'DK', 'ega', 'g', 3, {detalle: 'Le tira un cascote a un rival dentro de su Rango: su PdG contra la Evasión; si pega, 2d6 más su Efecto especial de daño físico y Demora 2. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG contra la Evasión; 2d6 + su Ef.Esp físico (critica como Tipo 10) y Demora 2',
    duelo: {objetivo: 'enemigo', alcance: 'rango', tira: 'pdg', contra: ['eva'], dano: true, danoFormula: '2d6', danoSumaEsp: true, tipoDano: 'fisico', ignoraDano: false, critTipo: 10,
      efectos: [{nombre: 'Demora', stacks: 2, detalle: 'Baja 2 lugares en el orden de turnos.'}]}});
  // ☄ Auditada (dueño, 2026-10-24; el Mago, «área anunciada»: «se esquiva con dodge roll; se anuncia como una sombra, viene del cielo»; ajuste del mismo día:
  // «cooldown 3, pero que empiece activado el cooldown, tipo lento; 4d6 físicos, 2d6 de fuego directo; de nombre, Meteoro»): marca un área (diámetro 5)
  // dentro de su Rango —una sombra que todos ven— y al empezar su próximo turno cae: a todos los que sigan adentro (aliados incluidos, menos él), un dodge
  // roll sin tirada previa (como la Tormenta arcana); quien no sale recibe 4d6 físicos (los frena la Defensa) y 2d6 de fuego (directo, menos la resistencia
  // al fuego). Si el mago cae antes, la sombra se disipa. Lo hace el mapa (vtt-hexgrid/js/74). Es su ataque del turno. 2 No2 y 5 SP (propuesta de Claude).
  H('Meteoro', 'DA', 'ega', 'g', 3, {detalle: 'Señala un punto dentro de su Rango: una sombra cubre el suelo y, al empezar su próximo turno, cae el meteoro: 4d6 de daño físico y 2d6 de fuego a quien siga adentro. Cuesta 2 No2 y 5 SP, o cooldown 3.',
    no2: 2, spCosto: 5, arrancaEnCooldown: true, auditada: true, cuentaComoAtaque: true, ataqueTxt: 'una sombra en su Rango; en su próximo turno cae: dodge roll, 4d6 físico + 2d6 de fuego directo',
    meteoro: {radio: 2, fisico: '4d6', fuego: '2d6'}});
  // ⚡ Auditada (dueño, 2026-12-15, la Arpía de tormenta: «Llamar al rayo… la definamos y la cargamos al pool»; «no tiene friendly fire»; «sí, va así»):
  // el Meteoro, pero un rayo (vtt-hexgrid/js/74): marca una casilla dentro de su Rango y queda un nubarrón (la casilla y las 6 de alrededor); al empezar su
  // próximo turno cae el rayo: a sus RIVALES que sigan adentro, el «¿Esquiva?» (dodge roll); quien no sale, 2d6 eléctrico (lo frenan la Defensa especial y
  // la resistencia eléctrica) y 20 % de Parálisis 1 turno. Si el creep cae antes, el nubarrón se disipa. Es su ataque del turno. 2 No2 y 4 SP, o cooldown 4.
  H('Llamar al rayo', 'DAK', 'bega', 'g', 4, {detalle: 'Señala una casilla dentro de su Rango: un nubarrón se arremolina sobre ella y las 6 de alrededor y, al empezar su próximo turno, cae el rayo: a sus rivales que sigan adentro, 2d6 de daño eléctrico y 20 % de Parálisis 1 turno (se esquiva con dodge roll). Cuesta 2 No2 y 4 SP, o cooldown 4.',
    no2: 2, spCosto: 4, arrancaEnCooldown: true, auditada: true, cuentaComoAtaque: true, ataqueTxt: 'un nubarrón en su Rango; en su próximo turno cae el rayo: dodge roll, 2d6 eléctrico y 20 % de Parálisis, solo a sus rivales',
    meteoro: {radio: 1, rayo: {dano: '2d6', paralisis: 20}}});
  // 🪶 Auditada (dueño, 2026-12-15, la Arpía de tormenta: «aletazo de vendaval»; «sí, va así»): la Varita del vendaval hecha aletazo: el cono al frente
  // (16 casillas), su PdG.Esp contra la Res.Esp de cada rival; al que no lo resiste lo empuja 2 casillas. Sin daño. Apaga el fuego y despeja la niebla, las
  // nubes y los gases que toca. Solo a sus rivales (la varita, a todos). 2 No2 y 3 SP, o cooldown 3.
  H('Aletazo de vendaval', 'KA', 'b', 'g', 3, {detalle: 'Bate las alas y levanta un vendaval en cono al frente: su PdG especial contra la Resistencia especial de cada rival del cono; al que no lo resiste, lo empuja 2 casillas. Además apaga el fuego y despeja la niebla, las nubes y los gases que toca. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'cono al frente: su PdG.Esp contra la Res.Esp de cada rival; al que no resiste, lo empuja 2',
    duelo: {objetivo: 'cono', tira: 'pdgmg', contra: ['resmg'], dano: false, despeja: true,
      efectos: [{nombre: 'Empujón', empuja: 2, detalle: 'Lo empuja 2 casillas, lejos de quien bate las alas.'}]}});
  // ✨ Auditada (dueño, 2026-10-25; el Mago, «Lanza de luz», desde el 2026-10-31 «Lanza arcana»: una línea que atraviesa a todos, «y que además deje un estado de −2 a la resistencia especial»,
  // 2 turnos; «el largo tiene que ser todo el largo del rango»): una línea recta tan larga como su Rango, desde él hacia donde apunte (la de la Varita láser: le pega a todos los de la línea, también a sus aliados);
  // tira su PdG.Esp una sola vez y cada uno se defiende con su Evasión; al que no esquiva, 3d6 arcano (lo frena la Defensa especial) y Deslumbrado 2 turnos
  // (Res.Esp −2). 2 No2 y 4 SP, o cooldown 3 (costo y daño propuestos por Claude).
  H('Lanza arcana', 'DA', '*', 'g', 3, {detalle: 'Dispara una lanza arcana en línea recta, tan larga como su Rango, que atraviesa a todos: al que no la esquiva, 3d6 de daño arcano y Deslumbrado 2 turnos. Cuesta 2 No2 y 4 SP, o cooldown 3.',
    no2: 2, spCosto: 4, auditada: true, ataqueTxt: 'una línea tan larga como su Rango: su PdG.Esp contra la Evasión de cada uno; 3d6 arcano y Deslumbrado (Res.Esp −2) 2 turnos',
    duelo: {objetivo: 'linea', largo: 'rango', tira: 'pdgmg', contra: ['eva'], dano: true, danoFormula: '3d6', tipoDano: 'arcano', efectos: [{nombre: 'Deslumbrado'}]}});   // (2026-10-31, dueño: «le cambiaría el nombre a Lanza arcana, no es una lanza de luz»: sin Luz sanadora)
  // 🎆 Auditadas (dueño, 2026-10-25; el Mago, «un misil elemental, uno por cada uno de los tipos de daño, que sea un ataque mágico súper claro, que esté
  // atado a la identidad de cada uno de los elementos y que se sienta»; «un skill por cada elemento y un skill que sea misil elemental que te deje elegir
  // pero que cueste un nitro más y 2 SP más»; los nombres distintos, «el eléctrico, Centella»; y después: Lengua de fuego, Dardo helado y Mancha corrosiva). La base, de Claude: un misil a un
  // rival en su Rango, su PdG.Esp contra la Evasión, 2d6 + ¼ de su Ef.Esp del elemento; 2 No2 y su Especial en SP (P216), o cooldown 2.
  // El Misil arcano reemplaza al viejo (a mano).
  // 🌀 Auditada (dueño, 2026-10-25; el Mago, control, de las varitas: «vamos con el portal, pero sin daño; que al llegar queden con algún estado»;
  // «Expuesto está bien»): la trampa de la Varita de la trampa portal (oculta, 1 casilla; el GM marca la que lo dispara y adónde lleva, a 4 o menos:
  // vtt-hexgrid/js/13 trampaDeHabilidad), Res.Esp contra su Ef.Esp para aferrarse; si no, viaja y llega Expuesto (hasta su próximo turno). Se detecta con
  // Percepción contra su Ef.Esp. Costo propuesto por Claude: 2 No2 y 3 SP, o cooldown 3.
  // 🐛 Auditada (dueño, 2026-10-26; el Mago, de las varitas: «la sanguijuela funciona así»; corregido el mismo día: «la probabilidad de golpe especial
  // contra la evasión»): tira su Probabilidad de Golpe especial contra la Evasión para
  // lanzarle una sanguijuela al cuerpo; si pega, 2d6 de daño siniestro (la identidad: Herida sombría) y se cura la mitad de lo que entró (`drena`, como la
  // Varita chupasangre (ex Varita sanguijuela)); queda la Sanguijuela pegada 4 turnos (no se cura mientras esté) y se la arranca al empezar su turno con Fuerza contra el Ef.Esp
  // del mago (el `soltar` de la Red). Costo de Claude: 2 No2 y 3 SP, o cooldown 3.
  // (Pasó del Mago al Debuffer el mismo día, dueño: «movemos la sanguijuela al debuffer».)
  // 🪱 (2026-11-03, dueño: «no es que no se puede curar. Toda curación a alguien con una sanguijuela le va al debuffer. Y si tiene full vida, le va como
  // vida extra»): la Sanguijuela ya no corta la cura; se la lleva quien la lanzó (Combatiente.curaRobada; el estado lleva `chupaDe`, lo pone el mapa).
  H('Sanguijuela', 'DX', 'hdega', 'x', 3, {detalle: 'Le lanza una sanguijuela a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 de daño siniestro, se cura la mitad de lo que entró y la sanguijuela queda pegada 4 turnos. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión; 2d6 siniestro (sin Herida sombría), se cura la mitad y queda la Sanguijuela pegada (su cura se la lleva quien la lanzó; al empezar cada turno del objetivo muerde 1d6 directo y se cura la mitad; Fuerza para arrancarla)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '2d6', tipoDano: 'siniestro', sinIdentidad: true, drena: true, drenaPct: 50,   // 🪱 sin Herida sombría (dueño, 2026-11-03)
      efectos: [{nombre: 'Sanguijuela', turnos: 4, soltar: {stat: 'fue', etq: 'Fuerza', difStat: 'dmgesp', alEmpezar: true}}]}});
  // 🌬 Auditada (dueño, 2026-10-26; el Mago, «control elemental», Ráfaga de viento: «la siguiente va a ser la ráfaga de viento, pero que empuje por lo menos
  // tres»): el cono al frente (el del Hálito polar), su PdG.Esp contra la Evasión de cada rival; al que no esquiva, 1d6 arcano (poco: es control), lo empuja
  // 3 (el Empujón, con su choque) y queda Sentado. Costo de Claude: 2 No2 y 3 SP, o cooldown 3.
  H('Ráfaga de viento', 'DK', 'ega', 'g', 3, {detalle: 'Una ráfaga de viento en cono al frente: su PdG especial contra la Evasión de cada rival del cono; al que no la esquiva, 1d6 de daño arcano, lo empuja 3 casillas y queda Sentado. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'cono al frente: su PdG.Esp contra la Evasión de cada rival; 1d6 arcano, lo empuja 3 y queda Sentado',
    duelo: {objetivo: 'cono', tira: 'pdgmg', contra: ['eva'], dano: true, danoFormula: '1d6', tipoDano: 'arcano', despeja: true,   // 💨 despeja nubes y gases (2026-11-01)
      efectos: [{nombre: 'Empujón', empuja: 3, detalle: 'Lo empuja 3 casillas, lejos del mago.'}, {nombre: 'Sentado'}]}});
  // 💥 Auditada (dueño, 2026-10-26; el Mago, «áreas y terreno», Nova arcana: «vamos con la nova, como ya decimos»): la onda alrededor (la del Barrido) con
  // su PdG.Esp contra la Evasión de cada rival pegado; al que no esquiva, 2d6 arcano y lo empuja 2 (el Empujón, con su choque). Costo de Claude: 2 No2 y
  // 3 SP, o cooldown 3.
  H('Nova arcana', 'DK', 'ega', 'g', 3, {detalle: 'Estalla en energía arcana alrededor suyo: su PdG especial contra la Evasión de cada rival pegado; al que no lo esquiva, 2d6 de daño arcano y lo empuja 2 casillas. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'onda alrededor: su PdG.Esp contra la Evasión de cada rival pegado; 2d6 arcano y lo empuja 2',
    duelo: {objetivo: 'onda', radio: 1, tira: 'pdgmg', contra: ['eva'], dano: true, danoFormula: '2d6', tipoDano: 'arcano',
      efectos: [{nombre: 'Empujón', empuja: 2, detalle: 'Lo empuja 2 casillas, lejos del mago.'}]}});
  // ✨ Auditada (dueño, 2026-10-26; el Mago, «el cuerpo del mago», Parpadeo: «vamos con el parpadeo»): Flash (el botón ✨ del GM; en turno ajeno, el doble):
  // se teletransporta hasta 3 casillas, a una libre, sin ataques de oportunidad (blinkDeHabilidad, vtt-hexgrid/js/13). Costo: 4 SP (dueño, 2026-11-03; era 2, de Claude) —8 en turno ajeno—, o cooldown 2.
  H('Parpadeo', 'B', 'hdega', 'g', 2, {detalle: '⚡ Flash. Se teletransporta hasta 3 casillas, a una casilla libre, sin dar ataques de oportunidad: el mago que se zafa cuando lo acorralan. Cuesta 4 SP, o cooldown 2.',
    no2: 0, spCosto: 4, flash: true, auditada: true, ataqueTxt: 'Flash: se teletransporta hasta 3 casillas, sin ataques de oportunidad', blink: {distancia: 3, soloYo: true}});
  // 🧊 Auditada (dueño, 2026-10-26; el Mago, «control elemental»: «la próxima ronda hacemos la prisión de hielo»): su PdG.Esp contra la Evasión de un rival
  // en su Rango; si pega, 2d4 de hielo e Inmovilizado (encerrado en hielo) hasta 2 turnos, que se suelta al empezar su turno con Fuerza contra el Ef.Esp
  // del mago (el `soltar` de la Red, con la ayuda de un aliado pegado). Costo de Claude: 2 No2 y 3 SP, o cooldown 3.
  H('Prisión de hielo', 'DK', 'ega', 'g', 3, {detalle: 'Encierra a un rival en hielo, dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d4 de daño de hielo y queda Inmovilizado hasta 2 turnos. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión; 2d4 de hielo e Inmovilizado hasta 2 turnos (Fuerza contra su Ef.Esp para romperlo)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '2d4', tipoDano: 'hielo',
      efectos: [{nombre: 'Inmovilizado', turnos: 2, soltar: {stat: 'fue', etq: 'Fuerza', difStat: 'dmgesp', alEmpezar: true, ayuda: true}}]}});
  H('Portal trampa', 'K', 'hdega', 'g', 3, {detalle: 'Deja un portal oculto en una casilla dentro de su Rango que lleva a quien lo pisa a otra casilla a 4 o menos, y llega Expuesto. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'un portal oculto que lleva a quien lo pisa a 4 casillas o menos; llega Expuesto',
    trampaColocar: {nombre: 'Portal', tipo: 'flor', tamano: 0, color: '#5B4BC4', alfa: 45, efecto: {area: 'pisador'}, detectarStat: 'dmgesp', portal: {rango: 4, fijo: true},
      salvacion: {stat: 'resmg', etq: 'Res.Esp', dif: 7, que: 'efecto', logra: 'se aferra al suelo y el portal no lo lleva', difStat: 'dmgesp'}, estado: {nombre: 'Expuesto'}}});
  // 🔀 Auditada (dueño, 2026-11-18, el M4 Arcano nivel 5: «me gusta esta. habría que programarla»): elige un token en su Rango y cambian de lugar; a un
  // aliado sin tirada (`aliadoDirecto`, como la Mala sombra), a un rival su PdG.Esp contra la Res.Esp (si gana el rival, no pasa nada); sin ataques de
  // oportunidad para nadie. 5 SP fijos (sin daño → costo fijo) y 2 No2, o cooldown 3 como las otras del Mago. El cambio lo hace el mapa del GM con el
  // mismo mecanismo de Cambiar de lugar (`intercambia` → `cfgEscuchar.intercambioListo`, comun/duelo.js → vtt-hexgrid/js/107-liviano.js).
  H('Intercambio arcano', 'MK', 'hdega', 'g', 3, {detalle: 'Elige a alguien dentro de su Rango y cambian de lugar. A un aliado le entra directo; a un rival, su PdG especial contra su Resistencia especial. Cuesta 2 No2 y 5 SP, o cooldown 3.',
    no2: 2, spCosto: 5, auditada: true, ataqueTxt: 'a alguien en su Rango: un aliado, directo; un rival, su PdG.Esp contra la Res.Esp; si entra, cambian de lugar (sin ataques de oportunidad)',
    duelo: {objetivo: 'cualquiera', aliadoDirecto: true, tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', intercambia: true, efectos: []}});
  /* 🪤 La tanda de trampas (dueño, 2026-10-27, docs/diseno-roles-creep.md «Tanda de trampas»: «me di cuenta que no hay trampas»): 4 para Rango y Hunter
     y 4 para Choque liviano, sobre las trampas del catálogo y un escalón arriba. Todas: se colocan con un clic dentro de su Rango, en una casilla que vea y
     fuera del cono de los rivales (vtt-hexgrid/js/79); son mecánicas (se detectan con Percepción contra su Destreza y las dispara cualquiera que las
     pise); la dificultad para resistirlas o soltarse es su Destreza, el número (`difStat`); hasta nivel + 1 de cada una a la vez. */
  // 🏹 Red tendida: «una vez que cae, pueden tirar fuerza contra la destreza… que la dificultad sea el [stat] fijo… cae sobre las siete casillas… un nitro
  // por intento»; «2 nitros y 3 SP, y que la red dure… hasta el final de la ronda de la persona que triggerea. Y una ronda completa más».
  H('Red tendida', 'K', 'hd', 'r', 3, {detalle: 'Tiende una red oculta en una flor de 7 casillas dentro de su Rango: al pisar cualquiera de las 7, la red cae sobre todas y el que no se escurre queda Inmovilizado. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'una red oculta en 7 casillas: al pisar cualquiera cae sobre todas, Inmovilizado (Fuerza contra su Destreza para escurrirse o soltarse)',
    trampaColocar: {nombre: 'Red tendida', tipo: 'flor', tamano: 1, color: '#8A8A8A', alfa: 45, efecto: {area: 'trampa'}, estado: 'Inmovilizado', estadoTurnos: 1, amiga: true, altura: 'piso',
      detectarStat: 'des', salvacion: {stat: 'fue', etq: 'Fuerza', dif: 7, que: 'efecto', difStat: 'des'}, soltar: {stat: 'fue', etq: 'Fuerza', dif: 7, no2: 1, visual: 'red', difStat: 'des'}}});
  // 🏹 Cebo: algo semienterrado que brilla; flor de diámetro 9, 3 turnos, Res.Mt contra su Destreza (al ponerlo y al empezar el turno de cada rival que lo
  // ve); el que pierde queda tentado y en su turno camina hasta 3 casillas hacia él; pegado, lo da vuelta con 🪨 (2026-12-18, como un Provocar): una roca pintada (vtt-hexgrid/js/80). No es una trampa.
  H('Cebo', 'K', 'hd', 'r', 3, {detalle: 'Semientierra algo que brilla y parece de mucho valor en una casilla de su Rango que vea: durante 3 turnos, los rivales que lo ven y no resisten quedan tentados: en su turno caminan hacia el brillo y, pegados, pueden levantarlo. Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'un brillo que atrae: Res.Mt contra su Destreza o queda tentado: en su turno camina hasta 3 casillas hacia él (hacia sus trampas)',
    cebo: {radio: 4, turnos: 3, mueve: 3, difStat: 'des'}});
  // 🏹 Cepo del cazador: «a esta le vamos a sumar que cualquier tirada fallida para zafarse le hace un dado de 6 de daño directo».
  H('Cepo del cazador', 'DK', 'hd', 'r', 3, {detalle: 'Esconde un cepo en una casilla de su Rango: quien lo pisa recibe 3d6 de daño (menos su Defensa) y queda Inmovilizado. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'un cepo oculto: 3d6 (menos su Defensa) e Inmovilizado; soltarse, Fuerza contra su Destreza, y si falla, 1d6 directo',
    trampaColocar: {nombre: 'Cepo del cazador', tipo: 'flor', tamano: 0, color: '#6B5B4B', alfa: 45, efecto: {area: 'pisador'}, dano: '3d6', estado: 'Inmovilizado', estadoTurnos: 1, amiga: true, altura: 'piso',
      detectarStat: 'des', soltar: {stat: 'fue', etq: 'Fuerza', dif: 7, no2: 1, difStat: 'des', hiere: '1d6'}}});
  // 🏹 Mina del cazador: «2 de 6 más 2, directo a la vida, y que sí lo resiste la resistencia al fuego… El resto está bien».
  H('Mina del cazador', 'DKA', 'hd', 'r', 3, {detalle: 'Entierra una mina en una flor de 7 casillas de su Rango: al pisar el centro explota en las 7, con 2d6+2 de fuego directo y Pajaritos 2 turnos. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'una mina oculta en 7 casillas: 🎯 al pisar el centro explota en todas, 2d6+2 de fuego directo y Pajaritos (Res.CC contra su Destreza)',
    trampaColocar: {nombre: 'Mina del cazador', tipo: 'flor', tamano: 1, color: '#C2552B', alfa: 45, efecto: {area: 'trampa'}, dano: '2d6+2', ignoraDef: true, elemento: 'fuego', estado: 'Pajaritos', estadoTurnos: 2, amiga: true, explota: true, disparo: 'centro',
      detectarStat: 'des', salvacion: {stat: 'rescc', etq: 'Res.CC', dif: 7, que: 'efecto', difStat: 'des'}}});
  // 🗡 Aguja en el piso: 1d8+2 con Perfora 2; «si la aguja lastima, el veneno entra siempre» (sin tirada); lo que se come un escudo no lastima (P227).
  H('Aguja en el piso', 'DX', 'hd', 'e', 3, {detalle: 'Clava una aguja envenenada en una casilla dentro de su Rango: al pisarla, 1d8+2 de daño con Perfora 2 y, si lo lastima, Veneno 5. Cuesta 2 No2 y 2 SP, o cooldown 3.',
    no2: 2, spCosto: 2, auditada: true, ataqueTxt: 'una aguja oculta: 1d8+2 con Perfora 2 y, si lastima, Veneno 5',
    trampaColocar: {nombre: 'Aguja en el piso', tipo: 'flor', tamano: 0, color: '#4E8F3A', alfa: 45, efecto: {area: 'pisador'}, dano: '1d8+2', perfora: 2, requiereDano: true, estado: 'Veneno', estadoTurnos: 0, estadoStacks: 5, amiga: true, altura: 'piso',
      detectarStat: 'des'}});
  // 🗡 Abrojos: «el rengo se aplica independientemente de si el daño lo para o no la armadura. Porque se le pegan abrojos a los pies».
  H('Abrojos', 'DK', 'hd', 'e', 3, {detalle: 'Desparrama abrojos en una flor de 7 casillas dentro de su Rango: quien los pisa recibe 2d6+2 de daño y queda Rengo 2 turnos. Quedan 3 turnos en el piso. Cuesta 2 No2 y 2 SP, o cooldown 3.',
    no2: 2, spCosto: 2, auditada: true, ataqueTxt: 'abrojos en 7 casillas: 2d6+2 y Rengo (Res.CC contra su Destreza); quedan 3 turnos',
    trampaColocar: {nombre: 'Abrojos', tipo: 'flor', tamano: 1, color: '#8B7D5A', alfa: 45, efecto: {area: 'trampa'}, dano: '2d6+2', estado: 'Rengo', estadoTurnos: 2, amiga: true, altura: 'piso',
      renuevaPaso: true, dejaZona: true, zonaTurnos: 3, zonaEnMantenimiento: true, zonaCadaPaso: false, zonaResistStat: 'rescc', zonaResistValor: 7, zonaResistDifStat: 'des',
      detectarStat: 'des', salvacion: {stat: 'rescc', etq: 'Res.CC', dif: 7, que: 'efecto', difStat: 'des'}}});
  // 🗡 Cordón oculto: «al pisarlo se mueve uno para adelante y cae sentado. No se hace daño. Y tiene que tirar agilidad»; «3 SP y el largo… de 4»; y cómo se
  // ve: el cordón entre dos estacas, tenso (vtt-hexgrid/js/79).
  // 🪢 (dueño, 2026-11-03: «si cae en la trampa, se tropieza, avanza un casillero y tira Agilidad… si gana, cae parado y no pasa nada; si pierde,
  // queda Sentado y no se puede mover más… se puede parar, pero tiene que usar el resto de los nitros en ese lugar»): avanza siempre (antes de la
  // tirada, js/19) y, si pierde, además de Sentado queda Tropezado (Inmovilizado hasta terminar su turno; solo si lo pisó en su propio turno).
  H('Cordón oculto', 'K', 'hd', 'e', 2, {detalle: 'Tiende un cordón a ras del piso, una línea de 4 casillas dentro de su Rango: el rival que lo pisa tropieza y, si pierde, queda Sentado y Tropezado. No hace daño. Cuesta 1 No2 y 3 SP, o cooldown 2.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'un cordón de 4 casillas: el que lo pisa avanza una casilla y tira Agilidad contra su Destreza; si pierde, Sentado y sin moverse el resto del turno',
    trampaColocar: {nombre: 'Cordón oculto', tipo: 'linea', tamano: 4, color: '#E8DDC2', alfa: 40, efecto: {area: 'pisador'}, estado: 'Sentado', amiga: true, altura: 'piso', adelante: true, visual: 'cordon',
      detectarStat: 'des', salvacion: {stat: 'agl', etq: 'Agilidad', dif: 7, que: 'efecto', difStat: 'des', logra: 'cae parado'}}});
  // 🗡 Polvo cegador: «va bien».
  H('Polvo cegador', 'K', 'hd', 'e', 3, {detalle: 'Esconde bolsitas de polvo en una flor de 7 casillas dentro de su Rango: al pisar el centro, Ceguera 1 turno a todos los de adentro. Sin daño. Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'polvo oculto en 7 casillas: 🎯 al pisar el centro, Ceguera 1 turno (Res.CC contra su Destreza)',
    trampaColocar: {nombre: 'Polvo cegador', tipo: 'flor', tamano: 1, color: '#B9B2A0', alfa: 45, efecto: {area: 'trampa'}, estado: 'Ceguera', estadoTurnos: 1, amiga: true, altura: 'piso', disparo: 'centro',
      detectarStat: 'des', salvacion: {stat: 'rescc', etq: 'Res.CC', dif: 7, que: 'efecto', difStat: 'des'}}});
  const MIS_BASE = {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '2d6', danoSumaEsp: 0.25};
  const MISILES = [
    {clave: 'arcano', nombre: 'Misil arcano', icono: '✨', que: 'arcano directo: no lo frena la Defensa especial',
      detalle: 'Un misil de magia pura a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de daño arcano directo. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.',
      duelo: {...MIS_BASE, tipoDano: 'arcano', danoDirecto: true, efectos: []}},
    {clave: 'fuego', nombre: 'Lengua de fuego', icono: '🔥', que: 'fuego y Quemadura',
      detalle: 'Una lengua de fuego a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de fuego y Quemadura. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.',
      duelo: {...MIS_BASE, tipoDano: 'fuego', efectos: [{nombre: 'Quemadura'}]}},
    {clave: 'hielo', nombre: 'Dardo helado', icono: '❄', que: 'hielo y Escarcha: 1, y una más cada 5 de daño',
      detalle: 'Un dardo helado a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de hielo y Escarcha. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.',
      duelo: {...MIS_BASE, tipoDano: 'hielo', porDano: {estado: 'Escarcha', cada: 5, mas1: true}, efectos: []}},
    {clave: 'rayo', nombre: 'Centella', icono: '⚡', que: 'no se esquiva; 1d6 eléctrico que salta, y 50 % de Parálisis si no la resiste',
      detalle: 'Una centella a un rival dentro de su Rango que no se esquiva: 1d6 más un cuarto de su Efecto especial de daño eléctrico, que salta al rival más cercano, y puede paralizarlo. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.',
      duelo: {...MIS_BASE, contra: ['rescc'], danoSiempre: true, danoFormula: '1d6', tipoDano: 'eléctrico', cadena: {saltos: 99, rango: 4}, efectos: [{nombre: 'Parálisis', turnos: 1, caras: 6, exitos: 3}]}},
    {clave: 'acido', nombre: 'Mancha corrosiva', icono: '🧪', que: 'ácido y Armadura rota: 1, y una más cada 5 de daño',
      detalle: 'Una mancha corrosiva a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de daño ácido y Armadura rota. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.',
      duelo: {...MIS_BASE, tipoDano: 'ácido', porDano: {estado: 'Armadura rota', cada: 5, mas1: true}, efectos: []}},
    {clave: 'toxico', nombre: 'Ponzoña', icono: '☠', que: 'tóxico y Veneno: 2 stacks, y uno más cada 5 de daño',
      detalle: 'Una ponzoña a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de daño tóxico y Veneno. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.',
      duelo: {...MIS_BASE, tipoDano: 'tóxico', porDano: {estado: 'Veneno', cada: 5, mas1: true, base: 2}, efectos: []}},
  ];
  // ⏳ (2026-11-02, dueño: «si tiene un alto coste… se tiene que traducir en cooldown»): los misiles son LENTAS, cooldown 4, sin arrancar en cooldown.
  MISILES.forEach(m => H(m.nombre, 'D', 'hdega', 'g', 4, {detalle: m.detalle, no2: 2, spCosto: 'esp', disponibleAlInicio: true, auditada: true, ataqueTxt: `${m.icono} un misil: ${m.que}`, duelo: m.duelo}));
  // El Misil elemental: elige el elemento al lanzarlo (`variantes`, vtt-hexgrid/js/12); 1 No2 y 2 SP más. Sin elegir (fuera del mapa), el arcano.
  H('Misil elemental', 'D', 'hdega', 'g', 4, {disponibleAlInicio: true, detalle: 'Un misil del elemento que elija al lanzarlo: hace lo mismo que el misil de ese elemento, pero cuesta 1 No2 y 2 SP más. Cuesta 3 No2 y su Especial + 2 SP, o cooldown 4.',
    no2: 3, spCosto: 'esp+2', auditada: true, ataqueTxt: 'un misil del elemento que elija (arcano, fuego, hielo, eléctrico, ácido o tóxico)', duelo: MISILES[0].duelo,
    variantes: MISILES.map(m => ({clave: m.clave, nombre: m.nombre, icono: m.icono, que: m.que, duelo: m.duelo}))});
  H('Descarga eléctrica', 'DK', 'ea', 'g', 3, zO('Una descarga que deja al objetivo sin aliento: pierde 1 No2 (a mano).', 2, 'M'));
  // 🔥 Auditada (dueño, 2026-10-24; el Mago, «muro de fuego»): reemplaza a la vieja Llamarada (a mano). La zona en línea de la Varita del muro de fuego
  // (`zonaForma: 'linea'`), con el largo a elegir al lanzarla (dueño: «un mínimo de 3, que se pueda ampliar por un costo adicional en SP, y cada 2
  // casilleros también un nitro; uno castea, te pregunta de qué largo, te confirma el costo y se ejecuta»): `largoVariable` (vtt-hexgrid/js/12, muroLargo).
  // Daño fijo (sin el Ef.Esp: su costo ya sube con el largo): 3d4 de fuego DIRECTO (dueño, 2026-10-24: «1d6 me parece muy poco, sobre todo si se reduce
  // con Def.Esp; lo haría de daño directo, 3d4»: no lo frena la Defensa especial, sí la resistencia al fuego) y Quemadura, al cruzarla (cada paso
  // adentro) y al empezar el turno adentro.
  // Costo (dueño, 2026-10-24: «el costo inicial en No2, 1 No2 por 4 casilleros, y cada casillero adicional +1 No2 y +1 SP»): 4 casillas, 1 No2 y 3 SP (o
  // cooldown 3); cada casilla de más +1 No2 y +1 SP (en modo cooldown, +1 al cooldown cada 2); hasta 8.
  // ⚡ Auditada (dueño, 2026-10-24: «vamos con el rayo cargado» —el nombre, Descarga arcana, el mismo día—, con la añadidura de que si el creep lo empieza a cargar estando cubierto por la niebla, se
  // revela su ubicación: una luz recubre al creep, como si quedara marcado»; idea 3 del Mago): el golpe anunciado (vtt-hexgrid/js/63) con un hechizo. Un
  // turno junta energía (es su ataque del turno: 1 No2 y 2 SP) y queda con Carga arcana (Marcado mientras tanto; 10 de daño se lo cortan); en su próximo turno,
  // al apretar Atacar, lo descarga: su PdG.Esp contra la Evasión, 4d6 arcano (dueño, el mismo día: «si no va a tener ningún efecto vinculado al eléctrico,
  // que el daño sea arcano») (2 No2 y 3 SP). Números propuestos por Claude.
  H('Descarga arcana', 'DK', 'ega', 'g', 3, {detalle: 'Junta energía mirando a un rival y queda con Carga arcana; en su próximo turno la descarga: su PdG especial contra la Evasión, 4d6 de daño arcano. Cuesta 1 No2 y 3 SP, o cooldown 3; descargarla, 2 No2 y 3 SP.',
    no2: 1, spCosto: 3, auditada: true, cuentaComoAtaque: true, efecto: {nombre: 'Carga arcana'},
    golpeAnunciado: {verbo: 'junta energía', icono: '⚡', spGolpe: 3, no2Golpe: 2, anuncio: 'Una luz lo recubre: se lo ve aunque esté en la niebla. En su próximo turno la descarga (4d6 arcano, su PdG.Esp contra la Evasión). Si le entran 10 de daño o más antes, se le corta.',
      detalleGolpe: 'Su PdG.Esp contra la Evasión; 4d6 de daño arcano.',
      duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '4d6', tipoDano: 'arcano'}}});
  H('Muro de fuego', 'DA', 'ega', 'g', 3, {detalle: 'Levanta un muro de llamas en línea, que empieza dentro de su Rango, durante 3 turnos: quien está adentro cuando aparece, lo cruza o sigue adentro recibe 3d4 de fuego directo y Quemadura. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, largoVariable: {min: 4, max: 8, sp: 1, no2: 1}, ataqueTxt: 'muro de fuego en línea (4 casillas o más), 3 turnos: 3d4 de fuego directo y Quemadura a quien está adentro cuando aparece, lo cruza o sigue adentro (una vez por ronda)',
    duelo: {objetivo: 'zona', tira: '', contra: [], dano: true, danoFormula: '3d4', danoDirecto: true, tipoDano: 'fuego', zonaTurnos: 3, zonaForma: 'linea', zonaLargo: 4, zonaAltura: 'ambos',
      zonaColor: '#E8632B', zonaAlcance: 'rango', zonaCadaPaso: true, zonaInmediata: true, zonaAmiga: true, zonaAutor: true, zonaEstado: {nombre: 'Quemadura', alEmpezar: true}}}, 'terreno y formas');   // 🔥 fuego amigo (dueño, 2026-11-27: «que el muro de fuego siempre tenga fuego amigo»)   // 🔥 `alEmpezar` (P259, dueño, 2026-11-21): quema al empezar el turno de quien está encima, no al pasar de ronda
  H('Lanza de hielo', 'DX', 'e', 'g', 3, zO('Un carámbano que ralentiza: el objetivo pierde 1 No2 (a mano).', 2, 'M'));
  H('Dardo venenoso', 'DX', 'hdp', 'r', 2, aT('Un dardo cubierto de veneno: tirá 1d4, con 1 el objetivo queda Envenenado (a mano).', 'L'));
  H('Explosión psíquica', 'D', 'a', 'g', 4, zO('Un pulso mental que ignora la armadura.', 3, 'H'));
  H('Rayo de vacío', 'D', 'am', 'g', 5, zO('Un rayo oscuro que consume lo que toca.', 4, 'H'));
  H('Espinas lanzadas', 'DA', 'p', 'r', 3, zO('Dispara espinas hacia adelante en cono (a mano).', 3, 'M'));
  H('Disparo de energía', 'D', 'ca', 'r', 2, aT('Un rayo de energía concentrada.', 'M'));
  H('Toque helado', 'D', 'm', 'g', 2, aT('Un toque que congela la sangre.', 'L'));

  /* ================= TANQUE / DEFENSA ================= */
  H('Guardia alta', 'T', 'hdc', 't', 2, bU('Se cubre bien: +2 de Defensa 2 turnos.', 1, {def: 2}, 2));
  H('Postura defensiva', 'T', '*', 't', 3, bU('Se planta firme: +3 de Defensa 3 turnos.', 2, {def: 3}, 3));
  H('Piel de piedra', 'T', 'ceb', 't', 4, bU('Su piel se endurece: +4 de Defensa 3 turnos.', 2, {def: 4}, 3));
  H('Caparazón', 'T', 'bc', 't', 3, bU('Se cierra en su coraza: +4 de Defensa y −1 No2 (a mano) 2 turnos.', 1, {def: 4}, 2));
  H('Corteza de árbol', 'T', 'p', 't', 3, bU('La corteza lo protege: +3 de Defensa 3 turnos.', 2, {def: 3}, 3));
  H('Muro de escudos', 'T', 'hd', 't', 5, bU('Se atrinchera detrás de su escudo: +5 de Defensa 3 turnos.', 3, {def: 5}, 3));
  H('Aguantar', 'TC', '*', 't', 3, cU('Aprieta los dientes y recupera fuerzas.', 2, 3));
  H('Regeneración', 'C', 'bpe', 't', 5, cU('Su cuerpo se cierra solo: recupera vida.', 3, 5));
  // (Segundo aliento, la vieja a mano: la reemplaza la de la tanda del Choque pesado, 2026-10-27.)
  H('Inamovible', 'T', 'ce', 't', 4, bU('Nada lo mueve: +3 de Defensa y +2 Res.Esp 3 turnos.', 2, {def: 3, resmg: 2}, 3));
  H('Escudo de energía', 'T', 'cag', 'tg', 4, bU('Una barrera lo rodea: +3 de Defensa y +3 Res.Esp 2 turnos.', 2, {def: 3, resmg: 3}, 2));
  H('Resistencia especial', 'T', '*', 'tg', 3, bU('Se cubre contra hechizos: +4 Res.Esp 3 turnos.', 2, {resmg: 4}, 3));
  H('Dura cabeza', 'T', 'bdc', 't', 2, bU('Encoge el cuello y aguanta: +2 de Defensa 2 turnos.', 1, {def: 2}, 2));
  // (Provocar, la vieja a mano: la reemplaza la de la tanda del Choque pesado, 2026-10-27.)
  H('Rugido desafiante', 'TX', 'bd', 't', 4, tA('Ruge y los enemigos cercanos prefieren atacarlo (a mano).', 2));
  // (Interponerse, la vieja a mano: la reemplaza la de la tanda del Choque pesado, 2026-10-27.)
  H('Rebotar', 'T', 'c', 't', 4, bU('Su coraza devuelve golpes: +4 de Defensa 2 turnos y quien lo golpea sufre 1d4 (a mano).', 2, {def: 4}, 2));
  H('Vigor', 'TC', 'bp', 't', 4, dC('Ataca y se alimenta de la pelea.', 3, 'L', 2));
  H('Postura del roble', 'T', 'p', 't', 5, bU('Raíces que lo sostienen: +4 de Defensa y +2 Res.Esp 4 turnos.', 3, {def: 4, resmg: 2}, 4));
  H('Armadura de hueso', 'T', 'm', 't', 3, bU('Los huesos se cierran sobre él: +3 de Defensa 3 turnos.', 2, {def: 3}, 3));
  H('Carne muerta', 'T', 'm', 't', 4, bU('No siente dolor: +3 de Defensa y +2 Res.Esp 3 turnos.', 2, {def: 3, resmg: 2}, 3));
  H('Manto helado', 'T', 'e', 't', 3, bU('Una capa de hielo lo cubre: +3 de Defensa 3 turnos.', 2, {def: 3}, 3));
  H('Endurecer', 'T', 'c', 't', 2, bU('Sus juntas se traban: +2 de Defensa 2 turnos.', 1, {def: 2}, 2));

  /* ================= BUFF (sobre sí mismo) ================= */
  // 😡 Auditada (dueño, 2026-10-26; Choque pesado, «furia», reemplaza a la vieja de +3 de daño): Enfurecido —+3 PdG y +4 al daño, −2 Evasión y −2 Defensa—
  // el turno en que la usa y 2 turnos completos más. 2 No2 y 2 SP, o cooldown 3.
  H('Furia', 'B', '*', 'm', 3, {detalle: 'Se enfurece: +3 a la Probabilidad de Golpe y +4 al daño, pero −2 a la Evasión y −2 a la Defensa. Cuesta 2 No2 y 2 SP, o cooldown 3.',
    no2: 2, spCosto: 2, auditada: true, ataqueTxt: 'Enfurecido: +3 PdG y +4 al daño, −2 Evasión y −2 Defensa, este turno y 2 completos más',
    duelo: {objetivo: 'uno mismo', tira: '', contra: [], efectos: [{nombre: 'Enfurecido'}]}});
  H('Grito de guerra', 'B', 'hd', 'ma', 3, bU('Grita y se anima: +2 de Daño y +1 No2 3 turnos.', 2, {dmg: 2, nitros: 1}, 3));
  H('Frenesí', 'B', 'b', 'me', 4, bU('Se vuelve loco de hambre: +4 de Daño y −2 de Defensa 3 turnos.', 2, {dmg: 4, def: -2}, 3));
  H('Concentración', 'B', '*', 'r', 2, bU('Respira hondo antes de tirar: +2 de Daño 2 turnos.', 1, {dmg: 2}, 2));
  H('Reflejos', 'B', '*', 'e', 2, bU('Se pone en guardia: +3 de Evasión 2 turnos.', 1, {eva: 3}, 2));
  H('Paso ligero', 'BM', '*', 'e', 3, bU('Se vuelve ágil: +2 No2 y +2 de Evasión 3 turnos.', 2, {nitros: 2, eva: 2}, 3));
  H('Sombras', 'B', 'hdam', 'e', 4, bU('Se funde con la oscuridad: +4 de Evasión 3 turnos.', 2, {eva: 4}, 3));
  H('Velocidad sobrenatural', 'BM', 'ea', 'e', 4, bU('Se mueve más rápido que el ojo: +3 No2 2 turnos.', 2, {nitros: 3}, 2));
  H('Afilar', 'B', 'hd', 'me', 2, bU('Afila su arma: +2 de Daño 3 turnos.', 1, {dmg: 2}, 3));
  H('Sed de sangre', 'B', 'bdm', 'm', 4, bU('Huele sangre: +3 de Daño y +1 No2 3 turnos.', 2, {dmg: 3, nitros: 1}, 3));
  H('Instinto', 'B', 'b', 'e', 2, bU('Sigue el instinto: +2 de Evasión y +1 de Daño 2 turnos.', 1, {eva: 2, dmg: 1}, 2));
  H('Campo de fuerza', 'B', 'ca', 'g', 3, bU('Se envuelve en energía: +2 de Defensa y +2 Res.Esp 3 turnos.', 2, {def: 2, resmg: 2}, 3));
  H('Amplificar magia', 'B', 'ega', 'g', 3, bU('Carga su magia: +4 de Daño 2 turnos.', 2, {dmg: 4}, 2));
  H('Coraje', 'B', 'hd', 'ma', 2, bU('Se llena de valor: +2 Res.Esp y +1 de Daño 3 turnos.', 1, {resmg: 2, dmg: 1}, 3));
  H('Modo turbo', 'B', 'c', 'm', 4, bU('Sobrecalienta sus motores: +3 No2 y +2 de Daño 2 turnos.', 3, {nitros: 3, dmg: 2}, 2));
  H('Camuflaje', 'B', 'bpd', 'e', 3, bU('Se mimetiza con el entorno: +3 de Evasión 3 turnos.', 1, {eva: 3}, 3));
  H('Rabia ancestral', 'B', 'em', 'm', 5, bU('Una furia antigua lo posee: +5 de Daño y −2 de Defensa 3 turnos.', 3, {dmg: 5, def: -2}, 3));
  H('Preparar emboscada', 'B', 'hdb', 'e', 4, bU('Se esconde para el próximo golpe: +4 de Daño 2 turnos.', 2, {dmg: 4}, 2));
  H('Fortalecerse', 'B', '*', 'mt', 3, bU('Aprieta los músculos: +1 de Daño y +2 de Defensa 3 turnos.', 2, {dmg: 1, def: 2}, 3));
  H('Ojo avizor', 'B', 'bhd', 'r', 3, bU('Se concentra en el blanco: +3 de Daño 3 turnos.', 2, {dmg: 3}, 3));
  H('Ritual', 'B', 'dhm', 'g', 5, bU('Un ritual corto: +4 de Daño y +3 Res.Esp 3 turnos.', 3, {dmg: 4, resmg: 3}, 3));

  /* ================= APOYO (aliados: a mano) ================= */
  // 📣 Auditadas (dueño, 2026-10-23; Support, «grito de guerra»): la síntesis de los cuatro gritos de los creeps de «El origen» (Aullido de la manada,
  // ¡Por el amo!, ¡A laburar!, Marca del amo) y de los dos de fábrica a mano (Aullido de manada, Grito de ánimo), en dos: una ofensiva fuerte y corta
  // y una pareja (Bendecido) más larga. A sus aliados a 4 casillas o menos, no a él; no se apilan (otro grito igual renueva los turnos).
  H('¡A la carga!', 'BA', '*', 'a', 3, {detalle: 'Un grito que lanza a los suyos al ataque: sus aliados a 4 casillas o menos quedan con ¡A la carga! 2 turnos, +2 a la Probabilidad de Golpe, a la PdG.Esp, al daño y al Efecto especial. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: '¡A la carga! a sus aliados a 4 o menos, 2 turnos: +2 a todo lo ofensivo',
    duelo: {objetivo: 'onda', radio: 4, aliados: true, tira: '', contra: [], efectos: [{nombre: '¡A la carga!', polaridad: 'buff', turnos: 2,
      mods: [{stat: 'pdg', val: 2}, {stat: 'pdgmg', val: 2}, {stat: 'dmg', val: 2}, {stat: 'dmgesp', val: 2}], detalle: '¡A la carga!: +2 a la PdG, a la PdG.Esp, al daño y al Efecto especial.'}]}});
  // 🥁 Auditada (dueño, 2026-10-25; el Support, «más acciones», Redoble de tambores: +No2 a los aliados cercanos; «y que si tiene algún aliado alrededor
  // que trabaje con cooldown en lugar de SP, que le reduzca en uno el valor de todos los cooldowns que estén activos»; «sumale en uno el rango»): la onda
  // de los gritos, radio 4 (diámetro 9), a sus aliados (no a él): Redoble (+2 No2 su próximo turno) y −1 a los cooldowns activos (`bajaCd`, js/13).
  // Costo propuesto por Claude: 2 No2 y 3 SP, o cooldown 3.
  // 🔥 Auditada (dueño, 2026-10-25; el Support, «apuestas», Frenesí inducido: «misma penalidad, pero +3 a la probabilidad de golpe, +5 al daño»; «bien» a
  // la cura de 1d6 que propuso Claude, para que se sienta; y «mientras dura, que se cure un d6 cada turno completo»): a él o a un aliado en su Rango, sin
  // tirada: Frenético 2 turnos completos, que cura 4 al ponerlo y al empezar cada uno de sus turnos (dueño: «que cure 4, para no tirar un dado»).
  // Costo propuesto por Claude: 1 No2 y 3 SP, o cooldown 3.
  H('Frenesí inducido', 'B', '*', 'a', 3, {detalle: 'Le enciende la sangre a un aliado (o a sí mismo) dentro de su Rango: queda Frenético 2 turnos, con +3 a la Probabilidad de Golpe y +5 al daño, pero −2 a la Evasión y −2 a la Defensa. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'a él o a un aliado en su Rango: Frenético 2 turnos (+3 PdG, +5 al daño, −2 Evasión, −2 Defensa) y cura 4 ahora y en cada turno',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Frenético'}]}});
  // 🪶 Auditada (dueño, 2026-10-25; el Support, idea del dueño a partir de las Zapatillas de levitación: «Levitar»; «+3, que el primer casillero no le
  // cueste nitros y que esté flotando todo el tiempo»): a él o a un aliado en su Rango, sin tirada, Levitando 2 turnos completos. Costo de Claude.
  H('Levitar', 'B', '*', 'a', 3, {detalle: 'Hace flotar a un aliado (o a sí mismo) dentro de su Rango 2 turnos: no toca el piso, +3 a la Evasión y su primer casillero de cada turno no le cuesta No2. Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'a él o a un aliado en su Rango: Levitando 2 turnos (flota, +3 Evasión, el primer casillero gratis)',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Levitando'}]}});
  // ✨ Auditada (dueño, 2026-10-25; el Support, «limpiar estados de un aliado», Purificar: «vamos con esa, me parece bien»): la purga de la Varita de la
  // purga (le saca el estado malo más reciente, js/13) y cura 5 fijos (sin dado, como el Frenético), a él o a un aliado en su Rango. Costo de Claude.
  // Flash (dueño, el mismo día: «que Purificar tenga flash»): se usa cuando sea, como Bendecir el arma; en turno ajeno cuesta el doble.
  H('Purificar', 'C', '*', 'a', 3, {detalle: '⚡ Flash. Limpia a un aliado (o a sí mismo) dentro de su Rango: le saca su estado malo más reciente y lo cura 5 de vida. Cuesta 2 SP, o cooldown 3.',
    no2: 0, spCosto: 2, flash: true, auditada: true, ataqueTxt: 'Flash: a él o a un aliado en su Rango, le saca el estado malo más reciente y cura 5',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{purga: true}, {cura: 5}]}});
  // 😤 Auditada (dueño, 2026-10-26; el Support, idea del dueño: «elija algún aliado y hay algún efecto en área alrededor de ese aliado… tienen que tirar
  // resistencia mental para no ser provocados por el aliado»; «3 casilleros… un SP más»; el nombre: «Tirar la bronca»): elige un aliado en su Rango (o a sí
  // mismo); los rivales a 3 casillas o menos de él tiran Res.Mt contra el Ef.Esp del creep; si no resisten, Provocados por ese aliado 2 turnos (el Anuncio
  // al empezar su turno y el aliado que brilla: vtt-hexgrid/js/77). Sin daño. 2 No2 y 4 SP, o cooldown 3.
  H('Tirar la bronca', 'K', '*', 'a', 3, {detalle: 'Le tira encima la bronca de los rivales a un aliado dentro de su Rango (o a sí mismo): cada rival a 3 casillas o menos de ese aliado que no resiste queda Provocado por él 2 turnos. Cuesta 2 No2 y 4 SP, o cooldown 3.',
    no2: 2, spCosto: 4, auditada: true, ataqueTxt: 'a los rivales a 3 de un aliado: Res.Mt contra su Ef.Esp; Provocados por ese aliado 2 turnos',
    provocarAliado: {radio: 3, turnos: 2},
    duelo: {objetivo: 'area', radio: 3, tira: 'dmgesp', contra: ['resm'], dano: false, efectos: [{nombre: 'Provocado', turnos: 2}]}}, 'estados alterados');
  // ☀ Auditada (dueño, 2026-10-26; el Support, el Smite de la clase —«Rayo de daño holy inesquivable que causa 1d4 de daño»—: «vamos con Smite»): un rayo de
  // luz que no se esquiva (`danoSiempre`, como el Zap): 2d4 de luz directo (solo la Res. luz; ×1,5 a no-muertos y demonios) y, si no lo resiste con su
  // Res.Esp contra el Ef.Esp del creep, Marcado (la identidad de la luz; resistido, no: vtt-hexgrid/js/13). Costo de Claude: 1 No2 y 2 SP, o cooldown 2.
  H('Smite', 'D', '*', 'a', 2, {detalle: 'Un rayo de luz sagrada a un rival dentro de su Rango, que no se esquiva: 2d4 de daño de luz directo y, si no lo resiste, queda Marcado. Cuesta 1 No2 y 3 SP, o cooldown 2.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'no se esquiva: 2d4 de luz directo; Marcado si no lo resiste (Res.Esp contra su Ef.Esp); Luz sanadora 50 %',
    duelo: {objetivo: 'enemigo', tira: 'dmgesp', contra: ['resmg'], danoSiempre: true, alcance: 'rango', dano: true, danoFormula: '2d4', danoDirecto: true, tipoDano: 'luz', luzSanadora: 50, efectos: []}});   // ☀ Luz sanadora 50 % (2026-10-31; se la sacamos y volvió el mismo día: el dueño, «al Smite sí le voy a poner luz sanadora»)
  // ☀ Auditada (dueño, 2026-10-26; el Support, «luz para los suyos», desde el 2026-10-31 «Destello revelador», con la luz como su elemento: «me parece bien, pero que haga un dado de 8 directo… y que
  // si pega quedan marcados por 2 turnos»): una zona de luz de diámetro 5 en su Rango, 2 turnos, que ilumina y revela lo oculto (`zonaLuz`, como las luces de
  // las varitas); a cada rival que está adentro cuando aparece o entra, la zona tira el Ef.Esp del creep contra su Res.Esp: si no resiste, 1d8 de luz directo
  // (solo lo frena la Res. luz; ×1,5 a no-muertos y demonios) y Marcado 2 turnos. Costo de Claude: 2 No2 y 3 SP, o cooldown 3.
  H('Destello revelador', 'BA', '*', 'a', 3, {detalle: 'Un fogonazo de diámetro 5 en una casilla dentro de su Rango: todo lo oculto queda a la vista y a cada rival de adentro que no resiste le hace 1d8 de daño de luz directo. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'un destello de diámetro 5 en su Rango: a los rivales, Marcado 2 turnos sin tirada y sus trampas a la vista; Ef.Esp contra Res.Esp, 1d8 de luz directo; Luz sanadora 25 %',
    duelo: {objetivo: 'area', radio: 2, alcance: 'rango', tira: 'dmgesp', contra: ['resmg'], sinDodge: true, dano: true, danoFormula: '1d8', danoDirecto: true, tipoDano: 'luz', luzSanadora: 25,   // ☀ Luz sanadora 25 % (2026-10-31)
      destello: {nombre: 'Marcado', turnos: 2}}}, 'sigilo,niebla y visión');   // (2026-10-26, dueño: «un destello, ¡fum!, que sucede y no queda como área»; antes era una zona de 2 turnos)
  // 💪 Auditada (dueño, 2026-10-26; el Support, «Empujón de creep»: «vamos con Empower»): el Empower de la clase para creeps. Se llamaba «Empuje»;
  // desde el 2026-11-03 «Potencia» (dueño: «es el paralelo del empower»; las guardadas se renombran en Combatiente.migrarLuzSanadora). Flash (el botón ✨ del GM,
  // vtt-hexgrid/js/71; en turno ajeno, el doble): a él o a un aliado en su Rango, el estado Empower (+3 a su próxima tirada, la que sea; otro antes de
  // tirar suma +3 más). La tirada que lo usa lo gasta (CreepAcciones.gastarUnaTirada). No gasta su ataque. Costo el de la clase: 2 SP, o cooldown 2.
  H('Potencia', 'B', '*', 'a', 2, {detalle: '⚡ Flash. Un aliado (o él mismo) dentro de su Rango suma +3 a su próxima tirada, la que sea (Empower). Cuesta 2 SP, o cooldown 2.',
    no2: 0, spCosto: 2, flash: true, auditada: true, ataqueTxt: 'Flash: a él o a un aliado en su Rango, +3 a su próxima tirada (Empower)',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Empower'}]}});
  // 🩸 Auditada (dueño, 2026-11-03: «entre las skills de clase, ¿existe alguna para mover HP de un aliado a otro? Si existe, habría que ponérselo
  // también al pool de habilidades de creep»): la Transfusión sanguínea de la clase Debuffer, para el Support de los creeps. Le pasa vida de un aliado a
  // otro (él puede ser cualquiera de los dos), los dos en su Rango, hasta su Especial; quien da queda con al menos 1; quien recibe no pasa su máximo ni
  // se levanta de caído. Lo que recibe es una cura: con Herida sombría no entra y con una Sanguijuela se la lleva quien la lanzó (Combatiente.curaRobada).
  // El mapa elige quién da, quién recibe y cuánto (vtt-hexgrid/js/45, transfusionDeCreep). Costo el de la clase: 1 No2 y 1 SP, o cooldown 2 (rápida).
  // 🔄 Cambio de guardia (dueño, 2026-11-07, para el S1 Sanador nivel 4: la versión de creep de la del Support de los jugadores). Costo coherente con
  // la de clase (4 SP y 1 No2) y con el resto de creeps: 1 No2 + 4 SP en modo SP, o cooldown 3 (rápida). El mapa elige los dos con un clic (js/102).
  H('Cambio de guardia', 'B', '*', 'a', 3, {detalle: 'Elige dos aliados dentro de su Rango (él puede ser uno) e intercambian sus lugares en el orden de turnos desde la próxima ronda. Cuesta 1 No2 y 4 SP, o cooldown 3.',
    no2: 1, spCosto: 4, auditada: true, cambioGuardia: {}, ataqueTxt: 'dos aliados en su Rango intercambian su lugar en el orden de turnos desde la próxima ronda'});
  H('Transfusión sanguínea', 'C', '*', 'ax', 2, {detalle: 'Le pasa vida de un aliado a otro, los dos dentro de su Rango: elige quién da, quién recibe y cuánto, hasta su Especial. Cuesta 1 No2 y 3 SP, o cooldown 2.',
    no2: 1, spCosto: 3, auditada: true, transfusion: {max: 'esp'}, ataqueTxt: 'pasa vida de un aliado a otro en su Rango (hasta su Especial)'});
  // 💉 Auditada (dueño, 2026-11-01: «mantener la Adrenalina del jugador y adaptarla para creeps»; reemplaza a la vieja de fábrica, Hypeado +1 No2 máximo):
  // a él o a un aliado en su Rango, el estado Adrenalina (+1 Des, Fue y Agi 2 turnos, acumulable). Costo propuesto por Claude: 1 No2 + 5 SP, o cooldown 4 (lenta).
  // 🔋 Pila pila (dueño, 2026-11-01: la idea 13 del Support, «con otro nombre»; él la nombró, +2 PdG y Flash): +2 PdG hasta el final de su próximo turno y
  // −2 cooldowns (o +4 SP). Las dos viven en Combatiente.
  [Combatiente.ADRENALINA_CREEP, Combatiente.PILA_PILA].forEach(x => H(x.nombre, 'B', '*', 'a', x.cd, {detalle: x.detalle, no2: x.no2, spCosto: x.spCosto, auditada: true, ...(x.flash ? {flash: true} : {}),
    ataqueTxt: x.ataqueTxt, duelo: JSON.parse(JSON.stringify(x.duelo))}));
  H('Redoble de tambores', 'BA', '*', 'a', 3, {detalle: 'Un redoble que empuja a los suyos: sus aliados a 4 casillas o menos suman +2 No2 en su próximo turno (Redoble). Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'a sus aliados a 4 o menos: +2 No2 su próximo turno y −1 a sus cooldowns activos',
    duelo: {objetivo: 'onda', radio: 4, aliados: true, tira: '', contra: [], efectos: [{nombre: 'Redoble'}, {nombre: 'Baja cooldowns', bajaCd: 1}]}});
  H('Arenga', 'BA', '*', 'a', 3, {detalle: 'Una arenga que levanta el ánimo: sus aliados a 4 casillas o menos quedan Bendecidos 3 turnos, +1 a todo para atacar y para defenderse. Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'Bendecido a sus aliados a 4 o menos, 3 turnos: +1 a todo',
    duelo: {objetivo: 'onda', radio: 4, aliados: true, tira: '', contra: [], efectos: [{nombre: 'Bendecido', polaridad: 'buff', turnos: 3}]}});
  // 💚 Auditadas (dueño, 2026-10-23; Support, «curar»): la síntesis de las curaciones de los creeps de «El origen» (Savia que cierra heridas, Esporas
  // curativas, Regeneración) y de las de fábrica a mano (Curación menor y mayor, Canto revitalizante, Polen sanador, Zona sagrada, Aura sanadora), que
  // salieron del pool. Sanar es el Heal de los personajes (1d6+4); la zona y el aura curan 4 fijos por pulso, sin dados (dueño), al ponerlas y al
  // empezar cada turno de quien las creó, 4 veces (vtt-hexgrid/js/70). Oleada sanadora: el Sanar a todos sus aliados de una flor de 7, más cara.
  H('Sanar', 'C', '*', 'a', 2, {detalle: 'Cierra las heridas de un aliado (o las propias): él o un aliado dentro de su Rango se cura 1d6+4 de vida (sin pasar su máximo). Cuesta 1 No2 y 2 SP, o cooldown 2.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'cura 1d6+4 a él o a un aliado en su Rango',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{cura: '1d6+4'}]}});
  H('Oleada sanadora', 'CA', '*', 'a', 4, {detalle: 'Una oleada que cierra las heridas: en una flor de diámetro 3 dentro de su Rango, cada aliado adentro (él incluido) se cura 1d6+4. Cuesta 2 No2 y 4 SP, o cooldown 4.',
    no2: 2, spCosto: 4, auditada: true, ataqueTxt: 'cura 1d6+4 a cada aliado de una flor de 7 en su Rango',
    duelo: {objetivo: 'area', radio: 1, aliados: true, tira: '', contra: [], alcance: 'rango', efectos: [{cura: '1d6+4'}]}});
  // ✨ Milagro (dueño, 2026-11-07: «me gusta la terminología… la programaría y la sumaría como skill de creep y de support»): la gran cura del Sanador.
  // Diámetro 5 (19 casillas), 3d8 (2026-11-08, dueño: «que cure 3 dados de 8… es una tirada para todos») y le saca el último estado malo a cada aliado de adentro (el motor de la Oleada + el de Purificar). Lenta (5).
  H('Milagro', 'CA', '*', 'a', 5, {detalle: 'Un milagro que cierra las heridas y limpia a todos: en una flor de diámetro 5 dentro de su Rango, cura 3d8 a cada aliado adentro (él incluido) y le saca su estado malo más reciente. Cuesta 2 No2 y 10 SP, o cooldown 5.',
    no2: 2, spCosto: 10, auditada: true, ataqueTxt: 'cura 3d8 (una tirada para todos) y le saca el estado malo más reciente a cada aliado de una flor de 19 en su Rango',
    duelo: {objetivo: 'area', radio: 2, aliados: true, tira: '', contra: [], alcance: 'rango', efectos: [{purga: true}, {cura: '3d8'}]}});
  H('Bálsamo', 'C', '*', 'a', 3, {detalle: 'Un bálsamo que sigue curando: él o un aliado dentro de su Rango recupera 4 de vida al empezar cada uno de sus próximos 3 turnos (Regeneración). Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'Regeneración 4 por turno, 3 turnos, a él o a un aliado en su Rango',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Regeneración', turnos: 3, hp: 4}]}});
  H('Círculo de sanación', 'CA', '*', 'a', 4, {detalle: 'Marca en el piso un círculo de diámetro 5 dentro de su Rango que dura 4 turnos y cura 4 de vida a sus aliados adentro, al ponerlo y al empezar cada uno de sus turnos. Cuesta 2 No2 y 4 SP, o cooldown 4.',
    no2: 2, spCosto: 4, auditada: true, ataqueTxt: 'zona de diámetro 5: cura 4 a todos sus aliados adentro, 4 veces (al ponerla y al empezar sus turnos)',
    duelo: {objetivo: 'zona', radio: 2, zonaTurnos: 4, zonaAlcance: 'rango', zonaColor: '#7CD992', tira: '', contra: [], dano: false, zonaEstado: {cura: '4', pulsos: 4}}}, 'terreno y formas');
  H('Aura sanadora', 'CA', '*', 'a', 4, {detalle: 'Se rodea de un aura que cura 4 de vida a sus aliados a 5 casillas o menos, al activarla y al empezar cada uno de sus turnos, durante 4 turnos. Cuesta 3 No2 y 5 SP, o cooldown 4.',
    no2: 3, spCosto: 5, auditada: true, ataqueTxt: 'aura de diámetro 11: cura 4 a todos sus aliados cerca, 4 veces (al activarla y al empezar sus turnos)',
    duelo: {objetivo: 'uno mismo', tira: '', contra: [], efectos: [{nombre: 'Aura sanadora', polaridad: 'buff', turnos: 4, detalle: 'Aura sanadora: al empezar cada uno de sus turnos, 4 de vida a sus aliados a 5 casillas o menos (vtt-hexgrid/js/70).'}]}}, 'aura');
  // 🌵🪞 Auditadas (dueño, 2026-10-24: «un buff que le da a un aliado Espinas y otro que le da Espejo», concepto «devolver el daño» del Support): los
  // presets de siempre, ya automatizados en el duelo (vtt-hexgrid/js/13: dueloEspinas / dueloEspejo), a él o a un aliado en su Rango, como el Bálsamo.
  // Costos propuestos por Claude: 1 No2 y 2 SP, o cooldown 3; 3 turnos.
  H('Coraza de púas', 'B', '*', 'a', 3, {detalle: 'Le cubre la piel de púas a un aliado (o a sí mismo) dentro de su Rango 3 turnos: cada ataque cuerpo a cuerpo que recibe le devuelve al atacante un cuarto del golpe (Espinas). Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'Espinas 3 turnos a él o a un aliado en su Rango',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Espinas', turnos: 3}]}});
  H('Velo espejado', 'B', '*', 'a', 3, {detalle: 'Envuelve a un aliado (o a sí mismo) dentro de su Rango en un velo que refleja la magia 3 turnos: cada ataque de daño especial que recibe le devuelve un cuarto al que lo tiró (Espejo). Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, ataqueTxt: 'Espejo 3 turnos a él o a un aliado en su Rango',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Espejo', turnos: 3}]}});
  // ✨ Auditada (dueño, 2026-10-24: «vamos con bendecir el arma, que tenga flash»; concepto 2 del Support): Flash — en turno ajeno cuesta el doble
  // (vtt-hexgrid/js/12) — y sin No2 (un Flash no cobra No2, P136). El estado Arma bendecida: la carga del próximo ataque con arma, +1 dado del Tipo
  // de su arma (Combatiente.sumarCargas `dados`). Costos propuestos por Claude: 2 SP o cooldown 2.
  // 🎯 Auditada (dueño, 2026-10-24: «ojo certero, +2 al crítico potente, +2 al crítico frecuente durante 2 turnos; que el afectado inicie y termine 2 turnos
  // completos con ese efecto»; concepto 5 del Support): a él o a un aliado en su Rango, sin tirada. Costo propuesto por Claude: 1 No2 y 3 SP, o cooldown 3.
  // 🎯 Auditada (dueño, 2026-10-25; el Support, «señalar la presa»: «menos 2 a Evasión y más 4 al daño»): su PdG.Esp contra la Res.Esp de un rival en su
  // Rango; si gana, Presa señalada 2 turnos (−2 Evasión; todo el que lo ataca le hace +4 de daño: js/13 presaContra). La versión del Support del Disparo
  // señalador, sin disparo. Y Marcado los mismos 2 turnos (dueño, el mismo día: «que quede como marca visible, que no se pueda ocultar y que se vea a
  // pesar de la niebla de guerra»). 1 No2 y 2 SP, o cooldown 3 (costo propuesto por Claude).
  // (dueño, 2026-12-11, P460: usa el Especial → 3 SP; también la Feromona de alarma de la Abeja obrera, que sale de esta)
  H('Señalar la presa', 'X', '*', 'a', 3, {detalle: 'Señala a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, queda como Presa señalada y Marcado 2 turnos. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; si gana, Presa señalada y Marcado 2 turnos (−2 Evasión, +4 al daño de todos, no se esconde)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: false, efectos: [{nombre: 'Presa señalada'}, {nombre: 'Marcado', turnos: 2}]}});
  // 🛡 Auditada (dueño, 2026-10-25; el Support, «Armas perforantes»: «un skill de support trabaja sobre aliados: que le otorgue a un aliado un estado que le hace
  // perforar 3 de defensa y 3 de defensa especial durante X»): a él o a un aliado en su Rango, Armas perforantes 3 turnos completos (dueño, el mismo día:
  // el nombre y «que dure 3 turnos, porque al poder fallar prefiero que dure un turno más»; costo propuesto por Claude, como Ojo certero).
  H('Armas perforantes', 'B', '*', 'a', 3, {detalle: 'A un aliado (o a sí mismo) dentro de su Rango, 3 turnos: en cada golpe que da, 3 puntos de daño pasan siempre la Defensa y 3 su Defensa especial. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'Armas perforantes (Perfora 3 contra la Defensa y 3 contra la Defensa especial), 3 turnos completos, a él o a un aliado en su Rango',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Armas perforantes'}]}});
  // ✔ Crítico potente revisado (dueño, 2026-11-05: «La revisión de crítico potente en skills. Sugerencias me parecen bien»): Potente +2 → +4.
  H('Ojo certero', 'B', '*', 'a', 3, {detalle: 'Le afina la puntería a un aliado (o a sí mismo) dentro de su Rango: Crítico frecuente +2 y Crítico potente +4 durante 2 turnos. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'Crítico frecuente +2 y Crítico potente +4, 2 turnos completos, a él o a un aliado en su Rango',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Ojo certero'}]}});
  // 💨 Auditada (dueño, 2026-10-26; Support: «un poco como el Shield. Otorga un escudo de 10 de HP que absorbe daño. Del tipo vida extra. Y además, sube en
  // uno en la tabla de iniciativas. Y tiene flash»; «dura hasta que se gaste. El escudo reemplaza, no se suma. Y el nombre envión me gusta»): Flash; a él o a
  // un aliado en su Rango, el estado Arrojo (10 que se gastan; hasta el 2026-10-27 se llamó Envión) y sube 1 lugar en el orden (js/13 dueloAdelanto). 3 SP (6 en turno ajeno), o cooldown 3.
  H('Arrojo', 'B', '*', 'a', 3, {detalle: '⚡ Flash. A un aliado (o a sí mismo) dentro de su Rango: un escudo que absorbe 10 de daño y sube 1 lugar en el orden de turnos. Cuesta 3 SP, o cooldown 3.',
    no2: 0, spCosto: 3, flash: true, auditada: true, ataqueTxt: 'Flash: a él o a un aliado, un escudo de 10 (hasta gastarse) y sube 1 lugar en el orden de turnos',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Arrojo'}, {nombre: 'Sube en el orden', stacks: 1, detalle: 'Sube 1 lugar en el orden de turnos.'}]}});
  // 🎯 Auditada (dueño, 2026-10-26; Support, «llevarlo al lado de un rival» ✦: «4 está bien… que sea siempre al lado de un rival y que dé más 2 a la
  // probabilidad de golpe y más 2 a la evasión hasta el final de su próximo turno»): a un aliado en su Rango (no él), lo teletransporta a una casilla libre
  // pegada a un rival, a 4 o menos (el blink, js/13 `alFrente`); al llegar, Al frente. 2 No2 y 3 SP, o cooldown 3; no es Flash.
  H('¡Al frente!', 'BM', '*', 'a', 3, {detalle: 'Teletransporta a un aliado dentro de su Rango a una casilla libre pegada a un rival, a 4 casillas o menos; al llegar, +2 a la Probabilidad de Golpe y +2 a la Evasión hasta el final de su próximo turno. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'un aliado en su Rango aparece pegado a un rival (a 4 o menos): +2 PdG y +2 Evasión hasta el final de su próximo turno',
    blink: {distancia: 4, alFrente: true, estado: 'Al frente'}});
  // 🚩 Auditada (dueño, 2026-10-24; el Support, «Estandarte de guerra»: «+3 a la probabilidad de golpe, +5 al daño, 10 por nivel de HP, sin ningún tipo de
  // defensa ni resistencia»; «permanente hasta que se rompa»; «el diámetro tiene que ser de 7»; «en cualquier lugar dentro de su rango»; «con cooldown, que
  // sea de 4 pero disponible desde el inicio del combate»): clava un estandarte en una casilla libre dentro de su Rango; sus
  // aliados a 3 casillas o menos (diámetro 7) suman +3 al PdG (y al PdG.Esp) y +5 al daño mientras siga en pie. El estandarte es un token propio (un creep
  // quieto de su bando, sin ataques): se le pega como a cualquier rival; con 0 de vida se rompe y se va. Uno por creep: clavar otro saca el anterior. Lo
  // hace el mapa (vtt-hexgrid/js/73). Costo propuesto por Claude: 2 No2 y 4 SP, o cooldown 4.
  H('Estandarte de guerra', 'B', '*', 'a', 4, {detalle: 'Clava un estandarte en una casilla libre de su Rango. Mientras siga en pie, todos sus aliados que estén a 3 casillas o menos del estandarte (él incluido) pegan mejor: +3 a la Probabilidad de Golpe y +5 al daño. Cuesta 2 No2 y 4 SP, o cooldown 4.',
    no2: 2, spCosto: 4, auditada: true, ataqueTxt: 'clava un estandarte: aliados a 3 casillas, +3 PdG y +5 al daño hasta que lo rompan',
    disponibleAlInicio: true, estandarte: {radio: 3, pdg: 3, dano: 5, vidaPorNivel: 10}});   // cooldown 4, pero no arranca el combate en cooldown (dueño)
  H('Bendecir el arma', 'B', '*', 'a', 2, {detalle: '⚡ Flash. Bendice el arma de un aliado (o la propia) dentro de su Rango: su próximo ataque con arma suma un dado más del Tipo de su arma (Arma bendecida). Cuesta 2 SP, o cooldown 2.',
    no2: 0, spCosto: 2, flash: true, auditada: true, ataqueTxt: 'Flash: el próximo ataque con arma de él o de un aliado en su Rango suma +1 dado del Tipo de su arma',
    duelo: {objetivo: 'aliado', conmigo: true, tira: '', contra: [], alcance: 'rango', efectos: [{nombre: 'Arma bendecida'}]}});
  H('Bendición', 'B', 'hd', 'a', 4, tA('Bendice a un aliado: +1 de Daño y +2 de Defensa 3 turnos (a mano).', 2));
  H('Escudar aliado', 'T', 'hdc', 'at', 3, tA('Un aliado adyacente gana +3 de Defensa 2 turnos (a mano).', 2));
  H('Orden de ataque', 'B', 'hd', 'a', 3, tA('Un aliado puede atacar sin gastar No2 este turno (a mano).', 2));
  H('Formación', 'BT', 'hdc', 'a', 4, tA('Los aliados adyacentes ganan +2 de Defensa 3 turnos (a mano).', 2));
  H('Compartir fuerza', 'BC', 'a', 'a', 4, tA('Cede parte de su vitalidad: un aliado recupera 2d6 de vida y el creep pierde 1d6 (a mano).', 2));
  H('Redoble de tambores', 'B', 'd', 'a', 3, tA('Un ritmo de guerra: los aliados cercanos ganan +1 No2 este turno (a mano).', 2));
  H('Señal de retirada', 'M', 'hd', 'a', 3, tA('Ordena replegarse: los aliados cercanos se mueven 2 casilleros gratis (a mano).', 2));
  H('Resurgir', 'C', 'pm', 'at', 6, cU('Al borde de caer, se aferra a la vida y recupera vida.', 3, 7));
  H('Alarma', 'B', 'bhd', 'a', 2, tA('Da la alarma: los aliados cercanos se ponen en guardia (a mano).', 1));

  /* ================= DEBUFF (sobre otros: a mano) ================= */
  // 🎯 Auditada (dueño, 2026-10-26; el Debuffer, el Punto débil de la clase: «que sea algo que se llame aguja siniestra. Es un D6 que se esquiva con evasión,
  // pero es daño directo, no se resiste con defensa mágica y da esta debilidad»): su PdG.Esp contra la Evasión de un rival en su Rango; si pega, 1d6 siniestro
  // directo (no lo frena la Defensa especial; sí la Res. siniestro; la identidad: Herida sombría) y Punto débil 2 turnos (−1 a todas las resistencias a
  // crítico). ⚡ Rápida desde el 2026-11-03 (dueño: «vamos con esto»; antes lenta, 2 No2 y 3 SP o cooldown 3): 1 No2 y 2 SP, o cooldown 2.
  H('Aguja siniestra', 'X', '*', 'x', 2, {detalle: 'Le clava una aguja de sombra a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 1d6 de daño siniestro directo y queda con Punto débil 2 turnos. Cuesta 1 No2 y 3 SP, o cooldown 2.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión; 1d6 siniestro directo y Punto débil 2 turnos (−1 a las resistencias a crítico)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '1d6', danoDirecto: true, tipoDano: 'siniestro', efectos: [{nombre: 'Punto débil'}]}});
  // 🥶 Auditada (dueño, 2026-11-03: «Escalofrío también me gusta, sumemos ambas al pool»; la «Torpeza» del Debuffer, rápida y siniestra): su PdG.Esp
  // contra la Res.Mt de un rival en su Rango; si gana, 1d4 siniestro directo (la identidad: Herida sombría) y Escalofrío (−2 PdG hasta el final de su
  // próximo turno). 1 No2 y 1 SP, o cooldown 2.
  // (dueño, 2026-12-11, P460: las habilidades que usan el Especial cuestan como mínimo 3 SP)
  H('Escalofrío', 'X', '*', 'x', 2, {detalle: 'Le mete un frío de sombra a un rival dentro de su Rango: su PdG especial contra la Resistencia mental; si gana, 1d4 de daño siniestro directo y queda con Escalofrío. Cuesta 1 No2 y 3 SP, o cooldown 2.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Mt; 1d4 siniestro directo y Escalofrío (−2 PdG hasta el final de su próximo turno)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resm'], alcance: 'rango', dano: true, danoFormula: '1d4', danoDirecto: true, tipoDano: 'siniestro', efectos: [{nombre: 'Escalofrío'}]}});
  // 🧠 Auditada (dueño, 2026-11-03: «me gusta Punzada mental, la vamos a sumar al pool»; la rápida del D4 «Control mental y ceguera», con «un mínimo de
  // daño con algún efecto secundario»): su PdG.Esp contra la Res.Mt de un rival en su Rango; si gana, 1d4 arcano directo y Mente abierta (−2 Res.Mt hasta el
  // final de su próximo turno): prepara la Confusión, el Grito espeluznante y el Polen somnífero, que se resisten con Res.Mt. 1 No2 y 1 SP, o cooldown 2.
  H('Punzada mental', 'X', '*', 'x', 2, {detalle: 'Le clava una punzada en la mente a un rival dentro de su Rango: su PdG especial contra la Resistencia mental; si gana, 1d4 de daño arcano directo y queda con Mente abierta. Cuesta 1 No2 y 3 SP, o cooldown 2.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Mt; 1d4 arcano directo y Mente abierta (−2 Res.Mt hasta el final de su próximo turno)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resm'], alcance: 'rango', dano: true, danoFormula: '1d4', danoDirecto: true, tipoDano: 'arcano', efectos: [{nombre: 'Mente abierta'}]}});
  // 🧪 Auditada (dueño, 2026-11-03: «tóxico también es patrimonio del debuffer… un dardo venenoso especial, no físico»; «si es directo no se resta la
  // defensa. Puede tirar resistencia especial para tolerar el veneno»; sale del Veneno de clase): una espina de energía, su PdG.Esp contra la Evasión;
  // si pega, 1d4 tóxico directo y Veneno 2, que el golpeado tolera con su Res.Esp contra el Ef.Esp de quien la usa (`tolera`: el daño entra igual).
  H('Espina tóxica', 'X', '*', 'x', 2, {detalle: 'Le dispara una espina de energía tóxica a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 1d4 de daño tóxico directo y Veneno 2. Cuesta 1 No2 y 3 SP, o cooldown 2.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión; 1d4 tóxico directo y Veneno 2 (lo tolera con su Res.Esp contra tu Ef.Esp)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '1d4', danoDirecto: true, tipoDano: 'toxico', efectos: [{nombre: 'Veneno', stacks: 2, tolera: {stat: 'resmg', contra: 'dmgesp'}}]}});
  // 🌑 Auditada (dueño, 2026-10-26; el Debuffer, «debilitar», la Maldición debilitante de la clase: «vamos con la maldición debilitante»): reemplaza a la
  // vieja Debilitar (a mano; también sacada de `APLICA` en creeps-base.js). Su PdG.Esp contra la Res.Esp de un rival en su Rango; si gana, 1d6 siniestro
  // (el elemento del Debuffer: deja Herida sombría), Debilitado 2 turnos (−1 a todas sus tiradas, acumulable) y Lento 2 turnos. Costo de Claude.
  H('Maldición debilitante', 'X', '*', 'x', 3, {detalle: 'Le echa una maldición a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 1d6 de daño siniestro y queda Debilitado y Lento 2 turnos. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; 1d6 siniestro, Debilitado 2 turnos (−1 a todo, acumulable) y Lento 2 turnos',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: true, danoFormula: '1d6', tipoDano: 'siniestro',
      efectos: [{nombre: 'Debilitado'}, {nombre: 'Lento', turnos: 2}]}});
  // ⛈ Auditada (dueño, 2026-10-26; Debuffer, la Maldición tormentosa de clase para creeps, el 19 del rol: «vamos con la maldición tormentosa»): su PdG.Esp
  // contra la Res.Esp de un rival en su Rango; Atormentado 3 turnos (acumulable) y, un escalón arriba de la de clase, 1d6 siniestro. Costo de Claude: 2 No2
  // y 5 SP (el SP del original), o cooldown 3.
  H('Maldición tormentosa', 'DX', '*', 'x', 3, {detalle: 'Le echa una maldición tormentosa a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 1d6 de daño siniestro y queda Atormentado 3 turnos. Cuesta 2 No2 y 5 SP, o cooldown 3.',
    no2: 2, spCosto: 5, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; 1d6 siniestro y Atormentado 3 turnos (cada acción con No2 le saca vida; moverse también)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: true, danoFormula: '1d6', tipoDano: 'siniestro',
      efectos: [{nombre: 'Atormentado', polaridad: 'debuff'}]}});
  // 😮‍💨 Auditada (dueño, 2026-10-26; Debuffer, «drenar No2», el 20 del rol: «vamos con robar el aliento»; «va sin tope»): su PdG.Esp contra la Res.Esp
  // de un rival en su Rango; 1d6 siniestro y pierde 1 No2 + la diferencia entre las tiradas (era 2 + la diferencia hasta el 2026-11-03, dueño), sin tope (nunca baja de 0); en 0, Sentado (el «Pierde No2»
  // del Sonic Boom, js/13). Costo de Claude: 2 No2 y 3 SP, o cooldown 3.
  H('Robar el aliento', 'DX', '*', 'x', 3, {detalle: 'Le roba el aliento a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 1d6 de daño siniestro y pierde 1 No2 más 1 por cada 5 de diferencia entre las tiradas. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; 1d6 siniestro y pierde 1 No2 + 1 cada 5 de diferencia (en 0, Sentado)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: true, danoFormula: '1d6', tipoDano: 'siniestro',
      efectos: [{nombre: 'Pierde No2', no2: 1, no2Dif: true, no2DifCada: 5, no2Sentado: true}]}});   // (1 + 1 cada 5 de diferencia: dueño, 2026-12-10, «1 más la diferencia cada 5», como las Esporas que asfixian)
  // 🛡💀 Auditada (dueño, 2026-10-24; el Debuffer, «Maldición de la coraza»): reemplaza a la vieja Maldición (a mano). Su PdG.Esp contra la Res.Esp
  // de un rival en su Rango; si gana, Coraza maldita (−2 Defensa y −2 Defensa especial, 3 turnos): todos le pegan más. 2 No2 y 3 SP, o cooldown 3.
  H('Maldición de la coraza', 'X', '*', 'gx', 3, {detalle: 'Le maldice la armadura a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, queda con Coraza maldita. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; si gana, −2 Defensa y −2 Defensa especial 3 turnos',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: false, efectos: [{nombre: 'Coraza maldita'}]}});
  // 🏜 Auditada (dueño, 2026-10-24: «una maldición que anule regeneración de HP y SP»; «se resiste con Resistencia Especial; sólo corta las regeneraciones
  // propias, no las externas»): su PdG.Esp contra la Res.Esp de un rival en su Rango; si gana, Sequía. Costo como la Maldición de la coraza.
  // 🏜 Rehecha (dueño, 2026-12-09: «como maldición en sí es medio floja»; «que durante dos turnos, toda curación y regeneración sea negativa»): Sequía 2 turnos.
  H('Maldición de la sequía', 'X', '*', 'gx', 3, {detalle: 'Lo seca por dentro, al revés: su PdG especial contra la Resistencia especial de un rival dentro de su Rango; si gana, queda con Sequía 2 turnos y toda cura y regeneración le saca vida en lugar de dársela. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; si gana, Sequía 2 turnos (toda cura y regeneración le saca vida)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: false, efectos: [{nombre: 'Sequía'}]}});
  // 🪡 Auditada (dueño, 2026-10-24; el Debuffer, «Exponer», con una vuelta: «un proyectil mágico que si pega deja expuesto; un poquito de daño con un
  // poquito de debuff»; «un dado de 6 de daño directo, se esquiva con evasión»): su PdG.Esp contra la Evasión de un rival en su Rango; si pega, 1d6 arcano
  // directo (no lo frena la Defensa especial) y Expuesto hasta que empiece el próximo turno del objetivo. Prepara el golpe de los demás. Daño fijo (no suma
  // el Ef.Esp, P216): costo como la Maldición de la coraza.
  // (2026-11-07, dueño: «a la Aguja del desamparo le subiría el costo, a 4 o inclusive 5 SP» → 5 SP; con turnos de espera, 4 y lenta)
  H('Aguja del desamparo', 'DX', '*', 'gx', 4, {detalle: 'Le clava una aguja de energía a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 1d6 de daño arcano directo y lo deja Expuesto hasta su próximo turno. Cuesta 2 No2 y 5 SP, o cooldown 4.',
    no2: 2, spCosto: 5, auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión; si pega, 1d6 arcano directo y Expuesto hasta su próximo turno',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '1d6', danoDirecto: true, tipoDano: 'arcano', efectos: [{nombre: 'Expuesto'}]}});
  // 🚫 Auditada (dueño, 2026-11-01; el Debuffer, el «Dispel Magic» con nombre propio: «Anulación me gusta, todo el resto va bien»): una onda que deshace
  // la magia de sus rivales en una flor de diámetro 5 en su Rango: su Ef.Esp contra la Res.Esp de cada uno; al que no resiste le saca TODOS sus estados
  // buenos mágicos (Combatiente.esEstadoMagico). Lo mágico del área (zonas, trampas, portales, invocaciones contra su invocador, el Ojo de Kicillof):
  // vtt-hexgrid/js/13 anularEn. 2 No2 y 5 SP, o cooldown 4 (lenta, arranca en cooldown). Lo mismo que el Pergamino de anulación.
  H('Anulación', 'X', '*', 'gx', 4, {detalle: 'Deshace la magia de sus rivales sobre un solo blanco dentro de su Rango: un estado bueno mágico de un rival, una invocación, una zona, una trampa mágica o un portal. Cuesta 2 No2 y 5 SP, o cooldown 4.',
    no2: 2, spCosto: 5, auditada: true, ataqueTxt: 'a un blanco en su Rango: Ef.Esp contra Res.Mt; le saca un estado mágico (elige quien la usa); o una zona entera (contra su creador), una invocación (contra su invocador) o el Ojo de Kicillof',
    duelo: {objetivo: 'area', radio: 0, alcance: 'rango', tira: 'dmgesp', contra: ['resm'], sinDodge: true, dano: false, anula: true, anulaDirigida: true, efectos: [{nombre: 'Anulación', anula: true}]}});   // 🎯 dirigida (2026-11-02, dueño: la habilidad a un blanco; el pergamino, en área)
  // 🧿 Auditada (dueño, 2026-10-25; el Debuffer, «Disipar»: «el usuario de disipar elige cuál quitar»): su PdG.Esp contra la Res.Esp de un rival en su
  // Rango; si gana, le saca UNO de sus estados buenos, el que elija quien lo usa (el GM, para un creep: js/13). No toca lo que sale solo del equipo o de
  // las pasivas. Costo como la Maldición de la coraza (propuesta de Claude).
  // 🤐 Auditada (dueño, 2026-10-25; el Debuffer, «palabra de silencio»: «más que palabra de silencio, un skill tipo el estandarte, pero al revés. Un tótem
  // de silencio… que en un área de diámetro 7 no permita utilizar ningún skill que cueste SP. Aliados no, solo a rivales, con 10 por nivel del caster»):
  // el token del Estandarte de guerra (vtt-hexgrid/js/73) con `estandarte.silencio`; a sus rivales en el aura, Combatiente.preguntaSilencio les avisa
  // (y deja seguir, como el estado Silencio). Costo y cooldown propuestos por Claude, los del Estandarte: 2 No2 y 4 SP, o cooldown 4 desde el arranque.
  H('Tótem de silencio', 'K', '*', 'x', 4, {detalle: 'Clava un tótem de silencio en una casilla libre dentro de su Rango: mientras siga en pie, sus rivales a 3 casillas o menos no pueden usar habilidades que cuestan SP. Cuesta 2 No2 y 4 SP, o cooldown 4.',
    no2: 2, spCosto: 4, auditada: true, ataqueTxt: 'clava un tótem: sus rivales a 3 casillas no pueden usar habilidades que cuestan SP hasta que lo rompan',
    disponibleAlInicio: true, estandarte: {radio: 3, silencio: true, vidaPorNivel: 10}});   // cooldown 4, pero no arranca el combate en cooldown (como el Estandarte)
  H('Disipar', 'X', '*', 'gx', 3, {detalle: 'Deshace la magia que protege a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, le saca uno de sus estados buenos, el que elija quien lo usa. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; si gana, le saca un estado bueno a elección',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: false, efectos: [{nombre: 'Disipar', disipar: true}]}});
  // 🧪 Auditada (dueño, 2026-10-25; el Debuffer, «Corroer»: «un ataque de daño ácido que rompe armadura»): su PdG.Esp contra la Evasión de un rival en su
  // Rango; si pega, 2d6 de ácido (lo frenan la Defensa especial y la resistencia al ácido) y la regla del ácido de siempre (la Carga Elemental, el Arma
  // ácida): Armadura rota 1, y una más por cada 5 de daño que entra. Daño y costo propuestos por Claude: como la Aguja del desamparo.
  H('Corroer', 'DX', 'hdpemc', 'gx', 3, {detalle: 'Le arroja ácido a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 de daño ácido y Armadura rota. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión; si pega, 2d6 ácido y Armadura rota (1, y una más cada 5 de daño que entra)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '2d6', tipoDano: 'ácido', porDano: {estado: 'Armadura rota', cada: 5, mas1: true}}});
  // 🧪 La versión bestia de Corroer (dueño, 2026-10-25: «el Escupitajo ácido puede ser el nombre para la versión no humanoide/bestia»): la misma mecánica
  // y los mismos números. Reemplaza al viejo Escupitajo ácido (a mano: «pierde 1 punto de Defensa 2 turnos»).
  H('Escupitajo ácido', 'DX', 'ba', 'xr', 3, {detalle: 'Le escupe ácido a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 de daño ácido y Armadura rota. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Evasión; si pega, 2d6 ácido y Armadura rota (1, y una más cada 5 de daño que entra)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['eva'], alcance: 'rango', dano: true, danoFormula: '2d6', tipoDano: 'ácido', porDano: {estado: 'Armadura rota', cada: 5, mas1: true}}});
  // 👁 Auditada (dueño, 2026-10-25; el Debuffer, «los sentidos», Cegar: «vamos con esa»): reemplaza a la vieja Ceguera (a mano; también sacada de `APLICA`
  // en creeps-base.js). Su PdG.Esp contra la Res.Esp; si gana, 2d4 arcano y Ceguera 1 turno (fuerte: por eso 1). Costo propuesto por Claude.
  H('Cegar', 'X', 'hdea', 'x', 3, {detalle: 'Le tira polvo o un fogonazo a los ojos a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 2d4 de daño arcano y queda con Ceguera 1 turno. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; 2d4 arcano y Ceguera 1 turno',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: true, danoFormula: '2d4', tipoDano: 'arcano', efectos: [{nombre: 'Ceguera', turnos: 1}]}});
  H('Ralentizar', 'X', 'hdea', 'x', 3, tA('El objetivo pierde 2 No2 en su próximo turno (a mano).', 2));
  // 😱 Auditada (dueño, 2026-10-25; el Debuffer, «control mental», Grito de pánico: «que sea tres casillas alrededor, y que sea daño arcano»): la onda de
  // los gritos (radio 3, a sus rivales, no a él), su PdG.Esp contra la Res.Mt de cada uno (es miedo: va contra la mente; no se esquiva); al que pierde,
  // 1d6 arcano y Miedo hasta su próximo turno (el preset). Costo propuesto por Claude: 2 No2 y 4 SP, o cooldown 3.
  // (2026-11-01, dueño: «al grito de pánico le vamos a poner de nombre grito espeluznante», y deja Pánico en lugar de Miedo; los textos viven en
  // Combatiente.GRITO_ESPELUZNANTE, que también usa la migración de los creeps guardados con el viejo).
  H(Combatiente.GRITO_ESPELUZNANTE.nombre, 'XA', '*', 'x', 3, {detalle: Combatiente.GRITO_ESPELUZNANTE.detalle,
    no2: 2, spCosto: 4, auditada: true, ataqueTxt: Combatiente.GRITO_ESPELUZNANTE.ataqueTxt,
    duelo: {objetivo: 'onda', radio: 3, tira: 'pdgmg', contra: ['resm'], dano: true, danoFormula: '1d6', tipoDano: 'arcano', efectos: [{nombre: 'Pánico'}]}});
  // 💤 Auditada (dueño, 2026-11-01: «sumar algunos ítems o circunstancias que den pánico y que den sueño»; Claude propuso «una habilidad de creep que
  // duerma, para las abejas o los hongos»): Polen somnífero. Una nube de polen en la flor de 7 casillas, con el centro en su Rango, a sus rivales: su
  // Ef.Esp contra la Res.Mt de cada uno; al que no resiste, Sueño (2 turnos; se despierta con daño). Sin daño (si no, se despertaría enseguida). No se
  // esquiva corriendo. Lenta: cooldown 4 (arranca el combate en cooldown); con SP, 2 No2 y 4 SP. Bestias y plantas.
  H('Polen somnífero', 'XKA', 'bp', 'x', 4, {detalle: 'Sacude una nube de polen en una flor de diámetro 3 con el centro dentro de su Rango: su Efecto especial contra la Resistencia mental de cada rival adentro; el que no resiste se queda dormido 2 turnos. Cuesta 2 No2 y 4 SP, o cooldown 4.',
    no2: 2, spCosto: 4, auditada: true, ataqueTxt: 'flor de 7 casillas en su Rango: su Ef.Esp contra la Res.Mt de cada rival; Sueño 2 turnos, sin daño',
    duelo: {objetivo: 'area', radio: 1, alcance: 'rango', tira: 'dmgesp', contra: ['resm'], sinDodge: true, dano: false, efectos: [{nombre: 'Sueño'}]}}, 'estados alterados');
  H('Miedo', 'XK', 'bdma', 'x', 4, tA('Si el objetivo falla Res.Mt huye de él 2 turnos (a mano).', 2));
  H('Intimidar', 'X', 'bhd', 'x', 2, tA('Una mirada amenazante: el objetivo pierde 1 de Daño 2 turnos (a mano).', 1));
  // 🔨 Auditadas (dueño, 2026-10-21; choque pesado, «partir la armadura»): la común y la fuerte, cada una con su versión de bestia.
  // 🤺 Auditada (dueño, 2026-10-21; choque pesado, «desarmar»): Flash en el paso del Bloqueo (atacando o defendiendo). 3 SP (6 en turno ajeno) o
  // cooldown 3. Desde el 2026-10-22 (dueño): no se declara en el turno; se elige en el Bloqueo que sigue a un Parry ganado; defendiendo, solo si
  // paró con el arma, no con el escudo. Le puede sacar al otro un arma o un escudo. Una bestia también desarma (lo natural no se le cae). Se elige
  // adentro del paso 3 del duelo (comun/duelo.js, vtt-hexgrid/js/62).
  H('Desarmar', 'K', '*', 'mt', 3, {detalle: '⚡ Flash. Cuando un Parry gana, en el paso del Bloqueo, le saca al otro lo que tiene en la mano (un arma o un escudo), que sale volando 2 casillas y queda en el piso. Cuesta 3 SP, o cooldown 3.',
    no2: 0, spCosto: 3, auditada: true, desarmar: true, ataqueTxt: 'en el Bloqueo: si gana, el otro pierde lo que tiene en la mano (vuela 2 casillas)'});
  H('Romper armadura', 'DX', 'hdc', 'mt', 3, aA(`Un golpe a las juntas: un ataque con su arma que, si pega, deja Armadura rota 1. ${AR_NOTA}`,
    {}, 'un ataque con su arma; si pega, Armadura rota 1', 2, AR(1)));
  H('Arrancar la coraza', 'DX', 'b', 'mt', 3, aA(`Clava garras o colmillos en la armadura y tira: un ataque con su arma que, si pega, deja Armadura rota 1. ${AR_NOTA}`,
    {}, 'un ataque con su arma; si pega, Armadura rota 1', 2, AR(1)));
  // (2026-11-05, dueño: «al Golpe demoledor le vamos a poner 3 turnos y arranca el combate esperando»; el SP queda en 4)
  H('Golpe demoledor', 'DX', 'hdc', 'mt', 3, {...aA(`Un golpe con todo el peso: un ataque con su arma con +1 dado de su arma que, si pega, deja Armadura rota doble (2 acumulaciones). ${AR_NOTA}`,
    {dados: 1}, 'un ataque con su arma con +1 dado; si pega, Armadura rota doble', 4, AR(2)), arrancaEnCooldown: true});
  H('Mandíbula trituradora', 'DX', 'b', 'mt', 4, aA(`Muerde y tritura la armadura: un ataque con su arma con +1 dado de su arma que, si pega, deja Armadura rota doble (2 acumulaciones). ${AR_NOTA}`,
    {dados: 1}, 'un ataque con su arma con +1 dado; si pega, Armadura rota doble', 4, AR(2)));
  H('Veneno', 'X', 'bpdh', 'x', 3, tA('Envenena al objetivo: pierde 1d4 de vida por turno 3 turnos (a mano).', 2));
  H('Pudrición', 'X', 'pm', 'x', 4, tA('El objetivo queda podrido: −2 de Defensa y −1 de Daño 3 turnos (a mano).', 2));
  // 😵 Auditada (dueño, 2026-10-21; el Debuffer, control mental): su PdG.Esp contra la Res.Mt de un rival en su Rango; si gana, Confusión 1 turno (el mapa la
  // tira: js/20). 2 No2 y 3 SP, o cooldown 4.
  // 🔥❄⚡🧪☠☀🌑 Auditada (dueño, 2026-10-21, el Support, «arma elemental»; 2026-10-31: las cinco de antes —Arma ígnea, helada, eléctrica, ácida y
  // venenosa, una por elemento— pasan a ser UNA sola que elige el elemento al usarla, con +1d6 y dos elementos más, luz y siniestro). 2 No2 y 2 SP,
  // o cooldown 3. Sirve igual con armas naturales. Sin elegir (si algo la lanza sin preguntar), la de fuego.
  // 🎰 (2026-11-01, dueño: «un precio un poquito más barato en SP que te haga elegir el elemento al azar, con el rodillo… y 1 SP más para elegir»):
  // al azar 2 No2 y 1 SP (o cooldown 3); eligiendo, 1 SP más (o cooldown 4) — `azarElegir`, Combatiente.AZAR_ELEGIR.
  H('Arma elemental', 'B', '*', 'a', 3, {detalle: Combatiente.ARMA_ELEMENTAL.detalle, azarElegir: {...Combatiente.AZAR_ELEGIR},
    no2: 2, spCosto: 1, auditada: true, cuentaComoAtaque: true, ataqueTxt: Combatiente.ARMA_ELEMENTAL.ataqueTxt,
    duelo: duAE(ARMAS_ELEM[0].estado), variantes: Combatiente.armaElementalVariantes()});
  // 🛡 Auditada (dueño, 2026-11-06, el Piromante nivel 4: «Escudo de fuego… lo invoca sobre un aliado o sobre un rival… lo rodea de un círculo de fuego
  // que hace daño a quien ocupe ese casillero»; «que lo siga»; y en paralelo con el Arma elemental): al azar 2 No2 y 4 SP (o cooldown 3); eligiendo el
  // elemento, 1 SP más (o cooldown 4) — `azarElegir`. El anillo lo resuelve el mapa (vtt-hexgrid/js/106-escudo-elemental.js).
  H('Escudo elemental', 'B', '*', 'ga', 3, {detalle: Combatiente.ESCUDO_ELEMENTAL.detalle, azarElegir: {...Combatiente.AZAR_ELEGIR},
    no2: 2, spCosto: 4, auditada: true, cuentaComoAtaque: true, ataqueTxt: Combatiente.ESCUDO_ELEMENTAL.ataqueTxt,
    duelo: Combatiente.escudoElementalDuelo(Combatiente.ESCUDOS_ELEMENTALES[0].estado), variantes: Combatiente.escudoElementalVariantes()}, 'aliados,un enemigo');
  // 🧿 Auditada (dueño, 2026-10-21; el Debuffer, «maleficios»): el Enyetar de los personajes, para creeps, con Flash (en turno ajeno, el doble) y el botón
  // 🧿 del GM (vtt-hexgrid/js/60). Los números, los del Enyetar: 5 SP (sin No2) o cooldown 3.
  H('Mal de ojo', 'X', '*', 'gx', 3, {detalle: '⚡ Flash. Después de que un personaje a la vista y dentro de su Rango tira, le echa el mal de ojo: vuelve a hacer esa tirada, se queda con la más baja y el duelo se vuelve a resolver. Cuesta 5 SP, o cooldown 3.',
    no2: 0, spCosto: 5, auditada: true, malDeOjo: true, ataqueTxt: 'el personaje repite esa tirada y se queda con la peor',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: false, efectos: [{nombre: 'Mal de ojo', polaridad: 'debuff'}]}});
  H('Confusión', 'XK', '*', 'gx', 4, {detalle: 'Le enreda la mente a un rival dentro de su Rango: su PdG especial contra la Resistencia mental; si gana, queda Confundido 1 turno. Cuesta 2 No2 y 3 SP, o cooldown 4.',
    no2: 2, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Mt del objetivo; si gana, Confusión 1 turno',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resm'], alcance: 'rango', dano: false, efectos: [{nombre: 'Confusión', turnos: 1}]}});
  H('Susurros', 'X', 'ma', 'gx', 3, tA('Voces en su cabeza: el objetivo pierde 2 de Res.Mt 3 turnos (a mano).', 2));
  H('Drenar energía', 'X', 'ma', 'x', 4, tA('El objetivo pierde 2 No2 en su próximo turno y el creep gana 1 (a mano).', 2));
  H('Marca de presa', 'X', 'b', 'ex', 3, tA('Marca al objetivo: recibe +2 de daño de los ataques del creep 3 turnos (a mano).', 2));
  H('Desarmar', 'XK', 'hd', 'mx', 4, tA('Golpea la mano del objetivo: suelta el arma y tarda 1 No2 en recogerla (a mano).', 2));
  H('Hacer tropezar', 'XK', '*', 'ex', 2, tA('Le mete el pie: el objetivo cae al piso si falla Agilidad (a mano).', 1));
  // 🕸 Las redes (dueño, 2026-10-21: «las redes sí me interesan… alguna criatura puede escupir una red»): como la Red Nerubian, desde el creep.
  H('Tela de araña', 'XK', 'b', 'x', 4, {detalle: 'Escupe tela pegajosa a un rival dentro de su Rango: su PdG contra la Evasión; si gana, el objetivo queda Inmovilizado hasta 3 turnos. Cuesta 2 No2 y 3 SP, o cooldown 4.', no2: 2, auditada: true, spCosto: 3, ataqueTxt: 'su Probabilidad de Golpe contra la Evasión; si gana, Inmovilizado (se suelta con Fuerza al empezar su turno)', duelo: {objetivo: 'enemigo', tira: 'pdg', contra: ['eva'], alcance: 'rango', dano: false, efectos: [{nombre: 'Inmovilizado', turnos: 3, soltar: {stat: 'fue', etq: 'Fuerza', difStat: 'dmgesp', no2: 1, alEmpezar: true, ayuda: true, visual: 'telarana'}}]}});
  H('Nube de esporas', 'XA', 'p', 'x', 4, tA('Suelta esporas en flor de diámetro 3 (7 casillas): quienes las respiran pierden 1 de Daño 2 turnos (a mano).', 2));
  H('Rugido aturdidor', 'XK', 'b', 'x', 4, tA('Un rugido ensordecedor: los adyacentes quedan Pajaritos hasta el final de su turno (a mano).', 3));
  H('Hechizo de lentitud', 'X', 'dega', 'gx', 3, tA('Los pies del objetivo pesan: pierde 1 No2 por turno 2 turnos (a mano).', 2));
  H('Quemadura', 'X', 'e', 'gx', 3, tA('El objetivo arde: pierde 1d4 de vida por turno 2 turnos (a mano).', 2));
  H('Escarcha', 'X', 'e', 'gx', 3, tA('Congela las piernas del objetivo: −2 No2 su próximo turno (a mano).', 2));
  H('Oxidar', 'X', 'ca', 'x', 3, tA('Un chorro corrosivo: el arma del objetivo hace −2 de daño 3 turnos (a mano).', 2));
  H('Desmoralizar', 'X', 'hdm', 'x', 3, tA('Palabras crueles: el objetivo pierde 2 de Res.Mt y 1 de Daño 2 turnos (a mano).', 2));
  H('Contagio', 'X', 'bm', 'x', 5, tA('Una enfermedad sucia: el objetivo pierde 1 de Con mientras dure el combate (a mano).', 3));
  H('Robar suerte', 'X', 'am', 'x', 4, tA('El objetivo repite su próxima tirada exitosa y toma la peor (a mano).', 2));

  /* ================= CONTROL / MOVILIDAD ================= */
  H('Cargar', 'M', 'b', 'me', 2, tA('Corre hacia un enemigo hasta 3 casilleros en línea recta (a mano).', 1));
  // (El «Salto» viejo, solo de movimiento y a mano, lo reemplaza el Salto auditado: 2026-10-21.)
  H('Retirada táctica', 'M', 'hd', 'r', 3, tA('Se aleja 2 casilleros sin provocar (a mano).', 1));
  H('Teletransporte corto', 'M', 'ega', 'g', 4, tA('Aparece en un casillero libre a 3 casilleros de distancia (a mano).', 2));
  H('Volar en picada', 'DM', 'b', 'e', 4, zO('Cae desde arriba sobre el objetivo (a mano el movimiento).', 3, 'M'));
  // 🕳 Excavar (dueño, 2026-10-27, el Goblin tunelero de El origen: «el fin de enterrarse, que sea el mismo skill con golpes desde abajo, que sea solo todo un
  // solo skill»; «la habilidad le vamos a poner excavar»): junta la vieja Excavar y la Puñalada desde abajo de El origen. Con el mismo botón: arriba, se mete
  // en la tierra (`excavarNo2`, sin cooldown); abajo, sale en su casilla y apuñala a un rival pegado (lo de un ataque, el cooldown arranca ahí; dueño, 2026-10-28: «que salga en la ubicación
  // que está, no hasta 4 casillas; si está adyacente a un rival, puede atacarle con el skill»). La estela del túnel: vtt-hexgrid/js/46.
  // (dueño, 2026-12-10, probando el Topo excavador: «puede que esté un poco fuerte… le quitaría el +d6 y además le pondría CD3»; «prefiero que lo cambies
  // para el skill excavar general»): sin el +1d6 al salir y cooldown 3 (antes 2).
  // (dueño, 2026-12-11: «tiene cooldown 1, pero el cooldown se activa al salir de excavar… no podés volver a entrar hasta el turno siguiente»): cooldown 1
  // tal cual (`cdExacto`, sin el +1 de los creeps), que arranca al salir atacando o con ⬆ Salir, también en modo SP (vtt-hexgrid/js/46, excavarEsperaAlSalir).
  /* 🧩 Excavar por piezas (dueño, 2026-12-11: «que excavar sea una habilidad modular… a la cual se le puede agregar el temblor o se le puede agregar el
     golpe desde abajo»; «al golpe bajo tierra le vamos a dejar 3 de cooldown, tal cual»; «al temblor desde abajo… cooldown 3 y costo de SP 2»). La base
     mete y saca al token (cooldown 1 al salir); cada pieza es una habilidad aparte con su costo y su cooldown (`piezaDe: 'Excavar'`), que la tarjeta de
     Excavar muestra adentro (comun/creep-botonera.js). Las guardadas antes (todo junto) se parten solas (comun/creep-calculo.js, `excavarPartido`). */
  H('Excavar', 'DM', 'hd', 'e', 1, {detalle: 'Se mete en la tierra: abajo nadie lo puede elegir de objetivo. Con el mismo botón (o con ⬆ Salir) sale en su casilla. Meterse cuesta 1 No2 (en modo SP, 1 SP); salir no cuesta nada. Al salir arranca un cooldown 1: no se puede volver a meter hasta su próximo turno.',
    no2: 1, auditada: true, cdExacto: true, excavar: true, excavarNo2: 1, excavarSp: 1, spCosto: 1, ataqueTxt: 'arriba: se mete bajo tierra (1 No2 y 1 SP); abajo: sale en su casilla, sin costo',
    reglas: 'Meterse no tiene cooldown: en su casilla queda el montículo.\nMientras está abajo no le llega un área, un salto eléctrico ni un ataque de oportunidad; si está dentro de una zona, sale un cartel para resolverlo a mano. Se puede mover por abajo y deja una estela de tierra removida que ven todos, hasta que empieza su próximo turno: cruzar la estela o el montículo cuesta 2 No2, y nadie puede quedarse parado encima del montículo.\nEl cooldown 1 arranca al salir, de cualquier forma (también en modo SP): recién en su próximo turno se puede volver a meter.\nSe le pueden sumar piezas: Golpe subterráneo y Temblor subterráneo.',
    duelo: {objetivo: 'uno mismo', tira: '', contra: [], efectos: []}});
  H('Golpe subterráneo', 'DM', 'hd', 'e', 3, {...aA('Pieza de Excavar. Al salir del pozo le pega a un rival pegado con +2 a la Probabilidad de Golpe, sin Parry ni bloqueo: desde abajo (sale y golpea) o recién salido, antes de moverse. Cuesta lo de un ataque y 2 SP, o cooldown 3; si sale sin golpear, este cooldown no arranca.',
    {}, 'sale (o recién salió) y le pega a un rival pegado con +2 PdG, sin Parry ni bloqueo; Rengo (crítico: Rengo 2 y Lisiado 1)', 2,
    [{nombre: 'Rengo', turnos: 1}], {critico: {efectos: [{nombre: 'Rengo', turnos: 2}, {nombre: 'Lisiado', turnos: 1}]}}), emerger: {pdg: 2}, cdExacto: true, piezaDe: 'Excavar',   // (dueño, 2026-12-15: «bajalo a +2 y sin el crítico frecuente»; antes +3 y Crítico frecuente +1)
    reglas: 'Solo al salir del pozo: si después de salir se mueve, lo pierde.\nEl golpe se puede esquivar, pero no parrear ni bloquear con escudo.\nSi pega, Rengo 1 turno (con un golpe crítico, Rengo 2 turnos y Lisiado 1).'});
  H('Temblor subterráneo', 'DAK', 'hd', 'mt', 3, {detalle: '⚡ Flash. Pieza de Excavar. Desde abajo de la tierra sacude el suelo: su Fuerza contra cada rival pegado al montículo; al que no se salva lo deja Sentado, sin daño. Después tira un d10: con 1 a 4 el temblor lo saca del pozo (sin el bono del golpe). Cuesta 2 SP, o cooldown 3.',
    no2: 0, spCosto: 2, flash: true, auditada: true, cdExacto: true, piezaDe: 'Excavar', temblorAbajo: true,   // (dueño, 2026-12-11: «puede ir con Flash»; «si tiene flash nunca cuesta nitros, por regla general»: sin No2)
    ataqueTxt: 'Flash, desde abajo: onda alrededor; su Fuerza contra la Res.CC o la Evasión de cada rival pegado; Sentado, sin daño; d10: con 1 a 4 sale',
    reglas: 'Solo desde abajo de la tierra.\nCada rival elige cómo defenderse: con su Resistencia al control (si gana, no le pasa nada) o con su Evasión (si gana, se aleja con el dodge roll).\nSi el temblor lo saca, arranca el cooldown 1 de Excavar y sigue su turno normal, pero sin el bono del Golpe subterráneo.',
    duelo: {objetivo: 'onda', radio: 1, tira: 'fue', contra: ['rescc', 'eva'], dodgeConEva: true, dano: false, efectos: [{nombre: 'Sentado', detalle: 'El temblor lo tira al piso: queda Sentado.'}]}});
  H('Trepar', 'M', 'bp', 'e', 2, tA('Sube por una pared o un árbol sin costo extra (a mano).', 1));
  // Trampa de verdad (2026-09-24): deja una trampa oculta al lado del token y quien la pisa queda Inmovilizado (APLICA en creeps-base.js).
  H('Trampa de raíces', 'K', 'p', 'x', 4, tS('Deja una trampa de raíces en una casilla adyacente: quien la pise queda Inmovilizado 1 turno.', 2), 'trampas');
  // 🕸 Las redes (dueño, 2026-10-21: «las redes sí me interesan… alguna criatura puede escupir una red»): como la Red Nerubian, desde el creep.
  H('Red', 'K', 'hd', 'x', 4, {detalle: 'Lanza una red a un rival dentro de su Rango: su PdG contra la Evasión; si gana, el objetivo queda Inmovilizado hasta 3 turnos. Cuesta 2 No2 y 3 SP, o cooldown 4.', no2: 2, auditada: true, spCosto: 3, ataqueTxt: 'su Probabilidad de Golpe contra la Evasión; si gana, Inmovilizado (se suelta con Fuerza al empezar su turno)', duelo: {objetivo: 'enemigo', tira: 'pdg', contra: ['eva'], alcance: 'rango', dano: false, efectos: [{nombre: 'Inmovilizado', turnos: 3, soltar: {stat: 'fue', etq: 'Fuerza', difStat: 'des', no2: 1, alEmpezar: true, ayuda: true, visual: 'red'}}]}});
  H('Congelar', 'K', 'e', 'gx', 5, tA('Encierra al objetivo en hielo: pierde su próximo turno si falla Res.Mt (a mano).', 3));
  H('Aturdir', 'K', 'hdb', 'mx', 5, tA('Golpe en la sien: el objetivo queda Stun 1 turno si falla Res.Mt (a mano). (La versión automatizada es «Golpe en la sien».)', 3));
  // 🔨 Golpe en la sien (dueño, 2026-11-10: «golpe en la sien me gusta», para el Martillero nv4 en lugar de Golpe brutal —«apostar al crítico con el martillo
  // es una mala inversión»—): la versión automatizada de «Aturdir» (que queda, a mano, para los creeps viejos que la tienen). Un ataque con su arma; si pega,
  // su Fuerza contra la Res.CC del golpeado: si pierde, Stun 1 turno (el jefe es inmune al Stun: Protección de jefe). Lo resuelve el mapa (vtt-hexgrid/js/78).
  H('Golpe en la sien', 'DK', '*', 'mt', 4, aA('Un golpe seco a la cabeza: un ataque con su arma; si pega, su Fuerza contra la Res.CC del golpeado, y si no le llega queda con Stun 1 turno. Cuesta lo de un ataque y 3 SP, o cooldown 4.',
    {}, 'va al duelo como un ataque; si pega, se abre en el cuadro del duelo de siempre su Fuerza contra la Res.CC del golpeado (cada uno tira con su botón): si no llega, Stun 1 turno', 3, [], {sien: true}));
  // 💨 Hit and run (dueño, 2026-10-21, «picar y alejarse»; el choque liviano, una sola para bestias y humanoides): pega y se aleja hasta 2 casilleros,
  // gratis (sin No2) y sin oportunidad.
  H('Hit and run', 'DM', '*', 'e', 3, aA('Pica y se aleja: un ataque con su arma; pegue o no, después se aleja hasta 2 casilleros, gratis (sin No2) y sin dar ataque de oportunidad. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; después, el cartel para alejarse hasta 2 casilleros gratis y sin ataque de oportunidad', 2, [], {alejarse: 2}));
  // 🗡 Auditada (dueño, 2026-10-26; Choque liviano, «apuestas», el Degollar del Asalto: «vamos con Degollar»): un ataque con su arma con +4 PdG, +7 al
  // daño, Crítico frecuente +1 y potente +1; pegue o no, termina su turno y pasa al final del orden (`terminaTurno`, vtt-hexgrid/js/04) y queda Expuesto
  // hasta su próximo turno (el `efecto` sobre sí, al usarla). Costo de Claude: el ataque y 4 SP, o cooldown 4.
  // ✔ Crítico potente revisado (dueño, 2026-11-05: «La revisión de crítico potente en skills. Sugerencias me parecen bien»): Potente +1 → +3.
  H('Degollar', 'D', 'hd', 'e', 4, {...aA('Un tajo devastador: un ataque con su arma con +4 a la Probabilidad de Golpe, +7 al daño, Crítico frecuente +1 y Crítico potente +3; después termina su turno y queda Expuesto. Cuesta lo de un ataque y 4 SP, o cooldown 4.',
    {pdg: 4, fijo: 7, critBono: 1, critpotBono: 3}, 'va al duelo como un ataque con +4 PdG, +7 al daño y Crítico frecuente +1 y potente +3; termina su turno, pasa al final del orden y queda Expuesto', 4, [], {terminaTurno: true}),
    efecto: {nombre: 'Expuesto', turnos: 1, polaridad: 'debuff'}});
  // 💨 Auditada (dueño, 2026-10-26; Choque liviano, el Dash del Asalto: «el costo de nitros de ataque solo se cobra si el dash incluye un ataque… +2 al daño
  // al golpe… que atraviese un solo objetivo… si el ataque del dash es parreado o bloqueado con éxito, se interrumpe el movimiento: se queda en el casillero
  // anterior al objetivo»; el mismo día: «el parry se tira de manera defensiva… cambiarle el +2 al daño por un +2 a la probabilidad de golpe… y +1 al bloqueo»): el
  // camino y el golpe los hace el mapa (`dash`, vtt-hexgrid/js/76); el golpe, +2 PdG y +1 a la Fuerza del golpe (contra el Bloqueo). 1 No2 (+ lo de un ataque si
  // le pega a alguien) y 3 SP, o cooldown 3.
  H('Dash', 'DM', 'hd', 'e', 3, {detalle: 'Avanza 3 casillas en línea recta, gratis y sin dar ataques de oportunidad, y puede atravesar a un rival pegándole al pasar. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'avanza 3 en línea recta; atraviesa a un rival y le pega con +2 PdG y +1 a la Fuerza del golpe, y sigue una casilla más (si lo para, se queda antes)',
    dash: {casillas: 3},
    duelo: {modo: 'arma', objetivo: 'enemigo', x: 'nitros', arma: {pdg: 2, dados: 0, fijo: 0, fuerza: 1}, efectos: []}});
  // 🤺 Auditada (dueño, 2026-10-26; Choque liviano, «finta»: la propuesta de Claude, «y además ponerle +1 al crítico frecuente y +1 al potente»): un ataque
  // con su arma con +2 al daño, Crítico frecuente +1 y potente +1, que no se puede parar (`sinParry`: ni Parry ni, por eso, Bloqueo; solo esquivar). Para
  // humanoides. Costo de Claude: el ataque y 2 SP, o cooldown 2.
  // ✔ Crítico potente revisado (dueño, 2026-11-05: «La revisión de crítico potente en skills. Sugerencias me parecen bien»): Potente +1 → +3.
  // 🤺 Sin los bonos de crítico desde el 2026-11-09 (dueño: se pisaba con el Ojo de asesino): la Finta es el golpe contra el que ataja bien; el Ojo de
  // asesino, el que busca el crítico.
  H('Finta', 'D', 'hd', 'e', 2, aA('Amaga para un lado y pega por el otro: un ataque con su arma con +2 a la Probabilidad de Golpe y +1 al daño que no se puede parar con Parry. Cuesta lo de un ataque y 2 SP, o cooldown 2.',
    {pdg: 2, fijo: 1, sinParry: true}, 'va al duelo como un ataque con +2 PdG y +1 al daño, que no se puede parar', 2, []));   // (dueño, 2026-11-09: «+2 a la pdg, +1 al daño»)
  // 👁 Auditada (dueño, 2026-10-26; Choque liviano, «buscar el crítico», el Ojo de asesino del Asalto: «al del creep le sumaría lo mismo que al del asalto»;
  // «no es un estado… es algo que se le suma a un ataque»): un ataque con su arma con +1 PdG, +2 al daño, Crítico frecuente +1 y potente +1. Costo el de la
  // clase: el ataque y 2 SP, o cooldown 2.
  // ✔ Crítico potente revisado (dueño, 2026-11-05: «La revisión de crítico potente en skills. Sugerencias me parecen bien»): Potente +1 → +3.
  // (dueño, 2026-12-11: «es bastante fuerte… les vamos a subir a 3 SP… y le vamos a poner 3 de cooldown»: 3 SP y cooldown 3 en el juego.)
  H('Ojo de asesino', 'D', '*', 'e', 2, aA('Fija la mirada en el punto débil y pega: un ataque con su arma con +1 a la Probabilidad de Golpe, +2 al daño, Crítico frecuente +1 y Crítico potente +3. Cuesta lo de un ataque y 3 SP, o cooldown 2.',
    {pdg: 1, fijo: 2, critBono: 1, critpotBono: 3}, 'va al duelo como un ataque con +1 PdG, +2 al daño y Crítico frecuente +1 y potente +3', 3, []));
  // 💨 Auditada (dueño, 2026-10-26; Choque liviano, «desaparecer en la pelea»: «me gusta mucho al punto de que la pondría en la clase también. Que se mueva
  // hasta 3 casillas gratis»; «3 SP y 3 nitros»): la niebla a sus pies (diámetro 3, 1 turno), Sigilo aunque lo vean y hasta 3 casillas gratis sin
  // oportunidad (vtt-hexgrid/js/57 bombaDeHumo). Cooldown 3.
  H('Bomba de humo', 'M', 'hd', 'e', 3, {detalle: 'Revienta una bomba de humo a sus pies: una nube de 7 casillas que tapa la vista, entra en Sigilo y se mueve hasta 3 casillas gratis. Cuesta 3 No2 y 3 SP, o cooldown 3.',
    no2: 3, spCosto: 3, auditada: true, ataqueTxt: 'humo de diámetro 3 a sus pies (1 turno), Sigilo y hasta 3 casillas gratis sin oportunidad', bombaHumo: {radio: 1, turnos: 1, mover: 3}}, 'sigilo,niebla y visión');
  // 🫳 Auditada (dueño, 2026-11-03; Choque liviano, «robar»; la de El origen —el Ladrón y los Ladronzuelos del monte—): pegado al objetivo, su Sigilo
  // contra la Percepción; +2 si viene en sigilo y +2 por la espalda (se suman) (vtt-hexgrid/js/47 roboBono); en sigilo, en secreto. Una unidad al azar del cinturón;
  // vacío, 1d6 × su nivel de oro (dueño: «si el cinturón está vacío, se lleva oro, 1d6 por nivel»). La huida paga el movimiento, sin oportunidad
  // (dueño: «la huida no es gratis, pero no tiene ataque de oportunidad»). Lenta: 2 No2 y 3 SP, o cooldown 3 que arranca activo (como en El origen).
  // 💰 (dueño, 2026-12-04): «solo le roba el consumible del cinturón al azar y un poquito de oro: un dado de 12 por nivel del creep» (js/47 roboCreepAPj).
  H('Bolsillo ajeno', 'X', 'hd', 'ex', 3, {detalle: 'Le mete la mano en el cinturón a un rival pegado: su Sigilo contra la Percepción del rival; si gana, se lleva una unidad al azar del cinturón y 1d12 × su nivel de oro, y se aleja hasta 3 casilleros. Cuesta 2 No2 y 3 SP, o cooldown 3.',
    no2: 2, spCosto: 3, arrancaEnCooldown: true, auditada: true, ataqueTxt: 'pegado: su Sigilo contra la Percepción; una unidad al azar del cinturón y 1d12 × nivel de oro, y se aleja 3 casilleros sin oportunidad',
    duelo: {objetivo: 'enemigo', tira: 'sigilo', contra: ['percepcion'], alcance: 'fijo', alcanceN: 1, dano: false, efectos: [{nombre: 'Robo'}]}}, 'botín,sigilo');
  // 😤 Auditada (dueño, 2026-10-26; Choque liviano, «golpe desesperado», apuestas ✦): un ataque con su arma que crece cuanto menos vida le queda (vtt-hexgrid/js/69):
  // con más de la mitad, +1 a los dos críticos y +1 al daño; con la mitad o menos, +2, +2 y +3; con un cuarto o menos, además +2 PdG. Lo de un ataque y 3 SP,
  // o cooldown 2.
  // ✔ Crítico potente revisado (dueño, 2026-11-05: «La revisión de crítico potente en skills. Sugerencias me parecen bien»): el potente al doble (+2 / +4).
  H('Golpe desesperado', 'D', '*', 'e', 2, aA('Un golpe con lo que le queda: un ataque con su arma que pega más cuanto menos vida tiene. Cuesta lo de un ataque y 3 SP, o cooldown 2.',
    {}, 'va al duelo como un ataque; según su vida, frecuente/potente/daño +1/+2/+1, +2/+4/+3 o, con un cuarto o menos, además +2 PdG', 3, [], {desesperado: true}));
  // 🦘 El Salto (dueño, 2026-10-21): salta hasta 3 casilleros (por encima de hasta 2) y cae al lado del objetivo, sin No2 ni ataque de oportunidad.
  // (2026-11-08, dueño: el texto al día — cae en cualquier casilla libre a 3 o menos y pregunta «¿Atacar?»; «si elige no atacar, igual se le cobra un nitro»)
  H('Salto', 'DM', '*', 'e', 3, aA('Salta hasta 3 casillas por encima de lo que haya y, al caer, puede atacar con +1 a la Probabilidad de Golpe y Crítico frecuente +1. Sirve para entrar y para salir. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {pdg: 1, critBono: 1}, 'elige dónde caer (cualquier casilla libre a 3 o menos, el mapa) y pregunta «¿Atacar?»: sí, va al duelo como un ataque con +1 PdG y Crítico frecuente +1 contra un rival pegado; no, solo salta y paga 1 No2', 2, [], {salto: 3}));
  H('Salto aplastante', 'DMK', '*', 'mt', 4, {...aA('Salta hasta 3 casillas y cae con todo el peso: los rivales pegados quedan Sentados si no resisten, y después puede atacar con +2 al daño. Cuesta lo de un ataque y 3 SP, o cooldown 4.',
    {fijo: 2}, 'elige dónde caer (el mapa); los de al lado tiran Res.CC contra su Fuerza o quedan Sentados (en el cuadro del duelo de siempre, un rival por vez; su Fuerza, una sola vez para todos); «¿Atacar?»: sí, va al duelo como un ataque con +2 al daño; no, paga 1 No2', 3,
    [], {salto: 3, aplasta: true}), disponibleAlInicio: true});   // cooldown 4, pero arranca el combate disponible (dueño, 2026-11-09: «que tenga cooldown 4, pero que empiece disponible»)
  // 👁 Vigilancia (dueño, 2026-10-21; el rango, una sola para bestias y humanoides): 1 No2 y 2 SP (o cooldown 3); es su ataque del turno. Hasta su próximo turno,
  // el primer rival que se mueva dentro del alcance de su arma, a la vista y con línea de tiro, recibe un disparo (vtt-hexgrid/js/58).
  H('Vigilancia', 'BK', '*', 'r', 3, {detalle: 'Se queda atento con el arma lista: hasta su próximo turno, al primer rival que se mueva dentro del alcance de su arma lo frena con un disparo con +2 a la Probabilidad de Golpe. Cuesta 1 No2 y 2 SP, o cooldown 3.',
    no2: 1, spCosto: 2, auditada: true, efecto: {nombre: 'Vigilancia'}, anuncio: '{nombre} se pone en vigilancia.'});
  // 🛡 Aguante (dueño, 2026-10-21; uno solo para bestias y humanoides): 1 No2 y 1 SP (o cooldown 3); +2 Defensa y +2 Defensa especial hasta su próximo
  // turno; su próximo ataque suma +1 dado del Tipo de su arma por cada golpe que recibió (1 SP por dado; en modo cooldown, +1 turno de cooldown por dado).
  H('Aguante', 'BT', '*', 'mt', 3, {detalle: 'Se planta y se la banca: +2 a la Defensa y +2 a la Defensa especial hasta su próximo turno, y cada golpe que recibe se suma a su próximo ataque. Cuesta 1 No2 y 1 SP, o cooldown 3.',
    no2: 1, spCosto: 1, auditada: true, efecto: {nombre: 'Aguante', mods: {def: 2, armadmg: 2}}, anuncio: '{nombre} se pone en modo aguante.'});
  // 🤼 Los agarres de las bestias (dueño, 2026-10-21: «con y sin daño»): como el Mordisco feroz (vtt-hexgrid/js/54), con «Agarrado».
  H('Agarrón', 'K', 'bpc', 'mt', 3, {detalle: 'Agarra al objetivo sin lastimarlo: su PdG contra la Evasión; si gana, queda Agarrado. Cuesta 2 No2 y 2 SP, o cooldown 3.', no2: 2, auditada: true, spCosto: 2, ataqueTxt: 'su Probabilidad de Golpe contra la Evasión; si gana, Agarrado (se suelta con Fuerza contra su Fuerza)', duelo: {objetivo: 'enemigo', tira: 'pdg', contra: ['eva'], alcance: 1, dano: false, efectos: [{nombre: 'Agarrado', soltar: {stat: 'fue', etq: 'Fuerza', difStat: 'fue', no2: 0, alEmpezar: true}}]}});
  H('Abrazo aplastante', 'DK', 'b', 'mt', 3, aA('Lo atrapa entre los brazos y aprieta: un ataque con su arma; si pega, queda Agarrado. Cuesta lo de un ataque y 3 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; si pega, deja Agarrado (se suelta con Fuerza contra su Fuerza; si no, la bestia le vuelve a tirar el daño en el cuadro del duelo)', 3,
    [{nombre: 'Agarrado', soltar: {stat: 'fue', etq: 'Fuerza', difStat: 'fue', no2: 0, alEmpezar: true, danoFalla: 'golpe'}}]));
  H('Empujón', 'K', '*', 'mt', 2, tA('Empuja al objetivo un casillero (a mano).', 1));
  // (Arrastrar, la vieja a mano: la reemplaza la de la tanda del Choque pesado, 2026-10-27.)
  H('Onda de choque', 'AK', 'ce', 'g', 5, zO('Una onda que empuja a los adyacentes un casillero (a mano).', 4, 'M'));
  H('Grito atronador', 'AK', 'bd', 'x', 5, zO('Un grito que aturde a los adyacentes: pierden 1 No2 (a mano).', 3, 'L'));
  H('Pared de fuego', 'KA', 'e', 'g', 5, tA('Crea una línea de fuego de 3 casilleros que quema a quien la cruce (a mano).', 3));
  H('Terreno difícil', 'K', 'pe', 'x', 4, tA('Convierte una flor de diámetro 3 (7 casillas) en terreno que cuesta doble moverse (a mano).', 2));
  H('Silenciar', 'K', 'ha', 'gx', 4, tA('El objetivo no puede usar habilidades 1 turno si falla Res.Mt (a mano).', 3));
  H('Hipnosis', 'K', 'ma', 'gx', 5, tA('El objetivo queda con la mirada perdida y no se mueve 1 turno si falla Res.Mt (a mano).', 3));

  /* ================= INVOCACIÓN ================= */
  // 🐀 Chillido (2026-10-30, dueño, la Rata de galería de El origen: «el chillido es una vez por combate, pero la rata que viene sí tiene chillido
  // también… con la vida llena»): la «Plaga en la galería» con 1 rata. Con la mitad de la vida o menos (con más, avisa y deja igual: «con la
  // posibilidad de ejecutarlo igual en caso de que los maten muy rápido»); la que llega es una copia recién llegada que también chilla
  // (`refuerzos.propagan`, vtt-hexgrid/js/31); cada una, una vez por combate (`unaVez`, se libera con Finalizar combate).
  H('Chillido', 'I', 'b', 'ea', 0, {detalle: 'Mal herida, chilla y llama a otra: aparece una más donde el GM elija, con la vida llena. Una vez por combate. Cuesta 2 No2.',
    no2: 2, spCosto: 0, auditada: true, unaVez: true, soloVidaHasta: 50, refuerzos: {cant: 1, propagan: true},
    ataqueTxt: 'el GM elige en el mapa dónde aparece la copia (vida llena, sin estados, con el Chillido); entra al orden de turnos con su propia tirada de iniciativa y mareada hasta que empiece el próximo turno de quien chilló; una vez por combate'}, 'refuerzos');
  H('Llamar a la manada', 'I', 'b', 'a', 5, tA('Entran 2 bestias más de nivel bajo al combate (a mano).', 3));
  H('Pedir refuerzos', 'I', 'hd', 'a', 6, tA('Llegan 2 aliados de nivel bajo al combate (a mano).', 3));
  H('Levantar muertos', 'I', 'm', 'g', 6, tA('Levanta un esqueleto de nivel bajo que pelea 3 turnos (a mano).', 3));
  H('Enjambre', 'I', 'b', 'x', 4, tA('Un enjambre de bichos aparece y ataca a un objetivo cercano (a mano).', 2));
  H('Brotes', 'I', 'p', 'a', 5, tA('Brotan 2 plantas pequeñas que estorban a los enemigos (a mano).', 3));
  H('Invocar espíritu', 'I', 'ema', 'g', 6, tA('Llama a un espíritu menor que pelea 3 turnos (a mano).', 3));
  H('Clon de sombra', 'I', 'ha', 'e', 5, tA('Crea una copia ilusoria que distrae: el primer ataque contra el creep falla (a mano).', 3));
  H('Barril explosivo', 'I', 'hd', 'r', 4, tA('Coloca un barril que explota si lo golpean, en flor de diámetro 3 (7 casillas) (a mano).', 2));

  /* ================= MIXTAS: DAÑO + CURA / DAÑO + EFECTO ================= */
  H('Mordisco vampírico', 'DC', 'bm', 'me', 3, dC('Muerde y se cura con la sangre.', 2, 'M', 2));
  H('Drenar vida', 'DC', 'ma', 'g', 4, dC('Absorbe vida del objetivo.', 3, 'M', 3));
  H('Toque vampírico', 'DC', 'm', 'g', 2, dC('Un roce que le roba fuerzas.', 1, 'L', 1));
  H('Golpe vigorizante', 'DC', 'hd', 'mt', 3, dC('Golpea y se recupera con la adrenalina.', 2, 'M', 2));
  H('Devorar', 'DC', 'b', 'm', 5, dC('Arranca un bocado enorme y lo traga.', 3, 'H', 3));
  H('Rayo solar', 'DC', 'pe', 'g', 4, dC('Absorbe luz y la devuelve como rayo.', 3, 'M', 2));
  H('Golpe brutal y guardia', 'DT', 'hd', 'mt', 3, zO('Golpea y se cubre: +2 de Defensa este turno (a mano).', 2, 'M'));
  H('Ataque y retirada', 'DM', 'hd', 'e', 3, zO('Golpea y se aleja 2 casilleros (a mano).', 2, 'L'));
  H('Golpe envenenado', 'DX', 'hd', 'ex', 3, zO('Golpe con hoja envenenada: el objetivo queda Envenenado si falla Constitución (a mano).', 2, 'L'));
  H('Descarga de espinas', 'DX', 'p', 'r', 3, zO('Espinas con un veneno suave: el objetivo pierde 1 de Defensa 2 turnos (a mano).', 2, 'L'));
  H('Golpe glacial', 'DX', 'e', 'mg', 3, zO('Un golpe de hielo: el objetivo pierde 1 No2 en su próximo turno (a mano).', 2, 'M'));
  H('Toque abrasador', 'DX', 'e', 'mg', 3, zO('Toque de fuego: el objetivo arde 2 turnos (a mano).', 2, 'M'));
  H('Zarpa oxidante', 'DX', 'ca', 'mx', 3, zO('Una garra corrosiva: el objetivo pierde 1 de Defensa 3 turnos (a mano).', 2, 'L'));
  H('Latigazo', 'DK', 'p', 'r', 2, zO('Un látigo de lianas que jala al objetivo un casillero (a mano).', 1, 'L'));
  H('Pisoteo múltiple', 'DA', 'bc', 'm', 4, zO('Pisotea a todos los adyacentes (a mano).', 3, 'L'));
  H('Disparo perforante', 'D', 'hdc', 'r', 3, zO('Una bala que atraviesa la armadura.', 2, 'M'));
  H('Ráfaga', 'D', 'hdc', 'r', 4, zO('Un chorro de disparos.', 3, 'H'));
  H('Golpe sísmico', 'DA', 'ce', 'mt', 5, zO('Golpea el suelo y hace temblar a los adyacentes (a mano).', 4, 'H'));
  H('Mirada petrificante', 'K', 'ba', 'gx', 6, tA('Si el objetivo falla Res.Mt queda inmóvil 1 turno (a mano).', 3));
  H('Explosión final', 'DA', 'cea', 'g', 6, zO('Se hace estallar: daño en flor de diámetro 3 (7 casillas) (a mano) y el creep queda inconsciente.', 4, 'H'));

  /* ================= EXTRAS PARA TRIBUS Y BOSS ================= */
  H('Lluvia de piedras', 'DA', 'ce', 'rg', 5, zO('Piedras del techo caen en flor de diámetro 3 (7 casillas) (a mano).', 3, 'M'));
  H('Tormenta de arena', 'XA', 'e', 'x', 5, tA('Una nube de arena en flor de diámetro 5 (19 casillas): todos los de adentro pierden 2 de Evasión 2 turnos (a mano).', 3));
  H('Niebla', 'B', 'ea', 'e', 4, bU('Se cubre de niebla: +3 de Evasión 3 turnos.', 2, {eva: 3}, 3));
  H('Reflejo de espejo', 'T', 'ca', 'tg', 4, bU('Refleja lo mágico: +5 Res.Esp 2 turnos.', 2, {resmg: 5}, 2));
  H('Hambre insaciable', 'B', 'bm', 'm', 4, bU('Cuanto más pelea más quiere: +2 de Daño y +1 No2 3 turnos.', 2, {dmg: 2, nitros: 1}, 3));
  H('Pacto oscuro', 'B', 'dhm', 'g', 5, bU('Firma un pacto: +5 de Daño y −3 Res.Esp 3 turnos.', 3, {dmg: 5, resmg: -3}, 3));
  H('Pelaje erizado', 'BT', 'b', 'mt', 2, bU('Se eriza y parece enorme: +1 de Daño y +1 de Defensa 3 turnos.', 1, {dmg: 1, def: 1}, 3));
  H('Vuelo rasante', 'BM', 'b', 'e', 3, bU('Vuela bajo: +3 de Evasión y +1 No2 2 turnos.', 2, {eva: 3, nitros: 1}, 2));
  H('Reserva de energía', 'B', 'ca', 'g', 3, bU('Una carga extra: +2 No2 2 turnos.', 1, {nitros: 2}, 2));
  H('Despertar de la piedra', 'BT', 'ce', 'mt', 5, bU('Se despierta del todo: +3 de Daño y +3 de Defensa 3 turnos.', 3, {dmg: 3, def: 3}, 3));

  /* ================= SIGILO ================= */
  // Entrar en sigilo es automático (estado Sigilo: el mapa lo esconde, lo dibuja tenue y le da cono y zona de alerta a quien lo detecta).
  H('Fundirse en las sombras', 'B', 'hdam', 'e', 3, eS('Se esconde en la oscuridad y desaparece de la vista.', 2, 'Sigilo', 'buff', 0), 'sigilo');
  H('Camuflaje natural', 'B', 'bp', 'e', 4, eS('Su piel o su corteza copia lo que tiene alrededor.', 2, 'Sigilo', 'buff', 0), 'sigilo');
  H('Desaparecer', 'B', 'hdam', 'e', 5, eS('Un truco rápido y ya no está: entra en sigilo casi sin esfuerzo.', 1, 'Sigilo', 'buff', 0), 'sigilo');
  H('Reptar entre la maleza', 'B', 'bp', 'e', 3, eS('Se arrastra entre la vegetación: entra en sigilo y sus pasos son más seguros.', 2, 'Sigilo', 'buff', 0, {mods: {eva: 1}}), 'sigilo');
  H('Velo de sombras', 'B', 'ma', 'ge', 4, eS('Las sombras lo envuelven: sigilo y −1 Res.Esp mientras dure (la magia lo nota).', 2, 'Sigilo', 'buff', 0, {mods: {resmg: -1}}), 'sigilo');
  H('Ataque desde las sombras', 'D', 'hdb', 'e', 4, zO('Golpe de emboscada: ideal si está en sigilo. Si el objetivo no lo detectó, el daño se duplica (a mano) y al golpear pierde el sigilo (a mano).', 3, 'H'), 'sigilo');
  // 🗡 Auditadas (dueño, 2026-10-21; choque liviano, «por la espalda»): a la espalda se llega en sigilo, con Paso ligero o con el objetivo flanqueado (si no,
  // el objetivo se da vuelta: vtt-hexgrid/js/49). La de bestia, la misma: Mordida a traición.
  H('Puñalada por la espalda', 'D', 'hd', 'e', 3, aA('Un ataque con su arma desde la espalda del objetivo, con +1 dado de su arma al daño y Crítico frecuente +1. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'un ataque con su arma; por la espalda, +1 dado y Crítico frecuente +1', 2, [], {punalada: 'espalda'}), 'sigilo,orientación');
  H('Mordida a traición', 'D', 'b', 'e', 3, aA('Muerde desde la espalda del objetivo: un ataque con su arma con +1 dado de su arma al daño y Crítico frecuente +1. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'un ataque con su arma; por la espalda, +1 dado y Crítico frecuente +1', 2, [], {punalada: 'espalda'}), 'sigilo,orientación');
  H('Cazador invisible', 'DB', 'ba', 'e', 5, zO('Entra en sigilo y ataca en el mismo turno (a mano el sigilo); si el objetivo no lo vio, +4 de daño (a mano).', 4, 'M'), 'sigilo');
  H('Ojo de lince', 'B', 'bhd', 'r', 3, bU('Afina la vista: +3 de Daño y ve mejor lo escondido (a mano: +1 dado a las tiradas de percepción) 3 turnos.', 1, {dmg: 3}, 3), 'percepción');
  H('Olfatear presa', 'X', 'b', 'x', 3, tA('Huele a sus presas: el GM revela a los personajes en sigilo dentro de 3 casilleros del creep (a mano, con 👁 Revelar lo oculto).', 2), 'sigilo,percepción');
  H('Sentido sísmico', 'X', 'bce', 'x', 4, tA('Siente las pisadas en el suelo: los personajes en sigilo que se muevan a 4 casilleros pierden el sigilo (a mano).', 2), 'sigilo,percepción');
  H('Polvo revelador', 'X', 'hdea', 'x', 3, tA('Arroja polvo: si el objetivo está en sigilo lo pierde y queda con −2 de Evasión 2 turnos (a mano).', 2), 'sigilo');
  H('Chillido delator', 'X', 'b', 'x', 3, tA('Un chillido que delata: un personaje en sigilo dentro de 3 casilleros pierde el sigilo (a mano).', 1), 'sigilo');
  H('Luz reveladora', 'X', 'eag', 'gx', 4, tA('Un destello ilumina una flor de diámetro 5 (19 casillas): cualquiera en sigilo dentro pierde el sigilo (a mano).', 3), 'sigilo,niebla y visión');
  H('Vigilar en todas direcciones', 'B', 'bdca', 'r', 4, tA('Sin punto ciego 3 turnos: nadie puede aprovechar su espalda (a mano).', 2), 'orientación,percepción');
  H('Ojos en la nuca', 'B', 'hd', 'et', 3, tA('Este turno no cuenta el punto ciego: no se puede atacar desde atrás con ventaja (a mano).', 1), 'orientación');
  H('Sigilo compartido', 'B', 'hdb', 'a', 5, tA('Esconde a un aliado cercano: pasa a estar en sigilo (a mano).', 3), 'sigilo');
  H('Disfraz', 'B', 'hda', 'e', 5, tA('Se disfraza de aliado o de civil: los personajes no lo detectan hasta que ataque o hable (a mano).', 2), 'sigilo');
  H('Silencio profundo', 'B', 'hdm', 'e', 4, tA('Sus pasos no hacen ruido: los pasos que dé en zona de alerta no piden tirada de detección este turno (a mano).', 2), 'sigilo');
  H('Espejismo', 'BI', 'ea', 'g', 5, tA('Deja una imagen falsa: el GM pone una marca "?" (última posición vista) en otra casilla y el creep entra en sigilo (a mano).', 3), 'sigilo,niebla y visión');
  H('Hacerse el muerto', 'B', 'bhd', 'e', 6, eS('Se queda quieto como si estuviera caído: se hace pasar por muerto (a mano) y entra en sigilo.', 1, 'Sigilo', 'buff', 0), 'sigilo');
  H('Emboscador paciente', 'B', 'bhd', 'e', 4, eS('Espera sin moverse: sigilo y +3 de Daño para su próximo golpe.', 2, 'Sigilo', 'buff', 0, {mods: {dmg: 3}}), 'sigilo');
  H('Salto sorpresa', 'DM', 'bd', 'e', 4, zO('Sale de su escondite y salta hasta 3 casilleros sobre el objetivo (a mano el movimiento).', 3, 'M'), 'sigilo');

  /* ================= TRAMPAS (se colocan con Terreno y Formas → Trampa) ================= */
  // La habilidad cobra No2 y cooldown sola; el daño de la trampa lo tira y aplica el mapa cuando alguien la pisa (campo "daño automático").
  H('Trampa de púas', 'D', 'hdb', 'ex', 3, tR('Deja una trampa oculta de púas en una casilla: daño {T} a quien la pise.', 2, 'M'), 'trampas,terreno');
  H('Cepo', 'DK', 'hd', 'ex', 3, tR('Deja un cepo en una casilla: daño {T} y el que lo pise queda Inmovilizado (a mano).', 2, 'L'), 'trampas,terreno');
  H('Foso oculto', 'D', 'hdb', 'ex', 4, tR('Cava un foso tapado en una casilla: daño {T} de caída.', 3, 'H'), 'trampas,terreno');
  H('Mina de contacto', 'DA', 'hdc', 'rx', 4, tR('Entierra una mina: explota en una flor de diámetro 3 (7 casillas) con daño {T}.', 3, 'H'), 'trampas,terreno');
  H('Campo minado', 'DA', 'hdc', 'rx', 6, tR('Siembra 3 minas en casillas cercanas: cada una hace {T} a quien la pise.', 4, 'M'), 'trampas,terreno');
  H('Trampa de veneno', 'DX', 'hdb', 'x', 3, tR('Una trampa con dardos envenenados: daño {T} y el que la pise queda Envenenado (a mano).', 2, 'L'), 'trampas,terreno');
  H('Trampa de fuego', 'DA', 'hde', 'gx', 4, tR('Un pozo de brea y chispa: daño {T} en flor de diámetro 3 (7 casillas) y deja el suelo ardiendo (a mano).', 3, 'M'), 'trampas,terreno');
  H('Trampa de hielo', 'DK', 'e', 'gx', 4, tR('Una placa de hielo: daño {T} y el que la pise pierde 1 No2 en su próximo turno (a mano).', 2, 'L'), 'trampas,terreno');
  H('Trampa de red', 'K', 'hdb', 'x', 3, tS('Una red escondida: quien la pisa queda Inmovilizado 1 turno (a mano); sin daño.', 2), 'trampas,terreno');
  H('Alambre tenso', 'DK', 'hd', 'ex', 3, tR('Un alambre tenso en una casilla: daño {T} y quien lo cruza cae al piso (a mano).', 2, 'L'), 'trampas,terreno');
  H('Trampa de alarma', 'X', 'hdb', 'ax', 2, tS('Deja una alarma en una casilla: al pisarla suena en la Mesa y los creeps cercanos se ponen en guardia (a mano). Es una trampa sin daño.', 1), 'trampas,terreno');
  H('Trampa sonora', 'DK', 'hdc', 'x', 3, tR('Un petardo enorme: daño {T} y los adyacentes quedan Pajaritos hasta el final de su turno (a mano).', 2, 'L'), 'trampas,terreno');
  H('Trampa de runas', 'DA', 'hdma', 'g', 5, tR('Grava una runa en el piso: explota en flor de diámetro 3 (7 casillas) con daño mágico {T}.', 3, 'H'), 'trampas,terreno');
  H('Cepo de alma', 'DX', 'ma', 'gx', 5, tR('Un cepo espectral: daño {T} y el que lo pise pierde 2 No2 en su próximo turno (a mano).', 3, 'M'), 'trampas,terreno');
  H('Trampa de ácido', 'DX', 'ba', 'x', 4, tR('Un charco de ácido tapado: daño {T} y el que lo pise pierde 1 de Defensa 3 turnos (a mano).', 3, 'M'), 'trampas,terreno');
  H('Zarzal traicionero', 'DK', 'p', 'x', 3, tR('Un matorral de espinas escondido: daño {T} y queda Rengo (a mano).', 2, 'L'), 'trampas,terreno');
  H('Telaraña oculta', 'K', 'b', 'x', 3, tS('Hilos casi invisibles: quien los toca queda Inmovilizado 1 turno (a mano), sin daño.', 2), 'trampas,terreno');
  H('Descarga oculta', 'DK', 'ca', 'x', 4, tR('Una placa eléctrica: daño {T} y el que la pise pierde 1 No2 (a mano).', 3, 'M'), 'trampas,terreno');
  H('Trampa de humo', 'X', 'hd', 'ex', 3, tS('Un frasco que al pisarlo suelta humo en flor de diámetro 3 (7 casillas): los de adentro pierden 2 de Evasión y no ven (a mano). Trampa sin daño.', 2), 'trampas,niebla y visión');
  // (El Cebo viejo —a mano— lo reemplaza el del Hunter del 2026-10-27, más arriba.)
  H('Trampa doble', 'DK', 'hd', 'x', 5, tR('Dos trampas juntas en casillas vecinas: daño {T} cada una.', 4, 'M'), 'trampas,terreno');
  H('Cazador de trampas', 'B', 'hdb', 'ex', 3, tA('Detecta trampas: el GM revela las trampas armadas en 4 casilleros alrededor del creep (a mano).', 1), 'trampas,percepción');
  H('Desarmar trampa', 'B', 'hd', 'ex', 2, tA('Desarma una trampa adyacente: se borra sin dispararla (a mano).', 1), 'trampas');
  H('Rearmar trampa', 'B', 'hd', 'ex', 3, tA('Rearma una trampa ya disparada en su casilla: vuelve a estar oculta (a mano, tocá el ⚙ de esa trampa).', 1), 'trampas');
  H('Empujar a la trampa', 'DK', 'bcd', 'mt', 3, zO('Empuja al objetivo un casillero hacia una trampa o un peligro (a mano); si lo pisa se dispara sola.', 2, 'L'), 'trampas');
  H('Ingeniero de trampas', 'B', 'hd', 'ex', 6, tR('Prepara un perímetro: deja 3 trampas ocultas en casillas cercanas, cada una con daño {T}.', 4, 'L'), 'trampas,terreno');

  /* ================= TERRENO Y FORMAS (elementos del mapa) ================= */
  H('Muro de tierra', 'K', 'e', 'gt', 4, tA('Levanta una línea de 3 casilleros de muro Sólido: bloquea el paso y la vista (Terreno y Formas, Sólido, a mano).', 3), 'terreno y formas,terreno');
  H('Muro de hielo', 'K', 'e', 'g', 5, tA('Una pared de hielo Sólido de 3 casilleros; dura 3 turnos, después se borra (a mano).', 3), 'terreno y formas,terreno');
  H('Barricada', 'KT', 'hd', 'ta', 4, tA('Arma una barricada Sólida de 2 casilleros que frena el paso (a mano).', 2), 'terreno y formas,terreno');
  H('Cortina de humo', 'X', 'hd', 'ex', 3, tA('Suelta humo en flor de diámetro 3 (7 casillas) (elemento transitable, color gris): los de adentro no se ven desde afuera (a mano).', 2), 'terreno y formas,niebla y visión,terreno');
  H('Charco de brea', 'K', 'ba', 'x', 3, tA('Un charco pegajoso en flor de diámetro 3 (7 casillas): cada casillero que se pise cuesta 1 No2 más (a mano, Terreno y Formas).', 2), 'terreno y formas,terreno');
  H('Zona en llamas', 'DA', 'e', 'g', 4, tA('Prende fuego una flor de diámetro 3 (7 casillas) (elemento naranja): quien termine el turno adentro recibe 1d6 (a mano).', 3), 'terreno y formas,terreno');
  H('Hielo resbaloso', 'K', 'e', 'gx', 3, tA('Congela una flor de diámetro 3 (7 casillas): quien la cruce se resbala y pierde 1 No2 (a mano).', 2), 'terreno y formas,terreno');
  H('Pantano', 'K', 'pb', 'x', 4, tA('Convierte una flor de diámetro 5 (19 casillas) en barro: costo doble de movimiento (a mano).', 3), 'terreno y formas,terreno');
  H('Maleza alta', 'B', 'p', 'e', 3, tA('Hace crecer maleza en una flor de diámetro 3 (7 casillas): quien esté adentro puede esconderse (sigilo) más fácil (a mano).', 2), 'terreno y formas,sigilo,terreno');
  H('Grieta en el suelo', 'K', 'ce', 'gt', 5, tA('Abre una grieta de 3 casilleros en línea, terreno Sólido que se tiene que rodear (a mano).', 3), 'terreno y formas,terreno');
  // ☠ Auditada (dueño, 2026-10-26; el Debuffer, «nube tóxica», de las varitas: «va como decís»): la Nube tóxica del Debuffer de los jugadores para
  // creeps, con 1d4 tóxico directo para que se sienta. Reemplaza a la vieja (a mano). Flor de diámetro 3 en su Rango, 3 turnos, solo a sus rivales: la
  // zona tira su Ef.Esp en cada exposición contra la Res.Esp (como la Varita de miasma y los Pedos Tóxicos); quien no resiste, 1d4 tóxico directo y
  // Veneno 3 (una vez envenenado, ya no se le vuelve a tirar). Costo el de la clase: 1 No2 y 3 SP, o cooldown 3.
  // (P295, dueño, 2026-11-25) Pega al empezar el turno de quien está adentro (no al pasar de ronda) y es de piso y aire; las guardadas se ponen al día
  // solas (Combatiente.migrarLuzSanadora, con los mismos textos: NUBE_TOXICA_CREEP).
  H('Nube tóxica', 'DX', 'bpahd', 'x', 3, {detalle: 'Deja una nube tóxica de diámetro 3 en una casilla dentro de su Rango, 4 turnos: a cada rival que la toca le tira su Efecto especial contra la Resistencia especial; si no resiste, 2d4 de daño tóxico directo y Veneno 3. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'nube tóxica de diámetro 3, 4 turnos, en el piso y en el aire: Ef.Esp contra Res.Esp al aparecer, al entrar y, una vez por ronda, a quien siga adentro al empezar el turno de quien la puso; 2d4 tóxico directo y Veneno 3; ya envenenado, +1 stack cada vez que lo afecta',
    duelo: {objetivo: 'zona', radio: 1, tira: 'dmgesp', contra: ['resmg'], dano: true, danoFormula: '2d4', danoDirecto: true, tipoDano: 'toxico', zonaTurnos: 4, zonaAltura: 'ambos',
      zonaAlcance: 'rango', zonaInmediata: true, zonaDuelo: true, zonaEstado: {nombre: 'Veneno', stacks: 3, unaVez: true, sumaUno: true, alEmpezar: true}}}, 'terreno y formas,terreno');   // (unaVez + sumaUno: envenenado, la nube no le tira; cada vez que lo afecta le suma 1 stack — dueño, 2026-10-31; antes, del 26, le volvía el Veneno a 3)
  H('Tormenta de arena en zona', 'X', 'e', 'x', 5, tA('Arena en flor de diámetro 5 (19 casillas): los de adentro pierden 2 de Evasión y su visión se reduce a 1 casillero (a mano).', 3), 'terreno y formas,niebla y visión,terreno');
  H('Círculo de protección', 'T', 'hdm', 'at', 5, tA('Un círculo en flor de diámetro 3 (7 casillas): los aliados adentro ganan +2 de Defensa mientras se queden (a mano).', 3), 'terreno y formas,terreno');
  H('Árbol caído', 'K', 'p', 'tx', 4, tA('Derriba un árbol en línea de 3 casilleros: elemento Sólido que bloquea el paso (a mano).', 3), 'terreno y formas,terreno');
  H('Marea de lodo', 'K', 'e', 'gx', 5, tA('Una ola de lodo: empuja a los de una línea de 3 casilleros un casillero (a mano) y deja barro.', 3), 'terreno y formas,terreno');

  /* ================= NIEBLA Y VISIÓN ================= */
  H('Manto de oscuridad', 'X', 'am', 'gx', 5, tA('Oscurece una flor de diámetro 5 (19 casillas) alrededor del creep: el GM tapa a mano esa zona con la herramienta 🌫 Niebla y los jugadores no ven lo de adentro.', 3), 'niebla y visión,terreno');
  H('Destello cegador', 'XK', 'ea', 'gx', 4, tA('Un fogonazo: los que lo miran pierden 3 de Evasión y su visión 2 turnos (a mano).', 2), 'niebla y visión');
  H('Visión nocturna', 'B', 'bdm', 'r', 3, bU('Ve en la oscuridad: +2 de Daño y ignora la penalización de la niebla 3 turnos (a mano lo segundo).', 1, {dmg: 2}, 3), 'niebla y visión');
  H('Ojo lejano', 'B', 'ag', 'g', 4, tA('Ve lo que hay a 6 casilleros: el GM destapa a mano una flor de diámetro 5 (19 casillas) con la herramienta 🌫 Niebla para el creep (a mano).', 2), 'niebla y visión,percepción');
  H('Niebla de guerra propia', 'X', 'ea', 'gx', 6, tA('Una bruma que cubre 4 casilleros: los jugadores pierden la visión compartida 2 turnos (a mano, tapando con 🌫 Niebla).', 4), 'niebla y visión,terreno');
  H('Exploración', 'B', 'bhd', 'e', 3, bU('Se adelanta a explorar: +2 No2 este turno (a mano: el GM destapa un área de diámetro 7 a su alrededor).', 1, {nitros: 2}, 1), 'niebla y visión,percepción');

  /* ================= INICIATIVA ================= */
  H('Adelantarse', 'B', 'hdb', 'e', 4, tA('Se adelanta al enemigo: sube 5 puntos su iniciativa en el orden de turnos (a mano, valor editable).', 1), 'iniciativa');
  H('Retrasar al rival', 'X', 'hdea', 'x', 4, tA('Lo distrae o lo entorpece: baja 3 puntos la iniciativa del objetivo en el orden de turnos (a mano).', 2), 'iniciativa');
  H('Reflejos de gato', 'B', 'b', 'e', 3, bU('Reacciona a la primera: +2 No2 y +1 de Evasión 2 turnos (a mano: sube 2 puntos de iniciativa).', 1, {nitros: 2, eva: 1}, 2), 'iniciativa');
  H('Golpe de mano', 'DB', 'hd', 'me', 3, zO('Ataca antes de que empiece la pelea de verdad: sube 3 puntos de iniciativa este combate (a mano).', 2, 'M'), 'iniciativa');
  H('Emboscada de manada', 'B', 'b', 'a', 5, tA('La manada salta a la vez: todos sus aliados cercanos suben 3 puntos de iniciativa (a mano).', 3), 'iniciativa');
  H('Pausa forzada', 'XK', 'ma', 'gx', 5, tA('Congela el tiempo un instante: el objetivo salta al final del orden de turnos (a mano).', 3), 'iniciativa');

  /* ================= AURAS ================= */
  // El token tiene aura visual (⚙ del HUD: radio, forma y color); el efecto sobre otros queda a mano.
  H('Aura de miedo', 'XA', 'mba', 'x', 4, tA('Aura de diámetro 5, 19 casillas (⚙ del token, color violeta): los personajes adentro pierden 1 de Daño mientras estén en el aura (a mano).', 2), 'aura,zona o área');
  H('Aura de veneno', 'XA', 'pb', 'x', 4, tA('Aura de diámetro 3, 7 casillas (⚙ del token, color verde): quien termina el turno adentro pierde 1 HP (a mano).', 2), 'aura,zona o área');
  H('Aura de calor', 'DA', 'e', 'mg', 4, tA('Aura de diámetro 3, 7 casillas (⚙ del token, color naranja): quien termina el turno adentro recibe 1d4 (a mano).', 2), 'aura,zona o área');
  H('Aura gélida', 'XA', 'em', 'x', 4, tA('Aura de diámetro 3, 7 casillas (⚙ del token, color celeste): los de adentro pierden 1 No2 por turno (a mano).', 2), 'aura,zona o área');
  H('Aura de mando', 'BA', 'hd', 'a', 4, tA('Aura de diámetro 5, 19 casillas (⚙ del token, color dorado): los aliados adentro ganan +1 de Daño (a mano).', 2), 'aura,zona o área,jefe');
  H('Aura de protección', 'TA', 'hdc', 'at', 4, tA('Aura de diámetro 3, 7 casillas (⚙ del token, color azul): los aliados adentro ganan +2 de Defensa (a mano).', 2), 'aura,zona o área');
  H('Aura de silencio', 'XA', 'ma', 'gx', 5, tA('Aura de diámetro 5, 19 casillas (⚙ del token, color gris): en el aura no se puede usar sigilo (a mano).', 3), 'aura,sigilo,zona o área');
  H('Aura de corrupción', 'XA', 'ma', 'gx', 5, tA('Aura de diámetro 3, 7 casillas (⚙ del token, color púrpura): los de adentro pierden 2 Res.Esp (a mano).', 3), 'aura,zona o área');

  /* ================= ESTADOS ALTERADOS SOBRE SÍ MISMO (todo automatizado) ================= */
  H('Inmunidad total', 'T', 'ce', 't', 6, eS('Nada lo daña ni lo debilita un momento.', 3, 'Invulnerable', 'buff', 1), 'jefe');
  H('Voluntad de hierro', 'T', '*', 't', 5, eS('Ignora todo lo que quiera controlarlo: no lo aturden ni lo agotan.', 2, 'Inmunidad a CC', 'buff', 3), 'jefe');
  H('Espinas defensivas', 'T', 'bpc', 't', 4, eS('Sus púas devuelven el 50% del daño de los golpes cuerpo a cuerpo (se cobra a mano).', 2, 'Espinas', 'buff', 3));
  H('Escudo arcano', 'T', 'ga', 'tg', 4, eS('Una barrera de energía absorbe daño de cualquier fuente.', 2, 'Vida extra', 'buff', 3));
  H('Suerte del bribón', 'B', 'hdb', 'e', 4, eS('Todas sus tiradas de PdG, Parry y Evasión se hacen dos veces y queda la mejor.', 2, 'Afortunado', 'buff', 2));
  H('Sangre inmune', 'T', 'mpc', 't', 4, eS('Ningún veneno le hace efecto.', 1, 'Sangre pura', 'buff', 3));
  H('Coagulación rápida', 'T', 'bhd', 't', 4, eS('Sus heridas cierran al instante: inmune al sangrado.', 1, 'Coagulación', 'buff', 3));
  H('Coraza blindada', 'T', 'cd', 't', 4, eS('Ningún golpe crítico lo atraviesa.', 2, 'Blindado', 'buff', 3));
  H('Regeneración rápida', 'C', 'bpm', 'tm', 5, eS('Sus heridas se cierran solas: recupera vida cada turno.', 2, 'Regeneración', 'buff', 3, {hp: 3}));
  H('Frenesí de curación', 'CB', 'bm', 'm', 6, eS('Recupera vida por turno y ataca más rápido: +1 No2.', 3, 'Regeneración', 'buff', 3, {hp: 2, mods: {nitros: 1}}));
  H('Escudo de espinas', 'TD', 'p', 'tm', 5, eS('Espinas y una barrera de savia: devuelve daño y gana +2 de Defensa.', 3, 'Espinas', 'buff', 3, {mods: {def: 2}}));

  /* ================= ESTADOS ALTERADOS SOBRE OTROS (a mano: se aplica el preset con + Estado) ================= */
  H('Sembrar veneno', 'X', 'bpdh', 'x', 3, tA('Aplicale al objetivo el estado Veneno (preset de + Estado): pierde 1 HP por stack cada turno, hasta 4 stacks (a mano).', 2), 'estados alterados');
  H('Herida sangrante', 'X', 'bhd', 'mx', 3, tA('Aplicale al objetivo el estado Sangrado: pierde 2 HP por turno hasta que se cure (a mano).', 2), 'estados alterados');
  H('Aturdir con estruendo', 'K', 'bcd', 'x', 5, tA('Aplicale al objetivo el estado Stun: se queda sin No2 este turno (a mano).', 3), 'estados alterados');
  // 🥵 Auditada (dueño, 2026-10-25; el Debuffer, «extenuar»: «está bien»): su PdG.Esp contra la Res.Esp de un rival en su Rango; si gana, Extenuado
  // 2 turnos (el preset: +1 No2 a todo lo que cuesta No2, y al moverse 1 más cada 2 casillas). Costo propuesto por Claude: 1 No2 y 3 SP, o cooldown 3.
  // Y 2d4 arcano (dueño, el mismo día: «sumémosle algo de daño… que cada acción tenga peso; que todo haga un poquito de más, que hacer una habilidad se sienta»).
  H('Extenuar', 'X', '*', 'x', 3, {detalle: 'Le carga el cuerpo a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 2d4 de daño arcano y queda Extenuado 2 turnos. Cuesta 1 No2 y 3 SP, o cooldown 3.',
    no2: 1, spCosto: 3, auditada: true, ataqueTxt: 'su PdG.Esp contra la Res.Esp; 2d4 arcano y Extenuado 2 turnos (+1 No2 a todo)',
    duelo: {objetivo: 'enemigo', tira: 'pdgmg', contra: ['resmg'], alcance: 'rango', dano: true, danoFormula: '2d4', tipoDano: 'arcano', efectos: [{nombre: 'Extenuado', turnos: 2}]}});
  H('Agotar', 'X', 'ma', 'x', 4, tA('Aplicale al objetivo Exhausto: como mucho 1 No2 por turno 3 turnos (a mano).', 2), 'estados alterados');
  H('Cansar', 'X', '*', 'x', 3, tA('Aplicale al objetivo Cansado: pierde un tercio de sus No2 máximos 3 turnos (a mano).', 1), 'estados alterados');
  H('Lisiar', 'X', 'bhd', 'mx', 4, tA('Aplicale al objetivo Lisiado: su PdG y Parry a la mitad 3 turnos (a mano).', 2), 'estados alterados');
  H('Clavar al suelo', 'K', 'hdb', 'x', 4, tA('Aplicale al objetivo Inmovilizado: no se puede mover 1 turno (a mano).', 2), 'estados alterados');
  // 🦵 El Rengo (dueño, 2026-10-21, con sus nombres: «golpe a la rodilla», «tarascón al tobillo», «tiro a la rodilla»): un ataque con su arma que, si pega, deja Rengo 2 turnos.
  H('Golpe a la rodilla', 'DK', 'hd', 'mx', 3, aA('Un golpe seco a la rodilla: un ataque con su arma; si pega, queda Rengo 2 turnos (moverse le cuesta 2 No2 por casillero). Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; si pega, Rengo 2 turnos', 2, RG), 'estados alterados');
  H('Nublar la mente', 'X', 'ma', 'gx', 3, tA('Aplicale al objetivo Pajaritos: PdG y Evasión a la mitad 3 turnos (a mano).', 2), 'estados alterados');
  H('Corroer el metal', 'X', 'ca', 'x', 4, tA('Aplicale al objetivo Armadura rota: −1 Defensa por acumulación, permanente hasta repararla (a mano).', 2), 'estados alterados');
  H('Disolver la armadura', 'X', 'ca', 'x', 6, tA('Aplicale al objetivo Armadura rota (se acumula si ya la tiene) hasta repararla (a mano).', 4), 'estados alterados');
  H('Toxina severa', 'X', 'bp', 'x', 5, tA('Aplicale al objetivo Veneno severo: pierde 1 HP el primer turno y 1 más con cada mantenimiento, sin caducar (a mano).', 3), 'estados alterados');
  H('Golpe que sangra', 'DX', 'hd', 'me', 2, aA('Un golpe que abre la carne: un ataque con su arma; si pega, deja Sangrado (2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente). Cuesta lo de un ataque y 1 SP, o cooldown 2.',
    {}, 'va al duelo como un ataque; si pega, Sangrado', 1, SG), 'estados alterados');
  H('Tarascón al tobillo', 'DK', 'b', 'me', 3, aA('Un tarascón al tobillo: un ataque con su arma; si pega, queda Rengo 2 turnos (moverse le cuesta 2 No2 por casillero). Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; si pega, Rengo 2 turnos', 2, RG), 'estados alterados');
  // 🔁 Auditada (dueño, 2026-10-25; Rango, la Repetición del Shooter para creeps: «sí» a la propuesta de Claude): queda Repitiendo con 3 disparos
  // (el preset del Shooter; el mapa la cuenta: vtt-hexgrid/js/35): con su arma a distancia al mismo blanco, el 2.º +1 PdG y +1 dado, el 3.º +2 y +2;
  // cada disparo paga sus No2; cambiar de blanco o de arma la corta y se termina al empezar su próximo turno. No es su ataque: 3 SP, o cooldown 3.
  H('Ráfaga encadenada', 'B', 'hd', 'r', 3, {detalle: 'Se prepara para encadenar disparos: sus próximos 3 disparos a distancia al mismo blanco, en este turno, van cada vez mejor. Cuesta 3 SP, o cooldown 3.',
    no2: 0, spCosto: 3, auditada: true, ataqueTxt: 'queda encadenando 3 disparos al mismo blanco: el 2.º +1 PdG y +1 dado, el 3.º +2 y +2', efecto: {nombre: 'Repitiendo', stacks: 3, turnos: 1}});
  // 🏹 Auditada (dueño, 2026-10-25; Rango, «volumen de fuego», el equivalente para creeps del Proyectil perforante del Shooter: «vamos con la que
  // atraviesa»): un disparo con su arma con +2 al daño (para que se sienta) que, pegue o no al primero, sigue derecho y le pega al primero que haya
  // detrás en su Rango, contra la misma tirada (`perforante`, vtt-hexgrid/js/42). Costo el del Shooter: el ataque y 2 SP, o cooldown 3.
  // 💨 Auditada (dueño, 2026-10-26; Rango, «distancia y movimiento»: «el de repliegue»). **Desde el 2026-11-03 primero se mueve y después dispara**
  // (dueño: «Primero se mueve y después dispara»): se reacomoda hasta 2 casilleros, gratis y sin ataque de oportunidad, para cualquier lado (alejarse,
  // buscar la línea de tiro o la espalda; se puede saltear), y después un disparo con su arma con +2 al daño (`moverAntes`, vtt-hexgrid/js/57: el cartel
  // del movimiento libre antes de elegir el objetivo). Antes era al revés (`alejarse`, como el Hit and run, que sigue igual). Costo: el ataque y 2 SP, o cooldown 3.
  H('Disparo y repliegue', 'DM', 'hd', 'r', 3, aA('Se reacomoda y dispara: primero se mueve hasta 2 casilleros gratis y después ataca con su arma con +2 al daño. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {fijo: 2}, 'primero el cartel para moverse hasta 2 casilleros gratis y sin ataque de oportunidad; después va al duelo como un ataque con +2 al daño', 2, [], {moverAntes: 2}));
  H('Flecha que atraviesa', 'D', 'hd', 'r', 3, aA('Un disparo que atraviesa: un ataque con su arma a distancia con +2 al daño que, pegue o no, sigue derecho y le pega también al primero que haya detrás. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {fijo: 2}, 'va al duelo como un ataque con +2 al daño; sigue de largo y le pega al de atrás', 2, [], {perforante: true}));
  // 🏹 Auditada (dueño, 2026-10-25; Rango, «mantener a raya»: «bueno para mantener distancia, que es su fuerte»; «y que además sume algo de daño»): un
  // disparo con su arma con +2 al daño; si pega, lo empuja 2 casillas (el Empujón de la Cornada, con su colisión) y queda Lento 2 turnos. Distinta del
  // Tiro a la rodilla (Rengo, sin empujar). El +2 lo propuso Claude; el dueño, el mismo día: «un casillero más de tirar para atrás y un SP más de costo»
  // (empuja 2, el ataque y 3 SP, o cooldown 3).
  // 🏹 Auditada (dueño, 2026-10-26; Rango, «tiro que derriba»: «empuja uno para atrás y queda sentado. Puede hacer el daño normal, no tiene daño adicional»):
  // un disparo con su arma; si pega, lo empuja 1 (el Empujón, con su choque) y queda Sentado. Costo de Claude: el ataque y 2 SP, o cooldown 3.
  H('Tiro que derriba', 'DK', 'hd', 'r', 3, aA('Un disparo que lo tira al piso: un ataque con su arma; si pega, lo empuja 1 casilla y queda Sentado. Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; si pega, lo empuja 1 y queda Sentado', 2,
    [{nombre: 'Empujón', empuja: 1, detalle: 'Lo empuja 1 casilla, lejos del tirador.'}, {nombre: 'Sentado'}]), 'estados alterados');
  // 🎯 Auditada (dueño, 2026-10-26; Rango, «tiro al arma»: «vamos con tiro al arma, pero que en vez de más 2 al daño, de más 2 a la probabilidad de golpe»):
  // un disparo con +2 PdG; si pega, el arma (o lo que tenga en la mano) se le escapa y sale volando 2 casillas, con la ruleta del Desarmar (el Desarmado
  // con `vuela`, como la Expelliarmus: vtt-hexgrid/js/62). Costo de Claude: el ataque y 3 SP, o cooldown 3.
  H('Tiro al arma', 'DK', 'hd', 'r', 3, aA('Un disparo a la mano: un ataque con su arma con +2 a la Probabilidad de Golpe; si pega, lo que tiene en la mano sale volando 2 casillas. Cuesta lo de un ataque y 3 SP, o cooldown 3.',
    {pdg: 2}, 'va al duelo como un ataque con +2 PdG; si pega, el arma sale volando 2 casillas', 3,
    [{nombre: 'Desarmado', vuela: 2, detalle: 'Lo que tiene en la mano sale volando 2 casillas.'}]), 'estados alterados');
  // 🎯 Auditada (dueño, 2026-10-26; Rango, «tiro certero», el 19 del rol: «vamos al tiro certero»): un disparo que busca el hueco de la armadura: +1 PdG,
  // Perfora 3 (3 puntos del daño pasan la Defensa siempre) y Crítico frecuente +2 (antes «ignora 2 de la Resistencia a crítico»; dueño, 2026-11-04:
  // Ignora → Crítico frecuente). Costo de Claude: el ataque y 2 SP, o cooldown 2.
  H('Tiro certero', 'D', 'hd', 'r', 2, aA('Un disparo que busca el hueco de la armadura: un ataque con su arma con +1 a la Probabilidad de Golpe, Perfora 3 y Crítico frecuente +2. Cuesta lo de un ataque y 2 SP, o cooldown 2.',
    {pdg: 1, perfora: 3, critBono: 2}, 'va al duelo como un ataque con +1 PdG, Perfora 3 y Crítico frecuente +2', 2, []));
  // 🏹 Auditada (dueño, 2026-10-26; Rango, «abanico», el 20 del rol): un abanico de flechas en el cono al frente (el de la detección, 16 casillas): su PdG
  // una vez contra la Evasión de cada rival del cono y el daño de su arma a los que pega, sin dodge roll (como todo cono). Lo de un ataque y 3 SP, o cooldown 3.
  H('Abanico', 'DA', 'hd', 'r', 3, {detalle: 'Suelta un abanico de flechas en cono al frente: su Probabilidad de Golpe, una sola vez, contra la Evasión de cada rival del cono, y a los que les gana les hace el daño de su arma. Cuesta lo de un ataque y 3 SP, o cooldown 3.',
    no2: 'ATAQUE', spCosto: 3, auditada: true, ataqueTxt: 'su PdG contra la Evasión de cada rival del cono al frente; el daño de su arma',
    duelo: {objetivo: 'cono', tira: 'pdg', contra: ['eva'], dano: true, danoArma: true, tipoDano: 'fisico', ignoraDano: false, efectos: []}});
  // 📌 Auditada (dueño, 2026-10-26; Rango, «clavar a la pared»: «que además desplace para atrás hasta tres casilleros… si hay un objeto sólido, se choca
  // contra el mismo y queda inmovilizado por tres turnos. Puede tirar fuerza contra; la dificultad va a ser la tirada de probabilidad de golpe… en lugar de
  // más daño, +3 a la probabilidad de golpe»): un disparo con +3 PdG; si pega, lo empuja 3 (el Empujón, con su colisión) y, si choca contra algo sólido
  // (no contra otro token), Inmovilizado 3 turnos, que se suelta con Fuerza contra ese PdG (`clava`, vtt-hexgrid/js/13). Costo de Claude: el ataque y 3 SP,
  // o cooldown 3.
  H('Clavar a la pared', 'DK', 'hd', 'r', 3, aA('Un disparo que lo clava: un ataque con su arma con +3 a la Probabilidad de Golpe; si pega, lo empuja hasta 3 casillas, y si choca contra algo sólido queda clavado: Inmovilizado 3 turnos. Cuesta lo de un ataque y 3 SP, o cooldown 3.',
    {pdg: 3}, 'va al duelo como un ataque con +3 PdG; si pega, lo empuja 3 y, si choca contra algo sólido, Inmovilizado 3 turnos (Fuerza contra su PdG)', 3,
    [{nombre: 'Empujón', empuja: 3, clava: {turnos: 3}, detalle: 'Lo empuja 3 casillas, lejos del tirador; si choca contra algo sólido, queda clavado (Inmovilizado 3 turnos).'}]), 'estados alterados');
  H('Mantener a raya', 'DK', 'hd', 'r', 3, aA('Un disparo para que no se acerque: un ataque con su arma con +2 al daño; si pega, lo empuja 2 casillas y queda Lento 2 turnos. Cuesta lo de un ataque y 3 SP, o cooldown 3.',
    {fijo: 2}, 'va al duelo como un ataque con +2 al daño; si pega, lo empuja 2 y queda Lento 2 turnos', 3,
    [{nombre: 'Empujón', empuja: 2, detalle: 'Lo empuja 2 casillas, lejos del tirador.'}, {nombre: 'Lento', turnos: 2, detalle: 'Lento 2 turnos: el primer casillero que mueve en cada turno le cuesta el doble de No2.'}]), 'estados alterados');
  H('Tiro a la rodilla', 'DK', 'hd', 'r', 3, aA('Un tiro bajo, a la rodilla: un ataque con su arma; si pega, queda Rengo 2 turnos (moverse le cuesta 2 No2 por casillero). Cuesta lo de un ataque y 2 SP, o cooldown 3.',
    {}, 'va al duelo como un ataque; si pega, Rengo 2 turnos', 2, RG), 'estados alterados');
  H('Golpe atontador', 'DK', 'hdb', 'm', 4, zO('Un golpe en la cabeza: daño y aplicale al objetivo Pajaritos (a mano).', 3, 'M'), 'estados alterados');

  /* ================= ORIENTACIÓN, MOVIMIENTO EN EL MAPA Y ROBO ================= */
  H('Vuelta veloz', 'M', 'hdb', 'e', 2, tA('Gira hasta 180° sin gastar No2 este turno (a mano; girar en combate cuesta 1 No2 por 60°).', 1), 'orientación');
  H('Golpe por los flancos', 'D', 'hd', 'e', 3, zO('Ataca a un objetivo desde un costado: +2 de daño (a mano).', 2, 'M'), 'orientación');
  H('Guardia trasera', 'T', 'hdc', 'tx', 3, bU('Cubre su espalda: +2 de Defensa 2 turnos y no se lo puede atacar por el punto ciego (a mano).', 1, {def: 2}, 2), 'orientación');
  H('Carrera libre', 'M', 'bd', 'e', 4, tA('Este turno se mueve gratis (sin gastar No2) hasta 4 casilleros (a mano con 🦶 Mover libre).', 2), 'movimiento');
  H('Paso lateral', 'M', 'hdb', 'e', 2, bU('Esquiva con un paso lateral: +3 de Evasión 1 turno.', 1, {eva: 3}, 1), 'movimiento');
  H('Salto sobre obstáculos', 'M', 'bd', 'e', 3, tA('Salta sobre un elemento sólido de 1 casillero de ancho (a mano, ignora ese muro).', 2), 'movimiento,terreno y formas');
  H('Atravesar', 'M', 'ma', 'e', 5, tA('Pasa por encima de un elemento sólido como si no estuviera (a mano).', 3), 'movimiento,terreno y formas');
  H('Carterista', 'X', 'hd', 'ex', 3, tA('Le roba al personaje 1d6 de DDE del bolsillo (a mano, el jugador tacha esos DDE).', 1), 'botín');
  H('Robar objeto', 'X', 'hd', 'ex', 5, tA('Roba un ítem suelto de la mochila del objetivo (el jugador elige cuál, a mano).', 3), 'botín');
  H('Saqueo', 'B', 'hd', 'ma', 4, tA('Al terminar el combate el creep suelta el doble de oro (a mano, ajustá en el reporte de Finalizar combate).', 1), 'botín');
  H('Devorar cadáver', 'C', 'bm', 'm', 4, cU('Se alimenta de un caído: recupera vida (a mano: sacá el trofeo de ese caído del botín).', 2, 4), 'botín');

  /* ================= JEFE (protecciones) ================= */
  H('Presencia de jefe', 'T', '*', 't', 6, eS('Su presencia lo protege: no lo controlan ni lo aturden.', 2, 'Inmunidad a CC', 'buff', 2), 'jefe');
  H('Segunda fase', 'C', '*', 'tm', 6, cU('Al llegar a media vida se recompone y recupera vida (a mano: pasa a una segunda fase con nuevas habilidades).', 3, 8), 'jefe');
  H('Grito del jefe', 'BA', 'bdma', 'a', 5, tA('Los aliados cercanos ganan +2 de Daño y +2 de Defensa 2 turnos (a mano) y el jefe queda con Inmunidad a CC.', 3), 'jefe');
  H('Reforzar guardaespaldas', 'I', 'hd', 'a', 6, tA('Llegan 2 guardaespaldas de nivel bajo a defender al jefe (a mano).', 3), 'jefe');
  H('Furia del jefe', 'B', '*', 'm', 6, bU('Llega al límite: +5 de Daño y +2 No2 3 turnos.', 3, {dmg: 5, nitros: 2}, 3), 'jefe');
  H('Rugido de jefe', 'XA', 'bd', 'x', 6, zO('Un grito que sacude a todos: daño a los adyacentes (a mano) y quedan Pajaritos hasta el final de su turno (a mano).', 4, 'M'), 'jefe,estados alterados');

  /* ================= HABILIDADES DE LOS CREEPS DEL REWORK (2026-09-27, pedido del dueño) =================
     Cada habilidad que diseñamos para un creep del rework (elementales y cripta) también se ofrece suelta acá, con sus filtros, para poder
     usarla al armar cualquier creep. Salen de `CreepsBaseUtil.habsDeCreeps` (una sola fuente: el creep y el buscador usan la misma receta).
     Si dos creeps comparten una habilidad (mismo nombre), es una sola entrada con las razas y roles de todos. */
  (function(){
    const RAZA_DE = {'elemental': 'e', 'no-muerto': 'm', 'bestia': 'b', 'humano': 'h', 'humanoide': 'd', 'planta': 'p', 'constructo': 'c', 'alienígena': 'a'};
    const ROL_DE = {brutal: 'm', tanque: 't', rapido: 'e', rango: 'r', mago: 'g', apoyo: 'a', debuffer: 'x'};
    const FAMILIA = {fuego: 'fuego', hielo: 'hielo', rayo: 'rayo', cripta: 'cripta'};
    const CONTROL = /^(Stun|Miedo|Inmovilizado|Parálisis|Paralisis|Exhausto)$/;
    const existentes = new Set(lista.map(h => h.nombre));
    const unicas = new Map();
    (U.habsDeCreeps || []).forEach(({sp, cd, creep}) => {
      const u = unicas.get(sp.nombre) || {sp, cd, razas: new Set(), roles: new Set(), fams: new Set()};
      if(RAZA_DE[creep.tipo]) u.razas.add(RAZA_DE[creep.tipo]);
      if(ROL_DE[creep.rol]) u.roles.add(ROL_DE[creep.rol]);
      if(FAMILIA[creep.esc]) u.fams.add(FAMILIA[creep.esc]);
      unicas.set(sp.nombre, u);
    });
    unicas.forEach((u, nombre) => {
      if(existentes.has(nombre)) return;   // ya está en el catálogo general
      const {sp} = u, ap = U.aplicaDe(sp), ef = sp.efecto || {};
      let fn = '';
      if(sp.dano) fn += 'D';
      if(sp.cura) fn += 'C';
      if(ef.nombre || (ef.mods && Object.keys(ef.mods).length)) fn += (ef.polaridad === 'debuff') ? 'X' : (ef.mods && ef.mods.def) || ef.excK ? 'TB' : 'B';
      if(ap) fn += 'X' + (CONTROL.test(ap.nombre) ? 'K' : '');
      if(/flor de|cono|línea|adyacentes|todos los|zona/i.test(sp.detalle)) fn += 'A';
      if(!fn) fn = 'B';
      const {nombre: _n, ...spBase} = sp;
      const mec = [...u.fams].join(',');
      H(nombre, [...new Set(fn)].join(''), [...u.razas].join('') || '*', [...u.roles].join('') || 'm', u.cd, spBase, mec);
    });
  })();

  /* ================= HABILIDADES DE LOS CREEPS DE «EL ORIGEN DE LAS ESPECIES» (2026-10-23, dueño: «pasarlas a la de fábrica y señalarlas como
     por auditar») =================
     Las 60 que tenían los creeps de esa partida (53 desde que los gritos y las curaciones se sintetizaron en las de Support, 2026-10-23) (goblins, kobolds, lobos, ratas, el ocultista…), copiadas tal cual estaban (ya armadas para el
     nivel de su creep: no se reescalan, `datos.habilidad`), con su rol y su concepto de docs/diseno-roles-creep.md. Todas «sin auditar» hasta que el
     dueño las audite (entonces pasan a una receta `H(...)` como las demás). Las que se llaman igual que una de fábrica llevan «(El origen)».
     Una por renglón: {rol, concepto, etiquetas, creeps (de quién salió), nivel, habilidad}. */
  // (2026-10-25, dueño: «emprolijá»): sacados el Mordisco que lisia —idéntico al Mordisco brutal del mismo Lobo gris— y el Corte profundo viejo —el
  // Ladronzuelo usaba el Corte profundo de fábrica, que salió del pool el 2026-11-07 (su copia guardada lo conserva)—. En la partida se cambiaron también en los creeps. Y el Mordisco infectado pasó a ser de fábrica (arriba).
  const ORIGEN = [
    {"rol":"choque liviano","concepto":"por la espalda","etiquetas":["sin auditar","de El origen","choque liviano","por la espalda","humanoide"],"creeps":["Ladronzuelo del monte"],"nivel":1,"habilidad":{"nombre":"Puñalada rastrera","detalle":"⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; tira 1d6+1 de daño. ✋ A mano: Si flanquea al objetivo (un aliado suyo adyacente a él), +2 al daño.","cd":2,"costo":"","nitrosCosto":"ATAQUE","tiradaExtra":"1d6+1","tiradaStat":"pdg"}},
    // (2026-11-03) «Bolsillo ajeno» de El origen: auditada, pasó a ser de fábrica (H, Choque liviano) — sale de esta lista para no duplicarla.
    {"rol":"choque liviano","concepto":"sigilo","etiquetas":["sin auditar","de El origen","choque liviano","sigilo","humanoide"],"creeps":["Ladron del monte","Ladronzuelo del monte"],"nivel":1,"habilidad":{"nombre":"Desaparecer (El origen)","detalle":"Un truco rápido y ya no está: entra en sigilo casi sin esfuerzo. ⚙ Automatizado: cuesta 1 No2; cooldown 5 (habilidad lenta: el combate arranca con el cooldown activo); queda con el estado Sigilo hasta que se lo saquen. ✋ A mano: nada, todo está automatizado.","cd":4,"costo":"","nitrosCosto":1,"cdArranca":false,"efectoNombre":"Sigilo","efectoTurnos":0,"efectoStacks":1,"efectoPolaridad":"buff","efectoDetalle":"Un truco rápido y ya no está: entra en sigilo casi sin esfuerzo.","efectoMods":[],"tiradaExtra":"","tiradaStat":"","efectoHpTurno":0}},
    {"rol":"choque liviano","concepto":"varios golpes","etiquetas":["sin auditar","de El origen","choque liviano","varios golpes","humanoide"],"creeps":["Goblin marcado"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":false,"tiradaStat":"pdg","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Tajo frenético","nitrosCosto":"ATAQUE","cd":2,"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0,"dadoExtra":"1d4"},"efectos":[]},"detalle":"Tira hozazos sin pensar. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; va al duelo como un ataque con su hoz, +1d4 de daño (la hoz ya puede dejar Sangrado). ✋ A mano: nada."}},
    {"rol":"choque pesado","concepto":"aguantar el daño","etiquetas":["sin auditar","de El origen","choque pesado","aguantar el daño","humanoide"],"creeps":["Goblin marcado"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":true,"tiradaStat":"","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"No siente el dolor","nitrosCosto":1,"cd":4,"duelo":{"objetivo":"aliado","conmigo":true,"tira":"","contra":[],"alcance":"fijo","alcanceN":0,"efectos":[{"nombre":"Vida extra","turnos":2,"escudo":10,"polaridad":"buff"}]},"detalle":"Aprieta los dientes y sigue: los próximos 10 de daño, vengan de donde vengan, no le bajan la vida (Vida extra 10, 2 turnos). ⚙ Automatizado: cuesta 1 No2; cooldown 4 (lenta: arranca con el cooldown activo); a sí mismo: Vida extra 10 por 2 turnos (lo que se gasta no vuelve). ✋ A mano: nada."}},
    {"rol":"rango","concepto":"área a distancia","etiquetas":["sin auditar","de El origen","rango","área a distancia","humanoide"],"creeps":["Kobold boom boom"],"nivel":2,"habilidad":{"nombre":"Cartucho","detalle":"Lanza un cartucho de dinamita que explota. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; elegís el centro dentro de su Rango y explota en una flor de diámetro 3 (7 casillas), aliados incluidos; tira su PdG una sola vez contra la Evasión de cada uno: 2d6+2 de fuego (lo frena la Defensa especial y la Res. fuego); quien gana la Evasión tiene dodge roll para salir. ✋ A mano: nada.","cd":2,"costo":"","nitrosCosto":"ATAQUE","tiradaExtra":"2d6+2","tiradaStat":"pdg","modo":"auto","duelo":{"objetivo":"area","radio":1,"alcance":"rango","tira":"pdg","contra":["eva"],"dano":true,"tipoDano":"fuego","fuegoAmigo":true,"efectos":[]}}},
    {"rol":"hunter","concepto":"trampas","etiquetas":["sin auditar","de El origen","rango","hunter","trampas","humanoide"],"creeps":["Kobold boom boom"],"nivel":2,"habilidad":{"nombre":"Cartucho enterrado","detalle":"Entierra un cartucho con mecha en una casilla: al pisarlo explota en una flor de diámetro 3 (7 casillas) con 3d6+3 directo a la vida, a todos los de adentro (aliados incluidos). ⚙ Automatizado: cuesta 3 No2; cooldown 3 (habilidad lenta: el combate arranca con el cooldown activo; la primera la deja puesta el GM antes de empezar); el GM elige la casilla con un clic; queda oculta a los jugadores (detectarla: dificultad = su Destreza); al pisarla, 💥 explota en el mapa y el anuncio pide tirar y aplicar el daño. ✋ A mano: nada.","cd":3,"costo":"","nitrosCosto":3,"cdArranca":true,"trampaColocar":{"nombre":"Cartucho enterrado","detalle":"Un cartucho con mecha enterrado: al pisarlo explota en una flor de diámetro 3 (7 casillas).","tipo":"flor","tamano":0,"efecto":{"area":"flor","radio":1},"dano":"3d6+3","ignoraDef":true,"amiga":true,"detectarStat":"fijo","elemento":"","cant":1,"detectar":6,"explota":true},"modo":"auto","duelo":null}},
    {"rol":"choque pesado","concepto":"carga que derriba","etiquetas":["sin auditar","de El origen","choque pesado","carga que derriba","humanoide"],"creeps":["Goblin jinete de lobo"],"nivel":2,"habilidad":{"modo":"auto","costo":"","cdArranca":false,"tiradaStat":"pdg","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Carga montada","nitrosCosto":"ATAQUE","cd":3,"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":1,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0,"dadoExtra":"1d6"},"efectos":[{"nombre":"Sentado"}]},"detalle":"Se lanza al galope con la lanza baja. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 3 (arranca disponible: así abre la pelea); va al duelo como un ataque con su lanza, +1 PdG y +1d6 de daño; si pega, queda Sentado. ✋ A mano: que llegue corriendo (la mesa decide si venía con envión)."}},
    {"rol":"mago","concepto":"fuego con quemadura","etiquetas":["sin auditar","de El origen","mago","fuego con quemadura","humanoide"],"creeps":["Kobold farolero"],"nivel":1,"habilidad":{"nombre":"Aceite hirviendo","detalle":"Salpica aceite caliente del farol: daño de fuego y el objetivo queda con Quemadura. ⚙ Automatizado: cuesta 1 No2; cooldown 2; elegís al objetivo a 2 casillas o menos; tira PdG.Esp contra su Evasión; si pega, 1d6+1 de fuego (lo frenan la Defensa especial y la Res. fuego) y Quemadura (2 de daño por turno, 3 turnos). ✋ A mano: nada.","cd":2,"costo":"","nitrosCosto":1,"tiradaExtra":"1d6+1","tiradaStat":"pdgmg","modo":"auto","duelo":{"objetivo":"enemigo","alcance":"fijo","alcanceN":2,"tira":"pdgmg","contra":["eva"],"dano":true,"tipoDano":"fuego","efectos":[{"nombre":"Quemadura"}]}}},
    {"rol":"debuffer","concepto":"ceguera","etiquetas":["sin auditar","de El origen","debuffer","ceguera","humanoide"],"creeps":["Kobold farolero"],"nivel":1,"habilidad":{"nombre":"Destello de farol","detalle":"Levanta el farol con un fogonazo: los que tiene adelante quedan con Ceguera. ⚙ Automatizado: cuesta 2 No2; cooldown 4 (habilidad lenta: el combate arranca con el cooldown activo); un cono al frente del kobold; tira su PdG.Esp una vez contra la Evasión de cada uno (si mira para otro lado a tiempo, se salva); los que pierden quedan con Ceguera 2 turnos (ven solo 1 casilla y −2 PdG). ✋ A mano: nada.","cd":4,"costo":"","nitrosCosto":2,"cdArranca":true,"modo":"auto","tiradaStat":"pdgmg","tiradaExtra":"","duelo":{"objetivo":"cono","tira":"pdgmg","contra":["eva"],"dano":false,"efectos":[{"nombre":"Ceguera","turnos":2}]}}},
    {"rol":"mago","concepto":"proyectil","etiquetas":["sin auditar","de El origen","mago","proyectil","cualquiera"],"creeps":["Chamán Goblin"],"nivel":2,"habilidad":{"nombre":"Proyectil mágico","costo":"","nitrosCosto":2,"cd":0,"detalle":"1d6 de daño directo a la vida.\nPdG vs Ev. para pegar","tiradaExtra":"","tiradaStat":"pdgmg","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"cdArranca":false}},
    {"rol":"hunter","concepto":"trampas","etiquetas":["sin auditar","de El origen","rango","hunter","trampas","cualquiera"],"creeps":["Chamán Goblin"],"nivel":2,"habilidad":{"nombre":"Trampa de púas (El origen)","detalle":"Deja una trampa oculta de púas en una casilla: daño 2d6+2 a quien la pise. ⚙ Automatizado: cuesta 2 No2; cooldown 3; al usarla, coloca sola la trampa oculta al lado de su token en el mapa que ve el GM; cuando alguien la pisa, el mapa tira 2d6+2 y se lo aplica solo; los jugadores no la ven hasta que se dispara y la habilidad no se anuncia en la Mesa. ✋ A mano: nada, todo está automatizado.","cd":3,"costo":"","nitrosCosto":2,"trampaColocar":{"nombre":"Trampa de púas","detalle":"Deja una trampa oculta de púas en una casilla: daño 2d6+2 a quien la pise.","dano":"2d6+2","radio":0,"cant":1}}},
    {"rol":"rango","concepto":"tiro apuntado","etiquetas":["sin auditar","de El origen","rango","tiro apuntado","humanoide"],"creeps":["Goblin hondero","Kobold hondero"],"nivel":1,"habilidad":{"nombre":"Piedrazo a la cabeza","modo":"auto","nitrosCosto":"ATAQUE","costo":"","cd":3,"tiradaStat":"pdg","tiradaExtra":"","duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0},"efectos":[{"nombre":"Pajaritos","turnos":1}]},"detalle":"Le apunta a la cabeza desde lejos. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 3; va al duelo como un ataque con su honda (PdG contra la defensa que elija); si pega, Pajaritos 1 turno (aunque la armadura frene el daño). ✋ A mano: nada."}},
    {"rol":"rango","concepto":"área a distancia","etiquetas":["sin auditar","de El origen","rango","área a distancia","humanoide"],"creeps":["Goblin hondero"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":true,"tiradaStat":"pdg","tiradaExtra":"2d6","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Lluvia de piedras (El origen)","nitrosCosto":5,"cd":4,"duelo":{"objetivo":"area","tira":"pdg","contra":["eva"],"dano":true,"tipoDano":"fisico","ignoraDano":false,"radio":1,"alcance":"rango","efectos":[{"nombre":"Demora"}],"fuegoAmigo":false},"detalle":"Revolea un puñado de piedras sobre un grupo: 2d6 de daño a cada uno que no la esquiva (se le resta la Defensa) y pierde un lugar en el orden de turnos (Demora). ⚙ Automatizado: cuesta 5 No2; cooldown 4 (lenta: el combate arranca con el cooldown activo); una flor de diámetro 3 (7 casillas) donde quiera dentro de su alcance; tira su PdG una vez contra la Evasión de cada uno (el que gana puede salir con un dodge roll); 2d6 de daño físico, menos la Defensa, y la Demora; no les pega a sus aliados. ✋ A mano: nada.","efectoPermanente":false,"automatizada":true}},
    {"rol":"choque liviano","concepto":"trabar","etiquetas":["sin auditar","de El origen","choque liviano","trabar","bestia"],"creeps":["Lobo gris"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":false,"tiradaStat":"pdg","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Mordisco brutal","nitrosCosto":"ATAQUE","cd":2,"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0},"efectos":[{"nombre":"Rengo","turnos":1}]},"detalle":"Va a los tobillos. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; va al duelo como un ataque con sus colmillos; si pega, Rengo 1 turno. ✋ A mano: nada.","efectoPermanente":false,"automatizada":true}},
    {"rol":"choque pesado","concepto":"más daño","etiquetas":["sin auditar","de El origen","choque pesado","más daño","bestia"],"creeps":["Lobo gris"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":true,"tiradaStat":"pdg","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Mordisco furioso","nitrosCosto":"ATAQUE","cd":3,"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0,"dadoExtra":"1d4"},"efectos":[]},"detalle":"Muerde y sacude. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 3 (lenta: arranca con el cooldown activo); va al duelo como un ataque con sus colmillos, +1d4 de daño. ✋ A mano: nada."}},
    {"rol":"choque pesado","concepto":"más daño","etiquetas":["sin auditar","de El origen","choque pesado","más daño","humanoide"],"creeps":["Kobold Rabioso"],"nivel":1,"habilidad":{"nombre":"Picada","detalle":"Golpe pesado de pico: un ataque con su arma que suma +1d6 al daño. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; va al duelo como un ataque (PdG contra Evasión o Parry, Bloqueo, crítico) con +1d6 de daño. ✋ A mano: nada.","cd":2,"costo":"","nitrosCosto":"ATAQUE","tiradaExtra":"2d6+1","tiradaStat":"pdg","modo":"auto","duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0,"dadoExtra":"1d6"},"efectos":[]}}},
    {"rol":"choque pesado","concepto":"furia","etiquetas":["sin auditar","de El origen","choque pesado","furia","humanoide"],"creeps":["Kobold Rabioso"],"nivel":1,"habilidad":{"nombre":"Furia del filón","detalle":"Se enfurece: pega más seguido y más fuerte (+1 PdG y +2 al daño) por 2 turnos. ⚙ Automatizado: cuesta 2 No2; cooldown 3 (lenta: el combate arranca con el cooldown activo); se aplica a sí mismo +1 PdG y +2 Daño durante 2 turnos. ✋ A mano: nada.","cd":3,"costo":"","nitrosCosto":2,"cdArranca":true,"efectoNombre":"Furia del filón","efectoTurnos":2,"efectoStacks":1,"efectoPolaridad":"buff","efectoDetalle":"Se enfurece: +1 PdG y +2 al daño 2 turnos.","efectoMods":[{"stat":"pdg","val":1},{"stat":"dmg","val":2}]}},
    {"rol":"choque pesado","concepto":"pisotón","etiquetas":["sin auditar","de El origen","choque pesado","pisotón","humanoide"],"creeps":["Capataz kobold"],"nivel":3,"habilidad":{"nombre":"Golpe al piso","modo":"auto","nitrosCosto":"ATAQUE","costo":"","cd":2,"tiradaStat":"pdg","tiradaExtra":"","duelo":{"objetivo":"area","radio":1,"centroAlcance":1,"tira":"pdg","contra":["eva"],"dano":true,"tipoDano":"fisico","danoArma":true,"efectos":[{"nombre":"Sentado"}]},"detalle":"Descarga el garrote contra el piso y la onda tumba a los que están cerca. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; elegís una casilla pegada a él (si hay alguien, le pega a ese) y la onda alcanza a esa casilla y a las 6 de alrededor (flor de diámetro 3), solo a los rivales; tira su PdG una sola vez contra la Evasión de cada uno: el daño de su garrote (Tipo 10), que frena la Defensa; a quien le pega, lo deja Sentado; quien gana la Evasión tiene dodge roll para salir. ✋ A mano: nada."}},
    {"rol":"choque pesado","concepto":"segundo aliento","etiquetas":["sin auditar","de El origen","choque pesado","segundo aliento","humanoide"],"creeps":["Capataz kobold"],"nivel":3,"habilidad":{"nombre":"Trago de grapa","modo":"semi","nitrosCosto":1,"costo":"","cd":4,"tiradaStat":"","tiradaExtra":"","efectoNombre":"Grapa del capataz","efectoTurnos":3,"efectoPolaridad":"buff","efectoMods":[{"stat":"pdg","val":2},{"stat":"dmg","val":2}],"efectoDetalle":"Probabilidad de Golpe +2 y Daño +2 mientras dure (3 turnos).","detalle":"Se manda un trago de la petaca de grapa: le raspa la garganta y sale con más ganas. ⚙ Automatizado: cuesta 1 No2 (lo mismo que tomar algo del cinturón); cooldown 4; se pone «Grapa del capataz» 3 turnos: +2 a la Probabilidad de Golpe y +2 al Daño. ✋ A mano: nada."}},
    {"rol":"jefe","concepto":"refuerzos","etiquetas":["sin auditar","de El origen","jefe","refuerzos","bestia"],"creeps":["Rata de alcantarilla"],"nivel":1,"habilidad":{"nombre":"Plaga en la galería","detalle":"Mal herida, chilla y llama a la manada: aparecen 2 ratas más donde el GM elija. Solo con menos de la mitad de la vida. ⚙ Automatizado: cuesta 2 No2; sin cooldown: la única condición es tener menos del 50 % de la vida (si tiene más, avisa y pregunta); al ejecutarla, el GM elige en el mapa (un clic por cada una) dónde aparece cada rata: son copias recién llegadas (vida llena, sin estados y sin esta habilidad: no llaman a más) y entran al orden de turnos con su propia tirada de iniciativa, mareadas hasta que empiece el próximo turno de la que chilló. ✋ A mano: nada.","cd":0,"costo":"","nitrosCosto":2,"cdArranca":false,"refuerzos":{"cant":2},"modo":"auto","automatizada":true,"soloVidaMenos":50}},
    {"rol":"debuffer","concepto":"maleficio","etiquetas":["sin auditar","de El origen","debuffer","maleficio","humanoide"],"creeps":["Kobold maldiciente"],"nivel":2,"habilidad":{"nombre":"Mal de ojo (El origen)","detalle":"Le echa el mal de ojo: el objetivo queda Debilitado 2 turnos (−1 a todas sus tiradas: ataque, defensas, daño, resistencias). ⚙ Automatizado: cuesta 1 No2; cooldown 2; elegís al objetivo en su Rango; tira PdG.Esp contra su Res.Esp y, si gana, le aplica Debilitado 2 turnos. ✋ A mano: nada.","cd":2,"costo":"","nitrosCosto":1,"modo":"auto","tiradaStat":"pdgmg","tiradaExtra":"","duelo":{"objetivo":"enemigo","tira":"pdgmg","contra":["resmg"],"dano":false,"efectos":[{"nombre":"Debilitado","turnos":2}]}}},
    {"rol":"debuffer","concepto":"maleficio","etiquetas":["sin auditar","de El origen","debuffer","maleficio","humanoide"],"creeps":["Kobold maldiciente"],"nivel":2,"habilidad":{"modo":"auto","nombre":"Maldición de la sangre","costo":"","nitrosCosto":2,"cd":3,"cdArranca":false,"tiradaStat":"pdgmg","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"duelo":{"objetivo":"enemigo","tira":"pdgmg","contra":["resmg"],"dano":false,"efectos":[{"nombre":"Maldito","turnos":2}]},"detalle":"Le maldice la magia: por 2 turnos, cada punto de SP que gaste le saca 1 de vida, directo, en el momento de pagar (antes de que salga el efecto; puede dejarlo caído). ⚙ Automatizado: cuesta 2 No2; cooldown 3; elegís al objetivo en su Rango; tira PdG.Esp contra su Res.Esp y, si gana, le aplica Maldito 2 turnos (antes de pagar SP le avisa cuánta vida le va a bajar, con Aceptar o Cancelar; al pagar, la vida se descuenta sola). ✋ A mano: nada."}},
    {"rol":"choque pesado","concepto":"guardia","etiquetas":["sin auditar","de El origen","choque pesado","guardia","humanoide"],"creeps":["Kobold escudero de barril"],"nivel":1,"habilidad":{"nombre":"Tapa de barril","detalle":"Se cubre con una tapa de barril: +3 Defensa, +3 Defensa especial y +1 a la resistencia a todos los críticos hasta que empieza su próximo turno. ⚙ Automatizado: cuesta 1 No2; cooldown 2; se aplica a sí mismo +3 Defensa, +3 Defensa especial y +1 de resistencia a crítico (Tipos 4 a 12) durante 1 turno (lo cubre de los golpes de la ronda). ✋ A mano: nada.","cd":2,"costo":"","nitrosCosto":1,"efectoNombre":"Tapa de barril","efectoTurnos":1,"efectoStacks":1,"efectoPolaridad":"buff","efectoDetalle":"Detrás de la tapa: +3 Defensa, +3 Defensa especial y +1 a la resistencia a todos los críticos hasta que empieza su próximo turno.","efectoMods":[{"stat":"def","val":3},{"stat":"armadmg","val":3},{"stat":"tipo1","val":1},{"stat":"tipo2","val":1},{"stat":"tipo3","val":1},{"stat":"tipo4","val":1},{"stat":"tipo5","val":1}]}},
    {"rol":"choque pesado","concepto":"provocar","etiquetas":["sin auditar","de El origen","choque pesado","provocar","humanoide"],"creeps":["Kobold escudero de barril"],"nivel":1,"habilidad":{"modo":"auto","nombre":"¡Tu vieeeja!","costo":"","nitrosCosto":1,"cd":3,"cdArranca":false,"tiradaStat":"pdgmg","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"duelo":{"objetivo":"enemigo","tira":"pdgmg","tiraBono":1,"contra":["resm"],"alcance":"rango","efectos":[{"nombre":"Provocado","turnos":2}]},"detalle":"Golpea la tapa con el palo y le grita a un rival dentro de su Rango: si gana, el rival queda Provocado 2 turnos y tiene que ir contra el escudero (atacarlo o usar contra él una habilidad hostil; si no llega, acercarse). Es el Taunt del Tanque: tira PdG.Esp +1 contra la Res.Mt del rival. ⚙ Automatizado: cuesta 1 No2; cooldown 3; si gana, le pone Provocado 2 turnos. ✋ A mano: respetar la provocación (lo hace el jugador o el GM)."}},
    {"rol":"debuffer","concepto":"veneno","etiquetas":["sin auditar","de El origen","debuffer","veneno","cualquiera"],"creeps":["Chamán Goblin"],"nivel":2,"habilidad":{"nombre":"Veneno (El origen)","costo":"","nitrosCosto":1,"cd":2,"detalle":"Aplica 3 stacks de veneno.","tiradaExtra":"","tiradaStat":"pdgmg","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[]}},
    {"rol":"hunter","concepto":"trampas","etiquetas":["sin auditar","de El origen","rango","hunter","trampas","cualquiera"],"creeps":["Chamán Goblin"],"nivel":2,"habilidad":{"nombre":"Trampa de raíces (El origen)","detalle":"Deja una trampa de raíces en una casilla adyacente: quien la pise queda Inmovilizado 1 turno. ⚙ Automatizado: cuesta 2 No2; cooldown 4 (habilidad lenta: el combate arranca con el cooldown activo); al usarla, coloca sola la trampa oculta al lado de su token en el mapa que ve el GM; los jugadores no la ven hasta que se dispara y la habilidad no se anuncia en la Mesa; cuando alguien pisa la trampa, le aplica solo el estado Inmovilizado (1 turno). ✋ A mano: nada, todo está automatizado.","cd":4,"costo":"","nitrosCosto":2,"cdArranca":true,"trampaColocar":{"nombre":"Trampa de raíces","detalle":"Deja una trampa de raíces en una casilla adyacente: quien la pise queda Inmovilizado 1 turno.","dano":"","radio":0,"cant":1,"estado":{"nombre":"Inmovilizado","turnos":1}}}},
    {"rol":"choque pesado","concepto":"perforar","etiquetas":["sin auditar","de El origen","choque pesado","perforar","humanoide"],"creeps":["Goblin de choque"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":false,"tiradaStat":"pdg","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Ensartar y sostener","nitrosCosto":"ATAQUE","cd":2,"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":2},"efectos":[{"nombre":"Lento","turnos":1}]},"detalle":"Le clava la lanza y lo frena: Perfora 2 (2 puntos del golpe pasan siempre la armadura) y, si pega, queda Lento. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; va al duelo como un ataque con su lanza (llega a 2 casilleros) con Perfora 2; si pega, Lento 1 turno. ✋ A mano: nada."}},
    {"rol":"choque pesado","concepto":"cubrir al de al lado","etiquetas":["sin auditar","de El origen","choque pesado","cubrir al de al lado","humanoide"],"creeps":["Goblin de choque","Goblin portaestandarte"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":true,"tiradaStat":"","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Pared de escudos","nitrosCosto":1,"cd":3,"duelo":{"objetivo":"aliado","conmigo":true,"tira":"","contra":[],"alcance":"fijo","alcanceN":1,"efectos":[{"nombre":"Endurecido","polaridad":"buff"}]},"detalle":"Levanta el escudo para cubrirse o cubrir al de al lado. ⚙ Automatizado: cuesta 1 No2; cooldown 3 (lenta: arranca con el cooldown activo); a sí mismo o a un aliado pegado: Endurecido. ✋ A mano: nada."}},
    {"rol":"rango","concepto":"atravesar armadura","etiquetas":["sin auditar","de El origen","rango","atravesar armadura","humanoide"],"creeps":["Kobold ballestero","Kobold ballestero de ojo fino"],"nivel":2,"habilidad":{"nombre":"Virote a las juntas","modo":"auto","nitrosCosto":"ATAQUE","cd":2,"tiradaStat":"pdg","tiradaExtra":"","duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":2},"efectos":[{"nombre":"Armadura rota"}]},"detalle":"Apunta a las uniones de la armadura. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; va al duelo como un disparo con su ballesta, con Perfora 2 (2 puntos del golpe pasan siempre la Defensa); si pega, Armadura rota segura (sin tirar). ✋ A mano: nada."}},
    {"rol":"rango","concepto":"crítico","etiquetas":["sin auditar","de El origen","rango","crítico","humanoide"],"creeps":["Kobold ballestero de ojo fino"],"nivel":2,"habilidad":{"nombre":"Ojo entrecerrado","modo":"auto","costo":"","nitrosCosto":1,"cd":3,"cdArranca":false,"efectoNombre":"Ojo entrecerrado","efectoTurnos":2,"efectoStacks":1,"efectoPolaridad":"buff","efectoDetalle":"Apunta con calma: Crítico frecuente +1 durante 2 turnos.","efectoMods":[{"stat":"crit","val":1}],"detalle":"Entrecierra un ojo y apunta con calma: sus disparos hacen crítico más seguido (Crítico frecuente +1) por 2 turnos. ⚙ Automatizado: cuesta 1 No2; cooldown 3; no cuenta como ataque (la usa y dispara en el mismo turno); se aplica a sí mismo Crítico frecuente +1 durante 2 turnos. ✋ A mano: nada."}},
    {"rol":"choque pesado","concepto":"más daño","etiquetas":["sin auditar","de El origen","choque pesado","más daño","cualquiera"],"creeps":["Goblin del bosque 1","Goblin del bosque 2","Goblin del bosque 3"],"nivel":1,"habilidad":{"nombre":"Garrotazo","costo":"","nitrosCosto":"ATAQUE","cd":3,"detalle":"Golpe extra fuerte. +1 dado de arma como daño adicional. \n50% de chances de dejar en pajaritos.","tiradaExtra":"","tiradaStat":"pdg","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[]}},
    {"rol":"choque pesado","concepto":"pisotón","etiquetas":["sin auditar","de El origen","choque pesado","pisotón","cualquiera"],"creeps":["Goblin del bosque 1","Goblin del bosque 2","Goblin del bosque 3"],"nivel":1,"habilidad":{"nombre":"Caida de culo","costo":"","nitrosCosto":1,"cd":1,"detalle":"Se tira de culo al suelo y hace una onda expansiva en flor que hace daño igual a FUE vs CON y tira un casillero para atrás al rival. 50% de dejar sentado.","tiradaExtra":"","tiradaStat":"fue","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[]}},
    {"rol":"rango","concepto":"flecha con veneno","etiquetas":["sin auditar","de El origen","rango","flecha con veneno","humanoide"],"creeps":["Goblin arquero del claro"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":false,"tiradaStat":"pdg","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Flecha untada","nitrosCosto":"ATAQUE","cd":2,"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0},"efectos":[{"nombre":"Veneno","stacks":3}]},"detalle":"La punta viene untada con algo verde que le dio el ocultista: si pega, deja Veneno ×3, aunque la armadura pare la flecha. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; va al duelo como un disparo con su arco; si pega, Veneno ×3 (entra aunque no haga daño). ✋ A mano: nada."}},
    {"rol":"rango","concepto":"tiro apuntado","etiquetas":["sin auditar","de El origen","rango","tiro apuntado","humanoide"],"creeps":["Goblin arquero del claro"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":true,"tiradaStat":"pdg","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Tiro certero","nitrosCosto":"ATAQUE","cd":3,"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":2,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":1,"critpotBono":0,"perfora":0},"efectos":[]},"detalle":"Se toma su tiempo y apunta bien. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 3 (lenta: arranca con el cooldown activo); va al duelo como un disparo con su arco, +2 PdG y +1 al Crítico frecuente. ✋ A mano: nada."}},
    {"rol":"choque liviano","concepto":"varios golpes","etiquetas":["sin auditar","de El origen","choque liviano","varios golpes","humanoide"],"creeps":["Ladron del monte"],"nivel":1,"habilidad":{"nombre":"Golpe doble (El origen)","detalle":"Dos cuchilladas rápidas en el mismo movimiento. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; va al duelo como un ataque con su arma que tira dos veces el daño del cuchillo (1d4+1 y 1d4+1) con Crítico frecuente +1; si viene en sigilo y por la espalda, +2 de daño. ✋ A mano: nada.","cd":2,"costo":"","nitrosCosto":"ATAQUE","tiradaExtra":"","cdArranca":false,"tiradaStat":"pdg","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"modo":"auto","duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":1,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":1,"critpotBono":0,"perfora":0,"dadoExtra":"1d4","espaldaFijo":2},"efectos":[]}}},
    {"rol":"choque liviano","concepto":"bajo tierra","etiquetas":["sin auditar","de El origen","choque liviano","bajo tierra","humanoide"],"creeps":["Kobold tunelero"],"nivel":2,"habilidad":{"nombre":"Excavar (El origen)","modo":"auto","nitrosCosto":1,"costo":"","cd":2,"tiradaStat":"","tiradaExtra":"","excavar":true,"duelo":{"objetivo":"uno mismo","tira":"","contra":[],"efectos":[]},"detalle":"Se mete en la tierra. ⚙ Automatizado: cuesta 1 No2; cooldown 2; el token queda bajo tierra: en su casilla se ve un pozo, el token no se ve y nadie lo puede elegir de objetivo (ni le llega un área, un salto eléctrico ni un ataque de oportunidad) hasta que salga con la Puñalada desde abajo. ✋ A mano: nada."}},
    {"rol":"choque liviano","concepto":"bajo tierra","etiquetas":["sin auditar","de El origen","choque liviano","bajo tierra","humanoide"],"creeps":["Kobold tunelero"],"nivel":2,"habilidad":{"nombre":"Puñalada desde abajo","modo":"auto","nitrosCosto":"ATAQUE","costo":"","cd":2,"tiradaStat":"pdg","tiradaExtra":"","emerger":{"distancia":4,"pdg":3},"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":1,"critpotBono":0,"perfora":0,"dadoExtra":"1d6"},"efectos":[{"nombre":"Rengo","turnos":1}],"critico":{"efectos":[{"nombre":"Rengo","turnos":2},{"nombre":"Lisiado","turnos":1}]}},"detalle":"Sale de la tierra y apuñala de abajo para arriba, a las piernas. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; si está bajo tierra, sale en la casilla donde está y apuñala a un rival pegado, con +3 a la Probabilidad de Golpe por salir de abajo; va al duelo como un ataque con su arma, +1d6 de daño y +1 al crítico; si pega, Rengo 1 turno; si es crítico, Rengo 2 turnos y Lisiado 1 turno. Si no está bajo tierra, avisa y se puede usar igual como un ataque común (sin el +3). ✋ A mano: nada."}},
    {"rol":"hunter","concepto":"domador","etiquetas":["sin auditar","de El origen","rango","hunter","domador","humanoide"],"creeps":["Goblin domador"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":false,"tiradaStat":"","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"¡Azuzar!","nitrosCosto":1,"cd":3,"duelo":{"objetivo":"aliado","conmigo":false,"tira":"","contra":[],"alcance":"fijo","alcanceN":4,"efectos":[{"nombre":"Azuzado","turnos":2,"polaridad":"buff","mods":[{"stat":"pdg","val":2},{"stat":"dmg","val":2}],"detalle":"Azuzado: +2 a la PdG y +2 de daño."}]},"detalle":"Le grita a un lobo (o a otro aliado) para que muerda con ganas: queda Azuzado, +2 a la PdG y +2 de daño por 2 turnos. ⚙ Automatizado: cuesta 1 No2; cooldown 3; a un aliado a 4 casilleros o menos: Azuzado (+2 PdG, +2 daño, 2 turnos). ✋ A mano: nada."}},
    {"rol":"hunter","concepto":"domador","etiquetas":["sin auditar","de El origen","rango","hunter","domador","humanoide"],"creeps":["Goblin domador"],"nivel":1,"habilidad":{"modo":"auto","costo":"","cdArranca":true,"tiradaStat":"pdg","tiradaExtra":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Chasquido","nitrosCosto":"ATAQUE","cd":3,"duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0},"efectos":[{"nombre":"Miedo","turnos":1}]},"detalle":"Hace restallar el rebenque al lado de la cara. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 3 (lenta: arranca con el cooldown activo); va al duelo como un ataque con su rebenque; si pega, Miedo 1 turno. ✋ A mano: lo que hace el Miedo, como dice el estado."}},
    {"rol":"rango","concepto":"empujar a distancia","etiquetas":["sin auditar","de El origen","rango","empujar a distancia","humanoide"],"creeps":["Kobold hondero"],"nivel":1,"habilidad":{"nombre":"Piedra pesada","modo":"auto","nitrosCosto":2,"cd":3,"tiradaStat":"pdg","tiradaExtra":"","duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0},"efectos":[{"nombre":"Demora"}]},"detalle":"Una piedra grande al pecho: el golpe lo hace trastabillar y pierde su lugar. ⚙ Automatizado: cuesta 2 No2; cooldown 3; va al duelo como un tiro con su honda; si pega, Demora: el objetivo baja 1 lugar en el orden de turnos. ✋ A mano: nada."}},
    {"rol":"support","concepto":"arma elemental","etiquetas":["sin auditar","de El origen","support","arma elemental","humanoide"],"creeps":["Kobold hongero"],"nivel":3,"habilidad":{"nombre":"Untar veneno","modo":"auto","nitrosCosto":2,"costo":"","cd":3,"tiradaStat":"","tiradaExtra":"","duelo":{"objetivo":"aliado","conmigo":true,"tira":"","contra":[],"alcance":"fijo","alcanceN":2,"efectos":[{"nombre":"Arma envenenada","polaridad":"buff"}]},"detalle":"Le unta el arma a un aliado con jugo de hongo venenoso. ⚙ Automatizado: cuesta 2 No2; cooldown 3; elegís un aliado a 2 casillas o menos (o él mismo) y le pone «Arma envenenada»: sus próximos 2 golpes con arma hacen +3 de daño y Veneno ×3. ✋ A mano: nada."}},
    {"rol":"hunter","concepto":"trampas","etiquetas":["sin auditar","de El origen","rango","hunter","trampas","humanoide"],"creeps":["Kobold hongero"],"nivel":3,"habilidad":{"nombre":"Pedo de lobo","modo":"auto","nitrosCosto":2,"costo":"","cd":3,"tiradaStat":"","tiradaExtra":"","trampaColocar":{"nombre":"Pedo de lobo","detalle":"Un hongo esponjoso que, al pisarlo, revienta y libera una nube de esporas.","tipo":"flor","tamano":0,"efecto":{"area":"flor","radio":1},"estado":"Pajaritos","estadoTurnos":2,"amiga":true,"detectarStat":"dmgesp","cant":1,"salvacion":{"stat":"rescc","etq":"Res.CC","dif":9,"que":"efecto"}},"detalle":"Esconde en una casilla un pedo de lobo: un hongo redondo y esponjoso que, al pisarlo, revienta y libera una nube de esporas. ⚙ Automatizado: cuesta 2 No2; cooldown 3; coloca una trampa (la dificultad para verla sale de su Efecto especial); al pisarla, una nube de esporas en una flor de diámetro 3 (7 casillas, aliados incluidos): quien no se resiste (Res.CC contra 9, su Efecto especial) queda Pajaritos 2 turnos (PdG y Evasión a la mitad). ✋ A mano: nada."}},
    {"rol":"mago","concepto":"proyectil","etiquetas":["sin auditar","de El origen","mago","proyectil","humanoide"],"creeps":["Chamán goblin"],"nivel":2,"habilidad":{"modo":"auto","costo":"","cdArranca":false,"tiradaStat":"pdgmg","tiradaExtra":"1d6+2","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Espina de sombra","nitrosCosto":2,"cd":2,"duelo":{"objetivo":"enemigo","alcance":"rango","tira":"pdgmg","contra":["eva"],"dano":true,"tipoDano":"arcano","efectos":[]},"detalle":"Escupe una espina negra que no la para ninguna armadura. ⚙ Automatizado: cuesta 2 No2; cooldown 2; tira PdG.Esp contra la Evasión; si pega, 1d6+2 de daño arcano (directo: no lo frena la Defensa). ✋ A mano: nada."}},
    {"rol":"debuffer","concepto":"inmovilizar","etiquetas":["sin auditar","de El origen","debuffer","inmovilizar","humanoide"],"creeps":["Chamán goblin"],"nivel":2,"habilidad":{"nombre":"Trampa de sombra","detalle":"Teje una red de sombra en una casilla a 3 o menos: el que la pisa queda Inmovilizado 1 turno, sin daño. Casi no se ve (Percepción contra su Ef.Esp), y soltarse cuesta: Fuerza contra 6 (1 No2). ⚙ Automatizado: cuesta 2 No2; cooldown 3; el GM elige la casilla en el mapa (hasta 3 casilleros; avisa si queda más lejos) y la trampa queda oculta, sin anunciarse en la Mesa; se detecta con Percepción contra su Ef.Esp (Percepción aumentada o Pisada atenta); al pisarla, Inmovilizado 1 turno; 🔓 soltarse: Fuerza contra 6, 1 No2. ✋ A mano: nada.","cd":3,"costo":"","nitrosCosto":2,"trampaColocar":{"nombre":"Trampa de sombra","detalle":"Una red de sombra: quien la pisa queda Inmovilizado 1 turno; sin daño. 🔓 Soltarse: Fuerza contra 6 (1 No2).","dano":"","radio":0,"cant":1,"color":"#5B3C88","estado":{"nombre":"Inmovilizado","turnos":1},"alcance":3,"detectarStat":"dmgesp","soltar":{"stat":"fue","etq":"Fuerza","dif":6,"no2":1}},"cdArranca":false,"tiradaExtra":"","tiradaStat":"","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"modo":"auto"}},
    {"rol":"mago","concepto":"daño en área","etiquetas":["sin auditar","de El origen","mago","daño en área","humanoide"],"creeps":["Chamán del cristal"],"nivel":2,"habilidad":{"nombre":"Granizo de cristal","modo":"auto","nitrosCosto":3,"costo":"","cd":3,"tiradaStat":"pdgmg","tiradaExtra":"1d6+2","duelo":{"objetivo":"area","radio":1,"alcance":"rango","tira":"pdgmg","contra":["eva"],"dano":true,"tipoDano":"hielo","fuegoAmigo":true,"efectos":[],"porDano":{"estado":"Escarcha","desde":5,"tope":1}},"detalle":"Hace caer un granizo de cristal helado. ⚙ Automatizado: cuesta 3 No2; cooldown 3; elegís el centro dentro de su Rango y cae en una flor de diámetro 3 (7 casillas), aliados incluidos; tira su PdG.Esp una sola vez contra la Evasión de cada uno: 1d6+2 de hielo (lo frena la Defensa especial y la Res. hielo); a quien le entran 5 o más de daño le deja 1 de Escarcha; quien gana la Evasión tiene dodge roll para salir. ✋ A mano: nada."}},
    {"rol":"support","concepto":"escudo a un aliado","etiquetas":["sin auditar","de El origen","support","escudo a un aliado","humanoide"],"creeps":["Chamán del cristal"],"nivel":2,"habilidad":{"nombre":"Cristal protector","modo":"auto","nitrosCosto":1,"cd":2,"tiradaStat":"","tiradaExtra":"","duelo":{"objetivo":"aliado","conmigo":true,"tira":"","contra":[],"alcance":"fijo","alcanceN":4,"efectos":[{"nombre":"Endurecido","polaridad":"buff"}]},"detalle":"Recubre a un aliado (o a sí mismo) con una costra de cristal. ⚙ Automatizado: cuesta 1 No2; cooldown 2; elige un aliado a 4 casillas o menos (o a sí mismo) y le pone Endurecido: +3 de Defensa, +3 de Defensa especial y +1 a la resistencia a crítico, por 2 turnos. ✋ A mano: nada."}},
    {"rol":"rango","concepto":"trabar","etiquetas":["sin auditar","de El origen","rango","trabar","humanoide"],"creeps":["Kobold ballestero"],"nivel":2,"habilidad":{"nombre":"Virote al pie","modo":"auto","nitrosCosto":"ATAQUE","costo":"","cd":2,"tiradaStat":"pdg","tiradaExtra":"","duelo":{"modo":"arma","objetivo":"enemigo","x":"nitros","arma":{"pdg":0,"pdgPorX":0,"dadosPorX":0,"fijo":0,"fijoPorX":0,"sinParry":false,"ignoraResistCrit":0,"critBono":0,"critpotBono":0,"perfora":0},"efectos":[{"nombre":"Lento","turnos":2}]},"detalle":"Un virote al pie para que no lo alcancen. ⚙ Automatizado: cuesta lo mismo que un ataque y cuenta como uno; cooldown 2; va al duelo como un disparo con su ballesta; si pega, Lento 2 turnos (el primer casillero que se mueve en cada turno cuesta el doble), aunque la armadura pare el daño. ✋ A mano: nada."}},
    {"rol":"debuffer","concepto":"inmovilizar","etiquetas":["sin auditar","de El origen","debuffer","inmovilizar","humano"],"creeps":["El ocultista"],"nivel":3,"habilidad":{"modo":"auto","costo":"","cdArranca":false,"tiradaStat":"pdgmg","tiradaExtra":"1d4","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Grilletes de sombra","nitrosCosto":2,"cd":3,"duelo":{"objetivo":"enemigo","alcance":"rango","tira":"pdgmg","contra":["resmg"],"efectos":[{"nombre":"Inmovilizado","turnos":1}],"dano":true,"tipoDano":"arcano"},"detalle":"Las sombras de los árboles le agarran los pies y aprietan: si gana, 1d4 de daño arcano y queda Inmovilizado 1 turno. ⚙ Automatizado: cuesta 2 No2; cooldown 3; tira PdG.Esp contra la Res.Esp del objetivo; si gana, 1d4 de daño arcano (no lo frena la Defensa) e Inmovilizado 1 turno. ✋ A mano: nada."}},
    {"rol":"mago","concepto":"daño en área","etiquetas":["sin auditar","de El origen","mago","daño en área","humano"],"creeps":["El ocultista"],"nivel":3,"habilidad":{"modo":"auto","costo":"","cdArranca":true,"tiradaStat":"pdgmg","tiradaExtra":"2d6+2","efectoNombre":"","efectoTurnos":0,"efectoStacks":1,"efectoHpTurno":0,"efectoDetalle":"","efectoPolaridad":"otro","efectoMods":[],"nombre":"Estallido de sombras","nitrosCosto":2,"cd":4,"duelo":{"objetivo":"area","radio":1,"alcance":"rango","tira":"pdgmg","contra":["eva"],"dano":true,"tipoDano":"arcano","fuegoAmigo":false,"efectos":[]},"detalle":"Revienta una bola de oscuridad sobre un grupo: 2d6+2 de daño arcano a cada uno que no la esquiva, y la armadura no lo frena. ⚙ Automatizado: cuesta 2 No2; cooldown 4 (lenta: arranca con el cooldown activo); una flor de diámetro 3 (7 casillas) donde quiera dentro de su alcance; tira PdG.Esp una vez contra la Evasión de cada uno (el que gana puede salir con un dodge roll); 2d6+2 de daño arcano (directo); no les pega a sus aliados. ✋ A mano: nada."}},
  ];
  ORIGEN.forEach(o => lista.push({poolId: 'hab-origen-' + slug(o.habilidad.nombre), nombre: o.habilidad.nombre, etiquetas: o.etiquetas,
    detalle: String(o.habilidad.detalle || '') + ` (De «El origen»: ${o.creeps.join(', ')}, nivel ${o.nivel}.)`, datos: {habilidad: o.habilidad}, rol: o.rol, concepto: o.concepto}));

  /* 📦 El catálogo y el archivo (2026-10-26, dueño: «vamos a dejar estos skills de creep como los que son los de base. Todos los viejos los archivamos, ya no
     cuentan. Cuando una persona quiere crear un creep y quiere ver los skills prediseñados, tiene que ver estos»): las auditadas son el catálogo
     (HABILIDADES_CREEP_CATALOGO); las demás (las de fábrica sin auditar y las de «El origen») quedan archivadas (HABILIDADES_CREEP_ARCHIVO, con la
     etiqueta «archivada»). HABILIDADES_CREEP_BASE sigue con todas (las buscan por nombre las pruebas, la auditoría y el simulador). */
  lista.forEach(e => { if(!e.etiquetas.includes('auditada')){ e.archivada = true; if(!e.etiquetas.includes('archivada')) e.etiquetas.push('archivada'); } });
  /* 🧹 Las descripciones cortas (dueño, 2026-12-01, cola «Descripciones cortas de las habilidades de creep», rol por rol; el estilo aprobado de P361):
     una o dos oraciones con lo esencial y el costo en `detalle`, y el resto en «📋 Detalle» (`reglas`, un renglón por cosa). Sin cambiar ninguna regla.
     Se aplica al armar el catálogo (también a las que salen de una plantilla compartida). `antes`: el comienzo de la descripción vieja, para poner al
     día las copias que ya tienen guardadas los creeps sin tocar las que el GM cambió a mano (CreepCalculo.migrarPielYMisiles). */
  const SINTESIS = {
    // 💪 Choque pesado
    "Pegar fuerte": {antes: "Un golpe cargado con todo el p", detalle: "Un golpe cargado con todo el peso: un ataque con su arma con +1 dado del Tipo de su arma al daño. Cuesta lo de un ataque y 1 SP, o cooldown 2.",
      reglas: []},
    "Mordisco feroz": {antes: "Una mordida profunda que no su", detalle: "Una mordida que no suelta: un ataque con su arma con +1 dado del Tipo de su arma; si pega, el objetivo queda Mordido. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: ["Mordido: no se mueve, y la bestia tampoco.", "Al empezar su turno, el mordido tira Fuerza contra la Fuerza de la bestia, gratis; si no se suelta, el mordisco le vuelve a hacer el mismo daño.", "La bestia lo suelta al empezar su siguiente turno."]},
    "Cornada": {antes: "Embiste con los cuernos: un at", detalle: "Embiste con los cuernos: un ataque con su arma con +1 a la Probabilidad de Golpe y +1 al daño; si pega, lo empuja 1 casilla. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: ["Lo empuja lejos de la bestia.", "Si la ejecuta de lejos, toma carrera: corre en línea recta hasta quedar al lado (1 No2 por casillero).", "Por cada casillero que corrió suma +1 a la Probabilidad de Golpe, +1 al daño y +1 casilla de empuje."]},
    "Coletazo": {antes: "Da un giro con la cola y le pe", detalle: "Da un giro con la cola y le pega a cada rival que tiene al lado, uno por uno, y al que le pega lo empuja 1 casillero. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Elige al primero y el giro sigue en el sentido de las agujas del reloj.", "Con cada uno es un ataque común con su arma: su propia tirada de Probabilidad de Golpe; el rival se defiende como siempre (Evasión, Parry o Bloqueo); puede ser crítico y se aplican los efectos de su arma.", "El empuje es lejos de él; si choca contra algo, recibe el daño de colisión.", "Todo el giro cuenta como su ataque del turno."]},
    "Remate": {antes: "Un golpe de gracia contra algu", detalle: "Un golpe de gracia contra alguien herido: un ataque con su arma con +2 dados del Tipo de su arma si el objetivo tiene la mitad de la vida o menos (+3 con un cuarto o menos). Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Si el objetivo está más sano, va como un ataque común."]},
    "Ir por el herido": {antes: "Huele la debilidad y va por el", detalle: "Huele la debilidad y va por ella: un ataque con su arma con +2 dados del Tipo de su arma si el objetivo tiene la mitad de la vida o menos (+3 con un cuarto o menos). Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Si el objetivo está más sano, va como un ataque común."]},
    "Barrido": {antes: "Gira con su arma y le pega a c", detalle: "Gira con su arma y le pega a cada rival que tiene al lado, uno por uno. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Elige al primero y el giro sigue en el sentido de las agujas del reloj.", "Con cada uno es un ataque común con su arma: su propia tirada de Probabilidad de Golpe; el rival se defiende como siempre (Evasión, Parry o Bloqueo); puede ser crítico y se aplican los efectos de su arma (romper armadura, derribar, sangrado…).", "Todo el giro cuenta como su ataque del turno."]},
    "Pisotón": {antes: "FLASH (se puede usar en cualqu", detalle: "⚡ Flash. Pisa tan fuerte que sacude el suelo: su Fuerza contra cada rival pegado; al que no se salva le hace daño y lo deja en Pajaritos 2 turnos. Cuesta 3 SP, o cooldown 3.",
      reglas: ["Cada rival elige cómo defenderse: con su Resistencia al control (si gana, no le pasa nada) o con su Evasión (si gana, tiene que salir de al lado con el dodge roll).", "El daño es lo que le ganó la Fuerza, físico y directo: el temblor sacude por dentro y la armadura no lo frena.", "Se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Takle": {antes: "Flash. Corre hasta 2 casillas ", detalle: "⚡ Flash. Corre hasta 2 casillas y se le tira encima a un rival: su Constitución +2 contra la del objetivo; si gana, le saca 3 No2, lo empuja 2 casillas y le corta el turno. Cuesta 3 SP, o cooldown 3.",
      reglas: ["La carrera es gratis y sin ataques de oportunidad, hasta quedar pegado.", "Va con todo el cuerpo, sin arma.", "El empuje: si choca contra algo, el daño de colisión de siempre.", "Cortarle el turno: pasa al final del orden de turnos; si ya era el último, pierde el turno."]},
    "Golpe brutal": {antes: "Se juega todo en un golpe: un ", detalle: "Se juega todo en un golpe: un ataque con su arma con Crítico frecuente +1, Crítico potente +4 y +3 al daño, y queda en Guardia baja. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: ["Guardia baja: −2 a la Evasión hasta su próximo turno."]},
    "Arte de la guerra": {antes: "FLASH (en turno ajeno cuesta m", detalle: "⚡ Flash. Antes de tirar, le suma +3 fijo a una tirada suya del duelo: la Probabilidad de Golpe, el Parry, el Bloqueo o el daño. Cuesta 2 SP, o cooldown 2.",
      reglas: ["Sirve atacando o defendiendo.", "Se elige antes de ver los dados.", "En turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Dos al hilo": {antes: "Un golpe doble, para cuando ti", detalle: "Un golpe doble: un ataque con su arma con +2 al daño y, si pega, ataca enseguida al siguiente rival pegado a él. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: ["Necesita al menos dos rivales pegados.", "El segundo es el siguiente del círculo, girando hacia un lado o el otro, como un barrido corto: no hace falta que los dos estén pegados entre sí, pero no puede saltear a nadie ni pasar a través de un obstáculo que esté en el medio.", "Toda la habilidad cuesta lo de un solo ataque: el segundo golpe va sin pagar No2 de más, no vuelve a seguir ni cuenta como otro ataque del turno."]},
    "¡Tu vieeeeja! 😜": {antes: "Se le planta a un rival dentro", detalle: "Provoca a un rival dentro de su Rango: su PdG especial + su nivel contra la Resistencia mental; si gana, el rival queda Provocado 2 turnos y él, Desafiante. Cuesta 1 No2 y 2 SP, o cooldown 2.",
      reglas: ["Provocado: su turno es para ir contra el creep (atacarlo o usarle una habilidad hostil); si no llega, acercarse.", "Desafiante: +2 a la Defensa y +2 a la Defensa especial, 2 turnos."]},
    "Piel de hierro": {antes: "Endurece el cuerpo como el hie", detalle: "Endurece el cuerpo como el hierro: +{N} a la Defensa, +{N} a la Defensa especial y +1 a la Resistencia a crítico, 2 turnos. Cuesta 1 No2 y 4 SP, o cooldown 3.",
      reglas: ["La Defensa y la Defensa especial suben 3 + su nivel.", "La Resistencia a crítico sube contra todo Tipo."]},
    "Blindaje": {antes: "FLASH (en turno ajeno cuesta m", detalle: "⚡ Flash. Un blindaje sobre sí que absorbe 12 de daño de la próxima fuente de daño. Cuesta 1 SP, o cooldown 2.",
      reglas: ["Si esa fuente hace más de 12, el resto entra normal.", "Solo sobre sí mismo.", "En turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Segundo aliento": {antes: "Respira hondo y se recompone: ", detalle: "Respira hondo y se recompone: se cura 6 + su Constitución y se saca el debuff que elija. Una vez por combate. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: []},
    "Escudo humano": {antes: "Marca a un aliado a 3 casillas", detalle: "Protege a un aliado a 3 casillas o menos, 2 turnos: de cada golpe o área que lo daña, el creep se lleva la mitad. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["La mitad se redondea para arriba y va directo a su vida, sin su Defensa (ya pasó la del aliado).", "Si se alejan a más de 3 casillas, no reparte.", "Al usarla gana además un escudo de 5, lo primero que se gasta de lo que le llega."]},
    "Interponerse": {antes: "FLASH (en el turno de otro: cu", detalle: "⚡ Flash. Cuando atacan a un aliado a 2 casillas o menos, salta a su lado y el golpe va contra él, con +2 a la Defensa contra ese golpe. Cuesta 2 SP, o cooldown 3.",
      reglas: ["Se decide antes de que el aliado elija cómo defenderse.", "El salto es gratis: sin No2 ni ataques de oportunidad.", "En el turno de otro cuesta el doble.", "Se usa con el botón ✨ del GM, que aparece cuando hay un aliado atacado a su alcance."]},
    "Golpe de escudo": {antes: "Pega con el escudo como si fue", detalle: "Pega con el escudo como si fuera un arma contundente: su PdG contra la Evasión; si el golpe pasa algo de daño, el rival queda Sentado y con Demora 1. Cuesta 5 No2 y 3 SP, o cooldown 3.",
      reglas: ["Necesita un escudo puesto.", "Su Probabilidad de Golpe es la de la Destreza; contra el golpe de escudo no hay Parry.", "El escudo pega como un arma de Tipo 10: 1d10 + el peso del escudo + su Dmg (un escudo de peso 4: 1d10 + 4 + Dmg) contra la Defensa del rival; nunca es crítico.", "Demora 1: baja un lugar en el orden de turnos.", "Los 5 No2 son lo de un ataque de Tipo 10; cuenta como su ataque del turno."]},
    "Carga que derriba": {antes: "Toma carrera y se le tira enci", detalle: "Corre hasta 4 casillas en línea recta y ataca con su arma con +1 a la Probabilidad de Golpe y +1 al daño por casilla; con 3 o más, puede dejarlo Sentado. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: ["Corre hasta quedar pegado y paga los No2 del movimiento.", "Si pega y corrió 3 casillas o más, tira su Fuerza + las casillas contra la Resistencia al control del rival: si gana, el rival queda Sentado."]},
    "Sonic Boom": {antes: "FLASH (en turno ajeno cuesta m", detalle: "⚡ Flash. Golpea el piso y una onda de choque sale en cono al frente: su Fuerza + 2 contra la Constitución de cada rival del cono, que pierde No2 y vida. Cuesta 3 SP, o cooldown 3.",
      reglas: ["Al que pierde le saca 1 + la diferencia en No2 y le hace la diferencia de daño (físico, directo).", "Si se queda sin No2, queda Sentado.", "En turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Arrastrar": {antes: "Arroja una soga (o lo que teng", detalle: "Arroja una soga a un rival a 3 casillas o menos: su Probabilidad de Golpe contra la Evasión; si lo engancha, lo trae hasta dejarlo pegado y queda Desequilibrado. Cuesta 2 No2 y 2 SP, o cooldown 2.",
      reglas: ["Va como un proyectil: necesita la línea libre (si hay algo en el medio no se puede tirar; si roza, lo decide la mesa).", "Empate: no lo engancha. Si no lo engancha, el gancho vuelve y no pasa nada.", "El arrastrado no camina: no gasta No2 ni da ataques de oportunidad; las trampas y zonas del camino sí lo tocan.", "El arrastre es una acción en sí misma: no incluye un golpe.", "Desequilibrado: −2 a la Evasión hasta el final de su turno.", "Los 2 No2 son fijos."]},
    "El que avisa no traiciona": {antes: "Levanta el arma bien alto mira", detalle: "Levanta el arma bien alto mirando a un rival y anuncia el golpe: en su próximo turno descarga un ataque con +3 dados del Tipo de su arma, que no se puede parrear y empuja 2 casillas. Cuesta 1 No2 y 1 SP, o cooldown 3; el golpe, lo de un ataque y 3 SP más.",
      reglas: ["El turno en que lo anuncia no ataca (es su ataque del turno) y queda Golpe anunciado; la Mesa y la Crónica dicen a quién apunta.", "En su próximo turno puede caminar antes de descargarlo. Solo se puede esquivar; el empuje es si pega.", "En modo cooldown, el golpe suma +3 turnos de cooldown en vez de los 3 SP.", "Si su objetivo está pegado y se aleja, se lo come de oportunidad: los No2 de una oportunidad y los 3 SP.", "Si mientras lo carga le entran 10 de daño o más (sumando los golpes), se le cae; si no ataca en su turno, se pierde."]},
    "Zarpazo erguido": {antes: "Se para en dos patas mirando a", detalle: "Se para en dos patas con la garra en alto mirando a un rival y anuncia el golpe: en su próximo turno descarga un ataque con +3 dados del Tipo de su arma, que no se puede parrear y empuja 2 casillas. Cuesta 1 No2 y 1 SP, o cooldown 3; el golpe, lo de un ataque y 3 SP más.",
      reglas: ["El turno en que lo anuncia no ataca (es su ataque del turno) y queda Golpe anunciado; la Mesa y la Crónica dicen a quién apunta.", "En su próximo turno puede caminar antes de descargarlo. Solo se puede esquivar; el empuje es si pega.", "En modo cooldown, el golpe suma +3 turnos de cooldown en vez de los 3 SP.", "Si su objetivo está pegado y se aleja, se lo come de oportunidad: los No2 de una oportunidad y los 3 SP.", "Si mientras lo carga le entran 10 de daño o más (sumando los golpes), se le cae; si no ataca en su turno, se pierde."]},
    "Puño de roca": {antes: "Un puñetazo que rompe huesos: ", detalle: "Un puñetazo que rompe huesos: un ataque con su arma con +2 al daño; si pega, lo atonta y queda con Demora. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: ["Demora: baja 1 lugar en el orden de turnos."]},
    "Furia": {antes: "Se enfurece: +3 a la Probabili", detalle: "Se enfurece: +3 a la Probabilidad de Golpe y +4 al daño, pero −2 a la Evasión y −2 a la Defensa. Cuesta 2 No2 y 2 SP, o cooldown 3.",
      reglas: ["Dura el turno en que la usa y sus próximos 2 turnos completos."]},
    "Desarmar": {antes: "FLASH. Le saca al otro lo que ", detalle: "⚡ Flash. Cuando un Parry gana, en el paso del Bloqueo, le saca al otro lo que tiene en la mano (un arma o un escudo), que sale volando 2 casillas y queda en el piso. Cuesta 3 SP, o cooldown 3.",
      reglas: ["No se declara en el turno: la ocasión se da solo cuando hay un Parry y el Parry gana.", "Atacando, va en vez de la Fuerza del golpe; defendiendo, en vez de bloquear, y solo si paró con el arma (no con el escudo).", "La tirada es la misma; si gana, eso reemplaza el resultado de siempre (sin la mitad del daño, sin contraataque); si pierde, lo de siempre.", "Vuela a una casilla libre a la que llegue: lo sólido la frena, las personas no; si no hay, al anillo de adentro o de afuera.", "Una bestia también puede, con sus garras o colmillos. Lo natural no se cae.", "En turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP.", "⚙ El botón «🤺 Desarmar» aparece adentro del paso 3 del duelo, al lado de la tirada."]},
    "Romper armadura": {antes: "Un golpe a las juntas: un ataq", detalle: "Un golpe a las juntas: un ataque con su arma que, si pega, deja Armadura rota 1. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Alcanza con que el golpe pegue (también un crítico), aunque la armadura frene todo el daño.", "A un personaje le cae en una pieza equipada al azar (pierde Defensa y durabilidad hasta repararla); a un creep, −1 Defensa por acumulación."]},
    "Arrancar la coraza": {antes: "Clava garras o colmillos en la", detalle: "Clava garras o colmillos en la armadura y tira: un ataque con su arma que, si pega, deja Armadura rota 1. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Alcanza con que el golpe pegue (también un crítico), aunque la armadura frene todo el daño.", "A un personaje le cae en una pieza equipada al azar (pierde Defensa y durabilidad hasta repararla); a un creep, −1 Defensa por acumulación."]},
    "Golpe demoledor": {antes: "Un golpe con todo el peso: un ", detalle: "Un golpe con todo el peso: un ataque con su arma con +1 dado de su arma que, si pega, deja Armadura rota doble. Cuesta lo de un ataque y 4 SP, o cooldown 3.",
      reglas: ["Armadura rota doble: 2 acumulaciones.", "Alcanza con que el golpe pegue (también un crítico), aunque la armadura frene todo el daño.", "A un personaje le cae en una pieza equipada al azar (pierde Defensa y durabilidad hasta repararla); a un creep, −1 Defensa por acumulación."]},
    "Mandíbula trituradora": {antes: "Muerde y tritura la armadura: ", detalle: "Muerde y tritura la armadura: un ataque con su arma con +1 dado de su arma que, si pega, deja Armadura rota doble. Cuesta lo de un ataque y 4 SP, o cooldown 4.",
      reglas: ["Armadura rota doble: 2 acumulaciones.", "Alcanza con que el golpe pegue (también un crítico), aunque la armadura frene todo el daño.", "A un personaje le cae en una pieza equipada al azar (pierde Defensa y durabilidad hasta repararla); a un creep, −1 Defensa por acumulación."]},
    "Salto aplastante": {antes: "Salta y cae con todo el peso (", detalle: "Salta hasta 3 casillas y cae con todo el peso: los rivales pegados quedan Sentados si no resisten, y después puede atacar con +2 al daño. Cuesta lo de un ataque y 3 SP, o cooldown 4.",
      reglas: ["Un salto de 1,5 metros de altura: cae en cualquier casilla libre a 3 o menos, por encima de los tokens (pasar por encima de algo sólido lo decide la mesa), sin gastar No2 de movimiento ni dar ataques de oportunidad.", "Al caer, los rivales pegados tiran Res.CC contra su Fuerza: quien no llega queda Sentado.", "Después pregunta «¿Atacar?»: si sí, ataca con su arma a un rival pegado con +2 al daño; si no, paga 1 No2 y el cooldown o el SP quedan cobrados."]},
    "Aguante": {antes: "Se planta y se la banca: +2 a ", detalle: "Se planta y se la banca: +2 a la Defensa y +2 a la Defensa especial hasta su próximo turno, y cada golpe que recibe se suma a su próximo ataque. Cuesta 1 No2 y 1 SP, o cooldown 3.",
      reglas: ["En su próximo turno, al atacar, su ataque suma +1 dado del Tipo de su arma por cada golpe recibido, hasta su nivel + 1 dados.", "Cada dado cuesta 1 SP (en modo cooldown, +1 turno de cooldown por dado), más los No2 del ataque."]},
    "Agarrón": {antes: "Agarra al objetivo sin lastima", detalle: "Agarra al objetivo sin lastimarlo: su PdG contra la Evasión; si gana, queda Agarrado. Cuesta 2 No2 y 2 SP, o cooldown 3.",
      reglas: ["Agarrado: no se mueve, y quien lo agarra tampoco.", "Al empezar su turno, el agarrado tira Fuerza contra la Fuerza de quien lo agarra, gratis.", "Lo suelta al empezar el siguiente turno de quien lo agarró."]},
    "Abrazo aplastante": {antes: "Lo atrapa entre los brazos y a", detalle: "Lo atrapa entre los brazos y aprieta: un ataque con su arma; si pega, queda Agarrado. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: ["Agarrado: no se mueve, y la bestia tampoco.", "Al empezar su turno, el agarrado tira Fuerza contra la Fuerza de la bestia, gratis; si no se suelta, el apretón le vuelve a hacer el mismo daño.", "La bestia lo suelta al empezar su siguiente turno."]},
    "Contraataque": {antes: ["⚡ Flash. Si gana la Evasión o ", "FLASH (en el turno de otro: cue", "FLASH (en turno ajeno cuesta m"], v: 2, detalle: "⚡ Flash. Si gana la Evasión o el Parry contra un ataque cuerpo a cuerpo, contraataca con +2 a la Probabilidad de Golpe. Paga los No2 de su primer ataque del turno.",
      reglas: ["Con un arma cuerpo a cuerpo: con un arma de rango o una varita no; si tiene una cuerpo a cuerpo en la otra mano, contraataca con esa.", "Tras un Parry ganado, se decide antes del Bloqueo: si contraataca, no se tira el Bloqueo y el golpe queda parado del todo, sin daño; si no, sigue el Bloqueo de siempre.", "En turno ajeno cuesta más, como todo Flash: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP.", "No cuenta como su ataque del turno.", "⚙ Automatizado: el duelo lo pregunta solo («¿Contraataca?»), tras un Parry antes del Bloqueo; contra un ataque a distancia o sin un arma cuerpo a cuerpo, no lo ofrece."]},
    // 🗡 Choque liviano
    "Puñalada trapera": {antes: "Un ataque con su arma desde el", v: 2, detalle: "Un ataque con su arma desde la espalda del objetivo, con +1 dado de su arma al daño y Crítico frecuente +1; si además viene en sigilo, el doble de dados de su arma, más el dado de la espalda. Cuesta lo de un ataque y 4 SP, o cooldown 4.",
      reglas: ["Suma además el +1 a la Probabilidad de Golpe de todo ataque por la espalda.", "En sigilo (el objetivo no lo vio venir): el doble de dados de su arma, y además el +1 dado de la espalda (dueño, 2026-12-11: con un arma de 1 dado, duplicar solo daba lo mismo que el +1).", "Si no está en la espalda, avisa y deja atacar igual, sin el bono."]},
    "Hoja envenenada": {antes: "Una hoja untada en veneno: un ", detalle: "Una hoja untada en veneno: un ataque con su arma con Perfora 2; si pega, deja Veneno 3. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Perfora 2: 2 puntos del daño pasan siempre la Defensa.", "Veneno 3: al empezar cada uno de sus turnos, 1 de daño por stack, y baja un stack (3, 2 y 1)."]},
    "Mordisco infectado": {antes: "Una mordida con los dientes su", detalle: "Una mordida con los dientes sucios: un ataque con su arma con Perfora 2; si pega, deja Veneno 3. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Perfora 2: 2 puntos del daño pasan siempre la Defensa.", "Veneno 3: al empezar cada uno de sus turnos, 1 de daño por stack, y baja un stack (3, 2 y 1)."]},
    "Tajo al tendón": {antes: "Un tajo bajo, a la parte de at", detalle: "Un tajo bajo, a la parte de atrás de la pierna: un ataque con su arma; si pega, deja Sangrado y el tendón cortado. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Sangrado: 2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente.", "Tendón cortado: mientras sangre, cada casilla que se mueva le cuesta 1 de vida (daño directo).", "⚙ El mapa le cobra la vida al moverse."]},
    "Corte en la arteria": {antes: "Un corte que busca la arteria:", detalle: "Un corte que busca la arteria: un ataque con su arma; si pega, deja Sangrado, y contra alguien que ya sangra suma Crítico frecuente +2. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Si el objetivo ya sangra: Crítico frecuente +2 y, con un golpe crítico, su Sangrado queda permanente en el acto.", "Si no sangraba: si pega, deja Sangrado (2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente).", "⚙ El mapa mira si sangra al elegir el objetivo."]},
    "Paso atrás": {antes: "FLASH (se puede usar en cualqu", detalle: "⚡ Flash. Se pone en guardia: +2 a su próxima tirada de Evasión y, si esquiva con ella, puede moverse 1 casilla. Cuesta 2 SP, o cooldown 2.",
      reglas: ["El paso es sin gastar No2 y sin dar ataques de oportunidad.", "Se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP.", "⚙ Al esquivar aparece el aviso «¿Querés dar un paso?» y la casilla se elige con un clic."]},
    "Cambiar de lugar": {antes: "Gira alrededor del rival en pl", detalle: "Gira alrededor del rival en pleno choque: un ataque con su arma; si pega, cambian de lugar. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Cada uno queda en la casilla del otro.", "Nadie da ni recibe ataques de oportunidad por el cambio.", "Si el rival es Inamovible (las Botas de estibador, por ejemplo), tira esa chance: si le sale, no se mueve nadie.", "⚙ El mapa los cambia de lugar."]},
    "Tajo de carnicero": {antes: "Un tajo de carnicero que abre ", detalle: "Un tajo de carnicero que abre de lado a lado: un ataque con su arma con Perfora 1 y Crítico frecuente +1; si pega, deja un Sangrado fuerte. Cuesta lo de un ataque y 4 SP, o cooldown 4.",
      reglas: ["Perfora 1: 1 punto del daño pasa siempre la Defensa.", "Sangrado fuerte: 3 de daño por turno durante 3 turnos; se acumula y, con un golpe crítico, queda permanente."]},
    "Colmillos que perforan": {antes: "Colmillos que se hunden hondo:", detalle: "Colmillos que se hunden hondo: un ataque con su arma con Perfora 1; si pega, deja Sangrado. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Perfora 1: 1 punto del daño pasa siempre la Defensa.", "Sangrado: 2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente."]},
    "Sal en la herida": {antes: "Va directo a donde duele: un a", detalle: "Va directo a donde duele: un ataque con su arma que hace sangrar, o, contra alguien que ya sangra, suma +2 dados del Tipo de su arma y le sube el sangrado. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Si no sangra: si pega, lo hace sangrar (Sangrado: 2 de daño por turno durante 2 turnos; con un golpe crítico, queda permanente).", "Si ya sangra: +2 dados del Tipo de su arma y, si pega, el sangrado sube (+1 al daño por turno)."]},
    "Morder la herida": {antes: "Huele la sangre y muerde ahí: ", detalle: "Huele la sangre y muerde ahí: un ataque con su arma que hace sangrar, o, contra alguien que ya sangra, suma +2 dados del Tipo de su arma y le sube el sangrado. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Si no sangra: si pega, lo hace sangrar (Sangrado: 2 de daño por turno durante 2 turnos; con un golpe crítico, queda permanente).", "Si ya sangra: +2 dados del Tipo de su arma y, si pega, el sangrado sube (+1 al daño por turno)."]},
    "Patotear": {antes: "Todos contra uno: un ataque co", detalle: "Todos contra uno: un ataque con su arma con +1 a la Probabilidad de Golpe y +1 dado del Tipo de su arma por cada aliado suyo pegado al objetivo. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Por cada aliado pegado, sin tope. Él no se cuenta; tampoco un aliado caído o bajo tierra.", "Sin aliados al lado, va como un ataque común.", "⚙ El mapa cuenta los aliados al elegir el objetivo."]},
    "Jauría": {antes: "Cazan en jauría: un ataque con", detalle: "Cazan en jauría: un ataque con su arma con +1 a la Probabilidad de Golpe y +1 dado del Tipo de su arma por cada aliado suyo pegado al objetivo. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Por cada aliado pegado, sin tope. Él no se cuenta; tampoco un aliado caído o bajo tierra.", "Sin aliados al lado, va como un ataque común.", "⚙ El mapa cuenta los aliados al elegir el objetivo."]},
    "Desgarro": {antes: "Arranca un pedazo de carne: un", detalle: "Arranca un pedazo de carne: un ataque con su arma con +2 al daño; si pega, deja Sangrado. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Sangrado: 2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente."]},
    "Zarpa certera": {antes: "Un zarpazo directo a la yugula", detalle: "Un zarpazo directo a la yugular: un ataque con su arma con Crítico frecuente +1; si pega, deja Sangrado. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Sangrado: 2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente."]},
    "Destripar": {antes: "Garras y dientes que destripan", detalle: "Garras y dientes que destripan: un ataque con su arma con Perfora 1 y Crítico frecuente +1; si pega, deja un Sangrado fuerte. Cuesta lo de un ataque y 4 SP, o cooldown 4.",
      reglas: ["Perfora 1: 1 punto del daño pasa siempre la Defensa.", "Sangrado fuerte: 3 de daño por turno durante 3 turnos; se acumula y, con un golpe crítico, queda permanente."]},
    "Ráfaga de cortes": {antes: "Tres cortes seguidos en un sol", detalle: "Tres cortes seguidos en un solo ataque con su arma: si pega, suma +2 dados de su arma. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: ["Los +2 dados son los otros dos cortes; la Defensa se resta una sola vez.", "Los efectos al golpear de su arma se tiran tres veces, uno por corte.", "Su Perfora vale en cada corte (con Perfora 1, pasan al menos 3)."]},
    "Ráfaga de zarpazos": {antes: "Tres zarpazos seguidos en un s", detalle: "Tres zarpazos seguidos en un solo ataque con su arma: si pega, suma +2 dados de su arma. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: ["Los +2 dados son los otros dos zarpazos; la Defensa se resta una sola vez.", "Los efectos al golpear de su arma se tiran tres veces, uno por zarpazo.", "Su Perfora vale en cada zarpazo (con Perfora 1, pasan al menos 3)."]},
    "Aguja en el piso": {antes: "Clava una aguja envenenada en ", detalle: "Clava una aguja envenenada en una casilla dentro de su Rango: al pisarla, 1d8+2 de daño con Perfora 2 y, si lo lastima, Veneno 5. Cuesta 2 No2 y 2 SP, o cooldown 3.",
      reglas: ["Si queda en el cono de visión de un rival, se avisa: si la pone igual, ese rival la ve.", "Perfora 2: 2 puntos pasan siempre la Defensa.", "El Veneno 5 no se resiste; si un escudo se come el pinchazo entero, el veneno no entra.", "Se detecta con Percepción contra su Destreza."]},
    "Abrojos": {antes: "Desparrama abrojos en una flor", detalle: "Desparrama abrojos en una flor de 7 casillas dentro de su Rango: quien los pisa recibe 2d6+2 de daño y queda Rengo 2 turnos. Quedan 3 turnos en el piso. Cuesta 2 No2 y 2 SP, o cooldown 3.",
      reglas: ["Si queda en el cono de visión de un rival, se avisa: si los pone igual, ese rival los ve.", "🟩 Al pisar cualquiera de las 7, a todos los que están encima: el daño, menos su Defensa.", "El Rengo entra aunque la armadura pare el golpe (se le pegan a los pies); se resiste con Res.CC contra la Destreza de quien los puso.", "Cada paso sobre los abrojos le renueva el Rengo sin volver a tirar.", "Se detectan con Percepción contra su Destreza."]},
    "Cordón oculto": {antes: "Tiende un cordón a ras del pis", detalle: "Tiende un cordón a ras del piso, una línea de 4 casillas dentro de su Rango: el rival que lo pisa tropieza y, si pierde, queda Sentado y Tropezado. No hace daño. Cuesta 1 No2 y 3 SP, o cooldown 2.",
      reglas: ["Si queda en el cono de visión de un rival, se avisa: si lo pone igual, ese rival lo ve.", "Solo lo disparan sus rivales.", "El que lo pisa avanza una casilla en la dirección en que venía (si hay lugar) y tira Agilidad contra la Destreza de quien lo tendió; si gana, cae parado y no pasa nada.", "Tropezado: no puede moverse más en este turno (puede levantarse y usar el resto de sus No2 ahí mismo).", "Se detecta con Percepción contra su Destreza."]},
    "Polvo cegador": {antes: "Esconde bolsitas de polvo (pim", detalle: "Esconde bolsitas de polvo en una flor de 7 casillas dentro de su Rango: al pisar el centro, Ceguera 1 turno a todos los de adentro. Sin daño. Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["Si queda en el cono de visión de un rival, se avisa: si las pone igual, ese rival las ve.", "🎯 Se dispara solo al pisar la casilla del centro (las otras 6 no la activan); el polvo se levanta en las 7.", "Ceguera: ve solo a 2 casillas, y su Probabilidad de Golpe y su Probabilidad de Golpe especial van a la mitad.", "Se resiste con Res.CC contra la Destreza de quien las escondió.", "Se detecta con Percepción contra su Destreza."]},
    "Degollar": {antes: "Un tajo devastador: un ataque ", detalle: "Un tajo devastador: un ataque con su arma con +4 a la Probabilidad de Golpe, +7 al daño, Crítico frecuente +1 y Crítico potente +3; después termina su turno y queda Expuesto. Cuesta lo de un ataque y 4 SP, o cooldown 4.",
      reglas: ["Pegue o no, termina su turno y pasa al final del orden de turnos.", "Expuesto hasta que empieza su próximo turno: su Evasión a la mitad y sin poder reaccionar con nada que cueste No2."]},
    "Dash": {antes: "Avanza 3 casillas en línea rec", detalle: "Avanza 3 casillas en línea recta, gratis y sin dar ataques de oportunidad, y puede atravesar a un rival pegándole al pasar. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["Al atravesar a un rival avanza una casilla más y le pega: un ataque con su arma con +2 a la Probabilidad de Golpe y +1 a la Fuerza del golpe contra el Bloqueo; cuesta lo de un ataque.", "Si el rival lo para con Parry o lo bloquea, el Dash se corta: se queda en la casilla de antes de él.", "Lo frenan los Sólidos, las paredes y un segundo token."]},
    "Finta": {antes: "Amaga para un lado y pega por ", detalle: "Amaga para un lado y pega por el otro: un ataque con su arma con +2 a la Probabilidad de Golpe y +1 al daño que no se puede parar con Parry. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: ["Sin Parry tampoco hay Bloqueo: al rival solo le queda esquivarlo.", "Es el golpe contra el que ataja bien."]},
    "Bomba de humo": {antes: "Revienta una bomba de humo a s", detalle: "Revienta una bomba de humo a sus pies: una nube de 7 casillas que tapa la vista, entra en Sigilo y se mueve hasta 3 casillas gratis. Cuesta 3 No2 y 3 SP, o cooldown 3.",
      reglas: ["La nube es de diámetro 3 y dura hasta su próximo turno; tapa la vista desde afuera.", "Entra en Sigilo aunque lo estén mirando; el que está pegado, adentro del humo, lo sigue viendo y lo descubre.", "El movimiento es gratis y sin ataques de oportunidad.", "El combo: en el próximo turno, la puñalada por la espalda."]},
    "Bolsillo ajeno": {antes: "Le mete la mano en el cinturón", detalle: "Le mete la mano en el cinturón a un rival pegado: su Sigilo contra la Percepción del rival; si gana, se lleva una unidad al azar del cinturón y 1d12 × su nivel de oro, y se aleja hasta 3 casilleros. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["+2 si viene en sigilo y +2 por la espalda (se suman).", "Lo robado (una poción, un consumible) lo puede usar y, si lo atrapan, vuelve en el botín. Además se lleva oro, 1d12 × su nivel (el doble si el cinturón estaba vacío; hasta lo que tenga): si escapa, se lo lleva todo; si cae, lo devuelve en su botín.", "La huida es sin dar ataque de oportunidad, pagando el movimiento.", "En sigilo es en secreto: el rival tira Percepción sin saber para qué; si lo pesca, pierde el sigilo y queda Marcado 2 turnos.", "Arranca la pelea en espera.", "⚙ La tirada, el robo (ítem u oro), el aviso a la ficha, la huida y el secreto."]},
    "Golpe desesperado": {antes: "Un golpe con lo que le queda: ", detalle: "Un golpe con lo que le queda: un ataque con su arma que pega más cuanto menos vida tiene. Cuesta lo de un ataque y 3 SP, o cooldown 2.",
      reglas: ["Con más de la mitad de la vida: Crítico frecuente +1, Crítico potente +2 y +1 al daño.", "Con la mitad o menos: Crítico frecuente +2, Crítico potente +4 y +3 al daño.", "Con un cuarto o menos: además +2 a la Probabilidad de Golpe."]},
    "Salto": {antes: "Salta por encima de lo que hay", detalle: "Salta hasta 3 casillas por encima de lo que haya y, al caer, puede atacar con +1 a la Probabilidad de Golpe y Crítico frecuente +1. Sirve para entrar y para salir. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Un salto de 1,5 metros de altura: cae en cualquier casilla libre a 3 o menos, por encima de los tokens (pasar por encima de algo sólido lo decide la mesa), sin gastar No2 de movimiento ni dar ataques de oportunidad.", "Al caer pregunta «¿Atacar?»: si sí, ataca con su arma a un rival pegado; si no, solo saltó: paga 1 No2 y el cooldown o el SP quedan cobrados."]},
    "Puñalada por la espalda": {antes: "Un ataque con su arma desde el", detalle: "Un ataque con su arma desde la espalda del objetivo, con +1 dado de su arma al daño y Crítico frecuente +1. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Suma además el +1 a la Probabilidad de Golpe de todo ataque por la espalda.", "A la espalda se llega en sigilo, con Paso ligero o con el objetivo flanqueado (si no, el objetivo se da vuelta).", "Si no está en la espalda, avisa y deja atacar igual, sin el bono."]},
    "Mordida a traición": {antes: "Muerde desde el punto ciego de", detalle: "Muerde desde la espalda del objetivo: un ataque con su arma con +1 dado de su arma al daño y Crítico frecuente +1. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Suma además el +1 a la Probabilidad de Golpe de todo ataque por la espalda.", "A la espalda se llega en sigilo, con Paso ligero o con el objetivo flanqueado (si no, el objetivo se da vuelta).", "Si no está en la espalda, avisa y deja atacar igual, sin el bono."]},
    // 🏹 Rango, 🛡 Tanque, 🐾 Bestia y otras
    "Disparo señalador": {antes: "Un disparo con su arma que señ", detalle: "Un disparo con su arma que señala a la presa: si pega, además del daño, el objetivo queda Presa 2 turnos y Marcado. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["Presa: su Evasión baja 1 y todo el que lo ataca le hace +2 de daño.", "Marcado: no se puede esconder y se lo ve aunque haya niebla."]},
    "Apuntar a la cabeza": {v: 2, antes: "Apunta con calma: este turno n", detalle: "Apunta con calma y termina su turno: su próximo disparo con un arma a distancia suma +2 a la Probabilidad de Golpe, Crítico frecuente +1 y Crítico potente +3. Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["Tiene que ser lo último que haga: al usarla queda Apuntando a la cabeza y el turno pasa solo al siguiente (avisa antes).", "El bono vale para el próximo disparo, en un turno siguiente, y se gasta al disparar.", "Si antes le hacen daño (que le llegue a la vida), pierde la puntería."]},
    "Red tendida": {v: 2, antes: "Tiende una red oculta en una f", detalle: "Tiende una red oculta en una flor de 7 casillas dentro de su Rango: al pisar cualquiera de las 7, la red cae sobre todas y el que no se escurre queda Inmovilizado. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["Si queda en el cono de visión de un rival, se avisa: si la pone igual, ese rival la ve.", "Al caer, cada uno tira Fuerza contra la Destreza del cazador para escurrirse antes de que caiga.", "Inmovilizado 1 turno: si la pisó en su propio turno, lo que queda de ese turno; si le cayó fuera de su turno, el siguiente entero.", "🔓 Soltarse: Fuerza contra su Destreza, 1 No2 por intento, recién desde el turno siguiente al que lo atrapó.", "Se detecta con Percepción contra su Destreza."]},
    "Cebo": {v: 2, antes: ["Semientierra algo que parece d", "Semientierra algo que brilla y p"], detalle: "Semientierra algo que brilla y parece de mucho valor en una casilla de su Rango que vea: durante 3 turnos, los rivales que lo ven y no resisten quedan tentados: en su turno caminan hacia el brillo. Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["Alcance de la tentación: los rivales que lo ven, a 4 casillas o menos (flor de diámetro 9).", "Tiran Res.Mt contra la Destreza del cazador al ponerlo y al empezar cada uno de sus turnos; empate: no se tienta.", "El que pierde queda tentado: al empezar su turno camina hasta 3 casillas hacia el brillo, gratis y sin ataques de oportunidad; lo que pise en el camino lo toca.", "Pegado al brillo puede levantarlo (🪨 en el primer anillo de su token): es una roca pintada y desaparece.", "La Res.Mt se tira en el cuadro del duelo, cada uno con su botón."]},
    "Cepo del cazador": {v: 2, antes: "Esconde un cepo en una casilla", detalle: "Esconde un cepo en una casilla de su Rango: quien lo pisa recibe 3d6 de daño (menos su Defensa) y queda Inmovilizado. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["Si queda en el cono de visión de un rival, se avisa: si la pone igual, ese rival la ve.", "No se esquiva ni se resiste: el cepo agarra.", "Inmovilizado 1 turno: si la pisó en su propio turno, lo que queda de ese turno; si le cayó fuera de su turno, el siguiente entero.", "🔓 Soltarse: Fuerza contra la Destreza del cazador, 1 No2 por intento, recién desde el turno siguiente al que lo atrapó; cada intento fallido le hace 1d6 de daño directo.", "Se detecta con Percepción contra su Destreza."]},
    "Mina del cazador": {antes: "Entierra una mina en una flor ", detalle: "Entierra una mina en una flor de 7 casillas de su Rango: al pisar el centro explota en las 7, con 2d6+2 de fuego directo y Pajaritos 2 turnos. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["Si queda en el cono de visión de un rival, se avisa: si la pone igual, ese rival la ve.", "Solo se dispara al pisar la casilla del centro; las otras 6 no la activan.", "La explosión alcanza también a sus aliados.", "El fuego va directo a la vida: no lo frena la Defensa; la Res. fuego le resta.", "Pajaritos se resiste con Res.CC contra la Destreza del cazador; el daño entra igual.", "Se detecta con Percepción contra su Destreza."]},
    "Escupitajo ácido": {antes: "Le escupe ácido a un rival den", detalle: "Le escupe ácido a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 de daño ácido y Armadura rota. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño ácido lo frenan la Defensa especial y la resistencia al ácido.", "Armadura rota 1, y una más por cada 5 de daño que le entra."]},
    "Vigilancia": {v: 2, antes: "Se queda atento con el arma li", detalle: "Se queda atento con el arma lista hasta su próximo turno: al primer rival que se mueva a la vista y al alcance de su arma lo frena con un disparo con +2 a la Probabilidad de Golpe. Al hacer ese disparo se termina la vigilancia. Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["Es su ataque del turno.", "El rival tiene que estar a la vista y con línea de tiro libre; se frena ahí.", "El disparo es un duelo normal, que paga los No2 de un ataque.", "Quien ya estaba adentro, solo si se mueve.", "Si lo deja pasar, sigue vigilando."]},
    "Ráfaga encadenada": {antes: "Se prepara para encadenar disp", detalle: "Se prepara para encadenar disparos: sus próximos 3 disparos a distancia al mismo blanco, en este turno, van cada vez mejor. Cuesta 3 SP, o cooldown 3.",
      reglas: ["El 2.º disparo suma +1 a la Probabilidad de Golpe y un dado más del arma; el 3.º, +2 y dos dados más.", "Cada disparo paga sus No2 como siempre.", "Si cambia de blanco o de arma se corta, y se termina al empezar su próximo turno.", "Prepararla no gasta su ataque."]},
    "Disparo y repliegue": {antes: "Se reacomoda y dispara: primer", detalle: "Se reacomoda y dispara: primero se mueve hasta 2 casilleros gratis y después ataca con su arma con +2 al daño. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["El movimiento no gasta No2 ni da ataque de oportunidad; puede no moverse."]},
    "Flecha que atraviesa": {antes: "Un disparo que atraviesa: un a", detalle: "Un disparo que atraviesa: un ataque con su arma a distancia con +2 al daño que, pegue o no, sigue derecho y le pega también al primero que haya detrás. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["El de atrás tiene que estar en la misma línea y dentro de su Rango; puede ser un aliado.", "Un Sólido o una pared lo frenan.", "El segundo se defiende contra la misma tirada y recibe el daño entero, sin los efectos especiales."]},
    "Tiro que derriba": {antes: "Un disparo que lo tira al piso", detalle: "Un disparo que lo tira al piso: un ataque con su arma; si pega, lo empuja 1 casilla y queda Sentado. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: ["El empuje es lejos del tirador; si choca contra algo, el daño de colisión de siempre.", "Sentado: levantarse le cuesta No2."]},
    "Tiro al arma": {antes: "Un disparo a la mano: un ataqu", detalle: "Un disparo a la mano: un ataque con su arma con +2 a la Probabilidad de Golpe; si pega, lo que tiene en la mano sale volando 2 casillas. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: ["Lo que vuela es un arma o un escudo, a una casilla al azar (la ruleta del Desarmar).", "Queda sin arma hasta que la levante (1 No2, estando encima o al lado)."]},
    "Tiro certero": {antes: "Un disparo que busca el hueco ", detalle: "Un disparo que busca el hueco de la armadura: un ataque con su arma con +1 a la Probabilidad de Golpe, Perfora 3 y Crítico frecuente +2. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: ["Perfora 3: 3 puntos del daño pasan la Defensa siempre."]},
    "Abanico": {antes: "Suelta un abanico de flechas h", detalle: "Suelta un abanico de flechas en cono al frente: su Probabilidad de Golpe, una sola vez, contra la Evasión de cada rival del cono, y a los que les gana les hace el daño de su arma. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: ["El cono va hacia donde mira y tiene 16 casillas.", "El daño lo frena la Defensa.", "Un cono no se esquiva corriendo.", "No afecta a sus aliados."]},
    "Clavar a la pared": {antes: "Un disparo que lo clava: un at", detalle: "Un disparo que lo clava: un ataque con su arma con +3 a la Probabilidad de Golpe; si pega, lo empuja hasta 3 casillas, y si choca contra algo sólido queda clavado: Inmovilizado 3 turnos. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: ["El empuje es lejos del tirador.", "Algo sólido: una pared, un Sólido, la colisión del mapa. Al chocar recibe el daño de colisión de siempre.", "Al empezar su turno puede soltarse, gratis, con Fuerza contra el PdG con que le pegaron; un aliado pegado puede ayudarlo.", "Contra otro token, solo el choque."]},
    "Mantener a raya": {antes: "Un disparo para que no se acer", detalle: "Un disparo para que no se acerque: un ataque con su arma con +2 al daño; si pega, lo empuja 2 casillas y queda Lento 2 turnos. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: ["El empuje es lejos del tirador; si choca contra algo, el daño de colisión de siempre.", "Lento: el primer casillero que mueve en cada turno le cuesta el doble de No2."]},
    "Golpe en la sien": {antes: "Un golpe seco a la cabeza: un ", detalle: "Un golpe seco a la cabeza: un ataque con su arma; si pega, su Fuerza contra la Res.CC del golpeado, y si no le llega queda con Stun 1 turno. Cuesta lo de un ataque y 3 SP, o cooldown 4.",
      reglas: ["Stun: se queda sin No2 ese turno.", "Empate: no queda aturdido.", "No le hace nada a quien tiene Inmunidad a CC o es Invulnerable, ni a un jefe (Protección de jefe)."]},
    "Chillido": {antes: "Mal herida, chilla y llama a o", detalle: "Mal herida, chilla y llama a otra: aparece una más donde el GM elija, con la vida llena. Una vez por combate. Cuesta 2 No2.",
      reglas: ["La que aparece también puede chillar.", "Se usa con la mitad de la vida o menos; con más, avisa y deja usarlo igual."]},
    "Cambio de guardia": {antes: "Elige dos aliados cualesquiera", detalle: "Elige dos aliados dentro de su Rango (él puede ser uno) e intercambian sus lugares en el orden de turnos desde la próxima ronda. Cuesta 1 No2 y 4 SP, o cooldown 3.",
      reglas: ["Cuenta como el efecto de orden de la ronda de los dos (como mucho uno por ronda).", "⚙ En el mapa: el GM elige los dos creeps con un clic y el cambio se hace al empezar la próxima ronda.", "✋ Con un personaje o una invocación, lo resuelve la mesa."]},
    "Milagro": {antes: "Un milagro que cierra las heri", detalle: "Un milagro que cierra las heridas y limpia a todos: en una flor de diámetro 5 dentro de su Rango, cura 3d8 a cada aliado adentro (él incluido) y le saca su estado malo más reciente. Cuesta 2 No2 y 10 SP, o cooldown 5.",
      reglas: ["La flor de diámetro 5 son 19 casillas.", "Cura con una sola tirada para todos: todos se curan lo mismo.", "Sobre alguien caído no hace nada (no lo levanta)."]},
    "Escudo elemental": {antes: "A un aliado (o a sí mismo) o a", detalle: "Rodea a alguien de su Rango (un aliado, él mismo o un rival) con un anillo de un elemento en las 6 casillas de al lado, 2 turnos: quien entra o empieza su turno ahí recibe 1d6 de ese elemento, con su efecto. Cuesta 2 No2 y 4 SP, o cooldown 3.",
      reglas: ["Sin tirada. El anillo sigue a quien lo lleva durante 2 turnos de él.", "El elemento: 🎰 al azar (lo elige el rodillo) o eligiéndolo, por 1 SP más (con cooldown, 1 turno más).", "Efectos: 🔥 fuego ×1,5 · ❄ hielo, Escarcha · ⚡ eléctrico, salta (solo a los de afuera del anillo: nunca a otro que ya recibió el golpe del escudo) y puede paralizar · 🧪 ácido, Armadura rota · ☠ tóxico, Veneno (mínimo 2) · ☀ luz, Marcado y Luz sanadora (se cura quien lleva el escudo) · 🌑 siniestro, Herida sombría y Punto débil 2 turnos.", "Entrar: caminando, o porque el anillo le llega cuando el otro se mueve. Salir y volver a entrar quema otra vez; moverse de una casilla del anillo a otra, no.", "Solo le pega a los del bando contrario a quien tiró el escudo (sin fuego amigo), sea quien sea quien lo lleve; nunca a quien lo lleva. La excepción es el agua: el salto del rayo por un charco conduce a todos los que estén parados en él, aliados incluidos.", "El daño es directo: solo lo frena la resistencia a ese elemento.", "Lo que deja el elemento (Escarcha, Parálisis, Veneno, Marcado, Herida sombría…) se resiste con la Res.Esp contra el Efecto especial de quien tiró el escudo, en el cuadro del duelo, cada uno con su botón (empate: gana el escudo); la Armadura rota del ácido entra siempre.", "Si no lo resiste, la chance de la Parálisis del eléctrico la tira, también en el cuadro del duelo, quien maneja a quien tiró el escudo.", "Si ya tenía un escudo elemental, el nuevo lo reemplaza.", "Es su acción de ataque del turno."]},
    // (🧩 Excavar por piezas, 2026-12-11: los textos van en la receta)
    // 🔮 Mago
    "Bola de fuego": {antes: "Una explosión de fuego en flor", detalle: "Una explosión de fuego en flor de diámetro 3, con el centro dentro de su Rango: su PdG especial contra la Evasión de cada uno; al que no se salva, 2d6 más un cuarto de su Efecto especial de fuego y Quemadura. Cuesta 4 No2 y tanto SP como su Especial, o cooldown 3.",
      reglas: ["El área: flor de diámetro 3 (7 casillas).", "Quien gana la Evasión tiene dodge roll para salir del área.", "El daño de fuego lo frenan la Defensa especial y la resistencia al fuego."]},
    "Cadena de rayos": {antes: "Lanza un rayo a un rival dentr", detalle: "Lanza un rayo a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d4 de daño eléctrico y 20 % de Parálisis 1 turno, y lo que entró salta al rival más cercano. Cuesta 3 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño eléctrico lo frenan la Defensa especial y la resistencia eléctrica.", "El salto: al rival más cercano a 4 casillas o menos, con la mitad de lo que entró, sin repetir, hasta llegar a 1.", "En un charco, corre por el agua."]},
    "Zap": {antes: "Un chispazo a un rival dentro ", detalle: "Un chispazo a un rival dentro de su Rango que no se esquiva: 1d4 de daño eléctrico directo y Parálisis 1 turno, y lo que entró salta al rival más cercano. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["Directo: no lo frenan la Defensa ni la Defensa especial; sí la resistencia eléctrica.", "La Parálisis se resiste: la Resistencia al control (Res.CC) del objetivo contra la Probabilidad de Golpe especial del que lo lanza.", "El salto: al rival más cercano a 4 casillas o menos, con la mitad de lo que entró, sin repetir, hasta llegar a 1.", "Al primero que alcanza el salto, 50 % de Parálisis; al segundo, 25 %.", "En el agua, el doble de chance."]},
    "Hálito polar": {antes: "Exhala un aliento helado en co", detalle: "Exhala un aliento helado en cono al frente: su PdG especial contra la Evasión de cada rival del cono; al que no se salva, 2d4 más un cuarto de su Efecto especial de hielo y Escarcha. Cuesta 3 No2 y tanto SP como su Especial, o cooldown 3.",
      reglas: ["El cono: 16 casillas. Tira su Probabilidad de Golpe especial una sola vez para todos.", "Quien le gana tiene un dodge roll: si sale del cono moviéndose, se salva; si sigue adentro, le pega igual.", "El daño de hielo lo frenan la Defensa especial y la resistencia al hielo.", "Escarcha: −1 a sus No2 máximos, 2 turnos."]},
    "Andanada arcana": {antes: "Tres misiles arcanos, de a uno", detalle: "Tres misiles arcanos, de a uno, a rivales dentro de su Rango: cada uno es su PdG especial contra la Evasión y, si pega, 1d6 + 4 de daño arcano. Cuesta 3 No2 y 9 SP, o cooldown 3.",
      reglas: ["El daño arcano lo frena la Defensa especial.", "Cuando termina un misil, elige a quién va el siguiente (puede ser el mismo)."]},
    "Lluvia de escarcha": {antes: "Una lluvia de escarcha en un á", detalle: "Una lluvia de escarcha en un área de diámetro 5, con el centro dentro de su Rango: su PdG especial contra la Evasión de cada uno; al que no se salva, 2d4 más un cuarto de su Efecto especial de hielo, y el suelo queda congelado 2 turnos. Cuesta 4 No2 y tanto SP como su Especial, o cooldown 3.",
      reglas: ["El área: diámetro 5 (19 casillas). También les pega a sus aliados.", "Quien gana la Evasión tiene dodge roll para salir del área.", "El daño de hielo lo frenan la Defensa especial y la resistencia al hielo.", "El hielo: quien está parado cuando aparece, y después por cada paso que da sobre él, tira Agilidad contra su Efecto especial o resbala y queda Sentado.", "Al derretirse queda un charco de agua que no se va: el rayo pega más y paraliza más fácil a quien está parado ahí; el fuego lo seca."]},
    "Tormenta arcana": {antes: "Marca el centro de un área de ", detalle: "Sobre un área de diámetro 5 dentro de su Rango caen 1d20 proyectiles arcanos al azar sobre los que están adentro; cada uno recibe Nd4+1, directo a la vida. Cuesta 5 No2 y 15 SP, o cooldown 4.",
      reglas: ["El área: diámetro 5 (19 casillas). Les caen a rivales y aliados (a él no).", "Primero tira cuántos caen (1d20); después, de a uno, cada uno de los de adentro elige si intenta salir con un dodge roll; recién ahí caen los proyectiles sobre los que quedaron.", "N = los proyectiles que le tocaron; el +1 va una sola vez.", "Directo: ni Defensa ni Defensa especial."]},
    "Cascotazo": {antes: "Le tira un cascote a un rival ", detalle: "Le tira un cascote a un rival dentro de su Rango: su PdG contra la Evasión; si pega, 2d6 más su Efecto especial de daño físico y Demora 2. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño físico lo frena la Defensa; puede ser crítico, como un arma de Tipo 10.", "Demora 2: baja 2 lugares en el orden de turnos."]},
    "Meteoro": {antes: "Señala un punto dentro de su R", detalle: "Señala un punto dentro de su Rango: una sombra cubre el suelo y, al empezar su próximo turno, cae el meteoro: 4d6 de daño físico y 2d6 de fuego a quien siga adentro. Cuesta 2 No2 y 5 SP, o cooldown 3.",
      reglas: ["La sombra: diámetro 5, a la vista de todos.", "Cuando cae, todos los que sigan adentro (también sus aliados) tienen un dodge roll para salir.", "El daño físico lo frena la Defensa; el de fuego es directo, menos la resistencia al fuego.", "Es su ataque del turno.", "Si él cae antes, la sombra se disipa."]},
    "Lanza arcana": {antes: "Dispara una lanza arcana en lí", detalle: "Dispara una lanza arcana en línea recta, tan larga como su Rango, que atraviesa a todos: al que no la esquiva, 3d6 de daño arcano y Deslumbrado 2 turnos. Cuesta 2 No2 y 4 SP, o cooldown 3.",
      reglas: ["Sale desde él hacia donde apunte y alcanza a todos los de la línea, también a sus aliados.", "Tira su Probabilidad de Golpe especial una sola vez y cada uno se defiende con su Evasión.", "El daño arcano lo frena la Defensa especial.", "Deslumbrado: su Resistencia especial baja 2."]},
    "Ráfaga de viento": {antes: "Suelta una ráfaga de viento en", detalle: "Una ráfaga de viento en cono al frente: su PdG especial contra la Evasión de cada rival del cono; al que no la esquiva, 1d6 de daño arcano, lo empuja 3 casillas y queda Sentado. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El cono: 16 casillas. No afecta a sus aliados.", "El daño arcano lo frena la Defensa especial.", "El empuje es lejos del mago; si choca contra algo, el daño de colisión de siempre.", "Sentado: levantarse le cuesta No2.", "Además apaga el fuego y despeja la niebla, las nubes y los gases de las casillas del cono (si cubre media nube, se lleva solo esa mitad)."]},
    "Nova arcana": {antes: "Estalla en energía arcana alre", detalle: "Estalla en energía arcana alrededor suyo: su PdG especial contra la Evasión de cada rival pegado; al que no lo esquiva, 2d6 de daño arcano y lo empuja 2 casillas. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["Alcanza las 6 casillas de al lado. No afecta a sus aliados.", "El daño arcano lo frena la Defensa especial.", "El empuje es lejos del mago; si choca contra algo, el daño de colisión de siempre."]},
    "Parpadeo": {antes: "FLASH (se puede usar en cualqu", detalle: "⚡ Flash. Se teletransporta hasta 3 casillas, a una casilla libre, sin dar ataques de oportunidad: el mago que se zafa cuando lo acorralan. Cuesta 4 SP, o cooldown 2.",
      reglas: ["Se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Prisión de hielo": {antes: "Encierra a un rival en hielo, ", detalle: "Encierra a un rival en hielo, dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d4 de daño de hielo y queda Inmovilizado hasta 2 turnos. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño de hielo lo frenan la Defensa especial y la Res. hielo.", "Al empezar su turno puede romper el hielo, gratis, con Fuerza contra el Efecto especial del mago; un aliado pegado puede ayudarlo."]},
    "Portal trampa": {antes: "Deja un portal oculto en una c", detalle: "Deja un portal oculto en una casilla dentro de su Rango que lleva a quien lo pisa a otra casilla a 4 o menos, y llega Expuesto. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El destino lo elige al ponerlo.", "Quien lo pisa puede aferrarse al suelo: su Resistencia especial contra el Efecto especial del mago; si gana, no se lo lleva.", "Expuesto, hasta que empieza su próximo turno: su Evasión a la mitad y sin poder reaccionar con nada que cueste No2.", "Se detecta con Percepción contra su Efecto especial."]},
    "Intercambio arcano": {antes: "Elige a alguien dentro de su R", detalle: "Elige a alguien dentro de su Rango y cambian de lugar. A un aliado le entra directo; a un rival, su PdG especial contra su Resistencia especial. Cuesta 2 No2 y 5 SP, o cooldown 3.",
      reglas: ["Cada uno queda en la casilla del otro.", "Si gana el rival, no pasa nada.", "Nadie da ni recibe ataques de oportunidad por el cambio.", "⚙ El mapa los cambia de lugar."]},
    "Misil arcano": {antes: "Un misil de magia pura a un ri", detalle: "Un misil de magia pura a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de daño arcano directo. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.",
      reglas: ["Directo: no lo frena la Defensa especial."]},
    "Lengua de fuego": {antes: "Una lengua de fuego a un rival", detalle: "Una lengua de fuego a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de fuego y Quemadura. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.",
      reglas: ["El daño de fuego lo frenan la Defensa especial y la resistencia al fuego."]},
    "Dardo helado": {antes: "Un dardo helado a un rival den", detalle: "Un dardo helado a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de hielo y Escarcha. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.",
      reglas: ["El daño de hielo lo frenan la Defensa especial y la resistencia al hielo.", "Escarcha: 1, y una más cada 5 de daño que entra."]},
    "Centella": {antes: "Una centella a un rival dentro", detalle: "Una centella a un rival dentro de su Rango que no se esquiva: 1d6 más un cuarto de su Efecto especial de daño eléctrico, que salta al rival más cercano, y puede paralizarlo. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.",
      reglas: ["El daño eléctrico lo frenan la Defensa especial y la resistencia eléctrica.", "El salto: al rival más cercano a 4 casillas o menos, con la mitad de lo que entró, sin repetir, hasta llegar a 1.", "La Parálisis: su Probabilidad de Golpe especial contra la Resistencia al control (Res.CC) del objetivo; si gana, 50 % de Parálisis 1 turno."]},
    "Mancha corrosiva": {antes: "Una mancha corrosiva a un riva", detalle: "Una mancha corrosiva a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de daño ácido y Armadura rota. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.",
      reglas: ["El daño ácido lo frenan la Defensa especial y la resistencia al ácido.", "Armadura rota: 1, y una más cada 5 de daño que entra."]},
    "Ponzoña": {antes: "Una ponzoña a un rival dentro ", detalle: "Una ponzoña a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 más un cuarto de su Efecto especial de daño tóxico y Veneno. Cuesta 2 No2 y tanto SP como su Especial, o cooldown 4.",
      reglas: ["El daño tóxico lo frenan la Defensa especial y la resistencia al tóxico.", "Veneno: 2 stacks, y uno más cada 5 de daño que entra."]},
    "Misil elemental": {antes: "Un misil del elemento que elij", detalle: "Un misil del elemento que elija al lanzarlo: hace lo mismo que el misil de ese elemento, pero cuesta 1 No2 y 2 SP más. Cuesta 3 No2 y su Especial + 2 SP, o cooldown 4.",
      reglas: ["✨ Arcano (directo), como el Misil arcano.", "🔥 Fuego (Quemadura), como la Lengua de fuego.", "❄ Hielo (Escarcha), como el Dardo helado.", "⚡ Eléctrico (no se esquiva, salta y puede paralizar), como la Centella.", "🧪 Ácido (Armadura rota), como la Mancha corrosiva.", "☠ Tóxico (Veneno), como la Ponzoña."]},
    "Descarga arcana": {antes: "Junta energía mirando a un riv", detalle: "Junta energía mirando a un rival y queda con Carga arcana; en su próximo turno la descarga: su PdG especial contra la Evasión, 4d6 de daño arcano. Cuesta 1 No2 y 3 SP, o cooldown 3; descargarla, 2 No2 y 3 SP.",
      reglas: ["El turno en que la carga no ataca (es su ataque del turno).", "Carga arcana: una luz lo recubre; brilla y se lo ve aunque esté en la niebla, como Marcado. La Mesa y la Crónica dicen a quién apunta.", "La descarga va en su próximo turno, al atacar.", "El daño arcano lo frena la Defensa especial.", "Si mientras lo carga le entran 10 de daño o más, se le corta."]},
    "Muro de fuego": {antes: "Levanta un muro de llamas en l", detalle: "Levanta un muro de llamas en línea, que empieza dentro de su Rango, durante 3 turnos: quien lo cruza o sigue adentro recibe 3d4 de fuego directo y Quemadura. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["El largo: 4 casillas o más, hasta 8; cada casilla de más cuesta 1 No2 y 1 SP más.", "Quien lo cruza, y una vez por ronda quien siga adentro (al empezar el turno de quien lo puso), recibe el daño y la Quemadura.", "Directo: no lo frena la Defensa especial; sí, en parte, la resistencia al fuego.", "Fuego amigo: le pega a cualquiera, también a los aliados de quien lo puso y a él mismo."]},
    // ✚ Support
    "¡A la carga!": {antes: "Un grito que lanza a los suyos", detalle: "Un grito que lanza a los suyos al ataque: sus aliados a 4 casillas o menos quedan con ¡A la carga! 2 turnos, +2 a la Probabilidad de Golpe, a la PdG.Esp, al daño y al Efecto especial. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["No lo alcanza a él.", "No se apila: otro grito igual renueva los turnos."]},
    "Frenesí inducido": {antes: "Le enciende la sangre a un ali", detalle: "Le enciende la sangre a un aliado (o a sí mismo) dentro de su Rango: queda Frenético 2 turnos, con +3 a la Probabilidad de Golpe y +5 al daño, pero −2 a la Evasión y −2 a la Defensa. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["Dura sus próximos 2 turnos completos: el turno en que se lo da no cuenta.", "El +3 vale también para la Probabilidad de Golpe especial.", "Se cura 4 en el momento y otra vez al empezar cada uno de sus turnos."]},
    "Levitar": {antes: "Hace flotar a un aliado (o a s", detalle: "Hace flotar a un aliado (o a sí mismo) dentro de su Rango 2 turnos: no toca el piso, +3 a la Evasión y su primer casillero de cada turno no le cuesta No2. Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["Dura sus próximos 2 turnos completos: el turno en que se lo da no cuenta.", "No tocar el piso: no lo frena el terreno, no pisa trampas y no lo tocan las zonas del suelo."]},
    "Purificar": {antes: "FLASH (se puede usar en cualqu", detalle: "⚡ Flash. Limpia a un aliado (o a sí mismo) dentro de su Rango: le saca su estado malo más reciente y lo cura 5 de vida. Cuesta 2 SP, o cooldown 3.",
      reglas: ["La cura no pasa su máximo; sobre alguien caído no cura.", "Se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Tirar la bronca": {antes: "Le tira encima la bronca de lo", detalle: "Le tira encima la bronca de los rivales a un aliado dentro de su Rango (o a sí mismo): cada rival a 3 casillas o menos de ese aliado que no resiste queda Provocado por él 2 turnos. Cuesta 2 No2 y 4 SP, o cooldown 3.",
      reglas: ["Cada rival tira su Resistencia mental contra el Efecto especial del creep.", "Provocado: su turno es para ir contra ese aliado (atacarlo o usar contra él una habilidad hostil); si no llega, acercarse.", "Al empezar su turno se le anuncia, y el aliado brilla."]},
    "Smite": {antes: "Un rayo de luz sagrada a un ri", detalle: "Un rayo de luz sagrada a un rival dentro de su Rango, que no se esquiva: 2d4 de daño de luz directo y, si no lo resiste, queda Marcado. Cuesta 1 No2 y 3 SP, o cooldown 2.",
      reglas: ["Daño directo: no lo frenan la Defensa ni la Defensa especial; sí la Res. luz. A no-muertos y demonios, ×1,5.", "Para no quedar Marcado: su Resistencia especial contra el Efecto especial del creep. Marcado dura hasta su próximo turno.", "Luz sanadora 50 %: el creep se cura la mitad (para abajo, mínimo 1) de la vida que le saca."]},
    "Destello revelador": {antes: "Un destello en una casilla den", detalle: "Un fogonazo de diámetro 5 en una casilla dentro de su Rango: todo lo oculto queda a la vista y a cada rival de adentro que no resiste le hace 1d8 de daño de luz directo. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El área: 19 casillas; no queda en el mapa.", "Los rivales de adentro quedan Marcados 2 turnos, sin tirada: salen del sigilo y se los sigue viendo aunque vuelva la niebla.", "Las trampas escondidas de los rivales quedan descubiertas.", "Para no recibir el daño: el Efecto especial del creep contra su Resistencia especial. Solo lo frena la Res. luz; a no-muertos y demonios, ×1,5.", "Un destello no se esquiva corriendo. No afecta a sus aliados.", "Luz sanadora 25 %: el creep se cura la cuarta parte (para abajo, mínimo 1) de la vida que le saca a cada uno."]},
    "Potencia": {antes: "FLASH (se puede usar en cualqu", detalle: "⚡ Flash. Un aliado (o él mismo) dentro de su Rango suma +3 a su próxima tirada, la que sea (Empower). Cuesta 2 SP, o cooldown 2.",
      reglas: ["Vale para cualquier tirada: ataque, defensa, daño o resistencia. Esa tirada lo gasta.", "Otra Potencia antes de que tire suma +3 más.", "Se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Transfusión sanguínea": {antes: "Le pasa vida de un aliado a ot", detalle: "Le pasa vida de un aliado a otro, los dos dentro de su Rango: elige quién da, quién recibe y cuánto, hasta su Especial. Cuesta 1 No2 y 3 SP, o cooldown 2.",
      reglas: ["Él puede ser cualquiera de los dos.", "Quien da queda con al menos 1 de vida; quien recibe no pasa su máximo y, si está caído, no se levanta.", "⚙ En el mapa, entre creeps: se eligen los dos con un clic y la vida se aplica sola.", "✋ A mano: con un personaje o una invocación de por medio."]},
    "Adrenalina": {antes: "A sí mismo o a un aliado dentr", detalle: "A sí mismo o a un aliado dentro de su Rango: Adrenalina, +1 a Destreza, Fuerza y Agilidad durante 2 turnos. Cuesta 1 No2 y 5 SP, o cooldown 4.",
      reglas: ["Acumulable: otra Adrenalina suma +1 más a los tres y vuelve a durar 2 turnos.", "Lenta: arranca el combate en cooldown."]},
    "Pila pila": {antes: "FLASH (se puede usar en cualqu", detalle: "⚡ Flash. Carga de energía a sí mismo o a un aliado dentro de su Rango: +2 a la Probabilidad de Golpe hasta el final de su próximo turno y le baja los cooldowns o le devuelve SP. Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["El +2 vale para la Probabilidad de Golpe común y especial, desde ya (Pila pila).", "Si trabaja con cooldown: −2 a cada cooldown activo. Si trabaja con SP: recupera 4 SP (sin pasar su máximo).", "Se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Redoble de tambores": {antes: "Un redoble que empuja a los su", detalle: "Un redoble que empuja a los suyos: sus aliados a 4 casillas o menos suman +2 No2 en su próximo turno (Redoble). Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["No lo alcanza a él.", "Los que trabajan con cooldown (no con SP) bajan además en 1 cada cooldown que tengan activo."]},
    "Arenga": {antes: "Una arenga que levanta el ánim", detalle: "Una arenga que levanta el ánimo: sus aliados a 4 casillas o menos quedan Bendecidos 3 turnos, +1 a todo para atacar y para defenderse. Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["No lo alcanza a él.", "+1 a todo: PdG, Evasión, Parry, Bloqueo, daño y resistencias.", "No se apila: otra Arenga renueva los turnos."]},
    "Oleada sanadora": {antes: "Una oleada que cierra las heri", detalle: "Una oleada que cierra las heridas: en una flor de diámetro 3 dentro de su Rango, cada aliado adentro (él incluido) se cura 1d6+4. Cuesta 2 No2 y 4 SP, o cooldown 4.",
      reglas: ["El área: 7 casillas.", "Cura como con Sanar; sobre alguien caído no hace nada."]},
    "Bálsamo": {antes: "Un bálsamo que sigue curando: ", detalle: "Un bálsamo que sigue curando: él o un aliado dentro de su Rango recupera 4 de vida al empezar cada uno de sus próximos 3 turnos (Regeneración). Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["Sobre alguien caído no levanta."]},
    "Círculo de sanación": {antes: "Marca en el piso un círculo qu", detalle: "Marca en el piso un círculo de diámetro 5 dentro de su Rango que dura 4 turnos y cura 4 de vida a sus aliados adentro, al ponerlo y al empezar cada uno de sus turnos. Cuesta 2 No2 y 4 SP, o cooldown 4.",
      reglas: ["El área: 19 casillas.", "Cura 4 veces en total, sin tirar dados, a todos sus aliados adentro (él incluido)."]},
    "Aura sanadora": {antes: "Se rodea de un aura que cura: ", detalle: "Se rodea de un aura que cura 4 de vida a sus aliados a 5 casillas o menos, al activarla y al empezar cada uno de sus turnos, durante 4 turnos. Cuesta 3 No2 y 5 SP, o cooldown 4.",
      reglas: ["Cura 4 veces en total, sin tirar dados, a todos (él incluido); el área es de diámetro 11.", "El aura se mueve con él."]},
    "Coraza de púas": {antes: "Le cubre la piel de púas a un ", detalle: "Le cubre la piel de púas a un aliado (o a sí mismo) dentro de su Rango 3 turnos: cada ataque cuerpo a cuerpo que recibe le devuelve al atacante un cuarto del golpe (Espinas). Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["El cuarto se cuenta antes de la Defensa, redondeado para arriba, y va directo a la vida.", "Solo un golpe directo: un área, un veneno, una trampa o cualquier daño indirecto no se devuelve."]},
    "Velo espejado": {antes: "Envuelve a un aliado (o a sí m", detalle: "Envuelve a un aliado (o a sí mismo) dentro de su Rango en un velo que refleja la magia 3 turnos: cada ataque de daño especial que recibe le devuelve un cuarto al que lo tiró (Espejo). Cuesta 1 No2 y 2 SP, o cooldown 3.",
      reglas: ["Daño especial: varita, báculo, habilidad o el daño elemental de un arma, a cualquier distancia.", "El cuarto se redondea para arriba y va directo a la vida.", "Solo un ataque directo a él: un área, un veneno, una trampa o cualquier daño indirecto no se devuelve."]},
    "Señalar la presa": {antes: "Señala a un rival dentro de su", detalle: "Señala a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, queda como Presa señalada y Marcado 2 turnos. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["Presa señalada: su Evasión baja 2 y todo el que lo ataca le hace +4 de daño.", "Marcado: brilla, se lo ve aunque vuelva la niebla y no puede esconderse (si estaba en sigilo, sale)."]},
    "Armas perforantes": {antes: "Le enseña a un aliado (o a sí ", detalle: "A un aliado (o a sí mismo) dentro de su Rango, 3 turnos: en cada golpe que da, 3 puntos de daño pasan siempre la Defensa y 3 su Defensa especial. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["Dura sus próximos 3 turnos completos: el turno en que se lo da no cuenta."]},
    "Ojo certero": {antes: "Le afina la puntería a un alia", detalle: "Le afina la puntería a un aliado (o a sí mismo) dentro de su Rango: Crítico frecuente +2 y Crítico potente +4 durante 2 turnos. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["Dura sus próximos 2 turnos completos: el turno en que se lo da no cuenta."]},
    "Arrojo": {antes: "Flash. Le da arrojo a un aliad", detalle: "⚡ Flash. A un aliado (o a sí mismo) dentro de su Rango: un escudo que absorbe 10 de daño y sube 1 lugar en el orden de turnos. Cuesta 3 SP, o cooldown 3.",
      reglas: ["El escudo dura hasta gastarse; otro Arrojo lo deja otra vez en 10, no se suma.", "No pasa por encima del que tiene el turno; si ya jugó esta ronda, le sirve para la próxima."]},
    "¡Al frente!": {antes: "Manda a un aliado al frente: a", detalle: "Teletransporta a un aliado dentro de su Rango a una casilla libre pegada a un rival, a 4 casillas o menos; al llegar, +2 a la Probabilidad de Golpe y +2 a la Evasión hasta el final de su próximo turno. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["A sí mismo no.", "No camina: no da ataques de oportunidad ni pisa nada en el camino; lo de la casilla de llegada sí lo toca."]},
    "Estandarte de guerra": {antes: ["Clava un estandarte de guerra ", "Clava un estandarte en una cas"], v: 2, detalle: "Clava un estandarte en una casilla libre de su Rango. Mientras siga en pie, todos sus aliados que estén a 3 casillas o menos del estandarte (él incluido) pegan mejor: +3 a la Probabilidad de Golpe y +5 al daño. Cuesta 2 No2 y 4 SP, o cooldown 4.",
      reglas: ["El estandarte es un token del bando del creep: queda quieto, no ataca y no entra en el orden de turnos.", "El área es una flor de diámetro 7 alrededor del estandarte, dibujada en el mapa.", "El +3 vale también para la Probabilidad de Golpe especial.", "No tiene turnos: dura mientras el estandarte siga en pie.", "Los rivales lo pueden romper: tiene 10 de vida por nivel del creep, sin Defensa ni resistencias, y no esquiva. Al romperse, el bonus se termina. No da experiencia ni botín.", "Las ondas, conos y áreas no lo cuentan; un ataque o una habilidad dirigida a él, sí.", "Uno por creep: si clava otro, el anterior se va."]},
    "Bendecir el arma": {antes: "FLASH (se puede usar en cualqu", detalle: "⚡ Flash. Bendice el arma de un aliado (o la propia) dentro de su Rango: su próximo ataque con arma suma un dado más del Tipo de su arma (Arma bendecida). Cuesta 2 SP, o cooldown 2.",
      reglas: ["Si no ataca, se va a los 2 turnos.", "Se puede usar en cualquier momento; en turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP."]},
    "Arma elemental": {v: 2, antes: "Le encanta el arma a un aliado", detalle: "Le encanta el arma a un aliado dentro de su Rango (o la propia) con un elemento: sus próximos 4 golpes con esa arma que peguen suman +1d6 de daño de ese elemento, con su efecto. Cuesta 2 No2 y 1 SP, o cooldown 3.",
      reglas: ["El elemento: 🎰 al azar (el rodillo lo elige) o ✋ eligiéndolo, por 1 SP más (con cooldown, 1 turno más).", "Los elementos: 🔥 fuego ×1,5 · ❄ hielo, Escarcha · ⚡ eléctrico, salta y puede paralizar · 🧪 ácido, Armadura rota · ☠ tóxico, Veneno (mínimo 2) · ☀ luz, Marcado y Luz sanadora (se cura lo que le saca) · 🌑 siniestro, Herida sombría y Punto débil 2 turnos.", "Va en UN arma: si tiene más de una en la mano, quien la usa elige cuál, y solo suma cuando pega con esa (el estado lleva su nombre: «🔥 Arma ígnea: Lanza corta»).", "Es daño directo: solo lo frena la resistencia a ese elemento.", "Un golpe que falla, o que le paran o bloquean, no se gasta. Si un ataque le pega a varios, gasta uno por cada uno.", "No vence por turnos: se apaga al cuarto golpe, al terminar el combate o si suelta el arma.", "Si ya tenía un arma elemental, la nueva la reemplaza (vuelve a 4: no se acumulan).", "Es su acción de ataque del turno.", "⚙ En el mapa: pregunta «al azar» (gira el rodillo, lo ven todos) o «elegir» (y cuál) y cobra lo de esa manera; se pone al instante, sin duelo (y pregunta el arma si tiene dos), con un aviso para quien la recibe; el +1d6 se ve en el cuadro antes de tirar y en la Mesa, y lo de cada elemento se aplica solo en el duelo."]},
    // 🕷 Debuffer
    "Sanguijuela": {antes: "Le lanza una sanguijuela al cu", detalle: "Le lanza una sanguijuela a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 de daño siniestro, se cura la mitad de lo que entró y la sanguijuela queda pegada 4 turnos. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño del golpe lo frenan la Defensa especial y la Res. siniestro; no deja Herida sombría.", "Mientras esté pegada, toda cura que reciba el objetivo se la lleva quien la lanzó, hasta su vida máxima; lo que sobra le queda como Vida extra (con su tope: el 50 % de su vida máxima).", "Al empezar cada turno del objetivo, la sanguijuela muerde: quien la lanzó tira 1d6 de daño siniestro directo (no lo frena la Defensa especial; sí la Res. siniestro) y se cura la mitad de lo que entró, para arriba.", "Después de la mordida, el objetivo puede arrancársela, gratis, con Fuerza contra el Efecto especial de quien la lanzó."]},
    "Aguja siniestra": {antes: "Le clava una aguja de sombra a", detalle: "Le clava una aguja de sombra a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 1d6 de daño siniestro directo y queda con Punto débil 2 turnos. Cuesta 1 No2 y 3 SP, o cooldown 2.",
      reglas: ["El daño no lo frena la Defensa especial; sí la Res. siniestro. Si entra, Herida sombría: no se cura hasta el final de su próximo turno.", "Punto débil: −1 a su Resistencia a crítico contra todos los Tipos, así que los críticos le entran más fácil."]},
    "Escalofrío": {antes: "Le mete un frío de sombra a un", detalle: "Le mete un frío de sombra a un rival dentro de su Rango: su PdG especial contra la Resistencia mental; si gana, 1d4 de daño siniestro directo y queda con Escalofrío. Cuesta 1 No2 y 3 SP, o cooldown 2.",
      reglas: ["El daño no lo frena la Defensa especial; sí la Res. siniestro. Si entra, Herida sombría: no se cura hasta el final de su próximo turno.", "Escalofrío: −2 a su Probabilidad de Golpe hasta el final de su próximo turno."]},
    "Punzada mental": {antes: "Le clava una punzada en la men", detalle: "Le clava una punzada en la mente a un rival dentro de su Rango: su PdG especial contra la Resistencia mental; si gana, 1d4 de daño arcano directo y queda con Mente abierta. Cuesta 1 No2 y 3 SP, o cooldown 2.",
      reglas: ["El daño no lo frena la Defensa especial; el arcano no tiene resistencia.", "Mente abierta: −2 a su Resistencia mental hasta el final de su próximo turno (así le cuesta más resistir la Confusión, el Pánico o el Sueño)."]},
    "Espina tóxica": {antes: "Le dispara una espina de energ", detalle: "Le dispara una espina de energía tóxica a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 1d4 de daño tóxico directo y Veneno 2. Cuesta 1 No2 y 3 SP, o cooldown 2.",
      reglas: ["El daño no lo frena ninguna Defensa; sí la Res. tóxico.", "El Veneno se puede tolerar: el golpeado tira su Resistencia especial contra el Efecto especial de quien la usó y, si gana, no le queda el Veneno (el daño entra igual)."]},
    "Maldición debilitante": {antes: "Le echa una maldición que lo d", detalle: "Le echa una maldición a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 1d6 de daño siniestro y queda Debilitado y Lento 2 turnos. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño lo frenan la Defensa especial y la Res. siniestro. Si entra, Herida sombría: no se cura hasta el final de su próximo turno.", "Debilitado: −1 a todas sus tiradas; otra vez, −1 más.", "Lento: el primer casillero que mueve en cada turno le cuesta el doble de No2."]},
    "Maldición tormentosa": {antes: "Le echa una maldición tormento", detalle: "Le echa una maldición tormentosa a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 1d6 de daño siniestro y queda Atormentado 3 turnos. Cuesta 2 No2 y 5 SP, o cooldown 3.",
      reglas: ["El daño lo frenan la Defensa especial y la Res. siniestro.", "Atormentado: cada acción que le cuesta No2 le saca vida al pagarla (lo que costó menos 1) y pierde 1 de vida cada 2 casillas que se mueve.", "Acumulable: otra vez, +1 a cada cosa y vuelve a durar 3 turnos."]},
    "Robar el aliento": {antes: "Le roba el aliento a un rival ", detalle: "Le roba el aliento a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 1d6 de daño siniestro y pierde 1 No2 más 1 por cada 5 de diferencia entre las tiradas. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño lo frenan la Defensa especial y la Res. siniestro.", "Los No2 nunca bajan de 0; si se queda sin No2, cae Sentado."]},
    "Maldición de la coraza": {antes: "Le maldice la armadura a un ri", detalle: "Le maldice la armadura a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, queda con Coraza maldita. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["Coraza maldita: −2 a su Defensa y −2 a su Defensa especial durante 3 turnos, contra todos."]},
    "Maldición de la sequía": {antes: ["Lo seca por dentro: tira su Pr", "Lo seca por dentro: su PdG"], detalle: "Lo seca por dentro, al revés: su PdG especial contra la Resistencia especial de un rival dentro de su Rango; si gana, queda con Sequía 2 turnos y toda cura y regeneración le saca vida en lugar de dársela. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["Sequía, 2 turnos: toda cura y regeneración le saca vida en lugar de dársela (pociones, habilidades, la de un aliado, una zona, sus pasivas y su equipo); nunca baja de 0.", "El SP que recuperaría al empezar el turno lo pierde."]},
    "Aguja del desamparo": {antes: "Le clava una aguja de energía ", detalle: "Le clava una aguja de energía a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 1d6 de daño arcano directo y lo deja Expuesto hasta su próximo turno. Cuesta 2 No2 y 5 SP, o cooldown 4.",
      reglas: ["El daño no lo frena la Defensa especial.", "Expuesto, hasta que empiece su próximo turno: su Evasión vale la mitad y no puede reaccionar con nada que cueste No2 (ni Parry, ni Bloqueo, ni ataque de oportunidad, ni dodge roll).", "Abre la puerta para que los demás le peguen."]},
    "Anulación": {antes: "A un solo blanco dentro de su ", detalle: "Deshace la magia de sus rivales sobre un solo blanco dentro de su Rango: un estado bueno mágico de un rival, una invocación, una zona, una trampa mágica o un portal. Cuesta 2 No2 y 5 SP, o cooldown 4.",
      reglas: ["Sobre un rival (personaje o creep): tira su Resistencia mental contra el Efecto especial del creep; si no la resiste, le saca uno de sus estados buenos mágicos, el que elija quien la usa (un escudo, una barrera, un arma encantada, una bendición…; no lo de su equipo ni sus pasivas).", "Sobre una invocación rival: su Efecto especial contra la Resistencia mental de su invocador; si no resiste, se desvanece.", "Sobre una casilla con una zona de sus rivales (una nube, una luz, lo que dejó un hechizo; si hay más de una, elige cuál): su Efecto especial contra la Resistencia mental de quien la creó; si gana, la zona se va entera.", "Sobre el Ojo de Kicillof: se cierra.", "Una trampa mágica o un portal de sus rivales en esa casilla también se va.", "No se esquiva.", "Todas las tiradas van en el cuadro del duelo, cada uno con su botón; contra una zona o una invocación, el empate lo gana quien la sostiene."]},
    "Tótem de silencio": {antes: "Clava un tótem de silencio en ", detalle: "Clava un tótem de silencio en una casilla libre dentro de su Rango: mientras siga en pie, sus rivales a 3 casillas o menos no pueden usar habilidades que cuestan SP. Cuesta 2 No2 y 4 SP, o cooldown 4.",
      reglas: ["El área: 3 casillas o menos alrededor del tótem (diámetro 7).", "Se les avisa; la mesa puede dejarlos igual.", "A sus aliados no los toca.", "El tótem tiene 10 de vida por nivel del creep y ninguna defensa ni resistencia (no esquiva): se le pega como a cualquier rival y, al romperse, el silencio se termina.", "Uno por creep: si clava otro, el anterior se va."]},
    "Disipar": {antes: "Deshace la magia que protege a", detalle: "Deshace la magia que protege a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, le saca uno de sus estados buenos, el que elija quien lo usa. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["Por ejemplo, un escudo, una bendición o un arma encantada.", "Lo que da su equipo o sus pasivas no se puede sacar."]},
    "Corroer": {antes: "Le arroja ácido a un rival den", detalle: "Le arroja ácido a un rival dentro de su Rango: su PdG especial contra la Evasión; si pega, 2d6 de daño ácido y Armadura rota. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño lo frenan la Defensa especial y la resistencia al ácido.", "Le carcome la armadura: Armadura rota 1, y una más por cada 5 de daño que le entra."]},
    "Cegar": {antes: "Le tira polvo o un fogonazo a ", detalle: "Le tira polvo o un fogonazo a los ojos a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 2d4 de daño arcano y queda con Ceguera 1 turno. Cuesta 2 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño lo frena la Defensa especial.", "Ceguera: ve solo a 2 casillas y su Probabilidad de Golpe (también la especial) vale la mitad."]},
    "Grito espeluznante": {antes: "Un grito que hiela la sangre: ", detalle: "Un grito que hiela la sangre: su PdG especial contra la Resistencia mental de cada rival a 3 casillas o menos; al que pierde, 1d6 de daño arcano y Pánico hasta su próximo turno. Cuesta 2 No2 y 4 SP, o cooldown 3.",
      reglas: ["No afecta a sus aliados.", "El daño lo frena la Defensa especial.", "Pánico, hasta que empieza su próximo turno: aterrado de todos sus rivales, cada casillero que mueve y que termina a 3 o menos de un rival, sin alejarse de él, le cuesta el doble de No2.", "Con Pánico, todo lo que haga contra cualquier rival va con −2 a la probabilidad de golpe y −2 al daño, común o especial."]},
    "Polen somnífero": {antes: "Sacude una nube de polen dulzó", detalle: "Sacude una nube de polen en una flor de diámetro 3 con el centro dentro de su Rango: su Efecto especial contra la Resistencia mental de cada rival adentro; el que no resiste se queda dormido 2 turnos. Cuesta 2 No2 y 4 SP, o cooldown 4.",
      reglas: ["La flor: 7 casillas.", "No afecta a sus aliados.", "Sueño, 2 turnos: no puede hacer nada y su Evasión es 1; se despierta si recibe daño o si un aliado pegado lo sacude.", "No hace daño.", "Una nube no se esquiva corriendo."]},
    "Mal de ojo": {antes: "FLASH. Después de que un perso", detalle: "⚡ Flash. Después de que un personaje a la vista y dentro de su Rango tira, le echa el mal de ojo: vuelve a hacer esa tirada, se queda con la más baja y el duelo se vuelve a resolver. Cuesta 5 SP, o cooldown 3.",
      reglas: ["Una vez por tirada.", "En turno ajeno cuesta más: con SP, el doble de SP; con turnos de espera, un 50 % más de espera (mínimo +1) y además paga su SP.", "El GM la usa desde el botón 🧿 (arriba, o al costado del duelo abierto)."]},
    "Confusión": {antes: "Le enreda la mente: tira su Pr", detalle: "Le enreda la mente a un rival dentro de su Rango: su PdG especial contra la Resistencia mental; si gana, queda Confundido 1 turno. Cuesta 2 No2 y 3 SP, o cooldown 4.",
      reglas: ["Confundido: antes de su primera acción tira 1d4: 1, decide el GM; 2, pierde el turno; 3, actúa contra un objetivo al azar; 4, actúa normal."]},
    "Tela de araña": {antes: "Escupe tela pegajosa: tira su ", detalle: "Escupe tela pegajosa a un rival dentro de su Rango: su PdG contra la Evasión; si gana, el objetivo queda Inmovilizado hasta 3 turnos. Cuesta 2 No2 y 3 SP, o cooldown 4.",
      reglas: ["Al empezar su turno, el atrapado tira Fuerza contra el Efecto especial de la criatura, gratis: si llega, se suelta.", "Un aliado pegado puede ayudarlo: al tirar para zafarse se le pregunta y, si se suma, las dos Fuerzas se suman (1 No2 cada uno).", "O en su propio turno, solo: 1 No2, su Fuerza."]},
    "Red": {antes: "Lanza una red: tira su Probabi", detalle: "Lanza una red a un rival dentro de su Rango: su PdG contra la Evasión; si gana, el objetivo queda Inmovilizado hasta 3 turnos. Cuesta 2 No2 y 3 SP, o cooldown 4.",
      reglas: ["Al empezar su turno, el atrapado tira Fuerza contra la Destreza de quien la lanzó, gratis: si llega, se suelta.", "Un aliado pegado puede ayudarlo: al tirar para zafarse se le pregunta y, si se suma, las dos Fuerzas se suman (1 No2 cada uno).", "O en su propio turno, solo: 1 No2, su Fuerza."]},
    "Extenuar": {antes: "Le carga el cuerpo a un rival ", detalle: "Le carga el cuerpo a un rival dentro de su Rango: su PdG especial contra la Resistencia especial; si gana, 2d4 de daño arcano y queda Extenuado 2 turnos. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["El daño lo frena la Defensa especial.", "Extenuado: todo lo que cuesta No2 (atacar, habilidades, Parry, consumir…) le cuesta 1 más, y al moverse, además de lo de siempre, 1 No2 más cada 2 casillas (la 2.ª, la 4.ª…)."]},
    "Nube tóxica": {antes: "Deja una nube tóxica de diámet", detalle: "Deja una nube tóxica de diámetro 3 en una casilla dentro de su Rango, 4 turnos: a cada rival que la toca le tira su Efecto especial contra la Resistencia especial; si no resiste, 2d4 de daño tóxico directo y Veneno 3. Cuesta 1 No2 y 3 SP, o cooldown 3.",
      reglas: ["La nube: 7 casillas, en el piso y en el aire.", "Afecta a cada rival que está adentro cuando aparece, que entra o que sigue adentro al empezar el turno de quien la puso (una vez por ronda).", "El daño solo lo frena la resistencia al tóxico.", "Al envenenado no le tira ni le hace daño: cada vez que lo afecta (al entrar o en cada vuelta de la nube) le suma 1 stack de Veneno.", "Quien la resistió (o ya no está envenenado) vuelve a tirar cada vez.", "No afecta a sus aliados.", "⚙ En el mapa: la nube se expande como un gas desde el punto marcado y, recién al terminar, cada afectado tiene su duelo, de a uno (en sentido horario desde el más cercano); igual al entrar o, una vez por ronda, al empezar el turno de quien la puso."]},
    // Cortas (solo el costo)
    "Tajo veloz": {antes: "Un corte rápido y certero: un ", detalle: "Un corte rápido y certero: un ataque con su arma con +2 a la Probabilidad de Golpe, +2 al daño y Crítico frecuente +1. Cuesta lo de un ataque y 3 SP, o cooldown 3.",
      reglas: []},
    "Estocada": {antes: "Una punzada directa al punto d", detalle: "Una punzada directa al punto débil: un ataque con su arma con Perfora 2 (2 puntos del daño pasan siempre la Defensa) y +1 al daño. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: []},
    "Zarpazo": {antes: "Un zarpazo salvaje: un ataque ", detalle: "Un zarpazo salvaje: un ataque con su arma con Crítico potente +5 (si sale el crítico, multiplica más) y +1 al daño. Cuesta lo de un ataque y 2 SP, o cooldown 2.",
      reglas: []},
    "Zarpazo desgarrador": {antes: "Garras que abren la carne: un ", detalle: "Garras que abren la carne: un ataque con su arma; si pega, deja Sangrado (2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente). Cuesta lo de un ataque y 1 SP, o cooldown 2.",
      reglas: []},
    "Sanar": {antes: "Cierra las heridas de un aliad", detalle: "Cierra las heridas de un aliado (o las propias): él o un aliado dentro de su Rango se cura 1d6+4 de vida (sin pasar su máximo). Cuesta 1 No2 y 2 SP, o cooldown 2.",
      reglas: ["Sobre alguien caído no hace nada."]},
    "Hit and run": {antes: "Pica y se aleja: un ataque con", detalle: "Pica y se aleja: un ataque con su arma; pegue o no, después se aleja hasta 2 casilleros, gratis (sin No2) y sin dar ataque de oportunidad. Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: []},
    "Ojo de asesino": {antes: "Fija la mirada en el punto déb", detalle: "Fija la mirada en el punto débil y pega: un ataque con su arma con +1 a la Probabilidad de Golpe, +2 al daño, Crítico frecuente +1 y Crítico potente +3. Cuesta lo de un ataque y 3 SP, o cooldown 2.",
      reglas: []},
    "Golpe a la rodilla": {antes: "Un golpe seco a la rodilla: un", detalle: "Un golpe seco a la rodilla: un ataque con su arma; si pega, queda Rengo 2 turnos (moverse le cuesta 2 No2 por casillero). Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: []},
    "Golpe que sangra": {antes: "Un golpe que abre la carne: un", detalle: "Un golpe que abre la carne: un ataque con su arma; si pega, deja Sangrado (2 de daño por turno durante 2 turnos; se acumula y, con un golpe crítico, queda permanente). Cuesta lo de un ataque y 1 SP, o cooldown 2.",
      reglas: []},
    "Tarascón al tobillo": {antes: "Un tarascón al tobillo: un ata", detalle: "Un tarascón al tobillo: un ataque con su arma; si pega, queda Rengo 2 turnos (moverse le cuesta 2 No2 por casillero). Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: []},
    "Tiro a la rodilla": {antes: "Un tiro bajo, a la rodilla: un", detalle: "Un tiro bajo, a la rodilla: un ataque con su arma; si pega, queda Rengo 2 turnos (moverse le cuesta 2 No2 por casillero). Cuesta lo de un ataque y 2 SP, o cooldown 3.",
      reglas: []},
  };
  lista.forEach(e => {
    const s = SINTESIS[e.nombre], sp = e.datos && e.datos.sp;
    if(!s || !sp) return;
    sp.detalle = s.detalle; e.detalle = s.detalle;
    if(s.reglas.length && !String(sp.reglas || '').trim()) sp.reglas = s.reglas.join('\n');
  });
  /* ⏱ Revisión de los cooldowns (dueño, 2026-12-17, docs/revision-cooldowns-creep.md): las áreas con daño, el control fuerte a uno y los buffs a
     todo el grupo pasan a cooldown 5 en el juego (receta 4, sin arrancar en cooldown, como los misiles); la Lluvia de escarcha a 4 y arranca en
     cooldown («5 y que arranque me parece mucho; 4 y que arranque es un buen número»); Smite, Blindaje y Arrastrar a 4 (receta 3). Las variantes del
     bestiario (Aliento helado, Nube de metano, Chispazo, Estampida, Zumbido de la colmena, Lianas) lo heredan; la Avalancha, en su ajuste. La
     Polvareda y el Chorro de ácido quedan como los dejó el dueño. Los creeps ya guardados: CreepCalculo.migrarCooldowns1217. */
  const ARR = {cd: 3, arranca: true};
  const CD_REVISION = {
    'Bola de fuego': 4, 'Hálito polar': 4, 'Andanada arcana': 4, 'Cadena de rayos': 4, 'Lanza arcana': 4, 'Nova arcana': 4, 'Ráfaga de viento': 4,
    'Grito espeluznante': 4, 'Abanico': 4, 'Muro de fuego': 4, 'Nube tóxica': 4, 'Prisión de hielo': 4, 'Zap': 4, 'Clavar a la pared': 4, 'Takle': 4,
    'Arenga': 4, '¡A la carga!': 4, 'Redoble de tambores': 4, 'Smite': 3, 'Blindaje': 3, 'Arrastrar': 3, 'Lluvia de escarcha': {cd: 3, arranca: true},
    // (dueño, 2026-12-17: «sí, pasalas a 4 y que arranquen en cooldown»): las que eran 5 y arrancaban en cooldown → 4 y arrancan (Esporas somníferas y Red de seda lo heredan).
    'Adrenalina': ARR, 'Aguja del desamparo': ARR, 'Anulación': ARR, 'Aura sanadora': ARR, 'Confusión': ARR, 'Círculo de sanación': ARR, 'Degollar': ARR, 'Destripar': ARR, 'Golpe en la sien': ARR, 'Llamar al rayo': ARR, 'Mandíbula trituradora': ARR, 'Oleada sanadora': ARR, 'Polen somnífero': ARR, 'Puñalada trapera': ARR, 'Red': ARR, 'Tajo de carnicero': ARR, 'Tela de araña': ARR, 'Tormenta arcana': ARR,
    'Milagro': ARR};   // (dueño, 2026-12-17: «pasala a 4 y que arranque en cooldown»; era 6 y arrancaba)
  window.CD_REVISION_1217 = CD_REVISION;
  lista.forEach(e => {
    const r = CD_REVISION[e.nombre], sp = e.datos && e.datos.sp;
    if(r === undefined || !sp || e.archivada) return;
    const cd = typeof r === 'object' ? r.cd : r, arranca = typeof r === 'object' && !!r.arranca, viejo = Number(e.datos.cd) || 0;
    const re = new RegExp('(cooldown )' + viejo + '(?!\\d)', 'g'), txt = t => typeof t === 'string' ? t.replace(re, '$1' + cd) : t;
    sp.detalle = txt(sp.detalle); e.detalle = txt(e.detalle);
    if(SINTESIS[e.nombre]) SINTESIS[e.nombre].detalle = txt(SINTESIS[e.nombre].detalle);   // (el texto corto que usan las copias guardadas)
    if(sp.ataqueTxt !== undefined) sp.ataqueTxt = txt(sp.ataqueTxt);
    if(sp.reglas !== undefined) sp.reglas = txt(sp.reglas);
    if(arranca){ sp.arrancaEnCooldown = true; delete sp.disponibleAlInicio; }
    else if(cd >= 4){ sp.disponibleAlInicio = true; delete sp.arrancaEnCooldown; }
    e.datos.cd = cd; e.datos.lenta = arranca;
    e.etiquetas = e.etiquetas.filter(t => t !== 'lenta' && t !== 'rápida').concat(arranca ? 'lenta' : 'rápida');
  });
  /* 🐉 EL BESTIARIO EN EL POOL (dueño, 2026-12-09: «las habilidades que creemos con nombres característicos, podemos ir poniéndolas en un pool… y en el
     filtro Creep bestia… las que tengan un nombre vinculado a que son plantas, que aparezcan en el filtro de plantas. Las que son garras, colmillos, que
     existan esos filtros… para después poder usarlos en una creación rápida»). Dos cosas:
     1) El grupo de filtro «Arma natural» (comun/creep-editor.js, HABS_CREEP_GRUPOS): con qué parte del cuerpo pega o qué usa. ARMA_NATURAL lo pone en
        las auditadas de bestia y planta que ya estaban.
     2) Las habilidades del bestiario esencial (docs/bestiario-esencial.md) con su nombre de bestia: la misma receta auditada que `original`, con otro
        nombre (`nombreOriginal`), la raza y el arma natural; `ajuste(sp)` cambia lo propio (→ {cd} si cambia el cooldown). Etiqueta «bestiario». */
  const ARMA_NATURAL_TAGS = ['garras', 'colmillos y mandíbulas', 'cuernos y astas', 'cola', 'aguijón', 'zarcillos y raíces', 'esporas y polen', 'escupitajo', 'telaraña', 'rugido y chillido', 'cuerpo entero'];
  const ARMA_NATURAL = {'Zarpazo': ['garras'], 'Mordisco feroz': ['colmillos y mandíbulas'], 'Cornada': ['cuernos y astas'], 'Coletazo': ['cola'], 'Chillido de arpía': ['rugido y chillido'], 'Sacudón de púas': ['cuerpo entero'],
    'Ir por el herido': ['colmillos y mandíbulas'], 'Mordisco infectado': ['colmillos y mandíbulas'], 'Zarpazo desgarrador': ['garras'], 'Colmillos que perforan': ['colmillos y mandíbulas'],
    'Morder la herida': ['colmillos y mandíbulas'], 'Jauría': ['colmillos y mandíbulas'], 'Desgarro': ['garras', 'colmillos y mandíbulas'], 'Zarpa certera': ['garras'],
    'Destripar': ['garras', 'colmillos y mandíbulas'], 'Ráfaga de zarpazos': ['garras'], 'Zarpazo erguido': ['garras'], 'Escupitajo ácido': ['escupitajo'],
    'Polen somnífero': ['esporas y polen'], 'Arrancar la coraza': ['garras', 'colmillos y mandíbulas'], 'Mandíbula trituradora': ['colmillos y mandíbulas'],
    'Tela de araña': ['telaraña'], 'Agarrón': ['cuerpo entero'], 'Abrazo aplastante': ['cuerpo entero'], 'Chillido': ['rugido y chillido'],
    'Mordida a traición': ['colmillos y mandíbulas'], 'Tarascón al tobillo': ['colmillos y mandíbulas'], 'Nube tóxica': ['esporas y polen']};
  lista.forEach(e => { const t = ARMA_NATURAL[e.nombre]; if(t && !e.archivada) e.etiquetas = [...new Set([...e.etiquetas, ...t])]; });
  const RAZAS_TXT = Object.values(RZ);
  function BV(nuevo, original, razas, armaNatural, ajuste){
    const o = lista.find(e => e.nombre === original && e.datos && e.datos.sp && e.datos.sp.auditada);
    if(!o){ console.warn('Bestiario: no está la habilidad', original); return; }
    const sp = {...structuredClone(o.datos.sp), nombre: nuevo, nombreOriginal: original};
    let cd = o.datos.cd, lenta = o.datos.lenta;
    if(ajuste){ const r = ajuste(sp); if(r && r.cd !== undefined) cd = r.cd; if(r && r.lenta !== undefined) lenta = r.lenta; }
    sp.detalle = `(${original}) ${sp.detalle}`;
    lista.push({poolId: 'hab-' + slug(nuevo) + '-' + lista.length, nombre: nuevo,
      etiquetas: [...new Set([...o.etiquetas.filter(t => !RAZAS_TXT.includes(t) && !ARMA_NATURAL_TAGS.includes(t)), ...razas, ...armaNatural, 'bestiario'])],
      detalle: sp.detalle, datos: {sp, cd, lenta}});
  }
  // 🌲 Bosque (2026-12-08/09)
  BV('Embestida', 'Carga que derriba', ['bestia'], ['cuerpo entero']);   // 🐗 Jabalí (la «Embestida» vieja, a mano, quedó archivada)
  BV('Colmillazo', 'Pegar fuerte', ['bestia'], ['colmillos y mandíbulas']);   // 🐗 Jabalí
  BV('Todas a una', 'Jauría', ['bestia'], ['colmillos y mandíbulas']);   // 🐜 Hormiga soldado
  BV('Cortar la coraza', 'Arrancar la coraza', ['bestia'], ['colmillos y mandíbulas']);   // 🐜 Hormiga soldado
  BV('Rugido', '¡Tu vieeeeja! 😜', ['bestia'], ['rugido y chillido']);   // 🐻 Oso pardo joven
  BV('Lianas', 'Arrastrar', ['planta'], ['zarcillos y raíces']);   // 🌿 Musgo carnívoro
  BV('Abrazo de zarcillos', 'Abrazo aplastante', ['planta'], ['zarcillos y raíces']);   // 🌿 Musgo carnívoro
  BV('Brinco', 'Salto', ['bestia'], ['cuerpo entero']);   // 🦌 Ciervo astado
  // ☀ «que se cure 10 y se saca un estado malo. Cooldown 4» (no una vez por combate): cura fija, sin la Constitución (`curaSinCon`, CreepAcciones).
  BV('Fotosíntesis voraz', 'Segundo aliento', ['planta'], [], sp => {
    Object.assign(sp, {curaMasCon: 10, curaSinCon: true, detalle: 'Toma sol y se recompone: se cura 10 y se saca el estado malo que elija. Cuesta 2 No2 y 3 SP, o cooldown 3.',
      ataqueTxt: 'se cura 10 y se saca un estado malo a elección'});
    delete sp.unaVez;
    if(sp.reglas) sp.reglas = String(sp.reglas).split('\n').filter(r => !/una vez por combate/i.test(r)).map(r => r.replace(/6 \+ su Constituci[oó]n/g, '10')).join('\n');
    return {cd: 3};   // ⏱ 4 en el juego, como el Segundo aliento (dueño, 2026-12-17: «vamos a dejar las dos en 4»)
  });
  // 🦉 Búho cazador (2026-12-09, dueño: «hay que ponerle la habilidad sigilo y listo»): las de sigilo de bestia que había quedaron archivadas
  // (sin auditar), así que esta es nueva y auditada: entra en Sigilo (el estado de siempre: el mapa lo esconde a los jugadores) hasta que ataque
  // o lo descubran. A diferencia de la Bomba de humo, no tapa la vista ni lo mueve.
  H('Silencio nocturno', 'B', 'b', 'e', 3, {...eS('Se queda quieto entre las ramas y se funde con la noche: entra en Sigilo hasta que ataque o lo descubran. Cuesta 2 No2 y 2 SP, o cooldown 3.', 2, 'Sigilo', 'buff', 0),
    spCosto: 2, auditada: true, ataqueTxt: 'entra en Sigilo (hasta que ataque o lo descubran)'}, 'sigilo,a sí mismo');
  lista[lista.length - 1].etiquetas.push('bestiario');
  BV('Picada silenciosa', 'Mordida a traición', ['bestia'], ['garras'], sp => {   // 🦉 Búho cazador
    sp.detalle = sp.detalle.replace('Muerde desde la espalda del objetivo', 'Cae en picada sobre la espalda del objetivo');
  });
  BV('Pasada rasante', 'Hit and run', ['bestia'], ['garras'], sp => {   // 🦉 Búho cazador
    sp.detalle = sp.detalle.replace('Pica y se aleja', 'Pasa rasante, clava las garras y vuelve a subir');
  });
  BV('Aguijonazo', 'Hoja envenenada', ['bestia'], ['aguijón'], sp => {   // 🐝 Avispón (el único veneno que tiene: el Aguijón va con crítico)
    sp.detalle = sp.detalle.replace('Una hoja untada en veneno', 'Clava hondo el aguijón cargado de veneno');
  });
  // 🕷 Araña tejedora (2026-12-09, dueño: «un chorro de ácido que hace daño especial y rompe armadura, con CD 2… también la tela tendida»).
  BV('Chorro de ácido', 'Escupitajo ácido', ['bestia'], ['escupitajo'], sp => {
    sp.detalle = sp.detalle.replace('Le escupe ácido', 'Le lanza un chorro de ácido');   // ⏱ cooldown 4 en el juego, como el Escupitajo ácido (revisión del 2026-12-17)
  });
  BV('Tela tendida', 'Red tendida', ['bestia'], ['telaraña'], sp => {
    sp.detalle = sp.detalle.replace('Tiende una red oculta', 'Teje una tela casi invisible').replace('la red cae sobre todas', 'la tela se cierra sobre todas');
    sp.ataqueTxt = sp.ataqueTxt.replace('una red oculta', 'una tela oculta');
    if(sp.trampaColocar){ sp.trampaColocar.nombre = 'Tela tendida'; sp.trampaColocar.color = '#D8D8D8'; if(sp.trampaColocar.soltar) sp.trampaColocar.soltar.visual = 'telarana'; }
  });
  // ✨ Al pool de criaturas (2026-12-09, dueño, del Destello revelador: «esto me gusta, al menos ponela en el pool de skills de criaturas»).
  BV('Resplandor', 'Destello revelador', ['bestia'], [], sp => {
    sp.detalle = sp.detalle.replace('Un fogonazo de diámetro 5', 'Se enciende entera: un resplandor de diámetro 5');
  });
  // ✨ Luciérnaga chispeante (2026-12-09, dueño: «vamos cómo sugerís»): Cegar con daño de luz y Zap.
  BV('Fogonazo', 'Cegar', ['bestia'], [], sp => {
    sp.detalle = sp.detalle.replace('Le tira polvo o un fogonazo a los ojos', 'Se enciende de golpe frente a los ojos').replace('daño arcano', 'daño de luz');
    sp.ataqueTxt = sp.ataqueTxt.replace('2d4 arcano', '2d4 de luz');
    sp.duelo.tipoDano = 'luz';
  });
  BV('Chispazo', 'Zap', ['bestia'], []);
  // 🐝 Abeja obrera (2026-12-09, dueño: «le cambiaría el skill o el ataque para que no hagan lo mismo»; «va la Feromona de alarma»): la miel cura (el arma),
  // el zumbido anima (¡A la carga!) y la feromona marca a quién pegarle (Señalar la presa).
  BV('Zumbido de la colmena', '¡A la carga!', ['bestia'], ['rugido y chillido'], sp => {
    sp.detalle = sp.detalle.replace('Un grito que lanza a los suyos al ataque', 'Un zumbido que lanza a los suyos al ataque');
  });
  BV('Feromona de alarma', 'Señalar la presa', ['bestia'], [], sp => {
    sp.detalle = sp.detalle.replace('Señala a un rival dentro de su Rango', 'Marca con su olor a un rival dentro de su Rango, como las abejas cuando avisan del peligro');
  });
  // 🐍 Yarará (2026-12-09, dueño: «mordida al tobillo para la yarará»; el Especial alto no servía: todo pasa por la boca): el Tarascón al tobillo y el
  // Silencio nocturno del Búho, pasado al suelo del bosque.
  BV('Mordida al tobillo', 'Tarascón al tobillo', ['bestia'], ['colmillos y mandíbulas'], sp => {
    sp.detalle = sp.detalle.replace('Un tarascón al tobillo', 'Le clava los colmillos en el tobillo, que se hincha');
  });
  BV('Entre la hojarasca', 'Silencio nocturno', ['bestia'], [], sp => {
    sp.detalle = sp.detalle.replace('Se queda quieto entre las ramas y se funde con la noche', 'Se queda quieta entre las hojas secas y se funde con el suelo del bosque');
  });
  // 🍄 Hongo de esporas (2026-12-09): el Polen somnífero, con esporas.
  BV('Esporas somníferas', 'Polen somnífero', ['bestia', 'planta'], ['esporas y polen'], sp => {
    sp.detalle = sp.detalle.replace('Sacude una nube de polen', 'Suelta una nube de esporas');
  });
  // 🧚 Duende ladrón (2026-12-10): el Bolsillo ajeno y la Bomba de humo, con polvo de hada.
  BV('Manos largas', 'Bolsillo ajeno', ['humanoide'], []);
  BV('Polvo de hada', 'Bomba de humo', ['humanoide'], [], sp => {
    sp.detalle = sp.detalle.replace('Revienta una bomba de humo a sus pies', 'Sacude una nube de polvo de hada a sus pies');
  });
  // 🕳 Cuevas (2026-12-10)
  BV('Mordisco de roca', 'Romper armadura', ['bestia'], ['colmillos y mandíbulas'], sp => {   // 🪱 Gusano de roca
    sp.detalle = sp.detalle.replace('Un golpe a las juntas', 'Muerde las juntas con su boca de piedra'); });
  BV('Chasquido de mandíbulas', '¡Tu vieeeeja! 😜', ['bestia'], ['colmillos y mandíbulas']);   // 🪲 Escarabajo de cobre
  BV('Cerrar el caparazón', 'Piel de hierro', ['bestia'], [], sp => {   // 🪲 Escarabajo de cobre
    sp.detalle = sp.detalle.replace('Endurece el cuerpo como el hierro', 'Se encierra en su caparazón de cobre'); });
  BV('Dentellada', 'Estocada', ['bestia'], ['colmillos y mandíbulas'], sp => {   // 🐀 Rata de socavón
    sp.detalle = sp.detalle.replace('Una punzada directa al punto débil', 'Una mordida directa al punto débil'); });
  // 🐀 Rata de socavón rehecha (dueño, 2026-12-11: «siendo tan flancito… lo ideal va a ser apostar al crítico»; «vamos con la de la emboscada»): se esconde
  // en la Polvareda (la Bomba de humo; el mapa reconoce la nube por el nombre, docs/nubes-que-tapan.md) y muerde por la espalda (la Puñalada trapera).
  BV('Polvareda', 'Bomba de humo', ['bestia'], ['cuerpo entero'], sp => {
    sp.detalle = sp.detalle.replace('Revienta una bomba de humo a sus pies', 'Escarba y levanta una polvareda a sus pies'); });
    // (dueño, 2026-12-11: cooldown 3; revisión del 2026-12-17, con el visto del dueño: 4 en el juego, como la Bomba de humo)
  BV('Mordisco al talón', 'Puñalada trapera', ['bestia'], ['colmillos y mandíbulas'], sp => {
    sp.detalle = sp.detalle.replace('Un ataque con su arma desde la espalda del objetivo', 'Se escurre a la espalda y le muerde el talón: un ataque con su arma desde la espalda del objetivo')
      .replace(/y 4 SP, o cooldown \d+\./, 'y 3 SP, o cooldown 3.');
    sp.spCosto = 3; delete sp.arrancaEnCooldown;   // (la Puñalada trapera arranca en cooldown desde el 2026-12-17; el Mordisco no)
    return {cd: 3, lenta: false}; });   // (dueño, 2026-12-11: «una espera de 4 y un costo en SP de 3»; arranca disponible)
  // 🦂 Escorpión de cavernas (2026-12-10): la vara es el R1 Tirador de precisión (Tiro certero y, en lugar del Apuntar a la cabeza, la Red: atrapa desde lejos).
  BV('Aguijonazo certero', 'Tiro certero', ['bestia'], ['aguijón'], sp => {
    sp.detalle = sp.detalle.replace('Un disparo que busca el hueco de la armadura', 'Lanza el aguijón buscando el hueco de la armadura');
  });
  BV('Red de seda', 'Red', ['bestia'], ['telaraña'], sp => {
    sp.detalle = sp.detalle.replace('Lanza una red a un rival', 'Le lanza una red de seda a un rival');
    const e = sp.duelo && (sp.duelo.efectos || [])[0]; if(e && e.soltar) e.soltar.visual = 'telarana';
  });
  // 💨 Luciérnaga de gas (dueño, 2026-12-10: «que tire una nube de metano que haga daño tóxico y envenene, pero que esta nube explote al contacto con
  // el fuego»; «va»): la Nube tóxica con otro nombre; la explosión la hace el mapa (vtt-hexgrid/js/162-metano.js, que reconoce la zona por el nombre).
  BV('Nube de metano', 'Nube tóxica', ['bestia'], [], sp => {
    const ex = 'Como toda nube de gas, si la toca cualquier fuego (una chispa, un Muro de fuego, una molotov, el napalm), explota: la nube se va y todos los que estaban adentro, amigos y enemigos (también quien la puso), reciben 2d6 de fuego; lo frenan la Defensa especial y la resistencia al fuego.';
    sp.detalle = sp.detalle.replace('Deja una nube tóxica', 'Larga una nube de metano').replace(' Cuesta ', ' ' + ex + ' Cuesta ');
    if(sp.ataqueTxt) sp.ataqueTxt = sp.ataqueTxt.replace('nube tóxica', 'nube de metano') + '; si la toca el fuego, explota: 2d6 de fuego a todos los de adentro';
    const r = '💥 ⚙ Automatizado: si una zona de fuego toca la nube, explota sola. ✋ A mano: un golpe de fuego que no deja fuego en el piso (una espada de fuego, la Llamarada) la prende si la mesa lo decide.';
    sp.reglas = sp.reglas ? String(sp.reglas) + '\n' + r : r;
  });
  BV('Llamarada de gas', 'Lengua de fuego', ['bestia'], [], sp => {
    sp.detalle = sp.detalle.replace('Una lengua de fuego a un rival', 'Escupe una llamarada de gas encendido a un rival');
  });
  BV('Remolino', 'Barrido', ['bestia'], ['cuerpo entero'], sp => {   // 🪱 Gusano de roca (el Temblor viejo, a mano, se fue con el creep viejo de nivel 4)
    // (dueño, 2026-12-10: «agregaselo», el Derribar: al que le pega lo deja Sentado, como el Coletazo empuja) · (dueño, 2026-12-12: «Remolino para el
    // gusano»; antes se llamaba Temblor y se confundía con el Temblor subterráneo del Topo)
    sp.detalle = sp.detalle.replace('Gira con su arma y le pega', 'Se enrosca y gira con todo su cuerpo de piedra: le pega').replace('uno por uno.', 'uno por uno, y al que le pega lo deja Sentado.');
    sp.ataqueTxt = sp.ataqueTxt + '; al que le pega, lo deja Sentado';
    sp.duelo.efectos = [{nombre: 'Sentado', detalle: 'El remolino de piedra lo tira al piso: queda Sentado.'}]; });
  // ⛰ Montañas (2026-12-14)
  // 🐏 Carnero de risco (dueño, 2026-12-14: «contra la roca y salto de risco»; «contra la roca no hace un dado de 6, sino que hace daño de colisión…
  // en la colisión dejan pajaritos un turno al que choca, sí»): la Cornada (con su carrera) que empuja 2 y, si choca contra algo o alguien, además del
  // daño de colisión de siempre, Pajaritos 1 turno (`alChocar`, vtt-hexgrid/js/13 dueloEmpujar). 3 SP; espera 3 (2 + el +1 de siempre).
  BV('Contra la roca', 'Cornada', ['bestia'], ['cuernos y astas'], sp => {
    sp.detalle = sp.detalle.replace('Embiste con los cuernos', 'Toma carrera y embiste con los cuernos para estrolarlo contra algo')
      .replace('si pega, lo empuja 1 casilla.', 'si pega, lo empuja 2 casillas; si choca contra algo (una roca, una pared, el borde u otro), además del daño de colisión de siempre queda en Pajaritos 1 turno.')
      .replace('y 2 SP,', 'y 3 SP,');
    sp.spCosto = 3;
    sp.ataqueTxt = 'va al duelo como un ataque con +1 PdG y +1 al daño (más 1 de cada por casillero de carrera); si pega, lo empuja 2 y, si choca, Pajaritos 1 turno';
    sp.duelo.efectos = [{nombre: 'Empujón', empuja: 2, alChocar: {nombre: 'Pajaritos', turnos: 1}, detalle: 'Lo empuja 2 casillas, lejos de la bestia; si choca contra algo o alguien, el daño de colisión y Pajaritos 1 turno.'}];
  });
  BV('Salto de risco', 'Salto aplastante', ['bestia'], ['cuerpo entero'], sp => {   // 🐏 Carnero de risco
    sp.detalle = sp.detalle.replace('Salta hasta 3 casillas', 'Salta de roca en roca hasta 3 casillas'); });
  // 🦍 Yeti joven (dueño, 2026-12-14/15: «golpearse el pecho… va esta»; la Avalancha «va esta, pero deja el suelo congelado»; «está bien»)
  BV('Golpearse el pecho', 'Zarpazo erguido', ['bestia'], ['cuerpo entero'], sp => {
    sp.detalle = sp.detalle.replace('Se para en dos patas con la garra en alto mirando a un rival', 'Se golpea el pecho mirando a un rival');
    if(sp.golpeAnunciado) sp.golpeAnunciado.verbo = 'se golpea el pecho'; });
  // La Avalancha: el Pisotón más grande (a 2 casillas), que deja Sentado en vez de Pajaritos y el suelo congelado 2 turnos (el de la Lluvia de escarcha:
  // al pisarlo, Agilidad contra su Fuerza o Sentado; después el charco). No es Flash. 4 SP; espera 4 (3 + el +1 de siempre).
  BV('Avalancha', 'Pisotón', ['bestia'], ['cuerpo entero'], sp => {
    sp.detalle = 'Pisa tan fuerte que hace caer la nieve: su Fuerza contra cada rival a 2 casillas o menos; al que no se salva le hace daño y lo deja Sentado, y el suelo queda congelado 2 turnos (quien lo pisa tira Agilidad o queda Sentado; después queda el charco). Cuesta 4 SP, o cooldown 3.';
    sp.spCosto = 4; delete sp.flash;
    sp.disponibleAlInicio = true; sp.detalle = sp.detalle.replace(/cooldown 3(?!\d)/g, 'cooldown 4');   // ⏱ área con daño: cooldown 5 en el juego (2026-12-17)
    sp.ataqueTxt = 'onda a 2 casillas; su Fuerza contra la Res.CC o la Evasión de cada rival; la diferencia de daño (directo) y Sentado; suelo congelado 2 turnos y después charco';
    Object.assign(sp.duelo, {radio: 2, efectos: [{nombre: 'Sentado'}],
      zonaQueda: {turnos: 2, nombre: 'suelo congelado', estado: {nombre: 'Sentado', tiraPaso: true, superficie: 'hielo'}, contra: 'agl', tira: 'fue', color: '#9FD3E8', altura: 'piso', enMantenimiento: false}});
    return {cd: 4, lenta: false}; });
  // 🪨 Roca viva (dueño, 2026-12-15: «Rodar al frente y desprendimiento»; el Desprendimiento «como un pisotón y el daño… que dependa de su constitución»)
  BV('Rodar al frente', 'Interponerse', ['bestia', 'constructo'], ['cuerpo entero'], sp => {
    sp.detalle = sp.detalle.replace('salta a su lado', 'rueda hasta su lado');
    sp.ataqueTxt = 'Flash: rueda al lado de un aliado atacado (a 2 o menos) y se come el golpe, con +2 a la Defensa'; });
  BV('Desprendimiento', 'Pisotón', ['bestia', 'constructo'], ['cuerpo entero'], sp => {
    sp.detalle = '⚡ Flash. Se sacude y le caen piedras encima a los de al lado: su Constitución contra cada rival pegado; al que no se salva le hace daño y le deja 1 de Demora. Cuesta 3 SP, o cooldown 3.';
    sp.ataqueTxt = 'Flash: onda alrededor; su Constitución contra la Res.CC o la Evasión de cada rival pegado; la diferencia de daño (directo) y 1 de Demora';
    Object.assign(sp.duelo, {tira: 'con', efectos: [{nombre: 'Demora', stacks: 1, detalle: 'Baja 1 lugar en el orden de turnos.'}]}); });
  // 🐂 Toro de las cumbres (dueño, 2026-12-15: «vamos con estampida y pisar la pata»)
  BV('Estampida', 'Takle', ['bestia'], ['cuernos y astas'], sp => {
    sp.detalle = sp.detalle.replace('se le tira encima a un rival', 'se le viene encima a un rival con la cabeza gacha'); });
  BV('Pisar la pata', 'Golpe a la rodilla', ['bestia'], ['cuerpo entero'], sp => {
    sp.detalle = sp.detalle.replace('Un golpe seco a la rodilla: un ataque con su arma', 'Le pisa la pata con la pezuña: un ataque con su arma'); });
  // 🐆 Leopardo de las nieves (dueño, 2026-12-15: «caída desde la roca y zarpa a la garganta»)
  BV('Caída desde la roca', 'Salto', ['bestia'], ['cuerpo entero'], sp => {
    sp.detalle = sp.detalle.replace('Salta hasta 3 casillas por encima de lo que haya', 'Se deja caer desde lo alto: salta hasta 3 casillas por encima de lo que haya'); });
  BV('Zarpa a la garganta', 'Zarpa certera', ['bestia'], ['garras']);
  // 🐐 Cabra montés (dueño, 2026-12-15: «el brinco y el topetazo, pero al brinco le buscaría otro nombre… ponele carrera»; «la cabra así está bien»)
  BV('Carrera de ladera', 'Dash', ['bestia'], ['cuerpo entero'], sp => {
    sp.detalle = sp.detalle.replace('Avanza 3 casillas en línea recta', 'Baja la ladera a la carrera: avanza 3 casillas en línea recta'); });
  BV('Topetazo de costado', 'Finta', ['bestia'], ['cuernos y astas'], sp => {
    sp.detalle = sp.detalle.replace('Amaga para un lado y pega por el otro', 'Amaga para un lado y topa de costado por el otro'); });
  // 🦡 Tejón de las cumbres (dueño, 2026-12-15: «morder la herida e ir por el herido… a ir por el herido le vamos a poner oler la sangre»)
  BV('Oler la sangre', 'Ir por el herido', ['bestia'], ['colmillos y mandíbulas'], sp => {
    sp.detalle = sp.detalle.replace('Huele la debilidad y va por ella', 'Huele la sangre y va por el que está peor'); });
  // 🐾 Hurón de la montaña (dueño, 2026-12-15: «que tenga excavar como skill, y ojo de asesino… mordida al tendón»)
  BV('Mordida al tendón', 'Ojo de asesino', ['bestia'], ['colmillos y mandíbulas'], sp => {
    sp.detalle = sp.detalle.replace('Fija la mirada en el punto débil y pega', 'Va derecho al tendón y muerde'); });
  // 🦔 Puercoespín de las rocas (dueño, 2026-12-15: «sacudón de púas y púa en la pata»)
  BV('Púa en la pata', 'Tiro a la rodilla', ['bestia'], ['cuerpo entero'], sp => {
    sp.detalle = sp.detalle.replace('Un tiro bajo, a la rodilla', 'Una púa a la pata'); });
  // 🦊 Zorro de escarcha (dueño, 2026-12-15: «aliento helado y prisión de hielo»; «va así, programalo»)
  BV('Aliento helado', 'Hálito polar', ['bestia'], ['cuerpo entero'], sp => {
    sp.detalle = sp.detalle.replace('Exhala un aliento helado en cono al frente', 'Abre el hocico y exhala un aliento helado en cono al frente'); });
  // 🦙 Guanaco escupidor (dueño, 2026-12-17: «escupitajo a los ojos… va»; «el daño es tóxico»)
  BV('Escupitajo a los ojos', 'Cegar', ['bestia'], ['escupitajo'], sp => {
    sp.detalle = sp.detalle.replace('Le tira polvo o un fogonazo a los ojos', 'Le escupe a los ojos').replace('daño arcano', 'daño tóxico');
    sp.ataqueTxt = sp.ataqueTxt.replace('arcano', 'tóxico');
    if(sp.duelo) sp.duelo.tipoDano = 'toxico';
  });
  // ⏱ +1 al cooldown (dueño, 2026-12-10): lo que muestra la biblioteca dice el cooldown nuevo (las recetas guardan el de antes; lo suma armarHab).
  lista.forEach(e => { if(!(e.datos && e.datos.sp && e.datos.sp.cdExacto)) e.detalle = U.cdTxtMas(e.detalle); });   // (🕳 Excavar: tal cual)
  window.HABS_CREEP_SINTESIS = SINTESIS;
  window.HABILIDADES_CREEP_BASE = lista;
  window.HABILIDADES_CREEP_CATALOGO = lista.filter(e => !e.archivada);
  window.HABILIDADES_CREEP_ARCHIVO = lista.filter(e => e.archivada);

  // Arma la habilidad de un creep del nivel dado a partir de una entrada de la biblioteca.
  // Una versión editada y propuesta a la biblioteca (`datos.habilidad`) ya viene calculada: se copia tal cual, sin escalar con el nivel.
  window.armarHabilidadDeCreep = function(datos, nivel){
    if(datos && datos.habilidad) return structuredClone(datos.habilidad);
    const n = Math.max(1, Math.min(20, Math.round(Number(nivel) || 1)));
    return U.armarHab(datos.sp, n, datos.cd, !!datos.lenta);
  };
})();
