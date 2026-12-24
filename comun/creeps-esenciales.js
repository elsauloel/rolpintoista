/* =========================================================
   ⭐ EL POOL ESENCIAL DE CREEPS (2026-11-03; diseño del dueño del 2026-11-02, docs/creeps-humanoides.md)
   «Un pool de creeps genéricos… de cada rol una variedad, nivel 1 a 5, con un equipo acorde… todos humanoides, para poder crear creeps
   rápidamente y cambiarles el nombre de acuerdo a su circunstancia.» Cada línea es una estrategia dentro de su rol; se diseñan de a uno, a fondo,
   y entran acá cuando el dueño los aprueba. Se suman al final de CREEPS_BASE con `pool: 'esencial'` (la biblioteca de GM Tools los separa en la
   pestaña «⭐ Pool esencial»; lo demás de fábrica es el «🗺 Pool de campaña»).

   Se arman con lo de fábrica: el equipo sale del catálogo (comun/catalogo.js, por nombre) y las habilidades del pool de habilidades de creep
   (comun/skills-creep-base.js, las auditadas, con su costo y cooldown). Por eso este archivo va DESPUÉS de catalogo.js, skills-creep-base.js,
   creep-calculo.js y creeps-base.js. Si una pieza no está, se avisa en la consola y el creep sale sin ella.
   ========================================================= */
