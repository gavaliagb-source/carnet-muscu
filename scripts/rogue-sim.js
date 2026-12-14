/* Donjon : simulation de runs entières (bêta). Un joueur simulé parcourt la carte, se bat aux dés, achète en Boutique après chaque victoire.
   Usage : node scripts/rogue-sim.js [runs par profil = 300] [--json] [--endless : continue en Mode Infini] [--smart : joueur malin, toutes les Runes]
   Sert à régler l'équilibrage : tours par combat, taux de victoire, Or en entrant en Boutique, build à l'étage 3. */
const Engine = require('../rogue-engine.js');
const Runes = require('../rogue-runes.js');
const MapGen = require('../rogue-map.js');
const Dice = Engine.Dice;

const PROFILES = {
  debutant: Engine.playerStats({level: 5, endurance: 5, critChance: .1, classKey: 'g', weapon: 'n'}),
  confirme: Engine.playerStats({level: 30, endurance: 20, weaponBonus: .2, power: 20, classKey: 'ms', weapon: 't'}),
  veteran: Engine.playerStats({level: 50, endurance: 50, weaponBonus: .3, power: 40, classKey: 'g', weapon: 'f'})
};
let POOL = Runes.starters();
/* ---------- Joueur « malin » (--smart) : toutes les Runes débloquées, barre rangée dans l'ordre logique, achats choisis à la valeur ---------- */
let SMART = false;
const POOL_ALL = Runes.CATALOG.filter(r => r.rarity !== 'legendary').map(r => r.id);
const BLEEDERS = ['lame', 'hemorragie', 'vampire', 'faucheuse'];
/* Puissance estimée d'une barre : dégâts attendus sur trois coups types (Attaque de base en plein tour, Attaque d'arme sur un Full, Riposte) */
function power(run, list) {
  const slots = Runes.fit(list, 0) || list, p = run.player, kd = p.baseDmg / Engine.TUNE.refDmg, ks = p.parry / (Engine.TUNE.refHp * Engine.TUNE.parry);
  const bleed = list.some(x => x && BLEEDERS.includes(x.id)) || run.dice.some(d => d.some(f => Dice.FACES[f].kind === 'P')) ? 10 : 0;
  const base = {kind: 'damage', base: p.baseDmg * 3, critChance: p.critChance || 0, gold: run.gold || 0, relics: (run.relics || []).length, scrolls: Object.values(run.mastery || {}).reduce((a, n) => a + n, 0),
    scale: {d: kd, s: ks}, maxHp: p.maxHp, shield: Math.round(p.parry * 1.2), enemyBleed: bleed, enemyHpPct: .6, missing: .3, rerollsUsed: 3, tempo: true, retriggers: 1, famCharge: false, potions: 0, proc: [], rolls: [.5],
    /* v12.14 : emplacements vides (Vide Fertile) ; la même combinaison deux tours de suite arrive environ 1 fois sur 3 (Répétition) */
    empty: Math.max(0, Runes.capacity(list, 0) - list.filter(Boolean).length), sameCombo: false,
    /* v12.15 : valeurs typiques d'un milieu de combat pour les Runes de la Vague 2 (Épées déjà jouées, pertes de PV, types de faces, Relances gardées, tours tout bloqués) */
    swords: 4, wounds: 2, variety: 3, rollsLeft: .7, walls: .5, ambush: false};
  let sum = 0;
  for (const [w, extra] of [[2, {action: 'basic', hitsThisTurn: 1}], [1, {action: 'weapon', hitsThisTurn: 2, again: true}], [.3, {action: 'riposte', hitsThisTurn: 0}]]) {
    const out = Runes.evaluate(slots, {...base, ...extra}), crit = out.forceCrit ? 1 : Math.min(1, out.critChance + (out.nextCrit || 0) * .5);
    sum += w * out.total * (1 + crit * (out.critMult - 1));
  }
  return sum;
}
const UTIL = {common: .05, rare: .08, epic: .12, legendary: .2};
/* Valeur d'une barre : sa puissance, plus un forfait pour chaque Rune sans effet direct sur les dégâts (défense, Or, Relances) */
function value(run, list) {
  const full = power(run, list); let util = 0;
  list.forEach((x, k) => { const without = power(run, list.filter((_, n) => n !== k)); if (full - without < full * .005) util += UTIL[(Runes.get(x.id) || {}).rarity] || .05; });
  return full * (1 + util);
}
/* Ordre logique : les « + » à gauche, les chances de critique, puis les « × » ; ensuite on essaie tous les échanges tant qu'un échange améliore la barre
   (Miroir, Écho Runique, Réminiscence et Amplificateur trouvent ainsi leur place) */
