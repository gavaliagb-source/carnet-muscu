/* ----- Pendant la séance : remplacer ou ajouter un exercice ----- */
function replaceExercise(ei, pick) {
  const e = S.active && S.active.exercises[ei]; if (!e) { render(); return; } /* séance terminée ou exercice retiré pendant le choix */
  const old = e.name;
  if (exerciseKey(old) === exerciseKey(pick.name)) { render(); return; }
  e.name = pick.name; e.target.name = pick.name;
  if (pick.lib) S.links[norm(pick.name)] = pick.lib;
  const last = lastFor(pick.name), targetReps = String(e.target.reps || defReps()).split('-').pop();
  let wi = 0;
  e.sets.forEach(s => {
    const ls = !isW(s) && last ? last.sets[Math.min(wi++, last.sets.length - 1)] : null;
    if (s.done) return;
    setLiveWeight(s, ls?.w ?? '');
    s.ph = ls?.r ?? targetReps;
  });
  save(); render(); toast(T('🔄 Exercice remplacé (tu choisiras à la fin si la routine change aussi)', '🔄 Exercise replaced (you\'ll choose at the end whether the routine changes too)'));
}
function addExercise(pick) {
  const a = S.active; if (!a) return; /* séance terminée ou abandonnée pendant le choix */
  if (pick.lib) S.links[norm(pick.name)] = pick.lib;
  a.exercises.push({name: pick.name, note: '', target: {name: pick.name, sets: defSets(), reps: defReps(), weight: '', note: ''}, sets: mkSets(defSets(), lastFor(pick.name), '', defReps())});
  save(); render(); toast(T('Exercice ajouté', 'Exercise added'));
  setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50);
}

