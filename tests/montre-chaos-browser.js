const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
const {Montre} = require('./fausse-montre');

/* Séances faites avec la montre dans les pires conditions, au hasard mais rejouables (graine) : messages perdus, en double, en retard, dans le désordre, appli du téléphone
   fermée puis rouverte, appli de la montre fermée, échauffement ajouté, exercices déplacés, « Annuler » touché au téléphone pendant ce temps.
   À la fin, dès que le contact revient : chaque série cochée à la montre est cochée au téléphone, une seule fois, avec sa charge, et les deux écrans montrent la même chose.
   Usage : node tests/montre-chaos-browser.js http://localhost:8770/ [séances] [graine] [vieille]   (vieille = appli montre d'avant, pour comparer) */
/* MONTRE_KT=<dossier rempli par « bash native/cmdstest.sh <dossier> », branche android> : la vraie logique de la montre (Cmds.kt) au lieu de la copie. */
class MontreKt {
  constructor() { if (!MontreKt.p) { const G = (process.env.GRADLE_HOME || '/opt/gradle') + '/lib', lib = require('node:fs').readdirSync(G).filter(f => /^kotlin-stdlib-2/.test(f)).map(f => G + '/' + f); MontreKt.p = require('node:child_process').spawn('java', ['-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-Dstdin.encoding=UTF-8', '-cp', [process.env.MONTRE_KT, ...lib].join(':'), 'CmdstestKt', 'parle'], {stdio: ['pipe', 'pipe', 'ignore']}); MontreKt.w = []; require('node:readline').createInterface({input: MontreKt.p.stdout}).on('line', l => MontreKt.w.shift()(JSON.parse(l))); } }
  dit(o) { return new Promise(r => { MontreKt.w.push(r); MontreKt.p.stdin.write(JSON.stringify(o) + '\n'); }); }
  recu(j) { return this.dit({f: 'recu', j}); } vue() { return this.dit({f: 'vue'}); } message() { return this.dit({f: 'message'}); } reste() { return this.dit({f: 'reste'}); }
  ordre(a, e, s, o) { return this.dit({f: 'ordre', a, ...(e != null ? {e} : {}), ...(s != null ? {s} : {}), ...(o ? {o} : {})}); }
}
const KT = !!process.env.MONTRE_KT, neuve = async () => { if (!KT) return new Montre(); const w = new MontreKt(); await w.dit({f: 'neuf'}); return w; };
const N = +process.argv[3] || 12, SEED = +process.argv[4] || 1, OLD = process.argv[5] === 'vieille';
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => { errors.push('boîte : ' + d.message()); d.dismiss(); });
  page.on('console', m => { if (m.type() === 'warning' && /^(montre|wear|fin de séance)/.test(m.text())) errors.push(m.text()); });
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(v => { const ok = x => Promise.resolve(x || {}); window.Capacitor = {isNativePlatform: () => true, Plugins: {RLWear: {addListener: (n, f) => { window.wearSend = f; }, status: () => ok({nodes: 1, names: ['Montre']}), setState: () => ok(), open: () => ok(), live: () => ok(), sendImages: () => ok()}}};
    if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, sound: false}, history: [],
      routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 3, reps: '5', weight: 60}, {name: 'Fentes (Haltères)', sets: 3, reps: '8', weight: 10}, {name: 'Développé couché (Barre)', sets: 3, reps: '5', weight: 50}, {name: 'Planche', sets: 2, reps: '30'}, {name: 'Curl biceps (Haltères)', sets: 3, reps: '10', weight: 12}]}]})); }, APP_VERSION);
  const boot = async () => { await page.goto(process.argv[2] || 'http://localhost:8770/'); await page.waitForFunction(() => window.rlBoot && window.wearSend, null, {timeout: 20000}); await page.evaluate(() => closeAll()); };
  await boot();
  const bad = []; let checks = 0;
  for (let g = SEED; g < SEED + N; g++) {
    const R = rng(g * 7919), P = p => R() < p, pick = a => a[Math.floor(R() * a.length)], trace = [], bug0 = errors.length, loss = pick([0, .15, .4, .7]);
    await page.evaluate(() => { closeAll(); S.active = null; undoSnap = null; startWorkout('r1'); saveLocalNow(); });
    const etat = () => page.evaluate(() => JSON.stringify(wearState())); let w = await neuve(), air = [], want = [], num = 0, killed = false, box = [];
    await w.recu(await etat());
    const envoie = m => { if (!m || P(loss)) return; air.push(m); if (P(.15)) air.push(m); };
    const livre = async () => { if (!air.length) return; const m = air.splice(OLD ? 0 : Math.floor(R() * air.length), 1)[0]; if (killed) { box.push(m); return; } await page.evaluate(x => wearSend(x), m); };
    const coche = async () => { const v = await w.vue(), L = []; v.ex.forEach((e, i) => { if (i || v.ex[0].n !== 'Squat (Barre)') if (e.n !== 'Squat (Barre)') { const s = e.s.findIndex(x => x.d !== 1); if (s >= 0) L.push([i, s]); } }); if (!L.length) return;
      const [e, s] = pick(L), x = v.ex[e], half = x.un === 1 && x.s[s].h !== 1, kg = 100 + ++num / 2, o = {w: kg, r: 5}; trace.push(`montre coche ${x.n} #${s}${half ? ' (1er côté)' : ''} ${kg}`);
      if (OLD) { envoie({a: 'done', e, s, ...o}); if (half) x.s[s].h = 1; else { x.s[s].d = 1; want.push([x.n, kg]); } return; }
      await w.ordre('done', e, s, {...o, ...(half ? {hf: 1} : {})}); if (!half) want.push([x.n, kg]); envoie(await w.message()); };
    const rouvre = async () => { killed = false; await boot(); trace.push('téléphone rouvert'); for (const m of box.splice(0)) await page.evaluate(x => wearSend(x), m); };
    const tel = f => killed ? null : page.evaluate(f);
    for (let i = 0; i < 70; i++) {
      const d = R();
      if (d < .22) await coche();
      else if (d < .5) await livre();
      else if (d < .62) { if (!OLD) envoie(await w.message()); }
      else if (d < .74) { if (!killed && !P(loss)) { const j = await etat(); if (OLD) { const v = await w.vue(), n = JSON.parse(j); n.ex.forEach(e => { const o = v.ex.find(y => y.n === e.n); if (o) o.s.forEach((x, k) => { if (x.d && e.s[k]) e.s[k].d = 1; if (x.h && e.s[k]) e.s[k].h = 1; }); }); w.base = n; } else await w.recu(j); } }
      else if (d < .78) { const v = await w.vue(), e = Math.floor(R() * v.ex.length); trace.push('montre ajoute une série ' + v.ex[e].n); if (OLD) envoie({a: 'add-set', e}); else { await w.ordre('add-set', e); envoie(await w.message()); } }
      else if (d < .8) { const v = await w.vue(), e = Math.floor(R() * v.ex.length), s = v.ex[e].s.length - 1; if (s > 0 && v.ex[e].s[s].d !== 1 && !OLD) { trace.push('montre retire ' + v.ex[e].n + ' #' + s); await w.ordre('del-set', e, s); envoie(await w.message()); } }
      else if (d < .84) { trace.push('téléphone : échauffement'); await tel(() => { fakeAct('add-warm', {e: 2}); }); }
      else if (d < .88) { trace.push('téléphone : ordre des exercices'); await tel(() => { const X = S.active.exercises; X.push(X.shift()); save(); render(); }); }
      else if (d < .91) { trace.push('téléphone : coche un squat'); await tel(() => { const X = S.active.exercises, e = X.findIndex(x => x.name === 'Squat (Barre)'), s = X[e].sets.findIndex(x => !x.done); if (s >= 0) fakeAct('done', {e, s}); }); }
      else if (d < .94) { trace.push('téléphone : retire un squat'); await tel(() => { const X = S.active.exercises, e = X.findIndex(x => x.name === 'Squat (Barre)'); fakeAct('sw-del', {e, s: X[e].sets.length - 1}); }); }
      else if (d < .96) { trace.push('téléphone : Annuler'); await tel(() => fakeAct('undo', {})); }
      else if (d < .98) { if (killed) await rouvre(); else { killed = true; trace.push('téléphone fermé'); if (P(.5)) await page.evaluate(() => saveLocalNow()); await page.evaluate(() => { for (let i = 1; i < 99999; i++) clearTimeout(i); saveT = 0; }); } }
      else if (!OLD) { if (KT) await w.dit({f: 'redemarre'}); else w = new Montre(w.garde()); trace.push('montre rouverte'); }
    }
    /* le contact revient */
    if (killed) await rouvre(); while (air.length) await livre();
    if (!OLD) for (let i = 0; i < 2; i++) { const m = await w.message(); if (m) await page.evaluate(x => wearSend(x), m); await w.recu(await etat()); }
    const st = JSON.parse(await etat()), rate = [];
    for (const [n, kg] of want) { checks++; const k = st.ex.filter(e => e.n === n).flatMap(e => e.s).filter(x => +x.w === kg && x.d === 1).length; if (k !== 1) rate.push(`${n} ${kg} kg : ${k} fois`); }
    if (!OLD) { if ((await w.message())) rate.push('ordres jamais confirmés'); if (!require('node:util').isDeepStrictEqual(await w.vue(), st)) rate.push('écrans différents'); }
    /* terminer à la montre, message en double : une seule séance enregistrée, avec toutes les séries */
    const n0 = await page.evaluate(() => { closeAll(); return S.history.length; }); if (!OLD && want.length) { await w.ordre('finish'); const m = await w.message(); await page.evaluate(x => { wearSend(x); wearSend(x); startWorkout('r1'); wearSend(x); }, m);
      const h = await page.evaluate(() => [S.history.length, S.history.at(-1).exercises.flatMap(e => e.sets).length, !!S.active]); const dn = st.ex.flatMap(e => e.s).filter(x => x.d === 1).length; if (h[0] !== n0 + 1 || h[1] < dn || !h[2]) rate.push('fin de séance : ' + JSON.stringify([n0, dn, h])); }
    if (errors.length > bug0) rate.push(...errors.slice(bug0));
    if (rate.length) bad.push(`graine ${g} (pertes ${loss}) : ${rate.join(' ; ')}\n    ${trace.join(' | ')}`);
  }
  if (KT) MontreKt.p.kill(); await browser.close(); console.log(`Montre, pires${''} conditions : ${N} séances, ${checks} séries cochées à la montre, ${bad.length} séances ratées`);
  if (bad.length) { console.log(bad.slice(0, 4).join('\n').slice(0, 6000)); if (!OLD) process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
