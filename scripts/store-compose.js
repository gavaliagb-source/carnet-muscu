/* Fiche Play Store (12.171.0) : captures avec titre (1080 × 1920) et image de présentation (1024 × 500), fr et en.
   Usage : node scripts/store-compose.js <dossier des captures brutes de store-shots.js> <dossier de sortie> */
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const IN = process.argv[2] || '/tmp/shots', OUT = process.argv[3] || '/tmp/store'; fs.mkdirSync(OUT, {recursive: true});
const R = path.join(__dirname, '..');
const b64 = (f, t) => `data:${t};base64,${fs.readFileSync(f).toString('base64')}`;
const FONT = b64(path.join(R, 'assets/onboard/cinzel-700.woff2'), 'font/woff2');
const SHOTS = [
  ['seance', 'Note tes séances en quelques touches', 'Charge précédente, repos et records', 'Log your workouts in a few taps', 'Last weights, rest timer and records'],
  ['coach', 'Un coach IA qui connaît ton entraînement', 'Il adapte ta séance quand quelque chose fait mal', 'An AI coach that knows your training', 'It adapts your workout when something hurts'],
  ['journal', 'Calories et macros sans effort', 'Scan du code-barres, photo du repas, menus des restos', 'Calories and macros made easy', 'Barcode scan, meal photo, restaurant menus'],
  ['muscles', 'Vois ce que tu as travaillé', 'Carte des muscles, récupération et rangs', 'See what you trained', 'Muscle map, recovery and ranks'],
  ['jour', 'Muscu, cardio, étirements et méditation', 'Tout ton plan de la semaine au même endroit', 'Lifting, cardio, stretching and meditation', 'Your whole week in one place'],
  ['profil', 'Suis tes progrès', 'Poids, séries de semaines, bilans', 'Track your progress', 'Weight, weekly streaks, reports'],
  ['village', 'Chaque séance fait grandir ton village', 'Mode Aventure : héros, donjon, guilde (facultatif)', 'Every workout grows your village', 'Adventure mode: hero, dungeon, guild (optional)']];
const css = `@font-face{font-family:Cinzel;src:url(${FONT})}*{box-sizing:border-box;margin:0}body{font-family:Inter,'Inter Display',Poppins,sans-serif;color:#fff}`;
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  for (const lang of ['fr', 'en']) {
    for (const [i, [k, tf, sf, te, se]] of SHOTS.entries()) {
      const f = path.join(IN, `raw-${lang}-${k}.png`); if (!fs.existsSync(f)) { console.log('manque', f); continue; }
      const [t, s] = lang === 'fr' ? [tf, sf] : [te, se];
      await page.setViewportSize({width: 1080, height: 1920});
      await page.setContent(`<style>${css}
        body{width:1080px;height:1920px;overflow:hidden;background:radial-gradient(900px 700px at 50% 0%,#2a3a10 0%,#0d0f12 62%),#0d0f12;display:flex;flex-direction:column;align-items:center}
        h1{font-size:76px;line-height:1.08;font-weight:800;text-align:center;letter-spacing:-1px;margin:118px 70px 0;text-wrap:balance}
        p{font-size:40px;line-height:1.25;color:#cbd5c0;text-align:center;margin:26px 90px 0;text-wrap:balance}
        .ph{margin-top:70px;width:780px;height:1386px;border-radius:64px;overflow:hidden;border:10px solid #23262b;box-shadow:0 40px 120px #000c,0 0 0 2px #3a3f46;background:#000}
        .ph img{width:100%;display:block}.ac{color:#c8f135}</style>
        <h1>${t.replace(/(\S+)$/, '<span class="ac">$1</span>')}</h1><p>${s}</p><div class="ph"><img src="${b64(f, 'image/png')}"></div>`);
      await page.waitForTimeout(200);
      await page.screenshot({path: path.join(OUT, `${lang}-${i + 1}-${k}.png`)}); console.log('ok', lang, k);
    }
    /* Image de présentation 1024 × 500 */
    await page.setViewportSize({width: 1024, height: 500});
    const tag = lang === 'fr' ? ['Ta muscu, ta nutrition, ton coach IA.', 'Et un village qui grandit avec toi.'] : ['Your training, your nutrition, your AI coach.', 'And a village that grows with you.'];
    await page.setContent(`<style>${css}
      body{width:1024px;height:500px;overflow:hidden;position:relative;background:#0d0f12}
      .bg{position:absolute;right:0;top:0;width:640px;height:500px;background:url(${b64(path.join(R, 'assets/onboard/village.webp'), 'image/webp')}) center 30%/cover}
      .bg:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0d0f12 0%,#0d0f12e6 22%,#0d0f1240 60%,#0d0f1200 100%)}
      .kn{position:absolute;right:28px;bottom:-30px;height:520px;filter:drop-shadow(0 20px 30px #000a)}
      .tx{position:absolute;left:64px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;width:560px}
      .lg{display:flex;align-items:center;gap:22px}.lg img{width:104px;height:104px;border-radius:26px;box-shadow:0 10px 30px #000a}
      .lg b{font-family:Cinzel,serif;font-size:76px;letter-spacing:2px}
      p{font-size:30px;line-height:1.3;margin-top:28px;font-weight:600}p+p{margin-top:4px;color:#c8f135}</style>
      <div class="bg"></div><img class="kn" src="${b64(path.join(R, 'assets/onboard/h1.webp'), 'image/webp')}">
      <div class="tx"><div class="lg"><img src="${b64(path.join(R, 'icon-512.png'), 'image/png')}"><b>Runelift</b></div><p>${tag[0]}</p><p>${tag[1]}</p></div>`);
    await page.waitForTimeout(300);
    await page.screenshot({path: path.join(OUT, `${lang}-presentation-1024x500.png`)}); console.log('ok', lang, 'presentation');
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
