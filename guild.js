/* Runelift : guilde et raid de guilde (Phase 4.5, 12.34.0 : déménagé d'index.html sans changement de comportement).
   Script classique chargé AVANT le script principal d'index.html : ses fonctions et constantes sont globales.
   Au chargement, il ne fait qu'enregistrer des écouteurs ; tout le reste s'exécute plus tard, quand index.html a tout défini
   (S, T, save, render, Firebase…). Ne rien ajouter ici qui appelle une fonction d'index.html au chargement. */
/* GuildRules:start ---------- Phase 5.0 : règles pures de la Guilde v2 (aucun accès à l'écran, testées dans tests/guild-rules.test.js) ----------
   Rôles : Chef (owner), Officiers (of, 2 au plus), Membres. Bonus du Monument : moyenne des niveaux de Monument des membres (champ mo de la
   fiche de membre), paliers 1 à 5. Les effets sont des données (MON_TIERS) : le raid aux dés (5.1) et la Posture (5.2) les liront tels quels. */
const GuildRules = (() => {
  const OF_MAX = 2, ACC_MAX = 20, ABSENT_DAYS = 14, PIN_LEN = 140;
  const roleOf = (g, uid) => !g || !uid ? '' : g.owner === uid ? 'chef' : (g.of || []).includes(uid) ? 'officier' : 'membre';
  const isStaff = (g, uid) => ['chef', 'officier'].includes(roleOf(g, uid));
  /* Retirer : le Chef retire tout le monde sauf lui ; un Officier retire seulement les membres */
  const canKick = (g, by, target) => by !== target && (roleOf(g, by) === 'chef' || (roleOf(g, by) === 'officier' && roleOf(g, target) === 'membre'));
  const canPromote = (g, by, target) => roleOf(g, by) === 'chef' && roleOf(g, target) === 'membre' && (g.of || []).length < OF_MAX;
  const canDemote = (g, by, target) => roleOf(g, by) === 'chef' && roleOf(g, target) === 'officier';
  /* Chef absent depuis 14 jours (dernière fiche t) : le rôle passe à l'officier le plus actif, sinon au membre le plus actif */
  const lastSeen = m => Date.parse(m && m.t || '') || 0;
  const absent = (g, members, now = Date.now()) => { const o = (members || []).find(m => m.uid === g.owner); return !o || now - lastSeen(o) > ABSENT_DAYS * 864e5; };
  function heirOf(g, members, now = Date.now()) {
    if (!g || !absent(g, members, now)) return '';
    const here = (members || []).filter(m => m.uid !== g.owner && now - lastSeen(m) <= ABSENT_DAYS * 864e5);
    const act = (a, b) => (b.wk || 0) - (a.wk || 0) || lastSeen(b) - lastSeen(a);
    const of = here.filter(m => (g.of || []).includes(m.uid)).sort(act);
    return (of[0] || here.slice().sort(act)[0] || {}).uid || '';
  }
  /* Paliers du Monument de guilde (moyenne arrondie vers le bas). live : effet déjà actif ; sinon il arrive avec le raid aux dés (5.1, 5.2). */
  const MON_TIERS = [
    {t: 1, fx: {dmg: .05}, live: 1, n: ['+5 % de dégâts au raid', '+5% raid damage']},
    {t: 2, fx: {nrg: 1}, live: 0, n: ['+1 énergie de raid stockable', '+1 storable raid energy']},
    {t: 3, fx: {core: 1}, live: 1, n: ['+1 Cœur de raid quand le boss tombe', '+1 Raid core when the boss falls']},
    {t: 4, fx: {posture: .15}, live: 0, n: ['La Posture du boss se remplit 15 % plus vite', 'Boss Posture fills 15% faster']},
    {t: 5, fx: {gem: 1}, live: 1, n: ['Une Gemme Rare quand le boss tombe', 'A Rare Gem when the boss falls']}
  ];
  const monLv = m => Math.max(0, Math.min(5, Math.floor(+(m && m.mo) || 0)));
  function monAvg(members) { const L = (members || []).filter(Boolean); return L.length ? Math.round(L.reduce((a, m) => a + monLv(m), 0) / L.length * 10) / 10 : 0; }
  const monTier = members => Math.min(5, Math.floor(monAvg(members)));
  function monFx(members) { const t = monTier(members), out = {dmg: 0, nrg: 0, core: 0, posture: 0, gem: 0, tier: t}; for (const x of MON_TIERS) if (x.t <= t) for (const [k, v] of Object.entries(x.fx)) out[k] += v; return out; }
  /* Épingle : texte court, jamais vide */
  const pinOf = x => { const s = String(x || '').replace(/\s+/g, ' ').trim().slice(0, PIN_LEN); return s; };
  return {OF_MAX, ACC_MAX, ABSENT_DAYS, PIN_LEN, roleOf, isStaff, canKick, canPromote, canDemote, absent, heirOf, MON_TIERS, monLv, monAvg, monTier, monFx, pinOf};
})();
/* GuildRules:end */

/* ---------- Raid de guilde : tes séances donnent de l'énergie, tu choisis tes attaques de classe ---------- */
/* Particularité de chaque boss de raid (même ordre que RAID_BOSS) */
const RA_TRAIT = [
  ['Armure de pierre', 'Stone armor', 'Bloque 2 fois plus souvent. Purification et Poing de fer passent à travers.', 'Blocks twice as often. Purify and Iron fist go through.'],
  ['Lent et lourd', 'Slow and heavy', 'Les grosses attaques (15 points) font +20 %, les petites (5 points ou moins) font −20 %.', 'Big attacks (15 points) deal +20%, small ones (5 points or less) deal −20%.'],
  ['Il s\'enfouit', 'It burrows', 'Un jour sur deux, il est sous terre et ne prend que la moitié des dégâts.', 'Every other day it is underground and takes only half damage.'],
  ['Venin', 'Venom', 'Chaque attaque bloquée te fait perdre 1 point d\'énergie. Le Piège, les Ronces et les coups critiques font +25 %.', 'Each blocked attack costs you 1 energy point. Trap, Thorns and critical hits deal +25%.'],
  ['Il se gèle', 'It freezes', 'Il se soigne après 1 seul jour sans combat. Les attaques de feu (Paume de feu, Combo, Poing de fer, Flamme sacrée) font +30 %.', 'It heals after just 1 day without fighting. Fire attacks (Fire palm, Combo, Iron fist) deal +30%.'],
  ['Tempête', 'Storm', 'Les coups critiques sont 2 fois plus fréquents pour tout le monde, mais il est enragé dès 70 % de sa vie.', 'Critical hits are twice as frequent for everyone, but it is enraged from 70% of its health.']
];
const raUnder = () => Math.floor((Date.now() - wkRange(wkKey(new Date()))[0]) / 864e5) % 2 === 1; // Ver des sables : sous terre les jours 2, 4 et 6
const RA_PT = 20, RAID_SOLO_CAP = 1800; /* dégâts par point d'énergie · dégâts directs à partir desquels on peut Renforcer l'équipe */
const raCritMult = bi => bi === 5 ? 1.5 : 1;
const raidClientReady = () => typeof raidBetaContext === 'function';
const raidContext = week => raidClientReady() && !raid11On() ? raidBetaContext(week) : null; /* 5.2 : l'ancien raid n'a plus de contexte quand le raid aux dés est actif */
const raidClientMissing = () => T('Le module de raid n’a pas chargé. Rouvre l’appli avec une connexion Internet.', 'The raid module couldn’t load. Reopen the app with an internet connection.');
const wkRange = wk => { const a = +new Date(wk + 'T00:00:00'); return [a, a + 7 * 864e5]; };
/* Attaques : [nom fr, nom en, coût, multiplicateur, effet, valeur, description fr, description en] */
const RA_ATK = {
  g1: ['Frappe', 'Strike', 5, 1, '', 0, 'Attaque simple.', 'Simple attack.'],
  g2: ['Coup puissant', 'Power blow', 15, 1.35, '', 0, 'Grosse attaque : 35 % plus forte.', 'Big attack: 35% stronger.'],
  g3: ['Cri de guerre', 'War cry', 10, .5, 'team', .1, '+10 % de dégâts pour toute l\'équipe pendant 24 h.', '+10% damage for the whole team for 24 h.'],
  r1: ['Flèche', 'Arrow', 3, 1, '', 0, 'Petite attaque rapide, seulement 3 points.', 'Quick little attack, only 3 points.'],
  r2: ['Pluie de flèches', 'Arrow rain', 12, 1.1, 'cardio', .3, '+30 % si tu as fait 20 min de cardio cette semaine.', '+30% if you did 20 min of cardio this week.'],
  r3: ['Piège', 'Trap', 10, .5, 'trap', .15, 'Le boss prend +15 % de dégâts de tout le monde pendant 24 h.', 'The boss takes +15% damage from everyone for 24 h.'],
  m1: ['Paume de feu', 'Fire palm', 5, 1, '', 0, 'Attaque simple.', 'Simple attack.'],
  m2: ['Combo', 'Combo', 12, 1, 'streak', .1, '+10 % par jour d\'entraînement d\'affilée (jusqu\'à +50 %).', '+10% per training day in a row (up to +50%).'],
  m3: ['Méditation', 'Meditation', 0, 0, 'med', 2, 'Gratuit, une fois par jour où tu médites, t\'étires ou t\'entraînes : +2 points d\'énergie.', 'Free, once on a day you meditate, stretch or train: +2 energy points.'],
  s1: ['Lumière', 'Light', 5, 1.15, '', 0, 'Attaque simple, un peu plus forte.', 'Simple attack, a bit stronger.'],
  s2: ['Bénédiction', 'Blessing', 10, .3, 'gift', 10, 'Donne 10 points d\'énergie au membre qui a fait le moins de dégâts.', 'Gives 10 energy points to the member with the least damage.'],
  s3: ['Purification', 'Purify', 10, .5, 'pure', 1, 'Le boss ne peut plus bloquer pendant 24 h, pour toute l\'équipe.', 'The boss cannot block for 24 h, for the whole team.'],
  gm1: ['Coup de bouclier', 'Shield bash', 5, 1, '', 0, 'Attaque simple.', 'Simple attack.'],
  gm3: ['Flamme sacrée', 'Sacred flame', 12, 1, 'streak', .1, '+10 % par jour d\'entraînement d\'affilée (jusqu\'à +50 %).', '+10% per training day in a row (up to +50%).'],
  gs1: ['Lumière sacrée', 'Holy light', 5, 1.1, '', 0, 'Attaque simple, un peu plus forte.', 'Simple attack, a bit stronger.'],
  gs3: ['Aura de protection', 'Protective aura', 10, .5, 'pure', 1, 'Le boss ne peut plus bloquer pendant 24 h, pour toute l\'équipe.', 'The boss cannot block for 24 h, for the whole team.'],
  gr1: ['Coup de lance', 'Spear thrust', 5, 1, '', 0, 'Attaque simple.', 'Simple attack.'],
  gr3: ['Phalange', 'Phalanx', 10, .5, 'team', .1, '+10 % de dégâts pour toute l\'équipe pendant 24 h.', '+10% damage for the whole team for 24 h.'],
  mr1: ['Lame d\'ombre', 'Shadow blade', 3, 1, '', 0, 'Petite attaque rapide, seulement 3 points.', 'Quick little attack, only 3 points.'],
  mr3: ['Marque de l\'ombre', 'Shadow mark', 10, .5, 'trap', .15, 'Le boss prend +15 % de dégâts de tout le monde pendant 24 h.', 'The boss takes +15% damage from everyone for 24 h.'],
  rs1: ['Épines', 'Thorn shot', 5, 1, '', 0, 'Attaque simple.', 'Simple attack.'],
  rs3: ['Régénération', 'Regrowth', 10, .3, 'gift', 10, 'Donne 10 points d\'énergie au membre qui a fait le moins de dégâts.', 'Gives 10 energy points to the member with the least damage.'],
  ms1: ['Orbe de lumière', 'Light orb', 5, 1.1, '', 0, 'Attaque simple, un peu plus forte.', 'Simple attack, a bit stronger.'],
  ms3: ['Méditation profonde', 'Deep meditation', 0, 0, 'med', 2, 'Gratuit, une fois par jour où tu médites, t\'étires ou t\'entraînes : +2 points d\'énergie.', 'Free, once on a day you meditate, stretch or train: +2 energy points.'],
  gm: ['Poing de fer', 'Iron fist', 15, 1.25, 'unblk', 0, 'Grosse attaque qui ne peut pas être bloquée.', 'Big attack that cannot be blocked.'],
  gs: ['Marteau sacré', 'Holy hammer', 15, 1.2, 'team', .05, 'Attaque, et +5 % de dégâts pour l\'équipe pendant 24 h.', 'Attack, and +5% team damage for 24 h.'],
  gr: ['Charge', 'Charge', 15, 1.1, 'today', .3, '+30 % si tu t\'es entraîné aujourd\'hui.', '+30% if you trained today.'],
  mr: ['Assassinat', 'Assassinate', 15, 1, 'crit', .5, '1 chance sur 2 de coup critique (double dégâts).', '1 in 2 chance of a critical hit (double damage).'],
  rs: ['Ronces', 'Thorns', 15, 1.2, 'trap', .1, 'Attaque, et le boss prend +10 % de dégâts pendant 24 h.', 'Attack, and the boss takes +10% damage for 24 h.'],
  ms: ['Éveil', 'Awakening', 15, 1, 'refund', 4, 'Attaque qui te redonne 4 points d\'énergie.', 'Attack that gives you back 4 energy points.'],
  /* Attaque d'arme : une fois par jour, selon le type de l'arme équipée (son élément) */
  rf: ['Renforcer l\'équipe', 'Rally the team', 10, 0, 'team', .05, 'Donne +5 % de dégâts à toute l\'équipe pendant 24 h (jusqu\'à 3 fois en même temps).', 'Gives the whole team +5% damage for 24 h (up to 3 at once).'],
  wpf: ['Coup écrasant', 'Crushing blow', 15, 1, 'wcrit', 0, 'Marteau : toujours un coup critique (double dégâts). Une fois par jour.', 'Hammer: always a critical hit (double damage). Once a day.'],
  wpl: ['Percée', 'Pierce', 12, 1.5, 'pierce', 0, 'Lance : ne peut pas être bloquée et ignore la particularité du boss qui réduit tes dégâts. Une fois par jour.', 'Spear: cannot be blocked and ignores the boss trait that reduces your damage. Once a day.'],
  wpt: ['Entaille', 'Gash', 12, 1, 'bleed', 1, 'Hache : le boss saigne et reprend les mêmes dégâts 24 h plus tard. Une fois par jour.', 'Axe: the boss bleeds and takes the same damage again 24 h later. Once a day.'],
  wpg: ['Double lame', 'Twin blades', 10, .9, 'dual', 0, 'Dagues : 2 coups d\'un coup, chacun peut être critique. Une fois par jour.', 'Daggers: 2 hits at once, each can be critical. Once a day.'],
  wpv: ['Tir lointain', 'Long shot', 5, 2.5, '', 0, 'Arc : gros dégâts pour seulement 5 points d\'énergie. Une fois par jour.', 'Bow: big damage for only 5 energy points. Once a day.'],
  wpn: ['Estoc', 'Thrust', 10, 1.6, '', 0, 'Épée : attaque 60 % plus forte. Une fois par jour.', 'Sword: attack 60% stronger. Once a day.']
};
const WP_TYPE = {feu: ['Marteau', 'Hammer', 'wpf'], fou: ['Lance', 'Spear', 'wpl'], ter: ['Hache', 'Axe', 'wpt'], gla: ['Dagues', 'Daggers', 'wpg'], ven: ['Arc', 'Bow', 'wpv'], '': ['Épée', 'Sword', 'wpn']};
const wpType = w => { if (w && w.loot && w.item) { const W = RuneliftV2.WTYPE[w.item.t], k = RuneliftV2.atkOf(w.item); return [W.n[+w.item.s || 0][0], W.n[+w.item.s || 0][1], 'fltgvn'.includes(k) ? 'wp' + k : 'wpn']; } return WP_TYPE[(w && wpInfo(w).el) || ''] || WP_TYPE['']; }; /* Phase 3 : au raid, Bâton et Épée et bouclier frappent comme l'Épée */
const wpTypeName = w => { const t = wpType(w), el = (w && wpInfo(w).el) || ''; return T(t[0], t[1]) + (el && EL[el] ? ' ' + T('de ' + EL[el][0], 'of ' + EL[el][1]) : ''); };
const WP_ART = {feu: 1, fou: 1, ter: 1, gla: 1, ven: 1, neu: 1}; // images wp/<élément>.webp (neu : l'épée, sans élément)
function wpArt(w, sz = 48) { // l'image de l'arme : la case prend la couleur du rang, la lueur vient du niveau de forge
  if (w && w.loot && w.item && typeof Gear !== 'undefined') return Gear.art(w.item, sz); /* Phase 3 : arme de butin */
  const el = (w && wpInfo(w).el) || '', k = el || 'neu', l = w ? fgLv(w.name) : 0, g = l >= 10 ? 4 : l >= 7 ? 3 : l >= 4 ? 2 : l >= 1 ? 1 : 0, ec = el && EL[el] ? EL[el][2] : '#e5e7eb';
  return `<span class="wpico g${g}" style="--ec:${ec};--rc:${RKC[w && w.rk] || '#9aa3ad'};width:${sz}px;height:${sz}px">${WP_ART[k] ? `<img src="wp/${k}.webp" alt="" decoding="async" draggable="false">` : `<b class="wpnoimg">${esc((w && w.rk) || '')}</b>`}${g >= 3 ? '<i class="wpp"></i><i class="wpp b"></i>' : ''}<b class="wprk">${esc((w && w.rk) || '')}</b>${l ? `<b class="wplv">+${l}</b>` : ''}</span>`;
}
const wpAtkK = () => { const e = eqCur(); return e ? wpType(e)[2] : ''; };
/* Éléments : chaque boss de raid a une faiblesse ; les séries des muscles de cet élément donnent +50 % d'énergie cette semaine */
const EL = {feu: ['Feu', 'Fire', '#f97316', 'jambes', 'legs'], fou: ['Foudre', 'Lightning', '#facc15', 'poussée (pecs, épaules, triceps)', 'push (chest, shoulders, triceps)'], ter: ['Terre', 'Earth', '#a3e635', 'tirage (dos, biceps)', 'pull (back, biceps)'], gla: ['Glace', 'Ice', '#38bdf8', 'abdos', 'abs'], ven: ['Vent', 'Wind', '#2dd4bf', 'cardio', 'cardio'], lum: ['Lumière', 'Light', '#fde68a', 'étirements', 'stretching']};
const RA_WEAK = ['fou', 'gla', 'ven', 'lum', 'feu', 'ter']; // même ordre que RAID_BOSS
const COMP_EL = {panda: 'feu', sanglier: 'feu', rhino: 'ter', ours: 'ter', axolotl: 'gla', tortue: 'gla', renard: 'ven', panthere: 'ven', lion: 'fou', pegase: 'lum'};
function exEl(e) {
  if (isCardio(e)) return 'ven'; const L = libEntry(e.name), m = L && L.p ? L.p[0] : '';
  return ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'].includes(m) ? 'feu' : ['pectorals', 'delts', 'triceps', 'serratus anterior'].includes(m) ? 'fou' : ['lats', 'upper back', 'biceps', 'forearms', 'traps', 'levator scapulae', 'spine'].includes(m) ? 'ter' : ['abs', 'waist'].includes(m) ? 'gla' : '';
}
function raWeakBonus(wk, until = Infinity) { const w = RA_WEAK[raBossIdx(wk)], [a, end] = wkRange(wk), b = Math.min(end, until); let p = 0;
  if (w === 'lum') (S.stretchLog || []).forEach(x => { const t = +new Date(x.date); if (t >= a && t < b) p += (+x.sec || 0) / 360; });
  else S.history.forEach(h => { const t = +new Date(h.date); if (t < a || t >= b) return; h.exercises.forEach(e => { if (exEl(e) !== w) return; work(e.sets).forEach(s => { p += s.u === 'c' ? (+s.r || 0) / 6 : .5; }); }); });
  return p; }
