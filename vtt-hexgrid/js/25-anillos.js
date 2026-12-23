// js/25-anillos.js — los anillos Comunes con efecto de combate (2026-10-06, dueño). Va después del arranque: solo define funciones y un reloj.
/* Lo que pasa al empezar y al terminar un combate (el mapa pasa a modo combate / vuelve a narrativo), para lo que maneja cada pantalla (sus
   personajes; el GM, los creeps):
   · Al empezar: **Cáscara protectora** (`cascara` N: una Vida extra de N que no se recarga y dura el combate), **Cambiante** (`cambiante` N:
     se elige en un cartel Res. fuego, hielo o rayo +N) y los anillos de atributo (**Fuerza del Toro**, **Manos Ligeras**, **Clarividencia**, **Piel de
     Roble**: `impulsofue/des/esp/con`, un estado con un botón como el de la Polilla — +2 a tu última tirada de ese atributo, una vez por combate).
     Se marca `anillosDados` (en la ficha o el creep) para no repetirlo.
   · Durante: **Armadura indestructible** (`absorbearmadura`): la primera Armadura rota que le llega en el combate se absorbe (`absorbeUsada`).
   · Al terminar: se sacan esos estados (`anillo: true`) y se liberan las marcas (también la Primera sangre del duelo, js/13).
   Todo se cuenta en la Crónica. Los personajes, con `editarPersonajeMapa`; los creeps, con `modificarCreep`. */
const ANILLO_ATRIB = {impulsofue: {nombre: 'Fuerza del Toro', attr: 'fue', icono: '🐂', cat: 'anillo-comun-anillo-de-fuerza-del-toro'},
  impulsodes: {nombre: 'Manos Ligeras', attr: 'des', icono: '🪶', cat: 'anillo-comun-anillo-de-manos-ligeras'},
  impulsoesp: {nombre: 'Clarividencia', attr: 'esp', icono: '🔮', cat: 'anillo-comun-anillo-de-clarividencia'},
  impulsocon: {nombre: 'Piel de Roble', attr: 'con', icono: '🌳', cat: 'anillo-comun-anillo-de-piel-de-roble'}};
/* 💍 +2 → +4 (dueño, 2026-12-02: «quiero que sea +4, si es solo una vez por combate»). Las copias de fábrica que ya tenían los personajes (y los
   creeps) con el +2 viejo pasan solas a +4 al empezar el próximo combate; un anillo con otro número (cambiado a mano) queda como está. */
const IMPULSO_VIEJO = 2, IMPULSO_NUEVO = 4;
function impulsoAlDia(items){
  let suma = 0;
  (items || []).forEach(i => {
    const a = i && Object.entries(ANILLO_ATRIB).find(([, x]) => x.cat === i.id);
    if(!a) return;
    const m = (i.mods || []).find(x => x && x.stat === a[0] && num(x.val) === IMPULSO_VIEJO);
    if(!m) return;
    m.val = IMPULSO_NUEVO;
    if(i.detalle) i.detalle = String(i.detalle).replace(/\+2 a tu última tirada/, '+4 a una tirada');
    if(i.equipado !== false) suma += IMPULSO_NUEVO - IMPULSO_VIEJO;
  });
  return suma;
}
const anillosTrabajando = new Set();
const anillosRota = new Map();   // tokenId → stacks de Armadura rota vistos
let anillosModo = null;

