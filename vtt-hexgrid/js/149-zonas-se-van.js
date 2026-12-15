/* 💨 Que ninguna zona desaparezca de golpe (2026-12-05, dueño: «así como trabajamos todas las animaciones de llegada de las zonas, hay que
   inventarles una de salida… los gases ya están resueltos; si son líquidos, como que los absorbe el suelo; el hielo se convierte en agua, ya está
   resuelto… resolvelo como quieras»). La pareja de «Cómo aparece una zona» (zonaApareceK, js/50) y de las nubes que se disipan (js/91).

   Solo dibujo, en cada pantalla: cuando una zona se borra (vence, la anulan, la sacan a mano) o pierde casillas (el fuego seca parte del charco),
   esta pantalla guarda una copia «fantasma» de lo que se fue y la dibuja unos segundos. El fantasma ya no existe para el juego (no se selecciona,
   no tiene efecto). Solo lo que esta pantalla veía y solo en vivo (no al cargar el mapa).
     💧 agua: el suelo la absorbe: el charco se achica hacia adentro y queda una mancha de humedad que se seca después.
        (si el fuego la seca: se evapora en vapor blanco que sube).
     🛢 aceite: igual, más lento, y la mancha oscura con un brillo tornasolado que tarda más en irse.
     🔥 fuego / 🍾 napalm: se consume: las llamas bajan, quedan brasas que se apagan y sube humo.
     🌋 lava: se enfría: se oscurece en roca, con las últimas grietas encendidas, y la roca se hunde en el suelo.
     ❄ hielo: al irse siempre deja su charco, y el derretido ya lo anima js/50: acá no se toca.
     ⬡ las demás (zonas de color, la de curación…): se apagan desde la orilla hacia el centro.
   No se anima: una nube (js/91), una trampa, una forma que no es zona; lo que queda tapado por otra zona del mismo tipo (dos charcos que se juntan,
   una zona que se renueva) ni el aceite que se prende (el «Aceite encendido» ya lo cuenta). Con «Menos animaciones», nada (como antes). */
