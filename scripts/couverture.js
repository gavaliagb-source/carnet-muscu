#!/usr/bin/env node
/* Quelles fonctions les tests font-ils vraiment tourner ? Sert à dire, dans chaque audit, ce qui n'est vérifié par rien.
   1. python3 -m http.server 8770   2. node scripts/couverture.js mesurer [filtre de tests]   3. node scripts/couverture.js bilan [domaine]   4. node scripts/couverture.js audits
   Résultats bruts dans .build/couverture/ (jamais dans le dépôt). Ce fichier se charge aussi lui-même dans chaque test (--require). */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, '.build', 'couverture');

if (process.env.RL_COUV && require.main !== module) {
  const {chromium} = require('playwright'), launch = chromium.launch.bind(chromium);
  chromium.launch = async o => {
    const br = await launch(o), live = new Set();
    const dump = async pg => { if (!live.has(pg)) return; live.delete(pg);
      try { const r = await pg.coverage.stopJSCoverage(), out = {};
        r.forEach(e => { const u = new URL(e.url), f = u.pathname.replace(/^\//, '') || 'index.html'; if (!/^(index\.html|[\w.-]+\.js)$/.test(f) || (f === 'index.html' && (e.source || '').length < 1e6)) return;
          const s = out[f] = out[f] || {}; e.functions.forEach(fn => { if (fn.functionName && fn.ranges[0].count > 0) s[fn.functionName] = 1; }); });
        fs.writeFileSync(path.join(DIR, `${path.basename(process.argv[1], '.js')}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.json`), JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Object.keys(v)])))); } catch (e) {} };
    const page = async pg => { try { await pg.coverage.startJSCoverage({resetOnNavigation: false}); live.add(pg); } catch (e) {} const c = pg.close.bind(pg); pg.close = async a => { await dump(pg); return c(a); }; return pg; };
    const nc = br.newContext.bind(br), np = br.newPage.bind(br), bc = br.close.bind(br);
    br.newContext = async a => { const x = await nc(a), n = x.newPage.bind(x), c = x.close.bind(x); x.newPage = async () => page(await n()); x.close = async b => { for (const p of [...live]) if (p.context() === x) await dump(p); return c(b); }; return x; };
    br.newPage = async a => page(await np(a)); br.close = async a => { for (const p of [...live]) await dump(p); return bc(a); };
    return br;
  };
} else if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'mesurer') {
    fs.mkdirSync(DIR, {recursive: true});
    const list = fs.readdirSync(path.join(ROOT, 'tests')).filter(f => /-browser\.js$|^(data-integrity|exercise-identity|en-scan)\.js$/.test(f) && (!arg || f.includes(arg)));
    if (!arg) fs.readdirSync(DIR).forEach(f => fs.unlinkSync(path.join(DIR, f)));
    list.forEach(f => { const t = Date.now(), r = cp.spawnSync('node', ['--require', __filename, path.join('tests', f), process.env.BASE || 'http://localhost:8770/'], {cwd: ROOT, env: {...process.env, RL_COUV: '1'}, encoding: 'utf8', timeout: 600000}); console.log(r.status === 0 ? 'ok   ' : 'ÉCHEC', f, Math.round((Date.now() - t) / 1000) + ' s'); });
  } else {
    const ran = new Map(); /* fonction → tests qui la font tourner */
    fs.readdirSync(DIR).forEach(f => { const o = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')), t = f.replace(/-\d+-\w+\.json$/, ''); Object.values(o).flat().forEach(n => { if (!ran.has(n)) ran.set(n, new Set()); ran.get(n).add(t); }); });
    const fnRe = /^ {0,2}(?:async\s+)?function\*?\s+([\w$]+)|^ {0,2}(?:const|let)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w$]+)\s*=>/, rows = {};
    const dom = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'domaines.json'), 'utf8')), list = require('./build.js').parts().filter(p => p.n.startsWith('js/')).map(p => ({n: 'src/' + p.n, d: p.n.split('/')[1], t: p.t}));
    Object.entries(dom).forEach(([d, o]) => o.racine.filter(f => f !== 'sw.js').forEach(f => list.push({n: f, d, t: fs.readFileSync(path.join(ROOT, f), 'utf8')})));
    list.forEach(p => { const d = p.d; p.t.split('\n').forEach(l => { const m = l.match(fnRe); if (!m) return; const n = m[1] || m[2], r = rows[d] = rows[d] || {}, q = r[p.n] = r[p.n] || {n: 0, no: [], t: {}}; q.n++; if (ran.has(n)) ran.get(n).forEach(t => q.t[t] = (q.t[t] || 0) + 1); else q.no.push(n); }); });
    if (cmd === 'audits') { /* met à jour le bloc « mesure » de chaque audit */
      const day = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Toronto'}).format(new Date());
      Object.entries(rows).forEach(([d, fsx]) => { const f = path.join(ROOT, '.claude', 'audits', d + '.md'), a = Object.entries(fsx), n = a.reduce((s, [, x]) => s + x.n, 0), no = a.reduce((s, [, x]) => s + x.no.length, 0), T = {}; a.forEach(([, x]) => Object.entries(x.t).forEach(([t, k]) => T[t] = (T[t] || 0) + k));
        const best = Object.entries(T).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([t]) => `\`tests/${t}.js\``).join(', '), holes = a.filter(([, x]) => x.no.length).map(([g, x]) => `- \`${g}\` : ${x.no.join(', ')}`).join('\n');
        const txt = `<!-- mesure -->\n## Ce que les tests vérifient (mesuré le ${day}, refaire avec \`node scripts/couverture.js\`)\n${n - no} fonctions sur ${n} tournent dans au moins un test d'écran (${Math.round(100 * (n - no) / n)} %). Tests à lancer d'abord : ${best || 'aucun'}.\n\n${holes ? 'Jamais lancées par un test d\'écran (à vérifier à la main si on y touche, ou écrire le test) :\n' + holes + '\n' : ''}<!-- /mesure -->`;
        fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/<!-- mesure -->[\s\S]*<!-- \/mesure -->/, () => txt)); });
      console.log('audits mis à jour');
    } else if (cmd === 'json') console.log(JSON.stringify(rows));
    else Object.entries(rows).filter(([d]) => !arg || d === arg).forEach(([d, fsx]) => { const a = Object.values(fsx), n = a.reduce((s, x) => s + x.n, 0), no = a.reduce((s, x) => s + x.no.length, 0); console.log(`${d} : ${n - no} fonctions sur ${n} tournent dans au moins un test (${Math.round(100 * (n - no) / n)} %)`);
      if (arg) Object.entries(fsx).forEach(([f, x]) => console.log(`  ${f} : ${x.n - x.no.length}/${x.n}` + (x.no.length ? `\n    jamais : ${x.no.join(', ')}` : ''))); });
  }
}
