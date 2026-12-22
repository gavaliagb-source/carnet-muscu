/* ----- Armée des ombres ----- */
const SHR = [[1, 'E'], [5, 'D'], [10, 'C'], [20, 'B'], [35, 'A'], [50, 'S']];
function shadowArmy() { return PC.sa || (PC.sa = shadowArmy0()); }
function shadowArmy0() {
  const H = S.history.slice().sort((a, b) => a.date.localeCompare(b.date)), map = new Map();
  H.forEach(x => x.exercises.forEach(e => {
    const ws = work(e.sets).filter(s => s.u !== 's'); if (!ws.length) return;
    const bw = isBWEx(e.name) ? (bwAt(x.date) || (U() === 'kg' ? 70 : 155)) : 0, val = s => e1rm((+s.w || 0) + bw, s.r); // poids du corps : le corps compte dans la force, sinon une série sans lest vaudrait 0
    const nn = norm(e.name), b = ws.reduce((m, s) => val(s) > val(m) ? s : m), v = val(b);
    let r = map.get(nn); if (!r) { r = {name: e.name, best: 0, set: null, prs: 0, n: 0, first: x.date, last: null}; map.set(nn, r); }
    r.n++;
    if (v > 0 && r.best > 0 && v > r.best) { r.prs++; r.last = x.date; }
    if (v > r.best) { r.best = v; r.set = b; }
  }));
  return [...map.values()].filter(r => r.prs > 0).map(r => ({...r, rk: SHR.filter(x => r.prs >= x[0]).pop()[1]})).sort((a, b) => RKS.indexOf(b.rk) - RKS.indexOf(a.rk) || b.prs - a.prs);
}
function vShadows() {
  const L = shadowArmy();
  const cnt = RKS.map(r => [r, L.filter(x => x.rk === r).length]).filter(x => x[1]);
  return `<div class="card sysw"><div class="sysh">[ ${T('TROPHÉES', 'TROPHIES')} ]</div>
      <div style="text-align:center"><div class="lvl">${L.length}</div><div class="muted small">${T(L.length > 1 ? 'trophées de records' : 'trophée de record', L.length > 1 ? 'record trophies' : 'record trophy')}</div>
      <div class="row" style="justify-content:center;gap:6px;margin-top:10px;flex-wrap:wrap">${cnt.map(([r, n]) => `<span class="row" style="gap:4px">${rkBadge(r, 'mrk lvrk')}<b class="small">${n}</b></span>`).join('')}</div></div>
      <div class="small muted" style="margin:10px 0 0;text-align:center">${T('Comment montent les trophées', 'How trophies rank up')}${ib(T('Trophées', 'Trophies'), T('Chaque exercice où tu bats un record devient un trophée. Plus tu bats de records sur cet exercice, plus il monte en rang : 1 record = E, 5 = D, 10 = C, 20 = B, 35 = A, 50 = S. Tes armes, elles, viennent du butin et des boutiques du Village.', 'Every exercise where you break a record becomes a trophy. The more records on it, the higher its rank: 1 record = E, 5 = D, 10 = C, 20 = B, 35 = A, 50 = S. Your weapons come from loot and the Village shops.'))}</div></div>
    ${L.length ? L.map(r => `<button class="card shrow" data-act="exo" data-n="${esc(r.name)}" style="--rc:${RKC[r.rk]}">${wpArt(r, 48)}<span style="flex:1;min-width:0;text-align:left"><b>${esc(r.name)}</b><br><span class="small muted">${r.set ? `${r.set.w ? DN(r.set.w) : BWL()}×${r.set.r}` : ''} · ${T('1RM estimé', 'est. 1RM')} ${Math.round(r.best)} ${U()} · ${r.prs} ${T('record' + (r.prs > 1 ? 's' : ''), 'record' + (r.prs > 1 ? 's' : ''))}</span></span></button>`).join('')
      : `<div class="empty">${T('Aucun trophée pour l\'instant. Bats ton premier record pour gagner le premier.', 'No trophies yet. Break your first record to earn your first one.')}</div>`}`;
}
/* ----- Écran « Rang supérieur » (changement de rang) ----- */
function awaken(fromRk, hu) {
  const o = document.createElement('div'); o.id = 'awaken'; o.style.setProperty('--rc', hu.col);
  o.innerHTML = `<div class="awk"><div class="sysh">[ ${T('GUILDE', 'GUILD')} ]</div><div class="awt" style="font-size:24px;letter-spacing:4px">${T('RANG SUPÉRIEUR !', 'RANK UP!')}</div>
    <div class="awr"><span class="awold">${esc(HRK_N[fromRk] || fromRk)}</span><span class="awarr">→</span>${rkBadgeH(hu.rk, 'rkbig awnew')}</div>
    <div class="awn">${T('Tu es maintenant', 'You are now a')} <b style="color:var(--rc)">${esc(hu.title)}</b></div>
    <div class="muted small" style="margin-top:6px">${T('Niveau', 'Level')} ${hu.lvl}</div>
    <div class="muted small awtap">${T('Touche pour continuer', 'Tap to continue')}</div></div>`;
  o.addEventListener('click', () => { o.classList.add('out'); setTimeout(() => o.remove(), 350); });
  document.body.appendChild(o);
  if (S.settings.haptic !== false) haptic([60, 80, 60, 80, 300]);
}