function arrange(run) {
  let list = run.runes.filter(Boolean); if (list.length < 2) return run;
  const kind = x => { const st = Runes.evaluate([x], {kind: 'damage', action: 'weapon', base: 100, critChance: 0, gold: 200, relics: 2, scrolls: 2, scale: {d: 1, s: 1}, maxHp: 100, shield: 60, enemyBleed: 10, enemyHpPct: .2, missing: .5, rerollsUsed: 3, tempo: true, retriggers: 1, hitsThisTurn: 2, potions: 1, proc: [], rolls: [0], swords: 3, wounds: 2, variety: 3, rollsLeft: 1, walls: 1, ambush: true}).steps; return st.some(q => q.op === '×') ? 3 : st.some(q => q.op === 'crit') ? 2 : st.some(q => q.op === '+') ? 1 : 0; };
  list = list.map((x, k) => [x, kind(x), k]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(a => a[0]);
  let best = power(run, list);
  for (let pass = 0; pass < 4; pass++) { let moved = false;
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) { const t = list.slice(); [t[a], t[b]] = [t[b], t[a]]; const v = power(run, t); if (v > best * 1.0005) { best = v; list = t; moved = true; } }
    if (!moved) break; }
  const runes = Runes.fit(list, run.runes.length - Runes.capacity(list, 0));
  return runes ? {...run, runes} : run;
}
/* Meilleur achat de Rune : la plus forte hausse de valeur ; barre pleine, on remplace la Rune la moins utile si le gain en vaut la peine */
function bestRune(run, items) {
  const list = run.runes.filter(Boolean), now = value(run, list) || 1, hasFree = run.runes.some(x => !x); let best = null;
  items.forEach((it, index) => {
    if (it.sold || it.price > run.gold || list.some(x => x.id === it.id)) return;
    const fresh = {id: it.id, ...(it.ed ? {ed: it.ed} : {})};
    if (hasFree || it.ed === 'neg') { const gain = value(run, arrange({...run, runes: [...list, fresh]}).runes.filter(Boolean)) / now - 1; if (gain > .03 && (!best || gain > best.gain)) best = {index, gain, slot: null}; return; }
    run.runes.forEach((old, slot) => { if (!old || old.ed === 'neg' || GIFT.includes(old.id) || old.et) return; const t = list.filter(x => x !== old).concat(fresh), gain = value(run, arrange({...run, runes: t}).runes.filter(Boolean)) / now - 1; if (gain > .2 && (!best || gain > best.gain)) best = {index, gain, slot}; });
  });
  return best;
}

/* ---------- Combat aux dés ---------- */
const KIND = f => (Dice.FACES[f] || Dice.FACES.epee).kind;
/* Deux joueurs simulés. expert : il vise la meilleure combinaison avec ses 2 Relances et pare quand le coup annoncé est dangereux.
   casual : un joueur moyen, une seule Relance par tour, il garde la famille la plus nombreuse sans trop calculer. */