(function(){
  if(typeof window.CREEPS_BASE === 'undefined') window.CREEPS_BASE = [];
  const CAT = () => (typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE : []);
  const HABS = () => (typeof HABILIDADES_CREEP_BASE !== 'undefined' ? HABILIDADES_CREEP_BASE : []);
  const slug = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const faltan = [];
  const item = nombre => {
    const it = CAT().find(x => x && x.nombre === nombre && !x.archivo);
    if(!it) faltan.push(nombre);
    return it || null;
  };
  // Una pieza para el equipo del creep, puesta (equipado: true).
  function pieza(nombre, k){
    const it = item(nombre);
    if(!it) return null;
    const o = typeof CreepCalculo !== 'undefined' && CreepCalculo.itemParaCreep ? CreepCalculo.itemParaCreep(it) : structuredClone(it);
    return {...o, id: 'ese-' + k + '-' + slug(nombre), equipado: true};
  }
  // Un consumible para el cinturón (como CreepAcciones.alCinturon).
  function consumible(nombre, k){
    const it = item(nombre);
    if(!it) return null;
    const c = structuredClone(it);
    delete c.imagen; delete c._bib; delete c.equipado;
    return {...c, id: 'ese-' + k + '-' + slug(nombre), consumible: true, unidades: 1, cargaActual: Math.max(1, Number(it.cargaMax) || 1)};
  }
  // La habilidad de fábrica por nombre (la auditada), armada para el nivel.
  function hab(nombre, n){
    const e = HABS().find(x => x && x.nombre === nombre && x.datos && x.datos.sp && x.datos.sp.auditada) || HABS().find(x => x && x.nombre === nombre);
    if(!e){ faltan.push('habilidad: ' + nombre); return null; }
    return typeof armarHabilidadDeCreep === 'function' ? armarHabilidadDeCreep(e.datos, n) : null;
  }
  // Una pasiva del pool (comun/pasivas.js, por nombre), como las lleva un creep (`sc.pasivas`, CreepCalculo las suma una vez).
  function pasiva(texto, k){   // «Golpe fuerte» o «Golpe fuerte ×2» (dos compras: el tope es la mitad del nivel)
    // 🐏 Con otro nombre (2026-12-14, el Carnero de risco: «Cabeza dura» = el Callo de batalla): ['Nombre nuevo', 'Pasiva del pool'].
    const [nuevo, orig] = Array.isArray(texto) ? texto : [null, texto];
    const m = String(orig).match(/^(.*?)\s*×\s*(\d+)$/), nombre = m ? m[1] : orig, compras = m ? Math.max(1, +m[2]) : 1;
    const p = (typeof PASIVAS_BASE !== 'undefined' ? PASIVAS_BASE : []).find(x => x && x.nombre === nombre);
    if(!p){ faltan.push('pasiva: ' + nombre); return null; }
    if(nuevo) return {...structuredClone(p), nombre: nuevo, nombreOriginal: nombre, detalle: `(${nombre}) ${p.detalle || ''}`.trim(), id: 'ese-' + k + '-' + slug(nuevo), compras};
    return {...structuredClone(p), id: 'ese-' + k + '-' + slug(nombre), compras};
  }
  const ROL_COLOR = {rango: '#3E8E7E', tanque: '#5B7FA6', warrior: '#B34A3A', hibrido: '#A0522D', liviano: '#8B5A2B', mago: '#D9662B', support: '#4CB86A', debuffer: '#7A3E9D'};
  // Oro de un humano (como los de fábrica: 5n² + 10n).
  const oroHumano = n => 5 * n * n + 10 * n;

  function esencial(c){
    const n = c.nivel, k = slug(c.nombre);
    const [con, fue, agl, des, esp] = c.atrib;
    const hp = con * 5;
    // 💧 Modo SP (dueño, 2026-11-03: «todos los que son con énfasis en especial van a trabajar con SP en vez de con cooldown»): el Especial es su
    // atributo más alto (magos, debuffers, el Sanador). Los demás, con turnos de espera. `c.modoSP` lo fuerza para un lado o el otro.
    const modoSP = c.modoSP === true;   // ⏳ todos arrancan con cooldown y el SP es para acelerar (dueño, 2026-12-15: «lo vamos a probar así»); antes, con SP si el Especial era el más alto
    const datos = {
      nombre: c.nombre, nivel: n, color: ROL_COLOR[c.rol] || '#888888', hp, hpMax: hp, spd: 5, ataquesTurno: 0,
      con, fue, agl, des, esp, defensa: 0, armaduraTipo: '', crit: [0, 0, 0, 0, 0], equipoVivo: 1,
      equipo: c.equipo.map(x => pieza(x, k)).filter(Boolean),
      cinturon: c.consumibles.map(x => consumible(x, k)).filter(Boolean),
      habilidades: c.habilidades.map(h => hab(h, n)).filter(Boolean),
      estados: [], pasivas: (c.pasivas || []).map(x => pasiva(x, k)).filter(Boolean), notas: c.estrategia, escalaTipos: 2, imagen: '',
      tipoCriatura: 'humano', tipoCriaturaOtro: '', jefe: false, oroBase: oroHumano(n), armaNatural: false, trofeoEspecial: {nombre: '', precio: 0},
      pool: 'esencial', linea: c.linea, ...(modoSP ? {modoSP: true} : {}),
    };
    // ❤ La vida con lo que suma el equipo (Cota de malla fina, Casco de bandas remachadas: Vida +5), en todos los niveles (2026-11-06, dueño: la vida
    // de los ítems vale para los creeps igual que para los jugadores): la base es Con × 5 y `CreepCalculo.vidaAlDia` le suma el equipo (y lo anota en
    // `hpEquipo`, así no se suma dos veces). Piromante, Sanador y Mago de escarcha de nivel 1 pasan a tener +5.
    datos.hpEquipo = 0;
    if(typeof CreepCalculo !== 'undefined' && CreepCalculo.vidaAlDia){ CreepCalculo.vidaAlDia(datos); datos.hp = datos.hpMax; }   // recién armado: lleno (P448: el equipo ya no llena solo)
    window.CREEPS_BASE.push({
      poolId: 'esencial-' + c.linea.toLowerCase() + '-' + n + '-' + k, nombre: c.nombre, nivel: n, pool: 'esencial',
      etiquetas: ['esencial', c.rolTxt, 'nivel ' + n, 'humano'],
      detalle: `${c.estrategia} Habilidades: ${c.habilidades.join(' · ')}${modoSP ? ' (con SP)' : ''}.${c.pasivas && c.pasivas.length ? ` Pasivas: ${c.pasivas.join(' · ')}.` : ''} Consumible: ${c.consumibles.join(' y ')}.`, datos,
    });
  }

  // ---- Nivel 1 (aprobados por el dueño el 2026-11-02; detalle y porqués en docs/creeps-humanoides.md) ----
  // Atributos en el orden Con · Fue · Agi · Des · Esp (suman 33).
  esencial({linea: 'T1', nombre: 'Escudero', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [12, 5, 5, 7, 4],   // Con Fue Agi Des Esp (dueño, 2026-11-03)
    equipo: ['Hacha de piedra', 'Escudo de caparazón de tortuga gigante', 'Peto de hierro', 'Cofia de anillas sueltas'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Piel de hierro'], consumibles: ['Poción de Cuero Duro', 'Poción de Piel de Cristal'],
    estrategia: 'Tanque. Se planta adelante, provoca al que más pega y aguanta; con el hacha le rompe la armadura al que lo ignora.'});
  esencial({linea: 'M1', nombre: 'Piromante', rol: 'mago', rolTxt: 'mágico', nivel: 1, atrib: [7, 2, 5, 5, 14],
    equipo: ['Varita de la bola de fuego', 'Botella con un diablito', 'Campera de cuero con tachas', 'Gorro de piel de salamandra'],
    habilidades: ['Lengua de fuego', 'Muro de fuego'], consumibles: ['Poción de SP menor'],
    estrategia: 'Mago de fuego. Controla el terreno: levanta un muro de llamas que corta el paso y quema de a uno a los que se acercan.'});
  // M1 Piromante (niveles 2 en adelante, de a uno desde el 2026-11-06; en modo SP). Nv2: Parpadeo (en lugar de «Toque abrasador», sin auditar).
  const M1 = {linea: 'M1', nombre: 'Piromante', rol: 'mago', rolTxt: 'mágico', consumibles: ['Poción de SP menor'],
    estrategia: 'Mago de fuego. Controla el terreno: levanta un muro de llamas que corta el paso y quema de a uno a los que se acercan.'};
  esencial({...M1, nivel: 2, atrib: [8, 2, 6, 5, 15],
    equipo: ['Varita de la bola de fuego', 'Botella con un diablito', 'Campera de cuero con tachas', 'Gorro de piel de salamandra', 'Babuchas bordadas del adivino'],
    habilidades: ['Lengua de fuego', 'Muro de fuego', 'Parpadeo'], pasivas: ['Potencia especial']});
  esencial({...M1, nivel: 3, atrib: [9, 2, 6, 6, 16],   // (aprobado 2026-11-06: Bola de fuego; la Varita del chorro de lava en lugar de la de la bola de fuego)
    equipo: ['Varita del chorro de lava', 'Botella con un diablito', 'Campera de cuero con tachas', 'Gorro de piel de salamandra', 'Babuchas bordadas del adivino'],
    habilidades: ['Lengua de fuego', 'Muro de fuego', 'Parpadeo', 'Bola de fuego'], pasivas: ['Potencia especial']});
  // Nivel 4 (aprobado 2026-11-06): Escudo elemental (vtt-hexgrid/js/106) y Puntería arcana; contra las flechas, no Defensa especial (dueño: «a un mago
  // le buscaría protección contra rango»): el Chaleco de kevlar (Def +3, +2 más a distancia) en lugar de la Campera y los Escarpines (Eva +1).
  esencial({...M1, nivel: 4, atrib: [10, 2, 7, 6, 17],
    equipo: ['Varita del chorro de lava', 'Botella con un diablito', 'Chaleco de kevlar', 'Gorro de piel de salamandra', 'Escarpines de fieltro'],
    habilidades: ['Lengua de fuego', 'Muro de fuego', 'Parpadeo', 'Bola de fuego', 'Escudo elemental'], pasivas: ['Potencia especial', 'Puntería arcana']});
  esencial({...M1, nivel: 5, atrib: [11, 2, 7, 7, 18],   // (aprobado 2026-11-06: Meteoro; Casco de bandas remachadas —el Turbante no: «la visión al creep no le da ventaja»— y Mitones del primer conjuro)
    equipo: ['Varita del chorro de lava', 'Botella con un diablito', 'Chaleco de kevlar', 'Casco de bandas remachadas', 'Escarpines de fieltro', 'Mitones del primer conjuro'],
    habilidades: ['Lengua de fuego', 'Muro de fuego', 'Parpadeo', 'Bola de fuego', 'Escudo elemental', 'Meteoro'], pasivas: ['Potencia especial', 'Puntería arcana']});
  esencial({linea: 'L1', nombre: 'Sangrador', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [6, 6, 10, 8, 3],
    equipo: ['Cuchilla del frigorífico', 'Chaleco de cuero', 'Zapatillas de lona'],
    habilidades: ['Golpe que sangra', 'Sal en la herida'], consumibles: ['Óleo venenoso'],
    estrategia: 'Choque liviano. Abre heridas y vuelve para agrandarlas: crece cuanto más dura la pelea. Frágil y esquivo.'});
  // L1 Sangrador (niveles 2 en adelante, de a uno desde el 2026-11-07).
  const L1 = {linea: 'L1', nombre: 'Sangrador', rol: 'liviano', rolTxt: 'asalto', consumibles: ['Óleo venenoso'],
    estrategia: 'Choque liviano. Abre heridas y vuelve para agrandarlas: crece cuanto más dura la pelea. Frágil y esquivo.'};
  esencial({...L1, nivel: 2, atrib: [7, 6, 11, 9, 3],   // (aprobado 2026-11-07: Tajo al tendón en lugar de Corte profundo; pasiva Escurridizo; + Cofia)
    equipo: ['Cuchilla del frigorífico', 'Chaleco de cuero', 'Zapatillas de lona', 'Cofia de anillas sueltas'],
    habilidades: ['Golpe que sangra', 'Sal en la herida', 'Tajo al tendón'], pasivas: ['Escurridizo']});
  esencial({...L1, nivel: 3, atrib: [7, 7, 12, 10, 3],   // (aprobado 2026-11-07: Ráfaga de cortes; Hoz de cosecha en lugar de la Cuchilla)
    equipo: ['Hoz de cosecha', 'Chaleco de cuero', 'Zapatillas de lona', 'Cofia de anillas sueltas'],
    habilidades: ['Golpe que sangra', 'Sal en la herida', 'Tajo al tendón', 'Ráfaga de cortes'], pasivas: ['Escurridizo']});
  esencial({...L1, nivel: 4, atrib: [8, 7, 13, 11, 3],   // (aprobado 2026-11-07: Paso atrás; Chaqueta del acróbata; Ojo crítico y Ojo de carancho en lugar de Escurridizo)
    equipo: ['Hoz de cosecha', 'Chaqueta del acróbata', 'Zapatillas de lona', 'Cofia de anillas sueltas'],
    habilidades: ['Golpe que sangra', 'Sal en la herida', 'Tajo al tendón', 'Ráfaga de cortes', 'Paso atrás'], pasivas: ['Ojo crítico', 'Ojo de carancho']});
  esencial({...L1, nivel: 5, atrib: [8, 8, 14, 12, 3],   // (aprobado 2026-11-07: Corte en la arteria; Botas de mensajero en lugar de las Zapatillas; + Grebas de cuero y Guantes de agarre)
    equipo: ['Hoz de cosecha', 'Chaqueta del acróbata', 'Botas de mensajero', 'Cofia de anillas sueltas', 'Grebas de cuero', 'Guantes de agarre'],
    habilidades: ['Golpe que sangra', 'Sal en la herida', 'Tajo al tendón', 'Ráfaga de cortes', 'Paso atrás', 'Corte en la arteria'], pasivas: ['Ojo crítico', 'Ojo de carancho']});
  esencial({linea: 'S1', nombre: 'Sanador', rol: 'support', rolTxt: 'apoyo', nivel: 1, atrib: [8, 3, 6, 4, 12],
    equipo: ['Varita de cura', 'Orbe de luz', 'Peto de cuero de lampalagua', 'Botas de caña alta de estanciero'],
    habilidades: ['Sanar', 'Purificar'], consumibles: ['Pergamino de Regeneración menor'],
    estrategia: 'Support. Mantiene vivos a los suyos: cura, limpia estados y estira la pelea. Conviene acompañarlo de un tanque.'});
  // S1 Sanador (niveles 2 en adelante, de a uno desde el 2026-11-06; en modo SP). Nv2: Oleada sanadora y la pasiva nueva Manos de curandero.
  const S1 = {linea: 'S1', nombre: 'Sanador', rol: 'support', rolTxt: 'apoyo', consumibles: ['Pergamino de Regeneración menor'],
    estrategia: 'Support. Mantiene vivos a los suyos: cura, limpia estados y estira la pelea. Conviene acompañarlo de un tanque.'};
  esencial({...S1, nivel: 2, atrib: [9, 3, 7, 4, 13],
    equipo: ['Varita de cura', 'Orbe de luz', 'Peto de cuero de lampalagua', 'Botas de caña alta de estanciero', 'Casco de cuero endurecido'],
    habilidades: ['Sanar', 'Purificar', 'Oleada sanadora'], pasivas: ['Manos de curandero']});
  esencial({...S1, nivel: 3, atrib: [10, 3, 7, 4, 15],   // (aprobado 2026-11-06/07: Smite; Varita de cura mayor; Escarpines en lugar de las Botas)
    equipo: ['Varita de cura mayor', 'Orbe de luz', 'Peto de cuero de lampalagua', 'Escarpines de fieltro', 'Casco de cuero endurecido'],
    habilidades: ['Sanar', 'Purificar', 'Oleada sanadora', 'Smite'], pasivas: ['Manos de curandero']});
  esencial({...S1, nivel: 4, atrib: [11, 3, 8, 4, 16],   // (aprobado 2026-11-07: Cambio de guardia —versión de creep—; el Peto → Chaleco de kevlar)
    equipo: ['Varita de cura mayor', 'Orbe de luz', 'Chaleco de kevlar', 'Escarpines de fieltro', 'Casco de cuero endurecido'],
    habilidades: ['Sanar', 'Purificar', 'Oleada sanadora', 'Smite', 'Cambio de guardia'], pasivas: ['Manos de curandero']});
  esencial({...S1, nivel: 5, atrib: [12, 3, 8, 4, 18],   // (aprobado 2026-11-07: Círculo de sanación —no el Milagro, que va al pool y a la clase—; Orbe de la reserva; Guantes de cuero grueso)
    equipo: ['Varita de cura mayor', 'Orbe de la reserva', 'Chaleco de kevlar', 'Escarpines de fieltro', 'Casco de cuero endurecido', 'Guantes de cuero grueso'],
    habilidades: ['Sanar', 'Purificar', 'Oleada sanadora', 'Smite', 'Cambio de guardia', 'Círculo de sanación'], pasivas: ['Manos de curandero']});
  esencial({linea: 'W1', nombre: 'Hachero', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [7, 9, 6, 7, 4],   // (2026-11-03, dueño: «fue 9, con 7, agi 6, des 7, esp 4»)
    equipo: ['Hacha', 'Cota de malla de hierro', 'Cofia de anillas sueltas'],
    habilidades: ['Pegar fuerte', 'Romper armadura'], consumibles: ['Pergamino grupal de Furia de Combate'],
    estrategia: 'Warrior. Le rompe la armadura al que más se defiende y después lo castiga. Su punto débil: la magia.'});
  esencial({linea: 'D1', nombre: 'Maldito', rol: 'debuffer', rolTxt: 'debuffer', nivel: 1, atrib: [8, 2, 6, 4, 13],
    equipo: ['Varita del susurro', 'Atrapasueños', 'Casaca curtida de salteador', 'Capucha de lana del culto'],
    habilidades: ['Maldición de la coraza', 'Aguja siniestra'], consumibles: ['Runa de debilidad'],
    estrategia: 'Debuffer. Les baja las defensas a los rivales para que todos los suyos peguen más; la varita no se esquiva y puede silenciar.'});

  // D1 Maldito (niveles 2 en adelante, de a uno desde el 2026-11-07; en modo SP). Ruta nueva (dueño): nv2 Maldición debilitante · nv3 Escalofrío ·
  // nv4 Aguja del desamparo (5 SP) + Potencia especial · nv5 Anulación (Extenuar, afuera).
  const D1 = {linea: 'D1', nombre: 'Maldito', rol: 'debuffer', rolTxt: 'debuffer', consumibles: ['Runa de debilidad'],
    estrategia: 'Debuffer. Les baja las defensas a los rivales para que todos los suyos peguen más; la varita no se esquiva y puede silenciar.'};
  esencial({...D1, nivel: 2, atrib: [9, 2, 7, 4, 14],
    equipo: ['Varita del susurro', 'Atrapasueños', 'Casaca curtida de salteador', 'Capucha de lana del culto', 'Casco de cuero endurecido'],
    habilidades: ['Maldición de la coraza', 'Aguja siniestra', 'Maldición debilitante'], pasivas: ['Puntería arcana']});
  esencial({...D1, nivel: 3, atrib: [9, 2, 7, 5, 16],   // (aprobado 2026-11-07: Escalofrío; Varita de la grieta en lugar de la del susurro)
    equipo: ['Varita de la grieta', 'Atrapasueños', 'Casaca curtida de salteador', 'Capucha de lana del culto', 'Casco de cuero endurecido'],
    habilidades: ['Maldición de la coraza', 'Aguja siniestra', 'Maldición debilitante', 'Escalofrío'], pasivas: ['Puntería arcana']});
  esencial({...D1, nivel: 4, atrib: [10, 2, 8, 5, 17],   // (aprobado 2026-11-07: Aguja del desamparo, Potencia especial; Capa de escamas de pez espejo en lugar de la Casaca)
    equipo: ['Varita de la grieta', 'Atrapasueños', 'Capa de escamas de pez espejo', 'Capucha de lana del culto', 'Casco de cuero endurecido'],
    habilidades: ['Maldición de la coraza', 'Aguja siniestra', 'Maldición debilitante', 'Escalofrío', 'Aguja del desamparo'], pasivas: ['Puntería arcana', 'Potencia especial']});
  esencial({...D1, nivel: 5, atrib: [10, 2, 8, 6, 19],   // (aprobado 2026-11-07: Anulación; Muñeco vudú en lugar del Atrapasueños; + Guantes de cuero grueso)
    equipo: ['Varita de la grieta', 'Muñeco vudú', 'Capa de escamas de pez espejo', 'Capucha de lana del culto', 'Casco de cuero endurecido', 'Guantes de cuero grueso'],
    habilidades: ['Maldición de la coraza', 'Aguja siniestra', 'Maldición debilitante', 'Escalofrío', 'Aguja del desamparo', 'Anulación'], pasivas: ['Puntería arcana', 'Potencia especial']});
  esencial({linea: 'R1', nombre: 'Tirador de precisión', rol: 'rango', rolTxt: 'rango', nivel: 1, atrib: [7, 5, 7, 11, 3],   // (aprobado 2026-11-03)
    equipo: ['Arco de la espera', 'Chaleco de cuero', 'Botas de cuero de vaca'],
    habilidades: ['Tiro certero', 'Apuntar a la cabeza'], consumibles: ['Flecha perforante'],
    estrategia: 'Francotirador. Se queda lejos, apunta y cada disparo busca el crítico o pasar la armadura; si le llegan encima, se aleja y vuelve a disparar.'});
  // R1 Tirador de precisión (niveles 2 en adelante, de a uno desde el 2026-11-07).
  const R1 = {linea: 'R1', nombre: 'Tirador de precisión', rol: 'rango', rolTxt: 'rango', consumibles: ['Flecha perforante'],
    estrategia: 'Francotirador. Se queda lejos, apunta y cada disparo busca el crítico o pasar la armadura; si le llegan encima, se aleja y vuelve a disparar.'};
  esencial({...R1, nivel: 2, atrib: [8, 6, 7, 12, 3],   // (aprobado 2026-11-07: Vigilancia, Puntería; Casco de cuero endurecido y Guantes de agarre)
    equipo: ['Arco de la espera', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de agarre'],
    habilidades: ['Tiro certero', 'Apuntar a la cabeza', 'Vigilancia'], pasivas: ['Puntería']});
  esencial({...R1, nivel: 3, atrib: [8, 7, 8, 13, 3],   // (aprobado 2026-11-07: Tiro al arma; Arco de puntería en lugar del Arco de la espera)
    equipo: ['Arco de puntería', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de agarre'],
    habilidades: ['Tiro certero', 'Apuntar a la cabeza', 'Vigilancia', 'Tiro al arma'], pasivas: ['Puntería']});
  esencial({...R1, nivel: 4, atrib: [9, 8, 8, 14, 3],   // (aprobado 2026-11-07: Disparo señalador, Ojo crítico; Chaleco de kevlar)
    equipo: ['Arco de puntería', 'Chaleco de kevlar', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de agarre'],
    habilidades: ['Tiro certero', 'Apuntar a la cabeza', 'Vigilancia', 'Tiro al arma', 'Disparo señalador'], pasivas: ['Puntería', 'Ojo crítico']});
  esencial({...R1, nivel: 5, atrib: [10, 8, 9, 15, 3],   // (aprobado 2026-11-07: Flecha que atraviesa; Botas de mensajero; Cofia y Rodilleras de tatú por algo de Def. esp.)
    equipo: ['Arco de puntería', 'Chaleco de kevlar', 'Botas de mensajero', 'Cofia de anillas sueltas', 'Guantes de agarre', 'Rodilleras de caparazón de tatú carreta'],
    habilidades: ['Tiro certero', 'Apuntar a la cabeza', 'Vigilancia', 'Tiro al arma', 'Disparo señalador', 'Flecha que atraviesa'], pasivas: ['Puntería', 'Ojo crítico']});

  // ---- La tanda del 2026-11-03 (nivel 1 aprobado por el dueño; detalle y porqués en docs/creeps-humanoides.md). Atrib: Con · Fue · Agi · Des · Esp.
  // Los de Especial más alto juegan con SP (regla de arriba); los físicos, con turnos de espera.
  esencial({linea: 'T2', nombre: 'Muralla con púas', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [12, 7, 5, 6, 3],   // nivel 1 rehecho (Agi ≥ 5)
    equipo: ['Hacha con garfio', 'Puerta de granero', 'Coraza de cuero hervido'],
    habilidades: ['Coraza de púas', 'Aguante'], consumibles: ['Poción de Cuero Duro'],
    estrategia: 'Tanque. Castiga al que le pega: púas, aguante y un hachazo con garfio. No persigue: se planta.'});
  const T2 = {linea: 'T2', nombre: 'Muralla con púas', rol: 'tanque', rolTxt: 'tanque', consumibles: ['Poción de Cuero Duro'],
    estrategia: 'Tanque. Castiga al que le pega: púas para el que pega de cerca, velo para el que tira magia; provoca para que le peguen a él y no persigue: se planta.'};
  esencial({...T2, nivel: 2, atrib: [13, 8, 6, 6, 3],   // (aprobado 2026-11-07: Velo espejado; pasiva Piel curtida; + Cofia y Botas de cuero de vaca; dueño: del nv3 en adelante, subirle la Probabilidad de Golpe)
    equipo: ['Hacha con garfio', 'Puerta de granero', 'Coraza de cuero hervido', 'Cofia de anillas sueltas', 'Botas de cuero de vaca'],
    habilidades: ['Coraza de púas', 'Aguante', 'Velo espejado'], pasivas: ['Piel curtida']});
  // Orden nuevo (dueño, 2026-11-08: «espinas y provocar van muy bien para un tanque»): nv1 Coraza de púas + Aguante · nv2 Velo espejado · nv3 Provocar ·
  // nv4 Blindaje · nv5 Escudo humano; sale Segundo aliento. Del nv3 en adelante, un punto de Fuerza pasa a Especial (Provocar tira PdG.Esp + nivel contra Res.Mt).
  esencial({...T2, nivel: 3, atrib: [14, 7, 6, 8, 4],   // (aprobado 2026-11-08: Provocar; los dos puntos de Destreza a la PdG; las Espinas no se suman: el Mantelete de asedio en lugar del Escudo de pinchos del plan)
    equipo: ['Hacha con garfio', 'Mantelete de asedio', 'Coraza de cuero hervido', 'Cofia de anillas sueltas', 'Botas de cuero de vaca'],
    habilidades: ['Coraza de púas', 'Aguante', 'Velo espejado', '¡Tu vieeeeja! 😜'], pasivas: ['Piel curtida']});
  esencial({...T2, nivel: 4, atrib: [15, 7, 7, 9, 4],   // (aprobado 2026-11-08: Blindaje; pasiva Robustez; la Coraza de bronce con runas en lugar de las Pieles erizadas del plan —las Espinas no se suman—)
    equipo: ['Hacha con garfio', 'Mantelete de asedio', 'Coraza de bronce con runas', 'Cofia de anillas sueltas', 'Botas de cuero de vaca'],
    habilidades: ['Coraza de púas', 'Aguante', 'Velo espejado', '¡Tu vieeeeja! 😜', 'Blindaje'], pasivas: ['Piel curtida', 'Robustez']});
  esencial({...T2, nivel: 5, atrib: [16, 8, 7, 10, 4],   // (aprobado 2026-11-08: Escudo humano; el Hacha de abordaje en lugar del Hacha con garfio)
    equipo: ['Hacha de abordaje', 'Mantelete de asedio', 'Coraza de bronce con runas', 'Cofia de anillas sueltas', 'Botas de cuero de vaca'],
    habilidades: ['Coraza de púas', 'Aguante', 'Velo espejado', '¡Tu vieeeeja! 😜', 'Blindaje', 'Escudo humano'], pasivas: ['Piel curtida', 'Robustez']});
  esencial({linea: 'M2', nombre: 'Mago de escarcha', rol: 'mago', rolTxt: 'mágico', nivel: 1, atrib: [8, 2, 5, 6, 12],
    equipo: ['Varita de la ventisca', 'Escudo de cuero mojado', 'Capa de viajero', 'Anillo de escarcha'],
    habilidades: ['Dardo helado', 'Hálito polar'], consumibles: ['Poción de SP menor'],
    estrategia: 'Mago de control. No quema: frena. Encierra, empuja, deja el piso congelado y llena de Escarcha al grupo.'});
  const M2 = {linea: 'M2', nombre: 'Mago de escarcha', rol: 'mago', rolTxt: 'mágico', consumibles: ['Poción de SP menor'],
    estrategia: 'Mago de control. No quema: frena. Encierra, empuja, deja el piso congelado y llena de Escarcha al grupo.'};
  esencial({...M2, nivel: 2, atrib: [9, 2, 5, 6, 13],   // (aprobado 2026-11-09: Parpadeo, Potencia especial; + Polainas de cuero remendado y Escarpines de fieltro. Con SP: «los magos van a usar SP, no cooldown»)
    equipo: ['Varita de la ventisca', 'Escudo de cuero mojado', 'Capa de viajero', 'Anillo de escarcha', 'Polainas de cuero remendado', 'Escarpines de fieltro'],
    habilidades: ['Dardo helado', 'Hálito polar', 'Parpadeo'], pasivas: ['Potencia especial']});
  esencial({...M2, nivel: 3, atrib: [9, 2, 6, 6, 15],   // (aprobado 2026-11-09: Prisión de hielo; la mano del escudo pasa a un talismán Bueno, el Orbe de resguardo mayor; la varita sigue siendo la de la ventisca)
    equipo: ['Varita de la ventisca', 'Orbe de resguardo mayor', 'Capa de viajero', 'Anillo de escarcha', 'Polainas de cuero remendado', 'Escarpines de fieltro'],
    habilidades: ['Dardo helado', 'Hálito polar', 'Parpadeo', 'Prisión de hielo'], pasivas: ['Potencia especial']});
  esencial({...M2, nivel: 4, atrib: [10, 2, 6, 7, 17],   // (aprobado 2026-11-09: Ráfaga de viento + Temple mágico; el torso Bueno es el Chaleco de kevlar, no la Túnica del archivista: «a los magos, protección contra rango»)
    equipo: ['Varita de la ventisca', 'Orbe de resguardo mayor', 'Chaleco de kevlar', 'Anillo de escarcha', 'Polainas de cuero remendado', 'Escarpines de fieltro'],
    habilidades: ['Dardo helado', 'Hálito polar', 'Parpadeo', 'Prisión de hielo', 'Ráfaga de viento'], pasivas: ['Potencia especial', 'Temple mágico']});
  esencial({...M2, nivel: 5, atrib: [10, 2, 7, 7, 19],   // (aprobado 2026-11-09: Lluvia de escarcha + el Yelmo de bronce con runas en la cabeza; M2 completa)
    equipo: ['Varita de la ventisca', 'Orbe de resguardo mayor', 'Chaleco de kevlar', 'Anillo de escarcha', 'Polainas de cuero remendado', 'Escarpines de fieltro', 'Yelmo de bronce con runas'],
    habilidades: ['Dardo helado', 'Hálito polar', 'Parpadeo', 'Prisión de hielo', 'Ráfaga de viento', 'Lluvia de escarcha'], pasivas: ['Potencia especial', 'Temple mágico']});
  esencial({linea: 'M3', nombre: 'Mago del rayo', rol: 'mago', rolTxt: 'mágico', nivel: 1, atrib: [8, 2, 5, 6, 12],
    equipo: ['Varita de chispa eléctrica', 'Escudo de escamas de lagarto', 'Chaleco de cuero', 'Anillo de chispa'],
    habilidades: ['Centella', 'Zap'], consumibles: ['Poción de SP menor'],
    estrategia: 'Mago del rayo. El rayo salta entre los que se juntan y paraliza: corta turnos.'});
  // M3 Mago del rayo (niveles 2 en adelante, de a uno desde el 2026-11-12).
  const M3 = {linea: 'M3', nombre: 'Mago del rayo', rol: 'mago', rolTxt: 'mágico', consumibles: ['Poción de SP menor'],
    estrategia: 'Mago del rayo. El rayo salta entre los que se juntan y paraliza: corta turnos.'};
  esencial({...M3, nivel: 2, atrib: [9, 2, 5, 6, 14],   // (aprobado 2026-11-12: Parpadeo; pasiva Potencia especial; + Capucha de lana del culto y Guantes de goma: Def 3 / Def. especial 3, «dejalo así»)
    equipo: ['Varita de chispa eléctrica', 'Escudo de escamas de lagarto', 'Chaleco de cuero', 'Anillo de chispa', 'Capucha de lana del culto', 'Guantes de goma'],
    habilidades: ['Centella', 'Zap', 'Parpadeo'], pasivas: ['Potencia especial']});
  esencial({...M3, nivel: 3, atrib: [9, 2, 6, 6, 16],   // (aprobado 2026-11-12: Cadena de rayos; la varita pasa a Buena: Varita del relámpago)
    equipo: ['Varita del relámpago', 'Escudo de escamas de lagarto', 'Chaleco de cuero', 'Anillo de chispa', 'Capucha de lana del culto', 'Guantes de goma'],
    habilidades: ['Centella', 'Zap', 'Parpadeo', 'Cadena de rayos'], pasivas: ['Potencia especial']});
  esencial({...M3, nivel: 4, atrib: [10, 2, 6, 7, 17],   // (aprobado 2026-11-12: Descarga arcana; pasiva Temple mágico; el escudo pasa a Buena: Escudo de lenga del monasterio)
    equipo: ['Varita del relámpago', 'Escudo de lenga del monasterio', 'Chaleco de cuero', 'Anillo de chispa', 'Capucha de lana del culto', 'Guantes de goma'],
    habilidades: ['Centella', 'Zap', 'Parpadeo', 'Cadena de rayos', 'Descarga arcana'], pasivas: ['Potencia especial', 'Temple mágico']});
  esencial({...M3, nivel: 5, atrib: [10, 2, 7, 7, 19],   // (aprobado 2026-11-13: Tormenta arcana; Jubón de cuero tachonado en lugar del Chaleco)
    equipo: ['Varita del relámpago', 'Escudo de lenga del monasterio', 'Jubón de cuero tachonado', 'Anillo de chispa', 'Capucha de lana del culto', 'Guantes de goma'],
    habilidades: ['Centella', 'Zap', 'Parpadeo', 'Cadena de rayos', 'Descarga arcana', 'Tormenta arcana'], pasivas: ['Potencia especial', 'Temple mágico']});
  esencial({linea: 'M4', nombre: 'Arcano', rol: 'mago', rolTxt: 'mágico', nivel: 1, atrib: [8, 2, 6, 5, 12],
    equipo: ['Varita del gancho', 'Brújula del baqueano', 'Chaleco de cuero', 'Zapatillas de lona'],
    habilidades: ['Parpadeo', 'Nova arcana'], consumibles: ['Poción de SP menor'],
    estrategia: 'Mago de control y movilidad. Decide dónde está cada uno: aparece, empuja con la Nova, atrae con el gancho y se va.'});
  // M4 Arcano (niveles 2 en adelante, de a uno desde el 2026-11-18; en modo SP).
  const M4 = {linea: 'M4', nombre: 'Arcano', rol: 'mago', rolTxt: 'mágico', consumibles: ['Poción de SP menor'],
    estrategia: 'Mago de control y movilidad. Decide dónde está cada uno: aparece, empuja con la Nova, atrae con el gancho y se va.'};
  esencial({...M4, nivel: 2, atrib: [9, 2, 6, 5, 14],   // (aprobado 2026-11-18: Lanza arcana, Largo alcance arcano; + Vincha de cuero de mula ánima y Polainas de cuero remendado)
    equipo: ['Varita del gancho', 'Brújula del baqueano', 'Chaleco de cuero', 'Zapatillas de lona', 'Vincha de cuero de mula ánima', 'Polainas de cuero remendado'],
    habilidades: ['Parpadeo', 'Nova arcana', 'Lanza arcana'], pasivas: ['Rango amplificado']});
  esencial({...M4, nivel: 3, atrib: [9, 2, 7, 6, 15],   // (aprobado 2026-11-18: Portal trampa; la Cabeza reducida de jíbaro, Buena, en lugar de la Brújula)
    equipo: ['Varita del gancho', 'Cabeza reducida de jíbaro', 'Chaleco de cuero', 'Zapatillas de lona', 'Vincha de cuero de mula ánima', 'Polainas de cuero remendado'],
    habilidades: ['Parpadeo', 'Nova arcana', 'Lanza arcana', 'Portal trampa'], pasivas: ['Rango amplificado']});
  esencial({...M4, nivel: 4, atrib: [10, 2, 7, 6, 17],   // (aprobado 2026-11-18: Andanada arcana recosteada, 9 SP fijos; Puntería arcana; la Túnica del archivista, Buena, en lugar del Chaleco de cuero)
    equipo: ['Varita del gancho', 'Cabeza reducida de jíbaro', 'Túnica del archivista', 'Zapatillas de lona', 'Vincha de cuero de mula ánima', 'Polainas de cuero remendado'],
    habilidades: ['Parpadeo', 'Nova arcana', 'Lanza arcana', 'Portal trampa', 'Andanada arcana'], pasivas: ['Rango amplificado', 'Puntería arcana']});
  esencial({...M4, nivel: 5, atrib: [10, 2, 8, 7, 18],   // (aprobado 2026-11-18: Intercambio arcano, en lugar de la Tormenta arcana del M3; las Botas de mensajero, Buenas, en lugar de las Zapatillas de lona; M4 completa)
    equipo: ['Varita del gancho', 'Cabeza reducida de jíbaro', 'Túnica del archivista', 'Botas de mensajero', 'Vincha de cuero de mula ánima', 'Polainas de cuero remendado'],
    habilidades: ['Parpadeo', 'Nova arcana', 'Lanza arcana', 'Portal trampa', 'Andanada arcana', 'Intercambio arcano'], pasivas: ['Rango amplificado', 'Puntería arcana']});
  esencial({linea: 'H1', nombre: 'Embestidor', rol: 'hibrido', rolTxt: 'melee', nivel: 1, atrib: [10, 7, 7, 7, 2],   // (2026-11-09, dueño: «bajale la fuerza»: Fue −1, Agi +1 → 7 No2, ataca y corre 3)
    equipo: ['Hacha de verdugo de pueblo', 'Chaleco de cuero', 'Anillo de Paso Fantasma'],
    habilidades: ['Carga que derriba', 'Takle'], consumibles: ['Pergamino grupal de Paso Fantasma'],
    estrategia: 'Híbrido. Cruza el campo y se lleva puesto a uno: derriba y empuja, le rompe la línea al grupo y llega a los de atrás.'});
  // H1 Embestidor (niveles 2 en adelante, aprobados de a uno desde el 2026-11-06).
  const H1 = {linea: 'H1', nombre: 'Embestidor', rol: 'hibrido', rolTxt: 'melee', consumibles: ['Pergamino grupal de Paso Fantasma'],
    estrategia: 'Híbrido. Cruza el campo y se lleva puesto a uno: derriba y empuja, le rompe la línea al grupo y llega a los de atrás.'};
  esencial({...H1, nivel: 2, atrib: [11, 9, 7, 7, 2],
    equipo: ['Hacha de verdugo de pueblo', 'Chaleco de cuero', 'Anillo de Paso Fantasma', 'Cofia de anillas sueltas', 'Botas de cuero de vaca'],
    habilidades: ['Carga que derriba', 'Takle', 'Pegar fuerte'], pasivas: ['Impulso']});
  esencial({...H1, nivel: 3, atrib: [12, 10, 7, 8, 2],
    equipo: ['Hacha del verdugo de la capital', 'Chaleco de cuero', 'Anillo de Paso Fantasma', 'Cofia de anillas sueltas', 'Botas de cuero de vaca'],
    habilidades: ['Carga que derriba', 'Takle', 'Pegar fuerte', 'Salto aplastante'], pasivas: ['Impulso']});
  esencial({...H1, nivel: 4, atrib: [13, 11, 8, 8, 2],
    equipo: ['Hacha del verdugo de la capital', 'Jubón de cuero tachonado', 'Anillo de Paso Fantasma', 'Cofia de anillas sueltas', 'Botas de cuero de vaca'],
    habilidades: ['Carga que derriba', 'Takle', 'Pegar fuerte', 'Salto aplastante', 'Aguante'], pasivas: ['Impulso', 'Robustez']});
  esencial({...H1, nivel: 5, atrib: [14, 12, 8, 9, 2],   // (aprobado 2026-11-11: Furia; Casco de bandas remachadas en lugar de la Cofia; + Guanteletes de cuero tachonado —no los de hierro, que restan Iniciativa—)
    equipo: ['Hacha del verdugo de la capital', 'Jubón de cuero tachonado', 'Anillo de Paso Fantasma', 'Casco de bandas remachadas', 'Botas de cuero de vaca', 'Guanteletes de cuero tachonado'],
    habilidades: ['Carga que derriba', 'Takle', 'Pegar fuerte', 'Salto aplastante', 'Aguante', 'Furia'], pasivas: ['Impulso', 'Robustez']});
  esencial({linea: 'H2', nombre: 'Saltador', rol: 'hibrido', rolTxt: 'melee', nivel: 1, atrib: [9, 9, 6, 7, 2],
    equipo: ['Hacha de vikingo', 'Rodela tachonada', 'Chaleco de cuero', 'Botas de cuero de vaca'],
    habilidades: ['Salto', 'Pegar fuerte'], consumibles: ['Poción de Cuero Duro'],
    estrategia: 'Híbrido. Salta por encima de la primera línea y cae entre los de atrás; ahí se planta y pega.'});
  const H2 = {linea: 'H2', nombre: 'Saltador', rol: 'hibrido', rolTxt: 'melee', consumibles: ['Poción de Cuero Duro'],
    estrategia: 'Híbrido. Entra saltando por encima de la primera línea y cae entre los de atrás; si lo rodean, pisotea y aguanta; sale con el Dash o saltando, y en el último nivel barre a todos los que lo rodean.'};
  // Orden de las habilidades (dueño, 2026-11-08): nv1 Salto y Pegar fuerte · nv2 Pisotón · nv3 Aguante · nv4 Dash · nv5 Barrido.
  esencial({...H2, nivel: 2, atrib: [10, 9, 7, 8, 2],   // (aprobado 2026-11-08: Pisotón y Piel curtida —el Barrido pasó al nv5—; + Casco de cuero endurecido y Polainas de cuero remendado; un punto de Fuerza pasó a Destreza, dueño: «un poco de destreza… no agilidad»)
    equipo: ['Hacha de vikingo', 'Rodela tachonada', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Polainas de cuero remendado'],
    habilidades: ['Salto', 'Pegar fuerte', 'Pisotón'], pasivas: ['Piel curtida']});
  esencial({...H2, nivel: 3, atrib: [11, 10, 7, 9, 2],   // (aprobado 2026-11-08: Aguante —antes Pisotón, que pasó al nv2—; el hacha pasa a la del aserrador, Buena: 2 dados, Rompe armadura 33 %, Derribar 25 %)
    equipo: ['Hacha del aserrador', 'Rodela tachonada', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Polainas de cuero remendado'],
    habilidades: ['Salto', 'Pegar fuerte', 'Pisotón', 'Aguante'], pasivas: ['Piel curtida']});
  esencial({...H2, nivel: 4, atrib: [12, 11, 8, 9, 2],   // (aprobado 2026-11-08: Dash —antes Aguante, que pasó al nv3— y Robustez; el torso Bueno es la Coraza de primera línea —las Pieles erizadas se descartaron para que no se parezca al Berserker—)
    equipo: ['Hacha del aserrador', 'Rodela tachonada', 'Coraza de primera línea', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Polainas de cuero remendado'],
    habilidades: ['Salto', 'Pegar fuerte', 'Pisotón', 'Aguante', 'Dash'], pasivas: ['Piel curtida', 'Robustez']});
  esencial({...H2, nivel: 5, atrib: [13, 12, 8, 10, 2],   // (aprobado 2026-11-08: Barrido; la tercera Buena son las Grebas del carnero —Embestida +2 PdG si los últimos 2 pasos fueron en línea recta; el Salto y el Dash no cuentan—)
    equipo: ['Hacha del aserrador', 'Rodela tachonada', 'Coraza de primera línea', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Grebas del carnero'],
    habilidades: ['Salto', 'Pegar fuerte', 'Pisotón', 'Aguante', 'Dash', 'Barrido'], pasivas: ['Piel curtida', 'Robustez']});
  esencial({linea: 'W2', nombre: 'Berserker', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [9, 8, 6, 8, 2],   // dos armas (el ataque con la segunda, pendiente de programar en creeps)
    equipo: ['Sable del tahúr', 'Facón de paisano', 'Chaleco de cuero', 'Botas de cuero de vaca'],
    habilidades: ['Golpe desesperado', 'Furia'], consumibles: ['Poción de Regeneración menor'],
    estrategia: 'Warrior. Cuanto más herido, más peligroso: sable y facón, busca el crítico y no se cuida.'});
  const W2 = {linea: 'W2', nombre: 'Berserker', rol: 'warrior', rolTxt: 'melee', consumibles: ['Poción de Regeneración menor'],
    estrategia: 'Warrior. Cuanto más herido, más peligroso: espada y facón (en el nv5, dos espadas), busca el crítico y no se cuida.'};
  esencial({...W2, nivel: 2, atrib: [10, 9, 6, 9, 2],   // (aprobado 2026-11-07: Pegar fuerte; pasiva Robustez, que compensa el −5 de vida del Anillo maldito del berserker; + Casco de cuero endurecido y el anillo)
    equipo: ['Sable del tahúr', 'Facón de paisano', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Anillo maldito del berserker'],
    habilidades: ['Golpe desesperado', 'Furia', 'Pegar fuerte'], pasivas: ['Robustez']});
  esencial({...W2, nivel: 3, atrib: [11, 10, 7, 9, 2],   // (aprobado 2026-11-07: Aguante; la Espada del Jefe de los Mil Caminos en lugar del sable; sube Agi y no Des: «me importan los nitros de la agilidad»; en el nv4, +1 Des)
    equipo: ['Espada del Jefe de los Mil Caminos', 'Facón de paisano', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Anillo maldito del berserker'],
    habilidades: ['Golpe desesperado', 'Furia', 'Pegar fuerte', 'Aguante'], pasivas: ['Robustez']});
  esencial({...W2, nivel: 4, atrib: [12, 11, 7, 10, 2],   // (aprobado 2026-11-07: Golpe brutal; +1 Des como se dijo en el nv3; las Pieles erizadas del berserker en lugar del Chaleco; pasiva Regeneración en lugar de Voluntad de hierro, elección del dueño)
    equipo: ['Espada del Jefe de los Mil Caminos', 'Facón de paisano', 'Pieles erizadas del berserker', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Anillo maldito del berserker'],
    habilidades: ['Golpe desesperado', 'Furia', 'Pegar fuerte', 'Aguante', 'Golpe brutal'], pasivas: ['Robustez', 'Regeneración']});
  esencial({...W2, nivel: 5, atrib: [13, 12, 8, 10, 2],   // (aprobado 2026-11-08: Barrido; la Espada larga en lugar del Facón, como segunda arma — ya con los bonos por arma: PdG 11 con ella, 10 con la del Jefe)
    equipo: ['Espada del Jefe de los Mil Caminos', 'Espada larga', 'Pieles erizadas del berserker', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Anillo maldito del berserker'],
    habilidades: ['Golpe desesperado', 'Furia', 'Pegar fuerte', 'Aguante', 'Golpe brutal', 'Barrido'], pasivas: ['Robustez', 'Regeneración']});
  esencial({linea: 'L2', nombre: 'Envenenador', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [7, 5, 9, 10, 2],
    equipo: ['Daga ritual', 'Chaleco de cuero', 'Guantes de agarre'],
    habilidades: ['Estocada', 'Hoja envenenada'], consumibles: ['Óleo venenoso'],
    estrategia: 'Choque liviano. Pega con una daga untada, acumula veneno y se aleja.'});
  // L2 Envenenador (niveles 2 en adelante, de a uno desde el 2026-11-07).
  const L2 = {linea: 'L2', nombre: 'Envenenador', rol: 'liviano', rolTxt: 'asalto', consumibles: ['Óleo venenoso'],
    estrategia: 'Choque liviano. Pega con una daga untada, acumula veneno y se aleja.'};
  esencial({...L2, nivel: 2, atrib: [8, 6, 9, 11, 2],   // (aprobado 2026-11-07: Tajo veloz; pasiva Escurridizo en lugar de Perforante, que se pisaba con la Estocada; + Zuecos y Calzas de escapista)
    equipo: ['Daga ritual', 'Chaleco de cuero', 'Guantes de agarre', 'Zuecos de boticario', 'Calzas de escapista'],
    habilidades: ['Estocada', 'Hoja envenenada', 'Tajo veloz'], pasivas: ['Escurridizo']});
  esencial({...L2, nivel: 3, atrib: [8, 7, 10, 12, 2],   // (aprobado 2026-11-07: Golpe a la rodilla; la daga pasa a la Daga de la viuda verde, Veneno 3 siempre, sin Perfora)
    equipo: ['Daga de la viuda verde', 'Chaleco de cuero', 'Guantes de agarre', 'Zuecos de boticario', 'Calzas de escapista'],
    habilidades: ['Estocada', 'Hoja envenenada', 'Tajo veloz', 'Golpe a la rodilla'], pasivas: ['Escurridizo']});
  esencial({...L2, nivel: 4, atrib: [9, 7, 11, 13, 2],   // (aprobado 2026-11-07: Hit and run, Pies ligeros; Fue queda en 7 y sube Agi; Chaqueta del corredor; Perneras de cuero hervido en lugar de las Calzas de escapista)
    equipo: ['Daga de la viuda verde', 'Chaqueta del corredor', 'Guantes de agarre', 'Zuecos de boticario', 'Perneras de cuero hervido'],
    habilidades: ['Estocada', 'Hoja envenenada', 'Tajo veloz', 'Golpe a la rodilla', 'Hit and run'], pasivas: ['Escurridizo', 'Pies ligeros']});
  esencial({...L2, nivel: 5, atrib: [10, 7, 12, 14, 2],   // (aprobado 2026-11-07: Ráfaga de cortes + Anillo del pantano; fuerte a propósito, dueño: «así probamos cómo balancear algo que se puede llegar a romper por balance»; el Veneno se suma entero: una Ráfaga deja 12 stacks ≈ 78 de daño en el tiempo)
    equipo: ['Daga de la viuda verde', 'Chaqueta del corredor', 'Guantes de agarre', 'Zuecos de boticario', 'Perneras de cuero hervido', 'Anillo del pantano'],
    habilidades: ['Estocada', 'Hoja envenenada', 'Tajo veloz', 'Golpe a la rodilla', 'Hit and run', 'Ráfaga de cortes'], pasivas: ['Escurridizo', 'Pies ligeros']});
  esencial({linea: 'L3', nombre: 'Asesino de las sombras', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [6, 5, 9, 11, 2],
    equipo: ['Punzón de hielo', 'Chaleco de cuero', 'Botas de suela de goma'],
    habilidades: ['Ojo de asesino', 'Bomba de humo'], consumibles: ['Pergamino grupal de Paso Fantasma'],
    estrategia: 'Choque liviano. Desaparece, aparece por la espalda y busca el crítico: va al golpe único.'});
  // L3 Asesino de las sombras (niveles 2 en adelante, de a uno desde el 2026-11-09).
  const L3 = {linea: 'L3', nombre: 'Asesino de las sombras', rol: 'liviano', rolTxt: 'asalto', consumibles: ['Pergamino grupal de Paso Fantasma'],
    estrategia: 'Choque liviano. Desaparece, aparece por la espalda y busca el crítico: va al golpe único.'};
  esencial({...L3, nivel: 2, atrib: [7, 6, 9, 12, 2],   // (aprobado 2026-11-09: Finta, sin crítico desde ese día; pasiva Ojo crítico; + Guantes de agarre y Capucha de emboscada)
    equipo: ['Punzón de hielo', 'Chaleco de cuero', 'Botas de suela de goma', 'Guantes de agarre', 'Capucha de emboscada'],
    habilidades: ['Ojo de asesino', 'Bomba de humo', 'Finta'], pasivas: ['Ojo crítico']});
  esencial({...L3, nivel: 3, atrib: [7, 7, 10, 13, 2],   // (aprobado 2026-11-09: Puñalada por la espalda; el arma pasa a Buena: Puñal de sombra)
    equipo: ['Puñal de sombra', 'Chaleco de cuero', 'Botas de suela de goma', 'Guantes de agarre', 'Capucha de emboscada'],
    habilidades: ['Ojo de asesino', 'Bomba de humo', 'Finta', 'Puñalada por la espalda'], pasivas: ['Ojo crítico']});
  esencial({...L3, nivel: 4, atrib: [8, 8, 10, 14, 2],   // (aprobado 2026-11-09: Dash en lugar del Tajo veloz, que se pisaba con la Finta nueva; Ropas de sombra finas)
    equipo: ['Puñal de sombra', 'Ropas de sombra finas', 'Botas de suela de goma', 'Guantes de agarre', 'Capucha de emboscada'],
    habilidades: ['Ojo de asesino', 'Bomba de humo', 'Finta', 'Puñalada por la espalda', 'Dash'], pasivas: ['Ojo crítico', 'Paso ligero']});
  esencial({...L3, nivel: 5, atrib: [9, 8, 11, 15, 2],   // (aprobado 2026-11-09: Degollar y la Bombacha de cuatrero; muy letal, para la ronda de balance)
    equipo: ['Puñal de sombra', 'Ropas de sombra finas', 'Botas de suela de goma', 'Guantes de agarre', 'Capucha de emboscada', 'Bombacha de cuatrero'],
    habilidades: ['Ojo de asesino', 'Bomba de humo', 'Finta', 'Puñalada por la espalda', 'Dash', 'Degollar'], pasivas: ['Ojo crítico', 'Paso ligero']});
  esencial({linea: 'L4', nombre: 'Hostigador con trampas', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [7, 6, 8, 10, 2],   // (2026-11-03, dueño: «ya terminamos el L4»)
    equipo: ['Cortaplumas', 'Chaleco de cuero', 'Calzas de cuero flexible'],
    habilidades: ['Cordón oculto', 'Hit and run'], consumibles: ['Red de caza'],
    estrategia: 'Choque liviano. Pica, se va y te hace pisar algo: tiende un cordón, pega y se aleja por arriba; el que lo persigue tropieza.'});
  const L4 = {linea: 'L4', nombre: 'Hostigador con trampas', rol: 'liviano', rolTxt: 'asalto', consumibles: ['Red de caza'],
    estrategia: 'Choque liviano. Pica, se va y te hace pisar algo: tiende un cordón, pega y se aleja por arriba; el que lo persigue tropieza.'};
  esencial({...L4, nivel: 2, atrib: [8, 7, 8, 11, 2],   // (aprobado 2026-11-09: Tajo veloz, Pies ligeros; + Escarpines de fieltro y Capucha de emboscada)
    equipo: ['Cortaplumas', 'Chaleco de cuero', 'Calzas de cuero flexible', 'Escarpines de fieltro', 'Capucha de emboscada'],
    habilidades: ['Cordón oculto', 'Hit and run', 'Tajo veloz'], pasivas: ['Pies ligeros']});
  esencial({...L4, nivel: 3, atrib: [8, 8, 9, 12, 2],   // (aprobado 2026-11-09: Abrojos; el arma Buena: Aguja de corsario, 2 dados, PdG +1, Perfora 1)
    equipo: ['Aguja de corsario', 'Chaleco de cuero', 'Calzas de cuero flexible', 'Escarpines de fieltro', 'Capucha de emboscada'],
    habilidades: ['Cordón oculto', 'Hit and run', 'Tajo veloz', 'Abrojos'], pasivas: ['Pies ligeros']});
  esencial({...L4, nivel: 4, atrib: [9, 9, 9, 13, 2],   // (aprobado 2026-11-09: Polvo cegador, Puntería; la Buena en las manos: Guantes del estoque, y se queda el Chaleco)
    equipo: ['Aguja de corsario', 'Chaleco de cuero', 'Calzas de cuero flexible', 'Escarpines de fieltro', 'Capucha de emboscada', 'Guantes del estoque'],
    habilidades: ['Cordón oculto', 'Hit and run', 'Tajo veloz', 'Abrojos', 'Polvo cegador'], pasivas: ['Pies ligeros', 'Puntería']});
  esencial({...L4, nivel: 5, atrib: [10, 9, 10, 14, 2],   // (aprobado 2026-11-09: Dash; la tercera Buena en los pies: Botas del desertor, Retirada limpia 50 %)
    equipo: ['Aguja de corsario', 'Chaleco de cuero', 'Calzas de cuero flexible', 'Botas del desertor', 'Capucha de emboscada', 'Guantes del estoque'],
    habilidades: ['Cordón oculto', 'Hit and run', 'Tajo veloz', 'Abrojos', 'Polvo cegador', 'Dash'], pasivas: ['Pies ligeros', 'Puntería']});
  esencial({linea: 'R2', nombre: 'Hostigador a distancia', rol: 'rango', rolTxt: 'rango', nivel: 1, atrib: [7, 5, 9, 10, 2],
    equipo: ['Arco de tiro ligero', 'Chaleco de cuero', 'Escarpines de fieltro'],
    habilidades: ['Tiro certero', 'Disparo y repliegue'], consumibles: ['Flecha silbadora'],
    estrategia: 'Rango. Se reacomoda y dispara: nunca está donde lo dejaste. Hay que ir a buscarlo.'});
  const R2 = {linea: 'R2', nombre: 'Hostigador a distancia', rol: 'rango', rolTxt: 'rango', consumibles: ['Flecha silbadora'],
    estrategia: 'Rango. Se reacomoda y dispara: nunca está donde lo dejaste. Hay que ir a buscarlo.'};
  esencial({...R2, nivel: 2, atrib: [8, 6, 9, 11, 2],   // (aprobado 2026-11-09: Mantener a raya, Pies ligeros; + Guantes de agarre y Cofia de anillas sueltas)
    equipo: ['Arco de tiro ligero', 'Chaleco de cuero', 'Escarpines de fieltro', 'Guantes de agarre', 'Cofia de anillas sueltas'],
    habilidades: ['Tiro certero', 'Disparo y repliegue', 'Mantener a raya'], pasivas: ['Pies ligeros']});
  esencial({...R2, nivel: 3, atrib: [8, 7, 10, 12, 2],   // (aprobado 2026-11-09: Tiro a la rodilla; el arco, Arco de la sombra)
    equipo: ['Arco de la sombra', 'Chaleco de cuero', 'Escarpines de fieltro', 'Guantes de agarre', 'Cofia de anillas sueltas'],
    habilidades: ['Tiro certero', 'Disparo y repliegue', 'Mantener a raya', 'Tiro a la rodilla'], pasivas: ['Pies ligeros']});
  esencial({...R2, nivel: 4, atrib: [8, 8, 11, 13, 2],   // (aprobado 2026-11-09, dueño: el punto de Constitución a Agilidad; la pasiva, Escurridizo en lugar de Prisa)
    equipo: ['Arco de la sombra', 'Chaleco de kevlar', 'Escarpines de fieltro', 'Guantes de agarre', 'Cofia de anillas sueltas'],
    habilidades: ['Tiro certero', 'Disparo y repliegue', 'Mantener a raya', 'Tiro a la rodilla', 'Disparo señalador'], pasivas: ['Pies ligeros', 'Escurridizo']});
  esencial({...R2, nivel: 5, atrib: [9, 8, 12, 14, 2],   // (aprobado 2026-11-09, dueño: «me cierra el nivel cinco»; los Guantes de cetrero: PdG a distancia +2)
    equipo: ['Arco de la sombra', 'Chaleco de kevlar', 'Escarpines de fieltro', 'Guantes de cetrero', 'Cofia de anillas sueltas'],
    habilidades: ['Tiro certero', 'Disparo y repliegue', 'Mantener a raya', 'Tiro a la rodilla', 'Disparo señalador', 'Ráfaga encadenada'], pasivas: ['Pies ligeros', 'Escurridizo']});
  const S2 = {linea: 'S2', nombre: 'Abanderado', rol: 'support', rolTxt: 'apoyo', consumibles: ['Pergamino grupal de Furia de Combate'],
    estrategia: 'Support. El soldado de la bandera: no cura, hace pegar más a los suyos y pelea con lanza al lado del grupo.'};
  esencial({...S2, nivel: 1, atrib: [10, 7, 6, 7, 3],
    equipo: ['Lanza corta', 'Estandarte del muro', 'Chaleco de cuero', 'Botas de caña alta de estanciero'],
    habilidades: ['Potencia', '¡A la carga!']});
  esencial({...S2, nivel: 2, atrib: [11, 7, 7, 8, 3],   // (aprobado 2026-11-09: Bendecir el arma, Marcar el ritmo; + Cofia de anillas sueltas y Guantes de agarre)
    equipo: ['Lanza corta', 'Estandarte del muro', 'Chaleco de cuero', 'Botas de caña alta de estanciero', 'Cofia de anillas sueltas', 'Guantes de agarre'],
    habilidades: ['Potencia', '¡A la carga!', 'Bendecir el arma'], pasivas: ['Marcar el ritmo']});
  esencial({...S2, nivel: 3, atrib: [12, 8, 7, 8, 4],   // (aprobado 2026-11-10: Redoble de tambores; el estandarte, de Buena: el Estandarte de la vanguardia, creado ese día)
    equipo: ['Lanza corta', 'Estandarte de la vanguardia', 'Chaleco de cuero', 'Botas de caña alta de estanciero', 'Cofia de anillas sueltas', 'Guantes de agarre'],
    habilidades: ['Potencia', '¡A la carga!', 'Bendecir el arma', 'Redoble de tambores'], pasivas: ['Marcar el ritmo']});
  esencial({...S2, nivel: 4, atrib: [13, 8, 8, 9, 4],   // (aprobado 2026-11-10: Arenga, Voluntad de hierro; el chaleco, de Buena: el Peto de cuero de oficial)
    equipo: ['Lanza corta', 'Estandarte de la vanguardia', 'Peto de cuero de oficial', 'Botas de caña alta de estanciero', 'Cofia de anillas sueltas', 'Guantes de agarre'],
    habilidades: ['Potencia', '¡A la carga!', 'Bendecir el arma', 'Redoble de tambores', 'Arenga'], pasivas: ['Marcar el ritmo', 'Voluntad de hierro']});
  esencial({...S2, nivel: 5, atrib: [14, 9, 8, 9, 5],   // (aprobado 2026-11-10: Estandarte de guerra; la lanza, de Buena: la Lanza del abanderado, creada porque no había lanza Buena de una mano)
    equipo: ['Lanza del abanderado', 'Estandarte de la vanguardia', 'Peto de cuero de oficial', 'Botas de caña alta de estanciero', 'Cofia de anillas sueltas', 'Guantes de agarre'],
    habilidades: ['Potencia', '¡A la carga!', 'Bendecir el arma', 'Redoble de tambores', 'Arenga', 'Estandarte de guerra'], pasivas: ['Marcar el ritmo', 'Voluntad de hierro']});
  const S3 = {linea: 'S3', nombre: 'Armero', rol: 'support', rolTxt: 'apoyo', consumibles: ['Pergamino grupal de Furia de Combate'],
    estrategia: 'Support. El herrero del grupo: les mejora las armas a los suyos (bendición, elemento) y pelea al lado.'};
  esencial({...S3, nivel: 1, atrib: [10, 8, 6, 6, 3],
    equipo: ['Hacha del herrero de pueblo', 'Chaleco de cuero', 'Cofia de anillas sueltas'],
    habilidades: ['Bendecir el arma', 'Arma elemental']});
  esencial({...S3, nivel: 2, atrib: [11, 9, 6, 7, 3],   // (aprobado 2026-11-13: Armas perforantes, Piel curtida; + Botas de caña alta de estanciero y Guantes de cuero grueso)
    equipo: ['Hacha del herrero de pueblo', 'Chaleco de cuero', 'Cofia de anillas sueltas', 'Botas de caña alta de estanciero', 'Guantes de cuero grueso'],
    habilidades: ['Bendecir el arma', 'Arma elemental', 'Armas perforantes'], pasivas: ['Piel curtida']});
  esencial({...S3, nivel: 3, atrib: [12, 9, 7, 7, 4],   // (aprobado 2026-11-14: Ojo certero; el Martillo de herrero, Buena, en lugar del hacha)
    equipo: ['Martillo de herrero', 'Chaleco de cuero', 'Cofia de anillas sueltas', 'Botas de caña alta de estanciero', 'Guantes de cuero grueso'],
    habilidades: ['Bendecir el arma', 'Arma elemental', 'Armas perforantes', 'Ojo certero'], pasivas: ['Piel curtida']});
  esencial({...S3, nivel: 4, atrib: [13, 10, 7, 8, 4],   // (aprobado 2026-11-14: Potencia, Desvío hábil; la Coraza de hierro batido, Buena, en lugar del Chaleco de cuero)
    equipo: ['Martillo de herrero', 'Coraza de hierro batido', 'Cofia de anillas sueltas', 'Botas de caña alta de estanciero', 'Guantes de cuero grueso'],
    habilidades: ['Bendecir el arma', 'Arma elemental', 'Armas perforantes', 'Ojo certero', 'Potencia'], pasivas: ['Piel curtida', 'Desvío hábil']});
  esencial({...S3, nivel: 5, atrib: [14, 11, 8, 8, 4],   // (aprobado 2026-11-14: Abrojos en lugar de Señalar la presa —con Especial 4 no entraba—; el Yelmo de bronce con runas, Buena, en lugar de la Cofia)
    equipo: ['Martillo de herrero', 'Coraza de hierro batido', 'Yelmo de bronce con runas', 'Botas de caña alta de estanciero', 'Guantes de cuero grueso'],
    habilidades: ['Bendecir el arma', 'Arma elemental', 'Armas perforantes', 'Ojo certero', 'Potencia', 'Abrojos'], pasivas: ['Piel curtida', 'Desvío hábil']});
  const S4 = {linea: 'S4', nombre: 'Protector', rol: 'support', rolTxt: 'apoyo', consumibles: ['Poción de HP'],
    estrategia: 'Support. Juega en el turno de los demás: escudo y +3 a la defensa en el momento justo; con los pilares tapa al que dispara.'};
  esencial({...S4, nivel: 1, atrib: [9, 2, 6, 4, 12],
    equipo: ['Varita de los pilares', 'Escudo de madera forrado en lienzo', 'Chaleco de cuero', 'Escarpines de piel de cururú'],
    habilidades: ['Potencia', 'Arrojo']});
  // S4 Protector (niveles 2 en adelante, aprobados de a uno el 2026-11-19; en modo SP).
  esencial({...S4, nivel: 2, atrib: [10, 2, 6, 5, 13],   // (aprobado 2026-11-19: Coraza de púas, Largo alcance arcano; + Sombrero humectante y Polainas de cuero remendado)
    equipo: ['Varita de los pilares', 'Escudo de madera forrado en lienzo', 'Chaleco de cuero', 'Escarpines de piel de cururú', 'Sombrero humectante', 'Polainas de cuero remendado'],
    habilidades: ['Potencia', 'Arrojo', 'Coraza de púas'], pasivas: ['Rango amplificado']});
  esencial({...S4, nivel: 3, atrib: [10, 2, 7, 5, 15],   // (aprobado 2026-11-19: Velo espejado; el Escudo de la guardia, Buena, en lugar del Escudo de madera)
    equipo: ['Varita de los pilares', 'Escudo de la guardia', 'Chaleco de cuero', 'Escarpines de piel de cururú', 'Sombrero humectante', 'Polainas de cuero remendado'],
    habilidades: ['Potencia', 'Arrojo', 'Coraza de púas', 'Velo espejado'], pasivas: ['Rango amplificado']});
  esencial({...S4, nivel: 4, atrib: [11, 2, 7, 6, 16],   // (aprobado 2026-11-19: Purificar, Recuperación mental; el Sombrero humectante bordado, Buena, en lugar del Sombrero)
    equipo: ['Varita de los pilares', 'Escudo de la guardia', 'Chaleco de cuero', 'Escarpines de piel de cururú', 'Sombrero humectante bordado', 'Polainas de cuero remendado'],
    habilidades: ['Potencia', 'Arrojo', 'Coraza de púas', 'Velo espejado', 'Purificar'], pasivas: ['Rango amplificado', 'Recuperación mental']});
  esencial({...S4, nivel: 5, atrib: [11, 2, 8, 6, 18],   // (aprobado 2026-11-19: Tirar la bronca; el Jubón de cuero tachonado, Buena, en lugar del Chaleco de cuero; S4 completa)
    equipo: ['Varita de los pilares', 'Escudo de la guardia', 'Jubón de cuero tachonado', 'Escarpines de piel de cururú', 'Sombrero humectante bordado', 'Polainas de cuero remendado'],
    habilidades: ['Potencia', 'Arrojo', 'Coraza de púas', 'Velo espejado', 'Purificar', 'Tirar la bronca'], pasivas: ['Rango amplificado', 'Recuperación mental']});
  const D2 = {linea: 'D2', nombre: 'Tóxico', rol: 'debuffer', rolTxt: 'debuffer', consumibles: ['Polvo de adormidera'],
    estrategia: 'Debuffer. Envenena el aire: el grupo se tiene que mover o se pudre adentro.'};
  esencial({...D2, nivel: 1, atrib: [8, 2, 6, 5, 12],
    equipo: ['Varita de miasma', 'Piedra bezoar', 'Chaleco de cuero', 'Escarpines de piel de cururú'],
    habilidades: ['Espina tóxica', 'Nube tóxica']});
  esencial({...D2, nivel: 2, atrib: [9, 2, 6, 5, 14],   // (aprobado 2026-11-10: Corroer, Puntería arcana; + Polainas de cuero remendado y Casco de cuero endurecido. Con SP)
    equipo: ['Varita de miasma', 'Piedra bezoar', 'Chaleco de cuero', 'Escarpines de piel de cururú', 'Polainas de cuero remendado', 'Casco de cuero endurecido'],
    habilidades: ['Espina tóxica', 'Nube tóxica', 'Corroer'], pasivas: ['Puntería arcana']});
  esencial({...D2, nivel: 3, atrib: [9, 2, 7, 6, 15],   // (aprobado 2026-11-10: Maldición de la sequía; la Varita de la ponzoña, Buena, en lugar de la de miasma. Con SP)
    equipo: ['Varita de la ponzoña', 'Piedra bezoar', 'Chaleco de cuero', 'Escarpines de piel de cururú', 'Polainas de cuero remendado', 'Casco de cuero endurecido'],
    habilidades: ['Espina tóxica', 'Nube tóxica', 'Corroer', 'Maldición de la sequía'], pasivas: ['Puntería arcana']});
  esencial({...D2, nivel: 4, atrib: [10, 2, 7, 6, 17],   // (aprobado 2026-11-10: Maldición tormentosa, Potencia especial; Chaleco de kevlar (Buena) por la regla del dueño para los magos: protegerlos del rango. Con SP)
    equipo: ['Varita de la ponzoña', 'Piedra bezoar', 'Chaleco de kevlar', 'Escarpines de piel de cururú', 'Polainas de cuero remendado', 'Casco de cuero endurecido'],
    habilidades: ['Espina tóxica', 'Nube tóxica', 'Corroer', 'Maldición de la sequía', 'Maldición tormentosa'], pasivas: ['Puntería arcana', 'Potencia especial']});
  esencial({...D2, nivel: 5, atrib: [10, 2, 8, 7, 18],   // (aprobado 2026-11-10: Polen somnífero; Orbe de eco (Buena) en lugar de la Piedra bezoar. Con SP. Línea D2 completa)
    equipo: ['Varita de la ponzoña', 'Orbe de eco', 'Chaleco de kevlar', 'Escarpines de piel de cururú', 'Polainas de cuero remendado', 'Casco de cuero endurecido'],
    habilidades: ['Espina tóxica', 'Nube tóxica', 'Corroer', 'Maldición de la sequía', 'Maldición tormentosa', 'Polen somnífero'], pasivas: ['Puntería arcana', 'Potencia especial']});
  const D3 = {linea: 'D3', nombre: 'Ladrón de fuerzas', rol: 'debuffer', rolTxt: 'debuffer', consumibles: ['Gas adormecedor'],
    estrategia: 'Debuffer. Le saca al rival lo que necesita para pelear (nitros, puntería) y se queda con parte.'};
  esencial({...D3, nivel: 1, atrib: [8, 2, 7, 4, 12],
    equipo: ['Varita arcana', 'Grimorio gastado', 'Chaleco de cuero', 'Vincha de cuero de mula ánima'],
    habilidades: ['Escalofrío', 'Robar el aliento']});
  esencial({...D3, nivel: 2, atrib: [9, 2, 7, 4, 14],   // (aprobado 2026-11-14: Sanguijuela, Puntería arcana; + Polainas de cuero remendado y Escarpines de piel de cururú. Con SP)
    equipo: ['Varita arcana', 'Grimorio gastado', 'Chaleco de cuero', 'Vincha de cuero de mula ánima', 'Polainas de cuero remendado', 'Escarpines de piel de cururú'],
    habilidades: ['Escalofrío', 'Robar el aliento', 'Sanguijuela'], pasivas: ['Puntería arcana']});
  esencial({...D3, nivel: 3, atrib: [9, 2, 8, 5, 15],   // (aprobado 2026-11-14: Mal de ojo; la Varita chupasangre, Buena, en lugar de la arcana)
    equipo: ['Varita chupasangre', 'Grimorio gastado', 'Chaleco de cuero', 'Vincha de cuero de mula ánima', 'Polainas de cuero remendado', 'Escarpines de piel de cururú'],
    habilidades: ['Escalofrío', 'Robar el aliento', 'Sanguijuela', 'Mal de ojo'], pasivas: ['Puntería arcana']});
  esencial({...D3, nivel: 4, atrib: [10, 2, 8, 5, 17],   // (aprobado 2026-11-14: Disipar, Largo alcance arcano; el Sombrero humectante bordado, Buena, en lugar de la Vincha)
    equipo: ['Varita chupasangre', 'Grimorio gastado', 'Chaleco de cuero', 'Sombrero humectante bordado', 'Polainas de cuero remendado', 'Escarpines de piel de cururú'],
    habilidades: ['Escalofrío', 'Robar el aliento', 'Sanguijuela', 'Mal de ojo', 'Disipar'], pasivas: ['Puntería arcana', 'Rango amplificado']});
  esencial({...D3, nivel: 5, atrib: [10, 2, 9, 6, 18],   // (aprobado 2026-11-14: Maldición tormentosa; el Muñeco vudú, Buena, en lugar del Grimorio gastado)
    equipo: ['Varita chupasangre', 'Muñeco vudú', 'Chaleco de cuero', 'Sombrero humectante bordado', 'Polainas de cuero remendado', 'Escarpines de piel de cururú'],
    habilidades: ['Escalofrío', 'Robar el aliento', 'Sanguijuela', 'Mal de ojo', 'Disipar', 'Maldición tormentosa'], pasivas: ['Puntería arcana', 'Rango amplificado']});
  const D4 = {linea: 'D4', nombre: 'Control mental y ceguera', rol: 'debuffer', rolTxt: 'debuffer', consumibles: ['Polvo de adormidera'],
    estrategia: 'Debuffer. Te saca el control: te ciega, te abre la mente y te confunde. Con daño, para que no lo ignoren.'};
  esencial({...D4, nivel: 1, atrib: [9, 2, 6, 4, 12],
    equipo: ['Varita del destello', 'Botella con un diablito', 'Chaleco de cuero', 'Capucha de lana del culto'],
    habilidades: ['Punzada mental', 'Cegar']});
  // D4 Control mental y ceguera (niveles 2 en adelante, aprobados de a uno el 2026-11-19; en modo SP). El Grito espeluznante, con su nombre de Combatiente.
  const GRITO = typeof Combatiente !== 'undefined' && Combatiente.GRITO_ESPELUZNANTE ? Combatiente.GRITO_ESPELUZNANTE.nombre : 'Grito espeluznante';
  esencial({...D4, nivel: 2, atrib: [9, 2, 7, 4, 14],   // (aprobado 2026-11-19: Confusión, Puntería arcana; + Polainas de cuero remendado y Escarpines de piel de cururú)
    equipo: ['Varita del destello', 'Botella con un diablito', 'Chaleco de cuero', 'Capucha de lana del culto', 'Polainas de cuero remendado', 'Escarpines de piel de cururú'],
    habilidades: ['Punzada mental', 'Cegar', 'Confusión'], pasivas: ['Puntería arcana']});
  esencial({...D4, nivel: 3, atrib: [10, 2, 7, 5, 15],   // (aprobado 2026-11-19: Grito espeluznante; la Varita del eclipse, Buena, en lugar de la del destello)
    equipo: ['Varita del eclipse', 'Botella con un diablito', 'Chaleco de cuero', 'Capucha de lana del culto', 'Polainas de cuero remendado', 'Escarpines de piel de cururú'],
    habilidades: ['Punzada mental', 'Cegar', 'Confusión', GRITO], pasivas: ['Puntería arcana']});
  esencial({...D4, nivel: 4, atrib: [10, 2, 8, 5, 17],   // (aprobado 2026-11-19: Tótem de silencio, Potencia especial; la Corona de laureles dorada, Buena, en lugar de la Capucha)
    equipo: ['Varita del eclipse', 'Botella con un diablito', 'Chaleco de cuero', 'Corona de laureles dorada', 'Polainas de cuero remendado', 'Escarpines de piel de cururú'],
    habilidades: ['Punzada mental', 'Cegar', 'Confusión', GRITO, 'Tótem de silencio'], pasivas: ['Puntería arcana', 'Potencia especial']});
  esencial({...D4, nivel: 5, atrib: [11, 2, 8, 6, 18],   // (aprobado 2026-11-19: Polen somnífero; el Poncho de espejitos, Buena, en lugar del Chaleco de cuero; D4 completa)
    equipo: ['Varita del eclipse', 'Botella con un diablito', 'Poncho de espejitos', 'Corona de laureles dorada', 'Polainas de cuero remendado', 'Escarpines de piel de cururú'],
    habilidades: ['Punzada mental', 'Cegar', 'Confusión', GRITO, 'Tótem de silencio', 'Polen somnífero'], pasivas: ['Puntería arcana', 'Potencia especial']});

  esencial({linea: 'T3', nombre: 'Guardaespaldas', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [12, 5, 6, 7, 3],   // (2026-11-03, dueño: «me gusta, sí»)
    equipo: ['Espada del comisario', 'Escudo de hierro macizo', 'Coraza de cuero hervido', 'Capucha de lana del culto'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Escudo humano'], consumibles: ['Poción de Cuero Duro'],
    estrategia: 'Tanque. Cuida a los suyos: marca a un protegido y se come la mitad de lo que le pegan; provoca al que va por él.'});
  // T3 Guardaespaldas (niveles 2 en adelante, de a uno desde el 2026-11-10).
  const T3 = {linea: 'T3', nombre: 'Guardaespaldas', rol: 'tanque', rolTxt: 'tanque', consumibles: ['Poción de Cuero Duro'],
    estrategia: 'Tanque. Cuida a los suyos: marca a un protegido y se come la mitad de lo que le pegan; provoca al que va por él.'};
  esencial({...T3, nivel: 2, atrib: [13, 6, 6, 7, 4],   // (aprobado 2026-11-10: Golpe de escudo —1d10 + peso del escudo + Dmg, sin crítico, cooldown 3—; pasiva Guardia firme; + Botas de cuero de vaca y Guantes de pelea callejera)
    equipo: ['Espada del comisario', 'Escudo de hierro macizo', 'Coraza de cuero hervido', 'Capucha de lana del culto', 'Botas de cuero de vaca', 'Guantes de pelea callejera'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Escudo humano', 'Golpe de escudo'], pasivas: ['Guardia firme']});
  esencial({...T3, nivel: 3, atrib: [14, 7, 6, 8, 4],   // (aprobado 2026-11-10: Interponerse; el escudo pasa a Buena: Escudo de la guardia, Guardián +1)
    equipo: ['Espada del comisario', 'Escudo de la guardia', 'Coraza de cuero hervido', 'Capucha de lana del culto', 'Botas de cuero de vaca', 'Guantes de pelea callejera'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Escudo humano', 'Golpe de escudo', 'Interponerse'], pasivas: ['Guardia firme']});
  esencial({...T3, nivel: 4, atrib: [15, 8, 7, 8, 4],   // (aprobado 2026-11-11: Tirar la bronca; pasiva Robustez; Coraza consagrada en lugar de la de cuero hervido, para bancarse la magia)
    equipo: ['Espada del comisario', 'Escudo de la guardia', 'Coraza consagrada', 'Capucha de lana del culto', 'Botas de cuero de vaca', 'Guantes de pelea callejera'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Escudo humano', 'Golpe de escudo', 'Interponerse', 'Tirar la bronca'], pasivas: ['Guardia firme', 'Robustez']});
  esencial({...T3, nivel: 5, atrib: [16, 9, 7, 9, 4],   // (aprobado 2026-11-11: Desarmar; Espada del herrero en lugar de la del comisario, para que pegue)
    equipo: ['Espada del herrero', 'Escudo de la guardia', 'Coraza consagrada', 'Capucha de lana del culto', 'Botas de cuero de vaca', 'Guantes de pelea callejera'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Escudo humano', 'Golpe de escudo', 'Interponerse', 'Tirar la bronca', 'Desarmar'], pasivas: ['Guardia firme', 'Robustez']});
  esencial({linea: 'L5', nombre: 'Duelista', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [7, 5, 8, 11, 2],   // (2026-11-03, dueño: «me parece bien»)
    equipo: ['Sable del club de barrio', 'Broquel de esgrima', 'Chaleco de cuero', 'Escarpines de fieltro'],
    habilidades: ['Finta', 'Golpe a la rodilla'], consumibles: ['Óleo venenoso'],
    estrategia: 'Choque liviano. El esgrimista del mano a mano: lo frena con la rodilla, lo apura con Fintas que no se paran y ataja todo.'});
  // L5 Duelista (niveles 2 en adelante, de a uno desde el 2026-11-11).
  const L5 = {linea: 'L5', nombre: 'Duelista', rol: 'liviano', rolTxt: 'asalto', consumibles: ['Óleo venenoso'],
    estrategia: 'Choque liviano. El esgrimista del mano a mano: lo frena con la rodilla, lo apura con Fintas que no se paran y ataja todo.'};
  esencial({...L5, nivel: 2, atrib: [8, 6, 8, 12, 2],   // (aprobado 2026-11-11: Contraataque; pasiva Guardia firme; + Guantes de esgrimista y Casco de cuero endurecido)
    equipo: ['Sable del club de barrio', 'Broquel de esgrima', 'Chaleco de cuero', 'Escarpines de fieltro', 'Guantes de esgrimista', 'Casco de cuero endurecido'],
    habilidades: ['Finta', 'Golpe a la rodilla', 'Contraataque'], pasivas: ['Guardia firme']});
  esencial({...L5, nivel: 3, atrib: [8, 7, 9, 13, 2],   // (aprobado 2026-11-11: Estocada; el sable pasa a Buena: Sable del sargento)
    equipo: ['Sable del sargento', 'Broquel de esgrima', 'Chaleco de cuero', 'Escarpines de fieltro', 'Guantes de esgrimista', 'Casco de cuero endurecido'],
    habilidades: ['Finta', 'Golpe a la rodilla', 'Contraataque', 'Estocada'], pasivas: ['Guardia firme']});
  esencial({...L5, nivel: 4, atrib: [9, 8, 9, 14, 2],   // (aprobado 2026-11-11: Arte de la guerra; pasiva Ojo crítico; Escudo triangular en lugar del broquel —ataja y bloquea con el escudo y contraataca con el sable, dueño: «está bien»—)
    equipo: ['Sable del sargento', 'Escudo triangular', 'Chaleco de cuero', 'Escarpines de fieltro', 'Guantes de esgrimista', 'Casco de cuero endurecido'],
    habilidades: ['Finta', 'Golpe a la rodilla', 'Contraataque', 'Estocada', 'Arte de la guerra'], pasivas: ['Guardia firme', 'Ojo crítico']});
  esencial({...L5, nivel: 5, atrib: [10, 8, 10, 15, 2],   // (aprobado 2026-11-11: Ráfaga de cortes; Cota de malla fina en lugar del Chaleco, por la Defensa y la vida)
    equipo: ['Sable del sargento', 'Escudo triangular', 'Cota de malla fina', 'Escarpines de fieltro', 'Guantes de esgrimista', 'Casco de cuero endurecido'],
    habilidades: ['Finta', 'Golpe a la rodilla', 'Contraataque', 'Estocada', 'Arte de la guerra', 'Ráfaga de cortes'], pasivas: ['Guardia firme', 'Ojo crítico']});

  esencial({linea: 'W3', nombre: 'Martillero', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [8, 10, 6, 7, 2],   // (2026-11-03, dueño: «sí»)
    equipo: ['Martillo del herrero de pueblo', 'Escudo de cuero endurecido', 'Chaleco de cuero', 'Botas de cuero de vaca'],
    habilidades: ['Puño de roca', 'Pisotón'], consumibles: ['Pergamino grupal de Furia de Combate'],
    estrategia: 'Warrior. Golpes que atontan y derriban: te deja sin turno con Demora y Pajaritos; si lo rodean, Pisotón.'});
  // W3 Martillero (niveles 2 en adelante, de a uno desde el 2026-11-10).
  const W3 = {linea: 'W3', nombre: 'Martillero', rol: 'warrior', rolTxt: 'melee', consumibles: ['Pergamino grupal de Furia de Combate'],
    estrategia: 'Warrior. Golpes que atontan y derriban: te deja sin turno con Demora y Pajaritos; si lo rodean, Pisotón.'};
  esencial({...W3, nivel: 2, atrib: [9, 11, 6, 8, 2],   // (aprobado 2026-11-10: Dos al hilo en lugar de Pegar fuerte, para no repetir; pasiva Robustez; + Casco de cuero endurecido y Pantalón acolchado de aprendiz)
    equipo: ['Martillo del herrero de pueblo', 'Escudo de cuero endurecido', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Pantalón acolchado de aprendiz'],
    habilidades: ['Puño de roca', 'Pisotón', 'Dos al hilo'], pasivas: ['Robustez']});
  esencial({...W3, nivel: 3, atrib: [10, 12, 7, 8, 2],   // (aprobado 2026-11-10: Salto aplastante; el Martillo de bola a dos manos suelta el escudo; + Guanteletes de cuero tachonado, pedido del dueño, para no perder tanta Defensa)
    equipo: ['Martillo de bola', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Pantalón acolchado de aprendiz', 'Guanteletes de cuero tachonado'],
    habilidades: ['Puño de roca', 'Pisotón', 'Dos al hilo', 'Salto aplastante'], pasivas: ['Robustez']});
  esencial({...W3, nivel: 4, atrib: [11, 13, 7, 9, 2],   // (aprobado 2026-11-10: Golpe en la sien en lugar de Golpe brutal —«apostar al crítico con el martillo es una mala inversión»—; Capellina de hierro; Voluntad de hierro)
    equipo: ['Martillo de bola', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Capellina de hierro', 'Pantalón acolchado de aprendiz', 'Guanteletes de cuero tachonado'],
    habilidades: ['Puño de roca', 'Pisotón', 'Dos al hilo', 'Salto aplastante', 'Golpe en la sien'], pasivas: ['Robustez', 'Voluntad de hierro']});
  esencial({...W3, nivel: 5, atrib: [12, 14, 8, 9, 2],   // (aprobado 2026-11-10: Golpe demoledor; Coraza de bronce con runas en lugar del Chaleco, para la Defensa especial)
    equipo: ['Martillo de bola', 'Coraza de bronce con runas', 'Botas de cuero de vaca', 'Capellina de hierro', 'Pantalón acolchado de aprendiz', 'Guanteletes de cuero tachonado'],
    habilidades: ['Puño de roca', 'Pisotón', 'Dos al hilo', 'Salto aplastante', 'Golpe en la sien', 'Golpe demoledor'], pasivas: ['Robustez', 'Voluntad de hierro']});

  esencial({linea: 'R3', nombre: 'Trabador', rol: 'rango', rolTxt: 'rango', nivel: 1, atrib: [8, 6, 6, 11, 2],   // (2026-11-03, dueño: «vamos a probarlo con la ballesta»)
    equipo: ['Ballesta del baqueano', 'Chaleco de cuero', 'Botas de cuero de vaca'],
    habilidades: ['Tiro certero', 'Tiro a la rodilla'], consumibles: ['Virote de red'],
    estrategia: 'Rango. Frena y clava: no busca matar, busca que no te muevas; te deja rengo para que sus aliados te alcancen.'});
  // R3 Trabador (niveles 2 en adelante, de a uno desde el 2026-11-11).
  const R3 = {linea: 'R3', nombre: 'Trabador', rol: 'rango', rolTxt: 'rango', consumibles: ['Virote de red'],
    estrategia: 'Rango. Frena y clava: no busca matar, busca que no te muevas; te deja rengo para que sus aliados te alcancen.'};
  esencial({...R3, nivel: 2, atrib: [9, 7, 6, 12, 2],   // (aprobado 2026-11-11: Red tendida; pasiva Puntería; + Casco de cuero endurecido y Guantes de agarre)
    equipo: ['Ballesta del baqueano', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de agarre'],
    habilidades: ['Tiro certero', 'Tiro a la rodilla', 'Red tendida'], pasivas: ['Puntería']});
  esencial({...R3, nivel: 3, atrib: [9, 8, 7, 13, 2],   // (aprobado 2026-11-11: Clavar a la pared; el arma pasa a Buena: la Ballesta del pialador, creada para él —no había ballestas Buenas fuera del archivo—, dueño: «creemos alguna ballesta buena y listo»)
    equipo: ['Ballesta del pialador', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de agarre'],
    habilidades: ['Tiro certero', 'Tiro a la rodilla', 'Red tendida', 'Clavar a la pared'], pasivas: ['Puntería']});
  esencial({...R3, nivel: 4, atrib: [10, 9, 7, 14, 2],   // (aprobado 2026-11-11: Mantener a raya; pasiva Escurridizo en lugar de Vista de halcón —«con la destreza que tiene, el rango me parece suficiente»—; Guantes de cetrero)
    equipo: ['Ballesta del pialador', 'Chaleco de cuero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de cetrero'],
    habilidades: ['Tiro certero', 'Tiro a la rodilla', 'Red tendida', 'Clavar a la pared', 'Mantener a raya'], pasivas: ['Puntería', 'Escurridizo']});
  esencial({...R3, nivel: 5, atrib: [11, 9, 8, 15, 2],   // (aprobado 2026-11-11: Vigilancia; Chaleco de kevlar en lugar del de cuero)
    equipo: ['Ballesta del pialador', 'Chaleco de kevlar', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de cetrero'],
    habilidades: ['Tiro certero', 'Tiro a la rodilla', 'Red tendida', 'Clavar a la pared', 'Mantener a raya', 'Vigilancia'], pasivas: ['Puntería', 'Escurridizo']});

  esencial({linea: 'H3', nombre: 'Duelista pesado', rol: 'hibrido', rolTxt: 'melee', nivel: 1, atrib: [9, 9, 5, 8, 2],   // (2026-11-03, dueño: «va así»)
    equipo: ['Facón largo', 'Escudo de asalto', 'Coraza de cuero hervido', 'Botas de cuero de vaca'],
    habilidades: ['Estocada', 'Desarmar'], consumibles: ['Pergamino grupal de Reflejo de Acero'],
    estrategia: 'Híbrido. Te desarma cuando gana el Parry, te rompe la armadura y te remata: un muro que castiga al que se le acerca.'});
  // H3 Duelista pesado (niveles 2 en adelante, de a uno desde el 2026-11-11).
  const H3 = {linea: 'H3', nombre: 'Duelista pesado', rol: 'hibrido', rolTxt: 'melee', consumibles: ['Pergamino grupal de Reflejo de Acero'],
    estrategia: 'Híbrido. Te desarma cuando gana el Parry, te rompe la armadura y te remata: un muro que castiga al que se le acerca.'};
  esencial({...H3, nivel: 2, atrib: [10, 10, 6, 8, 2],   // (aprobado 2026-11-11: Romper armadura; pasiva Guardia firme; + Casco de cuero endurecido y Guantes de esgrimista)
    equipo: ['Facón largo', 'Escudo de asalto', 'Coraza de cuero hervido', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de esgrimista'],
    habilidades: ['Estocada', 'Desarmar', 'Romper armadura'], pasivas: ['Guardia firme']});
  esencial({...H3, nivel: 3, atrib: [10, 11, 7, 9, 2],   // (aprobado 2026-11-11: Dos al hilo; el arma pasa a Buena: Espada del herrero)
    equipo: ['Espada del herrero', 'Escudo de asalto', 'Coraza de cuero hervido', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de esgrimista'],
    habilidades: ['Estocada', 'Desarmar', 'Romper armadura', 'Dos al hilo'], pasivas: ['Guardia firme']});
  esencial({...H3, nivel: 4, atrib: [11, 12, 8, 9, 2],   // (aprobado 2026-11-11: Remate; pasiva Desvío hábil; Coraza de primera línea en lugar de la de cuero hervido, por la vida)
    equipo: ['Espada del herrero', 'Escudo de asalto', 'Coraza de primera línea', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de esgrimista'],
    habilidades: ['Estocada', 'Desarmar', 'Romper armadura', 'Dos al hilo', 'Remate'], pasivas: ['Guardia firme', 'Desvío hábil']});
  esencial({...H3, nivel: 5, atrib: [12, 13, 8, 10, 2],   // (aprobado 2026-11-11: Golpe demoledor; Escudo triangular en lugar del de asalto)
    equipo: ['Espada del herrero', 'Escudo triangular', 'Coraza de primera línea', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de esgrimista'],
    habilidades: ['Estocada', 'Desarmar', 'Romper armadura', 'Dos al hilo', 'Remate', 'Golpe demoledor'], pasivas: ['Guardia firme', 'Desvío hábil']});

  // ---- La tanda del 2026-11-05 (nivel 1 aprobado por el dueño; detalle en docs/creeps-humanoides.md). Atrib: Con · Fue · Agi · Des · Esp.
  esencial({linea: 'L6', nombre: 'Patotero', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [8, 6, 8, 9, 2],   // (dueño: «vamos a definir el nivel 1»; el Jubón en vez del chaleco)
    equipo: ['Navaja del compadrito', 'Jubón de cuero curtido', 'Calzas de cuero flexible'],
    habilidades: ['Finta', 'Patotear'], consumibles: ['Pergamino grupal de Puntería Certera'],
    estrategia: 'Choque liviano. Pelea en patota: cuantos más de los suyos rodean al rival, más le pega.'});
  // L6 Patotero (niveles 2 en adelante, de a uno desde el 2026-11-11).
  const L6 = {linea: 'L6', nombre: 'Patotero', rol: 'liviano', rolTxt: 'asalto', consumibles: ['Pergamino grupal de Puntería Certera'],
    estrategia: 'Choque liviano. Pelea en patota: cuantos más de los suyos rodean al rival, más le pega.'};
  esencial({...L6, nivel: 2, atrib: [9, 7, 8, 10, 2],   // (aprobado 2026-11-11: Hit and run; pasiva Pies ligeros; + Escarpines de fieltro y Guantes de agarre)
    equipo: ['Navaja del compadrito', 'Jubón de cuero curtido', 'Calzas de cuero flexible', 'Escarpines de fieltro', 'Guantes de agarre'],
    habilidades: ['Finta', 'Patotear', 'Hit and run'], pasivas: ['Pies ligeros']});
  esencial({...L6, nivel: 3, atrib: [9, 8, 9, 11, 2],   // (aprobado 2026-11-11: Tajo de carnicero; el arma pasa a Buena: Facón de plata)
    equipo: ['Facón de plata', 'Jubón de cuero curtido', 'Calzas de cuero flexible', 'Escarpines de fieltro', 'Guantes de agarre'],
    habilidades: ['Finta', 'Patotear', 'Hit and run', 'Tajo de carnicero'], pasivas: ['Pies ligeros']});
  esencial({...L6, nivel: 4, atrib: [9, 9, 10, 12, 2],   // (aprobado 2026-11-11: Golpe a la rodilla; pasiva Ojo crítico; Jubón de cuero tachonado en lugar del curtido, por la vida)
    equipo: ['Facón de plata', 'Jubón de cuero tachonado', 'Calzas de cuero flexible', 'Escarpines de fieltro', 'Guantes de agarre'],
    habilidades: ['Finta', 'Patotear', 'Hit and run', 'Tajo de carnicero', 'Golpe a la rodilla'], pasivas: ['Pies ligeros', 'Ojo crítico']});
  esencial({...L6, nivel: 5, atrib: [10, 10, 10, 13, 2],   // (aprobado 2026-11-11: Ráfaga de cortes; + Capellina de hierro en la cabeza)
    equipo: ['Facón de plata', 'Jubón de cuero tachonado', 'Calzas de cuero flexible', 'Escarpines de fieltro', 'Guantes de agarre', 'Capellina de hierro'],
    habilidades: ['Finta', 'Patotear', 'Hit and run', 'Tajo de carnicero', 'Golpe a la rodilla', 'Ráfaga de cortes'], pasivas: ['Pies ligeros', 'Ojo crítico']});
  const T4 = {linea: 'T4', nombre: 'Peleador de control', rol: 'tanque', rolTxt: 'tanque', consumibles: ['Grasa de carpincho'],
    estrategia: 'Tanque. Empuja, tira y demora: no aguanta como el Escudero, desordena al grupo rival y le corta los turnos.'};
  esencial({...T4, nivel: 1, atrib: [9, 7, 7, 6, 4],   // (dueño: «lo probamos así»)
    equipo: ['Mazo de carnicero', 'Peto de hierro', 'Botas de cuero de vaca'],
    habilidades: ['Takle', 'Pisotón']});
  esencial({...T4, nivel: 2, atrib: [10, 7, 7, 7, 4],   // (aprobado 2026-11-14: Desarmar, Guardia firme; el punto de Fuerza a Destreza, por el Parry; + Casco de cuero endurecido y Guantes de duelista de taberna)
    equipo: ['Mazo de carnicero', 'Peto de hierro', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de duelista de taberna'],
    habilidades: ['Takle', 'Pisotón', 'Desarmar'], pasivas: ['Guardia firme']});
  esencial({...T4, nivel: 3, atrib: [11, 8, 7, 8, 4],   // (aprobado 2026-11-14: Puño de roca; la Maza de guerra, Buena, en lugar del Mazo de carnicero)
    equipo: ['Maza de guerra', 'Peto de hierro', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de duelista de taberna'],
    habilidades: ['Takle', 'Pisotón', 'Desarmar', 'Puño de roca'], pasivas: ['Guardia firme']});
  esencial({...T4, nivel: 4, atrib: [12, 9, 8, 8, 4],   // (aprobado 2026-11-14: Arrastrar, Marcar el ritmo; la Media armadura de escudero, Buena, en lugar del Peto de hierro)
    equipo: ['Maza de guerra', 'Media armadura de escudero', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de duelista de taberna'],
    habilidades: ['Takle', 'Pisotón', 'Desarmar', 'Puño de roca', 'Arrastrar'], pasivas: ['Guardia firme', 'Marcar el ritmo']});
  esencial({...T4, nivel: 5, atrib: [13, 10, 8, 9, 4],   // (aprobado 2026-11-14: Barrido; el Capacete de hierro, Buena, en lugar del Casco de cuero endurecido)
    equipo: ['Maza de guerra', 'Media armadura de escudero', 'Botas de cuero de vaca', 'Capacete de hierro', 'Guantes de duelista de taberna'],
    habilidades: ['Takle', 'Pisotón', 'Desarmar', 'Puño de roca', 'Arrastrar', 'Barrido'], pasivas: ['Guardia firme', 'Marcar el ritmo']});
  const W4 = {linea: 'W4', nombre: 'Verdugo', rol: 'warrior', rolTxt: 'melee', consumibles: ['Poción de Puntería Certera'],
    estrategia: 'Warrior. Anuncia a quién va a ejecutar y descarga un golpe enorme que no se para; elige a su víctima y la termina.'};
  esencial({...W4, nivel: 1, atrib: [8, 10, 6, 7, 2],   // (dueño: «vamos con avisa y golpe fuerte»)
    equipo: ['Hacha de verdugo de pueblo', 'Peto de hierro', 'Casco de cuero endurecido'],
    habilidades: ['El que avisa no traiciona', 'Pegar fuerte']});
  esencial({...W4, nivel: 2, atrib: [9, 11, 6, 8, 2],   // (aprobado 2026-11-14: Remate; Ojo de carancho en lugar de Sed de sangre —los creeps no deberían matar seguido—; + Guantes de agarre y Polainas de cuero remendado)
    equipo: ['Hacha de verdugo de pueblo', 'Peto de hierro', 'Casco de cuero endurecido', 'Guantes de agarre', 'Polainas de cuero remendado'],
    habilidades: ['El que avisa no traiciona', 'Pegar fuerte', 'Remate'], pasivas: ['Ojo de carancho']});
  esencial({...W4, nivel: 3, atrib: [10, 12, 7, 8, 2],   // (aprobado 2026-11-14: Furia; el Hacha del verdugo de la capital, Buena, en lugar de la de pueblo)
    equipo: ['Hacha del verdugo de la capital', 'Peto de hierro', 'Casco de cuero endurecido', 'Guantes de agarre', 'Polainas de cuero remendado'],
    habilidades: ['El que avisa no traiciona', 'Pegar fuerte', 'Remate', 'Furia'], pasivas: ['Ojo de carancho']});
  esencial({...W4, nivel: 4, atrib: [11, 13, 7, 9, 2],   // (aprobado 2026-11-14: Golpe demoledor, Robustez; los Guantes del verdugo, Buena, en lugar de los de agarre)
    equipo: ['Hacha del verdugo de la capital', 'Peto de hierro', 'Casco de cuero endurecido', 'Guantes del verdugo', 'Polainas de cuero remendado'],
    habilidades: ['El que avisa no traiciona', 'Pegar fuerte', 'Remate', 'Furia', 'Golpe demoledor'], pasivas: ['Ojo de carancho', 'Robustez']});
  esencial({...W4, nivel: 5, atrib: [12, 14, 8, 9, 2],   // (aprobado 2026-11-14: Golpe brutal; la Coraza de láminas, Buena, en lugar del Peto de hierro)
    equipo: ['Hacha del verdugo de la capital', 'Coraza de láminas', 'Casco de cuero endurecido', 'Guantes del verdugo', 'Polainas de cuero remendado'],
    habilidades: ['El que avisa no traiciona', 'Pegar fuerte', 'Remate', 'Furia', 'Golpe demoledor', 'Golpe brutal'], pasivas: ['Ojo de carancho', 'Robustez']});
  esencial({linea: 'R4', nombre: 'Hunter', rol: 'rango', rolTxt: 'rango', nivel: 1, atrib: [8, 6, 7, 10, 2],   // (dueño: «me cierra la ruta y el nivel 1»)
    equipo: ['Arco del rastreador', 'Chaleco de cuero', 'Sandalias de baqueano'],
    habilidades: ['Disparo señalador', 'Cepo del cazador'], consumibles: ['Trampa de oso'],
    estrategia: 'Rango. Prepara el terreno: pone trampas donde va a pasar el rival, marca a la presa y deja que el grupo la cace.'});
  // R4 Hunter (niveles 2 en adelante, aprobados de a uno el 2026-11-18).
  const R4 = {linea: 'R4', nombre: 'Hunter', rol: 'rango', rolTxt: 'rango', consumibles: ['Trampa de oso'],
    estrategia: 'Rango. Prepara el terreno: pone trampas donde va a pasar el rival, marca a la presa y deja que el grupo la cace.'};
  esencial({...R4, nivel: 2, atrib: [9, 6, 7, 11, 2],   // (aprobado 2026-11-18: Tiro que derriba, Percepción aumentada; + Polainas de cuero remendado y Cofia de anillas sueltas)
    equipo: ['Arco del rastreador', 'Chaleco de cuero', 'Sandalias de baqueano', 'Polainas de cuero remendado', 'Cofia de anillas sueltas'],
    habilidades: ['Disparo señalador', 'Cepo del cazador', 'Tiro que derriba'], pasivas: ['Percepción aumentada']});
  esencial({...R4, nivel: 3, atrib: [10, 6, 8, 12, 2],   // (aprobado 2026-11-18: Mina del cazador; el Arco del rastreador de bestias, Buena)
    equipo: ['Arco del rastreador de bestias', 'Chaleco de cuero', 'Sandalias de baqueano', 'Polainas de cuero remendado', 'Cofia de anillas sueltas'],
    habilidades: ['Disparo señalador', 'Cepo del cazador', 'Tiro que derriba', 'Mina del cazador'], pasivas: ['Percepción aumentada']});
  esencial({...R4, nivel: 4, atrib: [11, 7, 8, 13, 2],   // (aprobado 2026-11-18: Cebo, Puntería; la Capa del explorador, Buena, en lugar del Chaleco de cuero)
    equipo: ['Arco del rastreador de bestias', 'Capa del explorador', 'Sandalias de baqueano', 'Polainas de cuero remendado', 'Cofia de anillas sueltas'],
    habilidades: ['Disparo señalador', 'Cepo del cazador', 'Tiro que derriba', 'Mina del cazador', 'Cebo'], pasivas: ['Percepción aumentada', 'Puntería']});
  esencial({...R4, nivel: 5, atrib: [12, 7, 9, 14, 2],   // (aprobado 2026-11-18: Abanico; el Yelmo de vigía, Buena, en lugar de la Cofia)
    equipo: ['Arco del rastreador de bestias', 'Capa del explorador', 'Sandalias de baqueano', 'Polainas de cuero remendado', 'Yelmo de vigía'],
    habilidades: ['Disparo señalador', 'Cepo del cazador', 'Tiro que derriba', 'Mina del cazador', 'Cebo', 'Abanico'], pasivas: ['Percepción aumentada', 'Puntería']});
  const H4 = {linea: 'H4', nombre: 'Bruto que aguanta', rol: 'hibrido', rolTxt: 'melee', consumibles: ['Sales aromáticas'],
    estrategia: 'Híbrido. Se la banca y devuelve: busca que le peguen, contesta cada vez que para un golpe y descarga lo que juntó.'};
  esencial({...H4, nivel: 1, atrib: [10, 9, 6, 6, 2],   // (dueño: «me copan»)
    equipo: ['Hachuela de camping', 'Pechera de hierro', 'Botas de cuero de vaca'],
    habilidades: ['Aguante', 'Contraataque']});
  esencial({...H4, nivel: 2, atrib: [11, 10, 6, 7, 2],   // (aprobado 2026-11-14: Golpe desesperado, Robustez; + Casco de cuero endurecido y Guantes de duelista de taberna)
    equipo: ['Hachuela de camping', 'Pechera de hierro', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de duelista de taberna'],
    habilidades: ['Aguante', 'Contraataque', 'Golpe desesperado'], pasivas: ['Robustez']});
  esencial({...H4, nivel: 3, atrib: [12, 10, 7, 8, 3],   // (aprobado 2026-11-14: ¡Tu vieeeeja! 😜 —el Provocar de los creeps— con +1 de Especial «de regalo»; el Hacha de la furia roja, Buena, en lugar de la hachuela)
    equipo: ['Hacha de la furia roja', 'Pechera de hierro', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de duelista de taberna'],
    habilidades: ['Aguante', 'Contraataque', 'Golpe desesperado', '¡Tu vieeeeja! 😜'], pasivas: ['Robustez']});
  esencial({...H4, nivel: 4, atrib: [13, 11, 7, 8, 3],   // (aprobado 2026-11-15: Furia, Mañas de sobreviviente; la Coraza de pinchos, Buena, en lugar de la Pechera)
    equipo: ['Hacha de la furia roja', 'Coraza de pinchos', 'Botas de cuero de vaca', 'Casco de cuero endurecido', 'Guantes de duelista de taberna'],
    habilidades: ['Aguante', 'Contraataque', 'Golpe desesperado', '¡Tu vieeeeja! 😜', 'Furia'], pasivas: ['Robustez', 'Mañas de sobreviviente']});
  esencial({...H4, nivel: 5, atrib: [14, 12, 8, 8, 3],   // (aprobado 2026-11-18: Piel de hierro —pasó del nv3 al 5, en lugar de Golpe brutal—; el Casco de bandas remachadas, Buena)
    equipo: ['Hacha de la furia roja', 'Coraza de pinchos', 'Botas de cuero de vaca', 'Casco de bandas remachadas', 'Guantes de duelista de taberna'],
    habilidades: ['Aguante', 'Contraataque', 'Golpe desesperado', '¡Tu vieeeeja! 😜', 'Furia', 'Piel de hierro'], pasivas: ['Robustez', 'Mañas de sobreviviente']});
  const L7 = {linea: 'L7', nombre: 'Degollador', rol: 'liviano', rolTxt: 'asalto', consumibles: ['Aceite del punto débil'],
    estrategia: 'Choque liviano. Abre la herida y la termina: va siempre por el más golpeado.'};
  esencial({...L7, nivel: 1, atrib: [7, 5, 9, 10, 2],   // (dueño: «me cierra la ruta y el nivel 1»)
    equipo: ['Facón de paisano', 'Chaleco de cuero', 'Calzas de cuero flexible'],
    habilidades: ['Golpe que sangra', 'Remate']});
  esencial({...L7, nivel: 2, atrib: [8, 5, 10, 11, 2],   // (aprobado 2026-11-18: Ojo de asesino, Ojo crítico; + Guantes de agarre y Cofia de anillas sueltas)
    equipo: ['Facón de paisano', 'Chaleco de cuero', 'Calzas de cuero flexible', 'Guantes de agarre', 'Cofia de anillas sueltas'],
    habilidades: ['Golpe que sangra', 'Remate', 'Ojo de asesino'], pasivas: ['Ojo crítico']});
  esencial({...L7, nivel: 3, atrib: [9, 6, 10, 12, 2],   // (aprobado 2026-11-18: Corte en la arteria —la ruta decía Corte profundo, que salió del pool—; la Daga del sacrificio, Buena)
    equipo: ['Daga del sacrificio', 'Chaleco de cuero', 'Calzas de cuero flexible', 'Guantes de agarre', 'Cofia de anillas sueltas'],
    habilidades: ['Golpe que sangra', 'Remate', 'Ojo de asesino', 'Corte en la arteria'], pasivas: ['Ojo crítico']});
  esencial({...L7, nivel: 4, atrib: [10, 6, 11, 13, 2],   // (aprobado 2026-11-18: Degollar; Ojo de carancho en lugar de Sed de sangre —los creeps casi no matan—; el Jubón de cuero tachonado, Buena)
    equipo: ['Daga del sacrificio', 'Jubón de cuero tachonado', 'Calzas de cuero flexible', 'Guantes de agarre', 'Cofia de anillas sueltas'],
    habilidades: ['Golpe que sangra', 'Remate', 'Ojo de asesino', 'Corte en la arteria', 'Degollar'], pasivas: ['Ojo crítico', 'Ojo de carancho']});
  esencial({...L7, nivel: 5, atrib: [11, 7, 11, 14, 2],   // (aprobado 2026-11-18: Puñalada trapera; Paso ligero —llegar a la espalda sin sigilo—; las Calzas de cuero de ciervo, Buena)
    equipo: ['Daga del sacrificio', 'Jubón de cuero tachonado', 'Calzas de cuero de ciervo', 'Guantes de agarre', 'Cofia de anillas sueltas'],
    habilidades: ['Golpe que sangra', 'Remate', 'Ojo de asesino', 'Corte en la arteria', 'Degollar', 'Puñalada trapera'], pasivas: ['Ojo crítico', 'Ojo de carancho', 'Paso ligero']});
  const L8 = {linea: 'L8', nombre: 'Acróbata', rol: 'liviano', rolTxt: 'asalto', consumibles: ['Mate cebado'],
    estrategia: 'Choque liviano. Se mueve y corta: salta encima de los de atrás, pega y se va; nunca se queda quieto.'};
  esencial({...L8, nivel: 1, atrib: [7, 5, 10, 9, 2],   // (dueño: «me cierra la ruta y el nivel 1»)
    equipo: ['Sable del tahúr', 'Chaleco de cuero', 'Escarpines de fieltro'],
    habilidades: ['Salto', 'Tajo veloz']});
  esencial({...L8, nivel: 2, atrib: [8, 5, 11, 10, 2],   // (aprobado 2026-11-18: Dash, Pies ligeros; + Guantes de duelista de taberna y Cofia de anillas sueltas)
    equipo: ['Sable del tahúr', 'Chaleco de cuero', 'Escarpines de fieltro', 'Guantes de duelista de taberna', 'Cofia de anillas sueltas'],
    habilidades: ['Salto', 'Tajo veloz', 'Dash'], pasivas: ['Pies ligeros']});
  esencial({...L8, nivel: 3, atrib: [9, 6, 11, 11, 2],   // (aprobado 2026-11-18: Ráfaga de cortes; la Espada del timbero, Buena)
    equipo: ['Espada del timbero', 'Chaleco de cuero', 'Escarpines de fieltro', 'Guantes de duelista de taberna', 'Cofia de anillas sueltas'],
    habilidades: ['Salto', 'Tajo veloz', 'Dash', 'Ráfaga de cortes'], pasivas: ['Pies ligeros']});
  esencial({...L8, nivel: 4, atrib: [10, 6, 12, 12, 2],   // (aprobado 2026-11-18: Hit and run, Paso ligero; la Chaqueta del acróbata, Buena —Evasión 16, a propósito—)
    equipo: ['Espada del timbero', 'Chaqueta del acróbata', 'Escarpines de fieltro', 'Guantes de duelista de taberna', 'Cofia de anillas sueltas'],
    habilidades: ['Salto', 'Tajo veloz', 'Dash', 'Ráfaga de cortes', 'Hit and run'], pasivas: ['Pies ligeros', 'Paso ligero']});
  esencial({...L8, nivel: 5, atrib: [11, 7, 12, 13, 2],   // (aprobado 2026-11-18: Puñalada por la espalda; la Vincha del corredor, Buena)
    equipo: ['Espada del timbero', 'Chaqueta del acróbata', 'Escarpines de fieltro', 'Guantes de duelista de taberna', 'Vincha del corredor'],
    habilidades: ['Salto', 'Tajo veloz', 'Dash', 'Ráfaga de cortes', 'Hit and run', 'Puñalada por la espalda'], pasivas: ['Pies ligeros', 'Paso ligero']});

  // ---- Niveles 2 a 5 (la ronda del 2026-11-05: uno por rol, nivel por nivel; detalle y números en docs/creeps-humanoides.md) ----
  // W1 Hachero (ruta final aprobada 2026-11-05; Arte de la guerra en lugar de «Partir en dos»). En el nivel 4, Piel curtida (+1 Defensa) en lugar
  // de Sed de sangre (dueño, 2026-11-06: «si ya tenía Golpe fuerte… la que da más defensa») (dueño, 2026-11-06: las pasivas que se activan cuando cae un rival no van para creeps: «le pondría más uno al daño y ya»).
  const W1 = {linea: 'W1', nombre: 'Hachero', rol: 'warrior', rolTxt: 'melee', consumibles: ['Pergamino grupal de Furia de Combate'],
    estrategia: 'Warrior. Le rompe la armadura al que más se defiende y después lo castiga. Su punto débil: la magia.'};
  esencial({...W1, nivel: 2, atrib: [8, 10, 7, 7, 4],
    equipo: ['Hacha', 'Cota de malla de hierro', 'Cofia de anillas sueltas', 'Grebas de cuero'],
    habilidades: ['Pegar fuerte', 'Romper armadura', 'Barrido'], pasivas: ['Golpe fuerte']});
  esencial({...W1, nivel: 3, atrib: [9, 11, 7, 8, 4],
    equipo: ['Hacha de guerra ligera', 'Cota de malla de hierro', 'Cofia de anillas sueltas', 'Grebas de cuero'],
    habilidades: ['Pegar fuerte', 'Romper armadura', 'Barrido', 'Golpe demoledor'], pasivas: ['Golpe fuerte']});
  esencial({...W1, nivel: 4, atrib: [10, 12, 8, 8, 4],
    equipo: ['Hacha de guerra ligera', 'Cota de malla fina', 'Cofia de anillas sueltas', 'Grebas de cuero', 'Guanteletes de hierro'],
    habilidades: ['Pegar fuerte', 'Romper armadura', 'Barrido', 'Golpe demoledor', 'Arte de la guerra'], pasivas: ['Golpe fuerte', 'Piel curtida']});
  esencial({...W1, nivel: 5, atrib: [11, 13, 8, 9, 4],
    equipo: ['Hacha de guerra ligera', 'Cota de malla fina', 'Casco de bandas remachadas', 'Grebas de cuero', 'Guanteletes de hierro', 'Botas de estibador'],
    habilidades: ['Pegar fuerte', 'Romper armadura', 'Barrido', 'Golpe demoledor', 'Arte de la guerra', 'Remate'], pasivas: ['Golpe fuerte', 'Piel curtida']});
  // T1 Escudero (niveles 2 y 3 aprobados 2026-11-05/06; Aguante en lugar de «Plantarse»).
  const T1 = {linea: 'T1', nombre: 'Escudero', rol: 'tanque', rolTxt: 'tanque', consumibles: ['Poción de Cuero Duro', 'Poción de Piel de Cristal'],
    estrategia: 'Tanque. Se planta adelante, provoca al que más pega y aguanta; con el escudo lo tira y lo demora.'};
  esencial({...T1, nivel: 2, atrib: [13, 6, 6, 7, 4],
    equipo: ['Hacha de piedra', 'Escudo de caparazón de tortuga gigante', 'Peto de hierro', 'Cofia de anillas sueltas', 'Grebas de cuero'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Piel de hierro', 'Golpe de escudo'], pasivas: ['Guardia firme']});
  esencial({...T1, nivel: 3, atrib: [14, 7, 6, 8, 4],
    equipo: ['Hacha de piedra', 'Escudo de escamas', 'Peto de hierro', 'Cofia de anillas sueltas', 'Grebas de cuero'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Piel de hierro', 'Golpe de escudo', 'Aguante'], pasivas: ['Guardia firme']});
  esencial({...T1, nivel: 4, atrib: [15, 8, 7, 8, 4],   // (aprobado 2026-11-06: Interponerse, Devolver gentileza, Media armadura de escudero)
    equipo: ['Hacha de piedra', 'Escudo de escamas', 'Media armadura de escudero', 'Cofia de anillas sueltas', 'Grebas de cuero'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Piel de hierro', 'Golpe de escudo', 'Aguante', 'Interponerse'], pasivas: ['Guardia firme', 'Devolver gentileza']});
  esencial({...T1, nivel: 5, atrib: [16, 9, 7, 9, 4],   // (aprobado 2026-11-06: Escudo humano en lugar de «Muro de escudos»; Hacha del forjador)
    equipo: ['Hacha del forjador', 'Escudo de escamas', 'Media armadura de escudero', 'Cofia de anillas sueltas', 'Grebas de cuero', 'Botas de estibador'],
    habilidades: ['¡Tu vieeeeja! 😜', 'Piel de hierro', 'Golpe de escudo', 'Aguante', 'Interponerse', 'Escudo humano'], pasivas: ['Guardia firme', 'Devolver gentileza']});

  /* 🐉 EL BESTIARIO ESENCIAL (dueño, 2026-12-08; docs/bestiario-esencial.md): los creeps no humanoides, zona por zona, nivel 1. Como los esenciales
     humanoides (33 puntos de atributos, la misma vara de poder), pero sin equipo del catálogo: un arma natural y una armadura natural (piezas
     `natural: true`, que valen como trofeo), sin consumibles ni oro. Las habilidades son las de creep auditadas con nombre de bestia
     (desde el 2026-12-09 están en el pool con su nombre de bestia —comun/skills-creep-base.js, BV— y se piden por ese nombre; también vale
     `[['Nombre nuevo', 'Original'], …]`, que la renombra acá y guarda el original en `nombreOriginal`). */
  // Un tercer dato opcional, `{tipoDano}` (2026-12-11, el Moco pegajoso: «lo vamos a dejar con daño tóxico»): cambia el tipo de daño del duelo y los textos.
  const TIPO_TXT = {'arcano': 'arcano', 'tóxico': 'tóxico', 'ácido': 'ácido', 'fuego': 'de fuego', 'hielo': 'de hielo', 'eléctrico': 'eléctrico', 'luz': 'de luz', 'siniestro': 'siniestro'};
  function conTipoDano(h, tipo){
    if(!h || !tipo || !h.duelo || !h.duelo.tipoDano) return h;
    const viejo = h.duelo.tipoDano, a = TIPO_TXT[viejo] || viejo, b = TIPO_TXT[tipo] || tipo, cambia = t => typeof t === 'string' ? t.split(a).join(b) : t;
    return {...h, duelo: {...h.duelo, tipoDano: tipo}, detalle: cambia(h.detalle), ataqueTxt: cambia(h.ataqueTxt), resumen: cambia(h.resumen)};
  }
  function renombrada(x, n){
    const [nuevo, original, cambios] = Array.isArray(x) ? x : [x, x];
    const h0 = hab(original, n);
    if(!h0) return null;
    const h = conTipoDano(h0, cambios && cambios.tipoDano);
    return nuevo === original ? h : {...h, nombre: nuevo, nombreOriginal: original, detalle: `(${original}) ${h.detalle || ''}`.trim()};
  }
  /* 🗺 Los hábitats (dueño, 2026-12-11: «va a haber más de una criatura que va a estar disponible para distintos paisajes… un lobo puede estar en un
     bosque y en una montaña. Un topo puede estar en una cueva o en una pradera»; aprobados ese día): además de su zona (`zona`, la primera), los otros
     paisajes donde tiene sentido. Cada uno es una etiqueta más (el filtro «Escenario» de la biblioteca). */
  const HABITATS = {
    'Jabalí': ['pradera', 'selva'], 'Hormiga soldado': ['pradera', 'selva', 'desierto'], 'Oso pardo joven': ['montañas'], 'Musgo carnívoro': ['pantano', 'cuevas y minas'],
    'Ciervo astado': ['pradera', 'montañas'], 'Lobo gris': ['montañas', 'tundra'], 'Búho cazador': ['ruinas'], 'Avispón': ['pradera', 'selva'],
    'Araña tejedora': ['cuevas y minas', 'ruinas', 'selva'], 'Luciérnaga chispeante': ['pantano', 'bosque feérico'], 'Abeja obrera': ['pradera'],
    'Yarará': ['pradera', 'selva', 'pantano'], 'Hongo de esporas': ['pantano', 'cuevas y minas'], 'Duende ladrón': ['bosque feérico', 'ciudad'],
    'Gusano de roca': ['montañas', 'desierto'], 'Escarabajo de cobre': ['desierto'], 'Topo excavador': ['pradera', 'bosque'], 'Rata de socavón': ['alcantarillas', 'ciudad'],
    'Escorpión de cavernas': ['desierto'], 'Luciérnaga de gas': ['pantano'], 'Hongo de galería': ['alcantarillas'], 'Cangrejo de cueva': ['costa', 'ríos y lagos'],
    'Golem de chatarra': ['ruinas', 'ciudad'], 'Murciélago vampiro': ['cripta', 'ruinas'], 'Ciempiés gigante': ['selva', 'alcantarillas'], 'Gusano de luz': ['pantano'],
    'Babosa ácida': ['alcantarillas', 'pantano'], 'Ajolote de las grietas': ['ríos y lagos'],
    'Carnero de risco': ['pradera', 'tundra'],
    'Yeti joven': ['tundra'],
    'Roca viva': ['cuevas y minas', 'ruinas'],
    'Toro de las cumbres': ['tundra'],
    'Marmota centinela': ['pradera', 'tundra'],
    'Leopardo de las nieves': ['tundra'],
    'Cabra montés': ['pradera'],
    'Tejón de las cumbres': ['tundra', 'bosque'],
    'Hurón de la montaña': ['pradera', 'cuevas y minas'],
    'Zorro de escarcha': ['tundra'],
    'Puercoespín de las rocas': ['bosque'],
    'Guanaco escupidor': ['pradera'],
  };
  window.CREEPS_HABITATS = HABITATS;
  function bestia(c){
    const n = c.nivel, k = slug(c.nombre);
    const zonas = [c.zona, ...(HABITATS[c.nombre] || [])];
    const [con, fue, agl, des, esp] = c.atrib;
    const hp = con * 5;
    const modoSP = c.modoSP === true;   // ⏳ todos arrancan con cooldown y el SP es para acelerar (dueño, 2026-12-15: «lo vamos a probar así»); antes, con SP si el Especial era el más alto
    const a = c.arma, ar = c.armadura;
    // ✨ Un arma natural que es una varita adaptada (2026-12-09, dueño: «buscá alguna arma especial tipo varita y la adaptamos como natural»):
    // `especialDe` = el nombre de la varita del catálogo; se copia su `especial` (el mismo duelo, el mismo costo) con el nombre de la bestia.
    const vara = a.especialDe ? CAT().find(i => i.nombre === a.especialDe && i.especial) : null;
    if(a.especialDe && !vara) faltan.push(a.especialDe);
    // 🗡 Un arma del catálogo (2026-12-10, el Duende ladrón; dueño: «si puede usar dagas, no es mejor usar una daga de referencia? además técnicamente
    // un duende podría usar equipo del fabricante, tiene manos»): `catalogo` = el nombre del ítem; va puesta como en un humanoide (no es natural).
    const arma = a.catalogo ? pieza(a.catalogo, k) : {id: 'bes-' + k + '-arma', nombre: a.nombre, natural: true, tipoItem: a.distancia ? 'arma_2m' : 'arma_1m', ...(a.tipoDado ? {tipoDado: a.tipoDado} : {}), peso: a.peso || 1,
      danoFijo: a.fijo || 0, danoAmplificado: 0, ...(a.distancia ? {armaDeRango: true} : {}), ...(a.perfora ? {perfora: a.perfora} : {}), mods: a.mods || [], efectosGolpe: a.efectosGolpe || [],   // (perfora: las Astas del ciervo, 2026-12-09)
      equipado: true, detalle: a.detalle || '', ...(vara ? {especial: structuredClone(vara.especial), especialDe: vara.nombre} : {})};
    if(vara && a.especialAjuste) a.especialAjuste(arma.especial);   // (lo propio de la bestia: la Bomba de esporas es la bola de fuego con esporas, 2026-12-09)
    // 🦂 Una segunda arma natural (2026-12-10, el Escorpión de cavernas; dueño: «quiero que el escorpión sí pueda atacar cuerpo a cuerpo también… pinzas como
    // segunda arma»): `arma2`, con los mismos campos; va en la otra mano (las dos armas de los creeps: un «Atacar con…» por arma).
    const a2 = c.arma2, arma2 = a2 ? {id: 'bes-' + k + '-arma2', nombre: a2.nombre, natural: true, tipoItem: 'arma_1m', ...(a2.tipoDado ? {tipoDado: a2.tipoDado} : {}), peso: a2.peso || 1,
      danoFijo: a2.fijo || 0, danoAmplificado: 0, ...(a2.distancia ? {armaDeRango: true} : {}), ...(a2.perfora ? {perfora: a2.perfora} : {}), mods: a2.mods || [], efectosGolpe: a2.efectosGolpe || [],
      equipado: true, detalle: a2.detalle || ''} : null;
    if(arma2 && !a.catalogo) arma.tipoItem = 'arma_1m';   // (dos armas: una por mano)
    const armadura = ar ? [{id: 'bes-' + k + '-armadura', nombre: ar.nombre, natural: true, tipoItem: 'armadura_blanda', peso: 1, mods: ar.mods, equipado: true,
      detalle: ar.detalle || ''}] : [];
    const datos = {
      nombre: c.nombre, nivel: n, color: ROL_COLOR[c.rol] || '#888888', hp, hpMax: hp, spd: 5, ataquesTurno: 0,
      con, fue, agl, des, esp, defensa: 0, armaduraTipo: '', crit: [0, 0, 0, 0, 0], equipoVivo: 1,
      equipo: [arma, arma2, ...armadura].filter(Boolean), cinturon: [],
      habilidades: c.habilidades.map(h => renombrada(h, n)).filter(Boolean).map(h => c.ajustar && c.ajustar[h.nombre] ? c.ajustar[h.nombre](structuredClone(h)) : h),   // (lo propio de la bestia; las habilidades con nombre de bestia están en el pool: comun/skills-creep-base.js, BV)
      estados: (c.estados || []).map((e, i) => ({...structuredClone(e), id: 'bes-' + k + '-est' + i})), pasivas: (c.pasivas || []).map(x => pasiva(x, k)).filter(Boolean), notas: c.estrategia, escalaTipos: 2, imagen: '',
      tipoCriatura: c.tipo || 'bestia', tipoCriaturaOtro: '', jefe: false, oroBase: 0, armaNatural: !a.catalogo,
      trofeoEspecial: {nombre: c.trofeo ? c.trofeo.nombre : '', precio: 0},   // 💰 el precio, el automático de siempre (lo que vale su equipo natural; dueño, 2026-12-09: «no son scripts especiales, van a ser bestias comunes»)
      pool: 'esencial', linea: c.linea, bestiario: c.zona, habitats: zonas, ...(modoSP ? {modoSP: true} : {}),
    };
    datos.hpEquipo = 0;
    if(typeof CreepCalculo !== 'undefined' && CreepCalculo.vidaAlDia){ CreepCalculo.vidaAlDia(datos); datos.hp = datos.hpMax; }
    const nombresH = c.habilidades.map(h => Array.isArray(h) ? h[0] : h);
    window.CREEPS_BASE.push({
      poolId: 'esencial-' + c.linea.toLowerCase() + '-' + n + '-' + k, nombre: c.nombre, nivel: n, pool: 'esencial',
      etiquetas: ['esencial', 'bestiario', ...zonas, c.rolTxt, 'nivel ' + n, c.tipo || 'bestia'],
      detalle: `${c.estrategia} ${a.catalogo ? 'Arma: ' + a.catalogo : 'Arma natural: ' + a.nombre}. Habilidades: ${nombresH.join(' · ')}${modoSP ? ' (con SP)' : ''}.${c.pasivas && c.pasivas.length ? ` Pasivas: ${c.pasivas.join(' · ')}.` : ''}`, datos,
    });
  }

  // ---- 🌲 Bosque (docs/bestiario-esencial.md) ----
  // 🐗 Jabalí (aprobado por el dueño el 2026-12-08: «cargalo así»). La vara: el W1 Hachero (Hacha T8 1 dado; cota y cofia).
  bestia({linea: 'B-BOS-W1', zona: 'bosque', nombre: 'Jabalí', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [8, 9, 7, 5, 4],   // Con Fue Agi Des Esp
    arma: {nombre: 'Colmillos', tipoDado: 8, peso: 1,
      efectosGolpe: [{nombre: 'Sangrado', caras: 6, exitos: 3, dado: '', detalle: '50 % de dejar Sangrado 2 turnos (con crítico, permanente).'}],
      detalle: 'Tipo 8 · 1 dado · Sangrado 50 % (4–6 en d6)'},
    armadura: {nombre: 'Cuero y cerdas', mods: [{stat: 'def', val: 4}, {stat: 'armadmg', val: 1}, {stat: 'tipo1', val: 1}],
      detalle: 'Defensa +4 · Defensa especial +1 · Res. crítico Tipo 4 +1.'},
    pasivas: ['Cuero duro'], habilidades: ['Embestida', 'Colmillazo'],
    trofeo: {nombre: 'Colmillo de jabalí'},
    estrategia: 'Warrior. Toma carrera y embiste: cuanto más lejos arranca, más fuerte pega y puede tumbar. Su punto débil: la magia y los lugares cerrados (sin carrera no hay embestida).'});

  // 🐜 Hormiga soldado (aprobada por el dueño el 2026-12-09). Rehecha desde la del pool de campaña («Cerrar filas» → Táctica de enjambre, que es automática).
  bestia({linea: 'B-BOS-W2', zona: 'bosque', nombre: 'Hormiga soldado', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [7, 9, 7, 6, 4],   // Con Fue Agi Des Esp
    arma: {nombre: 'Mandíbulas', tipoDado: 8, peso: 1, efectosGolpe: [{nombre: 'Rompe armadura', caras: 6, exitos: 3, dado: '', detalle: '50 % de dejar 1 stack de Armadura rota.'}], detalle: 'Tipo 8 · 1 dado · Rompe armadura 50 %'},
    armadura: {nombre: 'Caparazón', mods: [{stat: 'def', val: 3}, {stat: 'tipo1', val: 1}, {stat: 'resacido', val: 1}],
      detalle: 'Defensa +3 · Res. crítico Tipo 4 +1 · Res. ácido +1 (sin Defensa especial: la magia le pega de lleno).'},   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md) Res. ácido 1: vive con su propio ácido
    pasivas: ['Táctica de enjambre'], habilidades: ['Todas a una', 'Cortar la coraza'],
    trofeo: {nombre: 'Mandíbula de hormiga'},
    estrategia: 'Warrior. Sola es poca cosa; en grupo rodea al más duro, le corta la coraza y lo muerden todas a la vez. Su punto débil: la magia y el fuego en área (vienen amontonadas).'});

  // 🐻 Oso pardo joven (aprobado por el dueño el 2026-12-09: «me gusta, aunque me gustaría que el zarpazo erguido lo hiciera dejar asentado al rival»).
  // La vara: el T1 Escudero (sus 33 puntos; peto y escudo → el pelaje). Su Zarpazo erguido, si pega, deja Sentado en vez de empujar.
  const zarpazoQueSienta = h => {
    const ga = h.golpeAnunciado;
    if(ga && ga.duelo){ ga.duelo.efectos = [{nombre: 'Sentado', detalle: 'Le cae encima: queda Sentado.'}];
      ga.detalleGolpe = 'El golpe anunciado: +3 dados del Tipo de su arma, no se puede parrear y, si pega, lo deja Sentado.'; }
    const sienta = t => String(t || '').replace(/y, si pega, lo empuja 2 casillas/g, 'y, si pega, lo deja Sentado (le cae encima)')
      .replace(/y empuja 2 casillas/g, 'y, si pega, lo deja Sentado (le cae encima)').replace(/el empuje es si pega/g, 'lo deja Sentado si pega');
    h.detalle = sienta(h.detalle);
    if(h.reglas) h.reglas = Array.isArray(h.reglas) ? h.reglas.map(sienta) : sienta(h.reglas);
    if(h.ataqueTxt) h.ataqueTxt = String(h.ataqueTxt).replace(/lo empuja 2 casillas|empuja 2/g, 'lo deja Sentado');
    return h;
  };
  bestia({linea: 'B-BOS-T1', zona: 'bosque', nombre: 'Oso pardo joven', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [12, 7, 5, 5, 4],   // Con Fue Agi Des Esp
    arma: {nombre: 'Garras', tipoDado: 8, peso: 1, fijo: 1, efectosGolpe: [{nombre: 'Derribar', caras: 3, exitos: 1, dado: '', detalle: '33 % de derribar al golpeado (cae al suelo).'}], detalle: 'Tipo 8 · 1 dado + 1 · Derribar 33 %'},
    armadura: {nombre: 'Pelaje grueso', mods: [{stat: 'def', val: 5}, {stat: 'armadmg', val: 2}, {stat: 'tipo1', val: 2}, {stat: 'reshielo', val: 1}],
      detalle: 'Defensa +5 · Defensa especial +2 · Res. crítico Tipo 4 +2 · Res. hielo +1.'},   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md) Res. hielo 1: el pelaje grueso
    pasivas: ['Cuero duro'], habilidades: ['Rugido', 'Zarpazo erguido'], ajustar: {'Zarpazo erguido': zarpazoQueSienta},
    trofeo: {nombre: 'Garra de oso'},
    estrategia: 'Tanque. Ruge para que lo ataquen a él y aguanta; cuando alguien se queda pegado, se para en dos patas y le cae encima: lo deja sentado. Su punto débil: lo que pega a distancia (es lento) y la magia.'});

  // 🌿 Musgo carnívoro (aprobado por el dueño el 2026-12-09: se mueve —no es Planta—; los zarcillos «tengan 3 de alcance, como que arroja unas lianas…
  // el arrastrar»; la Fotosíntesis «que se cure 10 y se saca un estado malo. Cooldown 4»; «es débil al fuego, definitivamente»). La vara: el T1 Escudero.
  bestia({linea: 'B-BOS-T2', zona: 'bosque', nombre: 'Musgo carnívoro', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [12, 8, 4, 5, 4], tipo: 'planta',   // Con Fue Agi Des Esp
    arma: {nombre: 'Zarcillos', tipoDado: 8, peso: 1, efectosGolpe: [{nombre: 'Derribar', caras: 4, exitos: 1, dado: '', detalle: '25 % de derribar al golpeado (cae al suelo).'}], detalle: 'Tipo 8 · 1 dado · Derribar 25 % (te enredan los pies)'},
    armadura: {nombre: 'Alfombra de musgo', mods: [{stat: 'def', val: 3}, {stat: 'armadmg', val: 2}], detalle: 'Defensa +3 · Defensa especial +2.'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Es una planta: el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    habilidades: ['Lianas', 'Abrazo de zarcillos', 'Fotosíntesis voraz'],
    trofeo: {nombre: 'Zarcillo de musgo carnívoro'},
    estrategia: 'Tanque. Arrastra con las lianas al que está lejos, lo abraza y no lo suelta; cuando está mal, toma sol y se recompone. Su punto débil: el fuego (le hace el doble) y los que se quedan lejos de sus lianas.'});

  // 🦌 Ciervo astado (aprobado por el dueño el 2026-12-09: «las astas deberían ser tipo 4 peso 1 y deben perforar armadura… bajarle 1 constitución y
  // subirle 1 destreza»). La vara: el H1 Embestidor. Perfora 2, como la Daga.
  bestia({linea: 'B-BOS-H1', zona: 'bosque', nombre: 'Ciervo astado', rol: 'hibrido', rolTxt: 'melee', nivel: 1, atrib: [8, 7, 9, 7, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Astas', tipoDado: 4, peso: 1, perfora: 2, efectosGolpe: [{nombre: 'Derribar', caras: 6, exitos: 3, dado: '', detalle: '50 % de derribar al golpeado (cae al suelo).'}], detalle: 'Tipo 4 · 1 dado · Perfora 2 · Derribar 50 %'},
    armadura: {nombre: 'Pelaje de ciervo', mods: [{stat: 'def', val: 2}, {stat: 'tipo1', val: 1}], detalle: 'Defensa +2 · Res. crítico Tipo 4 +1.'},
    habilidades: ['Cornada', 'Brinco'],
    trofeo: {nombre: 'Asta de ciervo'},
    estrategia: 'Híbrido. Entra de un brinco, embiste con carrera y se va antes de que lo rodeen; sus astas perforan la armadura. Su punto débil: aguanta poco si lo agarran o lo encierran.'});

  // 🐺 Lobo gris (aprobado por el dueño el 2026-12-09: «está bien la jauría, pero que no solamente otros lobos le den el bono, sino que cualquier aliado»
  // —ya es así: Jauría cuenta a cualquier aliado pegado al objetivo—; «le bajaría un punto de agilidad, le subiría un punto de fuerza»). La vara: el L1 Sangrador.
  bestia({linea: 'B-BOS-L1', zona: 'bosque', nombre: 'Lobo gris', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [7, 7, 9, 7, 3],   // Con Fue Agi Des Esp
    arma: {nombre: 'Colmillos', tipoDado: 6, peso: 1, fijo: 2, efectosGolpe: [{nombre: 'Sangrado', caras: 4, exitos: 1, dado: '', detalle: '25 % de dejar Sangrado 2 turnos (con crítico, permanente).'}], detalle: 'Tipo 6 · 1 dado + 2 · Sangrado 25 %'},
    armadura: {nombre: 'Pelaje gris', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}, {stat: 'eva', val: 1}, {stat: 'tipo1', val: 1}], detalle: 'Defensa +2 · Defensa especial +1 · Evasión +1 · Res. crítico Tipo 4 +1.'},
    habilidades: ['Jauría', 'Tarascón al tobillo'],
    trofeo: {nombre: 'Colmillo de lobo gris'},
    estrategia: 'Liviano. Caza en manada: uno muerde el tobillo para que no escape y los demás —lobos o cualquier aliado— se le tiran encima. Solo es poca cosa. Su punto débil: aguanta poco y, sin compañía, pierde la gracia.'});

  // 💰 El trofeo: el nombre es propio; el precio, el cálculo automático de cualquier trofeo (lo que vale su equipo natural; dueño, 2026-12-09:
  // «los trofeos prefiero que se calculen todos con la misma calculadora»). Antes valía lo del equipo de su humanoide.
  // ⚖ Equipo natural emparejado con el de su humanoide esencial (dueño, 2026-12-09: «el valor absoluto del equipo de los humanoides… tendrían que ser
  // más o menos equivalentes»): efectos al golpear y Defensa como el de su línea (docs/bestiario-esencial.md, «Comparación»).
  // 🦉 Búho cazador (2026-12-09): Liviano del bosque, de noche. Vuela; con Silencio nocturno se esconde y con Paso ligero (dueño: «que se pueda
  // acercar por atrás sin ser detectado, aunque no esté en sigilo») llega a la espalda para la Picada silenciosa; la Pasada rasante pega y se va.
  bestia({linea: 'B-BOS-L2', zona: 'bosque', nombre: 'Búho cazador', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [6, 5, 10, 9, 3],   // Con Fue Agi Des Esp
    arma: {nombre: 'Garras', tipoDado: 6, peso: 1, efectosGolpe: [{nombre: 'Sangrado', caras: 4, exitos: 1, dado: '', detalle: '25 % de dejar Sangrado 2 turnos (con crítico, permanente).'}], detalle: 'Tipo 6 · 1 dado · Sangrado 25 %'},
    armadura: {nombre: 'Plumaje', mods: [{stat: 'def', val: 2}, {stat: 'pdg', val: 1}], detalle: 'Defensa +2 · PdG +1 (vista nocturna).'},
    pasivas: ['Vuela', 'Paso ligero'], habilidades: ['Silencio nocturno', 'Picada silenciosa', 'Pasada rasante'],
    trofeo: {nombre: 'Pluma de búho'},
    estrategia: 'Liviano. Caza de noche: se esconde en las ramas, baja sin hacer ruido por la espalda y clava las garras; si se complica, pasa rasante y vuelve a subir. Vuela: no lo tiran al piso ni lo dejan rengo. Su punto débil: aguanta muy poco si lo agarran.'});

  // 🐝 Avispón (aprobado por el dueño el 2026-12-09): Liviano del bosque. La vara: el L3 Asesino de las sombras (su Punzón de hielo: Tipo 4 + 1 con
  // Crítico frecuente +1). Dueño: el veneno del arma y el de la habilidad eran redundantes → el Aguijón va con crítico y el veneno queda solo en el
  // Aguijonazo; «lo del zumbido… una pasiva» (el mapa, js/160); Picar y volar no va.
  bestia({linea: 'B-BOS-L3', zona: 'bosque', nombre: 'Avispón', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [6, 5, 10, 10, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Aguijón', tipoDado: 4, peso: 1, fijo: 1, mods: [{stat: 'crit', val: 1}], detalle: 'Tipo 4 · 1 dado + 1 · Crítico frecuente +1'},
    armadura: {nombre: 'Coraza de avispón', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}], detalle: 'Defensa +2 · Defensa especial +1.'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Es un insecto: el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    pasivas: ['Vuela', 'Zumbido'], habilidades: ['Aguijonazo'],
    trofeo: {nombre: 'Aguijón de avispón'},
    estrategia: 'Liviano. Llega volando, se pega y zumba: al que no aguanta el zumbido le cuesta pegarle. Clava el aguijón (busca el crítico) y, cuando puede, el Aguijonazo envenenado. Vuela: no lo tiran al piso ni lo dejan rengo. Su punto débil: el fuego y lo poco que aguanta si lo agarran.'});

  // 🕷 Araña tejedora (2026-12-09, dueño: «un chorro de ácido que hace daño especial y rompe armadura, con CD 2. Y un ataque tipo 4 con sus mandíbulas,
  // que envenene. También la tela tendida»). La vara: el R3 Trabador (Ballesta del baqueano Tipo 4 + 2, Perfora 1; Chaleco de cuero y Botas de cuero
  // de vaca: Defensa +3 y Res. crítico Tipo 4 +1). Esp más alta que el Trabador: el Chorro de ácido tira PdG.Esp.
  bestia({linea: 'B-BOS-R3', zona: 'bosque', nombre: 'Araña tejedora', rol: 'rango', rolTxt: 'rango', nivel: 1, atrib: [7, 5, 7, 8, 6], tipo: 'bestia',   // Con Fue Agi Des Esp
    arma: {nombre: 'Mandíbulas', tipoDado: 4, peso: 1, fijo: 2, perfora: 1,
      efectosGolpe: [{nombre: 'Envenenar', caras: 4, exitos: 1, dado: '', stacks: 2, detalle: '25 % de dejar Veneno (2 stacks).'}],
      detalle: 'Tipo 4 · 1 dado + 2 · Perfora 1 · Veneno 2 stacks 25 % (4 en d4)'},
    armadura: {nombre: 'Caparazón quitinoso', mods: [{stat: 'def', val: 3}, {stat: 'tipo1', val: 1}], detalle: 'Defensa +3 · Res. crítico Tipo 4 +1.'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Su tela y su cuerpo arden: el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    habilidades: ['Chorro de ácido', 'Tela tendida'],
    trofeo: {nombre: 'Glándula de seda'},
    estrategia: 'Rango. Teje la tela donde va a pasar el rival y le tira el chorro de ácido de lejos, que le come la armadura; al que llega enredado lo muerde con veneno. Su punto débil: el fuego.'});

  // ✨ Luciérnaga chispeante (2026-12-09, dueño: «vamos cómo sugerís»): Mago del bosque. La vara: el M3 Mago del rayo (Varita de chispa eléctrica;
  // Escudo de escamas de lagarto y Chaleco de cuero: Defensa +3, Defensa especial +1, Res. eléctrica +1). Su arma natural es la Varita del destello
  // adaptada (flor de luz, Ceguera 20 %, Luz sanadora 25 %); el Fogonazo (Cegar, con daño de luz) y el Chispazo (Zap).
  bestia({linea: 'B-BOS-M3', zona: 'bosque', nombre: 'Luciérnaga chispeante', rol: 'mago', rolTxt: 'mágico', nivel: 1, atrib: [7, 2, 6, 6, 12],   // Con Fue Agi Des Esp
    arma: {nombre: 'Destello de luciérnaga', especialDe: 'Varita del destello', peso: 1,
      detalle: 'La Varita del destello, natural: flor de luz, 1d4 de luz a cada uno (dodge roll), 20 % de Ceguera 1 turno, Luz sanadora 25 %. Con SP.'},
    armadura: {nombre: 'Caparazón luminoso', mods: [{stat: 'def', val: 3}, {stat: 'armadmg', val: 1}, {stat: 'resrayo', val: 1}],
      detalle: 'Defensa +3 · Defensa especial +1 · Res. eléctrica +1.'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Es un insecto: el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    pasivas: ['Vuela'], habilidades: ['Fogonazo', 'Chispazo'],
    trofeo: {nombre: 'Luz de luciérnaga'},
    estrategia: 'Mago. Revolotea lejos y se enciende: encandila al que más pega con el Fogonazo y chispea con el Chispazo, que salta entre los que se juntan. Vuela: no la tiran al piso ni la dejan renga. Su punto débil: aguanta poco y el fuego la quema el doble.'});

  // 🐝 Abeja obrera (2026-12-09, dueño: «va la Feromona de alarma»): Support del bosque. La vara: el S1 Sanador (sus 33 puntos; un punto de Constitución a
  // Agilidad). Su arma natural es la Varita de cura adaptada (la miel que cura); el Zumbido de la colmena (¡A la carga!) y la Feromona de alarma (Señalar la presa).
  bestia({linea: 'B-BOS-S1', zona: 'bosque', nombre: 'Abeja obrera', rol: 'support', rolTxt: 'apoyo', nivel: 1, atrib: [7, 3, 7, 4, 12],   // Con Fue Agi Des Esp
    arma: {nombre: 'Gota de miel', especialDe: 'Varita de cura', peso: 1,
      detalle: 'La Varita de cura, natural: cura 1d10 de vida a un aliado dentro del alcance. Con SP.'},
    armadura: {nombre: 'Caparazón de abeja', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 2}], detalle: 'Defensa +2 · Defensa especial +2.'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Es un insecto: el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    pasivas: ['Vuela'], habilidades: ['Zumbido de la colmena', 'Feromona de alarma'],
    trofeo: {nombre: 'Panal de miel'},
    estrategia: 'Support. Se queda atrás, volando: le tira miel al herido, con el zumbido hace pegar más a los suyos y con la feromona les marca a quién pegarle. Vuela: no la tiran al piso ni la dejan renga. Su punto débil: el fuego y lo poco que aguanta si la alcanzan.'});

  // 🐍 Yarará (2026-12-09, dueño: «llamémosla yarará»; «tiene muchísimo especial, ¿y para qué lo usa? Si el principal daño lo va a hacer con los dientes»;
  // «mordida al tobillo para la yarará»): Debuffer del bosque. La vara: el D2 Tóxico (sus 33 puntos, puestos en morder: sin SP).
  bestia({linea: 'B-BOS-D2', zona: 'bosque', nombre: 'Yarará', rol: 'debuffer', rolTxt: 'debuffer', nivel: 1, atrib: [8, 4, 8, 10, 3],   // Con Fue Agi Des Esp
    arma: {nombre: 'Colmillos de yarará', tipoDado: 4, peso: 1, fijo: 1, perfora: 1,
      efectosGolpe: [{nombre: 'Envenenar', caras: 2, exitos: 1, dado: '', stacks: 2, detalle: '50 % de dejar Veneno (2 stacks).'}],
      detalle: 'Tipo 4 · 1 dado + 1 · Perfora 1 · Veneno 2 stacks 50 %'},
    armadura: {nombre: 'Escamas de yarará', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}, {stat: 'restoxico', val: 1}], detalle: 'Defensa +2 · Defensa especial +1 · Res. tóxico +1.'},
    habilidades: ['Mordida al tobillo', 'Entre la hojarasca'],
    trofeo: {nombre: 'Colmillo de yarará'},
    estrategia: 'Debuffer. Espera escondida entre las hojas y muerde: el veneno se va sumando y, con la mordida al tobillo, el rival queda rengo y no se le escapa. Su punto débil: aguanta poco si la agarran a golpes.'});

  // 🍄 Hongo de esporas (2026-12-09, dueño: «no está mal que no se mueva»; «que tire una bomba de esporas que explota»; «las esporas de confusión
  // exploten a su alrededor cada vez que le pegan. Con un golpe físico»; «no esquiva, pero tampoco se le puede hacer golpe crítico»). Debuffer del
  // bosque, Planta (no se mueve, no esquiva, sin críticos, débil al fuego). La vara: el D4 Control mental y ceguera (sus 33 puntos; la Agilidad, que
  // no usa, a la Constitución). Su arma natural es la Varita de la bola de fuego con esporas: tóxico y 50 % de Veneno, sin el fuego que queda.
  bestia({linea: 'B-BOS-D4', zona: 'bosque', nombre: 'Hongo de esporas', rol: 'debuffer', rolTxt: 'debuffer', nivel: 1, atrib: [11, 1, 1, 7, 13], tipo: 'planta',   // Con Fue Agi Des Esp
    arma: {nombre: 'Bomba de esporas', especialDe: 'Varita de la bola de fuego', peso: 1,
      especialAjuste: e => { const d = e.duelo; d.tipoDano = 'toxico'; delete d.zonaQueda; d.efectos = [{nombre: 'Veneno', stacks: 1, caras: 2, exitos: 1}]; },
      detalle: 'Tira una bomba de esporas que explota en flor: 1d4 de daño tóxico a cada uno (se esquiva con dodge roll; directo: solo lo frena la Res. tóxico) y 50 % de Veneno. Con SP.'},
    armadura: {nombre: 'Sombrero de hongo', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 2}, {stat: 'restoxico', val: 2}], detalle: 'Defensa +2 · Defensa especial +2 · Res. tóxico +2.'},   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md) Res. tóxico 2: sus propias esporas
    estados: [{...Combatiente.PLANTA_ESTADO, detalle: 'Es un hongo: no se mueve, no esquiva (si lo atacan, su Evasión es 1, sin tirar), es inmune a los críticos y el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    pasivas: ['Esporas de confusión'], habilidades: ['Esporas somníferas'],
    trofeo: {nombre: 'Sombrero de hongo'},
    estrategia: 'Debuffer. No se mueve: espera que vengan. Tira bombas de esporas que envenenan y duerme a los que se juntan; al que le pega de cerca le explotan esporas que lo confunden. Su punto débil: el fuego, y que no puede escapar.'});

  // 🧚 Duende ladrón (2026-12-10). La vara: el D3 Ladrón de fuerzas (sus 33 puntos; Varita arcana, Grimorio, Chaleco de cuero, Vincha). Dueño: «roba y
  // se escapa»; la daga, una del catálogo («tiene manos»); la ropita, de trofeo («esto me gusta, que pase como trofeo»); «un punto menos de constitución,
  // agilidad y destreza para subirle fuerza». Lo que roba va a su cinturón: si lo matan, vuelve con el botín (js/47).
  bestia({linea: 'B-BOS-D3', zona: 'bosque', nombre: 'Duende ladrón', rol: 'debuffer', rolTxt: 'debuffer', nivel: 1, atrib: [6, 5, 8, 9, 5], tipo: 'feérico',   // Con Fue Agi Des Esp
    arma: {catalogo: 'Daga'},
    armadura: {nombre: 'Ropita de hojas', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}, {stat: 'resmg', val: 1}, {stat: 'eva', val: 1}], detalle: 'Defensa +2 · Defensa especial +1 · Res. especial +1 · Evasión +1.'},
    habilidades: ['Manos largas', 'Polvo de hada'],
    trofeo: {nombre: 'Ropita de hojas'},
    estrategia: 'Debuffer. Se esconde en una nube de polvo de hada, se acerca sin que lo vean y le vacía el cinturón al que tenga pociones; si lo descubren, se escapa. Su punto débil: aguanta muy poco y, si lo agarran, devuelve todo lo que robó.'});

  // ---- 🕳 Cuevas (docs/bestiario-esencial.md; zona «minas», el escenario de siempre) ----
  // 🪱 Gusano de roca (2026-12-10): el de las minas de nivel 4, rehecho con el criterio de ahora (dueño: «iría viendo uno a uno… reemplazando los que ya
  // están por la versión actualizada»). La vara: el W1 Hachero (sus 33 puntos; el Hacha → la boca; la cota y la cofia → la piel).
  // (dueño, 2026-12-12: «le bajaría uno de fuerza y le subiría uno de destreza. Es muy frustrante no poder hacer nada»; el Mordisco queda: con la boca,
  // 50 % de que la Armadura rota sea doble)
  bestia({linea: 'B-CUE-W1', zona: 'cuevas y minas', nombre: 'Gusano de roca', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [9, 9, 4, 7, 4],   // Con Fue Agi Des Esp
    arma: {nombre: 'Boca de piedra', tipoDado: 8, peso: 1, efectosGolpe: [{nombre: 'Rompe armadura', caras: 6, exitos: 3, dado: '', detalle: '50 % de dejar 1 stack de Armadura rota.'}],
      detalle: 'Tipo 8 · 1 dado · Rompe armadura 50 % (4–6 en d6)'},
    armadura: {nombre: 'Piel de roca', mods: [{stat: 'def', val: 5}, {stat: 'armadmg', val: 1}, {stat: 'tipo1', val: 1}, {stat: 'tipo2', val: 1}, {stat: 'eva', val: -1}, {stat: 'resfuego', val: 1}],
      detalle: 'Defensa +5 · Defensa especial +1 · Res. crítico Tipo 4 +1 · Res. crítico Tipo 6 +1 · Evasión −1 · Res. fuego +1.'},   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md) Res. fuego 1: es de piedra
    habilidades: ['Mordisco de roca', 'Remolino'],
    trofeo: {nombre: 'Diente de piedra'},
    estrategia: 'Warrior. Lento pero durísimo: se mete en el medio, rompe armaduras y se enrosca en un remolino contra todos los que tiene al lado. Su punto débil: la magia y que lo esquiven.'});

  // 🪲 Escarabajo de cobre (2026-12-10): el de las minas de nivel 2, rehecho. La vara: el T1 Escudero (sus 33 puntos; el Hacha de piedra → las mandíbulas;
  // el escudo, el peto y la cofia → el caparazón; el Bloqueo del escudo, como en el Oso, pasa a Res. crítico: sin arma de verdad no hay Parry ni Bloqueo).
  bestia({linea: 'B-CUE-T1', zona: 'cuevas y minas', nombre: 'Escarabajo de cobre', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [12, 6, 4, 7, 4],   // Con Fue Agi Des Esp
    arma: {nombre: 'Mandíbulas de cobre', tipoDado: 8, peso: 1, fijo: 1, efectosGolpe: [{nombre: 'Rompe armadura', caras: 3, exitos: 1, dado: '', detalle: '33 % de dejar 1 stack de Armadura rota.'}],
      detalle: 'Tipo 8 · 1 dado + 1 · Rompe armadura 33 %'},
    armadura: {nombre: 'Caparazón de cobre', mods: [{stat: 'def', val: 5}, {stat: 'armadmg', val: 2}, {stat: 'tipo1', val: 2}],
      detalle: 'Defensa +5 · Defensa especial +2 · Res. crítico Tipo 4 +2.'},
    estados: [{nombre: 'Débil a lo eléctrico', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'rayo',
      detalle: 'Es de cobre y el cobre conduce: lo eléctrico le hace el doble de daño. ⚙ Automatizado.'}],   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md)
    pasivas: ['Cuero duro'], habilidades: ['Chasquido de mandíbulas', 'Cerrar el caparazón'],
    trofeo: {nombre: 'Placa de cobre'},
    estrategia: 'Tanque. Chasquea las mandíbulas para que le peguen a él, se encierra en el caparazón y aguanta mientras los demás pasan. Su punto débil: la magia y que lo ignoren.'});

  // 🕳 Topo excavador (2026-12-10): el de las minas de nivel 2, rehecho. La vara: el H2 Saltador (sus 33 puntos; el Hacha de vikingo → las garras, con
  // Sangrado en vez de Rompe armadura, como el Jabalí; la rodela, el chaleco y las botas → el pelaje). El Salto → Excavar (las dos sirven para entrar y
  // salir; la de bajo tierra que ya existe en el mapa), con su nombre; Pegar fuerte → el Zarpazo del pool (ya es de bestia).
  // (dueño, 2026-12-11: «bajale un punto de Fuerza y subile uno de Agilidad»; el Zarpazo de antes se va; «al topo le vamos a dejar el temblor, el de
  // arriba también»; Excavar por piezas: el zarpazo al salir y el Temblor subterráneo).
  const temblorDeTopo = h => { h.detalle = String(h.detalle || '').replace('Pisa tan fuerte que sacude el suelo', 'Golpea el suelo con las garras y lo hace temblar'); return h; };
  bestia({linea: 'B-CUE-H2', zona: 'cuevas y minas', nombre: 'Topo excavador', rol: 'hibrido', rolTxt: 'melee', nivel: 1, atrib: [9, 8, 6, 8, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Garras de excavación', tipoDado: 8, peso: 1, fijo: 1, efectosGolpe: [{nombre: 'Sangrado', caras: 6, exitos: 3, dado: '', detalle: '50 % de dejar Sangrado 2 turnos (con crítico, permanente).'}],
      detalle: 'Tipo 8 · 1 dado + 1 · Sangrado 50 % (4–6 en d6)'},
    armadura: {nombre: 'Pelaje de tierra', mods: [{stat: 'def', val: 4}, {stat: 'armadmg', val: 1}, {stat: 'tipo1', val: 2}],
      detalle: 'Defensa +4 · Defensa especial +1 · Res. crítico Tipo 4 +2.'},
    habilidades: ['Excavar', ['Zarpazo subterráneo', 'Golpe subterráneo'], 'Temblor subterráneo', ['Temblor', 'Pisotón']], ajustar: {'Temblor': temblorDeTopo, 'Zarpazo subterráneo': h => { h.detalle = String(h.detalle || '').replace('le pega a un rival pegado', 'le da un zarpazo a un rival pegado'); return h; }},
    trofeo: {nombre: 'Garra de topo'},
    estrategia: 'Híbrido. Se mete bajo tierra, donde nadie lo puede elegir de objetivo. Desde abajo hace temblar el suelo para dejar sentados a los que lo rodean, a riesgo de que el temblor lo saque. Después sale con un zarpazo al lado del más débil y lo deja rengo. Su punto débil: aguanta muy poco la presión mental (Res.Mt 2) y tiene poco SP.'});

  // 🐀 Rata de socavón (2026-12-10): la de las minas de nivel 1, rehecha. La vara: el L2 Envenenador (sus 33 puntos; el chaleco y los guantes → el pelaje).
  // Rehecha otra vez (dueño, 2026-12-11: «siendo tan flancito… lo ideal va a ser apostar al crítico»; «vamos con la de la emboscada»): los dientes con
  // 50 % de Veneno 2 (como la Yarará), la Polvareda (Bomba de humo) para entrar en sigilo, el Mordisco al talón (Puñalada trapera) y el Chillido.
  bestia({linea: 'B-CUE-L2', zona: 'cuevas y minas', nombre: 'Rata de socavón', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [6, 5, 10, 10, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Dientes de rata', tipoDado: 4, peso: 1, fijo: 1, perfora: 1,
      efectosGolpe: [{nombre: 'Envenenar', caras: 2, exitos: 1, dado: '', stacks: 2, detalle: '50 % de dejar Veneno (2 stacks).'}],
      detalle: 'Tipo 4 · 1 dado + 1 · Perfora 1 · Veneno 2 stacks 50 %'},
    armadura: {nombre: 'Pelaje sarnoso', mods: [{stat: 'def', val: 2}, {stat: 'pdg', val: 1}, {stat: 'restoxico', val: 1}], detalle: 'Defensa +2 · PdG +1 · Res. tóxico +1.'},   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md) Res. tóxico 1: vive entre la basura
    habilidades: ['Polvareda', 'Mordisco al talón', 'Chillido'],
    trofeo: {nombre: 'Cola de rata'},
    estrategia: 'Liviano. Levanta una polvareda, se esconde y da la vuelta para morder por la espalda, donde busca el crítico; cada mordida puede dejar veneno. Mal herida, chilla y llama a otra. Su punto débil: aguanta poco.'});

  // 🦂 Escorpión de cavernas (2026-12-10): reemplaza a la Araña de cavernas de las minas (dueño: «la seda no tiene nada que ver con daño T4, que es
  // perforante. La cambiaría por un escorpión que lanza su aguijón… los escorpiones también tienen seda y son arácnidos»). La vara: el R1 Tirador de
  // precisión (sus 33 puntos; el chaleco y las botas → la quitina). El arma a distancia, en lugar del +1 y el Rango +3 del Arco de la espera, lleva Veneno 2
  // en cada golpe; y pega también cuerpo a cuerpo con el Aguijón, igual pero de cerca. Tiro certero → Aguijonazo certero; el Tiro a la
  // cabeza → la Red (Red de seda), para que atrape desde lejos.
  bestia({linea: 'B-CUE-R1', zona: 'cuevas y minas', nombre: 'Escorpión de cavernas', rol: 'rango', rolTxt: 'rango', nivel: 1, atrib: [7, 4, 8, 11, 3],   // Con Fue Agi Des Esp
    arma: {nombre: 'Aguijón lanzado', tipoDado: 4, peso: 1, distancia: true,
      efectosGolpe: [{nombre: 'Envenenar', caras: 1, exitos: 1, dado: '', stacks: 2, detalle: 'Cada golpe deja Veneno de 2 stacks.'}],
      detalle: 'A distancia · Tipo 4 · 1 dado · Veneno 2 (siempre)'},
    arma2: {nombre: 'Aguijón', tipoDado: 4, peso: 1,   // (dueño, 2026-12-10: «el arma de cuerpo a cuerpo va a ser igual al lanzado, y se va a llamar "aguijón"»; antes, Pinzas)
      efectosGolpe: [{nombre: 'Envenenar', caras: 1, exitos: 1, dado: '', stacks: 2, detalle: 'Cada golpe deja Veneno de 2 stacks.'}],
      detalle: 'Cuerpo a cuerpo · Tipo 4 · 1 dado · Veneno 2 (siempre)'},
    armadura: {nombre: 'Quitina', mods: [{stat: 'def', val: 3}, {stat: 'tipo1', val: 1}, {stat: 'restoxico', val: 1}], detalle: 'Defensa +3 · Res. crítico Tipo 4 +1 · Res. tóxico +1.'},   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md) Res. tóxico 1: su propio veneno
    habilidades: ['Aguijonazo certero', 'Red de seda'],
    trofeo: {nombre: 'Cola de escorpión'},
    estrategia: 'Rango. Se queda lejos, atrapa con la red de seda al que viene y le lanza el aguijón envenenado; si se le acercan, lo pica de cerca con el mismo veneno. Su punto débil: aguanta poco.'});

  // 💨 Luciérnaga de gas (2026-12-10, dueño: «que tire una nube de metano que haga daño tóxico y envenene, pero que esta nube explote al contacto con
  // el fuego»; «va»): Mago de las cuevas. La vara: el M1 Piromante (sus 33 puntos; la Botella con un diablito → Vuela). Su arma natural es la Varita
  // de la bola de fuego adaptada (el fuego que queda en el piso prende su propia nube); la Nube de metano (Nube tóxica que explota, vtt-hexgrid/js/162)
  // y la Llamarada de gas (Lengua de fuego).
  bestia({linea: 'B-CUE-M1', zona: 'cuevas y minas', nombre: 'Luciérnaga de gas', rol: 'mago', rolTxt: 'mágico', nivel: 1, atrib: [6, 2, 6, 5, 14],   // Con Fue Agi Des Esp
    arma: {nombre: 'Chispa de metano', especialDe: 'Varita de la bola de fuego', peso: 1,
      detalle: 'La Varita de la bola de fuego, natural: estalla en flor, 1d4 de fuego a cada uno (dodge roll) y el fuego queda 1 turno en el suelo. Con SP.'},
    armadura: {nombre: 'Abdomen de gas', mods: [{stat: 'def', val: 1}, {stat: 'armadmg', val: 2}, {stat: 'tipo1', val: 1}, {stat: 'hpmax', val: 5},
      {stat: 'resfuego', val: 1}, {stat: 'resm', val: 1}],
      detalle: 'Defensa +1 · Defensa especial +2 · Res. crítico Tipo 4 +1 · Vida +5 · Res. fuego +1 · Res.Mt +1.'},
    pasivas: ['Vuela'], habilidades: ['Nube de metano', 'Llamarada de gas'],
    trofeo: {nombre: 'Saco de gas'},
    estrategia: 'Mago. Larga la nube de metano sobre los rivales y la prende con una chispa: primero los envenena y después los hace volar. Vuela: no la tiran al piso ni la dejan renga. Su punto débil: aguanta poco y no tiene cómo escapar del cuerpo a cuerpo.'});

  // 🍄 Hongo de galería (2026-12-10): Debuffer de las cuevas, el viejo de las minas rehecho. La vara: el D3 Ladrón de fuerzas (sus 33 puntos; la Varita
  // arcana → las Esporas ciegas; las piezas de Def.Esp → el Sombrero de moho). Espejado con el Hongo de esporas del bosque (dueño: «al igual que el otro
  // hongo, una de las dos habilidades, las esporas que asfixian, quiero que se activen al pegarle»; «solo alrededor. A rivales y a aliados. Y el daño es
  // tóxico»; «un nitro más un nitro por cada 5 puntos de diferencia»): la pasiva Esporas que asfixian (vtt-hexgrid/js/161) y Esporas en la cara (Escalofrío).
  bestia({linea: 'B-CUE-D3', zona: 'cuevas y minas', nombre: 'Hongo de galería', rol: 'debuffer', rolTxt: 'debuffer', nivel: 1, atrib: [10, 2, 3, 6, 12], tipo: 'planta',   // Con Fue Agi Des Esp
    arma: {nombre: 'Esporas ciegas', especialDe: 'Varita arcana', peso: 1,
      detalle: 'La Varita arcana, natural: le sopla esporas a un rival en su Rango, su PdG.Esp contra la Evasión; 1d6 de daño directo. Con SP.'},
    armadura: {nombre: 'Sombrero de moho', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}, {stat: 'resmg', val: 1}, {stat: 'pdgmg', val: 1}, {stat: 'sp', val: 2}, {stat: 'restoxico', val: 2}],
      detalle: 'Defensa +2 · Defensa especial +1 · Res. especial +1 · PdG especial +1 · SP +2 · Res. tóxico +2.'},   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md) Res. tóxico 2: sus propias esporas
    estados: [{...Combatiente.PLANTA_ESTADO, detalle: 'Es un hongo: no se mueve, no esquiva (si lo atacan, su Evasión es 1, sin tirar), es inmune a los críticos y el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    pasivas: ['Esporas que asfixian'], habilidades: [['Esporas en la cara', 'Escalofrío']],
    trofeo: {nombre: 'Sombrero de moho'},
    estrategia: 'Debuffer. No se mueve: desde lejos les sopla esporas en la cara para que fallen; al que se le acerca a pegarle le explotan esporas que lo ahogan y le sacan aire (a los suyos también). Su punto débil: el fuego, y que no puede escapar.'});

  // 🦀 Cangrejo de cueva (2026-12-10): el segundo warrior de las cuevas, en lugar del «Escorpión de cueva» (ya estaba el de cavernas). La vara: el W3
  // Martillero (sus 33 puntos, con un punto de Fuerza a Destreza —dueño: «bajar uno de fuerza y subirle uno de destreza»—; el Martillo → la pinza; el
  // escudo, el chaleco y las botas → el caparazón). Abrazo crustáceo (Abrazo aplastante: dueño, «lo vamos a llamar abrazo crustáceo») y Pinzazo (Puño de roca).
  bestia({linea: 'B-CUE-W3', zona: 'cuevas y minas', nombre: 'Cangrejo de cueva', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [8, 9, 6, 8, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Pinza', tipoDado: 10, peso: 1, efectosGolpe: [{nombre: 'Pajaritos', caras: 6, exitos: 2, dado: '', detalle: '33 % de dejar Pajaritos.'}],
      detalle: 'Tipo 10 · 1 dado · Pajaritos 33 % (5–6 en d6)'},
    armadura: {nombre: 'Caparazón de cueva', mods: [{stat: 'def', val: 5}, {stat: 'tipo1', val: 2}],
      detalle: 'Defensa +5 · Res. crítico Tipo 4 +2 (sin Defensa especial: la magia le pega de lleno).'},
    estados: [{nombre: 'Débil a lo eléctrico', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'rayo',
      detalle: 'Vive mojado: lo eléctrico le hace el doble de daño. ⚙ Automatizado.'}],   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md)
    habilidades: [['Abrazo crustáceo', 'Abrazo aplastante'], ['Pinzazo', 'Puño de roca']],
    trofeo: {nombre: 'Pinza de cangrejo'},
    estrategia: 'Warrior. Agarra al que tiene más cerca y lo aprieta hasta que se suelte; con el pinzazo lo atonta y lo deja último en la ronda. Su punto débil: la magia (no tiene Defensa especial).'});

  // 🔩 Golem de chatarra (2026-12-10): el segundo tanque de las cuevas, en lugar del Limo de cueva (dueño: «un limo con armadura… no me cierra. Buscaría
  // algo más como un elemental de roca, un golem»; «más que de escoria, de chatarra, que sea inmune a lo tóxico y débil a lo ácido»). Reemplaza al Golem
  // de escoria de las minas (nivel 3). La vara: el T2 Muralla con púas (sus 33 puntos; el Hacha con garfio → los puños; la puerta y la coraza → el cuerpo,
  // el Bloqueo a Res. crítico como en el Escarabajo). Esquirlas de chatarra (Coraza de púas) y Plantarse (Aguante).
  bestia({linea: 'B-CUE-T2', zona: 'cuevas y minas', nombre: 'Golem de chatarra', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [12, 7, 5, 6, 3], tipo: 'constructo',   // Con Fue Agi Des Esp
    arma: {nombre: 'Puños de chatarra', tipoDado: 8, peso: 1, efectosGolpe: [{nombre: 'Derribar', caras: 4, exitos: 1, dado: '', detalle: '25 % de Derribar.'}],
      detalle: 'Tipo 8 · 1 dado · Derribar 25 % (4 en d4)'},
    armadura: {nombre: 'Cuerpo de chatarra', mods: [{stat: 'def', val: 5}, {stat: 'tipo1', val: 2}, {stat: 'resfuego', val: 1}, {stat: 'eva', val: -1}],
      detalle: 'Defensa +5 · Res. crítico Tipo 4 +2 · Res. fuego +1 · Evasión −1 (sin Defensa especial: la magia le pega de lleno).'},
    estados: [{nombre: 'Débil al ácido', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'acido',
      detalle: 'Es chatarra: el ácido le hace el doble de daño. ⚙ Automatizado.'}],
    pasivas: ['Inmunidad tóxica (racial)'], habilidades: [['Esquirlas de chatarra', 'Coraza de púas'], ['Plantarse', 'Aguante']],
    trofeo: {nombre: 'Engranaje oxidado'},
    estrategia: 'Tanque. Chatarra de la mina que aprendió a caminar: se planta delante de los suyos, el que le pega se corta con las esquirlas y los venenos no le hacen nada. Su punto débil: el ácido (le hace el doble y le rompe la armadura) y la magia (no tiene Defensa especial).'});

  // 🦇 Murciélago vampiro (2026-12-10, dueño: «así me gusta. Ponele como un bonus porque pinta, paso ligero también»): liviano de las cuevas. La vara: el
  // L4 Hostigador (sus 33 puntos; el Cortaplumas → los colmillos, que además drenan la mitad de lo que entra; el chaleco y las calzas → las alas).
  // Picada (Hit and run) y Mordida rápida (Tajo veloz); Vuela y Paso ligero.
  bestia({linea: 'B-CUE-L4', zona: 'cuevas y minas', nombre: 'Murciélago vampiro', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [7, 6, 8, 10, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Colmillos de murciélago', tipoDado: 4, fijo: 1, peso: 1, mods: [{stat: 'ini', val: 2}],
      efectosGolpe: [{nombre: 'Drena vida', caras: 1, exitos: 1, dado: '', drenaPct: 50, detalle: 'Le chupa la sangre: se cura la mitad del daño que entró.'}],
      detalle: 'Tipo 4 · 1 dado + 1 · Iniciativa +2 · Drena vida (se cura la mitad de lo que entra)'},
    armadura: {nombre: 'Alas de cuero', mods: [{stat: 'def', val: 2}, {stat: 'eva', val: 1}], detalle: 'Defensa +2 · Evasión +1 (sin Defensa especial).'},
    estados: [{nombre: 'Débil a la luz', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'luz',
      detalle: 'Vive en la oscuridad: la luz le hace el doble de daño. ⚙ Automatizado.'}],   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md)
    pasivas: ['Vuela', 'Paso ligero'], habilidades: [['Picada', 'Hit and run'], ['Mordida rápida', 'Tajo veloz']],
    trofeo: {nombre: 'Ala de murciélago'},
    estrategia: 'Liviano. Baja en picada sin que lo oigan, muerde, se cura con la sangre y vuelve a subir. Su punto débil: aguanta poco y la magia (no tiene Defensa especial).'});

  // 🐛 Ciempiés gigante (2026-12-11, dueño: «me gusta inventar la habilidad. Dale para adelante. Igual no le pondría forcípulas… ponele mandíbulas»):
  // liviano de las cuevas. La vara: el L5 Duelista (sus 33 puntos; la daga → las mandíbulas, con 33 % de Veneno; la armadura → los segmentos).
  // Doble mordida (inventada para él: si pega, vuelve a morder al mismo rival) y Patas que traban (Golpe a la rodilla).
  bestia({linea: 'B-CUE-L5', zona: 'cuevas y minas', nombre: 'Ciempiés gigante', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [7, 5, 8, 11, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Mandíbulas', tipoDado: 6, peso: 1,
      efectosGolpe: [{nombre: 'Envenenar', caras: 3, exitos: 1, dado: '', stacks: 1, detalle: '33 % de dejar Veneno.'}],
      detalle: 'Tipo 6 · 1 dado · 33 % de dejar Veneno'},
    armadura: {nombre: 'Segmentos de quitina', mods: [{stat: 'def', val: 3}, {stat: 'tipo1', val: 1}, {stat: 'eva', val: 1}], detalle: 'Defensa +3 · Daño tipo 1 −1 · Evasión +1 (sin Defensa especial).'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Es un bicho: el fuego le hace el doble de daño. ⚙ Automatizado.'}],   // (dueño, 2026-12-11: «como todo insecto o casi todo, es débil al fuego»)
    habilidades: ['Doble mordida', ['Patas que traban', 'Golpe a la rodilla']],
    trofeo: {nombre: 'Mandíbula de ciempiés'},
    estrategia: 'Liviano. Sale de una grieta, muerde dos veces seguidas y deja veneno; con las patas le traba las piernas al que quiere escapar. Su punto débil: aguanta poco, la magia (no tiene Defensa especial) y el fuego.'});

  // ✨ Gusano de luz (2026-12-11, dueño: «va»): support de las cuevas. La vara: el S1 Sanador (sus 33 puntos, uno de Agilidad pasado a Constitución);
  // no cura: ilumina. La Varita arcana → el Hilo de luz; el orbe y el peto → el Cuerpo luminoso (luz portada y visión, como el Orbe de luz).
  // Resplandor (Destello revelador) y Brillo que anima (Arenga). Débil al fuego: es la larva de un bicho.
  bestia({linea: 'B-CUE-S1', zona: 'cuevas y minas', nombre: 'Gusano de luz', rol: 'support', rolTxt: 'apoyo', nivel: 1, atrib: [9, 3, 5, 4, 12],   // Con Fue Agi Des Esp
    arma: {nombre: 'Hilo de luz', especialDe: 'Varita arcana', peso: 1,
      detalle: 'La Varita arcana, natural: deja caer un hilo brillante que hace 1d6 de daño arcano a un rival dentro del alcance. Con SP.'},
    armadura: {nombre: 'Cuerpo luminoso', mods: [{stat: 'def', val: 1}, {stat: 'armadmg', val: 2}, {stat: 'luz', val: 1}, {stat: 'vision', val: 1}],
      detalle: 'Defensa +1 · Defensa especial +2 · Luz portada +1 (ilumina 1 casilla a su alrededor) · Campo de visión +1. ⚙ Automatizado: en el mapa, con niebla, ilumina a su alrededor (se lo ve en la oscuridad) y suma a lo que ve el bando del GM.'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Es la larva de un bicho: el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    habilidades: [['Resplandor', 'Destello revelador'], ['Brillo que anima', 'Arenga']],
    trofeo: {nombre: 'Farolito de gusano'},
    estrategia: 'Support. Se queda atrás, colgado del techo: destapa a los que se esconden y les da ánimo a los suyos. Su punto débil: aguanta poco de cerca, esquiva poco y el fuego.'});

  // 🐌 Babosa ácida (2026-12-11, dueño: «más que rastro de baba le pondría escupitajo… al skill le pondría chorro de ácido… moco pegajoso… la baba no
  // debería prenderse fuego»): debuffer de las cuevas. La vara: el D2 Tóxico (sus 33 puntos; Agilidad pasada a Constitución: lenta y aguantadora).
  // La Varita del aceite → el Escupitajo de baba (la misma flor resbalosa, pero no es aceite: el nombre no dice «aceite», así que el fuego no la prende,
  // vtt-hexgrid/js/50 esAceite). Chorro de ácido (Escupitajo ácido) y Moco pegajoso (Extenuar).
  bestia({linea: 'B-CUE-D2', zona: 'cuevas y minas', nombre: 'Babosa ácida', rol: 'debuffer', rolTxt: 'debuffer', nivel: 1, atrib: [10, 2, 4, 5, 12],   // Con Fue Agi Des Esp
    arma: {nombre: 'Escupitajo de baba', especialDe: 'Varita del aceite', peso: 1,
      detalle: 'Escupe baba en una flor de diámetro 3 dentro de su alcance, por 2 turnos: quien entra o sigue adentro tira Agilidad contra su Ef.Esp; si pierde, se resbala y queda Sentado. La baba no se prende fuego. ⚙ Automatizado. Con SP.'},
    armadura: {nombre: 'Piel babosa', mods: [{stat: 'def', val: 1}, {stat: 'armadmg', val: 2}, {stat: 'resacido', val: 3}, {stat: 'restoxico', val: 3}], detalle: 'Defensa +1 · Defensa especial +2 · Res. ácido +3 · Res. tóxico +3.'},   // (Res. tóxico: dueño, 2026-12-11)
    habilidades: [['Chorro de ácido', 'Escupitajo ácido'], ['Moco pegajoso', 'Extenuar', {tipoDano: 'tóxico'}]],   // (el moco, tóxico: dueño, 2026-12-11)
    trofeo: {nombre: 'Frasco de baba'},
    estrategia: 'Debuffer. Se queda atrás: llena el piso de baba para que los rivales se caigan, les come la armadura con ácido y los cansa con moco. Su punto débil: es muy lenta y casi no esquiva.'});

  // 🦎 Ajolote de las grietas (2026-12-11, dueño: «me gusta el ajolote de las grietas… que arroje un parásito que sea igual que la sanguijuela… algo que
  // haga daño… le quitaría un punto en constitución y uno en especial para que tenga más destreza, es decir, rango»): debuffer de las cuevas (en
  // lugar del Ajolote ciego: «cegar como identidad me parece poco atractivo»). La vara: el D4 (33 puntos). Se cura solo (Regeneración) mientras le
  // prende el Parásito (Sanguijuela) y lo maldice (Mal de las grietas = Maldición debilitante). La Varita arcana → la Burbuja.
  bestia({linea: 'B-CUE-D4', zona: 'cuevas y minas', nombre: 'Ajolote de las grietas', rol: 'debuffer', rolTxt: 'debuffer', nivel: 1, atrib: [9, 2, 5, 6, 11],   // Con Fue Agi Des Esp
    arma: {nombre: 'Burbuja', especialDe: 'Varita arcana', peso: 1,   // (dueño, 2026-12-11: «Burbuja», en lugar del Agua turbia)
      detalle: 'Escupe una burbuja que revienta en la cara: 1d6 de daño arcano a un rival dentro de su Rango (PdG.Esp contra la Evasión; ignora la Defensa especial). ⚙ Automatizado. Con SP.'},
    armadura: {nombre: 'Piel viscosa', mods: [{stat: 'def', val: 1}, {stat: 'armadmg', val: 2}], detalle: 'Defensa +1 · Defensa especial +2.'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Se reseca: el fuego le hace el doble de daño. ⚙ Automatizado.'}],   // 🛡 (dueño, 2026-12-12: resistencias y debilidades de las bestias, docs/bestiario-esencial.md)
    pasivas: ['Regeneración'], habilidades: [['Parásito', 'Sanguijuela'], ['Mal de las grietas', 'Maldición debilitante']],
    trofeo: {nombre: 'Branquia de ajolote'},
    estrategia: 'Debuffer. Desde lejos le prende el parásito al rival y lo maldice: mientras el otro se debilita, él se cura todos los turnos. Su punto débil: esquiva poco y casi no pega cuerpo a cuerpo.'});

  // ---- ⛰ Montañas (docs/bestiario-esencial.md) ----
  // 🐏 Carnero de risco (2026-12-14, aprobado: «bájale 1 de fuerza, subile 1 de destreza. El tipo de arma tiene que ser tipo 10… el resto está ok»).
  // La vara: el W2 Berserker (sus 33 puntos; el sable y el facón → los cuernos; el chaleco y las botas → la lana). Contra la roca (la Cornada que empuja 2
  // y, al chocar, Pajaritos) y Salto de risco (el Salto aplastante); la pasiva, Cabeza dura (el Callo de batalla).
  bestia({linea: 'B-MON-W2', zona: 'montañas', nombre: 'Carnero de risco', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [9, 8, 7, 7, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Cuernos enroscados', tipoDado: 10, peso: 1, fijo: 1, efectosGolpe: [{nombre: 'Pajaritos', caras: 6, exitos: 2, dado: '', detalle: '33 % de dejar Pajaritos.'}],
      detalle: 'Tipo 10 · 1 dado + 1 · Pajaritos 33 % (5–6 en d6)'},
    armadura: {nombre: 'Lana de montaña', mods: [{stat: 'def', val: 3}, {stat: 'tipo1', val: 1}, {stat: 'reshielo', val: 1}],
      detalle: 'Defensa +3 · Res. crítico Tipo 4 +1 · Res. hielo +1.'},
    pasivas: [['Cabeza dura', 'Callo de batalla']], habilidades: ['Contra la roca', 'Salto de risco'],
    trofeo: {nombre: 'Cuerno de carnero'},
    estrategia: 'Warrior. Cae desde las rocas, embiste y te estrola contra la pared o contra tus compañeros. Su punto débil: la magia, y que lo agarren sin lugar para tomar carrera.'});

  // 🦍 Yeti joven (2026-12-15, aprobado: «está bien»): el de las montañas de nivel 2, rehecho. La vara: el W4 Verdugo (sus 33 puntos, con 1 de Agilidad a
  // Constitución; el hacha → los puños, con su Derribar; el peto y el casco → el pelaje). Golpearse el pecho (el Zarpazo erguido = El que avisa no traiciona)
  // y Avalancha (el Pisotón a 2, Sentado y el suelo congelado); la pasiva, Corpachón (la Robustez).
  bestia({linea: 'B-MON-W4', zona: 'montañas', nombre: 'Yeti joven', rol: 'warrior', rolTxt: 'melee', nivel: 1, atrib: [9, 10, 5, 7, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Puños helados', tipoDado: 8, peso: 1, efectosGolpe: [{nombre: 'Derribar', caras: 6, exitos: 3, dado: '', detalle: '50 % de derribar al golpeado (cae al suelo).'}],
      detalle: 'Tipo 8 · 1 dado · Derribar 50 % (4–6 en d6)'},
    armadura: {nombre: 'Pelaje de las cumbres', mods: [{stat: 'def', val: 4}, {stat: 'tipo1', val: 1}, {stat: 'reshielo', val: 1}],
      detalle: 'Defensa +4 · Res. crítico Tipo 4 +1 · Res. hielo +1.'},
    pasivas: [['Corpachón', 'Robustez'], 'Estela helada'], habilidades: ['Golpearse el pecho', 'Avalancha'],
    trofeo: {nombre: 'Garra helada de yeti'},
    estrategia: 'Warrior. Se golpea el pecho para avisar a quién va a aplastar, y cuando lo rodean hace caer la nieve y deja a todos en el piso sobre el hielo. Su punto débil: es lento, y la magia.'});

  // 🪨 Roca viva (dueño, 2026-12-15): tanque; «Rodar al frente y desprendimiento»; la pasiva, «definitivamente cuerpo de piedra»; «le bajaría 2 puntos
  // de constitución, le subiría 2 puntos de agilidad» (con 4 de Agilidad y un arma Tipo 10 no llegaba nunca a atacar).
  bestia({linea: 'B-MON-T3', zona: 'montañas', nombre: 'Roca viva', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [11, 6, 6, 7, 3], tipo: 'constructo',   // Con Fue Agi Des Esp
    arma: {nombre: 'Puño de piedra', tipoDado: 10, peso: 1, mods: [{stat: 'pdgcontra', val: 3}], detalle: 'Tipo 10 · 1 dado · +3 PdG al contraatacar'},
    armadura: {nombre: 'Corteza de roca', mods: [{stat: 'def', val: 5}, {stat: 'armadmg', val: 1}, {stat: 'resmg', val: 1}, {stat: 'tipo1', val: 2}],
      detalle: 'Defensa +5 · Defensa especial +1 · Res.Esp +1 · Res. crítico Tipo 4 +2.'},
    pasivas: ['Cuerpo de piedra'], habilidades: ['Rodar al frente', 'Desprendimiento'],
    trofeo: {nombre: 'Trozo de roca viva'},
    estrategia: 'Tanque. Rueda delante del que van a golpear y se come el golpe; al que se le pega, le caen piedras encima. Su punto débil: los martillos y mazas, y el ácido.'});

  // 🐂 Toro de las cumbres (dueño, 2026-12-15; en el boceto, «Yak lanudo»: «vamos con toro de las cumbres… el resto está ok»)
  bestia({linea: 'B-MON-T4', zona: 'montañas', nombre: 'Toro de las cumbres', rol: 'tanque', rolTxt: 'tanque', nivel: 1, atrib: [11, 8, 6, 6, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Cuernos anchos', tipoDado: 8, peso: 1, fijo: 1, efectosGolpe: [{nombre: 'Derribar', caras: 3, exitos: 1, dado: '', detalle: '33 % de derribar al golpeado (cae al suelo).'}],
      detalle: 'Tipo 8 · 1 dado + 1 · Derribar 33 % (3 en d3)'},   // (dueño, 2026-12-15: como el Mazo de carnicero de su vara, pero Derribar)
    armadura: {nombre: 'Lana espesa', mods: [{stat: 'def', val: 4}, {stat: 'armadmg', val: 1}, {stat: 'tipo1', val: 1}, {stat: 'reshielo', val: 1}],
      detalle: 'Defensa +4 · Defensa especial +1 · Res. crítico Tipo 4 +1 · Res. hielo +1.'},
    pasivas: [['Pellejo grueso', 'Cuero duro']], habilidades: ['Estampida', 'Pisar la pata'],
    trofeo: {nombre: 'Mechón de lana de las cumbres'},
    estrategia: 'Tanque. Atropella al que se adelanta y le corta el turno; al que intenta escaparse le pisa la pata y lo deja rengo. Su punto débil: es lento, y la magia y el fuego le entran de lleno.'});

  // 🐆 Leopardo de las nieves (dueño, 2026-12-15: «caída desde la roca y zarpa a la garganta; también paso ligero… el gato está bien»).
  // Desde acá las pasivas van con su nombre del pool («los jugadores no ven las pasivas de los creeps»).
  bestia({linea: 'B-MON-H2', zona: 'montañas', nombre: 'Leopardo de las nieves', rol: 'hibrido', rolTxt: 'melee', nivel: 1, atrib: [8, 8, 8, 7, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Garras de las nieves', tipoDado: 6, peso: 1, fijo: 1, efectosGolpe: [{nombre: 'Sangrado', caras: 6, exitos: 3, dado: '', detalle: '50 % de dejar Sangrado 2 turnos (con crítico, permanente).'}],
      detalle: 'Tipo 6 · 1 dado + 1 · Sangrado 50 % (4–6 en d6)'},   // (dueño, 2026-12-15: como el Hacha de vikingo de su vara, pero Sangrado)
    armadura: {nombre: 'Pelaje de las nieves', mods: [{stat: 'def', val: 3}, {stat: 'eva', val: 1}, {stat: 'tipo1', val: 1}, {stat: 'reshielo', val: 1}],
      detalle: 'Defensa +3 · Evasión +1 · Res. crítico Tipo 4 +1 · Res. hielo +1.'},
    pasivas: ['Paso ligero', 'Estela helada'], habilidades: ['Caída desde la roca', 'Zarpa a la garganta'],
    trofeo: {nombre: 'Piel de leopardo de las nieves'},
    estrategia: 'Híbrido. Cae desde las rocas sobre el que quedó solo o atrás, le abre la garganta y se va saltando. Su punto débil: tiene poca vida y, si lo rodean, no aguanta.'});

  // 🐐 Cabra montés (dueño, 2026-12-15: «la cabra así está bien»): la liviana acróbata; reemplaza a la vieja de nivel 1.
  bestia({linea: 'B-MON-L8', zona: 'montañas', nombre: 'Cabra montés', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [7, 6, 10, 8, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Cuernos cortos', tipoDado: 4, peso: 1, fijo: 1, detalle: 'Tipo 4 · 1 dado + 1'},   // (como el Sable del tahúr de su vara: +1, sin efecto)
    armadura: {nombre: 'Pelaje corto de montaña', mods: [{stat: 'def', val: 2}, {stat: 'eva', val: 1}, {stat: 'reshielo', val: 1}],
      detalle: 'Defensa +2 · Evasión +1 · Res. hielo +1.'},
    pasivas: ['Escurridizo'], habilidades: ['Carrera de ladera', 'Topetazo de costado'],
    trofeo: {nombre: 'Cuerno de cabra montés'},
    estrategia: 'Liviano. Baja la ladera a la carrera atravesando a los de adelante, topa de costado al que se descuida y, si le pegan, se escurre. Su punto débil: poca vida y poca Defensa; un golpe que entra le duele.'});

  // 🦡 Tejón de las cumbres (dueño, 2026-12-15; en el boceto, «Glotón»: «vamos a ponerle tejón de las cumbres… el resto está bien»).
  bestia({linea: 'B-MON-L7', zona: 'montañas', nombre: 'Tejón de las cumbres', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [8, 6, 9, 8, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Dientes y garras', tipoDado: 4, peso: 1, efectosGolpe: [{nombre: 'Sangrado', caras: 6, exitos: 3, dado: '', detalle: '50 % de dejar Sangrado 2 turnos (con crítico, permanente).'}],
      detalle: 'Tipo 4 · 1 dado · Sangrado 50 % (4–6 en d6)'},   // (como el Facón de paisano de su vara)
    armadura: {nombre: 'Pelaje oscuro y duro', mods: [{stat: 'def', val: 2}, {stat: 'eva', val: 1}], detalle: 'Defensa +2 · Evasión +1.'},
    pasivas: ['Ensañamiento'], habilidades: ['Morder la herida', 'Oler la sangre'],
    trofeo: {nombre: 'Garra de tejón de las cumbres'},
    estrategia: 'Liviano. Va por el que ya está golpeado: lo hace sangrar, se ensaña con el que está mal y lo remata. Su punto débil: poca vida; si lo encaran entre varios, no aguanta.'});

  // 🐾 Hurón de la montaña (dueño, 2026-12-15; en el boceto, «Armiño de las nieves»: «armiño es una palabra que acá no usamos… así está bien,
  // ponele de la montaña»): el liviano asesino; Excavar (la del Topo) y Mordida al tendón (Ojo de asesino); Ojo crítico.
  bestia({linea: 'B-MON-L3', zona: 'montañas', nombre: 'Hurón de la montaña', rol: 'liviano', rolTxt: 'asalto', nivel: 1, atrib: [7, 5, 9, 10, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Dientes finos', tipoDado: 4, peso: 1, fijo: 1, mods: [{stat: 'crit', val: 1}], detalle: 'Tipo 4 · 1 dado + 1 · Crítico frecuente +1'},   // (como el Punzón de hielo de su vara)
    armadura: {nombre: 'Pelaje de invierno', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}, {stat: 'sigilo', val: 1}], detalle: 'Defensa +2 · Defensa especial +1 · Sigilo +1.'},
    pasivas: ['Ojo crítico'], habilidades: ['Excavar', 'Golpe subterráneo', 'Mordida al tendón'],   // (dueño, 2026-12-15: «en el excavar del hurón le vamos a poner el que tiene un bono al salir»)
    trofeo: {nombre: 'Cola de hurón'},
    estrategia: 'Liviano asesino. Se mete bajo tierra, sale al lado del que está más débil y le muerde el tendón buscando el crítico. Su punto débil: muy poca vida; si lo pescan arriba, cae rápido.'});

  // 🦔 Puercoespín de las rocas (dueño, 2026-12-15: «va así todo como me decís»): el de rango que frena y clava (vara R3 Trabador), sin ser un pájaro.
  bestia({linea: 'B-MON-R3', zona: 'montañas', nombre: 'Puercoespín de las rocas', rol: 'rango', rolTxt: 'rango', nivel: 1, atrib: [8, 6, 6, 11, 2],   // Con Fue Agi Des Esp
    arma: {nombre: 'Púas lanzadas', tipoDado: 4, peso: 1, fijo: 2, distancia: true,
      efectosGolpe: [{nombre: 'Sangrado', caras: 6, exitos: 3, dado: '', detalle: '50 % de dejar Sangrado 2 turnos (con crítico, permanente).'}],
      detalle: 'Tipo 4 · a distancia · 1 dado + 2 · Sangrado 50 % (como la Ballesta del baqueano del Trabador, sin recarga ni Perfora)'},
    armadura: {nombre: 'Pelaje de púas', mods: [{stat: 'def', val: 3}, {stat: 'tipo1', val: 1}], detalle: 'Defensa +3 · Res. crítico Tipo 4 +1.'},
    pasivas: ['Púas'], habilidades: ['Púa en la pata', 'Sacudón de púas'],
    trofeo: {nombre: 'Puñado de púas'},
    estrategia: 'Rango. Se queda quieto entre las rocas y deja rengo al que se acerca; al que llega igual, lo recibe con el Sacudón, y el que le pega se pincha. Su punto débil: lo que lo ataca de lejos (otro de rango o la magia) no se pincha.'});

  // 🪶 Arpía arquera (dueño, 2026-12-15: «va así»): la de rango con arco (vara R2 Hostigador a distancia); la primera arpía (después, la de tormenta).
  bestia({linea: 'B-MON-R2', zona: 'montañas', nombre: 'Arpía arquera', rol: 'rango', rolTxt: 'rango', nivel: 1, atrib: [7, 5, 9, 10, 2],   // Con Fue Agi Des Esp
    arma: {catalogo: 'Arco de tiro ligero'},
    armadura: {nombre: 'Plumaje de arpía', mods: [{stat: 'def', val: 2}, {stat: 'eva', val: 1}], detalle: 'Defensa +2 · Evasión +1.'},
    pasivas: ['Vuela', 'Puntería'], habilidades: ['Tiro certero', 'Chillido de arpía'],
    trofeo: {nombre: 'Pluma de arpía'},
    estrategia: 'Rango. Vuela lejos y le busca el hueco de la armadura al más acorazado con el Tiro certero; si la alcanzan, chilla, los asusta y se aleja volando. Su punto débil: poca vida y, por volar, los disparos le entran más fácil.'});

  // 🦊 Zorro de escarcha (dueño, 2026-12-15: «va así, programalo»): el mago de las Montañas (vara M2 Mago de escarcha: «no quema: frena»). Su arma natural
  // es la Varita de la ventisca adaptada (flor de ventisca y suelo congelado); el pelaje, el escudo y la capa del mago (Def +2, Def.Esp +1, Res.Esp +1, Res. hielo +2).
  bestia({linea: 'B-MON-M2', zona: 'montañas', nombre: 'Zorro de escarcha', rol: 'mago', rolTxt: 'mágico', nivel: 1, atrib: [8, 2, 5, 6, 12],   // Con Fue Agi Des Esp
    arma: {nombre: 'Aliento de escarcha', especialDe: 'Varita de la ventisca', peso: 1,
      detalle: 'La Varita de la ventisca, natural: flor de ventisca, 2d4 de hielo a cada uno (dodge roll) y el suelo congelado 1 turno. Con SP.'},
    armadura: {nombre: 'Pelaje blanco de invierno', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}, {stat: 'resmg', val: 1}, {stat: 'reshielo', val: 2}],
      detalle: 'Defensa +2 · Defensa especial +1 · Res. especial +1 · Res. hielo +2.'},
    estados: [{nombre: 'Débil al fuego', polaridad: 'otro', permanente: true, turnos: 0, activo: true, stacks: 1, natural: true, debilElem: 'fuego',
      detalle: 'Es de la nieve: el fuego le hace el doble de daño. ⚙ Automatizado.'}],
    pasivas: ['Potencia especial', 'Estela helada'], habilidades: ['Aliento helado', 'Prisión de hielo'],
    trofeo: {nombre: 'Cola de zorro blanco'},
    estrategia: 'Mago de control. Encierra en hielo al que viene, congela el piso con su aliento y les tira el cono a los que se juntan. Su punto débil: el fuego y la poca Defensa.'});

  // 🌩 Arpía de tormenta (dueño, 2026-12-15: «de habilidades me gusta aletazo de vendaval y centella de tormenta… De pasiva, potencia especial»; «sí, va así,
  // programala con Llamar al rayo»): el mago del rayo de las Montañas (vara M3 Mago del rayo). Su arma natural es la Varita de chispa eléctrica adaptada,
  // con 1d4 (salta, 20 % de Parálisis en cada uno); el plumaje, el escudo, el chaleco y el anillo del mago (Def +3, Def.Esp +1, Res. eléctrica +2).
  // La Centella de tormenta es la Centella (50 % de Parálisis solo al primero); el Aletazo de vendaval y Llamar al rayo, nuevas en el pool.
  bestia({linea: 'B-MON-M3', zona: 'montañas', nombre: 'Arpía de tormenta', rol: 'mago', rolTxt: 'mágico', nivel: 1, atrib: [8, 2, 5, 6, 12],   // Con Fue Agi Des Esp
    arma: {nombre: 'Chispa de tormenta', especialDe: 'Varita de chispa eléctrica', peso: 1, especialAjuste: e => { e.dano = '1d4'; },
      detalle: 'La Varita de chispa eléctrica, natural: 1d4 eléctrico directo que salta al más cercano (la mitad cada vez), 20 % de Parálisis a cada uno. Con SP.'},
    armadura: {nombre: 'Plumaje de tormenta', mods: [{stat: 'def', val: 3}, {stat: 'armadmg', val: 1}, {stat: 'resrayo', val: 2}],
      detalle: 'Defensa +3 · Defensa especial +1 · Res. eléctrica +2.'},
    pasivas: ['Vuela', 'Potencia especial'], habilidades: [['Centella de tormenta', 'Centella'], 'Aletazo de vendaval', 'Llamar al rayo'],
    trofeo: {nombre: 'Pluma de tormenta'},
    estrategia: 'Mago. Se queda volando lejos: llama al rayo donde se juntan, abre con la Centella que salta de uno a otro y, al que se le acerca, se lo saca de encima con el Aletazo. Su punto débil: poca vida y, por volar, los disparos le entran más fácil.'});

  // 🐿 Marmota centinela (dueño, 2026-12-15: «vamos con silbido de alerta y centinela… chillido de ánimo… marcar el ritmo… el mordisco, sí»; «+1 a
  // crítico frecuente»; Fuerza y Agilidad −1, Especial +2). Vara S2 Abanderado; el Rango de las habilidades es la Destreza, como siempre.
  bestia({linea: 'B-MON-S2', zona: 'montañas', nombre: 'Marmota centinela', rol: 'support', rolTxt: 'apoyo', nivel: 1, atrib: [9, 5, 7, 7, 5],   // Con Fue Agi Des Esp
    arma: {nombre: 'Incisivos', tipoDado: 4, peso: 1, fijo: 1, mods: [{stat: 'crit', val: 1}], detalle: 'Tipo 4 · 1 dado + 1 · Crítico frecuente +1'},   // (como la Lanza corta de su vara, sin Alcance)
    armadura: {nombre: 'Pelaje de marmota', mods: [{stat: 'def', val: 3}, {stat: 'armadmg', val: 1}], detalle: 'Defensa +3 · Defensa especial +1.'},
    pasivas: ['Marcar el ritmo'], habilidades: [['Silbido de alerta', 'Arrojo'], ['Chillido de ánimo', 'Potencia']],
    trofeo: {nombre: 'Pelaje de marmota'},
    estrategia: 'Support. Se queda atrás, parada sobre una roca: con el Silbido de alerta protege al que va adelante y lo hace actuar antes, y con el Chillido de ánimo le afina la próxima tirada. Marca el ritmo del que tiene al lado. Su punto débil: muerde poco y, si la agarran sola, no aguanta.'});

  // 🦙 Guanaco escupidor (dueño, 2026-12-17: «que el escupitajo tenga un 50 % de veneno 2… el daño es tóxico… de pasiva, +1 a la probabilidad de golpe
  // especial»): el debuffer de las Montañas (vara D2 Tóxico). Su arma natural es la Varita de la ponzoña adaptada: contra la Evasión (se esquiva), 1d4
  // tóxico directo y 50 % de Veneno 2. Escupitajo a los ojos (Cegar, tóxico) y Escupitajo ácido (Corroer). Pasiva: Puntería arcana.
  bestia({linea: 'B-MON-D2', zona: 'montañas', nombre: 'Guanaco escupidor', rol: 'debuffer', rolTxt: 'debuffer', nivel: 1, atrib: [8, 2, 6, 5, 12],   // Con Fue Agi Des Esp
    arma: {nombre: 'Escupitajo de guanaco', especialDe: 'Varita de la ponzoña', peso: 1,
      especialAjuste: e => { e.dano = '1d4'; e.duelo.contra = ['eva']; e.duelo.tipoDano = 'toxico';
        e.duelo.efectos = [{nombre: 'Veneno', caras: 6, exitos: 3, stacks: 2, detalle: '50 % de dejar Veneno 2 (4–6 en d6).'}]; },
      detalle: 'Un escupitajo, natural (sin daño físico): su PdG especial contra la Evasión; si pega, 1d4 de daño tóxico directo y 50 % de Veneno 2.'},
    armadura: {nombre: 'Lana de guanaco', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}, {stat: 'restoxico', val: 2}],
      detalle: 'Defensa +2 · Defensa especial +1 · Res. tóxico +2.'},
    pasivas: ['Puntería arcana'], habilidades: ['Escupitajo a los ojos', 'Escupitajo ácido'],
    trofeo: {nombre: 'Lana de guanaco'},
    estrategia: 'Debuffer. Se queda a distancia: envenena con el escupitajo, ciega al que viene encima y le rompe la armadura al más acorazado con el ácido. Su punto débil: poca vida y poca Defensa; si lo alcanzan cuerpo a cuerpo, no aguanta.'});

  // 💀 Cóndor maldito (dueño, 2026-12-17: «nombre de cóndor maldito… la categoría de no muerto… robar el aliento y sanguijuela… como pasiva, huele la
  // muerte»): el segundo debuffer de las Montañas (vara D3 Ladrón de fuerzas). No muerto (criatura oscura). Vuela, por ser ave (rasgo de familia).
  bestia({linea: 'B-MON-D3', zona: 'montañas', nombre: 'Cóndor maldito', rol: 'debuffer', rolTxt: 'debuffer', tipo: 'no-muerto', nivel: 1, atrib: [8, 2, 7, 4, 12],   // Con Fue Agi Des Esp
    arma: {nombre: 'Pico carroñero', tipoDado: 4, peso: 1, efectosGolpe: [{nombre: 'Sangrado', caras: 6, exitos: 3, dado: '', detalle: '50 % de dejar Sangrado 2 turnos (con crítico, permanente).'}],
      detalle: 'Tipo 4 · 1 dado · Sangrado 50 % (4–6 en d6)'},
    armadura: {nombre: 'Plumaje negro', mods: [{stat: 'def', val: 2}, {stat: 'armadmg', val: 1}, {stat: 'pdgmg', val: 1}], detalle: 'Defensa +2 · Defensa especial +1 · PdG especial +1.'},
    pasivas: ['Vuela', 'Huele la muerte'], habilidades: ['Robar el aliento', 'Sanguijuela'],
    trofeo: {nombre: 'Pluma de cóndor maldito'},
    estrategia: 'Debuffer. Vuela en círculos sobre el más débil: le roba el aliento para que no pueda hacer nada, le pega una sanguijuela y, cuando ya está por caer, no le erra. Su punto débil: poca vida y, por volar, los disparos le entran más fácil; la luz le hace más daño.'});

  if(faltan.length) console.warn('Creeps esenciales: no se encontró', faltan.join(', '));
  window.CREEPS_ESENCIALES_FALTAN = faltan;
})();
