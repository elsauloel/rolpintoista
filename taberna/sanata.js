/* =========================================================
   🤥 LA TABERNA · SANATA (2026-12-25): la pantalla del segundo juego. Reglas: comun/sanata.js. Se apoya en taberna.js (la mesa en vivo,
   las tarjetas, la plata, los pagos y el final), que llama a estas funciones cuando `D.juego` es 'sanata'.
   Todo lo que hay que tocar está en el centro de la mesa (`saCentroHtml`); el panel del costado cuenta el paso y ayuda al tabernero.
   ========================================================= */
const SA = Sanata;
const saEs = () => SA.es(D), saJuega = () => SA.jugando(D);
const juegoNombre = j => j === 'ajedrez' ? 'Ajedrez de hexágonos' : j === 'sanata' ? 'Sanata' : 'Tres copas';
const puedeRepartir = () => Ajedrez.es(D) ? Ajedrez.puedeEmpezar(D) : saEs() ? SA.puedeEmpezar(D) : TC.puedeSortear(D);
const saMias = () => saJuega() ? SA.activos(D).filter(s => esMia(s.id)) : [];
const saUI = {monto: {}, dice: 0, gesto: '', clave: ''};   // lo que se está eligiendo en esta pantalla (se conserva al redibujar)

// ---------- Los dados que ya vio esta pantalla ----------
// Cada dado nuevo rueda antes de mostrarse: los del tabernero, solo en su pantalla; los del grupo, en todas; y al levantar los tapados, un suspenso.
let saVistos = new Set(), saCorre = false;
function saClaves(){
  const S = D && D.sa, out = []; if(!S) return out;
  if(S.gm) out.push({c: `${D.mano}:gm`, que: 'gm', v: S.gm});
  S.d.forEach((x, k) => { if(x.v != null) out.push({c: `${D.mano}:g${k}`, que: 'grupo', k, v: [S.rep && S.rep.k === k ? S.rep.antes : x.v]}); });
  if(S.rep) out.push({c: `${D.mano}:rep`, que: 'rep', k: S.rep.k, v: [S.d[S.rep.k].v]});
  if(S.muestra) out.push({c: `${D.mano}:alza`, que: 'alza', v: []});
  return out;
}
const saVio = c => saVistos.has(`${D.mano}:${c}`);
async function saAnimar(){
  if(saCorre) return;
  saCorre = true;
  try{
    for(;;){
      const nuevos = saClaves().filter(x => !saVistos.has(x.c)); if(!nuevos.length) break;
      const x = nuevos[0], junto = x.que === 'grupo' ? nuevos.filter(y => y.que === 'grupo') : [x];
      if(x.que === 'gm' && !soyGM){ saVistos.add(x.c); continue; }
      anim = {copa: 0, sanata: x.que, ks: junto.map(y => y.k)};
      pintar();
      if(x.que === 'alza'){ cartelFase(D.sa.modo === 'sanata' ? '¡SANATA! A VER ESOS DADOS…' : 'EL TABERNERO MUESTRA SUS DADOS', 1700); await dormir(sinMovimiento() ? 300 : 1900); }
      else await rodar(junto.flatMap(y => y.v), 6, 1100);
      junto.forEach(y => saVistos.add(y.c));
      if(!D) break;
    }
  }finally{ saCorre = false; anim = null; logMostrado = (D && D.log) || []; pintar(); }
}
// Llegó la mesa: lo que cambió se anuncia y se anima. → true si esta función ya se ocupa de dibujar.
function saLlego(antes){
  if(!saEs()) return false;
  if(!antes || !visto || !SA.es(antes)){ saClaves().forEach(x => saVistos.add(x.c)); return false; }
  const S = D.sa, A = antes.mano === D.mano ? antes.sa : null;
  if(S && saJuega()){
    D.sillas.forEach(b => { const a = antes.sillas.find(x => x.id === b.id), dl = (b.total || 0) - (A && a ? a.total || 0 : 0); if(b.juega && dl > 0) vuelanMonedas(b.id, dl * 2); });
    const paso = A ? A.paso : '';
    if(S.paso !== paso){
      if(S.paso === 'poner') cartelFase('¿CUÁNTO PONÉS?');
      else if(S.paso === 'gm') cartelFase(soyGM ? '¡TIRÁ TUS TRES DADOS!' : 'TIRA EL TABERNERO');
      else if(S.paso === 'voto') cartelFase(`EL TABERNERO DICE: ¡TENGO ${S.dice}!`, 2800);
      else if(S.paso === 'dados') cartelFase(`LE CREEN: HAY QUE SACAR ${S.dice} O MÁS`, 1900);
    }
  }
  if(saClaves().some(x => !saVistos.has(x.c))){ saAnimar(); return true; }
  return false;
}

