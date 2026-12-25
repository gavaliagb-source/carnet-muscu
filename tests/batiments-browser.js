const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* Effets des bâtiments : expédition et soutien (Refuge), bénédictions (Sanctuaire), trophée, Or et Clé (Maison), objectif et coffre de raid (Monument) */
async function main() {
  const browser = await chromium.launch();
  try {
    for (const [lang, width] of [['fr', 390], ['en', 320]]) {
      const p = await browser.newPage({viewport: {width, height: 844}, timezoneId: 'America/Toronto', serviceWorkers: 'block'}); p.setDefaultTimeout(9000);
      const errors = []; p.on('pageerror', e => errors.push(e.message)); await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(([v, lang]) => { const d = n => new Date(Date.now() - n * 864e5).toISOString(), w = (n, kg) => ({id: 'h' + n, date: d(n), duration: 40, exercises: [{name: 'Squat (Barre)', sets: [{w: String(kg), r: '5', done: true}, {w: String(kg), r: '5', done: true}, {w: String(kg), r: '5', done: true}]}]});
        localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang, goal: 1, seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test', sfx: false}, history: [w(0, 130), w(20, 120), w(30, 110), w(40, 100)]})); }, [APP_VERSION, lang]);
      await p.goto(process.argv[2] || 'http://localhost:8770/'); await p.waitForFunction(() => window.rlBoot && typeof Interiors === 'object'); await p.waitForTimeout(1200);
      await p.evaluate(() => { noelVu = 1; closeAll(); S.gold = 5000; S.mats = {...(S.mats || {}), herb: 300, ore: 0, wood: 0}; S.village = {house: 5, forge: 1, alchemy: 1, runes: 1, sanctuary: 5, refuge: 5, monument: 5}; S.comp = {rz: 1, own: {panda: {h: 0}, lutin: {h: 0}}, act: 'panda'}; S.familiars = {list: {panda: {xp: 2030, ev: 2}, lutin: {xp: 0, ev: 0}}}; save(); });
      const st = (id, k) => p.evaluate(([id, k]) => { closeAll(); setRoot('village'); render(); Village.open(id); Interiors.station(id, k); }, [id, k]);
      const wide = async n => assert.ok(await p.evaluate(() => { const s = document.querySelector('#vlst'); return s.scrollWidth <= s.clientWidth; }), n + ' déborde');
      const shot = async n => { if (process.env.SHOT && lang === 'fr') { await p.waitForTimeout(500); await p.screenshot({path: process.env.SHOT + '/' + n + '.png'}); } };
      /* Refuge : soutien (moitié de la Parade), échange quand on prend le soutien comme actif, 1er coup bloqué */
      await st('refuge', 'familiars'); assert.deepEqual(await p.evaluate(() => { const h = puitsHero(); return [famPvSup(), h.first]; }), [0, 1]);
      const ph0 = await p.evaluate(() => puitsHero().ph); await p.click('#vlst [data-act="enc-sup"][data-k="lutin"]'); assert.deepEqual(await p.evaluate(ph0 => [S.comp.sup, puitsHero().ph - ph0 === Math.round(famPv('lutin') / 2)], ph0), ['lutin', true]);
      await p.click('#vlst [data-act="vl-fam"][data-k="lutin"]'); assert.deepEqual(await p.evaluate(() => [S.comp.act, S.comp.sup]), ['lutin', 'panda']); await wide('Enclos');
      /* expédition */
      await p.click('#vlst [data-act="enc-tab"][data-k="trip"]'); await wide('Expédition'); await p.click('#vlst [data-act="enc-go"][data-k="wood"]'); assert.equal(await p.evaluate(() => S.expe.to), 'wood'); assert.equal(await p.locator('#vlst [data-act="enc-take"]').count(), 0);
      await p.evaluate(() => { S.expe.at -= 5 * 36e5; Village.refugeTab('trip'); }); await p.click('#vlst [data-act="enc-take"]'); assert.deepEqual(await p.evaluate(() => [S.mats.wood, S.mats.ore, encTripSt().why]), [12, 3, 'done']);
      /* Sanctuaire : deux à la fois, 48 h */
      await st('sanctuary', 'blessings'); await p.click('#vlst [data-act="vl-bless"][data-id="garde"]'); await p.click('#vlst [data-act="vl-bless"][data-id="fortune"]'); assert.deepEqual(await p.evaluate(() => RuneliftV2.blessAll(S).map(x => [x.id, Math.round((x.until - Date.now()) / 36e5)])), [['fortune', 48], ['garde', 48]]); assert.equal(await p.locator('#vlst .vlon').count(), 2); await wide('Sanctuaire'); await shot('sanctuaire');
      /* Maison : trophée, Or de départ une fois par jour, Clé de la semaine une fois */
      await st('house', 'gear'); await wide('Maison'); await p.click('#vlst [data-act="bf-tro"]'); assert.equal(await p.evaluate(() => puitsHero().pv), 1); await p.evaluate(() => document.querySelector('#vlst .bfl').scrollIntoView()); await shot('maison');
      assert.deepEqual(await p.evaluate(() => { const a = maisonOr(); maisonOrPris(); return [a, maisonOr()]; }), [5, 0]);
      assert.deepEqual(await p.evaluate(() => { const G = RogueUI._state(); delete G.kw; G.keys = 5; const full = maisonCle(); G.keys = 2; return [full, maisonCle(), G.keys, maisonCle(), G.keys]; }), [false, true, 3, false, 3]);
      /* Monument : objectif puis coffre, une fois par semaine */
      await p.evaluate(() => { const wk = wkKey(new Date()); S.guild = null; r11S().solo[wk] = {mx: 9999, hp: 5000, b: 0, p: {me: {n: 'Test', d: 400, a: 3, t: Date.now()}}, rl: {}}; }); await st('monument', 'altar'); await wide('Monument'); await p.evaluate(() => document.querySelector('#vlst .bfm').scrollIntoView()); await shot('monument');
      const n0 = await p.evaluate(() => [S.gold, S.mats.ore, (S.chests || []).length]); await p.click('#vlst [data-act="bf-goal"]'); await p.click('#vlst [data-act="bf-chest"]');
      assert.deepEqual(await p.evaluate(n => { monTake('g'); monTake('c'); return [S.gold - n[0], S.mats.ore - n[1], S.chests.length - n[2]]; }, n0), [100, 10, 1]); assert.equal(await p.locator('#vlst [data-act="bf-goal"], #vlst [data-act="bf-chest"]').count(), 0);
      /* niveau 1 : rien de tout ça, et une sauvegarde relue garde tout */
      assert.deepEqual(await p.evaluate(() => { save(); migrate(S); const k = [!!S.expe, S.comp.sup, !!S.trf, !!S.monw]; Object.keys(S.village).forEach(x => { S.village[x] = 1; }); const h = puitsHero(); return [...k, h.first, h.pv, famPvSup(), maisonCle()]; }), [true, 'panda', true, true, 0, 0, 0, false]);
      assert.deepEqual(errors, []); await p.close();
    }
    /* chaque poste a sa scène : images présentes, rien ne déborde (petit téléphone, Fold ouvert), onglets sans refermer, poste fermé */
    for (const [lang, width] of [['en', 320], ['fr', 720]]) {
      const p = await browser.newPage({viewport: {width, height: 844}, timezoneId: 'America/Toronto', serviceWorkers: 'block'}); p.setDefaultTimeout(9000);
      const errors = [], missing = []; p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400 && /(assets|hero|boss|fam)\//.test(r.url())) missing.push(r.url()); }); await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang, seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test', sfx: false}, history: []})), [APP_VERSION, lang]);
      await p.goto(process.argv[2] || 'http://localhost:8770/'); await p.waitForFunction(() => window.rlBoot && typeof Interiors === 'object' && Interiors.ART.forge); await p.waitForTimeout(1200);
      await p.evaluate(() => { noelVu = 1; closeAll(); S.gold = 9000; S.mats = {ore: 500, wood: 500, herb: 500, raidCore: 2, soulStone: 1, bossEss: 1}; S.village = {house: 5, forge: 5, alchemy: 5, runes: 5, sanctuary: 5, refuge: 5, monument: 5}; save(); });
      let n = 0;
      for (const id of ['house', 'forge', 'alchemy', 'runes', 'sanctuary', 'monument', 'barnabe']) for (const k of await p.evaluate(id => Interiors.posts(id).filter(x => !x.fn && x.k !== 'door').map(x => x.k), id)) {
        const r = await p.evaluate(([id, k]) => { closeAll(); setRoot('village'); render(); Village.open(id); Interiors.station(id, k); const s = document.querySelector('#vlst'); return [s.scrollWidth <= s.clientWidth, !!s.querySelector('.ensc.poste') || !!POSTE_NU[id + '.' + k], [...s.querySelectorAll('.potabs button')].every(b => b.scrollWidth <= b.clientWidth + 1)]; }, [id, k]); n++;
        assert.deepEqual(r, [true, true, true], `${id}.${k} à ${width} px`);
      }
      assert.ok(n >= 17, 'postes vus : ' + n);
      await p.evaluate(() => { closeAll(); Village.open('forge'); Interiors.station('forge', 'upgrade'); document.querySelector('#vlst').dataset.memo = '1'; }); await p.click('#vlst [data-act="po-tab"][data-k="craft"]');
      assert.deepEqual(await p.evaluate(() => { const s = document.querySelector('#vlst'); return [s.dataset.memo, s.querySelector('[data-vlin]').dataset.st, s.querySelector('.vlhd h2').textContent === T(...Interiors.posts('forge').find(x => x.k === 'craft').n)]; }), ['1', 'craft', true]);
      await p.evaluate(() => { S.village.forge = 1; Interiors.station('forge', 'upgrade'); }); await p.click('#vlst [data-act="po-tab"][data-k="recycle"]'); assert.equal(await p.locator('#vlst .inlock').count(), 1, 'poste fermé : la fiche qui explique');
      await p.waitForTimeout(300); assert.deepEqual(missing, []); assert.deepEqual(errors, []); await p.close();
    }
    console.log('Bâtiments : expédition, soutien, bénédictions, trophée, Or et Clé, objectif et coffre de raid : OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
