// Balance del ajedrez: node docs/bocetos/ajedrez-sim.js [fichas por lado] [partidas]. La compu juega contra sí misma con equipos al azar (sin repetir rol).
const A = require('../../comun/ajedrez.js'), N = +(process.argv[2] || 4), K = +(process.argv[3] || 400), RO = Object.keys(A.ROLES), MA = Object.keys(A.MAPAS);
const eq = () => RO.slice().sort(() => Math.random() - .5).slice(0, N), st = {}, uso = {}, rondas = [], lado = [0, 0, 0], mp = {}; let jug = 0, emp = 0;
RO.forEach(r => { st[r] = [0, 0]; });
for(let i = 0; i < K; i++){
  const G = A.nueva(MA[i % 3], eq(), eq()), quien = G.abre; let g;
  while((g = A.gana(G)) < 0){ const m = A.sugerir(G), r = A.jugar(G, m); if(r.error) throw Error(r.error); jug++; uso[m.t || 'nada'] = (uso[m.t || 'nada'] || 0) + 1; if(G.ronda > 40) throw Error('no termina'); }
  rondas.push(G.ronda); lado[g]++; if(g < 2) emp += g === quien;
  G.P.filter(p => p.inv == null).forEach(p => { st[p.rol][1]++; if(p.e === g) st[p.rol][0]++; else if(g === 2) st[p.rol][0] += .5; });
}
rondas.sort((a, b) => a - b);
console.log(`${N} por lado · rondas ${rondas[K >> 1]} (hasta ${rondas[K - 1]}) · jugadas ${(jug / K).toFixed(0)} · grupo/tabernero/empate ${lado.join('/')} · gana el que abrió ${(100 * emp / (K - lado[2])).toFixed(0)}%\n  ` + RO.map(r => `${r} ${(100 * st[r][0] / st[r][1]).toFixed(0)}%`).join(' · ') + '\n  uso: ' + Object.entries(uso).map(([k, v]) => `${k} ${(100 * v / jug).toFixed(0)}`).join(' '));
