/* Phase 5.0 : règles pures de la Guilde v2 (bloc GuildRules de guild.js, lu tel quel) et forme des règles Firestore */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../guild.js'), 'utf8');
const block = src.slice(src.indexOf('/* GuildRules:start'), src.indexOf('/* GuildRules:end */'));
const G = vm.runInNewContext(block + '\nGuildRules');
const J = x => JSON.parse(JSON.stringify(x)); /* objets nés dans un autre contexte vm */
const rules = fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8');

const g = {owner: 'chef', of: ['o1']};
test('rôles : Chef, Officier, Membre et ce que chacun peut faire', () => {
  assert.deepEqual(['chef', 'o1', 'm1', ''].map(u => G.roleOf(g, u)), ['chef', 'officier', 'membre', '']);
  assert.equal(G.canKick(g, 'chef', 'o1'), true); assert.equal(G.canKick(g, 'chef', 'm1'), true);
  assert.equal(G.canKick(g, 'o1', 'm1'), true); assert.equal(G.canKick(g, 'o1', 'chef'), false); assert.equal(G.canKick(g, 'o1', 'o1'), false);
  assert.equal(G.canKick(g, 'm1', 'm2'), false);
  assert.equal(G.canPromote(g, 'chef', 'm1'), true); assert.equal(G.canPromote(g, 'o1', 'm1'), false);
  assert.equal(G.canPromote({owner: 'chef', of: ['a', 'b']}, 'chef', 'm1'), false, '2 Officiers au plus');
  assert.equal(G.canDemote(g, 'chef', 'o1'), true); assert.equal(G.canDemote(g, 'chef', 'm1'), false);
  assert.equal(G.isStaff(g, 'o1'), true); assert.equal(G.isStaff(g, 'm1'), false);
});
test('passation : Chef absent 14 jours → l’Officier le plus actif, sinon le membre le plus actif', () => {
  const now = Date.parse('2026-12-20T12:00:00Z'), ago = d => new Date(now - d * 864e5).toISOString();
  const mem = [{uid: 'chef', t: ago(15)}, {uid: 'o1', t: ago(1), wk: 100}, {uid: 'm1', t: ago(0), wk: 900}];
  assert.equal(G.heirOf(g, mem, now), 'o1');
  assert.equal(G.heirOf({owner: 'chef', of: []}, mem, now), 'm1');
  assert.equal(G.heirOf(g, [{uid: 'chef', t: ago(3)}, ...mem.slice(1)], now), '', 'Chef présent : rien');
  assert.equal(G.heirOf(g, [{uid: 'o1', t: ago(20)}, {uid: 'm1', t: ago(2), wk: 1}], now), 'm1', 'Chef parti, Officier absent aussi');
});
test('Monument de guilde : moyenne des membres, paliers 1 à 5, effets cumulés', () => {
  const m = (...lv) => lv.map(mo => ({mo}));
  assert.equal(G.monAvg(m(1, 2, 2)), 1.7); assert.equal(G.monTier(m(1, 2, 2)), 1);
  assert.equal(G.monTier(m()), 0); assert.equal(G.monTier(m(9, 9)), 5, 'borné à 5');
  assert.deepEqual(J(G.monFx(m(3, 3, 4))), {dmg: .05, nrg: 1, core: 1, posture: 0, gem: 0, tier: 3});
  assert.deepEqual(J(G.monFx(m(5, 5))), {dmg: .05, nrg: 1, core: 1, posture: .15, gem: 1, tier: 5});
  assert.ok(G.MON_TIERS.every(x => !('live' in x)), '12.131.0 : les 5 paliers agissent sur le raid aux dés, plus de mention « avec le nouveau raid »');
  assert.equal(G.pinOf('  a  b  '), 'a b'); assert.equal(G.pinOf('x'.repeat(300)).length, G.PIN_LEN);
});
test('règles Firestore : rôles, demandes, Monument et passation présents', () => {
  for (const k of ['function officerEdit()', 'function heirEdit(gid)', "onlyChanged(['ban', 'acc', 'pin'])", 'match /req/{uid}', "'mo'", "duration.value(14, 'd')",
    "guild(gid).get('op', true) == true", 'function memberDoc(gid, uid)']) assert.ok(rules.includes(k), k);
  assert.ok(!/allow create, update: if isMe\(uid\) && !\(request\.auth\.uid in guild/.test(rules), 'ancienne règle de fiche remplacée');
});
