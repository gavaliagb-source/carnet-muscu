/* ===================== Bibliothèque d'exercices ===================== */
const MUS_FR = {abs:'Abdos', pectorals:'Pectoraux', biceps:'Biceps', glutes:'Fessiers', delts:'Épaules', triceps:'Triceps', 'upper back':'Haut du dos',
  lats:'Dorsaux', calves:'Mollets', quads:'Quadriceps', forearms:'Avant-bras', 'cardiovascular system':'Cardio', hamstrings:'Ischios', spine:'Lombaires',
  traps:'Trapèzes', adductors:'Adducteurs', 'serratus anterior':'Dentelé', abductors:'Abducteurs', 'levator scapulae':'Cou'};
const EQ_FR = {'body weight':'poids du corps', dumbbell:'haltères', cable:'poulie', barbell:'barre', 'leverage machine':'machine', band:'élastique',
  'smith machine':'Smith', kettlebell:'kettlebell', weighted:'lesté', 'stability ball':'ballon', 'ez barbell':'barre EZ', assisted:'assisté',
  'sled machine':'machine', 'medicine ball':'médecine-ball', rope:'corde', 'suspension trainer':'sangles', sled:'traîneau', roller:'rouleau', 'resistance band':'élastique', 'bosu ball':'bosu',
  'olympic barbell':'barre olympique', 'wheel roller':'roue abdominale', 'trap bar':'barre hexagonale', rings:'anneaux', bicycle:'vélo', 'stationary bike':'vélo stationnaire'}; /* 12.181.0 : anneaux et vélo (exos-plus.js) */
const musN = m => isEN() ? m.replace(/^./, c => c.toUpperCase()) : (MUS_FR[m] || m), eqN = e => e === "stretch" ? T("étirement", "stretch") : isEN() ? e : (EQ_FR[e] || e);
const words = s => norm(s).split(/[^a-z0-9]+/).filter(Boolean);
const LIB = EXOS.map((r, i) => {
  const p = r[2] ? [r[2]] : [], s = r[3] ? r[3].split(',') : [], eq = r[4] || '';
  const nameWords = words(r[1]);
  const extra = [];
  p.forEach(m => { extra.push(...words(m), ...words(MUS_FR[m] || '')); });
  if (eq) extra.push(...words(eq), ...words(EQ_FR[eq] || ''));
  const o = {id: r[0], name: r[1], p, s, eq, media: r[5], nameWords, hay: nameWords.concat(extra), key: norm(r[1])};
  Object.defineProperties(o, {fr: {get: () => (TXT.fr || [])[i] || []}, en: {get: () => (TXT.en || [])[i] || []}});
  return o;
});
const LIBMAP = Object.fromEntries(LIB.map(l => [l.id, l]));
const LIBBYNAME = Object.assign(Object.create(null), Object.fromEntries(LIB.map(l => [l.key, l.id])));