let SKILL = 'expert', LAST = null;
function pickTarget(c) {
  if (SKILL === 'casual') { const count = {}; Dice.resolve(c.hand.map(h => h.f)).forEach((f, k) => { const kd = KIND(f); if (!c.hand[k].dead && kd !== 'V' && kd !== 'J') count[kd] = (count[kd] || 0) + 1; });
    return Object.keys(count).sort((a, b) => count[b] - count[a] || 'EBSPO'.indexOf(a) - 'EBSPO'.indexOf(b))[0] || 'E'; }
  const v = Engine.intentView(c), incoming = (v.total || 0), p = c.player;
  const danger = incoming - p.shield > Math.max(p.hp * .3, p.maxHp * .18);
  const faces = Dice.resolve(c.hand.map(h => h.f)), count = {};
  faces.forEach((f, k) => { const kd = KIND(f); if (!c.hand[k].dead && kd !== 'V') count[kd] = (count[kd] || 0) + 1; });
  /* 12.80.0 : les faces du familier valent une attaque tant qu'il est debout, un Soin compte quand on est blessé */
  const score = k => (count[k] || 0) + (k === 'E' ? .6 : k === 'S' ? .3 : k === 'P' ? .4 : k === 'B' && danger ? 1.4 : k === 'B' ? -.4 : k === 'F' ? (c.famHp > 0 ? .5 : -1) : k === 'H' ? (p.hp < p.maxHp * .6 ? .5 : -1) : -1);
  return ['E', 'B', 'S', 'P', 'O', 'F', 'H'].sort((a, b) => score(b) - score(a))[0];
}
function playTurn(c) {
  for (let guard = 0; guard < 12 && !c.over; guard++) {
    /* potions : soin sous 35 %, rage avant une bonne main */
    const hpPct = c.player.hp / c.player.maxHp, soin = c.potions.indexOf('soin');
    /* Alchimiste : chaque Potion bue vaut +5 % de dégâts pour la run, il boit donc tout de suite (une Potion de soin dès qu'il lui manque des PV, les autres aussitôt) */
    if ((Engine.DECKS[c.deck] || {}).brew) { const k = c.potions.findIndex(id => id && (id !== 'soin' || hpPct < .6) && !Engine.POTIONS[id].mirror && !Engine.POTIONS[id].bind); if (k >= 0) { const out = Engine.act(c, {type: 'potion', slot: k}); if (!out.error) { c = out.state; continue; } } }
    if (hpPct < .35 && soin >= 0) { c = Engine.act(c, {type: 'potion', slot: soin}).state; continue; }
    const bou = c.potions.indexOf('bouclier'), v = Engine.intentView(c);
    if (bou >= 0 && v.total > c.player.hp * .5) { c = Engine.act(c, {type: 'potion', slot: bou}).state; continue; }
    break;
  }
  if (c.over) return c;
  /* 12.77.0 : jauge pleine, le joueur lance sa Compétence au début du tour (avant ses dés) */
  while (!c.over && Engine.available(c).cast) { const out = Engine.act(c, {type: 'cast'}); if (out.error) break; c = out.state; }
  if (c.over) return c;
  let used = 0;
  /* Pyromancien de Cendre : chaque Relance coûte des PV, le joueur n'en fait qu'une, et aucune s'il est bas */
  const scorch = !c.sealBreak && (Engine.ENEMIES[c.enemy.id] || {}).scorch;
  while (c.rolls > 0 && !(SKILL === 'casual' && used >= 1) && !(scorch && (used >= 1 || c.player.hp < c.player.maxHp * .4))) {
    used++;
    const target = pickTarget(c), faces = Dice.resolve(c.hand.map(h => h.f));
    let changed = false;
    /* 12.72.0 joueur « pro » : lit l'intention, garde juste assez de Boucliers pour tout bloquer et met le reste en Épées (ce que fait un humain attentif) */
    const iv = SKILL === 'pro' ? Engine.intentView(c) : null, need = iv ? Math.max(0, Math.ceil(((iv.total || 0) - c.player.shield) / Math.max(1, c.player.parry))) : 0;
    let kept = 0;
    c.hand.forEach((h, k) => {
      const kd = KIND(faces[k]);
      const want = SKILL === 'pro' ? (kd === 'J' || (kd === 'B' ? kept++ < need : kd === 'E' || (kd === 'F' && c.famHp > 0) || (kd === 'H' && c.player.hp < c.player.maxHp * .7) || (kd === 'S' && need === 0))) : kd === target || kd === 'J';
      if (h.lock !== want) { const out = Engine.act(c, {type: 'lock', k}); if (!out.error) { c = out.state; changed = true; } }
    });
    if (c.hand.every(h => h.lock || h.dead)) break;
    const out = Engine.act(c, {type: 'reroll'});
    if (out.error) break;
    c = out.state;
    if (!changed && Dice.combo(c.hand.map(h => h.f), c.combos).size >= 4) break;
  }
  { const kk = Dice.combo(c.hand.map(h => h.f), c.combos); LAST = kk.kinds.includes('E') ? kk.id : null; }
  /* 12.88.0 : sbires. PACKBOT=main ne vise jamais les sbires ; par défaut le bot vise un sbire quand ses Épées de la volée suffisent presque à le tuer. */
  if (c.adds && process.env.PACKBOT !== 'main') { const k = c.adds.findIndex(a => a.hp > 0), sw = c.hand.filter(h => KIND(h.f) === 'E').length;
    const o = k >= 0 && (process.env.PACKBOT === 'adds' || sw >= 2) ? Engine.act(c, {type: 'aim', k}) : Engine.act(c, {type: 'aim', k: -1}); if (!o.error) c = o.state; }
  const out = Engine.act(c, {type: 'volley'});
  return out.error ? Engine.act(c, {type: 'endTurn'}).state : out.state;
}
function fight(run, enemy, floor, guardian, stat, bucketOf) {
  let c = Engine.startCombat(run, enemy, floor, {guardian});
  const maxHp = c.enemy.maxHp, start = {hp: c.player.hp, max: c.player.maxHp};
  let biggest = 0;
  for (let i = 0; i < 60 && !c.over; i++) {
    const before = c.enemy.hp + 0, guardB = c.enemy.guard || 0;
    const turn = c.turn; LAST = null;
    /* v12.5 : Cambrioleur et Déferlante donnent plusieurs Lancers de barre dans le même tour */
    for (let k = 0; k < 6 && c.turn === turn && !c.over; k++) c = playTurn(c);
    if (stat && (LAST === 'brelan' || LAST === 'full') && c.turn !== turn + 0 || (stat && c.over === 'win' && (LAST === 'brelan' || LAST === 'full'))) stat.share[bucketOf].push(Math.max(0, before - Math.max(0, c.enemy.hp)) / maxHp);
    if (c.turn === turn && !c.over) c = Engine.act(c, {type: 'endTurn'}).state;
    biggest = Math.max(biggest, (before - Math.max(0, c.enemy.hp)) / maxHp);
  }
  return {c, maxHp, biggest, start};
}

