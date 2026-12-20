import wave, numpy as np, subprocess, os, sys, json
SR=24000; OUT='/home/claude/carnet-muscu/assets/meditation'
IDS=[('souffle',5),('scan',10),('apres',5),('avant',3),('stress',5),('sommeil',10),('reveil',5),('gratitude',5)]
KEYS=['intro','inspire','retiens','expire','inspire_court','retiens_court','expire_court','scan_tete','scan_epaules','scan_dos','scan_jambes','focus_avant','recup_apres','pensee','fin']
HOP=int(SR*0.02)
def load(f):
    w=wave.open(f); assert w.getframerate()==SR and w.getnchannels()==1
    return np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
def frames(x):
    e=np.array([np.sqrt((x[i:i+HOP]**2).mean()) for i in range(0,len(x)-HOP,HOP)])
    return e, e<max(e.max()*0.02,1e-4)
def speech_runs(x, minsil):
    """morceaux de parole (debut, fin en echantillons), separes par des silences d'au moins minsil s"""
    e,sil=frames(x); runs=[]; s=None; n=len(sil); i=0; out=[]; cur=None; gap=0
    for i,v in enumerate(sil):
        if not v:
            if cur is None: cur=[i,i+1]
            else:
                if gap*0.02>=minsil: out.append(cur); cur=[i,i+1]
                else: cur[1]=i+1
            gap=0
        else: gap+=1
    if cur: out.append(cur)
    return [(a*HOP,b*HOP) for a,b in out], e, sil
def norm(x, e, sil, target=0.075):
    r=np.sqrt((e[~sil]**2).mean()); g=target/r; y=x*g; pk=np.abs(y).max()
    if pk>0.97: y=np.tanh(y/0.97*1.2)/np.tanh(1.2)*0.97 if pk>1.3 else y*(0.97/pk)
    return y
def fade(seg, ms=12):
    n=min(int(SR*ms/1000), len(seg)//2); seg=seg.copy()
    if n>0: r=np.linspace(0,1,n); seg[:n]*=r; seg[-n:]*=r[::-1]
    return seg
def mp3(y, path, q='6'):
    os.makedirs(os.path.dirname(path),exist_ok=True)
    p=subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a',q,'-ac','1',path],input=(np.clip(y,-1,1)*32767).astype(np.int16).tobytes())
    assert p.returncode==0
PAD=int(SR*0.12)
rep={}
for lang in ('fr','en'):
    # meditations guidees : silences allonges jusqu'a la duree prevue
    for n,(mid,mins) in enumerate(IDS,1):
        x=load(f'raw/{n}-{lang}.wav'); runs,e,sil=speech_runs(x,0.45); x=norm(x,e,sil)
        segs=[fade(x[max(0,a-PAD):min(len(x),b+PAD)]) for a,b in runs]
        gaps=np.array([(runs[i+1][0]-runs[i][1])/SR for i in range(len(runs)-1)])
        T=mins*60; lead=0.6; tail=4.0; sp=sum(len(s) for s in segs)/SR
        room=T-lead-tail-sp; w=np.maximum(gaps,0.5); g=w*room/w.sum()
        y=[np.zeros(int(SR*lead),np.float32)]
        for i,s in enumerate(segs):
            y.append(s)
            if i<len(g): y.append(np.zeros(max(0,int(SR*g[i])-0),np.float32))
        y.append(np.zeros(int(SR*tail),np.float32)); y=np.concatenate(y)
        path=f'{OUT}/{lang}/g_{mid}.mp3'; mp3(y,path)
        rep[f'{lang}/g_{mid}']=dict(sec=round(len(y)/SR,1),parole=round(sp),pauses=len(g),pause_moy=round(float(g.mean()),1),pause_min=round(float(g.min()),1),pause_max=round(float(g.max()),1),ko=os.path.getsize(path)//1024)
    # petites phrases : 15 clips
    x=load(f'raw/phr-{lang}.wav'); runs,e,sil=speech_runs(x,0.2); x=norm(x,e,sil)
    gaps=[(runs[i+1][0]-runs[i][1],i) for i in range(len(runs)-1)]
    cut=sorted(i for _,i in sorted(gaps,reverse=True)[:14]); b=[0]+[i+1 for i in cut]; en=[i for i in cut]+[len(runs)-1]
    assert len(b)==15
    for k,i0,i1 in zip(KEYS,b,en):
        seg=fade(x[max(0,runs[i0][0]-int(SR*.06)):runs[i1][1]+int(SR*.15)],20); path=f'{OUT}/{lang}/{k}.mp3'; mp3(seg,path,'5')
        rep[f'{lang}/{k}']=dict(sec=round(len(seg)/SR,1),ko=os.path.getsize(path)//1024)
for k,v in rep.items(): print(k,v)
print('total Ko', sum(v['ko'] for v in rep.values()))
