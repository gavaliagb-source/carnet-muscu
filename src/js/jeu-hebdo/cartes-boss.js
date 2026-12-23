/* ===================== 12.292.0 : cartes gravées des boss du mois =====================
   Une carte par boss (numéro = mois, 0 à 11), gagnée en battant l'épreuve de ce mois (S.bossLog, mbWon). Trois encres : noir, papier et la couleur du boss.
   Images fixes : assets/cartes/c<n>.webp (mur, sans texte : le nom est écrit par-dessus) et ban/bn-mb<n>.webp (même gravure sur fond noir, bannière de profil).
   Carte animée : le dessin boss/bc<n>.webp est gravé en direct par un shader WebGL (bcFs), à 8 images par seconde comme un dessin fait à la main ; sans WebGL, ou si l'appareil
   demande moins d'animations, l'image fixe suffit. */
const BC_DEF = [ /* encre, [ombre, lumière, seuil de couleur] mesurés sur le dessin, [ailes, ondulation, souffle] */
  [[0.7, 0.31, 0.09], [0.131, 0.483, 0.2], [0, 0, 1]],
  [[0.31, 0.42, 0.15], [0.12, 0.462, 0.2], [0, 0.5, 0.5]],
  [[0.72, 0.47, 0.09], [0.132, 0.509, 0.2], [0, 0, 1]],
  [[0.13, 0.31, 0.6], [0.214, 0.662, 0.287], [0, 1, 0.3]],
  [[0.36, 0.45, 0.47], [0.14, 0.556, 0.2], [0, 0, 1]],
  [[0.78, 0.27, 0.08], [0.154, 0.429, 0.214], [1, 0.2, 0.2]],
  [[0.09, 0.42, 0.44], [0.155, 0.504, 0.2], [0, 1.6, 0.4]],
  [[0.8, 0.6, 0.08], [0.109, 0.526, 0.2], [0, 0.5, 0.5]],
  [[0.62, 0.12, 0.11], [0.114, 0.433, 0.204], [0, 0, 1.2]],
  [[0.15, 0.45, 0.31], [0.117, 0.428, 0.2], [0, 0.7, 0.4]],
  [[0.36, 0.2, 0.5], [0.106, 0.427, 0.333], [1, 0.3, 0.2]],
  [[0.69, 0.17, 0.09], [0.09, 0.337, 0.2], [1, 0.2, 0.2]]];
