/* ---------- Signaler et bloquer (exigé par Google Play pour les applis où les gens partagent du contenu) ----------
   Bloquer : la personne disparaît de mes amis, de mes ligues, du classement, de mes recherches et ne peut plus m'envoyer de demande.
   Signaler : un document dans reports/, lu seulement par le propriétaire de l'appli (console Firebase). */
const BLK = () => (FRS().block = FRS().block || []);
const isBlk = id => { const u = String(id || '').replace(/^fb:/, ''); return !!u && BLK().some(x => x.u === u); };
function usrBlock(u, n) {
  u = sUid(u); if (!u || isBlk(u)) return; const fr = FRS(), c = 'fb:' + u;
  BLK().push({u, n: String(n || '').slice(0, 40), t: new Date().toISOString()});
  fr.list = fr.list.filter(x => x.c !== c); fr.re = (fr.re || []).filter(x => x.to !== c); fr.reqIn = (fr.reqIn || []).filter(x => x.uid !== u); fr.reqOut = (fr.reqOut || []).filter(x => x.uid !== u); delete frData[c];
  try { ptBlocked(u); } catch (e) {} try { frSaveCache(); } catch (e) {} save(); fbAllowSync(); fbWatch(); if (frOn()) frQueue(false); lgData = null; lbData = null;
  toast(T(`${n || 'Cette personne'} est bloquée`, `${n || 'This person'} is blocked`));
}
function usrUnblock(u) { FRS().block = BLK().filter(x => x.u !== u); save(); lgData = null; lbData = null; toast(T('Débloqué', 'Unblocked')); }
const REP_WHY = [['harc', 'Harcèlement ou insultes', 'Harassment or insults'], ['sex', 'Contenu sexuel ou choquant', 'Sexual or shocking content'], ['nom', 'Nom ou photo inapproprié', 'Inappropriate name or photo'], ['triche', 'Triche', 'Cheating'], ['spam', 'Spam ou arnaque', 'Spam or scam'], ['autre', 'Autre', 'Other']];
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
  try { await fbDb().collection('reports').add({by: u.uid, who: c.u, why: k, ctx: c.x, txt: c.t, n: c.n, t: new Date().toISOString(), v: APP_VERSION}); } catch (e) { toast(T('Envoi impossible pour le moment', 'Could not send right now')); return; }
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
  if (u) { try { await fbDb().collection('reports').add({by: u.uid, who: 'ia', why: k, ctx: c.src, txt: c.txt, n: T('Réponse de l’IA', 'AI answer'), t: new Date().toISOString(), v: APP_VERSION}); } catch (e) { toast(T('Envoi impossible pour le moment', 'Could not send right now')); return; } if (c.done) c.done(); toast(T('Merci, la réponse est signalée', 'Thanks, the answer is reported')); return; }
  const why = (AI_REP_WHY.find(x => x[0] === k) || [])[1] || k, href = `mailto:runelift.app@gmail.com?subject=${encodeURIComponent(T('Signalement d’une réponse de l’IA', 'AI answer report'))}&body=${encodeURIComponent(`${why}\n\n${c.txt}\n\nv${APP_VERSION}`)}`;
  if (c.done) c.done(); modal(`${shHead(T('Presque fini', 'Almost done'))}<div class="sbd"><p class="small">${T('Tu n’es pas connecté : envoie le signalement par courriel. Le message est déjà rédigé.', 'You’re not signed in: send the report by email. The message is already written.')}</p><a class="btn primary block" data-ext="1" href="${esc(href)}">${ic('send', 16)} ${T('Envoyer par courriel', 'Send by email')}</a></div>`, {id: 'airep2'});
}

/* ---------- 12.171.0 : règles de la communauté, acceptées une fois avant d'écrire en ligne (chat, commentaire, pseudo, partage) ---------- */
const UGC_RULES = () => [T('Respecte les autres : pas d’insultes, de harcèlement ni de menaces.', 'Respect others: no insults, harassment or threats.'), T('Pas de contenu sexuel, violent ou haineux, ni de photo d’une autre personne sans son accord.', 'No sexual, violent or hateful content, and no photo of someone else without their consent.'), T('Pas d’adresse, de numéro de téléphone ni d’information privée.', 'No address, phone number or private information.'), T('Pas de spam, d’arnaque ni de publicité.', 'No spam, scams or ads.'), T('Pas de triche dans les classements, les défis et les raids.', 'No cheating in rankings, challenges and raids.')];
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
function ugcRulesShow() { modal(`${shHead(T('Règles de la communauté', 'Community rules'))}<div class="sbd"><ul class="small" style="margin:0;padding-left:18px;line-height:1.5">${UGC_RULES().map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="small muted">${T('16 ans et plus. Un contenu qui enfreint ces règles est retiré ; son auteur peut être averti ou banni.', '16 and older. Content that breaks these rules is removed; its author can be warned or banned.')}</p></div>`, {id: 'ugcr2'}); }

/* ---------- 12.171.0 : avertissement santé, une fois (applis de santé et d'entraînement sur Google Play) ---------- */
function hlthNote() {
  if (S.settings.hlthOk || !S.settings.onboarded || S.active || modals.length || $('#ob') || (navigator.webdriver && !window.hlthTest)) return; /* tests automatisés : pas de fenêtre surprise */
  modal(`${shHead(T('Avant de commencer', 'Before you start'))}<div class="sbd"><p class="small" style="margin:0 0 8px">${T('Runelift t’aide à t’entraîner, à suivre ce que tu manges et à récupérer. Ce n’est pas un avis médical.', 'Runelift helps you train, track what you eat and recover. It isn’t medical advice.')}</p><ul class="small" style="margin:0;padding-left:18px;line-height:1.5"><li>${T('Vérifie avec un médecin avant de commencer un programme d’exercice ou de nutrition, surtout si tu as un problème de santé, une blessure ou si tu es enceinte.', 'Check with a doctor before starting an exercise or nutrition program, especially if you have a health condition, an injury or are pregnant.')}</li><li>${T('Arrête si tu as une douleur vive, des étourdissements ou du mal à respirer.', 'Stop if you feel sharp pain, dizziness or trouble breathing.')}</li><li>${T('Les conseils du coach IA peuvent se tromper : fie-toi à ton corps et à un professionnel.', 'The AI coach’s advice can be wrong: trust your body and a professional.')}</li></ul></div>
    <div class="sft"><button class="btn primary block" data-act="hlth-ok">${T('J’ai compris', 'Got it')}</button></div>`, {id: 'hlth', onclose: () => { S.settings.hlthOk = 1; save(); }});
}

