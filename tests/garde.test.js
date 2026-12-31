/* La Garde du Refuge (garde-engine.js) : invocation, fusion, renforts, vagues, boss, Runes, même graine = même partie */
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../garde-engine.js');
const run = (st, sec) => { for (let i = 0; i < sec * 30 && !st.over; i++) { G.step(st, 1 / 30); } return st; };

test('invoquer : 10 Éclats, puis 10 de plus à chaque fois, jamais sur une case prise', () => {
  const st = G.start({seed: 3}); assert.equal(st.shards, 100); const at = [];
  for (const c of [10, 20, 30, 40]) { assert.equal(G.cost(st), c); at.push(G.spawn(st)); }
  assert.equal(st.shards, 0); assert.equal(new Set(at).size, 4); assert.equal(G.spawn(st), -1, 'plus assez d’Éclats');
  st.shards = 1e6; for (let i = 0; i < 20; i++) G.spawn(st); assert.equal(G.free(st).length, 0); assert.equal(st.grid.filter(Boolean).length, 15);
});
test('fusion : même espèce et même rang seulement, un rang de plus, 7 au plus', () => {
  const st = G.start({seed: 5}); st.grid[0] = {k: 'panda', rk: 1, cd: 0, n: 0}; st.grid[1] = {k: 'panda', rk: 1, cd: 0, n: 0}; st.grid[2] = {k: 'lion', rk: 1, cd: 0, n: 0}; st.grid[3] = {k: 'panda', rk: 2, cd: 0, n: 0};
  assert.ok(!G.canMerge(st, 0, 2)); assert.ok(!G.canMerge(st, 0, 3)); assert.ok(!G.canMerge(st, 0, 0)); assert.ok(G.merge(st, 0, 1));
  assert.equal(st.grid[0], null); assert.equal(st.grid[1].rk, 2); assert.ok(G.KEYS.includes(st.grid[1].k));
  st.grid[5] = {k: 'lion', rk: 7, cd: 0, n: 0}; st.grid[6] = {k: 'lion', rk: 7, cd: 0, n: 0}; assert.ok(!G.merge(st, 5, 6));
});
test('renforcer : 100, 200, 400, 700 puis plus rien', () => {
  const st = G.start({seed: 1}); st.shards = 1400;
  for (const c of [100, 200, 400, 700]) { assert.equal(G.lvCost(st, 'panda'), c); assert.ok(G.upgrade(st, 'panda')); }
  assert.equal(st.shards, 0); assert.equal(G.lvOf(st, 'panda'), 5); assert.equal(G.lvCost(st, 'panda'), null); st.shards = 999; assert.ok(!G.upgrade(st, 'panda'));
});
test('vagues : un boss toutes les 5, chacun son pouvoir ; un monstre qui passe coûte une vie, un boss deux', () => {
  const st = G.start({seed: 9}), seen = []; let guard = 0;
  while (st.wave < 20 && guard++ < 5000) { G.step(st, 0.5); st.ev.filter(e => e.t === 'wave').forEach(e => seen.push(e.boss)); st.ev.length = 0; st.foes = []; st.left = []; st.lives = 3; st.over = false; }
  assert.deepEqual(seen.map((b, i) => b ? i + 1 + ':' + b : '').filter(Boolean), ['5:dodo', '10:meute', '15:meteore', '20:chaos']);
  const a = G.start({seed: 2}); run(a, 60); assert.ok(a.over, 'sans familier, le Refuge tombe'); assert.equal(a.lives, 0);
  const b = G.start({seed: 2}); b.wave = 4; b.pause = 0; b.left = []; G.step(b, 0.1); assert.equal(b.wave, 5); run(b, 60); assert.ok(b.over);
});
test('pouvoirs des boss, et le geste qui les contre : réveiller, vider la case visée, fusionner les marqués', () => {
  const mk = () => { const st = G.start({seed: 4}); for (let i = 0; i < 6; i++) st.grid[i] = {k: 'tortue', rk: 3, cd: 99, n: 0}; return st; };
  const go = (w, sec = 5, each) => { const st = mk(); st.wave = w - 1; st.pause = 0; for (let i = 0; i < 30 * sec; i++) { G.step(st, 1 / 30); if (each) each(st); st.lives = 3; } return st; };
  const a = go(5); assert.equal(a.grid.filter(u => u && u.sleep > 0).length, 2); const zi = a.grid.findIndex(u => u && u.sleep > 0); assert.ok(G.wake(a, zi)); assert.ok(!G.wake(a, zi)); assert.equal(a.grid.filter(u => u && u.sleep > 0).length, 1);
  const b = go(10); assert.ok(b.foes.filter(f => f.type === 'm').length >= 3); assert.equal(G.KIND.m.e, 0);
  const c = go(20, 4.5); assert.equal(c.grid.filter(u => u && u.mark > 0).length, 3, 'd’abord une marque'); assert.ok(c.grid.filter(Boolean).every(u => u.k === 'tortue'));
  const c2 = go(20, 7.5); assert.equal(c2.grid.filter(u => u && u.k !== 'tortue').length, 3); assert.ok(c2.grid.filter(Boolean).every(u => u.rk === 3));
  const c3 = go(20, 7.5, st => { const i = st.grid.findIndex(u => u && u.mark > 0); if (i >= 0) { const j = st.grid.findIndex((u, x) => u && x !== i && G.canMerge(st, i, x)); if (j >= 0) G.merge(st, i, j); } });
  assert.ok(c3.grid.filter(u => u && u.rk === 3 && u.k !== 'tortue').length === 0, 'fusionné à temps : personne n’est changé de force');
  const m = go(15, 4.5); assert.ok(m.met && m.grid[m.met.i], 'une case est visée'); const m2 = go(15, 8); assert.equal(m2.grid.filter(Boolean).length, 5, 'le familier resté sur la case est perdu');
  const m3 = go(15, 8, st => { if (st.met && st.grid[st.met.i]) { st.grid[9] = st.grid[st.met.i]; st.grid[st.met.i] = null; } }); assert.equal(m3.grid.filter(Boolean).length, 6, 'case vidée : personne n’est perdu');
});
test('Runes : chacune change vraiment la partie ; une Rune inconnue est ignorée', () => {
  assert.deepEqual(G.okRunes({panda: 'lien', lion: 'brasier', tortue: 7}), {...Object.fromEntries(G.KEYS.map(k => [k, ''])), panda: 'lien'});
  const crit = r => { const st = G.start({seed: 11, runes: r}); st.grid[7] = {k: 'panda', rk: 2, cd: 0, n: 0}; let n = 0; for (let i = 0; i < 30 * 25; i++) { G.step(st, 1 / 30); n += st.ev.filter(e => e.t === 'hit' && e.cr).length; st.ev.length = 0; } return n; };
  const gain = r => { const st = G.start({seed: 1, runes: r}); st.grid[0] = {k: 'tortue', rk: 1, cd: 99, n: 0}; st.pause = 99; for (let i = 0; i < 30 * 11; i++) G.step(st, 1 / 30); return st.shards - 100; };
  assert.equal(gain({}), 12); assert.equal(gain({tortue: 'tresor'}), 20);
  const waves = r => { let s = 0; for (let k = 1; k <= 12; k++) s += G.botRun({seed: k * 7, runes: r}).wave; return s; };
  assert.ok(waves({panda: 'lien', renard: 'solitude', axolotl: 'greffe', lion: 'abysse', tortue: 'tresor'}) > waves({}) + 12, 'un groupe gravé tient plus longtemps');
});
test('même graine, mêmes gestes : même partie ; le joueur simulé passe le premier boss le plus souvent', () => {
  const a = G.botRun({seed: 42}), b = G.botRun({seed: 42}); assert.deepEqual([a.wave, a.kills, Math.round(a.t)], [b.wave, b.kills, Math.round(b.t)]);
  let ok = 0; for (let s = 1; s <= 20; s++) if (G.botRun({seed: s * 13}).wave > 5) ok++; assert.ok(ok >= 14, ok + ' parties sur 20 passent la vague 5');
});
test('groupe choisi : 5 espèces différentes, sinon le groupe de départ ; seuls ses familiers sortent, seules ses Runes comptent', () => {
  assert.deepEqual(G.start({deck: ['panda', 'panda', 'lion', 'rhino', 'pegase']}).deck, G.DECK); assert.deepEqual(G.start({deck: ['panda', 'zzz', 'lion', 'rhino', 'pegase']}).deck, G.DECK);
  const d = ['panthere', 'pegase', 'rhino', 'panda', 'lion'], st = G.start({seed: 8, deck: d, runes: {renard: 'flambee'}}); st.shards = 1e6; for (let i = 0; i < 15; i++) G.spawn(st);
  assert.ok(st.grid.every(u => d.includes(u.k))); assert.ok(!G.upgrade(st, 'renard')); assert.ok(G.upgrade(st, 'rhino'));
  const dmg = (grid, runes, sec = 20) => { const s = G.start({seed: 6, deck: d, runes}); grid.forEach(([i, k]) => { s.grid[i] = {k, rk: 2, cd: 0, n: 0}; }); s.pause = 0; let n = 0; for (let i = 0; i < 30 * sec; i++) { const b = s.foes.reduce((a, f) => a + f.hp, 0) + s.kills * 1e-9; G.step(s, 1 / 30); s.ev.length = 0; } return s.kills; };
  assert.ok(dmg([[6, 'panda'], [7, 'pegase']], {}) >= dmg([[6, 'panda'], [9, 'pegase']], {}), 'la Phalène aide son voisin');
  for (const k of G.KEYS) assert.equal(G.RUNES[k].length, 2);
  let a = 0, b = 0; for (let s = 1; s <= 10; s++) { a += G.botRun({seed: s * 5, deck: d}).wave; b += G.botRun({seed: s * 5, deck: d, runes: {panthere: 'venin', pegase: 'halo', rhino: 'enclume', panda: 'lien', lion: 'abysse'}}).wave; } assert.ok(b > a, 'les Runes des nouveaux familiers comptent');
});
test('règles des familiers : voisins, solitude, greffe, plateau, remboursement, nombre impair, échange de place', () => {
  const U = (k, rk = 1) => ({k, rk, cd: 0, n: 0}), mk = g => { const st = G.start({seed: 3, deck: G.KEYS.slice(0, 5)}); Object.entries(g).forEach(([i, u]) => { st.grid[i] = u; }); return st; };
  /* Renuit : une cible de plus par Renuit collé */
  const a = mk({6: U('panda'), 7: U('panda'), 1: U('panda'), 14: U('panda')}); assert.equal(G.rule(a, 6), 2); assert.equal(G.rule(a, 7), 1); assert.equal(G.rule(a, 14), 0);
  const hits = g => { const st = mk(g); st.pause = 0; let best = 0; for (let i = 0; i < 30 * 12; i++) { G.step(st, 1 / 30); const n = {}; st.ev.filter(e => e.t === 'hit' && e.i === 6).forEach(e => { n[e.id] = 1; }); best = Math.max(best, Object.keys(n).length); st.ev.length = 0; } return best; };
  assert.equal(hits({6: U('panda')}), 1); assert.equal(hits({6: U('panda'), 7: {k: 'panda', rk: 1, cd: 99, n: 0}, 1: {k: 'panda', rk: 1, cd: 99, n: 0}}), 3);
  /* Follet : plus vite seul */
  const shots = g => { const st = mk(g); st.pause = 0; let n = 0; for (let i = 0; i < 30 * 14; i++) { G.step(st, 1 / 30); n += st.ev.filter(e => e.t === 'hit' && e.i === 6 && !e.x).length; st.ev.length = 0; st.lives = 3; } return n; };
  assert.ok(shots({6: U('renard')}) > shots({6: U('renard'), 7: U('renard')}) * 1.4);
  /* Mousselin : se greffe à n'importe qui du même rang, qui garde son espèce */
  const g = mk({0: U('axolotl', 2), 1: U('lion', 2), 2: U('lion', 3), 3: U('panda', 2)}); assert.ok(G.canMerge(g, 0, 1)); assert.ok(G.canMerge(g, 1, 0)); assert.ok(!G.canMerge(g, 0, 2)); assert.ok(!G.canMerge(g, 1, 3));
  assert.ok(G.merge(g, 0, 1)); assert.deepEqual([g.grid[1].k, g.grid[1].rk, g.grid[0]], ['lion', 3, null]);
  /* Épavine : plus fort quand le plateau est chargé */
  const one = g2 => { const st = mk(g2); st.pause = 0; for (let i = 0; i < 30 * 12; i++) { G.step(st, 1 / 30); const h = st.ev.find(e => e.t === 'hit' && e.i === 6); if (h) return h.d; st.ev.length = 0; } return 0; };
  assert.ok(one({6: U('lion'), 0: {k: 'tortue', rk: 7, cd: 99, n: 0}, 1: {k: 'tortue', rk: 7, cd: 99, n: 0}}) > one({6: U('lion')}) * 1.3);
  /* Reliquaire : rend des Éclats à la fusion */
  const t = mk({0: U('tortue', 2), 1: U('tortue', 2)}), before = t.shards; G.merge(t, 0, 1); assert.equal(t.shards - before, 14 * 2 * 2);
  /* Suiron : 1, 3 ou 5 */
  const p = mk({0: U('panthere'), 1: U('panthere')}); assert.equal(G.rule(p, 0), 0); p.grid[2] = U('panthere'); assert.equal(G.rule(p, 0), 0); p.grid[3] = U('panthere'); assert.equal(G.rule(p, 0), 1, 'à 4'); [1, 2, 3].forEach(i => { p.grid[i] = null; }); assert.equal(G.rule(p, 0), 1, 'seul');
  /* Rouillard : échange, ou case vide ; les autres ne bougent pas seuls */
  const w = mk({0: U('rhino', 4), 1: U('lion', 4), 5: U('panda'), 6: U('lion', 2)}); assert.ok(!G.canSwap(w, 1, 5)); assert.ok(!G.canSwap(w, 5, 9)); assert.ok(!G.canSwap(w, 0, 6), 'même rang seulement'); assert.ok(G.swap(w, 1, 0)); assert.deepEqual([w.grid[0].k, w.grid[1].k], ['lion', 'rhino']);
  assert.ok(!G.canSwap(w, 1, 14), 'il dort après un échange'); for (let i = 0; i < 30 * (G.NAP + 0.2); i++) G.step(w, 1 / 30); w.over = false; w.lives = 3; assert.ok(G.swap(w, 1, 14)); assert.equal(w.grid[1], null); assert.equal(w.grid[14].k, 'rhino');
  /* deux Mousselin : un Mousselin d'un rang de plus, jamais une autre espèce */
  for (let sd = 1; sd <= 8; sd++) { const m = G.start({seed: sd}); m.grid[0] = U('axolotl', 2); m.grid[1] = U('axolotl', 2); assert.ok(G.merge(m, 0, 1)); assert.deepEqual([m.grid[1].k, m.grid[1].rk], ['axolotl', 3]); }
  /* le rang ne change que la vitesse : mêmes dégâts par coup, trois fois plus de coups au rang 3 */
  const sp = rk => { const st = mk({6: U('fantome', rk)}); st.pause = 0; st.wave = 6; const ev = []; for (let i = 0; i < 30 * 12; i++) { G.step(st, 1 / 30); ev.push(...st.ev.filter(e => e.t === 'hit')); st.ev.length = 0; st.lives = 3; st.over = false; } return [ev.length, ev[0].d]; };
  const [n1, d1] = sp(1), [n3, d3] = sp(3); assert.equal(d1, d3); assert.ok(n3 > n1 * 2.5 && n3 < n1 * 3.5, n1 + ' puis ' + n3);
  /* raretés : 10 de chaque, les secrets sont légendaires */
  const cnt = {}; G.KEYS.forEach(k => { cnt[G.RAR[k]] = (cnt[G.RAR[k]] || 0) + 1; }); assert.deepEqual(cnt, {c: 10, r: 10, e: 10, l: 10}); for (const k of ['fantome', 'parasite', 'lutin', 'globelin']) assert.equal(G.RAR[k], 'l');
});
test('six familiers de plus : manger, s’enraciner, achever, grossir par fusion, copier, frapper la foule', () => {
  const U = (k, rk = 1) => ({k, rk, cd: 0, n: 0}), mk = (g, o = {}) => { const st = G.start({seed: 3, ...o}); Object.entries(g).forEach(([i, u]) => { st.grid[i] = u; }); return st; };
  assert.equal(G.KEYS.length, 40);
  /* Mange-Rouille */
  const e = mk({0: U('sanglier', 2), 1: U('lion', 2), 2: U('lion', 3), 3: U('panda', 1)}); assert.ok(G.canEat(e, 0, 1)); assert.ok(!G.canEat(e, 0, 2)); assert.ok(!G.canEat(e, 1, 3));
  assert.ok(G.eat(e, 0, 1)); assert.ok(G.eat(e, 0, 3)); assert.deepEqual([e.grid[1], e.grid[3], G.rule(e, 0)], [null, null, 3]);
  const f = mk({0: U('sanglier', 2), 1: U('lion', 2)}, {runes: {sanglier: 'festin'}}), sh = f.shards; G.eat(f, 0, 1); assert.equal(f.shards - sh, 20);
  /* Racinier : pousse sur place, repart de zéro si on le déplace */
  const o = mk({6: {k: 'ours', rk: 1, cd: 99, n: 0}, 0: U('rhino')}); o.pause = 99; for (let i = 0; i < 30 * 9; i++) G.step(o, 1 / 30); assert.equal(G.rule(o, 6), 2); G.swap(o, 0, 6); assert.equal(G.rule(o, 0), 0);
  /* Méduse : achève sous 18 % */
  const x = mk({6: U('fantome')}); x.pause = 0; x.wave = 3; let ex = 0; for (let i = 0; i < 30 * 14; i++) { G.step(x, 1 / 30); ex += x.ev.filter(v => v.t === 'exec').length; x.ev.length = 0; x.lives = 3; } assert.ok(ex >= 2, ex + ' monstres achevés');
  /* Larve : compte les fusions de la partie */
  const l = mk({0: U('parasite'), 1: U('lion'), 2: U('lion'), 3: U('panda'), 4: U('panda')}); assert.equal(G.rule(l, 0), 0); G.merge(l, 1, 2); G.merge(l, 3, 4); assert.equal(G.rule(l, 0), 2);
  assert.equal(G.rule(mk({0: U('parasite')}, {deck: ['parasite', 'lion', 'panda', 'renard', 'rhino'], runes: {parasite: 'essaim'}}), 0), 6);
  /* Lutin : devient la copie, sans rang gagné, même au rang 7 */
  const c = mk({0: U('lutin', 3), 1: U('lion', 3), 2: U('lutin', 7), 3: U('rhino', 7), 4: U('lutin', 2)}); assert.ok(!G.canMerge(c, 4, 1)); assert.ok(G.merge(c, 0, 1)); assert.deepEqual([c.grid[0].k, c.grid[0].rk, c.grid[1].k, c.grid[1].rk], ['lion', 3, 'lion', 3]); assert.equal(c.grid[0].weak, 1, 'la copie est affaiblie'); assert.ok(!c.grid[1].weak);
  assert.ok(G.merge(c, 3, 2)); assert.deepEqual([c.grid[2].k, c.grid[2].rk, c.grid[3].k], ['rhino', 7, 'rhino']); assert.equal(c.merges, 0, 'une copie n’est pas une fusion');
  /* Globelin : frappe tout le monde dès 6 monstres */
  const g = mk({7: U('globelin')}); for (let j = 0; j < 7; j++) g.foes.push({id: 90 + j, type: 'n', hp: 500, max: 500, p: 0.1 + j * 0.02, spd: 0, slow: 0, slowT: 0, rootT: 0, burn: 0, burnT: 0, psn: 0, psnT: 0, markT: 0, rust: 0}); g.pause = 99; g.wave = 1;
  assert.equal(G.rule(g, 7), 1); G.step(g, 0.05); assert.equal(new Set(g.ev.filter(v => v.t === 'hit').map(v => v.id)).size, 7); g.foes.length = 3; assert.equal(G.rule(g, 7), 0);
  for (const k of G.KEYS) assert.equal(G.RUNES[k].length, 2);
});
test('les six derniers : flaque, pair ou impair, renvoi, même cible, encre, temps arrêté', () => {
  const U = (k, rk = 1) => ({k, rk, cd: 0, n: 0}), F = (id, p, hp = 5000) => ({id, type: 'n', hp, max: hp, p, spd: 0, slow: 0, slowT: 0, rootT: 0, burn: 0, burnT: 0, psn: 0, psnT: 0, markT: 0, rust: 0});
  const mk = (g, foes, o = {}) => { const st = G.start({seed: 3, ...o}); Object.entries(g).forEach(([i, u]) => { st.grid[i] = u; }); st.foes = foes; st.pause = 99; st.wave = 1; return st; };
  const go = (st, sec) => { const ev = []; for (let i = 0; i < 30 * sec; i++) { G.step(st, 1 / 30); ev.push(...st.ev); st.ev.length = 0; } return ev; };
  /* Infusette : une flaque devant le premier monstre, qui le brûle */
  const h = mk({7: {k: 'herisson', rk: 1, cd: 99, n: 0}}, [F(1, 0.3)]); const e1 = go(h, 6); assert.equal(e1.filter(e => e.t === 'pool').length, 1); assert.ok(h.foes[0].hp < 5000);
  /* Vitrelle : impair = zone, pair = rapide */
  const v1 = mk({7: U('chauve')}, [F(1, 0.5), F(2, 0.52)]); assert.equal(G.rule(v1, 7), 1); go(v1, 3); assert.ok(v1.foes[0].hp < 5000, 'impair : le voisin est touché');
  const v2 = mk({7: U('chauve'), 8: {k: 'chauve', rk: 1, cd: 99, n: 0}}, [F(1, 0.5), F(2, 0.52)]); assert.equal(G.rule(v2, 7), 2); const n2 = go(v2, 6).filter(e => e.t === 'hit' && e.i === 7).length; assert.equal(v2.foes[0].hp, 5000);
  const v3 = mk({7: U('chauve')}, [F(1, 0.5)]); assert.ok(n2 > go(v3, 6).filter(e => e.t === 'hit' && e.i === 7).length * 1.8, 'pair : bien plus de coups');
  /* Filandre : renvoie au départ, une seule fois par monstre, jamais un boss */
  const a = mk({7: U('araignee', 7)}, [F(1, 0.6, 9e9)]); const ea = go(a, 60); assert.equal(ea.filter(e => e.t === 'back').length, 1); assert.equal(a.foes[0].p, 0);
  const ab = mk({7: U('araignee', 7)}, [{...F(1, 0.6, 9e9), type: 'b'}]); assert.equal(go(ab, 60).filter(e => e.t === 'back').length, 0);
  /* Cirelle : monte sur la même cible, retombe en changeant */
  const c = mk({7: U('salamandre')}, [F(1, 0.6, 9e9)]); const hc = go(c, 8).filter(e => e.t === 'hit'); assert.ok(hc[hc.length - 1].d > hc[0].d * 1.8); const top = G.rule(c, 7); assert.ok(top >= 8);
  c.foes = [F(2, 0.6, 9e9)]; go(c, 0.8); assert.ok(G.rule(c, 7) < 3);
  /* Plumencre : la tache fait mal pour tous, et il vise d'abord un monstre propre */
  const k1 = mk({7: U('corbeau'), 8: U('lion')}, [F(1, 0.6)]); go(k1, 6); const k0 = mk({7: {k: 'corbeau', rk: 1, cd: 99, n: 0}, 8: U('lion')}, [F(1, 0.6)]); go(k0, 6); assert.ok(5000 - k1.foes[0].hp > (5000 - k0.foes[0].hp) * 1.15);
  const k2 = mk({7: U('corbeau')}, [F(1, 0.6), F(2, 0.4)]); go(k2, 2.5); assert.ok(k2.foes[0].inkT > 0 && k2.foes[1].inkT > 0);
  /* Tictac : arrête tout le monde, et deux Tictac ne s'enchaînent pas */
  const s1 = mk({7: U('souris'), 8: U('souris')}, [F(1, 0.2), F(2, 0.3)]); const es = go(s1, 8.3); assert.equal(es.filter(e => e.t === 'stop').length, 1); assert.ok(s1.foes.every(f => f.rootT > 0));
  for (const k of G.KEYS) assert.equal(G.RUNES[k].length, 2);
});
test('héros : un pouvoir par classe, qui se charge avec le temps et les familiers posés', () => {
  const U = (k, rk = 1) => ({k, rk, cd: 99, n: 0}), F = (id, p, hp = 5000, type = 'n') => ({id, type, hp, max: hp, p, spd: 0, slow: 0, slowT: 0, rootT: 0, burn: 0, burnT: 0, psn: 0, psnT: 0, markT: 0, rust: 0});
  const mk = (hero, foes = [F(1, 0.5), F(2, 0.48), F(3, 0.1)]) => { const st = G.start({seed: 2, hero}); st.wave = 3; st.pause = 99; st.foes = foes; st.grid[0] = U('panda', 2); st.grid[1] = U('lion', 2); return st; };
  assert.equal(G.start({hero: 'zz'}).hero, ''); assert.equal(G.HEROES.length, 11);
  const a = mk('g'); assert.ok(!G.heroCast(a), 'pas encore chargé'); let t = 0; while (!G.heroReady(a) && t < 200) { G.step(a, 0.5); t += 0.5; } assert.ok(t > 20 && t < 60, 'chargé en ' + t + ' s');
  const b = mk('g'); for (let i = 0; i < 13; i++) b.grid[i + 2] = U('panda'); let t2 = 0; while (!G.heroReady(b) && t2 < 200) { G.step(b, 0.5); t2 += 0.5; } assert.ok(t2 < t, 'plus de familiers, plus vite');
  assert.ok(G.heroCast(a)); assert.equal(a.hc, 0); assert.ok(a.foes.length < 3 || a.foes[0].hp < 5000);
  const go = (h, foes) => { const st = mk(h, foes); st.hc = 1; const ok = G.heroCast(st); return [st, ok]; };
  const [r1] = go('r'); assert.ok(r1.foes[0].rootT > 3 && r1.foes[2].rootT === 0, 'Rôdeur : barre la tête de la colonne');
  const [m1] = go('m'); assert.ok(m1.fury > 5);
  const [s1] = go('s'); assert.equal(s1.lives, 3); const s2 = mk('s'); s2.lives = 1; s2.hc = 1; G.heroCast(s2); assert.equal(s2.lives, 2);
  const [t1] = go('gm'); assert.ok(t1.foes.every(f => f.rootT > 0 && f.hp < 5000));
  const p1 = mk('gs', [F(1, 0.999)]); p1.hc = 1; G.heroCast(p1); p1.foes[0].spd = 1; G.step(p1, 0.1); assert.equal(p1.lives, 3, 'Paladin : le prochain monstre ne coûte rien'); p1.foes = [{...F(2, 0.999), spd: 1}]; G.step(p1, 0.1); assert.equal(p1.lives, 2);
  const [l1] = go('gr'); assert.ok(l1.foes.every(f => Math.abs(f.hp - 3500) < 1));
  const [o1] = go('mr'); assert.equal(o1.foes.filter(f => f.hp > 0).length, 2); const [o2] = go('mr', [F(1, 0.5, 1000, 'b')]); assert.equal(o2.foes[0].hp, 850);
  const [d1] = go('rs'); assert.equal(d1.grid[0].rk + d1.grid[1].rk, 5);
  const [g1] = go('ms'); assert.equal(g1.shards, 100 + 20);
  const [e1, ok] = go('g', []); assert.ok(!ok && e1.hc === 1, 'sans monstre, le pouvoir reste prêt');
});
/* Un monstre posé à la main : hp points de vie, à la position p du chemin, à la vitesse spd */
const F = (id, type, p = 0.5, hp = 1, spd = 0) => ({id, type, hp, max: hp, p, spd, slow: 0, slowT: 0, rootT: 0, burn: 0, burnT: 0, psn: 0, psnT: 0, markT: 0, rust: 0});
const U = (k, rk, cd = 99) => ({k, rk, cd, n: 0});
const ds = (d, sec) => { for (let i = 0; i < sec * 30 && !d.over; i++) G.duelStep(d, 1 / 30); return d; };
/* avance le duel tant qu'il reste dans la phase ph (2 minutes au plus : un test ne doit jamais tourner sans fin) */
const past = (d, ph) => { for (let i = 0; i < 30 * 120 && !d.over && d.ph === ph; i++) G.duelStep(d, 1 / 30); assert.ok(!d.over && d.ph !== ph, 'encore en phase ' + ph + (d.over ? ' (duel fini)' : '')); return d; };