/* Exercices populaires absents de la base */
const EXTRA = [
  ['x_cw', 'Tapis roulant (marche)', 'cardiovascular system', 'calves,quads', 'body weight', 'Walking On Incline Treadmill', 'cardio treadmill tapis roulant marche inclinaison incline walk',
    ['Attache la pince de sécurité et démarre le tapis à basse vitesse.', 'Marche au centre du tapis, le regard devant toi, avec des pas naturels.', 'Ralentis puis arrête le tapis avant de descendre.'],
    ['Clip on the safety key and start the treadmill at a low speed.', 'Walk in the middle of the belt with your eyes ahead and a natural stride.', 'Slow down and stop the belt before stepping off.']],
  ['x_cr', 'Tapis roulant (course)', 'cardiovascular system', 'quads,calves', 'body weight', 'Run (Equipment)', 'cardio treadmill tapis roulant course jogging run',
    ['Attache la pince de sécurité et commence en marchant.', 'Augmente progressivement la vitesse pour courir au centre du tapis. Garde le regard devant toi.', 'Reviens à la marche et arrête le tapis avant de descendre.'],
    ['Clip on the safety key and start by walking.', 'Gradually build up to a run in the middle of the belt. Keep your eyes ahead.', 'Slow to a walk and stop the belt before stepping off.']],
  ['x_cb', 'Vélo stationnaire', 'cardiovascular system', 'quads,calves', 'stationary bike', 'Stationary Bike Walk', 'cardio velo bike spinning stationary bicycle',
    ['Règle la selle pour garder le genou légèrement fléchi quand la pédale est au plus loin.', 'Pose les pieds sur les pédales et pédale régulièrement en gardant les épaules détendues.'],
    ['Adjust the seat so your knee stays slightly bent when the pedal is farthest away.', 'Put your feet on the pedals and pedal smoothly with relaxed shoulders.']],
  ['x_ce', 'Elliptique', 'cardiovascular system', 'quads,glutes', 'elliptical machine', 'Walk Elliptical Cross Trainer', 'cardio elliptique elliptical cross trainer',
    ['Tiens les poignées et pose un pied sur chaque pédale.', 'Commence à pédaler doucement en gardant le torse droit. Si tu tiens les poignées mobiles, laisse tes bras suivre le mouvement.'],
    ['Hold the handles and place one foot on each pedal.', 'Start moving gently with your torso upright. If you hold the moving handles, let your arms follow their motion.']],
  ['x_cs', 'Escaliers (StairMaster)', 'cardiovascular system', 'glutes,quads', 'stepmill machine', 'Walking On Stepmill', 'cardio escaliers stairmaster stepmill marches',
    ['Tiens la rampe pour monter sur la machine et démarre lentement.', 'Monte une marche à la fois, le torse droit et les mains sur la rampe au besoin pour l’équilibre.', 'Arrête les marches avant de descendre.'],
    ['Hold the rail as you step onto the machine and start slowly.', 'Climb one step at a time, stay upright and use the rail for balance as needed.', 'Stop the steps before getting off.']],
  ['x_cj', 'Corde à sauter', 'cardiovascular system', 'calves', 'rope', 'Jump Rope', 'cardio corde a sauter jump rope',
    ['Place la corde derrière tes talons, une poignée dans chaque main et les coudes près du corps.', 'Fais tourner la corde avec les poignets et saute juste assez haut pour la laisser passer. Atterris doucement.'],
    ['Start with the rope behind your heels, a handle in each hand and your elbows close to your sides.', 'Turn the rope with your wrists and jump just high enough to clear it. Land softly.']],
  ['x_co', 'Course extérieure', 'cardiovascular system', 'quads,calves', 'body weight', 'Run', 'cardio course jogging run outdoor dehors',
    ['Commence par marcher sur un parcours dégagé.', 'Passe progressivement à la course avec une foulée naturelle et les épaules détendues. Ralentis à la marche pour terminer.'],
    ['Start with a walk on a clear route.', 'Gradually ease into a run with a natural stride and relaxed shoulders. Slow to a walk to finish.']],
  ['x_cm', 'Marche extérieure', 'cardiovascular system', 'calves', 'body weight', 'Walking On Incline Treadmill', 'cardio marche walk outdoor dehors promenade',
    ['Marche sur un parcours dégagé, le regard devant toi.', 'Garde une foulée naturelle et laisse tes bras accompagner tes pas. Adapte ton allure au terrain.'],
    ['Walk on a clear route with your eyes ahead.', 'Keep a natural stride and let your arms swing with your steps. Adjust your pace to the terrain.']],
  ['x_cv', 'Rameur', 'cardiovascular system', 'lats,quads', 'body weight', 'Push To Run', 'cardio rameur rowing machine ergometre aviron',
    ['Assieds-toi sur le rameur, attache les pieds et tiens la poignée, bras tendus.', 'Pousse avec les jambes, bascule légèrement le torse vers l’arrière, puis tire la poignée vers le bas des côtes.', 'Tends les bras, incline légèrement le torse vers l’avant, puis plie les genoux pour revenir.'],
    ['Sit on the rower, strap in your feet and hold the handle with your arms straight.', 'Push with your legs, lean back slightly, then pull the handle to your lower ribs.', 'Straighten your arms, lean forward slightly, then bend your knees to return.']],
  ['x_ezsk', 'EZ Bar Skull Crusher', 'triceps', '', 'ez barbell', 'Barbell Lying Triceps Extension Skull Crusher', 'barre au front skull crusher',
    ['Allonge-toi sur un banc et tiens la barre EZ au-dessus de toi.', 'Plie les coudes pour abaisser la barre vers le front, puis tends les bras.'],
    ['Lie on a bench and hold the EZ bar above you.', 'Bend your elbows to lower the bar toward your forehead, then straighten your arms.']],
  ['x_ht', 'Barbell Hip Thrust', 'glutes', 'hamstrings,quads', 'barbell', 'Barbell Glute Bridge', 'hip thrust pont fessier fessiers barre',
    ['Appuie le haut du dos sur un banc stable, pose les pieds à plat et centre la barre rembourrée au pli des hanches.', 'Pousse dans les pieds pour monter les hanches, sans cambrer le dos, puis redescends lentement.'],
    ['Rest your upper back against a stable bench, plant your feet and center the padded bar across your hip crease.', 'Push through your feet to lift your hips without arching your back, then lower slowly.']],
  ['x_htd', 'Dumbbell Hip Thrust', 'glutes', 'hamstrings,quads', 'dumbbell', 'Barbell Glute Bridge', 'hip thrust pont fessier fessiers haltere',
    ['Appuie le haut du dos sur un banc stable, les pieds à plat, et tiens un haltère au pli des hanches avec les deux mains.', 'Pousse dans les pieds pour monter les hanches en stabilisant l’haltère, puis redescends lentement.'],
    ['Rest your upper back against a stable bench, plant your feet and hold a dumbbell across your hip crease with both hands.', 'Push through your feet to lift your hips while keeping the dumbbell steady, then lower slowly.']],
  ['x_htm', 'Machine Hip Thrust', 'glutes', 'hamstrings,quads', 'leverage machine', 'Barbell Glute Bridge', 'hip thrust pont fessier fessiers machine',
    ['Installe-toi contre le dossier, les pieds à plat sur la plateforme. Place la ceinture ou le coussin sur le pli des hanches selon le modèle.', 'Pousse dans les pieds pour soulever les hanches sans cambrer le dos. Reviens lentement au point de départ.'],
    ['Set up against the back pad with your feet flat on the platform. Set the belt or pad across your hip crease according to the machine design.', 'Push through your feet to lift your hips without arching your back. Lower slowly to the starting position.']],
  ['x_hts', 'Smith Machine Hip Thrust', 'glutes', 'hamstrings,quads', 'smith machine', 'Barbell Glute Bridge', 'hip thrust pont fessier fessiers smith',
    ['Place un banc stable dans la machine pour que la barre guidée rembourrée arrive au pli des hanches. Règle les butées de sécurité.', 'Appuie le haut du dos sur le banc, pieds à plat. Déverrouille la barre, monte les hanches puis redescends lentement. Raccroche la barre à la fin.'],
    ['Position a stable bench so the padded Smith bar lines up with your hip crease. Set the safety stops.', 'Brace your upper back on the bench and plant your feet. Unrack the bar, lift your hips and lower slowly. Rack the bar when done.']],
  ['x_ht1', 'Single Leg Hip Thrust', 'glutes', 'hamstrings', 'body weight', 'Glute Bridge March', 'hip thrust unilateral une jambe pont fessier fessiers',
    ['Appuie le haut du dos sur un banc stable, pose un pied à plat et soulève l’autre du sol.', 'Pousse dans le pied au sol pour monter les hanches. Garde le bassin de niveau, redescends lentement puis change de jambe à la fin.'],
    ['Rest your upper back against a stable bench, plant one foot and lift the other off the floor.', 'Push through the planted foot to lift your hips. Keep your pelvis level, lower slowly and switch sides when done.']],
  ['x_bss', 'Dumbbell Bulgarian Split Squat', 'quads', 'glutes,hamstrings', 'dumbbell', 'Dumbbell Single Leg Split Squat', 'squat bulgare fentes bulgares bulgarian split',
    ['Dos à un banc, pose le dessus du pied arrière sur le banc, un haltère dans chaque main.', 'Descends en pliant le genou avant jusqu\'à ce que la cuisse soit presque parallèle au sol.', 'Pousse dans le pied avant pour remonter. Fais toutes les reps, puis change de jambe.'],
    ['Stand in front of a bench, rest the top of your back foot on it, a dumbbell in each hand.', 'Lower by bending the front knee until the thigh is nearly parallel to the floor.', 'Push through the front foot to stand back up. Do all reps, then switch legs.']],
  ['x_pend', 'Pendulum Squat', 'quads', 'glutes,adductors', 'sled machine', 'Sled Hack Squat', 'squat pendule pendulum machine',
    ['Place-toi dans la machine, épaules sous les coussins, pieds au milieu de la plateforme.', 'Descends lentement dans une amplitude confortable, le dos contre le dossier.', 'Pousse dans les pieds pour remonter sans verrouiller les genoux.'],
    ['Get into the machine with your shoulders under the pads and feet in the middle of the platform.', 'Lower slowly through a comfortable range with your back against the pad.', 'Push through your feet to come back up without locking your knees.']],
  ['x_belt', 'Belt Squat', 'quads', 'glutes,adductors', 'leverage machine', 'Sled Hack Squat', 'squat ceinture belt machine',
    ['Attache la ceinture à la machine et place-toi debout, pieds à la largeur des épaules.', 'Descends en squat en gardant le torse droit.', 'Remonte en poussant dans les talons.'],
    ['Attach the belt to the machine and stand with feet shoulder-width apart.', 'Squat down while keeping your torso upright.', 'Stand back up by driving through your heels.']],
  ['x_nord', 'Nordic Hamstring Curl', 'hamstrings', '', 'body weight', 'Inverse Leg Curl (Bench Support)', 'nordic curl ischios ischio-jambiers nordique',
    ['À genoux, chevilles bloquées sous un support ou tenues par un partenaire.', 'Penche-toi lentement vers l\'avant en gardant le corps droit des genoux à la tête, en freinant avec les ischios.', 'Rattrape-toi avec les mains et repousse pour revenir en haut.'],
    ['Kneel with your ankles anchored under a support or held by a partner.', 'Slowly lean forward keeping your body straight from knees to head, braking with your hamstrings.', 'Catch yourself with your hands and push back up to the start.']],
  ['x_seal', 'Barbell Seal Row', 'upper back', 'lats,biceps,delts', 'barbell', 'Barbell Incline Row', 'seal row rowing phoque banc poitrine appuyee',
    ['Allonge-toi sur le ventre sur un banc surélevé, la barre sous toi.', 'Tire la barre vers le bas du torse en serrant les omoplates.', 'Redescends lentement, bras tendus.'],
    ['Lie face down on an elevated bench with the bar below you.', 'Pull the bar to your lower chest, squeezing your shoulder blades.', 'Lower slowly to full arm extension.']],
  ['x_csr', 'Chest Supported Dumbbell Row', 'upper back', 'lats,biceps,delts', 'dumbbell', 'Dumbbell Incline Row', 'rowing poitrine appuyee banc incline halteres chest supported',
    ['Allonge-toi sur le ventre sur un banc incliné à 30-45°, un haltère dans chaque main.', 'Tire les haltères vers les hanches en serrant les omoplates.', 'Redescends lentement.'],
    ['Lie face down on a bench inclined at 30-45°, a dumbbell in each hand.', 'Row the dumbbells toward your hips, squeezing your shoulder blades.', 'Lower slowly.']],
  ['x_kbm', 'Machine Glute Kickback', 'glutes', 'hamstrings', 'leverage machine', 'Lever Hip Extension V. 2', 'kickback fessier machine extension hanche',
    ['Place-toi dans la machine, le pied contre le coussin ou la plateforme.', 'Pousse la jambe vers l\'arrière en serrant le fessier, sans cambrer le bas du dos.', 'Reviens lentement. Change de jambe.'],
    ['Set up in the machine with your foot against the pad or platform.', 'Push your leg back by squeezing your glute, without arching your lower back.', 'Return slowly. Switch legs.']],
  ['x_kbc', 'Cable Glute Kickback', 'glutes', 'hamstrings', 'cable', 'Cable Standing Hip Extension', 'kickback fessier poulie cable',
    ['Attache la sangle à la cheville, face à la poulie basse.', 'Pousse la jambe vers l\'arrière en serrant le fessier.', 'Reviens lentement. Change de jambe.'],
    ['Attach the strap to your ankle, facing the low pulley.', 'Kick your leg back by squeezing your glute.', 'Return slowly. Switch legs.']],
  ['x_bay', 'Cable Bayesian Curl', 'biceps', 'forearms', 'cable', 'Cable One Arm Curl', 'curl bayesien bayesian poulie',
    ['Dos à la poulie basse, la poignée dans une main, le bras tiré vers l\'arrière.', 'Fléchis le coude pour monter la poignée sans avancer le coude.', 'Redescends lentement jusqu\'à l\'étirement complet.'],
    ['Stand facing away from the low pulley, handle in one hand, arm pulled back.', 'Curl the handle up without moving your elbow forward.', 'Lower slowly to a full stretch.']],
  ['x_plank', 'Front Plank', 'abs', 'glutes', 'body weight', 'Weighted Front Plank', 'gainage planche plank abdos statique',
    ['Mets-toi en appui sur les avant-bras et la pointe des pieds, coudes sous les épaules.', 'Garde le corps bien droit des épaules aux talons, en serrant les abdos et les fessiers.', 'Tiens la position sans laisser tomber les hanches.'],
    ['Get on your forearms and toes with your elbows under your shoulders.', 'Keep your body in a straight line from shoulders to heels, bracing your abs and glutes.', 'Hold the position without letting your hips sag.']],
  ['x_yr', 'Cable Y Raise', 'delts', 'upper back,traps', 'cable', 'Cable Lateral Raise', 'elevation en y raise poulie epaules',
    ['Face aux poulies basses, câbles croisés, une poignée dans chaque main.', 'Monte les bras en diagonale pour former un Y au-dessus de la tête.', 'Redescends lentement.'],
    ['Face the low pulleys with cables crossed, a handle in each hand.', 'Raise your arms diagonally to form a Y overhead.', 'Lower slowly.']]];
