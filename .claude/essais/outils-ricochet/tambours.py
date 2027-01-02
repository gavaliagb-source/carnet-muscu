import subprocess,numpy as np,sys
sr=44100; B='/home/claude/cc0/gse/package/public/sounds/'
def L(f,ch=2): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,ch).copy()
def smp(n,r=1,d=1.):
    a=L(B+n+'.mp3',1)[:,0]; i=np.argmax(abs(a)>.1*abs(a).max()); a=a[i:]; n2=int(min(len(a)/r,d*sr)); x=np.interp(np.arange(n2)*r,np.arange(len(a)),a); x/=abs(x).max(); return x*np.exp(-np.arange(n2)/sr*3.5/d)
src,out,T,mode=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4]); A=L(src); g=int(.3*sr); N=int(round(T*sr)); A=A[g:g+N]; N=len(A)
bpm=160; b=60/bpm*sr
# phase du temps
m=A.mean(1); h=256; e=np.array([np.sqrt((m[i:i+1024]**2).mean()) for i in range(0,N-1024,h)]); on=np.maximum(0,np.diff(np.log(e+1e-3))); t=np.arange(len(on))*h
ph=max(np.arange(0,b,h/2),key=lambda p:np.interp(np.arange(p,N-2048,b),t,on).sum()+.5*np.interp(np.arange(p,N-2048,b*4),t,on).sum())
bars=[max(np.arange(4),key=lambda k:np.interp(np.arange(ph+k*b,N-2048,4*b),t,on).sum())][0]; p0=ph+bars*b
# départ au passage le plus fort
E=[np.sqrt((A[int(p0+i*4*b):int(p0+(i+1)*4*b)]**2).mean()) if p0+(i+1)*4*b<N else 0 for i in range(32)]; d=max(range(0,32),key=lambda i:sum(E[(i+k)%32] for k in range(6))); print('phase',ph/sr,'mesure',bars,'départ mesure',d)
A=np.roll(A,-int(p0+d*4*b),axis=0)
# niveau égalisé, passages calmes relevés
w=int(4*b); G=np.array([np.sqrt((A[i*w:(i+1)*w]**2).mean()) for i in range(N//w)]); G=np.clip(G.max()/G,1,1.7); A*=np.interp(np.arange(N),(np.arange(len(G))+.5)*w,G)[:,None]
M=np.zeros((N,2)); gr=smp('opengameart/drum-3',.62,.6); gs=smp('opengameart/ground_slam-2',.8,.5); ha=smp('opengameart/drum-2',.9,.25); cl=smp('opengameart/clang-2',1.5,.35); ta=smp('freesound/tambourine-2',1.1,.12)
def put(x,pos,v,pan=0):
    i=int(pos)%N; n=len(x); idx=(i+np.arange(n))%N; M[idx,0]+=x*v*(1-pan*.5); M[idx,1]+=x*v*(1+pan*.5)
for q in range(int(round(N/(4*b)))):
    o=q*4*b
    for s,v in((0,1),(1.5,.7),(2.5,.85),(3,.6)): put(gr,o+s*b,v*.55); put(gs,o+s*b,v*.22)
    for s in(1,3): put(ha,o+s*b,.3,.3); put(cl,o+s*b,.1,-.3)
    for s in np.arange(0,4,.5): put(ta,o+s*b,.1 if s%1 else .05,.4)
    if mode>1:
        for s in np.arange(0,4,.25): put(ha,o+s*b,.2 if s%1==0 else .12,-.4+.2*(s%4))
    if q%4==3:
        for k in range(4): put(gr,o+(3+k*.25)*b,.35+.1*k)
r=np.sqrt((A**2).mean()); A=A/r*.13; M=M/np.sqrt((M**2).mean())*(.075 if mode==1 else .1)
X=np.tanh((A+M)*1.35)/1.35; X=np.concatenate([X[-g:],X,X[:g]])
# présence : un peu plus d'attaque
subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(sr),'-i','-','-af','equalizer=f=250:t=q:w=1:g=-2,treble=g=3:f=3000','-b:a','112k',out],stdin=subprocess.PIPE).communicate(X.astype(np.float32).tobytes()); print(N/sr,out)
