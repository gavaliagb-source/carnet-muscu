/* Arène (mode test, 12.90.0) : nouveau combat du Donjon, construit à côté de l'actuel.
   Règles pures, sans écran : dés fixes (un dé appartient à un combattant), faces vides, 3 Relances,
   un dé joué à la fois sur une cible, plusieurs ennemis qui annoncent qui ils frappent, familier = 2e combattant.
   Rien ici ne lit ni n'écrit S : l'écran (arena-ui.js) garde l'état en mémoire. */
(function (root) {
  'use strict';
  const ROLLS = 3, FIGHTS = 3;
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
  /* Dés de départ. Chaque dé a 2 faces vides : c'est ce qui rend la Relance risquée et les améliorations utiles. */
  const DICE = {
    lame: {name: ['Dé de lame', 'Blade die'], faces: [F('atk', 2), F('atk', 2), F('atk', 1), F('atk', 1), F('blank'), F('blank')]},
    garde: {name: ['Dé de garde', 'Guard die'], faces: [F('def', 2), F('def', 2), F('def', 1), F('def', 1), F('blank'), F('blank')]},
    ruse: {name: ['Dé de ruse', 'Trick die'], faces: [F('atk', 1), F('def', 1), F('heal', 1), F('all', 1), F('blank'), F('blank')]},
    solo: {name: ['Dé d’aventure', 'Venture die'], faces: [F('atk', 2), F('def', 2), F('atk', 1), F('def', 1), F('heal', 1), F('blank')]},
    fam_damage: {name: ['Dé du familier', 'Familiar die'], faces: [F('atk', 2), F('atk', 1), F('atk', 1), F('def', 1), F('blank'), F('blank')]},
    fam_heal: {name: ['Dé du familier', 'Familiar die'], faces: [F('heal', 2), F('heal', 1), F('def', 1), F('atk', 1), F('blank'), F('blank')]},
    fam_break: {name: ['Dé du familier', 'Familiar die'], faces: [F('def', 2), F('def', 1), F('atk', 1), F('psn', 1), F('blank'), F('blank')]}
  };
  /* Ennemis : PV en « coups d'Épée 1 » du héros, dégâts en part des PV max du héros. pat : ce qu'il fait, tour après tour.
     d dégâts, h nombre de coups, g Garde (absorbe tes coups ce tour), both : frappe le héros et le familier. */
  const FOES = {
    loup: {tier: 'mob', hp: 5, pat: [{d: .06, h: 2}, {d: .1}]},
    araignee: {tier: 'mob', hp: 4, pat: [{d: .07}, {d: .1}, {d: .1}]},
    spectre: {tier: 'mob', hp: 4, pat: [{d: .08}, {d: .08}, {d: .12}]},
    golem: {tier: 'mob', hp: 7, pat: [{g: 3}, {d: .15}]},
    sentinelle: {tier: 'mob', hp: 6, pat: [{g: 2, d: .05}, {d: .1}]},
    chevalier: {tier: 'elite', hp: 15, pat: [{g: 5}, {d: 0, wait: true}, {d: .28}]},
    hydre: {tier: 'elite', hp: 14, pat: [{d: .06, h: 2}, {d: .06, h: 2}, {d: .08, both: true}]},
    medusa: {tier: 'boss', hp: 30, pat: [{d: .12}, {d: .09, both: true}, {d: .07, h: 2}, {g: 6, d: .05}]}
  };
  const WAVES = [['loup', 'araignee', 'loup'], ['chevalier', 'spectre', 'loup'], ['medusa', 'spectre', 'araignee']];
  const SCALE = [{hp: 1, dmg: 1}, {hp: 1.2, dmg: 1.1}, {hp: 1.35, dmg: 1.2}];
  /* Récompenses entre deux combats : une face à poser sur un dé, à la place d'une autre. */
  const FORGE = [F('atk', 3), F('def', 3), F('heal', 2), F('all', 2), F('psn', 2), F('atk', 2), F('def', 2), F('all', 1)];
  const REST = {heal: .3, fam: .5};
  /* Réglage d'ensemble (étalonné au joueur simulé) : PV et dégâts de tous les ennemis */
  const TUNE = {hp: .55, dmg: 2.2};

  const clone = x => JSON.parse(JSON.stringify(x));
  /* Tirage reproductible : l'état porte sa graine. */
  const rnd = s => { s.seed = (s.seed + 0x6D2B79F5) | 0; let t = s.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (s, n) => Math.min(n - 1, Math.floor(rnd(s) * n));

  /* stats : {maxHp, baseDmg, parry, familiar: 'damage'|'heal'|'break'|null, famPow} tirés de la fiche du héros */
  function newRun({stats, seed = 1}) {
    const fam = stats.familiar && DICE['fam_' + stats.familiar] ? stats.familiar : null;
    const unit = {atk: Math.max(1, Math.round(stats.baseDmg / 2)), def: Math.max(1, Math.round(stats.parry / 2)), heal: Math.max(1, Math.round(stats.maxHp * .05))};
    const allies = [{id: 'hero', hp: stats.maxHp, maxHp: stats.maxHp}];
    if (fam) { const m = Math.max(1, Math.round(stats.maxHp * .4 * (stats.famPow || 1))); allies.push({id: 'fam', hp: m, maxHp: m, kind: fam}); }
    const ids = fam ? ['lame', 'lame', 'garde', 'ruse', 'fam_' + fam] : ['lame', 'lame', 'garde', 'ruse', 'solo'];
    const dice = ids.map(id => ({id, owner: id.startsWith('fam_') ? 'fam' : 'hero', faces: clone(DICE[id].faces)}));
    return {seed: seed | 0, fight: 0, unit, allies, dice, heroHp: stats.maxHp, over: null, pending: null};
  }
  const amount = (c, f) => f.k === 'def' ? f.v * c.unit.def : f.k === 'heal' ? f.v * c.unit.heal : f.k === 'blank' ? 0 : f.v * c.unit.atk;
  const ally = (c, id) => c.allies.find(a => a.id === id);
  const alive = list => list.filter(x => x.hp > 0);

  function intentFor(c, foe) {
    const def = FOES[foe.id], p = def.pat[(c.turn - 1 + foe.off) % def.pat.length], fam = ally(c, 'fam');
    const sc = SCALE[Math.min(SCALE.length - 1, c.fight)].dmg * TUNE.dmg;
    const target = p.both ? 'both' : fam && fam.hp > 0 && rnd(c) < .35 ? 'fam' : 'hero';
    return {dmg: p.d ? Math.max(1, Math.round(p.d * c.heroMax * sc)) : 0, hits: p.h || 1, guard: p.g ? p.g * c.unit.atk : 0, wait: !!p.wait, target};
  }
  function rollAll(c) { c.dice.forEach(d => { const o = ally(c, d.owner); d.used = false; d.lock = false; d.out = !(o && o.hp > 0); d.side = pick(c, 6); }); }
  function startTurn(c) {
    c.allies.forEach(a => { a.shield = 0; });
    alive(c.foes).forEach(f => { f.intent = intentFor(c, f); f.guard = f.intent.guard; });
    c.phase = 'roll'; c.rolls = ROLLS; rollAll(c);
  }
  function startFight(run) {
    const k = Math.min(WAVES.length - 1, run.fight), sc = SCALE[k];
    const c = {seed: run.seed, fight: k, turn: 1, unit: run.unit, heroMax: run.allies[0].maxHp, over: null,
      allies: run.allies.map(a => ({...a, shield: 0})), dice: clone(run.dice),
      foes: WAVES[k].map((id, n) => ({id, tier: FOES[id].tier, n, off: n, hp: Math.max(1, Math.round(FOES[id].hp * run.unit.atk * sc.hp * TUNE.hp)), guard: 0, psn: 0}))};
    c.foes.forEach(f => { f.maxHp = f.hp; });
    startTurn(c);
    return c;
  }
  const face = d => d.faces[d.side];
  /* Ce qu'un dé peut viser en ce moment : liste de cibles ('f0', 'f1'… ou 'hero', 'fam'), [] s'il ne se joue pas, ['*'] s'il se joue sans cible */
  function targets(c, k) {
    const d = c.dice[k]; if (!d || d.used || d.out || c.over || c.phase !== 'use') return [];
    const t = KINDS[face(d).k].target;
    if (t === 'foe') return alive(c.foes).map(f => 'f' + f.n);
    if (t === 'ally') return alive(c.allies).map(a => a.id);
    return t === 'none' ? ['*'] : [];
  }
  function hurtFoe(c, ev, f, dmg, why) {
    const blocked = Math.min(f.guard || 0, dmg), loss = Math.min(f.hp, dmg - blocked);
    f.guard = (f.guard || 0) - blocked; f.hp -= loss;
    ev.push({t: 'foeHurt', n: f.n, loss, blocked, why, hp: f.hp});
    if (f.hp <= 0) ev.push({t: 'foeDie', n: f.n});
  }
  function hurtAlly(c, ev, a, dmg, from) {
    const blocked = Math.min(a.shield || 0, dmg), loss = Math.min(a.hp, dmg - blocked);
    a.shield = (a.shield || 0) - blocked; a.hp -= loss;
    ev.push({t: 'allyHurt', id: a.id, loss, blocked, from, hp: a.hp});
    if (a.hp <= 0) ev.push({t: a.id === 'hero' ? 'heroDie' : 'famKo'});
  }
  function checkEnd(c, ev) {
    if (c.over) return;
    if (ally(c, 'hero').hp <= 0) { c.over = 'lose'; ev.push({t: 'lose'}); }
    else if (!alive(c.foes).length) { c.over = 'win'; ev.push({t: 'win'}); }
  }
  /* Prévision : ce que chaque allié va encaisser à la fin du tour, Boucliers posés déduits */
  function incoming(c) {
    const out = {}; c.allies.forEach(a => { out[a.id] = {raw: 0, loss: 0}; });
    const fam = ally(c, 'fam'), famUp = fam && fam.hp > 0;
    alive(c.foes).forEach(f => { const it = f.intent; if (!it || !it.dmg) return;
      const who = it.target === 'both' ? (famUp ? ['hero', 'fam'] : ['hero']) : [it.target === 'fam' && famUp ? 'fam' : 'hero'];
      who.forEach(id => { out[id].raw += it.dmg * it.hits; }); });
    c.allies.forEach(a => { out[a.id].loss = a.hp > 0 ? Math.min(a.hp, Math.max(0, out[a.id].raw - (a.shield || 0))) : 0; out[a.id].dead = a.hp > 0 && out[a.id].loss >= a.hp; });
    return out;
  }
  function enemyTurn(c, ev) {
    alive(c.foes).forEach(f => { if (f.psn > 0 && !c.over) { const loss = Math.min(f.hp, f.psn); f.hp -= loss; ev.push({t: 'foeHurt', n: f.n, loss, blocked: 0, why: 'psn', hp: f.hp}); if (f.hp <= 0) ev.push({t: 'foeDie', n: f.n}); } });
    checkEnd(c, ev);
    for (const f of alive(c.foes)) { if (c.over) break; const it = f.intent; if (!it || !it.dmg) continue;
      const fam = ally(c, 'fam'), famUp = fam && fam.hp > 0, who = it.target === 'both' ? (famUp ? ['hero', 'fam'] : ['hero']) : [it.target === 'fam' && famUp ? 'fam' : 'hero'];
      ev.push({t: 'foeAct', n: f.n, target: it.target});
      for (let h = 0; h < it.hits && !c.over; h++) { who.forEach(id => { const a = ally(c, id); if (a && a.hp > 0) hurtAlly(c, ev, a, it.dmg, f.n); }); checkEnd(c, ev); } }
  }
  function act(state, action) {
    const refuse = why => ({state, events: [], error: why});
    if (state.over) return refuse('over');
    const c = clone(state), ev = [], type = action && action.type;
    if (type === 'lock') { const d = c.dice[action.k]; if (c.phase !== 'roll' || !d || d.out) return refuse('lock'); d.lock = !d.lock; return {state: c, events: [{t: 'lock', k: action.k, on: d.lock}]}; }
    if (type === 'roll') {
      if (c.phase !== 'roll' || c.rolls < 1) return refuse('rolls');
      const which = c.dice.map((d, k) => !d.lock && !d.out ? k : -1).filter(k => k >= 0); if (!which.length) return refuse('none');
      which.forEach(k => { c.dice[k].side = pick(c, 6); }); c.rolls--;
      ev.push({t: 'roll', which, left: c.rolls});
      return {state: c, events: ev};
    }
    if (type === 'done') { if (c.phase !== 'roll') return refuse('phase'); c.phase = 'use'; c.dice.forEach(d => { d.lock = false; }); return {state: c, events: [{t: 'done'}]}; }
    if (type === 'use') {
      const k = action.k, d = c.dice[k], can = targets(c, k); if (!can.length) return refuse('die');
      const f = face(d), n = amount(c, f), to = can[0] === '*' ? '*' : action.to; if (!can.includes(to)) return refuse('target');
      d.used = true; ev.push({t: 'use', k, to, kind: f.k, n});
      if (f.k === 'atk') hurtFoe(c, ev, c.foes[+to.slice(1)], n, 'atk');
      else if (f.k === 'all') alive(c.foes).forEach(x => hurtFoe(c, ev, x, n, 'all'));
      else if (f.k === 'psn') { const x = c.foes[+to.slice(1)]; x.psn += n; ev.push({t: 'psn', n: x.n, total: x.psn}); }
      else if (f.k === 'def') { const a = ally(c, to); a.shield = (a.shield || 0) + n; ev.push({t: 'shield', id: to, total: a.shield}); }
      else if (f.k === 'heal') { const a = ally(c, to), got = Math.min(a.maxHp - a.hp, n); a.hp += got; ev.push({t: 'heal', id: to, got, hp: a.hp}); }
      checkEnd(c, ev);
      return {state: c, events: ev};
    }
    if (type === 'end') {
      if (c.phase === 'roll') { c.phase = 'use'; c.dice.forEach(d => { d.lock = false; }); }
      ev.push({t: 'end'}); enemyTurn(c, ev);
      if (!c.over) { c.turn++; startTurn(c); ev.push({t: 'turn', turn: c.turn}); }
      return {state: c, events: ev};
    }
    return refuse('type');
  }
  /* Fin d'un combat gagné : la vie est reportée, le familier K.-O. revient, et une face est proposée (sauf après le dernier combat). */
  function finish(run, c) {
    const next = clone(run); next.seed = c.seed;
    next.allies = c.allies.map(a => { const {shield, ...rest} = a; return rest; });
    if (c.over !== 'win') { next.over = 'lose'; return next; }
    next.fight = run.fight + 1;
    if (next.fight >= FIGHTS) { next.over = 'win'; return next; }
    next.allies.forEach(a => { if (a.hp <= 0) a.hp = Math.max(1, Math.round(a.maxHp * REST.fam)); else a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * REST.heal)); });
    const pool = FORGE.slice(), offer = [];
    while (offer.length < 3 && pool.length) offer.push(pool.splice(pick(next, pool.length), 1)[0]);
    next.pending = {offer};
    return next;
  }
  /* Pose la face choisie (ou passe : pick < 0) */
  function forge(run, pickK, die, side) {
    if (!run.pending) return run;
    const next = clone(run);
    if (pickK >= 0) { const f = next.pending.offer[pickK], d = next.dice[die]; if (!f || !d || !d.faces[side]) return run; d.faces[side] = {k: f.k, v: f.v}; }
    next.pending = null;
    return next;
  }
  /* Joueur simulé (équilibrage) : garde ce qui n'est pas vide, protège qui va mourir ou perdre le plus, achève ce qui peut l'être. */
  function botTurn(c0) {
    let c = c0; const go = a => { const o = act(c, a); if (!o.error) c = o.state; return o; };
    while (c.phase === 'roll' && c.rolls > 0) {
      c.dice.forEach((d, k) => { const keep = face(d).k !== 'blank' && !(face(d).v === 1 && c.rolls >= 2 && d.faces.some(x => x.k === face(d).k && x.v > 1)); if (!d.out && d.lock !== keep) go({type: 'lock', k}); });
      if (c.dice.every(d => d.lock || d.out)) break;
      go({type: 'roll'});
    }
    go({type: 'done'});
    const order = ['def', 'heal', 'all', 'psn', 'atk'];
    for (const kind of order) c.dice.forEach((d, k) => { if (c.over || d.used || d.out || face(d).k !== kind) return;
      if (kind === 'def') { const inc = incoming(c), ids = alive(c.allies).map(a => a.id).sort((a, b) => (inc[b].dead - inc[a].dead) || (b === 'hero') - (a === 'hero') || inc[b].loss - inc[a].loss); const to = ids.find(id => inc[id].loss > 0) || 'hero'; go({type: 'use', k, to}); }
      else if (kind === 'heal') { const a = alive(c.allies).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]; go({type: 'use', k, to: a.id}); }
      else if (kind === 'all') go({type: 'use', k});
      else { const n = amount(c, face(d)), foes = alive(c.foes); if (!foes.length) return;
        const kill = foes.filter(f => f.hp + (f.guard || 0) <= n).sort((a, b) => (b.intent.dmg * b.intent.hits) - (a.intent.dmg * a.intent.hits))[0];
        const to = kind === 'psn' ? foes.slice().sort((a, b) => b.hp - a.hp)[0] : kill || foes.slice().sort((a, b) => (a.guard || 0) - (b.guard || 0) || a.hp - b.hp)[0];
        go({type: 'use', k, to: 'f' + to.n}); } });
    if (!c.over) go({type: 'end'});
    return c;
  }
  function botRun(stats, seed) {
    let run = newRun({stats, seed}); const turns = [];
    while (!run.over) {
      let c = startFight(run), guard = 0;
      while (!c.over && guard++ < 60) c = botTurn(c);
      if (!c.over) c.over = 'lose';
      turns.push(c.turn); run = finish(run, c);
      if (run.pending) { /* le bot remplace une face vide par la 1re offre */ let done = false;
        run.dice.forEach((d, k) => { if (done) return; const s = d.faces.findIndex(x => x.k === 'blank'); if (s >= 0) { run = forge(run, 0, k, s); done = true; } });
        if (!done) run = forge(run, -1); }
    }
    return {win: run.over === 'win', fight: run.fight, turns, hp: run.allies[0].hp};
  }
  const api = {TUNE, ROLLS, FIGHTS, KINDS, DICE, FOES, WAVES, SCALE, FORGE, REST, newRun, startFight, act, targets, incoming, amount, face, finish, forge, botTurn, botRun, alive};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ArenaEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
