type: nouveau
fr: Une séance faite avec la montre seule est toujours enregistrée, même s'il reste des séries non cochées.
fr: « Terminer » et « Abandonner » touchés sur la montre marchent sans question sur le téléphone.
fr: Tu as oublié de terminer ta séance ? Sa durée s'arrête à ta dernière série, plus des heures après.
fr: Étirements, minuteur et méditation : la durée enregistrée ne compte plus les pauses ni le temps où l'appli était fermée.
fr: Passer de kilomètres à milles convertit aussi tes distances déjà notées, et les étapes de tes plans cardio restent justes.
fr: Classements : les onglets Saison et Guildes s'ouvrent.
fr: Beaucoup de petites corrections pour que rien ne se perde : séance, « Annuler », sauvegarde, poids mal écrit.
en: A workout done with the watch alone is always saved, even if some sets are not checked.
en: “Finish” and “Discard” on the watch work without a question on the phone.
en: Forgot to finish your workout? Its length now stops at your last set, not hours later.
en: Stretching, timer and meditation: the saved time no longer counts pauses or time with the app closed.
en: Switching between kilometers and miles also converts the distances you already logged, and your cardio plan steps stay correct.
en: Rankings: the Season and Guilds tabs open.
en: Many small fixes so nothing gets lost: workout, “Undo”, backup, mistyped weight.
journal: Relecture complète de ce qui touche aux données. Montre : `sayYes` (messages-fenetres.js) répond aux questions pendant `wearCmd` et `wearImport`. Séance : `finishWorkout` protège `finishWorkout0`, `woEnd`. Durées : `stSec`, `tmSec`, champ `off`. Distances : `scaleStateDist`, `convertDist`, `scaleState` (synchro). `carnetRepare` (reparation.js) au début de `migrate`. « Annuler » garde `S.cb` et `S.gd`. `forgetSession` reprend l'XP attr, back et act. Actions en double retirées d'`evenements.js`, exceptions retirées d'`analyse.js`. Nouveaux tests : carnet-abime, montre, durees-unites, onglets. Outil : `scripts/robot.js`.
