/* le joueur qui tire n'importe où : node hasard.js parties [nv en plus] ; il ne doit pas battre les boss */
const R=require(process.env.M||'./moteur.js');const K=+process.argv[2]||60,plus=+process.argv[3]||0;
const CAD=['double','echo','orage','bande','eclat','ailes'];
const L=(process.argv[4]||'0,1,2,3,4,5,6,8,11,14,17').split(',').map(Number),out=[];
for(const niv of L){let ok=0,pv=0,t=0,sal=[0,0,0];for(let i=0;i<K;i++){const nv=Math.min(10,Math.max(1,Math.round(1+niv*.2+plus)));
const run=R.neuf({niv,eq:R.BASE,niveaux:Object.fromEntries(R.BASE.map(k=>[k,nv])),cl:'g',arme:'heavy',armure:1,vil:Object.fromEntries(['house','forge','refuge','alchemy'].map(k=>[k,Math.min(5,Math.floor(niv/5))])),boni:1});let vie=1;
for(;run.salle<3&&vie;run.salle++){const g=R.combat(run);let n=0;while(!R.fini(g)&&run.me>0&&n++<60){const s=run.supers>0&&(run.salle===2||Math.random()<.3);R.tire(g,process.env.DIR?-.78+(Math.random()-.5)*.5:Math.random()*6.283,.8+.2*Math.random(),s);let q=0;while(!R.pas(g)&&q++<2400);g.E=[];t++;if(R.fini(g))break;R.finTir(g)}if(run.me<=0){vie=0;sal[run.salle]++;break}run.act=((run.act||0)+1)%4;run.me=Math.min(run.max,run.me+3+(run.vil.alchemy||0));if(Math.random()<.5)run.don.push(CAD[Math.floor(Math.random()*CAD.length)]);else run.pv.atk+=2}
ok+=vie;if(vie)pv+=run.me/run.max}out.push(`${Math.floor(niv/6)+1}-${niv%6+1} ${Math.round(ok/K*100)}% (morts ${sal.join('/')}, tirs ${(t/K).toFixed(1)}, reste ${ok?Math.round(pv/ok*100):0}%)`)}console.log(out.join('\n'));
