/* =========================================================
   DAR A UN JUGADOR — 🤝 el GM le da un ítem, DDE o despojos a uno o varios personajes (2026-11-21, dueño: «me gustaría que el GM pueda darle un
   ítem del catálogo muy fácilmente a un jugador… tanto desde el mapa como desde GM Tools»; «que sea directo a la mochila, pero que sí le aparezca
   una notificación, que uno ponga aceptar, que no aparezca simplemente en la Mesa, porque eso pasa un poco desapercibido. También doblones del
   espacio, despojos y ítems custom, ítems que uno puede crear en el momento»).

   UNA sola ventana para el mapa y GM Tools:
   - A quién: los personajes de la partida, con casillas (uno o varios).
   - Qué: ítems del catálogo (el filtro de siempre, comun/filtro-catalogo.js, con «Ver» y cuántos; incluye lo subido por el grupo), DDE, despojos
     (normales, mágicos, especiales con nombre) o un ítem nuevo creado en el momento (comun/asistente-item.js).
   - Cómo llega: SIN colección ni reglas nuevas. Es un aviso más en `campanas/<id>/recompensas` (el mismo camino que el fin del combate: lo crea el
     GM, lo aplica una sola vez la pantalla de quien maneja al personaje —el mapa o la ficha—, también si estaba desconectado), marcado
     `regalo: true`. Entra directo a la mochila / DDE / despojos y a quien lo recibe le sale un cartel al centro «🤝 El GM te dio: …» con
     «Aceptar» (solo lo cierra). El GM deja además la línea en la Mesa. Si la mochila queda pasada de ranuras se da igual y se avisa (en el
     cartel y en la Mesa).

   El aviso: {fichaId, duenoUid, nombre, xp: 0, dde, despojos, despojosMagicos, despojosEsp: [{nombre, cantidad}], items: [json, …] (uno por
   unidad, como el botín: así una pantalla con la versión anterior igual los recibe), regalo: true, de, aplicada: false, creado}.

   DarJugador.abrir({catalogo() → ítems, marcados: [fichaId], item, itemN, toast(t), verItem(it) → {titulo, html}}) — la ventana (solo el GM).
   `item` llega ya en la lista (`itemN` unidades, 1 si no se dice).
   DarJugador.aviso(ficha, que, de) → el documento · .texto(que) → «Hacha ×2 · 50 DDE · 3 despojos» · .mesaTexto(nombres, que)
   DarJugador.recibir(S, r) → {partes, lineas, items, pasada} (lo llama Recibidos.recompensa cuando el aviso es un regalo)
   DarJugador.cartel({nombre, de, lineas, pasada, rodillos}) — el cartel de quien recibe (antes giran sus `rodillos`) (si ya hay uno abierto, se suma abajo).
   DarJugador.puerta({gm, propios: [{id, nombre}], abrirGM(), abrirPasar(fichaId), toast}) — 🤝 Dar, el botón del menú de la izquierda (mapa, ficha
   y GM Tools; 2026-11-22, opción A del dueño): el GM va a esta ventana; un jugador, a la de pasar algo de su mochila (comun/intercambio.js). Si hay
   más de un camino (el GM con 🎮 el control de un personaje, o un jugador con varios), un cartelito para elegir. `puertaOpciones(o)` es la lista.
   🎒 Antes de dar (P262 (5), dueño, 2026-11-22: «está bien que la ventana le avise al GM»): por cada personaje marcado se lee su ficha
   (FichaGuardado.cargar) y se prueba lo que se le da en una COPIA (`mochilaTrasDar`, con el mismo `recibir`); si a alguien le va a quedar la
   mochila pasada de ranuras, la ventana lo dice abajo y «🤝 Dar» pregunta «¿Dar igual?». No bloquea (ADN: avisar). Si faltan las piezas, las carga
   solas (`piezasMochila`); si no se puede leer una ficha, dice que no se pudo revisar y deja dar.
   Necesita sesion.js y mesa.js; para recibir, ficha-tienda.js y ficha-equipo.js; la ventana, filtro-catalogo.js (y generador-tiendas.js),
   asistente-item.js y ficha-calculo.js (los bonos del ítem nuevo).
   ========================================================= */
