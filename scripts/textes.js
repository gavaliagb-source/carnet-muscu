/* Relire et corriger les textes de l'appli sans toucher au code autour (règles d'écriture : .claude/textes.md).
   node scripts/textes.js sortir <dossier>          une ligne par texte et par fichier : numéro ⇥ français ⇥ anglais
   node scripts/textes.js corriger <fichier.tsv>    lignes : fichier ⇥ ancien texte ⇥ nouveau texte (tels qu'écrits dans le code, entre les guillemets)
   node scripts/textes.js verifier                  mots et écritures interdits (aussi joué par tests/textes.test.js) */
const fs = require('fs'), path = require('path'), cp = require('child_process'), ROOT = path.join(__dirname, '..');
const files = () => cp.execSync("git ls-files --cached --others --exclude-standard 'src/js/**/*.js' '*.js'", {cwd: ROOT}).toString().trim().split('\n').filter(f => !/^(tests|scripts|vendor)\/|\.min\.js$|eslint/.test(f) && fs.existsSync(path.join(ROOT, f)));
let acorn; const ac = () => acorn = acorn || require('acorn');
const isS = n => n && ((n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral');
/* Toutes les paires (français, anglais) : T(a, b), t(a, b), et les listes ['a', 'b'] où le premier est français */
function pairs(f) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); let ast; try { ast = ac().parse(s, {ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true}); } catch (e) { ast = ac().parse(s, {ecmaVersion: 'latest', sourceType: 'module'}); }
  const out = [], lit = n => s.slice(n.start + 1, n.end - 1), leafs = n => !n ? [] : isS(n) ? [n] : n.type === 'ConditionalExpression' ? [...leafs(n.consequent), ...leafs(n.alternate)] : n.type === 'BinaryExpression' && n.operator === '+' ? [...leafs(n.left), ...leafs(n.right)] : [];
  const walk = n => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(walk); return; } if (!n.type) return;
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && ['T', 't', 'tr', 'nT'].includes(n.callee.name) && n.arguments.length >= 2) { const a = leafs(n.arguments[0]), b = leafs(n.arguments[1]); if (a.length || b.length) out.push([a.map(lit).join(' ¦ '), b.map(lit).join(' ¦ '), n.start]); }
    if (n.type === 'ArrayExpression') { const E = n.elements; for (let i = 0; i + 1 < E.length; i++) if (isS(E[i]) && isS(E[i + 1])) { const a = lit(E[i]), b = lit(E[i + 1]); if (/[a-zà-ÿ]{3}/i.test(a) && /[a-z]{3}/i.test(b) && a !== b && (/[ ’'éèàêôûç]/.test(a) || /^[A-ZÉÀÊ]/.test(a)) && !/^[\w-]+$/.test(a + b) || (/^[A-ZÉÀÊ][a-zà-ÿ]+$/.test(a) && /^[A-Z][a-z]+$/.test(b))) { out.push([a, b, E[i].start]); i++; } } }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k]); };
  walk(ast); return out;
}
/* Mots et écritures qui ne doivent pas revenir. Les demandes envoyées à l'IA, les textes de code et les personnages (fam-voice.js) ne sont pas jugés. */
const FR = [[/(?<!\p{L})(?:reps?|réps)(?!\p{L})/iu, 'répétitions (« rép. » si la place manque)'], [/\b(?:drop ?sets?)\b/i, 'série dégressive'], [/\btop s[ée]ts?\b|\btop série\b/i, 'meilleure série'], [/\bdeload\b/i, 'semaine de décharge'], [/\bbatch\b/i, 'recette'], [/\bexos?\b/i, 'exercices'], [/\bstats\b/i, 'statistiques'], [/\ble cell\b|\bdu cell\b/i, 'téléphone'], [/\bruns?\b/i, 'descente (Donjon)'], [/\bbuilds?\b/i, 'équipement enregistré'], [/\btags?\b/i, 'insigne'], [/\binfos\b/i, 'renseignements'], [/\btoutes? seules?\b(?! (?:série|séance|réussite)|\.)|\btout seuls?\b/i, 'automatiquement'], [/\bpas réussi\b/i, 'Échec'], [/[^\s«»:!?…–—×·|}]\s[!?](?![\p{L}«(])/u, 'pas d’espace avant ? et !']];
const EN = [[/\b(?:armour|colour|favourite|kilometre|centre|grey|travelling)\b/i, 'orthographe américaine'], [/\bbatch\b/i, 'recipe'], [/\bby (?:itself|themselves)\b/i, 'automatically'], [/\bdeload\b(?! week)/, 'deload week']];
const PROMPT = /ROUTINE:|MESURES|Résumé calculé|en texte brut|\\bRIR 1-2|avec mes vrais chiffres|Analyse vidéo de ma|\\n-|Réponds|Answer|Reply in|dans ce format|\bbloc [A-Z]{4}|\|/, OKF = [/exos.*\.js|restos\.js|bibliotheque\.js|fam-voice\.js|import-export\.js/];
function check() {
  const bad = [];
  for (const f of files()) { if (OKF.some(r => r.test(f)) || f === 'i18n-en.js' || /nouveautes-liste/.test(f)) continue; for (const [a, b] of pairs(f)) { if (PROMPT.test(a) || a.length > 900) continue; const x = a.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, 'x').replace(/<[^>]*>/g, ''), y = b.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, 'x'); if (!/[a-zà-ÿ]{2}/i.test(x)) continue;
    for (const [r, w] of FR) if (r.test(x)) bad.push(`${f} : « ${a.slice(0, 110)} » → ${w}`);
    for (const [r, w] of EN) if (r.test(y)) bad.push(`${f} : “${b.slice(0, 110)}” → ${w}`); } }
  return bad;
}
module.exports = {files, pairs, check, ROOT};
if (require.main === module) {
  const [, , c, a] = process.argv;
  if (c === 'sortir') { let n = 0, z = 0; fs.mkdirSync(a, {recursive: true}); const seen = new Set(); for (const f of files()) { const P = pairs(f).filter(([x, y]) => { const k = x + '\t' + y; if (seen.has(k) || !/[a-zà-ÿ]{2}/i.test(x.replace(/\$\{[^}]*\}/g, ''))) return false; seen.add(k); return true; }); if (!P.length) continue; n += P.length; const t = P.map(([x, y], i) => `${i}\t${x.replace(/\n/g, '\\n')}\t${y.replace(/\n/g, '\\n')}`).join('\n'); z += t.length; fs.writeFileSync(path.join(a, f.replace(/\//g, '__') + '.tsv'), t); } console.log(n, 'textes,', z, 'caractères'); }
  else if (c === 'verifier') { const b = check(); b.forEach(x => console.log(x)); console.log(b.length ? b.length + ' à corriger' : 'Textes : rien à corriger'); process.exit(b.length ? 1 : 0); }
  else if (c === 'corriger') { let ok = 0, bad = 0; const M = new Map(); fs.readFileSync(a, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')).forEach(l => { const [f, o, w] = l.split('\t'); if (!w) { console.log('ligne incomplète :', l.slice(0, 90)); bad++; return; } M.set(f, [...(M.get(f) || []), [o, w]]); });
    for (const [f, L] of M) { const p = path.join(ROOT, f); let s = fs.readFileSync(p, 'utf8'); for (const [o, w] of L) { const k = s.split(o).length - 1; if (!k) { console.log('introuvable', f, ':', o.slice(0, 80)); bad++; continue; } s = s.split(o).join(w); ok += k; } fs.writeFileSync(p, s); } console.log(ok, 'corrections,', bad, 'à revoir'); }
}
