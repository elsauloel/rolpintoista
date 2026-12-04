/* =========================================================
   ORDEN DE TURNOS — mover a alguien en la iniciativa (2026-11-05, dueño: el Toque de carga y el Cambio de guardia del Support, las pasivas
   Marcar el ritmo y Sed de sangre, y la Mufa del Debuffer). Funciones puras: reciben el estado del orden y devuelven el nuevo, sin Firebase.
   Lo usa el mapa (vtt-hexgrid/js/102-orden-turnos.js) y lo prueban las pruebas del motor (comun/pruebas.html).

   Reglas (aprobadas por el dueño):
   - Nadie juega dos veces en la misma ronda: subir a alguien que ya jugó no lo hace jugar de nuevo (sigue contando como que jugó), y bajar a
     alguien que ya jugó por debajo del que tiene el turno lo deja anotado como que ya jugó. Nadie pasa por encima del que tiene el turno.
   - Subir y bajar se cancelan entre sí: los movimientos del mismo momento se suman por personaje (un +1 y un −1 dan 0).
   - Como mucho UN efecto de estos por personaje y por ronda (`usados`).

   Estado: {orden: [id…], turno: índice del que juega (−1 = nadie: el arranque de la ronda), actuaron: [id…]}.
   ========================================================= */
const OrdenTurnos = (() => {
  const num = v => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
  const copia = st => ({orden: (st.orden || []).slice(), turno: Math.round(num(st.turno)), actuaron: [...new Set(st.actuaron || [])]});
  // ¿Ya jugó esta ronda? (está antes del que tiene el turno, o figura en `actuaron`)
  const yaJugo = (st, id) => { const i = (st.orden || []).indexOf(id); return (i >= 0 && st.turno >= 0 && i < st.turno) || (st.actuaron || []).includes(id); };
  // Los movimientos del mismo momento, sumados por personaje: [{id, delta}] → [{id, delta}] (sin los que dan 0; en el orden en que aparecieron).
  function neto(movs){
    const m = new Map();
    for(const x of movs || []){ if(!x || !x.id) continue; m.set(x.id, (m.get(x.id) || 0) + Math.round(num(x.delta))); }
    return [...m.entries()].filter(([, d]) => d !== 0).map(([id, delta]) => ({id, delta}));
  }
  // Mueve a `id` `delta` lugares (positivo = sube). → {st, cambio: {id, desde, hasta} | null, nota}
  function mover(st0, id, delta){
    const st = copia(st0), d = Math.round(num(delta));
    const i = st.orden.indexOf(id);
    if(i < 0) return {st, cambio: null, nota: 'no está en el orden de turnos'};
    if(!d) return {st, cambio: null, nota: 'no se mueve'};
    if(i === st.turno) return {st, cambio: null, nota: 'es su turno: no se mueve'};
    const activo = st.turno >= 0 ? st.orden[st.turno] : null;
    let j;
    if(d > 0){
      const piso = st.turno >= 0 && i > st.turno ? st.turno + 1 : 0;   // no pasa por encima del que tiene el turno
      j = Math.max(i - d, piso);
      if(j >= i) return {st, cambio: null, nota: i === 0 ? 'ya es el primero' : 'ya es el siguiente en jugar: no sube más'};
    }else{
      j = Math.min(i - d, st.orden.length - 1);
      if(j <= i) return {st, cambio: null, nota: 'ya es el último: no baja más'};
    }
    const [x] = st.orden.splice(i, 1); st.orden.splice(j, 0, x);
    if(activo) st.turno = st.orden.indexOf(activo);
    if(i < num(st0.turno) && j > st.turno && st.turno >= 0 && !st.actuaron.includes(id)) st.actuaron.push(id);   // ya jugó y queda después: no le vuelve a tocar
    return {st, cambio: {id, desde: i, hasta: j}, nota: ''};
  }
  // Varios movimientos juntos (el arranque de la ronda, o uno suelto): se cancelan entre sí, uno por personaje y por ronda.
  // `usados` = los que ya tuvieron su efecto esta ronda. → {st, cambios, saltados: [{id, motivo}], usados}
  function aplicar(st0, movs, usados){
    let st = copia(st0);
    const ya = new Set(usados || []), cambios = [], saltados = [];
    for(const m of neto(movs)){
      if(ya.has(m.id)){ saltados.push({id: m.id, motivo: 'ya tuvo su efecto de orden esta ronda'}); continue; }
      const r = mover(st, m.id, m.delta);
      st = r.st;
      if(r.cambio){ cambios.push({...r.cambio, delta: m.delta}); ya.add(m.id); }
      else saltados.push({id: m.id, motivo: r.nota});
    }
    return {st, cambios, saltados, usados: [...ya]};
  }
  // Intercambia los lugares de `a` y `b` (el Cambio de guardia). Cuenta como su efecto de la ronda para los dos.
  function intercambiar(st0, a, b, usados){
    const st = copia(st0), ya = new Set(usados || []);
    const i = st.orden.indexOf(a), j = st.orden.indexOf(b);
    if(i < 0 || j < 0 || a === b) return {st, cambio: null, nota: 'tienen que ser dos del orden de turnos', usados: [...ya]};
    if(ya.has(a) || ya.has(b)) return {st, cambio: null, nota: 'uno de los dos ya tuvo su efecto de orden esta ronda', usados: [...ya]};
    if(i === st.turno || j === st.turno) return {st, cambio: null, nota: 'uno de los dos tiene el turno', usados: [...ya]};
    const activo = st.turno >= 0 ? st.orden[st.turno] : null;
    st.orden[i] = b; st.orden[j] = a;
    if(activo) st.turno = st.orden.indexOf(activo);
    ya.add(a); ya.add(b);
    return {st, cambio: {a, b, desdeA: i, desdeB: j}, nota: '', usados: [...ya]};
  }
  // 🎺 Toque de carga: 3 SP la primera vez en el combate y +2 por cada vez que se vuelve a usar (3, 5, 7…). `usos` = las veces que ya lo usó.
  const costoToque = usos => 3 + 2 * Math.max(0, Math.round(num(usos)));
  /* ▶ Iniciar combate (dueño, 2026-11-20: «se tira iniciativa y al apretar Ordenar al GM le aparezca un botón ahí en el menú de iniciativa que diga
     Iniciar combate, y ahí se inicia con el primer turno del primero de la lista con sus regeneraciones pertinentes, recarga de nitros, etc.»).
     El orden de turnos (`ini` = el documento de la iniciativa) lleva dos marcas: `porIniciar` (se apretó Ordenar y el combate todavía no empezó: se
     ofrece el botón) e `iniciado` (ya se apretó «▶ Iniciar combate»: no se vuelve a ofrecer). Las dos se van al Limpiar y cuando el mapa vuelve a
     narrativo (el combate terminó); «Traer tokens» las conserva (sumar a alguien a mitad de combate no lo vuelve a ofrecer).
     · enCurso: ya se inició, o es un combate de antes de este botón (sin la marca `iniciado`, ni sí ni no) que ya está andando (alguien jugó, hay
       un turno libre o uno repetido). Con `iniciado: false` (se ordenó, se limpió o el mapa volvió a narrativo) o con el mapa en
       narrativo (`modo`), no está en curso.
     · marcasAlOrdenar: lo que se guarda al apretar Ordenar ({} si el combate ya está en curso: reordenar a mitad de combate no lo ofrece de nuevo).
     · porIniciar: ¿se muestra el botón? · primero(orden, fuera): el índice del primero que puede jugar (saltea a los caídos; si cayeron todos, 0). */
  const enCurso = (ini, modo) => !!ini && (ini.iniciado === true || (ini.iniciado !== false && modo !== 'narrativo' && ((Array.isArray(ini.actuaron) && ini.actuaron.length > 0) || !!ini.libre || !!ini.repite)));
  const marcasAlOrdenar = (ini, modo) => enCurso(ini, modo) ? {} : {porIniciar: true, iniciado: false};
  const porIniciar = ini => !!ini && ini.porIniciar === true && ini.iniciado !== true && Array.isArray(ini.orden) && ini.orden.length > 0;
  function primero(orden, fuera){
    const l = Array.isArray(orden) ? orden : [];
    for(let k = 0; k < l.length; k++) if(!(fuera && fuera(l[k] && l[k].id !== undefined ? l[k].id : l[k]))) return k;
    return 0;
  }
  const SIN_INICIAR = {iniciado: false, porIniciar: false};
  /* ⏭ Pasar de ronda (dueño, 2026-11-21): los que todavía no jugaron en esta ronda, después del que tiene el turno (en un turno libre, después de quien
     lo tenía), sin los que ya jugaron (`actuaron`) ni los caídos (`fuera(id)`). → [{id, …}] (las filas del orden). */
  function pendientesRonda(ini, fuera){
    const orden = ini && Array.isArray(ini.orden) ? ini.orden : [];
    if(!orden.length) return [];
    const lib = ini.libre, k = lib ? orden.findIndex(x => x && x.id === lib.vuelve) : Math.round(num(ini.turno));
    const base = k >= 0 ? k : Math.round(num(ini.turno));
    const ya = new Set(Array.isArray(ini.actuaron) ? ini.actuaron : []);
    if(orden[base]) ya.add(orden[base].id);
    return orden.slice(base + 1).filter(x => x && !ya.has(x.id) && !(fuera && fuera(x.id)));
  }
  /* 🎲 ¿Este token ocupa lugar en la iniciativa? (2026-11-23, dueño: «acabo de probar "tirar iniciativa" y metió al tótem y al estandarte. No
     deberían ir»). LA regla de todos los caminos automáticos del orden de turnos (Traer tokens, 🎲 Tirar iniciativa de los creeps, Ordenar,
     ▶ Siguiente, las invocaciones y los refuerzos que entran solos). `t` = el token; `pub` = lo público de su ficha o de su creep (el vínculo).
     1. Si el token lo dice (`t.iniciativa` true / false), manda eso: es el campo que va a llevar el token suelto paso a paso («¿Ocupa lugar en
        la iniciativa? Sí / No», en cola) y la forma de que el GM sume a mano algo que la regla deja afuera.
     2. Un objeto inerte no: el Estandarte de guerra y el Tótem de silencio (un creep cuyo público trae `estandarteRadio`, vtt-hexgrid/js/73).
     3. Una trampa no (hoy las trampas son elementos, no tokens: queda por las dudas).
     4. Todo lo demás sí: personajes, invocaciones, creeps y tokens sueltos (P291). */
  function ocupaLugar(t, pub){
    if(!t) return false;
    if(t.iniciativa === true || t.iniciativa === false) return t.iniciativa;
    if(t.trampa) return false;
    if(t.tipo === 'creep' && pub && Math.round(num(pub.estandarteRadio)) > 0) return false;
    return true;
  }
  /* 🐝 Alguien que entra al orden a mitad de combate con su tirada (2026-11-23, dueño, P275: «al realizar una invocación, esta venga acompañada de
     una tirada de iniciativa y que automáticamente al invocarse se ubique en el orden de turnos de acuerdo a su tirada»). Función pura.
     `ini` = el documento de la iniciativa ({orden: [{id, valor, oculto?}], turno, actuaron, libre?}); `fila` = {id, valor}; `o.enCurso` = el combate
     ya empezó (OrdenTurnos.enCurso); `o.alFinal` = sin tirada: al final, como antes (valor 0).
     · Va justo antes del primero que sacó MENOS; con el mismo número, después de los que ya estaban (como Ordenar: los empates quedan en el orden
       previo; P303).
     · El turno sigue con quien lo tenía (por id; en un turno libre, también).
     · Si el combate está en curso y su lugar ya pasó en esta ronda (queda antes de quien tiene el turno —o de quien lo tenía, en un turno libre—),
       en esta ronda juega igual, AL FINAL, y desde la próxima en su lugar (2026-11-23, dueño, P301 b; lo mismo para el ➕ a mano, P328 2). Queda
       anotado en `finRonda` (los que juegan al final de esta ronda) y en `reubicar` (al empezar la ronda siguiente va a su lugar por su número,
       OrdenTurnos.reubicarAlEmpezar, como el sobrepeso). Si entran varios así en la misma ronda, al final juegan por su tirada (el más alto
       primero; con el mismo número, el que entró antes; P349). Los demás que entran no se meten entre ellos: van antes de esa cola del final.
     → {orden, turno, actuaron, lugar (índice donde quedó), yaPaso, finRonda, reubicar} o null si ya estaba. */
  function entrarConTirada(ini, fila, o){
    o = o || {};
    const orden0 = ini && Array.isArray(ini.orden) ? ini.orden : [];
    if(!fila || !fila.id || orden0.some(x => x && x.id === fila.id)) return null;
    const turno0 = Math.round(num(ini.turno)), v = num(fila.valor);
    const activo = orden0[turno0] ? orden0[turno0].id : null;
    const base = ini.libre && ini.libre.vuelve ? ini.libre.vuelve : activo;
    const kBase = orden0.findIndex(x => x && x.id === base);
    // La cola del final: el último tramo del orden con los que ya entraron así en esta ronda (`ini.finRonda`).
    const fin0 = (Array.isArray(ini.finRonda) ? ini.finRonda : []).map(String).filter(id => orden0.some(x => x && x.id === id));
    let cola = orden0.length;
    while(cola > 0 && orden0[cola - 1] && fin0.includes(orden0[cola - 1].id)) cola--;
    let k = o.alFinal ? orden0.length : orden0.slice(0, cola).findIndex(x => x && num(x.valor) < v);
    if(k < 0) k = cola;
    const yaPaso = !o.alFinal && !!o.enCurso && kBase >= 0 && k <= kBase;
    if(yaPaso){   // P301 b: al final de esta ronda, entre los que entraron así por su tirada; nunca antes de quien tiene el turno
      const j = orden0.slice(cola).findIndex(x => x && num(x.valor) < v);
      k = Math.max(j < 0 ? orden0.length : cola + j, kBase + 1);
    }
    const orden = orden0.slice();
    orden.splice(k, 0, {id: fila.id, valor: o.alFinal ? 0 : v});
    const turno = activo ? Math.max(0, orden.findIndex(x => x && x.id === activo)) : turno0;
    const actuaron = [...new Set(Array.isArray(ini.actuaron) ? ini.actuaron : [])];
    const finRonda = yaPaso ? [...fin0, fila.id] : fin0;
    const reubicar = [...new Set([...(Array.isArray(ini.reubicar) ? ini.reubicar.map(String) : []), ...(yaPaso ? [fila.id] : [])])];
    return {orden, turno, actuaron, lugar: k, yaPaso, finRonda, reubicar};
  }
  /* ⚖ Le cambió el número a alguien que ya está en el orden (2026-11-23, dueño, P312 y P313: el sobrepeso resta a la Iniciativa; «si en medio del
     combate cambia el número… el número se ajusta en el momento; el orden, en la ronda siguiente»). Función pura: cambia solo el número (y los campos
     de `fila`, como el sobrepeso restado), sin mover a nadie: nadie repite ni pierde turno. `cambiaLugar` = por su número le tocaría otro lugar
     (se acomoda al empezar la ronda siguiente con reubicarAlEmpezar, si el combate está en curso; si no, lo hace Ordenar).
     → {orden, cambiaLugar} o null si no está. */
  function cambiarValor(ini, id, valor, fila){
    const orden0 = ini && Array.isArray(ini.orden) ? ini.orden : [];
    const i = orden0.findIndex(x => x && x.id === id);
    if(i < 0) return null;
    const orden = orden0.map((x, k) => k === i ? {...x, ...(fila || {}), valor: num(valor)} : x);
    const k = reubicarAlEmpezar(orden, [id]).findIndex(x => x && x.id === id);
    return {orden, cambiaLugar: k !== i};
  }
  // Al empezar una ronda: los que cambiaron de número (`ids`) van al lugar que les toca por su número, de a uno: antes del primero que tiene MENOS
  // (empates: después de los que ya estaban). Los demás no se mueven. → la lista nueva.
  function reubicarAlEmpezar(orden, ids){
    let l = Array.isArray(orden) ? orden.slice() : [];
    for(const id of ids || []){
      const i = l.findIndex(x => x && x.id === id);
      if(i < 0) continue;
      const [fila] = l.splice(i, 1), v = num(fila.valor);
      let k = l.findIndex(x => x && num(x.valor) < v);
      if(k < 0) k = l.length;
      l.splice(k, 0, fila);
    }
    return l;
  }
  /* 😵 El Mareo de invocación: pierde SOLO su primer turno (2026-11-24, dueño, P327: «lo importante es que la primera vez que le toque actuar a una
     invocación, no puede actuar. Tan simple como eso»). Se va con lo que pase primero: al TERMINAR su primer turno propio o al EMPEZAR el turno de
     quien la invocó (así nunca pierde más de un turno: tampoco si saca más que su invocador ni con P301 b). Vale igual para los refuerzos. El estado
     lleva `hasta` = MAREO_HASTA (se ve en el globo y viaja en el resumen público) y `mareoDe` = el token de quien invocó ('' si no está en el orden).
     · esMareoHasta(e) → ¿es un mareo de los nuevos (que lo saca el mapa)? (también los del primer día, con «que empiece el próximo turno de…»)
     · mareoSeVa({yo, invocador}, {empieza, termina, enOrden(id)}) → por qué se va ahora: 'termino' (terminó su turno), 'empieza' (empieza el turno de
       quien invocó), 'fuera' (ella ya no está en el orden de turnos: su turno no va a llegar), o '' (sigue mareada). */
  const MAREO_HASTA = 'que termine su primer turno';
  const MAREO_HASTA_VIEJO = 'que empiece el próximo turno de ';
  const mareoHasta = () => MAREO_HASTA;
  const esMareoHasta = e => !!e && e.activo !== false && ('mareoDe' in e || String(e.hasta || '') === MAREO_HASTA || String(e.hasta || '').startsWith(MAREO_HASTA_VIEJO));
  function mareoSeVa(quien, o){
    quien = quien || {}; o = o || {};
    if(!quien.yo || (typeof o.enOrden === 'function' && !o.enOrden(quien.yo))) return 'fuera';
    if(o.termina && o.termina === quien.yo) return 'termino';
    if(quien.invocador && o.empieza && o.empieza === quien.invocador) return 'empieza';
    return '';
  }
  /* ➕➖ Sumar o sacar a mano un token del orden de turnos (2026-11-24, dueño, P291: «sí, quiero que lo hagas»; el menú «⋯» del token, solo el GM,
     vtt-hexgrid/js/136). Funciones puras.
     · campoAlSumar(t, pub) → true si hay que escribirle `iniciativa: true` al token para que la regla lo deje adentro (un tótem, un estandarte, un
       token suelto con «No»: si no, Ordenar o Traer tokens lo volverían a sacar y ▶ Siguiente lo saltearía); null si la regla ya lo deja adentro.
     · campoAlSacar(t) → false si el token tenía `iniciativa: true` (lo que se sumó a mano, o un suelto con «Sí»: vuelve a quedar afuera para Traer
       tokens); null si no tiene la marca (un personaje, una invocación o un creep: sale como con la ✕ de la tabla y Traer tokens lo vuelve a traer).
     · numeroAMano(texto) → el número escrito («12», «-1», «7,5» → 7.5) o null si no es un número. */
  const campoAlSumar = (t, pub) => !t ? null : ocupaLugar(t, pub) ? null : true;
  const campoAlSacar = t => t && t.iniciativa === true ? false : null;
  function numeroAMano(texto){
    const x = String(texto === undefined || texto === null ? '' : texto).trim().replace(',', '.');
    if(!/^[+-]?\d+(\.\d+)?$/.test(x)) return null;
    return Number(x);
  }
  /* ✕ Lo que el GM saca de la tabla queda afuera (2026-11-24, dueño, P328 4): `ini.sacados` = los ids que sacó a mano; «Traer tokens» no los vuelve
     a traer hasta que el GM los sume con ➕ (o se vacíe el orden: Limpiar o el fin del combate). Funciones puras.
     · sacado(ini, id) → ¿lo sacó el GM? · conSacado(ini, id) / sinSacado(ini, id) → la lista nueva. */
  const sacadosDe = ini => ini && Array.isArray(ini.sacados) ? ini.sacados.map(String) : [];
  const sacado = (ini, id) => sacadosDe(ini).includes(String(id));
  const conSacado = (ini, id) => [...new Set([...sacadosDe(ini), String(id)])].slice(-200);
  const sinSacado = (ini, id) => sacadosDe(ini).filter(x => x !== String(id));
  /* 💾 Guardar el orden de turnos sin pisar lo que cambió otra pantalla (2026-11-29, cola: «a veces, después de ▶ Iniciar combate, el combate queda
     como sin iniciar»; la misma idea que la ficha, comun/ficha-sesion.js, P370). Antes cada pantalla guardaba el documento entero con lo que tenía:
     una pantalla atrasada (una pestaña dormida, una que perdió la conexión unos segundos) que guardaba un número de su fila le devolvía al orden el
     «sin iniciar», el turno y el paso de antes. Ahora el mapa (guardarIniciativa, vtt-hexgrid/js/04) lee en una transacción lo que hay en Firebase y
     escribe la mezcla:
     - base: lo que esta pantalla había leído la última vez; mio: lo que quiere guardar; serv: lo que hay ahora en Firebase (los tres ya «serializados»:
       el mismo formato del documento, sin `actualizado` ni `ver`).
     - Cada campo que esta pantalla no tocó (igual a base) queda como está en Firebase; el que solo cambió esta pantalla, se escribe; si cambiaron los
       dos, gana esta pantalla en ESE campo (`choques`). Los objetos ({id: …}: demoras, mufas, movidos…) se mezclan clave por clave.
     - `orden` (las filas): si cambiaron las dos, fila por fila (por id): el número, `oculto` y `sobre` de cada una como arriba; las que sacó o sumó
       cualquiera de las dos, sacadas o sumadas; el orden de la lista, el de esta pantalla si lo cambió, si no el de Firebase.
     - `turno` (un número de fila) se resuelve por QUIÉN: si esta pantalla le pasó el turno a otro, lo tiene ese; si no, el que lo tiene en Firebase.
     - base null (esta pantalla todavía no había leído el orden: recién cambió de mapa): solo cuentan como suyos los campos de `claves` (los que
       pidió cambiar); lo demás, lo de Firebase.
     → {datos, choques: [campos que cambiaron las dos y quedó lo de esta pantalla]} */
  const estable = v => Array.isArray(v) ? '[' + v.map(estable).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + estable(v[k])).join(',') + '}'
    : JSON.stringify(v === undefined ? null : v);
  const igualG = (a, b) => estable(a) === estable(b);
  const esObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  function mezclarCampo(b, m, s, ruta, choques){
    if(igualG(m, b)) return s;
    if(igualG(s, b)) return m;
    if(igualG(m, s)) return m;
    if(esObj(m) && esObj(s)){
      const bb = esObj(b) ? b : {}, r = {};
      [...Object.keys(m), ...Object.keys(s).filter(k => !(k in m))].forEach(k => { const v = mezclarCampo(bb[k], m[k], s[k], ruta + '.' + k, choques); if(v !== undefined) r[k] = v; });
      return r;
    }
    choques.push(ruta);
    return m;
  }
  const filas = l => Array.isArray(l) ? l.filter(o => o && o.id !== undefined).map(o => ({...o, id: String(o.id)})) : [];
  function mezclarOrden(b, m, s, choques){
    b = filas(b); m = filas(m); s = filas(s);
    if(igualG(m, b)) return s;
    if(igualG(s, b)) return m;
    const ids = l => l.map(o => o.id), porId = l => new Map(l.map(o => [o.id, o]));
    const B = porId(b), M = porId(m), S = porId(s);
    const sacados = new Set([...ids(b).filter(id => !M.has(id)), ...ids(b).filter(id => !S.has(id))]);
    const yoOrdene = estable(ids(m)) !== estable(ids(b));
    const esqueleto = (yoOrdene ? ids(m) : ids(s)).filter(id => !sacados.has(id));
    const otra = yoOrdene ? ids(s) : ids(m);
    // Lo que sumó la otra (no estaba en la base): después de quien tenía arriba en su lista (o al principio).
    otra.forEach((id, k) => {
      if(B.has(id) || esqueleto.includes(id) || sacados.has(id)) return;
      let j = -1;
      for(let q = k - 1; q >= 0 && j < 0; q--) j = esqueleto.indexOf(otra[q]);
      esqueleto.splice(j + 1, 0, id);
    });
    return esqueleto.map(id => {
      const bo = B.get(id), mo = M.get(id), so = S.get(id);
      if(!mo || !so) return mo || so;
      const r = mezclarCampo(bo, mo, so, 'orden.' + id, choques);
      return {...r, id};
    });
  }
  const activoDe = d => { const l = d && Array.isArray(d.orden) ? d.orden : []; const k = Math.round(num(d && d.turno)); return l[k] ? String(l[k].id) : null; };
  function mezclarGuardado(base, mio, serv, o){
    mio = mio || {};
    if(!serv) return {datos: {...mio}, choques: []};
    let b = base, turnoAjeno = false;
    if(!b){   // no había leído nada: solo lo que pidió cambiar es suyo; lo demás, «no lo tocó» (base = Firebase → queda lo de Firebase)
      const claves = new Set((o && o.claves) || []), bb = {}, mm = {};
      Object.keys(serv).forEach(k => { bb[k] = serv[k]; if(!claves.has(k)) mm[k] = serv[k]; });
      claves.forEach(k => { if(k in mio) mm[k] = mio[k]; });
      if(claves.has('turno')) delete bb.turno;   // (pidió poner el turno: es suyo)
      else turnoAjeno = true;
      b = bb; mio = mm;
    }
    const choques = [];
    const datos = {};
    const claves = new Set([...Object.keys(b), ...Object.keys(mio), ...Object.keys(serv)]);
    claves.forEach(k => {
      if(k === 'turno' || k === 'orden') return;
      const v = mezclarCampo(b[k], mio[k], serv[k], k, choques);
      if(v !== undefined) datos[k] = v;
    });
    datos.orden = mezclarOrden(b.orden, mio.orden, serv.orden, choques);
    // El turno, por quién lo tiene.
    const mioCambio = !turnoAjeno && (activoDe(mio) !== activoDe(b) || (b.turno === undefined && mio.turno !== undefined));
    const quien = mioCambio ? activoDe(mio) : activoDe(serv);
    let turno = quien !== null ? datos.orden.findIndex(x => x.id === quien) : -1;
    if(turno < 0) turno = Math.round(num(mioCambio ? mio.turno : serv.turno));
    datos.turno = datos.orden.length ? Math.max(0, Math.min(datos.orden.length - 1, turno)) : 0;
    return {datos, choques};
  }
  /* 🎲 Los empates de iniciativa (dueño, 2026-12-01: «la primera regla es el que tenga más iniciativa base gana… y en el caso de que se vuelva a
     empatar tanto por número base como por tirada, ahí piedra, papel o tijera»). `orden`: ya de mayor a menor por la tirada (estable); `bases`:
     {id: Iniciativa base}. Dentro de cada grupo con la misma tirada, primero el de más base (si empatan, como estaban). → {orden, empates}: un renglón
     por cada par de vecinos empatados {a (el que queda antes), b, valor, baseA, baseB, como}: 'base' (ganó a por base), 'ppt' (también empatan en
     base y son solo dos: piedra, papel o tijera) o 'gm' (tres o más con todo igual: lo acomoda el GM). */
  function desempatar(orden, bases){
    bases = bases || {};
    const lista = Array.isArray(orden) ? orden : [], out = [], empates = [], bs = id => num(bases[id]);
    for(let i = 0; i < lista.length;){
      let j = i;
      while(j < lista.length && num(lista[j].valor) === num(lista[i].valor)) j++;
      const g = lista.slice(i, j).map((o, k) => ({o, k})).sort((x, y) => (bs(y.o.id) - bs(x.o.id)) || (x.k - y.k)).map(x => x.o);
      for(let k = 0; k + 1 < g.length; k++){
        const A = g[k], B = g[k + 1], ba = bs(A.id), bb = bs(B.id);
        const igual = g.filter(o => bs(o.id) === ba).length;
        empates.push({a: A.id, b: B.id, valor: num(A.valor), baseA: ba, baseB: bb, como: ba !== bb ? 'base' : igual === 2 ? 'ppt' : 'gm'});
      }
      out.push(...g);
      i = j;
    }
    return {orden: out, empates};
  }
  /* 👑 De quién es el turno, dicho igual en todos lados (2026-11-30, cola «Es el turno del GM», P425): la Crónica, la Mesa y la tabla de turnos.
     `turnoComo({tipo: 'creep'|'pj', conocido, ocultoGM})` → cómo se lo dice a quien NO lo ve: 'nombre' | 'gm'.
     Un creep que los jugadores ya conocen (lo vieron alguna vez: su fila no desaparece aunque se esconda) se nombra; uno que no conocen, o un token que
     el GM ocultó (o su fila 🙈), es «del GM» (sin decir si es por la niebla, por el sigilo o porque lo ocultó, ni cuál es). Un personaje escondido
     (Sigilo, invisible, en una nube) se nombra siempre: sus aliados lo ven y el GM sabe quién es (cola «👑 El GM siempre ve a los jugadores en la
     tabla de turnos», 2026-11-30, que reemplaza el «de alguien escondido» de P407 / P425; el criterio: NoVisto.identidadALaVista).
     `turnoTexto({como, nombre})` → «Es el turno de X» / «Es el turno del GM» (sin nombre: «del GM»). */
  function turnoComo(o){
    o = o || {};
    if(o.ocultoGM) return 'gm';
    if(o.tipo === 'creep') return o.conocido ? 'nombre' : 'gm';
    return 'nombre';
  }
  const TURNO_GM = 'Es el turno del GM';
  function turnoTexto(o){
    o = o || {};
    const n = String(o.nombre || '').trim();
    return o.como === 'nombre' && n ? `Es el turno de ${n}` : TURNO_GM;
  }
  /* ▶ ¿Sigue vigente un inicio de turno? (2026-11-30, cola «El "Empieza tu turno" queda abierto después de terminar el combate», P428). El cartel
     «▶ Empieza tu turno» guarda su `clave` («mapa:paso» del turno en que se abrió). Antes, sin orden de turnos se daba por vigente («no hay con qué
     comparar») y, con el orden vaciado al terminar el combate, «✔ Aplicar» le bajaba un turno a los estados igual.
     est = {modo, orden, turno, paso, libre} (el del mapa de la clave); `mapa` = el mapa al que corresponde `est` (si la clave es de otro mapa, no
     se puede juzgar: vigente). → {vigente, motivo: '' | 'fin' (el combate terminó: mapa en narrativo u orden vacío) | 'paso' (ya no es su turno)}. */
  /* 🔁 ¿Sigue en el mismo paso? (2026-11-30, cola «La línea "Empieza su turno" sale repetida»). Pasar el turno (▶ Siguiente, el fin de turno de un
     jugador, Pasar de ronda) guarda `paso + 1`; si dos pasadas arrancan desde el mismo paso (un doble clic en ▶ Siguiente, o el GM tocándolo justo cuando
     llega el «terminé mi turno» del jugador), la segunda encontraba en Firebase el mismo `paso + 1` y seguía: el turno avanzaba uno solo, pero salían dos
     veces «▶ Es el turno de X», el Mantenimiento de la ronda y la ventana «Empieza tu turno». Se guarda solo si Firebase sigue en el paso del que partió.
     serv = el orden de turnos leído de Firebase (o null); paso = el paso del que partió esta pasada. → true: se puede pasar. */
  function mismoPaso(serv, paso){
    if(!serv) return true;
    return Math.round(num(serv.paso)) === Math.round(num(paso));
  }
  const INICIO_AVISO = {fin: 'El combate ya terminó', paso: 'Ese turno ya pasó', reinicio: 'El GM reinició el combate'};   // (reinicio: ↺ de GM Tools, P428, 2026-12-03)
  function inicioVigencia(est, tokenId, clave, mapa){
    const c = String(clave || ''), k = c.lastIndexOf(':');
    const mapaC = k >= 0 ? c.slice(0, k) : '', paso = k >= 0 ? Number(c.slice(k + 1)) : NaN;
    const si = {vigente: true, motivo: ''};
    if(!est || (mapa !== undefined && mapaC && String(mapa) !== mapaC)) return si;
    const orden = Array.isArray(est.orden) ? est.orden : [];
    if(est.modo !== 'combate' || !orden.length) return {vigente: false, motivo: 'fin'};
    const no = {vigente: false, motivo: 'paso'};
    const lib = est.libre || null;
    if(!orden.some(o => o && o.id === tokenId) && !(lib && (lib.id === tokenId || lib.vuelve === tokenId))) return no;
    if(Number.isFinite(paso) && paso !== Math.round(num(est.paso))) return no;
    const activo = (orden[Math.round(num(est.turno))] || {}).id;
    return activo === tokenId || !!(lib && lib.vuelve === tokenId) ? si : no;
  }
  return {turnoComo, turnoTexto, TURNO_GM, yaJugo, neto, mover, aplicar, intercambiar, costoToque, enCurso, marcasAlOrdenar, porIniciar, primero, SIN_INICIAR, pendientesRonda, ocupaLugar, entrarConTirada, cambiarValor, reubicarAlEmpezar,
    MAREO_HASTA, mareoHasta, esMareoHasta, mareoSeVa, campoAlSumar, campoAlSacar, numeroAMano, sacado, conSacado, sinSacado, mezclarGuardado, estable, desempatar, inicioVigencia, INICIO_AVISO, mismoPaso};
})();
if(typeof window !== 'undefined') window.OrdenTurnos = OrdenTurnos;
