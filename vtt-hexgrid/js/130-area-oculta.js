/* ---------- 🙈 Un área contra alguien que no se ve (2026-11-22, P263) ----------
   Dueño: «me parece que no se debería abrir el duelo para el atacante. Al personaje en sigilo sí se le debe ofrecer la oportunidad de esquivar,
   si correspondiera, y en el caso de que lo logre, todo eso debería pasar desapercibido por el equipo rival»; y «si el que está escondido tarda
   en hacer su tirada, el juego se frenaría… habría que encontrar alguna forma creativa de resolver eso».
   Cuando un área (hechizo de área, onda, cono, línea) alcanza a alguien que la pantalla que la lanza NO ve (en sigilo, oculto por el GM, en la
   niebla, tapado por una nube…), `dueloElegirAreaMapa` (js/13) lo saca de la cascada de siempre y le arma un área APARTE, de un solo objetivo,
   con `hab.oculta` y la tirada de quien la lanzó ya hecha (`pdgCompartido`, y el daño en `hab.danoCompartido` si es de una tirada para todos):
   - el bando que la lanzó no espera a nadie: su cascada sigue con los que ve (y si no ve a ninguno, «No hay nadie adentro del área», lo mismo que
     si no hubiera nadie);
   - el sub-duelo lleva `grupo.oculto` (comun/duelo.js): solo lo ve quien maneja al escondido o quien lo ve ahora (`dueloVeOculto`), sus líneas de
     la Mesa van marcadas para su bando (js/29) y su círculo violeta solo se dibuja para esas pantallas (`areaOcultaLaVeo`, js/05);
   - si nadie lo resuelve en 40 s, la pantalla del GM lo hace sola (comun/duelo.js, revisarOcultos, con el valor de `dueloValorOculto`).
   Qué no entra (sigue como antes, a la vista): las áreas de aliados, la Tormenta y el Meteoro (su propia secuencia, js/118), los misiles
   repartidos, las zonas con duelo (js/112) y lo que tira el daño contra cada uno. Dudas: P287. */

// ¿Esta habilidad puede ir aparte contra un escondido? (la tirada de quien la lanza se puede hacer de antemano, y el daño también)
function areaOcultable(hab){
  if(!hab || hab.aliados || hab.tormenta || hab.meteoro || hab.reparte || hab.zonaId || hab.soloTirada || hab.tiraCadaUno || hab.esquiva) return false;
  if(!hab.tira || !(hab.tira.stat || hab.tira.formula)) return false;
  if(hab.dano && !hab.dano.diferencia && !areaDanoCompartible(hab)) return false;
  return true;
}
// Quién maneja este token en esta pantalla (su jugador; el GM, sus creeps).
function areaManejoToken(t){
  if(!t || !fbUsuario) return false;
  if(t.tipo === 'creep') return !!soyGM;
  return t.duenoUid === fbUsuario.uid;
}
// Los objetivos que esta pantalla (la de quien lanza el área) no ve. 👁 Sin el ojo del GM (P322, 2026-11-28): con el ojo prendido el escondido
// sigue con su duelo aparte, como con el ojo apagado.
function areaOcultosDe(hab, objetivos){
  if(!areaOcultable(hab) || typeof loVeoAhora !== 'function') return [];
  return (objetivos || []).filter(id => { const t = tokens.get(id); return t && !areaManejoToken(t) && !sinOjo(() => loVeoAhora(t)); });
}

