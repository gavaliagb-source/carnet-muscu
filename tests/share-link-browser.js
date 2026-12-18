const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.223.0 : partage par petit lien. Le contenu va dans Firestore shares/<id> (ici remplacé par un faux stockage),
   le message = titre + lien ; le lien ouvre le partage au complet (consignes, vidéos, images, répétitions) sans compte. */
async function main() {
  const browser = await chromium.launch({headless: true});
  const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
  page.setDefaultTimeout(8000); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: v, obAsk: true, tour: {main: 1, wo: 1}, name: 'Gavalia', ugcOk: '2026-12-01'}})); }, APP_VERSION);
  await page.goto(process.argv[2] || 'http://localhost:8770/');
  await page.waitForFunction(() => typeof shareItem === 'function' && typeof render === 'function');
  await page.evaluate(() => {
    try { obClose(); } catch (e) {} closeAll();
    S.settings.ugcOk = '2026-12-16'; S.settings.name = 'Gavalia'; /* 12.171.0 : règles de la communauté déjà acceptées */
    window.__store = {}; window.__sent = []; window.__user = {uid: 'alice'};
    window.sharePut = async (id, doc) => { if (window.__store[id]) throw new Error('exists'); window.__store[id] = doc; };
    window.shareGet = async id => window.__store[id] || null;
    window.shareText = t => { window.__sent.push(t); };
    window.fbSignIn = async () => window.__user;
    window.shHostOk = async () => false;
  });
  const ST = {n: ['Séance B : Jambes', 'Session B: Legs'], items: [
    {n: ['Flexion de cheville', 'Ankle flex'], k: 'hold', sec: 60, sides: true, note: 'Pousse le genou au-dessus des orteils, talon collé.', yt: 'https://www.youtube.com/watch?v=vcq7GllDOJI', ts: 42, img: 'https://www.wac.net/x/knee-to-wall-test.png', en: 'Knee-to-Wall Ankle Stretch'},
    {n: ['Pont fessier', 'Glute bridge'], k: 'reps', reps: '12', hold: 3, sets: 2, sides: false, note: 'Serre les fessiers en haut.'},
    {n: ['Piège', 'Trap'], sec: 30, yt: 'javascript:alert(1)', img: 'https://media.giphy.com/media/x/giphy.gif'}]};
  const last = () => page.evaluate(() => window.__sent[window.__sent.length - 1]);

  /* 1. le message = titre + petit lien (lien de secours github.io tant que runelift.web.app ne répond pas) */
  await page.evaluate(st => shareItem('s', [JSON.parse(JSON.stringify(st))], 'Séance B : Jambes'), ST);
  await page.waitForFunction(() => window.__sent.length === 1);
  let msg = await last();
  assert.match(msg, /^Gavalia te partage ses étirements « Séance B : Jambes » sur Runelift :\nhttps:\/\/gavaliagb-source\.github\.io\/carnet-muscu\/#p=[A-Za-z0-9]{8}$/, msg);
  assert.ok(!/CARNET/.test(msg), 'plus de long code dans le message');
  const id = msg.match(/#p=([A-Za-z0-9]{8})/)[1];
  const doc = await page.evaluate(id => window.__store[id], id);
  assert.equal(doc.k, 's'); assert.equal(doc.by, 'alice'); assert.equal(doc.from, 'Gavalia'); assert.ok(doc.z.length > 20);

  /* 2. le même contenu partagé deux fois garde le même lien ; avec la page runelift.web.app en place, lien au nom de Runelift */
  await page.evaluate(st => { window.shHostOk = async () => true; return shareItem('s', [JSON.parse(JSON.stringify(st))], 'Séance B : Jambes'); }, ST);
  await page.waitForFunction(() => window.__sent.length === 2);
  msg = await last(); assert.ok(msg.endsWith('\nhttps://runelift.web.app/p/' + id), msg);
  assert.equal(await page.evaluate(() => Object.keys(window.__store).length), 1, 'une seule écriture');

  /* 3. l'ami touche le lien : tout arrive (consignes, vidéo et son moment, image, répétitions, séries) ; les adresses douteuses sont retirées */
  await page.evaluate(id => { S.stretches = []; location.hash = '#p=' + id; }, id);
  await page.waitForSelector('.modal [data-act="imp-ok"]');
  assert.match(await page.locator('.modal').last().innerText(), /Gavalia te partage/);
  await page.click('.modal [data-act="imp-ok"]');
  const got = await page.evaluate(() => S.stretches[S.stretches.length - 1]);
  const [a, b, c] = got.items;
  assert.equal(a.note, ST.items[0].note); assert.equal(a.yt, ST.items[0].yt); assert.equal(a.ts, 42); assert.equal(a.img, ST.items[0].img); assert.equal(a.en, ST.items[0].en); assert.equal(a.sides, true);
  assert.deepEqual([b.k, b.reps, b.hold, b.sets, b.note], ['reps', '12', 3, 2, ST.items[1].note]);
  assert.ok(!c.yt && !c.img, 'vidéo ou image douteuse retirée');
  assert.equal(await page.evaluate(() => location.hash), '', 'le lien est retiré de l’adresse');

  /* 4. muscu : la vidéo et l'image de chaque exercice partent avec la routine et arrivent chez l'ami (lien collé dans « Coller ») */
  await page.evaluate(() => {
    S.exYt = {}; S.exImgUrl = {}; exYtSet('Hip thrust maison', 'https://youtu.be/abcdefghijk'); S.exImgUrl[exerciseKey('Hip thrust maison')] = 'https://example.com/hip.png';
    const r = {id: 'r1', name: 'Fessiers', folder: 'Mes routines', exercises: [{name: 'Hip thrust maison', sets: 3, reps: '10', weight: '', note: ''}]};
    return shareItem('r', [cleanRoutine(r)], 'Fessiers');
  });
  await page.waitForFunction(() => window.__sent.length === 3);
  msg = await last(); assert.match(msg, /^Gavalia te partage sa routine « Fessiers » sur Runelift :\nhttps:\/\/runelift\.web\.app\/p\/[A-Za-z0-9]{8}$/);
  await page.evaluate(() => { S.exYt = {}; S.exImgUrl = {}; S.routines = S.routines.filter(r => r.name !== 'Fessiers'); openPasteCode('r'); });
  await page.fill('#pcode', 'Regarde ça : ' + msg.split('\n')[1] + ' bonne séance');
  await page.click('[data-act="pcode-ok"]');
  await page.waitForSelector('.modal [data-act="imp-ok"]'); await page.click('.modal [data-act="imp-ok"]');
  assert.equal(await page.evaluate(() => exYt('Hip thrust maison')), 'https://youtu.be/abcdefghijk');
  assert.equal(await page.evaluate(() => exercisePreference(S.exImgUrl, 'Hip thrust maison')), 'https://example.com/hip.png');
  assert.ok(await page.evaluate(() => S.routines.some(r => r.name === 'Fessiers' && !('yt' in r.exercises[0]) && !('img' in r.exercises[0]))), 'rien de collé dans la routine elle-même');

  /* 5. sans compte : on demande de se connecter, puis le partage se fait */
  await page.evaluate(st => { window.__user = null; return shareItem('s', [JSON.parse(JSON.stringify({...st, n: ['Autre', 'Other']}))], 'Autre'); }, ST);
  await page.waitForSelector('.modal [data-act="sh-login"]');
  assert.equal(await page.evaluate(() => window.__sent.length), 3, 'rien d’envoyé sans compte');
  await page.evaluate(() => { window.fbSignIn = async () => ({uid: 'alice'}); });
  await page.click('.modal [data-act="sh-login"]');
  await page.waitForFunction(() => window.__sent.length === 4);
  assert.match(await last(), /« Autre » sur Runelift/);

  /* 6. un ancien message avec la ligne CARNET: marche encore, et garde maintenant les consignes et la vidéo */
  const old = await page.evaluate(async st => 'Vieux message\nCARNET: ' + await packShare({v: 1, k: 's', from: 'Jo', items: [st]}), ST);
  await page.evaluate(() => { S.stretches = []; openPasteCode('s'); });
  await page.fill('#pcode', old); await page.click('[data-act="pcode-ok"]');
  await page.waitForSelector('.modal [data-act="imp-ok"]'); await page.click('.modal [data-act="imp-ok"]');
  assert.equal(await page.evaluate(() => S.stretches[0].items[0].note), ST.items[0].note);

  /* 7. lien effacé : message clair */
  await page.evaluate(() => { location.hash = '#p=Zzzzzzzz'; });
  await page.waitForFunction(() => [...toastQ, document.getElementById('toast').textContent].some(m => /introuvable/.test(m))); /* file des toasts : il peut attendre son tour */
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('Partage par petit lien : OK');
}
main().catch(e => { console.error(e); process.exit(1); });
