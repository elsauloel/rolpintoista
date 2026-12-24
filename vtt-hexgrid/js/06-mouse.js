// js/06-mouse.js — tramo 6 de 14 del script de mapa.html (paso 5, nivel A: mismo código, en el mismo orden): mouse / dedo sobre el mapa.
/* ---------- Mouse / dedo sobre el mapa ---------- */

lienzo.addEventListener('contextmenu', e => e.preventDefault());
// Clic derecho con un token a medio arrastrar: cancela el movimiento y el
// token vuelve a donde estaba. (El botón derecho apretado con el izquierdo
// ya sostenido llega como mousedown, no siempre como pointerdown.)
function cancelarArrastreToken(){
  if(!arrastre) return false;
  const a = arrastre;
  arrastre = null;
  visibles.delete(a.id);
  lienzo.style.cursor = moverLibre ? 'crosshair' : 'default';
  toast('Movimiento cancelado');
  pedirDibujo();
  return true;
}
lienzo.addEventListener('mousedown', e => { if(e.button === 2) cancelarArrastreToken(); });
lienzo.addEventListener('pointerdown', e => {
  // ⏸ Partida en pausa (dueño, 2026-10-16: «uno pueda navegar el mapa, solo que no mover los tokens»; «hacer clic sobre un token propio o
  // ajeno y ver lo mismo que se ve durante una partida»): un jugador arrastra la vista, hace zoom (la rueda, más abajo) y toca un token para
  // ver su menú, pero nada se mueve ni se marca (tampoco el ping del clic derecho); lo que se puede cambiar lo frenan los permisos (js/04).
  if(pausaSoloMirar()){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    const pc = posEvento(e), mw = pantallaAMundo(pc.px, pc.py), idToken = tokenEn(mw.x, mw.y);
    if(idToken){ seleccionar(idToken); hudPonerNivel('vital'); }
    else if(!hudGlobo) seleccionar(null);
    paneo = {inicioX: pc.px, inicioY: pc.py, x: vista.x, y: vista.y};
    lienzo.style.cursor = 'grabbing';
    return;
  }
  // ✍ Marcando qué casillas disparan una trampa (js/173): el clic en una casilla suya la marca; el derecho termina sin cambiar nada.
  if(typeof trMarca !== 'undefined' && trMarca){
    if(e.pointerType === 'mouse' && e.button === 2){ trampaMarcarTerminar(false); return; }
    if(trampaMarcarClic(e)) return;
  }
  if(e.pointerType === 'mouse' && e.button === 2){
    // Con la Botonera o las Acciones abiertas, el clic derecho sobre el mapa (afuera de la ventana) las cierra.
    if(!$('#botonera-capa').hidden){ escapeABotonera(); return; }
    if(elegirDestinoCb){ elegirDestinoCancelar(); return; }
    if(colocando){ cancelarColocacion(); return; }
    if(cancelarArrastreToken()) return;
    // Con una herramienta de dibujo activa, el clic derecho es "salir de
    // acá" (no ping) — es la forma más práctica de volver al cursor
    // normal sin ir a buscar el botón de la barra lateral.
    // Con un borrador de Terreno/Formas esperando, el clic derecho lo descarta
    // (recién el siguiente sale de la herramienta).
    if(borradorElemento){ descartarBorradorElemento(); return; }
    if(herramientaActiva){ desactivarHerramienta(); return; }
    // Lo mismo con 🦶 Mover libre: el clic derecho lo apaga.
    if(moverLibre){ activarMoverLibre(moverLibre); return; }
    // Con la caja de herramientas abierta, el clic derecho la cierra (no hace ping).
    if(toolkitAbierto){ abrirToolkit(false); return; }
    const {px, py} = posEvento(e);
    const m = pantallaAMundo(px, py);
    guardarPing(m.x, m.y);
    return;
  }
  if(e.button !== 0 && e.pointerType === 'mouse') return;
  // Un clic en el mapa consolida el borrador (y nada más: no empieza otro).
  if(borradorElemento){ consolidarBorradorElemento(); return; }
  // Colocando un token nuevo: el clic elige la casilla y después la orientación.
  if(colocando){ const pc = posEvento(e); colocacionClic(pc.px, pc.py); return; }
  // Elegir un destino ya no se resuelve acá: arranca un paneo normal (para poder arrastrar el mapa y llegar
  // a un token lejos) y se resuelve al soltar, solo si no hubo arrastre de verdad — ver soltar().
  if(elegirDestinoCb){
    const pc = posEvento(e);
    paneo = {inicioX: pc.px, inicioY: pc.py, x: vista.x, y: vista.y};
    lienzo.style.cursor = 'grabbing';
    return;
  }
  // Pincel de niebla (GM): destapa o tapa lo que se arrastra.
  if(herramientaActiva === 'niebla' && soyGM){
    lienzo.setPointerCapture(e.pointerId);
    pincelNiebla = {celdas: new Set()};
    const pe = posEvento(e);
    nieblaPintar(pe.px, pe.py);
    lienzo.style.cursor = 'crosshair';
    return;
  }
  const {px, py} = posEvento(e);
  const m = pantallaAMundo(px, py);
  // ⏳ El relojito de una zona es un botón (2026-11-28, dueño: «que el mismo icono del relojito sea un botón»): para el GM y quien la puso, abre su
  // duración (selecciona el elemento y abre el ⚙ con los turnos listos). Va antes que el token: el reloj está en un vértice, encima de todo.
  const relojId = !herramientaActiva && !rutaPendiente && typeof relojEn === 'function' ? relojEn(m.x, m.y) : null;
  if(relojId){ e.preventDefault(); elementoSeleccionar(relojId); setTimeout(() => elementoDuracionAbrir(relojId), 0); return; }   // (después del mousedown: si no, el lienzo se queda con el foco)
  // 🔥 La llamita de un token que manejás: la apaga o la prende (N31, js/187).
  if(!herramientaActiva && !rutaPendiente && typeof luzClic === 'function' && luzClic(m)){ e.preventDefault(); return; }
  // ⚙📌🔁 Los botones de la forma seleccionada van antes que lo de abajo (2026-12-03, cola «El engranaje de una forma no se puede apretar»: el dueño
  // tocaba el ⚙ y se seleccionaban los hexágonos pintados del suelo, porque el dibujo de abajo se revisaba primero). Están dibujados encima de todo.
  const botonEl = herramientaActiva !== 'lapiz' && !rutaPendiente ? elementoBotonEn(m) : null;
  if(botonEl){
    e.preventDefault();
    if(botonEl === 'gear') abrirEditorElemento(elementoSeleccionado);
    else if(botonEl === 'rearmar') trampaRearmar(elementoSeleccionado);
    else if(botonEl === 'pin') moverElemento(elementoSeleccionado, {fijado: !elementos.get(elementoSeleccionado).fijado});
    return;
  }
  const id = tokenEn(m.x, m.y) || (!herramientaActiva && !moverLibre && typeof nubeAgarrableEn === 'function' ? nubeAgarrableEn(m) : null);   // 🦟 la Nube, desde su flor (js/152)
  lienzo.setPointerCapture(e.pointerId);
  const libre = moverLibre && tokens.get(moverLibre);
  if(libre && !rutaPendiente){
    if(id === moverLibre){
      // Arrastrar el token: sin ruta ni costo.
      const v = visibles.get(id) || hexCentro(libre.col, libre.fila);
      arrastre = {id, x: v.x, y: v.y, dx: v.x - m.x, dy: v.y - m.y, inicioX: px, inicioY: py, movio: false,
        ruta: [{col: libre.col, fila: libre.fila}], costo: null, avisado: false, libre: true};
      lienzo.style.cursor = 'grabbing';
      return;
    }
    // Tocar otra casilla: el token aparece ahí.
    const destino = mundoAHex(m.x, m.y);
    moverTokenLibre(moverLibre, destino.col, destino.fila);
    return;
  }
  // 🏹 Una flecha o un arma en el piso debajo de un token que no movés (la flecha que erró cae en la casilla del blanco): el clic va al objeto.
  const objetoDebajo = id && !puedoMover(tokens.get(id)) && typeof armaMovibleEn === 'function' && armaMovibleEn(m);
  if(id && !objetoDebajo && !herramientaActiva && typeof teleObjClic === 'function' && teleObjClic(id)){ try{ lienzo.releasePointerCapture(e.pointerId); }catch(err){} return; }   // 🔮 un objeto agarrado (js/147)
  if(id && !objetoDebajo){
    seleccionar(id);
    hudPonerNivel('vital');   // el clic izquierdo, siempre lo del combate
    const t = tokens.get(id);
    if(puedoMover(t)){
      const costo = costoMoverDe(t);
      if(rutaPendiente){
        // Ese clic confirmó el movimiento marcado: no empieza otro arrastre.
      }else if(costo && costo.porCasillero <= 0){
        toast('No te podés mover ahora (Inmovilizado o Tropezado: este turno no se mueve; si hace falta, el GM lo mueve con 🦶 Mover libre, tecla M)');
      }else{
        const v = visibles.get(id) || hexCentro(t.col, t.fila);
        arrastre = {id, x: v.x, y: v.y, dx: v.x - m.x, dy: v.y - m.y, inicioX: px, inicioY: py, movio: false,
          ruta: [{col: t.col, fila: t.fila}], costo, avisado: false};
        lienzo.style.cursor = 'grabbing';
        return;
      }
    }
  }else{
    // ✨ Un arma u objeto en el piso que este personaje puede levantar (titila): el clic pregunta «¿Querés levantarlo?» (js/27, 2026-10-22).
    // 🔮 Un arma que flota bajo la Telekinesis de un mago que esta pantalla maneja: el menú (moverla, atacar; js/147).
    if(!herramientaActiva && typeof teleClic === 'function' && teleClic(m)){ try{ lienzo.releasePointerCapture(e.pointerId); }catch(err){} return; }
    if(!herramientaActiva && typeof armaClicLevantar === 'function' && armaClicLevantar(m)){ try{ lienzo.releasePointerCapture(e.pointerId); }catch(err){} return; }
    // Colisión (solo GM): pintar casilleros arrastrando o de a uno; con Shift, borrar. No selecciona nada.
    if(herramientaActiva === 'elemento' && elemTipo === 'colision' && soyGM){
      const cc = mundoAHex(m.x, m.y);
      elementoSeleccionar(null);
      pintandoColision = {borrar: !!e.shiftKey, celdas: new Map([[colKey(cc), cc]]), ultima: cc};
      lienzo.style.cursor = 'crosshair';
      pedirDibujo();
      return;
    }
    // Handle de rotación del trazo ya seleccionado (si se puede manipular).
    if(trazoSeleccionado && trazos.has(trazoSeleccionado)){
      const ts = trazos.get(trazoSeleccionado);
      if(!ts.hex && puedeManipularTrazo(ts) && !ts.fijado){
        const h = trazoManijaMundo(ts);
        if(Math.hypot(m.x - h.x, m.y - h.y) <= 12 / vista.zoom){
          rotandoTrazo = {id: trazoSeleccionado};
          lienzo.style.cursor = 'grabbing';
          return;
        }
      }
    }
    // Un trazo permanente ahí: seleccionarlo y, si se puede, arrastrarlo.
    // Con el lápiz por casilleros activo se dibuja directo (un marcador
    // fijo ya puesto se selecciona saliendo de la herramienta).
    if(!herramientaActiva && clicBotonPared(m)) return;   // el 🧱 del dibujo seleccionado (js/34)
    if(!herramientaActiva && clicBotonPinTrazo(m)) return;   // el 📌 del dibujo seleccionado (js/34)
    if(!herramientaActiva && clicBotonTransp(m)) return;   // ◌ sin relleno (js/34)
    const idTrazo = (herramientaActiva === 'lapiz' && lapizEstilo !== 'libre') ? null : trazoEn(m.x, m.y);
    if(idTrazo){
      trazoSeleccionar(idTrazo);
      const t = trazos.get(idTrazo);
      // Un marcador por casilleros está atado a la grilla: se selecciona
      // (para borrarlo) pero no se arrastra ni se rota.
      if(!t.hex && puedeManipularTrazo(t) && !t.fijado){
        arrastreTrazo = {id: idTrazo, dx: m.x - t.origen.x, dy: m.y - t.origen.y, inicioX: px, inicioY: py, movio: false};
        lienzo.style.cursor = 'grabbing';
      }
      return;
    }
    // Lápiz activo: empieza un trazo nuevo a mano alzada.
    if(herramientaActiva === 'lapiz'){
      trazoSeleccionar(null);
      if(lapizEstilo === 'recta'){ rectaClic(m); lienzo.style.cursor = 'crosshair'; return; }   // 📐 clic, clic… (js/34)
      dibujando = lapizEstilo === 'casillas'
        ? {hex: true, celdas: [mundoAHex(m.x, m.y)], marcador: true}
        : {puntos: [m]};
      lienzo.style.cursor = 'crosshair';
      return;
    }
    // Botón de editar, de pinear/despinear y handle de rotación del
    // elemento (terreno/formas) ya seleccionado.
    if(elementoSeleccionado && elementos.has(elementoSeleccionado)){
      const els = elementos.get(elementoSeleccionado);
      if(puedeManipularElemento(els)){
        const g = elementoGearMundo(els);
        if(Math.hypot(m.x - g.x, m.y - g.y) <= 12 / vista.zoom){
          abrirEditorElemento(elementoSeleccionado);
          return;
        }
        // 🔁 Rearmar una trampa disparada, directo desde su botón redondo (js/07).
        if(typeof trampaRearmable === 'function' && trampaRearmable(els)){
          const q = elementoRearmarMundo(els);
          if(Math.hypot(m.x - q.x, m.y - q.y) <= 14 / vista.zoom){ trampaRearmar(elementoSeleccionado); return; }
        }
        const p = elementoPinMundo(els);
        if(Math.hypot(m.x - p.x, m.y - p.y) <= 12 / vista.zoom){
          moverElemento(elementoSeleccionado, {fijado: !els.fijado});
          return;
        }
        if(!els.fijado){
          const h = elementoManijaMundo(els);
          if(Math.hypot(m.x - h.x, m.y - h.y) <= 12 / vista.zoom){
            rotandoElemento = {id: elementoSeleccionado};
            lienzo.style.cursor = 'grabbing';
            return;
          }
        }
      }
    }
    // Un elemento (terreno/formas) en esta casilla: seleccionarlo y, si se
    // puede y no está pineado, prepararlo para arrastrarlo. Pineado: se
    // comporta como el terreno de abajo — clickear y arrastrar mueve el
    // mapa, no el elemento (para eso está el botón de despinear).
    const casillaClic = mundoAHex(m.x, m.y);
    const idElemento = objetoDebajo || elementoEn(casillaClic.col, casillaClic.fila);
    if(idElemento){
      const elHit = elementos.get(idElemento);
      elementoSeleccionar(idElemento);
      // 🏹🗡 Un objeto en el piso (la flecha que erró, el arma que se cayó; 2026-11-27, dueño: «debería poder hacerse con mover libre»): va fijado
      // para que nadie lo arrastre sin querer, pero el GM y quien lo dejó lo mueven arrastrándolo, sin No2 (como 🦶 Mover libre). Un clic sin
      // arrastrar sigue preguntando si lo levanta (`levantar`, al soltar).
      const objetoPiso = elHit.arma && puedeManipularElemento(elHit);
      if(elHit.fijado && !objetoPiso){
        paneo = {inicioX: px, inicioY: py, x: vista.x, y: vista.y};
        lienzo.style.cursor = 'grabbing';
        return;
      }
      if(puedeManipularElemento(elHit)){
        arrastreElemento = {id: idElemento, inicioX: px, inicioY: py, movio: false, levantar: objetoPiso,
          origen0: elHit.origen ? {col: elHit.origen.col, fila: elHit.origen.fila} : null,
          trampaVista: typeof trampaArrastreInicio === 'function' && trampaArrastreInicio(elHit)};   // 🪤👁 los conos de los rivales (js/79)
        if(typeof imgLibreDe === 'function' && imgLibreDe(elHit)) imgLibreArrastreInicio(arrastreElemento, elHit, px, py);   // 🖼 sin la grilla (js/172)
        lienzo.style.cursor = 'grabbing';
      }
      return;
    }
    // Terreno/Formas activo: crea un elemento nuevo (flor de un clic;
    // línea/libre se arman arrastrando, ver pointermove/soltar).
    if(dibujaElemento()){
      elementoSeleccionar(null);
      dibujandoElemento = {tipo: elemTipo, origen: casillaClic, celdas: new Map([['0,0', {dq: 0, dr: 0}]])};
      lienzo.style.cursor = 'crosshair';
      return;
    }
    // Con el engranaje abierto, el primer clic en el mapa solo lo cierra:
    // así no se pierde lo que se estaba por guardar.
    if(hudGlobo){ hudCerrar(); renderPanel(); pedirDibujo(); return; }
    seleccionar(null);
    trazoSeleccionar(null);
    elementoSeleccionar(null);
    if(moverFondo && soyGM && fondo){
      arrastreFondo = {inicioX: px, inicioY: py, x: fondo.x, y: fondo.y};
      lienzo.style.cursor = 'move';
      return;
    }
  }
  paneo = {inicioX: px, inicioY: py, x: vista.x, y: vista.y};
  lienzo.style.cursor = 'grabbing';
});