// ---------- El centro de la mesa ----------
const saDado = (v, clase, extra, tag) => `<${tag || 'span'} class="sa-d ${clase || ''}" ${extra || ''}>${v == null ? '' : v}</${tag || 'span'}>`;
function saCentroHtml(){
  const S = D.sa, fin = D.fase === 'fin', rueda = anim && anim.sanata;
  if(!S) return '';
  const gmTira = rueda === 'gm', alza = S.muestra && saVio('alza') && rueda !== 'alza';
  // Los del tabernero: tapados, menos para él (los ve en chico, bajo el cubilete) y al levantarlos.
  let h = '';
  if(S.gm){
    const ve = (soyGM && saVio('gm')) || alza;
    h += `<div class="sa-fila sa-gm">${S.gm.map((v, k) => ve ? saDado(v, alza ? 'alza' : 'mio-tapado', alza ? `style="animation-delay:${k * 180}ms"` : 'title="Tapado: lo ves solo vos"') : `<span class="sa-cubi${gmTira || rueda === 'alza' ? ' tiembla' : ''}"></span>`).join('')}
      ${ve ? `<span class="sa-suma" ${alza ? '' : 'title="Lo ves solo vos"'}>= ${SA.suma(S.gm)}</span>` : ''}</div>`;
  }
  if(S.dice) h += `<div class="sa-dice">«Tengo <b>${S.dice}</b>»</div>${S.gesto && !S.d.length && !fin ? `<div class="sa-gesto">🎭 El tabernero ${esc(S.gesto)}</div>` : ''}`;
  if(S.d.length){
    const visto1 = k => S.d[k].v != null && saVio('g' + k), rep = S.rep && saVio('rep');
    const vs = [0, 1, 2].map(k => !visto1(k) ? null : S.rep && S.rep.k === k && !rep ? S.rep.antes : S.d[k].v);
    const j = S.paso === 'repetir' ? SA.jefe(D) : null, elijo = j && esMia(j.id) && !anim, tot = SA.suma(vs);
    h += `<div class="sa-fila sa-grupo">${vs.map((v, k) => {
      const mueve = (rueda === 'grupo' && anim.ks.includes(k)) || (rueda === 'rep' && S.rep.k === k);
      const nom = `<small>${esc(nombreSilla(S.d[k].id))}</small>`;
      if(elijo) return `<div class="sa-uno">${saDado(v, 'elegir' + (SA.sirve(D, k) ? '' : ' no'), SA.sirve(D, k) ? `type="button" data-sa-rep="${k}" title="Volver a tirar este ${v}"` : 'type="button" disabled title="Ni con un 6 alcanza"', 'button')}${nom}</div>`;
      return `<div class="sa-uno">${saDado(mueve ? '?' : v, (v == null ? 'falta' : '') + (mueve ? ' tiembla' : '') + (rep && S.rep.k === k ? ' cambiado' : ''), rep && S.rep.k === k ? `title="Antes era un ${S.rep.antes}"` : '')}${nom}</div>`;
    }).join('')}${vs.some(v => v != null) ? `<span class="sa-suma">= ${tot}<small>de ${S.dice}</small></span>` : ''}</div>`;
  }
  if(anim) return h;
  if(fin){
    const doble = S.doble, t = SA.suma(S.gm || []);
    h += `<div class="sa-res ${S.gana ? 'bien' : 'mal'}">${S.gana ? (S.modo === 'sanata' ? `¡Era sanata! Tenía ${t}` : '¡Llegaron!') : doble ? `Era verdad: tenía ${t}` : S.modo === 'cree' ? (S.corto ? 'Ni repitiendo un dado llegaban' : 'No llegaron') : 'Gana la casa'}</div>`;
    if(soyGM && !S.muestra && S.gm) h += '<div><button type="button" class="mini" data-sa="mostrar" title="Que vean qué tenías (si querés)">👀 Mostrar mis dados</button></div>';
    return h;
  }
  // Lo que me toca hacer.
  const ms = saMias(), varios = SA.activos(D).length > 1;
  const quien = s => ms.length > 1 ? `<div class="sa-quien">${esc(s.n)}</div>` : '';
  if(S.paso === 'poner'){
    const f = ms.filter(s => !s.total);
    f.forEach(s => {
      const mx = SA.maximo(s), v = Math.max(1, Math.min(mx, saUI.monto[s.id] || Math.min(mx, 5))); saUI.monto[s.id] = v;
      h += `<div class="sa-caja">${quien(s)}<div class="sa-preg">¿Cuánto ponés?</div>
        <div class="sa-paso"><button type="button" data-sa-mas="-1" data-sid="${esc(s.id)}">−</button><b>${v}</b><button type="button" data-sa-mas="1" data-sid="${esc(s.id)}">+</button></div>
        <input type="range" min="1" max="${mx}" value="${v}" data-sa-barra="${esc(s.id)}" aria-label="Cuánto ponés">
        <button type="button" class="prin" data-sa-pone="${esc(s.id)}">🪙 Poner ${v}</button>
        <div class="sa-nota">Hasta ${mx}: la mitad de lo que tenés, por si pierden el doble.</div></div>`;
    });
    if(!f.length) h += `<div class="sa-pozo">🪙 ${D.pozo / 2 || 0}<small>y la casa pone otro tanto</small></div>`;
  }
  else if(S.paso === 'gm' && soyGM) h += `<div class="centro-tirar">${botonDado('data-sa="gm"', 2, 'Tirar tus tres dados tapados', 'Solo los ves vos', 'tirar-centro')}</div>`;
  else if(S.paso === 'anuncio' && soyGM){
    if(saUI.clave !== D.mano){ saUI.clave = D.mano; saUI.dice = Math.max(12, SA.suma(S.gm)); saUI.gesto = ''; }
    const n = saUI.dice, t = SA.suma(S.gm);
    h += `<div class="sa-caja"><div class="sa-preg">¿Qué número decís?</div>
      <div class="sa-paso"><button type="button" data-sa-dice="-1">−</button><b>${n}</b><button type="button" data-sa-dice="1">+</button></div>
      <div class="sa-nota ${t < n ? 'miente' : ''}">${t < n ? '🤥 Es sanata' : t === n ? 'Es la verdad' : 'Tenés más: si gritan, les ganás el doble'}${SA.CHANCE[n] ? ` · si te creen, llegan ${SA.CHANCE[n]} de cada 100 veces` : ''}</div>
      <select data-sa-gesto title="Lo ven todos: puede ser verdad o para confundir"><option value="">🎭 Sin gesto</option>${SA.GESTOS.map(g => `<option${g === saUI.gesto ? ' selected' : ''}>${esc(g)}</option>`).join('')}</select>
      <button type="button" class="prin" data-sa="anunciar">📣 «Tengo ${n}»</button></div>`;
  }
  else if(S.paso === 'voto'){
    ms.filter(s => !S.votos[s.id]).forEach(s => { h += `<div class="sa-caja sa-voto">${quien(s)}<div class="sa-dos"><button type="button" data-sa-voto="cree" data-sid="${esc(s.id)}" title="Tiran tres dados entre todos: hay que sacar ${S.dice} o más">🤝 Le creo</button>
      <button type="button" class="grito" data-sa-voto="sanata" data-sid="${esc(s.id)}" title="Se levantan los dados: si tiene menos de ${S.dice}, ganan; si no, pierden el doble">🤥 ¡Sanata!</button></div>${varios ? '<div class="sa-nota">Gana la mayoría. Si empatan, decide el que puso más.</div>' : ''}</div>`; });
  }
  else if(S.paso === 'dados'){
    ms.forEach(s => { const n = S.d.filter(x => x.id === s.id && x.v == null).length;
      if(n) h += `<div class="centro-tirar">${botonDado(`data-sa-tirar="${esc(s.id)}"`, 2, `${ms.length > 1 ? esc(s.n) + ': ' : ''}${n > 1 ? `¡Tirá tus ${n} dados!` : '¡Tirá tu dado!'}`, 'Tocá para tirar', 'tirar-centro')}</div>`; });
  }
  else if(S.paso === 'repetir'){ const j = SA.jefe(D); h += `<div class="sa-nota grande">${j && esMia(j.id) ? '👆 Tocá el dado que volvés a tirar' : `${esc(j ? j.n : '')} elige qué dado vuelve a tirar`}</div>`; }
  return h;
}
function saPintarCentro(centro){
  const html = saCentroHtml(); let c = centro.querySelector(':scope > .sa-centro');
  [...centro.children].forEach(e => { if(e !== c) e.remove(); });
  if(c && c.dataset.html === html) return;   // (si no cambió no se redibuja: no corta la barra que se está moviendo)
  if(!c){ c = document.createElement('div'); c.className = 'sa-centro'; centro.appendChild(c); c.onclick = saClic; c.oninput = saEscribe; c.onchange = saEscribe; }
  c.innerHTML = html; c.dataset.html = html; c.classList.toggle('compacto', !!(D.sa && D.sa.d.length));   // (con los dados del grupo hay más para mostrar: todo un poco más chico, que no achique las tarjetas)
}
function saEscribe(ev){
  const e = ev.target;
  if(e.dataset.saBarra){ const id = e.dataset.saBarra; saUI.monto[id] = num(e.value); const k = e.closest('.sa-caja'); k.querySelector('.sa-paso b').textContent = e.value; k.querySelector('[data-sa-pone]').textContent = `🪙 Poner ${e.value}`; }
  if(e.hasAttribute('data-sa-gesto')) saUI.gesto = e.selectedIndex ? e.value : '';
}
let saManda = false;
async function saHace(fn){
  if(saManda) return; saManda = true;
  const mano = D.mano;
  try{ avisar(await conMesa(M => M.mano !== mano ? {error: 'La mesa cambió: mirá de nuevo.'} : fn(M))); }finally{ saManda = false; }
}
function saClic(ev){
  const b = ev.target.closest('button'); if(!b || !D) return;
  ev.stopPropagation();
  const q = b.dataset, id = q.sid;
  if(q.saMas){ const s = D.sillas.find(x => x.id === id); saUI.monto[id] = Math.max(1, Math.min(SA.maximo(s), (saUI.monto[id] || 1) + num(q.saMas))); return pintarSala(); }
  if(q.saDice){ saUI.dice = Math.max(3, Math.min(18, saUI.dice + num(q.saDice))); return pintarSala(); }
  if(q.saPone){ const n = saUI.monto[q.saPone]; return saHace(M => SA.poner(M, q.saPone, n)); }
  if(q.saVoto) return saHace(M => SA.votar(M, id, q.saVoto));
  if(q.saTirar) return saHace(M => SA.tirar(M, q.saTirar));
  if(q.saRep){ const j = SA.jefe(D); return saHace(M => SA.repetir(M, j.id, num(q.saRep))); }
  if(!soyGM) return;
  if(q.sa === 'gm') return saHace(M => SA.tirarGM(M));
  if(q.sa === 'anunciar'){ const n = saUI.dice, g = saUI.gesto; return saHace(M => SA.anunciar(M, n, g)); }
  if(q.sa === 'mostrar') return saHace(M => SA.mostrar(M));
}

