#!/usr/bin/env node
/* Cherche les vraies fautes dans TOUTE l'appli d'un coup (src/js et fichiers JS de la racine, collés comme dans la page) :
   nom qui n'existe pas (fonction renommée ou retirée par une autre conversation), « case » en double, code impossible à atteindre…
   npm i --no-save eslint@9 globals@15   puis   node scripts/analyse.js [--menage]   (--menage : aussi le code qui ne sert plus) */
const fs = require('fs'), path = require('path'), {Linter} = require('eslint'), G = require('globals');
const ROOT = path.join(__dirname, '..'), ps = require('./build.js').parts(), page = ps.map(p => p.t).join('');
const L = [...page.matchAll(/<script src="([\w.-]+\.js)"/g)].map(m => ({n: m[1], t: fs.readFileSync(path.join(ROOT, m[1]), 'utf8').replace(/\n?$/, '\n')})).concat(ps.filter(p => p.n.startsWith('js/')).map(p => ({n: 'src/' + p.n, t: p.t})));
let at = 1; L.forEach(p => { p.a = at; at += p.t.split('\n').length - 1; p.b = at; });
const E = 2, rules = {'no-undef': E, 'no-dupe-keys': E, 'no-duplicate-case': E, 'no-const-assign': E, 'no-dupe-args': E, 'no-func-assign': E, 'use-isnan': E, 'valid-typeof': E, 'no-self-compare': E, 'no-unsafe-negation': E, 'no-unsafe-optional-chaining': E, 'no-dupe-else-if': E, 'getter-return': E, 'no-compare-neg-zero': E};
const conf = {linterOptions: {reportUnusedDisableDirectives: 0}, languageOptions: {ecmaVersion: 2024, sourceType: 'script', globals: {...G.browser, firebase: 'readonly', Capacitor: 'readonly', google: 'readonly', module: 'readonly', require: 'readonly', globalThis: 'readonly', RuneliftV2: 'readonly', RaidDice: 'readonly', CardioTrack: 'readonly' /* posés sur window par leur fichier */}}, rules};
/* Déjà là le 22 déc. 2026, sans effet pour les joueurs (deuxième « case » jamais atteint, appel protégé par try). Ne rien ajouter ici : réparer. */
const OLD = [/classStyle/, /'rk-tab'/, /'st-more'/, /'warm-auto'/];
const bad = []; const note = (n, i, l, m) => { const s = `${n}:${i}  ${m.message}`; const ctx = m.message + ' ' + l; if (!OLD.some(r => r.test(ctx))) bad.push(s); };
const all = L.map(p => p.t).join(''), lines = all.split('\n');
new Linter().verify(all, conf).forEach(m => { const p = L.find(x => m.line >= x.a && m.line < x.b); note(p ? p.n : '?', p ? m.line - p.a + 1 : m.line, (lines[m.line - 1] || '').slice(m.column - 1, m.column + 60), m); });
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'); new Linter().verify(sw, {...conf, languageOptions: {...conf.languageOptions, globals: G.serviceworker}}).forEach(m => note('sw.js', m.line, '', m));
if (process.argv.includes('--menage')) {
  const by = {}; new Linter().verify(all, {...conf, rules: {'no-unused-vars': [E, {vars: 'all', args: 'none', caughtErrors: 'none'}]}}).forEach(m => { const p = L.find(x => m.line >= x.a && m.line < x.b), n = (m.message.match(/'([^']+)'/) || [])[1]; if (p) (by[p.n] = by[p.n] || []).push(n); });
  Object.entries(by).forEach(([f, a]) => console.log(`plus utilisé, ${f} : ${a.join(', ')}`)); /* à relire avant de retirer : une fonction peut être appelée par un test */
}
if (bad.length) { console.error('FAUTES :\n' + bad.join('\n')); process.exit(1); }
console.log(`Analyse OK (${L.length + 1} fichiers)`);