lienzo.addEventListener('pointermove', e => {
  const {px, py} = posEvento(e);
  if(lineaPreview) lineaPreviewMover(pantallaAMundo(px, py));   // la línea recta que se está apuntando (js/13)
  if(typeof areaPreviaMover === 'function') areaPreviaMover(px, py);
  if(typeof imgLibreMover === 'function') imgLibreMover(px, py);   // 🖼 la imagen que se está colocando (js/172)   // 👁 el área que sigue al mouse (js/118)
  if(pincelNiebla){ nieblaPintar(px, py); return; }
  if(colocando){ colocacionMover(px, py); return; }
  if(dibujando && dibujando.recto){ rectaMover(pantallaAMundo(px, py)); return; }   // la recta de prueba sigue al mouse (js/34)
  if(dibujando){
    if(dibujando.hex){
      // Casillero por casillero, como la estela de un token (sin costo ni
      // obstáculos): volver sobre una casilla recorta la línea.
      const m = pantallaAMundo(px, py);
      extenderRuta({ruta: dibujando.celdas, costo: null, marcador: true}, mundoAHex(m.x, m.y));
    }else{
      dibujando.puntos.push(pantallaAMundo(px, py));
    }
    pedirDibujo();
    return;
  }
  if(pintandoColision){
    const m = pantallaAMundo(px, py);
    const cc = mundoAHex(m.x, m.y);
    const p = pintandoColision;
    if(cc.col !== p.ultima.col || cc.fila !== p.ultima.fila){
      // Se completan los casilleros del medio, para que un arrastre rápido no deje huecos.
      lineaHex(p.ultima, cc).forEach(c => p.celdas.set(colKey(c), c));
      p.ultima = cc;
      pedirDibujo();
    }
    return;
  }
  if(dibujandoElemento){
    const m = pantallaAMundo(px, py);
    const casilla = mundoAHex(m.x, m.y);
    const c0 = hexACubo(dibujandoElemento.origen), c1 = hexACubo(casilla);
    if(dibujandoElemento.tipo === 'flor'){
      // El clic fija el centro; el radio es la distancia hasta el mouse.
      const dq = c1.q - c0.q, dr = c1.r - c0.r;
      const radio = Math.min(TAMANO_ELEMENTO_MAX, (Math.abs(dq) + Math.abs(dr) + Math.abs(-dq - dr)) / 2);
      dibujandoElemento.celdas = new Map(celdasFlor(radio).map(c => [`${c.dq},${c.dr}`, c]));
    }else if(dibujandoElemento.tipo === 'linea'){
      // El largo lo da el arrastre: casilleros hasta donde está el mouse
      // (contando el origen), con un tope de LINEA_MAX_CELDAS.
      const dq = c1.q - c0.q, dr = c1.r - c0.r;
      const largo = Math.min(LINEA_MAX_CELDAS, (Math.abs(dq) + Math.abs(dr) + Math.abs(-dq - dr)) / 2 + 1);
      const celdas = celdasLinea({dq, dr}, largo);
      dibujandoElemento.celdas = new Map(celdas.map(c => [`${c.dq},${c.dr}`, c]));
    }else{
      dibujandoElemento.celdas.set(`${c1.q - c0.q},${c1.r - c0.r}`, {dq: c1.q - c0.q, dr: c1.r - c0.r});
    }
    pedirDibujo();
    return;
  }
  if(arrastreElemento){
    if(!arrastreElemento.movio && Math.hypot(px - arrastreElemento.inicioX, py - arrastreElemento.inicioY) < 4) return;
    arrastreElemento.movio = true;
    const els = elementos.get(arrastreElemento.id);
    if(els && arrastreElemento.imgAgarre) imgLibreArrastrar(arrastreElemento, els, px, py);   // 🖼 sin la grilla (js/172)
    else if(els){ const m = pantallaAMundo(px, py); els.origen = mundoAHex(m.x, m.y); }
    pedirDibujo();
    return;
  }
  if(rotandoElemento){
    const els = elementos.get(rotandoElemento.id);
    if(els && typeof imgLibreDe === 'function' && imgLibreDe(els)){ imgLibreGirar(rotandoElemento, els, px, py, e.shiftKey); pedirDibujo(); return; }   // 🖼 giro libre (js/172)
    if(els){
      const m = pantallaAMundo(px, py);
      const c = hexCentro(els.origen.col, els.origen.fila);
      const dx = m.x - c.x, dy = m.y - c.y;
      if(Math.hypot(dx, dy) > 6 / vista.zoom){
        const ang = (Math.atan2(-dx, dy) * 180 / Math.PI + 360) % 360;
        els.rotacion = Math.round(ang / 60) * 60 % 360;
      }
    }
    pedirDibujo();
    return;
  }
  if(arrastreTrazo){
    if(!arrastreTrazo.movio && Math.hypot(px - arrastreTrazo.inicioX, py - arrastreTrazo.inicioY) < 4) return;
    arrastreTrazo.movio = true;
    const m = pantallaAMundo(px, py);
    const t = trazos.get(arrastreTrazo.id);
    if(t){ t.origen.x = m.x - arrastreTrazo.dx; t.origen.y = m.y - arrastreTrazo.dy; }
    pedirDibujo();
    return;
  }
  if(rotandoTrazo){
    const t = trazos.get(rotandoTrazo.id);
    if(t){
      const m = pantallaAMundo(px, py);
      const dx = m.x - t.origen.x, dy = m.y - t.origen.y;
      if(Math.hypot(dx, dy) > 4 / vista.zoom) t.rotacion = (Math.atan2(-dx, dy) * 180 / Math.PI + 360) % 360;
    }
    pedirDibujo();
    return;
  }
  if(arrastre){
    if(!arrastre.movio && Math.hypot(px - arrastre.inicioX, py - arrastre.inicioY) < 4) return;
    arrastre.movio = true;
    const m = pantallaAMundo(px, py);
    arrastre.x = m.x + arrastre.dx; arrastre.y = m.y + arrastre.dy;
    arrastre.chocado = false;
    if(!arrastre.libre){
      arrastre.chocado = extenderRuta(arrastre, mundoAHex(arrastre.x, arrastre.y));
      if(arrastre.chocado){
        // Choque: el token no sigue al mouse, apenas se "apoya" contra el
        // obstáculo desde la última casilla libre.
        const u = arrastre.ruta[arrastre.ruta.length - 1];
        const cu = hexCentro(u.col, u.fila);
        const vx = arrastre.x - cu.x, vy = arrastre.y - cu.y;
        const largo = Math.hypot(vx, vy), tope = HEX * 0.3;
        if(largo > tope){ arrastre.x = cu.x + vx / largo * tope; arrastre.y = cu.y + vy / largo * tope; }
        lienzo.style.cursor = 'not-allowed';
      }
    }
    pedirDibujo();
    return;
  }
  if(arrastreFondo){
    fondo.x = arrastreFondo.x + (px - arrastreFondo.inicioX) / vista.zoom;
    fondo.y = arrastreFondo.y + (py - arrastreFondo.inicioY) / vista.zoom;
    pedirDibujo();
    return;
  }
  if(paneo){
    vista.x = paneo.x + px - paneo.inicioX;
    vista.y = paneo.y + py - paneo.inicioY;
    pedirDibujo();
    return;
  }
  const m = pantallaAMundo(px, py);
  const id = tokenEn(m.x, m.y);
  if(elegirDestinoCb){ lienzo.style.cursor = 'crosshair'; return; }   // sin arrastrar: sigue esperando el clic que elige el destino
  if(moverLibre){ lienzo.style.cursor = id === moverLibre ? 'grab' : 'crosshair'; return; }
  if(!id){
    if(!herramientaActiva && typeof nubeAgarrableEn === 'function' && nubeAgarrableEn(m)){ lienzo.style.cursor = 'grab'; return; }   // 🦟 la flor de la Nube
    if(trazoSeleccionado && trazos.has(trazoSeleccionado) && !trazos.get(trazoSeleccionado).hex && !trazos.get(trazoSeleccionado).fijado && puedeManipularTrazo(trazos.get(trazoSeleccionado))){
      const h = trazoManijaMundo(trazos.get(trazoSeleccionado));
      if(Math.hypot(m.x - h.x, m.y - h.y) <= 12 / vista.zoom){ lienzo.style.cursor = 'grab'; return; }
    }
    if(elementoBotonEn(m)){ lienzo.style.cursor = 'pointer'; return; }   // (antes que el dibujo de abajo, como el clic)
    const idTrazo = trazoEn(m.x, m.y);
    if(idTrazo){ const tz = trazos.get(idTrazo); lienzo.style.cursor = !tz.hex && puedeManipularTrazo(tz) ? 'grab' : 'pointer'; return; }
    if(elementoSeleccionado && elementos.has(elementoSeleccionado) && puedeManipularElemento(elementos.get(elementoSeleccionado))){
      const els = elementos.get(elementoSeleccionado);
      const g = elementoGearMundo(els);
      if(Math.hypot(m.x - g.x, m.y - g.y) <= 12 / vista.zoom){ lienzo.style.cursor = 'pointer'; return; }
      if(typeof trampaRearmable === 'function' && trampaRearmable(els)){ const q = elementoRearmarMundo(els); if(Math.hypot(m.x - q.x, m.y - q.y) <= 14 / vista.zoom){ lienzo.style.cursor = 'pointer'; return; } }
      const p = elementoPinMundo(els);
      if(Math.hypot(m.x - p.x, m.y - p.y) <= 12 / vista.zoom){ lienzo.style.cursor = 'pointer'; return; }
      if(!els.fijado){
        const h = elementoManijaMundo(els);
        if(Math.hypot(m.x - h.x, m.y - h.y) <= 12 / vista.zoom){ lienzo.style.cursor = 'grab'; return; }
      }
    }
    const casilla = mundoAHex(m.x, m.y);
    const idElemento = elementoEn(casilla.col, casilla.fila);
    if(idElemento){
      const elHover = elementos.get(idElemento);
      lienzo.style.cursor = elHover.fijado ? 'default' : (puedeManipularElemento(elHover) ? 'grab' : 'pointer');
      return;
    }
    if(herramientaActiva === 'lapiz' || dibujaElemento()){ lienzo.style.cursor = 'crosshair'; return; }
  }
  lienzo.style.cursor = id ? (puedoMover(tokens.get(id)) ? 'grab' : 'pointer') : (moverFondo && soyGM && fondo ? 'move' : 'default');
});

