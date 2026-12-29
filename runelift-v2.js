/* Runelift 2.0, phase 1 : modèle de données v2, migration sans perte et récompenses d'activité.
   Fonctions pures (aucun accès à l'écran) : index.html fournit le contexte, les tests les appellent directement. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RuneliftV2 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MATS = ['ore', 'wood', 'herb', 'raidCore', 'soulStone', 'bossEss']; /* 12.56.0 : bossEss = Essence de boss (Boss du Donjon), pour forger un Légendaire */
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
  /* Phase 4 : S.familiars est la seule source de progression. ev = éveil (0 bébé, 1 jeune, 2 adulte), obtenu par un rituel au Refuge ;
     le niveau plafonne à 10 (ev 0), 20 (ev 1), 30 (ev 2). Forme dorée = adulte niveau 30. Migration : l'éveil reprend le plus haut stade
     déjà atteint (cœurs ou niveau), jamais moins. */
  const FAM_CAP = [10, 20, 30];
  const heartsEv = h => h >= 130 ? 2 : h >= 60 ? 1 : 0;
  function famSync(s) {
    const F = s.familiars = obj(s.familiars) ? s.familiars : {};
    if (!obj(F.list)) F.list = {};
    const own = obj(s.comp) && obj(s.comp.own) ? s.comp.own : {};
    for (const k of Object.keys(own)) if (!obj(F.list[k])) F.list[k] = {xp: heartsToXp(own[k] && own[k].h)};
    for (const k of Object.keys(F.list)) {
      const me = F.list[k]; me.xp = int(me.xp);
      if (me.ev == null) { const lv = famLv(me.xp); me.ev = Math.max(heartsEv(own[k] ? +own[k].h || 0 : 0), lv > 20 ? 2 : lv > 10 ? 1 : 0); }
      me.ev = Math.min(2, int(me.ev));
    }
    /* Un seul niveau pour tous les familiers : le meilleur (XP et éveil) vaut pour chacun, on ne fait jamais reculer personne.
       Avant le premier partage, un familier déjà doré (adulte niveau 30) garde sa forme dorée, qui vient maintenant de l'amitié (250 cœurs). */
    const ks = Object.keys(own).filter(k => obj(own[k]));
    if (ks.length) {
      if (!F.sh) { for (const k of ks) { const me = F.list[k]; if (me.ev === 2 && famLv(me.xp) >= FAM_MAX) own[k].h = Math.max(250, int(own[k].h)); } F.sh = 1; }
      const xp = Math.max(...ks.map(k => F.list[k].xp)), ev = Math.max(...ks.map(k => F.list[k].ev));
      for (const k of ks) { F.list[k].xp = xp; F.list[k].ev = ev; }
    }
    F.active = (obj(s.comp) && s.comp.act && own[s.comp.act] ? s.comp.act : '') || '';
    return F;
  }
  function famAdd(s, xp) { /* XP partagée par tous les familiers ; rend {id, xp, lv, stage, up} ou null sans familier */
    const F = famSync(s), me = F.active && F.list[F.active];
    if (!me || !(xp > 0)) return null;
    const cap = FAM_CAP[me.ev], before = Math.min(cap, famLv(me.xp));
    me.xp = Math.max(me.xp, Math.min(famXpAt(FAM_MAX), me.xp + int(xp))); /* en attendant le rituel, le niveau s'arrête mais l'XP s'accumule : rien n'est perdu */
    famSync(s); const lv = Math.min(cap, famLv(me.xp));
    return {id: F.active, xp: me.xp, lv, ev: me.ev, stage: me.ev + 1, up: lv > before, wait: lv >= cap && me.ev < 2, gold: me.ev === 2 && lv >= FAM_MAX};
  }
  const famOf = (s, id) => { const F = famSync(s), me = F.list[id || F.active]; if (!me) return null; const cap = FAM_CAP[me.ev], lv = Math.min(cap, famLv(me.xp));
    return {id: id || F.active, xp: me.xp, lv, ev: me.ev, stage: me.ev + 1, cap, ready: lv >= cap && me.ev < 2, golden: me.ev === 2 && lv >= FAM_MAX, cur: me.xp - famXpAt(lv), need: lv >= cap ? 0 : famNeed(lv), bank: lv >= cap && me.ev < 2 ? Math.max(0, me.xp - famXpAt(lv)) : 0}; };
  /* Rituel d'éveil (Refuge) : niveau 10 → jeune (herbes + Or) ; niveau 20 → adulte (herbes + Cœur de raid + Or) */
  const EVOLVE_COST = [{herb: 30, gold: 200}, {herb: 60, raidCore: 1, gold: 500}]; /* 12.137.0 : 30 et 60 herbes (40 et 80 avant) */
  const evolveCheck = (s, id) => { const f = famOf(s, id); if (!f) return null; return {f, cost: f.ev < 2 ? EVOLVE_COST[f.ev] : null, ready: f.ready}; };
  function famEvolve(s, id) { const F = famSync(s), me = F.list[id]; if (!me) return false; const f = famOf(s, id); if (!f.ready) return false; me.ev++; famSync(s); return true; } /* le rituel éveille tous les familiers ensemble */
  /* Phase 4 : compétence de combat propre à chaque familier (Donjon). kind = action du familier (dégâts, soin, brise-garde) ;
     fx = passif, multiplié par le stade (bébé ×1, jeune ×1,5, adulte ×2, doré ×2,4) ; la puissance de l'action monte aussi (FAM_POW). */
  const FAM_POW = [1, 1.25, 1.5, 1.7], FAM_FXM = [1, 1.5, 2, 2.4];
  const FAM_SKILL = {
    panda: {n: ['Coup d’étoile', 'Star strike'], kind: 'damage', fx: {dmg: .02}},
    sanglier: {n: ['Dent de rouille', 'Rust bite'], kind: 'break', fx: {brk: .04}},
    rhino: {n: ['Coup de carapace', 'Shell bash'], kind: 'break', fx: {shield0: .02}},
    ours: {n: ['Sève guérisseuse', 'Healing sap'], kind: 'heal', fx: {hp: .02}},
    axolotl: {n: ['Mousse apaisante', 'Soothing moss'], kind: 'heal', fx: {heal: .02}},
    tortue: {n: ['Cierge béni', 'Blessed candle'], kind: 'heal', fx: {parry: .06}},
    renard: {n: ['Feu follet', 'Will-o’-wisp'], kind: 'damage', fx: {crit: .015}},
    panthere: {n: ['Griffe de suie', 'Soot claw'], kind: 'damage', fx: {dodge: .015}},
    lion: {n: ['Glas du naufrage', 'Shipwreck knell'], kind: 'break', fx: {dmg: .015, parry: .03}},
    pegase: {n: ['Poudre de cendre', 'Ash dust'], kind: 'heal', fx: {shield0: .015, heal: .01}},
    fantome: {n: ['Filaments de braise', 'Ember tendrils'], kind: 'damage', fx: {bleed: 1.5}},
    parasite: {n: ['Drain de rouille', 'Rust drain'], kind: 'heal', fx: {poison: 1.5}},
    lutin: {n: ['Poussière d’étoiles', 'Stardust'], kind: 'heal', fx: {heal: .03}},
    globelin: {n: ['Lueur du phare', 'Lighthouse glow'], kind: 'heal', fx: {heal: .02}},
    /* 28 déc. 2026 : les six familiers arrivés avec la Garde du Refuge */
    herisson: {n: ['Thé fumant', 'Steaming tea'], kind: 'heal', fx: {heal: .015, hp: .01}},
    chauve: {n: ['Éclat de vitrail', 'Stained-glass shard'], kind: 'damage', fx: {crit: .015}},
    araignee: {n: ['Fil tendu', 'Taut thread'], kind: 'break', fx: {dodge: .015}},
    salamandre: {n: ['Mèche vive', 'Bright wick'], kind: 'damage', fx: {dmg: .02}},
    corbeau: {n: ['Tache d’encre', 'Ink blot'], kind: 'break', fx: {brk: .04}},
    souris: {n: ['Seconde gardée', 'Saved second'], kind: 'heal', fx: {parry: .06}},
    /* 29 déc. 2026 : les vingt suivants */
    dragon: {n: ['Fiole instable', 'Unstable flask'], kind: 'damage', fx: {dmg: .02}},
    serpent: {n: ['Clause de repos', 'Rest clause'], kind: 'heal', fx: {parry: .06}},
    hippocampe: {n: ['Berceuse des marées', 'Tide lullaby'], kind: 'heal', fx: {heal: .02}},
    chevre: {n: ['Fausse note', 'Wrong note'], kind: 'break', fx: {dmg: .015, brk: .015}},
    phoque: {n: ['Glissade givrée', 'Frosty slide'], kind: 'break', fx: {dodge: .015}},
    grenouille: {n: ['Lueur de veille', 'Night light'], kind: 'heal', fx: {hp: .02}},
    lapin: {n: ['Roulement', 'Drum roll'], kind: 'break', fx: {brk: .04}},
    ourson: {n: ['Pain chaud', 'Warm bread'], kind: 'heal', fx: {hp: .015, heal: .01}},
    cygne: {n: ['Aile de papier', 'Paper wing'], kind: 'damage', fx: {dodge: .01, crit: .005}},
    abeille: {n: ['Miel de garde', 'Aged honey'], kind: 'heal', fx: {heal: .015, shield0: .01}},
    carpe: {n: ['Remous', 'Ripple'], kind: 'damage', fx: {parry: .03, dmg: .01}},
    roux: {n: ['Rafale', 'Gust'], kind: 'damage', fx: {crit: .01, dodge: .005}},
    paon: {n: ['Reflet aveuglant', 'Blinding gleam'], kind: 'damage', fx: {crit: .015}},
    raton: {n: ['Tour de clé', 'Turn of the key'], kind: 'break', fx: {brk: .03, crit: .005}},
    cameleon: {n: ['Coup de pinceau', 'Brush stroke'], kind: 'damage', fx: {dmg: .01, dodge: .01}},
    taupe: {n: ['Coup de pioche', 'Pickaxe blow'], kind: 'break', fx: {shield0: .02}},
    ecureuil: {n: ['Bonne ondée', 'Gentle shower'], kind: 'heal', fx: {heal: .02}},
    loutre: {n: ['Sable ralenti', 'Slow sand'], kind: 'heal', fx: {shield0: .01, hp: .01}},
    blaireau: {n: ['Coup d’enclume', 'Anvil blow'], kind: 'break', fx: {brk: .04}},
    boussole: {n: ['Bon cap', 'True north'], kind: 'heal', fx: {parry: .04, hp: .01}}
  };
  const famStageOf = f => !f ? 0 : f.golden ? 3 : f.ev;
  function famSkill(id, f) {
    const K = FAM_SKILL[id]; if (!K) return null; const st = famStageOf(f), m = FAM_FXM[st];
    const fx = {}; for (const [k, v] of Object.entries(K.fx)) fx[k] = Math.round(v * m * 1000) / 1000;
    return {id, n: K.n, kind: K.kind, pow: FAM_POW[st], fx, st};
  }
  /* Familier actif au combat (null sans familier) */
  const famCombat = s => { const f = famOf(s); return f ? famSkill(f.id, f) : null; };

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
    /* Village : 7 bâtiments, niveau 0 à 5. Tout le monde commence en ruines (niveau 0) et construit lui-même. */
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
    /* 12.19 à 12.20.5 donnaient d'office le niveau 1 (et la Forge selon les armes forgées) : une seule fois, ces niveaux
       offerts reviennent à 0 ; un niveau payé au-dessus reste. */
    if (!(obj(s.v2) && s.v2.v0)) {
      const top = Math.max(0, ...Object.values(I.weapons).map(w => int(w && w.lv)));
      const auto = k => Math.max(open[k] ? 1 : 0, k === 'forge' && top ? forgeFor(top) : 0);
      for (const k of BUILDINGS) if (V[k] <= auto(k)) V[k] = 0;
    }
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
    migrateItems(s);
    if (first) s.v2 = {t: new Date(ctx.now || Date.now()).toISOString(), n: 1};
    s.v2.v0 = 1;
    migrateArsenal(s, ctx);
    migrateCatalog(s);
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
      if (sets >= 3) { mats.wood = 2 + Math.floor(Math.min(30, sets) / 5); mats.herb = mats.wood; } /* 12.137.0 : 2 à 8 de bois et d'herbes (5 pour 15 séries) */ /* 12.54.0 : un peu des 3 matériaux, personne n'est bloqué */
      if (info.cardio) mats.wood += 2;
    } else if (kind === 'cardio') {
      mats.wood = Math.min(8, 2 + Math.floor(sec / 600)); mats.ore = Math.min(4, 1 + Math.floor(sec / 1200)); mats.herb = mats.ore; key1 = true;
    } else {
      mats.herb = sec >= 600 ? 4 : 3; mats.ore = sec >= 600 ? 2 : 1; mats.wood = mats.ore; key1 = firstToday;
    }
    const M = s.mats = obj(s.mats) ? s.mats : {};
    const B = info.boost || {};
    for (const k of Object.keys(mats)) if (mats[k] && B[k] > 1) mats[k] = Math.floor(mats[k] * B[k]);
    for (const k of Object.keys(mats)) M[k] = int(M[k]) + mats[k];
    const fam = famAdd(s, Math.round(R.fam * (B.fam > 1 ? B.fam : 1)));
    return {kind, xp: R.xp, gold: R.gold, key: key1, mats, fam, left: R.cap - A.n[kind]};
  }
  /* Méditation du raid : une vraie activité aujourd'hui, séance de méditation comprise. */
  function activeToday(s, day, dayOf) {
    const on = list => (Array.isArray(list) ? list : []).some(x => x && dayOf(x.date) === day);
    return on(s.medLog) || on(s.history) || on(s.stretchLog);
  }
  const meditatedToday = (s, day, dayOf) => (Array.isArray(s.medLog) ? s.medLog : []).some(x => x && dayOf(x.date) === day);


  /* ===================== Phase 2 : le Village ===================== */
  /* Ordre d'affichage, nom, répartition des matériaux de construction (spécialité de chaque bâtiment). */
  const VB = {
    house: {n: ['Ma Maison', 'My House'], mix: {wood: .6, ore: .4}},
    refuge: {n: ['Refuge', 'Refuge'], mix: {wood: .6, herb: .4}},
    forge: {n: ['Forge', 'Forge'], mix: {ore: .7, wood: .3}},
    alchemy: {n: ['Alchimiste', 'Alchemist'], mix: {herb: .7, wood: .3}},
    sanctuary: {n: ['Sanctuaire', 'Sanctuary'], mix: {herb: .6, ore: .4}},
    runes: {n: ['Atelier des Gemmes', 'Gem Workshop'], mix: {ore: .5, herb: .5}},
    monument: {n: ['Monument de Guilde', 'Guild Monument'], mix: {ore: .34, wood: .33, herb: .33}}
  };
  /* Coût pour ATTEINDRE un niveau : Or, matériaux (répartis selon le bâtiment), Cœurs de raid, niveau de héros requis. */
  const TIERS = [null, {gold: 100, mats: 15, core: 0, hero: 1}, {gold: 350, mats: 50, core: 0, hero: 5},
    {gold: 900, mats: 140, core: 0, hero: 15}, {gold: 2200, mats: 290, core: 3, hero: 30}, {gold: 5000, mats: 630, core: 10, hero: 45}]; /* 12.137.0 : niveaux 4 et 5 à −10 % de matériaux */
  function buildCost(id, lvl) {
    const B = VB[id], t = TIERS[lvl];
    if (!B || !t) return null;
    const keys = Object.keys(B.mix), mats = {};
    keys.forEach(k => { mats[k] = Math.floor(t.mats * B.mix[k]); });
    const left = t.mats - keys.reduce((a, k) => a + mats[k], 0);
    mats[keys[0]] += left; /* le reste va à la spécialité */
    return {gold: t.gold, mats, raidCore: id === 'monument' ? t.core : 0, hero: 0}; /* 12.56.1 : Cœurs de raid pour le Monument seulement ; plus de niveau de héros requis */
  }
  /* ctx : {heroLevel, gold} */
  function buildCheck(s, id, ctx = {}) {
    const lvl = Math.min(BUILD_MAX, int(obj(s.village) ? s.village[id] : 0));
    if (!VB[id]) return null;
    if (lvl >= BUILD_MAX) return {id, lvl, next: null, maxed: true, ok: false, cost: null, lack: {}, heroOk: true};
    const next = lvl + 1, cost = buildCost(id, next), M = obj(s.mats) ? s.mats : {}, lack = {};
    const gold = ctx.gold != null ? int(ctx.gold) : int(s.gold);
    if (gold < cost.gold) lack.gold = cost.gold - gold;
    for (const [k, v] of Object.entries(cost.mats)) if (int(M[k]) < v) lack[k] = v - int(M[k]);
    if (int(M.raidCore) < cost.raidCore) lack.raidCore = cost.raidCore - int(M.raidCore);
    const heroOk = true; /* 12.56.1 : construire dépend seulement de l'Or et des matériaux */
    return {id, lvl, next, maxed: false, cost, lack, heroOk, ok: heroOk && !Object.keys(lack).length};
  }
  function build(s, id, ctx = {}) {
    const c = buildCheck(s, id, ctx);
    if (!c || !c.ok) return null;
    const M = s.mats;
    s.gold = Math.max(0, int(ctx.gold != null ? ctx.gold : s.gold) - c.cost.gold);
    for (const [k, v] of Object.entries(c.cost.mats)) M[k] = int(M[k]) - v;
    M.raidCore = int(M.raidCore) - c.cost.raidCore;
    s.village[id] = c.next;
    return {id, lvl: c.next, cost: c.cost};
  }
  /* ----- Chaîne de départ (29 déc. 2026) : s.chn = nombre de coffres reçus ; le coffre paie le prochain bâtiment pas encore bâti, dans cet ordre ----- */
  const CHAIN = [['refuge', 'forge', 'house', 'alchemy', 'sanctuary'], ['runes', 'monument']];
  const chainList = s => CHAIN.slice(0, Math.min(CHAIN.length, int(obj(s) ? s.chn : 0))).flat();
  const chainNext = s => chainList(s).find(id => lvOf(s, id) < 1) || '';
  const chainStep = s => { const L = chainList(s); return [L.filter(id => lvOf(s, id) >= 1).length, L.length]; };
  /* Bâtir avec le coffre : la bourse ne bouge pas */
  function chainBuild(s, id) {
    if (!id || chainNext(s) !== id) return null;
    s.village[id] = 1; return {id, lvl: 1, gift: true, cost: buildCost(id, 1)};
  }
  const lvOf = (s, id) => Math.min(BUILD_MAX, int(obj(s.village) ? s.village[id] : 0));
  /* ----- Sous-sol de la Maison (12.138.0) : 4 coffres achetés avec de l'Or et du bois, dès la Maison niveau 2.
     Un coffre acheté = niveau 1 = 10 cases, puis +5 cases par niveau ; son niveau ne dépasse jamais celui de la Maison (170 cases en tout au plus). ----- */
  const CELLAR = {open: 2, n: 4, cost: [null, {gold: 300, wood: 20}, {gold: 250, wood: 15}, {gold: 500, wood: 30}, {gold: 1000, wood: 50}, {gold: 1800, wood: 80}]};
  const cellarOf = s => { const c = obj(s) && obj(s.cellar) && Array.isArray(s.cellar.c) ? s.cellar.c : []; return Array.from({length: CELLAR.n}, (_, i) => Math.max(0, Math.min(BUILD_MAX, int(c[i])))); };
  const cellarCase = lv => lv > 0 ? 10 + 5 * (Math.min(BUILD_MAX, lv) - 1) : 0;
  const cellarSlots = s => cellarOf(s).reduce((a, l) => a + cellarCase(l), 0);
  /* Prochain pas du coffre i : why = 'house' (sous-sol fermé), 'cap' (il faut monter la Maison), 'max' (niveau 5) ; lack = ce qui manque */
  function cellarCheck(s, i, ctx = {}) {
    if (!(i >= 0 && i < CELLAR.n) || !obj(s)) return null;
    const H = lvOf(s, 'house'), lv = cellarOf(s)[i];
    if (lv >= BUILD_MAX) return {i, lv, next: null, cost: null, lack: {}, ok: false, why: 'max'};
    const next = lv + 1, cost = CELLAR.cost[next], lack = {};
    if (H < CELLAR.open) return {i, lv, next, cost, lack, ok: false, why: 'house', need: CELLAR.open};
    if (next > H) return {i, lv, next, cost, lack, ok: false, why: 'cap', need: next};
    const gold = ctx.gold != null ? int(ctx.gold) : int(s.gold), wood = int(obj(s.mats) ? s.mats.wood : 0);
    if (gold < cost.gold) lack.gold = cost.gold - gold;
    if (wood < cost.wood) lack.wood = cost.wood - wood;
    return {i, lv, next, cost, lack, ok: !Object.keys(lack).length, why: ''};
  }
  function cellarUp(s, i, ctx = {}) {
    const c = cellarCheck(s, i, ctx);
    if (!c || !c.ok) return null;
    s.gold = Math.max(0, int(ctx.gold != null ? ctx.gold : s.gold) - c.cost.gold);
    s.mats = obj(s.mats) ? s.mats : {}; s.mats.wood = int(s.mats.wood) - c.cost.wood;
    const lv = cellarOf(s); lv[i] = c.next; s.cellar = {...(obj(s.cellar) ? s.cellar : {}), c: lv};
    return {i, lv: c.next, cost: c.cost, slots: cellarCase(c.next)};
  }

  /* ----- Effets des niveaux (ce que la fenêtre de construction annonce : chaque chiffre est appliqué quelque part) ----- */
  const FORGE_CAP = [0, 4, 6, 8, 10, 10];
  const forgeFor = top => FORGE_CAP.findIndex(c => c >= Math.min(10, top));
  const RUNE_SLOTS = [0, 1, 1, 2, 2, 3], RUNE_POW = [0, 1, 1, 2, 2, 3];
  const SHOP_SIZE = [0, 2, 3, 3, 4, 4], CORE_BONUS = [0, 0, 1, 1, 2, 2];
  const fx = s => {
    const L = id => lvOf(s, id);
    return {
      presets: L('house'),
      forgeCap: FORGE_CAP[L('forge')], forgeDisc: L('forge') >= 5 ? .2 : 0, recycle: L('forge') >= 2 ? (L('forge') >= 4 ? .75 : .5) : 0, shopSize: SHOP_SIZE[L('forge')],
      alchemy: L('alchemy'), alchDisc: L('alchemy') >= 5 ? .2 : 0,
      runeSlots: RUNE_SLOTS[L('runes')], runePow: RUNE_POW[L('runes')],
      bless: L('sanctuary'), blessMs: L('sanctuary') >= 3 ? 2 * BLESS_MS : BLESS_MS, blessN: L('sanctuary') >= 5 ? 2 : 1,
      startGold: L('house') >= 3 ? 5 : 0, trophy: L('house') >= 4, weekKey: L('house') >= 5, raidGoal: L('monument') >= 1, raidDmg: L('monument') >= 3 ? .1 : 0, raidChest: L('monument') >= 5,
      expe: L('refuge') >= 2, expeUp: L('refuge') >= 4, sup: L('refuge') >= 3 ? .5 : 0, first: L('refuge') >= 5,
      famMul: L('refuge') ? 1 + .1 * (L('refuge') - 1) : 1,
      coreBonus: CORE_BONUS[L('monument')]
    };
  };
  /* Textes des bénéfices par niveau [fr, en] */
  const BEN = {
    house: [null, ['Coffre de 10 cases, équipement et 1 équipement enregistré', '10-slot Chest, gear and 1 build slot'], ['Coffre de 20 cases, 2 équipements enregistrés, le sous-sol s’ouvre', '20-slot Chest, 2 build slots, the cellar opens'], ['Coffre de 30 cases, 3 équipements enregistrés, coffres du sous-sol niv. 3, +5 Or à ta 1re descente après une séance', '30-slot Chest, 3 build slots, cellar chests lv. 3, +5 Gold on your first run after a workout'], ['Coffre de 40 cases, 4 équipements enregistrés, coffres du sous-sol niv. 4, 1 trophée exposé (PV max)', '40-slot Chest, 4 build slots, cellar chests lv. 4, 1 trophy on display (max HP)'], ['Coffre de 50 cases, 5 équipements enregistrés, coffres du sous-sol niv. 5, 1 Clé par semaine si tu atteins ton objectif de séances', '50-slot Chest, 5 build slots, cellar chests lv. 5, 1 Key a week when you reach your workout goal']], /* 12.134.0 : place du Coffre = 10 × niveau (gear.js) ; 12.138.0 : sous-sol (CELLAR) */
    forge: [null, ['Fabrication d’objets, améliorations jusqu’à +4, boutique de 2 objets', 'Item crafting, upgrades up to +4, 2-item shop'], ['Améliorations jusqu’à +6, recyclage (50 % des matériaux), boutique de 3 objets, meilleures raretés', 'Upgrades up to +6, recycling (50% of materials), 3-item shop, better rarities'], ['Améliorations jusqu’à +8, meilleures raretés', 'Upgrades up to +8, better rarities'], ['Améliorations jusqu’à +10, recyclage à 75 %, boutique de 4 objets, meilleures raretés', 'Upgrades up to +10, 75% recycling, 4-item shop, better rarities'], ['Améliorations 20 % moins chères, meilleures raretés', 'Upgrades 20% cheaper, better rarities']],
alchemy: [null, ['Potion de soin et Potion de second souffle', 'Healing potion and Second wind potion'], ['Potion de main large, Encens de la forge, Huile de sertissage', 'Wide hand potion, Forge incense, Setting oil'], ['Potion de fortune', 'Fortune potion'], ['Potion de fureur', 'Fury potion'], ['Potion de pureté, et tout l’Alambic 20 % moins cher', 'Purity potion, and a 20% cheaper Alembic']],
    runes: [null, ['1 Gemme sertie sur ton arme', '1 Gem set in your weapon'], ['Gemmes moins chères à tailler', 'Gems cheaper to cut'], ['Jusqu’à 2 Gemmes (selon les emplacements de ton arme), Gemmes Rares, un retrait raté se relance', 'Up to 2 Gems (depending on your weapon’s slots), Rare Gems, a failed removal is rerolled'], ['Gemmes moins chères à tailler, fusion de 3 Gemmes', 'Gems cheaper to cut, fusing 3 Gems'], ['Jusqu’à 3 Gemmes (selon les emplacements de ton arme), retrait plus sûr', 'Up to 3 Gems (depending on your weapon’s slots), safer removal']],
    sanctuary: [null, ['Pierres d’âme, Bénédiction de la Forge', 'Soul stones, Forge blessing'], ['Bénédiction de la Sève', 'Sap blessing'], ['Bénédiction du Lien ; tes bénédictions durent 48 h', 'Bond blessing; your blessings last 48 hours'], ['Bénédiction de la Garde', 'Guard blessing'], ['Bénédiction de Fortune ; 2 bénédictions à la fois', 'Fortune blessing; 2 blessings at once']],
    refuge: [null, ['Tes familiers et leur progression', 'Your familiars and their progress'], ['Une expédition par jour après une séance, +10 % d’XP de familier', 'One expedition a day after a workout, +10% familiar XP'], ['Un 2e familier en soutien au Donjon (à 50 %), +20 % d’XP de familier', 'A 2nd familiar supports you in the Dungeon (at 50%), +20% familiar XP'], ['Meilleur butin d’expédition, +30 % d’XP de familier', 'Better expedition loot, +30% familiar XP'], ['Tes familiers bloquent le 1er coup de chaque descente, +40 % d’XP de familier', 'Your familiars block the 1st hit of each run, +40% familiar XP']],
    monument: [null, ['Un objectif de raid chaque semaine', 'A raid goal every week'], ['+1 Cœur de raid par raid vaincu', '+1 Raid core per raid won'], ['+10 % de dégâts au raid', '+10% raid damage'], ['+2 Cœurs de raid par raid vaincu', '+2 Raid cores per raid won'], ['Un coffre chaque semaine où tu participes au raid', 'A chest every week you take part in the raid']] /* 12.134.0 : CORE_BONUS (niv. 2 et 4) ; objectif, dégâts et coffre : src/js/village/effets.js */
  };

  /* ----- Expédition du Refuge (niveau 2) : un familier part 4 h chercher un matériau, une fois par jour, seulement après une séance ou un cardio du jour.
     s.expe = {d: jour du départ, sp, to, at: départ (ms), l: niveau du Refuge au départ} ; après la récolte : {d, ok: 1}. ----- */
  const EXPE_MS = 4 * 3600e3;
  const EXPE = {
    wood: {n: ['Bois d’Ambre', 'Amber Woods'], m: {wood: 8}, up: {wood: 12, ore: 3, herb: 3}},
    ore: {n: ['Vieille Carrière', 'Old Quarry'], m: {ore: 14}, up: {ore: 20, wood: 3, herb: 3}},
    herb: {n: ['Prés de Brume', 'Misty Meadows'], m: {herb: 8}, up: {herb: 12, ore: 3, wood: 3}}
  };
  const expeLoot = (to, lvl) => EXPE[to] ? (int(lvl) >= 4 ? EXPE[to].up : EXPE[to].m) : null;
  /* why : lv (Refuge trop bas), out (en route), done (déjà faite aujourd'hui), train (pas encore d'entraînement), '' = on peut partir */
  function expeState(s, day, trained, now = Date.now()) {
    const e = obj(s.expe) ? s.expe : {}, L = lvOf(s, 'refuge'), run = !e.ok && !!EXPE[e.to], at = Math.min(+e.at || 0, now);
    const left = run ? Math.max(0, at + EXPE_MS - now) : 0;
    return {lvl: L, run, back: run && !left, left, pct: run ? Math.min(1, (now - at) / EXPE_MS) : 0, sp: run ? e.sp : '', to: run ? e.to : '', loot: run ? expeLoot(e.to, e.l) : null,
      why: run ? 'out' : L < 2 ? 'lv' : e.d === day ? 'done' : !trained ? 'train' : ''};
  }
  function expeGo(s, to, sp, day, trained, now = Date.now()) {
    if (!EXPE[to] || !(obj(s.comp) && obj(s.comp.own) && s.comp.own[sp]) || expeState(s, day, trained, now).why) return false;
    s.expe = {d: day, sp, to, at: now, l: lvOf(s, 'refuge')}; return true;
  }
  function expeTake(s, now = Date.now()) { /* rend les matériaux à verser, une seule fois */
    const E = expeState(s, '', true, now); if (!E.back) return null;
    s.expe = {d: s.expe.d, ok: 1}; return {sp: E.sp, to: E.to, mats: {...E.loot}};
  }

  /* ----- Équipement : armures (PV max au Donjon) et anneaux (critique ou Or de fin de run) ----- */
  const GEAR = {
    /* Phase 3.1 : chaque modèle a un poids (w), une classe de poids pour les armures (wt : l léger, m moyen, h lourd), un effet propre (imp)
       et, pour les anneaux, son effet de base (kind). hp, crit, pay, gold, ore, forge : anciens chiffres (objets d'avant la Phase 3 et vieille boutique). */
    cuir: {slot: 'armor', n: ['Veste de cuir', 'Leather jacket'], hp: .04, gold: 150, ore: 20, forge: 1, w: 5, wt: 'l', imp: {crit: .02}},
    rodeur: {slot: 'armor', n: ['Tunique de rôdeur', 'Ranger’s tunic'], w: 4, wt: 'l', imp: {pay: .05}},
    robe: {slot: 'armor', n: ['Robe d’arcaniste', 'Arcanist robe'], w: 3, wt: 'l', imp: {heal: .05}},
    maille: {slot: 'armor', n: ['Cotte de mailles', 'Chainmail'], hp: .06, gold: 300, ore: 40, forge: 1, w: 9, wt: 'm', imp: {hp: .02}},
    brigandine: {slot: 'armor', n: ['Brigandine', 'Brigandine'], w: 10, wt: 'm', imp: {parry: .08}},
    ecailles: {slot: 'armor', n: ['Armure d’écailles', 'Scale armor'], hp: .08, gold: 550, ore: 70, forge: 3, w: 11, wt: 'm', imp: {shield0: .04}},
    plates: {slot: 'armor', n: ['Armure de plates', 'Plate armor'], hp: .10, gold: 900, ore: 110, forge: 4, w: 15, wt: 'h', imp: {hp: .03}},
    harnois: {slot: 'armor', n: ['Harnois runique', 'Runic harness'], hp: .12, gold: 1400, ore: 160, forge: 5, w: 18, wt: 'h', imp: {shield0: .06}},
    colosse: {slot: 'armor', n: ['Armure du colosse', 'Colossus armor'], w: 17, wt: 'h', imp: {parry: .15}},
    cuivre: {slot: 'ring', mat: 'wood', n: ['Anneau de cuivre', 'Copper ring'], crit: .02, gold: 120, ore: 15, forge: 1, w: 0, kind: 'crit', imp: {}},
    jade: {slot: 'ring', mat: 'herb', n: ['Anneau de jade', 'Jade ring'], pay: .05, gold: 200, ore: 25, forge: 1, w: 0, kind: 'pay', imp: {}},
    argent: {slot: 'ring', mat: 'ore', n: ['Anneau d’argent', 'Silver ring'], crit: .03, gold: 350, ore: 45, forge: 3, w: 1, kind: 'crit', imp: {parry: .05}},
    onyx: {slot: 'ring', mat: 'ore', n: ['Anneau d’onyx', 'Onyx ring'], pay: .10, gold: 600, ore: 70, forge: 4, w: 1, kind: 'pay', imp: {shield0: .03}},
    saphir: {slot: 'ring', mat: 'ore', n: ['Anneau de saphir', 'Sapphire ring'], crit: .05, gold: 900, ore: 100, forge: 5, w: 1, kind: 'crit', imp: {first: 1}},
    rubis: {slot: 'ring', mat: 'wood', n: ['Anneau de rubis', 'Ruby ring'], w: 0, kind: 'dmg', imp: {}},
    emeraude: {slot: 'ring', mat: 'herb', n: ['Anneau d’émeraude', 'Emerald ring'], w: 0, kind: 'heal', imp: {}},
    grenat: {slot: 'ring', mat: 'wood', n: ['Anneau de grenat', 'Garnet ring'], w: 1, kind: 'bleed', imp: {}}
  };
  const gearMul = lv => 1 + .08 * Math.min(10, int(lv));
  /* Amélioration de +lv à +lv+1 : éclats et Or (Forge niveau 5 : −20 %) */
  const upCost = (lv, disc = 0) => ({ore: Math.round(20 * (lv + 1) * (1 - disc)), gold: Math.round(15 * (lv + 1) * (1 - disc))});
  /* Recyclage : une part des éclats d'achat et d'amélioration */
  function recycleValue(item, rate) {
    const g = GEAR[item && item.k]; if (!g || !rate) return 0;
    let ore = g.ore; for (let l = 0; l < int(item.lv); l++) ore += upCost(l).ore;
    return Math.floor(ore * rate);
  }
  /* Boutique de la Forge : rotation chaque semaine, déterministe */
  function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  /* ----- Gemmes d'arme (Atelier des Gemmes ; clés internes « runes » gardées pour les sauvegardes) ----- */
  const RUNES = {
    crit: {n: ['Gemme de critique', 'Crit Gem'], ore: 30, herb: 10, gold: 120},
    bleed: {n: ['Gemme de saignement', 'Bleed Gem'], ore: 30, herb: 10, gold: 120},
    burn: {n: ['Gemme de brûlure', 'Burn Gem'], ore: 30, herb: 10, gold: 120},
    vamp: {n: ['Gemme de vampirisme', 'Vampirism Gem'], ore: 30, herb: 10, gold: 120}
  };
  /* Effet au Donjon d'une Rune de puissance p */
  const RUNE_FX = {crit: p => ({crit: .03 * p}), bleed: p => ({bleed: 4 * p}), burn: p => ({dmg: .04 * p}), vamp: p => ({heal: .05 * p})};
  /* Phase 3.4 : rareté des Gemmes (Commune, Rare, Épique, Légendaire = index RAR 0, 2, 3, 4). Clé : « crit » (Commune) ou « crit_3 » ;
     stock : s.inv['rune_' + clé] ; sur l'arme : w.runes = [clé…]. Effet = RUNE_FX(puissance de l'Atelier × GEM_M). */
  const GEM_R = [0, 2, 3, 4], GEM_M = {0: 1, 2: 1.35, 3: 1.75, 4: 2.25}, GEM_MAX = 9;
  const gemKey = (k, r) => int(r) ? `${k}_${int(r)}` : k;
  const gemParse = e => { const [k, r] = String(e || '').split('_'); return RUNES[k] && GEM_M[int(r)] ? {k, r: int(r)} : null; };
  const nextGem = r => GEM_R[GEM_R.indexOf(int(r)) + 1];
  /* Retrait d'une Gemme sertie : coût en Or, puis un dé à 6 faces (comme le dé des coffres) : la Gemme casse sur un résultat ≤ seuil.
     Seuil selon la rareté (Commune 1, Rare 2, Épique 3, Légendaire 4), −1 à l'Atelier niv. 5 ; Atelier niv. 3 : un échec se relance une fois.
     Huile de sertissage (Alchimiste) : aucun dé. Casse : une part des matériaux revient. */
  const GEM_BRK = {0: 1, 2: 2, 3: 3, 4: 4};
  const gemNeed = (r, lvl) => Math.max(0, (GEM_BRK[int(r)] || 1) - (int(lvl) >= 5 ? 1 : 0));
  const gemReroll = lvl => int(lvl) >= 3;
  const gemRisk = (r, lvl) => { const p = gemNeed(r, lvl) / 6; return Math.round((gemReroll(lvl) ? p * p : p) * 100) / 100; };
  const gemRemoveCost = r => ({gold: {0: 25, 2: 50, 3: 90, 4: 140}[int(r)] || 25});
  const gemShards = (k, r) => { const m = 1 + GEM_R.indexOf(int(r)), R = RUNES[k] || RUNES.crit; return {ore: Math.round(R.ore * .4 * m), herb: Math.round(R.herb * .4 * m)}; };
  /* Fusion (Atelier niv. 4) : 3 Gemmes identiques → 1 de la rareté suivante */
  const GEM_FUSE_LV = 4, GEM_FUSE_N = 3;
  const fuseCost = r => ({gold: {0: 80, 2: 160, 3: 300}[int(r)] || 0});
  /* Taille : Commune dès le niv. 1, Rare dès le niv. 3 (3 fois le prix) */
  const GEM_RARE_LV = 3;
  /* Butin : chance d'une Gemme et rareté (Commune, Rare, Épique, Légendaire) */
  const GEM_LOOT = {dungeon: [58, 30, 9, 3], raid: [0, 60, 30, 10]};
  const rollGem = (rng, w) => { const ks = Object.keys(RUNES); return {k: ks[Math.floor(rng() * ks.length)], r: GEM_R[pickW(rng, w)]}; };
  const gemCount = (s, k, r) => int(obj(s && s.inv) ? s.inv['rune_' + gemKey(k, r)] : 0);
  const runeCost = (k, lvl) => { const r = RUNES[k], d = lvl >= 4 ? .3 : lvl >= 2 ? .15 : 0; return {ore: Math.round(r.ore * (1 - d)), herb: Math.round(r.herb * (1 - d)), gold: Math.round(r.gold * (1 - d))}; };
  /* ----- Bénédictions du Sanctuaire (24 h, 48 h au niv. 3 ; une à la fois, deux au niv. 5). s.bless = {id, until, id2, until2} ; un appareil pas à jour ne lit que la première ----- */
  const BLESS = {
    forge: {lv: 1, n: ['Bénédiction de la Forge', 'Forge blessing'], d: ['+50 % d’éclats de forge gagnés par tes activités', '+50% forge shards from your activities'], gold: 60, herb: 8},
    seve: {lv: 2, n: ['Bénédiction de la Sève', 'Sap blessing'], d: ['+50 % de bois et d’herbes gagnés par tes activités', '+50% wood and herbs from your activities'], gold: 80, herb: 10},
    lien: {lv: 3, n: ['Bénédiction du Lien', 'Bond blessing'], d: ['+50 % d’XP de familier', '+50% familiar XP'], gold: 100, herb: 14},
    garde: {lv: 4, n: ['Bénédiction de la Garde', 'Guard blessing'], d: ['+10 % de PV max au Donjon et au raid', '+10% max HP in the Dungeon and the raid'], gold: 150, herb: 20},
    fortune: {lv: 5, n: ['Bénédiction de Fortune', 'Fortune blessing'], d: ['+25 % d’Or en fin de descente au Donjon', '+25% Gold at the end of a Dungeon run'], gold: 200, herb: 30}
  };
  const BLESS_MS = 24 * 3600e3;
  const blessAll = (s, now = Date.now()) => { const b = obj(s.bless) ? s.bless : {}, L = []; if (BLESS[b.id] && +b.until > now) L.push({id: b.id, until: +b.until}); if (BLESS[b.id2] && +b.until2 > now && b.id2 !== b.id) L.push({id: b.id2, until: +b.until2}); return L; };
  const blessHas = (s, id, now = Date.now()) => blessAll(s, now).some(x => x.id === id);
  const blessOn = (s, now = Date.now()) => (blessAll(s, now)[0] || {id: ''}).id;
  /* Celle que la nouvelle remplacera (la plus proche de sa fin), '' s'il reste une place */
  const blessOut = (s, id, now = Date.now()) => { const L = blessAll(s, now); return L.some(x => x.id === id) || L.length < fx(s).blessN ? '' : L.slice().sort((a, b) => a.until - b.until)[0].id; };
  function blessSet(s, id, now = Date.now()) {
    if (!BLESS[id]) return false; const out = blessOut(s, id, now), L = blessAll(s, now).filter(x => x.id !== id && x.id !== out); L.unshift({id, until: now + fx(s).blessMs});
    s.bless = {id: L[0].id, until: L[0].until, ...(L[1] ? {id2: L[1].id, until2: L[1].until} : {})}; return true;
  }
  /* Multiplicateurs des récompenses d'activité (Refuge + bénédiction) */
  function actBoost(s, now = Date.now()) {
    const b = k => blessHas(s, k, now), F = fx(s);
    return {ore: b('forge') ? 1.5 : 1, wood: b('seve') ? 1.5 : 1, herb: b('seve') ? 1.5 : 1, fam: F.famMul * (b('lien') ? 1.5 : 1)};
  }
  /* Emplacements de Gemme utilisables sur l'arme : ceux de l'objet (1 à 3 selon la rareté), plafonnés par l'Atelier */
  const gemSlots = (s, w) => Math.min(fx(s).runeSlots, Math.max(1, int(w && w.gs) || 1));
  /* Bonus d'équipement au Donjon : armure, anneau, arme (type et rareté), Gemmes de l'arme équipée, bénédiction */
  function gearFx(s, now = Date.now()) {
    const I = obj(s.inv) ? s.inv : {}, E = obj(I.equipped) ? I.equipped : {}, out = {hp: 0, crit: 0, pay: 0, dmg: 0, bleed: 0, heal: 0, brk: 0, parry: 0, poison: 0, first: 0, wb: 0, roll1: 0, cdm: 0, shield0: 0};
    const add = f => { for (const [k, v] of Object.entries(f)) if (k in out) out[k] += v; };
    for (const slot of ['armor', 'ring']) {
      const it = (obj(I[bagOf(slot)]) ? I[bagOf(slot)] : {})[E[slot]], g = it && GEAR[it.k];
      if (!g || g.slot !== slot) continue;
      if (it.r != null) add(itemFx(it)); else for (const k of ['hp', 'crit', 'pay']) if (g[k]) out[k] += g[k] * gearMul(it.lv);
    }
    const w = obj(I.weapons) && E.weapon ? I.weapons[E.weapon] : null;
    if (w && w.t) add(itemFx(w));
    const p = fx(s).runePow;
    if (w && Array.isArray(w.runes) && p) for (const e of w.runes.slice(0, gemSlots(s, w))) { const g = gemParse(e); if (g) for (const [k, v] of Object.entries(RUNE_FX[g.k](p * GEM_M[g.r]))) out[k] += v; }
    if (blessHas(s, 'garde', now)) out.hp += .1;
    if (blessHas(s, 'fortune', now)) out.pay += .25;
    out.first = out.first ? 1 : 0; out.bleed = Math.round(out.bleed); out.poison = Math.round(out.poison);
    out.roll1 = Math.max(-1, Math.min(2, Math.round(out.roll1))); out.cdm = out.cdm ? 1 : 0; out.shield0 = Math.max(0, Math.min(.3, out.shield0));
    for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 1000) / 1000;
    return out;
  }
  /* ----- Phase 3 : objets (armes de butin, armures, anneaux) avec rareté, niveau d'objet (1 à 60) et amélioration (+0 à +10) -----
     Arme de butin : s.inv.weapons[id] = {t, s, r, il, lv, runes?, at} (une arme de record garde {lv, runes} sous son nom d'exercice).
     Armure, anneau : s.inv.armors|rings[id] = {k, r, il, lv, at}. Puissance P = (0,6 + 0,02 × il) × rareté × (1 + 0,08 × lv). */
  const RAR = [
    {k: 'c', n: ['Commun', 'Common'], c: '#a1a1aa', m: 1},
    {k: 'u', n: ['Peu commun', 'Uncommon'], c: '#4ade80', m: 1.25},
    {k: 'r', n: ['Rare', 'Rare'], c: '#60a5fa', m: 1.55},
    {k: 'e', n: ['Épique', 'Epic'], c: '#c084fc', m: 1.9},
    {k: 'l', n: ['Légendaire', 'Legendary'], c: '#f5a524', m: 2.4}
  ];
  const IL_MAX = 60, BAG_MAX = 60;
  const r3 = v => Math.round(v * 1000) / 1000;
  /* 6 types d'armes : nom par sous-type, icône, compétence d'arme au Donjon (atk) et élément de l'Arsenal (el), matériau principal */
  const WTYPE = {
    heavy: {g: ['Arme lourde', 'Heavy weapon'], n: [['Marteau', 'Hammer'], ['Épée lourde', 'Greatsword'], ['Hache', 'Axe']], ic: 'hammer', atk: ['f', 'f', 't'], el: 'feu', mat: 'ore',
      d: ['Au Donjon : une face Fauchage (frappe tous les ennemis) sur ton premier dé, et des Épées et Fauchages plus forts.', 'In the Dungeon: a Cleave face (hits every enemy) on your first die, and stronger Swords and Cleaves.'],
      fx: P => ({dmg: .02 * P, brk: Math.min(.5, .06 * P)})},
    daggers: {g: ['Dagues', 'Daggers'], n: [['Dagues', 'Daggers']], ic: 'swords', atk: ['g'], el: 'gla', mat: 'ore',
      d: ['Au Donjon : une face Double frappe (deux coups) sur ton premier dé, des Épées plus fortes et du Poison.', 'In the Dungeon: a Double Strike face (two hits) on your first die, stronger Swords and Poison.'],
      fx: P => ({crit: .012 * P, bleed: Math.round(1.5 * P)})},
    spear: {g: ['Lance', 'Spear'], n: [['Lance', 'Spear']], ic: 'spear', atk: ['l'], el: 'fou', mat: 'ore',
      d: ['Au Donjon : une face Estoc de 2 points (ignore la Garde) sur ton premier dé, et des Épées plus fortes.', 'In the Dungeon: a 2-point Thrust face (ignores Guard) on your first die, and stronger Swords.'],
      fx: P => ({dmg: .01 * P, brk: Math.min(.7, .1 * P)})},
    bow: {g: ['Arc', 'Bow'], n: [['Arc', 'Bow']], ic: 'bow', atk: ['v'], el: 'ven', mat: 'wood',
      d: ['Au Donjon : une face Épée de 2 points sur ton premier dé, et des Épées plus fortes.', 'In the Dungeon: a 2-point Sword face on your first die, and stronger Swords.'],
      fx: P => ({crit: .015 * P, first: 1})},
    staff: {g: ['Bâton', 'Staff'], n: [['Bâton', 'Staff']], ic: 'wand', atk: ['a'], el: '', mat: 'wood',
      d: ['Au Donjon : une face Poison de 2 points sur ton premier dé, des Épées plus fortes et du Poison.', 'In the Dungeon: a 2-point Poison face on your first die, stronger Swords and Poison.'],
      fx: P => ({dmg: .03 * P, poison: Math.round(2 * P)})},
    shield: {g: ['Épée et bouclier', 'Sword and shield'], n: [['Épée et bouclier', 'Sword and shield']], ic: 'shield', atk: ['b'], el: '', mat: 'ore',
      d: ['Au Donjon : une face Bouclier de 2 points sur ton premier dé, plus de PV max et des Boucliers plus forts.', 'In the Dungeon: a 2-point Shield face on your first die, more max HP and stronger Shields.'],
      fx: P => ({hp: .025 * P, parry: .06 * P})}
  };
  const WTYPES = Object.keys(WTYPE);
  /* Type de l'arme de départ selon l'élément de l'ancienne arme de record portée (Phase 3.0) */
  const EL_TYPE = {feu: ['heavy', 0], ter: ['heavy', 2], gla: ['daggers', 0], fou: ['spear', 0], ven: ['bow', 0], '': ['shield', 0]};
  /* ----- Phase 3.1 : le catalogue. 6 modèles par type d'arme (36), 9 armures (3 légères, 3 moyennes, 3 lourdes), 8 anneaux.
     Chaque modèle : nom, compétence d'arme (atk), poids (w, servira aux paliers de charge en 3.3) et effet propre (imp), fixe.
     Clés d'effet : wb, dmg, crit, hp, parry, brk, bleed, poison, heal, pay, first (1er coup critique), roll1 (+Relance au 1er tour),
     cdm (12.131.0 : la face de l'arme gagne 1 point au Donjon), shield0 (Bouclier de départ, part des PV max), dodge (Esquive : dégâts subis réduits), fam (familier).
     Au Donjon, arena-engine.js gearFx les ramène à des multiplicateurs (Épées, Boucliers, Soins, Poison, familier) ; gear.js fxText affiche ce résultat. */
  const MODELS = {
    forgeron: {t: 'heavy', atk: 'f', w: 8, n: ['Marteau de forgeron', 'Smith’s hammer'], imp: {brk: .1}},
    masse: {t: 'heavy', atk: 'f', w: 9, n: ['Masse cloutée', 'Spiked mace'], imp: {bleed: 3}},
    epeelourde: {t: 'heavy', atk: 'f', w: 10, n: ['Épée lourde', 'Greatsword'], imp: {dmg: .06}},
    hache: {t: 'heavy', atk: 't', w: 9, n: ['Hache de guerre', 'War axe'], imp: {crit: .03}},
    runique: {t: 'heavy', atk: 'f', w: 12, n: ['Marteau runique', 'Runic hammer'], imp: {shield0: .05}},
    bourreau: {t: 'heavy', atk: 't', w: 13, n: ['Hache du bourreau', 'Executioner’s axe'], imp: {first: 1}},
    voleur: {t: 'daggers', atk: 'g', w: 2, n: ['Dagues de voleur', 'Thief’s daggers'], imp: {pay: .05}},
    crocs: {t: 'daggers', atk: 'g', w: 3, n: ['Crocs jumeaux', 'Twin fangs'], imp: {bleed: 4}},
    vent: {t: 'daggers', atk: 'g', w: 2, n: ['Lames du vent', 'Wind blades'], imp: {roll1: 1}},
    venin: {t: 'daggers', atk: 'g', w: 3, n: ['Dagues venimeuses', 'Venom daggers'], imp: {poison: 3}},
    ombre: {t: 'daggers', atk: 'g', w: 3, n: ['Kriss de l’ombre', 'Shadow kris'], imp: {crit: .04}},
    chasse: {t: 'daggers', atk: 'g', w: 4, n: ['Lames de chasse', 'Hunting blades'], imp: {first: 1}},
    epieu: {t: 'spear', atk: 'l', w: 6, n: ['Épieu', 'Boar spear'], imp: {brk: .1}},
    pique: {t: 'spear', atk: 'l', w: 8, n: ['Pique de garde', 'Guard pike'], imp: {parry: .1}},
    cavalerie: {t: 'spear', atk: 'l', w: 9, n: ['Lance de cavalerie', 'Cavalry lance'], imp: {dmg: .06}},
    trident: {t: 'spear', atk: 'l', w: 7, n: ['Trident', 'Trident'], imp: {bleed: 3}},
    hallebarde: {t: 'spear', atk: 'l', w: 10, n: ['Hallebarde', 'Halberd'], imp: {brk: .12}},
    lancerune: {t: 'spear', atk: 'l', w: 8, n: ['Lance runique', 'Runic spear'], imp: {crit: .03}},
    court: {t: 'bow', atk: 'v', w: 3, n: ['Arc court', 'Short bow'], imp: {roll1: 1}},
    long: {t: 'bow', atk: 'v', w: 5, n: ['Arc long', 'Longbow'], imp: {crit: .03}},
    arbalete: {t: 'bow', atk: 'v', w: 7, n: ['Arbalète', 'Crossbow'], imp: {brk: .15}},
    composite: {t: 'bow', atk: 'v', w: 4, n: ['Arc composite', 'Composite bow'], imp: {dmg: .05}},
    chasseur: {t: 'bow', atk: 'v', w: 4, n: ['Arc du chasseur', 'Hunter’s bow'], imp: {bleed: 3}},
    marais: {t: 'bow', atk: 'v', w: 4, n: ['Arc des marais', 'Marsh bow'], imp: {poison: 3}},
    pelerin: {t: 'staff', atk: 'a', w: 5, n: ['Bâton de pèlerin', 'Pilgrim’s staff'], imp: {heal: .05}},
    braise: {t: 'staff', atk: 'a', w: 5, n: ['Bâton de braise', 'Ember staff'], imp: {dmg: .06}},
    vipere: {t: 'staff', atk: 'a', w: 5, n: ['Bâton de la vipère', 'Viper staff'], imp: {poison: 4}},
    sceptre: {t: 'staff', atk: 'a', w: 4, n: ['Sceptre runique', 'Runic scepter'], imp: {cdm: 1}},
    ermite: {t: 'staff', atk: 'a', w: 6, n: ['Bourdon de l’ermite', 'Hermit’s staff'], imp: {shield0: .05}},
    etoile: {t: 'staff', atk: 'a', w: 3, n: ['Baguette d’étoile', 'Star wand'], imp: {crit: .03}},
    glaive: {t: 'shield', atk: 'b', w: 9, n: ['Glaive et rondache', 'Gladius and buckler'], imp: {parry: .1}},
    ecu: {t: 'shield', atk: 'b', w: 10, n: ['Épée et écu', 'Sword and kite shield'], imp: {hp: .04}},
    rapiere: {t: 'shield', atk: 'b', w: 7, n: ['Rapière et targe', 'Rapier and targe'], imp: {crit: .03}},
    pavois: {t: 'shield', atk: 'b', w: 14, n: ['Épée et pavois', 'Sword and tower shield'], imp: {shield0: .08}},
    pointes: {t: 'shield', atk: 'b', w: 11, n: ['Lame et bouclier à pointes', 'Blade and spiked shield'], imp: {bleed: 3}},
    bastion: {t: 'shield', atk: 'b', w: 12, n: ['Épée bâtarde et bouclier runique', 'Bastard sword and rune shield'], imp: {cdm: 1}}
  };
  const MODELS_OF = t => Object.keys(MODELS).filter(k => MODELS[k].t === t);
  /* Modèle d'une arme d'avant la 3.1 (type + sous-type) : Marteau, Épée lourde, Hache ; sinon le 1er modèle du type */
  const OLD_MODEL = {heavy: ['forgeron', 'epeelourde', 'hache'], daggers: ['voleur'], spear: ['epieu'], bow: ['court'], staff: ['pelerin'], shield: ['glaive']};
  const ARMORS = Object.keys(GEAR).filter(k => GEAR[k].slot === 'armor'), RINGS_ALL = Object.keys(GEAR).filter(k => GEAR[k].slot === 'ring');
  const RINGS = {crit: RINGS_ALL.filter(k => GEAR[k].kind === 'crit'), pay: RINGS_ALL.filter(k => GEAR[k].kind === 'pay')};
  const ringKind = k => (GEAR[k] && GEAR[k].kind) || 'crit';
  /* 12.259.0, choix du propriétaire : un anneau ne compte plus dans le Puits (sinon le Donjon devient trop facile). L'anneau porté donne
     plus d'un seul matériau à chaque gain : bois (cuivre, rubis, grenat), herbes (jade, émeraude), éclats de forge (argent, onyx, saphir). */
  const RING_MAT_P = [.10, .20, .30, .40, .50];
  const ringMat = it => { const g = obj(it) && GEAR[it.k]; return g && g.slot === 'ring' && g.mat ? {k: g.mat, p: RING_MAT_P[Math.max(0, Math.min(4, int(it.r)))]} : null; };
  const ARMOR_W = {l: .7, m: 1, h: 1.35};
  const RING_BASE = {crit: .02, pay: .05, dmg: .02, heal: .02, bleed: 1.2};
  /* Rareté : nombre d'enchantements et d'emplacements de Gemme (Commun → Légendaire) ; un Légendaire a aussi un effet unique */
  const ENCH_N = [0, 1, 1, 2, 3], GEM_N = [1, 1, 2, 2, 3];
  /* Enchantements : valeur de base × tirage (0,75 à 1,25, gardé dans l'objet) × (0,8 + niveau d'objet / 150) */
  const ENCH = {dmg: .04, crit: .03, hp: .04, parry: .08, brk: .08, bleed: 3, poison: 3, heal: .04, pay: .06, shield0: .04};
  const ENCH_K = Object.keys(ENCH);
  /* Effets uniques des Légendaires (un tiré au hasard) */
  const LEGEND = {
    elan: {n: ['Fougue', 'Verve'], fx: {roll1: 1, dmg: .05}}, vivacite: {n: ['Vivacité', 'Quickness'], fx: {roll1: 1}},
    rempart: {n: ['Égide', 'Aegis'], fx: {shield0: .1}}, execution: {n: ['Coup de grâce', 'Coup de grâce'], fx: {first: 1, crit: .03}},
    hate: {n: ['Hâte', 'Haste'], fx: {cdm: 1}}, saignee: {n: ['Saignée', 'Bloodletting'], fx: {bleed: 6}}
  };
  const LEGEND_K = Object.keys(LEGEND);
  /* Phase 3.2 : enchantements Maudits (un au plus par objet, champ cu = [clé, tirage]). Gros bonus (× tirage × niveau d'objet, comme
     un enchantement) contre un malus fixe, toujours sur de vrais leviers du Donjon. Viennent du butin (Peu commun et mieux) ou du rituel
     du Sanctuaire (niv. 2) ; la purification (niv. 1) les retire. */
  const CURSE = {
    sang: {n: ['Soif de sang', 'Bloodthirst'], up: {dmg: .18}, down: {hp: -.08}},
    fureur: {n: ['Fureur aveugle', 'Blind fury'], up: {crit: .15}, down: {parry: -.12}},
    fievre: {n: ['Fièvre noire', 'Black fever'], up: {poison: 8, dmg: .08}, down: {hp: -.04}},
    chaines: {n: ['Chaînes du destin', 'Chains of fate'], up: {dmg: .12, brk: .15}, down: {roll1: -1}},
    ombre: {n: ['Pacte d’ombre', 'Shadow pact'], up: {shield0: .12}, down: {dmg: -.08}},
    hemo: {n: ['Hémorragie', 'Haemorrhage'], up: {bleed: 7}, down: {crit: -.04}},
    avarice: {n: ['Avarice', 'Greed'], up: {pay: .25}, down: {heal: -.02}}
  };
  const CURSE_K = Object.keys(CURSE);
  /* Chance qu'un butin soit Maudit, selon la rareté (Commun jamais) */
  const CURSE_P = [0, .06, .08, .1, .1];
  /* Rituel (Sanctuaire niv. 2) et purification (niv. 1) : coûts */
  const CURSE_COST = {soulStone: 1, herb: 15};
  const purifyCost = it => ({gold: 40 + 30 * Math.min(4, int(it && it.r)), herb: 8});
  const cursable = it => !!(obj(it) && int(it.r) >= 1 && !curseOf(it) && slotOf(it) && slotOf(it) !== 'ring' && (it.t || it.r != null));   /* 12.261.0 : pas l'anneau, il ne compte plus dans le Puits */
  function curseOf(it) { const c = obj(it) && Array.isArray(it.cu) ? it.cu : null; return c && CURSE[c[0]] ? c : null; }
  const INT_FX = ['bleed', 'poison', 'first', 'roll1', 'cdm'];
  const slotOf = it => !obj(it) ? '' : it.t ? 'weapon' : GEAR[it.k] ? GEAR[it.k].slot : '';
  const modelOf = it => !obj(it) ? null : it.t ? (MODELS[it.m] && MODELS[it.m].t === it.t ? MODELS[it.m] : null) || MODELS[(OLD_MODEL[it.t] || [])[int(it.s)] || (OLD_MODEL[it.t] || [])[0]] || null : GEAR[it.k] || null;
  const weightOf = it => { const M = modelOf(it); return M ? int(M.w) : 0; };
  /* 12.277.0, choix du propriétaire : une arme lourde (poids 10 ou plus) ou une armure lourde vaut +1 de puissance dans le Puits, en échange de sa Charge */
  const heavyOf = it => { if (!obj(it)) return false; const g = it.k && GEAR[it.k]; if (g && g.slot === 'armor') return g.wt === 'h'; return !!it.t && weightOf(it) >= 10; };
  const itemPow = it => (.6 + .02 * Math.min(IL_MAX, Math.max(1, int(it.il) || 1))) * RAR[Math.min(4, int(it.r))].m * (1 + .08 * Math.min(10, int(it.lv)));
  /* Effets d'un objet, par origine : base (type, poids d'armure, nature de l'anneau), modèle, enchantements, effet légendaire */
  function itemParts(it) {
    const sl = slotOf(it), P = itemPow(it), M = modelOf(it), base = {};
    if (sl === 'weapon') { const W = WTYPE[it.t]; if (W) { base.wb = .035 * P; Object.assign(base, W.fx(P)); } }
    else if (sl === 'armor') base.hp = .05 * P * (ARMOR_W[M && M.wt] || 1);
    else if (sl === 'ring') { const k = ringKind(it.k); base[k] = RING_BASE[k] * P; }
    const q = .8 + Math.min(IL_MAX, Math.max(1, int(it.il) || 1)) / 150;
    const en = (Array.isArray(it.en) ? it.en : []).filter(e => Array.isArray(e) && ENCH[e[0]]).map(([k, x]) => [k, ENCH[k] * Math.max(.75, Math.min(1.25, +x || 1)) * q]);
    const c = curseOf(it), cu = c ? {k: c[0], up: Object.fromEntries(Object.entries(CURSE[c[0]].up).map(([k, v]) => [k, v * Math.max(.75, Math.min(1.25, +c[1] || 1)) * q])), down: {...CURSE[c[0]].down}} : null;
    return {base, imp: M && M.imp ? {...M.imp} : {}, en, u: LEGEND[it.u] ? {...LEGEND[it.u].fx} : {}, cu};
  }
  function itemFx(it) {
    const p = itemParts(it), out = {}, add = (k, v) => { out[k] = (out[k] || 0) + v; };
    for (const f of [p.base, p.imp, p.u]) for (const [k, v] of Object.entries(f)) add(k, v);
    for (const [k, v] of p.en) add(k, v);
    if (p.cu) for (const f of [p.cu.up, p.cu.down]) for (const [k, v] of Object.entries(f)) add(k, v);
    for (const k of Object.keys(out)) out[k] = INT_FX.includes(k) ? Math.round(out[k]) : r3(out[k]);
    if (out.first) out.first = 1; if (out.cdm) out.cdm = 1;
    return out;
  }
  const atkOf = it => { const M = it && it.t ? modelOf(it) : null; if (M && M.atk) return M.atk; const W = WTYPE[it && it.t]; return W ? W.atk[Math.min(W.atk.length - 1, int(it.s))] : 'n'; };
  /* Phase 3.6 : attribut qui fait frapper chaque type d'arme (f Force, e Endurance, d Agilité, s Esprit ; deux attributs = leur moyenne) */
  const WSCALE = {heavy: ['f'], shield: ['f', 'e'], spear: ['e', 'd'], daggers: ['d'], bow: ['d'], staff: ['s']};
  const powerOf = (type, ev) => { const L = WSCALE[type]; if (!L) return Math.max(0, ...['f', 'e', 'd', 's'].map(k => +ev[k] || 0)); return L.reduce((t, k) => t + (+ev[k] || 0), 0) / L.length; };
  /* Phase 3.7 : arbre de talents de combat (un seul pour tous) : 4 branches de 5 talents, 1 point tous les 5 niveaux de héros.
     Un talent demande le précédent de sa branche. Effets sur les mêmes leviers que l'équipement (Donjon ; le raid suivra en Phase 5). */
  const CTREE = {
    fureur: {n: ['Fureur', 'Fury'], c: '#f87171', nodes: [
      ['fu1', ['Coups lourds', 'Heavy blows'], {dmg: .04}], ['fu2', ['Brèche', 'Breach'], {brk: .08}], ['fu3', ['Œil du boucher', 'Butcher’s eye'], {crit: .03}],
      ['fu4', ['Premier sang', 'First blood'], {first: 1}], ['fu5', ['Carnage', 'Carnage'], {dmg: .07}]]},
    rempart: {n: ['Forteresse', 'Fortress'], c: '#4ade80', nodes: [
      ['re1', ['Peau dure', 'Tough skin'], {hp: .05}], ['re2', ['Parade ferme', 'Firm parry'], {parry: .15}], ['re3', ['Garde levée', 'Raised guard'], {shield0: .05}],
      ['re4', ['Second souffle', 'Second wind'], {heal: .04}], ['re5', ['Colosse', 'Colossus'], {hp: .08}]]},
    ombre: {n: ['Ombre', 'Shadow'], c: '#60a5fa', nodes: [
      ['om1', ['Pas léger', 'Light step'], {dodge: .03}], ['om2', ['Lame vive', 'Quick blade'], {bleed: 3}], ['om3', ['Précision', 'Precision'], {crit: .04}],
      ['om4', ['Réflexes', 'Reflexes'], {roll1: 1}], ['om5', ['Insaisissable', 'Elusive'], {dodge: .04}]]},
    arcanes: {n: ['Arcanes', 'Arcana'], c: '#a78bfa', nodes: [
      ['ar1', ['Venin', 'Venom'], {poison: 3}], ['ar2', ['Focalisation', 'Focus'], {crit: .03}], ['ar3', ['Rituel de soin', 'Healing rite'], {heal: .04}],
      ['ar4', ['Canalisation', 'Channeling'], {cdm: 1}], ['ar5', ['Maîtrise', 'Mastery'], {dmg: .04, crit: .02}]]}
  };
  const CT_NODE = {}; for (const [b, B] of Object.entries(CTREE)) B.nodes.forEach(([id, n, fx], i) => { CT_NODE[id] = {b, i, n, fx}; });
  const ctPoints = level => Math.max(0, Math.floor(int(level) / 5));
  const ctList = ct => Object.keys(obj(ct) ? ct : {}).filter(id => ct[id] && CT_NODE[id]);
  /* Un talent peut se prendre si le précédent de sa branche est pris et qu'il reste un point ; se retirer s'il est le dernier pris de sa branche */
  const ctCanAdd = (ct, id, level) => { const N = CT_NODE[id], L = ctList(ct); if (!N || L.includes(id) || L.length >= ctPoints(level)) return false; return N.i === 0 || L.includes(CTREE[N.b].nodes[N.i - 1][0]); };
  const ctCanDel = (ct, id) => { const N = CT_NODE[id], L = ctList(ct); if (!N || !L.includes(id)) return false; const nx = CTREE[N.b].nodes[N.i + 1]; return !nx || !L.includes(nx[0]); };
  /* Talents valides seulement (prérequis et nombre de points), dans l'ordre des branches */
  function ctValid(ct, level) {
    const L = ctList(ct), out = [];
    for (const B of Object.values(CTREE)) for (const [id] of B.nodes) { if (!L.includes(id)) break; if (out.length < ctPoints(level)) out.push(id); }
    return out;
  }
  /* Titre de combat : attribut dominant × type d'arme (24 titres) ; passif = moitié attribut + moitié arme */
  const TITLE_A = {f: {dmg: .03}, e: {hp: .04}, d: {dodge: .02}, s: {crit: .02}};
  const TITLE_W = {heavy: {brk: .05}, shield: {shield0: .03}, spear: {parry: .1, dmg: .03}, daggers: {bleed: 2}, bow: {crit: .02}, staff: {poison: 2}};
  const TITLES = {
    f: {heavy: ['Briseur', 'Breaker'], shield: ['Gardien d’acier', 'Steel warden'], spear: ['Hallebardier', 'Halberdier'], daggers: ['Écorcheur', 'Flayer'], bow: ['Arbalétrier', 'Crossbowman'], staff: ['Moine de guerre', 'War monk']},
    e: {heavy: ['Titan', 'Titan'], shield: ['Rempart vivant', 'Living bulwark'], spear: ['Sentinelle', 'Sentinel'], daggers: ['Coureur des ombres', 'Shadow runner'], bow: ['Pisteur', 'Tracker'], staff: ['Pèlerin', 'Pilgrim']},
    d: {heavy: ['Danseur de lame', 'Blade dancer'], shield: ['Duelliste', 'Duelist'], spear: ['Lancier vif', 'Swift lancer'], daggers: ['Assassin', 'Assassin'], bow: ['Archer', 'Archer'], staff: ['Acrobate', 'Acrobat']},
    s: {heavy: ['Paladin', 'Paladin'], shield: ['Templier', 'Templar'], spear: ['Oracle de guerre', 'War oracle'], daggers: ['Lame mystique', 'Mystic blade'], bow: ['Archer mystique', 'Mystic archer'], staff: ['Mage', 'Mage']}
  };
  /* Attribut dominant : le plus haut (égalité : celui de l'arme, puis Force, Endurance, Agilité, Esprit) */
  function domAttr(vals, type) {
    const pref = [...(WSCALE[type] || []), 'f', 'e', 'd', 's'], best = Math.max(...['f', 'e', 'd', 's'].map(k => +vals[k] || 0));
    return best > 0 ? pref.find(k => (+vals[k] || 0) === best) : '';
  }
  function titleOf(vals, type) {
    const a = domAttr(vals, type); if (!a || !TITLE_W[type]) return null;
    const fx = {...TITLE_A[a]}; for (const [k, v] of Object.entries(TITLE_W[type])) fx[k] = (fx[k] || 0) + v;
    return {a, t: type, n: TITLES[a][type], fx};
  }
  /* Somme d'effets (équipement + talents + titre), avec les mêmes bornes que gearFx */
  function addFx(...list) {
    const out = {};
    for (const f of list) if (obj(f)) for (const [k, v] of Object.entries(f)) if (typeof v === 'number') out[k] = (out[k] || 0) + v;
    if (out.first) out.first = 1; if (out.cdm) out.cdm = 1;
    if ('roll1' in out) out.roll1 = Math.max(-1, Math.min(2, Math.round(out.roll1)));
    if ('shield0' in out) out.shield0 = Math.max(0, Math.min(.3, out.shield0));
    if ('dodge' in out) out.dodge = Math.max(0, Math.min(.2, out.dodge));
    for (const k of ['bleed', 'poison']) if (k in out) out[k] = Math.round(out[k]);
    for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 1000) / 1000;
    return out;
  }
  const ctFx = (ct, level) => addFx(...ctValid(ct, level).map(id => CT_NODE[id].fx));
  /* Phase 3.3 : charge. Capacité = 14 + 0,6 × (Force + Endurance, avec les mêmes paliers que les attributs, 6 au moins chacun).
     Paliers selon la part de la capacité : Léger ≤ 40 %, Équilibré ≤ 70 %, Lourd ≤ 100 %, Surchargé au-delà. Les effets sont dans le moteur du Donjon (LOAD). */
  const LOAD_T = [
    {k: 'l', max: .4, n: ['Léger', 'Light']}, {k: 'b', max: .7, n: ['Équilibré', 'Balanced']},
    {k: 'h', max: 1, n: ['Lourd', 'Heavy']}, {k: 'o', max: Infinity, n: ['Surchargé', 'Overloaded']}
  ];
  const attrTier = v => { v = Math.max(0, +v || 0); return Math.min(v, 20) + Math.max(0, Math.min(v, 40) - 20) * .5 + Math.max(0, v - 40) * .25; };
  const capOf = (force, endurance) => Math.round(14 + .6 * (attrTier(Math.max(6, +force || 0)) + attrTier(Math.max(6, +endurance || 0))));
  /* Poids porté : arme + armure + anneau équipés (ou un remplacement : {weapon|armor|ring: objet}) */
  function wornWeight(s, swap = {}) {
    const I = obj(s && s.inv) ? s.inv : {}, E = obj(I.equipped) ? I.equipped : {};
    let w = 0;
    for (const slot of ['weapon', 'armor', 'ring']) {
      const it = slot in swap ? swap[slot] : (obj(I[bagOf(slot)]) ? I[bagOf(slot)] : {})[E[slot]];
      if (obj(it) && (slot === 'weapon' ? it.t : GEAR[it.k])) w += weightOf(it);
    }
    return w;
  }
  const loadTier = (w, cap) => { const r = cap > 0 ? w / cap : 9; return LOAD_T.find(x => r <= x.max + 1e-9); };
  function loadOf(s, force, endurance, swap) { const w = wornWeight(s, swap), cap = capOf(force, endurance), T = loadTier(w, cap); return {w, cap, pct: Math.round(100 * w / cap), tier: T.k, t: T}; }
  /* Enchantements, emplacements de Gemme et effet légendaire tirés pour une rareté donnée */
  function rollExtras(rng, r) {
    const keys = ENCH_K.slice(), en = [];
    for (let i = 0; i < ENCH_N[r]; i++) { const k = keys.splice(Math.floor(rng() * keys.length), 1)[0]; en.push([k, Math.round((.75 + rng() * .5) * 100) / 100]); }
    if (r >= 4) rng();   /* 12.276.0, choix du propriétaire : plus d'enchantement ni d'effet légendaire (ils n'avaient plus d'effet) ; le tirage est gardé pour que les boutiques de la semaine restent les mêmes */
    return {gs: GEM_N[r]};
  }
  /* Hasard : une fonction rng() → [0, 1) ; ou une graine texte (boutique de la semaine) */
  function seeded(str) { let a = hash(str) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const pickW = (rng, w) => { const tot = w.reduce((a, b) => a + b, 0); let x = rng() * tot; for (let i = 0; i < w.length; i++) { if ((x -= w[i]) < 0) return i; } return w.length - 1; };
  /* Tables de butin (poids Commun → Légendaire) */
  const LOOT = {
    dungeonWin: [40, 32, 19, 7, 2], dungeonLoss: [62, 26, 10, 2, 0], endless: [30, 32, 24, 11, 3],
    raid: [0, 0, 65, 28, 7],
    craft: [null, [70, 25, 5, 0, 0], [55, 30, 13, 2, 0], [45, 32, 17, 5, 1], [35, 33, 22, 8, 2], [25, 33, 27, 12, 3]],
    core: [0, 0, 0, 82, 18],
    legend: [0, 0, 0, 0, 100]
  };
  /* Le Palier du Donjon décale les chances vers le haut (au plus +8 points vers Rare et mieux) */
  const tierShift = (w, tier) => { const k = Math.min(8, Math.max(0, int(tier) - 1)); const v = w.slice(); const take = Math.min(v[0], k); v[0] -= take; v[2] += take * .5; v[3] += take * .35; v[4] += take * .15; return v; };
  /* Nouvel objet : slot (weapon, armor, ring ou vide = au hasard), type d'arme imposé ou non, niveau d'objet, poids de rareté */
  function rollItem(rng, {slot = '', type = '', model = '', il = 1, weights = LOOT.dungeonWin, curse = 0, now = Date.now()} = {}) {
    const sl = slot || ['weapon', 'weapon', 'armor', 'ring'][Math.floor(rng() * 4)], r = pickW(rng, weights), lvl = Math.max(1, Math.min(IL_MAX, int(il) || 1));
    let it;
    if (sl === 'weapon') {
      const t = MODELS[model] ? MODELS[model].t : WTYPE[type] ? type : WTYPES[Math.floor(rng() * WTYPES.length)], list = MODELS_OF(t);
      const m = MODELS[model] ? model : list[Math.floor(rng() * list.length)];
      it = {t, m, r, il: lvl, lv: 0};
    } else { const list = sl === 'armor' ? ARMORS : RINGS_ALL; it = {k: GEAR[model] && GEAR[model].slot === sl ? model : list[Math.floor(rng() * list.length)], r, il: lvl, lv: 0}; }
    const out = {...it, ...rollExtras(rng, r), at: now};
    /* Butin seulement (curse = 1) : la Forge et les boutiques ne vendent jamais d'objet Maudit */
    if (curse && rng() < CURSE_P[r] * curse) out.cu = rollCurse(rng);
    return out;
  }
  const rollCurse = rng => [CURSE_K[Math.floor(rng() * CURSE_K.length)], Math.round((.75 + rng() * .5) * 100) / 100];
  /* Phase 3.1 : les objets d'avant le catalogue reçoivent un modèle, leurs enchantements et leurs emplacements de Gemme (tirés d'une graine
     propre à l'objet : le même résultat sur tous les appareils). Une seule fois par objet (champ gs). */
  function migrateCatalog(s) {
    const I = obj(s && s.inv) ? s.inv : null; if (!I) return s;
    for (const bag of ['weapons', 'armors', 'rings']) for (const [id, it] of Object.entries(obj(I[bag]) ? I[bag] : {})) {
      if (!obj(it) || it.gs != null || (bag === 'weapons' ? !it.t : !GEAR[it.k])) continue;
      const r = Math.min(4, int(it.r));
      if (bag === 'weapons' && !(MODELS[it.m] && MODELS[it.m].t === it.t)) { const L = OLD_MODEL[it.t] || ['glaive']; it.m = L[Math.min(L.length - 1, int(it.s))] || L[0]; if (!MODELS[it.m]) it.m = MODELS_OF(it.t)[0]; }
      Object.assign(it, rollExtras(seeded('cat|' + id), r));
    }
    return s;
  }
  /* Niveau d'objet d'un butin : ton niveau de héros ± 2 */
  const dropIl = (rng, heroLevel) => Math.max(1, Math.min(IL_MAX, int(heroLevel) + Math.floor(rng() * 5) - 2));
  /* Revente (Or) et recyclage (matériaux, selon le type ; + part des éclats d'amélioration) */
  const sellValue = it => Math.round(12 * RAR[Math.min(4, int(it.r))].m ** 2 * (1 + int(it.il) / 15) * (1 + .1 * int(it.lv)));
  /* 12.123.0 : revente au Coffre, toujours sous le plus bas prix d'achat (Alchimiste niv. 5, Barnabé en promo, taille, vitrine, fusion) : racheter pour revendre fait perdre de l'Or */
  const POT_SELL = {dsoin: 8, luck: 10, garde: 20, fortune: 22, force: 15, incense: 15, scroll: 18, soil: 25, echo: 25, big: 30, sleeper: 30, gsoin: 25, gardien: 40, rincense: 45}, GEM_SELL = {0: 25, 2: 60, 3: 130, 4: 260};
  function recycleMats(it, rate) {
    if (!rate) return {};
    const sl = slotOf(it), m = RAR[Math.min(4, int(it.r))].m, base = 8 * m * (1 + int(it.il) / 30);
    let up = 0; for (let l = 0; l < int(it.lv); l++) up += upCost(l).ore;
    const W = sl === 'weapon' ? WTYPE[it.t] : null;
    const mix = sl === 'weapon' ? (W && W.mat === 'wood' ? {wood: 1, ore: .3} : {ore: 1, wood: .2}) : sl === 'armor' ? {ore: .8, wood: .5} : {herb: 1, ore: .4};
    const out = {};
    for (const [k, f] of Object.entries(mix)) out[k] = Math.floor((base * f + (k === 'ore' ? up : 0)) * rate);
    for (const k of Object.keys(out)) if (!out[k]) delete out[k];
    return out;
  }
  /* Fabrication à la Forge : coût selon le type et le niveau d'objet ; un Cœur de raid garantit Épique ou Légendaire */
  function craftCost(slot, type, il, core = false) {
    const L = Math.max(1, int(il)), main = slot === 'weapon' ? (WTYPE[type] && WTYPE[type].mat) || 'ore' : slot === 'ring' ? 'herb' : 'ore';
    const c = {gold: 80 + 4 * L, [main]: 20 + L};
    const second = main === 'ore' ? (slot === 'armor' ? 'wood' : 'herb') : 'ore'; c[second] = (c[second] || 0) + 8 + Math.floor(L / 3);
    if (core) c.raidCore = 1;
    return c;
  }
  const craftWeights = (s, core = false) => core === 'legend' ? LOOT.legend : core ? LOOT.core : LOOT.craft[Math.max(1, lvOf(s, 'forge'))];
  /* 12.56.0 : Légendaire garanti à la Forge (long mais sûr) : 3 Essences de boss du Donjon */
  const LEGEND_ESS = 3;
  const legendCost = (slot, type, il) => { const c = craftCost(slot, type, il), L = Math.max(1, int(il)); c.gold = 600 + 10 * L; for (const k of Object.keys(c)) if (k !== 'gold') c[k] = c[k] * 2; c.bossEss = LEGEND_ESS; return c; };
  /* Boutique de la semaine : objets tirés d'une graine (semaine + emplacement), même pour tout le monde au même niveau de Forge */
  function forgeItems(s, week, heroLevel) {
    const F = lvOf(s, 'forge'), n = SHOP_SIZE[F]; if (!n) return [];
    return Array.from({length: n}, (_, i) => {
      /* Phase 3.5 : la Forge vend armes et armures ; les anneaux sont à l'Atelier des Gemmes */
      const rng = seeded(`${week}|${F}|${i}`), it = rollItem(rng, {slot: ['weapon', 'armor', 'weapon', 'armor'][i % 4], il: Math.max(1, int(heroLevel)), weights: LOOT.craft[F], now: 0});
      return {i, it, price: {gold: 40 + 3 * sellValue(it), ore: 10 + 2 * int(it.il)}};
    });
  }
  /* Phase 3.5 : boutique de l'Atelier des Gemmes (anneaux + Gemmes), renouvelée chaque lundi. Gemme : Commune, Rare dès le niv. 3,
     Épique au niv. 5 ; plus chère que la taille, mais sans matériaux. */
  const ATELIER_RINGS = [0, 1, 1, 2, 2, 3], GEM_PRICE = {0: 160, 2: 420, 3: 900};
  function atelierShop(s, week, heroLevel) {
    const L = lvOf(s, 'runes'); if (!L) return [];
    const out = Array.from({length: ATELIER_RINGS[L]}, (_, i) => {
      const it = rollItem(seeded(`at|${week}|${L}|${i}`), {slot: 'ring', il: Math.max(1, int(heroLevel)), weights: LOOT.craft[L], now: 0});
      return {i, kind: 'ring', it, price: {gold: 40 + 3 * sellValue(it), herb: 8 + int(it.il)}};
    });
    const ks = Object.keys(RUNES), gem = r => { const rng = seeded(`atg|${week}|${r}`); return {k: ks[Math.floor(rng() * ks.length)], r}; };
    for (const r of [0, ...(L >= GEM_RARE_LV ? [2] : []), ...(L >= 5 ? [3] : [])]) out.push({i: 10 + r, kind: 'gem', g: gem(r), price: {gold: GEM_PRICE[r]}});
    return out;
  }
  /* Phase 3.5 : la pièce rare de Barnabé (1 par semaine, Rare ou mieux, payée en Or) */
  const BARN_W = [0, 0, 62, 32, 6];
  function barnabeItem(week, heroLevel) {
    const it = rollItem(seeded(`barn|${week}`), {il: Math.max(1, int(heroLevel)) + 2, weights: BARN_W, now: 0});
    return {it, price: {gold: 150 + 5 * sellValue(it)}};
  }
  /* Phase 3.5 : 1 coffre de séance sur 8 contient un objet ; sa rareté suit celle du coffre (Commun → Légendaire) */
  const CHEST_GEAR_P = 1 / 8;
  const CHEST_GEAR = [[60, 30, 9, 1, 0], [42, 36, 17, 5, 0], [25, 35, 27, 11, 2], [10, 28, 34, 21, 7]];
  /* Liste à plat des objets possédés (sans les armes de l'Arsenal) */
  function itemsOf(s) {
    const I = obj(s.inv) ? s.inv : {}, out = [];
    for (const [id, it] of Object.entries(obj(I.weapons) ? I.weapons : {})) if (obj(it) && WTYPE[it.t]) out.push({id, slot: 'weapon', it});
    for (const bag of ['armors', 'rings']) for (const [id, it] of Object.entries(obj(I[bag]) ? I[bag] : {})) if (obj(it) && GEAR[it.k]) out.push({id, slot: GEAR[it.k].slot, it});
    return out;
  }
  const bagOf = slot => slot === 'weapon' ? 'weapons' : slot === 'armor' ? 'armors' : 'rings';
  /* Ajoute un objet, rend {id}. 12.134.0 : la place est gérée par le Coffre (gear.js : cases, fenêtre « Coffre plein ») */
  function addItem(s, it, id) {
    const I = s.inv = obj(s.inv) ? s.inv : {}, sl = slotOf(it);
    if (!sl) return null;
    const B = I[bagOf(sl)] = obj(I[bagOf(sl)]) ? I[bagOf(sl)] : {};
    B[id] = it; return {id};
  }
  /* Retire un objet (vente, recyclage) : jamais un objet porté ; nettoie les builds */
  function removeItem(s, id) {
    const I = obj(s.inv) ? s.inv : {}, E = obj(I.equipped) ? I.equipped : {};
    if (Object.values(E).includes(id)) return false;
    for (const bag of ['weapons', 'armors', 'rings']) if (obj(I[bag]) && obj(I[bag][id]) && (bag !== 'weapons' || I[bag][id].t)) {
      if (I[bag][id].lk) return false; /* 12.123.0 : objet verrouillé (cadenas du Coffre) */
      delete I[bag][id];
      for (const P of Object.values(obj(I.presets) ? I.presets : {})) if (obj(P)) for (const k of ['w', 'a', 'r']) if (P[k] === id) P[k] = '';
      return true;
    }
    return false;
  }
  /* Phase 3.0 : les records ne sont plus des armes (ils deviennent des trophées). Une seule fois :
     - chaque arme de record forgée rend ses éclats et son Or (amélioration au plein tarif), ses Gemmes serties reviennent au sac (S.inv.rune_<id>) ;
     - l'entrée de l'arme de record disparaît de s.inv.weapons ; les builds qui la gardaient la perdent ;
     - qui n'a aucune arme de butin reçoit une arme de départ (Commune, type selon l'arme de record portée, sinon Épée et bouclier), portée si l'emplacement se vide.
     ctx : {heroLevel, elOf(nom d'exercice) → élément}. Rend le résumé (aussi gardé dans s.v2.p30) ou null si déjà fait. */
  function migrateArsenal(s, ctx = {}) {
    if (!obj(s)) return null;
    if (obj(s.v2) && s.v2.p30) {
      /* Déjà fait : un appareil pas à jour peut renvoyer des armes de record ; on les retire sans rembourser une 2e fois */
      const I = obj(s.inv) ? s.inv : null, W = I && obj(I.weapons) ? I.weapons : null;
      if (W) {
        for (const k of Object.keys(W)) if (!(obj(W[k]) && W[k].t)) delete W[k];
        const E = obj(I.equipped) ? I.equipped : null;
        if (E && E.weapon && !(obj(W[E.weapon]) && W[E.weapon].t)) E.weapon = obj(W.starter) && W.starter.t ? 'starter' : '';
      }
      return null;
    }
    const I = s.inv = obj(s.inv) ? s.inv : {};
    for (const k of ['weapons', 'equipped', 'presets']) if (!obj(I[k])) I[k] = {};
    const W = I.weapons, E = I.equipped, M = s.mats = obj(s.mats) ? s.mats : {};
    const isLoot = id => !!id && obj(W[id]) && !!W[id].t;
    const out = {ore: 0, gold: 0, gems: 0, n: 0, starter: ''};
    for (const k of Object.keys(W)) {
      const w = W[k]; if (isLoot(k)) continue;
      const lv = Math.min(10, int(obj(w) && w.lv));
      for (let l = 0; l < lv; l++) { const c = upCost(l); out.ore += c.ore; out.gold += c.gold; }
      if (obj(w) && Array.isArray(w.runes)) for (const r of w.runes) if (RUNES[r]) { I['rune_' + r] = int(I['rune_' + r]) + 1; out.gems++; }
      if (lv || (obj(w) && Array.isArray(w.runes) && w.runes.length)) out.n++;
      delete W[k];
    }
    const was = typeof E.weapon === 'string' ? E.weapon : '', wasRec = !!was && !isLoot(was);
    if (wasRec) E.weapon = '';
    if (!Object.keys(W).some(isLoot)) {
      let el = ''; try { el = wasRec && typeof ctx.elOf === 'function' ? ctx.elOf(was) || '' : ''; } catch (e) {}
      const [t, sub] = EL_TYPE[el] || EL_TYPE[''];
      W.starter = {t, s: sub, r: 0, il: Math.max(1, Math.min(IL_MAX, int(ctx.heroLevel) || 1)), lv: 0, at: 0};
      out.starter = 'starter';
    }
    if (!E.weapon && out.starter) E.weapon = out.starter;
    for (const P of Object.values(I.presets)) if (obj(P) && P.w && !isLoot(P.w)) P.w = wasRec && P.w === was && E.weapon ? E.weapon : '';
    M.ore = int(M.ore) + out.ore; s.gold = int(s.gold) + out.gold;
    s.v2 = obj(s.v2) ? s.v2 : {};
    s.v2.p30 = {...out, seen: 0};
    return out;
  }
  /* Armures et anneaux d'avant la Phase 3 ({k, lv}) : rareté selon le modèle, niveau d'objet choisi pour garder au moins l'ancien bonus */
  const OLD_RAR = {cuir: 0, maille: 1, ecailles: 2, plates: 3, harnois: 4, cuivre: 0, jade: 0, argent: 2, onyx: 3, saphir: 4};
  function migrateItems(s) {
    const I = obj(s.inv) ? s.inv : null; if (!I) return s;
    for (const bag of ['armors', 'rings']) for (const it of Object.values(obj(I[bag]) ? I[bag] : {})) {
      if (!obj(it) || !GEAR[it.k] || it.r != null) continue;
      const g = GEAR[it.k], r = OLD_RAR[it.k] || 0, m = RAR[r].m, kk = g.hp ? ['hp', .05 * (ARMOR_W[g.wt] || 1)] : g.crit ? ['crit', .02] : ['pay', .05];
      it.r = r; it.il = g[kk[0]] > 0 ? Math.max(1, Math.min(IL_MAX, Math.ceil((g[kk[0]] / kk[1] / m - .6) / .02))) : 1;
    }
    return s;
  }

  /* ----- Recettes de l'Alchimiste : item = clé dans l'appli ----- */
  /* 12.126.0 : l'Alambic ne coûte plus d'Or : des herbes, et du bois pour allumer le feu. Les 3 recettes de l'ancien raid (Huile, Philtre de brèche, Cor) sont retirées */
  const RECIPES = [
    {id: 'dsoin', lv: 1, herb: 5, wood: 3}, {id: 'luck', lv: 1, herb: 6, wood: 4},
    {id: 'incense', lv: 2, herb: 10, wood: 6}, {id: 'soil', lv: 2, herb: 14, wood: 9},
    {id: 'garde', lv: 2, herb: 12, wood: 8}, {id: 'fortune', lv: 3, herb: 16, wood: 10},
    {id: 'big', lv: 4, herb: 22, wood: 15}, {id: 'gardien', lv: 5, herb: 26, wood: 18}
  ];   /* 12.265.0 : six potions du Puits (clés gardées : luck = second souffle, garde = main large, big = fureur, gardien = pureté), plus de fusion */
  /* Fusions : 2 potions + du bois. Le résultat vaut environ le triple d'une seule potion (choix du propriétaire), donc plus que les deux bues séparément */
  const MIXES = [];
  const recipeCost = (r, lvl) => { const d = lvl >= 5 ? .2 : 0, c = {wood: Math.round(r.wood * (1 - d))}; return r.herb ? {herb: Math.round(r.herb * (1 - d)), ...c} : c; };

  return {VB, TIERS, buildCost, buildCheck, build, CHAIN, chainNext, chainStep, chainBuild, lvOf, CELLAR, cellarOf, cellarCase, cellarSlots, cellarCheck, cellarUp, fx, EXPE, EXPE_MS, expeLoot, expeState, expeGo, expeTake, BEN, FORGE_CAP, forgeFor, GEAR, gearMul, upCost, recycleValue,
    gemSlots, WSCALE, powerOf, CTREE, CT_NODE, ctPoints, ctList, ctCanAdd, ctCanDel, ctValid, ctFx, TITLE_A, TITLE_W, TITLES, domAttr, titleOf, addFx, atelierShop, ATELIER_RINGS, GEM_PRICE, barnabeItem, BARN_W, CHEST_GEAR_P, CHEST_GEAR, LOAD_T, capOf, wornWeight, loadTier, loadOf, CURSE, CURSE_K, CURSE_P, CURSE_COST, purifyCost, cursable, curseOf, rollCurse, RAR, IL_MAX, BAG_MAX, WTYPE, WTYPES, EL_TYPE, ARMORS, RINGS, RINGS_ALL, ringKind, slotOf, itemPow, itemFx, itemParts, atkOf,
    MODELS, MODELS_OF, OLD_MODEL, ARMOR_W, RING_BASE, RING_MAT_P, ringMat, heavyOf, ENCH, ENCH_N, GEM_N, LEGEND, modelOf, weightOf, rollExtras, migrateCatalog, seeded, pickW, LOOT, tierShift, rollItem, dropIl,
    sellValue, POT_SELL, GEM_SELL, recycleMats, craftCost, craftWeights, legendCost, LEGEND_ESS, forgeItems, itemsOf, bagOf, addItem, removeItem, migrateItems, migrateArsenal, RUNES, RUNE_FX, runeCost, GEM_R, GEM_M, GEM_MAX, gemKey, gemParse, nextGem, GEM_BRK, gemNeed, gemReroll, gemRisk, gemRemoveCost, gemShards, GEM_FUSE_LV, GEM_FUSE_N, fuseCost, GEM_RARE_LV, GEM_LOOT, rollGem, gemCount, BLESS, blessAll, blessHas, blessOut, blessSet, BLESS_MS, blessOn, actBoost, gearFx, RECIPES, MIXES, recipeCost,
    MATS, BUILDINGS, BUILD_MAX, FAM_MAX, ACT, famNeed, famXpAt, famLv, famStage, heartsToXp, famSync, famAdd, famOf, FAM_CAP, EVOLVE_COST, evolveCheck, famEvolve, FAM_POW, FAM_FXM, FAM_SKILL, famStageOf, famSkill, famCombat,
    migrateToV2, actReward, actLeft, activeToday, meditatedToday};
});
