/* ===================== Assistant IA (guide pas à pas) ===================== */
function transferPrompt() {
  if (isEN()) return `I'm moving my workouts from another app to a new app. I will send you screenshots or text of my routines (right after this message).\n` +
    `Convert them EXACTLY as they are: same routines, same exercises in the same order, same number of sets, same reps and same weights. Do NOT change, add or remove anything, and do not give advice.\n` +
    `Use the usual exercise names (e.g. Barbell Bench Press, Lat Pulldown). Weights in ${U()}: convert if they're in another unit. If a weight is not shown, write ?. If only one rep number is shown, keep that number.\n\n` +
    `Reply ONLY with this format, nothing before or after:\nFOLDER: Name of my program\nROUTINE: Routine name (keep the original name)\n- Exercise | sets x reps | weight ${U()} | note (optional) | R:90 (rest in seconds, if shown) | SS:A (only if it's a superset)\n\n` +
    `Here are my routines:`;
  return `Je change d'application d'entraînement. Je vais t'envoyer des captures d'écran ou le texte de mes routines (juste après ce message).\n` +
    `Recopie-les EXACTEMENT telles quelles : mêmes routines, mêmes exercices dans le même ordre, même nombre de séries, mêmes reps et mêmes charges. Ne change RIEN, n'ajoute rien, n'enlève rien et ne donne pas de conseils.\n` +
    `Utilise les noms d'exercices habituels (ex. Développé couché barre, Tirage vertical). Charges en ${U()} : convertis si elles sont dans une autre unité. Si une charge n'est pas indiquée, écris ?. S'il n'y a qu'un seul nombre de reps, garde ce nombre.\n\n` +
    `Réponds UNIQUEMENT dans ce format, rien avant ni après :\nDOSSIER: Nom de mon programme\nROUTINE: Nom de la routine (garde le nom d'origine)\n- Exercice | séries x reps | charge ${U()} | note (optionnelle) | R:90 (repos en secondes, s'il est indiqué) | SS:A (seulement si c'est un superset)\n\n` +
    `Voici mes routines :`;
}
/* Ce que l'IA doit savoir sur moi (âge, taille, poids, objectif, points faibles, exercices qui stagnent) : ajouté en tête des messages. */
function aiMe() {
  const L = [], st = S.settings;
  try { const a = ageOf(); if (a) L.push(a + T(' ans', ' years old')); } catch (e) {}
  if (st.sex) L.push(st.sex === 'f' ? T('femme', 'female') : T('homme', 'male'));
  try { if (st.ht) L.push(U() === 'kg' ? Math.round(st.ht) + ' cm' : `${Math.floor(st.ht / 30.48)}'${Math.round((st.ht / 2.54) % 12) % 12}"`); } catch (e) {}
  try { const ws = bodySeries('w'); if (ws.length) L.push(ws[ws.length - 1].v + ' ' + U()); } catch (e) {}
  if (+st.goal) L.push(T(`${+st.goal} séances visées par semaine`, `aiming for ${+st.goal} workouts a week`));
  try { const g = wGoal(); if (g) L.push(T(`poids visé : ${g.v} ${U()}`, `target weight: ${g.v} ${U()}`)); } catch (e) {}
  const out = [];
  if (L.length) out.push(T('À propos de moi : ', 'About me: ') + L.join(', ') + '.');
  try { const {res} = muscleRanks(), R = MR_MUS.map(m => res[m]), tr = R.filter(r => r.rk);
    if (tr.length >= 4) { const weak = R.filter(r => !['spine', 'adductors', 'forearms', 'abs'].includes(r.m)).sort((a, b) => a.score - b.score).slice(0, 3), /* 12.188.0 : petits muscles surtout travaillés indirectement : jamais présentés comme à prioriser */ best = tr.slice().sort((a, b) => b.score - a.score).slice(0, 2);
      out.push(T('Mes muscles les plus forts (rang de force) : ', 'My strongest muscles (strength rank): ') + best.map(r => musN(r.m)).join(', ') + '. ' + T('Mes muscles au rang de force le plus bas (information seulement, ce n’est PAS une priorité que j’ai choisie, ni une douleur ou une blessure) : ', 'My muscles with the lowest strength rank (information only, NOT a priority I chose, nor pain or an injury): ') + weak.map(r => musN(r.m) + (r.rk ? '' : T(' (pas travaillé)', ' (not trained)'))).join(', ') + '.'); } } catch (e) {}
  try { const sg = [...new Set(S.routines.flatMap(r => r.exercises.map(e => e.name)))].filter(n => stagnation(n)).slice(0, 5); if (sg.length) out.push(T('Exercices qui stagnent : ', 'Stalled exercises: ') + sg.join(', ') + '.'); } catch (e) {}
  return out.length ? out.join('\n') + '\n\n' : '';
}
const AI_URL = {chatgpt: 'https://chatgpt.com/', claude: 'https://claude.ai/new', gemini: 'https://gemini.google.com/app'};
const AI_KINDS = {
  transfer: {icn: 'phone', t: ['Transférer mes routines d\'une autre appli', 'Move my routines from another app'], folder: ['Importé', 'Imported'],
    after: ['Dans l\'IA, colle le message, puis <b>ajoute tes captures d\'écran</b> de chaque routine (bouton 📎 ou +) ou colle le texte de tes routines. Envoie.', 'In the AI, paste the message, then <b>add screenshots</b> of each routine (📎 or + button) or paste your routines\' text. Send.'],
    prompt: () => transferPrompt()},
  fresh: {icn: 'spark', t: ['Créer un nouveau programme', 'Create a new program'], folder: ['', ''],
    after: ['Dans l\'IA, colle le message, puis <b>écris ta demande à la fin</b> : ex. « 4 jours par semaine, prise de masse, 1 h max ». Envoie.', 'In the AI, paste the message, then <b>write your request at the end</b>: e.g. “4 days a week, muscle gain, 1 h max”. Send.'],
    prompt: () => aiMe() + freshPrompt()},
  improve: {icn: 'wrench', t: ['Améliorer mon programme actuel', 'Improve my current program'], folder: ['', ''],
    after: ['Dans l\'IA, colle le message et <b>ajoute ce que tu veux changer</b> (ex. « plus de jambes », « 45 min max »). Envoie.', 'In the AI, paste the message and <b>add what you want changed</b> (e.g. “more legs”, “45 min max”). Send.'],
    prompt: () => aiMe() + aiPrompt(S.routines)},
  analyse: {icn: 'chart', t: ['Analyser mes dernières séances', 'Analyze my recent workouts'], noPaste: true,
    after: ['Dans l\'IA, colle le message et envoie. Elle te donnera des conseils sur tes 30 derniers jours.', 'In the AI, paste the message and send. It will give you advice on your last 30 days.'],
    prompt: () => { const t = historyPrompt(); return t ? aiMe() + t : t; }}
};
let aiG = null;
function openAiMenu() {
  const hasR = S.routines.length > 0, hasH = S.history.length > 0, newbie = !hasH;
  const card = (act, icn, t, d) => `<button class="aiopt aic" ${act}><span class="ic">${ic(icn, 22)}</span><span><b>${t}</b><span>${d}</span></span>${ic('chevr', 18)}</button>`;
  closeAll();
  modal(`${shHead(T('Assistant IA', 'AI assistant'), T('L’IA répond directement dans Runelift', 'The AI answers right inside Runelift'))}
    <div class="sbd"><p class="aiq">${T('Qu\'est-ce que tu veux faire?', 'What do you want to do?')}</p>
    ${card('data-act="coach"', 'bot', T('Parler au coach', 'Talk to the coach'), T('Pose une question, il répond ici et tu peux lui répondre', 'Ask a question, it answers here and you can reply'))}
    ${card('data-act="ai-sub" data-k="imp"', 'login', T('Importer une routine', 'Import a routine'), T('Hevy, Strong, capture d\'écran, texte ou lien YouTube', 'Hevy, Strong, screenshot, text or YouTube link'))}
    ${card('data-act="ai-sub" data-k="prog"', 'spark', T('Créer ou améliorer un programme', 'Create or improve a program'), hasR ? T('Partir de zéro ou ajuster tes routines actuelles', 'Start from scratch or adjust your current routines') : T('Indique tes objectifs et tes jours disponibles : l\'IA choisit les exercices', 'Share your goals and available days, and the AI picks the exercises'))}
    ${hasH ? card('data-act="ai-guide" data-k="analyse"', 'chart', T('Analyser mes dernières séances', 'Analyze my recent workouts'), T('Conseils sur tes 30 derniers jours', 'Advice on your last 30 days')) : ''}
    <p class="muted small aiw">${T('Fonctionne avec ChatGPT, Claude ou Gemini, même sans abonnement.', 'Works with ChatGPT, Claude or Gemini, even without a subscription.')}</p>
    ${newbie ? `<p class="muted small aiw">${T('Tu viens de Hevy, Strong ou une autre appli qui exporte en CSV? Importe tout ton <b>historique</b> (Réglages → Importer et exporter). L\'appli te proposera ensuite de recréer tes routines.', 'Coming from Hevy, Strong or another app with CSV export? Import your whole <b>history</b> (Settings → Import and export). The app will then offer to rebuild your routines.')}</p>` : ''}</div>
    <div class="sft"><button class="btn block" data-act="paste" data-rid="">${ic('clip', 18)} ${T('Coller une réponse de l\'IA', 'Paste an AI answer')}</button></div>`, {fs: true, id: 'aimenu'});
}
function openAiSub(k) {
  const hasR = S.routines.length > 0;
  if (k === 'imp') modal(`${shHead(T('Importer une routine', 'Import a routine'))}${mSec('', [mItem('data-act="ai-guide" data-k="transfer"', 'phone', T('Depuis une autre appli', 'From another app'), 'chv', T('Hevy, Strong, une feuille de calcul ou des captures d\'écran : l\'IA les recopie ici', 'Hevy, Strong, a spreadsheet or screenshots: the AI copies them here')), mItem('data-act="vid-import" data-k="workout"', 'film', T('Depuis une vidéo YouTube', 'From a YouTube video'), 'chv', T('Gemini regarde la vidéo et repère le moment de chaque exercice', 'Gemini watches the video and marks when each exercise starts')), mItem('data-act="paste" data-rid=""', 'clip', T('J\'ai déjà le texte', 'I already have the text'), 'chv', T('Colle-le directement', 'Paste it directly'))])}`, {id: 'aisub'});
  else modal(`${shHead(T('Créer ou améliorer un programme', 'Create or improve a program'))}${mSec('', [mItem('data-act="ai-guide" data-k="fresh"', 'spark', T('Partir de zéro', 'Start from scratch'), 'chv', T('Selon tes objectifs et tes jours disponibles', 'Based on your goals and available days')), hasR ? mItem('data-act="ai-guide" data-k="improve"', 'wrench', T('Ajuster mes routines actuelles', 'Adjust my current routines'), 'chv', T('Charges, exercices, volume', 'Weights, exercises, volume')) : ''])}`, {id: 'aisub'});
}
function aiGuide(k, folder) {
  const g = AI_KINDS[k]; if (!g) return; closeAll();
  if (['fresh', 'improve', 'analyse'].includes(k) && !folder) { coachTopic(k); return; }
  gemDlg({title: T(g.t[0], g.t[1]), q: T(g.t[0], g.t[1]), extra: k === 'transfer' ? T('Colle ici le texte de tes routines, ou joins des captures d’écran', 'Paste your routines’ text here, or attach screenshots') : k === 'fresh' ? T('ex. 4 jours par semaine, prise de masse, 1 h max', 'e.g. 4 days a week, muscle gain, 1 h max') : T('Précisions (facultatif)', 'Details (optional)'), img: k === 'transfer',
    prompt: x => { const t = g.prompt(); return t ? gemX(t, x) : ''; }, done: txt => g.noPaste ? gemShow(txt) : gemRoutines(txt, folder || null), fallback: () => aiGuideOld(k, folder)});
}
function aiGuideOld(k, folder) {
  const g = AI_KINDS[k]; if (!g) return;
  aiG = {k, copied: false, folder: folder || null};
  closeAll();
  const m = modal(`<div class="row between"><h2 style="margin:0">${ic(g.icn || 'spark', 20)} ${T(g.t[0], g.t[1])}</h2><button class="btn sm" data-act="close">✕</button></div>
    ${aiG.folder ? `<p class="muted small" style="margin:8px 0 0">📁 ${T('Les routines iront dans le dossier', 'Routines will go in the folder')} « ${esc(aiG.folder)} »</p>` : ''}
    <div style="margin-top:14px" id="aig">${aiGuideBody()}</div>`, {id: 'aiguide'});
}
function aiGuideBody() {
  const g = AI_KINDS[aiG.k], c = aiG.copied;
  return `<div class="aistep ${c ? 'done' : ''}"><div class="n">${c ? '✓' : '1'}</div><div class="c"><b>${T('Copie le message pour l\'IA', 'Copy the message for the AI')}</b>
      <p>${T('Il explique à l\'IA quoi faire et comment répondre pour que l\'appli comprenne.', 'It tells the AI what to do and how to answer so the app understands.')}</p>
      <button class="btn ${c ? '' : 'primary'} block" data-act="aig-copy">${ic('copy', 16)} ${c ? T('Copié! (copier de nouveau)', 'Copied! (copy again)') : T('Copier le message', 'Copy the message')}</button></div></div>
    <div class="aistep ${c ? '' : 'dim'}"><div class="n">2</div><div class="c"><b>${T('Ouvre ton IA et colle-le', 'Open your AI and paste it')}</b>
      <p>${T(g.after[0], g.after[1])}</p>
      <div class="ailinks"><button class="btn sm" data-act="aig-open" data-ai="chatgpt">ChatGPT</button><button class="btn sm" data-act="aig-open" data-ai="claude">Claude</button><button class="btn sm" data-act="aig-open" data-ai="gemini">Gemini</button></div>
      <p style="margin-top:8px">${T('Ces boutons copient le message et ouvrent l\'IA. Avec ChatGPT et Claude, le message est souvent déjà inscrit. Sinon, colle-le.', 'These buttons copy the message and open the AI. With ChatGPT and Claude the message is often already filled in. If not, paste it.')}</p></div></div>
    ${g.noPaste ? '' : `<div class="aistep"><div class="n">3</div><div class="c"><b>${T('Copie sa réponse et reviens ici', 'Copy its answer and come back here')}</b>
      <p>${T('Dans l\'IA, touche « Copier » sous sa réponse, reviens dans Runelift et touche :', 'In the AI, tap “Copy” under its answer, come back to Runelift and tap:')}</p>
      <button class="btn ${c ? 'primary' : ''} block" data-act="aig-paste">${ic('down', 16)} ${T('Coller la réponse de l\'IA', 'Paste the AI\'s answer')}</button></div></div>`}`;
}

async function saveAsRoutine(hid) {
  const h = S.history.find(x => x.id === hid); if (!h) return;
  const n = ((await askText(T('Nom de la nouvelle routine :', 'Name of the new routine:'), T('Nouvelle routine', 'New routine'), {max: 60})) || '').trim(); if (!n) return;
  const nid = uid();
  S.routines.push({id: nid, name: n, folder: DEF_FOLDER, exercises: h.exercises.map(e => {
    const o = {name: e.name, sets: 0, reps: '', weight: '', note: '', sl: e.sets.map(s => { const x = {w: s.w, r: String(s.r)}; if (s.t === 'W' || s.t === 'D') x.t = s.t; return x; })};
    if (e.ss) o.ss = e.ss; return syncSummary(o);
  })});
  h.routineId = nid; h.routineName = n;
  save(); closeAll(); render(); toast('💾 Routine créée');
}

