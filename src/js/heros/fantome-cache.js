/* ===== Easter egg (9.205) : un fantôme perdu dans les limbes de l'appli. Il se cache dans un écran ; touche-le 3 fois (il change d'écran à chaque fois) pour le ramener : il devient ton compagnon ===== */
var GHOST_ART = true;
const GH_VIEWS = ['history', 'stats', 'exercises', 'measures', 'settings', 'bestiary', 'shadows', 'garmory', 'friends', 'timers', 'stretch', 'year'];
const GH_SAY = [["Oh! Tu me vois? Je suis perdu… je crois que je venais d'ailleurs.", "Oh! You can see me? I'm lost… I think I came from somewhere else."], ["Il fait plus chaud ici. On s'approche, je le sens.", "It's warmer here. We're getting close, I can feel it."], ["Ma lanterne… elle se rallume! Je peux rester avec toi?", "My lantern… it's glowing again! Can I stay with you?"]];
const GH_TEST_VIEWS = [
  ['settings', 'Réglages', 'Settings'],
  ['stats', 'Statistiques', 'Statistics'],
  ['exercises', 'Exercices', 'Exercises']
];
let labGhostRun = null;
function ghostStart() { if (labGhostRun || S.ghost || !GAME()) return; const h = hashStr('gh' + Date.now()); S.ghost = {n: 0, v: GH_VIEWS[h % GH_VIEWS.length]}; save(); if (GHOST_ART) setTimeout(() => toast(T('Une petite lueur rouge vient de passer près de toi…', 'A small red glow just drifted past you…')), 3500); }
function ghostNight() { try { const h = new Date().getHours(); if (h >= 2 && h < 5) ghostStart(); } catch (e) {} }
function ghostPaint(c) {
  document.querySelectorAll('.ghostf').forEach(x => x.remove());
  ghostTestStatus();
  const G = labGhostRun || S.ghost;
  if (!GHOST_ART || !G || G.done || (!labGhostRun && !GAME()) || c.v !== G.v) return; const app = $('#app'); if (!app) return;
  const h = hashStr('gp' + G.v + G.n), el = document.createElement('button'); el.className = 'ghostf'; el.setAttribute('data-act', 'ghost-tap'); el.setAttribute('aria-label', T('Méduse de braise', 'Ember jellyfish'));
  el.style.left = (8 + h % 70) + '%'; el.style.top = (app.getBoundingClientRect().top + window.scrollY) + Math.max(120, Math.min(app.scrollHeight - 80, 140 + (h >>> 3) % Math.max(200, app.scrollHeight - 220))) + 'px';
  el.innerHTML = `<img src="${compPic('fantome', 0)}" alt="">`; document.body.appendChild(el);
}
function ghostTap() {
  const test = !!labGhostRun, G = labGhostRun || S.ghost;
  if (!G || G.done || G.v !== cur().v) return;
  const line = GH_SAY[G.n++];
  if (G.n === GH_SAY.length) {
    if (test) {
      labGhostRun = null;
      ghostPaint(cur());
    } else {
      G.done = 1;
      const c = compSt();
      if (!c.own.fantome) c.own.fantome = {h: 0, at: new Date().toISOString()};
      if (!c.act) c.act = 'fantome';
      save();
      document.querySelectorAll('.ghostf').forEach(x => x.remove());
    }
    const result = test
      ? T('Guide des âmes : titre obtenu dans le test.', 'Soul guide: title earned in the test.')
      : T('Tu le retrouveras au Refuge du Village.', 'You’ll find it at the Village Refuge.');
    modal(`<div style="text-align:center"><img src="${compPic('fantome', 0)}" alt="" style="width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 0 18px #ef4444)"><h2 style="margin:8px 0 4px">${T('La méduse de braise a retrouvé son chemin', 'The ember jellyfish found its way')}</h2><p>« ${esc(T(...line))} »</p><p class="small muted">${result}</p><button class="btn primary block" data-act="close">${T('Bienvenue!', 'Welcome!')}</button></div>`);
    confetti(140);
    if (!test) secretGet('ghost', T('Titre secret : Guide des âmes.', 'Secret title: Soul guide.'));
    return;
  }
  if (test) {
    G.v = GH_TEST_VIEWS[G.n][0];
    ghostTestStatus();
  } else {
    const rest = GH_VIEWS.filter(v => v !== G.v);
    G.v = rest[hashStr('gv' + G.n + Date.now()) % rest.length];
    save();
  }
  document.querySelectorAll('.ghostf').forEach(x => { x.classList.add('out'); x.disabled = true; setTimeout(() => x.remove(), 600); });
  toast(`« ${T(...line)} »`);
}
setTimeout(() => { try { if (!S.ghost && GAME() && S.history.length >= 20 && hashStr('ghd' + dkey(new Date()) + (S.useId || '')) % 60 === 0) ghostStart(); } catch (e) {} }, 5000); /* un hasard rare pour les habitués */
function barnSteal() { /* easter egg (9.204) : une séance oubliée ouverte plus de 5 h, Barnabé passe et se sert dans ton sac */
  try { const A = S.active; if (!GAME() || !A || A.barn || Date.now() - +new Date(A.start) < 5 * 3600e3) return; A.barn = 1;
    const g = Math.min(20, goldN()), h = Math.floor((Date.now() - +new Date(A.start)) / 3600e3); S.gold = goldN() - g; save();
    const msg = g ? T(`Ta séance est restée ouverte ${h} h… Barnabé est passé, a vu ton sac sans surveillance et s'est servi : −${g} Or. Il a laissé un mot : « Tu laisses traîner, je ramasse. »`, `Your workout was left open for ${h} h… Barnaby walked by, saw your bag unattended and helped himself: −${g} Gold. He left a note: "You leave it lying around, I pick it up."`)
      : T(`Ta séance est restée ouverte ${h} h… Barnabé a fouillé ton sac. Vide. Il a laissé un mot : « Pauvre de toi. »`, `Your workout was left open for ${h} h… Barnaby searched your bag. Empty. He left a note: "Poor thing."`);
    notifAdd({type: 'egg', key: 'rob:' + A.start, name: '', txt: msg}, true); setTimeout(() => toast(msg), 1200);
    secretGet('rob', T('Titre secret : Volé par Barnabé.', 'Secret title: Robbed by Barnaby.')); } catch (e) {}
}
setTimeout(barnSteal, 3000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(barnSteal, 1500); });
function finResume() {
  let f = null; try { f = JSON.parse(localStorage.getItem('rl-finpend') || 'null'); } catch (e) {}
  if (!f || Date.now() - f.t > 30 * 60e3 || S.active) { try { localStorage.removeItem('rl-finpend'); } catch (e) {} return; }
  const h = S.history.find(x => x.id === f.hid); if (!h || modals.length) return;
  const ch = chestsPending()[0];
  modal(`<h2 style="margin:0 0 4px">${T('Séance enregistrée', 'Workout saved')}</h2><p class="small muted" style="margin:0 0 12px">${esc(h.routineName || '')}</p>
    ${ch ? chestBtn(ch, 'margin-bottom:10px') : ''}
    <div id="sessph">${sessPhBox(h.id)}</div>
    <button class="btn primary block" data-act="close">Super</button>`, {id: 'finsheet', onclose: () => { try { localStorage.removeItem('rl-finpend'); } catch (e) {} }});
}
/* Écran de fin : les blocs apparaissent un après l'autre, les chiffres comptent, la barre d'XP se remplit */
function finAnim(hb, ha) {
  const sh = $('#finsheet'); if (!sh) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  [...sh.children].forEach((el, i) => { if (!still) { el.classList.add('finin'); el.style.animationDelay = (i * 0.09) + 's'; } });
  if (still) return;
  sh.querySelectorAll('[data-cnt]').forEach((el, i) => {
    const to = +el.dataset.cnt, pre = el.dataset.pre || '', suf = el.dataset.suf || ''; if (!(to > 0)) return;
    const dur = 900, t0 = performance.now() + 150 + i * 120;
    el.textContent = pre + '0' + suf;
    (function f(t) { const k = Math.max(0, Math.min(1, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + Math.round(to * e).toLocaleString(LOC()) + suf; if (k < 1) requestAnimationFrame(f); })(performance.now());
  });
  const bar = $('#finbar'), lv = $('#finlv'); if (!bar || !hb || !ha) return;
  const pc = h => Math.max(0, Math.min(100, h.cur / h.need * 100));
  const step = (w, ms, cb) => { bar.style.transition = `width ${ms}ms cubic-bezier(.3,.7,.2,1)`; bar.style.width = w + '%'; setTimeout(cb || (() => {}), ms + 30); };
  setTimeout(() => {
    if (ha.lvl > hb.lvl) step(100, 700, () => {
      bar.parentNode.classList.add('lvflash'); haptic([60, 40, 120]);
      if (lv) lv.innerHTML = `<b style="color:var(--rc)">${T('NIVEAU', 'LEVEL')} ${ha.lvl}!</b>`;
      bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth; setTimeout(() => step(pc(ha), 700), 250);
    });
    else step(pc(ha), 900);
  }, 500);
}
function replaceExercise(ei, pick) {
  const e = S.active.exercises[ei], old = e.name;
  if (exerciseKey(old) === exerciseKey(pick.name)) { render(); return; }
  e.name = pick.name; e.target.name = pick.name;
  if (pick.lib) S.links[norm(pick.name)] = pick.lib;
  const last = lastFor(pick.name), targetReps = String(e.target.reps || defReps()).split('-').pop();
  let wi = 0;
  e.sets.forEach(s => {
    const ls = !isW(s) && last ? last.sets[Math.min(wi++, last.sets.length - 1)] : null;
    if (s.done) return;
    setLiveWeight(s, ls?.w ?? '');
    s.ph = ls?.r ?? targetReps;
  });
  save(); render(); toast(T('🔄 Exercice remplacé (tu choisiras à la fin si la routine change aussi)', '🔄 Exercise replaced (you\'ll choose at the end whether the routine changes too)'));
}
function addExercise(pick) {
  const a = S.active;
  if (pick.lib) S.links[norm(pick.name)] = pick.lib;
  a.exercises.push({name: pick.name, note: '', target: {name: pick.name, sets: defSets(), reps: defReps(), weight: '', note: ''}, sets: mkSets(defSets(), lastFor(pick.name), '', defReps())});
  save(); render(); toast('＋ Exercice ajouté');
  setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50);
}