test('coup critique : 5 % des coups, dégâts doublés ; les dégâts de chaque espèce sont comptés (poison et héros compris)', () => {
  assert.equal(G.CRIT, 0.05); assert.equal(G.CRIT_X, 2);
  const st = G.start({seed: 21}); st.wave = 3; st.pause = 1e9; st.grid[7] = U('panda', 7, 0); st.foes = [F(1, 'n', 0.5, 1e9)]; let hits = 0, crits = 0; const ds2 = new Set();
  for (let i = 0; i < 30 * 60; i++) { G.step(st, 1 / 30); st.ev.forEach(e => { if (e.t === 'hit') { hits++; if (e.cr) crits++; ds2.add(e.d); } }); st.ev.length = 0; }
  assert.ok(hits > 600, hits + ' coups'); assert.ok(crits / hits > 0.02 && crits / hits < 0.09, 'part de critiques : ' + (crits / hits).toFixed(3)); assert.deepEqual([...ds2].sort((a, b) => a - b), [9, 18], 'un critique frappe deux fois plus fort');
  assert.ok(Math.abs(st.dm.panda - (1e9 - st.foes[0].hp)) < 1, 'tout ce que le monstre a perdu est compté au Renuit');
  /* pas de dégâts comptés en trop sur un monstre achevé ; le poison va à celui qui l'a posé, le pouvoir du héros au héros */
  const k = G.start({seed: 3}); k.wave = 1; k.pause = 1e9; k.grid[7] = U('lion', 1, 0); k.foes = [F(1, 'n', 0.5, 10)]; G.step(k, 0.05); assert.equal(k.foes.length, 0); assert.equal(k.dm.lion, 10);
  const q = G.start({seed: 3, deck: ['panthere', 'panda', 'renard', 'lion', 'tortue']}); q.wave = 1; q.pause = 1e9; q.grid[7] = U('panthere', 1, 0); q.foes = [F(1, 'n', 0.5, 1e6)]; G.step(q, 0.05); q.grid[7] = null; const d0 = q.dm.panthere; for (let i = 0; i < 60; i++) G.step(q, 1 / 30); assert.ok(q.dm.panthere > d0 + 5, 'le poison continue de compter pour le Suiron');
  const h = G.start({seed: 3, hero: 'g'}); h.wave = 2; h.pause = 1e9; h.hc = 1; h.foes = [F(1, 'n', 0.5, 1e6)]; assert.ok(G.heroCast(h)); assert.ok(h.dm.hero > 0);
});

