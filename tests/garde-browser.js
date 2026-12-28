const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* La Garde du Refuge (mode test) : entrée par le mode test, accueil, arbre de Runes gardé sur le téléphone, partie (invoquer, fusionner au doigt
   en touchant et en glissant, renforcer, vitesse), fin de partie et record, duel contre un rival robot, anglais, rien qui dépasse à 360 px ni sur un écran large.
   Usage : node tests/garde-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const browser = await chromium.launch(), errors = [];
  const open = async (w, h, lang) => { const cx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, locale: 'fr-CA'}), page = await cx.newPage(); page.setDefaultTimeout(8000); page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
    await page.addInitScript(([v, lang]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lab: true, lang, seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Moi', sfx: false}, history: []})); }, [APP_VERSION, lang]);
    await page.goto(BASE); await page.waitForFunction(() => window.rlBoot && typeof GardeUI === 'object'); await page.evaluate(() => { authGate = () => {}; closeAll(); }); return {page, cx}; };
  const fits = page => page.evaluate(() => [...document.querySelectorAll('#garde *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.className).slice(0, 3));
  try {
    const {page, cx} = await open(360, 760, 'fr');
    /* Entrée : le bouton du mode test */
    await page.evaluate(() => labOpen()); await page.click('[data-act="lab-garde"]'); await page.waitForSelector('#garde .gd-fam');
    assert.equal(await page.locator('.gd-fam').count(), 20); assert.equal(await page.locator('.gd-fam.lock').count(), 4, 'les familiers secrets restent cachés à qui ne les a pas'); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.gd-fam [data-g="pick"]')].map(b => b.dataset.k).filter(k => COMP[k] && COMP[k].egg)), []); assert.equal(await page.evaluate(() => Garde.KEYS.length), 20); assert.deepEqual(await page.evaluate(() => Promise.all(['infusette', 'vitrelle', 'filandre', 'cirelle', 'plumencre', 'tictac'].flatMap(p => ['1', '2', '3', '1c', '2c', '3c', '1s', '2s', '3s', 'oeuf'].map(x => fetch('fam/' + p + '-' + x + '.webp').then(r => r.ok ? '' : p + '-' + x)))).then(a => a.filter(Boolean))), [], 'les 60 images des six nouveaux sont là'); assert.equal(await page.locator('.gd-fam.on').count(), 5); assert.deepEqual(await fits(page), []);
    assert.deepEqual(await page.evaluate(() => Object.values(GardeUI.RUNE).filter(r => !/<(path|circle|rect|line|poly)/.test(ic(r.i, 20))).map(r => r.i)), [], 'chaque Rune a son icône');
    /* Collection par rareté, familiers secrets en ombre, héros et groupes enregistrés */
    assert.equal(await page.locator('.gd-rh').count(), 4); assert.equal(await page.locator('.gd-fam.lock [data-g]').count(), 0, 'un secret non trouvé ne se choisit pas'); assert.equal(await page.locator('.gd-slot:not(.no)').count(), 5);
    assert.match(await page.locator('.gd-hs').textContent(), /Cri de ralliement/); await page.click('[data-g="deck"][data-i="1"]'); assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-garde')).di), 1); await page.click('[data-g="deck"][data-i="0"]');
    await page.click('[data-g="tree"][data-k="lion"]'); assert.match(await page.locator('.gd-chips .r').textContent(), /Épique/); assert.equal(await page.locator('.gd-one img').count(), 1, 'une seule image sur la fiche'); assert.equal(await page.locator('.gd-tree .gd-lv').count(), 3); assert.match(await page.locator('.gd-stats.one').textContent(), /Renforcer pendant la partie.*50\s%/); assert.match(await page.locator('.gd-role').first().textContent(), /\.$/, 'la règle finit par un point'); assert.deepEqual(await fits(page), []); await page.click('.gd-add'); assert.equal(await page.locator('.gd-pop').count(), 0); assert.equal(await page.locator('.gd-fam.on').count(), 4); await page.click('[data-g="pick"][data-k="lion"]'); assert.equal(await page.locator('.gd-fam.on').count(), 5);
    /* Chaque rareté tient sur une rangée de cinq, et un soutien dit ce que « Renforcer » lui apporte */
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.gd-grid')].map(g => new Set([...g.children].map(c => Math.round(c.getBoundingClientRect().top))).size)), [1, 1, 1, 1]);
    await page.click('[data-g="tree"][data-k="pegase"]'); assert.match(await page.locator('.gd-stats.one b').textContent(), /Voisins/); await page.click('.gd-px');
    /* Groupe : 5 familiers parmi 8 ; à 4 on ne part pas, un 6e est refusé, le choix reste */
    await page.click('[data-g="pick"][data-k="tortue"]'); assert.match(await page.locator('.gd-go').textContent(), /encore 1 familier/); await page.click('[data-g="play"]'); assert.equal(await page.evaluate(() => GardeUI._state().scr), 'home');
    await page.click('[data-g="pick"][data-k="rhino"]'); await page.click('[data-g="pick"][data-k="pegase"]'); assert.equal(await page.locator('.gd-fam.on').count(), 5); assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-garde')).deck), ['panda', 'renard', 'axolotl', 'lion', 'rhino']);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#garde svg')].length > 5), 'icônes dessinées');
    /* Arbre : une Rune sur deux au palier 1, les autres paliers fermés ; le choix reste après fermeture */
    await page.click('[data-g="tree"][data-k="lion"]'); assert.equal(await page.locator('.gd-tier:not(.lock) .gd-rn').count(), 2); assert.equal(await page.locator('.gd-tier.lock').count(), 2); assert.deepEqual(await fits(page), []);
    await page.click('[data-r="abysse"]'); assert.equal(await page.locator('.gd-rn.on').count(), 1); await page.click('[data-r="ressac"]'); assert.equal(await page.locator('.gd-rn.on b').textContent(), 'Ressac'); await page.click('.gd-px');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-garde')).ru.lion), 'ressac'); assert.match(await page.locator('[data-k="lion"] em').textContent(), /Ressac/);
    await page.evaluate(() => GardeUI.close()); await page.evaluate(() => GardeUI.open()); assert.match(await page.locator('[data-k="lion"] em').textContent(), /Ressac/);
    /* Partie */
    await page.click('[data-g="play"]'); await page.waitForFunction(() => GardeUI._state().geo); assert.equal(await page.evaluate(() => GardeUI._state().st.ru.lion), 'ressac'); assert.deepEqual(await fits(page), []);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.gd-up')].map(b => b.dataset.k)), ['panda', 'renard', 'axolotl', 'lion', 'rhino']);
    assert.equal(await page.evaluate(() => RogueMusic.mood), 'fight', 'la musique joue pendant la partie');
    /* Appui long : la fiche du familier s'ouvre, en lecture seule, et la partie attend */
    await page.evaluate(() => { const s = GardeUI._state().st; s.grid.fill(null); s.grid[7] = {k: 'lion', rk: 3, cd: 9, n: 0}; s.pause = 99; s.foes = []; s.left = []; });
    { const c = await page.evaluate(() => { const r = document.querySelector('#garde canvas').getBoundingClientRect(), g = GardeUI._state().geo; return {x: r.left + g.bx + 2.5 * g.cell, y: r.top + g.by + 1.5 * g.ch}; });
      await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.waitForSelector('.gd-pop'); await page.mouse.up();
      assert.match(await page.locator('.gd-chips').textContent(), /Rang 3/); assert.equal(await page.locator('.gd-pop [data-g="rune"]').count(), 0, 'pendant la partie, on ne change pas de Rune'); assert.equal(await page.locator('.gd-add').count(), 0);
      const t0 = await page.evaluate(() => GardeUI._state().st.t); await page.waitForTimeout(500); assert.equal(await page.evaluate(() => GardeUI._state().st.t), t0, 'la partie attend pendant la lecture');
      await page.click('.gd-px'); await page.waitForTimeout(300); assert.ok(await page.evaluate(() => GardeUI._state().st.t) > t0, 'puis elle reprend'); assert.equal(await page.evaluate(() => GardeUI._state().st.grid[7].k), 'lion'); }
    /* Gestes du 28 déc. : un toucher réveille, Rouillard glissé change de place, Mousselin se greffe */
    const xy = i => page.evaluate(i => { const c = document.querySelector('#garde canvas').getBoundingClientRect(), g = GardeUI._state().geo; return {x: c.left + g.bx + (i % 5 + 0.5) * g.cell, y: c.top + g.by + (Math.floor(i / 5) + 0.5) * g.ch}; }, i);
    const dragTo = async (a, b) => { const A = await xy(a), B = await xy(b); await page.mouse.move(A.x, A.y); await page.mouse.down(); await page.mouse.move((A.x + B.x) / 2, (A.y + B.y) / 2, {steps: 4}); await page.mouse.move(B.x, B.y, {steps: 4}); await page.mouse.up(); };
    await page.evaluate(() => { const s = GardeUI._state().st, U = (k, rk) => ({k, rk, cd: 9, n: 0}); s.grid.fill(null); s.grid[0] = U('rhino', 2); s.grid[1] = U('lion', 3); s.grid[2] = U('axolotl', 3); s.grid[5] = U('panda', 2); s.grid[5].sleep = 30; s.pause = 99; s.foes = []; s.left = []; });
    const P5 = await xy(5); await page.mouse.click(P5.x, P5.y); assert.ok(!(await page.evaluate(() => GardeUI._state().st.grid[5].sleep > 0)), 'un toucher réveille');
    await page.evaluate(() => { GardeUI._state().st.hc = 1; GardeUI._state().st.foes = []; }); await page.waitForSelector('.gd-hb.ok'); await page.click('.gd-hb', {force: true}); assert.ok(await page.evaluate(() => GardeUI._state().st.fury > 0 && GardeUI._state().st.hc < 0.2), 'le pouvoir du héros part');
    await dragTo(0, 9); assert.deepEqual(await page.evaluate(() => { const g = GardeUI._state().st.grid; return [g[0], g[9] && g[9].k]; }), [null, 'rhino'], 'Rouillard va sur une case vide');
    await page.evaluate(() => { GardeUI._state().st.grid[9].nap = 0; }); await dragTo(9, 5); assert.deepEqual(await page.evaluate(() => { const g = GardeUI._state().st.grid; return [g[9].k, g[5].k]; }), ['panda', 'rhino'], 'Rouillard change de place');
    await dragTo(9, 14); assert.equal(await page.evaluate(() => GardeUI._state().st.grid[9].k), 'panda', 'un autre familier ne se déplace pas seul');
    await dragTo(2, 1); assert.deepEqual(await page.evaluate(() => { const g = GardeUI._state().st.grid; return [g[2], g[1].k, g[1].rk]; }), [null, 'lion', 4], 'Mousselin fait monter son voisin d’un rang'); await page.evaluate(() => { const s = GardeUI._state().st; s.grid.fill(null); s.pause = 1.5; });
    /* Premiers pas : un conseil tant que le geste n'a pas été fait une fois ; l'appui long et la fusion de tout à l'heure sont déjà retenus */
    assert.deepEqual(await page.evaluate(() => { const t = JSON.parse(localStorage.getItem('runelift-garde')).tut || {}; return [t.i, t.m, t.s]; }), [1, 1, undefined]);
    await page.waitForFunction(() => GardeUI._state().tip === 's' && !!document.querySelector('.gd-inv.tip'), null, {timeout: 5000});
    assert.equal(await page.locator('.gd-inv b').textContent(), '10'); await page.click('[data-g="spawn"]'); await page.click('[data-g="spawn"]'); assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-garde')).tut.s), 1); await page.waitForFunction(() => GardeUI._state().tip !== 's' && !document.querySelector('.gd-inv.tip'));
    assert.deepEqual(await page.evaluate(() => { const s = GardeUI._state().st; return [s.grid.filter(Boolean).length, s.shards]; }), [2, 70]); await page.waitForFunction(() => document.querySelector('.gd-inv b').textContent === '30');
    const at = i => page.evaluate(i => { const s = GardeUI._state(), p = s.slotXY(i), r = document.querySelector('.gd-cv').getBoundingClientRect(); return [r.left + p.x, r.top + p.y]; }, i);
    const set = () => page.evaluate(() => { const s = GardeUI._state().st; s.grid.fill(null); [[0, 'panda', 1], [1, 'panda', 1], [7, 'lion', 2], [9, 'lion', 2], [12, 'renard', 1]].forEach(([i, k, rk]) => { s.grid[i] = {k, rk, cd: 9, n: 0}; }); s.pause = 99; });
    await set(); let a = await at(0), b = await at(1); await page.mouse.click(...a); await page.mouse.click(...b); /* toucher, puis toucher le pareil */
    assert.deepEqual(await page.evaluate(() => { const g = GardeUI._state().st.grid; return [g[0], g[1].rk]; }), [null, 2]);
    a = await at(7); b = await at(9); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, a[1] + 4, {steps: 3}); await page.mouse.move(...b, {steps: 3}); await page.mouse.up(); /* glisser */
    assert.deepEqual(await page.evaluate(() => { const g = GardeUI._state().st.grid; return [g[7], g[9].rk]; }), [null, 3]);
    a = await at(12); b = await at(9); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...b, {steps: 4}); await page.mouse.up(); assert.ok(await page.evaluate(() => !!GardeUI._state().st.grid[12]), 'pas pareils : rien ne bouge');
    await page.evaluate(() => { GardeUI._state().st.shards = 150; }); await page.click('[data-g="up"][data-k="panda"]'); assert.deepEqual(await page.evaluate(() => { const s = GardeUI._state().st; return [Garde.lvOf(s, 'panda'), s.shards]; }), [2, 50]);
    await page.waitForFunction(() => /2/.test(document.querySelector('[data-k="panda"].gd-up i').textContent) && document.querySelector('[data-k="panda"].gd-up b').textContent === '200');
    await page.click('[data-g="speed"]'); assert.equal(await page.evaluate(() => GardeUI._state().speed), 2);
    /* Une vraie minute de jeu accélérée : des monstres, des tirs, aucune erreur */
    await page.evaluate(() => { const s = GardeUI._state().st; s.pause = 0; s.shards = 900; for (let i = 0; i < 12; i++) Garde.spawn(s); }); await page.waitForFunction(() => GardeUI._state().st.kills > 5, null, {timeout: 20000});
    /* Fin : vagues tenues, record gardé, rejouer */
    await page.evaluate(() => { const s = GardeUI._state().st; s.wave = 8; s.lives = 0; s.foes = []; s.left = ['n']; s.spawnT = 0; s.grid.fill(null); }); await page.evaluate(() => { const s = GardeUI._state().st; s.lives = 1; Garde.step(s, 0.01); s.foes.forEach(f => { f.p = 0.999; }); });
    await page.waitForSelector('.gd-end'); assert.match(await page.locator('.gd-big').textContent(), /7/); assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-garde')).best), 7); assert.deepEqual(await fits(page), []);
    await page.click('.gd-end [data-g="play"]'); await page.waitForFunction(() => { const s = GardeUI._state(); return s.scr === 'play' && s.st.wave === 0 && !document.querySelector('.gd-end'); });
    await page.click('[data-g="quit"]'); assert.match(await page.locator('.gd-solo').textContent(), /Défendre seul.*7/); assert.equal(await page.locator('.gd-rec').count(), 0, 'pas encore de duel joué');
    /* Duel contre un rival robot : deux plateaux, le rival joue, les monstres battus passent chez l'autre, victoire puis défaite, niveau du rival gardé */
    assert.match(await page.locator('.gd-modes [data-g="duel"]').textContent(), /Affronter un rival.*Apprenti gardien, niveau 2/); await page.click('[data-g="duel"]'); await page.waitForFunction(() => GardeUI._state().geoB);
    assert.equal(await page.locator('.gd-rv b').textContent(), 'Apprenti gardien'); await page.waitForFunction(() => document.querySelectorAll('.gd-hearts.rv i.on').length === 3 && document.querySelectorAll('.gd-hearts.me i.on').length === 3); assert.deepEqual(await fits(page), []);
    assert.ok(await page.evaluate(() => { const s = GardeUI._state(), a = s.geo, b = s.geoB, r = document.querySelector('.gd-cv').getBoundingClientRect(); return b.lx - b.pw / 2 >= 0 && b.rx + b.pw / 2 <= r.width && b.by - b.pw * 1.6 >= 0 && b.yb + b.pw / 2 <= a.y0 - a.pw && a.cell >= 40 && b.cell >= 18; }), 'les deux plateaux tiennent dans l’écran sans se toucher');
    assert.deepEqual(await page.evaluate(() => { const r = GardeUI._state().rival; return [r.deck.length, new Set(r.deck).size, r.deck.filter(k => COMP[k] && COMP[k].egg).length, Garde.HEROES.includes(r.hero) && !!r.hero]; }), [5, 5, 0, true], 'le groupe du rival : 5 familiers, aucun secret');
    await page.click('[data-g="speed"]'); await page.waitForFunction(() => GardeUI._state().duel.b.grid.some(Boolean), null, {timeout: 15000});
    /* le conseil de fusion montre les deux jumeaux, puis s'efface dès qu'on les a fusionnés */
    await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('runelift-garde')); o.tut = {s: 1}; localStorage.setItem('runelift-garde', JSON.stringify(o)); const s = GardeUI._state().st, U = (k, rk) => ({k, rk, cd: 9, n: 0}); s.grid.fill(null); s.grid[3] = U('panda', 1); s.grid[11] = U('panda', 1); });
    await page.waitForFunction(() => GardeUI._state().tip === 'm', null, {timeout: 5000}); { const a = await at(3), b = await at(11); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...b, {steps: 5}); await page.mouse.up(); }
    assert.deepEqual(await page.evaluate(() => { const g = GardeUI._state().st.grid, t = JSON.parse(localStorage.getItem('runelift-garde')).tut; return [g[3], g[11] && g[11].rk, t.m]; }), [null, 2, 1]); await page.waitForFunction(() => GardeUI._state().tip !== 'm');
    await page.evaluate(() => { const d = GardeUI._state().duel; d.a.shards = 900; for (let i = 0; i < 12; i++) Garde.spawn(d.a); }); await page.waitForFunction(() => GardeUI._state().duel.sent.a > 0, null, {timeout: 25000});
    assert.ok(await page.evaluate(() => { const d = GardeUI._state().duel; return d.a.wave === d.b.wave && d.a.wave >= 1; }), 'les deux camps ont la même vague');
    await page.evaluate(() => { GardeUI._state().duel.b.over = true; }); await page.waitForSelector('.gd-end.win'); assert.match(await page.locator('.gd-end h3').textContent(), /Victoire/); assert.match(await page.locator('.gd-next').textContent(), /plus fort.*Garde du pré, niveau 3/); assert.equal(await page.locator('.gd-vsl').count(), 3);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-garde')).duel), {lv: 2, w: 1, l: 0}); assert.deepEqual(await fits(page), []);
    await page.click('.gd-end [data-g="duel"]'); await page.waitForFunction(() => { const s = GardeUI._state(); return s.scr === 'play' && s.duel && !s.duel.over && s.rival.lv === 2 && !document.querySelector('.gd-end'); }); assert.equal(await page.locator('.gd-rv b').textContent(), 'Garde du pré');
    await page.evaluate(() => { GardeUI._state().duel.a.over = true; }); await page.waitForSelector('.gd-end'); assert.match(await page.locator('.gd-end h3').textContent(), /Défaite/); assert.equal(await page.locator('.gd-end.win').count(), 0); assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-garde')).duel), {lv: 1, w: 1, l: 1});
    await page.click('.gd-end [data-g="home"]'); assert.match(await page.locator('.gd-rec').textContent(), /1 victoire, 1 défaite/); assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-garde')).best), 7, 'le record en solo ne bouge pas');
    await page.click('[data-g="close"]'); assert.equal(await page.locator('#garde').count(), 0); await cx.close();
    /* Anglais et écran large (Fold ouvert) */
    const en = await open(820, 720, 'en'); await en.page.evaluate(() => GardeUI.open()); assert.match(await en.page.locator('.gd-top b').textContent(), /Guarding the Refuge/); assert.match(await en.page.locator('.gd-go').textContent(), /Face a rival.*Apprentice warden, level 2/); assert.match(await en.page.locator('.gd-solo').textContent(), /Defend alone/);
    await en.page.click('[data-g="duel"]'); await en.page.waitForFunction(() => GardeUI._state().geoB); assert.deepEqual(await fits(en.page), []); assert.ok(await en.page.evaluate(() => { const s = GardeUI._state(), a = s.geo, b = s.geoB; return b.yb + b.pw / 2 <= a.y0 - a.pw && a.cell >= 40; }), 'duel sur écran large'); await en.page.click('[data-g="quit"]');
    await en.page.click('[data-g="play"]'); await en.page.waitForFunction(() => GardeUI._state().geo); assert.deepEqual(await fits(en.page), []);
    assert.ok(await en.page.evaluate(() => { const g = GardeUI._state().geo, r = document.querySelector('.gd-cv').getBoundingClientRect(); return g.bx - g.pw > 0 && g.by > 60 && g.by + g.bh + g.pw < r.height + 1 && g.cell >= 40; }), 'le plateau tient dans l’écran');
    assert.match(await en.page.locator('.gd-inv span').textContent(), /Summon/);
    assert.deepEqual(errors, []); console.log('Garde du Refuge : OK');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