/* ---------- Boutique ---------- */
const free = run => run.runes.some(x => !x);
/* v12.9 : faces visées par le joueur simulé. Épées d'abord. */
const allFaces = r => r.dice.flatMap((d, die) => d.map((f, side) => ({die, side, f})));
const freeFaces = (r, n) => { const g = Dice.grid(r.fmats, Dice.MATS, r.dice.length), free = allFaces(r).filter(x => !g[x.die][x.side] && !(r.mats || [])[x.die]); return [...free.filter(x => Dice.FACES[x.f].kind === 'E'), ...free.filter(x => Dice.FACES[x.f].kind !== 'E')].slice(0, n).map(({die, side}) => ({die, side})); };
const sealFree = r => { const g = Dice.grid(r.fseals, Dice.SEALS, r.dice.length), x = allFaces(r).find(x => !g[x.die][x.side] && Dice.FACES[x.f].kind === 'E'); return x ? {die: x.die, side: x.side} : null; };
const faceOf = (r, test) => { const x = allFaces(r).find(x => test(x.f)); return x ? {die: x.die, side: x.side} : null; };
function shopRun(run, kind, stat) {
  let {run: r, shop} = Engine.openShop(run, POOL, kind);
  stat.shopGold.push(r.gold);
  const cheapest = [...shop.items.map(i => i.price), ...shop.potions.map(p => p.price), ...[shop.booster, shop.temper, shop.combo, shop.relic].filter(Boolean).map(x => x.price), ...shop.scrolls.map(s => s.price)];
  stat.shopCheapest.push(Math.min(...cheapest));
  stat.shopCanBuy.push(cheapest.some(p => p <= r.gold) ? 1 : 0);
  /* économie par tranche : étages 1 à 5, 6 à 12, Mode Infini */
  const band = r.floor > MapGen.FLOORS ? 'infini' : r.floor <= 5 ? 'debut' : 'milieu', eco = (stat.eco = stat.eco || {debut: [], milieu: [], infini: []})[band], gold0 = r.gold, rune0 = Math.min(...shop.items.map(i => i.price));
  let bought = 0;
  /* Arcanes rangés (Occultiste, Sceaux Violets) : utilisés dès qu'une cible existe */
  Engine.arcanaOf(r).forEach((id, slot) => { if (!id) return; const target = id === 'mue' ? faceOf(r, f => f === 'or' || f === 'bouclier') : id === 'cachet' ? sealFree(r) : id === 'forge' ? freeFaces(r, 1)[0] : undefined; if (Engine.ARCANA[id].face && !target) return; const out = Engine.useArcana(r, {slot}, target); if (out && !out.error) r = out.run; });
  const tryBuy = fn => { const out = fn(); if (out && !out.error) { r = out.run; shop = out.shop || shop; bought++; return true; } return false; };
  for (let loop = 0; loop < 6; loop++) {
    let did = false;
    /* 0. v12.8 : Arcane de la Fortune d'abord (il double l'Or avant les achats), puis une Charte de Marché si on peut se l'offrir */
    { const k = (shop.arcana || []).findIndex(x => !x.sold && x.id === 'fortune' && r.gold - x.price >= 15); if (k >= 0 && tryBuy(() => Engine.shopBuyArcana(r, shop, k, {use: true}))) { did = true; stat.arcanaBuys = (stat.arcanaBuys || 0) + 1; continue; } }
    if (shop.charter && !shop.charter.sold && shop.charter.price <= r.gold - 30 && tryBuy(() => Engine.shopBuyCharter(r, shop))) { did = true; stat.charterBuys = (stat.charterBuys || 0) + 1; continue; }
    if (SMART) { const b = bestRune(r, shop.items); if (b && tryBuy(() => Engine.shopBuy(r, shop, b.index, b.slot == null ? undefined : b.slot))) { r = arrange(r); did = true; stat.runeBuys++; if (b.slot != null) stat.swaps = (stat.swaps || 0) + 1; continue; } }
    /* 1. une Rune si la barre a de la place (la plus chère qu'on peut payer) */
    if (!SMART && free(r)) { const k = shop.items.map((it, i) => [it, i]).filter(([it]) => !it.sold && it.price <= r.gold).sort((a, b) => b[0].price - a[0].price)[0]; if (k && tryBuy(() => Engine.shopBuy(r, shop, k[1]))) { did = true; stat.runeBuys++; continue; } }
    /* 2. v12.9 Trempe : du Verre sur 2 faces Épée sans Matériau (sinon 2 faces libres) */
    if (shop.temper && !shop.temper.sold && shop.temper.price <= r.gold) { const faces = freeFaces(r, 2); if (faces.length && tryBuy(() => Engine.shopBuyTemper(r, shop, shop.temper.offer.indexOf('verre'), faces))) { did = true; stat.diceBuys++; continue; } }
    /* 3. Booster : une Double Épée ou un Joker sur une face Or ou Bouclier */
    if (shop.booster && !shop.booster.sold && shop.booster.price <= r.gold) {
      const pick = ['sanglante', 'epee2', 'joker', 'berserk', 'surcharge2', 'croissance'].map(f => shop.booster.faces.indexOf(f)).find(i => i >= 0);
      const k = pick >= 0 ? pick : 0; let die = -1, side = -1;
      for (let d = 0; d < r.dice.length && die < 0; d++) { const s = r.dice[d].findIndex(f => f === 'or' || f === 'bouclier'); if (s >= 0) { die = d; side = s; } }
      if (die >= 0 && tryBuy(() => Engine.shopBuyBooster(r, shop, k, die, side))) { did = true; stat.diceBuys++; continue; }
    }
    /* 4. Relique */
    if (shop.relic && !shop.relic.sold && shop.relic.price <= r.gold && tryBuy(() => Engine.shopBuyRelic(r, shop))) { did = true; continue; }
    /* 5. Sceau de combinaison */
    if (shop.combo && !shop.combo.sold && shop.combo.price <= r.gold) { const offer = shop.combo.offer || shop.combo.combos || [], seen = r.simCombos || {}, pickC = SMART && offer.length ? offer.map((id, k) => [seen[id] || 0, k]).sort((a, b) => b[0] - a[0])[0][1] : 0; if (tryBuy(() => Engine.shopBuyCombo(r, shop, pickC))) { did = true; continue; } }
    /* 6. potion si la ceinture a de la place */
    if (r.potions.includes(null)) { const k = shop.potions.findIndex(p => !p.sold && p.price <= r.gold); if (k >= 0 && tryBuy(() => Engine.shopBuyPotion(r, shop, k))) { did = true; continue; } }
    /* 7. v12.9 : Sceau de face sur une Épée, puis les autres Arcanes, utilisés tout de suite sur une face Épée (Forge, Cachet) ou Or (Mue) */
    if (shop.fseal && !shop.fseal.sold && shop.fseal.price <= r.gold) { const f = sealFree(r); if (f && tryBuy(() => Engine.shopBuyFaceSeal(r, shop, f))) { did = true; continue; } }
    { const k = (shop.arcana || []).findIndex(x => !x.sold && x.id !== 'fortune' && x.price <= r.gold); if (k >= 0) { const id = shop.arcana[k].id, target = id === 'mue' ? faceOf(r, f => f === 'or' || f === 'bouclier') : id === 'cachet' ? sealFree(r) : id === 'forge' ? freeFaces(r, 1)[0] : undefined;
      if ((!Engine.ARCANA[id].face || target) && tryBuy(() => Engine.shopBuyArcana(r, shop, k, {use: true, target}))) { did = true; stat.arcanaBuys = (stat.arcanaBuys || 0) + 1; continue; } shop = {...shop, arcana: shop.arcana.map((x, n) => n === k ? {...x, sold: true} : x)}; } }
    /* joueur malin : une relance de l'étal s'il reste de l'Or et que rien ne valait le coup */
    if (!did && SMART && !shop.simRerolled && r.gold >= 45) { const out = Engine.shopReroll(r, shop, POOL); if (out && !out.error) { r = out.run; shop = {...(out.shop || shop), simRerolled: true}; stat.rerolls = (stat.rerolls || 0) + 1; continue; } }
    if (!did) break;
  }
  stat.shopBought.push(bought);
  eco.push({gold: gold0, rune: rune0 <= gold0 ? 1 : 0, left: r.gold, bought, reroll: shop.simRerolled ? 1 : 0, save: r.gold >= 25 ? 1 : 0});
  return Engine.leaveShop(r, shop).run;
}