// La tirada de quien lanza el área, hecha ya (sin mostrarla: la cuenta la Mesa de su bando cuando el escondido tira la suya).
async function areaTiroOculto(habL, casteador){
  const c = habL && habL.tira;
  if(!c) return null;
  const limpio = r => r ? {total: Math.max(0, Math.round(num(r.total))), formula: String(r.formula || '').slice(0, 60), rolls: (r.rolls || []).slice(0, 20).map(num), mod: num(r.mod)} : null;
  if(c.formula) return limpio(tirarDados(c.formula));
  const lado = {ref: casteador.ref, tipo: casteador.tipo, nombre: casteador.nombre, uid: casteador.uid, tokenId: casteador.tokenId};
  let f = '';
  try{
    let hk = (typeof bnHooksDuelo === 'function' && bnHooksDuelo(lado)) || (typeof bnHooksDueloInv === 'function' && bnHooksDueloInv(lado)) || (typeof acHooksDuelo === 'function' && acHooksDuelo(lado)) || null;
    if(hk && typeof hk.then === 'function') hk = await hk;
    if(hk && hk.habValor) f = String(hk.habValor({id: '', hab: habL, atacante: lado, defensor: lado}, 'atacante', c.stat) || '');
  }catch(err){ console.error('Área oculta: la tirada de quien la lanza', err); }
  const mitades = (f.match(/÷2/g) || []).length;
  let base = f.replace(/\s*÷2/g, '').trim();
  if(!/d/i.test(base)){   // sin los ganchos: el valor de su stat (el resumen del personaje, o los datos del creep)
    let v = num(base);
    if(!v){
      const t = tokens.get(casteador.tokenId);
      if(t && t.tipo === 'creep'){ const sc = creepPrivadoDe(t.fichaId); v = sc ? num(CreepCalculo.statValor(sc, c.stat)) : 0; }
      else{ const fp = fichasPub.get(String(casteador.ref || '').split(SEP_INVOCACION)[0]); v = fp && fp.resumen ? num(fp.resumen[c.stat]) : 0; }
    }
    const fv = formulaParaValor(Math.max(1, Math.round(Math.max(v, num(c.min)))));
    base = fv ? fv.formula : '1d4';
  }
  const r = tirarDados(base);
  if(!r) return null;
  let total = num(r.total);
  for(let i = 0; i < mitades; i++) total = Math.max(1, Math.floor(total / 2));
  total += num(c.bono);
  return limpio({...r, total, formula: `${r.formula}${' ÷2'.repeat(mitades)}${num(c.bono) ? ` +${num(c.bono)}` : ''}`});
}
// El daño, una tirada (como el de «una tirada para todos» de siempre).
function areaDanoOculto(habL){
  if(!habL || !habL.dano || habL.dano.diferencia || !areaDanoCompartible(habL)) return null;
  const r = tirarDados(habL.dano.formula);
  if(!r) return null;
  const ex = habL.dano.extra && habL.dano.extra.formula ? tirarDados(habL.dano.extra.formula) : null;
  return {crudo: Math.max(0, Math.round(num(r.total))), formula: `${String(r.formula || '').slice(0, 40)} (una tirada para todos)`, rolls: (r.rolls || []).map(num),
    ...(ex ? {extra: {total: Math.max(0, Math.round(num(ex.total))), formula: String(ex.formula || ''), rolls: (ex.rolls || []).map(num)}} : {})};
}
// Un área aparte por cada escondido, con todo listo: corre sola, en paralelo, sin frenar a nadie.
async function areaLanzarOcultos(o){
  const habL = Duelo.limpiarHab(o.hab);
  for(const id of o.ocultos){
    try{
      const pdg = await areaTiroOculto(habL, o.casteador);
      if(!pdg){ console.error('Área oculta: no se pudo hacer la tirada de', o.casteador.nombre); continue; }
      const dc = areaDanoOculto(habL);
      await coleccionAreas().add({
        casteador: o.casteador, hab: {...habL, oculta: true, ...(o.deArea ? {ocultaDe: String(o.deArea).slice(0, 40)} : {}), ...(dc ? {danoCompartido: dc} : {})},
        centro: {col: o.h.col, fila: o.h.fila, ...(o.h.cono ? {cono: true, rot: o.h.rot} : {}), ...(o.h.linea ? {linea: o.h.linea} : {}), mapa: mapaMostrado},
        radio: o.radio, objetivos: [id], duelos: [], indice: 0, estado: AREA_EN_CURSO, pdgCompartido: pdg,
        creadoPor: fbUsuario.uid, creado: firebase.firestore.FieldValue.serverTimestamp(),
      });
    }catch(err){ console.error('Área oculta: no se pudo lanzar contra un escondido', err); }
  }
}

