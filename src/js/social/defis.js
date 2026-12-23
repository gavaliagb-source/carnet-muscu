/* ---------- Défis entre amis ---------- */
const CH_KINDS = {race: [['Premier à…', 'First to…'], ''], prog: [['Progression : battre ta propre moyenne', 'Progress: beat your own average'], '📈'], duel: [['Duel d\'énergie', 'Energy duel'], '⚔️'], vol: [['Le plus de volume', 'Most volume'], '🏋️'], sess: [['Régularité (séances)', 'Consistency (workouts)'], '📅'], reps: [['Le plus de répétitions', 'Most reps'], '🔁'], mins: [['Minutes de cardio / étirements', 'Cardio / stretching minutes'], '⏱️'], push: [['Le plus de pompes', 'Most push-ups'], '💪'], squat: [['Le plus lourd au squat', 'Heaviest squat'], '🏋️']};
const CH_XPWK = 2, CH_ACT = 3, CH_DUR = [1, 3, 7, 14]; /* victoires payées par semaine, défis actifs à la fois, durées en jours */
const CH_CREATE = ['race', 'prog', 'duel', 'sess', 'vol', 'reps', 'mins'];
const chDurations = k => k === 'race' ? CH_DUR : k === 'sess' ? [3, 7] : [1, 3, 7];
const chDays = c => CH_DUR.includes(+c.d) ? +c.d : 7;
const chDurLbl = d => d === 1 ? T('Éclair 24 h', 'Flash 24 h') : T(`${d} jours`, `${d} days`);
const chActive = () => chList().filter(c => (c.st === 'wait' && c.by === 'me') || (c.st === 'on' && Date.now() < +new Date(c.until))).length;
function chList() { // tous mes défis : ceux que j'ai lancés + ceux reçus (avec leur état : en attente, accepté, refusé)
  const fr = FRS(), no = new Set(fr.chNo || []), ok = fr.chOk || {}, out = [];
  const win = (c, acc, dec) => { const c0 = c.from; if (!c.v) return {...c, c0, st: 'on'}; if (acc) return {...c, c0, st: 'on', from: acc, until: new Date(+new Date(acc) + chDays(c) * 864e5).toISOString()};
    return {...c, c0, st: dec ? 'no' : Date.now() - new Date(c0) > 3 * 864e5 ? 'exp' : 'wait'}; };
  (fr.ch || []).forEach(c => { const d = frData[c.to] && frData[c.to].d; out.push({...win(c, d && d.ca && d.ca[c.id], d && (d.cn || []).includes(c.id)), by: 'me', other: c.to}); });
  fr.list.forEach(f => { const d = frData[f.c] && frData[f.c].d; (d && d.ch || []).forEach(c => { if (c.to === fr.file && !no.has(c.id)) out.push({...win(c, ok[c.id], false), by: f.c, other: f.c}); }); });
  return out.filter(c => CH_KINDS[c.k] && (c.k !== 'race' || crOk(c))).map(crEnd).sort((a, b) => b.c0.localeCompare(a.c0)); // type de défi inconnu (version plus récente) : ignoré au lieu de planter
}
/* Score final de l'ami : on ne tranche un défi que s'il a publié son score APRÈS la fin du défi.
   cpf = liste des défis terminés au moment de sa publication (versions récentes) ; sinon, date de sa fiche (anciennes versions). */
