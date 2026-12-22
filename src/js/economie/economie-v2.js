/* ===== Économie v2 (9.188) : l'XP vient seulement des séances et des records. Les autres récompenses paient en Or.
   Tout ce qui a été gagné avant (médailles, quêtes, donjons, boss, raids, histoire, défis…) reste acquis : aucun niveau ne baisse. ===== */
var V2_READY = false; /* vrai quand tout le script est chargé : la migration v2 a besoin du niveau du héros et des talents */
var ECO_READY = false; // vrai seulement quand tout le script est chargé (la migration a besoin des constantes plus bas)
function ecoT() { return S && S.eco2 && S.eco2.t ? +new Date(S.eco2.t) : Infinity; }
function ecoOld(v) { v = v && v.d || v; const t = typeof v === 'string' && v.length === 10 ? +new Date(v + 'T12:00:00') : +new Date(v); return !(t >= ecoT()); } // gagné avant l'économie v2 (date inconnue : on le garde)
function medOld(id) { return !S.eco2 || !Array.isArray(S.eco2.med) || S.eco2.med.includes(id); } // médaille déjà là au passage à l'économie v2
function xpOld(got, inP) { // XP des anciennes sources (médailles, quêtes, donjons, boss, quêtes ratées), seulement si gagnée avant l'économie v2. inP : période (saison, ligue)
  const P = inP || (() => true), ok = v => ecoOld(v) && P(v);
  const nm = Object.entries(got || {}).filter(([k, v]) => (inP || !/^lvl/.test(k)) && medOld(k) && P(v)).length;
  return nm * 250 + Object.keys(S.questLog || {}).filter(ok).length * 150 + Object.values(S.dungeonLog || {}).filter(ok).length * 500 + Object.values(S.bossLog || {}).filter(ok).length * 1000 - qFailSum(S.qFail, ok);
}
function giveGold(k, id, g, msg) { // récompense en Or, une seule fois par (k, id) : notée avec les bonus d'XP pour ne jamais payer deux fois
  S.xpb = S.xpb || []; if (xpHas(k, id)) return false;
  g = Math.max(0, Math.round(+g || 0)); S.xpb.push({k, id, xp: 0, g, d: new Date().toISOString()}); if (g) S.gold = goldN() + g; save();
  if (GAME() && msg) setTimeout(() => { confetti(); toast(msg); }, 300);
  return true;
}
function ecoPairs() { return CHSET_REW.map(r => [r[3], r[2]]).concat(TITLES.filter(([g]) => CH_TT[g]).map(([g, i]) => [CH_TT[g], i])); } // [type, seuil] de chaque récompense de coffre
function ecoMigrate(s) { // une seule fois par profil : les fragments deviennent de l'Or, et ce qui était débloqué le reste
  if (!s || s.eco2) return s;
  const fresh = !(s.history || []).length && !(s.xpb || []).length;
  const F = s.frags && typeof s.frags === 'object' ? s.frags : (+s.frag ? {liche: +s.frag, mimic: +s.frag} : {}); // même règle que l'ancien compteur de fragments
  const nOf = t => Math.max(0, Math.floor(+F[t || 'mimic'] || 0)), tot = CHSET_K.reduce((a, k) => a + nOf(k), 0);
  const own = s.chOwn = s.chOwn && typeof s.chOwn === 'object' ? s.chOwn : {};
  ecoPairs().forEach(([t, r]) => { if (nOf(t) >= r || tot >= r * 4) own[t + ':' + r] = 1; }); // même règle que l'ancien seuil de fragments
  (s.chests || []).forEach(c => { if (!c || c.open) return; const fs = c.frs && typeof c.frs === 'object' ? c.frs : (c.fr ? {mimic: c.fr} : {}), k = Object.values(fs).reduce((a, v) => a + Math.max(0, +v || 0), 0);
    if (k) c.gold = (+c.gold || 0) + k * FR_GOLD; c.fr = 0; c.frs = {}; if (c.shop) c.xp = 0; }); // coffres pas encore ouverts
  const g = tot * FR_GOLD;
  if (g) s.gold = (s.gold == null ? GOLD.start : Math.max(0, Math.round(+s.gold || 0))) + g;
  s.frags = {liche: 0, dragon: 0, kraken: 0, mimic: 0}; s.frag = 0;
  s.eco2 = {t: new Date().toISOString(), fr: tot, g, ...(fresh ? {med: []} : {})};
  if (!fresh) s.ecoMsg = 1;
  return s;
}
function medGold() { // chaque médaille gagnée depuis l'économie v2 rapporte de l'Or, une seule fois
  if (!S.eco2 || !Array.isArray(S.eco2.med)) return 0;
  const got = medalsEarned().got, P = S.medG = S.medG || [], old = new Set(S.eco2.med); let n = 0;
  Object.keys(got).forEach(k => { if (old.has(k) || P.includes(k)) return; P.push(k); n++; });
  if (n) { S.gold = goldN() + n * GOLD2.med; save(); }
  return n;
}
function ecoNotice() { // une fois : explique le changement aux anciens joueurs
  if (!S.ecoMsg || !GAME() || modals.length || S.active) return; delete S.ecoMsg; saveLocal(); const E = S.eco2 || {};
  modal(`<div style="text-align:center"><div class="sysh" style="color:#f8cf4a">[ ${T('NOUVELLES RÈGLES', 'NEW RULES')} ]</div><h2 style="margin:6px 0 10px">${T('L\'XP vient de la salle', 'XP comes from the gym')}</h2></div>
    <p class="small">${T('Ton niveau monte maintenant seulement avec tes séances, tes séries et tes records. Les quêtes, le défi de la semaine, le boss, le raid, les défis, les médailles et l\'histoire paient en <b>Or</b>.', 'Your level now goes up only with your workouts, sets and records. Quests, weekly challenge, boss, raid, challenges, medals and story pay in <b>Gold</b>.')}</p>
    <p class="small">${T('Toute l\'XP gagnée jusqu\'ici reste à toi : ton niveau ne baisse pas.', 'All the XP you earned so far stays yours: your level does not drop.')}</p>
    ${E.fr ? `<p class="small">${goldIc(16)} ${T(`Tes <b>${E.fr}</b> fragments de coffre sont devenus <b>${E.g} Or</b>. Les récompenses de coffre que tu avais débloquées restent à toi ; les autres s'achètent avec de l'Or dans l'Armurerie.`, `Your <b>${E.fr}</b> chest fragments became <b>${E.g} Gold</b>. The chest rewards you had unlocked stay yours; the others are bought with Gold in the Armory.`)}</p>` : ''}
    <p class="small muted">${T('Aussi : un gage pas fait ne retire plus d\'XP, les mises d\'Or sur les défis disparaissent, les cadres du marchand coûtent moins cher, et un dé raté ne vide plus ton coffre (tu perds seulement son bonus d\'XP).', 'Also: an undone forfeit no longer costs XP, Gold bets on challenges are gone, merchant frames are cheaper, and a missed roll no longer empties your chest (you only lose its XP bonus).')}</p>
    <button class="btn primary block" style="margin-top:12px" data-act="close">${T('Compris', 'Got it')}</button>`);
}
function giveXp(k, id, xp, msg, details = {}) {
  S.xpb = S.xpb || []; if (xpHas(k, id)) return false;
  S.xpb.push({k, id, xp, d: new Date().toISOString(), ...details}); save();
  if (GAME() && msg) setTimeout(() => { confetti(); toast(msg); }, 300);
  return true;
}
const monKey = d => dkey(d).slice(0, 7);
const monStart = m => new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1);
const monEnd = m => new Date(+m.slice(0, 4), +m.slice(5, 7), 1);
const prevMon = m => monKey(new Date(monStart(m) - 864e5));
const monName = m => monStart(m).toLocaleDateString(LOC(), {month: 'long'});
/* ---------- Saison : XP gagnée pendant le mois seulement ---------- */
const sxMemo = new Map();
function seasonXp(m) {
  const k = m + '|' + S.history.length + '|' + (S.xpb || []).length + '|' + Object.keys(S.questLog || {}).length + '|' + Object.keys(S.dungeonLog || {}).length + '|' + Object.keys(S.bossLog || {}).length + '|' + Object.keys(S.qFail || {}).length;
  if (sxMemo.has(k)) return sxMemo.get(k);
  const a = +monStart(m), b = +monEnd(m);
  const pc = prCounts(), hm = S.history.filter(h => { const t = +new Date(h.date); return t >= a && t < b; });
  let xp = hm.length * 100 + hm.reduce((t, h) => t + h.exercises.reduce((u, e) => u + work(e.sets).length, 0), 0) * 5 + hm.reduce((t, h) => t + (pc.get(h.id) || 0), 0) * 40;
  const inM = v => String(v || '').slice(0, 7) === m;
  try { xp += xpOld(medalsEarned().got, v => inM(v && v.d || v)); } catch (e) {} // médailles, quêtes, donjon, boss : seulement avant l'économie v2
  xp += xpBonus(m);
  xp = Math.max(0, Math.round(xp)); sxMemo.set(k, xp); return xp;
}
/* XP de saison d'une carte (ami ou moi) pour un mois */
const cardSx = (d, m) => !d ? null : d.sx && d.sx.m === m ? d.sx.xp : d.sxp && d.sxp.m === m ? d.sxp.xp : null;
function seasonRows(m) {
  const fr = FRS(), rows = [];
  rows.push({c: 'me', me: true, d: frMe().d, xp: seasonXp(m)});
  fr.list.forEach(f => { const c = frData[f.c]; if (c && c.d && cardSx(c.d, m) != null) rows.push({c: f.c, d: c.d, xp: cardSx(c.d, m)}); });
  return rows.sort((a, b) => b.xp - a.xp);
}
const SEA_MIN = 3; // toi + au moins 2 amis actifs pour que la victoire compte
function seasonCheck() { // la saison passée : suis-je champion?
  if (!GAME() || !FRS().list.length) return;
  const now = new Date(), pm = prevMon(monKey(now)); S.seasonWon = S.seasonWon || {};
  if (!S.seaV2) { S.seasonWon = {}; S.seaV2 = 1; save(); } // ancienne règle trop facile (1 seul ami suffisait) : on recalcule
  if (pm in S.seasonWon && now.getDate() > 7) return;
  const rows = seasonRows(pm).filter(r => r.xp > 0); // seuls ceux qui se sont vraiment entraînés ce mois-là comptent
  const win = rows.length >= SEA_MIN && rows[0].me && rows[0].xp > rows[1].xp;
  if (S.seasonWon[pm] !== win) { S.seasonWon[pm] = win; save(); }
}
const seasonTrophies = d => { const w = d && d.cw || []; return w.length ? `<span class="sxtro" title="${T('Champion de saison', 'Season champion')}">🏆${w.length > 1 ? '×' + w.length : ''}</span>` : ''; };
function seasonCard() {
  if (!GAME() || !FRS().list.length) return '';
  const m = monKey(new Date()), rows = seasonRows(m), left = Math.ceil((monEnd(m) - Date.now()) / 864e5);
  if (rows.length < 2) return '';
  const pm = prevMon(m), pRows = seasonRows(pm), champ = pRows.length > 1 && pRows[0].xp > 0 && pRows[0].xp > pRows[1].xp ? pRows[0] : null;
  return `<div class="card sysw" style="margin:0 0 12px"><div class="sysh" style="white-space:nowrap">[ ${T('SAISON DE', 'SEASON OF')} ${monName(m).toUpperCase()} ]</div><div class="small muted" style="margin:4px 0 0">${T(`Encore ${left} jour${left > 1 ? 's' : ''}`, `${left} day${left !== 1 ? 's' : ''} left`)}</div>
    <p class="small muted" style="margin:4px 0 8px">${T(`XP gagnée ce mois-ci seulement. Le 1er remporte le trophée de la saison, s'il y a au moins ${SEA_MIN} aventuriers actifs.`, `XP earned this month only. 1st place wins the season trophy, if at least ${SEA_MIN} adventurers are active.`)}</p>
    ${rows.map((r, i) => `<button class="frrk ${r.me ? 'me' : ''}" data-act="fr-who" data-c="${r.c}"><b class="frpos">${i === 0 && r.xp > 0 ? '👑' : i + 1}</b>${frAv(r.d, r.c, 'sm')}<span style="flex:1;min-width:0;text-align:left"><b>${esc(r.me ? T('Moi', 'Me') : r.d.name)}</b> ${seasonTrophies(r.d)}</span><span class="small"><b>${r.xp.toLocaleString(LOC())}</b> XP</span></button>`).join('')}
    ${champ ? `<p class="small" style="margin:8px 0 0">🏆 ${T(`Champion de ${monName(pm)}`, `${monName(pm)} champion`)} : <b>${esc(champ.me ? T('Toi!', 'You!') : champ.d.name)}</b></p>` : ''}</div>`;
}
