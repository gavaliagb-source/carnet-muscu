const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const V2 = require('../runelift-v2.js');

const base = (extra = {}) => V2.migrateToV2({settings: {}, history: [], gold: 0, mats: {}, ...extra}, {oreLeft: 0, heroLevel: 1});
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);

test('courbe de coûts : Or, matériaux, Cœurs de raid et niveau de héros par palier', () => {
  const want = [null, [100, 15, 0, 1], [350, 50, 0, 5], [900, 140, 0, 15], [2200, 290, 3, 30], [5000, 630, 10, 45]];
  for (const id of V2.BUILDINGS) {
    assert.ok(V2.VB[id], id);
    for (let l = 1; l <= 5; l++) {
      const c = V2.buildCost(id, l);
      assert.deepEqual([c.gold, sum(c.mats), c.raidCore, c.hero], [want[l][0], want[l][1], id === 'monument' ? want[l][2] : 0, 0], id + l); /* 12.56.1 */
      for (const k of Object.keys(c.mats)) assert.ok(['ore', 'wood', 'herb'].includes(k));
    }
    assert.equal(V2.buildCost(id, 6), null);
  }
  /* chaque bâtiment a sa spécialité */
  assert.ok(V2.buildCost('forge', 3).mats.ore > V2.buildCost('forge', 3).mats.wood);
  assert.ok(V2.buildCost('alchemy', 3).mats.herb > V2.buildCost('alchemy', 3).mats.wood);
  assert.ok(V2.buildCost('refuge', 3).mats.wood > V2.buildCost('refuge', 3).mats.herb);
});

test('prérequis : manque d’Or, de matériaux, de Cœurs de raid ou de niveau de héros', () => {
  const s = base({gold: 5000});
  s.village.forge = 3;
  let c = V2.buildCheck(s, 'forge', {heroLevel: 1, gold: 5000});
  assert.equal(c.next, 4); assert.equal(c.ok, false); assert.equal(c.heroOk, true, '12.56.1 : plus de niveau requis');
  assert.deepEqual(c.lack, {ore: 203, wood: 87}, '12.56.1 : Cœurs de raid pour le Monument seulement');
  assert.equal(V2.buildCost('monument', 4).raidCore, 3);
  Object.assign(s.mats, {ore: 300, wood: 100});
  c = V2.buildCheck(s, 'forge', {heroLevel: 30, gold: 2199});
  assert.deepEqual(c.lack, {gold: 1}); assert.equal(c.ok, false);
  c = V2.buildCheck(s, 'forge', {heroLevel: 30, gold: 2200});
  assert.equal(c.ok, true);
  s.village.forge = 5;
  assert.deepEqual(V2.buildCheck(s, 'forge', {heroLevel: 99, gold: 1e9}).maxed, true);
  assert.equal(V2.build(s, 'forge', {heroLevel: 99, gold: 1e9}), null);
});

test('amélioration : paie exactement le coût et monte d’un niveau, jamais deux fois', () => {
  const s = base({gold: 500, mats: {ore: 20, wood: 20, herb: 0}});
  assert.equal(s.village.forge, 0);
  const r = V2.build(s, 'forge', {heroLevel: 1, gold: 500});
  assert.deepEqual(r, {id: 'forge', lvl: 1, cost: V2.buildCost('forge', 1)});
  assert.equal(s.village.forge, 1); assert.equal(s.gold, 400);
  assert.deepEqual([s.mats.ore, s.mats.wood], [20 - 11, 20 - 4]);
  assert.equal(V2.build(s, 'forge', {heroLevel: 4, gold: 400}), null, 'héros trop bas pour le niveau 2');
  assert.equal(s.village.forge, 1);
});