const bcFs = `#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec2 p;uniform sampler2D A,B;float h(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x*43.7);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 q){return n(q)*.55+n(q*2.1+3.)*.3+n(q*4.3+7.)*.15;}uniform float t,r,px,K;uniform vec2 m;uniform vec3 enc,lum,mv;
vec4 dr(vec2 u){vec2 c=clamp(u,.004,.996);return texture2D(A,c)*step(abs(u.x-.5),.5)*step(abs(u.y-.5),.5);}
float bo(float a,float w){return 1.-smoothstep(-w,w,a);}

float decor(vec2 P,float g,float q){
 vec2 s=(P-vec2(.5,.545))/(1.+.10*g);float A1=atan(s.y,s.x),L=length(s),w=1.6/px;
 if(K<.5){float a=A1+q*.05+g*1.2,R=.345+.026*smoothstep(-.35,.35,sin(a*15.));return bo(L-R,w)*(1.-bo(abs(L-.285)-.006,w))*(1.-step(.29,L)*bo(abs(L-.31)-.0,w));}
 if(K<1.5){float lu=bo(L-.335,w)*(1.-bo(length(s-vec2(.13,-.07))-.285,w)),e=P.y+.010*sin(P.x*26.+q*.8);return max(lu,step(.86,P.y)*step(P.y,1.08)*step(.5,fract(e*24.))*step(abs(P.x-.5),.40-.25*(P.y-.86)));}
 if(K<2.5){vec2 a=abs(s);float d=max(a.x,a.y),i=floor(d*15.),o=mod(i+floor(g*4.),4.);float tr=(o<.5?step(0.,s.x)*step(a.y,.032):o<1.5?step(0.,s.y)*step(a.x,.032):o<2.5?step(s.x,0.)*step(a.y,.032):step(s.y,0.)*step(a.x,.032));return bo(d-.4,w)*step(.42,fract(d*15.))*(1.-tr);}
 if(K<3.5){float a=mod(A1+1.571+q*.01,.8976)-.4488,R=.40*cos(.72)/cos(.72-abs(a)*1.05),f=step(0.,a);R=mix(.25,.42,1.-abs(a)/.4488);return bo(L-R,w)*max(f,step(.45,fract((s.x*.6+s.y)*34.)));}
 if(K<4.5){float x=P.x+.004*g*sin(q*9.),y1=.40+.62*abs(x-.30),y2=.30+.78*abs(x-.66),y=min(y1,y2)+.02*n(vec2(x*34.,1.)),de=P.y-y,cr=step(.0,de);float ha=step(.46,fract((P.y+(x-(y2<y1?.66:.30))*.9*sign(x-(y2<y1?.66:.30)))*21.));return cr*step(P.y,1.02)*max(ha,step((y2<y1?x-.66:x-.30),0.))*step(.06,de+.0);}
 if(K<5.5){float a=A1+q*.02+g*.5,ry=abs(fract(a*2.5465)-.5);return max(bo(L-.235,w),bo(ry-.17-.12*(.42-L),.02)*step(.262,L)*bo(L-.415,w));}
 if(K<6.5){vec2 z=vec2(P.x*6.5,(P.y+.012*sin(q*.7)-.05*g)*13.);float o=0.;for(int i=3;i>=0;i--){float ro=floor(z.y)+float(i)-0.;vec2 c=vec2(floor(z.x+mod(ro,2.)*.5)+.5-mod(ro,2.)*.5,ro+0.);float d=length((z-c)*vec2(1.,.5)-vec2(0.,.25));if(z.y<c.y+.5&&d<.56){o=step(.5,fract(d*5.36));}}return o*bo(L-.385,w);}
 if(K<7.5){float z=abs(fract(L*8.)-.5)-.25,a=A1*1.4324+z*.16*(.2+L)+q*.0,f=abs(fract(a)-.5)*L*.698;return max(bo(f-.030*(1.-L*1.6)*(1.+g)-.002,w)*step(.05,L)*bo(L-.46,w),bo(L-.17,w));}
 if(K<8.5){float y=P.y-.27,wi=.03+y*.62+.01*n(vec2(P.y*40.,2.)),v=step(0.,y)*bo(abs(s.x)-wi,w)*step(P.y,1.0);float co=abs(s.x+.03*sin(P.y*19.)+.02*n(vec2(P.y*23.,q)))-.010-.03*g;float fu=bo(length((P-vec2(.5,.215))*vec2(.75,1.))-.105-.03*n(vec2(A1*3.,q*.5)),w);return max(v*step(0.,co),fu*step(.45,fract(P.y*30.)));}
 if(K<9.5){float a=A1+q*.012+g*.8,R=.22+.17*abs(cos(a*4.)),R2=.14+.10*abs(sin(a*4.));return bo(L-R,w)*(1.-bo(abs(L-R*.84)-.006,w))*(1.-bo(abs(L-R2)-.006,w));}
 if(K<10.5){float d=abs(s.x)*1.05+abs(s.y)*.80;float ra=step(.5,fract(A1*7.639+q*.0));return max(bo(d-.26,w),step(.285,d)*bo(d-.40-.05*g,w)*ra);}
 return bo(L-.345,w);}
void main(){
 vec2 P=vec2(p.x,p.y*1.4);float aa=1.5/px,q=floor(t*8.),g=smoothstep(0.,.25,r)*(1.-smoothstep(.9,1.9,r));
 vec3 pap=vec3(.905,.865,.765)*(1.-.07*fb(p*vec2(260.,340.))-.05*fb(p*9.)),noir=vec3(.105,.09,.085),k=pap;
 vec2 wob=vec2(n(P*13.+q*7.),n(P*13.+q*3.+40.))-.5;float grain=smoothstep(.12,.42,fb(P*120.))*.93+.07;
 float cad=step(.062,P.x)*step(P.x,.938)*step(.062,P.y)*step(P.y,1.115),de=decor(P+wob*.004,g,q)*cad;
 vec2 u=(P-vec2(.065,.135))/.87;float T=floor(t*12.)/12.,f=sin(T*2.1);
 u=(u-.5)/(1.+.07*g)+.5;
 float ai=exp(-pow((u.x-.12)/.2,2.)-pow((u.y-.28)/.32,2.))+exp(-pow((u.x-.88)/.2,2.)-pow((u.y-.28)/.32,2.));
 u.y+=mv.x*ai*(.022*f+.03*g);u.x-=mv.x*(u.x-.5)*ai*(.03*f-.05*g);
 vec2 ce=u-vec2(.5,.45);float lo=length(ce);u+=mv.y*smoothstep(.12,.5,lo)*.014*vec2(sin(T*1.7+u.y*8.),cos(T*1.4+u.x*8.))*(1.+g);
 u.y+=mv.z*(1.-u.y)*.010*f;u.x+=mv.z*(1.-u.y)*.006*sin(T*1.05)+g*mv.z*.006*sin(q*4.);
 u+=wob*.006;
 vec4 d=dr(u);vec2 e=vec2(.004,0.);float al=(d.a+dr(u+e).a+dr(u-e).a+dr(u+e.yx).a+dr(u-e.yx).a)/5.,si=smoothstep(.46,.58,al);
 vec3 c=d.rgb/max(d.a,.01);float L=dot(c,vec3(.3,.55,.15)),lu=(dot(dr(u+e*2.).rgb,vec3(.33))+dot(dr(u-e*2.).rgb,vec3(.33))+dot(dr(u+e.yx*2.).rgb,vec3(.33))+dot(dr(u-e.yx*2.).rgb,vec3(.33)))*.25;
 float v=clamp((L-lum.x)/(lum.y-lum.x)*.78+(L-lu)*5.,0.,1.),mx=max(c.r,max(c.g,c.b)),sa=(mx-min(c.r,min(c.g,c.b)))*sqrt(mx),co=smoothstep(lum.z*.94,lum.z*1.12,sa)*si;
 float di=.55*sin(u.x*5.)+.35*sin(u.y*6.+1.),z1=(u.y+di*.12+u.x*.35)*74.,l1=abs(fract(z1)-.5)*2.,l2=abs(fract((u.x-di*.1-u.y*.5)*66.)-.5)*2.,w1=fwidth(z1)*1.6;
 float bl=smoothstep(1.-v*1.15-w1,1.-v*1.15+w1,l1)*step(.06,v)*max(step(.42,v),smoothstep(.35,.75,l2)),N=si*(1.-bl),halo=smoothstep(.015,.1,al)*(1.-si);
 k=mix(k,enc,de*grain*(1.-halo*.95));k=mix(k,pap,si);k=mix(k,noir,N*mix(1.,grain,.35));k=mix(k,enc,co*.95*(1.-bl*.45));
 vec2 bo2=K>10.5?vec2(.452,.432):vec2(.255,.715);
 if((K>10.5||abs(K-5.)<.5)&&r>.3&&r<2.4){vec2 G=bo2-P;float an=K>10.5?.36:.52,x=G.x*sqrt(1.-an*an)-G.y*an,y=G.x*an+G.y*sqrt(1.-an*an),av=smoothstep(.3,.75,r)*.55,fin=smoothstep(1.5,2.4,r),la=.012+x*.50;
  if(x>0.){float Q=floor(r*10.)*.37,ff=fb(vec2(x*7.-Q*9.,y/la*1.3+Q))+.6*(fb(vec2(x*17.-Q*15.,y*20.))-.5),D=(1.-abs(y)/la)*.9+ff-.62-smoothstep(av-.2,av,x)*1.2-fin*1.5;
   k=mix(k,noir,smoothstep(-.10,-.07,D)*(1.-fin)*cad);k=mix(k,enc,smoothstep(0.,.03,D)*cad);k=mix(k,pap,smoothstep(.30,.33,D)*cad);}}
 else if(g>0.){vec2 s=P-vec2(.5,.56);float a=atan(s.y,s.x),R=length(s),li=step(.66,n(vec2(a*26.,q*3.)))*smoothstep(.36,.37,R-.10*n(vec2(a*31.,q*5.))-.10*(1.-g));k=mix(k,noir,li*cad*(1.-si)*g);}
 k=mix(k,noir,smoothstep(1.115-aa,1.115+aa,P.y+(n(vec2(P.x*30.,2.))-.5)*.006)*step(P.y,1.345)*step(.055,P.x)*step(P.x,.945));
 vec2 b=min(P,vec2(1.,1.4)-P);float bd=min(b.x,b.y)+(n(P*40.)-.5)*.002,fi=smoothstep(.004+aa,.004,abs(bd-.040))+smoothstep(.0014+aa,.0014,abs(bd-.053));
 k=mix(k,pap,step(bd,.036));k=mix(k,noir,clamp(fi,0.,1.)*mix(grain,1.,.5));
 vec4 tx=texture2D(B,p+wob*.0012);k=mix(k,pap,tx.r*step(1.1,P.y)*mix(grain,1.,.55));k=mix(k,noir,tx.b);
 k*=1.+.10*(m.x*(p.x-.5)-m.y*(p.y-.5));
 vec2 cc=max(abs(P-vec2(.5,.7))-vec2(.5,.7)+.03,0.);float ca=1.-smoothstep(.03-aa*1.5,.03,length(cc));gl_FragColor=vec4(k*ca,ca);}`;
