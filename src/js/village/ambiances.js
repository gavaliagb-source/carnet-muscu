/* ---------- Ambiances du Village (12.60.0, liste de lecture depuis 12.60.3) ----------
   Une seule musique pour le Village, ses intérieurs et tous les écrans du jeu (GM_SKIN : grimoire, Aventure, quêtes…) : les 9 pistes
   complètes de assets/amb/ s'enchaînent dans un ordre mélangé, en fondu de 4 s. Changer d'écran ne change rien. Une seule piste
   chargée à la fois (la suivante 30 s avant la fin). Pause en fondu hors du jeu, en arrière-plan et au Donjon (html.dnj-on), reprise
   au même endroit. Volume : S.settings.musicVol (le même curseur que la musique du Donjon, 40 par défaut), passé par un gain Web Audio
   (sur iPhone, audio.volume ne se règle pas). Coupé par S.settings.amb === false ou « Sons du jeu » (S.settings.sfx === false).
   Le bouton haut-parleur ouvre le panneau Son (12.60.4). */
/* 12.92 : un seul panneau pour tous les sons et toutes les musiques (Réglages > Son, haut-parleur du Village, musique des étirements) */
const volRow = (key, lab, v) => `<div class="srow col" data-st="${esc(lab)}"><span class="stx"><b>${lab} <span class="muted" style="font-weight:500" data-dnjvl="${key}">${v} %</span></b></span><input type="range" min="0" max="100" step="5" value="${v}" data-dnjvol="${key}" style="--p:${v}%;margin:0"></div>`;
function soundRows() {
  const vol = S.settings.beepVol ?? 70, m = medPref();
  const mrg = (k, v, lab) => `<div class="srow col" data-st="${esc(lab)}"><span class="stx"><b>${lab} <span class="muted" style="font-weight:500" data-medvl="${k}">${v} %</span></b></span><input type="range" min="0" max="100" step="5" value="${v}" data-medvol="${k}" style="--p:${v}%;margin:0"></div>`;
  return sGrp(T('Ta musique', 'Your music'), sTog('mixAudio', mixOn(), T('Garder la musique de mon téléphone', 'Keep my phone’s music playing'), T('Les sons et musiques de Runelift jouent par-dessus Spotify, YouTube Music…, sans les arrêter', 'Runelift sounds and music play over Spotify, YouTube Music…, without stopping them')),
      T('Si une musique de Runelift s’arrête quand l’écran s’éteint, désactive cette option.', 'If a Runelift track stops when the screen turns off, turn this option off.')) +
    sGrp(T('Volumes', 'Volumes'),
      `<div class="srow col" data-st="${esc(T('Bip du minuteur', 'Timer beep'))}"><span class="stx"><b>${T('Bip du minuteur', 'Timer beep')} <span id="bvl" class="muted" style="font-weight:500">${vol} %</span></b></span><input type="range" min="0" max="100" step="5" value="${vol}" data-bvol="1" style="--p:${vol}%;margin:0"></div>` +
      volRow('lofiVol', T('Musique des étirements', 'Stretching music'), S.settings.lofiVol ?? 50) +
      mrg('av', m.av, T('Ambiance de méditation', 'Meditation ambience')) + mrg('vv', m.vv, T('Voix guidée', 'Voice guide')) +
      (GAME() ? volRow('musicVol', T('Musique du jeu (Village, Donjon)', 'Game music (Village, Dungeon)'), S.settings.musicVol ?? 40) + volRow('sfxVol', T('Effets du jeu', 'Game effects'), S.settings.sfxVol ?? 100) : ''),
      T('Glisse complètement à gauche pour couper le son. Le volume « média » de ton téléphone s’applique aussi.', 'Slide all the way left to mute. Your phone’s media volume also applies.')) +
    (GAME() ? sGrp(T('Jeu', 'Game'), sTog('sfx', S.settings.sfx !== false, T('Sons du jeu', 'Game sounds'), T('Coupe toute la musique et les effets du jeu', 'Mutes all game music and effects')) + sTog('amb', S.settings.amb !== false, T('Musique du Village', 'Village music'), T('Village, intérieurs, grimoire, Aventure', 'Village, interiors, grimoire, Adventure'))) : '');
}
function soundPanel() { modal(`<h2>${ic('vol', 20)} ${T('Sons et musique', 'Sounds and music')}</h2>${soundRows()}<button class="btn" data-act="close" style="width:100%;margin-top:12px">${T('Fermer', 'Close')}</button>`); }
document.addEventListener('input', e => { const t = e.target; if (t && t.dataset && t.dataset.dnjvol === 'lofiVol') { S.settings.lofiVol = +t.value; try { Lofi.setVol(); } catch (err) {} } });
document.addEventListener('change', e => { const t = e.target; if (t && t.dataset && t.dataset.set === 'mixAudio') setTimeout(mixAmbient, 0); });
/* Journal alimentaire : calendrier du jour et « Autre date » de la copie */
document.addEventListener('change', e => { const t = e.target; if (!t || !t.dataset || !/^\d{4}-\d\d-\d\d$/.test(t.value || '')) return;
  if (t.dataset.fdd) { const c = stack[stack.length - 1]; if (c && c.v === 'food') { c.d = t.value; delete c.sel; render(); } }
  else if (t.dataset.fdmvd && fdCp && fdCp.mv && t.value) { fdCp.to = t.value; fdMvDraw(); }
  else if (t.dataset.fdcd && fdCp && fdCp.days) { if (!fdCp.days.includes(t.value)) fdCp.days.push(t.value); if (!fdCp.extra.includes(t.value)) fdCp.extra.push(t.value); fdCpDraw(); } });
