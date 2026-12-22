#!/usr/bin/env node
/* Publie le travail de cette conversation, même si d'autres conversations publient en même temps.
   node scripts/publier.js              numéro de version, nouveautés, journal, tests rapides, envoi sur main
   node scripts/publier.js --essai      montre ce qui serait fait, sans rien envoyer
   Avant : committer son travail (code + note dans a-publier/). Sans note, rien ne change pour les joueurs : refusé si du code de l'appli a changé.
   Le vrai feu vert reste GitHub : « Vérification Runelift » passe tous les tests, puis met en ligne. */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), P = f => path.join(ROOT, f), rd = f => fs.readFileSync(P(f), 'utf8'), wr = (f, s) => fs.writeFileSync(P(f), s);
const NOTES = 'a-publier', LIST = 'src/js/commun/nouveautes-liste.js', KEEP = 30;
const git = (...a) => cp.execFileSync('git', a, {cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
const stop = m => { console.error('ARRÊT : ' + m); process.exit(1); };
/* Fichiers qui changent quelque chose pour les joueurs */
const live = f => !/^(\.|tests\/|scripts\/|hosting\/|a-publier\/|firestore\.rules|firebase\.json)|\.md$/.test(f);

function notes() {
  if (!fs.existsSync(P(NOTES))) return [];
  return fs.readdirSync(P(NOTES)).filter(f => f.endsWith('.md')).sort().map(f => {
    const o = {f, type: 'nouveau', fr: [], en: [], journal: []};
    rd(`${NOTES}/${f}`).split('\n').forEach(l => { const m = l.match(/^\s*(type|fr|en|journal)\s*:\s*(.+)$/); if (!m) { if (l.trim()) stop(`${NOTES}/${f} : ligne non comprise « ${l.trim().slice(0, 60)} » (voir a-publier/LISEZ-MOI.txt)`); return; } if (m[1] === 'type') o.type = m[2].trim(); else o[m[1]].push(m[2].trim()); });
    if (!o.fr.length || o.fr.length !== o.en.length) stop(`${NOTES}/${f} : il faut autant de lignes « fr: » que de lignes « en: » (au moins une)`);
    if (!/^(nouveau|correctif)$/.test(o.type)) stop(`${NOTES}/${f} : type « nouveau » ou « correctif »`);
    return o;
  });
}
const nextV = (v, ns) => { const [a, b, c] = v.split('.').map(Number); return ns.every(n => n.type === 'correctif') ? `${a}.${b}.${c + 1}` : `${a}.${b + 1}.0`; };
const today = () => new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Toronto'}).format(new Date());

function release(ns) {
  const V = JSON.parse(rd('version.json')), old = V.v, now = nextV(old, ns), d = today();
  /* v12.286-beta suit le numéro ; un affichage choisi par le propriétaire (« 1.0 ») ne bouge pas tout seul */
  const disp = /^v\d+\.\d+-beta$/.test(V.display) ? `v${now.split('.').slice(0, 2).join('.')}-beta` : V.display;
  wr('version.json', JSON.stringify({v: now, display: disp}) + '\n');
  const cfg = rd('runelift-config.js').replace(/(const APP_DISPLAY_VERSION = ')[^']*/, '$1' + disp).replace(/(const APP_VERSION = ')[^']*/, '$1' + now); wr('runelift-config.js', cfg);
  wr('src/page/tete.html', rd('src/page/tete.html').replace(/(<meta name="rl-page" content=")[^"]*/, '$1' + now));
  const src = rd(LIST), head = src.slice(0, src.indexOf('const CHANGELOG')), box = {APP_VERSION: old, APP_DISPLAY_VERSION: V.display};
  const all = vm.runInNewContext(src.slice(src.indexOf('[', src.indexOf('const CHANGELOG')), src.lastIndexOf(']') + 1), box);
  all.unshift({v: now, display: disp, d, fr: ns.flatMap(n => n.fr), en: ns.flatMap(n => n.en)});
  const line = (c, i) => i ? '  ' + JSON.stringify(c) : `  {v: APP_VERSION, display: APP_DISPLAY_VERSION, d: '${c.d}', fr: ${JSON.stringify(c.fr)}, en: ${JSON.stringify(c.en)}}`;
  wr(LIST, head + `const CHANGELOG = [ // ${KEEP} dernières versions ; les autres sont dans changelog.json, chargé à l'ouverture des Nouveautés\n` + all.slice(0, KEEP).map(line).join(',\n') + '\n];\n');
  if (all.length > KEEP) { const was = JSON.parse(rd('changelog.json')), have = new Set(was.map(c => c.v)); wr('changelog.json', '[\n' + all.slice(KEEP).filter(c => !have.has(c.v)).concat(was).map(c => JSON.stringify(c)).join(',\n') + '\n]\n'); }
  const j = ns.map(n => n.journal.join(' ') || n.fr.join(' ')).join(' ; ').replace(/\|/g, '/'); wr('.claude/journal.md', rd('.claude/journal.md').replace(/\n*$/, '\n') + `| ${d} | ${now} | Claude | ${j} |\n`);
  ns.forEach(n => fs.unlinkSync(P(`${NOTES}/${n.f}`)));
  return {old, now};
}
module.exports = {notes, nextV, release, live, KEEP};
if (require.main !== module) return;

const dry = process.argv.includes('--essai');
if (git('status', '--porcelain')) stop('il reste des changements non committés (git status)');
const startAt = git('rev-parse', 'HEAD');
for (let i = 1; i <= 4; i++) {
  git('fetch', '-q', 'origin', 'main');
  try { git('rebase', 'origin/main'); } catch (e) { stop('une autre conversation a changé les mêmes lignes. Règle le conflit (git status, garder LES DEUX changements), « git rebase --continue », puis relance.'); }
  const changed = git('diff', '--name-only', 'origin/main', 'HEAD').split('\n').filter(Boolean), ns = notes();
  if (!changed.length && !ns.length) stop('rien à publier');
  const app = changed.filter(live); if (app.length && !ns.length) stop(`l'appli change (${app.slice(0, 4).join(', ')}…) mais il n'y a pas de note dans a-publier/ : les joueurs ne recevraient pas la mise à jour`);
  const before = git('rev-parse', 'HEAD'), undo = () => { git('reset', '-q', '--hard', before); };
  let r = null; if (ns.length) r = release(ns);
  const run = (c, a) => cp.spawnSync(c, a, {cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28});
  let b = run('node', ['scripts/build.js', '--verifier']); if (b.status) { undo(); stop(b.stderr); }
  b = run('python3', ['scripts/check_syntax.py']); if (b.status || !/OK/.test(b.stdout)) { undo(); stop('syntaxe : ' + b.stdout + b.stderr); }
  b = run('node', ['--test', ...fs.readdirSync(P('tests')).filter(f => f.endsWith('.test.js')).map(f => 'tests/' + f)]); if (b.status) { undo(); stop('tests rapides :\n' + b.stdout.split('\n').filter(l => /^\s*not ok|Error|expected|actual/.test(l)).slice(0, 25).join('\n')); }
  if (dry) { console.log(r ? `${r.old} → ${r.now}` : 'sans numéro de version (notes ou tests seulement)'); undo(); run('node', ['scripts/build.js']); console.log('Essai seulement : rien n\'a été envoyé.'); break; }
  if (r) { git('add', '-A'); git('commit', '-q', '-m', `${r.now} : ${ns.map(n => n.fr[0]).join(' ; ').slice(0, 160)}\n\nCo-Authored-By: Claude <noreply@anthropic.com>`); }
  try { git('push', '-q', 'origin', 'HEAD:main'); } catch (e) {
    if (i === 4) { undo(); stop('envoi refusé 4 fois : ' + e.stderr); }
    undo(); console.log('Une autre conversation vient de publier : je reprends son travail et je renumérote.'); continue; }
  console.log((r ? `Envoyé : ${r.now}` : 'Envoyé (sans nouvelle version)') + '. Rien n\'est en ligne avant la fin de « Vérification Runelift » :\n  node scripts/en-ligne.js'); break;
}
