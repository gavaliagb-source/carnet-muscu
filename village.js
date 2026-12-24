/* Runelift 2.0, Phase 2 : le Village (carte verticale, constructions, intérieurs des 7 bâtiments).
   Ce fichier fait l'écran et les actions ; les règles (coûts, prérequis, effets) sont dans runelift-v2.js.
   Il utilise les outils de index.html (T, ic, modal, S, save…) : il ne s'exécute qu'après leur chargement. */
const Village = (() => {
  const V2 = RuneliftV2;
  /* Carte en calques (12.20.6) : un fond où tout est en ruines (niveau 0), puis un calque plein cadre par bâtiment de niveau 1 à 5, en version Jour ou Nuit.
     Copie de assets/village/layers/manifest.json (vérifiée par les tests) : profondeur et repère cliquable en % ;
     HIT = zone cliquable autour du bâtiment (x, y, largeur, hauteur en %), mesurée sur les calques. */
  const LAYERS = 'assets/village/layers/', LEVELS = [0, 1, 2, 3, 4, 5];
  const THEMES = {
    day: {base: 'assets/village/layers/base_stage0.webp', layerPattern: 'assets/village/layers/{id}_lvl{lvl}.webp'},
    night: {base: 'assets/village/layers/night/base_stage0.webp', layerPattern: 'assets/village/layers/night/{id}_lvl{lvl}.webp'},
    'spring-day': {base: 'assets/village/layers/spring/day/base_stage0.webp', layerPattern: 'assets/village/layers/spring/day/{id}_lvl{lvl}.webp'},
    'spring-night': {base: 'assets/village/layers/spring/night/base_stage0.webp', layerPattern: 'assets/village/layers/spring/night/{id}_lvl{lvl}.webp'},
    'autumn-day': {base: 'assets/village/layers/autumn/day/base_stage0.webp', layerPattern: 'assets/village/layers/autumn/day/{id}_lvl{lvl}.webp'},
    'autumn-night': {base: 'assets/village/layers/autumn/night/base_stage0.webp', layerPattern: 'assets/village/layers/autumn/night/{id}_lvl{lvl}.webp'},
    'winter-day': {base: 'assets/village/layers/winter/day/base_stage0.webp', layerPattern: 'assets/village/layers/winter/day/{id}_lvl{lvl}.webp'},
    'winter-night': {base: 'assets/village/layers/winter/night/base_stage0.webp', layerPattern: 'assets/village/layers/winter/night/{id}_lvl{lvl}.webp'}
  };
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  const MAN = {
    monument: {z: 1, pin: {x: 55, y: 28}}, sanctuary: {z: 2, pin: {x: 22, y: 43}}, runes: {z: 2, pin: {x: 82, y: 44}},
    forge: {z: 3, pin: {x: 24, y: 63}}, alchemy: {z: 3, pin: {x: 79, y: 65}}, house: {z: 4, pin: {x: 23, y: 89}}, refuge: {z: 4, pin: {x: 80, y: 91}}
  };
  /* 12.127.0 : calques rognés à la zone de leur bâtiment (x, y, largeur, hauteur en px de la carte 1080 × 1920), placés en CSS :
     le téléphone décode ~85 % de pixels en moins qu'avec 7 calques pleine page */
  const BOX = {house: [0, 1270, 530, 532], refuge: [582, 1328, 498, 550], monument: [290, 62, 610, 702], runes: [614, 292, 466, 684], forge: [0, 848, 574, 474], sanctuary: [0, 350, 540, 606], alchemy: [560, 868, 520, 492]};
  const boxCss = id => { const [x, y, w, h] = BOX[id]; return `left:${(x / 10.8).toFixed(3)}%;top:${(y / 19.2).toFixed(3)}%;width:${(w / 10.8).toFixed(3)}%;height:${(h / 19.2).toFixed(3)}%`; };
  const HIT = {
    monument: [34, 8, 42, 26], sanctuary: [2, 24, 38, 21], runes: [63, 22, 34, 24], forge: [3, 48, 42, 18],
    alchemy: [58, 49, 39, 19], house: [3, 70, 38, 22], refuge: [60, 73, 37, 23]
  };
  const ORDER = ['monument', 'sanctuary', 'runes', 'forge', 'alchemy', 'house', 'refuge'];
  const ICON = {house: 'home', refuge: 'paw', forge: 'hammer', alchemy: 'flask', sanctuary: 'sparkles', runes: 'gem', monument: 'castle'};
  const SHORT = {monument: ['Monument', 'Monument'], sanctuary: ['Sanctuaire', 'Sanctuary'], runes: ['Gemmes', 'Gems'], forge: ['Forge', 'Forge'], alchemy: ['Alchimiste', 'Alchemist'], house: ['Maison', 'House'], refuge: ['Refuge', 'Refuge']};
  const RES = [['gold', 'coins'], ['ore', 'pickaxe'], ['wood', 'trees'], ['herb', 'leaf'], ['soulStone', 'gem'], ['raidCore', 'diamond']];
  const name = id => T(...V2.VB[id].n);
  const lv = id => V2.lvOf(S, id);
  const heroLv = () => { try { return hunter().lvl; } catch (e) { return 1; } };
  const check = id => V2.buildCheck(S, id, {heroLevel: heroLv(), gold: goldN()});
  /* Jour de 6 h à 19 h 59 (heure de l'appareil), nuit de 20 h à 5 h 59 ; le mode test peut forcer l'un ou l'autre */
  const nightOf = (d = new Date()) => d.getHours() < 6 || d.getHours() >= 20;
  /* Saisons (12.21.0) : printemps mars-mai, été juin-août, automne sept.-nov., hiver déc.-févr. ; l'été garde les calques day/night d'origine */
  const seasonOf = (d = new Date()) => SEASONS[Math.floor(((d.getMonth() + 10) % 12) / 3)];
  const theme = (d = new Date()) => {
    const t = preview.amb !== 'auto' ? preview.amb : nightOf(d) ? 'night' : 'day', se = preview.season !== 'auto' ? preview.season : seasonOf(d);
    return se === 'summer' ? t : `${se}-${t}`;
  };
  const layer = (id, l, th = theme()) => THEMES[th].layerPattern.replace('{id}', id).replace('{lvl}', l) + '?v=2'; /* 12.127.0 : calques rognés (v=2) */
  /* 12.121.0 : image d'un bâtiment dans les fenêtres = son calque de la carte (même niveau, même jour ou nuit, même saison), recadré sur le bâtiment.
     CROP : x, y, largeur, hauteur du bâtiment, en % de l'image de la carte (1080 × 1920), mesurés sur les calques (identiques d'un thème à l'autre). */
  const CROP = {house: [0, 67.3, 46.9, 25.3], forge: [0, 45.4, 51.1, 22.3], alchemy: [54, 46.4, 46, 23.3], runes: [58.9, 16.4, 41.1, 33.3], sanctuary: [0, 19.4, 47.9, 29.3], refuge: [55.9, 70.4, 44.1, 26.3], monument: [28.9, 4.4, 52.3, 34.3]};
  const pic = (id, l, cls = '') => { const c = CROP[id]; if (!c) return ''; /* 12.127.0 : anciennes illustrations _niv retirées, tous les bâtiments ont leur cadrage */ const [x0, y0, w0, h0] = c, b = BOX[id], ux = b[0] / 10.8, uy = b[1] / 19.2, uw = b[2] / 10.8, uh = b[3] / 19.2, x = (x0 - ux) / uw * 100, y = (y0 - uy) / uh * 100, w = w0 / uw * 100, h = h0 / uh * 100, L = Math.max(1, Math.min(5, l | 0)), pos = (a, b) => (b >= 100 ? 0 : a / (100 - b) * 100).toFixed(2) + '%';
    return `<span class="vlbimg ${cls}" role="img" aria-label="${esc(name(id))}" style="background-image:url('${layer(id, L)}');background-size:${(10000 / w).toFixed(2)}% auto;background-position:${pos(x, w)} ${pos(y, h)};aspect-ratio:${(w0 * 1080 / (h0 * 1920)).toFixed(3)}"></span>`; };
  const resIc = (k, sz = 16) => ic((RES.find(r => r[0] === k) || [k, k === 'bossEss' ? 'flame' : 'gem'])[1], sz);
  /* Mode test : niveau affiché (un nombre pour tous, ou un mélange par bâtiment), jamais enregistré */
  const preview = {lv: null, mix: -1, amb: 'auto', season: 'auto', anim: null};
  const MIXES = [
    {forge: 5, monument: 0, sanctuary: 0, runes: 0, alchemy: 0, house: 0, refuge: 0},
    {forge: 5},
    {monument: 5, sanctuary: 2, runes: 4, forge: 3, alchemy: 5, house: 2, refuge: 4},
    {monument: 2, sanctuary: 5, runes: 1, forge: 4, alchemy: 2, house: 5, refuge: 3}
  ];
  const shownLv = id => preview.mix >= 0 ? (MIXES[preview.mix][id] ?? 1) : preview.lv != null ? preview.lv : lv(id);
  const demoOn = () => preview.lv != null || preview.mix >= 0;
  const resName = (k, n = 2) => k === 'gold' ? T('Or', 'Gold') : matName(k, n);
  const have = k => k === 'gold' ? goldN() : matN(k);
  const fmt = n => Math.round(n).toLocaleString(LOC());
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const busy = {id: ''};

  /* ---------- Carte ---------- */
  /* 12.59.0 : objectif guidé tant que Forge, Refuge et Alchimiste ne sont pas bâtis (ce que coûte le prochain, ce qu'on a déjà) */
  const GOALS = ['forge', 'refuge', 'alchemy'];
  function goalBar() {
    const id = GOALS.find(k => !(lv(k) >= 1)); if (!id) return '';
    const c = check(id); if (!c) return '';
    const parts = [['gold', c.cost.gold], ...Object.entries(c.cost.mats)].filter(([, n]) => n > 0)
      .map(([k, n]) => { const h = have(k); return `<span>${resIc(k, 13)}${fmt(n)}<i class="${h >= n ? 'ok' : 'no'}">${fmt(h)}</i></span>`; }).join('');
    return `<button class="vlgoal${c.ok ? ' ready' : ''}" data-act="vl-open" data-id="${id}"><b>${c.ok ? T(`Tu peux bâtir : ${name(id)}`, `Ready to build: ${name(id)}`) : T(`Objectif : bâtir ${({forge: 'la Forge', refuge: 'le Refuge', alchemy: 'l’Alchimiste'})[id]}`, `Goal: build the ${name(id)}`)}</b><span class="vlgp">${parts}</span></button>`;
  }
  /* 12.61.0 : la bourse se met à jour partout (carte, intérieurs, panneaux) ; un chiffre qui change fait un petit rebond, rouge s'il baisse */
  function resSync() {
    document.querySelectorAll('[data-vlres]').forEach(b => { const t = fmt(have(b.dataset.vlres)); if (b.textContent === t) return;
      const down = (+String(t).replace(/\D/g, '') || 0) < (+b.textContent.replace(/\D/g, '') || 0); b.textContent = t;
      const p = b.parentElement; if (p) { p.classList.remove('up', 'dn'); void p.offsetWidth; p.classList.add(down ? 'dn' : 'up'); setTimeout(() => p.classList.remove('up', 'dn'), 700); } });
  }
  function resBar() {
    return `<div class="vlres" role="list" aria-label="${T('Ressources', 'Resources')}">${RES.map(([k]) => `<button class="vlr" role="listitem" data-act="vl-res" data-k="${k}" aria-label="${esc(resName(k))}">${resIc(k, 15)}<b data-vlres="${k}">${fmt(have(k))}</b></button>`).join('')}</div>`;
  }
  /* 12.62.0 : toucher une ressource dit ce que c'est et d'où elle vient (comme dans les jeux mobiles) */
  const RES_HOW = {
    gold: ['Séances, coffres, quêtes, Donjon et raid. Sert à tout acheter.', 'Workouts, chests, quests, Dungeon and raid. Buys everything.'],
    ore: ['Surtout la musculation ; un peu par les autres activités, les coffres et le Donjon. Pour la Forge.', 'Mostly strength training; a little from other activities, chests and the Dungeon. For the Forge.'],
    wood: ['Surtout le cardio ; un peu par les autres activités, les coffres et le Donjon. Pour construire.', 'Mostly cardio; a little from other activities, chests and the Dungeon. For building.'],
    herb: ['Surtout les étirements et la méditation ; un peu par les autres activités, les coffres et le Donjon. Pour les potions et les bénédictions.', 'Mostly stretching and meditation; a little from other activities, chests and the Dungeon. For potions and blessings.'],
    soulStone: ['Butin du raid de guilde. Pour replacer tes points au Sanctuaire, déplacer tes points vers une autre classe et maudire un objet au Cercle rituel.', 'Guild raid loot. To respec at the Sanctuary, move your points to another class and curse an item at the Ritual circle.'],
    raidCore: ['Un par boss de raid vaincu. Pour les niveaux 4 et 5 du Monument, la fabrication Épique et l’éveil adulte d’un familier.', 'One per raid boss defeated. For Monument levels 4 and 5, Epic crafting and a familiar’s adult awakening.'],
    bossEss: ['Gagnée en battant le Boss d’une descente au Donjon. Pour forger un Légendaire garanti.', 'Earned by beating the Boss of a Dungeon run. To forge a guaranteed Legendary.']
  };
  function resInfo(k) {
    if (!RES_HOW[k]) return;
    modal(`<div class="vlhd">${resIc(k, 22)}<h2>${esc(cap(resName(k)))}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div><p style="font-size:26px;font-weight:800;margin:4px 0 8px">${fmt(have(k))}</p><p class="muted" style="margin:0 0 12px">${T(...RES_HOW[k])}</p>`);
  }
  /* Bouton grisé touché : dit ce qu'il manque et fait trembler la bourse */
  function missTap(e) {
    const box = e.target.closest && e.target.closest('.vlin'); if (!box || e.target.closest('button:not([disabled])')) return;
    const bt = [...box.querySelectorAll('button[disabled]')].find(x => { const r = x.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }); if (!bt) return;
    const ms = [...bt.querySelectorAll('.vlno')]; if (!ms.length) return;
    toast(T('Il te manque ', 'You need ') + ms.map(x => `${fmt(+x.dataset.m)} ${resName(x.dataset.k, +x.dataset.m)}`).join(', ') + T('', ' more'));
    ms.forEach(x => { const r = document.querySelector(`#vlst [data-vlres="${x.dataset.k}"]`), q = r && r.parentElement; if (q) { q.classList.remove('up', 'dn'); void q.offsetWidth; q.classList.add('dn'); setTimeout(() => q.classList.remove('dn'), 700); } });
    try { haptic && haptic(12); } catch (er) {}
  }
  try { document.addEventListener('click', missTap); } catch (e) {}
  /* 12.190.0 (demande du propriétaire) : garder le doigt sur un bâtiment de la carte = sa fiche d'amélioration ; un toucher court y entre comme avant */
  try {
    let lp = null, lpT = 0; const stop = () => { if (lp) { clearTimeout(lp.tm); lp = null; } };
    const hit = e => e.target && e.target.closest ? e.target.closest('.vlhit[data-id], .vlpin[data-id]') : null;
    document.addEventListener('pointerdown', e => { stop(); const b = hit(e); if (!b || !V2.VB[b.dataset.id] || (e.pointerType === 'mouse' && e.button)) return; const id = b.dataset.id;
      lp = {x: e.clientX, y: e.clientY, tm: setTimeout(() => { lp = null; if (cur().v !== 'village' || modals.length || busy.id) return; lpT = Date.now(); try { if (navigator.vibrate) navigator.vibrate(25); } catch (x) {} buildSheet(id); }, 450)}; });
    document.addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) stop(); });
    ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { stop(); if (lpT) lpT = Date.now(); }));
    window.addEventListener('click', e => { if (lpT && Date.now() - lpT < 400) { e.preventDefault(); e.stopImmediatePropagation(); } lpT = 0; }, true); /* le relâchement ne doit ni entrer ni toucher la fiche */
    document.addEventListener('contextmenu', e => { if (hit(e) || lpT) e.preventDefault(); });
  } catch (e) {}
  const lyr = (id, L, th = theme()) => L >= 1 ? `<img class="vlly" data-ly="${id}" data-lv="${L}" src="${layer(id, L, th)}" alt="" draggable="false" decoding="async" style="z-index:${MAN[id].z};${boxCss(id)}">` : '';
  /* Zone cliquable autour du bâtiment (+ voile s'il est encore à construire) */
  function hit(id) {
    const L = shownLv(id), h = HIT[id];
    return `<button class="vlhit" data-act="vl-open" data-id="${id}" data-lv="${L}" style="left:${h[0]}%;top:${h[1]}%;width:${h[2]}%;height:${h[3]}%;z-index:${10 + MAN[id].z}" aria-label="${esc(name(id))}, ${L ? T(`niveau ${L}`, `level ${L}`) : T('à construire', 'to build')}"></button>`;
  }
  /* Repère : petite pilule nom court + niveau, au point du manifeste */
  function pin(id) {
    const L = shownLv(id), c = check(id), p = MAN[id].pin, up = !demoOn() && !!(c && c.ok);
    return `<button class="vlpin${L ? '' : ' ruin'}${up ? ' up' : ''}" data-act="vl-open" data-id="${id}" data-tag="${id}" style="left:${p.x}%;top:${p.y}%" tabindex="-1" aria-hidden="true"><b>${esc(T(...SHORT[id]))}</b><i>${L ? T(`Niv. ${L}`, `Lv. ${L}`) : `${ic('hammer', 10)} ${T('Construire', 'Build')}`}</i>${up ? '<span class="vlup"></span>' : ''}${todoDot(id)}</button>`;
  }
  /* 3.0b : l'étal de Barnabé, sans bâtiment, sur le chemin entre la Maison et le Refuge */
  /* Tout ce qui était dans l'onglet Guilde (statut, Donjon, raid, guilde, quêtes, familier, classement, collection) s'affiche sous la carte */
  const hub = () => { if (typeof vGuild !== 'function') return ''; try { return `<div class="vlhub">${vGuild()}</div>`; } catch (e) { return ''; } };
  /* 12.63.0 : le bouton « jouer » des jeux mobiles, toujours sous le pouce : Donjon (Clés, run en cours) */
  function playBtn() {
    try {
      if (demoOn() || typeof RogueUI !== 'object' || !RogueUI.status) return '';
      const d = RogueUI.status(), go = !d.lock && (d.run || d.keys > 0);
      const sub = d.lock ? T(`Niveau ${d.lock}`, `Level ${d.lock}`) : d.run ? T(`Reprendre · Prof. ${d.run}`, `Resume · Depth ${d.run}`) : d.keys ? T(`${d.keys} Clé${d.keys > 1 ? 's' : ''}`, `${d.keys} Key${d.keys === 1 ? '' : 's'}`) : T('1 Clé par séance', '1 Key per workout');
      return `<button class="vlplay${go ? ' go' : ''}" data-act="rogue" aria-label="${T('Donjon', 'Dungeon')}, ${sub}">${ic(d.lock ? 'lock' : 'swords', 22)}<span><b>${T('Donjon', 'Dungeon')}</b><small>${sub}</small></span></button>`;
    } catch (e) { return ''; }
  }
  /* 12.62.0 : point rouge sur un lieu où quelque chose attend (nouveau stock, rituel prêt, message de guilde) */
  const todoDot = id => { try { return !demoOn() && typeof Interiors === 'object' && Interiors.todo(id) ? '<span class="vldot"></span>' : ''; } catch (e) { return ''; } };
  /* 12.122.0 : écran large (téléphone pliant ouvert) : la carte prend toute la largeur et défile de haut en bas. Distance au bas gardée d'un rendu à l'autre ; au départ, le bas (Maison, Donjon) */
  let scrB = 0, scrO = null;
  function scrStart() {
    const z = document.querySelector('#app .vlscr'); if (!z) return;
    const put = () => { z.scrollTop = z.scrollHeight - z.clientHeight - scrB * z.clientWidth; };
    let w = z.clientWidth, h = z.clientHeight; put();
    z.addEventListener('scroll', () => { if (z.clientWidth === w && z.clientHeight === h) scrB = Math.max(0, z.scrollHeight - z.clientHeight - z.scrollTop) / (w || 1); }, {passive: true});
    if (scrO) scrO.disconnect(); if (typeof ResizeObserver !== 'function') return;
    scrO = new ResizeObserver(() => { if (z.clientWidth === w && z.clientHeight === h) return; w = z.clientWidth; h = z.clientHeight; put(); }); scrO.observe(z);
  }
  const barnPin = () => `<button class="vlpin barn" data-act="vl-open" data-id="barnabe" style="left:50%;top:84%" aria-label="${T('Étal de Barnabé', 'Barnabé’s stall')}"><b>Barnabé</b><i>${ic('store', 10)} ${T('Étal', 'Stall')}</i>${todoDot('barnabe')}</button>`;
  function view() {
    css();
    if (!GAME()) return `<div class="card"><p>${T('Le Village fait partie du mode Carnet + Aventure.', 'The Village is part of the Log + Adventure mode.')}</p></div>`;
    if (typeof firstTip === 'function') firstTip('village'); /* 12.56.0 */
    if (S.village && !(S.village.house >= 1)) { S.village.house = 1; saveLocal(); } /* 12.57.0 : tout aventurier commence avec sa Maison (Miroir, équipement, coffre) */
    const ready = ORDER.filter(id => { const c = check(id); return c && c.ok; }).length;
    if (!S.settings.lab) Object.assign(preview, {lv: null, mix: -1, amb: 'auto', season: 'auto', anim: null});
    const th = theme(); watch(); requestAnimationFrame(fxStart); requestAnimationFrame(scrStart); requestAnimationFrame(() => { if (cur().v === 'village' && window.scrollY) window.scrollTo(0, 0); }); /* 12.46.0 : carte verrouillée */
    return `<div class="vlw"><div class="vltop">${resBar()}${goalBar()}${S.settings.lab ? devBar() : ''}</div><div class="vlbox"><div class="vlscr"><div class="vlmap" data-theme="${th}"><img class="vlbg" src="${THEMES[th].base}" alt="" draggable="false" decoding="async">${ORDER.map(id => lyr(id, shownLv(id), th)).join('')}${fxOn() ? '<canvas class="vlfx" aria-hidden="true"></canvas>' : ''}${ORDER.map(hit).join('')}${ORDER.map(pin).join('')}${barnPin()}</div></div>${playBtn()}
      </div></div>`;
  }
  /* Mode test (Réglages, 7 touches sur la version) : tous les bâtiments à un niveau, ou un mélange, et rejouer le chantier, sans toucher au compte */
  function devBar() {
    const b = (l, t) => `<button data-act="vl-dev" data-l="${l}" class="${(l === 'r' ? !demoOn() : preview.mix < 0 && preview.lv === l) ? 'on' : ''}">${t}</button>`;
    return `<div class="vldev" role="toolbar" aria-label="${T('Aperçu du mode test', 'Test mode preview')}"><div>${b('r', T('Réel', 'Real'))}${LEVELS.map(l => b(l, T(`Niv. ${l}`, `Lv. ${l}`))).join('')}<button data-act="vl-dev" data-l="mix" class="${preview.mix >= 0 ? 'on' : ''}">${preview.mix >= 0 ? `Mix ${preview.mix + 1}/${MIXES.length}` : 'Mix'}</button><button data-act="vl-devanim" aria-label="${T('Rejouer le chantier', 'Replay the building work')}">${ic('hammer', 13)}</button></div><div>${['auto', 'day', 'night'].map(a => `<button data-act="vl-dev" data-amb="${a}" class="${preview.amb === a ? 'on' : ''}">${{auto: 'Auto', day: T('Jour', 'Day'), night: T('Nuit', 'Night')}[a]}</button>`).join('')}<button data-act="vl-dev" data-anim="1" class="${fxOn() ? 'on' : ''}">Anim: ${fxOn() ? 'ON' : 'OFF'}</button></div><div>${['auto', ...SEASONS].map(a => `<button data-act="vl-dev" data-season="${a}" class="${preview.season === a ? 'on' : ''}">${{auto: 'Auto', spring: T('Printemps', 'Spring'), summer: T('Été', 'Summer'), autumn: T('Automne', 'Autumn'), winter: T('Hiver', 'Winter')}[a]}</button>`).join('')}</div></div>`;
  }
  /* Changement de thème (Jour ↔ Nuit, saison) : l'ancienne image s'efface en fondu par-dessus la nouvelle (jamais d'écran vide) */
  function swapTheme() {
    const old = document.querySelector('#app .vlmap'); if (!old) { render(); return; }
    const ghost = document.createElement('div'); ghost.className = 'vlfade';
    old.querySelectorAll('.vlbg, .vlly').forEach(im => { const c = im.cloneNode(); c.classList.remove('vlin', 'vlflash', 'vlwork'); ghost.appendChild(c); });
    render();
    const map = document.querySelector('#app .vlmap'); if (!map) return;
    map.appendChild(ghost);
    requestAnimationFrame(() => requestAnimationFrame(() => ghost.classList.add('out')));
    setTimeout(() => ghost.remove(), 700);
  }
  /* En mode Auto, la carte passe d'elle-même au thème de l'heure (vérifié chaque minute, seulement quand le Village est affiché) */
  let clock = 0;
  function watch() {
    if (clock) return;
    clock = setInterval(() => {
      const map = document.querySelector('#app .vlmap');
      if (!map || cur().v !== 'village') { clearInterval(clock); clock = 0; return; }
      if (!busy.id && !document.querySelector('.modal') && map.dataset.theme !== theme()) swapTheme();
    }, 60e3);
  }
  /* 12.46.0 : la carte est verrouillée (pas de défilement) ; le contenu de l'ancien onglet Guilde s'ouvre par le bouton Aventure de l'en-tête */
  const header = () => `<button class="hbtn" data-act="go" data-v="guild" aria-label="${T('Aventure', 'Adventure')}">${ic('swords', 22)}</button>` + ib(T('Le Village', 'The Village'), T(
    'Chaque bâtiment a 5 niveaux. Construire coûte de l’Or et des matériaux : éclats de forge (musculation), bois (cardio) et herbes (étirements, méditation). Les niveaux 4 et 5 du Monument demandent aussi des Cœurs de raid, gagnés quand ta guilde bat le boss du raid. Touche un bâtiment pour entrer.',
    'Each building has 5 levels. Building costs Gold and materials: forge shards (lifting), wood (cardio) and herbs (stretching, meditation). Monument levels 4 and 5 also need Raid cores, earned when your guild beats the raid boss. Tap a building to go inside.'));

  /* ---------- Ambiance animée (12.22.0, eau affinée en 12.22.1) : un <canvas> léger au-dessus des calques (z 10), sous les repères (z 20) ----------
     Eau en toutes saisons, neige en hiver, feuilles en automne. Coordonnées en fraction de la carte (0 à 1), mesurées sur les scènes (toutes alignées).
     L'eau est dessinée à part puis découpée par water_mask_r{niveau du Refuge}.webp (pixels d'eau à tous les niveaux + rivière visible à ce niveau du Refuge,
     bords fondus) : rien ne déborde sur la roche, l'herbe, les chemins ni le toit du Refuge.
     Boucle arrêtée hors du Village ou écran caché. */
  const WMASK = l => `assets/village/layers/water_mask_r${l}.webp`;
  /* Chutes (x0, x1, y0, y1), courant vers le bas */
  const FALLS = [[.508, .567, .386, .446], [.553, .598, .484, .511], [.4, .437, .673, .709]];
  /* Bassins et rivière (x0, x1, y0, y1, vitesse x, vitesse y) : le courant suit la pente */
  const POOLS = [[.5, .59, .432, .456, .004, 0], [.553, .6, .5, .512, .003, .001], [.4, .44, .698, .71, .002, .001], [.52, .99, .748, .8, .008, .0015]];
  const LEAF = ['#e3a02b', '#d9711c', '#b5481b', '#c98b2e', '#8f3b17'];
  const FX = {raf: 0, cv: null, ctx: null, ro: null, p: [], th: '', w: 0, h: 0, last: 0, frames: 0, wc: null, mask: null, masks: {}};
  const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const fxOn = () => preview.anim != null ? preview.anim : !reduced();
  const rnd = (a, b) => a + Math.random() * (b - a);
  function fxSize() {
    const cv = FX.cv; if (!cv) return;
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    FX.w = r.width; FX.h = r.height;
    const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    FX.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!FX.wc) FX.wc = document.createElement('canvas');
    if (FX.wc.width !== W || FX.wc.height !== H) { FX.wc.width = W; FX.wc.height = H; }
    FX.wc.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  /* Particules : w = filet d'eau qui descend, o = écume douce au pied d'une chute, g = reflet qui suit le courant, n = flocon, f = feuille */
  function fxSeed() {
    const th = FX.th, se = th.includes('-') ? th.split('-')[0] : 'summer', P = [];
    FALLS.forEach((f, e) => { for (let i = 0; i < (e ? 8 : 14); i++) P.push({k: 'w', e, x: rnd(f[0], f[1]), y: rnd(f[2] - .01, f[3]), v: rnd(.03, .05), len: rnd(.01, .02), wd: rnd(1, 2.2), a: rnd(.55, 1)}); });
    FALLS.forEach((f, e) => { for (let i = 0; i < (e ? 3 : 5); i++) P.push({k: 'o', x: rnd(f[0], f[1]), y: f[3] + rnd(-.004, .004), r: rnd(2.5, 5), ph: rnd(0, 6.3), sp: rnd(.6, 1.2), dx: rnd(-.002, .002)}); });
    POOLS.forEach((q, e) => { for (let i = 0; i < (e === 3 ? 22 : 4); i++) P.push({k: 'g', e, x: rnd(q[0], q[1]), y: rnd(q[2], q[3]), l: rnd(.006, .014), ph: rnd(0, 6.3), sp: rnd(.5, 1.1)}); });
    if (se === 'winter') [[60, .6, .022], [38, 1, .034], [20, 1.5, .05]].forEach(([n, z, v]) => { for (let i = 0; i < n; i++) P.push({k: 'n', x: Math.random(), y: Math.random(), z, v: v * rnd(.8, 1.2), ph: rnd(0, 6.3), sw: rnd(.4, 1.1)}); });
    if (se === 'autumn') for (let i = 0; i < 22; i++) P.push({k: 'f', x: Math.random(), y: Math.random(), v: rnd(.028, .05), ph: rnd(0, 6.3), sw: rnd(.6, 1.4), r: rnd(0, 6.3), spin: rnd(-2.2, 2.2), s: rnd(3.5, 6.5), c: LEAF[i % LEAF.length]});
    FX.p = P;
  }
  /* Eau : tout à faible opacité, dégradés aux deux bouts, puis découpe par le masque (bords fondus) */
  function fxWater(dt, t, W, H, night, winter) {
    const m = FX.mask; if (!FX.wc || !m || !m.complete || !m.naturalWidth) return;
    const c = FX.wc.getContext('2d'), rgb = night ? '186,198,222' : winter ? '214,231,248' : '232,243,250', k = night ? .5 : winter ? .85 : 1;
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.lineCap = 'round';
    for (const p of FX.p) {
      if (p.k === 'w') {
        const f = FALLS[p.e]; p.y += p.v * dt;
        if (p.y - p.len > f[3]) { p.y = f[2] - rnd(0, .01); p.x = rnd(f[0], f[1]); }
        const x = (p.x + Math.sin(t * .7 + p.y * 60) * .0012) * W, y0 = (p.y - p.len) * H, y1 = p.y * H, a = .22 * k * p.a;
        const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.6, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
        c.strokeStyle = g; c.lineWidth = p.wd; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
      } else if (p.k === 'o') {
        const a = (.06 + .06 * (Math.sin(t * p.sp + p.ph) + 1) / 2) * k, x = (p.x + Math.sin(t * .4 + p.ph) * p.dx * 4) * W, y = p.y * H, r = p.r * (1 + .15 * Math.sin(t * p.sp * .7 + p.ph));
        const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
      } else if (p.k === 'g') {
        const q = POOLS[p.e]; p.x += q[4] * dt; p.y += q[5] * dt;
        if (p.x > q[1] || p.y > q[3]) { p.x = q[0] + rnd(0, (q[1] - q[0]) * .3); p.y = rnd(q[2], q[3]); }
        const a = Math.max(0, Math.sin(t * p.sp + p.ph)) * .16 * k; if (a < .01) continue;
        const x0 = p.x * W, x1 = (p.x + p.l) * W, y = p.y * H, dy = q[5] / (q[4] || 1) * p.l * W;
        const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.5, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
        c.strokeStyle = g; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y + dy); c.stroke();
      }
    }
    c.globalCompositeOperation = 'destination-in'; c.drawImage(m, 0, 0, W, H); c.globalCompositeOperation = 'source-over';
    FX.ctx.drawImage(FX.wc, 0, 0, W, H);
  }
  function fxDraw(dt, t) {
    const c = FX.ctx, W = FX.w, H = FX.h, th = FX.th, night = th.endsWith('night'), winter = th.startsWith('winter');
    if (!W || !H) return;
    c.clearRect(0, 0, W, H);
    fxWater(dt, t, W, H, night, winter);
    for (const p of FX.p) {
      if (p.k === 'n') {
        p.y += p.v * dt; p.x += Math.sin(t * p.sw + p.ph) * .006 * p.z * dt;
        if (p.y > 1.02) { p.y = -.02; p.x = Math.random(); }
        c.fillStyle = `rgba(255,255,255,${(night ? .6 : .9) * (.55 + p.z * .3)})`; c.strokeStyle = 'rgba(90,115,150,.28)'; c.lineWidth = .6; c.beginPath(); c.arc(p.x * W, p.y * H, p.z * 1.7, 0, 6.3); c.fill(); c.stroke();
      } else if (p.k === 'f') {
        p.y += p.v * dt; p.x += Math.sin(t * p.sw + p.ph) * .025 * dt; p.r += p.spin * dt;
        if (p.y > 1.03) { p.y = -.03; p.x = Math.random(); }
        c.save(); c.translate(p.x * W, p.y * H); c.rotate(p.r); c.scale(1, .35 + .65 * Math.abs(Math.cos(t * p.sw * 1.7 + p.ph)));
        c.globalAlpha = night ? .6 : .95; c.fillStyle = p.c;
        c.beginPath(); c.moveTo(-p.s, 0); c.quadraticCurveTo(0, -p.s * .7, p.s, 0); c.quadraticCurveTo(0, p.s * .7, -p.s, 0); c.fill(); c.restore();
      }
    }
    FX.frames++;
  }
  function fxTick(t) {
    FX.raf = 0;
    const cv = FX.cv;
    if (!cv || !cv.isConnected) { fxStop(); return; }
    if (document.hidden || cur().v !== 'village') return;
    const dt = FX.last ? Math.min(.05, (t - FX.last) / 1000) : .016; FX.last = t;
    fxDraw(dt, t / 1000);
    FX.raf = requestAnimationFrame(fxTick);
  }
  function fxStop() { if (FX.raf) cancelAnimationFrame(FX.raf); FX.raf = 0; if (FX.ro) FX.ro.disconnect(); FX.ro = null; FX.cv = null; }
  function fxStart() {
    const cv = document.querySelector('#app .vlmap .vlfx');
    if (!cv) { fxStop(); return; }
    if (FX.cv !== cv) {
      fxStop(); FX.cv = cv; FX.ctx = cv.getContext('2d');
      if (window.ResizeObserver) { FX.ro = new ResizeObserver(fxSize); FX.ro.observe(cv); }
      fxSize();
    }
    const rl = Math.max(0, Math.min(5, shownLv('refuge') | 0));
    if (!FX.masks[rl]) { const m = new Image(); m.decoding = 'async'; m.src = WMASK(rl); FX.masks[rl] = m; }
    FX.mask = FX.masks[rl];
    const th = cv.parentNode.dataset.theme;
    if (th !== FX.th) { FX.th = th; fxSeed(); }
    if (!FX.raf && !document.hidden && cur().v === 'village') { FX.last = 0; FX.raf = requestAnimationFrame(fxTick); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (FX.raf) cancelAnimationFrame(FX.raf); FX.raf = 0; } else fxStart(); });

  /* ---------- Construction ---------- */
  function costRows(cost) {
    const rows = [['gold', cost.gold], ...Object.entries(cost.mats), ...(cost.raidCore ? [['raidCore', cost.raidCore]] : [])];
    return `<div class="vlcost">${rows.map(([k, n]) => { const ok = have(k) >= n; return `<div class="vlci${ok ? '' : ' no'}">${resIc(k, 18)}<span>${esc(cap(resName(k, n)))}</span><b>${fmt(n)}<small class="${ok ? 'ok' : 'no'}">${T(`tu as ${fmt(have(k))}`, `you have ${fmt(have(k))}`)}</small></b></div>`; }).join('')}</div>`;
  }
  function buildSheet(id) {
    const c = check(id); if (!c) return;
    if (c.maxed) { modal(`<div class="vlhd">${ic(ICON[id], 22)}<h2>${esc(name(id))}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div><p>${T('Niveau maximal atteint.', 'Maximum level reached.')}</p>`); return; }
    const ben = V2.BEN[id][c.next];
    modal(`<div class="vlhd">${ic(ICON[id], 22)}<h2>${c.lvl ? T(`Améliorer : ${esc(name(id))}`, `Upgrade: ${esc(name(id))}`) : T(`Construire : ${esc(name(id))}`, `Build: ${esc(name(id))}`)}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
      <div class="vlnext">${pic(id, c.next, 'vlnimg')}<div><div class="small muted">${c.lvl ? T(`Niveau ${c.lvl} → ${c.next}`, `Level ${c.lvl} → ${c.next}`) : T('Niveau 1', 'Level 1')}</div><b>${esc(T(ben[0], ben[1]))}</b></div></div>
      <h3 class="vlh3">${T('Coût', 'Cost')}</h3>${costRows(c.cost)}
      ${c.ok ? '' : `<p class="small muted" style="margin:10px 0 0">${missText(c)}</p>`}
      <button class="btn primary block" style="margin-top:12px" data-act="vl-build" data-id="${id}" ${c.ok ? '' : 'disabled'}>${ic('hammer', 16)} ${c.lvl ? T(`Améliorer au niveau ${c.next}`, `Upgrade to level ${c.next}`) : T('Construire', 'Build')}</button>`, {id: 'vlb'});
  }
  function missText(c) {
    const parts = Object.entries(c.lack).map(([k, n]) => `${fmt(n)} ${resName(k, n)}`);
    if (!c.heroOk) parts.push(T(`héros niveau ${c.cost.hero}`, `hero level ${c.cost.hero}`));
    return T(`Il te manque : ${parts.join(', ')}.`, `You still need: ${parts.join(', ')}.`);
  }
  function doBuild(id) {
    if (busy.id) return;
    goldN();
    const r = V2.build(S, id, {heroLevel: heroLv(), gold: goldN()});
    if (!r) { toast(T('Il manque encore quelque chose.', 'Something is still missing.')); return; }
    RC = {}; DV++; save();
    closeAll();
    if (cur().v !== 'village' || stack.length > 1) { setRoot('village'); render(); }
    animate(id, r.lvl);
  }
  function animate(id, L, demo = false) {
    const zone = document.querySelector(`#app .vlhit[data-id="${id}"]`), map = document.querySelector('#app .vlmap'), still = compStill();
    const done = () => {
      busy.id = '';
      const ben = V2.BEN[id][L];
      try { sfx('victory'); } catch (e) {} confetti(L >= 4 ? 160 : 90);
      modal(`<div class="vldone">${pic(id, L, 'vldimg')}<div class="sysh">[ ${L === 1 ? T('CONSTRUIT', 'BUILT') : T('AMÉLIORÉ', 'UPGRADED')} ]</div><h2>${esc(name(id))} · ${T(`niveau ${L}`, `level ${L}`)}</h2>
        <p>${T('Débloqué', 'Unlocked')} : <b>${esc(T(...ben))}</b></p>${demo ? `<p class="small muted">${T('Aperçu du mode test : ton compte n’a pas changé.', 'Test mode preview: your account did not change.')}</p><button class="btn block" data-act="close">${T('Fermer', 'Close')}</button>` : `<div class="grid2"><button class="btn" data-act="close">${T('Fermer', 'Close')}</button><button class="btn primary" data-act="vl-open" data-id="${id}">${T('Entrer', 'Go inside')}</button></div>`}</div>`, {onclose: () => { if (cur().v === 'village') render(); }});
      if (!demo) notice(T(`${name(id)} : niveau ${L}`, `${name(id)}: level ${L}`));
    };
    if (!zone || !map || still) { done(); return; }
    busy.id = id;
    const old = map.querySelector(`.vlly[data-ly="${id}"]`);
    zone.classList.add('vlwork'); if (old) old.classList.add('vlwork');
    zone.insertAdjacentHTML('beforeend', `<span class="vlscaf" aria-hidden="true">${'<i></i>'.repeat(8)}<span class="vlbar"><b></b></span><span class="vlham">${ic('hammer', 22)}</span></span>`);
    try { sfx('hammer'); setTimeout(() => sfx('hammer'), 520); setTimeout(() => sfx('hammer'), 1040); } catch (e) {}
    setTimeout(() => {
      const sc = zone.querySelector('.vlscaf'); if (sc) sc.remove();
      zone.classList.remove('vlwork'); zone.dataset.lv = L;
      if (L >= 1) {
        /* le nouveau calque apparaît en fondu par-dessus l'ancien, puis l'ancien s'en va */
        map.insertAdjacentHTML('beforeend', lyr(id, L).replace('class="vlly"', 'class="vlly vlin"'));
        const nu = map.querySelector(`.vlly.vlin[data-ly="${id}"]`);
        const show = () => { requestAnimationFrame(() => { nu.classList.remove('vlin'); nu.classList.add('vlflash'); }); setTimeout(() => { if (old) old.remove(); nu.classList.remove('vlflash'); }, 900); };
        if (nu.complete) show(); else { nu.onload = show; nu.onerror = show; }
      } else if (old) old.remove();
      const tg = document.querySelector(`#app .vlpin[data-tag="${id}"]`); if (tg) { tg.classList.remove('ruin', 'up'); const i = tg.querySelector('i'); if (i) i.textContent = T(`Niv. ${L}`, `Lv. ${L}`); const u = tg.querySelector('.vlup'); if (u) u.remove(); }
      resSync();
      setTimeout(done, 950);
    }, 1600);
  }

  /* ---------- Intérieurs (3.0b) : chaque bâtiment s'ouvre en vue plein écran (interiors.js) ; ses postes affichent les sections ci-dessous ---------- */
  /* Phase 3.5 : la pièce rare de Barnabé (1 objet Rare ou mieux par semaine) */
  function barnabe() {
    const wk = wkKey(new Date()), o = V2.barnabeItem(wk, heroLv()), sold = S.bshop && S.bshop.w === wk && S.bshop.b, full = !roomFor('g') && !!(S.inv && S.inv.equipped && S.inv.equipped[V2.slotOf(o.it)]), ok = afford(o.price) && !full;
    const it = row(gArt(o.it, 44), `${esc(Gear.name(o.it))} ${Gear.tag(o.it)}`, esc([Gear.typeLine(o.it), ...Gear.fxLines(o.it)].join(' · ')), sold ? `<span class="small muted">${T('Acheté', 'Bought')}</span>` : `<button class="btn sm${ok ? ' primary' : ''}" data-act="vl-bbuy" ${ok ? '' : 'disabled'}>${costTxt(o.price)}</button>`, true);
    return {rare: sec(T('Pièce rare de la semaine', 'This week’s rare find'), `<p class="small muted vlp0">${T('« Trouvé au bout du monde, garanti Rare ou mieux. Un seul exemplaire, et je repars lundi. »', '“Found at the end of the world, Rare or better guaranteed. Only one, and I leave on Monday.”')}</p>${it}`, 'sparkles')};
  }
  const BUILD_FN = {house, forge, alchemy, runes, sanctuary, refuge, monument, barnabe};
  const station = (id, k) => { const f = BUILD_FN[id]; if (!f) return ''; const o = f(); return o[k] || ''; };
  function open(id) {
    if (busy.id || (!V2.VB[id] && id !== 'barnabe')) return;
    /* 12.104.0 : un bâtiment pas encore construit ne se visite pas : on propose de le construire (le mode test garde l'entrée libre) */
    if (V2.VB[id] && !lv(id) && !S.settings.lab) { if (cur().v === 'vint') { setRoot('village'); render(); } buildSheet(id); return; }
    if (cur().v === 'vint' && cur().k === id) { render(); return; }
    go('vint', {k: id});
  }
  function rePanel(id) {
    const st = document.getElementById('vlst'), el = document.getElementById('vlp');
    if (st) { const box = st.querySelector('[data-vlin]'); if (box) { box.innerHTML = station(box.dataset.vlin, box.dataset.st); try { iconize(box); } catch (e) {} } }
    else if (el) { el.innerHTML = panel(id); try { iconize(el); } catch (e) {} }
    if (cur().v === 'vint') { const y = scrollY, was = {}; document.querySelectorAll('#app [data-vlres]').forEach(b => { was[b.dataset.vlres] = b.textContent; }); render(); window.scrollTo(0, y); document.querySelectorAll('#app [data-vlres]').forEach(b => { if (was[b.dataset.vlres] != null) b.textContent = was[b.dataset.vlres]; }); }
    resSync(); }
  function panel(id) {
    const L = lv(id), c = check(id);
    const top = `<div class="vlhd">${ic(ICON[id], 22)}<h2>${esc(name(id))} <span class="vllv">${T(`Niv. ${L}`, `Lv. ${L}`)}</span></h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
      <div class="vlpimg">${pic(id, L)}</div>
      ${c.maxed ? '' : `<button class="btn block vlupb${c.ok ? ' primary' : ''}" data-act="vl-up" data-id="${id}">${ic('upc', 16)} ${T(`Niveau ${c.next} : ${V2.BEN[id][c.next][0]}`, `Level ${c.next}: ${V2.BEN[id][c.next][1]}`)}</button>`}`;
    return top + `<div class="vlin" data-vlin="${id}">${Object.values(BUILD_FN[id]()).join('')}</div>`;
  }
  const sec = (title, body, icon) => `<div class="vlsec"><h3 class="vlh3">${icon ? ic(icon, 16) + ' ' : ''}${title}</h3>${body}</div>`;
  const row = (art, title, sub, right = '', wrap = false) => `<div class="vlrow${wrap ? ' wrap' : ''}">${art}<div class="vlrt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`;
  const art = (icon, sz = 40) => `<span class="vlart" style="width:${sz}px;height:${sz}px">${ic(icon, Math.round(sz * .55))}</span>`;
  const afford = p => Object.entries(p).every(([k, n]) => have(k) >= n);
  function pay(p) { for (const [k, n] of Object.entries(p)) { if (!(n > 0)) continue; if (k === 'gold') S.gold = goldN() - n; else matAdd(k, -n); } }
  /* Phase 3 : objets (gear.js) */
  const gArt = (it, sz = 36) => Gear.art(it, sz);
  /* 12.62.0 : la part du prix qu'on ne peut pas payer est en rouge (data-m = ce qu'il manque, lu par le toucher d'un bouton grisé) */
  const costTxt = c => Object.entries(c).filter(([, n]) => n > 0).map(([k, n]) => { const m = n - have(k); return `<span class="vlpr${m > 0 ? ' vlno' : ''}"${m > 0 ? ` data-k="${k}" data-m="${Math.ceil(m)}"` : ''}>${fmt(n)} ${k === 'gold' ? goldIc(12) : resIc(k, 12)}</span>`; }).join(' ');
  const odds = w => { const tot = w.reduce((x, y) => x + y, 0); return w.map((v, r) => v ? `<span style="color:${V2.RAR[r].c}">${esc(T(...V2.RAR[r].n))} ${Math.round(v / tot * 100)} %</span>` : '').filter(Boolean).join(' · '); };
  let craftSel = 'heavy';
  const CRAFTS = [...V2.WTYPES.map(t => ['weapon', t]), ['armor', ''], ['ring', '']];
  const craftName = (slot, t) => slot === 'weapon' ? T(...V2.WTYPE[t].g) : slot === 'armor' ? T('Armure', 'Armor') : T('Anneau', 'Ring');
  const craftIc = (slot, t) => slot === 'weapon' ? V2.WTYPE[t].ic : slot === 'armor' ? 'shield' : 'ring';

  /* Maison : stockage, équipement actif, builds */
  function house() {
    const F = V2.fx(S), w = eqCur(), I = invSt(), P = I.presets;
    const eqRow = (slot, label, icon) => {
      const x = Gear.worn(slot), btn = `<button class="btn sm" data-act="gr-open" data-slot="${slot}">${T('Changer', 'Change')}</button>`;
      if (!x) return row(art(icon), `${label} : ${T('aucun', 'none')}`, slot === 'weapon' ? T('Une arme de ton butin ou des boutiques du Village.', 'A weapon from your loot or the Village shops.') : T('Gagne-en au Donjon, au raid ou à la Forge.', 'Earn some in the Dungeon, the raid or at the Forge.'), btn);
      return row(gArt(x.it, 40), `${label} : ${esc(Gear.fullName(x.it))} ${Gear.tag(x.it)}`, esc([...Gear.fxLines(x.it), ...(slot === 'weapon' ? [runeLine()] : [])].join(' · ')), btn);
    };
    const fam = (() => { try { const k = compOf(); return k.st >= 0 ? k.name : ''; } catch (e) { return ''; } })();
    const slots = Array.from({length: F.presets}, (_, i) => {
      const p = P['p' + (i + 1)];
      const sum = p ? [Gear.nameOfId(p.w), Gear.nameOfId(p.a), Gear.nameOfId(p.r), p.f && COMP[p.f] ? T(...COMP[p.f].n[0]) : ''].filter(Boolean).join(' · ') : '';
      return row(art('package', 36), T(`Équipement ${i + 1}`, `Build ${i + 1}`), sum ? esc(sum) : T('Vide', 'Empty'), `<span class="row" style="gap:6px"><button class="btn sm" data-act="vl-psave" data-i="${i + 1}">${T('Enregistrer', 'Save')}</button>${p ? `<button class="btn sm primary" data-act="vl-pload" data-i="${i + 1}">${T('Équiper', 'Equip')}</button>` : ''}</span>`);
    }).join('');
    const n = V2.itemsOf(S).length;
    return {gear: sec(T('Équipement actif', 'Active gear'), eqRow('weapon', T('Arme', 'Weapon'), 'sword') + eqRow('armor', T('Armure', 'Armor'), 'shield') + eqRow('ring', T('Anneau', 'Ring'), 'ring') + (fam ? row(art('paw'), T(`Familier : ${esc(fam)}`, `Familiar: ${esc(fam)}`), T('Il se choisit au Refuge.', 'Chosen at the Refuge.')) : '')
      + `<button class="btn block" style="margin-top:8px" data-act="gr-open">${ic('package', 16)} ${(() => { try { const sp = Gear.space(); return T(`Tout l’équipement · Coffre ${sp.used}/${sp.cap}`, `All gear · Chest ${sp.used}/${sp.cap}`); } catch (e) { return T('Tout l’équipement', 'All gear'); } })()}</button>`, 'user')
      , builds: sec(T('Équipements enregistrés', 'Builds'), `<p class="small muted vlp0">${T('Un équipement enregistré garde ton arme, ton armure, ton anneau et ton familier pour les rééquiper d’un seul toucher.', 'A build keeps your weapon, armor, ring and familiar so you can re-equip them in one tap.')}</p>${slots}`, 'package')
      , storage: Gear.chest()}; /* 12.123.0 : tout l'inventaire en grille (gear.js) */
  }
  function runeLine() {
    const w = eqWeapon(), R = (w && w.runes) || [];
    return R.length ? esc(R.map(e => { const g = V2.gemParse(e); return g ? Gear.gemName(g.k, g.r) : ''; }).filter(Boolean).join(' · ')) : T('Aucune Gemme sertie', 'No Gem set');
  }
  const eqWeapon = () => { const k = invSt().equipped.weapon; return k ? invSt().weapons[k] || null : null; };

  /* Forge : améliorations, fabrication, boutique, recyclage */
  function forge() {
    const F = V2.fx(S), w = eqCur(), L = lv('forge'), hl = heroLv();
    if (!L) return {upgrade: sec(T('Forge en ruines', 'Forge in ruins'), `<p class="small muted vlp0">${T('Construis la Forge pour améliorer, fabriquer et recycler ton équipement.', 'Build the Forge to upgrade, craft and recycle your gear.')}</p>`, 'hammer')};
    const worn = ['weapon', 'armor', 'ring'].map(slot => {
      const x = Gear.worn(slot); if (!x) return '';
      const lvl = +x.it.lv || 0, c = V2.upCost(lvl, F.forgeDisc), max = lvl >= Math.min(10, F.forgeCap), ok = afford(c);
      return row(gArt(x.it, 40), `${esc(Gear.fullName(x.it))} ${Gear.tag(x.it)}`, esc(Gear.typeLine(x.it)) + `<span class="vlgain">${max ? Gear.fxLines(x.it).map(l => `<span>${esc(l)}</span>`).join('') : `<b>${T(`Au niveau +${lvl + 1} :`, `At level +${lvl + 1}:`)}</b>${Gear.fxUp(x.it).map(l => `<span>${esc(l)}</span>`).join('')}`}</span>`, max ? `<span class="small muted">${lvl >= 10 ? '+10' : T(`max +${F.forgeCap}`, `max +${F.forgeCap}`)}</span>` : `<button class="btn sm${ok ? ' primary' : ''}" data-act="vl-iup" data-id="${esc(x.id)}" ${ok ? '' : 'disabled'}>${T('Améliorer', 'Upgrade')} · ${costTxt(c)}</button>`, true);
    }).join('') || `<p class="small muted vlp0">${T('Rien n’est équipé.', 'Nothing is equipped.')}</p>`;
    /* Fabrication */
    const [cs, ct] = CRAFTS.find(([sl, t]) => (t || sl) === craftSel) || CRAFTS[0];
    const chips = CRAFTS.map(([sl, t]) => `<button class="${(t || sl) === craftSel ? 'on' : ''}" data-act="vl-csel" data-k="${t || sl}">${ic(craftIc(sl, t), 14)} ${esc(craftName(sl, t))}</button>`).join('');
    const c0 = V2.craftCost(cs, ct, hl), c1 = V2.craftCost(cs, ct, hl, true), full = !roomFor('g');
    const craft = `<p class="small muted vlp0">${T(`Choisis quoi forger. L’objet a ton niveau (${hl}) comme niveau d’objet ; sa rareté est tirée au hasard.`, `Pick what to forge. The item gets your level (${hl}) as item level; its rarity is random.`)}</p>
      <div class="vlchips">${chips}</div>
      <p class="small vlp0">${(() => { try { if (cs === 'ring') return T('L’anneau que tu portes te donne plus d’un matériau à chaque gain : bois, herbes ou éclats de forge selon l’anneau, de +10 % (Commun) à +50 % (Légendaire). Il ne compte pas dans le Puits.', 'The ring you wear gives you more of one material on every gain: wood, herbs or forge shards depending on the ring, from +10% (Common) to +50% (Legendary). It does not count in the Well.'); const A = RF.ARMS[cs === 'armor' ? 'armor' : ct]; return A ? esc(T(`Dans le Puits, c’est une carte de ton paquet. À la puissance 0 : ${A.d(0)[0]} La rareté, le niveau et les Gemmes montent sa puissance.`, `In the Well it is a card in your deck. At power 0: ${A.d(0)[1]} Rarity, level and Gems raise its power.`)) : ''; } catch (e) { return ''; } })()}</p>
      <p class="small vlp0">${T('Chances', 'Odds')} : ${odds(V2.craftWeights(S))}</p>
      ${full ? `<p class="small vlp0" style="color:var(--warm)">${esc(fullTxt())}</p>` : ''}
      <button class="btn block${afford(c0) && !full ? ' primary' : ''}" data-act="vl-craft" ${afford(c0) && !full ? '' : 'disabled'}>${ic('hammer', 16)} ${T('Forger', 'Forge')} · ${costTxt(c0)}</button>
      <button class="btn block" style="margin-top:6px" data-act="vl-craft" data-core="1" ${afford(c1) && !full ? '' : 'disabled'}>${ic('diamond', 16)} ${T('Épique ou Légendaire', 'Epic or Legendary')}<span class="vlcl">${costTxt(c1)}</span></button>
      ${(() => { const c2 = V2.legendCost(cs, ct, hl), ok = afford(c2) && !full; return `<button class="btn block" style="margin-top:6px" data-act="vl-craft" data-leg="1" ${ok ? '' : 'disabled'}>${ic('flame', 16)} ${T('Légendaire garanti', 'Guaranteed Legendary')}<span class="vlcl">${costTxt(c2)}</span></button><p class="small muted vlp0" style="margin-top:4px">${T(`Les Essences de boss tombent quand tu bats le Boss d’une descente au Donjon (tu en as ${matN('bossEss')}).`, `Boss essences drop when you beat a Dungeon run’s Boss (you have ${matN('bossEss')}).`)}</p>`; })()}`;
    /* Boutique de la semaine */
    const wk = wkKey(new Date()), got = S.fshop && S.fshop.w === wk && Array.isArray(S.fshop.b) ? S.fshop.b : [];
    const shopRows = V2.forgeItems(S, wk, hl).map(({i, it, price}) => {
      const sold = got.includes(i), ok = afford(price) && !full;
      return row(gArt(it, 36), `${esc(Gear.name(it))} ${Gear.tag(it)}`, esc([Gear.typeLine(it), ...Gear.fxLines(it)].join(' · ')), sold ? `<span class="small muted">${T('Acheté', 'Bought')}</span>` : `<button class="btn sm${ok ? ' primary' : ''}" data-act="vl-buy" data-i="${i}" ${ok ? '' : 'disabled'}>${costTxt(price)}</button>`, true);
    }).join('');
    /* Recyclage */
    const spare = Gear.items().filter(x => !Gear.isWorn(x.id) && !x.it.lk);
    const recy = F.recycle ? (spare.length ? spare.slice(0, 12).map(x => { const m = V2.recycleMats(x.it, F.recycle); return row(gArt(x.it, 36), `${esc(Gear.fullName(x.it))} ${Gear.tag(x.it)}`, T(`Rend ${costTxt(m)}`, `Gives back ${costTxt(m)}`), `<button class="btn sm" data-act="gr-recy" data-id="${esc(x.id)}">${T('Recycler', 'Recycle')}</button>`); }).join('') + (spare.length > 12 ? `<button class="btn block" style="margin-top:6px" data-act="gr-open">${T(`Voir les ${spare.length} objets`, `See all ${spare.length} items`)}</button>` : '')
      : `<p class="small muted vlp0">${T('Rien à recycler : l’équipement porté ne se recycle pas.', 'Nothing to recycle: worn gear can’t be recycled.')}</p>`) : `<p class="small muted vlp0">${T('Le recyclage s’ouvre au niveau 2 de la Forge.', 'Recycling opens at Forge level 2.')}</p>`;
    return {upgrade: sec(T('Améliorer', 'Upgrade'), `<p class="small muted vlp0">${T(`Dans le Puits, une arme ou une armure est une carte de ton paquet : tous les 5 niveaux, sa puissance monte de 1. Ça coûte des éclats de forge et de l’Or. Ta Forge permet jusqu’à +${F.forgeCap}${F.forgeDisc ? ', 20 % moins cher' : ''}.`, `In the Well, a weapon or an armor is a card in your deck: every 5 levels its power goes up by 1. It costs forge shards and Gold. Your Forge allows up to +${F.forgeCap}${F.forgeDisc ? ', 20% cheaper' : ''}.`)}</p>${worn}<button class="btn block" style="margin-top:8px" data-act="gr-open">${ic('package', 16)} ${T('Tout l’équipement', 'All gear')}</button>`, 'hammer')
      , craft: sec(T('Fabrication', 'Crafting'), craft, 'sparkles')
      , shop: sec(T('Boutique de la semaine', 'This week’s shop'), `<p class="small muted vlp0">${T('Armes et armures, nouveau choix chaque lundi. Chaque objet s’achète une fois. Les anneaux sont à l’Atelier des Gemmes.', 'Weapons and armor, new picks every Monday. Each item can be bought once. Rings are at the Gem Workshop.')}</p>${shopRows}`, 'store')
      , recycle: sec(T('Recyclage', 'Recycling'), recy, 'recycle')};
  }

  /* Alchimiste : recettes et fusions de l'Alambic */
  const recName = id => id === 'force' ? T('Élixir de force', 'Strength elixir') : POT[id] ? potName(id) : T(INV[id].n[0], INV[id].n[1]);
  const recDesc = id => id === 'force' ? T('+15 % de dégâts au raid de guilde pendant 24 h.', '+15% guild raid damage for 24 hours.') : POT[id] ? T(...POT[id].d) : T(INV[id].d[0], INV[id].d[1]);
  const recHave = id => id === 'force' ? +S.forceN || 0 : POT[id] ? potN(id) : invN(id);
  /* 12.134.0 : place du Coffre (cases, piles de 8) au lieu d'un maximum par potion */
  const roomFor = (key, q = 1, out = []) => { try { return Gear.fits(key, q, out); } catch (e) { return true; } };
  const fullTxt = () => { try { return Gear.fullTxt(); } catch (e) { return T('Ton Coffre est plein.', 'Your Chest is full.'); } };
  const recArt = (id, sz = 40) => id === 'force' ? forceIc(sz) : POT[id] ? potSvg(id, sz) : invImg(id, sz);
  /* ---------- Alambic (12.126.0) : images du propriétaire (assets/village/alambic/), mots écrits par l'appli. Brasser : herbes + bois ; Fusionner : 2 potions + bois ---------- */
  const AL = {mode: 'brew', brew: '', mix: '', busy: 0};
  /* Cases de l'image, en % : [x, y, largeur, hauteur] ; étiquettes : [x du centre, y du centre] */
  const AL_P = {
    brew: {a: [19.5, 28.8, 18, 17.8], w: [19.5, 63, 18, 17.6], r: [65, 45.8, 17.9, 17.8], la: [28.6, 22.2], lw: [28.6, 87.1], lr: [74, 38.5], f: [45.7, 78]},
    mix: {a: [15.7, 36.6, 12.6, 12.5], b: [37.1, 36.6, 12.6, 12.5], w: [26.3, 70.5, 12.4, 12.1], r: [65, 45.8, 17.9, 17.8], la: [21.9, 31.5], lb: [43.5, 31.5], lw: [32.4, 87.2], lr: [74, 38.5], f: [44.4, 80.8]}
  };
  const alList = () => AL.mode === 'mix' && V2.MIXES.length ? V2.MIXES : V2.RECIPES;   /* 12.265.0 : plus de fusion */
  const alCnt = m => { const o = {}; for (const k of m.from || []) o[k] = (o[k] || 0) + 1; return o; };
  /* Une préparation : coût, ouverte, pleine, potions manquantes, possible */
  function alState(m, L) {
    const cost = V2.recipeCost(m, L), need = alCnt(m), miss = Object.entries(need).filter(([k, n]) => recHave(k) < n).map(([k, n]) => [k, n - recHave(k)]), open = L >= m.lv, full = !roomFor('p:' + m.id, 1, Object.entries(need).map(([k, q]) => ['p:' + k, q]));
    return {cost, miss, open, full, ok: open && !full && !miss.length && afford(cost)};
  }
  function alPick() { const Q = alList(), L = lv('alchemy'); return Q.find(m => m.id === AL[AL.mode]) || Q.find(m => alState(m, L).ok) || Q[0]; }
  function alembic() {
    if (!V2.MIXES.length) AL.mode = 'brew';
    const L = lv('alchemy'), mix = AL.mode === 'mix', m = alPick(), s = alState(m, L), P = AL_P[AL.mode], c = s.cost;
    const at = p => `left:${p[0]}%;top:${p[1]}%;width:${p[2]}%;height:${p[3]}%`, lab = (p, t) => `<span class="all" style="left:${p[0]}%;top:${p[1]}%">${t}</span>`;
    const mat = (p, k) => `<span class="als mat ${k}${have(k) >= c[k] ? '' : ' no'}" style="${at(p)}"><i></i><em>${fmt(have(k))}/${c[k]}</em></span>`;
    const pot = (p, k, n) => `<span class="als${recHave(k) >= n ? '' : ' no'}" style="${at(p)}">${recArt(k, 64)}<em>×${recHave(k)}</em></span>`;
    const slots = mix ? pot(P.a, m.from[0], 1) + pot(P.b, m.from[1], m.from[0] === m.from[1] ? 2 : 1) + lab(P.la, T('Potion 1', 'Potion 1')) + lab(P.lb, T('Potion 2', 'Potion 2')) : mat(P.a, 'herb') + lab(P.la, T('Herbe', 'Herb'));
    const box = `<div class="albox${s.ok ? ' ok' : ''}" data-m="${AL.mode}"><img class="alimg" src="assets/village/alambic/alambic${mix ? '_fusion' : ''}.webp" alt="" draggable="false" decoding="async">
      ${isEN() ? '<span class="alt">ALEMBIC</span>' : '<img class="altf" src="assets/village/alambic/alambic_titre.webp" alt="Alambic" draggable="false">'}
      ${slots}${mat(P.w, 'wood')}${lab(P.lw, T('Bois', 'Wood'))}${lab(P.lr, T('Résultat', 'Result'))}<span class="als res" style="${at(P.r)}">${recArt(m.id, 110)}</span><span class="alfire" style="left:${P.f[0]}%;top:${P.f[1]}%"></span></div>`;
    const tab = (k, icn, t) => `<button class="altab${AL.mode === k ? ' on' : ''}" role="tab" aria-selected="${AL.mode === k}" data-act="vl-almode" data-m="${k}">${ic(icn, 16)} ${t}</button>`;
    const why = !s.open ? T(`S’ouvre avec l’Alchimiste niveau ${m.lv}.`, `Opens with the Alchemist at level ${m.lv}.`) : s.full ? fullTxt() : s.miss.length ? T('Il te manque ', 'You need ') + s.miss.map(([k, n]) => `${n} ${recName(k)}`).join(', ') + T('.', ' more.') : '';
    const btn = `<button class="btn block${s.ok ? ' primary' : ''}" data-act="vl-brew" data-id="${m.id}" ${s.ok ? '' : 'disabled'}>${ic(s.open ? 'flame' : 'lock', 16)} ${mix ? T('Fusionner', 'Fuse') : T('Brasser', 'Brew')} · ${costTxt(c)}</button>`;
    const tiles = alList().map(x => { const z = alState(x, L); return `<button class="alt2${x.id === m.id ? ' on' : ''}${z.open ? '' : ' off'}" data-act="vl-alsel" data-id="${x.id}" aria-pressed="${x.id === m.id}"><span>${recArt(x.id, 44)}${z.open ? `<em>×${recHave(x.id)}</em>` : `<em>${ic('lock', 10)} ${x.lv}</em>`}${z.ok ? '<i class="vlup"></i>' : ''}</span><small>${esc(recName(x.id))}</small></button>`; }).join('');
    return `<div class="alw"><div class="altabs" role="tablist">${V2.MIXES.length ? tab('brew', 'leaf', T('Distillation', 'Distilling')) + tab('mix', 'flask', T('Fusion', 'Fusion')) : ''}</div>${box}
      <div class="alinf"><b>${esc(recName(m.id))} <small class="muted">×${recHave(m.id)}</small></b><p class="small">${esc(recDesc(m.id))}</p>${why ? `<p class="small alwhy">${esc(why)}</p>` : ''}${btn}</div><h3 class="vlh3 alh">${mix ? T('Mélanges', 'Mixes') : T('Recettes', 'Recipes')}</h3><div class="alg">${tiles}</div></div>`;
  }
  /* Brasse ou fusionne : payé et enregistré tout de suite, puis le feu s'allume et la potion sort */
  function alBrew(id) {
    if (AL.busy) return; const L = lv('alchemy'), m = alList().find(x => x.id === id); if (!m || !alState(m, L).ok) return;
    const cost = V2.recipeCost(m, L); let ok = false;
    if (id === 'force') { S.forceN = (+S.forceN || 0) + 1; ok = true; } else if (POT[id]) ok = potAdd(id); else ok = invAdd(id);
    if (!ok) return;
    for (const k of m.from || []) { if (POT[k]) pots()[k] = Math.max(0, potN(k) - 1); else S.inv[k] = Math.max(0, invN(k) - 1); }
    pay(cost); AL[AL.mode] = id; save(); RC = {};
    const end = () => { AL.busy = 0; DV++; rePanel('alchemy'); const r = document.querySelector('.albox .res'); if (r) r.classList.add('pop'); try { sfx('heal'); } catch (e) {} toast(m.from ? T(`Fusion réussie : ${recName(id)}`, `Fused: ${recName(id)}`) : T(`${recName(id)} : c’est prêt`, `${recName(id)}: ready`)); };
    const b = document.querySelector('.albox'); if (!b || compStill()) { end(); return; }
    AL.busy = 1; b.classList.add('go'); setTimeout(end, 1100);
  }
  function alchemy() { return {recipes: alembic()}; }

  /* Atelier des Gemmes : tailler et sertir sur l'arme équipée */
  /* Effet d'une Gemme sertie (12.134.0 : ce que le Donjon applique vraiment) : sa Rune au départ de chaque descente (ArenaEngine.GEM_RUNE),
     plus un bonus chiffré (RUNE_FX × puissance de l'Atelier × rareté, lu par Gear.fxText) */
  /* 12.256.0 : dans le Puits, une Gemme sertie monte la puissance de la carte d'arme (Commune +1, Rare ou mieux +2, 3 au plus), quelle que soit sa sorte */
  /* 12.258.0 : chaque sorte de Gemme fait aussi copier une chose (RF.GEMS) */
  const runeFxText = k => { const G = k && RF.GEMS && RF.GEMS[k];
    return (G ? T(`Sertie sur ton arme : dans le Puits, la carte qui porte ton arme copie ${G.n[0]} sur la carte jouée à sa droite, le temps de la Frappe. `, `Set on your weapon: in the Well, the card carrying your weapon copies ${G.n[1]} from the card played to its right, for that Strike. `) : '') +
      T('Elle ajoute aussi 1 à la puissance de ta carte d’arme (2 si la Gemme est Rare ou mieux, 3 au plus).', 'It also adds 1 power to your weapon card (2 if the Gem is Rare or better, 3 at most).'); };
  const runeFxTextOld = (k, p) => { const runeOf = () => null; const R = runeOf(k), nb = (() => { try { return Gear.fxText(V2.RUNE_FX[k](p)).join(', '); } catch (e) { return ''; } })();
    return R ? T(`Rune ${R.n} au départ de chaque descente (${R.d.replace(/\.$/, '').replace(/^./, c => c.toLowerCase())})${nb ? ', et ' + nb : ''}.`, `${R.n} Rune at the start of each run (${R.d.replace(/\.$/, '').replace(/^./, c => c.toLowerCase())})${nb ? ', and ' + nb : ''}.`) : nb; };
  /* Gemmes en stock : [{k, r, n}] (Commune d'abord) */
  const gemStock = () => Object.keys(V2.RUNES).flatMap(k => V2.GEM_R.map(r => ({k, r, n: V2.gemCount(S, k, r)}))).filter(x => x.n > 0);
  const gemShort = e => { const g = V2.gemParse(e); return g ? T(...V2.RUNES[g.k].n).replace(/^Gemme (de |d’)?| Gem$/g, '').trim() : '?'; };
  const needTxt = (r, L) => { const n = V2.gemNeed(r, L); return n <= 0 ? T('aucun risque', 'no risk') : n === 1 ? T('casse sur un 1', 'breaks on a 1') : T(`casse sur ${n} ou moins`, `breaks on ${n} or less`); };
  function runes() {
    const L = lv('runes'), F = V2.fx(S), w = eqCur(), W = eqWeapon(), set = (W && W.runes) || [];
    const slots = W ? V2.gemSlots(S, W) : 0, free = !!w && set.length < slots;
    const sockets = w ? `<div class="vlsock">${Array.from({length: slots}, (_, i) => { const g = V2.gemParse(set[i]); return g ? `<button class="vlsk on" style="--rc:${Gear.rarCol(g.r)}" data-act="vl-runset" data-i="${i}" aria-label="${T('Retirer', 'Remove')}"><img src="assets/gear/gem_${g.k}.webp" alt="" width="26" height="26" draggable="false"><small>${esc(gemShort(set[i]))}</small></button>` : `<span class="vlsk">${ic('plus', 18)}<small>${T('Libre', 'Empty')}</small></span>`; }).join('')}</div><p class="small muted vlp0">${T(`Chaque Gemme sertie monte la puissance de ta carte d’arme dans le Puits : +1 pour une Commune, +2 pour une Rare ou mieux, 3 au plus. Touche une Gemme sertie pour la retirer : ça coûte de l’Or, et un dé décide si elle casse (sauf avec une Huile de sertissage).`, `Each set Gem raises the power of your weapon card in the Well: +1 for a Common, +2 for a Rare or better, 3 at most. Tap a set Gem to remove it: it costs Gold, and a die decides whether it breaks (unless you use Setting oil).`)}</p>` : `<p class="small muted vlp0">${T('Équipe une arme (Maison) pour y sertir des Gemmes.', 'Equip a weapon (House) to set Gems in it.')}</p>`;
    const stock = gemStock().map(x => row(Gear.gemArt(x.k, 36, x.r), `${esc(T(...V2.RUNES[x.k].n))} ${Gear.gemTag(x.r)} <small class="muted">×${x.n}</small>`, esc(runeFxText(x.k, F.runePow * V2.GEM_M[x.r])),
      free ? `<button class="btn sm primary" data-act="vl-rset" data-k="${V2.gemKey(x.k, x.r)}">${T('Sertir', 'Set')}</button>` : '')).join('') || `<p class="small muted vlp0">${T('Aucune Gemme en stock. Taille-en à la Meule, ou trouve-en au Donjon et au raid.', 'No Gem in stock. Cut some at the Grinding wheel, or find some in the Dungeon and the raid.')}</p>`;
    const cutRows = Object.keys(V2.RUNES).map(k => {
      const c = V2.runeCost(k, L), c2 = {ore: c.ore * 3, herb: c.herb * 3, gold: c.gold * 3}, n = V2.gemCount(S, k, 0), n2 = V2.gemCount(S, k, 2), ok = afford(c) && roomFor('r:' + k), ok2 = L >= V2.GEM_RARE_LV && afford(c2) && roomFor('r:' + V2.gemKey(k, 2));
      const btn = (key, cc, on, lbl) => `<button class="btn sm${on ? ' primary' : ''}" data-act="vl-rcut" data-k="${key}" ${on ? '' : 'disabled'}>${lbl} · ${costTxt({ore: cc.ore, herb: cc.herb, gold: cc.gold})}</button>`;
      return `<div class="vlrow wrap">${Gear.gemArt(k, 36)}<div class="vlrt"><b>${esc(T(...V2.RUNES[k].n))}</b><small>${esc(runeFxText(k, Math.max(1, F.runePow)))}</small></div><div class="vlcut">${btn(k, c, ok, T('Commune', 'Common'))}${L >= V2.GEM_RARE_LV ? btn(V2.gemKey(k, 2), c2, ok2, T('Rare', 'Rare')) : `<span class="small muted">${ic('lock', 12)} ${T(`Rare : niv. ${V2.GEM_RARE_LV}`, `Rare: lv. ${V2.GEM_RARE_LV}`)}</span>`}</div></div>`;
    }).join('');
    const fuse = L < V2.GEM_FUSE_LV ? `<p class="small muted vlp0">${ic('lock', 12)} ${T(`La fusion s’ouvre au niveau ${V2.GEM_FUSE_LV} de l’Atelier.`, `Fusion opens at Workshop level ${V2.GEM_FUSE_LV}.`)}</p>`
      : (gemStock().filter(x => V2.nextGem(x.r) != null).map(x => { const c = V2.fuseCost(x.r), nx = V2.nextGem(x.r), on = x.n >= V2.GEM_FUSE_N && afford(c) && roomFor('r:' + V2.gemKey(x.k, nx), 1, [['r:' + V2.gemKey(x.k, x.r), V2.GEM_FUSE_N]]);
        return row(Gear.gemArt(x.k, 36, x.r), `${esc(T(...V2.RUNES[x.k].n))} ${Gear.gemTag(x.r)} <small class="muted">×${x.n}</small>`, T(`${V2.GEM_FUSE_N} → 1 ${Gear.gemName(x.k, nx)}`, `${V2.GEM_FUSE_N} → 1 ${Gear.gemName(x.k, nx)}`), `<button class="btn sm${on ? ' primary' : ''}" data-act="vl-fuse" data-k="${V2.gemKey(x.k, x.r)}" ${on ? '' : 'disabled'}>${costTxt({gold: c.gold})}</button>`); }).join('')
        || `<p class="small muted vlp0">${T(`Il faut ${V2.GEM_FUSE_N} Gemmes identiques (même sorte, même rareté).`, `You need ${V2.GEM_FUSE_N} identical Gems (same kind, same rarity).`)}</p>`);
    /* Phase 3.5 : vitrine de la semaine (anneaux + Gemmes) */
    const wk = wkKey(new Date()), got = S.ashop && S.ashop.w === wk && Array.isArray(S.ashop.b) ? S.ashop.b : [], bagFull = !roomFor('g') && !!(S.inv && S.inv.equipped && S.inv.equipped.ring);
    const shopRows = V2.atelierShop(S, wk, heroLv()).map(o => {
      const sold = got.includes(o.i), ok = afford(o.price) && (o.kind === 'gem' ? roomFor('r:' + V2.gemKey(o.g.k, o.g.r)) : !bagFull);
      const btn = sold ? `<span class="small muted">${T('Acheté', 'Bought')}</span>` : `<button class="btn sm${ok ? ' primary' : ''}" data-act="vl-abuy" data-i="${o.i}" ${ok ? '' : 'disabled'}>${costTxt(o.price)}</button>`;
      return o.kind === 'ring' ? row(gArt(o.it, 36), `${esc(Gear.name(o.it))} ${Gear.tag(o.it)}`, esc([Gear.typeLine(o.it), ...Gear.fxLines(o.it)].join(' · ')), btn, true)
        : row(Gear.gemArt(o.g.k, 36, o.g.r), `${esc(T(...V2.RUNES[o.g.k].n))} ${Gear.gemTag(o.g.r)}`, esc(runeFxText(o.g.k, Math.max(1, F.runePow) * V2.GEM_M[o.g.r])), btn);
    }).join('');
    return {shop: sec(T('Vitrine de la semaine', 'This week’s display'), `<p class="small muted vlp0">${T('Anneaux et Gemmes, nouveau choix chaque lundi. Chaque article s’achète une fois.', 'Rings and Gems, new picks every Monday. Each one can be bought once.')}</p>${shopRows}`, 'store'),
      sockets: sec(w ? T(`Arme : ${esc(w.name)}`, `Weapon: ${esc(w.name)}`) : T('Arme', 'Weapon'), sockets + `<h4 class="vlh4">${T('Tes Gemmes', 'Your Gems')}</h4>` + stock, 'sword'),
      cut: sec(T('Tailler', 'Cut'), `<p class="small muted vlp0">${T(`Gemmes Communes dès le niveau 1, Rares dès le niveau ${V2.GEM_RARE_LV}. Épiques et Légendaires : butin du Donjon et du raid, ou fusion.`, `Common Gems from level 1, Rare from level ${V2.GEM_RARE_LV}. Epic and Legendary: Dungeon and raid loot, or fusion.`)}</p>${cutRows}`, 'gem'),
      fuse: sec(T('Fusion', 'Fusion'), fuse, 'sparkles')};
  }
  /* Retrait d'une Gemme sertie : fenêtre avec le coût, le risque, l'Huile, puis le dé */
  function gemOff(i) {
    const W = eqWeapon(), g = W && Array.isArray(W.runes) ? V2.gemParse(W.runes[i]) : null; if (!g) return;
    const L = lv('runes'), c = V2.gemRemoveCost(g.r), oil = +invSt().soil || 0, risk = Math.round(100 * V2.gemRisk(g.r, L));
    modal(`<div class="vlhd">${ic('gem', 22)}<h2>${T('Retirer la Gemme', 'Remove the Gem')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
      <p class="grp0"><b>${esc(T(...V2.RUNES[g.k].n))}</b> ${Gear.gemTag(g.r)}</p>
      <p class="small muted">${T(`Coût : ${c.gold} Or. Le dé ${needTxt(g.r, L)}${V2.gemReroll(L) && V2.gemNeed(g.r, L) ? ', et un échec se relance une fois (Atelier niv. 3)' : ''}. Risque : ${risk} %. Si elle casse, une partie de ses matériaux te revient.`, `Cost: ${c.gold} Gold. The die ${needTxt(g.r, L)}${V2.gemReroll(L) && V2.gemNeed(g.r, L) ? ', and a failure is rerolled once (Workshop lv. 3)' : ''}. Risk: ${risk}%. If it breaks, part of its materials come back.`)}</p>
      <div id="vlgemz"><div class="grbtns"><button class="btn primary" data-act="vl-gemoff" data-i="${i}" data-m="dice" ${goldN() >= c.gold ? '' : 'disabled'}>${diceSvg(6, 18)} ${T(`Lancer le dé · ${c.gold} Or`, `Roll the die · ${c.gold} Gold`)}</button>
      <button class="btn" data-act="vl-gemoff" data-i="${i}" data-m="oil" ${oil > 0 && goldN() >= c.gold ? '' : 'disabled'}>${ic('flask', 14)} ${T(`Huile de sertissage (${oil}) · sans risque`, `Setting oil (${oil}) · no risk`)}</button></div>
      ${oil ? '' : `<p class="small muted grp0">${T('L’Huile de sertissage se brasse chez l’Alchimiste (niveau 2).', 'Setting oil is brewed at the Alchemist (level 2).')}</p>`}</div>`, {id: 'vlgem'});
  }

  /* Sanctuaire : Pierres d'âme et bénédictions */
  function sanctuary() {
    const L = lv('sanctuary'), on = V2.blessOn(S), st = matN('soulStone'), spent = attrSpent();
    const stone = row(art('gem'), T(`Pierres d’âme : ${st}`, `Soul stones: ${st}`), T('Une Pierre replace tous tes points d’attributs, ou en déplace d’une classe à une autre. Tu en gagnes une à chaque raid vaincu.', 'One Stone refunds all your attribute points, or moves some from one class to another. You earn one for each raid won.'),
      `<button class="btn sm${st > 0 && spent ? ' primary' : ''}" data-act="at-stone" ${st > 0 && spent ? '' : 'disabled'}>${T('Replacer', 'Respec')}</button>`) + `<button class="btn block" data-act="at-tx" ${txCan() ? '' : 'disabled'}>${T('Transférer des points entre mes classes', 'Transfer points between my classes')}</button>` + (st > 0 && !spent ? `<p class="small muted vlp0">${T('Tu n’as encore placé aucun point : rien à replacer.', 'You haven’t placed any point yet: nothing to respec.')}</p>` : '');
    const rows = Object.entries(V2.BLESS).map(([k, b]) => {
      const open = L >= b.lv, p = {gold: b.gold, herb: b.herb}, act = on === k;
      const left = act ? Math.max(0, +S.bless.until - Date.now()) : 0, hl = Math.floor(left / 3600e3), ml = Math.ceil(left % 3600e3 / 60e3);
      const btn = !open ? `<span class="small muted">${ic('lock', 12)} ${T(`Niv. ${b.lv}`, `Lv. ${b.lv}`)}</span>` : act ? `<span class="vlon">${T(`Active · ${hl} h ${ml} min`, `Active · ${hl}h ${ml}m`)}</span>` : `<button class="btn sm${afford(p) ? ' primary' : ''}" data-act="vl-bless" data-id="${k}" ${afford(p) ? '' : 'disabled'}>${costTxt({herb: b.herb, gold: b.gold})}</button>`;
      return `<div class="vlrow${open ? '' : ' off'}">${art('sparkles', 36)}<div class="vlrt"><b>${esc(T(...b.n))}</b><small>${esc(T(...b.d))} · 24&nbsp;h</small></div>${btn}</div>`;
    }).join('');
    /* Phase 3.2 : Cercle rituel. Purification (niv. 1) d'un objet Maudit ; rituel (niv. 2) : un enchantement Maudit au hasard */
    const own = V2.itemsOf(S).filter(x => x.it && (x.slot === 'weapon' ? x.it.t : true)), cur = own.filter(x => V2.curseOf(x.it)), can = own.filter(x => V2.cursable(x.it));
    const it36 = x => { try { return Gear.art(x.it, 36); } catch (e) { return art('sparkles', 36); } };
    const pur = cur.map(x => { const c = V2.purifyCost(x.it), C = V2.CURSE[x.it.cu[0]];
      return row(it36(x), `${esc(Gear.fullName(x.it))} ${Gear.tag(x.it)}`, esc(T(...C.n) + (RF.CURSES[x.it.cu[0]] && x.slot !== 'ring' ? ' : ' + T(...RF.CURSES[x.it.cu[0]].d) : '')), `<button class="btn sm${afford(c) ? ' primary' : ''}" data-act="vl-purify" data-id="${esc(x.id)}" ${afford(c) ? '' : 'disabled'}>${costTxt({herb: c.herb, gold: c.gold})}</button>`); }).join('')
      || `<p class="small muted vlp0">${T('Aucun objet Maudit dans ton sac.', 'No Cursed item in your bag.')}</p>`;
    const cc = V2.CURSE_COST, ok = L >= 2 && afford(cc);
    const rit = L < 2 ? `<p class="small muted vlp0">${ic('lock', 12)} ${T('Le rituel s’ouvre au niveau 2 du Sanctuaire.', 'The ritual opens at Sanctuary level 2.')}</p>`
      : can.map(x => row(it36(x), `${esc(Gear.fullName(x.it))} ${Gear.tag(x.it)}`, esc(Gear.typeLine(x.it)), `<button class="btn sm${ok ? ' primary' : ''}" data-act="vl-curse" data-id="${esc(x.id)}" ${ok ? '' : 'disabled'}>${cc.soulStone} ${ic('gem', 12)} ${cc.herb} ${ic('leaf', 12)}</button>`)).join('')
      || `<p class="small muted vlp0">${T('Aucun objet Peu commun ou mieux sans malédiction.', 'No Uncommon or better item without a curse.')}</p>`;
    const ritual = `<p class="small muted vlp0">${T('Une arme ou une armure Maudite donne +2 à la puissance de sa carte dans le Puits, contre un vrai malus pendant toute la descente (une carte de moins en main, une carte qui vaut la moitié, moins de PV…). Le rituel en tire une au hasard ; la purification retire le bonus et le malus.', 'A Cursed weapon or armor gives +2 power to its card in the Well, against a real drawback for the whole run (one fewer card in hand, a card worth half, less HP…). The ritual draws one at random; purification removes both the bonus and the drawback.')}</p><h4 class="vlh4">${T('Purifier', 'Purify')}</h4>${pur}<h4 class="vlh4">${T('Rituel', 'Ritual')}</h4>${rit}`;
    return {ritual: sec(T('Cercle rituel', 'Ritual circle'), ritual, 'flame'), stones: sec(T('Pierres d’âme', 'Soul stones'), stone, 'gem'), blessings: sec(T('Bénédictions', 'Blessings'), `<p class="small muted vlp0">${T('Une seule à la fois, pendant 24 h.', 'One at a time, for 24 hours.')}</p>${rows}`, 'sparkles')};
  }

  /* Refuge : familiers, progression, familier actif */
  /* Phase 4 : familiers (S.familiars), compétence propre, Autel d'éveil (rituel aux niveaux 10 et 20) */
  /* 12.256.0 : dans le Puits le familier fait la Parade ; son éveil et l'Esprit du héros font qu'elle rend des PV (famPuits d'index.html) */
  const famSkTxt = (sk, k) => { try { return famPuits(k); } catch (e) { return ''; } };
  const STN = [['bébé', 'baby'], ['jeune', 'young'], ['adulte', 'adult'], ['doré', 'golden']];
  /* 12.54.0 : le Couvoir du Refuge vend les œufs. Œuf choisi : prix selon l'espèce ; œuf mystère : moins cher, peut donner un doublon (vendre ou nourrir) */
  const EGG_MYST = {gold: 250, herb: 20}, DUP_GOLD = 150, DUP_XP = 300;
  const eggCost = k => { const i = Object.keys(COMP).indexOf(k); return i < 4 ? {gold: 400, herb: 30} : i < 8 ? {gold: 700, herb: 50} : {gold: 1000, herb: 80}; };
  function hatchery() {
    const c = compSt(), list = compList(), missing = list.filter(k => !c.own[k]);
    if (!c.act) return '';
    const dup = S.famDup && COMP[S.famDup] ? S.famDup : '';
    const dupBox = dup ? `<div class="vlrow wrap"><img src="${compEgg(dup)}" alt="" width="44" height="44"><div class="vlrt"><b>${T('Doublon', 'Duplicate')} : ${esc(T(COMP[dup].s[0], COMP[dup].s[1]))}</b><small>${T('Tu l’as déjà. Vends-le ou donne-le à ton familier de la même espèce.', 'You already have it. Sell it or feed it to your familiar of the same species.')}</small></div><button class="btn sm" data-act="vl-dupsell">+${DUP_GOLD} ${goldIc(12)}</button><button class="btn sm primary" data-act="vl-dupfeed">+${DUP_XP} XP</button></div>` : '';
    const myst = row(`<img src="fam/oeuf.webp" alt="" width="44" height="44">`, T('Œuf mystère', 'Mystery egg'), T('Un familier au hasard parmi les 12. Peut être un doublon.', 'A random familiar among the 12. Can be a duplicate.'), `<button class="btn sm${afford(EGG_MYST) && !dup ? ' primary' : ''}" data-act="vl-eggm" ${afford(EGG_MYST) && !dup ? '' : 'disabled'}>${costTxt(EGG_MYST)}</button>`);
    const pick = missing.map(k => { const p = eggCost(k), ok = afford(p) && !dup; return row(`<img src="${compEgg(k)}" alt="" width="44" height="44">`, esc(T(COMP[k].s[0], COMP[k].s[1])), T('Œuf choisi : tu sais qui va éclore.', 'Chosen egg: you know who will hatch.'), `<button class="btn sm${ok ? ' primary' : ''}" data-act="vl-egg" data-k="${k}" ${ok ? '' : 'disabled'}>${costTxt(p)}</button>`); }).join('');
    return sec(T('Couvoir', 'Hatchery'), `<p class="small muted vlp0">${T('Des œufs rapportés des marches de Sombreval. Les nouveaux familiers s’achètent ici.', 'Eggs brought back from the marches of Sombreval. New familiars are bought here.')}</p>${dupBox}${myst}${pick ? `<details class="vleggs"><summary class="small" style="cursor:pointer;padding:8px 2px"><b>${T(`Œufs choisis (${missing.length})`, `Chosen eggs (${missing.length})`)}</b> <span class="muted">· ${T('400 à 1 000 Or', '400 to 1,000 Gold')}</span></summary>${pick}</details>` : `<p class="small muted vlp0">${T('Tu as déjà tous les familiers.', 'You already have every familiar.')}</p>`}`, 'egg');
  }
  function feedFam(k, xp) { try { const F = V2.famSync(S), me = F.list[k]; if (!me) return; const cap = V2.FAM_CAP[me.ev]; me.xp = Math.max(me.xp, Math.min(V2.famXpAt(cap), me.xp + xp)); } catch (e) {} }
  function refuge() {
    const c = compSt(), F = V2.fx(S), own = Object.keys(c.own || {}).filter(k => COMP[k]);
    if (!own.length) { const none = `<p class="small muted vlp0">${T('Ton premier familier sort de son œuf quand ton héros atteint le niveau requis.', 'Your first familiar hatches when your hero reaches the required level.')}</p><button class="btn block" data-act="comp-info">${ic('paw', 16)} ${T('Voir l’œuf', 'See the egg')}</button>`; return {familiars: sec(T('Tes familiers', 'Your familiars'), none, 'paw'), ritual: sec(T('Autel d’éveil', 'Awakening altar'), none, 'sparkles')}; }
    const rows = own.map(k => {
      const o = compOfSp(k), f = V2.famOf(S, k) || {lv: 1, ev: 0, cap: 10, cur: 0, need: 14}, on = c.act === k, pct = f.need ? Math.round(100 * f.cur / f.need) : 100, st = V2.famStageOf(f), sk = V2.famSkill(k, f);
      return `<div class="vlrow wrap vlfam${on ? ' sel' : ''}"><img src="${o.img}" alt="" width="92" height="92"><div class="vlrt"><b>${esc(o.name)}${on ? ` <span class="vlon">${T('actif', 'active')}</span>` : ''}</b><small>${T(`Niveau ${f.lv}/${f.cap} · ${STN[st][0]}`, `Level ${f.lv}/${f.cap} · ${STN[st][1]}`)}${f.ready ? ` · <b style="color:var(--accent)">${T('prêt pour l’éveil', 'ready to awaken')}</b>` : ''}</small><span class="vlxp"><b style="width:${pct}%"></b></span>${sk ? `<small>${esc(famSkTxt(sk, k))}</small>` : ''}</div>${on ? '' : `<button class="btn sm" data-act="vl-fam" data-k="${k}">${T('Choisir', 'Choose')}</button>`}</div>`;
    }).join('');
    const alt = own.map(k => {
      const ren = `<button class="btn sm vlren" data-act="comp-ren" data-k="${k}">${ic('pencil', 14)} ${T('Nom', 'Name')}</button>`, o = compOfSp(k), E = V2.evolveCheck(S, k); if (!E) return ''; const f = E.f, cost = E.cost;
      if (!cost) return row(`<img src="${o.img}" alt="" width="92" height="92">`, esc(o.name), f.golden ? T('Forme dorée : éveil complet', 'Golden form: fully awakened') : T(`Adulte : niveau ${f.lv}/30, puis la forme dorée`, `Adult: level ${f.lv}/30, then the golden form`), ren, true);
      const ok = E.ready && afford(cost), txt = costTxt(cost);
      return row(`<img src="${o.img}" alt="" width="92" height="92">`, esc(o.name), E.ready ? T(`Prêt : devient ${STN[f.ev + 1][0]}`, `Ready: becomes ${STN[f.ev + 1][1]}`) : T(`Niveau ${f.lv}/${f.cap} : rituel possible au niveau ${f.cap}`, `Level ${f.lv}/${f.cap}: ritual at level ${f.cap}`),
        `<button class="btn sm${ok ? ' primary' : ''}" data-act="vl-evo" data-k="${k}" ${ok ? '' : 'disabled'}>${txt}</button>${ren}`, true);
    }).join('').split('class="vlrow wrap"').join('class="vlrow wrap vlfam"'); /* 12.131.0 : le familier en grand, son nom à côté */
    const cc = (() => { try { return typeof compCard === 'function' ? compCard() : ''; } catch (e) { return ''; } })(); /* 12.50.0 : la fiche du compagnon (cœurs, caresser) vit au Refuge */
    return {familiars: (cc ? `<div class="vlcomp">${cc}</div>` : '') + hatchery() + sec(T('Tes familiers', 'Your familiars'), `<p class="small muted vlp0">${T(`Le familier actif fait ta Parade au Donjon et au raid : il bloque une attaque par combat. Toutes tes activités lui donnent de l’XP${F.famMul > 1 ? ` (+${Math.round((F.famMul - 1) * 100)} % grâce au Refuge)` : ''}.`, `Your active familiar is your Parry in the Dungeon and the raid: it blocks one attack per fight. All your activities give it XP${F.famMul > 1 ? ` (+${Math.round((F.famMul - 1) * 100)}% from the Refuge)` : ''}.`)}</p>${rows}<button class="btn block" data-act="comp-info" style="margin-top:8px">${ic('paw', 16)} ${T('Fiche du familier', 'Familiar sheet')}</button>`, 'paw'),
      ritual: sec(T('Autel d’éveil', 'Awakening altar'), `<p class="small muted vlp0">${T('Au niveau 10, ton familier s’arrête et attend son rituel : il devient jeune (herbes + Or). Au niveau 20, il devient adulte (herbes, 1 Cœur de raid + Or). Chaque éveil renforce sa Parade : elle te rend plus de PV.', 'At level 10, your familiar stops and waits for its ritual: it becomes young (herbs + Gold). At level 20, it becomes an adult (herbs, 1 Raid core + Gold). Each awakening strengthens its Parry: it restores more HP.')}</p>${alt}`, 'sparkles')};
  }
  /* Cérémonie d'éveil : ancienne forme, lumière, nouvelle forme et compétence renforcée */
  function evoCeremony(k, before) {
    const o = compOfSp(k), f = V2.famOf(S, k), sk = V2.famSkill(k, f);
    modal(`<div class="fevo"><div class="fevost"><img class="fevo0" src="${before}" alt=""><img class="fevo1" src="${o.img}" alt=""><i class="fevofl"></i></div>
      <div class="sysh">[ ${T('ÉVEIL', 'AWAKENING')} ]</div><h2>${esc(o.name)}</h2><p class="small muted">${T(`Devient ${STN[V2.famStageOf(f)][0]} · niveau max ${f.cap}`, `Becomes ${STN[V2.famStageOf(f)][1]} · max level ${f.cap}`)}</p>
      ${sk ? `<p class="small"><b>${esc(T(...sk.n))}</b><br>${esc(famSkTxt(sk, k))}</p>` : ''}<button class="btn primary block" data-act="close">${T('Magnifique', 'Wonderful')}</button></div>`, {id: 'famevo'});
    try { sfx('bless'); } catch (e) {} setTimeout(() => { try { confetti(120); haptic([40, 60, 120]); } catch (e) {} }, 1500);
  }


  /* Monument : statut de la guilde, raid, bonus */
  function monument() {
    const F = V2.fx(S), G = S.guild;
    const raid = ''; /* 12.128.0 : palier de l'ancien raid retiré */
    const guild = G && G.id ? row(art('castle'), esc(G.name || T('Ta guilde', 'Your guild')), `${T(`${(G.mem || []).length} membre(s)`, `${(G.mem || []).length} member(s)`)}${G.lvl ? ' · ' + T(`niveau ${G.lvl}`, `level ${G.lvl}`) : ''}${raid ? ' · ' + esc(raid) : ''}`)
      + `<div class="grid2" style="margin-top:8px"><button class="btn" data-act="vl-guild">${ic('users', 16)} ${T('Guilde', 'Guild')}</button><button class="btn primary" data-act="vl-raid">${ic('swords', 16)} ${T('Raid', 'Raid')}</button></div>`
      : `<p class="small muted vlp0">${T('Tu n’as pas encore de guilde. Rejoins-en une pour participer au raid de la semaine.', 'You don’t have a guild yet. Join one to take part in the weekly raid.')}</p><button class="btn primary block" data-act="vl-guild">${ic('users', 16)} ${T('Trouver une guilde', 'Find a guild')}</button>`;
    const cores = row(art('diamond'), T(`Cœurs de raid : ${matN('raidCore')}`, `Raid cores: ${matN('raidCore')}`), T(`Chaque raid vaincu en rapporte ${1 + F.coreBonus}${F.coreBonus ? ` (dont +${F.coreBonus} du Monument)` : ''}. Ils servent aux niveaux 4 et 5 du Monument, à la fabrication Épique et à l’éveil adulte d’un familier.`, `Each raid won gives ${1 + F.coreBonus}${F.coreBonus ? ` (+${F.coreBonus} from the Monument)` : ''}. They are needed for Monument levels 4 and 5, Epic crafting and a familiar’s adult awakening.`));
    /* 12.41.0 : la Guilde vit dans le Monument, en 5 postes (le tiroir du bas garde l'illustration visible au-dessus) */
    const has = !!(G && G.id), noG = typeof gldBody === 'function' ? gldBody() : guild;
    const altar = typeof raid11On === 'function' && raid11On() ? `<div class="raidbox">${raid11Card()}</div>` : (typeof gRaidSum === 'function' ? gRaidSum() : '') || `<p class="small muted vlp0">${T('Pas de raid cette semaine.', 'No raid this week.')}</p>`;
    const rules = `<button class="btn sm block" style="margin-top:8px" data-act="r11-rules">${ic('book', 14)} ${T('Règles du raid', 'Raid rules')}</button>`;
    return {altar: sec(T('Raid de la semaine', 'Raid of the week'), altar + rules, 'swords'),
      war: `<button class="btn primary block" style="margin-bottom:10px" data-act="gox" data-v="ranks">${ic('trophy', 16)} ${T('Classements : ligue, saison, guildes', 'Rankings: league, season, guilds')}</button>` /* 12.127.0 */
        + (has ? sec(T('Membres et rôles', 'Members and roles'), gldBody('war'), 'users') : sec(T('Ta guilde', 'Your guild'), noG, 'users')),
      supply: sec(T('Ravitaillement', 'Supplies'), cores, 'diamond') + (has ? gldBody('supply') : `<p class="small muted vlp0">${T('Les paliers du Monument de guilde s’ouvrent avec une guilde.', 'The guild Monument tiers open once you have a guild.')}</p>`),
      stele: sec(has ? T('Règles, saison et gestion', 'Rules, season and management') : T('Règles', 'Rules'), rules + (has ? gldBody('stele') : ''), 'book')}; /* 12.137.0 : plus le titre de la Stèle en double */
  }

  /* ---------- Actions ---------- */
  function act(a, b) {
    const id = b.dataset.id, k = b.dataset.k, I = invSt(), F = V2.fx(S), refresh = pid => { RC = {}; DV++; save(); rePanel(pid); };
    switch (a) {
      case 'vl-open': closeAll(); if (cur().v !== 'village' || stack.length > 1) { setRoot('village'); render(); } if (!busy.id && V2.VB[id] && !lv(id) && b.dataset.build) { buildSheet(id); break; } open(id); break;
      case 'vl-res': resInfo(k); break;
      case 'vl-up': buildSheet(id); break;
      case 'vl-build': doBuild(id); break;
      case 'vl-dev': {
        if (!S.settings.lab || busy.id) break;
        if (b.dataset.amb) { preview.amb = b.dataset.amb; swapTheme(); break; }
        if (b.dataset.season) { preview.season = b.dataset.season; swapTheme(); break; }
        if (b.dataset.anim) { preview.anim = !fxOn(); render(); break; }
        const l = b.dataset.l;
        if (l === 'mix') { preview.mix = (preview.mix + 1) % MIXES.length; preview.lv = null; } else { preview.mix = -1; preview.lv = l === 'r' ? null : +l; }
        render(); break;
      }
      case 'vl-devanim': {
        if (!S.settings.lab || busy.id) break;
        const from = shownLv('forge'), to = from >= 5 ? 1 : from + 1;
        if (from >= 5) { preview.mix = -1; preview.lv = 0; render(); } else if (!demoOn()) { preview.lv = from; render(); }
        animate('forge', to, true); break;
      }
      case 'vl-psave': { const i = b.dataset.i; if (+i > F.presets) break; I.presets['p' + i] = {w: I.equipped.weapon || '', a: I.equipped.armor || '', r: I.equipped.ring || '', f: compSt().act || ''}; refresh('house'); toast(T(`Équipement ${i} enregistré`, `Build ${i} saved`)); break; }
      case 'vl-pload': {
        const p = I.presets['p' + b.dataset.i]; if (!p) break;
        if (p.w && Gear.exists(p.w)) I.equipped.weapon = p.w;
        I.equipped.armor = p.a && I.armors[p.a] ? p.a : ''; I.equipped.ring = p.r && I.rings[p.r] ? p.r : '';
        if (p.f && compSt().own[p.f]) compSt().act = p.f;
        RC = {}; refresh('house'); toast(T(`Équipement ${b.dataset.i} porté`, `Build ${b.dataset.i} equipped`)); break;
      }
      /* Phase 3 : améliorer un objet porté, choisir et fabriquer, acheter à la boutique de la semaine */
      case 'vl-iup': {
        const x = Gear.items().find(y => y.id === id); if (!x) break;
        const lvl = +x.it.lv || 0, c = V2.upCost(lvl, F.forgeDisc); if (lvl >= Math.min(10, F.forgeCap) || !afford(c)) break;
        pay(c); x.it.lv = lvl + 1; try { sfx('hammer'); } catch (e) {} RC = {}; refresh('forge'); toast(Gear.fullName(x.it)); break;
      }
      case 'vl-csel': craftSel = k; rePanel('forge'); break;
      case 'vl-craft': {
        if (!lv('forge')) break; if (!roomFor('g')) { toast(fullTxt()); break; }
        const [cs, ct] = CRAFTS.find(([sl, t]) => (t || sl) === craftSel) || CRAFTS[0], leg = !!b.dataset.leg, core = leg ? 'legend' : !!b.dataset.core, hl = heroLv(), c = leg ? V2.legendCost(cs, ct, hl) : V2.craftCost(cs, ct, hl, core);
        if (!afford(c)) break;
        pay(c); const it = V2.rollItem(Math.random, {slot: cs, type: ct, il: hl, weights: V2.craftWeights(S, core)}), got = Gear.give(it, ['de la Forge', 'from the Forge']);
        try { sfx('hammer'); } catch (e) {} if (it.r >= 3) confetti(60);
        refresh('forge'); if (got && got.id) Gear.sheet(got.id); break;
      }
      case 'vl-buy': {
        const wk = wkKey(new Date()), o = V2.forgeItems(S, wk, heroLv()).find(x => x.i === +b.dataset.i);
        if (!o) break; if (!roomFor('g') && I.equipped[V2.slotOf(o.it)]) { toast(fullTxt()); break; }
        if (!(S.fshop && S.fshop.w === wk && Array.isArray(S.fshop.b))) S.fshop = {w: wk, b: []};
        if (S.fshop.b.includes(o.i) || !afford(o.price)) break;
        pay(o.price); S.fshop.b.push(o.i); const got = Gear.give({...o.it, at: Date.now()}, ['de la Forge', 'from the Forge']);
        if (got && got.id && !I.equipped[V2.slotOf(o.it)]) I.equipped[V2.slotOf(o.it)] = got.id;
        try { sfx('hammer'); } catch (e) {} RC = {}; refresh('forge'); confetti(50); break;
      }
      case 'vl-abuy': {
        const wk = wkKey(new Date()), o = V2.atelierShop(S, wk, heroLv()).find(x => x.i === +b.dataset.i); if (!o) break;
        if (!(S.ashop && S.ashop.w === wk && Array.isArray(S.ashop.b))) S.ashop = {w: wk, b: []};
        if (S.ashop.b.includes(o.i) || !afford(o.price)) break;
        if (o.kind === 'gem') { const key = 'rune_' + V2.gemKey(o.g.k, o.g.r); if (!roomFor('r:' + V2.gemKey(o.g.k, o.g.r))) { toast(fullTxt()); break; } pay(o.price); I[key] = (+I[key] || 0) + 1; toast(T(`${Gear.gemName(o.g.k, o.g.r)} achetée`, `${Gear.gemName(o.g.k, o.g.r)} bought`)); }
        else { if (!roomFor('g') && I.equipped.ring) { toast(fullTxt()); break; } pay(o.price); const got = Gear.give({...o.it, at: Date.now()}, ['de l’Atelier', 'from the Workshop']); if (got && got.id && !I.equipped.ring) I.equipped.ring = got.id; }
        S.ashop.b.push(o.i); try { sfx('orb'); } catch (e) {} RC = {}; refresh('runes'); break;
      }
      case 'vl-bbuy': {
        const wk = wkKey(new Date()), o = V2.barnabeItem(wk, heroLv());
        if ((S.bshop && S.bshop.w === wk && S.bshop.b) || !afford(o.price)) break; if (!roomFor('g') && I.equipped[V2.slotOf(o.it)]) { toast(fullTxt()); break; }
        pay(o.price); S.bshop = {w: wk, b: 1};
        const got = Gear.give({...o.it, at: Date.now()}, ['de Barnabé', 'from Barnaby']), sl = V2.slotOf(o.it); if (got && got.id && !I.equipped[sl]) I.equipped[sl] = got.id;
        try { sfx('orb'); } catch (e) {} RC = {}; refresh('barnabe'); confetti(60); break;
      }
      case 'vl-brew': alBrew(id); break;
      case 'vl-almode': if (AL.busy) break; AL.mode = b.dataset.m === 'mix' && V2.MIXES.length ? 'mix' : 'brew'; refresh('alchemy'); break;
      case 'vl-alsel': if (AL.busy || !alList().some(x => x.id === id)) break; AL[AL.mode] = id; refresh('alchemy'); break;
      case 'vl-rcut': {
        const g = V2.gemParse(k), L = lv('runes'); if (!g || (g.r && (g.r !== 2 || L < V2.GEM_RARE_LV))) break;
        const c0 = V2.runeCost(g.k, L), c = g.r ? {ore: c0.ore * 3, herb: c0.herb * 3, gold: c0.gold * 3} : c0, key = 'rune_' + k, n = +I[key] || 0; if (!afford(c)) break; if (!roomFor('r:' + k)) { toast(fullTxt()); break; }
        pay(c); I[key] = n + 1; try { sfx('orb'); } catch (e) {} refresh('runes'); toast(T(`${Gear.gemName(g.k, g.r)} taillée`, `${Gear.gemName(g.k, g.r)} cut`)); break;
      }
      case 'vl-rset': {
        const g = V2.gemParse(k), wk = I.equipped.weapon, key = 'rune_' + k, n = +I[key] || 0; if (!wk || !n || !g) break;
        const W = I.weapons[wk] = I.weapons[wk] || {lv: 0}, R = W.runes = Array.isArray(W.runes) ? W.runes : [];
        if (R.length >= V2.gemSlots(S, W)) break;
        R.push(k); I[key] = n - 1; try { sfx('bless'); } catch (e) {} refresh('runes'); toast(T('Gemme sertie', 'Gem set')); break;
      }
      case 'vl-runset': gemOff(+b.dataset.i); break;
      case 'vl-gemoff': {
        const W = eqWeapon(), i = +b.dataset.i, g = W && Array.isArray(W.runes) ? V2.gemParse(W.runes[i]) : null; if (!g) break;
        const L = lv('runes'), c = V2.gemRemoveCost(g.r), oil = b.dataset.m === 'oil'; if (goldN() < c.gold || (oil && !(+I.soil > 0))) break; if (!roomFor('r:' + W.runes[i], 1, oil ? [['p:soil', 1]] : [])) { toast(fullTxt()); break; }
        const key = 'rune_' + W.runes[i], back = () => { I[key] = (+I[key] || 0) + 1; };
        pay(c); W.runes.splice(i, 1);
        if (oil) { I.soil = +I.soil - 1; back(); try { sfx('bless'); } catch (e) {} refresh('runes'); closeAll(); toast(T(`${Gear.gemName(g.k, g.r)} retirée sans risque`, `${Gear.gemName(g.k, g.r)} removed safely`)); break; }
        /* Le résultat est fixé avant l'animation : fermer la fenêtre ne change rien */
        const need = V2.gemNeed(g.r, L), d6 = () => 1 + Math.floor(Math.random() * 6), a1 = d6(), a2 = a1 <= need && V2.gemReroll(L) ? d6() : 0, broke = (a2 || a1) <= need, sh = V2.gemShards(g.k, g.r);
        if (broke) { for (const [m, n] of Object.entries(sh)) matAdd(m, n); } else back();
        RC = {}; DV++; save();
        const z = document.getElementById('vlgemz'), end = () => {
          const zz = document.getElementById('vlgemz'); if (!zz) return;
          zz.insertAdjacentHTML('beforeend', broke ? `<div class="chdq vlgemres bad"><b>${a2 || a1}. ${T('La Gemme se brise!', 'The Gem shatters!')}</b><div class="small muted">${T(`Tu récupères ${sh.ore} éclats de forge et ${sh.herb} herbes.`, `You get back ${sh.ore} forge shards and ${sh.herb} herbs.`)}</div></div>`
            : `<div class="chdq vlgemres"><b>${a2 || a1}. ${T('Gemme retirée intacte', 'Gem removed intact')}</b><div class="small muted">${T('Elle retourne dans ton stock.', 'It goes back to your stock.')}</div></div>`);
          try { haptic(broke ? [80, 40, 80] : [40, 60, 120]); } catch (e) {}
          try { rePanel('runes'); } catch (e) {}
        };
        if (!z) { end(); break; }
        z.innerHTML = dice3d(); const st = z.firstChild;
        roll3d(st, a1, () => {
          if (!a2) { setTimeout(end, 350); return; }
          setTimeout(() => { const zz = document.getElementById('vlgemz'); if (!zz) return; zz.insertAdjacentHTML('beforeend', `<p class="small grp0">${T(`${a1} : raté, l’Atelier relance une fois…`, `${a1}: failed, the Workshop rerolls once…`)}</p>`); zz.insertAdjacentHTML('beforeend', dice3d()); roll3d(zz.lastChild, a2, () => setTimeout(end, 350)); }, 500);
        });
        break;
      }
      case 'vl-fuse': {
        const g = V2.gemParse(k), L = lv('runes'), nx = g ? V2.nextGem(g.r) : null; if (!g || nx == null || L < V2.GEM_FUSE_LV) break;
        const c = V2.fuseCost(g.r), key = 'rune_' + k, key2 = 'rune_' + V2.gemKey(g.k, nx); if (!afford(c) || (+I[key] || 0) < V2.GEM_FUSE_N) break; if (!roomFor('r:' + V2.gemKey(g.k, nx), 1, [['r:' + k, V2.GEM_FUSE_N]])) { toast(fullTxt()); break; }
        pay(c); I[key] = +I[key] - V2.GEM_FUSE_N; I[key2] = (+I[key2] || 0) + 1; try { sfx('orb'); } catch (e) {} confetti(40); refresh('runes'); toast(T(`Fusion : ${Gear.gemName(g.k, nx)}`, `Fusion: ${Gear.gemName(g.k, nx)}`)); break;
      }
      case 'vl-purify': {
        const x = V2.itemsOf(S).find(y => y.id === b.dataset.id); if (!x || !V2.curseOf(x.it)) break;
        const c = V2.purifyCost(x.it); if (!afford(c)) break;
        if (!ask(T(`Purifier ${Gear.fullName(x.it)}? Son bonus et son malus disparaissent.`, `Purify ${Gear.fullName(x.it)}? Its bonus and drawback both go away.`))) break;
        pay(c); delete x.it.cu; try { sfx('bless'); } catch (e) {} refresh('sanctuary'); try { Gear.refresh(); } catch (e) {} toast(T('Objet purifié', 'Item purified')); break;
      }
      case 'vl-curse': {
        const x = V2.itemsOf(S).find(y => y.id === b.dataset.id), cc = V2.CURSE_COST; if (!x || !V2.cursable(x.it) || lv('sanctuary') < 2 || !afford(cc)) break;
        if (!ask(T(`Lancer le rituel sur ${Gear.fullName(x.it)}? Une malédiction au hasard : gros bonus, vrai malus.`, `Perform the ritual on ${Gear.fullName(x.it)}? A random curse: big bonus, real drawback.`))) break;
        pay(cc); x.it.cu = V2.rollCurse(Math.random);
        try { sfx('bless'); } catch (e) {} refresh('sanctuary'); try { Gear.refresh(); } catch (e) {}
        notice(T(`Rituel : ${Gear.fullName(x.it)} reçoit ${T(...V2.CURSE[x.it.cu[0]].n)}`, `Ritual: ${Gear.fullName(x.it)} gets ${T(...V2.CURSE[x.it.cu[0]].n)}`));
        try { Gear.sheet(x.id); } catch (e) {} break;
      }
      case 'vl-bless': {
        const B = V2.BLESS[id]; if (!B || lv('sanctuary') < B.lv) break; const p = {gold: B.gold, herb: B.herb}; if (!afford(p)) break;
        const on = V2.blessOn(S);
        if (on && on !== id && !ask(T(`Remplacer ${T(...V2.BLESS[on].n)}?`, `Replace ${T(...V2.BLESS[on].n)}?`))) break;
        pay(p); S.bless = {id, until: Date.now() + V2.BLESS_MS}; try { sfx('bless'); } catch (e) {} confetti(40); refresh('sanctuary'); toast(T(`${T(...B.n)} active pendant 24 h`, `${T(...B.n)} active for 24 hours`)); break;
      }
      case 'vl-evo': {
        const E = V2.evolveCheck(S, k); if (!E || !E.ready || !E.cost || !afford(E.cost)) break;
        const before = compOfSp(k).img; pay(E.cost); V2.famEvolve(S, k); RC = {}; DV++; save(); rePanel('refuge'); closeAll(); evoCeremony(k, before); break;
      }
      case 'vl-egg': { const c = compSt(); if (!COMP[k] || c.own[k] || S.famDup) break; const p = eggCost(k); if (!afford(p)) break; pay(p); c.eggs = (c.eggs || 0) + 1; save(); closeAll(); compPick(k); break; }
      case 'vl-eggm': { const c = compSt(), L = compList(); if (!L.length || S.famDup || !afford(EGG_MYST)) break; pay(EGG_MYST); const s = L[Math.floor(Math.random() * L.length)];
        if (c.own[s]) { S.famDup = s; save(); rePanel('refuge'); notice(T(`Doublon : ${COMP[s].s[0]}. Vends-le ou nourris ton familier.`, `Duplicate: ${COMP[s].s[1]}. Sell it or feed your familiar.`)); break; }
        c.eggs = (c.eggs || 0) + 1; save(); closeAll(); compPick(s); break; }
      case 'vl-dupsell': { const d = S.famDup; if (!d) break; delete S.famDup; S.gold = goldN() + DUP_GOLD; save(); rePanel('refuge'); toast(T(`+${DUP_GOLD} Or`, `+${DUP_GOLD} Gold`)); break; }
      case 'vl-dupfeed': { const d = S.famDup; if (!d) break; delete S.famDup; feedFam(d, DUP_XP); save(); rePanel('refuge'); toast(T(`+${DUP_XP} XP pour ${COMP[d].s[0]}`, `+${DUP_XP} XP for ${COMP[d].s[1]}`)); break; }
      case 'vl-fam': { const c = compSt(); if (!c.own[k]) break; c.act = k; refresh('refuge'); toast(T(`${compOf().name} t’accompagne`, `${compOf().name} is with you`)); break; }
      case 'vl-guild': closeAll(); S.settings.gTab = 'raid'; setRoot('guild'); render(); if (S.guild && S.guild.id) go('gguild'); break;
      case 'vl-raid': closeAll(); S.settings.gTab = 'raid'; setRoot('guild'); render(); go('graid'); break;
    }
  }

  /* ---------- Styles ---------- */
  let styled = false;
  function css() {
    if (styled) return; styled = true;
    const st = document.createElement('style'); st.id = 'vlcss';
    st.textContent = `
.vlw{margin:-16px -16px 0;position:relative;display:flex;flex-direction:column;overflow:hidden;height:calc(100vh - var(--hdh,56px) - var(--navh,72px));height:calc(100dvh - var(--hdh,56px) - var(--navh,72px));min-height:420px;overscroll-behavior:none;touch-action:manipulation}
.vlw > .vltop{flex:none;position:relative;top:auto}
.vlbox{flex:1;position:relative;overflow:hidden;background:#0b0d12}.vlscr{position:absolute;inset:0;overflow:hidden}.vlscr > .vlmap{position:absolute;left:0;right:0;bottom:0}
@media (min-aspect-ratio:27/50){.vlscr{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}.vlscr::-webkit-scrollbar{display:none}.vlscr > .vlmap{position:relative}}
html:has(.vlw) body,#app:has(.vlw){padding-bottom:0!important;margin-bottom:0!important}
.vltok{position:absolute;z-index:16;transform:translate(-50%,-100%);padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.vltok::before{content:'';position:absolute;left:12%;right:12%;bottom:-3%;height:9%;border-radius:50%;background:radial-gradient(closest-side,#000a,#0000)}
.vltok img{position:relative;display:block;width:100%;object-fit:contain;filter:drop-shadow(0 0 1px #000) drop-shadow(0 3px 5px #0008);transform-origin:50% 100%}
.vltok.hero{width:15%}.vltok.hero img{aspect-ratio:2/3;animation:vlBreath 4.2s ease-in-out infinite}
.vltok.fam{width:10%}.vltok.fam img{aspect-ratio:1;animation:vlBob 2.8s ease-in-out infinite}.vltok.fam.egg{width:7%}
.vltok:active img{transform:scale(.94)}
@keyframes vlBreath{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.015)}}
@keyframes vlBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6%)}}
@media (prefers-reduced-motion:reduce){.vltok img{animation:none}}
.vlhub{margin-top:14px}
.vltop{position:sticky;top:var(--hdh,56px);z-index:120;background:color-mix(in srgb,#0b0d12 88%,transparent);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.vlres{display:flex;gap:4px;justify-content:space-between;padding:7px 8px;background:color-mix(in srgb,#0b0d12 82%,transparent);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-bottom:1px solid #ffffff14}
.vldev{margin:0 auto 6px;width:max-content;max-width:calc(100% - 8px);display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px;border-radius:14px;background:rgba(12,14,18,.82);border:1px solid rgba(201,168,106,.35);box-shadow:0 2px 10px rgba(0,0,0,.5)}
.vldev>div{display:flex;gap:1px;max-width:100%;overflow-x:auto;scrollbar-width:none}.vldevn{font-size:10px;color:#9a917e;padding:2px 6px}.vldev button{border:0;background:none;color:#cfc6b2;font-size:10px;white-space:nowrap;padding:4px 5px;border-radius:999px;display:inline-flex;align-items:center}.vldev button.on{background:var(--accent);color:#111;font-weight:700}
.vlgoal{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px;width:100%;padding:6px 10px;border:0;border-bottom:1px solid #9a744455;background:linear-gradient(180deg,#2e2014ee,#1c130bee);color:#f0dfbf;font:600 12.5px Georgia,'Times New Roman',serif;text-align:left;cursor:pointer}
.vlgoal b{font-weight:700;color:#f0d49c}.vlgoal.ready{background:linear-gradient(180deg,#8f4a17ee,#5a2a0eee);animation:vlgp 2s ease-in-out infinite}.vlgoal.ready b{color:#fff3d6}
@keyframes vlgp{50%{box-shadow:inset 0 0 18px #e2833a88}}
.vlgp{display:inline-flex;gap:8px;font:12px system-ui,sans-serif;color:#d9c7a3}.vlgp span{display:inline-flex;align-items:center;gap:3px}.vlgp i{font-style:normal;font-size:10.5px;opacity:.95;margin-left:2px}.vlgp i::before{content:'· '}.vlgp .ok{color:#9be07a}.vlgp .no{color:#f08a7a}
.vlbimg{display:block;flex:none;background-repeat:no-repeat;border-radius:12px;filter:drop-shadow(0 6px 10px #0008)}.vlcost b small{display:block;font-weight:500;font-size:11.5px;text-align:right}.vlcost b small.ok{color:#9be07a}.vlcost b small.no{color:#f08a7a}
@media (prefers-reduced-motion:reduce){.vlgoal.ready{animation:none}}
.vlr{display:inline-flex;align-items:center;gap:4px;min-width:0;font-size:13px;color:#f1ead8;transition:color .3s}button.vlr{background:none;border:0;padding:4px 2px;margin:-4px 0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.vlpr{white-space:nowrap}.vlno,.vlno .ico{color:#ff8f7a!important}.vlin button[disabled]{pointer-events:none}.vlr.up{animation:vlrUp .6s ease-out}.vlr.dn{animation:vlrDn .6s ease-out}
@keyframes vlrUp{30%{transform:scale(1.22);color:#9be28a}}@keyframes vlrDn{30%{transform:scale(1.22);color:#ff8f7a}}
@media (prefers-reduced-motion:reduce){.vlr.up,.vlr.dn{animation:none}}.vlr b{font-variant-numeric:tabular-nums;font-weight:700}.vlr .ico{flex:none;color:#d8c08a}
.vlmap{position:relative;width:100%;aspect-ratio:1080/1920;overflow:hidden;contain:layout paint;background:#1a1d16}
.vlmap{aspect-ratio:9/16}
.vlchips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.vlchips button{display:inline-flex;align-items:center;gap:4px;border:1px solid #ffffff22;background:none;color:inherit;border-radius:999px;padding:6px 10px;font-size:12.5px}.vlchips button.on{background:var(--accent);color:#111;font-weight:700;border-color:transparent}
.vlfx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:10}
.vlhit,.vlpin{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.vlbg{display:block;width:100%;height:100%;pointer-events:none;user-select:none}
.vlly{position:absolute;pointer-events:none;user-select:none;opacity:1;transition:opacity .35s ease}
.vlly.vlin{opacity:0}
.vlfade{position:absolute;inset:0;z-index:9;pointer-events:none;opacity:1;transition:opacity .45s ease}.vlfade.out{opacity:0}.vlfade>img{position:absolute;inset:0;width:100%;height:100%}
.vlly.vlflash{animation:vlflash .9s ease-out}
@keyframes vlflash{0%{filter:brightness(2) sepia(.8) saturate(2.5) drop-shadow(0 0 14px #ffd27a)}100%{filter:none}}
.vlly.vlwork{animation:vlshake .26s linear infinite;filter:brightness(.6) saturate(.6)}
.vlhit{position:absolute;background:none;border:0;padding:0;margin:0;cursor:pointer;border-radius:18px;-webkit-tap-highlight-color:transparent}
.vlhit:active{background:radial-gradient(closest-side,rgba(255,215,130,.16),transparent)}
.vlpin{position:absolute;z-index:20;transform:translate(-50%,-50%);display:flex;align-items:center;gap:4px;white-space:nowrap;padding:2px 7px;border-radius:999px;background:rgba(14,18,26,.78);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border:1px solid rgba(201,168,106,.5);color:#efe6d0;font-size:10px;line-height:1.35;box-shadow:0 1px 5px rgba(0,0,0,.45);cursor:pointer}
.vlpin::after{content:'';position:absolute;inset:-10px -6px}
.vlpin b{font-weight:600}.vlpin i{font-style:normal;color:#d8c08a;display:inline-flex;align-items:center;gap:3px}
.vlpin.ruin{border-color:color-mix(in srgb,var(--accent) 70%,transparent)}.vlpin.ruin i{color:var(--accent)}
.vlplay{position:absolute;left:10px;bottom:10px;z-index:60;display:flex;align-items:center;gap:9px;padding:9px 16px 9px 12px;border-radius:14px;border:1px solid #c9a86a88;background:linear-gradient(180deg,#2e2014f2,#1a120bf2);color:#f0dfbf;box-shadow:0 6px 18px #000b,inset 0 1px 0 #ffffff1a;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.vlplay b{display:block;font:700 15px Georgia,'Times New Roman',serif;letter-spacing:.3px}.vlplay small{display:block;font-size:11.5px;color:#cdb689}.vlplay .ico{flex:none;color:#e2a24c}
.vlplay.go{border-color:#f0b860;background:linear-gradient(180deg,#e0963c,#b0621f);color:#1d1006;animation:vlplayG 2.4s ease-in-out infinite}.vlplay.go small{color:#3a2208}.vlplay.go .ico{color:#1d1006}.vlplay:active{transform:scale(.97)}
@keyframes vlplayG{50%{box-shadow:0 6px 22px #000b,0 0 18px 2px #f0a04a88,inset 0 1px 0 #ffffff33}}@media (prefers-reduced-motion:reduce){.vlplay.go{animation:none}}
.vlpin .vldot{width:8px;height:8px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 1.5px #16110b}
.vlpin .vlup{width:7px;height:7px;border-radius:50%;background:#ffd27a;box-shadow:0 0 6px 1px #ffb347;animation:vlpulse 1.6s ease-in-out infinite}
@keyframes vlpulse{50%{transform:scale(1.35);box-shadow:0 0 10px 3px #ffb347}}
.vlhint{margin:10px 16px 0;font-size:13px;color:var(--muted);text-align:center}
.vlhd{display:flex;align-items:center;gap:8px;margin-bottom:8px}.vlhd h2{flex:1;margin:0;font-size:19px}.vlhd>.ico{color:var(--accent)}
.vllv{font-size:13px;color:var(--muted);font-weight:600}
.vlpimg{display:flex;justify-content:center;margin:-4px 0 6px}.vlpimg .vlbimg{width:min(260px,74%)}.vlpimg img{width:min(220px,62%);aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 8px 10px #0008)}
.vlupb{margin:0 0 6px}
.vlsec{margin-top:14px}.vlh3{display:flex;align-items:center;gap:6px;font-size:15px;margin:0 0 8px}.fevo{text-align:center}.fevost{position:relative;width:200px;height:200px;margin:4px auto 10px}.fevost img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.fevo0{animation:fevo0 1.5s ease-in forwards}.fevo1{opacity:0;animation:fevo1 .9s 1.4s ease-out forwards}.fevofl{position:absolute;inset:-30px;border-radius:50%;background:radial-gradient(circle,#fff 0,#fde68a88 35%,transparent 70%);opacity:0;animation:fevofl 1.1s .9s ease-out forwards}
@keyframes fevo0{0%{transform:scale(1);filter:none}60%{transform:scale(1.04) rotate(-2deg);filter:brightness(1.6) drop-shadow(0 0 16px #fde68a)}80%{transform:scale(1.08) rotate(2deg);filter:brightness(3)}100%{opacity:0;transform:scale(1.15);filter:brightness(4)}}
@keyframes fevo1{0%{opacity:0;transform:scale(.7);filter:brightness(3)}100%{opacity:1;transform:scale(1);filter:drop-shadow(0 0 18px #fde68a99)}}
@keyframes fevofl{0%{opacity:0;transform:scale(.4)}35%{opacity:1}100%{opacity:0;transform:scale(1.3)}}
@media (prefers-reduced-motion: reduce){.fevo0{display:none}.fevo1{opacity:1;animation:none}.fevofl{display:none}}
.vlh4{margin:10px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.vlp0{margin:0 0 8px}
.vlrow{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:14px;background:var(--card2,#ffffff0a);margin-bottom:6px;width:100%;text-align:left;border:1px solid transparent;color:inherit}
.vlrow.off{opacity:.55}.vlcl{display:block;flex:0 0 100%;width:100%;font-size:.92em;margin-top:2px;text-align:center}.vlrow.wrap{flex-wrap:wrap}.vlrow.wrap>.vlrt{flex:1 1 calc(100% - 52px)}.vlrow.wrap.vlfam>.vlrt{flex:1 1 150px}.vlfam>img{width:92px;height:92px}.vlrow.wrap>.row{width:100%;justify-content:flex-end}.vlrow.sel{border-color:var(--accent)}
.vlrow img{flex:none;border-radius:10px;object-fit:contain}
.vlrt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.vlrt b{font-size:14px}.vlrt small{font-size:12px;color:var(--muted);line-height:1.35}
.vlrow .btn.sm{white-space:nowrap;display:inline-flex;align-items:center;gap:4px}
.vlart{flex:none;display:grid;place-items:center;border-radius:12px;background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent)}
.vlon{font-size:11px;font-weight:700;color:var(--accent);white-space:nowrap}
.vlxp{display:block;height:5px;border-radius:9px;background:#ffffff14;overflow:hidden;margin-top:3px}.vlxp b{display:block;height:100%;background:var(--accent)}
.vlmats{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px;margin-bottom:8px}.vlmats .vlr{flex-direction:column;align-items:flex-start;padding:8px 10px;border-radius:12px;background:var(--card2,#ffffff0a);color:inherit}.vlmats .vlr small{font-size:11px;color:var(--muted)}
.vlcost{display:flex;flex-direction:column;gap:6px;margin-bottom:6px}
.vlci{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:var(--card2,#ffffff0a)}.vlci span{flex:1}.vlci b{font-variant-numeric:tabular-nums}.vlci.no b{color:#f87171}
.vlnext{display:flex;align-items:center;gap:12px;padding:10px;border-radius:14px;background:color-mix(in srgb,var(--accent) 10%,transparent);margin-bottom:12px}.vlnimg{width:96px;height:auto;max-height:96px;object-fit:contain;flex:none}.vlnimg.vlbimg{width:104px;max-height:none}
.vlsock{display:flex;gap:8px;margin-bottom:8px}.vlsk{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 4px;border-radius:14px;border:1.5px dashed #ffffff33;color:var(--muted);background:none;font-size:11px}.vlsk.on{--rc:var(--accent);border-style:solid;border-color:var(--rc);color:var(--rc);background:color-mix(in srgb,var(--rc) 10%,transparent)}.vlcut{display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:6px}.vlgemres{margin-top:10px}.vlgemres.bad b{color:#fb7185}#vlgemz .d3stage{margin:8px auto}
.vldone{text-align:center}.vldone .vldimg{width:min(260px,78%);margin:0 auto;animation:vlpop .7s cubic-bezier(.2,1.6,.4,1)}.vldone img{width:min(220px,70%);aspect-ratio:1;object-fit:contain;animation:vlpop .7s cubic-bezier(.2,1.6,.4,1)}.vldone h2{margin:4px 0 8px}
@keyframes vlpop{from{transform:scale(.6);opacity:0}}
@keyframes vlshake{25%{transform:translateX(-1.5px) rotate(-.4deg)}75%{transform:translateX(1.5px) rotate(.4deg)}}
.vlscaf{position:absolute;inset:10% 14% 18%;pointer-events:none;border:2px solid #c69a5a;border-radius:4px;background:repeating-linear-gradient(90deg,#0000 0 22%,#c69a5a88 22% 24%),repeating-linear-gradient(0deg,#0000 0 30%,#c69a5a88 30% 33%)}
.vlscaf i{position:absolute;left:50%;top:40%;width:5px;height:5px;border-radius:50%;background:#ffd27a;box-shadow:0 0 6px 2px #ffb347;animation:vlspark 1s ease-out infinite}
.vlscaf i:nth-child(2){animation-delay:.12s;--dx:-30px}.vlscaf i:nth-child(3){animation-delay:.25s;--dx:26px}.vlscaf i:nth-child(4){animation-delay:.37s;--dx:-14px}.vlscaf i:nth-child(5){animation-delay:.5s;--dx:34px}.vlscaf i:nth-child(6){animation-delay:.62s;--dx:-36px}.vlscaf i:nth-child(7){animation-delay:.75s;--dx:12px}.vlscaf i:nth-child(8){animation-delay:.87s;--dx:-6px}
@keyframes vlspark{from{transform:translate(0,0);opacity:1}to{transform:translate(var(--dx,20px),-42px);opacity:0}}
.altabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:2px 0 8px}.altab{display:flex;align-items:center;justify-content:center;gap:7px;min-height:42px;border-radius:10px;border:1px solid #8a6a3c;background:linear-gradient(180deg,#b79a68,#9a7c4c);color:#3a2614;font:700 15px Georgia,'Noto Serif',serif;opacity:.62;cursor:pointer}.altab.on{opacity:1;background:linear-gradient(180deg,#f3dfae,#dcb877);border-color:#ffd27a;box-shadow:0 0 14px #ffb34780}
.albox{position:relative;width:min(100%,54vh);width:min(100%,54dvh);aspect-ratio:960/965;margin:0 auto;border-radius:10px;overflow:hidden;container-type:inline-size;box-shadow:0 6px 18px #0009}.albox .alimg{display:block;width:100%;height:100%}.altf{position:absolute;left:33.75%;top:3.1%;width:32.7%}.alt{position:absolute;left:30%;right:30%;top:4.6%;text-align:center;font:700 6.4cqw Georgia,'Noto Serif',serif;color:#4a2c17;letter-spacing:.04em}
.all{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:700 4cqw Georgia,'Noto Serif',serif;color:#3a2315}
.als{position:absolute;display:grid;place-items:center;border-radius:4px}.als:not(.mat){background:radial-gradient(circle,#5a4a3e,#33291f)}.als.res{background:radial-gradient(circle,#8a6a36,#2c2016)}.als img{width:86%!important;height:86%!important;object-fit:contain}.als.mat>i{position:absolute;inset:0;border-radius:4px;mix-blend-mode:color;background:#6f8f55;opacity:.85}.als.wood>i{background:#c07a35}.als.mat::after{content:'';position:absolute;inset:0;border-radius:4px;mix-blend-mode:overlay;background:#ffffff59}
.als em{position:absolute;right:3%;bottom:3%;z-index:1;font:700 max(11px,3.3cqw) system-ui,sans-serif;padding:0 .4em;border-radius:6px;background:#140d08e0;color:#b7f09a}.als.no em{color:#ff9a86}.als.no>img,.als.no>i{opacity:.35}
.albox:not(.ok) .res img{opacity:.55;filter:saturate(.5)!important}
.alfire{position:absolute;width:16%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;background:radial-gradient(circle,#ffcf6a99,#ff8a1f44 45%,#0000 70%);opacity:.35}.albox.go .alfire{animation:alfi .28s ease-in-out infinite alternate}.albox.go::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,#0000 35%,#ffe3a055 50%,#0000 65%);background-size:260% 100%;animation:alsw 1.1s linear}.albox.go .res{animation:alre 1.1s ease-in}.als.res.pop{animation:alpop .55s ease-out}
@keyframes alfi{from{opacity:.6;transform:translate(-50%,-50%) scale(1)}to{opacity:1;transform:translate(-50%,-56%) scale(1.5)}}@keyframes alsw{from{background-position:130% 0}to{background-position:-60% 0}}@keyframes alre{to{box-shadow:0 0 34px 8px #ffd27a}}@keyframes alpop{0%{transform:scale(.8);box-shadow:0 0 40px 14px #ffd27a}60%{transform:scale(1.1)}100%{transform:none}}
.alinf{margin:10px 0 4px}.alinf>b{font-size:16px}.alinf p{margin:3px 0 8px;line-height:1.35}.alinf .alwhy{color:#ffb08f}.alh{margin-top:14px}.alg{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:10px 8px}
.alt2{min-width:0;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:4px}.alt2>span{position:relative;display:grid;place-items:center;aspect-ratio:1;border-radius:10px;border:1.5px solid #8a7a5c;background:radial-gradient(circle at 50% 35%,#3a3026,#15110d)}.alt2.on>span{outline:2.5px solid var(--accent);outline-offset:1px}.alt2.off{opacity:.5}.alt2 em{position:absolute;right:4px;bottom:4px;font:700 11.5px system-ui,sans-serif;padding:1px 5px;border-radius:7px;background:#0b0d11d9;color:#f5f5f4;display:inline-flex;align-items:center;gap:2px}.alt2 .vlup{position:absolute;left:6px;top:6px}.alt2 small{font-size:11px;line-height:1.2;text-align:center}
@media (prefers-reduced-motion:reduce){.albox.go *,.albox.go::after,.als.res.pop{animation:none!important}}
.vlham{position:absolute;left:50%;top:6%;transform:translateX(-50%);color:#ffd27a;filter:drop-shadow(0 0 4px #000);animation:vlhit .52s ease-in-out infinite;transform-origin:80% 80%}
@keyframes vlhit{0%,100%{transform:translateX(-50%) rotate(-25deg)}50%{transform:translateX(-50%) rotate(20deg)}}
.vlbar{position:absolute;left:8%;right:8%;bottom:-14px;height:6px;border-radius:9px;background:#0009;overflow:hidden}.vlbar b{display:block;height:100%;width:0;background:linear-gradient(90deg,#f59e0b,#ffd27a);animation:vlfill 1.55s linear forwards}
@keyframes vlfill{to{width:100%}}
@media (prefers-reduced-motion:reduce){.vlup,.vlly.vlwork,.vlham,.vlscaf i,.vlly.vlflash{animation:none}.vlly{transition:none}}
`;
    document.head.appendChild(st);
  }

  return {view, header, act, open, css, resIc, resInfo, station, resBar, resSync, costRows, BUILD_FN, panel, pic, BOX, check, lv, name, ICON, refresh: () => { const el = document.querySelector('#vlst [data-vlin], #vlp [data-vlin]'); if (el) rePanel(el.dataset.vlin); else if (cur().v === 'vint') rePanel(cur().k); }, THEMES, theme, nightOf, seasonOf, SEASONS, MAN, _fx: () => ({run: !!FX.raf, th: FX.th, n: FX.p.length, amb: FX.p.filter(p => p.k === 'n' || p.k === 'f').length, water: !!(FX.mask && FX.mask.complete && FX.mask.naturalWidth), mask: FX.mask ? FX.mask.getAttribute('src') : '', FALLS, POOLS, frames: FX.frames, on: fxOn()}), BASE: THEMES.day.base, LEVELS, HIT, ORDER, MIXES, _check: check};
})();