/* ---------- Run entière ---------- */
function oneRun(hero, seed, biome, stat) {
  /* 12.74.0 : règles complètes (run.vet) par défaut, comme un joueur après ses 3 premières runs ; SIM_EASY=1 pour les règles d'apprentissage */
  let run = {...Engine.newRun({seed, player: hero, biome, tier: TIER, deck: DECK}), top: MapGen.FLOORS, ...(process.env.SIM_EASY ? {easy: 1} : {vet: 1})};
  /* audit d'une Rune : on la donne dès le départ (GIFT) et le joueur la garde toute la run */
  for (const id of GIFT) { const add = Engine.addRune(run, id, false); if (add) run = {...add, runes: add.runes.map(r => r && r.id === id ? {...r, keep: true} : r)}; }
  let won = false;
  for (let guard = 0; guard < (ENDLESS ? 400 : 40); guard++) {
    if (ENDLESS && won && run.floor >= run.map.floors.length) run = Engine.endless ? Engine.endless(run) : {...run, infinite: true, map: MapGen.extend(run.map)};
    const next = MapGen.choices(run.map, run.nodeId);
    if (!next.length) break;
    const hpPct = run.hp / run.player.maxHp;
    const rank = n => n.type === 'camp' ? (hpPct < .55 ? 0 : 5) : n.type === 'elite' ? (hpPct > .7 ? 1 : 4) : n.type === 'combat' ? 2 : n.type === 'mystery' ? 3 : 1;
    const node = next.slice().sort((a, b) => rank(a) - rank(b))[0];
    run = {...run, floor: node.floor, nodeId: node.id, nodeType: node.type};
    if (run.floor === 3 && !stat._f3.has(seed)) { stat._f3.add(seed); }
    if (node.type === 'camp') { run = {...run, hp: Math.min(run.player.maxHp, run.hp + Engine.campHeal(run))}; continue; }
    if (node.type === 'mystery') { const ev = Engine.rollEvent(run, POOL); run = ev.run; const opt = Engine.eventOptions(run, ev.event).find(o => o.ok && o.key !== 'fight') || {key: 'leave'}; const out = Engine.eventChoose(run, ev.event, opt.key); if (!out.error) run = {...run, ...out.run}; continue; }
    if (!node.enemy) continue;
    const kind = node.type === 'guardian' ? 'guardian' : node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'combat';
    const bucket = kind === 'combat' ? 'normal' : kind === 'boss' ? 'boss' : 'elite';
    const {c, maxHp, biggest} = fight(run, node.enemy, node.floor, node.type === 'guardian', stat, bucket);
    stat.turns[bucket].push(c.turn); stat.enemyHp[bucket].push(maxHp); stat.biggest[bucket].push(biggest);
    if (node.floor === 3) stat.f3hp.push(maxHp);
    run = {...Engine.finishCombat(run, c), top: run.top, nodeType: run.nodeType};
    if (c.over === 'lose') { LASTRUN = run; if (won) { stat.depth.push(node.floor - MapGen.FLOORS); stat.launch.push(run.stats.maxLaunch || run.stats.maxHit || 0); return {win: true, floor: node.floor}; } stat.deaths[bucket]++; stat.deathFloor.push(node.floor); return {win: false, floor: node.floor}; }
    if (kind === 'boss' && !ENDLESS) return {win: true, floor: node.floor};
    if (kind === 'boss') won = true;
    const out = Engine.rollReward(run, kind === 'combat' ? 'combat' : kind, POOL); run = out.run; const w = out.reward;
    run.gold += w.gold;
    if (SMART && c.stats && c.stats.combos) { const seen = {...(run.simCombos || {})}; for (const [id, n] of Object.entries(c.stats.combos)) seen[id] = (seen[id] || 0) + n; run.simCombos = seen; }
    if (w.offer && w.offer.length && free(run)) { let pickId = w.offer[0]; if (SMART) { const list = run.runes.filter(Boolean); pickId = w.offer.map(id => [value(run, arrange({...run, runes: [...list, {id}]}).runes.filter(Boolean)), id]).sort((a, b) => b[0] - a[0])[0][1]; } const add = Engine.addRune(run, pickId, false, (w.eds || {})[pickId]); if (add) run = SMART ? arrange(add) : add; else run.gold += w.alt; } else if (w.alt) run.gold += w.alt;
    if (w.rune && free(run)) { const add = Engine.addRune(run, w.rune, false, (w.eds || {})[w.rune]); if (add) run = SMART ? arrange(add) : add; }
    if (w.potion) { const p = Engine.addPotion(run, w.potion); if (p) run = p; else run.gold += Engine.POTION_CASH; }
    if (w.relic) run = Engine.addRelic(run, w.relic) || run;
    if (w.scroll) { const up = Engine.addScroll(run, w.scroll); if (up) run = up; }
    if (w.combos && w.combos.length) { const up = Engine.addCombo(run, w.combos[0]); if (up) run = {...run, combos: up.combos}; }
    /* 12.78.0 : dé d'Élite. Le joueur simulé prend le dé le plus offensif proposé, tant que son sac reste sous 10 dés. */
    if (w.dice && w.dice.length && run.dice.length < 10) { const pick = ['lame', 'maudit', 'venin', 'eclair', 'rempart'].find(id => w.dice.includes(id)), up = pick && Engine.addDie(run, pick); if (up) run = up; }
    if (w.bossRelics && w.bossRelics.length) { const id = ['coeurtitan', 'sceau', 'roi'].find(x => w.bossRelics.includes(x)) || w.bossRelics[0]; run = Engine.addRelic(run, id) || run; }
    { const keep = run.simCombos; run = shopRun(run, kind, stat); if (keep) run.simCombos = keep; if (SMART) run = arrange(run); }
    if (node.floor === 3) { stat.f3runes.push(run.runes.filter(Boolean).length); stat.f3dice.push(((run.mats || []).some(Boolean) || run.dice.some(d => d.some(f => Dice.FACES[f].special))) ? 1 : 0); }
  }
  LASTRUN = run;
  if (won) { stat.depth.push(run.floor - MapGen.FLOORS); stat.launch.push(run.stats.maxLaunch || run.stats.maxHit || 0); }
  return {win: won, floor: run.floor};
}