// Lo que importa de un token que maneja esta pantalla (null: no corresponde).
function anillosDatos(t){
  if(!t || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) return null;
  if(t.tipo === 'creep'){
    if(!soyGM) return null;
    const sc = creepPrivadoDe(t.fichaId);
    if(!sc) return null;
    const v = st => Math.max(0, num(CreepCalculo.modTotal(sc, st)));
    const rota = (sc.estados || []).filter(e => e && e.activo !== false && e.armaduraRota).reduce((a, e) => a + Math.max(1, num(e.stacks) || 1), 0);
    return {creep: true, v, dados: !!sc.anillosDados, absorbe: !!sc.absorbeUsada, rota, conAnillo: (sc.estados || []).some(e => e && e.anillo), cargas: !!(sc.cargasEsp && Object.keys(sc.cargasEsp).length)};
  }
  if(typeof bnManejo !== 'function' || !bnManejo(t.fichaId)) return null;
  const r = (fichasPub.get(t.fichaId) || {}).resumen || {};
  const v = st => Math.max(0, num(r[st]));
  const rota = (r.estados || []).filter(e => e && e.armaduraRota).reduce((a, e) => a + Math.max(1, num(e.stacks) || 1), 0);
  return {creep: false, v, dados: !!r.anillosDados, campana: !!r.campanaUsada || !!r.trebolUsado, absorbe: !!r.absorbeUsada, rota, conAnillo: (r.estados || []).some(e => e && e.anillo), cargas: !!r.cargasUsadas};
}
const anillosTiene = d => d && (d.v('cascara') > 0 || d.v('cambiante') > 0 || d.v('madrugador') > 0 || d.v('vaquita') > 0 || (!d.creep && d.v('polillaanillo') > 0) || Object.keys(ANILLO_ATRIB).some(k => d.v(k) > 0));
// Cambia los datos del token (personaje o creep) con `fn(lista de estados, objeto)` → bool (hubo cambio).
async function anillosCambiar(t, fn){
  if(t.tipo === 'creep') return modificarCreep(t.fichaId, sc => { sc.estados = sc.estados || []; fn(sc.estados, sc); });
  return editarPersonajeMapa(t.fichaId, S => { S.efectos = S.efectos || []; return fn(S.efectos, S) !== false; });
}
const anillosId = () => 'an' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// El cartel del Cambiante: qué resistencia elige (cerrarlo = fuego).
function anillosElegirElemento(quien, n){
  return new Promise(res => {
    let listo = false;
    const fin = v => { if(listo) return; listo = true; AvisoCombate.cerrar(); res(v); };
    AvisoCombate.mostrar({clave: 'cambiante', icono: '💍', titulo: `${quien}: Anillo cambiante`,
      pasos: [{titulo: 'Empieza el combate', texto: `Elegí qué resistencia te da el anillo durante este combate: +${n}.`}],
      botones: [{texto: '🔥 Fuego', alClic: () => fin('fuego')}, {texto: '❄ Hielo', alClic: () => fin('hielo')}, {texto: '⚡ Rayo', alClic: () => fin('rayo')}],
      alCerrar: () => fin('fuego')});
  });
}
async function anillosEmpezar(id, t, d){
  if(anillosTrabajando.has(id)) return;
  anillosTrabajando.add(id);
  const quien = t.oculto ? 'Alguien' : nombreDe(t), lineas = [];
  try{
    const n = d.v('cambiante');
    const el = n > 0 ? await anillosElegirElemento(quien, n) : '';
    await anillosCambiar(t, (lista, obj) => {
      if(obj.anillosDados) return false;
      obj.anillosDados = true;
      // 💍 El Anillo del madrugador (2026-10-19): el primer combate del día, No2 por encima del máximo (la próxima recarga los saca).
      const mad = d.creep ? 0 : d.v('madrugador'), dia = typeof diaActual !== 'undefined' ? diaActual : 0;
      if(mad > 0 && (obj.meta || {}).madrugadorDia !== dia){ obj.nitros = num(obj.nitros) + mad; obj.meta = {...(obj.meta || {}), madrugadorDia: dia}; lineas.push(`Madrugador: +${mad} No2 (primer combate del día)`); }
      const c = d.v('cascara');
      if(c > 0){ lista.push({id: anillosId(), nombre: 'Cáscara protectora', polaridad: 'buff', activo: true, permanente: true, anillo: true, sinRecarga: true,
        escudoMagico: c, escudoMagicoActual: c, detalle: `Un escudo de ${c} que no se recarga: dura hasta que termine el combate.`}); lineas.push(`Cáscara protectora: escudo de ${c}`); }
      if(el){ const e = Combatiente.ELEMENTOS[el]; lista.push({id: anillosId(), nombre: `Cambiante (${e.etq.replace('Res. ', '')})`, polaridad: 'buff', activo: true, permanente: true, anillo: true,
        mods: [{stat: 'res' + el, val: n}], detalle: `${e.etq} +${n} durante este combate.`}); lineas.push(`Cambiante: ${e.etq} +${n}`); }
      // 🐞 El Anillo de la vaquita de San Antonio (2026-11-10): una vaquita por combate; espanta el primer estado malo que le pone otro
      // (Combatiente.vaquitaEspanta, que gasta primero esta antes que la del consumible). Al terminar el combate se va con los demás (`anillo`).
      if(d.v('vaquita') > 0 && !lista.some(e => e && e.vaquitaAnillo)){ lista.push({id: anillosId(), nombre: 'Vaquita de San Antonio (anillo)', polaridad: 'buff', activo: true, permanente: true, anillo: true,
        vaquita: true, vaquitaAnillo: true, detalle: 'Del anillo: el primer estado malo que te pone otro en este combate no entra, y la vaquita se va volando. Vuelve en el próximo combate.'});
        lineas.push('Vaquita de San Antonio: espanta el primer estado malo del combate'); }
      // 🦋 El Anillo de la Polilla mística (dueño, 2026-12-02: «empezás el combate con el efecto de polilla… solo una vez por combate»): el mismo
      // estado que deja la Polilla consumible (su botón 🦋 y la fila «⚡ Entre tiradas» lo encuentran por el nombre), pero del anillo: si no se usa,
      // se va al terminar el combate con los demás (`anillo`, sin dar despojos) y vuelve en el próximo. Solo personajes (la Polilla es de jugadores).
      if(!d.creep && d.v('polillaanillo') > 0 && !lista.some(e => e && e.polillaAnillo)){ lista.push({id: anillosId(), nombre: 'Polilla revoloteando (anillo)', polaridad: 'buff', activo: true, permanente: true, anillo: true,
        polillaAnillo: true, detalle: 'Del anillo: una vez en este combate, +2 a una tirada (el botón 🦋, como la Polilla mística). Si no la usás, se va al terminar el combate y vuelve en el próximo.'});
        lineas.push('Polilla mística: +2 a una tirada, una vez'); }
      Object.entries(ANILLO_ATRIB).forEach(([st, a]) => {
        const extra = impulsoAlDia([...(obj.inventario || []), ...(obj.equipo || [])].filter(i => i && i.id === a.cat)), v = d.v(st) + extra;
        // 💍 El Bueno (2026-12-09, dueño): dos veces por combate (`impulsoUsos` del ítem): un estado por vez, cada uno con su botón.
        const usos = v > 0 ? Math.max(1, ...[...(obj.inventario || []), ...(obj.equipo || [])].filter(i => i && i.equipado !== false && (i.mods || []).some(m => m && m.stat === st && num(m.val) > 0)).map(i => Math.round(num(i.impulsoUsos)) || 1)) : 0;
        for(let u = 1; u <= usos; u++) lista.push({id: anillosId(), nombre: usos > 1 ? `${a.nombre} (${u} de ${usos})` : a.nombre, polaridad: 'buff', activo: true, permanente: true, anillo: true, impulso: a.attr, impulsoVal: v,
          detalle: `${usos > 1 ? `Uno de los ${usos} usos de este combate` : 'Una vez en este combate'}, del Anillo de ${a.nombre}: +${v} a una tirada de ${(typeof FichaCalculo !== 'undefined' && FichaCalculo.STAT_LABEL[a.attr]) || a.attr} (el botón ${a.icono}, como la Polilla).`});
        if(v > 0){ lineas.push(`${a.nombre}: +${v} ${usos > 1 ? `${usos} veces` : 'una vez'}`); }
      });
      return true;
    });
  }catch(err){ console.error('Anillos al empezar el combate:', err); }
  anillosTrabajando.delete(id);
  if(lineas.length) momentoAbrir({tipo: 'anillos', icono: '💍', titulo: `${quien}: sus anillos despiertan`, estado: 'listo', datos: {lineas}});
}
async function anillosTerminar(id, t){
  if(anillosTrabajando.has(id)) return;
  anillosTrabajando.add(id);
  try{
    await anillosCambiar(t, (lista, obj) => {
      const cargas = !!(obj.cargasEsp && Object.keys(obj.cargasEsp).length);
      const hay = lista.some(e => e && e.anillo) || obj.anillosDados || obj.absorbeUsada || obj.primeraSangreUsada || cargas || !!(obj.meta && (obj.meta.campanaUsada || obj.meta.trebolUsado));
      if(!hay) return false;
      for(let i = lista.length - 1; i >= 0; i--) if(lista[i] && lista[i].anillo) lista.splice(i, 1);
      obj.anillosDados = false; obj.absorbeUsada = false; obj.primeraSangreUsada = false;
      if(obj.meta && obj.meta.campanaUsada) obj.meta = {...obj.meta, campanaUsada: false};   // 🔔 la Campana de bronce, de nuevo (js/53)
      if(obj.meta && obj.meta.trebolUsado) obj.meta = {...obj.meta, trebolUsado: false};   // 🍀 el Anillo del trébol, de nuevo
      if(cargas) obj.cargasEsp = {};   // las varitas de cargas se vuelven a llenar
      return true;
    });
  }catch(err){ console.error('Anillos al terminar el combate:', err); }
  anillosTrabajando.delete(id);
}
// Armadura indestructible: la Armadura rota que acaba de llegar se deshace (vuelve a los stacks de antes).
async function anillosAbsorber(id, t, previo){
  if(anillosTrabajando.has(id)) return;
  anillosTrabajando.add(id);
  let hecho = false;
  try{
    await anillosCambiar(t, (lista, obj) => {
      if(obj.absorbeUsada) return false;
      const e = lista.find(x => x && x.armaduraRota);
      if(!e) return false;
      if(previo > 0) e.stacks = previo; else lista.splice(lista.indexOf(e), 1);
      obj.absorbeUsada = true; hecho = true;
      return true;
    });
  }catch(err){ console.error('Armadura indestructible:', err); }
  anillosTrabajando.delete(id);
  if(hecho){
    const quien = t.oculto ? 'Alguien' : nombreDe(t);
    try{ mesaLinea(`💍 ${quien}: el anillo absorbió la Armadura rota`); }catch(err){}
    momentoAbrir({tipo: 'anillos', icono: '💍', titulo: `${quien}: Armadura indestructible`, estado: 'listo', resultado: 'El anillo absorbió la Armadura rota (una vez por combate).'});
  }
}
setInterval(() => {
  if(!fbMiembro) return;
  const modo = modoMapa;
  tokens.forEach((t, id) => {
    const d = anillosDatos(t);
    if(!d){ anillosRota.delete(id); return; }
    const antes = anillosRota.get(id);
    anillosRota.set(id, d.rota);
    if(modo !== 'combate'){
      if(d.dados || d.absorbe || d.conAnillo || d.cargas || d.campana) anillosTerminar(id, t);   // (y las cargas de las varitas, 2026-10-08)
      return;
    }
    if(!d.dados && anillosTiene(d)) anillosEmpezar(id, t, d);
    if(d.v('absorbearmadura') > 0 && !d.absorbe && antes !== undefined && d.rota > antes) anillosAbsorber(id, t, antes);
  });
  if(modo !== anillosModo){
    if(modo !== 'combate'){ primeraSangreUsadas.clear(); if(typeof emboscadaUsadas !== 'undefined'){ emboscadaUsadas.clear(); primerDisparoUsados.clear(); remachadoraCuenta.clear(); cargadorUsados.clear(); arcoLectura.clear(); } }   // + la Emboscada de los arcos (js/35)
    // (Lo de «al terminar el combate» —la piel de troll, el cuero de troll, la Polilla, Desarmar trampas— ya no va acá: lo dispara «Finalizar combate», finCombateMomento.)
    if(modo === 'combate') finCombateHecho = false;
    anillosModo = modo;
  }
}, 1000);

