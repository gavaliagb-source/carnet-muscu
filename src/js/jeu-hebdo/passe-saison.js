/* ===================== Passe de saison (choix du propriétaire, 24 déc. 2026) =====================
   Remplace les 3 onglets du Tableau des quêtes par un seul écran : une piste de 10 niveaux par mois.
   L'XP de saison = les points déjà comptés contre le boss final du mois (trk().pts : jour actif, quête du jour, défi de la semaine, boss 1 et 2).
   Rien de nouveau n'est stocké pour l'XP : tout se recalcule. Niveau i atteint quand pts >= hp × i / 10 ; le niveau 10 = boss final vaincu (récompense au choix trkRew).
   Niveaux 1 à 9 : payés une seule fois et tout seuls dès qu'ils sont atteints (psSync, appelé par trkSync et à l'ouverture de l'écran).
   Double garde contre un double paiement : clé d'Or 'sp<mois>-<niveau>' (S.gk, fusionnée entre appareils) et S.bossX[mois].sp (plus haut niveau payé). */
const PS_N = 10;
/* g = Or, k = Clés de Donjon, m = éclats, bois et herbes (chacun), c = coffre (rareté de CHR, avec une pièce d'équipement) */
const PS_R = [null, {g: 30}, {k: 1}, {m: 5}, {c: 1}, {g: 60}, {k: 1}, {m: 8}, {c: 2}, {k: 2, g: 40}];
const psStep = t => t.hp / PS_N;
function psLv(t) { return !t ? 0 : t.done ? PS_N : Math.min(PS_N - 1, Math.floor(t.pts / psStep(t))); }
function psTxt(R) {
  const a = [];
  if (R.g) a.push(T(`${R.g} Or`, `${R.g} Gold`));
  if (R.k) a.push(T(`${R.k} ${R.k > 1 ? 'Clés' : 'Clé'} de Donjon`, `${R.k} Dungeon Key${R.k > 1 ? 's' : ''}`));
  if (R.m) a.push(T(`${R.m} éclats, bois et herbes`, `${R.m} shards, wood and herbs`));
  if (R.c) a.push(T(`Coffre ${CHR[R.c][0].toLowerCase()}`, `${CHR[R.c][1]} chest`));
  return a.join(' + ');
}
function psArt(R, sz) {
  if (R.c) return chestSvg(R.c, sz);
  if (R.k) return `<span class="spic">${ic('key', Math.round(sz * .6))}</span>`;
  if (R.m) return `<span class="spic">${ic('hammer', Math.round(sz * .6))}</span>`;
  return goldIc(Math.round(sz * .8));
}
function psPay(k, i) {
  const R = PS_R[i], x = trkX(k); if (!R || !x || (+x.sp || 0) >= i) return false;
  if (!goldAdd('sp' + k + '-' + i, R.g || 0)) { x.sp = Math.max(+x.sp || 0, i); return false; }
  x.sp = Math.max(+x.sp || 0, i);
  if (R.m) ['ore', 'wood', 'herb'].forEach(m => matGain(m, R.m));
  if (R.k) { /* Clés : au-delà du maximum du Donjon, chaque clé de trop devient 30 Or */
    const G = RogueUI._state(), max = RogueUI.KEY_MAX || 5, add = Math.max(0, Math.min(R.k, max - (+G.keys || 0)));
    G.keys = (+G.keys || 0) + add; if (R.k - add) goldAdd('spk' + k + '-' + i, (R.k - add) * 30);
  }
  if (R.c) { const id = 'sp' + k + '-' + i; S.chests = S.chests || []; if (!S.chests.some(c => c.id === id)) S.chests.push(chestFill({id, t: Date.now(), open: false, noxp: 1, gi: 1}, R.c)); }
  return true;
}
/* Paie les niveaux atteints. Renvoie les niveaux qui viennent d'être payés. */
function psSync(quiet) {
  if (!GAME()) return []; const t = trk(); if (!t) return [];
  const got = []; for (let i = 1; i <= Math.min(PS_N - 1, psLv(t)); i++) if (psPay(t.k, i)) got.push(i);
  if (got.length) {
    save(); RC = {};
    if (!quiet) got.forEach(i => notice(T(`Passe de saison, niveau ${i} : ${psTxt(PS_R[i])}`, `Season pass, level ${i}: ${psTxt(PS_R[i])}`)));
  }
  return got;
}
const psMon = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, 1).toLocaleDateString(LOC(), {month: 'long'});
/* L'écran (vue gquests) */
function psView() {
  if (!S.history.length && !(S.stretchLog || []).length) return `<div class="card sysw gwin"><p class="small muted" style="margin:0">${T('Le passe de saison commence après ta première séance.', 'The season pass starts after your first workout.')}</p></div>`;
  psSync();
  const t = trk(); if (!t) return '';
  const k = t.k, i = t.i, lv = psLv(t), step = psStep(t), f = v => Math.round(v).toLocaleString(LOC()), x = trkX(k), nm = esc(T(BOSSES[i][0], BOSSES[i][1]));
  const into = t.done ? step : t.pts - lv * step, pc = Math.min(100, Math.round(into / step * 100));
  const late = trkPendAll().filter(p => p.k !== k).map(p => `<p class="small" style="margin:0 0 6px">${T('Il te reste une récompense du mois passé.', 'You still have a reward from last month.')}</p>${trkBtn(p.k, p.n)}`).join('');
  /* 1. En-tête : niveau et XP */
  const hero = `<div class="card sysw gwin sphero">${late}
    <div class="row between"><span class="sysh" style="margin:0">${T('Passe de saison', 'Season pass')} · ${esc(psMon(k))}</span><span class="small muted">${t.done ? '' : T(`${t.daysLeft} ${t.daysLeft > 1 ? 'jours restants' : 'jour restant'}`, `${t.daysLeft} day${t.daysLeft > 1 ? 's' : ''} left`)}</span></div>
    <div class="splv"><b>${lv}</b><span>/ ${PS_N}</span><small>${T('niveau', 'level')}</small></div>
    ${t.done ? `<p class="small" style="margin:0;text-align:center;color:var(--ok)">${ic('check', 14)} ${T('Saison terminée : tu as battu', 'Season complete: you defeated')} ${nm}.</p>`
      : `<div class="goal spbar"><div style="width:${pc}%"></div></div><div class="row between small muted"><span><b>${f(into)}</b> / ${f(step)} XP</span><span>${T('vers le niveau', 'to level')} ${lv + 1}</span></div>`}
    <p class="small" style="margin:10px 0 0">${T('Tout ce que tu fais donne de l’XP. Chaque niveau te donne automatiquement une récompense.', 'Everything you do gives XP. Each level gives you a reward automatically.')} ${t.done ? '' : T(`Au niveau ${PS_N}, tu bats <b>${nm}</b>, le boss du mois.`, `At level ${PS_N}, you defeat <b>${nm}</b>, the boss of the month.`)}</p></div>`;
  /* 2. La piste */
  const node = n => {
    const got = n <= lv, cur = n === lv + 1 && !t.done, fin = n === PS_N, R = PS_R[n];
    const art = fin ? bossArt(i, t.done ? 'dead' : '') : psArt(R, 46);
    const lab = fin ? (t.done ? (trkPend(k).includes(3) ? `<button class="btn sm primary" data-act="trk-rew" data-k="${k}" data-n="3">${T('Récupérer', 'Claim')}</button>` : T('Vaincu', 'Defeated')) : T('Boss du mois', 'Boss of the month')) : esc(psTxt(R));
    return `<div class="spn${got ? ' got' : ''}${cur ? ' cur' : ''}${fin ? ' fin' : ''}"><span class="spnum">${got ? ic('check', 13) : !cur && !fin ? ic('lock', 12) : ''}${n}</span><span class="spart">${art}</span><small>${lab}</small></div>`;
  };
  const track = `<div class="sptrack" role="list">${Array.from({length: PS_N}, (_, j) => node(j + 1)).join('')}</div>`;
  setTimeout(() => { const s = document.querySelector('.sptrack'), c = s && (s.querySelector('.spn.cur') || s.querySelector('.spn.fin')); if (s && c) s.scrollLeft = c.offsetLeft - s.clientWidth / 2 + c.clientWidth / 2; }, 0);
  /* 3. Gagner de l'XP */
  const today = dkey(new Date()), tom = dkey(new Date(Date.now() + 864e5)), act = trkDays(today, tom).size > 0, q = dailyQuest(), dg = weekDungeon();
  const way = (ok, ico, title, xp, sub, more = '') => `<div class="spw${ok ? ' ok' : ''}"><span class="spwi">${ok ? ic('check', 16) : ic(ico, 16)}</span><div class="spwt"><div class="row between"><b>${title}</b><span class="spxp">+${xp} XP</span></div><small>${sub}</small>${more}</div></div>`;
  const qMore = q.rest ? '' : `<div class="spq">${questCard('day')}</div>`;
  const dgMore = GAME() ? `<details class="spdet"><summary class="small">${T('Le défi en détail', 'Challenge details')}</summary>${dgLine(true)}</details>` : '';
  const b1 = monthBoss(), w1 = trkWon1(k), b2 = w1 ? trkB2() : null;
  const ways = `<div class="card sysw gwin"><div class="sysh" style="margin:0 0 8px">${T('Gagner de l’XP', 'Earn XP')}</div>
    ${way(act, 'dumbbell', T('Jour d’entraînement', 'Training day'), TRK.day, (act ? T('Fait aujourd’hui. ', 'Done today. ') : '') + T(`3 séries, ${WKC.cardio} min de cardio, ${WKC.walk} min de marche ou ${WKC.stretch} min d’étirements. Une fois par jour. Ce mois-ci : ${t.days}.`, `3 sets, ${WKC.cardio} min of cardio, ${WKC.walk} min of walking or ${WKC.stretch} min of stretching. Once a day. This month: ${t.days}.`))}
    ${way(q.rest || q.done, 'target', T('Quête du jour', 'Daily quest'), TRK.q, q.rest ? T('Jour de repos : pas de quête aujourd’hui.', 'Rest day: no quest today.') : q.done ? T('Faite aujourd’hui.', 'Done today.') : T('Une nouvelle chaque jour.', 'A new one every day.'), q.done || q.rest ? '' : qMore)}
    ${way(dg.done, 'calendar', T('Défi de la semaine', 'Weekly challenge'), TRK.w, dg.done ? T('Réussi cette semaine.', 'Done this week.') : T(`${Math.min(dg.cur, dg.goal)} / ${dg.goal} jours d’entraînement cette semaine (ton rythme habituel).`, `${Math.min(dg.cur, dg.goal)} / ${dg.goal} training days this week (your usual pace).`), dgMore)}
    ${way(!!(w1 && x && x.d2), 'flame', T('Boss 1 et 2', 'Bosses 1 and 2'), f(t.bp), T('Chacun. Bats un record sur un exercice précis.', 'Each. Beat a record on a set exercise.'))}
    <div class="trk">${trkLt(k, 1, b1, w1, !b1 && !w1)}</div><div class="trk">${trkLt(k, 2, b2, x && x.d2, !b2 && !(x && x.d2))}</div></div>`;
  /* 4. Bonus du jeu et événement : leurs récompenses à eux, hors passe */
  const gq = typeof gameQuest === 'function' ? gameQuest() : null;
  const gqH = gq ? `<div class="card sysw gwin"><div class="sysh" style="margin:0">${T('Bonus du jeu', 'Game bonus')}</div><p style="margin:8px 0 4px"><b>${esc(gq.text)}</b></p><div class="small muted">${gq.done ? T('Accompli', 'Complete') : `${gq.cur} / ${gq.goal}`} · +${GQ_GOLD} ${T('Or', 'Gold')} · ${T('2 éclats, 2 bois, 2 herbes', '2 shards, 2 wood, 2 herbs')}</div>${gq.done ? '' : `<button class="btn sm" style="margin-top:8px" data-act="${gq.id === 'raid' ? 'go' : 'rogue'}"${gq.id === 'raid' ? ' data-v="graid"' : ''}>${gq.id === 'raid' ? T('Aller au raid', 'Go to the raid') : T('Ouvrir le Donjon', 'Open the Dungeon')}</button>`}</div>` : '';
  const legend = `<button class="btn block" data-act="gox" data-v="trophies" data-k="best">${ic('skull', 16)} ${T('Bestiaire (Mur des trophées)', 'Bestiary (Trophy wall)')}</button>`;
  return hero + `<div class="card sysw gwin sptrackc">${track}</div>` + ways + gqH + eventCard() + legend;
}
