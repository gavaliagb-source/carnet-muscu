/* ---------- Gage : le perdant d'un défi a 7 jours pour le faire (des gages que tout le monde peut faire) ---------- */
const GG = { // [nom, quantité, exercice reconnu dans tes séances, en secondes?]
  pu10: [['10 pompes', '10 push-ups'], 10, /pompe|push ?-?up/], pu20: [['20 pompes', '20 push-ups'], 20, /pompe|push ?-?up/], sq30: [['30 squats', '30 squats'], 30, /squat/], lu20: [['20 fentes', '20 lunges'], 20, /fente|lunge/],
  bu10: [['10 burpees', '10 burpees'], 10, /burpee/], pl60: [['1 min de gainage', '1 min plank'], 60, /planche|plank|gainage/, 1], no: [['Pas de gage', 'No forfeit'], 0]};
const GG_PICK = ['no', 'pu10', 'pu20', 'sq30', 'lu20', 'bu10', 'pl60'];
const GG_DAYS = 7;
/* 12.300.0 : gage écrit par le joueur (c.gx), validé sur l'honneur : rangé dans GG sous « x:texte » */
const ggX = t => { const k = 'x:' + t; GG[k] = GG[k] || [[t, t], 1]; return k; }, ggOwn = g => String(g).startsWith('x:');
const ggOf = c => c && c.gx ? ggX(c.gx) : c && GG[c.g] && c.g !== 'no' ? c.g : '';
const ggName = g => T(GG[g][0][0], GG[g][0][1]);
const ggUntil = c => +new Date(c.until) + GG_DAYS * 864e5;
function ggProg(g, a, b, id) {
  if (id && (S.gageSelf || {})[id]) return GG[g][1]; // ancien bouton « Je l'ai fait »
  const add = id ? +(S.gageAdd || {})[id] || 0 : 0; // ce que la personne a écrit dans la case du gage (sur l'honneur)
  const H = S.history.filter(h => { const t = +new Date(h.date); return t >= a && t < b; });
  if (GG[g][2]) { const re = GG[g][2], sec = GG[g][3]; let n = 0; H.forEach(h => h.exercises.forEach(e => { if (!re.test(norm(e.name))) return; work(e.sets).forEach(x => { if (sec ? x.u === 's' : x.u !== 's' && x.u !== 'c') n += +x.r || 0; }); })); return n + add; }
  return 0;
}
const ggFmt = (g, v) => ggOwn(g) ? '' : GG[g][3] ? `${Math.min(v, GG[g][1])}/${GG[g][1]} s` : `${Math.min(v, GG[g][1])}/${GG[g][1]}`;
const ggFriendName = c => { const d = frData[c.other] && frData[c.other].d, f = FRS().list.find(x => x.c === c.other); return (d && d.name) || (f && f.n && f.n !== '…' ? f.n : '') || T('ton ami', 'your friend'); };
function ggMine() { // défis perdus avec un gage : en cours, fait ou raté
  const out = []; chList().forEach(c => { const g = ggOf(c); if (!g || c.st !== 'on' || Date.now() < +new Date(c.until) || Date.now() - +new Date(c.until) > 21 * 864e5) return;
    if (!chFinal(c)) return; const me = chMine(c), th = chTheirs(c); if (th == null || me >= th) return; out.push({c, g, p: ggProg(g, +new Date(c.until), ggUntil(c), c.id), st: (S.gage || {})[c.id] || 0}); });
  return out;
}
const ggPending = () => ggMine().filter(x => !x.st && Date.now() < ggUntil(x.c));
function ggCheck() {
  const G = S.gage = S.gage || {}; let ch = false;
  ggMine().forEach(x => { if (x.st) return; const nm = ggFriendName(x.c);
    if (x.p >= GG[x.g][1]) { G[x.c.id] = 1; ch = true; (S.gageToSend = S.gageToSend || {})[x.c.id] = x.c.other; notifAdd({type: 'gg', key: 'ggm:' + x.c.id, name: nm, txt: T(`Tu as fait ton gage contre ${nm} : ${ggName(x.g)}`, `You did your forfeit against ${nm}: ${ggName(x.g)}`)}); }
    else if (Date.now() >= ggUntil(x.c)) { G[x.c.id] = 2; ch = true; notifAdd({type: 'gg', key: 'ggm:' + x.c.id, name: nm, txt: T(`Gage pas fait contre ${nm} : le défi reste perdu, sans autre pénalité.`, `Forfeit not done against ${nm}: the challenge stays lost, no other penalty.`)}); } });
  Object.keys(G).forEach(k => { if (!chList().some(c => c.id === k)) delete G[k]; });
  if (ch) { save(); try { frQueue(true); } catch (e) {} }
}
const gageSending = new Set();
function ggSendPending() {
  const backlog = S.gageToSend || {};
  for (const [id, recipient] of Object.entries(backlog)) {
    if (gageSending.has(id)) continue;
    const sent = chSend(recipient, {type: 'gage', id});
    if (!sent) continue;
    gageSending.add(id);
    sent.then(ok => {
      if (ok && S.gageToSend?.[id] === recipient) { delete S.gageToSend[id]; saveLocal(); }
    }).finally(() => gageSending.delete(id));
  }
}
function ggTheirs() { // défis que j'ai gagnés : où en est le gage de mon ami
  const out = []; chList().forEach(c => { const g = ggOf(c); if (!g || c.st !== 'on' || Date.now() < +new Date(c.until) || Date.now() - +new Date(c.until) > 21 * 864e5) return;
    const me = chMine(c), th = chTheirs(c); if (th == null || me <= th) return; const d = frData[c.other] && frData[c.other].d, v = d && d.gg && typeof d.gg === 'object' ? +d.gg[c.id] || 0 : 0;
    out.push({c, g, st: v === 1 || v === 2 ? v : 0, cam: d && Array.isArray(d.gv) ? (d.gv.includes(c.id) ? 1 : 2) : 0, nm: ggFriendName(c)}); });
  return out;
}
function ggScan() { ggTheirs().forEach(x => { if (x.st === 1) notifAdd({type: 'gg', key: 'ggt:' + x.c.id, name: x.nm, txt: T(`${x.nm} a fait son gage : ${ggName(x.g)}`, `${x.nm} did their forfeit: ${ggName(x.g)}`)}); else if (x.st === 2) notifAdd({type: 'gg', key: 'ggt:' + x.c.id, name: x.nm, txt: T(`${x.nm} n'a pas fait son gage (${ggName(x.g)})`, `${x.nm} did not do their forfeit (${ggName(x.g)})`)}); }); }
function ggRows() {
  const left = c => Math.max(1, Math.ceil((ggUntil(c) - Date.now()) / 864e5)), mine = ggMine().filter(x => !x.st && Date.now() < ggUntil(x.c)), th = ggTheirs().filter(x => Date.now() - ggUntil(x.c) < 3 * 864e5);
  const own = x => `<div class="chrow ggrow"><div class="row between small" style="gap:8px"><b>${T('Ton gage', 'Your forfeit')}${CLN()} ${esc(ggName(x.g))}</b><span class="muted" style="flex:none">${left(x.c)} ${T('j', 'd')}</span></div><div class="small muted" style="margin-top:4px">${T(`Vaincu par ${esc(ggFriendName(x.c))}. Validé sur l’honneur.`, `Beaten by ${esc(ggFriendName(x.c))}. On your honor.`)}</div><button class="btn primary block" style="margin-top:8px" data-act="gg-done" data-id="${esc(x.c.id)}">${T('Gage accompli', 'Forfeit done')}</button></div>`;
  return mine.map(x => ggOwn(x.g) ? own(x) : `<div class="chrow ggrow"><div class="row between small"><b>${T('Ton gage', 'Your forfeit')}${CLN()} ${esc(ggName(x.g))}</b><span class="muted">${left(x.c)} ${T('j', 'd')}</span></div><div class="chbar"><div style="width:${Math.round(Math.min(1, x.p / GG[x.g][1]) * 100)}%"></div></div><div class="small muted">${T(`Vaincu par ${esc(ggFriendName(x.c))}`, `Beaten by ${esc(ggFriendName(x.c))}`)} · ${ggFmt(x.g, x.p)}</div>${GG[x.g][2] ? `${ggCamOk() ? `<button class="btn primary block" style="margin-top:8px" data-act="ggc-open" data-id="${esc(x.c.id)}">${ic('camera', 18)} ${T('Le faire devant la caméra', 'Do it on camera')}</button><div class="small muted" style="margin-top:4px">${T('L’appli compte tes répétitions et valide ton gage automatiquement.', 'The app counts your reps and completes your forfeit automatically.')}</div><details class="ggman"><summary class="small muted">${T('Je ne peux pas me filmer', 'I can’t use the camera')}</summary>` : ''}<div class="row" style="gap:8px;margin-top:8px;align-items:center"><input type="number" inputmode="numeric" min="1" max="999" id="gga-${esc(x.c.id)}" placeholder="${GG[x.g][3] ? T('secondes', 'seconds') : T('combien?', 'how many?')}" style="flex:1;min-width:0" data-noic><button class="btn sm primary" data-act="gg-add" data-id="${esc(x.c.id)}">${T('Ajouter', 'Add')}</button></div><div class="small muted" style="margin-top:4px">${T('Écris ce que tu as fait (tu peux y aller en plusieurs fois). Ce que tu notes dans une séance compte aussi.', 'Enter what you did (you can split it up). What you log in a workout counts too.')}</div>${ggCamOk() ? '</details>' : ''}` : ''}</div>`).join('')
    + th.map(x => `<div class="chrow ggrow"><div class="row between small"><b>${esc(x.nm)}${CLN()} ${esc(ggName(x.g))}</b><span class="${x.st === 1 ? 'okc' : 'muted'}">${x.st === 1 ? T('Gage fait', 'Done') : x.st === 2 ? T('Pas fait', 'Not done') : T('Gage en cours', 'In progress')}</span></div>${x.st === 1 && x.cam ? `<div class="small ${x.cam === 1 ? 'okc' : 'muted'}">${x.cam === 1 ? `${ic('camera', 14)} ${T('Vérifié par la caméra', 'Verified by camera')}` : T('Fait sans caméra', 'Done without camera')}</div>` : `<div class="small muted">${T('Tu as gagné ce défi : ton ami doit faire son gage.', 'You won this challenge: your friend owes a forfeit.')}</div>`}</div>`).join('');
}
/* Gage : il s’ajoute en haut de la prochaine séance. Cocher la série compte dans sa progression. */
const GG_EX = {pu10: ['Pompes', 'Push-ups'], pu20: ['Pompes', 'Push-ups'], sq30: ['Squats au poids du corps', 'Bodyweight squats'], lu20: ['Fentes', 'Lunges'], bu10: ['Burpees', 'Burpees'], pl60: ['Gainage', 'Plank']};
function ggInject(a) {
  try {
    if (!a || a.cl || !Array.isArray(a.exercises)) return;
    const x = ggPending().find(y => GG_EX[y.g] && y.p < GG[y.g][1]); if (!x || a.exercises.some(e => e.gg)) return;
    const left = GG[x.g][1] - x.p, nm = ggFriendName(x.c), tm = !!GG[x.g][3], name = T(GG_EX[x.g][0], GG_EX[x.g][1]);
    const set = {w: '', r: '', ph: String(left), done: false}; if (tm) set.u = 's';
    a.exercises.unshift({name, orig: name, n0: 1, n0w: 1, note: T(`Gage contre ${nm}`, `Forfeit against ${nm}`), gg: x.c.id, timed: tm || undefined, target: {name, sets: 1, reps: String(left), timed: tm || undefined}, sets: [set]});
    setTimeout(() => toast(T(`Ton gage est en haut de la séance : ${tm ? fmtSec(left) : left + ' ' + GG_EX[x.g][0].toLowerCase()}. Coche la série pour l’accomplir.`, `Your forfeit is at the top of the workout: ${tm ? fmtSec(left) : left + ' ' + GG_EX[x.g][1].toLowerCase()}. Check the set to complete it.`)), 600);
  } catch (e) {}
}
/* Sur le profil d'un ami : les gages entre vous deux */
function ggWith(c) {
  const mine = ggMine().filter(x => x.c.other === c && !x.st && Date.now() < ggUntil(x.c)), th = ggTheirs().filter(x => x.c.other === c && Date.now() - ggUntil(x.c) < 3 * 864e5);
  if (!mine.length && !th.length) return '';
  const st = v => v === 1 ? `<span class="okc">${T('Gage accompli', 'Forfeit completed')}</span>` : v === 2 ? `<span style="color:var(--bad)">${T('Non accompli', 'Not completed')}</span>` : `<span class="muted">${T('Gage en attente', 'Forfeit pending')}</span>`;
  return `<div class="card" style="margin-top:10px;padding:10px 12px">${mine.map(x => `<div class="row between small"><b>${T('Ton gage', 'Your forfeit')}${CLN()} ${esc(ggName(x.g))}</b><span class="muted">${ggFmt(x.g, x.p)}</span></div>`).join('')}${th.map(x => `<div class="row between small"><b>${T('Son gage', 'Their forfeit')}${CLN()} ${esc(ggName(x.g))}</b>${st(x.st)}</div>`).join('')}</div>`;
}
function chRecent(exclude) {
  const now = Date.now(), all = chList(), pending = new Set(ggPending().map(x => x.c.id));
  const R = all.filter(c => {
    const end = +new Date(c.until);
    if (c.id === exclude || c.st !== 'on' || now < end) return false;
    if (pending.has(c.id)) return true;
    return now - end < 5 * 864e5 && !all.some(x => x.id !== c.id && x.other === c.other &&
      +new Date(x.c0) > end && (x.st === 'on' || x.st === 'wait'));
  });
  return R.map(c => { const me = chMine(c), th = chTheirs(c), nm = ggFriendName(c), kn = esc(chName(c));
    const res = th == null ? T('résultat en attente', 'result pending') : me > th ? `<b style="color:var(--ok)">${T('Gagné', 'Won')}</b>` : me < th ? `<b style="color:var(--warm)">${T('Perdu', 'Lost')}</b>` : T('Égalité', 'Tie');
    return `<div class="chrow" data-challenge-id="${esc(c.id)}"><div class="row between small"><b>${kn}</b><span>${res}</span></div><div class="row between small" style="margin-top:4px;gap:8px;align-items:center"><span class="muted">${T('contre', 'vs')} ${esc(nm)} · ${chFmt(c, me)} / ${chFmt(c, th)}</span><button class="btn sm${me < th ? ' primary' : ''}" data-act="ch-new" data-c="${esc(c.other)}" data-k="${esc(c.k)}" data-g="${esc(c.g || 'no')}">${T('Revanche', 'Rematch')}</button></div>${ggCardAction(c)}</div>`; }).join('');
}
/* Alertes pendant un défi : ton ami te dépasse, ou tu reprends la tête */
function chLeadCheck() {
  const L = S.chLead = S.chLead || {}; let ch = false;
  chList().forEach(c => { if (c.st !== 'on' || Date.now() >= +new Date(c.until)) return; const th = chTheirs(c); if (th == null) return; const me = chMine(c), v = me > th ? 1 : me < th ? -1 : 0, was = L[c.id], nm = ggFriendName(c), kn = c.k === 'race' ? crName(c) : T(...CH_KINDS[c.k][0]).toLowerCase();
    if (was === 1 && v === -1) { notifAdd({type: 'chl', key: 'chl:' + c.id + ':' + Date.now(), name: nm, txt: T(`${nm} vient de te dépasser (${kn}) : ${chFmt(c, th)} contre ${chFmt(c, me)}`, `${nm} just passed you (${kn}): ${chFmt(c, th)} vs ${chFmt(c, me)}`)}); toast(T(`⚔️ ${nm} vient de te dépasser dans votre défi!`, `⚔️ ${nm} just passed you in your challenge!`), true, false); }
    if (was === -1 && v === 1) notifAdd({type: 'chl', key: 'chl:' + c.id + ':' + Date.now(), name: nm, txt: T(`Tu as repris la tête contre ${nm} (${kn})`, `You took the lead back against ${nm} (${kn})`)});
    if (v !== was && v !== 0) { L[c.id] = v; ch = true; }
    if (chDays(c) > 1 && +new Date(c.until) - Date.now() < 864e5 && !L['w' + c.id]) { L['w' + c.id] = 1; ch = true; notifAdd({type: 'chl', key: 'chw:' + c.id, name: nm, txt: v > 0 ? T(`Plus que 24 h contre ${nm} (${kn}) : tu mènes, tiens bon!`, `24 h left vs ${nm} (${kn}): you lead, hold on!`) : v < 0 ? T(`Plus que 24 h contre ${nm} (${kn}) : il te faut ${chFmt(c, th)} pour passer devant!`, `24 h left vs ${nm} (${kn}): you need ${chFmt(c, th)} to take the lead!`) : T(`Plus que 24 h contre ${nm} (${kn}) : égalité parfaite!`, `24 h left vs ${nm} (${kn}): dead even!`)}); } });
  Object.keys(L).forEach(k => { if (!chList().some(c => c.id === k.replace(/^w/, ''))) { delete L[k]; ch = true; } });
  if (ch) saveLocal();
}
/* 12.127.0 : message de boîte de réception à identifiant imposé par les règles : <expéditeur>_<minuit UTC en ms>_<0 à 9>
   (10 messages par jour d'un joueur à un autre). Un numéro déjà pris (autre appareil) est refusé : on essaie le suivant. */
