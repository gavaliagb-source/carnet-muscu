const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* Refuge en scènes (Enclos, Couvoir, Autel), niveau partagé, amitié propre à chacun, caresse au doigt */
async function main() {
  const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']});
  try {
    for (const [lang, width] of [['fr', 390], ['en', 320], ['fr', 720]]) {
      const page = await browser.newPage({viewport: {width, height: 844}, timezoneId: 'America/Toronto', serviceWorkers: 'block', reducedMotion: width === 320 ? 'reduce' : 'no-preference'});
      page.setDefaultTimeout(9000); const errors = []; page.on('pageerror', e => errors.push(e.message));
      const missing = []; page.on('response', r => { if (r.status() >= 400 && /(assets|fam)\//.test(r.url())) missing.push(r.url()); });
      await page.route(/^https:\/\//, r => r.abort());
      await page.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang, seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test', sfx: false}, history: []})), [APP_VERSION, lang]);
      await page.goto(process.argv[2] || 'http://localhost:8770/'); await page.waitForFunction(() => window.rlBoot && typeof Interiors === 'object'); await page.waitForTimeout(1500);
      await page.evaluate(() => { noelVu = 1; closeAll(); S.gold = 5000; S.mats = {...(S.mats || {}), herb: 300, raidCore: 2}; S.village = {...(S.village || {}), refuge: 1};
        S.comp = {rz: 1, own: {lutin: {h: 15, n: 'Gris', pd: 4}, panda: {h: 0}}, act: 'lutin'}; S.familiars = {list: {lutin: {xp: 100, ev: 0}, panda: {xp: 340, ev: 0}}}; save(); setRoot('village'); render(); Village.open('refuge'); Interiors.station('refuge', 'familiars'); });
      /* cœurs en attente donnés, 2 XP chacun, niveau partagé, XP en réserve */
      assert.deepEqual(await page.evaluate(() => { const f = RuneliftV2.famOf(S), g = RuneliftV2.famOf(S, 'panda'); return [S.comp.own.lutin.h, 'pd' in S.comp.own.lutin, f.xp, g.xp, f.lv, f.ready]; }), [19, false, 348, 348, 10, true]);
      /* 28 déc. 2026 : les six familiers arrivés avec la Garde du Refuge sont de vrais familiers (animation, sommeil, compétence, fiche, œuf au Couvoir) ; sans classe, aucun n'est « de ta classe » */
      assert.deepEqual(await page.evaluate(() => ['herisson', 'chauve', 'araignee', 'salamandre', 'corbeau', 'souris', 'dragon', 'serpent', 'hippocampe', 'chevre', 'phoque', 'grenouille', 'lapin', 'ourson', 'cygne', 'abeille', 'carpe', 'roux', 'paon', 'raton', 'cameleon', 'taupe', 'ecureuil', 'loutre', 'blaireau', 'boussole'].filter(k => !(COMP[k] && COMP[k].ok && !COMP[k].egg && COMP[k].pup.length === 3 && COMP[k].pup.every(p => p.eyes.length === 2 && p.head.length === 3) && COMP_SL[k].length === 3 && RuneliftV2.FAM_SKILL[k] && FamVoice.fiche(k) && compList().includes(k)))), []);
      assert.deepEqual(await page.evaluate(() => [compGold(COMP.lion), compGold(COMP.panda), compGold(COMP.herisson), compGold(COMP.souris)].map(x => x.trim())), lang === 'fr' ? ['dorée', 'doré', 'dorée', 'doré'] : Array(4).fill('(golden)'), '« doré » s’accorde avec le nom');
      /* les 10 images de chaque familier s'ouvrent et font 768 pixels */
      assert.deepEqual(await page.evaluate(async () => { const L = compList().flatMap(k => ['1', '2', '3', '1c', '2c', '3c', '1s', '2s', '3s', 'oeuf'].map(x => `fam/${COMP[k].p}-${x}.webp`)); return (await Promise.all(L.map(u => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth === 768 ? '' : u); i.onerror = () => r(u); i.src = u; })))).filter(Boolean); }), []);
      assert.equal(await page.evaluate(() => compList().length), 36); assert.equal(await page.evaluate(() => { const A = attrSt(), c = A.cls; A.cls = ''; try { return compSugg(); } finally { A.cls = c; } }), '', 'sans classe, aucun familier suggéré');
      const wide = () => page.evaluate(() => { const s = document.querySelector('#vlst'); return s.scrollWidth <= s.clientWidth; });
      assert.ok(await wide(), 'rien ne déborde');
      /* caresse au doigt : réveil, yeux fermés, cœurs, phrase ; 2 cœurs une fois par jour, sans XP */
      const rub = async () => { const b = await page.locator('#vlst [data-pet]').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height * .4); await page.mouse.down(); for (let i = 0; i < 24; i++) { await page.mouse.move(b.x + b.width * (.5 + .3 * Math.sin(i * .5)), b.y + b.height * .4); await page.waitForTimeout(45); }
        const r = await page.evaluate(() => { const z = document.querySelector('#vlst [data-pet]'); return [z.classList.contains('petting'), z.querySelectorAll('.enfh').length > 0]; }); await page.mouse.up(); return r; };
      assert.deepEqual(await rub(), [true, true]); await page.waitForFunction(() => { const q = document.querySelector('#vlst .enq'); return q && q.textContent.length > 1; }); /* le texte reste après la bulle : sur une machine lente, elle est déjà repartie quand le geste finit */
      assert.deepEqual(await page.evaluate(() => [S.comp.own.lutin.h, amiLv('lutin'), RuneliftV2.famOf(S).xp]), [21, 1, 348]);
      await rub(); assert.equal(await page.evaluate(() => S.comp.own.lutin.h), 21, 'une seule fois par jour');
      /* changer de familier ne fait rien perdre */
      await page.waitForTimeout(400); await page.click('#vlst [data-act="vl-fam"][data-k="panda"]'); assert.deepEqual(await page.evaluate(() => [compSt().act, RuneliftV2.famOf(S).xp, amiH('panda'), amiH('lutin')]), ['panda', 348, 0, 21]);
      /* simple toucher : caresse toute seule */
      await page.waitForTimeout(700); await page.locator('#vlst [data-pet]').click(); await page.waitForFunction(() => S.comp.own.panda.h === 2);
      /* couvoir : la boutique du jour montre quatre œufs, la même offre toute la journée ; acheter demande confirmation et l'œuf éclot au niveau commun */
      await page.evaluate(() => { S.fshop = {...bqDraw(dkey(new Date()), 0), e: ['rhino', 'lion', 'dragon', 'souris']}; S.gold = 5000; });
      await page.click('#vlst [data-act="enc-tab"][data-k="hatch"]'); assert.ok(await wide()); assert.equal(await page.locator('#vlst .eggs .entl').count(), 4);
      assert.deepEqual(await page.evaluate(() => { const D = d => JSON.stringify(bqDraw(d, 0)), a = bqDraw('2027-01-15', 0); return [D('2027-01-15') === D('2027-01-15'), D('2027-01-15') !== D('2027-01-16'), new Set(a.e).size, a.e.some(k => compSt().own[k] || COMP[k].egg)]; }), [true, true, 4, false], 'même jour, même offre ; jamais un familier déjà eu ni un secret');
      assert.ok(await page.evaluate(() => { const n = {c: 0, r: 0, e: 0, l: 0}; for (let i = 0; i < 300; i++) bqDraw('x' + i, 0).e.forEach(k => n[bqRar(k)]++); return n.c > n.r && n.r > n.e && n.e > n.l && n.l > 0; }), 'les communs sortent plus souvent que les légendaires');
      assert.equal(await page.evaluate(() => document.querySelectorAll('[data-g="bqad"]').length + (bqAdOk() ? 1 : 0)), 0, 'aucun bouton de pub sans module de pub');
      await page.click('#vlst [data-act="vl-egg"][data-k="rhino"]'); assert.equal(await page.evaluate(() => S.gold), 5000); await page.click('[data-askc="1"]'); await page.waitForSelector('#cpevo');
      assert.deepEqual(await page.evaluate(() => [S.gold, compSt().act, RuneliftV2.famOf(S).lv, S.fshop.b, bqEgg(0)]), [4200, 'rhino', 10, [0], ''], 'un œuf ne se vend qu’une fois');
      assert.deepEqual(await page.evaluate(() => { S.fshop.d = '2020-01-01'; return [bqSt().d === dkey(new Date()), bqSt().b.length]; }), [true, 0], 'nouvelle offre le lendemain');
      /* autel : toute la bande s'éveille */
      await page.evaluate(() => { closeAll(); Interiors.station('refuge', 'ritual'); }); assert.ok(await wide()); await page.click('#vlst [data-act="vl-evo"]'); await page.waitForSelector('#famevo');
      assert.deepEqual(await page.evaluate(() => ['lutin', 'panda', 'rhino'].map(k => [compOfSp(k).st, RuneliftV2.famOf(S, k).xp])), [[1, 348], [1, 348], [1, 348]]);
      /* la forme dorée vient de l'amitié, la force du niveau */
      assert.deepEqual(await page.evaluate(() => { closeAll(); Object.values(S.familiars.list).forEach(f => { f.xp = 2030; f.ev = 2; }); S.comp.own.lutin.h = 250; return ['lutin', 'panda'].map(k => [famForm(k), famForce(k)]); }), [[3, 3], [2, 3]]);
      await page.evaluate(() => compInfo()); assert.equal(await page.locator('#cpinfo .enun li').count(), 4); assert.ok(await page.evaluate(() => { const s = document.querySelector('#cpinfo .cpfscroll'); return s.scrollWidth <= s.clientWidth; }));
      /* niveau maximal : on choisit la forme (même bébé), la force reste */
      await page.click('#cpinfo [data-act="enc-form"][data-i="0"]'); assert.deepEqual(await page.evaluate(() => [famForm(compSt().act), famForce(compSt().act), compOf().img.endsWith('-1.webp'), document.querySelector('#cpinfo .cpfstages .current').dataset.lv]), [0, 3, true, '1']);
      assert.equal(await page.evaluate(() => { save(); migrate(S); return famForm(compSt().act); }), 0); await page.click('#cpinfo [data-act="enc-form"][data-i="2"]'); assert.deepEqual(await page.evaluate(() => [famForm(compSt().act), 'f' in compSt().own[compSt().act], famFormSet('panda', 3)]), [2, false, false]);
      assert.deepEqual(await page.evaluate(() => { compSt().own.panda.f = 0; const a = famForm('panda'); Object.values(S.familiars.list).forEach(f => { f.xp = 600; f.ev = 1; }); const b = famForm('panda'); Object.values(S.familiars.list).forEach(f => { f.xp = 2030; f.ev = 2; }); return [a, b]; }), [0, 1], 'le choix demande le niveau maximal');
      if (lang === 'en') for (const t of ['familiars', 'hatch', 'ritual']) { await page.evaluate(t => { closeAll(); Interiors.station('refuge', 'familiars'); Village.refugeTab(t); }, t); assert.doesNotMatch(await page.locator('#vlst').innerText(), /\b(Niveau|Enclos|Couvoir|Autel|Caresse|Œuf|bande|Jeune|Adulte)\b/); }
      assert.deepEqual(missing, []); assert.deepEqual(errors, []); await page.close();
    }
    console.log('Refuge : scènes, caresse au doigt, niveau partagé, amitié, œufs et éveil commun : OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