/* Equipo que se repara solo (dueño, 2026-10-08, P171: la piel de troll): un ítem con `autoRepara` N recupera N puntos de durabilidad al terminar
   cada combate (no saca la Armadura rota). Por turno sería casi indestructible; quizás más adelante, un pulso intermedio. Lo hace la pantalla que
   maneja a cada personaje, al ver que el mapa sale del modo combate. */
// La Polilla mística que no se usó (dueño, 2026-10-08): al terminar el combate se va y deja su valor en despojos (un cuarto de su precio).
/* 📜 Lo que un consumible le da a todo el grupo (dueño, 2026-10-19: Buena Fortuna, Inmunidad a CC y Blindaje, «3 turnos, pero a todo el
   party»): quien lo usa ya lo tiene; a cada aliado de este mapa (personajes e invocaciones) le llega el mismo estado por el aviso de siempre
   (`EstadosAplicar.encolarPj`: lo aplica la pantalla que lo maneja). */
async function bnEfectoAlGrupo(fichaId, estado, it){
  const spec = {nombre: String(it.efectoPreset || estado.nombre || '').trim(), turnos: num(it.efectoTurnos) || num(estado.turnos) || 3, polaridad: 'buff',
    ...((it.efectoMods || []).length ? {mods: it.efectoMods} : {}), ...(num(it.efectoHpTurno) ? {hp: num(it.efectoHpTurno)} : {}),
    ...(it.efectoDetalle ? {detalle: it.efectoDetalle} : {})};
  if(!spec.nombre) return;
  const yo = [...tokens.values()].find(t => t && t.fichaId === fichaId);
  await pergaminoGrupalRepartir({quien: yo ? nombreDe(yo) : 'Un aliado', propio: fichaId, it, spec, aliados: 'pj'});
}
/* 📜 El pergamino grupal, a quién le llega y cómo (dueño, 2026-11-03: «llega solo a los que están en el orden de turnos. Al ejecutarse, a cualquier
   usuario cuyo personaje es afectado le aparece una notificación: fulanito usó tal pergamino, el efecto es este, botón aplicar o resolver a mano»).
   Con un orden de turnos armado, solo a los aliados que están en él; sin orden (fuera de combate), a todos los aliados del mapa, como antes. A cada
   uno, un momento «pergamino-grupal» (js/16): quien maneja a ese personaje (el GM, a sus creeps) ve el aviso con ✔ Aplicar / ✋ Resolver a mano. */
