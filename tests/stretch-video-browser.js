const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join, normalize, extname} = require('node:path');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Étirement libre (minuteur sans routine) et import d'une routine depuis une vidéo YouTube via Gemini :
   réglage en un toucher, sons/vibrations à chaque changement, Pause, Passer, tours illimités ;
   prompt copié, réponse collée, aperçu modifiable, lien « vidéo au moment exact » sur chaque exercice, gardé en local.
   Usage : node tests/stretch-video-browser.js http://localhost:8770/
   Sans serveur : RUNELIFT_LOCAL_FILES=1 node tests/stretch-video-browser.js (fichiers lus sur le disque). */
const BASE = process.argv[2] || 'http://localhost:8770/';
const ROOT = join(__dirname, '..');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
const VIDEO = 'https://youtu.be/dQw4w9WgXcQ', WATCH = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const STRETCH = `Voici ta routine :
\`\`\`json
{"titre": "Mobilité du matin", "type": "étirement", "url": "${VIDEO}", "exercices": [
  {"nom": "Chat-vache", "debut": "00:17", "duree_s": 30, "series": 1, "cotes": false},
  {"nom": "Fente basse", "debut": "01:15", "duree_s": 45, "series": 2, "cotes": true},
  {"nom": "Pigeon", "debut": "02:30", "duree_s": 60, "cotes": true},
]}
\`\`\``;
const WORKOUT = `{"title": "Push maison", "type": "musculation", "url": "${VIDEO}", "exercises": [
  {"name": "Pompes", "start": "00:42", "sets": 3, "reps": "8-12", "rest_s": 60},
  {"name": "Gainage", "start": "03:10", "duration_s": 45, "sets": 3}]}`;

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 700}, timezoneId: 'America/Toronto', locale: 'fr-CA', reducedMotion: 'reduce'});
    page.setDefaultTimeout(7000);
    await page.clock.install({time: new Date('2026-12-07T18:00:00Z')});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.route(/^https:\/\//, route => route.abort());
    await page.route(/youtube-nocookie\.com\/embed\//, route => route.fulfill({contentType: 'text/html', body: '<!doctype html><title>video</title>'})); /* 12.123 : vidéo intégrée dans la fiche d'un exercice */
    if (process.env.RUNELIFT_LOCAL_FILES) await page.route(url => url.href.startsWith(BASE), route => {
      const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '') || 'index.html', file = normalize(join(ROOT, rel));
      try { route.fulfill({status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file)}); } catch (e) { route.fulfill({status: 404, body: ''}); }
    });
    await page.addInitScript(version => {
      window.__vib = []; window.__clip = ''; window.__clipIn = '';
      Object.defineProperty(Navigator.prototype, 'vibrate', {configurable: true, value: p => { window.__vib.push(p); return true; }});
      Object.defineProperty(Navigator.prototype, 'clipboard', {configurable: true, get: () => ({writeText: t => { window.__clip = t; return Promise.resolve(); }, readText: () => Promise.resolve(window.__clipIn)})});
      if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({
        settings: {onboarded: true, aiOk: 1, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: version,
          newsDay: '2026-12-07', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test'}
      }));
    }, APP_VERSION);
    await page.goto(BASE);
    await page.evaluate(() => { obClose(); closeAll(); S.routines = []; S.stretches = []; S.stretchLog = []; setRoot('stretch'); render(); });

    /* 1. Étirement libre : réglage en un toucher, sans débordement à 320 px. */
    const free = page.locator('#app #stfree');
    await free.waitFor();
    assert.match(await free.textContent(), /Étirement libre/);
    /* 12.16.3 : carte repliée par défaut (une ligne : titre, résumé, ⚙, ▶), réglages au toucher de ⚙ */
    assert.equal(await free.locator('.chip').count(), 0, 'pilules cachées par défaut');
    assert.equal(await free.locator('[data-act="stf-go"]').count(), 1);
    await free.locator('[data-act="stf-tog"]').click();
    assert.equal(await page.locator('#app #stfree .chip').count(), 15, 'Maintien, Transition, Tours dépliés');
    await page.locator('#app #stfree [data-act="stf-set"][data-f="h"][data-v="45"]').click();
    await page.locator('#app #stfree [data-act="stf-set"][data-f="r"][data-v="5"]').click();
    await page.locator('#app #stfree [data-act="stf-set"][data-f="n"][data-v="3"]').click();
    assert.deepEqual(await page.evaluate(() => ({...S.settings.stFree})), {h: 45, r: 5, n: 3});
    assert.deepEqual(await page.locator('#app #stfree .chip.on').evaluateAll(g => g.map(x => x.textContent.trim())), ['45 s', '5 s', '3']);
    assert.equal((await page.locator('#app #stfree .sh-sub').textContent()).trim(), '45 s · 5 s · 3 tours', 'résumé des réglages');
    const overflow = await page.evaluate(() => [document.documentElement.scrollWidth, ...[...document.querySelectorAll('#stfree .stfrow')].map(r => r.scrollWidth - r.clientWidth)]);
    assert.ok(overflow[0] <= 320 && overflow.slice(1).every(x => x <= 0), `pas de débordement à 320 px : ${overflow}`);

    /* 2. Démarrer (même lecteur que les routines d'étirements), signal à chaque changement, Pause, Suivant, fin et journal de la semaine. */
    await page.locator('#app #stfree [data-act="stf-go"]').click();
    const phase = page.locator('#stpw #stph'), bar = page.locator('#stpw .stbc'), next = page.locator('#stpw .stnextp');
    assert.equal(await page.locator('#tmplayer').count(), 0, 'plus l’ancien minuteur plein écran');
    assert.equal((await phase.textContent()).trim(), 'Prépare-toi');
    assert.equal(await page.evaluate(() => [stp.rt.id, stp.steps.length, stp.dur].join()), 'st_free,3,5', '3 tours, 5 s pour se préparer');
    assert.equal((await bar.textContent()).trim(), 'Tour 1 / 3');
    assert.equal(await bar.locator('.stdots i').count(), 3);
    assert.match(await page.locator('#strest').textContent(), /^\d\d:\d\d$/, 'temps restant MM:SS');
    assert.match(await next.textContent(), /Ensuite : Tiens la position · 00:45/);
    assert.equal(await page.locator('#stpw [data-act="st-help"]').count(), 0);
    assert.equal(await page.locator('#stpw [data-act="st-more"]').count(), 1, '12.185.0 : ••• pour Terminer ou Abandonner');
    await page.clock.runFor(5300);
    assert.equal((await phase.textContent()).trim(), 'Tiens la position');
    assert.match(await next.textContent(), /Ensuite : Transition · 5 s/);
    assert.ok(await page.evaluate(() => window.__vib.length >= 1), 'vibration au changement');
    await page.locator('#stpw [data-act="st-pause"]').click();
    await page.clock.runFor(60000);
    assert.equal(await page.evaluate(() => [stp.i, stp.phase, stp.paused != null].join()), '0,hold,true', 'en pause, le minuteur ne bouge pas');
    await page.locator('#stpw [data-act="st-pause"]').click();
    const vib = await page.evaluate(() => window.__vib.length);
    await page.locator('#stpw .stmb[data-act="st-next"]').click();
    assert.equal((await phase.textContent()).trim(), 'Transition', 'Suivant');
    assert.equal((await bar.textContent()).trim(), 'Tour 2 / 3');
    await page.clock.runFor(5300);
    assert.equal((await phase.textContent()).trim(), 'Tiens la position');
    assert.ok(await page.evaluate(n => window.__vib.length > n, vib), 'nouvelle vibration à la fin de la transition');
    await page.clock.runFor(100000);
    await page.locator('#stpl [data-act="st-done"]').waitFor();
    const log = await page.evaluate(() => S.stretchLog.map(x => [x.rid, x.items[0].sec, x.items[0].sets]));
    assert.deepEqual(log, [['st_free', 45, 3]], 'la séance libre compte dans la semaine');
    await page.locator('#stpl [data-act="st-done"]').click();

    /* 3. Tours illimités : « Tour X » sans total ni points ni temps restant, un tour ajouté à chaque fin de tour ; ••• → Abandonner. */
    await page.evaluate(() => { closeAll(); setRoot('stretch'); render(); });
    if (!await page.locator('#app #stfree .sh-fopts').count()) await page.locator('#app #stfree [data-act="stf-tog"]').click();
    await page.locator('#app #stfree [data-act="stf-set"][data-f="n"][data-v="0"]').click();
    await page.locator('#app #stfree [data-act="stf-go"]').click();
    await page.clock.runFor(5300);
    assert.equal((await bar.textContent()).trim(), 'Tour 1');
    assert.equal(await page.locator('#stpw .stdots, #strest').count(), 0);
    await page.clock.runFor(45000 + 5300);
    assert.equal((await bar.textContent()).trim(), 'Tour 2', 'un tour de plus');
    assert.equal((await phase.textContent()).trim(), 'Tiens la position');
    await page.locator('#stpw [data-act="st-more"]').click();
    await page.locator('.modal [data-act="st-quit"]').click();
    assert.equal(await page.evaluate(() => stp), null);
    assert.equal(await page.evaluate(() => S.stretchLog.length), 1, 'abandon : rien d’enregistré');

    /* 4. Import d'étirements : prompt copié, réponse collée, aperçu modifiable, lien au moment exact. */
    await page.evaluate(() => { setRoot('stretch'); render(); });
    await page.locator('#app .sh-new[data-act="st-newmenu"]').click();
    await page.locator('.modal [data-act="stn-pick"][data-a="vid-import"]').click();
    await page.waitForSelector('#gemdlg #gemdb button');
    assert.equal(await page.locator('[data-act="gem-alt"]').count(), 0, '12.144 : le secours est caché tant que le coach marche');
    await page.evaluate(() => { gemD.fail = 1; gemDlgDraw(); }); /* après un échec, le copier-coller apparaît */
    await page.locator('[data-act="gem-alt"]').click(); /* 12.114 : Gemini en direct d'abord, le copier-coller est le secours */
    await page.locator('#vidimp [data-act="vid-copy"]').click();
    const prompt = await page.evaluate(() => window.__clip);
    for (const k of ['"debut"', '"duree_s"', '"cotes"', 'mm:ss', 'Lien de la vidéo']) assert.ok(prompt.includes(k), k);
    await page.locator('#vidta').fill(STRETCH);
    assert.equal(await page.locator('#vidpv .vidrow').count(), 3);
    assert.equal(await page.locator('#vidpv [data-act="vid-type"].on').getAttribute('data-v'), 'stretch');
    assert.deepEqual(await page.locator('#vidpv .vidt').evaluateAll(g => g.map(x => x.value)), ['00:17', '01:15', '02:30']);
    await page.locator('#vidpv .vidt').nth(1).fill('01:20');
    await page.locator('#vidpv [data-act="vid-rm"][data-i="2"]').click();
    assert.equal(await page.locator('#vidpv .vidrow').count(), 2, 'retirer un exercice');
    await page.locator('#vidpv [data-act="vid-save"]').click();
    const rt = await page.evaluate(() => S.stretches[S.stretches.length - 1]);
    assert.equal(rt.n[0], 'Mobilité du matin');
    assert.deepEqual(rt.items.map(x => [x.n[0], x.sec, x.sets, x.sides, x.yt, x.ts]), [['Chat-vache', 30, 1, false, VIDEO, 17], ['Fente basse', 45, 2, true, VIDEO, 80]]);
    await page.evaluate(id => openStDetail(id), rt.id);
    assert.deepEqual(await page.locator('#stdetail .vidts').evaluateAll(g => g.map(a => a.textContent.trim())), ['00:17', '01:20']);
    /* 12.123 : la ligne ouvre la fiche de l'exercice, la vidéo y joue au bon moment */
    await page.locator('#stdetail [data-act="st-ex"]').nth(1).click(); await page.waitForSelector('#stex iframe');
    assert.match(await page.locator('#stex iframe').getAttribute('src'), /youtube-nocookie\.com\/embed\/[\w-]{11}\?.*start=80/);
    await page.evaluate(() => { closeModal(); });
    await page.evaluate(() => saveLocalNow());
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('carnet-muscu-v1')).stretches.find(x => x.n[0] === 'Mobilité du matin').items.map(x => [x.yt, x.ts]));
    assert.deepEqual(stored, [[VIDEO, 17], [VIDEO, 80]], 'lien et moment gardés en local (et donc dans la sauvegarde cloud, qui envoie S)');
    await page.evaluate(id => { closeAll(); startStretch(id); }, rt.id);
    await page.locator('#stpl [data-act="st-help"]').click();
    assert.equal(await page.locator('.modal a.stvid').getAttribute('href'), `${WATCH}&t=17`, 'lecteur guidé (bouton ?) : la vidéo s’ouvre au moment de l’exercice');
    await page.evaluate(() => closeAll());
    await page.evaluate(() => stopStretch());

    /* 5. Import de musculation depuis l'Assistant IA, bouton Coller, lien dans la routine et pendant la séance. */
    await page.evaluate(w => { window.__clipIn = w; setRoot('train'); render(); }, WORKOUT);
    await page.locator('#app [data-act="tr-new"]').click();
    await page.locator('#trnew [data-act="ai-sub"][data-k="imp"]').click();
    await page.locator('[data-act="vid-import"][data-k="workout"]').click();
    await page.waitForSelector('#gemdlg #gemdb button'); await page.evaluate(() => { gemD.fail = 1; gemDlgDraw(); });
    await page.locator('[data-act="gem-alt"]').click(); /* 12.114 : Gemini en direct d'abord, le copier-coller est le secours */
    await page.locator('#vidimp [data-act="vid-clip"]').click();
    await page.locator('#vidpv .vidrow').first().waitFor();
    assert.equal(await page.locator('#vidpv [data-act="vid-type"].on').getAttribute('data-v'), 'workout');
    await page.locator('#vidpv [data-act="vid-save"]').click();
    const r = await page.evaluate(() => S.routines[S.routines.length - 1]);
    assert.deepEqual(r.exercises.map(e => [e.name, e.sets, e.reps, !!e.timed, e.rest, e.vid, e.vt]), [['Pompes', 3, '8-12', false, 60, VIDEO, 42], ['Gainage', 3, '45', true, undefined, VIDEO, 190]]);
    assert.deepEqual(await page.locator('#app a.vidts').evaluateAll(g => g.map(a => a.getAttribute('href'))), [`${WATCH}&t=42`, `${WATCH}&t=190`], 'page de la routine');
    await page.evaluate(id => startWorkout(id), r.id);
    assert.equal(await page.locator('#app .wvid a.vidts').first().getAttribute('href'), `${WATCH}&t=42`, 'pendant la séance');
    await page.evaluate(() => { S.active = null; save(); setRoot('train'); render(); });

    /* 5b. 12.270.0 : programme de 3 jours = 3 séances (dossier au nom du programme), en cycle si coché */
    const P3 = JSON.stringify({titre: 'Programme Nassim', type: 'musculation', url: VIDEO, seances: [{titre: 'Jour 1 - Pec/Dos', exercices: [{nom: 'Développé incliné', debut: '05:17', series: 4, reps: '6-8'}, {nom: 'Tirage', series: 3, reps: '10'}]}, {titre: 'Jour 2 - Épaules/Bras', exercices: [{nom: 'Développé militaire', series: 4, reps: '8'}]}, {titre: 'Jour 3 - Jambes', exercices: [{nom: 'Squat', series: 4, reps: '6-8'}]}]});
    await page.evaluate(t => { closeAll(); openVidImportOld('workout', t); }, P3);
    await page.locator('#vidpv .vidrow').first().waitFor();
    assert.deepEqual(await page.locator('#vidpv .vidgt').evaluateAll(g => g.map(x => x.value)), ['Jour 1 - Pec/Dos', 'Jour 2 - Épaules/Bras', 'Jour 3 - Jambes']);
    assert.match(await page.locator('#vidpv [data-act="vid-save"]').textContent(), /Créer les 3 séances/);
    await page.locator('#vidpv .vidgt').nth(2).fill('Jour 3 - Jambes et mollets'); await page.locator('#vidpv .vidgt').nth(2).dispatchEvent('input');
    await page.locator('#vidcyc').check(); await page.locator('#vidpv [data-act="vid-save"]').click();
    assert.deepEqual(await page.evaluate(() => { const R = S.routines.filter(r => r.folder === 'Programme Nassim'); return [R.map(r => [r.name, r.exercises.length]), S.cycle.on, S.cycle.order.join() === R.map(r => r.id).join(), S.folders.includes('Programme Nassim')]; }),
      [[['Jour 1 - Pec/Dos', 2], ['Jour 2 - Épaules/Bras', 1], ['Jour 3 - Jambes et mollets', 1]], true, true, true]);
    await page.evaluate(() => { S.cycle.on = false; S.routines = S.routines.filter(r => r.folder !== 'Programme Nassim'); save(); closeAll(); });
    /* 12.272.0 : exercice inconnu de la bibliothèque = image cherchée par son nom anglais (wger imité) */
    await page.evaluate(() => { window.__wgQ = []; wgFind = async q => { __wgQ.push(q); return {u: 'https://wger.de/media/x.png', a: 'wger'}; }; });
    await page.evaluate(t => { closeAll(); openVidImportOld('workout', t); }, JSON.stringify({titre: 'Zzz', type: 'musculation', exercices: [{nom: 'Pressé bizarre zzz', nom_en: 'Zorblax Tilted Press', series: 3, reps: '8'}]}));
    await page.locator('#vidpv [data-act="vid-save"]').click();
    await page.waitForFunction(() => S.exImgUrl && S.exImgUrl[exerciseKey('Pressé bizarre zzz')]);
    assert.ok((await page.evaluate(() => __wgQ)).includes('Zorblax Tilted Press'), 'cherchée par son nom anglais');
    /* et pour les étirements */
    await page.evaluate(t => { closeAll(); openVidImportOld('stretch', t); }, JSON.stringify({titre: 'Yyy', type: 'étirement', exercices: [{nom: 'Étirement bizarre yyy', nom_en: 'Weird Hip Opener', duree_s: 30}]}));
    await page.locator('#vidpv [data-act="vid-save"]').click();
    await page.waitForFunction(() => { const r = (S.stretches || []).find(x => x.n[0] === 'Yyy'); return r && r.items[0].wg; });
    assert.ok((await page.evaluate(() => __wgQ)).includes('Weird Hip Opener'));
    await page.evaluate(() => { S.routines = S.routines.filter(r => r.name !== 'Zzz'); S.stretches = S.stretches.filter(r => r.n[0] !== 'Yyy'); save(); closeAll(); setRoot('stretch'); render(); });

    /* 6. Une réponse de Gemini collée dans « Coller » ouvre l'aperçu vidéo. */
    await page.evaluate(() => { closeAll(); openPaste(''); });
    await page.locator('#pasteTa').fill(STRETCH);
    await page.evaluate(() => applyPaste(''));
    await page.locator('#vidimp #vidpv .vidrow').first().waitFor();
    await page.evaluate(() => closeAll());

    /* 7. Anglais. */
    await page.evaluate(() => { S.settings.lang = 'en'; applyLang(); setRoot('stretch'); render(); });
    if (!await page.locator('#app #stfree .sh-fopts').count()) await page.locator('#app #stfree [data-act="stf-tog"]').click();
    assert.match(await page.locator('#app #stfree').textContent(), /Free stretch.*Hold.*Transition.*Rounds/s);
    await page.locator('#app .sh-new[data-act="st-newmenu"]').click();
    await page.locator('.modal [data-act="stn-pick"][data-a="vid-import"]').click();
    await page.waitForSelector('#gemdlg #gemdb button'); await page.evaluate(() => { gemD.fail = 1; gemDlgDraw(); });
    await page.locator('[data-act="gem-alt"]').click(); /* 12.114 : Gemini en direct d'abord, le copier-coller est le secours */
    assert.match(await page.locator('#vidimp h2').textContent(), /Import from a video/);
    await page.locator('#vidimp [data-act="vid-copy"]').click();
    assert.match(await page.evaluate(() => window.__clip), /"exercises"[\s\S]*Video link: $/);

    assert.deepEqual(errors, []);
    console.log('Étirement libre et import vidéo : OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
