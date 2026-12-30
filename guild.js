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
    /* 12.131.0 : les 5 paliers agissent sur le raid aux dés (dmg dans r11After, nrg dans r11Energy, core et gem dans r11Loot, posture dans r11After) */
    {t: 1, fx: {dmg: .05}, n: ['+5 % de dégâts envoyés au boss du raid', '+5% damage dealt to the raid boss']},
    {t: 2, fx: {nrg: 1}, n: ['+1 énergie de raid stockable', '+1 storable raid energy']},
    {t: 3, fx: {core: 1}, n: ['+1 Cœur de raid quand le boss tombe', '+1 Raid core when the boss falls']},
    {t: 4, fx: {posture: .15}, n: ['La Posture du boss se remplit 15 % plus vite', 'Boss Posture fills 15% faster']},
    {t: 5, fx: {gem: 1}, n: ['Une Gemme Rare quand le boss tombe', 'A Rare Gem when the boss falls']}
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
const wkRange = wk => { const a = +new Date(wk + 'T00:00:00'); return [a, a + 7 * 864e5]; };
const WP_TYPE = {feu: ['Marteau', 'Hammer', 'wpf'], fou: ['Lance', 'Spear', 'wpl'], ter: ['Hache', 'Axe', 'wpt'], gla: ['Dagues', 'Daggers', 'wpg'], ven: ['Arc', 'Bow', 'wpv'], '': ['Épée', 'Sword', 'wpn']};
const wpType = w => { if (w && w.loot && w.item) { const W = RuneliftV2.WTYPE[w.item.t], k = RuneliftV2.atkOf(w.item); return [W.n[+w.item.s || 0][0], W.n[+w.item.s || 0][1], 'fltgvn'.includes(k) ? 'wp' + k : 'wpn']; } return WP_TYPE[(w && wpInfo(w).el) || ''] || WP_TYPE['']; }; /* Phase 3 : au raid, Bâton et Épée et bouclier frappent comme l'Épée */
const wpTypeName = w => { const t = wpType(w), el = (w && wpInfo(w).el) || ''; return T(t[0], t[1]) + (el && EL[el] ? ' ' + T('de ' + EL[el][0], 'of ' + EL[el][1]) : ''); };
const WP_ART = {feu: 1, fou: 1, ter: 1, gla: 1, ven: 1, neu: 1}; // images wp/<élément>.webp (neu : l'épée, sans élément)
function wpArt(w, sz = 48) { // l'image de l'arme : la case prend la couleur du rang, la lueur vient du niveau de forge
  if (w && w.loot && w.item && typeof Gear !== 'undefined') return Gear.art(w.item, sz); /* Phase 3 : arme de butin */
  const el = (w && wpInfo(w).el) || '', k = el || 'neu', l = w ? fgLv(w.name) : 0, g = l >= 10 ? 4 : l >= 7 ? 3 : l >= 4 ? 2 : l >= 1 ? 1 : 0, ec = el && EL[el] ? EL[el][2] : '#e5e7eb';
  return `<span class="wpico g${g}" style="--ec:${ec};--rc:${RKC[w && w.rk] || '#9aa3ad'};width:${sz}px;height:${sz}px">${WP_ART[k] ? `<img src="wp/${k}.webp" alt="" decoding="async" draggable="false">` : `<b class="wpnoimg">${esc((w && w.rk) || '')}</b>`}${g >= 3 ? '<i class="wpp"></i><i class="wpp b"></i>' : ''}<b class="wprk">${esc((w && w.rk) || '')}</b>${l ? `<b class="wplv">+${l}</b>` : ''}</span>`;
}
/* Éléments : chaque boss de raid a une faiblesse ; les séries des muscles de cet élément donnent +50 % d'énergie cette semaine */
const EL = {feu: ['Feu', 'Fire', '#f97316', 'jambes', 'legs'], fou: ['Foudre', 'Lightning', '#facc15', 'poussée (pecs, épaules, triceps)', 'push (chest, shoulders, triceps)'], ter: ['Terre', 'Earth', '#a3e635', 'tirage (dos, biceps)', 'pull (back, biceps)'], gla: ['Glace', 'Ice', '#38bdf8', 'abdos', 'abs'], ven: ['Vent', 'Wind', '#2dd4bf', 'cardio', 'cardio'], lum: ['Lumière', 'Light', '#fde68a', 'étirements', 'stretching']};
const COMP_EL = {panda: 'feu', sanglier: 'feu', rhino: 'ter', ours: 'ter', axolotl: 'gla', tortue: 'gla', renard: 'ven', panthere: 'ven', lion: 'fou', pegase: 'lum'};
function exEl(e) {
  if (isCardio(e)) return 'ven'; const L = libEntry(e.name), m = L && L.p ? L.p[0] : '';
  return ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'].includes(m) ? 'feu' : ['pectorals', 'delts', 'triceps', 'serratus anterior'].includes(m) ? 'fou' : ['lats', 'upper back', 'biceps', 'forearms', 'traps', 'levator scapulae', 'spine'].includes(m) ? 'ter' : ['abs', 'waist'].includes(m) ? 'gla' : '';
}
const raDmg = wk => { if (!raid11On()) return 0; const st = r11State(wk), me = S.guild && S.guild.id ? S.guild.me : 'me'; return st && st.p[me] ? +st.p[me].d || 0 : 0; }; /* 12.128.0 : ancien raid retiré */
function raPub(wk) { return {d: 0, b: [], g: {}, h: [], kl: 0, ds: []}; } /* 12.128.0 : l'ancien raid ne publie plus rien (le raid aux dés passe par raid11) */
/* Résumé du raid pour les rappels hors de l'appli (téléphone : tâche Android ; web : service worker) */
function raBrief() {
  try {
    if (!GAME()) return null;
    if (raid11On()) { /* 5.2 : rappel de fin de raid lu par sw.js, avec l'énergie du raid aux dés */
      const wk = wkKey(new Date()), st = r11State(wk), en = r11Energy(wk).stock, nm = RAID_BOSS[raBossIdx(wk)], me = S.guild && S.guild.id ? S.guild.me : 'me';
      return {wk, end: wkRange(wk)[1], en, can: en > 0 && !RaidDice.done(st) ? 1 : 0, mt: st && st.p[me] ? +st.p[me].t || 0 : 0, bn: T(nm[0], nm[1]).replace(/^./, c => c.toUpperCase())};
    }
    return null; /* 12.128.0 : ancien raid retiré */
  } catch (e) { return null; }
}
function raRm() { // les autres combattants du raid (guilde, sinon amis) : [uid, nom]
  const g = S.guild && (S.guild.mem || []).length ? S.guild : null;
  if (g) return (g.mem || []).filter(m => m.uid !== g.me).slice(0, 30).map(m => [sUid(m.uid), isBlk(m.uid) ? '' : String(m.n || '')]).filter(x => x[0]); /* bloqué : son attaque compte, son nom ne s'affiche pas */
  return (FRS().list || []).filter(f => fbIs(f.c)).slice(0, 30).map(f => [f.c.slice(3), String(f.n || '')]);
}
/* ---------- Phase 5.1 : raid aux 5 dés (règles pures : raid-dice.js) ----------
   Énergie : séances de la semaine (1 à 3 chacune), 6 en stock (+ Monument de guilde), assauts dépensés gardés dans S.r11.sp[semaine].
   Guilde : un document guilds/{gid}/raid11/{semaine}, lu à l'ouverture (60 s de cache) et écrit en une transaction par assaut.
   Sans guilde : le même raid, gardé sur le téléphone (S.r11.solo). */
const RAID11 = true;
const raid11On = () => RAID11 && typeof RaidDice === 'object' && GAME(); /* 12.128.0 : ancien raid retiré (plus d'interrupteur raidOld) */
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
function r11Energy(wk = wkKey(new Date())) { const mon = typeof gldMonFx === 'function' ? gldMonFx() : {nrg: 0}, hr = typeof heroRaid === 'function' ? heroRaid() : {nrg: 0}; return RaidDice.energy(r11Gains(wk), r11S().sp[wk] || [], RaidDice.STOCK + (mon.nrg || 0) + (hr.nrg || 0)); } /* 12.131.0 : + talents de classe et Endurance */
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
/* 12.157.0 : butin de la semaine passée. Le boss peut tomber après ta dernière visite du raid : le document d'avant est lu une seule fois la semaine suivante (gldSync), si tu étais parti en expédition */
async function r11Prev() {
  const R = r11S(), d = new Date(); d.setDate(d.getDate() - 7); const wk = wkKey(d), key = r11Key(wk);
  if (!S.guild || !S.guild.id || R.pv === key || R.loot[wk] || !(R.sp[wk] || []).length || (R.pend && R.pend.wk === wk)) return;
  const doc = await r11Doc(wk).get(), st = doc.exists ? r11From(doc.data()) : null; r11Cache.set(key, {st, at: Date.now()}); R.pv = key; r11Loot(wk); saveLocal();
}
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
    if (/permission/i.test(why)) toast(T('Assaut gardé : le serveur a refusé l’envoi. Réessaie dans une minute. Si ça continue, signale-le dans les Réglages.', 'Assault kept: the server refused it. Try again in a minute. If it keeps happening, report it in Settings.'));
    else toast(T('Assaut gardé : il sera envoyé à ta guilde dès que possible.', 'Assault kept: it will be sent to your guild as soon as possible.')); return false;
  }
}
/* Lance un assaut : dépense 1 énergie, ouvre l'écran de combat du Donjon pour 3 tours */
/* 12.55.0 : Expédition de raid. Deck de Runes (RaidDice.DECK_MAX), 4 vagues avec une récompense entre chacune, puis le boss (3 tours).
   L'énergie est prise au départ ; l'état entre deux vagues est gardé dans r11S().ex (run du moteur, sans carte). Guildes seulement. */