function raElHtml(bi) { const w = RA_WEAK[bi], E = EL[w], ce = (() => { try { return compOn() ? COMP_EL[compSt().act] : ''; } catch (e) { return ''; } })();
  return `<div class="rdel" style="--ec:${E[2]}"><b>${T('Faible à', 'Weak to')} ${esc(T(E[0], E[1]))}</b><span class="small">${T(`Tes séries de ${E[3]} donnent +50 % d'énergie cette semaine.`, `Your ${E[4]} sets give +50% energy this week.`)}${ce === w ? ` <b>${T('Ton compagnon est du même élément : +10 % de dégâts.', 'Your companion shares this element: +10% damage.')}</b>` : ''}</span></div>`; }
const raName = k => RA_ATK[k] ? T(RA_ATK[k][0], RA_ATK[k][1]) : '?';
function raList(cl) { // 3 attaques propres à chaque classe
  if (PCL_K.includes(cl)) return [cl + '1', cl + '2', cl + '3'];
  if (PCL[cl] && cl.length === 2) return [cl + '1', cl, cl + '3'];
  return ['g1', 'g2'];
}
function raEarn(wk, until = Infinity, bear = 0) { // énergie gagnée par les séances de la semaine : 1 point par série, 1 par 3 min de cardio, 1 par 3 min d'étirements
  const [a, end] = wkRange(wk), b = Math.min(end, until); let p = 0;
  S.history.forEach(h => { const t = +new Date(h.date); if (t < a || t >= b) return; h.exercises.forEach(e => work(e.sets).forEach(s => { p += s.u === 'c' ? (+s.r || 0) / 3 : 1; })); });
  (S.stretchLog || []).forEach(x => { const t = +new Date(x.date); if (t >= a && t < b) p += (+x.sec || 0) / 180; });
  const tn = Math.min(4, attrB.nrg()); if (tn) p += tn * S.history.filter(h => { const t = +new Date(h.date); return t >= a && t < b; }).length;
  if (bear) {
    const first = raidWorkouts(wk, b - 1, true).sort((x, y) => +new Date(x.date) - +new Date(y.date)).slice(0, bear);
    p += first.filter(h => h.sec > 0 || tn < 4).length;
  }
  p += raWeakBonus(wk, until); // séries de l'élément qui fait mal au boss : +50 %
  return Math.floor(p);
}
const raDmg = wk => { if (raid11On()) { const st = r11State(wk), me = S.guild && S.guild.id ? S.guild.me : 'me'; return st && st.p[me] ? +st.p[me].d || 0 : 0; }
  return raDmgOld(wk); };
const raDmgOld = wk => { const c = raidContext(wk); return c ? raidBetaStored(c)?.players[c.playerId]?.directDamage || 0 : 0; };
const raMyId = () => S.guild && (S.guild.mem || []).length ? S.guild.me : FRS().file;
function raPub(wk) { /* ce que je partage avec ma guilde / mes amis */
  const c = raidContext(wk); if (!c) return {d: 0, b: [], g: {}, h: [], kl: 0, ds: []};
  const state = raidBetaStored(c), p = state?.players[c.playerId];
  return {d: p?.directDamage || 0, b: [], g: {}, h: (p?.hits || []).slice(-4), kl: state?.finisher?.attackerId === c.playerId ? 1 : 0, ds: raDays(wk, raBossIdx(wk) === 4)};
}
function raSafe(x) { // données de raid reçues d'un autre membre : on vérifie tout
  x = safeIn(x); if (!x || typeof x !== 'object' || Array.isArray(x)) return null; const now = Date.now();
  const b = (Array.isArray(x.b) ? x.b : []).slice(0, 8).map(y => ({k: ['team', 'trap', 'pure'].includes(y && y.k) ? y.k : '', v: Math.max(0, Math.min(.3, +y.v || 0)), u: Math.min(now + 25 * 3600e3, +y.u || 0)})).filter(y => y.k && y.u > now);
  const g = {}; Object.entries(x.g && typeof x.g === 'object' ? x.g : {}).slice(0, 20).forEach(([k, v]) => { if (/^[\w-]{1,64}$/.test(k)) g[k] = Math.max(0, Math.min(200, Math.round(+v || 0))); });
  const h = (Array.isArray(x.h) ? x.h : []).slice(-4).map(y => ({k: RA_ATK[y && y.k] ? y.k : '', d: Math.max(0, Math.min(5000, Math.round(+y.d || 0))), t: +y.t || 0, cr: y.cr ? 1 : 0, bl: y.bl ? 1 : 0})).filter(y => y.k);
  return {b, g, h, kl: x.kl ? 1 : 0, d: Math.max(0, Math.round(+x.d || 0)), ds: (Array.isArray(x.ds) ? x.ds : []).slice(0, 7).filter(d => /^\d{4}-\d\d-\d\d$/.test(d))};
}
const cardRa = (d, wk) => d && d.rd && d.rd.wk === wk && d.rd.a ? raSafe(d.rd.a) : null;
/* État du raid de la semaine : toujours le raid partagé (guilde, amis) ou le raid local hors connexion */
function raidState(wk) { const context = raidContext(wk); return context ? raidBetaSnapshot(context) : null; }
function raAvail(wk, st = raidState(wk)) { return st ? raidBetaEnergy(st) : 0; }
function raStreak(now = Date.now()) { const days = new Set(S.history.map(h => dkey(new Date(h.date)))); let n = 0; const d = new Date(now); if (!days.has(dkey(d))) d.setDate(d.getDate() - 1); while (days.has(dkey(d)) && n < 30) { n++; d.setDate(d.getDate() - 1); } return n; }
function raCardioMin(wk) { const [a, b] = wkRange(wk); let m = 0; S.history.forEach(h => { const t = +new Date(h.date); if (t >= a && t < b) h.exercises.forEach(e => work(e.sets).forEach(s => { if (s.u === 'c') m += +s.r || 0; })); }); return m; }
function raMult(k, now = Date.now()) { // multiplicateur réel de l'attaque, avec son bonus si la condition est remplie
  const A = RA_ATK[k]; let m = A[3];
  if (A[4] === 'cardio' && raCardioMin(wkKey(new Date(now))) >= 20) m += A[5];
  if (A[4] === 'streak') m += Math.min(.5, raStreak(now) * A[5]);
  if (A[4] === 'today' && S.history.some(h => dkey(new Date(h.date)) === dkey(now))) m += A[5];
  return m;
}
function raAttack(k) {
  if (!raidClientReady()) { toast(raidClientMissing()); return; }
  raidUiAsk(k);
}
function raRefresh() {
  raNotif();
  const box = document.querySelector('#app .raidbox');
  if (!box) { render(); return; }
  const prior = box.querySelector('.raid-presentation');
  const meterSelectors = ['.rdhero .rdhpbar i', '.raid-sticky .rdhpbar i', '[data-raid-resonance] .rdbar i'];
  const widths = prior && meterSelectors.map(selector => prior.querySelector(selector).getBoundingClientRect().width);
  box.innerHTML = raidCard();
  raidUiRefresh(prior, box.querySelector('.raid-presentation'), meterSelectors, widths);
  raidUiSticky();
  focusRaidNotice();
  try { snapLater(); } catch (e) {}
  try { const hb = document.querySelector('.hbtn[data-v="gchat"]'); if (hb) hb.outerHTML = chatBtn(); } catch (e) {}
} // seule la carte du raid est redessinée : pas de rechargement de la page
let raShT = 0;
/* Résumé du raid pour les rappels hors de l'appli (téléphone : tâche Android ; web : service worker) */
function raBrief() {
  try {
    if (!GAME()) return null;
    if (raid11On()) { /* 5.2 : rappel de fin de raid lu par sw.js, avec l'énergie du raid aux dés */
      const wk = wkKey(new Date()), st = r11State(wk), en = r11Energy(wk).stock, nm = RAID_BOSS[raBossIdx(wk)], me = S.guild && S.guild.id ? S.guild.me : 'me';
      return {wk, end: wkRange(wk)[1], en, can: en > 0 && !RaidDice.done(st) ? 1 : 0, mt: st && st.p[me] ? +st.p[me].t || 0 : 0, bn: T(nm[0], nm[1]).replace(/^./, c => c.toUpperCase())};
    }
    const wk = wkKey(new Date()), st = raidState(wk); if (!st) return null;
    const en = raAvail(wk, st), nm = RAID_BOSS[raBossIdx(wk)], bn = T(nm[0], nm[1]).replace(/^./, c => c.toUpperCase());
    return {wk, end: st.state.endsAt, en, can: raList(clsCur()).some(key => { const attack = raidBetaAction(st, key, Date.now()); return attack && attack.cost > 0 && en >= attack.cost; }) ? 1 : 0, mt: st.state.players[st.context.playerId]?.hits?.at(-1)?.t || 0, bn};
  } catch (e) { return null; }
}
function raRm() { // les autres combattants du raid (guilde, sinon amis) : [uid, nom]
  const g = S.guild && (S.guild.mem || []).length ? S.guild : null;
  if (g) return (g.mem || []).filter(m => m.uid !== g.me).slice(0, 30).map(m => [sUid(m.uid), String(m.n || '')]).filter(x => x[0]);
  return (FRS().list || []).filter(f => fbIs(f.c)).slice(0, 30).map(f => [f.c.slice(3), String(f.n || '')]);
}
function raShare() { clearTimeout(raShT); raShT = setTimeout(() => { try { bgSync(); remindSync(); } catch (e) {} try { if (S.guild && typeof gldSync === 'function') { window.raSoft = 1; gldSync(true); } } catch (e) {} try { if (FRS().list.length && typeof frPublish === 'function') frPublish(true); } catch (e) {} try { if (cbOn()) cbPush(false); } catch (e) {} }, 1500); }
function raidCheck() {
  if (raid11On()) return; /* 5.1 : l'ancien raid ne lit plus Firestore */
  if (!GAME() || !raidClientReady()) return;
  const now = new Date(), wk = wkKey(now), pw = prevWk(wk);
  [...new Set([pw, wk, ...Object.keys(S.raidBetaSessions || {})])].forEach(w => { if (raidContext(w)) raidBetaCheck(w); });
}
/* ---------- Phase 5.1 : raid aux 5 dés (règles pures : raid-dice.js) ----------
   Énergie : séances de la semaine (1 à 3 chacune), 6 en stock (+ Monument de guilde), assauts dépensés gardés dans S.r11.sp[semaine].
   Guilde : un document guilds/{gid}/raid11/{semaine}, lu à l'ouverture (60 s de cache) et écrit en une transaction par assaut.
   Sans guilde : le même raid, gardé sur le téléphone (S.r11.solo). */
const RAID11 = true;
const raid11On = () => RAID11 && !window.raidOld && typeof RaidDice === 'object' && GAME(); /* window.raidOld : ancien raid, gardé pour ses tests jusqu'au retrait de son code (passe fiabilité) */
const r11S = () => { const R = S.r11 = S.r11 && typeof S.r11 === 'object' ? S.r11 : {}; ['sp', 'solo', 'loot', 'seen', 'bon'].forEach(k => { if (!R[k] || typeof R[k] !== 'object') R[k] = {}; }); return R; };
const r11Cache = new Map();
const r11Key = wk => S.guild && S.guild.id ? S.guild.id + '/' + wk : 'solo/' + wk;
function r11State(wk) { const R = r11S(); return S.guild && S.guild.id ? (r11Cache.get(r11Key(wk)) || {}).st || (R.last && R.last.k === r11Key(wk) ? R.last.st : null) : R.solo[wk] || null; }
const r11Members = () => S.guild && S.guild.id ? Math.max(1, (S.guild.mem || []).length) : 1;
function r11Gains(wk) {
  const [a, b] = wkRange(wk), pc = prCounts();
  return S.history.filter(h => { const t = +new Date(h.date); return t >= a && t < b; }).map(h => ({t: +new Date(h.date),
    e: RaidDice.energyOf({sets: h.exercises.reduce((u, e) => u + work(e.sets).length, 0), min: +h.duration || 0, pr: pc.get(h.id) || 0,
      cmin: h.exercises.length && h.exercises.every(isCardio) ? +h.duration || 0 : 0})})) /* 12.37.1 : cardio seul = minutes continues */.filter(x => x.e > 0)
    .concat((r11S().bon[wk] || []).map(x => ({t: +x.t, e: +x.e || 0}))); /* 5.2 : Parchemin de raid */
}
function r11Energy(wk = wkKey(new Date())) { const mon = typeof gldMonFx === 'function' ? gldMonFx() : {nrg: 0}; return RaidDice.energy(r11Gains(wk), r11S().sp[wk] || [], RaidDice.STOCK + (mon.nrg || 0)); }
/* Parchemin de raid : +n énergie maintenant (refusé si le stock est plein) */
function r11Bonus(n) { const wk = wkKey(new Date()), en = r11Energy(wk); if (en.stock >= en.cap) return false; const R = r11S(); R.bon[wk] = [...(R.bon[wk] || []), {t: Date.now(), e: n}]; return true; }
const r11Doc = wk => fbDb().collection('guilds').doc(S.guild.id).collection(RaidDice.DOC).doc(wk);
/* Un document Firestore → état (les horodatages du serveur deviennent des millisecondes) */
function r11From(d) {
  if (!d || d.v !== RaidDice.V) return null; const ms = x => x && typeof x.toMillis === 'function' ? x.toMillis() : +x || 0, p = {};
  for (const [k, v] of Object.entries(d.p || {})) p[k] = {n: String(v.n || '?').slice(0, 24), d: Math.max(0, +v.d || 0), a: Math.max(0, +v.a || 0), t: ms(v.t)};
  const rl = {}; for (const k of RaidDice.RELAYS) if (d.rl && d.rl[k] && d.rl[k].u) rl[k] = {u: String(d.rl[k].u), t: ms(d.rl[k].t)};
  return {v: d.v, wk: String(d.wk), b: +d.b || 0, hp: Math.max(0, +d.hp || 0), mx: Math.max(1, +d.mx || 1), p, la: d.la || '', at: ms(d.at), po: Math.max(0, Math.min(99, +d.po || 0)), ...(d.bt ? {bt: ms(d.bt)} : {}), rl};
}
let r11Busy = false;
async function r11Load(force) {
  const wk = wkKey(new Date()), key = r11Key(wk), c = r11Cache.get(key);
  if (!S.guild || !S.guild.id || r11Busy || (!force && c && Date.now() - c.at < 60000)) return;
  try { const doc = await r11Doc(wk).get(); const st = doc.exists ? r11From(doc.data()) : null; r11Cache.set(key, {st, at: Date.now()}); if (st) { r11S().last = {k: key, st}; saveLocal(); } r11Loot(wk); if (cur().v === 'graid') render(); else if (typeof Village === 'object' && document.querySelector('[data-vlin="monument"][data-st="altar"]')) Village.refresh(); }
  catch (e) { r11Cache.set(key, {st: c && c.st, at: Date.now(), err: 1}); }
}
/* Envoi d'un assaut : une transaction (lecture + écriture) ; sans guilde, sur le téléphone */
async function r11Submit(wk, dmg, x = {}) {
  /* 12.56.2 : maîtrise, quête de jeu et matériaux seulement quand l'assaut est vraiment enregistré (pas à chaque nouvel essai) */
  const paid = () => { try { if (typeof pclWin === 'function') pclWin(5); } catch (e) {} try { if (S.guild && S.guild.id && typeof gqTick === 'function') gqTick('raid', 1); } catch (e) {} try { if (typeof matAdd === 'function') ['ore', 'wood', 'herb'].forEach(k => matAdd(k, 1)); } catch (e) {} };
  const R = r11S(), me = S.guild && S.guild.id ? S.guild.me : 'me', name = (typeof myNm === 'function' ? myNm() : '').slice(0, 24) || T('Aventurier', 'Adventurer');
  delete R.pend;
  if (!S.guild || !S.guild.id) {
    const st = R.solo[wk] || RaidDice.empty(wk, raBossIdx(wk), 1); R.solo[wk] = RaidDice.apply(st, me, name, dmg, Date.now(), x) || st; paid(); save(); r11Loot(wk); return true;
  }
  try {
    const db = fbDb(), ref = r11Doc(wk), FV = firebase.firestore.FieldValue;
    const st = await db.runTransaction(async tx => {
      const doc = await tx.get(ref), old = doc.exists ? r11From(doc.data()) : null, base = old || RaidDice.empty(wk, raBossIdx(wk), r11Members());
      const now = Date.now(), next = RaidDice.apply(base, me, name, dmg, now, x); if (!next) throw new Error('raid11');
      const raw = doc.exists ? doc.data() : {}, out = {v: next.v, wk: next.wk, b: next.b, hp: next.hp, mx: next.mx, la: me, at: FV.serverTimestamp(), p: {}, po: next.po, rl: {}};
      for (const [k, v] of Object.entries(next.p)) out.p[k] = k === me ? {n: v.n, d: v.d, a: v.a, t: FV.serverTimestamp()} : (doc.exists ? raw.p[k] : v);
      /* 5.2 : rupture et relais posés par cet assaut = heure du serveur ; le reste est recopié tel quel */
      if (next.bt === now) out.bt = FV.serverTimestamp(); else if (raw.bt) out.bt = raw.bt;
      for (const k of RaidDice.RELAYS) if (next.rl[k]) out.rl[k] = next.rl[k].t === now && next.rl[k].u === me ? {u: me, t: FV.serverTimestamp()} : (raw.rl || {})[k];
      tx.set(ref, out); return next;
    });
    r11Cache.set(r11Key(wk), {st, at: Date.now()}); R.last = {k: r11Key(wk), st}; paid(); save(); r11Loot(wk); try { gldSync(true); } catch (e) {} return true;
  } catch (e) {
    /* Les règles ou le réseau refusent : l'assaut reste à envoyer (il sera renvoyé à l'ouverture du raid) */
    const why = String((e && (e.code || e.message)) || ''); R.pend = {wk, dmg, x, t: Date.now(), err: why.slice(0, 60)}; save();
    if (/permission/i.test(why)) toast(T('Assaut gardé : le serveur refuse l’envoi. Les règles Firebase du raid doivent être publiées dans la console Firebase.', 'Assault kept: the server refuses it. The raid Firebase rules must be published in the Firebase console.'));
    else toast(T('Assaut gardé : il sera envoyé à ta guilde dès que possible.', 'Assault kept: it will be sent to your guild as soon as possible.')); return false;
  }
}
/* Lance un assaut : dépense 1 énergie, ouvre l'écran de combat du Donjon pour 3 tours */
/* 12.55.0 : Expédition de raid. Deck de Runes (RaidDice.DECK_MAX), 4 vagues avec une récompense entre chacune, puis le boss (3 tours).
   L'énergie est prise au départ ; l'état entre deux vagues est gardé dans r11S().ex (run du moteur, sans carte). Guildes seulement. */
const r11Pool = () => { try { const G = S.rogue || {}; return [...new Set([...RogueRunes.starters(), ...(G.unlocked || [])])].filter(id => RogueRunes.get(id)); } catch (e) { return []; } };
const r11RName = id => { try { const d = RogueRunes.get(id); return T(d.name[0], d.name[1]); } catch (e) { return id; } };
function r11Deck() { const R = r11S(), P = r11Pool(); R.deck = (R.deck || []).filter(id => P.includes(id)).slice(0, RaidDice.DECK_MAX); return R.deck; }
const r11ExOn = () => { const R = r11S(); return !!(R.ex && R.ex.wk === wkKey(new Date())); };
const r11Weak = wk => RaidDice.weakOf(wk) === 'ble' ? [T('Saignement', 'Bleed'), T('Coups directs', 'Direct hits')] : [T('Coups directs', 'Direct hits'), T('Saignement', 'Bleed')];
function r11Go() {
  if (!S.guild || !S.guild.id) { toast(T('Le raid se joue en guilde : rejoins-en une ou crée la tienne.', 'The raid is played with a guild: join one or create your own.')); return; }
  const wk = wkKey(new Date()), en = r11Energy(wk), R = r11S();
  if (r11ExOn()) { r11Next(); return; }
  if (R.pend && !R.pend.live) { r11Submit(R.pend.wk, R.pend.dmg, R.pend.x); return; }
  if (en.stock < 1) { toast(T('Plus d’énergie : fais une séance pour en regagner.', 'No energy left: do a workout to get some back.')); return; }
  if (typeof RogueUI !== 'object' || RogueUI.raidOn()) return;
  r11DeckOpen();
}
/* 12.59.0 : Runes du deck classées par famille, comme le Grimoire du Donjon */
const R11_FAM = [['legend', ['Légendaires', 'Legendary']], ['echo', ['Tempo, Écho et Surcharge', 'Tempo, Echo and Overload']], ['crit', ['Critique et Précision', 'Critical and Precision']], ['fort', ['Garde et Contre', 'Guard and Counter']], ['bleed', ['Saignement', 'Bleed']], ['sang', ['Sacrifice et Sang', 'Sacrifice and Blood']], ['alch', ['Alchimie et Reliques', 'Alchemy and Relics']], ['sac', ['Sac de dés', 'Dice bag']], ['gold', ['Or et universelles', 'Gold and universal']]];
function r11DeckOpen() {
  const wk = wkKey(new Date()), P = r11Pool(), D = r11Deck(), w = r11Weak(wk), bi = raBossIdx(wk);
  const chip = id => `<button class="btn sm${D.includes(id) ? ' primary' : ''}" style="margin:3px" data-act="r11-rune" data-k="${esc(id)}">${esc(r11RName(id))}</button>`;
  const html = `<div class="row between"><h2 style="margin:0">${T('Expédition de raid', 'Raid expedition')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small" style="margin:6px 0">${esc(T(...RAID_BOSS[bi]))} · ${T('faible au', 'weak to')} <b>${w[0]}</b>, ${T('résiste aux', 'resists')} <b>${w[1]}</b>.</p>
    <p class="small muted" style="margin:0 0 8px">${T(`Choisis jusqu’à ${RaidDice.DECK_MAX} Runes. Tu affrontes ${RaidDice.WAVES.length} vagues, avec une récompense après chacune, puis le boss pendant ${RaidDice.TURNS} tours. Seuls les dégâts au boss comptent pour la guilde.`, `Pick up to ${RaidDice.DECK_MAX} Runes. You face ${RaidDice.WAVES.length} waves, with a reward after each one, then the boss for ${RaidDice.TURNS} turns. Only boss damage counts for the guild.`)}</p>
    <div class="small" style="margin:0 0 4px"><b>${T('Ton deck', 'Your deck')} ${D.length}/${RaidDice.DECK_MAX}</b></div>${D.length ? `<div class="small" style="margin:0 0 8px">${D.map(id => `<div style="margin:3px 0"><b>${esc(r11RName(id))}</b> · <span class="muted">${esc(typeof RogueUI === 'object' && RogueUI.runeInfo ? RogueUI.runeInfo(id) : '')}</span></div>`).join('')}</div>` : ''}<div style="max-height:46vh;overflow:auto;margin:0 -3px">${R11_FAM.map(([k, l]) => { const L = P.filter(id => { try { return (RogueRunes.get(id).arch || 'echo') === k; } catch (e) { return k === 'echo'; } }); return L.length ? `<div class="small" style="margin:8px 3px 2px;color:#d9b77a;letter-spacing:.06em">${esc(T(...l))}</div>${L.map(chip).join('')}` : ''; }).join('')}</div>
    <button class="btn primary block" style="margin-top:10px" data-act="r11-start">${ic('swords', 16)} ${T('Partir · 1 énergie', 'Set out · 1 energy')}</button>`;
  const m = document.querySelector('.modal .r11dk'); if (m) m.innerHTML = html; else modal(`<div class="r11dk">${html}</div>`);
}
function r11Start() {
  const wk = wkKey(new Date()), en = r11Energy(wk), R = r11S(); if (!S.guild || !S.guild.id || en.stock < 1 || r11ExOn() || (typeof RogueUI === 'object' && RogueUI.raidOn())) return;
  const n = (R.sp[wk] || []).length + 1, me = S.guild.me, player = RogueUI._sheet();
  const run0 = RogueEngine.newRun({seed: RaidDice.seed(wk, me, n), player, biome: 'catacombes'});
  const run = {...run0, map: {floors: []}, top: 6, runes: RogueRunes.fit(r11Deck().map(id => ({id}))) || run0.runes};
  R.sp[wk] = [...(R.sp[wk] || []), Date.now()]; R.pend = {wk, dmg: 0, t: Date.now(), live: 1}; R.ex = {wk, n, i: 0, run, t: Date.now()}; save(); closeAll();
  r11Next();
}
/* Lance la vague en cours (ou le boss) */
function r11Next() {
  const R = r11S(), X = R.ex; if (!X || typeof RogueUI !== 'object' || RogueUI.raidOn()) return;
  if (X.offer) { r11Reward(); return; }
  const me = S.guild && S.guild.id ? S.guild.me : 'me', bi = raBossIdx(X.wk);
  let combat, name = '', art = '';
  if (X.i < RaidDice.WAVES.length) combat = RaidDice.waveStart(RogueEngine, X.run, {week: X.wk, uid: me, n: X.n, i: X.i});
  else { const st = r11State(X.wk), now = Date.now(); combat = RaidDice.bossStart(RogueEngine, X.run, {week: X.wk, n: X.n, boss: bi, relays: RaidDice.relays(st, now), broken: RaidDice.broken(st, now)}); name = T(...RAID_BOSS[bi]); art = `boss/rc${bi}.webp`; }
  const ok = RogueUI.raidStart({run: X.run, combat, name, art, onDone: (dmg, c) => r11After(dmg, c)});
  if (!ok) toast(T('L’expédition n’a pas pu reprendre.', 'The expedition could not resume.'));
}
function r11After(dmg, c) {
  const R = r11S(), X = R.ex; if (!X || !c || !c.raid11) return;
  if (c.raid11.boss) { const mon = typeof gldMonFx === 'function' ? gldMonFx() : {posture: 0}, left = RaidDice.leftOf(c), x = {gain: RaidDice.postureGain(dmg, left.length, mon.posture), left};
    delete R.ex; if (R.pend) R.pend.x = x; save(); r11Submit(X.wk, dmg, x).then(() => { RC = {}; if (cur().v === 'graid') render(); }); notice(T(`Expédition terminée : ${gFmt(dmg)} dégâts au boss`, `Expedition complete: ${gFmt(dmg)} damage to the boss`)); return; }
  if (c.over !== 'win') { delete R.ex; save(); r11Submit(X.wk, 0, {gain: 0, left: []}).then(() => { RC = {}; if (cur().v === 'graid') render(); }); notice(T(`Ton expédition s’arrête à la vague ${c.raid11.wave}. Aucun dégât au boss cette fois.`, `Your expedition ends at wave ${c.raid11.wave}. No boss damage this time.`)); return; }
  let next = X.run; try { next = RogueEngine.finishCombat(X.run, c); } catch (e) {}
  const P = r11Pool().filter(id => !(next.runes || []).some(r => r && r.id === id)), rid = P.length ? P[RaidDice.seed(X.wk, 'rw' + X.i, X.n) % P.length] : '';
  X.run = next; X.i++; X.offer = {rune: rid}; X.t = Date.now(); save();
  setTimeout(r11Reward, 350);
}
function r11Reward() {
  const R = r11S(), X = R.ex; if (!X || !X.offer) return; const run = X.run, mx = (run.player && run.player.maxHp) || 1, hp = Math.round(run.hp || 0), free = (run.runes || []).some(r => !r);
  const opt = (k, t, s, ok = true) => `<button class="btn block" style="text-align:left;margin-top:8px" data-act="r11-pick" data-k="${k}" ${ok ? '' : 'disabled'}><b>${t}</b><br><span class="small muted">${s}</span></button>`;
  modal(`<div class="r11rw"><h2 style="margin:0">${T(`Vague ${X.i} vaincue`, `Wave ${X.i} cleared`)}</h2><p class="small muted" style="margin:4px 0 6px">${T('PV', 'HP')} ${hp} / ${mx} · ${X.i < RaidDice.WAVES.length ? T(`Prochaine : vague ${X.i + 1}`, `Next: wave ${X.i + 1}`) : T('Prochain : le boss', 'Next: the boss')}</p>
    ${X.offer.rune ? opt('rune', T(`Rune : ${r11RName(X.offer.rune)}`, `Rune: ${r11RName(X.offer.rune)}`), free ? T('Ajoutée à ta barre pour cette expédition.', 'Added to your bar for this expedition.') : T('Ta barre est pleine.', 'Your bar is full.'), free) : ''}
    ${opt('heal', T('Soin', 'Heal'), T('Rend 35 % de tes PV.', 'Restores 35% of your HP.'))}
    ${opt('potion', T('Potion de soin', 'Healing potion'), T('Une potion de plus dans ta ceinture.', 'One more potion in your belt.'))}</div>`);
}
function r11Pick(k) {
  const R = r11S(), X = R.ex; if (!X || !X.offer) return; let run = X.run;
  try { if (k === 'rune' && X.offer.rune) run = RogueEngine.addRune(run, X.offer.rune) || run;
    else if (k === 'heal') run = {...run, hp: Math.min(run.player.maxHp, Math.round(run.hp + run.player.maxHp * .35))};
    else if (k === 'potion') run = RogueEngine.addPotion(run, 'soin') || run; } catch (e) {}
  X.run = run; delete X.offer; save(); closeAll(); setTimeout(r11Next, 250);
}
/* Reprise : un assaut interrompu (appli fermée) ou pas encore envoyé ; une expédition en cours attend qu'on la reprenne */
function r11Resume() {
  try { const R = r11S(), back = typeof RogueUI === 'object' ? RogueUI.raidRecover() : null; if (!R.pend) return;
    if (R.ex && R.ex.wk !== R.pend.wk) delete R.ex;
    if (back && back.combat && back.combat.raid11 && !back.combat.raid11.boss && R.ex) return; /* vague interrompue : on la reprendra */
    if (R.ex && !back) return;
    if (back) { delete R.ex; const left = RaidDice.leftOf(back.combat); Object.assign(R.pend, {dmg: back.dmg, x: {gain: RaidDice.postureGain(back.dmg, left.length, (gldMonFx() || {}).posture), left}, live: 0, t: 0}); }
    if (R.pend.live) { if (typeof RogueUI === 'object' && RogueUI.raidOn()) return; Object.assign(R.pend, {live: 0, t: 0}); }
    if (!R.pend.t || Date.now() - R.pend.t > 60000) r11Submit(R.pend.wk, R.pend.dmg, R.pend.x); } catch (e) {}
}
/* Butin quand le boss tombe : pour chaque participant qui a fait des dégâts */
function r11Loot(wk) {
  const st = r11State(wk), R = r11S(), me = S.guild && S.guild.id ? S.guild.me : 'me';
  if (!RaidDice.done(st) || R.loot[wk] || !(st.p[me] && st.p[me].d > 0)) return;
  R.loot[wk] = 1; const mon = typeof gldMonFx === 'function' ? gldMonFx() : {core: 0, gem: 0}, cores = 1 + RuneliftV2.fx(S).coreBonus + (mon.core || 0), part = Math.round(RaidDice.share(st, me) * 100);
  /* titres et bannières de boss (Armurerie) : comme l'ancien raid, S.raidLoot b<boss> et mvp (meilleur de la semaine) */
  const L = S.raidLoot = S.raidLoot || {}, bi = st.b, top = RaidDice.rows(st)[0], mvp = !!(top && top.uid === me && !L['w' + wk]); L['w' + wk] = 1; L['b' + bi] = wk; if (mvp) L.mvp = (L.mvp || 0) + 1;
  matAdd('soulStone', 1); matAdd('raidCore', cores); let gear = null; try { gear = Gear.raid(); } catch (e) {} if (mon.gem) try { Gear.giveGem([0, 1, 0, 0], ['du Monument de guilde', 'from the Guild Monument']); } catch (e) {}
  const gold = 100 + Math.round(4 * part); goldAdd('r11' + wk, gold); save();
  notice(T(`Boss de raid vaincu ! Ta part : ${part} %. +${gold} Or, +${cores} Cœur${cores > 1 ? 's' : ''} de raid, +1 Pierre d’âme${gear && gear.it ? ', ' + Gear.name(gear.it) : ''}.`, `Raid boss defeated! Your share: ${part}%. +${gold} Gold, +${cores} Raid core${cores > 1 ? 's' : ''}, +1 Soul stone${gear && gear.it ? ', ' + Gear.name(gear.it) : ''}.`) + (typeof titleOf === 'function' ? ' ' + T(`Titre débloqué : ${titleOf('rl' + bi)}`, `Title unlocked: ${titleOf('rl' + bi)}`) + (mvp ? ' · ' + titleOf('rmvp0') : '') : ''));
}
function raid11Card() {
  r11Resume(); setTimeout(() => r11Load(), 300);
  if (!S.guild || !S.guild.id) return `<div class="r11"><p class="small" style="margin:0 0 10px">${T('Le raid se joue en guilde : rejoins une guilde ou crée la tienne pour partir en expédition contre le boss de la semaine.', 'The raid is played with a guild: join a guild or create your own to set out on expeditions against the weekly boss.')}</p><button class="btn sm primary" data-act="go" data-v="gguild">${T('Ma guilde', 'My guild')}</button></div>`;
  const wk = wkKey(new Date()), bi = raBossIdx(wk), st = r11State(wk), en = r11Energy(wk), mx = st ? st.mx : RaidDice.hpFor(r11Members()), hp = st ? st.hp : mx, pct = Math.round(100 * hp / mx), me = S.guild && S.guild.id ? S.guild.me : 'me', R = r11S();
  const rows = RaidDice.rows(st).map((x, k) => `<div class="r11row${x.uid === me ? ' me' : ''}"><span>${k + 1}</span><b>${esc(x.n)}</b><small>${x.a} ${T(x.a > 1 ? 'assauts' : 'assaut', x.a > 1 ? 'assaults' : 'assault')}</small><em>${gFmt(x.d)}</em></div>`).join('');
  const dots = Array.from({length: en.cap}, (_, k) => `<i class="${k < en.stock ? 'on' : ''}"></i>`).join('');
  const done = RaidDice.done(st), now = Date.now(), brk = RaidDice.broken(st, now), po = st ? st.po || 0 : 0, hh = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
  const RL = {poi: [T('Poison', 'Poison'), '#22c55e'], ble: [T('Saignement', 'Bleed'), '#ef4444'], mar: [T('Marque', 'Mark'), '#a855f7']};
  const relays = RaidDice.relays(st, now).map(k => { const r = st.rl[k], who = st.p[r.u] ? st.p[r.u].n : '?'; return `<span class="r11rl" style="--c:${RL[k][1]}"><b>${RL[k][0]}</b> ${T('de', 'from')} ${esc(who)} · ${hh(+r.t + RaidDice.RELAY_MS - now)}</span>`; }).join('');
  const posture = done ? '' : `<div class="r11po${brk ? ' brk' : ''}"><div class="r11pol"><span>${brk ? T('Boss brisé : dégâts × 1,5', 'Boss broken: damage × 1.5') : T('Posture du boss', 'Boss posture')}</span><b>${brk ? hh(RaidDice.brokenLeft(st, now)) : po + ' / 100'}</b></div><div class="r11pob"><i style="width:${brk ? 100 : po}%"></i></div></div>
    ${relays ? `<div class="r11rls">${relays}</div>` : ''}`;
  return `<div class="r11"><div class="r11boss"><img src="boss/rc${bi}.webp" alt=""><div><small>${S.guild && S.guild.id ? T('Raid de guilde', 'Guild raid') : T('Raid seul', 'Solo raid')} · ${T('jusqu’à dimanche soir', 'until Sunday night')}</small><b>${esc(T(...RAID_BOSS[bi]))}</b></div></div>
    <div class="r11hp"><i style="width:${pct}%"></i><span>${gFmt(hp)} / ${gFmt(mx)} ${T('PV', 'HP')}</span></div>
    ${posture}${done ? `<p class="r11done">${T('Boss vaincu ! Le butin est donné à chaque participant. Nouveau boss lundi.', 'Boss defeated! Every participant gets the loot. New boss on Monday.')}</p>` : `
    <div class="r11en"><span>${T('Énergie', 'Energy')}</span><span class="r11dots">${dots}</span><b>${en.stock}/${en.cap}</b></div>
    <button class="btn primary block" data-act="r11-go" ${en.stock > 0 || R.pend || r11ExOn() ? '' : 'disabled'}>${ic('swords', 16)} ${r11ExOn() ? T(`Reprendre l’expédition · ${R.ex.i < RaidDice.WAVES.length ? T(`vague ${R.ex.i + 1}`, `wave ${R.ex.i + 1}`) : T('boss', 'boss')}`, `Resume the expedition · ${R.ex.i < RaidDice.WAVES.length ? `wave ${R.ex.i + 1}` : 'boss'}`) : R.pend && !R.pend.live ? T('Envoyer l’assaut en attente', 'Send the pending assault') : T('Partir en expédition · 1 énergie', 'Set out on an expedition · 1 energy')}</button>
    <p class="small muted" style="margin:6px 0 0">${(() => { const w = r11Weak(wk); return T(`Une expédition = ${RaidDice.WAVES.length} vagues avec ton deck de Runes, une récompense après chacune, puis ${RaidDice.TURNS} tours contre le boss. Cette semaine, il est faible au ${w[0]} et résiste aux ${w[1]}.`, `An expedition = ${RaidDice.WAVES.length} waves with your Rune deck, a reward after each one, then ${RaidDice.TURNS} turns against the boss. This week it is weak to ${w[0]} and resists ${w[1]}.`); })()} ${T('Énergie : 1 par séance de 3 séries, 2 à 12 séries ou 30 min, 3 avec un record ; en cardio 1 dès 20 min, 2 dès 45 min ; 6 au plus, remise à zéro le lundi.', 'Energy: 1 per workout of 3 sets, 2 at 12 sets or 30 min, 3 with a record; cardio 1 from 20 min, 2 from 45 min; 6 at most, reset on Monday.')}</p>
    <p class="small muted" style="margin:4px 0 0">${T('Chaque assaut remplit la Posture du boss ; à 100, il est brisé 6 h pour toute la guilde. Finir un assaut avec du Poison, du Saignement ou une Marque sur le boss le laisse 6 h aux suivants.', 'Each assault fills the boss’s posture; at 100, it is broken for 6 h for the whole guild. Ending an assault with Poison, Bleed or a Mark on the boss leaves it for the next 6 h.')}</p>`}
    <h4 style="margin:12px 0 6px">${T('Dégâts de la semaine', 'This week’s damage')}</h4>${rows || `<p class="small muted" style="margin:0">${T('Personne n’a encore attaqué. Lance le premier assaut !', 'Nobody has attacked yet. Launch the first assault!')}</p>`}
    ${S.guild && S.guild.id ? `<button class="btn sm ghost block" style="margin-top:8px" data-act="r11-sync">${ic('refresh', 14)} ${T('Actualiser', 'Refresh')}</button>` : ''}</div>`;
}
/* 5.2 : les consommables tactiques de l'ancien raid (Huile, Philtre de brèche, Cor) disparaissent ; ceux du sac sont remboursés en Or une fois */
const raidTacGone = () => typeof raid11On === 'function' && raid11On();
function raidTacRefund() {
  if (!raidTacGone() || typeof RaidFamiliars !== 'object') return; const R = r11S(); if (R.tac) return;
  let gold = 0; for (const [id, item] of Object.entries(RaidFamiliars.items)) { const n = +((S.inv || {})[id]) || 0; if (n > 0) { gold += n * (+item.price || 50); S.inv[id] = 0; } }
  R.tac = 1; if (gold) { goldAdd('r52tac', gold); notice(T(`Les consommables de l’ancien raid sont retirés : +${gold} Or remboursés.`, `The old raid consumables are retired: +${gold} Gold refunded.`)); } save();
}
function raid11Rules() {
  const R = [[T('Énergie', 'Energy'), T('Chaque séance de la semaine en donne : 1 dès 3 séries, 2 à 12 séries ou 30 min, 3 avec un record ; une séance de cardio : 1 dès 20 min, 2 dès 45 min. 6 au plus (+1 avec le Monument de guilde), remise à zéro le lundi. Le Parchemin de raid en ajoute 2.', 'Every workout this week gives some: 1 from 3 sets, 2 at 12 sets or 30 min, 3 with a record; a cardio session: 1 from 20 min, 2 from 45 min. 6 at most (+1 with the Guild Monument), reset on Monday. The Raid scroll adds 2.')],
    [T('Expédition', 'Expedition'), T(`1 énergie = 1 expédition : choisis jusqu’à ${RaidDice.DECK_MAX} Runes, bats ${RaidDice.WAVES.length} vagues de plus en plus fortes (une récompense après chacune : Rune, soin ou potion), puis frappe le boss pendant ${RaidDice.TURNS} tours. Ton équipement, tes talents et ton familier comptent. Le boss a une faiblesse et une résistance qui changent chaque semaine. 4 000 dégâts au plus par expédition ; tombé pendant une vague, tu ne fais pas de dégâts.`, `1 energy = 1 expedition: pick up to ${RaidDice.DECK_MAX} Runes, beat ${RaidDice.WAVES.length} stronger and stronger waves (a reward after each: Rune, heal or potion), then hit the boss for ${RaidDice.TURNS} turns. Your gear, talents and familiar count. The boss has a weakness and a resistance that change every week. 4,000 damage at most per expedition; fall during a wave and you deal no damage.`)],
    [T('Posture', 'Posture'), T('Chaque assaut remplit la Posture du boss (plus avec de gros dégâts et des statuts laissés, +15 % avec le Monument). À 100, il est brisé 6 h pour toute la guilde : dégâts × 1,5, jusqu’à 6 000 par assaut.', 'Each assault fills the boss’s posture (more with big damage and statuses left, +15% with the Monument). At 100, it is broken for 6 h for the whole guild: damage × 1.5, up to 6,000 per assault.')],
    [T('Relais', 'Relays'), T('Finir un assaut avec du Poison, du Saignement ou une Marque sur le boss le laisse 6 h : les assauts suivants commencent avec. Un relais par sorte, 3 au plus.', 'Ending an assault with Poison, Bleed or a Mark on the boss leaves it for 6 h: the next assaults start with it. One relay per kind, 3 at most.')],
    [T('Butin', 'Loot'), T('Quand le boss tombe, chaque participant reçoit de l’Or selon sa part, des Cœurs de raid, une Pierre d’âme, un objet et le titre du boss. Le meilleur de la semaine a un titre en plus.', 'When the boss falls, every participant gets Gold based on their share, Raid cores, a Soul stone, an item and the boss title. The week’s best gets an extra title.')]];
  modal(`<div class="row between"><h2 style="margin:0">${T('Règles du raid', 'Raid rules')}</h2><button class="btn sm" data-act="close">${ic('x', 16)}</button></div>${R.map(([h, d]) => `<div class="ercard"><b>${h}</b><p class="small" style="margin:6px 0 0">${d}</p></div>`).join('')}`);
}
function r11Act(a, b) {
  if (a === 'r11-go') r11Go(); else if (a === 'r11-sync') r11Load(true); else if (a === 'r11-start') r11Start(); else if (a === 'r11-pick') r11Pick(b && b.dataset.k);
  else if (a === 'r11-rune') { const R = r11S(), k = b && b.dataset.k, D = r11Deck(); if (!k) return; R.deck = D.includes(k) ? D.filter(x => x !== k) : D.length < RaidDice.DECK_MAX ? [...D, k] : D; save(); r11DeckOpen(); }
}
function talOpen() {
  const cl = clsCur(); if (!cl) { toast(T('Choisis d\'abord une classe.', 'Pick a class first.')); return; }
  modal(`<div class="row between"><h2 style="margin:0">${T('Talents', 'Talents')} · ${esc(pclName(cl))}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small muted" style="margin:6px 0 10px">${T('Un nouveau palier s\'ouvre aux niveaux 10, 20, 30, 40 et 50. Choisis 1 talent sur 2 à chaque palier. Tu peux changer quand tu veux, gratuitement.', 'A new tier opens at levels 10, 20, 30, 40 and 50. Pick 1 of 2 talents in each tier. You can change any time, for free.')}</p>
    ${CT_LV.map((L, i) => { const P = ctPick(cl), on = attrLvl() >= L; return `<div style="margin:0 0 10px"><div class="small muted" style="margin-bottom:4px">${T('Niveau', 'Level')} ${L}${on ? '' : ` · ${T('verrouillé', 'locked')}`}</div><div class="ctrow">${ctOpts(cl, i).map((o, j) => `<button class="ctopt${P[i] === j ? ' on' : ''}" data-act="ct-pick" data-i="${i}" data-j="${j}" ${on ? '' : 'disabled'}>${P[i] === j && on ? `<span class="small" style="color:var(--accent);font-weight:800">${ic('check', 13)} ${T('Choisi', 'Picked')}</span>` : ''}<b>${esc(T(o[0], o[1]))}</b><span class="small">${esc(T(o[2], o[3]))}</span></button>`).join('')}</div></div>`; }).join('')}
<button class="btn primary block" data-act="ct-done" style="margin-top:6px">${T('Confirmer', 'Confirm')}</button>`, {id: 'talsheet'});
}


/* ----- Vraies guildes entre amis (Firebase) ----- */
const GLD_MAX = 12, gldScale = n => n > 6 ? Math.pow(6 / n, .35) : 1, // 12 membres au maximum ; au-delà de 6, chaque membre en plus rapporte moins d'XP de guilde (les petites guildes peuvent suivre)
   GLD_CREST = ['swords', 'tower', 'aven', 'phoenix', 'bolt', 'crown', 'gate', 'eye', 'skull', 'cup', 'gsh'];
const GLD_REW = [['frame', 'guilde', 2], ['theme', 'heraut', 4], ['emblem', 'gsh', 6], ['banner', 'gwar', 8], ['frame', 'gcrown', 10]];
const gldLvl = xp => Math.max(1, Math.floor((1 + Math.sqrt(1 + 4 * Math.max(0, xp) / 1250)) / 2));
const gldAt = n => 1250 * n * (n - 1);
function weekXp() {
  const ws = +weekStart(new Date()), we = ws + 7 * 864e5, pc = prCounts(), hs = S.history.filter(h => { const t = +new Date(h.date); return t >= ws && t < we; });
  let xp = hs.length * 100 + hs.reduce((t, h) => t + h.exercises.reduce((u, e) => u + work(e.sets).length, 0), 0) * 5 + hs.reduce((t, h) => t + (pc.get(h.id) || 0), 0) * 40;
  xp += (S.xpb || []).filter(x => { const t = +new Date(x.d); return t >= ws && t < we && xpRk(x); }).reduce((a, x) => a + (+x.xp || 0), 0);
  return Math.max(0, Math.round(xp));
}
const gldCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)]; return s; };
let gldBusy = 0, gldT = 0;
function gldMemOf(docs, ban, wkk) { return docs.map(x => { const m = x.data() || {}; return {uid: x.id, n: String(m.n || '?').slice(0, 24), l: +m.l || 1, r: RKC[m.r] ? m.r : 'E', f: String(m.f || '').slice(0, 20), c: Math.max(0, (+m.xp || 0) - (+m.x0 || 0)), wk: m.wkk === wkk ? Math.max(0, +m.wk || 0) : 0, rp: Math.max(0, +m.rp || 0), rk: String(m.rk || ''), qp: Math.max(0, +m.qp || 0), qk: String(m.qk || ''), cl: PCL[m.cl] ? m.cl : '', lk: m.lk === 'f' ? 'f' : 'm', cv: Math.max(0, Math.min(PCL_LV.length - 1, +m.cv || 0)), ra: m.ra && typeof m.ra === 'object' ? {...m.ra, wk: String(m.ra.wk || '')} : null, dj: m.dj && typeof m.dj === 'object' ? {d: String(m.dj.d || '').slice(0, 10), f: Math.max(0, Math.min(200, +m.dj.f || 0)), h: Math.max(0, +m.dj.h || 0), w: m.dj.w ? 1 : 0} : null, cm: gcRecent(m.cm), cr: gcRecent(m.cr, true), mo: GuildRules.monLv(m), t: typeof m.t === 'string' ? m.t.slice(0, 30) : ''}; }).filter(m => !ban.includes(m.uid)); }
/* Phase 5.0 : bonus du Monument de la guilde (moyenne des membres) ; null hors guilde ou hors mode Aventure */
function gldMonFx() { try { const g = S.guild; if (!g || !GAME() || !(g.mem || []).length) return GuildRules.monFx([]); return GuildRules.monFx(g.mem); } catch (e) { return GuildRules.monFx([]); } }
const gldRole = uid => GuildRules.roleOf(S.guild, uid || (S.guild && S.guild.me));
/* Guilde en direct : quand un membre attaque le boss ou gagne de l'XP, tous les autres le voient tout de suite (seulement pendant que l'onglet Guilde est ouvert) */
let gldSub = null, gldSubId = '';
var gldSeen = 0; /* 9.199 : quota Firebase, voir gldWatch */
function gldWatch() {
  try {
    if (S.guild && (inGuild() || cur().v === 'gchat')) gldSeen = Date.now();
    const on = S.guild && (Date.now() - gldSeen < 600000) && document.visibilityState === 'visible' && typeof firebase !== 'undefined' && firebase.apps.length && firebase.auth().currentUser;
    if (!on || gldSubId !== (S.guild && S.guild.id)) { if (gldSub) { gldSub(); gldSub = null; gldSubId = ''; } }
    if (!on || gldSub) return;
    gldSubId = S.guild.id;
    gldSub = fbDb().collection('guilds').doc(S.guild.id).collection('m').limit(GLD_MAX + 5).onSnapshot(qs => {
      const g = S.guild; if (!g || g.id !== gldSubId) return;
      const wkk = dkey(weekStart(new Date())); g.mem = gldMemOf(qs.docs, g.ban || [], wkk);
      g.xpRaw = g.mem.reduce((a, m) => a + m.c, 0); g.xp = Math.round(g.xpRaw * gldScale(g.mem.length)); g.lvl = gldLvl(g.xp); g.t = Date.now();
      saveLocal(); RC = {}; DV++; try { raidCheck(); } catch (e) {} if (cur().v === 'gchat') { gcRefresh(); return; } if (inGuild() && !modals.length) { if (document.querySelector('#app .raidbox')) raRefresh(); else if (['guild', 'village'].includes(cur().v)) render(); }
    }, () => { gldSub = null; gldSubId = ''; });
  } catch (e) {}
}
setInterval(gldWatch, 3000); document.addEventListener('visibilitychange', gldWatch);
async function gldSync(force) {
  const g = S.guild; if (!g || gldBusy || !navigator.onLine || (!force && Date.now() - gldT < 60e3)) return; gldBusy = 1; gldT = Date.now();
  try {
    const u = await fbSignIn(false); if (!u) throw new Error(T('Connecte-toi avec Google pour voir ta guilde.', 'Sign in with Google to see your guild.'));
    const ref = fbDb().collection('guilds').doc(g.id), gd = await ref.get();
    if (!gd.exists) { S.guild = null; save(); notice(T('Ta guilde a été dissoute.', 'Your guild was disbanded.')); if (inGuild()) render(); return; }
    const d = gd.data() || {};
    if ((d.ban || []).includes(u.uid)) { S.guild = null; save(); notice(T('Tu as été retiré de la guilde.', 'You were removed from the guild.')); if (inGuild()) render(); return; }
    const hu = hunter(), wkk = dkey(weekStart(new Date()));
    const now = new Date(), rk = wkKey(now), calendar = calendarWeekKey(now);
    const qk = rk === calendar ? prevWk(calendar) : calendar;
    const mdoc = {n: myNm().slice(0, 24), l: hu.lvl, r: hu.rk, f: myFrame(), x0: +g.x0 || 0, xp: hu.raw, wk: weekXp(), wkk, rp: raDmg(rk), rk, qp: raDmg(qk), qk, t: new Date().toISOString(), ts: fsNow()}, mref = ref.collection('m').doc(u.uid);
    const mcl = clsCur() && !window.gldNoCl ? {cl: clsCur(), lk: pclLook(), cv: pclMast(clsCur()).lv} : {}, mra = raPub(rk);
    if (mra && !window.gldNoRa) { try { await fsSetTs(mref, {...mdoc, ...mcl, ra: {...mra, wk: rk}}, true); } catch (e) { window.gldNoRa = 1; } }
    if (!mra || window.gldNoRa) {
      if (mcl.cl) {
        try { await fsSetTs(mref, {...mdoc, ...mcl}, true); }
        catch (e) { window.gldNoCl = 1; await fsSetTs(mref, mdoc, true); }
      } else await fsSetTs(mref, mdoc, true);
    }
    /* Défi du jour du Donjon : un petit champ à part, envoyé seulement quand il change. Si les règles ne le connaissent pas encore, on n'insiste pas. */
    try { const dj = !window.gldNoDj && typeof RogueUI === 'object' && RogueUI.dailyPub ? RogueUI.dailyPub() : null, sig = dj ? JSON.stringify(dj) : '';
      if (dj && g.djSent !== sig) { try { await mref.set({dj}, {mergeFields: ['dj']}); g.djSent = sig; } catch (e) { window.gldNoDj = 1; } } } catch (e) {}
    /* Phase 5.0 : niveau de Monument publié dans la fiche (seulement quand il change ; ignoré tant que les règles ne le connaissent pas) */
    try { const mo = typeof RuneliftV2 === 'object' ? RuneliftV2.lvOf(S, 'monument') : 0;
      if (!window.gldNoMo && g.moSent !== mo) { try { await mref.set({mo}, {mergeFields: ['mo']}); g.moSent = mo; } catch (e) { window.gldNoMo = 1; } } } catch (e) {}
    const ms = await ref.collection('m').limit(GLD_MAX + 5).get();
    g.name = String(d.name || g.name || '').slice(0, 30); g.emb = embKey(d.emb) || 'swords'; g.bn = d.bn || ''; g.owner = d.owner; g.me = u.uid;
    g.mem = gldMemOf(ms.docs, d.ban || [], wkk); g.ban = d.ban || [];
    g.of = Array.isArray(d.of) ? d.of.slice(0, GuildRules.OF_MAX) : []; g.op = d.op !== false; g.acc = Array.isArray(d.acc) ? d.acc.slice(0, GuildRules.ACC_MAX) : []; g.pin = d.pin && typeof d.pin === 'object' ? {x: GuildRules.pinOf(d.pin.x), t: String(d.pin.t || ''), by: String(d.pin.by || '').slice(0, 24)} : null;
    /* Chef absent 14 jours : n'importe quel membre fait la passation (les règles vérifient l'absence) */
    try { const heir = GuildRules.heirOf(g, g.mem); if (heir && !window.gldNoHeir) { await ref.update({owner: heir, of: g.of.filter(x => x !== heir)}); g.owner = heir; g.of = g.of.filter(x => x !== heir); notice(T('Le chef de ta guilde était absent depuis 14 jours : un nouveau chef a pris le relais.', 'Your guild leader had been away for 14 days: a new leader took over.')); } } catch (e) { window.gldNoHeir = 1; }
    /* Demandes pour rejoindre (guilde sur demande) : lues seulement par le Chef et les Officiers, à la synchro */
    try { if (GuildRules.isStaff(g, u.uid) && !g.op && !window.gldNoReq) { const rq = await ref.collection('req').limit(20).get(); g.req = rq.docs.map(x => ({uid: x.id, n: String((x.data() || {}).n || '?').slice(0, 24)})); } else g.req = []; } catch (e) { window.gldNoReq = 1; g.req = []; }
    g.xpRaw = g.mem.reduce((a, m) => a + m.c, 0); g.xp = Math.round(g.xpRaw * gldScale(g.mem.length)); g.lvl = gldLvl(g.xp); S.gpeak = Math.max(+S.gpeak || 0, g.lvl); g.t = Date.now(); g.err = '';
    save(); RC = {}; DV++; try { raidCheck(); } catch (e) {} try { glbTick(); glbReward(); } catch (e) {} if (cur().v === 'gchat') gcRefresh(); else if (inGuild() && !modals.length) { if (window.raSoft && document.querySelector('#app .raidbox')) raRefresh(); else render(); } window.raSoft = 0; raNotif();
  } catch (e) { if (S.guild) { S.guild.err = String(e && e.message || e).slice(0, 140); saveLocal(); } } finally { gldBusy = 0; }
}
async function gldCreate(name) {
  name = String(name || '').trim().slice(0, 30); if (name.length < 2) throw new Error(T('Donne un nom à ta guilde (2 lettres minimum).', 'Give your guild a name (at least 2 letters).'));
  const u = await fbSignIn(true); if (!u) throw new Error(T('Connexion Google requise.', 'Google sign-in required.'));
  for (let i = 0; i < 6; i++) {
    const id = gldCode(), ref = fbDb().collection('guilds').doc(id), ex = await ref.get(); if (ex.exists) continue;
    await ref.set({name, emb: 'swords', bn: 'system', owner: u.uid, on: myNm().slice(0, 24), c: new Date().toISOString(), ban: []});
    S.guild = {id, name, emb: 'swords', bn: 'system', owner: u.uid, me: u.uid, x0: hunter().raw, xp: 0, lvl: 1, mem: []}; S.gpeak = Math.max(+S.gpeak || 0, 1); save();
    await gldSync(true); return;
  }
  throw new Error(T('Réessaie dans un instant.', 'Try again in a moment.'));
}
async function gldJoin(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) throw new Error(T('Le code a 6 caractères (ex. K7M2QX).', 'The code has 6 characters (e.g. K7M2QX).'));
  const u = await fbSignIn(true); if (!u) throw new Error(T('Connexion Google requise.', 'Google sign-in required.'));
  const ref = fbDb().collection('guilds').doc(code), gd = await ref.get(); if (!gd.exists) throw new Error(T('Aucune guilde avec ce code.', 'No guild with this code.'));
  const d = gd.data() || {}; if ((d.ban || []).includes(u.uid)) throw new Error(T('Tu ne peux pas rejoindre cette guilde.', 'You can\'t join this guild.'));
  const ms = await ref.collection('m').limit(GLD_MAX + 1).get(); if (ms.docs.filter(x => x.id !== u.uid).length >= GLD_MAX) throw new Error(T(`Cette guilde est pleine (${GLD_MAX} membres).`, `This guild is full (${GLD_MAX} members).`));
  /* Phase 5.0 : guilde sur demande → on dépose une demande ; le Chef ou un Officier l'accepte, puis on rejoint au prochain essai */
  if (d.op === false && !(d.acc || []).includes(u.uid) && !ms.docs.some(x => x.id === u.uid)) {
    await ref.collection('req').doc(u.uid).set({n: myNm().slice(0, 24), t: fsNow()}); S.gReq = {id: code, n: String(d.name || '').slice(0, 30), t: Date.now()}; save();
    throw new Error(T('Cette guilde est sur demande : ta demande est envoyée. Tu la rejoindras dès qu’un Chef ou un Officier l’accepte (essaie de nouveau plus tard).', 'This guild is by request: your request was sent. You will join as soon as a Leader or an Officer accepts it (try again later).'));
  }
  if (S.gReq && S.gReq.id === code) delete S.gReq;
  S.guild = {id: code, name: d.name, emb: d.emb, bn: d.bn, owner: d.owner, me: u.uid, x0: hunter().raw, xp: 0, lvl: 1, mem: []}; save();
  await gldSync(true);
}
async function gldLeave() {
  const g = S.guild; if (!g) return; const u = await fbSignIn(false); const ref = fbDb().collection('guilds').doc(g.id);
  if (u) {
    /* 5.0 : le Chef qui part laisse sa place à un Officier d'abord, sinon au membre qui a le plus contribué */
    const others = (g.mem || []).filter(m => m.uid !== u.uid).sort((a, b) => ((g.of || []).includes(b.uid) - (g.of || []).includes(a.uid)) || b.c - a.c);
    if (g.owner === u.uid) { if (others.length) await ref.set({owner: others[0].uid, of: (g.of || []).filter(x => x !== others[0].uid)}, {merge: true}); }
    await ref.collection('m').doc(u.uid).delete();
    if (g.owner === u.uid && !others.length) await ref.delete();
  }
  S.guild = null; save();
}
async function gldKick(uid) {
  const g = S.guild; if (!g || !GuildRules.canKick(g, g.me, uid)) return;
  const ref = fbDb().collection('guilds').doc(g.id), d = (await ref.get()).data() || {};
  await ref.set({ban: (d.ban || []).concat(uid).slice(-60)}, {merge: true}); await ref.collection('m').doc(uid).delete();
  g.mem = (g.mem || []).filter(m => m.uid !== uid); save();
}
function gldNext() { const L = S.gpeak || 0, r = GLD_REW.find(x => x[2] > L); return r ? {k: r[0], id: r[1], l: r[2], name: rwName(r[0], r[1])} : null; }
/* ---------- Chat de guilde : chaque membre garde ses 15 derniers messages dans sa propre fiche de membre (aucune lecture en plus) ---------- */
const GC_KEEP = 15, GC_LEN = 200, GC_DAYS = 7; let gcDraft = '', gcLast = 0;
/* Garder les six indices historiques utilisés par les réactions enregistrées. */
const GC_RX = ['👍', '❤️', '😂', '😮', '💪', '🔥'], GC_RXN = 40;
const GC_RX_LABELS = [
  ['J’aime', 'Like'], ['Cœur', 'Heart'], ['Rire', 'Laugh'], ['Surprise', 'Surprise'],
  ['Force', 'Strength'], ['Feu', 'Fire']
];
const gcPending = new Set();
function gcRecent(rows, reactions = false) {
  const age = (GC_DAYS + (reactions ? 1 : 0)) * 864e5, now = Date.now();
  return (Array.isArray(rows) ? rows : []).filter(y => y && typeof y.t === 'string' && now - Date.parse(y.t) < age)
    .map(y => reactions ? {k: String(y.k || '').slice(0, 90), e: +y.e, t: y.t} : {x: String(y.x || '').slice(0, GC_LEN), t: y.t})
    .filter(y => reactions ? y.k && Number.isInteger(y.e) && y.e >= 0 && y.e < GC_RX.length : y.x)
    .sort((a, b) => a.t.localeCompare(b.t)).slice(-(reactions ? GC_RXN : GC_KEEP));
}
async function gcWrite(gid, uid, field, change) {
  const db = fbDb(), ref = db.collection('guilds').doc(gid).collection('m').doc(uid);
  const rows = await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new Error('guild-member-missing');
    const current = gcRecent(snap.data()[field], field === 'cr');
    const next = change(current);
    if (next !== current) tx.set(ref, {[field]: next}, {merge: true});
    return next;
  });
  const g = S.guild;
  if (g?.id === gid) {
    const own = (g.mem || []).find(m => m.uid === uid);
    if (own) own[field] = rows;
    gldWatch();
    gcRefresh();
  }
}
function gcAppend(rows, texts, sentAt) {
  const used = new Set(rows.map(y => Date.parse(y.t)));
  const added = texts.map(x => {
    while (used.has(sentAt)) sentAt++;
    return {t: new Date(sentAt++).toISOString(), x};
  });
  return gcRecent(rows.concat(added));
}
function gcPost(gid, uid, x) {
  const sentAt = Date.now();
  return gcWrite(gid, uid, 'cm', rows => gcAppend(rows, [x], sentAt));
}
function gcBestRecords(exercises) {
  const best = new Map();
  for (const ex of exercises) {
    const key = exerciseKey(ex.name);
    for (const set of ex.sets) {
      const reps = +set.r, weight = +set.w || 0;
      if (!set.done || !set.pr || isW(set) || !(reps > 0) || !Number.isFinite(weight) || !Number.isFinite(reps)) continue;
      const score = weight > 0 ? e1rm(weight, reps) : reps;
      const saved = best.get(key);
      // Une série chargée se compare au 1RM estimé et une série au poids du corps aux répétitions.
      if (saved && (saved.weight > 0) === (weight > 0) && saved.score >= score) continue;
      if (saved?.weight > 0 && weight <= 0) continue;
      best.set(key, {name: ex.name, weight, reps, score});
    }
  }
  return [...best.values()];
}
function gcRecordBody(text) {
  const match = /^(?:Nouveau record|New record)\s*:\s*(.+)$/is.exec(text);
  if (!match) return null;
  return match[1].replace(/(?:poids du corps|bodyweight)(?=\s*×\s*\d+\s*$)/i, T('poids du corps', 'bodyweight'));
}
async function gcPostRecords(exercises) {
  const guild = S.guild, user = fbMe();
  if (!guild || !user || S.settings.prChat === false) return;
  const records = gcBestRecords(exercises);
  if (!records.length) return;
  const sentAt = Date.now(), day = dkey(sentAt);
  const daily = S.prChatD?.d === day ? S.prChatD : (S.prChatD = {d: day, n: 0});
  const remaining = 3 - daily.n;
  if (remaining <= 0) return;
  const texts = records.slice(0, remaining).map(record => {
    const weight = record.weight > 0 ? `${dec1(record.weight)} ${U()}` : T('poids du corps', 'bodyweight');
    const suffix = ` ${weight} × ${record.reps}`, prefix = T('Nouveau record : ', 'New record: ');
    return prefix + record.name.slice(0, GC_LEN - prefix.length - suffix.length) + suffix;
  });
  // Réserver le quota avant l’écriture pour les deux appels rapprochés sur le même appareil.
  daily.n += texts.length;
  try {
    await gcWrite(guild.id, user.uid, 'cm', rows => gcAppend(rows, texts, sentAt));
    saveLocal();
  } catch (e) {
    daily.n -= texts.length;
  }
}
function gcRxOf() {
  const g = S.guild, reactions = Object.create(null);
  if (!g) return reactions;
  for (const m of g.mem || []) {
    const me = m.uid === g.me;
    for (const y of gcRecent(m.cr, true)) {
      const row = reactions[y.k] ||= {c: {}, me: -1};
      (row.c[y.e] ||= []).push(me ? T('Toi', 'You') : m.n);
      if (me) row.me = y.e;
    }
  }
  return reactions;
}
async function gcReact(k, e, remove = false) {
  if (!S.guild || !Number.isInteger(e) || e < 0 || e >= GC_RX.length || !k) return;
  const u = fbMe();
  if (!u) { toast(T('Connecte-toi avec Google pour réagir.', 'Sign in with Google to react.')); return; }
  const gid = S.guild.id, pending = gid + '|' + k;
  if (gcPending.has(pending)) return;
  gcPending.add(pending);
  const t = new Date().toISOString();
  try {
    await gcWrite(gid, u.uid, 'cr', rows => {
      const selected = rows.some(y => y.k === k && y.e === e);
      if (remove ? !selected : selected) return rows;
      const other = rows.filter(y => y.k !== k);
      return remove ? other : gcRecent(other.concat({k, e, t}), true);
    });
    haptic(12);
  } catch (er) { toast(T('Réaction non envoyée. Réessaie quand tu es connecté.', 'Reaction not sent. Try again when you’re online.')); }
  finally { gcPending.delete(pending); }
}
function gcPick(message) {
  const current = document.querySelector('.gcpick');
  const k = message?.dataset.k, bubble = message?.querySelector('.gcb');
  if (!k || !bubble) return;
  if (current?.parentElement === bubble.parentElement) return;
  current?.remove();
  const mine = (gcRxOf()[k] || {}).me;
  const picker = document.createElement('div');
  picker.className = 'gcpick';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', T('Réagir au message', 'React to message'));
  picker.innerHTML = GC_RX.map((emoji, i) =>
    `<button type="button" data-e="${i}" aria-pressed="${i === mine}" aria-label="${T(...GC_RX_LABELS[i])}"${i === mine ? ' class="on"' : ''}>${emoji}</button>`).join('');
  bubble.before(picker);
  picker.scrollIntoView({block: 'nearest', inline: 'nearest'});
  picker.addEventListener('click', event => {
    const button = event.target.closest('button[data-e]');
    if (!button) return;
    const emoji = +button.dataset.e;
    picker.remove();
    gcReact(k, emoji, emoji === mine);
  });
  haptic(15);
}
(() => {
  let timer = 0, x = 0, y = 0, bubble = null;
  const stop = () => { clearTimeout(timer); timer = 0; bubble?.classList.remove('press'); bubble = null; };
  document.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    const target = e.target.closest('.gcm[data-k] .gcb');
    if (!e.target.closest('.gcpick') && target?.parentElement !== document.querySelector('.gcpick')?.parentElement) {
      document.querySelector('.gcpick')?.remove();
    }
    if (!target) return;
    stop(); bubble = target; x = e.clientX; y = e.clientY; bubble.classList.add('press');
    timer = setTimeout(() => { const message = bubble.closest('.gcm'); stop(); gcPick(message); }, 450);
  }, {passive: true});
  document.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); }, {passive: true});
  ['pointerup', 'pointercancel'].forEach(type => document.addEventListener(type, stop, {passive: true}));
  document.addEventListener('contextmenu', e => {
    const message = e.target.closest('.gcm[data-k] .gcb')?.closest('.gcm');
    if (message) { e.preventDefault(); stop(); gcPick(message); }
  });
})();
function gcMsgs() { // messages de tous les membres + les actions du raid de la semaine, triés par heure
  const g = S.guild; if (!g) return []; const mute = S.gmute || {}, out = [];
  (g.mem || []).forEach(m => {
    const me = m.uid === g.me;
    if (!me && mute[m.uid]) return;
    gcRecent(m.cm).filter(y => !gcRecordBody(y.x)).forEach(y => out.push({t: Date.parse(y.t), x: y.x, me, n: m.n, uid: m.uid, cl: m.cl, lk: m.lk, k: m.uid + '|' + y.t}));
  });
  try { const wk = wkKey(new Date()); (g.mem || []).forEach(m => { const ra = m.ra && m.ra.wk === wk ? raSafe(m.ra) : null; if (m.uid === g.me) return; (ra ? ra.h : []).forEach(h => out.push({t: +h.t, sys: 1, x: `${m.n} : ${raName(h.k)} ${h.bl ? T('(bloqué)', '(blocked)') : h.cr ? T('critique!', 'critical!') : ''} −${Math.round(h.d).toLocaleString(LOC())}`})); });
    raPub(wk).h.filter(h => h.k !== 'm3' && h.k !== 'ms3' && !(+h.t > Date.now())).slice(-6).forEach(h => out.push({t: +h.t, sys: 1, x: `${T('Toi', 'You')} : ${raName(h.k)} ${h.bl ? T('(bloqué)', '(blocked)') : h.cr ? T('critique!', 'critical!') : ''} −${Math.round(+h.d || 0).toLocaleString(LOC())}`})); } catch (e) {}
  return out.filter(y => y.t && Date.now() - y.t < GC_DAYS * 864e5).sort((a, b) => a.t - b.t).slice(-120);
}
const gcUnread = () => { if (!S.guild) return 0; const seen = +S.gcSeen || 0; return gcMsgs().filter(y => !y.me && !y.sys && y.t > seen).length; };
function gcTimeline(messages, now = new Date()) {
  const today = dkey(now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const previousDay = dkey(yesterday);
  const rows = [];
  for (const message of messages) {
    const day = dkey(message.t), last = rows.at(-1), newDay = day !== last?.day;
    if (!newDay && message.sys && last.sys && message.x === last.x && message.t - last.t < 120e3) {
      last.n2 = (last.n2 || 1) + 1;
      continue;
    }
    const divider = !newDay ? '' : day === today ? T('Aujourd’hui', 'Today') : day === previousDay ? T('Hier', 'Yesterday')
      : new Date(message.t).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'});
    const joined = !newDay && !message.sys && !last.sys && message.uid === last.uid;
    rows.push({...message, day, divider, joined});
  }
  return rows;
}
function gcList() {
  const messages = gcMsgs(), reactions = gcRxOf();
  if (!messages.length) return `<p class="small muted center" style="margin:20px 0">${T('Aucun message pour l’instant. Dis bonjour à ta guilde, ou organisez le raid!', 'No messages yet. Say hi to your guild, or plan the raid!')}</p>`;
  return gcTimeline(messages).map(y => {
    const divider = y.divider ? `<div class="gcday">${esc(y.divider)}</div>` : '';
    const time = new Date(y.t).toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'});
    if (y.sys) return divider + `<div class="gcsys">${esc(y.x)}${y.n2 ? `<em>×${y.n2}</em>` : ''} <span>${time}</span></div>`;
    const rx = reactions[y.k];
    const chips = rx ? Object.keys(rx.c).sort((a, b) => rx.c[b].length - rx.c[a].length).map(e =>
      `<button data-act="gc-rx" data-k="${esc(y.k)}" data-e="${e}" class="${+e === rx.me ? 'mine' : ''}" title="${esc(rx.c[e].join(', '))}">${GC_RX[e]}${rx.c[e].length > 1 ? `<b>${rx.c[e].length}</b>` : ''}</button>`).join('') : '';
    const showAuthor = !y.me && !y.joined;
    const avatar = showAuthor ? `<button class="gcwho" data-act="gc-who" data-u="${esc(y.uid)}" data-n="${esc(y.n)}" aria-label="${esc(y.n)}">${y.cl ? pclImg(y.cl, 26, y.lk) : `<span class="frav sm">${esc((y.n[0] || '?').toUpperCase())}</span>`}</button>` : '';
    const record = gcRecordBody(y.x);
    const label = record ? `<b class="gc-record-label">${ic('trophy', 14)} ${T('Nouveau record', 'New record')}</b>` : '';
    return divider + `<div class="gcm${y.me ? ' me' : ''}${y.joined ? ' joined' : ''}" data-k="${esc(y.k)}">${avatar}
      <div class="gcmw"><div class="gcb${record ? ' gc-record' : ''}">${showAuthor ? `<b>${esc(y.n)}</b>` : ''}
        ${label}<span>${esc(record || y.x)}</span><time datetime="${new Date(y.t).toISOString()}">${time}</time></div>
        ${chips ? `<div class="gcrx">${chips}</div>` : ''}</div></div>`;
  }).join('');
}
function vGChat() {
  gPrep(); setTimeout(() => { gldWatch(); gldSync(); gcFit(); }, 300); requestAnimationFrame(gcFit); S.gcSeen = Date.now(); saveLocal();
  if (!S.guild) return `<div class="card"><p class="small muted" style="margin:0 0 10px">${T('Le chat est pour les membres d\'une guilde. Crée ta guilde ou rejoins celle d\'un ami.', 'The chat is for guild members. Create your guild or join a friend\'s.')}</p><button class="btn sm" data-act="go" data-v="gguild">${T('Ma guilde', 'My guild')}</button></div>`;
  const g = S.guild, lv = g.lvl || 1, a0 = gldAt(lv), b0 = gldAt(lv + 1), gp = Math.max(0, Math.min(100, ((g.xp || 0) - a0) / Math.max(1, b0 - a0) * 100));
  const chron = `<div class="gcchron"><b>${esc(g.name || T('Ta guilde', 'Your guild'))}</b><span>${T('Niveau', 'Level')} ${lv}</span><div class="gcxp"><i style="width:${Math.round(gp)}%"></i></div></div>`; /* 12.51.0 : bandeau de la Chronique (niveau et XP de guilde) */
  return `${chron}${gsCard(true)}<div class="card gchat"><div id="gclist" class="gclist">${gcList()}</div>
    ${window.gcNo ? `<p class="small" style="color:var(--warm);margin:8px 0 0">${T('Le chat n\'est pas encore activé sur le serveur. Le créateur de l\'appli doit mettre à jour les règles Firebase.', 'The chat is not enabled on the server yet. The app creator must update the Firebase rules.')}</p>` : ''}
    <form class="gcin" data-act="gc-send" onsubmit="return false"><input id="gcinp" maxlength="${GC_LEN}" autocomplete="off" enterkeyhint="send" placeholder="${T('Écris à ta guilde…', 'Message your guild…')}" value="${esc(gcDraft)}" oninput="gcDraft=this.value"><button class="btn primary" data-act="gc-send" type="button">${T('Envoyer', 'Send')}</button></form>
    ${Object.keys(S.gmute || {}).length ? `<button class="btn sm ghost" data-act="gc-unmute" style="padding:2px 8px;margin-top:6px;align-self:flex-start">${T('Réafficher les messages masqués', 'Show hidden messages')}</button>` : ''}</div>`;
}
function gcFit() { // la page du chat tient dans l'écran : seule la liste des messages défile
  const l = document.getElementById('gclist'); if (!l || cur().v !== 'gchat') return; const se = document.scrollingElement || document.documentElement;
  document.documentElement.classList.add('gcfull'); se.scrollTop = 0; l.style.maxHeight = 'none'; l.style.minHeight = '0';
  const c = l.closest('.gchat'), nv = document.getElementById('nav'), nr = nv && getComputedStyle(nv).display !== 'none' ? nv.getBoundingClientRect() : null, bot = nr && nr.height && nr.top > 100 ? Math.min(innerHeight, nr.top) : innerHeight;
  l.style.height = Math.max(150, l.offsetHeight + (bot - 10 - c.getBoundingClientRect().bottom)) + 'px'; gcScroll(); }
addEventListener('resize', () => { try { gcFit(); } catch (e) {} }, {passive: true});
function gcScroll() { const l = document.getElementById('gclist'); if (l) l.scrollTop = l.scrollHeight; }
function gcRefresh() { const l = document.getElementById('gclist'); if (!l) return; const near = l.scrollHeight - l.scrollTop - l.clientHeight < 80; l.innerHTML = gcList(); if (near) gcScroll(); S.gcSeen = Date.now(); saveLocal(); }
async function gcSend() {
  const i = document.getElementById('gcinp'), x = String((i && i.value) || '').replace(/\s+/g, ' ').trim().slice(0, GC_LEN); if (!x || !S.guild) return;
  if (Date.now() - gcLast < 2000) { toast(T('Doucement : un message toutes les 2 secondes.', 'Slow down: one message every 2 seconds.')); return; } gcLast = Date.now();
  const u = fbMe(); if (!u) { toast(T('Connecte-toi avec Google pour écrire.', 'Sign in with Google to write.')); return; }
  try {
    await gcPost(S.guild.id, u.uid, x);
    if (i && i.value.trim().replace(/\s+/g, ' ').slice(0, GC_LEN) === x) { gcDraft = ''; i.value = ''; }
    window.gcNo = 0;
    gcScroll();
  } catch (e) {
    window.gcNo = e.code === 'permission-denied' ? 1 : 0;
    toast(T('Message non envoyé. Réessaie quand tu es connecté.', 'Message not sent. Try again when you’re online.'));
  }
}
/* ---------- Ravitaillement de guilde : l'XP de la semaine de tous les membres remplit une barre commune, chaque palier = un coffre pour chacun ---------- */
const GS_PER = 1000, GS_MAX = 3;
function gsSt() { // état de la semaine pour ma guilde
  const g = S.guild; if (!g || !(g.mem || []).length) return null; const wk = dkey(weekStart(new Date())), n = Math.max(2, g.mem.length), per = GS_PER * n;
  const tot = g.mem.reduce((a, m) => a + (+m.wk || 0), 0), lv = Math.min(GS_MAX, Math.floor(tot / per)), C = S.gsup && S.gsup.wk === wk && S.gsup.g === g.id ? S.gsup : {wk, g: g.id, n: 0};
  return {wk, per, tot, lv, got: C.n, ready: Math.max(0, lv - C.n), n};
}
function gsClaim() {
  const x = gsSt(); if (!x || !x.ready) return; S.chests = S.chests || []; let k = 0;
  for (let i = x.got; i < x.lv; i++) { const id = 'gs' + x.wk + x.n + '-' + i + '-' + S.guild.id; if (S.chests.some(c => c.id === id)) continue; const rr = Math.min(2, i);
    S.chests.push(chestFill({id, t: Date.now(), open: false, gs: 1, noxp: 1}, rr)); k++; } /* 9.199 : de l'Or et parfois une potion, plus d'XP venue des autres ni de fragments */
  S.gsup = {wk: x.wk, g: S.guild.id, n: x.lv}; save(); if (k) { try { sfx('chest'); } catch (e) {} notice(T(k > 1 ? `${k} coffres de ravitaillement récupérés!` : 'Coffre de ravitaillement récupéré!', k > 1 ? `${k} supply chests collected!` : 'Supply chest collected!')); } render();
}
function gsCard(compact) {
  const x = gsSt(); if (!x) return ''; const f = Math.round(x.tot).toLocaleString(LOC()), next = Math.min(GS_MAX, x.lv + 1) * x.per, pct = Math.min(100, Math.round(x.tot / (GS_MAX * x.per) * 100));
  const marks = [1, 2, 3].map(i => `<i class="gsmk${x.lv >= i ? ' on' : ''}" style="left:${Math.round(i / GS_MAX * 100)}%"></i>`).join('');
  if (compact) return `<div class="card gsup gsc${x.ready ? ' ready' : ''}"><div class="row between small" style="gap:8px"><b>${T('Ravitaillement', 'Supplies')} ${x.lv}/${GS_MAX}</b><span class="muted">${f} / ${next.toLocaleString(LOC())} XP</span>${x.ready ? `<button class="btn sm primary" data-act="gs-claim">${T('Récupérer', 'Collect')}</button>` : ''}</div><div class="gsbar"><div style="width:${pct}%"></div>${marks}</div></div>`;
  return `<div class="card gsup${x.ready ? ' ready' : ''}"><div class="row between"><b>${T('Ravitaillement de guilde', 'Guild supplies')}${ib(T('Ravitaillement de guilde', 'Guild supplies'), T(`Toute l'XP gagnée par les membres cette semaine remplit la barre. Chaque palier de ${x.per.toLocaleString(LOC())} XP (${GS_PER.toLocaleString(LOC())} par membre) donne un coffre à chaque membre : commun, puis rare, puis épique. 3 paliers par semaine, remise à zéro le lundi. Un membre qui ne s'entraîne pas rend les paliers plus durs pour tout le monde.`, `All XP earned by members this week fills the bar. Each ${x.per.toLocaleString(LOC())} XP tier (${GS_PER.toLocaleString(LOC())} per member) gives every member a chest: common, then rare, then epic. 3 tiers a week, reset on Monday. A member who does not train makes the tiers harder for everyone.`))}</b><span class="small muted">${x.lv}/${GS_MAX}</span></div>
    <div class="gsbar"><div style="width:${pct}%"></div>${marks}</div>
    <div class="row between small" style="margin-top:6px;gap:8px"><span class="muted">${f} XP${x.lv < GS_MAX ? ` · ${T('prochain coffre à', 'next chest at')} ${next.toLocaleString(LOC())}` : ` · ${T('tous les coffres de la semaine', 'all chests this week')}`}</span>${x.ready ? `<button class="btn sm primary" data-act="gs-claim">${T(x.ready > 1 ? `Récupérer ${x.ready} coffres` : 'Récupérer le coffre', x.ready > 1 ? `Collect ${x.ready} chests` : 'Collect the chest')}</button>` : ''}</div></div>`;
}
/* ---------- Classement des guildes (par mois) : chaque membre publie le score de sa guilde dans sa fiche du classement mondial (aucune règle Firebase en plus, 1 requête de 100 fiches gardée 1 h) ---------- */
const GLB_TTL = 3600e3, GLB_K = 'cm-glb';
const GLB_MEM_MAX = 80000; // XP de guilde par membre et par mois, au maximum vraisemblable
const glbMi = d => { d = d || new Date(); return d.getFullYear() * 12 + d.getMonth(); };
function glbScore() { // XP de la guilde ce mois-ci (somme des semaines dont le lundi est dans le mois)
  const g = S.guild; if (!g || !(g.mem || []).length) return 0; const wk = dkey(weekStart(new Date())), mi = glbMi();
  const L = S.glbW = S.glbW && S.glbW.g === g.id ? S.glbW : {g: g.id, w: {}}; const cur = g.mem.reduce((a, m) => a + (+m.wk || 0), 0); L.w[wk] = Math.max(+L.w[wk] || 0, Math.round(cur));
  Object.keys(L.w).forEach(k => { if (glbMi(new Date(k + 'T12:00:00')) < mi - 2) delete L.w[k]; });
  return Object.entries(L.w).filter(([k]) => glbMi(new Date(k + 'T12:00:00')) === mi).reduce((a, [, v]) => a + v, 0);
}
const glbFields = () => { if (!S.guild || window.glbNo) return {}; const g = S.guild, sc = glbScore(); return {gid: String(g.id).slice(0, 12), gn: String(g.name || '').slice(0, 30), ge: g.emb || '', gl: g.lvl || 1, gc: (g.mem || []).length, gs: glbMi() * 1e8 + Math.min(99999999, sc)}; };
let glbT = 0;
function glbTick() { if (!S.guild || window.glbNo) return; const sc = glbScore(); if (sc !== S.glbLast && Date.now() - glbT > 30 * 60000) { glbT = Date.now(); S.glbLast = sc; saveLocal(); lbPush(); } }
let glbData = null;
async function glbLoad(force) {
  let C = null; try { C = JSON.parse(localStorage.getItem(GLB_K) || 'null'); } catch (e) {}
  if (!force && C && C.mi === glbMi() && Date.now() - C.at < GLB_TTL) { if (!glbData) { glbData = C.d; if (['guild', 'village'].includes(cur().v)) render(); } return; }
  const u = await fbSignIn(false).catch(() => null); if (!u) { glbData = {err: 'login'}; return; }
  try { const mi = glbMi(), qs = await fbDb().collection('lb').where('gs', '>=', mi * 1e8).orderBy('gs', 'desc').limit(100).get(), M = {};
    qs.docs.forEach(d => { const x = d.data() || {}, id = sStr(x.gid, 12); if (!id) return; const sc = Math.max(0, Math.min(99999999, (+x.gs || 0) - mi * 1e8)); const gc = sInt(x.gc, 1, 1, 99); if (sc > gc * GLB_MEM_MAX) return; // score impossible pour ce nombre de membres : écarté
      if (!M[id] || sc > M[id].s) M[id] = {id, n: wMask(sStr(x.gn, 30), true), e: sStr(x.ge, 8), l: sInt(x.gl, 1, 1, 999), c: gc, s: sc}; });
    glbData = Object.values(M).sort((a, b) => b.s - a.s).slice(0, 50); try { localStorage.setItem(GLB_K, JSON.stringify({at: Date.now(), mi, d: glbData})); } catch (e) {}
  } catch (e) { glbData = {err: e.code || e.message}; }
  if (['guild', 'village'].includes(cur().v)) render();
}
async function glbReward() { // début de mois : la guilde a-t-elle fini dans le top du mois passé?
  const g = S.guild, pm = glbMi() - 1; if (!g || (S.glbRw || 0) >= pm || new Date().getDate() > 10) return; S.glbRw = pm; saveLocal();
  try { const qs = await fbDb().collection('lb').where('gs', '>=', pm * 1e8).where('gs', '<', (pm + 1) * 1e8).orderBy('gs', 'desc').limit(100).get(), M = {};
    qs.docs.forEach(d => { const x = d.data() || {}, id = sStr(x.gid, 12); if (!id) return; const sc = (+x.gs || 0) - pm * 1e8; if (!M[id] || sc > M[id]) M[id] = sc; });
    const rk = Object.entries(M).sort((a, b) => b[1] - a[1]).findIndex(([id]) => id === g.id) + 1; if (!rk || rk > 10) return;
    const L = S.raidLoot = S.raidLoot || {}; L.glb = Math.min(+L.glb || 99, rk); save();
    notifAdd({type: 'egg', key: 'glb:' + pm, name: '', txt: T(`Ta guilde a fini ${rk === 1 ? '1re' : rk + 'e'} du classement des guildes le mois passé! Nouveau titre débloqué.`, `Your guild finished #${rk} in last month's guild ranking! New title unlocked.`)});
    notice(T(`Ta guilde a fini ${rk === 1 ? '1re' : rk + 'e'} le mois passé!`, `Your guild finished #${rk} last month!`));
  } catch (e) {}
}
function glbBody() {
  setTimeout(() => glbLoad(false), 50); const g = S.guild, L = Array.isArray(glbData) ? glbData : null, mine = g ? glbScore() : 0, mi = L && g ? L.findIndex(x => x.id === g.id) : -1;
  const row = (x, i, me) => `<div class="glbr${me ? ' me' : ''}"><span class="glbn">${i + 1}</span><span class="glbc">${embSvg(x.e || 'swords')}</span><span class="glbt"><b>${esc(x.n || '?')}</b><small>${T('Niv.', 'Lv.')} ${x.l} · ${x.c} ${T(x.c > 1 ? 'membres' : 'membre', x.c > 1 ? 'members' : 'member')}</small></span><b class="glbs">${Math.round(x.s).toLocaleString(LOC())}</b></div>`;
  const head = `<div class="row between" style="margin-bottom:8px"><b>${T('Classement des guildes', 'Guild ranking')} · ${new Date().toLocaleDateString(LOC(), {month: 'long'})}</b>${ib(T('Classement des guildes', 'Guild ranking'), T('Les guildes sont classées selon l\'XP gagnée par tous leurs membres ce mois-ci. Le classement se met à jour environ toutes les 30 minutes. Au début du mois suivant, les membres des guildes du top 10 reçoivent un titre : Guilde championne (1re), Podium de guilde (top 3), Élite des guildes (top 10). Une guilde apparaît si au moins un de ses membres participe au classement mondial.', 'Guilds are ranked by the XP earned by all their members this month. The ranking updates about every 30 minutes. At the start of the next month, members of top-10 guilds get a title: Champion guild (1st), Guild podium (top 3), Guild elite (top 10). A guild shows up if at least one of its members is in the world ranking.'))}</div>`;
  if (!L) return `<div class="card">${head}<p class="muted small">${glbData && glbData.err === 'login' ? T('Connecte-toi avec Google (Réglages → Compte) pour voir le classement des guildes.', 'Sign in with Google (Settings → Account) to see the guild ranking.') : glbData && glbData.err ? T('Classement indisponible pour l\'instant.', 'Ranking unavailable right now.') : T('Chargement…', 'Loading…')}</p></div>`;
  return `<div class="card">${head}${L.length ? L.map((x, i) => row(x, i, g && x.id === g.id)).join('') : `<p class="muted small">${T('Aucune guilde classée ce mois-ci pour l\'instant.', 'No guild ranked this month yet.')}</p>`}
    ${g && mi < 0 ? `<div class="glbsep">…</div>${row({id: g.id, n: g.name, e: g.emb, l: g.lvl || 1, c: (g.mem || []).length, s: mine}, 50, true).replace('<span class="glbn">51</span>', '<span class="glbn">—</span>')}<p class="muted" style="font-size:11.5px;margin:6px 0 0">${T('Ta guilde apparaîtra dans le classement d\'ici 30 minutes.', 'Your guild will appear in the ranking within 30 minutes.')}</p>` : ''}
    ${!g ? `<p class="small muted" style="margin:10px 0 0">${T('Rejoins ou crée une guilde pour y participer.', 'Join or create a guild to take part.')}</p>` : ''}</div>`;
}
function gldBody(part) { /* part (Monument du Village, 12.41.0) : war = Table de guerre, supply = Caisses, stele = Stèle ; rien = tout */
  const g = S.guild;
  if (!g) return `${S.gReq ? `<div class="card gvmon" style="margin:0 0 10px"><b>${T(`Demande envoyée à ${esc(S.gReq.n)}`, `Request sent to ${esc(S.gReq.n)}`)}</b><p class="small muted" style="margin:4px 0 8px">${T('Dès qu’un Chef ou un Officier l’accepte, touche « Réessayer ».', 'As soon as a Leader or an Officer accepts it, tap “Try again”.')}</p><div class="row" style="gap:8px"><button class="btn primary" style="flex:1" data-act="gv-retry">${T('Réessayer', 'Try again')}</button><button class="btn" data-act="gv-cancel">${T('Annuler', 'Cancel')}</button></div></div>` : ''}<p class="small" style="margin:0 0 10px">${T('Crée ta guilde et invite tes amis avec un code. Toute l\'XP gagnée par les membres fait monter le niveau de la guilde, qui débloque des récompenses pour tout le monde.', 'Create your guild and invite your friends with a code. All XP earned by members levels up the guild, which unlocks rewards for everyone.')}</p>
    <div class="row" style="gap:8px"><button class="btn primary" style="flex:1" data-act="gld-new">${T('Créer une guilde', 'Create a guild')}</button><button class="btn" style="flex:1" data-act="gld-join">${T('Rejoindre', 'Join')}</button></div>${gldRewards()}`;
  const lv = g.lvl || 1, a = gldAt(lv), b = gldAt(lv + 1), mem = (g.mem || []).slice().sort((x, y) => y.wk - x.wk || y.c - x.c), own = g.owner && g.owner === g.me, fmt = v => Math.round(v).toLocaleString(LOC());
  const rows = mem.map((m, i) => [m, i]).filter(([m, i]) => gldAll || i < 5 || m.uid === g.me).map(([m, i]) => `<div class="gldm${m.uid === g.me ? ' me' : ''}"><span class="gldn">${i + 1}</span><span class="frav sm${rkFrame(m.r, m.f)}">${esc((m.n[0] || '?').toUpperCase())}</span>${m.cl ? `<span class="gldcl">${pclImg(m.cl, 40, m.lk)}</span>` : ''}<div class="gldmi"><b>${esc(m.n)}${m.uid === g.owner ? ` <span class="gldchef">${T('Chef', 'Leader')}</span>` : (g.of || []).includes(m.uid) ? ` <span class="gldchef gldof">${T('Officier', 'Officer')}</span>` : ''}</b><small>${T('Niv.', 'Lv.')} ${m.l}${m.cl ? ' · ' + esc(pclName(m.cl)) : ''}</small></div><span class="gldwk"><b>${fmt(m.wk)}</b><small>${T('cette sem.', 'this wk')}</small></span>${m.uid !== g.me && (GuildRules.canKick(g, g.me, m.uid) || GuildRules.canPromote(g, g.me, m.uid) || GuildRules.canDemote(g, g.me, m.uid)) ? `<button class="btn sm gldkick" data-act="gv-mem" data-u="${esc(m.uid)}" aria-label="${T('Gérer ce membre', 'Manage this member')}">${ic('more', 14)}</button>` : ''}</div>`).join('');
  const war = `${g.pin && g.pin.x ? `<div class="gvpin">${ic('pin', 14)}<span><b>${esc(g.pin.x)}</b><small>${esc(g.pin.by)}</small></span></div>` : ''}<div class="gldhead${g.bn ? bannerCls(g.bn) : ''}"><span class="gldcrest">${embSvg(g.emb || 'swords')}</span><div style="min-width:0"><b class="gldname">${esc(g.name || '')}</b><small>${T('Niveau', 'Level')} ${lv} · ${mem.length || 1} / ${GLD_MAX} ${T(mem.length > 1 ? 'membres' : 'membre', mem.length > 1 ? 'members' : 'member')}${mem.length >= GLD_MAX ? ' · ' + T('pleine', 'full') : ''}</small></div></div>
    <div class="row between small" style="margin-top:10px"><span>${T('XP de guilde', 'Guild XP')}</span><b>${fmt((g.xp || 0) - a)} / ${fmt(b - a)}</b></div><div class="goal sysbar" style="margin:4px 0 2px"><div style="width:${Math.min(100, Math.round(((g.xp || 0) - a) / Math.max(1, b - a) * 100))}%"></div></div>
    <div class="small muted">${T(`Niveau ${lv + 1} dans ${fmt(b - (g.xp || 0))} XP. Seule l'XP gagnée depuis ton arrivée compte.${mem.length > 6 ? ` Au-delà de 6 membres, chaque membre en plus rapporte un peu moins d'XP de guilde (${Math.round(gldScale(mem.length) * 100)} % à ${mem.length}) pour que les petites guildes puissent suivre.` : ''}`, `Level ${lv + 1} in ${fmt(b - (g.xp || 0))} XP. Only XP earned since joining counts.${mem.length > 6 ? ` Beyond 6 members, each extra member adds a bit less guild XP (${Math.round(gldScale(mem.length) * 100)}% at ${mem.length}) so small guilds can keep up.` : ''}`)}</div>
    <h4 style="margin:14px 0 6px">${T('Membres · classement de la semaine', 'Members · this week\'s ranking')}</h4><div class="gldlist">${rows || `<p class="small muted">${T('Chargement…', 'Loading…')}</p>`}</div>${mem.length > 6 ? `<button class="btn sm ghost block" data-act="gld-all" style="margin-top:6px">${gldAll ? T('Réduire', 'Show less') : T(`Voir tous les membres (${mem.length})`, `See all members (${mem.length})`)}</button>` : ''}
    ${g.err ? `<p class="small" style="color:var(--warm);margin:8px 0 0">${esc(g.err)}</p>` : ''}`;
  const season = `<div style="margin-top:12px">${gsCard()}</div>`, mon = gvMonCard(g), staff = gvStaffCard(g);
  const btns = `<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn primary" style="flex:1" data-act="gld-inv">${T('Inviter', 'Invite')} · ${esc(g.id)}</button>${own ? `<button class="btn" data-act="gld-edit">${T('Modifier', 'Edit')}</button>` : ''}<button class="btn" data-act="gld-sync">↻</button><button class="btn danger" data-act="gld-leave">${T('Quitter', 'Leave')}</button></div>${gldRewards()}`;
  if (part === 'war') return war;
  if (part === 'supply') return mon;
  if (part === 'stele') return season + staff + btns;
  return war + season + mon + staff + btns;
}
/* ---------- Phase 5.0 : Monument de guilde, gestion (Chef et Officiers), actions gv-… ---------- */
function gvMonCard(g) {
  const L = g.mem || [], avg = GuildRules.monAvg(L), t = GuildRules.monTier(L), num = v => String(v).replace('.', isEN() ? '.' : ',');
  const tiers = GuildRules.MON_TIERS.map(x => `<li class="${x.t <= t ? 'on' : ''}"><b>${x.t}</b><span>${esc(T(...x.n))}${x.live ? '' : ` <small>${T('· avec le nouveau raid', '· with the new raid')}</small>`}</span></li>`).join('');
  return `<div class="card gvmon"><div class="row between"><b>${ic('castle', 16)} ${T('Monument de guilde', 'Guild Monument')}</b><span class="small">${T(`Moyenne ${num(avg)} · palier ${t}`, `Average ${num(avg)} · tier ${t}`)}</span></div>
    <p class="small muted" style="margin:6px 0">${T('La moyenne des Monuments du Village de tous les membres. Chaque niveau construit aide toute la guilde.', 'The average of every member’s Village Monument. Each level you build helps the whole guild.')}</p><ol class="gvtiers">${tiers}</ol></div>`;
}
function gvStaffCard(g) {
  if (!GuildRules.isStaff(g, g.me)) return '';
  const chef = gldRole() === 'chef', req = (g.req || []).map(r => `<div class="row between gvreq"><span>${esc(r.n)}</span><span class="row" style="gap:6px"><button class="btn sm primary" data-act="gv-acc" data-u="${esc(r.uid)}">${T('Accepter', 'Accept')}</button><button class="btn sm" data-act="gv-dec" data-u="${esc(r.uid)}">${T('Refuser', 'Decline')}</button></span></div>`).join('');
  return `<div class="card gvstaff"><b>${ic('shield', 16)} ${chef ? T('Gestion (Chef)', 'Management (Leader)') : T('Gestion (Officier)', 'Management (Officer)')}</b>
    ${chef ? `<div class="row between" style="margin-top:8px"><span class="small">${g.op ? T('Guilde ouverte : tout le monde peut entrer avec le code.', 'Open guild: anyone can join with the code.') : T('Guilde sur demande : le Chef ou un Officier accepte chaque arrivée.', 'Guild by request: the Leader or an Officer accepts each newcomer.')}</span><button class="btn sm" data-act="gv-open">${g.op ? T('Passer sur demande', 'Switch to by request') : T('Ouvrir', 'Open')}</button></div>` : ''}
    ${!g.op ? `<h4 style="margin:10px 0 4px">${T('Demandes', 'Requests')}</h4>${req || `<p class="small muted" style="margin:0">${T('Aucune demande pour l’instant.', 'No request yet.')}</p>`}` : ''}
    <button class="btn block" style="margin-top:10px" data-act="gv-pin">${ic('pin', 14)} ${g.pin && g.pin.x ? T('Changer le message épinglé', 'Change the pinned message') : T('Épingler un message', 'Pin a message')}</button></div>`;
}
/* Fiche d'un membre : promouvoir, rétrograder, retirer (selon ton rôle) */
function gvMember(uid) {
  const g = S.guild, m = g && (g.mem || []).find(x => x.uid === uid); if (!m) return;
  const role = GuildRules.roleOf(g, uid), rn = {chef: T('Chef', 'Leader'), officier: T('Officier', 'Officer'), membre: T('Membre', 'Member')}[role];
  modal(`<div class="row between"><h2 style="margin:0">${esc(m.n)}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div><p class="small muted">${rn} · ${T('Niv.', 'Lv.')} ${m.l} · ${T(`Monument ${m.mo}`, `Monument ${m.mo}`)}</p><div class="menu">
    ${GuildRules.canPromote(g, g.me, uid) ? `<button class="btn block" data-act="gv-role" data-u="${esc(uid)}" data-r="of">${ic('shield', 15)} ${T('Nommer Officier', 'Make Officer')}</button>` : ''}
    ${GuildRules.canDemote(g, g.me, uid) ? `<button class="btn block" data-act="gv-role" data-u="${esc(uid)}" data-r="m">${T('Redevenir Membre', 'Back to Member')}</button>` : ''}
    ${GuildRules.canKick(g, g.me, uid) ? `<button class="btn block danger" data-act="gld-kick" data-u="${esc(uid)}">${ic('x', 15)} ${T('Retirer de la guilde', 'Remove from the guild')}</button>` : ''}</div>
    ${role === 'membre' && (g.of || []).length >= GuildRules.OF_MAX && gldRole() === 'chef' ? `<p class="small muted">${T(`${GuildRules.OF_MAX} Officiers au plus.`, `${GuildRules.OF_MAX} Officers at most.`)}</p>` : ''}`, {id: 'gvmem'});
}
async function gldAct(a, b) {
  if (a === 'gv-retry') { const r = S.gReq; if (!r) return; try { await gldJoin(r.id); toast(T('Bienvenue dans la guilde !', 'Welcome to the guild!')); } catch (e) { toast(String(e && e.message || e).slice(0, 160)); } RC = {}; render(); return; }
  if (a === 'gv-cancel') { delete S.gReq; save(); render(); return; }
  const g = S.guild; if (!g) return; const uid = b && b.dataset ? b.dataset.u : '';
  const ref = () => fbDb().collection('guilds').doc(g.id), FV = () => firebase.firestore.FieldValue;
  const fail = e => { toast(T('Action refusée : les nouvelles règles de guilde ne sont peut-être pas encore publiées.', 'Action refused: the new guild rules may not be published yet.')); try { console.warn('gv', e); } catch (x) {} };
  try {
    if (a === 'gv-mem') { gvMember(uid); return; }
    if (a === 'gv-role') {
      if (b.dataset.r === 'of' ? !GuildRules.canPromote(g, g.me, uid) : !GuildRules.canDemote(g, g.me, uid)) return;
      const of = b.dataset.r === 'of' ? [...(g.of || []), uid].slice(0, GuildRules.OF_MAX) : (g.of || []).filter(x => x !== uid);
      await ref().update({of}); g.of = of; closeAll(); toast(b.dataset.r === 'of' ? T('Nouvel Officier', 'New Officer') : T('Redevenu Membre', 'Back to Member'));
    } else if (a === 'gv-open') {
      if (gldRole() !== 'chef') return; await ref().update({op: !g.op}); g.op = !g.op; g.req = []; toast(g.op ? T('Guilde ouverte', 'Guild open') : T('Guilde sur demande', 'Guild by request')); gldSync(true);
    } else if (a === 'gv-acc' || a === 'gv-dec') {
      if (!GuildRules.isStaff(g, g.me)) return;
      if (a === 'gv-acc') { const acc = [...(g.acc || []).filter(x => x !== uid), uid].slice(-GuildRules.ACC_MAX); await ref().update({acc}); g.acc = acc; }
      await ref().collection('req').doc(uid).delete(); g.req = (g.req || []).filter(r => r.uid !== uid); toast(a === 'gv-acc' ? T('Demande acceptée : il peut entrer avec le code', 'Request accepted: they can join with the code') : T('Demande refusée', 'Request declined'));
    } else if (a === 'gv-pin') {
      if (!GuildRules.isStaff(g, g.me)) return;
      modal(`<h2 style="margin:0 0 8px">${T('Message épinglé', 'Pinned message')}</h2><p class="small muted" style="margin:0 0 8px">${T(`Visible en haut de la guilde pour tous les membres. ${GuildRules.PIN_LEN} caractères au plus ; vide pour l’enlever.`, `Shown at the top of the guild for every member. ${GuildRules.PIN_LEN} characters at most; empty to remove it.`)}</p>
        <textarea id="gvpinx" maxlength="${GuildRules.PIN_LEN}" rows="3" style="width:100%">${esc((g.pin && g.pin.x) || '')}</textarea><div class="row" style="gap:8px;margin-top:10px"><button class="btn" style="flex:1" data-act="close">${T('Annuler', 'Cancel')}</button><button class="btn primary" style="flex:1" data-act="gv-pinok">${T('Enregistrer', 'Save')}</button></div>`, {id: 'gvpin'});
      return;
    } else if (a === 'gv-pinok') {
      if (!GuildRules.isStaff(g, g.me)) return;
      const x = GuildRules.pinOf((document.getElementById('gvpinx') || {}).value || ''); closeAll();
      await ref().update({pin: x ? {x, t: new Date().toISOString(), by: myNm().slice(0, 24)} : FV().delete()}); g.pin = x ? {x, t: new Date().toISOString(), by: myNm().slice(0, 24)} : null;
    } else return;
    save(); RC = {}; DV++; render();
  } catch (e) { fail(e); }
}
function gldRewards() {
  const L = S.gpeak || 0;
  return `<h4 style="margin:16px 0 6px">${T('Récompenses de guilde', 'Guild rewards')}</h4><div class="gldrew">${GLD_REW.map(([k, id, l]) => { const x = rwList(k).find(y => y.id === id); if (!x) return ''; const ok = L >= l;
    return `<button class="gldrw${ok ? '' : ' locked'}" data-act="cos-prev" data-kind="${k}" data-id="${esc(id)}" style="--rr:${RAR[x.rar || 0][2]}"><span class="armprev">${rwPrev(k, x)}</span><small>${esc(T(x.n[0], x.n[1]))}</small><i>${T('Niv.', 'Lv.')} ${l}</i></button>`; }).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">${T('Tu gardes les récompenses même si tu changes de guilde.', 'You keep rewards even if you change guilds.')}</p>`;
}
const GLD_BNL = {dawn: 1, system: 1, night: 1, forge: 2, gate: 2, dragon: 3, storm: 3, shadow: 4, royal: 4, redgate: 5, legend: 5, olympus: 6, abyss: 6, ascension: 7, pantheon: 7, tresor: 8, mimic: 8, gwar: 8};
const gldBnOk = (b, g) => !b || (g && g.bn === b) || (/^rb\d$/.test(b) ? !!(g && ((S.gRaid || {})[g.id] || []).includes(+b.slice(2))) : ((g && g.lvl) || 1) >= (GLD_BNL[b] || 1));
function gldEdit() {
  const g = S.guild; if (!g) return; let emb = embKey(g.emb) || 'swords', bn = g.bn || '';
  const m = modal(`<h2 style="margin:0 0 10px">${T('Modifier la guilde', 'Edit guild')}</h2><label class="small muted">${T('Nom', 'Name')}</label><input id="gldnm" maxlength="30" value="${esc(g.name || '')}" style="margin:4px 0 12px">
    <label class="small muted">${T('Blason', 'Crest')}</label><div class="gldpick" id="gldemb">${GLD_CREST.filter(e => EMB_ART[e]).map(e => `<button class="${e === emb ? 'on' : ''}" data-e="${esc(e)}">${embSvg(e)}</button>`).join('')}</div>
    <label class="small muted">${T('Bannière', 'Banner')}</label><div class="gldpick bns" id="gldbn">${[''].concat(BANNERS).map(b2 => { const ok = gldBnOk(b2, g); return `<button class="${b2 === bn ? 'on' : ''}${ok ? '' : ' lk'}" data-b="${b2}" data-l="${GLD_BNL[b2] || 1}"><span class="cosbn${bannerCls(b2)}"></span>${ok ? '' : `<small class="gbl">${/^rb\d$/.test(b2) ? T('Raid', 'Raid') : T('Niv.', 'Lv.') + ' ' + GLD_BNL[b2]}</small>`}</button>`; }).join('')}</div><p class="small muted" style="margin:6px 0 0">${T('Chaque niveau de guilde débloque de nouvelles bannières.', 'Each guild level unlocks new banners.')}</p>
    <div class="row" style="gap:8px;margin-top:14px"><button class="btn" style="flex:1" data-act="close">${T('Annuler', 'Cancel')}</button><button class="btn primary" style="flex:1" id="gldsave">${T('Enregistrer', 'Save')}</button></div>`);
  m.querySelector('#gldemb').addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; emb = x.dataset.e; m.querySelectorAll('#gldemb button').forEach(y => y.classList.toggle('on', y === x)); });
  m.querySelector('#gldbn').addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; if (x.classList.contains('lk')) { toast(/^rb\d$/.test(x.dataset.b) ? T('Débloquée quand ta guilde bat ce boss au raid', 'Unlocked when your guild defeats this raid boss') : T(`Débloquée au niveau ${x.dataset.l} de guilde`, `Unlocked at guild level ${x.dataset.l}`)); return; } bn = x.dataset.b; m.querySelectorAll('#gldbn button').forEach(y => y.classList.toggle('on', y === x)); });
  m.querySelector('#gldsave').addEventListener('click', async () => {
    const name = m.querySelector('#gldnm').value.trim().slice(0, 30); if (name.length < 2) { toast(T('Nom trop court', 'Name too short')); return; }
    try { await fbDb().collection('guilds').doc(g.id).set({name, emb, bn}, {merge: true}); g.name = name; g.emb = emb; g.bn = bn; save(); closeModal(); render(); } catch (e) { toast(T('Impossible d\'enregistrer : ', 'Could not save: ') + (e.message || e)); }
  });
}
function gldAsk(kind) {
  const m = modal(`<h2 style="margin:0 0 10px">${kind === 'new' ? T('Créer une guilde', 'Create a guild') : T('Rejoindre une guilde', 'Join a guild')}</h2>
    <input id="gldin" maxlength="${kind === 'new' ? 30 : 8}" placeholder="${kind === 'new' ? T('Nom de la guilde', 'Guild name') : T('Code (ex. K7M2QX)', 'Code (e.g. K7M2QX)')}" style="${kind === 'new' ? '' : 'text-transform:uppercase;letter-spacing:2px'}">
    <p class="small muted" style="margin:8px 0 0">${kind === 'new' ? T('Tu pourras changer le nom, le blason et la bannière ensuite.', 'You can change the name, crest and banner later.') : T('Demande le code à un membre de la guilde (bouton Inviter).', 'Ask a guild member for the code (Invite button).')}</p><p class="small" id="glderr" style="color:var(--warm);margin:6px 0 0"></p>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn" style="flex:1" data-act="close">${T('Annuler', 'Cancel')}</button><button class="btn primary" style="flex:1" id="gldok">${kind === 'new' ? T('Créer', 'Create') : T('Rejoindre', 'Join')}</button></div>`);
  const btn = m.querySelector('#gldok'), inp = m.querySelector('#gldin'); setTimeout(() => inp.focus(), 50);
  btn.addEventListener('click', async () => {
    btn.disabled = true; btn.textContent = '…';
    try { await (kind === 'new' ? gldCreate(inp.value) : gldJoin(inp.value)); closeModal(); render(); toast(kind === 'new' ? T('Guilde créée! Invite tes amis.', 'Guild created! Invite your friends.') : T('Bienvenue dans la guilde!', 'Welcome to the guild!')); }
    catch (e) { m.querySelector('#glderr').textContent = String(e && e.message || e).slice(0, 160); btn.disabled = false; btn.textContent = kind === 'new' ? T('Créer', 'Create') : T('Rejoindre', 'Join'); }
  });
}
function gldInvite() {
  const g = S.guild; if (!g) return;
  const fl = (FRS().list || []).filter(f => fbIs(f.c) && !f.gone);
  if (fl.length) { modal(`<h2 style="margin:0 0 6px">${T('Inviter un ami', 'Invite a friend')}</h2><p class="muted small" style="margin:0 0 10px">${T('Il reçoit une notification et peut accepter ou refuser.', 'They get a notification and can accept or decline.')}</p>${fl.map(f => `<div class="row between" style="margin:6px 0"><span class="row" style="gap:8px"><span class="frav sm">${esc((f.n || '?')[0].toUpperCase())}</span><b>${esc(f.n || '')}</b></span><button class="btn primary sm" data-act="gld-invf" data-c="${esc(f.c)}">${T('Inviter', 'Invite')}</button></div>`).join('')}<button class="btn block" style="margin-top:12px" data-act="gld-invs">${T('Partager le code', 'Share the code')} · ${esc(g.id)}</button>`); return; }
  gldInviteShare();
}
function gldInviteShare() {
  const g = S.guild; if (!g) return;
  const txt = T(`Rejoins ma guilde « ${g.name} » sur Runelift : touche ce lien et accepte.`, `Join my guild "${g.name}" on Runelift: tap this link and accept.`) + `\n${APP_URL}#guilde=${g.id}`;
  if (isNative() && LV() && LV().shareText) LV().shareText({text: txt}).catch(() => {}); else if (navigator.share) navigator.share({text: txt}).catch(() => {}); else { try { navigator.clipboard.writeText(txt); toast(T('Invitation copiée', 'Invite copied')); } catch (e) { toast(g.id); } }
}

