/* ----- Programmes prêts à importer ----- */
const PROGRAMS = [
  ['ppl', 'Push / Pull / Legs', '3 routines · 3 ou 6 jours/semaine', '3 routines · 3 or 6 days/week', `ROUTINE: Push
- Développé Couché (Barre) | 3 x 6-10 | ? | R:180
- Développé Incliné (Haltère) | 3 x 8-12 | ? | R:120
- Développé Militaire (Haltère) | 3 x 8-12 | ? | R:120
- Élévation Latérale (Haltère) | 3 x 12-15 | ? | R:60
- Extension Triceps Corde | 3 x 10-15 | ? | R:60
- Extension Triceps au-dessus de la Tête (Poulie) | 2 x 10-15 | ? | R:60
ROUTINE: Pull
- Tractions | 3 x 6-10 | PDC | R:150
- Rowing Penché (Barre) | 3 x 8-10 | ? | R:120
- Rowing Poulie Assis | 3 x 10-12 | ? | R:90
- Face Pull | 3 x 12-15 | ? | R:60
- Curl Barre | 3 x 8-12 | ? | R:60
- Curl Marteau (Haltère) | 2 x 10-15 | ? | R:60
ROUTINE: Legs
- Squat (Barre) | 3 x 6-10 | ? | R:180
- Soulevé de Terre Roumain (Barre) | 3 x 8-10 | ? | R:150
- Presse à Cuisses | 3 x 10-12 | ? | R:120
- Leg Curl Couché (Machine) | 3 x 10-15 | ? | R:90
- Extension des Jambes (Machine) | 2 x 12-15 | ? | R:60
- Mollets Debout (Machine) | 3 x 10-15 | ? | R:60`],
  ['ul', 'Upper / Lower', '4 routines · 4 jours/semaine', '4 routines · 4 days/week', `ROUTINE: Upper 1
- Développé Couché (Barre) | 3 x 6-8 | ? | R:180
- Rowing Penché (Barre) | 3 x 6-10 | ? | R:150
- Développé Militaire (Haltère) | 2 x 8-12 | ? | R:120
- Tirage Vertical (Poulie) | 2 x 8-12 | ? | R:120
- Curl Barre | 2 x 8-12 | ? | R:60
- Extension Triceps Corde | 2 x 10-15 | ? | R:60
ROUTINE: Lower 1
- Squat (Barre) | 3 x 6-8 | ? | R:180
- Soulevé de Terre Roumain (Barre) | 3 x 8-10 | ? | R:150
- Leg Curl Couché (Machine) | 2 x 10-15 | ? | R:90
- Mollets Debout (Machine) | 3 x 10-15 | ? | R:60
- Crunch (Poulie) | 3 x 10-15 | ? | R:60
ROUTINE: Upper 2
- Développé Incliné (Haltère) | 3 x 8-12 | ? | R:120
- Tractions | 3 x 6-10 | PDC | R:150
- Rowing Poulie Assis | 2 x 10-12 | ? | R:90
- Élévation Latérale (Haltère) | 3 x 12-15 | ? | R:60
- Curl Marteau (Haltère) | 2 x 10-15 | ? | R:60
- Extension Triceps au-dessus de la Tête (Poulie) | 2 x 10-15 | ? | R:60
ROUTINE: Lower 2
- Presse à Cuisses | 3 x 10-12 | ? | R:120
- Fentes Bulgares (Haltère) | 3 x 8-12 | ? | R:90
- Extension des Jambes (Machine) | 2 x 12-15 | ? | R:60
- Leg Curl Assis (Machine) | 2 x 10-15 | ? | R:60
- Mollets Assis (Machine) | 3 x 12-15 | ? | R:60`],
  ['phul', 'PHUL (force + hypertrophie)', '4 routines · 4 jours/semaine', '4 routines · 4 days/week', `ROUTINE: Upper Force
- Développé Couché (Barre) | 4 x 3-5 | ? | R:180
- Développé Incliné (Haltère) | 3 x 6-10 | ? | R:150
- Rowing Penché (Barre) | 4 x 3-5 | ? | R:180
- Tirage Vertical (Poulie) | 3 x 6-10 | ? | R:120
- Développé Militaire (Barre) | 3 x 5-8 | ? | R:150
- Curl Barre | 2 x 6-10 | ? | R:90
ROUTINE: Lower Force
- Squat (Barre) | 4 x 3-5 | ? | R:180
- Soulevé de Terre (Barre) | 3 x 3-5 | ? | R:180
- Presse à Cuisses | 3 x 10-15 | ? | R:120
- Leg Curl Couché (Machine) | 3 x 6-10 | ? | R:90
- Mollets Debout (Machine) | 4 x 6-10 | ? | R:60
ROUTINE: Upper Hypertrophie
- Développé Incliné (Barre) | 4 x 8-12 | ? | R:120
- Écarté (Haltère) | 3 x 8-12 | ? | R:90
- Rowing Poulie Assis | 4 x 8-12 | ? | R:90
- Rowing Haltère à un Bras | 3 x 8-12 | ? | R:90
- Élévation Latérale (Haltère) | 4 x 10-15 | ? | R:60
- Curl Incliné Assis (Haltère) | 3 x 8-12 | ? | R:60
- Extension Triceps Corde | 3 x 8-12 | ? | R:60
ROUTINE: Lower Hypertrophie
- Squat Avant (Barre) | 4 x 8-12 | ? | R:150
- Fentes Bulgares (Haltère) | 3 x 8-12 | ? | R:90
- Extension des Jambes (Machine) | 3 x 10-15 | ? | R:60
- Leg Curl Assis (Machine) | 3 x 10-15 | ? | R:60
- Mollets Assis (Machine) | 4 x 8-12 | ? | R:60`],
  ['arnold', 'Arnold split', '3 routines · 6 jours/semaine', '3 routines · 6 days/week', `ROUTINE: Pecs & Dos
- Développé Couché (Barre) | 4 x 6-10 | ? | R:150
- Tractions | 4 x 6-10 | PDC | R:150
- Développé Incliné (Haltère) | 3 x 8-12 | ? | R:120
- Rowing Penché (Barre) | 3 x 8-12 | ? | R:120
- Pull Over (Haltère) | 3 x 10-12 | ? | R:90
- Écarté (Haltère) | 3 x 10-12 | ? | R:90
ROUTINE: Épaules & Bras
- Développé Militaire (Barre) | 4 x 6-10 | ? | R:150
- Élévation Latérale (Haltère) | 4 x 10-15 | ? | R:60
- Oiseau (Haltère) | 3 x 12-15 | ? | R:60
- Curl Barre | 4 x 8-12 | ? | R:90
- Barre au Front (Barre EZ) | 4 x 8-12 | ? | R:90
- Curl Marteau (Haltère) | 3 x 10-12 | ? | R:60
ROUTINE: Jambes
- Squat (Barre) | 4 x 6-10 | ? | R:180
- Soulevé de Terre Roumain (Barre) | 3 x 8-10 | ? | R:150
- Presse à Cuisses | 3 x 10-12 | ? | R:120
- Leg Curl Couché (Machine) | 3 x 10-12 | ? | R:90
- Mollets Debout (Machine) | 4 x 10-15 | ? | R:60
- Crunch (Poulie) | 3 x 12-15 | ? | R:60`],
  ['fb', 'Full body', '3 routines · 3 jours/semaine', '3 routines · 3 days/week', `ROUTINE: Full Body A
- Squat (Barre) | 3 x 6-8 | ? | R:180
- Développé Couché (Barre) | 3 x 6-8 | ? | R:180
- Rowing Penché (Barre) | 3 x 8-10 | ? | R:120
- Élévation Latérale (Haltère) | 2 x 12-15 | ? | R:60
- Curl Barre | 2 x 10-12 | ? | R:60
ROUTINE: Full Body B
- Soulevé de Terre (Barre) | 3 x 4-6 | ? | R:180
- Développé Militaire (Barre) | 3 x 6-8 | ? | R:150
- Tractions | 3 x 6-10 | PDC | R:150
- Fentes Bulgares (Haltère) | 2 x 8-12 | ? | R:90
- Extension Triceps Corde | 2 x 10-15 | ? | R:60
ROUTINE: Full Body C
- Presse à Cuisses | 3 x 10-12 | ? | R:120
- Développé Incliné (Haltère) | 3 x 8-12 | ? | R:120
- Rowing Poulie Assis | 3 x 10-12 | ? | R:90
- Leg Curl Couché (Machine) | 2 x 10-15 | ? | R:60
- Mollets Debout (Machine) | 3 x 10-15 | ? | R:60`],
  ['bro', 'Split classique (bro split)', '5 routines · 5 jours/semaine', '5 routines · 5 days/week', `ROUTINE: Pectoraux
- Développé Couché (Barre) | 4 x 6-10 | ? | R:150
- Développé Incliné (Haltère) | 3 x 8-12 | ? | R:120
- Écarté (Haltère) | 3 x 10-12 | ? | R:90
- Dips | 3 x 8-12 | PDC | R:90
ROUTINE: Dos
- Tractions | 4 x 6-10 | PDC | R:150
- Rowing Penché (Barre) | 3 x 8-10 | ? | R:120
- Tirage Vertical (Poulie) | 3 x 10-12 | ? | R:90
- Rowing Poulie Assis | 3 x 10-12 | ? | R:90
ROUTINE: Épaules
- Développé Militaire (Haltère) | 4 x 8-12 | ? | R:120
- Élévation Latérale (Haltère) | 4 x 12-15 | ? | R:60
- Oiseau (Haltère) | 3 x 12-15 | ? | R:60
- Face Pull | 3 x 12-15 | ? | R:60
ROUTINE: Bras
- Curl Barre | 4 x 8-12 | ? | R:90
- Barre au Front (Barre EZ) | 4 x 8-12 | ? | R:90
- Curl Marteau (Haltère) | 3 x 10-12 | ? | R:60
- Extension Triceps Corde | 3 x 10-15 | ? | R:60
ROUTINE: Jambes
- Squat (Barre) | 4 x 6-10 | ? | R:180
- Presse à Cuisses | 3 x 10-12 | ? | R:120
- Leg Curl Couché (Machine) | 3 x 10-12 | ? | R:90
- Extension des Jambes (Machine) | 3 x 12-15 | ? | R:60
- Mollets Debout (Machine) | 4 x 10-15 | ? | R:60`],
  ['beg2', 'Débutant (2 jours)', '2 routines · 2 jours/semaine', '2 routines · 2 days/week', `ROUTINE: Débutant A
- Presse à Cuisses | 2 x 10-12 | ? | R:120
- Développé Incliné (Haltère) | 2 x 10-12 | ? | R:120
- Tirage Vertical (Poulie) | 2 x 10-12 | ? | R:120
- Leg Curl Assis (Machine) | 2 x 12-15 | ? | R:90
- Élévation Latérale (Haltère) | 2 x 12-15 | ? | R:60
- Curl Marteau (Haltère) | 2 x 12-15 | ? | R:60
ROUTINE: Débutant B
- Extension des Jambes (Machine) | 2 x 12-15 | ? | R:90
- Développé Militaire (Haltère) | 2 x 10-12 | ? | R:120
- Rowing Poulie Assis | 2 x 10-12 | ? | R:120
- Soulevé de Terre Roumain (Barre) | 2 x 10-12 | ? | R:120
- Extension Triceps Corde | 2 x 12-15 | ? | R:60
- Mollets Debout (Machine) | 2 x 12-15 | ? | R:60`],
  ['s5', 'Force 5×5', '2 routines · 3 jours/semaine (A, B, A puis B, A, B)', '2 routines · 3 days/week (A, B, A then B, A, B)', `ROUTINE: Force A
- Squat (Barre) | 5 x 4-6 | ? | R:180
- Développé Couché (Barre) | 5 x 4-6 | ? | R:180
- Rowing Penché (Barre) | 5 x 4-6 | ? | R:180
ROUTINE: Force B
- Squat (Barre) | 5 x 4-6 | ? | R:180
- Développé Militaire (Barre) | 5 x 4-6 | ? | R:180
- Soulevé de Terre (Barre) | 2 x 4-6 | ? | R:240`],
  ['db', 'Haltères seulement', '3 routines · 3 jours/semaine', '3 routines · 3 days/week', `ROUTINE: Haltères A
- Développé Incliné (Haltère) | 3 x 8-12 | ? | R:120
- Rowing Haltère à un Bras | 3 x 8-12 | ? | R:90
- Fentes Bulgares (Haltère) | 3 x 8-12 | ? | R:120
- Élévation Latérale (Haltère) | 3 x 12-15 | ? | R:60
- Curl Marteau (Haltère) | 3 x 10-15 | ? | R:60
ROUTINE: Haltères B
- Développé Militaire (Haltère) | 3 x 8-12 | ? | R:120
- Pull Over (Haltère) | 3 x 10-12 | ? | R:90
- Fentes Bulgares (Haltère) | 3 x 10-15 | ? | R:120
- Écarté (Haltère) | 3 x 10-15 | ? | R:60
- Oiseau (Haltère) | 3 x 12-15 | ? | R:60
ROUTINE: Haltères C
- Rowing Haltère à un Bras | 3 x 10-12 | ? | R:90
- Développé Incliné (Haltère) | 3 x 10-12 | ? | R:120
- Fentes Bulgares (Haltère) | 3 x 8-12 | ? | R:120
- Curl Incliné Assis (Haltère) | 3 x 10-12 | ? | R:60
- Élévation Latérale (Haltère) | 3 x 12-15 | ? | R:60`],
  ['pplul', 'PPL + Upper / Lower', '5 routines · 5 jours/semaine', '5 routines · 5 days/week', `ROUTINE: Push
- Développé Couché (Barre) | 3 x 6-10 | ? | R:180
- Développé Militaire (Haltère) | 3 x 8-12 | ? | R:120
- Dips | 3 x 8-12 | PDC | R:120
- Élévation Latérale (Haltère) | 3 x 12-15 | ? | R:60
- Extension Triceps Corde | 3 x 10-15 | ? | R:60
ROUTINE: Pull
- Tractions | 3 x 6-10 | PDC | R:150
- Rowing Penché (Barre) | 3 x 8-10 | ? | R:120
- Face Pull | 3 x 12-15 | ? | R:60
- Curl Barre | 3 x 8-12 | ? | R:90
- Curl Marteau (Haltère) | 2 x 10-15 | ? | R:60
ROUTINE: Legs
- Squat (Barre) | 3 x 6-10 | ? | R:180
- Soulevé de Terre Roumain (Barre) | 3 x 8-12 | ? | R:150
- Presse à Cuisses | 3 x 10-12 | ? | R:120
- Leg Curl Couché (Machine) | 3 x 10-15 | ? | R:90
- Mollets Debout (Machine) | 4 x 10-15 | ? | R:60
ROUTINE: Upper
- Développé Incliné (Haltère) | 3 x 8-12 | ? | R:120
- Rowing Poulie Assis | 3 x 10-12 | ? | R:90
- Tirage Vertical (Poulie) | 3 x 10-12 | ? | R:90
- Écarté (Haltère) | 2 x 12-15 | ? | R:60
- Oiseau (Haltère) | 3 x 12-15 | ? | R:60
- Barre au Front (Barre EZ) | 3 x 10-12 | ? | R:60
ROUTINE: Lower
- Squat Avant (Barre) | 3 x 8-10 | ? | R:150
- Fentes Bulgares (Haltère) | 3 x 10-12 | ? | R:120
- Extension des Jambes (Machine) | 3 x 12-15 | ? | R:60
- Leg Curl Assis (Machine) | 3 x 12-15 | ? | R:60
- Mollets Assis (Machine) | 4 x 12-15 | ? | R:60
- Crunch (Poulie) | 3 x 12-15 | ? | R:60`],
  ['ulf', 'Upper / Lower / Full body', '3 routines · 3 jours/semaine', '3 routines · 3 days/week', `ROUTINE: Upper
- Développé Couché (Barre) | 3 x 6-10 | ? | R:180
- Rowing Penché (Barre) | 3 x 8-10 | ? | R:120
- Développé Militaire (Haltère) | 3 x 8-12 | ? | R:120
- Tirage Vertical (Poulie) | 3 x 10-12 | ? | R:90
- Curl Barre | 2 x 10-12 | ? | R:60
- Extension Triceps Corde | 2 x 10-15 | ? | R:60
ROUTINE: Lower
- Squat (Barre) | 3 x 6-10 | ? | R:180
- Soulevé de Terre Roumain (Barre) | 3 x 8-12 | ? | R:150
- Presse à Cuisses | 3 x 10-12 | ? | R:120
- Leg Curl Assis (Machine) | 3 x 12-15 | ? | R:60
- Mollets Debout (Machine) | 3 x 10-15 | ? | R:60
ROUTINE: Full Body
- Soulevé de Terre (Barre) | 3 x 4-6 | ? | R:210
- Développé Incliné (Haltère) | 3 x 8-12 | ? | R:120
- Tractions | 3 x 6-10 | PDC | R:150
- Fentes Bulgares (Haltère) | 3 x 10-12 | ? | R:120
- Élévation Latérale (Haltère) | 3 x 12-15 | ? | R:60
- Crunch (Poulie) | 3 x 12-15 | ? | R:60`]];
function openPrograms() {
  modal(`<div class="row between"><h2>📚 ${T('Programmes connus', 'Popular programs')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small">${T("Ajoute un programme dans un nouveau dossier. Les charges sont à remplir à ta première séance (ou envoie le dossier à l'IA pour qu'elle les adapte à tes charges).", 'Adds a program to a new folder. Fill in the weights at your first workout (or send the folder to the AI so it adapts them to your weights).')}</p>
    ${PROGRAMS.map(pr => { const [k, , fr, en] = pr, n = progName(pr), rs = progRs(pr); return `<details class="card"><summary style="cursor:pointer"><b>${esc(n)}</b><br><span class="muted small">${T(fr, en)}</span></summary>
      <div class="small" style="margin:8px 0">${rs.map(r => `<b>${esc(r.name)}</b> : ${r.exercises.map(e => esc(e.name)).join(', ')}`).join('<br>')}</div>
      <button class="btn primary block" data-act="prog-add" data-k="${k}">＋ ${T('Ajouter ce programme', 'Add this program')}</button></details>`; }).join('')}`);
}
var PROG_RT_EN = {"Bras": "Arms", "Dos": "Back", "Jambes": "Legs", "Pectoraux": "Chest", "Épaules": "Shoulders", "Pecs & Dos": "Chest & Back", "Épaules & Bras": "Shoulders & Arms", "Lower Force": "Lower Power", "Upper Force": "Upper Power", "Lower Hypertrophie": "Lower Hypertrophy", "Upper Hypertrophie": "Upper Hypertrophy", "Débutant A": "Beginner A", "Débutant B": "Beginner B", "Force A": "Strength A", "Force B": "Strength B", "Haltères A": "Dumbbells A", "Haltères B": "Dumbbells B", "Haltères C": "Dumbbells C"}, PROG_NAME_EN = {"phul": "PHUL (power + hypertrophy)", "bro": "Classic split (bro split)", "beg2": "Beginner (2 days)", "s5": "Strength 5×5", "db": "Dumbbells only"};
function progName(pr) { return isEN() && PROG_NAME_EN[pr[0]] || pr[1]; }
function progRs(pr) {
  const rs = parseText(pr[4]); if (!isEN()) return rs;
  rs.forEach(r => { r.name = PROG_RT_EN[r.name] || r.name; r.exercises.forEach(e => { const fr = e.name, en = PROG_EN[fr]; if (!en) return; const id = LIBBYNAME[norm(PROG_LINK[fr] || '')] || (S.links || {})[norm(fr)] || libId(fr); e.name = en; if (id) e._lk = id; }); });
  return rs;
}
function progInstall(k) {
  const pr = PROGRAMS.find(x => x[0] === k); if (!pr) return null;
  let f = progName(pr), i = 2; while (folders().includes(f)) f = `${progName(pr)} ${i++}`;
  if (!S.folders.includes(f)) S.folders.push(f); S.links = S.links || {};
  Object.entries(PROG_LINK).forEach(([n, l]) => { const id = LIBBYNAME[norm(l)]; if (id && !(norm(n) in S.links)) { S.links[norm(n)] = id; autoMemo.delete(norm(n)); } });
  const rs = progRs(pr).map(r => { r.exercises.forEach(e => { if (e._lk) { const kk = norm(e.name); if (!(kk in S.links)) { S.links[kk] = e._lk; autoMemo.delete(kk); } delete e._lk; } }); return {id: uid(), name: r.name, folder: f, exercises: r.exercises}; });
  S.routines.push(...rs); return {f, rs};
}
function addProgram(k) {
  const r = progInstall(k); if (!r) return;
  save(); closeAll(); setRoot('train'); render(); toast(T(`📚 Programme ajouté dans « ${r.f} »`, `📚 Program added to “${r.f}”`));
}

