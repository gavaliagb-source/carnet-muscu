const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

/* 12.34.0 : la guilde vit dans guild.js ; on lit les deux fichiers (les fonctions sont cherchées par leur nom) */
const source = [readFileSync(join(__dirname, '..', 'index.html'), 'utf8'), readFileSync(join(__dirname, '..', 'guild.js'), 'utf8')].join('\n').split('\n');
function chatFunctions(names, globals = {}) {
  const snippets = names.map(name => {
    const start = source.findIndex(line => new RegExp(`^(?:async )?function ${name}\\(`).test(line));
    assert.ok(start >= 0, name);
    const end = source.indexOf('}', start + 1);
    return source.slice(start, end + 1).join('\n');
  });
  return vm.runInNewContext([...snippets, `({${names.join(',')}})`].join('\n'), globals);
}
const plain = object => JSON.parse(JSON.stringify(object));

const locale = {
  T: (fr, en) => fr,
  LOC: () => 'fr-CA',
  dkey: value => {
    const date = new Date(value);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
  }
};

test('Le texte de la bulle et son heure ont un contraste de 4,5:1 ou plus sur chaque accent', () => {
  const {gcBubbleInk} = chatFunctions(['gcBubbleInk']);
  const luminance = hex => hex.match(/\w\w/g).map(channel => parseInt(channel, 16) / 255)
    .reduce((L, s, i) => L + [.2126, .7152, .0722][i] * (s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4), 0);
  for (const [background, text] of [
    ['#ffffff', '#000000'], ['#fbef40', '#000000'], ['#c6f135', '#000000'],
    ['#182e64', '#ffffff'], ['#841d21', '#ffffff'], ['#4c1f78', '#ffffff'],
    ['#757575', '#ffffff'], ['#767676', '#000000']
  ]) {
    assert.equal(gcBubbleInk(background), text);
    const a = luminance(background), b = luminance(text);
    assert.ok((Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 4.5, background);
  }
});

test('Les records déjà enregistrés changent de libellé selon la langue de lecture', () => {
  const {gcRecordBody, gcList} = chatFunctions(['gcRecordBody', 'gcTimeline', 'gcList'], {
    ...locale,
    T: (fr, en) => en,
    LOC: () => 'en-CA',
    gcMsgs: () => [
      {uid: 'a', t: Date.now(), k: 'key', x: 'Nouveau record : Pompes poids du corps × 15', n: 'Alex'},
      {uid: 'b', t: Date.now(), k: 'other', x: 'New record: Bench Press 135 lb × 9', n: 'Sam'}
    ],
    gcRxOf: () => ({}),
    esc: text => text,
    ic: () => '<svg></svg>'
  });
  assert.equal(gcRecordBody('Nouveau record\u202f: Pompes poids du corps × 15'), 'Pompes bodyweight × 15');
  assert.equal(gcRecordBody('New record: Bench Press 135 lb × 9'), 'Bench Press 135 lb × 9');
  assert.equal(gcRecordBody('C’est un nouveau record!'), null);
  const html = gcList();
  assert.equal((html.match(/class="gc-record-label"/g) || []).length, 2);
  assert.match(html, /<svg><\/svg> New record/);
  assert.doesNotMatch(html, /Nouveau record|poids du corps/);
  const french = chatFunctions(['gcRecordBody'], locale);
  assert.equal(french.gcRecordBody('New record: Pull-ups bodyweight × 8'), 'Pull-ups poids du corps × 8');
});

test('Les records de séance sont regroupés par identité, comparés et écrits dans cm', async () => {
  const set = (w, r, extras = {}) => ({w, r, pr: true, done: true, ...extras});
  const exercises = [
    {name: 'Développé couché', sets: [set(95, 10), set(125, 10, {done: false}), set(200, 1, {t: 'W'})]},
    {name: 'Bench Press', sets: [set(100, 10), set(105, 4), set(200, 7, {pr: false})]},
    {name: 'Pompes', sets: [set('', 8), set('', 13)]}
  ];
  const S = {guild: {id: 'GUILD'}, settings: {}, prChatD: null};
  const now = Date.now();
  const sent = [];
  let rows = [{t: new Date(now).toISOString(), x: 'Bonjour'}];
  let fail = true;
  const {gcBestRecords, gcPostRecords} = chatFunctions(['gcBestRecords', 'gcRecordBody', 'gcPostRecords', 'gcAppend'], {
    ...locale, S, e1rm: (w, r) => w * (1 + r / 30), isW: s => s.t === 'W',
    exerciseKey: name => name === 'Pompes' ? name : 'bench',
    fbMe: () => ({uid: 'member'}), U: () => 'lb', dec1: x => x, GC_LEN: 200,
    gcRecent: rows => rows.slice(-15), saveLocal() {},
    gcWrite: async (id, uid, field, change) => {
      if (fail) throw new Error('offline');
      rows = change(rows);
      sent.push({id, uid, field, rows});
    }
  });
  assert.deepEqual(plain(gcBestRecords(exercises)).map(({name, weight, reps}) => [name, weight, reps]),
    [['Bench Press', 100, 10], ['Pompes', 0, 13]]);
  await gcPostRecords(exercises);
  assert.equal(S.prChatD.n, 0);
  fail = false;
  await gcPostRecords(exercises);
  assert.equal(sent.length, 1);
  assert.deepEqual({...sent[0], rows: undefined}, {id: 'GUILD', uid: 'member', field: 'cm', rows: undefined});
  assert.deepEqual(plain(rows.slice(1).map(x => x.x)), [
    'Nouveau record : Bench Press 100 lb × 10', 'Nouveau record : Pompes poids du corps × 13'
  ]);
  assert.equal(new Set(rows.map(x => x.t)).size, rows.length);
  assert.ok(rows.every(x => Object.keys(x).sort().join(',') === 't,x' && x.x.length <= 200));
  await gcPostRecords(exercises);
  await gcPostRecords(exercises);
  assert.equal(S.prChatD.n, 3);
  assert.equal(sent.length, 2);
});

test('Les séparateurs et les changements d’auteur terminent les groupes du fil', () => {
  const {gcTimeline} = chatFunctions(['gcTimeline'], locale);
  const now = new Date(2026, 10, 2, 10);
  const msg = (day, minute, uid, sys = 0) => ({
    t: new Date(2026, 10, day, 10, minute).getTime(), uid, x: sys ? 'Raid' : 'Test', sys
  });
  const entries = gcTimeline([
    msg(0, 0, 'a'), msg(0, 1, 'a'), msg(1, 0, 'a'), msg(1, 1, 'b'),
    msg(2, 0, 'b'), msg(2, 1, null, 1), msg(2, 2, null, 1), msg(2, 3, 'b'), msg(2, 4, 'b')
  ], now);
  assert.deepEqual(plain(entries.map(x => x.joined)), [false, true, false, false, false, false, false, true]);
  assert.equal(entries[5].n2, 2);
  const dividers = plain(entries.map(x => x.divider).filter(Boolean));
  assert.match(dividers[0], /31.*oct\./i);
  assert.deepEqual(dividers.slice(1), ['Hier', 'Aujourd’hui']);
});
