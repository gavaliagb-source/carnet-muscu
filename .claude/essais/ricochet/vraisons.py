import subprocess,numpy as np,json
B='/home/claude/cc0/gse/package/public/sounds/'; sr=44100
def lit(n):
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',B+n+'.mp3','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy(); assert len(a),n
    p=np.abs(a).max(); i=int(np.argmax(np.abs(a)>p*.06)); return a[max(0,i-40):]/p
def cl(n,g=1,r=1,t=0,d=.6,q=.12):  # fichier, force, vitesse, départ, durée, fondu
    a=lit(n); 
    if r!=1: a=np.interp(np.arange(0,len(a)-1,r),np.arange(len(a)),a)
    a=a[:int(d*sr)]; k=min(len(a),int(q*sr)); a=a.copy(); a[-k:]*=np.linspace(1,0,k)**1.5; return np.r_[np.zeros(int(t*sr)),a*g]
I='impact-sounds/impact'; O='opengameart/'; S='sci-fi-sounds/'; RP='rpg-audio/'
def j(l): return [l(i) for i in range(5)]
D={
'choc-poil':j(lambda i:[cl(I+f'Punch_medium_00{i}',1,d=.35),cl(I+f'Soft_heavy_00{i}',.6,d=.3)]),
'choc-bois':j(lambda i:[cl(I+f'Wood_heavy_00{i}',1,d=.4),cl(I+f'Punch_medium_00{i}',.45,d=.25)]),
'choc-pierre':j(lambda i:[cl(I+f'Soft_heavy_00{i}',.9,1.1,d=.35),cl(I+f'Mining_00{i}',.5,.8,d=.35),cl('impact-sounds/footstep_concrete_00%d'%i,.6,.9,d=.25)]),
'choc-metal':j(lambda i:[cl(I+f'Plate_heavy_00{i}',.9,d=.6),cl(I+f'Punch_medium_00{i}',.5,d=.25)]),
'choc-glace':j(lambda i:[cl(I+f'Glass_medium_00{i}',.8,d=.45),cl(I+f'Punch_medium_00{i}',.55,d=.25)]),
'mur-n':j(lambda i:[cl(I+f'Soft_medium_00{i}',1,d=.25),cl('impact-sounds/footstep_concrete_00%d'%i,.5,d=.2)]),
'mur-g':j(lambda i:[cl('impact-sounds/footstep_snow_00%d'%i,.8,1.2,d=.22),cl(I+f'Glass_light_00{i}',.4,d=.25)]),
'mur-f':j(lambda i:[cl(I+f'Metal_light_00{i}',.8,.85,d=.35),cl(I+f'Soft_medium_00{i}',.6,d=.2)]),
'mur-o':j(lambda i:[cl(I+f'Glass_light_00{i}',.7,.8,d=.35),cl(I+f'Soft_medium_00{i}',.6,d=.2)]),
'mur-c':j(lambda i:[cl(I+f'Plate_light_00{i}',.7,d=.3),cl(I+f'Soft_medium_00{i}',.6,d=.2)]),
'crit':j(lambda i:[cl(I+f'Punch_heavy_00{i}',1,d=.5),cl(I+f'Bell_heavy_00{i}',.5,1.5,d=.7,q=.4),cl(I+f'Glass_light_00{i}',.35,d=.3)])[:3],
'lance':[[cl(O+f'whoosh-{i}',1,1,d=.4),cl(RP+'cloth%d'%i,.4,d=.25)] for i in (1,2,3)],
'ressort':[[cl(O+f'spring-{i}',1,1,d=.5),cl(I+f'Soft_medium_00{i}',.5,d=.2)] for i in (1,2,3)],
'frein':[[cl(RP+'cloth%d'%i,1,.8,d=.35),cl(RP+'dropLeather',.5,d=.3,t=.1)] for i in (1,3)],
'rate':[[cl(O+f'whoosh-{i}',1,.7,d=.55)] for i in (2,4)],'saut':[[cl(O+f'whoosh-{i}',1,1.1,d=.35)] for i in (4,5)],
'bombe':j(lambda i:[cl(S+f'explosionCrunch_00{i}',1,1.05,d=.85,q=.4),cl(O+f'ground_slam-{i+1}',.7,d=.5)]),
'canon':[[cl(S+f'lowFrequency_explosion_00{i}',1,1,d=1.3,q=.7),cl(S+f'explosionCrunch_00{i+2}',.9,.8,d=1,q=.5)] for i in (0,1)],
'final':[[cl(S+'lowFrequency_explosion_000',1,.85,d=1.5,q=.8),cl(S+'explosionCrunch_001',.8,.7,d=1.2,q=.6),cl(I+'Bell_heavy_002',.4,.8,t=.05,d=1.3,q=.9)]],
'rupture':[[cl(I+f'Glass_heavy_00{i}',.8,.9,d=.6,q=.3),cl(I+f'Punch_heavy_00{i}',.8,d=.4)] for i in (0,2,4)],'brise':[[cl(I+f'Glass_heavy_00{i}',1,d=.7,q=.3)] for i in (1,3)],
'enclume':[[cl(I+f'Metal_heavy_00{i}',.8,.85,d=1,q=.6),cl(O+f'ground_slam-{i+1}',1,d=.5)] for i in (0,1,3)],'tambour':[[cl(O+f'drum-{i}',1,d=.55,q=.25)] for i in (1,2,3)],
'fleche':[[cl(O+f'whoosh-{i}',.7,1.5,d=.15),cl(I+f'Plank_medium_00{i}',.8,1.2,t=.07,d=.25)] for i in (1,2,3)],
'fiole':[[cl(I+f'Glass_light_00{i}',.9,d=.35),cl(O+f'bubbles-{i}',.8,1,t=.08,d=.6,q=.3)] for i in (1,2)],'poison':[[cl(O+f'bubbles-{i}',1,1.1,d=.6,q=.3)] for i in (3,4)],
'racine':[[cl(O+f'twig_snap-{i}',.9,d=.4),cl(O+f'leaves-{i}',.7,d=.6,q=.3)] for i in (1,2)],'gel':[[cl(O+f'ice-{i}',1,d=.8,q=.4),cl(I+f'Glass_light_00{i}',.4,d=.3)] for i in (1,3,4)],
'or':[[cl(RP+'handleCoins',1,d=.5,q=.25)],[cl(RP+'handleCoins2',1,d=.5,q=.25)]],'horloge':[[cl(O+f'clock_tick-{k}',1,1,t=i*.11,d=.1,q=.03) for i,k in enumerate((1,2,1,2))]],
'alerte':[[cl(O+'drum-3',1,.8,d=.3),cl(O+'drum-3',.9,.8,t=.18,d=.4,q=.2)]],'mal':[[cl(I+f'Punch_heavy_00{i}',1,.85,d=.45),cl(O+f'ground_slam-{i+1}',.8,.9,d=.5)] for i in (1,2)],
'bloque':[[cl(RP+'metalLatch',1,d=.3)]],'bouclier':[[cl(I+f'Plate_heavy_00{i}',1,.8,d=.8,q=.4)] for i in (1,3)],'grogne':[[cl(O+f'roar-{i}',1,r,d=.75,q=.35)] for i,r in ((1,1.1),(2,1.1),(3,1.1),(4,1.1))],
'boss':[[cl(O+'roar-1',1,.75,d=1.7,q=.8),cl(O+'drum-3',.8,.7,d=.5),cl(O+'drum-3',.8,.7,t=.35,d=.5),cl(O+'ground_slam-2',1,.7,t=.7,d=.7)]],
'pose':[[cl(RP+f'bookPlace{i}',1,d=.3)] for i in (1,2,3)],'retire':[[cl(RP+'cloth2',1,d=.25)]],'clic':[[cl(I+f'Wood_light_00{i}',1,1.15,d=.12,q=.05)] for i in (0,2,3)],
'peau':[[cl(O+'drum-3',1,.8,d=.6,q=.3)]],'slam':[[cl(O+f'ground_slam-{i}',1,.85,d=.6,q=.3),cl(S+'lowFrequency_explosion_001',.6,1.1,d=.9,q=.6)] for i in (1,4)]}
out=[np.zeros(int(.1*sr)),np.r_[np.full(30,.95),np.zeros(int(.15*sr)-30)]]; t=.25; T={}
for n,V in D.items():
    T[n]=[]
    for L in V:
        x=np.zeros(max(map(len,L))); 
        for l in L: x[:len(l)]+=l
        F=np.fft.rfft(x); h=np.fft.rfftfreq(len(x),1/sr); e=np.interp(np.log10(h+1),np.log10([1,60,170,400,1200,2500,5000,9000,22051]),[.12,.3,.75,1,1.7,1.9,1.5,.9,.5] if n.startswith(('choc','mur','crit','mal','clic','bouclier','rupture')) else [.2,.5,.9,1,1.1,1.1,.9,.6,.4]); x=np.fft.irfft(F*e,len(x)); x*=.89/np.abs(x).max(); w=int(.05*sr); rms=np.sqrt(np.convolve(x**2,np.ones(w)/w,'valid').max()); f=np.abs(np.fft.rfft(x))**2; cen=(f*np.fft.rfftfreq(len(x),1/sr)).sum()/f.sum(); pk=np.argmax(np.abs(x))/sr
        T[n].append([round(t,4),round(len(x)/sr,3),round(float(rms),3)]); out+=[x,np.zeros(int(.06*sr))]; t+=len(x)/sr+.06*sr//1/sr
        if V.index(L)==0 if False else True: print(n,f'{len(x)/sr:.2f}s rms {rms:.2f} centre {cen:.0f} pic {pk:.3f}')
    
y=np.concatenate(out).astype(np.float32); pos=0
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(sr),'-i','-','-b:a','112k','/home/claude/ric2/son/bruits.mp3'],input=y.tobytes())
open('/home/claude/ric2/bruits.js','w').write('/* vrais sons enregistrés (domaine public, CC0 : Kenney, OpenGameArt), découpés dans son/bruits.mp3 : [début, durée, force]. Fabriqué par vraisons.py. */\nconst BRUITS = '+json.dumps(T,separators=(',',':'))+';\n'); print(len(y)/sr)
