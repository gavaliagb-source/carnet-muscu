#!/usr/bin/env node
/* Attend la fin de la vérification GitHub de main et dit si c'est vraiment en ligne (6 à 8 minutes). Demande l'outil gh. */
const cp = require('child_process'), R = 'gavaliagb-source/carnet-muscu', gh = (...a) => { const r = cp.spawnSync('gh', a, {encoding: 'utf8'}); return r.status ? null : r.stdout.trim(); };
const wait = s => cp.spawnSync('sleep', [String(s)]);
const sha = cp.execSync('git rev-parse origin/main', {encoding: 'utf8'}).trim(); let run = null;
for (let i = 0; i < 70; i++) {
  run = JSON.parse(gh('api', `repos/${R}/actions/workflows/verif.yml/runs?branch=main&per_page=1`, '-q', '.workflow_runs[0]|{id,sha:.head_sha,status,conclusion}') || 'null');
  /* la vérification d'avant ne compte pas : il faut celle de mon envoi, ou d'un envoi plus récent qui le contient */
  if (run && run.sha !== sha) { cp.spawnSync('git', ['fetch', '-q', 'origin', 'main']); if (cp.spawnSync('git', ['merge-base', '--is-ancestor', sha, run.sha]).status) run = null; }
  if (run && run.status === 'completed') break; wait(12);
}
if (!run || run.status !== 'completed') { console.error('Pas encore fini (ou GitHub ne répond pas) : relance dans quelques minutes.'); process.exit(1); }
if (run.sha !== sha) console.log(`La dernière vérification porte sur ${run.sha.slice(0, 7)} (ton dernier état connu : ${sha.slice(0, 7)}) : une autre conversation a envoyé après toi, son contenu inclut le tien.`);
const jobs = JSON.parse(gh('api', `repos/${R}/actions/runs/${run.id}/jobs`, '-q', '[.jobs[]|{n:.name,c:.conclusion,id}]') || '[]'); jobs.forEach(j => console.log((j.c === 'success' ? 'ok     ' : 'ÉCHEC  ') + j.n));
if (run.conclusion !== 'success') {
  jobs.filter(j => j.c === 'failure').forEach(j => { const a = JSON.parse(gh('api', `repos/${R}/check-runs/${j.id}/annotations`) || '[]'); a.filter(x => x.annotation_level === 'failure' && x.title).forEach(x => console.log(`\n${x.title}\n${x.message.slice(0, 1500)}`)); });
  console.log('\nRIEN N\'A ÉTÉ MIS EN LIGNE : les joueurs gardent la version d\'avant.'); process.exit(1);
}
const v = gh('api', `repos/${R}/contents/version.json?ref=${run.sha}`, '-H', 'Accept: application/vnd.github.raw'); console.log('EN LIGNE : ' + v);
