"""Tres opciones de ambiente digital para la taberna (dueño, 2026-12-28), para escuchar; la que elija pasa a ambiente_ajedrez.py. Uso: python3 herramientas/ambiente_taberna_opciones.py A|B|C (deja el mp3 en la carpeta donde se corre)."""
import sys, pathlib; P=str(pathlib.Path(__file__).resolve().parent)+'/'; Q=sys.argv[1]; sys.argv=['x','.']
src=open(P+'ambiente_ajedrez.py',encoding='utf8').read(); __file__=P+'ambiente_ajedrez.py'; exec(src[:src.index('def taberna():')]); import scipy.signal as sg
rng=np.random.default_rng({'A':5,'B':8,'C':13}[Q])
def bordes(d,a,b): x=ej(d); return np.minimum(1,x/a)*np.minimum(1,(d-x)/b).clip(0)
def hogar(o,v=1.):          # el fuego: un soplido grave y chispas hechas de tics
    br=vuelta(70,380,.6)
    for c,f in ((0,.3),(1,2.1)): o[:,c]+=br*ola(3,.6,f)*.012*v
    for t in np.sort(rng.uniform(0,LARGO,90)): d=.02; pone(o,np.sin(2*np.pi*rng.uniform(900,2600)*ej(d))*env(d,.0004,rng.uniform(150,300)),t,rng.uniform(.15,1)**2*.3*v,rng.uniform(.1,.7))
def blip(m,d,duty=.5,m2=None):   # una sílaba de videojuego: onda cuadrada suave
    x=ej(d); f=hz(np.linspace(m,m if m2 is None else m2,len(x))); p=np.cumsum(f)/R; s=sum(np.sin(2*np.pi*k*p)*np.sin(np.pi*k*duty)/k for k in range(1,9)); return s/np.abs(s).max()*bordes(d,.006,.03)
def mmm(m,d,m2=None):       # una sílaba redonda, de flauta tapada
    x=ej(d); p=np.cumsum(hz(np.linspace(m,m if m2 is None else m2,len(x))))/R; return (np.sin(2*np.pi*p)+.28*np.sin(4*np.pi*p)+.12*np.sin(6*np.pi*p))/1.3*bordes(d,.02,.05)
def habla(o,son,voces,esc,v,dur=(.07,.13),calma=(1.,4.)):   # personajes que conversan: frases cortas, con preguntas y respuestas
    for b,pan in voces:
        t=rng.uniform(0,3); fin=t+LARGO-1.2; g=v*rng.uniform(.6,1)
        while t<fin:
            n=int(rng.integers(4,10)); sube=rng.random()<.4; k=int(rng.integers(0,3))
            for i in range(n):
                k=int(np.clip(k+rng.integers(-2,3),0,len(esc)-1)); m=b+esc[k]+(3 if sube and i==n-1 else 0); d=rng.uniform(*dur)
                pone(o,son(m,d,m2=m+rng.uniform(-1.2,.6)),t,g*rng.uniform(.6,1),pan); t+=d*rng.uniform(.95,1.4)
            t+=rng.uniform(*calma)
def suaviza(o,b): return np.stack([filtra(o[:,c],140,b) for c in (0,1)],1)
def eco(o,ds=((.043,.35),(.09,.22),(.171,.12))): return o+sum(np.roll(o[:,::-1],int(d*R),0)*g for d,g in ds)
def cuerda2(m,d=.5): return cuerda(m,d,5)
def jaja(son,b,n,paso=.13): return suma(*[(i*paso,son(b+5-i*.8,.085,m2=b+3-i*.8)*(1-i/n*.5)) for i in range(n)])
penta=[0,2,4,7,9]
brindis=lambda: lejos(suma((0,metal(.5,93)),(.03,metal(.45,97)*.8),(.05,palo(.7))),.25,.7)
jarra=lambda: lejos(suma((0,tambor(120,.25,.9)),(.01,palo(1.))),.3,.6)
monedas=lambda: lejos(suma(*[(i*.07+rng.uniform(0,.03),metal(.25,100+int(rng.integers(0,9)))*rng.uniform(.4,1)) for i in range(5)]),.25,.5)
puerta=lambda: lejos(suma((0,cruje(1.2,28,60)),(1.25,tambor(75,.4,.8))),.3,.8)
o=np.zeros((N,2))
if Q=='A':     # los parroquianos hablan como en un videojuego viejo
    hogar(o,.7); v=np.zeros((N,2)); habla(v,lambda m,d,m2:blip(m,d,.5,m2),[(45,-.7),(50,.5),(57,-.2),(48,.8),(62,.1)],penta,.3); o+=eco(suaviza(v,1500))*.75
    S=[(brindis,.45),(lambda:lejos(jaja(lambda m,d,m2:blip(m,d,.5,m2),62,5),.3,.6),.22),(jarra,.5),(monedas,.28),(lambda:lejos(suma(*[(i*.09,blip(m,.08)) for i,m in enumerate((62,66,69,74))]),.3,.6),.2),(puerta,.38),(lambda:lejos(jaja(lambda m,d,m2:blip(m,d,.5,m2),52,4,.16),.3,.6),.22),(brindis,.4)]
