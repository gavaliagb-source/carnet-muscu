/* 12.128.0 : regroupement par mois des gains de plus d'un an (S.xpb → S.xpbOld) : totaux inchangés, pas de double paiement, synchro sans recompte */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const a = src.indexOf("const xpRk = x => x.k !== 'gagef';"), b = src.indexOf('const xpBonus = ');
const bonus = src.slice(b, src.indexOf('\n', src.indexOf('\n', b) + 1));
const ref = src.match(/const refCount = \(\) => [^\n]+/)[0];
function make(S) { const ctx = {S, Set, Object, Array, String, Date, Math}; vm.createContext(ctx); vm.runInContext(src.slice(a, b) + bonus + '\n' + ref + '\nthis.api = {xpCompact, xpHas, xpRaw, xpOldMerge, xpBonus, refCount, setS: s => { S = s; }};', ctx); return ctx.api; }
const day = 864e5, now = Date.UTC(2028, 0, 20), iso = t => new Date(t).toISOString();
const base = () => ({xpb: [
  {k: 'act', id: 'a1', xp: 30, g: 5, d: iso(now - 500 * day)}, {k: 'ref', id: 'r1', xp: 100, d: iso(now - 480 * day)},
  {k: 'gagef', id: 'g1', xp: -150, d: iso(now - 470 * day)}, {k: 'med', id: 'm1', xp: 50, d: iso(now - 10 * day)}]});

test('regroupement : totaux, rang et parrainages inchangés, clés gardées', () => {
  const S = base(), api = make(S), before = api.xpBonus(), refs = api.refCount();
  api.xpCompact(S, now);
  assert.equal(S.xpb.length, 1, 'seule l’entrée récente reste brute');
  assert.equal(api.xpBonus(), before);
  assert.equal(api.refCount(), refs);
  assert.ok(api.xpHas('act', 'a1') && api.xpHas('ref', 'r1') && api.xpHas('med', 'm1') && !api.xpHas('act', 'a2'));
  const m = Object.values(S.xpbOld); assert.equal(m.reduce((t, b) => t + b.g, 0), 5); assert.equal(m.reduce((t, b) => t + b.r, 0), 130, 'gagef hors rang');
});

test('synchro : une entrée regroupée qui revient brute n’est pas recomptée, puis disparaît', () => {
  const S = base(), api = make(S); api.xpCompact(S, now); const total = api.xpBonus();
  S.xpb.push({k: 'act', id: 'a1', xp: 30, g: 5, d: iso(now - 500 * day)});
  assert.equal(api.xpBonus(), total, 'filtrée tant qu’elle est là');
  api.xpCompact(S, now); assert.equal(S.xpb.length, 1); assert.equal(api.xpBonus(), total);
});

test('fusion de deux regroupements : le plus complet gagne', () => {
  const api = make({});
  const A = {'2026-08': {x: 30, r: 30, g: 0, c: {act: 1}, keys: ['act|a1']}}, B = {'2026-08': {x: 60, r: 60, g: 0, c: {act: 2}, keys: ['act|a1', 'act|a2']}, '2026-09': {x: 1, r: 1, g: 0, c: {}, keys: ['x|1']}};
  const o = api.xpOldMerge(A, B); assert.equal(o['2026-08'].x, 60); assert.ok(o['2026-09']);
  assert.equal(api.xpOldMerge(undefined, B), B); assert.equal(api.xpOldMerge(A, undefined), A);
});
