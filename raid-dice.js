/* Runelift, Phase 5.1 : raid aux 5 dés (version 11 du raid). Règles pures, sans écran : testées dans tests/raid-dice.test.js.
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
  const int = v => Math.max(0, Math.floor(+v || 0));
  const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

  function energyOf(s) { /* s = {sets, min, pr} d'une séance */
    if (!s || int(s.sets) < 3) return 0;
    if (int(s.pr) > 0) return 3;
    return int(s.sets) >= 12 || int(s.min) >= 30 ? 2 : 1;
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
  const empty = (week, boss, members, now = Date.now()) => ({v: V, wk: week, b: int(boss) % ENEMY.length, hp: hpFor(members), mx: hpFor(members), p: {}, at: now});
  const isState = st => obj(st) && st.v === V && typeof st.wk === 'string' && obj(st.p) && st.mx > 0;
  /* Applique un assaut : seul l'auteur change, a + 1, d + dégâts (bornés), PV du boss diminués d'autant */
  function apply(st, uid, name, dmg, now = Date.now()) {
    if (!isState(st) || !uid) return null;
    const d = Math.min(ASSAULT_CAP, int(dmg)), me = st.p[uid] || {n: '', d: 0, a: 0, t: 0};
    if (me.a >= ASSAULTS_MAX) return null;
    const hit = Math.min(d, int(st.hp));
    return {...st, hp: int(st.hp) - hit, p: {...st.p, [uid]: {n: String(name || '').slice(0, 24), d: int(me.d) + hit, a: int(me.a) + 1, t: now}}, la: uid, at: now};
  }
  /* Contrôle miroir des règles Firestore (raid11Write) : utile aux tests et pour refuser tôt une écriture */
  function validStep(old, next, uid) {
    if (!isState(next) || !uid || next.la !== uid) return false;
    const before = old ? old.p[uid] || {d: 0, a: 0} : {d: 0, a: 0}, after = next.p[uid];
    if (!after || after.a !== int(before.a) + 1 || after.a > ASSAULTS_MAX) return false;
    const dd = after.d - int(before.d), base = old || empty(next.wk, next.b, next.mx / HP_PER);
    if (dd < 0 || dd > ASSAULT_CAP || next.hp !== Math.max(0, base.hp - dd)) return false;
    if (old && (next.mx !== old.mx || next.b !== old.b || next.wk !== old.wk)) return false;
    return Object.keys(next.p).every(k => k === uid || JSON.stringify(next.p[k]) === JSON.stringify((old || {p: {}}).p[k]));
  }
  const done = st => isState(st) && st.hp <= 0;
  /* Classement des participants */
  const rows = st => isState(st) ? Object.entries(st.p).map(([uid, x]) => ({uid, n: x.n, d: int(x.d), a: int(x.a)})).sort((a, b) => b.d - a.d) : [];
  const share = (st, uid) => { const L = rows(st), tot = L.reduce((a, x) => a + x.d, 0), me = L.find(x => x.uid === uid); return me && tot ? me.d / tot : 0; };
  /* Combat d'un assaut : une run d'un seul combat, sans Runes ni reliques, avec la fiche du héros ; le boss a des PV « infinis » */
  function start(E, player, {week, uid, n, boss}) {
    const run = E.newRun({seed: seed(week, uid, n), player, biome: 'catacombes'});
    const c = E.startCombat(run, ENEMY[int(boss) % ENEMY.length], FLOOR, {});
    c.enemy.hp = c.enemy.maxHp = 1e7; c.raid11 = {week, n, turns: TURNS};
    return {run, combat: c};
  }
  const over = c => !!c && (!!c.over || c.turn > TURNS);
  const damage = c => c ? Math.min(ASSAULT_CAP, Math.max(0, Math.round(c.enemy.maxHp - Math.max(0, c.enemy.hp)))) : 0;
  return {V, DOC, TURNS, FLOOR, ASSAULT_CAP, HP_PER, HP_MIN, HP_MAX, ENEMY, STOCK, ASSAULTS_MAX, energyOf, energy, seed, hpFor, empty, isState, apply, validStep, done, rows, share, start, over, damage};
});
