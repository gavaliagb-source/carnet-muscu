/* ----- Étirement libre : minuteur d'intervalles réglé en deux secondes, sans routine -----
   Utilise le lecteur des minuteurs (sons, vibrations, Pause, Passer, reprise sur un autre appareil). n = 0 : tours illimités. */
const STF_H = [20, 30, 45, 60, 90], STF_R = [0, 5, 10, 15, 20], STF_N = [3, 5, 8, 10, 0];
function stFreeTimer(c) {
  const h = Math.max(5, Math.min(600, Math.round(+c.h) || 30)), r = Math.max(0, Math.min(120, Math.round(+c.r) || 0)), n = Math.max(0, Math.min(99, Math.round(+c.n) || 0)), inf = !n;
  const steps = [TMS(['Tiens la position', 'Hold'], h, '#13917e')];
  if (r > 0) steps.push(TMS(['Transition', 'Transition'], r, '#1e7ad3'));
  return {id: 'st_free', free: true, inf, h, r, rounds: n, n: [`Étirement libre · ${h} s / ${r} s · ${inf ? 'tours illimités' : n + ' tours'}`, `Free stretch · ${h} s / ${r} s · ${inf ? 'unlimited rounds' : n + ' rounds'}`],
    blocks: [{reps: 1, steps: [TMS(['Prépare-toi', 'Get ready'], 5, '#c85000')]}, {reps: inf ? 500 : n, skipLast: true, steps}]};
}
const stfCfg = () => { const c = S.settings.stFree || {}; return {h: STF_H.includes(+c.h) ? +c.h : 30, r: STF_R.includes(+c.r) ? +c.r : 10, n: STF_N.includes(+c.n) ? +c.n : 5}; };
/* 12.16.3 : carte repliée par défaut (titre, résumé, ⚙ pour régler, ▶ pour lancer) ; les pilules n'apparaissent qu'une fois dépliée */
let stfOpen = false;
const stfSum = c => [c.h + ' s', c.r ? c.r + ' s' : T('sans transition', 'no transition'), c.n ? T(`${c.n} tours`, `${c.n} rounds`) : T('tours illimités', 'unlimited rounds')].join(' · ');
/* 12.59.0 : ce qu'une séance d'étirements ou de méditation rapporte au jeu ; 12.127.0 : plus affiché dans les écrans de forme,
   les récompenses se voient seulement dans le bilan de fin de séance (choix du propriétaire, audit du 15 déc.) */
function actGain(k) { return ''; }
function stfCard() {
  const c = stfCfg(), chip = (f, v, lab) => `<button class="chip${c[f] === v ? ' on' : ''}" data-act="stf-set" data-f="${f}" data-v="${v}" aria-pressed="${c[f] === v}">${lab}</button>`;
  const line = (lab, chips) => `<div class="stfrow"><span class="small muted">${lab}</span><div class="stfch">${chips}</div></div>`;
  return `<div class="card stfree sh-card${stfOpen ? ' open' : ''}" id="stfree"><div class="sh-free">
      <div class="sh-ft"><b>${T('Étirement libre', 'Free stretch')}</b><span class="sh-sub">${esc(stfSum(c))}</span></div>
      <button class="sh-round ghost" data-act="stf-tog" aria-expanded="${stfOpen}" aria-label="${stfOpen ? T('Replier les réglages', 'Hide settings') : T('Régler l\'étirement libre', 'Free stretch settings')}">${ic('gear', 20)}</button>
      <button class="sh-round" data-act="stf-go" aria-label="${T('Démarrer l\'étirement libre', 'Start free stretch')}">${ic('play', 20)}</button></div>
    ${stfOpen ? `<div class="sh-fopts">
    ${line(T('Maintien', 'Hold'), STF_H.map(v => chip('h', v, v + ' s')).join(''))}
    ${line(T('Transition', 'Transition'), STF_R.map(v => chip('r', v, v ? v + ' s' : T('Aucune', 'None'))).join(''))}
    ${line(T('Tours', 'Rounds'), STF_N.map(v => chip('n', v, v ? String(v) : '∞')).join(''))}</div>` : ''}</div>`;
}
/* 12.16.2 : l'Étirement libre passe par le lecteur des étirements (même écran, chrono, contrôles, Lo-Fi, Wake Lock).
   Un seul étirement dont chaque série est un tour ; rt.free = {h, r, n} (n = 0 : tours illimités, un tour ajouté à chaque fin de tour). */
function stFreeRt(c) {
  const h = Math.max(5, Math.min(600, Math.round(+c.h) || 30)), r = Math.max(0, Math.min(120, Math.round(+c.r) || 0)), n = Math.max(0, Math.min(99, Math.round(+c.n) || 0));
  return {id: 'st_free', free: {h, r, n}, n: ['Étirement libre', 'Free stretch'], items: [{n: ['Étirement libre', 'Free stretch'], k: 'hold', sec: h, sets: n || 1, sides: false}]};
}
function stFreeGo() { startStretchObj(stFreeRt(stfCfg())); }
/* Tours illimités : un tour de plus avant d'aller au suivant */
function stFreeMore() { const f = stp && stp.rt.free; if (!f || f.n || stp.i + 1 < stp.steps.length) return; stp.rt.items[0].sets = (+stp.rt.items[0].sets || 1) + 1; stp.steps = stSteps(stp.rt); }
/* Temps restant (tours fixes) : phase en cours + maintiens et transitions des tours suivants */
const stMmss = x => { x = Math.max(0, Math.round(x)); return x >= 3600 ? fmtDur(x * 1000) : `${pad2(Math.floor(x / 60))}:${pad2(x % 60)}`; };
function stFreeLeft() {
  const f = stp && stp.rt.free; if (!f || !f.n || stp.done) return null;
  const st = stp.steps[stp.i], cur = Math.max(0, ((stp.paused ?? stp.end) - (stp.paused ? 0 : Date.now())) / 1000), later = (f.n - st.set) * (f.r + f.h);
  return Math.ceil(cur + (stp.phase === 'prep' ? f.h : 0) + later);
}
/* Une séance libre d'au moins 30 s compte dans la semaine d'étirements (une seule fois) */
function stfLog() {
  if (!tmp || !tmp.t || !tmp.t.free || tmp.logged) return;
  const sec = Math.round((Date.now() - tmp.t0) / 1000); if (sec < 30) return; tmp.logged = true;
  const ph = tmp.seq[Math.min(tmp.i, tmp.seq.length - 1)] || {}, sets = Math.max(1, Math.min(99, ph.r || 1));
  (S.stretchLog = S.stretchLog || []).push({id: 'stretch-' + tmp.t0, date: new Date().toISOString(), rid: 'st_free', name: T('Étirement libre', 'Free stretch'), sec, items: [{n: ['Étirement libre', 'Free stretch'], k: 'hold', sets, sec: tmp.t.h, sides: false}]});
  try { actGrant('st', {id: 'stretch-' + tmp.t0, sec}); } catch (e) {}
  save(); setTimeout(() => { try { stCheck(); } catch (e) {} }, 800);
}

