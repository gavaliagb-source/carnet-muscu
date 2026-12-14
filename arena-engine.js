/* Arène (mode test) : nouveau combat du Donjon, construit à côté de l'actuel.
   12.91.0 : une run complète de 10 combats (Boss au 5e et au 10e), Runes neuves, dé de classe, ennemis à pouvoirs.
   Règles pures, sans écran : dés fixes (un dé appartient à un combattant), faces vides, 3 Relances,
   un dé joué à la fois sur une cible, plusieurs ennemis qui annoncent qui ils frappent, familier = 2e combattant.
   Rien ici ne lit ni n'écrit S. */
(function (root) {
  'use strict';
  const ROLLS = 3, STAGES = 10;
  /* Sortes de faces. target : foe (un ennemi), ally (toi ou ton familier), none (tout de suite), null (ne se joue pas). */
  const KINDS = {
    atk: {target: 'foe', name: ['Épée', 'Sword'], desc: ['Frappe un ennemi.', 'Hits one enemy.']},
    all: {target: 'none', name: ['Fauchage', 'Cleave'], desc: ['Frappe tous les ennemis.', 'Hits every enemy.']},
    psn: {target: 'foe', name: ['Poison', 'Poison'], desc: ['L’ennemi perd cette vie à la fin de chaque tour, jusqu’à la fin du combat.', 'The enemy loses this much health at the end of every turn, until the fight ends.']},
    def: {target: 'ally', name: ['Bouclier', 'Shield'], desc: ['Protège toi ou ton familier jusqu’à la fin du tour ennemi.', 'Protects you or your familiar until the end of the enemy turn.']},
    heal: {target: 'ally', name: ['Soin', 'Heal'], desc: ['Rend de la vie à toi ou à ton familier.', 'Restores health to you or your familiar.']},
    blank: {target: null, name: ['Vide', 'Blank'], desc: ['Ne fait rien. Relance-la.', 'Does nothing. Reroll it.']}
  };
  const F = (k, v = 0) => ({k, v});
  /* Dés de départ : 2 faces vides chacun (1 sur le dé de classe). C'est ce qui rend la Relance risquée et les faces gagnées précieuses. */
  const DICE = {
    lame: {name: ['Dé de lame', 'Blade die'], faces: [F('atk', 2), F('atk', 2), F('atk', 1), F('atk', 1), F('blank'), F('blank')]},
    garde: {name: ['Dé de garde', 'Guard die'], faces: [F('def', 2), F('def', 2), F('def', 1), F('def', 1), F('blank'), F('blank')]},
    solo: {name: ['Dé d’aventure', 'Venture die'], faces: [F('atk', 2), F('def', 2), F('atk', 1), F('def', 1), F('heal', 1), F('blank')]},
    /* Dé de classe (4e dé du héros), selon la première lettre de la classe */
    cls_g: {name: ['Dé du guerrier', 'Warrior die'], faces: [F('atk', 3), F('atk', 2), F('def', 2), F('def', 1), F('all', 1), F('blank')]},
    cls_r: {name: ['Dé du rôdeur', 'Ranger die'], faces: [F('atk', 2), F('atk', 2), F('psn', 2), F('psn', 1), F('atk', 1), F('blank')]},
    cls_m: {name: ['Dé du moine', 'Monk die'], faces: [F('all', 2), F('all', 1), F('atk', 2), F('atk', 1), F('def', 1), F('blank')]},
    cls_s: {name: ['Dé de lumière', 'Light die'], faces: [F('heal', 2), F('heal', 1), F('def', 2), F('def', 1), F('atk', 1), F('blank')]},
    fam_damage: {name: ['Dé du familier', 'Familiar die'], faces: [F('atk', 2), F('atk', 1), F('atk', 1), F('def', 1), F('blank'), F('blank')]},
    fam_heal: {name: ['Dé du familier', 'Familiar die'], faces: [F('heal', 2), F('heal', 1), F('def', 1), F('atk', 1), F('blank'), F('blank')]},
    fam_break: {name: ['Dé du familier', 'Familiar die'], faces: [F('def', 2), F('def', 1), F('atk', 1), F('psn', 1), F('blank'), F('blank')]}
  };
  /* Ennemis : PV en « Épées 1 » du héros, dégâts en part des PV max du héros. pat : ce qu'il fait, tour après tour.
     d dégâts, h coups, g Garde (absorbe tes coups ce tour), both : frappe les deux alliés, wait : se prépare.
     Pouvoirs : psn (poison sur sa cible, 3 tours), steal (se soigne de ce qu'il inflige), heal (soigne l'ennemi le plus blessé),
     buff (frappe plus fort jusqu'à la fin), stone (pétrifie n de tes dés au tour suivant), chill (−n Relance au tour suivant). */
  const FOES = {
    loup: {tier: 'mob', hp: 5, pat: [{d: .06, h: 2}, {d: .1}]},
    araignee: {tier: 'mob', hp: 4, pat: [{d: .06, psn: .025}, {d: .1}, {d: .1}]},
    spectre: {tier: 'mob', hp: 4, pat: [{d: .08, steal: 1}, {d: .08, steal: 1}, {d: .12, steal: 1}]},
    golem: {tier: 'mob', hp: 7, pat: [{g: 3}, {d: .15}]},
    sentinelle: {tier: 'mob', hp: 6, pat: [{g: 2, d: .05}, {d: .1}]},
    revenant: {tier: 'mob', hp: 5, pat: [{d: .05, h: 2}, {d: .08, chill: 1}, {d: .08}]},
    stalker: {tier: 'mob', hp: 5, pat: [{d: .14}, {g: 3}, {d: .08}]},
    pyromancien: {tier: 'mob', hp: 4, pat: [{d: .06, both: true}, {d: .09}]},
    golem_laitier: {tier: 'mob', hp: 7, pat: [{d: .07}, {d: .09}, {d: .11}, {d: .13}]},
    eclat: {tier: 'mob', hp: 4, pat: [{d: .07}, {d: .06, h: 2}]},
    acolyte: {tier: 'mob', hp: 4, pat: [{d: .06}, {heal: .25}, {d: .1}]},
    chevalier: {tier: 'elite', hp: 15, pat: [{g: 5}, {wait: true}, {d: .28}]},
    hydre: {tier: 'elite', hp: 14, pat: [{d: .06, h: 2}, {d: .06, h: 2}, {d: .08, both: true}]},
    alchimiste: {tier: 'elite', hp: 13, pat: [{d: .07, psn: .03}, {d: .12}, {heal: .2, g: 2}]},
    sentinelle_glace: {tier: 'elite', hp: 16, pat: [{g: 4, d: .05}, {d: .12, chill: 1}, {g: 4}]},
    forgeron: {tier: 'elite', hp: 14, pat: [{d: .1}, {d: .1}, {buff: .25}]},
    medusa: {tier: 'boss', hp: 30, pat: [{d: .12}, {d: .08, stone: 1}, {d: .07, h: 2}, {g: 6, d: .05}]},
    givrefer: {tier: 'boss', hp: 30, pat: [{d: .13}, {g: 6, d: .06, chill: 1}, {d: .08, h: 2}]},
    devoreur: {tier: 'boss', hp: 36, pat: [{d: .12, steal: 1}, {d: .07, h: 2}, {d: .09, both: true, stone: 1}, {g: 6, d: .06, buff: .15}]},
    colosse: {tier: 'boss', hp: 38, pat: [{g: 5, d: .08}, {d: .1, both: true}, {wait: true, g: 5}, {d: .3}]}
  };
  const POOL = {mob: ['loup', 'araignee', 'spectre', 'golem', 'sentinelle', 'revenant', 'stalker', 'pyromancien', 'golem_laitier', 'eclat', 'acolyte'], elite: ['chevalier', 'hydre', 'alchimiste', 'sentinelle_glace', 'forgeron'], mid: ['medusa', 'givrefer'], end: ['devoreur', 'colosse']};
  /* Les 10 combats. m ennemi normal, e Élite, B Boss du milieu, Z Boss final. small : meute de 4, chacun moins solide. */
  const PLAN = [{w: 'mmm'}, {w: 'mmm'}, {w: 'em'}, {w: 'mmmm', small: 1}, {w: 'Bmm', boss: 1}, {w: 'mmm'}, {w: 'emm'}, {w: 'ee'}, {w: 'mmmm', small: 1}, {w: 'Zem', boss: 1}];
  /* Réglage d'ensemble (étalonné au joueur simulé) : PV et dégâts de tous les ennemis, et leur montée d'un combat au suivant */
  const TUNE = {hp: .55, dmg: 2.4, small: .75, famAim: .35, psnTurns: 3, upHp: .09, upDmg: .025, loopHp: .3, loopDmg: .15};
  /* Mode infini (12.94.0) : après le 10e combat, les 10 combats recommencent en boucle ; chaque boucle rend les ennemis plus solides et plus violents (loopHp, loopDmg). */
  const loopOf = k => Math.floor(k / STAGES);
  const scaleAt = k => ({hp: (1 + TUNE.upHp * k) * (1 + TUNE.loopHp * loopOf(k)), dmg: (1 + TUNE.upDmg * k) * (1 + TUNE.loopDmg * loopOf(k))});
  /* Faces à gagner (une sur trois proposées, à poser sur un dé) */
  const FORGE = [F('atk', 3), F('def', 3), F('heal', 2), F('all', 2), F('psn', 2), F('atk', 2), F('def', 2), F('all', 1), F('heal', 1), F('psn', 1)];
  const FORGE_LATE = [F('atk', 4), F('def', 4), F('heal', 3), F('all', 3), F('psn', 3)];
  /* Runes : un bonus simple, toujours actif, pour toute la run. need : fam = seulement avec un familier. */
  const RUNES = {
    tranchant: {icon: 'sword', color: '#ff6b6b', name: ['Tranchant', 'Keen Edge'], desc: ['Tes Épées gagnent 1 point.', 'Your Swords gain 1 point.']},
    rempart: {icon: 'shield', color: '#7dd3fc', name: ['Rempart', 'Rampart'], desc: ['Tes Boucliers gagnent 1 point.', 'Your Shields gain 1 point.']},
    herboriste: {icon: 'heart', color: '#86efac', name: ['Herboriste', 'Herbalist'], desc: ['Tes Soins gagnent 1 point.', 'Your Heals gain 1 point.']},
    faux: {icon: 'swords', color: '#ff9f43', name: ['Grande faux', 'Great Scythe'], desc: ['Tes Fauchages gagnent 1 point.', 'Your Cleaves gain 1 point.']},
    fiole: {icon: 'drop', color: '#8fd05a', name: ['Fiole noire', 'Black Vial'], desc: ['Tes Poisons gagnent 1 point.', 'Your Poisons gain 1 point.']},
    sablier: {icon: 'roll', color: '#f3cf7a', name: ['Sablier', 'Hourglass'], desc: ['1 Relance de plus à chaque tour.', '1 more Reroll every turn.']},
    elan: {icon: 'roll', color: '#fde68a', name: ['Élan', 'Head Start'], desc: ['Au premier tour de chaque combat : 2 Relances de plus.', 'On the first turn of each fight: 2 more Rerolls.']},
    garde: {icon: 'shield', color: '#bfe6fb', name: ['Garde haute', 'High Guard'], desc: ['Tu commences chaque tour avec un Bouclier de 1 point.', 'You start every turn with a 1-point Shield.']},
    epines: {icon: 'star', color: '#f0a060', name: ['Épines', 'Thorns'], desc: ['Un ennemi qui frappe un allié perd la valeur d’une Épée de 1 point.', 'An enemy that hits an ally loses the value of a 1-point Sword.']},
    vampire: {icon: 'heart', color: '#fb7185', name: ['Vampire', 'Vampire'], desc: ['Tuer un ennemi te rend la valeur d’un Soin de 2 points.', 'Killing an enemy restores the value of a 2-point Heal to you.']},
    premier: {icon: 'sword', color: '#ffd66b', name: ['Premier sang', 'First Blood'], desc: ['Ta première Épée de chaque tour frappe deux fois plus fort.', 'Your first Sword each turn hits twice as hard.']},
    bourreau: {icon: 'skull', color: '#fca5a5', name: ['Bourreau', 'Executioner'], desc: ['Tes Épées font +50 % à un ennemi qui a perdu plus de la moitié de sa vie.', 'Your Swords deal +50% to an enemy below half health.']},
    muraille: {icon: 'shield', color: '#93c5fd', name: ['Muraille', 'Bulwark'], desc: ['La moitié du Bouclier qu’il te reste est gardée au tour suivant.', 'Half of your leftover Shield carries over to the next turn.']},
    meute: {icon: 'paw', color: '#f0a060', need: 'fam', name: ['Meute', 'Pack'], desc: ['Les faces du dé de ton familier gagnent 1 point.', 'Your familiar’s die faces gain 1 point.']},
    fertile: {icon: 'x', color: '#c084fc', name: ['Vide fertile', 'Fertile Void'], desc: ['Quand tu finis de relancer, chaque face Vide te donne un Bouclier de 1 point.', 'When you finish rerolling, each Blank face gives you a 1-point Shield.']},
    phenix: {icon: 'heart', color: '#fb923c', name: ['Cendre du phénix', 'Phoenix Ash'], desc: ['Une fois par combat, au lieu de tomber, tu reviens avec un quart de ta vie.', 'Once per fight, instead of falling, you come back with a quarter of your health.']},
    colere: {icon: 'sword', color: '#ef4444', name: ['Colère', 'Wrath'], desc: ['Sous la moitié de ta vie, tes Épées et tes Fauchages gagnent 1 point.', 'Below half health, your Swords and Cleaves gain 1 point.']},
    toxine: {icon: 'drop', color: '#b6ec84', name: ['Toxine', 'Toxin'], desc: ['Tes Épées font +30 % à un ennemi empoisonné.', 'Your Swords deal +30% to a poisoned enemy.']},
    medic: {icon: 'heart', color: '#a7f3d0', name: ['Médecin de guerre', 'War Medic'], desc: ['Un Soin donne aussi la moitié de sa valeur en Bouclier.', 'A Heal also grants half its value as Shield.']},
    perce: {icon: 'sword', color: '#e5e7eb', name: ['Perce-garde', 'Guard Piercer'], desc: ['Tes Épées ignorent la Garde des ennemis.', 'Your Swords ignore enemy Guard.']},
    echo: {icon: 'roll', color: '#c4b5fd', name: ['Écho', 'Echo'], desc: ['Le premier dé que tu joues à chaque tour est joué deux fois.', 'The first die you play each turn is played twice.']},
    chasseur: {icon: 'skull', color: '#fde68a', name: ['Tueur de géants', 'Giant Slayer'], desc: ['Tes Épées gagnent 1 point contre les Élites et les Boss.', 'Your Swords gain 1 point against Elites and Bosses.']}
  };
  const REST = {heal: .25, fam: .5, boss: 1};

  const clone = x => JSON.parse(JSON.stringify(x));
  /* Tirage reproductible : l'état porte sa graine. */
  const rnd = s => { s.seed = (s.seed + 0x6D2B79F5) | 0; let t = s.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (s, n) => Math.min(n - 1, Math.floor(rnd(s) * n));
  const draw = (s, list, n) => { const pool = list.slice(), out = []; while (out.length < n && pool.length) out.push(pool.splice(pick(s, pool.length), 1)[0]); return out; };

  /* stats : {maxHp, baseDmg, parry, classKey, familiar: 'damage'|'heal'|'break'|null, famPow} tirés de la fiche du héros */
  function newRun({stats, seed = 1}) {
    const fam = stats.familiar && DICE['fam_' + stats.familiar] ? stats.familiar : null, cls = 'cls_' + (String(stats.classKey || 'g')[0]), clsDie = DICE[cls] ? cls : 'cls_g';
    const unit = {atk: Math.max(1, Math.round(stats.baseDmg / 2)), def: Math.max(1, Math.round(stats.parry / 2)), heal: Math.max(1, Math.round(stats.maxHp * .05))};
    const allies = [{id: 'hero', hp: stats.maxHp, maxHp: stats.maxHp}];
    if (fam) { const m = Math.max(1, Math.round(stats.maxHp * .4 * (stats.famPow || 1))); allies.push({id: 'fam', hp: m, maxHp: m, kind: fam}); }
    const ids = fam ? ['lame', 'lame', 'garde', clsDie, 'fam_' + fam] : ['lame', 'lame', 'garde', clsDie, 'solo'];
    const dice = ids.map(id => ({id, owner: id.startsWith('fam_') ? 'fam' : 'hero', faces: clone(DICE[id].faces)}));
    return {seed: seed | 0, stage: 0, unit, allies, dice, runes: [], over: null, pending: null, stats: {turns: 0, kills: 0}};
  }
  const has = (c, id) => (c.runes || []).includes(id);
  const ally = (c, id) => c.allies.find(a => a.id === id);
  const alive = list => list.filter(x => x.hp > 0);
  const face = d => d.faces[d.side];
  /* Points d'une face, bonus des Runes compris (d : le dé qui la porte, pour la Meute) */
  function points(c, f, d) {
    if (f.k === 'blank') return 0;
    let v = f.v;
    if (f.k === 'atk' && has(c, 'tranchant')) v++;
    if (f.k === 'def' && has(c, 'rempart')) v++;
    if (f.k === 'heal' && has(c, 'herboriste')) v++;
    if (f.k === 'all' && has(c, 'faux')) v++;
    if (f.k === 'psn' && has(c, 'fiole')) v++;
    if (d && d.owner === 'fam' && has(c, 'meute')) v++;
    if ((f.k === 'atk' || f.k === 'all') && has(c, 'colere') && c.allies) { const h = ally(c, 'hero'); if (h && h.hp < h.maxHp / 2) v++; }
    return v;
  }
  const amount = (c, f, d) => points(c, f, d) * (f.k === 'def' ? c.unit.def : f.k === 'heal' ? c.unit.heal : c.unit.atk);

  function waveFor(run) {
    const plan = PLAN[run.stage % PLAN.length], used = [];
    const one = pool => { const left = pool.filter(id => !used.includes(id)), from = left.length ? left : pool, id = from[pick(run, from.length)]; used.push(id); return id; };
    return plan.w.split('').map(ch => ch === 'm' ? POOL.mob[pick(run, POOL.mob.length)] : ch === 'e' ? one(POOL.elite) : ch === 'B' ? one(POOL.mid) : one(POOL.end));
  }
  function intentFor(c, foe) {
    const def = FOES[foe.id], p = def.pat[(c.turn - 1 + foe.off) % def.pat.length], fam = ally(c, 'fam');
    const up = scaleAt(c.stage).dmg, sc = up * TUNE.dmg * (foe.pow || 1);
    const target = p.both ? 'both' : fam && fam.hp > 0 && rnd(c) < TUNE.famAim ? 'fam' : 'hero';
    return {dmg: p.d ? Math.max(1, Math.round(p.d * c.heroMax * sc)) : 0, hits: p.h || 1, guard: p.g ? p.g * c.unit.atk : 0, wait: !!p.wait, target,
      psn: p.psn ? Math.max(1, Math.round(p.psn * c.heroMax * up)) : 0, steal: !!p.steal, heal: p.heal || 0, buff: p.buff || 0, stone: p.stone || 0, chill: p.chill || 0};
  }
  function rollAll(c) { c.dice.forEach(d => { const o = ally(c, d.owner); d.used = false; d.lock = false; d.stone = false; d.out = !(o && o.hp > 0); d.side = pick(c, 6); }); }
  function startTurn(c, ev) {
    const hero = ally(c, 'hero'), keep = has(c, 'muraille') ? Math.floor((hero.shield || 0) / 2) : 0;
    c.allies.forEach(a => { a.shield = 0; });
    hero.shield = keep + (has(c, 'garde') ? c.unit.def : 0);
    alive(c.foes).forEach(f => { f.intent = intentFor(c, f); f.guard = f.intent.guard; });
    c.phase = 'roll'; c.first = {atk: false, use: false};
    c.rolls = Math.max(0, ROLLS + (has(c, 'sablier') ? 1 : 0) + (c.turn === 1 && has(c, 'elan') ? 2 : 0) - (c.chill || 0)); c.rollsMax = c.rolls; c.chill = 0;
    rollAll(c);
    /* Pétrification annoncée au tour d'avant : n dés au hasard ne peuvent être ni relancés ni joués */
    if (c.stoneNext > 0) { const live = c.dice.map((d, k) => d.out ? -1 : k).filter(k => k >= 0); draw(c, live, c.stoneNext).forEach(k => { c.dice[k].stone = true; }); if (ev) ev.push({t: 'stone', n: c.stoneNext}); }
    c.stoneNext = 0;
  }
  function startFight(run) {
    const r = {seed: run.seed, stage: run.stage}, ids = waveFor(r), plan = PLAN[run.stage % PLAN.length], sc = scaleAt(run.stage);
    const c = {seed: r.seed, stage: run.stage, boss: !!plan.boss, turn: 1, unit: run.unit, heroMax: run.allies[0].maxHp, over: null, runes: run.runes.slice(), kills: 0, phenix: false, chill: 0, stoneNext: 0,
      allies: run.allies.map(a => ({...a, shield: 0, psn: 0, psnT: 0})), dice: clone(run.dice),
      foes: ids.map((id, n) => ({id, tier: FOES[id].tier, n, off: n, hp: Math.max(1, Math.round(FOES[id].hp * run.unit.atk * sc.hp * TUNE.hp * (plan.small ? TUNE.small : 1))), guard: 0, psn: 0, pow: 1}))};
    c.foes.forEach(f => { f.maxHp = f.hp; });
    startTurn(c, null);
    return c;
  }
  /* Ce qu'un dé peut viser en ce moment : liste de cibles ('f0', 'f1'… ou 'hero', 'fam'), [] s'il ne se joue pas, ['*'] s'il se joue sans cible */
  function targets(c, k) {
    const d = c.dice[k]; if (!d || d.used || d.out || d.stone || c.over || c.phase !== 'use') return [];
    const t = KINDS[face(d).k].target;
    if (t === 'foe') return alive(c.foes).map(f => 'f' + f.n);
    if (t === 'ally') return alive(c.allies).map(a => a.id);
    return t === 'none' ? ['*'] : [];
  }
  function hurtFoe(c, ev, f, dmg, why, pierce) {
    if (f.hp <= 0) return;
    const blocked = pierce ? 0 : Math.min(f.guard || 0, dmg), loss = Math.min(f.hp, dmg - blocked);
    f.guard = (f.guard || 0) - blocked; f.hp -= loss;
    ev.push({t: 'foeHurt', n: f.n, loss, blocked, why, hp: f.hp});
    if (f.hp <= 0) { c.kills++; ev.push({t: 'foeDie', n: f.n});
      if (has(c, 'vampire')) { const h = ally(c, 'hero'), got = Math.min(h.maxHp - h.hp, 2 * c.unit.heal); if (h.hp > 0 && got > 0) { h.hp += got; ev.push({t: 'heal', id: 'hero', got, hp: h.hp, rune: 'vampire'}); } } }
  }
  function hurtAlly(c, ev, a, dmg, from, raw) {
    const blocked = raw ? 0 : Math.min(a.shield || 0, dmg), loss = Math.min(a.hp, dmg - blocked);
    a.shield = (a.shield || 0) - blocked; a.hp -= loss;
    ev.push({t: 'allyHurt', id: a.id, loss, blocked, from, hp: a.hp, psn: !!raw});
    if (a.hp <= 0 && a.id === 'hero' && has(c, 'phenix') && !c.phenix) { c.phenix = true; a.hp = Math.max(1, Math.round(a.maxHp * .25)); ev.push({t: 'phenix', hp: a.hp}); }
    if (a.hp <= 0) ev.push({t: a.id === 'hero' ? 'heroDie' : 'famKo'});
    return loss;
  }
  function checkEnd(c, ev) {
    if (c.over) return;
    if (ally(c, 'hero').hp <= 0) { c.over = 'lose'; ev.push({t: 'lose'}); }
    else if (!alive(c.foes).length) { c.over = 'win'; ev.push({t: 'win'}); }
  }
  const aims = (c, it) => { const fam = ally(c, 'fam'), up = fam && fam.hp > 0; return it.target === 'both' ? (up ? ['hero', 'fam'] : ['hero']) : [it.target === 'fam' && up ? 'fam' : 'hero']; };
  /* Prévision : ce que chaque allié va perdre à la fin du tour, Boucliers posés déduits (le poison passe à travers) */
  function incoming(c) {
    const out = {}; c.allies.forEach(a => { out[a.id] = {raw: 0, psn: a.hp > 0 && a.psnT > 0 ? a.psn : 0, loss: 0}; });
    alive(c.foes).forEach(f => { const it = f.intent; if (!it || !it.dmg) return; aims(c, it).forEach(id => { out[id].raw += it.dmg * it.hits; }); });
    c.allies.forEach(a => { const o = out[a.id]; o.loss = a.hp > 0 ? Math.min(a.hp, Math.max(0, o.raw - (a.shield || 0)) + o.psn) : 0; o.dead = a.hp > 0 && o.loss >= a.hp && !(a.id === 'hero' && has(c, 'phenix') && !c.phenix); });
    return out;
  }
  function enemyTurn(c, ev) {
    alive(c.foes).forEach(f => { if (f.psn > 0 && !c.over) hurtFoe(c, ev, f, f.psn, 'psn', true); });
    checkEnd(c, ev);
    if (!c.over) alive(c.allies).forEach(a => { if (a.psnT > 0 && a.psn > 0) { hurtAlly(c, ev, a, a.psn, -1, true); a.psnT--; if (a.psnT <= 0) a.psn = 0; } });
    checkEnd(c, ev);
    for (const f of c.foes) { if (c.over) break; if (f.hp <= 0) continue; const it = f.intent; if (!it) continue;
      let dealt = 0;
      if (it.dmg) { const who = aims(c, it); ev.push({t: 'foeAct', n: f.n, target: it.target});
        for (let h = 0; h < it.hits && !c.over && f.hp > 0; h++) { who.forEach(id => { const a = ally(c, id); if (a && a.hp > 0) { dealt += hurtAlly(c, ev, a, it.dmg, f.n); if (has(c, 'epines')) hurtFoe(c, ev, f, c.unit.atk, 'thorn', true); } }); checkEnd(c, ev); }
        if (it.psn && !c.over) who.forEach(id => { const a = ally(c, id); if (a && a.hp > 0) { a.psn = Math.max(a.psn || 0, it.psn); a.psnT = TUNE.psnTurns; ev.push({t: 'allyPsn', id, n: a.psn}); } }); }
      if (c.over || f.hp <= 0) continue;
      if (it.steal && dealt > 0) { const got = Math.min(f.maxHp - f.hp, dealt); if (got > 0) { f.hp += got; ev.push({t: 'foeHeal', n: f.n, got, hp: f.hp}); } }
      if (it.heal) { const x = alive(c.foes).slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0], got = Math.min(x.maxHp - x.hp, Math.round(x.maxHp * it.heal)); if (got > 0) { x.hp += got; ev.push({t: 'foeHeal', n: x.n, got, hp: x.hp, by: f.n}); } }
      if (it.buff) { f.pow = (f.pow || 1) + it.buff; ev.push({t: 'foeBuff', n: f.n, pow: f.pow}); }
      if (it.stone) c.stoneNext = (c.stoneNext || 0) + it.stone;
      if (it.chill) c.chill = (c.chill || 0) + it.chill;
    }
  }
  function toUse(c, ev) {
    c.phase = 'use'; c.dice.forEach(d => { d.lock = false; });
    if (has(c, 'fertile')) { const n = c.dice.filter(d => !d.out && !d.stone && face(d).k === 'blank').length; if (n > 0) { const h = ally(c, 'hero'); h.shield = (h.shield || 0) + n * c.unit.def; ev.push({t: 'shield', id: 'hero', total: h.shield, rune: 'fertile'}); } }
  }
  /* Applique l'effet d'un dé joué (appelé deux fois avec la Rune Écho) */
  function apply(c, ev, d, f, to, n) {
    if (f.k === 'atk') { const x = c.foes[+to.slice(1)]; if (!x || x.hp <= 0) return; let dmg = n;
      if (has(c, 'chasseur') && x.tier !== 'mob') dmg += c.unit.atk;
      if (has(c, 'premier') && !c.first.atk) dmg *= 2;
      if (has(c, 'bourreau') && x.hp < x.maxHp / 2) dmg = Math.round(dmg * 1.5);
      if (has(c, 'toxine') && x.psn > 0) dmg = Math.round(dmg * 1.3);
      c.first.atk = true; hurtFoe(c, ev, x, dmg, 'atk', has(c, 'perce')); }
    else if (f.k === 'all') alive(c.foes).forEach(x => hurtFoe(c, ev, x, n, 'all'));
    else if (f.k === 'psn') { const x = c.foes[+to.slice(1)]; if (!x || x.hp <= 0) return; x.psn += n; ev.push({t: 'psn', n: x.n, total: x.psn}); }
    else if (f.k === 'def') { const a = ally(c, to); a.shield = (a.shield || 0) + n; ev.push({t: 'shield', id: to, total: a.shield}); }
    else if (f.k === 'heal') { const a = ally(c, to), got = Math.min(a.maxHp - a.hp, n); a.hp += got; ev.push({t: 'heal', id: to, got, hp: a.hp}); if (has(c, 'medic')) { a.shield = (a.shield || 0) + Math.round(n / 2); ev.push({t: 'shield', id: to, total: a.shield, rune: 'medic'}); } }
  }
  function act(state, action) {
    const refuse = why => ({state, events: [], error: why});
    if (state.over) return refuse('over');
    const c = clone(state), ev = [], type = action && action.type;
    if (type === 'lock') { const d = c.dice[action.k]; if (c.phase !== 'roll' || !d || d.out || d.stone) return refuse('lock'); d.lock = !d.lock; return {state: c, events: [{t: 'lock', k: action.k, on: d.lock}]}; }
    if (type === 'roll') {
      if (c.phase !== 'roll' || c.rolls < 1) return refuse('rolls');
      const which = c.dice.map((d, k) => !d.lock && !d.out && !d.stone ? k : -1).filter(k => k >= 0); if (!which.length) return refuse('none');
      which.forEach(k => { c.dice[k].side = pick(c, 6); }); c.rolls--;
      ev.push({t: 'roll', which, left: c.rolls});
      return {state: c, events: ev};
    }
    if (type === 'done') { if (c.phase !== 'roll') return refuse('phase'); ev.push({t: 'done'}); toUse(c, ev); return {state: c, events: ev}; }
    if (type === 'use') {
      const k = action.k, d = c.dice[k], can = targets(c, k); if (!can.length) return refuse('die');
      const f = face(d), n = amount(c, f, d), to = can[0] === '*' ? '*' : action.to; if (!can.includes(to)) return refuse('target');
      d.used = true; ev.push({t: 'use', k, to, kind: f.k, n});
      const twice = has(c, 'echo') && !c.first.use; c.first.use = true;
      apply(c, ev, d, f, to, n);
      if (twice && alive(c.foes).length) { ev.push({t: 'echo', k}); apply(c, ev, d, f, to, n); }
      checkEnd(c, ev);
      return {state: c, events: ev};
    }
    if (type === 'end') {
      if (c.phase === 'roll') toUse(c, ev);
      ev.push({t: 'end'}); enemyTurn(c, ev);
      if (!c.over) { c.turn++; startTurn(c, ev); ev.push({t: 'turn', turn: c.turn}); }
      return {state: c, events: ev};
    }
    return refuse('type');
  }
  /* Runes proposables : pas celles qu'on a, pas celles qui demandent un familier absent */
  const runePool = run => Object.keys(RUNES).filter(id => !run.runes.includes(id) && !(RUNES[id].need === 'fam' && !run.allies.some(a => a.id === 'fam')));
  /* Fin d'un combat : vie reportée, repos, puis récompense. Combats 1, 3, 5… : une Rune ; 2, 4, 6… : une face. */
  function finish(run, c) {
    const next = clone(run); next.seed = c.seed;
    next.allies = c.allies.map(a => ({id: a.id, hp: a.hp, maxHp: a.maxHp, ...(a.kind ? {kind: a.kind} : {})}));
    next.stats.turns += c.turn; next.stats.kills += c.kills || 0;
    if (c.over !== 'win') { next.over = 'lose'; return next; }
    next.stage = run.stage + 1;
    /* 10e combat gagné : la run est gagnée. Le joueur peut continuer en Mode infini (endless). */
    if (next.stage === STAGES && !run.endless) { next.over = 'win'; return next; }
    return reward(next, run.stage, c.boss);
  }
  function reward(next, stage, boss) {
    const k = boss ? REST.boss : REST.heal;
    next.allies.forEach(a => { if (a.hp <= 0) a.hp = Math.max(1, Math.round(a.maxHp * Math.max(REST.fam, k))); else a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * k)); });
    if (stage % 2 === 0) { const offer = draw(next, runePool(next), 3); next.pending = offer.length ? {type: 'rune', offer} : {type: 'face', offer: draw(next, FORGE, 3)}; }
    else next.pending = {type: 'face', offer: draw(next, stage >= STAGES ? FORGE_LATE : stage >= 5 ? FORGE.concat(FORGE_LATE) : FORGE, 3)};
    return next;
  }
  /* Run gagnée : on continue en Mode infini. Toute la vie revient et la récompense du Boss final est donnée. */
  function goEndless(run) {
    if (run.over !== 'win' || run.endless) return run;
    const next = clone(run); next.over = null; next.endless = true;
    return reward(next, STAGES - 1, true);
  }
  /* Prend la Rune proposée (ou passe : k < 0) */
  function takeRune(run, k) {
    if (!run.pending || run.pending.type !== 'rune') return run;
    const next = clone(run); if (k >= 0 && next.pending.offer[k]) next.runes.push(next.pending.offer[k]);
    next.pending = null; return next;
  }
  /* Pose la face choisie (ou passe : pickK < 0) */
  function forge(run, pickK, die, side) {
    if (!run.pending || run.pending.type !== 'face') return run;
    const next = clone(run);
    if (pickK >= 0) { const f = next.pending.offer[pickK], d = next.dice[die]; if (!f || !d || !d.faces[side]) return run; d.faces[side] = {k: f.k, v: f.v}; }
    next.pending = null;
    return next;
  }
  /* Joueur simulé (équilibrage) : garde ce qui n'est pas vide, protège qui va mourir ou perdre le plus, achève ce qui peut l'être. */
  function botTurn(c0) {
    let c = c0; const go = a => { const o = act(c, a); if (!o.error) c = o.state; return o; };
    while (c.phase === 'roll' && c.rolls > 0) {
      c.dice.forEach((d, k) => { if (d.out || d.stone) return; const f = face(d), keep = f.k !== 'blank' && !(f.v === 1 && c.rolls >= 2 && d.faces.some(x => x.k === f.k && x.v > 1)); if (d.lock !== keep) go({type: 'lock', k}); });
      if (c.dice.every(d => d.lock || d.out || d.stone)) break;
      go({type: 'roll'});
    }
    go({type: 'done'});
    for (const kind of ['def', 'heal', 'all', 'psn', 'atk']) c.dice.forEach((d, k) => { if (c.over || d.used || d.out || d.stone || face(d).k !== kind) return;
      if (kind === 'def') { const inc = incoming(c), ids = alive(c.allies).map(a => a.id).sort((a, b) => (inc[b].dead - inc[a].dead) || (b === 'hero') - (a === 'hero') || inc[b].loss - inc[a].loss); go({type: 'use', k, to: ids.find(id => inc[id].loss > 0) || 'hero'}); }
      else if (kind === 'heal') go({type: 'use', k, to: alive(c.allies).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0].id});
      else if (kind === 'all') go({type: 'use', k});
      else { const n = amount(c, face(d), d), foes = alive(c.foes); if (!foes.length) return;
        const threat = f => (f.intent.dmg * f.intent.hits) + (f.intent.heal ? 1e3 : 0) + (f.intent.buff ? 500 : 0), kill = foes.filter(f => f.hp + (f.guard || 0) <= n).sort((a, b) => threat(b) - threat(a))[0];
        const to = kind === 'psn' ? foes.slice().sort((a, b) => b.hp - a.hp)[0] : kill || foes.slice().sort((a, b) => (a.guard || 0) - (b.guard || 0) || a.hp - b.hp)[0];
        go({type: 'use', k, to: 'f' + to.n}); } });
    if (!c.over) go({type: 'end'});
    return c;
  }
  function botRun(stats, seed) {
    let run = newRun({stats, seed}); const turns = [];
    while (!run.over) {
      let c = startFight(run), guard = 0;
      while (!c.over && guard++ < 80) c = botTurn(c);
      if (!c.over) c.over = 'lose';
      turns.push(c.turn); run = finish(run, c);
      if (run.pending && run.pending.type === 'rune') run = takeRune(run, pick(run, run.pending.offer.length));
      else if (run.pending) { /* une face : à la place d'une face vide, sinon de la plus faible du même genre */
        const f = run.pending.offer[0]; let best = null;
        run.dice.forEach((d, k) => d.faces.forEach((x, s) => { const score = x.k === 'blank' ? 100 + d.faces.filter(y => y.k === 'blank').length : x.k === f.k && x.v < f.v ? 10 - x.v : -1; if (score >= 0 && (!best || score > best.score)) best = {k, s, score}; }));
        run = best ? forge(run, 0, best.k, best.s) : forge(run, -1); }
    }
    return {win: run.over === 'win', stage: run.stage, turns, hp: run.allies[0].hp, runes: run.runes};
  }
  const api = {TUNE, ROLLS, STAGES, KINDS, DICE, FOES, POOL, PLAN, RUNES, FORGE, FORGE_LATE, REST, scaleAt, newRun, startFight, waveFor, act, targets, incoming, points, amount, face, finish, forge, takeRune, runePool, goEndless, loopOf, botTurn, botRun, alive, has};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ArenaEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
