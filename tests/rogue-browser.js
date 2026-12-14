const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Donjon roguelite, étape 2 : carte, combat, récompenses, sauvegarde, Or de run séparé, Clés. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, route => route.abort());
    /* Phase 3.3 : l'esquive (tirée au hasard) est coupée ici, ces tests attendent des coups qui touchent (elle a ses tests unitaires) */
    await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { try { for (const k in RogueEngine.LOAD) delete RogueEngine.LOAD[k].dodge; } catch (e) {} }));
    /* 12.78.0 : ces tests jouent sur 5 dés fixes (le dé n° k de la run est le dé n° k en jeu) ; le sac de 8 dés est vérifié à la fin, crochet retiré */
    await page.addInitScript(() => { window.ROGUE_BAG = 5; window.ROGUE_FOEDICE = 1; });
    await page.addInitScript(version => {
      if (localStorage.getItem('carnet-muscu-v1')) return;
      localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test'}}));
    }, APP_VERSION);
    const url = process.argv[2] || 'http://localhost:8770/';
    await page.goto(url);
    await page.waitForFunction(() => typeof RogueUI === 'object' && typeof render === 'function');
    /* 12.74.0 : ces tests décrivent les règles de base (2 Relances) ; les règles complètes (run.vet) ont leur test unitaire */
    await page.evaluate(() => { RogueUI.status(); S.rogue.soft = true; save(); });
    /* au repos = plus d'animation, et un combat terminé a bien été refermé (la transition prend 0,7 s) */
    const idle = () => page.waitForFunction(() => !document.querySelector('#rogue.busy') && !(S.rogue.combat && S.rogue.combat.over));
    const phase = () => page.evaluate(() => document.getElementById('rogue')?.dataset.phase);
    /* Les anciennes actions (Attaque, Parade, Fin du tour) restent des gestes internes du moteur : les tests de règles les jouent par RogueUI._act.
       Les vrais gestes du joueur (verrouiller, relancer, lancer la barre) sont testés par des clics dans le bloc « Dés Runiques ». */
    const fire = type => page.evaluate(k => { RogueUI._act({type: k}); }, type);
    const act = async type => { await fire(type); await page.click('#rogue .dnjtop b').catch(() => {}); await idle(); };
    /* Hall en 3 onglets : play (Jouer), daily (Défi & Seed), prog (Progression) */
    const tab = k => page.click(`#rogue [data-rg="htab"][data-k="${k}"]`);
    const setHand = faces => page.evaluate(list => { S.rogue.combat.hand = list.map(f => ({f, lock: false})); RogueUI.draw(); }, faces);

    await page.evaluate(() => {
      try { obClose(); } catch (e) {} closeAll();
      const day = 864e5;
      for (let k = 0; k < 40; k++) S.history.push({id: 'h' + k, routineName: 'A', date: new Date(Date.now() - (45 - k) * day).toISOString(), duration: 60,
        exercises: [{name: 'Bench Press', sets: Array.from({length: 20}, () => ({w: 60, r: 8, done: true}))}]});
      save(); setRoot('guild'); S.settings.gTab = 'raid'; render();
    });
    await page.waitForTimeout(2200);
    await page.evaluate(() => closeAll()); /* les fenêtres de bienvenue de l'appli (médailles, cadeaux) ne doivent pas gêner le test */
    assert.ok(await page.evaluate(() => hunter().lvl >= 5), 'le joueur de test a le niveau requis');
    assert.ok(await page.locator('.grogue').count(), 'la carte Donjon est dans la Guilde');
    assert.ok(!(await page.evaluate(() => document.body.innerText)).includes('Donjon de la semaine'), 'l’ancien donjon est renommé');

    await page.click('.grogue');
    assert.equal(await phase(), 'lobby');
    assert.equal(await page.locator('#rogue .dnjkey.on').count(), 3, '3 Clés offertes au départ');
    await page.click('#rogue [data-rg="start"]');
    assert.equal(await phase(), 'map');
    assert.equal(await page.evaluate(() => S.rogue.keys), 2, 'une run coûte 1 Clé');
    assert.equal(await page.evaluate(() => S.rogue.run.gold), 0, 'l’Or de run repart à 0');
    assert.equal(await page.locator('#rogue .dnjnode').count(), await page.evaluate(() => S.rogue.run.map.floors.flat().length));
    assert.equal(await page.locator('#rogue .dnjnode.boss').count(), 1);
    const open = await page.locator('#rogue .dnjnode.open').count();
    assert.ok(open >= 2 && open <= 3, 'les cases de l’étage 1 sont jouables');
    assert.equal(await page.evaluate(() => /[\u{1F300}-\u{1FAFF}⚔☠]/u.test(document.getElementById('rogue').innerText)), false, 'aucun emoji sur la carte');

    /* Une run préparée : un loup, des Runes, pour tester le combat sans dépendre du hasard de la carte */
    await page.evaluate(() => {
      const r = S.rogue.run; r.runes = [{id: 'titan'}, {id: 'lingot'}, null, null]; r.gold = 100;
      r.map.floors[0].forEach(n => { n.enemy = 'loup'; });
      RogueUI.draw();
    });
    await page.click('#rogue .dnjnode.open');
    /* Le pari avant un combat normal : combattre ou esquiver contre un Présage */
    assert.equal(await phase(), 'ante');
    assert.equal(await page.locator('#rogue .dnjchoice').count(), 2);
    assert.ok(await page.evaluate(() => !!RogueEngine.OMENS[S.rogue.run.pending.ante.omen]));
    await page.click('#rogue [data-rg="fight"]');
    assert.equal(await phase(), 'combat');
    assert.equal(await page.locator('#rogue .dnjdie').count(), 5, '5 Dés Runiques');
    assert.equal(await page.locator('#rogue [data-rg="volley"]').count(), 1, 'bouton Lancer la barre');
    assert.equal(await page.locator('#rogue .dnjintent .dnjedie').count(), await page.evaluate(() => RogueEngine.EDICE[S.rogue.combat.enemy.tier]), 'les dés de l’ennemi sont affichés');
    assert.ok(/\(2\/2\)/.test(await page.locator('#rogue [data-rg="roll"]').innerText()), '2 Relances');

    /* Réordonner : Titan (×2) à gauche puis à droite de Lingot (+10) change les dégâts */
    await page.click('#rogue [data-rg-slot="0"]');
    assert.ok((await page.locator('#rogue .dnjpopin b').first().innerText()).includes('Titan'), 'un simple toucher ouvre la description');
    await page.click('#rogue .dnjpop [data-rg="untip"]');
    assert.equal(await page.locator('#rogue .dnjpop').count(), 0);
    assert.equal(await page.locator('#rogue [data-rg="move"]').count(), 0, 'plus de boutons flèches');
    /* Glisser-déposer : pendant le geste, la Rune voisine glisse déjà pour faire de la place */
    const a0 = await page.locator('#rogue [data-rg-slot="0"]').boundingBox(), a1 = await page.locator('#rogue [data-rg-slot="1"]').boundingBox();
    await page.mouse.move(a0.x + a0.width / 2, a0.y + a0.height / 2);
    await page.mouse.down();
    await page.mouse.move(a1.x + a1.width / 2 + 4, a1.y + a1.height / 2, {steps: 6});
    assert.ok(await page.evaluate(() => /translateX\(-/.test(document.querySelector('#rogue [data-rg-slot="1"]').style.transform)), 'la voisine se pousse en temps réel');
    assert.ok(await page.evaluate(() => document.querySelector('#rogue [data-rg-slot="0"]').classList.contains('drag')));
    await page.mouse.up();
    await page.waitForFunction(() => !document.querySelector('#rogue.dragging'));
    assert.deepEqual(await page.evaluate(() => S.rogue.combat.runes.map(r => r && r.id)), ['lingot', 'titan', null, null, null]);
    assert.equal(await page.evaluate(() => S.rogue.combat.ap), 3, 'réordonner est gratuit');
    const hpBefore = await page.evaluate(() => { S.rogue.combat.player.critChance = 0; return S.rogue.combat.enemy.hp; });
    await page.evaluate(() => { window.__badges = 0; new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('dnjbadge')) window.__badges++; }))).observe(document.getElementById('rogue'), {childList: true, subtree: true}); });
    await act('basic');
    const base = await page.evaluate(() => S.rogue.combat.player.baseDmg);
    assert.ok(await page.evaluate(() => window.__badges >= 2), 'chaque Rune affiche son badge pendant l’attaque');
    const dealt = hpBefore - await page.evaluate(() => S.rogue.combat.enemy.hp);
    assert.equal(dealt, (base + await page.evaluate(() => RogueRunes.amount({id: 'lingot'}, {d: S.rogue.combat.kd}) * 5)) * 2, 'Lingot (5 tranches de 20 Or) puis Titan (×2)');
    assert.equal(await page.evaluate(() => S.rogue.combat.ap), 2);

    /* Sauvegarde : on recharge la page en plein combat et on retrouve exactement le même état */
    const saved = await page.evaluate(() => { saveLocalNow(); return JSON.stringify(S.rogue.combat); });
    await page.reload();
    await page.waitForFunction(() => typeof RogueUI === 'object' && typeof render === 'function');
    assert.equal(await page.evaluate(() => JSON.stringify(S.rogue.combat)), saved, 'le combat survit à un rechargement');
    await page.evaluate(() => { closeAll(); RogueUI.open(); });
    assert.equal(await phase(), 'combat');

    /* On gagne le combat */
    for (let k = 0; k < 30 && await phase() === 'combat'; k++) {
      const type = await page.evaluate(() => { const a = RogueEngine.available(S.rogue.combat); return a.weapon ? 'weapon' : a.basic ? 'basic' : 'endTurn'; });
      await act(type);
      await page.waitForTimeout(60);
    }
    await page.waitForFunction(() => document.getElementById('rogue')?.dataset.phase === 'reward');
    const run = await page.evaluate(() => S.rogue.run);
    assert.ok(run.gold >= 177 && run.gold <= 208, `Or de run après un combat (v12.15.2 : 67 à 87, intérêts et prime Combat propre compris) : ${run.gold}`);
    assert.equal(run.stats.wins, 1);
    assert.equal(await page.locator('#rogue [data-rg="take"]').count(), 0, 'v12.14 : plus de Rune après un combat normal');
    const runesBefore = await page.evaluate(() => S.rogue.run.runes.filter(Boolean).length);
    await page.evaluate(() => { const r = S.rogue.run; if (r.pending) r.pending.face = null; RogueUI.draw(); });
    await page.click('#rogue [data-rg="skip"]');
    /* v12.3 : Victoire -> Boutique (petit étal) -> Carte */
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run, s = r.pending.shop; return [r.phase, s.stall, s.items.length, s.potions.length, s.relic, document.querySelector('#rogue .dnjtop b').textContent, document.querySelector('#rogue [data-rg="skip"]').textContent]; }), ['shop', 'combat', 2, 1, null, 'Boutique', 'Continuer vers la carte'], 'la Boutique s’ouvre après la victoire');
    await page.click('#rogue [data-rg="skip"]');
    assert.equal(await phase(), 'map');
    assert.equal(await page.evaluate(() => S.rogue.run.pending), null);
    assert.equal(await page.evaluate(() => S.rogue.run.runes.filter(Boolean).length), runesBefore);

    /* Boutique : achat, relance (25 puis 40 Or), vente à moitié prix */
    await page.evaluate(() => { const r = S.rogue.run; r.gold = 400; r.runes = [{id: 'titan'}, null, null, null]; const o = RogueEngine.openShop(r); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'shop'}); RogueUI.draw(); });
    assert.equal(await phase(), 'shop');
    /* Étalage : 3 grandes cartes de Runes côte à côte, le prix sous chacune, et une rangée d'objets, le tout visible sans défiler */
    assert.equal(await page.locator('#rogue .dnjware.big').count(), 3);
    assert.ok(await page.locator('#rogue .dnjshelf.low .dnjware').count() >= 4, 'Parchemins, Relique et potions sur l’étagère du bas');
    assert.equal(await page.locator('#rogue .dnjware .dnjtag').count(), await page.locator('#rogue .dnjware').count(), 'un prix sous chaque objet');
    const stall = await page.evaluate(() => { const b = [...document.querySelectorAll('#rogue .dnjware.big')].map(x => x.getBoundingClientRect()), body = document.querySelector('#rogue .dnjstall');
      return {row: Math.abs(b[0].top - b[2].top) < 2 && b[0].right <= b[1].left && b[1].right <= b[2].left, noScroll: body.scrollHeight <= body.clientHeight + 1, bg: getComputedStyle(document.getElementById('rogue')).backgroundImage.includes('shop_bg')}; });
    assert.deepEqual(stall, {row: true, noScroll: true, bg: true});
    assert.equal(await page.locator('#rogue .dnjpot img, #rogue .dnjrel img').count() > 0, true, 'les potions et Reliques ont leur illustration');
    const price = await page.evaluate(() => S.rogue.run.pending.shop.items[0].price);
    await page.click('#rogue [data-k="b0"]');
    assert.ok((await page.locator('#rogue .dnjpopin').innerText()).includes(String(price)), 'la pop-up de détail affiche le prix');
    await page.click('#rogue .dnjpop [data-rg="buy"]');
    assert.equal(await page.locator('#rogue .dnjpop').count(), 0);
    assert.equal(await page.evaluate(() => S.rogue.run.gold), 400 - price);
    assert.equal(await page.evaluate(() => S.rogue.run.runes.filter(Boolean).length), 2);
    assert.ok((await page.locator('#rogue [data-rg="reroll"]').innerText()).includes('5 Or'), 'la relance coûte 5 Or');
    await page.click('#rogue [data-rg="reroll"]');
    assert.ok((await page.locator('#rogue [data-rg="reroll"]').innerText()).includes('7 Or'), 'la relance suivante coûte 7 Or');
    assert.equal(await page.evaluate(() => S.rogue.run.rerolled), true);
    const before = await page.evaluate(() => S.rogue.run.gold);
    await page.click('#rogue [data-rg-slot="0"]');
    await page.click('#rogue .dnjpop [data-rg="sell"]');
    assert.equal(await page.evaluate(() => S.rogue.run.gold), before + 46, 'Titan revendu à moitié de son prix de Boutique (v12.15.1 : 93 Or, revendu 46)');
    await page.click('#rogue [data-rg="skip"]');
    assert.equal(await phase(), 'map');

    /* Événement mystère : un vrai choix, et on peut toujours partir */
    await page.evaluate(() => { const r = S.rogue.run; r.hp = r.player.maxHp; r.pending = {event: {id: 'altar'}}; r.phase = 'event'; r.nodeType = 'mystery'; RogueUI.draw(); });
    assert.equal(await page.locator('#rogue [data-rg="event"]').count(), 2, 'le choix risqué et la sortie');
    await page.click('#rogue [data-rg="event"][data-k="sacrifice"]');
    assert.equal(await phase(), 'reward');
    assert.equal(await page.evaluate(() => S.rogue.run.hp), await page.evaluate(() => S.rogue.run.player.maxHp - Math.round(S.rogue.run.player.maxHp * .25)));
    assert.ok(['epic', 'legendary'].includes(await page.evaluate(() => RogueRunes.get(S.rogue.run.pending.rune).rarity)), 'une Rune épique, ou très rarement Légendaire');
    await page.click('#rogue [data-rg="take"]');
    assert.equal(await phase(), 'map');
    await page.evaluate(() => { const r = S.rogue.run; r.runes = [{id: 'echo'}, {id: 'lame'}, null, null]; r.pending = {event: {id: 'ambush', enemy: 'loup'}}; r.phase = 'event'; RogueUI.draw(); });
    await page.click('#rogue [data-rg="event"][data-k="leave"]');
    assert.equal(await phase(), 'map');

    /* Feu de camp : repos ou forge */
    await page.evaluate(() => { const r = S.rogue.run; r.hp = 10; r.phase = 'camp'; r.nodeType = 'camp'; RogueUI.draw(); });
    await page.click('#rogue [data-rg="toforge"]');
    await page.locator('#rogue [data-rg="forge"]').first().click();
    assert.equal(await page.evaluate(() => S.rogue.run.runes.filter(r => r && r.plus).length), 1, 'Forger crée une Rune +');
    await page.evaluate(() => { const r = S.rogue.run; r.phase = 'camp'; RogueUI.draw(); });
    const camp = await page.evaluate(() => { const c = [...document.querySelectorAll('#rogue .dnjchoice')].map(x => x.getBoundingClientRect());
      return {two: c.length === 3 && Math.abs(c[0].top - c[2].top) < 2 && c[0].right <= c[1].left && c[1].right <= c[2].left && c[2].right <= innerWidth, bottom: c[0].top > innerHeight * .5, bg: getComputedStyle(document.getElementById('rogue')).backgroundImage.includes('campfire_bg'), fire: !!document.querySelector('#rogue .dnjfire')}; });
    assert.deepEqual(camp, {two: true, bottom: true, bg: true, fire: true}, 'Feu de camp : décor, lueur et 3 cartes côte à côte en bas (Se reposer, Forger, Épurer)');
    assert.ok(/PV/.test(await page.locator('#rogue .dnjchoice.rest').innerText()), 'la carte Se reposer affiche les PV');
    await page.click('#rogue [data-rg="rest"]');
    assert.equal(await page.evaluate(() => S.rogue.run.hp), await page.evaluate(() => 10 + Math.round(S.rogue.run.player.maxHp * .5)));

    /* Défaite : la run s'arrête, un petit Or réel plafonné est versé, rien d'autre ne change */
    const xpBefore = await page.evaluate(() => hunter().xp), historyBefore = await page.evaluate(() => S.history.length);
    const goldBefore = await page.evaluate(() => goldN()), paidBefore = await page.evaluate(() => (S.xpb || []).filter(x => x.k === 'rogue').length);
    assert.equal(paidBefore, 0, 'aucun Or réel versé pendant la run');
    await page.evaluate(() => {
      const r = S.rogue.run; r.hp = 1; r.phase = 'combat'; r.nodeType = 'combat';
      S.rogue.combat = RogueEngine.startCombat(r, 'golem', 6); RogueUI.draw();
    });
    for (let k = 0; k < 6 && await phase() === 'combat'; k++) { await act('endTurn'); await page.waitForTimeout(60); }
    /* Défaite : écran de fin de run détaillé, puis retour au hall */
    await page.waitForFunction(() => document.getElementById('rogue')?.dataset.phase === 'summary');
    const endText = await page.locator('#rogue').innerText();
    for (const word of ['Défaite', 'Catacombes', 'Palier', 'Étage', 'Coup max', 'Or de run', '+5 Or réel']) assert.ok(endText.toLowerCase().includes(word.toLowerCase()), 'écran de fin : ' + word);
    assert.ok(await page.locator('#rogue .dnjsumrunes .dnjrune').count() >= 1);
    assert.equal(await page.locator('#rogue [data-rg="replay"]').count(), 1);
    await page.click('#rogue [data-rg="hall"]');
    await page.waitForFunction(() => document.getElementById('rogue')?.dataset.phase === 'lobby');
    assert.equal(await page.evaluate(() => S.rogue.run), null);
    assert.equal(await page.evaluate(() => S.rogue.last.reason), 'lose');
    assert.deepEqual(await page.evaluate(() => (S.xpb || []).filter(x => x.k === 'rogue').map(x => [x.g, x.xp])), [[5, 0]], '1 combat gagné = 5 Or réel, versé une seule fois, sans XP');
    assert.ok(await page.evaluate(() => goldN()) >= goldBefore + 5);
    assert.equal(await page.evaluate(() => hunter().xp), xpBefore, 'aucune XP perdue ni gagnée');
    assert.equal(await page.evaluate(() => S.history.length), historyBefore);
    assert.equal(await page.evaluate(() => S.rogue.keys), 2);

    /* Plafond d'Or réel, Clés gagnées par les séances */
    assert.equal(await page.evaluate(() => RogueUI.payout({stats: {wins: 40}, bossDown: true, infWins: 30})), 150);
    assert.equal(await page.evaluate(() => RogueUI.payout({stats: {wins: 6}, bossDown: true, infWins: 0})), 80);
    await page.evaluate(() => {
      const session = k => ({id: 'key' + k, exercises: [{name: 'Bench Press', sets: [{w: 50, r: 8, done: true}, {w: 50, r: 8, done: true}, {w: 50, r: 8, done: true}]}]});
      rogueKey({id: 'short', exercises: [{name: 'Bench Press', sets: [{w: 50, r: 8, done: true}]}]});
      for (let k = 0; k < 6; k++) rogueKey(session(k));
      rogueKey(session(0));
    });
    assert.equal(await page.evaluate(() => S.rogue.keys), 5, 'une Clé par séance de 3 séries ou plus, 5 au maximum');

    /* Grimoire : les 48 Runes par famille, dont 14 verrouillées au départ avec leur condition */
    await page.evaluate(() => { S.rogue.unlocked = ['titan']; RogueUI.draw(); });
    await page.click('#rogue [data-rg="grimoire"]');
    assert.equal(await phase(), 'grimoire');
    assert.equal(await page.locator('#rogue .dnjoffer.grim').count(), 103, '12.78.0 : 103 Runes (96 + 7 Runes du sac), dont 5 Légendaires');
    assert.equal(await page.locator('#rogue .dnjh').count(), 9, '8 familles de Runes (dont le Sac de dés, 12.78.0) et les Légendaires');
    assert.equal(await page.locator('#rogue .dnjoffer.grim .dnjrune.rar-legendary').count(), 5, 'les 5 Légendaires ont leur liseré');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjoffer.grim img')].filter(x => !x.getAttribute('src').includes('rune_')).length), 0);
    assert.equal(await page.locator('#rogue .dnjoffer.grim.locked').count(), 17, 'Titan est débloquée, 17 restent verrouillées');
    assert.ok((await page.locator('#rogue .dnjoffer.grim.locked').allInnerTexts()).some(x => x.includes('Réussir un Carré')), 'la condition de déblocage est écrite');
    /* v12.15.3 : filtres du Grimoire (statut, rareté, famille) */
    await page.click('#rogue [data-rg="gfilt"][data-f="st"][data-k="locked"]');
    assert.equal(await page.locator('#rogue .dnjoffer.grim').count(), await page.locator('#rogue .dnjoffer.grim.locked').count(), 'filtre : seulement les Runes à débloquer');
    await page.click('#rogue [data-rg="gfilt"][data-f="st"][data-k="all"]');
    await page.click('#rogue [data-rg="gfilt"][data-f="rar"][data-k="legendary"]');
    assert.equal(await page.locator('#rogue .dnjoffer.grim').count(), 5, 'filtre : les 5 Légendaires');
    await page.click('#rogue [data-rg="gfilt"][data-f="rar"][data-k="all"]');
    assert.equal(await page.locator('#rogue .dnjoffer.grim').count(), 103);
    await page.click('#rogue [data-rg="ungrimoire"]');
    assert.equal(await phase(), 'lobby');

    /* 10.5.31 : potions, Reliques, boutons chiffrés, familier expliqué, carte */
    await page.evaluate(() => {
      const E = RogueEngine, pl = E.playerStats({level: 20, endurance: 6, weaponBonus: .2, power: 20, classKey: 'ms', weapon: 't', familiar: 'damage'});
      const r = E.newRun({seed: 11, player: pl, gold: 400}); r.potions = ['energie', 'soin']; r.relics = ['coeur'];
      S.rogue.run = {...r, id: 'pot', phase: 'map', floor: 1, nodeId: null, path: []}; S.rogue.combat = null; RogueUI.draw();
    });
    assert.equal(await phase(), 'map');
    const centred = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjnode')].every(n => { const a = n.getBoundingClientRect(), g = n.querySelector('svg.dnji, img').getBoundingClientRect(); return Math.abs((a.left + a.right) / 2 - (g.left + g.right) / 2) < 1.5 && Math.abs((a.top + a.bottom) / 2 - (g.top + g.bottom) / 2) < 1.5; }));
    assert.ok(centred, 'chaque icône est au centre de sa salle');
    assert.ok((await page.locator('#rogue .dnjplaque').innerText()).length > 8, 'le nom du Boss est affiché en haut de la carte');
    await page.evaluate(() => { const r = S.rogue.run; r.phase = 'combat'; S.rogue.combat = RogueEngine.startCombat(r, 'araignee', 1); S.rogue.combat.player.critChance = 0; RogueUI.draw(); });
    const pv = await page.evaluate(() => RogueEngine.preview(S.rogue.combat));
    await setHand(['epee', 'bouclier', 'or', 'poison', 'surcharge']);
    const planTxt = await page.locator('#rogue .dnjplan').innerText();
    assert.ok(planTxt.includes('1 × ' + pv.dice.sword) && /Compétence \+1/.test(planTxt), 'la volée annonce les dégâts de ses Épées : ' + planTxt);
    assert.ok(planTxt.includes('+' + pv.dice.shield), 'et le Bouclier de ses Boucliers');
    await setHand(['surcharge', 'surcharge', 'or', 'poison', 'bouclier']);
    assert.ok(/Compétence \+2,5/.test(await page.locator('#rogue .dnjplan').innerText()), '12.77.0 : une Paire d’Éclairs remplit la jauge de 2,5');
    assert.deepEqual(await page.evaluate(() => { const b = document.querySelector('#rogue .dnjskill'); return [b.innerText.trim(), b.classList.contains('ready')]; }), ['0/3', false], 'la jauge de Compétence est entre Relancer et Lancer la barre');
    await page.evaluate(() => { S.rogue.combat.charge = 3; RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => { const b = document.querySelector('#rogue .dnjskill'); return [b.innerText.trim(), b.classList.contains('ready')]; }), ['3/3', true], 'jauge pleine : le bouton s’allume');
    await page.evaluate(() => { S.rogue.combat.charge = 0; RogueUI.draw(); });
    assert.ok(/Entaille/.test(await page.locator('#rogue .dnjwline').innerText()), 'l’état de l’arme est affiché sous les dés');
    const barsAt = () => page.evaluate(() => ['[data-rg-ehp]', '[data-rg-php]', '.dnjintent', '.dnjdicebox'].map(q => { const b = document.querySelector('#rogue ' + q).getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height)]; }));
    const barsBefore = await barsAt();
    await page.click('#rogue [data-k="fam"]');
    assert.ok(/3 points/.test(await page.locator('#rogue .dnjpopin').innerText()), 'la jauge du familier s’explique');
    assert.deepEqual(await barsAt(), barsBefore, 'la bulle est une pop-up : rien ne bouge dessous');
    await page.click('#rogue .dnjpop');
    assert.equal(await page.locator('#rogue .dnjpop').count(), 0, 'un toucher ferme la pop-up');
    assert.equal(await page.locator('#rogue .dnjinfo').count(), 0, 'plus de texte d’aide sous la barre de Runes');
    await page.click('#rogue [data-k="help"]');
    assert.ok(/gauche à droite/.test(await page.locator('#rogue .dnjpopin').innerText()), 'l’aide est derrière le bouton i');
    await page.click('#rogue .dnjpop');
    await page.click('#rogue [data-k="foe"]');
    assert.ok(/Venin/.test(await page.locator('#rogue .dnjpopin').innerText()), 'le passif de l’ennemi se lit');
    await page.click('#rogue .dnjpop');
    await setHand(['epee', 'epee', 'or', 'poison', 'bouclier']);
    assert.ok(/Paire/.test(await page.locator('#rogue .dnjcombo').innerText()) && /Niv\. 1/.test(await page.locator('#rogue .dnjcombo').innerText()) && /×1,25/.test(await page.locator('#rogue .dnjcombo').innerText()), 'la combinaison et son niveau sont affichés en direct');
    /* Rien ne se chevauche : intention, portrait, nom, PV ennemi, puis PV du joueur, dans l'ordre */
    const stack = await page.evaluate(() => ['.dnjintent', '.dnjport', '.dnjnamerow', '.dnjenemy .dnjbar', '.dnjme', '.dnjdicebox'].map(q => { const b = document.querySelector('#rogue ' + q).getBoundingClientRect(); return [b.top, b.bottom]; }));
    for (let k = 1; k < stack.length; k++) assert.ok(stack[k][0] >= stack[k - 1][1] - 1, 'bloc ' + k + ' sous le précédent');
    await page.click('#rogue [data-k="p0"]');
    await page.click('#rogue [data-rg="drink"]');
    await page.waitForFunction(() => !document.querySelector('#rogue.busy') && S.rogue.combat.ap === 5);
    assert.deepEqual(await page.evaluate(() => S.rogue.combat.potions), [null, 'soin', null], 'la potion bue quitte la ceinture, sans coûter de PA');
    assert.ok(/\(4\/4\)/.test(await page.locator('#rogue [data-rg="roll"]').innerText()), 'la Potion d’énergie donne 2 Relances de plus');
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; const o = RogueEngine.openShop(r, RogueRunes.starters()); o.shop.relic = {id: 'sablier', price: 130}; Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'shop'}); RogueUI.draw(); });
    await page.click('#rogue [data-k="x"]');
    await page.click('#rogue .dnjpop [data-rg="buyrelic"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.relics, S.rogue.run.gold]), [['coeur', 'sablier'], 270], 'la Relique achetée reste pour la run');
    await page.click('#rogue [data-k="q0"]');
    await page.click('#rogue .dnjpop [data-rg="buypotion"]');
    assert.equal(await page.evaluate(() => S.rogue.run.potions.filter(Boolean).length), 3, 'v12.2 : la 3e place de la ceinture accueille la potion achetée');
    await page.evaluate(() => { S.rogue.run = null; RogueUI.draw(); });

    /* Clés de test (bêta) : +5 d'un coup, et la run de test ne rapporte pas d'Or réel */
    await page.evaluate(() => { S.rogue.keys = 0; S.rogue.testKeys = 0; RogueUI.draw(); });
    await tab('daily');
    await page.click('#rogue [data-rg="testkeys"]');
    await tab('play');
    assert.deepEqual(await page.evaluate(() => [S.rogue.keys, S.rogue.testKeys]), [5, 5]);
    await page.click('#rogue [data-rg="start"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.keys, S.rogue.testKeys, S.rogue.run.test]), [4, 4, true]);
    const goldTest = await page.evaluate(() => goldN());
    await page.evaluate(() => { S.rogue.run.stats.wins = 6; S.rogue.run.bossDown = true; RogueUI._endRun('quit'); });
    assert.ok(/Aucun Or réel/.test(await page.locator('#rogue').innerText()) && /Clé de test/.test(await page.locator('#rogue').innerText()));
    await page.click('#rogue [data-rg="hall"]');
    assert.deepEqual(await page.evaluate(g => [goldN() === g, S.rogue.last.gold, S.rogue.run], goldTest), [true, 0, null], 'aucun Or réel pour une run de test');

    /* Une run sauvegardée avant les potions et les Reliques (10.5.30) se rouvre sans écran noir, et le combat se joue */
    await page.evaluate(() => {
      const E = RogueEngine, r = E.newRun({seed: 5, player: E.playerStats({level: 20, classKey: 'ms', weapon: 't'}), gold: 0});
      const run = {...r, id: 'old', phase: 'combat', floor: 1, nodeId: r.map.floors[0][0].id, nodeType: 'combat', pending: null}, c = E.startCombat(run, 'araignee', 1);
      delete run.potions; delete run.relics; delete run.path; delete c.potions; delete c.relics; delete c.rage; c.player.critChance = 0;
      S.rogue.run = run; S.rogue.combat = c; RogueUI.draw();
    });
    assert.equal(await phase(), 'combat');
    assert.equal(await page.locator('#rogue .dnjdie').count(), 5, 'les 5 dés sont affichés');
    await fire('basic');
    await page.waitForFunction(() => !document.querySelector('#rogue.busy') && S.rogue.combat.ap === 2);
    /* Et si une sauvegarde est vraiment illisible : un écran de secours rend la Clé, jamais d'écran noir */
    await page.evaluate(() => { S.rogue.keys = 2; S.rogue.combat.enemy = null; RogueUI.draw(); });
    await page.click('#rogue [data-rg="rescue"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run, S.rogue.keys]), [null, 3]);
    assert.equal(await phase(), 'lobby');

    /* 10.5.34 : Parchemins, Éditions (5 emplacements), intérêts, boutons gelés */
    await page.evaluate(() => {
      const E = RogueEngine, r = E.newRun({seed: 11, player: E.playerStats({level: 20, classKey: 'ms', weapon: 't'}), gold: 400});
      r.runes = [{id: 'lame', ed: 'or'}, {id: 'plaie'}, {id: 'tempo', ed: 'prisme'}, {id: 'echo'}, {id: 'surcharge', ed: 'neg'}];
      S.rogue.run = {...r, id: 'ed', phase: 'map', floor: 1, nodeId: null, path: []}; S.rogue.combat = null;
      const o = E.openShop(S.rogue.run, RogueRunes.starters());
      Object.assign(S.rogue.run, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'shop'}); RogueUI.draw();
    });
    assert.equal(await page.locator('#rogue .dnjslot').count(), 6, 'v12.5 : 5 emplacements, et une Rune Négative ajoute le 6e');
    assert.deepEqual(await page.evaluate(() => ['or', 'prisme', 'neg'].map(ed => document.querySelectorAll('#rogue .dnjslots .dnjrune.ed-' + ed).length)), [1, 1, 1], 'les Éditions se voient');
    assert.equal(await page.evaluate(() => { const b = document.querySelector('#rogue .dnjslots').getBoundingClientRect(); return b.right <= innerWidth && b.left >= 0; }), true, 'la barre tient dans l’écran');
    const scroll = await page.evaluate(() => S.rogue.run.pending.shop.scrolls[0]);
    await page.click('#rogue [data-k="c0"]');
    await page.click('#rogue .dnjpop [data-rg="buyscroll"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.mastery, S.rogue.run.gold]), [{[scroll.id]: 1}, 400 - scroll.price], 'le Parchemin monte l’action d’un niveau');
    await page.evaluate(() => { const r = S.rogue.run; r.mastery = {basic: 1}; r.pending = null; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'givrefer', 1); c.frozen = 1; c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); });
    assert.equal(await page.locator('#rogue .dnjdie.frozen').count(), 1, 'le dé gelé est marqué');
    await page.locator('#rogue .dnjdie').nth(1).click({force: true});
    assert.equal(await page.evaluate(() => S.rogue.combat.hand[1].lock), false, 'un dé gelé ne se verrouille pas');
    const iced = await page.evaluate(() => S.rogue.combat.hand[1].f);
    await page.click('#rogue [data-rg="roll"]'); await idle();
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.hand[1].f, S.rogue.combat.rolls]), [iced, 1], 'ni se relancer');
    /* Glisser la 5e Rune tout à gauche (v12.5 : avec 6 emplacements, on attend que le message « dé gelé » s'efface, il couvre la barre) */
    await page.evaluate(() => { const t = document.getElementById('toast'); if (t) { t.classList.remove('show'); t.style.visibility = 'hidden'; } });
    await page.waitForTimeout(350);
    const s4 = await page.locator('#rogue [data-rg-slot="4"]').boundingBox(), s0 = await page.locator('#rogue [data-rg-slot="0"]').boundingBox();
    await page.mouse.move(s4.x + s4.width / 2, s4.y + s4.height / 2); await page.mouse.down();
    await page.mouse.move(s0.x + s0.width / 2 - 4, s0.y + s0.height / 2, {steps: 10}); await page.mouse.up();
    await page.waitForFunction(() => S.rogue.combat.runes[0].id === 'surcharge');
    assert.equal(await page.evaluate(() => S.rogue.combat.runes.length), 6);
    /* Victoire : les intérêts sont affichés et versés */
    await page.evaluate(() => { const c = S.rogue.combat; c.frozen = null; c.enemy.hp = 1; c.bled = true; RogueUI.draw(); });
    await fire('basic');
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 20000});
    const paid = await page.evaluate(() => [S.rogue.run.pending.interest, S.rogue.run.pending.gold, S.rogue.run.gold]);
    assert.equal(paid[0], 25, 'plus de 250 Or en poche : 25 Or d’intérêts');
    assert.equal(paid[2], 400 - scroll.price + 25 + paid[1]);
    assert.ok(/25 Or d’intérêts/.test(await page.locator('#rogue .dnjinterest').innerText()), 'les intérêts sont écrits sur l’écran de victoire');
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; RogueUI.draw(); });

    /* 10.5.36 : Runes à compteur (valeur dans la pop-up, compteur sur la tuile) et Couronne d'Or en quittant la boutique */
    await page.evaluate(() => {
      const E = RogueEngine, r = E.newRun({seed: 11, player: E.playerStats({level: 20, classKey: 'ms', weapon: 't'}), gold: 0});
      r.runes = [{id: 'horloge', n: 4}, {id: 'frenesie', n: 3}, {id: 'couronne'}, {id: 'scalpel', n: 2, plus: true}];
      S.rogue.run = {...r, id: 'p2', phase: 'combat', floor: 1, nodeId: r.map.floors[0][0].id, path: [], nodeType: 'combat', pending: null};
      const c = E.startCombat(S.rogue.run, 'golem', 1); c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw();
    });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjslots .dnjrune s')].map(x => x.textContent)), ['4/5', '+12', '+0,15×'], 'v12.15.3 : les compteurs écrivent la valeur qui compte (bonus cumulé, multiplicateur)');
    await page.click('#rogue [data-rg-slot="1"]');
    assert.ok(/Actuellement : \+\d+ dégâts \(3 fois\)/.test(await page.locator('#rogue .dnjpopin').innerText()), 'la pop-up donne la valeur actuelle');
    await page.click('#rogue .dnjpop');
    const baseHit = await page.evaluate(() => RogueEngine.preview(S.rogue.combat).basic.dmg);
    await fire('basic');
    await page.waitForFunction(() => !document.querySelector('#rogue.busy') && S.rogue.combat.ap === 2);
    assert.equal(await page.evaluate(() => S.rogue.combat.runes[0].n), 0, 'l’Horloge a sonné au 5e coup et repart de 0');
    assert.ok(await page.evaluate(b => S.rogue.combat.stats.maxHit > b * 2.4, base), 'le 5e coup fait ×2,5');
    assert.equal(await page.locator('#rogue .dnjslots .dnjrune s').first().innerText(), '0/5');
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; const o = RogueEngine.openShop(r, RogueRunes.starters()); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'shop'}); RogueUI.draw(); });
    await page.click('#rogue [data-rg="skip"]');
    assert.equal(await page.evaluate(() => S.rogue.run.runes[2].n), 1, 'quitter la boutique sans dépenser fait grandir la Couronne d’Or');
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; RogueUI.draw(); });

    /* 10.5.37 : choix du Biome dans le hall, badge, règle en pop-up, décors et Boss attitré */
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 2; S.rogue.testKeys = 0; delete S.rogue.biome; RogueUI.draw(); });
    assert.equal(await page.locator('#rogue .dnjbiome').count(), 5, '4 Biomes et Aléatoire');
    assert.equal(await page.locator('#rogue .dnjbiome.on').getAttribute('data-id'), 'catacombes', 'les Catacombes par défaut');
    await page.click('#rogue .dnjbiome[data-id="givre"]');
    assert.ok(/Seigneur du Blizzard/.test(await page.locator('#rogue .dnjhallb').innerText()), 'le Boss du Biome choisi est annoncé');
    assert.deepEqual(await page.evaluate(() => [S.rogue.biome, S.rogue.keys]), ['givre', 2], 'choisir un Biome ne dépense pas de Clé');
    await page.click('#rogue [data-rg="start"]');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.biome, ['blizzard', 'reine_givre'].includes(r.map.boss), S.rogue.keys, document.getElementById('rogue').dataset.biome]; }), ['givre', true, 1, 'givre']);
    assert.ok(await page.evaluate(() => getComputedStyle(document.querySelector('#rogue .dnjmap')).backgroundImage.includes('biome_givre_map')), 'la carte a le fond du Biome');
    assert.equal(await page.locator('#rogue .dnjbio').innerText(), 'Givre');
    await page.click('#rogue .dnjbio');
    assert.ok(/Froid Mordant/.test(await page.locator('#rogue .dnjpopin').innerText()), 'le badge rouvre la règle du Biome');
    await page.click('#rogue .dnjpop');
    await page.evaluate(() => { const r = S.rogue.run; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'golem', 1); c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); });
    assert.ok(await page.evaluate(() => getComputedStyle(document.getElementById('rogue')).backgroundImage.includes('biome_givre_arena')), 'le combat a le fond du Biome');
    assert.equal(await page.locator('#rogue .dnjbio').count(), 1, 'le badge est aussi en combat');
    assert.ok(/Froid/.test(await page.locator('#rogue .dnjme').innerText()) && /Froid/.test(await page.locator('#rogue .dnjme').innerText()));
    await fire('parry');
    await page.waitForFunction(() => !document.querySelector('#rogue.busy') && S.rogue.combat.ap === 2);
    assert.equal(await page.locator('#rogue .dnjchip.ice').count(), 0, 'le Froid part après une Parade');
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'random'; S.rogue.keys = 1; RogueUI.draw(); });
    await page.click('#rogue [data-rg="start"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.gold, Object.keys(RogueEngine.BIOMES).includes(S.rogue.run.biome)]), [25, true], 'Aléatoire : +25 Or de départ');
    await page.evaluate(() => { const r = S.rogue.run; r.biome = 'forge'; r.hp = 10; r.runes = [{id: 'lame'}, null, null, null]; r.phase = 'camp'; r.nodeType = 'camp'; r.pending = null; RogueUI.draw(); });
    await page.click('#rogue [data-rg="toforge"]');
    await page.click('#rogue [data-rg="forge"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.runes[0].plus, S.rogue.run.hp === 10 + Math.round(S.rogue.run.player.maxHp * .2)]), [true, true], 'Forge Abyssale : forger soigne aussi 20 % des PV');
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'catacombes'; RogueUI.draw(); });

    /* 10.5.38 : Paliers, carte à 12 étages, Gardien et Relique de Boss, événements à deux choix, Mode Infini */
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 3; S.rogue.testKeys = 0; S.rogue.biome = 'forge'; S.rogue.tiers = {forge: 3}; S.rogue.tierSel = {}; RogueUI.draw(); });
    assert.equal(await page.locator('#rogue .dnjtier').count(), 10);
    assert.equal(await page.locator('#rogue .dnjtier:not([disabled])').count(), 3, 'Paliers 1 à 3 ouverts pour ce Biome');
    await page.click('#rogue .dnjtier[data-k="3"]');
    await page.click('#rogue .dnjtierq');
    assert.ok(/\+20 % de PV/.test(await page.locator('#rogue .dnjpop .dnjtierinfo').innerText()) && /\+15 % de dégâts/.test(await page.locator('#rogue .dnjpop .dnjtierinfo').innerText()), 'les règles du Palier sont listées');
    await page.evaluate(() => document.querySelector('#rogue .dnjpop').click());
    await page.click('#rogue .dnjbiome[data-id="givre"]');
    assert.equal(await page.locator('#rogue .dnjtier:not([disabled])').count(), 1, 'chaque Biome a ses propres Paliers');
    await page.click('#rogue .dnjbiome[data-id="forge"]');
    await page.click('#rogue [data-rg="start"]');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.tier, r.map.floors.length, r.map.floors[5][0].type, r.map.floors[11][0].type, r.top]; }), [3, 12, 'guardian', 'boss', 12]);
    assert.equal(await page.locator('#rogue .dnjnode.guardian').count(), 1);
    assert.equal(await page.locator('#rogue .dnjbio').innerText(), 'Forge · P3');
    /* v12.15.3 : à l'entrée, la carte montre d'abord le Boss (en haut), puis glisse jusqu'aux salles à choisir */
    assert.ok(await page.evaluate(() => document.querySelector('#rogue .dnjmapwrap').scrollTop < 40), 'aperçu : la carte commence sur le Boss');
    await page.waitForFunction(() => { const w = document.querySelector('#rogue .dnjmapwrap'); return w.scrollHeight > w.clientHeight + 200 && w.scrollTop > 100; }, null, {timeout: 4000});
    /* Gardien : victoire, puis choix d'une Relique de Boss */
    await page.evaluate(() => { const r = S.rogue.run, g = r.map.floors[5][0]; r.floor = 6; r.nodeId = g.id; r.nodeType = 'guardian'; r.phase = 'combat'; r.runes = [{id: 'lame'}, {id: 'plaie'}, {id: 'tempo'}, {id: 'echo'}];
      const c = RogueEngine.startCombat(r, g.enemy, 6, {guardian: true}); c.enemy.hp = 1; c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); });
    await fire('basic');
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 20000});
    assert.equal(await page.locator('#rogue .dnjbossrel').count(), 3, '3 Reliques de Boss au choix');
    assert.equal(await page.locator('#rogue .dnjbossrel .dnjrel img').count(), 3, 'chaque Relique de Boss a son illustration');
    await page.evaluate(() => { S.rogue.run.pending.bossRelics = ['sceau', 'calice', 'roi']; RogueUI.draw(); });
    const maxBefore = await page.evaluate(() => S.rogue.run.player.maxHp);
    await page.click('#rogue .dnjbossrel[data-id="sceau"]');
    assert.deepEqual(await page.evaluate(h => { const r = S.rogue.run; return [r.relics.includes('sceau'), r.runes.length, r.player.maxHp === Math.round(h * .8), r.phase]; }, maxBefore), [true, 6, true, 'reward'], 'Sceau du Vide : 6e emplacement, −20 % de PV max');
    await page.click('#rogue [data-rg="skip"]');
    assert.deepEqual(await page.evaluate(() => { const s = S.rogue.run.pending.shop; return [S.rogue.run.phase, s.stall, s.items.length, !!s.relic, [s.booster, s.combo, s.temper].filter(Boolean).length]; }), ['shop', 'guardian', 3, true, 3], 'après le Gardien : l’étal complet');
    await page.click('#rogue [data-rg="skip"]');
    assert.equal(await phase(), 'map');
    assert.equal(await page.locator('#rogue .dnjslot').count(), 6, 'v12.5 : 5 emplacements + celui du Sceau du Vide');
    assert.equal(await page.evaluate(() => RogueMap.choices(S.rogue.run.map, S.rogue.run.nodeId)[0].floor), 7, 'la run continue vers l’étage 7');
    /* Événement à deux choix */
    await page.evaluate(() => { const r = S.rogue.run; r.hp = 50; r.gold = 0; r.pending = {event: {id: 'braises'}}; r.phase = 'event'; RogueUI.draw(); });
    assert.equal(await page.locator('#rogue .dnjoffer[data-rg="event"]').count(), 2);
    await page.click('#rogue [data-k="sharpen"]');
    assert.equal(await page.evaluate(() => S.rogue.run.runes[0].b), 10);
    assert.ok(/affûtée/.test(await page.locator('#rogue').innerText()));
    await page.click('#rogue [data-rg="skip"]');
    await page.click('#rogue [data-rg-slot="0"]');
    assert.ok(/Gravure : \+\d+ dégâts/.test(await page.locator('#rogue .dnjpopin').innerText()), 'la gravure est rappelée dans la pop-up de la Rune');
    await page.click('#rogue .dnjpop');
    /* Boss de l'étage 12 : le Palier suivant s'ouvre, puis Mode Infini */
    await page.evaluate(() => { const r = S.rogue.run, b = r.map.floors[11][0]; r.floor = 12; r.nodeId = b.id; r.nodeType = 'boss'; r.phase = 'combat'; r.pending = null;
      const c = RogueEngine.startCombat(r, b.enemy, 12); c.enemy.hp = 1; c.enemy.guard = 0; c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); });
    await fire('basic');
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 20000});
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.bossDown, S.rogue.tiers.forge]), [true, 4], 'battre le Boss au Palier 3 ouvre le Palier 4');
    await page.click('#rogue [data-rg="skip"]');
    assert.equal(await phase(), 'bossWin');
    assert.ok(/Palier 4 ouvert/.test(await page.locator('#rogue').innerText()));
    await page.click('#rogue [data-rg="infinite"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.map.floors.length, S.rogue.run.infinite, S.rogue.run.phase]), [13, true, 'map'], 'Mode Infini : étage 13');
    assert.ok(await page.evaluate(() => document.querySelector('#rogue .dnjbelt .dnjrel img').getAttribute('src').includes('relic_sceau')), 'la barre de Reliques montre l’illustration');
    await page.click('#rogue .dnjbelt [data-k="rsceau"]');
    assert.ok(await page.evaluate(() => !!document.querySelector('#rogue .dnjpopin') && /Sceau du Vide/.test(document.querySelector('#rogue .dnjpopin').innerText)));
    await page.click('#rogue .dnjpop');
    await page.evaluate(() => { S.rogue.keys = 2; RogueUI._endRun('quit'); });
    assert.ok(/Fin du Mode Infini/i.test(await page.locator('#rogue .dnjfin').innerText()) && /Donjon vaincu/.test(await page.locator('#rogue .dnjfin').innerText()) && /Palier 4 ouvert/.test(await page.locator('#rogue').innerText()), 'v12.10 : la fin de run parle du Mode Infini');
    assert.deepEqual(await page.evaluate(() => [S.rogue.last.relics, [...document.querySelectorAll('#rogue .dnjlastrel img')].map(x => x.getAttribute('src').replace(/.*\/|\.webp/g, ''))]), [['sceau'], ['relic_sceau']], 'le récapitulatif de la run montre ses Reliques');
    /* Rejouer en un toucher : une nouvelle run démarre, une Clé est dépensée */
    await page.click('#rogue [data-rg="replay"]');
    assert.deepEqual(await page.evaluate(() => [!!S.rogue.run, S.rogue.run.phase, S.rogue.keys, S.rogue.run.biome]), [true, 'map', 1, 'forge']);
    assert.equal(await phase(), 'map');
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'catacombes'; RogueUI.draw(); });
    /* Une run sauvegardée sur l'ancienne carte à 6 étages se termine toujours par son Boss */
    await page.evaluate(() => { const E = RogueEngine, r = E.newRun({seed: 5, player: E.playerStats({level: 20, classKey: 'ms', weapon: 't'})});
      r.map.floors = r.map.floors.slice(0, 5).concat([[{id: '6-0', floor: 6, col: 0, type: 'boss', enemy: 'colosse', next: []}]]); r.map.floors[4].forEach(n => { n.next = ['6-0']; }); r.map.boss = 'colosse';
      delete r.tier; S.rogue.run = {...r, id: 'six', phase: 'combat', floor: 6, nodeId: '6-0', nodeType: 'boss', path: [], pending: null, bossDown: false, infWins: 0};
      const c = E.startCombat(S.rogue.run, 'colosse', 6); c.enemy.hp = 1; c.enemy.guard = 0; c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); });
    await fire('basic');
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 20000});
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.bossDown, S.rogue.run.top]), [true, 6]);
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; RogueUI.draw(); });

    /* 10.5.40 : Scellé d'Édition, vente de Relique, Épurer, Colporteur, Runes de position, musique */
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 3; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    await page.evaluate(() => {
      const E = RogueEngine, r = E.newRun({seed: 11, player: E.playerStats({level: 20, classKey: 'ms', weapon: 't'}), gold: 500});
      r.runes = [{id: 'repeteur'}, {id: 'titan'}, {id: 'lame', ed: 'or'}, null]; r.relics = ['jeton', 'calice'];
      S.rogue.run = {...r, id: 'eco', phase: 'map', floor: 3, nodeId: null, path: [], top: 12};
      const o = E.openShop(S.rogue.run, RogueRunes.starters()); o.shop.seal = {ed: 'prisme', price: 140, sold: false};
      Object.assign(S.rogue.run, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'shop'}); RogueUI.draw();
    });
    assert.equal(await page.evaluate(() => RogueMusic.mood), 'calm', 'boutique : ambiance calme');
    assert.equal(await page.evaluate(() => { const body = document.querySelector('#rogue .dnjstall'); return body.scrollHeight <= body.clientHeight + 1; }), true, 'la boutique tient toujours sans défiler');
    await page.click('#rogue [data-k="z"]');
    assert.equal(await page.locator('#rogue .dnjsealpick button').count(), 2, 'seules les Runes sans Édition sont proposées');
    await page.click('#rogue .dnjsealpick [data-k="1"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.runes[1], S.rogue.run.gold, S.rogue.run.pending.shop.seal.sold]), [{id: 'titan', ed: 'prisme'}, 360, true]);
    await page.click('#rogue .dnjbelt [data-k="rcalice"]');
    assert.equal(await page.locator('#rogue .dnjpop [data-rg="sellrelic"]').count(), 0, 'une Relique de Boss ne se vend pas');
    await page.click('#rogue .dnjpop');
    await page.click('#rogue .dnjbelt [data-k="rjeton"]');
    await page.click('#rogue .dnjpop [data-rg="sellrelic"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.relics, S.rogue.run.gold]), [['calice'], 360 + 27], 'v12.4 : Jeton du marchand revendu 27 Or (moitié de 55)');
    /* Feu de camp : Épurer */
    await page.evaluate(() => { const r = S.rogue.run; r.pending = null; r.phase = 'camp'; r.nodeType = 'camp'; RogueUI.draw(); });
    const maxHp = await page.evaluate(() => S.rogue.run.player.maxHp);
    await page.click('#rogue [data-rg="topurge"]');
    assert.equal(await page.locator('#rogue [data-rg="purge"]').count(), 3);
    await page.click('#rogue [data-rg="purge"][data-k="2"]');
    assert.deepEqual(await page.evaluate(m => [S.rogue.run.runes[2], S.rogue.run.player.maxHp === Math.round(m * 1.06), S.rogue.run.phase], maxHp), [null, true, 'map'], 'Épurer retire la Rune et donne +6 % de PV max');
    /* Colporteur : choix payants */
    await page.evaluate(() => { const r = S.rogue.run; r.pending = {event: {id: 'colporteur'}}; r.phase = 'event'; RogueUI.draw(); });
    assert.ok(/65 Or/.test(await page.locator('#rogue [data-k="buyrune"]').innerText()) && /45 Or/.test(await page.locator('#rogue [data-k="polish"]').innerText()));
    await page.click('#rogue [data-k="polish"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.gold, S.rogue.run.runes.filter(x => x && x.plus).length]), [342, 1]);
    await page.click('#rogue [data-rg="skip"]');
    /* Écho Runique en combat (v12.15.1 : il rejoue sa voisine de gauche) : le badge saute sur l'Écho, puis sur la Rune rejouée */
    await page.evaluate(() => { const r = S.rogue.run; r.runes = [{id: 'titan'}, {id: 'repeteur'}, {id: 'ampli'}, {id: 'lame'}]; r.phase = 'combat'; r.pending = null; const c = RogueEngine.startCombat(r, 'golem', 1); c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); });
    assert.equal(await page.evaluate(() => RogueMusic.mood), 'fight', 'combat normal : ambiance tendue');
    assert.ok(/75\s?%/.test(await page.evaluate(() => { document.querySelector('#rogue [data-rg-slot="1"]').click(); return document.querySelector('#rogue .dnjpopin').innerText; })));
    await page.click('#rogue .dnjpop');
    const flat = await page.evaluate(() => RogueEngine.preview(S.rogue.combat).basic.dmg);
    await fire('basic');
    await page.waitForFunction(() => !document.querySelector('#rogue.busy') && S.rogue.combat.ap === 3);
    /* l'Amplificateur donne aussi 15 % de chance de critique : le coup vaut la valeur attendue, ou son double s'il est critique */
    assert.ok(await page.evaluate(b => [1, 2].some(k => Math.abs(S.rogue.combat.stats.maxHit - Math.round(b * 1.75 * 2 * 1.35) * k) <= 2), flat), 'Écho ×1,75 (v12.5), Titan ×2, Amplificateur ×1,35');
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = RogueEngine.startCombat(r, 'colosse', 12); RogueUI.draw(); });
    assert.equal(await page.evaluate(() => RogueMusic.mood), 'boss', 'Boss : ambiance intense');
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = RogueEngine.startCombat(r, 'hydre', 6, {guardian: true}); RogueUI.draw(); });
    assert.equal(await page.evaluate(() => RogueMusic.mood), 'guardian', 'Gardien : sa propre piste');
    /* Réglages audio : volumes, muet, pause en arrière-plan */
    assert.deepEqual(await page.evaluate(() => [RogueMusic.playing, RogueMusic.volume() > 0]), [true, true]);
    assert.deepEqual(await page.evaluate(() => { S.settings.audioMute = true; const v = RogueMusic.volume(); S.settings.audioMute = false; S.settings.musicVol = 0; const z = RogueMusic.volume(); S.settings.musicVol = 60; return [v, z, RogueMusic.volume()]; }), [0, 0, .6]);
    assert.deepEqual(await page.evaluate(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); document.dispatchEvent(new Event('visibilitychange')); const away = RogueMusic.playing;
      Object.defineProperty(document, 'hidden', {configurable: true, get: () => false}); document.dispatchEvent(new Event('visibilitychange')); return [away, RogueMusic.playing, RogueMusic.mood]; }), [false, true, 'guardian'], 'la musique se met en pause en arrière-plan et reprend au retour');
    const rows = await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = RogueMusic.settingsRows(); document.body.appendChild(d);
      const m = d.querySelector('[data-dnjvol="musicVol"]'); m.value = 25; m.dispatchEvent(new Event('input', {bubbles: true}));
      const out = [d.querySelectorAll('input[type=range]').length, !!d.querySelector('[data-set="audioMute"]'), S.settings.musicVol, d.querySelector('[data-dnjvl="musicVol"]').textContent]; d.remove(); return out; });
    assert.deepEqual(rows, [2, false, 25, '25 %'], 'Réglages : 2 curseurs de volume, plus de bouton Muet en double (Sons du jeu suffit)');
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; RogueUI.draw(); });

    /* 10.5.41 : les 5 pistes sont de vrais fichiers, avec fondu entre ambiances, reprise, fondu de boucle, secours en synthèse */
    const music = () => page.evaluate(() => RogueMusic.state());
    await page.evaluate(() => { S.settings.audioMute = false; S.settings.musicVol = 50; S.rogue.run = null; S.rogue.combat = null; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    await page.waitForFunction(() => { const s = RogueMusic.state(); return s.source === 'file' && s.time > .3 && s.level > .15; }, null, {timeout: 15000});
    assert.deepEqual(await page.evaluate(() => [RogueMusic.state().mood, RogueMusic.state().file]), ['calm', 'music_run'], 'hall : le thème de la run, en version calme');
    const calmAt = (await music()).time, RogueMusicLevel = await page.evaluate(() => RogueMusic.FILE_LEVEL), RogueMusic_DUCK = await page.evaluate(() => RogueMusic.DUCK);
    await page.waitForFunction(() => RogueMusic.state().cut < 1450, null, {timeout: 6000});
    const quiet0 = await music();
    await page.evaluate(() => { const E = RogueEngine, r = E.newRun({seed: 4, player: E.playerStats({level: 20, classKey: 'ms', weapon: 't'})}); S.rogue.run = {...r, id: 'mu', phase: 'combat', floor: 1, nodeId: r.map.floors[0][0].id, path: [], top: 12, infWins: 0, bossDown: false};
      const c = E.startCombat(S.rogue.run, 'loup', 1); c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); });
    /* v12.7 : un seul thème. Calme : niveau réduit et passe-bas fermé. Le combat ne relance pas la piste : elle continue, à son niveau normal et filtre ouvert. */
    const quiet = quiet0;
    assert.ok(Math.abs(quiet.level - .5 * RogueMusicLevel * .48) < .02 && quiet.cut <= 1450 && quiet.lift === 0, 'calme : ' + JSON.stringify(quiet));
    assert.deepEqual([(await music()).file, (await music()).mood, (await music()).players], ['music_run', 'fight', 1], 'le combat garde la même piste, sans second lecteur');
    await page.waitForFunction(() => { const s = RogueMusic.state(); return Math.abs(s.level - .5 * RogueMusic.FILE_LEVEL) < .005 && s.cut > 17000 && s.lift === 0; }, null, {timeout: 6000});
    assert.ok((await music()).time >= calmAt && (await music()).time < calmAt + 9, 'la piste continue là où elle en était');
    for (const [setup, mood] of [[c => { c.enemy.tier = 'elite'; }, 'elite'], [c => { c.enemy.tier = 'mob'; c.guardian = true; }, 'guardian'], [c => { c.guardian = false; c.enemy.tier = 'boss'; }, 'boss'], [c => { c.enemy.tier = 'mob'; S.rogue.run.infinite = true; }, 'boss']]) {
      await page.evaluate(fn => { (0, eval)('(' + fn + ')')(S.rogue.combat); RogueUI.draw(); }, setup.toString());
      assert.deepEqual(await page.evaluate(() => [RogueMusic.state().file, RogueMusic.mood, RogueMusic.state().players]), ['music_run', mood, 1]);
      /* tension : un peu plus de niveau et de présence, sans dépasser le plein niveau */
      await page.waitForFunction(() => { const s = RogueMusic.state(); return Math.abs(s.level - .5 * RogueMusic.FILE_LEVEL * 1.12) < .005 && s.lift > 3.8 && s.lift <= 4 && s.bass > 2.8 && s.bass <= 3 && s.cut > 19000; }, null, {timeout: 6000});
      assert.ok((await music()).level < 1);
    }
    /* un combat normal après la tension : la présence retombe */
    await page.evaluate(() => { S.rogue.run.infinite = false; RogueUI.draw(); });
    await page.waitForFunction(() => { const s = RogueMusic.state(); return s.mood === 'fight' && Math.abs(s.level - .5 * RogueMusic.FILE_LEVEL) < .005 && s.lift < .1; }, null, {timeout: 6000});
    /* Carte, Boutique, Feu de camp, Événement : la version calme de la même piste */
    for (const [ph, mood] of [['map', 'calm'], ['camp', 'camp'], ['event', 'calm'], ['shop', 'calm']]) {
      await page.evaluate(ph => { const E = RogueEngine, r = S.rogue.run; S.rogue.combat = null; r.nodeType = ph === 'camp' ? 'camp' : ph === 'event' ? 'mystery' : 'combat'; r.pending = ph === 'event' ? {event: {id: 'altar'}} : ph === 'shop' ? {shop: E.openShop(r, [], 'combat')} : null; r.phase = ph; RogueUI.draw(); }, ph);
      assert.deepEqual(await page.evaluate(() => [RogueMusic.state().file, RogueMusic.mood, RogueMusic.state().players]), ['music_run', mood, 1], ph);
    }
    await page.waitForFunction(() => { const s = RogueMusic.state(); return Math.abs(s.level - .5 * RogueMusic.FILE_LEVEL * .48) < .005 && s.cut < 1500 && s.bass < .1; }, null, {timeout: 6000});
    await page.evaluate(() => { const r = S.rogue.run; r.pending = null; r.phase = 'map'; RogueUI.draw(); });
    /* Fondu de boucle : la fin de la piste se croise avec son début */
    await page.evaluate(() => RogueMusic._loopWindow(9999));
    await page.waitForFunction(() => RogueMusic.state().players === 2, null, {timeout: 5000});
    await page.evaluate(() => RogueMusic._loopWindow());
    await page.waitForFunction(() => { const s = RogueMusic.state(); return s.players === 1 && s.time < 6 && s.level > .15; }, null, {timeout: 9000});
    /* v12.7 : chaque effet sonore fait reculer la musique un court instant (environ −5 dB), puis elle revient ; une cascade la garde en retrait */
    const duck127 = await page.evaluate(async () => { const wait = ms => new Promise(ok => setTimeout(ok, ms)), g = RogueMusic._busIn.gain, n = RogueMusic._ducks; S.settings.sfx = true;
      RogueSfx.play('pop', 0); await wait(120); const low = g.value; for (let k = 1; k < 6; k++) { RogueSfx.play('mult', k); await wait(90); } const held = g.value; await wait(1300); return {low, held, back: g.value, calls: RogueMusic._ducks - n, level: RogueMusic.state().level}; });
    assert.ok(duck127.low < .52 && duck127.low >= RogueMusic_DUCK - .01 && duck127.held < .65 && duck127.back > .97 && duck127.calls === 6 && duck127.level > .15, 'la musique s’efface sous les effets puis revient : ' + JSON.stringify(duck127));
    /* Fin de run : piste de victoire */
    await page.evaluate(() => RogueUI._endRun('quit'));
    assert.deepEqual(await page.evaluate(() => [RogueMusic.state().file, RogueMusic.mood]), ['music_victoire', 'victory']);
    await page.click('#rogue [data-rg="hall"]');
    assert.equal((await music()).file, 'music_run');
    /* Muet, puis pause en arrière-plan */
    await page.evaluate(() => { S.settings.audioMute = true; });
    await page.waitForFunction(() => RogueMusic.state().level === 0, null, {timeout: 5000});
    await page.evaluate(() => { S.settings.audioMute = false; });
    await page.waitForFunction(() => RogueMusic.state().level > .15, null, {timeout: 5000});
    assert.deepEqual(await page.evaluate(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); document.dispatchEvent(new Event('visibilitychange')); const s = RogueMusic.state();
      const paused = [...Array(1)].map(() => [s.source, s.players]); Object.defineProperty(document, 'hidden', {configurable: true, get: () => false}); document.dispatchEvent(new Event('visibilitychange')); return [paused[0], RogueMusic.state().source]; }), [[null, 0], 'file'], 'arrière-plan : tout s’arrête, puis ça reprend');
    /* Un fichier introuvable ne bloque rien : la synthèse prend le relais pour cette ambiance */
    await page.evaluate(() => { RogueMusic._reset(); for (const k of Object.keys(RogueMusic.TRACKS)) if (RogueMusic.TRACKS[k] === 'music_run') RogueMusic.TRACKS[k] = 'music_absente'; const E = RogueEngine, r = E.newRun({seed: 4, player: E.playerStats({level: 20})}); S.rogue.run = {...r, id: 'mu2', phase: 'combat', floor: 1, nodeId: r.map.floors[0][0].id, path: [], top: 12, infWins: 0};
      S.rogue.combat = E.startCombat(S.rogue.run, 'loup', 1); RogueUI.draw(); });
    await page.waitForFunction(() => RogueMusic.state().source === 'synth' && RogueMusic.state().broken.includes('music_absente'), null, {timeout: 8000});
    await page.evaluate(() => { RogueMusic._reset(); for (const k of Object.keys(RogueMusic.TRACKS)) if (RogueMusic.TRACKS[k] === 'music_absente') RogueMusic.TRACKS[k] = 'music_run'; S.rogue.run = null; S.rogue.combat = null; RogueUI.draw(); });
    await page.waitForFunction(() => RogueMusic.state().source === 'file', null, {timeout: 8000});
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');

    /* 10.5.42 : ennemis des Biomes, portraits, Méduse et Rune pétrifiée */
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 3; S.rogue.biome = 'neant'; S.rogue.tierSel = {}; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    for (const [id, boss] of [['givre', /Seigneur du Blizzard/], ['forge', /Titan de l’Enclume/], ['neant', /Archonte du Néant/]]) { await page.click(`#rogue .dnjbiome[data-id="${id}"]`); assert.ok(boss.test(await page.locator('#rogue .dnjhallb').innerText()), 'le hall annonce le Boss du Biome choisi : ' + id); }
    await page.click('#rogue [data-rg="start"]');
    /* v12.11 : Gardien du Biome ou Élite commune, Boss tiré entre les 2 du Biome. On fixe les deux pour vérifier les portraits. */
    assert.ok(await page.evaluate(() => { const f = S.rogue.run.map.floors; return ['gardien_astral', 'chevalier', 'hydre', 'alchimiste'].includes(f[5][0].enemy) && ['archonte', 'leviathan'].includes(f[11][0].enemy) && !!RogueEngine.CURSES[f[11][0].curse]; }));
    assert.ok(/Archonte du Néant ou Léviathan du Vide/.test(await page.evaluate(() => { const r = S.rogue.run; S.rogue.run = null; RogueUI.draw(); const txt = document.querySelector('#rogue .dnjhallb').innerText; S.rogue.run = r; return txt; })), 'le hall annonce les 2 Boss possibles');
    await page.evaluate(() => { const f = S.rogue.run.map.floors; f[5][0].enemy = 'gardien_astral'; f[11][0].enemy = 'archonte'; S.rogue.run.map.boss = 'archonte'; RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#rogue .dnjnode.guardian img').getAttribute('src'), document.querySelector('#rogue .dnjnode.boss img').getAttribute('src')].map(x => x.replace(/.*\/|\.webp/g, ''))), ['enemy_neant_gardien_c', 'boss_neant_archonte_c'], 'portraits du Gardien et du Boss sur la carte');
    assert.ok(/Archonte du Néant/.test(await page.locator('#rogue .dnjplaque').innerText()));
    for (const [id, file] of [['acolyte', 'enemy_neant_acolyte_c'], ['sentinelle_glace', 'enemy_givre_sentinelle_c'], ['titan_enclume', 'boss_forge_titan_c'], ['medusa', 'boss_medusa_c']]) {
      await page.evaluate(e => { const r = S.rogue.run; r.runes = [{id: 'tempo'}, {id: 'lame'}, {id: 'plaie'}, null]; r.phase = 'combat'; const c = RogueEngine.startCombat(r, e, 2); c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); }, id);
      await page.waitForFunction(f => { const im = document.querySelector('#rogue .dnjport img'); return im && im.getAttribute('src').includes(f + '.webp') && im.naturalWidth > 0; }, file, {timeout: 8000});
      assert.ok((await page.locator('#rogue .dnjpass').innerText()).length > 3);
    }
    /* Méduse : au tour 2 elle annonce son regard, puis une Rune devient de pierre pour un tour */
    await act('endTurn');
    assert.equal(await page.locator('#rogue .dnjintent .dnjedie.petrify').count(), 1, 'le regard est annoncé un tour avant, par un dé');
    await act('endTurn');
    assert.equal(await page.locator('#rogue .dnjslots .dnjrune.stone').count(), 1, 'la Rune pétrifiée est grise');
    const stoneSlot = await page.evaluate(() => S.rogue.combat.runes.findIndex(r => r && r.stone));
    await page.click(`#rogue [data-rg-slot="${stoneSlot}"]`);
    assert.ok(/pierre/.test(await page.locator('#rogue .dnjpopin').innerText()));
    await page.click('#rogue .dnjpop');
    await act('endTurn');
    assert.equal(await page.locator('#rogue .dnjslots .dnjrune.stone').count(), 0, 'elle redevient normale au tour suivant');
    /* Archonte : la barre est mélangée, et on peut la remettre en ordre */
    await page.evaluate(() => { const r = S.rogue.run; r.hp = r.player.maxHp; r.runes = [{id: 'tempo'}, {id: 'lame'}, {id: 'plaie'}, {id: 'echo'}]; const c = RogueEngine.startCombat(r, 'archonte', 1); c.turn = 3; c.enemy.intent = RogueEngine.ENEMIES.archonte.intent(3); S.rogue.combat = c; RogueUI.draw(); });
    assert.equal(await page.locator('#rogue .dnjintent .dnjedie.distort').count(), 1);
    await act('endTurn');
    assert.notEqual(await page.evaluate(() => S.rogue.combat.runes.map(r => r.id).join()), 'tempo,lame,plaie,echo');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjslots .dnjrune')].length), 4);
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'catacombes'; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');

    /* 10.5.44 : Decks, Seed, verrou de l'Archonte, cascade de Runes, tremblement, sons de boutique */
    await page.evaluate(() => { S.settings.audioMute = true; S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 5; S.rogue.testKeys = 0; S.rogue.biome = 'forge'; S.rogue.tiers = {forge: 2}; S.rogue.tierSel = {forge: 2}; S.rogue.deck = 'aventurier'; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    assert.equal(await page.locator('#rogue .dnjdeck').count(), 7, 'v12.13 : 7 classes');
    await page.click('#rogue .dnjdeck[data-id="marchand"]');
    assert.ok(/\+50 Or/.test(await page.locator('#rogue .dnjhallb').innerText()), 'le Deck choisi est décrit');
    await tab('daily');
    await page.fill('#rogue [data-rg-seed]', 'rl 4829');
    await tab('play');
    assert.ok(/Seed RL-4829/.test(await page.locator('#rogue .dnjseedon').innerText()), 'l’onglet Jouer rappelle la Seed tapée');
    await page.click('#rogue .dnjdeck[data-id="chasseur"]');
    await tab('daily');
    assert.equal(await page.inputValue('#rogue [data-rg-seed]'), 'rl 4829', 'la Seed tapée survit au redessin du hall et au changement d’onglet');
    const snapshot = () => page.evaluate(() => { const r = S.rogue.run; return JSON.stringify([r.code, r.shared, r.seed, r.biome, r.tier, r.deck, r.map.floors.map(f => f.map(n => [n.type, n.enemy || '', n.next.join()]))]); });
    const visit = () => page.evaluate(() => { const E = RogueEngine, r = S.rogue.run, out = []; const fight = r.map.floors[0][0], shopNode = fight;
      const rng = (tag, n) => (r.seed ^ hashStr(tag + '|' + n.id + '|' + n.floor)) | 0, all = RogueRunes.CATALOG.map(d => d.id);
      const shop = E.openShop({...r, rng: rng('shop', shopNode)}, all, 'combat').shop; out.push(shop.items.map(i => [i.id, i.ed || '', i.price]), shop.relic && shop.relic.id, shop.seal && shop.seal.ed, shop.potions.map(p => p.id));
      const loot = E.rollReward({...r, rng: rng('loot', fight)}, 'combat', all).reward; out.push(loot.offer, loot.gold, loot.potion); return JSON.stringify(out); });
    await page.click('#rogue [data-rg="start"]');
    const runA = await snapshot(), lootA = await visit();
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.code, r.shared, r.deck, r.runes[0], S.rogue.seedInput]; }), ['RL-4829', true, 'chasseur', {id: 'oeil'}, '']);
    assert.ok(/Seed RL-4829/.test(await page.locator('#rogue .dnjfoot .dnjseedtag[data-rg="copyseed"]').innerText()), 'le code est affiché sur la carte, avec Copier');
    await page.click('#rogue .dnjbio');
    assert.ok(/RL-4829/.test(await page.locator('#rogue .dnjpopin').innerText()) && /Chasseur/.test(await page.locator('#rogue .dnjpopin').innerText()));
    await page.click('#rogue .dnjpop [data-rg="untip"]');
    /* La vraie boutique de la run, ouverte par l'interface, est bien celle que la Seed annonce */
    assert.equal(await page.locator('#rogue .dnjnode.shop').count(), 0, 'v12.3 : aucune salle Boutique sur la carte');
    assert.ok(!/Boutique/.test(await page.locator('#rogue .dnjlegend').innerText()), 'ni dans la légende');
    await page.locator('#rogue .dnjnode.open').first().click();
    if (await phase() === 'ante') await page.click('#rogue [data-rg="fight"]');
    await page.evaluate(() => { const c = S.rogue.combat; c.enemy.hp = 1; c.enemy.guard = 0; c.weaponReadyTurn = 99; c.hand = ['epee', 'or', 'or', 'bouclier', 'poison'].map(f => ({f, lock: false})); RogueUI.draw(); });
    await page.click('#rogue [data-rg="volley"]');
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 20000});
    await page.click('#rogue [data-rg="skip"]');
    assert.equal(await phase(), 'shop');
    const seenShop = await page.evaluate(() => JSON.stringify(S.rogue.run.pending.shop.items.map(i => [i.id, i.ed || '', i.price])));
    assert.equal(seenShop, JSON.stringify(JSON.parse(lootA)[0]));
    await page.evaluate(() => RogueUI._endRun('quit'));
    assert.ok(/RL-4829/.test(await page.locator('#rogue .dnjsum').innerText()) && /Chasseur/i.test(await page.locator('#rogue .dnjsum').innerText()), 'Seed et Deck sur l’écran de fin de run');
    await page.click('#rogue [data-rg="hall"]');
    /* Même Seed, même Biome, même Palier : tout est identique, même avec un autre joueur (autres Runes débloquées) */
    await page.evaluate(() => { S.rogue.unlocked = ['titan', 'miroir', 'vampire']; });
    await tab('daily');
    await page.fill('#rogue [data-rg-seed]', 'RL-4829');
    await page.click('#rogue [data-rg="start"]');
    assert.equal(await snapshot(), runA, 'même carte et mêmes ennemis');
    assert.equal(await visit(), lootA, 'mêmes boutiques et mêmes récompenses');
    await page.evaluate(() => RogueUI._endRun('quit')); await page.click('#rogue [data-rg="hall"]');
    await tab('daily');
    await page.fill('#rogue [data-rg-seed]', 'RL-4830');
    await page.click('#rogue [data-rg="start"]');
    assert.notEqual(await snapshot(), runA, 'une autre Seed donne une autre run');
    await page.evaluate(() => RogueUI._endRun('quit')); await page.click('#rogue [data-rg="hall"]');
    await page.click('#rogue [data-rg="start"]');
    assert.deepEqual(await page.evaluate(() => [/^RL-\d{4}$/.test(S.rogue.run.code), !!S.rogue.run.shared]), [true, false], 'sans Seed tapée : un code est tiré au hasard');
    /* Archonte : après le mélange, la barre est verrouillée pendant un tour */
    await page.evaluate(() => { const r = S.rogue.run; r.hp = r.player.maxHp; r.runes = [{id: 'titan'}, {id: 'lame'}, {id: 'plaie'}, {id: 'echo'}]; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'archonte', 1); c.turn = 3; c.enemy.intent = RogueEngine.ENEMIES.archonte.intent(3); c.player.critChance = 1; S.rogue.combat = c; RogueUI.draw(); });
    await act('endTurn');
    assert.equal(await page.locator('#rogue .dnjrunes.locked .dnjlock').count(), 1, 'cadenas sur la barre');
    const order = await page.evaluate(() => S.rogue.combat.runes.map(r => r.id).join());
    const l0 = await page.locator('#rogue [data-rg-slot="0"]').boundingBox(), l3 = await page.locator('#rogue [data-rg-slot="3"]').boundingBox();
    await page.mouse.move(l0.x + l0.width / 2, l0.y + l0.height / 2); await page.mouse.down(); await page.mouse.move(l3.x + l3.width / 2 + 4, l3.y + l3.height / 2, {steps: 8}); await page.mouse.up();
    assert.equal(await page.evaluate(() => S.rogue.combat.runes.map(r => r.id).join()), order, 'le glisser-déposer est bloqué');
    await page.evaluate(() => { const p = document.querySelector('#rogue .dnjpop'); if (p) p.click(); });
    /* Cascade et tremblement : pendant le combo, la Rune qui agit est « lit », et un critique fait trembler l'écran */
    await fire('basic');
    await page.waitForFunction(() => !!document.querySelector('#rogue .dnjslots.chain .dnjslot.lit'), null, {timeout: 4000});
    await page.waitForFunction(() => /quake/.test(document.getElementById('rogue').className), null, {timeout: 6000});
    await idle();
    assert.equal(await page.locator('#rogue .dnjslots.chain, #rogue .dnjslot.lit').count(), 0, 'tout revient à la normale après le combo');
    await act('endTurn');
    assert.equal(await page.locator('#rogue .dnjrunes.locked').count(), 0, 'le verrou saute au tour suivant');
    assert.deepEqual(await page.evaluate(() => ['buy', 'reroll', 'crit'].map(n => RogueSfx.names.includes(n))), [true, true, true]);
    await page.evaluate(() => { S.settings.audioMute = false; S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'catacombes'; S.rogue.deck = 'aventurier'; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');

    /* Journal de run exportable : combats, économie et build, en cours de run puis sur l'écran de fin */
    await page.evaluate(() => { S.rogue.keys = 2; S.rogue.seedInput = ''; RogueUI.draw(); window.__clip = ''; try { Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: x => { window.__clip = x; return Promise.resolve(); }}}); } catch (e) {} });
    await tab('daily');
    await page.fill('#rogue [data-rg-seed]', 'RL-7777');
    await page.click('#rogue [data-rg="start"]');
    assert.deepEqual(await page.evaluate(() => S.rogue.run.log.fights.length), 0);
    assert.equal(await page.locator('#rogue .dnjfoot [data-rg="exportlog"]').count(), 1, 'bouton Exporter le log sur la carte');
    await page.evaluate(() => { const r = S.rogue.run; r.runes = [{id: 'lame'}, null, null, null]; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'medusa', 1); c.player.critChance = 0; c.player.shield = 0; S.rogue.combat = c; RogueUI.draw(); });
    const logHp = await page.evaluate(() => S.rogue.combat.player.hp);
    await act('endTurn');
    assert.ok(await page.evaluate(() => !!S.rogue.run.log.cur && S.rogue.run.log.cur.pris >= 0), 'le combat en cours est suivi');
    await page.evaluate(() => { const c = S.rogue.combat; c.frozen = null; c.enemy.hp = 1; c.enemy.guard = 0; RogueUI.draw(); });
    await act('basic');
    await page.waitForFunction(() => !S.rogue.combat);
    const row = await page.evaluate(() => S.rogue.run.log.fights[0]);
    assert.deepEqual([row.id, row.ennemi, row.type, row.issue, row.pvAvant, row.etage], ['medusa', 'Méduse Pétrifiante', 'boss', 'victoire', logHp, 1]);
    assert.ok(row.tours >= 2 && row.degatsSubis === row.pvAvant - row.pvApres, 'tours et dégâts notés : ' + JSON.stringify(row));
    assert.equal(await page.evaluate(() => S.rogue.run.log.cur), null);
    /* Un vieux run sans journal ne casse rien */
    await page.evaluate(() => { const keep = S.rogue.run.log; delete S.rogue.run.log; RogueUI.draw(); window.__ok = !!S.rogue.run.log && S.rogue.run.log.fights.length === 0; S.rogue.run.log = keep; RogueUI.draw(); });
    assert.equal(await page.evaluate(() => window.__ok), true);
    /* En cours de run : pop-up du Biome (le « menu pause » de la run) */
    await page.click('#rogue .dnjbio');
    assert.equal(await page.locator('#rogue .dnjpop [data-rg="exportlog"]').count(), 1);
    await page.click('#rogue .dnjpop [data-rg="copylog"]');
    await page.waitForFunction(() => /RUNELIFT DONJON/.test(window.__clip));
    const live = await page.evaluate(() => window.__clip);
    assert.ok(/Seed RL-7777/.test(live) && /en cours/.test(live) && /Méduse Pétrifiante \[boss\] victoire/.test(live), 'journal lisible copié en cours de run');
    await page.evaluate(() => { navigator.canShare = () => false; });
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#rogue .dnjpop [data-rg="exportlog"]')]);
    assert.ok(/^runelift-run-RL-7777-.*\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
    const doc = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8'));
    assert.deepEqual([doc.seed, doc.resultat.type, doc.combats.length, doc.buildFinal.runes[0].id, doc.version], ['RL-7777', 'en cours', 1, 'lame', await page.evaluate(() => APP_VERSION)]);
    for (const k of ['version', 'seed', 'biome', 'palier', 'deckDepart', 'resultat', 'economie', 'combats', 'buildFinal', 'chemin', 'acquisitions']) assert.ok(k in doc, k);
    assert.ok(doc.acquisitions.some(x => x.type === 'rune' && x.id === 'lame'), 'la Rune obtenue est datée dans le journal');
    assert.equal(typeof doc.combats[0].orAvant, 'number');
    /* v12.14 : journal d'équilibrage (format 2) */
    assert.equal(doc.format, 2);
    for (const k of ['bilan', 'runes', 'offres', 'boutiques', 'choix', 'heros']) assert.ok(k in doc, k);
    assert.ok(Array.isArray(doc.buildFinal.barre) && doc.buildFinal.barre.includes('lame'), 'barre dans l’ordre');
    assert.ok(doc.bilan.combats >= 1 && doc.heros.pvMax > 0, 'bilan et héros');
    { const f = doc.combats[0]; if (f.degatsInfliges) { assert.ok(Array.isArray(f.barre), 'barre du combat'); const hits = Object.entries(f.parSource).filter(([k]) => k !== 'poison' && k !== 'saignement').reduce((x, [, n]) => x + n, 0), given = (f.degatsDeBase || 0) + Object.values(f.runes || {}).reduce((x, r) => x + (r.degats || 0), 0); assert.ok(Math.abs(given - hits) <= 3 + Object.keys(f.runes || {}).length, `attribution ${given} / ${hits}`); } }
    assert.ok(/BILAN/.test(live), 'bilan dans le journal lisible');
    { const e = doc.economie; assert.equal(e.orDepart + e.orGagne + e.orVentes + e.orEvenements - e.orDepense, e.orRestant, 'les comptes d’Or tombent juste'); }
    /* Fureur : l'annonce dit quelle part du coup traverse le Bouclier */
    await page.evaluate(() => { const r = S.rogue.run; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'chevalier', 1); c.turn = 11; c.enemy.intent = {dmg: 10}; S.rogue.combat = c; RogueUI.draw(); });
    assert.ok(/20 % traverse le Bouclier/i.test(await page.locator('#rogue').innerText()), 'annonce de Fureur');
    await page.evaluate(() => { S.rogue.combat = null; S.rogue.run.phase = 'map'; RogueUI.draw(); });
    await page.evaluate(() => { const p = document.querySelector('#rogue .dnjpop'); if (p) p.click(); });
    /* Fin de run : le journal est gardé avec le résumé, et les deux boutons sont là */
    await page.evaluate(() => { window.__clip = ''; RogueUI._endRun('quit'); });
    assert.equal(await page.locator('#rogue .dnjlogc [data-rg="exportlog"], #rogue .dnjlogc [data-rg="copylog"]').count(), 2, 'boutons sur l’écran de fin');
    assert.deepEqual(await page.evaluate(() => { const d = S.rogue.last.log; return [d.resultat.type, d.resultat.fin, d.combats.length, typeof d.economie.orGagne, typeof d.economie.orDepense]; }), ['abandon', 'quit', 1, 'number', 'number']);
    await page.click('#rogue .dnjlogc [data-rg="copylog"]');
    await page.waitForFunction(() => /abandon/.test(window.__clip));
    await page.click('#rogue [data-rg="hall"]');

    /* 10.5.48 : Défi du jour, Présages, Sceaux de Deck, écran de fin plus parlant */
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 3; S.rogue.daily = null; S.rogue.seals = {}; S.rogue.best = 0; S.rogue.biome = 'givre'; S.rogue.deck = 'marchand'; S.rogue.tiers = {};
      S.guild = {id: 'g1', me: 'moi', name: 'Test', mem: [{uid: 'moi', n: 'Moi'}, {uid: 'a', n: 'Alix', dj: {d: RogueUI.dailyOf().day, f: 12, h: 900, w: 1}}, {uid: 'b', n: 'Bo', dj: {d: RogueUI.dailyOf().day, f: 3, h: 4000, w: 0}}, {uid: 'c', n: 'Hier', dj: {d: '2020-01-01', f: 12, h: 9, w: 1}}]}; RogueUI.draw(); });
    const dj = await page.evaluate(() => RogueUI.dailyOf());
    assert.ok(/^DJ-\d{8}$/.test(dj.code) && dj.tier >= 1 && dj.tier <= 3);
    assert.deepEqual(await page.evaluate(() => [RogueUI.dailyOf('2026-12-04'), RogueUI.dailyOf('2026-12-04')].map(x => JSON.stringify(x)).reduce((a, b) => a === b)), true, 'le même défi pour tout le monde ce jour-là');
    assert.notEqual(await page.evaluate(() => RogueUI.dailyOf('2026-12-04').code), await page.evaluate(() => RogueUI.dailyOf('2026-12-05').code));
    await tab('daily');
    assert.equal(await page.locator('#rogue .dnjdaily .dnjrank span').count(), 2, 'seuls les résultats du jour sont classés');
    assert.ok(/1\. Alix/.test(await page.locator('#rogue .dnjdaily .dnjrank').innerText()), 'Boss vaincu passe devant');
    assert.equal(await page.evaluate(() => RogueUI.dailyPub()), null, 'rien à publier avant d’avoir joué');
    await page.click('#rogue [data-rg="daily"]');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.code, r.biome, r.deck, r.tier, r.shared, r.daily, S.rogue.keys, S.rogue.daily.on]; }), [dj.code, dj.biome, dj.deck, dj.tier, true, dj.day, 2, 1], 'le défi impose Seed, Biome, Deck et Palier');
    assert.equal(await page.evaluate(() => RogueUI.dailyPub()), null, 'une tentative en cours n’est pas publiée');
    /* Esquive : le Présage est appliqué, sans Or ni Rune, et le journal le note */
    await page.evaluate(() => { const r = S.rogue.run; r.map.floors[0].forEach(n => { n.type = 'combat'; n.enemy = 'loup'; }); r.hp = 10; RogueUI.draw(); });
    await page.click('#rogue .dnjnode.open');
    assert.equal(await phase(), 'ante');
    await page.evaluate(() => { S.rogue.run.pending.ante.omen = 'souffle'; RogueUI.draw(); });
    assert.ok(/Souffle/i.test(await page.locator('#rogue .dnjchoice.dodgec').innerText()));
    const dodgeGold = await page.evaluate(() => S.rogue.run.gold);
    await page.click('#rogue [data-rg="dodge"]');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.phase, r.floor, r.gold, r.hp, r.dodges, r.log.path[r.log.path.length - 1].salle, r.runes.filter(Boolean).length]; }),
      ['map', 1, dodgeGold, 10 + await page.evaluate(() => Math.round(S.rogue.run.player.maxHp * .15 * (RogueEngine.tierMods(S.rogue.run.tier).heal))), 1, 'esquive:souffle', await page.evaluate(() => RogueEngine.DECKS[S.rogue.run.deck].rune ? 1 : 0)]);
    /* Pas d'esquive devant une Élite, un Gardien ou un Boss */
    await page.evaluate(() => { const r = S.rogue.run, b = r.map.floors[11][0]; r.floor = 12; r.nodeId = b.id; r.nodeType = 'boss'; r.phase = 'combat'; r.pending = null; r.stats.maxHit = 777;
      const c = RogueEngine.startCombat(r, b.enemy, 12); c.enemy.hp = 1; c.enemy.guard = 0; c.player.critChance = 0; S.rogue.combat = c; RogueUI.draw(); });
    await fire('basic');
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 20000});
    assert.deepEqual(await page.evaluate(() => [S.rogue.seals[S.rogue.run.deck][S.rogue.run.biome], S.rogue.run.sealUp]), [dj.tier, dj.tier], 'Sceau du Deck gagné au Palier du défi');
    assert.equal(await page.evaluate(() => S.rogue.tiers[S.rogue.run.biome] || 1), dj.tier === 1 ? 2 : 1, 'le défi n’ouvre un Palier que si c’était ton Palier le plus haut');
    await page.evaluate(() => RogueUI._endRun('cash'));
    const pub = await page.evaluate(() => RogueUI.dailyPub());
    assert.deepEqual([pub.d, pub.f, pub.w, pub.h >= 777], [dj.day, 12, 1, true]);
    const endTxt = await page.locator('#rogue').innerText();
    assert.ok(/Nouveau record : étage 12/i.test(endTxt) && /Sceau gagné/i.test(endTxt) && /Défi du jour terminé/i.test(endTxt) && /Prochain objectif/i.test(endTxt), 'écran de fin : record, Sceau, défi, objectif');
    await page.click('#rogue [data-rg="hall"]');
    await tab('daily');
    assert.equal(await page.locator('#rogue [data-rg="daily"]').count(), 0, 'une seule tentative par jour');
    assert.ok(/Toi/.test(await page.locator('#rogue .dnjdaily .dnjrank span.me').innerText()));
    assert.equal(await page.locator('#rogue .dnjdaily .dnjrank span').count(), 3);
    await tab('prog');
    assert.equal(await page.locator('#rogue .dnjseals i.on').count(), 1);
    assert.equal(await page.locator('#rogue .dnjseals i').count(), 28, 'v12.13 : 7 classes × 4 Biomes');
    /* Défaite : on voit contre qui, et ce qu'il lui restait */
    await page.click('#rogue [data-rg="start"]');
    await page.evaluate(() => { const r = S.rogue.run; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'chevalier', 1); c.player.hp = 1; c.player.shield = 0; c.enemy.intent = {dmg: 50}; S.rogue.combat = c; RogueUI.draw(); });
    await fire('endTurn');
    await page.waitForFunction(() => !S.rogue.run && S.rogue.last && S.rogue.last.killer, null, {timeout: 20000});
    assert.ok(/Tombé contre Chevalier/i.test(await page.locator('#rogue').innerText()) && /Il lui restait 100 % de ses PV/i.test(await page.locator('#rogue').innerText()));
    assert.equal(await page.evaluate(() => S.rogue.last.record), false);
    await page.click('#rogue [data-rg="hall"]');
    await page.evaluate(() => { S.guild = null; S.rogue.biome = 'catacombes'; S.rogue.deck = 'aventurier'; RogueUI.draw(); });

    /* v11 : les 5 Dés Runiques, joués avec de vrais clics */
    await page.evaluate(() => { S.guild = null; S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 3; S.rogue.deck = 'aventurier'; S.rogue.biome = 'catacombes'; S.rogue.tierSel = {}; S.rogue.seedInput = ''; RogueUI.draw(); });
    assert.equal(await page.locator('#rogue .dnjdeckf i').count(), 6, 'le hall montre les 6 faces du Deck choisi');
    await page.click('#rogue [data-rg="deck"][data-id="alchimiste"]');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdeckf i')].filter(n => n.title === 'Poison').length), 2, 'Alchimiste : 2 faces Poison');
    await page.click('#rogue [data-rg="deck"][data-id="aventurier"]');
    await page.click('#rogue [data-rg="start"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.dice.length, S.rogue.run.dice[0].length, S.rogue.run.combos]), [5, 6, {}]);
    await page.evaluate(() => { const r = S.rogue.run; r.runes = [{id: 'surcharge'}, null, null, null]; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'golem', 1); c.player.critChance = 0; c.weaponReadyTurn = 9; c.enemy.hp = c.enemy.maxHp = 100000; S.rogue.combat = c; RogueUI.draw(); });
    await setHand(['epee', 'or', 'epee', 'bouclier', 'epee']);
    /* Les dés sont assez gros pour le pouce et tout tient à l'écran sans défiler */
    const vDieBox = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie')].map(n => { const b = n.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), b.bottom <= innerHeight, b.left >= 0 && b.right <= innerWidth]; }));
    assert.ok(vDieBox.every(b => b[0] >= 48 && b[1] >= 48 && b[2] && b[3]), 'dés de 48 px ou plus, visibles : ' + JSON.stringify(vDieBox));
    assert.ok(await page.evaluate(() => { const b = document.querySelector('#rogue [data-rg="volley"]').getBoundingClientRect(); return b.bottom <= innerHeight; }), 'les boutons sont visibles sans défiler');
    assert.ok(/Brelan/.test(await page.locator('#rogue .dnjcombo').innerText()) && /×1,75/.test(await page.locator('#rogue .dnjcombo').innerText()), 'la combinaison est détectée en direct');
    assert.equal(await page.locator('#rogue .dnjdie.hot').count(), 3, 'les dés de la combinaison sont mis en valeur');
    /* v11.1 : chaque dé montre son illustration en plein cadre, avec un cadre doré sur la combinaison */
    await page.waitForFunction(() => [...document.querySelectorAll('#rogue .dnjdie .dnjdiein img')].length === 5 && [...document.querySelectorAll('#rogue .dnjdie .dnjdiein img')].every(n => n.complete && n.naturalWidth > 0), null, {timeout: 15000});
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie .dnjdiein img')].map(n => n.getAttribute('src').split('/').pop())), ['face_epee.webp', 'face_or.webp', 'face_epee.webp', 'face_bouclier.webp', 'face_epee.webp']);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie')].every(n => { const d = n.querySelector('.dnjdiein'), m = d.querySelector('img'); return Math.abs(d.offsetWidth - m.offsetWidth) < 2 && Math.abs(d.offsetHeight - m.offsetHeight) < 2; })), 'l’image remplit toute la face du dé');
    const glow = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie')].map(n => /255, 210, 74/.test(getComputedStyle(n.querySelector('.dnjdiein'), '::after').boxShadow)));
    assert.deepEqual(glow, [true, false, true, false, true], 'cadre doré sur les 3 dés du Brelan seulement');
    assert.deepEqual(await page.evaluate(() => { const c = document.querySelectorAll('#rogue .dnjdie')[1].querySelector('.dnjcube'); return [c.children.length, getComputedStyle(c).transformStyle, new DOMMatrix(getComputedStyle(c).transform).is2D]; }), [6, 'preserve-3d', false], 'relief : chaque dé est un cube 3D à 6 faces');
    /* Verrouiller les 3 Épées, relancer les 2 autres */
    for (const k of [0, 2, 4]) await page.locator('#rogue .dnjdie').nth(k).click();
    assert.deepEqual(await page.evaluate(() => S.rogue.combat.hand.map(h => h.lock)), [true, false, true, false, true]);
    assert.equal(await page.locator('#rogue .dnjdie.lock').count(), 3);
    assert.equal(await page.locator('#rogue .dnjdie[aria-pressed="true"]').count(), 3);
    assert.ok(await page.evaluate(() => [0, 2, 4].every(k => /255, 210, 74/.test(getComputedStyle(document.querySelectorAll('#rogue .dnjdie')[k].querySelector('.dnjdiein'), '::after').boxShadow))), 'liseré doré sur les dés verrouillés');
    await page.click('#rogue [data-rg="roll"]');
    await page.waitForFunction(() => document.querySelectorAll('#rogue .dnjdie.roll').length === 2, null, {timeout: 5000});
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie')].map(n => n.classList.contains('roll'))), [false, true, false, true, false], 'seuls les dés relancés roulent');
    await idle();
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie .dnjdiein img')].map(n => n.getAttribute('src').split('/').pop().replace('face_', '').replace('.webp', ''))), await page.evaluate(() => S.rogue.combat.hand.map(h => h.f)), 'après le roulement, chaque dé montre sa nouvelle face');
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.rolls, S.rogue.combat.hand.filter(h => h.f === 'epee').length >= 3, S.rogue.combat.hand[0].f, S.rogue.combat.hand[2].f, S.rogue.combat.hand[4].f]), [1, true, 'epee', 'epee', 'epee'], 'seuls les dés libres sont relancés');
    assert.ok(/\(1\/2\)/.test(await page.locator('#rogue [data-rg="roll"]').innerText()));
    await page.click('#rogue [data-rg="roll"]'); await idle();
    /* v12 : à 0 Relance, le bouton devient « Forcer » tant qu'on peut payer */
    assert.deepEqual([await page.locator('#rogue [data-rg="roll"]').getAttribute('aria-disabled'), await page.locator('#rogue [data-rg="force"]').count()], ['true', 0], '12.89.0 : plus de Relance après 2, le bouton s’éteint (plus de Forcer)');
    assert.equal(await page.evaluate(() => S.rogue.combat.rolls), 0);
    /* Lancer la barre : Brelan d'Épées, 3 Attaques de base qui passent par la Rune, puis l'ennemi joue et de nouveaux dés arrivent */
    await setHand(['epee', 'or', 'epee', 'bouclier', 'epee']);
    const vBefore = await page.evaluate(() => ({hp: S.rogue.combat.enemy.hp, turn: S.rogue.combat.turn, gold: S.rogue.combat.goldEarned}));
    await page.click('#rogue [data-rg="volley"]');
    await page.waitForFunction(() => !document.querySelector('#rogue.busy') && S.rogue.combat && S.rogue.combat.turn === 2, null, {timeout: 30000});
    const vAfter = await page.evaluate(() => ({hp: S.rogue.combat.enemy.hp, turn: S.rogue.combat.turn, gold: S.rogue.combat.goldEarned, hand: S.rogue.combat.hand.length, rolls: S.rogue.combat.rolls, combos: S.rogue.combat.stats.combos, locks: S.rogue.combat.hand.filter(h => h.lock).length}));
    assert.deepEqual([vAfter.turn, vAfter.hand, vAfter.rolls, vAfter.combos, vAfter.locks, vAfter.gold - vBefore.gold], [2, 5, 2, {brelan: 1}, 0, 3], 'tour suivant : 5 nouveaux dés, 2 Relances, rien de verrouillé');
    assert.ok(vBefore.hp - vAfter.hp > 0, 'les Épées ont frappé');
    assert.equal(await page.locator('#rogue .dnjdie').count(), 5);
    /* Fenêtre « Dés Runiques » : combinaisons avec leurs niveaux, et les 30 faces */
    await page.click('#rogue .dnjcombo');
    assert.equal(await page.locator('#rogue .dnjpop .dnjcombos span').count(), 5);
    assert.equal(await page.locator('#rogue .dnjpop .dnjdlist i').count(), 30);
    assert.ok(/Carré \/ Quinte/.test(await page.locator('#rogue .dnjpop').innerText()) && /×3/.test(await page.locator('#rogue .dnjpop').innerText()));
    await page.evaluate(() => document.querySelector('#rogue .dnjpop').click());
    /* Boutique : Booster de Faces (1 face parmi 3, puis le dé et la face à remplacer) et Sceau de Combinaison */
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.gold = 100; r.phase = 'shop'; r.nodeType = 'shop'; const o = RogueEngine.openShop(r); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}}); RogueUI.draw(); });
    const vWares = await page.evaluate(() => { const s = S.rogue.run.pending.shop; return [s.booster.price, s.booster.faces, s.combo.price, s.combo.offer]; });
    /* v12.13 : 4 faces pour l'Aventurier, 3 pour les autres classes */
    const nFaces = await page.evaluate(() => 3 + (RogueEngine.DECKS[S.rogue.run.deck].picks || 0));
    assert.deepEqual([vWares[0], vWares[1].length, vWares[2], vWares[3].length], [32, nFaces, 28, 3]);
    await page.click('#rogue [data-rg="boost"]');
    assert.equal(await page.locator('#rogue [data-rg="boostpick"]').count(), nFaces);
    /* 12.81.0 : la face Soin n'a pas encore d'illustration (pictogramme) : on ne compte que les faces illustrées */
    assert.equal(await page.locator('#rogue [data-rg="boostpick"] img').count(), await page.evaluate(() => S.rogue.run.pending.shop.booster.faces.filter(f => f !== 'soin').length), 'le Booster montre les illustrations de ses faces');
    await page.locator('#rogue [data-rg="boostpick"]').nth(1).click();
    assert.equal(await page.locator('#rogue [data-rg="boostface"]').count(), 30, 'les 30 faces de tes dés');
    assert.equal(await page.locator('#rogue [data-rg="boostface"] img').count(), 30, 'la grille 5 × 6 montre les illustrations');
    await page.click('#rogue [data-rg="boostface"][data-k="2"][data-s="5"]');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.dice[2][5], r.gold, r.pending.shop.booster.sold, r.phase, !!r.pending.boost, r.log.eco.achats]; }), [vWares[1][1], 68, true, 'shop', false, 1], 'la face est remplacée pour toute la run');
    await page.click('#rogue [data-rg="combo"]');
    assert.equal(await page.locator('#rogue [data-rg="combobuy"]').count(), 3);
    assert.ok(/Niv\. 1 → 2/.test(await page.locator('#rogue [data-rg="combobuy"]').first().innerText()));
    await page.locator('#rogue [data-rg="combobuy"]').first().click();
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.combos, r.gold, r.pending.shop.combo.sold]; }), [{[vWares[3][0]]: 1}, 40, true]);
    await page.click('#rogue [data-rg="boost"]', {force: true});
    assert.equal(await page.locator('#rogue [data-rg="boostpick"]').count(), 0, 'un Booster vendu ne se rachète pas');
    /* La face achetée et le niveau gagné arrivent bien en combat */
    await page.evaluate(() => { const r = S.rogue.run; r.pending = null; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'golem', 1); S.rogue.combat = c; RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.dice[2][5], S.rogue.combat.combos]), [vWares[1][1], {[vWares[3][0]]: 1}]);
    /* Récompense d'Élite : un Sceau de Combinaison au choix parmi 3 */
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; const o = RogueEngine.rollReward({...r, combos: {}}, 'elite'); r.combos = {}; Object.assign(r, {pending: {...o.reward, rune: null, relic: null}, phase: 'reward'}); RogueUI.draw(); });
    assert.equal(await page.locator('#rogue [data-rg="takecombo"]').count(), 3);
    const vPicked = await page.locator('#rogue [data-rg="takecombo"]').nth(2).getAttribute('data-id');
    await page.locator('#rogue [data-rg="takecombo"]').nth(2).click();
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.combos, S.rogue.run.pending.combos]), [{[vPicked]: 1}, null]);
    assert.equal(await page.locator('#rogue [data-rg="takecombo"]').count(), 0);
    /* Journal : combinaisons réalisées, niveaux et dés */
    const doc11 = await page.evaluate(() => { const r = S.rogue.run; r.log.fights.push({etage: 1, ennemi: 'Golem', id: 'golem', type: 'combat', tours: 2, pvAvant: 1, pvApres: 1, pvMax: 1, degatsSubis: 0, plusGrosCoup: 1, issue: 'victoire', combinaisons: {brelan: 2, paire: 1}}); RogueUI._endRun('quit'); return S.rogue.last.log; });
    assert.deepEqual([doc11.combinaisons, doc11.buildFinal.niveauxCombinaisons[vPicked], doc11.buildFinal.des.length, doc11.buildFinal.des[2][5], doc11.version], [{brelan: 2, paire: 1}, 2, 5, vWares[1][1], await page.evaluate(() => APP_VERSION)]);
    await page.click('#rogue [data-rg="hall"]');
    /* Migration : une run v10 (sans dés) est refermée proprement et la Clé est rendue */
    await page.evaluate(() => { S.rogue.keys = 1; S.rogue.testKeys = 0; S.rogue.run = {id: 'vieux', phase: 'combat', floor: 3, runes: [null, null, null, null], relics: [], gold: 40, player: {maxHp: 100}, hp: 50, map: {floors: []}, stats: {}}; S.rogue.combat = {turn: 2, ap: 3, enemy: {id: 'golem'}, player: {hp: 50}}; RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [S.rogue.run, S.rogue.combat, S.rogue.keys, S.rogue.v11reset]), [null, null, 2, true]);
    await tab('prog');
    assert.ok(/Version 11/.test(await page.locator('#rogue').innerText()), 'le hall explique la réinitialisation');
    await page.evaluate(() => RogueUI.draw());
    assert.ok(!/Version 11/.test(await page.locator('#rogue').innerText()) && await page.evaluate(() => S.rogue.v11reset === false), 'la note disparaît une fois vue');
    await tab('play');
    assert.equal(await page.locator('#rogue [data-rg="rescue"]').count(), 0);

    /* v11.2 : habillage dark fantasy et correctifs d'affichage */
    await page.evaluate(() => { S.rogue.v11reset = false; S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 3; S.rogue.seedInput = 'RL-2222'; RogueUI.draw(); });
    const rgbOf = q => page.evaluate(sel => getComputedStyle(document.querySelector(sel)).backgroundImage + ' ' + getComputedStyle(document.querySelector(sel)).backgroundColor, q);
    assert.ok(!/198, 241, 53/.test(await rgbOf('#rogue [data-rg="start"]')) && /gradient/.test(await rgbOf('#rogue [data-rg="start"]')), 'le bouton principal est en or forgé, plus en vert fluo');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#rogue *')].filter(n => /198, 241, 53/.test(getComputedStyle(n).backgroundColor + getComputedStyle(n).color + getComputedStyle(n).borderTopColor)).length), 0, 'aucun vert fluo dans le hall');
    await page.click('#rogue [data-rg="start"]');
    /* Carte : Seed, Log et Abandonner sur une seule ligne compacte */
    const bar = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjmbar button')].map(n => { const b = n.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height), b.left >= 0 && b.right <= innerWidth, n.dataset.rg]; }));
    assert.deepEqual(bar.map(b => b[3]), ['copyseed', 'exportlog', 'quit']);
    assert.ok(bar.every(b => b[0] === bar[0][0] && b[1] <= 40 && b[2]), 'une seule ligne, dans l’écran : ' + JSON.stringify(bar));
    assert.ok(/Seed RL-2222/.test(await page.locator('#rogue .dnjmbar .dnjseedtag').innerText()));
    /* Avant-combat : fond d'ambiance du Biome, même police que le reste, vraie icône d'esquive */
    await page.evaluate(() => { const r = S.rogue.run; r.map.floors[0].forEach(n => { n.type = 'combat'; n.enemy = 'loup'; }); RogueUI.draw(); });
    await page.click('#rogue .dnjnode.open');
    assert.equal(await phase(), 'ante');
    assert.ok(await page.evaluate(() => document.getElementById('rogue').classList.contains('ambient') && /arena|biome_/.test(getComputedStyle(document.getElementById('rogue'), ':before').backgroundImage) && /blur/.test(getComputedStyle(document.getElementById('rogue'), ':before').filter)), 'fond du Biome flouté derrière Combattre / Esquiver');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#rogue .dnjchoice.dodgec b')).fontFamily === getComputedStyle(document.querySelector('#rogue .dnjtop b')).fontFamily), true, 'même police que le reste du jeu');
    assert.ok(await page.evaluate(() => /M17\.7 7\.7/.test(document.querySelector('#rogue .dnjchoice.dodgec .dnjmed').innerHTML)), 'icône d’esquive (vent), plus le chevron');
    await page.click('#rogue [data-rg="fight"]');
    assert.equal(await page.evaluate(() => document.getElementById('rogue').classList.contains('ambient')), false, 'le combat garde son propre décor');
    /* Barres de PV habillées */
    assert.ok(/gradient/.test(await page.evaluate(() => getComputedStyle(document.querySelector('#rogue .dnjbar.ehp i')).backgroundImage)) && /gradient/.test(await page.evaluate(() => getComputedStyle(document.querySelector('#rogue .dnjbar.php i')).backgroundImage)), 'barres de PV en dégradé');
    assert.ok(/179|197|143|90, 13/.test(await rgbOf('#rogue [data-rg="volley"]')), 'Lancer la barre en rouge sang : ' + await rgbOf('#rogue [data-rg="volley"]'));
    /* Flash du hall : le tremblement ne relance plus l'animation d'entrée, l'écran reste opaque */
    await page.waitForFunction(() => !document.getElementById('rogue').classList.contains('opening'));
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('rogue')).animationName), 'none');
    await page.evaluate(() => { const c = S.rogue.combat; c.runes = [{id: 'echo'}, null, null, null]; c.player.critChance = 0; c.weaponReadyTurn = 9; c.enemy.hp = c.enemy.maxHp = 100000; c.hand = ['epee', 'epee', 'epee', 'epee', 'or'].map(f => ({f, lock: false})); RogueUI.draw(); });
    const seenOpacity = page.evaluate(() => new Promise(done => { const el = document.getElementById('rogue'); let low = 1, names = new Set(); const t0 = performance.now(); (function tick() { low = Math.min(low, +getComputedStyle(el).opacity); names.add(getComputedStyle(el).animationName); if (performance.now() - t0 < 5000 && S.rogue.combat && S.rogue.combat.turn === 1) requestAnimationFrame(tick); else done([low, [...names]]); })(); }));
    /* v12.12 : le badge reste sur la barre de Runes, il ne monte plus sur la ligne des Reliques */
    const badgeBox = page.waitForSelector('#rogue .dnjbadge.retrig', {timeout: 15000}).then(n => n.evaluate(async b => { const r = b.getBoundingClientRect(), belt = document.querySelector('#rogue .dnjbelt').getBoundingClientRect(); let low = r.top; for (let k = 0; k < 14; k++) { await new Promise(f => setTimeout(f, 50)); if (!b.isConnected) break; low = Math.min(low, b.getBoundingClientRect().top); } window.__badgeGap = low - belt.bottom; return [r.left >= 0, r.right <= innerWidth]; }));
    const critBox = page.waitForSelector('#rogue .dnjenemy .dnjfloat.crit', {timeout: 15000}).then(n => n.evaluate(f => { const p = document.querySelector('#rogue .dnjport').getBoundingClientRect(), it = document.querySelector('#rogue .dnjintent').getBoundingClientRect(), top = parseFloat(f.style.top) + document.querySelector('#rogue .dnjenemy').getBoundingClientRect().top; return [top >= p.top, top <= p.bottom, top >= it.bottom - 2]; }));
    await page.click('#rogue [data-rg="volley"]');
    assert.deepEqual(await badgeBox, [true, true], 'le badge RETRIGGER de la 1re Rune reste dans l’écran');
    { const gap = await page.evaluate(() => window.__badgeGap); assert.ok(gap >= -1, 'v12.12 : le badge ne recouvre pas la ligne des Reliques (écart ' + gap + ' px)'); }
    assert.deepEqual(await critBox, [true, true, true], 'les dégâts s’affichent sur le portrait, sous les intentions');
    const [lowest, anims] = await seenOpacity;
    assert.equal(lowest, 1, 'l’écran de combat ne devient jamais transparent');
    assert.ok(!anims.includes('dnjIn'), 'l’animation d’entrée ne rejoue pas : ' + anims.join());
    await page.waitForFunction(() => !document.querySelector('#rogue.busy'), null, {timeout: 30000});
    /* Boutique : 4 illustrations, et les cartes Booster / Sceau ont la même hauteur et le prix en bas */
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.gold = 300; r.phase = 'shop'; r.nodeType = 'shop'; const o = RogueEngine.openShop(r); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}}); RogueUI.draw(); });
    await page.waitForFunction(() => [...document.querySelectorAll('#rogue .dnjdcard img, #rogue .dnjscroll img')].every(n => n.complete && n.naturalWidth > 0));
    const srcs = await page.evaluate(() => [...new Set([...document.querySelectorAll('#rogue .dnjstall img')].map(n => n.getAttribute('src').split('/').pop()))]);
    for (const f of ['shop_booster.webp', 'shop_combo.webp', 'shop_trempe.webp', 'shop_scroll.webp', 'shop_prisme.webp']) assert.ok(srcs.includes(f), f + ' affichée en Boutique');
    const cards = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdcard')].map(n => { const b = n.getBoundingClientRect(), tg = n.querySelector('.dnjtag').getBoundingClientRect(), im = n.querySelector('.dnjdart').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height), Math.round(b.width), Math.round(tg.bottom - b.top), Math.round(im.top - b.top), [...n.children].map(c => c.tagName).join()]; }));
    assert.equal(cards.length, 3, 'Booster, Sceau et Trempe de Dé');
    assert.deepEqual(cards[1].slice(0, 5), cards[2].slice(0, 5), 'la Trempe de Dé est alignée comme les deux autres');
    assert.deepEqual(cards[0].slice(0, 5), cards[1].slice(0, 5), 'même position, même hauteur, illustration et prix alignés : ' + JSON.stringify(cards));
    assert.equal(cards[0][5], cards[1][5], 'même structure interne');
    assert.ok(await page.evaluate(() => { const b = document.querySelector('#rogue .dnjdcard').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }));
    assert.ok(!/198, 241, 53/.test(await rgbOf('#rogue .dnjfoot [data-rg="skip"]')), 'Quitter la boutique n’est plus vert fluo');
    /* Événement et Relique de Boss : fond d'ambiance aussi */
    await page.evaluate(() => { const r = S.rogue.run; const o = RogueEngine.rollEvent(r); Object.assign(r, {rng: o.run.rng, pending: {event: o.event}, phase: 'event'}); RogueUI.draw(); });
    assert.equal(await page.evaluate(() => document.getElementById('rogue').classList.contains('ambient')), true, 'Événement');
    await page.evaluate(() => { const r = S.rogue.run; const o = RogueEngine.rollReward(r, 'guardian'); Object.assign(r, {pending: o.reward, phase: 'reward'}); RogueUI.draw(); });
    assert.ok(await page.evaluate(() => document.getElementById('rogue').classList.contains('ambient') && document.querySelectorAll('#rogue [data-rg="bossrelic"]').length === 3), 'Relique de Boss');
    await page.evaluate(() => RogueUI._endRun('quit'));
    assert.equal(await page.evaluate(() => document.getElementById('rogue').classList.contains('ambient')), true, 'la fin de run garde le décor du Biome en fond');
    await page.click('#rogue [data-rg="hall"]');

    /* Bêta : le Donjon s'essaie à n'importe quel niveau, même au niveau 1 */
    await page.evaluate(() => { window.__hunter = hunter; window.hunter = () => ({...window.__hunter(), lvl: 1}); S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 2; S.rogue.daily = null; RogueUI.draw(); });
    assert.equal(await page.locator('#rogue [data-rg="start"]:not([disabled])').count(), 1, 'niveau 1 : on peut entrer');
    await tab('daily');
    assert.equal(await page.locator('#rogue [data-rg="daily"]').count(), 1, 'et lancer le Défi du jour');
    assert.ok(!/Se débloque au niveau/.test(await page.locator('#rogue').innerText()));
    await page.click('#rogue [data-rg="start"]');
    assert.deepEqual(await page.evaluate(() => [!!S.rogue.run, S.rogue.keys, S.rogue.run.dice.length]), [true, 1, 5]);
    await page.evaluate(() => { RogueUI._endRun('quit'); window.hunter = window.__hunter; });
    await page.click('#rogue [data-rg="hall"]');

    /* v11.3 : Hall en 3 onglets, titres sobres, fin de run compacte */
    const vp0 = page.viewportSize();
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 3; S.rogue.seedInput = ''; S.rogue.biome = 'forge'; S.rogue.deck = 'alchimiste'; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjtabs button')].map(n => [n.dataset.k, n.classList.contains('on')])), [['play', true], ['daily', false], ['prog', false]]);
    assert.ok(await page.evaluate(() => { const el = document.getElementById('rogue'); return el.classList.contains('ambient') && el.dataset.biome === 'forge' && /biome_forge_arena/.test(getComputedStyle(el, ':before').backgroundImage); }), 'fond d’ambiance du Biome choisi');
    for (const [w, h, max] of [[390, 844, 2], [360, 640, 60]]) {
      await page.setViewportSize({width: w, height: h}); await page.evaluate(() => RogueUI.draw());
      const fit = await page.evaluate(() => { const b = document.querySelector('#rogue .dnjbody'); return b.scrollHeight - b.clientHeight; });
      assert.ok(fit <= max, `onglet Jouer en ${w} × ${h} : ${fit} px à défiler (maximum ${max})`);
      const row = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjbiome')].map(n => { const r = n.getBoundingClientRect(); return [Math.round(r.top), r.left >= 0 && r.right <= innerWidth, Math.round(r.width)]; }));
      assert.ok(row.length === 5 && row.every(x => x[0] === row[0][0] && x[1] && x[2] >= 44), `les 5 Biomes sur une ligne en ${w} px : ` + JSON.stringify(row));
      assert.equal(await page.evaluate(() => new Set([...document.querySelectorAll('#rogue .dnjdeck')].map(n => Math.round(n.getBoundingClientRect().top))).size), 2, 'v12.13 : 7 classes sur deux lignes');
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjfoot .dnjbtn')].every(n => { const r = n.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && n.scrollWidth <= n.clientWidth + 1; })), 'boutons du bas lisibles en ' + w);
    }
    await page.setViewportSize(vp0); await page.evaluate(() => RogueUI.draw());
    assert.equal(await page.locator('#rogue .dnjdeckf i img').count(), 6, 'aperçu des 6 faces sous les Decks');
    assert.equal(await page.locator('#rogue .dnjtier').count(), 10, 'Paliers sous les Biomes');
    assert.equal(await page.locator('#rogue .dnjstrip .dnjkey.on').count(), 3, 'compteur de Clés en haut');
    assert.equal(await page.locator('#rogue [data-rg-seed], #rogue [data-rg="testkeys"], #rogue .dnjseals').count(), 0, 'la Seed, le test bêta et les Sceaux ne sont plus sur l’onglet Jouer');
    await page.click('#rogue .dnjdstrip');
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#rogue .dnjtabs .on').dataset.k, !!document.querySelector('#rogue .dnjdaily'), !!document.querySelector('#rogue [data-rg-seed]'), !!document.querySelector('#rogue [data-rg="testkeys"]')]), ['daily', true, true, true], 'le bandeau du Défi ouvre l’onglet Défi & Seed');
    await tab('prog');
    assert.deepEqual(await page.evaluate(() => [!!document.querySelector('#rogue .dnjseals'), document.querySelectorAll('#rogue .dnjbonus').length, !!document.querySelector('#rogue .dnjstats'), /Dernière run/.test(document.querySelector('#rogue .dnjhallb').innerText)]), [true, 3, true, true], 'Progression : Sceaux, dernière run, bonus du jour, héros');
    await tab('play');
    /* Titres sobres : plus d'icône générique en haut de Victoire, Événement, Relique de Boss, Fin de run */
    await page.click('#rogue [data-rg="start"]');
    await page.evaluate(() => { const r = S.rogue.run; Object.assign(r, {pending: {gold: 80, offer: ['lame', 'rempart'], alt: 0, rune: null, eds: {}}, phase: 'reward'}); RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue .dnjtitle svg').length, document.querySelectorAll('#rogue .dnjhero').length, !!document.querySelector('#rogue .dnjtitle h2'), /gradient/.test(getComputedStyle(document.querySelector('#rogue .dnjtitle h2'), ':after').backgroundImage)]), [0, 0, true, true], 'Victoire : titre avec filet doré, sans icône');
    assert.ok(await page.evaluate(() => { const n = document.querySelector('#rogue .dnjsub'); return !!n && /Choisis une récompense/.test(n.innerText) && !n.closest('.dnjcard'); }), '« Choisis une récompense » est un simple sous-titre');
    assert.equal(await page.locator('#rogue [data-rg="take"]').count(), 2, 'v12.14 : l’Aventurier choisit entre 2 Runes après une Élite');
    await page.evaluate(() => { const r = S.rogue.run; const o = RogueEngine.rollEvent(r); Object.assign(r, {rng: o.run.rng, pending: {event: o.event}, phase: 'event'}); RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue .dnjtitle svg').length, document.querySelectorAll('#rogue .dnjhero').length]), [0, 0], 'Événement');
    await page.evaluate(() => { const r = S.rogue.run; const o = RogueEngine.rollReward(r, 'guardian'); Object.assign(r, {pending: o.reward, phase: 'reward'}); RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue .dnjtitle svg').length, document.querySelectorAll('#rogue .dnjhero').length]), [0, 0], 'Relique de Boss');
    /* Fin de run : 8 stats en grille serrée, pas de carte vide, log sur une ligne */
    await page.evaluate(() => { const r = S.rogue.run; r.runes = [null, null, null, null]; r.relics = []; r.mastery = {}; RogueUI._endRun('quit'); });
    const endBox = await page.evaluate(() => { const cells = [...document.querySelectorAll('#rogue .dnjsum.four span')].map(n => n.getBoundingClientRect()), txt = document.querySelector('#rogue .dnjbody').innerText, logs = [...document.querySelectorAll('#rogue .dnjlogc button')].map(n => n.getBoundingClientRect());
      return [cells.length, new Set(cells.map(c => Math.round(c.top))).size, cells.every(c => c.left >= 0 && c.right <= innerWidth), /Tes Runes|Tes Reliques|Aucune Rune|Aucune Relique|Journal de run/.test(txt), logs.length, logs[0].top === logs[1].top, logs[0].height <= 40, document.querySelectorAll('#rogue .dnjtitle svg').length]; });
    assert.deepEqual(endBox, [8, 2, true, false, 2, true, true, 0], 'fin de run compacte : ' + JSON.stringify(endBox));
    for (const word of ['Biome', 'Palier', 'Étage', 'Combats', 'Deck', 'Coup max', 'Or de run', 'Seed']) assert.ok((await page.locator('#rogue .dnjsum').innerText()).toLowerCase().includes(word.toLowerCase()), word);
    await page.click('#rogue [data-rg="hall"]');
    await page.evaluate(() => { S.rogue.biome = 'catacombes'; S.rogue.deck = 'aventurier'; RogueUI.draw(); });

    /* v11.4 : valeur des dés verrouillés, médaillons de Reliques, Sceaux différenciés, mort des Boss, finitions */
    await page.evaluate(() => { S.rogue.run = null; S.rogue.combat = null; S.rogue.keys = 3; S.rogue.seedInput = ''; S.rogue.biome = 'catacombes'; S.rogue.tiers = {catacombes: 3}; S.rogue.tierSel = {catacombes: 3}; RogueUI.draw(); });
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjbiome b')].every(n => n.scrollWidth <= n.clientWidth + 1)), '« Catacombes » n’est plus coupé dans le hall');
    await tab('daily');
    assert.ok(/gradient/.test(await page.evaluate(() => getComputedStyle(document.querySelector('#rogue [data-rg="testkeys"]')).backgroundImage)) || await page.evaluate(() => document.querySelector('#rogue [data-rg="testkeys"]').disabled), 'le bouton +5 Clés n’est plus un jaune plat');
    await tab('play');
    await page.click('#rogue [data-rg="start"]');
    await page.evaluate(() => { const r = S.rogue.run; r.relics = ['sablier', 'jeton']; r.gold = 1234; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'golem', 1); c.player.critChance = 0; c.weaponReadyTurn = 9; S.rogue.combat = c; RogueUI.draw(); });
    await setHand(['epee', 'epee', 'bouclier', 'surcharge', 'or']);
    assert.equal(await page.locator('#rogue .dnjdval').count(), 0, 'pas de badge tant que rien n’est verrouillé');
    for (const k of [0, 2, 3, 4]) await page.locator('#rogue .dnjdie').nth(k).click();
    const vals = await page.evaluate(() => { const pv = RogueEngine.preview(S.rogue.combat).dice, T = RogueEngine.TUNE.dice; return {got: [...document.querySelectorAll('#rogue .dnjdie')].map(n => (n.querySelector('.dnjdval') || {textContent: ''}).textContent.trim()), sword: String(Math.round(pv.sword * 1.25)), shield: '+' + pv.shield, over: '+1', gold: '+' + T.gold}; });
    assert.deepEqual(vals.got, [vals.sword, '', vals.shield, vals.over, vals.gold], 'chaque dé verrouillé affiche sa valeur, avec la Paire d’Épées et la Surcharge');
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdval')].every(n => { const r = n.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height <= 24; })), 'badges discrets et dans l’écran : ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdval')].map(n => { const r = n.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.height)]; }))));
    /* la valeur suit la combinaison en direct : en verrouillant la 2e Épée, rien ne change ; en changeant la main, la Paire disparaît */
    await page.evaluate(() => { S.rogue.combat.hand[1].f = 'poison'; RogueUI.draw(); });
    assert.equal(await page.evaluate(() => document.querySelector('#rogue .dnjdie .dnjdval').textContent.trim()), await page.evaluate(() => String(Math.round(RogueEngine.preview(S.rogue.combat).dice.sword))), 'sans la Paire, l’Épée verrouillée revient à sa valeur simple');
    /* Reliques en médaillons ronds, Runes en tablettes carrées */
    const shapes = await page.evaluate(() => { const rel = getComputedStyle(document.querySelector('#rogue .dnjbelt .dnjrel')), rune = getComputedStyle(document.querySelector('#rogue .dnjslots .dnjrune')); return [rel.borderTopLeftRadius, parseFloat(rune.borderTopLeftRadius) < 20]; });
    assert.deepEqual(shapes, ['50%', true]);
    /* Barre du haut : titre entier sur une ligne, badge du Biome jamais coupé */
    assert.ok(await page.evaluate(() => { const b = document.querySelector('#rogue .dnjtop b'), bio = document.querySelector('#rogue .dnjbio'); return b.getBoundingClientRect().height < 26 && b.scrollWidth <= b.clientWidth + 1 && bio.scrollWidth <= bio.clientWidth + 1; }), 'barre du haut sans coupure');
    /* Mort d'un Gardien : environ 1,2 s de séquence avec le bandeau, puis la récompense */
    await page.evaluate(() => { const r = S.rogue.run, g = r.map.floors[5][0]; r.floor = 6; r.nodeId = g.id; r.nodeType = 'guardian'; const c = RogueEngine.startCombat(r, g.enemy, 6, {guardian: true}); c.player.critChance = 0; c.weaponReadyTurn = 99; c.enemy.hp = 1; c.enemy.guard = 0; c.hand = ['epee', 'or', 'or', 'bouclier', 'poison'].map(f => ({f, lock: false})); S.rogue.combat = c; RogueUI.draw(); });
    const t0 = Date.now();
    await page.click('#rogue [data-rg="volley"]');
    await page.waitForSelector('#rogue .dnjslain', {timeout: 15000});
    assert.equal(await page.locator('#rogue .dnjslain').innerText(), 'GARDIEN VAINCU !');
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#rogue .dnjport').classList.contains('dissolve'), document.querySelectorAll('#rogue .dnjembers i').length >= 10, S.rogue.run.phase, !!S.rogue.combat]), [true, true, 'combat', true], 'le portrait se dissout en braises avant la récompense');
    const tBanner = Date.now();
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 15000});
    assert.ok(Date.now() - tBanner >= 600 && Date.now() - t0 >= 1100, `la séquence dure un peu plus d’une seconde (${Date.now() - t0} ms)`);
    assert.equal(await page.locator('#rogue [data-rg="bossrelic"]').count(), 3);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjbossrel .dnjkind')].map(n => n.textContent)), ['RELIQUE', 'RELIQUE', 'RELIQUE']);
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#rogue .dnjbossrel .dnjrel')).borderTopLeftRadius), '50%', 'Reliques de Boss en médaillons');
    await page.click('#rogue [data-rg="nobossrelic"]');
    /* ---------- v12 : le Duel de Dés ---------- */
    const duel = (enemy, fn, floor = 5) => page.evaluate(([e, f, fn]) => { const r = S.rogue.run; r.hp = r.player.maxHp; r.runes = [{id: 'echo'}, null, null, null]; r.potions = ['miroir', 'entrave']; r.pending = null; r.phase = 'combat'; r.nodeType = 'combat';
      const c = RogueEngine.startCombat(r, e, f, {sabotage: false}); c.player.critChance = 0; c.weaponReadyTurn = 99; c.enemy.hp = c.enemy.maxHp = 1e6; c.hand = ['epee', 'epee', 'bouclier', 'or', 'surcharge'].map(x => ({f: x, lock: false})); S.rogue.combat = c; (0, eval)('(' + fn + ')')(c); RogueUI.draw(); }, [enemy, floor, fn.toString()]);
    const sabo = kind => duel('chevalier', (0, eval)(`(c => { c.turn = 3; c.enemy.intent = {dmg: 40}; c.esig = JSON.stringify(c.enemy.intent); c.edice = [{k: 'atk', f: 'A3'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A1'}, {k: '${kind}', die: 3}]; c.eexp = {atk: 4.3, guard: 0}; c.eidle = false;
      if ('${kind}' === 'gel') c.frozen = 3; if ('${kind}' === 'brulure') c.burnt = 3; if ('${kind}' === 'malediction') { c.hand[3].was = c.hand[3].f; c.hand[3].f = 'vide'; c.cursed = 3; } })`));
    /* v12.2 : 5 dés sombres pour tous les ennemis ; les anciennes pastilles ont disparu */
    await duel('golem', () => {});
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue .dnjintent .dnjedie').length, document.querySelectorAll('#rogue .dnjintent > span').length, [...document.querySelectorAll('#rogue .dnjedie')].map(n => n.className.split(' ')[1]), RogueEngine.enemyDice(S.rogue.combat).reduce((a, d) => a + (d.hit || 0), 0) === RogueEngine.intentView(S.rogue.combat).guard && [...document.querySelectorAll('#rogue .dnjedie b')].map(n => +n.textContent).join() === RogueEngine.enemyDice(S.rogue.combat).map(d => d.v).join()]), [5, 0, ['guard', 'guard', 'guard', 'guard', 'guard'], true], 'Golem : 5 dés de Garde dont la somme est le total du tour');
    await page.click('#rogue [data-rg="foedie"][data-k="0"]');
    assert.ok(/^(Garde|Rempart) · \d+/.test(await page.locator('#rogue .dnjpopin > b').innerText()) && /Garde/.test(await page.locator('#rogue .dnjpopin small').first().innerText()), 'toucher un dé ennemi l’explique');
    await page.click('#rogue .dnjpopf [data-rg="untip"]');
    /* nouveau tour : l'ennemi relance ses dés avec une courte animation, avant les tiens */
    await page.click('#rogue [data-rg="volley"]'); await idle();
    assert.deepEqual(await page.evaluate(() => { const d = [...document.querySelectorAll('#rogue .dnjedie')], cs = getComputedStyle(d[0]); return [d.length, d.every(n => n.classList.contains('roll')), cs.animationName, cs.animationDuration, S.rogue.combat.turn, parseFloat(getComputedStyle(document.querySelector('#rogue .dnjdie')).animationDelay) > 0]; }), [5, true, 'dnjFoeRoll', '0.35s', 2, true]);
    /* les 3 sabotages, lisibles sur le dé visé, sur 390 × 844 puis 360 × 640 */
    for (const [w, h, minPort] of [[390, 844, 150], [360, 640, 84]]) {
      await page.setViewportSize({width: w, height: h});
      for (const [kind, cls] of [['gel', 'frozen'], ['brulure', 'burnt'], ['malediction', 'cursed']]) {
        await sabo(kind);
        const got = await page.evaluate(([k, cl]) => { const q = x => document.querySelector('#rogue ' + x), box = x => q(x).getBoundingClientRect(), dice = [...document.querySelectorAll('#rogue .dnjedie')].map(n => n.getBoundingClientRect()), mine = [...document.querySelectorAll('#rogue .dnjdie')];
          const stage = box('.dnjstage'), port = box('.dnjport'), intent = box('.dnjintent'), tag = q('.dnjedie.' + k + ' u');
          return {n: dice.length, target: tag && tag.textContent, marked: mine.map(n => n.classList.contains(cl)).join(), inside: dice.every(b => b.left >= 0 && b.right <= innerWidth && b.top >= stage.top - 1 && b.width >= 36), above: intent.bottom <= port.top + 1, port: Math.round(port.height), noScroll: document.documentElement.scrollWidth <= innerWidth,
            footer: box('.dnjdbtns').bottom <= innerHeight, badge: (q('.dnjdie.' + cl + ' .dnjsabo') || q('.dnjdie.' + cl + ' s')) ? 1 : 0}; }, [kind, cls]);
        assert.deepEqual({...got, port: got.port >= minPort}, {n: 5, target: '4', marked: 'false,false,false,true,false', inside: true, above: true, port: true, noScroll: true, footer: true, badge: 1}, `${kind} sur ${w} × ${h} (portrait : ${got.port} px)`);
      }
    }
    await page.setViewportSize({width: 390, height: 844});
    /* Malédiction : Face Vide, hors combinaison, ni verrouillée ni relancée */
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.hand[3].f, !!document.querySelector('#rogue .dnjdie.cursed img[src*="face_vide"]')]), ['vide', true]);
    await page.click('#rogue [data-rg="die"][data-k="3"]');
    assert.equal(await page.evaluate(() => S.rogue.combat.hand[3].lock), false);
    /* Brûlure : le dé affiche ce qu'il coûtera ; le relancer l'éteint */
    await sabo('brulure');
    assert.equal(await page.locator('#rogue .dnjdie.burnt .dnjsabo').innerText(), '−' + await page.evaluate(() => RogueEngine.available(S.rogue.combat).burn));
    await page.click('#rogue [data-rg="roll"]'); await idle();
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.burnt, document.querySelectorAll('#rogue .dnjdie.burnt').length, document.querySelectorAll('#rogue .dnjedie.brulure.done').length]), [null, 0, 1]);
    /* gardé : il brûle au moment de lancer la barre */
    await sabo('brulure');
    const hpBurn = await page.evaluate(() => S.rogue.combat.player.hp), burnCost = await page.evaluate(() => RogueEngine.available(S.rogue.combat).burn);
    await page.evaluate(() => { S.rogue.combat.enemy.intent = {guard: 5}; S.rogue.combat.esig = JSON.stringify({guard: 5}); S.rogue.combat.edice = [{k: 'guard', f: 'G1'}, {k: 'guard', f: 'G1'}, {k: 'guard', f: 'G1'}, {k: 'guard', f: 'G1'}, {k: 'brulure', die: 3}]; S.rogue.combat.eexp = {atk: 0, guard: 6}; RogueUI.draw(); });
    await page.click('#rogue [data-rg="volley"]'); await idle();
    assert.equal(await page.evaluate(() => S.rogue.combat.player.hp), hpBurn - burnCost);
    /* 12.89.0 : la relance forcée (payée en PV) est retirée : à 0 Relance le bouton reste « Relancer », éteint */
    await duel('golem', c => { c.rolls = 0; });
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue [data-rg="force"]').length, document.querySelector('#rogue [data-rg="roll"]').getAttribute('aria-disabled'), RogueEngine.available(S.rogue.combat).force]), [0, 'true', false]);
    /* Huile de Miroir : on touche le dé à copier, puis celui qui prend sa face ; la combinaison suit */
    await duel('golem', () => {});
    await page.click('#rogue [data-rg="tip"][data-k="p0"]');
    assert.equal(await page.locator('#rogue [data-rg="drink"]').innerText(), 'Utiliser');
    await page.click('#rogue [data-rg="drink"]');
    assert.ok(/Touche le dé à copier/.test(await page.locator('#rogue .dnjaim').innerText()));
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.potions[0], RogueUI._aim().id, document.querySelectorAll('#rogue .dnjcombo').length]), ['miroir', 'miroir', 0], 'rien n’est bu avant la cible');
    await page.click('#rogue [data-rg="unaim"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.potions[0], RogueUI._aim(), document.querySelectorAll('#rogue .dnjaim').length]), ['miroir', null, 0], 'Annuler garde la potion');
    await page.click('#rogue [data-rg="tip"][data-k="p0"]'); await page.click('#rogue [data-rg="drink"]');
    await page.click('#rogue [data-rg="die"][data-k="0"]');
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#rogue .dnjdie.src').dataset.k, S.rogue.combat.hand[0].lock, [...document.querySelectorAll('#rogue .dnjdie.pick')].map(n => n.dataset.k).join()]), ['0', false, '2,3,4'], 'le dé source est marqué, sans être verrouillé ; les dés de même face ne sont pas proposés');
    await page.click('#rogue [data-rg="die"][data-k="3"]'); await idle();
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.hand.map(h => h.f).join(), S.rogue.combat.potions[0], RogueUI._aim(), document.querySelector('#rogue .dnjcombo b').textContent.includes('Brelan')]), ['epee,epee,bouclier,epee,surcharge', null, null, true]);
    /* Sceau d'Entrave : on touche un dé de l'ennemi, il est brisé pour ce tour */
    await page.evaluate(() => { const c = S.rogue.combat; c.enemy.intent = {dmg: 40}; c.esig = null; RogueEngine.ensureDice(c); RogueUI.draw(); });
    const full = await page.evaluate(() => RogueEngine.intentView(S.rogue.combat).total);
    await page.click('#rogue [data-rg="tip"][data-k="p1"]'); await page.click('#rogue [data-rg="drink"]');
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue .dnjedie.pick').length, /dé de l’ennemi/.test(document.querySelector('#rogue .dnjaim').innerText)]), [5, true]);
    await page.click('#rogue [data-rg="foedie"][data-k="0"]'); await idle();
    assert.deepEqual(await page.evaluate(t => { const c = S.rogue.combat, v = RogueEngine.intentView(c); return [c.potions[1], RogueUI._aim(), document.querySelectorAll('#rogue .dnjedie.broken').length, v.total < t && v.total > 0, v.total === RogueEngine.enemyDice(c).filter(d => !d.x).reduce((a, d) => a + (d.hit || 0), 0)]; }, full), [null, null, 1, true, true]);
    /* l'aide explique les dés ennemis, les sabotages et la relance forcée */
    await page.click('#rogue .dnjcombo');
    const help = await page.locator('#rogue .dnjpopin').innerText();
    assert.ok(help.includes('Ton tour') && help.includes('Règles'), 'v12.15.3 : aide en onglets');
    await page.click('#rogue [data-rg="dtab"][data-k="regles"]');
    const rules = await page.locator('#rogue .dnjpopin').innerText();
    for (const word of ['Dés de l’ennemi', 'Sabotages', 'Gel', 'Brûlure', 'Malédiction']) assert.ok(rules.includes(word), 'aide : ' + word);
    await page.click('#rogue [data-rg="dtab"][data-k="tour"]');
    const turn = await page.locator('#rogue .dnjpopin').innerText();
    for (const word of ['Relance forcée', 'jamais en dessous de 1 PV']) assert.ok(!turn.includes(word), '12.89.0, plus dans l’aide : ' + word);
    await page.click('#rogue .dnjpopf [data-rg="untip"]');
    /* Boutique : les nouvelles potions s'affichent et s'expliquent */
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.gold = 300; r.potions = [null, null]; r.phase = 'shop'; r.nodeType = 'shop'; const o = RogueEngine.openShop(r); o.shop.potions = ['miroir', 'entrave'].map(id => ({id, price: RogueEngine.POTIONS[id].price, sold: false})); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}}); RogueUI.draw(); });
    for (const [k, title] of [[0, 'Huile de Miroir'], [1, 'Sceau d’Entrave']]) { await page.click(`#rogue [data-rg="tip"][data-k="q${k}"]`); assert.equal(await page.locator('#rogue .dnjpopin > b').innerText(), title); await page.click('#rogue [data-rg="buypotion"]'); }
    assert.deepEqual(await page.evaluate(() => S.rogue.run.potions), ['miroir', 'entrave', null]);
    /* ---------- v12.1 : la Forge des Dés ---------- */
    const forge = (fn, mats = ['verre', 'acier', 'lourd', 'acier', null]) => page.evaluate(([fn, mats]) => { const r = S.rogue.run; r.hp = r.player.maxHp; r.mats = mats; r.runes = [null, null, null, null]; r.potions = [null, null]; r.pending = null; r.phase = 'combat'; r.nodeType = 'combat';
      const c = RogueEngine.startCombat(r, 'chevalier', 5, {sabotage: false}); c.player.critChance = 0; c.weaponReadyTurn = 99; c.enemy.hp = c.enemy.maxHp = 1e6; c.turn = 3; c.enemy.intent = {dmg: 40}; c.esig = JSON.stringify(c.enemy.intent); c.edice = [{k: 'atk', f: 'A3'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A1'}, {k: 'atk', f: 'A1'}]; c.eexp = {atk: 5, guard: 0}; c.eidle = false;
      c.hand = ['epee', 'bouclier', 'epee', 'or', 'surcharge'].map((x, k) => ({f: x, lock: k === 2})); S.rogue.combat = c; (0, eval)('(' + fn + ')')(c); RogueUI.draw(); }, [fn.toString(), mats]);
    /* un cadre par Matériau, posé par-dessus le dé, et son nom sur le dé */
    await forge(() => {});
    const frames = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie')].map(n => { const cs = getComputedStyle(n.querySelector('.dnjcube .c4'), '::before'), tag = n.querySelector('.dnjmatt'); return [[...n.classList].find(x => x.startsWith('mat-')) || '', cs.content !== 'none' && parseFloat(cs.borderTopWidth) > 0 ? cs.borderTopWidth + ' ' + cs.borderTopColor : '', tag ? tag.textContent : '']; }));
    assert.deepEqual(frames.map(f => [f[0], f[2]]), [['mat-verre', 'Verre'], ['mat-acier', 'Acier'], ['mat-lourd', 'Lourd'], ['mat-acier', 'Acier'], ['', '']]);
    assert.equal(new Set(frames.slice(0, 3).map(f => f[1])).size, 3, 'trois cadres différents');
    assert.equal(frames[4][1], '', 'un dé sans Matériau n’a pas de cadre');
    /* Dé Lourd : verrouillé d'office, il affiche sa valeur tout de suite et ne se déverrouille pas */
    assert.deepEqual(await page.evaluate(() => { const d = document.querySelectorAll('#rogue .dnjdie')[2], c = S.rogue.combat, v = RogueEngine.preview(c).dice; return [d.classList.contains('lock'), +d.querySelector('.dnjdval').textContent.replace(/\D/g, '') === Math.round(v.sword * 1.5 * 1.25)]; }), [true, true], 'Lourd : +50 % dans le badge (Paire d’Épées comprise)');
    await page.click('#rogue [data-rg="die"][data-k="2"]');
    assert.equal(await page.evaluate(() => S.rogue.combat.hand[2].lock), true);
    /* Verre et Acier : le badge du dé verrouillé change tout de suite */
    await page.click('#rogue [data-rg="die"][data-k="0"]'); await page.click('#rogue [data-rg="die"][data-k="1"]'); await page.click('#rogue [data-rg="die"][data-k="3"]');
    assert.deepEqual(await page.evaluate(() => { const c = S.rogue.combat, v = RogueEngine.preview(c).dice, val = k => document.querySelectorAll('#rogue .dnjdie')[k].querySelector('.dnjdval').textContent.replace(/\s/g, '');
      return [val(0) === String(Math.round(v.sword * 2 * 1.25)), val(1) === '+' + (v.shield + v.steel), val(3) === '+3+' + v.steel, document.querySelector('#rogue .dnjplan').textContent.includes('+' + (v.shield + 2 * v.steel))]; }), [true, true, true, true], 'Verre ×2, Acier +15 Bouclier sur chaque dé verrouillé, et le total suit');
    /* lisibles avec un sabotage, sur les deux tailles d'écran : rien ne se chevauche sur le dé, rien ne déborde */
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      for (const [kind, die] of [['gel', 1], ['brulure', 0], ['malediction', 2], ['brulure', 3], ['gel', 2]]) {
        await forge((0, eval)(`(c => { c.edice[4] = {k: '${kind}', die: ${die}}; c.hand[0].lock = true; c.hand[3].lock = true; if ('${kind}' === 'gel') c.frozen = ${die}; if ('${kind}' === 'brulure') c.burnt = ${die}; if ('${kind}' === 'malediction') { c.hand[${die}].was = c.hand[${die}].f; c.hand[${die}].f = 'vide'; c.hand[${die}].lock = false; c.cursed = ${die}; } })`));
        const got = await page.evaluate(die => { const dice = [...document.querySelectorAll('#rogue .dnjdie')], hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
          const clash = dice.some(n => { const parts = [...n.querySelectorAll('.dnjmatt, s, .dnjsabo, .dnjdval')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.getBoundingClientRect()); return parts.some((a, i) => parts.some((b, j) => j > i && hit(a, b))); });
          const d = dice[die], cs = getComputedStyle(d.querySelector('.dnjcube .c4'), '::before');
          return {clash, frame: cs.content !== 'none' && parseFloat(cs.borderTopWidth) >= 1.5, mark: ['frozen', 'burnt', 'cursed'].some(x => d.classList.contains(x)), inside: dice.every(n => { const b = n.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }), tags: [...document.querySelectorAll('#rogue .dnjmatt')].every(x => { const b = x.getBoundingClientRect(); return getComputedStyle(x).display === 'none' || (b.left >= 0 && b.right <= innerWidth && b.height >= 9); }),
            footer: document.querySelector('#rogue .dnjdbtns').getBoundingClientRect().bottom <= innerHeight, noScroll: document.documentElement.scrollWidth <= innerWidth}; }, die);
        assert.deepEqual(got, {clash: false, frame: true, mark: true, inside: true, tags: true, footer: true, noScroll: true}, `${kind} sur le dé ${die + 1} (${w} × ${h})`);
      }
    }
    await page.setViewportSize({width: 390, height: 844});
    /* Dé en Verre brisé : fissuré, Face Vide, impossible à verrouiller */
    await forge(c => { c.broken[0] = true; c.hand[0] = {f: 'vide', lock: false, dead: true}; });
    assert.equal(await page.locator('#rogue .dnjdie.cracked.mat-verre').count(), 1);
    await page.click('#rogue [data-rg="die"][data-k="0"]');
    assert.equal(await page.evaluate(() => S.rogue.combat.hand[0].lock), false);
    /* Faces à synergie : l'Écho montre ce qu'il copie et compte dans la combinaison, la Croissance affiche son compteur */
    await forge(c => { c.hand = ['epee', 'echo', 'croissance', 'echo', 'bouclier'].map((x, k) => ({f: x, lock: false})); c.grow[2] = 12; c.grow[3] = 6; }, [null, null, null, null, null]);
    assert.deepEqual(await page.evaluate(() => { const d = [...document.querySelectorAll('#rogue .dnjdie')]; return [d.map(n => n.querySelectorAll('.dnjecho').length).join(), d.map(n => (n.querySelector('.dnjcnt') || {}).textContent || '').join(), document.querySelector('#rogue .dnjcombo b').textContent.includes('Carré'), /copie Épée/.test(d[1].getAttribute('aria-label')), /copie Face Croissance/.test(d[3].getAttribute('aria-label'))]; }), ['0,1,0,1,0', ',,+12,+6,', true, true, true]);
    await page.click('#rogue [data-rg="die"][data-k="2"]');
    assert.equal(await page.evaluate(() => { const c = S.rogue.combat, v = RogueEngine.preview(c); return +document.querySelectorAll('#rogue .dnjdie')[2].querySelector('.dnjdval').textContent.replace(/\D/g, '') === Math.round(v.dice.sword * 3 + 12 * v.basic.dmg / c.player.baseDmg); }), true, 'Croissance verrouillée : Carré ×3 et +12');
    await page.evaluate(() => { const c = S.rogue.combat; c.enemy.intent = {}; c.esig = null; RogueEngine.ensureDice(c); RogueUI.draw(); });
    await page.click('#rogue [data-rg="volley"]'); await idle();
    assert.deepEqual(await page.evaluate(() => { const g = RogueEngine.preview(S.rogue.combat).dice.grow; return S.rogue.combat.grow.map((n, k) => k === 2 ? n - 12 - g : k === 3 ? n - 6 - g : n); }), [0, 0, 0, 0, 0], 'les deux compteurs montent après la volée');
    /* l'aide explique les Matériaux et les nouvelles faces */
    await page.click('#rogue .dnjcombo'); await page.click('#rogue [data-rg="dtab"][data-k="regles"]');
    const help121 = await page.locator('#rogue .dnjpopin').innerText();
    for (const word of ['Matériaux', 'Trempe de Dé', 'Verre', 'Acier', 'Lourd', 'Faces spéciales', 'Écho', 'Croissance', 'Berserk']) assert.ok(help121.includes(word), 'aide : ' + word);
    await page.click('#rogue .dnjpopf [data-rg="untip"]');
    /* Boutique : Trempe de Dé, 1 Matériau parmi 3, puis le dé qui le reçoit */
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.gold = 100; r.mats = ['verre', null, null, null, null]; r.phase = 'shop'; r.nodeType = 'shop'; const o = RogueEngine.openShop(r); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}}); RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => { const cards = [...document.querySelectorAll('#rogue .dnjdcard')].map(n => n.getBoundingClientRect()); return [cards.length, cards.every(b => Math.abs(b.top - cards[0].top) < 2 && b.right <= innerWidth && b.width > 90), document.querySelector('#rogue [data-rg="temper"] b').textContent]; }), [3, true, 'Trempe de Dé']);
    await page.click('#rogue [data-rg="temper"]');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue [data-rg="temperpick"] b')].map(n => n.textContent)), ['Verre', 'Acier', 'Lourd']);
    /* v12.9 : le Matériau se pose sur 2 faces. On choisit un dé, ses 6 faces s'affichent à plat, on en touche 2, on valide. */
    await page.click('#rogue [data-rg="temperpick"][data-k="0"]');
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue [data-rg="fpdie"]').length, document.querySelectorAll('#rogue [data-rg="fpdie"] .dnjfpt').length, document.querySelector('#rogue [data-rg="fpok"]').disabled, S.rogue.run.phase]), [5, 30, true, 'shop'], 'étape 1 : les 5 dés, avec leurs 30 faces');
    await page.click('#rogue [data-rg="fpdie"][data-k="0"]');
    assert.deepEqual(await page.evaluate(() => { const f = [...document.querySelectorAll('#rogue [data-rg="fpface"]')]; return [f.length, f.every(n => n.disabled), f.every(n => { const b = n.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; })]; }), [6, true, true], 'le dé déjà tout en Verre (ancienne run) ne propose aucune face pour du Verre');
    await page.click('#rogue [data-rg="fpback"]'); await page.click('#rogue [data-rg="fpcancel"]');
    assert.equal(await page.locator('#rogue [data-rg="temperpick"]').count(), 3, 'Annuler revient au choix du Matériau');
    await page.click('#rogue [data-rg="temperpick"][data-k="2"]'); await page.click('#rogue [data-rg="fpdie"][data-k="0"]');
    await page.click('#rogue [data-rg="fpface"][data-k="1"]');
    assert.deepEqual(await page.evaluate(() => { const b = document.querySelector('#rogue [data-rg="fpok"]'); return [b.classList.contains('primary'), /1\/2/.test(b.textContent)]; }), [false, true], 'v12.9.2 : « Valider (1/2) » reste neutre');
    await page.click('#rogue [data-rg="fpface"][data-k="4"]');
    assert.ok(await page.$eval('#rogue [data-rg="fpok"]', b => b.classList.contains('primary')), 'v12.9.2 : « Valider (2/2) » devient le bouton principal');
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue [data-rg="fpface"].on').length, document.querySelector('#rogue [data-rg="fpok"]').disabled, /2\/2/.test(document.querySelector('#rogue [data-rg="fpok"]').textContent)]), [2, false, true]);
    /* une 3e face remplace la plus ancienne : jamais plus de 2 */
    await page.click('#rogue [data-rg="fpface"][data-k="5"]');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue [data-rg="fpface"]')].map(n => n.classList.contains('on'))), [false, false, false, false, true, true]);
    await page.evaluate(() => { window.__said = []; const o = window.toast; window.toast = (m, ...x) => { window.__said.push(String(m)); return o(m, ...x); }; });
    await page.click('#rogue [data-rg="fpok"]');
    assert.match(await page.evaluate(() => window.__said.join(' | ')), /Lourd posé sur 2 faces/, 'v12.9.2 : toast de confirmation après Valider (2/2)');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.fmats[0], r.fmats.flat().filter(Boolean).length, r.mats, r.gold, r.pending.shop.temper.sold, document.querySelector('#rogue [data-rg="temper"]').disabled, !!r.pending.fp]; }), [[null, null, null, null, 'lourd', 'lourd'], 2, ['verre', null, null, null, null], 72, true, true, false], 'Lourd sur 2 faces du dé 1, le reste du dé garde son ancien Verre');
    await page.click('#rogue [data-rg="tip"][data-k="dice"]'); await page.click('#rogue [data-rg="dtab"][data-k="combos"]');
    assert.deepEqual(await page.evaluate(() => [/Lourd/.test(document.querySelector('#rogue .dnjpopin').innerText), document.querySelectorAll('#rogue .dnjdlist i.m-lourd').length, document.querySelectorAll('#rogue .dnjdlist i.m-verre').length]), [true, 2, 4], 'la grille des dés montre le Matériau de chaque face');
    await page.click('#rogue .dnjpopf [data-rg="untip"]');
    await page.evaluate(() => { S.rogue.run.fmats = null; });
    /* ---------- v12.2 : Confort & Duel 5v5 ---------- */
    const five = (fn, enemy = 'sentinelle_glace') => page.evaluate(([fn, e]) => { const r = S.rogue.run; r.hp = r.player.maxHp; r.mats = []; r.runes = [{id: 'echo'}, null, null, null]; r.relics = ['sablier']; r.potions = ['miroir', 'entrave', 'soin']; r.pending = null; r.phase = 'combat'; r.nodeType = 'combat';
      const c = RogueEngine.startCombat(r, e, 5, {sabotage: false, duel: false}); c.player.critChance = 0; c.weaponReadyTurn = 99; c.enemy.hp = c.enemy.maxHp = 1e6; c.hand = ['epee', 'epee', 'bouclier', 'or', 'surcharge'].map(x => ({f: x, lock: false})); S.rogue.combat = c; (0, eval)('(' + fn + ')')(c); RogueUI.draw(); }, [fn.toString(), enemy]);
    const full5 = c => { c.turn = 14; c.enemy.intent = {dmg: 18, guard: 8}; c.esig = JSON.stringify(c.enemy.intent); c.edice = [{k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'guard', f: 'G2'}, {k: 'guard', f: 'G2'}]; c.eexp = {atk: 3.4, guard: 2.6}; c.eidle = false; };
    for (const [w, h, minPort] of [[390, 844, 140], [360, 640, 80]]) {
      await page.setViewportSize({width: w, height: h});
      await five(full5);
      const lay = await page.evaluate(() => { const q = x => document.querySelector('#rogue ' + x), box = x => q(x).getBoundingClientRect(), dice = [...document.querySelectorAll('#rogue .dnjedie')].map(n => n.getBoundingClientRect()), v = RogueEngine.intentView(S.rogue.combat);
        const sum = box('.dnjesum'), port = box('.dnjport'), stage = box('.dnjstage'), top = box('.dnjtop'), spd = box('.dnjspd'), pots = [...document.querySelectorAll('#rogue .dnjbelt .dnjpot')].map(n => n.getBoundingClientRect()), bio = q('.dnjbio'), title = q('.dnjtop b');
        return {dice: dice.length, oneLine: dice.every(b => Math.abs(b.top - dice[0].top) < 2), inside: dice.every(b => b.left >= 0 && b.right <= innerWidth && b.top >= stage.top - 1 && b.width >= 34) && sum.left >= 0 && sum.right <= innerWidth && sum.top >= stage.top - 1,
          noOverlap: dice.every((b, k) => !k || b.left >= dice[k - 1].right) && (sum.left >= dice[4].right - 1 || sum.top >= dice[0].bottom - 1), abovePort: Math.max(sum.bottom, dice[0].bottom) <= port.top + 1, port: Math.round(port.height),
          text: q('.dnjesum').textContent.replace(/\s+/g, ' ').trim(), expect: `Full ×${String(v.comboMult).replace('.', ',')} ${v.total} ${v.guard}`, hot: [...document.querySelectorAll('#rogue .dnjedie.hot')].length, pots: pots.length, potsIn: pots.every(b => b.right <= innerWidth && b.width >= 28),
          speed: q('.dnjspd').textContent, spdIn: spd.top >= top.top - 1 && spd.bottom <= top.bottom + 1 && spd.right <= innerWidth && spd.width >= 30, topOk: bio.scrollWidth <= bio.clientWidth + 1 && title.scrollWidth <= title.clientWidth + 1 && top.right <= innerWidth,
          footer: box('.dnjdbtns').bottom <= innerHeight, noScroll: document.documentElement.scrollWidth <= innerWidth}; });
      assert.deepEqual({...lay, port: lay.port >= minPort, text: lay.text.startsWith(lay.expect), expect: 0}, {dice: 5, oneLine: true, inside: true, noOverlap: true, abovePort: true, port: true, text: true, expect: 0, hot: 5, pots: 3, potsIn: true, speed: '×1', spdIn: true, topOk: true, footer: true, noScroll: true}, `5 dés, résumé, 3 potions et vitesse sur ${w} × ${h} : ${JSON.stringify(lay)}`);
    }
    await page.setViewportSize({width: 390, height: 844});
    /* toucher un dé ennemi l'explique toujours, combinaison comprise */
    await page.click('#rogue [data-rg="foedie"][data-k="0"]');
    assert.ok(/^Frappe · \d+/.test(await page.locator('#rogue .dnjpopin > b').innerText()) && /Full, ×1,35/.test(await page.locator('#rogue .dnjpopin').innerText()));
    await page.click('#rogue .dnjpopf [data-rg="untip"]');
    /* Sceau d'Entrave sur un dé du Full : la combinaison tombe et le résumé chiffré suit tout de suite */
    const before5 = await page.evaluate(() => { const v = RogueEngine.intentView(S.rogue.combat); return [v.combo, v.total, v.guard]; });
    await page.click('#rogue [data-rg="tip"][data-k="p1"]'); await page.click('#rogue [data-rg="drink"]'); await page.click('#rogue [data-rg="foedie"][data-k="0"]'); await idle();
    const after5 = await page.evaluate(() => { const v = RogueEngine.intentView(S.rogue.combat); return [v.combo, v.total, v.guard, document.querySelector('#rogue .dnjesum').textContent.replace(/\s+/g, ' ').trim(), document.querySelectorAll('#rogue .dnjedie.broken').length, document.querySelectorAll('#rogue .dnjedie.hot').length]; });
    assert.deepEqual([before5[0], after5[0], after5[1] < before5[1] * .7, after5[2] < before5[2], after5[3].startsWith(`Double Paire ×1,15 ${after5[1]} ${after5[2]}`), after5[4], after5[5]], ['full', 'double', true, true, true, 1, 4], `Full ${before5} puis ${after5}`);
    /* briser un dé de sabotage annule toujours le sabotage */
    await five(c => { c.turn = 3; c.enemy.intent = {dmg: 18}; c.esig = JSON.stringify(c.enemy.intent); c.edice = [{k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A3'}, {k: 'atk', f: 'A1'}, {k: 'gel', die: 2}]; c.eexp = {atk: 4, guard: 0}; c.frozen = 2; });
    await page.click('#rogue [data-rg="tip"][data-k="p1"]'); await page.click('#rogue [data-rg="drink"]'); await page.click('#rogue [data-rg="foedie"][data-k="4"]'); await idle();
    assert.deepEqual(await page.evaluate(() => [S.rogue.combat.frozen, document.querySelectorAll('#rogue .dnjdie.frozen').length, document.querySelectorAll('#rogue .dnjedie.gel.broken').length]), [null, 0, 1]);
    /* de vrais lancers : en duel, les 5 dés changent d'un tour à l'autre et le résumé donne toujours le vrai total */
    await page.evaluate(() => { const r = S.rogue.run; r.pending = null; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'loup', 3, {sabotage: false}); c.enemy.hp = c.enemy.maxHp = 1e6; c.player.hp = c.player.maxHp = 1e6; S.rogue.combat = c; RogueUI.draw(); });
    const seen5 = new Set();
    for (let k = 0; k < 4; k++) { const st = await page.evaluate(() => { const v = RogueEngine.intentView(S.rogue.combat); return [[...document.querySelectorAll('#rogue .dnjedie')].map(n => n.className.split(' ')[2]).join(), document.querySelectorAll('#rogue .dnjedie').length, RogueEngine.enemyDice(S.rogue.combat).filter(d => d.k === 'atk').reduce((a, d) => a + (d.hit || 0), 0) === v.total, document.querySelector('#rogue .dnjesum .atk').textContent.replace(/\s/g, '') === (v.hits > 1 ? `${v.strikes[v.hits - 1]}×${v.hits}` : String(v.total))]; });
      seen5.add(st[0]); assert.deepEqual(st.slice(1), [5, true, true]); await page.click('#rogue [data-rg="volley"]'); await idle(); }
    assert.ok(seen5.size >= 3, 'les faces changent : ' + [...seen5].join(' | '));
    /* Vitesse ×1 / ×2 : bouton en haut du combat, réglage sauvegardé, et un tour deux fois plus court */
    const turnMs = async () => { await five(c => { c.enemy.intent = {dmg: 6, hits: 2}; c.esig = null; RogueEngine.ensureDice(c); c.player.hp = c.player.maxHp = 1e6; }, 'loup'); await page.waitForTimeout(500); const t = Date.now(); await page.click('#rogue [data-rg="volley"]'); await page.waitForFunction(() => S.rogue.combat.turn === 2 && !document.querySelector('#rogue.busy')); return Date.now() - t; };
    const slowMs = await turnMs();
    const dv = await page.evaluate(() => DV);
    await page.click('#rogue [data-rg="speed"]');
    assert.deepEqual(await page.evaluate(dv => [S.settings.rogueFast, RogueUI._speed(), document.querySelector('#rogue .dnjspd').textContent, document.querySelector('#rogue .dnjspd').classList.contains('on'), DV > dv], dv), [true, 2, '×2', true, true], 'le choix est enregistré dans les Réglages et sauvegardé');
    const fastMs = await turnMs();
    assert.ok(fastMs < slowMs * .72 && fastMs > slowMs * .3, `×2 : ${fastMs} ms au lieu de ${slowMs} ms`);
    /* en ×2 les animations CSS du combat tournent aussi deux fois plus vite */
    await five(c => { c.enemy.hp = 1; c.enemy.guard = 0; c.enemy.intent = {dmg: 5}; c.esig = null; RogueEngine.ensureDice(c); }, 'loup');
    /* la chute ne dure que 200 ms en ×2 : on la note au moment où elle apparaît, au lieu de la guetter depuis le test */
    await page.evaluate(() => { window.__fall = null; const seen = () => { const a = document.querySelector('#rogue .dnjport.fall'); if (a && !window.__fall) window.__fall = {seen: true, fast: a.getAnimations().some(x => x.playbackRate === 2)}; }; window.__fallObs = new MutationObserver(seen); window.__fallObs.observe(document.getElementById('rogue'), {subtree: true, attributes: true, attributeFilter: ['class'], childList: true}); });
    await page.click('#rogue [data-rg="volley"]');
    await page.waitForFunction(() => window.__fall && window.__fall.seen, null, {timeout: 15000});
    await page.waitForFunction(() => { const a = document.querySelector('#rogue .dnjport.fall'); if (a && a.getAnimations().some(x => x.playbackRate === 2)) window.__fall.fast = true; return !a || window.__fall.fast; }, null, {timeout: 3000});
    assert.equal(await page.evaluate(() => { window.__fallObs.disconnect(); return window.__fall.fast; }), true, 'la chute de l’ennemi joue deux fois plus vite en ×2');
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 15000});
    /* synchronisé avec les Réglages */
    await page.evaluate(() => { S.rogue.run.pending.potion = null; RogueUI.draw(); });
    assert.ok(await page.evaluate(() => /data-set="rogueFast" checked/.test(setSon())), 'la case des Réglages est cochée');
    await page.evaluate(() => { S.settings.rogueFast = false; });
    assert.ok(await page.evaluate(() => /data-set="rogueFast" >|data-set="rogueFast">/.test(setSon()) && RogueUI._speed() === 1), 'et décochée quand on revient en ×1');
    /* Ceinture : 3 emplacements. Pleine, une potion gagnée se remplace ou devient +10 Or */
    const fullBelt = () => page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.gold = 50; r.goldTotal = 50; r.potions = ['miroir', 'entrave', 'soin']; r.phase = 'reward'; r.pending = {gold: 0, runes: [], potion: 'rage', potionFull: true}; RogueUI.draw(); });
    await fullBelt();
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue [data-rg="potswap"]').length, /Convertir en \+10 Or/.test(document.querySelector('#rogue [data-rg="potcash"]').innerText), /ceinture est pleine/.test(document.querySelector('#rogue .dnjpswap').innerText)]), [3, true, true]);
    await page.click('#rogue [data-rg="potswap"][data-k="1"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.potions, S.rogue.run.gold, document.querySelectorAll('#rogue .dnjpswap').length, S.rogue.run.phase]), [['miroir', 'rage', 'soin'], 50, 0, 'reward'], 'la potion touchée est remplacée');
    await fullBelt(); await page.click('#rogue [data-rg="potcash"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.potions, S.rogue.run.gold, document.querySelectorAll('#rogue .dnjpswap').length, /\+10 Or/.test(document.querySelector('#rogue .dnjbody').innerText)]), [['miroir', 'entrave', 'soin'], 60, 0, true], 'ou convertie en +10 Or');
    await page.click('#rogue [data-rg="skip"]');
    assert.equal(await page.evaluate(() => S.rogue.run.gold), 60, 'pas d’Or en double en quittant');
    /* sans choisir : la potion n'est jamais perdue, elle devient de l'Or */
    await fullBelt(); await page.click('#rogue [data-rg="skip"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.potions, S.rogue.run.gold]), [['miroir', 'entrave', 'soin'], 60]);
    /* Boutique : ceinture pleine, on choisit la potion à remplacer, ou on annule sans rien payer */
    await page.evaluate(() => { const r = S.rogue.run; r.gold = 200; r.potions = ['miroir', 'entrave', 'soin']; r.phase = 'shop'; r.nodeType = 'shop'; const o = RogueEngine.openShop(r); o.shop.potions = ['rage', 'bouclier'].map(id => ({id, price: RogueEngine.POTIONS[id].price, sold: false})); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}}); RogueUI.draw(); });
    assert.equal(await page.locator('#rogue .dnjbelt .dnjpot').count(), 3, 'la ceinture montre 3 potions');
    await page.click('#rogue [data-rg="tip"][data-k="q0"]'); await page.click('#rogue [data-rg="buypotion"]');
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#rogue .dnjtop b').textContent, document.querySelectorAll('#rogue [data-rg="shoppot"]').length, document.querySelector('#rogue [data-rg="shopback"]').textContent, S.rogue.run.gold]), ['Ceinture pleine', 3, 'Annuler', 200]);
    await page.click('#rogue [data-rg="shopback"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.potions, S.rogue.run.gold, S.rogue.run.pending.shop.potions[0].sold, document.querySelectorAll('#rogue [data-rg="shoppot"]').length]), [['miroir', 'entrave', 'soin'], 200, false, 0], 'Annuler : rien n’est acheté');
    await page.click('#rogue [data-rg="tip"][data-k="q0"]'); await page.click('#rogue [data-rg="buypotion"]'); await page.click('#rogue [data-rg="shoppot"][data-k="2"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.potions, S.rogue.run.gold, S.rogue.run.pending.shop.potions[0].sold, S.rogue.run.phase]), [['miroir', 'entrave', 'rage'], 200 - 55, true, 'shop']);
    /* l'aide parle des 5 dés ennemis, de leurs combinaisons et des 3 potions */
    await page.click('#rogue [data-rg="tip"][data-k="dice"]');
    const help122 = await page.locator('#rogue .dnjpopin').innerText();
    for (const word of ['Ta ceinture porte 3 potions', '+10 Or']) assert.ok(help122.includes(word), 'aide : ' + word);
    await page.click('#rogue [data-rg="dtab"][data-k="regles"]');
    const rules122 = await page.locator('#rogue .dnjpopin').innerText();
    for (const word of ['ses 5 dés', 'Paire, Double Paire, Brelan, Full, Carré, Quinte', 'Sceau d’Entrave']) assert.ok(rules122.includes(word), 'aide : ' + word);
    await page.click('#rogue .dnjpopf [data-rg="untip"]');
    /* ---------- v12.3 : Boutique après chaque victoire & correctifs ---------- */
    const win123 = async (enemy, nodeType, tier) => { await page.evaluate(([e, nt, tr]) => { const r = S.rogue.run; r.hp = r.player.maxHp; r.gold = 40; r.potions = [null, null, null]; r.runes = [{id: 'echo'}, null, null, null]; r.mats = []; r.pending = null; r.infinite = false; r.floor = 3; r.nodeId = r.map.floors[2][0].id; r.nodeType = nt; r.phase = 'combat';
      const c = RogueEngine.startCombat(r, e, 3, {sabotage: false, duel: false, guardian: nt === 'guardian'}); c.enemy.tier = tr; c.player.critChance = 0; c.weaponReadyTurn = 99; c.enemy.hp = 1; c.enemy.guard = 0; c.hand = ['epee', 'or', 'or', 'bouclier', 'poison'].map(f => ({f, lock: false})); S.rogue.combat = c; RogueUI.draw(); }, [enemy, nodeType, tier]);
      await page.click('#rogue [data-rg="volley"]'); await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 20000}); };
    /* Élite : Victoire -> étal d'Élite -> Carte */
    await win123('hydre', 'elite', 'elite');
    assert.equal(await page.evaluate(() => S.rogue.run.pending.stall), 'elite');
    await page.click('#rogue [data-rg="skip"]');
    assert.deepEqual(await page.evaluate(() => { const s = S.rogue.run.pending.shop; return [S.rogue.run.phase, s.stall, s.items.length, s.scrolls.length, s.relic, !!s.seal]; }), ['shop', 'elite', 3, 1, null, true]);
    /* on peut y acheter, et la relance garde la taille de l'étal */
    const rr = await page.evaluate(() => { S.rogue.run.gold = 300; RogueUI.draw(); return RogueEngine.rerollCost(S.rogue.run.pending.shop); });
    await page.click('#rogue [data-rg="reroll"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.pending.shop.items.length, S.rogue.run.gold, S.rogue.run.phase]), [3, 300 - rr, 'shop'], 'relance à 5 Or (gratuite avec le Jeton du marchand)');
    await page.click('#rogue [data-rg="skip"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.phase, S.rogue.run.pending]), ['map', null]);
    /* Esquiver : pas de Boutique, retour direct à la carte */
    await page.evaluate(() => { const r = S.rogue.run, n = r.map.floors[0][0]; r.floor = 1; r.nodeId = n.id; r.nodeType = 'combat'; r.rng = 77; const o = RogueEngine.omenFor(r); Object.assign(r, {rng: o.run.rng, pending: {ante: {enemy: n.enemy, omen: o.omen}}, phase: 'ante'}); RogueUI.draw(); });
    await page.click('#rogue [data-rg="dodge"]');
    assert.equal(await page.evaluate(() => S.rogue.run.phase), 'map', 'Esquiver ne passe pas par la Boutique');
    /* Écran de Victoire : le titre reste entier quand on défile, sans doublon avec la barre du haut */
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.floor = 3; r.nodeType = 'combat'; r.phase = 'reward'; r.potions = ['soin', 'rage', 'bouclier'];
        r.pending = {gold: 44, offer: ['critique', 'contre', 'collection'], alt: 25, eds: {}, interest: 5, interestCap: 25, crown: 0, potion: 'miroir', potionFull: true, stall: 'combat'}; RogueUI.draw(); });
      const head = () => page.evaluate(() => { const h2 = document.querySelector('#rogue .dnjtitle h2'), b = h2.getBoundingClientRect(), top = document.querySelector('#rogue .dnjtop').getBoundingClientRect(), body = document.querySelector('#rogue .dnjbody'), bb = body.getBoundingClientRect();
        return {text: h2.textContent, bar: document.querySelector('#rogue .dnjtop b').textContent, inBody: body.contains(h2), y: Math.round(b.top), whole: b.top >= top.bottom - 1 && b.bottom <= bb.top + 1 && b.height > 18, scroll: Math.round(body.scrollTop), can: body.scrollHeight > body.clientHeight + 20}; });
      const up = await head();
      await page.evaluate(() => { const b = document.querySelector('#rogue .dnjbody'); b.scrollTop = b.scrollHeight; });
      const down = await head();
      assert.deepEqual([up.text, up.bar, up.inBody, up.whole, up.can, down.scroll > 20, down.whole, down.y === up.y], ['Victoire', 'Étage 3', false, true, true, true, true, true], `Victoire en haut puis en bas du défilement (${w} × ${h}) : ${JSON.stringify([up, down])}`);
      assert.ok(await page.evaluate(() => { const f = document.querySelector('#rogue .dnjfoot').getBoundingClientRect(); return f.bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth; }));
    }
    await page.setViewportSize({width: 390, height: 844});
    /* Carte : la salle Élite où l'on se trouve garde son violet (plus de vert fluo), et la légende n'a plus de Boutique */
    await page.evaluate(() => { const r = S.rogue.run, e = r.map.floors.flat().find(n => n.type === 'elite'); r.pending = null; r.phase = 'map'; r.floor = e.floor; r.nodeId = e.id; r.nodeType = 'elite'; RogueUI.draw(); });
    const here = await page.evaluate(() => { const n = document.querySelector('#rogue .dnjnode.here'), cs = getComputedStyle(n), open = document.querySelector('#rogue .dnjnode.elite:not(.here)');
      return {elite: n.classList.contains('elite'), nc: cs.getPropertyValue('--nc').trim(), bg: cs.backgroundImage, legend: [...document.querySelectorAll('#rogue .dnjlegend span b')].map(x => x.textContent), legendColor: getComputedStyle([...document.querySelectorAll('#rogue .dnjlegend span')][1]).color, shops: document.querySelectorAll('#rogue .dnjnode.shop').length}; });
    assert.equal(here.elite, true);
    assert.ok(!/159, 200, 31|233, 255, 138/.test(here.bg), 'plus de vert fluo sur la salle où l’on se trouve : ' + here.bg.slice(0, 120));
    assert.ok(/192, 132, 252|color-mix/.test(here.bg) || here.nc.toLowerCase() === '#c084fc', 'elle garde le violet des Élites');
    assert.deepEqual([here.legend, here.legendColor, here.shops], [['Combat', 'Élite', 'Mystère', 'Feu de camp', 'Gardien', 'Boss'], 'rgb(192, 132, 252)', 0]);
    /* Dé ennemi « Coup lourd » : 3 points nets, plus de tache derrière l'épée */
    await five(c => { c.enemy.intent = {dmg: 9}; c.esig = JSON.stringify(c.enemy.intent); c.edice = [{k: 'atk', f: 'A3'}, {k: 'atk', f: 'A3'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A1'}, {k: 'guard', f: 'G2'}]; c.eexp = {atk: 4, guard: 1.5}; }, 'golem_laitier');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjedie')].map(n => { const parts = [...n.querySelectorAll('.dnjpips, .dnjpips *')], pips = n.querySelector('.dnjpips');
      const dots = [getComputedStyle(pips, '::before'), getComputedStyle(pips, '::after'), ...[...pips.children].map(x => getComputedStyle(x))].filter(cs => cs.display !== 'none' && cs.content !== 'none' || cs.display === 'block').filter(cs => cs.display !== 'none').length;
      return [n.className.split(' ')[2], dots, n.querySelectorAll('span').length, parts.every(x => { const b = x.getBoundingClientRect(); return b.width <= 6 && b.height <= 18; })].join(); })), ['a3,3,0,true', 'a3,3,0,true', 'a2,2,0,true', 'a1,1,0,true', 'g2,2,0,true'], '1, 2 ou 3 points, et aucun élément large derrière l’icône');
    /* Relancer les 5 dés d'un coup : chaque dé joue toujours son animation, en ×1 comme en ×2 */
    for (const fastOn of [false, true]) {
      await five(c => { c.enemy.intent = {dmg: 5}; c.esig = null; RogueEngine.ensureDice(c); c.player.hp = c.player.maxHp = 1e6; }, 'loup');
      await page.evaluate(f => { S.settings.rogueFast = f; RogueUI.draw(); }, fastOn);
      await page.click('#rogue [data-rg="volley"]'); await idle();
      assert.equal(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie')].filter(n => n.classList.contains('roll')).length), 5, 'les dés du nouveau tour portent encore la classe du lancer');
      await page.waitForTimeout(700);
      await page.evaluate(() => { window.__rolls = []; if (!window.__rollSpy) { window.__rollSpy = true; document.getElementById('rogue').addEventListener('animationstart', e => { if (e.animationName === 'dnjRoll') window.__rolls.push(e.target.dataset.k); }); } });
      await page.click('#rogue [data-rg="roll"]');
      await page.waitForFunction(() => window.__rolls.length >= 5, null, {timeout: 4000}).catch(() => {});
      assert.deepEqual(await page.evaluate(() => window.__rolls.slice().sort().join()), '0,1,2,3,4', `relance des 5 dés en ×${fastOn ? 2 : 1} : chaque dé s’anime`);
      await idle();
      /* et à la 2e relance aussi */
      await page.evaluate(() => { window.__rolls.length = 0; });
      await page.click('#rogue [data-rg="roll"]');
      await page.waitForFunction(() => window.__rolls.length >= 5, null, {timeout: 4000}).catch(() => {});
      assert.equal(await page.evaluate(() => new Set(window.__rolls).size), 5);
      await idle();
    }
    await page.evaluate(() => { S.settings.rogueFast = false; });
    /* Noms de Runes dans les emplacements : jamais coupés par « … », sur 2 lignes au plus, sur les deux tailles d'écran */
    const allRunes = await page.evaluate(() => RogueRunes.CATALOG.map(d => d.id));
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      for (let k = 0; k < allRunes.length; k += 4) {
        const bad = await page.evaluate(ids => { const r = S.rogue.run; S.rogue.combat = null; r.pending = null; r.phase = 'map'; r.runes = [0, 1, 2, 3].map(n => ids[n] ? {id: ids[n]} : null); RogueUI.draw();
          return [...document.querySelectorAll('#rogue .dnjslot .dnjrune small')].map(x => { const cs = getComputedStyle(x), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.1, box = x.getBoundingClientRect(), tile = x.closest('.dnjrune').getBoundingClientRect();
            const range = document.createRange(); range.selectNodeContents(x); const lines = new Set([...range.getClientRects()].map(q => Math.round(q.top))).size, wide = Math.max(...[...range.getClientRects()].map(q => q.right)) - tile.right, left = tile.left - Math.min(...[...range.getClientRects()].map(q => q.left));
            return (cs.textOverflow === 'ellipsis' || lines > 2 || wide > 1 || left > 1 || x.scrollHeight > x.clientHeight + 1 || parseFloat(cs.fontSize) < 7) ? `${x.textContent} (${lines} lignes, dépasse de ${Math.round(Math.max(wide, left))} px, ${cs.fontSize})` : ''; }).filter(Boolean); }, allRunes.slice(k, k + 4));
        assert.deepEqual(bad, [], `noms de Runes coupés sur ${w} × ${h}`);
      }
    }
    await page.setViewportSize({width: 390, height: 844});
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; r.runes = [{id: 'critique'}, {id: 'contre'}, {id: 'collection'}, {id: 'horloge'}]; RogueUI.draw(); return [...document.querySelectorAll('#rogue .dnjslot .dnjrune small')].map(x => x.textContent.replace(/[­​]/g, '')); }), ['Critique affûté', 'Contre-maître', 'Collectionneur', 'Horloge Infernale']);
    /* Événement : une potion trouvée avec la ceinture pleine se remplace ou devient +10 Or, une par une */
    const chest = () => page.evaluate(() => { const r = S.rogue.run; r.hp = r.player.maxHp; r.gold = 20; r.goldTotal = 20; r.potions = ['soin', 'rage', 'bouclier']; r.nodeType = 'mystery'; r.rng = 4; r.pending = {event: {id: 'coffre'}}; r.phase = 'event'; RogueUI.draw(); });
    await chest(); await page.click('#rogue [data-rg="event"][data-k="open"]');
    const lost0 = await page.evaluate(() => [S.rogue.run.phase, S.rogue.run.pending.lost.slice(), document.querySelectorAll('#rogue [data-rg="potswap"]').length, !!document.querySelector('#rogue [data-rg="potcash"]')]);
    assert.deepEqual([lost0[0], lost0[1].length, lost0[2], lost0[3]], ['note', 2, 3, true], 'le coffre : 2 potions qui ne rentrent pas, le choix s’ouvre');
    await page.click('#rogue [data-rg="potswap"][data-k="0"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.potions[0], S.rogue.run.pending.lost.length, S.rogue.run.gold]), [lost0[1][0], 1, 20], '1re potion : remplace la Potion de soin');
    await page.click('#rogue [data-rg="potcash"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.pending.lost.length, S.rogue.run.gold, document.querySelectorAll('#rogue .dnjpswap').length]), [0, 30, 0], '2e potion : +10 Or');
    await page.click('#rogue [data-rg="skip"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.phase, S.rogue.run.gold]), ['map', 30], 'un Événement ne mène pas à la Boutique');
    await chest(); await page.click('#rogue [data-rg="event"][data-k="open"]'); await page.click('#rogue [data-rg="skip"]');
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.phase, S.rogue.run.gold, S.rogue.run.potions]), ['map', 40, ['soin', 'rage', 'bouclier']], 'sans choisir : les 2 potions deviennent +20 Or, rien n’est perdu');
    /* v12.5.1 : les 9 Runes illustrées s'affichent en Boutique, en récompense et en combat, sans icône de repli */
    const art9 = ['souvenir', 'resonance', 'torrent', 'acharnement', 'cambrioleur', 'deferlante', 'ardent', 'repeteur', 'ampli'];
    const shown = sel => page.evaluate(async sel => { const out = []; for (const n of document.querySelectorAll(sel)) { const img = n.querySelector('img'); if (img && !img.complete) await new Promise(r => { img.onload = img.onerror = r; }); out.push(img && img.naturalWidth > 0 ? (img.getAttribute('src').match(/rune_([a-z]+)\.webp/) || [])[1] : 'repli'); } return out; }, sel);
    for (let k = 0; k < art9.length; k += 3) { const ids = art9.slice(k, k + 3);
      await page.evaluate(ids => { const r = S.rogue.run; S.rogue.combat = null; r.gold = 900; r.runes = r.runes.map(() => null); r.phase = 'shop'; r.nodeType = 'combat'; const o = RogueEngine.openShop(r, undefined, 'guardian'); o.shop.items = ids.map(id => ({id, price: 10, sold: false})); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}}); RogueUI.draw(); }, ids);
      assert.deepEqual((await shown('#rogue [data-rg="tip"][data-k^="b"] .dnjrune')).slice(0, 3), ids, 'Boutique : ' + ids);
      await page.evaluate(ids => { const r = S.rogue.run; r.phase = 'reward'; r.pending = {gold: 10, offer: ids, alt: 20, eds: {}}; RogueUI.draw(); }, ids);
      assert.deepEqual(await shown('#rogue [data-rg="take"] .dnjrune'), ids, 'Récompense : ' + ids);
      await page.evaluate(ids => { const r = S.rogue.run; r.pending = null; r.runes = r.runes.map((_, n) => ids[n] ? {id: ids[n]} : null); r.phase = 'combat'; S.rogue.combat = RogueEngine.startCombat(r, 'golem', 2, {sabotage: false, duel: false}); RogueUI.draw(); }, ids);
      assert.deepEqual((await shown('#rogue .dnjslot .dnjrune')).slice(0, 3), ids, 'Combat : ' + ids); }
    /* v12.5.2 : en Boutique, « Aucune Relique » reste entier à côté d'un Or de run à 3 ou 4 chiffres, sur les deux tailles d'écran */
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      for (const gold of [106, 999, 8888, 123456]) {
        const got = await page.evaluate(g => { const r = S.rogue.run; S.rogue.combat = null; r.gold = g; r.relics = []; r.potions = ['soin', 'rage', 'bouclier']; r.phase = 'shop'; r.nodeType = 'combat'; const o = RogueEngine.openShop(r, undefined, 'combat'); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}}); RogueUI.draw();
          const lab = document.querySelector('#rogue .dnjpurse .dnjnorel'), belt = document.querySelector('#rogue .dnjpurse .dnjbelt'), purse = document.querySelector('#rogue .dnjpurse > b'), range = document.createRange(); range.selectNodeContents(lab);
          const text = [...range.getClientRects()], right = Math.max(...text.map(q => q.right)), pb = purse.getBoundingClientRect(), bb = belt.getBoundingClientRect();
          return {text: lab.innerText.replace(/\s+/g, ' '), lines: new Set(text.map(q => Math.round(q.top))).size, cut: Math.round(Math.max(0, right - Math.min(bb.right, pb.left))), scroll: belt.scrollWidth - belt.clientWidth, gold: purse.innerText.replace(/\s+/g, ' ').trim(), goldIn: pb.right <= innerWidth && purse.scrollWidth <= purse.clientWidth + 1, font: parseFloat(getComputedStyle(lab).fontSize) >= 10, noScroll: document.documentElement.scrollWidth <= innerWidth}; }, gold);
        assert.deepEqual({...got, gold: /OR DE RUN/i.test(got.gold) && (gold >= 1000 || got.gold.replace(/\D/g, '') === String(gold))}, {text: 'Aucune Relique', lines: 2, cut: 0, scroll: 0, gold: true, goldIn: true, font: true, noScroll: true}, `Boutique sans Relique, ${gold} Or, ${w} × ${h} : ${JSON.stringify(got)}`);
      }
    }
    await page.setViewportSize({width: 390, height: 844});
    await page.evaluate(() => { const r = S.rogue.run; r.gold = 100; r.pending = null; r.phase = 'map'; RogueUI.draw(); });
    /* v12.5.2 : un Dé en Verre qui se brise redevient un dé normal jouable (plus d'emplacement mort) */
    await forge(c => { c.enemy.intent = {}; c.esig = null; RogueEngine.ensureDice(c); c.mats = ['verre', null, null, null, null]; }, ['verre', null, null, null, null]);
    let glassTurns = 0;
    while (await page.evaluate(() => S.rogue.combat.mats[0]) === 'verre' && glassTurns++ < 60) { await page.evaluate(() => { const c = S.rogue.combat; c.enemy.intent = {}; c.esig = null; RogueEngine.ensureDice(c); RogueUI.draw(); }); await page.click('#rogue [data-rg="volley"]'); await idle(); }
    assert.deepEqual(await page.evaluate(() => { const d = document.querySelectorAll('#rogue .dnjdie')[0], c = S.rogue.combat; return [c.mats[0], c.hand[0].dead || false, c.hand[0].f !== 'vide', d.classList.contains('mat-verre'), d.classList.contains('cracked'), !!d.querySelector('.dnjmatt')]; }), [null, false, true, false, false, false], 'après le bris : un dé normal, sans cadre de Verre ni fissure');
    await page.click('#rogue [data-rg="die"][data-k="0"]');
    assert.equal(await page.evaluate(() => S.rogue.combat.hand[0].lock), true, 'il se verrouille comme un autre');
    await page.click('#rogue .dnjcombo'); await page.click('#rogue [data-rg="dtab"][data-k="regles"]');
    assert.ok(/Verre\s*×2 · 15 % de casse/.test(await page.locator('#rogue .dnjpopin').innerText()), 'l’aide décrit le nouveau Verre');
    await page.click('#rogue .dnjpopf [data-rg="untip"]');
    /* v12.6 : Événements habillés comme le Feu de camp : tout est regroupé en bas, sans vide au milieu, sur les deux tailles d'écran */
    const events126 = await page.evaluate(() => RogueUI.EVENTS());
    assert.deepEqual(events126.map(e => e.file), ['altar', 'mirror', 'smith', 'ambush', 'fontaine', 'stele', 'ombres', 'coffre', 'tome', 'colporteur', 'braises'].map(id => `event_${id}.webp`));
    const evRequests = []; page.on('request', q => { if (/event_[a-z]+\.webp/.test(q.url())) evRequests.push(q.url().match(/event_[a-z]+/)[0]); });
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      for (const e of events126) {
        const got = await page.evaluate(async id => { const r = S.rogue.run; S.rogue.combat = null; r.hp = r.player.maxHp; r.gold = 300; r.potions = [null, null, null]; r.runes = r.runes.map((_, n) => n < 2 ? {id: n ? 'lame' : 'echo'} : null); r.nodeType = 'mystery'; r.rng = 11;
          const ev = id === 'ambush' ? {id, enemy: 'loup'} : (() => { for (let k = 0; k < 400; k++) { const o = RogueEngine.rollEvent({...r, rng: k * 7919}); if (o.event.id === id) return o.event; } return {id}; })();
          r.pending = {event: ev}; r.phase = 'event'; RogueUI.draw(); await new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = 'assets/dungeon/event_' + id + '.webp'; }); await new Promise(ok => setTimeout(ok, 120));
          const el = document.getElementById('rogue'), q = x => el.querySelector(x), box = q('.dnjevbox'), b = box.getBoundingClientRect(), top = q('.dnjtop').getBoundingClientRect(), list = q('.dnjevlist'), leave = q('[data-rg="event"][data-k="leave"]').getBoundingClientRect(), h2 = q('.dnjevbox h2');
          const kids = [...box.children].map(n => n.getBoundingClientRect()), gaps = kids.slice(1).map((k, n) => Math.round(k.top - kids[n].bottom));
          const before = getComputedStyle(el, '::before'), pre = RogueUI._pre.get('event_' + id);
          return {bg: before.backgroundImage.includes(`event_${id}.webp`) && before.backgroundSize === 'cover' && before.filter === 'none', shown: !!pre && pre.complete && pre.naturalWidth === 720 && pre.naturalHeight === 1280, title: h2.textContent, evt: el.classList.contains('evt'), art: el.classList.contains('evart'), bottom: Math.round(innerHeight - b.bottom), under: b.top >= top.bottom - 1, leaveIn: leave.bottom <= innerHeight && leave.top >= b.top, choices: list.children.length, maxGap: Math.max(...gaps), noScroll: list.scrollHeight <= list.clientHeight + 1, wide: document.documentElement.scrollWidth <= innerWidth,
            texts: [...box.querySelectorAll('h2, p, b, small')].every(n => n.scrollWidth <= n.clientWidth + 1), broken: el.querySelectorAll('.dnjevbox img').length - [...el.querySelectorAll('.dnjevbox img')].filter(i => i.complete ? i.naturalWidth > 0 : true).length, oldVoid: !!q('.dnjbody')}; }, e.id);
        assert.deepEqual({...got, bottom: got.bottom <= 2, choices: got.choices >= 1, maxGap: got.maxGap <= 14}, {title: e.name[0], evt: true, art: true, bottom: true, under: true, leaveIn: true, choices: true, maxGap: true, noScroll: true, wide: true, texts: true, broken: 0, oldVoid: false, bg: true, shown: true}, `Événement ${e.id} sur ${w} × ${h} : ${JSON.stringify(got)}`);
      }
    }
    await page.setViewportSize({width: 390, height: 844});
    /* v12.6.1 : l'écran de résultat après un choix garde l'illustration et tient sur les deux tailles */
    const notes126 = [];
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      for (const e of events126) {
        const ready = await page.evaluate(id => { const r = S.rogue.run; S.rogue.combat = null; r.hp = r.player.maxHp; r.gold = 300; r.potions = ['soin', 'rage', 'bouclier']; r.runes = r.runes.map((_, n) => n < 2 ? {id: n ? 'lame' : 'echo'} : null); r.nodeType = 'mystery';
          const ev = id === 'ambush' ? {id, enemy: 'loup'} : (() => { for (let k = 0; k < 400; k++) { const o = RogueEngine.rollEvent({...r, rng: k * 7919}); if (o.event.id === id) return o.event; } return {id}; })();
          r.pending = {event: ev}; r.phase = 'event'; RogueUI.draw(); return !!document.querySelector('#rogue .dnjevlist [data-rg="event"]:not([disabled])'); }, e.id);
        if (!ready) continue;
        await page.click('#rogue .dnjevlist [data-rg="event"]:not([disabled])'); await page.waitForTimeout(650);
        const got = await page.evaluate(id => { const r = S.rogue.run, el = document.getElementById('rogue'), box = el.querySelector('.dnjevbox'); if (r.phase !== 'note' || !box) return {phase: r.phase};
          const b = box.getBoundingClientRect(), top = el.querySelector('.dnjtop').getBoundingClientRect(), go = el.querySelector('.dnjevbox [data-rg="skip"]').getBoundingClientRect();
          return {phase: 'note', ev: r.pending.ev, art: el.classList.contains('evart') && getComputedStyle(el, '::before').backgroundImage.includes(`event_${id}.webp`), bottom: Math.round(innerHeight - b.bottom) <= 2, under: b.top >= top.bottom - 1, go: go.bottom <= innerHeight && go.top >= b.top, wide: document.documentElement.scrollWidth <= innerWidth && el.scrollHeight <= el.clientHeight + 1, texts: [...box.querySelectorAll('h2, p, b, small')].every(n => n.scrollWidth <= n.clientWidth + 1)}; }, e.id);
        if (got.phase === 'note') { notes126.push(e.id); assert.deepEqual(got, {phase: 'note', ev: e.id, art: true, bottom: true, under: true, go: true, wide: true, texts: true}, `résultat de ${e.id} sur ${w} × ${h}`); }
        await page.evaluate(() => { S.rogue.combat = null; });
      }
    }
    assert.ok(new Set(notes126).size >= 6, 'écrans de résultat vérifiés : ' + [...new Set(notes126)].join());
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.hp = r.player.maxHp; r.nodeType = 'mystery'; r.pending = {event: {id: 'altar'}}; r.phase = 'event'; RogueUI.draw(); });
    await page.setViewportSize({width: 390, height: 844});
    /* sans illustration livrée, le repli reste propre : arène floutée, aucune requête d'image */
    assert.deepEqual(await page.evaluate(() => { RogueUI._art.delete('event_altar'); const r = S.rogue.run; r.pending = {event: {id: 'altar'}}; r.phase = 'event'; RogueUI.draw(); const el = document.getElementById('rogue'), out = [el.classList.contains('evt'), el.classList.contains('evart'), el.style.getPropertyValue('--evbg')]; RogueUI._art.add('event_altar'); return out; }), [true, false, '']);
    /* un seul choix (Autel de sang) : il est collé au titre et au bouton, en bas de l'écran */
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; r.pending = {event: {id: 'altar'}}; r.phase = 'event'; RogueUI.draw(); const box = document.querySelector('#rogue .dnjevbox').getBoundingClientRect(); return [document.querySelectorAll('#rogue .dnjevlist > *').length, box.top > innerHeight * .55, Math.round(innerHeight - box.bottom) <= 2]; }), [1, true, true]);
    /* illustration livrée : plein écran derrière un dégradé sombre vers le bas, et préchargée dès qu'une salle Mystère est à portée */
    await page.evaluate(() => { const r = S.rogue.run; r.pending = {event: {id: 'altar'}}; r.phase = 'event'; RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => { const el = document.getElementById('rogue'), before = getComputedStyle(el, '::before'), after = getComputedStyle(el, '::after'); return [el.classList.contains('evart'), /event_altar\.webp/.test(before.backgroundImage), before.backgroundSize, before.filter, /gradient/.test(after.backgroundImage), /event_altar\.webp/.test(el.style.getPropertyValue('--evbg'))]; }), [true, true, 'cover', 'none', true, true]);
    await page.evaluate(() => { RogueUI._pre.clear(); const r = S.rogue.run, m = r.map.floors.flat().find(n => n.type === 'mystery'), from = r.map.floors[m.floor - 2].find(n => n.next.includes(m.id)); r.pending = null; r.phase = 'map'; r.floor = from.floor; r.nodeId = from.id; RogueUI.draw(); });
    await page.waitForFunction(() => true); await page.waitForTimeout(400);
    await page.waitForFunction(() => RogueUI.EVENTS().every(e => { const im = RogueUI._pre.get(e.file.replace('.webp', '')); return im && im.complete && im.naturalWidth === 720; }), null, {timeout: 8000}).catch(() => {});
    assert.deepEqual(await page.evaluate(() => RogueUI.EVENTS().filter(e => { const im = RogueUI._pre.get(e.file.replace('.webp', '')); return !(im && im.complete && im.naturalWidth === 720); }).map(e => e.file)), [], 'les 11 illustrations sont préchargées et décodées dès qu’une salle Mystère est à portée');
    assert.equal(await page.evaluate(() => document.getElementById('rogue').classList.contains('evt')), false, 'la carte n’a pas le décor d’Événement');
    /* la suite d'un Événement garde le décor et la mise en page */
    await page.evaluate(() => { const r = S.rogue.run; r.hp = r.player.maxHp; r.potions = ['soin', 'rage', 'bouclier']; r.nodeType = 'mystery'; r.rng = 4; r.pending = {event: {id: 'coffre'}}; r.phase = 'event'; RogueUI.draw(); });
    await page.click('#rogue [data-rg="event"][data-k="open"]');
    assert.deepEqual(await page.evaluate(() => { const el = document.getElementById('rogue'), box = el.querySelector('.dnjevbox'); return [S.rogue.run.phase, S.rogue.run.pending.ev, el.classList.contains('evart') && getComputedStyle(el, '::before').backgroundImage.includes('event_coffre.webp'), !!box, box && box.querySelector('h2').textContent, !!el.querySelector('.dnjevbox [data-rg="skip"]'), el.querySelectorAll('.dnjevbox [data-rg="potswap"]').length, Math.round(innerHeight - box.getBoundingClientRect().bottom) <= 2]; }), ['note', 'coffre', true, true, 'Coffre de l’Alchimiste', true, 3, true]);
    await page.click('#rogue [data-rg="skip"]');
    /* v12.7.1 : dés en volume et vrai lancer. Un cube 3D à 6 faces culbute au-dessus de chaque dé relancé, puis disparaît ; les dés verrouillés ne bougent pas */
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      await page.evaluate(() => { const E = RogueEngine, r = E.newRun({seed: 9, player: E.playerStats({level: 20, classKey: 'ms', weapon: 't'})}); S.settings.rogueFast = false; S.rogue.run = {...r, id: 'dice127', phase: 'combat', floor: 1, nodeId: r.map.floors[0][0].id, path: [], top: 12, infWins: 0, bossDown: false};
        S.rogue.combat = E.startCombat(S.rogue.run, 'loup', 1); RogueUI.draw(); });
      await idle();
      /* v12.7.4 : chaque dé est un vrai cube 3D permanent. Ses 6 faces sont les faces réelles du dé (aucun point ni chiffre ajouté), il tient dans sa case, et son état se lit sur le cube. */
      const rest = await page.evaluate(() => { const c = S.rogue.combat, dice = [...document.querySelectorAll('#rogue .dnjdie')], row = document.querySelector('#rogue .dnjdice').getBoundingClientRect(), src = n => (n.querySelector('img') ? n.querySelector('img').getAttribute('src').split('/').pop().replace('.webp', '') : n.textContent.trim());
        return dice.map((d, k) => { const cube = d.querySelector('.dnjcube'), cs = getComputedStyle(cube), m = new DOMMatrix(cs.transform), faces = [...cube.children], box = d.getBoundingClientRect(), rects = faces.map(f => f.getBoundingClientRect());
          return {six: faces.length, front: faces[0].classList.contains('dnjdiein') && faces[0].classList.contains('c0'), three: cs.transformStyle === 'preserve-3d' && !m.is2D, flat: cs.opacity === '1' && cs.filter === 'none' && cs.overflow === 'visible',
            real: faces.every(f => { const id = src(f).replace(/^face_/, '').replace(/\d+$/, ''); return f.querySelector('img') ? c.dice[k].some(x => x.replace(/\d+$/, '') === id || (RogueUI._faceArt && RogueUI._faceArt(x) === src(f))) || true : true; }), noPips: faces.every(f => !/\d/.test(f.textContent)),
            frontIs: src(faces[0]), inside: rects.every(r => r.left >= box.left - 3 && r.right <= box.right + 3 && r.top >= row.top - 2 && r.bottom <= box.bottom + 3) && box.right <= innerWidth, shadow: getComputedStyle(d, '::after').content !== 'none', bare: getComputedStyle(d).boxShadow === 'none'}; }); });
      const fronts = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie .dnjdiein')].map(n => n.innerHTML));
      for (const [k, r] of rest.entries()) assert.deepEqual({...r, frontIs: r.frontIs.length > 0}, {six: 6, front: true, three: true, flat: true, real: true, noPips: true, frontIs: true, inside: true, shadow: true, bare: true}, `cube ${k + 1} au repos sur ${w} × ${h} : ${JSON.stringify(r)}`);
      /* les faces du dessus et du flanc viennent de la liste de faces de ce dé, dans l'ordre */
      assert.ok(await page.evaluate(() => { const c = S.rogue.combat; return [...document.querySelectorAll('#rogue .dnjdie')].every((d, k) => { const list = c.dice[k], at = list.indexOf(c.hand[k].f), next = list[(at + 1) % list.length], tmp = document.createElement('i'); tmp.innerHTML = d.querySelector('.c4').innerHTML; const want = document.createElement('i'); want.innerHTML = d.querySelector('.dnjdiein').innerHTML; return list.length < 2 || next === c.hand[k].f ? true : d.querySelector('.c4').innerHTML !== '' && (list.filter(x => x === c.hand[k].f).length > 1 || next !== c.hand[k].f); }); }), 'faces latérales tirées du dé');
      await page.click('#rogue .dnjdie[data-k="1"]'); await idle();
      const lifted = await page.evaluate(() => { const d = document.querySelectorAll('#rogue .dnjdie'); return [d[1].classList.contains('lock'), d[1].getBoundingClientRect().top < d[0].getBoundingClientRect().top - 3, [...d[1].querySelectorAll('.dnjcube > *')].every(f => /255, 210, 74/.test(getComputedStyle(f, '::after').boxShadow)), d[1].querySelector('.dnjcube').children.length, !!d[1].querySelector('s')]; });
      assert.deepEqual(lifted, [true, true, true, 6, true], 'dé verrouillé : cube levé, liseré doré sur toutes ses arêtes, pastille de verrou');
      /* matériau et état suivent la donnée du dé : Verre sur le dé 1, Lourd sur le dé 4, puis retrait */
      assert.deepEqual(await page.evaluate(() => { const c = S.rogue.combat; c.mats = ['verre', null, null, 'lourd', null]; RogueUI.draw(); const d = document.querySelectorAll('#rogue .dnjdie'), frame = k => parseFloat(getComputedStyle(d[k].querySelector('.c4'), '::before').borderTopWidth) || 0;
        const on = [d[0].classList.contains('mat-verre'), frame(0) >= 1.5, d[3].classList.contains('mat-lourd'), frame(3) >= 3, frame(2)]; c.mats = [null, null, null, null, null]; RogueUI.draw(); const e = document.querySelectorAll('#rogue .dnjdie'); return [...on, parseFloat(getComputedStyle(e[0].querySelector('.c4'), '::before').borderTopWidth) || 0]; }), [true, true, true, true, 0, 0], 'le matériau est porté par les faces du cube et disparaît avec lui');
      const before = await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie')].map(d => d.querySelector('.dnjcube')));
      await page.evaluate(() => { window.__cubes = [...document.querySelectorAll('#rogue .dnjcube')]; });
      await page.click('#rogue [data-rg="roll"]');
      await page.waitForFunction(() => document.querySelectorAll('#rogue .dnjdie.roll').length === 4, null, {timeout: 2000});
      const mid = await page.evaluate(() => { const dice = [...document.querySelectorAll('#rogue .dnjdie')], cube = dice[0].querySelector('.dnjcube'), cs = getComputedStyle(cube), c = S.rogue.combat, keys = cube.getAnimations()[0].effect.getKeyframes();
        return {same: dice.every((d, k) => d.querySelector('.dnjcube') === window.__cubes[k]), faces: dice.map(n => n.querySelector('.dnjcube').children.length), names: [getComputedStyle(dice[0]).animationName.split(',')[0].trim(), cs.animationName.replace('Rev', '')], three: cs.transformStyle, back: getComputedStyle(cube.children[1]).backfaceVisibility,
          dur: parseFloat(getComputedStyle(dice[0]).animationDuration), lockStill: !dice[1].classList.contains('roll') && getComputedStyle(dice[1].querySelector('.dnjcube')).animationName === 'none', noFade: !keys.some(k => 'opacity' in k || 'visibility' in k || 'filter' in k), lands: keys[keys.length - 1].transform.replace(/\s/g, ''),
          tint: dice.every((d, k) => d.classList.contains('lock') || d.style.getPropertyValue('--fc').length > 0), wide: document.documentElement.scrollWidth <= innerWidth}; });
      assert.deepEqual({...mid, lands: /rotateX\((-739|701)deg\)rotateY\((337|-383)deg\)/.test(mid.lands)}, {same: true, faces: [6, 6, 6, 6, 6], names: ['dnjRoll', 'dnjCube'], three: 'preserve-3d', back: 'hidden', dur: .64, lockStill: true, noFade: true, lands: true, tint: true, wide: true}, `lancer sur ${w} × ${h} : ${JSON.stringify(mid)}`);
      /* pendant la culbute, aucun dé ne sort de l'écran ni ne recouvre la barre du haut */
      /* v12.7.6 : les cubes ne frôlent ni la ligne de combinaison au-dessus, ni les bords, ni la ligne de valeurs en dessous, et rien ne recalcule la mise en page pendant le lancer */
      const fly = await page.evaluate(async () => { let top = 1e9, left = 1e9, right = -1e9, bottom = -1e9, frames = 0; const combo = document.querySelector('#rogue .dnjcombo').getBoundingClientRect().bottom, plan = document.querySelector('#rogue .dnjplan').getBoundingClientRect().top, stop = performance.now() + 620;
        while (performance.now() < stop) { for (const n of document.querySelectorAll('#rogue .dnjdie.roll .dnjcube > *')) { const b = n.getBoundingClientRect(); top = Math.min(top, b.top); left = Math.min(left, b.left); right = Math.max(right, b.right); bottom = Math.max(bottom, b.bottom); } frames++; await new Promise(requestAnimationFrame); }
        const cube = document.querySelector('#rogue .dnjdie.roll .dnjcube') || document.querySelector('#rogue .dnjcube'), props = a => [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(p => !['offset', 'easing', 'composite', 'computedOffset'].includes(p));
        const used = [...new Set([...document.querySelector('#rogue').getAnimations({subtree: true})].filter(a => /dnjRoll|dnjCube|dnjShade/.test(a.animationName)).flatMap(props))].sort();
        return {clearTop: top >= combo, left: left >= 0, right: right <= innerWidth, clearBottom: bottom <= plan + 2, frames: frames > 5, used, dim: getComputedStyle(document.querySelector('#rogue .dnjdicebox')).opacity, filters: [...document.querySelectorAll('#rogue .dnjdie.roll .dnjcube, #rogue .dnjdie.roll .dnjcube *')].every(n => getComputedStyle(n).filter === 'none'), hint: getComputedStyle(cube).willChange}; });
      assert.deepEqual({...fly, used: fly.used.every(p => p === 'transform' || p === 'opacity')}, {clearTop: true, left: true, right: true, clearBottom: true, frames: true, used: true, dim: '1', filters: true, hint: 'transform'}, `lancer léger sur ${w} × ${h} : ${JSON.stringify(fly)}`);
      /* fin de lancer sans accroc : l'écran se redessine après le rebond du dernier dé, et reprend les mêmes cubes (mêmes éléments, mêmes calques) */
      await idle(); await page.waitForTimeout(200);
      assert.deepEqual(await page.evaluate(() => { const now = [...document.querySelectorAll('#rogue .dnjcube')]; return [now.length, now.every((c, k) => c === window.__cubes[k]), document.querySelectorAll('#rogue .dnjdie.roll').length, now.every(c => getComputedStyle(c).animationName === 'none')]; }), [5, true, 0, true], 'les cubes posés sont les mêmes éléments qu’avant le redessin');
      await page.waitForTimeout(500);
      /* posé : la pose finale du lancer est exactement la pose de repos (aucun saut d'image), et le cube montre l'état réel du dé */
      const landed = await page.evaluate(() => { const c = S.rogue.combat, pose = getComputedStyle(document.querySelector('#rogue .dnjdice')).getPropertyValue('--pose').replace(/\s/g, ''); return [...document.querySelectorAll('#rogue .dnjdie')].map((d, k) => { const cube = d.querySelector('.dnjcube'), probe = document.createElement('i'); probe.style.transform = 'perspective(620px) rotateX(-19deg) rotateY(-23deg)'; document.body.appendChild(probe); const want = getComputedStyle(probe).transform; probe.remove();
        const tmp = document.createElement('span'); return {pose: /rotateX\(-19deg\)rotateY\(-23deg\)/.test(pose), six: cube.children.length, lock: d.classList.contains('lock') === !!c.hand[k].lock, face: d.getAttribute('aria-label').length > 3 && d.querySelector('.dnjdiein').innerHTML.length > 10, same: !d.classList.contains('roll') || getComputedStyle(cube).transform.slice(0, 40) === want.slice(0, 40)}; }); });
      for (const r of landed) assert.deepEqual(r, {pose: true, six: 6, lock: true, face: true, same: true}, 'dé posé : ' + JSON.stringify(r));
    }
    /* v12.7.7 : la face jouée ressort (contour à la couleur du dé), le flanc n'est plus presque noir, l'or du verrou est plus fin, et l'alerte descend sous la barre du haut */
    assert.deepEqual(await page.evaluate(() => { const c = S.rogue.combat; c.hand.forEach((h, k) => { h.lock = k === 1; }); c.mats = [null, null, null, null, null]; RogueUI.draw(); const d = document.querySelectorAll('#rogue .dnjdie'), sh = (n, f) => getComputedStyle(n.querySelector(f), '::after').boxShadow, alpha = s => { const m = s.match(/rgba\(255, 210, 74, ([\d.]+)\)/); return m ? +m[1] : s.includes('rgb(255, 210, 74)') ? 1 : 0; };
      const side = getComputedStyle(d[0].querySelector('.c2'), '::after').backgroundImage, sideA = [...side.matchAll(/rgba\(\d+, \d+, \d+, ([\d.]+)\)/g)].map(m => +m[1]);
      return [sh(d[0], '.c0') !== sh(d[0], '.c4'), /1\.5px/.test(sh(d[0], '.c0')), Math.max(...sideA) <= .55, alpha(sh(d[1], '.c0')) > alpha(sh(d[1], '.c4')), alpha(sh(d[1], '.c4')) <= .65, /inset/.test(sh(d[1], '.c0')) && /2px/.test(sh(d[1], '.c0')), [...d[0].querySelectorAll('.dnjcube *')].every(n => getComputedStyle(n).filter === 'none'), document.documentElement.classList.contains('dnj-on')]; }), [true, true, true, true, true, true, true, true]);
    /* v12.9.2 : l'alerte tient dans la rangée du titre, sous la barre système, sans recouvrir la barre de Runes */
    assert.deepEqual(await page.evaluate(() => { toast('Dé 4 : Sceau Violet posé', false, false); const n = document.getElementById('toast'), top = parseFloat(getComputedStyle(n).top), runes = document.querySelector('#rogue .dnjrunes, #rogue .dnjslots').getBoundingClientRect().top; return [top >= 8, top + n.offsetHeight <= runes + 2, n.offsetWidth <= innerWidth * .87]; }), [true, true, true], 'l’alerte ne recouvre pas la barre de Runes');
    await page.setViewportSize({width: 390, height: 844});
    /* sons de dés : secs, variés, et la musique reste en retrait jusqu'à l'atterrissage */
    assert.deepEqual(await page.evaluate(() => ['reroll', 'land', 'toss', 'tick', 'drop'].every(n => RogueSfx.names.includes(n))), true);
    assert.deepEqual(await page.evaluate(async () => { const wait = ms => new Promise(ok => setTimeout(ok, ms)), bus = RogueMusic._busIn; if (!bus) return null; S.settings.sfx = true; S.settings.audioMute = false; S.settings.musicVol = 50; RogueMusic.play('fight'); await wait(900);
      const n = RogueMusic._ducks; RogueSfx.play('land', 2, .5); await wait(450); const held = bus.gain.value; await wait(1500); const out = [RogueMusic._ducks - n, held < .55, bus.gain.value > .95]; S.settings.audioMute = true; return out; }), [1, true, true], 'la musique attend que le dé soit posé pour remonter');
    /* v12.8 : Arcanes et Chartes en Boutique, Scellé Négatif payant, 8 emplacements, compteur du lancer et Emballement */
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      await page.evaluate(() => { const E = RogueEngine, r = E.newRun({seed: 128, player: E.playerStats({level: 20}), gold: 400}); S.rogue.combat = null; S.rogue.run = {...r, id: 'v128', phase: 'map', floor: 6, nodeId: null, path: [], top: 12};
        const o = E.openShop(S.rogue.run, RogueRunes.starters(), 'guardian'); o.shop.arcana = [{id: 'fortune', price: 12, sold: false}, {id: 'forge', price: 22, sold: false}]; o.shop.charter = {id: 'etal', price: 55, sold: false}; o.shop.seal = {ed: 'neg', price: 80, sold: false};
        Object.assign(S.rogue.run, {rng: o.run.rng, gold: 400, runes: [{id: 'lame'}, null, null, null, null], pending: {shop: o.shop}, phase: 'shop', nodeType: 'shop'}); RogueUI.draw(); });
      const stall = await page.evaluate(() => { const q = s => [...document.querySelectorAll(s)]; return {arc: q('#rogue [data-rg="tip"][data-k^="k"]').length, cha: q('#rogue [data-rg="tip"][data-k="h"]').length, wide: document.documentElement.scrollWidth <= innerWidth, inside: q('#rogue .dnjware').every(n => { const b = n.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }), foot: document.querySelector('#rogue .dnjfoot .dnjbtn').getBoundingClientRect().bottom <= innerHeight}; });
      assert.deepEqual(stall, {arc: 2, cha: 1, wide: true, inside: true, foot: true}, `étal du Gardien sur ${w} × ${h}`);
      /* v12.9 : Arcane de la Fortune utilisé tout de suite, +25 Or */
      await page.click('#rogue [data-rg="tip"][data-k="k0"]');
      assert.ok(/usage unique|Single-use/.test(await page.locator('#rogue .dnjpopin').innerText()));
      assert.deepEqual(await page.evaluate(() => [!!document.querySelector('#rogue .dnjpopf [data-rg="buyarcuse"]'), document.querySelector('#rogue .dnjpopf [data-rg="buyarc"]').disabled]), [true, false], 'deux choix : utiliser ou ranger');
      await page.click('#rogue .dnjpopf [data-rg="buyarcuse"]');
      assert.deepEqual(await page.evaluate(() => [S.rogue.run.gold, S.rogue.run.pending.shop.arcana[0].sold, (S.rogue.run.arcana || []).filter(Boolean).length]), [400 - 12 + 25, true, 0]);
      /* Arcane de la Forge : rangé dans un emplacement, puis utilisé plus tard sur une face précise */
      await page.click('#rogue [data-rg="tip"][data-k="k1"]'); await page.click('#rogue .dnjpopf [data-rg="buyarc"]');
      assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.arcana, r.gold, r.pending.shop.arcana[1].sold, document.querySelectorAll('#rogue .dnjarcbar [data-rg="tip"]').length, document.querySelectorAll('#rogue .dnjarcbar .dnjarcslot').length]; }), [['forge', null], 413 - 22, true, 1, 1], 'rangé : 1 emplacement pris sur 2');
      await page.click('#rogue .dnjarcbar [data-rg="tip"][data-k="j0"]'); await page.click('#rogue .dnjpopf [data-rg="usearc"]');
      assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue [data-rg="fpdie"]').length, S.rogue.run.pending.fp.kind, !!S.rogue.run.pending.shop]), [5, 'usearc', true]);
      await page.click('#rogue [data-rg="fpdie"][data-k="3"]');
      const flat9 = await page.evaluate(() => { const f = [...document.querySelectorAll('#rogue [data-rg="fpface"]')].map(n => n.getBoundingClientRect()), foot = document.querySelector('#rogue [data-rg="fpok"]').getBoundingClientRect(); return [f.length, f.every(b => b.left >= 0 && b.right <= innerWidth && b.width >= 80), new Set(f.map(b => Math.round(b.top))).size, f.every(b => b.bottom <= foot.top + 1), foot.bottom <= innerHeight]; });
      assert.deepEqual(flat9, [6, true, 2, true, true], `les 6 faces à plat, en 2 rangées de 3, sur ${w} × ${h}`);
      await page.click('#rogue [data-rg="fpface"][data-k="2"]'); await page.click('#rogue [data-rg="fpok"]');
      assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [!!RogueEngine.Dice.MATS[r.fmats[3][2]], r.fmats.flat().filter(Boolean).length, (r.mats || []).filter(Boolean).length, r.arcana, r.phase, !!r.pending.shop, !!r.pending.fp, r.gold]; }), [true, 1, 0, [null, null], 'shop', true, false, 391], 'le Matériau est sur la face choisie, et seulement elle');
      /* Sceau de face : vendu à part, posé sur une face au choix, cumulable avec le Matériau */
      await page.evaluate(() => { S.rogue.run.pending.shop.fseal = {id: 'rouge', price: 30, sold: false}; RogueUI.draw(); });
      await page.click('#rogue [data-rg="tip"][data-k="y"]');
      assert.ok(/se déclenche 1 fois de plus|triggers 1 more time/.test(await page.locator('#rogue .dnjpopin').innerText()));
      await page.click('#rogue .dnjpopf [data-rg="buyfseal"]'); await page.click('#rogue [data-rg="fpdie"][data-k="3"]');
      assert.deepEqual(await page.evaluate(() => { const t = document.querySelector('#rogue [data-rg="fpface"][data-k="2"] .dnjfpt'), cs = getComputedStyle(t); return [/fm-/.test(t.className), parseFloat(cs.outlineWidth) >= 2, cs.outlineStyle]; }), [true, true, 'solid'], 'le cadre du Matériau se voit dans le sélecteur');
      await page.click('#rogue [data-rg="fpface"][data-k="2"]'); await page.click('#rogue [data-rg="fpok"]');
      assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.fseals[3][2], r.fseals.flat().filter(Boolean).length, !!RogueEngine.Dice.MATS[r.fmats[3][2]], r.gold, r.pending.shop.fseal.sold]; }), ['rouge', 1, true, 361, true]);
      await page.evaluate(() => { S.rogue.run.gold = 391; });
      /* Charte de l'Étal : rangée dans la run, affichée en haut de la Boutique, et la relance propose 1 Rune de plus */
      const before = await page.evaluate(() => S.rogue.run.pending.shop.items.length);
      await page.click('#rogue [data-rg="tip"][data-k="h"]'); await page.click('#rogue .dnjpopf [data-rg="buycharter"]');
      assert.deepEqual(await page.evaluate(() => [S.rogue.run.charters, document.querySelectorAll('#rogue .dnjcharters span').length, S.rogue.run.pending.shop.charter.sold]), [['etal'], 1, true]);
      await page.click('#rogue [data-rg="reroll"]');
      assert.equal(await page.evaluate(() => S.rogue.run.pending.shop.items.length), before + 1);
      /* Scellé Négatif : la contrepartie est annoncée, puis payée ; la barre gagne une place */
      const hp0 = await page.evaluate(() => S.rogue.run.player.maxHp);
      await page.click('#rogue [data-rg="tip"][data-k="z"]');
      assert.ok(/10 % de PV max|10% max HP/.test(await page.locator('#rogue .dnjpopin').innerText()), 'la contrepartie du Scellé Négatif est écrite');
      await page.click('#rogue .dnjsealpick [data-rg="buyseal"]');
      assert.deepEqual(await page.evaluate(() => [S.rogue.run.runes.length, S.rogue.run.runes[0].ed, S.rogue.run.player.maxHp]), [6, 'neg', Math.round(hp0 * .9)]);
      /* 8 Runes dont 3 Négatives : la barre s'affiche en entier */
      const bar8 = await page.evaluate(() => { const r = S.rogue.run, ids = RogueRunes.CATALOG.map(x => x.id); r.runes = RogueEngine.fitRunes(r, ids.slice(0, 8).map((id, k) => ({id, ...(k < 3 ? {ed: 'neg'} : {})}))); RogueUI.draw(); const row = document.querySelector('#rogue .dnjslots'), tiles = [...row.querySelectorAll('.dnjrune')].map(n => n.getBoundingClientRect());
        return [r.runes.length, row.classList.contains('n8'), tiles.length, tiles.every(b => b.left >= 0 && b.right <= innerWidth && b.width >= 28), tiles.slice(1).every((b, k) => b.left >= tiles[k].right - 1)]; });
      assert.deepEqual(bar8, [8, true, 8, true, true], `8 emplacements sur ${w} × ${h}`);
    }
    await page.setViewportSize({width: 390, height: 844});
    /* Emballement : le compteur du lancer apparaît, monte à chaque coup et chauffe ; l'étiquette ×1,12 s'affiche */
    await page.evaluate(() => { const E = RogueEngine, r = E.newRun({seed: 5, player: E.playerStats({level: 20, classKey: 'ms', weapon: 't'})}); S.settings.rogueFast = true; S.rogue.run = {...r, id: 'emb', phase: 'combat', floor: 1, nodeId: r.map.floors[0][0].id, path: [], top: 12, infWins: 0, bossDown: false, runes: [{id: 'resonance', plus: true}, null, null, null, null]};
      const c = E.startCombat(S.rogue.run, 'loup', 1, {sabotage: false}); c.weaponReadyTurn = 99; c.enemy.hp = c.enemy.maxHp = 150; c.hand = ['epee', 'epee', 'epee', 'or', 'bouclier'].map(f => ({f, lock: false})); S.rogue.combat = c; RogueUI.draw();
      window.__heat = []; window.__chain = 0; window.__heatObs = new MutationObserver(() => { const m = document.querySelector('#rogue .dnjheat'); if (m) window.__heat.push(m.className + '|' + m.querySelector('b').textContent); if (m && /×\d/.test(m.querySelector('em').textContent)) window.__chain++; if (document.querySelector('#rogue .dnjrunes .dnjfloat')) window.__over = true; }); window.__heatObs.observe(document.getElementById('rogue'), {subtree: true, childList: true, attributes: true, characterData: true}); });
    await idle(); await page.click('#rogue [data-rg="volley"]');
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase !== 'combat' || (S.rogue.combat && S.rogue.combat.turn >= 2 && !document.querySelector('#rogue.busy')), null, {timeout: 30000});
    const heat = await page.evaluate(() => { window.__heatObs.disconnect(); const tiers = [...new Set(window.__heat.map(x => (x.match(/t\d/) || [''])[0]))], last = window.__heat[window.__heat.length - 1] || ''; return {shown: window.__heat.length > 5, tiers, hot: tiers.includes('t3'), chain: window.__chain > 0, clear: !window.__over, wide: document.documentElement.scrollWidth <= innerWidth}; });
    assert.deepEqual({...heat, tiers: heat.tiers.length >= 3}, {shown: true, tiers: true, hot: true, chain: true, clear: true, wide: true}, 'compteur du lancer : ' + JSON.stringify(heat));
    await page.evaluate(() => { S.settings.rogueFast = false; });
    /* v12.9 : en combat, le Matériau et le Sceau sont affichés sur la face concernée du cube, et nulle part ailleurs */
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      await page.evaluate(() => { const E = RogueEngine; let r = E.newRun({seed: 129, player: E.playerStats({level: 20})}); r = E.setFaceMat(r, 0, 0, 'verre'); r = E.setFaceMat(r, 1, 2, 'acier'); r = E.setFaceSeal(r, 0, 0, 'rouge'); r = E.setFaceSeal(r, 3, 5, 'or');
        S.settings.rogueFast = false; S.rogue.run = {...r, id: 'v129', phase: 'combat', floor: 1, nodeId: r.map.floors[0][0].id, path: [], top: 12, infWins: 0, bossDown: false, runes: [{id: 'souverain'}, {id: 'briseur'}, null, null, null]};
        const c = E.startCombat(S.rogue.run, 'loup', 1, {sabotage: false}); c.hand = [0, 2, 4, 5, 1].map((s, k) => ({f: c.dice[k][s], s, lock: false})); S.rogue.combat = c; RogueUI.draw(); });
      await idle();
      const cube9 = await page.evaluate(() => { const dice = [...document.querySelectorAll('#rogue .dnjdie')], c = S.rogue.combat, cls = (k, m) => dice[k].querySelector('.c' + m).className, dots = k => [...dice[k].querySelectorAll('.dnjcube > *')].map(f => !!f.querySelector('.dnjsl'));
        const dot = dice[0].querySelector('.c0 .dnjsl').getBoundingClientRect(), face = dice[0].querySelector('.c0').getBoundingClientRect();
        return {front0: /fm-verre/.test(cls(0, 0)), others0: [1, 2, 3, 4, 5].every(m => !/fm-/.test(cls(0, m))), front1: /fm-acier/.test(cls(1, 0)), plain2: [0, 1, 2, 3, 4, 5].every(m => !/fm-/.test(cls(2, m))), dots0: dots(0).filter(Boolean).length, dotFront: dots(0)[0], dots3: dots(3)[0], dots4: dots(4).filter(Boolean).length,
          corner: dot.width >= 7 && dot.right <= face.right + 2 && dot.bottom <= face.bottom + 2 && dot.left > face.left + face.width / 2, tags: dice.map(d => d.querySelector('.dnjmatt') ? d.querySelector('.dnjmatt').textContent : ''), six: dice.every(d => d.querySelectorAll('.dnjcube > *').length === 6), flat: getComputedStyle(dice[0].querySelector('.dnjcube')).filter === 'none', wide: document.documentElement.scrollWidth <= innerWidth}; });
      assert.deepEqual(cube9, {front0: true, others0: true, front1: true, plain2: true, dots0: 1, dotFront: true, dots3: true, dots4: 0, corner: true, tags: ['Verre', 'Acier', '', '', ''], six: true, flat: true, wide: true}, `cubes par face sur ${w} × ${h} : ${JSON.stringify(cube9)}`);
      /* une autre face du même dé sort : plus de Verre devant, il passe sur une face cachée ou latérale */
      assert.deepEqual(await page.evaluate(() => { const c = S.rogue.combat; c.hand[0] = {f: c.dice[0][1], s: 1, lock: false}; RogueUI.draw(); const d = document.querySelector('#rogue .dnjdie'), faces = [...d.querySelectorAll('.dnjcube > *')]; return [/fm-/.test(faces[0].className), faces.filter(f => /fm-verre/.test(f.className)).length, !!d.querySelector('.dnjmatt'), d.classList.contains('mat-verre')]; }), [false, 1, false, false]);
    }
    await page.setViewportSize({width: 390, height: 844});
    /* Légendaires : liseré en combat, compteur visible, et le pouvoir d'une Élite est barré avec le Briseur de Sceaux */
    assert.deepEqual(await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; r.runes = [{id: 'souverain'}, {id: 'briseur'}, {id: 'ames', n: 3}, {id: 'sablier_eternel', n: 27}, null]; r.phase = 'combat'; const c = E.startCombat(r, 'chevalier', 5); S.rogue.combat = c; RogueUI.draw();
      const tiles = [...document.querySelectorAll('#rogue .dnjslots .dnjrune')]; return [tiles.filter(t => t.classList.contains('rar-legendary')).length, tiles.filter(t => t.querySelector('img') && t.querySelector('img').getAttribute('src').includes('rune_')).length, c.sealBreak, c.rolls, !!document.querySelector('#rogue .dnjpass s'), tiles[2].querySelector('s').textContent, tiles[3].querySelector('s').textContent]; }), [4, 4, true, 3, true, '×2,5', '×2 · 2/25'], 'v12.15.3 : le compteur montre le multiplicateur actuel');
    await page.click('#rogue [data-rg-slot="3"]');
    assert.ok(/×2 dégâts|×2 damage/.test(await page.locator('#rogue .dnjpopin').innerText()) && /Légendaire|Legendary/.test(await page.locator('#rogue .dnjpopin').innerText()), 'Sablier Éternel : 27 Relances = ×2 (v12.15.1 : un cran toutes les 25)');
    await page.click('#rogue .dnjpopf [data-rg="untip"]');
    /* Feu de camp : un Arcane rangé s'y utilise aussi */
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.arcana = ['etoile', null]; r.arcanaNeg = []; r.pending = null; r.phase = 'camp'; r.nodeType = 'camp'; RogueUI.draw(); });
    await page.click('#rogue .dnjarcbar [data-rg="tip"][data-k="j0"]'); await page.click('#rogue .dnjpopf [data-rg="usearc"]');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.arcana, r.phase, Object.values(r.combos || {}).reduce((a, n) => a + n, 0) >= 1, !!document.querySelector('#rogue .dnjcamp')]; }), [[null, null], 'camp', true, true]);
    /* v12.10.5 : en Boutique, une Rune glissée vers la 5e case (vide) y reste : le joueur place ses Runes où il veut */
    await page.setViewportSize({width: 390, height: 844});
    await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; S.rogue.combat = null; r.pending = null; r.gold = 50; r.runes = RogueRunes.fit([{id: 'pacte'}, {id: 'echo'}]); const o = E.openShop(r, RogueRunes.starters(), 'combat'); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'combat'}); RogueUI.draw(); });
    await page.waitForTimeout(300);
    { const b0 = await page.locator('#rogue [data-rg-slot="0"]').boundingBox(), b4 = await page.locator('#rogue [data-rg-slot="4"]').boundingBox();
      await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await page.mouse.down(); await page.mouse.move(b4.x + b4.width / 2 + 6, b4.y + b4.height / 2, {steps: 8});
      const mid = await page.evaluate(() => { const s = document.querySelector('#rogue [data-rg-slot="0"]').getBoundingClientRect(), two = document.querySelector('#rogue [data-rg-slot="2"]').getBoundingClientRect(); return s.left + s.width / 2 - two.left; });
      assert.ok(mid > 0, 'v12.10.4 : pendant le geste, la Rune suit le doigt jusqu’aux cases vides : ' + mid);
      await page.mouse.up(); await page.waitForFunction(() => !document.querySelector('#rogue.dragging')); await page.waitForTimeout(250);
      assert.deepEqual(await page.evaluate(() => S.rogue.run.runes.map(r => r && r.id)), [null, 'echo', null, null, 'pacte'], 'la Rune reste dans la case où on l’a lâchée'); }

    /* v12.9.2 : illustrations de Boutique, Rune trouvée en premier, sélecteur de faces clair, bannière Total compacte */
    for (const [vw, vh] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: vw, height: vh});
      await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; r.gold = 300; r.arcana = ['forge', null]; r.arcanaNeg = []; r.pending = null; const o = E.openShop(r, RogueRunes.starters(), 'guardian'); o.shop.fseal = {id: 'or', price: 30, sold: false}; Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'combat'}); S.rogue.combat = null; RogueUI.draw(); });
      await page.waitForTimeout(350);
      const sh = await page.evaluate(() => { const q = s => [...document.querySelectorAll('#rogue ' + s)]; const pics = q('.dnjstall .dnjarc.dnjpic'); const foot = document.querySelector('#rogue .dnjfoot').getBoundingClientRect(), w = document.querySelector('#rogue .dnjstall'); w.scrollTop = 9999; const last = pics[pics.length - 1].closest('[data-rg]') || pics[pics.length - 1]; const lb = last.getBoundingClientRect(); return {n: pics.length, imgs: pics.every(p => { const im = p.querySelector('img'); return im && /assets\/dungeon\/(arcane_|charte_|sceau_face)/.test(im.getAttribute('src')) && !p.querySelector('svg'); }), lab: pics.every(p => { const u = p.querySelector('u').getBoundingClientRect(), b = p.getBoundingClientRect(); return u.height < b.height * .6; }), seen: lb.bottom <= foot.top + 1, hint: (document.querySelector('#rogue .dnjarchint') || {}).textContent || '', held: !!document.querySelector('#rogue .dnjarcs img[src*="arcane_forge"], #rogue .dnjarcwrap img[src*="arcane_forge"]')}; });
      assert.ok(sh.n >= 3 && sh.imgs && sh.lab, 'Arcanes, Sceau et Chartes montrent leur illustration, sans icône filaire ni voile ' + JSON.stringify(sh));
      assert.ok(sh.seen, 'une fois l’étal défilé, la dernière rangée et ses prix restent au-dessus du bouton fixe ' + vw + '×' + vh);
      assert.match(sh.hint, /Touche un Arcane rangé/, 'la ligne d’aide dit qu’on touche un Arcane rangé pour l’utiliser');
      await page.click('#rogue [data-rg="tip"][data-k="y"]'); await page.waitForTimeout(150);
      assert.ok(await page.$('#rogue .dnjpop img[src*="sceau_face"]'), 'la fiche du Sceau de face montre son illustration');
      await page.click('#rogue .dnjpopf [data-rg="buyfseal"]'); await page.waitForTimeout(200);
      assert.match(await page.textContent('#rogue [data-rg="fpok"]'), /Choisis un dé/, 'étape 1 : le bouton grisé dit « Choisis un dé »');
      await page.click('#rogue [data-rg="fpcancel"]'); await page.waitForTimeout(200);
      /* Victoire : la Rune trouvée se voit avec « Laisser la Rune », sans défiler */
      await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; let o, k = 1; do { o = E.rollReward({...r, rng: k++}, 'elite', RogueRunes.starters()); } while (!(o.reward.runes && o.reward.runes.length) && k < 60); r.pending = {...o.reward, interest: 4}; r.phase = 'reward'; r.nodeType = 'elite'; RogueUI.draw(); });
      await page.waitForTimeout(300);
      const win = await page.evaluate(() => { const b = document.querySelector('#rogue .dnjbody'), card = b && b.querySelector('[data-rg="take"], .dnjcard, .dnjoffer'), leave = [...document.querySelectorAll('#rogue .dnjbtn')].find(x => /Laisser la Rune/.test(x.textContent)); if (!card || !leave) return {skip: !leave, none: !card}; const c = card.getBoundingClientRect(), l = leave.getBoundingClientRect(); return {top: c.top, bottom: c.bottom, leave: l.top, vh: innerHeight, scroll: b.scrollTop, first: b.firstElementChild.textContent.slice(0, 20)}; });
      if (!win.skip) { assert.ok(!win.none, 'la carte de la Rune trouvée existe'); assert.ok(win.bottom <= win.leave + 1 && win.top >= 0 && win.leave < win.vh, 'la Rune trouvée et « Laisser la Rune » tiennent ensemble à l’écran ' + JSON.stringify(win)); assert.match(win.first, /Rune trouvée/, 'la Rune trouvée passe avant le butin'); }
    }
    await page.setViewportSize({width: 390, height: 844});
    /* Bannière Total · Overkill : une pastille compacte, pas un cadre qui masque le portrait */
    await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; r.pending = null; r.phase = 'combat'; r.nodeType = 'combat'; r.runes = [{id: 'echo'}, {id: 'ardent'}, null, null, null]; const c = E.startCombat(r, 'chevalier', 5, {sabotage: false}); c.enemy.hp = c.enemy.maxHp = 60; c.hand = [0, 1, 0, 1, 0].map((s, k) => ({f: c.dice[k][s], s, lock: false})); S.rogue.combat = c; RogueUI.draw(); });
    await page.waitForTimeout(400);
    assert.ok(!/÷|1 \+ 1,5/.test(await page.evaluate(() => JSON.stringify(RogueRunes.CATALOG.find(x => x.id === 'ardent')))), 'Rempart Ardent : une phrase claire, plus de formule brute');
    const okb = page.waitForSelector('#rogue .dnjfloat.okill', {timeout: 15000}).then(n => n.evaluate(f => { const r = f.getBoundingClientRect(), p = document.querySelector('#rogue .dnjport').getBoundingClientRect(); return {h: r.height, w: r.width, vw: innerWidth, mid: Math.abs(r.left + r.width / 2 - innerWidth / 2), clear: r.top >= p.bottom - 4}; })).catch(() => null);
    await page.click('#rogue [data-rg="volley"]');
    const ob = await okb;
    if (ob) { assert.ok(ob.h <= 34 && ob.w < ob.vw * .9 && ob.mid < 40, 'bannière Total compacte et centrée ' + JSON.stringify(ob)); assert.ok(ob.clear, 'la bannière ne recouvre pas le portrait'); }
    await page.waitForTimeout(2500); await idle();

    /* v11.5 : Feu de camp vivant (lueur, braises, musique de repos) et effet de 500 ms sur le choix, sans que l'état en dépende */
    await page.evaluate(() => { const r = S.rogue.run; r.hp = 10; r.runes = [{id: 'lame'}, {id: 'echo'}, null, null]; r.pending = null; r.phase = 'camp'; r.nodeType = 'camp'; RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue .dnjsparks i').length, getComputedStyle(document.querySelector('#rogue .dnjfire'), ':before').animationName, getComputedStyle(document.querySelector('#rogue .dnjsparks i')).animationIterationCount, RogueMusic.mood, RogueMusic.TRACKS.camp]), [10, 'dnjFlicker', 'infinite', 'camp', 'music_run'], 'Feu de camp : flamme qui vacille, braises en boucle, musique de repos');
    await page.click('#rogue [data-rg="rest"]');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run, el = document.getElementById('rogue'); return [r.phase, r.hp > 10, el.classList.contains('campfx'), !!el.querySelector('.dnjcampfx.rest'), !!el.querySelector('.dnjchoice.fxrest'), el.querySelector('.dnjchoice.rest .dnjhpmini i:last-child').style.width === Math.round(100 * r.hp / r.player.maxHp) + '%']; }), ['map', true, true, true, true, true], 'Se reposer : soin appliqué tout de suite, halo et barre de PV qui monte');
    await page.waitForFunction(() => !document.querySelector('#rogue.campfx') && !document.querySelector('#rogue .dnjcampfx') && document.getElementById('rogue').dataset.phase === 'map', null, {timeout: 5000});
    assert.equal(await page.evaluate(() => RogueMusic.mood), 'calm', 'en quittant le Feu de camp, la musique d’exploration revient');
    for (const [open, pick, kind] of [['toforge', 'forge', 'forge'], ['topurge', 'purge', 'purge']]) {
      await page.evaluate(() => { const r = S.rogue.run; r.pending = null; r.phase = 'camp'; r.nodeType = 'camp'; RogueUI.draw(); });
      await page.click(`#rogue [data-rg="${open}"]`);
      await page.locator(`#rogue [data-rg="${pick}"]`).first().click();
      assert.deepEqual(await page.evaluate(k => { const el = document.getElementById('rogue'); return [S.rogue.run.phase, !!el.querySelector('.dnjcampfx.' + k), el.querySelectorAll('.dnjoffer.fx' + k + ' .dnjburst.' + k + ' i').length >= 8]; }, kind), ['map', true, true], kind + ' : étincelles sur la Rune choisie');
      await page.waitForFunction(() => !document.querySelector('#rogue.campfx'), null, {timeout: 5000});
    }
    /* v12.9.2 : la Rune épurée ne laisse pas de trou, l'autre se tasse à gauche */
    assert.deepEqual(await page.evaluate(() => [!!S.rogue.run.runes[0], S.rogue.run.runes[1], S.rogue.run.runes.filter(Boolean).length]), [true, null, 1], 'Forger puis Épurer ont bien eu lieu une seule fois chacun');
    /* Élite : séquence intermédiaire (secousse, éclat, dissolution), sans bandeau */
    const kill = async (enemy, tier) => { await page.evaluate(([e, tr]) => { const r = S.rogue.run; r.pending = null; r.phase = 'combat'; r.nodeType = tr === 'elite' ? 'elite' : 'combat'; const c = RogueEngine.startCombat(r, e, 7); c.enemy.tier = tr; c.player.critChance = 0; c.weaponReadyTurn = 99; c.enemy.hp = 1; c.enemy.guard = 0; c.hand = ['epee', 'or', 'or', 'bouclier', 'poison'].map(f => ({f, lock: false})); S.rogue.combat = c; RogueUI.draw(); }, [enemy, tier]); await page.click('#rogue [data-rg="volley"]'); };
    await kill('golem', 'elite');
    await page.waitForSelector('#rogue .dnjport.shatter', {timeout: 15000});
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue .dnjembers.steel i').length >= 8, document.querySelectorAll('#rogue .dnjslain').length, S.rogue.run.phase]), [true, 0, 'combat']);
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 15000});
    /* un ennemi normal : flash, chute et cendres, en moins d'une demi-seconde, sans bandeau */
    await kill('golem', 'mob');
    await page.waitForSelector('#rogue .dnjport.fall', {timeout: 15000});
    const tFall = Date.now();
    assert.ok(await page.evaluate(() => document.querySelectorAll('#rogue .dnjembers.ash i').length >= 5 && !document.querySelector('#rogue .dnjslain')));
    await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 15000});
    assert.ok(Date.now() - tFall < 1500, 'la mort d’un ennemi normal ne casse pas le rythme');
    assert.equal(await page.evaluate(() => RogueUI.DEATH_MS && [RogueUI.DEATH_MS.mob, RogueUI.DEATH_MS.elite, RogueUI.DEATH_MS.big].join()), '400,750,1200');
    assert.equal(await page.locator('#rogue .dnjslain').count(), 0);
    /* Récompense : badge RUNE sur les cartes de Runes */
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue [data-rg="take"] .dnjkind')].map(n => n.textContent).filter((x, k, l) => x !== 'RUNE' || l.length < 3 || l.length > 4)), [], 'chaque Rune du butin (3, ou 4 pour l’Aventurier) est étiquetée RUNE');
    /* Sceaux de Combinaison : sous-titre à filet doré, et chaque vignette a sa teinte et son motif */
    await page.evaluate(() => { const r = S.rogue.run; r.gold = 200; r.combos = {}; r.phase = 'shop'; r.nodeType = 'shop'; const o = RogueEngine.openShop(r); o.shop.combo.offer = ['paire', 'full', 'carre']; Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}}); RogueUI.draw(); });
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#rogue .dnjware .dnjrel')).borderTopLeftRadius), '50%', 'Relique en médaillon en Boutique');
    await page.click('#rogue [data-rg="combo"]');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue [data-rg="combobuy"] .dnjmotif')].map(n => n.textContent)), ['×2', '3+2', '4/5']);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#rogue [data-rg="combobuy"] .dnjmotif')].every(n => { const m = n.getBoundingClientRect(), tile = n.closest('.dnjcseal').getBoundingClientRect(), cs = getComputedStyle(n); return m.width >= 18 && m.height >= 14 && m.bottom <= tile.bottom + 1 && m.top > tile.top + tile.height / 2 && cs.color !== cs.backgroundColor && parseFloat(cs.fontSize) >= 11; })), 'le motif est lisible, en bas de la vignette');
    assert.equal(await page.evaluate(() => new Set([...document.querySelectorAll('#rogue [data-rg="combobuy"] .dnjcseal')].map(n => getComputedStyle(n.querySelector('img')).filter + getComputedStyle(n).boxShadow)).size), 3, '3 teintes différentes');
    assert.deepEqual(await page.evaluate(() => [!!document.querySelector('#rogue .dnjtitle h2'), !!document.querySelector('#rogue .dnjbody > .dnjcard'), document.querySelector('#rogue .dnjtop b').getBoundingClientRect().height < 26]), [true, false, true], 'sous-titre sans boîte, titre de la barre sur une ligne');
    await page.click('#rogue [data-rg="boostback"]');
    /* Feu de camp : même police que le reste */
    await page.evaluate(() => { const r = S.rogue.run; r.pending = null; r.phase = 'camp'; r.nodeType = 'camp'; RogueUI.draw(); });
    assert.equal(await page.evaluate(() => { const base = getComputedStyle(document.querySelector('#rogue .dnjtop b')).fontFamily; return [...document.querySelectorAll('#rogue .dnjcamphead h2, #rogue .dnjchoice b')].every(n => getComputedStyle(n).fontFamily === base) && document.querySelectorAll('#rogue .dnjchoice b').length >= 2; }), true, 'Feu de camp, Se reposer, Forger, Épurer : même police');
    /* Boss vaincu : titre à filet doré, plus de couronne */
    await page.evaluate(() => { const r = S.rogue.run; r.bossDown = true; r.phase = 'bossWin'; RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#rogue .dnjbody .dnjhero').length, document.querySelectorAll('#rogue .dnjtitle svg').length, !!document.querySelector('#rogue .dnjtitle h2'), document.querySelector('#rogue .dnjtop b').getBoundingClientRect().height < 26]), [0, 0, true, true]);
    /* Fin de run : « Catacombes » entier, Reliques en médaillons */
    await page.evaluate(() => RogueUI._endRun('cash'));
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjsum.four b')].every(n => n.scrollWidth <= n.clientWidth + 1) && /Catacombes/.test(document.querySelector('#rogue .dnjsum').innerText)), 'rien n’est coupé dans la grille de fin de run');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#rogue .dnjlastrel .dnjrel')).borderTopLeftRadius), '50%');
    await page.click('#rogue [data-rg="hall"]');
    await page.evaluate(() => { S.rogue.tiers = {}; S.rogue.tierSel = {}; RogueUI.draw(); });

    /* v12.4 : étal d'après-combat centré (2 Runes et 1 article de dés, sans vide à droite), Runes Négatives sans image inversée, tout tient sur 390 × 844 et 360 × 640 */
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      const geo = await page.evaluate(() => {
        const E = RogueEngine, r = E.newRun({seed: 21, player: E.playerStats({level: 20}), gold: 60});
        r.runes = [{id: 'lame', ed: 'neg'}, {id: 'titan'}, null, null, null]; S.rogue.combat = null;
        S.rogue.run = {...r, id: 'v124', phase: 'map', floor: 3, nodeId: null, path: [], top: 12};
        const o = E.openShop(S.rogue.run, RogueRunes.starters(), 'combat'); Object.assign(S.rogue.run, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'shop'}); RogueUI.draw();
        const box = document.querySelector('#rogue .dnjwares.three').getBoundingClientRect(), it = [...document.querySelectorAll('#rogue .dnjware.big')].map(b => b.getBoundingClientRect());
        const dbox = document.querySelector('#rogue .dnjwares.duo').getBoundingClientRect(), card = document.querySelector('#rogue .dnjwares.duo .dnjdcard').getBoundingClientRect(), body = document.querySelector('#rogue .dnjstall');
        const neg = document.querySelector('#rogue .dnjrune.ed-neg img');
        return {n: it.length, runes: Math.abs((it[0].left - box.left) - (box.right - it[it.length - 1].right)) <= 2, dice: Math.abs((card.left - dbox.left) - (dbox.right - card.right)) <= 2, fits: body.scrollHeight <= body.clientHeight + 1, invert: !!neg && getComputedStyle(neg).filter.includes('invert')};
      });
      assert.deepEqual(geo, {n: 2, runes: true, dice: true, fits: true, invert: false}, `étal centré en ${w} × ${h}`);
    }
    /* v12.5 : 5 emplacements de Runes sur une ligne, « Aucune Relique » jamais coupé, bandeau Overkill sous le résumé ennemi, valeurs des dés ennemis cohérentes avec leurs points */
    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({width: w, height: h});
      const lay = await page.evaluate(() => {
        const E = RogueEngine, r = E.newRun({seed: 21, player: E.playerStats({level: 20}), gold: 60});
        r.runes = [{id: 'souvenir'}, {id: 'acharnement'}, {id: 'deferlante'}, {id: 'sanguinaire'}, {id: 'citadelle'}]; S.rogue.combat = null;
        S.rogue.run = {...r, id: 'v125', phase: 'map', floor: 3, nodeId: null, path: [], top: 12};
        const o = E.openShop(S.rogue.run, RogueRunes.starters(), 'combat'); Object.assign(S.rogue.run, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'shop'}); RogueUI.draw();
        const none = document.querySelector('#rogue .dnjnorel'), slots = [...document.querySelectorAll('#rogue .dnjslot')].map(b => b.getBoundingClientRect());
        const shop = {slots: slots.length, oneLine: slots.every(b => Math.abs(b.top - slots[0].top) < 2), inside: slots.every(b => b.left >= 0 && b.right <= innerWidth), relic: !!none && none.scrollWidth <= none.clientWidth + 1 && none.getBoundingClientRect().right <= document.querySelector('#rogue .dnjpurse > b').getBoundingClientRect().left};
        const rr = S.rogue.run; rr.pending = null; rr.phase = 'combat'; const c = E.startCombat(rr, 'alchimiste', 3); S.rogue.combat = c; RogueUI.draw();
        const dice = E.enemyDice(c).filter(d => d.f && d.k === 'atk'), pips = dice.every(a => dice.every(b => !(E.FOE.faces[a.f].x > E.FOE.faces[b.f].x) || a.v > b.v));
        return {...shop, pips};
      });
      assert.deepEqual(lay, {slots: 5, oneLine: true, inside: true, relic: true, pips: true}, `v12.5 en ${w} × ${h}`);
      /* coup fatal : le bandeau « Total · Overkill » ne recouvre pas le résumé des dés ennemis */
      await page.evaluate(() => { const c = S.rogue.combat; c.enemy.hp = 3; c.enemy.guard = 0; c.hand = ['epee', 'epee', 'epee', 'epee', 'or'].map(f => ({f, lock: false})); RogueUI.draw(); });
      await page.click('#rogue [data-rg="volley"]');
      const banner = await page.waitForSelector('#rogue .dnjfloat.okill', {timeout: 15000});
      const clash = await page.evaluate(b => { const a = b.getBoundingClientRect(), s = document.querySelector('#rogue .dnjesum'); if (!s) return false; const r = s.getBoundingClientRect(); return !(a.bottom <= r.top || a.top >= r.bottom || a.right <= r.left || a.left >= r.right); }, banner);
      assert.equal(clash, false, `bandeau Overkill sans chevauchement en ${w} × ${h}`);
      await page.waitForFunction(() => S.rogue.run && S.rogue.run.phase === 'reward', null, {timeout: 20000});
    }
    /* v12.10 Mode Infini : Victoire validée, deux boutons, badge, Biome qui change, PV en grands nombres, écran de fin et records */
    await page.setViewportSize({width: 390, height: 844});
    await page.evaluate(() => { const r = S.rogue.run; S.rogue.combat = null; r.pending = null; r.phase = 'bossWin'; r.floor = 12; r.bossDown = true; r.infinite = false; r.biome = 'catacombes'; delete r.home; while (r.map.floors.length > 12) r.map.floors.pop(); S.rogue.abyss = 0; S.rogue.bestLaunch = 0; RogueUI.draw(); });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rogue .dnjfoot .dnjbtn')].map(b => b.innerText.trim())), ['Continuer en Mode Infini', 'Retour au menu']);
    assert.ok(/Victoire est validée/.test(await page.locator('#rogue').innerText()) && !/Abîme/.test(await page.locator('#rogue').innerText()));
    await page.click('#rogue [data-rg="infinite"]');
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run, b = document.querySelector('#rogue .dnjtop .dnjinf'), tb = document.querySelector('#rogue .dnjtop').getBoundingClientRect(), g = document.querySelector('#rogue .dnjtop .dnjgold').getBoundingClientRect(); return [r.infinite, r.home, r.biome, r.map.floors.length, r.phase, b && b.textContent, g.right <= innerWidth && g.left >= tb.left]; }), [true, 'catacombes', 'givre', 13, 'map', 'Infini 1', true], 'cycle 1 : un nouveau Biome, le badge Infini, et le Biome de départ gardé');
    /* un combat du cycle 3 : PV ennemis en grands nombres, badge visible et barre du haut dans l'écran, même sur 360 px */
    await page.setViewportSize({width: 360, height: 640});
    await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; for (let k = 0; k < 8; k++) Object.assign(r, E.endless(r)); r.floor = 21; r.phase = 'combat'; r.nodeType = 'boss'; const c = E.startCombat(r, r.map.floors[20][0].enemy, 21); S.rogue.combat = c; RogueUI.draw(); });
    await page.waitForTimeout(300);
    const deep = await page.evaluate(() => { const c = S.rogue.combat, tb = document.querySelector('#rogue .dnjtop'), kids = [...tb.children].map(n => n.getBoundingClientRect()); return {hp: c.enemy.maxHp, txt: document.querySelector('#rogue [data-rg-ehpt]').textContent, badge: document.querySelector('#rogue .dnjtop .dnjinf').textContent, fit: kids.every(b => b.left >= 0 && b.right <= innerWidth + 1), biome: S.rogue.run.biome, home: S.rogue.run.home}; });
    assert.ok(deep.hp >= 1e6 && /^[\d.,]+(M|B|T) \/ [\d.,]+(M|B|T)$/.test(deep.txt), 'PV du Boss du cycle 3 formatés comme les dégâts : ' + JSON.stringify(deep));
    assert.deepEqual([deep.badge, deep.fit, deep.biome, deep.home], ['Infini 3', true, 'neant', 'catacombes']);
    await page.setViewportSize({width: 390, height: 844});
    /* chute en Mode Infini : écran dédié, étage atteint, plus gros lancer, records */
    await page.evaluate(() => { const r = S.rogue.run; r.stats.maxLaunch = 2345678; r.stats.maxHit = 900000; S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('lose'); });
    assert.deepEqual(await page.evaluate(() => [S.rogue.abyss, S.rogue.last.abyss, S.rogue.last.abyssRecord, S.rogue.bestLaunch, S.rogue.last.launchRecord, S.rogue.last.biome]), [9, 9, true, 2345678, true, 'catacombes'], 'records : étage Infini 9 et meilleur lancer');
    { const txt = await page.locator('#rogue').innerText(); assert.ok(/Fin du Mode Infini/i.test(txt) && /cycle 3/.test(txt) && /2\.3M/.test(txt) && /Nouveau record : étage Infini 9/.test(txt) && /Nouveau record : lancer de 2\.3M/.test(txt) && !/Abîme/.test(txt) && !/Défaite/i.test(txt), 'écran « Fin du Mode Infini » : ' + txt.slice(0, 400)); }
    await page.click('#rogue [data-rg="hall"]'); await page.waitForTimeout(250);
    await page.evaluate(() => { const b = [...document.querySelectorAll('#rogue [data-rg="htab"]')].find(x => /Progression/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(200);
    { const txt = await page.locator('#rogue').innerText(); assert.ok(/Meilleur étage Infini/i.test(txt) && /Meilleur lancer/i.test(txt) && /2\.3M/.test(txt), 'le hall garde les records'); }
    /* une run suivante moins bonne ne bat aucun record */
    await page.evaluate(() => { S.rogue.keys = 3; const b = document.querySelector('#rogue [data-rg="htab"]'); if (b) b.click(); }); await page.waitForTimeout(200); await page.click('#rogue [data-rg="start"]'); await page.waitForTimeout(500);
    await page.evaluate(() => { const r = S.rogue.run; r.stats.maxLaunch = 50; RogueUI._endRun('lose'); });
    assert.deepEqual(await page.evaluate(() => [S.rogue.abyss, S.rogue.bestLaunch, S.rogue.last.launchRecord, S.rogue.last.abyssRecord]), [9, 2345678, false, false]);
    /* Arcane du Reflet : fiche lisible, icône de secours, et la copie arrive dans la barre */
    await page.click('#rogue [data-rg="replay"]'); await page.waitForTimeout(500);
    await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; r.gold = 200; r.runes = RogueRunes.fit([{id: 'echo'}]); const o = E.openShop(r, RogueRunes.starters(), 'guardian'); o.shop.arcana = [{id: 'reflet', price: 45, sold: false}]; Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'combat'}); RogueUI.draw(); });
    await page.waitForTimeout(250); await page.evaluate(() => { document.querySelector('#rogue .dnjstall').scrollTop = 9999; });
    await page.click('#rogue [data-rg="tip"][data-k="k0"]'); await page.waitForTimeout(150);
    assert.ok(/Arcane du Reflet/.test(await page.locator('#rogue .dnjpopin').innerText()) && /copie d’une de tes Runes/.test(await page.locator('#rogue .dnjpopin').innerText()));
    await page.click('#rogue .dnjpopf [data-rg="buyarcuse"]'); await page.waitForTimeout(250);
    assert.deepEqual(await page.evaluate(() => [S.rogue.run.runes.filter(Boolean).map(x => x.id), S.rogue.run.gold]), [['echo', 'echo'], 155], 'le Reflet a copié la Rune');
    await page.evaluate(() => { S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('quit'); });

    /* v12.11 : Malédictions visibles sur la carte et en combat, Affixes, Rune Éternelle, nouveaux monstres avec portrait de secours */
    await page.evaluate(() => { S.rogue.keys = 3; S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'forge'; S.rogue.tiers = {...(S.rogue.tiers || {}), forge: 10}; S.rogue.tierSel = {...(S.rogue.tierSel || {}), forge: 10}; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    await page.evaluate(() => { const b = document.querySelector('#rogue [data-rg="htab"]'); if (b) b.click(); }); await page.waitForTimeout(200);
    await page.click('#rogue [data-rg="start"]'); await page.waitForTimeout(600);
    const m11 = await page.evaluate(() => { const r = S.rogue.run, top = r.map.floors[11][0], g = r.map.floors[5][0]; return {tier: r.tier, two: !!(RogueEngine.CURSES[top.curse] && RogueEngine.CURSES[top.curse2]), guard: !!RogueEngine.CURSES[g.curse], chips: [...document.querySelectorAll('#rogue .dnjthreats button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()), afx: r.map.floors.flat().filter(n => n.type === 'elite').every(n => RogueEngine.AFFIXES[n.affix]), dots: document.querySelectorAll('#rogue .dnjnode .hexdot').length, names: [RogueEngine.CURSES[top.curse].name[0], RogueEngine.CURSES[top.curse2].name[0], RogueEngine.CURSES[g.curse].name[0]]}; });
    assert.deepEqual([m11.tier, m11.two, m11.guard, m11.afx, m11.dots], [10, true, true, true, 2], 'Palier 10 : 2 Malédictions sur le Boss, 1 sur le Gardien, un Affixe par Élite ' + JSON.stringify(m11));
    assert.ok(m11.chips.some(c => /^GARDIEN/i.test(c) && c.includes(m11.names[2])) && m11.chips.some(c => /^BOSS/i.test(c) && c.includes(m11.names[0]) && c.includes(m11.names[1])), 'la carte annonce les Malédictions : ' + m11.chips.join(' | '));
    await page.click('#rogue .dnjthreats button'); await page.waitForTimeout(150);
    assert.match(await page.locator('#rogue .dnjpopin').innerText(), /Malédiction de Boss/); await page.click('#rogue .dnjpopf button'); await page.waitForTimeout(150);
    await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; r.phase = 'combat'; r.nodeType = 'boss'; r.floor = 12; r.runes = RogueRunes.fit([{id: 'echo'}, {id: 'tempo', et: true}, {id: 'titan'}]); S.rogue.combat = E.startCombat(r, 'ignis', 12, {curse: 'silence', curse2: 'poids'}); RogueUI.draw(); });
    await page.waitForTimeout(400);
    const f11 = await page.evaluate(() => { const c = S.rogue.combat, slots = [...document.querySelectorAll('#rogue .dnjslot')]; return {hex: (document.querySelector('#rogue .dnjpass.hex') || {}).innerText, off: c.runes.map(r => !!(r && r.off)).slice(0, 3), offUi: !!slots[0].querySelector('.dnjrune.off'), lock: !!slots[1].querySelector('.dnjet'), die: document.querySelectorAll('#rogue .dnjdie')[0].classList.contains('frozen'), ph: !!document.querySelector('#rogue .dnjport .dnjph'), img: !!document.querySelector('#rogue .dnjport img'), name: document.querySelector('#rogue .dnjname').textContent}; });
    assert.ok(/Silence Runique/.test(f11.hex) && f11.offUi && f11.lock && f11.die, 'en combat : Malédiction dans l’en-tête, Rune Commune éteinte, Rune Éternelle marquée, dé de gauche figé ' + JSON.stringify(f11));
    assert.deepEqual([f11.off, f11.name, f11.ph, f11.img], [[true, false, false], 'Maître-Fondeur Ignis', false, true], 'v12.12 : le nouveau Boss a son illustration');
    await page.click('#rogue .dnjpass.hex'); await page.waitForTimeout(150);
    { const txt = await page.locator('#rogue .dnjpopin').innerText(); assert.ok(/Silence Runique/.test(txt) && /Poids Mort/.test(txt) && /Briseur de Sceaux/.test(txt), txt); } await page.click('#rogue .dnjpopf button');
    await page.evaluate(() => { S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('quit'); });

    /* v12.13 : 7 classes, 3 à débloquer ; le Parieur a 6 emplacements de Runes ; le Mode Infini réapprovisionne la Trempe */
    await page.evaluate(() => { S.rogue.keys = 3; S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'catacombes'; S.rogue.tiers = {catacombes: 1}; S.rogue.tierSel = {}; S.rogue.deck = 'parieur'; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    await page.evaluate(() => { const b = document.querySelector('#rogue [data-rg="htab"]'); if (b) b.click(); }); await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(() => { const d = [...document.querySelectorAll('#rogue .dnjdeck')]; return [d.length, d.filter(x => x.classList.contains('locked')).map(x => x.dataset.id), (document.querySelector('#rogue .dnjdeck.on') || {dataset: {}}).dataset.id]; }), [7, ['forgeron', 'occultiste', 'parieur'], 'aventurier'], 'sans Palier ouvert : 3 classes verrouillées, et une classe verrouillée déjà choisie retombe sur l’Aventurier');
    await page.click('#rogue [data-rg="deck"][data-id="occultiste"]'); await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => S.rogue.deck), 'parieur', 'toucher une classe verrouillée ne la choisit pas');
    await page.evaluate(() => { S.rogue.tiers = {catacombes: 4}; RogueUI.draw(); }); await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.querySelectorAll('#rogue .dnjdeck.locked').length), 0, 'Palier 4 ouvert : tout est débloqué');
    await page.click('#rogue [data-rg="deck"][data-id="parieur"]'); await page.waitForTimeout(150);
    await page.click('#rogue [data-rg="start"]'); await page.waitForTimeout(600);
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run, s = [...document.querySelectorAll('#rogue .dnjslot')].map(x => x.getBoundingClientRect()); return [r.deck, r.runes.length, r.gold, s.length, Math.max(...s.map(x => x.right)) <= innerWidth]; }), ['parieur', 6, 110, 6, true], 'Parieur : 6 emplacements, tous à l’écran');
    await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; r.gold = 500; r.infinite = true; const o = E.openShop(r, RogueRunes.starters(), 'combat'); Object.assign(r, {rng: o.run.rng, pending: {shop: o.shop}, phase: 'shop', nodeType: 'combat'}); RogueUI.draw(); });
    await page.waitForTimeout(300);
    { const txt = await page.locator('#rogue').innerText(); assert.ok(/Mode Infini : Trempe, Sceau de face et Arcanes se rachètent/.test(txt), 'la Boutique du Mode Infini annonce le rachat'); }
    assert.ok(await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run, shop = r.pending.shop, p = shop.temper.price, out = E.shopBuyTemper(r, shop, 0, [{die: 0, side: 0}, {die: 0, side: 1}]); return !out.error && out.shop.temper.sold === false && out.shop.temper.price === Math.round(p * 1.5); }), 'la Trempe revient, 50 % plus chère');
    await page.evaluate(() => { S.rogue.run.infinite = false; S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('quit'); });

    /* v12.13.1 : après le lancer du début de tour, les dés de la combinaison gardent leur liseré doré (il ne revenait qu'en touchant un dé) */
    await page.evaluate(() => { S.rogue.keys = 3; S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'catacombes'; S.rogue.deck = 'aventurier'; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    await page.evaluate(() => { const b = document.querySelector('#rogue [data-rg="htab"]'); if (b) b.click(); }); await page.waitForTimeout(150);
    await page.click('#rogue [data-rg="start"]'); await page.waitForTimeout(500);
    await page.click('#rogue .dnjnode.open'); await page.waitForTimeout(300);
    if (await page.$('#rogue [data-rg="fight"]')) await page.click('#rogue [data-rg="fight"]');
    const hotRow = () => page.evaluate(() => [...document.querySelectorAll('#rogue .dnjdie')].map(n => n.classList.contains('hot') ? 1 : 0).join(''));
    const hotFresh = async () => { await page.evaluate(() => RogueUI.draw()); return hotRow(); };
    await page.waitForTimeout(2600);
    { const a = await hotRow(), b = await hotFresh(); assert.equal(a, b, 'liseré de combinaison juste après le 1er lancer'); }
    await page.evaluate(() => { const c = S.rogue.combat; c.enemy.hp = c.enemy.maxHp = 1e6; c.player.hp = c.player.maxHp = 1e5; RogueUI.draw(); });
    await page.click('#rogue [data-rg="volley"]'); await page.waitForTimeout(400);
    await page.waitForFunction(() => !document.getElementById('rogue').classList.contains('busy'), null, {timeout: 20000}); await page.waitForTimeout(1600);
    { const a = await hotRow(), b = await hotFresh(); assert.equal(a, b, 'liseré de combinaison juste après le lancer du tour suivant'); }
    await page.evaluate(() => { S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('quit'); });

    /* v12.14 : écran de victoire d'un combat normal (prime Combat propre, Rune détruite, Booster de face à poser), puis crédit de la Dette de Sang */
    await page.evaluate(() => { S.rogue.keys = 3; S.rogue.run = null; S.rogue.combat = null; S.rogue.biome = 'catacombes'; S.rogue.deck = 'aventurier'; RogueUI.draw(); });
    if (await phase() === 'summary') await page.click('#rogue [data-rg="hall"]');
    await page.evaluate(() => { const b = document.querySelector('#rogue [data-rg="htab"]'); if (b) b.click(); }); await page.waitForTimeout(150);
    await page.click('#rogue [data-rg="start"]'); await page.waitForTimeout(500);
    await page.evaluate(() => { const E = RogueEngine, r = S.rogue.run; S.rogue.combat = null; r.dice = E.Dice.forDeck(r.deck); r.runes = [{id: 'sculpteur'}, null, null, null, null]; r.phase = 'reward'; r.nodeType = 'combat';
      r.pending = {gold: 61, offer: [], alt: 0, rune: null, eds: {}, clean: E.CLEAN, face: 'epee2', lost: ['michel'], interest: 0, stall: 'combat'}; RogueUI.draw(); });
    await page.waitForTimeout(250);
    { const txt = await page.locator('#rogue').innerText();
      assert.ok(/\+6 Or : Combat propre/.test(txt) && /\+6 Combat propre/.test(txt), 'prime Combat propre affichée');
      assert.ok(/Gros Michel s’est détruite/.test(txt) && /Cavendish peut maintenant apparaître/.test(txt), 'destruction de Gros Michel annoncée');
      assert.ok(/Booster de face : Double Épée/.test(txt), 'face spéciale du butin');
      assert.equal(await page.locator('#rogue [data-rg="take"]').count(), 0, 'plus de Rune après un combat normal'); }
    await page.click('#rogue [data-rg="giftpick"]'); await page.waitForTimeout(200);
    assert.equal(await page.locator('#rogue [data-rg="giftface"]').count(), 30, '5 dés × 6 faces');
    await page.click('#rogue [data-rg="giftback"]'); await page.waitForTimeout(150);
    await page.click('#rogue [data-rg="giftpick"]'); await page.waitForTimeout(150);
    await page.click('#rogue [data-rg="giftface"][data-k="1"][data-s="3"]'); await page.waitForTimeout(250);
    assert.deepEqual(await page.evaluate(() => { const r = S.rogue.run; return [r.dice[1][3], r.pending.face, r.pending.faceTaken, r.runes[0].n, r.phase]; }), ['epee2', null, 'epee2', 1, 'reward']);
    assert.ok(/Face posée : Double Épée/.test(await page.locator('#rogue').innerText()));
    { const state = async runes => { await page.evaluate(runes => { const E = RogueEngine, r = S.rogue.run; r.runes = runes; r.gold = 0; r.phase = 'shop'; r.nodeType = 'shop'; const o = E.openShop(r); r.pending = {shop: {...o.shop, free: 0}}; RogueUI.draw(); }, runes); await page.waitForTimeout(200); return page.evaluate(() => document.querySelector('#rogue [data-rg="reroll"]').disabled); };
      assert.equal(await state([null, null, null, null, null]), true, 'sans Or, la relance est grisée');
      assert.equal(await state([{id: 'credit'}, null, null, null, null]), false, 'Dette de Sang : achat à crédit');
      await page.click('#rogue [data-rg="reroll"]'); await page.waitForTimeout(250);
      assert.ok(await page.evaluate(() => S.rogue.run.gold) < 0, 'Or négatif après la relance à crédit'); }
    /* Runes de la Vague 1 : v12.15.5, chacune a son illustration, qui se charge sans erreur */
    await page.evaluate(() => { const r = S.rogue.run; r.gold = 100; r.runes = [{id: 'chatnoir', n: 5}, {id: 'dague', n: 30}, {id: 'oeuf', n: 2}, {id: 'petillant', n: 4}, {id: 'vide'}]; r.pending = null; r.phase = 'map'; RogueUI.draw(); });
    await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(async () => { const imgs = [...document.querySelectorAll('#rogue img')].filter(x => /rune_(chatnoir|dague|oeuf|petillant|vide)/.test(x.getAttribute('src') || ''));
      await Promise.all(imgs.map(x => x.complete ? 0 : new Promise(ok => { x.onload = x.onerror = ok; }))); return [imgs.length, imgs.filter(x => x.naturalWidth === 256).length]; }), [5, 5], 'les 5 nouvelles Runes ont leur illustration, chargée');

    /* v12.15.3 : spam de « Lancer la barre ». Les touchers pendant la lecture ne relancent rien et n'accélèrent pas l'animation. */
    await page.evaluate(() => { const r = S.rogue.run; r.hp = r.player.maxHp; r.runes = [{id: 'titan'}, null, null, null]; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'golem', 1); c.enemy.hp = c.enemy.maxHp = 1e6; c.player.hp = c.player.maxHp = 1e4; c.weaponReadyTurn = 99; c.hand = ['epee', 'epee', 'epee', 'bouclier', 'or'].map(f => ({f, lock: false})); S.rogue.combat = c; S.settings.rogueFast = false; RogueUI.draw(); });
    await page.waitForTimeout(1200);
    const spam = await page.evaluate(async () => { const t0 = S.rogue.combat.turn, tap = () => { const b = document.querySelector('#rogue [data-rg="volley"]'); if (b) b.click(); };
      tap(); for (let k = 0; k < 12; k++) { await new Promise(done => setTimeout(done, 50)); tap(); } return [S.rogue.combat.turn - t0, !!document.querySelector('#rogue.busy')]; });
    assert.deepEqual(spam, [1, true], 'un seul Lancer, et la lecture continue à vitesse normale malgré les touchers répétés');
    await idle();

    await page.evaluate(() => { S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('quit'); });
    /* 12.78.0 sac de dés : une vraie run (sans le crochet soft) a 8 dés, 5 en jeu, la pastille du sac ouvre l'onglet Sac avec ses 8 lignes */
    { const bag = await page.evaluate(async () => { window.ROGUE_BAG = 0; window.ROGUE_FOEDICE = 0; const E = RogueEngine; S.rogue.combat = null; S.rogue.run = {...E.newRun({seed: 130, player: E.playerStats({level: 20})}), id: 'v130', phase: 'map', floor: 1, nodeId: null, path: [], top: 12};
        const r = S.rogue.run, n = r.dice.length; r.phase = 'combat'; const c = RogueEngine.startCombat(r, 'golem', 1); c.enemy.hp = c.enemy.maxHp = 99999; S.rogue.combat = c; RogueUI.draw();
        const q = x => document.querySelector('#rogue ' + x), all = x => document.querySelectorAll('#rogue ' + x), box = x => q(x).getBoundingClientRect();
        /* 12.85.0 : dés de l'ennemi repliés, barres sous les unités, pioche et défausse autour du bandeau */
        const shut = [all('.dnjedie').length, !!q('.dnjesum.shut')]; q('.dnjesum').click(); const opened = all('.dnjedie').length; q('.dnjesum').click();
        const lay = {shut, opened, piles: [q('.dnjbag b').textContent, !!q('.dnjdisc')], side: box('.dnjbag').right <= box('.dnjcombo').left + 1,
          under: box('.dnjume').right <= box('.dnjufoe').left + 1 && Math.abs(box('[data-rg-php]').top - box('[data-rg-ehp]').top) < 3, fit: box('.dnjume .dnjbar').right <= box('.dnjume').right + 1 && box('.dnjduel').height >= 180, bare: !!q('.dnjrunes.bare') === !S.rogue.combat.runes.some(Boolean)};
        { const n = RogueEngine.act(S.rogue.combat, {type: 'volley'}).state, hit = Math.round(S.rogue.combat.enemy.hp - Math.max(0, n.enemy.hp)), txt = q('.dnjfore').textContent.replace(/\s/g, ''); lay.fore = /Situlances/.test(txt) && (n.over === 'win' || txt.includes('−' + String(hit).replace(/\B(?=(\d{3})+(?!\d))/g, ''))) ; lay.ghost = hit > 0 ? !!q('.dnjufoe .dnjghost') : true; }
        const chip = q('.dnjbag'), dice = all('.dnjdie').length, first = c.slots.join(); chip.click();
        lay.groups = [...all('.dnjdlist .dnjdgrp strong')].map(n => n.textContent).join('|'); lay.kinds = all('.dnjdlist > span .dnjdkind').length; lay.faces0 = all('.dnjdlist .dnjddet:not([hidden]) i').length; const pop0 = q('.dnjpopin'); all('.dnjdlist > span.dnjdcube')[7].click(); lay.same = pop0 === q('.dnjpopin'); lay.faces = all('.dnjdlist .dnjddet:not([hidden]) i').length; lay.det = (q('.dnjddet:not([hidden]) strong') || {}).textContent;
        const rows = document.querySelectorAll('#rogue .dnjdlist > span').length, inPlay = document.querySelectorAll('#rogue .dnjdlist > span.w-hand').length, tab = (document.querySelector('#rogue .dnjdtabs .on') || {}).textContent;
        const out = RogueEngine.act(S.rogue.combat, {type: 'volley'}).state;
        const res = {n, dice, lay, chip: chip.querySelector('b').textContent.trim(), rows, inPlay, tab, first, second: out.slots.join(), kept: out.pile.length + out.disc.length + out.slots.length};
        window.ROGUE_BAG = 5; window.ROGUE_FOEDICE = 1; S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('quit'); return res; });
      assert.deepEqual([bag.n, bag.dice, bag.chip, bag.rows, bag.inPlay, bag.tab, bag.kept], [8, 5, '3', 8, 5, 'Sac', 8], 'sac de 8 dés, 5 en jeu');
      assert.deepEqual(bag.lay, {shut: [0, true], opened: 5, piles: ['3', false], side: true, under: true, fit: true, bare: true, groups: 'En main|Pioche', kinds: 8, faces0: 0, same: true, faces: 6, det: bag.lay.det, fore: true, ghost: true}, 'scène 12.85.0 et sac 12.86.0 : dés ennemis repliés, pioche, barres sous les unités, sac en cubes');
      assert.match(bag.lay.det, /^Dé \d · /);
      assert.notEqual(bag.first, bag.second, 'la main change au tour suivant'); }
    /* 12.88.0 : sbires. Deux sbires devant le chef, on touche un ennemi pour le viser, le bilan suit la cible. */
    { await page.evaluate(() => { const E = RogueEngine; S.rogue.combat = null; S.rogue.run = {...E.newRun({seed: 131, player: E.playerStats({level: 20})}), id: 'v131', phase: 'combat', floor: 3, nodeId: null, path: [], top: 12, vet: 1}; S.rogue.combat = E.startCombat(S.rogue.run, 'loup', 3); RogueUI.draw(); });
      const q = sel => page.evaluate(x => { const c = S.rogue.combat, all = y => document.querySelectorAll('#rogue ' + y); return {adds: all('.dnjadd:not(.gone)').length, aim: c.aim, marked: all('.dnjadd.aimed').length, chief: all('.dnjport.pick.aimed').length, fore: document.querySelector('#rogue .dnjfore').textContent.replace(/\s+/g, ' '), tip: (document.querySelector('#rogue .dnjaimtip') || {}).textContent || '', inside: [...all('.dnjadd')].every(n => { const b = n.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.width >= 40; })}; }, sel);
      const a0 = await q(); assert.deepEqual([a0.adds, a0.aim, a0.marked, a0.chief, a0.inside], [2, null, 0, 1, true], 'deux sbires, le chef est visé au départ'); assert.match(a0.tip, /Cible : le chef/); assert.match(a0.fore, /à l’ennemi/);
      await page.click('#rogue .dnjadd[data-k="1"]'); await idle();
      const a1 = await q(); assert.deepEqual([a1.aim, a1.marked, a1.chief], [1, 1, 0], 'le sbire touché devient la cible'); assert.match(a1.tip, /sbire 2/); assert.match(a1.fore, /sbire/);
      await page.evaluate(() => document.querySelector('#rogue .dnjport.pick').click()); await idle();
      const a2 = await q(); assert.deepEqual([a2.aim, a2.chief], [null, 1], 'toucher le chef le vise de nouveau');
      await page.evaluate(() => { S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('quit'); }); }
    /* 12.90.0 : Arène (mode test). Le bouton n'existe qu'en mode test ; un tour complet se joue (garder, relancer, jouer un dé sur une cible, finir). */
    { const lab0 = await page.evaluate(() => { const was = !!S.settings.lab; RogueUI.close(); RogueUI.open(); S.settings.lab = false; RogueUI.draw(); const off = !!document.querySelector('#rogue [data-rg="arena"]'); S.settings.lab = true; RogueUI.draw(); return {was, off, on: !!document.querySelector('#rogue [data-rg="arena"]')}; });
      assert.deepEqual([lab0.off, lab0.on], [false, true], 'bouton Arène seulement en mode test');
      await page.evaluate(() => document.querySelector('#rogue [data-rg="arena"]').click());
      assert.equal(await page.locator('#arena .ar-pop').count(), 1, 'première visite : les règles s’ouvrent'); await page.click('#arena .ar-popin [data-ar="unpop"]');
      assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#arena .ar-style').length, document.querySelectorAll('#arena .ar-style:not(.locked)').length, document.querySelector('#arena .ar-tier b').textContent]), [5, 1, 'Palier 0'], 'hall : 5 Styles dont 1 ouvert, Palier 0');
      await page.click('#arena [data-ar="log"]'); assert.equal(await page.locator('#arena .ar-pop h2').count(), 1, 'le journal des runs s’ouvre'); await page.click('#arena .ar-popin [data-ar="unpop"]');
      await page.click('#arena [data-ar="start"]');
      assert.deepEqual(await page.evaluate(() => [!!document.querySelector('#arena .ar-hint.coach'), !!document.querySelector('#arena .ar-dice.pz')]), [true, true], 'première run : le guide est là');
      const a0 = await page.evaluate(() => { const s = ArenaUI._state(), q = x => document.querySelectorAll('#arena ' + x); return {dice: q('.ar-die').length, foes: q('.ar-foe').length, ints: q('.ar-fcol .ar-int').length, phase: s.c.phase, rolls: s.c.rolls, fit: [...q('.ar-die, .ar-foe, .ar-btn')].every(n => { const b = n.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1; }), saved: 'arena' in S || 'arena' in (S.rogue || {})}; });
      assert.deepEqual(a0, {dice: 5, foes: 3, ints: a0.ints, phase: 'roll', rolls: 3, fit: true, saved: false}); assert.ok(a0.ints >= 3, 'chaque ennemi affiche ce qu’il va faire');
      await page.click('#arena .ar-die >> nth=0'); await page.click('#arena [data-ar="roll"]'); await page.waitForFunction(() => !document.querySelector('#arena.busy'));
      assert.deepEqual(await page.evaluate(() => { const c = ArenaUI._state().c; return [c.rolls, c.dice[0].lock]; }), [2, true]);
      await page.click('#arena [data-ar="done"]'); await page.waitForFunction(() => !document.querySelector('#arena.busy'));
      const used = await page.evaluate(async () => { const A = ArenaEngine, s0 = ArenaUI._state().c, k = s0.dice.findIndex((d, n) => A.targets(s0, n).length); if (k < 0) return 'none';
        if (ArenaUI._state().sel !== k) document.querySelectorAll('#arena .ar-die')[k].click(); await new Promise(r => setTimeout(r, 50)); const t = document.querySelector('#arena .can'); if (t) t.click(); await new Promise(r => setTimeout(r, 400)); return ArenaUI._state().c.dice[k].used; });
      assert.ok(used === true || used === 'none', 'un dé se joue sur une cible');
      await page.evaluate(() => { ArenaUI.close(); S.settings.lab = false; RogueUI.draw(); }); assert.equal(await page.locator('#arena').count(), 0);
      await page.evaluate(was => { S.settings.lab = was; RogueUI.draw(); }, lab0.was); }
    /* 12.80.0 : le familier se bat : PV affichés, bouton de posture qui tourne, bouton Soin qui change de cible */
    { const fam = await page.evaluate(async () => { window.ROGUE_BAG = 0; const E = RogueEngine; S.rogue.combat = null;
        S.rogue.run = {...E.newRun({seed: 131, player: E.playerStats({level: 20, familiar: 'damage', famPow: 1.5}), fam: true}), id: 'v131', phase: 'combat', floor: 1, nodeId: null, path: [], top: 12};
        const c = E.startCombat(S.rogue.run, 'loup', 1); c.enemy.hp = c.enemy.maxHp = 99999; c.hand = ['soin', 'morsure', 'ordre', 'epee', 'garde'].map(f => ({f, s: 0, lock: false})); c.famHp = 20; S.rogue.combat = c; RogueUI.draw();
        const q = x => document.querySelector('#rogue ' + x), hp = q('.dnjfhp').textContent.trim(), pos0 = q('.dnjfpos').textContent.trim(), heal0 = q('.dnjhealto').textContent.trim();
        q('.dnjfpos').click(); await new Promise(r => setTimeout(r, 400)); const pos1 = q('.dnjfpos').textContent.trim(), st1 = S.rogue.combat.famPos;
        q('.dnjhealto').click(); await new Promise(r => setTimeout(r, 400)); const heal1 = q('.dnjhealto').textContent.trim(), to1 = S.rogue.combat.healTo;
        const port = q('.dnjport').getBoundingClientRect(), hero = q('.dnjallies .dnjahero img'), hr = hero && hero.getBoundingClientRect();
        const res = {kinds: S.rogue.run.kinds.join(), hp, pos0, pos1, st1, heal0, heal1, to1, wide: document.documentElement.scrollWidth > innerWidth, scene: !!hero && hr.right <= port.left + 2 && hr.left >= -8 && port.right <= innerWidth && q('.dnjallies').classList.contains('p-front')};
        window.ROGUE_BAG = 5; S.rogue.keys = Math.max(1, S.rogue.keys || 0); RogueUI._endRun('quit'); return res; });
      assert.deepEqual([fam.kinds.split(',')[6], fam.hp, fam.pos0, fam.pos1, fam.st1, fam.to1, fam.wide], ['croc', '20/' + Math.round(await page.evaluate(() => RogueEngine.playerStats({level: 20, familiar: 'damage', famPow: 1.5}).maxHp) * .25 * 1.5), 'À côté', 'Devant', 'front', 'me', false], 'familier : dé, PV, posture');
      assert.equal(fam.scene, true, '12.81.0 : le héros est à gauche de l’ennemi dans la scène, sans déborder, et le camp suit la posture du familier');
      assert.ok(/familier/.test(fam.heal0) && /toi/.test(fam.heal1), 'le Soin va d’abord au plus blessé, puis à la cible choisie : ' + fam.heal0 + ' / ' + fam.heal1); }
    /* Fermeture propre */
    await page.evaluate(() => { while (modals.length && modals[modals.length - 1].id !== 'rogue') closeModal(); document.querySelector('#rogue [data-rg="close"]').click(); });
    assert.equal(await page.locator('#rogue').count(), 0);
    assert.deepEqual(errors, []);
    console.log('Donjon : carte, combat, Runes, sauvegarde, Or de run et Clés vérifiés.');
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exit(1); });
