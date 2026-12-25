/* ---------- Signaler et bloquer (exigé par Google Play pour les applis où les gens partagent du contenu) ----------
   Bloquer : la personne disparaît de mes amis, de mes ligues, du classement, de mes recherches et ne peut plus m'envoyer de demande.
   Signaler : un document dans reports/, lu seulement par le propriétaire de l'appli (console Firebase). */
const BLK = () => (FRS().block = FRS().block || []);
const isBlk = id => { const u = String(id || '').replace(/^fb:/, ''); return !!u && BLK().some(x => x.u === u); };
function usrBlock(u, n) {
  u = sUid(u); if (!u || isBlk(u)) return; const fr = FRS(), c = 'fb:' + u;
  BLK().push({u, n: String(n || '').slice(0, 40), t: new Date().toISOString()});
  fr.list = fr.list.filter(x => x.c !== c); fr.re = (fr.re || []).filter(x => x.to !== c); fr.reqIn = (fr.reqIn || []).filter(x => x.uid !== u); fr.reqOut = (fr.reqOut || []).filter(x => x.uid !== u); delete frData[c];
  try { ptBlocked(u); } catch (e) {} try { frSaveCache(); } catch (e) {} save(); fbAllowSync(); fbWatch(); blkSync(); if (frOn()) frQueue(false); lgData = null; lbData = null;
  toast(T(`${n || 'Cette personne'} est bloquée`, `${n || 'This person'} is blocked`));
}
function usrUnblock(u) { FRS().block = BLK().filter(x => x.u !== u); save(); blkSync(); lgData = null; lbData = null; toast(T('Débloqué', 'Unblocked')); }
/* Audit du 2026-12-25 (S6) : la liste de blocage est aussi gardée en ligne (blk/{moi}, lisible par moi seul). Les règles s'en servent pour refuser
   tout message d'une personne bloquée, même si son appli est modifiée. Écrite seulement quand elle change (fr.blkS), jamais pour une liste vide jamais envoyée. */
let blkT = 0;
function blkSync() {
  if (blkT) return; /* déjà prévu : la liste est relue au moment d'écrire (fbWatch appelle souvent, il ne doit pas repousser l'envoi) */
  blkT = setTimeout(async () => {
    blkT = 0; const u = fbMe(), fr = FRS(); if (!u || !fr.fb) return;
    const ids = BLK().map(x => x.u).filter(Boolean).slice(-200), sig = ids.join(','); if ((fr.blkS || '') === sig) return;
    try { await fbDb().collection('blk').doc(u.uid).set({u: ids}); fr.blkS = sig; saveLocal(); } catch (e) { fbErr(e, 'blocage'); }
  }, 800);
}
/* Audit du 2026-12-25 (S9) : un signalement avait un identifiant au hasard, donc aucune limite : un compte pouvait en écrire des milliers et noyer la modération.
   Comme pour les tickets, l'identifiant est imposé : <compte>_<minuit UTC en ms>_<0 à max-1>. Les règles refusent une place déjà prise (update: if false) :
   on essaie la suivante. Rend faux quand la limite du jour est atteinte. */