test('duel : une minuterie par vague (60, 55, 45, 35, 25 s), les mêmes monstres des deux côtés, chaque monstre tué part chez l’autre une seule fois', () => {
  assert.deepEqual([1, 2, 4, 5, 6, 7, 8, 9, 15].map(G.waveT), [60, 55, 55, 45, 45, 35, 35, 25, 25]); assert.deepEqual([1, 4, 5, 8, 9, 20].map(G.bossCount), [1, 1, 2, 2, 3, 3]);
  const d = G.duel({seed: 5, level: 4}); assert.ok(d.a.hold && d.b.hold); assert.equal(d.level, 4); assert.equal(G.duel({level: 99}).level, 10); assert.equal(d.ph, 'pre'); assert.deepEqual(d.nextK, ['meute'], 'le boss le plus simple ouvre');
  assert.ok(G.duel({level: 0}).b.eco < G.duel({level: 4}).b.eco && G.duel({level: 5}).b.eco < G.duel({level: 10}).b.eco); assert.ok(G.duel({level: 4}).b.iq < 0.5 && G.duel({level: 5}).b.iq >= 0.5, 'dès le rival 5, il remplit son plateau avant de fusionner');
  d.botT = 1e9; ds(d, 4); assert.deepEqual([d.wave, d.ph, d.a.wave, d.b.wave, d.wt], [1, 'run', 1, 1, 60]); assert.ok(d.pt > 58 && d.pt <= 60);
  ds(d, 14); assert.ok(d.a.foes.length >= 5); assert.deepEqual(d.a.foes.map(f => f.type + f.max), d.b.foes.map(f => f.type + f.max), 'le même flot des deux côtés');
  /* un monstre tué chez moi arrive chez le rival, un Élite en envoie deux, un sbire ou un monstre déjà envoyé n'envoie rien */
  const e = G.duel({seed: 5}); e.botT = 1e9; ds(e, 4); e.spN = G.DU.n; e.a.grid[7] = U('panda', 3, 0);
  const kill = type => { e.a.foes = [F(1, type)]; const n0 = e.b.foes.filter(f => f.type === 'x').length; for (let i = 0; i < 40 && e.a.foes.length; i++) G.duelStep(e, 1 / 30); e.a.ev.length = 0; return e.b.foes.filter(f => f.type === 'x').length - n0; };
  assert.equal(kill('n'), 1); assert.equal(kill('f'), 1); assert.equal(kill('e'), 2); assert.equal(kill('m'), 0); assert.equal(kill('x'), 0, 'pas d’aller-retour'); assert.equal(e.sent.a, 4); assert.ok(e.bev.some(v => v.t === 'sent'));
  e.ph = 'next'; e.pt = 99; assert.equal(kill('n'), 0, 'hors du flot, rien ne part chez l’autre');
  /* les boss du duel : les sbires d'abord, trois boss doux jusqu'à la vague 4, jamais deux fois le même dans une vague */
  for (let sd = 1; sd <= 12; sd++) { const x = G.duel({seed: sd * 13}); assert.equal(x.order[0], 'meute'); x.order.slice(1, 4).forEach(kd => assert.ok(['dodo', 'pousse', 'scission', 'fievre'].includes(kd), kd)); assert.deepEqual(x.order.slice(4).sort(), G.BOSSES.slice().sort()); }
});

test('duel : la vie des monstres monte avec le temps de flot (douce pendant les deux premières vagues, puis raide) ; personne ne tombe avant la vague 3', () => {
  const h = (t, lv) => G.hpFlow(t, lv); assert.equal(G.DU.n, 90);
  assert.ok(h(0, 0) <= 50 && h(60, 0) < 220 && h(115, 0) < 360, 'début doux : ' + [h(0, 0), h(60, 0), h(115, 0)]); assert.ok((h(250, 0) - h(115, 0)) / 135 > 3 * (h(115, 0) - h(0, 0)) / 115, 'puis la pente se redresse'); assert.ok((h(400, 0) - h(250, 0)) / 150 > 2 * (h(250, 0) - h(115, 0)) / 135, 'et encore après la 5e vague : c’est elle qui finit les duels');
  [0, 30, 60, 115].forEach(t => assert.equal(h(t, 10), h(t, 0), 'les deux premières vagues sont les mêmes à tous les niveaux')); assert.ok(h(250, 10) > h(250, 4) * 1.5 && h(250, 4) === h(250, 0), 'face aux meilleurs rivaux, des monstres plus costauds');
  /* les monstres du flot naissent avec la vie du moment, des deux côtés, et marchent plus vite qu'en jeu seul */
  const d = G.duel({seed: 5, level: 9}); d.botT = 1e9; ds(d, 9); const f = d.a.foes[d.a.foes.length - 1]; assert.equal(f.max, Math.round(Math.round(G.hpPal(1, d.wt - d.pt, 0, 9) * (1 + G.DU.deb)) * G.DU.q * G.DU.fill[0])); assert.ok(Math.abs(f.spd / (0.052 * 1.01) - G.DU.fs) < 0.01);
  /* relevé sur trois vidéos (28 déc. 2026) : la vie monte par paliers de 10 s, saute au début de chaque vague, et la moyenne d'une vague reste celle de la courbe */
  const P = G.hpPal; assert.equal(P(1, 0, 0, 0), P(1, 9.9, 0, 0)); assert.ok(P(1, 10, 0, 0) > P(1, 9.9, 0, 0)); assert.equal(P(1, 20, 0, 0) - P(1, 10, 0, 0), P(1, 10, 0, 0) - P(1, 0, 0, 0), 'paliers égaux');
  assert.ok(P(2, 0, 60, 0) > P(1, 59, 0, 0), 'saut à la vague 2'); assert.ok(P(4, 0, 170, 0) - P(3, 54, 115, 0) > 1.5 * (P(3, 54, 115, 0) - P(3, 44, 115, 0)), 'le saut entre deux vagues dépasse un palier');
  { let m = 0; for (let s = 0; s < 60; s++) m += P(1, s, 0, 0) / 60; assert.ok(Math.abs(m - (h(0, 0) + h(60, 0)) / 2) < 2, 'moyenne de la vague 1 : ' + m); }
  /* un Élite vers la 17e et la 37e seconde : deux par vague longue, un seul dès que la vague dure 35 s */
  const el = w => { let n = 0; for (let j = 0; j < G.DU.n; j++) if (G.flowKind(w, j, G.DU.n) === 'e') n++; return n; }; assert.deepEqual([1, 2, 4, 6, 7, 9].map(el), [2, 2, 2, 2, 1, 1]);
  /* Élites et boss paient un montant fixe multiplié par la vague ; les autres montent doucement */
  { const x = G.duel({seed: 3, level: 0}); x.botT = 1e9; ds(x, 4); const pay = (type, w) => { x.a.wave = w; const b = x.a.shards; x.a.foes = [F(90, type, 0.4, 1)]; x.a.grid[7] = U('panda', 7, 0); for (let i = 0; i < 90 && x.a.foes.some(f => f.id === 90 && f.hp > 0); i++) G.step(x.a, 1 / 30); return x.a.shards - b; };
    assert.equal(pay('e', 1), G.DU.rew.e); assert.equal(pay('e', 4), 4 * G.DU.rew.e); assert.equal(pay('n', 4), Math.round(G.DU.rew.n * 1.3)); }
  /* 40 duels d'un débutant (12 étaient trop peu : le hasard des graines décidait) contre le rival le plus faible : il ne tombe jamais avant la vague 3 (et gagne presque toujours) */
  let early = 0, won = 0; for (let s = 1; s <= 40; s++) { const x = G.duel({seed: s * 53 + 11, level: 0}); x.a.iq = 0; let a = 0; for (let j = 0; j < 30 * 60 * 30 && !x.over; j++) { G.duelStep(x, 1 / 30); x.a.ev.length = 0; x.bev.length = 0; if ((a -= 1 / 30) <= 0) { a = 1; G.botAct(x.a); } } if (x.win === 'a') won++; else if (x.wave <= 2) early++; }
  assert.ok(early <= 1, 'un débutant tombé avant la vague 3'); assert.ok(won >= 30, 'débutant contre le rival 0 : ' + won + ' victoires sur 40');
});

