import numpy as np,subprocess,json,sys
SR=44100;M=__import__('pathlib').Path(__file__).resolve().parents[2].joinpath('taberna/musica').as_posix()+'/'
def lee(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',M+f+'.mp3','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
# Las tomas en orden, con lo que dura cada una (armar.sh toma el orden de acá).
TOMAS=[(21,3),(22,5.5),(23,2.4),(24,2.8),(25,2.6),(26,3.6),(27,4),(28,5),(15,7),(29,4.26),(30,3.6)]   # el tráiler directo (dueño, 2027-01-01). El anterior, «Te queda uno»: (1,4),(2,2),(3,4),(4,3),(5,4),(13,4),(6,3),(7,4),(8,4),(9,4),(10,5),(11,3),(14,7),(15,7),(16,5),(17,4),(12,5), con su música en el historial de git
D=dict(TOMAS); INI={t:sum(d for _,d in TOMAS[:i]) for i,(t,_) in enumerate(TOMAS)}; T=sum(D.values()); NT=int(round(T*SR))
def monta():
    mus=np.zeros((NT,2),np.float32); ef=np.zeros((NT,2),np.float32)
    def pon(dst,a,t,g=1,fi=.02,fo=.05):
        a=a.copy()*g; n=len(a); u=min(int(fi*SR),n); a[:u]*=np.linspace(0,1,u)[:,None]; u=min(int(fo*SR),n); a[n-u:]*=np.linspace(1,0,u)[:,None]
        i=int(t*SR); 
        if i<0: a=a[-i:]; i=0
        a=a[:max(0,len(dst)-i)]; dst[i:i+len(a)]+=a
    def corta(a,x,y): return a[int(x*SR):int(y*SR)]
    def bajo(a,fc):
        F=np.fft.rfft(a,axis=0); f=np.fft.rfftfreq(len(a),1/SR); return np.fft.irfft(F/(1+(f/fc)**4)[:,None],len(a),axis=0).astype(np.float32)
    menu=lee('menu')
    pon(mus,corta(menu,76.15-T,76.15),0,1.0,.5,.8)   # el final del tema del menú: cierra justo con el tráiler
    idx=json.load(open(M+'efectos.json')); base=lee('efectos'); usados=[]
    PESO={'paso':.5,'fuego':.7,'hojas':.6,'gana':.55,'tic':.4}
    for t in D:
        d=json.load(open(f'out/full/t{t:02d}.json')); assert not d.get('FALLA'),d
        tb=np.array(d['tabla']); 
        for x in d['son']:
            if x['vt']>tb[-1]+1: continue
            s=float(np.interp(x['vt'],tb,np.arange(len(tb))/30)); 
            if s>=D[t]-.02 or x['k'] not in idx: continue
            f=INI[t]+s+(.11 if t==29 and x['k']=='pum' else 0)   # los tildes del cierre suenan en el tiempo de la música, con su imagen
            if any(k==x['k'] and abs(f-g)<.06 for k,g in usados): continue
            usados.append((x['k'],f)); a,l=idx[x['k']]; c=corta(base,a,a+l)
            pon(ef,c,f,.9*PESO.get(x['k'],1)*min(1.2,x.get('v') or 1),.002,.03)
    fg=corta(base,*[idx['fuego'][0],sum(idx['fuego'])])
    for a,b in((INI[27]+.3,INI[28]),):
        z=a
        while z<b-.2: pon(ef,fg[:int(min(2.2,b-z)*SR)],z,.13,.4,.4); z+=1.75
    print(sorted((round(g,2),k) for k,g in usados))
    # la música deja lugar a los golpes
    env=np.abs(ef).max(1); h=int(.02*SR); e=env[:len(env)//h*h].reshape(-1,h).max(1); y=0; o=[]
    for v in e: y=max(v,y*.9); o.append(y)
    gan=np.repeat(1-.35*np.clip(np.array(o)*2,0,1),h); gan=np.pad(gan,(0,len(mus)-len(gan)),constant_values=1); k=np.ones(882)/882; gan=np.convolve(gan,k,'same')
    m=mus*.95*gan[:,None]+ef; m=np.tanh(m*1.0); m.astype(np.float32).tofile('mezcla.raw')
if __name__=='__main__': print(*[t for t,_ in TOMAS]) if 'orden' in sys.argv else monta()
