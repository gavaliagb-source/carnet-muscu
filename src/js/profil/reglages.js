/* ===================== Réglages =====================
   Page principale : liste groupée comme les réglages d'un téléphone (avec recherche).
   Chaque ligne ouvre une sous-page (vue 'setp', k = clé de SETP). Les contrôles gardent data-set / data-act : mêmes gestionnaires qu'avant. */
let secOpen = new Set(), setQ = '';
const onSet = () => cur().v === 'settings' || cur().v === 'setp';
const CHEV = '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const CHUD = '<svg class="ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9l4-4 4 4M8 15l4 4 4-4"/></svg>';
const sTxt = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const sLab = (t, sub) => `<span class="stx"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>`;
const sTog = (k, on, t, sub = '') => `<label class="srow" data-st="${esc(sTxt(t))}">${sLab(t, sub)}<input type="checkbox" class="tgl" data-set="${k}" ${on ? 'checked' : ''}></label>`;
const sSel = (k, t, opts, v, sub = '') => { const o = opts.find(([x]) => String(x) === String(v)) || opts[0];
  return `<label class="srow ss" data-st="${esc(sTxt(t))}">${sLab(t, sub)}<span class="sval">${o ? o[1] : ''}</span><span class="chev">${CHUD}</span><select data-set="${k}" aria-label="${esc(sTxt(t))}">${opts.map(([x, l]) => `<option value="${x}" ${String(x) === String(v) ? 'selected' : ''}>${sTxt(l)}</option>`).join('')}</select></label>`; };