function enOrdenDeTurnos(tokenId){   // null = no hay orden de turnos armado
  const o = typeof iniciativa !== 'undefined' && iniciativa && Array.isArray(iniciativa.orden) ? iniciativa.orden : [];
  if(!o.length) return null;
  return o.some(x => x && String(x.id) === String(tokenId));
}
async function pergaminoGrupalRepartir({quien, propio, it, spec, aliados}){
  const efecto = typeof EstadosAplicar !== 'undefined' && EstadosAplicar.texto ? EstadosAplicar.texto(spec) : `${spec.nombre} ${spec.turnos} turnos`;
  const vistos = new Set([String(propio)]), nombres = [], fuera = [];
  for(const [tid, t] of tokens){
    if(!t || !t.fichaId || vistos.has(String(t.fichaId))) continue;
    if(aliados === 'pj' ? (t.tipo !== 'pj' || !t.duenoUid) : t.tipo !== 'creep') continue;
    vistos.add(String(t.fichaId));
    if(aliados === 'creep'){ const sc = typeof creepPrivadoDe === 'function' ? creepPrivadoDe(t.fichaId) : null; if(sc && num(sc.hp) <= 0) continue; }
    if(enOrdenDeTurnos(t.id || tid) === false){ fuera.push(nombreDe(t)); continue; }
    const f = aliados === 'pj' && typeof fichasPub !== 'undefined' ? fichasPub.get(String(t.fichaId).split(SEP_INVOCACION)[0]) : null;
    const paraUid = aliados === 'pj' ? ((f && f.resumen && f.resumen.control) || t.duenoUid || '') : '';
    await momentoAbrir({tipo: 'pergamino-grupal', icono: '📜', titulo: `${quien} usó ${it.nombre}`, estado: 'esperando',
      resultado: `Para ${nombreDe(t)}: ${efecto}. Esperando «Aplicar» o «Resolver a mano»…`,
      datos: {tokenId: t.id || tid, fichaId: t.fichaId, duenoUid: t.duenoUid || '', tipoAliado: aliados, paraUid, paraGM: aliados === 'creep', spec, efecto,
        origen: it.nombre, quien, nombre: nombreDe(t)}});
    nombres.push(nombreDe(t));
  }
  const fueraTxt = fuera.length ? ` (no les llega a ${fuera.join(', ')}: no están en el orden de turnos)` : '';
  toast(nombres.length ? `📜 ${it.nombre}: le llega el aviso a ${nombres.join(', ')}${fueraTxt}` : `📜 ${it.nombre}: no hay aliados ${enOrdenDeTurnos('') === null ? 'en el mapa' : 'en el orden de turnos'}${fueraTxt}`);
  if(nombres.length && typeof mesaLinea === 'function') mesaLinea(`📜 ${quien} usó ${it.nombre}: ${efecto} — también a ${nombres.join(', ')} (cada uno lo aplica o lo resuelve a mano)${fueraTxt}`, 'recordatorio', aliados === 'creep' ? quien : undefined);
}
const pergGrupalVistos = new Set();
// 🐞 (Cola de pruebas 11, 2026-11-09: el Pergamino de Regeneración menor de un Sanador a seis creeps aliados) Los avisos llegan todos juntos a la
// pantalla del GM y AvisoCombate muestra uno solo: cada uno nuevo sacaba al anterior sin cerrarlo, y de los seis se veía solo el último (los otros
// cinco quedaban «esperando» en la Crónica, sin cartel). Ahora van en fila: se muestra uno, y al cerrarlo (Aplicar, a mano o la ✕) sale el siguiente.
const pergGrupalCola = [];
let pergGrupalAbierto = null;
function pergaminoGrupalMomento(id, d){
  const dt = d.datos || {};
  if(d.estado !== 'esperando' || pergGrupalVistos.has(id)) return;
  if(dt.paraGM ? !soyGM : (!fbUsuario || dt.paraUid !== fbUsuario.uid)) return;
  pergGrupalVistos.add(id);
  pergGrupalCola.push([id, d]);
  pergGrupalSiguiente();
}
function pergGrupalSiguiente(){
  // Si otro cartel tapó el nuestro sin cerrarlo, el nuestro vuelve a la fila (adelante).
  if(pergGrupalAbierto && AvisoCombate.abiertoClave() !== 'perg-grupal:' + pergGrupalAbierto[0]){ pergGrupalCola.unshift(pergGrupalAbierto); pergGrupalAbierto = null; }
  if(pergGrupalAbierto || !pergGrupalCola.length){ if(pergGrupalAbierto) setTimeout(pergGrupalSiguiente, 2000); return; }
  if(AvisoCombate.abierto()){ setTimeout(pergGrupalSiguiente, 1200); return; }   // otro cartel abierto: espera a que se cierre
  const par = pergGrupalCola.shift(), [id, d] = par, dt = d.datos || {};
  pergGrupalAbierto = par;
  let decidido = false;
  const cerrar = (resultado, linea) => { decidido = true; AvisoCombate.cerrar(); momentoActualizar(id, {estado: 'listo', resultado}); if(linea && typeof mesaLinea === 'function') mesaLinea(linea, 'recordatorio'); };
  AvisoCombate.mostrar({clave: 'perg-grupal:' + id, icono: '📜', titulo: d.titulo || 'Pergamino grupal',
    texto: `${dt.quien || 'Un aliado'} usó ${dt.origen || 'un pergamino'}. Para ${dt.nombre || 'vos'}: ${dt.efecto || ''}`,
    botones: [{texto: '✔ Aplicar', alClic: async () => {
        let ok = false;
        try{
          if(dt.tipoAliado === 'creep') await modificarCreep(dt.fichaId, crudo => { ok = EstadosAplicar.aplicarACreep(crudo, dt.spec).ok; return ok; });
          else{ await EstadosAplicar.encolarPj({fichaId: dt.fichaId, duenoUid: dt.duenoUid, spec: dt.spec, origen: dt.origen}); ok = true; }
        }catch(err){ console.error('No se pudo aplicar el pergamino grupal:', err); }
        cerrar(ok ? `✔ ${dt.nombre}: ${dt.efecto} (aplicado)` : `✖ ${dt.nombre}: no se pudo aplicar (${dt.efecto})`);
      }},
      {texto: '✋ Resolver a mano', sec: true, alClic: () => cerrar(`✋ ${dt.nombre}: lo resuelve a mano (${dt.efecto})`, `📜 ${dt.origen}: ${dt.nombre} lo resuelve a mano (${dt.efecto})`)}],
    alCerrar: () => {   // cerrado sin decidir: queda esperando en la Crónica (y vuelve a salir si el momento cambia)
      if(!decidido) pergGrupalVistos.delete(id);
      pergGrupalAbierto = null; setTimeout(pergGrupalSiguiente, 300);
    }});
}
// 📜 «Hasta el fin del combate» (dueño, 2026-10-19): los pergaminos de todo el combate se van al «Finalizar combate» (también los viejos, por el nombre).
const finDelCombate = e => !!e && (e.finCombate || (e.permanente && /\(pergamino\)\s*$|^Sangre de drag[oó]n/i.test(String(e.nombre || ''))));   // (+ la Sangre de dragón, 2026-10-20)
async function pergaminosAlTerminar(){
  for(const [, t] of tokens){
    if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) continue;
    if(typeof bnManejo !== 'function' || !bnManejo(t.fichaId)) continue;
    let fuera = [];
    try{
      await editarPersonajeMapa(t.fichaId, S => {
        const q = (S.efectos || []).filter(finDelCombate);
        const enInv = (S.invocaciones || []).filter(inv => inv && (inv.estados || []).some(finDelCombate));   // 🔥 el Arma elemental de una invocación (N22)
        enInv.forEach(inv => { inv.estados = inv.estados.filter(e => !finDelCombate(e)); });
        if(!q.length) return enInv.length > 0;
        fuera = q.map(e => e.nombre);
        S.efectos = S.efectos.filter(e => !q.includes(e));
        return true;
      });
    }catch(err){ console.error('No se pudieron sacar los pergaminos:', err); }
    if(fuera.length) momentoAbrir({tipo: 'pergaminos', icono: '📜', titulo: `${nombreDe(t)}: terminó lo que duraba hasta el fin del combate`, estado: 'listo', resultado: fuera.join(', ')});
  }
  if(!soyGM) return;
  for(const [id, e] of creepsPriv){   // 🔥 y los creeps que quedan en pie (el Arma elemental, N22)
    if(!e || !e.sc || !(e.sc.estados || []).some(x => x && x.finCombate)) continue;
    try{ await modificarCreep(id, sc => { sc.estados = (sc.estados || []).filter(x => !(x && x.finCombate)); }); }
    catch(err){ console.error('Fin del combate (estados de un creep):', err); }
  }
}
async function polillaAlTerminar(){
  for(const [, t] of tokens){
    if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) continue;
    if(typeof bnManejo !== 'function' || !bnManejo(t.fichaId)) continue;
    let n = 0;
    try{
      await editarPersonajeMapa(t.fichaId, S => {
        const i = (S.efectos || []).findIndex(e => e && e.activo !== false && !e.anillo && /^Polilla revoloteando/i.test(String(e.nombre || '')));   // (la del anillo no da despojos: se va con los anillos)
        if(i < 0) return false;
        S.efectos.splice(i, 1);
        const item = typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE.find(x => x.efectoNombre === 'Polilla revoloteando') : null;
        n = Math.ceil(num(item ? item.precioCompra : 50) / 4);
        S.loot = S.loot || {}; S.loot.normal = num(S.loot.normal) + n;
        return true;
      });
    }catch(err){ console.error('No se pudo convertir la Polilla en despojos:', err); }
    if(n) momentoAbrir({tipo: 'polilla', icono: '🦋', titulo: `${nombreDe(t)}: la Polilla que no usó se va`, estado: 'listo', resultado: `Terminó el combate: +${fmt(n)} despojos.`});
  }
}
async function autoRepararAlTerminar(){
  for(const [, t] of tokens){
    if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) continue;
    if(typeof bnManejo !== 'function' || !bnManejo(t.fichaId)) continue;
    const lineas = [];
    try{
      await editarPersonajeMapa(t.fichaId, S => {
        lineas.length = 0;
        (S.inventario || []).forEach(it => {
          const n = Math.round(num(it && it.autoRepara));
          if(!it || !it.equipado || n <= 0 || !FichaCalculo.durableItem(it)) return;
          const max = FichaCalculo.durMax(it), antes = FichaCalculo.durActual(it);
          if(antes >= max) return;
          it.dur = Math.min(max, antes + n); it.durV = Combatiente.DUR_VERSION;
          lineas.push(`${it.nombre}: se reparó sola, durabilidad ${antes} → ${it.dur}`);
        });
        return lineas.length > 0;
      });
    }catch(err){ console.error('No se pudo reparar el equipo al terminar el combate:', err); }
    if(lineas.length) momentoAbrir({tipo: 'reparacion', icono: '🧵', titulo: `${t.oculto ? 'Alguien' : nombreDe(t)}: su equipo se repara solo`, estado: 'listo', datos: {lineas}});
  }
}
/* El botón de los anillos de atributo (como la Polilla mística, js/02): con un estado `impulso` activo en tu personaje, un botón abajo a la izquierda
   suma su +N a tu última tirada; si esa tirada no es de ese atributo (ni de algo que sale de él), pregunta antes (lo decide la mesa). Se gasta. */
