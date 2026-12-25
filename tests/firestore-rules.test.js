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
  /* audit du 2026-12-25 (S7) : cachée pour tous à 2 signalements de joueurs différents, et tout de suite pour celui qui signale ; la modération arbitre */
  assert.match(code, /SH_RP_HIDE = 2/); assert.match(code, /\|\| shHidden\(x\)\) return null;/); assert.match(code, /rp\.length >= SH_RP_HIDE \|\| !!\(me && rp\.includes\(me\.uid\)\)/);
  assert.match(f, /allow delete: if admin\(\);/); assert.match(f, /admin\(\) && d\(\)\.diff\(old\(\)\)\.affectedKeys\(\)\.hasOnly\(\['rp'\]\) && d\(\)\.rp\.size\(\) == 0/);
  assert.match(f, /function perOk\(p\)/); assert.match(f, /words10\(d\(\)\.q\)/);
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

test('12.252.0 : plus aucun champ libre dans ce que tout joueur peut écrire (boîte, bugs, signalements, pseudos)', () => {
  const keysOf = b => { const m = b.match(/keys\(\)\.hasOnly\(\[([^\]]+)\]\)/); assert.ok(m, 'liste de champs fermée'); return m[1].split(',').map(x => x.trim().replace(/'/g, '')); };
  /* Boîte de réception : chaque champ qu'inboxPayload peut envoyer est permis par la règle, et borné */
  const inb = block('match /inbox/{uid}/m/{mid}'), ik = keysOf(inb);
  assert.doesNotMatch(inb, /keys\(\)\.size\(\) <= 16/);
  const fm = code.match(/function inboxPayload\([^{]*\{\s*const fields = (\{[\s\S]*?\});/); assert.ok(fm, 'inboxPayload');
  const sent = new Set(['from', 'type', 'name', 't', 'ref']); for (const k of fm[1].match(/'([a-z]+)'/g)) sent.add(k.replace(/'/g, ''));
  for (const k of sent) { assert.ok(ik.includes(k), 'champ de message permis par la règle : ' + k); if (!['from', 'type', 'ref', 't'].includes(k)) assert.match(inb, new RegExp("optStr\\('" + k + "', \\d+\\)"), 'champ borné : ' + k); }
  for (const k of ik) assert.ok(sent.has(k), 'règle sans champ en trop : ' + k);
  /* Rapports de bug : les champs de bugCatch et bugNote (+ u ajouté à l'envoi) */
  const bg = block('match /bugs/{id}'), bk = keysOf(bg);
  const pushes = code.match(/BUG\.q\.push\(\{[\s\S]*?\}\);/g); assert.equal(pushes.length, 2);
  for (const p of pushes) for (const k of p.replace(/\?[^,]*:[^,]*,/g, ',').match(/(?:\{|, |\n\s*)([a-z]+)(?=[:,])/g).map(x => x.replace(/[^a-z]/g, ''))) assert.ok(bk.includes(k), 'champ de rapport permis : ' + k);
  assert.match(code, /fsDaily\('bugs', key, BUG_DAY, \{\.\.\.x, u: u\.uid\.slice\(0, 6\)\}\)/, 'rapport automatique : limité par jour, jamais l’identifiant complet dans la fiche'); assert.ok(bk.includes('u'));
  assert.match(code, /\.stack\) \|\| ''\)\.slice\(0, 1500\)/); assert.match(bg, /optStr\('s', 1600\)/); assert.match(bg, /optStr\('ua', 200\)/);
  /* Signalements et pseudos */
  const rp = block('match /reports/{id}'); for (const k of ['why', 'ctx', 'n', 't', 'v']) assert.match(rp, new RegExp("optStr\\('" + k + "', \\d+\\)"), k);
  const hd = block('match /handles/{h}'); assert.deepEqual(keysOf(hd), ['uid', 'n', 'nl', 'l']);
  assert.equal((code.match(/collection\('handles'\)\.doc\(h\)\.set\(\{uid: u\.uid, n: nm, nl: norm\(nm\), l\}\)|t\.set\(r, \{uid: u\.uid, n: nm, nl: norm\(nm\), l: myLvlSafe\(\)\}\)/g) || []).length, 2, 'les deux écritures de pseudo');
  assert.match(hd, /allow update: if free\(\) && old\(\)\.uid == request\.auth\.uid && handleOk\(\);/);
});