const ZONA_SE_VA_MS = {agua: 2600, vapor: 2000, aceite: 3200, fuego: 2600, napalm: 2800, lava: 3600, hielo: 1800, comun: 1500};
const zonasSeVan = [];   // {tipo, el, celdas, forma, t0, ms, cx, cy, rmax}
function zonaSeVaTipo(el){
  if(!el || el.niebla || el.colision || el.acelerador || el.townPortal || el.imagen) return '';
  if(!el.zona && !el.fuego) return '';
  if(el.trampa && !el.zona) return '';
  if(typeof esNubeEl === 'function' && esNubeEl(el)) return '';   // ☁ ya lo hace js/91
  if(esNapalm(el)) return 'napalm';
  if(esLava(el)) return 'lava';
  if(esAceite(el)) return 'aceite';
  const sup = superficieDe(el);
  if(sup === 'hielo') return '';   // ❄ al irse siempre deja su charco (superficieAlIrse) y el derretido ya lo anima js/50
  if(sup === 'agua') return 'agua';
  if(typeof esMosquitos === 'function' && esMosquitos(el)) return 'mosquitos';   // 🦟 se dispersa (js/152)
  if(typeof esEnredadera === 'function' && esEnredadera(el)) return 'enredadera';   // 🌿 se seca o se quema (js/151)
  if(esFuego(el)) return 'fuego';
  return 'comun';
}
const zonaSeVaClave = c => c.col + ',' + c.fila;
// Las casillas que NO quedan tapadas por otra zona que sigue (el charco que se juntó con otro o que se rehízo al secarse una parte, la que se
// renueva, el aceite que se prendió): solo esas se van.
function zonaSeVaDescubiertas(id, tipo, celdas){
  const faltan = new Set(celdas.map(zonaSeVaClave));
  for(const [xid, x] of elementos){
    if(xid === id) continue;
    const tx = zonaSeVaTipo(x);
    const sirve = tx === tipo || (tipo === 'aceite' && tx === 'napalm') || (tipo === 'hielo' && tx === 'agua');
    if(!sirve) continue;
    let cs = []; try{ cs = celdasDeElemento(x); }catch(err){ continue; }
    cs.forEach(c => faltan.delete(zonaSeVaClave(c)));
    if(!faltan.size) return [];
  }
  return celdas.filter(c => faltan.has(zonaSeVaClave(c)));
}
// ¿Hay fuego encima? (el charco que se seca: se evapora en vez de absorberse)
function zonaSeVaBajoFuego(celdas){
  const fuego = new Set();
  elementos.forEach(x => { if(esFuego(x)) try{ celdasDeElemento(x).forEach(c => fuego.add(zonaSeVaClave(c))); }catch(err){} });
  return celdas.some(c => fuego.has(zonaSeVaClave(c)));
}
function zonaSeVaAgregar(el, celdas){
  let tipo = zonaSeVaTipo(el);
  if(!tipo || !Array.isArray(celdas) || !celdas.length) return;
  if(typeof zonaQuieta === 'function' && zonaQuieta()) return;
  try{ if(typeof puedeVerElemento === 'function' && !puedeVerElemento(el)) return; }catch(err){ return; }
  if(el.invisible && !(typeof puedeManipularElemento === 'function' && puedeManipularElemento(el))) return;
  const id = el.id || '';
  if(tipo === 'hielo' && typeof hieloTapadoPorDerretir === 'function' && hieloTapadoPorDerretir(celdas)) return;   // ❄→💧 ya lo dibuja el charco
  celdas = zonaSeVaDescubiertas(id, tipo, celdas);
  if(!celdas.length) return;
  if(tipo === 'agua' && zonaSeVaBajoFuego(celdas)) tipo = 'vapor';
  if(tipo === 'enredadera' && zonaSeVaBajoFuego(celdas)) tipo = 'enredaquema';
  const cs = celdas.map(c => ({col: c.col, fila: c.fila}));
  const ps = cs.map(c => hexCentro(c.col, c.fila));
  const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length, cy = ps.reduce((s, p) => s + p.y, 0) / ps.length;
  const rmax = Math.max(...ps.map(p => Math.hypot(p.x - cx, p.y - cy))) + HEX * 1.1;
  let forma = null; try{ forma = aguaForma(cs); }catch(err){}
  const copia = Object.assign({}, el);
  const f = {tipo, el: copia, celdas: cs, forma, t0: performance.now(), ms: ZONA_SE_VA_MS[tipo] || 1500, cx, cy, rmax};
  if(tipo === 'enredadera') f.ms = ENR_SE_VA_MS;
  if(tipo === 'enredaquema') enredaderaQuemaPreparar(f);   // el orden del fuego y cuánto tarda
  if(tipo === 'mosquitos') mosquitosSeVaPreparar(f);   // 🦟 se lleva la bandada y la dispersa
  zonasSeVan.push(f);
  if(zonasSeVan.length > 30) zonasSeVan.shift();
  if(typeof pedirDibujo === 'function') pedirDibujo();
}
/* ✨ Una zona «heredada» no se derrama de nuevo (2026-12-05): el charco que se rehace con lo que quedó al secarse una parte, o dos que se juntan, o
   una que se renueva, nacen como zonas nuevas; si pisan casillas de otra del mismo tipo que está (o que se fue hace menos de 3 s), no se anima su
   aparición (lo llama zonaApareceK, js/50). */
const zonaSeVaRecien = [];   // {tipo, claves: Set, t}
function zonaApareceHeredada(el, celdas){
  const tipo = zonaSeVaTipo(el);
  if(!tipo || !celdas || !celdas.length) return false;
  const mias = new Set(celdas.map(zonaSeVaClave)), id = el.id || '';
  const ahora = performance.now();
  if(zonaSeVaRecien.some(r => r.tipo === tipo && ahora - r.t < 3000 && [...mias].some(k => r.claves.has(k)))) return true;
  for(const [xid, x] of elementos){
    if(xid === id || zonaSeVaTipo(x) !== tipo) continue;
    let cs = []; try{ cs = celdasDeElemento(x); }catch(err){ continue; }
    if(cs.some(c => mias.has(zonaSeVaClave(c)))) return true;
  }
  return false;
}
// Lo llama js/07 (escucharElementos): borrado → todas sus casillas; cambiado con menos casillas → las que perdió (moverla no cuenta).
function zonaSeFue(previo, nuevo){
  try{ elemSeFue(previo, nuevo); }catch(err){ console.error('Elemento que se va:', err); }   // 🧱🪤🌀 las formas, trampas y portales (abajo)
  if(!previo || !zonaSeVaTipo(previo)) return;
  let antes = []; try{ antes = celdasDeElemento(previo); }catch(err){ return; }
  zonaSeVaRecien.push({tipo: zonaSeVaTipo(previo), claves: new Set(antes.map(zonaSeVaClave)), t: performance.now()});
  while(zonaSeVaRecien.length > 20) zonaSeVaRecien.shift();
  if(!nuevo){ zonaSeVaAgregar(previo, antes); return; }
  let ahora = []; try{ ahora = celdasDeElemento(nuevo); }catch(err){ return; }
  if(ahora.length >= antes.length) return;
  const quedan = new Set(ahora.map(zonaSeVaClave));
  const fueron = antes.filter(c => !quedan.has(zonaSeVaClave(c)));
  if(fueron.length) zonaSeVaAgregar(previo, fueron);
}

