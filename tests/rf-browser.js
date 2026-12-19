const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Le Puits des Runes (12.217.0 : le duel). Ouvert depuis le hall de l'Arène ; choix du combat et Tags ; main en sprites (glisser une carte la range
   pendant qu'on la tient, les autres lui font place) ; Résonance ; Parade ; une Frappe où la vie de l'ennemi ne baisse qu'à l'impact, puis sa riposte ;
   butin à encaisser ; boutique (Bon, Rune, Grimoire, Feu de camp) ; Paquet de Parchemins (ranger, transformer) ; Runes glissées ; reprise ;
   feuilles qui défilent (paquet, album) ; mort du héros. L'écran ne laisse jamais passer les touchers au Village (12.211.0).
   Glisser pour acheter et lignes stables (12.224.0), mode paysage en deux colonnes (12.226.0).
   Images des Parchemins, Grimoires, Bons, Tags, Paquets et du Feu de camp (12.228.0) : chargées partout où elles sont montrées ; un Paquet s'ouvre sur son image.
   Effet d'écran rétro (12.222.0) : lignes par-dessus tout, allumées au départ, sans prendre les touchers ; interrupteur dans Réglages (accueil) et dans « Ma run ». */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block', hasTouch: true});
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const missing = []; page.on('response', r => { if (r.status() >= 400 && /assets\//.test(r.url())) missing.push(r.url()); });
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      if (localStorage.getItem('carnet-muscu-v1')) return;
      localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test', lab: true}}));
    }, APP_VERSION);
    const st = (fn, a) => page.evaluate(fn, a);
    const tap = id => page.evaluate(i => document.querySelector(`#rf .rf-stage [data-cid="${i}"]`).click(), id);
    const press = sel => page.evaluate(s => document.querySelector(s).click(), sel);
    const idle = () => page.waitForFunction(() => !RFUI._state().busy, null, {timeout: 30000});
    const shot = process.env.SHOT, snap = async n => { if (shot) await page.screenshot({path: `${shot}-${n}.png`}); };
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForFunction(() => typeof RFUI === 'object' && typeof RFFX === 'object' && typeof ArenaUI === 'object' && typeof render === 'function');
    await st(() => { try { obClose(); } catch (e) {} closeAll(); S.settings.lab = true; S.attr = S.attr || {}; S.attr.cls = 'r'; S.arena = S.arena || {}; S.arena.seen = 1; setRoot('village'); render(); RogueUI.open(); });
    await st(() => { const p = document.querySelector('#arena .ar-popin [data-ar="unpop"]'); if (p) p.click(); });
    await page.click('#arena [data-ar="rf"]');
    await page.waitForSelector('#rf');
    assert.equal(await page.locator('#arena').count(), 0, 'l’Arène se ferme');
    await snap('hall');
    /* effet d'écran rétro : allumé au départ, au-dessus des fenêtres et des bandeaux, et il ne prend aucun toucher */
    const crt = () => st(() => { const e = document.querySelector('#rf'), c = getComputedStyle(e, '::before'); return [e.classList.contains('rf-crt'), /repeating-linear-gradient/.test(c.backgroundImage), S.rf.crt]; });
    assert.deepEqual(await crt(), [true, true, 1]);
    assert.deepEqual(await st(() => { const c = getComputedStyle(document.querySelector('#rf'), '::before'), z = s => +getComputedStyle(document.querySelector('#rf'), s).zIndex; return [c.pointerEvents, c.position, +c.zIndex > 9800, z('::after') < 10]; }), ['none', 'absolute', true, true]);
    /* Réglages de l'accueil : vitesse du calcul et interrupteur de l'effet ; le choix est gardé dans S.rf */
    await page.click('#rf [data-rf="opts"]'); assert.equal(await st(() => RFUI._state().pop.t), 'opts');
    assert.equal(await page.getAttribute('#rf .rf-sheet [data-rf="crt"]', 'aria-checked'), 'true');
    await page.click('#rf .rf-sheet [data-rf="spd"][data-v="2"]'); assert.deepEqual(await st(() => [S.rf.spd, document.querySelector('#rf .rf-sheet [data-rf="spd"].rf-on').dataset.v]), [2, '2']);
    await page.click('#rf .rf-sheet [data-rf="spd"][data-v="1"]'); assert.equal(await st(() => S.rf.spd), 1);
    await page.click('#rf .rf-sheet [data-rf="crt"]');
    assert.deepEqual(await crt(), [false, false, 0]); assert.equal(await page.getAttribute('#rf .rf-sheet [data-rf="crt"]', 'aria-checked'), 'false');
    assert.equal(await st(() => RFUI._state().pop.t), 'opts', 'la fenêtre reste ouverte');
    await snap('opts');
    await page.click('#rf .rf-sheet [data-rf="crt"]'); assert.deepEqual(await crt(), [true, true, 1]);
    await page.click('#rf .rf-sheet [data-rf="popx"]'); assert.equal(await st(() => RFUI._state().pop), null);
    /* hall : paquets de départ (verrouillés selon la progression et les séances), mises, fond WebGL */
    assert.deepEqual(await st(() => ({decks: document.querySelectorAll('#rf [data-rf="dk"]').length, locked: document.querySelectorAll('#rf .rf-dk.rf-lock').length, stakes: document.querySelectorAll('#rf [data-rf="stk"]:not([disabled])').length, gl: RFUI._state().gl})), {decks: 11, locked: 10, stakes: 1, gl: true});
    /* 6 séances cette semaine : Paquet de Givre ouvert, et +15 PV max (3 par séance, 5 au plus) */
    await st(() => { const d = new Date().toISOString().slice(0, 10); S.history = Array.from({length: 6}, (x, k) => ({id: 'h' + k, date: d, exercises: []})); RFUI._draw(); });
    await page.click('#rf [data-rf="dk"][data-d="givre"]'); assert.equal(await page.locator('#rf .rf-dk.rf-on[data-d="givre"]').count(), 1, 'Paquet de Givre ouvert par 5 séances');
    await page.click('#rf [data-rf="dk"][data-d="braise"]');
    await page.click('#rf [data-rf="new"]');
    /* première run : le duel expliqué en 4 lignes, une seule fois */
    assert.equal(await st(() => RFUI._state().pop.t), 'tut'); await page.click('#rf .rf-sheet [data-rf="popx"]'); assert.equal(await st(() => S.rf.tut), 1);
    assert.deepEqual(await st(() => { const r = RFUI._state().run; return [RFUI._state().screen, r.hp, r.hpMax, r.forme, document.querySelectorAll('#rf .rf-bl').length, !!document.querySelector('#rf [data-rf="skip"]')]; }), ['select', 115, 115, 15, 3, true]);
    await snap('select');
    /* sauter le petit ennemi contre son Tag */
    await st(() => { RFUI._state().run.tags = ['econ', 'jongle']; RFUI._draw(); });
    await page.click('#rf [data-rf="skip"]');
    assert.deepEqual(await st(() => [RFUI._state().run.kind, RFUI._state().run.gold]), [1, 8]);
    await page.click('#rf [data-rf="skip"]'); await st(() => { const r = RFUI._state().run; r.kind = 0; RFUI._draw(); });
    await page.click('#rf [data-rf="fight"]');
    await page.waitForFunction(() => document.querySelectorAll('#rf .rf-stage .rf-card:not(.rf-down)').length === 11);
    assert.deepEqual(await st(() => ({scr: RFUI._state().screen, slots: document.querySelectorAll('#rf #rf-runes .rf-slot').length, play: document.querySelector('#rf-bplay').disabled, hp: document.querySelector('#rf-fhpn').textContent, hero: document.querySelector('#rf-hpn').textContent, intent: !!document.querySelector('#rf-int b').textContent})),
      {scr: 'fight', slots: 5, play: true, hp: '300', hero: '115/115', intent: true});
    await page.waitForTimeout(700);
    /* « Ma run » : les mêmes réglages pendant une partie */
    await page.click('#rf [data-rf="info"]');
    assert.deepEqual(await st(() => [RFUI._state().pop.t, document.querySelectorAll('#rf .rf-sheet [data-rf="spd"]').length, document.querySelector('#rf .rf-sheet [data-rf="crt"]').getAttribute('aria-checked'), !!document.querySelector('#rf [data-rf="opts"]')]), ['info', 3, 'true', false]);
    await page.click('#rf .rf-sheet [data-rf="crt"]'); assert.deepEqual(await crt(), [false, false, 0]);
    await page.click('#rf .rf-sheet [data-rf="crt"]'); assert.deepEqual(await crt(), [true, true, 1]);
    await page.click('#rf .rf-sheet .rf-shf [data-rf="popx"]'); assert.equal(await st(() => RFUI._state().pop), null);
    /* le bouton Frapper est à gauche, Défausser à droite ; les cartes ne couvrent pas les boutons */
    assert.ok(await st(() => document.querySelector('#rf-bplay').getBoundingClientRect().left < document.querySelector('#rf-bdisc').getBoundingClientRect().left));
    assert.equal(await st(() => { const r = document.querySelector('#rf-bdisc').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('#rf-bdisc') ? 1 : 0; }), 1);
    /* glisser une carte : l'ordre change pendant qu'on la tient, et les voisines glissent vers leur nouvelle place */
    const first = await st(() => RFUI._state().run.fight.hand[0]), second = await st(() => RFUI._state().run.fight.hand[1]);
    const bx = await page.locator(`#rf .rf-stage [data-cid="${first}"]`).boundingBox(), x2 = (await page.locator(`#rf .rf-stage [data-cid="${second}"]`).boundingBox()).x;
    await page.mouse.move(bx.x + 10, bx.y + 24); await page.mouse.down(); await page.mouse.move(bx.x + 130, bx.y + 26, {steps: 8}); await page.waitForTimeout(350);
    assert.deepEqual(await st(() => { const f = RFUI._state().run.fight; return [f.sort, f.hand.indexOf(f.hand.find(x => document.querySelector(`#rf .rf-stage [data-cid="${x}"]`).classList.contains('rf-held'))) > 0]; }), ['m', true], 'rangée avant de lâcher');
    assert.ok((await page.locator(`#rf .rf-stage [data-cid="${second}"]`).boundingBox()).x < x2 - 10, 'la voisine a glissé vers la gauche');
    await snap('drag'); await page.mouse.up(); await page.waitForTimeout(450);
    assert.equal(await st(() => document.querySelectorAll('#rf .rf-held').length), 0);
    /* une paire, puis 3 cartes de Foudre : aperçu de la main, de la Résonance et de la Faiblesse (les ennemis des Catacombes sont d'Ombre) */
    const ids = await st(() => { const r = RFUI._state().run, f = r.fight, cs = f.hand.map(id => RF.cardOf(r, id)); cs[0].r = 9; cs[1].r = 9; cs[2].r = 4; cs[3].r = 2; cs[0].s = 'e'; cs[1].s = 'f'; cs[2].s = 'e'; cs[3].s = 'e'; RFUI._draw(); return f.hand.slice(0, 4); });
    for (const id of ids) await tap(id);
    assert.match(await page.textContent('#rf-hn'), /Paire/); assert.match(await page.textContent('#rf-tot'), /Surcharge \+1.*Faiblesse ×1,3/);
    await snap('sel');
    /* défausser une autre carte ne fait pas agir l'ennemi */
    for (const id of ids) await tap(id);
    const other = await st(() => RFUI._state().run.fight.hand[6]);
    await tap(other); await page.click('#rf [data-rf="disc"]');
    await page.waitForFunction(o => !RFUI._state().run.fight.hand.includes(o), other);
    assert.deepEqual(await st(() => [RFUI._state().run.fight.discards, RFUI._state().run.hp]), [4, 115], 'Rôdeur + Paquet de Braise : 5, moins 1');
    await page.waitForTimeout(700);
    /* la Parade : armée, l'attaque annoncée passe à « bloqué » ; on peut la reprendre */
    await st(() => { const f = RFUI._state().run.fight; f.foe.plan = ['atk']; f.foe.pi = 0; RFUI._draw(); });
    /* rien ne glisse sur les lignes du combat (12.224.0) : ni la barre de vie quand la Parade devient « Prête », ni la barre de l'ennemi quand sa vie perd un chiffre,
       ni le reste de l'écran quand l'intention change (« +30 % » restait sur deux lignes) ou quand l'armure et la brûlure s'ajoutent à la faiblesse */
    const boxes = () => st(() => ['#rf-hb', '#rf-par', '#rf-int', '#rf-foe', '#rf-foe .rf-bar', '#rf-score', '#rf-table', '#rf-bplay', '#rf-bdisc'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 10) / 10).join(' '); }).join(' | '));
    const still = await boxes();
    await page.click('#rf [data-rf="parade"]'); assert.deepEqual(await st(() => [RFUI._state().run.fight.parade, document.querySelector('#rf-int').classList.contains('rf-i-safe')]), [1, true]);
    assert.equal(await page.textContent('#rf-part'), 'Prête'); assert.equal(await boxes(), still, 'Parade prête : rien ne bouge');
    await page.click('#rf [data-rf="parade"]'); assert.equal(await st(() => RFUI._state().run.fight.parade), 0);
    {
      const keep = await st(() => { const f = RFUI._state().run.fight, o = {hp: f.foe.hp, armor: f.foe.armor, burn: f.foe.burn, hands: f.hands, discards: f.discards, intent: RF.intent}; return [o.hp, o.armor | 0, o.burn | 0, o.hands, o.discards]; });
      await st(() => { RF._i0 = RF.intent; });
      for (const [hp, ar, bn, it, v] of [[95, 0, 0, 'rage', 0], [7, 12, 6, 'flee', 123456], [1, 1234, 880, 'big', 2500000000], [keep[0], 0, 0, 'charge', 0]]) {
        await st(o => { const f = RFUI._state().run.fight; f.foe.hp = o.hp; f.foe.armor = o.ar; f.foe.burn = o.bn; f.hands = 1; f.discards = 1; RF.intent = () => ({t: o.it, v: o.v}); RFUI._draw(); }, {hp, ar, bn, it, v});
        assert.equal(await boxes(), still, `ennemi à ${hp} PV, intention ${it} ${v} : rien ne bouge`);
        assert.ok(await st(() => { const b = document.querySelector('#rf-int'), x = b.querySelector('b').getBoundingClientRect(), r = b.getBoundingClientRect(); return x.left >= r.left && x.right <= r.right; }), 'la valeur tient dans la case');
      }
      await st(o => { const f = RFUI._state().run.fight; f.foe.hp = o[0]; f.foe.armor = o[1]; f.foe.burn = o[2]; f.hands = o[3]; f.discards = o[4]; RF.intent = RF._i0; RFUI._draw(); }, keep);
      assert.equal(await boxes(), still);
    }
    /* une Frappe que l'ennemi encaisse : sa vie affichée ne baisse qu'à l'impact, puis il riposte */
    await st(() => { const r = RFUI._state().run; r.runes = ['fureur', 'duo', 'echo']; r.fight.foe.hp = r.fight.foe.max = 4000; RFUI._draw(); });
    await page.waitForTimeout(500);
    for (const id of ids) await tap(id);
    await snap('fight');
    await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => RFUI._state().view && document.querySelectorAll('#rf .rf-stage .rf-dim').length >= 0 && RFUI._state().run.fight.foe.hp < 4000);
    await page.waitForTimeout(900);
    assert.deepEqual(await st(() => [document.querySelector('#rf-fhpn').textContent.replace(/\s/g, ''), RFUI._state().run.fight.foe.hp < 4000, document.querySelector('#rf-hpn').textContent]), ['4000', true, '115/115'], 'la vie montrée attend l’impact');
    await snap('anim');
    await idle();
    assert.deepEqual(await st(() => { const r = RFUI._state().run, f = r.fight; return [document.querySelector('#rf-fhpn').textContent.replace(/\s/g, '') === String(f.foe.hp), r.hp, document.querySelector('#rf-hpn').textContent, f.discards, f.hand.length, RFUI._state().view]; }), [true, 111, '111/115', 5, 11, null], 'riposte : −4 PV ; Surcharge : +1 Défausse');
    /* un ennemi presque mort : victoire, butin ligne par ligne, puis on encaisse */
    await page.waitForTimeout(900);
    await st(() => { RFUI._state().run.fight.foe.hp = 30; RFUI._draw(); });
    const one = await st(() => RFUI._state().run.fight.hand[0]); await tap(one);
    await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => RFUI._state().screen === 'win', null, {timeout: 30000});
    /* 12.211.0 : la classe « flash » de l'appli rendait l'écran transparent aux touchers après un gros coup (on tombait dans la Forge du Village) */
    assert.deepEqual(await st(() => { const r = document.getElementById('rf'), c = getComputedStyle(r); return [c.pointerEvents, c.zIndex, r.querySelector('.rf-flashv').classList.contains('rf-go')]; }), ['auto', '9500', true]);
    await page.waitForFunction(() => !document.querySelector('#rf-cash').disabled, null, {timeout: 10000});
    assert.equal(await st(() => { const r = document.querySelector('#rf-cash').getBoundingClientRect(); return document.elementFromPoint(r.left + 5, r.top + 5).closest('#rf') ? 1 : 0; }), 1);
    const pay = await st(() => { const r = RFUI._state().run; return [+document.querySelector('#rf-gold').textContent, r.gold, document.querySelectorAll('#rf-tally .rf-tr.rf-in').length]; });
    assert.ok(pay[0] < pay[1] && pay[2] >= 2, 'l’Or du haut attend qu’on encaisse');
    await snap('win');
    /* 12.215.0 : la secousse s'efface (sinon chaque nouvel écran tremble) */
    await page.waitForTimeout(700); assert.equal(await st(() => document.querySelector('#rf .rf-world').classList.contains('rf-shake')), false);
    await press('#rf-cash');
    await page.waitForFunction(() => RFUI._state().screen === 'shop', null, {timeout: 10000});
    assert.deepEqual(await st(() => ({gold: +document.querySelector('#rf-gold').textContent === RFUI._state().run.gold, items: document.querySelectorAll('#rf [data-rf="sitem"]').length, packs: document.querySelectorAll('#rf [data-rf="spack"]').length, vo: document.querySelectorAll('#rf [data-rf="svo"]').length, rest: !!document.querySelector('#rf [data-rf="rest"]'), runes: document.querySelectorAll('#rf .rf-stage .rf-rune').length})),
      {gold: true, items: 2, packs: 2, vo: 1, rest: true, runes: 3});
    /* un Bon : on le lit, puis on l'achète pour toute la run */
    await st(() => { const r = RFUI._state().run; r.gold = 70; r.hp = 60; r.vOffer = ['frappe']; RFUI._draw(); });
    await page.click('#rf [data-rf="svo"]'); await page.click('#rf [data-rf="vbuy"]');
    assert.deepEqual(await st(() => [RFUI._state().run.vo.includes('frappe'), RFUI._state().run.gold]), [true, 60]);
    await snap('shop');
    /* le Feu de camp soigne */
    await page.click('#rf [data-rf="rest"]'); assert.deepEqual(await st(() => [RFUI._state().run.hp, document.querySelector('#rf-hpill').textContent]), [90, '90']);
    /* glisser pour acheter (12.224.0) : l'article tenu suit le doigt, le plateau des Runes devient la zone « Acheter » ; lâché dessus il est acheté, lâché ailleurs il revient ;
       sans assez d'Or la zone le dit ; à la souris pas besoin de tenir ; un toucher ou un clic ouvre toujours la fenêtre de l'article */
    {
      const keep = await st(() => { const r = RFUI._state().run, k = [r.gold, r.shop.items[0], r.shop.items[1]]; r.gold = 30; r.shop.items[0] = {t: 'rune', id: 'devin', p: 6}; r.shop.items[1] = {t: 'cons', id: 'p_verre', p: 3}; RFUI._draw(); return k; });
      assert.match(await page.textContent('#rf .rf-tip'), /glisse-le en haut/);
      const cdp = await page.context().newCDPSession(page), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts});
      const ctr = async sel => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const zone = () => st(() => { const z = document.querySelector('#rf .rf-dz'); return z ? [z.textContent.replace(/\s+/g, ' ').trim(), z.classList.contains('rf-no'), z.classList.contains('rf-over'), document.querySelectorAll('#rf .rf-ghostit').length] : null; });
      const hold = async (sel, x1, y1) => { const [x0, y0] = await ctr(sel); await T('touchStart', [{x: x0, y: y0}]); await page.waitForTimeout(320); const up = await zone(); for (let k = 1; k <= 8; k++) { await T('touchMove', [{x: x0 + (x1 - x0) * k / 8, y: y0 + (y1 - y0) * k / 8}]); await page.waitForTimeout(20); } await page.waitForTimeout(120); const over = await zone(); await T('touchEnd', []); await page.waitForTimeout(400); return [up, over]; };
      const [bx, by] = await ctr('#rf .rf-bar1');
      let z = await hold('#rf [data-rf="sitem"][data-k="0"]', 330, 600);
      assert.deepEqual(z[0], ['Acheter · 6', false, false, 1], 'tenu : la zone et l’article qui suit le doigt'); assert.equal(z[1][2], false);
      assert.deepEqual(await st(() => [RFUI._state().run.gold, RFUI._state().run.runes.includes('devin'), RFUI._state().pop, document.querySelectorAll('#rf .rf-lifted').length]), [30, false, null, 0], 'lâché ailleurs : rien');
      z = await hold('#rf [data-rf="sitem"][data-k="0"]', bx, by + 10);
      assert.deepEqual(z[1], ['Acheter · 6', false, true, 1]);
      assert.deepEqual(await st(() => [RFUI._state().run.gold, RFUI._state().run.runes.includes('devin'), S.rf.dg, document.querySelectorAll('#rf .rf-tip').length, document.querySelectorAll('#rf .rf-dz, #rf .rf-ghostit').length]), [24, true, 1, 0, 0], 'glissé sur le plateau : acheté');
      await st(() => { RFUI._state().run.gold = 1; RFUI._draw(); });
      z = await hold('#rf [data-rf="sitem"][data-k="1"]', bx, by + 10);
      assert.deepEqual([z[1][1], z[1][2], /Pas assez d’Or/.test(z[1][0])], [true, true, true]); assert.deepEqual(await st(() => [RFUI._state().run.gold, RFUI._state().run.cons.length]), [1, 0]);
      await st(() => { RFUI._state().run.gold = 30; RFUI._draw(); });
      const [mx, my] = await ctr('#rf [data-rf="sitem"][data-k="1"]'); await page.mouse.move(mx, my); await page.mouse.down(); await page.mouse.move(mx, my - 30, {steps: 3}); await page.mouse.move(bx, by, {steps: 6}); await page.mouse.up(); await page.waitForTimeout(400);
      assert.deepEqual(await st(() => [RFUI._state().run.gold, RFUI._state().run.cons.slice(), RFUI._state().pop]), [27, ['p_verre'], null], 'à la souris');
      await st(k => { const r = RFUI._state().run; r.gold = k[0]; r.shop.items[0] = k[1]; r.shop.items[1] = k[2]; r.cons = []; r.runes = r.runes.filter(x => x !== 'devin'); RFUI._draw(); }, keep);
      await page.waitForTimeout(300);
    }
    /* une Rune achetée rejoint sa place ; un Grimoire acheté puis utilisé monte la main */
    await st(() => { const r = RFUI._state().run; r.shop.items[0] = {t: 'rune', id: 'baron', p: 8}; r.shop.items[1] = {t: 'cons', id: 'g_paire', p: 3}; RFUI._draw(); });
    await page.click('#rf [data-rf="sitem"] >> nth=0'); await page.click('#rf [data-rf="buy"]');
    await page.waitForFunction(() => document.querySelectorAll('#rf .rf-stage .rf-rune').length === 4);
    await page.click('#rf [data-rf="sitem"] >> nth=1'); await page.click('#rf [data-rf="buy"]');
    await page.click('#rf [data-rf="cinfo"] >> nth=0'); await page.click('#rf [data-rf="cuse"]');
    assert.equal(await st(() => RFUI._state().run.hl.paire.lv), 2);
    /* glisser une Rune : elle passe par-dessus ses voisines, qui lui font place tout de suite */
    await page.waitForTimeout(600);
    const rb = await page.locator('#rf .rf-stage [data-rid="fureur"]').boundingBox();
    await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2); await page.mouse.down(); await page.mouse.move(rb.x + rb.width * 2.6, rb.y + rb.height / 2 + 4, {steps: 8}); await page.waitForTimeout(250);
    assert.deepEqual(await st(() => RFUI._state().run.runes.slice(0, 3)), ['duo', 'echo', 'fureur'], 'rangée avant de lâcher');
    await page.mouse.up(); await page.waitForTimeout(400);
    /* paquet de Parchemins : choisir le parchemin, choisir les cartes, les ranger en glissant, confirmer : la carte change sous nos yeux */
    await st(() => { const r = RFUI._state().run; r.shop.packs[0] = {k: 'pp', p: 4}; RFUI._draw(); });
    await page.click('#rf [data-rf="spack"] >> nth=0'); await page.click('#rf [data-rf="open"]');
    await st(() => { RFUI._state().run.pack.opts = ['p_mort', 'p_ermite', 'p_f']; RFUI._draw(); });
    await page.waitForFunction(() => document.querySelectorAll('#rf .rf-stage [data-zone="p"]').length === 8);
    assert.equal(await st(() => document.querySelector('#rf-pok').disabled), true);
    await page.click('#rf [data-rf="popt"] >> nth=0');
    const ph = await st(() => RFUI._state().run.pack.hand.slice());
    await tap(ph[0]); await tap(ph[4]);
    assert.deepEqual(await st(() => [document.querySelector('#rf-pok').disabled, [...document.querySelectorAll('#rf .rf-stage .rf-tagl')].map(x => x.textContent).sort().join()]), [false, 'change,modèle']);
    await page.waitForTimeout(500);
    const pb = await page.locator(`#rf .rf-stage [data-cid="${ph[4]}"]`).boundingBox();
    await page.mouse.move(pb.x + 12, pb.y + 40); await page.mouse.down(); await page.mouse.move(pb.x - 190, pb.y + 30, {steps: 8}); await page.waitForTimeout(250); await snap('pack'); await page.mouse.up(); await page.waitForTimeout(450);
    const want = await st(i => { const r = RFUI._state().run, P = r.pack, a = RF.cardOf(r, i[4]), b = RF.cardOf(r, i[0]); return [P.hand.indexOf(i[4]) < P.hand.indexOf(i[0]), b.r, b.s]; }, ph);
    assert.equal(want[0], true, 'la carte glissée est passée à gauche');
    await page.click('#rf [data-rf="pok"]');
    await page.waitForFunction(() => RFUI._state().screen === 'shop' && !RFUI._state().busy, null, {timeout: 10000});
    assert.deepEqual(await st(i => { const c = RF.cardOf(RFUI._state().run, i); return [c.r, c.s]; }, ph[4]), [want[1], want[2]], 'celle de gauche est devenue une copie de celle de droite');
    /* une Rune : détail en bas de l'écran, vente */
    await press('#rf .rf-stage [data-rid="echo"]');
    assert.equal(await st(() => getComputedStyle(document.querySelector('#rf .rf-pop')).position), 'fixed'); await page.click('#rf [data-rf="sell"]');
    assert.deepEqual(await st(() => [RFUI._state().run.runes.length, RFUI._state().pop]), [3, null]);
    /* quitter puis reprendre au même endroit */
    await page.click('#rf [data-rf="close"]'); assert.equal(await page.locator('#rf').count(), 0);
    await st(() => RFUI.open()); await page.click('#rf [data-rf="resume"]');
    assert.deepEqual(await st(() => [RFUI._state().screen, RFUI._state().run.hp]), ['shop', 90]);
    await page.click('#rf [data-rf="go"]'); assert.equal(await st(() => RFUI._state().screen), 'select');
    await page.click('#rf [data-rf="fight"]');
    await page.waitForFunction(() => document.querySelectorAll('#rf .rf-stage .rf-card:not(.rf-down)').length === 8);
    assert.equal(await st(() => [RFUI._state().screen, RFUI._state().run.kind, RFUI._state().run.fight.hands].join()), 'fight,1,5', 'Bon Glaive : 5 Frappes');
    /* la feuille du paquet : une rangée par élément, les mêmes cartes que dans la main */
    await page.click('#rf [data-rf="deck"]');
    assert.deepEqual(await st(() => [document.querySelectorAll('#rf .rf-deck .rf-card').length, document.querySelectorAll('#rf .rf-deck .rf-drow').length]), [52, 4]);
    /* un seul symbole d'élément par carte, dans le paquet comme dans la main : au milieu d'une carte à chiffre, à côté de la lettre d'une figure (12.219.0) */
    assert.deepEqual(await st(() => { const all = [...document.querySelectorAll('#rf .rf-deck .rf-card'), ...document.querySelectorAll('#rf .rf-stage .rf-card')], n = (c, s) => c.querySelectorAll(s + ' svg').length;
      return [all.every(c => n(c, '.rf-cr') + n(c, '.rf-cc') === 1), all.filter(c => c.querySelector('.rf-art')).every(c => n(c, '.rf-cr') === 1 && n(c, '.rf-cc') === 0), all.filter(c => c.querySelector('.rf-art')).length >= 8, document.querySelectorAll('#rf .rf-cr2').length]; }), [true, true, true, 0]);
    await snap('deck'); await page.click('#rf .rf-sheet [data-rf="popx"]');
    /* Le Voleur : la Rune de droite est bloquée ; sa tuile porte un cadenas et sa fenêtre dit pourquoi. Plus de flèches : les Runes se glissent */
    await st(() => { const r = RFUI._state().run; r.fight.mod = 'voleur'; RFUI._draw(); });
    const lastR = await st(() => RFUI._state().run.runes.slice(-1)[0]);
    assert.deepEqual(await st(id => [...document.querySelectorAll('#rf .rf-stage .rf-rune')].map(x => +x.classList.contains('rf-off') + (x.dataset.rid === id ? 10 : 0)).sort().join(), lastR), '0,0,11');
    await press(`#rf .rf-stage [data-rid="${lastR}"]`);
    assert.deepEqual(await st(() => [/Voleur/.test((document.querySelector('#rf .rf-sheet .rf-warn') || {}).textContent || ''), document.querySelectorAll('#rf .rf-sheet [data-rf="mv"]').length, document.querySelectorAll('#rf .rf-sheet [data-rf="sell"]').length]), [true, 0, 1]);
    await page.click('#rf .rf-sheet [data-rf="popx"]');
    await st(() => { const r = RFUI._state().run; r.fight.mod = null; RFUI._draw(); });
    assert.equal(await page.locator('#rf .rf-stage .rf-rune.rf-off').count(), 0);
    /* dernière Frappe, vie basse, ennemi intuable : le héros tombe, fin de la run */
    await st(() => { const r = RFUI._state().run; r.hp = 3; r.fight.hands = 1; r.fight.foe.hp = r.fight.foe.max = 1e9; RFUI._draw(); });
    assert.match(await page.textContent('#rf-int'), /dans le dos/);
    await tap(await st(() => RFUI._state().run.fight.hand[0])); await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => RFUI._state().screen === 'end', null, {timeout: 30000});
    await snap('end');
    assert.equal(await st(() => localStorage.getItem('runelift-rf')), null, 'la run finie n’est plus gardée');
    assert.ok(await st(() => S.rf.ante >= 1 && S.rf.runs >= 1 && S.rf.al.includes('baron')), 'records et album gardés dans S.rf');
    /* l'album défile et se lit sans perdre sa place */
    await page.click('#rf [data-rf="hall"]'); await page.click('#rf [data-rf="album"]');
    assert.ok(await page.locator('#rf .rf-alb .rf-rune').count() > 100);
    const alb = await st(() => { const b = document.querySelector('#rf .rf-shb'); b.scrollTop = 260; const c = getComputedStyle(b); return [b.scrollHeight > b.clientHeight + 200, b.scrollTop, c.touchAction, c.overflowY]; });
    assert.deepEqual(alb, [true, 260, 'pan-y', 'auto']);
    await press('#rf .rf-alb [data-rid="baron"]');
    assert.deepEqual(await st(() => [/Baron/.test(document.querySelector('#rf-adet').textContent), Math.abs(document.querySelector('#rf .rf-shb').scrollTop - 260) < 40]), [true, true]);
    await snap('album'); await page.click('#rf .rf-sheet [data-rf="popx"]');
    /* l'effet coupé reste coupé quand on rouvre le Puits */
    await page.click('#rf [data-rf="opts"]'); await page.click('#rf .rf-sheet [data-rf="crt"]'); await page.click('#rf .rf-sheet [data-rf="popx"]');
    await page.click('#rf [data-rf="close"]');
    assert.equal(await st(() => document.documentElement.classList.contains('dnj-on')), false);
    await st(() => RFUI.open()); await page.waitForSelector('#rf'); assert.deepEqual(await crt(), [false, false, 0]);
    assert.equal(await page.getAttribute('#rf [data-rf="opts"]', 'aria-label'), 'Réglages');
    await page.click('#rf [data-rf="close"]');
    assert.equal(await st(() => document.documentElement.classList.contains('dnj-on')), false);
    /* images des Parchemins, Grimoires, Bons, Tags, Paquets et du Feu de camp (12.228.0) : chacune se charge là où elle est montrée, à la place de l'icône */
    {
      const pics = sel => st(q0 => [...document.querySelectorAll('#rf ' + q0)].map(i => (i.complete && i.naturalWidth > 0 ? '' : 'pas chargée : ') + i.getAttribute('src').replace('assets/rf/', '').replace(/\.webp.*/, '')), sel);
      const loaded = () => page.waitForFunction(() => [...document.querySelectorAll('#rf img')].every(i => i.complete && i.naturalWidth > 0));
      await st(() => { RFUI.open(); const r = RF.newRun({seed: 77, cls: 'r', deck: 'braise', forme: 15}); r.runes = ['fureur']; r.cons = ['p_verre', 'g_paire']; r.tags = ['econ', 'bossr']; r.dbl = 1; r.vo = ['frappe']; r.qt = ['rare']; RFUI._set(r, 'select'); });
      await page.waitForSelector('#rf .rf-tagc img'); await loaded();
      assert.deepEqual(await pics('#rf-cons img'), ['cons/p_verre', 'cons/g_paire'], 'places de consommables');
      assert.deepEqual(await pics('.rf-tagc img'), ['tags/econ', 'tags/bossr'], 'Tag du combat et Tag du suivant');
      assert.deepEqual(await pics('.rf-tagd img, .rf-info img'), ['tags/econ', 'tags/double']);
      /* la place garde sa forme (30 px de large, la hauteur des Runes) et l'image la remplit ; la médaille d'un Tag est ronde et ne prend pas la taille du portrait du Boss */
      assert.deepEqual(await st(() => { const b = document.querySelector('#rf-cons .rf-con').getBoundingClientRect(), i = document.querySelector('#rf-cons img').getBoundingClientRect(), r = document.querySelector('#rf-runes').getBoundingClientRect(), m = document.querySelector('#rf .rf-tagc img');
        return [Math.round(b.width), Math.abs(b.height - r.height) < 1.5, i.width >= 25 && i.height >= b.height - 5, Math.round(m.getBoundingClientRect().width), getComputedStyle(m).borderRadius, getComputedStyle(m).filter]; }), [30, true, true, 32, '50%', 'none']);
      await press('#rf [data-rf="info"]'); await page.waitForSelector('#rf .rf-sheet .rf-pl img'); await loaded();
      assert.deepEqual(await pics('.rf-sheet .rf-pl img'), ['bons/frappe', 'tags/rare'], '« Ma run » : Bons et Tags en attente');
      await press('#rf .rf-sheet .rf-shf [data-rf="popx"]');
      await press('#rf-cons [data-k="1"]'); await page.waitForSelector('#rf .rf-sheet .rf-pk img'); assert.deepEqual(await pics('.rf-sheet .rf-pk img'), ['cons/g_paire']); await press('#rf .rf-sheet .rf-shf [data-rf="popx"]');
      /* sauter le combat : le message montre la médaille du Tag gagné */
      await press('#rf [data-rf="skip"]'); await page.waitForSelector('#rf .rf-note img'); assert.deepEqual(await pics('.rf-note img'), ['tags/econ']);
      /* boutique : Grimoire, Feu de camp, Bon et Paquets ont leur image, plus aucune icône de secours */
      await st(() => { const r = RFUI._state().run; RF.startFight(r); r.fight.over = 'win'; r.kind = 0; r.gold = 40; r.hp = 50; RF.next(r); r.shop.items = [{t: 'cons', id: 'g_brelan', p: 3}, {t: 'rune', id: 'devin', p: 6}]; r.shop.packs = [{k: 'pg', p: 4}, {k: 'pc', p: 4}]; r.vOffer = ['vitrine']; RFUI._set(r, 'shop'); });
      await page.waitForSelector('#rf .rf-scroll .rf-pk img'); await loaded();
      assert.deepEqual((await pics('.rf-scroll .rf-pk img')).sort(), ['bons/vitrine', 'cons/g_brelan', 'feu', 'packs/pc', 'packs/pg']);
      assert.equal(await st(() => document.querySelectorAll('#rf .rf-scroll .rf-pk svg').length), 0);
      await press('#rf .rf-scroll [data-rf="svo"]'); await page.waitForSelector('#rf .rf-sheet .rf-pk img'); assert.deepEqual(await pics('.rf-sheet .rf-pk img'), ['bons/vitrine']);
      await press('#rf .rf-sheet [data-rf="vbuy"]'); await page.waitForSelector('#rf .rf-note img'); assert.deepEqual(await pics('.rf-note img').then(L => L.slice(-1)), ['bons/vitrine'], 'Bon acheté : son image dans le message');
      /* un Paquet s'ouvre sur son image, qui éclate ; ses choix sortent l'un après l'autre et restent touchables */
      await press('#rf .rf-scroll [data-rf="spack"][data-k="0"]'); await page.waitForSelector('#rf .rf-sheet .rf-pk img'); assert.deepEqual(await pics('.rf-sheet .rf-pk img'), ['packs/pg']);
      await press('#rf .rf-sheet [data-rf="open"]');
      assert.deepEqual(await st(() => { const f = document.querySelector('#rf .rf-stage .rf-pkfx'), o = document.querySelector('#rf-opts'); return [!!f && /packs\/pg\.webp/.test(f.querySelector('img').getAttribute('src')), f ? getComputedStyle(f).pointerEvents : '', o.classList.contains('rf-deal'), o.children.length]; }), [true, 'none', true, 3]);
      await page.waitForFunction(() => !document.querySelector('#rf .rf-stage .rf-pkfx') && !document.querySelector('#rf-opts').classList.contains('rf-deal'), null, {timeout: 4000}); await loaded();
      const po = await pics('#rf-opts .rf-pk img'); assert.equal(po.length, 3); assert.ok(po.every(x => /^cons\/g_/.test(x)), po.join());
      assert.deepEqual(await st(() => [...document.querySelectorAll('#rf-opts .rf-it')].map(b => getComputedStyle(b).opacity + '|' + Math.round(b.querySelector('.rf-pk').getBoundingClientRect().width))), ['1|68', '1|68', '1|68']);
      await page.click('#rf [data-rf="popt"] >> nth=1'); assert.equal(await st(() => RFUI._state().run.pack.focus), 1);
      /* un Tag de Paquet l'ouvre tout de suite : le Paquet s'ouvre sur son image, le message du Tag est court et passe en dessous ; un long message ne grossit presque pas en arrivant */
      await st(() => { const r = RF.newRun({seed: 77, cls: 'r', deck: 'braise', forme: 15}); r.tags = ['runes', 'invest']; RFUI._set(r, 'select'); });
      await press('#rf [data-rf="skip"]');
      assert.deepEqual(await st(() => { const n = [...document.querySelectorAll('#rf .rf-note')].pop(), f = document.querySelector('#rf .rf-stage .rf-pkfx'); return [RFUI._state().screen, n.style.top, n.textContent, n.querySelector('img').dataset.pic, !!f && f.querySelector('img').dataset.pic, n.style.getPropertyValue('--ov')]; }), ['pack', '64%', 'Tag de Runes', 'tags/runes', 'packs/pr', '']);
      await page.waitForFunction(() => !document.querySelector('#rf .rf-stage .rf-pkfx')); await press('#rf [data-rf="pskip"]'); await page.waitForFunction(() => RFUI._state().screen === 'select');
      await st(() => { const r = RFUI._state().run; r.kind = 1; RFUI._draw(); }); await press('#rf [data-rf="skip"]');
      assert.deepEqual(await st(() => { const n = [...document.querySelectorAll('#rf .rf-note')].pop(); return [RFUI._state().screen, n.style.top, /^Tag d’investissement : /.test(n.textContent), n.style.getPropertyValue('--ov')]; }), ['select', '', true, '1.07']);
      /* une image qui n'arrive pas (réseau coupé avant qu'elle soit gardée) : son icône revient à sa place, les autres gardent leur image ; un Paquet sans image s'ouvre quand même.
         Dans une page neuve : ici ces images sont déjà en mémoire. */
      {
        const p2 = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block', hasTouch: true}); p2.setDefaultTimeout(8000);
        const e2 = []; p2.on('pageerror', e => e2.push(e.message));
        await p2.route(/^https:\/\//, route => route.abort()); await p2.route(/assets\/rf\/(packs\/pr|bons\/coeur)\.webp/, route => route.abort());
        await p2.goto(process.argv[2] || 'http://localhost:8770/');
        await p2.waitForFunction(() => typeof RFUI === 'object' && typeof RFFX === 'object' && typeof render === 'function');
        await p2.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.settings.onboarded = true; S.settings.game = true; S.settings.lang = 'fr'; S.settings.lab = true; S.attr = S.attr || {}; S.attr.cls = 'r'; S.rf = {tut: 1, dg: 1}; setRoot('village'); render(); RFUI.open();
          const r = RF.newRun({seed: 78, cls: 'r', deck: 'braise', forme: 15}); RF.startFight(r); r.fight.over = 'win'; r.kind = 0; r.gold = 40; RF.next(r); r.shop.items = [{t: 'cons', id: 'p_or', p: 3}]; r.shop.packs = [{k: 'pr', p: 4}, {k: 'pp', p: 4}]; r.vOffer = ['coeur']; RFUI._set(r, 'shop'); });
        await p2.waitForFunction(() => document.querySelectorAll('#rf .rf-scroll .rf-pk svg').length === 2 && [...document.querySelectorAll('#rf img')].every(i => i.complete && i.naturalWidth > 0));
        assert.deepEqual(await p2.evaluate(() => [...document.querySelectorAll('#rf .rf-scroll .rf-pk')].map(x => (x.querySelector('img') ? x.querySelector('img').dataset.pic : 'icône de ' + x.closest('[data-rf]').dataset.rf) + '|' + x.classList.contains('rf-pi')).sort()), ['cons/p_or|true', 'feu|true', 'icône de spack|false', 'icône de svo|false', 'packs/pp|true']);
        await p2.evaluate(() => document.querySelector('#rf .rf-scroll [data-rf="spack"][data-k="0"]').click()); await p2.waitForSelector('#rf .rf-sheet [data-rf="open"]'); await p2.evaluate(() => document.querySelector('#rf .rf-sheet [data-rf="open"]').click());
        await p2.waitForFunction(() => RFUI._state().screen === 'pack' && document.querySelectorAll('#rf-opts .rf-rune').length >= 2 && !document.querySelector('#rf .rf-stage .rf-pkfx'));
        assert.deepEqual(e2, []); await p2.close();
      }
      await st(() => { RFUI._state().run.over = 'lose'; RFUI.close(); });
    }
    /* mode paysage (12.226.0) : téléphone tenu de côté, le combat tient en deux colonnes (ennemi, calcul, vie et boutons à gauche ; Runes, table et main à droite)
       sans rien couper ni chevaucher ; redressé, les blocs reprennent leur ordre de haut en bas */
    {
      await page.setViewportSize({width: 844, height: 390});
      await st(() => { RFUI.open(); const r = RF.newRun({seed: 77, cls: 'r', deck: 'braise', forme: 15}); r.runes = ['fureur', 'couronne', 'savant']; RF.startFight(r); RFUI._set(r, 'fight'); });
      await page.waitForFunction(() => document.querySelectorAll('#rf .rf-stage .rf-card:not(.rf-down)').length >= 8); await page.waitForTimeout(800);
      const audit = () => st(() => { const W = innerWidth, H = innerHeight, bad = [], R = s => document.querySelector('#rf ' + s).getBoundingClientRect();
        ['.rf-top', '#rf-foe', '#rf-score', '#rf-hero', '#rf-bplay', '#rf-bdisc', '.rf-bar1', '#rf-hand', '#rf-pile'].forEach(s => { const r = R(s); if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1 || r.width < 4) bad.push(s); });
        [['.rf-top', '#rf-foe'], ['#rf-foe', '#rf-score'], ['#rf-score', '#rf-hero'], ['#rf-hero', '#rf-bplay'], ['#rf-bplay', '#rf-hand'], ['#rf-score', '#rf-hand'], ['.rf-bar1', '#rf-hand']].forEach(([a, b]) => { const x = R(a), y = R(b); if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) bad.push(a + ' sur ' + b); });
        document.querySelectorAll('#rf .rf-stage .rf-card').forEach(c => { const r = c.getBoundingClientRect(); if (r.left < -2 || r.right > W + 2 || r.bottom > H + 2) bad.push('carte ' + c.dataset.cid); });
        return [bad, getComputedStyle(document.querySelector('#rf .rf-colA')).display, R('.rf-colA').right <= R('.rf-colB').left + 1]; });
      assert.deepEqual(await audit(), [[], 'flex', true], 'paysage 844 × 390');
      await page.setViewportSize({width: 568, height: 320}); await page.waitForTimeout(800); assert.deepEqual(await audit(), [[], 'flex', true], 'paysage 568 × 320');
      await page.setViewportSize({width: 390, height: 844}); await page.waitForTimeout(800);
      assert.deepEqual(await st(() => [getComputedStyle(document.querySelector('#rf .rf-colA')).display, ['.rf-top', '.rf-bar1', '#rf-foe', '#rf-score', '.rf-mid', '#rf-hero', '#rf-hand', '.rf-btns'].map(s => Math.round(document.querySelector('#rf ' + s).getBoundingClientRect().top)).every((v, i, a) => !i || v > a[i - 1])]), ['contents', true], 'redressé : les blocs dans l’ordre habituel');
      await st(() => { RFUI._state().run.over = 'lose'; RFUI.close(); });
    }
    assert.deepEqual(errors, []); assert.deepEqual(missing, []);
    console.log('Puits des Runes OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e.message.slice(0, 700), e.stack.split('\n').find(l => /rf-browser/.test(l))); process.exit(1); });