test('duel : à zéro les monstres restants disparaissent et le Reflet arrive ; ce qu’il encaisse grossit les boss de l’autre camp ; le premier à battre ses boss est payé', () => {
  const d = G.duel({seed: 9, level: 5}); d.botT = 1e9; ds(d, 4); assert.equal(d.ph, 'run'); d.spN = G.DU.n; d.a.foes = [F(1, 'n', 0.4, 50)]; d.b.foes = [F(1, 'n', 0.4, 50), F(2, 'e', 0.2, 50)];
  d.pt = 0.01; G.duelStep(d, 0.02); assert.equal(d.ph, 'ref'); assert.deepEqual([d.a.foes.map(f => f.type), d.b.foes.map(f => f.type), d.a.lives, d.b.lives], [['p'], ['p'], 3, 3]); assert.ok(d.a.ev.some(v => v.t === 'gone') && d.a.ev.some(v => v.t === 'reflet'));
  d.a.grid[7] = U('panda', 2, 0); ds(d, 3); const p = d.a.foes[0]; assert.ok(d.a.ref > 100 && d.b.ref === 0); assert.equal(p.hp, p.max, 'le Reflet ne meurt pas'); assert.ok(Math.abs(d.a.dm.panda - d.a.ref) < 1e-6); assert.ok(p.p > 0.1 && p.p < 0.5, 'il avance sur le chemin');
  p.rootT = 9; p.slow = 0.6; p.slowT = 9; const p0 = p.p; G.duelStep(d, 0.5); assert.ok(p.p - p0 > 0.02, 'rien ne l’arrête');
  past(d, 'ref');
  const boss = st => st.foes.filter(f => f.type === 'b'), ba = boss(d.a), bb = boss(d.b); assert.equal(d.ph, 'boss'); assert.deepEqual([ba.length, bb.length, ba[0].pow, bb[0].pow], [1, 1, 'meute', 'meute']); assert.ok(!d.a.foes.some(f => f.type === 'p'));
  assert.equal(ba[0].max, G.bossHp(1, 1) + d.rest.b, 'mon boss : le rival n’a rien fait à son Reflet, mais mes monstres restants comptent'); assert.ok(Math.abs(bb[0].max - (G.bossHp(1, 1) + G.refShare(1) * d.ref.a)) <= 1, 'son boss : sa vie de base plus ma part du Reflet'); assert.ok(d.rest.a > 0 && Math.abs(d.ref.a - d.a.ref - d.rest.a) < 1e-6, 'ses monstres restants vont à son boss'); assert.deepEqual([G.refShare(1), G.refShare(9)], [1, 1], 'tout ce que le Reflet encaisse passe aux boss d’en face, dès la vague 1');
  /* j'ai des familiers, lui non : je bats mon boss, le sien passe (2 vies, et ses sbires une chacun) ; je suis payé d'être le premier */
  d.a.grid[6] = U('panda', 7, 0); d.a.grid[8] = U('panda', 7, 0); d.b.lives = 30; past(d, 'boss');
  /* 31 déc. 2026 : le premier n'attend que DU.att secondes ; le boss du plus lent, emballé, continue pendant la vague suivante */
  assert.deepEqual([d.first, d.a.lives, d.ph], ['a', 3, 'next']); assert.ok(boss(d.b).length === 1 && boss(d.b)[0].firm, 'le boss du plus lent marche encore'); assert.ok(Math.abs(d.a.eco - G.DU.first) < 1e-9 && d.b.eco < 1);
  past(d, 'next'); assert.deepEqual([d.wave, d.ph, d.wt], [2, 'run', 55]); assert.equal(d.kinds.length, 1); for (let j = 0; j < 30 * 45 && boss(d.b).length; j++) G.duelStep(d, 1 / 30); assert.ok(!boss(d.b).length && d.b.lives <= 28, 'le boss du rival est passé : ' + d.b.lives);
  /* un boss qu'on retient sans le battre s'emballe au bout de 40 s : plus rien ne l'arrête, et le duel avance */
  const g = G.duel({seed: 9, level: 5}); g.botT = 1e9; ds(g, 4); g.spN = G.DU.n; g.pt = 0.01; G.duelStep(g, 0.02); past(g, 'ref'); g.a.lives = g.b.lives = 99;
  const stuck = () => [g.a, g.b].forEach(st => st.foes.forEach(f => { if (f.type === 'b' && !f.firm) { f.rootT = 9; f.hp = f.max = 1e9; f.powT = 1e9; } }));
  for (let i = 0; i < 30 * 39; i++) { stuck(); G.duelStep(g, 1 / 30); } assert.equal(g.ph, 'boss'); assert.ok(g.a.foes.find(f => f.type === 'b').p < 0.1, 'retenu');
  past(g, 'boss'); assert.ok(g.a.ev.some(e => e.t === 'rage')); assert.equal(g.ph, 'next');
  /* plus loin : deux boss dès la vague 5, trois dès la 9, les mêmes des deux côtés (les deux camps joués par le robot, sans pouvoir tomber) */
  const x = G.duel({seed: 77, level: 8}); let a = 0; const seen = {};
  for (let i = 0; i < 30 * 60 * 20 && x.wave < 10; i++) { x.a.lives = x.b.lives = 99; const ph = x.ph; G.duelStep(x, 1 / 30); x.a.ev.length = 0; x.bev.length = 0; if ((a -= 1 / 30) <= 0) { a = 0.8; G.botAct(x.a); }
    if (ph === 'ref' && x.ph === 'boss') { seen[x.wave] = boss(x.a).map(f => f.pow); assert.deepEqual(seen[x.wave], boss(x.b).map(f => f.pow)); assert.equal(new Set(seen[x.wave]).size, seen[x.wave].length); } }
  assert.deepEqual([1, 4, 5, 8, 9].map(w => seen[w].length), [1, 1, 2, 2, 3]);
});

test('duel : le premier Refuge tombé perd ; à chute égale, le moins de vie de monstres sur son chemin, puis le plus de monstres tués ; même graine, même duel', () => {
  const tie = (ha, hb, ka) => { const d = G.duel({seed: 3}); d.botT = 1e9; ds(d, 4); d.spN = G.DU.n; d.a.lives = d.b.lives = 1; d.a.kills = ka || 0;
    d.a.foes = [F(1, 'n', 0.9999, 5, 0.05), F(2, 'n', 0.2, ha)]; d.b.foes = [F(1, 'n', 0.9999, 5, 0.05), F(2, 'n', 0.2, hb)]; G.duelStep(d, 0.1); assert.ok(d.over && d.a.over && d.b.over); return d.win; };
  assert.equal(tie(500, 100), 'b'); assert.equal(tie(100, 500), 'a'); assert.equal(tie(100, 100, 5), 'a'); assert.equal(tie(100, 100), 'draw');
  /* personne ne joue : égalité ; je ne fais rien et le rival joue : il gagne */
  const idle = G.duel({seed: 3}); idle.botT = 1e9; let t = 0; while (!idle.over && t < 300) { G.duelStep(idle, 0.1); t += 0.1; idle.a.ev.length = 0; } assert.ok(idle.over && idle.win === 'draw', 'égalité parfaite : ' + idle.win);
  assert.equal(G.duelRun({seed: 4, level: 5, meEvery: Infinity}).win, 'b');
  const r1 = G.duelRun({seed: 31, level: 6, meEvery: 1}), r2 = G.duelRun({seed: 31, level: 6, meEvery: 1}); assert.deepEqual([r1.win, Math.round(r1.t), r1.sent, r1.wave], [r2.win, Math.round(r2.t), r2.sent, r2.wave]);
  /* 16 duels par niveau (mesuré sur 60 : le joueur simulé gagne toujours au niveau 0, une fois sur quatre au niveau 10) ; un duel serré dure 8 à 10 minutes, comme demandé par le propriétaire */
  const lot = lv => { let n = 0; const ts = []; for (let s = 1; s <= 16; s++) { const d = G.duelRun({seed: s * 17, level: lv, meEvery: 1}); if (d.win === 'a') n++; ts.push(d.t / 60); } ts.sort((x, y) => x - y); return [n, ts[8]]; };
  const easy = lot(0), hard = lot(10); assert.ok(easy[0] >= 14, 'niveau 0 : ' + easy[0] + ' victoires sur 16'); assert.ok(hard[0] <= 10, 'niveau 10 : ' + hard[0] + ' victoires sur 16'); assert.ok(easy[0] - hard[0] >= 5, 'écart : ' + easy[0] + ' contre ' + hard[0]);
  assert.ok(hard[1] > 6.5 && hard[1] < 11.5, 'durée d’un duel serré : ' + hard[1].toFixed(1) + ' min'); assert.ok(easy[1] > 3.5 && easy[1] < hard[1], 'un rival faible tombe plus vite : ' + easy[1].toFixed(1) + ' min');
});

