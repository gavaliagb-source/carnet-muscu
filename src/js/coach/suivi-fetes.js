/* ===================== Suivi d'objectif : étapes fêtées, vraie réussite, fin honnête =====================
   La grande fête est réservée aux vrais objectifs atteints (ojWin). Si la date passe sans y être, ou si la personne arrête : jamais un écran d'échec,
   mais le chemin fait, ce qui est gagné, et le choix de continuer ou de changer (ojEnd). Après un poids atteint : 4 semaines de maintien proposées.
   Récompenses du mode Aventure : un titre secret et un coffre, seulement pour un objectif d'au moins 4 semaines, au plus une fois toutes les 4 semaines. */
const OJ_MS = () => ({p: 1, s: 1, tour: 1, mi: 1, b: 1});
function ojMsTxt(id) {
  const n = +(String(id).match(/\d+$/) || [0])[0], k = String(id).replace(/\d+$/, '');
  if (k === 'p') return n === 25 ? T('Un quart du chemin', 'A quarter of the way') : n === 50 ? T('La moitié du chemin', 'Halfway there') : T('Les trois quarts du chemin', 'Three quarters of the way');
  if (k === 's') return T(`${n} semaines réussies`, `${n} successful weeks`);
  if (k === 'tour') return n === 1 ? T('Premier tour de ta rotation terminé', 'First lap of your rotation done') : T(`${n} tours de ta rotation terminés`, `${n} laps of your rotation done`);
  if (k === 'mi') return T('Moitié du programme', 'Halfway through the program');
  if (k === 'b') return n === 1 ? T('Premier bilan fait', 'First check-in done') : T(`${n} bilans faits`, `${n} check-ins done`);
  return '';
}
/* Ce qui a été fait depuis le départ */
function ojStats(o) {
  const g = o.g, t = ojToday(), R = SuiviRules, H = S.history.filter(h => dkey(h.date) >= g.a); let pr = new Map(); try { pr = prCounts(); } catch (e) {}
  const P = allPh().slice().sort((a, b) => a.d.localeCompare(b.d)), p0 = P.find(x => x.d >= fdShift(g.a, -21)), p1 = P[P.length - 1];
  let days = 0; try { days = wcDays(g.a, fdShift(t, 1)).size; } catch (e) {}
  return {weeks: Math.max(1, Math.round(R.gap(g.a, t) / 7)), days, prs: H.reduce((a, h) => a + (pr.get(h.id) || 0), 0), ci: ojCis().length, ph: p0 && p1 && p0.id !== p1.id && R.gap(p0.d, p1.d) >= 14 ? [p0, p1] : null};
}
/* Tuiles : du départ à maintenant, selon le type d'objectif */
function ojTiles(o, st) {
  const g = o.g, m = o.m, L = [], add = (l, v, sub) => L.push(`<div><span class="small muted">${l}</span><b>${v}</b>${sub ? `<span class="small muted">${sub}</span>` : ''}</div>`);
  if (g.k === 'poids' && m.cur > 0) { const d = m.cur - g.v0; add(T('Du départ à aujourd’hui', 'From start to today'), `${dec1(g.v0)} → ${dec1(m.cur)} ${U()}`, Math.abs(d) >= .1 ? (d < 0 ? T(`${dec1(-d)} ${U()} en moins`, `${dec1(-d)} ${U()} down`) : T(`${dec1(d)} ${U()} en plus`, `${dec1(d)} ${U()} up`)) : ''); }
  if (g.k === 'maint' && m.cur > 0) add(T('Ton poids', 'Your weight'), `${dec1(m.cur)} ${U()}`, T(`cible ${dec1(g.v)}`, `target ${dec1(g.v)}`));
  if (g.k === 'force') { const L2 = ojExSets(g.ex, g.a), top = L2.reduce((a, x) => !a || ojScore(g, x) > ojScore(g, a) ? x : a, null); if (top) add(esc(exerciseLabel(g.ex)), g.bw ? T(`${top.r} répétitions`, `${top.r} reps`) : `${DN(top.w)} ${U()} × ${top.r}`, T('ta meilleure série', 'your best set')); }
  if (g.k === 'course' && m.cur > 0) add(T('Ta plus longue sortie', 'Your longest outing'), ojNum(g, m.cur), g.v0 > 0 ? T(`départ ${ojNum(g, g.v0)}`, `start ${ojNum(g, g.v0)}`) : '');
  if (g.k === 'regul') add(T('Semaines réussies', 'Weeks done'), String(o.P.okW || 0), T(`à ${g.n} ${g.n > 1 ? 'jours' : 'jour'} par semaine`, `at ${g.n} ${g.n > 1 ? 'days' : 'day'} a week`));
  if (g.k === 'plan') add(T('Séances prévues faites', 'Planned sessions done'), Math.round((o.P.adh == null ? 0 : o.P.adh) * 100) + ' %');
  add(T('Durée', 'Duration'), T(`${st.weeks} ${st.weeks > 1 ? 'semaines' : 'semaine'}`, `${st.weeks} ${st.weeks > 1 ? 'weeks' : 'week'}`));
  add(T('Jours d’entraînement', 'Training days'), String(st.days));
  if (st.prs) add(T('Records battus', 'Records broken'), String(st.prs));
  if (st.ci) add(T('Bilans faits', 'Check-ins done'), String(st.ci));
  return `<div class="ojfacts">${L.join('')}</div>`;
}
const ojPhotos = st => st.ph ? `<div class="ojphs">${st.ph.map((p, i) => `<figure><img data-ph="${p.id}" alt=""><figcaption class="small muted">${i ? T('Maintenant', 'Now') : T('Au départ', 'At the start')} · ${ojD(p.d, {day: 'numeric', month: 'short'})}</figcaption></figure>`).join('')}</div><p class="small muted" style="margin:6px 0 0">${T('Tes photos restent privées : elles ne sont pas dans l’image à partager.', 'Your photos stay private: they’re not in the image you share.')}</p>` : '';
/* Récompense du mode Aventure pour un objectif atteint (null si aucune) */
function ojReward(o) {
  const s = ojS(), t = ojToday(), R = SuiviRules; if (!GAME() || !s || R.gap(o.g.a, t) < 28 || (s.rw && R.gap(s.rw, t) < 28)) return null;
  return {rar: R.gap(o.g.a, t) >= 56 ? 2 : 1, title: !secretHas('obj')};
}
/* La grande réussite */
function ojWin() {
  const o = ojP(); if (!o || !o.P.hit) { ojOpen(); return; } const g = o.g, st = ojStats(o), rw = ojReward(o), per = coachPer();
  const say = g.k === 'poids' ? T('Tu l’as fait, une semaine à la fois. Ce résultat est à toi.', 'You did it, one week at a time. This result is yours.') : g.k === 'maint' ? T('Quatre semaines stables : ton nouveau poids est installé. C’est l’étape que presque tout le monde saute.', 'Four stable weeks: your new weight has settled. It’s the step almost everyone skips.') : g.k === 'force' ? T('La série est faite, pour vrai. Cette force-là reste.', 'The set is done, for real. That strength stays.') : g.k === 'course' ? T('La distance est faite d’un coup. Tu peux le refaire quand tu veux.', 'The distance is done in one go. You can do it again anytime.') : g.k === 'regul' ? T('Tu as tenu, semaine après semaine. C’est devenu une habitude.', 'You held on, week after week. It’s a habit now.') : T('Programme terminé, avec presque toutes les séances faites.', 'Program finished, with nearly every session done.');
  const rwh = rw ? `<div class="ojrw"><span class="small muted">${T('Ta récompense', 'Your reward')}</span><div class="row" style="gap:12px;align-items:center;margin-top:6px">${chestSvg(rw.rar, 48)}<span><b>${rw.rar === 2 ? T('Coffre épique', 'Epic chest') : T('Coffre rare', 'Rare chest')}</b>${rw.title ? `<br><span class="small">${T('Titre gagné : « Parole tenue »', 'Title earned: “Promise kept”')}</span>` : ''}</span></div></div>` : '';
  modal(`${shHead(T('Objectif atteint', 'Goal reached'), esc(ojTitle(g)))}<div class="sbd ojwin">
    <div class="ojwtop">${per ? `<img src="${per.img}" alt="" width="96" height="96">` : `<span class="ojmedal">${ic('trophy', 44)}</span>`}<p class="ojsay">${say}</p></div>
    ${ojPath(o, 1)}${ojTiles(o, st)}${ojPhotos(st)}${rwh}</div>
    <div class="sft"><div class="row" style="gap:8px"><button class="btn" data-act="oj-share">${ic('share', 16)} ${T('Partager', 'Share')}</button><button class="btn primary" style="flex:1" data-act="oj-win-ok">${T('Continuer', 'Continue')}</button></div></div>`, {fs: true, id: 'ojwin', onclose: ojShut});
  try { phFill(); } catch (e) {}
  const au = ojAu(); if (!au.won) { au.won = 1; save(); if (!navigator.webdriver) setTimeout(() => { try { sfx('win'); } catch (e) {} try { confetti(140); } catch (e) {} }, 350); }
}
/* Réussite confirmée : récompense, objectif rangé dans l'historique, puis la suite */
function ojWinOk() {
  const o = ojP(); if (!o || !o.P.hit) return; const s = ojS(), g = o.g, rw = ojReward(o), cur = o.m.cur, kind = g.k, def = {ex: g.ex, ak: g.ak, n: g.n, w: g.w};
  if (rw) { s.rw = ojToday(); const id = 'oj-' + (s.id || uid()); S.chests = S.chests || []; if (!S.chests.some(c => c.id === id)) S.chests.push(chestFill({id, t: Date.now(), open: false, noxp: 1, gi: 1}, rw.rar)); if (rw.title) try { secretGet('obj', T('Titre secret : « Parole tenue »', 'Secret title: “Promise kept”')); } catch (e) {} }
  ojClose('ok'); if (kind === 'poids') { delete S.settings.wGoal; S.settings.obj = 'fit'; delete S.settings.nck; (S.settings.kAdj = S.settings.kAdj || {v: 0}).t = Date.now(); save(); } /* le poids visé est atteint : les calories passent au maintien ; le réglage automatique attend 2 semaines (il prendrait la fin de la perte pour une dépense plus haute) */
  closeAll(); render(); ojAfterWin(kind, cur, def, !!rw);
}
/* Et maintenant? */
let ojAw = null;
function ojAfterWin(kind, cur, def, rw) {
  ojAw = {kind, cur, def};
  const opt = (act, icn, t, sub, main) => `<button class="ojopt${main ? ' main' : ''}" data-act="${act}"><span class="ojoi">${ic(icn, 20)}</span><span><b>${t}</b><span class="small muted">${sub}</span></span>${ic('chevr', 16)}</button>`;
  let h = '';
  if (kind === 'poids') h += opt('oj-aw-maint', 'shield', T('Garder ce poids pendant 4 semaines', 'Hold this weight for 4 weeks'), T('Recommandé. Tes calories remontent au maintien, et ton coach vérifie que ton poids reste stable. C’est ce qui fait durer le résultat.', 'Recommended. Your calories go back up to maintenance, and your coach checks that your weight holds. It’s what makes the result last.'), 1);
  if (kind === 'force' || kind === 'course') h += opt('oj-aw-more', 'zap', T('Viser plus haut', 'Aim higher'), T('Le même objectif, un cran plus loin.', 'The same goal, one notch further.'), 1);
  if (kind === 'regul') h += opt('oj-aw-more', 'repeat', T('Continuer sur ma lancée', 'Keep my streak going'), T('Le même rythme, pour une nouvelle série de semaines.', 'The same rhythm, for a new run of weeks.'), 1);
  h += opt('oj-aw-new', 'target', T('Choisir un nouvel objectif', 'Choose a new goal'), T('Poids, force, cardio ou régularité.', 'Weight, strength, cardio or consistency.'), kind === 'maint' || kind === 'plan');
  modal(`${shHead(T('Et maintenant?', 'What now?'), [kind === 'poids' ? T('Ton poids visé est atteint : tes calories passent au maintien.', 'Your target weight is reached: your calories move to maintenance.') : '', rw ? T('Ton coffre t’attend avec tes coffres.', 'Your chest is waiting with your chests.') : ''].filter(Boolean).join(' '))}<div class="sbd ojnew">${h}<button class="btn block ghost" data-act="close" style="margin-top:10px">${T('Plus tard', 'Later')}</button></div>`, {fs: true, id: 'ojaw', onclose: () => { ojAw = null; ojShut(); }});
}
/* Fin honnête : la date est passée sans y être (stop = la personne arrête elle-même) */
function ojEnd(stop) {
  const o = ojP(); if (!o) return; const g = o.g, P = o.P, s = ojS(), st = ojStats(o), e = SuiviRules.endSum(g, P), t = ojToday(), pc = e.pct;
  if (P.hit && !stop) { ojWin(); return; }
  const big = g.k === 'maint' ? (Math.abs(P.drift || 0) <= (P.band || 0) ? T('Ton poids est resté stable', 'Your weight held steady') : (P.drift > 0 ? T(`Ton poids est remonté de ${dec1(P.drift)} ${U()}`, `Your weight is up ${dec1(P.drift)} ${U()}`) : T(`Ton poids a encore baissé de ${dec1(-P.drift)} ${U()}`, `Your weight dropped another ${dec1(-P.drift)} ${U()}`)))
    : g.k === 'plan' ? T(`Tu as fait ${pc} % des séances prévues`, `You did ${pc}% of the planned sessions`) : g.k === 'regul' ? T(`${P.okW || 0} ${(P.okW || 0) > 1 ? 'semaines réussies' : 'semaine réussie'} sur ${g.w}`, `${P.okW || 0} of ${g.w} ${g.w > 1 ? 'weeks' : 'week'} done`) : T(`Tu as fait ${pc} % du chemin`, `You made it ${pc}% of the way`);
  const say = stop ? T('Tu arrêtes ce suivi. Ce que tu as fait reste fait.', 'You’re stopping this follow-up. What you did stays done.')
    : e.r === 'presque' ? T('Tu es tout près. Avec un peu plus de temps, tu y es.', 'You’re so close. With a little more time, you’re there.')
    : e.r === 'part' ? T('La date est arrivée avant la fin, mais ce chemin-là est fait, et il compte. On peut se donner plus de temps, ou viser autre chose.', 'The date came before the finish, but that part of the road is done, and it counts. We can take more time, or aim for something else.')
    : g.k === 'maint' ? T('Le maintien demande des réglages : c’est normal que ça bouge. On peut le refaire, ou repartir sur un objectif de poids.', 'Maintenance takes tuning: it’s normal for it to move. We can do it again, or go back to a weight goal.')
    : T('Ce n’était peut-être pas le bon moment, ou pas le bon objectif. Ça arrive à tout le monde. On en choisit un qui te ressemble plus.', 'Maybe it wasn’t the right time, or the right goal. It happens to everyone. Let’s pick one that fits you better.');
  let more = '', d2 = '';
  if (!stop && (g.k === 'poids' || g.k === 'force' || g.k === 'course')) { d2 = g.k === 'poids' ? fdShift(t, 7 * ojWeeksFor(o.m.cur || g.v0, g.v).weeks) : fdShift(t, 56); more = `<button class="btn primary block" data-act="oj-keep" data-d="${d2}">${T(`Continuer jusqu’au ${ojD(d2)}`, `Keep going until ${ojD(d2)}`)}</button>`; }
  if (!stop && g.k === 'maint') more = `<button class="btn primary block" data-act="oj-keep" data-d="again">${T('Refaire 4 semaines de maintien', 'Do 4 more maintenance weeks')}</button>`;
  modal(`${shHead(stop ? T('Suivi arrêté', 'Follow-up stopped') : T('On fait le point', 'Let’s take stock'), esc(ojTitle(g)))}<div class="sbd ojwin">
    <div class="ojwtop"><h3 class="ojbig">${big}</h3><p class="ojsay">${say}</p></div>
    ${['poids', 'force', 'course', 'regul'].includes(g.k) ? ojPath(o, 1) : ''}${ojTiles(o, st)}${ojPhotos(st)}</div>
    <div class="sft">${more}<div class="row" style="gap:8px;margin-top:${more ? 8 : 0}px"><button class="btn${more ? '' : ' primary'}" style="flex:1" data-act="oj-end-new">${T('Choisir un autre objectif', 'Choose another goal')}</button><button class="btn" data-act="oj-end-x">${stop ? T('Fermer', 'Close') : T('Arrêter le suivi', 'Stop the follow-up')}</button></div></div>`, {fs: true, id: 'ojend', onclose: ojShut});
  try { phFill(); } catch (e2) {}
  if (stop) ojClose('stop'); /* l'écran reste ouvert avec ce qui a été fait */
}
/* Image à partager : le titre, le chemin, les chiffres. Jamais les photos ni le poids exact d'un objectif de poids (seulement l'écart). */
async function ojShare() {
  const o = ojP(); if (!o) return; const g = o.g, st = ojStats(o), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const bg = '#0d1018', card = '#171b26', txt = '#f4f6fb', mut = '#9aa3b5', acc = cssv('--accent', '#c6f135'), F = (w, sz) => `${w} ${sz}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const fit = (t, max) => { let s0 = String(t); while (s0.length > 1 && x.measureText(s0).width > max) s0 = s0.slice(0, -2) + '…'; return s0; };
  x.fillStyle = bg; x.fillRect(0, 0, W, H); const gr = x.createLinearGradient(0, 0, W, 560); gr.addColorStop(0, '#1d2540'); gr.addColorStop(1, bg); x.fillStyle = gr; x.fillRect(0, 0, W, 560);
  x.fillStyle = mut; x.font = F(600, 40); x.fillText('Runelift', 80, 120);
  x.fillStyle = txt; x.font = F(800, 96); x.fillText(T('Objectif atteint', 'Goal reached'), 80, 290);
  const tt = g.k === 'poids' ? (g.v < g.v0 ? T(`${dec1(g.v0 - (o.m.cur || g.v))} ${U()} en moins`, `${dec1(g.v0 - (o.m.cur || g.v))} ${U()} down`) : T(`${dec1((o.m.cur || g.v) - g.v0)} ${U()} en plus`, `${dec1((o.m.cur || g.v) - g.v0)} ${U()} up`)) : g.k === 'maint' ? T('Poids stable pendant 4 semaines', 'Weight held for 4 weeks') : ojTitle(g);
  x.fillStyle = acc; x.font = F(700, 60); x.fillText(fit(tt, W - 160), 80, 390);
  /* le chemin */
  const py = 560, x0 = 100, x1 = W - 130; x.lineCap = 'round'; x.strokeStyle = acc; x.lineWidth = 18; x.beginPath(); x.moveTo(x0, py); x.lineTo(x1, py); x.stroke();
  [0, .25, .5, .75].forEach(f => { x.fillStyle = bg; x.beginPath(); x.arc(x0 + (x1 - x0) * f, py, 7, 0, Math.PI * 2); x.fill(); });
  x.fillStyle = acc; x.beginPath(); x.arc(x1, py, 30, 0, Math.PI * 2); x.fill(); x.strokeStyle = bg; x.lineWidth = 6; x.beginPath(); x.moveTo(x1 - 9, py + 16); x.lineTo(x1 - 9, py - 16); x.lineTo(x1 + 13, py - 8); x.lineTo(x1 - 9, py); x.stroke();
  /* les chiffres */
  const T2 = [[T('Durée', 'Duration'), T(`${st.weeks} sem.`, `${st.weeks} wk`)], [T('Jours d’entraînement', 'Training days'), String(st.days)], ...(st.prs ? [[T('Records battus', 'Records broken'), String(st.prs)]] : [[T('Bilans faits', 'Check-ins done'), String(st.ci)]])];
  T2.forEach(([l, v], i) => { const bx = 80 + i * 313, by = 700, bw = 293, bh = 230; x.fillStyle = card; x.beginPath(); if (x.roundRect) x.roundRect(bx, by, bw, bh, 28); else x.rect(bx, by, bw, bh); x.fill(); x.fillStyle = txt; x.font = F(800, 76); x.fillText(fit(v, bw - 48), bx + 24, by + 120); x.fillStyle = mut; x.font = F(600, 30); x.fillText(fit(l, bw - 48), bx + 24, by + 180); });
  x.fillStyle = txt; x.font = F(700, 48); x.fillText(fit((S.settings.name || '').trim().split(' ')[0].slice(0, 18) || T('Aventurier', 'Adventurer'), W - 160), 80, 1080);
  x.fillStyle = mut; x.font = F(500, 36); x.fillText(ojD(ojToday(), {day: 'numeric', month: 'long', year: 'numeric'}), 80, 1140); x.fillText('runelift.web.app', 80, H - 80);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) return;
  const r = await shareOut(new File([blob], 'runelift-objectif.png', {type: 'image/png'}), T('Objectif atteint', 'Goal reached')); if (r === 'dl') toast(T('Image enregistrée', 'Image saved'));
}
function ojActFin(act, b) {
  switch (act) {
    case 'oj-win': closeAll(); ojWin(); return true;
    case 'oj-win-ok': ojWinOk(); return true;
    case 'oj-share': ojShare().catch(() => toast(T('Partage impossible pour l’instant', 'Sharing isn’t available right now'))); return true;
    case 'oj-end': closeAll(); ojEnd(false); return true;
    case 'oj-end-new': if (ojOn()) ojClose(); closeAll(); render(); ojNew(); return true;
    case 'oj-end-x': if (ojOn()) ojClose(); closeAll(); render(); return true;
    case 'oj-keep': { const s = ojS(), o = ojP(), d = b.dataset.d; if (!s || !o) return true; if (d === 'again') { s.a = ojToday(); s.d = fdShift(s.a, (+s.w || 4) * 7); delete ojAu().won; } else if (/^\d{4}-\d\d-\d\d$/.test(d || '')) ojReline(d); ojTickSig = ''; RC = {}; save(); try { coachRs(); } catch (e) {} closeAll(); render(); toast(T('On continue', 'We keep going')); return true; }
    case 'oj-aw-maint': { const A = ojAw; if (!A) return true; ojStart({k: 'maint', v: Math.round(A.cur * 10) / 10, u: U(), w: 4}); closeAll(); render(); toast(T('Maintien : 4 semaines pour installer ton nouveau poids', 'Maintenance: 4 weeks to settle your new weight')); setTimeout(() => { try { ojOpen(); } catch (e) {} }, 250); return true; }
    case 'oj-aw-more': { const A = ojAw; if (!A) return true; closeAll(); if (A.kind === 'regul') { ojStart({k: 'regul', n: A.def.n, w: A.def.w, a: ojToday(), d: ''}); render(); toast(T('C’est reparti', 'Here we go again')); return true; } ojNew(); if (ojN) { ojN.k = A.kind; ojN.step = 2; ojN.ex = A.def.ex || ''; ojN.ak = A.def.ak || 'run'; ojN.v = 0; ojNewDraw(); } return true; }
    case 'oj-aw-new': closeAll(); ojNew(); return true;
  }
  return false;
}
