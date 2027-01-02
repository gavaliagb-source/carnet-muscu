/* vérifications rapides des règles : node simtest.js */
const R = require('./moteur.js'), T = require('./timbres.js'), A = require('assert');
const copie = o => JSON.parse(JSON.stringify(o));
/* la même graine donne la même partie, et une copie JSON joue pareil que l'original */
const joue = s => { const r = R.neuf({niv: 11, eq: R.BASE, niveaux: {}, cl: 'g', arme: 'heavy', graine: s}); let g = R.combat(r); for (let i = 0; i < 6 && !R.fini(g) && r.me > 0; i++) { if (i === 2) g = copie(g); R.tire(g, -1.2 - i * .17, .9, i === 3); let n = 0; while (!R.pas(g) && n++ < 3000); if (!R.fini(g)) R.finTir(g); } return [g.run.me, g.run.degats, g.M.map(m => m.hp)]; };
A.deepEqual(joue(42), joue(42));
/* chaque niveau, chaque salle : rien ne se chevauche, tout est dans le terrain, aucune valeur absente */
for (let niv = 0; niv < 30; niv++) for (const nuit of [0, 1]) for (let s = 0; s < 3; s++) for (let k = 0; k < 15; k++) { const r = R.neuf({niv, nuit, eq: R.BASE, niveaux: {}, cl: 'g', arme: 'bow', graine: k * 99 + s}); r.salle = s; const g = R.combat(r); A(g.M.length); for (const m of g.M) { A(m.hp > 0 && m.c > 0 && Number.isFinite(m.n)); A(m.x > R.MUR && m.x < R.W - R.MUR && m.y > R.MUR && m.y < R.H - R.MUR); } for (const a of g.A) for (const o of g.O) if (o.r) A(Math.hypot(a.x - o.x, a.y - o.y) > a.r + o.r - 1, `niveau ${niv} ${o.k}`); for (const m of g.M) for (const o of g.O) if (o.r) A(Math.hypot(m.x - o.x, m.y - o.y) > o.r, `niveau ${niv} ${o.k} sous ${m.k}`); }
/* les règles du défi et l'aide après une défaite */
A.equal(R.neuf({eq: R.BASE, loi: 'supers'}).supers, 3); A.equal(R.neuf({eq: R.BASE, loi: 'faible'}).pv.crit, 5); A.equal(R.neuf({eq: R.BASE, aide: 9}).me - R.neuf({eq: R.BASE}).me, 12);
for (const n of T.noms) A(T.rend(n, 22050).every(Number.isFinite), n);
console.log('tout est bon');
