/* ---------- La Garde du Refuge : les effets d'attaque dessinés par la carte graphique (31 déc. 2026, demande du propriétaire : « garder les graphiques qu'on avait, sauf les attaques… comme si un enfant les avait faites ») ----------
   Une petite toile WebGL, invisible, où un seul programme calcule des formes en mouvement (flammes, éclats, souffles, fumée, rayons) ; garde-ui.js la colle une fois par image sur la toile du jeu.
   Style : dessin animé à trois tons francs (cœur blanc, couleur, ombre) plus une lueur, pour aller avec les familiers cernés. Chaque forme se ronge avec du bruit : elle vit et meurt, elle ne fait pas que pâlir.
   q({t: sorte, x, y, w, h: demi-tailles, r: rotation, k: âge 0 à 1, s: graine, f: forme, c: couleur, d: couleur sombre, a: force}). Sans WebGL, ok() est faux et l'ancien dessin (garde-fx.js) sert. */
const GardeGL = (() => {
  const SORTE = {comete: 0, impact: 1, souffle: 2, fumee: 3, trait: 4, rayon: 5, pics: 6, cercle: 7, lueur: 8, croissant: 9};
  const VS = 'attribute vec2 p;attribute vec2 u;attribute vec4 a;attribute vec4 c;attribute vec4 d;uniform vec2 z;varying vec2 v;varying vec4 A;varying vec4 C;varying vec4 D;void main(){v=u;A=a;C=c;D=d;gl_Position=vec4(p.x/z.x*2.-1.,1.-p.y/z.y*2.,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;varying vec4 A;varying vec4 C;varying vec4 D;uniform float T;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float b(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
float st(vec2 p,float r,float m){float an=3.14159/5.,en=3.14159/m;vec2 acs=vec2(cos(an),sin(an)),ecs=vec2(cos(en),sin(en));float bn=mod(atan(p.x,p.y),2.*an)-an;p=length(p)*vec2(cos(bn),abs(sin(bn)));p-=r*acs;p+=ecs*clamp(-dot(p,ecs),0.,r*acs.y/ecs.y);return length(p)*sign(p.x);}
float bord(){vec2 e=abs(v);return 1.-smoothstep(.62,1.,max(e.x,e.y));}
/* trois tons francs a partir d'une distance (negative dedans) ; e = epaisseur des bandes */
vec4 ton(float d,float e,float g,float w){float px=fwidthd(d);vec3 col=mix(D.rgb,C.rgb,smoothstep(px,-px,d+e));col=mix(col,mix(C.rgb,vec3(1),.62),smoothstep(px,-px,d+e*2.1));col=mix(col,vec3(1),smoothstep(px,-px,d+e*3.4)*w);float al=smoothstep(px,-px,d);float gl=exp(-max(d,0.)*g)*(1.-al)*bord();return vec4(col*al+C.rgb*gl*.42,al+gl*.2);}
void main(){float k=A.y,s=A.z,f=A.w,asp=D.a,al=C.a;vec2 p=v;vec4 o=vec4(0);int t=int(A.x+.5);
if(t==0){ /* comete : tete a droite, x de -asp a 1 ; la queue ondule et se dechire */
 float x=p.x*asp,y=p.y,q=clamp((asp-1.-x)/(2.*asp-1.),0.,1.);float nz=b(vec2(x*1.5+T*9.+s*9.,y*2.2+s*5.))-.5;y+=nz*q*.95+sin(x*2.4+T*22.+s*6.)*q*.16;
 float w=.56*pow(1.-q,.75);float dq=abs(y)-w;dq=max(dq,(x-(asp-1.)));vec2 hp=vec2(x-(asp-1.),p.y);float dh;
 if(f<.5)dh=length(hp)-.6;else if(f<1.5){vec2 z=abs(hp);dh=max(z.x*.62+z.y*1.25-.62,z.x-.95);}else if(f<2.5){float r=T*16.+s*6.;hp=mat2(cos(r),-sin(r),sin(r),cos(r))*hp;dh=st(hp,.84,2.9)-.04;}else if(f<3.5){dh=length(vec2(hp.x*.8,hp.y))-.52;}else{dh=9.;}
 float dt=min(dq+q*.12+max(0.,q-.35)*nz*1.7,dh);if(f>1.5&&f<2.5){o=ton(dq+q*.18+max(0.,q-.3)*nz*1.8,.13,4.5,.7)*.9;vec4 e=ton(dh,.13,4.5,1.);o=mix(o,e,clamp(e.a,0.,1.));}else o=ton(dt,.13,4.2,1.);}
else if(t==1){ /* impact : pointes inegales qui jaillissent puis se vident par le centre */
 float r=length(p),an=fract(atan(p.y,p.x)/6.28318+s)*6.28318;float m=f<.5?9.:f<1.5?6.:f<2.5?5.:12.;float g=k<.25?k/.25:1.;float sp=abs(fract(an/6.28318*m+n(vec2(floor(an/6.28318*m),s*9.))*.35)-.5)*2.;float l=mix(.34,.95,pow(sp,f>2.5?1.3:2.4))*(.72+.5*h(vec2(floor(an/6.28318*m),s)));float R=l*(.35+.65*sqrt(g));float nz=b(vec2(cos(an),sin(an))*1.9+vec2(s*7.,r*2.-T*2.+s*7.))-.5;float d=r-R+nz*.16;float cr=smoothstep(.22,1.,k);d=max(d,(cr*1.02-r+nz*.55*cr)*step(.001,cr)-(1.-step(.001,cr)));o=ton(d,.085*(1.-k*.4),6.,1.)*(1.-smoothstep(.8,1.,k));float fl=smoothstep(.3,0.,k);o+=vec4(mix(C.rgb,vec3(1),.5)*exp(-r*r*7.)*fl*.9,fl*exp(-r*r*7.)*.3);}
else if(t==2){ /* souffle : anneau qui s'ouvre et se dechire */
 float r=length(p),an=atan(p.y,p.x);float R=.2+.72*(1.-pow(1.-k,3.));float w=.17*(1.-k)+.012;float nz=b(vec2(cos(an),sin(an))*1.5+vec2(s*8.,r*2.5-k*3.))-.5;float d=abs(r-R+nz*.1)-w*(1.+nz*1.6);d+=smoothstep(.3,1.,k)*(nz+.36)*.32;o=ton(d,.045,7.,.9)*(1.-smoothstep(.75,1.,k));}
else if(t==3){ /* fumee : boules a deux tons, lumiere d'en haut a gauche */
 float d=9.,li=0.,sw=0.;for(int i=0;i<7;i++){float a=float(i)*.8976+s*6.28,z=h(vec2(float(i),s*31.));float e=1.-pow(1.-k,2.6);vec2 q=vec2(cos(a),sin(a)*.8)*(.14+.44*e)*(.7+.6*z);q.y-=e*.16;float r=(.38+.12*z)*(1.-pow(k,1.7)*.95);float dd=length(p-q)-r;float w=exp(-dd*16.);sw+=w;li+=w*dot((p-q)/max(r,.01),vec2(-.45,-.75));d=min(d,dd);}li/=max(sw,.0001);
 float nz=n(p*5.+s*9.)-.5;d+=nz*.07+smoothstep(.45,1.,k)*(nz+.3)*.4;float px=.025;float al2=smoothstep(px,-px,d);vec3 col=mix(D.rgb,C.rgb,smoothstep(-.2,-.06,li+nz*.25));col=mix(col,vec3(1),smoothstep(.3,.42,li+nz*.2));col=mix(col,D.rgb*.72,smoothstep(-.055,-.02,d));o=vec4(col*al2,al2);}
else if(t==4){float w=(1.-abs(p.x))*.75*(1.-k*.6);float d=abs(p.y)-w*(p.x>0.?1.:(1.+p.x));o=ton(d*.7,.12,5.,1.)*(1.-smoothstep(.7,1.,k));}
else if(t==5){ /* rayon : x de 0 a 1 le long, bord qui crepite */
 float x=p.x*.5+.5,L=asp;float g=k<.22?k/.22:1.;float nz=b(vec2(x*L*1.4-T*13.,s*7.+p.y))-.5,n2=n(vec2(x*L*3.-T*24.,s*3.))-.5;float w=(k<.22?.62:.62*(1.-pow((k-.22)/.78,1.4)))*(1.+n2*.5);float d=abs(p.y+nz*.26)-w*(.55+.45*smoothstep(0.,.18,x));d=max(d,(x-g)*L);vec4 e=ton(d,.14,3.2,1.);if(f>.5){float u=clamp(p.y/max(w,.01)*.5+.5,0.,1.);vec3 ar=clamp(abs(fract(u*.8+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);e.rgb=mix(e.rgb,mix(ar,vec3(1),.25)*e.a,.75*smoothstep(.05,-.1,d));e.rgb=mix(e.rgb,vec3(e.a),smoothstep(-.42,-.56,d-.0));}o=e;}
else if(t==6){ /* pics : cristaux qui sortent du sol */
 p*=1.32;p.y-=.18;float d=9.,sh=0.;float g=k<.24?sin(k/.24*1.5708):1.-smoothstep(.62,1.,k);for(int i=0;i<5;i++){float fi=float(i)-2.,z=h(vec2(fi,s*17.));vec2 q=p-vec2(fi*.3,.62);float a=fi*.24+(z-.5)*.2;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float H=(1.36-abs(fi)*.3)*(.8+.3*z)*g,W=.17+.05*z;float y=-q.y;float w=W*(y<H*.72?.7+.3*y/(H*.72+.01):max(0.,(H-y)/(H*.28+.01)));float dd=max(abs(q.x)-w,-y);if(dd<d){d=dd;sh=q.x;}}
 float al2=smoothstep(.02,-.02,d);vec3 col=mix(C.rgb,D.rgb,step(.0,sh)*.62);col=mix(col,vec3(1),smoothstep(-.03,-.05,sh)*smoothstep(-.12,-.09,sh)*.85);col=mix(col,D.rgb*.6,smoothstep(-.05,-.015,d));float gl=exp(-max(d,0.)*5.)*(1.-al2)*g*bord();o=vec4(col*al2+C.rgb*gl*.4,al2+gl*.1);}
else if(t==7){ /* cercle magique couche au sol */
 vec2 q=vec2(p.x,p.y*1.7);float r=length(q),an=atan(q.y,q.x)+T*1.8;float g=k<.25?k/.25:1.;r/=max(g,.01);float d=abs(r-.9)-.035;d=min(d,abs(r-.68)-.02);float a6=mod(an,1.0472)-.5236;d=min(d,max(abs(a6)*r*1.-.045-.02*sin(r*40.),abs(r-.79)-.075));vec2 z=q/max(g,.01);float ro=-T*1.8;for(int i=0;i<2;i++){float aa=ro+float(i)*1.0472;vec2 w=mat2(cos(aa),-sin(aa),sin(aa),cos(aa))*z;float tr=max(abs(w.x)*.866+w.y*.5,-w.y)-.33;d=min(d,abs(tr)-.018);}o=ton(d,.02,9.,1.)*(1.-smoothstep(.6,1.,k));o+=vec4(C.rgb*smoothstep(.95,.1,r)*.28*(1.-k),.05*(1.-k));}
else if(t==8){float r=length(p);float e=exp(-r*r*4.5)*(1.-r)*step(r,1.);o=vec4(C.rgb*e*.8,e*.1);}
else if(t==9){ /* croissant : lame de vent ou onde, bosse a droite */
 float d=max(length(p-vec2(-.12,0.))-.86,.86-length(p-vec2(-.6,0.)));float nz=b(vec2(p.y*3.+s*9.,p.x*3.-T*8.))-.5;d+=nz*.2*(1.15-p.x);o=ton(d,.075,6.,1.)*(1.-smoothstep(.75,1.,k));}
gl_FragColor=o*al;}`.replace('vec4 ton(', 'float fwidthd(float d){return .02;}\nvec4 ton(');
  let gl = null, cv = null, pr = null, U = {}, Q = [], essai = 0, buf = null, F = null; const N = 700, S = 16;
  const RGB = new Map(); let me = null; function rvb(c) { let v = RGB.get(c); if (v) return v; me = me || (() => { const k = document.createElement('canvas'); k.width = k.height = 1; return k.getContext('2d', {willReadFrequently: true}); })(); me.fillStyle = c; me.fillRect(0, 0, 1, 1); const d = me.getImageData(0, 0, 1, 1).data; v = [d[0] / 255, d[1] / 255, d[2] / 255]; RGB.set(c, v); return v; }
  function init() {
    if (essai) return; essai = 1; try { cv = document.createElement('canvas'); const g = cv.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance'}); if (!g) return;
      const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; }; pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error('programme'); g.useProgram(pr);
      F = new Float32Array(N * 6 * S); buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, F.byteLength, g.DYNAMIC_DRAW); let o = 0; for (const [n, z] of [['p', 2], ['u', 2], ['a', 4], ['c', 4], ['d', 4]]) { const l = g.getAttribLocation(pr, n); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, z, g.FLOAT, false, S * 4, o * 4); o += z; } U = {z: g.getUniformLocation(pr, 'z'), T: g.getUniformLocation(pr, 'T')}; g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; }); gl = g; } catch (e) { try { console.warn('Garde, effets :', e.message); } catch (x) {} gl = null; } }
  let arret = false; const ok = () => { if (arret) return false; init(); return !!gl; }, stop = () => { arret = true; Q.length = 0; };   /* stop : téléphone trop lent, on revient au dessin simple */
  function q(o) { if (Q.length < N) Q.push(o); }
  /* colle tout ce qui a été demandé pour cette image, puis vide la liste */
  function pose(cx, W, H, now, d) {
    if (!Q.length || !ok()) { Q.length = 0; return; } const g = gl, w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); let i = 0;
    for (const e of Q) { const co = Math.cos(e.r || 0), si = Math.sin(e.r || 0), C = rvb(e.c), D = e.d ? rvb(e.d) : C.map((x, j) => x * [0.42, 0.34, 0.6][j]), as = e.h ? e.w / e.h : 1, hh = e.h || e.w; const T0 = SORTE[e.t], k = e.k || 0, se = e.s || 0, fo = e.f || 0, al = e.a == null ? 1 : e.a; for (let m = 0; m < 6; m++) { const ux = m === 1 || m === 2 || m === 4 ? 1 : -1, uy = m === 2 || m === 4 || m === 5 ? 1 : -1, X = ux * e.w, Y = uy * hh; F[i] = e.x + X * co - Y * si; F[i + 1] = e.y + X * si + Y * co; F[i + 2] = ux; F[i + 3] = uy; F[i + 4] = T0; F[i + 5] = k; F[i + 6] = se; F[i + 7] = fo; F[i + 8] = C[0]; F[i + 9] = C[1]; F[i + 10] = C[2]; F[i + 11] = al; F[i + 12] = D[0]; F[i + 13] = D[1]; F[i + 14] = D[2]; F[i + 15] = as; i += S; } }
    g.bufferSubData(g.ARRAY_BUFFER, 0, F.subarray(0, i)); g.uniform2f(U.z, W, H); g.uniform1f(U.T, now / 1000 % 60); g.drawArrays(g.TRIANGLES, 0, i / S); Q.length = 0; cx.save(); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.drawImage(cv, 0, 0, W, H); cx.restore();
  }
  return {ok, q, pose, stop, SORTE};
})();
