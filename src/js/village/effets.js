/* ---------- Effets des bâtiments ajoutés le 25 déc. 2026 (niveaux et chiffres : RuneliftV2.fx) ----------
   Maison : +5 Or au départ de la 1re descente du jour après un entraînement (niv. 3), trophée exposé (niv. 4), Clé de la semaine (niv. 5).
   Monument : objectif de raid de la semaine (niv. 1), +10 % de dégâts au raid (niv. 3, lu par r11After), coffre de raid (niv. 5).
   Gardé : S.trf (exercice du trophée), S.rogue.gd (jour du +5 Or), S.rogue.kw (semaine de la Clé), S.monw = {w, g, c} (récompenses prises). */
const bfx = () => { try { return GAME() ? RuneliftV2.fx(S) : {}; } catch (e) { return {}; } };
/* Trophée exposé : 1 à 6 PV max au Donjon selon son rang (E à S), donc selon de vrais records */
const TRF_PV = {E: 1, D: 2, C: 3, B: 4, A: 5, S: 6};
function trfCur() { try { if (!bfx().trophy || !S.trf) return null; const r = shadowArmy().find(x => norm(x.name) === S.trf); return r ? {...r, pv: TRF_PV[r.rk] || 1} : null; } catch (e) { return null; } }
/* +5 Or du Puits au départ */
const maisonOr = () => { try { return bfx().startGold && encTrained() && RogueUI._state().gd !== dkey(new Date()) ? bfx().startGold : 0; } catch (e) { return 0; } };
const maisonOrPris = () => { RogueUI._state().gd = dkey(new Date()); };
/* Clé de la semaine : donnée dès que l'objectif de séances est atteint. Clés pleines : on attend qu'une place se libère, jusqu'à dimanche */
function maisonSem() { const w0 = weekStart(new Date()), goal = +S.settings.goal || 0; return {goal, n: S.history.filter(h => new Date(h.date) >= w0).length, wk: wkKey(new Date())}; }
function maisonCle() {
  try { if (!bfx().weekKey) return false; const M = maisonSem(), G = RogueUI._state(); if (!M.goal || M.n < M.goal || G.kw === M.wk || (+G.keys || 0) >= RogueUI.KEY_MAX) return false;
    G.kw = M.wk; G.keys = (+G.keys || 0) + 1; save(); notice(T('Objectif de la semaine atteint : ta Maison t’offre 1 Clé de Donjon', 'Weekly goal reached: your House gives you 1 Dungeon Key')); return true; } catch (e) { return false; }
}
setTimeout(maisonCle, 8000);
/* Section de la Maison (station « Équipement ») */
function maisonHtml() {
  const L = RuneliftV2.lvOf(S, 'house'), F = bfx(), M = maisonSem(), G = RogueUI._state(), t = trfCur(), A = F.trophy ? shadowArmy() : [];
  const li = (ok, need, a, b) => `<li class="${ok ? 'ok' : ''}">${ic(ok ? 'ccheck' : 'lock', 16)}<span><b>${a}</b><small>${ok ? b : T(`Maison niveau ${need}`, `House level ${need}`)}</small></span></li>`;
  const eff = `<ul class="bfl">${li(L >= 3, 3, T('Départ reposé', 'Well-rested start'), maisonOr() ? T('+5 Or à ta prochaine descente', '+5 Gold on your next run') : T('+5 Or à ta 1re descente du jour, après un entraînement', '+5 Gold on your first run of the day, after a workout'))}${li(L >= 5, 5, T('Clé de la semaine', 'Weekly Key'), G.kw === M.wk ? T('Reçue cette semaine', 'Received this week') : !M.goal ? T('Choisis un nombre de séances par semaine dans les Réglages', 'Pick a number of workouts per week in Settings') : M.n >= M.goal ? T('Objectif atteint : elle arrive dès que tu as moins de 5 Clés', 'Goal reached: it arrives as soon as you have fewer than 5 Keys') : T(`${M.n} / ${M.goal} séances cette semaine`, `${M.n} / ${M.goal} workouts this week`))}</ul>`;
  const tro = !F.trophy ? `<p class="small muted vlp0">${ic('lock', 13)} ${T('Maison niveau 4 : expose un trophée de record et gagne des PV max au Donjon.', 'House level 4: display a record trophy and gain max HP in the Dungeon.')}</p>`
    : !A.length ? `<p class="small muted vlp0">${T('Bats un record à l’entraînement pour gagner ton premier trophée.', 'Beat a record in training to earn your first trophy.')}</p>`
    : `<p class="small muted vlp0">${t ? T(`Exposé : ${esc(t.name)}, +${t.pv} PV max au Donjon.`, `On display: ${esc(t.name)}, +${t.pv} max HP in the Dungeon.`) : T('Choisis un trophée. Plus son rang est haut, plus il donne de PV.', 'Pick a trophy. The higher its rank, the more HP it gives.')}</p><div class="bftro">${A.slice(0, 40).map(r => `<button class="${t && norm(r.name) === S.trf ? 'on' : ''}" style="--rc:${RKC[r.rk]}" data-act="bf-tro" data-n="${esc(norm(r.name))}" aria-pressed="${!!(t && norm(r.name) === S.trf)}">${wpArt(r, 44)}<b>${esc(r.name)}</b><small>${r.rk} · +${TRF_PV[r.rk] || 1} ${T('PV', 'HP')}</small></button>`).join('')}</div>`;
  return {eff, tro};
}
function trfSet(n) { if (S.trf === n) delete S.trf; else if (shadowArmy().some(r => norm(r.name) === n)) S.trf = n; save(); RC = {}; try { haptic(12); } catch (e) {} Village.refresh('house'); }
/* Monument : mes expéditions de raid de la semaine (celles qui ont touché le boss ou non, comptées par la guilde) */
const MON_GOAL = 3;
function monSem() { const wk = wkKey(new Date()); let a = 0, d = 0; try { const st = r11State(wk), me = S.guild && S.guild.id ? S.guild.me : 'me', p = st && st.p && st.p[me]; if (p) { a = +p.a || 0; d = +p.d || 0; } } catch (e) {} const m = S.monw && S.monw.w === wk ? S.monw : {w: wk}; return {wk, a, d, g: !!m.g, c: !!m.c}; }
function monHtml() {
  const F = bfx(), M = monSem(), row = (ic0, a, b, btn) => `<div class="bfm">${ic0}<span><b>${a}</b><small>${b}</small></span>${btn}</div>`, done = M.a >= MON_GOAL;
  if (!F.raidGoal) return `<p class="small muted vlp0">${ic('lock', 13)} ${T('Construis le Monument pour avoir un objectif de raid chaque semaine.', 'Build the Monument to get a raid goal every week.')}</p>`;
  return row(ic('clip', 22), T(`Objectif : ${Math.min(M.a, MON_GOAL)} / ${MON_GOAL} expéditions`, `Goal: ${Math.min(M.a, MON_GOAL)} / ${MON_GOAL} expeditions`), T('100 Or et 10 de chaque matériau', '100 Gold and 10 of each material'), M.g ? `<span class="small muted">${T('Reçu', 'Received')}</span>` : `<button class="btn sm${done ? ' primary' : ''}" data-act="bf-goal" ${done ? '' : 'disabled'}>${T('Prendre', 'Take')}</button>`)
    + row(F.raidChest ? chestSvg(1, 30) : ic('lock', 22), T('Coffre Rare de la semaine', 'Weekly Rare chest'), F.raidChest ? T('Touche le boss du raid au moins une fois', 'Hit the raid boss at least once') : T('Monument niveau 5', 'Monument level 5'), !F.raidChest ? '' : M.c ? `<span class="small muted">${T('Reçu', 'Received')}</span>` : `<button class="btn sm${M.d > 0 ? ' primary' : ''}" data-act="bf-chest" ${M.d > 0 ? '' : 'disabled'}>${T('Prendre', 'Take')}</button>`)
    + `<p class="small muted vlp0">${F.raidDmg ? T('Monument niveau 3 : +10 % de dégâts au raid.', 'Monument level 3: +10% raid damage.') : T('Monument niveau 3 : +10 % de dégâts au raid (pas encore).', 'Monument level 3: +10% raid damage (not yet).')}</p>`;
}
function monTake(what) {
  const F = bfx(), M = monSem(); S.monw = S.monw && S.monw.w === M.wk ? S.monw : {w: M.wk};
  if (what === 'g') { if (!F.raidGoal || M.g || M.a < MON_GOAL) return; S.monw.g = 1; ['ore', 'wood', 'herb'].forEach(m => matGain(m, 10)); goldAdd('mon' + M.wk, 100); toast(T('+100 Or et +10 de chaque matériau', '+100 Gold and +10 of each material')); }
  else { if (!F.raidChest || M.c || !(M.d > 0)) return; S.monw.c = 1; const id = 'mon' + M.wk; S.chests = S.chests || []; if (!S.chests.some(c => c.id === id)) S.chests.push(chestFill({id, t: Date.now(), open: false, noxp: 1, gi: 1}, 1)); toast(T('Coffre Rare ajouté à tes coffres', 'Rare chest added to your chests')); }
  save(); RC = {}; try { sfx('win'); confetti(40); } catch (e) {} Village.refresh('monument');
}
