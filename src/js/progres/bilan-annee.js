/* ----- Bilan de l'année ----- */
let yrSel = null;
function yearStats(y) {
  const hs = S.history.filter(h => new Date(h.date).getFullYear() === y).sort((a, b) => a.date.localeCompare(b.date));
  const st = {n: hs.length, dur: 0, vol: 0, sets: 0, days: new Set(), months: Array(12).fill(0), ex: new Map(), prs: 0, wk: 0};
  const weeks = new Set();
  hs.forEach(h => {
    st.dur += +h.duration || 0; st.vol += sessVol(h); st.days.add(dkey(h.date)); st.months[new Date(h.date).getMonth()]++; weeks.add(dkey(weekStart(h.date)));
    st.prs += (prCounts().get(h.id) || 0);
    h.exercises.forEach(e => { const ws = work(e.sets); if (!ws.length) return; st.sets += ws.length; const k = exerciseKey(e.name); const r = st.ex.get(k) || {name: e.name, n: 0, vals: []}; r.n++; r.vals.push(bestVal(e)); st.ex.set(k, r); });
  });
  [...weeks].forEach(w => { const d = new Date(w + 'T12:00'); let k = 0; while (weeks.has(dkey(weekStart(d)))) { k++; d.setDate(d.getDate() - 7); } st.wk = Math.max(st.wk, k); });
  const exs = [...st.ex.values()];
  st.fav = exs.sort((a, b) => b.n - a.n)[0];
  st.gain = exs.filter(r => r.n >= 3 && r.vals[0] > 0.5).map(r => ({...r, pc: (Math.max(...r.vals) - r.vals[0]) / r.vals[0] * 100})).sort((a, b) => b.pc - a.pc)[0];
  const bm = st.months.indexOf(Math.max(...st.months)); st.bestM = bm;
  st.medals = Object.values(medalsEarned().got).filter(d => new Date(d).getFullYear() === y).length;
  return st;
}
async function shareYearImage(y) {
  const st = yearStats(y), W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = cssv('--bg', '#0d0f12'), card = cssv('--card', '#181b21'), txt = cssv('--text', '#fff'), mut = cssv('--muted', '#9aa3ad'), acc = cssv('--accent', '#c6f135');
  const F = (w, z) => `${w} ${z}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`, rr = (x, yy, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, yy, w, h, r) : g.rect(x, yy, w, h); };
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(W / 2, 260, 60, W / 2, 260, 900); gr.addColorStop(0, acc + '55'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.fillStyle = acc; g.font = F(800, 44); try { g.letterSpacing = '8px'; } catch (e) {} g.fillText('RUNELIFT', W / 2, 130); try { g.letterSpacing = '0px'; } catch (e) {}
  g.fillStyle = txt; g.font = F(900, 150); g.fillText(String(y), W / 2, 330); g.fillStyle = mut; g.font = F(600, 44); g.fillText(T('Mon année d’entraînement', 'My year in the gym'), W / 2, 400);
  const tiles = [[st.n, T('séances', 'workouts')], [hm(st.dur), T('d\'entraînement', 'of training')], [Math.round(st.vol).toLocaleString(LOC()), U() + ' ' + T('soulevées', 'lifted')], [st.days.size, T('jours actifs', 'active days')], [st.prs, T('records battus', 'records broken')], [st.wk, T('semaines de suite', 'weeks in a row')]];
  tiles.forEach(([v, l], i) => { const x = 70 + (i % 2) * 480, yy = 470 + Math.floor(i / 2) * 230; g.fillStyle = card; rr(x, yy, 460, 200, 32); g.fill(); g.fillStyle = i % 3 === 0 ? acc : txt; g.font = F(900, 80); g.fillText(String(v), x + 230, yy + 105); g.fillStyle = mut; g.font = F(500, 34); g.fillText(l, x + 230, yy + 158); });
  let yy = 1190;
  if (st.fav) { g.fillStyle = card; rr(70, yy, 940, 150, 32); g.fill(); g.fillStyle = mut; g.font = F(500, 32); g.fillText(T('Exercice préféré', 'Favorite exercise'), W / 2, yy + 52); g.fillStyle = txt; g.font = F(800, 46); g.fillText(st.fav.name.length > 30 ? st.fav.name.slice(0, 29) + '…' : st.fav.name, W / 2, yy + 112); yy += 175; }
  if (st.gain && st.gain.pc > 0) { g.fillStyle = card; rr(70, yy, 940, 150, 32); g.fill(); g.fillStyle = mut; g.font = F(500, 32); g.fillText(T('Plus gros progrès', 'Biggest progress'), W / 2, yy + 52); g.fillStyle = txt; g.font = F(800, 46); g.fillText(`${st.gain.name.length > 22 ? st.gain.name.slice(0, 21) + '…' : st.gain.name}  +${Math.round(st.gain.pc)} %`, W / 2, yy + 112); yy += 175; }
  const mn = st.n ? new Date(y, st.bestM, 1).toLocaleDateString(LOC(), {month: 'long'}) : '';
  if (mn) { g.fillStyle = card; rr(70, yy, 940, 150, 32); g.fill(); g.fillStyle = mut; g.font = F(500, 32); g.fillText(T('Meilleur mois', 'Best month'), W / 2, yy + 52); g.fillStyle = txt; g.font = F(800, 46); g.fillText(mn.charAt(0).toUpperCase() + mn.slice(1) + ' · ' + st.months[st.bestM] + ' ' + T('séances', 'workouts'), W / 2, yy + 112); }
  try { const hu = GAME() ? hunter() : null, nm = (S.settings.name || '').trim().split(' ')[0].slice(0, 16); g.fillStyle = txt; g.font = F(800, 44); g.fillText([nm, hu ? T(`Niv. ${hu.lvl} · ${hu.title}`, `Lv. ${hu.lvl} · ${hu.title}`) : ''].filter(Boolean).join('  ·  '), W / 2, H - 110); } catch (e) {}
  g.fillStyle = mut; g.font = F(500, 28); g.fillText(T('Ton entraînement devient une aventure', 'Turn your workouts into an adventure'), W / 2, H - 60);
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], 'bilan-' + y + '.png', {type: 'image/png'});
  const r = await shareOut(file); if (r === 'dl') toast(T('Image téléchargée', 'Image downloaded'));
}
function yearText(y) {
  const st = yearStats(y);
  return T(`🎉 Mon année ${y} d’entraînement\n\n🏋️ ${st.n} séances\n⏱️ ${hm(st.dur)} d'entraînement\n🏗️ ${Math.round(st.vol).toLocaleString(LOC())} ${U()} soulevées\n📅 ${st.days.size} jours actifs\n🏆 ${st.prs} records battus\n🔥 ${st.wk} semaines de suite\n${st.fav ? `❤️ Exercice préféré : ${st.fav.name}\n` : ''}${st.gain && st.gain.pc > 0 ? `🚀 Plus gros progrès : ${st.gain.name} (+${Math.round(st.gain.pc)} %)\n` : ''}\n— Runelift 💪`,
    `🎉 My ${y} in the gym\n\n🏋️ ${st.n} workouts\n⏱️ ${hm(st.dur)} of training\n🏗️ ${Math.round(st.vol).toLocaleString(LOC())} ${U()} lifted\n📅 ${st.days.size} active days\n🏆 ${st.prs} records broken\n🔥 ${st.wk} weeks in a row\n${st.fav ? `❤️ Favorite exercise: ${st.fav.name}\n` : ''}${st.gain && st.gain.pc > 0 ? `🚀 Biggest progress: ${st.gain.name} (+${Math.round(st.gain.pc)} %)\n` : ''}\n— Runelift 💪`);
}
function yearBanner() {
  const n = new Date(), y = n.getMonth() === 11 ? n.getFullYear() : n.getMonth() === 0 ? n.getFullYear() - 1 : null;
  if (y == null || !S.history.some(h => new Date(h.date).getFullYear() === y)) return '';
  let off = ''; try { off = localStorage.getItem('rl-yb') || ''; } catch (e) {}
  if (off === String(y)) return ''; /* 12.17.2 : fermée une fois = cachée jusqu'au bilan suivant */
  return `<div class="yban"><button class="btn block" data-act="go-year" data-y="${y}">${ic('party', 18)} ${T(`Ton bilan ${y} est prêt!`, `Your ${y} review is ready!`)}</button><button class="ybx" data-act="yb-x" data-y="${y}" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>`;
}