// ¿Esta pantalla ve el duelo de un escondido? Quien lo maneja (el jugador, su personaje o invocación; el GM, sus creeps), el GM con 👁 Revelar lo
// oculto, o quien lo ve ahora (lo mismo que dibuja el mapa). comun/duelo.js ya cuenta a quien lo controla (🎮).
function dueloVeOculto(d){
  const t = d && d.defensor ? tokens.get(d.defensor.tokenId) : null;
  if(!t) return !!(soyGM && d && d.defensor && d.defensor.tipo === 'creep');
  if(areaManejoToken(t)) return true;
  if(soyGM && ojoRevelando) return true;
  return typeof loVeoAhora === 'function' && loVeoAhora(t);
}
// 👁 ¿Lo ve solo porque el GM está revelando lo oculto? (2026-11-24: el cuadro y su botón lo dicen con un 👁; el círculo va en rojo)
const dueloOcultoPorOjo = d => typeof conOjoApagado === 'function' && conOjoApagado(() => !dueloVeOculto(d));
const areaOcultaPorOjo = a => typeof conOjoApagado === 'function' && conOjoApagado(() => !areaOcultaLaVeo(a));
// El círculo de un área contra un escondido: solo para quien ve ese duelo.
function areaOcultaLaVeo(a){
  const id = a && (a.objetivos || [])[0], t = id ? tokens.get(id) : null;
  if(!t) return false;
  return dueloVeOculto({defensor: {tokenId: id, tipo: t.tipo}});
}
// El valor del stat de un lado (para la tirada que hace sola la pantalla del GM cuando el escondido no contesta): el creep, de sus datos; el
// personaje, de su resumen público.
function dueloValorOculto(d, ladoN, stat){
  const lado = d && d[ladoN], t = lado ? tokens.get(lado.tokenId) : null;
  if(!t || !stat) return 0;
  if(t.tipo === 'creep'){ const sc = creepPrivadoDe(t.fichaId); return sc ? num(CreepCalculo.statValor(sc, stat)) : 0; }
  const f = fichasPub.get(String(t.fichaId || '').split(SEP_INVOCACION)[0]);
  return f && f.resumen ? num(f.resumen[stat === 'evasion' ? 'eva' : stat]) : 0;
}

/* ---------- 🙈 Lo que se dispara con el golpe a un escondido, sin delatarlo (2026-11-24, P320, dueño: «como propusiste») ----------
   El daño de un duelo oculto lo aplica la pantalla del GM (comun/duelo.js), y con él saltan los talismanes, los anillos, el Orbe salvaje, la Cabeza
   reducida, el drenaje… que escribían en la Mesa para todos, abrían momentos y mostraban toasts (visto con clics: el diablito de la Botella le avisó
   al GM que el grito le pegó a alguien; la Cabeza reducida nombró al escondido). Mientras se aplica lo de un duelo oculto hay un «contexto»
   (`areaOcultaCon`): cada línea de la Mesa (`mesaLinea`, `mesaPublicar`: comun/mesa.js pregunta a `mesaLineaMarca`) va marcada como las del duelo
   oculto (la ve su bando, el GM con 👁 y quien lo ve), cada momento lleva `datos.escondido` (js/16; a quien va dirigido le llega igual) y, en una
   pantalla que no lo ve, no sale ningún toast (js/01). Lo que le pasa a QUIEN LANZÓ el área pasa igual y le llega con un texto que no dice contra
   quién ni por qué (`areaOcultaAfuera` + los textos de js/53). Si se delata (el daño le saca más que su Sigilo), desde ahí todo normal
   (`areaOcultaDelatado`). */
