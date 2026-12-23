'use strict';
/* ===================== 12.151.0 : signalements et modération =====================
   Signaler : xrep/{fiche}_{joueur} = {id, uid, n, why, txt, ts, v} (une fois par joueur et par fiche). Raison grave = la fiche est cachée tout de suite (exos.hd).
   Décider : écran « Modération », seulement pour le compte dont mod/{uid}.adm vaut true (à créer à la main dans la console Firebase).
   Sanction : mod/{uid} = {ban, n (avertissements), why, ts}. Banni = les règles Firestore refusent toute écriture en ligne, le carnet reste.
   Rien d'index.html n'est appelé au chargement (seulement dans des fonctions). */
const MDR_WHY = [['nude', 'Nudité ou contenu sexuel', 'Nudity or sexual content', 2], ['enfant', 'Photo d’un enfant', 'Photo of a child', 2], ['viol', 'Violence ou sang', 'Violence or gore', 2], ['haine', 'Haine ou insultes', 'Hate or insults', 2], ['prive', 'Vie privée (visage, adresse, nom)', 'Privacy (face, address, name)', 1],
  ['image', 'L’image ne montre pas cet exercice', 'The picture doesn’t show this exercise', 0], ['mus', 'Mauvais muscle', 'Wrong muscle', 0], ['danger', 'Consignes fausses ou dangereuses', 'Wrong or unsafe instructions', 0], ['autre', 'Autre', 'Other', 0]];
