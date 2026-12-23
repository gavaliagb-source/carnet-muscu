/* ===================== 12.295.0 : les anneaux de couleur autour de la photo =====================
   Chaque anneau est un petit programme pour la carte graphique (RG_FX) : son propre mouvement, jamais le même dégradé qui tourne.
   - Partout où la photo fait 26 px ou plus (profil, aperçu, classement, fil) : animé, 30 images par seconde, un seul contexte WebGL partagé (rgGl). 12.300.1 : aussi dans les listes et pendant le défilement (demande du propriétaire).
   - Image fixe `ring/<id>.webp`, posée en border-image : grille de l'Armurerie, mouvement réduit, pas de WebGL, ou téléphone trop lent (rgSlow : les petits s'arrêtent, et tout se met en pause en défilant).
   Le code qui affiche une photo met seulement la classe `frm-<id>` (rkFrame) ; rgScan s'occupe du reste dès que l'élément arrive dans la page.
   Dans un programme : p = position (1 = bord de la photo), r = distance, a = angle, d = direction, T = temps ; o = couleur, fr = ce qui passe devant la photo.
   Changer un dessin : refaire son image fixe avec `node scripts/anneaux.js`. */
const RG_EXT = 1.75; /* l'anneau occupe 1,75 fois la photo */
const RG_LIB = `float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s/.94;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float band(float r,float a,float b,float e){return smoothstep(a-e,a+e,r)*(1.-smoothstep(b-e,b+e,r));}
vec4 add(vec4 o,vec3 c,float a){a=clamp(a,0.,1.);return vec4(mix(o.rgb,c,a),mix(o.a,1.,a));}
float gh(vec2 p){float r=length(p);vec2 d=p/r;float w=.085+.05*fb(vec3(d*2.2,T*.45))+.03*sin(atan(p.y,p.x)*3.-T*1.6);float x=(r-1.17)/w;float t=sqrt(max(0.,1.-x*x));return t*w*1.6+.05*fb(vec3(d*4.+r,T*.7))*t;}`;
const RG_FX = {
  neon: `for(int i=0;i<3;i++){float f=float(i),R=1.07+f*.115,sg=mod(f,2.)<.5?1.:-1.,N=f<.5?3.:f<1.5?8.:2.;float sp=T*(.9+.35*f)*sg+.6*sin(T*1.3+f);float x=fract((a+sp)/6.28318*N);float on=smoothstep(.0,.02,x)*(1.-smoothstep(f<.5?.72:f<1.5?.55:.38,f<.5?.74:f<1.5?.58:.41,x));vec3 hc=f<.5?vec3(.1,1.,.9):f<1.5?vec3(.75,.35,1.):vec3(1.,.25,.6);float e=abs(r-R)-.017;float fk=.85+.15*sin(T*9.+f*2.);o.rgb+=hc*on*fk*(.020/(max(e,0.)+.035))*.75*smoothstep(.45,.0,e);o=add(o,mix(hc,vec3(1.),.65),on*(1.-smoothstep(0.,.012,e)));} float sw=pow(max(0.,cos(a-T*2.6)),60.);o.rgb+=vec3(.6,1.,1.)*sw*band(r,1.02,1.36,.05)*.6;`,
  ice: `float N=30.,u=(a+3.14159)/6.28318*N;for(int L=0;L<2;L++){float l=float(L),uu=u*(1.-l*.4)+l*.5;float NN=N*(1.-l*.4);uu=mod(uu,NN);float id=floor(uu),c=fract(uu)-.5;c+=(h1(id+l*50.)-.5)*.25; float g=.5+.5*sin(T*1.1-id/NN*6.2832*2.+h1(id)*1.2);float len=(.10+.34*h1(id*3.3+l*9.))*(.45+.55*smoothstep(0.,1.,g))*(l>.5?.75:1.);float x=(r-1.02)/len;float w=.5*(1.-pow(max(x,0.),1.3));float m=smoothstep(.0,.07,w-abs(c))*step(1.0,r); vec3 cc=c>0.?vec3(.48,.76,.95):vec3(.86,.96,1.);cc=mix(cc*.72,cc,smoothstep(-.2,1.,x));cc+=.9*pow(max(0.,sin(a*1.+T*1.6+l)),40.);cc+=.25*smoothstep(.06,.0,abs(c));o=add(o,cc,m*.93);} o=add(o,vec3(.85,.95,1.),band(r,1.0,1.045,E));o.rgb+=vec3(.3,.6,.8)*.16*exp(-max(r-1.,0.)*4.); for(int i=0;i<9;i++){float f=float(i),u=fract(T*.16+h1(f));float an=h1(f+20.)*6.283+.3*sin(T+f);vec2 q=vec2(cos(an),sin(an))*(1.25+.25*h1(f+5.));q.y-=u*.4-.2;vec2 e=abs(p-q);float s=.0009/(e.x*e.y*30.+dot(e,e)+.0006);o.rgb+=vec3(.8,.95,1.)*s*.35*sin(u*3.14)*pow(.5+.5*sin(T*3.+f*2.),3.);}`,
  sakura: `o=add(o,mix(vec3(.95,.45,.66),vec3(1.,.85,.92),.5+.5*sin(a*2.-T)),band(r,1.02,1.075,E));o.rgb+=vec3(.9,.3,.55)*.14*exp(-abs(r-1.04)*6.); for(int i=0;i<18;i++){float f=float(i),tt=T*(.55+.25*h1(f))+h1(f+1.)*6.283;float fam=mod(f,2.);vec2 z=vec2(cos(tt)*(1.42+.16*h1(f+6.)),sin(tt)*(.42+.2*h1(f+8.)));z=rot(fam<.5?.5:-.6)*z;float dp=sin(tt);vec2 q=rot(T*(1.+h1(f))+f)*(p-z);q.x/=.35+.65*abs(cos(T*1.8+f*2.));float sz=(.07+.035*h1(f+3.))*(1.-.22*dp);q/=sz;float pe=length(vec2(q.x*1.55,q.y+.25*q.x*q.x))-1.+.35*smoothstep(.35,.0,abs(q.x))*smoothstep(.5,1.,q.y);float m=smoothstep(.16,-.12,pe);vec3 c=mix(vec3(1.,.62,.78),vec3(1.,.9,.95),smoothstep(-1.,1.,q.y))*(1.-.28*max(dp,0.));if(dp<0.){fr=mix(fr,vec4(c,1.),m*smoothstep(.70,.9,length(z)));}else o=add(o,c,m*.9);}`,
  flame: `float hh=(r-.98)/(.42+.26*d.y);float n=fb(vec3(d*2.6+vec2(0.,-T*.35),r*2.2-T*2.1));float n2=fb(vec3(d*6.,r*4.-T*3.4)); float v=n*1.45+n2*.55-hh*1.12-.10;float A=smoothstep(.12,.42,v)*step(.9,r); vec3 c=mix(vec3(.55,.04,.01),vec3(1.,.32,.02),smoothstep(.15,.5,v));c=mix(c,vec3(1.,.74,.16),smoothstep(.5,.85,v));c=mix(c,vec3(1.,.97,.8),smoothstep(.88,1.2,v)); o.rgb+=vec3(1.,.3,.05)*.30*exp(-max(r-1.,0.)*3.2)*(.8+.2*sin(T*7.));o=add(o,c,A); for(int i=0;i<12;i++){float f=float(i),u=fract(T*(.35+.3*h1(f))+h1(f+3.));float an=h1(f+floor(T*(.35+.3*h1(f))+h1(f+3.))*7.)*6.283;vec2 q=vec2(cos(an),sin(an))*1.1+vec2(.08*sin(T*4.+f),u*.75);o.rgb+=vec3(1.,.55,.15)*.0011/(dot(p-q,p-q)+.0004)*(1.-u)*smoothstep(0.,.1,u)*.35;}`,
  aurora: `float ry=fb(vec3(d*7.,T*.55)),ln=.18+.55*fb(vec3(d*1.7+3.,T*.4));float x=(r-1.)/ln;float v=smoothstep(0.,.08,x)*exp(-x*1.7)*(.35+1.5*pow(ry,1.6));vec3 c=.55+.45*cos(6.283*(vec3(.36,.02,.68)*1.+vec3(.0,.33,.12)+.32*sin(a+T*.5)+x*.18));c=mix(vec3(.1,1.,.6),c,.55+.35*sin(a*2.-T*.7)); o.rgb+=c*v*1.55;o=add(o,mix(vec3(1.),c,.35),band(r,1.0,1.03,.01));`,
  gold: `float H=gh(p);vec2 e=vec2(.012,0.);vec3 n=normalize(vec3(gh(p-e.xy)-gh(p+e.xy),gh(p-e.yx)-gh(p+e.yx),.024));float wd=.085+.05*fb(vec3(d*2.2,T*.45))+.03*sin(a*3.-T*1.6);float m=1.-smoothstep(wd-.022,wd-.002,abs(r-1.17));vec3 rf=reflect(vec3(0,0,-1),n);float env=.5+.5*sin(rf.y*5.+rf.x*3.+T*1.3);env=mix(env,fb(vec3(rf.xy*2.5,T*.3)),.35); vec3 c=mix(vec3(.30,.13,.02),vec3(.95,.62,.12),smoothstep(.15,.6,env));c=mix(c,vec3(1.,.93,.62),smoothstep(.62,.9,env));float sp=pow(max(0.,dot(n,normalize(vec3(sin(T*1.2)*.7,.6,.7)))),50.);c+=sp*vec3(1.,.95,.8);o.rgb+=vec3(.9,.55,.1)*.15*exp(-abs(r-1.17)*6.);o=add(o,c,m);`,
  toxic: `float wd=.10+.035*sin(a*3.+T*1.2)+.03*fb(vec3(d*3.,T*.5));float D=abs(r-1.13)-wd; for(int i=0;i<9;i++){float f=float(i),x=-1.0+f*.25+.05*sin(f*7.);float y0=-sqrt(max(0.,1.32-x*x));float u=fract(T*(.16+.10*h1(f))+h1(f+2.));float L=.5*smoothstep(0.,.6,u)*(1.-smoothstep(.62,.72,u));float rr=.05+.02*h1(f); vec2 q=p-vec2(x,y0);float seg=length(vec2(q.x,q.y+clamp(-q.y,0.,L)))-rr*(1.-.35*clamp(-q.y/.5,0.,1.));float h=clamp(.5+.5*(D-seg)/.09,0.,1.);D=mix(D,seg,h)-.09*h*(1.-h); float fall=max(0.,u-.62)/.38;vec2 z=vec2(x,y0-.5-fall*fall*.55);float dr=length((p-z)*vec2(1.,.8))-rr*.85*(1.-smoothstep(.45,1.,fall));if(u>.62)D=min(D,dr);} float m=1.-smoothstep(-.012,.012,D);float dep=clamp(-D/.11,0.,1.);vec3 c=mix(vec3(.72,1.,.12),vec3(.10,.55,.05),smoothstep(0.,.9,dep));c+=vec3(.9,1.,.7)*smoothstep(.55,.75,fb(vec3(p*4.+vec2(0.,T*.8),T*.4)))*.5;o.rgb+=vec3(.4,1.,.1)*.30*exp(-max(D,0.)*6.);o=add(o,c,m*smoothstep(.98,1.0,r));`,
  thunder: `o.rgb+=vec3(.12,.35,.9)*.28*exp(-abs(r-1.1)*6.);o=add(o,vec3(.16,.3,.62),band(r,1.04,1.10,E)); for(int i=0;i<6;i++){float f=float(i),st=floor(T*(9.+f*2.)+f*.37),g=h1(st*1.7+f*9.);float c0=h1(floor(T*1.7+f*.5)+f*3.)*6.283,da=abs(mod(a-c0+3.1416,6.2832)-3.1416);float gate=smoothstep(2.1,.8,da)*step(.14,g); float R=1.10+(.05+.03*f)*(fb(vec3(d*(3.5+f*1.5),st*3.1+f*5.))-.5)*4.*smoothstep(1.5,.3,da)*.8;float e=abs(r-R);o.rgb+=(vec3(.35,.65,1.)*.011/(e+.012)+vec3(1.)*smoothstep(.016,.0,e)*1.2)*gate*(.6+.6*g);} float fl=step(.93,h1(floor(T*8.)));o.rgb+=vec3(.35,.55,1.)*fl*.35*exp(-abs(r-1.)*3.);`,
  comet: `o=add(o,vec3(.22,.27,.36),band(r,1.0,1.02,.01));for(int i=0;i<4;i++){float f=float(i);vec3 hc=f<.5?vec3(.15,.75,1.):f<1.5?vec3(1.,.30,.62):f<2.5?vec3(1.,.70,.15):vec3(.45,1.,.55);float sg=mod(f,2.)<.5?1.:-1.;float hd=sg*T*(2.5-.33*f)+f*1.7+.5*sin(T*.9+f*2.);float R=1.10+.10*f+.035*sin(T*1.7+f*1.9);float g=mod(sg*(hd-a),6.28318)/(2.9-.25*f);float w=.030*(1.-g);float e=abs(r-R-.02*sin(g*9.-T*6.)*g);float I=g<1.?(1.-g)*(1.-g):0.; o.rgb+=hc*I*(.55*exp(-e*e/(w*w*5.+.0004))+.30*exp(-e*14.));o.rgb+=vec3(1.)*I*I*exp(-e*e/(w*w*.5+.00006))*.8;vec2 z=vec2(cos(hd),sin(hd))*R;float dd=dot(p-z,p-z);o.rgb+=hc*.0045/(dd+.0022)+vec3(1.)*.0012/(dd+.0009); for(int n=0;n<3;n++){float m=float(n),u=fract(T*.9+m*.33+f*.2);float an=hd-sg*(.25+1.6*u);vec2 y=vec2(cos(an),sin(an))*(R+(h1(m+f*5.)-.4)*.35*u);o.rgb+=hc*.0006*(1.-u)/(dot(p-y,p-y)+.0004);}}`,
  galaxy: `vec2 q=rot(.38)*p;vec2 e=vec2(q.x,q.y/.64);float R=length(e),an=atan(e.y,e.x);float sp=an+T*1.5/(R*.8)+3.*log(R);float n=fb(vec3(cos(sp)*2.2,sin(sp)*2.2,R*3.));float den=smoothstep(1.12,1.24,R)*(1.-smoothstep(1.42,1.66,R));float v=den*(.35+1.3*n*n+.35*sin(R*42.));vec3 c=mix(vec3(.25,.35,1.),vec3(1.,.55,.85),smoothstep(1.1,1.6,R));c=mix(c,vec3(1.,.95,.85),smoothstep(.75,1.3,v)); vec2 gi=vec2(floor((an+T*.55)*14.),floor(R*13.));float st=step(.80,h1(gi.x*3.1+gi.y*17.))*den;vec2 gf=vec2(fract((an+T*.55)*14.)-.5,(fract(R*13.)-.5));c+=st*smoothstep(.35,.0,length(gf))*1.6*(.5+.5*sin(T*5.+gi.x*2.));float al=clamp(v*1.15+st*.4,0.,.96); o.rgb+=vec3(.35,.4,1.)*.20*exp(-max(r-1.,0.)*4.);o=add(o,vec3(.75,.8,1.),band(r,1.0,1.03,.01));if(q.y<0.)fr=vec4(c,al);else o=add(o,c*.75,al);`,
  void: `float sp=a+2.6/r+T*(1.5/(r*r));vec2 q=vec2(cos(sp),sin(sp));float n=fb(vec3(q*2.4,r*5.));float n2=fb(vec3(q*7.,r*12.));float e=band(r,1.05,1.45,.09);float v=(n*.9+n2*.5-.35)*e*1.7*(1.-smoothstep(1.1,1.65,r)*.75); float dop=.65+.6*sin(a+.6);vec3 c=mix(vec3(.28,.05,.62),vec3(.68,.32,1.),smoothstep(.1,.6,v));c=mix(c,vec3(.85,.95,1.),smoothstep(.7,1.2,v*dop));o=add(o,vec3(.01,.0,.03),.75*band(r,.9,1.3,.12));o=add(o,c*dop*1.2,smoothstep(.02,.5,v)); o=add(o,vec3(.86,.72,1.),band(r,1.0,1.025,.012)*(.6+.4*dop)); for(int i=0;i<16;i++){float f=float(i),u=fract(T*.3+h1(f));float R=mix(1.72,1.05,u*u),an=h1(f+9.)*6.283-T*.4-3.2*u*u;vec2 z=vec2(cos(an),sin(an))*R;o.rgb+=vec3(.7,.5,1.)*.0010/(dot(p-z,p-z)+.0004)*.35*smoothstep(0.,.2,u);}`,
  dark: `float hh=(r-.98)/(.50+.24*d.y);float n=fb(vec3(d*2.3+vec2(0.,-T*.28),r*2.-T*1.5)),n2=fb(vec3(d*5.5,r*4.-T*2.4));float v=n*1.45+n2*.6-hh*1.1-.12;float A=smoothstep(.10,.30,v)*step(.9,r); float ed=smoothstep(.10,.24,v)*(1.-smoothstep(.24,.58,v));vec3 c=mix(vec3(.02,.0,.015),vec3(1.,.08,.12),ed);c+=vec3(1.,.55,.5)*pow(ed,6.)*.7;o.rgb+=vec3(.9,.04,.1)*.34*exp(-max(r-1.,0.)*2.6);o=add(o,c,A);o=add(o,vec3(1.,.15,.2),band(r,1.0,1.025,.01)*.9);`
};
const rgSrc = id => `precision highp float;uniform float T;uniform float S;
#define E .014
${RG_LIB}
void main(){vec2 p=(gl_FragCoord.xy/S*2.-1.)*${RG_EXT.toFixed(2)};float r=length(p),a=atan(p.y,p.x);vec2 d=p/max(r,1e-3);vec4 o=vec4(0.),fr=vec4(0.);
${RG_FX[id]}
o*=smoothstep(1.0,1.03,r);float g=max(o.a,max(o.r,max(o.g,o.b)));o=vec4(o.rgb,g);
o=vec4(mix(o.rgb,fr.rgb,fr.a),mix(o.a,1.,fr.a));o*=1.-smoothstep(1.55,1.74,r);gl_FragColor=clamp(o,0.,1.);}`;
let rgG = null, rgP = {}, rgT = 0, rgLast = 0, rgPrev = 0, rgAvg = 16, rgN = 0, rgSlow = false;
const rgOn = new Map(); /* élément → {id, cv} : les anneaux animés affichés */
/* Le contexte partagé ; null si le téléphone n'a pas de WebGL (l'image fixe reste) */
function rgGl() {
  if (rgG !== null) return rgG; const c = document.createElement('canvas'); let g = null;
  try { g = c.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true}); } catch (e) {}
  if (!g) return (rgG = false);
  c.addEventListener('webglcontextlost', () => { rgG = false; rgP = {}; rgStop(); });
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0);
  return (rgG = g);
}
function rgProg(id) {
  if (rgP[id] !== undefined) return rgP[id]; const g = rgG, mk = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }, p = g.createProgram();
  g.attachShader(p, mk(g.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}')); g.attachShader(p, mk(g.FRAGMENT_SHADER, rgSrc(id))); g.bindAttribLocation(p, 0, 'v'); g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn('anneau', id); return (rgP[id] = null); }
  return (rgP[id] = {p, T: g.getUniformLocation(p, 'T'), S: g.getUniformLocation(p, 'S')});
}
/* Dessine une image de l'anneau dans un canvas 2D carré */
function rgDraw(id, cv, t) {
  const g = rgGl(); if (!g) return false; const P = rgProg(id), n = cv.width; if (!P) return false;
  if (g.canvas.width !== n) g.canvas.width = n; if (g.canvas.height !== n) g.canvas.height = n; g.viewport(0, 0, n, n); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
  g.useProgram(P.p); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.uniform1f(P.T, t); g.uniform1f(P.S, n); g.drawArrays(g.TRIANGLES, 0, 3);
  const x = cv.getContext('2d'); x.clearRect(0, 0, n, n); x.drawImage(g.canvas, 0, 0); return true;
}
const rgCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function rgStop() { cancelAnimationFrame(rgT); rgT = 0; rgOn.forEach(o => { o.cv.remove(); o.el.classList.remove('rglive'); }); rgOn.clear(); }
function rgTick(ms) {
  rgT = 0; rgOn.forEach((o, el) => { if (!el.isConnected || !o.cv.isConnected) rgOn.delete(el); }); if (!rgOn.size) return;
  rgT = requestAnimationFrame(rgTick); const mv = document.documentElement.classList.contains('moving'), dt = ms - rgPrev; rgPrev = ms;
  if (dt > 0 && dt < 400) { rgAvg = rgAvg * .95 + dt * .05; if (!rgSlow && ++rgN > 60 && rgAvg > 34) { rgSlow = true; rgOn.forEach((o, el) => { if (o.sm) { o.cv.remove(); el.classList.remove('rglive'); rgOn.delete(el); } }); } } /* moins de 30 images par seconde pendant un moment */
  if (document.hidden || ms - rgLast < 32 || mv && (rgSlow || swpAnim)) return; rgLast = ms; let n = 0;
  rgOn.forEach(o => { const b = o.cv.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth || ++n > 12) return; if ((o.d || rgDraw)(o.id, o.cv, 3 + ms / 1000 % 600)) o.el.classList.add('rglive'); else { o.cv.remove(); } });
}
/* Trouve les photos avec un anneau : règle la taille de l'image fixe, et anime les grandes */
function rgScan() {
  document.querySelectorAll('.rkf[class*=" frm-"]:not([data-rg])').forEach(el => {
    const id = (el.className.match(/ frm-(\w+)/) || [])[1], w = el.offsetWidth; if (!RG_FX[id] || !w) return;
    el.dataset.rg = id; el.style.setProperty('--rgo', (w * (RG_EXT - 1) / 2).toFixed(1) + 'px'); el.style.setProperty('--rgi', `url(${new URL('ring/' + id + '.webp', document.baseURI).href})`);
    const sm = w < 56; if (w < 26 || rgCalm() || rgOn.size > 23 || sm && (rgSlow || el.closest('.armgrid')) || !rgGl()) return;
    const cv = document.createElement('canvas'), k = w * RG_EXT, img = el.tagName === 'IMG', q = img ? el.parentElement : el; if (!q) return;
    cv.className = 'rgcv'; cv.width = cv.height = Math.min(360, Math.round(k * Math.min(2.5, devicePixelRatio || 1))); cv.setAttribute('aria-hidden', 'true');
    if (img && getComputedStyle(q).position === 'static') q.style.position = 'relative';
    const ox = img ? el.offsetLeft : -el.clientLeft, oy = img ? el.offsetTop : -el.clientTop; cv.style.cssText = `width:${k}px;height:${k}px;left:${ox - (k - w) / 2}px;top:${oy - (k - w) / 2}px`;
    q.appendChild(cv); rgOn.set(el, {el, id, cv, sm});
  });
  emScan(); bbScan(); if (rgOn.size && !rgT) rgT = requestAnimationFrame(rgTick);
}
let rgQ = 0;
new MutationObserver(() => { if (!rgQ) rgQ = requestAnimationFrame(() => { rgQ = 0; try { rgScan(); auWarm(); viWarm(); } catch (e) {} }); }).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
/* Les 36 anciens cadres (et 2 vieilles victoires, 12.297.0, et 2 vieux emblèmes, 12.298.0) sont partis : l'Or de ceux achetés chez Barnabé ou dans les collections de coffre est rendu, une seule fois (2 = rendu) */
const RG_OLD = {shopOwn: {coin: 150, caravan: 300, jewel: 400, ember: 200, mint: 200, velvet: 300, sunset: 250, venom: 250, ivory: 400}, chOwn: {'liche:26': 360, 'dragon:12': 220, 'kraken:12': 220, 'mimic:24': 340, 'mimic:44': 540, 'dragon:20': 300, 'mimic:12': 220, 'liche:5': 150, 'mimic:18': 280}};
function rgRefund() {
  let n = 0; Object.entries(RG_OLD).forEach(([k, L]) => Object.entries(L).forEach(([id, g]) => { const O = S[k]; if (!O || !O[id] || O[id] === 2) return; O[id] = 2; if (goldAdd('rg-' + id, g)) n += g; }));
  if (n) { save(); setTimeout(() => notice(T(`D’anciennes récompenses sont parties : Barnabé t’a rendu ${n} Or`, `Some old rewards are gone: Barnaby gave you back ${n} Gold`)), 3500); } return n;
}