async function fsDaily(col, uid, max, data) {
  const now = Date.now(), day0 = Math.floor(now / 864e5) * 864e5, K = 'rl-fsd';
  let M = {}; try { M = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) {}
  const mem = Array.isArray(M[col]) && M[col][0] === day0 && M[col][2] === uid ? +M[col][1] || 0 : 0, keep = n => { M[col] = [day0, n, uid]; try { localStorage.setItem(K, JSON.stringify(M)); } catch (e) {} };
  /* la place suivante est retenue sur l'appareil : pas de refus en série ; près de minuit UTC, l'horloge de l'appareil peut être d'un jour à côté */
  const days = [day0]; if (now - day0 < 6e5) days.push(day0 - 864e5); else if (day0 + 864e5 - now < 6e5) days.push(day0 + 864e5);
  for (const day of days) for (let k = day === day0 ? mem : 0; k < max; k++) {
    try { await fbDb().collection(col).doc(uid + '_' + day + '_' + k).set(data); if (day === day0) keep(k + 1); return true; }
    catch (e) { if (e.code !== 'permission-denied') throw e; } /* place déjà prise aujourd'hui : la suivante */
  }
  keep(max); return false;
}
/* Empreinte courte d'un identifiant de compte (16 caractères) : sert d'identifiant aux rapports d'erreur automatiques, sans y écrire le compte en clair */
async function uidPrint(uid) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(uid))); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16); }
const REP_MAX = 10;
const repFull = () => toast(T('Tu as atteint la limite de signalements pour aujourd’hui. Pour une urgence, écris à runelift.app@gmail.com', 'You reached today’s report limit. For something urgent, write to runelift.app@gmail.com'));
const REP_WHY = [['harc', 'Harcèlement ou insultes', 'Harassment or insults'], ['sex', 'Contenu sexuel ou choquant', 'Sexual or shocking content'], ['mineur', 'Mise en danger d’une personne mineure', 'Child endangerment'], ['nom', 'Nom ou photo inapproprié', 'Inappropriate name or photo'], ['triche', 'Triche', 'Cheating'], ['spam', 'Spam ou arnaque', 'Spam or scam'], ['autre', 'Autre', 'Other']];
let repCtx = null;
function usrMenu(u, n, x, t) {
  u = sUid(u); if (!u) return; const me = fbMe(); if (me && me.uid === u) return; const blk = isBlk(u);
  modal(`<div class="row between"><h2 style="margin:0">${esc(n || '?')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <button class="btn block" style="margin-top:12px" data-act="usr-rep" data-u="${u}" data-n="${esc(n || '')}" data-x="${esc(x || '')}" data-t="${esc(t || '')}">${ic('alert', 18)} ${T('Signaler', 'Report')}</button>
    <button class="btn block" style="margin-top:8px${blk ? '' : ';color:var(--bad)'}" data-act="${blk ? 'usr-unblk' : 'usr-blk'}" data-u="${u}" data-n="${esc(n || '')}">${ic('lock', 18)} ${blk ? T('Débloquer', 'Unblock') : T('Bloquer', 'Block')}</button>
    ${blk ? '' : `<p class="small muted" style="margin:10px 0 0">${T('Bloquer : cette personne n\'apparaît plus dans tes amis, tes ligues, le classement et tes recherches, et ne peut plus t\'envoyer de demande.', 'Block: this person no longer appears in your friends, leagues, ranking and searches, and can no longer send you requests.')}</p>`}`);
}
function usrReport(u, n, x, t) {
  repCtx = {u: sUid(u), n: String(n || '').slice(0, 40), x: String(x || '').slice(0, 20), t: String(t || '').slice(0, 300)}; if (!repCtx.u) return;
  closeAll(); modal(`<div class="row between"><h2 style="margin:0">${T('Signaler', 'Report')} ${esc(repCtx.n)}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small muted" style="margin:6px 0 10px">${T('Pourquoi? Ton signalement est anonyme pour cette personne.', 'Why? Your report is anonymous to this person.')}</p>
    ${REP_WHY.map(([k, fr, en]) => `<button class="btn block" style="margin-top:6px;justify-content:flex-start" data-act="rep-send" data-k="${k}">${esc(T(fr, en))}</button>`).join('')}`);
}
async function repSend(k) {
  const c = repCtx; if (!c) return; closeAll();
  const u = await fbSignIn(false).catch(() => null); if (!u) { toast(T('Connecte-toi pour signaler', 'Sign in to report')); return; }
  try { if (!await fsDaily('reports', u.uid, REP_MAX, {by: u.uid, who: c.u, why: k, ctx: c.x, txt: c.t, n: c.n, t: new Date().toISOString(), v: APP_VERSION})) { repFull(); return; } } catch (e) { toast(T('Envoi impossible pour le moment', 'Could not send right now')); return; }
  modal(`<h2 style="margin:0 0 6px">${T('Merci', 'Thank you')}</h2><p class="small">${T('Ton signalement a été envoyé. Nous l’examinerons le plus vite possible.', 'Your report was sent. We’ll review it as soon as possible.')}</p>
    ${isBlk(c.u) ? '' : `<button class="btn block" style="margin-top:8px;color:var(--bad)" data-act="usr-blk" data-u="${c.u}" data-n="${esc(c.n)}">${T('Bloquer aussi', 'Block as well')} ${esc(c.n)}</button>`}<button class="btn primary block" style="margin-top:8px" data-act="close">OK</button>`);
}