let areaOcultaCtx = null;
function areaOcultaDe(d){
  if(!d || !d.grupo || !d.grupo.oculto || !d.defensor) return null;
  const tipo = d.defensor.tipo === 'creep' ? 'creep' : 'pj';
  return {tipo, ficha: String(d.defensor.ref || d.defensor.fichaId || '').slice(0, 80), tokenId: String(d.defensor.tokenId || ''), veo: !!dueloVeOculto(d), delatado: false};
}
// ¿Lo de este duelo va marcado? (sí mientras corre lo de un duelo oculto y el escondido no se delató)
function areaOcultaActiva(){ return !!(areaOcultaCtx && !areaOcultaCtx.delatado && !areaOcultaCtx.afuera); }
// Corre `fn` con el contexto del duelo `d` (si no es oculto, igual que siempre). El contexto es de la pantalla entera: para que no marque lo de otro
// duelo que se aplica al mismo tiempo (un área que le pega a uno que se ve y a uno escondido), lo de un escondido espera a que termine lo que está
// corriendo y lo demás espera a que termine lo del escondido (como mucho 8 s cada uno: después sigue igual, para no trabar nada).
let areaOcultaEnCurso = 0;
async function areaOcultaEsperar(cond, ms){
  const t0 = Date.now();
  while(!cond() && Date.now() - t0 < ms) await new Promise(r => setTimeout(r, 120));
}
async function areaOcultaCon(d, fn){ return areaOcultaConCtx(areaOcultaDe(d), fn); }
async function areaOcultaConCtx(c, fn){
  if(!c){
    if(areaOcultaCtx) await areaOcultaEsperar(() => !areaOcultaCtx, 8000);
    areaOcultaEnCurso++;
    try{ return await fn(); }
    finally{ areaOcultaEnCurso--; }
  }
  if(areaOcultaCtx || areaOcultaEnCurso > 0) await areaOcultaEsperar(() => !areaOcultaCtx && areaOcultaEnCurso === 0, 8000);
  const antes = areaOcultaCtx;
  areaOcultaCtx = c;
  try{ return await fn(); }
  finally{
    // 🙈 (prueba 14, 2026-12-04) Si adentro arrancó otra cosa del mismo escondido que sigue sola (el cartel de la zona siguiente, que espera su clic),
    // el contexto queda hasta que termine: antes se soltaba acá y esa otra cosa publicaba sin la marca («Un personaje oculto · Terreno incendiado»).
    if(c.hijos > 0) c.alSoltar = () => { if(areaOcultaCtx === c) areaOcultaCtx = antes; };
    else areaOcultaCtx = antes;
  }
}
/* ---------- 🙈 Un personaje escondido dentro de una zona (2026-11-25, P342, dueño, opción c: «que solamente lo vean los aliados del personaje
   escondido. Cosa que el GM ni siquiera vea que el jugador esté dentro de la nube… lo que no debería saber es dónde, y ya la nube le da esa pista») ----------
   Lo que resuelve la pantalla de quien lo maneja (su tirada para resistir la nube, el daño fijo, el estado que se le aplica solo, la Crónica de la
   zona y sus avisos) va con el mismo contexto que el duelo oculto (P263, P320): la Mesa marcada `oculta-pj:<desde>` con su ficha y los momentos con
   `datos.escondido` (los ven su bando, el GM con 👁 y quien lo vea ahora; js/29). Solo personajes e invocaciones (un creep escondido, como antes) y
   no un token oculto por el GM (ese ya no deja nada). El daño con dados que tira el dueño de la zona en el cuadro del duelo (P326) va aparte
   (`areaOcultaAfuera` en js/08): esa parte sigue en la cola. */