test('quatre boss de plus : verdict, vent, fièvre, dédoublement, et le geste qui les contre', () => {
  /* verdict : la moitié des familiers (5 au plus) est marquée ; rang 2 et plus : un rang de moins ; rang 1 : perdu ; fusionné à temps : sauvé ; rien ne ralentit ce boss */
  const v = G.start({seed: 3}); v.wave = 5; v.pause = 1e9; for (let i = 0; i < 8; i++) v.grid[i] = U('panda', i < 4 ? 1 : 2); const bv = G._addFoe(v, 'b', 0.1, {pow: 'verdict'}); assert.ok(bv.firm); G._bossPower(v, bv);
  const marked = v.grid.map((u, i) => u && u.doom > 0 ? i : -1).filter(i => i >= 0); assert.equal(marked.length, 4); assert.equal(v.ev.filter(e => e.t === 'doom').length, 4);
  const m = marked[0], mate = v.grid.findIndex((u, i) => u && i !== m && !(u.doom > 0) && u.rk === v.grid[m].rk); assert.ok(mate >= 0); assert.ok(G.merge(v, m, mate)); assert.ok(!(v.grid[mate].doom > 0), 'fusionné : il échappe au verdict');
  const before = marked.slice(1).map(i => v.grid[i].rk); bv.rootT = 9; bv.slow = 0.6; bv.slowT = 9; const p0 = bv.p; G.step(v, 0.5); assert.ok(bv.p - p0 > 0.004, 'ni étourdi ni ralenti');
  run(v, G.DOOM_T + 0.2); marked.slice(1).forEach((i, j) => { if (before[j] === 1) assert.equal(v.grid[i], null, 'un rang 1 marqué disparaît'); else assert.equal(v.grid[i].rk, before[j] - 1); }); assert.ok(v.ev.some(e => e.t === 'judged'));
  const many = G.start({seed: 4}); many.wave = 5; for (let i = 0; i < 14; i++) many.grid[i] = U('panda', 2); G._bossPower(many, G._addFoe(many, 'b', 0.1, {pow: 'verdict'})); assert.equal(many.grid.filter(u => u && u.doom > 0).length, 5, 'jamais plus de 5');
  /* vent : une rangée va glisser d'une case ; un toucher dessus la retient ; sinon elle glisse (celui du bout rentre de l'autre côté) et le Racinier repart de zéro */
  const w = G.start({seed: 4}); w.wave = 5; w.pause = 1e9; w.grid[5] = U('ours', 1); w.grid[5].age = 12; w.grid[9] = U('panda', 2); const bw = G._addFoe(w, 'b', 0.1, {pow: 'pousse'}); G._bossPower(w, bw);
  assert.ok(w.push && w.push.r === 1 && Math.abs(w.push.dir) === 1); assert.equal(G.hold(w, 2), false, 'pas la bonne rangée'); assert.equal(G.hold(w, 7), true); assert.equal(w.push, null); assert.ok(w.ev.some(e => e.t === 'held'));
  G._bossPower(w, bw); w.push.dir = 1; run(w, G.PUSH_T + 0.1); assert.equal(w.push, null); assert.equal(w.grid[6].k, 'ours'); assert.ok(w.grid[6].age < 0.3); assert.equal(w.grid[5].k, 'panda', 'celui du bout rentre de l’autre côté'); assert.equal(w.grid[9], null);
  /* fièvre : un malade attaque bien moins vite, le mal passe à un voisin ; fusionner le malade le guérit ; le boss tombé, tout le monde est guéri */
  const s = G.start({seed: 5}); s.wave = 5; s.pause = 1e9; s.grid[6] = U('panda', 1); s.grid[7] = U('panda', 1); s.grid[1] = U('renard', 2); const bs = G._addFoe(s, 'b', 0.1, {pow: 'fievre', hp: 1e9}); G._bossPower(s, bs);
  const ill = () => s.grid.map((u, i) => u && u.sick > 0 ? i : -1).filter(i => i >= 0); assert.equal(ill().length, 1); const i0 = ill()[0], ok0 = [1, 6, 7].find(i => i !== i0);
  s.grid[i0].cd = 50; s.grid[ok0].cd = 50; G.step(s, 0.5); assert.ok(Math.abs((50 - s.grid[i0].cd) / (50 - s.grid[ok0].cd) - 0.4) < 0.01, 'le malade attaque à 40 % de sa cadence');
  run(s, 3); assert.ok(ill().length >= 2, 'le mal passe à un voisin'); if (s.grid[6].sick > 0 || s.grid[7].sick > 0) { assert.ok(G.merge(s, 6, 7)); assert.ok(!(s.grid[7].sick > 0), 'fusionné : guéri'); }
  s.foes = []; G.step(s, 0.05); assert.equal(ill().length, 0); assert.ok(s.grid.every(u => !u || !u.imm));
  /* dédoublement : il tombe, deux moitiés sans pouvoir prennent sa place ; une moitié qui passe coûte une seule vie ; une moitié ne se dédouble pas */
  const c = G.start({seed: 6}); c.wave = 5; c.pause = 1e9; c.grid[7] = U('lion', 1, 0); const bc = G._addFoe(c, 'b', 0.3, {pow: 'scission', hp: 10}); G.step(c, 0.05);
  assert.ok(!c.foes.includes(bc)); assert.deepEqual(c.foes.map(f => [f.type, f.half, f.pow, f.look, f.max]), [['b', 1, undefined, 'scission', 3], ['b', 1, undefined, 'scission', 3]]); assert.ok(c.ev.some(e => e.t === 'split'));
  c.grid[7] = null; c.foes[0].p = 0.9999; G.step(c, 0.1); assert.equal(c.lives, 2); c.grid[7] = U('lion', 1, 0); G.step(c, 0.05); assert.equal(c.foes.length, 0);
  /* seul aussi, les nouveaux boss suivent les quatre premiers : vagues 25, 30, 35, 40 */
  const o = G.start({seed: 2}); [25, 30, 35, 40].forEach((wv, j) => { o.wave = wv; assert.equal(G._addFoe(o, 'b').pow, ['verdict', 'pousse', 'fievre', 'scission'][j]); });
});

test('joueur simulé : l’habitué remplit son plateau avant de fusionner, retient la rangée poussée et renforce son meilleur attaquant ; le débutant fusionne tout de suite', () => {
  const play = iq => { const st = G.start({seed: 8}); st.iq = iq; st.shards = 1200; st.pause = 1e9; for (let i = 0; i < 14; i++) G.botAct(st); return st; };
  const pro = play(1), deb = play(0), units = st => st.grid.filter(Boolean); assert.ok(units(pro).length >= 12 && units(pro).every(u => u.rk === 1), 'habitué : ' + units(pro).length + ' familiers de rang 1'); assert.ok(units(deb).length < units(pro).length && units(deb).some(u => u.rk > 1), 'débutant : il a déjà fusionné');
  const wind = iq => { const st = G.start({seed: 8}); st.iq = iq; st.grid[6] = U('panda', 1); st.push = {r: 1, dir: 1, t: 2}; G.botAct(st); return st.push; };
  assert.equal(wind(1), null); assert.equal(wind(0.3), null); assert.ok(wind(0.2), 'trop distrait pour retenir la rangée');
  /* plateau plein, sans paire : l'habitué renforce l'espèce qui a fait le plus de dégâts, pas la plus présente */
  const full = iq => { const st = G.start({seed: 8}); st.iq = iq; st.pause = 1e9; const D = st.deck; for (let i = 0; i < 15; i++) st.grid[i] = U(i < 9 ? D[4] : D[1], 2 + (i % 5)); st.dm = {[D[1]]: 5000, [D[4]]: 10}; st.shards = 150; G.botAct(st); return [G.lvOf(st, D[1]), G.lvOf(st, D[4])]; };
  assert.deepEqual(full(1), [2, 1]); assert.deepEqual(full(0.6), [1, 2]);
});

test('Renforcer fait aussi monter le pouvoir propre des familiers de soutien et de contrôle', () => {
  const F = (id, type, p, hp) => ({id, type, hp, max: hp, p, spd: 0, slow: 0, slowT: 0, rootT: 0, burn: 0, burnT: 0, psn: 0, psnT: 0, markT: 0, rust: 0, img: id});
  const base = lv => { const st = G.start({seed: 3, deck: ['lion', 'pegase', 'tortue', 'souris', 'corbeau']}); st.grid.fill(null); st.pause = 99; st.left = []; st.wave = 1; st.lv = {pegase: lv, tortue: lv, souris: lv, corbeau: lv}; return st; };
  const first = (st, t, n = 400) => { for (let j = 0; j < n; j++) { G.step(st, 1 / 30); const e = st.ev.find(x => x.t === t); if (e) return e; st.ev.length = 0; } return null; };
  /* Phalène : ses voisins frappent plus fort à chaque niveau */
  const aura = lv => { const st = base(lv); st.grid[6] = {k: 'lion', rk: 1, cd: 0, n: 0}; st.grid[7] = {k: 'pegase', rk: 1, cd: 99, n: 0}; st.foes = [F(1, 'e', 0.3, 1e6)]; return first(st, 'hit').d; };
  assert.ok(aura(5) > aura(1), `aura : ${aura(1)} puis ${aura(5)}`);
  /* Reliquaire : plus d'Éclats à chaque niveau ; le butin réduit d'un rival de duel s'y applique aussi */
  const gain = (lv, eco) => { const st = base(lv); if (eco) st.eco = eco; st.grid[6] = {k: 'tortue', rk: 2, cd: 99, n: 0}; return first(st, 'gain').n; };
  assert.deepEqual([gain(1), gain(3), gain(5), gain(1, 0.5)], [12, 18, 24, 6]);
  /* Tictac : l'arrêt dure plus longtemps */
  const stop = lv => { const st = base(lv); st.grid[6] = {k: 'souris', rk: 1, cd: 99, n: 0}; st.foes = [F(1, 'n', 0.3, 1e6)]; first(st, 'stop'); return st.foes[0].rootT; };
  assert.ok(stop(5) > stop(1) + 0.3, `arrêt : ${stop(1)} puis ${stop(5)}`);
  /* Plumencre : la tache fait encore plus mal */
  const ink = lv => { const st = base(lv); st.grid[6] = {k: 'lion', rk: 1, cd: 0, n: 0}; const f = F(1, 'e', 0.3, 1e6); f.inkT = 99; st.foes = [f]; first(st, 'hit'); return 1e6 - f.hp; };
  assert.ok(ink(5) > ink(1) * 1.1, `encre : ${ink(1)} puis ${ink(5)}`);
});

test('pouvoirs qui se croisent : le familier qu’on tient décide (échange, manger, copie, greffe)', () => {
  const mk = (ka, kb, ra = 2, rb = 2) => { const st = G.start({seed: 2, deck: ['rhino', 'lutin', 'axolotl', 'sanglier', 'panda']}); st.grid[0] = {k: ka, rk: ra, cd: 9, n: 0}; st.grid[1] = {k: kb, rk: rb, cd: 9, n: 0}; return st; };
  assert.equal(G.drop(mk('rhino', 'lutin'), 0, 1), 'swap'); assert.equal(G.drop(mk('rhino', 'axolotl'), 0, 1), 'swap'); assert.equal(G.drop(mk('rhino', 'rhino'), 0, 1), 'merge'); assert.equal(G.drop(mk('rhino', 'panda', 2, 3), 0, 1), '');
  assert.equal(G.drop(mk('lutin', 'rhino'), 0, 1), 'merge'); assert.equal(G.drop(mk('axolotl', 'rhino'), 0, 1), 'merge'); assert.equal(G.drop(mk('panda', 'rhino'), 0, 1), 'swap'); assert.equal(G.drop(mk('panda', 'lutin'), 0, 1), 'merge');
  assert.equal(G.drop(mk('sanglier', 'lutin'), 0, 1), 'eat'); assert.equal(G.drop(mk('sanglier', 'axolotl'), 0, 1), 'eat'); assert.equal(G.drop(mk('sanglier', 'sanglier'), 0, 1), 'merge'); assert.equal(G.drop(mk('sanglier', 'panda', 1, 2), 0, 1), '');
  const st = mk('lutin', 'rhino'); assert.ok(G.merge(st, 0, 1)); assert.equal(st.grid[0].k, 'rhino', 'tenu, le Lutin copie');
});

test('force venue de Runelift : le niveau d’un familier multiplie ses dégâts, le niveau du héros recharge son pouvoir plus vite, le rival a toujours ma force et la vie des monstres la rattrape passé la vague 3', () => {
  const one = pw => { const st = G.start({seed: 4, deck: ['panda', 'renard', 'axolotl', 'lion', 'tortue'], pw}); st.wave = 1; st.grid[7] = U('panda', 1, 0); st.foes = [F(1, 'b', 0.3, 1e6)]; for (let i = 0; i < 300; i++) G.step(st, 1 / 30); return st.dm.panda; };
  const a = one(), b = one({panda: 2}); assert.ok(Math.abs(b / a - 2) < 0.25, 'deux fois plus fort : ' + b / a);
  assert.deepEqual(G.start({pw: {panda: 99, renard: 0.2, bidon: 3, lion: 'x'}}).pw, {panda: G.PW_MAX, renard: 1}, 'valeurs bornées, espèces inconnues ignorées'); assert.equal(G.start({hw: 9}).hw, G.HW_MAX); assert.equal(G.start({}).hw, 1);
  const hc = hw => { const st = G.start({seed: 4, hero: 'g', hw}); st.wave = 1; for (let i = 0; i < 150; i++) G.step(st, 1 / 30); return st.hc; }; assert.ok(Math.abs(hc(2) / hc(1) - 2) < 0.05);
  /* duel : le rival reçoit la force moyenne de mon groupe et mon niveau de héros */
  const dk = ['panda', 'renard', 'axolotl', 'lion', 'tortue'], d = G.duel({seed: 6, level: 3, me: {deck: dk, pw: {panda: 3, renard: 2, axolotl: 2, lion: 2, tortue: 1}, hw: 1.4}, bot: {deck: ['souris', 'herisson', 'chauve', 'corbeau', 'araignee']}});
  assert.equal(d.P, 2); assert.deepEqual(Object.values(d.b.pw), [2, 2, 2, 2, 2]); assert.equal(d.b.hw, 1.4);
  /* vagues 1 à 3 : la même vie pour tout le monde ; à la vague 8, elle a rattrapé la force */
  const d1 = G.duel({seed: 6, level: 3}); assert.equal(d.a.hpNow, d1.a.hpNow); const at = (x, w) => { x.wave = w; x.ph = 'run'; x.pt = x.wt = G.waveT(w); x.tau0 = 0; x.spN = G.DU.n; G.duelStep(x, 1 / 30); return x.a.hpNow; };
  assert.equal(at(d, 3), at(d1, 3)); assert.ok(Math.abs(at(d, 8) / at(d1, 8) - 2) < 0.02); const m = at(d, 5) / at(d1, 5); assert.ok(m > 1.2 && m < 1.5, 'entre les deux : ' + m);
});