EXTRA.forEach(([id, name, p, s, eq, src, fw, fr, en]) => {
  const sid = LIBBYNAME[norm(src)]; if (!sid) return; const S0 = LIBMAP[sid];
  const nameWords = words(name), extra = [...words(fw)];
  [p, ...s.split(',')].forEach(m => extra.push(...words(m), ...words(MUS_FR[m] || ''))); extra.push(...words(eq), ...words(EQ_FR[eq] || ''));
  const L = {id, name, p: [p], s: s ? s.split(',') : [], eq, media: S0.media, mid: sid, sim: true, fr, en, nameWords, hay: nameWords.concat(extra), key: norm(name)};
  LIB.push(L); LIBMAP[id] = L; LIBBYNAME[L.key] = id;
});
/* 12.170.0 : exercices et étirements illustrés ajoutés (exos-plus.js). plus = pas encore là avant 12.170.0 : jamais proposé pour deviner un nom écrit à la main (autoMatch), l'historique garde donc ses liens. */
const PLUS = typeof EXOS_PLUS !== 'undefined' ? EXOS_PLUS : [];
PLUS.forEach(([id, name, frN, p, s, eq, , kw, al, fl, fr, en]) => {
  if (LIBMAP[id] || LIBBYNAME[norm(name)]) return;
  const S1 = s ? s.split(',') : [], nameWords = words(name), extra = [...words(frN), ...words(kw), ...words(al)];
  [p, ...S1].forEach(m => extra.push(...words(m), ...words(MUS_FR[m] || ''))); extra.push(...words(eq), ...words(EQ_FR[eq] || ''));
  const L = {id, name, p: [p], s: S1, eq, media: null, plus: 1, st: fl & 1 ? 1 : 0, uni: fl & 2 ? 1 : 0, fr, en, nameWords, hay: nameWords.concat(extra), key: norm(name)};
  LIB.push(L); LIBMAP[id] = L; LIBBYNAME[L.key] = id;
});
/* Étirement, pas un exercice de muscu : jamais proposé comme variante ou remplacement */
const isStretch = L => !!L && (!!L.st || /\bstretch|\byoga\b|\bpose\b|\bcircles\b|^sphinx$/i.test(L.name || ''));
/* Exercices perso avec muscle choisi */
function customEntry(c) {
  const id = 'c_' + norm(c.name).replace(/[^a-z0-9]+/g, '-');
  if (!LIBMAP[id]) { const nw = words(c.name); LIBMAP[id] = {id, name: c.name, p: c.p || [], s: c.s || [], eq: c.eq || '', media: null, custom: true, fr: xsLines(c.df), en: xsLines(c.de || c.df), nameWords: nw, hay: nw, key: norm(c.name)}; }
  return id;
}
const REPO = 'hasaneyldrm/exercises-dataset';
/* Illustrations RepDB (licence gratuite avec mention « Exercise data by RepDB (repdb.co) ») : seulement l'image change, jamais le nom ni l'identifiant de l'exercice, donc l'historique et les records restent intacts. */
const RD = {"3293":"archer-pull-ups","3294":"archer-push-ups","0017":"assisted-pull-ups","3297":"back-lever","0970":"band-assisted-pull-ups","0991":"band-pull-through","0025":"bench-press","1316":"bent-arm-barbell-pullover","0027":"barbell-row","0030":"close-grip-bench-press","0031":"barbell-curl","0032":"deadlift","0033":"decline-bench-press-barbell","0038":"drag-curl","0041":"barbell-front-raise","0042":"front-squat","0043":"squat","1461":"squat","1545":"zercher-squat","1409":"barbell-glute-bridge","0044":"good-morning","x_ht":"hip-thrust","0047":"incline-bench-press","1719":"close-grip-incline-bench","0054":"barbell-lunge","0069":"overhead-squat","3017":"pendlay-row","0070":"barbell-preacher-curl","0073":"barbell-pullover","0074":"rack-pull","0076":"barbell-rear-delt-row","0080":"reverse-curl","0118":"reverse-grip-bent-over-row","0085":"romanian-deadlift","0091":"seated-barbell-overhead-press","0095":"shrug","1372":"barbell-calf-raise","0106":"close-grip-barbell-curl","0117":"sumo-deadlift","3305":"thruster","0120":"upright-row","0119":"upright-row","0126":"barbell-wrist-curl","0125":"barbell-wrist-curl","0127":"zercher-squat","3360":"bear-crawl","0129":"bench-dips","1494":"butterfly-stretch","0868":"cable-curl","0162":"cable-front-raise","x_kbc":"cable-kickback","0165":"cable-hammer-curl","0175":"cable-crunch","0178":"cable-lateral-raise","1723":"single-arm-tricep-pushdown","0194":"cable-overhead-tricep-extension","0196":"cable-pull-through","0201":"tricep-pushdown","0861":"seated-cable-row","0218":"wide-grip-seated-cable-row","0225":"cable-reverse-fly","0227":"cable-fly","1269":"cable-fly","0238":"straight-arm-pulldown","0237":"straight-arm-pulldown","0246":"cable-upright-row","0247":"cable-wrist-curl","1377":"standing-calf-stretch","1271":"doorway-chest-stretch","0251":"dips","x_csr":"chest-supported-db-row","1326":"chin-ups","1273":"clap-push-ups","0259":"close-grip-push-ups","0260":"cocoons","0262":"cross-body-crunch","0274":"crunches","0276":"dead-bug","0277":"decline-crunch","0279":"decline-push-up","0283":"diamond-push-ups","0284":"donkey-calf-raise","2137":"arnold-press","0287":"arnold-press","0289":"db-bench-press","0293":"bent-over-db-row","0294":"bicep-curl","x_bss":"bulgarian-split-squat","1731":"close-grip-db-bench-press","0296":"close-grip-db-bench-press","0297":"concentration-curl","0298":"cross-body-hammer-curl","1657":"cross-body-hammer-curl","0300":"dumbbell-deadlift","0301":"decline-bench-press","0302":"decline-db-fly","0308":"db-fly","0310":"dumbbell-front-raise","0309":"dumbbell-front-raise","1760":"db-goblet-squat","0313":"hammer-curl","0312":"hammer-curl","x_htd":"dumbbell-hip-thrust","0314":"incline-db-press","0318":"incline-db-curl","0317":"incline-db-curl","0319":"incline-dumbbell-fly","0320":"incline-hammer-curl","0334":"lateral-raise","0336":"db-lunge","0361":"one-arm-dumbbell-shoulder-press","0360":"one-arm-dumbbell-shoulder-press","1671":"single-arm-hammer-curl","0372":"db-preacher-curl","0374":"spider-curl","0375":"db-pullover","1700":"dumbbell-push-press","0378":"dumbbell-reverse-fly","0380":"dumbbell-reverse-fly","0381":"reverse-lunge","0383":"dumbbell-reverse-fly","0385":"db-reverse-wrist-curl","1459":"dumbbell-romanian-deadlift","0391":"seated-dumbbell-curl","0396":"seated-dumbbell-lateral-raise","0395":"seated-dumbbell-lateral-raise","0405":"seated-db-press","0406":"db-shrug","0407":"dumbbell-side-bend","0410":"bulgarian-split-squat","0413":"db-squat","0417":"dumbbell-calf-raise","0429":"db-reverse-curl","0430":"overhead-tricep-extension","0437":"dumbbell-upright-row","0439":"zottman-curl","0446":"close-grip-ez-bar-curl","0447":"ez-bar-curl","0454":"ez-bar-spider-curl","1628":"ez-bar-spider-curl","2432":"close-grip-ez-bar-bench-press","0459":"flutter-kicks","3296":"front-lever","3299":"planche","0471":"handstand-push-ups","0473":"hanging-pike","0489":"back-extension","1471":"inchworm","3698":"inchworm","0493":"incline-push-ups","0507":"jackknife-sit-up","0514":"jump-squat","0513":"jump-squat","0527":"double-kettlebell-jerk","0528":"double-kettlebell-push-press","0534":"goblet-squat","1298":"one-arm-kettlebell-floor-press","0540":"one-arm-kettlebell-push-press","0541":"one-arm-kettlebell-row","0544":"kettlebell-pistol-squat","0548":"kettlebell-sumo-high-pull","0549":"kettlebell-swing","1346":"bench-lat-stretch","3300":"planche-lean-floor","0570":"bench-leg-pull-in","0573":"machine-back-extension","0575":"machine-bicep-curl","0577":"chest-press-machine","0576":"chest-press-machine","0585":"leg-extension","0586":"leg-curl","0592":"machine-preacher-curl","1614":"machine-preacher-curl","0594":"seated-calf-raise","1452":"machine-seated-crunch","3760":"machine-seated-crunch","1451":"seated-dip-machine","0596":"machine-chest-fly","0599":"seated-leg-curl","0602":"machine-reverse-fly","0869":"machine-shoulder-press","0605":"standing-calf-raise","0606":"t-bar-row","0607":"machine-triceps-extension","0613":"lying-quad-stretch","1403":"neck-side-stretch","x_nord":"nordic-hamstring-curl","0643":"overhead-triceps-stretch","1306":"plyo-push-up","0651":"neutral-grip-pull-ups","0652":"pull-up","0662":"push-up","0659":"wall-push-ups","0658":"wall-push-ups","0669":"cross-body-shoulder-stretch","0872":"reverse-crunches","0673":"reverse-grip-lat-pulldown","0677":"ring-dips","2571":"frog-stretch","0687":"russian-twist","0688":"scapular-pull-ups","1424":"bench-figure-4-glute-stretch","2567":"bench-figure-4-glute-stretch","3667":"side-lying-hip-adduction","x_ht1":"single-leg-hip-thrust","1489":"sissy-squat","0735":"sit-ups","1463":"leg-press","0743":"hack-squat","0748":"smith-machine-bench-press","1359":"smith-machine-bent-over-row","0753":"smith-machine-decline-bench-press","3281":"smith-machine-squat","x_hts":"smith-machine-hip-thrust","1361":"smith-machine-reverse-grip-bent-over-row","0765":"seated-smith-machine-shoulder-press","0766":"smith-machine-shoulder-press","0767":"smith-machine-shrug","0770":"smith-machine-squat","0775":"smith-machine-upright-row","1363":"pilates-spine-stretch-forward","2368":"split-squat","0788":"behind-the-neck-press","0814":"dips","1366":"upward-dog","1460":"walking-lunge","0841":"weighted-pull-up","0856":"svend-press","1429":"wide-grip-pull-ups","1604":"worlds-greatest-stretch","0603":"machine-shoulder-press"};
RD.x_plank = 'plank'; RD.x_ezsk = 'skull-crusher'; Object.assign(RD, {'0739': 'leg-press', '0587': 'machine-shoulder-press', '0601': 'machine-reverse-fly', '0595': 'machine-seated-crunch', '0433': 'db-pullover', '0333': 'dumbbell-kickback', '0354': 'dumbbell-kickback', '0426': 'dumbbell-standing-overhead-press', '0431': 'dumbbell-step-up', '2133': 'farmers-walk', '0327': 'chest-supported-db-row', '1677': 'seated-dumbbell-curl', '0110': 'reverse-curl', '1160': 'burpee', '0028': 'barbell-clean-and-press'}); // variantes : même mouvement qu'une image existante // mêmes exercices qu'une image existante
if (typeof RD_PLUS !== 'undefined') for (const k in RD_PLUS) if (!RD[k]) RD[k] = RD_PLUS[k]; /* 12.170.0 */
PLUS.forEach(r => { if (LIBMAP[r[0]]) RD[r[0]] = r[6]; });
/* 12.161.0 : exercices dont le dessin a les deux positions (rd/pos/<nom>-a|b.webp), pour l'analyse de technique */
const RD_POS = new Set('archer-pull-ups archer-push-ups arnold-press assisted-pull-ups back-extension band-assisted-pull-ups band-pull-through barbell-calf-raise barbell-clean-and-press barbell-curl barbell-front-raise barbell-glute-bridge barbell-lunge barbell-preacher-curl barbell-pullover barbell-rear-delt-row barbell-row barbell-wrist-curl bear-crawl behind-the-neck-press bench-dips bench-leg-pull-in bench-press bent-arm-barbell-pullover bent-over-db-row bicep-curl bulgarian-split-squat burpee cable-crunch cable-curl cable-fly cable-front-raise cable-hammer-curl cable-kickback cable-lateral-raise cable-overhead-tricep-extension cable-pull-through cable-reverse-fly cable-upright-row cable-wrist-curl chest-press-machine chest-supported-db-row chin-ups clap-push-ups close-grip-barbell-curl close-grip-bench-press close-grip-db-bench-press close-grip-ez-bar-bench-press close-grip-ez-bar-curl close-grip-incline-bench close-grip-push-ups cocoons concentration-curl cross-body-crunch cross-body-hammer-curl crunches db-bench-press db-fly db-goblet-squat db-lunge db-preacher-curl db-pullover db-reverse-curl db-reverse-wrist-curl db-shrug db-squat dead-bug deadlift decline-bench-press decline-bench-press-barbell decline-crunch decline-db-fly decline-push-up diamond-push-ups dips donkey-calf-raise double-kettlebell-jerk double-kettlebell-push-press drag-curl dumbbell-calf-raise dumbbell-deadlift dumbbell-front-raise dumbbell-hip-thrust dumbbell-kickback dumbbell-push-press dumbbell-reverse-fly dumbbell-romanian-deadlift dumbbell-side-bend dumbbell-standing-overhead-press dumbbell-step-up dumbbell-upright-row ez-bar-curl ez-bar-spider-curl farmers-walk flutter-kicks front-squat goblet-squat good-morning hack-squat hammer-curl handstand-push-ups hanging-pike hip-thrust inchworm incline-bench-press incline-db-curl incline-db-press incline-dumbbell-fly incline-hammer-curl incline-push-ups jackknife-sit-up jump-squat kettlebell-pistol-squat kettlebell-sumo-high-pull kettlebell-swing lateral-raise leg-curl leg-extension leg-press machine-back-extension machine-bicep-curl machine-chest-fly machine-preacher-curl machine-reverse-fly machine-seated-crunch machine-shoulder-press machine-triceps-extension neutral-grip-pull-ups nordic-hamstring-curl one-arm-dumbbell-shoulder-press one-arm-kettlebell-floor-press one-arm-kettlebell-push-press one-arm-kettlebell-row overhead-squat overhead-tricep-extension pendlay-row pilates-spine-stretch-forward plyo-push-up pull-up push-up rack-pull reverse-crunches reverse-curl reverse-grip-bent-over-row reverse-grip-lat-pulldown reverse-lunge ring-dips romanian-deadlift russian-twist scapular-pull-ups seated-barbell-overhead-press seated-cable-row seated-calf-raise seated-db-press seated-dip-machine seated-dumbbell-curl seated-dumbbell-lateral-raise seated-leg-curl seated-smith-machine-shoulder-press shrug side-lying-hip-adduction single-arm-hammer-curl single-arm-tricep-pushdown single-leg-hip-thrust sissy-squat sit-ups skull-crusher smith-machine-bench-press smith-machine-bent-over-row smith-machine-decline-bench-press smith-machine-hip-thrust smith-machine-reverse-grip-bent-over-row smith-machine-shoulder-press smith-machine-shrug smith-machine-squat smith-machine-upright-row spider-curl split-squat squat standing-calf-raise straight-arm-pulldown sumo-deadlift svend-press t-bar-row thruster tricep-pushdown upright-row walking-lunge wall-push-ups weighted-pull-up wide-grip-pull-ups wide-grip-seated-cable-row worlds-greatest-stretch zercher-squat zottman-curl balance-dome-crunch balance-dome-glute-bridge balance-dome-step-up ball-leg-curl band-shoulder-external-rotation banded-fire-hydrant banded-good-morning banded-hip-thrust banded-push-up banded-standing-curl banded-standing-hip-abduction banded-standing-hip-adduction banded-standing-row banded-sumo-walk banded-terminal-knee-extension barbell-box-squat battle-rope-double-slam behind-the-back-barbell-shrug behind-the-neck-pull-ups bench-pull bent-knee-copenhagen-raises bent-over-ez-bar-row bodyweight-good-morning bodyweight-lateral-raise bodyweight-overhead-press bodyweight-reverse-lunge cable-bent-over-row captains-chair-knee-raise cheat-curl chest-supported-kettlebell-row chest-supported-smith-machine-row close-grip-pull-ups close-stance-leg-press commando-pull-up copenhagen-plank-raises crab-dips db-kickstand-deadlift db-somersault-squat db-step-up-to-balance db-svend-press decline-bench-press-ez-bar double-db-kickstand-deadlift double-kettlebell-bicep-curl double-kettlebell-clean double-kettlebell-clean-and-press double-kettlebell-dead-clean double-kettlebell-dead-split-snatch double-kettlebell-overhead-press double-kettlebell-rear-delt-row double-kettlebell-split-jerk double-kettlebell-swing-snatch downward-dog-knee-tuck downward-dog-to-knee-drive downward-dog-to-low-lunge downward-dog-to-plank downward-dog-to-upward-dog dumbbell-bench-pull dumbbell-clean-and-press dumbbell-curl-and-press dumbbell-face-pull dumbbell-pistol-squat dumbbell-windmill dumbbell-wrist-curl ez-bar-bench-press ez-bar-front-raise ez-bar-romanian-deadlift ez-bar-shrug ez-bar-upright-row ez-bar-wrist-curl floor-ez-bar-press floor-kettlebell-pullover hang-power-clean hang-snatch high-foot-leg-press incline-bench-ez-bar-press jefferson-curl kb-step-up-to-balance kettlebell-bulgarian-split-squat kettlebell-close-grip-floor-press kettlebell-concentration-curl kettlebell-curl kettlebell-floor-press kettlebell-goblet-lunge kettlebell-hammer-curl kettlebell-hip-thrust kettlebell-kickstand-deadlift kettlebell-lunge-press kettlebell-offset-reverse-lunge-and-press kettlebell-overhead-tricep-extension kettlebell-pullover kettlebell-reverse-lunge kettlebell-reverse-wrist-curl kettlebell-rotational-lunge kettlebell-russian-twist kettlebell-shrug kettlebell-single-leg-deadlift kettlebell-skull-crusher kettlebell-squat kettlebell-svend-press kettlebell-swing-clean kettlebell-tibialis-raise kettlebell-wrist-curl kneeling-cable-row lying-leg-raise medicine-ball-side-throw muscle-snatch negative-pull-ups one-arm-dumbbell-preacher-curl one-arm-dumbbell-push-press one-arm-dumbbell-swing one-arm-kettlebell-bicep-curl one-arm-kettlebell-bottoms-up-press one-arm-kettlebell-floor-glute-bridge-press one-arm-kettlebell-front-squat one-arm-kettlebell-shoulder-press one-arm-kettlebell-swing one-arm-kettlebell-tricep-kickback one-arm-landmine-press one-arm-single-leg-dumbbell-romanian-deadlift one-arm-single-leg-kettlebell-romanian-deadlift pause-deadlift pause-pull-up paused-incline-bench-press paused-ohp pilates-kneeling-side-kick pilates-leg-pull-back pilates-leg-pull-front pilates-roll-down pilates-roll-over pilates-saw pilates-side-bend plank-knee-tuck plate-pinch plate-pullover preacher-curl pseudo-planche-push-ups push-jerk reverse-plank-dips reverse-tabletop-hip-pulses ring-face-pull ring-muscle-up ring-push-up ring-row rings-inverted-row scissor-kicks shrimp-squat side-lying-hip-abduction side-plank-leg-lift single-arm-chest-supported-dumbbell-row single-arm-plate-loaded-lateral-raise single-db-svend-press single-leg-box-squat sled-row spiderman-push-up split-jerk spoto-press squat-pulse stability-ball-hip-bridge stability-ball-push-up-hands-on-ball stability-ball-wall-squat standing-forward-fold-to-half-lift standing-side-bend-flow step-up-to-balance strict-curl supine-windshield-wipers thread-the-needle-flow trx-lunge trx-pistol-squat trx-squat weighted-wall-crunch wrist-curl banded-overhead-press barbell-overhead-extension chest-supported-dumbbell-shrug double-kettlebell-row hack-squat-calf-raise heel-touches one-arm-lat-pulldown pilates-spine-twist plyo-lunge seated-dumbbell-tricep-extension side-lying-lateral-raise single-arm-db-row single-arm-dumbbell-bench-press single-arm-dumbbell-overhead-tricep-extension single-leg-glute-bridge smith-machine-good-morning stability-ball-knee-tuck stability-ball-push-up stiff-leg-deadlift wide-grip-bench-press'.split(' '));
const rdOf = L => L && !L.custom && RD[L.id] ? RD[L.id] : '';
const gifUrl = L => rdOf(L) ? `rd/${rdOf(L)}.webp` : '';

