#!/usr/bin/env node
/* Runelift : index.html est FABRIQUÉ à partir des fichiers de src/, collés bout à bout dans l'ordre de src/ordre.txt. Rien n'est transformé.
   node scripts/build.js                  fabrique index.html
   node scripts/build.js --verifier       fabrique, puis vérifie chaque fichier (syntaxe seule, fichier oublié dans ordre.txt)
   node scripts/build.js --ou <quoi>      où est-ce ? <quoi> = nom de fonction, texte, ou numéro de ligne d'un rapport de bug (index.html:1234)
   node scripts/build.js --reprendre      index.html a été modifié à la main : reporte ces changements dans src/ */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), OUT = path.join(ROOT, 'index.html'), MARK = path.join(ROOT, '.build', 'index.sha');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const stop = m => { console.error('ERREUR : ' + m); process.exit(1); };

function parts() {
  const names = fs.readFileSync(path.join(SRC, 'ordre.txt'), 'utf8').split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean);
  const twice = names.filter((n, i) => names.indexOf(n) !== i); if (twice.length) stop('écrit deux fois dans src/ordre.txt : ' + twice.join(', '));
  let line = 1;
  return names.map(n => {
    const f = path.join(SRC, n); if (!fs.existsSync(f)) stop(`src/${n} est dans src/ordre.txt mais n'existe pas`);
    let t = fs.readFileSync(f, 'utf8'); if (t && !t.endsWith('\n')) t += '\n';
    const p = {n, t, from: line, count: t.split('\n').length - 1}; line += p.count; return p;
  });
}
const join = ps => ps.map(p => p.t).join('');
const files = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]);

