/* Fenêtre de saisie de l'appli (askText, 12.252.0) : elle remplace partout la boîte du téléphone (prompt).
   Dossier (nouveau, renommé, en double, annulé), routine tirée d'une séance, thème, minuteur, éditeur de routine, déplacement. */
const assert = require('assert');
const {chromium} = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8770/';
const {APP_VERSION} = require('../runelift-config.js');

async function open(browser, lang) {
  const ctx = await browser.newContext({viewport: {width: 360, height: 740}, hasTouch: true, isMobile: true, locale: lang === 'en' ? 'en-CA' : 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage(); page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => { errors.push('boîte du téléphone : ' + d.message()); d.dismiss(); });
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(([v, lang]) => { if (localStorage.getItem('carnet-muscu-v1')) return; localStorage.setItem('carnet-muscu-v1', JSON.stringify({
    settings: {onboarded: true, game: false, lang, unit: 'lb', seenVer: v, newsDay: '2026-12-08', obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}},
    folders: ['Mes routines', 'Haut'],
    routines: [{id: 'r1', name: 'Push', folder: 'Mes routines', exercises: [{name: 'Développé couché (Barre)', sets: 3, reps: '8'}]}, {id: 'r2', name: 'Pull', folder: 'Haut', exercises: [{name: 'Tractions', sets: 3, reps: '6'}]}],
    history: [{id: 'h1', date: new Date(Date.now() - 864e5).toISOString(), name: 'Séance libre', duration: 1800, exercises: [{name: 'Squat (Barre)', sets: [{w: 100, r: 5, done: true}, {w: 100, r: 5, done: true}]}]}]})); }, [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof askText === 'function' && typeof vTimers === 'function');
  await page.evaluate(() => { obClose(); closeAll(); setRoot('train'); render(); });
  return {ctx, page, errors};
}
const win = page => page.evaluate(() => { const m = modals[modals.length - 1], i = m && m.querySelector('#asktin'); if (!i) return null; const r = m.querySelector('.sheet').getBoundingClientRect();
  return {q: m.querySelector('label').textContent, v: i.value, foc: document.activeElement === i, max: i.maxLength, mode: i.inputMode, in: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, btn: [...m.querySelectorAll('[data-askc]')].map(b => b.textContent.trim())}; });
const type = async (page, txt, how) => { await page.waitForSelector('#asktin'); await page.fill('#asktin', txt); assert.equal(await page.inputValue('#asktin'), txt.slice(0, await page.$eval('#asktin', i => i.maxLength)), 'le texte écrit est dans le champ'); if (how === 'enter') await page.press('#asktin', 'Enter'); else await page.click('.askt [data-askc="1"]'); };
const cancel = page => page.click('.askt [data-askc="0"]');
const S = (page, f) => page.evaluate(f);

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const lang of ['fr', 'en']) {
      const {ctx, page, errors} = await open(browser, lang);
      /* 1. Nouveau dossier : fenêtre de l'appli, champ prêt, rien ne dépasse */
      await S(page, () => { const b = document.createElement('button'); b.dataset.act = 'new-folder'; document.body.appendChild(b); b.click(); b.remove(); });
      let w = await win(page);
      assert.ok(w, 'la fenêtre de saisie est ouverte'); assert.equal(w.q, lang === 'en' ? 'New folder name:' : 'Nom du nouveau dossier :');
      assert.ok(w.foc, 'le champ a le curseur'); assert.equal(w.max, 40); assert.ok(w.in, 'la fenêtre tient dans l’écran');
      assert.deepEqual(w.btn, [lang === 'en' ? 'Cancel' : 'Annuler', 'OK']);
      await type(page, '  Jambes  ', 'enter');
      assert.deepEqual(await S(page, () => [S.folders.slice(), modals.length]), [['Mes routines', 'Haut', 'Jambes'], 0], 'Entrée valide, le nom est nettoyé');
      /* Annuler, Échap et toucher à côté : rien ne change */
      for (const how of ['btn', 'esc', 'fond']) {
        await S(page, () => { const b = document.createElement('button'); b.dataset.act = 'new-folder'; document.body.appendChild(b); b.click(); b.remove(); });
        await page.waitForSelector('#asktin'); await page.fill('#asktin', 'Fantôme');
        if (how === 'btn') await cancel(page); else if (how === 'esc') await page.keyboard.press('Escape'); else await page.mouse.click(180, 20);
        assert.deepEqual(await S(page, () => [S.folders.length, modals.length]), [3, 0], 'annulé (' + how + ')');
      }
      /* Nom déjà pris : rien d'ajouté, un message */
      await S(page, () => { const b = document.createElement('button'); b.dataset.act = 'new-folder'; document.body.appendChild(b); b.click(); b.remove(); });
      await type(page, 'Haut');
      assert.equal(await S(page, () => S.folders.length), 3);
      assert.match(await page.textContent('#toast'), lang === 'en' ? /already exists/ : /existe déjà/);
      /* 2. Renommer un dossier depuis son menu : le nom actuel est proposé, les routines suivent */
      await S(page, () => { openFolderMenu('Haut'); });
      await page.click('.modal [data-act="rename-folder"]');
      w = await win(page); assert.equal(w.v, 'Haut', 'nom actuel proposé');
      await type(page, 'Haut du corps');
      assert.deepEqual(await S(page, () => [S.folders.includes('Haut'), S.folders.includes('Haut du corps'), S.routines.find(r => r.id === 'r2').folder, modals.length]), [false, true, 'Haut du corps', 0]);
      /* 3. Séance libre → routine */
      await S(page, () => { saveAsRoutine('h1'); });
      w = await win(page); assert.equal(w.v, lang === 'en' ? 'New routine' : 'Nouvelle routine');
      await type(page, 'Jambes A');
      await page.waitForFunction(() => S.routines.some(r => r.name === 'Jambes A'));
      assert.equal(await S(page, () => S.routines.find(r => r.name === 'Jambes A').exercises[0].name), 'Squat (Barre)');
      await S(page, () => { closeAll(); setRoot('train'); render(); });
      /* 4. Éditeur de routine : « Nouveau dossier… » dans la liste */
      await S(page, () => { setRoot('train'); render(); editRoutine('r1'); });
      await page.waitForSelector('select[data-rd="folder"]');
      await page.selectOption('select[data-rd="folder"]', '__new');
      await type(page, 'Force');
      await page.waitForFunction(() => rdraft && rdraft.folder === 'Force');
      assert.equal(await page.$eval('select[data-rd="folder"]', s => s.value), 'Force', 'le nouveau dossier est choisi dans la liste');
      await page.selectOption('select[data-rd="folder"]', '__new'); await page.waitForSelector('#asktin'); await cancel(page);
      assert.equal(await page.$eval('select[data-rd="folder"]', s => s.value), 'Force', 'annulé : le dossier d’avant reste choisi');
      await S(page, () => { rdirty = false; rdraft = null; closeAll(); setRoot('train'); render(); });
      /* 5. Déplacer une routine depuis son menu */
      await S(page, () => { const s = document.createElement('select'); s.dataset.move = 'r1'; s.innerHTML = '<option value="__new" selected>x</option>'; document.body.appendChild(s); s.dispatchEvent(new Event('change', {bubbles: true})); s.remove(); });
      await type(page, 'Cardio');
      await page.waitForFunction(() => S.routines.find(r => r.id === 'r1').folder === 'Cardio');
      assert.equal(await S(page, () => modals.length), 0);
      /* 6. Plusieurs routines → nouveau dossier */
      await S(page, () => { selStart(); selR.add('r1'); selR.add('r2'); selMove(); });
      await page.click('.modal [data-act="sel-move-new"]');
      await type(page, 'Semaine');
      await page.waitForFunction(() => S.routines.filter(r => r.folder === 'Semaine').length === 2);
      assert.deepEqual(await S(page, () => [modals.length, selR]), [0, null]);
      /* 7. Thème : enregistrer puis renommer (30 lettres au plus) */
      await S(page, () => { setRoot('profile'); render(); go('settings'); go('setp', {k: 'look'}); });
      await page.click('[data-act="mythm-save"]');
      w = await win(page); assert.equal(w.max, 30); assert.match(w.v, lang === 'en' ? /^My theme 1$/ : /^Mon thème 1$/);
      await type(page, 'Nuit');
      await page.waitForFunction(() => myThemes().length === 1);
      const tid = await S(page, () => myThemes()[0].id);
      await page.evaluate(id => { const b = document.createElement('button'); b.dataset.act = 'mythm-ren'; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, tid);
      w = await win(page); assert.equal(w.v, 'Nuit');
      await type(page, 'Nuit bleue', 'enter');
      assert.deepEqual(await S(page, () => [myThemes()[0].n, modals.length]), ['Nuit bleue', 0]);
      /* 8. Minuteur : réps au clavier de chiffres, durée en min:s, valeur fausse ignorée */
      await S(page, () => { closeAll(); setRoot('timers'); render(); });
      await S(page, () => { openTmEdit(null); });
      await page.waitForSelector('#tmedit .tme-step');
      const v = () => page.locator('.tme-step').first().locator('.tme-v');
      await v().click(); w = await win(page); assert.match(w.q, /min:s/); await type(page, '2:05');
      assert.equal((await v().textContent()).trim(), '02:05');
      await v().click(); await type(page, 'abc');
      assert.equal((await v().textContent()).trim(), '02:05', 'valeur fausse : rien ne change');
      await page.locator('.tme-step').first().locator('[data-act="tm-mode"][data-v="reps"]').click();
      await v().click(); w = await win(page); assert.equal(w.mode, 'numeric'); await type(page, '25', 'enter');
      assert.match((await v().textContent()).trim(), /^25/);
      assert.equal(await S(page, () => !!document.getElementById('tmedit')), true, 'l’éditeur du minuteur reste ouvert');
      assert.deepEqual(errors, [], 'aucune erreur, aucune boîte du téléphone');
      await ctx.close();
    }
    console.log('OK : fenêtre de saisie de l’appli (dossiers, routine, thème, minuteur, listes), fr et en, plus aucune boîte du téléphone');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