test('neuf rivaux : chacun son groupe, sa classe et sa façon de jouer ; leurs erreurs sont plus rares quand ils sont forts', () => {
  assert.equal(G.STY.length, 9); assert.equal(new Set(G.STY.map(k => G.STYLES[k].hero)).size, 9, 'neuf classes différentes'); const secret = ['lutin', 'globelin', 'fantome', 'parasite'];
  G.STY.forEach(k => { const S = G.STYLES[k]; assert.ok(G.okDeck(S.deck) && G.HEROES.includes(S.hero) && S.hero && S.deck.includes(S.k), k); assert.ok(!S.deck.some(x => secret.includes(x)), k + ' : aucun familier secret'); S.deck.forEach(x => assert.ok(G.RUNES[x].includes(S.ru[x]), k + ' ' + x)); });
  assert.deepEqual([G.rivalOf('bloc', 0, 9).runes, Object.keys(G.rivalOf('bloc', 10, 9).runes).length], [{}, 5]); assert.deepEqual(G.rivalOf('ogre', 5, 9), G.rivalOf('ogre', 5, 9)); assert.equal(G.rivalOf('inconnu', 5, 9).sty, G.STY[0]);
  /* le Damier écarte ses Follets, le Bloc rapproche ses Renuits */
  const act = (sty, put) => { const st = G.start({seed: 3, deck: G.STYLES[sty].deck}); st.sty = sty; st.iq = 1; st.shards = 0; put(st.grid); for (let i = 0; i < 6; i++) G.botAct(st); return st; };
  const far = act('damier', g => { g[6] = U('renard', 2); g[7] = U('renard', 2); g[14] = U('rhino', 2); }), solo = far.grid.map((u, i) => u && u.k === 'renard' ? G.rule(far, i) : null).filter(x => x !== null); assert.deepEqual(solo, [1, 1], 'plus aucun Follet collé');
  const near = act('bloc', g => { g[0] = U('panda', 2); g[1] = U('panda', 3); g[14] = U('panda', 2); g[5] = U('rhino', 2); }); assert.ok(near.grid.some((u, i) => u && u.k === 'panda' && i !== 14 && G.rule(near, i) > 1), 'un Renuit de plus dans le bloc');
  /* l'Ogre mange quand son plateau est plein */
  const og = act('ogre', g => { for (let i = 0; i < 15; i++) g[i] = U(i === 7 ? 'sanglier' : ['lion', 'renard', 'corbeau', 'ours'][i % 4], i === 7 ? 3 : 1 + (i % 2)); }); og.shards = 0; assert.ok(og.grid.some(u => u && u.fed > 0), 'il a mangé');
  /* un débutant perd plus de tours qu'un expert, et l'expert en perd encore quelques-uns */
  const lost = iq => { let n = 0; for (let s = 1; s <= 400; s++) { const st = G.start({seed: s, deck: G.STYLES.damier.deck}); st.sty = 'damier'; st.iq = iq; st.R(); G.botAct(st); if (!st.spawns) n++; } return n; }; const a = lost(0), b = lost(1); assert.ok(a > 2 * b && b > 0 && a < 120, 'tours perdus : ' + a + ' et ' + b);
  /* tous jouables : le plus faible se bat, un duel finit */
  G.STY.forEach(k => { const d = G.duelRun({seed: 21, level: 1, bot: G.rivalOf(k, 1, 21), meEvery: 1}); assert.ok(d.over && d.b.sty === k && d.b.dm && d.t < 60 * 15, k); });
});

test('Runes : chacune agrandit le pouvoir de son familier (règle du propriétaire)', () => {
  const S = (runes, seed) => { const st = G.start({seed: seed || 3, deck: ['axolotl', 'panda', 'lion', 'rhino', 'tortue'], runes}); st.pause = 1e9; st.shards = 0; return st; };
  /* Renuit : la diagonale compte ; Follet : un seul voisin ne le dérange plus ; Épavine : les hauts rangs comptent double */
  const di = r => { const st = S(r); st.grid[6] = U('panda', 1); st.grid[12] = U('panda', 1); return G.rule(st, 6); }; assert.deepEqual([di({}), di({panda: 'constellation'})], [0, 1]);
  const so = (r, n) => { const st = S(r); st.grid[6] = U('renard', 1); st.grid[7] = U('renard', 1); if (n > 1) st.grid[11] = U('renard', 1); return G.rule(st, 6); }; assert.deepEqual([so({}, 1), so({renard: 'solitude'}, 1), so({renard: 'solitude'}, 2)], [0, 1, 0]);
  const ab = r => { const st = S(r); st.grid[0] = U('lion', 1); st.grid[1] = U('panda', 4); return G.rule(st, 0); }; assert.deepEqual([ab({}), ab({lion: 'abysse'})], [5, 9]);
  /* Mousselin : deux rangs d'un coup, ou un petit qui repousse, et seulement par une greffe */
  let two = 0, grow = 0; for (let sd = 1; sd <= 300; sd++) { const a = S({axolotl: 'greffe'}, sd); a.grid[0] = U('axolotl', 2); a.grid[1] = U('lion', 2); G.merge(a, 0, 1); assert.equal(a.grid[1].k, 'lion'); if (a.grid[1].rk === 4) two++; else assert.equal(a.grid[1].rk, 3);
    const b = S({axolotl: 'bouture'}, sd); b.grid[0] = U('axolotl', 2); b.grid[1] = U('lion', 2); G.merge(b, 0, 1); if (b.grid[0]) { grow++; assert.deepEqual([b.grid[0].k, b.grid[0].rk], ['axolotl', 1]); } const c = S({axolotl: 'bouture'}, sd); c.grid[0] = U('panda', 2); c.grid[1] = U('panda', 2); G.merge(c, 0, 1); assert.equal(c.grid[0], null); }
  assert.ok(two > 35 && two < 90, 'greffes doubles : ' + two); assert.ok(grow > 75 && grow < 140, 'boutures : ' + grow);
  const top = S({axolotl: 'greffe'}); for (let i = 0; i < 40; i++) { top.grid[0] = U('axolotl', 6); top.grid[1] = U('lion', 6); G.merge(top, 0, 1); assert.equal(top.grid[1].rk, 7, 'jamais plus de 7'); }
  /* Reliquaire : le double d'Éclats à la fusion */
  const re = r => { const st = S(r); st.grid[0] = U('tortue', 2); st.grid[1] = U('tortue', 2); G.merge(st, 0, 1); return st.shards; }; assert.equal(re({tortue: 'relique'}), 2 * re({}));
  /* Rouillard : après un échange, pas de sieste, ou un élan pour l'autre */
  const sw = r => { const st = S(r); st.grid[0] = U('rhino', 1); st.grid[1] = U('lion', 1); G.swap(st, 0, 1); return [st.grid[1].nap > 0, st.grid[1].sure || 0, st.grid[0].dash || 0]; }; assert.deepEqual([sw({}), sw({rhino: 'enclume'}), sw({rhino: 'elan'})], [[true, 0, 0], [false, 3, 0], [true, 0, 8]]);
  /* Suiron : au bon nombre seulement */
  const po = (r, n) => { const st = S(r); for (let i = 0; i < n; i++) st.grid[i * 2] = U('panthere', 1, 0); st.foes = [F(1, 'n', 0.3, 1e6)]; G.step(st, 0.05); return st.foes[0].psn; }; assert.equal(po({}, 2), po({panthere: 'venin'}, 2)); assert.ok(po({panthere: 'venin'}, 1) > 1.6 * po({}, 1));
});

/* Égide (30 déc. 2026) : une vie sauvée, jamais un boss entier */
test('Égide : un boss coûte encore une vie, un monstre normal aucune', () => {
  const run = type => { const st = G.start({seed: 5}); st.lives = 3; st.guard = 1; st.foes = [{id: 1, type, hp: 1e12, max: 1e12, p: 0.9999, spd: 0.2, x: 0, st: {}}]; st.left = []; for (let i = 0; i < 40 && st.guard; i++) G.step(st, 0.1); return [st.guard, st.lives]; };
  assert.deepEqual(run('n'), [0, 3]); assert.deepEqual(run('b'), [0, 2]);
});

/* Les vingt familiers du 30 déc. 2026 : chacun fait ce que sa fiche dit */
test('vingt familiers de plus : chaque règle agit', () => {
  const U = (k, rk = 1, cd = 0) => ({k, rk, cd, n: 0}), F = (id, p, hp = 1e6, type = 'n') => ({id, type, hp, max: hp, p, spd: 0, slow: 0, slowT: 0, rootT: 0, psn: 0, psnT: 0});
  const mk = (g, foes, runes = {}) => { const st = G.start({seed: 3, runes, deck: ['panda', 'renard', 'ours', 'lion', 'tortue']}); Object.entries(g).forEach(([i, u]) => { st.grid[i] = u; }); st.foes = foes; st.pause = 99; st.wave = 1; st.nid = 900; return st; };
  const go = (st, sec) => { const ev = []; for (let j = 0; j < sec * 30; j++) { G.step(st, 1 / 30); ev.push(...st.ev.map(e => ({...e}))); st.ev.length = 0; } return ev; }, hits = ev => ev.filter(e => e.t === 'hit');
  { const ev = go(mk({7: U('grenouille')}, [F(1, 0.8), F(2, 0.1)]), 0.1); assert.deepEqual(hits(ev).map(e => e.id), [2], 'Lanterelle vise le dernier'); }
  { const ev = go(mk({7: U('lapin')}, [F(1, 0.5), F(2, 0.51)]), 7); assert.equal(ev.filter(e => e.t === 'zone').length, 2, 'Tambourin : un coup sur quatre'); }
  { const n = t0 => { const st = mk({7: U('loutre')}, [F(1, 0.5)]); st.t = t0; return hits(go(st, 10)).length; }; assert.ok(n(60) > n(0) * 1.4, 'Sablette accélère'); }
  { const st = mk({7: U('chevre')}, [F(1, 0.5)]); go(st, 5); assert.ok(st.foes[0].p < 0.47 && st.foes[0].p > 0.3); const b = mk({7: U('chevre')}, [F(1, 0.5, 1e6, 'b')]); go(b, 3); assert.equal(b.foes[0].p, 0.5, 'un boss ne recule pas'); }
  { const e = k => { const st = mk({7: U(k)}, [F(1, 0.5, 1)]); return go(st, 0.2).find(x => x.t === 'kill').e; }; assert.ok(e('raton') > e('ours') * 1.3, 'Crochelet rapporte plus'); }
  { const n = k => hits(go(mk({7: U('ours'), 8: U(k, 1, 99)}, [F(1, 0.5)]), 40)).filter(e => e.i === 7).length; assert.ok(n('ecureuil') > n('lion') * 1.12, 'Arrosin accélère ses voisins'); }
  { const st = mk({7: U('ours', 2, 99), 8: U('ourson', 1, 99), 6: U('panda', 1, 99)}, [F(1, 0.5)]); st.grid[8].cd = 99; go(st, 6.2); assert.equal(st.grid[7].bn, 4, 'la brioche va au plus haut rang'); }
  { const st = mk({7: U('phoque')}, [F(1, 0.5), F(2, 0.52), F(3, 0.1)]); go(st, 0.1); assert.deepEqual(st.foes.map(f => f.slow > 0), [true, true, false]); }
  { const ev = go(mk({7: U('roux')}, [F(1, 0.8), F(2, 0.5), F(3, 0.1)]), 0.1); assert.deepEqual(hits(ev).map(e => e.id).sort(), [1, 3]); }
  { const ev = go(mk({7: U('serpent')}, [F(1, 0.5)]), 5); assert.equal(ev.filter(e => e.t === 'zone').length, 1, 'Parchelin : six lignes'); }
  { const st = mk({7: U('abeille')}, [F(1, 0.5)]); st.foes[0].spd = 0.005; go(st, 9); assert.ok(st.pools.length === 1 && st.foes[0].slow > 0.2, 'le miel ralentit'); }
  { const ev = go(mk({7: U('blaireau')}, [F(1, 0.5, 1e9)]), 60); const c = ev.filter(e => e.t === 'crush').length, h = hits(ev).length; assert.ok(c > h * 0.08 && c < h * 0.36, c + ' sur ' + h); }
  { const st = mk({7: U('hippocampe', 1, 99), 8: U('ours', 1, 99)}, [F(1, 0.5)]); assert.equal(hits(go(st, 6.2)).filter(e => e.i === 8).length, 1, 'la note fait attaquer le voisin'); }
  { const ev = go(mk({7: U('cygne', 3)}, [F(1, 0.8), F(2, 0.6), F(3, 0.4), F(4, 0.2)]), 0.05); assert.equal(hits(ev).length, 3, 'Pliselle : autant que son rang'); }
  { const st = mk({7: U('taupe', 1, 99)}, [F(1, 0.5)]); st.foes[0].spd = 0.04; const ev = go(st, 9); assert.ok(ev.some(e => e.t === 'zone' && e.k === 'taupe')); assert.ok(st.foes[0].hp < 1e6 - 40); }
  { const st = mk({7: U('dragon')}, [F(1, 0.5, 1e9), F(2, 0.52, 1e9)]); let fr = 0, ac = 0, fe = 0; for (let j = 0; j < 20; j++) { fe += go(st, 1).filter(e => e.t === 'zone').length; fr += st.foes[1].slow > 0; ac += st.foes[1].psnT > 0; } assert.ok(fe && fr && ac, 'les trois potions sortent'); }
  { const st = mk({7: U('carpe', 1, 99)}, [F(1, 0.5), F(2, 0.1)]); go(st, 8.2); assert.ok(st.foes.every(f => f.hp < 1e6), 'la vague touche tout le chemin'); assert.ok(st.foes[0].p < 0.5); }
  { const st = mk({7: U('boussole'), 6: U('panda'), 8: U('ours'), 2: U('lion'), 12: U('lion')}, []); assert.equal(G.rule(st, 7), 3, 'trois espèces différentes'); }
  { const st = mk({7: U('paon'), 8: U('lion')}, [F(1, 0.5)]); assert.ok(G.mirror(st, 7) > 13); assert.equal(G.mirror(mk({7: U('paon')}, []), 7), 0); }
  { const st = mk({7: U('cameleon')}, [F(1, 0.5, 1e9)]), seen = new Set(); for (let j = 0; j < 16; j++) { go(st, 1); seen.add(st.grid[7].hu); } assert.equal(seen.size, 3, 'les trois couleurs passent'); }
});