const sSeg = (k, t, opts, v, sub = '', wide = false, x = '') => `<div class="srow ${wide ? 'col' : ''}" data-st="${esc(sTxt(t))}" ${x}>${sLab(t, sub)}<div class="sseg${wide ? '' : ' sm'}" role="radiogroup" aria-label="${esc(sTxt(t))}">${opts.map(([o, l]) => `<label><input type="radio" name="sg-${k}" data-set="${k}" value="${o}" ${String(o) === String(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>`;
const sInp = (k, t, v, sub = '', at = '') => `<label class="srow" data-st="${esc(sTxt(t))}">${sLab(t, sub)}<input class="sinp" data-set="${k}" value="${esc(String(v ?? ''))}" ${at}></label>`;
const sTile = (k, h, sz = 18) => `<span class="stile" style="--h:${h || 'var(--accent)'}">${ic(k, sz)}</span>`;
const sBtn = (act, t, o = {}) => `<button class="srow sbtn${o.dng ? ' dng' : o.nochev ? ' go' : ''}" data-act="${act}" ${o.x || ''} data-st="${esc(sTxt(t))}">${o.ic ? sTile(o.ic, o.h) : ''}${sLab(t, o.sub)}${o.val != null && o.val !== '' ? `<span class="sval">${o.val}</span>` : ''}${o.nochev ? '' : `<span class="chev">${CHEV}</span>`}</button>`;
const sLink = (href, t, o = {}) => `<a class="srow sbtn" href="${href}" ${o.blank ? 'target="_blank" rel="noopener"' : ''} data-st="${esc(sTxt(t))}">${o.ic ? sTile(o.ic, o.h) : ''}${sLab(t, o.sub)}${o.val ? `<span class="sval">${o.val}</span>` : ''}<span class="chev">${CHEV}</span></a>`;
const sInfo = (t, v, sub = '') => `<div class="srow" data-st="${esc(sTxt(t))}">${sLab(t, sub)}<span class="sval">${v}</span></div>`;
const sGrp = (h, rows, note = '') => `${h ? `<div class="shd">${h}</div>` : ''}<div class="sgrp">${rows}</div>${note ? `<p class="snote">${note}</p>` : ''}`;
const sBox = (h, html, note = '') => `${h ? `<div class="shd">${h}</div>` : ''}<div class="sgrp sbox">${html}</div>${note ? `<p class="snote">${note}</p>` : ''}`;
const sWarn = t => `<p class="snote" style="color:var(--warm)">${t}</p>`;

function setProfil() {
  return sGrp('', sInp('name', T('Nom affiché', 'Display name'), S.settings.name || '', T('Sur ton profil et pour tes amis', 'On your profile and for your friends'), `placeholder="${T('Ton nom', 'Your name')}" autocomplete="off" style="width:150px"`) +
      sBtn('ob-edit', T('Mes renseignements', 'My info'), {sub: T('Sexe, âge, taille, objectif', 'Sex, age, height, goal')}) +
      sSel('goal', T('Séances par semaine', 'Workouts per week'), [0, 1, 2, 3, 4, 5, 6, 7].map(n => [n, n ? String(n) : T('Aucun objectif', 'No goal')]), +S.settings.goal || 0, T('Ton objectif de la semaine', 'Your weekly goal')));
}
function setSeance() {
  const rest = +S.settings.rest || 150, rl = [30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300]; if (!rl.includes(rest)) rl.push(rest); rl.sort((a, b) => a - b);
  const bw = S.body.some(b => +b.w > 0) ? T('Utilise le poids noté dans Mesures (tractions, dips, pompes…)', 'Uses your weight from Measurements (pull-ups, dips, push-ups…)') : T('Pour l\'activer, ajoute ton poids dans Profil → Mesures.', 'To use it, add your weight in Profile → Measurements.');
  return sGrp(T('Unités', 'Units'), sSeg('unit', T('Poids', 'Weight'), [['lb', 'lb'], ['kg', 'kg']], U(), T('Mensurations en po ou en cm', 'Measurements in inches or cm')) +
      sSeg('dist', T('Distance (cardio)', 'Distance (cardio)'), [['km', 'km'], ['mi', T('milles', 'miles')]], kmU())) +
    `<div class="rest-setting">${sGrp(T('Repos entre les séries', 'Rest between sets'), sSel('rest', T('Repos par défaut', 'Default rest'), rl.map(v => [v, fmtRest(v)]), rest, T('Quand l’exercice n’a pas de durée personnalisée', 'When an exercise has no custom rest time')) +
      sSel('restWarm', T('Après un échauffement', 'After a warm-up'), [30, 45, 60, 90, 120].map(v => [v, fmtRest(v)]), +S.settings.restWarm || 45) +
      sSel('restDrop', T('Après une série dégressive', 'After a drop set'), [['', T('Comme l\'exercice', 'Same as exercise')], ...[30, 60, 90, 120, 180].map(v => [v, fmtRest(v)])], S.settings.restDrop ?? '')) +
    sGrp(T('Repos en superset', 'Superset rest'), sSel('ssSmart', T('Mode de repos', 'Rest mode'), [['', T('Réparti (recommandé)', 'Split (recommended)')], ['off', T('Classique', 'Classic')]], S.settings.ssSmart || '', S.settings.ssSmart === 'off' ? T('Choisis une pause entre les exercices.', 'Choose a pause between exercises.') : T('Le repos est divisé entre les exercices : 3 min en superset de 2 = 1 min 30 après chacun.', 'Rest is split between exercises: 3 min in a superset of 2 = 1 min 30 after each.')) +
      (S.settings.ssSmart === 'off' ? sSel('restSS', T('Entre les exercices', 'Between exercises'), [['', T('Aucun (enchaîner)', 'None (no break)')], ...[10, 15, 20, 30, 45, 60].map(v => [v, fmtRest(v)])], S.settings.restSS ?? '') : ''))}</div>` +
    sGrp(T('Pendant la séance', 'During the workout'), sSel('prevMode', T('Colonne « Précédent »', '“Previous” column'), [['', T('Ma dernière séance', 'My last workout')], ['best', T('Ma meilleure performance', 'My best performance')]], S.settings.prevMode || '') +
      sTog('autoScroll', S.settings.autoScroll !== false, T('Passer à l\'exercice suivant', 'Go to the next exercise'), T('Après la dernière série (et alterner en superset)', 'After the last set (and alternate in supersets)')) +
      sTog('wake', S.settings.wake === true, T('Garder l\'écran allumé', 'Keep the screen on'), T('Consomme de la batterie, pas nécessaire pour le bip.', 'Uses battery, not needed for the beep.')) +
      sTog('stagOn', !S.settings.stagOff, T('Alertes de plateau', 'Plateau alerts')) +
      sTog('rpeCol', S.settings.rpeCol === true, T('Colonne RPE', 'RPE column'), T('Note ton effort de 6 à 10 après chaque série (10 = plus aucune répétition possible).', 'Rate your effort from 6 to 10 after each set (10 = no rep left).')) +
      sTog('bwVol', S.settings.bwVol !== false, T('Poids de corps dans le volume', 'Bodyweight in volume'), bw)) +
    sGrp(T('Intensité', 'Intensity'), sSel('effort', T('Intensité de tes séries', 'How hard you train your sets'), EFFORTS(), S.settings.effort || 'normal') +
      sBtn('smart-all', T('Appliquer le plan auto à toutes mes routines', 'Apply the auto plan to all my routines'), {nochev: true}),
      T('« À l\'échec » : seulement la dernière série des exercices d\'isolation et des machines est marquée F. Les gros mouvements lourds (squat, soulevé de terre…) gardent 1 ou 2 répétitions en réserve : c\'est plus sûr et aussi efficace. L\'IA suit la même logique.', '“To failure”: only the last set of isolation and machine exercises is marked F. Heavy compound lifts (squat, deadlift…) stay at 1-2 reps in reserve, which is safer and just as effective. The AI follows the same logic.'));
}
function setCharges() {
  const own = (S.settings.plates || {})[U()] || PLATES[U()];
  const bar = S.settings.bar != null ? +S.settings.bar : (U() === 'kg' ? 20 : 45);
  const bars = U() === 'kg' ? [20, 15, 10, 0] : [45, 35, 25, 15, 0];
  const db = +S.settings.dbStep || 0, steps = U() === 'kg' ? [1, 2, 2.5] : [2.5, 5];
  if (!bars.includes(bar)) bars.unshift(bar);
  if (db && !steps.includes(db)) steps.unshift(db);
  return sGrp(T('Progression', 'Progression'), sInp('inc', T('Augmentation suggérée', 'Suggested increase'), weightText(incr()), U(), 'inputmode="decimal"'),
      T('Épaules et bras : +2,5 lb par défaut. Change-le par exercice avec l\'engrenage pendant la séance.', 'Shoulders and arms: +2.5 lb by default. Change it per exercise with the gear during the workout.')) +
    sGrp(T('Matériel de ton gym', 'Your gym’s equipment'), sSel('dbStep', T('Haltères', 'Dumbbells'), [['', T('Aucun arrondi', 'No rounding')], ...steps.map(v => [v, T('De ' + DN(v) + ' en ' + DN(v), 'Every ' + DN(v)) + ' ' + U()])], db || '', T('Écart entre deux haltères', 'Step between two dumbbells')) +
      sSel('bar', T('Barre par défaut', 'Default bar'), bars.map(b => [b, b ? DN(b) + ' ' + U() : T('Aucune (machine)', 'None (machine)')]), bar) +
      `<div class="srow col" data-st="${esc(T('Disques', 'Plates'))}">${sLab(T('Disques', 'Plates'), T('Ceux de ton gym, pour le calculateur', 'Those at your gym, for the calculator'))}<div class="chips" style="margin:0">${PLATES_ALL[U()].map(v => `<button class="chip ${own.includes(v) ? 'on' : ''}" data-act="plate-tog" data-v="${v}">${plN(v)}</button>`).join('')}${(S.settings.plates || {})[U()] ? `<button class="chip" data-act="plate-reset" aria-label="${T('Rétablir les valeurs par défaut', 'Reset')}">↺</button>` : ''}</div></div>` +
      sBtn('plates-free', T('Calculateur de disques', 'Plate calculator')),
      T('Les suggestions de charge aux haltères tombent toujours sur un haltère qui existe.', 'Dumbbell weight suggestions always land on a dumbbell that exists.'));
}
function setSon() {
  const vol = S.settings.beepVol ?? 70;
  return sGrp(T('Sons et musique', 'Sounds and music'), sTog('mixAudio', mixOn(), T('Garder la musique de mon téléphone', 'Keep my phone’s music playing'), T('Runelift joue par-dessus Spotify, YouTube Music…', 'Runelift plays over Spotify, YouTube Music…')) + sBtn('snd-panel', T('Volumes de tous les sons', 'Volume of every sound'))) + sGrp(T('Fin du repos', 'End of rest'), sTog('sound', S.settings.sound !== false, T('Bip à la fin du repos', 'Beep at the end of rest'), T('3-2-1 puis bip final', '3-2-1 then final beep')) +
      sSel('beepSnd', T('Son du bip', 'Beep sound'), Object.entries(SOUNDS).map(([k, s]) => [k, T(s.fr, s.en)]), S.settings.beepSnd || 'classique') +
      `<div class="srow col" data-st="${esc(T('Volume du bip', 'Beep volume'))}"><span class="stx"><b>${T('Volume du bip', 'Beep volume')} <span id="bvl" class="muted" style="font-weight:500">${vol} %</span></b></span><input type="range" min="0" max="100" step="5" value="${vol}" data-bvol="1" style="--p:${vol}%;margin:0"></div>` +
      sBtn('test-beep', T('Tester le son', 'Test the sound'), {nochev: true}) + sBtn('test-lock', T('Tester écran éteint', 'Test with screen off'), {sub: T('Éteins l\'écran : le bip sonne dans 10 s', 'Turn the screen off: it beeps in 10 s'), nochev: true}),
      T('Le volume dépend aussi du volume « média » de ton téléphone.', 'Volume also depends on your phone’s media volume.')) +
    sGrp(T('Affichage du repos', 'Rest display'), sTog('restCompanion', restCompanionOn(), T('Afficher le compagnon sur le minuteur', 'Show companion on rest timer'))) +
    sGrp(T('Vibration', 'Vibration'), sTog('haptic', S.settings.haptic !== false, T('Vibrer quand je coche une série', 'Vibrate when I check a set')) + sBtn('test-vib', T('Tester la vibration', 'Test vibration'), {nochev: true}),
      (isIOS ? T('iPhone : la vibration demande iOS 18 ou plus récent, et « Retour haptique système » activé (Réglages → Sons et vibrations). ', 'iPhone: vibration needs iOS 18 or newer, with “System Haptics” on (Settings → Sounds & Haptics). ') : '') + T('Tu n’as rien senti? Le téléphone ne doit pas être en mode <b>Muet</b> : choisis le mode Vibreur ou Son. Vérifie aussi Réglages → Sons et vibrations → Intensité des vibrations → « Retour tactile ».', 'Didn’t feel anything? The phone must not be on <b>Mute</b>: use Vibrate or Sound mode. Also check Settings → Sounds and vibration → Vibration intensity → “Touch feedback”.')) +
    (GAME() ? sGrp(T('Jeu', 'Game'), sTog('sfx', S.settings.sfx !== false, T('Sons du jeu', 'Game sounds'), T('Musique du Village et du Donjon, effets, attaques et boss. Le bip de fin de repos n’est pas touché.', 'Village and Dungeon music, effects, attacks and bosses. The end-of-rest beep is not affected.')) + sTog('amb', S.settings.amb !== false, T('Musique du Village', 'Village music'), T('Village, intérieurs, grimoire, Aventure', 'Village, interiors, grimoire, Adventure')) + sTog('rogueFast', S.settings.rogueFast === true, T('Combats du Donjon en ×2', 'Dungeon fights at ×2'), T('Lancers, Runes, dégâts et morts deux fois plus rapides', 'Rolls, Runes, damage and deaths twice as fast')) + (typeof RogueMusic !== 'undefined' ? RogueMusic.settingsRows() : ''),
      T('La musique se met en pause automatiquement quand l’appli passe en arrière-plan. Le bouton haut-parleur du Village ouvre aussi ces réglages.', 'Music pauses automatically when the app goes to the background. The Village speaker button opens these settings too.')) : '');
}
const natRemind = () => { const L = LV(); return !!(L && typeof L.remind === 'function'); };
function setNotifs() {
  const n = S.settings.notif === true, r = S.settings.remind === true, nat = !!LV(), nr = natRemind();
  const friends = sGrp(T('Amis', 'Friends'), wpSet() + sTog('goShare', S.settings.goShare === true, T('Prévenir mes amis quand je commence une séance', 'Tell my friends when I start a workout'), T('Ils reçoivent une notification avec le nom de ta routine.', 'They get a notification with your routine name.')) + sTog('shPers', S.settings.shPers === true, T('Donner aussi mes notes et mes photos d’exercice', 'Also give my exercise notes and photos'), T('Un ami qui rejoint ou refait ta séance reçoit les mêmes exercices, images et vidéos, jamais tes charges. Avec ce choix, il reçoit aussi tes notes et les photos que tu as prises.', 'A friend who joins or repeats your workout gets the same exercises, pictures and videos, never your weights. With this on, they also get your notes and the photos you took.')) + sTog('invis', !!S.settings.invis, T('Mode invisible', 'Invisible mode'), T('Tes amis ne voient pas que tu t’entraînes (ni notification, ni « En direct »). Tes séances finies restent visibles, et comptent dans les défis.', 'Your friends don’t see you training (no notification, no “Live”). Finished workouts stay visible and count in challenges.')));
  if (nat) return sGrp(T('Pendant la séance', 'During the workout'), sInfo(T('Fin du repos', 'End of rest'), '', isIOSApp() ? T('Sur iPhone, une notification annonce la fin du repos quand l’écran est verrouillé. Permets les notifications de Runelift dans Réglages → Notifications.', 'On iPhone, a notification announces the end of rest when the screen is locked. Allow Runelift notifications in Settings → Notifications.') : T('Dans l\'appli Android, la fin du repos sonne et vibre avec la notification de séance sur l\'écran verrouillé (Réglages → Téléphone Android).', 'In the Android app, the end of rest rings and vibrates with the workout notification on the lock screen (Settings → Android phone).'))) +
    (nr ? sGrp(T('Rappels d\'entraînement', 'Workout reminders'), sTog('remind', r, T('M\'envoyer des rappels', 'Send me reminders'), T('Jours sans séance et séances prévues', 'Days off and planned workouts')) +
      (r ? sSel('remindGap', T('Me rappeler après', 'Remind me after'), [2, 3, 4, 5, 7].map(d => [d, d + ' ' + T('jours sans séance', 'days without a workout')]), +S.settings.remindGap || 3) +
        sTog('remindPlan', S.settings.remindPlan !== false, T('Les jours prévus dans mon horaire', 'On days planned in my schedule')) +
        sSel('remindHour', T('Pas avant', 'Not before'), [6, 8, 10, 12, 14, 15, 16, 17, 18, 19, 20].map(h => [h, h + ' h']), S.settings.remindHour == null ? 17 : +S.settings.remindHour) +
        sBtn('remind-test', T('Tester le rappel', 'Test the reminder'), {nochev: true}) : ''),
      r ? isIOSApp() ? T('Sur iPhone, les rappels de la semaine sont programmés chaque fois que tu ouvres l’appli. Ouvre Runelift au moins une fois par semaine pour qu’ils restent à jour.', 'On iPhone, the week’s reminders are scheduled each time you open the app. Open Runelift at least once a week to keep them up to date.') : T('Le téléphone vérifie environ toutes les 15 minutes, même appli fermée, et t\'envoie au plus un rappel par jour. Si tu t\'es entraîné aujourd\'hui, aucun rappel.', 'The phone checks about every 15 minutes, even with the app closed, and sends at most one reminder a day. If you trained today, no reminder.') : '')
      : sGrp(T('Rappels d\'entraînement', 'Workout reminders'), sInfo(T('Mise à jour de l\'appli nécessaire', 'App update needed'), '', T('Installe la dernière version de l\'appli Runelift pour recevoir les rappels.', 'Install the latest Runelift app to get reminders.')))) + friends;
  return sGrp(T('Pendant la séance', 'During the workout'), sTog('notif', n, T('Notifications de fin de repos', 'End-of-rest notifications'), T('Fin du repos et prochaine série, sur ton téléphone et ta montre.', 'End of rest and next set, on your phone and watch.')) +
      (n ? sTog('notifStart', S.settings.notifStart !== false, T('Aussi au début du repos', 'Also at the start of rest'), T('Silencieuse, avec l\'heure de fin', 'Silent, with the end time')) +
        sBtn('test-notif', T('Tester la notification', 'Test the notification'), {sub: T('Éteins l\'écran : elle arrive dans 8 s', 'Turn the screen off: it arrives in 8 s'), nochev: true}) : '')) +
    (n ? `<details class="sdet"><summary>${T('Ta montre ne reçoit rien?', 'Not getting anything on your watch?')}</summary><ol>
        ${isIOS ? `<li>${T('<b>iPhone / Apple Watch</b> : l\'appli doit être installée sur l\'écran d\'accueil, et les notifications permises dans Réglages → Notifications → Runelift. La montre les reçoit quand l’iPhone est verrouillé.', '<b>iPhone / Apple Watch</b>: the app must be installed on the home screen, with notifications allowed in Settings → Notifications → Runelift. The watch gets them when the iPhone is locked.')}</li>` : ''}
        <li>${T('App <b>Galaxy Wearable</b> → Paramètres de la montre → Notifications → Paramètres des notifications de l\'application : active <b>Chrome</b>.', '<b>Galaxy Wearable</b> app → Watch settings → Notifications → App notification settings: turn on <b>Chrome</b>.')}</li>
        <li>${T('Même écran : « Afficher les notifications du téléphone sur la montre » → choisis <b>Toujours</b>. Sinon, la montre n\'en reçoit que quand l\'écran du téléphone est éteint.', 'Same screen: “Show phone notifications on watch” → choose <b>Always</b>. Otherwise the watch only gets them when the phone screen is off.')}</li>
        <li>${T('Réglages du téléphone → Applications → Chrome → Notifications : permises, et la catégorie du site Runelift permise.', 'Phone Settings → Apps → Chrome → Notifications: turned on, including the Runelift site category.')}</li>
        <li>${T('Pas de mode <b>Ne pas déranger</b> ni de mode Sommeil sur la montre ou le téléphone.', 'No <b>Do not disturb</b> or Sleep mode on the watch or phone.')}</li></ol></details>` : '') +
    sGrp(T('Rappels d\'entraînement', 'Workout reminders'), sTog('remind', r, T('M\'envoyer des rappels', 'Send me reminders'), T('Jours sans séance et séances prévues', 'Days off and planned workouts')) +
      (r ? sSel('remindGap', T('Me rappeler après', 'Remind me after'), [2, 3, 4, 5, 7].map(d => [d, d + ' ' + T('jours sans séance', 'days without a workout')]), +S.settings.remindGap || 3) +
        sTog('remindPlan', S.settings.remindPlan !== false, T('Les jours prévus dans mon horaire', 'On days planned in my schedule')) +
        sSel('remindHour', T('Pas avant', 'Not before'), [6, 8, 10, 12, 14, 15, 16, 17, 18, 19, 20].map(h => [h, h + ' h']), S.settings.remindHour == null ? 17 : +S.settings.remindHour) +
        sBtn('remind-test', T('Tester le rappel', 'Test the reminder'), {nochev: true}) : ''),
      r ? T('C\'est le téléphone qui choisit le moment exact, environ une fois par jour, même quand l\'appli est fermée. Ça demande que l\'appli soit installée. Si tu t\'es entraîné aujourd\'hui, aucun rappel.', 'The phone picks the exact time, about once a day, even when the app is closed. The app must be installed. If you trained today, no reminder.') : '') +
    (r && !notifOn() ? sWarn(T('Active aussi « Notifications de fin de repos » plus haut, sinon les rappels ne peuvent pas s\'afficher.', 'Also turn on “End-of-rest notifications” above, or reminders can\'t show.')) : '') + friends;
}
function setPhone() {
  const st = phoneSt || {};
  if (!phoneSt && !phoneBody.wait) { phoneBody.wait = 1; LV().status().then(x => { phoneSt = x || {}; render(); }, () => { phoneSt = {}; }); }
  return (st.notif === false ? sWarn(T('Les notifications de Runelift sont bloquées. Ouvre Paramètres Android → Applications → Runelift → Notifications.', 'Runelift notifications are blocked. Open Android Settings → Apps → Runelift → Notifications.')) : '') +
    sGrp('', sTog('lockOn', S.settings.lockOn !== false, T('Séance et repos sur l\'écran verrouillé', 'Workout and rest on the lock screen'), T('Compte à rebours du repos avec « +30 s » et « Passer », sans ouvrir l\'appli.', 'Rest countdown with “+30 s” and “Skip”, without opening the app.')) +
      sTog('bgNotif', S.settings.bgNotif !== false, T('Nouvelles de mes amis, même appli fermée', 'News from my friends, even with the app closed'), wpGet().g ? T('Partage, demande d’ami, défi, encouragement : tout de suite. Séance terminée par un ami : aux 2 heures environ.', 'Shares, friend requests, challenges, cheers: right away. A friend finished a workout: about every 2 hours.') : T('Séance terminée par un ami, demande d’ami, défi, encouragement. Le téléphone vérifie environ toutes les 2 heures.', 'A friend finished a workout, friend request, challenge, cheer. The phone checks about every 2 hours.')) +
      (S.settings.bgNotif !== false && wpGet().g ? sTog('wpGo', S.settings.wpGo !== false, T('Quand un ami commence une séance', 'When a friend starts a workout')) : '')) +
    sGrp(T('Widget', 'Widget'), sInfo(T('Widget Runelift', 'Runelift widget'), st.widgets ? T('Installé', 'Added') : '', T('Appui long sur l\'écran d\'accueil → Widgets → Runelift : ta routine du jour, ta série de semaines et un bouton pour commencer.', 'Long-press your home screen → Widgets → Runelift: today\'s routine, your weekly streak and a start button.')));
}
function setWatch() {
  if (!wearSt) { wearBody(); return sGrp('', sInfo(T('Montre', 'Watch'), '', T('Recherche de ta montre…', 'Looking for your watch…'))); }
  const ok = wearSt.nodes > 0, nm = (wearSt.names || []).join(', ');
  return sGrp('', sInfo(ok && nm ? esc(nm) : T('Ta montre', 'Your watch'), ok ? `<span style="color:var(--accent)">${T('Connectée', 'Connected')}</span>` : T('Non connectée', 'Not connected'), wearSeen ? T('Appli Runelift active sur la montre', 'Runelift app active on the watch') : '') +
      sBtn('wear-refresh', T('Vérifier la connexion', 'Check connection'), {nochev: true}),
    T('Avec l\'appli Runelift installée sur ta montre : démarre une routine depuis la montre, vois l\'exercice et la série en cours, ajuste la charge et les répétitions (écran ou lunette), coche tes séries au poignet, termine ta séance, le repos vibre sur la montre et ta fréquence cardiaque s\'affiche en direct pendant la séance. Ouvre Runelift sur la montre après avoir lancé ta séance sur le téléphone.', 'With the Runelift app installed on your watch: start a routine from the watch, see the current exercise and set, adjust weight and reps (screen or bezel), check sets from your wrist, finish your workout, rest vibrates on the watch and your heart rate shows live during the workout. Open Runelift on the watch after starting your workout on the phone.'));
}
function setGeneral() {
  return sGrp('', sSeg('gameMode', T('Style de l\'appli', 'App style'), [['1', T('Mode jeu', 'Game mode')], ['0', T('Classique', 'Classic')]], GAME() ? '1' : '0', GAME() ? T('XP, niveaux, rangs, quêtes, guilde', 'XP, levels, ranks, quests, guild') : T('Un carnet simple, sans jeu', 'A simple log, no game')) +
      sSeg('lang', 'Langue / Language', [['fr', 'Français'], ['en', 'English']], isEN() ? 'en' : 'fr', '', false, 'data-notr="1"') +
      sSeg('weekSun', T('Premier jour de la semaine', 'First day of the week'), [['', T('Lundi', 'Monday')], ['1', T('Dimanche', 'Sunday')]], sunFirst() ? '1' : '') +
      sTog('swipe', S.settings.swipe !== false, T('Glisser pour changer de page', 'Swipe to switch pages'), T('Entraînement ⇄ Profil, et vers la droite pour revenir', 'Workout ⇄ Profile, and right to go back')),
      T('En Classique, l\'XP et ton niveau continuent de se calculer en arrière-plan : si tu actives le mode jeu plus tard, tu retrouves ton vrai niveau.', 'In Classic, XP and your level keep being calculated in the background: if you turn game mode on later, you get your real level back.')) +
    (isIOS && !isStandalone() ? sGrp('', sBtn('ios-install', T('Installer sur l\'iPhone', 'Install on iPhone'), {ic: 'phone'})) : '');
}
function setLook() {
  return sBox(T('Thème', 'Theme'), `<div class="grid2">${THEMES.map(([k, l, c]) => `<button class="btn sm ${(S.settings.theme || 'oled') === k ? 'on' : ''}" style="text-align:left" data-act="theme" data-t="${k}"><span class="sw" style="background:${c}"></span>${l}</button>`).join('')}</div>${myThemesHtml()}`) +
    sBox(T('Couleurs', 'Colors'), `<div class="stx"><b>${T('Boutons', 'Buttons')}</b></div>
      <div class="chips">${ACCENTS.map(c => `<button class="chip" data-act="accent-pick" data-c="${c}" style="background:${c};border-color:${S.settings.accent === c ? 'var(--text)' : c};width:34px;height:34px;padding:0" aria-label="${T('Couleur', 'Color')} ${c}"></button>`).join('')}</div>
      <div class="row" style="margin-top:6px"><button class="btn cpbtn" data-act="cpick" data-k="accent" aria-label="${T('Choisir une couleur', 'Pick a color')}"><span style="background:${S.settings.accent || 'var(--accent)'}"></span></button>
      <span class="small muted" style="flex:1">${S.settings.accent ? T('Couleur perso : ', 'Custom color: ') + esc(S.settings.accent) : T('Couleur du thème', 'Theme color')}</span>
      ${S.settings.accent ? `<button class="btn sm" data-act="accent-reset">${T('Remettre celle du thème', 'Use the theme\'s')}</button>` : ''}</div>
      <div class="stx" style="margin-top:16px"><b>${T('Fond', 'Background')}</b></div>
      <div class="chips">${BGS.map(c => `<button class="chip" data-act="bg-pick" data-c="${c}" style="background:${c};border-color:${S.settings.bg === c ? 'var(--accent)' : '#8886'};border-width:2px;width:34px;height:34px;padding:0" aria-label="${T('Fond', 'Background')} ${c}"></button>`).join('')}</div>
      <div class="row" style="margin-top:6px"><button class="btn cpbtn" data-act="cpick" data-k="bg" aria-label="${T('Choisir la couleur du fond', 'Pick the background color')}"><span style="background:${S.settings.bg || 'var(--bg)'}"></span></button>
      <span class="small muted" style="flex:1">${S.settings.bg ? T('Fond perso : ', 'Custom background: ') + esc(S.settings.bg) : T('Fond du thème', 'Theme background')}</span>
      ${S.settings.bg ? `<button class="btn sm" data-act="bg-reset">${T('Remettre celui du thème', 'Use the theme\'s')}</button>` : ''}</div>`) +
    sGrp(T('Affichage', 'Display'), sSeg('fontScale', T('Taille du texte', 'Text size'), [['sm', T('Petit', 'Small')], ['', 'Normal'], ['lg', T('Grand', 'Large')], ['xl', T('Très grand', 'X-Large')]], S.settings.fontScale || '', '', true) +
      (VW >= 700 || S.settings.fold === false ? sTog('fold', S.settings.fold !== false, T('Deux colonnes sur grand écran', 'Two columns on large screens'), T('Tablette ou téléphone pliable ouvert : pendant une séance, les exercices à gauche, le chrono et l\'historique à droite.', 'Tablet or unfolded phone: during a workout, exercises on the left, timer and history on the right.')) : ''));
}
const TOUR_IC = {main: 'dumbbell', wo: 'checksq', stretch: 'yoga', cardio: 'heart', timers: 'timer', profile: 'chart', body: 'camera', friends: 'users', guild: 'swords'};
function setAide() {
  return sGrp(T('Un problème?', 'Something wrong?'), sBtn('bug-new', T('Signaler un bug', 'Report a bug'), {ic: 'alert', sub: T('Avec tes captures d’écran', 'With your screenshots')}) + (shkHas() ? sTog('shakeOn', shkUse(), T('Secouer pour signaler', 'Shake to report'), T('Jamais pendant une séance ou un minuteur', 'Never during a workout or a timer')) : '')) +
    sGrp(T('Visites guidées', 'Guided tours'), TOUR_LIST.map(([k, n]) => sBtn('tour', T(n[0], n[1]), {x: `data-k="${k}"`, ic: TOUR_IC[k] || 'bookopen', sub: (S.settings.tour || {})[k] ? '' : T('Pas encore vue', 'Not seen yet')})).join('')) +
    sGrp('Runelift', sBtn('news', T('Nouveautés', 'What\'s new'), {ic: 'spark', val: `${APP_DISPLAY_VERSION}${newsPending() ? ' <i class="armdot"></i>' : ''}`}) + sBtn('upd-check', T('Rechercher une mise à jour', 'Check for updates'), {ic: 'refresh'}) +
      sLink('mailto:runelift.app@gmail.com', T('Nous écrire', 'Contact us'), {ic: 'mail', sub: 'runelift.app@gmail.com'}));
}
function setCloud() {
  const c = S.cb || {}, on = cbOn(), lb = S.settings.lastBackup;
  const st = on ? (!cbClean(c) ? T('Synchronisation en attente', 'Sync pending') : c.last ? T('Synchronisé ', 'Synced ') + ago(c.last) : T('Pas encore sauvegardé', 'Not backed up yet')) : T('Tes données peuvent te suivre entre le navigateur et l’appli avec le même compte.', 'Your data can follow you between the browser and app when you use the same account.');
  return `<div class="sgrp shero"><div class="row" style="gap:14px;align-items:center">${sTile('cloud', '#60a5fa', 24)}<span class="stx"><b>${on ? T('Sauvegarde automatique activée', 'Automatic backup on') : T('Sauvegarde automatique', 'Automatic backup')}</b><small>${st}</small></span></div>
      ${c.err && on ? `<p class="snote" style="color:var(--warm);margin:10px 0 0">${esc(c.err)}</p>` : ''}${on ? '' : `<button class="btn primary block" data-act="cb-on" style="margin-top:12px">${T('Activer', 'Turn on')}</button>`}</div>` +
    sGrp('', (on ? sBtn('cb-push', T('Synchroniser maintenant', 'Sync now'), {ic: 'up', h: '#60a5fa', nochev: true}) : '') +
      sBtn('cb-restore', T('Restaurer ma sauvegarde', 'Restore my backup'), {ic: 'down', h: '#60a5fa'}) +
      (on ? sInfo(T('Photos sauvegardées', 'Photos backed up'), `${(c.phUp || []).length} / ${PH_MAX}`, c.phFull ? T('Limite atteinte : les plus récentes d\'abord', 'Limit reached: most recent first') : c.phErr ? esc(c.phErr) : '') + sBtn('cb-off', T('Désactiver', 'Turn off'), {dng: true, nochev: true}) : ''),
      T(`Privé : toi seul peux lire ta sauvegarde. Tes photos aussi (jusqu'à ${PH_MAX}).`, `Private: only you can read your backup. Your photos too (up to ${PH_MAX}).`)) +
    sGrp(T('Copie en fichier', 'File copy'), sBtn('export', T('Créer un fichier', 'Create a file'), {ic: 'file', h: '#94a3b8', sub: T('Toutes tes données, à garder où tu veux : Google Drive, Fichiers ou courriel.', 'All your data, kept wherever you want: Google Drive, Files or email.'), val: lb ? ago(lb) : '', nochev: true}) +
      sBtn('import', T('Restaurer un fichier', 'Restore from a file'), {ic: 'down', h: '#94a3b8'}),
      on ? '' : T('Sans sauvegarde automatique, l\'appli te rappelle de faire une copie une fois par semaine.', 'Without automatic backup, the app reminds you to make a copy once a week.')) +
    (gdOn() || cloudOn() ? `<details class="sdet"><summary>${T('Ancienne sauvegarde (plus nécessaire)', 'Old backup (no longer needed)')}</summary>${gdOn() ? gdCard() : ''}${cloudOn() ? cloudCard() : ''}</details>` : '');
}
function setImport() {
  return sBox(T('Importer d\'une autre appli', 'Import from another app'), importHelp()) +
    sGrp(T('Exporter', 'Export'), sBtn('export-csv', T('Exporter pour Excel / Google Sheets', 'Export for Excel / Google Sheets'), {ic: 'file', h: '#4ade80', sub: T('Fichier CSV avec toutes tes séries', 'CSV file with all your sets'), nochev: true}));
}
function setAi() {
  return sGrp(T('Bilan pour l\'IA', 'AI summary'), sBtn('coach', T('Coach', 'Coach'), {ic: 'bot', sub: T('Pose une question sur tes séances, ton programme ou ton alimentation. La réponse s’affiche ici et tu peux poursuivre la conversation.', 'Ask about your workouts, program or nutrition. The answer appears here and you can keep the conversation going.')}) + sBtn('ai-history', T('Bilan de mes 30 derniers jours', 'Review of my last 30 days'), {ic: 'chart', sub: T('Copie tes 30 derniers jours de séances pour demander une analyse ou des ajustements.', 'Copies your last 30 days of workouts to ask for an analysis or adjustments.')})) +
    sGrp(T('Partager l\'appli', 'Share the app'), sBtn('share-app', T('Envoyer l\'appli à un ami', 'Send the app to a friend'), {ic: 'share', sub: T('Le lien et les instructions. Chacun garde ses propres données.', 'The link and instructions. Everyone keeps their own data.')}));
}
function setData() { try { mdrFresh(); } catch (e) {}
  return sGrp(T('Confidentialité', 'Privacy'), sTog('bugOn', bugAuto(), T('Rapports d\'erreur automatiques', 'Automatic error reports'), T('Seulement le message d\'erreur, l\'écran, la version et le type de téléphone. Jamais tes séances.', 'Only the error message, the screen, the version and the phone type. Never your workouts.')) +
      sTog('useStats', useAgreed(), T('Statistiques d\'usage anonymes', 'Anonymous usage statistics'), T('Une fois par jour : quelles fonctions sont ouvertes (boutique, dé, raid, défis, défi de la semaine), sans ton nom ni ton compte. Ces données aident à améliorer l’appli.', 'Once a day: which features are opened (shop, dice, raid, challenges, weekly challenge), without your name or account. This helps improve the app.')) +
      sLink('privacy.html' + (isEN() ? '#en' : ''), T('Politique de confidentialité', 'Privacy policy'), {blank: true}) + sLink('conditions.html' + (isEN() ? '#en' : ''), T('Conditions d’utilisation', 'Terms of use'), {blank: true}) + sLink('sante.html' + (isEN() ? '#en' : ''), T('Politique sur les données de santé', 'Health data policy'), {blank: true}) + sBtn('hlth-show', T('Avertissement santé', 'Health notice'), {ic: 'heart', sub: T('Runelift n’est pas un service médical', 'Runelift is not a medical service'), nochev: true}) + sBtn('ugc-rules', T('Règles de la communauté', 'Community rules'), {ic: 'users', sub: T('Chat, commentaires, pseudo et partage', 'Chat, comments, username and sharing'), nochev: true})) +
    (mdrAdm() ? sGrp(T('Administration', 'Administration'), sBtn('mod-open', T('Modération', 'Moderation'), {ic: 'shield', sub: T('Signalements, avertissements et joueurs bannis', 'Reports, warnings and banned players')})) : '') +
    sGrp(T('Effacer', 'Erase'), sBtn('reset', T('Tout effacer sur ce téléphone', 'Erase everything on this phone'), {dng: true, sub: T('Séances, routines et mesures. Crée d\'abord une copie si tu veux les garder.', 'Workouts, routines and measurements. Make a copy first if you want to keep them.'), nochev: true}) +
      sBtn('acc-del', T('Supprimer mon compte', 'Delete my account'), {dng: true, sub: T('Ton compte et tes données, ici et en ligne', 'Your account and your data, here and online'), nochev: true}));
}
const SETP = {
  profil: {t: () => T('Profil', 'Profile'), ic: 'user', h: '#60a5fa', b: setProfil, kw: 'nom name infos info sexe sex age taille height objectif goal'},
  seance: {t: () => T('Séance', 'Workout'), ic: 'dumbbell', h: '#4ade80', b: setSeance, v: () => `${U()} · ${fmtRest(+S.settings.rest || 150)}`, kw: 'unite unit lb kg km milles miles repos rest superset precedent previous intensite intensity echec failure rir plateau ecran screen'},
  charges: {t: () => T('Charges et matériel', 'Weights and equipment'), ic: 'scale', h: '#fb923c', b: setCharges, v: () => `+${dec1(incr())} ${U()}`, kw: 'augmentation increment halteres dumbbells barre bar disques plates calculateur calculator'},
  son: {t: () => T('Minuteur et son', 'Timer and sound'), ic: 'vol', h: '#2dd4bf', b: setSon, v: () => S.settings.sound !== false ? T('Bip activé', 'Beep on') : T('Bip coupé', 'Beep off'), kw: 'bip beep son sound volume vibration haptique minuteur timer'},
  hurt: {t: () => T('Douleurs et blessures', 'Pain and injuries'), ic: 'alert', h: '#fb7185', b: setHurt, v: () => { const n = Object.values(hurtMap()).filter(v => +v > 0).length; return n ? T(`${n} zone${n > 1 ? 's' : ''}`, `${n} area${n > 1 ? 's' : ''}`) : T('Aucune', 'None'); }, kw: 'douleur pain blessure injury dos back genou knee epaule shoulder mal hurt physio'},
  notifs: {t: () => T('Notifications et rappels', 'Notifications and reminders'), ic: 'bell', h: '#f87171', b: setNotifs, v: () => S.settings.notif === true || S.settings.remind === true ? T('Activées', 'On') : T('Désactivées', 'Off'), kw: 'notification rappel reminder montre watch invisible amis friends cacher hide'},
  watch: {t: () => T('Montre', 'Watch'), ic: 'watch', h: '#a78bfa', on: () => !!WR(), b: setWatch, v: () => wearSt ? (wearSt.nodes > 0 ? T('Connectée', 'Connected') : T('Non connectée', 'Not connected')) : '', kw: 'galaxy wear os montre watch', noidx: 1},
  phone: {t: () => T('Téléphone Android', 'Android phone'), ic: 'phone', h: '#a78bfa', on: () => !!LV(), b: setPhone, kw: 'ecran verrouille lock screen widget amis friends'},
  health: {t: () => T('Santé Android', 'Android health'), ic: 'heart', h: '#f472b6', on: () => !!HC(), b: () => sBox('', hcBody()), v: () => hcOn() ? T('Activée', 'On') : T('Désactivée', 'Off'), kw: 'health connect samsung health sante pas steps sommeil sleep cardiaque heart', noidx: 1},
  general: {t: () => T('Général', 'General'), ic: 'gear', h: '#94a3b8', b: setGeneral, v: () => GAME() ? T('Mode jeu', 'Game mode') : T('Classique', 'Classic'), kw: 'mode jeu game classique classic langue language francais english semaine week lundi dimanche glisser swipe'},
  look: {t: () => T('Apparence', 'Appearance'), ic: 'palette', h: '#f472b6', b: setLook, v: () => { const t = THEMES.find(([k]) => k === (S.settings.theme || 'oled')); return t ? t[1] : ''; }, kw: 'theme couleur color fond background texte text taille size police font sombre dark clair light colonnes columns tablette tablet pliable deplie fold'},
  aide: {t: () => T('Aide', 'Help'), ic: 'bookopen', h: '#facc15', b: setAide, v: () => `${APP_DISPLAY_VERSION}${newsPending() ? ' <i class="armdot"></i>' : ''}`, kw: 'visites guidees tours tutoriel tutorial nouveautes whats new contact support courriel email bug probleme problem signaler report secouer shake'},
  cloud: {t: () => T('Sauvegarde', 'Backup'), ic: 'cloud', h: '#60a5fa', b: setCloud, v: () => cbOn() || cloudOn() ? T('Automatique', 'Automatic') : gdOn() ? 'Google Drive' : S.settings.lastBackup ? ago(S.settings.lastBackup) : `<span style="color:var(--warm)">${T('Jamais', 'Never')}</span>`, kw: 'sauvegarde backup restaurer restore fichier file google drive'},
  import: {t: () => T('Importer et exporter', 'Import and export'), ic: 'down', h: '#4ade80', b: setImport, kw: 'importer import exporter export hevy strong fitnotes csv excel sheets'},
  ai: {t: () => T('IA et partage', 'AI and sharing'), ic: 'spark', h: '#c6f135', b: setAi, kw: 'ia ai chatgpt claude gemini partager share ami friend'},
  data: {t: () => T('Confidentialité et compte', 'Privacy and account'), ic: 'shield', h: '#94a3b8', b: setData, kw: 'confidentialite privacy effacer erase supprimer delete compte account rapports reports erreur error'}
};
const SET_GRP = () => [[T('Entraînement', 'Training'), ['seance', 'charges', 'hurt', 'son', 'notifs']], [T('Appareils', 'Devices'), ['watch', 'phone', 'health']], [T('Appli', 'App'), ['general', 'look', 'aide']], [T('Données', 'Data'), ['cloud', 'import', 'ai']], [T('Compte', 'Account'), ['data']]];
const setOk = k => SETP[k] && (!SETP[k].on || SETP[k].on());
const setRow = k => { const p = SETP[k]; let v = ''; try { v = p.v ? p.v() : ''; } catch (e) {} return sBtn('setp', p.t(), {x: `data-k="${k}"`, ic: p.ic, h: p.h, val: v}); };
function setIdx() {
  const a = [], dec = document.createElement('textarea');
  for (const k of Object.keys(SETP)) {
    if (!setOk(k)) continue; const p = SETP[k]; a.push({k, t: p.t(), kw: p.kw || ''});
    if (p.noidx) continue;
    let h = ''; try { h = p.b(); } catch (e) {}
    const seen = new Set(); for (const m of h.matchAll(/data-st="([^"]*)"/g)) { dec.innerHTML = m[1]; const t = dec.value; if (t && !seen.has(t)) { seen.add(t); a.push({k, t, st: t}); } }
  }
  return a;
}
function setResHtml(q) {
  const n = norm(q); if (!n) return '';
  const hits = setIdx().filter(x => norm(x.t + ' ' + (x.kw || '')).includes(n)).slice(0, 30);
  return hits.length ? sGrp('', hits.map(x => `<button class="srow sbtn" data-act="setp" data-k="${x.k}" data-hl="${esc(x.st || '')}">${x.st ? '' : sTile(SETP[x.k].ic, SETP[x.k].h)}${sLab(esc(x.t), x.st ? esc(SETP[x.k].t()) : '')}<span class="chev">${CHEV}</span></button>`).join(''))
    : `<p class="snote" style="text-align:center;margin:28px 0">${T('Aucun réglage trouvé', 'No setting found')}</p>`;
}
function setSearch(q) {
  setQ = q; const r = $('#setres'), m = $('#setmain'); if (!r || !m) return;
  r.innerHTML = setResHtml(q); m.hidden = !!norm(q);
}
function vSettings() {
  const nm = (S.settings.name || '').trim(); let em = ''; try { const u = firebase.auth().currentUser; em = u && u.email || ''; } catch (e) {}
  const back = !cbOn() && !cloudOn() && !gdOn() && (!S.settings.lastBackup || Date.now() - new Date(S.settings.lastBackup) > 7 * 864e5);
  return `<button class="sprof" data-act="setp" data-k="profil"><span class="sav">${S.settings.avatar ? `<img src="${S.settings.avatar}" alt="">` : esc((nm[0] || '?').toUpperCase())}</span>${sLab(esc(nm || T('Ton profil', 'Your profile')), em ? esc(em) : T('Nom, renseignements et objectif de la semaine', 'Name, info, weekly goal'))}<span class="chev">${CHEV}</span></button>
    <div class="ssrch">${ic('search', 18)}<input id="setq" type="search" value="${esc(setQ)}" placeholder="${T('Rechercher un réglage', 'Search settings')}" autocomplete="off" enterkeyhint="search"></div>
    <div id="setres">${setResHtml(setQ)}</div>
    <div id="setmain" ${norm(setQ) ? 'hidden' : ''}>
    ${back ? `<button class="sban" data-act="setp" data-k="cloud">${sTile('cloud', '#60a5fa', 20)}${sLab(T('Protège tes séances', 'Protect your workouts'), T('Active la sauvegarde automatique : sur un nouveau téléphone, tout revient.', 'Turn on automatic backup: on a new phone, everything comes back.'))}<span class="chev">${CHEV}</span></button>` : ''}
    ${SET_GRP().map(([h, ks]) => { const k2 = ks.filter(setOk); const pre = ks.includes('data') ? sBtn('ob-edit', T('Mes renseignements', 'My info'), {ic: 'user', h: '#60a5fa', sub: T('Profil physique, objectif, niveau', 'Body profile, goal, level')}) : ''; return k2.length || pre ? sGrp(h, pre + k2.map(setRow).join('')) : ''; }).join('')}
    ${ptOn() ? sGrp(T('Entraîneur', 'Coaching'), sBtn('go', T('Mon entraîneur', 'My coach'), {x: 'data-v="mycoach"', ic: 'user', h: '#4ade80', val: ptC() ? esc(ptC().n) : '', sub: ptC() ? '' : T('Entre le code de ton entraîneur', 'Enter your coach’s code')}) + sBtn('go', T('Mes clients', 'My clients'), {x: 'data-v="clients"', ic: 'users', h: '#38bdf8', sub: ptP() ? '' : T('Pour les entraîneurs', 'For coaches')})) : ''}
    ${sGrp('', sBtn('bug-new', T('Signaler un bug', 'Report a bug'), {ic: 'alert', h: '#f87171'}) + (mdrAdm() ? sBtn('br-list', T('Bugs signalés par les joueurs', 'Bugs reported by players'), {ic: 'alert', h: '#facc15', val: brGet('rl-tkn', 0) || ''}) : ''))}
    ${S.settings.lab ? (() => { const rows = sBtn('ggc-lab', T('Gage devant la caméra', 'Forfeit on camera'), {ic: 'camera', h: '#facc15'}) + sBtn('lab', T('Compagnons', 'Companions'), {ic: 'flask', h: '#facc15'}) + sBtn('lab-cls', T('Classes et coffres', 'Classes and chests'), {ic: 'flask', h: '#facc15'}) + sBtn('ob-demo', T('Aperçu de l\'accueil (nouveau compte)', 'Welcome preview (new account)'), {ic: 'eye', h: '#60a5fa'}) + sBtn('setp', T('Visites guidées', 'Guided tours'), {x: 'data-k="aide"', ic: 'compass', h: '#60a5fa'}) + sBtn('bug-list', T('Rapports de bugs', 'Bug reports'), {ic: 'alert', h: '#f87171'}) + sBtn('go', T('Galerie des boss', 'Boss gallery'), {x: 'data-v="bosslab"', ic: 'skull', h: '#a78bfa'}); return `<details class="slab"><summary class="shd">${ic('chevr', 14)}${T('Mode test', 'Test mode')} (${(rows.match(/class="srow/g) || []).length})</summary><div class="sgrp">${rows}</div></details>`; })() : ''}
    <p class="sfoot" data-act="ver-tap">Runelift ${APP_DISPLAY_VERSION} (${APP_VERSION}) · ${S.history.length} ${T('séances', 'workouts')} · ${S.routines.length} routines<br>Exercise data by <a href="https://repdb.co" target="_blank" rel="noopener" style="color:inherit">RepDB (repdb.co)</a> · base exercises-dataset (MIT)<br>${T('Aliments : Santé Canada, Fichier canadien sur les éléments nutritifs, 2026. Contient de l’information visée par la <a href="https://ouvert.canada.ca/fr/licence-du-gouvernement-ouvert-canada" target="_blank" rel="noopener" style="color:inherit">Licence du gouvernement ouvert – Canada</a>.', 'Foods: Health Canada, Canadian Nutrient File, 2026. Contains information licensed under the <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener" style="color:inherit">Open Government Licence – Canada</a>.')}</p></div>`;
}
function vSetPage() {
  const c = cur(), p = SETP[c.k]; if (!p || !setOk(c.k)) return vSettings();
  if (c.hl) { const h = c.hl; c.hl = ''; setTimeout(() => { const e = [...document.querySelectorAll('#app [data-st]')].find(x => x.dataset.st === h); if (e) { e.scrollIntoView({block: 'center'}); e.classList.add('shl'); } }, 80); }
  return `<div class="spg">${p.b()}</div>`;
}
const setpTitle = () => { const p = SETP[cur().k]; return p ? p.t() : T('Réglages', 'Settings'); };