function zonaOcultaDe(t){
  if(!t || t.oculto || t.tipo === 'creep' || typeof escondidoDe !== 'function' || typeof zonaIdDe !== 'function') return null;
  const id = zonaIdDe(t);
  if(!id || !escondidoDe(id)) return null;
  return {tipo: 'pj', ficha: String(t.fichaId || '').slice(0, 80), tokenId: id, veo: typeof loVeoAhora === 'function' ? !!loVeoAhora(t) : true, delatado: false};
}
// Corre `fn` (async) con lo de `t` marcado si está escondido; si no, igual que siempre (sin esperar nada).
function zonaOcultaCon(t, fn){
  if(t && areaOcultaCtx && typeof zonaIdDe === 'function' && areaOcultaCtx.tokenId === zonaIdDe(t)){   // (ya adentro: el cartel de la zona que llama al del Veneno)
    const c0 = areaOcultaCtx;   // (lo de adentro anota que sigue: si quien lo abrió termina antes, el contexto espera a esto — areaOcultaConCtx)
    c0.hijos = (c0.hijos || 0) + 1;
    const fin = () => { c0.hijos--; if(!c0.hijos && c0.alSoltar){ const s = c0.alSoltar; c0.alSoltar = null; s(); } };
    let r;
    try{ r = fn(); }catch(err){ fin(); throw err; }
    return Promise.resolve(r).finally(fin);
  }
  const c = zonaOcultaDe(t);
  return c ? areaOcultaConCtx(c, fn) : fn();
}
// Lo mismo para algo que publica en el momento (un momentoAbrir: la marca se pone antes de su primer await). Si ya hay un contexto, no lo toca.
function zonaOcultaSinc(t, fn){
  const c = areaOcultaCtx ? null : zonaOcultaDe(t);
  if(!c) return fn();
  areaOcultaCtx = c;
  try{ return fn(); }
  finally{ areaOcultaCtx = null; }
}
// ¿Lo que se publica ahora va marcado para este token? (así la línea, que la ven solo los suyos, lo nombra)
function zonaOcultaMarcando(t){ return !!(t && areaOcultaActiva() && typeof zonaIdDe === 'function' && areaOcultaCtx.tokenId === zonaIdDe(t)); }
// Lo que va a la vista aunque se esté aplicando un duelo oculto: lo de quien lanzó (con texto neutro) y el «se delató».
async function areaOcultaAfuera(fn){
  const c = areaOcultaCtx;
  if(!c) return fn();
  const antes = c.afuera;
  c.afuera = true;
  try{ return await fn(); }
  finally{ c.afuera = antes; }
}
// Se delató: desde acá, todo a la vista.
function areaOcultaDelatado(){ if(areaOcultaCtx) areaOcultaCtx.delatado = true; }
// La marca de una línea de la Mesa (comun/mesa.js la pide): `oculta-<pj|creep>:<desde>` y la ficha del escondido, o null.
function mesaLineaMarca(desde){
  if(!areaOcultaActiva()) return null;
  const base = /^[a-z-]{1,20}$/.test(String(desde || '')) && !/^(sin)?oculta-/.test(String(desde)) ? String(desde) : 'recordatorio';
  return {desde: `${areaOcultaCtx.sin ? 'sin' : ''}oculta-${areaOcultaCtx.tipo}:${base}`.slice(0, 40), ficha: areaOcultaCtx.ficha};
}
// Un momento abierto mientras tanto: solo para los que lo ven (js/16 momentoEscondidoVer). Con `ctx.sin` (P311): solo para los que NO lo ven.
function momentoMarcaOculta(datos){
  if(!areaOcultaActiva() || (datos && (datos.escondido || datos.sinEscondido))) return datos;
  return {...(datos || {}), [areaOcultaCtx.sin ? 'sinEscondido' : 'escondido']: {tipo: areaOcultaCtx.tipo, tokenId: areaOcultaCtx.tokenId}};
}
// ¿Esta pantalla se calla (los toasts)? Solo la que no ve al escondido.
function areaOcultaCalla(){ return areaOcultaActiva() && !areaOcultaCtx.veo; }
// ¿Hace falta el texto neutro para quien lanzó? (mientras dure lo de un duelo oculto, aunque se haya delatado no: ahí ya se sabe)
function areaOcultaNeutro(){ return !!(areaOcultaCtx && !areaOcultaCtx.delatado); }

