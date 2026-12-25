#!/usr/bin/env node
/* 12.208.0 : fait les phrases des familiers à partir de scripts/voix/<préfixe>.txt.
   Sorties : fam/voix/<préfixe>.json (phrases par moment) et le bloc FICHES de fam-voice.js (trait, légende, fiche pour le Coach).
   Usage : node scripts/build_voix.js          (écrit)
           node scripts/build_voix.js --check  (vérifie seulement que tout est à jour ; sortie 1 sinon)

   Format d'un fichier source :
     id: panda                         identifiant du familier dans COMP
     trait: français | anglais         son caractère en une ligne
     lore: français | anglais          sa légende (bouton « Lire sa légende »)
     persona: français | anglais       consignes pour le Coach IA (manie, façon de parler)
     [rest]                            un moment, pour tous les stades
     [rest 1] [rest 2] [rest 3]        bébé, jeune, adulte (combinables : [set 23] = jeune et adulte)
     Une phrase | Its English line     une phrase par ligne ; trous possibles : {seances} {jours} {ex}
     # commentaire                     ignoré */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(__dirname, 'voix'), OUT = path.join(ROOT, 'fam', 'voix'), FV = path.join(ROOT, 'fam-voice.js');
const MOMENTS = ['rest', 'set', 'pr', 'start', 'last', 'end', 'big', 'back', 'night', 'morn', 'cd_start', 'cd_step', 'cd_mid', 'cd_end', 'st_start', 'st_end', 'med_pre', 'med_end',
  'dj_enter', 'dj_door', 'dj_elite', 'dj_boss', 'dj_big', 'dj_low', 'dj_ko', 'dj_win', 'dj_leg', 'dj_camp', 'dj_lose', 'dj_end', 'rd_start', 'rd_boss', 'rd_end', 'pet', 'pet_ami', 'evo_pre', 'evo_post', 'hatch', 'rename', 'pen'];
const HOLES = ['seances', 'jours', 'ex'];
const holesOf = s => (s.match(/\{(\w+)\}/g) || []).map(x => x.slice(1, -1)).sort().join(',');

function parse(file) {
  const txt = fs.readFileSync(file, 'utf8'), name = path.basename(file, '.txt'), errs = [], out = {p: name, m: {}};
  let cur = null, mask = 7;
  txt.split(/\r?\n/).forEach((raw, i) => {
    const l = raw.trim(), at = `${name}.txt:${i + 1}`;
    if (!l || l.startsWith('#')) return;
    let m = l.match(/^\[([a-z_]+)(?:\s+([123]+))?\]$/);
    if (m) { if (!MOMENTS.includes(m[1])) errs.push(`${at} moment inconnu « ${m[1]} »`); cur = m[1]; mask = m[2] ? [...m[2]].reduce((a, d) => a | (1 << (+d - 1)), 0) : 7; out.m[cur] = out.m[cur] || []; return; }
    m = l.match(/^(id|trait|lore|persona):\s*(.*)$/);
    if (m && !cur) { if (m[1] === 'id') out.id = m[2].trim(); else { const p = m[2].split(' | '); if (p.length !== 2 || !p[0].trim() || !p[1].trim()) errs.push(`${at} ${m[1]} : il faut « français | anglais »`); out[m[1]] = p.map(x => x.trim()); } return; }
    if (!cur) { errs.push(`${at} ligne hors d'un moment`); return; }
    const p = l.split(' | ');
    if (p.length !== 2 || !p[0].trim() || !p[1].trim()) { errs.push(`${at} il faut « français | anglais »`); return; }
    const [fr, en] = p.map(x => x.trim());
    const bad = (fr.match(/\{(\w+)\}/g) || []).concat(en.match(/\{(\w+)\}/g) || []).map(x => x.slice(1, -1)).filter(k => !HOLES.includes(k));
    if (bad.length) errs.push(`${at} trou inconnu {${bad[0]}}`);
    if (holesOf(fr) !== holesOf(en)) errs.push(`${at} trous différents entre le français et l'anglais`);
    if (out.m[cur].some(x => x[0] === fr)) errs.push(`${at} phrase en double dans [${cur}] : ${fr}`);
    out.m[cur].push(mask === 7 ? [fr, en] : [fr, en, mask]);
  });
  ['id', 'trait', 'lore', 'persona'].forEach(k => { if (!out[k]) errs.push(`${name}.txt : « ${k}: » manque`); });
  return {out, errs};
}
function build() {
  const files = fs.readdirSync(SRC).filter(f => f.endsWith('.txt')).sort(), all = [], errs = [];
  files.forEach(f => { const r = parse(path.join(SRC, f)); all.push(r.out); errs.push(...r.errs); });
  const json = {}, fiches = {};
  all.forEach(x => { json[x.p] = JSON.stringify({v: 1, id: x.id, m: x.m}); fiches[x.id] = {p: x.p, trait: x.trait, lore: x.lore, persona: x.persona}; });
  const block = `/* FICHES:début (fait par scripts/build_voix.js, ne pas modifier à la main) */\n  const FICHES = ${JSON.stringify(fiches)};\n  /* FICHES:fin */`;
  return {json, block, errs, all};
}
if (require.main === module) {
  const check = process.argv.includes('--check'), {json, block, errs, all} = build();
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  const fv = fs.readFileSync(FV, 'utf8'), fv2 = fv.replace(/\/\* FICHES:début[\s\S]*?\/\* FICHES:fin \*\//, block);
  let stale = fv2 !== fv;
  if (!fs.existsSync(OUT)) { if (check) stale = true; else fs.mkdirSync(OUT, {recursive: true}); }
  for (const [p, s] of Object.entries(json)) { const f = path.join(OUT, p + '.json'); const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; if (old !== s) { stale = true; if (!check) fs.writeFileSync(f, s); } }
  if (check) { if (stale) { console.error('Voix des familiers pas à jour : lance node scripts/build_voix.js'); process.exit(1); } console.log('Voix à jour'); }
  else { if (fv2 !== fv) fs.writeFileSync(FV, fv2); console.log(all.map(x => `${x.p} : ${Object.values(x.m).reduce((a, l) => a + l.length, 0)} phrases`).join('\n')); }
}
module.exports = {parse, build, MOMENTS, HOLES};