/* ----- Mode développeur : tous les boss et leurs états, pour vérifier les images et les effets ----- */
const BL_ST = [['', 'Normal', 'Normal'], ['enr', 'Enragé', 'Enraged'], ['ago', 'Agonie', 'Dying'], ['dead', 'Vaincu', 'Defeated'], ['unk', '???', '???']];
function vBossLab() {
  const card = (k, i, nm) => `<div class="blc" data-g="${k}${i}"><span class="bart" id="bl-${k}${i}"><img src="boss/${k === 'm' ? 'b' : 'r'}${i}.webp" alt="" draggable="false"></span><b>${esc(T(nm[0], nm[1]).replace(/^./, c => c.toUpperCase()))}</b><small class="muted">boss/${k === 'm' ? 'b' : 'r'}${i}.webp</small>
    <div class="blb">${BL_ST.map(([c, f, e]) => `<button class="btn sm" data-act="bl-st" data-g="${k}${i}" data-s="${c}">${T(f, e)}</button>`).join('')}<button class="btn sm" data-act="bl-hit" data-g="${k}${i}">${T('Coup', 'Hit')}</button><button class="btn sm primary" data-act="bl-kill" data-k="${k}" data-i="${i}">${T('Victoire', 'Victory')}</button></div></div>`;
  return `<div class="card"><b>${T('Tout mettre en :', 'Set all to:')}</b><div class="blb" style="margin-top:8px">${BL_ST.map(([c, f, e]) => `<button class="btn sm" data-act="bl-all" data-s="${c}">${T(f, e)}</button>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">${T('Aperçu seulement : rien n\'est enregistré et aucune XP n\'est donnée.', 'Preview only: nothing is saved and no XP is given.')}</p></div>
    <h3 style="margin:14px 0 8px">${T('Épreuves du mois', 'Monthly trials')} (12)</h3><div class="blgrid">${BOSSES.map((nm, i) => card('m', i, nm)).join('')}</div>
    <h3 style="margin:14px 0 8px">${T('Boss de raid', 'Raid bosses')} (6)</h3><div class="blgrid">${RAID_BOSS.map((nm, i) => card('r', i, nm)).join('')}</div>`;
}
function blSet(el, st) { if (!el) return; el.classList.remove('enr', 'ago', 'dead', 'unk', 'hit'); if (st) el.classList.add(st); }
function blHit(g) {
  const el = document.getElementById('bl-' + g); if (!el) return; const blk = Math.random() < .3, d = 80 + Math.round(Math.random() * 120);
  el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  const s = document.createElement('span'); s.className = 'bdmg' + (blk ? ' blk' : ''); s.textContent = blk ? T('Bloqué', 'Blocked') : `−${d} ${T('PV', 'HP')}`; el.parentNode.appendChild(s); setTimeout(() => s.remove(), 1100);
  try { haptic([30]); } catch (e) {}
}
function blKill(k, i) {
  const nm = (k === 'm' ? BOSSES : RAID_BOSS)[i] || ['?', '?']; confetti();
  modal(`<div class="bosskill"><span class="bart kill"><img src="boss/${k === 'm' ? 'b' : 'r'}${i}.webp" alt=""></span><div class="sysh">[ ${k === 'm' ? T('BOSS VAINCU', 'BOSS DEFEATED') : T('RAID RÉUSSI', 'RAID CLEARED')} ]</div><h2 style="margin:6px 0">${esc(T(nm[0], nm[1]).replace(/^./, c => c.toUpperCase()))}</h2>
    <p class="small muted" style="margin:0 0 14px">${T('Aperçu du mode développeur.', 'Developer mode preview.')}</p><button class="btn primary block" data-act="close">${T('Fermer', 'Close')}</button></div>`);
}

const G_IDS = ['myguild', 'next', 'quests', 'season', 'arm'], G_NAMES = {myguild: ['Ma guilde et raid', 'My guild & raid'], next: ['Objectifs', 'Goals'], quests: ['Quêtes', 'Quests'], season: ['Saison', 'Season'], arm: ['Armurerie', 'Armory']};
function gSecOrder() { const o = (S.settings.gOrder || []).filter(x => G_IDS.includes(x)); G_IDS.forEach(x => { if (!o.includes(x)) o.push(x); }); return o; }
function gCustom() {
  const o = gSecOrder(), hid = S.settings.gHide || [];
  modal(`<div class="row between"><h2 style="margin:0">${T('Sections de la Guilde', 'Guild sections')}</h2><button class="btn sm" data-act="close">✕</button></div><p class="small muted">${T('Choisis ce que tu veux voir et dans quel ordre.', 'Choose what you want to see and in which order.')}</p>
  ${o.map((id, i) => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line);gap:8px"><label style="display:flex;gap:10px;align-items:center;flex:1;margin:0"><input type="checkbox" data-act="gc-vis" data-id="${id}" ${hid.includes(id) ? '' : 'checked'}> ${esc(T(G_NAMES[id][0], G_NAMES[id][1]))}</label><button class="btn sm" data-act="gc-mv" data-id="${id}" data-d="-1" ${i ? '' : 'disabled'}>↑</button><button class="btn sm" data-act="gc-mv" data-id="${id}" data-d="1" ${i < o.length - 1 ? '' : 'disabled'}>↓</button></div>`).join('')}
  <button class="btn primary block" style="margin-top:12px" data-act="close">OK</button>`);
}
/* ===== Guilde épurée : chaque onglet montre de petites cartes résumé, le détail s'ouvre dans sa propre page ===== */
const GVIEWS = ['guild', 'ghero', 'gquests', 'graid', 'gguild', 'gleague', 'gseason', 'garmory', 'gchat'];
const inGuild = () => GVIEWS.includes(cur().v);
const gFmt = v => Math.round(v).toLocaleString(LOC());
const gCap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const gBar = (pct, col) => `<span class="gbar"><i style="width:${Math.max(0, Math.min(100, pct))}%${col ? ';background:' + col : ''}"></i></span>`;
function gPrep() { syncSystem(); clsSync(); evCheck(); try { attrAuto(); } catch (e) {} }
/* La prochaine chose à faire dans le jeu : une seule, la plus utile */
/* Bonus de retour : après 7 jours sans séance, la première séance rapporte de l'XP en plus (hors classements) */
const BACK_DAYS = 7, BACK_XP = 250;
const backGap = () => { const L = S.history; if (!L.length) return 0; return (Date.now() - +new Date(L[L.length - 1].date)) / 864e5; };
function backFinish(h) { const L = S.history, i = L.indexOf(h); if (i < 1) return 0; const gap = (+new Date(h.date) - +new Date(L[i - 1].date)) / 864e5; if (gap < BACK_DAYS) return 0;
  if (!giveXp('back', h.id, BACK_XP, '')) return 0; setTimeout(() => notice(T(`Bon retour! +${BACK_XP} XP pour ta première séance après ${Math.floor(gap)} jours`, `Welcome back! +${BACK_XP} XP for your first workout after ${Math.floor(gap)} days`)), 3400); return BACK_XP; }
function doNow(noQuest) { // noQuest : sans la quête du jour ni la porte du donjon (déjà affichées dans la carte Quêtes juste en dessous)
  try {
    const k = clsCur(), pend = chestsPending().length;
    if (pend) return {act: 'chest-next', t: T(pend > 1 ? `${pend} coffres à ouvrir` : 'Un coffre à ouvrir', pend > 1 ? `${pend} chests to open` : 'A chest to open'), s: T('Ton butin de fin de séance t\'attend.', 'Your end-of-workout loot is waiting.'), b: T('Ouvrir', 'Open')};
    if (!k && unl('cls')) return {act: 'pcl-pick', img: `<span style="flex:none">${pclImg('g', 46)}</span>`, t: T('Choisis ta classe', 'Choose your class'), s: T('Elle fixe tes attributs de départ et tes talents.', 'It sets your starting attributes and talents.'), b: T('Choisir', 'Choose')};
    if (k && clsCanEvo()) return {act: 'at-evoopen', img: `<span style="flex:none">${pclImg(k, 46)}</span>`, t: T('Ta classe peut évoluer', 'Your class can evolve'), s: T(`Niveau ${EVO_LV} : choisis ta classe avancée.`, `Level ${EVO_LV}: pick your advanced class.`), b: T('Voir', 'See')};
    if (k && ctHot()) return {act: 'tal-open', t: T('Un talent à choisir', 'A talent to pick'), s: T('Un nouveau palier de talents est ouvert.', 'A new talent tier is open.'), b: T('Choisir', 'Pick')};
    if (k && attrSt().pm !== 'auto' && attrPts() - attrSpent() > 0) return {act: 'pcl-pick', t: (n => T(`${n} point${n > 1 ? 's' : ''} à placer`, `${n} point${n > 1 ? 's' : ''} to place`))(attrPts() - attrSpent()), s: T('Monte tes attributs.', 'Raise your attributes.'), b: T('Placer', 'Place')};
    if (k && armHot()) return {act: 'eq-open', t: eqCur() ? T('Ton arme peut être forgée', 'Your weapon can be forged') : T('Équipe une arme', 'Equip a weapon'), s: eqCur() ? T('Tu as assez d\'éclats pour l\'améliorer.', 'You have enough shards to upgrade it.') : T('Tes records sont devenus des armes : choisis-en une pour le raid.', 'Your records became weapons: pick one for the raid.'), b: T('Voir', 'See')};
    { const gx = gsSt(); if (gx && gx.ready) return {act: 'gs-claim', t: T(gx.ready > 1 ? `${gx.ready} coffres de ravitaillement` : 'Coffre de ravitaillement', gx.ready > 1 ? `${gx.ready} supply chests` : 'Supply chest'), s: T('Ta guilde a rempli un palier cette semaine.', 'Your guild filled a tier this week.'), b: T('Récupérer', 'Collect')}; }
    if (compOn() && compOf().st >= 0 && bondPend()) { const ck = compOf(); return {act: 'comp-info', img: `<span style="flex:none"><img src="${ck.img}" alt="" style="width:46px;height:46px;object-fit:contain"></span>`, t: T(`${bondPend()} cœurs à donner à ${ck.name}`, `${bondPend()} hearts to give ${ck.name}`), s: T('Caresse-le pour lui donner les cœurs gagnés.', 'Pet it to give the hearts you earned.'), b: T('Caresser', 'Pet')}; }
    const dg = weekDungeon(); if (!noQuest && dg && !dg.picked && !dg.done) return {act: 'go', v: 'gquests', t: T('Choisis ton défi de la semaine', 'Pick your weekly challenge'), s: T('Le défi de la semaine t\'attend.', 'This week\'s challenge is waiting.'), b: T('Choisir', 'Pick')};
    const q = dailyQuest(); if (!noQuest && q && !q.rest && !q.done) return {act: 'go', v: 'gquests', t: T('Quête du jour', 'Daily quest'), s: `${esc(q.text)} · +${GOLD.q} ${T('Or', 'Gold')}`, b: T('Voir', 'See')};
    { const gp = ggPending()[0]; if (gp) return {act: 'go', v: 'friends', t: T(`Gage à faire : ${esc(ggName(gp.g))}`, `Forfeit to do: ${esc(ggName(gp.g))}`), s: T(`Vaincu par ${esc(ggFriendName(gp.c))} · ${ggFmt(gp.g, gp.p)} · encore ${Math.max(1, Math.ceil((ggUntil(gp.c) - Date.now()) / 864e5))} j`, `Beaten by ${esc(ggFriendName(gp.c))} · ${ggFmt(gp.g, gp.p)} · ${Math.max(1, Math.ceil((ggUntil(gp.c) - Date.now()) / 864e5))} d left`), b: T('Voir', 'See')}; }
    if (eggOn()) { const E = S.egg; return {act: 'egg-info', img: `<span style="flex:none">${eggImg(E.bi, 46)}</span>`, t: T(`Œuf parasite : ${E.n}/${EGG_N} séances`, `Parasite egg: ${E.n}/${EGG_N} workouts`), s: eggRates(), b: T('Voir', 'See')}; }
    if (S.history.length && backGap() >= BACK_DAYS) return {act: 'go', v: 'train', t: T(`Bonus de retour : +${BACK_XP} XP`, `Welcome-back bonus: +${BACK_XP} XP`), s: T(`Ça fait ${Math.floor(backGap())} jours : ta prochaine séance rapporte ${BACK_XP} XP de plus.`, `It has been ${Math.floor(backGap())} days: your next workout gives ${BACK_XP} extra XP.`), b: T('S\'entraîner', 'Train')};
    if (k && unl('raid')) { const p = powCur(); if (!p || powAgain()) return {act: 'pow-open', t: T('Ton pouvoir est prêt', 'Your power is ready'), s: T('Utilise ton pouvoir de la semaine.', 'Use your weekly power.'), b: T('Voir', 'See')}; }
  } catch (e) {}
  return null;
}
function gHeroSum() { // Statut + la prochaine chose à faire (une seule), collée dessous : pas de doublon avec la carte Quêtes
  const me = medalsEarned(), hu = hunter(me), pct = Math.round(hu.cur / Math.max(1, hu.need) * 100), k = clsCur();
  const nx = GAME() ? unlNext() : null, todo = GAME() ? doNow(true) : null;
  const dnk = todo ? dkey(new Date()) + '|' + todo.act + '|' + String(todo.t).replace(/<[^>]+>/g, '').slice(0, 40) : '', dnSeen = todo && (S.dnSeen || {})[dnk];
  const next = todo ? `<button class="ghnext clsnag${dnSeen ? ' seen' : ''}" data-act="${todo.act}" data-dn="${esc(dnk)}"${todo.v ? ` data-v="${todo.v}"` : ''}>${todo.img ? todo.img.replace(/46px|46\)/g, m => m.replace('46', '36')) : `<span class="ghnic">${ic('spark', 18)}</span>`}<span style="flex:1;min-width:0;text-align:left"><b>${todo.t}</b><small>${todo.s}</small></span><span class="btn sm primary" style="flex:none">${todo.b}</span></button>` : '';
  return `<div class="ghwrap${next ? ' hasnext' : ''}" style="--rc:${hu.col}"><div class="card sysw gwin gsum2 ghero" data-act="go" data-v="ghero" role="button" style="--rc:${hu.col}">
    <div class="ghinfo"><div class="sysh gsh">[ ${T('STATUT', 'STATUS')} ]</div>
      <div class="ghlv">${rkBadgeH(hu.rk, 'rkbig ghrk')}<div><small>${T('Niveau', 'Level')}</small><b>${hu.lvl}</b></div></div>
      <b class="ghname">${k ? esc(clsTitle(k)) : esc(hu.title)}</b>
      ${gBar(pct, `linear-gradient(90deg,var(--accent),${hu.col})`)}<small class="ghxp">${gFmt(hu.cur)} / ${gFmt(hu.need)} XP${nx ? ` · ${T(`niv. ${nx[1]} : ${nx[0].map(k => UNL_NAME[k][0]).join(' et ')}`, `lv. ${nx[1]}: ${nx[0].map(k => UNL_NAME[k][1]).join(' and ')}`)}` : ''}</small></div>
    <div class="ghart">${k ? pclImg(k, 225, undefined, undefined, true) : ''}</div><span class="gmore">${CHEV}</span></div>${next}</div>`;
}
function gQuestSum() {
  const q = dailyQuest(), dg = weekDungeon(), bo = monthBoss(), pen = questPenalty(), pc = (a, b) => Math.round(a / Math.max(1, b) * 100);
  const gq0 = typeof gameQuest === 'function' ? gameQuest() : null, nd = (q.rest || q.done ? 1 : 0) + (bo && bo.done ? 1 : 0) + (gq0 && gq0.done ? 1 : 0), tot = (bo ? 2 : 1) + (gq0 ? 1 : 0);
  const row = (tile, t, sub, pct, done, cta) => `<span class="gqr${done ? ' ok' : ''}">${tile}<span class="gqt"><b>${t}</b><small>${sub}</small>${cta || ''}</span>${done ? `<span class="gqok">${ic('check', 16)}</span>` : `<span class="gqp">${gBar(pct)}</span>`}</span>`;
  const qr = q.rest ? row(sTile('moon', '#a78bfa'), T('Jour de repos', 'Rest day'), T('Pas de quête aujourd\'hui', 'No quest today'), 100, true)
    : row(sTile('target', '#c6f135'), esc(q.ts ? T(q.ts[0], q.ts[1]) : q.text), `${q.sub ? `<span class="gqsub">${esc(T(q.sub[0], q.sub[1]))}</span>` : ''}${gFmt(Math.min(q.cur, q.goal))} / ${gFmt(q.goal)} · +${GOLD.q} ${T('Or', 'Gold')}${q.note && !q.done ? ` · <span style="color:var(--warm)">${esc(T(q.note[0], q.note[1]))}</span>` : ''}`, pc(q.cur, q.goal), q.done);
  const door = !dg.picked && !dg.done && GAME();
  const dr = row(`<span class="stile gqrk" style="--h:#fb923c">${esc(dg.rk)}</span>`, `${T('Défi hebdo', 'Weekly challenge')} · ${esc(dg.text)}`, `${gFmt(Math.min(dg.cur, dg.goal))} / ${gFmt(dg.goal)} · ${T('cette semaine', 'this week')}`, pc(dg.cur, dg.goal), dg.done, door ? `<span class="gcta">${T('Choisir ma porte', 'Pick my door')}</span>` : '');
  const br = bo ? row(sTile('skull', '#f87171'), esc(bo.name), bo.done ? T('Épreuve du mois réussie', 'Monthly trial won') : `${T('Épreuve du mois', 'Monthly trial')} · ${bo.left} ${T('j', 'd')}`, pc(bo.cur - bo.from * .85, bo.target - bo.from * .85), bo.done) : '';
  const miss = pen && !q.rest ? `<span class="gqmiss">${ic('alert', 14)} ${qfMsg()}</span>` : '';
  const gq = typeof gameQuest === 'function' ? gameQuest() : null, gr = gq ? row(sTile(gq.ic, '#fb923c'), esc(gq.text), `${T('Quête de jeu', 'Game quest')} · ${gFmt(gq.cur)} / ${gFmt(gq.goal)} · +${GQ_GOLD} ${T('Or', 'Gold')}`, pc(gq.cur, gq.goal), gq.done) : ''; /* 12.54.0 */
  const rows = [[qr, q.rest || q.done], [gr, gq && gq.done], [br, bo && bo.done]].filter(x => x[0]).sort((a, b) => (a[1] ? 1 : 0) - (b[1] ? 1 : 0)).map(x => x[0]).join(''); // ce qui reste à faire en haut, le fini en bas
  return `<div class="card sysw gwin gsum2 gcol gquest" data-act="go" data-v="gquests" role="button"><div class="ghd"><span class="sysh gsh">[ ${T('QUÊTES', 'QUESTS')} ]</span><small>${nd} / ${tot} ${T('accomplies', 'complete')}</small><span class="chev">${CHEV}</span></div>${rows}${miss}</div>`;
}
function gRaidSum() {
  if (raid11On()) { /* 5.2 : résumé du raid aux dés */
    const wk = wkKey(new Date()), bi = raBossIdx(wk), st = r11State(wk), mx = st ? st.mx : RaidDice.hpFor(r11Members()), hp = st ? st.hp : mx, en = r11Energy(wk), brk = RaidDice.broken(st);
    return `<div class="card sysw gwin gsum2 graidsum" data-act="go" data-v="graid" role="button"><div class="ghd"><span class="sysh gsh">[ ${T('RAID DE LA SEMAINE', 'RAID OF THE WEEK')} ]</span><span class="chev">${CHEV}</span></div><div class="gbrow"><span class="gboss"><img src="boss/rc${bi}.webp" alt=""></span><span class="gsx"><b class="gbn">${esc(T(...RAID_BOSS[bi]))}</b>${gBar(hp / mx * 100, 'linear-gradient(90deg,#ff5a5f,#ff9f1c)')}<small>${RaidDice.done(st) ? T('Vaincu', 'Defeated') : `${gFmt(hp)} ${T('PV', 'HP')} · ${T('énergie', 'energy')} ${en.stock}/${en.cap}${brk ? ' · ' + T('brisé', 'broken') : ''}`}</small></span></div></div>`;
  }
  if (!raidClientReady()) return '';
  const wk = wkKey(new Date()), context = raidContext(wk);
  if (!context) return '';
  const {state, goal} = raidBetaSnapshot(context);
  return `<div class="card sysw gwin gsum2 graidsum" data-act="go" data-v="graid" role="button"><div class="ghd"><span class="sysh gsh">[ ${T('RAID DE LA SEMAINE', 'RAID OF THE WEEK')} ]</span><span class="chev">${CHEV}</span></div><div class="gbrow"><span class="gboss"><img src="boss/rc${state.bossId}.webp" alt=""></span><span class="gsx"><b class="gbn">${esc(T(...RAID_BOSS[state.bossId]))}</b>${gBar(state.hp / goal * 100, 'linear-gradient(90deg,#ff5a5f,#ff9f1c)')}<small>${raidBetaTier(state.tier)} · ${gFmt(state.hp)} / ${gFmt(goal)} ${T('PV', 'HP')}</small></span></div></div>`;
}
/* 12.41.0 : la Guilde et le raid vivent dans le Monument du Village ; sous la carte, une seule carte pour y entrer */
function gMonSum() {
  const g = S.guild, wk = wkKey(new Date()); let line = '';
  try { if (raid11On()) { const st = r11State(wk), en = r11Energy(wk), mx = st ? st.mx : RaidDice.hpFor(r11Members()), hp = st ? st.hp : mx; line = RaidDice.done(st) ? T('Boss vaincu cette semaine', 'Boss defeated this week') : T(`Boss : ${Math.round(100 * hp / mx)} % · énergie ${en.stock}/${en.cap}`, `Boss: ${Math.round(100 * hp / mx)}% · energy ${en.stock}/${en.cap}`); } } catch (e) {}
  const un = g && typeof gcUnread === 'function' ? gcUnread() : 0;
  return `<div class="card sysw gwin gsum2 gmonsum" data-act="vl-open" data-id="monument" role="button"><div class="ghd"><span class="sysh gsh">[ ${T('MONUMENT DE GUILDE', 'GUILD MONUMENT')} ]</span><span class="chev">${CHEV}</span></div><div class="row" style="gap:12px;align-items:center">${sTile('castle', '#c6f135', 22)}<div style="min-width:0;flex:1"><b>${g ? esc(g.name || T('Ta guilde', 'Your guild')) : T('Pas encore de guilde', 'No guild yet')}</b><br><small class="muted">${esc(line || T('Raid, membres, chat et gestion de la guilde', 'Raid, members, chat and guild management'))}${un ? ' · ' + T(`${un} nouveau(x) message(s)`, `${un} new message(s)`) : ''}</small></div></div></div>`;
}
function gGuildSum() {
  const g = S.guild;
  if (!g) return `<div class="card sysw gwin gsum2 gguildsum" data-act="go" data-v="gguild" role="button"><div class="sysh gsh">[ ${T('MA GUILDE', 'MY GUILD')} ]</div><div class="row" style="gap:12px;align-items:center">${sTile('users', '#c6f135', 22)}<small class="muted" style="flex:1">${T('Crée ou rejoins une guilde avec tes amis : toute l\'XP des membres la fait monter de niveau et débloque des récompenses pour tous.', 'Create or join a guild with your friends: all members\' XP levels it up and unlocks rewards for everyone.')}</small><span class="chev">${CHEV}</span></div></div>`;
  const lv = g.lvl || 1, a = gldAt(lv), b = gldAt(lv + 1), mem = (g.mem || []).slice().sort((x, y) => y.wk - x.wk || y.c - x.c), i = mem.findIndex(m => m.uid === g.me), pct = ((g.xp || 0) - a) / Math.max(1, b - a) * 100;
  return `<div class="card sysw gwin gsum2 gguildsum" data-act="go" data-v="gguild" role="button"><div class="gldhead${g.bn ? bannerCls(g.bn) : ''}"><span class="gldcrest">${embSvg(g.emb || 'swords')}</span><div style="min-width:0;flex:1"><b class="gldname">${esc(g.name || '')}</b><small>${T('Niveau', 'Level')} ${lv} · ${mem.length || 1} / ${GLD_MAX} ${T(mem.length > 1 ? 'membres' : 'membre', mem.length > 1 ? 'members' : 'member')}</small></div><span class="chev">${CHEV}</span></div>
    ${gBar(pct)}<div class="row between small muted" style="margin-top:2px"><span>${T('XP de guilde', 'Guild XP')}</span>${i >= 0 && mem.length > 1 ? `<span>${T('Toi', 'You')} : <b class="gnum">${T(i + 1 + (i ? 'e' : 'er'), '#' + (i + 1))}</b> ${T('cette semaine', 'this week')}</span>` : ''}</div></div>`;
}
function gLeagueSum() {
  if (!S.settings.lbOn) return `<div class="card sysw gwin gsum2 glgsum" data-act="go" data-v="gleague" role="button"><div class="sysh gsh">[ ${T('LIGUES DE LA SEMAINE', 'WEEKLY LEAGUES')} ]</div><div class="row" style="gap:12px;align-items:center">${sTile('trophy', '#fb923c', 22)}<small class="muted" style="flex:1">${T('Affronte chaque semaine des aventuriers de ton niveau, même sans amis inscrits.', 'Face adventurers at your level every week, even without friends signed up.')}</small><span class="chev">${CHEV}</span></div></div>`;
  const L = lgS(); setTimeout(() => { lgRoll().then(() => lgJoin()).then(() => lgLoad(false)); }, 0);
  const left = Math.max(0, Math.ceil((wkRange(calendarWeekKey(new Date()))[1] - Date.now()) / 864e5)), lc = LG[L.t][2];
  let pos = '', sub = T('Chargement…', 'Loading…'), top = '';
  if (lgData && lgData.err) sub = lgData.err === 'login' ? T('Connecte-toi avec Google pour voir ta ligue', 'Sign in with Google to see your league') : T('Ligue indisponible pour l’instant', 'League unavailable right now');
  if (lgData && lgData.key === lgKey(calendarWeekKey(new Date()), L.t, lgG(L, calendarWeekKey(new Date()))) && !lgData.err) {
    const R = lgData.rows, i = R.findIndex(r => r.me), act = R.filter(r => r.x > 0).length, up = L.t < LG.length - 1 ? lgUp(act) : 0, dn = L.t > 0 ? lgDn(act) : 0;
    pos = i >= 0 ? T(i + 1 + (i ? 'e' : 'er'), '#' + (i + 1)) : '';
    sub = (i >= 0 ? `${T('sur', 'of')} ${R.length}` : `${R.length} ${T('aventuriers', 'adventurers')}`) + (i < 0 ? '' : up && i < up && act ? ` · <span style="color:var(--ok)">${T('zone de montée', 'promotion zone')}</span>` : dn && i >= act - dn ? ` · <span style="color:var(--warm)">${T('zone de descente', 'demotion zone')}</span>` : '');
    top = R.slice(0, 3).map((r, j) => `<span class="gtop${r.me ? ' me' : ''}"><i>${j + 1}</i>${esc(r.me ? T('Toi', 'You') : (r.n || '?'))}<em>${gFmt(r.x || 0)}</em></span>`).join('');
  }
  return `<div class="card gwin gsum2 glgsum" data-act="go" data-v="gleague" role="button" style="--lc:${lc};border:1.5px solid color-mix(in srgb,${lc} 60%,transparent);box-shadow:0 0 22px -10px ${lc}"><div class="ghd"><span class="sysh gsh" style="color:${lc}">[ ${T('LIGUES DE LA SEMAINE', 'WEEKLY LEAGUES')} ]</span><small>${left} ${T('j', 'd')}</small><span class="chev">${CHEV}</span></div>
    <div class="row" style="gap:14px;align-items:center"><span class="glgic"><i></i></span><span class="gsx"><b class="gbn" style="color:${lc}">${esc(T('Ligue ' + LG[L.t][0], LG[L.t][1] + ' League'))}</b><small>${pos ? `<b class="gpos">${pos}</b> ` : ''}${sub}</small></span></div>${top ? `<div class="gtops">${top}</div>` : ''}</div>`;
}
function gSeasonSum() {
  const m = monKey(new Date()), fr = FRS().list.length, left = Math.ceil((monEnd(m) - Date.now()) / 864e5);
  let body = `<small class="muted">${T('Ajoute des amis pour te mesurer à eux chaque mois.', 'Add friends to compete with them every month.')}</small>`, top = '';
  if (fr) { const rows = seasonRows(m).slice().sort((a, b) => b.xp - a.xp), i = rows.findIndex(r => r.me);
    if (rows.length > 1) { body = `<small><b class="gpos">${T(i + 1 + (i ? 'e' : 'er'), '#' + (i + 1))}</b> ${T('sur', 'of')} ${rows.length} · ${gFmt(rows[i].xp)} XP</small>`;
      top = rows.slice(0, 3).map((r, j) => `<span class="gtop${r.me ? ' me' : ''}"><i>${j + 1}</i>${esc(r.me ? T('Toi', 'You') : ((r.d && r.d.name) || '?'))}<em>${gFmt(r.xp)}</em></span>`).join(''); }
    else body = `<small class="muted">${T('La saison commence dès qu\'un ami a l\'appli à jour.', 'The season starts as soon as a friend has the app up to date.')}</small>`; }
  return `<div class="card sysw gwin gsum2 gseasum" data-act="go" data-v="gseason" role="button"><div class="ghd"><span class="sysh gsh">[ ${T('SAISON DE', 'SEASON OF')} ${esc(monName(m).toUpperCase())} ]</span><small>${left} ${T('j', 'd')}</small><span class="chev">${CHEV}</span></div>
    <div class="row" style="gap:14px;align-items:center">${sTile('crown', '#facc15', 24)}<span class="gsx"><b class="gbn">${T('Trophée de la saison', 'Season trophy')}</b>${body}</span></div>${top ? `<div class="gtops">${top}</div>` : ''}</div>`;
}
function gLinks(keys) {
  const fr = FRS().list.length, [aOk, aTot] = armoryCount(), sh = shadowArmy().length, me = medalsEarned();
  const bWon = new Set(Object.keys(S.bossLog || {}).map(mk => (+mk.slice(0, 4) * 12 + +mk.slice(5, 7) - 1) % BOSSES.length)).size;
  const R = {
    world: () => sBtn('go', T('Classement de la semaine', 'Weekly ranking'), {x: 'data-v="gleague"', ic: 'trophy', h: '#fb923c', sub: S.settings.lbOn ? T('Ta ligue cette semaine', 'Your league this week') : T('Affronte des gens de ton niveau', 'Face people at your level')}),
    friends: () => sBtn('go', T('Amis et défis', 'Friends & challenges'), {x: 'data-v="friends"', ic: 'users', h: '#c6f135', sub: fr ? `${fr} ${T(fr > 1 ? 'amis' : 'ami', fr > 1 ? 'friends' : 'friend')}` : T('Ajoute tes chums', 'Add your buddies')}),
    armory: () => sBtn('go', T('Armurerie', 'Armory'), {x: 'data-v="garmory"', ic: 'gem', h: '#a78bfa', sub: T('Titres, cadres, bannières, blasons, effets, thèmes', 'Titles, frames, banners, crests, effects, themes'), val: `${aOk} / ${aTot}`}),
    medals: () => sBtn('go', T('Médailles', 'Medals'), {x: 'data-v="medals"', ic: 'medal', h: '#facc15', val: `${Object.keys(me.got).length} / ${me.defs.length}`}),
    bestiary: () => sBtn('go', T('Bestiaire', 'Bestiary'), {x: 'data-v="bestiary"', ic: 'skull', h: '#f87171', val: `${bWon} / ${BOSSES.length}`}),
    shadows: () => sBtn('go', T('Arsenal', 'Arsenal'), {x: 'data-v="shadows"', ic: 'swords', h: '#fb923c', val: `${sh}`}),
    murank: () => sBtn('go', T('Rangs par muscle', 'Muscle ranks'), {x: 'data-v="murank"', ic: 'arm', h: '#4ade80', sub: T('Tes points forts et faibles', 'Your strong and weak points')})
  };
  return keys.map(k => R[k]()).join('');
}
function vGuild() {
  if (!GAME()) { setRoot('train'); return vTrain(); }
  if (!S.history.length) return `<div class="empty">${T('Ta première séance t\'inscrit à la Guilde : niveau, rang, quêtes et boss commencent ici.', 'Your first workout signs you up to the Guild: level, rank, quests and bosses start here.')}<br><button class="btn primary sm" data-tab="train" style="margin-top:12px">${T('Démarrer une séance', 'Start a workout')}</button></div>`;
  gPrep(); setTimeout(evAnnounce, 0); setTimeout(() => { gldSync(); revealCheck(); }, 500);
  const gt = ['raid', 'rank', 'coll'].includes(S.settings.gTab) ? S.settings.gTab : 'raid'; // l'ancien onglet « Aujourd'hui » est fusionné dans Raid
  const tabs = [['raid', T('Raid', 'Raid')], ['rank', T('Classement', 'Ranking')], ['coll', T('Collection', 'Collection')]];
  const bar = `<div class="seg gseg">${tabs.map(([k, l]) => `<button class="${gt === k ? 'on' : ''}" data-act="gtab" data-k="${k}">${l}</button>`).join('')}</div>`;
  const body = {
    raid: () => `${moonBanner()}${gHeroSum()}${rogueSum()}${gQuestSum()}`, /* 12.50.0 : Barnabé (étal du Village), Monument de guilde et compagnon (Refuge) vivent dans leurs lieux */
    rank: () => rkUnified(),
    coll: () => `<div class="gherocard">${heroCard()}</div><div class="small muted" style="margin:12px 2px 6px;font-weight:700;letter-spacing:.5px">${T('ÉQUIPEMENT', 'GEAR')}</div><div class="sgrp gl gcoll">${gLinks(['armory', 'shadows'])}</div><div class="small muted" style="margin:12px 2px 6px;font-weight:700;letter-spacing:.5px">${T('TROPHÉES', 'TROPHIES')}</div><div class="sgrp gl gcoll">${gLinks(['medals', 'bestiary'])}</div>`
  };
  return bar + `<div class="gtabbody">${body[gt]()}</div>`;
}
/* Pages de détail : les sections complètes, une à la fois */
function vGHero() { gPrep(); return statusCard(); }
function vGQuests() { useMark('dg'); gPrep(); return `${chestPendBtn()}<div class="card sysw gwin">${dgLine(true)}</div>${eventCard()}<div class="card sysw gwin" data-gid="today">${questCard('inner')}</div>${(() => { const gq = typeof gameQuest === 'function' ? gameQuest() : null; if (!gq) return ''; return `<div class="card sysw gwin" data-gid="gq"><div class="sysh">[ ${T('QUÊTE DE JEU DU JOUR', 'DAILY GAME QUEST')} ]</div><p style="margin:8px 0 4px"><b>${esc(gq.text)}</b></p><div class="small muted">${gq.done ? T('Accomplie', 'Complete') : `${gq.cur} / ${gq.goal}`} · +${GQ_GOLD} ${T('Or', 'Gold')} · ${T('2 éclats, 2 bois, 2 herbes', '2 shards, 2 wood, 2 herbs')}</div>${gq.done ? '' : `<button class="btn sm" style="margin-top:8px" data-act="${gq.id === 'raid' ? 'go' : 'rogue'}"${gq.id === 'raid' ? ' data-v="graid"' : ''}>${gq.id === 'raid' ? T('Aller au raid', 'Go to the raid') : T('Ouvrir le Donjon', 'Open the Dungeon')}</button>`}</div>`; })()}`; }
function vGRaid() { useMark('raid');
  gPrep(); setTimeout(() => { gldSync(); }, 500);
  const r = raidCard();
  return `<div class="card sysw gwin raid-screen">${r ? `<div class="raidbox">${r}</div>` : `<p class="small muted" style="margin:0 0 10px">${T('Ajoute des amis ou rejoins une guilde pour combattre des boss de raid ensemble.', 'Add friends or join a guild to fight raid bosses together.')}</p><button class="btn sm" data-act="go" data-v="friends">${T('Mes amis', 'My friends')}</button>`}</div>`;
}
function vGGuild() { gPrep(); setTimeout(() => { gldSync(); }, 500); return `<div class="card sysw gwin" data-gid="myguild">${gldBody()}</div>`; }
function vGLeague() { gPrep(); return lgCard(); }
function vGSeason() {
  gPrep();
  return FRS().list.length ? seasonCard() || `<div class="card"><p class="small muted" style="margin:0">${T('La saison commence dès qu\'un ami a l\'appli à jour.', 'The season starts as soon as a friend has the app up to date.')}</p></div>`
    : `<div class="card"><p class="small muted" style="margin:0 0 10px">${T('Ajoute des amis pour te mesurer à eux chaque mois.', 'Add friends to compete with them every month.')}</p><button class="btn sm" data-act="go" data-v="friends">${T('Mes amis', 'My friends')}</button></div>`;
}
function vGArmory() { gPrep(); return `<div class="card sysw gwin" data-gid="coll"><div class="armbody">${armoryBody()}</div></div>`; }
/* Bande compacte dans Entraînement : un coup d'œil, et on touche pour ouvrir la Guilde */
function guildStrip() {
  if (!GAME() || !S.history.length) return '';
  const q = dailyQuest(), dg = weekDungeon(), bo = monthBoss(), ev = evNow(), hu = hunter();
  const pc = (a, b) => Math.min(100, Math.round(a / Math.max(1, b) * 100));
  const chip = (ic, label, pct, done, g) => `<span class="qchip ${done ? 'ok' : ''}" data-gsec="${g}"><span class="qci">${ic}</span><span>${label}</span><i><b style="width:${done ? 100 : pct}%"></b></i></span>`;
  return `<div class="card sysw qcard qmin gstrip" data-tab="guild" role="button"><div class="gshead" data-gsec="status"><span class="sysh" style="margin:0">[ ${T('GUILDE', 'GUILD')} ]</span><span class="small muted gslv">${T('Niv.', 'Lv.')} ${hu.lvl} ›</span></div>
    <div class="qchips">${q.rest ? chip(qIc('moon'), T('Repos', 'Rest'), 100, true, 'q') : chip(q.ic, T('Quête', 'Quest'), pc(q.cur, q.goal), q.done, 'q')}${chip(chestSvg(2, 18), T(`Défi ${Math.min(dg.cur, dg.goal)}/${dg.goal}`, `Challenge ${Math.min(dg.cur, dg.goal)}/${dg.goal}`), pc(dg.cur, dg.goal), dg.done, 'd')}${bo ? chip(qIc('skull'), T('Épreuve', 'Trial'), pc(bo.cur - bo.from * .85, bo.target - bo.from * .85), bo.done, 'b') : ''}</div>
    ${ev ? `<div class="small" style="margin-top:8px;color:#f5c542">🎪 ${esc(T(ev.n[0], ev.n[1]))} ${T('en cours', 'live')}</div>` : questPenalty() && !q.rest ? `<div class="small" style="margin-top:8px;color:var(--warm)">⚠️ ${qfMsg()}</div>` : ''}</div>`;
}
function vFriends() {
  const fr = FRS(), feed = frFeed(), rec = frReceived();
  setTimeout(() => frLoad(), 50);
  const fNew = feed.find(x => !x.f.me); if (fNew && fNew.s.d > (fr.seen || '')) { fr.seen = fNew.s.d; setTimeout(saveLocal, 0); }
  const mig = frOn() && !fr.fb ? `<div class="card" style="border-color:var(--accent)"><b>🆕 ${T('Nouveau système d\'amis', 'New friends system')}</b><p class="small" style="margin:6px 0 10px">${T('Plus de fenêtre Google après tes séances, tes séances apparaissent chez tes amis en quelques secondes, et un code court qui ne change jamais. Tes amis qui ont la mise à jour te suivront tout seuls.', 'No more Google window after workouts, your workouts show up for friends within seconds, and a short code that never changes.')}</p><button class="btn primary block" data-act="fr-start">${T('Passer au nouveau système', 'Switch to the new system')}</button></div>` : '';
  const meCard = frOn() ? `${mig}${fr.pending || fr.err ? `<div class="card"><span class="muted small">${fr.pending ? T('⏳ Ta carte sera mise à jour à la prochaine séance', '⏳ Your card updates at your next workout') : ''}${fr.err ? '⚠️ ' + esc(fr.err) : ''}</span>${fr.pending ? `<br><button class="btn sm" style="margin-top:6px" data-act="fr-pub">↻ ${T('Mettre à jour maintenant', 'Update now')}</button>` : ''}</div>` : ''}`
    : `<div class="card" style="border-color:var(--accent)"><h3 style="margin:0 0 6px">👥 ${T('Partage tes séances avec tes amis', 'Share your workouts with friends')}</h3>
      <p class="small" style="margin:0 0 10px">${T('Tes amis voient tes séances et tes records, et peuvent réagir.', 'Friends see your workouts and records, and can react.')}${ib(T('Partage avec tes amis', 'Sharing with friends'), T('Tes amis voient tes séances, tes records et ta série 🔥, et peuvent réagir. Tu te connectes une seule fois avec Google, ensuite tout se met à jour tout seul. Jamais partagés : ton poids corporel et tes mensurations. Tes photos de progrès, seulement celles que tu choisis.', 'Friends see your workouts, records and 🔥 streak, and can react. You sign in with Google once, then everything updates on its own. Never shared: body weight and measurements. Progress photos: only the ones you choose.'))}</p>
      <button class="btn primary block" data-act="fr-start">${T('Activer avec Google', 'Turn on with Google')}</button></div>`;
  const meChip = frOn() ? `<button class="frchip" data-act="fr-who" data-c="me">${S.settings.avatar ? `<img class="frav sm" src="${S.settings.avatar}" alt="">` : `<span class="frav sm">${esc(((S.settings.name || 'M').trim() || 'M')[0].toUpperCase())}</span>`}<span>${T('Moi', 'Me')}<small>${frLv(frMe().d)} 🔥 ${streakWeeks()} ${T('sem.', 'wk')}</small></span></button>` : '';
  const friends = fr.list.length ? `<div class="frlist"><button class="frchip add" data-act="fr-add"><span class="frav sm">＋</span><span>${T('Ajouter', 'Add')}</span></button>${meChip}${fr.list.map(f => { const d = frData[f.c] && frData[f.c].d; return `<button class="frchip${frLive(f.c) ? ' live' : ''}" data-act="fr-who" data-c="${f.c}">${d && d.av ? `<img class="frav sm" src="${d.av}" alt="">` : `<span class="frav sm">${esc((f.n || '?')[0].toUpperCase())}</span>`}<span>${esc(f.n || '…')}${d ? `<small>${frLv(d)}${d.wk != null ? ` 🔥 ${d.wk} ${T('sem.', 'wk')}` : ''}</small>` : ''}${f.gone ? `<small>⚠️ ${T('partage arrêté', 'stopped')}</small>` : f.err ? `<small class="frold">⚠️ ${T('pas chargé', 'not loaded')}</small>` : d && d.up ? `<small class="${Date.now() - new Date(d.up) > 3 * 864e5 ? 'frold' : ''}">${T('à jour', 'updated')} ${frAgo(d.up)}</small>` : ''}</span></button>`; }).join('')}</div>`
    : fr.fb ? `<div class="card frfind"><b>👥 ${T('Trouve tes amis', 'Find your friends')}</b><p class="small muted" style="margin:4px 0 8px">${T('Tape le @pseudo ou le nom d\'un ami. Il reçoit une demande, et dès qu\'il accepte, vous voyez vos séances l\'un de l\'autre.', 'Type a friend\'s @username or name. They get a request, and once they accept, you see each other\'s workouts.')}</p>
      <div class="hin-wrap"><span>🔍</span><input id="frsq" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${T('@pseudo, nom ou code ami', '@username, name or friend code')}"></div><input id="frin" type="hidden"><div id="frsr" style="margin-top:10px"></div>
      <p class="small muted" style="margin:10px 0 6px">${T('Ton ami n\'a pas encore l\'appli? Envoie-lui ton profil :', 'Friend doesn\'t have the app yet? Send them your profile:')}</p><button class="btn block" data-act="fr-share">📤 ${T('Inviter un ami', 'Invite a friend')}${myH() ? ' (@' + esc(myH()) + ')' : ''}</button>${refLine()}</div>`
    : `<button class="btn primary block" data-act="fr-add" style="margin-bottom:12px">＋ ${T('Ajouter un ami', 'Add a friend')}</button>`;
  const recHtml = rec.length ? `<div class="card"><span class="muted small">❤️ ${T('Réactions à tes séances', 'Reactions to your workouts')}</span>${rec.map(x => `<div class="small" style="margin-top:6px">${x.e} <b>${esc(x.n)}</b> · ${esc(x.h.routineName || '')} <span class="muted">(${dateFr(x.h.date)})</span></div>`).join('')}</div>` : '';
  const feedL = fr.list.length ? feed : []; // sans ami, pas besoin de revoir toutes ses propres séances ici
  const dayLab = d => { const k = dkey(new Date(d)), t = dkey(new Date()), y = dkey(new Date(Date.now() - 864e5)); return k === t ? T('Aujourd\'hui', 'Today') : k === y ? T('Hier', 'Yesterday') : dateFr(d); };
  let lastDay = '';
  const feedHtml = feedL.length ? feedL.slice(0, frFeedN).map(x => { const k = dkey(new Date(x.s.d)), h = k !== lastDay ? `<div class="frday">${esc(dayLab(x.s.d))}</div>` : ''; lastDay = k; return h + frPost(x); }).join('') + (feedL.length > frFeedN ? `<button class="btn block" data-act="fr-feedmore" style="margin:4px 0 12px">${T(`Voir plus de séances (${feedL.length - frFeedN})`, `Show more workouts (${feedL.length - frFeedN})`)}</button>` : '') : fr.list.length ? `<p class="muted center" style="margin:30px 0">${T('Tes amis n\'ont pas encore de séance partagée.', 'Your friends have no shared workouts yet.')}</p>`
    : `<p class="muted center" style="margin:30px 16px">${T('Ajoute un ami avec son @pseudo pour voir ses séances ici.', 'Add a friend with their @username to see their workouts here.')}</p>`;
  setTimeout(socialCheck, 0);
  const cmRec = frCmReceived(), cmHtml = cmRec.length ? `<div class="card"><span class="muted small">💬 ${T('Commentaires reçus', 'Comments received')}</span>${cmRec.map(x => `<div class="small" style="margin-top:6px"><b>${esc(x.n)}</b> : ${esc(x.t)} <span class="muted">· ${x.d ? frAgo(x.d) : ''}</span></div>`).join('')}</div>` : '';
  const reqIn = (fr.reqIn || []).length ? `<div class="card" data-friend-requests><b>${ic('mail', 16)} ${T('Demandes d\'ami', 'Friend requests')}</b>${fr.reqIn.map(reqRow).join('')}</div>` : '';
  const hLine = fr.fb ? `<button class="hline" data-act="h-edit"><span>${myH() ? T('Mon pseudo', 'My username') + ' : <b>@' + esc(myH()) + '</b>' : '@ ' + T('Choisis ton pseudo', 'Pick your username')}</span><span class="muted">${myH() ? T('Changer', 'Change') : '›'}</span></button>` : '';
  const accepted = !reqIn && cur().friendRequests ? `<div class="card" data-friend-requests><b>${T('Demandes d’ami', 'Friend requests')}</b><div class="muted small">${T('Aucune demande en attente', 'No pending requests')}</div></div>` : '';
  const outgoing = fr.reqOut || [];
  const sent = outgoing.length ? `<details class="card"><summary><b>${T('Demandes envoyées', 'Sent requests')} (${outgoing.length})</b></summary>
    ${outgoing.map(r => `<div class="row between small" style="margin-top:8px"><span>${esc(r.name || '')} ${r.h ? `<span class="muted">@${esc(r.h)}</span>` : ''}</span><span class="muted">⏳ ${frAgo(r.t)}</span></div>`).join('')}</details>` : '';
  return `${meCard}${hLine}${reqIn || accepted}${sent}${friends}${liveCard()}${chCard()}${frRanking()}
    <div class="row between" style="margin:14px 0 8px"><b>${T('Fil des amis', 'Friends feed')}</b>${fr.list.length ? `<button class="btn sm ghost" data-act="fr-refresh">↻ ${T('Actualiser', 'Refresh')}</button>` : ''}</div>
    ${feedHtml}
    ${frOn() ? `<details class="card frpriv"><summary><b>${ic('lock', 16)} ${T('Ce que tes amis voient', 'What friends see')}</b></summary>
      <label class="row" style="gap:10px;margin:10px 0"><input type="checkbox" data-act="fr-now" ${fr.noW ? 'checked' : ''} style="width:auto"> ${T('Cacher les poids soulevés', 'Hide weights lifted')}</label>
      <p class="muted small" style="margin:0 0 6px">${T('Touche une séance pour la rendre privée :', 'Tap a workout to make it private:')}</p>
      <div class="mgrp">${S.history.slice(-8).reverse().map(x => { const hid = (fr.hide || []).includes(x.id); return `<button class="mitem privrow${hid ? ' off' : ''}" data-act="fr-hide" data-id="${x.id}" aria-pressed="${hid}"><span class="mil">${esc(x.routineName || '')} <span class="muted">· ${dateFr(x.date)}</span></span><span class="privst">${ic(hid ? 'lock' : 'eye', 15)} ${hid ? T('privée', 'private') : T('visible', 'visible')}</span></button>`; }).join('')}</div>
      ${BLK().length ? `<p class="muted small" style="margin:14px 0 6px">${T('Personnes bloquées', 'Blocked people')}</p>${BLK().map(x => `<div class="row between small" style="margin-top:6px"><span>${esc(x.n || '?')}</span><button class="btn sm" data-act="usr-unblk" data-u="${esc(x.u)}">${T('Débloquer', 'Unblock')}</button></div>`).join('')}` : ''}
      <button class="btn block frstop" data-act="fr-stop">${T('Arrêter le partage', 'Stop sharing')}</button></details>` : ''}`;
}
function frNewN() { const fr = S.settings.fr || {}; if (!(fr.list || []).length) return 0; const seen = fr.seen || ''; return frFeed().filter(x => !x.f.me && x.s.d > seen).length; }
function friendsCard() {
  const fr = S.settings.fr || {}, n = (fr.list || []).length;
  const feed = n ? frFeed().filter(x => !x.f.me) : [], seen = fr.seen || '', nNew = feed.filter(x => x.s.d > seen).length;
  return `<button class="card frcard" data-act="go" data-v="friends"><span class="frav">👥</span><span style="flex:1;text-align:left"><b>${T('Amis', 'Friends')}</b><br><span class="muted small">${n ? (feed[0] ? `${esc(feed[0].d.name)} : ${esc(feed[0].s.n)} · ${frAgo(feed[0].s.d)}` : T(`${n} ami${n > 1 ? 's' : ''}`, `${n} friend${n > 1 ? 's' : ''}`)) : T('Suis les entraînements de tes amis', 'Follow your friends\' workouts')}</span></span>${nNew ? `<span class="frbadge">${nNew}</span>` : ''}<span class="muted" style="font-size:22px">›</span></button>`;
}
async function checkFriendLink() {
  const gm = location.hash.match(/#guilde=([A-Za-z0-9]{6})\b/);
  if (gm) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} return gldLinkAsk(gm[1].toUpperCase()); }
  const m = location.hash.match(/#ami=([A-Za-z0-9_-]{20,}|[A-Za-z]{2,4}-\d{4}|@[A-Za-z0-9._]{3,20})/); if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  // Lien ouvert dans le navigateur (Messenger, Safari…) au lieu de l'appli installée : c'est une copie vide de l'appli.
  if (!isStandalone() && !S.history.length) return frLanding(m[1]);
  frLinkAsk(m[1]);
}
/* Lien d'invitation de guilde : on demande avant de rejoindre */
async function gldLinkAsk(code) {
  if (S.guild && S.guild.id === code) { setRoot('guild'); render(); toast(T('Tu es déjà dans cette guilde', 'You are already in this guild')); return; }
  let nm = ''; try { const u = await fbSignIn(false); if (u) { const d = await fbDb().collection('guilds').doc(code).get(); if (d.exists) nm = (d.data() || {}).name || ''; } } catch (e) {}
  modal(`<div style="text-align:center"><div style="color:var(--accent)">${ic('swords', 44)}</div><h2 style="margin:6px 0">${nm ? T(`Rejoindre « ${esc(nm)} »?`, `Join "${esc(nm)}"?`) : T('Rejoindre cette guilde?', 'Join this guild?')}</h2>
    <p class="small muted">${S.guild ? T(`Tu quitteras ta guilde actuelle (${esc(S.guild.name || '')}). Tu gardes tes récompenses.`, `You will leave your current guild (${esc(S.guild.name || '')}). You keep your rewards.`) : T('Tu fais équipe avec eux pour les raids et la guilde.', 'You team up with them for raids and the guild.')}</p></div>
    <button class="btn primary block" data-act="gldl-ok" data-c="${esc(code)}">${T('Rejoindre', 'Join')}</button><button class="btn block" data-act="close" style="margin-top:8px">${T('Annuler', 'Cancel')}</button>`, {id: 'gldlink'});
}
/* Un lien d'invitation n'envoie jamais une demande d'ami tout seul : on demande d'abord */
function frLinkAsk(code) {
  window._frPend = code;
  modal(`<div style="text-align:center"><div style="font-size:46px">👥</div><h2 style="margin:4px 0">${T('Envoyer une demande d\'ami?', 'Send a friend request?')}</h2></div>
    <p style="text-align:center">${T('Ce lien t\'invite à ajouter', 'This link invites you to add')} <b>${esc(code)}</b>.</p>
    <p class="small muted" style="text-align:center">${T('S\'il accepte, vous verrez les séances que vous partagez. Envoie la demande seulement si tu connais cette personne.', 'If they accept, you will see the workouts you both share. Only send the request if you know this person.')}</p>
    <button class="btn primary block" data-act="frl-here">${T('Envoyer la demande', 'Send request')}</button>
    <button class="btn block" data-act="close" style="margin-top:8px">${T('Annuler', 'Cancel')}</button>`, {id: 'frask'});
}
async function frLanding(code) {
  window._frPend = code;
  let name = ''; try { name = (await frFetch(code)).name; } catch (e) {}
  modal(`<div style="text-align:center"><div style="font-size:46px">👥</div><h2 style="margin:4px 0">${name ? T(`${esc(name)} veut t'ajouter en ami`, `${esc(name)} wants to be your friend`) : T('Invitation d\'un ami', 'Friend invitation')}</h2></div>
    <p class="small">${T('Ce lien s\'est ouvert dans ton <b>navigateur</b>, pas dans ton appli Runelift. Ici, c\'est une copie vide de l\'appli : tes séances n\'y sont pas.', 'This link opened in your <b>browser</b>, not in your Runelift app. This is an empty copy of the app: your workouts aren\'t here.')}</p>
    <div class="card" style="margin:10px 0"><b>${T('Si tu as déjà l\'appli :', 'If you already have the app:')}</b>
      <div class="small" style="margin-top:6px;line-height:1.7">1. ${T('Touche « Copier le code » ci-dessous', 'Tap “Copy code” below')}<br>2. ${T('Ouvre <b>Runelift</b> depuis ton écran d\'accueil', 'Open <b>Runelift</b> from your home screen')}<br>3. ${T('Profil → Amis → Ajouter → <b>Coller</b>', 'Profile → Friends → Add → <b>Paste</b>')}</div>
      <button class="btn primary block" data-act="frl-copy" style="margin-top:10px">📋 ${T('Copier le code', 'Copy code')}</button></div>
    <button class="btn block" data-act="frl-here">${T('Je n\'ai pas encore l\'appli : continuer ici', 'I don\'t have the app yet: continue here')}</button>`, {id: 'frland'});
}