/* Traduction français -> mots de recherche anglais (bibliothèque) */
const FR_TOK = {
  haltere:['dumbbell'], barre:['barbell','bar'], poulie:['cable'], machine:['lever','machine','sled'], smith:['smith'],
  assis:['seated'], assise:['seated'], debout:['standing'], couche:['lying','bench'], allonge:['lying'],
  incline:['incline'], decline:['decline'], developpe:['press'], militaire:['military'], epaule:['shoulder','delts'],
  pectoraux:['pectorals','chest'], poitrine:['chest'], pec:['chest'], dos:['back','lats'], dorsaux:['lats'], trapeze:['traps'],
  lombaire:['lower'], rowing:['row'], tirage:['pulldown','row','pull'], vertical:['pulldown'], horizontal:['row'],
  traction:['pullup','pull-up','chin'], souleve:['deadlift'], terre:['deadlift'], roumain:['romanian'], jambe:['leg'],
  cuisse:['quadriceps','leg'], presse:['press'], mollet:['calf'], fente:['lunge','split'], bulgare:['split'],
  elevation:['raise'], laterale:['lateral'], frontale:['front'], oiseau:['reverse','flye'], marteau:['hammer'],
  front:['skullcrusher'], ecarte:['fly','flye'], fessier:['glutes','glute'], hanche:['hip'], gainage:['plank'], planche:['plank'],
  haussement:['shrug'], serre:['close-grip','close'], large:['wide'], prise:['grip'], pupitre:['preacher'], concentre:['concentration'],
  corde:['rope'], nuque:['neck','behind'], epaules:['shoulders'], abdos:['abdominals','crunch'], ischio:['hamstrings'],
  pompe:['pushup','push-up'], releve:['raise'], avant:['front'], arriere:['rear','reverse'], unilateral:['one-arm'], bras:['arm','biceps'],
  tendu:['stiff'],sumo:['sumo'],extension:['extension'], curl:['curl'], squat:['squat'], dips:['dips','dip'], triceps:['triceps'], biceps:['biceps']
};
const STOP = new Set(['de','du','des','la','le','les','a','au','aux','en','et','un','une','l','d','sur','avec']);

