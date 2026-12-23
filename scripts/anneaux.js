/* Refait les images fixes des anneaux (ring/<id>.webp), les vignettes des auras (aura/<id>.webp), des victoires (vic/<id>.webp) les emblèmes (emb/<id>.webp) et les médailles de boss (med/m<n>.webp, medailles-boss.js) avec les programmes de src/js/social/anneaux.js, auras.js, victoires.js et emblemes.js.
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
  const da = path.join(__dirname, '..', 'aura'), AU = {neon: .85, ice: .7, sakura: .5, flame: .32, aurora: .62, gold: .42, toxic: .8, thunder: .16, comet: .5, galaxy: .6, void: .55, dark: .6}; fs.mkdirSync(da, {recursive: true});
  for (const id of await p.evaluate(() => Object.keys(AU_FX))) {
    const u = await p.evaluate(([id, t]) => { const W = 280, H = 148, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; if (!auDraw(id, c, t, {x: 436, y: 148, h: 60, l: 6.4, r: 1.2})) throw Error(id); const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.scale(.5, .5); x.fillStyle = '#14251b'; x.beginPath(); x.roundRect(52, 88, 456, 120, 26); x.fill(); x.fillStyle = '#4ade80'; x.beginPath(); x.roundRect(396, 108, 80, 80, 20); x.fill(); x.strokeStyle = '#08130c'; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(420, 150); x.lineTo(432, 162); x.lineTo(454, 135); x.stroke(); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0); return o.toDataURL('image/webp', .86); }, [id, AU[id]]);
    fs.writeFileSync(path.join(da, id + '.webp'), Buffer.from(u.split(',')[1], 'base64')); console.log('aura', id, fs.statSync(path.join(da, id + '.webp')).size);
  }
  const dv = path.join(__dirname, '..', 'vic'), VI = {neon: 1.3, ice: 1.36, sakura: 1.5, flame: 1.1, aurora: 1.3, gold: 1.5, toxic: 1.5, thunder: .75, comet: 1.42, galaxy: 1.5, void: 1.2, dark: 1.2}; fs.mkdirSync(dv, {recursive: true});
  for (const id of await p.evaluate(() => Object.keys(VI_FX))) {
    const u = await p.evaluate(([id, t]) => { const W = 162, H = 276, c = document.createElement('canvas'); c.width = W * 3; c.height = H * 3; if (!viDraw(id, c, t)) throw Error(id); const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.fillStyle = '#0c0d10'; x.fillRect(0, 0, W, H); x.fillStyle = '#1d2026'; [[10, 24, 142, 40], [10, 74, 142, 70], [10, 154, 142, 50], [10, 214, 142, 50]].forEach(q => { x.beginPath(); x.roundRect(...q, 9); x.fill(); }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, W, H); return o.toDataURL('image/webp', .84); }, [id, VI[id]]);
    fs.writeFileSync(path.join(dv, id + '.webp'), Buffer.from(u.split(',')[1], 'base64')); console.log('victoire', id, fs.statSync(path.join(dv, id + '.webp')).size);
  }
  const de = path.join(__dirname, '..', 'emb'), EM = {thunder: 2.05, aurora: 4.4, neon: 2.2};
  for (const id of await p.evaluate(() => Object.keys(EM_FX))) {
    const u = await p.evaluate(([id, t]) => { const c = document.createElement('canvas'); c.width = c.height = 480; if (!emDraw(id, c, t)) throw Error(id); const o = document.createElement('canvas'); o.width = o.height = 160; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 160, 160); return o.toDataURL('image/webp', .88); }, [id, EM[id] || 4.3]);
    fs.writeFileSync(path.join(de, id + '.webp'), Buffer.from(u.split(',')[1], 'base64')); console.log('emblème', id, fs.statSync(path.join(de, id + '.webp')).size);
  }
  const dm = path.join(__dirname, '..', 'med'); fs.mkdirSync(dm, {recursive: true});
  for (let i = 0; i < 12; i++) {
    const u = await p.evaluate(async i => { const im = await bmImg(i), c = document.createElement('canvas'); c.width = c.height = 640; if (!bmDraw(i, bmRelief(im, i, '', ''), 'mx' + i, c, 0, .2, .1)) throw Error(i); const o = document.createElement('canvas'); o.width = o.height = 320; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 320, 320); return o.toDataURL('image/webp', .84); }, i);
    fs.writeFileSync(path.join(dm, 'm' + i + '.webp'), Buffer.from(u.split(',')[1], 'base64')); console.log('médaille', i, fs.statSync(path.join(dm, 'm' + i + '.webp')).size);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
