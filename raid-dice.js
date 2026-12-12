/* Runelift, Phases 5.1 et 5.2 : raid aux 5 dés (version 11 du raid). Règles pures, sans écran : testées dans tests/raid-dice.test.js.
   Un assaut = 1 énergie = 3 tours du moteur du Donjon (RogueEngine) contre le boss de la semaine, avec la fiche du héros.
   Le combat se joue sur le téléphone avec un hasard fixé (semaine + joueur + numéro d'assaut) ; seul le total des dégâts est envoyé,
   en une transaction sur guilds/{gid}/raid11/{semaine} (règles Firestore : raid11Write). Sans guilde : le même raid, gardé sur le téléphone. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RaidDice = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const V = 11, DOC = 'raid11', TURNS = 3, FLOOR = 6;
  /* Plafond de dégâts d'un assaut (le même dans firestore.rules) : au-delà du maximum observé en simulation (≈ 2 400 au niveau 50, Légendaire) */
  const ASSAULT_CAP = 4000;
  /* PV du boss : 5 000 par membre (un membre actif fait ≈ 8 assauts de ≈ 850 par semaine) */
  const HP_PER = 5000, HP_MIN = 5000, HP_MAX = 60000;
  /* Comportement de chaque boss de raid (même ordre que RAID_BOSS) : un boss du Donjon dont on garde les intentions, avec des PV de raid */
  const ENEMY = ['colosse', 'titan_enclume', 'devoreur', 'medusa', 'reine_givre', 'leviathan'];
  /* Énergie : 1 par séance de 3 séries ou plus, 2 à 12 séries ou 30 min, 3 avec un record ; 6 en stock au plus (+ bonus du Monument de guilde) */
  const STOCK = 6, ASSAULTS_MAX = 60;
  /* 5.2 : Posture partagée. Chaque assaut la remplit (dégâts + statuts laissés) ; à 100, le boss est brisé 6 h : dégâts × 1,5, plafond 6 000 */
  const PO_MAX = 100, PO_BASE = 40, PO_CAP = 46, BREAK_MS = 6 * 3600e3, BREAK_MUL = 1.5, BROKEN_CAP = 6000;
  /* 5.2 : relais de statuts. Un assaut qui finit avec Poison, Saignement ou Marque sur le boss le laisse 6 h aux autres (3 au plus, un par sorte) */
  const RELAY_MS = 6 * 3600e3, RELAYS = ['poi', 'ble', 'mar'];
  const int = v => Math.max(0, Math.floor(+v || 0));
  const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

  /* s = {sets, min, pr, cmin} d'une séance ; cmin = minutes de cardio continu (séance de cardio seul, 12.37.1) : 1 dès 20 min, 2 dès 45 min */
  const CARDIO_MIN = [20, 45];
  function energyOf(s) {
    if (!s) return 0;
    const c = int(s.cmin) >= CARDIO_MIN[1] ? 2 : int(s.cmin) >= CARDIO_MIN[0] ? 1 : 0;
    if (int(s.sets) < 3) return c;
    if (int(s.pr) > 0) return 3;
    return Math.max(c, int(s.sets) >= 12 || int(s.min) >= 30 ? 2 : 1);
  }
  /* Stock d'énergie au moment now : on rejoue dans l'ordre les gains (séances de la semaine) et les assauts déjà faits, avec le plafond */
  function energy(gains, spends, cap = STOCK, now = Date.now()) {
    const ev = [...(gains || []).map(g => ({t: +g.t, n: int(g.e)})), ...(spends || []).map(t => ({t: +t, n: -1}))]
      .filter(x => x.t <= now).sort((a, b) => a.t - b.t || b.n - a.n);
    let stock = 0, earned = 0;
    for (const x of ev) { if (x.n > 0) { earned += x.n; stock = Math.min(cap, stock + x.n); } else stock = Math.max(0, stock - 1); }
    return {stock, earned, spent: (spends || []).length, cap};
  }
  /* Hasard fixé d'un assaut : un nombre stable à partir de la semaine, du joueur et du numéro d'assaut */
  function seed(week, uid, n) { let h = 2166136261; for (const ch of `${week}|${uid}|${n}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 2147483647 || 1; }
  const hpFor = members => Math.max(HP_MIN, Math.min(HP_MAX, HP_PER * Math.max(1, int(members))));
  /* État du raid de la semaine (document Firestore ou raid seul) */
  const empty = (week, boss, members, now = Date.now()) => ({v: V, wk: week, b: int(boss) % ENEMY.length, hp: hpFor(members), mx: hpFor(members), p: {}, po: 0, rl: {}, at: now});
  /* Le boss est-il brisé (bt = début de la rupture) ? Relais encore actifs ? */
  const broken = (st, now = Date.now()) => !!(st && st.bt && now < +st.bt + BREAK_MS);
  const brokenLeft = (st, now = Date.now()) => broken(st, now) ? +st.bt + BREAK_MS - now : 0;
  const relays = (st, now = Date.now()) => st && obj(st.rl) ? RELAYS.filter(k => st.rl[k] && now < +st.rl[k].t + RELAY_MS) : [];
  const capFor = (st, now = Date.now()) => broken(st, now) ? BROKEN_CAP : ASSAULT_CAP;
  /* Posture gagnée par un assaut (0 si le boss est déjà brisé) ; mul = bonus du Monument de guilde (+15 % au palier 4) */
  const postureGain = (dmg, left, mul = 0) => Math.min(PO_CAP, Math.round(Math.min(PO_BASE, 10 + int(dmg) / 80 + 6 * int(left)) * (1 + Math.max(0, +mul || 0))));
  /* Statuts encore sur le boss à la fin d'un assaut */
  const leftOf = c => c && c.enemy ? RELAYS.filter(k => k === 'poi' ? c.enemy.poison > 0 : k === 'ble' ? c.enemy.bleed > 0 : c.enemy.marked > 0) : [];
  const isState = st => obj(st) && st.v === V && typeof st.wk === 'string' && obj(st.p) && st.mx > 0;
  /* Applique un assaut : seul l'auteur change, a + 1, d + dégâts (bornés), PV du boss diminués d'autant */
  /* x = {gain : Posture, left : statuts laissés} ; bt et rl[k].t = now (l'heure du serveur dans Firestore) */
  function apply(st, uid, name, dmg, now = Date.now(), x = {}) {
    if (!isState(st) || !uid) return null;
    const d = Math.min(capFor(st, now), int(dmg)), me = st.p[uid] || {n: '', d: 0, a: 0, t: 0};
    if (me.a >= ASSAULTS_MAX) return null;
    const hit = Math.min(d, int(st.hp)), out = {...st, hp: int(st.hp) - hit, p: {...st.p, [uid]: {n: String(name || '').slice(0, 24), d: int(me.d) + hit, a: int(me.a) + 1, t: now}}, la: uid, at: now};
    out.po = int(st.po); out.rl = {...(obj(st.rl) ? st.rl : {})};
    if (!broken(st, now) && hit > 0) { const po = out.po + Math.min(PO_CAP, int(x.gain)); if (po >= PO_MAX) { out.po = 0; out.bt = now; } else out.po = po; }
    for (const k of x.left || []) if (RELAYS.includes(k)) out.rl[k] = {u: uid, t: now};
    return out;
  }
  /* Contrôle miroir des règles Firestore (raid11Write) : utile aux tests et pour refuser tôt une écriture */
  function validStep(old, next, uid) {
    if (!isState(next) || !uid || next.la !== uid) return false;
    const before = old ? old.p[uid] || {d: 0, a: 0} : {d: 0, a: 0}, after = next.p[uid];
    if (!after || after.a !== int(before.a) + 1 || after.a > ASSAULTS_MAX) return false;
    const dd = after.d - int(before.d), base = old || empty(next.wk, next.b, next.mx / HP_PER);
    if (dd < 0 || dd > capFor(old, next.at) || next.hp !== Math.max(0, base.hp - dd)) return false;
    if (old && (next.mx !== old.mx || next.b !== old.b || next.wk !== old.wk)) return false;
    const op = int(old && old.po), np = next.po;
    if (!Number.isInteger(np) || np < 0 || np >= PO_MAX) return false;
    if (broken(old, next.at)) { if (np !== op || next.bt !== (old || {}).bt) return false; }
    else if (!((np >= op && np - op <= PO_CAP && next.bt === (old || {}).bt) || (np === 0 && op >= PO_MAX - PO_CAP && next.bt === next.at))) return false;
    const a = (old && old.rl) || {}, b = next.rl || {};
    if (!Object.keys(b).every(k => RELAYS.includes(k)) || !RELAYS.every(k => !(k in b) ? !(k in a) : JSON.stringify(b[k]) === JSON.stringify(a[k]) || (b[k].u === uid && b[k].t === next.at))) return false;
    return Object.keys(next.p).every(k => k === uid || JSON.stringify(next.p[k]) === JSON.stringify((old || {p: {}}).p[k]));
  }
  const done = st => isState(st) && st.hp <= 0;
  /* Classement des participants */
  const rows = st => isState(st) ? Object.entries(st.p).map(([uid, x]) => ({uid, n: x.n, d: int(x.d), a: int(x.a)})).sort((a, b) => b.d - a.d) : [];
  const share = (st, uid) => { const L = rows(st), tot = L.reduce((a, x) => a + x.d, 0), me = L.find(x => x.uid === uid); return me && tot ? me.d / tot : 0; };
  /* Combat d'un assaut : une run d'un seul combat, sans Runes ni reliques, avec la fiche du héros ; le boss a des PV « infinis » */
  /* Relais au départ : Poison, Saignement (selon la force du héros) ou Marque (+20 % au premier tour) */
  function start(E, player, {week, uid, n, boss, relays: rl = [], broken: brk = false}) {
    const run = E.newRun({seed: seed(week, uid, n), player, biome: 'catacombes'});
    const c = E.startCombat(run, ENEMY[int(boss) % ENEMY.length], FLOOR, {});
    c.enemy.hp = c.enemy.maxHp = 1e7; c.raid11 = {week, n, turns: TURNS, broken: !!brk, relays: rl.filter(k => RELAYS.includes(k))};
    const base = Math.max(4, +(c.player && c.player.baseDmg) || 10);
    if (rl.includes('poi')) c.enemy.poison = (c.enemy.poison || 0) + Math.round(base * .4);
    if (rl.includes('ble')) c.enemy.bleed = (c.enemy.bleed || 0) + Math.round(base * .5);
    if (rl.includes('mar')) c.enemy.marked = Math.max(c.enemy.marked || 0, .2);
    return {run, combat: c};
  }
  const over = c => !!c && (!!c.over || c.turn > ((c.raid11 && c.raid11.turns) || TURNS));
  /* Expédition de raid (12.55.0) : deck de Runes choisi (4 au plus), 4 vagues de plus en plus fortes avec une récompense entre chacune, puis le boss (3 tours).
     Seuls les dégâts faits au boss partent dans le document du raid (mêmes règles Firestore). Les faiblesses du boss changent chaque semaine. */
  const DECK_MAX = 4, WAVES = [{f: 2, t: 'mob'}, {f: 4, t: 'mob'}, {f: 6, t: 'mob'}, {f: 8, t: 'elite'}];
  const MOBS = ['loup', 'golem', 'araignee', 'sentinelle', 'spectre', 'revenant', 'stalker', 'pyromancien', 'golem_laitier'], ELITES = ['chevalier', 'hydre', 'alchimiste', 'sentinelle_glace'];
  const waveFoe = (week, uid, n, i) => { const w = WAVES[i], L = w.t === 'elite' ? ELITES : MOBS; return L[seed(week, uid + '|w' + i, n) % L.length]; };
  /* Faiblesse de la semaine : Saignement (dégâts de saignement × 1,6, coups directs × 0,8) ou Coups (coups directs × 1,25, saignement × 0,7) */
  const WEAK = {ble: {ble: 1.6, hit: .8}, hit: {ble: .7, hit: 1.25}};
  const weakOf = week => seed(week, 'boss', 0) % 2 ? 'ble' : 'hit';
  function waveStart(E, run, {week, uid, n, i}) {
    const w = WAVES[i], c = E.startCombat(run, waveFoe(week, uid, n, i), w.f, {});
    c.raid11 = {week, n, wave: i + 1, turns: 99}; return c;
  }
  function bossStart(E, run, {week, n, boss, relays: rl = [], broken: brk = false}) {
    const c = E.startCombat(run, ENEMY[int(boss) % ENEMY.length], FLOOR, {});
    c.enemy.hp = c.enemy.maxHp = 1e7; c.raid11 = {week, n, boss: 1, turns: TURNS, broken: !!brk, relays: rl.filter(k => RELAYS.includes(k)), weak: weakOf(week)};
    const base = Math.max(4, +(c.player && c.player.baseDmg) || 10);
    if (rl.includes('poi')) c.enemy.poison = (c.enemy.poison || 0) + Math.round(base * .4);
    if (rl.includes('ble')) c.enemy.bleed = (c.enemy.bleed || 0) + Math.round(base * .5);
    if (rl.includes('mar')) c.enemy.marked = Math.max(c.enemy.marked || 0, .2);
    return c;
  }
  /* Dégâts d'un assaut : × 1,5 si le boss était brisé au départ, puis plafond */
  const damage = c => { if (!c || (c.raid11 && c.raid11.wave)) return 0; let raw0 = Math.max(0, c.enemy.maxHp - Math.max(0, c.enemy.hp)); const W = c.raid11 && WEAK[c.raid11.weak], st = c.stats || {}; if (W) raw0 += (+st.bleedDmg || 0) * (W.ble - 1) + Math.max(0, raw0 - (+st.bleedDmg || 0)) * (W.hit - 1); const raw = Math.min(ASSAULT_CAP, Math.max(0, Math.round(raw0))); return c.raid11 && c.raid11.broken ? Math.min(BROKEN_CAP, Math.round(raw * BREAK_MUL)) : raw; };
  return {DECK_MAX, WAVES, waveFoe, WEAK, weakOf, waveStart, bossStart, CARDIO_MIN, PO_MAX, PO_CAP, BREAK_MS, BREAK_MUL, BROKEN_CAP, RELAY_MS, RELAYS, broken, brokenLeft, relays, capFor, postureGain, leftOf, V, DOC, TURNS, FLOOR, ASSAULT_CAP, HP_PER, HP_MIN, HP_MAX, ENEMY, STOCK, ASSAULTS_MAX, energyOf, energy, seed, hpFor, empty, isState, apply, validStep, done, rows, share, start, over, damage};
});
