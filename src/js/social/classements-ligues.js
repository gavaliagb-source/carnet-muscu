/* ===================== Classement mondial (optionnel) ===================== */
let lbData = null, lbTab = 'xp', lbAt = 0;
const LB_N = 50, LB_TTL = 10 * 60000, LBKEY = 'cm-lb';
const lbCache = () => { try { return JSON.parse(localStorage.getItem(LBKEY) || '{}'); } catch (e) { return {}; } };
let lbLastOk = 0, lbRetryT = 0;
const fsNow = () => firebase.firestore.FieldValue.serverTimestamp(); // heure du serveur : les règles s'en servent pour espacer les écritures
/* Écriture avec horodatage serveur ; si les règles publiées ne connaissent pas encore « ts », on réessaie sans (transition en douceur) */
async function fsSetTs(ref, o, merge = false) {
  const write = data => merge ? ref.set(data, {mergeFields: Object.keys(data)}) : ref.set(data);
  const {ts, ...rest} = o;
  if (window.fsNoTs) return write(rest);
  try { return await write(o); }
  catch (e) {
    if (!('ts' in o)) throw e;
    await write(rest);
    window.fsNoTs = 1;
  }
}
/* Loi 25, confidentialité par défaut (2026-12-23) : avant, tout le monde était inscrit au classement mondial sans rien faire.
   Une seule fois : ceux qui n'ont pas choisi eux-mêmes (pas de lbJ) sortent, et leur fiche publique lb/{uid} est effacée dès qu'ils sont connectés.
   « Rejoindre les ligues » (lb-on) met lbJ. */
function lbMig() { lbMigS(S); }
async function lbClean() {
  lbMig(); if (!S.settings.lbDel || S.settings.lbOn) { if (S.settings.lbOn) delete S.settings.lbDel; return; }
  try { const u = typeof firebase !== 'undefined' && firebase.apps.length && firebase.auth().currentUser; if (!u) return;
    await fbDb().collection('lb').doc(u.uid).delete(); delete S.settings.lbDel; try { localStorage.removeItem(LBKEY); } catch (e) {} lbData = null; save(); } catch (e) {}
}
setTimeout(() => { try { lbClean(); } catch (e) {} }, 6000);
async function lbPush() {
  if (Date.now() - lbLastOk < 65e3) { clearTimeout(lbRetryT); lbRetryT = setTimeout(lbPush, 66e3 - (Date.now() - lbLastOk)); return; } // les règles refusent plus d'une écriture par minute
  lbMig(); /* Loi 25 art. 9.1 (2026-12-23) : le classement mondial et les ligues se rejoignent par choix (« Rejoindre les ligues ») */
  if (!S.settings.lbOn || !GAME() || mdrBan()) return; const u = typeof firebase !== 'undefined' && firebase.apps.length && firebase.auth().currentUser; if (!u) return;
  const h = hunter(), wk = S.history.filter(x => Date.now() - new Date(x.date) < 7 * 864e5).length;
  const base = {n: (myNm().replace(/^@/, '') || T('Aventurier', 'Adventurer')).slice(0, 24), l: h.lvl, p: h.p || 0, rk: h.rk, xp: Math.round(h.raw || h.xp), w: wk, f: myFrame() || '', e: myCos('emblem') || '', t: new Date().toISOString(), ts: fsNow(), ...lgFields()}, gf = glbFields();
  try { await fsSetTs(fbDb().collection('lb').doc(u.uid), {...base, ...gf}); lbLastOk = Date.now(); } catch (e) { if (Object.keys(gf).length) { window.glbNo = 1; try { await fsSetTs(fbDb().collection('lb').doc(u.uid), base); lbLastOk = Date.now(); } catch (e2) { fbErr(e2, 'lbPush'); } } else fbErr(e, 'lbPush'); }
}
async function lbLoad(force) {
  const C = lbCache(), c = C[lbTab];
  if (!force && c && Date.now() - c.at < LB_TTL) { if (!lbData) { lbData = Array.isArray(c.d) ? c.d.map(safeLb) : []; lbAt = c.at; if (cur().v === 'world' || (onGV() && S.settings.gTab === 'rank')) render(); } return; } // gardé 10 min sur le téléphone : 0 lecture
  if (!force && lbData && Date.now() - lbAt < LB_TTL) return;
  const u = await fbSignIn(false).catch(() => null); if (!u) { if (!lbData) { lbData = {err: 'login'}; if (onGV()) render(); } return; }
  try { const qs = await fbDb().collection('lb').orderBy(lbTab, 'desc').limit(LB_N).get(); lbData = qs.docs.map(d => safeLb({id: d.id, ...d.data()})); lbAt = Date.now(); C[lbTab] = {at: lbAt, d: lbData}; try { localStorage.setItem(LBKEY, JSON.stringify(C)); } catch (e) {} } catch (e) { fbErr(e, 'lbLoad'); lbData = {err: e.code || e.message}; }
  if (cur().v === 'world' || cur().v === 'ranks' || cur().v === 'gleague') render();
}

