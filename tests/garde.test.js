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
  assert.deepEqual(G.okRunes({panda: 'oeil', lion: 'brasier', tortue: 7}), {panda: 'oeil', renard: '', axolotl: '', lion: '', tortue: '', panthere: '', pegase: '', rhino: '', sanglier: '', ours: '', fantome: '', parasite: '', lutin: '', globelin: '', herisson: '', chauve: '', araignee: '', salamandre: '', corbeau: '', souris: ''});
  const crit = r => { const st = G.start({seed: 11, runes: r}); st.grid[7] = {k: 'panda', rk: 2, cd: 0, n: 0}; let n = 0; for (let i = 0; i < 30 * 25; i++) { G.step(st, 1 / 30); n += st.ev.filter(e => e.t === 'hit' && e.cr).length; st.ev.length = 0; } return n; };
  assert.equal(crit({}), 0); assert.ok(crit({panda: 'oeil'}) > 3);
  const gain = r => { const st = G.start({seed: 1, runes: r}); st.grid[0] = {k: 'tortue', rk: 1, cd: 99, n: 0}; st.pause = 99; for (let i = 0; i < 30 * 11; i++) G.step(st, 1 / 30); return st.shards - 100; };
  assert.equal(gain({}), 12); assert.equal(gain({tortue: 'tresor'}), 20);
  const waves = r => { let s = 0; for (let k = 1; k <= 12; k++) s += G.botRun({seed: k * 7, runes: r}).wave; return s; };
  assert.ok(waves({panda: 'oeil', renard: 'brasier', axolotl: 'mousse', lion: 'abysse', tortue: 'veilleuse'}) > waves({}) + 12, 'un groupe gravé tient plus longtemps');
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
  let a = 0, b = 0; for (let s = 1; s <= 10; s++) { a += G.botRun({seed: s * 5, deck: d}).wave; b += G.botRun({seed: s * 5, deck: d, runes: {panthere: 'venin', pegase: 'halo', rhino: 'rouille', panda: 'oeil', lion: 'abysse'}}).wave; } assert.ok(b > a, 'les Runes des nouveaux familiers comptent');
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
  /* raretés : 5 de chaque, les secrets sont légendaires */
  const cnt = {}; G.KEYS.forEach(k => { cnt[G.RAR[k]] = (cnt[G.RAR[k]] || 0) + 1; }); assert.deepEqual(cnt, {c: 5, r: 5, e: 5, l: 5}); for (const k of ['fantome', 'parasite', 'lutin', 'globelin']) assert.equal(G.RAR[k], 'l');
});
test('six familiers de plus : manger, s’enraciner, achever, grossir par fusion, copier, frapper la foule', () => {
  const U = (k, rk = 1) => ({k, rk, cd: 0, n: 0}), mk = (g, o = {}) => { const st = G.start({seed: 3, ...o}); Object.entries(g).forEach(([i, u]) => { st.grid[i] = u; }); return st; };
  assert.equal(G.KEYS.length, 20);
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
test('duel : mêmes vagues en même temps, chaque monstre tué part chez l’autre une seule fois, le premier Refuge tombé perd', () => {
  const F = (id, type, p = 0.5, hp = 1) => ({id, type, hp, max: hp, p, spd: 0, slow: 0, slowT: 0, rootT: 0, burn: 0, burnT: 0, psn: 0, psnT: 0, markT: 0, rust: 0});
  const d = G.duel({seed: 5, level: 4}); assert.ok(d.a.hold && d.b.hold); assert.equal(d.level, 4); assert.equal(G.duel({level: 99}).level, 10); assert.ok(d.b.eco < 1 && G.duel({level: 10}).b.eco > 1);
  for (let i = 0; i < 30 * 3; i++) G.duelStep(d, 1 / 30); assert.deepEqual([d.a.wave, d.b.wave], [1, 1], 'la vague 1 part des deux côtés');
  /* un monstre tué chez moi arrive chez le rival, un Élite en envoie deux, un sbire ou un monstre déjà envoyé n'envoie rien */
  const e = G.duel({seed: 5}); e.a.wave = e.b.wave = 3; e.pause = 99; e.botT = 1e9; e.a.grid[7] = {k: 'panda', rk: 3, cd: 0, n: 0};
  const kill = type => { e.a.foes = [F(1, type)]; const n0 = e.b.foes.filter(f => f.type === 'x').length; for (let i = 0; i < 40 && e.a.foes.length; i++) G.duelStep(e, 1 / 30); e.a.ev.length = 0; return e.b.foes.filter(f => f.type === 'x').length - n0; };
  assert.equal(kill('n'), 1); assert.equal(kill('f'), 1); assert.equal(kill('e'), 2); assert.equal(kill('m'), 0); assert.equal(kill('x'), 0, 'pas d’aller-retour'); assert.equal(e.sent.a, 4); assert.ok(e.bev.some(v => v.t === 'sent'));
  /* personne ne joue : les vagues s'enchaînent quand même (32 s au plus), les deux Refuges tombent, pas de vainqueur sans monstre tué */
  const z = G.duelRun({seed: 2, meEvery: Infinity, bot: {deck: null}}); assert.ok(z.over); assert.ok(z.t < 400);
  const idle = G.duel({seed: 3}); idle.botT = 1e9; let t = 0; while (!idle.over && t < 300) { G.duelStep(idle, 0.1); t += 0.1; idle.a.ev.length = 0; } assert.ok(idle.over && idle.win === 'draw', 'égalité parfaite : ' + idle.win);
  const cap = G.duel({seed: 3}); cap.botT = 1e9; cap.a.wave = cap.b.wave = 1; cap.a.foes = [F(1, 'n', 0.2, 1e9)]; cap.b.foes = [F(1, 'n', 0.2, 1e9)]; for (let i = 0; i < 10 * (G.WAVE_MAX + 4); i++) G.duelStep(cap, 0.1);
  assert.deepEqual([cap.a.wave, cap.b.wave, cap.over], [2, 2, false], 'la vague suivante arrive même s’il reste du monde');
  /* je ne fais rien, le rival joue : il gagne ; à chute simultanée, celui qui a le plus tué l'emporte */
  assert.equal(G.duelRun({seed: 4, level: 5, meEvery: Infinity}).win, 'b');
  const tb = G.duel({seed: 3}); tb.botT = 1e9; tb.a.kills = 5; while (!tb.over) { G.duelStep(tb, 0.1); tb.a.ev.length = 0; } assert.equal(tb.win, 'a');
  /* même graine, même duel ; le niveau du rival compte vraiment */
  const r1 = G.duelRun({seed: 31, level: 6, meEvery: 1}), r2 = G.duelRun({seed: 31, level: 6, meEvery: 1}); assert.deepEqual([r1.win, Math.round(r1.t), r1.sent], [r2.win, Math.round(r2.t), r2.sent]);
  /* 20 duels par niveau : sur 10, un seul duel de plus ou de moins faisait échouer le test sans que l'équilibre ait bougé (mesuré sur 60 : environ 95 % au niveau 0, 20 % au niveau 10) */
  const wins = lv => { let n = 0; for (let s = 1; s <= 20; s++) if (G.duelRun({seed: s * 17, level: lv, meEvery: 1}).win === 'a') n++; return n; };
  const easy = wins(0), hard = wins(10); assert.ok(easy >= 16, 'niveau 0 : ' + easy + ' victoires sur 20'); assert.ok(hard <= 8, 'niveau 10 : ' + hard + ' victoires sur 20'); assert.ok(easy - hard >= 8, 'écart : ' + easy + ' contre ' + hard);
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