function chFinal(c) {
  if (c.k === 'race' && crLate(c)) return true;
  const d = frData[c.other] && frData[c.other].d; if (!d) return false;
  if (Array.isArray(d.cpf) && d.cpf.includes(c.id)) return true;
  return !!(d.up && String(d.up) > String(c.until));
}
/* Mise en Or : les deux mettent la même somme (gardée de côté), le gagnant prend tout, égalité = chacun reprend sa mise */
const BET_OPTS = [0, 25, 50, 100, 200];
const betOf = c => Math.max(0, Math.min(1000, Math.round(+(c && c.b) || 0)));
function betEsc(id, b) { goldN(); S.gold = goldN() - b; (S.betEsc = S.betEsc || {})[id] = {b, t: Date.now()}; }
function betCheck() {
  const E = S.betEsc || {}; let ch = false;
  Object.entries(E).forEach(([id, x]) => { if (x.done) { if (Date.now() - x.t > 60 * 864e5) { delete E[id]; ch = true; } return; }
    const c = chList().find(y => y.id === id), fin = (k, g, msg) => { x.done = k; if (g) goldAdd('bet|' + id, g); /* clé : payée une seule fois, même sur deux appareils */ ch = true; if (msg) notifAdd({type: 'gg', key: 'bet:' + id, name: '', txt: msg}); };
    if (!c) { if (Date.now() - x.t > 25 * 864e5) fin('ref', x.b, T(`Mise de ${x.b} Or rendue (défi introuvable).`, `${x.b} Gold bet returned (challenge not found).`)); return; }
    if (c.st === 'no' || c.st === 'exp') { fin('ref', x.b, T(`Défi non accepté : tes ${x.b} Or te sont rendus.`, `Challenge not accepted: your ${x.b} Gold is returned.`)); return; }
    if (c.st !== 'on' || Date.now() < +new Date(c.until)) return;
    const me = chMine(c), th = chTheirs(c);
    if (th == null || !chFinal(c)) { if (Date.now() > +new Date(c.until) + 3 * 864e5) fin('ref', x.b, T(`Mise de ${x.b} Or rendue : le score final de ton ami n'est pas arrivé.`, `${x.b} Gold bet returned: your friend's final score never arrived.`)); return; }
    const d = frData[c.other] && frData[c.other].d, paid = c.by !== 'me' || !!(d && d.cb && +d.cb[c.id] === x.b); // l'ami a bien mis sa mise de côté (sinon : ancienne version)
    if (me > th) { if (paid) fin('win', x.b * 2, T(`Défi gagné : tu remportes la mise, +${x.b * 2} Or!`, `Challenge won: you take the pot, +${x.b * 2} Gold!`)); else fin('ref', x.b, T(`Défi gagné! Ton ami n'avait pas mis sa mise (ancienne version) : tes ${x.b} Or te sont rendus.`, `Challenge won! Your friend hadn't put in their bet (old version): your ${x.b} Gold is returned.`)); }
    else if (me < th) fin('lost', 0, T(`Défi perdu : ta mise de ${x.b} Or va à ton ami.`, `Challenge lost: your ${x.b} Gold bet goes to your friend.`));
    else fin('ref', x.b, T(`Égalité : chacun reprend sa mise de ${x.b} Or.`, `Tie: each gets their ${x.b} Gold back.`)); });
  if (ch) save();
}
/* Provocations pendant un défi : un emoji envoyé à ton ami (1 par heure et par défi) */
const CH_TX = ['😤', '💪', '🔥', '😂', '👀', '🐢'];
function chAvMe() { const a = S.settings.avatar; return a ? `<img class="frav sm" src="${esc(a)}" alt="">` : `<span class="frav sm">${esc(((S.settings.name || 'M').trim()[0] || 'M').toUpperCase())}</span>`; }
function chTaunt(id, e) {
  if (!CH_TX.includes(e)) return; const c = chList().find(x => x.id === id); if (!c) return; const X = S.chTx = S.chTx || {};
  if (X[id] && Date.now() - X[id] < 3600e3) { toast(T(`Une provocation par heure : réessaie dans ${Math.ceil((3600e3 - (Date.now() - X[id])) / 60000)} min`, `One taunt per hour: try again in ${Math.ceil((3600e3 - (Date.now() - X[id])) / 60000)} min`)); return; }
  X[id] = Date.now(); saveLocal(); chSend(c.other, {type: 'chx', id, e}); toast(T(`${e} envoyé à ${ggFriendName(c)}`, `${e} sent to ${ggFriendName(c)}`));
}
const chInvites = () => chList().filter(c => c.by !== 'me' && c.st === 'wait');
const chStretch = (a, b) => (S.stretchLog || []).filter(x => { const t = +new Date(x.date); return t >= a && t < b; });
const chPts = (a, b, v) => { let p = 0; S.history.forEach(h => { const t = +new Date(h.date); if (t >= a && t < b) h.exercises.forEach(e => work(e.sets).forEach(x => { p += x.u === 'c' ? (v >= 4 ? wcMin(e.name, x) : +x.r || 0) / 3 : 1; /* 12.300.0 : une marche vaut la moitié d'un cardio */ })); }); chStretch(a, b).forEach(x => { p += (+x.sec || 0) / 180; }); return p; };
function chMine(c) {
  const a = +new Date(c.from), b = +new Date(c.until);
  if (c.k === 'prog') { // effort de la semaine du défi comparé à ta moyenne des 4 semaines d'avant (en %) : juste entre débutants et avancés
    const now = Math.min(Date.now(), b), cur = chPts(a, now, c.v), days = Math.max(1, (now - a) / 864e5), avg = chPts(a - 28 * 864e5, a, c.v) / 4;
    const base = Math.max(avg, 20) * Math.min(1, days / 7); return Math.min(300, Math.round(cur / Math.max(1, base) * 100)); }
  if (c.k === 'race') return crScore(c);
  if (c.k === 'sess' && c.v >= 4) return wcAct(t => t >= a && t < b).size; /* 12.300.0 : des jours actifs, comme le défi de la semaine */
  const hs = S.history.filter(h => { const t = +new Date(h.date); return t >= a && t < b; });
  if (c.k === 'sess') return hs.length + (c.v >= 3 ? chStretch(a, b).length : 0);
  if (c.k === 'mins') {
    const cardio = hs.reduce((total, h) => total + h.exercises.reduce((minutes, e) =>
      minutes + work(e.sets).reduce((m, x) => m + (x.u === 'c' ? (+x.r || 0) : 0), 0), 0), 0);
    return Math.floor(cardio + chStretch(a, b).reduce((minutes, x) => minutes + (+x.sec || 0) / 60, 0));
  }
  if (c.k === 'push') return hs.reduce((t, h) => t + h.exercises.reduce((u, e) => /pompe|push ?-?up/.test(norm(e.name)) ? u + work(e.sets).reduce((v, s) => v + (s.u === 's' || s.u === 'c' ? 0 : (+s.r || 0)), 0) : u, 0), 0);
  if (c.k === 'squat') { let m = 0; hs.forEach(h => h.exercises.forEach(e => { if (/squat/.test(norm(e.name))) work(e.sets).forEach(s => { if (s.u !== 's' && s.u !== 'c' && +s.r > 0) m = Math.max(m, +s.w || 0); }); })); return Math.round(m * (U() === 'kg' ? 1 : 1 / 2.20462) * 10) / 10; }
  if (c.k === 'duel') return Math.floor(chPts(a, b, c.v));
  if (c.k === 'reps') return hs.reduce((t, h) => t + h.exercises.reduce((u, e) => isCardio(e) ? u : u + work(e.sets).reduce((v, s) => v + (s.u === 's' || s.u === 'c' ? 0 : (+s.r || 0)), 0), 0), 0);
  const kg = hs.reduce((t, h) => t + sessVol(h), 0) * (U() === 'kg' ? 1 : 1 / 2.20462); return Math.round(kg);
}
const chTheirs = c => { const d = frData[c.other] && frData[c.other].d; return d && d.cp && d.cp[c.id] != null ? +d.cp[c.id] : c.k === 'race' && crLate(c) ? 0 : null; };
const chFmt = (c, v) => v == null ? '—' : c.k === 'race' ? `${crNum(c, Math.min(v, c.n))} ${crUnit(c)}` : c.k === 'sess' && c.v >= 4 ? T(`${v} ${v > 1 ? 'jours actifs' : 'jour actif'}`, `${v} active day${v === 1 ? '' : 's'}`) : c.k === 'push' ? `${v.toLocaleString(LOC())} ${T('pompes', 'push-ups')}` : c.k === 'squat' ? (v ? `${dec1(U() === 'kg' ? v : v * 2.20462)} ${U()}` : '—') : c.k === 'prog' ? T(`${v} %`, `${v}%`) : c.k === 'duel' ? `${v.toLocaleString(LOC())} ${T('pts d\'énergie', 'energy pts')}` : c.k === 'vol' ? `${Math.round(U() === 'kg' ? v : v * 2.20462).toLocaleString(LOC())} ${U()}` : c.k === 'mins' ? `${v} min` : c.k === 'sess' ? `${v} ${T('séance' + (v > 1 ? 's' : ''), 'workout' + (v !== 1 ? 's' : ''))}` : `${v.toLocaleString(LOC())} reps`;
function chCheck() {
  crTick();
  const now = Date.now(), week = calendarWeekKey(new Date());
  chList().forEach(c => {
    const end = +new Date(c.until);
    if (c.st !== 'on' || now < end || !chFinal(c)) return;
    const me = chMine(c), them = chTheirs(c);
    if (them == null) return;
    const name = ggFriendName(c);
    const result = me > them ? T('Défi gagné', 'Challenge won') : me < them ? T('Défi perdu', 'Challenge lost') : T('Défi à égalité', 'Challenge tied');
    let wonNow = false;
    if (me > them) {
      const paid = (S.xpb || []).filter(x => x.k === 'ch' && (x.xp > 0 || x.g > 0) && calendarWeekKey(new Date(x.d)) === week).length;
      wonNow = giveGold('ch', c.id, paid < CH_XPWK ? GOLD2.ch : 0, '');
    }
    if (now - end > 14 * 864e5) return;
    const gold = (S.xpb || []).find(x => x.k === 'ch' && x.id === c.id)?.g || 0;
    const txt = T(`${result} contre ${name} · ${chFmt(c, me)} / ${chFmt(c, them)}`, `${result} vs ${name} · ${chFmt(c, me)} / ${chFmt(c, them)}`) +
      (gold ? T(` · +${gold} Or`, ` · +${gold} Gold`) : '');
    notifAdd({type: 'gg', key: 'ch-end:' + c.id, chid: c.id, name, txt});
    if (wonNow && GAME()) setTimeout(() => { confetti(); toast(txt, true, false); }, 300);
  });
}
function chHist() {
  const fr = FRS(), H = chList().filter(c => !(c.st === 'on' ? +new Date(c.until) > Date.now() : c.st === 'wait'));
  const nmOf = c => { const d = frData[c.other] && frData[c.other].d; return d ? d.name : (fr.list.find(f => f.c === c.other) || {}).n || '?'; };
  modal(`<div class="row between"><h2 style="margin:0">${T('Historique des défis', 'Challenge history')}</h2><button class="btn sm" data-act="close">✕</button></div>
    ${H.slice(0, 50).map(c => { const kn = esc(chName(c)), nm = esc(nmOf(c));
      if (c.st !== 'on') return `<div class="chrow"><div class="row between small"><b>${kn}</b><span class="muted">${c.st === 'no' ? `${nm} ${T('a refusé', 'declined')}` : T('Expiré (pas de réponse)', 'Expired (no answer)')}</span></div><div class="small muted">${new Date(c.c0).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'})} · ${nm}</div></div>`;
      const me = chMine(c), th = chTheirs(c), res = th == null ? '—' : me > th ? `<b style="color:var(--ok)">${T('Gagné', 'Won')}</b>` : me < th ? T('Perdu', 'Lost') : T('Égalité', 'Tie');
      return `<div class="chrow"><div class="row between small"><b>${kn}</b><span>${res}</span></div><div class="row between small"><span>${T('Moi', 'Me')}${CLN()} <b>${chFmt(c, me)}</b></span><span>${nm} : <b>${chFmt(c, th)}</b></span></div><div class="small muted">${new Date(c.from).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'})} – ${new Date(c.until).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'})}</div></div>`; }).join('') || `<p class="muted">${T('Aucun défi terminé.', 'No finished challenge.')}</p>`}`, {id: 'chhist'});
}
function ggCardAction(c) {
  if (!ggOf(c) || c.st !== 'on' || Date.now() < +new Date(c.until)) return '';
  const entry = ggMine().find(x => x.c.id === c.id);
  if (!entry) return '';
  if (entry.st === 1) return `<div class="small muted">${T('Gage accompli', 'Forfeit done')}</div>`;
  if (entry.st || Date.now() >= ggUntil(c)) return '';
  return `<div class="row between small" style="margin-top:8px"><span>${esc(ggName(entry.g))}</span>${ggCamOk() && GageCount.KIND[entry.g] ? `<button class="btn sm" data-act="ggc-open" data-id="${esc(c.id)}">${ic('camera', 15)} ${T('Le faire', 'Do it')}</button>` : `<button class="btn sm" data-act="gg-done" data-id="${esc(c.id)}">${T('Gage accompli', 'Forfeit done')}</button>`}</div>`;
}
function chCard() {
  const fr = FRS(); if (!fr.list.length) return '';
  const all = chList(), live = c => c.st === 'on' ? +new Date(c.until) > Date.now() : c.st === 'wait';
  const L = all.filter(live), H = all.filter(c => !live(c));
  const focused = H.find(c => c.id === cur().challenge);
  const row = c => {
    const d = frData[c.other] && frData[c.other].d, nm = d ? d.name : (fr.list.find(f => f.c === c.other) || {}).n || '?';
    const kn = esc(chName(c));
    if (c.st === 'wait' && c.by !== 'me') return `<div class="chrow" data-challenge-id="${esc(c.id)}"><div class="small"><b>${esc(nm)}</b> ${T('te lance un défi', 'challenges you')}${CLN()} <b>${kn}</b> · ${chDurLbl(chDays(c)).toLowerCase()}${c.k === 'race' ? crInfo(c) : ''}${GAME() ? ` · +${GOLD2.ch} ${T('Or', 'Gold')}` : ''}${ggOf(c) ? `<br><span class="muted">${T('Gage du perdant', 'Loser\'s forfeit')}${CLN()} <b>${esc(ggName(ggOf(c)))}</b></span>` : ''}${betOf(c) ? `<br><span style="color:#f8cf4a">${goldIc(14)} ${T(`Mise : ${betOf(c)} Or chacun, le gagnant prend ${betOf(c) * 2}`, `Bet: ${betOf(c)} Gold each, winner takes ${betOf(c) * 2}`)}${goldN() < betOf(c) ? ` <span class="muted">· ${T(`tu as ${goldN()} Or`, `you have ${goldN()} Gold`)}</span>` : ''}</span>` : ''}</div><div class="row" style="gap:8px;margin-top:8px"><button class="btn primary sm" style="flex:1" data-act="ch-ok" data-id="${c.id}" ${betOf(c) > goldN() ? 'disabled' : ''}>${T('Accepter', 'Accept')}</button><button class="btn sm" style="flex:1" data-act="ch-no" data-id="${c.id}">${T('Refuser', 'Decline')}</button></div>${c.gx && fbIs(c.by) ? `<button class="linkbtn small" style="color:var(--muted);margin-top:8px" data-act="usr-rep" data-u="${esc(c.by.slice(3))}" data-n="${esc(nm)}" data-x="gage" data-t="${esc(c.gx)}">${T('Signaler ce gage', 'Report this forfeit')}</button>` : ''}</div>`;
    if (c.st !== 'on') return `<div class="chrow" data-challenge-id="${esc(c.id)}"><div class="row between small"><b>${kn}</b><span class="muted">${c.st === 'wait' ? `⏳ ${T('En attente de', 'Waiting for')} ${esc(nm)}` : c.st === 'no' ? `${esc(nm)} ${T('a refusé', 'declined')}` : T('Expiré (pas de réponse)', 'Expired (no answer)')}</span></div></div>`;
    const me = chMine(c), th = chTheirs(c), over = Date.now() >= +new Date(c.until), msl = +new Date(c.until) - Date.now(), left = msl < 864e5 ? `${Math.max(1, Math.ceil(msl / 3600e3))} h` : `${Math.ceil(msl / 864e5)} ${T('j', 'd')}`;
    const lead = th == null ? '' : me > th ? (over ? `<b style="color:var(--ok)">${T('Gagné! 🏆', 'Won! 🏆')}</b>` : `<span style="color:var(--ok)">${T('Tu mènes', 'You lead')}</span>`) : me < th ? (over ? T('Perdu', 'Lost') : `<span style="color:var(--warm)">${esc(nm)} ${T('mène', 'leads')}</span>`) : T('Égalité', 'Tie');
    if (c.k === 'race') return crRow(c, nm, me, th, d);
    const tot = Math.max(1, me + (th || 0));
    const pm = Math.round(me / tot * 100), fd = frData[c.other] && frData[c.other].d;
    return `<div data-challenge-id="${esc(c.id)}" class="chrow chduel${!over && th != null ? (me > th ? ' lead' : me < th ? ' behind' : '') : ''}"><div class="row between small"><b>${kn}</b><span class="muted">${over ? T('terminé', 'over') : left}</span></div>
      <div class="chvs"><span class="chside">${chAvMe()}<b>${chFmt(c, me)}</b><small>${T('Moi', 'Me')}</small></span><span class="chmid"><span class="chtug"><i style="width:${pm}%"></i></span><span class="chvsx">VS</span></span><span class="chside">${fd ? frAv(fd, c.other, 'sm') : `<span class="frav sm">${esc((nm[0] || '?').toUpperCase())}</span>`}<b>${chFmt(c, th)}</b><small>${esc(nm)}</small></span></div>
      ${!over && fbIs(c.other) ? `<div class="chtx">${CH_TX.map(e => `<button data-act="ch-tx" data-id="${c.id}" data-e="${e}">${e}</button>`).join('')}</div>` : ''}
      <div class="row between small" style="margin-top:2px"><span>${lead}${ggOf(c) && !over ? ` <span class="muted">· ${T('gage', 'forfeit')}${CLN()} ${esc(ggName(ggOf(c)))}</span>` : ''}${betOf(c) ? ` <span style="color:#f8cf4a">· ${goldIc(13)} ${betOf(c) * 2}</span>` : ''}</span>${c.by !== 'me' && !over ? `<button class="linkbtn small" data-act="ch-no" data-id="${c.id}">${T('Refuser', 'Decline')}</button>` : ''}</div>${ggCardAction(c)}</div>`;
  };
  return `<div class="card chcard" data-challenges style="margin:0 0 12px"><div class="chh">⚔️ <b>${T('Défis', 'Challenges')}</b></div><button class="btn primary block chgo" data-act="ch-new">${ic('plus', 18)} ${T('Lancer un défi', 'Start a challenge')}</button>
    ${focused ? row(focused) : ''}${ggRows()}${chRecent(focused?.id)}${L.length ? L.map(row).join('') : ''}${H.length ? `<button class="btn sm block" data-act="ch-hist" style="margin-top:8px">${T(`Historique des défis (${H.length})`, `Challenge history (${H.length})`)}</button>` : ''}${L.length ? '' : `<p class="small muted" style="margin:10px 0 0">${T(`Fais la course avec un ami : premier à 1000 pompes, à 20 km, ou ce que tu veux.${GAME() ? ` Le gagnant prend +${GOLD2.ch} Or.` : ''}`, `Race a friend: first to 1000 push-ups, 20 km, or anything you like.${GAME() ? ` The winner gets +${GOLD2.ch} Gold.` : ''}`)}</p>`}</div>`;
}
