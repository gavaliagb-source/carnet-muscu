/* Donjon roguelite (V1), étape 2 : écrans de carte et de combat.
   Ce fichier ne fait que de l'affichage : toutes les règles sont dans rogue-runes.js, rogue-map.js et rogue-engine.js.
   Il ne lit de l'appli que la fiche du joueur (niveau, attributs, arme, familier, séances du jour) et n'écrit que dans S.rogue.
   L'Or du Donjon est un Or de run séparé : seul un petit montant plafonné est versé en Or réel à la fin d'une run. */
const RogueUI = (() => {
  const R = RogueRunes, M = RogueMap, E = RogueEngine;
  const KEY_MAX = 5, START_KEYS = 3, UNLOCK_LV = 5;
  const PAY = {win: 5, winCap: 30, boss: 50, infinite: 10, cap: 150};
  /* Images déjà livrées dans assets/dungeon/ (sans l'extension .webp). Tant qu'une image manque, un dessin de remplacement est affiché, sans requête réseau. */
  const ART = new Set(['arena_dungeon_bg', 'boss_colosse', 'boss_devoreur', 'boss_givrefer', 'elite_alchimiste', 'elite_chevalier', 'elite_hydre', 'mob_araignee', 'mob_golem', 'mob_loup', 'mob_sentinelle', 'mob_spectre', 'rune_bastion', 'rune_belier', 'rune_citadelle', 'rune_contre', 'rune_critique', 'rune_dette', 'rune_echo', 'rune_epines', 'rune_familier', 'rune_faucheuse', 'rune_hemorragie', 'rune_lame', 'rune_lingot', 'rune_metronome', 'rune_midas', 'rune_miroir', 'rune_plaie', 'rune_rempart', 'rune_sanguinaire', 'rune_surcharge', 'rune_tempete', 'rune_tempo', 'rune_titan', 'rune_vampire']);
  const ART_DIR = 'assets/dungeon/';
  const t = (fr, en) => T(fr, en);
  const st = () => (S.rogue = S.rogue || {keys: START_KEYS, seen: [], unlocked: [], run: null, combat: null, best: 0, runs: 0});

  /* ---------- Icônes au trait, dans le style de l'appli ---------- */
  const P = {
    combat: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/>',
    elite: '<circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M8 20v2h8v-2M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>',
    mystery: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
    shop: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    camp: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    boss: '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/>',
    drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    repeat: '<path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1M12 6v2m0 8v2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', close: '<path d="M18 6 6 18M6 6l12 12"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.05Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    weak: '<path d="M12 5v14M19 12l-7 7-7-7"/>', check: '<path d="M20 6 9 17l-5-5"/>', star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>'
  };
  const i = (k, sz = 18) => `<svg class="dnji" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || ''}</svg>`;

  const RAR = {common: ['Commune', 'Common', '#9aa4b2'], rare: ['Rare', 'Rare', '#60a5fa'], epic: ['Épique', 'Epic', '#c084fc']};
  const ARCH = {echo: 'repeat', fort: 'shield', bleed: 'drop', gold: 'coin'};
  const TIER = {mob: '#7c8798', elite: '#c084fc', boss: '#ffb020'};
  const NODE = {combat: ['Combat', 'Fight'], elite: ['Élite', 'Elite'], mystery: ['Mystère', 'Mystery'], shop: ['Boutique', 'Shop'], camp: ['Feu de camp', 'Campfire'], boss: ['Boss', 'Boss']};
  const PLUS_NOTE = {metronome: ['Version + : donne aussi 10 de Bouclier.', 'Plus version: also grants 10 Shield.'], bastion: ['Version + : +5 Bouclier à chaque tour.', 'Plus version: +5 Shield every turn.'],
    miroir: ['Version + : copie sa voisine en version +.', 'Plus version: copies its neighbour as a plus Rune.'], familier: ['Version + : la prochaine attaque fait ×1,75.', 'Plus version: the next attack deals ×1.75.'],
    critique: ['Version + : les critiques font ×2,3.', 'Plus version: crits deal ×2.3.']};

  const num = v => String(v).replace('.', isEN() ? '.' : ',');
  const name = pair => t(pair[0], pair[1]);
  function runeText(rune) {
    const d = R.get(rune.id), raw = t(d.desc[0], d.desc[1]), v = R.val(rune);
    const shown = /#\s?%/.test(raw) ? Math.round(v * 100) : v;
    return raw.replace('#', num(shown)) + (rune.plus && PLUS_NOTE[rune.id] ? ' ' + name(PLUS_NOTE[rune.id]) : '');
  }
  const runeName = rune => name(R.get(rune.id).name) + (rune.plus ? ' +' : '');
  const art = (file, fallback) => ART.has(file) ? `<img src="${ART_DIR}${file}.webp" alt="" decoding="async" draggable="false">` : fallback;
  function runeTile(rune, cls = '') {
    if (!rune) return `<span class="dnjrune vide ${cls}">${i('plus', 20)}</span>`;
    const d = R.get(rune.id), c = RAR[d.rarity][2];
    return `<span class="dnjrune ${cls}${rune.off ? ' off' : ''}${ART.has('rune_' + rune.id) ? ' art' : ''}" style="--rc:${c}">${art('rune_' + rune.id, i(ARCH[d.arch], 26))}${rune.plus ? '<em>+</em>' : ''}<small>${esc(name(d.name).replace(/^Rune (d’)?/, ''))}</small></span>`;
  }
  const enemyArt = (id, tier) => art((tier === 'mob' ? 'mob_' : tier + '_') + id, `<span class="dnjph" style="--tc:${TIER[tier]}">${i(tier === 'boss' ? 'boss' : tier === 'elite' ? 'elite' : 'combat', 64)}</span>`);

  /* ---------- Fiche du joueur et bonus de séance du jour ---------- */
  function sheet() {
    const A = attrSt(), eq = eqCur(), lvl = hunter().lvl;
    const power = Math.max(...['f', 'e', 'd', 's'].map(k => attrEv(attrV(k))));
    let familiar = null;
    try { if (compOn()) { const el = COMP_EL[compSt().act]; familiar = el === 'gla' || el === 'lum' ? 'heal' : el === 'ter' ? 'break' : compSt().act ? 'damage' : null; } } catch (e) {}
    return E.playerStats({level: lvl, endurance: Math.round(attrEv(attrV('e'))), weaponBonus: eq ? eq.bon || 0 : 0, power,
      critChance: .1 + (attrB.crit() || 0), classKey: A.cls || 'g', weapon: (wpAtkK() || 'wpn').slice(2), familiar});
  }
  function todayBonuses() {
    const day = dkey(new Date()), today = S.history.filter(h => dkey(h.date) === day);
    const sets = today.flatMap(h => h.exercises.flatMap(e => work(e.sets)));
    return {pr: hsPR(today) > 0, cardio: sets.some(x => x.u === 'c' && +x.r > 0), heavy: sets.filter(x => x.u !== 'c' && x.u !== 's' && +x.w > 0 && +x.r > 0 && +x.r <= 6).length >= 5};
  }
  const BONUS = {pr: [['Record battu aujourd’hui', 'Record broken today'], ['1er coup de chaque combat : critique garanti', '1st hit of each fight: guaranteed crit']],
    cardio: [['Cardio fait aujourd’hui', 'Cardio done today'], ['+1 PA au tour 1 de chaque combat', '+1 AP on turn 1 of each fight']],
    heavy: [['Séance lourde aujourd’hui', 'Heavy session today'], ['Tes attaques ignorent 50 % de la Garde', 'Your attacks ignore 50% of Guard']]};

  /* ---------- Clés ---------- */
  function onWorkout(session) {
    const G = st();
    if (!session || G.seen.includes(session.id) || hsSets([session]) < 3) return;
    G.seen = [...G.seen, session.id].slice(-30);
    if (G.keys >= KEY_MAX) return;
    G.keys++;
    setTimeout(() => toast(t(`Clé de Donjon gagnée (${G.keys}/${KEY_MAX})`, `Dungeon Key earned (${G.keys}/${KEY_MAX})`)), 5200);
  }

  /* ---------- Fenêtre plein écran ---------- */
  let el = null, sel = -1, busy = false, fast = false, view = null;
  function open() {
    if (el) return;
    css();
    el = document.createElement('div'); el.id = 'rogue'; el.className = 'dnj';
    el._onclose = () => { el = null; sel = -1; busy = false; try { render(); } catch (e) {} };
    el.addEventListener('click', onClick);
    el.addEventListener('pointerdown', onDown);
    document.body.appendChild(el); modals.push(el);
    try { hSync(); } catch (e) {}
    draw();
  }
  const close = () => { if (el && modals[modals.length - 1] === el) closeModal(); };
  const persist = () => { try { save(); } catch (e) {} };

  /* ---------- Déroulement d'une run ---------- */
  const run = () => st().run, combat = () => st().combat;
  function start() {
    const G = st();
    if (G.run || G.keys < 1) return;
    G.keys--; G.runs++;
    const seed = (hashStr('rg' + Date.now() + '|' + G.runs) ^ Math.floor(Math.random() * 2 ** 31)) | 0;
    G.run = {...E.newRun({seed, player: sheet(), gold: 0, bonuses: todayBonuses()}), id: uid(), phase: 'map', pending: null, bossDown: false, infWins: 0};
    persist(); draw();
  }
  function payout(r) { return Math.min(PAY.cap, Math.min(PAY.winCap, r.stats.wins * PAY.win) + (r.bossDown ? PAY.boss : 0) + r.infWins * PAY.infinite); }
  function endRun(reason) {
    const G = st(), r = G.run;
    if (!r) return;
    const gold = payout(r);
    G.best = Math.max(G.best || 0, r.floor);
    G.last = {reason, floor: r.floor, wins: r.stats.wins, maxHit: r.stats.maxHit, gold, runes: r.runes.filter(Boolean), boss: r.bossDown};
    G.run = null; G.combat = null;
    if (gold) giveGold('rogue', r.id, gold); else persist();
    draw();
  }
  function unlockNew(r) {
    const G = st(), fresh = r.earned.filter(id => !G.unlocked.includes(id));
    if (!fresh.length) return;
    G.unlocked = [...G.unlocked, ...fresh];
    fresh.forEach((id, k) => setTimeout(() => toast(t(`Rune débloquée pour toujours : ${name(R.get(id).name)}`, `Rune unlocked forever: ${name(R.get(id).name)}`)), 600 + k * 900));
  }
  const pool = () => [...R.starters(), ...st().unlocked];
  function enter(id) {
    const G = st(), r = G.run, node = M.choices(r.map, r.nodeId).find(n => n.id === id);
    if (!node || r.phase !== 'map') return;
    r.floor = node.floor; r.nodeId = node.id; r.nodeType = node.type;
    if (node.enemy) {
      r.player = {...sheet(), maxHp: r.player.maxHp}; r.bonuses = todayBonuses();
      G.combat = E.startCombat(r, node.enemy, node.floor); r.phase = 'combat'; sel = -1;
    } else if (node.type === 'camp') r.phase = 'camp';
    else if (node.type === 'mystery') {
      const roll = M.rng(r.rng), heal = roll.next() < .5; r.rng = roll.state;
      const amount = heal ? Math.round(r.player.maxHp * .2) : 30;
      if (heal) r.hp = Math.min(r.player.maxHp, r.hp + amount); else r.gold += amount;
      r.pending = {note: heal ? t(`Une source claire : +${amount} PV.`, `A clear spring: +${amount} HP.`) : t(`Un coffre oublié : +${amount} Or de run.`, `A forgotten chest: +${amount} run Gold.`)}; r.phase = 'note';
    } else { r.pending = {note: t('Le marchand de Runes installe encore son étal. Il ouvrira à la prochaine mise à jour.', 'The Rune merchant is still setting up. He opens in the next update.')}; r.phase = 'note'; }
    persist(); draw();
  }
  function afterNode() {
    const r = run();
    r.pending = null; r.phase = 'map';
    if (r.floor >= r.map.floors.length) {
      if (!r.infinite) { r.phase = 'bossWin'; } else r.map = M.extend(r.map);
    }
    persist(); draw();
  }
  function combatDone() {
    const G = st(), c = G.combat, before = G.run;
    const r = {...E.finishCombat(before, c), id: before.id, phase: before.phase, pending: null, bossDown: before.bossDown, infWins: before.infWins, infinite: before.infinite, nodeType: before.nodeType};
    G.run = r; G.combat = null; unlockNew(r);
    if (c.over === 'lose') { endRun('lose'); return; }
    if (r.floor > M.FLOORS) r.infWins++;
    if (c.enemy.tier === 'boss' && r.floor === M.FLOORS) r.bossDown = true;
    const out = E.rollReward(r, c.enemy.tier === 'mob' ? 'combat' : c.enemy.tier, pool());
    Object.assign(r, {rng: out.run.rng, gold: r.gold + out.reward.gold, pending: out.reward, phase: 'reward'});
    persist(); draw();
  }
  function takeRune(id, slot) {
    const r = run(), free = r.runes.findIndex(x => !x);
    if (slot == null && free < 0) { r.pending.choose = id; draw(); return; }
    r.runes[slot == null ? free : slot] = {id};
    afterNode();
  }

  /* ---------- Actions de combat et animations ---------- */
  const wait = ms => new Promise(done => setTimeout(done, fast ? Math.min(ms, 30) : ms));
  function float(target, text, cls = '') {
    const host = el && el.querySelector(target);
    if (!host) return;
    const f = document.createElement('b'); f.className = 'dnjfloat ' + cls; f.textContent = text;
    f.style.left = 30 + Math.random() * 40 + '%';
    host.appendChild(f); setTimeout(() => f.remove(), 1100);
  }
  const bump = (target, cls) => { const n = el && el.querySelector(target); if (!n) return; n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };
  function bars() {
    if (!el || !view) return;
    const set = (q, cur, max) => { const n = el.querySelector(q); if (n) n.style.width = Math.max(0, Math.min(100, cur / max * 100)) + '%'; };
    const txt = (q, v) => { const n = el.querySelector(q); if (n) n.textContent = v; };
    set('[data-rg-ehp]', view.ehp, view.emax); txt('[data-rg-ehpt]', `${R.fmt(Math.max(0, view.ehp))} / ${R.fmt(view.emax)}`);
    set('[data-rg-php]', view.php, view.pmax); txt('[data-rg-phpt]', `${Math.max(0, view.php)} / ${view.pmax}`);
    txt('[data-rg-sh]', R.fmt(view.sh)); txt('[data-rg-guard]', R.fmt(view.guard)); txt('[data-rg-bleed]', R.fmt(view.bleed));
  }
  async function playback(events) {
    let absorbed = 0;
    for (const ev of events) {
      if (!el) return;
      if (ev.t === 'guard') { absorbed = ev.absorbed; view.guard -= ev.absorbed; }
      else if (ev.t === 'hit') {
        const total = el.querySelector('[data-rg-total]');
        for (const s of ev.steps) {
          bump(`[data-rg-slot="${s.slot}"]`, 'pop');
          if (total) { total.textContent = (s.op === 'crit' ? t('crit', 'crit') + ' +' + Math.round(s.value * 100) + ' %' : s.op + num(Math.round(s.value * 100) / 100)) + '  →  ' + R.fmt(s.total); total.classList.add('on'); }
          await wait(150);
        }
        view.ehp -= Math.max(0, ev.dmg - absorbed); absorbed = 0;
        float('.dnjenemy', R.fmt(ev.dmg) + (ev.crit ? '!' : ''), ev.crit ? 'crit' : ev.action === 'riposte' ? 'rip' : '');
        bump('.dnjenemy .dnjport', 'shake'); try { sfx(ev.crit ? 'heavy' : 'slash'); if (ev.crit) haptic(30); } catch (e) {}
        bars(); await wait(ev.retrigger ? 230 : 320);
        if (total) total.classList.remove('on');
      } else if (ev.t === 'retrigger') { float('.dnjrunes', t('Écho !', 'Echo!'), 'note'); await wait(120); }
      else if (ev.t === 'bleed') { view.bleed = ev.total; bars(); }
      else if (ev.t === 'bleedTick') { view.ehp -= ev.dmg; view.bleed = ev.left; float('.dnjenemy', R.fmt(ev.dmg), 'bleed'); if (ev.heal) { view.php = Math.min(view.pmax, view.php + ev.heal); float('.dnjme', '+' + ev.heal, 'heal'); } bars(); await wait(260); }
      else if (ev.t === 'shield') { view.sh = ev.total; for (const s of ev.steps) bump(`[data-rg-slot="${s.slot}"]`, 'pop'); float('.dnjme', '+' + R.fmt(ev.amount), 'shield'); try { sfx('block'); } catch (e) {} bars(); await wait(240); }
      else if (ev.t === 'heal') { view.php = Math.min(view.pmax, view.php + ev.amount); float('.dnjme', '+' + ev.amount, 'heal'); bars(); await wait(200); }
      else if (ev.t === 'gold') { float('.dnjtop', '+' + ev.amount + ' ' + t('Or', 'Gold'), 'gold'); }
      else if (ev.t === 'titan') { view.php -= ev.cost; float('.dnjme', '−' + ev.cost, 'hurt'); bars(); await wait(160); }
      else if (ev.t === 'familiar') { float('.dnjme', t('Familier !', 'Familiar!'), 'note'); await wait(260); }
      else if (ev.t === 'mark') { float('.dnjenemy', t('Marqué', 'Marked'), 'note'); }
      else if (ev.t === 'enemy') { bump('.dnjenemy .dnjport', 'lunge'); await wait(300); }
      else if (ev.t === 'hurt') {
        view.php -= ev.loss; view.sh -= ev.absorbed;
        float('.dnjme', ev.loss ? '−' + ev.loss : t('Bloqué', 'Blocked'), ev.loss ? 'hurt' : 'shield');
        if (ev.loss) { bump('.dnjme', 'shake'); try { sfx('heavy'); haptic(40); } catch (e) {} } else { try { sfx('block'); } catch (e) {} }
        bars(); await wait(330);
      } else if (ev.t === 'perfectParry') { float('.dnjme', t('Parade parfaite ! +1 PA', 'Perfect Parry! +1 AP'), 'note'); await wait(420); }
      else if (ev.t === 'devour') { float('.dnjrunes', t('Rune dévorée', 'Rune devoured'), 'hurt'); await wait(300); }
      else if (ev.t === 'metronome') { float('.dnjrunes', t('Métronome : +1 PA', 'Metronome: +1 AP'), 'note'); }
    }
  }
  async function doAct(action) {
    const G = st();
    if (busy || !G.combat) return;
    const out = E.act(G.combat, action);
    if (out.error) {
      const why = out.error === 'ap' ? t('Pas assez de PA.', 'Not enough AP.') : out.error === 'cooldown' ? t('Ton arme se recharge.', 'Your weapon is recharging.') : '';
      if (why) { toast(why, false, false); try { sfx('block'); } catch (e) {} }
      return;
    }
    const c0 = G.combat;
    G.combat = out.state; persist();
    if (action.type === 'reorder') { draw(); return; }
    busy = true; fast = false;
    view = {ehp: c0.enemy.hp, emax: c0.enemy.maxHp, php: c0.player.hp, pmax: c0.player.maxHp, sh: c0.player.shield, guard: c0.enemy.guard, bleed: c0.enemy.bleed};
    if (el) el.classList.add('busy');
    if (el && action.type !== 'endTurn') { const ap = el.querySelector('.dnjap'); if (ap) ap.innerHTML = apHtml(out.state.ap); }
    await playback(out.events);
    busy = false; view = null;
    if (!el) return;
    el.classList.remove('busy');
    if (out.state.over) { draw(); await new Promise(done => setTimeout(done, 700)); if (st().combat === out.state) combatDone(); return; }
    draw();
  }
  function moveRune(from, to) {
    if (from === to || from < 0 || to < 0 || to > 3) return;
    const order = [0, 1, 2, 3]; order.splice(to, 0, order.splice(from, 1)[0]);
    const G = st();
    if (G.combat && G.run.phase === 'combat') doAct({type: 'reorder', order});
    else { G.run.runes = order.map(k => G.run.runes[k] || null); persist(); draw(); }
    sel = to;
  }

  /* ---------- Affichage ---------- */
  const hpBar = (cur, max, tag, color) => `<span class="dnjbar"><i data-rg-${tag} style="width:${Math.max(0, Math.min(100, cur / max * 100))}%;background:${color}"></i><b data-rg-${tag}t>${tag === 'ehp' ? R.fmt(cur) + ' / ' + R.fmt(max) : cur + ' / ' + max}</b></span>`;
  function runeBar(runes, inCombat) {
    const list = [0, 1, 2, 3].map(k => runes[k] || null), picked = sel >= 0 && list[sel];
    const info = picked ? `<div class="dnjinfo"><button class="dnjarrow" data-rg="move" data-d="-1" ${sel === 0 ? 'disabled' : ''} aria-label="${t('Déplacer à gauche', 'Move left')}">${i('left')}</button>
        <span><b style="color:${RAR[R.get(picked.id).rarity][2]}">${esc(runeName(picked))}</b><small>${esc(runeText(picked))}</small></span>
        <button class="dnjarrow" data-rg="move" data-d="1" ${sel === 3 ? 'disabled' : ''} aria-label="${t('Déplacer à droite', 'Move right')}">${i('right')}</button></div>`
      : `<div class="dnjinfo hint"><small>${list.some(Boolean) ? t('Les Runes agissent de gauche à droite. Touche une Rune pour la lire ou la déplacer.', 'Runes resolve left to right. Tap a Rune to read or move it.') : t('Aucune Rune pour l’instant : gagne des combats pour en trouver.', 'No Runes yet: win fights to find some.')}</small></div>`;
    return `<div class="dnjrunes"><div class="dnjslots">${list.map((r, k) => `<button class="dnjslot${sel === k ? ' on' : ''}" data-rg="rune" data-k="${k}" data-rg-slot="${k}" aria-label="${r ? esc(runeName(r)) : t('Emplacement vide', 'Empty slot')}">${runeTile(r)}</button>`).join('<i class="dnjsep"></i>')}</div>
      ${inCombat ? '<b class="dnjtotal" data-rg-total></b>' : ''}${info}</div>`;
  }
  const top = (r, title) => `<div class="dnjtop"><button class="dnjx" data-rg="close" aria-label="${t('Fermer', 'Close')}">${i('close', 20)}</button><b>${title}</b><span class="dnjgold">${i('coin', 15)} ${R.fmt(r ? r.gold + (combat() ? combat().goldEarned : 0) : 0)}</span></div>`;

  function lobby() {
    const G = st(), s = sheet(), b = todayBonuses(), last = G.last, lvl = hunter().lvl;
    const keys = Array.from({length: KEY_MAX}, (_, k) => `<span class="dnjkey${k < G.keys ? ' on' : ''}">${i('key', 20)}</span>`).join('');
    const skill = E.SKILLS[s.classKey], weapon = E.WEAPONS[s.weapon];
    const lastHtml = last ? `<div class="dnjcard"><b>${last.reason === 'lose' ? t('Dernière run : vaincu', 'Last run: defeated') : last.boss ? t('Dernière run : Boss vaincu', 'Last run: Boss defeated') : t('Dernière run', 'Last run')}</b>
      <small>${t(`Étage ${last.floor} · ${last.wins} combat${last.wins > 1 ? 's' : ''} gagné${last.wins > 1 ? 's' : ''} · plus gros coup ${R.fmt(last.maxHit)}`, `Floor ${last.floor} · ${last.wins} fight${last.wins > 1 ? 's' : ''} won · biggest hit ${R.fmt(last.maxHit)}`)}${last.gold ? ' · ' + t(`+${last.gold} Or`, `+${last.gold} Gold`) : ''}</small></div>` : '';
    return `${top(null, t('Donjon', 'Dungeon') + ' <em class="dnjbeta">' + t('BÊTA', 'BETA') + '</em>')}<div class="dnjbody">
      <div class="dnjhero">${i('boss', 40)}<h2>${t('Le Donjon', 'The Dungeon')}</h2><p>${t('6 étages, un Boss au sommet. Trouve des Runes, range-les dans le bon ordre et fais exploser tes dégâts.', '6 floors, a Boss at the top. Find Runes, order them well and blow up your damage.')}</p></div>
      ${lastHtml}
      <div class="dnjcard"><div class="dnjrow"><b>${t('Clés de Donjon', 'Dungeon Keys')}</b><span class="dnjkeys">${keys}</span></div><small>${t(`1 Clé par séance de 3 séries ou plus (${KEY_MAX} au maximum). Une run coûte 1 Clé.`, `1 Key per workout of 3 sets or more (${KEY_MAX} max). A run costs 1 Key.`)}</small></div>
      <div class="dnjcard"><b>${t('Bonus de séance du jour', 'Today’s workout bonuses')}</b>${Object.keys(BONUS).map(k => `<div class="dnjbonus${b[k] ? ' on' : ''}">${i(b[k] ? 'check' : 'lock', 15)}<span><b>${name(BONUS[k][0])}</b><small>${name(BONUS[k][1])}</small></span></div>`).join('')}</div>
      <div class="dnjcard"><b>${t('Ton héros au combat', 'Your hero in battle')}</b>
        <div class="dnjstats"><span>${i('heart', 15)} ${s.maxHp} ${t('PV', 'HP')}</span><span>${i('combat', 15)} ${s.baseDmg} ${t('dégâts', 'damage')}</span><span>${i('shield', 15)} ${s.parry} ${t('Parade', 'Parry')}</span><span>${i('star', 15)} ${Math.round(s.critChance * 100)} % ${t('critique', 'crit')}</span></div>
        <small>${t('Compétence', 'Skill')} : <b>${esc(name(skill.name))}</b> · ${t('Arme', 'Weapon')} : <b>${esc(name(weapon.name))}</b>${s.familiar ? ' · ' + t('Familier actif', 'Familiar active') : ''}</small></div>
      <p class="dnjnote">${t('Perdre une run ne coûte que la Clé : jamais d’XP ni de progression. L’Or trouvé dans le Donjon reste dans la run ; à la fin, tu reçois un peu d’Or réel selon ton parcours.', 'Losing a run only costs the Key: never XP or progress. Gold found in the Dungeon stays in the run; at the end you receive some real Gold based on how far you got.')}</p>
    </div><div class="dnjfoot">${lvl < UNLOCK_LV ? `<button class="dnjbtn" disabled>${i('lock', 16)} ${t(`Se débloque au niveau ${UNLOCK_LV}`, `Unlocks at level ${UNLOCK_LV}`)}</button>`
      : `<button class="dnjbtn primary" data-rg="start" ${G.keys < 1 ? 'disabled' : ''}>${i('key', 16)} ${G.keys < 1 ? t('Fais une séance pour gagner une Clé', 'Do a workout to earn a Key') : t('Entrer dans le Donjon (1 Clé)', 'Enter the Dungeon (1 Key)')}</button>`}</div>`;
  }

  function mapView() {
    const r = run(), floors = r.map.floors, next = M.choices(r.map, r.nodeId).map(n => n.id);
    const W = 340, rowH = 78, H = floors.length * rowH + 30;
    const pos = n => ({x: W * (n.col + 1) / (floors[n.floor - 1].length + 1), y: H - 40 - (n.floor - 1) * rowH});
    const visited = new Set(r.path || []);
    const lines = floors.flat().flatMap(n => n.next.map(id => { const a = pos(n), b = pos(M.node(r.map, id)); const live = (n.id === r.nodeId || (!r.nodeId && n.floor === 0)) && next.includes(id);
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${live ? 'live' : visited.has(n.id) && visited.has(id) ? 'done' : ''}"/>`; })).join('');
    const nodes = floors.flat().map(n => { const p = pos(n), open = next.includes(n.id), here = n.id === r.nodeId;
      return `<button class="dnjnode ${n.type}${open ? ' open' : ''}${here ? ' here' : ''}${visited.has(n.id) && !here ? ' done' : ''}" style="left:${p.x}px;top:${p.y}px" data-rg="node" data-id="${n.id}" ${open ? '' : 'disabled'} aria-label="${name(NODE[n.type])}">${i(n.type, n.type === 'boss' ? 30 : 22)}</button>`; }).join('');
    const boss = E.ENEMIES[r.map.boss];
    return `${top(r, t(`Étage ${r.floor || 1}`, `Floor ${r.floor || 1}`) + (r.infinite ? ' · ' + t('Infini', 'Endless') : ''))}
      <div class="dnjstatus"><span class="dnjhp">${i('heart', 15)}${hpBar(r.hp, r.player.maxHp, 'php', '#ef4444')}</span></div>
      ${runeBar(r.runes, false)}
      <div class="dnjmapwrap"><div class="dnjbossline">${i('boss', 16)} ${t('Boss', 'Boss')} : <b>${esc(name(boss.name))}</b></div>
        <div class="dnjmap" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}" aria-hidden="true">${lines}</svg>${nodes}</div>
        <div class="dnjlegend">${['combat', 'elite', 'mystery', 'shop', 'camp', 'boss'].map(k => `<span>${i(k, 14)} ${name(NODE[k])}</span>`).join('')}</div></div>
      <div class="dnjfoot"><small class="dnjpick">${t('Choisis une case allumée pour avancer.', 'Pick a lit node to move on.')}</small><button class="dnjlink" data-rg="quit">${t('Abandonner la run', 'Abandon the run')}</button></div>`;
  }

  const apHtml = ap => `${i('zap', 15)}${Array.from({length: Math.max(E.AP, ap)}, (_, k) => `<i class="${k < ap ? 'on' : ''}"></i>`).join('')}<b>${ap} ${t('PA', 'AP')}</b>`;
  function intentHtml(c) {
    const v = E.intentView(c), parts = [];
    if (v.charge) parts.push(`<span class="warn">${i('zap', 14)} ${t('Il charge un gros coup', 'Charging a big hit')}</span>`);
    if (v.dmg) parts.push(`<span class="atk">${i('combat', 14)} ${R.fmt(v.dmg)}${v.hits > 1 ? ' × ' + v.hits : ''}</span>`);
    if (v.guard) parts.push(`<span>${i('shield', 14)} ${t('Garde', 'Guard')} ${R.fmt(v.guard)}</span>`);
    if (v.bleed) parts.push(`<span class="atk">${i('drop', 14)} ${t('Saignement', 'Bleed')} ${v.bleed}</span>`);
    if (v.weak) parts.push(`<span class="warn">${i('weak', 14)} ${t('Affaiblit', 'Weakens')}</span>`);
    if (v.heal) parts.push(`<span>${i('heart', 14)} +${R.fmt(v.heal)}</span>`);
    if (v.devour) parts.push(`<span class="warn">${i('lock', 14)} ${t('Dévore ta Rune de gauche', 'Devours your leftmost Rune')}</span>`);
    return parts.join('') || `<span>${t('Il attend', 'Waiting')}</span>`;
  }
  function combatView() {
    const c = combat(), r = run(), def = E.ENEMIES[c.enemy.id], can = E.available(c), p = c.player, s = E.SKILLS[p.classKey], w = E.WEAPONS[p.weapon];
    const chips = [c.enemy.guard > 0 && `<span class="dnjchip">${i('shield', 13)} <b data-rg-guard>${R.fmt(c.enemy.guard)}</b></span>`,
      c.enemy.bleed > 0 && `<span class="dnjchip red">${i('drop', 13)} <b data-rg-bleed>${R.fmt(c.enemy.bleed)}</b></span>`,
      c.enemy.marked > 0 && `<span class="dnjchip">${i('target', 13)} +${Math.round(c.enemy.marked * 100)} %</span>`,
      E.intentView(c).enraged && `<span class="dnjchip red">${t('Enragé', 'Enraged')}</span>`].filter(Boolean).join('');
    const mine = [p.bleed > 0 && `<span class="dnjchip red">${i('drop', 13)} ${p.bleed}</span>`, p.weak > 0 && `<span class="dnjchip">${i('weak', 13)} ${t('Affaibli', 'Weakened')} ${p.weak}</span>`,
      c.famCharge && `<span class="dnjchip">${i('paw', 13)} ×1,5</span>`].filter(Boolean).join('');
    const fam = p.familiar ? `<span class="dnjfam" title="${t('Familier', 'Familiar')}">${i('paw', 14)}${[0, 1, 2].map(k => `<i class="${k < c.fam.charges ? 'on' : ''}"></i>`).join('')}</span>` : '';
    const btn = (type, label, cost, sub, ok) => `<button class="dnjact ${type}" data-rg="act" data-t="${type}" ${ok ? '' : 'aria-disabled="true"'}><b>${label}</b><small>${sub}</small><em>${cost} ${t('PA', 'AP')}</em></button>`;
    return `${top(r, t(`Étage ${c.floor}`, `Floor ${c.floor}`) + ' · ' + t(`Tour ${c.turn}`, `Turn ${c.turn}`))}
      ${runeBar(c.runes, true)}
      <div class="dnjstage">
        <div class="dnjenemy"><div class="dnjintent">${intentHtml(c)}</div><div class="dnjport ${c.enemy.tier}${c.over === 'win' ? ' dead' : ''}">${enemyArt(c.enemy.id, c.enemy.tier)}</div>
          <b class="dnjname">${esc(name(def.name))}</b>${hpBar(c.enemy.hp, c.enemy.maxHp, 'ehp', '#ef4444')}<div class="dnjchips">${chips}</div></div>
      </div>
      <div class="dnjme"><div class="dnjrow"><span class="dnjhp">${i('heart', 15)}${hpBar(p.hp, p.maxHp, 'php', '#22c55e')}</span><span class="dnjshield${p.shield > 0 ? ' on' : ''}">${i('shield', 16)}<b data-rg-sh>${R.fmt(p.shield)}</b></span></div>
        <div class="dnjrow"><span class="dnjap" aria-label="${c.ap} ${t('PA', 'AP')}">${apHtml(c.ap)}</span>${fam}<span class="dnjchips">${mine}</span></div></div>
      <div class="dnjacts">
        ${btn('basic', t('Attaque', 'Attack'), 1, t('Dégâts de base', 'Base damage'), can.basic)}
        ${btn('parry', t('Parade', 'Parry'), 1, `+${p.parry} ${t('Bouclier', 'Shield')}`, can.parry)}
        ${btn('skill', esc(name(s.name)), 2, t('Compétence de classe', 'Class skill'), can.skill)}
        ${btn('weapon', esc(name(w.name)), 2, can.weaponIn ? t(`Recharge : ${can.weaponIn} tour${can.weaponIn > 1 ? 's' : ''}`, `Recharging: ${can.weaponIn} turn${can.weaponIn > 1 ? 's' : ''}`) : t('Attaque d’arme', 'Weapon attack'), can.weapon)}
        <button class="dnjend" data-rg="act" data-t="endTurn">${t('Fin du tour', 'End turn')}</button>
      </div>`;
  }

  function runeCard(id, act, extra = '') {
    const rune = {id}, d = R.get(id);
    return `<button class="dnjoffer" data-rg="${act}" data-id="${id}" ${extra}>${runeTile(rune)}<span><b style="color:${RAR[d.rarity][2]}">${esc(runeName(rune))}</b><em>${name(RAR[d.rarity])}</em><small>${esc(runeText(rune))}</small></span></button>`;
  }
  function rewardView() {
    const r = run(), w = r.pending;
    if (w.choose) return `${top(r, t('Barre pleine', 'Bar full'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Quelle Rune remplacer ?', 'Which Rune to replace?')}</b><small>${t(`Tu prends ${name(R.get(w.choose).name)}.`, `You take ${name(R.get(w.choose).name)}.`)}</small></div>
      ${r.runes.map((x, k) => x ? `<button class="dnjoffer" data-rg="replace" data-k="${k}">${runeTile(x)}<span><b>${esc(runeName(x))}</b><small>${esc(runeText(x))}</small></span></button>` : '').join('')}</div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="unchoose">${t('Retour', 'Back')}</button></div>`;
    const body = w.rune ? `<div class="dnjcard"><b>${t('Rune trouvée', 'Rune found')}</b></div>${runeCard(w.rune, 'take')}`
      : w.offer && w.offer.length ? `<div class="dnjcard"><b>${t('Choisis une récompense', 'Pick a reward')}</b><small>${t('1 Rune parmi 3, ou de l’Or.', '1 Rune out of 3, or Gold.')}</small></div>${w.offer.map(id => runeCard(id, 'take')).join('')}` : '';
    return `${top(r, t('Victoire', 'Victory'))}<div class="dnjbody"><div class="dnjhero mini">${i('star', 30)}<h2>${t('Victoire', 'Victory')}</h2><p>+${w.gold} ${t('Or de run', 'run Gold')} · ${t('PV', 'HP')} ${r.hp} / ${r.player.maxHp}</p></div>${body}</div>
      <div class="dnjfoot">${w.alt ? `<button class="dnjbtn" data-rg="alt">${i('coin', 16)} ${t(`Prendre +${w.alt} Or à la place`, `Take +${w.alt} Gold instead`)}</button>` : `<button class="dnjbtn${w.rune ? '' : ' primary'}" data-rg="skip">${w.rune ? t('Laisser la Rune', 'Leave the Rune') : t('Continuer', 'Continue')}</button>`}</div>`;
  }
  function campView() {
    const r = run(), heal = Math.round(r.player.maxHp * .5), can = r.runes.some(x => x && !x.plus);
    if (r.pending && r.pending.forge) return `${top(r, t('Forger', 'Forge'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Quelle Rune améliorer ?', 'Which Rune to upgrade?')}</b><small>${t('La version + a un bonus augmenté de 50 %.', 'The plus version has a 50% bigger bonus.')}</small></div>
      ${r.runes.map((x, k) => x && !x.plus ? `<button class="dnjoffer" data-rg="forge" data-k="${k}">${runeTile(x)}<span><b>${esc(runeName(x))} → +</b><small>${esc(runeText({...x, plus: true}))}</small></span></button>` : '').join('')}</div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="unforge">${t('Retour', 'Back')}</button></div>`;
    return `${top(r, t('Feu de camp', 'Campfire'))}<div class="dnjbody"><div class="dnjhero mini">${i('camp', 34)}<h2>${t('Feu de camp', 'Campfire')}</h2><p>${t('Un seul choix.', 'One choice only.')}</p></div>
      <button class="dnjoffer" data-rg="rest"><span class="dnjrune" style="--rc:#22c55e">${i('heart', 26)}</span><span><b>${t('Se reposer', 'Rest')}</b><small>${t(`+${heal} PV (50 % de tes PV max). PV actuels : ${r.hp} / ${r.player.maxHp}.`, `+${heal} HP (50% of your max HP). Current HP: ${r.hp} / ${r.player.maxHp}.`)}</small></span></button>
      <button class="dnjoffer" data-rg="toforge" ${can ? '' : 'disabled'}><span class="dnjrune" style="--rc:#ffb020">${i('zap', 26)}</span><span><b>${t('Forger', 'Forge')}</b><small>${can ? t('Améliore une Rune équipée en version +.', 'Upgrade an equipped Rune to its plus version.') : t('Aucune Rune à améliorer.', 'No Rune to upgrade.')}</small></span></button></div><div class="dnjfoot"></div>`;
  }
  const noteView = () => { const r = run(); return `${top(r, name(NODE[r.nodeType] || NODE.mystery))}<div class="dnjbody"><div class="dnjhero mini">${i(r.nodeType === 'shop' ? 'shop' : 'mystery', 34)}<h2>${name(NODE[r.nodeType] || NODE.mystery)}</h2><p>${esc(r.pending.note)}</p></div></div><div class="dnjfoot"><button class="dnjbtn primary" data-rg="skip">${t('Continuer', 'Continue')}</button></div>`; };
  const bossWinView = () => { const r = run(); return `${top(r, t('Boss vaincu', 'Boss defeated'))}<div class="dnjbody"><div class="dnjhero">${i('boss', 44)}<h2>${t('Le Donjon est vaincu', 'The Dungeon is beaten')}</h2><p>${t(`Tu peux encaisser maintenant (+${payout(r)} Or réel), ou continuer en Mode Infini : chaque étage rend les ennemis 45 % plus forts. Si tu tombes, tu gardes quand même ta récompense.`, `Cash out now (+${payout(r)} real Gold), or continue in Endless Mode: each floor makes enemies 45% stronger. If you fall, you still keep your reward.`)}</p></div></div>
    <div class="dnjfoot"><button class="dnjbtn primary" data-rg="cash">${i('coin', 16)} ${t('Encaisser et finir', 'Cash out and finish')}</button><button class="dnjbtn" data-rg="infinite">${t('Continuer en Mode Infini', 'Continue in Endless Mode')}</button></div>`; };

  function draw() {
    if (!el) return;
    const r = run();
    const html = !r ? lobby() : r.phase === 'combat' && combat() ? combatView() : r.phase === 'reward' ? rewardView() : r.phase === 'camp' ? campView() : r.phase === 'note' ? noteView() : r.phase === 'bossWin' ? bossWinView() : mapView();
    el.innerHTML = html; el.dataset.phase = r ? r.phase : 'lobby';
    el.classList.toggle('arena', !!r && r.phase === 'combat' && ART.has('arena_dungeon_bg'));
    if (r && r.phase === 'map') { const here = el.querySelector('.dnjnode.open'); if (here) here.scrollIntoView({block: 'center'}); }
  }

  /* ---------- Entrées ---------- */
  function onClick(e) {
    if (busy) { fast = true; return; }
    const b = e.target.closest('[data-rg]');
    if (!b || b.disabled) return;
    const a = b.dataset.rg, r = run();
    if (a === 'close') close();
    else if (a === 'start') start();
    else if (a === 'rune') { const k = +b.dataset.k, list = combat() && r.phase === 'combat' ? combat().runes : r.runes; sel = list[k] && sel !== k ? k : -1; draw(); }
    else if (a === 'move') moveRune(sel, sel + +b.dataset.d);
    else if (a === 'node') { r.path = [...(r.path || []), b.dataset.id]; enter(b.dataset.id); }
    else if (a === 'act') doAct({type: b.dataset.t});
    else if (a === 'take') takeRune(b.dataset.id);
    else if (a === 'replace') takeRune(r.pending.choose, +b.dataset.k);
    else if (a === 'unchoose') { delete r.pending.choose; draw(); }
    else if (a === 'alt') { r.gold += r.pending.alt; afterNode(); }
    else if (a === 'skip') afterNode();
    else if (a === 'rest') { r.hp = Math.min(r.player.maxHp, r.hp + Math.round(r.player.maxHp * .5)); afterNode(); }
    else if (a === 'toforge') { r.pending = {forge: true}; draw(); }
    else if (a === 'unforge') { r.pending = null; draw(); }
    else if (a === 'forge') { r.runes[+b.dataset.k] = {...r.runes[+b.dataset.k], plus: true}; afterNode(); }
    else if (a === 'cash') endRun('cash');
    else if (a === 'infinite') { r.infinite = true; r.map = M.extend(r.map); r.phase = 'map'; persist(); draw(); }
    else if (a === 'quit') askConfirm(t('Abandonner la run ? Ta Clé est déjà dépensée.', 'Abandon the run? Your Key is already spent.')).then(ok => { if (ok && el) endRun('quit'); });
  }
  /* Glisser-déposer d'une Rune : on la tire à gauche ou à droite, elle prend la place visée */
  function onDown(e) {
    const slot = e.target.closest('.dnjslot');
    if (!slot || busy || !run()) return;
    const from = +slot.dataset.k, x0 = e.clientX, slots = [...el.querySelectorAll('.dnjslot')];
    const list = combat() && run().phase === 'combat' ? combat().runes : run().runes;
    if (!list[from]) return;
    let moved = false;
    const move = ev => { const dx = ev.clientX - x0; if (Math.abs(dx) > 10) moved = true; if (moved) { slot.style.transform = `translateX(${dx}px) scale(1.08)`; slot.style.zIndex = 5; ev.preventDefault(); } };
    const up = ev => {
      el.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      slot.style.transform = ''; slot.style.zIndex = '';
      if (!moved) return;
      const mid = slots.map(s => { const b = s.getBoundingClientRect(); return b.left + b.width / 2; });
      const to = mid.reduce((best, m, k) => Math.abs(m - ev.clientX) < Math.abs(mid[best] - ev.clientX) ? k : best, from);
      const swallow = c => { c.stopPropagation(); c.preventDefault(); };
      el.addEventListener('click', swallow, {capture: true, once: true}); setTimeout(() => el && el.removeEventListener('click', swallow, {capture: true}), 60);
      if (to !== from) moveRune(from, to);
    };
    el.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }

  /* Carte d'entrée dans l'onglet Guilde */
  function summary() {
    try {
      if (!GAME()) return '';
      const G = st(), r = G.run, lvl = hunter().lvl;
      const line = lvl < UNLOCK_LV ? t(`Se débloque au niveau ${UNLOCK_LV}`, `Unlocks at level ${UNLOCK_LV}`) : r ? t(`Run en cours · étage ${r.floor || 1}`, `Run in progress · floor ${r.floor || 1}`) : t(`${G.keys} Clé${G.keys > 1 ? 's' : ''} · 6 étages, un Boss, des Runes à combiner`, `${G.keys} Key${G.keys === 1 ? '' : 's'} · 6 floors, a Boss, Runes to combine`);
      return `<div class="card sysw gwin gsum2 grogue" data-act="rogue" role="button"><div class="ghd"><span class="sysh gsh">[ ${t('DONJON', 'DUNGEON')} ]</span><small>${t('BÊTA', 'BETA')}</small><span class="chev">${CHEV}</span></div>
        <div class="row" style="gap:12px;align-items:center">${sTile('gem', '#c084fc', 22)}<small class="muted" style="flex:1">${line}</small></div></div>`;
    } catch (e) { return ''; }
  }

  let styled = false;
  function css() {
    if (styled) return; styled = true;
    const s = document.createElement('style');
    s.textContent = `
.dnj{position:fixed;inset:0;z-index:15;background:radial-gradient(120% 70% at 50% 0%,#1d1730 0%,#0c0d12 60%);color:#eef0f3;display:flex;flex-direction:column;padding:calc(var(--sat,0px) + 6px) 0 env(safe-area-inset-bottom);font-size:14px;overflow:hidden;animation:dnjIn .22s ease both;touch-action:manipulation;user-select:none;-webkit-user-select:none}
@keyframes dnjIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.dnj *{box-sizing:border-box}.dnj button{font:inherit;color:inherit;cursor:pointer}.dnj small{color:#9aa3b2;font-size:12px;line-height:1.35}.dnj .dnji{flex:none;vertical-align:-3px}
.dnjtop{display:flex;align-items:center;gap:10px;padding:4px 12px 8px;position:relative}.dnjtop>b{flex:1;font-size:16px}.dnjx{background:#ffffff14;border:0;border-radius:10px;width:36px;height:36px;display:grid;place-items:center}
.dnjgold{display:inline-flex;align-items:center;gap:5px;background:#ffb02022;color:#ffc857;border-radius:99px;padding:5px 10px;font-weight:800}.dnjbeta{font-style:normal;font-size:10px;background:#c084fc33;color:#d8b4fe;border-radius:6px;padding:2px 6px;margin-left:6px;vertical-align:2px}
.dnjbody{flex:1;overflow-y:auto;padding:4px 14px 12px;display:flex;flex-direction:column;gap:10px;max-width:560px;width:100%;margin:0 auto}
.dnjfoot{padding:8px 14px 10px;display:flex;flex-direction:column;gap:8px;max-width:560px;width:100%;margin:0 auto}
.dnjbtn{border:1px solid #2c313a;background:#20242b;border-radius:12px;padding:13px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;width:100%}.dnj .dnjbtn.primary{background:#c6f135;color:#141a00;border-color:#c6f135}.dnjbtn:disabled{opacity:.45}
.dnjlink{background:none;border:0;color:#8d95a3;text-decoration:underline;padding:6px;font-size:12.5px}
.dnjhero{text-align:center;padding:14px 8px 6px;color:#d8b4fe}.dnjhero h2{margin:6px 0 4px;color:#fff;font-size:22px}.dnjhero p{margin:0;color:#aab2c0;line-height:1.4}.dnjhero.mini{padding:6px 8px 2px}.dnjhero.mini h2{font-size:19px}
.dnjcard{background:#181b20;border:1px solid #2c313a;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:6px}.dnjrow{display:flex;align-items:center;justify-content:space-between;gap:10px}
.dnjkeys{display:flex;gap:4px}.dnjkey{color:#3a4050}.dnjkey.on{color:#ffc857}
.dnjbonus{display:flex;gap:9px;align-items:flex-start;color:#6b7383}.dnjbonus span{display:flex;flex-direction:column}.dnjbonus b{font-size:13px}.dnjbonus.on{color:#c6f135}.dnjbonus.on b{color:#eef0f3}
.dnjstats{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}.dnjstats span{display:flex;align-items:center;gap:6px;font-weight:700}.dnjnote{color:#8d95a3;font-size:12px;line-height:1.4;margin:0;text-align:center}
.dnjrunes{padding:2px 12px 6px;position:relative;max-width:560px;width:100%;margin:0 auto}.dnjslots{display:flex;align-items:center;justify-content:center;gap:2px}.dnjsep{width:10px;height:2px;background:#3a4050;border-radius:2px}
.dnjslot{background:none;border:0;padding:0;touch-action:none;transition:transform .12s}.dnjslot.on .dnjrune{box-shadow:0 0 0 2px #fff,0 0 18px -2px var(--rc,#fff)}
.dnjrune{--rc:#3a4050;width:66px;height:66px;border-radius:14px;border:2px solid var(--rc);background:linear-gradient(160deg,color-mix(in srgb,var(--rc) 28%,#14161b),#14161b);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative;color:var(--rc);flex:none;overflow:hidden}
.dnjrune img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}.dnjrune.art small{position:absolute;left:0;right:0;bottom:0;padding:9px 2px 3px;background:linear-gradient(#0000,#000d 55%);font-weight:700;max-height:none;white-space:nowrap;text-overflow:ellipsis}.dnjrune.art em{text-shadow:0 1px 3px #000;z-index:1}.dnjrune small{font-size:9.5px;color:#dfe3ea;line-height:1.05;text-align:center;padding:0 3px;max-height:21px;overflow:hidden;position:relative}.dnjrune em{position:absolute;top:1px;right:5px;font-style:normal;font-weight:900;color:#ffc857;font-size:15px}
.dnjrune.vide{border-style:dashed;color:#3a4050}.dnjrune.vide b{font-size:20px;font-weight:400}.dnjrune.off{filter:grayscale(1) brightness(.5)}
.dnjslot.pop .dnjrune{animation:dnjPop .3s ease}@keyframes dnjPop{0%{transform:scale(1)}40%{transform:scale(1.22);box-shadow:0 0 22px 2px var(--rc)}100%{transform:scale(1)}}
.dnjtotal{position:absolute;left:50%;top:70px;transform:translateX(-50%) scale(.9);background:#000c;border:1px solid #ffc85766;color:#ffc857;border-radius:99px;padding:3px 12px;font-size:14px;opacity:0;transition:opacity .1s,transform .1s;white-space:nowrap;z-index:4;pointer-events:none}.dnjtotal.on{opacity:1;transform:translateX(-50%) scale(1)}
.dnjinfo{display:flex;align-items:center;gap:8px;margin-top:7px;min-height:46px;background:#181b20;border:1px solid #2c313a;border-radius:12px;padding:6px 8px}.dnjinfo>span{flex:1;display:flex;flex-direction:column;min-width:0}.dnjinfo.hint{justify-content:center;text-align:center;background:none;border-color:transparent;min-height:30px;padding:2px 8px}
.dnjarrow{width:38px;height:38px;border-radius:10px;border:1px solid #2c313a;background:#20242b;display:grid;place-items:center;flex:none}.dnjarrow:disabled{opacity:.3}
.dnjstage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 14px;position:relative}.dnjstage:before{content:'';position:absolute;left:8%;right:8%;bottom:6%;height:26%;border-radius:50%;background:radial-gradient(closest-side,#7c5cff22,#0000);pointer-events:none}
.dnjenemy{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;width:100%;max-width:330px}
.dnjintent{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;min-height:28px}.dnjintent span{display:inline-flex;align-items:center;gap:5px;background:#181b20;border:1px solid #2c313a;border-radius:99px;padding:4px 10px;font-weight:800;font-size:13px}.dnjintent .atk{color:#ff8a8a;border-color:#ef444466}.dnjintent .warn{color:#ffc857;border-color:#ffc85766}
.dnj.arena{background:linear-gradient(#0c0d12f2 0,#0c0d1299 20%,#0c0d1233 46%,#0c0d12cc 66%,#0c0d12 80%),url(assets/dungeon/arena_dungeon_bg.webp) center 30%/cover no-repeat,#0c0d12}.dnj.arena .dnjstage:before{display:none}
.dnjport{box-shadow:0 14px 34px -10px #000;width:min(52vw,210px);aspect-ratio:1;border-radius:22px;overflow:hidden;display:grid;place-items:center;transition:opacity .5s,transform .5s}.dnjport img{width:100%;height:100%;object-fit:cover}.dnjport.mob{border:2px solid #7c879899}.dnjport.elite{border:2px solid #c084fc}.dnjport.boss{border:2px solid #ffb020;box-shadow:0 0 34px -6px #ffb02088,0 14px 34px -10px #000}.dnjport.dead{opacity:0;transform:scale(.7) rotate(8deg)}
.dnjph{width:100%;height:100%;display:grid;place-items:center;color:var(--tc);background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--tc) 30%,#14161b),#14161b 75%);border:2px solid color-mix(in srgb,var(--tc) 55%,#14161b);border-radius:22px}
.dnjport.shake{animation:dnjShake .28s}.dnjme.shake{animation:dnjShake .28s}@keyframes dnjShake{0%,100%{transform:none}25%{transform:translateX(-7px)}60%{transform:translateX(6px)}}.dnjport.lunge{animation:dnjLunge .3s}@keyframes dnjLunge{50%{transform:translateY(16px) scale(1.06)}}
.dnjname{font-size:15px}.dnjbar{position:relative;display:block;width:100%;height:18px;border-radius:9px;background:#0008;border:1px solid #2c313a;overflow:hidden}.dnjbar i{position:absolute;inset:0 auto 0 0;transition:width .3s ease}.dnjbar b{position:absolute;inset:0;display:grid;place-items:center;font-size:11.5px;text-shadow:0 1px 2px #000}
.dnjchips{display:flex;gap:5px;flex-wrap:wrap;justify-content:center;min-height:22px}.dnjchip{display:inline-flex;align-items:center;gap:4px;background:#ffffff12;border-radius:99px;padding:2px 8px;font-size:12px;font-weight:700}.dnjchip.red{color:#ff8a8a;background:#ef444422}
.dnjme{position:relative;padding:8px 14px 4px;display:flex;flex-direction:column;gap:7px;max-width:560px;width:100%;margin:0 auto}.dnjhp{display:flex;align-items:center;gap:7px;flex:1;color:#ff8a8a}.dnjstatus{padding:0 14px 6px;max-width:560px;width:100%;margin:0 auto}
.dnjshield{display:inline-flex;align-items:center;gap:5px;color:#5b6474;font-weight:800;min-width:54px;justify-content:flex-end}.dnjshield.on{color:#7dd3fc}
.dnjap{display:inline-flex;align-items:center;gap:5px;color:#ffc857}.dnjap i{width:14px;height:14px;border-radius:50%;border:2px solid #ffc857;opacity:.35}.dnjap i.on{background:#ffc857;opacity:1}.dnjap b{margin-left:4px;font-size:13px}
.dnjfam{display:inline-flex;align-items:center;gap:4px;color:#c084fc}.dnjfam i{width:8px;height:8px;border-radius:50%;background:#3a4050}.dnjfam i.on{background:#c084fc}
.dnjacts{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px 14px 10px;max-width:560px;width:100%;margin:0 auto}
.dnjact{position:relative;text-align:left;border:1px solid #2c313a;background:#1b1f26;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-height:58px}.dnjact b{font-size:14.5px;padding-right:42px}.dnjact em{position:absolute;top:9px;right:10px;font-style:normal;font-size:11.5px;font-weight:800;color:#ffc857}
.dnjact.basic{border-color:#ef444477}.dnjact.parry{border-color:#7dd3fc77}.dnjact.skill{border-color:#c084fc77}.dnjact.weapon{border-color:#ffb02077}.dnjact[aria-disabled="true"]{opacity:.42}.dnjact:active{transform:scale(.97)}
.dnj .dnjend{grid-column:1/-1;border:0;border-radius:12px;background:#c6f135;color:#141a00;font-weight:900;padding:12px}.dnj.busy .dnjacts{opacity:.6}
.dnjfloat{position:absolute;top:34%;font-size:26px;font-weight:900;color:#fff;text-shadow:0 2px 6px #000,0 0 2px #000;pointer-events:none;animation:dnjFloat 1.05s ease-out forwards;z-index:6;white-space:nowrap;transform:translateX(-50%)}
.dnjfloat.crit{color:#ffc857;font-size:36px}.dnjfloat.bleed{color:#ff6b6b;font-size:21px}.dnjfloat.hurt{color:#ff6b6b}.dnjfloat.shield{color:#7dd3fc;font-size:20px}.dnjfloat.heal{color:#4ade80;font-size:20px}.dnjfloat.note{color:#d8b4fe;font-size:16px}.dnjfloat.rip{color:#7dd3fc}.dnjfloat.gold{color:#ffc857;font-size:15px;top:30px;left:auto!important;right:12px;transform:none}
@keyframes dnjFloat{0%{opacity:0;margin-top:14px;scale:.6}15%{opacity:1;scale:1.15}30%{scale:1}100%{opacity:0;margin-top:-46px}}
.dnjmapwrap{flex:1;overflow-y:auto;display:flex;flex-direction:column;align-items:center;gap:6px;padding:4px 10px}.dnjbossline{color:#ffc857;font-size:13px}.dnjmap{position:relative;flex:none}.dnjmap svg{position:absolute;inset:0}
.dnjmap line{stroke:#333a46;stroke-width:2;stroke-linecap:round}.dnjmap line.live{stroke:#c6f135;stroke-width:3}.dnjmap line.done{stroke:#7c8798;stroke-width:3}
.dnjnode{position:absolute;transform:translate(-50%,-50%);width:50px;height:50px;border-radius:50%;border:2px solid #3a4050;background:#181b20;color:#8d95a3;display:grid;place-items:center;padding:0}.dnjnode:disabled{opacity:.75}
.dnjnode.elite{color:#c084fc;border-color:#c084fc88}.dnjnode.shop{color:#ffc857;border-color:#ffc85788}.dnjnode.camp{color:#fb923c;border-color:#fb923c88}.dnjnode.mystery{color:#7dd3fc;border-color:#7dd3fc88}.dnjnode.combat{color:#ff8a8a;border-color:#ef444488}
.dnjnode.boss{width:68px;height:68px;color:#ffc857;border-color:#ffc857;background:#2a2110}.dnjnode.open{opacity:1;box-shadow:0 0 0 3px #c6f13555,0 0 20px #c6f13566;border-color:#c6f135;animation:dnjPulse 1.4s ease-in-out infinite}.dnjnode.here{background:#c6f135;color:#141a00;border-color:#c6f135;opacity:1}.dnjnode.done{opacity:.4}
@keyframes dnjPulse{50%{box-shadow:0 0 0 6px #c6f13533,0 0 26px #c6f13588}}
.dnjlegend{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;color:#8d95a3;font-size:11.5px;padding:2px 0 6px}.dnjlegend span{display:inline-flex;align-items:center;gap:4px}.dnjpick{text-align:center}
.dnjoffer{display:flex;gap:12px;align-items:center;text-align:left;background:#181b20;border:1px solid #2c313a;border-radius:14px;padding:10px;width:100%}.dnjoffer>span:last-child{display:flex;flex-direction:column;gap:2px;min-width:0}.dnjoffer em{font-style:normal;font-size:11px;color:#8d95a3}.dnjoffer:disabled{opacity:.45}.dnjoffer:active{transform:scale(.98)}
@media (max-height:700px){.dnjrune{width:56px;height:56px}.dnjport{width:min(34vw,130px)}.dnjact{min-height:50px;padding:8px 10px}.dnjtotal{top:60px}}
@media (prefers-reduced-motion:reduce){.dnj,.dnj *{animation-duration:.01s!important;transition-duration:.01s!important}}`;
    document.head.appendChild(s);
  }

  return {open, close, onWorkout, summary, draw, payout, KEY_MAX, _state: st};
})();
function rogueKey(session) { try { RogueUI.onWorkout(session); } catch (e) {} }
function rogueSum() { return RogueUI.summary(); }
