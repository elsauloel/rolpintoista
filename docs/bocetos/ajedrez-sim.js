const {partida,ROLES,uso,M}=require('./ajedrez-motor.js');const N=+(process.argv[2]||4),K=+(process.argv[3]||1500);
const az=()=>ROLES[Math.random()*ROLES.length|0],st={};ROLES.forEach(r=>st[r]=[0,0]);let emp=0,te=0,emp0=0,ro=[],ac=0;const mp={};
for(let i=0;i<K;i++){const m=Object.keys(M)[i%3],A=[...Array(N)].map(az),B=[...Array(N)].map(az),r=partida(m,A,B);ro.push(r.ronda);ac+=r.act;(mp[m]??=[0,0])[1]++;mp[m][0]+=r.ronda;if(r.g===2){te++;continue}emp+=r.g===r.emp0;emp0++;
 [A,B].forEach((q,e)=>q.forEach(x=>{st[x][1]++;if(r.g===e)st[x][0]++}))}
ro.sort((a,b)=>a-b);console.log(`N=${N} rondas med ${ro[K>>1]} p90 ${ro[K*.9|0]} jugadas ${(ac/K).toFixed(0)} empates ${te} gana quien empieza ${(100*emp/emp0).toFixed(0)}% |`,ROLES.map(r=>r+' '+(100*st[r][0]/st[r][1]).toFixed(0)).join(' · '));
const u=Object.values(uso).reduce((a,b)=>a+b);if(process.argv[4])console.log(Object.entries(uso).map(([k,v])=>k+' '+(100*v/u).toFixed(0)).join(' '));
