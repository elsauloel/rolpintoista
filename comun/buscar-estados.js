/* =========================================================
   BUSCAR-ESTADOS — el buscador de la lista de estados alterados (2026-10-08, pedido del dueño: «un buscador por nombre, y palabras
   clave tipo regen»). Una caja arriba de la lista que filtra las tarjetas mientras se escribe: por el nombre del estado, por lo que dice
   su descripción y por palabras clave (PALABRAS: «regen», «escudo», «dot», «control», «cc»…). Sin acentos ni mayúsculas; con varias
   palabras, tienen que estar todas. Los grupos (Buffs, Debuffs, Otros, Mis presets) sin ninguna tarjeta a la vista se esconden.
   La usan las tres listas: la ficha (#presets-body), GM Tools (#presets-creep-body) y el selector común del mapa (selector-estados.js).
   BuscarEstados.conectar(contenedor): pone la caja al principio del contenedor (ya dibujado) y la deja con el foco.
   Las tarjetas: .preset-card / .preset-btn (ficha, GM Tools) o .se-btn (el mapa); su nombre, .preset-nombre / .se-nombre.
   ========================================================= */
const BuscarEstados = (() => {
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // Palabras clave por estado (además de su nombre y su descripción). Si se suma un estado con un nombre que no dice lo que hace, va acá.
  const PALABRAS = {
    'Regeneración': 'regen cura curar curación vida hp sana por turno', 'Sequía': 'regen regeneración sp hp vida maldición corta seca',
    'Veneno': 'dot daño por turno toxico poison', 'Veneno severo': 'dot daño por turno toxico poison',
    'Sangrado': 'dot daño por turno bleed sangre', 'Quemadura': 'dot daño por turno fuego burn',
    'Escarcha': 'hielo frio no2 nitros', 'Armadura rota': 'defensa rompe armadura',
    'Pajaritos': 'control cc mareo aturdido mitad', 'Stun': 'control cc aturdido aturdir paralizado',
    'Inmovilizado': 'control cc atrapado quieto mover', 'Rengo': 'control cc mover lento', 'Lento': 'control mover paso',
    'Lisiado': 'control cc mitad', 'Parálisis': 'control cc paralizado', 'Sentado': 'control derribado suelo caido',
    'Inmunidad mental': 'mente inmune mental control', 'Confusión': 'control confundido mental', 'Miedo': 'control asustado mental', 'Pánico': 'panico control aterrado terror miedo todos mental', 'Malviaje de floripondio': 'floripondio malviaje mal viaje panico aliados todos control mental droga flor', 'Provocado': 'taunt control mental', 'Silencio': 'control sin habilidades mudo mental', 'Sueño': 'control dormido mental',
    'Débil a un elemento': 'debilidad vulnerable elemental fuego hielo rayo electrico toxico acido luz siniestro doble', 'Resistente a un elemento': 'resistencia elemental fuego hielo rayo electrico toxico acido luz siniestro mitad',
    'Inmune a un elemento': 'inmunidad elemental fuego hielo rayo electrico toxico acido luz siniestro nada',   // (2026-12-22)
    'Desarmado': 'control arma suelta', 'Ceguera': 'control ciego vista', 'Cansado': 'no2 nitros fatiga', 'Exhausto': 'no2 nitros fatiga',
    'Hypeado': 'no2 nitros buff', 'Invulnerable': 'inmune inmunidad sin daño titilando titila revivido', 'Inmunidad a CC': 'inmune inmunidad control cc',
    'Espinas': 'devuelve refleja daño', 'Espejo': 'devuelve refleja daño especial',
    'Vida máxima +': 'hp max salud constitucion tope buff', 'Vida máxima −': 'hp max salud constitucion tope debuff',
    'Vida extra': 'escudo shield absorbe excedente hp', 'Barrera': 'escudo shield absorbe', 'Blindado': 'defensa escudo armadura',
    'Afortunado': 'suerte ventaja dos veces', 'Sigilo': 'oculto invisible stealth esconderse', 'Marcado': 'visible brillo revelado',
    'Crítico frecuente': 'crit critico', 'Crítico potente': 'crit critico', 'Sangre pura': 'inmune veneno', 'Coagulación': 'inmune sangrado coagulacion extrema',
    'Inamovible': 'empujon empuje no se mueve', 'Debilitado': 'maldicion debilitante menos tiradas debuff penalidad', 'Bendecido': 'blessing bendicion mas tiradas buff bono', 'Marcando': 'marcar marca shooter bono blanco', 'Extenuado': 'maldicion extenuante no2 nitros caro cansado', 'Atormentado': 'maldicion tormentosa tormenta dano vida actuar moverse', 'Acelerado': 'shooter disparo rapido no2 barato recarga', 'Endurecido': 'endurecimiento armadura defensa escudo critico support', 'Mareo de invocación': 'invocacion espera',
  };
  const CSS = `.be-caja{display:flex;gap:8px;align-items:center;margin:2px 0 10px}
.be-caja input{flex:1;min-width:0;padding:7px 10px;border-radius:5px;border:1px solid #5A4650;background:rgba(0,0,0,.25);color:inherit;font:inherit;font-size:13px}
.be-caja input:focus{outline:none;border-color:#E0A458}
.be-vacio{font-size:12px;opacity:.75;margin:8px 0}
.be-todos{display:block;width:100%;margin:12px 0 2px;padding:8px 10px;border-radius:6px;border:1px dashed #8A7060;background:rgba(224,164,88,.08);color:inherit;font:inherit;font-size:13px;cursor:pointer}
.be-todos:hover{border-color:#E0A458;background:rgba(224,164,88,.16)}`;
  function estilos(){
    if(document.getElementById('be-css')) return;
    const s = document.createElement('style'); s.id = 'be-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  const TARJETA = '.preset-card, .preset-btn, .se-btn';
  const GRUPO = '.preset-grupo, .se-grupo';
  const textoDe = el => {
    const nom = (el.querySelector('.preset-nombre, .se-nombre') || {}).textContent || '';
    return norm(`${el.textContent} ${PALABRAS[nom.trim()] || ''}`);
  };
  /* ⭐ Los estados del CORE (dueño, 2026-12-01: «A) Un botón "Ver todos" al pie de la lista, que despliega el resto»): de los de fábrica
     (valor «std:…»), a la vista solo los de ESTADOS_CORE (comun/estados-presets.js); el resto, con «Ver todos» o al buscar. «Mis presets» se ven siempre. */
  let CORE_SET = null;   // (se arma al usarlo: en la ficha este archivo se carga antes que estados-presets.js)
  const core = () => CORE_SET || (CORE_SET = typeof ESTADOS_CORE === 'undefined' ? null : new Set(Object.values(ESTADOS_CORE).flat()));
  const esExtra = el => {
    if(el._beExtra !== undefined) return el._beExtra;
    const b = el.matches('[data-preset],[data-presetcreep],[data-se]') ? el : el.querySelector('[data-preset],[data-presetcreep],[data-se]');
    const v = b ? (b.dataset.preset || b.dataset.presetcreep || b.dataset.se || '') : '';
    const nom = ((el.querySelector('.preset-nombre, .se-nombre') || {}).textContent || '').trim();
    const C = core();
    return (el._beExtra = !!C && v.startsWith('std:') && !C.has(nom));
  };
  function filtrar(cont, q){
    const palabras = norm(q).split(/\s+/).filter(Boolean);
    const todos = !!cont._beTodos || palabras.length > 0;
    let alguna = false;
    cont.querySelectorAll(TARJETA).forEach(el => {
      const ve = (todos || !esExtra(el)) && (!palabras.length || palabras.every(p => (el._beTexto || (el._beTexto = textoDe(el))).includes(p)));
      el.style.display = ve ? '' : 'none';
      if(ve) alguna = true;
    });
    // Un grupo sin tarjetas a la vista (el título y su grilla, que viene justo después) se esconde.
    cont.querySelectorAll(GRUPO).forEach(g => {
      const grid = g.nextElementSibling;
      const nVe = grid ? [...grid.querySelectorAll(TARJETA)].filter(el => el.style.display !== 'none').length : 0, hay = nVe > 0;
      // El número del título («Buffs · 16») cuenta las que se ven, no el total (con el core, 2026-12-01).
      if(g.children.length === 0){ if(g._beTit === undefined) g._beTit = g.textContent; if(/·\s*[\d.]+\s*$/.test(g._beTit)) g.textContent = g._beTit.replace(/·\s*[\d.]+\s*$/, '· ' + nVe); }
      g.style.display = hay ? '' : 'none';
      if(grid) grid.style.display = hay ? '' : 'none';
    });
    const v = cont.querySelector('.be-vacio');
    if(v) v.hidden = alguna || !palabras.length;
    const bt = cont.querySelector('.be-todos');
    if(bt){
      const n = [...cont.querySelectorAll(TARJETA)].filter(esExtra).length;
      bt.hidden = !n || palabras.length > 0;
      bt.textContent = cont._beTodos ? '▴ Ver solo los principales' : `▾ Ver todos (${n} más)`;
    }
  }
  function conectar(cont){
    if(!cont) return;
    estilos();
    const viejo = cont.querySelector('.be-caja');
    if(viejo) viejo.remove();
    const caja = document.createElement('div');
    caja.className = 'be-caja';
    caja.innerHTML = '<input type="search" placeholder="🔎 Buscar por nombre o palabra clave (regen, escudo, veneno, control…)" aria-label="Buscar un estado">';
    const vacio = document.createElement('div');
    vacio.className = 'be-vacio'; vacio.hidden = true; vacio.textContent = 'Ningún estado coincide con la búsqueda.';
    cont.prepend(vacio);
    cont.prepend(caja);
    const viejoT = cont.querySelector('.be-todos');
    if(viejoT) viejoT.remove();
    cont._beTodos = false;
    const bTodos = document.createElement('button');
    bTodos.type = 'button'; bTodos.className = 'be-todos';
    cont.append(bTodos);
    const input = caja.querySelector('input');
    bTodos.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); cont._beTodos = !cont._beTodos; filtrar(cont, input.value); });
    input.addEventListener('input', () => filtrar(cont, input.value));
    // Escape con texto escrito: borra la búsqueda (no cierra la ventana).
    input.addEventListener('keydown', e => { if(e.key === 'Escape' && input.value){ e.preventDefault(); e.stopPropagation(); input.value = ''; filtrar(cont, ''); } });
    filtrar(cont, '');
    setTimeout(() => { try{ input.focus({preventScroll: true}); }catch(err){} }, 30);
  }
  return {conectar, filtrar, norm, PALABRAS};
})();
