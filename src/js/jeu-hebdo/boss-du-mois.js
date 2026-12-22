/* ---------- Boss du mois : battre ton 1RM estimé sur ton exercice principal ---------- */
const BOSSES = [
  ["Rouillemâche, le golem de Brasmont", "Rustjaw, Golem of Brasmont"],
  ["Mère Vase, la liche des marais", "Mother Mire, the Swamp Lich"],
  ["Tournemur, le minotaure", "Wallturner, the Minotaur"],
  ["Sept-Gorges, l'hydre de cristal", "Seven-Throats, the Crystal Hydra"],
  ["Lundimont, le titan de granit", "Mount Monday, the Granite Titan"],
  ["Cendrelle, la wyverne de cendre", "Cinderwing, the Ash Wyvern"],
  ["Ombrefond, le kraken des abysses", "Deepgloom, the Abyssal Kraken"],
  ["Halvard, le seigneur des orages", "Halvard, the Storm Lord"],
  ["Cornerouge, le béhémoth", "Redhorn, the Behemoth"],
  ["Douce-Promesse, la sorcière de jade", "Sweetpromise, the Jade Witch"],
  ["Nuitplume, le phénix noir", "Nightquill, the Black Phoenix"],
  ["Vorgath, le dragon d'obsidienne", "Vorgath, the Obsidian Dragon"]
];
const bLog = () => (S.bossLog = S.bossLog || {});
const bossVal = (b, s) => b && b.ty === 'r' ? (+s.r || 0) : e1rm(s.w, s.r); // boss de répétitions (poids du corps) ou de force (1RM estimé)
function monthBoss() { return RC.mb || (RC.mb = monthBoss0()); }
function monthBoss0() {
  const now = new Date(), k = now.getFullYear() + '-' + pad2(now.getMonth() + 1), ms = new Date(now.getFullYear(), now.getMonth(), 1);
  let b = S.boss && S.boss.k === k && S.boss.v === 2 && !(S.bossLog || {})[k] ? S.boss : S.boss && S.boss.k === k && (S.bossLog || {})[k] ? S.boss : null;
  if (b && !(S.bossLog || {})[k] && b.ty !== 'r' && !S.history.some(x => +new Date(x.date) > +now - 45 * 864e5 && x.exercises.some(e => exerciseKey(e.name) === exerciseKey(b.ex)))) b = null; // boss sur un exercice que tu ne fais plus (bench fait une fois il y a longtemps) : on le rechoisit selon ce que tu fais maintenant
  if (!b) {
    const win = a => S.history.filter(x => +new Date(x.date) > +ms - a * 864e5 && +new Date(x.date) < +ms);
    let past = win(45); if (past.length < 3) past = win(90); if (past.length < 3) past = S.history.filter(x => +new Date(x.date) > +ms - 90 * 864e5); const cnt = new Map(), best = new Map(); // ce que tu as fait récemment (45 jours) compte avant ce que tu faisais il y a longtemps
    past.forEach(x => x.exercises.forEach(e => { if (isCardio(e) || isBWEx(e.name)) return; const ws = work(e.sets).filter(s => s.u !== 's' && +s.w > 0 && +s.r > 0 && +s.r <= 12); if (!ws.length) return; const nn = norm(e.name); cnt.set(nn, (cnt.get(nn) || 0) + 1); const v = Math.max(...ws.map(s => e1rm(s.w, s.r))); const o = best.get(nn); if (!o || v > o.v) best.set(nn, {v, name: e.name}); }));
    const isBig = nn => MR_STD.some(r => r[0](nn) && !r[3]) || /presse|leg press|hip thrust|rowing|row\b|developpe|press/.test(nn) && !/lateral|elevation|curl|extension|oiseau|fly|ecarte|mollet|calf/.test(nn);
    let cands = [...cnt.entries()].filter(([nn, n]) => n >= 3); if (!cands.length) cands = [...cnt.entries()].filter(([nn, n]) => n >= 2); if (!cands.length) cands = [...cnt.entries()];
    let top = cands.filter(([nn]) => MR_STD.some(r => r[0](nn) && !r[3])).sort((a, b) => b[1] - a[1])[0] || cands.filter(([nn]) => isBig(nn)).sort((a, b) => best.get(b[0]).v - best.get(a[0]).v)[0] || cands.sort((a, b) => best.get(b[0]).v - best.get(a[0]).v)[0];
    if (top) { // surtout du poids du corps, avec une ou deux séances avec charge : le boss suit ce que tu fais le plus
      const hasW = x => x.exercises.some(e => !isCardio(e) && !isBWEx(e.name) && work(e.sets).some(s => s.u !== 's' && +s.w > 0 && +s.r > 0)), hasB = x => x.exercises.some(e => !isCardio(e) && isBWEx(e.name) && work(e.sets).some(s => s.u !== 's' && !(+s.w > 0) && +s.r > 0));
      const wc = past.filter(hasW).length, bc = past.filter(x => !hasW(x) && hasB(x)).length; // séances avec charge / séances seulement au poids du corps
      if (wc < 2 && bc >= 2 || bc >= 3 * wc) top = null; }
    if (!top) { // que du poids du corps : le boss demande un record de répétitions d'affilée sur l'exercice le plus fait
      const rc = new Map(), rb = new Map(); past.forEach(x => x.exercises.forEach(e => { if (isCardio(e) || !isBWEx(e.name)) return; const ws = work(e.sets).filter(s => s.u !== 's' && !(+s.w > 0) && +s.r > 0); if (!ws.length) return; const nn = norm(e.name); rc.set(nn, (rc.get(nn) || 0) + 1); const v = Math.max(...ws.map(s => +s.r)); const o = rb.get(nn); if (!o || v > o.v) rb.set(nn, {v, name: e.name}); }));
      const t2 = [...rc.entries()].sort((a, c) => c[1] - a[1])[0]; if (!t2) return null; const bb = rb.get(t2[0]);
      b = {k, v: 2, ty: 'r', ex: bb.name, target: Math.max(bb.v + 1, Math.ceil(bb.v * 1.1)), from: bb.v, nm: BOSSES[(now.getFullYear() * 12 + now.getMonth()) % BOSSES.length]}; S.boss = b; save();
    }
    if (!b) {
    const bb = best.get(top[0]), step = U() === 'kg' ? 2.5 : 5;
    b = {k, v: 2, ex: bb.name, target: Math.ceil(bb.v * 1.025 / step) * step, from: Math.round(bb.v), nm: BOSSES[(now.getFullYear() * 12 + now.getMonth()) % BOSSES.length]};
    S.boss = b; save(); }
  }
  if (b.nm && !BOSSES.some(x => x[0] === b.nm[0])) { b.nm = BOSSES[(new Date().getFullYear() * 12 + new Date().getMonth()) % BOSSES.length]; save(); } // anciens noms de boss
  const ms2 = +ms, hs = S.history.filter(x => +new Date(x.date) >= ms2);
  let cur = 0, when = null;
  hs.slice().sort((a, c) => a.date.localeCompare(c.date)).forEach(x => x.exercises.forEach(e => { if (exerciseKey(e.name) !== exerciseKey(b.ex)) return; work(e.sets).filter(s => s.u !== 's').forEach(s => { const v = bossVal(b, s); if (v > cur) cur = v; if (!when && v >= b.target) when = x.date; }); }));
  if (when && !b.bm) { b.bm = 1; hs.forEach(x => x.exercises.forEach(e => { if (exerciseKey(e.name) !== exerciseKey(b.ex)) return; const t = work(e.sets).find(s => s.u !== 's' && bossVal(b, s) >= b.target); if (t) t.bs = 1; })); save(); } // séances de boss déjà faites : on les repère une fois
  const left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const won = (S.bossLog || {})[k]; // déjà battu ce mois-ci (récompense donnée) : reste battu même si la séance est modifiée après
  return {...b, cur: won ? Math.max(cur, b.target) : cur, done: !!when || !!won, when: when || (won && won.d) || (won ? new Date().toISOString() : null), left, name: T(b.nm[0], b.nm[1])};
}
// Les séries qui font tomber le boss : pour chaque charge (arrondie au plus petit pas), le minimum de répétitions qui suffit.
// On garde 3 choix, de préférence dans la fourchette de répétitions de l'exercice (ex. 6-10).
function bossSets(target, reps) {
  const st = U() === 'kg' ? 2.5 : 5, all = [];
  for (let w = Math.ceil(target / (1 + 15 / 30) / st) * st; w <= target + st; w += st) {
    const r = Math.max(1, Math.ceil(30 * (target / w - 1) - 1e-9));
    if (r <= 15 && !all.some(x => x.r === r)) all.push({w, r});
  }
  const m = String(reps || '').match(/(\d+)\s*[-–à]\s*(\d+)/), lo = m ? +m[1] : 3, hi = m ? +m[2] : 10;
  let pick = all.filter(x => x.r >= lo && x.r <= hi);
  if (pick.length < 2) pick = all.filter(x => x.r >= 3 && x.r <= 12);
  pick.sort((a, b) => b.r - a.r);
  if (pick.length > 3) pick = [pick[0], pick[Math.floor(pick.length / 2)], pick[pick.length - 1]];
  return pick.length ? pick : all.slice(-3);
}
/* Rappel du boss sur l'exercice pendant la séance */
function bossLine(name, ei) {
  if (!GAME()) return '';
  let b; try { b = monthBoss(); } catch (e) { return ''; }
  if (!b || exerciseKey(b.ex) !== exerciseKey(name)) return '';
  const a = S.active;
  if (b.done || (a && a.bossHit)) return `<div class="bossline dead">☠ <b>${esc(b.name)}</b> · ${T('vaincu ✓', 'defeated ✓')}</div>`;
  const e = a && ei != null ? a.exercises[ei] : null, opts = b.ty === 'r' ? [{w: '', r: b.target}] : bossSets(b.target, e && e.target ? e.target.reps : '');
  const hpN = bossHpPts(b, Math.max(b.cur || 0, a && a.bossBest || 0)), phN = bossPhase(hpN), fx = a && a.bossFx && Date.now() - a.bossFx.t < 1200 ? a.bossFx : null;
  const mini = `<div class="bmini">${bossArt(bossIdxOf(b.nm), (fx ? 'hit ' : '') + phN)}<div style="flex:1;min-width:0"><div class="goal bossbar" style="margin:0 0 3px"><div style="width:${hpN / 10}%"></div></div><div class="small muted">${hpN} / 1 000 ${T('PV', 'HP')}${phN ? ` · <b style="color:#ff4d4d">${bossPhaseTxt(phN)}</b>` : ''}</div></div>${fx ? (fx.d > 0 ? `<span class="bdmg">−${fx.d} ${T('PV', 'HP')}</span>` : `<span class="bdmg blk">${T('Bloqué', 'Blocked')}</span>`) : ''}</div>`;
  const o0 = opts[0] || {}, aim = o0.w === '' || o0.w == null ? `${o0.r} reps` : `${o0.w} × ${o0.r}`;
  return `<details class="bossline bossfold"${a && a.bossOpen ? ' open' : ''}><summary data-act="boss-fold">☠ <b>${T('Épreuve', 'Trial')}</b> · ${T('vise', 'aim for')} <b>${esc(aim)}</b> <span class="muted">· ${hpN} / 1 000 ${T('PV', 'HP')}</span></summary>${mini}
    <div class="small" style="margin-top:3px">${T('Pas de série en plus : réussis <b>un de ces choix</b> dans une de tes séries normales.', 'No extra set: hit <b>one of these</b> in one of your normal sets.')}</div>
    <div class="bossopts">${opts.map(x => `<button class="btn sm" data-act="boss-fill" data-e="${ei == null ? '' : ei}" data-w="${x.w}" data-r="${x.r}">${x.w === '' ? `${x.r} reps` : `${x.w} × ${x.r}`}</button>`).join('')}</div>
    <div class="small muted">${T('Touche un choix pour le mettre dans ta prochaine série. Raté? Continue normalement, tu as tout le mois.', 'Tap one to put it in your next set. Missed? Carry on as usual, you have all month.')}</div></details>`;
}
/* Record battu en séance (9.192) : un écran à lui, un coffre épique (1 par jour) et un message dans le chat de ta guilde (3 par jour au maximum) */
function bdayCheck() { /* record le jour de ta fête : un coffre légendaire, une fois par année */
  try { const dob = S.settings.dob; if (!GAME() || !dob || dob.length < 10) return; const n = new Date(), y = n.getFullYear(); if (dob.slice(5, 10) !== dkey(n).slice(5, 10) || S.bdayY === y) return; S.bdayY = y;
    (S.chests = S.chests || []).push(chestFill({id: 'bday' + y, t: Date.now(), open: false, noxp: 1}, 3)); secretGet('bday', T('Un record le jour de ta fête! Un coffre légendaire t\'attend avec tes coffres. Titre secret : Né dans la fonte.', 'A record on your birthday! A legendary chest awaits with your chests. Secret title: Born of iron.')); } catch (e) {}
}
function prWin(e, s) {
  bdayCheck();
  const td = dkey(new Date()), w = +s.w ? `${dec1(+s.w)} ${U()}` : T('poids du corps', 'bodyweight'), line = `${w} × ${+s.r || 0}`; let chest = null;
  if (S.prChest !== td) { S.prChest = td; chest = chestFill({id: 'pr' + Date.now(), t: Date.now(), open: false, pr: 1}, 2); (S.chests = S.chests || []).push(chest); save(); }
  const k = clsCur();
  modal(`<div class="prwin"><div class="prhero">${k ? pclImg(k, 150) : `<span class="prtro">${ic('trophy', 72)}</span>`}<i class="prslash"></i></div><div class="sysh" style="color:#f5c542">[ ${T('NOUVEAU RECORD', 'NEW RECORD')} ]</div>
    <div class="prex">${esc(e.name)}</div><div class="prbig">${esc(line)}</div><div class="prrune">${T('Une rune de plus brille sur Aldrun.', 'One more rune glows over Aldrun.')}</div>
    ${chest ? `<div class="prch">${chestSvg(2, 54)}<span><b>${T('Coffre épique', 'Epic chest')}</b><small>${T('Il t\'attend avec tes coffres, à ouvrir après ta séance.', 'It waits with your chests, open it after your workout.')}</small></span></div>` : `<p class="small muted" style="margin:8px 0 0">${T('Coffre épique déjà gagné aujourd\'hui : celui-ci est pour la gloire.', 'Epic chest already won today: this one is for glory.')}</p>`}
    ${S.guild ? `<p class="small muted" style="margin:8px 0 0">${T('Tes meilleurs records peuvent apparaître dans le chat de guilde.', 'Your best records can appear in guild chat.')}</p>` : ''}
    <button class="btn primary block" style="margin-top:14px" data-act="close">${T('On continue', 'Keep going')}</button></div>`, {id: 'prwin'});
}
function bossKill(b) {
  confetti();
  if (S.settings.sound !== false) { ensureAudio(); setTimeout(() => beep(true), 30); }
  haptic([120, 80, 120, 80, 400]);
  modal(`<div class="bosskill">${bossArt(bossIdxOf(b.nm), 'kill')}<div class="sysh">[ ${T('BOSS VAINCU', 'BOSS DEFEATED')} ]</div><h2 style="margin:6px 0">${esc(b.name)}</h2>
    <p class="small muted" style="margin:0 0 14px">${T('Tu l\'as abattu au', 'You took it down on')} <b>${esc(b.ex)}</b>. <b style="color:var(--ok)">+${GOLD.boss} ${T('Or', 'Gold')}</b> ${T('à la fin de ta séance.', 'when you finish your workout.')}</p>
    <button class="btn primary block" data-act="close">${T('Continuer', 'Continue')}</button></div>`);
}
function bossRow() {
  const b = monthBoss(); if (!b) return '';
  const base = b.from * .85, hp = b.done ? 0 : Math.max(0, Math.min(100, Math.round((b.target - b.cur) / Math.max(1, b.target - base) * 100))), hpP = bossHpPts(b, b.cur), ph = bossPhase(hpP);
  return `<div class="bossrow ${b.done ? 'dead' : ''}" data-gq="b"><div class="row between" style="align-items:center;gap:8px;flex-wrap:wrap"><span class="bossh">☠ ${T('ÉPREUVE DU MOIS', 'MONTHLY TRIAL')}</span><span class="small muted" style="margin-left:auto">${b.done ? `<b style="color:var(--ok)">${T('VAINCU', 'DEFEATED')}</b>` : `${b.left} ${T('j restants', 'days left')} · +${GOLD.boss} ${T('Or', 'Gold')}`}</span></div>
    <div class="bossmain">${bossArt(bossIdxOf(b.nm), ph)}<div style="flex:1;min-width:0"><b class="bossn">${esc(b.name)}</b>${loreBtn('lore-b', bossIdxOf(b.nm))}${ph && ph !== 'dead' ? `<span class="bphase">${bossPhaseTxt(ph)}</span>` : ''}
    <div class="small">${b.ty === 'r' ? `${T('Pour le vaincre :', 'To defeat it:')} <b>${b.target} ${T('répétitions d\'affilée', 'reps in a row')}</b> ${T('au', 'on')} <b>${esc(b.ex)}</b>` : `${T('Pour le vaincre : un 1RM estimé de', 'To defeat it: an estimated 1RM of')} <b>${b.target} ${U()}</b> ${T('au', 'on')} <b>${esc(b.ex)}</b>`} <span class="muted">(${T('ton meilleur avant ce mois', 'your best before this month')}${CLN()} ${b.from}${b.ty === 'r' ? ' reps' : ''}${b.done ? ` · ${T('ce mois-ci', 'this month')}${CLN()} ${Math.round(b.cur)}` : ''})</span></div></div></div>
    ${b.done ? '' : b.ty === 'r' ? `<details class="small bosshow"><summary>⚔️ <b>${T('Comment le battre', 'How to beat it')}</b> <span class="muted">${T('(touche pour voir)', '(tap to see)')}</span></summary>${T(`Fais <b>une seule série</b> de <b>${b.target} répétitions ou plus</b> au ${esc(b.ex)}, sans poids ajouté. Le boss tombe dès que la série est enregistrée.`, `Do <b>one single set</b> of <b>${b.target} reps or more</b> of ${esc(b.ex)}, with no added weight. The boss falls as soon as the set is logged.`)}</details>` : (() => { const st = U() === 'kg' ? 2.5 : 5; const w3 = Math.ceil(b.target / 1.1 / st) * st; const ex = [3, 5, 8].map((r, k) => `<div>• ${k ? T('ou ', 'or ') : ''}<b>${Math.ceil(b.target / (1 + r / 30) / st) * st} ${U()}</b> ${T('pour', 'for')} <b>${r} reps</b></div>`).join(''); return `<details class="small bosshow"><summary>⚔️ <b>${T('Comment le battre', 'How to beat it')}</b> <span class="muted">${T('(touche pour voir)', '(tap to see)')}</span></summary>${T('Fais', 'Do')} <b>${T('UNE seule série', 'ONE single set')}</b> ${T('au', 'of')} ${esc(b.ex)}. ${T('Choisis une de ces options :', 'Pick one of these options:')}${ex}<span class="muted">${T(`Ex. : ${w3} ${U()} pour 3 reps = tu soulèves ${w3} ${U()} 3 fois de suite, une seule fois. Plus lourd ou plus de reps, ça marche aussi. Le boss tombe dès que la série est enregistrée.`, `E.g. ${w3} ${U()} for 3 reps = you lift ${w3} ${U()} 3 times in a row, once. Heavier or more reps also works. The boss falls as soon as the set is logged.`)}</span></details>`; })()}
    <div class="goal bossbar"><div style="width:${hp}%"></div></div>
    <div class="row between small muted"><span>${T('PV', 'HP')} <b>${hpP}</b> / 1 000</span><span>${b.done ? T('0 PV', '0 HP') : `${T('ce mois-ci', 'this month')}${CLN()} ${Math.round(b.cur)} / ${b.target} ${b.ty === 'r' ? 'reps' : U()}`}</span></div></div>`;
}