/* ===================== Ligues de la semaine (comme Duolingo) =====================
   Chaque semaine, les aventuriers du classement mondial sont groupés par ligue. XP de la semaine seulement.
   Le haut 20 % monte, le bas 20 % descend (dès 5 actifs). Données dans lb/{uid} : lk/lx = semaine en cours, pk/px = semaine passée. */
const LG = [['Bronze', 'Bronze', '#cd7f32'], ['Argent', 'Silver', '#cbd5e1'], ['Or', 'Gold', '#f5c542'], ['Platine', 'Platinum', '#67e8f9'], ['Diamant', 'Diamond', '#a78bfa'], ['Maître', 'Master', '#f472b6'], ['Légende', 'Legend', '#ef4444']];
const LG_CUT = .2, LG_MIN = 5, LG_SIZE = 30, LG_XP_MAX = 12000, LB_XP_MAX = 5e6; // au-delà : score impossible, écarté (et refusé par les règles) // groupes de 30 au plus : avec des milliers de joueurs, chaque ligue a plusieurs groupes
const lgS = () => (S.lg = S.lg || {t: 0, wk: calendarWeekKey(new Date()), best: 0, h: []});
const lgKey = (wk, t, g) => wk + ':' + t + (g ? ':' + g : ''); // groupe 0 = ancienne clé, pour rester compatible
const lgG = (L, wk) => L.gw === wk ? +L.g || 0 : 0;
/* Entrée dans un groupe pour la semaine : dans l'ordre d'arrivée (compteur lg/{semaine_ligue}), 30 par groupe */
let lgJoining = false;
async function lgJoin() {
  if (!S.settings.lbOn || !GAME() || lgJoining) return; const L = lgS(), wk = calendarWeekKey(new Date()); if (L.wk !== wk || L.gw === wk) return;
  const u = await fbSignIn(false).catch(() => null); if (!u) return; lgJoining = true;
  try {
    /* Audit du 2026-12-25 (S5) : un joueur ne compte qu'une fois par semaine et par ligue. Une fiche témoin (lg/{semaine_ligue}/j/{moi}) est écrite avec le
       compteur dans la même opération et garde mon rang d'arrivée : sur un autre appareil, je retrouve le même groupe sans faire monter le compteur.
       Les règles finiront par refuser un compteur qui monte sans elle. L.j retient mes fiches témoins, pour les effacer avec le compte. */
    const lid = wk + '_' + L.t, ref = fbDb().collection('lg').doc(lid), mark = ref.collection('j').doc(u.uid);
    const n = await fbDb().runTransaction(async tx => {
      const m = await tx.get(mark); if (m.exists) return +m.data().n || 1;
      const d = await tx.get(ref), v = (d.exists ? +d.data().n || 0 : 0) + 1; tx.set(ref, {n: v}); tx.set(mark, {t: fsNow(), n: v}); return v; });
    if (L.wk !== wk || L.gw === wk) return;
    L.j = [...(L.j || []).filter(x => x !== lid), lid].slice(-12);
    /* mes fiches témoins des semaines bien finies (lundi d'il y a plus de 3 semaines) : je les efface, les règles le permettent après 14 jours */
    const fini = dkey(new Date(Date.now() - 22 * 864e5));
    L.j.filter(x => String(x).slice(0, 10) < fini).forEach(x => fbDb().collection('lg').doc(x).collection('j').doc(u.uid).delete().then(() => { L.j = (L.j || []).filter(y => y !== x); saveLocal(); }).catch(() => {}));
    L.g = Math.floor((n - 1) / LG_SIZE); L.gw = wk; save(); lgData = null; try { localStorage.removeItem('cm-lg'); } catch (e) {} lbPush();
  } catch (e) { /* refus des règles (compteur pas permis) : groupe 0. Toute autre erreur (réseau, quota) : on réessaiera plus tard, sans ranger le joueur au hasard */
    if (fbErr(e, 'lgJoin') === 'permission-denied' && L.wk === wk && L.gw !== wk) { L.g = 0; L.gw = wk; save(); } }
  finally { lgJoining = false; }
}
const lgName = t => T(LG[t][0], LG[t][1]);
const prevWk = wk => calendarWeekKey(new Date(+new Date(wk + 'T12:00:00') - 7 * 864e5));
const lgUp = n => Math.max(1, Math.round(n * LG_CUT)), lgDn = n => n >= LG_MIN ? Math.max(1, Math.round(n * LG_CUT)) : 0;
const wxMemo = new Map();
function lgXp(wk) { // XP gagnée pendant la semaine (même calcul que la saison du mois)
  const k = wk + '|' + S.history.length + '|' + (S.xpb || []).length + '|' + Object.keys(S.questLog || {}).length + '|' + Object.keys(S.dungeonLog || {}).length + '|' + Object.keys(S.bossLog || {}).length + '|' + Object.keys(S.qFail || {}).length;
  if (wxMemo.has(k)) return wxMemo.get(k);
  const [a, b] = wkRange(wk), inD = v => { v = v && v.d || v; const t = typeof v === 'string' && v.length === 10 ? +new Date(v + 'T12:00:00') : +new Date(v); return t >= a && t < b; };
  const pc = prCounts(), hw = S.history.filter(h => inD(h.date));
  // plafonds par séance : 60 séries, 15 records ; 3 séances par jour au plus
  let xp = 0; const dayN = {};
  hw.forEach(h => { const k = dkey(new Date(h.date)); dayN[k] = (dayN[k] || 0) + 1; if (dayN[k] > 3) return; xp += 100 + Math.min(60, h.exercises.reduce((u, e) => u + work(e.sets).length, 0)) * 5 + Math.min(15, pc.get(h.id) || 0) * 40; });
  try { xp += xpOld(medalsEarned().got, inD); } catch (e) {} // médailles, quêtes, donjon, boss : seulement avant l'économie v2
  xp += (S.xpb || []).filter(x => inD(x.d) && xpRk(x)).reduce((t, x) => t + (+x.xp || 0), 0);
  xp = Math.max(0, Math.min(LG_XP_MAX, Math.round(xp))); wxMemo.set(k, xp); return xp;
}
function lgFields() { // ce que j'ajoute à ma fiche du classement
  const L = lgS(), wk = calendarWeekKey(new Date()), o = {lk: lgKey(wk, L.wk === wk ? L.t : L.t, lgG(L, wk)), lx: lgXp(wk), lt: L.t};
  if (L.wk !== wk) { o.pk = lgKey(L.wk, L.t, lgG(L, L.wk)); o.px = lgXp(L.wk); } // semaine passée pas encore clôturée ici
  else if (L.pt != null) { const pw = prevWk(wk); o.pk = lgKey(pw, L.pt, +L.pg || 0); o.px = lgXp(pw); }
  return o;
}
let lgData = null, lgAt = 0, lgRolling = false;
async function lgLoad(force) {
  if (!S.settings.lbOn || !GAME()) return; const L = lgS(), wk0 = calendarWeekKey(new Date()), key = lgKey(wk0, L.t, lgG(L, wk0));
  if (!force && lgData && lgData.key === key && Date.now() - lgAt < LB_TTL) return;
  if (!force) { try { const c = JSON.parse(localStorage.getItem('cm-lg') || 'null'); if (c && c.key === key && Date.now() - c.at < LB_TTL) { lgData = c; lgAt = c.at; return; } } catch (e) {} }
  const u = await fbSignIn(false).catch(() => null); if (!u) { lgData = {key, err: 'login'}; try { if (['guild', 'gleague', 'ranks'].includes(cur().v)) render(); } catch (e) {} return; } /* 12.57.0 : plus de « Chargement… » sans fin hors connexion */
  try {
    const qs = await Promise.race([fbDb().collection('lb').where('lk', '==', key).limit(100).get(), new Promise((ok, ko) => setTimeout(() => ko(new Error('timeout')), 12000))]); /* 12.127.0 : plus de « Chargement… » sans fin */
    const rows = qs.docs.map(d => { const x = safeLb({id: d.id, ...d.data()}); return {id: d.id, n: x.n, l: x.l, rk: x.rk, e: x.e, bad: x.bad, x: Math.max(0, Math.round(+d.data().lx || 0))}; }).filter(r => r.id !== u.uid && !r.bad && !isBlk(r.id));
    rows.push({id: u.uid, me: true, n: (S.settings.name || '').trim() || T('Moi', 'Me'), l: hunter().lvl, rk: hunter().rk, x: lgXp(calendarWeekKey(new Date()))});
    lgData = {key, at: Date.now(), rows: rows.sort((p, q) => q.x - p.x)}; lgAt = lgData.at; try { localStorage.setItem('cm-lg', JSON.stringify(lgData)); } catch (e) {}
  } catch (e) { fbErr(e, 'lgLoad'); lgData = {key, err: e.code || e.message}; }
  if (['gleague', 'ranks'].includes(cur().v) && !modals.length) render();
}
async function lgRoll() { // nouvelle semaine : on regarde où j'ai fini la semaine passée, puis je monte, descends ou reste
  if (!S.settings.lbOn || !GAME() || lgRolling) return; const L = lgS(), wk = calendarWeekKey(new Date()); if (L.wk === wk) return;
  const u = await fbSignIn(false).catch(() => null); if (!u) return; lgRolling = true;
  try {
    const pw = L.wk, pg = lgG(L, pw), key = lgKey(pw, L.t, pg), db = fbDb().collection('lb');
    const [a, b] = await Promise.all([db.where('lk', '==', key).limit(100).get(), db.where('pk', '==', key).limit(100).get()]);
    const m = new Map(); a.docs.forEach(d => m.set(d.id, +d.data().lx || 0)); b.docs.forEach(d => { if (!m.has(d.id)) m.set(d.id, +d.data().px || 0); });
    [...m.keys()].forEach(id => { if (m.get(id) > LG_XP_MAX || isBlk(id)) m.delete(id); }); // scores impossibles (triche) et personnes bloquées : pas comptés
    const mx = lgXp(pw); m.set(u.uid, mx);
    const act = [...m.entries()].filter(([, x]) => x > 0).sort((p, q) => q[1] - p[1]), n = act.length, r = act.findIndex(([id]) => id === u.uid) + 1;
    if (L.wk !== pw || L.wk === wk) return; // une autre fenêtre l'a déjà fait
    let t = L.t, mv = 0;
    if (mx > 0 && n >= 2 && r <= lgUp(n) && t < LG.length - 1) { t++; mv = 1; }
    else if (t > 0 && lgDn(n) && (mx === 0 || r > n - lgDn(n))) { t--; mv = -1; }
    const gain = r >= 1 && r <= 3 && n >= 3 ? GOLD2.lgw[r - 1] : 0; if (gain) giveGold('lgw', pw, gain, ''); // podium payé en Or (économie v2)
    L.h = (L.h || []).concat([{wk: pw, t: L.t, r, n, mv, x: mx, gg: gain}]).slice(-20); L.pt = L.t; L.pg = pg; L.t = t; L.best = Math.max(L.best || 0, t); L.wk = wk; L.g = 0; L.gw = ''; save();
    lgData = null; try { localStorage.removeItem('cm-lg'); } catch (e) {} lbPush();
    if (mv) notifAdd({type: 'league', key: 'league:' + wk,
      txt: mv > 0 ? T(`Tu montes en ligue ${lgName(t)}`, `You moved up to the ${lgName(t)} league`)
        : T(`Tu descends en ligue ${lgName(t)}`, `You dropped to the ${lgName(t)} league`)});
    if (mx > 0 || mv) setTimeout(() => lgResult(L.h[L.h.length - 1]), 700);
  } catch (e) {} finally { lgRolling = false; }
}
function lgResult(h, n = 0) {
  if (!h) return; if (modals.length || S.active || $('#ob')) { if (n < 40) setTimeout(() => lgResult(h, n + 1), 5000); return; } // une autre fenêtre est ouverte : on attend son tour
  const up = h.mv > 0, dn = h.mv < 0, nt = Math.max(0, Math.min(LG.length - 1, h.t + h.mv));
  modal(`<div style="text-align:center"><div class="sysh">[ ${T('FIN DE LA SEMAINE', 'END OF THE WEEK')} ]</div><h2 style="margin:6px 0">${esc(T('Ligue ' + LG[h.t][0], LG[h.t][1] + ' League'))}</h2>
    <p>${h.r ? T(`Tu finis <b>${h.r}${h.r === 1 ? 'er' : 'e'}</b> sur ${h.n}`, `You finish <b>#${h.r}</b> of ${h.n}`) : T('Tu ne t\'es pas entraîné cette semaine-là.', 'You did not train that week.')}${h.gg ? ` · <b>+${h.gg} ${T('Or', 'Gold')}</b>` : h.g ? ` · <b>+${h.g} XP</b>` : ''}</p>
    <p class="lgbadge" style="--lc:${LG[nt][2]};justify-content:center;font-size:18px"><i></i>${up ? T(`Tu montes en ligue ${lgName(nt)}!`, `You move up to the ${lgName(nt)} league!`) : dn ? T(`Tu descends en ligue ${lgName(nt)}.`, `You drop to the ${lgName(nt)} league.`) : T(`Tu restes en ligue ${lgName(nt)}.`, `You stay in the ${lgName(nt)} league.`)}</p>
    <button class="btn primary block" data-act="close">${T('Super', 'Great')}</button></div>`);
  if (up) { try { confetti(); sfx('lvl'); } catch (e) {} }
}
function lgCard() {
  if (!GAME()) return '';
  const info = ib(T('Ligues de la semaine', 'Weekly leagues'), T(`Chaque semaine, tu es groupé avec les aventuriers de ta ligue (${LG.map(x => x[0]).join(', ')}). Seule l'XP gagnée cette semaine compte. Dimanche soir, les 20 % premiers montent d'une ligue et, s'il y a au moins ${LG_MIN} aventuriers actifs, les 20 % derniers descendent. Le podium gagne ${GOLD2.lgw.join(', ').replace(/, (\d+)$/, ' et $1')} Or. Ton nom et ton niveau sont visibles par les autres participants.`, `Each week you are grouped with the adventurers of your league (${LG.map(x => x[1]).join(', ')}). Only XP earned this week counts. On Sunday night the top 20% move up a league and, if at least ${LG_MIN} adventurers are active, the bottom 20% move down. The podium wins ${GOLD2.lgw.join(', ').replace(/, (\d+)$/, ' and $1')} Gold. Your name and level are visible to the other players.`));
  if (!S.settings.lbOn) return `<div class="card sysw gwin" data-gid="league" style="margin-bottom:12px"><div class="gswh" style="margin-bottom:8px"><span class="sysh" style="margin:0">[ ${T('LIGUES DE LA SEMAINE', 'WEEKLY LEAGUES')} ]</span>${info}</div>
    <p class="small" style="margin:0 0 10px">${T('Affronte chaque semaine des aventuriers de ton niveau, même sans amis inscrits. Les meilleurs montent de ligue, de Bronze jusqu\'à Légende.', 'Face adventurers of your level every week, even without friends on the app. The best move up, from Bronze all the way to Legend.')}</p>
    <button class="btn primary block" data-act="lb-on">${T('Rejoindre les ligues', 'Join the leagues')}</button></div>`;
  const L = lgS(); setTimeout(() => { lgRoll().then(() => lgJoin()).then(() => lgLoad(false)); }, 0);
  const left = Math.max(0, Math.ceil((wkRange(calendarWeekKey(new Date()))[1] - Date.now()) / 864e5)), lc = LG[L.t][2];
  const head = `<div class="row between" style="margin-bottom:8px"><span class="lgbadge" style="--lc:${lc}"><i></i>${esc(T('Ligue ' + LG[L.t][0], LG[L.t][1] + ' League'))}</span><span class="small muted">${left} ${T(left > 1 ? 'j restants' : 'j restant', left > 1 ? 'days left' : 'day left')}</span></div>`;
  let body;
  if (!lgData || lgData.key !== lgKey(calendarWeekKey(new Date()), L.t, lgG(L, calendarWeekKey(new Date())))) body = `<p class="muted small center" style="margin:14px 0">${T('Chargement…', 'Loading…')}</p>`;
  else if (lgData.err) body = `<p class="muted small center" style="margin:14px 0">${lgData.err === 'login' ? T('Connecte-toi avec Google (Réglages → Compte) pour rejoindre ta ligue.', 'Sign in with Google (Settings → Account) to join your league.') : T('Le classement n’a pas pu être chargé. Réessaie plus tard.', 'The leaderboard could not be loaded. Try again later.')}</p>`;
  else {
    const R = lgData.rows, act = R.filter(r => r.x > 0).length, up = L.t < LG.length - 1 ? lgUp(act) : 0, dn = L.t > 0 ? lgDn(act) : 0;
    body = R.map((r, i) => `${i === 0 && up && act ? `<div class="lgzone up">▲ ${T('Zone de montée', 'Promotion zone')}</div>` : ''}${i === up && up && act > up ? '<div class="lgcut"></div>' : ''}${dn && i === act - dn ? `<div class="lgzone dn">▼ ${T('Zone de descente', 'Demotion zone')}</div>` : ''}<div class="lgrow${r.me ? ' me' : ' tap'}${up && i < up && r.x > 0 ? ' lgu' : ''}${dn && i >= act - dn && i < act ? ' lgd' : ''}"${r.me ? '' : ` data-act="usr" data-u="${esc(r.id)}" data-n="${esc(r.n || '')}" data-x="league"`}><b class="lgp">${i + 1}</b><span style="flex:1;min-width:0"><b>${esc(r.me ? T('Moi', 'Me') : r.n || '?')}</b>${r.e ? ' <span class="emb">' + embSvg(r.e) + '</span>' : ''}<br><span class="muted small">${T('Niv.', 'Lv.')} ${r.l || 1}</span></span><b>${(r.x || 0).toLocaleString(LOC())} XP</b></div>`).join('')
      + (R.length < 2 ? `<p class="small muted" style="margin:10px 0 0">${T('Tu es seul dans ta ligue pour l\'instant. D\'autres aventuriers vont te rejoindre.', 'You are alone in your league for now. Other adventurers will join you.')}</p>` : '');
  }
  return `<div class="card sysw gwin" data-gid="league" style="margin-bottom:12px;border-color:color-mix(in srgb,${lc} 45%,var(--line))"><div class="gswh" style="margin-bottom:8px"><span class="sysh" style="margin:0">[ ${T('LIGUES DE LA SEMAINE', 'WEEKLY LEAGUES')} ]</span>${info}</div>${head}${body}</div>`;
}