/* ---------- 12.171.0 : signaler une réponse de l'IA (exigé par Google Play pour le contenu généré par IA) ----------
   Va dans « reports » avec who = 'ia' (écran Modération : seulement « Réglé ») ; sans compte : courriel prérempli. */
const AI_REP_WHY = [['ia_dang', 'Conseil dangereux pour la santé', 'Dangerous health advice'], ['ia_faux', 'Faux ou inventé', 'Wrong or made up'], ['ia_choc', 'Choquant ou offensant', 'Shocking or offensive'], ['ia_autre', 'Autre', 'Other']];
let aiRepCtx = null;
function aiReport(src, txt, done) {
  aiRepCtx = {src: String(src || 'ia').slice(0, 20), txt: String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 300), done};
  modal(`${shHead(T('Signaler cette réponse', 'Report this answer'))}<div class="sbd"><p class="small muted" style="margin:0 0 8px">${T('Ton signalement nous aide à corriger l’IA. La réponse et ta question sont envoyées à l’équipe de Runelift, rien d’autre.', 'Your report helps us improve the AI. The answer and your question are sent to the Runelift team, nothing else.')}</p>
    ${AI_REP_WHY.map(([k, fr, en]) => `<button class="btn block" style="margin-top:6px;justify-content:flex-start" data-act="ai-rep-send" data-k="${k}">${esc(T(fr, en))}</button>`).join('')}</div>`, {id: 'airep'});
}
async function aiRepSend(k) {
  const c = aiRepCtx; if (!c) return; aiRepCtx = null; closeModal();
  const u = await fbSignIn(false).catch(() => null);
  if (u) { try { if (!await fsDaily('reports', u.uid, REP_MAX, {by: u.uid, who: 'ia', why: k, ctx: c.src, txt: c.txt, n: T('Réponse de l’IA', 'AI answer'), t: new Date().toISOString(), v: APP_VERSION})) { repFull(); return; } } catch (e) { toast(T('Envoi impossible pour le moment', 'Could not send right now')); return; } if (c.done) c.done(); toast(T('Merci, la réponse est signalée', 'Thanks, the answer is reported')); return; }
  const why = (AI_REP_WHY.find(x => x[0] === k) || [])[1] || k, href = `mailto:runelift.app@gmail.com?subject=${encodeURIComponent(T('Signalement d’une réponse de l’IA', 'AI answer report'))}&body=${encodeURIComponent(`${why}\n\n${c.txt}\n\nv${APP_VERSION}`)}`;
  if (c.done) c.done(); modal(`${shHead(T('Presque fini', 'Almost done'))}<div class="sbd"><p class="small">${T('Tu n’es pas connecté : envoie le signalement par courriel. Le message est déjà rédigé.', 'You’re not signed in: send the report by email. The message is already written.')}</p><a class="btn primary block" data-ext="1" href="${esc(href)}">${ic('send', 16)} ${T('Envoyer par courriel', 'Send by email')}</a></div>`, {id: 'airep2'});
}

