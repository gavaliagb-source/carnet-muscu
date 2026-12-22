#!/usr/bin/env node
/* URGENCE : remettre l'appli comme à une version d'avant, sous un nouveau numéro (sinon les téléphones ne la prendraient pas).
   node scripts/retour.js                 liste les versions publiées
   node scripts/retour.js 12.287.0        prépare le retour (commit local) ; ensuite : node scripts/publier.js
   Depuis un téléphone : GitHub > Actions > « Revenir à une version d'avant » > Run workflow.
   Ne touche ni aux notes, ni aux scripts, ni aux règles Firebase, ni aux données des joueurs. Le travail retiré reste dans l'historique : « git revert » du commit de retour le remet. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), git = (...a) => cp.execFileSync('git', a, {cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28}).trim(), stop = m => { console.error('ARRÊT : ' + m); process.exit(1); };
git('fetch', '-q', '--force', 'origin', 'refs/tags/v*:refs/tags/v*'); /* pas « android-test », une marque qui bouge à chaque APK */ const want = (process.argv[2] || '').replace(/^v/, '');
if (!want) { console.log(git('tag', '--list', 'v*', '--sort=-creatordate', '--format=%(refname:short)  %(creatordate:short)').split('\n').slice(0, 20).join('\n') || 'aucune version marquée'); process.exit(0); }
if (!/^\d+\.\d+\.\d+$/.test(want)) stop('écris un numéro comme 12.287.0');
const tag = 'v' + want; try { git('rev-parse', '--verify', tag + '^{commit}'); } catch (e) { stop(`la version ${want} n'est pas marquée. Liste : node scripts/retour.js`); }
if (git('status', '--porcelain')) stop('il reste des changements non committés');
const {live} = require('./publier.js'), files = r => git('ls-tree', '-r', '--name-only', '-z', r).split('\0').filter(Boolean);
/* Nouveautés et numéro : gardés tels qu'aujourd'hui, publier.js écrira la suite */
const KEEPNOW = new Set(['version.json', 'runelift-config.js', 'changelog.json', 'src/js/commun/nouveautes-liste.js', 'src/page/tete.html']);
const back = f => (live(f) || /^tests\//.test(f)) && !KEEPNOW.has(f), old = files(tag), oldSet = new Set(old), diff = new Set(git('diff', '--name-only', '--no-renames', '-z', tag, 'HEAD').split('\0'));
if (!oldSet.has('src/ordre.txt')) stop('cette version date d\'avant le découpage en src/ : la branche « sauvegarde-12.286.0 » la contient, à remettre à la main');
const put = old.filter(f => back(f) && diff.has(f)), del = files('HEAD').filter(f => back(f) && !oldSet.has(f));
for (let i = 0; i < put.length; i += 200) git('checkout', tag, '--', ...put.slice(i, i + 200));
for (let i = 0; i < del.length; i += 200) git('rm', '-q', '--', ...del.slice(i, i + 200));
/* version de la page : le reste de tete.html (balises, politique) revient aussi */
const head = git('show', tag + ':src/page/tete.html') + '\n', v = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).v; fs.writeFileSync(path.join(ROOT, 'src/page/tete.html'), head.replace(/(<meta name="rl-page" content=")[^"]*/, '$1' + v));
if (!put.length && !del.length) stop('l\'appli est déjà comme à cette version');
fs.readdirSync(path.join(ROOT, 'a-publier')).filter(f => f.endsWith('.md')).forEach(f => fs.unlinkSync(path.join(ROOT, 'a-publier', f)));
fs.writeFileSync(path.join(ROOT, 'a-publier', 'infra-retour.md'), `type: correctif\nfr: Correction rapide : une nouveauté qui causait un problème est retirée le temps de la réparer\nen: Quick fix: a new feature that caused a problem has been removed while we repair it\njournal: RETOUR à l'état de la ${want} (scripts/retour.js). Pour remettre le travail retiré une fois réparé : git revert de ce commit de retour\n`);
git('add', '-A'); git('commit', '-q', '-m', `Retour à l'état de la ${want}`);
console.log(`${put.length} fichiers remis, ${del.length} retirés. Il reste à lancer : node scripts/publier.js`);
