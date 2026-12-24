const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.17 : onglet Méditation. Barre à 5 onglets (défile, centre l'onglet ouvert, rien de coupé), accueil (semaine cliquable,
   durées, cloche, ambiance, rail de respiration), séance libre (anneau, fin automatique, enregistrement), respiration guidée
   (phases, cercle qui change de taille), sortie (enregistrer ou abandonner), portrait et paysage sans débordement, fr et en.
   Usage : node tests/meditation-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, lang = 'fr') {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.route(/\.mp3$/, route => route.fulfill({status: 404, body: ''}));
  await page.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang, unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}}})), [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof vMed === 'function');
  await page.evaluate(() => { obClose(); closeAll(); setRoot('train'); render(); });
  return {ctx, page, errors};
}
const overflow = page => page.evaluate(() => { const root = document.querySelector('#medplayer'); return [...root.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1); }).map(e => String(e.className.baseVal ?? e.className)).slice(0, 4); });

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      /* Barre à 5 onglets : aucun libellé coupé, l'onglet ouvert est entièrement visible */
      const bar = async () => page.evaluate(() => { const sg = document.querySelector('.trseg'), r = sg.getBoundingClientRect(), on = sg.querySelector('button.on').getBoundingClientRect();
        return {n: sg.querySelectorAll('button').length, cut: [...sg.querySelectorAll('button')].filter(b => b.scrollWidth > b.clientWidth + 1).length, vis: on.left >= r.left - 1 && on.right <= r.right + 1, page: document.documentElement.scrollWidth <= innerWidth}; });
      let b = await bar();
      assert.equal(b.n, 4, '12.101.0 : 4 onglets (Jour, Muscu, Cardio, Récup)'); assert.equal(b.cut, 0, 'aucun libellé coupé'); assert.ok(b.vis && b.page);
      await page.click('.trseg button[data-v="stretch"]'); /* Récup s'ouvre sur Étirements, puis le petit choix mène à Méditation */
      await page.click('.trsub button[data-v="med"]');
      await page.waitForSelector('.medhome');
      assert.equal(await page.locator('.trseg button.on').textContent(), 'Récup');
      await page.waitForTimeout(500);
      b = await bar(); assert.ok(b.vis, `onglet Méditation visible à ${w}px`); assert.ok(b.page);
      assert.equal(await page.evaluate(() => lastTab()), 'med', 'onglet retenu');
      /* Accueil */
      const home = await page.evaluate(() => ({week: !!document.querySelector('.sh-week[data-k="med"] .ah-chev'), durs: [...document.querySelectorAll('.md-durs .chip')].map(c => c.textContent.trim()), br: [...document.querySelectorAll('.md-br[data-act="med-br"] b')].map(x => x.textContent), on: document.querySelector('.md-durs .chip.on').textContent.trim(),
        peek: (() => { const c = document.querySelectorAll('.md-br[data-act="med-br"]'), r = c[0].closest('.md-rail').getBoundingClientRect(); /* 12.239.0 : le premier rail est celui des méditations guidées */ return c[1].getBoundingClientRect().right > r.right || c[2].getBoundingClientRect().left < r.right; })(),
        clip: [...document.querySelectorAll('.md-opt span, .md-durs .chip')].filter(e => e.getBoundingClientRect().right > innerWidth).length}));
      assert.ok(home.week, 'carte semaine cliquable avec chevron');
      assert.deepEqual(home.durs, ['5 min', '10 min', '15 min', '20 min', '30 min', '∞']);
      assert.deepEqual(home.br, ['Cohérence cardiaque', 'Respiration carrée', 'Détente 4-7-8']);
      assert.equal(home.on, '15 min'); assert.ok(home.peek, 'la carte suivante dépasse'); assert.equal(home.clip, 0);
      /* Réglages gardés sur l'appareil */
      await page.click('.md-durs .chip[data-v="5"]');
      await page.click('[data-act="med-bell"]');
      assert.match(await page.textContent('[data-act="med-bell"]'), /Toutes les 5 min/);
      await page.click('[data-act="med-snd"]');
      await page.click('[data-act="med-sndpick"][data-v="a3"]');
      assert.match(await page.textContent('[data-act="med-snd"]'), /Lumière douce/);
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('rl-med'))), {dur: 5, bell: '5', snd: 'a3', vib: true, voice: true, vv: 80, av: 50});
      /* Séance libre : anneau, ambiance, fin automatique et enregistrement */
      await page.click('[data-act="med-go"]');
      await page.waitForSelector('#medplayer .medrun .string2');
      /* 12.18.2 : 10 s pour s'installer, le cercle compte à rebours ; le toucher lance tout de suite */
      assert.deepEqual(await page.evaluate(() => [document.querySelector('.md-num em').textContent, +document.getElementById('mdbig').textContent, !!document.querySelector('.md-hint'), medEl()]), ['Prépare-toi', 10, true, 0]);
      await page.click('#medplayer [data-act="med-now"]');
      assert.equal(await page.textContent('.md-num em'), 'Respire calmement');
      assert.equal(await page.$('.md-hint'), null);
      assert.ok(await page.evaluate(() => document.body.querySelector('#medplayer').getBoundingClientRect().height >= innerHeight - 1));
      assert.match(await page.textContent('#mdrem'), /Reste 0[45]:/);
      assert.equal((await page.textContent('[data-act="med-aud"]')).trim(), 'Ambiance', 'bouton Son avec l’étiquette courte');
      assert.deepEqual(await overflow(page), []);
      await page.click('[data-act="med-pause"]');
      assert.match(await page.textContent('.md-num em'), /En pause/);
      const t1 = await page.textContent('#mdbig'); await page.waitForTimeout(1300);
      assert.equal(await page.textContent('#mdbig'), t1, 'le temps ne bouge pas en pause');
      await page.click('[data-act="med-pause"]');
      await page.evaluate(() => { medp.acc = medp.dur - 400; medp.run = Date.now(); });
      await page.waitForSelector('#medplayer .stfinw');
      const log = await page.evaluate(() => S.medLog);
      assert.equal(log.length, 1); assert.equal(log[0].kind, 'free'); assert.ok(log[0].sec >= 299 && log[0].sec <= 301);
      await page.click('#medplayer [data-act="close"]');
      assert.equal(await page.$('#medplayer'), null);
      assert.match(await page.textContent('.sh-week[data-k="med"] .sh-sub'), /1 séance · 5 min/);
      /* Respiration guidée : phases et cercle */
      await page.click('.md-br[data-k="478"]');
      await page.waitForSelector('#mdorb');
      assert.deepEqual(await page.evaluate(() => [document.getElementById('mdph').textContent, document.getElementById('mdcnt').textContent]), ['Prépare-toi', '10']);
      await page.click('#medplayer [data-act="med-now"]');
      await page.evaluate(() => { medp.acc = 2000; medp.run = Date.now(); });
      await page.waitForTimeout(250);
      const a = await page.evaluate(() => ({ph: document.getElementById('mdph').textContent, sc: +getComputedStyle(document.getElementById('mdorb')).transform.split('(')[1].split(',')[0], rem: document.getElementById('mdrem').textContent}));
      assert.equal(a.ph, 'Inspire'); assert.ok(a.sc > .7 && a.sc < .85, 'le cercle gonfle'); assert.match(a.rem, /Reste 04:5/);
      await page.evaluate(() => { medp.acc = 6000; medp.run = Date.now(); });
      await page.waitForTimeout(250);
      assert.equal(await page.textContent('#mdph'), 'Retiens');
      await page.evaluate(() => { medp.acc = 15000; medp.run = Date.now(); });
      await page.waitForTimeout(250);
      const c = await page.evaluate(() => ({ph: document.getElementById('mdph').textContent, cnt: document.getElementById('mdcnt').textContent}));
      assert.equal(c.ph, 'Expire'); assert.equal(c.cnt, '4');
      assert.deepEqual(await overflow(page), []);
      await page.click('[data-act="med-aud"]');
      await page.click('#medaud [data-medtg="vib"]');
      assert.equal(await page.evaluate(() => medPref().vib), false);
      await page.click('#medaud [data-act="close"]');
      /* Quitter : abandonner = rien d'enregistré */
      await page.click('[data-act="med-x"]');
      await page.click('[data-act="med-quit"]');
      assert.equal(await page.$('#medplayer'), null);
      assert.equal(await page.evaluate(() => S.medLog.length), 1);
      /* Quitter : terminer et enregistrer */
      await page.click('.md-br[data-k="coh"]');
      await page.evaluate(() => { medp.acc = 90000; medp.run = Date.now(); });
      await page.click('[data-act="med-x"]');
      await page.click('[data-act="med-xfin"]');
      await page.waitForSelector('#medplayer .stfinw');
      assert.equal(await page.evaluate(() => S.medLog.at(-1).kind), 'coh');
      await page.click('#medplayer [data-act="close"]');
      /* Historique */
      await page.click('.sh-week[data-k="med"]');
      await page.waitForSelector('.ah-cal');
      assert.match(await page.textContent('header'), /Historique des méditations/);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* Paysage : rien ne déborde, cercle et commandes visibles */
    for (const [w, h, k] of [[844, 390, 'free'], [800, 360, 'box']]) {
      const {ctx, page, errors} = await open(browser, w, h);
      await page.evaluate(k => { setRoot('med'); render(); medStart(k); medBegin(); medp.acc = 3000; medp.run = Date.now(); }, k);
      await page.waitForTimeout(400);
      assert.deepEqual(await overflow(page), [], `paysage ${w}x${h}`);
      const v = await page.evaluate(() => { const c = document.querySelector('.string2, .md-breath').getBoundingClientRect(), p = document.querySelector('[data-act="med-pause"]').getBoundingClientRect(); return c.height > 150 && p.bottom <= innerHeight && c.bottom <= innerHeight; });
      assert.ok(v);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* Anglais */
    { const {ctx, page, errors} = await open(browser, 360, 760, 'en');
      await page.evaluate(() => { S.settings.lang = 'en'; applyLang(); setRoot('med'); render(); });
      const t = await page.evaluate(() => document.querySelector('.medhome').innerText);
      for (const s of ['This week', 'Free meditation', 'Mindfulness timer', 'Start meditating', 'Guided breathing', 'Coherent breathing', 'Box breathing', '4-7-8 relaxation']) assert.ok(t.includes(s), s);
      assert.ok(await page.evaluate(() => document.querySelector('.trsub').innerText.includes('Meditation')));
      assert.deepEqual(errors, []);
      await ctx.close(); }
    console.log('Méditation OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