/* 30 déc. 2026 : le X de la fiche d'un œuf ne faisait rien, son nom d'action n'existait pas */
test('chaque bouton de la Garde a une action', () => {
  const s = require('fs').readFileSync(require('path').join(__dirname, '..', 'garde-ui.js'), 'utf8');
  const btn = new Set([...s.matchAll(/data-g="([a-z0-9-]+)"/g)].map(m => m[1])), act = new Set([...s.matchAll(/a === '([a-z0-9-]+)'/g)].map(m => m[1]));
  assert.ok(btn.size > 15); assert.deepEqual([...btn].filter(x => !act.has(x)), []);
});

/* 30 déc. 2026 (propriétaire : le chemin est vide) : pendant une vague, presque toujours un monstre en vue */
test('duel : le chemin n’est presque jamais vide, et un monstre se montre avant d’être visé', () => {
  let n = 0, vide = 0; for (let s = 1; s <= 4; s++) { const d = G.duel({seed: s * 31, level: 5, me: {deck: G.DECK, hero: 'g'}, bot: G.rivalOf(G.STY[s], 5, s)}); let t = 0; for (let j = 0; j < 30 * 200 && !d.over; j++) { G.duelStep(d, 1 / 30); d.a.ev.length = 0; d.bev.length = 0; if ((t -= 1 / 30) <= 0) { t = 0.8; G.botAct(d.a); } if (d.ph === 'run' && d.wt - d.pt > 3) { n++; if (!d.a.foes.some(f => f.hp > 0)) vide++; } } }
  assert.ok(vide / n < 0.08, Math.round(100 * vide / n) + ' % du temps vide');
  const st = G.start({seed: 1}); st.hold = true; st.grid[7] = {k: 'ours', rk: 1, cd: 0, n: 0}; st.pause = 99; G._addFoe(st, 'n', 0.02, {hp: 1e6, spd: 0.001}); for (let j = 0; j < 60; j++) G.step(st, 1 / 30); assert.equal(st.foes[0].hp, 1e6, 'encore dans le portail'); st.foes[0].p = 0.5; for (let j = 0; j < 60; j++) G.step(st, 1 / 30); assert.ok(st.foes[0].hp < 1e6);
});

/* 30 déc. 2026 : arbre de Runes (deux au choix aux niveaux 5 et 10, une finale au 15) */
const ARB = require('../garde-arbres.js');
test('arbre : cinq Runes par familier, textes complets, un dessin chacune, et du code pour chacune', () => {
  const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'garde-engine.js'), 'utf8'), img = x => path.join(__dirname, '..', 'assets/garde/runes', x + '.webp'), noms = {};
  assert.deepEqual(Object.keys(ARB.T).sort(), G.KEYS.slice().sort());
  G.KEYS.forEach(k => { assert.equal(ARB.T[k].length, 5); ARB.T[k].forEach((r, i) => { assert.equal(r.length, 4); r.forEach(x => assert.ok(x && x.length > 2)); assert.ok(/[.]$/.test(r[2]) && /[.]$/.test(r[3]), k + ARB.IDS[i]); assert.ok(!noms[r[0]], 'nom en double : ' + r[0]); noms[r[0]] = 1; });
    ['1a', '1b'].concat(ARB.IDS).forEach(x => assert.ok(fs.existsSync(img(k + x)), 'image ' + k + x)); });
  ARB.ALL.forEach(id => { const m = /^(\D+)(.+)$/.exec(id); assert.ok(src.includes(`'${id}'`) || new RegExp(`u\\.k === '${m[1]}'\\) \\{[\\s\\S]{0,700}?X\\('${m[2]}'\\)`).test(src), 'Rune sans effet : ' + id); });
});
test('arbre : seules les Runes choisies agissent ; une partie avec tout l’arbre reste saine', () => {
  const o = G.okTree({panda: 'ab1', lion: '-b-', renard: 'zz9', truc: 'ab1'}); assert.deepEqual(Object.keys(o).sort(), ['lion10b', 'panda10b', 'panda15', 'panda5a']);
  for (let s = 0; s < 8; s++) { const deck = G.KEYS.slice(s * 5, s * 5 + 5); ['aa1', 'bb1'].forEach(t => { const d = G.duel({seed: 40 + s, level: 7, me: {deck, hero: 'g', tree: Object.fromEntries(deck.map(k => [k, t]))}, bot: G.rivalOf(G.STY[s], 7, s)}); let a = 0;
    for (let j = 0; j < 30 * 240 && !d.over; j++) { d.a.lives = d.b.lives = 30; G.duelStep(d, 1 / 30); d.a.ev.length = 0; d.bev.length = 0; if ((a -= 1 / 30) <= 0) { a = 0.7; G.botAct(d.a); } [d.a, d.b].forEach(x => { assert.ok(x.shards >= 0 && isFinite(x.shards)); x.foes.forEach(f => assert.ok(isFinite(f.hp) && isFinite(f.p) && f.p >= -0.6, deck + ' ' + t)); }); } }); }
});
test('arbre : quelques Runes, une par une', () => {
  const put = (tree, k, extra) => { const st = G.start({seed: 3, tree}); st.hold = true; st.pause = 99; st.grid[7] = {k, rk: 1, cd: 0, n: 0}; Object.assign(st, extra); return st; }, go = (st, T) => { for (let j = 0; j < T * 30; j++) G.step(st, 1 / 30); return st; }, foe = (st, p, hp, type) => G._addFoe(st, type || 'n', p, {hp: hp || 1e6, spd: 0.0001});
  /* Brèche : la cible subit plus de tout le monde */
  { const st = put({lion: 'a--'}, 'lion'), f = foe(st, 0.6); go(st, 1); assert.ok(f.vuT > 0 && f.vu === 0.2); const s0 = put({}, 'lion'), g = foe(s0, 0.6); go(s0, 1); assert.ok(!g.vuT); }
  /* Rabais et Pièce trouvée */
  { const st = put({tortue: 'a--'}, 'tortue'), s2 = put({tortue: 'b--'}, 'tortue'); st.spawns = s2.spawns = 9; assert.equal(G.cost(st), 10 + 9 * G.DU.cs); assert.equal(G.cost(s2), Math.round((10 + 9 * G.DU.cs) * 0.95)); }
  /* Roi des voleurs : une invocation offerte, une seule */
  { const st = put({}, 'raton'); st.c.libre = 1; st.shards = 0; assert.equal(G.cost(st), 0); assert.ok(G.spawn(st) >= 0); assert.equal(G.cost(st), 10 + G.DU.cs); }
  /* Grand phare : une horloge pour toute l'espèce, pas une par Globelin */
  { const st = put({globelin: '--1'}, 'globelin'); st.grid[2] = {k: 'globelin', rk: 1, cd: 0, n: 0}; foe(st, 0.6); let n = 0; for (let j = 0; j < 30 * 25; j++) { G.step(st, 1 / 30); n += st.ev.filter(e => e.t === 'arbre').length; st.ev.length = 0; } assert.equal(n, 2); }
  /* étourdir le même monstre encore et encore vaut de moins en moins */
  { const st = put({paon: '-a-'}, 'paon'), f = foe(st, 0.6); go(st, 60); assert.ok(f.et > 3); }
});
test('duel : le rival a un arbre aussi ouvert que le mien', () => {
  const n = t => Object.keys(G.duel({seed: 5, level: 5, me: {deck: G.DECK, tree: t}}).b.rx).length; assert.equal(n({}), 0); assert.equal(n(Object.fromEntries(G.DECK.map(k => [k, 'ab1']))), 15); assert.equal(n(Object.fromEntries(G.DECK.map(k => [k, 'a--']))), 5);
});


test('boss abattu avant la fin de son attaque : l’attaque est annulée, sauf si un autre boss du même pouvoir marche encore', () => {
  const st = G.start({seed: 4}); st.wave = 5; st.hold = true; for (let i = 0; i < 15; i++) st.grid[i] = {k: 'panda', rk: 2, cd: 99, n: 0};
  const go = (pow, n) => { st.foes = []; for (let j = 0; j < (n || 1); j++) { st.foes.push({id: 900 + j, type: 'b', pow, hp: 1e9, max: 1e9, p: 0.2, spd: 0, slow: 0, slowT: 0, rootT: 0, psn: 0, psnT: 0, powT: j ? 99 : 0.01}); } st.ev.length = 0; G.step(st, 0.02); };
  go('meteore'); assert.ok(st.met); st.foes = []; G.step(st, 0.02); assert.equal(st.met, null); assert.ok(st.ev.some(e => e.t === 'sauve')); for (let i = 0; i < 150; i++) G.step(st, 1 / 30); assert.ok(st.grid.every(Boolean), 'rien de détruit');
  go('verdict'); assert.ok(st.grid.some(u => u.doom > 0)); st.foes = []; G.step(st, 0.02); assert.ok(!st.grid.some(u => u.doom > 0));
  go('pousse'); assert.ok(st.push); st.foes = []; G.step(st, 0.02); assert.equal(st.push, null);
  go('meteore', 2); assert.ok(st.met); st.foes.shift(); G.step(st, 0.02); assert.ok(st.met, 'l’autre boss vise encore');
});

test('vedette (essai) : la flamme monte à côté, baisse ailleurs, la fusion suivante embrase ; la couronne ne saute pas ; sans vedette, rien ne change', () => {
  const D = ['renard', 'axolotl', 'tortue', 'pegase', 'rhino'], U1 = (k, rk) => ({k, rk, cd: 99, n: 0}), st = G.start({seed: 2, deck: D, star: 'renard'}), g = st.grid; assert.equal(st.vd, 'renard'); assert.equal(G.starAt(st), -1);
  g[7] = U1('renard', 2); g[0] = U1('tortue', 1); g[6] = U1('tortue', 1); G.step(st, 0.01); assert.equal(G.starAt(st), 7);
  G.merge(st, 0, 6); assert.equal(st.fl, 2, 'autant que le nouveau rang'); g[0] = U1('pegase', 1); g[4] = U1('pegase', 1); G.merge(st, 0, 4); assert.equal(st.fl, 1);
  g[1] = U1('renard', 2); G.step(st, 0.01); assert.equal(G.starAt(st), 7, 'à rang égal, la même'); g[1] = null;
  st.fl = G.VD.max; g[0] = U1('tortue', 1); g[8] = U1('tortue', 1); assert.ok(G.ready(st)); G.merge(st, 0, 8); assert.ok(st.br > 0 && st.ev.some(e => e.t === 'brasier')); for (let i = 0; i < 30 * 13; i++) { st.lives = 3; G.step(st, 1 / 30); } assert.equal(st.br, 0); assert.equal(st.fl, G.VD.back);
  st.fl = 6; g[2] = U1('axolotl', 2); g[7].rk = 2; G.merge(st, 2, 7); assert.deepEqual([g[7].k, g[7].rk, st.fl, G.starAt(st)], ['renard', 3, 6, 7], 'le Mousselin le monte sans perdre la flamme');
  g.fill(null); G.step(st, 0.01); assert.equal(st.fl, 0); assert.equal(G.start({seed: 1}).vd, '');
});