// Casilleros que alcanzan a pagarse con los Nitros disponibles (Infinity si
// el token se mueve sin costo). Los que siguen se dibujan en rojo.
function pasosPagables(costo, ruta){
  if(!costo || costo.dodge) return Infinity;   // el dodge roll se hace aunque no alcancen los No2 (queda en negativo, 2026-10-06)
  if(ruta){ const a = costoPasos(ruta, costo.porCasillero, costo.gratis, costo.recargo, costo.levita, costo.ext, costo.sprint, costo.miedo, costo.quien); let n = 0; while(n < a.length && a[n] <= costo.disponibles) n++; return n; }   // con terreno lento
  return Math.max(0, Math.floor(costo.disponibles / costo.porCasillero));
}

// La ruta sigue al token casilla por casilla. Volver sobre una casilla ya
// recorrida borra la estela desde ahí. Pasarse de los Nitros se permite
// (quedan en negativo), pero avisa y la estela sigue en rojo.
// Devuelve true si un elemento sólido cortó el avance: el token "se choca"
// y se queda en la última casilla libre.
/* 🧭 El rodeo (2026-10-12, dueño: «que el mapa calcule la ruta más corta para rodear un objeto»; P46): el camino más corto (A*) de una casilla a
   otra sin pisar nada Sólido ni cruzar una pared de línea; un paso que sale de terreno lento cuesta lo que cuesta salir de ahí. Los tokens no
   tapan (no hay choque entre tokens). → [casillas sin la de partida] o null (no hay paso, o queda más lejos de lo razonable). */
const RODEO_MAX_NODOS = 3000;
/* Los rivales cortan el paso (dueño, 2026-10-12): en modo combate, las casillas de los tokens rivales que esta pantalla ve (los ocultos o en
   sigilo que no se ven, no: si no, delatarían dónde están). Por un aliado se pasa, pero no se termina encima de nadie (rutaSoltada). */
