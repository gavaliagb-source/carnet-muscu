"""Méditations guidées : refait le rythme des pauses (12.262.0, demande du propriétaire : « les pauses gâchent la méditation »).

Avant : build_audio.py étirait TOUS les silences de la voix (virgules et fins de phrase comprises) pour arriver pile à 3, 5 ou
10 minutes : 2 secondes de vide après chaque bout de phrase. Maintenant :
  - virgule, fin de phrase : le silence que la voix a fait d'elle-même (1,2 s au plus) ;
  - « … » du texte (texts.py) : une pause de respiration de 3,5 s, 4,5 s en fin de paragraphe ;
  - la séance dure ce qu'elle dure (les vraies durées sont dans MED_GUIDED d'index.html, champ s).

Pour savoir où tombent les « … », chaque morceau de parole a été transcrit (Whisper small, sherpa-onnx, modèle pris sur GitHub)
et les transcriptions sont gardées dans scripts/med/asr/<langue>_<id>.json : ce script n'a donc besoin d'aucun modèle.

Usage (une seule fois, à partir des fichiers de la 12.239.0, dont les silences sont des zéros purs) :
  python3 scripts/med/repace.py <dossier des mp3 d'avant> <dossier de sortie>
Ce script ne sait pas relire ses propres fichiers. Avec de nouveaux WAV, appliquer la même règle dans build_audio.py.
"""
import numpy as np, subprocess, sys, os, json, re, unicodedata, difflib
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); import texts
SR=24000; INLINE, PARA, CAP = 3.5, 4.5, 1.2; LEAD, TAIL, PAD = 0.6, 4.0, 0.12
IDS=['souffle','scan','apres','avant','stress','sommeil','reveil','gratitude']
def load(f):
    p=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True); assert p.returncode==0, f
    return np.frombuffer(p.stdout,np.float32).copy()
def mp3(y,path):
    os.makedirs(os.path.dirname(path),exist_ok=True)
    p=subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','6','-ac','1',path],input=(np.clip(y,-1,1)*32767).astype(np.int16).tobytes()); assert p.returncode==0
def runs_of(x, minsil=1.0, thr=2e-4):
    """morceaux de parole du fichier d'avant : tout ce qui n'est pas un long silence à zéro"""
    n=int(SR*0.02); m=len(x)//n; q=np.sqrt((x[:m*n].reshape(m,n)**2).mean(1))>thr; runs=[]; i=0
    while i<m:
        if q[i]:
            j=i
            while j<m and q[j]: j+=1
            runs.append([i*n,j*n]); i=j
        else: i+=1
    out=[runs[0]]
    for a,b in runs[1:]:
        if (a-out[-1][1])/SR<minsil: out[-1][1]=b
        else: out.append([a,b])
    return out
def nrm(w): return re.sub(r"[^a-z0-9]","",unicodedata.normalize('NFD',w.lower()).encode('ascii','ignore').decode())
def chunks(t):
    """bouts du texte coupés à chaque ponctuation, et ce qui suit chacun : ',' virgule, '.' fin de phrase, 'M' pause voulue (…) ; p = fin de paragraphe"""
    out=[]
    for p in [p.strip() for p in t.split('\n\n') if p.strip()]:
        cur=''
        for tk in re.findall(r"[^.?!,;:…]+|[.?!,;:…]", p):
            if re.fullmatch(r"[.?!,;:…]", tk):
                if nrm(cur): out.append(dict(t=nrm(cur), b='M' if tk=='…' else (',' if tk in ',;:' else '.'), p=False)); cur=''
                elif tk=='…' and out: out[-1]['b']='M'
            else: cur+=tk
        if nrm(cur): out.append(dict(t=nrm(cur), b='.', p=False))
        out[-1]['p']=True
    return out