const DarJugador = (() => {
  const DIR = (() => { try{ const c = document.currentScript && document.currentScript.src; return c ? c.replace(/dar-jugador\.js.*$/, '') : '../comun/'; }catch(e){ return '../comun/'; } })();
  const num = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const fmt = n => Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const MAX_UNIDADES = 50;   // por ítem y por vez (cada unidad viaja escrita en el aviso)
  const sinMarca = s => String(s ?? '').replace(/^⚠️\s*/, '');

  /* ---------- Lo que se da: {items: [{item, n}], dde, despojos, magico, especiales: [{nombre, cantidad}]} ---------- */
  // Una copia del ítem para mandar: sin lo que es de la biblioteca ni imágenes pesadas.
  function copia(it){
    const c = structuredClone(it || {});
    delete c._bib; delete c.equipado; delete c.reservado; delete c.reservadoPara; delete c.enMesa; delete c.aMano;
    if(String(c.imagen || '').length > 40000) c.imagen = '';
    c.nombre = sinMarca(c.nombre);
    return c;
  }
  const entero = v => Math.max(0, Math.round(num(v)));
  function limpiar(que){
    que = que || {};
    return {
      items: (que.items || []).filter(x => x && x.item && entero(x.n) > 0).map(x => ({item: x.item, n: Math.min(MAX_UNIDADES, entero(x.n)), ...(x.azar ? {azar: x.azar} : {})})),
      dde: Math.max(0, Math.round(num(que.dde) * 100) / 100),
      despojos: entero(que.despojos), magico: entero(que.magico),
      especiales: (que.especiales || []).map(e => ({nombre: String((e && e.nombre) || '').trim().slice(0, 60), cantidad: entero(e && e.cantidad)})).filter(e => e.nombre && e.cantidad > 0),
    };
  }
  const vacio = que => { const q = limpiar(que); return !q.items.length && !q.dde && !q.despojos && !q.magico && !q.especiales.length; };
  // Las partes en palabras: ['Hacha ×2', '50 DDE', '3 despojos', '1 despojo mágico', '2 × Escama de dragón (despojo especial)'].
  // `secreto`: lo que salió al azar no se nombra (la Mesa lo cuenta recién cuando a quien le tocó le giró el rodillo).
  function partesDe(que, secreto){
    const q = limpiar(que), p = [];
    q.items.forEach(x => p.push(secreto && x.azar ? '🎲 un ítem al azar' : `${sinMarca(x.item.nombre) || 'un ítem'}${x.n > 1 ? ` ×${x.n}` : ''}`));
    if(q.dde) p.push(`${fmt(q.dde)} DDE`);
    if(q.despojos) p.push(`${q.despojos} despojo${q.despojos === 1 ? '' : 's'}`);
    if(q.magico) p.push(`${q.magico} despojo${q.magico === 1 ? ' mágico' : 's mágicos'}`);
    q.especiales.forEach(e => p.push(`${e.cantidad} × ${e.nombre} (despojo especial)`));
    return p;
  }
  const texto = que => partesDe(que).join(' · ');
  const lista = nombres => nombres.length <= 1 ? (nombres[0] || '') : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
  // La línea de la Mesa (la escribe el GM al dar).
  function mesaTexto(nombres, que){
    const varios = nombres.length > 1;
    return `🤝 El GM le${varios ? 's' : ''} dio a ${lista(nombres)}${varios ? ' (a cada uno)' : ''}: ${partesDe(que, true).join(', ')}`;
  }
  // El aviso que se deja en `recompensas` para un personaje (sin la hora, que la pone quien escribe).
  function aviso(ficha, que, de){
    const q = limpiar(que), items = [];
    // 🎰 Lo que salió al azar viaja con su rodillo: lo ve girar solo quien lo recibe, cuando el GM ya lo aprobó (N43, dueño, 2026-12-24).
    const rodillos = q.items.filter(x => x.azar).slice(0, 10).map(x => ({titulo: '🎰 Un ítem al azar', subtitulo: `Para ${String(ficha.nombre || 'vos').slice(0, 60)}`, opciones: x.azar.opciones, elegido: x.azar.elegido}));
    q.items.forEach(x => { const js = JSON.stringify(copia(x.item)); for(let i = 0; i < x.n; i++) items.push(js); });
    return {fichaId: String(ficha.id), duenoUid: String(ficha.duenoUid || ''), nombre: String(ficha.nombre || '').slice(0, 60), xp: 0, dde: q.dde, despojos: q.despojos,
      ...(q.magico ? {despojosMagicos: q.magico} : {}), ...(q.especiales.length ? {despojosEsp: q.especiales} : {}), ...(items.length ? {items} : {}), ...(rodillos.length ? {rodillos} : {}),
      regalo: true, de: String(de || 'El GM').slice(0, 60), aplicada: false};
  }

  /* ---------- 🎲 Al azar (2026-12-17, dueño: «un botón para dar un item al azar, que uno pueda configurar si es un item equipable del catálogo, un
     consumible, o qué. Y que al activarlo aparezca el rodillo con nombres y muestre el resultado. También que tenga chances de acuerdo a la rareza»;
     «lo ven los jugadores»; «antes de girar uno elige: reciben todos o alguno en particular. Puede que cada uno reciba un item al azar distinto»).
     Primero se tira la calidad (las chances, cargadas por el nivel del grupo con la escala común, comun/escala-calidad.js, y retocables) y después un ítem de esa calidad y ese tipo. Si no hay ninguno de esa calidad, la más cercana (primero para abajo; una más alta que las que tienen chance, solo si no hay otra cosa). Quedan afuera los
     trofeos, los consumibles a mano y lo que no va en tiendas (archivo, solo botín). ---------- */
  const TIER_COLOR = {'Común': '#9A867E', 'Buena Calidad': '#A8C256', 'Raro': '#5B8DBE', 'Excepcional': '#E0A458', 'Legendario': '#9B7BD4', 'A definir': '#D4574E'};
  const AZAR_TIERS = ['Común', 'Buena Calidad', 'Raro', 'Excepcional', 'Legendario'];
  const azarNivel = n => EscalaCalidad.tabla(n);
  const AZAR_TIPOS = {equipable: '⚔ Equipable', consumible: '🧪 Consumible', trampa: '🪤 Trampa', todo: '🎲 Cualquiera'};
  const AZAR_PARTES = {arma: 'Armas', distancia: 'A distancia', especial: 'Varitas y báculos', escudo: 'Escudos', orbe: 'Talismanes', torso: 'Torso',
    cabeza: 'Cabeza', manos: 'Manos', piernas: 'Piernas', pies: 'Pies', cinturon: 'Cinturón', mochila: 'Mochila', carcaj: 'Carcajes', anillo: 'Anillos'};
  const AZAR_PUNTO = {'Común': '⚪', 'Buena Calidad': '🟢', 'Raro': '🔵', 'Excepcional': '🟠', 'Legendario': '🟣'};
  // Qué es un ítem (la misma clasificación de las tiendas; sin el generador cargado, la misma cuenta acá).
  function azarParte(it){
    if(typeof GeneradorTiendas !== 'undefined' && GeneradorTiendas.parteDe) return GeneradorTiendas.parteDe(it);
    const t = String((it && it.tipoItem) || '');
    if(t === 'consumibles' || (it && it.consumible)) return it.trampaDatos ? 'trampa' : 'consumible';
    if(t.startsWith('armadura')) return 'torso';
    if(t.startsWith('arma')) return it.especial ? 'especial' : it.armaDeRango ? 'distancia' : 'arma';
    if(t.startsWith('escudo')) return it.orbe ? 'orbe' : 'escudo';
    if(t === 'anillos') return 'anillo';
    return ['cabeza', 'manos', 'piernas', 'pies', 'cinturon', 'mochila', 'carcaj'].includes(t) ? t : 'otro';
  }
  // Los ítems que pueden salir: {tipo: 'equipable'|'consumible'|'trampa'|'todo', parte: '' | una de AZAR_PARTES}.
  function azarPool(items, cfg){
    cfg = cfg || {};
    const tipo = AZAR_TIPOS[cfg.tipo] ? cfg.tipo : 'equipable', parte = AZAR_PARTES[cfg.parte] ? cfg.parte : '';
    return (items || []).filter(it => {
      if(!it || !it.nombre || !AZAR_TIERS.includes(it.tier) || it.archivo || it.soloBotin || it.trofeo || it.consumoAMano) return false;
      const p = azarParte(it);
      if(p === 'otro') return false;
      const esCons = p === 'consumible' || p === 'trampa';
      if(tipo === 'equipable' && (esCons || (parte && p !== parte))) return false;
      if(tipo === 'consumible' && p !== 'consumible') return false;
      if(tipo === 'trampa' && p !== 'trampa') return false;
      return true;
    });
  }
  // Las chances limpias (5 números ≥ 0); sin ninguna, las del nivel 1.
  function azarPesos(p){
    const L = AZAR_TIERS.map((_, i) => Math.max(0, num(p && p[i])));
    return L.some(x => x > 0) ? L : azarNivel(1);
  }
  // La calidad: tira con las chances. → {tier, i}
  function azarTier(pesos, o){
    o = o || {};
    const R = o.rnd || Math.random, P = azarPesos(pesos), tot = P.reduce((a, b) => a + b, 0);
    let x = R() * tot, i = 0;
    for(; i < P.length - 1; i++){ if(x < P[i]) break; x -= P[i]; }
    i = Math.min(i, EscalaCalidad.topeDe(P));
    return {tier: AZAR_TIERS[i], i};
  }
  // Por dónde se busca si no hay de la calidad `i`: la más cercana entre las que tienen chance (primero para abajo) y, si no, las más altas.
  function azarOrden(pesos, i){
    const max = EscalaCalidad.topeDe(azarPesos(pesos));
    return [...EscalaCalidad.orden(i, max), ...AZAR_TIERS.map((_, k) => k).filter(k => k > max)];
  }
  // Las chances de verdad, con lo que hay para sortear: lo de una calidad sin ítems pasa a la que la reemplaza. → 5 números que suman 100
  function azarChances(pool, pesos){
    const P = azarPesos(pesos), tot = P.reduce((a, b) => a + b, 0), hay = AZAR_TIERS.map(t => (pool || []).some(it => it.tier === t)), r = [0, 0, 0, 0, 0];
    P.forEach((p, i) => { const k = p > 0 ? azarOrden(P, i).find(k => hay[k]) : undefined; if(k !== undefined) r[k] += p / tot * 100; });
    return r;
  }
  // El ítem: la calidad y uno de esa calidad (si no hay, por azarOrden). → {item, tier, buscado} | null
  function azarElegir(pool, pesos, o){
    o = o || {};
    if(!pool || !pool.length) return null;
    const R = o.rnd || Math.random, t = azarTier(pesos, {...o, rnd: R});
    for(const k of azarOrden(pesos, t.i)){
      const de = pool.filter(it => it.tier === AZAR_TIERS[k]);
      if(de.length) return {item: de[Math.floor(R() * de.length)], tier: AZAR_TIERS[k], buscado: t.tier};
    }
    return null;
  }
  // Las opciones del rodillo: el que salió y hasta `n` más del mismo pool (de varias calidades), con su color. → {opciones, elegido}
  function azarRodillo(pool, res, o){
    o = o || {};
    const R = o.rnd || Math.random, n = Math.max(4, o.n || 22);
    const otros = pool.filter(it => it !== res.item).map(it => ({it, k: R()})).sort((a, b) => a.k - b.k).slice(0, n).map(x => x.it);
    const lista = [...otros], elegido = Math.floor(R() * (lista.length + 1));
    lista.splice(elegido, 0, res.item);
    const op = it => ({nombre: `${AZAR_PUNTO[it.tier] || ''} ${sinMarca(it.nombre)}`.trim(), color: TIER_COLOR[it.tier] || '',
      detalle: String(it.detalle || '').split('\n')[0].split('⚙')[0].trim().slice(0, 180),
      extra: `${it.tier}${AZAR_PARTES[azarParte(it)] ? ` · ${AZAR_PARTES[azarParte(it)]}` : ''}`});
    const opciones = lista.map(op);
    if(res.tier !== res.buscado) opciones[elegido].extra += ` · (no había de ${res.buscado})`;
    return {opciones, elegido};
  }

  /* ---------- Recibir (la pantalla de quien maneja al personaje: el mapa o la ficha) ---------- */
  // Los ítems del aviso, juntando las unidades iguales: [{item, n}].
  function itemsDe(r){
    const cuenta = new Map();
    (Array.isArray(r.items) ? r.items : []).forEach(js => { if(typeof js === 'string') cuenta.set(js, (cuenta.get(js) || 0) + 1); });
    const out = [];
    cuenta.forEach((n, js) => { try{ const item = JSON.parse(js); if(item && typeof item === 'object') out.push({item, n}); }catch(e){} });
    return out;
  }
  function recibir(S, r){
    r = r || {};
    S.meta = S.meta || {}; S.loot = S.loot || {}; S.inventario = S.inventario || [];
    const items = itemsDe(r), especiales = (Array.isArray(r.despojosEsp) ? r.despojosEsp : []).map(e => ({nombre: String((e && e.nombre) || '').trim(), cantidad: entero(e && e.cantidad)})).filter(e => e.nombre && e.cantidad > 0);
    const que = {items, dde: num(r.dde), despojos: num(r.despojos), magico: num(r.despojosMagicos), especiales};
    items.forEach(({item, n}) => {
      const base = structuredClone(item);
      if(base.consumible){ delete base.id; FichaTienda.agregarConsumible(S, base, n); return; }   // se apila con los iguales
      for(let i = 0; i < n; i++){
        const nuevo = structuredClone(base);
        if(base.id) nuevo.catId = base.id;   // de qué ítem del catálogo salió (↻ Actualizar desde el catálogo)
        nuevo.id = uid(); nuevo.equipado = false; nuevo.unidades = 1; nuevo.ranuras = base.ranuras ?? 1;
        S.inventario.push(nuevo);
      }
    });
    if(que.dde > 0) S.meta.dde = Math.round((num(S.meta.dde) + que.dde) * 100) / 100;
    if(que.despojos > 0) S.loot.normal = num(S.loot.normal) + entero(que.despojos);
    if(que.magico > 0) S.loot.magico = num(S.loot.magico) + entero(que.magico);
    especiales.forEach(e => {
      S.loot.especial = Array.isArray(S.loot.especial) ? S.loot.especial : [];
      const clave = e.nombre.toLowerCase();
      let l = S.loot.especial.find(x => String(x.nombre || '').trim().toLowerCase() === clave);
      if(!l){ l = {id: uid(), nombre: e.nombre, cantidad: 0}; S.loot.especial.push(l); }
      l.cantidad = num(l.cantidad) + e.cantidad;
    });
    // ¿Quedó la mochila pasada de ranuras? Se da igual: se avisa (ADN: avisar, no bloquear).
    let pasada = null;
    if(items.length){
      try{ const cap = FichaEquipo.capMochila(S), usada = FichaEquipo.mochilaUsada(S); if(cap > 0 && usada > cap) pasada = {usada, cap}; }catch(e){}
    }
    const lineas = [];
    items.forEach(x => lineas.push({icono: '🎒', texto: `${sinMarca(x.item.nombre) || 'Un ítem'}${x.n > 1 ? ` ×${x.n}` : ''}`, nota: 'ya está en tu mochila', item: x.item}));
    if(que.dde > 0) lineas.push({icono: '💰', texto: `+${fmt(que.dde)} DDE`});
    if(que.despojos > 0) lineas.push({icono: '🦴', texto: `+${entero(que.despojos)} despojo${entero(que.despojos) === 1 ? '' : 's'}`});
    if(que.magico > 0) lineas.push({icono: '✨', texto: `+${entero(que.magico)} despojo${entero(que.magico) === 1 ? ' mágico' : 's mágicos'}`});
    especiales.forEach(e => lineas.push({icono: '💎', texto: `+${e.cantidad} × ${e.nombre}`, nota: 'despojo especial'}));
    return {partes: partesDe(que), lineas, items: items.map(x => sinMarca(x.item.nombre) || '?'), pasada, de: String(r.de || 'El GM'),
      rodillos: (Array.isArray(r.rodillos) ? r.rodillos : []).filter(x => x && Array.isArray(x.opciones) && x.opciones.length)};
  }
  /* 🎒 ¿Cómo le queda la mochila a ese personaje si recibe `que`? Se prueba en una copia (no toca S). → {usada, cap, antes, pasada} o null (sin ítems). */
  function mochilaTrasDar(S, que){
    const q = limpiar(que);
    if(!S || !q.items.length) return null;
    const antes = FichaEquipo.mochilaUsada(S), cap = FichaEquipo.capMochila(S);
    const c = structuredClone(S);
    recibir(c, aviso({id: 'prueba'}, q, 'El GM'));
    const usada = FichaEquipo.mochilaUsada(c);
    // ⚖ (2026-11-23, P312) cada ranura de más pesa 1: el sobrepeso de antes y de después
    let sobre = null;
    try{ const c0 = FichaCalculo.calcular(S), c1 = FichaCalculo.calcular(c); sobre = {antes: c0.sobrecarga, despues: c1.sobrecarga}; }catch(e){}
    return {usada, cap, antes, pasada: cap > 0 && usada > cap, sobre};
  }
  const mochilaAvisoTxt = (nombre, m) => `A ${nombre} le va a quedar la mochila pasada: ${fmt(m.usada)} de ${fmt(m.cap)} ranuras${m.antes > m.cap ? ' (ya estaba pasada)' : ''}.`
    + (m.sobre && m.sobre.despues > m.sobre.antes ? ` Cada ranura de más pesa 1: ${m.sobre.antes > 0 ? `su sobrepeso sube de ${fmt(m.sobre.antes)} a ${fmt(m.sobre.despues)}` : `queda con sobrepeso ${fmt(m.sobre.despues)}`}.` : '');
  // Las piezas para leer una ficha y medir su mochila (GM Tools no las carga con la página).
  const cargadas = new Map();
  function cargarScript(src){
    if(cargadas.has(src)) return cargadas.get(src);
    const p = new Promise((ok, mal) => { const s = document.createElement('script'); s.src = DIR + src; s.onload = ok; s.onerror = () => mal(new Error('No se pudo cargar ' + src)); document.head.appendChild(s); });
    cargadas.set(src, p);
    return p;
  }
  async function piezasMochila(){
    if(typeof FichaCalculo === 'undefined' || typeof CATALOGO_BASE === 'undefined') throw new Error('faltan ficha-calculo.js / catalogo.js');
    if(typeof FichaGuardado === 'undefined') await cargarScript('ficha-guardado.js?v=excj1215');
    if(typeof FichaEquipo === 'undefined') await cargarScript('ficha-equipo.js?v=oleo1217');
    if(typeof FichaTienda === 'undefined') await cargarScript('ficha-tienda.js?v=20261120carcaj2');
  }
  // Lee el personaje (una vez por ventana). → S o null.
  async function leerPersonaje(id){
    await piezasMochila();
    const l = await FichaGuardado.cargar(fbDb, fbRutaCampana(`fichas/${id}`), {mezclarCatalogo: false});
    return l ? l.S : null;
  }
  const pasadaTexto = p => p ? `Tu mochila quedó pasada: ${fmt(p.usada)} de ${fmt(p.cap)} ranuras. Lo recibiste igual: acomodala cuando puedas (cada ranura de más pesa 1 y puede darte sobrepeso).` : '';

  /* ---------- El cartel de quien recibe ---------- */
  const CSS = `
.dj-cartel-fondo{position:fixed;inset:0;z-index:99200;background:rgba(6,8,14,.66);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.dj-cartel{width:min(520px,100%);max-height:90vh;overflow:auto;background:#1b1622;border:2px solid #E0A458;border-radius:16px;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#EDE3D2;padding:20px 22px;text-align:center}
.dj-cartel .dj-regalo{font-size:46px;line-height:1}
.dj-cartel h3{margin:6px 0 2px;font-size:22px;color:#F3C77A;font-weight:700}
.dj-cartel .dj-para{font-size:13px;color:#B9A796;margin-bottom:12px}
.dj-cartel .dj-tanda{border-top:1px dashed #4a3d4a;padding-top:10px;margin-top:10px}
.dj-cartel .dj-tanda:first-of-type{border-top:0;padding-top:0;margin-top:0}
.dj-cartel .dj-linea{display:flex;align-items:baseline;gap:9px;text-align:left;background:#251e2e;border:1px solid #3d3247;border-radius:10px;padding:8px 12px;margin:6px 0;font-size:16px}
.dj-cartel .dj-linea b{font-weight:700}
.dj-cartel .dj-linea small{color:#B9A796;font-size:12px;margin-left:auto;white-space:nowrap}
.dj-cartel .dj-detalle{display:block;font-size:12px;color:#B9A796;font-weight:400;margin-top:2px}
.dj-cartel .dj-aviso{background:rgba(212,87,78,.16);border:1px solid #D4574E;border-radius:10px;padding:8px 12px;margin-top:8px;font-size:13.5px;text-align:left;color:#F5C6C1}
.dj-cartel button{margin-top:16px;background:#E0A458;color:#1b1622;border:0;border-radius:10px;padding:10px 34px;font-size:16px;font-weight:700;cursor:pointer}
.dj-cartel button:hover{filter:brightness(1.08)}

.dj-fondo{position:fixed;inset:0;z-index:94;background:rgba(6,8,14,.7);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
  --paper:#EDE3D2;--muted:#9A867E;--line:#3B2E34;--copper:#C98545;--danger:#D4574E}
.dj{width:min(1080px,100%);height:min(860px,94vh);display:flex;flex-direction:column;background:#1b1622;border:1px solid #4a3d4a;border-radius:14px;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#EDE3D2;font-size:14px}
.dj *{box-sizing:border-box}
.dj header{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #3B2E34}
.dj header h3{margin:0;font-size:19px;flex:1;color:#F3C77A}
.dj button{font:inherit;cursor:pointer;border-radius:8px;border:1px solid #4a3d4a;background:#2a2233;color:#EDE3D2;padding:5px 11px}
.dj button:hover{border-color:#C98545}
.dj button:disabled{opacity:.5;cursor:default}
.dj button.dj-pri{background:#E0A458;border-color:#E0A458;color:#1b1622;font-weight:700;padding:9px 22px;font-size:15px}
.dj input[type=number],.dj input[type=text]{font:inherit;background:#120e17;border:1px solid #4a3d4a;border-radius:8px;color:#EDE3D2;padding:6px 9px}
.dj input[type=number]{width:92px}
.dj .dj-cuerpo{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:12px 16px;overflow:hidden}
.dj .dj-tit{font-family:"Space Mono",monospace;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:#C98545;margin-bottom:5px}
.dj .dj-quien{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.dj .dj-pj{display:inline-flex;align-items:center;gap:7px;padding:5px 12px 5px 8px;border:1px solid #4a3d4a;border-radius:999px;background:#241d2c;cursor:pointer;user-select:none}
.dj .dj-pj.on{border-color:#E0A458;background:rgba(224,164,88,.18)}
.dj .dj-pj input{accent-color:#E0A458;width:16px;height:16px;margin:0}
.dj .dj-pj small{color:#9A867E}
.dj .dj-tabs{display:flex;gap:6px;flex-wrap:wrap}
.dj .dj-tabs button.on{background:#3a2d24;border-color:#E0A458;color:#F3C77A;font-weight:700}
.dj .dj-panel{flex:1;min-height:0;overflow:auto;border:1px solid #3B2E34;border-radius:10px;padding:10px 12px;background:#17121d}
.dj .dj-lista{margin-top:8px;display:flex;flex-direction:column;gap:5px}
.dj .dj-item{border:1px solid #3B2E34;border-radius:9px;background:#201927;padding:7px 10px}
.dj .dj-item-cab{display:flex;align-items:center;gap:9px}
.dj .dj-item-nombre{font-weight:600;flex:1;min-width:0}
.dj .dj-item-nombre small{display:block;color:#9A867E;font-weight:400;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dj .dj-tier{font-size:11px;border:1px solid currentColor;border-radius:999px;padding:1px 8px;white-space:nowrap}
.dj .dj-ver{margin-top:8px;border-top:1px dashed #3B2E34;padding-top:6px}
.dj .dj-nota{color:#9A867E;font-size:12.5px;line-height:1.45}
.dj .dj-fila{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0}
.dj .dj-fila label{min-width:150px}
.dj .dj-canasta{border:1px solid #E0A458;border-radius:10px;padding:9px 12px;background:rgba(224,164,88,.07);max-height:26%;overflow:auto}
.dj .dj-can-fila{display:flex;align-items:center;gap:8px;padding:3px 0}
.dj .dj-can-fila span.n{flex:1;min-width:0}
.dj .dj-can-fila button{padding:1px 9px}
.dj .dj-can-fila input{width:64px;padding:3px 6px;text-align:center}
.dj footer{display:flex;align-items:center;gap:12px;padding:11px 16px;border-top:1px solid #3B2E34}
.dj footer .dj-resumen{flex:1;color:#B9A796;font-size:13px}
.dj .dj-mochila{background:rgba(212,87,78,.16);border:1px solid #D4574E;border-radius:10px;padding:8px 12px;margin-top:8px;font-size:13.5px;color:#F5C6C1}
.dj .view-wrap{display:flex}.dj .view-image-wrap{display:none}.dj .view-info{flex:1;min-width:0}
.dj .view-title{display:none}.dj .view-lines{display:flex;flex-direction:column;gap:3px}
.dj .view-line{display:flex;justify-content:space-between;gap:10px;font-size:12.5px}
.dj .view-label{color:#9A867E;flex:none}.dj .view-value{text-align:right}
.dj .view-detalle{padding:7px 0 0;font-size:12.5px;line-height:1.5;color:#DCCFC5;white-space:pre-wrap}
.dj .view-detalle .view-label{display:block;color:#C98545;font-size:10px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:3px}
.dj .view-narrativa{font-style:italic;color:#B9A796}
.dj .dj-az-fila{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:6px 0 10px}
.dj .dj-az-fila > b{min-width:120px;font-size:13px;color:#DCCFC5}
.dj .dj-az-fila button.on{background:#3a2d24;border-color:#E0A458;color:#F3C77A;font-weight:700}
.dj .dj-az-fila select{font:inherit;background:#120e17;border:1px solid #4a3d4a;border-radius:8px;color:#EDE3D2;padding:5px 8px}
.dj .dj-az-pct{display:inline-flex;align-items:center;gap:5px;border:1px solid #3B2E34;border-radius:9px;padding:3px 8px;background:#201927}
.dj .dj-az-pct input{width:62px;padding:3px 6px;text-align:center}
.dj .dj-az-girar{font-size:17px;padding:11px 28px}
.dj .dj-az-pool{color:#9A867E;font-size:12.5px;margin-left:8px}
.dj.dj-puerta{width:min(520px,94vw);height:auto;max-height:90vh}
.dj-puerta .dj-cuerpo{display:flex;flex-direction:column;gap:10px}
.dj-puerta-op{display:flex;flex-direction:column;gap:4px;text-align:left;padding:12px 14px;border:1px solid #3A2F2B;border-radius:10px;background:#1C1719;color:#F2E8DC;cursor:pointer;font:inherit}
.dj-puerta-op:hover,.dj-puerta-op:focus{border-color:#C98545;background:#261E1F;outline:none}
.dj-puerta-op b{font-size:14px}
.dj-puerta-op small{color:#B9A796;font-size:12px;line-height:1.4}
`;
  function estilos(){
    if(typeof document === 'undefined' || document.getElementById('dar-jugador-css')) return;
    const s = document.createElement('style');
    s.id = 'dar-jugador-css';
    s.textContent = CSS + (typeof ItemCorto !== 'undefined' && ItemCorto.CSS ? ItemCorto.CSS : '');
    document.head.appendChild(s);
  }
  // El HTML de una tanda del cartel (lo que llegó en un aviso).
  function tandaHtml(o){
    const lineas = (o.lineas || []).map(l => {
      const det = l.item && l.item.detalle ? `<span class="dj-detalle">${esc(String(l.item.detalle).split('\n')[0].slice(0, 160))}</span>` : '';
      return `<div class="dj-linea"><span>${l.icono || '🤝'}</span><span><b>${esc(l.texto)}</b>${det}</span>${l.nota ? `<small>${esc(l.nota)}</small>` : ''}</div>`;
    }).join('');
    return `<div class="dj-tanda"><div class="dj-para">${esc(o.de || 'El GM')} le dio a <b>${esc(o.nombre || 'tu personaje')}</b>:</div>${lineas}
      ${o.pasada ? `<div class="dj-aviso">⚠ ${esc(pasadaTexto(o.pasada))}</div>` : ''}</div>`;
  }
  let cartelAbierto = null, colaRodillos = Promise.resolve();
  // Con `rodillos` (lo que salió al azar), primero giran, uno por uno, y recién después sale el cartel. → promesa: cuando ya se vio el cartel.
  function cartel(o){
    if(typeof document === 'undefined') return Promise.resolve();
    const rods = (o && o.rodillos) || [];
    if(!rods.length){ cartelMostrar(o); return Promise.resolve(); }
    colaRodillos = colaRodillos.then(async () => {
      try{
        if(typeof Rodillo === 'undefined') await cargarScript('rodillo.js?v=azar1217');
        for(const rod of rods){
          for(let i = 0; i < 120 && document.getElementById('rodillo-fondo'); i++) await new Promise(r => setTimeout(r, 500));   // (hay otro abierto: espera)
          await Rodillo.girar({...rod, auto: true, aplicar: '✔ Aceptar'});
          const op = rod.opciones[rod.elegido];
          if(op && typeof mesaLinea === 'function') Promise.resolve(mesaLinea(`🎲 A ${o.nombre || 'un personaje'} le tocó al azar: ${op.nombre}`, 'recordatorio', o.nombre)).catch(() => {});
        }
      }catch(err){ console.error('No se pudo mostrar el rodillo de lo recibido:', err); }
      cartelMostrar(o);
    });
    return colaRodillos;
  }
  function cartelMostrar(o){
    estilos();
    if(cartelAbierto && cartelAbierto.isConnected){   // llegó otro mientras este seguía abierto: se suma abajo
      cartelAbierto.querySelector('.dj-tandas').insertAdjacentHTML('beforeend', tandaHtml(o));
      return;
    }
    const fondo = document.createElement('div');
    fondo.className = 'dj-cartel-fondo';
    fondo.innerHTML = `<div class="dj-cartel" role="dialog" aria-modal="true"><div class="dj-regalo">🤝</div><h3>${esc(o.de || 'El GM')} te dio algo</h3>
      <div class="dj-tandas">${tandaHtml(o)}</div><button type="button" data-dj-aceptar>✔ Aceptar</button></div>`;
    fondo.querySelector('[data-dj-aceptar]').onclick = () => { fondo.remove(); if(cartelAbierto === fondo) cartelAbierto = null; };
    document.body.appendChild(fondo);
    cartelAbierto = fondo;
    setTimeout(() => { const b = fondo.querySelector('[data-dj-aceptar]'); if(b) try{ b.focus(); }catch(e){} }, 30);
  }

  /* ---------- 🤝 Dar: la puerta del menú de la izquierda (2026-11-22, dueño, opción A: «un solo botón 🤝 Dar… que abre una ventana distinta
     según quién lo toca») ----------
     Los caminos: el GM, «🤝 Dar como GM» (esta ventana: catálogo, DDE, despojos, ítem nuevo; llega directo); cada personaje que maneja esta
     pantalla (el suyo, o el que el GM tiene con 🎮 el control), «🤝 Pasar algo de la mochila de X» (comun/intercambio.js: ofrecer / aceptar).
     → [{tipo: 'gm'} | {tipo: 'pasar', id, nombre}]. Uno solo: se abre directo; varios: se elige; ninguno: se avisa. */
  function puertaOpciones(o){
    o = o || {};
    const L = [];
    if(o.gm) L.push({tipo: 'gm'});
    (o.propios || []).filter(p => p && p.id).forEach(p => L.push({tipo: 'pasar', id: String(p.id), nombre: String(p.nombre || 'tu personaje')}));
    return L;
  }
  let puertaAbierta = null;
  function puertaCerrar(){ if(puertaAbierta){ puertaAbierta.remove(); puertaAbierta = null; } }
  function puerta(o){
    o = o || {};
    const toast = t => { try{ (o.toast || (typeof window.toast === 'function' ? window.toast : () => {}))(t); }catch(e){} };
    const ir = x => { puertaCerrar(); if(x.tipo === 'gm') o.abrirGM && o.abrirGM(); else o.abrirPasar && o.abrirPasar(x.id); };
    const L = puertaOpciones(o);
    if(!L.length){ toast(o.sinNada || 'Para pasarle algo a un colega, primero abrí o poné tu personaje'); return; }
    if(L.length === 1){ ir(L[0]); return; }
    if(typeof document === 'undefined') return;
    estilos();
    puertaCerrar();
    const fondo = document.createElement('div');
    fondo.className = 'dj-fondo dj-puerta-fondo';
    fondo.innerHTML = `<div class="dj dj-puerta" role="dialog" aria-modal="true">
      <header><h3>🤝 Dar</h3><button type="button" data-djp="cerrar">Cerrar</button></header>
      <div class="dj-cuerpo">${L.map((x, i) => x.tipo === 'gm'
        ? `<button type="button" class="dj-puerta-op" data-djp-op="${i}"><b>🤝 Dar como GM</b><small>Un ítem del catálogo, DDE, despojos o un ítem nuevo, a uno o varios personajes. Les llega directo, con su cartel.</small></button>`
        : `<button type="button" class="dj-puerta-op" data-djp-op="${i}"><b>🤝 Pasar algo de la mochila de ${esc(x.nombre)}</b><small>Ítems, DDE o despojos de ${esc(x.nombre)} a otro personaje: le llega un aviso para aceptarlo o rechazarlo.</small></button>`).join('')}</div></div>`;
    fondo.addEventListener('click', e => {
      if(e.target === fondo){ puertaCerrar(); return; }
      const b = e.target.closest('button'); if(!b) return;
      if(b.dataset.djp === 'cerrar'){ puertaCerrar(); return; }
      if(b.dataset.djpOp !== undefined){ const x = L[num(b.dataset.djpOp)]; if(x) ir(x); }
    });
    fondo.addEventListener('keydown', e => { if(e.key === 'Escape'){ e.stopPropagation(); puertaCerrar(); } });
    document.body.appendChild(fondo);
    puertaAbierta = fondo;
    setTimeout(() => { const b = fondo.querySelector('[data-djp-op]'); if(b) try{ b.focus(); }catch(e){} }, 30);
  }

  /* ---------- Dar (el GM) ---------- */
  // Deja un aviso por personaje (un solo lote) y la línea en la Mesa. → {ok, nombres} | {error}.
  // `quePara(ficha)` (opcional): lo de cada uno, si no reciben todos lo mismo (🎲 un ítem al azar distinto para cada uno); el que no recibe nada se saltea.
  async function enviar(fichas, que, quePara){
    if(typeof fbDb === 'undefined' || !fbDb || !fbMiembro || !fbMiembro.gm) return {error: 'Solo el GM puede dar cosas así'};
    fichas = (fichas || []).filter(f => f && f.id);
    if(!fichas.length) return {error: 'Elegí a quién dárselo'};
    const L = fichas.map(f => ({f, q: quePara ? quePara(f) : que})).filter(x => !vacio(x.q));
    if(!L.length) return {error: 'Elegí qué dar'};
    const lote = fbDb.batch(), col = fbDb.collection(fbRutaCampana('recompensas'));
    L.forEach(x => lote.set(col.doc(), {...aviso(x.f, x.q, 'El GM'), creado: firebase.firestore.FieldValue.serverTimestamp()}));
    try{ await lote.commit(); }
    catch(err){ console.error('No se pudo dar:', err); return {error: err && err.code === 'permission-denied' ? 'No se pudo dar: sin permiso (¿sos GM de esta partida?)' : 'No se pudo dar — mirá la consola'}; }
    const nombres = L.map(x => x.f.nombre || 'un personaje');
    try{
      if(typeof mesaLinea === 'function'){
        if(!quePara) await mesaLinea(mesaTexto(nombres, que), 'recordatorio');
        else for(const x of L) await mesaLinea(mesaTexto([x.f.nombre || 'un personaje'], x.q), 'recordatorio');
      }
    }catch(e){}
    return {ok: true, nombres};
  }
  // Los personajes de la partida (no las invocaciones: viven adentro de la ficha de su dueño).
  async function personajes(){
    const [fichas, miembros] = await Promise.all([fbDb.collection(fbRutaCampana('fichas')).get(), fbDb.collection(fbRutaCampana('miembros')).get().catch(() => ({docs: []}))]);
    const nombres = new Map(miembros.docs.map(d => [d.id, String((d.data() || {}).nombre || '')]));
    return fichas.docs.map(d => ({id: d.id, nombre: String(d.data().nombre || 'Sin nombre'), duenoUid: String(d.data().duenoUid || ''), jugador: nombres.get(d.data().duenoUid) || ''}))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  const MAX_LISTA = 60;
  // 🎲 Lo último que se eligió en «Al azar» (por navegador).
  function azarCfgLeer(){
    let c = {};
    try{ c = JSON.parse(localStorage.getItem('dar-azar-2') || '{}') || {}; }catch(e){}
    // El nivel arranca en el del grupo (N41); las chances escritas a mano (nivel 0) se conservan.
    const nivel = c.nivel === 0 ? 0 : EscalaCalidad.nivelDe(EscalaCalidad.grupo() || 1);
    return {tipo: AZAR_TIPOS[c.tipo] ? c.tipo : 'equipable', parte: AZAR_PARTES[c.parte] ? c.parte : '', nivel,
      pesos: nivel === 0 && Array.isArray(c.pesos) && c.pesos.length === 5 ? azarPesos(c.pesos) : azarNivel(nivel || EscalaCalidad.grupo() || 1), modo: c.modo === 'cada' ? 'cada' : 'todos'};
  }
  function azarCfgGuardar(a){ try{ localStorage.setItem('dar-azar-2', JSON.stringify(a)); }catch(e){} }
  let v = null;   // la ventana abierta
  function cerrar(){ if(v){ v.fondo.remove(); v = null; } }

  async function abrir(o){
    o = o || {};
    const toast = t => { try{ (o.toast || (typeof window.toast === 'function' ? window.toast : () => {}))(t); }catch(e){} };
    if(typeof fbMiembro === 'undefined' || !fbMiembro || !fbMiembro.gm){ toast('Solo el GM puede dar cosas así'); return; }
    cerrar();
    estilos();
    const fondo = document.createElement('div');
    fondo.className = 'dj-fondo';
    fondo.innerHTML = `<div class="dj" role="dialog" aria-modal="true">
      <header><h3>🤝 Dar a un jugador</h3><button type="button" data-dj="cerrar">Cerrar</button></header>
      <div class="dj-cuerpo">
        <div><div class="dj-tit">¿A quién?</div><div class="dj-quien" data-dj-quien><span class="dj-nota">Leyendo los personajes…</span></div></div>
        <div><div class="dj-tit">¿Qué le das?</div><div class="dj-tabs">
          <button type="button" data-dj-tab="catalogo">📦 Ítem del catálogo</button><button type="button" data-dj-tab="dde">💰 DDE</button>
          <button type="button" data-dj-tab="despojos">🦴 Despojos</button><button type="button" data-dj-tab="nuevo">✎ Ítem nuevo</button>
          <button type="button" data-dj-tab="azar">🎲 Al azar</button></div></div>
        <div class="dj-panel" data-dj-panel="catalogo"><div data-dj-filtro></div><div class="dj-lista" data-dj-lista></div></div>
        <div class="dj-panel" data-dj-panel="dde" hidden>
          <div class="dj-fila"><label>Doblones del espacio (DDE)</label><input type="number" min="0" step="1" data-dj-num="dde" placeholder="0"></div>
          <p class="dj-nota">Se suman a los DDE del personaje. Si elegís a varios, cada uno recibe esa cantidad.</p></div>
        <div class="dj-panel" data-dj-panel="despojos" hidden>
          <div class="dj-fila"><label>🦴 Despojos normales</label><input type="number" min="0" step="1" data-dj-num="despojos" placeholder="0"></div>
          <div class="dj-fila"><label>✨ Despojos mágicos</label><input type="number" min="0" step="1" data-dj-num="magico" placeholder="0"></div>
          <div class="dj-fila"><label>💎 Despojo especial</label><input type="text" data-dj-esp-nombre placeholder="Nombre (ej. Escama de dragón)" style="flex:1;min-width:200px"><input type="number" min="1" step="1" data-dj-esp-n value="1"><button type="button" data-dj="esp-sumar">+ Sumar</button></div>
          <p class="dj-nota">Los despojos especiales llevan nombre; si el personaje ya tiene uno con ese nombre, se le suman. Si elegís a varios, cada uno recibe lo mismo.</p></div>
        <div class="dj-panel" data-dj-panel="nuevo" hidden>
          <p class="dj-nota" style="margin-top:0">Un ítem que no está en el catálogo: lo armás paso a paso (el mismo asistente de siempre) y queda en la lista de abajo para darlo. No se sube al catálogo. También un consumible propio: su efecto lo resuelve la mesa a mano (✋).</p>
          <button type="button" class="dj-pri" data-dj="crear">✎ Crear un ítem ahora</button></div>
        <div class="dj-panel" data-dj-panel="azar" hidden><div data-dj-azar></div></div>
        <div class="dj-canasta"><div class="dj-tit">Lo que vas a dar</div><div data-dj-canasta></div></div>
      </div>
      <footer><span class="dj-resumen" data-dj-resumen></span><button type="button" data-dj="cerrar">Cancelar</button><button type="button" class="dj-pri" data-dj="dar">🤝 Dar</button></footer></div>`;
    document.body.appendChild(fondo);
    const $ = s => fondo.querySelector(s);
    const yo = v = {fondo, pjs: [], marcados: new Set((o.marcados || []).map(String)), que: {items: [], dde: 0, despojos: 0, magico: 0, especiales: []}, tab: 'catalogo', viendo: '', filtro: null, enviando: false,
      mochilas: new Map(),   // 🎒 fichaId → {S} | 'leyendo' | {error}
      porPj: new Map(),   // 🎲 fichaId → [{clave, item, n}]: lo que le tocó al azar a ese solo (uno distinto para cada uno)
      azar: azarCfgLeer(), girando: false};
    // Lo que recibe ese personaje: lo de todos más lo suyo.
    const queDe = id => ({...yo.que, items: [...yo.que.items, ...(yo.porPj.get(id) || [])]});
    const marcadosPjs = () => yo.pjs.filter(p => yo.marcados.has(p.id));
    const hayPorPj = () => marcadosPjs().some(p => (yo.porPj.get(p.id) || []).length);
    const conItems = () => yo.que.items.length > 0 || hayPorPj();
    // 🎒 Lee las fichas marcadas (una vez) para avisar si la mochila se pasa (P262 (5)).
    const leer = (o.leerPersonaje || leerPersonaje);
    function mochilasLeer(){
      if(!conItems()) return;
      yo.marcados.forEach(id => {
        if(yo.mochilas.has(id)) return;
        yo.mochilas.set(id, 'leyendo');
        Promise.resolve().then(() => leer(id)).then(S => { yo.mochilas.set(id, S ? {S} : {error: 'sin ficha'}); }, err => { console.error('Dar: no se pudo leer la mochila', err); yo.mochilas.set(id, {error: String(err && err.message || err)}); })
          .then(() => { if(v === yo) dibujarCanasta(); });
      });
    }
    // → {pasadas: [{nombre, m}], sinRevisar: [nombre], leyendo: bool}
    function mochilasEstado(){
      const out = {pasadas: [], sinRevisar: [], leyendo: false};
      if(!conItems()) return out;
      yo.pjs.filter(p => yo.marcados.has(p.id)).forEach(p => {
        const e = yo.mochilas.get(p.id);
        if(!e || e === 'leyendo'){ out.leyendo = true; return; }
        if(e.error){ out.sinRevisar.push(p.nombre); return; }
        try{ const m = mochilaTrasDar(e.S, queDe(p.id)); if(m && m.pasada) out.pasadas.push({nombre: p.nombre, m}); }catch(err){ console.error('Dar: la cuenta de la mochila', err); out.sinRevisar.push(p.nombre); }
      });
      return out;
    }
    const catalogo = () => { try{ return (o.catalogo ? o.catalogo() : (typeof CATALOGO_BASE !== 'undefined' ? CATALOGO_BASE : [])) || []; }catch(e){ return []; } };
    const sumarItem = (item, n) => {
      const js = JSON.stringify(copia(item));
      const ya = yo.que.items.find(x => x.clave === js);
      if(ya) ya.n = Math.min(MAX_UNIDADES, ya.n + (n || 1)); else yo.que.items.push({clave: js, item: copia(item), n: n || 1});
    };
    if(o.item) sumarItem(o.item, Math.max(1, Math.min(MAX_UNIDADES, entero(o.itemN) || 1)));   // itemN: cuántos (el consumible propio de «✎ Ítem custom» de GM Tools)

    function dibujarQuien(){
      $('[data-dj-quien]').innerHTML = yo.pjs.length
        ? yo.pjs.map(p => `<label class="dj-pj${yo.marcados.has(p.id) ? ' on' : ''}"><input type="checkbox" data-dj-pj="${esc(p.id)}"${yo.marcados.has(p.id) ? ' checked' : ''}>${esc(p.nombre)}${p.jugador ? ` <small>· ${esc(p.jugador)}</small>` : ''}</label>`).join('')
          + (yo.pjs.length > 1 ? `<button type="button" data-dj="todos">${yo.pjs.every(p => yo.marcados.has(p.id)) ? 'Ninguno' : 'Todos'}</button>` : '')
        : '<span class="dj-nota">Todavía no hay personajes en la partida.</span>';
    }
    function dibujarTabs(){
      fondo.querySelectorAll('[data-dj-tab]').forEach(b => b.classList.toggle('on', b.dataset.djTab === yo.tab));
      fondo.querySelectorAll('[data-dj-panel]').forEach(p => { p.hidden = p.dataset.djPanel !== yo.tab; });
    }
    function verHtml(it){
      try{
        const r = o.verItem ? o.verItem(it) : (typeof CreepLupa !== 'undefined' ? CreepLupa.verItem(it) : null);
        if(r && r.html) return r.html;
      }catch(e){ console.error(e); }
      return `<div class="view-detalle">${esc(it.detalle || 'Sin descripción')}</div>`;
    }
    const tipoDe = it => { try{ return (typeof FiltroCatalogo !== 'undefined' && FiltroCatalogo.PARTE_ETQ && FiltroCatalogo.PARTE_ETQ[FiltroCatalogo.parteDe(it)]) || ''; }catch(e){ return ''; } };
    function dibujarLista(){
      const caja = $('[data-dj-lista]');
      let items = [];
      try{ if(yo.filtro){ yo.filtro.actualizar(); items = yo.filtro.filtrar(); } else items = catalogo(); }catch(e){ console.error(e); items = catalogo(); }
      yo.visibles = items.slice(0, MAX_LISTA);
      caja.innerHTML = (yo.visibles.map((it, i) => {
        const color = TIER_COLOR[it.tier] || TIER_COLOR['Común'], tipo = tipoDe(it), corto = String(it.detalle || '').split('\n')[0];
        return `<div class="dj-item"><div class="dj-item-cab"><span class="dj-item-nombre">${esc(it.nombre)}<small>${esc([tipo, corto].filter(Boolean).join(' · '))}</small></span>
          ${it.tier ? `<span class="dj-tier" style="color:${color}">${esc(it.tier)}</span>` : ''}
          <button type="button" data-dj-ver="${i}">${yo.viendo === it.id ? 'Ocultar' : 'Ver'}</button><button type="button" data-dj-sumar="${i}">+ Agregar</button></div>
          ${yo.viendo === it.id ? `<div class="dj-ver">${verHtml(it)}</div>` : ''}</div>`;
      }).join('') || '<div class="dj-nota">No hay ítems con esos filtros. Probá sacar alguno (✕ Limpiar todo).</div>')
        + (items.length > MAX_LISTA ? `<div class="dj-nota">Se muestran ${MAX_LISTA} de ${items.length}: escribí parte del nombre o usá los filtros para achicar la lista.</div>` : '');
    }
    function dibujarCanasta(){
      const q = yo.que, filas = [];
      q.items.forEach((x, i) => filas.push(`<div class="dj-can-fila"><span>${x.azar ? '🎲' : '🎒'}</span><span class="n">${esc(sinMarca(x.item.nombre))}</span>
        <button type="button" data-dj-menos="${i}" title="Uno menos">−</button><input type="number" min="1" max="${MAX_UNIDADES}" value="${x.n}" data-dj-cant="${i}" title="Cuántos"><button type="button" data-dj-mas="${i}" title="Uno más">+</button>
        <button type="button" data-dj-quitar="${i}" title="Sacarlo de la lista">✕</button></div>`));
      if(num(q.dde) > 0) filas.push(`<div class="dj-can-fila"><span>💰</span><span class="n">${fmt(num(q.dde))} DDE</span><button type="button" data-dj-cero="dde">✕</button></div>`);
      if(num(q.despojos) > 0) filas.push(`<div class="dj-can-fila"><span>🦴</span><span class="n">${entero(q.despojos)} despojo${entero(q.despojos) === 1 ? '' : 's'}</span><button type="button" data-dj-cero="despojos">✕</button></div>`);
      if(num(q.magico) > 0) filas.push(`<div class="dj-can-fila"><span>✨</span><span class="n">${entero(q.magico)} despojo${entero(q.magico) === 1 ? ' mágico' : 's mágicos'}</span><button type="button" data-dj-cero="magico">✕</button></div>`);
      marcadosPjs().forEach(p => (yo.porPj.get(p.id) || []).forEach((x, i) => filas.push(`<div class="dj-can-fila"><span>🎲</span><span class="n">Solo para <b>${esc(p.nombre)}</b>: ${esc(sinMarca(x.item.nombre))}${x.n > 1 ? ` ×${x.n}` : ''}</span>
        <button type="button" data-dj-pj-quitar="${esc(p.id)}:${i}" title="Sacarlo de la lista">✕</button></div>`)));
      q.especiales.forEach((e, i) => filas.push(`<div class="dj-can-fila"><span>💎</span><span class="n">${entero(e.cantidad)} × ${esc(e.nombre)} <small style="color:#9A867E">(despojo especial)</small></span><button type="button" data-dj-esp-quitar="${i}">✕</button></div>`));
      mochilasLeer();
      const me = mochilasEstado();
      const avisos = me.pasadas.map(x => `<div class="dj-aviso dj-mochila">⚠ 🎒 ${esc(mochilaAvisoTxt(x.nombre, x.m))} Se le da igual y se le avisa; si preferís, sacá algo de la lista.</div>`).join('')
        + (me.sinRevisar.length ? `<div class="dj-nota">🎒 No se pudo revisar la mochila de ${esc(lista(me.sinRevisar))}.</div>` : '')
        + (me.leyendo ? '<div class="dj-nota">🎒 Revisando cómo les queda la mochila…</div>' : '');
      $('[data-dj-canasta]').innerHTML = (filas.join('') || '<span class="dj-nota">Todavía nada: agregá un ítem, DDE o despojos de arriba.</span>') + avisos;
      const quienes = yo.pjs.filter(p => yo.marcados.has(p.id)).map(p => p.nombre);
      const nadaPara = marcadosPjs().every(p => vacio(queDe(p.id)));
      $('[data-dj-resumen]').textContent = !quienes.length ? 'Elegí a quién dárselo.' : nadaPara ? `Para ${lista(quienes)}: elegí qué dar.`
        : hayPorPj() ? marcadosPjs().map(p => `${p.nombre}: ${vacio(queDe(p.id)) ? 'nada' : texto(queDe(p.id))}`).join(' · ') + '. Les entra directo y les salta un cartel.'
        : `${lista(quienes)} ${quienes.length > 1 ? 'reciben (cada uno)' : 'recibe'}: ${texto(q)}. Le${quienes.length > 1 ? 's' : ''} entra directo y le${quienes.length > 1 ? 's' : ''} salta un cartel.`;
      $('[data-dj="dar"]').disabled = yo.enviando || yo.girando || !quienes.length || nadaPara;
    }
    function crearItem(){
      if(typeof AsistenteItem === 'undefined'){ toast('No se pudo abrir el asistente de ítems'); return; }
      const stats = typeof FichaCalculo !== 'undefined' && FichaCalculo.MOD_TARGETS ? FichaCalculo.MOD_TARGETS.map(x => ({id: x.id, label: x.label})) : [];
      AsistenteItem.abrir({
        contexto: 'ficha', nuevo: true, titulo: '🤝 Ítem nuevo para dar',
        draft: {nombre: '', tipoItem: '', tier: 'A definir', peso: 0, ranuras: 1, detalle: '', mods: [], imagen: '', unidades: 1, consumible: false, precioCompra: 0,
          tipoDado: 8, danoFijo: 0, danoAmplificado: 0, armaDeRango: false, efectosGolpe: []},
        stats, tiers: Object.keys(TIER_COLOR), unidadesNota: 'Cuántas le das (a cada uno, si elegís a varios). Después se puede cambiar en la lista de abajo.',
        ejemplos: (tipoItem, t) => catalogo().filter(it => String(it.tipoItem || '').startsWith('arma_') && num(it.tipoDado) === t).map(it => it.nombre),
        conPrecio: true, conRanuras: true, conNarrativa: true, conEstadoEquipar: true,
        textoGuardar: '✔ Crear y sumarlo a la lista',
        onGuardar: d => {
          if(v !== yo) return true;
          const item = copia(d);
          const esCons = d.tipoItem === 'consumibles', n = esCons ? Math.max(1, Math.min(MAX_UNIDADES, entero(d.unidades) || 1)) : 1;   // ✋ un consumible propio: las unidades son las que se dan
          delete item.id; item.equipado = false; item.consumible = esCons; item.unidades = 1;
          sumarItem(item, n);
          dibujarCanasta();
          toast(`«${item.nombre}» creado: quedó en la lista para dar`);
          return true;
        },
      });
    }
    /* 🎲 Al azar: la configuración, el sorteo y el rodillo (que ven todos en el mapa: un momento «rodillo», vtt-hexgrid/js/16). */
    // Lo que dice el «?» de al lado de Girar (N41): las chances de esta tirada, ya con lo que hay de cada calidad.
    function azarAyuda(pool, a){
      const P = azarPesos(a.pesos), falta = AZAR_TIERS.filter((t, i) => P[i] > 0 && !pool.some(it => it.tier === t));
      return `${EscalaCalidad.texto(azarChances(pool, a.pesos))}\n${a.nivel ? `Es lo de un grupo de nivel ${a.nivel}.` : 'Son las chances que escribiste a mano.'} Primero se sortea la calidad y después un ítem de esa calidad.`
        + (falta.length ? `\nNo hay ítems de este tipo en: ${falta.join(', ')}. Esa chance ya está sumada a la calidad que la reemplaza.` : '');
    }
    function dibujarAzar(){
      const a = yo.azar, caja = $('[data-dj-azar]');
      if(!caja) return;
      const pool = azarPool(catalogo(), a), varios = marcadosPjs().length > 1;
      const chip = (k, txt, on, extra) => `<button type="button" data-dj-az="${k}"${extra || ''} class="${on ? 'on' : ''}">${txt}</button>`;
      caja.innerHTML = `
        <div class="dj-az-fila"><b>¿Qué tipo?</b>${Object.entries(AZAR_TIPOS).map(([k, t]) => chip('tipo', esc(t), a.tipo === k, ` data-v="${k}"`)).join('')}</div>
        ${a.tipo === 'equipable' ? `<div class="dj-az-fila"><b>¿De qué parte?</b><select data-dj-az-parte><option value="">Cualquiera</option>${Object.entries(AZAR_PARTES).map(([k, t]) => `<option value="${k}"${a.parte === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>` : ''}
        <div class="dj-az-fila"><b>Nivel del grupo</b>${Array.from({length: EscalaCalidad.MAX}, (_, i) => i + 1).map(n => chip('nivel', String(n), a.nivel === n, ` data-v="${n}"`)).join('')}
          <span class="dj-nota">${EscalaCalidad.grupo() ? `el grupo está en nivel ${EscalaCalidad.grupo()} en promedio · ` : ''}carga las chances de abajo (las podés retocar)</span></div>
        <div class="dj-az-fila"><b>Chances (%)</b>${AZAR_TIERS.map((t, i) => `<span class="dj-az-pct"><span style="color:${TIER_COLOR[t]}">${AZAR_PUNTO[t]} ${esc(t === 'Buena Calidad' ? 'Buena' : t)}</span><input type="number" min="0" step="0.5" data-dj-az-pct="${i}" value="${fmt(num(a.pesos[i]))}"></span>`).join('')}</div>
        ${varios ? `<div class="dj-az-fila"><b>¿Para quién?</b>${chip('modo', '🎁 Uno solo, el mismo para todos', a.modo !== 'cada', ' data-v="todos"')}${chip('modo', '🎲 Uno distinto para cada uno', a.modo === 'cada', ' data-v="cada"')}</div>` : ''}
        <div class="dj-az-fila"><button type="button" class="dj-pri dj-az-girar" data-dj="az-girar"${yo.girando || !pool.length ? ' disabled' : ''}>🎰 Girar</button>${pool.length ? EscalaCalidad.ayuda(azarAyuda(pool, a)) : ''}
          <span class="dj-az-pool">${pool.length ? `${pool.length} ítems pueden salir` : 'No hay ítems de ese tipo en el catálogo'}${marcadosPjs().length ? '' : ' · elegí arriba a quién'}</span></div>
        <p class="dj-nota">🙈 El sorteo lo ves solo vos: girá las veces que quieras hasta aprobar. Lo aprobado queda en «Lo que vas a dar» y, cuando tocás 🤝 Dar, a cada jugador le gira el rodillo con lo suyo.</p>`;
    }
    async function azarGirar(){
      if(yo.girando) return;
      const a = yo.azar, pool = azarPool(catalogo(), a);
      if(!pool.length){ toast('No hay ítems de ese tipo en el catálogo'); return; }
      const pjs = marcadosPjs();
      if(!pjs.length){ toast('Elegí primero a quién se lo das'); return; }
      try{ if(typeof Rodillo === 'undefined') await cargarScript('rodillo.js?v=azar1217'); }catch(e){}
      yo.girando = true; dibujarAzar(); dibujarCanasta();
      try{
        const destinos = a.modo === 'cada' && pjs.length > 1 ? pjs : [null];
        for(const p of destinos){
          if(v !== yo) return;
          let listo = false;
          while(!listo){
            const res = azarElegir(pool, a.pesos);
            if(!res) { toast('No salió nada: revisá las chances'); return; }
            const {opciones, elegido} = azarRodillo(pool, res);
            const para = p ? p.nombre : lista(pjs.map(x => x.nombre));
            const rod = {titulo: '🎰 Un ítem al azar', subtitulo: `Para ${para}${p ? '' : pjs.length > 1 ? ' (a cada uno, el mismo)' : ''} · lo ves solo vos`, opciones, elegido};
            const r = typeof Rodillo !== 'undefined'
              ? await Rodillo.girar({...rod, auto: true, aplicar: '✔ Aprobar', otra: '🎲 Girar otra vez'})
              : {indice: elegido};
            const nomRes = `${sinMarca(res.item.nombre)} (${res.tier})`;
            if(v !== yo) return;
            if(r && r.otra) continue;
            listo = true;
            if(!r) break;
            if(p){
              const L = yo.porPj.get(p.id) || [];
              L.push({clave: uid(), item: copia(res.item), n: 1, azar: {opciones, elegido}});
              yo.porPj.set(p.id, L);
            } else yo.que.items.push({clave: uid(), item: copia(res.item), n: 1, azar: {opciones, elegido}});
            toast(`🎲 ${nomRes}${p ? ` para ${p.nombre}` : ''}: aprobado. Le llega cuando toques 🤝 Dar`);
          }
        }
      } finally {
        yo.girando = false;
        if(v === yo){ dibujarAzar(); dibujarCanasta(); }
      }
    }
    async function dar(){
      const fichas = yo.pjs.filter(p => yo.marcados.has(p.id));
      if(!fichas.length || fichas.every(f => vacio(queDe(f.id))) || yo.enviando) return;
      // 🎒 Antes de dar: si a alguien le va a quedar la mochila pasada, se pregunta (P262 (5)). Espera a que terminen de leerse (hasta 6 s).
      if(conItems()){
        mochilasLeer();
        for(let i = 0; i < 30 && mochilasEstado().leyendo; i++) await new Promise(r => setTimeout(r, 200));
        if(v !== yo) return;
        const me = mochilasEstado();
        if(me.pasadas.length){
          const txt = `${me.pasadas.map(x => mochilaAvisoTxt(x.nombre, x.m)).join('\n')}\n\nSe le${me.pasadas.length > 1 ? 's' : ''} da igual (le${me.pasadas.length > 1 ? 's' : ''} sale el aviso para que la acomode${me.pasadas.length > 1 ? 'n' : ''}). ¿Dar igual?`;
          const si = typeof Confirmar !== 'undefined' ? await Confirmar.preguntar(txt, {titulo: 'Mochila llena', icono: '🎒', si: '🤝 Dar igual', no: 'Volver'}) : confirm(txt);
          if(!si || v !== yo) return;
        }
      }
      yo.enviando = true; dibujarCanasta();
      const que = limpiar(yo.que), porPj = hayPorPj(), r = await enviar(fichas, que, porPj ? f => limpiar(queDe(f.id)) : undefined);
      yo.enviando = false;
      if(r.error){ toast(r.error); if(v === yo) dibujarCanasta(); return; }
      toast(porPj ? `🤝 Listo: ${r.nombres.length > 1 ? 'les llegó' : 'le llegó'} a ${lista(r.nombres)}` : `🤝 Listo: ${lista(r.nombres)} ${r.nombres.length > 1 ? 'reciben' : 'recibe'} ${texto(que)}`);
      if(typeof o.alDar === 'function') try{ o.alDar(fichas, que); }catch(e){}
      if(v === yo) cerrar();
    }

    fondo.addEventListener('click', e => {
      const t = e.target, b = t.closest('button');
      if(t === fondo){ cerrar(); return; }
      if(!b) return;
      const d = b.dataset;
      if(d.dj === 'cerrar'){ cerrar(); return; }
      if(d.dj === 'todos'){ const todos = yo.pjs.every(p => yo.marcados.has(p.id)); yo.marcados = new Set(todos ? [] : yo.pjs.map(p => p.id)); dibujarQuien(); dibujarCanasta(); if(yo.tab === 'azar') dibujarAzar(); return; }
      if(d.djTab){ yo.tab = d.djTab; dibujarTabs(); if(yo.tab === 'azar') dibujarAzar(); return; }
      if(d.djVer !== undefined){ const it = yo.visibles[num(d.djVer)]; if(it){ yo.viendo = yo.viendo === it.id ? '' : it.id; dibujarLista(); } return; }
      if(d.djSumar !== undefined){ const it = yo.visibles[num(d.djSumar)]; if(it){ sumarItem(it, 1); dibujarCanasta(); toast(`${sinMarca(it.nombre)}: sumado a la lista`); } return; }
      if(d.djMenos !== undefined){ const x = yo.que.items[num(d.djMenos)]; if(x){ x.n -= 1; if(x.n <= 0) yo.que.items.splice(num(d.djMenos), 1); dibujarCanasta(); } return; }
      if(d.djMas !== undefined){ const x = yo.que.items[num(d.djMas)]; if(x){ x.n = Math.min(MAX_UNIDADES, x.n + 1); dibujarCanasta(); } return; }
      if(d.djQuitar !== undefined){ yo.que.items.splice(num(d.djQuitar), 1); dibujarCanasta(); return; }
      if(d.djCero){ yo.que[d.djCero] = 0; const i = $(`[data-dj-num="${d.djCero}"]`); if(i) i.value = ''; dibujarCanasta(); return; }
      if(d.djEspQuitar !== undefined){ yo.que.especiales.splice(num(d.djEspQuitar), 1); dibujarCanasta(); return; }
      if(d.dj === 'esp-sumar'){
        const nombre = $('[data-dj-esp-nombre]').value.trim(), n = entero($('[data-dj-esp-n]').value) || 1;
        if(!nombre){ toast('Ponele un nombre al despojo especial'); $('[data-dj-esp-nombre]').focus(); return; }
        const ya = yo.que.especiales.find(x => x.nombre.toLowerCase() === nombre.toLowerCase());
        if(ya) ya.cantidad += n; else yo.que.especiales.push({nombre, cantidad: n});
        $('[data-dj-esp-nombre]').value = ''; $('[data-dj-esp-n]').value = 1;
        dibujarCanasta(); return;
      }
      if(d.dj === 'crear'){ crearItem(); return; }
      if(d.dj === 'az-girar'){ azarGirar(); return; }
      if(d.djAz){
        const a = yo.azar;
        if(d.djAz === 'tipo'){ a.tipo = d.v; if(a.tipo !== 'equipable') a.parte = ''; }
        if(d.djAz === 'nivel'){ a.nivel = num(d.v); a.pesos = azarNivel(a.nivel); }
        if(d.djAz === 'modo') a.modo = d.v === 'cada' ? 'cada' : 'todos';
        if(d.djAz === 'nivel') yo.azarTocado = true;
        azarCfgGuardar(a); dibujarAzar(); return;
      }
      if(d.djPjQuitar){ const [id, i] = d.djPjQuitar.split(':'); const L = yo.porPj.get(id) || []; L.splice(num(i), 1); yo.porPj.set(id, L); dibujarCanasta(); return; }
      if(d.dj === 'dar'){ dar(); return; }
    });
    fondo.addEventListener('change', e => {
      const t = e.target;
      if(t.dataset.djPj){ if(t.checked) yo.marcados.add(t.dataset.djPj); else yo.marcados.delete(t.dataset.djPj); dibujarQuien(); dibujarCanasta(); if(yo.tab === 'azar') dibujarAzar(); return; }
      if(t.dataset.djAzParte !== undefined){ yo.azar.parte = t.value; azarCfgGuardar(yo.azar); dibujarAzar(); return; }
      if(t.dataset.djAzPct !== undefined){ yo.azar.pesos[num(t.dataset.djAzPct)] = Math.max(0, num(t.value)); yo.azar.nivel = 0; azarCfgGuardar(yo.azar); dibujarAzar(); return; }
      if(t.dataset.djCant !== undefined){ const x = yo.que.items[num(t.dataset.djCant)]; if(x){ x.n = Math.max(1, Math.min(MAX_UNIDADES, entero(t.value) || 1)); dibujarCanasta(); } }
    });
    fondo.addEventListener('input', e => {
      const t = e.target;
      if(t.dataset.djNum){ yo.que[t.dataset.djNum] = Math.max(0, num(t.value)); dibujarCanasta(); }
    });
    fondo.addEventListener('keydown', e => { if(e.key === 'Escape' && !document.querySelector('.pap-fondo')){ e.stopPropagation(); cerrar(); } });

    dibujarTabs();
    try{
      if(typeof FiltroCatalogo !== 'undefined') yo.filtro = FiltroCatalogo.crear($('[data-dj-filtro]'), {base: catalogo, origen: true, clave: 'dar-jugador', alCambiar: () => { if(v === yo) dibujarLista(); }});
    }catch(err){ console.error('El filtro del catálogo no se pudo armar:', err); }
    dibujarLista();
    dibujarCanasta();
    try{
      const [pjs, grupo] = await Promise.all([personajes(), EscalaCalidad.leer()]);
      if(v !== yo) return;
      if(grupo && yo.azar.nivel && !yo.azarTocado && !yo.girando && yo.azar.nivel !== EscalaCalidad.nivelDe(grupo)){ yo.azar.nivel = EscalaCalidad.nivelDe(grupo); yo.azar.pesos = azarNivel(yo.azar.nivel); }
      if(yo.tab === 'azar') dibujarAzar();
      yo.pjs = pjs;
      yo.marcados = new Set([...yo.marcados].filter(id => pjs.some(p => p.id === id)));
      if(pjs.length === 1) yo.marcados.add(pjs[0].id);
    }catch(err){ console.error('No se pudieron leer los personajes:', err); if(v === yo) $('[data-dj-quien]').innerHTML = '<span class="dj-nota">No se pudieron leer los personajes — mirá la consola.</span>'; return; }
    dibujarQuien();
    dibujarCanasta();
  }

  return {azarPool, azarTier, azarElegir, azarRodillo, azarParte, azarChances, azarNivel, AZAR_TIERS, abrir, cerrar, puerta, puertaOpciones, puertaCerrar, enviar, aviso, limpiar, vacio, partesDe, texto, mesaTexto, recibir, itemsDe, pasadaTexto, cartel, copia, mochilaTrasDar, mochilaAvisoTxt, MAX_UNIDADES};
})();