const nubeLibre = t => typeof nubeSinLugar === 'function' && nubeSinLugar(t);   // 🦟 (js/152)
function celdasQueTapan(id){
  const s = new Set(), yo = tokens.get(id);
  if(!yo || modoMapa !== 'combate' || vuelaToken(yo) || nubeLibre(yo)) return s;   // 🕊 el que vuela pasa por encima (js/04; antes, la oportunidad: js/17)
  tokens.forEach((t, tid) => {
    if(tid === id || !t || !dueloEsRival(yo, t) || nubeLibre(t)) return;   // 🦟 la Nube no tapa (js/152)
    if(tokenFueraDeCombate(t)) return;   // 💀 por encima de un caído se pasa, de los dos bandos y sin costo de más; no se termina encima (rutaSoltada) (N19, dueño, 2026-12-23)
    if(t.bajoTierra) return;   // 🕳 el montículo de uno bajo tierra se atraviesa (cuesta 2 No2, js/46; no se termina encima: más abajo) (2026-12-11)
    if((t.oculto && !soyGM) || sinOjo(() => !tokenVisiblePorNiebla(t) || ocultoPorSigiloParaMi(t))) return;   // 👁 sin el ojo del GM (P322)
    s.add(nbPack(t.col, t.fila));
  });
  return s;
}
const moverAvisoVez = new Map();   // ⏱ tokenId → el último soltado (el aviso de moverse fuera de turno mira solo ese)
let rodeoUltimo = null;   // el último cálculo (el mouse se mueve dentro de la misma casilla muchas veces)
function rutaRodeo(desde, hasta, tapan){
  const solidos = solidosSet(), esSolido = c => solidos.has(nbPack(c.col, c.fila)) || !!(tapan && tapan.has(nbPack(c.col, c.fila)));
  if(esSolido(hasta)) return null;
  const clave = c => c.col + ',' + c.fila, k0 = clave(desde) + '>' + clave(hasta) + '|' + solidosFirma() + '|' + (tapan ? [...tapan].join(';') : '');
  if(rodeoUltimo && rodeoUltimo.k === k0) return rodeoUltimo.r && rodeoUltimo.r.slice();
  const r = rutaRodeo0(desde, hasta, esSolido, clave);
  rodeoUltimo = {k: k0, r};
  return r && r.slice();
}
function rutaRodeo0(desde, hasta, esSolido, clave){
  const abiertos = [{c: desde, g: 0, f: distanciaHex(desde, hasta)}], g = new Map([[clave(desde), 0]]), previo = new Map();
  let nodos = 0;
  while(abiertos.length && nodos++ < RODEO_MAX_NODOS){
    let k = 0;
    for(let i = 1; i < abiertos.length; i++) if(abiertos[i].f < abiertos[k].f) k = i;
    const {c} = abiertos.splice(k, 1)[0], kc = clave(c);
    if(mismoHex(c, hasta)){
      const camino = [];
      for(let x = kc; x !== clave(desde); x = previo.get(x)){ const [col, fila] = x.split(',').map(Number); camino.unshift({col, fila}); }
      return camino;
    }
    const cubo = hexACubo(c), paso = Math.max(1, num(typeof lentoEn === 'function' ? lentoEn(c.col, c.fila) : 0));
    VECINO_LADO.forEach(([vq, vr]) => {
      const v = {col: cuboACol(cubo.q + vq, cubo.r + vr), fila: cuboAFila(cubo.q + vq, cubo.r + vr)}, kv = clave(v);
      if(esSolido(v) || paredCorta(c, v)) return;
      const ng = g.get(kc) + paso;
      if(g.has(kv) && g.get(kv) <= ng) return;
      g.set(kv, ng); previo.set(kv, kc);
      abiertos.push({c: v, g: ng, f: ng + distanciaHex(v, hasta)});
    });
  }
  return null;
}
function extenderRuta(a, casilla){
  const ruta = a.ruta;
  const i = ruta.findIndex(c => mismoHex(c, casilla));
  if(i >= 0){ ruta.length = i + 1; return false; }
  let chocado = false;
  const eter = !a.marcador && etereoDe(tokens.get(a.id));   // 👁 etéreo: atraviesa todo (personajes, Sólidos y paredes; dueño, 2026-10-20)
  const tapan = a.marcador ? null : (a.tapan || (a.tapan = a.libre || eter ? new Set() : celdasQueTapan(a.id)));   // los rivales (en combate, no con 🦶 Mover libre), una vez por arrastre
  for(const c of lineaHex(ruta[ruta.length - 1], casilla)){
    const j = ruta.findIndex(x => mismoHex(x, c));
    if(j >= 0){ ruta.length = j + 1; continue; }
    if(!a.marcador && !eter && (elementoSolidoEn(c.col, c.fila) || paredCorta(ruta[ruta.length - 1], c) || tapan.has(nbPack(c.col, c.fila)))){ chocado = true; break; }   // un Sólido, una pared de línea (js/34) o un rival
    if(ruta.length >= RUTA_MAX_CELDAS) break;
    ruta.push(c);
  }
  // 🧭 Chocó: si hay un rodeo hasta donde está el mouse, el camino lo rodea solo (si no, se queda chocado en la última casilla libre).
  if(chocado && !a.marcador){
    const rodeo = rutaRodeo(ruta[ruta.length - 1], casilla, tapan);
    if(rodeo && ruta.length + rodeo.length <= RUTA_MAX_CELDAS){
      rodeo.forEach(c => { const j = ruta.findIndex(x => mismoHex(x, c)); if(j >= 0) ruta.length = j + 1; else ruta.push(c); });
      chocado = false;
    }
  }
  if(a.costo && ruta.length - 1 > pasosPagables(a.costo, ruta) && !a.avisado){
    // Sin aviso verde: la estela en rojo y el cartel ya lo muestran.
    a.avisado = true;
  }
  return chocado;
}