test('effets des niveaux : Forge, Atelier, Refuge, Maison, Monument', () => {
  const s = base();
  const at = (id, l) => { s.village[id] = l; return V2.fx(s); };
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(l => at('forge', l).forgeCap), [0, 4, 6, 8, 10, 10]);
  assert.equal(at('forge', 5).forgeDisc, .2);
  assert.deepEqual([1, 2, 4].map(l => at('forge', l).recycle), [0, .5, .75]);
  assert.deepEqual([0, 1, 3, 5].map(l => at('runes', l).runeSlots), [0, 1, 2, 3]);
  assert.deepEqual([0, 1, 3, 5].map(l => +at('refuge', l).famMul.toFixed(2)), [1, 1, 1.2, 1.4]);
  assert.deepEqual([1, 5].map(l => at('house', l).presets), [1, 5]);
  assert.deepEqual([1, 3, 5].map(l => at('monument', l).coreBonus), [0, 1, 2]);
  for (const id of V2.BUILDINGS) for (let l = 1; l <= 5; l++) assert.ok(V2.BEN[id][l][0] && V2.BEN[id][l][1], id + l);
});

test('tout le monde repart du niveau 0 ; seuls les niveaux payés restent (12.20.6)', () => {
  /* compte de la 12.20.5 : niveaux offerts d'office (Maison 1, Forge 3 pour une arme +7, Refuge 1) et un niveau payé (Maison 2) */
  const old = {settings: {}, history: [], inv: {weapons: {squat: {lv: 7}}}, comp: {own: {ours: {h: 1}}}, v2: {t: '2026-12-09T00:00:00.000Z', n: 1},
    village: {house: 2, forge: 3, alchemy: 0, runes: 0, sanctuary: 0, refuge: 1, monument: 0}};
  const s = V2.migrateToV2(old, {heroLevel: 20});
  assert.deepEqual(s.village, {house: 2, forge: 0, alchemy: 0, runes: 0, sanctuary: 0, refuge: 0, monument: 0});
  assert.equal(s.v2.v0, 1);
  assert.equal(s.inv.weapons.squat, undefined, 'Phase 3.0 : l’arme de record devient un trophée (remboursée)');
  assert.ok(s.mats.ore > 0 && s.v2.p30.ore === s.mats.ore);
  assert.equal(V2.fx(s).forgeCap, 0, 'il faut construire la Forge pour continuer');
  s.village.forge = 1; V2.migrateToV2(s, {heroLevel: 20});
  assert.equal(s.village.forge, 1, 'une seule fois : une construction faite ensuite reste');
});

test('équipement, Runes et bénédiction : bonus au Donjon', () => {
  const now = Date.parse('2026-12-09T12:00:00Z'), s = base();
  s.village.runes = 3; s.village.forge = 4;
  s.inv.armors.a1 = {k: 'plates', lv: 5}; s.inv.rings.r1 = {k: 'onyx', lv: 0};
  /* Phase 3.1 : arme Rare (2 emplacements de Gemme) sans enchantement ; ses propres effets s'ajoutent */
  s.inv.weapons.w1 = {t: 'spear', m: 'epieu', r: 2, il: 10, lv: 0, en: [], gs: 2, runes: ['crit', 'bleed', 'vamp']};
  Object.assign(s.inv.equipped, {weapon: 'w1', armor: 'a1', ring: 'r1'});
  s.bless = {id: 'garde', until: now + 1000};
  const g = V2.gearFx(s, now), wf = V2.itemFx(s.inv.weapons.w1);
  assert.equal(g.hp, +(0.1 * 1.4 + .1).toFixed(3));
  assert.equal(g.pay, .1);
  assert.equal(g.crit, +(.06 + (wf.crit || 0)).toFixed(3), 'Atelier niveau 3 et arme Rare : 2 emplacements, puissance 2');
  assert.equal(g.bleed, 8); assert.equal(g.heal, 0, '3e Gemme ignorée faute de place');
  s.inv.weapons.w1.gs = 1;
  assert.equal(V2.gearFx(s, now).bleed, 0, 'arme Commune : 1 seul emplacement');
  s.inv.weapons.w1.gs = 2;
  assert.equal(V2.gearFx(s, now + 2000).hp, +(0.1 * 1.4).toFixed(3), 'bénédiction finie');
});