const trazarCeldasZsv = celdas => { ctx.beginPath(); celdas.forEach(c => { const h = hexCentro(c.col, c.fila); trazarHex(h.x, h.y); }); };
const zsvSuave = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
const zsvEntra = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
// Dibuja `dibujo()` achicado hacia el centro (escala s) y con transparencia `al`.
function zsvEscalado(f, s, al, dibujo){
  ctx.save();
  ctx.globalAlpha *= Math.max(0, al);
  ctx.translate(f.cx, f.cy); ctx.scale(s, s); ctx.translate(-f.cx, -f.cy);
  try{ dibujo(); }catch(err){}
  ctx.restore();
}
// La mancha que deja en el suelo (húmeda o de aceite), con la forma del charco.
function zsvMancha(f, color, al){
  if(!f.forma || al <= 0) return;
  ctx.save(); ctx.globalAlpha *= al;
  lavaTrazar(ctx, f.forma, -HEX * 0.05); ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}
// Humo o vapor que sube de cada casilla: bocanadas que se agrandan y se apagan.
function zsvBocanadas(f, k, color, cuantas, alto){
  ctx.save();
  f.celdas.slice(0, 60).forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let i = 0; i < cuantas; i++){
      const sem = superficieAzar(c.col, c.fila, 300 + i), arr = 0.08 + 0.5 * sem;
      const u = (k - arr * 0.5) / 0.6;
      if(u <= 0 || u >= 1) continue;
      const x = p.x + (superficieAzar(c.col, c.fila, 320 + i) - 0.5) * HEX * 0.9 + Math.sin(u * 4 + sem * 6) * HEX * 0.12;
      const y = p.y + (superficieAzar(c.col, c.fila, 340 + i) - 0.5) * HEX * 0.6 - alto * HEX * u;
      const r = HEX * (0.16 + 0.32 * u), a = Math.sin(Math.PI * u) * 0.55;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${color},${a.toFixed(3)})`); g.addColorStop(1, `rgba(${color},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
}
// Brasas: puntitos encendidos que laten y se apagan.
function zsvBrasas(f, k, z){
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  f.celdas.slice(0, 80).forEach(c => {
    const p = hexCentro(c.col, c.fila);
    for(let i = 0; i < 5; i++){
      const sem = superficieAzar(c.col, c.fila, 400 + i), fin = 0.55 + 0.45 * sem;
      const u = k / fin; if(u >= 1) continue;
      const x = p.x + (superficieAzar(c.col, c.fila, 420 + i) - 0.5) * HEX * 1.2, y = p.y + (superficieAzar(c.col, c.fila, 440 + i) - 0.5) * HEX * 0.9;
      const late = 0.75 + 0.25 * Math.sin(performance.now() / 120 + sem * 9);
      const a = (1 - u) * late * zsvEntra(k, 0.05, 0.25), r = Math.max(1.2 / z, HEX * (0.05 + 0.04 * sem));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      g.addColorStop(0, `rgba(255,${200 - 80 * u | 0},90,${a.toFixed(3)})`); g.addColorStop(0.35, `rgba(255,90,20,${(a * 0.6).toFixed(3)})`); g.addColorStop(1, 'rgba(120,20,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
}
function zsvDibujarUno(f, k, z){
  const s = performance.now();
  switch(f.tipo){
    case 'agua': {   // 💧 se la toma el suelo: la mancha húmeda aparece debajo y el agua se achica hacia adentro; después la mancha se seca
      zsvMancha(f, 'rgba(74,96,118,1)', 0.38 * zsvEntra(k, 0, 0.25) * (1 - zsvEntra(k, 0.55, 1)));
      zsvEscalado(f, 1 - 0.75 * zsvSuave(k / 0.75), 1 - zsvEntra(k, 0.35, 0.78), () => aguaDibujar(f.celdas, z));
      return;
    }
    case 'vapor': {   // 💧🔥 el fuego la seca: se apaga rápido y sube vapor blanco
      zsvEscalado(f, 1 - 0.25 * zsvSuave(k), 1 - zsvEntra(k, 0, 0.5), () => aguaDibujar(f.celdas, z));
      zsvBocanadas(f, k, '235,240,248', 3, 1.4);
      return;
    }
    case 'aceite': {   // 🛢 igual que el agua, más lento; la mancha oscura con un brillo tornasolado que tarda en irse
      const m = 0.55 * zsvEntra(k, 0, 0.2) * (1 - zsvEntra(k, 0.5, 1));
      zsvMancha(f, 'rgba(10,8,12,1)', m);
      if(f.forma && m > 0){
        ctx.save(); lavaTrazar(ctx, f.forma, 0); ctx.clip();
        ctx.globalAlpha *= m * 0.5; ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(f.cx - f.rmax, f.cy, f.cx + f.rmax, f.cy);
        const fa = (s / 2600) % 1;
        g.addColorStop(0, 'rgba(120,60,200,0)'); g.addColorStop(Math.max(0, fa - 0.1), 'rgba(80,160,220,.0)');
        g.addColorStop(fa, 'rgba(120,200,160,.55)'); g.addColorStop(Math.min(1, fa + 0.12), 'rgba(200,120,220,.0)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(f.cx - f.rmax, f.cy - f.rmax, f.rmax * 2, f.rmax * 2);
        ctx.restore();
      }
      zsvEscalado(f, 1 - 0.7 * zsvSuave(k / 0.8), 1 - zsvEntra(k, 0.4, 0.85), () => aceiteDibujar(f.celdas, z));
      return;
    }
    case 'fuego': case 'napalm': {   // 🔥 se consume: las llamas bajan y se apagan, quedan brasas y sube humo
      const dibu = f.tipo === 'napalm' ? () => napalmDibujar(f.celdas, z) : () => fuegoOndaDibujar(f.celdas, z);
      ctx.save();
      ctx.translate(0, HEX * 0.15 * zsvSuave(k));   // las llamas «bajan»
      zsvEscalado(f, 1 - 0.18 * zsvSuave(k), 1 - zsvEntra(k, 0, 0.55), dibu);
      ctx.restore();
      if(f.tipo === 'napalm') zsvMancha(f, 'rgba(14,10,8,1)', 0.45 * zsvEntra(k, 0.1, 0.4) * (1 - zsvEntra(k, 0.6, 1)));
      else { ctx.save(); trazarCeldasZsv(f.celdas); ctx.globalAlpha *= 0.35 * zsvEntra(k, 0.1, 0.4) * (1 - zsvEntra(k, 0.6, 1)); ctx.fillStyle = 'rgba(16,12,10,1)'; ctx.fill(); ctx.restore(); }
      zsvBrasas(f, k, z);
      zsvBocanadas(f, k, '110,108,116', 2, 1.8);
      return;
    }
    case 'lava': {   // 🌋 se enfría: la lava se vuelve roca oscura, las grietas se apagan y la roca se hunde en el suelo
      const lav = 1 - zsvSuave(zsvEntra(k, 0, 0.5));
      if(lav > 0) zsvEscalado(f, 1, lav, () => lavaDibujar(f.celdas, z));
      const roca = zsvEntra(k, 0.05, 0.45) * (1 - zsvEntra(k, 0.62, 1));
      if(f.forma && roca > 0){
        ctx.save(); ctx.globalAlpha *= roca;
        lavaTrazar(ctx, f.forma, 0); ctx.fillStyle = '#2f2a27'; ctx.fill();
        ctx.clip();
        // vetas encendidas que se apagan
        const brillo = 1 - zsvEntra(k, 0.2, 0.62);
        if(brillo > 0){
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(255,110,30,${(0.75 * brillo).toFixed(3)})`; ctx.lineWidth = Math.max(1 / z, HEX * 0.05);
          ctx.beginPath();
          f.celdas.slice(0, 80).forEach(c => {
            const p = hexCentro(c.col, c.fila);
            let x = p.x + (superficieAzar(c.col, c.fila, 500) - 0.5) * HEX * 0.7, y = p.y + (superficieAzar(c.col, c.fila, 501) - 0.5) * HEX * 0.6;
            let ang = superficieAzar(c.col, c.fila, 502) * Math.PI * 2;
            ctx.moveTo(x, y);
            for(let t = 0; t < 4; t++){ ang += (superficieAzar(c.col + t, c.fila, 503) - 0.5) * 1.6; x += Math.cos(ang) * HEX * 0.22; y += Math.sin(ang) * HEX * 0.22; ctx.lineTo(x, y); }
          });
          ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
        }
        // grano de la roca
        ctx.fillStyle = 'rgba(90,84,80,.55)';
        f.celdas.slice(0, 80).forEach(c => { const p = hexCentro(c.col, c.fila); for(let i = 0; i < 4; i++){ ctx.beginPath(); ctx.arc(p.x + (superficieAzar(c.col, c.fila, 520 + i) - 0.5) * HEX * 1.3, p.y + (superficieAzar(c.col, c.fila, 530 + i) - 0.5) * HEX, HEX * 0.07, 0, Math.PI * 2); ctx.fill(); } });
        ctx.restore();
      }
      zsvBocanadas(f, Math.min(1, k * 1.6), '150,140,138', 1, 1.2);
      return;
    }
    case 'enredadera': enredaderaSeVaDibujar(f, k, z); return;   // 🍂 se seca y se mete en el suelo (js/151)
    case 'enredaquema': enredaderaQuemaDibujar(f, k, z); return;   // 🔥 el fuego la recorre, cada vez más rápido (js/151)
    case 'mosquitos': mosquitosSeVaDibujar(f, k, z); return;   // 💨 se dispersan y se apagan (js/152)
    case 'hielo': {   // ❄ se funde y se desvanece
      zsvEscalado(f, 1 - 0.1 * zsvSuave(k), 1 - zsvSuave(k), () => hieloDibujar(f.celdas));
      zsvMancha(f, 'rgba(120,170,220,1)', 0.3 * Math.sin(Math.PI * k));
      return;
    }
    default: {   // ⬡ se apaga desde la orilla hacia el centro
      const r = Math.max(1, f.rmax * (1 - zsvSuave(k)));
      ctx.save();
      ctx.beginPath(); ctx.arc(f.cx, f.cy, r, 0, Math.PI * 2); ctx.clip();
      ctx.globalAlpha *= 1 - 0.6 * k;
      const el = f.el;
      if(typeof zonaCuraDe === 'function' && zonaCuraDe(el) && typeof curaDibujarZona === 'function') curaDibujarZona(el, f.celdas, z);
      else {
        trazarCeldasZsv(f.celdas);
        ctx.fillStyle = colorConAlfa(el.color || '#888', (el.invisible ? (el.alfa || 0) / 100 * 0.35 : (el.alfa || 40) / 100 * 0.85));
        ctx.fill();
        if(typeof zonaContorno === 'function') try{ zonaContorno(f.celdas, z, el.color || '#888'); }catch(err){}
      }
      ctx.restore();
      // el borde que se cierra: un anillo claro
      ctx.save();
      ctx.strokeStyle = colorConAlfa(el.color || '#ccc', 0.8 * (1 - k)); ctx.lineWidth = Math.max(1.5 / z, HEX * 0.06);
      ctx.beginPath(); ctx.arc(f.cx, f.cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
}
// El dibujo (js/05, en el piso, debajo de los tokens). Devuelve true mientras quede alguno.
function zonasSeVanDibujar(z){
  const col = colisionesSeVanDibujar(z) || elemSeVan.length > 0;   // 🧱 la Colisión; y que siga animando mientras haya formas yéndose
  if(!zonasSeVan.length) return col;
  const ahora = performance.now();
  for(let i = zonasSeVan.length - 1; i >= 0; i--) if(ahora - zonasSeVan[i].t0 >= zonasSeVan[i].ms) zonasSeVan.splice(i, 1);
  zonasSeVan.forEach(f => { try{ zsvDibujarUno(f, (ahora - f.t0) / f.ms, z); }catch(err){ console.error('Zona que se va:', err); f.t0 = -1e9; } });
  return zonasSeVan.length > 0 || col;
}

/* 🧱🪤🌀 Lo demás que tampoco se va de golpe (2026-12-05, dueño: «programá todo a tu criterio»): las formas (muros, cajas, las de imagen, el
   Acelerador), las trampas, los portales (y el Town portal) y la Colisión. Mismo mecanismo: al borrarse, esta pantalla guarda un fantasma. Los de
   forma, trampa y portal los dibuja el mismo código de siempre (js/05 los suma a la lista con un id «~sv…» y los envuelve con elemSeVaEmpezar /
   elemSeVaTerminar), así se ven exactamente como eran. Solo lo que esta pantalla veía (puedeVerElemento lo mira js/05 con la copia).
     ⬡ forma: se desarma de a casillas (cada una se achica hacia su centro, a su tiempo).
     🧱 forma sólida: igual, y con un polvo marrón que se levanta y cae.
     🪤 trampa (desarmada, o la disparada que se levanta en el Mantenimiento): se cierra hacia su centro girando, con unas chispitas.
     🌀 portal / Town portal: implota: gira cada vez más rápido, se achica a un punto y se apaga con un destello.
     🧱 Colisión (el GM la borra, o borra casillas): las casillas rojas se achican y se apagan.
   Y las auras que se terminan (el estandarte, el tótem, el Escudo elemental): auraSeVaRevisar, al final. */
const ELEM_SE_VA_MS = {forma: 1300, muro: 1700, trampa: 1000, portal: 1300, colision: 900};
const elemSeVan = [];   // {id, tipo, el, celdas, t0, ms, cx, cy, rmax, centro}
let elemSeVaN = 0;
function elemSeVaTipo(el){
  if(!el || el.zona || el.fuego || el.niebla || el.arma || el.armaItem) return '';
  if(typeof esNubeEl === 'function' && esNubeEl(el)) return '';
  if(el.colision) return 'colision';
  if(el.portal || el.townPortal) return 'portal';
  if(el.trampa) return 'trampa';
  return el.solido ? 'muro' : 'forma';
}
function elemSeFue(previo, nuevo){
  const tipo = elemSeVaTipo(previo);
  if(!tipo || (typeof zonaQuieta === 'function' && zonaQuieta())) return;
  let antes = []; try{ antes = celdasDeElemento(previo); }catch(err){ return; }
  let celdas = antes;
  if(nuevo){   // cambió: solo la Colisión que pierde casillas
    if(tipo !== 'colision') return;
    let ahora = []; try{ ahora = celdasDeElemento(nuevo); }catch(err){ return; }
    const quedan = new Set(ahora.map(zonaSeVaClave));
    celdas = antes.filter(c => !quedan.has(zonaSeVaClave(c)));
  }
  if(!celdas.length) return;
  try{ if(typeof puedeVerElemento === 'function' && !puedeVerElemento(previo)) return; }catch(err){ return; }
  const cs = celdas.map(c => ({col: c.col, fila: c.fila}));
  const ps = cs.map(c => hexCentro(c.col, c.fila));
  const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length, cy = ps.reduce((s, p) => s + p.y, 0) / ps.length;
  const rmax = Math.max(...ps.map(p => Math.hypot(p.x - cx, p.y - cy))) + HEX;
  let centro = {x: cx, y: cy};
  if(tipo === 'trampa' && typeof trampaCentro === 'function') try{ const c = trampaCentro(previo); if(c) centro = hexCentro(c.col, c.fila); }catch(err){}
  if(tipo === 'portal') centro = ps[0];
  elemSeVan.push({id: '~sv' + (++elemSeVaN), tipo, el: Object.assign({}, previo), celdas: cs, t0: performance.now(), ms: ELEM_SE_VA_MS[tipo], cx, cy, rmax, centro});
  if(elemSeVan.length > 30) elemSeVan.shift();
  if(typeof pedirDibujo === 'function') pedirDibujo();
}
// js/05: los fantasmas que se suman a la lista de elementos (no la Colisión, que se dibuja acá).
function elemSeVanLista(){
  if(!elemSeVan.length) return [];
  const ahora = performance.now();
  for(let i = elemSeVan.length - 1; i >= 0; i--) if(ahora - elemSeVan[i].t0 >= elemSeVan[i].ms) elemSeVan.splice(i, 1);
  return elemSeVan.filter(f => f.tipo !== 'colision').map(f => [f.id, f.el]);
}
const elemSeVaDe = id => elemSeVan.find(f => f.id === id);
// Un hexágono achicado alrededor de su centro (escala s).
function zsvHexChico(x, y, s){ ESQUINAS.forEach((a, i) => i ? ctx.lineTo(x + a[0] * s, y + a[1] * s) : ctx.moveTo(x + a[0] * s, y + a[1] * s)); ctx.closePath(); }
// La escala de cada casilla que se desarma: cada una con su demora.
const zsvEscalaCelda = (c, k) => 1 - zsvSuave(zsvEntra(k, 0.45 * superficieAzar(c.col, c.fila, 610), 0.45 * superficieAzar(c.col, c.fila, 610) + 0.55));
// Antes de dibujar el fantasma: el recorte o la transformación de su salida. Devuelve el estado para elemSeVaTerminar, o false si ya no va.
function elemSeVaEmpezar(id, z){
  const f = elemSeVaDe(id);
  if(!f) return false;
  const k = Math.min(1, (performance.now() - f.t0) / f.ms);
  ctx.save();
  if(f.tipo === 'forma' || f.tipo === 'muro'){
    ctx.beginPath();
    f.celdas.forEach(c => { const s = zsvEscalaCelda(c, k); if(s > 0.01){ const h = hexCentro(c.col, c.fila); zsvHexChico(h.x, h.y, s); } });
    ctx.clip();
    ctx.globalAlpha *= 1 - 0.3 * k;
  }else if(f.tipo === 'trampa'){
    const s = 1 - zsvSuave(k);
    ctx.globalAlpha *= 1 - zsvEntra(k, 0.5, 1);
    ctx.translate(f.centro.x, f.centro.y); ctx.rotate(0.9 * zsvSuave(k)); ctx.scale(Math.max(0.01, s), Math.max(0.01, s)); ctx.translate(-f.centro.x, -f.centro.y);
  }else if(f.tipo === 'portal'){
    const s = 1 - Math.pow(k, 1.6);
    ctx.globalAlpha *= 1 - zsvEntra(k, 0.75, 1);
    ctx.translate(f.centro.x, f.centro.y); ctx.rotate(k * k * Math.PI * 3); ctx.scale(Math.max(0.01, s), Math.max(0.01, s)); ctx.translate(-f.centro.x, -f.centro.y);
  }
  return {f, k};
}
// Después de dibujarlo: lo que se agrega encima (polvo, chispas, destello).
function elemSeVaTerminar(st, z){
  ctx.restore();
  if(!st) return;
  const {f, k} = st;
  try{
    if(f.tipo === 'muro'){   // 🧱 el polvo que levanta al desarmarse, y unas piedritas que caen
      zsvBocanadas(f, k, '140,118,96', 2, 0.7);
      ctx.save(); ctx.fillStyle = 'rgba(110,94,80,.85)';
      f.celdas.slice(0, 60).forEach(c => {
        const p = hexCentro(c.col, c.fila);
        for(let i = 0; i < 3; i++){
          const d = superficieAzar(c.col, c.fila, 620 + i) * 0.5, u = zsvEntra(k, d, d + 0.45);
          if(u <= 0 || u >= 1) continue;
          const x = p.x + (superficieAzar(c.col, c.fila, 630 + i) - 0.5) * HEX * 1.1, y = p.y + (superficieAzar(c.col, c.fila, 640 + i) - 0.5) * HEX * 0.6 + HEX * 0.5 * u * u;
          ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(x, y, HEX * 0.06, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.restore();
    }else if(f.tipo === 'trampa'){   // 🪤 chispitas que saltan del cepo al cerrarse
      const disp = !!f.el.disparada;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for(let i = 0; i < 10; i++){
        const ang = i / 10 * Math.PI * 2 + 0.3, u = zsvEntra(k, 0.15, 0.95);
        if(u <= 0 || u >= 1) continue;
        const r = HEX * (0.3 + 0.9 * zsvSuave(u)), x = f.centro.x + Math.cos(ang) * r, y = f.centro.y + Math.sin(ang) * r;
        ctx.fillStyle = disp ? `rgba(255,110,90,${(1 - u).toFixed(3)})` : `rgba(255,210,90,${(1 - u).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, Math.max(1.5 / z, HEX * 0.05), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }else if(f.tipo === 'portal'){   // 🌀 el destello del final
      const u = zsvEntra(k, 0.7, 1);
      if(u > 0 && u < 1){
        const r = HEX * (0.2 + 1.1 * zsvSuave(u)), a = Math.sin(Math.PI * u);
        const azul = !!f.el.townPortal;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(f.centro.x, f.centro.y, 0, f.centro.x, f.centro.y, r);
        g.addColorStop(0, `rgba(255,255,255,${(0.9 * a).toFixed(3)})`);
        g.addColorStop(0.4, azul ? `rgba(120,170,255,${(0.6 * a).toFixed(3)})` : `rgba(190,140,255,${(0.6 * a).toFixed(3)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.centro.x, f.centro.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }catch(err){ console.error('Elemento que se va:', err); }
}
// La Colisión (se dibuja toda junta en js/05, así que sus fantasmas van acá).
function colisionesSeVanDibujar(z){
  const ahora = performance.now();
  let hay = false;
  elemSeVan.forEach(f => {
    if(f.tipo !== 'colision') return;
    const k = (ahora - f.t0) / f.ms; if(k >= 1) return;
    hay = true;
    ctx.save();
    ctx.beginPath();
    f.celdas.forEach(c => { const s = zsvEscalaCelda(c, k); if(s > 0.01){ const h = hexCentro(c.col, c.fila); zsvHexChico(h.x, h.y, s); } });
    ctx.fillStyle = `rgba(216,82,75,${(0.3 * (1 - k)).toFixed(3)})`; ctx.fill();
    ctx.strokeStyle = `rgba(255,92,72,${(0.9 * (1 - k)).toFixed(3)})`; ctx.lineWidth = 2 / z; ctx.stroke();
    ctx.restore();
  });
  return hay;
}

/* 🚩🛡 Las auras que se terminan (el estandarte, el tótem, el Escudo elemental): el que la dibuja le pasa a auraSeVaRevisar los que dibujó en este
   cuadro ({id → datos con t}); el que estaba en el cuadro anterior y ya no está (lo sacaron, se rompió, se le fue el estado) se sigue dibujando
   ~1 s, apagándose y abriéndose un poco desde su token. No si el token dejó de verse (niebla, oculto) ni si cambió el mapa. */
const AURA_SE_VA_MS = 1100;
const aurasSeVan = new Map();   // tipo → {mapa, antes: Map, van: [{x, t0}]}
function auraSeVaRevisar(tipo, vistos, dibujar, crece){
  const mapa = typeof mapaMostrado !== 'undefined' ? mapaMostrado : '';
  let st = aurasSeVan.get(tipo);
  if(!st || st.mapa !== mapa){ st = {mapa, antes: new Map(), van: []}; aurasSeVan.set(tipo, st); }
  const ahora = performance.now();
  if(!(typeof zonaQuieta === 'function' && zonaQuieta())){
    st.antes.forEach((x, id) => {
      if(vistos.has(id)) return;
      const t = tokens.get(id);
      if(t && ((t.oculto && !soyGM) || (typeof tokenVisiblePorNiebla === 'function' && !tokenVisiblePorNiebla(t)))) return;
      st.van.push({x: Object.assign({id}, x), t0: ahora});
    });
  }
  st.antes = vistos;
  st.van = st.van.filter(f => ahora - f.t0 < AURA_SE_VA_MS && !vistos.has(f.x.id));
  st.van.forEach(f => {
    const k = (ahora - f.t0) / AURA_SE_VA_MS, c = hexCentro(f.x.t.col, f.x.t.fila), s = 1 + (crece || 0.12) * zsvSuave(k);
    ctx.save();
    ctx.globalAlpha *= 1 - zsvSuave(k);
    ctx.translate(c.x, c.y); ctx.scale(s, s); ctx.translate(-c.x, -c.y);
    try{ dibujar(f.x, k); }catch(err){ console.error('Aura que se va:', err); f.t0 = -1e9; }
    ctx.restore();
  });
  return st.van.length > 0;
}