NUM={'fr':'zero un deux trois quatre cinq six sept huit neuf dix'.split(),'en':'zero one two three four five six seven eight nine ten'.split()}
def gap_kinds(text, segs, lang='fr'):
    """pour chaque silence entre deux morceaux, ce que le texte a à cet endroit. Chaque morceau transcrit est posé sur une suite
    de bouts du texte (programmation dynamique, ressemblance lettre à lettre) ; un morceau sans texte (souffle) ne prend rien."""
    C=chunks(text); S=[nrm(re.sub(r'\d+', lambda m: NUM[lang][int(m.group())] if int(m.group())<=10 else m.group(), x)) for x in segs]; I=len(S); J=len(C); K=7; INF=1e9
    cum=['']
    sim=lambda a,b: difflib.SequenceMatcher(None,a,b,autojunk=False).ratio() if a and b else 0.0
    cost=np.full((I+1,J+1),INF); back=np.zeros((I+1,J+1),int); cost[0,0]=0
    for i in range(1,I+1):
        for j in range(0,J+1):
            best=cost[i-1,j]+0.75; bk=j                                  # morceau sans texte
            for k in range(max(0,j-K),j):
                if cost[i-1,k]>=INF: continue
                c=cost[i-1,k]+(1-sim(S[i-1],''.join(x['t'] for x in C[k:j])))+0.02*(j-k-1)+(0.15 if C[j-1]['b']==',' and i<I else 0)
                if c<best: best=c; bk=k
            cost[i,j]=best; back[i,j]=bk
    ends=[]; j=J
    for i in range(I,0,-1): ends.append(j); j=back[i,j]
    ends=ends[::-1]; starts=[0]+ends[:-1]; kinds=[]
    for i in range(I-1):
        e=ends[i]; k=C[e-1]['b']+('P' if C[e-1]['p'] else '') if e>0 else '.'
        if ends[i]==starts[i] and i>0: kinds[i-1]='.'                    # souffle : la pause se met après lui
        kinds.append(k)
    good=float(np.mean([sim(S[i],''.join(x['t'] for x in C[starts[i]:ends[i]])) for i in range(I)]))
    return kinds, good, sum(x['b']=='M' for x in C[:-1])
def plan(src, mid, lang):
    m=[x for x in texts.M if x['id']==mid][0]; segs=json.load(open(f'{HERE}/asr/{lang}_{mid}.json',encoding='utf8'))
    x=load(f'{src}/{lang}/g_{mid}.mp3'); r=runs_of(x); assert len(r)==len(segs), (mid,lang,len(r),len(segs))
    kinds,ratio,nM=gap_kinds(m[lang],segs,lang)
    g=np.array([(r[i+1][0]-r[i][1])/SR for i in range(len(r)-1)]); assert g.min()>=1.0, 'fichier déjà refait ?'
    w=g/(g.min()/0.5)                                # silences d'origine : build_audio.py les avait tous multipliés par le même nombre
    tot=np.array([max(min(wi,6.0),PARA if k.endswith('P') else INLINE) if k[0]=='M' else min(wi,CAP) for k,wi in zip(kinds,w)])
    return x,r,tot,kinds,segs,ratio,nM
def build(src, mid, lang):
    x,r,tot,kinds,segs,ratio,nM=plan(src,mid,lang); y=[np.zeros(int(SR*LEAD),np.float32)]
    for i,(a,b) in enumerate(r):
        y.append(x[a:b])
        if i<len(tot): y.append(np.zeros(int(SR*max(0.05,tot[i]-2*PAD)),np.float32))
    y.append(np.zeros(int(SR*TAIL),np.float32)); y=np.concatenate(y); isM=np.array([k[0]=='M' for k in kinds])
    return y,dict(sec=round(len(y)/SR,1),parole=round(sum(b-a for a,b in r)/SR),reconnu=round(ratio*100),pauses_texte=nM,pauses_posees=int(isM.sum()),autres=int((~isM).sum()),autre_moy=round(float(tot[~isM].mean()),2),autre_max=round(float(tot[~isM].max()),2))
if __name__=='__main__':
    src,out=sys.argv[1],sys.argv[2]; rep={}
    for lang in ('fr','en'):
        for mid in IDS:
            y,info=build(src,mid,lang); mp3(y,f'{out}/{lang}/g_{mid}.mp3'); rep[f'{lang}/g_{mid}']=info; print(lang,mid,info)
    print('MED_GUIDED s :', {mid:[round(rep[f'fr/g_{mid}']['sec']),round(rep[f'en/g_{mid}']['sec'])] for mid in IDS})