test('coûts d’amélioration et recyclage de la Forge', () => {
  assert.deepEqual(V2.upCost(0), {ore: 20, gold: 15}); assert.deepEqual(V2.upCost(4, .2), {ore: 80, gold: 60});
  assert.equal(V2.recycleValue({k: 'cuir', lv: 0}, .5), 10);
  assert.equal(V2.recycleValue({k: 'cuir', lv: 2}, .5), Math.floor((20 + 20 + 40) * .5));
  assert.equal(V2.recycleValue({k: 'cuir', lv: 2}, 0), 0);
});

test('Refuge et bénédictions augmentent les récompenses d’activité', () => {
  const day = '2026-12-09', now = Date.parse(day + 'T10:00:00Z');
  const s = V2.migrateToV2({settings: {}, history: [], comp: {act: 'ours', own: {ours: {h: 0}}}}, {heroLevel: 1});
  s.village.refuge = 3; s.bless = {id: 'forge', until: now + 1};
  const b = V2.actBoost(s, now);
  assert.deepEqual([b.ore, b.wood, b.herb, +b.fam.toFixed(2)], [1.5, 1, 1, 1.2]);
  const r = V2.actReward(s, 'lift', {id: 'w', day, sets: 10, boost: b});
  assert.equal(r.mats.ore, 15);
  assert.equal(s.familiars.list.ours.xp, Math.round(V2.ACT.lift.fam * 1.2));
  s.bless = {id: 'seve', until: now + 1};
  assert.deepEqual(V2.actReward(s, 'med', {id: 'm', day, sec: 700, boost: V2.actBoost(s, now)}).mats, {ore: 2, wood: 3, herb: 6});
});

test('recettes et bénédictions débloquées par niveau', () => {
  assert.deepEqual([...new Set([...V2.RECIPES, ...V2.MIXES].map(r => r.lv))].sort(), [1, 2, 3, 4, 5]);
  assert.deepEqual(V2.MIXES, [], '12.265.0 : plus de fusion, six potions simples');
  assert.deepEqual(V2.RECIPES.map(r => r.id).sort(), ['big', 'dsoin', 'fortune', 'garde', 'gardien', 'incense', 'luck', 'soil']);
  assert.deepEqual(V2.recipeCost(V2.RECIPES[0], 5), {herb: 4, wood: 2});
  /* 12.126.0 : plus d'Or à l'Alambic, recettes de l'ancien raid retirées, fusions à 2 potions */
  for (const r of [...V2.RECIPES, ...V2.MIXES]) { const c = V2.recipeCost(r, 1); assert.ok(!('gold' in c) && c.wood > 0, r.id); }
  assert.ok(!V2.RECIPES.some(r => ['oil', 'breach', 'horn'].includes(r.id))); for (const m of V2.MIXES) assert.equal(m.from.length, 2, m.id);
  assert.deepEqual(Object.values(V2.BLESS).map(b => b.lv), [1, 2, 3, 4, 5]);
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), raid = require('../raid-familiars.js');
  for (const r of V2.RECIPES) assert.ok(r.id === 'soil' || ['luck', 'big', 'garde', 'gardien'].includes(r.id) || raid.hasItem(r.id) || new RegExp(`\\b${r.id}: \\{n: `).test(html), r.id);
});

