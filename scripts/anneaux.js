/* Refait les images fixes des anneaux (ring/<id>.webp) avec les programmes de src/js/social/anneaux.js.
   Usage : node scripts/build.js, serveur local, puis node scripts/anneaux.js http://localhost:8770/ (Playwright + Chromium) */
const fs = require('fs'), path = require('path'), {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), p = await b.newPage(); await p.route(/^https:/, r => r.abort());
  await p.goto(process.argv[2] || 'http://localhost:8770/'); await p.waitForFunction(() => typeof rgDraw === 'function'); const dir = path.join(__dirname, '..', 'ring'); fs.mkdirSync(dir, {recursive: true});
  const AT = {thunder: 6.2, sakura: 4.4, comet: 5.5, toxic: 5.4, dark: 6};
  for (const id of await p.evaluate(() => Object.keys(RG_FX))) {
    const u = await p.evaluate(([id, t]) => { const c = document.createElement('canvas'); c.width = c.height = 480; if (!rgDraw(id, c, t)) throw Error(id); const o = document.createElement('canvas'); o.width = o.height = 240; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 240, 240); return o.toDataURL('image/webp', .86); }, [id, AT[id] || 4]);
    fs.writeFileSync(path.join(dir, id + '.webp'), Buffer.from(u.split(',')[1], 'base64')); console.log(id, fs.statSync(path.join(dir, id + '.webp')).size);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