/* Alias exacts (clés normalisées) -> nom dans la bibliothèque */
const AL = [
  [['developpe couche','developpe couche barre','bench press','bench press barbell'],'barbell bench press'],
  [['developpe couche halteres','bench press dumbbell'],'dumbbell bench press'],
  [['developpe incline','developpe incline barre','incline bench press','incline bench press barbell'],'barbell incline bench press'],
  [['developpe incline halteres','incline bench press dumbbell'],'dumbbell incline bench press'],
  [['developpe decline','decline bench press'],'barbell decline bench press'],
  [['developpe decline halteres'],'dumbbell decline bench press'],
  [['developpe militaire','overhead press'],'barbell seated overhead press'],
  [['developpe militaire halteres','developpe epaules','developpe epaules halteres','shoulder press dumbbell'],'dumbbell seated shoulder press'],
  [['developpe epaules machine'],'lever shoulder press'],
  [['developpe machine','presse pectoraux','chest press'],'lever chest press'],
  [['developpe arnold','arnold','arnold press'],'dumbbell arnold press'],
  [['ecarte halteres','ecartes halteres','ecartes','ecarte','chest fly dumbbell'],'dumbbell fly'],
  [['ecarte poulie','ecartes poulie','cable crossover'],'cable standing up straight crossovers'],
  [['pec deck','ecarte machine','butterfly'],'lever seated fly'],
  [['pompes','pompe','push up'],'push-up'],
  [['rowing barre','bent over row','bent over row barbell'],'barbell bent over row'],
  [['rowing halteres','rowing haltere'],'dumbbell bent over row'],
  [['rowing poulie assis','rowing poulie','tirage horizontal','seated cable row'],'cable seated row'],
  [['rowing t bar','t bar row'],'lever t bar row'],
  [['tirage vertical','tirage poitrine','lat pulldown','lat pulldown cable'],'cable bar lateral pulldown'],
  [['tirage vertical supination'],'reverse grip machine lat pulldown'],
  [['tractions','traction','pull up','pull ups','pullup'],'pull-up'],
  [['tractions supination','traction supination','chin up'],'chin-up'],
  [['hyperextension','extension lombaire','back extension'],'hyperextension'],
  [['good morning'],'barbell good morning'],
  [['dips','dip','chest dip'],'chest dip'],
  [['dips triceps','triceps dip'],'triceps dip'],
  [['dips banc'],'bench dip (knees bent)'],
  [['curl halteres','curl haltere','curl biceps','bicep curl dumbbell'],'dumbbell biceps curl'],
  [['curl barre','bicep curl barbell'],'barbell curl'],
  [['curl barre ez','ez bar curl'],'ez barbell curl'],
  [['curl marteau','hammer curl','hammer curl dumbbell'],'dumbbell hammer curl'],
  [['curl incline','incline curl dumbbell'],'dumbbell incline curl'],
  [['curl pupitre','preacher curl'],'barbell preacher curl'],
  [['curl poulie'],'cable curl'],
  [['curl concentre','concentration curl'],'dumbbell concentration curl'],
  [['extension triceps poulie','triceps poulie','triceps pushdown','triceps pushdown cable'],'cable pushdown'],
  [['extension triceps corde'],'cable pushdown (with rope attachment)'],
  [['barre au front','skullcrusher','skull crusher'],'barbell lying triceps extension skull crusher'],
  [['extension triceps'],'dumbbell standing triceps extension'],
  [['squat','squat barre','squat barbell'],'barbell full squat'],
  [['squat avant','front squat'],'barbell front squat'],
  [['squat bulgare','fentes bulgares','bulgarian split squat','bulgarian split squat dumbbell'],'dumbbell single leg split squat'],
  [['hack squat'],'sled hack squat'],
  [['squat goblet','goblet squat'],'dumbbell goblet squat'],
  [['squat smith'],'smith full squat'],
  [['presse a cuisses','presse cuisses','presse a jambes','presse','leg press','leg press machine'],'sled 45° leg press (side pov)'],
  [['souleve de terre','deadlift','deadlift barbell'],'barbell deadlift'],
  [['souleve de terre roumain','romanian deadlift','romanian deadlift barbell'],'barbell romanian deadlift'],
  [['souleve de terre jambes tendues'],'dumbbell stiff leg deadlift'],
  [['leg curl','curl jambes','curl ischios','lying leg curl','lying leg curl machine'],'lever lying leg curl'],
  [['leg curl assis','seated leg curl','seated leg curl machine'],'lever seated leg curl'],
  [['leg extension','extension jambes','extension des jambes','extension quadriceps','leg extension machine'],'lever leg extension'],
  [['mollets debout','mollets','standing calf raise','standing calf raise machine'],'lever standing calf raise'],
  [['mollets assis','seated calf raise'],'lever seated calf raise'],
  [['mollets presse'],'sled calf press on leg press'],
  [['hip thrust','pont fessier','hip thrust barbell','hip thrust barre','hip thrust (barre)'],'barbell hip thrust'],
  [['hip thrust machine','hip thrust (machine)'],'machine hip thrust'],
  [['hip thrust haltere','hip thrust (haltere)'],'dumbbell hip thrust'],
  [['squat bulgare','fentes bulgares','bulgarian split squat','fentes bulgares (haltere)'],'dumbbell bulgarian split squat'],
  [['pendulum squat','squat pendule'],'pendulum squat'],
  [['nordic curl','nordic hamstring curl'],'nordic hamstring curl'],
  [['seal row'],'barbell seal row'],
  [['kickback fessier','glute kickback'],'cable glute kickback'],
  [['fentes','fentes halteres','lunge dumbbell'],'dumbbell lunge'],
  [['fentes marchees'],'walking lunge'],
  [['fentes arriere'],'dumbbell rear lunge'],
  [['elevations laterales','elevations laterales halteres','lateral raise','lateral raise dumbbell'],'dumbbell lateral raise'],
  [['elevations laterales poulie'],'cable lateral raise'],
  [['elevations frontales'],'dumbbell front raise'],
  [['oiseau','oiseau halteres','oiseau deltoide arriere','deltoide arriere','reverse fly','reverse fly dumbbell'],'dumbbell rear lateral raise'],
  [['oiseau poulie'],'cable standing cross-over high reverse fly'],
  [['oiseau machine'],'lever seated reverse fly'],
  [['face pull'],'cable rear delt row (with rope)'],
  [['shrug','haussements','haussements epaules','shrug dumbbell'],'dumbbell shrug'],
  [['shrug barre','shrug barbell'],'barbell shrug'],
  [['tirage menton','upright row'],'barbell upright row'],
  [['crunch'],'crunch floor'],[['crunch poulie'],'cable kneeling crunch'],
  [['releve de jambes','releves de jambes','hanging leg raise'],'hanging leg raise'],
  [['oiseau penche','oiseau penche haltere'],'dumbbell rear lateral raise'],
  [['extension triceps au dessus de la tete','extension triceps au dessus de la tete poulie','extension triceps nuque poulie'],'cable overhead triceps extension (rope attachment)'],
  [['curl incline assis','curl incline assis haltere'],'dumbbell incline curl'],
  [['elevation laterale','elevation laterale haltere'],'dumbbell lateral raise'],
  [['developpe couche incline','developpe couche incline barre'],'barbell incline bench press'],
  [['developpe couche incline haltere'],'dumbbell incline bench press'],
  [['rowing assis','rowing assis machine'],'lever seated row'],
  [['split squat bulgare','split squat bulgare haltere'],'dumbbell single leg split squat'],
  [['extension mollets assis','mollets assis machine'],'lever seated calf raise'],
  [['curl araignee','curl araignee haltere'],'dumbbell prone incline curl'],
  [['tractions leste','traction lestee'],'weighted pull-up'],
  [['butterfly pec deck'],'lever seated fly'],
  [['extension jambes machine'],'lever leg extension'],[['leg curl assis machine'],'lever seated leg curl'],[['hack squat machine'],'sled hack squat'],
  [['gainage','planche','plank'],'front plank']
];
AL.push([['developpe couche machine', 'presse pectoraux machine', 'chest press machine'], 'lever chest press']);
const ALIAS = Object.create(null);
AL.forEach(([keys, n]) => { const id = LIBBYNAME[norm(n)]; if (id) keys.forEach(k => ALIAS[k] = id); });
const POP = new Set(Object.values(ALIAS));
const exHidden = id => typeof EXOS_HIDE !== 'undefined' && EXOS_HIDE.has(id), exTop = id => typeof EXOS_TOP !== 'undefined' && EXOS_TOP.has(id);