test('images du Village : fond et calques plein cadre, illustrations des fiches', () => {
  const dir = path.join(__dirname, '../assets/village'), man = require('../assets/village/layers/manifest.json');
  assert.equal(man.version, 4); assert.equal(man.base, 'assets/village/layers/base_stage0.webp');
  const TH = ['day', 'night', ...['spring', 'autumn', 'winter'].flatMap(s => [`${s}-day`, `${s}-night`])];
  assert.deepEqual(Object.keys(man.themes), TH, 'été = day/night, puis 3 saisons × jour/nuit');
  assert.deepEqual(man.themes.day, {base: 'assets/village/layers/base_stage0.webp', layerPattern: 'assets/village/layers/{id}_lvl{lvl}.webp'});
  assert.deepEqual(man.themes['winter-night'], {base: 'assets/village/layers/winter/night/base_stage0.webp', layerPattern: 'assets/village/layers/winter/night/{id}_lvl{lvl}.webp'});
  const vsrc = fs.readFileSync(path.join(__dirname, '../village.js'), 'utf8');
  for (const th of TH) for (const k of ['base', 'layerPattern']) assert.ok(vsrc.includes(`'${man.themes[th][k]}'`), `copie du manifeste : ${th}.${k}`);
  for (const b of Object.values(man.buildings)) assert.deepEqual(b.levels, [0, 1, 2, 3, 4, 5]);
  assert.equal(fs.existsSync(path.join(dir, 'layers/base_stage1.webp')), false, 'ancien fond retiré');
  assert.deepEqual(Object.keys(man.buildings).sort(), [...V2.BUILDINGS].sort());
  const layers = TH.flatMap(th => [man.themes[th].base, ...V2.BUILDINGS.flatMap(id => [1, 2, 3, 4, 5].map(l => man.themes[th].layerPattern.replace('{id}', id).replace('{lvl}', l)))]).map(f => f.replace('assets/village/', ''));
  for (let l = 0; l <= 5; l++) { const st = fs.statSync(path.join(dir, `layers/water_mask_r${l}.webp`)); assert.ok(st.size < 20e3, 'masque d’eau ' + l); }
  assert.ok(vsrc.includes('water_mask_r${l}.webp'), 'masque d’eau par niveau du Refuge');
  const sheets = []; assert.equal(fs.readdirSync(dir).filter(f => /_niv\d\.webp$/.test(f)).length, 0, 'illustrations _niv retirées (12.127.0 : Village.pic recadre le calque)');
  const per = {};
  for (const f of [...layers, ...sheets]) { const st = fs.statSync(path.join(dir, f)); const k = layers.includes(f) ? f.split('/').slice(0, -1).join('/') : 'fiches'; per[k] = (per[k] || 0) + st.size; assert.ok(st.size < 520e3, f); }
  for (const [k, n] of Object.entries(per)) assert.ok(n < 4.5e6, `${k} : moins de 4,5 Mo (un seul thème chargé à la fois)`);
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), /layers\//, 'calques hors du cache d’installation');
  /* 12.127.0 : calques rognés à leur bâtiment, placés par BOX (px de la carte) */
  assert.match(vsrc, /const BOX = \{house: \[/); assert.match(vsrc, /boxCss\(id\)/); assert.match(vsrc, /\+ '\?v=2'/);
  const webpW = f => { const b = fs.readFileSync(path.join(dir, f)); return b.toString('ascii', 12, 16) === 'VP8X' ? 1 + b.readUIntLE(24, 3) : 0; };
  for (const f of layers.filter(f => /_lvl\d/.test(f)).slice(0, 7)) { const w = webpW(f); assert.ok(w > 0 && w < 1080, f + ' rogné (' + w + ' px)'); }
  for (const [id, b] of Object.entries(man.buildings)) { assert.ok(b.zIndex >= 1 && b.zIndex <= 4, id); assert.ok(b.pin.x > 0 && b.pin.x < 100 && b.pin.y > 0 && b.pin.y < 100, id); }
  assert.equal(fs.readdirSync(dir).filter(f => f.startsWith('village-terrain')).length, 0, 'anciennes cartes retirées');
  const sw = fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8');
  assert.match(sw, /'\.\/village\.js'/);
});

test('Phase 3.4 : Gemmes en 4 raretés, retrait au dé, fusion, butin', () => {
  assert.deepEqual(V2.GEM_R, [0, 2, 3, 4]);
  assert.equal(V2.gemKey('crit', 0), 'crit'); assert.equal(V2.gemKey('crit', 3), 'crit_3');
  assert.deepEqual(V2.gemParse('crit_3'), {k: 'crit', r: 3}); assert.deepEqual(V2.gemParse('vamp'), {k: 'vamp', r: 0});
  assert.equal(V2.gemParse('crit_1'), null); assert.equal(V2.gemParse('xx'), null);
  /* L'effet monte avec la rareté */
  const S = r => ({village: {runes: 3}, inv: {weapons: {w: {t: 'spear', m: 'epieu', r: 2, il: 1, en: [], gs: 2, runes: [V2.gemKey('burn', r)]}}, armors: {}, rings: {}, equipped: {weapon: 'w'}}});
  const base = V2.gearFx({village: {runes: 3}, inv: {weapons: {w: {t: 'spear', m: 'epieu', r: 2, il: 1, en: [], gs: 2}}, armors: {}, rings: {}, equipped: {weapon: 'w'}}}).dmg;
  const d = r => Math.round((V2.gearFx(S(r)).dmg - base) * 1000) / 1000;
  assert.ok(d(0) > 0 && d(2) > d(0) && d(3) > d(2) && d(4) > d(3));
  assert.equal(d(0), .08);
  /* Risque du dé : plus haut pour une rareté haute, plus bas avec l'Atelier */
  for (const r of V2.GEM_R) assert.ok(V2.gemRisk(r, 1) > V2.gemRisk(r, 3) && V2.gemRisk(r, 3) >= V2.gemRisk(r, 5), String(r));
  assert.ok(V2.gemRisk(4, 1) > V2.gemRisk(0, 1));
  assert.equal(V2.gemRisk(0, 5), 0);
  assert.ok(V2.gemShards('crit', 4).ore > V2.gemShards('crit', 0).ore);
  /* Fusion et butin */
  assert.deepEqual([V2.nextGem(0), V2.nextGem(2), V2.nextGem(3), V2.nextGem(4)], [2, 3, 4, undefined]);
  assert.ok(V2.fuseCost(3).gold > V2.fuseCost(0).gold);
  const g = V2.rollGem(() => .999, V2.GEM_LOOT.raid);
  assert.ok(V2.RUNES[g.k] && g.r === 4);
  assert.equal(V2.rollGem(() => 0, V2.GEM_LOOT.raid).r, 2, 'raid : jamais de Commune');
  assert.ok(V2.RECIPES.some(x => x.id === 'soil'));
});

test('Phase 3.5 : Forge = armes et armures, Atelier = anneaux et Gemmes, pièce rare de Barnabé, objets des coffres', () => {
  const S = v => ({village: v});
  const fg = V2.forgeItems(S({forge: 5}), '2026-W50', 20);
  assert.ok(fg.length === 4 && fg.every(o => ['weapon', 'armor'].includes(V2.slotOf(o.it))));
  assert.deepEqual(V2.atelierShop(S({runes: 0}), 'w', 10), []);
  const a1 = V2.atelierShop(S({runes: 1}), 'w', 10), a5 = V2.atelierShop(S({runes: 5}), 'w', 10);
  assert.deepEqual(a1.map(o => o.kind), ['ring', 'gem']);
  assert.ok(a1.filter(o => o.kind === 'ring').every(o => V2.slotOf(o.it) === 'ring'));
  assert.deepEqual(a5.filter(o => o.kind === 'gem').map(o => o.g.r), [0, 2, 3]);
  assert.equal(a5.filter(o => o.kind === 'ring').length, 3);
  assert.deepEqual(V2.atelierShop(S({runes: 3}), 'w', 10), V2.atelierShop(S({runes: 3}), 'w', 10), 'même vitrine toute la semaine');
  assert.ok(new Set(a5.map(o => o.i)).size === a5.length);
  for (let w = 0; w < 30; w++) { const b = V2.barnabeItem('w' + w, 12); assert.ok(b.it.r >= 2 && b.price.gold > 150 && !b.it.cu); }
  assert.equal(V2.CHEST_GEAR_P, 1 / 8);
  assert.ok(V2.CHEST_GEAR.every(w => w.length === 5));
  assert.ok(V2.CHEST_GEAR[3][4] > V2.CHEST_GEAR[0][4]);
});

test('12.138.0 : sous-sol de la Maison (4 coffres, Or + bois, niveau du coffre ≤ Maison, 170 cases au plus)', () => {
  const s = base({gold: 0}); s.mats.wood = 9999; s.village.house = 1;
  assert.equal(V2.cellarCheck(s, 0, {gold: 99999}).why, 'house', 'fermé sous la Maison niveau 2');
  assert.equal(V2.cellarUp(s, 0, {gold: 99999}), null);
  s.village.house = 2;
  assert.deepEqual(V2.cellarCheck(s, 0, {gold: 100}).lack, {gold: 200}, 'il manque de l’Or');
  let r = V2.cellarUp(s, 0, {gold: 1000});
  assert.deepEqual([r.lv, r.slots, s.gold, s.mats.wood], [1, 10, 700, 9979], 'achat : 300 Or + 20 bois, 10 cases');
  r = V2.cellarUp(s, 0, {gold: s.gold});
  assert.deepEqual([r.lv, r.slots, s.gold, s.mats.wood], [2, 15, 450, 9964], 'niveau 2 : 250 Or + 15 bois, +5 cases');
  const c = V2.cellarCheck(s, 0, {gold: 99999});
  assert.deepEqual([c.ok, c.why, c.need], [false, 'cap', 3], 'pas plus haut que la Maison');
  s.village.house = 5;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) V2.cellarUp(s, i, {gold: 99999});
  assert.deepEqual(V2.cellarOf(s), [5, 5, 5, 5]);
  assert.equal(10 * 5 + V2.cellarSlots(s), 170, 'Maison 50 + sous-sol 120');
  assert.equal(V2.cellarCheck(s, 3, {gold: 99999}).why, 'max');
  const cost = V2.CELLAR.cost.slice(1).reduce((a, x) => ({gold: a.gold + x.gold, wood: a.wood + x.wood}), {gold: 0, wood: 0});
  assert.deepEqual(cost, {gold: 3850, wood: 195}, 'un coffre au maximum');
  assert.deepEqual(V2.cellarOf({cellar: {c: [9, -2, 'x']}}), [5, 0, 0, 0], 'données abîmées bornées');
});