function soltar(){
  if(pincelNiebla) nieblaGuardarPincel();
  if(dibujando && !dibujando.recto){   // (en rectas, soltar no termina: se termina con doble clic o Enter)
    const d = dibujando;
    dibujando = null;
    if(d.hex) guardarTrazoHex(d.celdas, lapizPermanente);
    else if(d.puntos.length > 1) guardarTrazo(d.puntos, lapizPermanente || lapizColisionActiva(), {colision: lapizColisionActiva(), cerrada: lapizCerrar});
    pedirDibujo();
  }
  if(arrastreTrazo){
    const a = arrastreTrazo;
    arrastreTrazo = null;
    const t = trazos.get(a.id);
    if(a.movio && t) moverTrazo(a.id, {origen: {x: t.origen.x, y: t.origen.y}});
    pedirDibujo();
  }
  if(rotandoTrazo){
    const a = rotandoTrazo;
    rotandoTrazo = null;
    const t = trazos.get(a.id);
    if(t) moverTrazo(a.id, {rotacion: t.rotacion});
    pedirDibujo();
  }
  if(pintandoColision){
    const p = pintandoColision;
    pintandoColision = null;
    const lista = [...p.celdas.values()];
    pedirDibujo();
    if(p.borrar) colisionBorrar(lista); else colisionPintar(lista);
  }
  if(dibujandoElemento){
    // No se crea todavía: queda de borrador para ajustar opacidad, color, etc.
    const d = dibujandoElemento;
    dibujandoElemento = null;
    if(d.celdas.size >= 1){ borradorElemento = d; renderHerramientaFlotante(); }
    pedirDibujo();
  }
  if(arrastreElemento){
    const a = arrastreElemento;
    arrastreElemento = null;
    const els = elementos.get(a.id);
    if(a.trampaVista && a.movio && els && typeof trampaArrastreFin === 'function'){   // 🪤👁 soltó una trampa propia: ¿a la vista de un rival? (js/79)
      trampaArrastreFin(els, a.origen0).then(r => {
        if(r === null){ if(a.origen0){ els.origen = {...a.origen0}; pedirDibujo(); } toast('👁 La trampa volvió a donde estaba'); return; }
        moverElemento(a.id, {origen: {col: els.origen.col, fila: els.origen.fila}})
          .then(() => { if(r.descubierta) moverElemento(a.id, {descubierta: true}); });   // (las reglas: el «descubierta» va solo, como al descubrirla)
      });
    }
    else{
      if(a.trampaVista && typeof trampaConosRivales !== 'undefined'){ trampaConosRivales = null; }
      if(a.movio && els && a.imgAgarre) imgLibreGuardarMovida(a.id, els, a);   // 🖼 (js/172)
      else if(a.movio && els) moverElemento(a.id, {origen: {col: els.origen.col, fila: els.origen.fila}});
      else if(a.levantar && els && typeof levantadorPara === 'function' && levantadorPara(els)) armaLevantarDesdeMapa(a.id);   // 🏹 un clic: ¿lo levanta?
    }
    pedirDibujo();
  }
  if(rotandoElemento){
    const a = rotandoElemento;
    rotandoElemento = null;
    const els = elementos.get(a.id);
    if(els && a.imgAntes) imgLibreGuardarMovida(a.id, els, a);   // 🖼 giro libre (js/172)
    else if(els) moverElemento(a.id, {rotacion: els.rotacion});
    pedirDibujo();
  }
  if(arrastre){
    const a = arrastre;
    arrastre = null;
    const t = tokens.get(a.id);
    // Confusión (2026-10-04, js/20): antes de moverse, si es su primera acción del turno, tira; con «Seguir» se mueve por esta misma ruta.
    // El dodge roll es una reacción (2026-10-20): el Mareo de invocación lo deja pasar (el Stun no), y no es «moverse fuera de turno» ni la primera acción (Confusión).
    const reaccion = enDodge(a.id);
    // 🚷 Modo narrativo (dueño, 2026-11-11: «quiero que sí pueda mover el token; a lo sumo una notificación: está inmovilizado, ¿mover igual?»): con un
    // estado que traba el movimiento, al soltar se pregunta; «Sí» sigue como siempre, «No» lo deja donde estaba. (El Stun / Sueño ya lo pregunta stunAntes.)
    const estN = a.movio && !a.libre && !reaccion && t && modoMapa !== 'combate' ? confusionEstadosDe(t) : null;
    const trabaN = estN && !Combatiente.stuneado(estN) ? Combatiente.trabaNarrativo(estN) : '';
    if(trabaN && !a.trabaOk){
      pedirDibujo();
      Confirmar.preguntar(`${nombreDe(t)} está ${trabaN}. ¿Moverlo igual?`, {titulo: '🚷 Está trabado', si: 'Sí, mover igual', no: 'No'})
        .then(ok => { if(!ok){ pedirDibujo(); return; } arrastre = {...a, trabaOk: true}; soltar(); });
      lienzo.style.cursor = moverLibre ? 'crosshair' : 'default';
      return;
    }
    if(a.movio && !a.libre && stunAntes(a.id, () => rutaSoltada(a, tokens.get(a.id)), {reaccion, mover: true})){}   // stuneado: no se mueve, salvo que la mesa lo deje (2026-10-06)
    else{
      // moverse fuera de turno: se avisa, no se frena (2026-10-06) — solo si de verdad se movió (2026-10-28, probando: soltarlo en una casilla a la que no
      // llegaba anotaba «se mueve» en la Mesa sin moverse); se mira un rato, por si antes tira la Confusión.
      // 🙈 (2026-11-05) un jugador que mueve un token oculto con 🦶 Mover libre fuera de su turno también se avisa (solo al GM, js/04).
      // 🦶 (cola, 2026-11-30) también invisible o en una nube (escondidoFueraDeTurno, js/04): deja su línea en la Mesa, sin decir dónde.
      if(a.movio && (!a.libre || (!soyGM && escondidoFueraDeTurno(a.id))) && !reaccion && t){
        const de = {col: t.col, fila: t.fila}, desde = Date.now(), vez = (moverAvisoVez.get(a.id) || 0) + 1;
        moverAvisoVez.set(a.id, vez);   // (un intento nuevo corta el de antes: si no, el que no se movió anotaba el movimiento siguiente)
        const mirar = () => { const t2 = tokens.get(a.id); if(!t2 || moverAvisoVez.get(a.id) !== vez) return; if(t2.col !== de.col || t2.fila !== de.fila) avisarFueraDeTurno(a.id, null, a.libre); else if(Date.now() - desde < 60e3) setTimeout(mirar, 400); };
        setTimeout(mirar, 300);
      }
      if(!(a.movio && !a.libre && !reaccion && confusionAntes(a.id, () => rutaSoltada(a, tokens.get(a.id))))) rutaSoltada(a, t);
    }   // (2026-10-02: separado para que el ataque de oportunidad pueda retomar el resto del camino, js/17)
    pedirDibujo();
  }
  // Elegir un destino (centro de área, teleport…) ya no se resuelve en el pointerdown (bloqueaba poder
  // arrastrar el mapa para llegar a un token lejos): arranca un paneo como cualquier clic y acá, al soltar,
  // se mira si en el camino hubo arrastre de verdad o fue un clic quieto (dueño, 2026-09-27).
  if(elegirDestinoCb && paneo){
    const arrastrado = Math.hypot(vista.x - paneo.x, vista.y - paneo.y) >= 6;
    if(!arrastrado){
      const mw = pantallaAMundo(paneo.inicioX, paneo.inicioY), h = mundoAHex(mw.x, mw.y), cb = elegirDestinoCb;
      if(!elegirDestinoLibre && elementoSolidoEn(h.col, h.fila)) toast('Ese punto no es transitable a pie (hay un Sólido o una pared): elegí otra casilla');
      else{ elegirDestinoTerminar(); cb(h); }
    }
  }
  if(paneo){ paneo = null; guardarVista(); }
  if(arrastreFondo){
    const movido = fondo.x !== arrastreFondo.x || fondo.y !== arrastreFondo.y;
    arrastreFondo = null;
    if(movido) guardarFondo({x: fondo.x, y: fondo.y});
  }
  lienzo.style.cursor = moverLibre ? 'crosshair' : 'default';
}
// Lo que pasa al soltar un token que se arrastró (o al retomar el resto de un camino frenado por un ataque de oportunidad, js/17): sigilo,
// trampas, percepción y oportunidad cortan la ruta donde corresponda; después se mueve (cobrando No2) o se pregunta si se pasa de los que tiene.
function rutaSoltada(a, t){
  // 🪤 (2026-11-12, dueño: Rockardo pisó la trampa y terminó en la casilla siguiente) quien pisó una trampa que todavía no terminó (p. ej. el GM
  // no tiró el daño) se queda en la casilla de la trampa: moverlo pregunta antes (avisa y deja seguir).
  if(!a.libre && a.movio && t && a.ruta && a.ruta.length > 1 && !a.trampaSigue && typeof trampaPendienteDelToken === 'function' && typeof trampaUltimo !== 'undefined'){
    const pend = trampaPendienteDelToken([...trampaUltimo.entries()], a.id, Date.now());
    if(pend){
      const dt = pend.d.datos || {}, falta = typeof trampaPasoQueFalta === 'function' ? trampaPasoQueFalta(dt) : null;
      visibles.delete(a.id); pedirDibujo();
      Confirmar.preguntar(`${nombreDe(t)} todavía está en «${dt.nombreT || 'la trampa'}»${falta && falta.espera ? ` (${falta.espera.replace(/…$/, '')})` : ''}: se queda en la casilla de la trampa hasta que se resuelva. ¿Moverlo igual?`,
        {titulo: 'Trampa sin terminar', icono: '🪤', si: 'Moverlo igual', no: 'Se queda'}).then(ok => {
        if(!ok){ toast('🪤 Se queda en la casilla de la trampa: en ⏳ Pendientes se puede volver a abrir'); return; }
        const t2 = tokens.get(a.id);
        if(t2) rutaSoltada({...a, trampaSigue: true}, t2);
      });
      return;
    }
  }
  const rutaEntera = a.ruta ? a.ruta.slice() : [];   // 🚶 lo que se marcó, antes de los cortes (js/157: la línea entera y el amago)
  // Sigilo: si la ruta pisa un cono rival, se corta ahí (aparece donde lo
  // detectaron) y se anotan los pasos en las zonas de alerta.
  if(!a.libre && a.movio && t && a.ruta.length > 1 && enSigilo(t)){
    const largo = a.ruta.length;
    sigiloEvaluarRuta(t, a);
    if(a.ruta.length < largo){
      const fc = a.ruta[a.ruta.length - 1], pc = hexCentro(fc.col, fc.fila);
      a.x = pc.x; a.y = pc.y;
      toast('🕶 Te detectaron: el movimiento se corta donde entraste en su cono');
    }
  }
  // Se corta la ruta donde ocurra primero: un rival en sigilo dentro del cono (detección
  // inmediata) o una trampa (pisarla, o quedar al lado si tiene Percepción aumentada).
  trampaPendiente = null;
  percepcionSigiloPendiente = null;
  oportunidadPendiente = null;
  if(!a.libre && a.movio && t && a.ruta.length > 1){
    const corte = !enSigilo(t) ? percepcionEvaluarRuta(t, a.id, a.ruta, null) : null;
    const trampa = trampasEvaluarRuta(a.id, t, a.ruta, a.costo ? num(a.costo.levita) : 0);   // levitando no pisa ni detecta trampas
    const corteTrampa = trampa && (!corte || trampa.indice < corte.indice) ? trampa : null;
    const corteSigilo = corte && (!corteTrampa) ? corte : null;
    let indice = corteTrampa ? corteTrampa.indice : (corteSigilo ? corteSigilo.indice : -1);
    // Ataque de oportunidad (2026-10-02, js/17): si antes de eso se aleja de un rival que puede aprovecharlo, se frena en el último
    // casillero al lado de ese rival y espera la decisión; el resto del camino queda guardado.
    const opor = typeof sueltoNoAtacable === 'function' && sueltoNoAtacable(t) ? null : oportunidadCorte(t, a.id, a.ruta);   // 📦 un objeto sin vida no da oportunidad (2026-11-25)
    if(opor && (indice < 0 || opor.indice < indice)){
      oportunidadPendiente = {tokenId: a.id, rivalId: opor.rivalId, resto: a.ruta.slice(opor.indice), ...(opor.cruza ? {cruza: true} : {}), ...(opor.vigilancia ? {vigilancia: true} : {}), ...(opor.acecho ? {acecho: true} : {})};
      { const dop = typeof dodgeOporDe === 'function' ? dodgeOporDe(a.id) : null; if(dop && !dop.todos) dodgeFrenado.add(a.id); }   // 🏃 un dodge roll frenado: no se revisa si salió hasta que siga (js/13)   // 🕊 cruza: pasa por encima (js/17)   // 👁 en la mira de quien vigila (js/58)
      a.ruta = a.ruta.slice(0, opor.indice + 1);
      const fc = a.ruta[a.ruta.length - 1], pc = hexCentro(fc.col, fc.fila);
      a.x = pc.x; a.y = pc.y;
      indice = -1;
      // Se aleja en el primer paso: no hay nada que mover todavía. 💍 P266 (dueño, 2026-11-23): con Puntería certera / Foco / una Apuntada activa,
      // primero el aviso «si te movés, lo perdés» y recién si confirma se le ofrece al rival la oportunidad (js/17).
      if(a.ruta.length === 1){   // 💢 amaga a irse y vuelve (js/157); después, el aviso
        visibles.delete(a.id);
        (typeof caminataFrenoSolo === 'function' ? (caminataFrenoPublicar(a.id, rutaEntera[1]), caminataFrenoSolo(a.id, a.ruta[0], rutaEntera[1])) : Promise.resolve()).then(() => oportunidadTrasAvisoQuieto(a.id));
      }
    }
    if(indice >= 0){
      a.ruta = a.ruta.slice(0, indice + 1);
      const fc = a.ruta[a.ruta.length - 1], pc = hexCentro(fc.col, fc.fila);
      a.x = pc.x; a.y = pc.y;
      if(corteSigilo && corteSigilo.tipo === 'percibe') percepcionSigiloPendiente = {tokenId: a.id, ocultoId: corteSigilo.ocultoId, celda: fc};   // P145: se resuelve al llegar (js/16)
      else if(corteSigilo) toast(`🕶 Viste a ${corteSigilo.ocultos.map(o => o.nombre).join(', ')}: el movimiento se corta acá y pierde el sigilo`);
      else{
        trampaPendiente = {tokenId: a.id, tipo: corteTrampa.tipo, id: corteTrampa.id, el: corteTrampa.el, celda: a.ruta[a.ruta.length - 1], desde: a.ruta[a.ruta.length - 2], ...(corteTrampa.tipo === 'pisa' ? {avisoPisa: true} : {})};
        // ('pisa': el «⚠ Pisaste algo» lo dice trampaResolver al llegar, js/157; 'cerca': lo dice el cartelito, sin nombrar la trampa, P145)
      }
    }
  }
  // 🚶 Algo cortó el recorrido (js/157): la línea se sigue viendo entera mientras camina (no delata lo que lo frena) y, al llegar, amaga hacia la
  // casilla que seguía, vuelve y tiembla («💢»). Una trampa que se pisa no amaga: sale el cepo (js/19 → cepoEmpezar).
  const frenoDe = () => {
    if(a.libre || !a.movio || a.ruta.length < 1 || a.ruta.length >= rutaEntera.length) return;
    a.rutaVista = rutaEntera;
    a.freno = trampaPendiente && trampaPendiente.tokenId === a.id && trampaPendiente.tipo === 'pisa' ? null : rutaEntera[a.ruta.length];
  };
  frenoDe();
  // No se termina encima de nadie (dueño, 2026-10-12): en combate, si la última casilla tiene otro token a la vista, el movimiento queda antes.
  if(!a.libre && a.movio && t && modoMapa === 'combate' && a.ruta.length > 1 && !etereoDe(t) && !nubeLibre(t)){   // (👁 un etéreo puede quedar encima de otro; 🦟 la Nube también, y otros encima de ella)
    const ocupada = c => [...tokens.entries()].find(([tid, x]) => tid !== a.id && x && !nubeLibre(x) && x.col === c.col && x.fila === c.fila && (x.bajoTierra || (!(x.oculto && !soyGM) && sinOjo(() => tokenVisiblePorNiebla(x) && !ocultoPorSigiloParaMi(x)))));   // 🕳 el montículo (un token bajo tierra) tampoco: se ve siempre (2026-12-11)   // 👁 sin el ojo del GM (P322)
    const quien = ocupada(a.ruta[a.ruta.length - 1]);
    if(quien){
      while(a.ruta.length > 1 && ocupada(a.ruta[a.ruta.length - 1])) a.ruta.pop();
      const fc = a.ruta[a.ruta.length - 1], pc = hexCentro(fc.col, fc.fila);
      a.x = pc.x; a.y = pc.y;
      a.avisoFin = quien[1].bajoTierra ? '🚧 No se puede terminar encima del montículo de tierra: queda en la de antes' : `🚧 No se puede terminar en la casilla de ${nombreDe(quien[1])}: queda en la de antes`;
      toast(a.avisoFin);   // (si el movimiento cobra No2, el cartel del cobro lo repite adelante: si no, lo tapaba enseguida)
    }
  }
  // 🌿 La Enredadera frena (dueño, 2026-12-06, P451 b: «que se frene en la primera casilla que pisa y tire ahí»): el movimiento de un rival que entra
  // queda en esa casilla (y cobra solo hasta ahí); el duelo lo abre la entrada de siempre (js/08 zonaRevisarEntrada).
  if(!a.libre && a.movio && t && a.ruta.length > 1 && typeof enredaderaCorte === 'function'){
    const k = enredaderaCorte(t, a.ruta, a.costo ? num(a.costo.levita) : 0);
    if(k > 0 && k < a.ruta.length - 1){
      a.ruta.length = k + 1;
      const fc = a.ruta[k], pc = hexCentro(fc.col, fc.fila);
      a.x = pc.x; a.y = pc.y;
      a.avisoFin = '🌿 La enredadera lo frena: queda en la primera casilla que pisa';   // (se dice al llegar: el cartel del cobro, o abajo sin cobro)
      frenoDe();
    }
  }
  const pasos = a.ruta.length - 1;
  if(a.libre){
    const fin = mundoAHex(a.x, a.y);
    if(a.movio && t && !mismoHex(fin, t)){
      visibles.set(a.id, {x: a.x, y: a.y});
      moverTokenLibre(a.id, fin.col, fin.fila);
    }
  }else if(a.movio && t && pasos > 0 && !etereoDe(t) && a.ruta.slice(1).some((c, i) => elementoSolidoEn(c.col, c.fila) || paredCorta(a.ruta[i], c))){
    toast('Ese camino pasa por un obstáculo — no se puede confirmar así');
    visibles.delete(a.id);
  }else if(a.movio && t && pasos > 0){
    if(a.chocado) toast('🚧 Te chocaste con un obstáculo');
    visibles.set(a.id, {x: a.x, y: a.y});
    const libre = dodgeLibreDe(a.id);   // 🪵 el dodge roll de Tronco de huída: se cierra al moverse
    const dodgeArco = libre && dodgeBanner.arco ? {...dodgeBanner} : null;
    const alejarseGratis = libre && dodgeBanner.alejarse ? num(dodgeBanner.alejarse) : 0;
    // 💨 (2026-11-03, tanda f: si se arrastraba de más y no alcanzaban los No2, el cartel del movimiento libre se cerraba y se perdían los casilleros
    // gratis) — un movimiento libre de N casilleros que no alcanza: no se mueve, el cartel sigue abierto y se puede volver a intentar más corto.
    if(alejarseGratis > 0 && a.costo){
      const c0 = costoRuta(a.ruta, a.costo.porCasillero, pasos, num(a.costo.gratis) + alejarseGratis, a.costo.recargo, a.costo.levita, a.costo.ext, a.costo.sprint, a.costo.miedo, a.costo.quien);
      if(c0 > Math.max(0, num(a.costo.disponibles))){
        visibles.delete(a.id); pedirDibujo();
        toast(`💨 Te pasaste: ${alejarseGratis} casillero${alejarseGratis === 1 ? '' : 's'} son gratis y lo demás cuesta ${fmt(c0)} No2 (tenés ${fmt(Math.max(0, num(a.costo.disponibles)))}). Probá más corto: el cartel sigue abierto.`);
        return;
      }
    }
    const alMoverAntes = libre && dodgeBanner.antes && typeof dodgeBanner.alMover === 'function' ? dodgeBanner.alMover : null;   // 💨 Disparo y repliegue (js/57): después de moverse, el disparo   // 💨 Picar y alejarse (js/57): los primeros N, gratis   // 🏹 Parry a distancia con arco: el dodge roll que habilita el contraataque
    const oportunidad = oportunidadEvaluarRuta(t, a.ruta);
    // 💨 a quien se le niega la oportunidad, el aviso (js/17). 🏃 En un dodge roll (2026-11-14) solo a quien lo originó: los demás rivales pegados sí la tienen.
    { const dop = typeof dodgeOporDe === 'function' ? dodgeOporDe(a.id) : null;
      if(dop && typeof oporNegadaAvisar === 'function') oporNegadaAvisar(t, a.id, a.ruta, dodgeBanner.motivo || 'un dodge roll', null, dop.todos ? null : (dop.excluir || '-')); }
    if(libre && !dodgeFrenado.has(a.id)){ dodgeBanner = null; renderDodgeBanner(); }   // (frenado por una oportunidad: el cartel sigue hasta terminar el dodge roll)
    if(alMoverAntes) setTimeout(alMoverAntes, 450);   // (que el token ya esté en su casilla nueva al elegir el objetivo)
    if(dodgeArco){
      const at = tokens.get(dodgeArco.atacanteId), ini = a.ruta[0], fin = a.ruta[a.ruta.length - 1];
      const costo0 = a.costo ? costoRuta(a.ruta, a.costo.porCasillero, pasos, a.costo.gratis, a.costo.recargo, a.costo.levita, a.costo.ext, a.costo.sprint, a.costo.miedo, a.costo.quien) + Combatiente.recargoSobrepeso(sobrepesoDeToken(t)) : 0;   // ⚖ +1 con sobrepeso (2026-11-11)
      if(pasos > 2) toast('El dodge roll es de 1 o 2 casilleros: no habilita el contraataque');
      else if(a.costo && costo0 > num(a.costo.disponibles)) toast('No te alcanzan los No2 para el dodge roll: sin contraataque');
      else if(at && distanciaHex(fin, at) <= distanciaHex(ini, at)) toast('El dodge roll tiene que alejarte del atacante: sin contraataque');
      else Duelo.marcarDodgeArco(dodgeArco.id).then(() => toast('🏹 Dodge roll hecho: ya podés contraatacar')).catch(err => console.error('No se pudo marcar el dodge roll:', err));
    }
    if(a.costo){
      const costoRutaBase = costoRuta(a.ruta, a.costo.porCasillero, pasos, num(a.costo.gratis) + alejarseGratis, a.costo.recargo, a.costo.levita, a.costo.ext, a.costo.sprint, a.costo.miedo, a.costo.quien);   // con el terreno lento (arena movediza), los pasos gratis y Lento
      // el dodge roll: se hace aunque no alcancen los No2 (queda en negativo, 2026-10-06); el del arco, no. 🐞 (2026-11-03, tanda e: un creep quedó en −37
      // después de la Bomba de humo) un movimiento libre de N casilleros (Hit and run, Bomba de humo, Disparo y repliegue: `alejarse`) NO es un dodge roll:
      // los primeros N son gratis y lo que se pase se paga como cualquier movimiento (si no alcanzan los No2, se pregunta), no se deja ir a negativo.
      const dodge0 = enDodge(a.id) || (libre && !dodgeArco && !(alejarseGratis > 0));
      // ⚖ Sobrepeso (2026-11-11, dueño: «el sobrepeso también te debe cobrar un nitro más para tirar… dodge roll»): +1 No2 al dodge roll de un personaje.
      const recargoSob = (dodge0 || dodgeArco) ? Combatiente.recargoSobrepeso(sobrepesoDeToken(t)) : 0;
      const costoTotal = costoRutaBase + recargoSob;
      if(recargoSob) toast(`⚖ Sobrepeso: el dodge roll cuesta ${fmt(costoTotal)} No2 (${fmt(costoRutaBase)} del movimiento + ${recargoSob} por sobrepeso)`);
      const dodge = dodge0 && !Combatiente.defensaSinNo2(a.costo.disponibles, costoTotal);   // …salvo si ya estaba en negativo (2026-10-23)
      const dodgeRegla = dodge0 && !dodge;   // ⚖ ya en negativo: la regla dice que no; la mesa puede decir «hacerlo igual» (2026-11-03)
      rutaPendiente = {id: a.id, celdas: a.ruta, pasos, porCasillero: a.costo.porCasillero, ext: a.costo.ext, miedo: a.costo.miedo, quien: a.costo.quien, rutaVista: a.rutaVista, freno: a.freno || null, costo: costoTotal, disponibles: a.costo.disponibles, oportunidad,
        gratis: Math.min(pasos, num(a.costo.gratis)), sprint: Math.min(Math.max(0, pasos - num(a.costo.gratis)), num(a.costo.sprint)), lento: num(a.costo.recargo) > 0, dodge, levita: Math.min(pasos, num(a.costo.levita)), avisoFin: a.avisoFin || ''};
      // Solo se pregunta si el movimiento se pasa de los No2 que quedan.
      // ⚖ El dodge roll de un área (dueño, 2026-11-14): con los No2 ya en negativo no hay dodge roll — no se mueve y se queda en el área (sin «Hacerlo igual»).
      if(dodgeRegla && enDodge(a.id) && !libre){
        rutaPendiente = null; visibles.delete(a.id); pedirDibujo();
        AvisoCombate.mostrar({icono: '⚖', titulo: 'No podés hacer el dodge roll', texto: `Tus No2 están en ${fmt(num(a.costo.disponibles))}: con los No2 en negativo no hay dodge roll. Te quedás en el área.`, boton: 'Entendido'});
        dodgeDeclinar();
        return;
      }
      if(dodgeRegla){
        const rp = rutaPendiente;
        rp.esperaRegla = true;   // mientras está el cartel, el clic en sus botones no confirma la ruta (js/08: «un clic en cualquier otro lado lo confirma»; 2026-11-03)
        Combatiente.reglaNo2({nombre: nombreDe(tokens.get(a.id)), nitros: num(a.costo.disponibles), accion: 'el dodge roll'}).then(ok => {
          if(rutaPendiente !== rp) return;
          rp.esperaRegla = false;
          if(ok){ rp.dodge = true; confirmarRuta(); } else cancelarRuta();   // «Respetar la regla»: no se mueve
        });
      }
      else if(costoTotal > Math.max(0, a.costo.disponibles) && !dodge) mostrarConfirmacionRuta();
      else confirmarRuta();
    }else{
      const fin = a.ruta[pasos], avisoFin = a.avisoFin;
      moverToken(a.id, fin.col, fin.fila, a.ruta, 0, a.rutaVista, a.freno);
      // 🚶 Lo de la casilla de llegada, recién cuando el token termina de caminar (js/157).
      (typeof caminataEspera === 'function' ? caminataEspera(a.id) : Promise.resolve()).then(() => {
        if(avisoFin && avisoFin.startsWith('🌿')) toast(avisoFin);
        if(trampaPendiente) trampaResolver();
        if(percepcionSigiloPendiente) percepcionSigiloResolver();
        if(oportunidadPendiente && oportunidadPendiente.tokenId === a.id) oportunidadResolver();
        oportunidadPublicarAvisos(t, oportunidad);
        oportunidadSecretasPublicar(a.id);   // 🥷 (js/17)
      });
    }
  }
}
lienzo.addEventListener('pointerup', soltar);
lienzo.addEventListener('pointercancel', soltar);