const PROG_LINK = {'Développé Incliné (Haltère)': 'Dumbbell Incline Bench Press', 'Développé Militaire (Haltère)': 'Dumbbell Seated Shoulder Press',
  'Développé Militaire (Barre)': 'Barbell Standing Wide Military Press', 'Rowing Penché (Barre)': 'Barbell Bent Over Row', 'Pull Over (Haltère)': 'Dumbbell Pullover',
  'Rowing Haltère à un Bras': 'Dumbbell One Arm Bent-Over Row', 'Face Pull': 'Cable Rear Delt Row (With Rope)', 'Presse à Cuisses': 'Sled 45° Leg Press',
  'Oiseau (Haltère)': 'Dumbbell Rear Delt Raise', 'Barre au Front (Barre EZ)': 'EZ Bar Skull Crusher'};
/* Comptes en anglais : mêmes programmes, noms en anglais, reliés aux mêmes animations */
var PROG_EN = {"Barre au Front (Barre EZ)": "Skull Crusher (EZ Bar)", "Crunch (Poulie)": "Cable Crunch", "Curl Barre": "Barbell Curl", "Curl Incliné Assis (Haltère)": "Incline Dumbbell Curl", "Curl Marteau (Haltère)": "Hammer Curl (Dumbbell)", "Développé Couché (Barre)": "Bench Press (Barbell)", "Développé Incliné (Barre)": "Incline Bench Press (Barbell)", "Développé Incliné (Haltère)": "Incline Bench Press (Dumbbell)", "Développé Militaire (Barre)": "Overhead Press (Barbell)", "Développé Militaire (Haltère)": "Shoulder Press (Dumbbell)", "Extension Triceps Corde": "Triceps Rope Pushdown", "Extension Triceps au-dessus de la Tête (Poulie)": "Overhead Triceps Extension (Cable)", "Extension des Jambes (Machine)": "Leg Extension (Machine)", "Fentes Bulgares (Haltère)": "Bulgarian Split Squat (Dumbbell)", "Leg Curl Assis (Machine)": "Seated Leg Curl (Machine)", "Leg Curl Couché (Machine)": "Lying Leg Curl (Machine)", "Mollets Assis (Machine)": "Seated Calf Raise (Machine)", "Mollets Debout (Machine)": "Standing Calf Raise (Machine)", "Oiseau (Haltère)": "Rear Delt Fly (Dumbbell)", "Presse à Cuisses": "Leg Press", "Pull Over (Haltère)": "Pullover (Dumbbell)", "Rowing Haltère à un Bras": "One-Arm Dumbbell Row", "Rowing Penché (Barre)": "Bent Over Row (Barbell)", "Rowing Poulie Assis": "Seated Cable Row", "Soulevé de Terre (Barre)": "Deadlift (Barbell)", "Soulevé de Terre Roumain (Barre)": "Romanian Deadlift (Barbell)", "Squat (Barre)": "Squat (Barbell)", "Squat Avant (Barre)": "Front Squat (Barbell)", "Tirage Vertical (Poulie)": "Lat Pulldown (Cable)", "Tractions": "Pull-Ups", "Écarté (Haltère)": "Chest Fly (Dumbbell)", "Élévation Latérale (Haltère)": "Lateral Raise (Dumbbell)"};
var EXN_EN = {"Barre au front": "Skull Crusher", "Curl barre EZ": "EZ Bar Curl", "Curl haltères": "Dumbbell Curl", "Curl marteau": "Hammer Curl", "Dips": "Dips", "Développé couché": "Bench Press", "Développé incliné haltères": "Incline Dumbbell Press", "Développé militaire": "Overhead Press", "Développé militaire haltères": "Dumbbell Shoulder Press", "Extension triceps poulie": "Triceps Pushdown", "Fentes bulgares": "Bulgarian Split Squat", "Hip thrust": "Hip Thrust", "Leg curl": "Leg Curl", "Leg extension": "Leg Extension", "Mollets assis": "Seated Calf Raise", "Mollets debout": "Standing Calf Raise", "Oiseau (deltoïde arrière)": "Rear Delt Fly", "Presse à cuisses": "Leg Press", "Rowing barre": "Barbell Row", "Rowing poulie assis": "Seated Cable Row", "Soulevé de terre": "Deadlift", "Soulevé de terre roumain": "Romanian Deadlift", "Squat": "Squat", "Tirage vertical": "Lat Pulldown", "Tractions": "Pull-Ups", "Élévations latérales": "Lateral Raise"};