test('Refuge : expédition après un entraînement, une fois par jour, butin pris une seule fois', () => {
  const s = {village: {refuge: 1}, comp: {own: {panda: {}}, act: 'panda'}}, t = 1e12, H = 36e5;
  assert.equal(V2.expeState(s, 'j1', true, t).why, 'lv'); s.village.refuge = 2;
  assert.equal(V2.expeState(s, 'j1', false, t).why, 'train'); assert.equal(V2.expeGo(s, 'ore', 'panda', 'j1', false, t), false); assert.equal(V2.expeGo(s, 'ore', 'inconnu', 'j1', true, t), false);
  assert.equal(V2.expeGo(s, 'ore', 'panda', 'j1', true, t), true); assert.equal(V2.expeGo(s, 'wood', 'panda', 'j1', true, t), false);
  assert.equal(V2.expeTake(s, t + 3 * H), null); assert.equal(V2.expeState(s, 'j2', true, t + 5 * H).back, true);
  assert.deepEqual(V2.expeTake(s, t + 4 * H).mats, {ore: 14}); assert.equal(V2.expeTake(s, t + 9 * H), null);
  assert.equal(V2.expeState(s, 'j1', true, t + 9 * H).why, 'done'); assert.equal(V2.expeState(s, 'j2', true, t + 20 * H).why, '');
  s.village.refuge = 4; V2.expeGo(s, 'wood', 'panda', 'j2', true, t + 20 * H); assert.deepEqual(V2.expeTake(s, t + 24 * H).mats, {wood: 12, ore: 3, herb: 3});
  V2.expeGo(s, 'wood', 'panda', 'j3', true, t + 99 * H); assert.ok(V2.expeState(s, 'j3', true, t).left <= 4 * H, 'horloge reculée : jamais plus de 4 h');
});
test('Sanctuaire : 48 h au niveau 3, deux bénédictions au niveau 5, ancienne sauvegarde lue', () => {
  const s = {village: {sanctuary: 1}, bless: {id: 'forge', until: 1e12 + 1000}}, t = 1e12;
  assert.deepEqual(V2.blessAll(s, t).map(x => x.id), ['forge']); assert.equal(V2.blessOut(s, 'seve', t), 'forge');
  V2.blessSet(s, 'seve', t); assert.deepEqual(V2.blessAll(s, t), [{id: 'seve', until: t + 24 * 36e5}]);
  s.village.sanctuary = 5; assert.equal(V2.blessOut(s, 'garde', t), ''); V2.blessSet(s, 'garde', t); assert.deepEqual([V2.blessHas(s, 'seve', t), V2.blessHas(s, 'garde', t), V2.actBoost(s, t).wood, V2.gearFx({...s, inv: {}}, t).hp], [true, true, 1.5, .1]);
  assert.equal(V2.blessOut(s, 'lien', t), 'seve', 'la plus proche de sa fin'); V2.blessSet(s, 'lien', t); assert.deepEqual(V2.blessAll(s, t).map(x => [x.id, x.until - t]), [['lien', 48 * 36e5], ['garde', 48 * 36e5]]);
  V2.blessSet(s, 'garde', t + 5); assert.equal(V2.blessAll(s, t).length, 2, 'renouveler ne double pas');
});