lienzo.addEventListener('wheel', e => {
  e.preventDefault();
  const {px, py} = posEvento(e);
  zoomEn(px, py, Math.exp(-e.deltaY * 0.0015));
}, {passive: false});

function abrirMenuLentes(abrir){
  $('#lentes-menu').hidden = !abrir;
  $('#btn-zonas').setAttribute('aria-expanded', abrir ? 'true' : 'false');
  renderBotonZonas();   // también esconde/muestra el acceso directo 👁 según quede el menú
}
$('#btn-zonas').onclick = () => abrirMenuLentes($('#lentes-menu').hidden);
function alternarLentes(){
  verZonas = !verZonas;
  try{ localStorage.setItem('mapa-ver-zonas', verZonas ? '1' : '0'); }catch(e){}
  renderBotonZonas(); pedirDibujo();
  toast(verZonas ? '👓 Modo lentes prendido' : '👓 Modo lentes apagado');
}
$('#lentes-activar').onclick = alternarLentes;
$('#lentes-todos').onclick = () => {
  lentesTodos = !lentesTodos;
  try{ localStorage.setItem('mapa-lentes-todos', lentesTodos ? '1' : '0'); }catch(err){}
  renderBotonZonas(); actualizarAvisoLentes(); pedirDibujo();
};
$('#btn-zonas-todas').onclick = () => $('#lentes-todos').onclick();
document.addEventListener('pointerdown', e => {
  if(!$('#lentes-menu').hidden && !e.target.closest('#lentes-caja')) abrirMenuLentes(false);
});
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('#lentes-menu').hidden) abrirMenuLentes(false); });
renderBotonZonas();
$('#btn-acercar').onclick = () => zoomEn(anchoPx / 2, altoPx / 2, 1.25);
$('#btn-alejar').onclick = () => zoomEn(anchoPx / 2, altoPx / 2, 0.8);
$('#btn-centrar').onclick = centrarEnMios;