/* 12.102.0 : l'expédition se joue dans l'Arène (le nouveau Donjon) : 4 combats avec une Rune ou une face à gagner après chacun, puis le boss de raid. Runes du deck = Runes débloquées au Donjon. */
/* 12.194.0 : les Runes légendaires (t 'l') se gagnent pendant une descente, jamais dans le deck du raid */
/* 12.255.0 : l'expédition se joue dans le Puits des Runes. Deck = Runes de ton album du Puits (S.rf.al), sauf les légendaires. */
const r11Pool = () => { try { return ((S.rf && S.rf.al) || []).filter(id => RF.RUNES[id] && RF.RUNES[id].r !== 'l'); } catch (e) { return []; } };
const r11RName = id => { try { return RogueUI.runeName(id); } catch (e) { return id; } };
const R11_EL = {f: ['Feu', 'Fire'], g: ['Givre', 'Frost'], e: ['Foudre', 'Lightning'], o: ['Ombre', 'Shadow']};
const r11El = wk => { try { return RF.SK[raBossIdx(wk) % RF.SK.length]; } catch (e) { return 'f'; } };
function r11Deck() { const R = r11S(), P = r11Pool(); R.deck = (R.deck || []).filter(id => P.includes(id)).slice(0, RaidDice.DECK_MAX); return R.deck; }
const r11ExOn = () => { const R = r11S(); return !!(R.ex && R.ex.wk === wkKey(new Date())); };
const r11Weak = wk => { try { const w = RF.weakOf(r11El(wk)), n = k => T(...((RF.SUITS[k] && RF.SUITS[k].n) || R11_EL[k] || [k, k])); return [n(w), n(r11El(wk))]; } catch (e) { return ['', '']; } };   /* [élément auquel le boss est faible, son élément] */
function r11Go() {
  if (!S.guild || !S.guild.id) { toast(T('Le raid se joue en guilde : rejoins-en une ou crée la tienne.', 'The raid is played with a guild: join one or create your own.')); return; }
  const wk = wkKey(new Date()), en = r11Energy(wk), R = r11S();
  if (r11ExOn()) { r11Next(); return; }
  if (R.pend && !R.pend.live) { r11Submit(R.pend.wk, R.pend.dmg, R.pend.x); return; }
  if (en.stock < 1) { toast(T('Plus d’énergie : fais une séance pour en regagner.', 'No energy left: do a workout to get some back.')); return; }
  if (typeof RFUI !== 'object' || RFUI.raidOn()) return;
  r11DeckOpen();
}
/* r11DeckOpen (l'écran de départ) : src/js/raid/expedition.js */
function r11Start() {
  const wk = wkKey(new Date()), en = r11Energy(wk), R = r11S(); if (!S.guild || !S.guild.id || en.stock < 1 || r11ExOn() || typeof RFUI !== 'object' || RFUI.raidOn()) return;
  const n = (R.sp[wk] || []).length + 1;
  R.sp[wk] = [...(R.sp[wk] || []), Date.now()]; R.pend = {wk, dmg: 0, t: Date.now(), live: 1}; R.ex = {wk, n, t: Date.now(), ...(forceOn() ? {f: 1} : {})}; try { RFUI.raidDrop(); } catch (e) {} save(); closeAll();
  r11Next();
}
/* Ouvre (ou reprend) l'expédition dans l'Arène. Posture brisée et relais sont lus au départ de l'expédition. */
function r11Next() {
  const R = r11S(), X = R.ex; if (!X || typeof RFUI !== 'object' || RFUI.raidOn()) return;
  const me = S.guild && S.guild.id ? S.guild.me : 'me', bi = raBossIdx(X.wk), st = r11State(X.wk), now = Date.now();
  closeAll();
  RFUI.raidOpen({wk: X.wk, n: X.n, seed: RaidDice.seed(X.wk, me, X.n), name: T(...RAID_BOSS[bi]), art: `boss/rc${bi}.webp`, el: r11El(X.wk),
    relays: RaidDice.relays(st, now), broken: RaidDice.broken(st, now), deck: r11Deck(), mx: st ? st.mx : RaidDice.hpFor(r11Members()), onDone: (out, reached) => r11After(out, reached)});
}
/* Fin de l'expédition (appelé par l'Arène) : rend les dégâts comptés, puis les envoie à la guilde */
function r11After(out, reached) {
  const R = r11S(), X = R.ex; if (!X) return 0;
  const mon = typeof gldMonFx === 'function' ? gldMonFx() : {posture: 0}, hr = typeof heroRaid === 'function' ? heroRaid() : {dmg: 0, posture: 0}, fb = X.f || forceOn() ? FORCE_B : 0, rb = Math.min(.3, (mon.dmg || 0) + (hr.dmg || 0) + (RuneliftV2.fx(S).raidDmg || 0)) /* 12.131.0 : Monument de guilde + talents de classe */, dmg = reached ? Math.min(RaidDice.capFor(r11State(X.wk)), Math.round(RaidDice.total(out) * (1 + fb + rb))) : 0, left = reached ? (out.left || []).filter(k => RaidDice.RELAYS.includes(k)) : [], x = {gain: reached ? RaidDice.postureGain(dmg, left.length, (mon.posture || 0) + (hr.posture || 0)) : 0, left};
  delete R.ex; R.pend = {wk: X.wk, dmg, x, t: Date.now()}; save();
  r11Submit(X.wk, dmg, x).then(() => { RC = {}; if (cur().v === 'graid') render(); });
  notice(reached ? T(`Expédition terminée : ${gFmt(dmg)} dégâts au boss${fb || rb ? ` (bonus +${Math.round((fb + rb) * 100)} %)` : ''}`, `Expedition complete: ${gFmt(dmg)} damage to the boss${fb || rb ? ` (bonus +${Math.round((fb + rb) * 100)}%)` : ''}`) : T('Ton expédition s’arrête avant le boss. Aucun dégât cette fois.', 'Your expedition ends before the boss. No damage this time.'));
  return dmg;
}
/* Reprise : un assaut pas encore envoyé part ; une expédition en cours attend qu'on la reprenne. Si elle n'est plus sur cet appareil (autre téléphone, données effacées), elle est close sans dégâts. */
function r11Resume() {
  try { const R = r11S(); if (typeof RFUI === 'object' && RFUI.raidOn()) return;
    if (R.ex && (R.ex.wk !== wkKey(new Date()) || (typeof RFUI === 'object' && RFUI.raidKept() !== R.ex.wk + '|' + R.ex.n && Date.now() - (R.ex.t || 0) > 5000))) { const wk = R.ex.wk; delete R.ex; R.pend = {wk, dmg: 0, x: {gain: 0, left: []}, t: 0}; }
    if (R.ex || !R.pend) return;
    if (R.pend.live) Object.assign(R.pend, {live: 0, t: 0});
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
  notice(T(`Boss de raid vaincu! Ta part : ${part} %. +${gold} Or, +${cores} Cœur${cores > 1 ? 's' : ''} de raid, +1 Pierre d’âme${gear && gear.it ? ', ' + Gear.name(gear.it) : ''}.`, `Raid boss defeated! Your share: ${part}%. +${gold} Gold, +${cores} Raid core${cores > 1 ? 's' : ''}, +1 Soul stone${gear && gear.it ? ', ' + Gear.name(gear.it) : ''}.`) + (typeof titleOf === 'function' ? ' ' + T(`Titre débloqué : ${titleOf('rl' + bi)}`, `Title unlocked: ${titleOf('rl' + bi)}`) + (mvp ? ' · ' + titleOf('rmvp0') : '') : ''));
}
function raid11Card() {
  r11Resume(); setTimeout(() => { r11Load(); r11Prev().catch(() => {}); }, 300);
  if (!S.guild || !S.guild.id) return `<div class="r11"><p class="small" style="margin:0 0 10px">${T('Le raid se joue en guilde : rejoins une guilde ou crée la tienne pour partir en expédition contre le boss de la semaine.', 'The raid is played with a guild: join a guild or create your own to set out on expeditions against the weekly boss.')}</p><button class="btn sm primary" data-act="go" data-v="gguild">${T('Trouver une guilde', 'Find a guild')}</button></div>`; /* 12.137.0 : sans guilde */
  const wk = wkKey(new Date()), bi = raBossIdx(wk), st = r11State(wk), en = r11Energy(wk), mx = st ? st.mx : RaidDice.hpFor(r11Members()), hp = st ? st.hp : mx, pct = Math.round(100 * hp / mx), me = S.guild && S.guild.id ? S.guild.me : 'me', R = r11S();
  const rows = RaidDice.rows(st).map((x, k) => `<div class="r11row${x.uid === me ? ' me' : ''}"><span>${k + 1}</span><b>${esc(x.uid !== me && isBlk(x.uid) ? T('Membre masqué', 'Hidden member') : x.n)}</b><small>${x.a} ${T(x.a > 1 ? 'assauts' : 'assaut', x.a > 1 ? 'assaults' : 'assault')}</small><em>${gFmt(x.d)}</em></div>`).join('');
  const dots = Array.from({length: en.cap}, (_, k) => `<i class="${k < en.stock ? 'on' : ''}"></i>`).join('');
  const done = RaidDice.done(st), now = Date.now(), brk = RaidDice.broken(st, now), po = st ? st.po || 0 : 0, hh = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
  const RL = {poi: [T('Poison', 'Poison'), '#22c55e'], ble: [T('Saignement', 'Bleed'), '#ef4444'], mar: [T('Marque', 'Mark'), '#a855f7']};
  const relays = RaidDice.relays(st, now).map(k => { const r = st.rl[k], who = st.p[r.u] ? (r.u !== me && isBlk(r.u) ? T('un membre', 'a member') : st.p[r.u].n) : '?'; return `<span class="r11rl" style="--c:${RL[k][1]}"><b>${RL[k][0]}</b> ${T('de', 'from')} ${esc(who)} · ${hh(+r.t + RaidDice.RELAY_MS - now)}</span>`; }).join('');
  const posture = done ? '' : `<div class="r11po${brk ? ' brk' : ''}"><div class="r11pol"><span>${brk ? T('Boss brisé : dégâts × 1,5', 'Boss broken: damage × 1.5') : T('Posture du boss', 'Boss posture')}</span><b>${brk ? hh(RaidDice.brokenLeft(st, now)) : po + ' / 100'}</b></div><div class="r11pob"><i style="width:${brk ? 100 : po}%"></i></div></div>
    ${relays ? `<div class="r11rls">${relays}</div>` : ''}`;
  return `<div class="r11"><div class="r11boss"><img src="boss/rc${bi}.webp" alt=""><div><small>${S.guild && S.guild.id ? T('Raid de guilde', 'Guild raid') : T('Raid seul', 'Solo raid')} · ${T('jusqu’à dimanche soir', 'until Sunday night')}</small><b>${esc(T(...RAID_BOSS[bi]))}</b></div></div>
    <div class="r11hp"><i style="width:${pct}%"></i><span>${gFmt(hp)} / ${gFmt(mx)} ${T('PV', 'HP')}</span></div>
    ${posture}${done && r11ExOn() ? `<button class="btn primary block" data-act="r11-go">${ic('swords', 16)} ${T('Finir l’expédition', 'Finish the expedition')}</button>` : ''}${done ? `<p class="r11done">${T('Boss vaincu! Le butin est donné à chaque participant. Nouveau boss lundi.', 'Boss defeated! Every participant gets the loot. New boss on Monday.')}</p>` : `
    <div class="r11en"><span>${T('Énergie', 'Energy')}</span><span class="r11dots">${dots}</span><b>${en.stock}/${en.cap}</b></div>
    <button class="btn primary block" data-act="r11-go" ${en.stock > 0 || R.pend || r11ExOn() ? '' : 'disabled'}>${ic('swords', 16)} ${r11ExOn() ? T('Reprendre l’expédition', 'Resume the expedition') : R.pend && !R.pend.live ? T('Envoyer l’assaut en attente', 'Send the pending assault') : T('Partir en expédition · 1 énergie', 'Set out on an expedition · 1 energy')}</button>
    ${r11Steps(-1, wk)}
    <details class="r11more"><summary>${T('Comment gagner de l’énergie', 'How to earn energy')}</summary><p>${T('1 par séance de 3 séries, 2 à 12 séries ou 30 min, 3 avec un record. En cardio, 1 dès 20 min, 2 dès 45 min. Tu peux en garder 6 au plus, et tout repart à zéro le lundi.', '1 per workout of 3 sets, 2 at 12 sets or 30 min, 3 with a record. For cardio, 1 from 20 min, 2 from 45 min. You can hold 6 at most, and everything resets on Monday.')}</p></details>
    <details class="r11more"><summary>${T('Posture et relais : aider la guilde', 'Posture and relays: helping the guild')}</summary><p>${T('Chaque expédition remplit la Posture du boss ; à 100, il est brisé 6 h pour toute la guilde. Finir avec le boss qui brûle encore, ou tenir jusqu’au bout sans tomber, laisse un relais 6 h aux suivants : le boss brûle déjà, ou une Frappe de plus.', 'Each expedition fills the boss’s posture; at 100, it is broken for 6 h for the whole guild. Ending with the boss still burning, or lasting to the end without falling, leaves a relay for the next 6 h: the boss already burns, or one more Strike.')}</p></details>`}
    <h4 style="margin:12px 0 6px">${T('Dégâts de la semaine', 'This week’s damage')}</h4>${rows || `<p class="small muted" style="margin:0">${T('Personne n’a encore attaqué. Lance le premier assaut!', 'Nobody has attacked yet. Launch the first assault!')}</p>`}
    ${S.guild && S.guild.id ? `<button class="btn sm ghost block" style="margin-top:8px" data-act="r11-sync">${ic('refresh', 14)} ${T('Actualiser', 'Refresh')}</button>` : ''}</div>`;
}
/* 5.2 : les consommables tactiques de l'ancien raid (Huile, Philtre de brèche, Cor) disparaissent ; ceux du sac sont remboursés en Or une fois */
const raidTacGone = () => typeof raid11On === 'function' && raid11On();
function raidTacRefund() {
  if (!raidTacGone() || typeof RaidFamiliars !== 'object') return; const R = r11S(); if (R.tac) return;
  let gold = 0; for (const [id, item] of Object.entries(RaidFamiliars.items)) { const n = +((S.inv || {})[id]) || 0; if (n > 0) { gold += n * (+item.price || 50); S.inv[id] = 0; } }
  R.tac = 1; if (gold) { goldAdd('r52tac', gold); notice(T(`Les consommables de l’ancien raid sont retirés : +${gold} Or remboursés.`, `The old raid consumables are retired: +${gold} Gold refunded.`)); } save();
}
/* 12.255.0 : les règles du raid (le bouton « Règles » ne faisait plus rien depuis le retrait de l'ancien raid) */
function r11RulesOpen() {
  const li = (fr, en) => `<li>${T(fr, en)}</li>`;
  modal(`<div class="row between"><h2 style="margin:0">${T('Règles du raid', 'Raid rules')}</h2><button class="btn sm" data-act="close">${ic('x', 16)}</button></div>
    <ol class="small" style="margin:10px 0 0;padding-inline-start:20px;line-height:1.5">
    ${li('Chaque semaine, ta guilde affronte un boss. Sa vie est commune à tous les membres.', 'Every week your guild faces a boss. Its health is shared by all members.')}
    ${li('Tes séances donnent de l’énergie. Une expédition coûte 1 énergie.', 'Your workouts give energy. An expedition costs 1 energy.')}
    ${li('Une expédition se joue dans le Puits des Runes : deux combats avec une boutique après chacun, puis le boss.', 'An expedition is played in the Rune Well: two fights with a shop after each one, then the boss.')}
    ${li('Tu pars avec les Runes de ton deck, choisies dans ton album du Puits.', 'You set out with the Runes of your deck, picked from your Well album.')}
    ${li('Seuls les dégâts faits au boss comptent. Plus tu frappes fort, plus la guilde avance ; vider sa barre donne le maximum.', 'Only damage dealt to the boss counts. The harder you hit, the further the guild gets; emptying its bar gives the maximum.')}
    ${li('Si tu tombes avant le boss, l’énergie est perdue et aucun dégât ne compte.', 'If you fall before the boss, the energy is lost and no damage counts.')}
    ${li('Chaque expédition remplit la Posture du boss. À 100, il est brisé 6 h : les dégâts de toute la guilde comptent 1,5 fois.', 'Each expedition fills the boss’s Posture. At 100 it is broken for 6 h: the whole guild’s damage counts 1.5 times.')}
    ${li('Relais : finir avec le boss qui brûle encore, ou tenir jusqu’au bout sans tomber, aide le membre suivant pendant 6 h.', 'Relays: ending with the boss still burning, or lasting to the end without falling, helps the next member for 6 h.')}
    ${li('Quand le boss tombe, chaque membre qui lui a fait des dégâts reçoit le butin.', 'When the boss falls, every member who damaged it gets the loot.')}
    </ol>`);
}
function r11Act(a, b) {
  if (a === 'r11-rules') { r11RulesOpen(); return; }
  if (a === 'r11-go') r11Go(); else if (a === 'r11-sync') r11Load(true); else if (a === 'r11-start') r11Start();
  else r11DeckAct(a, b);
}


/* ----- Vraies guildes entre amis (Firebase) ----- */
const GLD_MAX = 12, gldScale = n => n > 6 ? Math.pow(6 / n, .35) : 1, // 12 membres au maximum ; au-delà de 6, chaque membre en plus rapporte moins d'XP de guilde (les petites guildes peuvent suivre)
   GLD_CREST = ['swords', 'tower', 'aven', 'phoenix', 'bolt', 'crown', 'gate', 'eye', 'skull', 'cup', 'gsh'];
const GLD_REW = [['theme', 'heraut', 4], ['banner', 'gwar', 8]];
const gldLvl = xp => Math.max(1, Math.floor((1 + Math.sqrt(1 + 4 * Math.max(0, xp) / 1250)) / 2));
const gldAt = n => 1250 * n * (n - 1);
function weekXp() {
  const ws = +weekStart(new Date()), we = ws + 7 * 864e5, pc = prCounts(), hs = S.history.filter(h => { const t = +new Date(h.date); return t >= ws && t < we; });
  let xp = hs.length * 100 + hs.reduce((t, h) => t + h.exercises.reduce((u, e) => u + work(e.sets).length, 0), 0) * 5 + hs.reduce((t, h) => t + (pc.get(h.id) || 0), 0) * 40;
  xp += (S.xpb || []).filter(x => { const t = +new Date(x.d); return t >= ws && t < we && xpRk(x); }).reduce((a, x) => a + (+x.xp || 0), 0);
  return Math.max(0, Math.round(xp));
}
/* Audit du 2026-12-25 : le code d'invitation (= identifiant de la fiche) ne sort plus jamais de la guilde. Le classement publie « pid », un identifiant
   public tiré à part, sans lien avec le code. Tirages avec le générateur sûr du navigateur (32 signes : aucun biais). */
const gldRand = (A, n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => A[b % A.length]).join('');
const gldCode = () => gldRand('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);
const gldPid = () => gldRand('abcdefghijklmnopqrstuvwxyz234567', 9);
const gldPidOk = v => typeof v === 'string' && /^[a-z2-7]{9}$/.test(v) ? v : '';
let gldBusy = 0, gldT = 0;
function gldMemOf(docs, ban, wkk) { return docs.map(x => { const m = x.data() || {}; return {uid: x.id, n: String(m.n || '?').slice(0, 24), l: +m.l || 1, r: RKC[m.r] ? m.r : 'E', f: String(m.f || '').slice(0, 20), c: Math.max(0, (+m.xp || 0) - (+m.x0 || 0)), wk: m.wkk === wkk ? Math.max(0, +m.wk || 0) : 0, rp: Math.max(0, +m.rp || 0), rk: String(m.rk || '').slice(0, 10), qp: Math.max(0, +m.qp || 0), qk: String(m.qk || '').slice(0, 10), cl: PCL[m.cl] ? m.cl : '', lk: m.lk === 'f' ? 'f' : 'm', cv: Math.max(0, Math.min(PCL_LV.length - 1, +m.cv || 0)), ra: m.ra && typeof m.ra === 'object' ? {wk: String(m.ra.wk || '').slice(0, 10), d: Math.max(0, +m.ra.d || 0), b: [], g: {}, h: [], kl: Math.max(0, +m.ra.kl || 0), ds: []} : null, /* l'ancien raid ne publie plus rien (raPub) : on ne garde que la forme */ dj: m.dj && typeof m.dj === 'object' ? {d: String(m.dj.d || '').slice(0, 10), f: Math.max(0, Math.min(200, +m.dj.f || 0)), h: Math.max(0, +m.dj.h || 0), w: m.dj.w ? 1 : 0} : null, cm: gcRecent(m.cm), cr: gcRecent(m.cr, true), mo: GuildRules.monLv(m), t: typeof m.t === 'string' ? m.t.slice(0, 30) : ''}; }).filter(m => !ban.includes(m.uid)); }
/* Phase 5.0 : bonus du Monument de la guilde (moyenne des membres) ; null hors guilde ou hors mode Aventure */
function gldMonFx() { try { const g = S.guild; if (!g || !GAME() || !(g.mem || []).length) return GuildRules.monFx([]); return GuildRules.monFx(g.mem); } catch (e) { return GuildRules.monFx([]); } }
const gldRole = uid => GuildRules.roleOf(S.guild, uid || (S.guild && S.guild.me));
/* Guilde en direct : quand un membre attaque le boss ou gagne de l'XP, tous les autres le voient tout de suite (seulement pendant que l'onglet Guilde est ouvert) */
let gldSub = null, gldSubId = '', gldSubAt = 0;
var gldSeen = 0; /* 9.199 : quota Firebase, voir gldWatch */
function gldWatch() {
  try {
    if (S.guild && (inGuild() || cur().v === 'gchat')) gldSeen = Date.now();
    const on = S.guild && (Date.now() - gldSeen < 600000) && document.visibilityState === 'visible' && typeof firebase !== 'undefined' && firebase.apps.length && firebase.auth().currentUser;
    if (!on || gldSubId !== (S.guild && S.guild.id)) { if (gldSub) { gldSub(); gldSub = null; gldSubId = ''; gldSubAt = 0; } }
    if (!on || gldSub) return;
    gldSubId = S.guild.id;
    gldSub = fbDb().collection('guilds').doc(S.guild.id).collection('m').limit(GLD_MAX + 5).onSnapshot(qs => {
      const g = S.guild; if (!g || g.id !== gldSubId) return;
      const wkk = dkey(weekStart(new Date())); g.mem = gldMemOf(qs.docs, g.ban || [], wkk); gldSubAt = Date.now();
      g.xpRaw = g.mem.reduce((a, m) => a + m.c, 0); g.xp = Math.round(g.xpRaw * gldScale(g.mem.length)); g.lvl = gldLvl(g.xp); g.t = Date.now();
      saveLocal(); RC = {}; DV++; if (cur().v === 'gchat') { gcRefresh(); return; } if (inGuild() && !modals.length) { if (document.querySelector('#app .raidbox') || ['guild', 'village'].includes(cur().v)) render(); }
    }, () => { gldSub = null; gldSubId = ''; gldSubAt = 0; });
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
    /* Identifiant public (classement) : les guildes d'avant n'en ont pas, leur Chef le crée à sa prochaine synchro */
    g.pid = gldPidOk(d.pid);
    if (!g.pid && d.owner === u.uid) { const p = gldPid(); try { await ref.update({pid: p}); g.pid = p; } catch (e) {} }
    const hu = hunter(), wkk = dkey(weekStart(new Date()));
    const now = new Date(), rk = wkKey(now), calendar = calendarWeekKey(now);
    const qk = rk === calendar ? prevWk(calendar) : calendar;
    const mdoc = {n: myNm().slice(0, 24), l: hu.lvl, r: hu.rk, f: myFrame(), x0: +g.x0 || 0, xp: hu.raw, wk: weekXp(), wkk, rp: raDmg(rk), rk, qp: raDmg(qk), qk, t: new Date().toISOString(), ts: fsNow()}, mref = ref.collection('m').doc(u.uid);
    try { r11Prev().catch(() => {}); } catch (e) {}
    const mcl = clsCur() && !window.gldNoCl ? {cl: clsCur(), lk: pclLook(), cv: pclMast(clsCur()).lv} : {}, mra = raPub(rk);
    /* Audit du 2026-12-25 (P3) : chaque écriture de ma fiche coûte une lecture à chaque membre qui écoute. On ne la réécrit donc que si elle a changé,
       et au moins toutes les 6 heures : la passation du Chef (heirEdit, firestore.rules) se fie à la date de la fiche. */
    const sig = JSON.stringify([mdoc.n, mdoc.l, mdoc.r, mdoc.f, mdoc.x0, mdoc.xp, mdoc.wk, mdoc.wkk, mdoc.rp, mdoc.rk, mdoc.qp, mdoc.qk, mcl, mra]);
    const put = async () => {
      if (mra && !window.gldNoRa) { try { await fsSetTs(mref, {...mdoc, ...mcl, ra: {...mra, wk: rk}}, true); } catch (e) { window.gldNoRa = 1; } }
      if (!mra || window.gldNoRa) {
        if (mcl.cl) {
          try { await fsSetTs(mref, {...mdoc, ...mcl}, true); }
          catch (e) { window.gldNoCl = 1; await fsSetTs(mref, mdoc, true); }
        } else await fsSetTs(mref, mdoc, true);
      }
      g.sigSent = sig; g.sigAt = Date.now(); g.sigId = u.uid;
    };
    const quiet = sig === g.sigSent && g.sigId === u.uid && Date.now() - (+g.sigAt || 0) < 6 * 3600e3;
    if (!quiet) await put();
    /* Défi du jour du Donjon : un petit champ à part, envoyé seulement quand il change. Si les règles ne le connaissent pas encore, on n'insiste pas. */
    try { const dj = !window.gldNoDj && typeof RogueUI === 'object' && RogueUI.dailyPub ? RogueUI.dailyPub() : null, sig = dj ? JSON.stringify(dj) : '';
      if (dj && g.djSent !== sig) { try { await mref.set({dj}, {mergeFields: ['dj']}); g.djSent = sig; } catch (e) { window.gldNoDj = 1; } } } catch (e) {}
    /* Phase 5.0 : niveau de Monument publié dans la fiche (seulement quand il change ; ignoré tant que les règles ne le connaissent pas) */
    try { const mo = typeof RuneliftV2 === 'object' ? RuneliftV2.lvOf(S, 'monument') : 0;
      if (!window.gldNoMo && g.moSent !== mo) { try { await mref.set({mo}, {mergeFields: ['mo']}); g.moSent = mo; } catch (e) { window.gldNoMo = 1; } } } catch (e) {}
    /* Les fiches des membres : celles que l'écoute en direct vient de donner (aucune lecture), sinon on les lit */
    const fresh = gldSub && gldSubId === g.id && Date.now() - gldSubAt < 600000 && Array.isArray(g.mem) && g.mem.some(m => m.uid === u.uid);
    const ms = fresh ? null : await ref.collection('m').limit(GLD_MAX + 5).get();
    g.name = String(d.name || g.name || '').slice(0, 30); g.emb = embKey(d.emb) || 'swords'; g.bn = d.bn || ''; g.owner = d.owner; g.me = u.uid;
    g.mem = ms ? gldMemOf(ms.docs, d.ban || [], wkk) : g.mem.filter(m => !(d.ban || []).includes(m.uid)); g.ban = d.ban || [];
    if (quiet && ms && !g.mem.some(m => m.uid === u.uid)) { await put(); g.t = 0; } /* ma fiche n'est plus là (effacée ailleurs) : on la remet, la liste se complétera à la prochaine synchro */
    g.of = Array.isArray(d.of) ? d.of.slice(0, GuildRules.OF_MAX) : []; g.op = d.op !== false; g.acc = Array.isArray(d.acc) ? d.acc.slice(0, GuildRules.ACC_MAX) : []; g.pin = d.pin && typeof d.pin === 'object' ? {x: GuildRules.pinOf(d.pin.x), t: String(d.pin.t || ''), by: String(d.pin.by || '').slice(0, 24)} : null;
    /* Chef absent 14 jours : n'importe quel membre fait la passation (les règles vérifient l'absence) */
    try { const heir = GuildRules.heirOf(g, g.mem); if (heir && !window.gldNoHeir) { await ref.update({owner: heir, of: g.of.filter(x => x !== heir)}); g.owner = heir; g.of = g.of.filter(x => x !== heir); notice(T('Le chef de ta guilde était absent depuis 14 jours : un nouveau chef a pris le relais.', 'Your guild leader had been away for 14 days: a new leader took over.')); } } catch (e) { window.gldNoHeir = 1; }
    /* Demandes pour rejoindre (guilde sur demande) : lues seulement par le Chef et les Officiers, à la synchro */
    try { if (GuildRules.isStaff(g, u.uid) && !g.op && !window.gldNoReq) { const rq = await ref.collection('req').limit(20).get(); g.req = rq.docs.map(x => ({uid: x.id, n: String((x.data() || {}).n || '?').slice(0, 24)})); } else g.req = []; } catch (e) { window.gldNoReq = 1; g.req = []; }
    g.xpRaw = g.mem.reduce((a, m) => a + m.c, 0); g.xp = Math.round(g.xpRaw * gldScale(g.mem.length)); g.lvl = gldLvl(g.xp); S.gpeak = Math.max(+S.gpeak || 0, g.lvl); g.t = Date.now(); g.err = '';
    save(); RC = {}; DV++; try { glbTick(); glbReward(); } catch (e) {} if (cur().v === 'gchat') gcRefresh(); else if (inGuild() && !modals.length) render(); raNotif(); gldOpAsk();
  } catch (e) { fbErr(e, 'gldSync'); if (S.guild) { S.guild.err = String(e && e.message || e).slice(0, 140); saveLocal(); } } finally { gldBusy = 0; }
}
async function gldCreate(name) {
  if (mdrBan()) { toast(T('Tes fonctions en ligne sont retirées', 'Your online features are removed')); return; }
  name = String(name || '').trim().slice(0, 30); if (name.length < 2) throw new Error(T('Donne un nom à ta guilde (2 lettres minimum).', 'Give your guild a name (at least 2 letters).'));
  const u = await fbSignIn(true); if (!u) throw new Error(T('Connexion Google requise.', 'Google sign-in required.'));
  for (let i = 0; i < 6; i++) {
    const id = gldCode(), ref = fbDb().collection('guilds').doc(id), ex = await ref.get(); if (ex.exists) continue;
    const pid = gldPid();
    /* Audit du 2026-12-25 (L4) et décision du propriétaire : une nouvelle guilde est « sur demande » (op: false). Le Chef ou un Officier accepte chaque arrivée ;
       un ami qu'ils invitent eux-mêmes est accepté d'avance (gldPreAccept). Le Chef peut l'ouvrir dans les réglages de la guilde. */
    await ref.set({name, emb: 'swords', bn: 'system', owner: u.uid, on: myNm().slice(0, 24), c: new Date().toISOString(), ban: [], pid, op: false}); S.settings.gOpAsk = 1;
    S.guild = {id, pid, name, emb: 'swords', bn: 'system', owner: u.uid, me: u.uid, x0: hunter().raw, xp: 0, lvl: 1, mem: []}; S.gpeak = Math.max(+S.gpeak || 0, 1); save();
    await gldSync(true); return;
  }
  throw new Error(T('Réessaie dans un instant.', 'Try again in a moment.'));
}
/* Guilde sur demande : un ami invité par le Chef ou un Officier entre directement avec le code, sans attendre d'être accepté */
async function gldPreAccept(c) {
  const g = S.guild, u = firebase.auth().currentUser, uid = String(c || '').replace(/^fb:/, '');
  if (!g || !u || !uid || g.op || !GuildRules.isStaff(g, u.uid) || (g.acc || []).includes(uid)) return;
  const acc = [...(g.acc || []), uid].slice(-GuildRules.ACC_MAX); g.acc = acc; /* noté tout de suite : deux invitations coup sur coup ne s'écrasent pas l'une l'autre */
  try { await fbDb().collection('guilds').doc(g.id).update({acc}); } catch (e) { g.acc = (g.acc || []).filter(x => x !== uid); fbErr(e, 'guilde'); }
}
/* Guildes créées avant le 25 déc. 2026 : elles étaient ouvertes et leur code a pu être vu dans le classement. On propose une fois au Chef de passer « sur demande ». */
let gldOpT = 0;
function gldOpAsk() {
  clearTimeout(gldOpT); const g = S.guild, u = fbMe();
  if (!g || !u || g.owner !== u.uid || !g.op || S.settings.gOpAsk || $('#gldop') || (navigator.webdriver && !window.gldOpTest)) return;
  if (S.active || modals.length || $('#ob') || !hlthDone() || !diagSet()) { gldOpT = setTimeout(gldOpAsk, 40000); return; }
  modal(`${shHead(T('Ta guilde est ouverte', 'Your guild is open'))}<div class="sbd"><p style="margin:0 0 8px">${T('Toute personne qui a le code peut entrer. Avant, ce code pouvait être vu dans le classement des guildes : ce n’est plus le cas, mais il a pu circuler.', 'Anyone with the code can join. This code used to be visible in the guild ranking: it no longer is, but it may have been passed around.')}</p>
    <p class="small muted" style="margin:0">${T('« Sur demande » : toi ou un Officier acceptez chaque arrivée. Les amis que vous invitez entrent directement. Tu peux changer ce choix dans les réglages de la guilde.', '“By request”: you or an Officer accept each newcomer. Friends you invite join right away. You can change this in the guild settings.')}</p></div>
    <div class="sft"><button class="btn primary block" data-act="gld-op-yes">${T('Passer sur demande', 'Switch to by request')}</button><button class="btn block" data-act="gld-op-no" style="margin-top:8px">${T('Garder ouverte', 'Keep it open')}</button></div>`, {id: 'gldop'});
}
async function gldOpAnswer(yes) {
  const g = S.guild; S.settings.gOpAsk = 1; save(); closeModal();
  if (!yes || !g || !g.op) return;
  try { await fbDb().collection('guilds').doc(g.id).update({op: false}); g.op = false; g.req = []; toast(T('Guilde sur demande', 'Guild by request')); gldSync(true); } catch (e) { fbErr(e, 'guilde'); toast(T('Réessaie dans un instant.', 'Try again in a moment.')); }
}
async function gldJoin(code) {
  if (mdrBan()) { toast(T('Tes fonctions en ligne sont retirées', 'Your online features are removed')); return; }
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) throw new Error(T('Le code a 6 caractères (ex. K7M2QX).', 'The code has 6 characters (e.g. K7M2QX).'));
  const u = await fbSignIn(true); if (!u) throw new Error(T('Connexion Google requise.', 'Google sign-in required.'));
  const ref = fbDb().collection('guilds').doc(code), gd = await ref.get(); if (!gd.exists) throw new Error(T('Aucune guilde avec ce code.', 'No guild with this code.'));
  const d = gd.data() || {}; if ((d.ban || []).includes(u.uid)) throw new Error(T('Tu ne peux pas rejoindre cette guilde.', 'You can\'t join this guild.'));
  /* 12.127.0 : les fiches des membres ne sont lisibles que par les membres ; avant d'entrer, la lecture est refusée (ms = null) */
  let ms = null; try { ms = await ref.collection('m').limit(GLD_MAX + 1).get(); } catch (e) {}
  if (ms && ms.docs.filter(x => x.id !== u.uid).length >= GLD_MAX) throw new Error(T(`Cette guilde est pleine (${GLD_MAX} membres).`, `This guild is full (${GLD_MAX} members).`));
  /* Phase 5.0 : guilde sur demande → on dépose une demande ; le Chef ou un Officier l'accepte, puis on rejoint au prochain essai */
  if (d.op === false && !(d.acc || []).includes(u.uid) && !(ms && ms.docs.some(x => x.id === u.uid))) {
    await ref.collection('req').doc(u.uid).set({n: myNm().slice(0, 24), t: fsNow()}); S.gReq = {id: code, n: String(d.name || '').slice(0, 30), t: Date.now()}; save();
    throw new Error(T('Cette guilde accepte les membres sur demande. La tienne est envoyée. Tu la rejoindras dès qu’un Chef ou un Officier l’accepte (essaie de nouveau plus tard).', 'This guild takes members by request. Yours has been sent. You will join as soon as a Leader or an Officer accepts it (try again later).'));
  }
  if (S.gReq && S.gReq.id === code) delete S.gReq;
  S.guild = {id: code, pid: gldPidOk(d.pid), name: d.name, emb: d.emb, bn: d.bn, owner: d.owner, me: u.uid, x0: hunter().raw, xp: 0, lvl: 1, mem: []}; save();
  await gldSync(true);
  /* 12.127.0 : la place se vérifie une fois entré (on peut enfin lire la liste) ; guilde pleine = on ressort tout de suite */
  if (!ms && S.guild && S.guild.id === code && (S.guild.mem || []).filter(m => m.uid !== u.uid).length >= GLD_MAX) {
    try { await ref.collection('m').doc(u.uid).delete(); } catch (e) {}
    S.guild = null; save();
    throw new Error(T(`Cette guilde est pleine (${GLD_MAX} membres).`, `This guild is full (${GLD_MAX} members).`));
  }
}
async function gldLeave() {
  const g = S.guild; if (!g) return; const u = await fbSignIn(false); const ref = fbDb().collection('guilds').doc(g.id);
  if (u) {
    /* 5.0 : le Chef qui part laisse sa place à un Officier d'abord, sinon au membre qui a le plus contribué */
    const others = (g.mem || []).filter(m => m.uid !== u.uid).sort((a, b) => ((g.of || []).includes(b.uid) - (g.of || []).includes(a.uid)) || b.c - a.c);
    if (g.owner === u.uid) { if (others.length) await ref.set({owner: others[0].uid, of: (g.of || []).filter(x => x !== others[0].uid)}, {merge: true}); }
    await ref.collection('m').doc(u.uid).delete();
    if (g.owner === u.uid && !others.length) { /* dissolution : les demandes d'entrée en attente (avec des noms de joueurs) partent avec la guilde (audit du 2026-12-25, B4) */
      try { const rq = await ref.collection('req').limit(20).get(); await Promise.all(rq.docs.map(x => x.ref.delete().catch(() => {}))); } catch (e) {}
      await ref.delete(); }
  }
  S.guild = null; save();
}
async function gldKick(uid) {
  const g = S.guild; if (!g || !GuildRules.canKick(g, g.me, uid)) return;
  const ref = fbDb().collection('guilds').doc(g.id), d = (await ref.get()).data() || {};
  await ref.set({ban: (d.ban || []).concat(uid).slice(-60)}, {merge: true}); await ref.collection('m').doc(uid).delete();
  g.mem = (g.mem || []).filter(m => m.uid !== uid); save();
}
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
    if (!me && isBlk(m.uid)) continue;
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
/* 12.171.0 : les 3 derniers messages d'un membre, joints au signalement */
function gcLastOf(uid) { try { const m = ((S.guild && S.guild.mem) || []).find(x => x.uid === uid); return m ? gcRecent(m.cm).filter(y => !gcRecordBody(y.x)).slice(-3).map(y => y.x).join(' / ').slice(0, 300) : ''; } catch (e) { return ''; } }
function gcMsgs() { // messages de tous les membres + les actions du raid de la semaine, triés par heure
  const g = S.guild; if (!g) return []; const mute = S.gmute || {}, out = [];
  (g.mem || []).forEach(m => {
    const me = m.uid === g.me;
    if (!me && (mute[m.uid] || isBlk(m.uid))) return; /* masqué dans ce chat, ou bloqué partout (audit du 2026-12-25) */
    gcRecent(m.cm).filter(y => !gcRecordBody(y.x)).forEach(y => out.push({t: Date.parse(y.t), x: y.x, me, n: m.n, uid: m.uid, cl: m.cl, lk: m.lk, k: m.uid + '|' + y.t}));
  });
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
  l.style.height = Math.max(150, l.offsetHeight + (wobFree(bot) - 10 - c.getBoundingClientRect().bottom)) + 'px'; gcScroll(); }
addEventListener('resize', () => { try { gcFit(); } catch (e) {} }, {passive: true});
function gcScroll() { const l = document.getElementById('gclist'); if (l) l.scrollTop = l.scrollHeight; }
function gcRefresh() { const l = document.getElementById('gclist'); if (!l) return; const near = l.scrollHeight - l.scrollTop - l.clientHeight < 80; l.innerHTML = gcList(); if (near) gcScroll(); S.gcSeen = Date.now(); saveLocal(); }
async function gcSend() {
  const i = document.getElementById('gcinp'), x = String((i && i.value) || '').replace(/\s+/g, ' ').trim().slice(0, GC_LEN); if (!x || !S.guild) return;
  if (Date.now() - gcLast < 2000) { toast(T('Un message toutes les 2 secondes au maximum.', 'One message every 2 seconds at most.')); return; } gcLast = Date.now();
  const u = fbMe(); if (!u) { toast(T('Connecte-toi avec Google pour écrire.', 'Sign in with Google to write.')); return; }
  if (!await ugcGate()) return;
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
const glbFields = () => { if (!S.guild || !gldPidOk(S.guild.pid) || window.glbNo) return {}; /* sans identifiant public, la guilde attend la synchro de son Chef : jamais le code */ const g = S.guild, sc = glbScore(); return {gid: g.pid, gn: String(g.name || '').slice(0, 30), ge: g.emb || '', gl: g.lvl || 1, gc: (g.mem || []).length, gs: glbMi() * 1e8 + Math.min(99999999, sc)}; };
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
  } catch (e) { glbData = {err: e.code || e.message}; fbErr(e, 'glbLoad'); }
  if (['guild', 'village'].includes(cur().v)) render();
}
async function glbReward() { // début de mois : la guilde a-t-elle fini dans le top du mois passé?
  const g = S.guild, pm = glbMi() - 1; if (!g || (S.glbRw || 0) >= pm || new Date().getDate() > 10) return; S.glbRw = pm; saveLocal();
  try { const qs = await fbDb().collection('lb').where('gs', '>=', pm * 1e8).where('gs', '<', (pm + 1) * 1e8).orderBy('gs', 'desc').limit(100).get(), M = {};
    qs.docs.forEach(d => { const x = d.data() || {}, id = sStr(x.gid, 12); if (!id) return; const sc = (+x.gs || 0) - pm * 1e8; if (!M[id] || sc > M[id]) M[id] = sc; });
    const rk = Object.entries(M).sort((a, b) => b[1] - a[1]).findIndex(([id]) => id === g.pid || id === g.id) + 1; if (!rk || rk > 10) return; /* g.id : fiches du mois passé écrites par une version d'avant */
    const L = S.raidLoot = S.raidLoot || {}; L.glb = Math.min(+L.glb || 99, rk); save();
    notifAdd({type: 'egg', key: 'glb:' + pm, name: '', txt: T(`Ta guilde a fini ${rk === 1 ? '1re' : rk + 'e'} du classement des guildes le mois passé! Nouveau titre débloqué.`, `Your guild finished #${rk} in last month's guild ranking! New title unlocked.`)});
    notice(T(`Ta guilde a fini ${rk === 1 ? '1re' : rk + 'e'} le mois passé!`, `Your guild finished #${rk} last month!`));
  } catch (e) {}
}
function glbBody() {
  setTimeout(() => glbLoad(false), 50); const g = S.guild, L = Array.isArray(glbData) ? glbData : null, mine = g ? glbScore() : 0, mi = L && g ? L.findIndex(x => x.id === g.pid) : -1;
  const row = (x, i, me) => `<div class="glbr${me ? ' me' : ''}"><span class="glbn">${i + 1}</span><span class="glbc">${embSvg(x.e || 'swords')}</span><span class="glbt"><b>${esc(x.n || '?')}</b><small>${T('Niv.', 'Lv.')} ${x.l} · ${x.c} ${T(x.c > 1 ? 'membres' : 'membre', x.c > 1 ? 'members' : 'member')}</small></span><b class="glbs">${Math.round(x.s).toLocaleString(LOC())}</b></div>`;
  const head = `<div class="row between" style="margin-bottom:8px"><b>${T('Classement des guildes', 'Guild ranking')} · ${new Date().toLocaleDateString(LOC(), {month: 'long'})}</b>${ib(T('Classement des guildes', 'Guild ranking'), T('Les guildes sont classées selon l\'XP gagnée par tous leurs membres ce mois-ci. Le classement se met à jour environ toutes les 30 minutes. Au début du mois suivant, les membres des guildes du top 10 reçoivent un titre : Guilde championne (1re), Podium de guilde (top 3), Élite des guildes (top 10). Une guilde apparaît si au moins un de ses membres participe au classement mondial.', 'Guilds are ranked by the XP earned by all their members this month. The ranking updates about every 30 minutes. At the start of the next month, members of top-10 guilds get a title: Champion guild (1st), Guild podium (top 3), Guild elite (top 10). A guild shows up if at least one of its members is in the world ranking.'))}</div>`;
  if (!L) return `<div class="card">${head}<p class="muted small">${glbData && glbData.err === 'login' ? T('Connecte-toi avec Google (Réglages → Compte) pour voir le classement des guildes.', 'Sign in with Google (Settings → Account) to see the guild ranking.') : glbData && glbData.err ? T('Classement indisponible pour l\'instant.', 'Ranking unavailable right now.') : T('Chargement…', 'Loading…')}</p></div>`;
  return `<div class="card">${head}${L.length ? L.map((x, i) => row(x, i, g && x.id === g.pid)).join('') : `<p class="muted small">${T('Aucune guilde classée ce mois-ci pour l\'instant.', 'No guild ranked this month yet.')}</p>`}
    ${g && mi < 0 ? `<div class="glbsep">…</div>${row({id: g.pid, n: g.name, e: g.emb, l: g.lvl || 1, c: (g.mem || []).length, s: mine}, 50, true).replace('<span class="glbn">51</span>', '<span class="glbn">—</span>')}<p class="muted" style="font-size:11.5px;margin:6px 0 0">${T('Ta guilde apparaîtra dans le classement d\'ici 30 minutes.', 'Your guild will appear in the ranking within 30 minutes.')}</p>` : ''}
    ${!g ? `<p class="small muted" style="margin:10px 0 0">${T('Rejoins ou crée une guilde pour y participer.', 'Join or create a guild to take part.')}</p>` : ''}</div>`;
}
function gldBody(part) { /* part (Monument du Village, 12.41.0) : war = Table de guerre, supply = Caisses, stele = Stèle ; rien = tout */
  const g = S.guild;
  if (!g) return `${S.gReq ? `<div class="card gvmon" style="margin:0 0 10px"><b>${T(`Demande envoyée à ${esc(S.gReq.n)}`, `Request sent to ${esc(S.gReq.n)}`)}</b><p class="small muted" style="margin:4px 0 8px">${T('Dès qu’un Chef ou un Officier l’accepte, touche « Réessayer ».', 'As soon as a Leader or an Officer accepts it, tap “Try again”.')}</p><div class="row" style="gap:8px"><button class="btn primary" style="flex:1" data-act="gv-retry">${T('Réessayer', 'Try again')}</button><button class="btn" data-act="gv-cancel">${T('Annuler', 'Cancel')}</button></div></div>` : ''}<p class="small" style="margin:0 0 10px">${T('Crée ta guilde et invite tes amis avec un code. Toute l\'XP gagnée par les membres fait monter le niveau de la guilde, qui débloque des récompenses pour tout le monde.', 'Create your guild and invite your friends with a code. All XP earned by members levels up the guild, which unlocks rewards for everyone.')}</p>
    <div class="row" style="gap:8px"><button class="btn primary" style="flex:1" data-act="gld-new">${T('Créer une guilde', 'Create a guild')}</button><button class="btn" style="flex:1" data-act="gld-join">${T('Rejoindre', 'Join')}</button></div>${gldRewards()}`;
  const lv = g.lvl || 1, a = gldAt(lv), b = gldAt(lv + 1), mem = (g.mem || []).slice().sort((x, y) => (+y.wk || 0) - (+x.wk || 0) || (+y.c || 0) - (+x.c || 0)), own = g.owner && g.owner === g.me, fmt = v => Math.round(+v || 0).toLocaleString(LOC());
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
  const tiers = GuildRules.MON_TIERS.map(x => `<li class="${x.t <= t ? 'on' : ''}"><b>${x.t}</b><span>${esc(T(...x.n))}</span></li>`).join('');
  return `<div class="card gvmon"><div class="row between"><b>${ic('castle', 16)} ${T('Monument de guilde', 'Guild Monument')}</b><span class="small">${T(`Moyenne ${num(avg)} · palier ${t}`, `Average ${num(avg)} · tier ${t}`)}</span></div>
    <p class="small muted" style="margin:6px 0">${T('La moyenne des Monuments du Village de tous les membres. Chaque niveau construit aide toute la guilde.', 'The average of every member’s Village Monument. Each level you build helps the whole guild.')}</p><ol class="gvtiers">${tiers}</ol></div>`;
}
function gvStaffCard(g) {
  if (!GuildRules.isStaff(g, g.me)) return '';
  const chef = gldRole() === 'chef', req = (g.req || []).map(r => `<div class="row between gvreq"><span>${esc(r.n)}</span><span class="row" style="gap:6px"><button class="btn sm primary" data-act="gv-acc" data-u="${esc(r.uid)}">${T('Accepter', 'Accept')}</button><button class="btn sm" data-act="gv-dec" data-u="${esc(r.uid)}">${T('Refuser', 'Decline')}</button></span></div>`).join('');
  return `<div class="card gvstaff"><b>${ic('shield', 16)} ${chef ? T('Gestion (Chef)', 'Management (Leader)') : T('Gestion (Officier)', 'Management (Officer)')}</b>
    ${chef ? `<div class="row between" style="margin-top:8px"><span class="small">${g.op ? T('Guilde ouverte : tout le monde peut entrer avec le code.', 'Open guild: anyone can join with the code.') : T('Guilde sur demande : le Chef ou un Officier accepte chaque arrivée.', 'Guild by request: the Leader or an Officer accepts each newcomer.')}</span><button class="btn sm" data-act="gv-open">${g.op ? T('Exiger une demande', 'Require requests') : T('Ouvrir', 'Open')}</button></div>` : ''}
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
  if (a === 'gv-retry') { const r = S.gReq; if (!r) return; try { await gldJoin(r.id); toast(T('Bienvenue dans la guilde!', 'Welcome to the guild!')); } catch (e) { toast(String(e && e.message || e).slice(0, 160)); } RC = {}; render(); return; }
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
    <label class="small muted">${T('Blason', 'Crest')}</label><div class="gldpick" id="gldemb">${GLD_CREST.filter(e => EMB_IMG[e]).map(e => `<button class="${e === emb ? 'on' : ''}" data-e="${esc(e)}">${embSvg(e)}</button>`).join('')}</div>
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
  if (isNative() && LV() && LV().shareText) LV().shareText({text: txt}).catch(() => {}); else if (navigator.share) navigator.share({text: txt}).catch(() => {}); else copyTxt(txt, T('Invitation copiée', 'Invite copied'));
}

/* ----- Mode développeur : tous les boss et leurs états, pour vérifier les images et les effets ----- */
const BL_ST = [['', 'Normal', 'Normal'], ['enr', 'Enragé', 'Enraged'], ['ago', 'Agonie', 'Dying'], ['dead', 'Vaincu', 'Defeated'], ['unk', '???', '???']];
function vBossLab() {
  const card = (k, i, nm) => `<div class="blc" data-g="${k}${i}"><span class="bart" id="bl-${k}${i}"><img src="boss/${k === 'm' ? 'bc' : 'rc'}${i}.webp" alt="" draggable="false"></span><b>${esc(T(nm[0], nm[1]).replace(/^./, c => c.toUpperCase()))}</b><small class="muted">boss/${k === 'm' ? 'bc' : 'rc'}${i}.webp</small>
    <div class="blb">${BL_ST.map(([c, f, e]) => `<button class="btn sm" data-act="bl-st" data-g="${k}${i}" data-s="${c}">${T(f, e)}</button>`).join('')}<button class="btn sm" data-act="bl-hit" data-g="${k}${i}">${T('Coup', 'Hit')}</button><button class="btn sm primary" data-act="bl-kill" data-k="${k}" data-i="${i}">${T('Victoire', 'Victory')}</button></div></div>`;
  return `<div class="card"><b>${T('Tout mettre en :', 'Set all to:')}</b><div class="blb" style="margin-top:8px">${BL_ST.map(([c, f, e]) => `<button class="btn sm" data-act="bl-all" data-s="${c}">${T(f, e)}</button>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">${T('Aperçu seulement : rien n\'est enregistré et aucune XP n\'est donnée.', 'Preview only: nothing is saved and no XP is given.')}</p></div>
    <h3 style="margin:14px 0 8px">${T('Boss du mois', 'Monthly bosses')} (12)</h3><div class="blgrid">${BOSSES.map((nm, i) => card('m', i, nm)).join('')}</div>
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
  modal(`<div class="bosskill"><span class="bart kill"><img src="boss/${k === 'm' ? 'bc' : 'rc'}${i}.webp" alt=""></span><div class="sysh">[ ${k === 'm' ? T('BOSS VAINCU', 'BOSS DEFEATED') : T('RAID RÉUSSI', 'RAID CLEARED')} ]</div><h2 style="margin:6px 0">${esc(T(nm[0], nm[1]).replace(/^./, c => c.toUpperCase()))}</h2>
    <p class="small muted" style="margin:0 0 14px">${T('Aperçu du mode développeur.', 'Developer mode preview.')}</p><button class="btn primary block" data-act="close">${T('Fermer', 'Close')}</button></div>`);
}

const G_IDS = ['myguild', 'next', 'quests', 'season', 'arm'], G_NAMES = {myguild: ['Ma guilde et le raid', 'My guild and raid'], next: ['Objectifs', 'Goals'], quests: ['Quêtes', 'Quests'], season: ['Saison', 'Season'], arm: ['Armurerie', 'Armory']};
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
const gBar = (pct, col) => `<span class="gbar"><i style="width:${Math.max(0, Math.min(100, pct))}%${col ? ';background:' + col : ''}"></i></span>`;
function gPrep() { syncSystem(); clsSync(); evCheck(); try { attrAuto(); } catch (e) {} }
/* La prochaine chose à faire dans le jeu : une seule, la plus utile */
/* Bonus de retour : après 7 jours sans séance, la première séance rapporte de l'XP en plus (hors classements) */
const BACK_DAYS = 7, BACK_XP = 250;
function backFinish(h) { const L = S.history, i = L.indexOf(h); if (i < 1) return 0; const gap = (+new Date(h.date) - +new Date(L[i - 1].date)) / 864e5; if (gap < BACK_DAYS) return 0;
  if (!giveXp('back', h.id, BACK_XP, '')) return 0; setTimeout(() => notice(T(`Bon retour! +${BACK_XP} XP pour ta première séance après ${Math.floor(gap)} jours`, `Welcome back! +${BACK_XP} XP for your first workout after ${Math.floor(gap)} days`)), 3400); return BACK_XP; }
function gRaidSum() {
  if (raid11On()) { /* 5.2 : résumé du raid aux dés */
    const wk = wkKey(new Date()), bi = raBossIdx(wk), st = r11State(wk), mx = st ? st.mx : RaidDice.hpFor(r11Members()), hp = st ? st.hp : mx, en = r11Energy(wk), brk = RaidDice.broken(st);
    return `<div class="card sysw gwin gsum2 graidsum" data-act="go" data-v="graid" role="button"><div class="ghd"><span class="sysh gsh">[ ${T('RAID DE LA SEMAINE', 'RAID OF THE WEEK')} ]</span><span class="chev">${CHEV}</span></div><div class="gbrow"><span class="gboss"><img src="boss/rc${bi}.webp" alt=""></span><span class="gsx"><b class="gbn">${esc(T(...RAID_BOSS[bi]))}</b>${gBar(hp / mx * 100, 'linear-gradient(90deg,#ff5a5f,#ff9f1c)')}<small>${RaidDice.done(st) ? T('Vaincu', 'Defeated') : `${gFmt(hp)} ${T('PV', 'HP')} · ${T('énergie', 'energy')} ${en.stock}/${en.cap}${brk ? ' · ' + T('brisé', 'broken') : ''}`}</small></span></div></div>`;
  }
  return ''; /* 12.128.0 : ancien raid retiré */
}
/* 12.41.0 : la Guilde et le raid vivent dans le Monument du Village ; sous la carte, une seule carte pour y entrer */
function vGuild() {
  if (!GAME()) { setRoot('train'); return vTrain(); }
  if (!S.history.length) return `<div class="empty">${T('Ta première séance t\'inscrit à la Guilde : niveau, rang, quêtes et boss commencent ici.', 'Your first workout signs you up to the Guild: level, rank, quests and bosses start here.')}<br><button class="btn primary sm" data-tab="train" style="margin-top:12px">${T('Démarrer une séance', 'Start a workout')}</button></div>`;
  gPrep(); setTimeout(evAnnounce, 0); setTimeout(() => { gldSync(); revealCheck(); }, 500);
  /* 12.127.0 : l'Aventure ne garde que le Donjon (run en cours, Clés) et les coffres pas encore ouverts ; le reste vit dans les bâtiments :
     Maison (Miroir = statut et classe, Mur des trophées = trophées, médailles, bestiaire, collection), Monument (quêtes, raid, guilde, classements) */
  let moon = ''; try { moon = moonBanner(); } catch (e) {}
  return `${moon}${rogueSum()}${gChestSum()}<p class="small muted gadvnote">${ic('home', 14)} ${T('Ton héros, tes trophées et ta collection sont à la Maison ; les quêtes, le raid, la guilde et les classements, au Monument.', 'Your hero, trophies and collection are in the House; quests, the raid, the guild and rankings are in the Monument.')}</p>`;
}
/* 12.127.0 : les coffres pas encore ouverts, dans l'Aventure */
function gChestSum() {
  const pend = chestsPending();
  const body = pend.length ? `<div class="row" style="gap:12px;align-items:center">${chestSvg(CHR[pend[0].rar] ? pend[0].rar : 0, 40)}<span class="gsx" style="flex:1"><b class="gbn">${pend.length > 1 ? T(`${pend.length} coffres à ouvrir`, `${pend.length} chests to open`) : T('1 coffre à ouvrir', '1 chest to open')}</b><small class="muted">${T('Gagnés pendant tes séances', 'Earned during your workouts')}</small></span></div><button class="btn primary block chbtn" style="--cc:${CHR[pend[0].rar][2]};margin-top:10px" data-act="chest-open" data-id="${pend[0].id}">${ic('package', 16)} ${T('Ouvrir', 'Open')}</button>`
    : `<p class="small muted" style="margin:0">${T('Aucun coffre à ouvrir. Tes séances en rapportent.', 'No chest to open. Your workouts earn them.')}</p>`;
  return `<div class="card sysw gwin gsum2 gchests"><div class="ghd"><span class="sysh gsh">[ ${T('COFFRES', 'CHESTS')} ]</span></div>${body}</div>`;
}
/* Pages de détail : les sections complètes, une à la fois */
function vGHero() { gPrep(); return statusCard(); }
function vGQuests() { useMark('dg'); gPrep();
  /* 24 déc. 2026 : le Tableau des quêtes devient le Passe de saison (passe-saison.js, psView) : un seul écran au lieu des onglets Jour / Semaine / Mois */
  return psView(); }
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
  const q = dailyQuest(), dg = weekDungeon(), bo = trk(), ev = evNow(), hu = hunter();
  const pc = (a, b) => Math.min(100, Math.round(a / Math.max(1, b) * 100));
  const chip = (ic, label, pct, done, g) => `<span class="qchip ${done ? 'ok' : ''}" data-gsec="${g}"><span class="qci">${ic}</span><span>${label}</span><i><b style="width:${done ? 100 : pct}%"></b></i></span>`;
  return `<div class="card sysw qcard qmin gstrip" data-act="go" data-v="gquests" role="button"><div class="gshead" data-gsec="status"><span class="sysh" style="margin:0">[ ${T('GUILDE', 'GUILD')} ]</span><span class="small muted gslv">${T('Niv.', 'Lv.')} ${hu.lvl} ›</span></div>
    <div class="qchips">${q.rest ? chip(qIc('moon'), T('Repos', 'Rest'), 100, true, 'q') : chip(q.ic, T('Quête', 'Quest'), pc(q.cur, q.goal), q.done, 'q')}${chip(chestSvg(2, 18), T(`Défi ${Math.min(dg.cur, dg.goal)}/${dg.goal}`, `Challenge ${Math.min(dg.cur, dg.goal)}/${dg.goal}`), pc(dg.cur, dg.goal), dg.done, 'd')}${bo ? chip(qIc('skull'), T('Boss', 'Boss'), pc(bo.hp - bo.left, bo.hp), bo.done, 'b') : ''}</div>
    ${ev ? `<div class="small" style="margin-top:8px;color:#f5c542">🎪 ${esc(T(ev.n[0], ev.n[1]))} ${T('en cours', 'live')}</div>` : questPenalty() && !q.rest ? `<div class="small" style="margin-top:8px;color:var(--warm)">⚠️ ${qfMsg()}</div>` : ''}</div>`;
}
function vFriends() {
  const fr = FRS(), feed = frFeed(), rec = frReceived();
  setTimeout(() => frLoad(), 50);
  const fNew = feed.find(x => !x.f.me); if (fNew && fNew.s.d > (fr.seen || '')) { fr.seen = fNew.s.d; setTimeout(saveLocal, 0); }
  const mig = frOn() && !fr.fb ? `<div class="card" style="border-color:var(--accent)"><b>🆕 ${T('Nouveau système d\'amis', 'New friends system')}</b><p class="small" style="margin:6px 0 10px">${T('Plus de fenêtre Google après tes séances, tes séances apparaissent chez tes amis en quelques secondes, et un code court qui ne change jamais. Tes amis qui ont la mise à jour te suivront automatiquement.', 'No more Google window after workouts, your workouts show up for friends within seconds, and a short code that never changes.')}</p><button class="btn primary block" data-act="fr-start">${T('Passer au nouveau système', 'Switch to the new system')}</button></div>` : '';
  const meCard = frOn() ? `${mig}${fr.pending || fr.err ? `<div class="card"><span class="muted small">${fr.pending ? T('⏳ Ta carte sera mise à jour à la prochaine séance', '⏳ Your card updates at your next workout') : ''}${fr.err ? '⚠️ ' + esc(fr.err) : ''}</span>${fr.pending ? `<br><button class="btn sm" style="margin-top:6px" data-act="fr-pub">↻ ${T('Mettre à jour maintenant', 'Update now')}</button>` : ''}</div>` : ''}`
    : `<div class="card" style="border-color:var(--accent)"><h3 style="margin:0 0 6px">👥 ${T('Partage tes séances avec tes amis', 'Share your workouts with friends')}</h3>
      <p class="small" style="margin:0 0 10px">${T('Tes amis voient tes séances et tes records, et peuvent réagir.', 'Friends see your workouts and records, and can react.')}${ib(T('Partage avec tes amis', 'Sharing with friends'), T('Tes amis voient tes séances, tes records et ta série 🔥, et peuvent réagir. Tu te connectes une seule fois avec Google, ensuite tout se met à jour automatiquement. Jamais partagés : ton poids corporel et tes mensurations. Tes photos de progrès, seulement celles que tu choisis.', 'Friends see your workouts, records and 🔥 streak, and can react. You sign in with Google once, then everything updates automatically. Never shared: body weight and measurements. Progress photos: only the ones you choose.'))}</p>
      <button class="btn primary block" data-act="fr-start">${T('Activer avec Google', 'Turn on with Google')}</button></div>`;
  const meChip = frOn() ? `<button class="frchip" data-act="fr-who" data-c="me">${S.settings.avatar ? `<img class="frav sm" src="${S.settings.avatar}" alt="">` : `<span class="frav sm">${esc(((S.settings.name || 'M').trim() || 'M')[0].toUpperCase())}</span>`}<span>${T('Moi', 'Me')}<small>${frLv(frMe().d)} 🔥 ${streakWeeks()} ${T('sem.', 'wk')}</small></span></button>` : '';
  const friends = fr.list.length ? `<div class="frlist"><button class="frchip add" data-act="fr-add"><span class="frav sm">＋</span><span>${T('Ajouter', 'Add')}</span></button>${meChip}${fr.list.map(f => { const d = frData[f.c] && frData[f.c].d; return `<button class="frchip${frLive(f.c) ? ' live' : ''}" data-act="fr-who" data-c="${f.c}">${d && d.av ? `<img class="frav sm" src="${d.av}" alt="">` : `<span class="frav sm">${esc((f.n || '?')[0].toUpperCase())}</span>`}<span>${esc(f.n || '…')}${d ? `<small>${frLv(d)}${d.wk != null ? ` 🔥 ${d.wk} ${T('sem.', 'wk')}` : ''}</small>` : ''}${f.gone ? `<small>⚠️ ${T('partage arrêté', 'stopped')}</small>` : f.err ? `<small class="frold">⚠️ ${T('non chargé', 'not loaded')}</small>` : d && d.up ? `<small class="${Date.now() - new Date(d.up) > 3 * 864e5 ? 'frold' : ''}">${T('à jour', 'updated')} ${frAgo(d.up)}</small>` : ''}</span></button>`; }).join('')}</div>`
    : fr.fb ? `<div class="card frfind"><b>👥 ${T('Trouve tes amis', 'Find your friends')}</b><p class="small muted" style="margin:4px 0 8px">${T('Entre le @pseudo ou le nom d\'un ami. Il reçoit une demande, et dès qu\'il accepte, vous voyez vos séances l\'un de l\'autre.', 'Type a friend\'s @username or name. They get a request, and once they accept, you see each other\'s workouts.')}</p>
      <div class="hin-wrap"><span>🔍</span><input id="frsq" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${T('@pseudo, nom ou code ami', '@username, name or friend code')}"></div><input id="frin" type="hidden"><div id="frsr" style="margin-top:10px"></div>
      <p class="small muted" style="margin:10px 0 6px">${T('Ton ami n\'a pas encore l\'appli? Envoie-lui ton profil :', 'Your friend doesn\'t have the app yet? Send them your profile:')}</p><button class="btn block" data-act="fr-share">📤 ${T('Inviter un ami', 'Invite a friend')}${myH() ? ' (@' + esc(myH()) + ')' : ''}</button>${refLine()}</div>`
    : `<button class="btn${frOn() ? ' primary' : ''} block" data-act="fr-add" style="margin-bottom:12px">＋ ${T('Ajouter un ami', 'Add a friend')}</button>`; /* un seul bouton vif : « Activer » d'abord (audit des 9 lois) */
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
  return `${wpCard()}${meCard}${hLine}${reqIn || accepted}${sent}${friends}${liveCard()}${chCard()}${frRanking()}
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

