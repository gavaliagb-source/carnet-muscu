const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

/* Étirement libre (minuteur sans routine) et import d'une routine depuis une vidéo (réponse de Gemini).
   Les fonctions sont lues telles quelles dans index.html. */
const lines = readFileSync(join(__dirname, '..', 'index.html'), 'utf8').split('\n');
function block(prefix) {
  const start = lines.findIndex(line => line.startsWith(prefix));
  assert.ok(start >= 0, prefix);
  if (/[;}]$/.test(lines[start].trimEnd()) && !lines[start].trimEnd().endsWith('{')) return lines[start];
  /* première accolade de fin de colonne 0 qui donne un bloc valide (le prompt contient lui-même des « } » en début de ligne) */
  for (let end = start + 1; end < lines.length; end++) {
    if (lines[end] !== '}' && lines[end] !== '};') continue;
    const code = lines.slice(start, end + 1).join('\n');
    try { new vm.Script(code); return code; } catch (e) {}
  }
  assert.fail(prefix);
}
const NAMES = ['const TMS =', 'const tmN =', 'function tmBlocks(', 'function tmSeq(', 'const STF_H =', 'function stFreeTimer(', 'function vidSec(', 'const vidMmss =',
  'function ytId(', 'function ytAt(', 'const vidNorm =', 'function vidVol(', 'function vidSides(', 'function vidJson(', 'function vidPick(', 'function vidParse(',
  'function vidToStretch(', 'function vidToRoutine(', 'function vidPrompt(', 'const REST_OPTS =',
  'function sameData(', 'const dataObject =', 'const CB_LIST_KEYS =', 'const CB_BALANCES =', 'const CB_HIGHEST =', 'function mergeSnapshotValue('];
const lib = (lang = 'fr') => vm.runInNewContext(NAMES.map(block).join('\n') +
  '\n({tmSeq, stFreeTimer, vidSec, vidMmss, ytId, ytAt, vidVol, vidSides, vidJson, vidParse, vidToStretch, vidToRoutine, vidPrompt, mergeSnapshotValue, STF_H})',
  {T: (fr, en) => lang === 'en' ? en : fr, norm: s => String(s).toLowerCase(), URL});
const L = lib();
/* les valeurs viennent d'un autre contexte vm : on compare leur contenu */
const eq = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m);

test('Moment dans la vidéo : mm:ss, h:mm:ss, 1m15s, secondes', () => {
  const cases = {'00:17': 17, '01:15': 75, '1:15': 75, '[02:03]': 123, '1:02:03': 3723, '75': 75, '75 s': 75, '1m15s': 75, '1 min 15 s': 75, '2 min': 120, '1h02m03s': 3723};
  for (const [txt, sec] of Object.entries(cases)) assert.equal(L.vidSec(txt), sec, txt);
  assert.equal(L.vidSec(90), 90);
  for (const bad of ['', 'abc', null, undefined, -4]) assert.equal(L.vidSec(bad), null, String(bad));
  assert.equal(L.vidMmss(75), '01:15');
  assert.equal(L.vidMmss(3723), '1:02:03');
});

test('Lien YouTube au moment exact, en secondes', () => {
  const id = 'dQw4w9WgXcQ';
  for (const u of [`https://www.youtube.com/watch?v=${id}`, `https://youtu.be/${id}?si=abc`, `https://m.youtube.com/watch?v=${id}&t=12s`, `https://youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`, `https://www.youtube.com/live/${id}?feature=share`]) {
    assert.equal(L.ytId(u), id, u);
    assert.equal(L.ytAt(u, 75), `https://www.youtube.com/watch?v=${id}&t=75`, u);
  }
  assert.equal(L.ytAt(`https://youtu.be/${id}`, '01:15'), `https://www.youtube.com/watch?v=${id}&t=75`, 'mm:ss accepté');
  assert.equal(L.ytAt(`https://youtu.be/${id}`, '1:02:03'), `https://www.youtube.com/watch?v=${id}&t=3723`);
  assert.equal(L.ytAt(`https://youtu.be/${id}`, 0), `https://www.youtube.com/watch?v=${id}`, 'au début : sans t');
  assert.equal(L.ytAt(`https://youtu.be/${id}`, null), `https://www.youtube.com/watch?v=${id}`);
  assert.equal(L.ytAt('https://vimeo.com/123', 30), 'https://vimeo.com/123?t=30', 'autre site : ?t=');
  assert.equal(L.ytAt('https://example.com/v?a=1', 30), 'https://example.com/v?a=1&t=30', 'autre site avec paramètres : &t=');
  assert.equal(L.ytAt('javascript:alert(1)', 10), '', 'seulement http(s)');
  assert.equal(L.ytAt('', 10), '');
});

