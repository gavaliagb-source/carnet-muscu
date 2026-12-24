const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const {parts, join, check} = require('../scripts/build.js'), DOM = JSON.parse(rd('src/domaines.json'));

/* 12.287.0 : le rangement en domaines reste vrai même si plusieurs conversations travaillent en même temps */
test('index.html correspond exactement à src/, chaque fichier est rangé et valide', () => {
  const ps = parts(); assert.equal(rd('index.html'), join(ps), 'lancer : node scripts/build.js'); assert.deepEqual(check(ps), []);
});
test('Chaque domaine a son dossier, sa fiche et son audit ; chaque fichier appartient à un seul domaine', () => {
  const dirs = fs.readdirSync(path.join(ROOT, 'src/js')); dirs.forEach(d => assert.ok(DOM[d], `src/js/${d} : domaine inconnu de src/domaines.json`));
  Object.keys(DOM).forEach(d => ['domaines', 'audits'].forEach(k => assert.ok(fs.existsSync(path.join(ROOT, '.claude', k, d + '.md')), `.claude/${k}/${d}.md manque`)));
  const own = Object.values(DOM).flatMap(o => o.racine); assert.equal(new Set(own).size, own.length, 'un fichier dans deux domaines');
  assert.deepEqual(fs.readdirSync(ROOT).filter(f => f.endsWith('.js')).filter(f => !own.includes(f)), [], 'fichier JS sans domaine dans src/domaines.json');
});
test('Tout fichier JS chargé par la page marche hors ligne (FILES de sw.js)', () => {
  const sw = rd('sw.js'); [...rd('index.html').matchAll(/<script src="([\w.-]+\.js)"/g)].forEach(m => assert.ok(sw.includes(`'./${m[1]}'`), m[1] + ' manque dans FILES'));
});
test('Les audits ne citent que des fonctions et des tests qui existent', () => {
  const code = parts().map(p => p.t).join('') + fs.readdirSync(ROOT).filter(f => f.endsWith('.js')).map(rd).join('') + rd('firestore.rules'), words = new Set(code.match(/[A-Za-z_$][\w$]*/g)), bad = [];
  Object.keys(DOM).forEach(d => { const t = rd(`.claude/audits/${d}.md`).split('<!-- mesure -->')[0].split('## Trouvé')[0];
    for (const m of t.matchAll(/`([^`]+)`/g)) { const x = m[1]; if (/^(tests|scripts|src|assets)\/[\w./-]+$/.test(x)) { if (!fs.existsSync(path.join(ROOT, x))) bad.push(`${d} : ${x}`); } else if (/^[A-Za-z_$][\w$]*(\.[\w$]+)*(\(\))?$/.test(x) && !/\.(js|json|md|rules|html|yml)$/.test(x)) { x.replace('()', '').split('.').forEach(w => { if (!words.has(w)) bad.push(`${d} : ${x}`); }); } } });
  assert.deepEqual(bad, []);
});
test('Publication : numéro suivant et notes', () => {
  const {nextV, notes, live} = require('../scripts/publier.js');
  assert.equal(nextV('12.287.3', [{type: 'nouveau'}, {type: 'correctif'}]), '12.288.0'); assert.equal(nextV('12.287.3', [{type: 'correctif'}]), '12.287.4');
  assert.ok(live('coach.js') && live('src/js/cardio/plans-cardio.js') && live('assets/rf/feu.webp')); assert.ok(!live('tests/a.js') && !live('CLAUDE.md') && !live('.claude/ponts.md'));
  assert.ok(Array.isArray(notes()));
});
test('CLAUDE.md reste court : chaque conversation le lit en entier', () => { assert.ok(rd('CLAUDE.md').length < 12000, 'mettre le détail dans la fiche du domaine'); assert.ok(rd('STATUS.md').split('\n').length <= 80); });
