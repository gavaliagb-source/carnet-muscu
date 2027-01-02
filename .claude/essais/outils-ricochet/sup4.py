import subprocess,glob,json,numpy as np,sys
V=json.load(open('/tmp/sup.json')); out=[]
for i in range(len(V)):
    v=sorted(glob.glob(f'/tmp/z/su{i}/*.webm'))[-1]; a=f'/tmp/z/su{i}.webm'
    dv=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',v],capture_output=True,text=True).stdout)
    r=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',v,'-vf','fps=25,scale=1:1','-pix_fmt','rgb24','-f','rawvideo','-'],capture_output=True).stdout,'u1').reshape(-1,3).astype(int)
    m=[k for k in range(len(r)) if r[k][0]>200 and r[k][1]<60 and r[k][2]>200][-1]/25
    la=len(subprocess.run(['ffmpeg','-v','error','-i',a,'-ac','1','-ar','8000','-f','u8','-'],capture_output=True).stdout)/8000
    off=float(open(f'/tmp/z/su{i}.off').read()) if glob.glob(f'/tmp/z/su{i}.off') else None
    # fin du son = fin de la page, environ : son aligné par la fin
    au=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',a,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,'f4'); q=np.fft.rfftfreq(320,1/16000); E=[abs(np.fft.rfft(au[j:j+320]))[(q>6400)&(q<6600)].sum() for j in range(0,len(au)-320,160)]; bip=next(j for j,e in enumerate(E) if e>.5*max(E))*.01
    m0=[k for k in range(len(r)) if r[k][0]>200 and r[k][1]<60 and r[k][2]>200][0]/25; ta=m0-bip; out.append((v,a,ta,m,dv)); print(i,'video',dv,'son',la,'depart son',round(ta,2),'marque',m)
L='ABCD'; N=[]
for i,(v,a,ta,m,dv) in enumerate(out):
    o=f'/tmp/z/so{i}.mp4'; subprocess.run(['ffmpeg','-v','error','-y','-ss',str(m+.35),'-i',v,'-ss',str(m+.35-ta),'-i',a,'-vf',f"fps=25,drawtext=text='{L[i]}':fontsize=54:fontcolor=white:borderw=4:x=10:y=120",'-map','0:v','-map','1:a','-c:v','libx264','-crf','28','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-ar','44100','-shortest',o]); N.append(o)
open('/tmp/z/l.txt','w').write(''.join(f"file '{n}'\n" for n in N)); subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','/tmp/z/l.txt','-c','copy','/home/claude/gem/sup.mp4'])
