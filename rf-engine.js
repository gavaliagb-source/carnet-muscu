/* Le Puits des Runes (12.210.0, mode test) : le Donjon refait depuis zéro, sur le modèle de Balatro.
   Règles pures : rien ne lit S ni le DOM. Chargé avant le script principal (aussi require en Node pour les tests et le joueur simulé).
   Un tour : 5 dés lancés, 2 Relances (les dés choisis restent), puis les dés choisis sont joués dans l'ordre où on les a touchés.
   Chaque face donne des points (bleu) ou du multi (rouge) ; les Runes (5 places) ajoutent, multiplient, font grandir ou rejouer.
   Dégâts du tour = points × multi. L'ennemi frappe quand son compte à rebours tombe à 0 ; le Bouclier tient jusqu'au coup. */
'use strict';
const RF = (() => {
  const rng = seed => { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  const R = run => { const r = rng(run.seed + run.n * 7919); run.n++; return r(); };
  const pick = (run, L) => L[Math.floor(R(run) * L.length)];
  const r1 = x => Math.round(x * 100) / 100;

  /* Faces : sorte k, valeur v, gravure ed (or = +3 Or jouée, cri = ×1,5 multi jouée, aci = ×1,5 multi gardée) */
  const KINDS = {
    atk: {n: ['Épée', 'Sword'], col: '#60a5fa'}, mul: {n: ['Multi', 'Mult'], col: '#f87171'}, def: {n: ['Bouclier', 'Shield'], col: '#94a3b8'},
    heal: {n: ['Soin', 'Heal'], col: '#4ade80'}, gold: {n: ['Or', 'Gold'], col: '#facc15'}, blank: {n: ['Vide', 'Blank'], col: '#52525b'}, xm: {n: ['×Multi', '×Mult'], col: '#fb7185'}
  };
  const ED = {or: {n: ['Dorée', 'Gilded'], d: ['+3 Or quand elle est jouée', '+3 Gold when played']}, cri: {n: ['Cristal', 'Crystal'], d: ['×1,5 multi quand elle est jouée', '×1.5 mult when played']}, aci: {n: ['Acier', 'Steel'], d: ['×1,5 multi si le dé est gardé sans être joué', '×1.5 mult if the die is kept but not played']}};
  const F = (k, v, ed) => ed ? {k, v, ed} : {k, v};
  const DIE0 = {
    lame: () => [F('atk', 6), F('atk', 5), F('atk', 5), F('atk', 4), F('mul', 2), F('blank', 0)],
    multi: () => [F('mul', 3), F('mul', 2), F('mul', 2), F('atk', 3), F('gold', 1), F('blank', 0)],
    garde: () => [F('def', 8), F('def', 6), F('atk', 4), F('heal', 6), F('mul', 1), F('blank', 0)],
    heros: () => [F('atk', 6), F('atk', 5), F('mul', 2), F('def', 6), F('heal', 5), F('blank', 0)]
  };
  /* Classe : un pouvoir toujours actif (la classe du héros dans l'appli) */
  const CLASSES = {
    g: {n: ['Guerrier', 'Warrior'], d: ['Tes Épées font +2 points.', 'Your Swords score +2.']},
    r: {n: ['Rôdeur', 'Ranger'], d: ['+1 Relance à chaque tour.', '+1 Reroll every turn.']},
    m: {n: ['Moine', 'Monk'], d: ['Ton multi commence à 3 au lieu de 1.', 'Your mult starts at 3 instead of 1.']},
    s: {n: ['Soigneur', 'Healer'], d: ['Tu regagnes 4 PV à chaque tour joué.', 'You regain 4 HP every turn played.']},
    gm: {n: ['Templier', 'Templar'], d: ['Tes Boucliers bloquent +4.', 'Your Shields block +4.']},
    gs: {n: ['Paladin', 'Paladin'], d: ['+12 PV après chaque combat gagné.', '+12 HP after each fight won.']},
    gr: {n: ['Lame du Col', 'Blade of the Pass'], d: ['+1 multi par Épée jouée.', '+1 mult per Sword played.']},
    mr: {n: ['Ombre', 'Shadow'], d: ['+2 Or après chaque combat gagné.', '+2 Gold after each fight won.']},
    rs: {n: ['Druide', 'Druid'], d: ['Tes Vides donnent +3 multi.', 'Your Blanks give +3 mult.']},
    ms: {n: ['Sage', 'Sage'], d: ['Une 6e place de Rune.', 'A 6th Rune slot.']}
  };

  /* Runes (jokers). r = rareté (c commune, u peu commune, r rare, l légendaire), p = prix.
     face(x, f) : après chaque face jouée ; end(x) : à la fin du calcul ; held(x, f) : par dé gardé. Renvoient {ch, mu, xm, bl, he, go} (ce qui s'ajoute).
     kill / hit / turn / win : moments de la run, pour les Runes qui grandissent (compteur run.rv[id]). */
  const RUNES = {
    fureur: {r: 'c', p: 4, n: ['Fureur', 'Fury'], d: () => ['+4 multi.', '+4 mult.'], end: () => ({mu: 4})},
    lames: {r: 'c', p: 5, n: ['Lames sœurs', 'Sister blades'], d: () => ['+2 multi pour chaque Épée jouée.', '+2 mult for each Sword played.'], face: (x, f) => f.k === 'atk' ? {mu: 2} : null},
    braise: {r: 'c', p: 4, n: ['Bouclier de braise', 'Ember shield'], d: () => ['Chaque Bouclier joué donne aussi +8 points.', 'Each Shield played also gives +8 chips.'], face: (x, f) => f.k === 'def' ? {ch: 8} : null},
    vide: {r: 'c', p: 5, n: ['Vide fertile', 'Fertile void'], d: () => ['+5 multi pour chaque Vide joué.', '+5 mult for each Blank played.'], face: (x, f) => f.k === 'blank' ? {mu: 5} : null},
    petite: {r: 'c', p: 5, n: ['Petite main', 'Small hand'], d: () => ['+10 multi si tu joues 3 dés ou moins.', '+10 mult if you play 3 dice or fewer.'], end: x => x.played.length <= 3 ? {mu: 10} : null},
    avare: {r: 'c', p: 5, n: ['Avare', 'Miser'], d: () => ['+1 multi pour chaque 4 Or que tu as.', '+1 mult for every 4 Gold you have.'], end: x => { const n = Math.floor(x.run.gold / 4); return n ? {mu: n} : null; }},
    paire: {r: 'c', p: 5, n: ['Paire', 'Pair'], d: () => ['+8 multi si deux dés joués montrent la même face.', '+8 mult if two played dice show the same face.'], end: x => { const s = x.played.map(f => f.k + f.v); return s.some((a, i) => s.indexOf(a) !== i) ? {mu: 8} : null; }},
    rage: {r: 'c', p: 4, n: ['Rage', 'Rage'], d: () => ['+1 multi pour chaque 8 PV perdus.', '+1 mult for every 8 HP lost.'], end: x => { const n = Math.floor((x.run.hpMax - x.run.hp) / 8); return n ? {mu: n} : null; }},
    ornoir: {r: 'c', p: 4, n: ['Or noir', 'Black gold'], d: () => ['Les faces Or donnent aussi +4 multi.', 'Gold faces also give +4 mult.'], face: (x, f) => f.k === 'gold' ? {mu: 4} : null},
    premier: {r: 'c', p: 4, n: ['Premier sang', 'First blood'], d: () => ['Le premier dé joué donne +20 points.', 'The first die played gives +20 chips.'], face: (x, f, i) => i === 0 && !x.re ? {ch: 20} : null},
    echo: {r: 'u', p: 6, n: ['Écho', 'Echo'], d: () => ['Le premier dé joué compte deux fois.', 'The first die played counts twice.'], re: (x, f, i) => i === 0 ? 1 : 0},
    jumelles: {r: 'u', p: 7, n: ['Jumelles', 'Twins'], d: () => ['Les faces Multi comptent deux fois.', 'Mult faces count twice.'], re: (x, f) => f.k === 'mul' ? 1 : 0},
    crane: {r: 'u', p: 6, n: ['Collier de crânes', 'Skull necklace'], d: x => [`+1 multi par ennemi vaincu (${x ? x.rv.crane || 0 : 0}).`, `+1 mult per enemy slain (${x ? x.rv.crane || 0 : 0}).`], end: x => x.run.rv.crane ? {mu: x.run.rv.crane} : null, kill: run => { run.rv.crane = (run.rv.crane || 0) + 1; }},
    sablier: {r: 'u', p: 6, n: ['Sablier', 'Hourglass'], d: x => [`Gagne +2 multi pour toujours à chaque tour sans Relance (${x ? x.rv.sablier || 0 : 0}).`, `Gains +2 mult for good each turn with no reroll (${x ? x.rv.sablier || 0 : 0}).`], end: x => x.run.rv.sablier ? {mu: x.run.rv.sablier} : null, turn: (run, c) => { if (!c.rerolled) run.rv.sablier = (run.rv.sablier || 0) + 2; }},
    ver: {r: 'u', p: 6, n: ['Ver de sang', 'Blood worm'], d: x => [`Gagne +3 points pour toujours à chaque Épée jouée (${x ? x.rv.ver || 0 : 0}).`, `Gains +3 chips for good with each Sword played (${x ? x.rv.ver || 0 : 0}).`], end: x => { const v = x.run.rv.ver || 0; x.run.rv.ver = v + 3 * x.played.filter(f => f.k === 'atk').length; return v ? {ch: v} : null; }},
    brelan: {r: 'u', p: 7, n: ['Brelan', 'Three of a kind'], d: () => ['×2 multi si 3 dés joués ou plus sont de la même sorte.', '×2 mult if 3 or more played dice are the same kind.'], end: x => { const c = {}; x.played.forEach(f => c[f.k] = (c[f.k] || 0) + 1); return Math.max(0, ...Object.values(c)) >= 3 ? {xm: 2} : null; }},
    ecaille: {r: 'u', p: 5, n: ['Écailles', 'Scales'], d: () => ['Tes Boucliers bloquent le double.', 'Your Shields block double.'], face: (x, f) => f.k === 'def' ? {bl: x.val(f)} : null},
    vampire: {r: 'u', p: 7, n: ['Vampire', 'Vampire'], d: () => ['Soigne 10 % des dégâts infligés (15 PV au plus).', 'Heals 10% of damage dealt (15 HP at most).'], after: (x, dmg) => ({he: Math.min(15, Math.floor(dmg * .1))})},
    bourse: {r: 'u', p: 6, n: ['Bourse', 'Purse'], d: () => ['+3 Or après chaque combat gagné.', '+3 Gold after each fight won.'], win: run => { run.gold += 3; }},
    contre: {r: 'u', p: 6, n: ['Contre', 'Riposte'], d: () => ['Quand l’ennemi frappe, il prend ton Bouclier × 4 en dégâts.', 'When the enemy strikes, it takes your Shield × 4 as damage.']},
    couronne: {r: 'r', p: 8, n: ['Couronne', 'Crown'], d: () => ['×2 multi si tu joues les 5 dés.', '×2 mult if you play all 5 dice.'], end: x => x.played.length >= 5 ? {xm: 2} : null},
    pur: {r: 'r', p: 8, n: ['Lame pure', 'Pure blade'], d: () => ['×2,5 multi si tous les dés joués sont des Épées.', '×2.5 mult if every played die is a Sword.'], end: x => x.played.length && x.played.every(f => f.k === 'atk') ? {xm: 2.5} : null},
    rituel: {r: 'r', p: 8, n: ['Rituel', 'Ritual'], d: () => ['×1,5 multi pour chaque Vide joué.', '×1.5 mult for each Blank played.'], face: (x, f) => f.k === 'blank' ? {xm: 1.5} : null},
    phenix: {r: 'r', p: 9, n: ['Phénix', 'Phoenix'], d: x => [`Gagne ×0,2 multi pour toujours chaque fois que tu prends un coup (×${r1(1 + (x ? x.rv.phenix || 0 : 0))}).`, `Gains ×0.2 mult for good each time you take a hit (×${r1(1 + (x ? x.rv.phenix || 0 : 0))}).`], end: x => x.run.rv.phenix ? {xm: 1 + x.run.rv.phenix} : null, hit: run => { run.rv.phenix = r1((run.rv.phenix || 0) + .2); }},
    berserk: {r: 'r', p: 8, n: ['Berserk', 'Berserk'], d: () => ['×3 multi si ta vie est sous 35 %.', '×3 mult if your health is below 35%.'], end: x => x.run.hp < x.run.hpMax * .35 ? {xm: 3} : null},
    chaine: {r: 'r', p: 9, n: ['Chaîne', 'Chain'], d: () => ['×1,25 multi pour chaque dé joué de la même sorte que le dé d’avant.', '×1.25 mult for each played die of the same kind as the one before.'], face: (x, f, i) => i > 0 && !x.re && x.played[i - 1] && x.played[i - 1].k === f.k ? {xm: 1.25} : null},
    avidite: {r: 'r', p: 9, n: ['Avidité', 'Greed'], d: () => ['×1 multi, +0,1 pour chaque 2 Or que tu as.', '×1 mult, +0.1 for every 2 Gold you have.'], end: x => x.run.gold >= 2 ? {xm: r1(1 + Math.floor(x.run.gold / 2) * .1)} : null},
    hydre: {r: 'l', p: 14, n: ['Hydre', 'Hydra'], d: x => [`Gagne ×0,25 multi pour toujours à chaque ennemi vaincu (×${r1(1 + (x ? x.rv.hydre || 0 : 0))}).`, `Gains ×0.25 mult for good with each enemy slain (×${r1(1 + (x ? x.rv.hydre || 0 : 0))}).`], end: x => x.run.rv.hydre ? {xm: 1 + x.run.rv.hydre} : null, kill: run => { run.rv.hydre = r1((run.rv.hydre || 0) + .25); }},
    miroir: {r: 'l', p: 14, n: ['Miroir', 'Mirror'], d: () => ['Copie la Rune juste à sa droite.', 'Copies the Rune just to its right.']},
    neant: {r: 'l', p: 13, n: ['Le Néant', 'The Void'], d: () => ['Chaque Vide joué : ×2 multi.', 'Each Blank played: ×2 mult.'], face: (x, f) => f.k === 'blank' ? {xm: 2} : null},
    eternel: {r: 'l', p: 13, n: ['Sablier éternel', 'Eternal hourglass'], d: () => ['+2 Relances à chaque tour.', '+2 Rerolls every turn.']},
    roi: {r: 'l', p: 14, n: ['Roi sans couronne', 'Uncrowned king'], d: () => ['Chaque dé gardé sans être joué : ×1,4 multi.', 'Each die kept but not played: ×1.4 mult.'], held: () => ({xm: 1.4})}
  };
  const RAR = {c: {n: ['Commune', 'Common'], w: 60, col: '#a1a1aa'}, u: {n: ['Peu commune', 'Uncommon'], w: 28, col: '#4ade80'}, r: {n: ['Rare', 'Rare'], w: 10, col: '#60a5fa'}, l: {n: ['Légendaire', 'Legendary'], w: 2, col: '#f59e0b'}};

  /* Objets de la boutique : gravures (une face), grimoires (niveau d'une sorte), potion */
  const ITEMS = {
    aff: {p: 3, n: ['Affûtage', 'Whetstone'], d: ['Une face Épée gagne +5 points.', 'A Sword face gains +5 chips.'], face: f => f.k === 'atk', go: f => { f.v += 5; }},
    grm: {p: 4, n: ['Gravure de multi', 'Mult engraving'], d: ['Une face devient Multi +3.', 'A face becomes Mult +3.'], face: () => true, go: f => { f.k = 'mul'; f.v = 3; }},
    dor: {p: 4, n: ['Dorure', 'Gilding'], d: ['Une face devient Dorée : +3 Or quand elle est jouée.', 'A face becomes Gilded: +3 Gold when played.'], face: f => f.ed !== 'or', go: f => { f.ed = 'or'; }},
    cri: {p: 5, n: ['Cristal', 'Crystal'], d: ['Une face devient Cristal : ×1,5 multi quand elle est jouée.', 'A face becomes Crystal: ×1.5 mult when played.'], face: f => f.ed !== 'cri', go: f => { f.ed = 'cri'; }},
    aci: {p: 5, n: ['Acier', 'Steel'], d: ['Une face devient Acier : ×1,5 multi si le dé est gardé sans être joué.', 'A face becomes Steel: ×1.5 mult if the die is kept but not played.'], face: f => f.ed !== 'aci', go: f => { f.ed = 'aci'; }},
    vid: {p: 2, n: ['Effacement', 'Erasure'], d: ['Une face devient Vide (pour les Runes de Vide).', 'A face becomes Blank (for Blank Runes).'], face: f => f.k !== 'blank', go: f => { f.k = 'blank'; f.v = 0; }},
    lvA: {p: 4, n: ['Grimoire de l’Épée', 'Sword grimoire'], d: ['Toutes tes Épées : +3 points (niveau +1).', 'All your Swords: +3 chips (level +1).'], lv: 'atk'},
    lvM: {p: 5, n: ['Grimoire du Multi', 'Mult grimoire'], d: ['Toutes tes faces Multi : +1 (niveau +1).', 'All your Mult faces: +1 (level +1).'], lv: 'mul'},
    lvD: {p: 3, n: ['Grimoire du Bouclier', 'Shield grimoire'], d: ['Tous tes Boucliers : +4 (niveau +1).', 'All your Shields: +4 (level +1).'], lv: 'def'},
    pot: {p: 4, n: ['Potion', 'Potion'], d: ['Rends 35 PV.', 'Restore 35 HP.'], pot: 35}
  };
  const LV = {atk: 3, mul: 1, def: 4, heal: 4};

  /* Boss : chacun change une règle */
  const MODS = {
    muet: {n: ['Le Muet', 'The Mute'], d: ['Les faces Multi ne comptent pas.', 'Mult faces don’t count.']},
    chaine: {n: ['La Chaîne', 'The Chain'], d: ['Une seule Relance par tour.', 'Only one Reroll per turn.']},
    colosse: {n: ['Le Colosse', 'The Colossus'], d: ['Frappe à chaque tour, moins fort.', 'Strikes every turn, but weaker.']},
    voleur: {n: ['Le Voleur', 'The Thief'], d: ['Ta Rune la plus à droite ne marche pas.', 'Your rightmost Rune doesn’t work.']},
    avare: {n: ['L’Usurier', 'The Usurer'], d: ['Chaque Relance coûte 1 Or.', 'Each Reroll costs 1 Gold.']},
    epines: {n: ['Les Épines', 'The Thorns'], d: ['Chaque dé joué te coûte 2 PV.', 'Each die played costs you 2 HP.']},
    brume: {n: ['La Brume', 'The Mist'], d: ['Tu joues 4 dés au plus.', 'You play 4 dice at most.']},
    fer: {n: ['Le Fer', 'The Iron'], d: ['Les Épées comptent moitié.', 'Swords count half.']}
  };
  const BIOMES = [
    {k: 'catacombes', mob: ['loup', 'araignee', 'spectre', 'rat', 'garde_os', 'nuee'], big: ['chevalier', 'hydre', 'alchimiste', 'fossoyeur'], boss: ['medusa', 'givrefer', 'devoreur', 'colosse']},
    {k: 'givre', mob: ['revenant', 'stalker', 'harpie', 'esprit_glace', 'yeti'], big: ['sentinelle_glace', 'sorciere'], boss: ['blizzard', 'reine_givre']},
    {k: 'forge', mob: ['pyromancien', 'golem_laitier', 'diablotin', 'molosse', 'automate'], big: ['forgeron', 'chaines'], boss: ['ignis', 'titan_enclume']},
    {k: 'neant', mob: ['eclat', 'acolyte', 'oeil', 'ombre', 'creux'], big: ['gardien_astral', 'oracle'], boss: ['leviathan', 'archonte']}
  ];
  /* Réglages : vie de l'ennemi par Profondeur (exponentielle, comme les mises de Balatro), puis ×2,4 par Profondeur en Mode infini */
  const TUNE = {antes: 8, hp: [0, 180, 560, 1400, 2800, 4800, 7400, 10500, 14000], loop: 2.4, mult: [1, 1.4, 1.8], atk0: 9, atkUp: 4, atkMul: [1, 1.35, 1.7], cd: [3, 3, 2], hp0: 100, gold0: 4, pay: [3, 4, 5], par: 4, interest: 5, rolls: 2, slots: 5, reroll: 5};

  const hpOf = (ante, kind) => Math.round((ante <= TUNE.antes ? TUNE.hp[ante] : TUNE.hp[TUNE.antes] * Math.pow(TUNE.loop, ante - TUNE.antes)) * TUNE.mult[kind]);

  function newRun({seed = Date.now() % 2147483647, cls = 'g', hpBonus = 0, free = false} = {}) {
    const run = {v: 1, seed: seed | 0, n: 0, cls: CLASSES[cls] ? cls : 'g', hpMax: Math.round(TUNE.hp0 * (1 + Math.min(.25, hpBonus))), gold: TUNE.gold0, ante: 1, kind: 0, runes: [], rv: {}, lv: {atk: 0, mul: 0, def: 0, heal: 0},
      dice: [DIE0.lame(), DIE0.lame(), DIE0.multi(), DIE0.garde(), DIE0.heros()], kills: 0, turns: 0, best: 0, over: null, free: !!free, shop: null, endless: false};
    run.hp = run.hpMax; return run;
  }
  const slots = run => TUNE.slots + (run.cls === 'ms' ? 1 : 0);
  const rollsOf = (run, c) => c && c.mod.includes('chaine') ? 1 : TUNE.rolls + (run.cls === 'r' ? 1 : 0) + (run.runes.includes('eternel') ? 2 : 0);
  const biome = ante => BIOMES[Math.floor((ante - 1) / 2) % BIOMES.length];

  function startFight(run) {
    const B = biome(run.ante), kind = run.kind, list = kind === 2 ? B.boss : kind === 1 ? B.big : B.mob, id = pick(run, list);
    const mod = [];
    if (kind === 2) { const ks = Object.keys(MODS); mod.push(pick(run, ks)); if (run.ante > TUNE.antes) { let m2 = pick(run, ks); if (m2 !== mod[0]) mod.push(m2); } }
    const hp = hpOf(run.ante, kind), atk = Math.round((TUNE.atk0 + TUNE.atkUp * (run.ante - 1)) * TUNE.atkMul[kind] * (mod.includes('colosse') ? .45 : 1));
    const cd = mod.includes('colosse') ? 1 : TUNE.cd[kind];
    const c = {foe: {id, hp, max: hp, atk, cd, cdMax: cd}, biome: B.k, mod, turn: 0, shield: 0, face: [], sel: [], rolls: 0, rerolled: false, over: null, log: []};
    run.fight = c; newTurn(run, c); return c;
  }
  function newTurn(run, c) { c.turn++; c.sel = []; c.rerolled = false; c.rolls = rollsOf(run, c); c.face = run.dice.map(() => 0); run.dice.forEach((d, i) => c.face[i] = Math.floor(R(run) * d.length)); }
  const maxPlay = (run, c) => c.mod.includes('brume') ? 4 : 5;
  function toggle(run, c, i) {
    const k = c.sel.indexOf(i);
    if (k >= 0) c.sel.splice(k, 1); else if (c.sel.length < maxPlay(run, c)) c.sel.push(i);
    return c.sel;
  }
  /* Relance : les dés choisis restent, les autres sont relancés */
  function reroll(run, c) {
    if (c.over || c.rolls <= 0) return false;
    if (c.mod.includes('avare')) { if (run.gold < 1) return false; run.gold--; }
    c.rolls--; c.rerolled = true;
    run.dice.forEach((d, i) => { if (!c.sel.includes(i)) c.face[i] = Math.floor(R(run) * d.length); });
    return true;
  }
  const faceOf = (run, c, i) => run.dice[i][c.face[i]];
  /* Valeur d'une face avec le niveau de sa sorte, la classe et le boss */
  function val(run, c, f) {
    let v = f.v + (LV[f.k] || 0) * (run.lv[f.k] || 0);
    if (f.k === 'atk' && run.cls === 'g') v += 2;
    if (f.k === 'def' && run.cls === 'gm') v += 4;
    if (f.k === 'atk' && c && c.mod.includes('fer')) v = Math.floor(v / 2);
    if (f.k === 'mul' && c && c.mod.includes('muet')) v = 0;
    return v;
  }
  /* Runes actives, dans l'ordre (le Miroir prend la Rune à sa droite ; le Voleur coupe la dernière) */
  function active(run, c) {
    let L = run.runes.slice(); if (c && c.mod.includes('voleur') && L.length) L = L.slice(0, -1);
    return L.map((id, i) => id === 'miroir' ? (L[i + 1] && L[i + 1] !== 'miroir' ? {id: L[i + 1], from: 'miroir', at: i} : null) : {id, at: i}).filter(Boolean);
  }

  /* Le calcul d'un tour : rend les étapes (pour l'écran) et le total. Ne change pas la run (sauf les Runes qui grandissent, au moment de jouer). */
  function score(run, c, sel = c.sel, commit = false) {
    const played = sel.map(i => faceOf(run, c, i)), held = run.dice.map((d, i) => i).filter(i => !sel.includes(i));
    const st = {ch: 0, mu: run.cls === 'm' ? 3 : 1, bl: 0, he: 0, go: 0}, ev = [], A = active(run, c);
    const x = {run, c, played, held, st, val: f => val(run, c, f), re: false};
    const add = (d, src) => { if (!d) return; let any = false;
      if (d.ch) { st.ch += d.ch; any = true; } if (d.mu) { st.mu = r1(st.mu + d.mu); any = true; } if (d.xm && d.xm !== 1) { st.mu = r1(st.mu * d.xm); any = true; }
      if (d.bl) { st.bl += d.bl; any = true; } if (d.he) { st.he += d.he; any = true; } if (d.go) { st.go += d.go; any = true; }
      if (any) ev.push({...src, d, ch: st.ch, mu: st.mu}); };
    sel.forEach((di, i) => {
      const f = played[i]; let times = 1;
      A.forEach(a => { const R0 = RUNES[a.id]; if (R0.re) times += R0.re(x, f, i) || 0; });
      for (let t = 0; t < times; t++) {
        x.re = t > 0; const v = val(run, c, f), d = {};
        if (f.k === 'atk') d.ch = v; else if (f.k === 'mul') d.mu = v; else if (f.k === 'def') d.bl = v; else if (f.k === 'heal') d.he = v; else if (f.k === 'gold') { d.go = v; d.ch = 2; } else if (f.k === 'xm') d.xm = v;
        if (f.k === 'blank' && run.cls === 'rs') d.mu = 3;
        if (f.k === 'atk' && run.cls === 'gr') d.mu = (d.mu || 0) + 1;
        add(d, {t: 'face', i: di, n: i, re: t > 0});
        if (f.ed === 'or') add({go: 3}, {t: 'ed', i: di, ed: 'or'});
        if (f.ed === 'cri') add({xm: 1.5}, {t: 'ed', i: di, ed: 'cri'});
        A.forEach(a => { const R0 = RUNES[a.id]; if (R0.face) add(R0.face(x, f, i), {t: 'rune', id: a.id, at: a.at, from: a.from, i: di}); });
      }
    });
    x.re = false;
    held.forEach(di => { const f = faceOf(run, c, di); if (f.ed === 'aci') add({xm: 1.5}, {t: 'held', i: di, ed: 'aci'}); A.forEach(a => { const R0 = RUNES[a.id]; if (R0.held) add(R0.held(x, f), {t: 'rune', id: a.id, at: a.at, from: a.from, i: di, held: 1}); }); });
    const rvBefore = JSON.stringify(run.rv);
    A.forEach(a => { const R0 = RUNES[a.id]; if (R0.end) add(R0.end(x), {t: 'rune', id: a.id, at: a.at, from: a.from}); });
    if (!commit) run.rv = JSON.parse(rvBefore);
    const dmg = Math.floor(st.ch * st.mu);
    A.forEach(a => { const R0 = RUNES[a.id]; if (R0.after) add(R0.after(x, dmg), {t: 'rune', id: a.id, at: a.at, from: a.from, late: 1}); });
    if (run.cls === 's' && sel.length) add({he: 4}, {t: 'cls'});
    return {ev, ch: st.ch, mu: st.mu, dmg, bl: st.bl, he: st.he, go: st.go, played};
  }

  /* Jouer les dés choisis : dégâts, Bouclier, Soin, Or, puis le compte à rebours de l'ennemi */
  function play(run, c) {
    if (c.over || !c.sel.length) return null;
    const out = score(run, c, c.sel, true), f = c.foe, res = {...out, hits: []};
    if (c.mod.includes('epines')) { const l = 2 * c.sel.length; run.hp -= l; res.thorns = l; }
    f.hp = Math.max(0, f.hp - out.dmg); c.shield += out.bl; run.hp = Math.min(run.hpMax, run.hp + out.he); run.gold += out.go;
    run.best = Math.max(run.best, out.dmg); run.turns++;
    RUNESAFE(run).forEach(id => { const R0 = RUNES[id]; if (R0.turn) R0.turn(run, c); });
    if (f.hp <= 0) return win(run, c, res);
    if (run.hp <= 0) { run.hp = 0; c.over = 'lose'; run.over = 'lose'; return res; }
    f.cd--;
    if (f.cd <= 0) {
      const blocked = Math.min(c.shield, f.atk), loss = f.atk - blocked; res.hits.push({atk: f.atk, blocked, loss});
      if (run.runes.includes('contre') && c.shield > 0) { const back = c.shield * 4; f.hp = Math.max(0, f.hp - back); res.riposte = back; }
      c.shield = 0; run.hp -= loss; f.cd = f.cdMax;
      if (loss > 0) RUNESAFE(run).forEach(id => { const R0 = RUNES[id]; if (R0.hit) R0.hit(run); });
      if (f.hp <= 0) return win(run, c, res);
      if (run.hp <= 0) { run.hp = 0; c.over = 'lose'; run.over = 'lose'; return res; }
    }
    newTurn(run, c); return res;
  }
  const RUNESAFE = run => run.runes.slice();
  function win(run, c, res) {
    c.over = 'win'; run.kills++;
    RUNESAFE(run).forEach(id => { const R0 = RUNES[id]; if (R0.kill) R0.kill(run); });
    const base = TUNE.pay[run.kind], fast = Math.max(0, TUNE.par - c.turn), interest = Math.min(TUNE.interest, Math.floor(run.gold / 5));
    let extra = 0; RUNESAFE(run).forEach(id => { const R0 = RUNES[id]; if (R0.win) { const g = run.gold; R0.win(run); extra += run.gold - g; } });
    if (run.cls === 'mr') { run.gold += 2; extra += 2; }
    if (run.cls === 'gs') run.hp = Math.min(run.hpMax, run.hp + 12);
    if (run.kind === 2) run.hp = Math.min(run.hpMax, run.hp + Math.round(run.hpMax * .3));
    run.gold += base + fast + interest;
    res.pay = {base, fast, interest, extra};
    run.last = res.pay;
    if (run.kind === 2 && run.ante === TUNE.antes && !run.endless) { run.over = 'win'; }
    return res;
  }
  /* Après une victoire : combat suivant (petit → gros → Boss → Profondeur suivante) et boutique */
  function next(run) {
    run.kind++; if (run.kind > 2) { run.kind = 0; run.ante++; }
    run.fight = null; run.shop = newShop(run); return run.shop;
  }
  function goEndless(run) { run.endless = true; run.over = null; return next(run); }

  function runePool(run) { return Object.keys(RUNES).filter(id => !run.runes.includes(id)); }
  function rollRune(run, pool) {
    const W = pool.map(id => RAR[RUNES[id].r].w), tot = W.reduce((a, b) => a + b, 0); let x = R(run) * tot;
    for (let i = 0; i < pool.length; i++) { x -= W[i]; if (x <= 0) return pool[i]; } return pool[pool.length - 1];
  }
  function newShop(run, rr = 0) {
    const pool = runePool(run), runes = []; for (let i = 0; i < 2 && pool.length; i++) { const id = rollRune(run, pool); runes.push({id}); pool.splice(pool.indexOf(id), 1); }
    const ik = Object.keys(ITEMS), items = []; for (let i = 0; i < 3; i++) { const left = ik.filter(k => !items.some(o => o.k === k)); let k = pick(run, left); if (k === 'pot' && R(run) < .5) k = pick(run, left); items.push({k}); }
    return {runes, items, rr, cost: TUNE.reroll + rr};
  }
  const runePrice = id => RUNES[id].p;
  const sellPrice = id => Math.max(1, Math.floor(RUNES[id].p / 2));
  function buyRune(run, k) {
    const s = run.shop, o = s && s.runes[k]; if (!o || o.sold) return 'none';
    if (run.gold < runePrice(o.id)) return 'gold'; if (run.runes.length >= slots(run)) return 'full';
    run.gold -= runePrice(o.id); run.runes.push(o.id); o.sold = 1; return 'ok';
  }
  function sell(run, i) { const id = run.runes[i]; if (!id) return 0; run.runes.splice(i, 1); const g = sellPrice(id); run.gold += g; return g; }
  function move(run, i, d) { const j = i + d; if (j < 0 || j >= run.runes.length) return; const t = run.runes[i]; run.runes[i] = run.runes[j]; run.runes[j] = t; }
  /* Objet : grimoire et potion tout de suite ; gravure : sur la face (dé, face) choisie */
  function buyItem(run, k, die, fi) {
    const s = run.shop, o = s && s.items[k]; if (!o || o.sold) return 'none'; const I = ITEMS[o.k];
    if (run.gold < I.p) return 'gold';
    if (I.face) { const f = run.dice[die] && run.dice[die][fi]; if (!f || !I.face(f)) return 'face'; I.go(f); }
    else if (I.lv) run.lv[I.lv] = (run.lv[I.lv] || 0) + 1;
    else if (I.pot) { if (run.hp >= run.hpMax) return 'full'; run.hp = Math.min(run.hpMax, run.hp + I.pot); }
    run.gold -= I.p; o.sold = 1; return 'ok';
  }
  function shopReroll(run) { const s = run.shop; if (!s || run.gold < s.cost) return false; run.gold -= s.cost; run.shop = newShop(run, s.rr + 1); return true; }
  function leaveShop(run) { run.shop = null; return startFight(run); }

  /* Joueur simulé (équilibrage) : garde les dés utiles, relance le reste, achète des Runes, monte l'Épée */
  function botPick(run, c) {
    const idx = run.dice.map((d, i) => i), scoreOf = sel => score(run, c, sel).dmg;
    let best = [], bestD = -1;
    for (let m = 1; m < 32; m++) { const sel = idx.filter(i => m & (1 << i)); if (sel.length > maxPlay(run, c)) continue; const d = scoreOf(sel); if (d > bestD) { bestD = d; best = sel; } }
    return best;
  }
  function botFight(run) {
    const c = run.fight || startFight(run);
    for (let g = 0; g < 60 && !c.over; g++) {
      while (c.rolls > 0) { c.sel = run.dice.map((d, i) => i).filter(i => { const f = faceOf(run, c, i); return f.k === 'atk' || f.k === 'mul' || f.k === 'xm' || (f.k === 'def' && c.foe.cd <= 1); }); if (c.sel.length >= 5 || !reroll(run, c)) break; }
      c.sel = botPick(run, c); if (!c.sel.length) c.sel = [0]; play(run, c);
    }
    return c.over;
  }
  function botShop(run) {
    const s = run.shop; if (!s) return;
    s.runes.forEach((o, k) => { if (run.runes.length < slots(run) && run.gold >= runePrice(o.id) + 2) buyRune(run, k); });
    s.items.forEach((o, k) => { const I = ITEMS[o.k]; if (run.gold < I.p + 3) return;
      if (I.lv === 'atk' || I.lv === 'mul') buyItem(run, k);
      else if (I.pot && run.hp < run.hpMax * .6) buyItem(run, k);
      else if (o.k === 'aff') { for (let d = 0; d < 5; d++) { const fi = run.dice[d].findIndex(f => f.k === 'atk'); if (fi >= 0) { buyItem(run, k, d, fi); break; } } }
      else if (o.k === 'grm') { for (let d = 0; d < 5; d++) { const fi = run.dice[d].findIndex(f => f.k === 'blank'); if (fi >= 0) { buyItem(run, k, d, fi); break; } } } });
  }
  function botRun(seed, cls = 'g', maxAnte = TUNE.antes) {
    const run = newRun({seed, cls});
    for (let g = 0; g < 200; g++) {
      if (!run.fight) startFight(run);
      const r = botFight(run); if (r === 'lose') break;
      if (run.over === 'win' || run.ante >= maxAnte && run.kind === 2) { break; }
      next(run); botShop(run); leaveShop(run);
    }
    return {ante: run.ante, kind: run.kind, win: run.over === 'win', best: run.best, runes: run.runes.slice(), gold: run.gold};
  }

  return {KINDS, ED, CLASSES, RUNES, RAR, ITEMS, MODS, BIOMES, TUNE, LV, hpOf, newRun, startFight, newTurn, toggle, reroll, score, play, next, goEndless, newShop, buyRune, buyItem, sell, move, shopReroll, leaveShop, runePrice, sellPrice, slots, rollsOf, maxPlay, faceOf, val, active, botRun, botPick};
})();
if (typeof module !== 'undefined') module.exports = RF;