elif Q=='B':   # murmullo redondo y musical, con la gente como si tarareara
    hogar(o,.8); v=np.zeros((N,2)); habla(v,mmm,[(45,-.8),(50,.6),(53,-.3),(57,.3),(48,.8),(60,-.6),(43,0)],[0,2,3,5,7],.32,(.12,.26),(.7,2.8)); o+=eco(suaviza(v,900),((.05,.5),(.11,.35),(.23,.2)))*.8
    S=[(brindis,.42),(jarra,.48),(lambda:lejos(jaja(mmm,58,5,.15),.4,.8),.26),(monedas,.26),(lambda:lejos(suma(*[(t,cuerda2(m)) for t,m in ((0,62),(.18,66),(.36,69),(.72,67))]),.4,.9),.26),(puerta,.36),(jarra,.42),(brindis,.36)]
else:          # sin voces: el hogar, la vajilla y alguien que prueba el laúd en un rincón
    hogar(o,.55)
    for t in np.sort(rng.uniform(0,LARGO,16)): pone(o,metal(.3,int(rng.integers(88,101))),t,rng.uniform(.05,.16),rng.uniform(-.8,.8))
    for t in np.sort(rng.uniform(0,LARGO,12)): pone(o,tambor(rng.uniform(100,150),.2,.8),t,rng.uniform(.08,.22),rng.uniform(-.8,.8))
    v=np.zeros((N,2))
    for t0,l in ((1.5,((0,50),(.35,57),(.7,62),(1.05,66),(1.75,64),(2.1,62))),(8.6,((0,55),(.35,59),(.7,62),(1.4,64),(1.75,62))),(15.2,((0,48),(.35,55),(.7,60),(1.05,64),(1.75,62),(2.1,60))),(20.4,((0,50),(.35,57),(.7,62),(1.4,57)))):
        for t,m in l: pone(v,cuerda(m,1.6,1.8),t0+t,.3,.45)
    o+=eco(suaviza(v,2200))*.7
    S=[(brindis,.45),(jarra,.5),(monedas,.3),(puerta,.42),(lambda:lejos(cruje(.7,46,85),.3,.6),.36),(jarra,.45),(lambda:lejos(suma((0,palo(1.2)),*[(.08+i*.05,palo(.5)) for i in range(5)]),.25,.6),.42),(brindis,.4)]
o*=.05/np.sqrt((o**2).mean()); o=np.tanh(o*1.5)/1.5; print(Q,'pico',round(np.abs(o).max(),2),'empalme',round(float(np.abs(o[0]-o[-1]).max()),4))
t=1.6
for g,v in S: x=g(); pone(o,x/np.abs(x).max()*v*.42,t,1.,rng.uniform(-.6,.6)); t+=2.85
o*=.9/max(.9,np.abs(o*2.4).max())*2.4; z=int(.8*R); o[:z]*=np.linspace(0,1,z)[:,None]; o[-z:]*=np.linspace(1,0,z)[:,None]
nom={'A':'Taberna digital 1 - videojuego','B':'Taberna digital 2 - murmullo suave','C':'Taberna digital 3 - sin voces'}[Q]
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(R),'-ac','2','-i','-','-b:a','160k',nom+'.mp3'],input=(np.clip(o,-1,1)*32767).astype('<i2').tobytes(),check=True)
