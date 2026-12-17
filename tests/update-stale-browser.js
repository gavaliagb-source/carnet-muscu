/* 12.178.0 : GitHub Pages sert les vieux fichiers jusqu'à 10 minutes après un déploiement. Le bouton « Mettre à jour » doit quand même installer la nouvelle version
   (tous les fichiers pris à la source, gardés ensemble, servis par sw.js pendant 15 minutes), et dire la vérité si elle n'est pas prête.
   Serveur à part (port libre) : une adresse sans « ? » = copie du serveur intermédiaire (vieille), avec « ? » = source. Usage : node tests/update-stale-browser.js */
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const {APP_VERSION: NEW} = require('../runelift-config'), ROOT = path.join(__dirname, '..'), OLD = '12.100.0';
const st = {origin: OLD, edge: OLD, broken: false}, MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.css': 'text/css'};
const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const v = u.search ? st.origin : st.edge; let b = fs.readFileSync(f);
  if (/^\/(index\.html|runelift-config\.js|version\.json)$/.test(p)) { b = String(b); if (p === '/index.html') b = b.replace(/(name="rl-page" content=")[^"]+/, '$1' + v); else b = b.split(NEW).join(v); }
  if (st.broken && u.search && p === '/food.js') { r.writeHead(503); return r.end(); }
  r.writeHead(200, {'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'max-age=600'}); r.end(b); });
(async () => {
  await new Promise(ok => srv.listen(0, ok)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA'}), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await ctx.route(/^https:\/\//, r => r.abort());
    await p.addInitScript(() => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, lang: 'fr', obAsk: true, hlthOk: 1, name: 'T'}})); });
    const ready = () => p.waitForFunction(() => typeof checkUpdate === 'function' && document.documentElement.style.visibility !== 'hidden'), ver = () => p.evaluate(() => [APP_VERSION, document.querySelector('meta[name="rl-page"]').content]);
    await p.goto(url); await ready(); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => !!navigator.serviceWorker.controller); await p.waitForTimeout(1500);
    assert.deepEqual(await ver(), [OLD, OLD]);
    /* Déploiement : la source est à jour, le serveur intermédiaire non. L'appli est déjà ouverte. */
    st.origin = NEW; await p.evaluate(() => { UPD.t0 = 0; return checkUpdate(); }); await p.waitForSelector('#updbar');
    /* Un fichier manque : rien ne change, le bandeau reste, un message le dit */
    st.broken = true; await p.click('#updbar [data-act="upd-go"]'); await p.waitForFunction(() => /pas encore prête/.test(document.body.innerText) && document.querySelector('#updbar [data-act="upd-go"]:not([disabled])')); assert.deepEqual(await ver(), [OLD, OLD]); assert.equal(await p.locator('#updbar [data-act="upd-go"]:not([disabled])').count(), 1);
    st.broken = false; await Promise.all([p.waitForEvent('framenavigated'), p.click('#updbar [data-act="upd-go"]')]); await ready();
    assert.deepEqual(await ver(), [NEW, NEW], 'nouvelle version installée du premier coup');
    await p.evaluate(() => { UPD.t0 = 0; return checkUpdate(); }); assert.equal(await p.$('#updbar'), null, 'le bandeau ne revient pas');
    /* Rouvrir l'appli pendant ces 10 minutes : toujours la nouvelle, aussi hors ligne */
    await p.reload(); await ready(); await p.waitForTimeout(1500); assert.deepEqual(await ver(), [NEW, NEW]);
    await p.reload(); await ready(); assert.deepEqual(await ver(), [NEW, NEW]);
    await ctx.setOffline(true); await p.reload(); await ready(); assert.deepEqual(await ver(), [NEW, NEW]); await ctx.setOffline(false);
    assert.deepEqual(errs, []); console.log('Mise à jour malgré de vieux fichiers : OK');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