const INBOX_OPEN = ['req', 'add', 'acc', 'pt']; /* les seuls messages qu'un joueur peut recevoir de quelqu'un qui n'est pas dans sa liste d'amis (règles, audit du 2026-12-25) */
async function inboxAdd(to, data) {
  /* Tout le reste exige d'être dans la liste d'amis du destinataire. S'il ne m'a pas encore ajouté, sa fiche m'est refusée (f.err) : pas dix essais pour dix refus. */
  if (!INBOX_OPEN.includes(data.type)) { const f = (FRS().list || []).find(x => x.c === 'fb:' + to); if (f && f.err === 'permission-denied') throw new Error('inbox-not-friend'); }
  const me = data.from, now = Date.now(), day0 = Math.floor(now / 864e5) * 864e5, k = 'rl-inb', key = to + '_' + day0;
  let M = {}; try { M = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) {}
  for (const x of Object.keys(M)) if (!x.endsWith('_' + day0)) delete M[x];
  const days = [day0]; if (now - day0 < 6e5) days.push(day0 - 864e5); else if (day0 + 864e5 - now < 6e5) days.push(day0 + 864e5); /* horloge un peu décalée près de minuit UTC */
  const keep = () => { try { localStorage.setItem(k, JSON.stringify(M)); } catch (e) {} };
  const n0 = M[key] || 0; let last = null;
  for (const d of days) for (let n = d === day0 ? (M[key] || 0) : 0; n < 10; n++) {
    try { await fbDb().collection('inbox').doc(to).collection('m').doc(me + '_' + d + '_' + n).set(data); if (d === day0) M[key] = n + 1; keep(); return true; }
    catch (e) { last = e; if (!/permission|insufficient/i.test(String((e && (e.code || e.message)) || ''))) throw e; }
  }
  /* Aucun envoi réussi aujourd'hui et tout est refusé : il ne m'a pas dans ses amis. On ne ferme pas la journée, sinon plus rien ne partait même après qu'il a accepté. */
  if (!n0 && !INBOX_OPEN.includes(data.type)) throw new Error('inbox-not-friend');
  M[key] = 10; keep(); throw last || new Error('inbox-full');
}
function inboxPayload(from, name, message, date = new Date()) {
  const fields = {ch: ['id', 'k'], cha: ['id', 'k'], chn: ['id', 'k'], chx: ['id', 'e'], chr: ['id', 'k'], gage: ['id'],
    gi: ['gid', 'gn'], go: ['rn'], add: [], req: ['h'], acc: ['h'], cheer: ['e'], ty: [], sh: ['id', 'k', 'n'], pt: ['k']};
  const {type} = message;
  if (!Object.hasOwn(fields, type)) throw new Error('Unknown inbox message');
  const payload = {from, type, name: String(name || '').slice(0, 60).replace(/[\uD800-\uDBFF]$/, ''), t: date.toISOString()};
  for (const key of fields[type]) if (typeof message[key] === 'string') payload[key] = message[key];
  return payload;
}
function chSend(c, m) {
  const u = fbMe();
  if (!u || !fbIs(c)) return;
  return inboxAdd(c.slice(3), inboxPayload(u.uid, myNm(), m))
    .then(() => true, () => false);
}
const CH_PRE = [
  ['race', ['Premier à…', 'First to…'], ['Premier à 1000 pompes, à 20 km… La caméra compte pour toi.', 'First to 1000 push-ups, 20 km… The camera counts for you.']],
  ['prog', ['Progression', 'Progress'], ['Bats ta propre moyenne en pourcentage.', 'Beat your own average by percentage.']],
  ['duel', ["Duel d’énergie", 'Energy duel'], ['La musculation, le cardio et les étirements rapportent tous de l’énergie.', 'Strength, cardio and stretching all count for energy.']],
  ['sess', ['Régularité', 'Consistency'], ['Le plus de jours actifs. Une petite marche ne compte pas.', 'Most active days. A short walk doesn’t count.']]
];
function chNew(pre, k, g) { useMark('ch');
  const fr = FRS();
  if (!frOn()) { toast(T('💡 Active d\'abord le partage pour lancer un défi', '💡 Turn on sharing first to start a challenge')); return; }
  if (chActive() >= CH_ACT) { toast(T(`Tu as déjà ${CH_ACT} défis en cours : termine-en un avant d'en lancer un autre.`, `You already have ${CH_ACT} challenges running. Finish one before starting another.`)); return; }
  chDraft = {f: pre || fr.list.find(f => !f.gone)?.c, k: CH_CREATE.includes(k) ? k : 'race', x: 'push', n: 300, gx: '', 
    g: GG_PICK.includes(g) ? g : 'no', d: 7, cu: CH_CREATE.includes(k) && !CH_PRE.some(x => x[0] === k)};
  { const old = k && chList().find(c => c.other === pre && c.k === k); if (old) { chDraft.d = chDays(old); if (old.gx) { chDraft.g = 'x'; chDraft.gx = old.gx; } if (k === 'race') { chDraft.x = old.x; chDraft.n = Math.round(old.n * crK(old) * 10) / 10; } } } /* revanche : mêmes règles */
  modal(`${shHead(`⚔️ ${T('Lancer un défi', 'Start a challenge')}`)}<div id="chbox"></div>`, {id: 'chnew'});
  chPaint();
}
let chDraft = null;
function chRead() { const n = $('#crn'), x = $('#chgx'); if (n) chDraft.n = n.value; if (x) chDraft.gx = x.value; }
function chPaint() {
  const box = $('#chbox'); if (!box || !chDraft) return; const fr = FRS(); chRead();
  box.innerHTML = `<label>${T('Contre qui?', 'Against who?')}</label><div class="chips">${fr.list.filter(f => !f.gone).map(f => `<button class="chip ${chDraft.f === f.c ? 'on' : ''}" data-act="ch-f" data-c="${f.c}">${esc(f.n || '?')}</button>`).join('')}</div>
    <div class="seg chseg" role="group" aria-label="${T('Création du défi', 'Challenge setup')}">
      <button class="chip ${!chDraft.cu ? 'on' : ''}" aria-pressed="${!chDraft.cu}" data-act="ch-tab" data-mode="quick">${T('Rapide', 'Quick')}</button>
      <button class="chip ${chDraft.cu ? 'on' : ''}" aria-pressed="${chDraft.cu}" data-act="ch-tab" data-mode="custom">${T('Personnaliser', 'Customize')}</button></div>
    ${chDraft.cu ? `<label style="margin-top:10px">${T('Type', 'Type')}</label><div class="chips">${CH_CREATE.map(k => {
      const [label, icon] = CH_KINDS[k];
      return `<button class="chip ${chDraft.k === k ? 'on' : ''}" data-act="ch-k" data-k="${k}">${icon ? icon + ' ' : ''}${T(...label)}</button>`;
    }).join('')}</div>` : `<div class="chpre">${CH_PRE.map(([k, title, detail]) =>
      `<button class="${chDraft.k === k ? 'on' : ''}" data-act="ch-k" data-k="${k}"><b>${T(...title)}</b><small>${T(...detail)}</small></button>`).join('')}</div>`}
    ${chDraft.k === 'race' ? crForm() : ''}
    <label style="margin-top:10px">${T('Durée', 'Length')}</label><div class="chips">${chDurations(chDraft.k).map(d => `<button class="chip ${chDraft.d === d ? 'on' : ''}" data-act="ch-d" data-d="${d}">${chDurLbl(d)}</button>`).join('')}</div>
    <label style="margin-top:10px">${T('Le gage du perdant', "The loser's forfeit")}${ib(T('Gage', 'Forfeit'), T(`Le gage est facultatif et se valide sur l’honneur dans les ${GG_DAYS} jours. Ton ami le voit avant d’accepter.`, `The forfeit is optional and can be marked done on your honor within ${GG_DAYS} days. Your friend sees it before accepting.`))}</label><div class="chips">${GG_PICK.map(g => `<button class="chip ${chDraft.g === g ? 'on' : ''}" data-act="ch-g" data-g="${g}">${esc(ggName(g))}</button>`).join('')}<button class="chip ${chDraft.g === 'x' ? 'on' : ''}" data-act="ch-g" data-g="x">${T('Écris ton propre gage', 'Write your own')}</button></div>
    ${chDraft.g === 'x' ? `<input id="chgx" maxlength="60" value="${esc(chDraft.gx)}" placeholder="${T('Ex. : le perdant offre le café', 'E.g. the loser buys coffee')}" style="margin-top:8px" data-noic>` : ''}
    <!-- économie v2 : plus de mises d'Or sur les défis (le gage suffit) -->
    <p class="small muted">${chDraft.k === 'race' ? T('Le premier arrivé gagne. Si personne n’arrive à temps, c’est celui qui en a fait le plus. ', 'First one there wins. If nobody makes it in time, whoever did the most wins. ') : ''}${T(`Ça commence dès que ton ami accepte et dure ${chDurLbl(chDraft.d).toLowerCase()}.` + ' Ton ami le voit dans son onglet Amis à sa prochaine ouverture.', `It starts when your friend accepts and lasts ${chDurLbl(chDraft.d).toLowerCase()}. Your friend sees it in their Friends tab next time they open the app.`)}${GAME() ? T(` Le gagnant prend +${GOLD2.ch} Or (${CH_XPWK} victoires payées par semaine). ${CH_ACT} défis en cours au maximum.`, ` The winner gets +${GOLD2.ch} Gold (${CH_XPWK} paid wins per week). ${CH_ACT} running challenges max.`) : ''}</p>
    <button class="btn primary block" data-act="ch-go">${T('Lancer le défi', 'Start the challenge')}</button>`;
  { const n = $('#crn'); if (n) n.addEventListener('input', () => { chRead(); const d = $('#crd'); if (d) d.innerHTML = crDraftTx(); box.querySelectorAll('[data-act="cr-n"]').forEach(b => b.classList.toggle('on', +b.dataset.n === +chDraft.n)); }); }
}
