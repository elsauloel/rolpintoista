// 🌐 El inglés de Batallitas (dueño, 2026-12-30: «un botón de cambiar idioma y que se guarden las preferencias»).
// Uso: node herramientas/batallitas_ingles.js <carpeta del sitio ya armado>   (lo llama armar_ajedrez.py --suelto)
// El juego se escribe solo en español. Acá, sobre el sitio ya armado: cada texto del código pasa a ser `_I?"inglés":"español"` (`_I`: 1 en inglés), y se arma en/ con las dos páginas en inglés.
// Las traducciones: batallitas-en.tsv (español, tabulación, inglés). Lo que no se ve en Batallitas (las pantallas de la campaña): batallitas-en-no.txt. Un texto que no esté en ninguno de los dos frena la publicación.
// La crónica se guarda en los dos idiomas (cada renglón, «español␁inglés»), para que cada uno la lea en el suyo aunque jueguen juntos.
const fs = require('fs'), path = require('path'), {tramos, clave, acorn, HUECO, H} = require('./idioma.js');
const D = process.argv[2], lee = f => fs.readFileSync(f, 'utf8'), EN = new Map(), NO = new Set(), usados = new Set(), faltan = new Map();
for(const l of lee(path.join(__dirname, 'batallitas-en.tsv')).split('\n')){ const [a, b] = l.split('\t'); if(b != null) EN.set(a, b); }
if(fs.existsSync(path.join(__dirname, 'batallitas-en-no.txt'))) lee(path.join(__dirname, 'batallitas-en-no.txt')).split('\n').forEach(l => NO.add(l));
// Donde el inglés no es solo cambiar palabras: el orden, los colores, «de Ana» y «a Ana».
const ARREGLOS = {
  'comun/ajedrez.js': [
    [/\{f:"(\w+)",m:"(\w+)",ico/g, (_, f, m) => { const c = {verde: 'green', roja: 'red', azul: 'blue', amarilla: 'yellow', violeta: 'purple', naranja: 'orange'}[f]; return `{get f(){return _I?"${c}":"${f}"},get m(){return _I?"${c}":"${m}"},ico`; }, 6],
    ['"la compu "+COLOR[e].f', '(_I?"the "+COLOR[e].f+" computer":"la compu "+COLOR[e].f)', 2], ['"el equipo "+COLOR[e||0].m', '(_I?"the "+COLOR[e||0].f+" team":"el equipo "+COLOR[e||0].m)', 1],
    ['deE=(D,e)=>', 'deE=(D,e)=>_I?`(${nombreE(D,e)})`:', 1], ['aE=(D,e)=>', 'aE=(D,e)=>_I?nombreE(D,e):', 1],
    ['.join(" y ")', '.join(_I?" and ":" y ")'], ['" y $1"', '(_I?" and $1":" y $1")'], [/(\w+==="p")\?"poner":"jugar"/g, '$1?(_I?"place":"poner"):(_I?"play":"jugar")', 1], ['===1?"primero":"segundo"', '===1?(_I?"first":"primero"):(_I?"second":"segundo")', 1],
    ['?"quema":"rompe"', '?(_I?"burns":"quema"):(_I?"breaks":"rompe")', 1], ['"el "+rol(D.aj.P[x.p]).n.toLowerCase()', '(_I?"":"el ")+rol(D.aj.P[x.p]).n.toLowerCase()', 1], ['==="Nuez"?"la Nuez"', '===(_I?"Wallnut":"Nuez")?(_I?"Wallnut":"la Nuez")', 1]],
  'taberna/ajedrez.js': [
    [/(\w+==="p")\?"poner":"jugar"/g, '$1?(_I?"place":"poner"):(_I?"play":"jugar")', 1], ['===1?"primero":"segundo"', '===1?(_I?"first":"primero"):(_I?"second":"segundo")', 1], ['?"pone":"juega"', '?(_I?"place":"pone"):(_I?"play":"juega")', 1],
    ['>2?"equipo":"lado"', '>2?(_I?"team":"equipo"):(_I?"side":"lado")', 1], ['" o "', '(_I?" or ":" o ")'], ['" y "', '(_I?" and ":" y ")'], ['"de "+esc(nombreSilla(', '(_I?"":"de ")+esc(nombreSilla('], ['<div class="aj-cab">', '<div class="aj-cab"><button type="button" class="aj-idioma idi ${_I?"en":"es"}" onclick="_idioma()" aria-label="English / Español"><i class="f en"></i><i class="f es"></i><b class="pal"><span class="en">English</span><span class="es">Español</span></b><b class="bola"><i class="en"></i><i class="es"></i></b></button>', 3], ['"espera "+', '(_I?"cooldown ":"espera ")+']],
  'taberna/taberna.js': [['" y "', '(_I?" and ":" y ")'], ['(anim&&!(D&&D.aj)?logMostrado:D&&D.log)||[]', '((anim&&!(D&&D.aj)?logMostrado:D&&D.log)||[]).map(_uno)', 1]],
  'comun/ajedrez-tutorial.js': [], 'taberna/ajedrez-tutorial.js': []
};
const plata = s => s.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
const nada = t => { const x = t.replace(/<[^>]*>|&\w+;/g, ''); return !/[A-Za-zÀ-ÿ]{2}/.test(x) || (/^[^\sÀ-ÿ]+$/.test(x) && !/^[A-Z][a-z]+$/.test(x)); };   // (una palabra suelta en minúscula, un selector, un color: es código)
function busca(k, f, prueba){ if(EN.has(k)){ usados.add(k); return EN.get(k); } if(!prueba && !nada(k) && !NO.has(k.replace(/\n/g, ' '))){ if(!faltan.has(k)) faltan.set(k, f); } return null; }
function js(f, src){
  let n; for(const [a, b, veces] of ARREGLOS[f] || []){ n = typeof a === 'string' ? src.split(a).length - 1 : (src.match(new RegExp(a.source, a.flags.includes('g') ? a.flags : a.flags + 'g')) || []).length; if(!n || veces && n !== veces) throw Error(`${f}: el arreglo «${a}» aparece ${n} veces`); src = typeof a === 'string' ? src.split(a).join(b) : src.replace(a, b); }
  const ast = acorn.parse(src, {ecmaVersion: 'latest', sourceType: /^\s*import\b|\bexport\b/.test(src) ? 'module' : 'script'}), camb = [], hijos = (nd, g) => { for(const k in nd) if(k !== 'type' && k !== 'start' && k !== 'end'){ const v = nd[k]; if(Array.isArray(v)) v.forEach(x => x && typeof x.type === 'string' && g(x)); else if(v && typeof v.type === 'string') g(v); } };
  const doble = f === 'comun/ajedrez.js' || f === 'taberna/taberna.js';
  // `sale(nodo)`: su código, con los textos cambiados.
  const sale = nd => { const ps = []; hijos(nd, x => ps.push(x)); ps.sort((a, b) => a.start - b.start); let r = '', p = nd.start; for(const x of ps){ if(x.start < p) continue; r += src.slice(p, x.start) + uno(x, nd); p = x.end; } return r + src.slice(p, nd.end); };
  function uno(x, pad){
    if(x.type === 'ConditionalExpression' && x.test.type === 'Identifier' && x.test.name === '_I') return src.slice(x.start, x.end);
    if(x.type === 'Property' && !x.shorthand && x.key.name === 'log' && x.value.type === 'ArrayExpression' && x.value.elements.length) return `log:[_dos(()=>${uno(x.value.elements[0], x.value)})]`;
    if(x.type === 'Property' && x.kind === 'init' && !x.computed && !x.shorthand && !x.method){ const k = src.slice(x.key.start, x.key.end);
      if(f === 'comun/ajedrez.js' && x.value.type === 'Literal' && typeof x.value.value === 'string'){ const v = uno(x.value, x); return v.startsWith('(_I?') ? `get ${k}(){return ${v.slice(1, -1)}}` : k + ':' + v; }
      return k + ':' + uno(x.value, x); }
    if(doble && x.type === 'CallExpression' && x.callee.type === 'MemberExpression' && src.slice(x.callee.start, x.callee.end) === 'TC.log') return `TC.log(${uno(x.arguments[0], x)},_dos(()=>${uno(x.arguments[1], x)}))`;
    if(f === 'comun/tres-copas.js' && x.type === 'CallExpression' && x.callee.type === 'Identifier' && x.callee.name === 'log') return `log(${uno(x.arguments[0], x)},_dos(()=>${uno(x.arguments[1], x)}))`;
    if(x.type === 'Literal' && typeof x.value === 'string'){
      if(pad.type === 'ExpressionStatement') return src.slice(x.start, x.end);
      const s = x.value, ts = tramos(s); let en = '', p = 0, hay = false; for(const t of ts){ const e = busca(t.t, f); en += s.slice(p, t.i); if(e != null){ en += e; hay = true; } else en += t.t; p = t.f; } en += s.slice(p);
      return hay && en !== s ? `(_I?${JSON.stringify(en)}:${src.slice(x.start, x.end)})` : src.slice(x.start, x.end); }
    if(x.type === 'TemplateLiteral' && pad.type !== 'TaggedTemplateExpression'){
      const s = x.quasis.map((q, i) => q.value.raw + (i < x.expressions.length ? H(i) : '')).join(''), ex = x.expressions.map(e => '${' + uno(e, x) + '}'), pone = (t, h) => t.replace(HUECO, c => ex[c.charCodeAt(0) - 0xE000]);
      let r = '', p = 0; for(const t of tramos(s)){ const {k, h} = clave(t.t), e = busca(k, f); if(e == null || e === k) continue;
        r += pone(s.slice(p, t.i)) + '${_I?`' + plata(e).replace(/\{(\d+)\}/g, (_, n) => ex[h[+n]]) + '`:`' + pone(t.t) + '`}'; p = t.f; }
      if(!r && /[¡¿]/.test(s) && nada(s.replace(HUECO, ''))) return '(_I?`' + pone(s.replace(/[¡¿]/g, '')) + '`:`' + pone(s) + '`)';   // (solo signos: «¡{0}!»)
      return '`' + r + pone(s.slice(p)) + '`'; }
    return sale(x);
  }
  return sale(ast);
}
const JS = []; (function ve(d){ for(const x of fs.readdirSync(path.join(D, d), {withFileTypes: true})) x.isDirectory() ? ve(path.join(d, x.name)) : /\.js$/.test(x.name) && !/\.min\./.test(x.name) && JS.push(path.join(d, x.name)); })('');
for(const f of JS){ const s = js(f, lee(path.join(D, f))); acorn.parse(s, {ecmaVersion: 'latest', sourceType: 'module'}); fs.writeFileSync(path.join(D, f), s); }

// El botón de idioma es un interruptor (dueño, 2026-12-31): las dos banderas, la del idioma en uso prendida, y una bolita que al tocarlo se desliza y gira hasta la otra (`.idi`, en portada.css y jugar.css).
// Las páginas. Lo primero de todo, el idioma: el elegido; si nunca se eligió, el del teléfono. Si no es el de esta página, se va a la otra con lo mismo que traía el enlace.
const CABEZA = en => `<script>var _I=${en};{let g='';try{g=localStorage.getItem('batIdioma')||''}catch(_){}const e=g?g==='en':!/^(es|pt|ca|gl|eu)\\b/i.test(navigator.language||'es');if(e!==!!_I)location.replace((e?'en/':'../')+(/jugar(\\.html)?$/.test(location.pathname)?'jugar.html':'')+location.search+location.hash)}
var _dos=f=>{const a=_I;try{_I=0;const e=f();_I=1;const n=f();return e===n?e:e+'\\u0001'+n}finally{_I=a}},_uno=t=>{const p=String(t).split('\\u0001');const x=p[_I]||p[0];return x.charAt(0).toUpperCase()+x.slice(1)},_idioma=async pide=>{if(pide&&/practica=1/.test(location.search)&&D&&D.aj&&(D.aj.P||[]).length&&D.fase!=='fin'&&!await Confirmar.preguntar(_I?'The practice game will be lost.':'La partida de práctica se pierde.',{titulo:_I?'Cambiar a español':'Switch to English',icono:'🌐',si:_I?'Español':'English',no:_I?'Cancel':'Cancelar'}))return;try{localStorage.setItem('batIdioma',_I?'es':'en')}catch(_){}document.querySelectorAll('.idi').forEach(b=>{b.classList.toggle('en',!_I);b.classList.toggle('es',!!_I)});await new Promise(r=>setTimeout(r,560));location.replace((_I?'../':'en/')+(/jugar(\\.html)?$/.test(location.pathname)?'jugar.html':'')+location.search)};</script>`;
fs.mkdirSync(path.join(D, 'en'), {recursive: true});
for(const f of ['index.html', 'jugar.html']){
  const es = lee(path.join(D, f)), guion = []; let en = es.replace(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g, (m, c) => { guion.push(js(f, c)); return `<script>\u0002${guion.length - 1}\u0002</script>`; });
  const vuelve = h => h.replace(/\u0002(\d+)\u0002/g, (_, n) => guion[n]), t = en; en = '';
  let p = 0; const sinG = t.replace(/<script[\s\S]*?<\/script>/g, m => '\u0004'.repeat(m.length)), todo = [...tramos(sinG), ...[...sinG.matchAll(/content="([^"]*)"/g)].filter(m => /[a-z] [a-z]/i.test(m[1]) && !/width=/.test(m[1])).map(m => ({i: m.index + 9, f: m.index + 9 + m[1].length, t: m[1]}))].sort((a, b) => a.i - b.i);
  for(const x of todo){ if(/\u0004/.test(x.t)) continue; const e = busca(x.t, f); if(e == null) continue; en += t.slice(p, x.i) + e; p = x.f; } en += t.slice(p);
  const cab = (h, n) => { if(!h.includes('<meta charset="utf-8">')) throw Error('sin charset'); return h.replace('<meta charset="utf-8">', () => '<meta charset="utf-8">\n' + CABEZA(n)); };
  en = en.replace('<html lang="es">', '<html lang="en">').replace('img/trailer.mp4', 'img/trailer-en.mp4').replace(/((?:href|src)=")(?!https?:|\.\.?\/|#|data:|jugar\.html)([^"]+")/g, '$1../$2');
  const alt = '<link rel="alternate" hreflang="es" href="https://jugarbatallitas.pages.dev/"><link rel="alternate" hreflang="en" href="https://jugarbatallitas.pages.dev/en/">\n</head>';
  const boton = (h, n) => f === 'index.html' ? h.replace('</head>', alt).replace('<section class="tapa">', `<button type="button" class="idioma idi ${n ? 'en' : 'es'}" onclick="_idioma()" aria-label="English / Español"><i class="f en"></i><i class="f es"></i><b class="pal"><span class="en">English</span><span class="es">Español</span></b><b class="bola"><i class="en"></i><i class="es"></i></b></button>\n<section class="tapa">`)
    : h.replace('<div class="botones reglas-pie">', `<div class="botones reglas-pie"><button type="button" class="aj-idioma idi ${n ? 'en' : 'es'}" onclick="_idioma(1)" aria-label="English / Español"><i class="f en"></i><i class="f es"></i><b class="pal"><span class="en">English</span><span class="es">Español</span></b><b class="bola"><i class="en"></i><i class="es"></i></b></button>`);
  fs.writeFileSync(path.join(D, 'en', f), boton(cab(vuelve(en).replace(/'img\//g, "'../img/"), 1), 1)); fs.writeFileSync(path.join(D, f), boton(cab(vuelve(t), 0), 0));
}
if(process.argv.includes('--anota')) fs.writeFileSync(path.join(__dirname, 'batallitas-en-no.txt'), [...new Set([...NO, ...[...faltan.keys()].map(k => k.replace(/\n/g, ' '))])].filter(Boolean).sort().join('\n') + '\n');
else for(const [k, f] of faltan) console.log('⚠ falta traducir en', f, '→', k.slice(0, 160).replace(/\n/g, ' '));
if(process.argv.includes('--sobran')) for(const k of EN.keys()) if(!usados.has(k)) console.log('sobra:', k.slice(0, 120));