/* ---------- 12.171.0 : règles de la communauté, acceptées une fois avant d'écrire en ligne (chat, commentaire, pseudo, partage) ---------- */
const UGC_RULES = () => [T('Respecte les autres : pas d’insultes, de harcèlement ni de menaces.', 'Respect others: no insults, harassment or threats.'), T('Pas de contenu sexuel, violent ou haineux, ni de photo d’une autre personne sans son accord.', 'No sexual, violent or hateful content, and no photo of someone else without their consent.'), T('Aucun contenu sexuel impliquant une personne mineure : il est retiré, le compte est banni et le cas est signalé aux autorités.', 'No sexual content involving a minor: it is removed, the account is banned and the case is reported to the authorities.'), T('Pas d’adresse, de numéro de téléphone ni d’information privée.', 'No address, phone number or private information.'), T('Pas de spam, d’arnaque ni de publicité.', 'No spam, scams or ads.'), T('Pas de triche dans les classements, les défis et les raids.', 'No cheating in rankings, challenges and raids.')];
const ugcAge = () => { try { const d = S.settings.dob; if (!d || d.length < 10) return 99; const n = new Date(), b = new Date(d + 'T12:00'); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; } catch (e) { return 99; } };
let ugcRes = null;
function ugcGate() {
  if (S.settings.ugcOk) return Promise.resolve(true);
  if (ugcAge() < 16) { toast(T('Les fonctions en ligne sont réservées aux 16 ans et plus', 'Online features are for ages 16 and up')); return Promise.resolve(false); }
  if (ugcRes) ugcRes(false);
  return new Promise(res => { ugcRes = res;
    modal(`${shHead(T('Règles de la communauté', 'Community rules'))}<div class="sbd"><p class="small" style="margin:0 0 8px">${T('Avant d’écrire ou de partager en ligne, tu acceptes ces règles :', 'Before writing or sharing online, you agree to these rules:')}</p><ul class="small" style="margin:0 0 8px;padding-left:18px;line-height:1.5">${UGC_RULES().map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="small muted" style="margin:0">${T('Tu dois avoir 16 ans ou plus (à 16 ou 17 ans, avec l’autorisation de ton parent là où la loi l’exige). Le compte d’une personne trop jeune peut être suspendu. Tout le monde peut signaler un message ou un joueur. Un contenu qui enfreint ces règles est retiré, et son auteur peut être averti ou banni de tout ce qui est en ligne.', 'You must be 16 or older (at 16 or 17, with your parent’s permission where the law requires it). An underage account may be suspended. Anyone can report a message or a player. Content that breaks these rules is removed, and its author can be warned or banned from everything online.')}</p></div>
      <div class="sft"><button class="btn primary block" data-act="ugc-ok">${T('J’ai 16 ans ou plus et j’accepte', 'I’m 16 or older and I agree')}</button><button class="btn block ghost" data-act="ugc-no">${T('Pas maintenant', 'Not now')}</button></div>`, {id: 'ugcr', onclose: () => { if (ugcRes) { const r = ugcRes; ugcRes = null; r(false); } }});
  });
}
function ugcDone(ok) { if (ok) { S.settings.ugcOk = new Date().toISOString().slice(0, 10); save(); } const r = ugcRes; ugcRes = null; closeModal(); if (r) r(!!ok); }
function ugcRulesShow() { modal(`${shHead(T('Règles de la communauté', 'Community rules'))}<div class="sbd"><ul class="small" style="margin:0;padding-left:18px;line-height:1.5">${UGC_RULES().map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="small muted">${T('16 ans et plus. Chaque signalement est examiné, en général dans les 48 heures. Un contenu qui enfreint ces règles est retiré ; son auteur peut être averti ou banni.', '16 and older. Each report is reviewed, usually within 48 hours. Content that breaks these rules is removed; its author can be warned or banned.')}</p></div>`, {id: 'ugcr2'}); }

/* ---------- Avertissement santé (12.171.0 ; audit du 2026-12-25, L9 et L4) ----------
   Accepté seulement par son bouton : fermer la fenêtre autrement ne vaut plus acceptation, elle revient. La version du texte et la date sont gardées
   (S.settings.hlth), comme l'acceptation des conditions et de la politique de confidentialité (S.settings.cgu) : c'est la preuve que le joueur a été informé.
   HLTH_V et CGU_V : à changer quand le texte change, pour que chacun le revoie une fois. */
