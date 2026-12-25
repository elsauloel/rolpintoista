// Prototipo de reglas para balancear. Tablero: 7 filas; pares de 9, impares de 8 (simétrico al girarlo).
const F=7,W=f=>f&1?8:9,id=(c,f)=>f*9+c,CEL=[];for(let f=0;f<F;f++)for(let c=0;c<W(f);c++)CEL.push(id(c,f));
const cub=i=>{const f=i/9|0,c=i%9,x=c-((f-(f&1))>>1);return[x,f,-x-f]};
const C={};CEL.forEach(i=>C[i]=cub(i));const DE={};CEL.forEach(i=>DE[C[i].join()]=i);
const dist=(()=>{const D=Array.from({length:70},()=>[]);CEL.forEach(a=>CEL.forEach(b=>D[a][b]=Math.max(...[0,1,2].map(k=>Math.abs(C[a][k]-C[b][k])))));return(a,b)=>D[a][b]})();
const DIR=[[1,-1,0],[1,0,-1],[0,1,-1],[-1,1,0],[-1,0,1],[0,-1,1]].map(([x,z,y])=>[x,z,y]);
const suma=(i,d,n=1)=>DE[[C[i][0]+DIR[d][0]*n,C[i][1]+DIR[d][1]*n,C[i][2]+DIR[d][2]*n].join()];
const VEC={};CEL.forEach(i=>VEC[i]=[0,1,2,3,4,5].map(d=>suma(i,d)).filter(x=>x!=null));
const LIN={};const linea=(a,b)=>{const k=a*70+b;if(LIN[k])return LIN[k];const n=dist(a,b),o=[];for(let t=1;t<n;t++){const p=[0,1,2].map(j=>C[a][j]+(C[b][j]-C[a][j])*t/n+[1e-6,2e-6,-3e-6][j]);let r=p.map(Math.round),e=p.map((v,j)=>Math.abs(v-r[j]));const m=e.indexOf(Math.max(...e));r[m]=-(r[(m+1)%3]+r[(m+2)%3]);const q=DE[r.map(v=>v||0).join()];if(q!=null)o.push(q);}return LIN[k]=o};
const anillo=i=>{const f=i/9|0,c=i%9;return Math.min(f,F-1-f,c,W(f)-1-c)};
// alto: tapa paso y tiro · bajo: tapa solo el paso
const M={taberna:{alto:[[2,1],[4,0],[2,5]],bajo:[[4,3],[3,2]]},bosque:{alto:[[2,2],[3,1],[4,3],[2,6]],bajo:[[1,5]]},templo:{alto:[[3,1],[4,1],[2,3]],bajo:[[4,3],[3,3]]}};
for(const k in M){const esp=([c,f])=>[W(f)-1-c,F-1-f];M[k].A=new Set(M[k].alto.flatMap(a=>[id(...a),id(...esp(a))]));M[k].B=new Set(M[k].bajo.flatMap(a=>[id(...a),id(...esp(a))]))}
let R=JSON.parse(process.env.ROLES||'null')||{
 warrior:{v:8,m:3,a:2,r:1},asalto:{v:+(process.env.AV||6),m:+(process.env.AM||4),a:2,r:1},tanque:{v:12,m:2,a:2,r:1},shooter:{v:4,m:2,a:2,r:4},mago:{v:5,m:2,a:2,r:3},support:{v:6,m:3,a:2,r:2},debuffer:{v:6,m:3,a:2,r:3}};
