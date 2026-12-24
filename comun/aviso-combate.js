/* comun/aviso-combate.js — el pop-up de un efecto de combate, para quien lo recibe (2026-10-03, pedido del dueño: «al triggerearse una trampa
   debe aparecer un pop-up que visualmente haga referencia a los botones y el menú del duelo; todos los pop-ups de anuncio de efectos de combate,
   a quien lo afecta, con la misma estética. Empezar a unificar estéticas y menúes»). Al resto de la mesa se lo cuenta la Crónica (el mapa, js/16).

   Usa los estilos del cuadro del duelo (`Duelo.estilos()`, comun/duelo.js: .duelo-caja, .duelo-cab, .duelo-paso, .duelo-veredicto, .duelo-pie):
   una cabecera con el ícono y el título, una tarjeta por paso (la tirada para evitarla, el daño, el estado…), el cartel grande del resultado y
   «Entendido».
   AvisoCombate.mostrar({icono, titulo, pasos: [{titulo, texto}] | [texto], veredicto: {tono: 'malo' | 'bueno' | 'neutro', grande, chico},
     texto (si no hay pasos), aMano (lo que queda para hacer a mano), boton ('Entendido'), alCerrar}) — uno por vez: el nuevo reemplaza al viejo.
   AvisoCombate.cerrar(). */