/* ---------- 😈 Lo que le pasa a quien atacó por pegarle a alguien oculto: al final del turno y con una mini explicación (2026-11-29, P420) ----------
   Dueño: «si aparece ese mensaje así sin nadie, va a ser confuso, porque va a parecer que es un error. Entonces, que aparezca una mini explicación:
   había alguien oculto, te hizo esta tirada a escondidas, sacaste uno y el diablito te hace daño. Pero que lo diga de última, al final del turno».
   Mientras se aplica lo de un duelo oculto (`talNeutro`, js/53), el aviso a quien atacó (el diablito de la Botella, el Espejito, el Orbe salvaje con 1,
   el Relicario, la Cruz de plata) lleva `datos.finTurno` (la marca de `NoVisto.finTurnoMarca`: el `paso` del turno en curso, o `sinOrden`) y el texto
   de `NoVisto.ocultoExplica`, que dice que había alguien oculto y qué pasó, sin decir quién ni dónde. La pantalla a la que va (`paraUid`/`paraUids`)
   lo guarda (`ocultoFinRetener`, desde js/16) y lo muestra cuando terminó ese turno y no tiene ningún duelo ni aviso abierto a la vista (sin orden de
   turnos: apenas se libera, a los 3 s); recién ahí entra por `momentoRecibido` como siempre (el cartel con «Aplicar» del diablito, el Aviso al centro de
   los demás). La quemadura del diablito se aplica con ese «Aplicar», así que también queda para el final; el daño del Espejito y del Orbe y la cura del
   Relicario se aplican en el momento (son automáticos) y lo que espera es el aviso. La línea pública de la Mesa del Relicario y la Cruz (`mesaFin`) la
   publica la primera pantalla a la que va, al mostrarlo. Al recargar, lo que no se mostró se recupera (js/16, `ocultoFinRecuperable`). */