const impulsoGastados = new Set();
// Todos los anillos de impulso activos de ese personaje (puede tener más de uno), sin los recién usados (el resumen tarda unos segundos).
function impulsoTodos(t){
  t = t || miTokenPrincipal();
  if(!t) return [];
  const est = (((fichasPub.get(t.fichaId) || {}).resumen || {}).estados || []);
  return est.map((e, i) => ({t, i, e})).filter(x => x.e && x.e.activo !== false && x.e.impulso && !impulsoGastados.has(x.e.id));
}
function impulsoActivo(t, id){
  const l = impulsoTodos(t);
  return (id ? l.find(x => x.e.id === id) : l[0]) || null;
}
function impulsoEsDelAtributo(origen, attr){
  const o = String(origen || '').toLowerCase();
  const grupo = (FichaCalculo.GRUPOS || []).find(g => g.id === attr);
  const nombres = grupo ? [grupo.label, grupo.full, ...(grupo.derived || []).flatMap(s => [s.label, s.full])].filter(Boolean) : [];
  return nombres.some(nm => o.includes(String(nm).toLowerCase()));
}
function renderImpulsoBoton(){
  const a = impulsoActivo();
  let b = document.getElementById('impulso-flotante');
  if(!a){ if(b){ b.remove(); if(typeof Flotantes !== 'undefined') Flotantes.apilar(); } return; }
  const info = impulsoInfo(a.e);
  if(!b){
    b = document.createElement('button');
    b.type = 'button'; b.id = 'impulso-flotante';
    b.style.cssText = 'position:fixed;left:16px;bottom:74px;z-index:999998;background:#2f2a14;color:#ffe9a8;border:2px solid #e0b84a;border-radius:16px;padding:10px 16px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.6)';
    b.onclick = usarImpulso;
    document.body.appendChild(b);
  }
  const n = Math.max(1, num(a.e.impulsoVal) || 2);
  b.title = `💍 Del Anillo de ${info.nombre}: una vez por combate, +${n} a una tirada de ${impulsoAttrNombre(a.e.impulso)}`;
  b.innerHTML = `<div>${info.icono} ${esc(info.nombre)}</div><small style="display:block;font-weight:500;font-size:11px;opacity:.9">${mesaMiUltima ? `+${n} a tu última tirada: ${esc(mesaMiUltima.origen)} (${fmt(num(mesaMiUltima.total))})` : 'todavía no hiciste ninguna tirada'}</small>`;
  if(typeof Flotantes !== 'undefined') Flotantes.apilar();   // la Polilla, este y la moneda, uno arriba del otro (comun/flotantes.js)
}
/* 💍 En un duelo (P365 6, dueño 2026-11-27: «sí, sumar a la tirada»): como la Polilla, el +N va a tu tirada del duelo que todavía se puede cambiar y el
   duelo se vuelve a resolver (quien usa el anillo pierde los empates). De qué atributo es cada tirada del duelo: la de una habilidad, por lo que dice
   (PdG.Esp, Ef.Esp, Res.Con…); si no, el PdG sale de la Destreza, la Fuerza del golpe y el Bloqueo de la Fuerza y la Evasión de la Agilidad. */
