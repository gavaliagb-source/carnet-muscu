/* ---------- Boss 1 du mois : battre ton 1RM estimé sur ton exercice principal (la suite du mois : piste-du-mois.js) ---------- */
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
/* boss de répétitions (poids du corps) ou de force (1RM estimé). 24 déc. : au-delà de 15 reps, une série compte comme 15 (même fenêtre que l'objectif
   de bossPick et que les choix de bossSets : une série très légère de 30 reps ne bat plus le boss) */
const BOSS_RMAX = 15;
const bossVal = (b, s) => b && b.ty === 'r' ? (+s.r || 0) : e1rm(s.w, Math.min(+s.r || 0, BOSS_RMAX));
function monthBoss() { return RC.mb || (RC.mb = monthBoss0()); }
function monthBoss0() {
  const k = trkK(), now = new Date(), ms = new Date(now.getFullYear(), now.getMonth(), 1), won = trkWon1(k);
  let b = S.boss && S.boss.k === k && (S.boss.v === 2 || won) ? S.boss : null;
  if (b && !won && b.ty !== 'r' && b.ty !== 's' && !S.history.some(x => +new Date(x.date) > +now - 45 * 864e5 && x.exercises.some(e => exerciseKey(e.name) === exerciseKey(b.ex)))) b = null; // boss sur un exercice que tu ne fais plus (bench fait une fois il y a longtemps) : on le rechoisit selon ce que tu fais maintenant
  if (!b) { const o = bossPick(ms, now); if (!o) return null; b = S.boss = {k, v: 2, ...o, nm: BOSSES[bossMon(k)]}; save(); }
  if (b.nm && !BOSSES.some(x => x[0] === b.nm[0])) { b.nm = BOSSES[bossMon(k)]; save(); } // anciens noms de boss
  const r = bossCur(b, +ms), when = r.when, hs = S.history.filter(x => +new Date(x.date) >= +ms);
  if (when && !b.bm && (!b.ty || b.ty === 'r')) { b.bm = 1; hs.forEach(x => x.exercises.forEach(e => { if (exerciseKey(e.name) !== exerciseKey(b.ex)) return; const t = work(e.sets).find(s => s.u !== 's' && bossVal(b, s) >= b.target); if (t) t.bs = 1; })); save(); } // séances de boss déjà faites : on les repère une fois
  const left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1, L = ltOf(k, 1);
  return {...b, no: 1, cur: won ? Math.max(r.cur, b.target) : r.cur, done: !!when || !!won, when: when || (won && won.d) || (won ? new Date().toISOString() : null), left, name: T(L[0], L[1])}; // déjà battu ce mois-ci : reste battu même si la séance est modifiée après
}
/* Ton meilleur résultat contre un boss depuis une date, et le jour où il est tombé. ty : rien = 1RM estimé, r = répétitions, c = minutes de cardio d'affilée, s = minutes d'étirements */
function bossCur(b, from, live) { /* live : aussi une séance commencée avant from mais finie après (le boss 2 naît en pleine séance) */
  let cur = 0, when = null; const see = (v, d) => { if (v > cur) cur = v; if (!when && v >= b.target) when = d; };
  if (b.ty === 's') { (S.stretchLog || []).filter(x => x && x.date && +new Date(x.date) >= from).sort((a, c) => a.date.localeCompare(c.date)).forEach(x => see(Math.floor((+x.sec || 0) / 60), x.date)); return {cur, when}; }
  S.history.filter(x => +new Date(x.date) >= from || live && +new Date(x.date) + ((+x.duration || 0) + 5) * 6e4 >= from).sort((a, c) => a.date.localeCompare(c.date)).forEach(x => x.exercises.forEach(e => { if (exerciseKey(e.name) !== exerciseKey(b.ex)) return;
    if (b.ty === 'c') return see(Math.floor(cMinOf({exercises: [e]})), x.date);
    work(e.sets).filter(s => s.u !== 's' && s.u !== 'c').forEach(s => see(bossVal(b, s), x.date)); }));
  return {cur, when};
}
/* Choisit l'épreuve d'un boss selon ce que tu fais (avant ms). skip : exercice du boss 1, à éviter pour le deuxième */
function bossPick(ms, now, skip) {
    const off = e => skip && exerciseKey(e.name) === exerciseKey(skip);
    /* 24 déc. : regroupé par identité d'exercice (deux noms liés = un seul exercice, son vrai record) ; nmOf garde un nom lisible pour les règles */
    const nmOf = new Map(), nmo = k => nmOf.get(k) || k;
    const win = a => S.history.filter(x => +new Date(x.date) > +ms - a * 864e5 && +new Date(x.date) < +ms);
    let past = win(45); if (past.length < 3) past = win(90); if (past.length < 3) past = S.history.filter(x => +new Date(x.date) > +ms - 90 * 864e5); const cnt = new Map(), best = new Map(); // ce que tu as fait récemment (45 jours) compte avant ce que tu faisais il y a longtemps
    past.forEach(x => x.exercises.forEach(e => { if (isCardio(e) || isBWEx(e.name) || off(e)) return; const ws = work(e.sets).filter(s => s.u !== 's' && +s.w > 0 && +s.r > 0); if (!ws.length) return; /* toutes les séries, plus de 15 reps comptées comme 15 (bossVal) */ const nn = exerciseKey(e.name); if (!nmOf.has(nn)) nmOf.set(nn, norm(e.name)); cnt.set(nn, (cnt.get(nn) || 0) + 1); const v = Math.max(...ws.map(s => bossVal(null, s))); const o = best.get(nn); if (!o || v > o.v) best.set(nn, {v, name: e.name}); }));
    const isBig = nn => MR_STD.some(r => r[0](nn) && !r[3]) || /presse|leg press|hip thrust|rowing|row\b|developpe|press/.test(nn) && !/lateral|elevation|curl|extension|oiseau|fly|ecarte|mollet|calf/.test(nn);
    let cands = [...cnt.entries()].filter(([nn, n]) => n >= 3); if (!cands.length) cands = [...cnt.entries()].filter(([nn, n]) => n >= 2); if (!cands.length) cands = [...cnt.entries()];
    let top = cands.filter(([nn]) => MR_STD.some(r => r[0](nmo(nn)) && !r[3])).sort((a, b) => b[1] - a[1])[0] || cands.filter(([nn]) => isBig(nmo(nn))).sort((a, b) => best.get(b[0]).v - best.get(a[0]).v)[0] || cands.sort((a, b) => best.get(b[0]).v - best.get(a[0]).v)[0];
    if (top) { // surtout du poids du corps, avec une ou deux séances avec charge : le boss suit ce que tu fais le plus
      const hasW = x => x.exercises.some(e => !isCardio(e) && !isBWEx(e.name) && work(e.sets).some(s => s.u !== 's' && +s.w > 0 && +s.r > 0)), hasB = x => x.exercises.some(e => !isCardio(e) && isBWEx(e.name) && work(e.sets).some(s => s.u !== 's' && !(+s.w > 0) && +s.r > 0));
      const wc = past.filter(hasW).length, bc = past.filter(x => !hasW(x) && hasB(x)).length; // séances avec charge / séances seulement au poids du corps
      if (wc < 2 && bc >= 2 || bc >= 3 * wc) top = null; }
    const cardio = () => { const cc = new Map(); S.history.filter(x => +new Date(x.date) > +ms - 90 * 864e5).forEach(x => x.exercises.forEach(e => { const m = Math.floor(cMinOf({exercises: [e]})); if (m < 5 || off(e)) return; const o = cc.get(norm(e.name)) || {n: 0, v: 0, name: e.name}; o.n++; o.v = Math.max(o.v, m); cc.set(norm(e.name), o); }));
      const t = [...cc.values()].sort((a, c) => c.n - a.n)[0]; return t ? {ty: 'c', ex: t.name, target: Math.max(t.v + 2, Math.ceil(t.v * 1.08)), from: t.v} : null; };
    const lifts = past.filter(x => x.exercises.some(e => !isCardio(e) && work(e.sets).some(s => s.u !== 's' && s.u !== 'c' && +s.r > 0))).length, runs = past.filter(x => cMinOf(x) >= 10).length;
    if (lifts < 2 && runs > lifts) { const c = cardio(); if (c) return c; } // surtout du cardio : le boss se bat en cardio
    if (!top) { // que du poids du corps : le boss demande un record de répétitions d'affilée sur l'exercice le plus fait
      const rc = new Map(), rb = new Map(); past.forEach(x => x.exercises.forEach(e => { if (isCardio(e) || !isBWEx(e.name) || off(e)) return; const ws = work(e.sets).filter(s => s.u !== 's' && !(+s.w > 0) && +s.r > 0); if (!ws.length) return; const nn = norm(e.name); rc.set(nn, (rc.get(nn) || 0) + 1); const v = Math.max(...ws.map(s => +s.r)); const o = rb.get(nn); if (!o || v > o.v) rb.set(nn, {v, name: e.name}); }));
      const t2 = [...rc.entries()].sort((a, c) => c[1] - a[1])[0];
      if (!t2) { const c = cardio(); if (c) return c; const st = (S.stretchLog || []).filter(x => x && x.date && +new Date(x.date) > +ms - 90 * 864e5).map(x => Math.floor((+x.sec || 0) / 60)).filter(v => v >= 3); if (!st.length || skip === '') return null; const v = Math.max(...st); return {ty: 's', ex: '', target: Math.max(v + 2, Math.ceil(v * 1.1)), from: v}; }
      const bb = rb.get(t2[0]); return {ty: 'r', ex: bb.name, target: Math.max(bb.v + 1, Math.ceil(bb.v * 1.1)), from: bb.v};
    }
    const bb = best.get(top[0]), step = U() === 'kg' ? 2.5 : 5;
    return {ex: bb.name, target: Math.ceil(bb.v * 1.025 / step) * step, from: Math.round(bb.v)};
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
  let b; try { b = curBoss(); if (b && exerciseKey(b.ex) !== exerciseKey(name)) b = monthBoss(); } catch (e) { return ''; }
  if (!b || b.ty === 'c' || b.ty === 's' || exerciseKey(b.ex) !== exerciseKey(name)) return '';
  const a = S.active;
  if (b.done || (a && a.bossHit)) return `<div class="bossline dead">${ic('skull', 14)} <b>${esc(b.name)}</b> · ${T('vaincu ✓', 'defeated ✓')}</div>`;
  const e = a && ei != null ? a.exercises[ei] : null, opts = b.ty === 'r' ? [{w: '', r: b.target}] : bossSets(b.target, e && e.target ? e.target.reps : '');
  const hpN = bossHpPts(b, Math.max(b.cur || 0, a && a.bossBest || 0)), phN = bossPhase(hpN), fx = a && a.bossFx && Date.now() - a.bossFx.t < 1200 ? a.bossFx : null;
  const mini = `<div class="bmini">${bossImg(b, (fx ? 'hit ' : '') + phN)}<div style="flex:1;min-width:0"><div class="goal bossbar" style="margin:0 0 3px"><div style="width:${hpN / 10}%"></div></div><div class="small muted">${hpN} / 1 000 ${T('PV', 'HP')}${phN ? ` · <b style="color:#ff4d4d">${bossPhaseTxt(phN)}</b>` : ''}</div></div>${fx ? (fx.d > 0 ? `<span class="bdmg">−${fx.d} ${T('PV', 'HP')}</span>` : `<span class="bdmg blk">${T('Bloqué', 'Blocked')}</span>`) : ''}</div>`;
  const o0 = opts[0] || {}, aim = o0.w === '' || o0.w == null ? `${o0.r} reps` : `${o0.w} × ${o0.r}`;
  return `<details class="bossline bossfold"${a && a.bossOpen ? ' open' : ''}><summary data-act="boss-fold">${ic('skull', 14)} <b>${T('Boss', 'Boss')} ${b.no}</b> · ${T('vise', 'aim for')} <b>${esc(aim)}</b> <span class="muted">· ${hpN} / 1 000 ${T('PV', 'HP')}</span></summary>${mini}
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
function bossKill(b) { /* boss 1 ou 2 abattu pendant la séance ; la récompense se choisit après (trkRew) */
  confetti();
  if (S.settings.sound !== false) { ensureAudio(); setTimeout(() => beep(true), 30); }
  haptic([120, 80, 120, 80, 400]);
  modal(`<div class="bosskill"><div class="sysh">[ ${T('BOSS VAINCU', 'BOSS DEFEATED')} ]</div><div class="trkko">${bossImg(b)}</div><h2 style="margin:4px 0 6px">${esc(b.name)}</h2>
    <p class="small" style="margin:0 0 6px">${T('Tu l\'as abattu au', 'You took it down on')} <b>${esc(b.ex)}</b>.</p>
    <p class="small muted" style="margin:0 0 14px">${b.no === 1 ? T('Un deuxième boss apparaît à la fin de ta séance. Ta récompense t\'attend aussi.', 'A second boss shows up when you finish your workout. Your reward will be waiting too.') : T('Il reste le boss du mois : chaque jour d\'entraînement l\'affaiblit. Ta récompense t\'attend à la fin de ta séance.', 'Only the boss of the month is left: every training day weakens it. Your reward is waiting at the end of your workout.')}</p>
    <button class="btn primary block" data-act="close">${T('Continuer', 'Continue')}</button></div>`);
}