function ocultoFinEnCurso(){
  return typeof OrdenTurnos !== 'undefined' && typeof iniciativa !== 'undefined' && Array.isArray(iniciativa.orden) && iniciativa.orden.length > 0
    && OrdenTurnos.enCurso(iniciativa, typeof modoMapa !== 'undefined' ? modoMapa : '');
}
// {finTurno, explica}: lo que viaja con el aviso.
function ocultoFinDatos(que, o){
  return {finTurno: NoVisto.finTurnoMarca(iniciativa, ocultoFinEnCurso()), explica: NoVisto.ocultoExplica(que, o)};
}
// Quién maneja a `t` (a quien le llega el aviso): un creep, los GM; un personaje o una invocación, su jugador (el del control, si lo tiene).
function ocultoFinPara(t){
  if(!t) return [];
  if(t.tipo === 'creep'){ const gms = []; for(const [uid, m] of miembros) if(m && m.gm) gms.push(uid); return gms; }
  return [typeof zonaVenenoJugador === 'function' ? zonaVenenoJugador(t) : t.duenoUid].filter(Boolean);
}
// El aviso a quien atacó (el Relicario, la Cruz de plata): o = {que, icono, titulo, mesa (la línea pública, sin nombrar al escondido), …lo de ocultoExplica}.
async function ocultoFinAvisar(t, o){
  if(!t || !fbUsuario) return;
  const para = ocultoFinPara(t), quien = nombreDe(t);
  if(!para.length){ if(o.mesa) try{ await talLineaAfuera(o.mesa); }catch(err){} return; }
  const fin = ocultoFinDatos(o.que, {...o, quien, creep: t.tipo === 'creep'});
  await momentoAbrir({tipo: 'oculto-fin', icono: o.icono || '🙈', titulo: `${quien} · ${o.titulo || 'Alguien oculto'}`, estado: 'listo', resultado: o.mesa || fin.explica,
    datos: {paraUids: para, aviso: true, tituloAviso: o.titulo || 'Alguien oculto', textoAviso: fin.explica, finTurno: fin.finTurno, ...(o.mesa ? {mesaFin: String(o.mesa).slice(0, 300)} : {})}});
}
const ocultoFinPend = new Map();   // id → {d, llego, finDesde}
const ocultoFinListos = new Set();
const ocultoFinVistoClave = id => `ocultoFinVisto:${typeof FB_CAMPANA !== 'undefined' ? FB_CAMPANA : ''}:${id}`;
function ocultoFinVisto(id){ try{ return !!localStorage.getItem(ocultoFinVistoClave(id)); }catch(err){ return false; } }
function ocultoFinParaMi(d){
  const dt = (d && d.datos) || {};
  return !!fbUsuario && (dt.paraUid === fbUsuario.uid || (Array.isArray(dt.paraUids) && dt.paraUids.includes(fbUsuario.uid)));
}
// ¿Un aviso de antes de entrar que todavía no se mostró? (js/16, al recargar)
function ocultoFinRecuperable(id, d, ms){
  return !!(d && d.datos && d.datos.finTurno && ocultoFinParaMi(d) && !ocultoFinVisto(id) && Date.now() - ms < 2 * 3600 * 1000 && (d.tipo !== 'diablito' || d.estado === 'esperando'));
}
// Desde momentoRecibido (js/16): true = lo guarda para el final del turno (no sigue).
function ocultoFinRetener(id, d){
  const dt = d && d.datos;
  if(!dt || !dt.finTurno || !ocultoFinParaMi(d) || ocultoFinListos.has(id)) return false;
  if(d.tipo === 'diablito' && d.estado !== 'esperando'){ ocultoFinListos.add(id); ocultoFinPend.delete(id); return false; }   // (ya se aplicó en otra pantalla)
  const p = ocultoFinPend.get(id);
  if(p) p.d = d; else ocultoFinPend.set(id, {d, llego: Date.now(), finDesde: 0});
  if(typeof momentosFeed !== 'undefined'){ momentosFeed.delete(id); renderMomentosFeed(); }
  return true;
}
function ocultoFinLibre(){
  const duelo = typeof Duelo !== 'undefined' && Duelo.abiertoId && Duelo.abiertoId();
  const aviso = typeof AvisoCombate !== 'undefined' && AvisoCombate.abierto && AvisoCombate.abierto();
  return !duelo && !aviso;
}
function ocultoFinRevisar(){
  if(!ocultoFinPend.size) return;
  const ahora = {enCurso: ocultoFinEnCurso(), paso: num(iniciativa.paso)}, libre = ocultoFinLibre(), t = Date.now();
  for(const [id, p] of ocultoFinPend){
    const m = p.d.datos.finTurno || {};
    if(!p.finDesde && (m.sinOrden || !ahora.enCurso || Math.round(ahora.paso) !== Math.round(num(m.paso)))) p.finDesde = t;
    if(!NoVisto.finTurnoListo(m, ahora, {libre, esperaMs: t - p.llego, desdeFinMs: p.finDesde ? t - p.finDesde : 0})) continue;
    ocultoFinPend.delete(id); ocultoFinListos.add(id);
    try{ localStorage.setItem(ocultoFinVistoClave(id), '1'); }catch(err){}
    const dt = p.d.datos;
    if(dt.mesaFin && Array.isArray(dt.paraUids) && dt.paraUids[0] === fbUsuario.uid) try{ mesaLinea(dt.mesaFin, 'recordatorio'); }catch(err){}
    try{ momentoRecibido(id, p.d); }catch(err){ console.error('El aviso de alguien oculto:', err); }
    return;   // de a uno: el que sigue, cuando se cierre este
  }
}
setInterval(ocultoFinRevisar, 1000);