function impulsoAttrDeTirada(d, campo, etq){
  const e = String(etq || '');
  if(/Res\.|Resist|\bCon\b|Constituci/i.test(e)) return 'con';   // (las resistencias salen de la Constitución: Res.Esp, Res.CC)
  if(/Esp\b|Especial/i.test(e)) return 'esp';
  if(/\bDes\b|Destreza/i.test(e)) return 'des';
  if(/\bFue\b|Fuerza/i.test(e)) return 'fue';
  if(/\bAgi\b|Agilidad|Evasi|Esquiv/i.test(e)) return 'agl';
  return {pdg: 'des', fuerza: 'fue', bloqueo: 'fue', eva: 'agl'}[campo] || '';
}
const impulsoAttrNombre = at => ((FichaCalculo.GRUPOS || []).find(g => g.id === at) || {}).full || FichaCalculo.STAT_LABEL[at] || at;
const impulsoInfo = e => Object.values(ANILLO_ATRIB).find(x => x.attr === e.impulso) || {icono: '💍', nombre: e.nombre};
// Si esa tirada no es del atributo del anillo, pregunta antes (lo decide la mesa). → true si se suma.
async function impulsoConfirmar(a, etq, deAttr){
  if(!deAttr || deAttr === a.e.impulso) return true;
  const n = Math.max(1, num(a.e.impulsoVal) || 2);
  return !!(await AvisoCombate.preguntar(`Tu ${etq} no parece una tirada de ${FichaCalculo.STAT_LABEL[a.e.impulso] || a.e.impulso}. ¿Sumarle el +${n} igual? (Lo decide la mesa.)`, {icono: '💍', titulo: a.e.nombre, si: 'Sí, sumarlo'}));
}
// Sumar el +N a la tirada de ese lado del duelo (con la pausa 'impulso' si la fila la puso). → true si se usó.
async function impulsoEnDuelo(a, d, lado, otro, conPausa){
  const n = Math.max(1, num(a.e.impulsoVal) || 2), info = impulsoInfo(a.e), anillo = `el Anillo de ${a.e.nombre}`;
  let p = null;
  if(a.e.id) impulsoGastados.add(a.e.id);   // (antes de escribir: el cuadro se vuelve a dibujar apenas cambia el duelo)
  try{ p = await Duelo.sumarATirada(d.id, lado, n, '💍', anillo, conPausa ? {pausa: 'impulso', desempate: 'impulso'} : {desempate: 'impulso'}); }
  catch(err){ console.error('El anillo: no se pudo sumar', err); }
  if(!p){ if(a.e.id) impulsoGastados.delete(a.e.id); return false; }
  try{ await hudEstadoCambiar(a.t, a.i, 'quitar'); }catch(err){ console.error('No se pudo gastar el anillo:', err); }
  const uidOtro = otro ? (otro.tipo === 'creep' ? ((fbPartida && fbPartida.gmUid) || otro.uid) : otro.uid) : '';
  const texto = `${nombreDe(a.t)} usó ${anillo} en su ${p.etq}: ${fmt(p.antes)} → ${fmt(p.ahora)}${p.contra !== null ? ` contra ${fmt(p.contra)}` : ''}.${p.empate ? ` Quedó empatado: quien usa el anillo pierde los empates, así que gana ${(otro && otro.nombre) || 'el otro'}.` : ''}`;
  try{ await fbDb.collection(fbRutaCampana('tiradas')).add({uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: nombreDe(a.t), origen: `${info.icono} ${nombreDe(a.t)} usó ${anillo}`,
    formula: `+${n} a su ${p.etq} del duelo: ${fmt(p.antes)} → ${fmt(p.ahora)}`, rolls: [], mod: 0, total: 0, desde: 'recordatorio', cuando: firebase.firestore.FieldValue.serverTimestamp()}); }
  catch(err){ console.error('No se pudo avisar el uso del anillo:', err); }
  momentoAbrir({tipo: 'impulso', icono: info.icono, titulo: `${nombreDe(a.t)} usó ${anillo}`, resultado: texto, estado: 'listo',
    datos: {paraUids: [fbUsuario.uid, uidOtro].filter(Boolean), aviso: true, boton: 'Entendido', pasos: [{titulo: `${info.icono} ${a.e.nombre}`, texto}]}});
  mesaMiUltima = null;
  renderImpulsoBoton();
  return true;
}
// El duelo reciente (10 min) de ese token con una tirada suya a la que todavía se le puede sumar.
async function impulsoDueloDe(t){
  const miId = ([...tokens.entries()].find(([, x]) => x === t) || [])[0];
  if(!miId) return null;
  const q = await fbDb.collection(fbRutaCampana('duelos')).orderBy('creado', 'desc').limit(6).get();
  const doc = q.docs.find(x => { const d = x.data(); return (d.atacante && d.atacante.tokenId === miId) || (d.defensor && d.defensor.tokenId === miId); });
  const d = doc && {...doc.data(), id: doc.id};
  if(!d || !(d.creado && d.creado.toMillis && Date.now() - d.creado.toMillis() < 10 * 60 * 1000) || d.estado === 'cancelado') return null;
  const lado = d.atacante.tokenId === miId ? 'atacante' : 'defensor';
  const s = Duelo.tiradaSumable(d, lado);
  return s ? {d, lado, s, otro: lado === 'atacante' ? d.defensor : d.atacante} : null;
}
async function usarImpulso(){
  let a = impulsoActivo();
  if(!a) return;
  let x = null;
  try{ x = await impulsoDueloDe(a.t); }catch(err){ console.error('El anillo: no se pudo ver el duelo', err); }
  if(x){
    const de = impulsoAttrDeTirada(x.d, x.s.campo, x.s.etq), mejor = impulsoTodos(a.t).find(y => y.e.impulso === de);   // con varios anillos, el que viene al caso
    if(mejor) a = mejor;
    if(!(await impulsoConfirmar(a, x.s.etq, de))) return;
    if(await impulsoEnDuelo(a, x.d, x.lado, x.otro, false)) return;
  }
  if(!mesaMiUltima){ toast('Todavía no hiciste ninguna tirada para sumarle el bono'); return; }
  const n = Math.max(1, num(a.e.impulsoVal) || 2), origen = mesaMiUltima.origen, nuevo = num(mesaMiUltima.total) + n;
  if(!impulsoEsDelAtributo(origen, a.e.impulso) && !(await AvisoCombate.preguntar(`«${origen}» no parece una tirada de ${FichaCalculo.STAT_LABEL[a.e.impulso] || a.e.impulso}. ¿Sumarle el +${n} igual? (Lo decide la mesa.)`, {icono: '💍', titulo: 'Impulso', si: 'Sí, sumarlo'}))) return;
  if(a.e.id) impulsoGastados.add(a.e.id);
  try{ await hudEstadoCambiar(a.t, a.i, 'quitar'); }catch(err){ console.error('No se pudo gastar el anillo:', err); if(a.e.id) impulsoGastados.delete(a.e.id); return; }
  try{
    await fbDb.collection(fbRutaCampana('tiradas')).add({
      uid: fbUsuario.uid, jugador: fbMiembro.nombre, quien: nombreDe(a.t),
      origen: `💍 ${nombreDe(a.t)} usó ${a.e.nombre}`, formula: `+${n} a su última tirada — ${origen}: ahora ${fmt(nuevo)}`,
      rolls: [], mod: 0, total: 0, desde: 'recordatorio', cuando: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }catch(err){ console.error('No se pudo avisar el uso del anillo:', err); }
  toast(`💍 ${a.e.nombre}: +${n} a "${origen}" (ahora ${fmt(nuevo)})`);
  mesaMiUltima = null;
  renderImpulsoBoton();
}
setInterval(renderImpulsoBoton, 1500);
/* 🍀 El Anillo del trébol (2026-10-18, dueño): una vez por combate, el botón pone el estado «🍀 Trébol» (Afortunado en cualquier tirada,
   `afortunadoTodo`) y la próxima tirada lo gasta (comun/ficha-acciones.js, tirarValorStat). La marca `S.meta.trebolUsado` se libera al volver a
   narrativo (anillosTerminar). Personajes. */
// El personaje que maneja esta pantalla (el suyo, o el que el GM controla con 🎮) con el trébol listo.
function trebolActivo(){
  if(modoMapa !== 'combate') return null;
  const listo = t => {
    if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) return null;
    if(typeof bnManejo === 'function' ? !bnManejo(t.fichaId) : t.duenoUid !== (fbUsuario && fbUsuario.uid)) return null;
    const r = (fichasPub.get(t.fichaId) || {}).resumen || {};
    if(!(num(r.trebol) > 0) || r.trebolUsado || (r.estados || []).some(e => e && /trébol/i.test(String(e.nombre || '')))) return null;
    return {t, r};
  };
  const mio = listo(miTokenPrincipal());
  if(mio) return mio;
  for(const t of tokens.values()){ const a = listo(t); if(a) return a; }
  return null;
}
function renderTrebolBoton(){
  const a = trebolActivo();
  let b = document.getElementById('trebol-flotante');
  if(!a){ if(b){ b.remove(); if(typeof Flotantes !== 'undefined') Flotantes.apilar(); } return; }
  if(!b){
    b = document.createElement('button');
    b.type = 'button'; b.id = 'trebol-flotante';
    b.style.cssText = 'position:fixed;left:16px;bottom:74px;z-index:999998;background:#173018;color:#c9f5c0;border:2px solid #4fbf5a;border-radius:16px;padding:10px 16px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.6)';
    b.onclick = usarTrebol;
    document.body.appendChild(b);
    b.innerHTML = '<div>🍀 Trébol</div><small style="display:block;font-weight:500;font-size:11px;opacity:.9">tu próxima tirada, como Afortunado</small>';
  }
  if(typeof Flotantes !== 'undefined') Flotantes.apilar();
}
async function usarTrebol(){
  const a = trebolActivo();
  if(!a) return;
  try{
    await editarPersonajeMapa(a.t.fichaId, S => {
      if(S.meta && S.meta.trebolUsado) return false;
      S.meta = {...(S.meta || {}), trebolUsado: true};
      S.efectos = S.efectos || [];
      S.efectos.push({id: anillosId(), nombre: '🍀 Trébol', polaridad: 'buff', activo: true, permanente: true, anillo: true, trebol: true, afortunado: true, afortunadoTodo: true,
        detalle: 'Tu próxima tirada sale como Afortunado: se tira dos veces y vale la mejor. Se va al usarla (Anillo del trébol, una vez por combate).'});
      return ['efectos', 'general'];
    });
  }catch(err){ console.error('El Anillo del trébol:', err); toast('No se pudo usar el trébol'); return; }
  try{ mesaLinea(`🍀 ${nombreDe(a.t)} toca su Anillo del trébol: su próxima tirada sale como Afortunado`, 'recordatorio'); }catch(err){}
  toast('🍀 Tu próxima tirada sale como Afortunado');
  renderTrebolBoton();
}
setInterval(renderTrebolBoton, 1500);
/* 💍 El Anillo de cuero de troll (2026-10-19, dueño; reemplaza a la Armadura indestructible, P196): al terminar el combate, una pieza del equipo que
   el jugador elige recupera 1 punto de durabilidad (`cueroTroll` = cuántos). Lo pregunta la pantalla que maneja a cada personaje, al ver que el mapa
   sale del modo combate. Cerrar el cartel sin elegir no repara nada. */
async function cueroTrollAlTerminar(){
  for(const [, t] of tokens){
    if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) continue;
    if(typeof bnManejo !== 'function' || !bnManejo(t.fichaId)) continue;
    let piezas = null, n = 0, cuantas = 1;
    try{
      await editarPersonajeMapa(t.fichaId, S => {
        n = (S.inventario || []).filter(i => i && i.equipado && !FichaCalculo.itemRoto(i)).reduce((a, i) => Math.max(a, Math.round(num(i.cueroTroll))), 0);
        // 💍 El Bueno (2026-12-09, dueño): dos piezas, 1 punto cada una (`cueroTrollPiezas`).
        cuantas = Math.max(1, (S.inventario || []).filter(i => i && i.equipado && !FichaCalculo.itemRoto(i)).reduce((a, i) => Math.max(a, Math.round(num(i.cueroTrollPiezas))), 0));
        if(n > 0) piezas = (S.inventario || []).filter(it => it && it.equipado && FichaCalculo.durableItem(it) && FichaCalculo.durActual(it) < FichaCalculo.durMax(it))
          .map(it => ({id: it.id, nombre: it.nombre, dur: FichaCalculo.durActual(it), max: FichaCalculo.durMax(it)}));
        return false;   // solo mirar
      });
    }catch(err){ console.error('El Anillo de cuero de troll:', err); continue; }
    if(!(n > 0) || !piezas || !piezas.length) continue;
    const lineas = [];
    for(let vez = 1; vez <= cuantas && piezas.length; vez++){
      const elegido = await new Promise(res => {
        let listo = false;
        const fin = v => { if(listo) return; listo = true; AvisoCombate.cerrar(); res(v); };
        AvisoCombate.mostrar({clave: 'cuero-troll-' + t.fichaId + '-' + vez, icono: '💍', titulo: `${nombreDe(t)}: Anillo de cuero de troll`,
          pasos: [{titulo: 'Terminó el combate', texto: `Elegí qué pieza de tu equipo recupera ${n} punto${n === 1 ? '' : 's'} de durabilidad${cuantas > 1 ? ` (pieza ${vez} de ${cuantas})` : ''}.`}],
          botones: piezas.map(p => ({texto: `${p.nombre} (${p.dur}/${p.max})`, alClic: () => fin(p.id)})), alCerrar: () => fin(null)});
      });
      if(!elegido) break;
      piezas = piezas.filter(p => p.id !== elegido);   // otra pieza la próxima vez
      let linea = '';
      try{
        await editarPersonajeMapa(t.fichaId, S => {
          const it = (S.inventario || []).find(i => i && i.id === elegido);
          if(!it) return false;
          const antes = FichaCalculo.durActual(it), max = FichaCalculo.durMax(it);
          if(antes >= max) return false;
          it.dur = Math.min(max, antes + n); it.durV = Combatiente.DUR_VERSION;
          linea = `${it.nombre}: durabilidad ${antes} → ${it.dur}`;
          return true;
        });
      }catch(err){ console.error('El Anillo de cuero de troll:', err); }
      if(!linea) continue;
      lineas.push(linea);
      try{ mesaLinea(`💍 ${nombreDe(t)}: el Anillo de cuero de troll repara ${linea}`, 'recordatorio'); }catch(err){}
    }
    if(lineas.length) momentoAbrir({tipo: 'reparacion', icono: '💍', titulo: `${t.oculto ? 'Alguien' : nombreDe(t)}: Anillo de cuero de troll`, estado: 'listo', datos: {lineas}});
  }
}
/* 🏁 Lo de «al terminar el combate» (dueño, 2026-10-19: «que se activen cuando el GM apriete Finalizar combate; a los jugadores primero les
   aparecen los anuncios y, una vez resueltos todos, el botín»). El GM, al publicar en «Finalizar combate» (js/18; abrir la ventana es solo una vista previa, 2026-10-30), deja un momento `fin-combate`; cada
   pantalla (js/16) resuelve en orden lo de los personajes que maneja: el equipo que se repara solo, el Anillo de cuero de troll (elegir pieza),
   la Polilla que no se usó y Desarmar trampas. El botín de un jugador (js/12) espera a que termine (`esperarFinDeCombate`). Una vez por combate. */