// ¿Se está escribiendo en un campo? También adentro de un recuadro aislado (la Botonera nueva, las Acciones): ahí `e.target` es el recuadro,
// no el campo (2026-10-08: el buscador de la tienda perdía letras, que el mapa tomaba como atajos).
const escribiendoEnCampo = (e, sel) => { const el = (e.composedPath && e.composedPath()[0]) || e.target; return !!(el && el.closest && el.closest(sel || 'input,select,textarea,[contenteditable]')); };
document.addEventListener('keydown', e => {
  // Con la Botonera o las Acciones abiertas, el teclado es de esa ventana:
  // Escape se le pasa (cierra la de más arriba) y el mapa no hace nada más.
  if(!$('#botonera-capa').hidden){
    // Escape, o B (la tecla que la abre), la cierra.
    if((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.altKey && !e.metaKey){ escapeABotonera(true); return; }   // F abre y cierra la ficha: cierra todo de una
    if(e.key === 'Escape' || ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.altKey && !e.metaKey)) escapeABotonera();
    return;
  }
  // B cierra la Botonera o las Acciones abiertas, sea cual sea el token seleccionado (2026-10-15, dueño: «la B debe abrir y cerrar la
  // Botonera»; con Escape a veces se cancelaba otra cosa). No mientras se escribe en un campo de la Botonera.
  if((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.altKey && !e.metaKey && !escribiendoEnCampo(e)
    && ((typeof bn !== 'undefined' && bn && !bn.host.hidden) || (typeof ac !== 'undefined' && ac && !ac.host.hidden))){
    e.preventDefault();
    if(bn && !bn.host.hidden) cerrarBotoneraNueva();
    if(ac && !ac.host.hidden) cerrarAccionesNuevas();
    return;
  }
  if(elegirDestinoCb && e.key === 'Escape'){ elegirDestinoCancelar(); return; }
  // Las flechas mueven el mapa (2026-10-15, dueño: buscar el objetivo sin cancelar el ataque; js/48). Siempre, salvo escribiendo en un campo.
  if(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey && !escribiendoEnCampo(e) && typeof moverMapaConFlecha === 'function'){
    e.preventDefault(); moverMapaConFlecha(e.key); return;
  }
  if(colocando && e.key === 'Escape'){ cancelarColocacion(); return; }
  if(colocando && e.key === 'Escape'){ cancelarColocacion(); return; }
  if(creando && e.key === 'Escape' && !document.querySelector('.recorte-scrim')){ cancelarNuevoToken(); return; }
  if(editandoElemento && e.key === 'Escape'){ cerrarEditorElemento(true); return; }
  // Borrador de Terreno/Formas: Enter lo crea y Esc lo descarta, incluso con
  // el foco en un control del panel (la barra de opacidad).
  if(borradorElemento && e.key === 'Enter'){ e.preventDefault(); consolidarBorradorElemento(); return; }
  if(borradorElemento && e.key === 'Escape'){ descartarBorradorElemento(); return; }
  // Ctrl+L: prende o apaga el modo lentes (conos de detección). La L sola es del Lápiz.
  if((e.key === 'l' || e.key === 'L') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey){
    e.preventDefault();
    if(typeof visionSigiloDisponible === 'function' && visionSigiloDisponible()){ alternarVisionSigilo(); return; }   // 👁 en sigilo (js/79)
    alternarLentes();
    return;
  }
  // Ctrl+Z: deshace el último movimiento o giro propio (no mientras se escribe en un campo).
  if((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !escribiendoEnCampo(e)){
    e.preventDefault();
    deshacerUltimoMovimiento();
    return;
  }
  // Ctrl+B: abre o cierra la bitácora flotante (también escribiendo en ella).
  if((e.key === 'b' || e.key === 'B') && e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && fbMiembro){
    e.preventDefault();
    abrirBitacoraFlotante(!bitacoraFlotanteAbierta);
    return;
  }
  if(escribiendoEnCampo(e, 'input,select,textarea')) return;
  // L: prende o apaga el Lápiz.
  if((e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.altKey && !e.metaKey && fbMiembro){
    e.preventDefault();
    if(herramientaActiva === 'lapiz') desactivarHerramienta();
    else{ if(borradorElemento) consolidarBorradorElemento(); herramientaActiva = 'lapiz'; renderToolkit(); }
    return;
  }
  // D: abre o cierra la grilla de dados.
  if((e.key === 'd' || e.key === 'D') && !e.ctrlKey && !e.altKey && !e.metaKey){
    e.preventDefault();
    $('#toolkit-dados').click();
    return;
  }
  // H: abre o cierra la caja de herramientas.
  if((e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.altKey && !e.metaKey){
    e.preventDefault();
    abrirToolkit(!toolkitAbierto);
    return;
  }
  // M: prende o apaga 🦶 Mover libre del token seleccionado (si se puede).
  if((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.altKey && !e.metaKey){
    e.preventDefault();
    const tm = seleccion ? tokens.get(seleccion) : null;
    if(tm && puedoMoverLibre(tm)) activarMoverLibre(seleccion);
    else if(moverLibre) activarMoverLibre(moverLibre);
    else toast('Elegí primero un token tuyo para moverlo libre');
    return;
  }
  // R: 📏 Rango (Destreza; también el de lo especial desde el 2026-10-07). Local, no se sincroniza con nadie más.
  // (Ctrl+R queda afuera a propósito: el navegador lo usa para recargar la página y no se puede pisar del todo.)
  if((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.altKey && !e.metaKey){
    e.preventDefault();
    alternarRango();
    return;
  }
  // + y − (2026-10-19, dueño): acercar y alejar el mapa, como los botones de la barra (el «=» es el «+» sin Shift).
  if((e.key === '+' || e.key === '=' || e.key === '-') && !e.ctrlKey && !e.altKey && !e.metaKey && !escribiendoEnCampo(e)){
    e.preventDefault();
    zoomEn(anchoPx / 2, altoPx / 2, e.key === '-' ? 0.8 : 1.25);
    return;
  }
  // C (2026-09-24): centra el mapa en el token seleccionado (un creep, si el GM tiene uno seleccionado); sin selección, en tu token
  // propio (un jugador) o en los tuyos (GM), como el botón Centrar.
  if((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && fbMiembro){
    e.preventDefault();
    // 👑 (2026-12-18, dueño) En combate y con el turno de alguien que juega el GM, la C va a ese token.
    const tg = modoMapa === 'combate' && typeof turnoDelGM === 'function' ? turnoDelGM() : null;
    if(tg){ const cg = hexCentro(tg.t.col, tg.t.fila); centrarEn(cg.x, cg.y); pulsarTokens([tg.id]); return; }
    const tc = seleccion ? tokens.get(seleccion) : null;
    if(tc && (soyGM || puedoMover(tc))){ const cc = hexCentro(tc.col, tc.fila); centrarEn(cc.x, cc.y); pulsarTokens([seleccion]); }   // el GM en cualquiera; un jugador en un token suyo
    else centrarEnMios();
    return;
  }
  // G (antes F, 2026-09-26: la F ahora abre la ficha): prende o apaga Terreno y Formas.
  if((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.altKey && !e.metaKey && fbMiembro){
    e.preventDefault();
    if(herramientaActiva === 'elemento') desactivarHerramienta();
    else{ if(borradorElemento) consolidarBorradorElemento(); herramientaActiva = 'elemento'; renderToolkit(); }
    return;
  }
  // F (2026-09-26, pedido del dueño): abre el menú de la FICHA del token seleccionado (jugador: su personaje, o el principal si no hay selección; GM: la ficha del creep). Se cierra con F o con Esc.
  if((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && fbMiembro){
    e.preventDefault();
    if(flAbierta()){ cerrarFichaLite(); return; }   // F otra vez: se cierra la ficha lite (js/15)
    // 🗂 (2026-12-18, dueño: «al abrir la ficha con F estando la botonera abierta, la botonera debería cerrarse»)
    if(typeof bn !== 'undefined' && bn && !bn.host.hidden) cerrarBotoneraNueva();
    if(typeof ac !== 'undefined' && ac && !ac.host.hidden) cerrarAccionesNuevas();
    const tf = seleccion ? tokens.get(seleccion) : null;
    if(soyGM){   // GM: la ficha lite del creep o del personaje seleccionado (dueño, 2026-10-05: siempre la lite; de ahí, a la completa)
      if(tf && tf.tipo === 'creep'){ if(tf.fichaId && creepsPub.has(tf.fichaId)) abrirFichaDeToken(tf); else toast('Ese token no está vinculado a un creep de GM Tools'); }
      else if(tf && tf.tipo === 'pj' && tf.fichaId) abrirFichaDeToken(tf);
      else toast('Seleccioná un creep o un personaje para ver su ficha');
    }else{   // jugador: su token seleccionado (personaje o invocación) o, si no, su personaje principal (aunque tenga seleccionado el de otro)
      if(tf && tf.tipo === 'pj' && tf.fichaId && tf.duenoUid === fbUsuario.uid) abrirFichaDeToken(tf);
      else{ const propio = fichaPrincipalId(); if(propio) abrirFichaLite({tipo: 'pj', fichaId: propio}); else toast('No tenés un personaje para abrir'); }
    }
    return;
  }
  // B (2026-09-24, pedido del dueño): abre la Botonera del TOKEN SELECCIONADO (jugador: su personaje o una invocación suya; GM: las
  // Acciones del creep). Sin token seleccionado, un jugador abre la de su personaje principal, como siempre; el GM recibe un aviso.
  // Se cierra con B o con Esc.
  if((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.altKey && !e.metaKey && fbMiembro){
    e.preventDefault();
    if(abrirBotoneraDeSeleccion()) return;
    if(seleccion){ toast('Ese token no tiene Botonera para vos'); return; }
    if(soyGM) toast('Seleccioná un creep para abrir sus Acciones');
    else abrirBotoneraPrincipal();
    return;
  }
  // A (2026-10-15, pedido del dueño): lo mismo que el botón Atacar de la Botonera (o de las Acciones del creep); si no está abierta, la abre (js/48).
  if((e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && fbMiembro && !elegirDestinoCb && typeof atajoAtacar === 'function'){
    e.preventDefault();
    atajoAtacar();
    return;
  }
  // I (dueño, 2026-12-01: «un hotkey para abrir la mochila+equipo»): el 🛡 Equipo y mochila del personaje seleccionado (si es tuyo o lo manejás);
  // sin uno seleccionado, el de tu personaje principal (equipoAtajo, js/10).
  if((e.key === 'i' || e.key === 'I') && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && fbMiembro && typeof equipoAtajo === 'function'){
    e.preventDefault();
    equipoAtajo();
    return;
  }
  // E (2026-09-25, pedido del dueño): abre o cierra el globo de ESTADOS ALTERADOS del token seleccionado.
  if((e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && fbMiembro){
    e.preventDefault();
    if(!seleccion || !tokens.get(seleccion)){ toast('Seleccioná un token para ver sus estados alterados'); return; }
    hudGlobo = hudGlobo === 'estados' ? '' : 'estados';
    hudEditando = '';
    if(hudGlobo === 'estados') estadosPrecargar(tokens.get(seleccion));   // así «+ Estado» abre enseguida
    pedirDibujo();
    return;
  }
  // Ctrl+C / Ctrl+V (2026-09-25, pedido del dueño): copian la forma seleccionada y la pegan donde está el mouse.
  if((e.key === 'c' || e.key === 'C') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && fbMiembro && elementoSeleccionado){
    e.preventDefault();
    copiarElementoSeleccionado();
    return;
  }
  // Un token (2026-10-09, pedido del dueño, solo el GM): Ctrl+C lo copia; Ctrl+V lo pega donde está el mouse (js/31: un creep pregunta si
  // también se duplica su ficha).
  if((e.key === 'c' || e.key === 'C') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && soyGM && seleccion && !elementoSeleccionado){
    e.preventDefault();
    copiarTokenSeleccionado();
    return;
  }
  if((e.key === 'v' || e.key === 'V') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && soyGM && portapapelesToken){
    e.preventDefault();
    pegarToken();
    return;
  }
  if((e.key === 'v' || e.key === 'V') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && fbMiembro && portapapelesElemento){
    e.preventDefault();
    pegarElemento();
    return;
  }
  if(rutaPendiente && !rutaPendiente.esperaRegla && e.key === 'Enter'){ e.preventDefault(); confirmarRuta(); return; }
  if(rutaPendiente && e.key === 'Escape'){ cancelarRuta(); return; }
  if(moverLibre && e.key === 'Escape'){ activarMoverLibre(moverLibre); return; }
  if(herramientaActiva && e.key === 'Escape'){ desactivarHerramienta(); return; }
  if(toolkitAbierto && e.key === 'Escape'){ abrirToolkit(false); return; }   // Esc cierra la caja de herramientas (2026-09-24)
  if(e.key === 'Escape'){ seleccionar(null); trazoSeleccionar(null); elementoSeleccionar(null); }
  if((e.key === 'Delete' || e.key === 'Backspace') && seleccion) borrarToken(seleccion);
  if((e.key === 'Delete' || e.key === 'Backspace') && trazoSeleccionado && puedeManipularTrazo(trazos.get(trazoSeleccionado))){
    if(trazos.get(trazoSeleccionado).fijado){ toast('Ese dibujo está fijado: soltalo con 🔓 para borrarlo'); return; }
    borrarTrazo(trazoSeleccionado);
    trazoSeleccionar(null);
  }
  if((e.key === 'Delete' || e.key === 'Backspace') && elementoSeleccionado && puedeManipularElemento(elementos.get(elementoSeleccionado))){
    borrarElemento(elementoSeleccionado);
    elementoSeleccionar(null);
  }
});


// ⚙📌🔁 ¿El punto `m` (en el mundo) cae en un botón de la forma seleccionada? → 'gear' | 'rearmar' | 'pin' | null (2026-12-03).
function elementoBotonEn(m){
  if(!elementoSeleccionado || !elementos.has(elementoSeleccionado)) return null;
  const els = elementos.get(elementoSeleccionado);
  if(!puedeManipularElemento(els)) return null;
  const cerca = (q, r) => Math.hypot(m.x - q.x, m.y - q.y) <= r / vista.zoom;
  if(cerca(elementoGearMundo(els), 12)) return 'gear';
  if(typeof trampaRearmable === 'function' && trampaRearmable(els) && cerca(elementoRearmarMundo(els), 14)) return 'rearmar';
  if(cerca(elementoPinMundo(els), 12)) return 'pin';
  return null;
}
