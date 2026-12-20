/* Runelift, Phases 5.1 et 5.2 : raid aux 5 dés (version 11 du raid). Règles pures, sans écran : testées dans tests/raid-dice.test.js.
   Une expédition = 1 énergie = 4 combats du Donjon puis le boss de la semaine, jouée dans l'Arène (arena-engine.js, 12.102.0).
   Le combat se joue sur le téléphone avec un hasard fixé (semaine + joueur + numéro d'assaut) ; seul le total des dégâts est envoyé,
   en une transaction sur guilds/{gid}/raid11/{semaine} (règles Firestore : raid11Write). Sans guilde : le même raid, gardé sur le téléphone. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RaidDice = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const V = 11, DOC = 'raid11';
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
  /* Expédition de raid (12.102.0) : elle se joue dans l'Arène (arena-engine.js, run.raid) : 4 combats du Donjon puis le boss de raid.
     Ici seulement ce qui touche le document partagé : deck de départ, faiblesse de la semaine, dégâts comptés. */
  const DECK_MAX = 4;
  /* Faiblesse de la semaine : Poison ('ble', nom gardé de l'ancien Saignement : dégâts de Poison × 1,6, coups × 0,8) ou Coups ('hit' : coups × 1,25, Poison × 0,7) */
  const WEAK = {ble: {ble: 1.6, hit: .8}, hit: {ble: .7, hit: 1.25}};
  const weakOf = week => seed(week, 'boss', 0) % 2 ? 'ble' : 'hit';
  /* Dégâts d'une expédition, d'après ce que l'Arène rend (hit = coups, psn = Poison, weak = 'psn' ou 'hit', broken) : faiblesse, plafond, × 1,5 si le boss était brisé au départ */
  function total(out) {
    if (!obj(out)) return 0; const W = WEAK[out.weak === 'psn' ? 'ble' : 'hit'], raw = out.rf != null ? Math.min(ASSAULT_CAP, int(out.rf)) /* 12.254.0 : expédition jouée dans le Puits, dégâts déjà ramenés à l'échelle du raid (RF.raidDmg) */ : Math.min(ASSAULT_CAP, Math.max(0, Math.round(int(out.hit) * W.hit + int(out.psn) * W.ble)));
    return out.broken ? Math.min(BROKEN_CAP, Math.round(raw * BREAK_MUL)) : raw;
  }
  return {DECK_MAX, WEAK, weakOf, total, CARDIO_MIN, PO_MAX, PO_CAP, BREAK_MS, BREAK_MUL, BROKEN_CAP, RELAY_MS, RELAYS, broken, brokenLeft, relays, capFor, postureGain, V, DOC, ASSAULT_CAP, HP_PER, HP_MIN, HP_MAX, ENEMY, STOCK, ASSAULTS_MAX, energyOf, energy, seed, hpFor, empty, isState, apply, validStep, done, rows, share};
});