function hunter(me) { // niveau, rang, XP : recalculé seulement quand les données changent (sauvegarde), pas à chaque affichage
  const cur = !me || (medMemo && me === medMemo.v), k = cur ? medKey() + '|' + DV : '';
  if (cur && huMemo && huMemo.k === k) return huMemo.v;
  const v = hunter0(me || medalsEarned()); if (cur) huMemo = {k, v}; return v;
}
function hunter0(me) {
  const st = me.st, nm = Object.keys(me.got).filter(k => !/^lvl/.test(k)).length;
  let xp = Math.round(st.n * 100 + st.sets * 5 + st.pr * 40 + xpOld(me.got) + (typeof xpBonus === 'function' ? xpBonus() : 0));
  const PR = S.prestige || [], pOff = PR.reduce((a, x) => a + (+x.xp || 0), 0), p = PR.length, raw = xp;
  const peak = Math.floor(Math.sqrt(Math.max(0, raw) / 60)) + 1; // plus haut niveau jamais atteint (garde les cosmétiques après un Prestige)
  xp = raw; const lvl = Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1; /* 12.53.0 : plus de Prestige, le niveau monte sans fin */
  const r = HRANKS.filter(x => lvl >= x[0]).pop(), nx = HRANKS.find(x => x[0] > lvl);
  const p2 = Math.max(p, lvl >= 100 ? 1 + Math.floor((lvl - 100) / 50) : 0); /* paliers cosmétiques : 100, 150, 200… */
  return {xp, raw, peak, p: p2, lvl, rk: r[1], title: T(r[2][0], r[2][1]), col: RKC[r[1]], cur: xp - xpAt(lvl), need: xpAt(lvl + 1) - xpAt(lvl), nextRank: nx ? {lvl: nx[0], rk: nx[1]} : null, st, nm};
}
const rkBadge = (rk, cls = 'mrk') => `<span class="${cls}" style="--rc:${RKC[rk] || '#9aa3ad'}">${esc(rk)}</span>`;
/* Rang du héros : un chiffre romain dans le badge, le titre (Recrue… Légende) dans le texte */
const HRK_N = {E: 'I', D: 'II', C: 'III', B: 'IV', A: 'V', S: 'VI', 'S+': 'VII', M: 'VIII'};
const rkBadgeH = (rk, cls = 'mrk') => { const n = HRK_N[rk] || rk || ''; return `<span class="${cls} hrn${n.length > 2 ? ' hrn3' : ''}" style="--rc:${RKC[rk] || '#9aa3ad'}" title="${esc(huTitle(rk))}">${esc(n)}</span>`; };
