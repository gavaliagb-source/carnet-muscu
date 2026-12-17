const assert = require('node:assert/strict');
const {chromium} = require('playwright');
/* 12.171.0 : exigences Google Play : signaler une réponse de l'IA, signaler un message du chat de guilde,
   règles de la communauté acceptées une fois (16 ans et plus), avertissement santé une fois.
   Usage : node tests/playstore-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, locale: 'fr-CA', serviceWorkers: 'block'});
  const page = await ctx.newPage(); page.setDefaultTimeout(7000); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(() => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', unit: 'lb', newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}}})); });
  await page.goto(BASE); await page.waitForFunction(() => typeof ugcGate === 'function' && typeof coachS === 'object');
  await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });

  /* 1. Coach : « Signaler » sous une réponse de l'IA, pas sous un message local */
  await page.evaluate(() => { coachS.msgs = [{r: 'u', t: 'Combien de protéines ?'}, {r: 'a', t: 'Environ 1,6 g par kilo.'}, {r: 'a', t: 'Note locale', loc: 1}]; setRoot('coach'); render(); });
  assert.equal(await page.locator('.cbrep').count(), 1, 'un seul bouton Signaler');
  await page.evaluate(() => document.querySelector('.cbrep').click());
  await page.waitForSelector('#airep'); assert.match(await page.locator('#airep').textContent(), /Conseil dangereux[\s\S]*Faux ou inventé[\s\S]*Choquant/);
  await page.evaluate(() => document.querySelector('#airep [data-k="ia_faux"]').click());
  await page.waitForSelector('#airep2'); /* pas connecté : courriel prérempli */
  const href = await page.locator('#airep2 a').getAttribute('href'); assert.match(href, /^mailto:runelift\.app@gmail\.com\?/); assert.match(decodeURIComponent(href), /Combien de protéines[\s\S]*1,6 g/);
  await page.evaluate(() => closeAll()); await page.evaluate(() => render());
  assert.match(await page.locator('.cbrep').textContent(), /Signalé/); assert.equal(await page.locator('.cbrep').isDisabled(), true);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('rl-coach')).msgs[1].rep), 1, 'gardé après fermeture');

  /* 2. Règles de la communauté : refus, puis acceptation une seule fois */
  let p = page.evaluate(() => ugcGate()); await page.waitForSelector('#ugcr'); assert.match(await page.locator('#ugcr').textContent(), /harcèlement[\s\S]*16 ans/);
  await page.evaluate(() => document.querySelector('[data-act="ugc-no"]').click()); assert.equal(await p, false); assert.equal(await page.evaluate(() => !!S.settings.ugcOk), false);
  p = page.evaluate(() => ugcGate()); await page.waitForSelector('#ugcr'); await page.evaluate(() => document.querySelector('[data-act="ugc-ok"]').click()); assert.equal(await p, true);
  assert.equal(await page.evaluate(() => ugcGate()), true, 'pas redemandé'); assert.equal(await page.locator('#ugcr').count(), 0);
  /* moins de 16 ans : refusé sans fenêtre */
  assert.equal(await page.evaluate(() => { const o = S.settings.ugcOk; delete S.settings.ugcOk; const d = new Date(); S.settings.dob = (d.getFullYear() - 14) + '-01-01'; return ugcGate().then(r => { S.settings.ugcOk = o; delete S.settings.dob; return r; }); }), false);
  assert.equal(await page.locator('#ugcr').count(), 0);
  /* dans Réglages, Confidentialité */
  await page.evaluate(() => { closeAll(); setRoot('settings'); go('set', {s: 'data'}); });
  await page.evaluate(() => { const b = document.querySelector('[data-act="ugc-rules"]'); if (b) b.click(); });
  if (await page.locator('[data-act="ugc-rules"]').count()) await page.waitForSelector('#ugcr2');
  else assert.match(await page.evaluate(() => setData()), /ugc-rules/);

  /* 3. Chat de guilde : l'avatar propose de signaler, avec les derniers messages du membre */
  await page.evaluate(() => { closeAll(); S.guild = {id: 'g1', me: 'meuid000001', owner: 'meuid000001', mem: [{uid: 'meuid000001', n: 'Moi', cm: []}, {uid: 'otheruid0001', n: 'Bob', cm: [{t: new Date().toISOString(), x: 'salut la guilde'}]}]}; });
  const last = await page.evaluate(() => gcLastOf('otheruid0001')); assert.match(last, /salut la guilde/);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'gc-who'; b.dataset.u = 'otheruid0001'; b.dataset.n = 'Bob'; document.body.appendChild(b); b.click(); b.remove(); });
  const rep = page.locator('.modal:last-child [data-act="usr-rep"]'); assert.equal(await rep.getAttribute('data-x'), 'chat'); assert.match(await rep.getAttribute('data-t'), /salut la guilde/);
  assert.equal(await page.locator('.modal:last-child [data-act="gc-mute"]').count(), 1, 'Masquer reste');
  await page.evaluate(() => closeAll());

  /* 4. Avertissement santé : une fois */
  await page.evaluate(() => { try { obClose(); } catch (e) {} window.hlthTest = 1; S.settings.onboarded = true; delete S.settings.hlthOk; S.active = null; hlthNote(); });
  await page.waitForSelector('#hlth'); assert.match(await page.locator('#hlth').textContent(), /médecin[\s\S]*pas un avis médical|pas un avis médical[\s\S]*médecin/);
  await page.evaluate(() => document.querySelector('[data-act="hlth-ok"]').click());
  assert.equal(await page.evaluate(() => S.settings.hlthOk), 1); await page.evaluate(() => hlthNote()); assert.equal(await page.locator('#hlth').count(), 0, 'pas deux fois');

  assert.deepEqual(errors, []); await browser.close(); console.log('OK Play Store : signaler l’IA, signaler le chat, règles de la communauté, avertissement santé');
})().catch(e => { console.error(e); process.exit(1); });