const AvisoCombate = (() => {
  const TONO = {malo: 'fallo', bueno: 'pego', neutro: 'bloqueado'};   // los colores del veredicto del duelo: rojo, verde, azul
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  let abierto = null;
  function estilosPropios(){
    if(document.getElementById('aviso-combate-css')) return;
    const s = document.createElement('style');
    s.id = 'aviso-combate-css';
    // z-index 99100 (2026-10-08): por encima del cuadro del duelo (99000) — un anuncio que llega con el duelo abierto (la Polilla) se tiene que ver.
    s.textContent = `.aviso-combate-fondo{position:fixed;inset:0;z-index:99100;background:rgba(6,8,14,.62);display:flex;align-items:center;justify-content:center;padding:12px}
      .aviso-combate-fondo .duelo-caja{width:min(560px,100%)}
      .aviso-combate-fondo .duelo-paso p{margin:0;line-height:1.4}
      .aviso-combate-fondo .duelo-veredicto .grande{font-size:34px}
      .aviso-combate-fondo .duelo-pie{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
      .aviso-combate-fondo .duelo-pie button:disabled{opacity:.55;cursor:default}
      .aviso-combate-fondo .duelo-paso.aviso-espera{border-style:dashed;opacity:.9}
      .aviso-combate-fondo .duelo-paso p{white-space:pre-line}
      .aviso-combate-fondo .aviso-mano{font-size:13px;color:#c7cee2;background:#1a2030;border:1px dashed #39435c;border-radius:10px;padding:8px 12px}
      .aviso-combate-fondo .aviso-chip{display:none}
      .aviso-combate-fondo.aviso-min{background:transparent;pointer-events:none;align-items:flex-end;padding-bottom:84px}
      .aviso-combate-fondo.aviso-min .duelo-caja{display:none}
      .aviso-combate-fondo.aviso-min .aviso-chip{display:inline-flex;align-items:center;gap:8px;pointer-events:auto;cursor:pointer;background:#141a26;color:#e6e9f2;border:1px solid #2d6cdf;
        border-radius:999px;padding:8px 16px;font:700 14px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.55)}
      .aviso-combate-fondo.aviso-min .aviso-chip:hover{background:#1f2a40}`;
    document.head.appendChild(s);
  }
  function cerrar(){
    if(!abierto) return;
    const a = abierto;
    abierto = null;
    a.el.remove();
    if(a.alCerrar) try{ a.alCerrar(); }catch(err){ console.error(err); }
  }
  /* `grilla: true` (2026-10-08, la Varita del caos): los botones en una grilla, para elegir entre muchos.
     Paso a paso (2026-10-04, trampas: «cada tirada en su momento y cada resultado anunciado»): `botones: [{texto, alClic, sec, deshabilitado}]`
     reemplazan a «Entendido» (la tirada que toca ahora; `detalle`: una línea chica debajo del texto del botón, ej. qué hace el arma, 2026-10-04;
     `fila: true` (2026-10-11, el desplegable de las flechas especiales): el botón ocupa todo el ancho, alineado a la izquierda, como un renglón de una lista); un paso con `espera: true` es el que falta (punteado). Con `clave`, volver a llamar
     con la misma clave redibuja la ventana abierta sin cerrarla (ni llamar a alCerrar). */
  /* Un botón adentro de un paso (2026-11-22, «▶ Empieza tu turno» con la zona como un renglón más): `pasos: [{titulo, texto, botones: [{texto, alClic,
     sec, deshabilitado, titulo}]}]`. `sinPie: true`: sin la fila de botones de abajo (mientras falta algo de un paso). */
  function botonesPaso(p, i){
    const bs = Array.isArray(p.botones) ? p.botones : [];
    if(!bs.length) return '';
    return `<div class="duelo-pie" style="justify-content:flex-start;margin-top:8px">${bs.map((b, j) => `<button type="button" data-aviso-pb="${i}:${j}"${b.sec ? ' class="sec"' : ''}${b.titulo ? ` title="${e(b.titulo)}"` : ''}${b.deshabilitado ? ' disabled' : ''}>${e(b.texto)}</button>`).join('')}</div>`;
  }
  /* Esconder la ventana abierta sin cerrarla (2026-11-22): mientras se tira algo que abre el cuadro del duelo, la ventana no lo tapa. Escondida,
     `abierto()` da false (no hay nada al centro: otro aviso puede salir, y si sale la reemplaza) y `escondida(clave)` dice si es esa. */
  function esconder(clave, si){
    if(!abierto || (clave && abierto.clave !== clave)) return false;
    abierto.escondido = !!si;
    abierto.el.style.display = si ? 'none' : '';
    return true;
  }
  function mostrar(o){
    o = o || {};
    if(typeof Duelo !== 'undefined' && Duelo.estilos) Duelo.estilos();
    estilosPropios();
    const mismo = abierto && o.clave && abierto.clave === o.clave;
    if(abierto && !mismo){ const a = abierto; abierto = null; a.el.remove(); }
    const pasos = (o.pasos || []).map(p => typeof p === 'string' ? {texto: p} : p).filter(p => p && (p.texto || p.titulo));
    const v = o.veredicto && o.veredicto.grande ? o.veredicto : null;
    const botones = o.botones || [];
    const f = mismo ? abierto.el : document.createElement('div');
    const achicada = mismo && f.classList.contains('aviso-min');
    f.className = 'aviso-combate-fondo' + (achicada ? ' aviso-min' : '');
    f.innerHTML = `<div class="duelo-caja" role="dialog" aria-modal="true">
      <div class="duelo-cab"><span>${e(o.icono || '⚔')} ${e(o.titulo || '')}</span><div class="bt">${o.minimizable === false ? '' : '<button type="button" data-aviso-min title="Achicar para mirar el mapa (vuelve con el botón de abajo)">—</button>'}${o.soloBoton ? '' : '<button type="button" data-aviso-x title="Cerrar">✕</button>'}</div></div>
      <div class="duelo-cuerpo">
        ${pasos.length ? pasos.map((p, i) => `<div class="duelo-paso${p.espera ? ' aviso-espera' : ''}"><h4><span class="n">${i + 1}</span>${e(p.titulo || 'Qué pasó')}</h4><p>${p.html ? p.html : e(p.texto || '')}</p>${botonesPaso(p, i)}</div>`).join('')
          : o.texto ? `<div class="duelo-paso"><p>${e(o.texto)}</p></div>` : ''}
        ${v ? `<div class="duelo-veredicto ${TONO[v.tono] || 'bloqueado'}"><div class="grande">${e(v.grande)}</div>${v.chico ? `<div class="chico">${e(v.chico)}</div>` : ''}</div>` : ''}
        ${o.aMano ? `<div class="aviso-mano">✋ ${e(o.aMano)}</div>` : ''}
        ${o.sinPie ? '' : `<div class="duelo-pie"${o.grilla ? ' style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px"' : ''}>${botones.length
          ? botones.map((b, i) => `<button type="button" data-aviso-b="${i}"${b.id ? ` id="${e(b.id)}"` : ''}${b.sec ? ' class="sec"' : ''}${b.fila ? ' style="flex:1 1 100%;text-align:left;padding:7px 12px"' : ''}${b.titulo ? ` title="${e(b.titulo)}"` : ''}${b.deshabilitado ? ' disabled' : ''}>${e(b.texto)}${b.detalle ? `<small style="display:block;font-weight:400;font-size:12px;line-height:1.35;opacity:.88;margin-top:4px;white-space:normal;text-align:left">${e(b.detalle)}</small>` : ''}</button>`).join('')
          : `<button type="button" data-aviso-ok>${e(o.boton || 'Entendido')}</button>`}</div>`}
      </div>
    </div><button type="button" class="aviso-chip" data-aviso-vuelve title="Volver a abrir">${e(o.icono || '⚔')} ${e(o.titulo || '')} · ▲ Ver</button>`;
    f.onclick = ev => {
      // — Achicar (2026-12-18, dueño: «este menú no me permite ver el mapa para entender cuál es el obstáculo, y no puedo minimizarlo»):
      // la ventana se va, el mapa queda libre y abajo queda un botón para volver a abrirla. Sigue esperando la respuesta.
      if(ev.target.closest('[data-aviso-min]')){ f.classList.add('aviso-min'); return; }
      if(ev.target.closest('[data-aviso-vuelve]')){ f.classList.remove('aviso-min'); const k = f.querySelector('[data-aviso-b]:not([disabled]),[data-aviso-ok]'); if(k) k.focus(); return; }
      const pb = ev.target.closest('[data-aviso-pb]');
      if(pb){ const [i, j] = String(pb.dataset.avisoPb).split(':').map(Number); const x = ((pasos[i] || {}).botones || [])[j]; if(x && x.alClic && !pb.disabled) x.alClic(); return; }
      const b = ev.target.closest('[data-aviso-b]');
      if(b){ const x = botones[Number(b.dataset.avisoB)]; if(x && x.alClic && !b.disabled) x.alClic(); return; }
      if(ev.target === f && o.soloBoton) return;   // `soloBoton` (2026-10-22, dueño): se cierra solo con su botón, no con un clic afuera
      if(ev.target === f || ev.target.closest('[data-aviso-x],[data-aviso-ok]')) cerrar();
    };
    if(!mismo) document.body.appendChild(f);
    const escondido = mismo && abierto.escondido;
    abierto = {el: f, alCerrar: o.alCerrar, clave: o.clave || '', soloBoton: !!o.soloBoton, escondido};
    f.style.display = escondido ? 'none' : '';
    const ok = f.querySelector('[data-aviso-b]:not([disabled]),[data-aviso-pb]:not([disabled]),[data-aviso-ok]');
    if(ok) ok.focus();
  }
  document.addEventListener('keydown', ev => {
    if(abierto && !abierto.escondido && ev.key === 'Escape'){
      ev.stopImmediatePropagation();
      if(abierto.el.classList.contains('aviso-min')){ abierto.el.classList.remove('aviso-min'); return; }   // achicada: Esc la vuelve a abrir
      if(!abierto.soloBoton) cerrar();
    }
  }, true);

  /* Los carteles que piden algo (tirar, decidir, esperar): el mismo marco, pero SIN oscurecer el mapa (hay que poder mirarlo, y en el dodge
     roll mover el token). cartel(clave, o) dibuja o redibuja el de esa clave; cartel(clave, null) lo saca. Varios a la vez se apilan.
     o: {icono, titulo, pasos, texto, veredicto, aMano, botones: [{texto, alClic, sec, id, titulo, deshabilitado}], posicion: 'centro' | 'abajo' | 'derecha'}.
     'derecha' (2026-12-24): suelto, donde va el cuadro del duelo; el lugar justo se lo da quien lo abre (`style.inset`: vtt js/155, dcCartelFoco).
     Lo usan los carteles del mapa: zonas, «Algo está fuera de lugar», la detección del GM, el ataque de oportunidad y el dodge roll. */
  const carteles = new Map();
  function estilosCartel(){
    if(document.getElementById('aviso-cartel-css')) return;
    const s = document.createElement('style');
    s.id = 'aviso-cartel-css';
    s.textContent = `.aviso-carteles-col{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:99500;width:min(520px,94vw);display:flex;flex-direction:column;gap:10px;max-height:88vh;overflow:auto}
      .aviso-carteles-col:empty{display:none}
      .aviso-combate-cartel.abajo{position:fixed;left:50%;bottom:calc(16px + var(--duelo-avisos-alto, 0px));transform:translateX(-50%);z-index:99500;width:min(520px,94vw);max-height:calc(100vh - 32px - var(--duelo-avisos-alto, 0px));overflow:auto}
      .aviso-combate-cartel.derecha{position:fixed;right:10px;top:50%;z-index:99500;width:min(520px,94vw);display:flex;align-items:center;pointer-events:none}
      .aviso-combate-cartel.derecha .duelo-caja{pointer-events:auto}
      .aviso-combate-cartel .duelo-caja{width:100%;max-height:70vh}
      .aviso-combate-cartel .duelo-cuerpo{gap:12px}
      .aviso-combate-cartel .duelo-paso p,.aviso-combate-cartel .aviso-texto{margin:0;line-height:1.45}
      .aviso-combate-cartel .duelo-veredicto .grande{font-size:28px}
      .aviso-combate-cartel .duelo-pie{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
      .aviso-combate-cartel .duelo-pie button:disabled{opacity:.55;cursor:default}`;
    document.head.appendChild(s);
  }
  // (2026-11-13, dueño: «el menú del duelo tapa un menú chico… donde se le ofrece tirar dodge roll»): los carteles que piden algo van POR ENCIMA del
  // cuadro del duelo (99000): son chicos y si quedan tapados nadie contesta (el dodge roll, el ataque de oportunidad del GM…).
  // Los del centro van en una columna (uno debajo del otro, sin taparse); el de abajo (dodge roll) va suelto.
  function columna(){
    let c = document.getElementById('aviso-carteles-col');
    if(!c){ c = document.createElement('div'); c.id = 'aviso-carteles-col'; c.className = 'aviso-carteles-col'; document.body.appendChild(c); }
    return c;
  }
  function acomodarCarteles(){
    carteles.forEach(el => { const destino = el.classList.contains('abajo') || el.classList.contains('derecha') ? document.body : columna(); if(el.parentNode !== destino) destino.appendChild(el); });
  }
  function cartel(clave, o){
    let el = carteles.get(clave);
    if(!o){ if(el){ el.remove(); carteles.delete(clave); acomodarCarteles(); } return null; }
    if(typeof Duelo !== 'undefined' && Duelo.estilos) Duelo.estilos();
    estilosPropios(); estilosCartel();
    if(!el){ el = document.createElement('div'); el.className = 'aviso-combate-cartel'; carteles.set(clave, el); }
    el.classList.toggle('abajo', o.posicion === 'abajo');
    el.classList.toggle('derecha', o.posicion === 'derecha');
    const pasos = (o.pasos || []).map(p => typeof p === 'string' ? {texto: p} : p).filter(p => p && (p.texto || p.titulo));
    const v = o.veredicto && o.veredicto.grande ? o.veredicto : null;
    const botones = o.botones || [];
    el.innerHTML = `<div class="duelo-caja" role="dialog">
      <div class="duelo-cab"><span>${e(o.icono || '⚔')} ${e(o.titulo || '')}</span></div>
      <div class="duelo-cuerpo">
        ${pasos.map((p, i) => `<div class="duelo-paso"><h4><span class="n">${i + 1}</span>${e(p.titulo || 'Qué pasó')}</h4><p>${p.html ? p.html : e(p.texto || '')}</p></div>`).join('')}
        ${o.texto ? `<p class="aviso-texto">${e(o.texto)}</p>` : ''}
        ${v ? `<div class="duelo-veredicto ${TONO[v.tono] || 'bloqueado'}"><div class="grande">${e(v.grande)}</div>${v.chico ? `<div class="chico">${e(v.chico)}</div>` : ''}</div>` : ''}
        ${o.aMano ? `<div class="aviso-mano">✋ ${e(o.aMano)}</div>` : ''}
        ${botones.length ? `<div class="duelo-pie"${botones.some(b => b.detalle) ? ' style="flex-direction:column;align-items:stretch"' : ''}>${botones.map((b, i) => `<button type="button" data-cartel-b="${i}"${b.id ? ` id="${e(b.id)}"` : ''}${b.sec ? ' class="sec"' : ''}${b.titulo ? ` title="${e(b.titulo)}"` : ''}${b.deshabilitado ? ' disabled' : ''}>${e(b.texto)}${b.detalle ? `<small style="display:block;font-weight:400;font-size:12px;line-height:1.35;opacity:.88;margin-top:4px;white-space:normal;text-align:left">${e(b.detalle)}</small>` : ''}</button>`).join('')}</div>` : ''}
      </div>
    </div>`;
    el.querySelectorAll('[data-cartel-b]').forEach(b => { const x = botones[Number(b.dataset.cartelB)]; b.onclick = () => { if(x && x.alClic) x.alClic(); }; });
    acomodarCarteles();
    return el;
  }
  /* Una pregunta de sí o no con la estética del duelo, en vez del cartel del navegador («elsauloel.github.io dice…»; dueño, 2026-10-08: «se siente
     raro, ¿se podría integrar?»). preguntar(texto, {titulo, icono, si, no}) → Promise<boolean>. Va arriba de todo (también del cuadro del duelo) y no
     cierra otro aviso que esté abierto; Esc, ✕ o clic afuera = no; Enter = sí. */
  function preguntar(texto, o){
    o = o || {};
    if(typeof Confirmar !== 'undefined') return Confirmar.preguntar(texto, {titulo: '¿Seguir igual?', si: 'Sí, igual', ...o});   // la pieza común (comun/confirmar.js, 2026-10-09)
    if(typeof Duelo !== 'undefined' && Duelo.estilos) Duelo.estilos();
    estilosPropios();
    return new Promise(ok => {
      const f = document.createElement('div');
      f.className = 'aviso-combate-fondo aviso-pregunta';
      f.style.zIndex = '100020';
      f.innerHTML = `<div class="duelo-caja" role="dialog" aria-modal="true" style="max-width:520px">
        <div class="duelo-cab"><span>${e(o.icono || '❓')} ${e(o.titulo || '¿Seguir igual?')}</span><div class="bt"><button type="button" data-p="no" title="Cancelar">✕</button></div></div>
        <div class="duelo-cuerpo"><div class="duelo-paso"><p style="white-space:pre-line">${e(texto)}</p></div>
          <div class="duelo-pie"><button type="button" data-p="si">${e(o.si || 'Sí, igual')}</button><button type="button" class="sec" data-p="no">${e(o.no || 'Cancelar')}</button></div></div>
      </div>`;
      const tecla = ev => {
        if(ev.key === 'Escape'){ ev.stopImmediatePropagation(); ev.preventDefault(); fin(false); }
        else if(ev.key === 'Enter'){ ev.stopImmediatePropagation(); ev.preventDefault(); fin(true); }
      };
      const fin = v => { document.removeEventListener('keydown', tecla, true); f.remove(); ok(v); };
      f.onclick = ev => { const b = ev.target.closest('[data-p]'); if(b) fin(b.dataset.p === 'si'); else if(ev.target === f) fin(false); };
      document.addEventListener('keydown', tecla, true);
      document.body.appendChild(f);
      const b = f.querySelector('[data-p="si"]'); if(b) b.focus();
    });
  }
  return {mostrar, cerrar, abierto: () => !!abierto && !abierto.escondido, abiertoClave: () => abierto ? abierto.clave : null, esconder,
    escondida: clave => !!(abierto && abierto.escondido && (!clave || abierto.clave === clave)), cartel, preguntar};
})();