// ---------- Qué está pasando: arriba de la mesa, en la tarjeta y en el menú ----------
const saFaltan = () => { const S = D.sa, a = SA.activos(D);
  return S.paso === 'poner' ? a.filter(s => !s.total) : S.paso === 'voto' ? a.filter(s => !S.votos[s.id]) : S.paso === 'dados' ? a.filter(s => S.d.some(x => x.id === s.id && x.v == null)) : S.paso === 'repetir' ? [SA.jefe(D)] : []; };
// Lo que tiene en la mesa, sin adelantar el resultado mientras se levantan los dados.
const enMesaVe = s => (saEs() || Ajedrez.es(D)) && anim && D.fase === 'fin' && s.juega ? s.fIni - s.total : s.f;
function saEstadoTxt(){
  const S = D.sa, f = saFaltan(), mio = f.some(s => esMia(s.id)), l = yJunto(f.map(s => s.n)), van = f.length > 1;
  if(anim) return anim.sanata === 'alza' ? '🤥 Se levantan los dados…' : '🎲 Ruedan los dados…';
  if(S.paso === 'poner') return mio ? '🪙 ¿Cuánto ponés? La casa pone otro tanto' : `⏳ Falta que ${van ? 'pongan' : 'ponga'} ${l}`;
  if(S.paso === 'gm') return soyGM ? '🎲 Ya pusieron todos: tirá tus tres dados' : '⏳ El tabernero va a tirar sus dados';
  if(S.paso === 'anuncio') return soyGM ? '📣 Decí qué número tenés… o no' : '⏳ El tabernero mira sus dados y piensa qué decir';
  if(S.paso === 'voto') return mio ? `🤔 Dice que tiene ${S.dice}: ¿le creés?` : `⏳ Falta que ${van ? 'decidan' : 'decida'} ${l}`;
  if(S.paso === 'dados') return mio ? `🎲 Tirá: entre todos hay que sacar ${S.dice} o más` : `⏳ Falta que ${van ? 'tiren' : 'tire'} ${l}`;
  if(S.paso === 'repetir') return mio ? `👆 Suman ${SA.sumaGrupo(D)} y hacen falta ${S.dice}: elegí qué dado volvés a tirar` : `⏳ ${l} elige qué dado vuelve a tirar`;
  return '';
}
function saTarjetaTxt(s){
  const S = D.sa; if(!saJuega() || !S) return '';
  if(!s.juega) return 'No juega esta mano';
  if(esMia(s.id) && saFaltaDe(s)) return S.paso === 'poner' ? '👉 Elegí cuánto ponés' : S.paso === 'voto' ? '👉 ¿Le creés?' : S.paso === 'dados' ? '👉 Te toca tirar' : '👉 Elegí un dado';
  if(S.paso === 'poner') return s.total ? '✔ Ya puso' : '⏳ Está por poner';
  if(S.paso === 'voto') return S.votos[s.id] === 'cree' ? '🤝 Le cree' : S.votos[s.id] ? '🤥 ¡Sanata!' : s.sale ? '' : '🤔 Está pensando';
  if(S.paso === 'dados'){ const m = S.d.filter(x => x.id === s.id), n = m.filter(x => x.v == null).length; return n ? `🎲 Le ${n > 1 ? `faltan ${n} dados` : 'falta un dado'}` : m.length ? '✔ Ya tiró' : ''; }
  if(S.paso === 'repetir') return SA.jefe(D) === s ? '👆 Elige el dado' : '';
  return '';
}
const saFaltaDe = s => saJuega() && !anim && saFaltan().some(x => x.id === s.id);

