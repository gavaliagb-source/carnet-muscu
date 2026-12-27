function obEl() { let o = document.getElementById('ob'); if (!o) { o = document.createElement('div'); o.id = 'ob'; o.className = 'ob'; document.body.appendChild(o); } return o; }
function openOnboard(mode = 'new') {
  const st = S.settings, lastW = S.body.filter(b => b.w != null).sort((a, b) => a.d.localeCompare(b.d)).pop();
  const demo = mode === 'demo';
  obSt = {mode, i: 0, steps: mode === 'edit' ? ['toi', 'obj', 'lvl'] : ['home', 'toi', 'obj', 'lvl', 'style', 'ready'], u: null, /* 9.194 : toi (12.147.0 : objectif de calories), objectif, niveau, style, puis « Tout est prêt » ; le reste se demande plus tard, quand il sert */ lang0: st.lang, seedIds: mode === 'new' && !S.history.length ? S.routines.map(r => r.id) : [],
    d: {name: st.name || '', avatar: st.avatar || '', unit: U(), sex: st.sex || '', age: ageOf() || '', dob: st.dob || '', ht: st.ht || '', w: lastW ? lastW.w : '', obj: st.obj || 'muscle', days: +st.goal || 4, game: st.game !== false, exp: st.exp || 'int', cls: 'auto'}};
  if (demo) obSt.d = {name: '', avatar: '', unit: U(), sex: '', age: '', dob: '', ht: '', w: '', obj: 'muscle', days: 4, game: true, exp: 'int', cls: 'auto'}; // aperçu : comme un tout nouveau compte, rien n'est enregistré
  if (mode === 'new') fbLoad().catch(() => {}); // prêt pour que la fenêtre Google s'ouvre tout de suite au toucher
  obRender();
}
function obClose() { const o = document.getElementById('ob'); if (o) { if (navigator.webdriver) o.remove(); /* 12.248.0 : tests automatisés : retirée tout de suite. Sur les serveurs plus rapides de GitHub (20 déc.), un test arrivait pendant les 250 ms du fondu : l'accueil encore là bloquait la suite */ else { o.classList.add('out'); setTimeout(() => o.remove(), 250); } } if (obSt && obSt.mode === 'demo' && S.settings.lang !== obSt.lang0) { S.settings.lang = obSt.lang0; save(); render(); } obSt = null; }
var obSeg = (k, opts) => `<div class="ob-seg">${opts.map(([v, l]) => `<button class="${String(obSt.d[k]) === String(v) ? 'on' : ''}" data-act="ob-seg" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
/* Accueil : 4 affiches plein écran (glisser ou automatique), boutons par-dessus. Images composées par scripts/onboard_art.py */
const OB_DAYS = () => isEN() ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const OB_DAY3 = () => isEN() ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const OBI = f => `assets/onboard/${f}.webp`;
function obSlides() {
  const kg = U() === 'kg', st = (n, w, r, pr) => `<div class="obset${pr ? ' pr' : ''}"><i>${n}</i><b>${w}</b><span>× ${r}</span>${pr ? `<em>${ic('trophy', 13)} ${T('Record', 'PR')}</em>` : `<u>${ic('check', 14)}</u>`}</div>`;
  return [
    {k: 'adv', bg: 'village', art: `<img class="obh l" src="${OBI('h2')}" alt=""><img class="obh r" src="${OBI('h3')}" alt=""><img class="obh c" src="${OBI('h1')}" alt="">`,
      t: T('Ton entraînement devient une aventure', 'Your training becomes an adventure'), s: T('Chaque séance fait monter ton héros et bâtit ton Village.', 'Every workout levels up your hero and builds your Village.')},
    {k: 'boss', bg: 'boss', art: `<img class="obboss" src="${OBI('leviathan')}" alt=""><div class="obpan obhp"><span><b>${T('Raid de guilde', 'Guild raid')}</b><em>−58 %</em></span><i><u style="width:42%"></u></i></div>`,
      t: T('Affronte des boss avec ta guilde', 'Take down bosses with your guild'), s: T('Tes séances ouvrent le Donjon et donnent de l’énergie pour le raid.', 'Your workouts open the Dungeon and give you energy for the raid.')},
    {k: 'log', bg: 'forge', art: `<div class="obpan oblog"><div class="obfh"><span class="obtl">${ic('dumbbell', 18)}</span><span><b>${T('Développé couché', 'Bench Press')}</b><small>${T('Haut du corps A', 'Upper Body A')} · 42 min</small></span></div>${st(1, kg ? '80 kg' : '175 lb', 8)}${st(2, kg ? '80 kg' : '175 lb', 8)}${st(3, kg ? '85 kg' : '185 lb', 6, 1)}</div>
      <div class="obpan obfr"><span class="obav">L</span><span><b>Léa</b> ${T('t’encourage', 'cheers you on')}</span><em>${ic('flame', 16)}</em></div>`,
      t: T('Un vrai carnet de musculation', 'A serious workout log'), s: T('Un programme adapté à tes jours, le suivi de tes records et tes amis à tes côtés.', 'A program that fits your week, records tracked for you, and your friends along for the ride.')},
    {k: 'coach', bg: 'house', art: `<div class="obpan obsay">${T('Épaule sensible? Je remplace le développé militaire par une variante plus douce aujourd’hui.', 'Sore shoulder? I’ll swap the overhead press for a gentler variation today.')}</div><img class="obfam" src="${OBI('follet')}" alt="">`,
      t: T('Un coach IA qui te connaît', 'An AI coach that knows you'), s: T('Ton familier suit tes séances, adapte ton programme et répond à tes questions.', 'Your familiar follows your workouts, adapts your program and answers your questions.')}
  ];
}
let obCarT = null, obCarTouch = 0;
function obCarInit() {
  clearInterval(obCarT); const c = document.getElementById('obcar'); if (!c) return;
  /* le texte se pose juste au-dessus des boutons, quelle que soit leur hauteur */
  const bot = document.querySelector('.obs-home .ob-bot'), fit = () => { if (bot && bot.isConnected) c.style.setProperty('--obb', bot.offsetHeight + 'px'); }; fit();
  if (window.ResizeObserver && bot) new ResizeObserver(fit).observe(bot);
  const dots = [...document.querySelectorAll('#obpg i')], n = dots.length;
  const at = () => Math.round(c.scrollLeft / Math.max(1, c.clientWidth));
  c.addEventListener('scroll', () => { const i = at(); dots.forEach((d, k) => d.classList.toggle('on', k === i)); }, {passive: true});
  ['touchstart', 'pointerdown', 'wheel'].forEach(ev => c.addEventListener(ev, () => { obCarTouch = Date.now(); }, {passive: true}));
  obCarT = setInterval(() => { const c2 = document.getElementById('obcar'); if (!c2) { clearInterval(obCarT); return; } if (Date.now() - obCarTouch < 7000 || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return; c2.scrollTo({left: ((at() + 1) % n) * c2.clientWidth, behavior: 'smooth'}); }, 5500);
}
/* Programme de départ : programmes prêts, les plus adaptés à tes jours (et ton niveau) d'abord */
const OB_PDAYS = {ppl: [3, 6], ul: [4], phul: [4], arnold: [6], fb: [3], bro: [5], beg2: [2], s5: [3], db: [3], pplul: [5], ulf: [3]};
const OB_PLAN = {2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5]};
function obProgs(d) {
  const days = +d.days || 4, beg = d.exp === 'beg';
  const sc = k => ((OB_PDAYS[k] || []).includes(days) ? 2 : 0) + (beg && ['beg2', 'fb', 's5', 'db'].includes(k) ? 1 : 0) - (beg && ['arnold', 'bro', 'phul', 'pplul'].includes(k) ? 1 : 0);
  return PROGRAMS.map(p => ({p, k: p[0], s: sc(p[0])})).sort((a, b) => b.s - a.s);
}
function obSched(rs, days) { const sc = ['rest', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest']; (OB_PLAN[days] || OB_PLAN[4]).forEach((di, i) => { sc[di] = rs[i % rs.length].id; }); return sc; }
function obRender() {
  if (!obSt) return; const o = obEl(), d = obSt.d, step = obSt.steps[obSt.i], edit = obSt.mode === 'edit';
  const n = obSt.steps.filter(s => s !== 'home').length, k = obSt.steps.slice(0, obSt.i + 1).filter(s => s !== 'home').length;
  const head = step === 'home' ? '' : `<div class="ob-hd"><button class="ob-back" data-act="${obSt.i > 0 ? 'ob-back' : 'ob-later'}" aria-label="${T('Retour', 'Back')}">${ic('back', 22)}</button>${n > 1 && step !== 'back' ? `<div class="ob-prog"><i style="width:${Math.round(k / n * 100)}%"></i></div>` : '<span style="flex:1"></span>'}${step === 'toi' || edit ? `<button class="ob-back" data-act="${step === 'toi' ? 'ob-cancel-toi' : 'ob-later'}" type="button" aria-label="${step === 'toi' ? T('Annuler', 'Cancel') : T('Fermer', 'Close')}" title="${step === 'toi' ? T('Annuler', 'Cancel') : T('Fermer', 'Close')}">${ic('x', 22)}</button>` : '<span style="width:40px"></span>'}</div>`;
  const nextBtn = (lbl, extra = '') => `<div class="ob-bot">${extra}<button class="btn primary block ob-big" data-act="ob-next">${lbl}</button></div>`;
  const title = (t, s) => `<h2 class="ob-h2">${t}</h2>${s ? `<p class="ob-sub">${s}</p>` : ''}`;
  let h = '';
  if (step === 'home') { const sl = obSlides();
    h = `<div class="ob-top"><span class="ob-brand"><img src="icon-192.png" alt="">Runelift</span><div class="ob-lang">${['fr', 'en'].map(l => `<button class="${(isEN() ? 'en' : 'fr') === l ? 'on' : ''}" data-act="wl-lang" data-v="${l}">${l.toUpperCase()}</button>`).join('')}</div></div>
    <div class="ob-car" id="obcar">${sl.map((x, i) => `<div class="ob-sl obk-${x.k}"><img class="obbg" src="${OBI(x.bg)}" alt=""${i ? ' loading="lazy"' : ''}><div class="obx">${x.art}</div><div class="obtx"><h1 class="ob-h1">${x.t}</h1><p>${x.s}</p></div></div>`).join('')}</div>
    <div class="ob-bot"><div class="ob-pg" id="obpg">${sl.map((x, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <button class="ob-gbtn" data-act="ob-google">${signLab(T('Continuer avec Google', 'Continue with Google'))}</button>
    <button class="ob-nobtn" data-act="ob-try">${T('Commencer sans compte', 'Start without an account')}</button>
    <p class="ob-legal">${T('Avec Google, tes données sont sauvegardées et te suivent partout. Sans compte, tout reste sur ce téléphone. En continuant, tu acceptes les', 'With Google, your data is backed up and follows you everywhere. Without an account, everything stays on this phone. By continuing, you accept the')} <a href="conditions.html" target="_blank" rel="noopener">${T('conditions d’utilisation', 'terms of use')}</a> ${T('et la', 'and the')} <a href="privacy.html" target="_blank" rel="noopener">${T('politique de confidentialité', 'privacy policy')}</a>.</p></div>`; }
  else if (step === 'back') h = `<div class="ob-av big" style="margin-top:9vh">${d.avatar ? `<img src="${d.avatar}" alt="">` : esc((obSt.bk.name || d.name || '?')[0].toUpperCase())}</div>
    <h1 class="ob-h1 center" style="margin-top:16px">${T('Bon retour', 'Welcome back')}${obSt.bk.name ? ' ' + esc(obSt.bk.name) : ''}!</h1><p class="ob-sub center">${T('Ton compte a été retrouvé.', 'Your account was found.')}</p>
    <div class="sgrp" style="margin-top:22px">${sInfo(T('Séances', 'Workouts'), `<b style="color:var(--text)">${obSt.bk.sess}</b>`)}${sInfo('Routines', `<b style="color:var(--text)">${obSt.bk.rout}</b>`)}${sInfo(T('Records, amis et Guilde', 'Records, friends and Guild'), `<span style="color:var(--accent);display:flex">${ic('check', 18)}</span>`)}</div>
    <div class="ob-bot"><button class="btn primary block ob-big" data-act="ob-restore">${T('Ouvrir mon carnet', 'Open my log')}</button><button class="ob-ghost" data-act="ob-fresh">${T('Repartir à zéro sur ce téléphone', 'Start fresh on this phone')}</button></div>`;
  else if (step === 'prof') h = `${title(T('Bienvenue!', 'Welcome!'), (obSt.u ? `<span class="ob-ok">${ic('check', 14)} ${T('Connecté avec Google', 'Signed in with Google')}</span> ` : '') + T('Présente-toi.', 'Tell us who you are.'))}
    <button class="ob-av" data-act="ob-avatar" aria-label="${T('Photo de profil', 'Profile photo')}">${d.avatar ? `<img src="${d.avatar}" alt="">` : esc((d.name.trim()[0] || '?').toUpperCase())}<em>${ic('camera', 14)}</em></button><p class="ob-sub center small" style="margin-top:6px">${T('Photo de profil (optionnel)', 'Profile photo (optional)')}</p>
    <label>${T('Ton nom', 'Your name')}</label><input id="ob_name" value="${esc(d.name)}" placeholder="${T('Ex. : Alex', 'E.g. Alex')}" autocomplete="given-name" maxlength="30">
    <p class="ob-hint">${T('C\'est le nom que tes amis verront.', 'This is the name your friends will see.')}</p>
    <label>${T('Unités', 'Units')}</label>${obSeg('unit', [['lb', T('lb · pi', 'lb · ft')], ['kg', 'kg · cm']])}
    ${nextBtn(T('Continuer', 'Continue'))}`;
  else if (step === 'pseudo') h = `${title(T('Ton @pseudo', 'Your @username'), T('Il est unique : tes amis peuvent te trouver sans code à copier. Ton nom', 'It’s unique, so friends can find you without a code. Your name') + ` (${esc(d.name || '…')}) ` + T('reste libre.', 'stays free.'))}
    ${hField(d.h || hNorm(d.name))}${nextBtn(T('Continuer', 'Continue'))}`;
  else if (step === 'toi') { const ftIn = d.ht ? [Math.floor(d.ht / 30.48), Math.round((d.ht / 2.54) % 12)] : ['', ''];
    if (ftIn[1] === 12) { ftIn[0]++; ftIn[1] = 0; }
    h = `${title(T('Parle-nous de toi', 'Tell us about you'), T('Pour calculer tes calories et adapter tes séances.', 'To work out your calories and adapt your workouts.') + (edit ? '' : ' ' + T('Tu pourras tout modifier plus tard dans ton profil.', 'You can change it all later in your profile.')))}
    ${!edit && !obSt.steps.includes('prof') ? `<label>${T('Unités', 'Units')}</label>${obSeg('unit', [['lb', T('lb · pi', 'lb · ft')], ['kg', 'kg · cm']])}` : ''}
    <label>${T('Sexe', 'Sex')}</label>${obSeg('sex', [['m', T('Homme', 'Male')], ['f', T('Femme', 'Female')], ['x', T('Autre', 'Other')]])}
    <label>${T('Date de naissance', 'Birth date')}</label>${dobInput('ob_dob', d.dob)}
    <div class="grid2"><div><label>${T('Taille', 'Height')} (${d.unit === 'kg' ? 'cm' : T('pi / po', 'ft / in')})</label>${d.unit === 'kg' ? `<input id="ob_cm" inputmode="numeric" value="${d.ht ? Math.round(d.ht) : ''}" placeholder="cm">` : `<div class="row" style="gap:6px"><input id="ob_ft" inputmode="numeric" value="${ftIn[0]}" placeholder="${T('pi', 'ft')}"><input id="ob_in" inputmode="numeric" value="${ftIn[1]}" placeholder="${T('po', 'in')}"></div>`}</div>
    <div><label>${T('Poids', 'Weight')} (${d.unit})</label><input id="ob_w" inputmode="decimal" value="${esc(d.w)}" placeholder="${d.unit}"></div></div>
    <div class="ob-note">${ic('lock', 16)}<span>${T('Reste privé : tes amis ne voient jamais ton âge, ta taille ni ton poids.', 'Stays private: your friends never see your age, height or weight.')}</span></div>
    ${nextBtn(T('Continuer', 'Continue'), edit ? '' : `<button class="ob-ghost" data-act="ob-skip" style="order:2">${T('Passer cette étape', 'Skip this step')}</button>`)}`; }
  else if (step === 'obj') { const GI = {recomp: ['target', '#38bdf8'], muscle: ['dumbbell', '#4ade80'], force: ['zap', '#facc15'], fat: ['flame', '#fb923c'], fit: ['heart', '#f472b6']};
    h = `${title(T('Ton entraînement', 'Your training'), T('Sert à choisir tes répétitions, tes séries et ton programme de départ.', 'Used to choose your reps, sets and starting program.'))}
    <label>${T('Objectif', 'Goal')}</label><div>${OB_GOALS().map(([k, , l, s]) => `<button class="ob-opt ${d.obj === k ? 'on' : ''}" data-act="ob-seg" data-k="obj" data-v="${k}">${sTile((GI[k] || ['target'])[0], (GI[k] || [])[1], 20)}<span><b>${l}</b><small>${s}</small></span><i class="ob-rad"></i></button>`).join('')}</div>
    ${nextBtn(T('Continuer', 'Continue'))}`; }
  else if (step === 'lvl') h = `${title(T('Ton niveau', 'Your level'), T('Pour choisir tes charges de départ et ton programme.', 'To pick your starting weights and your program.'))}
    <div style="margin-top:14px">${obSeg('exp', [['beg', T('Débutant', 'Beginner')], ['int', T('Intermédiaire', 'Intermediate')], ['adv', T('Avancé', 'Advanced')]])}</div>
    <p class="ob-hint">${EXP_WHAT()[d.exp]}</p>
    <label>${T('Séances par semaine', 'Workouts per week')}</label><div class="ob-chips">${[2, 3, 4, 5, 6].map(x => `<button class="${+d.days === x ? 'on' : ''}" data-act="ob-seg" data-k="days" data-v="${x}">${x}</button>`).join('')}</div>
    ${obSt.mode === 'new' || obSt.mode === 'demo' ? `<p class="ob-hint">${T('Ton programme de départ sera prêt dans l\'onglet Entraînement. Tu pourras le changer ou importer Hevy, Strong ou FitNotes dans Réglages.', 'Your starting program will be ready in the Training tab. You can change it or import Hevy, Strong or FitNotes in Settings.')}</p>` : ''}
    ${nextBtn(edit ? T('Enregistrer', 'Save') : T('Continuer', 'Continue'))}`;
  else if (step === 'style') h = `${title(T('Ton style', 'Your style'), T('Tu peux changer quand tu veux dans Réglages → Général.', 'You can change it anytime in Settings → General.'))}
    <div style="margin-top:18px"><button class="ob-mode ${d.game ? 'on' : ''}" data-act="ob-seg" data-k="game" data-v="1"><span class="ob-mhd">${sTile('swords', '#c6f135', 20)}<b>${T('Carnet + Aventure', 'Log + Adventure')}</b><i class="ob-rad"></i></span><span class="ob-mtx">${T('Gagne de l\'XP, bâtis ton Village, choisis ta classe, accomplis des quêtes, affronte des boss et débloque des récompenses.', 'Earn XP, build your Village, pick your class, complete quests, fight bosses and unlock rewards.')}</span>
      <span class="ob-mimg"><img class="obbn" src="${OBI('village')}" alt=""><img src="${OBI('h1')}" alt=""><img src="${OBI('leviathan')}" alt=""><img class="lo" src="chest/c2.webp" alt=""></span></button>
    <button class="ob-mode ${d.game ? '' : 'on'}" data-act="ob-seg" data-k="game" data-v=""><span class="ob-mhd">${sTile('book', '#94a3b8', 20)}<b>${T('Carnet seul', 'Log only')}</b><i class="ob-rad"></i></span><span class="ob-mtx">${T('Seulement ton carnet : séances, records et statistiques, sans le jeu.', 'Just your log: workouts, records and stats, without the game.')}</span></button></div>
    ${d.game ? `<p class="ob-hint">${T('Au Village, tu choisis ta classe parmi 10, et tu peux en changer quand tu veux au Miroir de ta Maison. Tes séances te donnent l\'XP, l\'Or et les matériaux.', 'In the Village, you pick your class among 10, and you can switch any time at the Mirror in your House. Your workouts give you XP, Gold and materials.')}</p>` : ''}
    ${nextBtn(obSt.steps[obSt.steps.length - 1] === 'style' ? T('Commencer', 'Let\'s go') : T('Continuer', 'Continue'))}`;
  else if (step === 'prog') { const st = d.start || 'pre', L = obProgs(d); if (!d.prog || !PROGRAMS.some(x => x[0] === d.prog)) d.prog = L[0].k;
    const opt = (k, icn, hue, t, s) => `<button class="ob-opt ${st === k ? 'on' : ''}" data-act="ob-seg" data-k="start" data-v="${k}">${sTile(icn, hue, 20)}<span><b>${t}</b><small>${s}</small></span><i class="ob-rad"></i></button>`;
    const mine = S.routines.filter(r => !(obSt.seedIds || []).includes(r.id)).length;
    h = `${title(T('Ton programme', 'Your program'), T('Comment veux-tu commencer?', 'How do you want to start?'))}
    <div style="margin-top:16px">${opt('pre', 'book', '#60a5fa', T('Choisir un programme prêt', 'Pick a ready-made program'), T('PPL, Upper / Lower, Full body… prêts à utiliser.', 'PPL, Upper / Lower, Full body… ready to use.'))}
    ${opt('own', 'pencil', '#c6f135', T('Créer mon propre programme', 'Create my own program'), T('Tu crées tes routines toi-même, ou avec l\'assistant IA.', 'Build your routines yourself, or with the AI assistant.'))}
    ${opt('imp', 'down', '#4ade80', T('Importer d\'une autre appli', 'Import from another app'), T('Hevy, Strong, FitNotes… Importe tout ton historique.', 'Hevy, Strong, FitNotes… Import your whole history.'))}</div>
    ${st === 'pre' ? `<label>${T('Programmes prêts', 'Ready-made programs')}</label>${L.map(({p, k, s}) => { const on = d.prog === k; return `<button class="ob-opt ob-pr ${on ? 'on' : ''}" data-act="ob-seg" data-k="prog" data-v="${k}"><span><b>${esc(progName(p))}${s >= 2 ? ` <em class="ob-tag">${T('Pour toi', 'For you')}</em>` : ''}</b><small>${T(p[2], p[3])}</small>${on ? `<span class="ob-prx">${progRs(p).map(r => `<b>${esc(r.name)}</b> · ${esc(r.exercises.slice(0, 3).map(e => e.name.replace(/\s*\([^)]*\)/g, '')).join(', '))}${r.exercises.length > 3 ? '…' : ''}`).join('<br>')}</span>` : ''}</span><i class="ob-rad"></i></button>`; }).join('')}
      <p class="ob-hint">${T('« Pour toi » : fait pour ' + (+d.days || 4) + ' séances par semaine.', '“For you”: made for ' + (+d.days || 4) + ' workouts per week.')} ${T('Tu entreras tes charges à ta première séance.', 'You’ll enter your weights in your first workout.')}</p>` : ''}
    ${st === 'own' ? `<div class="ob-note">${ic('bulb', 16)}<span>${T(`Après l'accueil, dans l'onglet ${d.game ? 'Muscu' : 'Entraînement'} : « Nouvelle routine » pour la créer toi-même, ou « Assistant IA » pour qu'une IA te la prépare.`, 'After setup, in the Training tab: “New routine” to build it yourself, or “AI assistant” to have an AI prepare it.')}</span></div>` : ''}
    ${st === 'imp' ? `${obSt.imp ? `<div class="ob-note ob-good">${ic('check', 16)}<span>${T(`${obSt.imp} séances importées`, `${obSt.imp} workouts imported`)}${mine ? T(` · ${mine} routines`, ` · ${mine} routines`) : ''}</span></div>
      <label class="srow ob-tog"><span class="stx"><b>${T('Recréer mes routines', 'Rebuild my routines')}</b><small>${T(`À partir de tes dernières séances : ${h2rNames().length} routine${h2rNames().length > 1 ? 's' : ''} (${esc(h2rNames().slice(0, 4).map(x => x.routineName).join(', '))}${h2rNames().length > 4 ? '…' : ''})`, `From your latest workouts: ${h2rNames().length} routine${h2rNames().length > 1 ? 's' : ''} (${esc(h2rNames().slice(0, 4).map(x => x.routineName).join(', '))}${h2rNames().length > 4 ? '…' : ''})`)}</small></span><input type="checkbox" class="tgl" id="ob_h2r" ${d.h2r !== false ? 'checked' : ''}></label>` : ''}<div class="sgrp sbox" style="margin-top:14px">${importHelp()}</div>` : ''}
    ${nextBtn(T('Continuer', 'Continue'))}`; }
  else if (step === 'ready') { const quick = !obSt.steps.includes('prog');
    if (quick && !S.history.length) { d.start = 'pre'; d.prog = obProgs(d)[0].k; } /* programme conseillé, refait si on revient changer ses réponses */
    const st = d.start || 'pre', pr = st === 'pre' && PROGRAMS.find(x => x[0] === d.prog), days = +d.days || 4;
    let rs = null, sc = null; if (pr) { rs = progRs(pr).map(r => ({...r, id: uid()})); sc = obSched(rs, days); }
    const sub = pr ? T(`Ton programme : ${progName(pr)}. Tu pourras le modifier quand tu veux.`, `Your program: ${progName(pr)}. You can change it anytime.`)
      : st === 'imp' ? (obSt.imp ? T(`${obSt.imp} séances importées : ton historique est prêt.`, `${obSt.imp} workouts imported: your history is ready.`) + (d.h2r !== false && h2rNames().length ? ' ' + T(`${h2rNames().length} routine${h2rNames().length > 1 ? 's' : ''} recréée${h2rNames().length > 1 ? 's' : ''} dans « Mes routines ».`, `${h2rNames().length} routine${h2rNames().length > 1 ? 's' : ''} rebuilt in “My routines”.`) : '') : T('Tu pourras importer tes données plus tard dans Réglages → Importer et exporter.', 'You can import your data later in Settings → Import and export.'))
      : T(`Ton carnet est prêt. Crée ta première routine dans l'onglet ${d.game ? 'Muscu' : 'Entraînement'}.`, 'Your log is ready. Create your first routine in the Training tab.');
    h = `${d.game ? `<div class="ob-rdy"><img class="obbn" src="${OBI('village')}" alt=""><img class="obhe" src="${OBI('h1')}" alt=""></div>` : `<div class="ob-done">${ic('check', 34)}</div>`}${title(`${T('Tout est prêt', 'All set')}${d.name.trim() ? ', ' + esc(d.name.trim().split(/\s+/)[0]) : ''}!`, sub)}
    ${(() => { const n = quick && obKcal(); return n ? `<div class="ob-note ob-kc">${fdTl('target', '#22c55e')}<span><b>${n.kcal.toLocaleString(LOC())} kcal · ${n.prot} g ${T('de protéines', 'protein')}</b>${T('Ton objectif quotidien. Tu peux le modifier en tout temps.', 'Your daily goal. You can change it anytime.')}</span></div>` : ''; })()}
    ${d.game ? `<div class="ob-note ob-egg"><img src="fam/oeuf.webp" alt=""><span><b>${T('Un œuf mystère t’attend', 'A mystery egg is waiting for you')}</b>${T(`Ton familier éclot au niveau ${HATCH_LV}, après environ 3 séances. Ta première séance rapporte déjà de l’XP, de l’Or et un coffre.`, `Your familiar hatches at level ${HATCH_LV}, after about 3 workouts. Your first workout already earns XP, Gold and a chest.`)}</span></div>` : ''}
    ${rs ? `<div class="ob-wk">${OB_DAYS().map((x, i) => `<span class="${sc[i] !== 'rest' ? 'on' : ''}"><small>${x}</small><i></i></span>`).join('')}</div>
      <div class="sgrp" style="margin-top:14px">${rs.map(r => sInfo(esc(r.name), sc.map((v, i) => v === r.id ? OB_DAY3()[i] : '').filter(Boolean).join(' · ') || T('en alternance', 'rotating'), r.exercises.length + ' ' + T('exercices', 'exercises'))).join('')}</div>
      <p class="snote">${days} ${T('séances par semaine · tu peux changer ton horaire dans l\'onglet ' + (d.game ? 'Muscu' : 'Entraînement') + '.', 'workouts per week · you can change your schedule in the Training tab.')}</p>` : ''}
    ${obSt.mode === 'new' ? `<label class="srow ob-tog" style="margin-top:14px"><span class="stx"><b>${T('Aider à améliorer Runelift', 'Help improve Runelift')}</b><small>${diagWhat()}</small></span><input type="checkbox" class="tgl" id="ob_diag" ${d.diag ? 'checked' : ''}></label>` : ''}
    ${quick && rs ? `<div class="ob-bot"><button class="btn primary block ob-big" data-act="ob-end" data-go="wo">${ic('play', 18)} ${T('Faire ma première séance', 'Start my first workout')}</button>
      <div class="ob-two">${d.game ? `<button class="btn" data-act="ob-end" data-go="village">${T('Visiter le Village', 'Visit the Village')}</button>` : ''}<button class="btn" data-act="ob-end">${T('Plus tard', 'Later')}</button></div></div>` : nextBtn(T('Commencer', 'Let\'s go'))}`; }
  clearInterval(obCarT);
  const demo = obSt.mode === 'demo' ? `<button class="ob-demo" data-act="ob-later">${T('Aperçu · rien n\'est enregistré', 'Preview · nothing is saved')}<span>${ic('x', 14)}</span></button>` : '';
  o.innerHTML = `${demo}<div class="ob-in obs-${step}">${head}${h}</div>`;
  if (step === 'home') obCarInit();
  if (step === 'pseudo') setTimeout(hCheck, 30);
}
function obCollect() {
  const d = obSt.d, v = id => { const e = document.getElementById(id); return e ? e.value.replace(',', '.').trim() : null; };
  const n = v('ob_name'); if (n != null) d.name = n;
  const db = v('ob_dob'); if (db != null) { d.dob = dobAge(db) ? db : ''; d.age = dobAge(db) || ''; }
  const cm = v('ob_cm'); if (cm != null) d.ht = +cm > 50 && +cm < 260 ? +cm : '';
  const ft = v('ob_ft'), inch = v('ob_in'); if (ft != null) { const t = (+ft || 0) * 30.48 + (+inch || 0) * 2.54; d.ht = t > 50 && t < 260 ? Math.round(t * 10) / 10 : ''; }
  const w = v('ob_w'); if (w != null) d.w = +w > 0 ? +w : '';
  const hi = document.getElementById('hin'); if (hi) d.h = hNorm(hi.value);
  const hr = document.getElementById('ob_h2r'); if (hr) d.h2r = hr.checked;
  const dg = document.getElementById('ob_diag'); if (dg) d.diag = dg.checked; /* la case « Aider à améliorer Runelift » reste comme le joueur l'a laissée s'il revient en arrière */
}
/* Objectif de calories montré à la fin de l'inscription : mêmes calculs que nutriPlan, sur une copie (rien n'est enregistré) */
function obKcal() {
  const d = obSt.d; if (!d.sex || !dobAge(d.dob) || !d.ht || !(+d.w > 0)) return null;
  const st = S.settings, bo = S.body;
  try { S.settings = {...st, unit: d.unit, sex: d.sex, dob: d.dob, by: +d.dob.slice(0, 4), ht: d.ht, obj: d.obj, goal: +d.days, exp: d.exp, nck: undefined}; S.body = [{id: 'ob', d: dkey(new Date()), w: +d.w, m: {}}]; RC = {}; DV++; const n = nutriPlan(); return n && n.kcal ? n : null; }
  catch (e) { return null; } finally { S.settings = st; S.body = bo; RC = {}; DV++; }
}
function obApply() {
  const d = obSt.d, st = S.settings;
  if (obSt.mode === 'new') { if (d.name.trim()) st.name = d.name.trim(); if (d.avatar) st.avatar = d.avatar; convertWeightUnit(d.unit); st.game = !!d.game; }
  if (d.exp) st.exp = d.exp;
  if (d.sex) st.sex = d.sex; if (d.dob) { st.dob = d.dob; st.by = +d.dob.slice(0, 4); } else if (d.age) st.by = new Date().getFullYear() - d.age; if (d.ht) st.ht = d.ht;
  st.obj = d.obj; st.goal = +d.days;
  if (d.w && okKg(d.w)) { const k = dkey(new Date()), lastW = S.body.filter(b => b.w != null).sort((a, b) => a.d.localeCompare(b.d)).pop(); if (!lastW || +lastW.w !== +d.w) { let e = S.body.find(x => x.d === k); if (!e) { e = {id: uid(), d: k, w: null, m: {}}; S.body.push(e); } e.w = +d.w; } }
}
async function obGoogle() {
  let u; try { u = await fbSignIn(true, true); } catch (e) { if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('⚠️ ' + (e.message || e)); return; }
  if (!u || !obSt) return; obSt.u = u;
  if (!obSt.d.name && u.displayName) obSt.d.name = u.displayName.trim().split(/\s+/)[0];
  try { const m = await cbMeta(u.uid); if (m && (m.sess || m.rout)) { let name = ''; try { const ud = await fbDb().collection('users').doc(u.uid).get(); name = ud.exists ? ud.data().name || '' : ''; } catch (e) {} obSt.bk = {sess: m.sess || 0, rout: m.rout || 0, name}; obSt.steps = ['home', 'back']; obSt.i = 1; obRender(); return; } } catch (e) {}
  obSt.steps = ['home', 'toi', 'obj', 'lvl', 'style', 'ready']; obSt.i = 1; obRender(); // nouveau compte Google : mêmes 3 étapes, le pseudo se choisit plus tard dans Amis
}
/* Compte Google : amis + sauvegarde activés tout seuls, sans fenêtre de code */
/* Essai sans compte (9.194) : après une séance, on propose de la sauvegarder avec Google */
function svCard() {
  if (fbMe() || cloudOn() || S.settings.svNo || S.history.length > 5) return '';
  return `<div class="svcard"><b>${T('Sauvegarde ta séance', 'Back up your workout')}</b><div class="small muted" style="margin:4px 0 10px">${T('Pour l\'instant, tout est seulement sur ce téléphone. Avec Google, tes séances sont sauvegardées et tu retrouves tes amis.', 'For now, everything is only on this phone. With Google, your workouts are backed up and you can find your friends.')}</div>
    <button class="ob-gbtn" data-act="first-save" style="width:100%">${signLab(T('Sauvegarder avec Google', 'Back up with Google'), T('Sauvegarder dans mon compte', 'Back up to my account'))}</button><button class="btn sm block" data-act="sv-no" style="margin-top:6px;background:none">${T('Plus tard', 'Later')}</button></div>`;
}
async function firstSave(btn) {
  let u; try { u = await fbSignIn(true, true); } catch (e) { if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('⚠️ ' + (e.message || e)); return; }
  if (!u) return; if (btn) btn.disabled = true;
  try {
    const m = await cbMeta(u.uid);
    if (m) {
      const base = fbDb().collection('private').doc(u.uid), remote = accountSnapshot(await cbReadData(base, m));
      applyAccount(reconcileAccount(null, JSON.parse(accountBody()), remote));
      CB().rh = cbRevision(m);
      await phPut(cbBaseKey(u.uid), {revision: CB().rh, data: remote}).catch(() => {});
    }
  } catch (e) { console.warn('firstSave', e); } // compte déjà utilisé : on garde tout, des deux côtés
  if (!S.settings.name && u.displayName) S.settings.name = u.displayName.trim().split(/\s+/)[0];
  save(); await obCloudOn(u); closeAll(); RC = {}; DV++; render(); toast(T('Séances sauvegardées avec Google', 'Workouts backed up with Google'));
}
async function obCloudOn(u, h) {
  try {
    const fr = FRS(); fr.list = fr.list || []; fr.hide = fr.hide || [];
    fr.code = await fbEnsureCode(u.uid); const fbc = 'fb:' + u.uid;
    fr.file = fbc; fr.fbPtr = fbc; fr.on = true; fr.fb = true; CB().on = true; save();
    if (h) { try { await hClaim(h); } catch (e) { S.settings.hAsk = false; } }
    await fbPublish(true); cbPush(true); fbWatch(); fbAllowSync(); if (cur().v === 'friends' || cur().v === 'profile') render();
  } catch (e) { console.warn('obCloud', e); }
}