function write(ps) {
  const s = join(ps); fs.writeFileSync(OUT, s); fs.mkdirSync(path.dirname(MARK), {recursive: true}); fs.writeFileSync(MARK, sha(s)); return s;
}
/* Quelqu'un a-t-il modifié index.html directement depuis la dernière fabrication ? */
function handEdited(ps) {
  if (!fs.existsSync(OUT)) return false; const h = sha(fs.readFileSync(OUT, 'utf8')); if (h === sha(join(ps))) return false;
  return !fs.existsSync(MARK) || fs.readFileSync(MARK, 'utf8').trim() !== h;
}
function check(ps) {
  const bad = [], known = new Set(ps.map(p => p.n));
  files(SRC).map(f => path.relative(SRC, f).split(path.sep).join('/')).filter(n => /\.(js|css|html)$/.test(n) && !known.has(n)).forEach(n => bad.push(`src/${n} n'est pas dans src/ordre.txt : il ne sera pas dans l'appli`));
  ps.filter(p => p.n.endsWith('.js')).forEach(p => {
    try { new vm.Script("'use strict';" + p.t, {filename: 'src/' + p.n}); } catch (e) { bad.push(String(e.stack).split('\n').slice(0, 4).join('\n')); }
    if (/<\/?script/i.test(p.t)) bad.push(`src/${p.n} contient une balise script : elle couperait la page`);
  });
  ps.filter(p => p.n.endsWith('.css')).forEach(p => { const t = p.t.replace(/\/\*[\s\S]*?\*\//g, ''), a = (t.match(/{/g) || []).length, b = (t.match(/}/g) || []).length; if (a !== b) bad.push(`src/${p.n} : ${a} accolades ouvertes, ${b} fermées`); });
  /* Deux fichiers qui déclarent le même nom : l'un écrase l'autre en silence (function) ou l'appli ne démarre pas (const, let) */
  const seen = new Map();
  const page = join(ps), loaded = [...page.matchAll(/<script src="([\w.-]+\.js)"/g)].map(m => ({n: m[1], t: fs.readFileSync(path.join(ROOT, m[1]), 'utf8')}));
  ps.filter(p => p.n.startsWith('js/')).map(p => ({n: 'src/' + p.n, t: p.t})).concat(loaded).forEach(p => p.t.split('\n').forEach((l, i) => { const m = l.match(/^(?:async\s+)?(?:function\*?|const|let|class|var)\s+([\w$]+)/); if (!m) return; const at = `${p.n}:${i + 1}`; if (seen.has(m[1])) bad.push(`« ${m[1]} » est déclaré deux fois : ${seen.get(m[1])} et ${at}`); else seen.set(m[1], at); }));
  return bad;
}
const at = (ps, line) => { const p = ps.find(p => line >= p.from && line < p.from + p.count); return p ? `src/${p.n}:${line - p.from + 1}` : null; };
function where(ps, q) {
  const m = q.match(/^(?:.*index\.html:|ligne\s*|l)?(\d{2,6})(?::\d+)?$/);
  if (m) { const w = at(ps, +m[1]); console.log(w || 'ligne hors du fichier'); if (w) console.log(join(ps).split('\n')[m[1] - 1].slice(0, 400)); return; }
  const def = new RegExp(`(?:function\\*?|const|let|class|var)\\s+${q.replace(/[^\w$]/g, '\\$&')}\\b|case\\s+'${q.replace(/[^\w$]/g, '\\$&')}'`), hits = [], uses = [];
  const all = ps.map(p => ({n: 'src/' + p.n, t: p.t})).concat(fs.readdirSync(ROOT).filter(f => f.endsWith('.js')).map(f => ({n: f, t: fs.readFileSync(path.join(ROOT, f), 'utf8')})));
  all.forEach(p => p.t.split('\n').forEach((l, i) => { if (def.test(l)) hits.push(`${p.n}:${i + 1}  ${l.trim().slice(0, 140)}`); else if (l.includes(q)) uses.push(`${p.n}:${i + 1}`); }));
  console.log(hits.length ? 'Défini ici :\n  ' + hits.slice(0, 12).join('\n  ') : 'Aucune définition trouvée.');
  if (uses.length) console.log(`Utilisé ${uses.length} fois :\n  ` + uses.slice(0, 40).join('\n  '));
}
/* Reporte dans src/ les lignes changées à la main dans index.html (différence ligne à ligne, de bas en haut) */
function takeBack(ps) {
  const tmp = path.join(ROOT, '.build', 'avant.html'); fs.mkdirSync(path.dirname(tmp), {recursive: true}); fs.writeFileSync(tmp, join(ps));
  const r = cp.spawnSync('git', ['diff', '--no-index', '--no-color', '-U0', tmp, OUT], {encoding: 'utf8', maxBuffer: 1 << 28}); if (!r.stdout) { console.log('Rien à reporter.'); return; }
  const now = fs.readFileSync(OUT, 'utf8').split('\n'), hunks = [...r.stdout.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)].map(m => ({a: +m[1], an: m[2] === undefined ? 1 : +m[2], b: +m[3], bn: m[4] === undefined ? 1 : +m[4]}));
  const L = new Map(ps.map(p => [p.n, p.t.split('\n').slice(0, -1)]));
  hunks.reverse().forEach(h => {
    const first = h.an ? h.a : Math.max(1, h.a), p = ps.find(p => first >= p.from && first < p.from + p.count); /* ajout pur : après la ligne a */
    if (!p || (h.an && h.a + h.an > p.from + p.count)) stop(`le changement des lignes ${h.a} à ${h.a + h.an - 1} touche deux fichiers : reporte-le à la main dans src/ (${at(ps, h.a)})`);
    L.get(p.n).splice(h.an ? h.a - p.from : h.a - p.from + 1, h.an, ...now.slice(h.b - 1, h.b - 1 + h.bn)); p.touched = 1;
  });
  if ([...L.values()].map(a => a.map(l => l + '\n').join('')).join('') !== fs.readFileSync(OUT, 'utf8').replace(/\n?$/, '\n')) stop('le report ne redonne pas exactement index.html : rien n\'a été écrit');
  ps.filter(p => p.touched).forEach(p => { fs.writeFileSync(path.join(SRC, p.n), L.get(p.n).map(l => l + '\n').join('')); console.log('mis à jour : src/' + p.n); });
  write(parts());
}
if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2), ps = parts();
  if (cmd === '--ou') where(ps, rest.join(' '));
  else if (cmd === '--reprendre') takeBack(ps);
  else {
    if (handEdited(ps)) stop('index.html a été modifié directement. Il est fabriqué : le code est dans src/.\n  Garder ces changements : node scripts/build.js --reprendre\n  Les jeter : supprimer index.html puis relancer');
    write(ps); const bad = cmd === '--verifier' ? check(ps) : [];
    if (bad.length) stop('\n' + bad.join('\n'));
    console.log(`index.html fabriqué (${ps.length} fichiers)` + (cmd === '--verifier' ? ', chaque fichier vérifié' : ''));
  }
}
module.exports = {parts, join, check, at};
