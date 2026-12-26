/* Fabrique recettes.json (recettes de base de l'appli, 26 déc. 2026) à partir de scripts/recettes/*.txt.
   Usage : node scripts/build_recettes.js            (écrit recettes.json, refuse au moindre problème)
           node scripts/build_recettes.js --verifier (vérifie seulement)
   Les valeurs nutritives viennent de foods-ca.json (Santé Canada, jamais modifiées) et de FD_GEN (food.js) : rien n'est écrit à la main.

   Format d'une recette (fichiers recettes-*.txt) :
     = id | Nom français | English name | sorte | repas | portions | préparation (min) | cuisson (min)
     alias quantité          (quantité en g ou ml ; « 2u » = 2 unités de l'ingrédient, ex. oeuf 2u)
     - Étape en français // Step in English
   sorte : d (à préparer d'avance), s (dessert ou collation), - (aucune). « Protéines » et « rapide » sont calculés.
   repas : 0 déjeuner, 1 dîner ou souper, 3 collation. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(__dirname, 'recettes');
const NUT = ['k', 'p', 'c', 'f', 'fi', 'su', 'na'];
const err = [];
/* Aliments de base de food.js */
const food = fs.readFileSync(path.join(ROOT, 'food.js'), 'utf8'), gi = food.indexOf('const FD_GEN = ['), gj = food.indexOf('];', gi);
const GEN = {}; for (const m of food.slice(gi, gj).matchAll(/\['([a-z0-9-]+)', '([^']*)', '([^']*)', ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)/g)) GEN[m[1]] = {k: +m[4], p: +m[5], c: +m[6], f: +m[7]};
/* Santé Canada */
const CA = JSON.parse(fs.readFileSync(path.join(ROOT, 'foods-ca.json'), 'utf8')), CAI = new Map(CA.it.map(x => [x[0], x]));
const caPer = code => { const x = CAI.get(code); if (!x) return null; const o = {}; CA.nut.forEach((k, i) => { if (NUT.includes(k) && x[5][i] != null) o[k] = x[5][i]; }); return o; };
/* Ingrédients */
const ING = {};
for (const [n, line] of fs.readFileSync(path.join(DIR, 'ingredients.txt'), 'utf8').split('\n').entries()) {
  const l = line.trim(); if (!l || l.startsWith('#')) continue;
  const [al, src, fr, en, pg, pfr, pen] = l.split('|').map(s => (s || '').trim());
  if (ING[al]) err.push(`ingrédient en double : ${al}`);
  let per = null;
  if (src === '0') per = {k: 0, p: 0, c: 0, f: 0};
  else if (src.startsWith('k:')) { per = caPer(+src.slice(2)); if (!per) err.push(`ingredients.txt:${n + 1} code Santé Canada inconnu ${src}`); }
  else if (src.startsWith('g:')) { per = GEN[src.slice(2)]; if (!per) err.push(`ingredients.txt:${n + 1} aliment de base inconnu ${src}`); }
  else err.push(`ingredients.txt:${n + 1} source illisible ${src}`);
  if (!fr || !en) err.push(`ingredients.txt:${n + 1} nom manquant`);
  ING[al] = {src, fr, en, pg: pg ? +pg : 0, pfr: pfr || '', pen: pen || '', per: per || {k: 0, p: 0, c: 0, f: 0}};
}
/* Recettes */
const R = [], ids = new Set();
const files = fs.readdirSync(DIR).filter(f => /^recettes-.*\.txt$/.test(f)).sort();
for (const f of files) {
  let cur = null; const lines = fs.readFileSync(path.join(DIR, f), 'utf8').split('\n');
  const done = () => { if (cur) R.push(cur); cur = null; };
  lines.forEach((line, i) => {
    const l = line.trim(), at = `${f}:${i + 1}`; if (!l || l.startsWith('#')) return;
    if (l.startsWith('=')) { done(); const [id, fr, en, so, me, srv, pr, ck] = l.slice(1).split('|').map(s => s.trim());
      if (!/^[a-z0-9-]+$/.test(id)) err.push(`${at} id illisible « ${id} »`); if (ids.has(id)) err.push(`${at} id en double ${id}`); ids.add(id);
      if (!['d', 's', '-', 'ds'].includes(so)) err.push(`${at} sorte « ${so} »`); if (!['0', '1', '3'].includes(me)) err.push(`${at} repas « ${me} »`);
      if (!(+srv >= 1 && +srv <= 16)) err.push(`${at} portions « ${srv} »`); if (!(+pr >= 0) || !(+ck >= 0)) err.push(`${at} temps`);
      cur = {id, fr, en, so: so === '-' ? '' : so, me: +me, srv: +srv, pr: +pr, ck: +ck, it: [], sf: [], se: [], at}; return; }
    if (!cur) { err.push(`${at} ligne hors recette`); return; }
    if (l.startsWith('-')) { const [a, b] = l.slice(1).split('//').map(s => (s || '').trim()); if (!a || !b) err.push(`${at} étape sans anglais`); cur.sf.push(a); cur.se.push(b); return; }
    const m = l.match(/^([a-z0-9-]+)\s+([\d.]+)(u?)$/); if (!m) { err.push(`${at} ingrédient illisible « ${l} »`); return; }
    const g = ING[m[1]]; if (!g) { err.push(`${at} ingrédient inconnu « ${m[1]} »`); return; }
    if (m[3] && !g.pg) { err.push(`${at} « ${m[1]} » n'a pas d'unité`); return; }
    cur.it.push([m[1], m[3] ? Math.round(+m[2] * g.pg * 10) / 10 : +m[2], m[3] ? +m[2] : 0]);
  });
  done();
}
/* Valeurs par portion et contrôles de bon sens */
const out = R.map(r => {
  const t = {k: 0, p: 0, c: 0, f: 0, fi: 0, su: 0, na: 0};
  r.it.forEach(([a, g]) => { const p = ING[a].per; NUT.forEach(k => { if (p[k] != null) t[k] += p[k] * g / 100; }); });
  const s = {}; NUT.forEach(k => { s[k] = Math.round(t[k] / r.srv * (k === 'k' || k === 'na' ? 1 : 10)) / (k === 'k' || k === 'na' ? 1 : 10); });
  const tags = r.so + (s.p >= 25 || (s.k > 0 && s.p * 4 / s.k >= .3 && s.p >= 15) ? 'p' : '') + (r.pr + r.ck <= 15 ? 'r' : '');
  if (r.it.length < 2) err.push(`${r.at} ${r.id} : moins de 2 ingrédients`);
  if (r.sf.length < 2) err.push(`${r.at} ${r.id} : moins de 2 étapes`);
  if (!(s.k >= 60 && s.k <= 1100)) err.push(`${r.at} ${r.id} : ${s.k} kcal par portion`);
  const mk = s.p * 4 + s.c * 4 + s.f * 9; if (s.k > 0 && Math.abs(mk - s.k) / s.k > .25) err.push(`${r.at} ${r.id} : macros (${Math.round(mk)}) loin des kcal (${s.k})`);
  if (r.so.includes('d') && r.srv < 4) err.push(`${r.at} ${r.id} : recette d'avance de moins de 4 portions`);
  return [r.id, r.fr, r.en, tags, r.me, r.srv, r.pr, r.ck, r.it, r.sf, r.se, NUT.map(k => s[k])];
});
const used = new Set(R.flatMap(r => r.it.map(x => x[0])));
const ing = {}; Object.keys(ING).filter(a => used.has(a)).forEach(a => { const g = ING[a]; ing[a] = [g.src, g.fr, g.en, g.pg, g.pfr, g.pen]; });
if (err.length) { console.error(err.slice(0, 60).join('\n') + (err.length > 60 ? `\n… et ${err.length - 60} autres` : '')); process.exit(1); }
const res = {v: 1, src: ['Valeurs : Santé Canada, Fichier canadien sur les éléments nutritifs', 'Values: Health Canada, Canadian Nutrient File'], nut: NUT, ing, r: out};
const cnt = k => out.filter(r => r[3].includes(k)).length;
const sum = `${out.length} recettes (${cnt('p')} protéinées, ${cnt('d')} d'avance, ${cnt('r')} rapides, ${cnt('s')} desserts ou collations ; déjeuners ${out.filter(r => r[4] === 0).length}, repas ${out.filter(r => r[4] === 1).length}, collations ${out.filter(r => r[4] === 3).length}), ${Object.keys(ing).length} ingrédients`;
if (process.argv.includes('--verifier')) { console.log('Recettes OK : ' + sum); process.exit(0); }
fs.writeFileSync(path.join(ROOT, 'recettes.json'), JSON.stringify(res));
console.log('recettes.json : ' + sum + `, ${Math.round(fs.statSync(path.join(ROOT, 'recettes.json')).size / 1024)} Ko`);