const NUM={crit:+(process.env.CR||2),ven:2,rem:2,emb:3,tiro:3,bola:2,cura:3};
const ROLES=Object.keys(R);
function nueva(mapa,A,B){const m=M[mapa],P=[];const s0=[[0,3],[0,2],[0,4],[0,1],[0,5],[0,0]];[A,B].forEach((eq,e)=>eq.forEach((rol,k)=>{let[c,f]=s0[k];if(e){c=W(f)-1-c;f=F-1-f}P.push({e,rol,v:R[rol].v,p:id(c,f),cd:[0,0],jugo:false,raiz:0,sil:0,prov:-1,esc:0,sig:0,ven:0})}));return{m,P,ronda:1,turno:0,emp:0,act:0}}
const viva=p=>p.v>0;
const en=(G,i)=>G.P.find(p=>p.v>0&&p.p===i);
const ve=(G,a,b)=>!linea(a,b).some(x=>G.m.A.has(x));
function pasos(G,p,n){const out=new Map([[p.p,0]]);let b=[p.p];const occ=new Set(G.P.filter(q=>q.v>0&&q!==p).map(q=>q.p));for(let k=1;k<=n;k++){const s=[];for(const i of b)for(const j of VEC[i])if(!out.has(j)&&!G.m.A.has(j)&&!G.m.B.has(j)&&!occ.has(j)){out.set(j,k);s.push(j)}b=s}return[...out.keys()]}
// Acciones posibles desde una casilla: {t, ob (índices), dst}
function acciones(G,p,at){const o=[{t:'nada'}],r=R[p.rol],riv=G.P.filter(q=>q.v>0&&q.e!==p.e),ami=G.P.filter(q=>q.v>0&&q.e===p.e),s=p.sil?[9,9]:p.cd;const pr=p.prov>=0&&G.P[p.prov].v>0?G.P[p.prov]:null;const ok=q=>!pr||q===pr;
 const alc=(q,n)=>dist(at,q.p)<=n&&(n===1||ve(G,at,q.p));
 riv.forEach(q=>{if(!q.sig&&ok(q)&&alc(q,r.r))o.push({t:'atk',ob:[q],d:r.a+(p.sig?NUM.crit:0)})});
 if(p.rol==='asalto'){if(!s[0]&&!p.sig)o.push({t:'sigilo',k:0,cd:+(process.env.SC||3),ob:[p]});if(!s[1])riv.forEach(q=>{if(!q.sig&&ok(q)&&alc(q,1))o.push({t:'daga',k:1,cd:3,ob:[q],d:1+(p.sig?NUM.crit:0)})})}
 if(p.rol==='warrior'){const c=riv.filter(q=>dist(at,q.p)===1);if(!s[0]&&c.length&&(!pr||c.includes(pr)))o.push({t:'rem',k:0,cd:2,ob:c,d:NUM.rem});
  if(!s[1]&&!p.raiz)for(let d=0;d<6;d++){let x=at;for(let n=1;n<=4;n++){const y=suma(x,d);if(y==null||G.m.A.has(y)||G.m.B.has(y))break;const q=en(G,y);if(q&&q!==p){if(n>1&&!q.sig&&q.e!==p.e&&ok(q))o.push({t:'emb',k:1,cd:3,ob:[q],d:NUM.emb,fin:x});break}x=y}}}
 if(p.rol==='tanque'){const c=riv.filter(q=>dist(at,q.p)<=2);if(!s[0]&&c.length)o.push({t:'prov',k:0,cd:3,ob:c});if(!s[1])o.push({t:'esc',k:1,cd:3,ob:ami.filter(q=>q===p||dist(at,q.p)===1)})}
 if(p.rol==='shooter'&&!s[0]&&at===p.p)riv.forEach(q=>{if(!q.sig&&ok(q)&&alc(q,5))o.push({t:'tiro',k:0,cd:3,ob:[q],d:NUM.tiro})});
 if(p.rol==='mago'&&!s[0])riv.forEach(q=>{if(!q.sig&&alc(q,4)){const c=G.P.filter(x=>x.v>0&&dist(x===p?at:x.p,q.p)<=1);if(!pr||c.includes(pr))o.push({t:'bola',k:0,cd:3,ob:c,d:NUM.bola})}});
 if(p.rol==='support'){if(!s[0])ami.forEach(q=>{if(q.v<R[q.rol].v&&(q===p||alc(q,3)))o.push({t:'cura',k:0,cd:2,ob:[q]})});if(!s[1])ami.forEach(q=>{if(q!==p&&q.jugo&&q.rol!=='support'&&dist(at,q.p)<=3)o.push({t:'env',k:1,cd:4,ob:[q]})})}
 if(p.rol==='debuffer'){if(!s[0])riv.forEach(q=>{if(!q.sig&&ok(q)&&alc(q,3))o.push({t:'raiz',k:0,cd:2,ob:[q],d:1})});if(!s[1])riv.forEach(q=>{if(!q.sig&&ok(q)&&alc(q,4))o.push({t:'sil',k:1,cd:3,ob:[q],d:1})})}
 return o}
