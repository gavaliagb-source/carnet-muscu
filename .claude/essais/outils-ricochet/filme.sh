export NODE_PATH=$(npm root -g); rm -rf /tmp/z/f2*; timeout 200 node /tmp/r3.js 390 800 ${2:-5} /tmp/z/f2 film 2>&1 | tail -2 | cut -c1-300; cd /tmp/z;  ffmpeg -v error -y -i f2-v/*.webm -itsoffset $(python3 -c "print(float(open(\"f2-dec.txt\").read())-.29)") -i f2-son.webm -map 0:v -map 1:a -ss 6 -t 33 -c:v libx264 -crf 30 -pix_fmt yuv420p -c:a aac -b:a 112k /home/claude/gem/v$1.mp4; ls -l /home/claude/gem/v$1.mp4; python3 - $1 <<'P'
import subprocess,numpy as np,sys
v=sys.argv[1]
r=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'/home/claude/gem/v{v}.mp4','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,'f4')
e=[20*np.log10(np.sqrt(np.mean(r[i:i+4800]**2))+1e-6) for i in range(0,len(r)-4800,4800)]
print(v,'pic',abs(r).max(),' '.join(f'{x:.0f}' for x in e))
F=abs(np.fft.rfft(r))**2;f=np.fft.rfftfreq(len(r),1/16000);T=F.sum()
print([round(float(F[(f>=a)&(f<b)].sum()/T),3) for a,b in((20,60),(60,150),(150,500),(500,1500),(1500,4000),(4000,8000))])
P