/* Seuls les noms du catalogue et les alias vérifiés partagent l’historique.
   Les rapprochements de recherche et les liens d’illustration restent indépendants. */
const EX_EQUIV = {
  '1371': '0088', '0296': '1731', '0422': '1680', '1628': '0454',
  '0577': '0576', '0656': '0655', '1766': '0697', '1394': '0763',
  '1461': '0043', '1462': '0043', '0739': '1463', '1464': '1463',
  '0410': 'x_bss', '0378': '0380', '2292': '0380', '2612': 'x_cj'
};
const canonicalExId = id => EX_EQUIV[id] || id;
const TOK_C = new Map(); /* 12.248.0 : même idée que NORM_C */
const exToken = name => { const s = String(name); let v = TOK_C.get(s); if (v === undefined) { if (TOK_C.size > 6000) TOK_C.clear(); v = words(s).join(' '); TOK_C.set(s, v); } return v; };
const EX_IDS = new Map(LIB.map(L => [exToken(L.name), canonicalExId(L.id)]));
const EX_LABELS = new Map(), EX_TERMS = new Map();
function addExAlias(id, name) {
  if (!id || !name) return;
  const token = exToken(name);
  if (EX_IDS.has(token) && EX_IDS.get(token) !== id) return;
  EX_IDS.set(token, id);
  if (!EX_TERMS.has(id)) EX_TERMS.set(id, new Set());
  EX_TERMS.get(id).add(norm(name));
}
const EX_SUFFIX = {
  dumbbell: ['haltère', 'haltères', 'dumbbell', 'dumbbells'],
  barbell: ['barre', 'barbell'],
  'ez barbell': ['barre EZ', 'EZ bar'],
  'leverage machine': ['machine'], 'sled machine': ['machine'],
  cable: ['poulie', 'cable']
};
LIB.forEach(L => addExAlias(canonicalExId(L.id), L.name));
AL.forEach(([names, ref]) => {
  const id = canonicalExId(LIBBYNAME[norm(ref)]);
  const suffix = EX_SUFFIX[LIBMAP[id]?.eq] || [];
  names.forEach(n => {
    addExAlias(id, n);
    suffix.forEach(x => addExAlias(id, `${n} (${x})`));
  });
});
function addExNames(id, fr, en) {
  addExAlias(id, fr);
  addExAlias(id, en);
  if (EX_IDS.get(exToken(fr)) === id && EX_IDS.get(exToken(en)) === id) EX_LABELS.set(id, [fr, en]);
}
for (const [fr, en] of Object.entries({...EXN_EN, ...PROG_EN})) {
  const id = canonicalExId(LIBBYNAME[norm(PROG_LINK[fr] || '')] || EX_IDS.get(exToken(fr)));
  if (id) addExNames(id, fr, en);
}
[
  ['0586', 'Leg Curl Couché (Machine)', 'Lying Leg Curl (Machine)'],
  ['0586', 'Curl des jambes allongé (machine)', 'Lying Leg Curl (Machine)'],
  ['0586', 'Leg Curl Allongé (Machine)', 'Lying Leg Curl (Machine)'],
  ['0605', 'Extension Mollets Debout (Machine)', 'Standing Calf Raise (Machine)'],
  ['0594', 'Extension Mollets Assis (Machine)', 'Seated Calf Raise (Machine)'],
  ['x_bss', 'Split Squat Bulgare (Haltère)', 'Bulgarian Split Squat (Dumbbell)'],
  ['x_cw', 'Tapis roulant (marche)', 'Treadmill Walk'],
  ['x_cr', 'Tapis roulant (course)', 'Treadmill Run'],
  ['x_cb', 'Vélo stationnaire', 'Stationary Bike'],
  ['x_ce', 'Elliptique', 'Elliptical'],
  ['x_cs', 'Escaliers (StairMaster)', 'Stair Climber'],
  ['x_cj', 'Corde à sauter', 'Jump Rope'],
  ['x_co', 'Course extérieure', 'Outdoor Run'],
  ['x_cm', 'Marche extérieure', 'Outdoor Walk'],
  ['x_cv', 'Rameur', 'Rowing Machine']
].forEach(([id, fr, en]) => addExNames(id, fr, en));
addExAlias('0586', 'Leg Curl Allongé');
PLUS.forEach(([id, en, fr, , , , , , al]) => { if (!LIBMAP[id]) return; addExNames(id, fr, en); (al || '').split('|').forEach(n => addExAlias(id, n)); });
const EX_SEARCH_WORDS = new Map([...EX_TERMS].map(([id, names]) => [id, [...new Set([...names].flatMap(words))]]));
/* 26 déc. 2026 : identité d'un exercice créé par le joueur. Sa fiche (S.custom) garde c.k, son identifiant, qui ne change jamais, et c.al, ses anciens noms.
   Renommer (xsSave) change seulement c.name : historique, records, notes, photo et réglages suivent, rien n'est réécrit dans les séances. */