let ENDLESS = false, LASTRUN = null, TIER = 1, GIFT = [], DECK = 'aventurier';
const setDeck = d => { DECK = d || 'aventurier'; };
const setGift = list => { GIFT = list || []; };
const setTier = t => { TIER = t; };
function simulate(runs = 300, biomes = ['catacombes', 'givre', 'forge', 'neant'], skill = 'expert', endless = false, smart = false) {
  const out = {}; SKILL = skill; ENDLESS = !!endless; SMART = !!smart; POOL = process.env.SIM_POOL === 'all' ? POOL_ALL : process.env.SIM_POOL === 'starters' ? Runes.starters() : SMART ? POOL_ALL : Runes.starters();
  for (const [name, hero] of Object.entries(PROFILES)) {
    const stat = {turns: {normal: [], elite: [], boss: []}, enemyHp: {normal: [], elite: [], boss: []}, biggest: {normal: [], elite: [], boss: []}, deaths: {normal: 0, elite: 0, boss: 0}, deathFloor: [], share: {normal: [], elite: [], boss: []},
      shopGold: [], shopCheapest: [], shopCanBuy: [], shopBought: [], depth: [], launch: [], ends: [], runeBuys: 0, diceBuys: 0, f3runes: [], f3dice: [], f3hp: [], _f3: new Set()};
    let wins = 0;
    for (let k = 1; k <= runs; k++) { const res = oneRun(hero, k * 7919 + 13, biomes[k % biomes.length], stat); if (res.win) wins++; stat.ends.push({...res, runes: LASTRUN ? LASTRUN.runes.filter(Boolean).map(x => x.id) : [], launch: LASTRUN ? LASTRUN.stats.maxLaunch || 0 : 0}); }
    const avg = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : 0;
    const pct = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
    out[name] = {runs, winRate: +(wins / runs).toFixed(3),
      turns: {normal: avg(stat.turns.normal), elite: avg(stat.turns.elite), boss: avg(stat.turns.boss)},
      turnsP90: {normal: pct(stat.turns.normal, .9), elite: pct(stat.turns.elite, .9), boss: pct(stat.turns.boss, .9)},
      fullBrelanPct: {normal: avg(stat.share.normal), elite: avg(stat.share.elite), boss: avg(stat.share.boss)},
      biggestHitPct: {normal: avg(stat.biggest.normal), elite: avg(stat.biggest.elite), boss: avg(stat.biggest.boss)},
      deaths: stat.deaths, f3EnemyHp: avg(stat.f3hp), shopGold: avg(stat.shopGold), shopCheapest: avg(stat.shopCheapest), shopCanBuy: avg(stat.shopCanBuy), shopBought: avg(stat.shopBought),
      f3Runes: avg(stat.f3runes), f3DiceMod: avg(stat.f3dice),
      eco: Object.fromEntries(Object.entries(stat.eco || {}).map(([k, a]) => [k, a.length ? {boutiques: a.length, orEntree: avg(a.map(x => x.gold)), runeAbordable: avg(a.map(x => x.rune)), achats: avg(a.map(x => x.bought)), orSortie: avg(a.map(x => x.left)), relance: avg(a.map(x => x.reroll)), epargne25: avg(a.map(x => x.save))} : null])),
      ends: stat.ends, extra: {swaps: stat.swaps || 0, rerolls: stat.rerolls || 0, runeBuys: stat.runeBuys, deathFloor: stat.deathFloor},
      ...(ENDLESS ? {endless: {runs: stat.depth.length, floors: {avg: avg(stat.depth), p50: pct(stat.depth, .5), p90: pct(stat.depth, .9), max: Math.max(0, ...stat.depth)}, launch: {p50: Runes.fmt(pct(stat.launch, .5)), p90: Runes.fmt(pct(stat.launch, .9)), max: Runes.fmt(Math.max(0, ...stat.launch))}}} : {})};
  }
  return out;
}

if (require.main === module) {
  const n = +process.argv[2] || 300;
  for (const skill of ['casual', 'expert']) {
    const res = simulate(n, undefined, skill, process.argv.includes('--endless'), process.argv.includes('--smart'));
    if (process.argv.includes('--json')) console.log(JSON.stringify({skill, res}, null, 1));
    else for (const [k, v] of Object.entries(res)) { delete v.ends; delete v.extra; console.log(skill, k, JSON.stringify(process.argv.includes('--endless') ? {winRate: v.winRate, endless: v.endless} : v)); }
  }
}
module.exports = {setDeck, setGift, setTier, arrange, power, value, simulate, PROFILES, fight, playTurn, setSkill: s => { SKILL = s; }};
