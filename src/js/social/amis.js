/* ===== Passage obligatoire au nouveau système d'amis ===== */
async function fbForceMigrate() {
  const fr = S.settings.fr; if (!fr || !fr.on || fr.fb || !S.settings.onboarded || S.active) return;
  if (gdTok()) { try { await fbReady(); if (!firebase.auth().currentUser) await firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(null, gdTok())); if (firebase.auth().currentUser) { await fbStart(); return; } } catch (e) {} }
  if (modals.length) return setTimeout(fbForceMigrate, 4000);
  modal(`<div style="text-align:center"><div style="font-size:46px">👥</div><h2 style="margin:4px 0">${T('Nouveau système d\'amis', 'New friends system')}</h2></div>
    <p class="small">${T('Les amis passent à un nouveau système : <b>plus de fenêtre Google</b> après tes séances, tes séances apparaissent chez tes amis <b>en quelques secondes</b>, et un <b>code court</b> qui ne change jamais. Tes amis te suivront automatiquement, sans nouveau code à envoyer.', 'Friends are moving to a new system: <b>no more Google window</b> after workouts, workouts show up for friends <b>within seconds</b>, and a <b>short code</b> that never changes.')}</p>
    <p class="small muted">${T('L\'ancien système ne sera plus mis à jour.', 'The old system will no longer be updated.')}</p>
    <button class="btn primary block" data-act="fr-start">${T('Passer au nouveau système (1 touche)', 'Switch to the new system (1 tap)')}</button>`);
}
setTimeout(fbForceMigrate, 3500);
/* Au démarrage : on se reconnecte en silence et on écoute les amis */
setTimeout(async () => { try { const fr = S.settings.fr || {}; if (!(fr.fb || cbOn() || S.settings.lbOn || (fr.list || []).some(f => fbIs(f.c)))) return; const u = await fbSignIn(false); if (!u) return; fbWatch(); if (fr.fb && !fr.allowV) fbAllowSync(); if (fr.fb && !myH()) hAuto(); if (cbOn()) cbPush(false); lbPush(); liveSync(true); fbCleanDrive(); if (fr.fb && fr.on && (fr.pending || (S.history.length && fr.last && S.history[S.history.length - 1].date > fr.last))) fbPublish(false); } catch (e) { console.warn('fb init', e); } }, 1800);
async function frStart() {
  return fbStart();
}
async function frStop() {
  if (FRS().fb) { if (!ask(T('Arrêter de partager tes séances? Tes amis ne verront plus tes séances.', 'Stop sharing your workouts? Your friends will no longer see your workouts.'))) return;
    const fr = FRS(); try { const u = await fbSignIn(false); if (!u) throw new Error(T('connexion requise', 'sign-in required')); fr.on = false; await fbUnshare(u.uid); } catch (e) { fr.on = true; toast(T('⚠️ Le partage n’a pas pu être arrêté : vérifie ta connexion Internet', '⚠️ Sharing couldn’t be stopped: check your Internet connection')); return; }
    fr.on = false; fr.pending = false; save(); render(); toast(T('🔒 Partage arrêté', '🔒 Sharing stopped')); return; }
  if (!ask(T('Arrêter de partager tes séances? Ta carte sera supprimée de ton Google Drive et tes amis ne verront plus tes séances.', 'Stop sharing your workouts? Your card will be deleted from your Google Drive and friends will no longer see your workouts.'))) return;
  const fr = FRS();
  try { if (fr.file) { if (!frTokOk()) await gdAuth(false); await fetch(`https://www.googleapis.com/drive/v3/files/${fr.file}`, {method: 'DELETE', headers: {Authorization: 'Bearer ' + gdTok()}}); } } catch (e) {}
  fr.on = false; fr.file = ''; fr.pending = false; save(); render(); toast(T('🔒 Partage arrêté', '🔒 Sharing stopped'));
}
function frShowCode(old) {
  const fr = FRS();
  if (!fr.fb && !old) { modal(`<h2>🆕 ${T('Passe d\'abord au nouveau système', 'Switch to the new system first')}</h2><p class="small">${T('Ton code actuel est l\'ancien code long. Avec le nouveau système, tu reçois un <b>code court qui ne change jamais</b> (ex. GAB-4821), plus de fenêtre Google après tes séances, et ton ami te voit automatiquement.', 'Your current code is the old long one. The new system gives you a <b>short code that never changes</b>, no more Google window after workouts, and your friend sees you automatically.')}</p><button class="btn primary block" data-act="fr-start">${T('Passer au nouveau système', 'Switch to the new system')}</button><button class="btn ghost block" data-act="fr-code-old" style="margin-top:8px">${T('Envoyer quand même l\'ancien code', 'Send the old code anyway')}</button>`); return; }
  modal(`<div class="row between"><h2 style="margin:0">👥 ${T('Mon code ami', 'My friend code')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small">${fr.fb ? T(`Tes amis te trouvent en cherchant ${myH() ? '<b>@' + esc(myH()) + '</b>' : 'ton @pseudo'} dans Amis → Ajouter, ou avec ce code. Tu reçois leur demande dans la cloche 🔔 : dès que tu acceptes, vous voyez vos séances.`, `Friends find you by searching ${myH() ? '<b>@' + esc(myH()) + '</b>' : 'your @username'} in Friends → Add, or with this code. Their request arrives in the bell 🔔: once you accept, you see each other's workouts.`) : T('Envoie ton code à tes amis. Dans leur appli : Profil → Amis → Ajouter, puis ils collent ton message. Ensuite, demande-leur le leur pour les voir aussi.', 'Send your code to your friends. In their app: Profile → Friends → Add, then they paste your message. Then ask for theirs to see them too.')}</p>
    <div class="frcode" style="margin-top:10px${fr.fb ? ';font-size:28px;letter-spacing:3px;text-align:center' : ''}">${esc(frMyCode())}</div>${fr.fb ? `<p class="small muted" style="margin:8px 0 0">${T('Ce code ne change jamais.', 'This code never changes.')}</p>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn primary" style="flex:1" data-act="fr-share">📤 ${T('Inviter un ami', 'Invite a friend')}</button><button class="btn" style="flex:1" data-act="fr-copy">📋 ${T('Copier', 'Copy')}</button></div>${fr.fb ? refLine() : ''}`);
}
const frCodeOf = t => { t = String(t || ''); const s0 = t.trim().match(/^([A-Za-z]{2,4}-\d{4,5})$/) || t.match(/(?:Code ami|Friend code)\s*:\s*([A-Za-z]{2,4}-\d{4,5})(?![\w-])/i) || t.match(/ami=([A-Za-z]{2,4}-\d{4,5})(?![\w-])/); if (s0) return s0[1].toUpperCase(); const m = t.match(/ami=([A-Za-z0-9_-]{20,})/) || t.match(/(?:Code ami|Friend code)\s*:\s*([A-Za-z0-9_-]{20,})/i) || t.trim().match(/^([A-Za-z0-9_-]{20,})$/); return m ? m[1] : ''; };
async function frFetch(code) {
  if (fbIs(code)) return fbFetch(code);
  if (!GKEY) throw new Error(T('La fonction Amis n’est pas encore configurée', 'The Friends feature isn’t set up yet'));
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${code}?alt=media&key=${GKEY}&t=${Date.now()}`, {cache: 'no-store'});
  if (r.status === 404 || r.status === 403) throw new Error('gone');
  if (!r.ok) throw new Error('Google ' + r.status);
  const d = cardIn(await r.json()); if (!d) throw new Error('gone'); return d;
}
async function frAdd(code) {
  const fr = FRS(), raw = String(code || ''), hm = raw.match(/@([A-Za-z0-9._]{3,20})/);
  if (fr.fb && (hm || (FBCODE.test(raw) && frCodeOf(raw) && frCodeOf(raw).length <= 10))) return frAddReq(raw, hm && hNorm(hm[1]));
  code = frCodeOf(code);
  if (!code) { toast(T('⚠️ Code ami invalide', '⚠️ Invalid friend code')); return; }
  if (FBCODE.test(code) && code.length <= 10) { // nouveau code court (ex. GAB-4821)
    try { toast(T('⏳ Recherche de ton ami…', '⏳ Looking for your friend…')); const u = await fbSignIn(true, frAdd.popup); if (!u) return; code = await fbResolve(code); }
    catch (e) { if (e.message === 'needpopup') { closeAll(); modal(`<h2>👥 ${T('Connexion', 'Sign in')}</h2><p>${T('Connecte-toi avec Google une seule fois pour voir tes amis.', 'Sign in with Google once to see your friends.')}</p><button class="btn primary block" data-act="fb-popup-add" data-c="${esc(code)}">${T('Se connecter avec Google', 'Sign in with Google')}</button>`); return; } toast(e.message === 'gone' ? T('⚠️ Code introuvable : vérifie-le', '⚠️ Code not found: check it') : '⚠️ ' + e.message); return; }
  }
  if (code === fr.file) { toast(T('😄 C\'est ton propre code!', '😄 That\'s your own code!')); return; }
  if (fr.list.some(f => f.c === code)) { toast(T('Cet ami est déjà dans ta liste', 'Already in your friends')); setRoot('friends'); render(); return; }
  toast(T('⏳ Recherche de ton ami…', '⏳ Looking for your friend…'));
  try {
    const d = await frFetch(code); frData[code] = {d, t: Date.now()}; frSaveCache();
    fr.list.push({c: code, n: d.name, add: new Date().toISOString()}); save(); if (fbIs(code)) { fbWatch(); fbNotifyAdd(code); }
    if (S.settings.onboarded) { closeAll(); setRoot('friends'); } else if ($('#frin')) closeModal();
    render();
    notice(T(`✅ ${d.name} ajouté à tes amis`, `✅ ${d.name} added to your friends`));
    if (!frOn() && S.settings.onboarded) setTimeout(() => modal(`<h2>👥 ${T('Et toi?', 'And you?')}</h2><p>${T(`Pour que <b>${esc(d.name)}</b> voie aussi tes séances, active le partage et envoie-lui ton code.`, `For <b>${esc(d.name)}</b> to see your workouts too, turn on sharing and send your code.`)}</p><button class="btn primary block" data-act="fr-start">${T('Activer le partage', 'Turn on sharing')}</button><button class="btn block" data-act="close" style="margin-top:8px">${T('Plus tard', 'Later')}</button>`), 500);
  } catch (e) { toast(e.message === 'gone' ? T('⚠️ Carte introuvable : vérifie le code (ou ton ami a arrêté le partage)', '⚠️ Card not found: check the code (or your friend stopped sharing)') : '⚠️ ' + e.message); }
}
let frCacheT = null;
function frSaveCache() { clearTimeout(frCacheT); frCacheT = setTimeout(frSaveCache0, 20000); }
function frSaveCache0() { // copie légère (sans les photos des séances) pour afficher tes amis tout de suite à l'ouverture
  try { const o = {}; for (const [k, v] of Object.entries(frData)) { if (!v || !v.d) { o[k] = v; continue; } const d = {...v.d, s: (v.d.s || []).map(x => { const y = {...x}; delete y.img; return y; }), p: []}; o[k] = {...v, d}; }
    localStorage.setItem(FRCACHE, JSON.stringify(o)); } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && frCacheT) { clearTimeout(frCacheT); frCacheT = null; frSaveCache0(); } });
async function frAddReq(raw, h) {
  try { const u = await fbSignIn(true, frAdd.popup); if (!u) return; let id, nm = '', hh = h || '';
    if (h) { const d = await fbDb().collection('handles').doc(h).get(), x = d.exists ? safeHandle(d.id, d.data()) : null; if (!x) { toast(T(`⚠️ @${h} introuvable`, `⚠️ @${h} not found`)); return; } id = x.uid; nm = x.n; }
    else { id = (await fbResolve(frCodeOf(raw))).slice(3); const x = await hByUid(id); if (x) { nm = x.n || ''; hh = x.h; } }
    closeAll(); await frReqSend(id, nm, hh); if (S.settings.onboarded) { setRoot('friends'); render(); }
  } catch (e) { if (e.message === 'needpopup') { closeAll(); modal(`<h2>👥 ${T('Connexion', 'Sign in')}</h2><p>${T('Connecte-toi avec Google une seule fois pour voir tes amis.', 'Sign in with Google once to see your friends.')}</p><button class="btn primary block" data-act="fb-popup-add" data-c="${esc(raw)}">${T('Se connecter avec Google', 'Sign in with Google')}</button>`); return; } toast(e.message === 'gone' ? T('⚠️ Code introuvable : vérifie-le', '⚠️ Code not found: check it') : '⚠️ ' + e.message); }
}
async function frLoad(force) {
  const fr = S.settings.fr; if (!fr || !fr.list || !fr.list.length || !GKEY || !navigator.onLine) return;
  if (!force && Date.now() - frLastLoad < 5 * 60000) return;
  frLastLoad = Date.now();
  let moved = false; const before = JSON.stringify(fr.list.map(f => frData[f.c] && frData[f.c].d && frData[f.c].d.up));
  await Promise.all(fr.list.map(async f => { if (fbIs(f.c) && fbSubs[f.c]) return; try { const d = await frFetch(f.c); frData[f.c] = {d, t: Date.now()}; f.n = d.name; f.gone = false; f.err = '';
    // Ton ami est passé au nouveau système : on suit le lien tout seul (pas besoin de nouveau code)
    if (!fbIs(f.c) && d.fb && fbIs(d.fb) && !fr.list.some(x => x.c === d.fb)) { try { const u = await fbSignIn(false); if (u) { const nd = await fbFetch(d.fb); delete frData[f.c]; f.c = d.fb; frData[f.c] = {d: nd, t: Date.now()}; moved = true; } } catch (e2) {} }
  } catch (e) { if (e.message === 'gone') f.gone = true; else f.err = e.message; } }));
  if (moved) { save(); fbWatch(); }
  frSaveCache(); saveLocal(); socialCheck();
  const after = JSON.stringify(fr.list.map(f => frData[f.c] && frData[f.c].d && frData[f.c].d.up));
  if (after !== before && ['friends', 'profile'].includes(cur().v) && !modals.length) render();
}
/* fil : séances des amis, plus récentes d'abord */
/* Ma propre « carte » (pour voir mes posts dans le fil, comme mes amis les voient) */
function frMe() {
  if (RC.frMe) return RC.frMe;
  return (RC.frMe = frMe0());
}
function frBoss() { if (!GAME()) return null; try { const t = trk(); if (!t) return null; return {i: t.i, k: t.k, ex: '', hp: Math.round(t.left / t.hp * 1000), d: t.done ? 1 : 0}; } catch (e) { return null; } }
function frBossRow(d) { const o = d && d.bo; if (!GAME() || !o) return ''; const nm = (BOSSES[o.i] || BOSSES[0])[isEN() ? 1 : 0], ph = o.d ? 'dead' : bossPhase(o.hp);
  return `<div class="bossrow ${o.d ? 'dead' : ''}" style="margin-top:10px"><div class="bmini">${bossArt(o.i, ph)}<div style="flex:1;min-width:0"><div class="small"><b>${esc(nm)}</b>${o.ex ? ' · ' + esc(o.ex) : ''}</div><div class="goal bossbar" style="margin:3px 0"><div style="width:${o.d ? 0 : o.hp / 10}%"></div></div><div class="small muted">${o.d ? T('vaincu ✓', 'defeated ✓') : o.hp + ' / 1 000 ' + T('PV', 'HP')}</div></div></div></div>`; }
function frMe0() {
  const fr = FRS(), hide = new Set(fr.hide || []);
  const s = S.history.map((x, i) => [x, i]).filter(([x]) => !hide.has(x.id) && new Date(x.date) > Date.now() - 45 * 864e5).slice(-15).map(([x, i]) => Object.assign(frSess(x, i), x.ph ? {phId: x.ph} : {})).concat(frStSess());
  const p = allPh().filter(x => (fr.ph || []).includes(x.id)).slice(-8).map(x => ({id: x.id, d: x.d, phId: x.id}));
  return {f: {c: fr.file || 'me', me: true, n: T('Moi', 'Me')}, d: {name: (S.settings.name || '').trim() || T('Moi', 'Me'), av: S.settings.avatar || '', wk: streakWeeks(), hu: frHu(), bo: frBoss(), s, p, up: fr.last, cw: Object.keys(S.seasonWon || {}).filter(k => S.seasonWon[k])}};
}
/* Niveau de chasseur partagé avec les amis */
function frHu() { if (!S.history.length || !GAME()) return null; const x = hunter(); return {l: x.lvl, p: x.p || 0, r: x.rk, xp: x.xp, c: x.cls, t: '', k: clsCur(), v: pclLook(), m: clsCur() ? pclMast(clsCur()).lv : 0, f: myFrame(), b: myCos('banner'), e: myCos('emblem'), s: (mySet() || {}).id || ''}; }
const huTitle = r => { const x = HRANKS.find(y => y[1] === r); return x ? T(x[2][0], x[2][1]) : ''; };
const frLv = (d, big) => GAME() && d && d.hu && d.hu.r ? (big ? `<span class="frlvb" style="--rc:${RKC[d.hu.r] || '#9aa3ad'}">${rkBadgeH(d.hu.r, 'mrk lvrk')} ${T('Niveau', 'Level')} ${d.hu.l}${d.hu.p ? ' 🌟' + d.hu.p : ''} · ${d.hu.k && PCL[d.hu.k] ? esc(pclName(d.hu.k)) : esc(huTitle(d.hu.r))}</span><div class="small pftitle" style="--rc:${RKC[d.hu.r] || '#9aa3ad'}">${esc(huTitle(d.hu.r))}${d.hu.k && PCL[d.hu.k] ? ` · « ${esc(pclName(d.hu.k) + ' ' + T(PCL_LV[Math.max(0, Math.min(PCL_LV.length - 1, +d.hu.m || 0))][1][0], PCL_LV[Math.max(0, Math.min(PCL_LV.length - 1, +d.hu.m || 0))][1][1]))} »` : ''}</div>` : `<span class="frlv" style="--rc:${RKC[d.hu.r] || '#9aa3ad'}">${d.hu.r} · ${T('Niv.', 'Lv.')} ${d.hu.l}</span>`) : '';
/* Un seul classement, trois périodes : la semaine (ligue), le mois (avec tes amis) et le monde */
/* 12.127.0 : Mur des trophées (Maison) = trophées des records, médailles, bestiaire et collection (ancienne Armurerie) */
function vTrophyWall() {
  const k = ['tro', 'med', 'best', 'coll'].includes(cur().k) ? cur().k : (['tro', 'med', 'best', 'coll'].includes(S.settings.twTab) ? S.settings.twTab : 'tro');
  const bar = `<div class="seg gseg twseg">${[['tro', T('Trophées', 'Trophies')], ['med', T('Médailles', 'Medals')], ['best', T('Bestiaire', 'Bestiary')], ['coll', T('Collection', 'Collection')]].map(([x, l]) => `<button class="${k === x ? 'on' : ''}" data-act="tw-tab" data-k="${x}">${l}</button>`).join('')}</div>`;
  let body = ''; try { body = k === 'med' ? vMedals() : k === 'best' ? vBestiary() : k === 'coll' ? vGArmory() : bcWall() + souvenirsCard() + vShadows(); } catch (e) { body = `<p class="small muted">${T('Indisponible pour l’instant.', 'Unavailable right now.')}</p>`; }
  return bar + body;
}
/* 12.127.0 : Classements (Table de guerre du Monument) = ligue de la semaine, saison du mois, guildes */
function vRanks() {
  const k = ['lg', 'se', 'gl'].includes(S.settings.rkTab) ? S.settings.rkTab : 'lg';
  const bar = `<div class="seg gseg">${[['lg', T('Ligue', 'League')], ['se', T('Saison', 'Season')], ['gl', T('Guildes', 'Guilds')]].map(([x, l]) => `<button class="${k === x ? 'on' : ''}" data-act="rk-tab" data-k="${x}">${l}</button>`).join('')}</div>`;
  let body = ''; try { body = k === 'se' ? vGSeason() : k === 'gl' ? `<div class="card sysw gwin">${glbBody()}</div>` : vGLeague(); } catch (e) { body = `<p class="small muted">${T('Indisponible pour l’instant.', 'Unavailable right now.')}</p>`; }
  return bar + body;
}
let frRkAll = false, frFeedN = 4, gldAll = false;
function frRanking() {
  if (!GAME()) return '';
  const fr = FRS(), rows = [];
  if (frOn()) { const m = frMe(); rows.push({c: 'me', me: true, d: m.d}); }
  fr.list.forEach(f => { const c = frData[f.c]; if (c && c.d) rows.push({c: f.c, d: c.d}); });
  const L = rows.filter(r => r.d.hu).sort((a, b) => b.d.hu.xp - a.d.hu.xp);
  if (L.length < 2) return '';
  const old = rows.filter(r => !r.d.hu && !r.me).map(r => r.d.name), meNo = rows.some(r => r.me && !r.d.hu);
  return `<div class="card sysw frrank" style="margin:0 0 12px"><div class="sysh">[ ${T('CLASSEMENT', 'RANKING')} ]</div>
    ${(frRkAll ? L : L.filter((r, i) => i < 3 || r.me)).map(r => [r, L.indexOf(r)]).map(([r, i]) => `<button class="frrk ${r.me ? 'me' : ''}" data-act="fr-who" data-c="${r.c}" style="--rc:${RKC[r.d.hu.r]}"><b class="frpos">${i + 1}</b>${frAv(r.d, r.c, 'sm')}<span style="flex:1;min-width:0;text-align:left"><b>${esc(r.me ? T('Moi', 'Me') : r.d.name)}</b><br><span class="small muted">${r.d.hu.k && PCL[r.d.hu.k] ? esc(pclName(r.d.hu.k)) : esc(huTitle(r.d.hu.r))}</span></span><span style="text-align:right">${rkBadge(r.d.hu.r, 'mrk lvrk')}<br><span class="small"><b>${T('Niv.', 'Lv.')} ${r.d.hu.l}</b></span></span></button>`).join('')}
    ${L.length > 4 || (L.length > 3 && !L.slice(0, 3).some(r => r.me)) ? `<button class="btn sm ghost block" data-act="fr-rkall" style="margin-top:6px">${frRkAll ? T('Réduire', 'Show less') : T(`Voir tout le classement (${L.length})`, `See full ranking (${L.length})`)}</button>` : ''}
    ${meNo ? `<p class="small muted" style="margin:8px 0 0">${T('Termine ta première séance pour entrer dans le classement.', 'Finish your first workout to enter the ranking.')}</p>` : ''}</div>`;
}
function frItems(f, d) { const out = []; (d.s || []).forEach(s => out.push({f, d, s})); (d.p || []).forEach(ph => out.push({f, d, s: {id: ph.id, d: ph.d + 'T12:00:00', ph}})); return out; }
function frFeed(onlyC) {
  const fr = FRS(), out = [];
  if (frOn() && (!onlyC || onlyC === 'me')) { const m = frMe(); out.push(...frItems(m.f, m.d)); }
  if (onlyC === 'me') return out.sort((a, b) => b.s.d.localeCompare(a.s.d));
  fr.list.forEach(f => { if (onlyC && f.c !== onlyC) return; const c = frData[f.c]; if (!c) return; out.push(...frItems(f, c.d)); });
  return out.sort((a, b) => b.s.d.localeCompare(a.s.d)).slice(0, 40);
}
/* réactions visibles sur une séance (celles de mes amis + la mienne) */
function frReacts(owner, sid) {
  const fr = FRS(), r = {};
  const add = (who, e) => { (r[e] = r[e] || []).push(who); };
  (fr.re || []).forEach(x => { if (x.to === owner && x.s === sid) add(T('Toi', 'You'), x.e); });
  fr.list.forEach(f => { if (f.c === owner) return; const d = frData[f.c] && frData[f.c].d; (d && d.re || []).forEach(x => { if (x.to === owner && x.s === sid) add(d.name, x.e); }); });
  return r;
}
function frReceived() { // réactions reçues sur mes séances
  const fr = FRS(), out = []; if (!fr.file) return out;
  fr.list.forEach(f => { const d = frData[f.c] && frData[f.c].d; (d && d.re || []).forEach(x => { if (x.to === fr.file) { const hs = S.history.find(y => y.id === x.s) || ((S.photos || []).find(y => y.id === x.s) ? {routineName: T('ta photo 📸', 'your photo 📸'), date: (S.photos.find(y => y.id === x.s).d) + 'T12:00'} : null); if (hs) out.push({n: d.name, e: x.e, h: hs, d: x.d}); } }); });
  return out.sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 6);
}
function frExLine(o) {
  const nm = esc(o.n);
  if (o.k === 'c') return `${nm} · ${o.r} min${o.st ? ` · ${(Math.round(o.st / 10) * 10).toLocaleString(LOC())} ${T('pas', 'steps')}` : ''}`;
  if (o.k === 's') return `${nm} · ${o.r} s`;
  if (o.w) { let w = o.w; if (o.u && o.u !== U()) w = Math.round(U() === 'kg' ? w / 2.20462 : w * 2.20462); return `${nm} · <b>${w} ${U()} × ${o.r}</b>${o.pr ? ' <span class="frpr">PR</span>' : ''}`; }
  if (o.r) return `${nm} · ${o.r} reps${o.pr ? ' <span class="frpr">PR</span>' : ''}`;
  return `${nm} · ${o.ns} ${T('séries', 'sets')}`;
}
const FR_EMO = ['🔥', '💪', '👏'];
/* Photos des amis : jamais collées dans la page (des centaines de Ko chacune) ; l'image est posée seulement quand elle approche de l'écran */
const FRIMG = new Map(); let friObs = null;
function friKey(src) { const k = 'f' + src.length + '_' + src.slice(-24).replace(/[^A-Za-z0-9]/g, ''); FRIMG.set(k, src); return k; }
function friFill() {
  const ims = document.querySelectorAll('img[data-fri]:not([src]), img[data-frp]:not([src])'); if (!ims.length) return;
  const set = im => { if (im.dataset.fri) { const v = FRIMG.get(im.dataset.fri); if (v) im.src = v; return; } const [c, pi] = im.dataset.frp.split('|'); frpGet(c, pi).then(v => { if (v) im.src = v; }); };
  if (!('IntersectionObserver' in window)) { ims.forEach(set); return; }
  if (!friObs) friObs = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const im = e.target; friObs.unobserve(im); set(im); }), {rootMargin: '800px 0px'});
  ims.forEach(im => friObs.observe(im));
}
const frImg = (f, s, src, pi) => `<img ${pi ? `data-frp="${esc(f.c)}|${esc(pi)}" decoding="async"` : src ? `data-fri="${friKey(src)}" decoding="async"` : `data-ph="${s.phId || s.id}"`} alt="" data-act="fr-phbig" data-c="${f.c}" style="width:100%;max-height:55vh;object-fit:cover;border-radius:12px;margin-top:10px;display:block;cursor:zoom-in;background:var(--card2);min-height:120px">`;
