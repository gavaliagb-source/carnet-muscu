/* Arène (mode test, 12.90.0) : écran du nouveau combat. Règles dans arena-engine.js.
   Ouvert depuis le hall du Donjon quand le mode test est actif. Rien n'est sauvegardé : l'état vit en mémoire, le Donjon actuel n'est pas touché. */
const ArenaUI = (() => {
  'use strict';
  const A = ArenaEngine, t = (fr, en) => T(fr, en), name = n => t(n[0], n[1]);
  /* Icônes Lucide (tracés d'origine) */
  const IP = {
    sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
    swords: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    skull: '<path d="m12.5 17-.5-1-.5 1h1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    roll: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>'
  };
  const i = (k, sz = 16) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k] || ''}</svg>`;
  const KI = {atk: ['sword', '#ff6b6b', 'face_epee'], all: ['swords', '#ff9f43', ''], psn: ['drop', '#8fd05a', 'face_poison'], def: ['shield', '#7dd3fc', 'face_bouclier'], heal: ['heart', '#86efac', ''], blank: ['x', '#6b7280', 'face_vide']};
  const DIR = 'assets/dungeon/';
  let el = null, run = null, c = null, sel = -1, undo = [], busy = false, screen = 'intro', confirmEnd = false, forgePick = -1, helpOn = false, seed = 0;

  const stats = () => { try { return RogueEngine.playerStats(RogueUI._sheet()); } catch (e) { return {maxHp: 200, baseDmg: 16, parry: 26, familiar: null}; } };
  const heroSrc = () => { try { const a = pclArt((S.attr || {}).cls || 'g'); return a ? `hero/${a}.webp` : ''; } catch (e) { return ''; } };
  const famSrc = () => { try { if (typeof compOn !== 'function' || !compOn()) return ''; const k = compOf(); return k && k.img ? k.img : ''; } catch (e) { return ''; } };
  const famName = () => { try { const k = compOf(); return (k && k.name) || t('Familier', 'Familiar'); } catch (e) { return t('Familier', 'Familiar'); } };
  const foeDef = id => (RogueEngine.ENEMIES[id] || {name: [id, id]});
  const foeArt = id => { const d = foeDef(id); return DIR + (d.art || (d.tier === 'mob' ? 'mob_' : d.tier + '_') + id) + '_c.webp'; };
  const sfx = k => { try { RogueSfx.play(k); } catch (e) {} };

  function faceHtml(f, n, big) {
    const [ico, col, art] = KI[f.k];
    return `<span class="ar-face k-${f.k}${big ? ' big' : ''}" style="--fc:${col}">${art ? `<img src="${DIR}${art}.webp" alt="" draggable="false">` : `<i>${i(ico, big ? 30 : 22)}</i>`}${f.k === 'blank' ? '' : `<b>${n}</b>`}</span>`;
  }
  const unitOf = () => (c || run).unit, amt = f => A.amount({unit: unitOf()}, f);

  function foeCard(f, can) {
    const dead = f.hp <= 0, it = f.intent || {}, d = foeDef(f.id), who = it.target === 'both' ? `${i('user', 11)}${i('paw', 11)}` : it.target === 'fam' ? i('paw', 12) : i('user', 12);
    const intent = dead ? '' : it.dmg ? `<span class="ar-int atk">${i('sword', 12)}<b>${it.dmg}${it.hits > 1 ? '×' + it.hits : ''}</b>${i('right', 10)}${who}</span>` : it.wait ? `<span class="ar-int wait">${t('Il se prépare', 'Winding up')}</span>` : `<span class="ar-int idle">${t('Ne frappe pas', 'No attack')}</span>`;
    return `<button class="ar-foe ${f.tier}${dead ? ' dead' : ''}${can ? ' can' : ''}" data-ar="foe" data-n="${f.n}" ${dead ? 'disabled' : ''} aria-label="${esc(name(d.name))}, ${f.hp} ${t('PV', 'HP')}${it.dmg ? ', ' + t(`va frapper ${it.dmg * it.hits}`, `will hit for ${it.dmg * it.hits}`) : ''}">
      <span class="ar-ints">${intent}${!dead && f.guard > 0 ? `<span class="ar-int grd">${i('shield', 12)}<b>${f.guard}</b></span>` : ''}</span>
      <span class="ar-pic"><img src="${foeArt(f.id)}" alt="" draggable="false"></span>
      <span class="ar-nm">${esc(name(d.name))}</span>
      <span class="ar-bar foe"><u style="width:${Math.max(0, 100 * f.hp / f.maxHp)}%"></u><b>${Math.max(0, f.hp)}</b></span>
      ${!dead && f.psn > 0 ? `<span class="ar-psn">${i('drop', 11)}${f.psn}</span>` : ''}</button>`;
  }
  function allyCard(a, inc, can) {
    const hero = a.id === 'hero', src = hero ? heroSrc() : famSrc(), ko = a.hp <= 0, x = inc[a.id] || {raw: 0, loss: 0};
    const fore = ko ? `<span class="ar-fore ko">K.-O.</span>` : x.raw <= 0 ? `<span class="ar-fore calm">${t('Pas visé', 'Not targeted')}</span>` : x.dead ? `<span class="ar-fore die">${i('skull', 12)} ${hero ? t('Tu meurs', 'You die') : 'K.-O.'}</span>` : x.loss > 0 ? `<span class="ar-fore hurt">${i('sword', 11)} −${x.loss}</span>` : `<span class="ar-fore safe">${i('shield', 11)} ${t('Protégé', 'Safe')}</span>`;
    return `<button class="ar-ally${hero ? ' hero' : ' fam'}${ko ? ' dead' : ''}${can ? ' can' : ''}" data-ar="ally" data-id="${a.id}" ${ko ? 'disabled' : ''} aria-label="${hero ? t('Toi', 'You') : esc(famName())}, ${a.hp} ${t('PV sur', 'HP of')} ${a.maxHp}">
      <span class="ar-apic">${src ? `<img src="${esc(src)}" alt="" draggable="false">` : i(hero ? 'user' : 'paw', 30)}</span>
      <span class="ar-ainfo"><span class="ar-arow"><b>${hero ? t('Toi', 'You') : esc(famName())}</b>${a.shield > 0 ? `<em class="ar-sh">${i('shield', 12)}${a.shield}</em>` : ''}</span>
        <span class="ar-bar ally"><u style="width:${Math.max(0, 100 * a.hp / a.maxHp)}%"></u>${!ko && x.loss > 0 ? `<s style="left:${Math.max(0, 100 * (a.hp - x.loss) / a.maxHp)}%;width:${100 * x.loss / a.maxHp}%"></s>` : ''}<b>${Math.max(0, a.hp)} / ${a.maxHp}</b></span>
        ${fore}</span></button>`;
  }
  function dieTile(d, k) {
    const f = A.face(d), playable = c.phase === 'use' && !d.used && !d.out && A.KINDS[f.k].target !== null;
    return `<button class="ar-die o-${d.owner}${d.lock ? ' lock' : ''}${d.used ? ' used' : ''}${d.out ? ' out' : ''}${sel === k ? ' sel' : ''}${c.phase === 'use' && !playable && !d.used && !d.out ? ' dud' : ''}" data-ar="die" data-k="${k}" ${d.out || d.used ? 'disabled' : ''} aria-pressed="${c.phase === 'roll' ? !!d.lock : sel === k}" aria-label="${t('Dé', 'Die')} ${k + 1} : ${esc(name(A.KINDS[f.k].name))}${f.k === 'blank' ? '' : ' ' + amt(f)}${d.lock ? ', ' + t('gardé', 'kept') : ''}">
      <span class="ar-own">${i(d.owner === 'fam' ? 'paw' : 'user', 10)}</span>${d.out ? `<span class="ar-face k-blank"><i>${i('skull', 20)}</i></span>` : faceHtml(f, amt(f))}${d.lock ? `<span class="ar-lk">${i('lock', 11)}</span>` : ''}${d.used ? `<span class="ar-lk ok">${i('check', 11)}</span>` : ''}</button>`;
  }
  const playableLeft = () => c.dice.filter((d, k) => A.targets({...c, phase: 'use'}, k).length).length;

  function combatHtml() {
    const inc = A.incoming(c), can = sel >= 0 ? A.targets(c, sel) : [], selF = sel >= 0 ? A.face(c.dice[sel]) : null;
    const hint = c.phase === 'roll' ? (c.rolls > 0 ? t('Touche les dés que tu veux garder, puis relance les autres.', 'Tap the dice you want to keep, then reroll the others.') : t('Plus de Relance : joue tes dés.', 'No Rerolls left: play your dice.'))
      : selF ? `${esc(name(A.KINDS[selF.k].name))} ${amt(selF)} : ${A.KINDS[selF.k].target === 'foe' ? t('touche un ennemi', 'tap an enemy') : t('touche toi ou ton familier', 'tap yourself or your familiar')}`
      : playableLeft() ? t('Touche un dé, puis sa cible.', 'Tap a die, then its target.') : t('Tous tes dés sont joués. Finis le tour.', 'All your dice are played. End the turn.');
    const left = playableLeft();
    const btns = c.phase === 'roll'
      ? `<button class="ar-btn" data-ar="roll" ${c.rolls > 0 && c.dice.some(d => !d.lock && !d.out) ? '' : 'disabled'}>${i('roll', 16)} ${t('Relancer', 'Reroll')} (${c.rolls}/${A.ROLLS})</button><button class="ar-btn primary" data-ar="done">${i('check', 16)} ${t('Jouer mes dés', 'Play my dice')}</button>`
      : `<button class="ar-btn" data-ar="undo" ${undo.length ? '' : 'disabled'}>${i('undo', 16)} ${t('Annuler', 'Undo')}</button><button class="ar-btn primary${confirmEnd ? ' warn' : ''}" data-ar="end">${confirmEnd ? t(`Confirmer (${left} dé${left > 1 ? 's' : ''} non joué${left > 1 ? 's' : ''})`, `Confirm (${left} unplayed ${left > 1 ? 'dice' : 'die'})`) : t('Fin du tour', 'End turn')}</button>`;
    return `<div class="ar-top"><button class="ar-x" data-ar="close" aria-label="${t('Quitter', 'Leave')}">${i('x', 18)}</button><b>${t(`Combat ${c.fight + 1}/${A.FIGHTS}`, `Fight ${c.fight + 1}/${A.FIGHTS}`)} · ${t(`Tour ${c.turn}`, `Turn ${c.turn}`)}</b><span class="ar-tag">${t('Mode test', 'Test mode')}</span><button class="ar-x" data-ar="help" aria-label="${t('Règles', 'Rules')}">${i('help', 18)}</button></div>
      <div class="ar-foes n${c.foes.length}">${c.foes.map(f => foeCard(f, can.includes('f' + f.n))).join('')}</div>
      <div class="ar-allies">${c.allies.map(a => allyCard(a, inc, can.includes(a.id))).join('')}</div>
      <div class="ar-hint" role="status">${hint}</div>
      <div class="ar-dice">${c.dice.map(dieTile).join('')}</div>
      <div class="ar-btns">${btns}</div>`;
  }
  function introHtml() {
    const s = stats();
    return `<div class="ar-top"><button class="ar-x" data-ar="close" aria-label="${t('Quitter', 'Leave')}">${i('x', 18)}</button><b>${t('Arène', 'Arena')}</b><span class="ar-tag">${t('Mode test', 'Test mode')}</span></div>
      <div class="ar-body"><h2>${t('Le nouveau combat', 'The new combat')}</h2>
      <p>${t('Un essai du combat refait : 3 combats à la suite, avec une face à gagner entre chacun. Rien n’est sauvegardé et ton Donjon ne bouge pas.', 'A trial of the reworked combat: 3 fights in a row, with a face to win between each. Nothing is saved and your Dungeon is untouched.')}</p>
      ${rulesHtml()}
      <p class="ar-dim">${t(`Ton héros : ${s.maxHp} PV${s.familiar ? ', avec ton familier' : ', sans familier'}.`, `Your hero: ${s.maxHp} HP${s.familiar ? ', with your familiar' : ', no familiar'}.`)}</p></div>
      <div class="ar-btns"><button class="ar-btn primary" data-ar="start">${t('Commencer', 'Start')}</button></div>`;
  }
  function rulesHtml() {
    const row = (k, txt) => `<li><span class="ar-face k-${k}" style="--fc:${KI[k][1]}">${KI[k][2] ? `<img src="${DIR}${KI[k][2]}.webp" alt="">` : `<i>${i(KI[k][0], 18)}</i>`}</span><span><b>${name(A.KINDS[k].name)}</b> ${txt}</span></li>`;
    return `<ol class="ar-steps"><li><b>1</b> ${t('Tes 5 dés sont lancés. Tu gardes ceux que tu veux et tu relances les autres, jusqu’à 3 fois.', 'Your 5 dice are rolled. Keep the ones you want and reroll the rest, up to 3 times.')}</li>
      <li><b>2</b> ${t('Tu joues tes dés un par un : touche un dé, puis sa cible.', 'Play your dice one at a time: tap a die, then its target.')}</li>
      <li><b>3</b> ${t('Chaque ennemi affiche ce qu’il va faire et qui il vise. Il frappe quand tu finis le tour.', 'Each enemy shows what it will do and who it targets. It strikes when you end the turn.')}</li></ol>
      <ul class="ar-kinds">${['atk', 'all', 'psn', 'def', 'heal', 'blank'].map(k => row(k, name(A.KINDS[k].desc))).join('')}</ul>
      <p class="ar-dim">${t('Si ton familier tombe, son dé ne roule plus. Si tu tombes, c’est perdu.', 'If your familiar falls, its die stops rolling. If you fall, it is over.')}</p>`;
  }
  function forgeHtml() {
    const p = run.pending;
    return `<div class="ar-top"><button class="ar-x" data-ar="close" aria-label="${t('Quitter', 'Leave')}">${i('x', 18)}</button><b>${t('Victoire', 'Victory')}</b><span class="ar-tag">${t('Mode test', 'Test mode')}</span></div>
      <div class="ar-body"><h2>${forgePick < 0 ? t('Choisis une face', 'Pick a face') : t('Sur quelle face la poser ?', 'Which face does it replace?')}</h2>
      <p>${forgePick < 0 ? t('Elle remplacera une face d’un de tes dés, pour le reste de l’essai. Tu as récupéré un peu de vie.', 'It will replace a face on one of your dice, for the rest of the trial. You recovered some health.') : t('Touche la face à remplacer. Une face vide est un bon choix.', 'Tap the face to replace. A blank face is a good choice.')}</p>
      <div class="ar-offer">${p.offer.map((f, k) => `<button class="ar-pick${forgePick === k ? ' on' : ''}" data-ar="pick" data-k="${k}">${faceHtml(f, amt(f), true)}<span>${name(A.KINDS[f.k].name)} ${amt(f)}</span></button>`).join('')}</div>
      ${forgePick < 0 ? '' : `<div class="ar-forge">${run.dice.map((d, k) => `<div class="ar-frow o-${d.owner}"><span class="ar-own">${i(d.owner === 'fam' ? 'paw' : 'user', 12)}</span>${d.faces.map((f, s) => `<button data-ar="put" data-k="${k}" data-s="${s}" aria-label="${t('Dé', 'Die')} ${k + 1}, ${name(A.KINDS[f.k].name)}">${faceHtml(f, amt(f))}</button>`).join('')}</div>`).join('')}</div>`}</div>
      <div class="ar-btns"><button class="ar-btn" data-ar="skip">${t('Ne rien prendre', 'Take nothing')}</button></div>`;
  }
  function endHtml() {
    const win = run.over === 'win';
    return `<div class="ar-top"><button class="ar-x" data-ar="close" aria-label="${t('Quitter', 'Leave')}">${i('x', 18)}</button><b>${t('Arène', 'Arena')}</b><span class="ar-tag">${t('Mode test', 'Test mode')}</span></div>
      <div class="ar-body ar-end"><h2>${win ? t('Les 3 combats sont gagnés', 'All 3 fights won') : t('Tu es tombé', 'You fell')}</h2>
      <p>${win ? t('Bien joué. Dis-moi ce que tu as aimé ou non.', 'Well played. Tell me what you liked and what you did not.') : t(`Tu es arrivé au combat ${Math.min(A.FIGHTS, run.fight + 1)} sur ${A.FIGHTS}.`, `You reached fight ${Math.min(A.FIGHTS, run.fight + 1)} of ${A.FIGHTS}.`)}</p></div>
      <div class="ar-btns"><button class="ar-btn" data-ar="close">${t('Quitter', 'Leave')}</button><button class="ar-btn primary" data-ar="start">${t('Rejouer', 'Play again')}</button></div>`;
  }
  function draw() {
    if (!el) return;
    el.innerHTML = (screen === 'combat' && c ? combatHtml() : screen === 'forge' ? forgeHtml() : screen === 'end' ? endHtml() : introHtml())
      + (helpOn ? `<div class="ar-pop" data-ar="help"><div class="ar-popin" role="dialog"><h2>${t('Règles', 'Rules')}</h2>${rulesHtml()}<button class="ar-btn" data-ar="help">${t('Fermer', 'Close')}</button></div></div>` : '');
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function float(q, txt, cls) {
    const n = el && el.querySelector(q); if (!n) return;
    const f = document.createElement('span'); f.className = 'ar-float ' + (cls || ''); f.textContent = txt; n.appendChild(f); setTimeout(() => f.remove(), 900);
    n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit');
  }
  const allyQ = id => `.ar-ally[data-id="${id}"]`, foeQ = n => `.ar-foe[data-n="${n}"]`;
  /* Rejoue les événements d'une action sur l'écran déjà à jour : chiffres qui s'envolent, dans l'ordre */
  async function playback(events, slow) {
    for (const e of events) {
      if (e.t === 'foeHurt') { if (e.loss > 0 || e.blocked > 0) { sfx(e.loss > 0 ? 'clang' : 'shield'); float(foeQ(e.n), e.loss > 0 ? '−' + e.loss : t('Bloqué', 'Blocked'), e.why === 'psn' ? 'psn' : 'dmg'); if (slow) await wait(260); } }
      else if (e.t === 'foeAct') { const n = el.querySelector(foeQ(e.n)); if (n) { n.classList.remove('lunge'); void n.offsetWidth; n.classList.add('lunge'); } await wait(260); }
      else if (e.t === 'allyHurt') { sfx(e.loss > 0 ? 'hurt' : 'shield'); float(allyQ(e.id), e.loss > 0 ? '−' + e.loss : t('Bloqué', 'Blocked'), e.loss > 0 ? 'dmg' : 'safe'); await wait(300); }
      else if (e.t === 'heal') { sfx('heal'); float(allyQ(e.id), '+' + e.got, 'safe'); }
      else if (e.t === 'shield') { sfx('shield'); float(allyQ(e.id), '+' + (e.total), 'shd'); }
      else if (e.t === 'psn') { sfx('bleed'); float(foeQ(e.n), t('Poison', 'Poison'), 'psn'); }
      else if (e.t === 'foeDie') { sfx('drop'); }
      else if (e.t === 'roll') { sfx('reroll'); e.which.forEach(k => { const n = el.querySelectorAll('.ar-die')[k]; if (n) n.classList.add('rolled'); }); }
    }
  }
  function autoSel() { sel = c && c.phase === 'use' && !c.over ? c.dice.findIndex((d, k) => A.targets(c, k).length) : -1; }
  async function after(out, slow) {
    if (out.error) return;
    /* Tour ennemi : on montre d'abord l'écran d'avant la riposte, puis les coups un par un */
    c = out.state; confirmEnd = false; autoSel(); draw();
    busy = true; el.classList.add('busy');
    await playback(out.events, slow);
    busy = false; if (el) el.classList.remove('busy');
    if (c.over) { await wait(500); run = A.finish(run, c); c = null; sel = -1; undo = []; screen = run.over ? 'end' : run.pending ? 'forge' : 'combat'; forgePick = -1; if (!run.over && !run.pending) c = A.startFight(run); sfx(run.over === 'lose' ? 'drop' : 'gold'); draw(); }
  }
  function begin() { seed = (Date.now() % 1e9) | 0; run = A.newRun({stats: stats(), seed}); c = A.startFight(run); sel = -1; undo = []; confirmEnd = false; screen = 'combat'; draw(); }
  function onClick(ev) {
    const b = ev.target.closest('[data-ar]'); if (!b || !el) return;
    const a = b.dataset.ar;
    if (a === 'help') { if (ev.target.closest('.ar-popin') && !ev.target.closest('button')) return; helpOn = !helpOn; draw(); return; }
    if (a === 'close') { close(); return; }
    if (busy) return;
    if (a === 'start') { sfx('tick'); begin(); }
    else if (a === 'pick') { forgePick = +b.dataset.k; sfx('tick'); draw(); }
    else if (a === 'put' && forgePick >= 0) { run = A.forge(run, forgePick, +b.dataset.k, +b.dataset.s); sfx('buy'); c = A.startFight(run); screen = 'combat'; sel = -1; draw(); }
    else if (a === 'skip') { run = A.forge(run, -1); c = A.startFight(run); screen = 'combat'; sel = -1; draw(); }
    else if (!c || c.over) return;
    else if (a === 'roll') after(A.act(c, {type: 'roll'}));
    else if (a === 'done') { sfx('tick'); after(A.act(c, {type: 'done'})); }
    else if (a === 'undo') { if (undo.length) { c = undo.pop(); confirmEnd = false; autoSel(); sfx('tick'); draw(); } }
    else if (a === 'end') { if (playableLeft() && !confirmEnd && c.phase === 'use') { confirmEnd = true; draw(); } else { undo = []; after(A.act(c, {type: 'end'}), true); } }
    else if (a === 'die') { const k = +b.dataset.k;
      if (c.phase === 'roll') { sfx('tick'); after(A.act(c, {type: 'lock', k})); }
      else { const can = A.targets(c, k); if (!can.length) return; confirmEnd = false;
        if (can[0] === '*' || can.length === 1) use(k, can[0]); else { sel = k; sfx('tick'); draw(); } } }
    else if (a === 'foe' && sel >= 0) use(sel, 'f' + b.dataset.n);
    else if (a === 'ally' && sel >= 0) use(sel, b.dataset.id);
  }
  function use(k, to) { const out = A.act(c, {type: 'use', k, to}); if (out.error) return; undo.push(c); after(out); }
  function css() {
    if (document.getElementById('ar-css')) return;
    const s = document.createElement('style'); s.id = 'ar-css';
    s.textContent = `
