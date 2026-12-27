/* ===================== Visite guidée ===================== */
/* Chaque étape : ic (icône), sel (ce qu'on montre, facultatif), tab (onglet à ouvrir), gtab (sous-onglet de la Guilde), t (titre), d (texte) */
const TOURS = {
  main: [
    {ic: 'compass', t: ['Bienvenue dans Runelift', 'Welcome to Runelift'], d: ['Voici l\'essentiel en 30 secondes. Chaque onglet a aussi sa petite visite, la première fois que tu l\'ouvres.', 'Here are the basics in 30 seconds. Each tab also has its own short tour the first time you open it.']},
    {ic: 'calendar', tab: 'train', sel: '.card.today, [data-act="sched-edit"]', t: ['Ta semaine', 'Your week'], d: ['La séance prévue aujourd\'hui s\'affiche ici, prête à lancer. Touche pour changer ton horaire : des jours fixes ou un cycle (Push, Pull, Legs…).', 'Today\'s planned workout shows up here, ready to start. Tap to change your schedule: fixed days or a cycle (Push, Pull, Legs…).']},
    {ic: 'spark', tab: 'train', sel: '[data-act="gen-open"]', t: ['Une séance faite pour aujourd\'hui', 'A workout made for today'], d: ['Pas d\'idée? L\'appli te propose une séance selon tes muscles reposés et ce que tu as moins travaillé cette semaine.', 'Not sure what to do? The app suggests a workout from your rested muscles and what you’ve trained least this week.']},
    {ic: 'plus', tab: 'train', sel: '[data-act="start-empty"]', t: ['Séance libre', 'Free workout'], d: ['Commence sans routine et ajoute tes exercices au fur et à mesure.', 'Start without a routine and add exercises as you go.']},
    {ic: 'clip', tab: 'train', sel: '[data-act="new-routine"]', t: ['Tes routines', 'Your routines'], d: ['Crée une routine : exercices, séries, répétitions, charges et repos. Plus de 1 000 exercices, avec leurs muscles et leurs animations.', 'Build a routine: exercises, sets, reps, weights and rest. Over 1,000 exercises, with their muscles and animations.']},
    {ic: 'bot', sel: '[data-tab="coach"]', t: ['Ton coach', 'Your coach'], d: ['Pose-lui une question : programme, douleur, alimentation, technique. Il connaît tes séances et te demande toujours avant de changer quelque chose.', 'Ask it anything: program, pain, food, form. It knows your workouts and always asks before changing something.']},
    {ic: 'folder', tab: 'train', sel: '.folder .fhead', t: ['Dossiers', 'Folders'], d: ['Range tes routines par programme. <b>Appuie longtemps</b> sur une routine pour en sélectionner plusieurs : déplacer, supprimer, changer l\'ordre.', 'Organize your routines by program. <b>Long-press</b> a routine to select several: move, delete, reorder.']},
    {ic: 'compass', sel: 'nav', t: ['Les onglets', 'The tabs'], d: ['Entraînement (muscu, cardio, intervalles, étirements, méditation), Village (le jeu : ta Maison, la Forge, le Donjon, ta guilde), Amis et Profil. Une courte présentation s’affiche à ta première visite de chaque lieu.', 'Training (lifting, cardio, intervals, stretching, meditation), Village (the game: your House, the Forge, the Dungeon, your guild), Friends and Profile. Each place has a short introduction the first time you visit.']},
    {ic: 'flag', tab: 'train', t: ['À toi de jouer', 'Your turn'], d: ['Lance ta première séance : une courte visite te montrera comment noter tes séries. Tu peux revoir toutes les visites dans Réglages → Aide.', 'Start your first workout: a short tour will show you how to log your sets. Replay any tour in Settings → Help.']}
  ],
  wo: [
    {ic: 'dumbbell', sel: '.setrow input[data-in="w"]', t: ['Charge et répétitions', 'Weight and reps'], d: ['Entre ta charge et tes répétitions. La colonne « Précédent » montre ta dernière fois : touche-la pour la recopier.', 'Enter your weight and reps. The “Previous” column shows last time: tap it to copy it.']},
    {ic: 'check', sel: '.setrow .check', t: ['Coche ta série', 'Check your set'], d: ['Le repos démarre automatiquement, avec un bip et une notification (aussi sur ta montre), et la page passe à ta série suivante.', 'Rest starts automatically, with a beep and a notification (on your watch too), and the page moves to your next set.']},
    {ic: 'hash', sel: '.setrow .nb', t: ['Type de série', 'Set type'], d: ['Touche le numéro pour en faire un échauffement, une série dégressive ou une série à l\'échec, ou pour ajouter un RIR et une note.', 'Tap the number to make it a warm-up, drop set or failure set, or to add RIR and a note.']},
    {ic: 'more', sel: '[data-act="ex-menu"]', t: ['Options de l\'exercice', 'Exercise options'], d: ['Remplacer l\'exercice, faire un superset, changer le repos, convertir kg ↔ lb sur une machine…', 'Replace the exercise, make a superset, change rest, convert kg ↔ lb on a machine…']},
    {ic: 'heart', sel: '.cardiobtn', t: ['Cardio', 'Cardio'], d: ['Tapis, vélo ou elliptique à la fin? Ajoute-le ici : les calories et les pas sont calculés pour toi.', 'Treadmill, bike or elliptical at the end? Add it here: calories and steps are calculated for you.']},
    {ic: 'flag', sel: '#hdr [data-act="finish"]', t: ['Terminer', 'Finish'], d: ['À la fin, touche Terminer : tu verras ta durée, tes records et une image à partager. Tu peux aussi ajouter jusqu\'à 3 photos de ta séance.', 'When done, tap Finish: you\'ll see your time, your records and an image to share. You can also add up to 3 photos of your workout.']}
  ],
  stretch: [
    {ic: 'yoga', sel: '[data-act="st-go"]', t: ['Étirements guidés', 'Guided stretching'], d: ['Touche une routine pour la lancer : chaque étirement s\'affiche avec une image et un minuteur, et un bip t\'avertit de changer de côté.', 'Tap a routine to start it: each stretch shows with a picture and a timer, and a beep tells you to switch sides.']},
    {ic: 'more', sel: '[data-act="st-menu"]', t: ['Options', 'Options'], d: ['Modifier, dupliquer, partager avec un ami ou supprimer. <b>Appuie longtemps</b> sur une routine pour changer l\'ordre ou en sélectionner plusieurs.', 'Edit, duplicate, share with a friend or delete. <b>Long-press</b> a routine to reorder or select several.']},
    {ic: 'plus', sel: '[data-act="st-new"]', t: ['Ta propre routine', 'Your own routine'], d: ['Choisis tes étirements, leur durée et s\'ils se font des deux côtés.', 'Pick your stretches, their duration and whether they\'re done on both sides.']},
    {ic: 'down', sel: '[data-act="pcode"]', t: ['Routine reçue', 'Routine received'], d: ['Un ami t\'a envoyé une routine? Colle son message ici pour l\'ajouter.', 'A friend sent you a routine? Paste their message here to add it.']}
  ],
  cardio: [
    {ic: 'user', sel: '[data-act="me-edit"]', t: ['Tes renseignements', 'Your info'], d: ['Ton poids, ta taille, ton âge et ton sexe, une seule fois : les calories et les pas sont calculés pour toi.', 'Your weight, height, age and sex, just once: calories and steps are calculated for you.']},
    {ic: 'play', sel: '[data-act="cl-start"]', t: ['Cardio en direct', 'Live cardio'], d: ['Lance ton cardio en direct : chrono, distance par GPS dehors, et tes pas et ton pouls avec ta montre.', 'Start your cardio live: timer, GPS distance outdoors, and your steps and heart rate with your watch.']},
    {ic: 'crun', sel: '.cvkinds', t: ['Déjà fait? Convertis-le', 'Already done? Convert it'], d: ['Tapis, course, vélo, un sport (basketball, hockey, natation…), elliptique, escaliers, rameur ou corde. Glisse pour voir les autres.', 'Treadmill, run, bike, a sport (basketball, hockey, swimming…), elliptical, stairs, rower or jump rope. Swipe to see the others.']},
    {ic: 'cwalk', sel: '#cvin', t: ['Tes chiffres', 'Your numbers'], d: ['Sur le tapis, entre tes pas et la pente : tu vois l\'équivalent en pas à plat, en km et en calories. Ou choisis « Temps et vitesse ».', 'On the treadmill, enter your steps and incline: you see the flat-ground equivalent in steps, km and calories. Or choose “Time & speed”.']},
    {ic: 'save', sel: '[data-act="cv-save"]', t: ['Garde-le', 'Save it'], d: ['Ajoute-le à ton historique. Pendant une séance de muscu, le bouton « Ajouter du cardio » fait la même chose.', 'Add it to your history. During a strength workout, the “Add cardio” button does the same.']}
  ],
  timers: [
    {ic: 'clock', sel: '[data-act="chr-open"]', t: ['Chronomètre', 'Stopwatch'], d: ['Un chronomètre simple, avec des tours, qui continue même si tu changes d\'onglet.', 'A simple stopwatch with laps that keeps running even if you switch tabs.']},
    {ic: 'timer', sel: '[data-act="tm-go"]', t: ['Minuteurs', 'Timers'], d: ['Tabata, HIIT, EMOM… Touche ▶ pour lancer : bip, vibration et notification sur ta montre à chaque changement.', 'Tabata, HIIT, EMOM… Tap ▶ to start: beep, vibration and a notification on your watch at each change.']},
    {ic: 'plus', sel: '[data-act="tm-new"]', t: ['Ton minuteur', 'Your timer'], d: ['Crée un minuteur sur mesure : temps d\'effort, de repos, nombre de tours et blocs.', 'Build a custom timer: work time, rest time, rounds and blocks.']},
    {ic: 'more', sel: '[data-act="tm-menu"]', t: ['Options', 'Options'], d: ['Modifier, dupliquer, partager ou supprimer. <b>Appuie longtemps</b> pour changer l\'ordre ou en sélectionner plusieurs.', 'Edit, duplicate, share or delete. <b>Long-press</b> to reorder or select several.']}
  ],
  profile: [
    {ic: 'camera', sel: '[data-act="avatar"]', t: ['Ta photo', 'Your photo'], d: ['Ajoute une photo de profil, prise sur le moment ou dans ton album.', 'Add a profile photo, taken now or from your album.']},
    {ic: 'scale', sel: '[data-act="bw-quick"]', t: ['Ton poids', 'Your weight'], d: ['Note ton poids en 2 secondes et suis ta courbe. « Mesures et photos » garde tes mensurations et tes photos de progrès.', 'Log your weight in 2 seconds and follow your curve. “Measurements & photos” keeps your measurements and progress photos.']},
    {ic: 'users', sel: '.frcard', t: ['Amis', 'Friends'], d: ['Suis les séances de tes amis, encourage-les et lance-leur des défis. Une petite visite t\'attend là aussi.', 'Follow your friends\' workouts, cheer them on and challenge them. A short tour waits there too.']},
    {ic: 'chart', sel: '[data-act="pf-metric"]', t: ['Ta progression', 'Your progress'], d: ['Durée, volume ou répétitions par semaine. Touche une barre pour voir le détail et glisse pour voir les semaines précédentes.', 'Time, volume or reps per week. Tap a bar for details, or swipe to see earlier weeks.']},
    {ic: 'trophy', sel: '[data-act="go"][data-v="stats"]', t: ['Statistiques', 'Stats'], d: ['Records par exercice, calendrier, médailles, rangs par muscle, bilan du mois et de l\'année.', 'Records per exercise, calendar, medals, muscle ranks, monthly and yearly recap.']},
    {ic: 'calendar', sel: '[data-act="go"][data-v="history"]', t: ['Historique', 'History'], d: ['Toutes tes séances. Touche-en une pour la modifier, ajouter une photo ou la partager. Tu as oublié d\'en noter une? Ajoute-la avec la bonne date.', 'All your workouts. Tap one to edit it, add a photo or share it. Forgot to log one? Add it with the right date.']},
    {ic: 'gear', sel: '#hdr [data-v="settings"]', t: ['Réglages', 'Settings'], d: ['Tous tes réglages, avec une recherche : unités, repos, son, notifications, apparence, sauvegarde. Les visites guidées sont dans Aide.', 'All your settings, with search: units, rest, sound, notifications, appearance, backup. Guided tours are in Help.']}
  ],
  friends: [
    {ic: 'users', sel: '[data-act="fr-start"], [data-act="fr-code"]', t: ['Ce que tu partages', 'What you share'], d: ['Tes amis voient tes séances, tes records et ta série de semaines. Ton poids et tes mesures ne sont jamais partagés, et tes photos seulement si tu le choisis.', 'Friends see your workouts, records and weekly streak. Your weight and measurements are never shared, and photos only if you choose.']},
    {ic: 'plus', sel: '#frsq, [data-act="fr-add"]', t: ['Ajouter un ami', 'Add a friend'], d: ['Cherche ton ami par son <b>@pseudo</b> ou son nom, puis touche <b>Ajouter</b>. Dès qu\'il accepte, vous voyez vos séances. Les demandes reçues arrivent dans la cloche.', 'Search for your friend by <b>@username</b> or name, then tap <b>Add</b>. Once they accept, you see each other\'s workouts. Requests you get arrive in the bell.']},
    {ic: 'flame', sel: '.frpost', t: ['Le fil', 'The feed'], d: ['Les séances de tes amis arrivent ici. Touche la flamme pour les encourager, commente, ou « Faire cette séance » pour la refaire ou l\'enregistrer comme routine.', 'Your friends\' workouts show up here. Tap the flame to cheer them on, comment, or “Do this workout” to redo it or save it as a routine.']},
    {ic: 'swords', sel: '[data-act="ch-new"]', when: () => !!document.querySelector('[data-act="ch-new"]'), t: ['Défis', 'Challenges'], d: ['Lance un défi à un ami : le plus de volume, de séances ou de répétitions, ou un duel de classe.', 'Challenge a friend: most volume, workouts, reps, or a class duel.']},
    {ic: 'lock', sel: '.frpriv', when: () => !!document.querySelector('.frpriv'), t: ['Ce que tes amis voient', 'What friends see'], d: ['Cache tes charges, rends une séance privée, et retrouve ici les personnes que tu as bloquées.', 'Hide your weights, make a workout private, and find the people you blocked here.']}
  ],
  body: [
    {ic: 'camera', sel: '[data-act="ph-add"]', t: ['Photos de progrès', 'Progress photos'], d: ['Une photo par semaine, prise sur le moment ou dans ton album. Compare deux dates côte à côte. Elles restent privées, sauf si tu choisis d\'en partager une avec tes amis.', 'One photo a week, taken now or from your album. Compare two dates side by side. They stay private, unless you choose to share one with your friends.']},
    {ic: 'ruler', sel: '[data-act="body-save"]', t: ['Mensurations', 'Measurements'], d: ['Poids, tour de taille, bras, poitrine… Note-les de temps en temps pour voir tes courbes.', 'Weight, waist, arms, chest… Log them from time to time to see your curves.']}
  ],
  guild: [ /* 12.127.0 : l'Aventure = Donjon + coffres ; le reste est au Village */
    {ic: 'swords', t: ['L\'Aventure', 'The Adventure'], d: ['Ici, ton Donjon et tes coffres pas encore ouverts. Chaque séance te donne de l\'XP, une Clé de Donjon et parfois un coffre.', 'Here are your Dungeon and your unopened chests. Each workout gives you XP, a Dungeon Key and sometimes a chest.']},
    {ic: 'gem', sel: '.grogue', t: ['Donjon', 'Dungeon'], d: ['Une Clé donne droit à une descente de 10 combats. Ta descente en cours reprend où tu l\'as laissée.', 'One Key = one 10-fight run. Your current run resumes where you left it.']},
    {ic: 'package', sel: '.gchests', t: ['Coffres', 'Chests'], d: ['Les coffres gagnés pendant tes séances attendent ici.', 'The chests earned during your workouts wait here.']},
    {ic: 'home', t: ['Le reste est au Village', 'The rest is in the Village'], d: ['Maison : Miroir (ton niveau, ta classe, ton apparence) et Mur des trophées (médailles, bestiaire, collection). Monument : Tableau des quêtes, raid, guilde et classements.', 'House: Mirror (your level, class and look) and Trophy wall (medals, bestiary, collection). Monument: Quest board, raid, guild and rankings.']}
  ]

};
let tourSt = null;
function tourStart(k) {
  if (tourSt) return;
  S.settings.tour = S.settings.tour || {}; S.settings.tour[k] = 1; saveLocal();
  tourSt = {k, i: 0, gt0: S.settings.gTab, L: TOURS[k].filter(st => !st.when || st.when())};
  const el = document.createElement('div'); el.id = 'tour';
  el.innerHTML = '<div class="tspot none"></div><div class="tbub"></div>';
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-tour]'); if (!a) return; e.stopPropagation();
    if (a.dataset.tour === 'next') tourGo(tourSt.i + 1); else if (a.dataset.tour === 'prev') tourGo(tourSt.i - 1); else tourEnd();
  });
  document.body.appendChild(el); document.documentElement.classList.add('touring'); tourGo(0);
}
function tourEnd() {
  const el = $('#tour'); if (el) el.remove(); document.documentElement.classList.remove('touring'); const k = tourSt && tourSt.k, gt0 = tourSt && tourSt.gt0; tourSt = null;
  if (k === 'guild' && S.settings.gTab !== gt0 && onGV()) { S.settings.gTab = gt0; render(); window.scrollTo(0, 0); }
  if (k === 'main' && cur().v !== 'train') { setRoot('train'); render(); window.scrollTo(0, 0); }
}
const tourHb = () => { const h = document.getElementById('hdr'); return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0; };
function tourGo(i) {
  const L = tourSt.L; if (i >= L.length) return tourEnd(); if (i < 0) i = 0;
  tourSt.i = i; const st = L[i];
  if (st.tab && (stack.length > 1 || stack[0].v !== st.tab)) { setRoot(st.tab); render(); window.scrollTo(0, 0); }
  if (st.gtab && onGV() && S.settings.gTab !== st.gtab) { S.settings.gTab = st.gtab; render(); window.scrollTo(0, 0); }
  const find = () => { for (const q of [].concat(st.sel || [])) { const x = [...document.querySelectorAll(q)].find(e => !e.closest('.tabghost') && (e.offsetParent !== null || getComputedStyle(e).position === 'fixed')); if (x) return x; } return null; };
  const tg = find();
  if (tg && !tg.closest('nav, header')) { const r = tg.getBoundingClientRect(), hb = tourHb();
    if (r.height > innerHeight * .45) window.scrollBy(0, r.top - hb - 12); // grande section : on montre son haut, juste sous l'en-tête
    else if (r.top < hb + 8 || r.bottom > innerHeight - 240) window.scrollBy(0, r.top - hb - 12); } // en haut de l'écran : la bulle a la place en dessous
  setTimeout(() => tourPlace(find()), tg ? 280 : 0);
}
function tourPlace(tg) {
  const box = $('#tour'); if (!box || !tourSt) return;
  const L = tourSt.L, i = tourSt.i, st = L[i], sp = box.querySelector('.tspot'), bub = box.querySelector('.tbub'), last = i === L.length - 1;
  bub.innerHTML = `<div class="thd"><span class="stile" style="--h:var(--accent)">${ic(st.ic || 'compass', 18)}</span><h3>${T(st.t[0], st.t[1])}</h3>${L.length > 1 ? `<span class="tnum">${i + 1} / ${L.length}</span>` : ''}</div><p>${(d => T(d[0], d[1]))(typeof st.d === 'function' ? st.d() : st.d)}</p>
    <div class="tft">${last ? '' : `<button class="tskip" data-tour="skip">${T('Passer', 'Skip')}</button>`}<span style="flex:1"></span>${i ? `<button class="btn sm tprev" data-tour="prev" aria-label="${T('Précédent', 'Previous')}">${ic('back', 16)}</button>` : ''}<button class="btn sm primary" data-tour="next">${last ? T('Terminé', 'Done') : T('Suivant', 'Next')}</button></div>
    <div class="tbar"><i style="width:${Math.round((i + 1) / L.length * 100)}%"></i></div>`;
  bub.classList.remove('up', 'down');
  if (!tg) { sp.className = 'tspot none'; bub.style.top = Math.max(80, innerHeight * .3) + 'px'; return; }
  const r = tg.getBoundingClientRect(), pd = 6, big = r.height > innerHeight * .45, inHd = !!tg.closest('nav, header, #hdr');
  sp.className = 'tspot' + (big ? ' cut' : '');
  const top = Math.max(inHd ? 4 : tourHb() + 4, r.top - pd), bot = Math.min(innerHeight - 4, r.bottom + pd, big ? top + innerHeight * .4 : 1e9);
  Object.assign(sp.style, {left: (r.left - pd) + 'px', top: top + 'px', width: (r.width + pd * 2) + 'px', height: Math.max(20, bot - top) + 'px'});
  const bh = bub.offsetHeight || 190, below = bot + 16 + bh < innerHeight - 10, above = top - 16 - bh > 10;
  let y; if (below) { y = bot + 16; bub.classList.add('down'); } else if (above) { y = top - 16 - bh; bub.classList.add('up'); } else y = Math.max(10, innerHeight - bh - 24);
  bub.style.top = y + 'px';
  const br = bub.getBoundingClientRect(); bub.style.setProperty('--ax', Math.max(22, Math.min(br.width - 22, r.left + r.width / 2 - br.left)) + 'px');
}
addEventListener('resize', () => { if (tourSt) tourGo(tourSt.i); });
const TOUR_VIEW = {stretch: 'stretch', cardio: 'cardio', timers: 'timers', profile: 'profile', friends: 'friends', measures: 'body', guild: 'guild'};
const TOUR_LIST = [['main', ['Les bases', 'The basics'], 'train'], ['wo', ['Pendant une séance', 'During a workout'], 'workout'], ['stretch', ['Étirements', 'Stretching'], 'stretch'], ['cardio', ['Cardio', 'Cardio'], 'cardio'], ['timers', ['Intervalles et chrono', 'Intervals & stopwatch'], 'timers'], ['profile', ['Profil et progrès', 'Profile & progress'], 'profile'], ['body', ['Mesures et photos', 'Measurements & photos'], 'measures'], ['friends', ['Amis', 'Friends'], 'friends'], ['guild', ['La Guilde', 'The Guild'], 'guild']];
function maybeTourView(v) {
  const k = TOUR_VIEW[v];
  if (!k || tourSt || modals.length || cur().v !== v || !S.settings.onboarded || (S.settings.tour || {})[k] || S.active) return;
  if (k !== 'body' && k !== 'friends' && stack.length > 1) return;
  if (k === 'guild' && !S.history.length) return; // Guilde vide (aucune séance) : la visite attendra la 1re séance
  tourStart(k);
}
function tourReplay(k) {
  S.settings.tour = S.settings.tour || {}; delete S.settings.tour[k]; saveLocal(); closeAll();
  if (k === 'main') return tourStart('main');
  if (k === 'wo') { if (S.active) { go('workout'); setTimeout(() => maybeTourWo(true), 600); } else { setRoot('train'); render(); toast(T('▶ Lance une séance : la visite démarrera', '▶ Start a workout: the tour will begin')); } return; }
  const v = TOUR_LIST.find(x => x[0] === k)[2];
  if (['measures', 'friends'].includes(v)) { setRoot('profile'); go(v); } else { setRoot(v); render(); }
  window.scrollTo(0, 0);
}
function maybeTourWo(force) {
  if (!force) return; // 9.194 : aucune visite guidée pendant une séance (on peut la relancer dans Réglages → Aide)
  if (tourSt || modals.length || !S.active || cur().v !== 'workout') return;
  if (!S.settings.onboarded || (S.settings.tour || {}).wo) return;
  if (!document.querySelector('.setrow .check')) return;
  tourStart('wo');
}