/* 💨 «Una vez por combate» (P223, dueño, 2026-10-27: «se desbloquea al finalizar el combate»): el GM libera las habilidades de los creeps del mapa
   que ya la usaron (el Segundo aliento). */
async function unaVezAlTerminar(){
  // Los personajes que maneja esta pantalla (el Milagro del Support, 2026-11-07): cada uno libera lo suyo.
  for(const [, t] of tokens){
    if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) continue;
    if(typeof bnManejo !== 'function' || !bnManejo(t.fichaId)) continue;
    try{ await editarPersonajeMapa(t.fichaId, S => { let c = false; (S.habilidades || []).forEach(h => { if(h && h.unaVezUsada){ delete h.unaVezUsada; c = true; } }); return c; }); }
    catch(err){ console.error('No se pudo liberar el «una vez por combate» de un personaje:', err); }
  }
  if(!soyGM) return;
  for(const [id, e] of creepsPriv){
    if(!e || !e.sc || !(e.sc.habilidades || []).some(h => h && h.unaVezUsada)) continue;
    try{ await modificarCreep(id, sc => { (sc.habilidades || []).forEach(h => { if(h) delete h.unaVezUsada; }); }); }
    catch(err){ console.error('No se pudo liberar el «una vez por combate»:', err); }
  }
  // 🗺 El GM mirando otro mapa que el publicado (2026-11-21, pasada de pruebas): `creepsPriv` solo tiene los creeps del mapa que se mira, y los del
  // combate (los del mapa publicado) quedaban sin liberar. Se buscan por los tokens del mapa publicado y se liberan igual.
  try{
    if(typeof mapaActivo === 'undefined' || typeof mapaMostrado === 'undefined' || !mapaActivo || mapaMostrado === mapaActivo || typeof TokensAuto === 'undefined') return;
    const snap = await fbDb.collection(fbRutaCampana(TokensAuto.rutaTokens(mapaActivo))).get();
    const otros = new Set();
    snap.forEach(d => { const t = d.data(); if(t && t.tipo === 'creep' && t.fichaId && !creepsPriv.has(t.fichaId)) otros.add(t.fichaId); });
    for(const id of otros){
      try{
        const p = await fbDb.doc(fbRutaCampana(`creeps/${id}/privado/ficha`)).get();
        if(!p.exists || !String(p.data().json || '').includes('"unaVezUsada"')) continue;
        await modificarCreep(id, sc => { (sc.habilidades || []).forEach(h => { if(h) delete h.unaVezUsada; }); });
      }catch(err){ console.error('No se pudo liberar el «una vez por combate» (creep del mapa publicado):', err); }
    }
  }catch(err){ console.error('No se pudo revisar el «una vez por combate» del mapa publicado:', err); }
}
let finCombateEnCurso = null, finCombateHecho = false;
const finCombateVistos = new Set();
function finCombateMomento(id){
  if(finCombateVistos.has(id) || finCombateHecho) return;
  finCombateVistos.add(id);
  finCombateHecho = true;
  finCombateEnCurso = (async () => {
    try{ await autoRepararAlTerminar(); }catch(err){ console.error('Fin del combate (reparación):', err); }
    try{ await cueroTrollAlTerminar(); }catch(err){ console.error('Fin del combate (cuero de troll):', err); }
    try{ await polillaAlTerminar(); }catch(err){ console.error('Fin del combate (Polilla):', err); }
    try{ await pergaminosAlTerminar(); }catch(err){ console.error('Fin del combate (pergaminos):', err); }
    try{ await unaVezAlTerminar(); }catch(err){ console.error('Fin del combate (una vez por combate):', err); }
    try{ if(typeof desarmarAlTerminar === 'function') await desarmarAlTerminar(true); }catch(err){ console.error('Fin del combate (trampas):', err); }
  })().finally(() => { finCombateEnCurso = null; });
}
async function esperarFinDeCombate(){
  for(let i = 0; i < 2400 && finCombateEnCurso; i++) await finCombateEnCurso.catch(() => {});
}
/* 🩹 El Anillo del curandero (2026-10-19, dueño): dos veces por día, te sacás un estado malo a elección. El botón aparece con los de la Polilla y
   la moneda (comun/flotantes.js) cuando el personaje que maneja esta pantalla lo tiene, le quedan usos hoy y tiene algún estado malo. Los usos
   del día viven en S.meta.curanderoDia / curanderoUsos (el día de js/41). */