// ---------- El panel del costado ----------
function saPanelHtml(){
  if(D.fase === 'espera') return '<h2>Mesa de Sanata</h2><p>Sentate. Juegan todos juntos contra el tabernero: él tira tres dados tapados, dice cuánto tiene y ustedes deciden si le creen.</p>';
  if(D.fase === 'fin') return `<h2>${anim ? 'Ruedan los dados…' : 'Mano terminada'}</h2>${!anim && !D.liquidada ? '<p class="chico">El tabernero está pagando… (hace falta que el GM tenga abierta la taberna)</p>' : ''}`;
  const S = D.sa;
  return `<h2>${esc(saEstadoTxt().replace(/^[^\p{L}¿¡]+/u, ''))}</h2>${S.dice ? `<p class="chico">Si le creen, ganan sacando ${S.dice} o más. Si gritan «¡Sanata!» y tiene menos de ${S.dice}, ganan; si no, pierden el doble.</p>` : '<p class="chico">Las jugadas se hacen en el centro de la mesa.</p>'}`;
}
let saAyudaAbierta = false;
function saPintarGM(p){
  p.hidden = false;
  const S = D.sa, puede = saJuega() && !anim && (S.paso === 'poner' ? SA.activos(D).some(s => s.total) : ['voto', 'dados', 'repetir'].includes(S.paso));
  p.innerHTML = `<h2>🍺 El tabernero</h2><p class="chico">Jugás contra el grupo. Esta pantalla paga cada mano: dejala abierta.</p>
    <details class="sa-ayuda"${saAyudaAbierta ? ' open' : ''}><summary>🤥 Cómo te conviene jugar</summary><ul class="reglas">
      <li><b>Nunca digas menos de 12</b>: si te creen, llegan casi siempre.</li><li><b>Con 12 o más</b>, decí la verdad. Con mucho, hacete el nervioso: si gritan, les ganás el doble.</li>
      <li><b>Con 11 o menos</b>, mentí. De cada diez mentiras: 12 cuatro o cinco veces, 13 tres veces, 14 una o dos y 15 o más una sola.</li><li>No repitas siempre el mismo número.</li>
      <li>Si te creen, llegan de cada 100 veces: ${Object.entries(SA.CHANCE).filter(([n]) => n >= 11).map(([n, c]) => `con ${n}, ${c}`).join(' · ')}.</li></ul></details>
    ${D.sillas.length ? `<h3>En la mesa</h3><ul class="lista-gm">${D.sillas.map(s => `<li><span>🧑 ${esc(s.n)} · <b>${s.f}</b> doblones en la mesa${bolsaCache.has(s.fichaId) ? ` · ${bolsaCache.get(s.fichaId)} en la ficha` : ''}</span></li>`).join('')}</ul>` : ''}
    <div class="botones">${puede ? `<button id="btn-apurar" title="${S.paso === 'poner' ? 'Los que no pusieron no juegan esta mano' : S.paso === 'voto' ? 'Se decide con los votos que hay' : 'Tira por los que no contestan'}">⏩ Apurar</button>` : ''}
      <button class="peligro" id="btn-cerrar">Cerrar la mesa</button></div>`;
  p.querySelector('.sa-ayuda').addEventListener('toggle', e => { saAyudaAbierta = e.target.open; });
  if($('#btn-apurar')) $('#btn-apurar').onclick = () => { const paso = D.paso; saHace(M => M.paso !== paso ? {error: 'Ya cambió: probá de nuevo.'} : SA.apurar(M)); };
  $('#btn-cerrar').onclick = cerrarMesa;
}