const mdrWhy = k => { const x = MDR_WHY.find(y => y[0] === k) || (typeof REP_WHY !== 'undefined' && REP_WHY.find(y => y[0] === k)) || (typeof AI_REP_WHY !== 'undefined' && AI_REP_WHY.find(y => y[0] === k)); return x ? T(x[1], x[2]) : T('Autre', 'Other'); };
const mdrGrave = k => ((MDR_WHY.find(y => y[0] === k) || [])[3] || 0);
const MDR_MAX = 3, MDR_SOC = ['friends', 'world', 'gleague', 'gguild', 'gchat', 'graid', 'ranks'];
const mdrGet = () => { try { return JSON.parse(localStorage.getItem('rl-mod') || '{}') || {}; } catch (e) { return {}; } }, mdrPut = o => { try { localStorage.setItem('rl-mod', JSON.stringify(o)); } catch (e) {} };
/* La sanction suit le compte : un autre compte sur le même téléphone n'est pas touché */
const mdrMe = () => { try { return fbMe(); } catch (e) { return null; } }; /* Firebase pas encore prêt = pas connecté */
const mdrMine = () => { const m = mdrGet(); if (!m.u) return m; const me = mdrMe(); return !me || me.uid === m.u ? m : {}; };
const mdrBan = () => !!mdrMine().ban, mdrAdm = () => !!mdrMine().adm;
/* Lu une fois par 12 h : avertissement, bannissement ou droits de modération */
async function mdrLoad(force) {
  const m = mdrGet(), me = mdrMe(); if (!me || !navigator.onLine) return; const same = m.u === me.uid; if (!force && same && Date.now() - (m.t || 0) < 12 * 36e5) { if (m.adm) mdrCount(); return; }
  try { const d = await fbDb().collection('mod').doc(me.uid).get(), x = d.exists ? d.data() : {}, o = {u: me.uid, t: Date.now(), ban: x.ban === true, n: +x.n || 0, why: String(x.why || ''), adm: x.adm === true, c: m.c || 0}; mdrPut(o);
    const was = same ? m : {};
    if (o.ban && !was.ban) { mdrSay(o); try { if (S.guild) await gldLeave(); } catch (e) {} render(); }
    else if (!o.ban && was.ban) { try { const fr = FRS(); fr.allowV = 0; fr.socOk = 0; save(); if (frOn()) frQueue(false); } catch (e) {} toast(T('Tes fonctions en ligne sont rétablies', 'Your online features are back')); render(); }
    else if (o.n > (was.n || 0)) mdrSay(o);
    if (o.adm) mdrCount();
  } catch (e) {}
}
/* 12.159.0 : droits relus à l'ouverture de « Confidentialité et compte » (une lecture par minute au plus) */
let mdrT = 0;
function mdrFresh() { if (Date.now() - mdrT < 60e3 || !mdrMe() || !navigator.onLine) return; mdrT = Date.now(); const was = mdrAdm(); mdrLoad(1).then(() => { if (mdrAdm() !== was && /^set/.test(cur().v)) render(); }); }
function mdrSay(o) {
  modal(`<h2 style="margin:0 0 6px">${o.ban ? T('Fonctions en ligne retirées', 'Online features removed') : T(`Avertissement ${o.n} sur ${MDR_MAX}`, `Warning ${o.n} of ${MDR_MAX}`)}</h2><p class="small">${T('Raison : ', 'Reason: ')}<b>${esc(mdrWhy(o.why))}</b></p>
    <p class="small muted">${o.ban ? T('Tu ne peux plus partager, écrire dans le chat, être dans une guilde, les amis ou les classements. Ton carnet, tes séances et ta sauvegarde ne changent pas.', 'You can no longer share, chat, or be in a guild, friends or rankings. Your log, workouts and backup don’t change.') : T(`Ce que tu as partagé a été retiré. Au ${MDR_MAX}e avertissement, tu perds les fonctions en ligne.`, `What you shared was removed. At warning ${MDR_MAX}, you lose online features.`)}</p>
    <p class="small muted">${T('Une erreur ? Écris à runelift.app@gmail.com.', 'A mistake? Write to runelift.app@gmail.com.')}</p><button class="btn primary block" data-act="close">OK</button>`);
}
const mdrCard = () => `<div class="card"><h3>${T('Fonctions en ligne retirées', 'Online features removed')}</h3><p class="small">${T('Raison : ', 'Reason: ')}${esc(mdrWhy(mdrMine().why))}</p><p class="small muted">${T('Ton carnet et tes séances marchent comme avant. Une erreur ? Écris à runelift.app@gmail.com.', 'Your log and workouts work as before. A mistake? Write to runelift.app@gmail.com.')}</p></div>`;
/* ----- Signaler une fiche d'exercice ----- */
let mdrR = null;
function mdrReport(id, name, lib) {
  mdrR = {id, name: String(name || '').slice(0, 60), k: ''};
  modal(`${shHead(T('Signaler', 'Report'), esc(mdrR.name))}<div class="sbd"><p class="small muted" style="margin:0 0 6px">${T('Pourquoi ? L’auteur ne saura pas que c’est toi.', 'Why? The author won’t know it was you.')}</p>
    <div class="chips" id="mdrk">${MDR_WHY.filter(x => !lib || !x[3]).map(([k, fr, en]) => `<button class="chip" data-act="mod-why" data-k="${k}" aria-pressed="false">${esc(T(fr, en))}</button>`).join('')}</div>
    <label for="mdrt">${T('Détail (optionnel)', 'Details (optional)')}</label><textarea id="mdrt" rows="3" maxlength="200" placeholder="${T('Exemple : c’est l’arrière d’épaule, pas le dos', 'Example: it’s the rear delts, not the back')}"></textarea></div>
    <div class="sft"><button class="btn primary block" data-act="mod-send">${T('Envoyer', 'Send')}</button></div>`, {id: 'mdrs'});
}
async function mdrSend() {
  const R = mdrR; if (!R) return; if (!R.k) { toast(T('Choisis une raison', 'Pick a reason')); return; } if (R.busy) return; R.busy = 1;
  const txt = (($('#mdrt') || {}).value || '').trim().slice(0, 200), grave = mdrGrave(R.k) > 0 && !/^lib_/.test(R.id);
  try { const u = await fdShWait(fbSignIn(false), 5000); if (!u) { toast(T('Connecte-toi pour signaler', 'Sign in to report')); R.busy = 0; return; }
    const db = fbDb(), r = db.collection('xrep').doc(R.id + '_' + u.uid), x = {id: R.id, uid: u.uid, n: R.name, why: R.k, txt, ts: firebase.firestore.FieldValue.serverTimestamp(), v: APP_VERSION};
    if (grave) { const b = db.batch(); b.set(r, x); b.update(db.collection('exos').doc(R.id), {hd: true}); try { await b.commit(); } catch (e) { await r.set(x); } /* déjà cachée, ou déjà approuvée par la modération : le signalement part quand même */ } else await r.set(x);
    const c = (S.custom || []).find(y => y.cid === R.id && y.sh === 2); if (grave && c && c.im) { const id = 'xs_' + c.cid; delete phCache[id]; phDel(id).catch(() => {}); delete c.im; save(); }
    Object.keys(xsC).forEach(k => delete xsC[k]); mdrR = null; closeAll(); render(); toast(grave ? T('Merci. La fiche est cachée en attendant la vérification.', 'Thanks. The page is hidden until it’s reviewed.') : T('Merci, on va vérifier', 'Thanks, we’ll check it'));
  } catch (e) { R.busy = 0; toast(T('Déjà signalé, ou envoi impossible pour l’instant', 'Already reported, or can’t send right now')); }
}
/* ----- Écran de modération (administrateur seulement ; les règles refusent la lecture à tous les autres) ----- */
let mdrD = null, mdrCt = 0;
async function mdrCount() { if (Date.now() - mdrCt < 36e5) return; mdrCt = Date.now(); try { const db = fbDb(), [a, b] = await Promise.all([db.collection('xrep').limit(20).get(), db.collection('reports').limit(20).get()]), c = a.docs.length + b.docs.length, m = mdrGet(), was = m.c || 0; mdrPut({...m, c}); if (c > was) notice(T(`Modération : ${c} signalement${c > 1 ? 's' : ''} à regarder`, `Moderation: ${c} report${c > 1 ? 's' : ''} to review`)); if (c !== was && !$('.sheet')) render(); } catch (e) {} }
const mdrDay = () => { const m = mdrMine(); return m.adm && m.c ? `<div class="card"><div class="row between" style="gap:10px"><span><b>${T('Modération', 'Moderation')}</b><br><span class="small muted">${T(`${m.c} signalement${m.c > 1 ? 's' : ''} à regarder`, `${m.c} report${m.c > 1 ? 's' : ''} to review`)}</span></span><button class="btn primary sm" data-act="mod-open">${T('Regarder', 'Review')}</button></div></div>` : ''; };
async function mdrOpen() {
  if (!mdrAdm()) return; modal(`${shHead(T('Modération', 'Moderation'))}<div class="sbd" id="mdrb"><p class="small muted">${T('Chargement…', 'Loading…')}</p></div>`, {fs: true, id: 'mdrd'});
  try { const db = fbDb(), [a, b, z] = await Promise.all([db.collection('xrep').orderBy('ts', 'desc').limit(40).get(), db.collection('reports').limit(40).get(), db.collection('mod').where('ban', '==', true).limit(40).get()]), G = new Map();
    a.docs.forEach(d => { const x = d.data(), g = G.get(x.id) || {id: String(x.id), n: String(x.n || ''), lib: /^lib_/.test(x.id), L: []}; g.L.push({id: d.id, why: x.why, txt: String(x.txt || '')}); G.set(x.id, g); });
    const E = [...G.values()]; await Promise.all(E.filter(g => !g.lib).map(async g => { const d = await db.collection('exos').doc(g.id).get(); g.x = d.exists ? d.data() : null; }));
    const R = b.docs.map(d => { const x = d.data(); return {id: d.id, who: String(x.who || ''), why: x.why, txt: String(x.txt || ''), n: String(x.n || ''), ctx: String(x.ctx || '')}; });
    const W = {}; await Promise.all([...new Set([...E.map(g => g.x && g.x.by), ...R.map(r => r.who)])].filter(u => /^[A-Za-z0-9]{6,128}$/.test(u || '')).map(async u => { try { const d = await db.collection('mod').doc(u).get(); W[u] = d.exists ? d.data() : {}; } catch (e) { W[u] = {}; } }));
    const top = g => Math.max(...g.L.map(l => mdrGrave(l.why))); E.sort((p, q) => top(q) - top(p)); mdrD = {E, R, W, B: z.docs.map(d => ({u: d.id, ...d.data()}))}; mdrDraw();
  } catch (e) { const b = $('#mdrb'); if (b) b.innerHTML = `<p class="small">${esc(T('Lecture impossible : ', 'Cannot read: ') + (e.message || e))}</p>`; }
}
function mdrDraw() {
  const b = $('#mdrb'), D = mdrD; if (!b || !D) return; const warn = u => +((D.W[u] || {}).n) || 0, btn = (act, i, lab, cls = '') => `<button class="btn sm ${cls}" data-act="${act}" data-i="${i}">${lab}</button>`;
  const exo = (g, i) => { const x = g.x, lv = Math.max(...g.L.map(l => mdrGrave(l.why))), L = g.lib ? LIBMAP[g.id.slice(4)] : null, w = x ? warn(x.by) : 0;
    return `<div class="card"><b>${esc(x ? x.n : g.n)}</b>${x && x.hd ? ` <span class="small muted">· ${T('cachée', 'hidden')}</span>` : ''}${g.L.map(l => `<p class="small" style="margin:6px 0 0"><b${mdrGrave(l.why) ? ' style="color:var(--bad)"' : ''}>${esc(mdrWhy(l.why))}</b>${l.txt ? ' : ' + esc(l.txt) : ''}</p>`).join('')}
      ${x ? `<p class="small muted" style="margin:6px 0 0">${esc((x.p || []).map(musN).join(', '))}${(x.s || []).length ? ' + ' + esc(x.s.map(musN).join(', ')) : ''}<br>${esc(x.df || '').replace(/\n/g, ' · ')}</p><p class="small muted" style="margin:6px 0 0">${T(`Avertissements de l’auteur : ${w} sur ${MDR_MAX}`, `Author’s warnings: ${w} of ${MDR_MAX}`)}</p>` : L ? `<p class="small muted" style="margin:6px 0 0">${esc(L.p.map(musN).join(', '))}${L.s.length ? ' + ' + esc(L.s.map(musN).join(', ')) : ''}</p>` : `<p class="small muted" style="margin:6px 0 0">${T('Fiche déjà effacée.', 'Page already deleted.')}</p>`}
      ${x && x.im ? g.d ? `<div class="exoimg own"${g.see ? '' : ` data-act="mod-see" data-i="${i}" role="button" tabindex="0" aria-label="${T('Montrer la photo', 'Show the photo')}"`} style="overflow:hidden"><img alt="" src="${esc(g.d)}"${g.see ? '' : ' style="filter:blur(22px)"'}></div>${g.see ? '' : `<p class="small muted" style="margin:4px 0 0">${T('Photo floutée : touche pour la voir.', 'Blurred photo: tap to see it.')}</p>`}` : btn('mod-img', i, T('Charger la photo (floutée)', 'Load the photo (blurred)')) : ''}
      ${g.L.some(l => l.why === 'enfant') ? `<p class="small" style="margin:8px 0 0;color:#f5c542">${T('Si la photo montre un enfant de façon sexuelle : ne la copie pas et ne l’envoie à personne. Signale-la tout de suite à Cyberaide.ca, avant de la retirer.', 'If the photo shows a child in a sexual way: don’t copy it or send it to anyone. Report it right away at Cybertip.ca, before removing it.')}</p>` : ''}
      <div class="row wrap" style="gap:8px;margin-top:10px">${!x ? btn('mod-ok', i, T('Réglé', 'Done'), 'primary') : `${btn('mod-ok', i, T('Rien de mal', 'Nothing wrong'))}${btn('mod-del', i, T('Retirer', 'Remove'))}${btn('mod-warn', i, T('Retirer et avertir', 'Remove and warn'), lv < 2 ? 'primary' : '')}${btn('mod-ban', i, T('Bannir', 'Ban'), lv > 1 ? 'danger' : '')}`}</div></div>`; };
  const libs = D.E.some(g => g.lib);
  b.innerHTML = `<h3>${T('Exercices et étirements', 'Exercises and stretches')} (${D.E.length})</h3>${D.E.length ? D.E.map(exo).join('') : `<p class="small muted">${T('Rien à regarder.', 'Nothing to review.')}</p>`}${libs ? `<button class="btn block sm" data-act="mod-copy">${T('Copier les erreurs de la bibliothèque', 'Copy library mistakes')}</button>` : ''}
    <h3 style="margin-top:18px">${T('Joueurs', 'Players')} (${D.R.length})</h3>${D.R.length ? D.R.map((r, i) => `<div class="card"><b>${esc(r.n || '?')}</b><p class="small" style="margin:6px 0 0"><b>${esc(mdrWhy(r.why))}</b>${r.txt ? ' : « ' + esc(r.txt) + ' »' : ''}</p>${r.who === 'ia' ? `<p class="small muted" style="margin:4px 0 0">${T('Réponse de l’IA (aucun joueur à sanctionner)', 'AI answer (no player to sanction)')}</p>` : `<p class="small muted" style="margin:4px 0 0">${T(`Avertissements : ${warn(r.who)} sur ${MDR_MAX}`, `Warnings: ${warn(r.who)} of ${MDR_MAX}`)}</p>`}<div class="row wrap" style="gap:8px;margin-top:10px">${r.who === 'ia' ? btn('mod-uok', i, T('Réglé', 'Done'), 'primary') : `${btn('mod-uok', i, T('Rien de mal', 'Nothing wrong'))}${btn('mod-uwarn', i, T('Avertir', 'Warn'), 'primary')}${btn('mod-uban', i, T('Bannir', 'Ban'), 'danger')}`}</div></div>`).join('') : `<p class="small muted">${T('Rien à regarder.', 'Nothing to review.')}</p>`}
    <h3 style="margin-top:18px">${T('Joueurs bannis', 'Banned players')} (${D.B.length})</h3>${D.B.length ? D.B.map((x, i) => `<div class="card row between"><span class="small"><b>${esc(x.u.slice(0, 8))}</b><br><span class="muted">${esc(mdrWhy(x.why))}</span></span>${btn('mod-unban', i, T('Débannir', 'Unban'))}</div>`).join('') : `<p class="small muted">${T('Personne.', 'Nobody.')}</p>`}`;
}
/* Efface tout ce que le joueur montre en ligne ; sa sauvegarde privée n'est jamais touchée */
async function mdrPurge(uid) {
  const db = fbDb(), q = await db.collection('exos').where('by', '==', uid).limit(200).get(); for (const d of q.docs) await mdrKill(d.id, !!d.data().im);
  for (const c of ['lb', 'users', 'coachs']) await db.collection(c).doc(uid).delete();
}
async function mdrKill(id, im) { const b = fbDb().batch(); if (im) b.delete(fbDb().collection('exoimg').doc(id)); b.delete(fbDb().collection('exos').doc(id)); await b.commit(); }
async function mdrSet(uid, ban, n, why) { await fbDb().collection('mod').doc(uid).set({ban, n, why, ts: firebase.firestore.FieldValue.serverTimestamp()}); }
async function mdrDo(kind, g, user) { /* kind : ok | del | warn | ban ; user = signalement d'un joueur */
  const D = mdrD, db = fbDb(), me = mdrMe(), uid = user ? g.who : g.x && g.x.by, w = uid ? D.W[uid] || {} : {}, n = (+w.n || 0) + (kind === 'warn' ? 1 : 0), ban = kind === 'ban' || (kind === 'warn' && n >= MDR_MAX), why = user ? g.why : g.L.slice().sort((a, b) => mdrGrave(b.why) - mdrGrave(a.why))[0].why;
  if ((kind === 'warn' || kind === 'ban') && (!uid || (me && uid === me.uid) || w.adm)) { toast(T('Tu ne peux pas sanctionner ce compte', 'You can’t sanction this account')); return; }
  const q = ban ? T(`Bannir ce joueur de tout ce qui est en ligne ?${kind === 'warn' ? ` C’est son ${MDR_MAX}e avertissement.` : ''} Ses fiches partagées, sa carte d’ami et son classement sont effacés. Il garde son carnet.`, `Ban this player from everything online?${kind === 'warn' ? ` This is warning ${MDR_MAX}.` : ''} Their shared pages, friend card and ranking are deleted. They keep their log.`) : kind === 'del' ? T('Retirer cette fiche de la base commune ?', 'Remove this page from the shared library?') : '';
  if (q && !await askConfirm(q, ban ? T('Bannir', 'Ban') : T('Retirer', 'Remove'))) return;
  try {
    if (kind === 'ok') { if (!user && g.x) await db.collection('exos').doc(g.id).update({hd: false, ok: true}); }
    else { if (kind !== 'del') { await mdrSet(uid, ban, n, why); D.W[uid] = {...w, ban, n}; } if (!user && g.x) await mdrKill(g.id, !!g.x.im); if (ban) { await mdrPurge(uid); D.B.unshift({u: uid, ban: true, n, why}); D.E.forEach(e => { if (e !== g && e.x && e.x.by === uid) e.x = null; }); } }
    if (user) { await db.collection('reports').doc(g.id).delete(); D.R = D.R.filter(x => x !== g); } else { for (const l of g.L) await db.collection('xrep').doc(l.id).delete(); D.E = D.E.filter(x => x !== g); }
    const m = mdrGet(); mdrPut({...m, c: D.E.reduce((t, x) => t + x.L.length, 0) + D.R.length}); Object.keys(xsC).forEach(k => delete xsC[k]);
    toast(ban ? T('Joueur banni', 'Player banned') : kind === 'warn' ? T(`Averti (${n} sur ${MDR_MAX})`, `Warned (${n} of ${MDR_MAX})`) : kind === 'del' ? T('Fiche retirée', 'Page removed') : T('Réglé', 'Done')); mdrDraw();
  } catch (e) { toast(T('Pas réussi : ', 'Failed: ') + String(e.code || e.message || e).slice(0, 80)); }
}
function mdrAct(act, b) {
  const D = mdrD, i = +b.dataset.i;
  if (act === 'mod-why') { if (mdrR) { mdrR.k = b.dataset.k; document.querySelectorAll('#mdrk .chip').forEach(c => { const on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }); } return true; }
  if (act === 'mod-send') { mdrSend(); return true; } if (act === 'mod-open') { mdrOpen(); return true; } if (!D) return true;
  if (act === 'mod-img') { const g = D.E[i]; fbDb().collection('exoimg').doc(g.id).get().then(d => { const v = d.exists ? d.data().d : ''; if (/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v || '')) g.d = v; else toast(T('Photo introuvable', 'Photo not found')); mdrDraw(); }).catch(() => toast(T('Photo impossible à lire', 'Can’t read the photo'))); }
  else if (act === 'mod-see') { D.E[i].see = 1; mdrDraw(); }
  else if (act === 'mod-copy') copy(D.E.filter(g => g.lib).map(g => { const L = LIBMAP[g.id.slice(4)]; return `${g.id.slice(4)} ${L ? L.name + ' [' + L.p.join(',') + ' + ' + L.s.join(',') + ']' : g.n} : ` + g.L.map(l => mdrWhy(l.why) + (l.txt ? ' (' + l.txt + ')' : '')).join(' ; '); }).join('\n'));
  else if (act === 'mod-unban') { const x = D.B[i]; askConfirm(T('Rendre les fonctions en ligne à ce joueur ?', 'Give this player their online features back?'), T('Débannir', 'Unban')).then(ok => { if (ok) mdrSet(x.u, false, 0, '').then(() => { D.B.splice(i, 1); mdrDraw(); toast(T('Joueur débanni', 'Player unbanned')); }, e => toast(String(e.message || e))); }); }
  else { const u = /^mod-u/.test(act), k = act.replace(/^mod-u?/, ''), g = (u ? D.R : D.E)[i]; if (g && ['ok', 'del', 'warn', 'ban'].includes(k)) mdrDo(k, g, u); }
  return true;
}