test('chaîne de départ : ordre, deux coffres, la bourse ne bouge pas, rien pour les joueurs d’avant', () => {
  assert.deepEqual([...V2.CHAIN.flat()].sort(), [...V2.BUILDINGS].sort(), 'les sept bâtiments, une fois chacun');
  const s = base({gold: 37});
  assert.equal(V2.chainNext(s), '', 'sans coffre, pas de chaîne'); assert.equal(V2.chainBuild(s, 'refuge'), null);
  s.chn = 1; const faits = [], avant = JSON.stringify([s.gold, s.mats]);
  assert.equal(V2.chainBuild(s, 'forge'), null, 'seulement le prochain');
  for (let id; (id = V2.chainNext(s));) { assert.ok(V2.chainBuild(s, id)); assert.equal(V2.chainBuild(s, id), null, 'jamais deux fois'); faits.push(id); }
  assert.deepEqual(faits, ['refuge', 'forge', 'house', 'alchemy', 'sanctuary']); assert.deepEqual(V2.chainStep(s), [5, 5]);
  s.chn = 2; assert.equal(V2.chainNext(s), 'runes'); s.village.runes = 1; /* bâti avec son propre Or : on passe au suivant */
  assert.equal(V2.chainNext(s), 'monument'); assert.ok(V2.chainBuild(s, 'monument')); assert.deepEqual(V2.chainStep(s), [7, 7]); assert.equal(V2.chainNext(s), '');
  assert.equal(JSON.stringify([s.gold, s.mats]), avant);
  assert.equal(V2.chainNext(V2.migrateToV2({...s, chn: 2, village: {...s.village, monument: 0}}, {oreLeft: 0, heroLevel: 1})), 'monument', 'survit au redémarrage');
});