test('boss non contré : à partir de la vague 3 d’un duel, un rang perdu ; contré, rien', () => {
  const mk = w => { const st = G.start({seed: 4}); st.hold = true; st.wave = w; for (let i = 0; i < 15; i++) st.grid[i] = {k: 'panda', rk: 2, cd: 99, n: 0}; return st; }, R = st => st.grid.reduce((n, u) => n + (u ? u.rk : 0), 0);
  const run = (w, pow, gesture) => { const st = mk(w); st.foes = [{id: 1, type: 'b', pow, hp: 1e9, max: 1e9, p: 0.1, spd: 0, slow: 0, slowT: 0, rootT: 0, psn: 0, psnT: 0, powT: 0.01}]; G.step(st, 0.02); st.foes[0].powT = 99; if (gesture) gesture(st); for (let j = 0; j < 30 * 12; j++) { st.lives = 3; st.foes = st.foes.filter(f => f.type === 'b'); G.step(st, 1 / 30); } return R(st); };
  assert.equal(run(2, 'dodo'), 30, 'vague 2 : doux'); assert.equal(run(4, 'dodo'), 27); assert.equal(run(4, 'dodo', st => st.grid.forEach((u, i) => G.wake(st, i))), 30);
  assert.equal(run(4, 'pousse'), 29); assert.equal(run(4, 'pousse', st => G.hold(st, st.push.r * 5)), 30); assert.equal(run(4, 'chaos'), 27); assert.equal(run(4, 'dodo', st => { st.foes[0].hp = 0; }), 30, 'boss abattu : tous réveillés');
});

test('rythme : dès la vague 2 d’un duel, les monstres courent au début du chemin ; en solo, jamais', () => {
  const pas = (hold, w) => { const st = G.start({seed: 1}); st.hold = hold; st.wave = w; st.left = []; G._addFoe(st, 'n', 0.05); const p = st.foes[0].p; G.step(st, 0.1); return (st.foes[0].p - p) / st.foes[0].spd / 0.1; };
  assert.ok(Math.abs(pas(true, 1) - 1) < 0.01); assert.ok(Math.abs(pas(true, 4) - G.DU.rueK) < 0.01); assert.ok(Math.abs(pas(false, 4) - 1) < 0.01);
});

test('vedettes : chaîne des Renuits, compte juste des Suirons ; déchaînement des cartes au maximum', () => {
  const U2 = (k, rk) => ({k, rk, cd: 99, n: 0}), a = G.start({seed: 2, deck: G.VEDETTES.panda.deck, star: 'panda'}); a.hold = true; [0, 1, 2, 7, 8, 14].forEach(i => { a.grid[i] = U2('panda', 1); }); G.step(a, 0.01);
  assert.deepEqual(a.ch.slice().sort((x, y) => x - y), [0, 1, 2, 7, 8]); assert.ok(!a.ciel); assert.ok(G.starMul(a, 0, a.grid[0]) > G.starMul(a, 14, a.grid[14])); a.grid[13] = U2('panda', 1); G.step(a, 0.01); assert.equal(a.ch.length, 7); assert.ok(a.ciel);
  a.wave = 1; G._addFoe(a, 'e', 0.3); const h = a.foes[0].hp; a.cielT = 99; a.lives = 3; G.step(a, 0.01); assert.ok(!a.foes.length || a.foes[0].hp < h, 'la pluie d’étoiles frappe');
  const b = G.start({seed: 2, deck: G.VEDETTES.panthere.deck, star: 'panthere'}); [0, 1, 2, 3].forEach(i => { b.grid[i] = U2('panthere', 1); }); G.step(b, 0.01); assert.ok(b.jus); const bon = G.starMul(b, 0, b.grid[0]); b.grid[4] = U2('panthere', 1); G.step(b, 0.01); assert.ok(!b.jus && G.starMul(b, 0, b.grid[0]) < bon / 2.5); assert.ok(b.ev.some(e => e.t === 'compte' && !e.ok));
  const c = G.start({seed: 2}); c.shards = 5000; c.grid[0] = U2('panda', 1); assert.equal(G.surge(c, 'panda'), false, 'pas avant le maximum'); for (let i = 0; i < 4; i++) G.upgrade(c, 'panda'); const s0 = c.shards, p = G.surCost(c); assert.ok(G.surge(c, 'panda')); assert.equal(c.shards, s0 - p); assert.ok(G.surCost(c) > p); assert.equal(G.surge(c, 'panda'), false, 'déjà déchaîné'); for (let i = 0; i < 270; i++) { c.lives = 3; G.step(c, 1 / 30); } assert.ok(!(c.sur.panda > 0));
});

test('« Va bien avec » : trois compagnons par familier, tous connus, jamais un secret', () => {
  const A = require('../src/js/compagnon/garde-amis.js'), secrets = ['lutin', 'globelin', 'fantome', 'parasite'], Garde = G;
  for (const k of Garde.KEYS) {
    const v = A.L[k]; assert.ok(v && v.length === 3 && new Set(v).size === 3 && !v.includes(k), k);
    for (const x of v) { assert.ok(Garde.KEYS.includes(x) && !secrets.includes(x), k + ' : ' + x); assert.ok(A.W[x] && A.W[x][0].length <= 28 && A.W[x][1], 'texte de ' + x); }
  }
});

test('duel : on fusionne souvent, et un haut rang vaut plus que deux petits', () => {
  let m = 0, t = 0, rk = 0; const N = 6;
  for (let s = 1; s <= N; s++) { const S = G.STYLES[G.STY[(s * 5 + 2) % 9]], d = G.duel({seed: s * 17 + 3, level: 8, me: {deck: S.deck, runes: S.ru, hero: S.hero}, bot: G.rivalOf(G.STY[s % 9], 8, s)}); d.a.sty = G.STY[(s * 5 + 2) % 9]; d.a.iq = 0.85; let a = 0;
    for (let j = 0; j < 54000 && !d.over; j++) { G.duelStep(d, 1 / 30); d.a.ev.length = d.bev.length = 0; if ((a -= 1 / 30) <= 0) { a = 0.6; G.botAct(d.a); } rk = Math.max(rk, ...d.a.grid.map(u => u ? u.rk : 0)); } m += d.a.merges; t += d.t / 60; }
  assert.ok(m / t >= 6, 'fusions par minute : ' + (m / t).toFixed(1)); assert.ok(rk >= 5, 'rang le plus haut : ' + rk);
  const st = G.duel({seed: 1, level: 5}).a, g = Array(15).fill(null), h = g.slice(); g[0] = {k: st.deck[0], rk: 2}; h[0] = {k: st.deck[0], rk: 1}; h[14] = {k: st.deck[0], rk: 1}; assert.ok(G.boardVal(st, g) > 1.1 * G.boardVal(st, h), 'un rang 2 bat deux rangs 1');
});

test('fusion : un signal par fusion, et le nouveau jaillit puis se pose', () => {
  const F = require('../src/js/compagnon/garde-fusion.js'), st = G.start({seed: 3}); st.grid[0] = {k: st.deck[0], rk: 2, cd: 9, n: 0}; st.grid[7] = {k: st.deck[0], rk: 2, cd: 9, n: 0}; st.ev.length = 0; assert.ok(G.merge(st, 0, 7));
  const e = st.ev.filter(x => x.t === 'fus'); assert.equal(e.length, 1); assert.deepEqual([e[0].a, e[0].b, e[0].k, e[0].rk], [0, 7, st.deck[0], 3]);
  assert.equal(F.saut(0), 0); assert.ok(Math.max(...Array.from({length: 34}, (_, i) => F.saut(i / 100))) > 1.12, 'plus gros que nature un instant'); assert.equal(F.saut(1), 1);
});

test('duel : une fusion donne de l’élan à ses quatre voisins, et eux seuls', () => {
  const st = G.duel({seed: 1, level: 5}).a, k = st.deck[0]; st.grid.fill(null); [0, 2, 6, 7, 8, 12, 14].forEach(i => { st.grid[i] = {k, rk: 1, cd: 9, n: 0}; }); assert.ok(G.merge(st, 0, 7));
  assert.deepEqual(st.grid.map((u, i) => u && u.fou > 0 ? i : -1).filter(i => i >= 0), [2, 6, 8, 12]);
  const solo = G.start({seed: 1}); solo.grid[0] = {k: solo.deck[0], rk: 1, cd: 9, n: 0}; solo.grid[1] = {k: solo.deck[0], rk: 1, cd: 9, n: 0}; solo.grid[2] = {k: solo.deck[0], rk: 1, cd: 9, n: 0}; G.merge(solo, 0, 1); assert.ok(!solo.grid[2].fou);
});

test('duel : frapper le Reflet et le boss rapporte, la réserve ne dort plus', () => {
  const S = G.STYLES[G.STY[2]], d = G.duel({seed: 21, level: 3, me: {deck: S.deck, runes: S.ru, hero: S.hero}, bot: G.rivalOf(G.STY[1], 3, 1)}); let a = 0, ref = 0, boss = 0;
  for (let j = 0; j < 5400 && !d.over; j++) { G.duelStep(d, 1 / 30); d.a.ev.forEach(e => { if (e.t === 'butin') { if (d.ph === 'ref') ref += e.n; else boss += e.n; } }); d.a.ev.length = d.bev.length = 0; if ((a -= 1 / 30) <= 0) { a = 0.6; G.botAct(d.a); } }
  assert.ok(ref > 20 && boss > 60, ref + ' / ' + boss);
});

test('sons : chaque matière d’attaque a sa voix', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/js/compagnon/garde-tirs.js'), 'utf8'), V = require('../src/js/compagnon/garde-sons.js');
  const h = new Set([...src.matchAll(/\bh: '([a-z]+)'/g)].map(m => m[1])); assert.ok(h.size > 25); h.forEach(x => assert.ok(V.M[V.VOIX[x]], x));
});

test('bilan d’une défaite : un fait vrai, dans l’ordre d’utilité, et jamais vide', () => {
  global.Garde = G; const B = require('../src/js/compagnon/garde-bilan.js'), d = G.duel({seed: 3, level: 3}), A = d.a, R = d.b, nom = k => k; A.wave = 3; A.hn = 1; A.shards = 900; R.lives = 1;
  let r = B.dire(A, R, nom); assert.ok(r.presque && /900/.test(r.fait[0]) && /900/.test(r.fait[1])); A.shards = 0; R.lives = 2; A.rl = 6; r = B.dire(A, R, nom); assert.ok(!r.presque && /6 rangs/.test(r.fait[0]));
  A.rl = 0; A.hn = 0; assert.match(B.dire(A, R, nom).fait[0], /héros/); A.hn = 1; A.grid.fill({k: A.deck[0], rk: 1}); assert.ok(B.dire(A, R, nom).fait[0].length > 20); delete global.Garde;
});

test('dalles : les mêmes des deux côtés, elles changent de place à chaque vague, et une fusion dessus garde l’espèce', () => {
  const d = G.duel({seed: 11, level: 3}); d.botT = 1e9; assert.ok(!d.a.dal); ds(d, G.DU.pre + 0.2); const D1 = {...d.a.dal}; assert.deepEqual(D1, d.b.dal); assert.notEqual(D1.f, D1.v); assert.ok(d.a.ev.some(e => e.t === 'dalles'));
  d.wave = 1; const st = d.a, k = st.deck[0]; for (let s = 0; s < 12; s++) { st.grid.fill(null); const o = [0, 1, 2, 3].find(i => i !== D1.f && i !== D1.v); st.grid[o] = {k, rk: 2, cd: 9, n: 0}; st.grid[D1.f] = {k, rk: 2, cd: 9, n: 0}; assert.ok(G.merge(st, o, D1.f)); assert.equal(st.grid[D1.f].k, k); }
  const g = Array(15).fill(null), h = g.slice(), x = [0, 1, 2, 3].find(i => i !== D1.f && i !== D1.v); g[D1.f] = {k, rk: 3}; h[x] = {k, rk: 3}; assert.ok(G.boardVal(st, g) > 1.8 * G.boardVal(st, h), 'sur la dalle, il vaut deux fois plus');
  const solo = G.start({seed: 1}); assert.ok(!solo.dal);
});

test('duel : dès que mon boss est battu, des coureurs dorés passent, sans jamais coûter de vie', () => {
  const d = G.duel({seed: 5, level: 3}); d.a.lives = 3; d.ph = 'boss'; d.wave = 2; d.a.wave = d.b.wave = 2; d.kinds = ['dodo']; d.nextK = ['meute']; d.a.grid.fill(null); d.a.hpNow = 100; d.b.hpNow = 100;
  G._addFoe(d.b, 'b', 0, {pow: 'dodo', hp: 1e9}); d.a.foes = []; let vu = 0; for (let i = 0; i < 30 * 3; i++) { G.duelStep(d, 1 / 30); vu = Math.max(vu, d.a.foes.filter(f => f.type === 'o').length); }
  assert.ok(vu >= 3, 'coureurs : ' + vu); const v = d.a.lives; d.a.foes.filter(f => f.type === 'o').forEach(f => { f.p = 0.999; }); G.duelStep(d, 1 / 30); G.duelStep(d, 1 / 30); assert.strictEqual(d.a.lives, v);
});