const CUS_M = new WeakMap();
function cusOf(name, state = S) {
  const L = state.custom; if (!name || !Array.isArray(L) || !L.length) return null;
  let m = CUS_M.get(L); const k = norm(name);
  if (!m || m.n !== L.length || m.z !== L[L.length - 1]) { m = {n: L.length, z: L[L.length - 1], d: new Map()}; L.forEach(c => { if (c && Array.isArray(c.al)) c.al.forEach(a => { if (!m.d.has(a)) m.d.set(a, c); }); }); L.forEach(c => { if (c && c.name) m.d.set(norm(c.name), c); }); CUS_M.set(L, m); }
  const c = m.d.get(k); if (c && (norm(c.name) === k || (c.al || []).includes(k))) return c;
  return L.find(x => x && x.name && norm(x.name) === k) || null;
}
const cusKey = c => c.k || norm(c.name);
function exerciseId(name, state = S) {
  const id = EX_IDS.get(exToken(name)); if (!id) return null;
  const k = norm(name);
  if (String(state.links?.[k] || '').startsWith('c_') || cusOf(name, state)) return null;
  return id;
}
function exerciseKey(name, state = S) {
  const id = exerciseId(name, state); if (id) return 'lib:' + id;
  const c = cusOf(name, state); return c ? cusKey(c) : norm(name);
}
/* Vue de lecture : une ancienne séance peut contenir deux entrées pour le même exercice. */
function sessionExercises(exercises) {
  const entries = new Map();
  for (const e of exercises) {
    const key = exerciseKey(e.name), previous = entries.get(key);
    entries.set(key, previous ? {...previous, sets: previous.sets.concat(e.sets)} : e);
  }
  return [...entries.values()];
}
function exerciseLabel(name) {
  const labels = EX_LABELS.get(exerciseId(name));
  if (labels) return T(...labels); const c = cusOf(name); return c ? c.name : cdNom(name); /* « Cardio · Natation » se lit « Natation » (src/js/cardio/sports.js) */
}
function exercisePreference(map, name) {
  if (!map) return undefined;
  const id = exerciseId(name);
  const current = map[exerciseKey(name)] ?? map[norm(name)];
  if (current == null && !id) { const c = cusOf(name); if (c) for (const n of [norm(c.name), ...(c.al || [])]) if (map[n] != null) return map[n]; }
  if (current != null || !id) return current;
  for (const term of EX_TERMS.get(id) || []) if (map[term] != null) return map[term];
  /* Anciennes clés avec accents normalisés, ponctuation ou ordre des espaces différent. */
  const key = Object.keys(map).find(k => exerciseId(k) === id);
  return key == null ? undefined : map[key];
}
function exerciseSearchMatches(name, query) {
  if (!query) return true;
  const tokens = words(query);
  const id = exerciseId(name);
  const hay = [exToken(name), ...[...(EX_TERMS.get(id) || [])].map(exToken)];
  return tokens.every(t => hay.some(n => n.includes(t)));
}
function qAlts(q) {
  let ws = norm(q).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  const noStop = ws.filter(w => !STOP.has(w)); if (noStop.length) ws = noStop;
  return ws.map(w => {
    const a = new Set([w]);
    const forms = [w];
    if (w.length > 3) { forms.push(w.replace(/s$/, ''), w.replace(/(es|s|x)$/, '')); }
    forms.forEach(k => { a.add(k); if (Object.hasOwn(FR_TOK, k)) FR_TOK[k].forEach(x => a.add(x)); });
    return [...a];
  });
}
function searchLib(q, o = {}) {
  const limit = o.limit || 40, muscles = o.muscles || null;
  const alts = qAlts(q);
  if (!alts.length && !muscles) return [];
  const nq = norm(q), exact = EX_IDS.get(exToken(q));
  const out = [];
  for (const L of LIB) {
    if (muscles && !L.p.some(m => muscles.includes(m))) continue;
    if (o.old && L.plus) continue;
    if (exHidden(L.id) && L.key !== nq) continue; // 9.196 : doublons et variantes cachés (toujours valides dans l'historique)
    let sc = 0, ok = true;
    const aliases = EX_SEARCH_WORDS.get(canonicalExId(L.id));
    for (const a of L.id === exact ? [] : alts) {
      if (a.some(x => L.nameWords.some(w => w.startsWith(x)))) sc += 2;
      else if (a.some(x => L.hay.some(w => w.startsWith(x)) || aliases?.some(w => w.startsWith(x)))) sc += 1;
      else { ok = false; break; }
    }
    if (!ok) continue;
    sc -= 0.08 * L.nameWords.length;
    if (POP.has(L.id)) sc += 0.6;
    if (exTop(L.id)) sc += 0.5; // 250 exercices courants d'abord
    if (L.key === nq) sc += 3;
    if (L.id === exact) sc += 15;
    out.push([sc, L]);
  }
  out.sort((a, b) => b[0] - a[0]);
  const seen = new Set();
  return out.map(x => x[1]).filter(L => { const id = canonicalExId(L.id); if (seen.has(id)) return false; seen.add(id); return true; }).slice(0, limit);
}
const autoMemo = new Map();
function autoMatch(name) {
  const k1 = norm(name).replace(/[^a-z0-9]+/g, ' ').trim();
  if (ALIAS[k1]) return ALIAS[k1];
  const k0 = norm(name).replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  /* équipement écrit entre parenthèses (style Hevy : « Développé Incliné (Haltère) ») : il doit être respecté */
  const pq = (norm(name).match(/\(([^)]*)\)/) || [])[1] || '';
  const want = /halter|dumbbell/.test(pq) ? ['dumbbell'] : /\bez\b/.test(pq) ? ['ez barbell'] : /smith/.test(pq) ? ['smith machine'] : /barre|barbell/.test(pq) ? ['barbell', 'olympic barbell', 'trap bar'] : /poulie|cable|câble/.test(pq) ? ['cable', 'rope'] : /machine/.test(pq) ? ['leverage machine', 'sled machine', 'smith machine'] : /kettle/.test(pq) ? ['kettlebell'] : /poids du corps|bodyweight|pdc/.test(pq) ? ['body weight'] : /elastique|band/.test(pq) ? ['band', 'resistance band'] : null;
  if (ALIAS[k0] && (!want || !LIBMAP[ALIAS[k0]] || want.includes(LIBMAP[ALIAS[k0]].eq))) return ALIAS[k0];
  if (want) {
    const sfx = {dumbbell: ['halteres', 'haltere'], barbell: ['barre'], cable: ['poulie'], 'leverage machine': ['machine'], 'smith machine': ['smith'], 'ez barbell': ['ez', 'barre ez']}[want[0]] || [];
    for (const x of sfx) { const id = ALIAS[k0 + ' ' + x]; if (id && LIBMAP[id] && want.includes(LIBMAP[id].eq)) return id; }
    const pick = arr => { const ok = arr.filter(L => want.includes(L.eq)); const w0 = ok.filter(L => L.eq === ok.reduce((m, x) => want.indexOf(x.eq) < want.indexOf(m) ? x.eq : m, want[want.length - 1])); return w0.find(L => RD[L.id]) || w0[0]; };
    let c = pick(searchLib(name, {limit: 12, old: 1}));
    const B = ALIAS[k0] && LIBMAP[ALIAS[k0]];
    if (B) { const w = {dumbbell: 'Dumbbell', 'ez barbell': 'EZ Barbell', 'smith machine': 'Smith', barbell: 'Barbell', cable: 'Cable', 'leverage machine': 'Lever', kettlebell: 'Kettlebell', 'body weight': '', band: 'Band'}[want[0]] || '';
      const c2 = pick(searchLib((w + ' ' + B.name.replace(/^(EZ Barbell|Barbell|Dumbbell|Cable|Lever|Smith|Kettlebell|Sled|Band)\s+/i, '')).trim(), {limit: 12, old: 1}));
      if (c2 && (!c || (RD[c2.id] && !RD[c.id]))) c = c2; }
    if (c && B && (B.p || [])[0] && (c.p || [])[0] !== B.p[0]) c = null; // même muscle principal que l'exercice reconnu, sinon on garde le lien de base
    if (c) return c.id; if (ALIAS[k0]) return ALIAS[k0];
  }
  const r = searchLib(name, {limit: 1, old: 1});
  return r.length ? r[0].id : null;
}
/* 12.149.1 : noms courants que la recherche ne trouve pas. Sert seulement à savoir quels muscles travaillent :
   l'identité (historique, records, vidéo) reste celle d'exerciseKey. Le premier motif qui correspond gagne. */
const MUS_MATCH = [
  [/(butterfly|pec ?deck|papillon|ecartes?|fly)\b.*(inverse|reverse|arriere)|(reverse|rear|inverse).*(pec ?deck|butterfly|fly|delt)|deltoide arriere|arriere d.?epaule/, 'Lever Seated Reverse Fly'],
  [/visage|face ?pull/, 'Cable Rear Delt Row (With Rope)'],
  [/rotation externe|external rotation/, 'Cable Standing Shoulder External Rotation'],
  [/elevations? laterale|lateral raise/, 'Dumbbell Lateral Raise'],
  [/elevations? (frontale|avant)|front raise/, 'Dumbbell Front Raise'],
  [/landmine press|developpe landmine|(developpe|presse).*epaule|shoulder press|militaire/, 'Dumbbell Seated Shoulder Press'],
  [/(couche|bench).*(serre|close)|close.?grip bench/, 'Barbell Close-Grip Bench Press'],
  [/(ecarte|crossover|cross over|fly).*(poulie|cable|vis a vis)|(poulie|cable).*(vis a vis|crossover|fly)/, 'Cable Standing Up Straight Crossovers'],
  [/developpe.*incline|incline.*(press|bench)/, 'Barbell Incline Bench Press'],
  [/developpe (couche|assis|poitrine|pectoraux)|chest press|bench press/, 'Lever Chest Press'],
  [/bras tendus|straight ?arm/, 'Cable Straight Arm Pulldown'],
  [/tirage (vertical|poitrine|nuque)|pull ?down/, 'Cable Bar Lateral Pulldown'],
  [/tirage (horizontal|bucheron|assis)|rowing|\brow\b/, 'Cable Seated Row'],
  [/traction|pull.?up|chin.?up/, 'Pull-Up'],
  [/curl.*poignet|wrist curl|flexion.*poignet|farmer|marche du fermier/, 'Barbell Wrist Curl'],
  [/(leg|jambes?|ischio|nordic).*curl|curl.*(jambes?|ischio)/, 'Lever Lying Leg Curl'],
  [/curl.*inverse|reverse curl/, 'Barbell Reverse Curl'],
  [/larry scott|pupitre|preacher/, 'Barbell Preacher Curl'],
  [/\bcurl\b/, 'Dumbbell Biceps Curl'],
  [/triceps|push ?down|barre au front|skull/, 'Cable Pushdown'],
  [/mollet|calf|calves/, 'Lever Standing Calf Raise'],
  [/go[bd]elet|goblet/, 'Dumbbell Goblet Squat'],
  [/souleve.*roumain|romanian|\brdl\b/, 'Barbell Romanian Deadlift'],
  [/souleve de terre|deadlift/, 'Barbell Deadlift'],
  [/hip ?thrust|pont fessier|kickback fessier|glute/, 'Barbell Hip Thrust'],
  [/abduct/, 'Lever Seated Hip Abduction'], [/adduct/, 'Lever Seated Hip Adduction'],
  [/presse (a |des )?(cuisses|jambes)|leg press/, 'Sled 45° Leg Press (Side POV)'],
  [/(leg|jambes?|quadriceps).*extension|extension.*(jambes?|quadriceps)/, 'Lever Leg Extension'],
  [/squat|fentes?\b|lunge/, 'Barbell Full Squat'],
  [/(releve|raise|montee).*(jambe|genou|leg|knee)/, 'Hanging Leg Raise'],
  [/roulette|rouleau|ab ?wheel|roll ?out/, 'Wheel Rollerout'],
  [/crunch|abdos?\b|sit.?up/, 'Crunch Floor'],
  [/shrug|haussement/, 'Dumbbell Shrug']
];
const musMatch = k => { const n = k.replace(/[-’']/g, ' '), r = MUS_MATCH.find(x => x[0].test(n)); return r && LIBBYNAME[norm(r[1])] || null; };
function libId(name) {
  const k = norm(name);
  (S.custom || []).forEach(customEntry); { const c = cusOf(name); if (c) return customEntry(c); }
  if (S.links && k in S.links) { const v = S.links[k]; if (v === 0) return null; if (v && LIBMAP[v]) return v; }
  const known = exerciseId(name); if (known) return known;
  if (!autoMemo.has(k)) autoMemo.set(k, autoMatch(name) || musMatch(k));
  return autoMemo.get(k);
}
const libEntry = name => { const id = libId(name); return id ? LIBMAP[id] : null; };
/* Une suggestion de recherche ne suffit pas à associer des consignes ou une image. */
function exerciseGuideEntry(name) {
  const key = norm(name), linked = S.links?.[key];
  if (linked === 0) return null;
  if (linked && LIBMAP[linked]) return LIBMAP[linked];
  const custom = cusOf(name);
  if (custom) return LIBMAP[customEntry(custom)];
  return LIBMAP[exerciseId(name)] || null;
}