const bcName = i => { const [n, d] = T(BOSSES[i][0], BOSSES[i][1]).split(', '); return {n, d: d || ''}; };
const bossMon = mk => (+mk.slice(0, 4) * 12 + +mk.slice(5, 7) - 1) % 12;
const bcMonth = (i, y) => { const s = new Date(y || 2027, i, 15).toLocaleDateString(LOC(), y ? {month: 'long', year: 'numeric'} : {month: 'long'}); return s.charAt(0).toUpperCase() + s.slice(1); };
/* Première victoire contre ce boss : {k: 'AAAA-MM', d, ex, t} ou null */
const bcWin = i => { const L = S.bossLog || {}, k = Object.keys(L).filter(mk => bossMon(mk) === i).sort()[0]; return k ? {k, ...L[k]} : null; };
const bcRom = i => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i];
const bcImg = i => `assets/cartes/c${i}.webp`;
/* Le mur : les 12 cartes, en couleur même si elles restent à gagner */
function bcWall() {
  if (!GAME()) return ''; const n = BC_DEF.filter((x, i) => mbWon(i)).length, now = new Date().getMonth();
  const one = i => { const w = mbWon(i), N = bcName(i); return `<button class="bcth${w ? '' : ' lk'}${i === now ? ' now' : ''}" data-act="bc-open" data-i="${i}" aria-label="${esc(N.n)}, ${w ? T('carte gagnée', 'card won') : T('à gagner en', 'to win in') + ' ' + esc(bcMonth(i))}"><span class="bcim"><img src="${bcImg(i)}" alt="" loading="lazy" decoding="async"><b>${esc(N.n)}</b>${w ? `<img class="bmmini" src="med/m${i}.webp" alt="" loading="lazy" decoding="async">` : `<i>${ic('lock', 14)}</i>`}</span><small>${w ? T('Gagnée', 'Won') : i === now ? T('Ce mois-ci', 'This month') : esc(bcMonth(i))}</small></button>`; };
  return `<div class="card sysw bcwall"><div class="row between"><span class="sysh">[ ${T('BOSS DU MOIS', 'MONTHLY BOSSES')} ]</span><b class="small">${n} / 12</b></div><p class="small muted" style="margin:6px 0 12px">${T('Bats le boss du mois pour gagner sa carte et sa médaille. Celui que tu manques revient l’année suivante.', 'Beat the monthly boss to win its card and medal. The one you miss comes back next year.')}</p><div class="bcgrid">${BC_DEF.map((x, i) => one(i)).join('')}</div></div>`;
}
/* La carte en grand, animée ; toucher = le boss réagit */
const bcStage = i => `<button class="bcbig" id="bcbig" data-act="bc-hit" aria-label="${esc(T('Carte de ', 'Card of ') + bcName(i).n + T(', touche pour la faire réagir', ', tap to make it react'))}"><img src="${bcImg(i)}" alt=""><span class="bcnm"><b>${esc(bcName(i).n)}</b><em>${esc(bcName(i).d)}</em></span></button>`;
function bcOpen(i) {
  i = Math.max(0, Math.min(11, i | 0)); const w = bcWin(i), on = myCos('banner') === 'mb' + i, day = w && w.d ? new Date(w.d).toLocaleDateString(LOC(), {day: 'numeric', month: 'long', year: 'numeric'}) : '';
  const m = modal(`${shHead(esc(bcName(i).n), w ? T('Boss battu', 'Boss beaten') + (day ? ' · ' + esc(day) : '') : T('À gagner en ', 'To win in ') + esc(bcMonth(i)))}<div class="sbd bcv">${bcStage(i)}${w && w.ex ? `<p class="small" style="margin:14px 0 0;text-align:center">${T('Tombé au', 'Taken down on')} <b>${esc(w.ex)}</b></p>` : ''}${bmStage(i, w ? '' : 'lk')}</div>
    <div class="sft">${w ? `<button class="btn ${on ? '' : 'primary '}block" data-act="bc-use" data-i="${i}" ${on ? 'disabled' : ''}>${on ? T('Sur ton profil', 'On your profile') : T('Mettre sur mon profil', 'Put on my profile')}</button>` : `<p class="small muted" style="margin:0;text-align:center">${i === new Date().getMonth() ? T('C’est le boss de ce mois-ci : tu peux le battre maintenant.', 'This is this month’s boss: you can beat it now.') : T('Il arrive dans son mois.', 'It shows up in its month.')}</p>`}</div>`, {fs: true, id: 'bcs'});
  { const y = w ? +w.k.slice(0, 4) : 0; bcPlay(m, i, y); bmPlay(m, y); } return m;
}
function bcUse(i) { if (!mbWon(i)) return; S.settings.cos = S.settings.cos || {}; S.settings.cos.banner = 'mb' + i; save(); closeModal(); render(); if (frOn()) frQueue(false); toast(T('Ta carte est sur ton profil', 'Your card is on your profile')); }
/* Textes de la carte, dessinés dans une texture : rouge = papier, bleu = noir */
function bcText(i, y) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), N = bcName(i); c.width = 800; c.height = 1120; x.fillStyle = '#000'; x.fillRect(0, 0, 800, 1120); x.globalCompositeOperation = 'lighter';
  x.textAlign = 'center'; x.fillStyle = '#f00'; let f = 94; do { x.font = f + 'px "Fell SC",Georgia,serif'; f -= 2; } while (x.measureText(N.n).width > 640 && f > 40); x.fillText(N.n, 400, 976); x.font = 'italic 36px "Fell",Georgia,serif'; x.fillText(N.d, 400, 1031);
  x.fillStyle = '#00f'; x.font = '32px "Fell SC",Georgia,serif'; x.textAlign = 'left'; x.fillText('N° ' + bcRom(i), 66, 90); x.textAlign = 'right'; x.fillText(bcMonth(i, y), 734, 90); return c;
}
let bcHitT = 0;
function bcHit() { const n = performance.now(); if (n - bcHitT < 2300) return; bcHitT = n; try { haptic([30, 260, 90]); } catch (e) {} }
async function bcPlay(root, i, y, lite) {
  const box = root.querySelector('#bcbig'); if (!box) return; try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  let gl = null, cv = null;
  try {
    const im = new Image(), D = BC_DEF[i]; im.src = `boss/bc${i}.webp`; await Promise.all([im.decode(), Promise.race([Promise.all([document.fonts.load('60px "Fell SC"'), document.fonts.load('italic 40px "Fell"')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {})]); if (!box.isConnected) return;
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', {alpha: true, antialias: false, powerPreference: 'low-power'}); if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
    const P = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(P, o); };
    sh(gl.VERTEX_SHADER, 'attribute vec2 q;varying vec2 p;void main(){p=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0,1);}'); sh(gl.FRAGMENT_SHADER, bcFs); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error('shader'); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const q = gl.getAttribLocation(P, 'q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    [im, bcText(i, y)].forEach((t, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(w => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(w => gl.texParameteri(gl.TEXTURE_2D, w, gl.LINEAR)); gl.uniform1i(gl.getUniformLocation(P, 'AB'[k]), k); });
    const u = k => gl.getUniformLocation(P, k), U = {t: u('t'), r: u('r')}, dp = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(box.offsetWidth * dp); cv.height = Math.round(box.offsetHeight * dp); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform1f(u('px'), cv.width); gl.uniform1f(u('K'), i); gl.uniform2f(u('m'), 0, 0); gl.uniform3f(u('enc'), ...D[0]); gl.uniform3f(u('lum'), ...D[1]); gl.uniform3f(u('mv'), ...D[2]);
    const T0 = performance.now(); bcHitT = T0 + 500 - (lite ? 900 : 0); let lt = 0, slow = 0;
    const draw = () => { const n = performance.now(); gl.uniform1f(U.t, (n - T0) / 1e3); gl.uniform1f(U.r, n < bcHitT ? 99 : (n - bcHitT) / 1e3); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    draw(); if (gl.getError()) throw new Error('webgl'); box.appendChild(cv); box.classList.add('on');
    const end = () => { try { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {} };
    cv.addEventListener('webglcontextlost', () => { cv.remove(); box.classList.remove('on'); });
    const loop = n => { if (!box.isConnected) { end(); return; } const gap = n - lt; if (!document.hidden && gap > 44) { if (gap > 160 && gap < 2000 && ++slow > 12) { cv.remove(); box.classList.remove('on'); end(); return; } lt = n; draw(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  } catch (e) { if (cv) cv.remove(); box.classList.remove('on'); }
}