const Amb = (() => {
  const DIR = 'assets/amb/', FADE = 400, XF = 4, PRE = 30,
    LIST = ['cradled-by-stone', 'beside-the-dying-embers', 'breath-of-the-hearth', 'seven-drops-of-nightshade', 'where-the-creatures-sleep', 'gilded-hall-of-stillness', 'beneath-the-high-banner', 'the-traders-exchange', 'altar-of-the-waning-sun'];
  let order = [], pos = 0, a = null, nx = null, live = false, ready = false, armed = false, bad = 0;
  const on = () => { try { return GAME() && S.settings.amb !== false && S.settings.sfx !== false; } catch (e) { return false; } };
  const VOL = () => { const v = S.settings.musicVol; return .55 * Math.max(0, Math.min(100, v == null ? 40 : +v)) / 100; }; /* 40 % = 0,22, le niveau d'avant */
  function here() {
    try { if (!on() || !VOL() || document.hidden || document.documentElement.classList.contains('dnj-on')) return false;
      const c = stack[stack.length - 1]; return !!c && (c.v === 'village' || c.v === 'vint' || GM_SKIN.includes(c.v)); } catch (e) { return false; }
  }
  const lv = x => x._v || 0;
  const setV = (x, v) => { x._v = v; try { if (x._g) x._g.gain.value = v; else x.volume = Math.max(0, Math.min(1, v)); } catch (e) {} };
  function shuffle() { order = LIST.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } pos = 0; }
  function fade(x, to, ms, done) {
    clearInterval(x._f); const from = lv(x), t0 = Date.now();
    x._f = setInterval(() => { const f = Math.min(1, (Date.now() - t0) / ms); setV(x, from + (to - from) * f); if (f >= 1) { clearInterval(x._f); if (done) done(); } }, 40);
  }
  function make(k) {
    const x = mkAudio(); x.preload = 'auto'; x.src = DIR + k + '.mp3';
    try { ensureAudio(); if (actx) { const g = actx.createGain(); g.gain.value = 0; mediaNode(actx, x).connect(g); g.connect(actx.destination); x._g = g; } } catch (e) { x._g = null; }
    setV(x, 0);
    x.addEventListener('timeupdate', () => tick(x));
    x.addEventListener('ended', () => { if (x === a) next(); });
    x.addEventListener('playing', () => { bad = 0; });
    x.addEventListener('error', () => { if (x === a && ++bad < LIST.length) next(); });
    return x;
  }
  const play = x => { const p = x.play(); if (p && p.catch) p.catch(() => { armed = true; }); };
  /* Piste suivante : préparée 30 s avant la fin, lancée en fondu croisé 4 s avant la fin */
  function tick(x) {
    if (x !== a || !live || !x.duration) return;
    const left = x.duration - x.currentTime;
    if (left < PRE && !nx) { if (++pos >= order.length) { const last = order[order.length - 1]; shuffle(); if (order[0] === last) order.push(order.shift()); } nx = make(order[pos]); }
    if (left < XF) next();
  }
  function next() {
    const old = a; if (!nx) { if (++pos >= order.length) shuffle(); nx = make(order[pos]); }
    a = nx; nx = null;
    if (old) { old._out = 1; fade(old, 0, XF * 1000, () => { try { old.pause(); old.removeAttribute('src'); old.load(); } catch (e) {} }); }
    if (live) { play(a); fade(a, VOL(), XF * 1000); }
  }
  function sync() {
    const want = here();
    if (want === live) { if (live && a && a.paused) play(a); return; }
    live = want;
    if (live) { if (!a) { shuffle(); a = make(order[0]); } play(a); fade(a, VOL(), a.currentTime > 0 ? FADE : 1500); }
    else if (a) { const x = a; fade(x, 0, FADE, () => { if (!live && x === a) try { x.pause(); } catch (e) {} }); }
  }
  /* Lecture refusée (aucun geste encore) : nouvel essai au prochain toucher */
  /* Sur Android, la lecture peut partir avant le premier toucher alors que le contexte audio attend encore : chaque toucher le relance */
  const gesture = () => { if (!live) return; try { ensureAudio(); } catch (e) {} if (armed || (a && a.paused)) { armed = false; if (a && a.paused) { play(a); fade(a, VOL(), 1500); } } };
  /* Curseur « Volume de la musique » (panneau Son ou Réglages) : appliqué tout de suite ; interrupteurs « Musique du Village » et « Sons du jeu » */
  function onInput(e) {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.dnjvol === 'musicVol') { if (live && a && !VOL()) { sync(); return; } if (live && a) { clearInterval(a._f); setV(a, VOL()); } else sync(); }
    else if (t.dataset.set === 'amb' || t.dataset.set === 'sfx') setTimeout(() => { sync(); const hb = document.querySelector('.ambbtn'); if (hb) hb.outerHTML = btn(); }, 0);
  }
  const muted = () => !on() || !VOL();
  const btn = () => GAME() ? `<button class="hbtn ambbtn" data-act="amb-tog" aria-label="${T('Son', 'Sound')}">${ic(muted() ? 'volx' : 'vol', 20)}</button>` : '';
  /* Panneau Son, comme dans les jeux mobiles : interrupteurs et curseurs de volume au même endroit (aussi dans Réglages, groupe Jeu) */
  function panel() { soundPanel(); }

  function init() {
    if (ready) return; ready = true;
    document.addEventListener('visibilitychange', sync); document.addEventListener('pointerdown', gesture, true); document.addEventListener('input', onInput); document.addEventListener('change', onInput);
    try { new MutationObserver(() => sync()).observe(document.documentElement, {attributes: true, attributeFilter: ['class']}); } catch (e) {} /* Donjon ouvert ou fermé (html.dnj-on) */
  }
  return {sync: () => { init(); sync(); }, toggle() { S.settings.amb = S.settings.amb === false; save(); sync(); return S.settings.amb !== false; }, on, panel, btn,
    _state: () => ({live, track: a ? decodeURIComponent(a.src.split('/').pop()).replace('.mp3', '') : '', paused: a ? a.paused : true, vol: a ? lv(a) : 0, gain: !!(a && a._g), next: nx ? 1 : 0, skip: () => { if (a && a.duration) a.currentTime = Math.max(0, a.duration - PRE + 1); }}),
  };
})();
function headerRight(v) {
  if (v === 'guild') return chatBtn() + bellBtn();
  if (v === 'village') return Amb.btn() + Village.header() + chatBtn() + bellBtn();
  if (v === 'vint') return Amb.btn();
  if (v === 'grim') return Grimoire.header();
  if (v === 'graid' && typeof raid11On === 'function' && raid11On()) {
    return `<button class="raid-rules-trigger" data-act="r11-rules" aria-label="${T('Règles du raid', 'Raid rules')}">${ic('book', 16)}${T('Règles', 'Rules')}</button>` + chatBtn();
  }
  if (['graid', 'gguild'].includes(v)) return chatBtn();
  if (v === 'gchat') return ib(T('Chat de guilde', 'Guild chat'), T(
    `Les messages restent ${GC_DAYS} jours. Fais un appui long sur un message pour y réagir. Les attaques du raid apparaissent ici. Touche l’avatar d’un membre pour masquer ses messages.`,
    `Messages stay for ${GC_DAYS} days. Press and hold a message to react. Raid attacks appear here. Tap a member’s avatar to hide their messages.`));
  if (['friends'].includes(v) || (TR_SUB.includes(v) && stack.length === 1)) return bellBtn();
  if (v === 'calendar' || v === 'history') return `<button class="hbtn calmode" data-act="cal-mode">${({day: T('Aujourd\'hui', 'Today'), week: T('Semaine', 'Week'), year: T('Année', 'Year')})[calMode] || T('Mois', 'Month')} ▾</button>`;
  if (v === 'profile') return `${bellBtn()}<button class="hbtn" data-act="go" data-v="settings" aria-label="Réglages">${IC('gear', '⚙️', 24)}</button>`;
  if (v === 'stplay' && stp && !stp.done) return `<span class="chrono" id="stel"></span><button class="btn primary sm" data-act="st-end">${T('Terminer', 'Finish')}</button>`;
  if (v === 'workout' && S.active) return `<span class="chrono" id="elapsed"></span><button class="btn${woMostDone() ? ' primary' : ''} sm" data-act="finish">${T('Terminer', 'Finish')}</button>`; /* vif seulement quand la séance est avancée (audit des 9 lois) */
  if (v === 'redit') return '<button class="btn primary sm" data-act="rd-save">Enregistrer</button>';
  if (v === 'routine') return `<button class="hbtn" data-act="routine-menu" data-rid="${cur().rid}" aria-label="Options">⋯</button>`;
  return '';
}
let navAnim = false, enterT = null;