const GEMINI = `Voici ta routine :
\`\`\`json
{
  "titre": "Mobilité du matin",
  "type": "étirement",
  "url": "https://youtu.be/dQw4w9WgXcQ",
  "exercices": [
    {"nom": "Chat-vache", "debut": "00:17", "duree_s": 30, "series": 1, "reps": "", "repos_s": 10, "cotes": false, "consignes": "Respire lentement."},
    {"nom": "Fente basse", "debut": "01:15", "duree_s": "45 s", "series": 2, "reps": "", "repos_s": 5, "cotes": true},
    {"nom": "Pigeon", "debut": "1:02:03", "duree_s": 60, "cotes": "oui",},
  ],
}
\`\`\`
Bonne séance!`;

test('Bloc de Gemini : ```json, texte autour, virgules en trop', () => {
  const r = L.vidParse(GEMINI);
  assert.equal(r.title, 'Mobilité du matin');
  assert.equal(r.type, 'stretch');
  assert.equal(r.url, 'https://youtu.be/dQw4w9WgXcQ');
  eq(r.items.map(x => [x.name, x.t, x.sec, x.sets, x.sides]), [['Chat-vache', 17, 30, 1, false], ['Fente basse', 75, 45, 2, true], ['Pigeon', 3723, 60, 0, true]]);
  assert.equal(r.items[0].note, 'Respire lentement.');
  assert.equal(r.items[0].rest, 10);
});