const valor=q=>R[q.rol].a*2+({mago:4,shooter:4,support:4,debuffer:3,warrior:3,asalto:4,tanque:1})[q.rol];
const danio=(q,d)=>Math.max(0,d-(q.esc?1:0));
function puntaje(G,p,at,a,noise){let s=0;const riv=G.P.filter(q=>q.v>0&&q.e!==p.e);
 if(a.d)a.ob.forEach(q=>{const d=Math.min(q.v,danio(q,a.d)),sg=q.e===p.e?-1.3:1;s+=sg*(d*3+(d>=q.v?6+valor(q):0)+(R[q.rol].v-q.v+d)*.3)});
 if(a.t==='sigilo')s+=4+(Math.min(...riv.map(q=>dist(at,q.p)))<=5?1.5:0);if(a.t==='daga')s+=a.ob[0].ven?0:Math.min(2,Math.max(0,a.ob[0].v-1))*2.4;
 if(a.t==='raiz')s+=a.ob[0].jugo?1:(['warrior','tanque'].includes(a.ob[0].rol)?4:2);if(a.t==='sil')s+=a.ob[0].jugo?.8:3;
 if(a.t==='prov')a.ob.forEach(q=>s+=q.jugo?.8:2.6);if(a.t==='esc')s+=a.ob.length*1.5-1+(riv.some(q=>!q.jugo&&dist(q.p,at)<=4)?1:-2);
 if(a.t==='cura')s+=Math.min(NUM.cura,R[a.ob[0].rol].v-a.ob[0].v)*2.6;
 if(a.t==='env')s+=riv.some(q=>dist(q.p,a.ob[0].p)<=R[a.ob[0].rol].m+R[a.ob[0].rol].r)?R[a.ob[0].rol].a*3+2:0;
 if(a.k!=null)s-=.6;
 const f=a.fin??at,rg=R[p.rol].r,D=Math.min(...riv.map(q=>dist(f,q.p)));
 s-=Math.abs(D-rg)*(D>rg?.5:.35);const pel=riv.filter(q=>dist(f,q.p)<=R[q.rol].m+R[q.rol].r).length;s-=pel*(p.v<=3?1.1:.3)*(p.rol==='tanque'?.2:1)*(a.t==='sigilo'?.1:1);
 const lim=limite(G.ronda+1);if(anillo(f)<lim)s-=4;return s+Math.random()*noise}
const limite=r=>r<7?0:Math.floor((r-5)/2);
function mejor(G,p,noise){let b=null;const base=p.raiz?[p.p]:pasos(G,p,R[p.rol].m);let casas=base,usa=new Set();
 if(!p.sil&&(p.rol==='mago'||p.rol==='shooter')&&!p.cd[1]&&!(p.raiz&&p.rol==='shooter')){const n=p.rol==='mago'?4:3;CEL.forEach(i=>{if(dist(i,p.p)<=n&&!G.m.A.has(i)&&!G.m.B.has(i)&&!en(G,i)&&!base.includes(i)){usa.add(i)}});casas=[...base,...usa]}
 for(const at of casas)for(const a of acciones(G,p,at)){const s=puntaje(G,p,at,a,noise)-(usa.has(at)?1:0);if(!b||s>b.s)b={s,at,a,salto:usa.has(at)}}return b}
const uso={};
function jugar(G,p,b){G.act++;p.esc=0;p.p=b.at;if(b.salto)p.cd[1]=4;const a=b.a;uso[a.t]=(uso[a.t]||0)+1;if(a.k!=null)p.cd[a.k]=a.cd+1;
 if(a.d)a.ob.forEach(q=>q.v-=danio(q,a.d));if(a.fin!=null)p.p=a.fin;p.jugo=true;p.raiz=0;p.sil=0;p.prov=-1;
 if(a.t==='sigilo')p.sig=1;else if(a.d&&p.sig)p.sig=0;if(a.t==='daga')a.ob[0].ven=2;if(a.t==='raiz')a.ob[0].raiz=1;if(a.t==='sil')a.ob[0].sil=1;if(a.t==='prov')a.ob.forEach(q=>q.prov=G.P.indexOf(p));if(a.t==='esc')a.ob.forEach(q=>q.esc=1);
 if(a.t==='cura')a.ob[0].v=Math.min(R[a.ob[0].rol].v,a.ob[0].v+NUM.cura);if(a.t==='env')a.ob[0].jugo=false}
const gana=G=>{const a=G.P.some(p=>p.v>0&&!p.e),b=G.P.some(p=>p.v>0&&p.e);return a&&b?-1:a?0:b?1:2};
function partida(mapa,A,B,ruido=[1.5,1.5]){const G=nueva(mapa,A,B);G.emp=Math.random()*2|0;const emp0=G.emp;G.turno=G.emp;
 for(;;){let g=gana(G);if(g>=0)return{g,ronda:G.ronda,act:G.act,emp0};
  let libres=G.P.filter(p=>p.v>0&&!p.jugo&&p.e===G.turno);if(!libres.length){G.turno^=1;libres=G.P.filter(p=>p.v>0&&!p.jugo&&p.e===G.turno)}
  if(!libres.length){G.ronda++;const l=limite(G.ronda);G.P.forEach(p=>{p.jugo=false;if(p.v>0&&p.ven){p.v--;p.ven--}p.cd=p.cd.map(x=>Math.max(0,x-1));if(p.v>0&&anillo(p.p)<l)p.v-=2});G.emp^=1;G.turno=G.emp;if(G.ronda>40)return{g:2,ronda:G.ronda,act:G.act,emp0};continue}
  let b=null,q=null;for(const p of libres){const x=mejor(G,p,ruido[p.e]);if(!b||x.s>b.s){b=x;q=p}}jugar(G,q,b);G.turno^=1}}
module.exports={partida,ROLES,uso,M,R};