function curanderoActivo(){
  const dia = typeof diaActual !== 'undefined' ? diaActual : 0;
  for(const t of tokens.values()){
    if(!t || t.tipo !== 'pj' || !t.fichaId || String(t.fichaId).includes(SEP_INVOCACION)) continue;
    if(typeof bnManejo === 'function' ? !bnManejo(t.fichaId) : t.duenoUid !== (fbUsuario && fbUsuario.uid)) continue;
    const r = (fichasPub.get(t.fichaId) || {}).resumen || {};
    const tope = Math.round(num(r.curandero));
    if(!(tope > 0)) continue;
    const quedan = tope - (num(r.curanderoDia) === dia ? Math.round(num(r.curanderoUsos)) : 0);
    const malos = (r.estados || []).filter(e => e && e.polaridad === 'debuff' && !e.derivado && !e.anillo);
    if(quedan > 0 && malos.length) return {t, quedan, malos, dia};
  }
  return null;
}
function renderCuranderoBoton(){
  const a = curanderoActivo();
  let b = document.getElementById('curandero-flotante');
  if(!a){ if(b){ b.remove(); if(typeof Flotantes !== 'undefined') Flotantes.apilar(); } return; }
  if(!b){
    b = document.createElement('button');
    b.type = 'button'; b.id = 'curandero-flotante';
    b.style.cssText = 'position:fixed;left:16px;bottom:74px;z-index:999998;background:#132a26;color:#bff0e2;border:2px solid #4fbf9a;border-radius:16px;padding:10px 16px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.6)';
    b.onclick = usarCurandero;
    document.body.appendChild(b);
  }
  b.innerHTML = `<div>🩹 Curandero</div><small style="display:block;font-weight:500;font-size:11px;opacity:.9">te quedan ${a.quedan} hoy</small>`;
  if(typeof Flotantes !== 'undefined') Flotantes.apilar();
}
async function usarCurandero(){
  const a = curanderoActivo();
  if(!a) return;
  const v = await Confirmar.elegir(`${nombreDe(a.t)}: ¿qué estado te sacás? (te quedan ${a.quedan} hoy)`, {titulo: 'Anillo del curandero', icono: '🩹', no: 'Cancelar',
    opciones: a.malos.map(e => ({valor: e.nombre, texto: e.nombre, detalle: Combatiente.hastaTxt(e) ? Combatiente.hastaTxt(e) : e.permanente ? 'sin límite' : num(e.turnos) > 0 ? `${fmt(num(e.turnos))} turno${num(e.turnos) === 1 ? '' : 's'}` : ''}))});
  if(!v) return;
  let sacado = '';
  try{
    await editarPersonajeMapa(a.t.fichaId, S => {
      const i = (S.efectos || []).findIndex(e => e && e.nombre === v && e.polaridad === 'debuff' && !e.derivado && !e.origenItem);
      if(i < 0) return false;
      sacado = S.efectos[i].nombre;
      S.efectos.splice(i, 1);
      const m = S.meta || (S.meta = {});
      m.curanderoUsos = num(m.curanderoDia) === a.dia ? Math.round(num(m.curanderoUsos)) + 1 : 1;
      m.curanderoDia = a.dia;
      return ['efectos', 'general'];
    });
  }catch(err){ console.error('El Anillo del curandero:', err); toast('No se pudo usar el curandero'); return; }
  if(!sacado){ toast('Ese estado ya no está'); return; }
  try{ mesaLinea(`🩹 ${nombreDe(a.t)} usa su Anillo del curandero: se saca ${sacado}`, 'recordatorio'); }catch(err){}
  toast(`🩹 Te sacaste ${sacado}`);
  renderCuranderoBoton();
}
setInterval(renderCuranderoBoton, 1500);


/* 🐞 Vaquita de San Antonio (2026-11-10): cuando la vaquita (del consumible o del anillo) espanta un estado malo, Combatiente.vaquitaEspanta avisa acá
   (una vez, fuera de la transacción): la línea en la Mesa y el aviso en la Crónica de esta pantalla (la que aplicó el estado: la del dueño del
   personaje, o la del GM para un creep). El vuelo de la vaquita lo dibuja cada pantalla sola al ver que el estado se fue (js/05). */
window.avisoVaquita = function(info){
  if(!info) return;
  try{ mesaLinea(info.txt); }catch(e){}
  try{ momentoAbrir({tipo: 'vaquita', icono: '🐞', titulo: info.txt.replace(/^🐞\s*/, ''), estado: 'listo',
    resultado: `${info.estado} no entró: la vaquita de San Antonio${info.deAnillo ? ' del anillo' : ''} lo espantó y se fue volando.${info.deAnillo ? ' Vuelve en el próximo combate.' : ''}`}); }
  catch(e){ try{ toast(info.txt); }catch(e2){} }
};
