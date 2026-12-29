const assert = require('node:assert/strict');
const {chromium} = require('playwright');
/* Familiers en mouvement : les 60 images ont leur réglage, chaque pose garde l'image entière (rien ne disparaît, rien ne double, rien n'est coupé au bord), le repos boucle sans saut. */
async function main() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
    await page.goto(process.argv[2] || 'http://localhost:8770/'); await page.waitForFunction(() => typeof FamMove === 'object' && typeof COMP === 'object' && typeof Garde === 'object');
    const r = await page.evaluate(async () => { const N = 96, bad = [], cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', {willReadFrequently: true}), buf = g.createImageData(N, N);
      const miss = Garde.KEYS.filter(k => !(FamMove.RIG[COMP[k].p] || [])[2]);
      const read = () => { const d = g.getImageData(0, 0, N, N).data; let a = 0, e = 0; for (let i = 0; i < N * N; i++) { const v = d[i * 4 + 3], x = i % N, y = (i / N) | 0; a += v; if (v > 120 && (!x || !y || x === N - 1 || y === N - 1)) e++; } return {d, a, e}; };
      for (const n of Object.keys(FamMove.RIG)) for (let s = 1; s < 4; s++) { const im = new Image(); im.src = `fam/${n}-${s}.webp`; await im.decode(); const R = FamMove.RIG[n][s - 1], F = FamMove._fields(R, N), src = FamMove.pixels(im, N * 2), z = F.map(f => ({...f, c: () => 0}));
        FamMove.warp(z, {}, src, N, g, 0, 0, buf); const rest = read();
        for (const [f, k] of [[0, -1], [0.25, -1], [0.5, -1], [0.75, -1], [0, 0], [0, 0.33], [0, 0.6]]) { FamMove.warp(F, FamMove._pose(R, f, k, FamMove.dir(n, s)), src, N, g, 0, 0, buf); const q = read(), v = q.a / rest.a; if (v < 0.88 || v > 1.12) bad.push([n, s, f, k, 'surface', v.toFixed(2)]); if (q.e > rest.e + 2) bad.push([n, s, f, k, 'bord', q.e]); }
        const last = FamMove._pose(R, 31 / 32, -1), first = FamMove._pose(R, 1, -1), zero = FamMove._pose(R, 0, -1); if (Math.abs(first.hr - zero.hr) > 1e-9 || Math.abs(last.hr - zero.hr) > 0.02) bad.push([n, s, 'boucle']); }
      const cote = Garde.KEYS.filter(k => (FamMove.DIR[COMP[k].p] || []).length !== 3);
      /* un coup penche la tête du côté où l'image regarde */
      const R = {h: [0.5, 0.6, 0.5, 0.3, 0.2, 0.3]}; if (!(FamMove._pose(R, 0, 0, 1).hx > 0 && FamMove._pose(R, 0, 0, -1).hx < 0 && FamMove._pose(R, 0, 0, 1).hr > 0 && FamMove._pose(R, 0, 0, 0).hr === 0)) bad.push('sens du coup');
      return {miss: miss.concat(cote), bad}; });
    assert.deepEqual(r.miss, []); assert.deepEqual(r.bad, []); assert.deepEqual(errors, []);
    console.log('Familiers en mouvement : 60 images, aucune coupée ni dédoublée');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
