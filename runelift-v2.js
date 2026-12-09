/* Runelift 2.0, phase 1 : modèle de données v2, migration sans perte et récompenses d'activité.
   Fonctions pures (aucun accès à l'écran) : index.html fournit le contexte, les tests les appellent directement. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RuneliftV2 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MATS = ['ore', 'wood', 'herb', 'raidCore', 'soulStone'];
  const BUILDINGS = ['house', 'forge', 'alchemy', 'runes', 'sanctuary', 'refuge', 'monument'];
  const BUILD_MAX = 5, FAM_MAX = 30;
  const int = v => Math.max(0, Math.floor(+v || 0));
  const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

  /* ----- Familier : XP, niveau 1 à 30, stade 1 à 3 ----- */
  const famNeed = lv => 10 + 4 * lv; /* XP pour passer du niveau lv au suivant */
  const famXpAt = lv => { lv = Math.max(1, Math.min(FAM_MAX, lv)); return 10 * (lv - 1) + 2 * (lv - 1) * lv; };
  function famLv(xp) { let lv = 1; while (lv < FAM_MAX && famXpAt(lv + 1) <= int(xp)) lv++; return lv; }
  const famStage = lv => lv >= 20 ? 3 : lv >= 10 ? 2 : 1;
  /* Les cœurs gardent leurs paliers : 60 cœurs = niveau 10, 130 = niveau 20, 250 = niveau 30. */
  const HEART_STEPS = [[0, 1], [60, 10], [130, 20], [250, 30]];
  function heartsToXp(hearts) {
    const h = Math.max(0, +hearts || 0);
    for (let i = HEART_STEPS.length - 1; i >= 0; i--) {
      const [from, lv] = HEART_STEPS[i];
      if (h < from) continue;
      const next = HEART_STEPS[i + 1];
      if (!next) return famXpAt(lv);
      return Math.floor(famXpAt(lv) + (famXpAt(next[1]) - famXpAt(lv)) * (h - from) / (next[0] - from));
    }
    return 0;
  }
  function famSync(s) {
    const F = s.familiars = obj(s.familiars) ? s.familiars : {};
    if (!obj(F.list)) F.list = {};
    const own = obj(s.comp) && obj(s.comp.own) ? s.comp.own : {};
    for (const k of Object.keys(own)) if (!obj(F.list[k])) F.list[k] = {xp: heartsToXp(own[k] && own[k].h)};
    for (const k of Object.keys(F.list)) F.list[k].xp = int(F.list[k].xp);
    F.active = (obj(s.comp) && s.comp.act && own[s.comp.act] ? s.comp.act : '') || '';
    return F;
  }
  function famAdd(s, xp) { /* XP au familier actif ; rend {id, xp, lv, stage, up} ou null sans familier */
    const F = famSync(s), me = F.active && F.list[F.active];
    if (!me || !(xp > 0)) return null;
    const before = famLv(me.xp);
    me.xp = Math.min(famXpAt(FAM_MAX), me.xp + int(xp));
    const lv = famLv(me.xp);
    return {id: F.active, xp: me.xp, lv, stage: famStage(lv), up: lv > before};
  }
  const famOf = (s, id) => { const F = famSync(s), me = F.list[id || F.active]; if (!me) return null; const lv = famLv(me.xp); return {id: id || F.active, xp: me.xp, lv, stage: famStage(lv), cur: me.xp - famXpAt(lv), need: lv >= FAM_MAX ? 0 : famNeed(lv)}; };

  /* ----- Migration vers le modèle v2 : sans perte, et sans effet quand on la relance -----
     ctx : {oreLeft(s) éclats de forge restants selon l'ancien calcul, heroLevel, embKey(e), now} */
  function migrateToV2(s, ctx = {}) {
    if (!obj(s)) return s;
    const first = !obj(s.v2);
    /* Matériaux */
    const M = s.mats = obj(s.mats) ? s.mats : {};
    for (const k of MATS) M[k] = int(M[k]);
    if (first) M.ore += int(typeof ctx.oreLeft === 'function' ? ctx.oreLeft(s) : ctx.oreLeft);
    if (obj(s.attr) && s.attr.stones != null) { M.soulStone += int(s.attr.stones); delete s.attr.stones; }
    /* Inventaire : les objets du sac (potions de raid…) restent à plat dans S.inv, l'équipement a ses propres clés */
    const I = s.inv = obj(s.inv) ? s.inv : {};
    for (const k of ['weapons', 'armors', 'rings', 'equipped', 'presets']) if (!obj(I[k])) I[k] = {};
    for (const k of ['weapon', 'armor', 'ring']) if (typeof I.equipped[k] !== 'string') I.equipped[k] = '';
    if (obj(s.forge) && obj(s.forge.lv)) {
      for (const [name, lv] of Object.entries(s.forge.lv)) {
        const w = I.weapons[name] = obj(I.weapons[name]) ? I.weapons[name] : {};
        w.lv = Math.max(int(w.lv), int(lv));
      }
    }
    if (typeof s.eq === 'string' && s.eq) I.equipped.weapon = s.eq;
    delete s.eq; delete s.forge;
    /* Village : 7 bâtiments, niveau 0 à 5. La Maison existe toujours ; les autres ouvrent au niveau 1 selon ce que le joueur a déjà. */
    const V = s.village = obj(s.village) ? s.village : {};
    for (const k of BUILDINGS) V[k] = Math.min(BUILD_MAX, int(V[k]));
    const level = int(ctx.heroLevel), has = v => Array.isArray(v) ? v.length > 0 : obj(v) && Object.keys(v).length > 0;
    const stock = Object.entries(I).some(([k, v]) => typeof v === 'number' && v > 0) || (obj(s.pots) && Object.values(s.pots).some(v => +v > 0));
    const open = {
      house: true,
      forge: level >= 5 || has(I.weapons),
      alchemy: stock || has(s.shopOwn) || !!s.shopSeen,
      runes: obj(s.rogue) && (has(s.rogue.seen) || +s.rogue.keys > 0 || has(s.rogue.tiers) || !!s.rogue.run),
      sanctuary: has(s.stretchLog) || has(s.medLog),
      refuge: obj(s.comp) && has(s.comp.own),
      monument: has(s.prestige) || has(s.raidLoot)
    };
    for (const k of BUILDINGS) if (open[k] && V[k] < 1) V[k] = 1;
    /* Familiers : les cœurs deviennent de l'XP (la créature actuelle et son nom ne changent pas) */
    famSync(s);
    /* Cosmétiques : anciens identifiants d'emblème (émojis) vers les noms */
    if (typeof ctx.embKey === 'function' && obj(s.settings)) {
      const C = s.settings.cos;
      if (obj(C) && C.emblem) C.emblem = ctx.embKey(C.emblem);
      const seen = s.settings.cosSeen;
      if (Array.isArray(seen)) s.settings.cosSeen = [...new Set(seen.map(k => String(k).startsWith('emblem:') ? 'emblem:' + ctx.embKey(String(k).slice(7)) : k))];
      else if (obj(seen)) for (const k of Object.keys(seen)) if (k.startsWith('emblem:')) { const n = 'emblem:' + ctx.embKey(k.slice(7)); if (n !== k) { seen[n] = seen[k]; delete seen[k]; } }
    }
    /* Données mortes de l'ancien raid, des anciens talents et des fragments (déjà convertis en Or par l'économie v2) */
    delete s.raidW; delete s.tal;
    if (s.eco2) { delete s.frag; delete s.frags; }
    if (first) s.v2 = {t: new Date(ctx.now || Date.now()).toISOString(), n: 1};
    return s;
  }

  /* ----- Récompenses d'activité : Muscu, Cardio, Étirements, Méditation -----
     Chaque activité donne un petit lot des trois matériaux, plus sa spécialité : Muscu = minerai, Cardio = bois,
     Étirements et Méditation = herbes. Plafond par jour et par type, une seule fois par séance. */
  const ACT = {
    lift: {cap: 3, xp: 0, gold: 0, fam: 12},     /* XP et Or : déjà payés par la séance elle-même */
    cardio: {cap: 3, xp: 0, gold: 0, fam: 12, min: 600},
    st: {cap: 2, xp: 30, gold: 5, fam: 8, min: 120},
    med: {cap: 2, xp: 30, gold: 5, fam: 8, min: 120}
  };
  function actState(s, day) {
    const A = s.act = obj(s.act) ? s.act : {};
    if (A.d !== day) { A.d = day; A.n = {}; }
    if (!obj(A.n)) A.n = {};
    if (!Array.isArray(A.seen)) A.seen = [];
    return A;
  }
  const actLeft = (s, kind, day) => { const A = obj(s.act) && s.act.d === day ? s.act : null; return Math.max(0, ACT[kind].cap - int(A && A.n && A.n[kind])); };
  /* info : {id, day, sec (durée), sets (séries de travail), cardio (la séance contient du cardio), matBonus (talent)} */
  function actReward(s, kind, info = {}) {
    const R = ACT[kind];
    if (!R || !obj(s) || !info.id || !info.day) return null;
    const A = actState(s, info.day), key = kind + ':' + info.id;
    if (A.seen.includes(key)) return null;
    const sets = int(info.sets), sec = int(info.sec);
    if (kind === 'lift' ? sets < 1 : sec < R.min) return null;
    if (int(A.n[kind]) >= R.cap) return null;
    const firstToday = !int(A.n[kind]);
    A.n[kind] = int(A.n[kind]) + 1;
    A.seen = [...A.seen, key].slice(-40);
    const mats = {ore: 0, wood: 0, herb: 0};
    let key1 = false;
    if (kind === 'lift') {
      mats.ore = Math.floor(Math.min(30, sets) * (1 + (+info.matBonus || 0)));
      if (sets >= 3) { mats.wood = 1; mats.herb = 1; }
      if (info.cardio) mats.wood += 2;
    } else if (kind === 'cardio') {
      mats.wood = Math.min(8, 2 + Math.floor(sec / 600)); mats.ore = 1; mats.herb = 1; key1 = true;
    } else {
      mats.herb = sec >= 600 ? 4 : 3; mats.ore = 1; mats.wood = 1; key1 = firstToday;
    }
    const M = s.mats = obj(s.mats) ? s.mats : {};
    for (const k of Object.keys(mats)) M[k] = int(M[k]) + mats[k];
    const fam = famAdd(s, R.fam);
    return {kind, xp: R.xp, gold: R.gold, key: key1, mats, fam, left: R.cap - A.n[kind]};
  }
  /* Méditation du raid : une vraie activité aujourd'hui, séance de méditation comprise. */
  function activeToday(s, day, dayOf) {
    const on = list => (Array.isArray(list) ? list : []).some(x => x && dayOf(x.date) === day);
    return on(s.medLog) || on(s.history) || on(s.stretchLog);
  }
  const meditatedToday = (s, day, dayOf) => (Array.isArray(s.medLog) ? s.medLog : []).some(x => x && dayOf(x.date) === day);

  return {MATS, BUILDINGS, BUILD_MAX, FAM_MAX, ACT, famNeed, famXpAt, famLv, famStage, heartsToXp, famSync, famAdd, famOf,
    migrateToV2, actReward, actLeft, activeToday, meditatedToday};
});
