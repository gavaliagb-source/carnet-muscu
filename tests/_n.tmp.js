const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'fr-CA'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/^https:\/\//,r=>r.abort());
await p.addInitScript(()=>{localStorage.setItem('carnet-muscu-v1',JSON.stringify({settings:{onboarded:true,lang:'fr',unit:'lb',newsDay:'2099-01-01',obAsk:true,tour:{main:1,wo:1}}}))});
await p.goto('http://localhost:8770/');await p.waitForTimeout(2500);
await p.evaluate(()=>{try{obClose()}catch(e){};closeAll();S.settings.lang='fr';try{applyLang()}catch(e){};const d=fdToday();
 const F=(id,n,k,p,c,f,m,q=100,ul='g',ug=1)=>({id,n,m,ref:'x'+id,per:{k,p,c,f},q,ul,ug});
 FD().log[d]=[F('a','Gruau',30,13,60,7,0,80),F('b','Lait 2%',50,3.4,5,2,0,250,'ml'),F('c','Poitrine de poulet',165,31,0,3.6,1,200),F('d','Riz blanc cuit',130,2.7,28,0.3,1,180),F('e','Pomme',52,0.3,14,0.2,3,150)];
 for(let i=1;i<6;i++)FD().log[fdShift(d,-i)]=[F('z'+i,'Pâtes',150,5,30,1,1,200)];save();setRoot('train');go('food',{d});render();});
const shots=[['n1',()=>{}],['n2',()=>window.scrollTo(0,900)],['n3',()=>window.scrollTo(0,1800)],['n4',()=>{window.scrollTo(0,0);fdAdd(fdToday(),1)}],['n5',()=>{closeAll();go('foodmine');}],['n6',()=>{closeAll();go('foodh');}],['n7',()=>{closeAll();stack.length=1;go('food',{d:fdToday()});fdGoalOpen();}],['n8',()=>{closeAll();fdOptOpen();}],['n9',()=>{closeAll();fdNutOpen(fdToday());}],['n10',()=>{closeAll();go('foodm',{d:fdToday(),m:1});}]];
for(const [n,f] of shots){await p.evaluate(f);await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'});}
console.log(errs);await b.close();})();
