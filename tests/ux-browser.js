const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const date = '2026-12-02T18:00:00Z';
    await page.clock.setFixedTime(new Date(date));
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({
        settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, newsDay: '2026-12-02',
          obAsk: true, tour: {main: 1, wo: 1}, name: 'Test'}
      }));
    }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.evaluate(() => {
      obClose(); closeAll();
      S.settings.lang = 'fr';
      go('setp', {k: 'son'});
    });
    const setting = page.locator('[data-set="restCompanion"]');
    assert.equal(await setting.isChecked(), true);
    await setting.uncheck();
    await page.evaluate(() => { saveLocal(true); startTimer(120); bigTimerOpen(); });
    const timer = page.locator('#fstimer');
    await timer.waitFor();
    assert.equal(await timer.locator('.bt-toggle').count(), 0);
    assert.match(await timer.getAttribute('class'), /minimal/);
    assert.equal(await timer.locator('.btbtns button:visible').count(), 3);
    assert.equal(await timer.locator('.btcomp:visible').count(), 0);
    await page.reload();
    await page.evaluate(() => { obClose(); closeAll(); go('setp', {k: 'son'}); });
    assert.equal(await setting.isChecked(), false);
    await setting.check();
    assert.equal(await page.evaluate(() => restCompanionOn()), true);
    await page.evaluate(() => {
      closeAll();
      S.chests = [{id: 'first', rar: 0, open: false}, {id: 'second', rar: 0, open: false},
        {id: 'overflow', rar: 2, open: false, pot: 'luck', raidLoot: {item: 'scroll'}}];
      S.pots = {luck: 7, big: 5};
      S.inv = {scroll: 4, oil: 5, breach: 5};
      S.gold = 500;
      chestOpen('first');
    });
    const dismiss = page.locator('#chesto .ch-dismiss');
    await dismiss.click();
    assert.equal(await page.locator('#chesto').count(), 0);
    assert.equal(await page.evaluate(() => S.chests[0].open), false);
    const notice = await page.evaluate(() => ({entries: notifEntries(), actual: $('#toast').textContent, lang: S.settings.lang}));
    /* 12.14.4 : retour d'une action du joueur = toast seulement, pas une entrée du centre de notifications. */
    assert.equal(notice.actual, 'Coffre gardé en attente', JSON.stringify({notice, errors}));
    assert.ok(!notice.entries.some(n => n.txt === 'Coffre gardé en attente'), JSON.stringify({notice, errors}));

    await page.evaluate(() => chestOpen('overflow'));
    const goldBefore = await page.evaluate(() => goldN());
    await page.locator('#chesto .chbox').click();
    assert.equal(await dismiss.isVisible(), false);
    assert.equal(await dismiss.isDisabled(), true);
    await page.getByText('Fiole de chance', {exact: false}).first().waitFor();
    /* 12.134.0 : plus de maximum par potion : le Coffre a de la place (piles de 8), tout est rangé, rien n'est changé en Or */
    const overflow = await page.evaluate(() => ({gold: goldN(), scroll: invN('scroll'), luck: potN('luck')}));
    assert.deepEqual(overflow, {gold: goldBefore, scroll: 5, luck: 8});
    await page.locator('#chesto [data-act="chest-close"]').click();
    await page.evaluate(() => chestOpen('second'));
    await page.locator('#chesto [data-dice]').click();
    assert.equal(await dismiss.isVisible(), false);
    assert.equal(await dismiss.isDisabled(), true);
    assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem(KEY)).chests.find(c => c.id === 'second').dice));
    await page.locator('#chesto .chbox').click();
    assert.equal(await dismiss.isVisible(), false);
    /* 3.5 : un coffre de séance sur 8 contient un objet d'équipement (mode Aventure), tiré à l'ouverture */
    await page.evaluate(() => { document.getElementById('chesto').remove(); S.settings.game = true; S.chests.push({id: 'gear', rar: 3, open: false, gi: 1, gold: 10}); });
    const items0 = await page.evaluate(() => RuneliftV2.itemsOf(S).length);
    await page.evaluate(() => chestOpen('gear'));
    await page.locator('#chesto .chbox').click();
    await page.getByText('Rangé dans ton Coffre').waitFor();
    assert.equal(await page.evaluate(() => RuneliftV2.itemsOf(S).length), items0 + 1);
    assert.ok(await page.evaluate(() => !!S.chests.find(c => c.id === 'gear').gear));

    await page.evaluate(() => {
      document.getElementById('chesto').remove();
      modal(potBag(true), {id: 'potm'});
    });
    const bag = page.locator('#potm');
    assert.match(await bag.locator('.potrow').filter({hasText: 'Parchemin de raid'}).textContent(), /×5(?!\d)/); /* 12.134.0 : plus de maximum affiché */
    assert.match(await bag.locator('.potrow').filter({hasText: 'Fiole de chance'}).textContent(), /×8(?!\d)/);
    /* 5.2 : plus de consommables de raid (ni recette, ni sac, ni marchand) */
    assert.equal(await bag.locator('[data-act="pot-fuse"][data-id="oil"]').count(), 0);
    await page.evaluate(() => { closeAll(); shopOpen(); });
    const shop = page.locator('#shopm');
    assert.equal(await shop.locator('[data-act="shop-ask"][data-id="oil"]').count(), 0);
    const oil = shop.locator('.shit').filter({has: page.locator('[data-act="shop-ask"][data-id="scroll"]')});
    assert.equal(await oil.count(), 1);
    assert.equal(await oil.locator('.shlore').evaluate(el => getComputedStyle(el).fontStyle), 'italic');
    assert.ok(await oil.locator('.sheffect').textContent());
    assert.equal(await oil.locator('[data-act="shop-ask"]').isDisabled(), true);
    assert.match(await oil.locator('[data-act="shop-ask"]').textContent(), /Raid requis/, '12.134.0 : le Parchemin demande une guilde');
    const luck = shop.locator('.shit').filter({has: page.locator('[data-act="shop-ask"][data-id="luck"]')});
    assert.equal(await luck.locator('.ibtn').count(), 0);
    await page.evaluate(() => {
      closeAll();
      S.stretchLog = [{id: 'stretch-record', name: 'Mobilité du dos', date: new Date().toISOString(), sec: 420,
        items: [SI('Spine', 'Spine', 'Spine Stretch', 30)]}];
      S.history = [{id: 'push', routineId: 'push-routine', routineName: 'Push B', duration: 25,
        date: new Date(Date.now() - 3600e3).toISOString(), exercises: [{name: 'Développé couché (Barre)', sets: [{w: 100, r: 10}]}]}];
      setRoot('profile'); calMode = 'month'; histF = 'all';
      go('history'); /* 12.17.3 : l'historique n'est plus sur le Profil, il est sous le calendrier */
    });
    const stretch = page.locator('details[data-hid="stretch-record"]');
    assert.equal(await stretch.locator('[data-act="sthist-del"]').isVisible(), false);
    assert.equal(await stretch.locator('summary button').count(), 0);
    await stretch.locator('summary').click();
    assert.equal(await stretch.locator('[data-act="sthist-del"]').isVisible(), true);
    assert.match(await stretch.textContent(), /Spine/);
    await stretch.locator('[data-act="sthist-del"]').click();
    await page.locator('[data-askc="0"]').click();
    assert.equal(await stretch.count(), 1);

    await page.evaluate(() => {
      const fr = FRS();
      fr.on = true; fr.fb = true; fr.file = 'fb:self'; fr.list = [{c: 'fb:friend', n: 'Testeur'}];
      S.notifs = []; S.appMessages = []; S.notifSeen = {};
      notifAdd({id: 'like', type: 'react', s: 'push', c: 'fb:friend', name: 'Testeur', e: '🔥', txt: 'Push B'});
      notifAdd({id: 'request', type: 'acc', name: 'Testeur'});
      go('notifs');
    });
    assert.equal(await page.locator('.ntf.unread').count(), 2);
    await page.locator('[data-act="ntf-open"][data-id="like"]').click();
    assert.equal(await page.evaluate(() => cur().v), 'history');
    assert.equal(await page.locator('details[data-hid="push"]').evaluate(el => el.open), true);
    assert.equal(await page.evaluate(() => NOTIFS().find(n => n.id === 'like').read), true);
    await page.evaluate(() => go('notifs'));
    await page.locator('[data-act="ntf-open"][data-id="request"]').click();
    assert.equal(await page.evaluate(() => cur().v), 'friends');
    assert.equal(await page.locator('[data-friend-requests].ntf-focus').count(), 1);
    await page.evaluate(() => {
      notifAdd({id: 'moon', type: 'moon', txt: 'Lune de chance'});
      go('notifs');
    });
    await page.locator('[data-act="ntf-open"][data-id="moon"]').click();
    assert.equal(await page.evaluate(() => cur().v), 'garmory');
    assert.equal(await page.evaluate(() => stack[0].v), 'village'); /* 12.40.0 : l'onglet Guilde est fusionné au Village */
    assert.equal(await page.locator('[data-act="arm-tab"][data-t="chest"].on').count(), 1);
    await page.evaluate(() => {
      window.originalRaidView = VIEWS.graid[1];
      VIEWS.graid[1] = () => '<div class="raidbox"><div data-raid-combo>Journal de combo</div></div>';
      notifAdd({id: 'combo', type: 'raidCombo', txt: 'Résonance déclenchée'});
      go('notifs');
    });
    await page.locator('[data-act="ntf-open"][data-id="combo"]').click();
    assert.equal(await page.evaluate(() => cur().v), 'graid');
    assert.equal(await page.locator('[data-raid-combo].ntf-focus').count(), 1);
    await page.evaluate(() => {
      VIEWS.graid[1] = window.originalRaidView;
      notifAdd({id: 'test-event', type: 'raidEvent', txt: 'Palier validé'});
      go('notifs');
    });
    await page.evaluate(() => document.querySelectorAll('#toast').forEach(t => t.classList.remove('show'))); /* un toast peut couvrir le bouton */
    await page.locator('[data-act="ntf-read-all"]').click();
    assert.equal(await page.locator('.ntf.unread').count(), 0);
    await page.evaluate(() => chNew('fb:friend'));
    const challenge = page.locator('#chbox');
    assert.equal(await challenge.locator('.chpre button').count(), 3);
    assert.equal(await challenge.locator('[data-act="ch-g"][data-g="no"].on').count(), 1);
    await challenge.locator('[data-act="ch-tab"][data-mode="custom"]').click();
    assert.equal(await challenge.locator('.chpre').count(), 0);
    assert.equal(await challenge.locator('[data-act="ch-k"]').count(), 6);
    assert.equal(await challenge.locator('[data-k="squat"], [data-k="push"]').count(), 0);
    await challenge.locator('[data-act="ch-d"][data-d="1"]').click();
    await challenge.locator('[data-act="ch-k"][data-k="sess"]').click();
    assert.equal(await challenge.locator('[data-act="ch-d"][data-d="1"]').count(), 0);
    assert.equal(await challenge.locator('[data-act="ch-d"][data-d="3"].on').count(), 1);
    await challenge.locator('[data-act="ch-tab"][data-mode="quick"]').click();
    assert.equal(await challenge.locator('.chpre button').count(), 3);
    await page.evaluate(() => {
      closeAll();
      const fr = FRS(), start = new Date(Date.now() - 9 * 864e5).toISOString();
      fr.ch = [{id: 'old-push', to: 'fb:friend', k: 'push', from: start, until: start, d: 3, g: 'pu10', v: 2}];
      frData['fb:friend'] = {d: {name: 'Testeur', ca: {'old-push': start}, cp: {'old-push': 30}, cpf: ['old-push']}};
      frLoad = async () => {};
      window.outbox = [];
      /* Le raid partagé écoute son document dès qu'un compte est connecté : le faux Firestore répond « rien ». */
      const firestore = () => ({collection: () => ({doc: () => ({
        set: async () => {}, get: async () => ({exists: false, data: () => null}), onSnapshot: () => () => {},
        collection: () => ({add: async data => window.outbox.push(data), doc: () => ({set: async data => window.outbox.push(data)})}) /* 12.127.0 : inboxAdd écrit avec un identifiant imposé */
      })})});
      firestore.FieldValue = {serverTimestamp: () => new Date()};
      window.firebase = {
        apps: [{}],
        auth: () => ({currentUser: {uid: 'self'}}),
        firestore
      };
      notifAdd({id: 'old-challenge', type: 'gg', key: 'ch-end:old-push', txt: 'Défi terminé'});
      setRoot('friends'); render();
    });
    assert.equal(await page.locator('[data-challenge-id="old-push"] [data-act="ggc-open"]').count(), 1); /* 12.203.0 : caméra */
    await page.evaluate(() => go('notifs'));
    await page.locator('[data-act="ntf-open"][data-id="old-challenge"]').click();
    const old = page.locator('[data-challenge-id="old-push"]');
    assert.equal(await old.locator('[data-act="ggc-open"]').count(), 1);
    assert.match(await old.textContent(), /pompes/);
    assert.match(await old.getAttribute('class'), /ntf-focus/);
    const beforeForfeit = await page.evaluate(() => goldN());
    await page.locator('.ggman summary').first().click(); await page.locator('#gga-old-push').fill('10'); await page.locator('[data-act="gg-add"][data-id="old-push"]').click();
    await page.waitForFunction(() => window.outbox.some(m => m.type === 'gage'));
    const gage = await page.evaluate(() => ({status: S.gage['old-push'], gold: goldN(), msg: window.outbox.find(m => m.type === 'gage')}));
    assert.equal(gage.gold, beforeForfeit);
    assert.equal(gage.status, 1);
    assert.equal(gage.msg.from, 'self');
    assert.equal(gage.msg.id, 'old-push');
    assert.equal(gage.msg.type, 'gage');
    assert.deepEqual(Object.keys(gage.msg).sort(), ['from', 'id', 'name', 't', 'type']);
    /* 3.7 : talents de combat (Arbre du héros) et titre de combat, branchés sur la fiche du Donjon */
    await page.evaluate(() => { closeAll(); S.settings.game = true; S.attr = {p: {f: 2}, cls: 'g', pm: 'man', v2: 1, v3: 1, v4: 1, v5: 1, v6: 1, pp: 0};
      S.history = [...(S.history || []), ...Array.from({length: 20}, (_, i) => ({id: 'ct' + i, routineName: 'Push', date: new Date(Date.now() - (i + 2) * 864e5).toISOString(), duration: 40, exercises: [{name: 'Développé couché (Barre)', sets: Array.from({length: 4}, () => ({w: 80, r: 8, done: true}))}]}))];
      DV++; RC = {}; attrOpen(false, true); /* 12.47.0 : vue en liste ; le grimoire est testé plus bas */ });
    const pts = await page.evaluate(() => ctLeft());
    assert.ok(pts > 0, 'niveau 5 ou plus : au moins 1 point de talent');
    {
      await page.locator('#attr [data-act="ct2"][data-id="fu1"]').click();
      assert.deepEqual(await page.evaluate(() => [S.attr.ct.fu1, ctLeft()]), [1, pts - 1]);
      await page.locator('#attr [data-act="ct2"][data-id="fu1"]').click();
      assert.equal(await page.evaluate(() => !!S.attr.ct.fu1), false, 'rendu gratuitement');
    }
    assert.equal(await page.locator('#attr .ctgrid .trnode').count(), 20);
    await page.evaluate(() => closeAll());
    /* 12.47.0 : grimoire de l'Arbre du héros : 3 pages, nœuds, tiroir, même logique */
    await page.evaluate(() => { closeAll(); attrOpen(); });
    await page.locator('#app .grbook').waitFor();
    assert.equal(await page.evaluate(() => cur().v), 'grim');
    assert.equal(await page.locator('#app .grpg').count(), 3);
    assert.equal(await page.locator('#app .grpg[data-p="0"] .grn').count(), 4, '4 attributs');
    await page.locator('#app .grrib[data-p="2"]').click();
    await page.waitForFunction(() => document.querySelector('#app .grpg.cur') && document.querySelector('#app .grpg.cur').dataset.p === '2');
    assert.equal(await page.locator('#app .grpg[data-p="2"] .grn').count(), 20, '20 talents de combat');
    await page.locator('#app .grpg.cur .grn[data-k="k:fu1"]').click();
    await page.locator('#grst [data-act="ct2"][data-id="fu1"]').click();
    assert.equal(await page.evaluate(() => S.attr.ct.fu1), 1, 'pris depuis le grimoire');
    await page.locator('#grst [data-act="ct2"][data-id="fu1"]').click();
    assert.equal(await page.evaluate(() => !!S.attr.ct.fu1), false, 'rendu depuis le grimoire');
    await page.evaluate(() => closeAll());
    assert.deepEqual(errors, []);
    console.log('Parcours UX vérifiés dans Chromium.');
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
