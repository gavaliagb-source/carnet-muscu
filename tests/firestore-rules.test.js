/* 12.127.0 : contrôles statiques des règles Firestore après l'audit (pas d'émulateur ici : la publication par GitHub compile les règles). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const rules = fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8');
const code = ['../index.html', '../food.js', '../coach.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const guild = fs.readFileSync(path.join(__dirname, '../guild.js'), 'utf8');
const block = (start) => { const i = rules.indexOf(start); assert.ok(i >= 0, start); let d = 0; for (let j = rules.indexOf('{', i + start.length); j < rules.length; j++) { if (rules[j] === '{') d++; else if (rules[j] === '}' && !--d) return rules.slice(i, j + 1); } return ''; };

test('règles : accolades, parenthèses et crochets équilibrés', () => {
  const t = rules.replace(/\/\/[^\n]*/g, '').replace(/'[^'\n]*'/g, "''");
  for (const [a, b] of [['{', '}'], ['(', ')'], ['[', ']']]) assert.equal(t.split(a).length, t.split(b).length, a + b);
});

test('ancien raid : plus aucune règle (C2)', () => {
  for (const dead of ['raidWeeks', 'friendRaidWeeks', 'raidTacticalUsers', 'raidProbe', 'function raidWeek', 'function raidCore', 'function raidTactics', 'function raidFamiliars'])
    assert.equal(new RegExp('match /' + dead + '|' + dead + '\\s*\\(').test(rules.replace(/\/\/[^\n]*/g, '')), false, dead);
  assert.match(rules, /match \/\{path=\*\*\} \{ allow read, write: if false; \}/);
});

test('chat de guilde : fiches de membre lisibles par les membres seulement (C1)', () => {
  const m = block('match /m/{uid}');
  assert.doesNotMatch(m, /allow read: if signedIn\(\);/);
  assert.match(m, /allow read: if isGuildMember\(gid\)/);
  /* Rejoindre : la liste n'est plus lisible avant d'entrer ; la place se vérifie une fois entré */
  assert.match(guild, /let ms = null; try \{ ms = await ref\.collection\('m'\)/);
  assert.match(guild, /if \(!ms && S\.guild && S\.guild\.id === code/);
});

test('photos et fiche sociale plafonnées (C3)', () => {
  assert.match(block('match /ph/{pid}'), /pid\.matches\('\^\[sp\]\[0-7\]\$'\)/);
  assert.match(block('match /x/{doc}'), /doc == 'soc'/);
  assert.match(code, /const pid = 's' \+ i\+\+/);
  assert.match(code, /\.doc\(\/\^\[sp\]\[0-7\]-\/\.test\(pid\) \? pid\.slice\(0, 2\) : pid\)/);
});

test('boîte de réception : 10 messages par jour d’un joueur à un autre (M5)', () => {
  assert.match(block('match /inbox/{uid}/m/{mid}'), /mid\.matches\(request\.auth\.uid \+ '_' \+ string\(request\.time\.date\(\)\.toMillis\(\)\) \+ '_\[0-9\]'\)/);
  assert.equal((code.match(/collection\('inbox'\)\.doc\([^)]*\)\.collection\('m'\)\.add\(/g) || []).length, 0, 'plus de .add() : identifiant imposé');
  assert.match(code, /async function inboxAdd\(to, data\)/);
});

test('aliments : consensus, personne n’écrase seul la fiche d’un autre (M6)', () => {
  const f = block('match /foods/{code}');
  assert.doesNotMatch(f, /rp\.size\(\) >= 3/);
  assert.match(f, /function altOk\(\)/); assert.match(f, /function agreeOk\(\)/);
  assert.match(f, /a\.by != request\.auth\.uid/);
  assert.match(code, /\(x\.rp \|\| \[\]\)\.length >= 1\) return null;/);
});

test('fiche joueur : champs connus, lecture par les amis (M7)', () => {
  const u = block('match /users/{uid}');
  assert.match(u, /affectedKeys\(\)\.hasOnly\(userKeys\(\)\)/);
  assert.doesNotMatch(u, /!\('fr' in resource\.data\) \|\|/);
  for (const k of ['card', 'name', 'code', 'up', 'last', 'live', 'fr', 'h']) assert.match(rules, new RegExp(`function userKeys\\(\\) \\{ return \\[[^\\]]*'${k}'`), k);
});

test('publication automatique : workflow et firebase.json', () => {
  const wf = fs.readFileSync(path.join(__dirname, '../.github/workflows/rules.yml'), 'utf8');
  assert.match(wf, /secrets\.FIREBASE_SA/); assert.match(wf, /deploy --only firestore:rules --project carnet-muscu-d4a6a/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(__dirname, '../firebase.json'), 'utf8')).firestore.rules, 'firestore.rules');
});