.ar{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;color:#eef0f3;font-family:inherit;background:#0b0c10 url(${DIR}arena_dungeon_bg2.webp) center top / cover no-repeat;padding:calc(max(var(--sat,0px),env(safe-area-inset-top,0px)) + 8px) 10px calc(env(safe-area-inset-bottom,0px) + 10px);gap:8px;overflow:hidden}
.ar:before{content:"";position:absolute;inset:0;background:linear-gradient(#0b0c10cc 0%,#0b0c1066 30%,#0b0c10e6 62%,#0b0c10 100%);pointer-events:none}.ar>*{position:relative}
.ar button{font-family:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
.ar-top{display:flex;align-items:center;gap:8px;flex:none}.ar-top b{flex:1;font-size:15px}.ar-x{width:36px;height:36px;border-radius:10px;border:1px solid #3a3f4a;background:#171a20cc;display:grid;place-items:center}
.ar-tag{font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:3px 8px;border-radius:99px;background:#facc1522;border:1px solid #facc1566;color:#fde68a}
.ar-foes{flex:1 1 0;min-height:0;display:flex;align-items:flex-end;justify-content:center;gap:6px;max-width:560px;width:100%;margin:0 auto}
.ar-foe{position:relative;flex:1 1 0;min-width:0;max-width:150px;height:100%;max-height:230px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;padding:0 0 2px;border:0;background:none;transition:opacity .4s,transform .4s,filter .2s}
.ar-foe.elite{flex-grow:1.25;max-width:180px}.ar-foe.boss{flex-grow:1.5;max-width:210px}
.ar-pic{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:flex-end;justify-content:center;filter:drop-shadow(0 6px 8px #000c)}.ar-pic img{max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom}
.ar-foe.dead{opacity:.16;filter:grayscale(1);transform:translateY(6px) scale(.86);pointer-events:none}
.ar-ints{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;min-height:22px}
.ar-int{display:inline-flex;align-items:center;gap:3px;padding:3px 7px;border-radius:99px;font-size:12px;font-weight:900;line-height:1;white-space:nowrap;background:#1a0b0be6;border:1.5px solid #ef444488;color:#ffb4a8}
.ar-int.grd{border-color:#7dd3fc88;color:#bfe6fb;background:#0b1620e6}.ar-int.idle,.ar-int.wait{border-color:#6b728088;color:#c9cfd9;background:#14161be6;font-weight:800;font-size:10.5px}.ar-int.wait{border-color:#facc1588;color:#fde68a}
.ar-nm{font-size:10.5px;font-weight:800;line-height:1.1;text-align:center;text-shadow:0 1px 3px #000;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-bar{position:relative;display:block;width:100%;height:16px;border-radius:6px;background:#050506;border:1px solid #6b5b3a;overflow:hidden}.ar-bar u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ef4444,#991b1b);transition:width .25s}
.ar-bar.ally u{background:linear-gradient(#22c55e,#15803d)}.ar-bar b{position:absolute;inset:0;display:grid;place-items:center;font-size:11px;font-weight:900;text-shadow:0 1px 2px #000}
.ar-bar s{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(135deg,#fff 0 3px,#ffffff66 3px 6px);opacity:.75;animation:arGhost 1s ease-in-out infinite;text-decoration:none}@keyframes arGhost{50%{opacity:.25}}
.ar-psn{position:absolute;right:2px;bottom:22px;display:inline-flex;align-items:center;gap:2px;padding:2px 5px;border-radius:99px;background:#0f1a0be6;border:1px solid #8fd05a88;color:#b6ec84;font-size:10.5px;font-weight:900}
.ar-foe.can .ar-pic,.ar-ally.can{animation:arCan 1s ease-in-out infinite}.ar-foe.can:after{content:"";position:absolute;inset:18px -1px 20px;border-radius:14px;border:2px dashed #ffd66b;pointer-events:none}
@keyframes arCan{50%{filter:drop-shadow(0 0 10px #ffd66bcc) brightness(1.15)}}
.ar-allies{flex:none;display:flex;gap:8px;max-width:560px;width:100%;margin:0 auto}
.ar-ally{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:14px;border:1.5px solid #3d372b;background:#14120ee6;text-align:left}.ar-ally.fam{flex-grow:.8}
.ar-ally.can{border-color:#ffd66b;border-style:dashed}.ar-ally.dead{opacity:.45;filter:grayscale(1)}
.ar-apic{flex:none;width:46px;height:58px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}.ar-apic img{height:100%;width:auto;max-width:none;object-fit:contain}.ar-ally.fam .ar-apic{width:42px;height:42px}.ar-ally.fam .ar-apic img{width:100%;height:100%}
.ar-ainfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.ar-arow{display:flex;align-items:center;gap:6px;font-size:12.5px}.ar-arow b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-sh{font-style:normal;display:inline-flex;align-items:center;gap:2px;margin-left:auto;padding:1px 6px;border-radius:99px;background:#0b1620;border:1px solid #7dd3fc88;color:#bfe6fb;font-size:11.5px;font-weight:900}
.ar-fore{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;font-weight:900;line-height:1.1}.ar-fore.hurt{color:#ff8a8a}.ar-fore.safe{color:#86efac}.ar-fore.calm{color:#9aa1ab;font-weight:700}.ar-fore.die{color:#fff;background:#dc2626;padding:2px 7px;border-radius:99px;align-self:flex-start;animation:arGhost 1s ease-in-out infinite reverse}.ar-fore.ko{color:#9aa1ab}
.ar-hint{flex:none;text-align:center;font-size:13px;line-height:1.25;font-weight:700;color:#f0d9a0;min-height:32px;display:grid;place-items:center;max-width:560px;width:100%;margin:0 auto}
.ar-dice{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:6px;max-width:560px;width:100%;margin:0 auto}
.ar-die{position:relative;aspect-ratio:1;padding:0;border-radius:14px;border:2px solid #4a4038;background:linear-gradient(150deg,#3a3630,#15130f);box-shadow:inset 0 2px 0 #ffffff26,inset 0 -5px 6px #000a,0 4px 0 #0a0908,0 7px 10px -3px #000c;display:grid;place-items:center;transition:transform .15s,opacity .2s,border-color .15s}
.ar-die.o-fam{border-color:#a5673a}.ar-die.lock{border-color:#ffd66b;transform:translateY(-6px)}.ar-die.sel{border-color:#ffd66b;box-shadow:0 0 0 3px #ffd66b55,0 7px 10px -3px #000c;transform:translateY(-6px)}
.ar-die.used{opacity:.3}.ar-die.out{opacity:.25}.ar-die.dud{opacity:.5}.ar-die.rolled{animation:arRoll .45s ease}@keyframes arRoll{0%{transform:rotate(-14deg) scale(.8)}50%{transform:rotate(10deg) scale(1.08)}}
.ar-own{position:absolute;top:3px;left:4px;color:#c9b99a;display:flex}.ar-die.o-fam .ar-own{color:#f0a060}.ar-lk{position:absolute;top:2px;right:3px;color:#ffd66b;display:flex}.ar-lk.ok{color:#86efac}
.ar-face{position:relative;width:76%;aspect-ratio:1;display:grid;place-items:center;color:var(--fc)}.ar-face img{width:100%;height:100%;object-fit:contain;display:block;border-radius:8px}.ar-face i{display:flex}
.ar-face b{position:absolute;right:-5px;bottom:-5px;min-width:22px;padding:1px 5px;border-radius:99px;background:#0b0c10;border:1.5px solid var(--fc);color:#fff;font-size:13px;font-weight:900;line-height:1.2;text-align:center}
.ar-face.k-blank{opacity:.55}.ar-face.big{width:64px}
.ar-btns{flex:none;display:flex;gap:8px;max-width:560px;width:100%;margin:0 auto}
.ar-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:13px 10px;border-radius:12px;border:1px solid #4a4038;background:linear-gradient(#2a2620,#191612);font-size:15px;font-weight:800}
.ar-btn.primary{flex:1.3;border-color:#b91c1c;background:linear-gradient(#b3202a,#7a1018);box-shadow:inset 0 1px 0 #ffffff33}.ar-btn.warn{border-color:#facc15;background:linear-gradient(#a16207,#713f12)}.ar-btn:disabled{opacity:.4}
.ar.busy .ar-dice,.ar.busy .ar-btns{pointer-events:none;opacity:.6}
.ar-float{position:absolute;left:50%;top:30%;transform:translateX(-50%);font-size:22px;font-weight:900;white-space:nowrap;pointer-events:none;text-shadow:0 2px 4px #000,0 0 2px #000;animation:arFloat .9s ease-out both;z-index:5;color:#ff6b6b}
.ar-float.safe{color:#86efac}.ar-float.shd{color:#7dd3fc}.ar-float.psn{color:#b6ec84}@keyframes arFloat{from{opacity:0;transform:translate(-50%,10px) scale(.7)}25%{opacity:1;transform:translate(-50%,-6px) scale(1.1)}to{opacity:0;transform:translate(-50%,-34px)}}
.ar-foe.hit .ar-pic,.ar-ally.hit{animation:arHit .3s ease}@keyframes arHit{30%{transform:translateX(5px)}60%{transform:translateX(-4px)}}.ar-foe.lunge .ar-pic{animation:arLunge .3s ease}@keyframes arLunge{45%{transform:translateY(22px) scale(1.08)}}
.ar-body{flex:1;min-height:0;overflow:auto;max-width:560px;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:10px;padding:4px 2px}.ar-body h2{margin:0;font-size:20px}.ar-body p{margin:0;font-size:14px;line-height:1.4;color:#d6dbe2}.ar-dim{color:#9aa1ab!important;font-size:12.5px!important}
.ar-steps,.ar-kinds{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}.ar-steps li{display:flex;gap:9px;align-items:flex-start;font-size:13.5px;line-height:1.35;padding:8px 10px;border-radius:11px;background:#14120ee6;border:1px solid #3d372b}
.ar-steps li>b{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#f3cf7a;color:#1a1206;font-size:12px}
.ar-kinds li{display:flex;gap:9px;align-items:center;font-size:13px;line-height:1.3}.ar-kinds .ar-face{flex:none;width:34px}.ar-kinds b{color:#fff}
.ar-offer{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ar-pick{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 4px;border-radius:14px;border:1.5px solid #3d372b;background:#14120ee6;font-size:12.5px;font-weight:800}.ar-pick.on{border-color:#ffd66b;background:#2a2412}
.ar-forge{display:flex;flex-direction:column;gap:6px}.ar-frow{display:grid;grid-template-columns:18px repeat(6,1fr);gap:5px;align-items:center}.ar-frow .ar-own{position:static}.ar-frow.o-fam .ar-own{color:#f0a060}
.ar-frow button{aspect-ratio:1;padding:0;border-radius:10px;border:1.5px solid #4a4038;background:linear-gradient(150deg,#3a3630,#15130f);display:grid;place-items:center}.ar-frow .ar-face b{font-size:10.5px;min-width:17px;padding:0 3px;right:-4px;bottom:-4px}
.ar-end{justify-content:center;text-align:center}
.ar-pop{position:absolute;inset:0;z-index:9;background:#000b;display:grid;place-items:center;padding:14px}.ar-popin{width:100%;max-width:420px;max-height:88%;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;border:1px solid #5a4d33;background:#16130e}.ar-popin h2{margin:0;font-size:18px}
@media (max-height:680px){.ar{gap:5px}.ar-foe{max-height:150px}.ar-apic{height:44px}.ar-btn{padding:10px 8px}.ar-hint{min-height:26px;font-size:12px}}
@media (prefers-reduced-motion:reduce){.ar *{animation-duration:.01s!important;transition-duration:.01s!important}}`;
    document.head.appendChild(s);
  }
  function open() {
    if (el) return; css();
    el = document.createElement('div'); el.className = 'ar'; el.id = 'arena'; el.addEventListener('click', onClick);
    document.body.appendChild(el); screen = 'intro'; run = null; c = null; helpOn = false; busy = false; draw();
  }
  function close() { if (el) { el.remove(); el = null; } run = null; c = null; }
  return {open, close, isOpen: () => !!el, _state: () => ({run, c, screen, sel}), _begin: begin};
})();