const HLTH_V = 2, CGU_V = '2026-12-25';
const hlthDone = () => (S.settings.hlth || {}).v === HLTH_V;
const cguDone = () => (S.settings.cgu || {}).v === CGU_V;
function cguOk() { S.settings.cgu = {v: CGU_V, t: new Date().toISOString()}; }
function hlthText() {
  const li = (b, t) => `<li><b>${b}</b> ${t}</li>`;
  return `<p class="small" style="margin:0 0 8px">${T('Runelift est un carnet d’entraînement et de nutrition. Ce n’est pas un service médical. L’appli, ses programmes, ses calculs (calories, charges, fréquence cardiaque) et les réponses de l’IA ne remplacent pas l’avis d’un médecin, d’un nutritionniste ou d’un kinésiologue.', 'Runelift is a training and nutrition log. It is not a medical service. The app, its programs, its calculations (calories, loads, heart rate) and the AI’s answers do not replace advice from a doctor, a dietitian or a kinesiologist.')}</p>
    <ul class="small" style="margin:0;padding-left:18px;line-height:1.5">${li(T('Consulte d’abord un professionnel de la santé', 'Talk to a health professional first'), T('avant de commencer ou de changer un programme d’exercice ou d’alimentation si tu as un problème de santé (cœur, tension, diabète, blessure, trouble alimentaire), si tu es enceinte ou viens d’accoucher, si tu prends des médicaments, ou si tu as moins de 18 ans.', 'before starting or changing an exercise or eating program if you have a health condition (heart, blood pressure, diabetes, injury, eating disorder), are pregnant or recently gave birth, take medication, or are under 18.'))}
    ${li(T('Arrête tout de suite', 'Stop right away'), T('en cas de douleur à la poitrine, d’essoufflement inhabituel, d’étourdissement, de douleur vive ou de malaise. En cas d’urgence, appelle le 911.', 'if you feel chest pain, unusual shortness of breath, dizziness, sharp pain or faintness. In an emergency, call 911.'))}
    ${li(T('Les chiffres sont des estimations.', 'Numbers are estimates.'), T('Les aliments ajoutés par d’autres joueurs et les réponses de l’IA peuvent contenir des erreurs : vérifie l’étiquette, surtout en cas d’allergie ou de diabète.', 'Foods added by other players and AI answers can contain errors: check the label, especially with an allergy or diabetes.'))}
    ${li(T('L’exercice comporte un risque de blessure.', 'Exercise carries a risk of injury.'), T('Tu choisis tes exercices et tes charges, tu t’échauffes, et tu t’entraînes à ton rythme dans un endroit sûr.', 'You choose your exercises and loads, you warm up, and you train at your own pace in a safe place.'))}</ul>`;
}
let hlthT = 0;
function hlthNote(show) {
  if (show === true) { modal(`${shHead(T('Avant de t’entraîner', 'Before you train'))}<div class="sbd">${hlthText()}</div><div class="sft"><button class="btn block" data-act="close">${T('Fermer', 'Close')}</button></div>`, {id: 'hlthv'}); return; }
  clearTimeout(hlthT);
  if (hlthDone() || !S.settings.onboarded || $('#hlth') || (navigator.webdriver && !window.hlthTest)) return; /* tests automatisés : pas de fenêtre surprise */
  if (S.active || modals.length || $('#ob')) { hlthT = setTimeout(hlthNote, 20000); return; } /* jamais au milieu d'une séance ni par-dessus une autre fenêtre : un peu plus tard */
  const legal = cguDone() ? '' : `<p class="small muted" style="margin:0 0 8px">${T('En continuant, tu acceptes aussi les', 'By continuing, you also accept the')} <a href="conditions.html${isEN() ? '#en' : ''}" target="_blank" rel="noopener">${T('conditions d’utilisation', 'terms of use')}</a> ${T('et la', 'and the')} <a href="privacy.html${isEN() ? '#en' : ''}" target="_blank" rel="noopener">${T('politique de confidentialité', 'privacy policy')}</a>${T(', mises à jour le 25 décembre 2026.', ', updated on December 25, 2026.')}</p>`;
  modal(`${shHead(T('Avant de t’entraîner', 'Before you train'))}<div class="sbd">${hlthText()}</div>
    <div class="sft">${legal}<button class="btn primary block" data-act="hlth-ok">${T('J’ai lu et compris', 'I have read and understood')}</button></div>`, {id: 'hlth', onclose: () => { if (!hlthDone()) hlthT = setTimeout(hlthNote, 1500); }});
}
function hlthOk() { S.settings.hlth = {v: HLTH_V, t: new Date().toISOString()}; if (!cguDone()) cguOk(); delete S.settings.hlthOk; save(); }