test('Variantes tolérées : clés anglaises, guillemets typographiques, objet enveloppé, tableau seul', () => {
  const en = L.vidParse('{"routine": {"title": "Push day", "type": "strength", "video": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "exercises": [{"name": "Push-up", "start": "0:42", "sets": "3", "reps": "8 to 12", "rest_s": 60}, {"name": "Plank", "start": "03:10", "duration_s": 45, "sets": 3}]}}');
  assert.equal(en.type, 'workout');
  assert.equal(en.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  eq(en.items.map(x => [x.name, x.t, x.sets, x.reps, x.sec, x.rest]), [['Push-up', 42, 3, '8-12', 0, 60], ['Plank', 190, 3, '', 45, 0]]);
  const curly = L.vidParse('{“titre”: “Dos”, “exercices”: [{“nom”: “Cobra”, “debut”: “00:30”, “duree”: “30 s par côté”}]}');
  eq(curly.items.map(x => [x.name, x.t, x.sec, x.sides]), [['Cobra', 30, 30, true]]);
  const arr = L.vidParse('[{"nom": "Squat", "debut": "00:05", "series": 4, "reps": 10}]', 'workout');
  assert.equal(arr.type, 'workout');
  eq(arr.items.map(x => [x.name, x.t, x.sets, x.reps]), [['Squat', 5, 4, '10']]);
});

test('Format texte très simple, sans JSON', () => {
  const r = L.vidParse(`# Hanches en 10 minutes
Type : étirement
Vidéo : https://youtu.be/dQw4w9WgXcQ
00:17 - Papillon - 40 s
[01:15] Fente basse | 30 s par côté
3. 02:30 Pigeon · 2 x 45 s, repos 10 s`);
  assert.equal(r.title, 'Hanches en 10 minutes');
  assert.equal(r.url, 'https://youtu.be/dQw4w9WgXcQ');
  eq(r.items.map(x => [x.name, x.t, x.sec, x.sets, x.sides, x.rest]), [['Papillon', 17, 40, 0, false, 0], ['Fente basse', 75, 30, 0, true, 0], ['Pigeon', 150, 45, 2, false, 10]]);
  assert.equal(L.vidParse('bonjour, rien à importer'), null);
  assert.equal(L.vidParse(''), null);
});

test('Volume en texte libre', () => {
  eq({...L.vidVol('3 x 10 reps, repos 90 s')}, {rest: 90, sets: 3, reps: '10'});
  eq({...L.vidVol('2 séries de 8 à 12 répétitions')}, {sets: 2, reps: '8-12'});
  eq({...L.vidVol('45 secondes de chaque côté')}, {sec: 45, sides: true});
  assert.equal(L.vidSides('gauche puis droite'), true);
  assert.equal(L.vidSides('non'), false);
  assert.equal(L.vidSides(''), false);
});

test('Brouillon → étirement : lien et moment gardés sur chaque exercice', () => {
  const d = L.vidParse(GEMINI), rt = L.vidToStretch(d, 's1');
  eq(rt.n, ['Mobilité du matin', 'Mobilité du matin']);
  assert.equal(rt.src, 'https://youtu.be/dQw4w9WgXcQ');
  eq(rt.items.map(x => [x.n[0], x.k, x.sec, x.sets, x.sides, x.yt, x.ts]), [
    ['Chat-vache', 'hold', 30, 1, false, 'https://youtu.be/dQw4w9WgXcQ', 17],
    ['Fente basse', 'hold', 45, 2, true, 'https://youtu.be/dQw4w9WgXcQ', 75],
    ['Pigeon', 'hold', 60, 1, true, 'https://youtu.be/dQw4w9WgXcQ', 3723]]);
  assert.equal(L.ytAt(rt.items[1].yt, rt.items[1].ts), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=75');
  const reps = L.vidToStretch({title: '', url: '', items: [{name: 'Rotations', t: null, sec: 0, sets: 2, reps: '10', sides: false, note: ''}]}, 's2');
  eq(reps.items[0], {n: ['Rotations', 'Rotations'], k: 'reps', sec: 30, sets: 2, reps: '10', sides: false}, 'sans vidéo : aucun champ vide');
});

test('Brouillon → musculation : exercice en temps, repos arrondi, lien vid + vt', () => {
  const d = L.vidParse('{"title": "Push", "type": "musculation", "url": "https://youtu.be/dQw4w9WgXcQ", "exercises": [{"name": "Pompes", "start": "00:42", "sets": 3, "reps": "8-12", "rest_s": 50}, {"name": "Gainage", "start": "03:10", "duration_s": 45}]}');
  const r = L.vidToRoutine(d, 'r1', 'Mes routines');
  assert.equal(r.name, 'Push');
  assert.equal(r.folder, 'Mes routines');
  eq(JSON.parse(JSON.stringify(r.exercises)), [
    {name: 'Pompes', sets: 3, reps: '8-12', weight: '', rest: 45, vid: 'https://youtu.be/dQw4w9WgXcQ', vt: 42},
    {name: 'Gainage', sets: 3, reps: '45', weight: '', timed: true, vid: 'https://youtu.be/dQw4w9WgXcQ', vt: 190}]);
});

test('La synchro entre appareils garde le lien et le moment', () => {
  const base = {routines: [], stretches: []};
  const here = {routines: [{id: 'r1', name: 'Push', exercises: [{name: 'Pompes', vid: 'https://youtu.be/dQw4w9WgXcQ', vt: 42}]}], stretches: []};
  const there = {routines: [], stretches: [{id: 's1', n: ['Dos', 'Dos'], items: [{n: ['Cobra', 'Cobra'], yt: 'https://youtu.be/dQw4w9WgXcQ', ts: 30}]}]};
  const m = JSON.parse(JSON.stringify(L.mergeSnapshotValue(base, here, there)));
  eq(m.routines[0].exercises[0], {name: 'Pompes', vid: 'https://youtu.be/dQw4w9WgXcQ', vt: 42});
  eq(m.stretches[0].items[0], {n: ['Cobra', 'Cobra'], yt: 'https://youtu.be/dQw4w9WgXcQ', ts: 30});
  const edited = {routines: [{...here.routines[0], exercises: [{...here.routines[0].exercises[0], vt: 50}]}], stretches: []};
  assert.equal(L.mergeSnapshotValue(here, edited, here).routines[0].exercises[0].vt, 50, 'moment corrigé sur un appareil');
});

test('Prompt pour Gemini : JSON demandé avec timestamp, dans les deux langues', () => {
  const fr = L.vidPrompt('stretch'), en = lib('en').vidPrompt('workout');
  for (const k of ['"titre"', '"type"', '"url"', '"exercices"', '"debut"', '"duree_s"', '"series"', '"reps"', '"repos_s"', '"cotes"', 'mm:ss']) assert.ok(fr.includes(k), k);
  for (const k of ['"title"', '"exercises"', '"start"', '"duration_s"', '"sets"', '"rest_s"', '"sides"', 'mm:ss']) assert.ok(en.includes(k), k);
  assert.match(fr, /Lien de la vidéo : $/);
  assert.match(en, /Video link: $/);
  const sample = fr.slice(fr.indexOf('{'), fr.lastIndexOf('}') + 1);
  const r = L.vidParse(sample.replace('lien complet de la vidéo', 'https://youtu.be/dQw4w9WgXcQ'));
  assert.equal(r.items[0].t, 17, 'l’exemple du prompt est lui-même importable');
});

test('Étirement libre : maintien, transition, tours, sans transition après le dernier tour', () => {
  const seq = L.tmSeq(L.stFreeTimer({h: 45, r: 10, n: 3}));
  eq(seq.map(x => [x.n, x.sec, x.r]), [['Prépare-toi', 5, 0], ['Tiens la position', 45, 1], ['Transition', 10, 1], ['Tiens la position', 45, 2], ['Transition', 10, 2], ['Tiens la position', 45, 3]]);
  const none = L.tmSeq(L.stFreeTimer({h: 30, r: 0, n: 2}));
  eq(none.map(x => x.sec), [5, 30, 30], 'sans transition');
  const inf = L.stFreeTimer({h: 30, r: 5, n: 0});
  assert.equal(inf.inf, true);
  assert.ok(L.tmSeq(inf).length > 900, 'tours illimités');
  assert.equal(inf.id, 'st_free');
  eq([...L.STF_H], [20, 30, 45, 60, 90]);
  const en = lib('en').tmSeq(lib('en').stFreeTimer({h: 30, r: 5, n: 2}));
  eq(en.map(x => x.n), ['Get ready', 'Hold', 'Transition', 'Hold']);
});

test('12.270.0 : programme sur plusieurs jours = une séance par jour (jamais tout dans la même)', () => {
  const J = JSON.stringify({titre: 'Programme Nassim', type: 'musculation', url: 'https://youtu.be/XFsbtGB1TXQ', seances: [
    {titre: 'Jour 1 - Pectoraux et dos', exercices: [{nom: 'Développé incliné aux haltères', debut: '05:17', series: 4, reps: '6-8', repos_s: 90}, {nom: 'Tirage vertical', debut: '07:00', series: 3, reps: '10'}]},
    {titre: 'Jour 2 - Épaules et bras', exercices: [{nom: 'Développé militaire', debut: '12:00', series: 4, reps: '8'}]},
    {titre: 'Jour 3 - Jambes', exercices: [{nom: 'Squat', debut: '18:30', series: 4, reps: '6-8'}, {nom: 'Fentes', series: 3, reps: '12'}]}]});
  const d = L.vidParse('```json\n' + J + '\n```');
  eq(d.groups, ['Jour 1 - Pectoraux et dos', 'Jour 2 - Épaules et bras', 'Jour 3 - Jambes']);
  eq(d.items.map(x => [x.name, x.g]), [['Développé incliné aux haltères', 0], ['Tirage vertical', 0], ['Développé militaire', 1], ['Squat', 2], ['Fentes', 2]]);
  assert.equal(d.title, 'Programme Nassim'); assert.equal(d.type, 'workout'); assert.equal(d.url, 'https://youtu.be/XFsbtGB1TXQ');
  /* une seule liste, avec le jour noté sur chaque exercice */
  const one = L.vidParse(JSON.stringify({titre: 'PPL', exercices: [{nom: 'Pompes', jour: 1, series: 3, reps: 10}, {nom: 'Tractions', jour: 2, series: 3, reps: 8}, {nom: 'Dips', jour: 1, series: 3, reps: 10}]}), 'workout');
  eq(one.groups, ['Jour 1', 'Jour 2']); eq(one.items.map(x => [x.name, x.g]), [['Pompes', 0], ['Dips', 0], ['Tractions', 1]]);
  /* une seule séance : comme avant, sans groupes */
  const solo = L.vidParse(JSON.stringify({titre: 'A', seances: [{titre: 'A', exercices: [{nom: 'Squat', reps: 5, series: 5}]}]}), 'workout');
  assert.ok(!solo || !solo.groups, 'une seule séance : pas de groupes');
  assert.match(L.vidPrompt('workout'), /"seances": \[/); assert.match(lib('en').vidPrompt('workout'), /"sessions": \[/);
});

test('12.272.0 : nom anglais demandé et gardé (pour trouver l’image d’un exercice inconnu)', () => {
  assert.match(L.vidPrompt('workout'), /"nom_en"/);
  const d = L.vidParse(JSON.stringify({titre: 'X', type: 'étirement', exercices: [{nom: 'Fente basse', nom_en: 'Low Lunge', debut: '00:10', duree_s: 30}, {nom: 'Chat-vache', duree_s: 20}]}), 'stretch');
  eq(d.items.map(x => x.en || ''), ['Low Lunge', '']);
  const rt = L.vidToStretch(d, 's1'); eq(rt.items.map(x => x.en || ''), ['Low Lunge', '']);
});
