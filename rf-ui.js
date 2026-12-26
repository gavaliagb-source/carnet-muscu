/* Le Puits des Runes (12.217.0, mode test) : l'écran du duel aux cartes. Règles dans rf-engine.js, effets dans rf-fx.js, icônes dans rf-icons.js.
   Ouvert depuis le hall de l'Arène (bouton du mode test). Descente en cours gardée sur l'appareil (localStorage runelift-rf) ;
   progression et réglages (paquets, mises, album, records, vitesse, effet d'écran rétro) dans S.rf, donc synchronisés. Aucune récompense tant que le propriétaire n'a pas validé le jeu.
   Comment c'est fait : l'écran (la « page ») est reconstruit seulement quand on change d'étape ; pendant un combat on ne retouche que les valeurs
   (fightSync). Les cartes et les Runes sont des sprites de RFFX : elles glissent vers leur place (syncHand, syncRunes, syncPack), on les range en les glissant.
   Pendant une Frappe, la page montre l'état d'avant (view) et le rattrape coup par coup : la vie de l'ennemi ne baisse qu'à l'impact.
   Toutes les classes d'état sont préfixées rf- et uniques (12.211.0 : « flash » de l'appli ; 12.212.0 : rf-pop était déjà la fenêtre). */
const RFUI = (() => {
  'use strict';
  const FX = RFFX;
  const t = (fr, en) => T(fr, en), nm = n => t(n[0], n[1]), en = () => { try { return isEN(); } catch (e) { return false; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const KEY0 = 'runelift-rf', KEYR = 'runelift-rf-raid'; let KEY = KEY0;   /* 12.255.0 : l'expédition de raid a sa propre place, la descente du Donjon reste intacte */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  /* le deux-points : avec une espace avant en français, collé en anglais */
  const CL = () => t(' : ', ': ');
  const ico = (k, sz = 16) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RFIcons[k] || ''}</svg>`;
  const icoE = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RFIcons[k] || ''}</svg>`;
  /* Éléments : icône, couleur sur une carte claire (SC), couleur sur fond sombre (EC) */
  const EI = {f: 'flame', g: 'snowflake', e: 'zap', o: 'moon'}, SC = {f: '#d9480f', g: '#0b74b5', e: '#b7791f', o: '#6d28d9'}, EC = {f: '#fb923c', g: '#38bdf8', e: '#facc15', o: '#a78bfa'};
  const elName = s => nm(RF.SUITS[s].n), elChip = (s, pre, cl = '') => `<span class="rf-chip ${cl}" style="--ec:${EC[s]}">${pre ? esc(pre) + ' ' : ''}<i style="color:${EC[s]}">${ico(EI[s], 12)}</i><span class="rf-en">${esc(elName(s))}</span></span>`;
  /* Runes : chacune a son image (assets/rf/runes/<id>.webp, faite par scripts/rf_runes.py depuis les images du propriétaire). RV = version des images : la monter quand une image est remplacée (le service worker les garde). Une Rune ajoutée avant son image : la mettre dans RNOART, elle montre une icône en attendant. */
  const DUMMY = {runes: [], rv: {}, deck: [], ante: 1, gold: 0, hp: 0, hpMax: 0};
  const RV = 3, RNOART = new Set();
  const runeArt = id => RNOART.has(id) ? `<span class="rf-rico">${ico('sparkles', 24)}</span>` : `<img class="rf-rpx" src="assets/rf/runes/${id}.webp?v=${RV}" alt="" draggable="false">`;
  /* Parchemins, Grimoires, Bons, Tags, Paquets et Feu de camp (12.228.0) : chacun a son image, assets/rf/<famille>/<id>.webp (familles cons, bons, tags, packs ; le feu : assets/rf/feu.webp), faite par scripts/rf_runes.py depuis les images du propriétaire. AV = version de ces images : la monter quand une image est remplacée (le service worker les garde). Un id ajouté avant son image : le mettre dans ANOART (« famille/id »), il garde son icône en attendant. Une image qui n'arrive pas (réseau coupé avant qu'elle soit gardée par le service worker) est notée dans ABAD par picFail : l'icône revient à sa place jusqu'à la prochaine ouverture du Puits. */
  const AV = 1, ANOART = new Set(), ABAD = new Set(), AOK = new Set(), PRE = new Map();
  const picUrl = k => `assets/rf/${k}.webp?v=${AV}`;
  const pic = (fam, id, cl) => { const k = id ? fam + '/' + id : fam; return ANOART.has(k) || ABAD.has(k) ? '' : `<img${cl ? ` class="${cl}"` : ''} src="${picUrl(k)}" data-pic="${k}" alt="" draggable="false">`; };
  /* warm : va chercher des images avant qu'on en ait besoin (les Paquets et le Feu de camp, à l'ouverture) et garde l'élément chargé dans PRE ; picReady : l'image est déjà arrivée une fois (notée dans AOK par warm ou par picLoad), on peut l'animer tout de suite.
     On ne demande jamais au navigateur si une image neuve est « complete » : selon le navigateur et sa version, une image pourtant déjà vue ne l'est qu'un instant plus tard (test en échec sur Chromium 130, 12.228.0). */
  const warm = (...L) => L.forEach(k => { if (ANOART.has(k) || ABAD.has(k) || PRE.has(k)) return; const i = new Image(); i.alt = ''; i.draggable = false; i.dataset.pic = k; i.onload = () => AOK.add(k); i.onerror = () => { ABAD.add(k); PRE.delete(k); }; PRE.set(k, i); i.src = picUrl(k); });
  const picReady = k => AOK.has(k) && !ABAD.has(k);
  /* L'image d'une clé pour un sprite : l'élément déjà chargé de PRE s'il existe (affiché à l'instant), sinon une image neuve */
  const picNode = k => { const pre = PRE.get(k); if (pre && pre.complete && pre.naturalWidth > 0) return pre; const i = new Image(); i.alt = ''; i.draggable = false; i.dataset.pic = k; i.src = picUrl(k); return i; };
  function picLoad(ev) { const i = ev.target, k = i && i.dataset ? i.dataset.pic : ''; if (k && i.naturalWidth > 0) AOK.add(k); }
  let badT = 0;
  function picFail(ev) {
    const i = ev.target, k = i && i.dataset ? i.dataset.pic : ''; if (!k) return;
    ABAD.add(k); const lone = i.closest('.rf-note, .rf-pkfx'); if (lone) { if (lone.classList.contains('rf-pkfx')) lone.style.visibility = 'hidden'; else i.remove(); return; }
    clearTimeout(badT); badT = setTimeout(() => { if (el && !drag) upd(); }, 80);
  }
  /* Ce que la Rune vaut en ce moment (compteur) : « +12 », « ×1,5 », ou le nombre de mains qui lui restent */
  const tagTxt = id => { const R0 = RF.RUNES[id]; if (!run || !R0.tag) return ''; const T0 = R0.tag(run); return T0[0] + (T0[0] === '×' ? fmtM(T0[1]) : fmtS(T0[1])); };
  const runeTile = (id, o = {}) => { const R0 = RF.RUNES[id], v = o.plain ? '' : tagTxt(id), tg = o.act ? 'button' : 'span'; return `<${tg} class="rf-rune rf-r-${R0.r} ${o.cls || ''}"${o.act ? ` data-rf="${o.act}"` : ''} data-rid="${id}"${o.k != null ? ` data-k="${o.k}"` : ''} style="--rc:${RF.RAR[R0.r].col}${o.sz ? ';--rs:' + o.sz + 'px' : ''}" aria-label="${esc(nm(R0.n))}"><span class="rf-rt">${runeArt(id)}${v ? `<span class="rf-rv">${v}</span>` : ''}</span><span class="rf-lk">${ico('lock', 16)}</span></${tg}>`; };
  const DIR = 'assets/dungeon/';
  const foeName = id => { if (id === 'raid') return run && run.raid ? run.raid.name : t('Boss de raid', 'Raid boss'); try { const d = RF.FOES[id]; return d ? nm(d.name) : id; } catch (e) { return id; } };
  const foeArt = id => { if (id === 'raid') return run && run.raid ? run.raid.art : ''; try { return DIR + RF.FOES[id].art + '.webp'; } catch (e) { return ''; } };
  const sfx = (k, a, b) => { try { RogueSfx.play(k, a, b); } catch (e) {} };
  const music = k => { try { RogueMusic.play(k); } catch (e) {} };
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  const fmt = n => { n = Math.round(n); try { return n.toLocaleString(typeof LOC === 'function' ? LOC() : 'fr-CA'); } catch (e) { return String(n); } };
  /* fmtB : les très grands nombres (mode infini) en puissance de 10 ; fmtS : court, pour les petites cases */
  const fmtB = n => n < 1e9 ? fmt(n) : n.toExponential(2).replace('e+', 'e').replace('.', t(',', '.'));
  /* Le texte le plus large que la vie d'un ennemi affichera pendant le combat (sa vie de départ ; au-delà de 10 millions, l'écriture courte ou 9 999 999) */
  const hpKeep = mx => { if (mx < 1e7) return fmt(mx); const a = fmtS(mx), b = fmt(9999999); return a.length >= b.length ? a : b; };
  /* 12.246.0 : la boîte du total montre le nombre exact jusqu'au million (« 15 504 », plus « 16 k » juste avant un coup de 15 504) */
  const fmtD = n => n < 1e6 ? fmt(n) : fmtS(n);
  const fmtS = n => n < 10000 ? fmt(n) : n < 1e6 ? Math.round(n / 1000) + ' k' : n < 1e9 ? (Math.round(n / 1e5) / 10 + ' M').replace('.', t(',', '.')) : fmtB(n);
  const fmtM = m => { const v = Math.round(m * 100) / 100; return (v >= 1000 ? fmt(v) : String(v)).replace('.', t(',', '.')); };
  const W8 = ms => FX.wait(ms);

  let el = null, wrap = null, run = null, screen = 'hall', busy = false, pop = null, anim = null, view = null, turbo = 1, geo = null, pgeo = null, lastScreen = '', pick = {deck: 'braise', stake: 0, pot: null}, unl0 = null, tallyOn = false;

  /* ---------- Progression gardée (S.rf, synchronisée) ---------- */
  const M0 = () => ({ante: 0, wins: 0, runs: 0, dmg: 0, lvl: 1, dw: [], st: {}, al: [], ul: [], spd: 1, tut: 0, crt: 1, dg: 0, arm: 1, a2: 1, nw: []});
  function meta() { try { S.rf = S.rf && typeof S.rf === 'object' ? S.rf : M0(); const m = S.rf; if (!m.a2) { m.a2 = 1; m.arm = 1; } Object.entries(M0()).forEach(([k, v]) => { if (m[k] == null) m[k] = v; }); /* 12.253.0 : le Puits est le Donjon, les cartes d'arme et d'armure sont allumées pour tous (une fois ; l'interrupteur reste) */ return m; } catch (e) { return M0(); } }
  const gym = () => { try { return (S.history || []).length; } catch (e) { return 0; } };
  /* La forme de la semaine : 3 PV max par séance des 7 derniers jours (5 séances au plus) */
  const week = () => { try { const lim = Date.now() - 7 * 864e5; return Math.min(5, (S.history || []).filter(h => h && h.date && +new Date(h.date) >= lim).length); } catch (e) { return 0; } };
  const metaFor = () => { const m = meta(); return {ante: m.ante, wins: m.wins, lvl: m.lvl, gym: gym(), decksWon: m.dw.length}; };
  const saveS = () => { try { save(); } catch (e) {} };
  function metaRun(r, won) {
    /* 23 déc. : une expédition de raid ne touche pas la progression du Donjon (record, niveaux de mains, album, victoires, défis) */
    if (r && r.raid) { tryDo(raidDone); saveS(); return; }
    const m = meta(); m.ante = Math.max(m.ante, r.ante); m.dmg = Math.max(m.dmg, r.best | 0); m.lvl = Math.max(m.lvl, ...RF.HK.map(k => r.hl[k].lv));
    (r.seen || []).forEach(id => { if (!m.al.includes(id)) { m.al.push(id); (m.nw = m.nw || []).push(id); } });
    if (won && !r.mw) { r.mw = 1; m.wins++; if (!m.dw.includes(r.deck0)) m.dw.push(r.deck0); m.st[r.deck0] = Math.max(m.st[r.deck0] == null ? -1 : m.st[r.deck0], r.stake); }
    tryDo(payRun); tryDo(raidDone); saveS(); chalCheck();
  }
  /* ---------- 12.253.0 : le Puits est le Donjon : 1 Clé par descente, récompenses à la fin (mêmes règles que l'Arène : Or, matériaux, Essence de boss, butin, quêtes, maîtrise) ---------- */
  const labOn = () => { try { return !!S.settings.lab; } catch (e) { return false; } };
  const keysN = () => { try { return Math.max(0, +RogueUI._state().keys || 0); } catch (e) { return 0; } };
  const PAY = {win: 5, winCap: 30, boss: 50, infinite: 10, cap: 150, tier: .1, fights: 24};
  const tryDo = f => { try { return f(); } catch (e) { return null; } };
  function payRun() {
    if (!run || run.free) return;
    const k = 1 + PAY.tier * (run.stake || 0), full = !!run.mw || run.over === 'win' || !!run.endless;
    if (!run.paid && (run.over || full)) {
      const wins = Math.min(PAY.fights, run.kills | 0), w10 = Math.min(10, Math.round(wins * 10 / PAY.fights)), fort = (tryDo(() => RuneliftV2.blessHas(S, 'fortune')) ? 1.25 : 1) * (1 + Math.min(.3, +tryDo(() => ctB('pay')) || 0)) /* bénédiction de Fortune (+25 %) et talents « Or de fin de run » */, gold = Math.round((Math.min(PAY.winCap, w10 * PAY.win) + (full ? PAY.boss : 0)) * k * fort), mats = Math.min(5, 1 + Math.floor(w10 / 2.5));
      run.paid = {gold, mats, ess: full ? 1 : 0, loot: [], wins};
      tryDo(() => ['ore', 'wood', 'herb'].forEach(m => (typeof matGain === 'function' ? matGain : matAdd)(m, mats))); if (full) tryDo(() => matAdd('bossEss', 1));
      tryDo(() => { run.paid.loot = Gear.dungeon({tier: (run.stake || 0) + 1, bossDown: full, stats: {wins: w10}, infWins: 0}).map(x => ({it: x.it, sold: x.sold || 0, wait: x.wait || 0})); });
      tryDo(() => { gqTick('run', 1); gqTick('win', wins); gqTick('floor', wins + (full ? 0 : 1)); }); tryDo(() => pclWin(w10 * 2 + (full ? 20 : 0)));
      tryDo(() => { if (gold) giveGold('rogue', 'rf' + run.rid, gold); else save(); });
    }
    potOld(); if (run.paid && run.over && run.potion === 'soin') tryDo(() => { const pk = 'dsoin'; run.potion = ''; run.paid.back = pk; Gear.take({key: 'p:' + pk, nm: t(INV[pk].n[0], INV[pk].n[1]), pic: invImg(pk, 46), add: () => { S.inv[pk] = (+S.inv[pk] || 0) + 1; save(); }}); });
    if (run.paid && run.endless && run.over === 'lose' && !run.paid.inf) {
      const inf = Math.max(0, (run.ante | 0) - RF.TUNE.antes), gold = Math.max(0, Math.min(Math.round(PAY.cap * k) - run.paid.gold, Math.round(inf * PAY.infinite * k)));
      run.paid.inf = {n: inf, gold, loot: []};
      tryDo(() => { run.paid.inf.loot = Gear.dungeon({tier: (run.stake || 0) + 1, bossDown: false, stats: {wins: 0}, infWins: inf}).map(x => ({it: x.it, sold: x.sold || 0, wait: x.wait || 0})); });
      tryDo(() => { gqTick('win', Math.max(0, (run.kills | 0) - run.paid.wins)); }); tryDo(() => pclWin(inf * 2));
      tryDo(() => { if (gold) giveGold('rogue', 'rf' + run.rid + 'i', gold); else save(); });
    }
  }
  const lootLine = L => (L || []).map(x => { try { return `<b>${esc(Gear.name(x.it))}</b>` + (x.wait ? ` (${t('Coffre plein : à prendre en vendant un objet', 'Chest full: take it by selling an item')})` : x.sold ? ` (${t('sac plein : vendu', 'bag full: sold')} ${x.sold})` : '') + ` · ${esc(Gear.rarName(Gear.rarOf(x.it)))}`; } catch (e) { return ''; } }).filter(Boolean);
  function paidHtml() {
    const P = run && run.paid; if (!P) return run && run.free ? `<div class="rf-card2"><p>${t('Partie d’essai : sans Clé ni récompense.', 'Trial run: no Key, no rewards.')}</p></div>` : '';
    const gold = P.gold + (P.inf ? P.inf.gold : 0), loot = lootLine(P.loot).concat(lootLine(P.inf && P.inf.loot));
    return `<div class="rf-card2 rf-paid"><h3>${t('Récompenses', 'Rewards')}</h3><p>${ico('coins', 13)} <b>+${gold}</b> ${t('Or', 'Gold')} · <b>+${P.mats}</b> ${t('de chaque matériau', 'of each material')}${P.ess ? ` · <b>+1</b> ${t('Essence de boss', 'Boss Essence')}` : ''}</p>${loot.map(x => `<p>${ico('swords', 13)} ${x}</p>`).join('')}${P.back ? `<p>${ico('heart', 13)} ${t('Ta potion de soin n’a pas servi : elle retourne dans ton Coffre.', 'Your healing potion went unused: it goes back to your Chest.')}</p>` : ''}</div>`;
  }
  /* Potion de soin du Donjon : bue après le premier combat fini sous la moitié de la vie */
  /* 12.265.0 : la potion choisie est retirée du Coffre au départ (puitsPotUse) ; seule la Potion de soin revient si elle n'a pas servi */
  let potKey = '';
  function potTake() { potKey = ''; try { const x = puitsPots().find(p => p.k === pick.pot); if (x && puitsPotUse(x.k)) { potKey = x.k; pick.pot = null; return x.z; } } catch (e) {} return ''; }
  const potOld = () => { if (run && (run.potion === 1 || run.potion === 2)) run.potion = 'soin'; };   /* run gardée d'avant 12.265.0 */
  function potionSip() { potOld(); if (!run || run.potion !== 'soin' || run.over || !(run.hp > 0) || run.hp >= run.hpMax / 2) return; const h0 = run.hp; run.hp = Math.min(run.hpMax, run.hp + Math.round(run.hpMax * .5)); run.potion = ''; store(); setTimeout(() => { if (el) { note(t(`Potion de soin : +${run.hp - h0} PV`, `Healing potion: +${run.hp - h0} HP`), 'rf-l-big', 1700); sfx('heal'); } }, 500); }
  /* ---------- 12.255.0 : Expédition de raid dans le Puits (appelée par guild.js : r11Next). Run courte gardée dans KEYR ; à la fin, raidDone rend les dégâts à la guilde (onDone), une seule fois. ---------- */
  let raidCb = null;
  const raidKept = () => { try { const r = JSON.parse(localStorage.getItem(KEYR) || 'null'); return r && r.v === 4 && r.raid && !r.over ? r.raid.wk + '|' + r.raid.n : ''; } catch (e) { return ''; } };
  const raidDrop = () => { try { localStorage.removeItem(KEYR); } catch (e) {} };
  const raidLive = () => !!(el && run && run.raid && !run.over);
  function raidDone() {
    if (!run || !run.raid || !run.over || run.raid.sent) return; const o = RF.raidOut(run); run.raid.sent = 1; run.raid.res = o;
    const out = {rf: o.rf, broken: !!run.raid.broken, left: o.left, weak: 'hit'}; let d = 0; try { d = raidCb ? raidCb(out, o.reached) : 0; } catch (e) { console.warn('raid', e); } run.raid.dmg = d | 0;
  }
  function raidOpen(o) {
    if (!o) return; if (el) close(); open(true); raidCb = typeof o.onDone === 'function' ? o.onDone : null;
    const k = stored(); if (k && k.raid && k.raid.wk === o.wk && k.raid.n === o.n) { resume(); return; }
    run = RF.newRun({seed: o.seed, cls: cls(), deck: 'braise', stake: 0, free: true, forme: week() * 3, arm: armPick(), armor: armorPick(), hero: heroPick(), curse: cursePick(), load: loadPick()}); run.free = true; armSel = null;
    run.raid = {wk: o.wk, n: o.n, name: String(o.name || ''), art: String(o.art || ''), el: o.el, broken: !!o.broken, relays: Array.isArray(o.relays) ? o.relays.slice(0, 4) : [], mx: Math.max(0, +o.mx || 0)};
    run.boss = {ante: 1, mod: null, foe: 'raid'};
    (o.deck || []).forEach(id => { if (RF.RUNES[id] && !run.runes.includes(id) && run.runes.length < RF.TUNE.slots) { run.runes.push(id); run.seen.push(id); } });
    run.lk = lockedIds(); pop = {t: 'raid'}; unl0 = unlockedNow(); FX.dive(1.2); sfx('slide'); goSelect();
  }
  const pctOf = (a, b) => { const x = 100 * a / b; return x >= 10 ? Math.round(x) : t(x.toFixed(1).replace('.', ','), x.toFixed(1)); };
  function raidHtml() {
    const R = run.raid, o = R.res || RF.raidOut(run);
    return `<div class="rf-card2 rf-paid"><h3>${t('Pour ta guilde', 'For your guild')}</h3>${o.reached ? `<p>${ico('swords', 13)} <b>${fmt(R.dmg || 0)}</b> ${t('dégâts envoyés à ta guilde', 'damage sent to your guild')}${R.mx && R.dmg ? ` (${t(`${pctOf(R.dmg, R.mx)} % de la vie du boss`, `${pctOf(R.dmg, R.mx)}% of the boss’s health`)})` : ''}${o.kill ? ' · ' + t('barre vidée : le maximum', 'bar emptied: the maximum') : ''}</p>${o.left.length ? `<p>${ico('flame', 13)} ${t('Relais laissés à la guilde', 'Relays left for the guild')}${CL()}${o.left.map(k => k === 'mar' ? t('une Frappe de plus', 'one more Strike') : t('le boss brûle déjà', 'the boss already burns')).join(', ')}</p>` : ''}` : `<p>${t('Tu es tombé avant le boss : aucun dégât cette fois.', 'You fell before the boss: no damage this time.')}</p>`}</div>`;
  }
  const stakeMax = d => { const s = meta().st[d]; return Math.min(RF.STAKES.length - 1, s == null ? 0 : s + 1); };
  const unlockedNow = () => Object.keys(RF.DECKS).filter(d => RF.unlocked(d, metaFor()));
  /* Défis (12.232.0) : Runes encore bloquées = défi pas réussi et Rune jamais obtenue (ce qui était déjà dans l'album reste débloqué) */
  const lockedIds = () => { const m = meta(); return Object.keys(RF.CHAL).filter(id => !m.ul.includes(id) && !m.al.includes(id)); };
  function chalCheck() {
    if (!run || !el || run.raid) return; const m = meta(), N = RF.chalNew(run, {wins: m.wins, dw: m.dw.length, dmg: m.dmg}, m.ul.concat(m.al)); if (!N.length) return;
    N.forEach((id, i) => { m.ul.push(id); setTimeout(() => { if (!el) return; note(t(`Rune débloquée : ${nm(RF.RUNES[id].n)}`, `Rune unlocked: ${nm(RF.RUNES[id].n)}`), 'rf-l-big', 2800, runeTile(id, {plain: 1, sz: 52})); sfx('levelup'); }, 500 + i * 900); });
    run.lk = lockedIds(); saveS();
  }
  const store = () => { chalCheck(); try { if (run && !run.over) localStorage.setItem(KEY, JSON.stringify(run)); else localStorage.removeItem(KEY); } catch (e) {} };
  const stored = () => { try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.v === 4 ? r : null; } catch (e) { return null; } };
  const cls = () => { try { const k = (S.attr || {}).cls || 'g'; return RF.CLASSES[k] ? k : 'g'; } catch (e) { return 'g'; } };
  /* Le familier actif de l'appli : c'est lui qui pare (image et nom ; rien si l'appli n'en a pas) */
  const fam = () => { try { if (typeof compOf !== 'function' || (typeof GAME === 'function' && !GAME())) return null; const c = compOf(); return c && c.sp ? {img: c.img, name: c.name} : null; } catch (e) { return null; } };
  /* Le portrait du héros de l'appli (classe et apparence choisies), s'il est dessiné */
  const heroArt = k => { try { const a = typeof pclArt === 'function' ? pclArt(k || cls()) : ''; return a ? 'hero/' + a + '.webp' : ''; } catch (e) { return ''; } };
  const KIND = k => [t('Petit ennemi', 'Small foe'), t('Gros ennemi', 'Big foe'), t('Boss', 'Boss')][k];
  const depth = () => run.raid ? t('Raid', 'Raid') : `${t('Prof.', 'Depth')} ${run.ante}${run.ante <= RF.TUNE.antes ? '/' + RF.TUNE.antes : ''}`;
  /* 24 déc. : en raid, les combats se nomment par leur place dans l'expédition */
  const RKIND = k => run && run.raid ? [t('Combat 1 sur 2', 'Fight 1 of 2'), t('Combat 2 sur 2', 'Fight 2 of 2'), t('Boss de la guilde', 'Guild boss')][k] : KIND(k);
  /* Bandeau des étapes de l'expédition (combat, boutique, combat, boutique, boss) : l'étape en cours se lit dans run.kind (déjà avancé en boutique) et run.shop */
  const raidAt = () => run.over ? (run.raid.res && run.raid.res.reached ? 5 : run.kind * 2) : screen === 'shop' ? run.kind * 2 - 1 : run.kind * 2;
  function raidSteps() {
    if (!run || !run.raid) return ''; const at = raidAt(), dn = !run.over && screen === 'win' ? at + 1 : at;
    return `<div class="rf-rst" data-col="a">${[['swords', t('Combat 1', 'Fight 1')], ['store', t('Boutique', 'Shop')], ['swords', t('Combat 2', 'Fight 2')], ['store', t('Boutique', 'Shop')], ['skull', t('Boss', 'Boss')]].map(([i, n], k) => `<span class="${k < dn ? 'dn' : k === at && !run.over ? 'on' : ''}"${k === at && !run.over ? ' aria-current="step"' : ''}><i>${ico(k < dn ? 'check' : i, 14)}</i><small>${n}</small></span>`).join('')}</div>`;
  }
  const where = () => `${depth()} · ${RKIND(run.kind)}`;
  const q = s => el && el.querySelector(s);
  /* Journal de test (12.229.0) : les 60 derniers événements des fenêtres (ouverte, fermée et par quoi, toucher ignoré, écran qui change de taille), gardés sur l'appareil seulement
     (localStorage « runelift-rf-log »), lisibles dans Réglages > Journal de test. Sert à comprendre, sur le téléphone du propriétaire, une fenêtre qui se refermerait toute seule. */
  const LOGK = 'runelift-rf-log'; let LOG = null;
  const logAll = () => { if (!LOG) { try { LOG = JSON.parse(localStorage.getItem(LOGK) || '[]'); } catch (e) { LOG = []; } if (!Array.isArray(LOG)) LOG = []; } return LOG; };
  function dbg(m) { try { const L = logAll(), d = new Date(), z = (n, k = 2) => String(n).padStart(k, '0'); L.push(`${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}.${z(d.getMilliseconds(), 3)} ${m}`); if (L.length > 60) L.splice(0, L.length - 60); localStorage.setItem(LOGK, JSON.stringify(L)); } catch (e) {} }
  const card = id => RF.cardOf(run, id) || RF.armOf(run, id);
  /* Cartes d'arme (essai, 12.234.0) : l'arme portée dans l'appli devient une carte du paquet. p = rareté (0 à 4) + 1 par 5 niveaux d'amélioration. */
  let armSel = null;
  const AIC = {spear: 'sword', heavy: 'hammer', daggers: 'swords', bow: 'navigation', staff: 'wand-sparkles', shield: 'shield-half', armor: 'shield'};
  const ASH = {spear: ['Lance', 'Spear'], heavy: ['Lourde', 'Heavy'], daggers: ['Dagues', 'Daggers'], bow: ['Arc', 'Bow'], staff: ['Bâton', 'Staff'], shield: ['Bouclier', 'Shield'], armor: ['Armure', 'Armor']};
  /* 12.256.0 : la puissance d'une carte d'équipement = rareté + niveau / 5 (0 à 6), puis, pour l'arme (l'anneau ne compte plus depuis 12.259.0), ses Gemmes serties (+1 chacune, 3 au plus) ; 8 au plus */
  /* 12.261.0 : une arme ou une armure Maudite = +2 de puissance pour sa carte, et un malus pendant la run (RF.CURSES) */
  const curseKey = it => { try { const c = RuneliftV2.curseOf(it); return c && RF.CURSES[c[0]] ? c[0] : ''; } catch (x) { return ''; } };
  /* 12.263.0 : palier de Charge du héros (Gear.load) → malus de run (RF.LOADS) */
  const loadPick = () => { try { if (!meta().arm) return ''; const L = Gear.load(); return L && RF.LOADS[L.tier] ? L.tier : ''; } catch (x) { return ''; } };
  const cursePick = () => [armPick(), armorPick()].map(x => x && x.cu).filter(Boolean);
  const ringUp = () => 0;   /* 12.259.0, choix du propriétaire : l'anneau ne monte plus les cartes (il donne des matériaux, RuneliftV2.ringMat) */
  const gemUp = it => { try { return Math.min(3, (it.runes || []).reduce((n, e) => { const g = e && RuneliftV2.gemParse(e); return n + (g ? (g.r >= 2 ? 2 : 1) : 0); }, 0)); } catch (x) { return 0; } };   /* Commune +1, Rare ou mieux +2 */
  const armWorn = () => { try { if (typeof eqCur !== 'function') return null; const e = eqCur(), it = e && e.item; if (!it || !RF.ARMS[it.t]) return null; const b = Math.max(0, Math.min(6, (it.r | 0) + Math.floor((it.lv | 0) / 5))), g = gemUp(it), r = ringUp(), gk = RF.gemsOf((it.runes || []).map(e => { const q = e && RuneliftV2.gemParse(e); return q ? q.k : ''; })); const cu = curseKey(it), hv = RuneliftV2.heavyOf(it) ? 1 : 0; return {w: it.t, p: Math.min(8, b + g + r + hv + (cu ? 2 : 0)), b, r, ...(gk.length ? {g: gk} : {}), ...(cu ? {cu} : {})}; } catch (x) { return null; } };
  const armPick = () => { const a = meta().arm ? armWorn() : null, up = a ? Math.min(3, +tryDo(() => ctB('wp')) || 0) : 0; return up ? {...a, p: a.p + up} : a; };   /* talents « puissance de la carte d'arme » */
  const armorWorn = () => { try { const I = S.inv, it = I && I.armors && I.armors[I.equipped && I.equipped.armor]; if (!it) return null; const b = Math.max(0, Math.min(6, (it.r | 0) + Math.floor((it.lv | 0) / 5))), r = ringUp(), cu = curseKey(it), hv = RuneliftV2.heavyOf(it) ? 1 : 0; return {p: Math.min(8, b + r + hv + (cu ? 2 : 0)), b, g: 0, r, ...(cu ? {cu} : {})}; } catch (x) { return null; } };
  /* Ce que le héros de l'appli apporte à cette descente, en une ligne (rien si tout est à zéro) */
  const heroLine = h => { if (!h) return ''; const L = []; if (h.hp > 0) L.push(t(`PV max +${Math.round(h.hp * 100)} %`, `Max HP +${Math.round(h.hp * 100)}%`)); if (h.ch > 0) L.push(t(`+${h.ch} point${h.ch > 1 ? 's' : ''} par carte comptée`, `+${h.ch} chip${h.ch > 1 ? 's' : ''} per scored card`)); if (h.dodge > 0) L.push(t(`Esquive ${String(Math.round(h.dodge * 1000) / 10).replace('.', ',')} %`, `Dodge ${Math.round(h.dodge * 1000) / 10}%`)); if (h.ph > 0) L.push(t(`la Parade rend ${h.ph} PV`, `Parry restores ${h.ph} HP`)); if (h.pv > 0) L.push(t(`+${h.pv} PV de ton trophée exposé`, `+${h.pv} HP from your displayed trophy`)); if (h.first) L.push(t('premier coup de la descente bloqué', 'first hit of the run blocked')); if (h.def > 0) L.push(t(`coups de l’ennemi −${Math.round(h.def * 100)} %`, `enemy hits −${Math.round(h.def * 100)}%`)); if (h.gold > 0) L.push(t(`+${h.gold} Or par combat gagné`, `+${h.gold} Gold per fight won`)); const P = v => Math.round(v * 100);
    if (h.mu) L.push(t(`+${h.mu} multi`, `+${h.mu} mult`)); if (h.wh) L.push(t(`+${h.wh} PV par combat gagné`, `+${h.wh} HP per fight won`)); if (h.hx) L.push(t(`soins +${P(h.hx)} %`, `healing +${P(h.hx)}%`)); if (h.f1) L.push(t(`1re Frappe +${P(h.f1)} %`, `1st Strike +${P(h.f1)}%`)); if (h.ry) L.push(t(`+${P(h.ry)} % par Frappe déjà jouée`, `+${P(h.ry)}% per Strike already played`)); if (h.ex) L.push(t(`+${P(h.ex)} % si l’ennemi a moins de 30 % de sa vie`, `+${P(h.ex)}% while the enemy is below 30% health`)); if (h.burn) L.push(t(`Brûlure de ${P(h.burn)} % à chaque Frappe`, `${P(h.burn)}% Burn on each Strike`)); if (h.pierce) L.push(t('traverse la Carapace', 'goes through Carapace')); if (h.boss) L.push(t(`+${P(h.boss)} % contre les Boss`, `+${P(h.boss)}% against Bosses`)); if (h.d0) L.push(t('+1 Défausse au 1er combat de chaque Profondeur', '+1 Discard in the 1st fight of each Depth')); if (h.d2) L.push(t('+1 Défausse contre les Boss', '+1 Discard against Bosses')); return L.length ? `<p>${ico('dumbbell', 13)} <b>${t('Ton héros', 'Your hero')}</b> · ${L.join(' · ')}</p>` : ''; };
  const heroPick = () => { try { return typeof puitsHero === 'function' ? puitsHero() : null; } catch (x) { return null; } };
  const armorPick = () => meta().arm ? armorWorn() : null;
  const isAr = w => w === 'armor';
  /* 12.258.0 : ce que les Gemmes de l'arme font copier */
  const gemTxt = a => { const g = RF.gemsOf(a && a.g); return g.length ? ' ' + t(`Gemmes : la carte qui la porte copie de la carte jouée à sa droite ${g.map(k => RF.GEMS[k].n[0]).join(', ')}, le temps de la Frappe.`, `Gems: the card carrying it copies from the card played to its right ${g.map(k => RF.GEMS[k].n[1]).join(', ')}, for that Strike.`) : ''; };
  const curseTxt = () => { try { const c = RF.cursesOf(run && run.curse); return c.length ? ' ' + t('Malédiction : ', 'Curse: ') + c.map(k => `${nm(RF.CURSES[k].n)} (${t(...RF.CURSES[k].d)})`).join(' ') : ''; } catch (x) { return ''; } };
  const loadTxt = () => { try { const L = run && RF.LOADS[run.load]; return L ? ' ' + t('Charge ', 'Load ') + nm(L.n).toLowerCase() + t(' : ', ': ') + t(...L.d) : ''; } catch (x) { return ''; } };
  const potTxt = () => { try { const P = run && RF.POTIONS[run.potion]; return P ? ' ' + nm(P.n) + t(' : ', ': ') + t(...P.d) : ''; } catch (x) { return ''; } };
  const armTxt = a => t(...RF.ARMS[a.w].d(a.p)) + gemTxt(a) + curseTxt() + loadTxt() + potTxt();
  const vv = (k, real) => view && view[k] != null ? view[k] : real;
  const setSpeed = () => { FX.speed = (meta().spd || 1) * turbo; };
  /* L'effet d'écran rétro : de fines lignes par-dessus tout (jeu, fenêtres, bandeaux), allumé au départ, coupé par l'interrupteur des réglages (S.rf.crt = 0). */
  const crtOn = () => meta().crt !== 0;
  const setCrt = () => { if (el) el.classList.toggle('rf-crt', crtOn()); };
  const prefs = part => { const sp = meta().spd || 1, on = crtOn();
    const A = `<h4>${t('Vitesse du calcul', 'Scoring speed')}</h4><div class="rf-seg">${[1, 2, 4].map(v => `<button class="${sp === v ? 'rf-on' : ''}" data-rf="spd" data-v="${v}">×${v}</button>`).join('')}</div>
        <h4>${t('Affichage', 'Display')}</h4><button class="rf-sw${on ? ' rf-on' : ''}" data-rf="crt" role="switch" aria-checked="${on}"><span><b>${t('Effet d’écran rétro', 'Retro screen effect')}</b><small>${t('De fines lignes par-dessus tout le jeu, comme sur un vieil écran.', 'Thin lines over the whole game, like an old display.')}</small></span><i></i></button>`, B = `<button class="rf-sw${meta().arm ? ' rf-on' : ''}" data-rf="armsw" role="switch" aria-checked="${!!meta().arm}"><span><b>${t('Cartes d’arme et d’armure', 'Weapon and armor cards')}</b><small>${((w, a) => t(`Ton arme portée (${w ? nm(RF.ARMS[w.w].n) : 'aucune'}) et ton armure portée (${a ? 'oui' : 'aucune'}) deviennent des cartes de ton paquet. Compte à la prochaine descente.`, `Your equipped weapon (${w ? nm(RF.ARMS[w.w].n) : 'none'}) and armor (${a ? 'yes' : 'none'}) become cards in your deck. Applies from your next run.`))(armWorn(), armorWorn())}</small></span><i></i></button>
        <button class="rf-lnk" data-rf="dbg">${ico('list', 13)} ${t('Journal de test', 'Test log')}</button>`;
    return part === 1 ? A : part === 2 ? B : A + B; };

  function css() {
    if (document.getElementById('rf-css')) return;
    const s = document.createElement('style'); s.id = 'rf-css';
    s.textContent = `
@font-face{font-family:RfPix;src:url(assets/rf/pixelify-sans-latin-400-normal.woff2) format('woff2');font-weight:400;font-display:swap;unicode-range:U+41-5A,U+61-7A,U+C0-FF,U+152-153}
@font-face{font-family:RfPix;src:url(assets/rf/pixelify-sans-latin-700-normal.woff2) format('woff2');font-weight:700 900;font-display:swap;unicode-range:U+41-5A,U+61-7A,U+C0-FF,U+152-153}
.rf,.rf *{box-sizing:border-box}
.rf{--bf:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;--sat:env(safe-area-inset-top,0px);--sar:env(safe-area-inset-right,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px);position:fixed;inset:0;z-index:9500;font-family:var(--bf);background:#0b0a0f;color:#f4f1ea;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;font-variant-numeric:tabular-nums;touch-action:manipulation;overscroll-behavior:none}
:where(.rf) button{font-family:inherit;cursor:pointer;-webkit-touch-callout:none}
.rf-safe{position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--sat) var(--sar) var(--sab) var(--sal)}
.rf-bg{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;background:radial-gradient(circle at 50% 44%,#2a1c33,#0b0a0f 72%)}
.rf-world{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column}
.rf-world.rf-shake{animation:rfShake var(--sd,.4s)}@keyframes rfShake{0%,100%{transform:none}20%{transform:translate(calc(var(--sa,7px) * -1),3px)}40%{transform:translate(var(--sa,7px),-4px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-1px)}}
.rf-wrap{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;gap:6px;padding:calc(var(--sat) + 8px) 10px calc(var(--sab) + 10px);max-width:640px;width:100%;margin:0 auto;min-height:0}
.rf-stage{position:absolute;inset:0;z-index:2;pointer-events:none}
.rf-stage>.rf-sp{position:absolute;left:0;top:0;pointer-events:auto;touch-action:none;will-change:transform}
.rf-fxc{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none}
.rf-labs{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}
.rf-flashv{position:absolute;inset:0;z-index:6;background:#fff;opacity:0;pointer-events:none}.rf-flashv.rf-go{animation:rfFlash .38s}@keyframes rfFlash{18%{opacity:.34}}
.rf:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse at center,transparent 58%,rgba(0,0,0,.5))}
.rf.rf-crt:before{content:"";position:absolute;inset:0;pointer-events:none;z-index:9900;will-change:transform;background:repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0 1px,transparent 1px 3px)}
.rf-enter>*,.rf-enter>.rf-colA>*,.rf-enter>.rf-colB>*{animation:rfIn .26s ease-out both}@keyframes rfIn{from{opacity:0}}
.rf-dk2,.rf-dkl{display:contents}.rf-sgrid{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);grid-template-areas:"a a" "p v" "f f" "n n";gap:8px}.rf-sgrid.rf-novo{grid-template-areas:"a a" "p p" "f f" "n n"}.rf-sg1{grid-area:a}.rf-sg2{grid-area:p}.rf-sg3{grid-area:v}.rf-sgrid #rf-rest{grid-area:f}.rf-sgrid .rf-nextc{grid-area:n;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 11px}.rf-sgrid .rf-nextc h3{margin:0}.rf-sgrid .rf-nextc .rf-bst{justify-content:flex-start}
.rf-sgrid .rf-it{padding:13px 4px 7px;gap:4px}.rf-sgrid .rf-it b{font-size:12.5px;line-height:1.15;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.rf-sgrid .rf-it em{font-size:10.5px}
.rf-pgr{display:flex;align-items:center;gap:8px}.rf-pgr b{flex:1;text-align:center;font:700 15px RfPix,var(--bf);color:#fde68a}.rf-pgr .rf-btn{flex:none;width:56px;min-height:44px}
.rf-kv{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.rf-kv i{font-style:normal;background:#1f1b27;border:1.5px solid #000;border-radius:8px;padding:4px 2px;text-align:center;font-size:11px;color:#c9c2b4;display:flex;flex-direction:column}.rf-kv i b{font:700 16px RfPix,var(--bf);color:#fff}
.rf-vts{display:flex;flex-wrap:wrap;gap:5px}.rf-vt{width:38px;height:38px;border-radius:9px;border:2px solid #000;background:#1f1b27;padding:0;overflow:hidden;display:grid;place-items:center;color:#f9a8d4}.rf-vt img{width:100%;height:100%;object-fit:cover}.rf-vt.rf-on{box-shadow:0 0 0 2px #fde68a}
.rf-stkd{margin-top:7px;color:#c9c2b4;font-size:12.5px}.rf-hfull.rf-hmini{padding:8px 10px}.rf-hfull .rf-heroimg{width:52px;height:78px}.rf-hfull p{font-size:13px;line-height:1.3}.rf-hfull p+p{margin-top:3px;color:#c9c2b4}
.rf-ndot{position:absolute;right:-3px;top:-3px;width:11px;height:11px;border-radius:50%;background:#ef4444;border:2px solid #000}.rf-alb .rf-rune.rf-new::after{content:"";position:absolute;right:-4px;top:-4px;width:13px;height:13px;border-radius:50%;background:#ef4444;border:2px solid #000;z-index:4;animation:rfNewP 1.2s ease-in-out infinite}.rf-nwn{margin-left:8px;font:700 11px RfPix,var(--bf);background:#ef4444;color:#fff;border-radius:7px;padding:2px 6px;border:1.5px solid #000;vertical-align:middle}.rf-nwn[hidden]{display:none}@keyframes rfNewP{50%{transform:scale(1.25)}}
.rf-albb{position:relative}.rf-albb small{position:absolute;right:-4px;bottom:-5px;font:700 9.5px RfPix,var(--bf);background:#fde68a;color:#111;border-radius:6px;padding:0 3px;line-height:12px;border:1.5px solid #000}
.rf-s-hall .rf-title{padding:0}.rf-s-hall .rf-title b{font-size:27px}.rf-s-hall .rf-back{width:44px;height:61px}.rf-s-hall .rf-top .rf-tt small{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#rf-fbig{display:none}
.rf-la{display:none!important}.rf-colA,.rf-colB{display:contents}.rf-t2{display:none}.rf-cols{display:contents}
.rf-scroll{overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:8px;min-height:0;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.rf-top{display:flex;align-items:center;gap:6px}.rf-tt{flex:1;font-size:15px;line-height:1.15;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rf-tt small{display:block;font-weight:600;color:#c9c2b4;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rf-ib{width:38px;height:38px;border-radius:11px;border:2px solid #000;background:#2a2533;color:#f4f1ea;display:grid;place-items:center;flex:none;padding:0;box-shadow:0 3px 0 #000}
.rf-gold,.rf-hpill{display:flex;align-items:center;gap:4px;font:700 17px RfPix,var(--bf);border:2px solid #000;border-radius:11px;padding:0 8px;height:38px;box-shadow:0 3px 0 #000;flex:none}
.rf-gold{color:#fde047;background:#2b2210}.rf-hpill{color:#fca5a5;background:#2b1014}.rf-s-fight .rf-hpill{display:none}
.rf-panel{background:rgba(16,14,22,.84);border:2px solid #000;border-radius:14px;box-shadow:0 4px 0 rgba(0,0,0,.6),inset 0 0 0 1px rgba(214,170,98,.16)}
.rf-bar1{display:flex;gap:6px;align-items:stretch;background:rgba(13,11,18,.74);border:2px solid #000;border-radius:14px;padding:4px;box-shadow:0 3px 0 rgba(0,0,0,.55),inset 0 0 0 1px rgba(214,170,98,.13)}
.rf-runes{flex:1;display:flex;min-width:0;height:var(--rs,46px);--rg:4px}
.rf-slot,.rf-con.rf-void{border-radius:22%;background:rgba(0,0,0,.44);box-shadow:inset 0 2px 5px rgba(0,0,0,.75),inset 0 0 0 1px rgba(255,255,255,.055)}
.rf-slot{flex:none;width:var(--rs,46px);height:var(--rs,46px)}.rf-slot+.rf-slot{margin-left:var(--rg)}
.rf-cons{display:flex;gap:4px;padding-left:6px;border-left:2px solid rgba(255,255,255,.07)}
.rf-con{width:30px;border-radius:8px;border:2px solid #000;background:linear-gradient(170deg,#4c3493,#1d1438);color:#e3d9ff;display:grid;place-items:center;padding:0;box-shadow:inset 0 0 0 2px #8b6ff0,0 2px 0 rgba(0,0,0,.85)}.rf-con svg{width:17px;height:17px}.rf-con[data-rf]{touch-action:none}.rf-scroll [data-rf="sitem"],.rf-scroll [data-rf="spack"],.rf-scroll [data-rf="svo"]{touch-action:none}.rf-con.rf-lifted{opacity:.28}.rf-con.rf-pi{box-shadow:0 2px 0 rgba(0,0,0,.85)}
.rf-con.rf-g{background:linear-gradient(170deg,#0f5a70,#0d1c26);color:#cdf6ff;box-shadow:inset 0 0 0 2px #22b8d6,0 2px 0 rgba(0,0,0,.85)}.rf-con.rf-void{border:0;border-radius:8px}
.rf-rune{width:var(--rs,52px);height:var(--rs,52px);padding:0;border:0;background:none;display:block;flex:none;color:inherit;position:relative}
.rf-rt{display:block;width:100%;height:100%;border-radius:22%;border:2px solid #000;background:#16131b;overflow:hidden;position:relative;box-shadow:0 3px 0 rgba(0,0,0,.85)}
.rf-rt::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2px var(--rc,#777),inset 0 0 0 3px rgba(0,0,0,.5);pointer-events:none}
.rf-rt img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.rf-r-l .rf-rt::before{content:"";position:absolute;inset:-20% -80%;z-index:1;pointer-events:none;background:linear-gradient(115deg,transparent 42%,rgba(255,255,255,.5) 50%,transparent 58%);animation:rfSheen 3.4s ease-in-out infinite}
.rf-rico{display:grid;place-items:center;width:100%;height:100%;color:var(--ic,#4ade80);background:#1b1722;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--ic,#4ade80) 30%,transparent),transparent 62%),linear-gradient(145deg,#2c2636,#15111c 62%,#0e0b13);box-shadow:inset 0 0 0 2px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,255,255,.09),inset 0 -6px 10px rgba(0,0,0,.45)}
.rf-rico svg{width:54%;height:54%;filter:drop-shadow(0 0 4px var(--ic,#4ade80)) drop-shadow(0 1px 0 #000)}
.rf-rv{position:absolute;left:0;bottom:0;z-index:2;font:800 10px/1.4 var(--bf);letter-spacing:-.02em;color:#fff;background:rgba(8,6,12,.88);border-radius:0 7px 0 0;padding:0 5px 0 4px;white-space:nowrap}
.rf-rune.rf-off .rf-rt{filter:grayscale(1) brightness(.62)}.rf-rune.rf-off .rf-rt::after{box-shadow:inset 0 0 0 2px #991b1b,inset 0 0 0 3px rgba(0,0,0,.5)}.rf-rune.rf-idle .rf-rt{filter:saturate(.5) brightness(.72)}
.rf-lk{display:none;position:absolute;right:-5px;top:-5px;width:44%;height:44%;min-width:18px;min-height:18px;border-radius:50%;background:#b91c1c;border:2px solid #000;place-items:center;color:#fff;pointer-events:none;z-index:3}.rf-lk svg{width:62%;height:62%}.rf-rune.rf-off .rf-lk{display:grid}
.rf-warn{display:flex;gap:7px;align-items:flex-start;background:#3a1220;border:2px solid #000;border-radius:10px;padding:7px 9px;color:#fecaca!important;font-size:13px!important}.rf-warn svg{flex:none;margin-top:2px}
.rf-rune.rf-unk .rf-rt{color:#4b4255;background:#0e0c12;display:grid;place-items:center}.rf-rune.rf-unk .rf-rt::after{box-shadow:inset 0 0 0 2px #2a2430}
.rf-sp.rf-held .rf-rt,.rf-sp.rf-held .rf-cf{box-shadow:0 0 0 3px #fde68a,0 14px 22px rgba(0,0,0,.65)}
.rf-card{--cw:62px;width:var(--cw);height:calc(var(--cw) * 1.4);font-size:calc(var(--cw) * .1);padding:0;border:0;background:none;display:block;flex:none;position:relative;perspective:42em;color:inherit}
.rf-cf{position:absolute;inset:0;border-radius:.8em;background:linear-gradient(165deg,#fdf6e6,#eadcbe);border:.26em solid #1a140e;box-shadow:0 .5em 0 rgba(0,0,0,.5),0 .8em 1.4em rgba(0,0,0,.35);color:var(--sc);overflow:hidden;transform:rotateX(var(--tx,0deg)) rotateY(var(--ty,0deg));transition:transform .12s,box-shadow .12s}
.rf-hc .rf-cf{animation:rfFloat 3.4s ease-in-out infinite;animation-delay:calc(var(--k,0) * -.43s)}@keyframes rfFloat{50%{translate:0 -3px}}
.rf-cr{position:absolute;top:.14em;left:.24em;display:flex;align-items:center;gap:.1em;font:800 3.2em/1 var(--bf);letter-spacing:-.03em}.rf-cr svg{width:.6em;height:.6em}
.rf-cc{position:absolute;inset:0;display:grid;place-items:center}.rf-cc svg{width:5em;height:5em;translate:-.5em 1.3em;fill:currentColor;fill-opacity:.13}.rf-st .rf-cc svg{translate:none}
.rf-art{position:absolute;top:26.5%;bottom:6.5%;left:9%;right:9%;border:.26em solid currentColor;border-radius:.5em;background:#111 center 22%/cover no-repeat;image-rendering:pixelated}
.rf-ft{position:absolute;left:.4em;bottom:.38em;display:flex;flex-direction:column-reverse;align-items:flex-start;gap:.22em}
.rf-badge{font:700 1.7em/1.25 RfPix,var(--bf);padding:0 .35em;border-radius:.45em;color:#fff;white-space:nowrap;box-shadow:0 0 0 .12em rgba(0,0,0,.4)}
.rf-seal{position:absolute;left:.5em;top:3.75em;width:1.6em;height:1.6em;border-radius:50%;box-shadow:0 0 0 .18em #fff9,0 .15em .25em rgba(0,0,0,.45)}
.rf-pcv{font:800 1.4em/1.3 var(--bf);color:#1d4ed8;background:rgba(255,255,255,.85);border-radius:.4em;padding:0 .28em;box-shadow:0 0 0 .1em rgba(0,0,0,.3)}
.rf-cbk{position:absolute;inset:0;border-radius:.8em;border:.26em solid #1a140e;background:url(assets/rf/back.webp) center/70% no-repeat,repeating-linear-gradient(45deg,#3b2a55 0 .9em,#241a36 .9em 1.8em);display:none;box-shadow:0 .5em 0 rgba(0,0,0,.5)}
.rf-down .rf-cbk{display:block}.rf-down .rf-cf{visibility:hidden}
.rf-xd{display:none}.rf-dead .rf-xd{display:grid;position:absolute;inset:0;place-items:center;color:#dc2626}.rf-xd svg{width:5.2em;height:5.2em}.rf-dead .rf-cf{filter:grayscale(1) brightness(.62)}
.rf-sel .rf-cf{box-shadow:0 0 0 .42em #fde68a,0 1.4em 2.2em rgba(0,0,0,.6)}
.rf-dim .rf-cf{filter:brightness(.5) saturate(.6)}
.rf-e-bonus .rf-cf{background:linear-gradient(165deg,#e3efff,#b9d1f5)}.rf-e-mult .rf-cf{background:linear-gradient(165deg,#ffe4e4,#f5b5b5)}
.rf-e-verre .rf-cf{background:linear-gradient(135deg,#eef8ff,#a9cfee 48%,#dff1ff 56%,#b9daf3);border-color:#3f7fae}
.rf-e-acier .rf-cf{background:linear-gradient(160deg,#e2e8f0,#94a3b8 50%,#cbd5e1)}.rf-e-or .rf-cf{background:linear-gradient(160deg,#fff1b8,#e9b949 50%,#fbe08a);border-color:#6b4a0e}
.rf-e-chance .rf-cf{background:linear-gradient(165deg,#e7fbe9,#b6e8bd)}.rf-e-pierre .rf-cf{background:radial-gradient(circle at 30% 30%,#9ca3af,#4b5563 70%);color:#f3f4f6;border-color:#111}
.rf-sh{display:none;position:absolute;inset:-10% -60%;pointer-events:none;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.7) 50%,transparent 62%);animation:rfSheen 2.6s ease-in-out infinite}
.rf-d-brill .rf-sh,.rf-d-holo .rf-sh,.rf-d-poly .rf-sh{display:block}@keyframes rfSheen{0%,35%{transform:translateX(-70%)}100%{transform:translateX(70%)}}
.rf-d-holo .rf-cf{background-image:linear-gradient(125deg,rgba(255,120,190,.5),rgba(120,235,255,.5),rgba(255,240,130,.5)),linear-gradient(165deg,#fdf6e6,#eadcbe)}
.rf-d-poly .rf-cf{background-image:linear-gradient(60deg,rgba(255,90,90,.55),rgba(90,235,130,.55),rgba(100,130,255,.55)),linear-gradient(165deg,#fdf6e6,#eadcbe)}
.rf-d-brill .rf-cf{background-image:linear-gradient(165deg,#f0f6ff,#c9dcf7)}
.rf-tagl{position:absolute;left:50%;top:-1.1em;transform:translateX(-50%);font:700 11px/1.3 RfPix,var(--bf);background:#111;color:#fde68a;border:2px solid #000;border-radius:7px;padding:0 6px;white-space:nowrap;pointer-events:none}
.rf-foe{display:flex;gap:9px;align-items:center;padding:7px 9px;position:relative}
.rf-fart{width:76px;height:76px;flex:none;display:grid;place-items:center}
.rf-fart img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 5px 8px #000);animation:rfBreathe 2.6s ease-in-out infinite}@keyframes rfBreathe{50%{transform:scale(1.04) translateY(-1px)}}
.rf-fart.rf-glow img{animation:rfGlow .5s ease-in-out infinite alternate}@keyframes rfGlow{to{filter:drop-shadow(0 0 12px #fde047) brightness(1.5)}}
.rf-fart.rf-hit img{animation:rfHit .42s}@keyframes rfHit{0%,100%{transform:none}22%{transform:translateX(-10px) scale(.9);filter:brightness(3.2)}55%{transform:translateX(8px)}}
.rf-fart.rf-lunge img{animation:rfLunge .5s}@keyframes rfLunge{0%,100%{transform:none}35%{transform:translateY(-8px) scale(1.08)}60%{transform:translateY(18px) scale(1.3)}}
.rf-fart.rf-die img{animation:rfDie .75s forwards}@keyframes rfDie{0%{transform:none}20%{transform:scale(1.18);filter:brightness(3.5)}100%{transform:scale(.5) translateY(26px) rotate(14deg);opacity:0;filter:brightness(.4) grayscale(1)}}
.rf-fi{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.rf-fn{display:flex;align-items:center;gap:6px;font-weight:800;font-size:14.5px;min-width:0}.rf-fn b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rf-fn i{display:inline-flex;flex:none}
.rf-fhp{display:flex;align-items:center;gap:7px;font:700 18px RfPix,var(--bf)}
.rf-bar{flex:1;height:14px;border-radius:7px;background:#221d28;overflow:hidden;border:2px solid #000;position:relative}.rf-bar i{position:absolute;left:0;top:0;bottom:0;display:block}
.rf-fill{background:linear-gradient(180deg,#f87171,#b91c1c);transition:width .16s ease-out}.rf-ghost{background:#fde68a;transition:width .65s ease-in .3s}
.rf-pend{background:repeating-linear-gradient(45deg,rgba(255,255,255,.9) 0 4px,rgba(255,255,255,.5) 4px 8px);transition:width .12s,left .12s}
.rf-fatal .rf-bar{box-shadow:0 0 0 2px #fde047,0 0 14px #f59e0b}
.rf-fst{display:flex;gap:4px;flex-wrap:nowrap;overflow:hidden;font-size:11px;font-weight:800;min-height:19px}.rf-fst .rf-chip{flex:none}.rf-chip.rf-short .rf-en{display:none}
.rf-chip{display:inline-flex;align-items:center;gap:3px;border:1.5px solid #000;border-radius:7px;padding:1px 6px;background:#1a1621;color:#d6cfc1;white-space:nowrap;font-size:11px;font-weight:800}.rf-chip i{display:inline-flex;font-style:normal}
.rf-chip.rf-wk{background:#3a2f08;color:#fde047}.rf-chip.rf-ar{background:#27303b;color:#e2e8f0}.rf-chip.rf-bn{background:#3b1508;color:#fb923c}.rf-chip.rf-sh2{background:#0c2a3a;color:#7dd3fc}
.rf-int{flex:none;width:64px;min-height:64px;border-radius:12px;border:2px solid #000;background:#3a1220;color:#fecaca;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:3px;box-shadow:0 3px 0 #000}
.rf-int b{font:700 20px/1 RfPix,var(--bf);color:#fff;white-space:nowrap;height:20px;display:flex;align-items:center}.rf-int b.rf-b2{font-size:14px}.rf-int b.rf-b3{font-size:11.5px}.rf-int small{font-size:9.5px;font-weight:800;line-height:1.05;text-align:center;min-height:2.1em;display:flex;align-items:center;justify-content:center}
.rf-int.rf-i-guard{background:#1f2937;color:#cbd5e1}.rf-int.rf-i-charge{background:#3a2f08;color:#fde047}.rf-int.rf-i-rage{background:#431407;color:#fdba74}
.rf-int.rf-i-big,.rf-int.rf-i-flee{background:#7f1d1d;color:#fff;animation:rfWarn .7s ease-in-out infinite alternate}@keyframes rfWarn{to{box-shadow:0 3px 0 #000,0 0 16px #ef4444}}
.rf-int.rf-i-safe{background:#0c2a3a;color:#7dd3fc;animation:none}
.rf-mod{background:#3a1220;border:2px solid #000;color:#fecaca;border-radius:10px;padding:5px 8px;font-size:12px;line-height:1.3;box-shadow:0 3px 0 rgba(0,0,0,.6)}.rf-mod b{color:#fff}
.rf-score{display:grid;grid-template-columns:1fr auto 1fr auto 1.15fr;align-items:center;gap:5px 5px;padding:6px 8px 7px;position:relative}
.rf-hn{grid-column:1/-1;text-align:center;font:700 17px/1.1 RfPix,var(--bf);min-height:19px;padding:0 34px}.rf-hn small{color:#c9c2b4;font-weight:400;margin-left:6px;font-size:13px}
.rf-ch,.rf-mu,.rf-dm{border-radius:11px;padding:5px 3px;text-align:center;font:800 25px/1.12 var(--bf);border:2px solid #000;text-shadow:0 2px 0 rgba(0,0,0,.45);transition:transform .09s;white-space:nowrap;overflow:hidden;min-width:0}
.rf-dm{background:linear-gradient(180deg,#f59e0b,#b45309);box-shadow:inset 0 -4px 0 #7c2d12,0 3px 0 #000}.rf-dm.rf-charge{animation:rfCharge .34s ease-in forwards}@keyframes rfCharge{to{transform:scale(1.2);box-shadow:inset 0 -4px 0 #7c2d12,0 3px 0 #000,0 0 22px #fde047}}
.rf-ch{background:#0f766e;box-shadow:inset 0 -4px 0 #134e4a,0 3px 0 #000}.rf-mu{background:#7e22ce;box-shadow:inset 0 -4px 0 #3b0764,0 3px 0 #000}
.rf-x{font:900 22px RfPix,var(--bf);color:#fde68a;text-shadow:0 2px 0 #000}.rf-bump{transform:scale(var(--bs,1.16)) rotate(var(--br,0deg))}
.rf-tot{grid-column:1/-1;text-align:center;font:700 13px RfPix,var(--bf);color:#e7e2d6;min-height:22px;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}
.rf-minib{position:absolute;right:6px;top:3px;width:26px;height:24px;border-radius:8px;border:2px solid #000;background:#2a2533;color:#e7e2d6;display:grid;place-items:center;padding:0}
.rf-reso{display:inline-flex;align-items:center;gap:4px;border:2px solid var(--ec,#fff);color:var(--ec,#fff);background:#111;border-radius:8px;padding:1px 7px;font:700 12.5px RfPix,var(--bf);white-space:nowrap}.rf-reso.rf-no{opacity:.55;border-style:dashed}
.rf-wkx{background:#fde047;color:#111;border-radius:6px;padding:0 5px;font:700 12.5px RfPix,var(--bf)}
.rf-mid{flex:1;min-height:96px;display:flex;align-items:stretch;gap:6px;position:relative}
.rf-table{flex:1;display:grid;place-items:center;min-width:0}
.rf-hint{color:#c9c2b4;font-size:13px;text-align:center;padding:0 8px;text-shadow:0 1px 2px #000;line-height:1.35;display:flex;flex-direction:column;gap:8px;align-items:center}
.rf-pile{flex:none;align-self:flex-end;width:56px;background:none;border:0;padding:0 6px 2px 0;color:#e7e2d6;display:flex;flex-direction:column;align-items:center;gap:5px}
.rf-pb{width:42px;height:59px;border-radius:6px;border:2px solid #000;background:url(assets/rf/back.webp) center/78% no-repeat,repeating-linear-gradient(45deg,#3b2a55 0 6px,#241a36 6px 12px);box-shadow:3px 3px 0 -1px #2b2040,3px 3px 0 1px #000,6px 6px 0 -1px #2b2040,6px 6px 0 1px #000}
.rf-pile small{font:700 12px RfPix,var(--bf);padding-left:6px}
.rf-hero{display:flex;align-items:center;gap:7px}
.rf-av{width:38px;height:38px;border-radius:50%;border:2px solid #000;background:#1a1621;flex:none;box-shadow:0 2px 0 #000;display:grid;place-items:center;color:#fde68a;overflow:hidden;padding:0}.rf-av img{width:100%;height:100%;object-fit:cover}.rf-av{position:relative}.rf-av img.rf-hf{position:absolute;left:50%;top:-4%;width:230%;height:auto;max-width:none;transform:translateX(-50%)}
.rf-pfam{width:24px;height:24px;border-radius:50%;object-fit:cover;border:1.5px solid #000;background:#111;flex:none}
.rf-heroimg{width:64px;height:96px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 6px #000)}
.rf-hbw{flex:1;position:relative;min-width:0}.rf-hbw .rf-bar{height:24px;border-radius:9px}
.rf-hb .rf-fill{background:linear-gradient(180deg,#4ade80,#15803d)}.rf-hb.rf-low .rf-fill{background:linear-gradient(180deg,#f87171,#b91c1c)}.rf-hb .rf-ghost{background:#fca5a5}
.rf-hpn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:5px;font:700 14px RfPix,var(--bf);text-shadow:0 1px 2px #000,0 0 3px #000;pointer-events:none}
.rf-keep{display:inline-grid}.rf-keep>*{grid-area:1/1}.rf-keep>i{font-style:normal;visibility:hidden;pointer-events:none}.rf-kc{justify-items:center}
.rf-par{flex:none;min-height:38px;border-radius:11px;border:2px solid #000;background:#2a2533;color:#e7e2d6;font:700 13px RfPix,var(--bf);display:flex;align-items:center;gap:5px;padding:0 9px;box-shadow:0 3px 0 #000}
.rf-par.rf-on{background:linear-gradient(180deg,#38bdf8,#0369a1);color:#fff;animation:rfPulse .8s ease-in-out infinite alternate}@keyframes rfPulse{to{box-shadow:0 3px 0 #000,0 0 14px #38bdf8}}
.rf-par:disabled{opacity:.4}
.rf-hand{position:relative;height:calc(var(--cw,62px) * 1.4 + 40px);flex:none}
.rf-btns{display:flex;gap:7px;align-items:stretch}
.rf-btn{flex:1;min-height:52px;border-radius:13px;border:2px solid #000;background:#2a2533;color:#fff;font:700 17px RfPix,var(--bf);display:flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;box-shadow:0 4px 0 #000;transition:transform .06s,box-shadow .06s;text-shadow:0 2px 0 rgba(0,0,0,.4);min-width:0}
.rf-btn:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 #000}
.rf-btn.rf-col{flex-direction:column;gap:1px;line-height:1.1}.rf-btn small{font:600 12px/1.1 var(--bf);opacity:.92}
.rf-s-fight .rf-btn.rf-col small{font:800 13px/1.15 var(--bf);opacity:1;color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.6)}.rf-s-fight .rf-btn.rf-col:disabled{opacity:1;background:#34303d;color:#8d8799;text-shadow:none;box-shadow:0 4px 0 #000}.rf-s-fight .rf-btn.rf-col:disabled small{color:#e7e2d6}
.rf-pri{background:linear-gradient(180deg,#3b82f6,#1d4ed8)}.rf-red{background:linear-gradient(180deg,#f43f5e,#be123c)}.rf-sto{background:linear-gradient(180deg,#8b5cf6,#5b21b6)}.rf-gld{background:linear-gradient(180deg,#eab308,#a16207)}.rf-grn{background:linear-gradient(180deg,#22c55e,#15803d)}
.rf-btn:disabled{opacity:.38}.rf-btn.rf-sm{min-height:36px;font-size:13.5px;flex:0 0 auto;padding:0 10px}.rf-btn.rf-ping{animation:rfPing .7s ease-in-out infinite alternate}@keyframes rfPing{to{box-shadow:0 4px 0 #000,0 0 18px #fde047;transform:scale(1.02)}}
.rf-sortb{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:10.5px;color:#c9c2b4;font-weight:800}
.rf-sortb div{display:flex;gap:4px}.rf-sortb button{min-height:30px;border-radius:9px;border:2px solid #000;background:#2a2533;color:#e7e2d6;font:700 12px RfPix,var(--bf);padding:0 7px;box-shadow:0 2px 0 #000}.rf-sortb button.rf-on{background:#b45309;color:#fff}
.rf-why{text-align:center;color:#fca5a5;font-size:12px;min-height:15px;font-weight:700;text-shadow:0 1px 2px #000}
.rf-lab{position:absolute;transform:translate(-50%,-50%);font:700 19px/1.15 RfPix,var(--bf);padding:2px 8px;border-radius:8px;border:2px solid #000;color:#fff;white-space:nowrap;animation:rfLab .9s cubic-bezier(.2,.9,.3,1) forwards;box-shadow:0 3px 0 rgba(0,0,0,.6);text-shadow:0 1px 0 rgba(0,0,0,.5);text-align:center}
@keyframes rfLab{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}16%{transform:translate(-50%,-50%) scale(1.22);opacity:1}30%{transform:translate(-50%,-50%) scale(1)}78%{opacity:1}100%{transform:translate(-50%,calc(-50% + var(--dy,-30px))) scale(.96);opacity:0}}
.rf-l-ch{background:#0f766e}.rf-l-mu{background:#7e22ce}.rf-l-xm{background:#7e22ce;font-size:26px;border-color:#fde047;box-shadow:0 0 14px #c084fc}.rf-l-go{background:#7a4d06;color:#fde047}.rf-l-x{background:#3f3a45;color:#e7e5e4;font-size:15px}.rf-l-ag{background:#7c3aed}
.rf-l-dm,.rf-l-hu{background:none;border:0;box-shadow:none;font-size:44px;color:#fff;text-shadow:0 3px 0 #000,0 0 18px #f59e0b}.rf-l-hu{font-size:36px;color:#fca5a5;text-shadow:0 3px 0 #000,0 0 14px #ef4444}
.rf-l-hl{background:#15803d}.rf-l-el{background:#111;border-color:var(--lc,#fff);color:var(--lc,#fff)}.rf-l-big{font-size:26px;background:#111;border-color:#fde047;color:#fde047;padding:6px 14px;white-space:normal;max-width:88vw}
.rf-note{position:fixed;left:50%;top:34%;z-index:9800;pointer-events:none;white-space:normal;width:max-content;max-width:88vw;animation-name:rfNote}
@keyframes rfNote{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}16%{transform:translate(-50%,-50%) scale(var(--ov,1.22));opacity:1}30%{transform:translate(-50%,-50%) scale(1)}78%{opacity:1}100%{transform:translate(-50%,calc(-50% + var(--dy,-30px))) scale(.96);opacity:0}}
.rf-l-tip{font:600 12.5px/1.35 inherit;background:#111;border-color:#fde68a;color:#f4f1ea;white-space:normal;width:max-content;max-width:230px;padding:6px 9px}
.rf-l-lvl{display:flex;flex-direction:column;gap:3px;align-items:center;background:#0f172a;border-color:#22d3ee;padding:10px 18px;font-size:24px}.rf-l-lvl span{font-size:15px;color:#a5f3fc}.rf-l-lvl i{font-style:normal;font-size:17px}.rf-l-lvl .c{color:#5eead4}.rf-l-lvl .m{color:#d8b4fe}
.rf-card2{background:rgba(16,14,22,.86);border:2px solid #000;border-radius:14px;padding:11px;box-shadow:0 4px 0 rgba(0,0,0,.6),inset 0 0 0 1px rgba(214,170,98,.14)}
.rf-card2 h3{margin:0 0 8px;font:700 15px RfPix,var(--bf);color:#fde68a;letter-spacing:.4px;text-transform:uppercase}.rf-card2 p{margin:0;color:#d6cfc1;line-height:1.45;font-size:13.5px}
.rf-title{text-align:center;padding:6px 0}.rf-title b{display:block;font:700 34px/1.05 RfPix,var(--bf);text-shadow:0 0 20px rgba(225,29,72,.6),0 3px 0 #000;animation:rfTitle 3s ease-in-out infinite}@keyframes rfTitle{50%{transform:scale(1.03) rotate(-.6deg)}}.rf-title small{color:#d6cfc1;text-shadow:0 1px 2px #000}
.rf-rst{display:flex;align-items:flex-start;padding:2px 0}.rf-rst span{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;position:relative;color:#8f8798}.rf-rst span+span::before{content:'';position:absolute;top:12px;right:calc(50% + 16px);left:calc(-50% + 16px);height:2px;background:#4a4354}.rf-rst i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#17141f;border:2px solid #4a4354}.rf-rst small{font-size:11px;line-height:1.1;white-space:nowrap;text-shadow:0 1px 2px #000}.rf-rst .on{color:#fde68a}.rf-rst .on i{border-color:#fbbf24;background:#4a2f0a;box-shadow:0 0 12px rgba(251,191,36,.6)}.rf-rst .on small{font-weight:800}.rf-rst .dn{color:#86efac}.rf-rst .dn i{border-color:#22c55e;background:#0f2e1b}.rf-rst .dn::before,.rf-rst .on::before{background:#22c55e!important}
.rf-colA .rf-rst span:not(.on) small{display:none}
.rf-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.rf-stats div{background:rgba(16,14,22,.86);border:2px solid #000;border-radius:13px;padding:9px 4px;text-align:center;box-shadow:0 3px 0 #000}.rf-stats b{display:block;font:700 22px RfPix,var(--bf)}.rf-stats small{color:#c9c2b4;font-size:11px}
.rf-shop{display:grid;grid-template-columns:repeat(var(--n,2),minmax(0,1fr));gap:7px}
.rf-it{background:#1a1621;border:2px solid var(--rc,#3a3442);border-radius:13px;padding:9px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;color:#f4f1ea;box-shadow:0 4px 0 #000;transition:transform .08s;min-width:0}
.rf-it:active:not(:disabled){transform:translateY(3px)}.rf-it.rf-lifted{opacity:.28;transform:none}
.rf-stage>.rf-ghostit,.rf-stage>.rf-dz{pointer-events:none}.rf-ghostit{display:grid;place-items:center;filter:drop-shadow(0 12px 9px rgba(0,0,0,.65))}
.rf-dz{display:flex;align-items:center;justify-content:center;gap:7px;border-radius:14px;border:2px solid #000;background:rgba(21,128,61,.95);color:#fff;font:700 17px RfPix,var(--bf);box-shadow:0 3px 0 #000,inset 0 0 0 2px rgba(255,255,255,.28);text-shadow:0 2px 0 rgba(0,0,0,.45);padding:0 8px;text-align:center;line-height:1.1}
.rf-dz.rf-over{background:#16a34a;box-shadow:0 3px 0 #000,inset 0 0 0 3px #fff,0 0 20px #4ade80}.rf-dz.rf-no{background:rgba(127,29,29,.95)}
.rf-dz.rf-sell{background:rgba(84,52,8,.94);color:#fde68a;box-shadow:0 3px 0 #000,inset 0 0 0 2px rgba(253,224,71,.3)}.rf-dz.rf-sell b{display:inline-flex;align-items:center;gap:4px;color:#fde047}.rf-dz.rf-sell svg{flex:none}
.rf-dz.rf-sell.rf-over{background:#b45309;color:#fff;box-shadow:0 3px 0 #000,inset 0 0 0 3px #fde047,0 0 20px #f59e0b}.rf-dz.rf-no.rf-over{background:#b91c1c;box-shadow:0 3px 0 #000,inset 0 0 0 3px #fff,0 0 20px #ef4444}
.rf-tip,.rf-card2 p.rf-tip{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:13px;color:#b9b3a6;font-size:12px;font-weight:700;text-align:center}.rf-it.rf-on{box-shadow:0 0 0 3px #fde68a,0 4px 0 #000;transform:translateY(-4px)}
.rf-it b{font-size:13.5px;line-height:1.2}.rf-it em{font-style:normal;font-size:11px;font-weight:800;color:var(--rc)}.rf-it small{color:#cfc8ba;font-size:12px;line-height:1.3}
.rf-price{display:flex;align-items:center;gap:4px;color:#fde047;font:700 16px RfPix,var(--bf)}.rf-shop .rf-it>.rf-price{margin-top:auto}.rf-it.rf-sold{opacity:.3}.rf-free{color:#4ade80}
.rf-pk{border-radius:12px;display:grid;place-items:center;color:#fff;background:linear-gradient(160deg,var(--pa),var(--pb));box-shadow:inset 0 0 0 2px rgba(255,255,255,.25),0 3px 0 #000;width:56px;height:56px;flex:none;border:2px solid #000}
.rf-pi{position:relative;overflow:hidden;background:#16131b}.rf-pi>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.rf-tgi{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:none;display:block;box-shadow:0 2px 0 rgba(0,0,0,.8);pointer-events:none}.rf-tg1{width:18px;height:18px;box-shadow:none}.rf-tg2{width:24px;height:24px}.rf-tg3{width:40px;height:40px}
.rf-pl{display:flex;align-items:center;gap:9px}.rf-pl>span{flex:1;min-width:0}.rf-pl>img:not(.rf-tgi){width:40px;height:40px;border-radius:9px;border:2px solid #000;object-fit:cover;flex:none;pointer-events:none}
.rf-note>img{display:block;width:64px;height:64px;margin:3px auto 7px;border-radius:14px;border:2px solid #000;object-fit:cover;box-shadow:0 3px 0 rgba(0,0,0,.7)}.rf-note>img.rf-tgi{border-radius:50%;border:0}
.rf-stage>.rf-pkfx{pointer-events:none;border-radius:20px;box-shadow:0 0 0 2px rgba(253,224,71,.85),0 0 26px rgba(253,224,71,.55),0 10px 14px rgba(0,0,0,.6)}
.rf-deal>.rf-it{animation:rfDeal .34s cubic-bezier(.2,1.4,.4,1) .2s backwards}.rf-deal>.rf-it:nth-child(2){animation-delay:.29s}.rf-deal>.rf-it:nth-child(3){animation-delay:.38s}.rf-deal>.rf-it:nth-child(4){animation-delay:.47s}.rf-deal>.rf-it:nth-child(5){animation-delay:.56s}
@keyframes rfDeal{from{opacity:0;transform:translateY(14px) scale(.8)}}
.rf-line{display:flex;align-items:center;gap:10px}.rf-line>div{flex:1;min-width:0}.rf-line b{font-size:14px}
.rf-tally{display:flex;flex-direction:column;gap:6px;font-weight:700}.rf-tr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px dashed #3a3442;padding-bottom:5px;opacity:0;transform:translateX(-14px);transition:opacity .2s,transform .2s}.rf-tr.rf-in{opacity:1;transform:none}
.rf-tr b{color:#fde047;font:700 18px RfPix,var(--bf)}.rf-tr.rf-hl b{color:#4ade80}
.rf-pop{position:fixed;inset:0;z-index:9700;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center}
.rf-sheet{width:100%;max-width:640px;background:#16131b;border:2px solid #000;border-bottom:0;border-radius:20px 20px 0 0;display:flex;flex-direction:column;max-height:min(88%,calc(100% - var(--sat) - 10px));animation:rfSheet .2s ease-out;box-shadow:inset 0 0 0 1px rgba(214,170,98,.16);will-change:transform}@keyframes rfSheet{from{transform:translateY(40px)}}
.rf-still .rf-sheet{animation:none}
.rf-sheet .rf-card{perspective:none}.rf-sheet .rf-cf{transform:none;transition:none;box-shadow:0 .4em 0 rgba(0,0,0,.5)}
.rf-lnk{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:6px 2px;background:none;border:0;color:#a39d90;font:700 12.5px var(--bf);text-decoration:underline}
.rf-log{margin:0;padding:9px;border-radius:9px;background:#0d0b12;border:1px solid #2a2430;color:#cfc8ba;font:11px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;-webkit-user-select:text;user-select:text;min-height:60px}
.rf-shb{overflow-y:auto;padding:16px 16px 6px;display:flex;flex-direction:column;gap:10px;min-height:0;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.rf-shf{padding:8px 16px calc(var(--sab) + 14px);display:flex;flex-direction:column;gap:8px;flex:none}
.rf-sheet h2{margin:0;font:700 21px RfPix,var(--bf)}
.rf-pop.rf-bub{background:none;display:block;pointer-events:none}.rf-pop.rf-bub .rf-bubble{pointer-events:auto}
.rf-sheet.rf-bubble{position:absolute;left:8px;top:40%;width:min(296px,calc(100% - 16px));max-width:296px;max-height:none;border:2px solid #000;border-radius:15px;background:#2b2733;box-shadow:0 5px 0 rgba(0,0,0,.65),0 0 0 2px rgba(214,170,98,.4),0 0 26px rgba(0,0,0,.6);animation:rfBub .14s ease-out}
@keyframes rfBub{from{transform:scale(.88)}}
.rf-bubble .rf-shb{padding:8px 8px 7px;gap:7px;align-items:center;overflow:visible}.rf-bubble h2{font-size:18px;text-align:center;color:#fff;line-height:1.1}
.rf-bd{align-self:stretch;background:#efe6d0;color:#2a2430;border-radius:10px;padding:8px 10px;font-size:14.5px;line-height:1.35;text-align:center;font-weight:700;box-shadow:inset 0 -3px 0 rgba(0,0,0,.16)}
.rf-bd small{display:block;color:#6b6472;margin-top:4px;font-size:12.5px}
.rf-kwc{color:#1d4ed8}.rf-km{color:#dc2626}.rf-kx{background:#dc2626;color:#fff;border-radius:5px;padding:0 4px}.rf-kg{color:#b45309}.rf-kh{color:#15803d}
.rf-rar{border-radius:8px;padding:2px 13px;font:700 13px RfPix,var(--bf);color:#fff;border:2px solid #000;box-shadow:0 2px 0 #000;text-shadow:0 1px 0 rgba(0,0,0,.5)}
.rf-bubble .rf-shf{padding:0 8px 8px}.rf-bubble .rf-btn{min-height:44px;font-size:15px}.rf-bubble .rf-warn{margin:0;font-size:12.5px}
.rf-bnote{margin:0;font-size:12px;line-height:1.3;color:#b9b3a6;text-align:center}.rf-bnote.rf-bad{color:#fca5a5;font-weight:700}
.rf-bar1{position:relative;z-index:1;margin-bottom:9px}.rf-cnt{position:absolute;left:10px;bottom:-16px;z-index:3;font:700 10.5px RfPix,var(--bf);color:#d6cfc1;background:#16131b;border:1.5px solid #000;border-radius:6px;padding:0 5px;line-height:13px;pointer-events:none}.rf-cnt.rf-cntr{left:auto;right:10px}
.rf-shop{padding-top:11px}.rf-shop .rf-it{position:relative;padding-top:13px}.rf-shop .rf-it>.rf-price{position:absolute;top:-13px;left:50%;transform:translateX(-50%);margin:0;background:#16131b;border:2px solid #000;border-radius:9px;padding:0 9px;line-height:20px;font-size:15px;white-space:nowrap;box-shadow:0 2px 0 #000}
.rf-dkn{font-size:13px}.rf-drk{display:grid;grid-template-columns:repeat(13,1fr);gap:3px}.rf-drk i{font-style:normal;display:flex;flex-direction:column;align-items:center;background:#1f1b27;border:1.5px solid #000;border-radius:6px;padding:2px 0;font:700 12px RfPix,var(--bf);color:#fde68a;min-width:0}.rf-drk i b{color:#d6cfc1;font-size:10.5px}.rf-drk i.rf-z{opacity:.4}
.rf-drk.rf-drg{grid-template-columns:repeat(3,1fr)}.rf-drk.rf-drg i{flex-direction:row;justify-content:center;gap:6px;padding:3px 0}.rf-drk.rf-drg i b{font-size:11.5px}.rf-sheet h4{margin:4px 0 0;font:700 15px RfPix,var(--bf);color:#fde68a}.rf-sheet p{margin:0;color:#d6cfc1;line-height:1.45;font-size:14px}.rf-sheet p.rf-dimt{color:#a39d90;font-size:12.5px}
.rf-row{display:flex;align-items:center;gap:11px}.rf-row>div{flex:1;min-width:0}
.rf-tbl{width:100%;border-collapse:collapse;font-size:13.5px}.rf-tbl td{padding:6px 4px;border-bottom:1px solid #2a2430}.rf-tbl td:nth-child(2){text-align:center;color:#b9b3a6}.rf-tbl .rf-c{color:#7cb7ff;font-weight:900;text-align:right;font-family:RfPix,var(--bf)}.rf-tbl .rf-m{color:#ff8080;font-weight:900;font-family:RfPix,var(--bf)}
.rf-deck{display:flex;flex-direction:column;gap:9px}.rf-drow{display:flex;align-items:center;gap:8px}.rf-drow>i{flex:none;width:44px;display:flex;flex-direction:column;align-items:center;gap:1px;font:700 12px RfPix,var(--bf);font-style:normal}
.rf-dfan{flex:1;display:flex;min-width:0;padding-right:calc(var(--cw) - var(--st))}.rf-dfan .rf-card{margin-right:calc(var(--st) - var(--cw))}.rf-dfan .rf-card{isolation:isolate}.rf-dfan .rf-card.rf-gone{filter:brightness(.3) saturate(.5)}
.rf-alb{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px}.rf-alb .rf-rune{--rs:100%;width:100%;height:auto;aspect-ratio:1}.rf-alb .rf-rune.rf-on .rf-rt{box-shadow:0 0 0 3px #fde68a}
.rf-adet{position:sticky;top:-16px;z-index:2;background:#16131b;padding:10px 0 8px;border-bottom:2px solid #000;margin-top:-6px;min-height:84px;display:flex;align-items:center}
.rf-seg.rf-pots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.rf-seg.rf-pots button{min-width:0;font-size:11px;min-height:36px;padding:2px 3px;line-height:1.15;white-space:normal;overflow-wrap:anywhere}.rf-seg{display:flex;gap:5px}.rf-seg button{flex:1;min-height:38px;border:2px solid #000;border-radius:10px;background:#2a2533;color:#fff;font:700 14px RfPix,var(--bf);box-shadow:0 3px 0 #000}.rf-seg button.rf-on{background:linear-gradient(180deg,#eab308,#a16207)}.rf-seg button:disabled{opacity:.35}.rf-seg3{flex-wrap:wrap}.rf-seg3 button{flex:1 1 30%}
.rf-sw{display:flex;flex:none;align-items:center;gap:12px;width:100%;min-height:52px;margin-top:4px;padding:8px 11px;border:2px solid #000;border-radius:12px;background:#241f2c;color:#f4f1ea;text-align:left;box-shadow:0 3px 0 #000}
.rf-sw>span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.rf-sw b{font-size:14.5px}.rf-sw small{font-weight:600;font-size:12.5px;line-height:1.3;color:#c9c2b4}
.rf-sw>i{flex:none;position:relative;width:46px;height:26px;border-radius:13px;border:2px solid #000;background:#4a4356;transition:background .15s}
.rf-sw>i:after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#f4f1ea;box-shadow:0 1px 0 rgba(0,0,0,.55);transition:transform .15s}
.rf-sw.rf-on>i{background:linear-gradient(180deg,#eab308,#a16207)}.rf-sw.rf-on>i:after{transform:translateX(20px)}
.rf-blinds{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;flex:1;min-height:0;align-content:center;align-items:start}
.rf-bl{background:rgba(16,14,22,.88);border:2px solid #000;border-radius:14px;padding:8px 5px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;box-shadow:0 4px 0 #000;opacity:.6;transition:transform .2s;min-width:0}
.rf-bl.rf-now{opacity:1;border-color:var(--bc,#fde68a);transform:translateY(-6px);box-shadow:0 0 0 2px var(--bc,#fde68a),0 8px 0 #000}.rf-bl.rf-done{opacity:.35;filter:grayscale(1)}
.rf-bl>img{width:60px;height:60px;object-fit:contain;filter:drop-shadow(0 4px 6px #000)}.rf-bl>b{font-size:13px;line-height:1.15}.rf-hpv{font:700 19px RfPix,var(--bf);color:#fca5a5}
.rf-bl small{font-size:11px;color:#c9c2b4;line-height:1.3}.rf-bl .rf-btn{min-height:38px;font-size:14px;width:100%;flex:none}.rf-bst{display:flex;gap:8px;align-items:center;justify-content:center;font:700 13px RfPix,var(--bf)}.rf-bst span{display:inline-flex;align-items:center;gap:3px}
.rf-tagc{display:flex;flex-direction:column;align-items:center;gap:3px;border:2px dashed #6b5e7a;border-radius:10px;padding:5px 3px;width:100%;color:#fde68a;background:none}.rf-tagc small{color:#d6cfc1}
.rf-biome{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;font-size:12.5px;font-weight:800;text-shadow:0 1px 2px #000}
.rf-decks{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px;scroll-snap-type:x mandatory;touch-action:pan-x pan-y}
.rf-dk{flex:0 0 128px;scroll-snap-align:center;background:#1a1621;border:2px solid #000;border-radius:13px;padding:9px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;color:#f4f1ea;box-shadow:0 4px 0 #000}
.rf-dk.rf-on{border-color:#fde68a;box-shadow:0 0 0 2px #fde68a,0 4px 0 #000}.rf-dk.rf-lock{opacity:.55}.rf-dk b{font-size:13px}.rf-dk small{font-size:11px;color:#c9c2b4;line-height:1.3}
.rf-back{position:relative;width:52px;height:72px;border-radius:7px;border:2px solid #000;background:url(assets/rf/back.webp) center/90% no-repeat,repeating-linear-gradient(45deg,var(--b1) 0 6px,var(--b2) 6px 12px);display:grid;place-items:center;color:#fff;box-shadow:0 3px 0 #000}
.rf-won{position:absolute;right:-6px;top:-6px;width:24px;height:24px;border-radius:50%;background:#16131b;border:2px solid #000;display:grid;place-items:center;color:#fde68a}
.rf-info{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.rf-info>*{background:#1a1621;border:2px solid #000;border-radius:9px;padding:5px 9px;display:flex;align-items:center;gap:5px;color:#e7e2d6;font-weight:800;font-size:12.5px;box-shadow:0 2px 0 #000}
.rf-opts{display:flex;gap:7px;justify-content:center;align-items:stretch}.rf-opts .rf-it{flex:1;max-width:150px;padding:8px 5px}.rf-opts .rf-pk{width:68px;height:68px}.rf-opts .rf-rune{--rs:68px}.rf-opts .rf-card{--cw:clamp(58px,21vw,96px)}
.rf-pdet{min-height:74px;display:flex;flex-direction:column;gap:5px;justify-content:center}.rf-pdet b{font-size:14.5px}
.rf-ph{flex:none;margin-top:26px}.rf-grow{flex:1;min-height:0}
@media (max-height:740px){.rf-fart{width:60px;height:60px}.rf-ch,.rf-mu,.rf-dm{font-size:22px;padding:4px 3px}.rf-btn{min-height:46px}.rf-mid{min-height:80px}.rf-wrap{gap:5px}.rf-bl>img{width:46px;height:46px}.rf-int{width:58px;min-height:56px}.rf-hn{font-size:15px}.rf-title b{font-size:28px}}
@media (max-height:640px){.rf-fart{width:52px;height:52px}.rf-mid{min-height:52px}.rf-pb{width:34px;height:48px}.rf-hbw .rf-bar{height:20px}.rf-av{width:32px;height:32px}.rf-foe{padding:5px 8px}.rf-score{padding:4px 8px 5px}.rf-tot{min-height:18px}.rf-opts .rf-pk{width:56px;height:56px}.rf-opts .rf-rune{--rs:56px}}
@media (max-height:600px){.rf-ch,.rf-mu,.rf-dm{font-size:19px;padding:3px}.rf-hn{font-size:14px;min-height:16px}.rf-mid{min-height:44px}.rf-btn{min-height:44px;font-size:15px}.rf-int{min-height:50px;width:54px}.rf-int b{font-size:17px;height:17px}.rf-int b.rf-b2{font-size:12.5px}.rf-int b.rf-b3{font-size:10.5px}.rf-wrap{gap:4px}}
/* ---------- Téléphone tenu de côté (12.225.0) : écran large et bas. Chaque écran passe en deux colonnes (split) : à gauche la barre du haut, le résumé et les boutons ; à droite les Runes et le reste. ---------- */
@media (orientation:landscape) and (max-height:560px){
.rf-wrap{max-width:none;flex-direction:row;gap:8px;padding:calc(var(--sat) + 6px) calc(var(--sar) + 10px) calc(var(--sab) + 6px) calc(var(--sal) + 10px)}
.rf-colA,.rf-colB{display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0}
.rf-colA{flex:none;width:clamp(236px,31%,310px)}.rf-colB{flex:1}
.rf-colA>*,.rf-colB>*{order:0!important}
.rf-colA>.rf-btns{margin-top:auto}
.rf-card2.rf-la{display:block!important}.rf-stats.rf-la{display:grid!important}.rf-s-hall .rf-scroll .rf-stats,.rf-s-hall .rf-hfull,.rf-s-shop .rf-nextc{display:none}
.rf-stats.rf-la{gap:5px}.rf-stats.rf-la div{padding:5px 2px}.rf-stats.rf-la b{font-size:18px}.rf-stats.rf-la small{font-size:10px;line-height:1.15;display:block}
.rf-hmini{padding:7px 9px}.rf-hmini .rf-heroimg{width:44px;height:66px}.rf-hmini p{font-size:12px;line-height:1.3}.rf-hmini p+p{margin-top:3px;color:#c9c2b4}
.rf-colA>.rf-card2.rf-la{flex:0 1 auto;min-height:0;overflow-y:auto;padding:8px 10px}.rf-colA>.rf-card2.rf-la h3{font-size:13px;margin-bottom:5px}
.rf-s-select .rf-top,.rf-s-win .rf-top,.rf-s-fail .rf-top,.rf-s-shop .rf-top,.rf-s-pack .rf-top,.rf-s-end .rf-top{flex-wrap:wrap;row-gap:5px}
.rf-s-select .rf-top .rf-tt,.rf-s-win .rf-top .rf-tt,.rf-s-fail .rf-top .rf-tt,.rf-s-shop .rf-top .rf-tt,.rf-s-pack .rf-top .rf-tt,.rf-s-end .rf-top .rf-tt{flex:1 1 calc(100% - 96px);order:1}
.rf-top .rf-ib[data-rf="info"],.rf-top .rf-ib[data-rf="help"]{order:2}.rf-top .rf-hpill,.rf-top .rf-gold{order:3}
.rf-colA .rf-title{margin:2px 0}.rf-colA .rf-title b{font-size:22px}.rf-colA .rf-title small{font-size:12.5px}
.rf-colA .rf-info{justify-content:flex-start}.rf-colA .rf-biome{justify-content:flex-start}
.rf-s-win .rf-colB,.rf-s-fail .rf-colB,.rf-s-end .rf-colB{overflow-y:auto}
.rf-s-hall .rf-top{flex-wrap:wrap;row-gap:4px}.rf-s-hall .rf-top .rf-tt{order:3;flex:1 1 100%}.rf-s-hall .rf-top .rf-ib[data-rf="opts"]{margin-left:0}.rf-s-hall .rf-top .rf-ib[data-rf="help"]{order:0}
.rf-s-hall .rf-colA .rf-btns.rf-two{flex-direction:row}.rf-s-hall .rf-colA .rf-btns.rf-two .rf-btn:first-child{flex:0 0 78px}.rf-s-hall .rf-colA .rf-btns.rf-two .rf-btn:last-child{flex:1}.rf-s-hall .rf-title{display:none}.rf-s-hall .rf-colA .rf-btns,.rf-s-shop .rf-colA .rf-btns,.rf-s-end .rf-colA .rf-btns{flex-direction:column}
.rf-s-hall .rf-colA .rf-btn,.rf-s-shop .rf-colA .rf-btn,.rf-s-end .rf-colA .rf-btn{flex:none;min-height:50px}.rf-s-pack .rf-colA .rf-btn{min-height:50px}
.rf-s-pack .rf-colA .rf-pdet{flex:1;min-height:0;overflow-y:auto;justify-content:flex-start;touch-action:pan-y}.rf-s-pack .rf-colA>.rf-btns{margin-top:0}.rf-s-win .rf-colA .rf-btn,.rf-s-fail .rf-colA .rf-btn{min-height:54px}
.rf-sgrid{grid-template-columns:minmax(0,var(--ni,3fr)) minmax(0,2fr) minmax(0,1fr);grid-template-areas:"a p v" "f f f";gap:6px}.rf-sgrid.rf-novo{grid-template-columns:minmax(0,3fr) minmax(0,2fr);grid-template-areas:"a p" "f f"}.rf-sgrid .rf-card2{padding:7px 8px}.rf-sgrid .rf-card2 h3{font-size:12.5px;margin-bottom:3px}.rf-sgrid .rf-tip{display:none}.rf-sgrid .rf-it .rf-pk,.rf-sgrid .rf-it .rf-rune{--rs:44px;width:44px;height:44px}.rf-sgrid .rf-it{padding:12px 3px 5px;gap:3px}.rf-sgrid .rf-it b{font-size:11.5px}.rf-sgrid .rf-it em{display:none}.rf-sgrid #rf-rest{padding:5px 9px}.rf-sgrid #rf-rest .rf-pk{width:38px;height:38px}
.rf-s-select .rf-blinds{align-content:start;align-items:stretch}.rf-s-select .rf-bl.rf-now{transform:none}.rf-s-select .rf-bl>img{width:48px;height:48px}.rf-s-select .rf-bl{padding:6px 5px;gap:3px}
.rf-s-pack .rf-opts .rf-it{padding:6px 5px}.rf-s-pack .rf-opts .rf-pk{width:56px;height:56px}.rf-s-pack .rf-opts .rf-rune{--rs:56px}.rf-s-pack .rf-ph{margin-top:auto}.rf-s-pack .rf-grow{display:none}
.rf-s-fight .rf-hero{margin-top:auto}.rf-s-fight .rf-colA>.rf-btns{margin-top:0}
.rf-s-fight .rf-t1{display:none}.rf-s-fight .rf-t2{display:block}.rf-s-fight .rf-top .rf-gold{order:1}
.rf-s-fight .rf-fn b{white-space:normal;line-height:1.12;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.rf-s-fight .rf-sortb>span{display:none}.rf-s-fight .rf-sortb div{flex-direction:column;gap:4px}
.rf-s-fight .rf-mid{min-height:0}
/* 12.247.0 : l'ennemi revient dans son cadre (grand portrait à gauche, nom et vie à côté, intention à droite, pastilles dessous) ; plus de portrait posé au milieu de la table */
.rf-s-fight .rf-hand{height:calc(var(--cw,62px) * 1.4 + 28px)}
.rf-s-fight .rf-colB>.rf-btns{flex:none;align-self:center;width:min(100%,430px);margin:0}.rf-s-fight .rf-colB>.rf-btns .rf-btn{min-height:46px;font-size:15px}.rf-s-fight .rf-colA>.rf-mod{font-size:11.5px;padding:4px 7px}
.rf-s-fight .rf-fart{width:80px;height:80px}.rf-s-fight .rf-foe{padding:5px 8px;gap:7px}.rf-s-fight .rf-fn{font-size:13.5px}.rf-s-fight .rf-fhp{font-size:16px}
.rf-s-fight .rf-foe{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:3px 7px;align-items:center}.rf-s-fight .rf-fi{display:contents}
.rf-s-fight .rf-fart{grid-area:1/1/3/2}.rf-s-fight .rf-fn{grid-area:1/2/2/3;align-self:end}.rf-s-fight .rf-fhp{grid-area:2/2/3/3;align-self:start}.rf-s-fight .rf-int{grid-area:1/3/3/4}.rf-s-fight .rf-fst{grid-area:3/1/4/4}
.rf-s-fight .rf-int{width:54px;min-height:50px}.rf-s-fight .rf-int b{font-size:17px;height:17px}.rf-s-fight .rf-int b.rf-b2{font-size:12.5px}.rf-s-fight .rf-int b.rf-b3{font-size:10.5px}
.rf-s-fight .rf-score{padding:4px 7px 5px}.rf-s-fight .rf-ch,.rf-s-fight .rf-mu,.rf-s-fight .rf-dm{font-size:20px;padding:3px}.rf-s-fight .rf-hn{font-size:14.5px;min-height:17px}.rf-s-fight .rf-tot{min-height:18px}
.rf-s-fight .rf-btn{min-height:60px;font-size:16px;padding:0 4px}.rf-s-fight .rf-btns{gap:6px}.rf-s-fight .rf-sortb button{padding:0 6px;font-size:11.5px;min-height:28px}
.rf-s-fight .rf-av{width:34px;height:34px}.rf-s-fight .rf-hbw .rf-bar{height:22px}.rf-s-fight .rf-par{min-height:36px;padding:0 7px}
.rf-sheet:not(.rf-bubble){max-width:none;width:calc(100% - var(--sal) - var(--sar) - 16px);max-height:calc(100% - var(--sat) - 4px);flex-direction:row;border-radius:16px 16px 0 0}
.rf-sheet:not(.rf-bubble) .rf-shb{flex:1;min-width:0;padding:10px 12px calc(var(--sab) + 8px);gap:7px}.rf-sheet:not(.rf-bubble) .rf-shf{width:150px;flex:none;justify-content:flex-end;padding:10px 12px calc(var(--sab) + 10px) 0}.rf-sheet:not(.rf-bubble) .rf-shf .rf-btns{flex-direction:column}.rf-sheet:not(.rf-bubble) .rf-shf .rf-btn{min-height:44px;flex:none}
.rf-sheet h2{font-size:18px}.rf-sheet .rf-tbl td{padding:2.5px 4px}.rf-sheet p{font-size:13px;line-height:1.34}
.rf-dk2{display:grid;grid-template-columns:232px minmax(0,1fr);gap:10px;align-items:start}.rf-dk2 .rf-drk{grid-template-columns:repeat(7,1fr)}.rf-dk2 .rf-drk.rf-drg{grid-template-columns:1fr}.rf-dk2 .rf-deck{gap:5px}.rf-dkl{display:flex;flex-direction:column;gap:6px}
.rf-s-hall .rf-seg3{flex-wrap:nowrap}.rf-s-hall .rf-seg3 button{flex:1 1 0;min-width:0;font-size:11px;padding:0 2px}.rf-s-hall .rf-dk{padding:6px;gap:4px}.rf-s-hall .rf-back{width:40px;height:56px}.rf-s-hall .rf-scroll .rf-card2{padding:8px 10px}.rf-s-hall .rf-scroll .rf-card2 h3{margin-bottom:4px}.rf-s-hall .rf-stkd{margin-top:4px;font-size:11.5px}.rf-s-hall .rf-decks{padding:2px 2px 4px}.rf-s-hall .rf-scroll{gap:4px}.rf-kv{grid-template-columns:repeat(6,1fr)}.rf-s-hall .rf-top .rf-ib[data-rf="album"]{margin-left:auto}
}
/* petits téléphones : on retire les notes pour que rien ne défile */
@media (orientation:landscape) and (max-height:375px){.rf-hmini p+p+p{display:none}.rf-s-select .rf-colB{gap:2px}.rf-sheet .rf-dimt{display:none}.rf-sheet .rf-tbl td{padding:1px 4px}.rf-sheet h4{margin:2px 0}.rf-sheet .rf-shb{gap:5px}.rf-s-shop .rf-card2.rf-la p{display:none}.rf-kv i{padding:2px}}
@media (orientation:portrait) and (max-height:750px){.rf-s-hall .rf-title b{font-size:23px}.rf-s-hall .rf-scroll{gap:6px}}
/* paysage étroit : la colonne de gauche est à son minimum */
@media (orientation:landscape) and (max-height:560px) and (max-width:720px){
.rf-s-fight .rf-fst .rf-wk .rf-en{display:none}
}
/* paysage très bas : tout le combat doit tenir à gauche. Classe rf-lh posée par setCw() quand la hauteur vraiment libre (écran moins barre d'état et barre de gestes) passe sous 362 px :
   une règle @media ne voit pas ces zones, et sur un téléphone où l'appli passe sous la barre d'état les boutons du bas sortaient de l'écran (12.229.0). */
.rf-lh .rf-wrap{padding-top:calc(var(--sat) + 4px);padding-bottom:calc(var(--sab) + 4px)}.rf-lh .rf-colA,.rf-lh .rf-colB{gap:4px}
.rf-lh .rf-colA .rf-ib{width:34px;height:34px}
.rf-lh .rf-s-select .rf-tagc .rf-tgi{width:26px;height:26px}.rf-lh .rf-s-select .rf-tagc .rf-tg2{width:20px;height:20px}
.rf-lh .rf-s-fight .rf-fart{width:60px;height:60px}.rf-lh .rf-s-fight .rf-foe{padding:4px 7px;gap:2px 7px}.rf-lh .rf-s-fight .rf-fn{font-size:12.5px}
.rf-lh .rf-s-fight .rf-int{min-height:44px;gap:0;padding:2px}.rf-lh .rf-s-fight .rf-int svg{width:15px;height:15px}
.rf-lh .rf-s-fight .rf-score{padding:3px 6px 4px;gap:3px 4px}.rf-lh .rf-s-fight .rf-ch,.rf-lh .rf-s-fight .rf-mu,.rf-lh .rf-s-fight .rf-dm{font-size:17px;padding:2px}.rf-lh .rf-s-fight .rf-hn{font-size:13px;min-height:15px}.rf-lh .rf-s-fight .rf-tot{min-height:16px}
.rf-lh .rf-s-fight .rf-colA>*{flex-shrink:0}.rf-lh .rf-s-fight .rf-colA>.rf-btns{flex:0 1 60px;min-height:46px}.rf-lh .rf-s-fight .rf-btn{min-height:0;font-size:14.5px}.rf-lh .rf-s-fight .rf-sortb button{min-height:21px;font-size:10.5px}.rf-lh .rf-s-fight .rf-sortb div{gap:3px}
.rf-lh .rf-s-fight .rf-av{width:30px;height:30px}.rf-lh .rf-s-fight .rf-hbw .rf-bar{height:20px}.rf-lh .rf-s-fight .rf-par{min-height:32px}
.rf-warm .rf-cf{background:linear-gradient(165deg,#4b5563,#1f2937 55%,#111827);color:#fbbf24;border-color:#0b0d12}.rf-warm .rf-wn{font:800 1.75em/1.05 RfPix,var(--bf);letter-spacing:0;color:#fde68a;top:.3em;left:.34em}.rf-warm .rf-cc svg{fill-opacity:.2;translate:0 .3em}
.rf-war .rf-cf{color:#93c5fd}.rf-war .rf-wn{color:#bfdbfe}.rf-armb.rf-armr{background:#1e40af}.rf-armb .rf-aba{background:#1e40af;border-radius:.5em;padding:0 .12em;display:flex;align-items:center}.rf-armb>span{display:flex;align-items:center;gap:.1em}
.rf-ahint{color:#fde68a}.rf-ahint b{color:#fff}
.rf-lab{scale:var(--ls,1)}.rf-stage .rf-sp.rf-trig{filter:brightness(1.5) drop-shadow(0 0 6px #fff);translate:0 -7px}.rf-stage .rf-sp.rf-trig2{filter:brightness(1.7) drop-shadow(0 0 9px #fde047);translate:0 -14px}
.rf-fart.rf-qk{animation:rfQk .16s linear}.rf-fart.rf-qk2{animation:rfQk .16s linear;filter:brightness(1.5)}@keyframes rfQk{25%{translate:calc(var(--qk,2px) * -1) 0}75%{translate:var(--qk,2px) 0}}
.rf-fart.rf-doom{animation:rfDoom .5s ease-out}@keyframes rfDoom{0%{filter:brightness(3.4) drop-shadow(0 0 12px #fde047);scale:1.12}100%{filter:none;scale:1}}
.rf-glowd{box-shadow:0 0 0 3px #fde68a,0 0 22px #fbbf24!important;filter:brightness(1.25)}.rf-labout{animation:rfLabOut .1s linear forwards!important}@keyframes rfLabOut{to{opacity:0}}.rf-btn.rf-cashp{animation:rfCashP .6s cubic-bezier(.2,1.5,.4,1)}@keyframes rfCashP{0%{transform:scale(1)}22%{transform:scale(1.13);box-shadow:0 4px 0 #000,0 0 0 4px #fde68a,0 0 28px #fbbf24}48%{transform:scale(.97)}72%{transform:scale(1.06);box-shadow:0 4px 0 #000,0 0 20px #fde047}100%{transform:scale(1)}}.rf-lockd{animation:rfLockd .26s cubic-bezier(.2,1.6,.4,1)}@keyframes rfLockd{0%{transform:scale(1.28)}60%{transform:scale(.94)}100%{transform:scale(1)}}
.rf-armb{position:absolute;left:-.35em;top:-1.35em;z-index:3;display:flex;align-items:center;gap:.12em;font:800 1.75em/1 RfPix,var(--bf);background:#9a3412;color:#fff;border:.14em solid #000;border-radius:.6em;padding:.16em .3em;pointer-events:none;box-shadow:0 .15em 0 rgba(0,0,0,.5)}.rf-armb svg{width:1.15em;height:1.15em}.rf-armb b{font-weight:800}
.rf-drk .rf-dka b{color:#fbbf24}.rf-drk.rf-drg.rf-drg4{grid-template-columns:repeat(4,1fr)}.rf-drk.rf-drg4 i{gap:4px}@media (orientation:landscape) and (max-height:560px){.rf-drk.rf-drg.rf-drg4{grid-template-columns:1fr 1fr}}.rf-bpass .rf-bubble{pointer-events:none}
/* 12.240.0 : les cartes dessinées (images du propriétaire, assets/rf/cards/) : le fond porte le cadre et le symbole de l'élément, le jeu n'écrit que la valeur. Une amélioration ou une édition est une teinte par-dessus l'image. */
.rf-su-f{--ci:url(assets/rf/cards/f.webp);--rk:#ffb07a}.rf-su-g{--ci:url(assets/rf/cards/g.webp);--rk:#a9defb}.rf-su-e{--ci:url(assets/rf/cards/e.webp);--rk:#ffe07a}.rf-su-o{--ci:url(assets/rf/cards/o.webp);--rk:#d3b6ff}
.rf-card.rf-su .rf-cf{background-color:#17131c;background-image:var(--tint,linear-gradient(transparent,transparent)),var(--ci);background-size:cover;background-position:center;background-repeat:no-repeat;border-color:#0b0906;border-width:.14em;border-radius:.55em;color:var(--rk)}
.rf-card.rf-su .rf-cr{top:.5em;left:.62em;font-size:3em;text-shadow:0 .07em 0 #000,0 0 .3em rgba(0,0,0,.9),.05em 0 0 #000,-.05em 0 0 #000}
.rf-card.rf-su .rf-cc>svg{display:none}
.rf-card.rf-su .rf-art{top:29%;bottom:8%;left:12%;right:12%;border-width:.2em;box-shadow:0 0 0 .1em #000}
.rf-card.rf-su .rf-ft{bottom:.75em;left:.7em}.rf-card.rf-su .rf-seal{top:4.3em;left:.75em;right:auto}
/* 12.243.0 : une amélioration ou une édition ne recouvre plus la carte (le propriétaire trouvait la teinte laide) : un liseré de couleur au bord, l'image reste entière. */
.rf-card.rf-su.rf-e-bonus{--ring:#14b8a6}.rf-card.rf-su.rf-e-mult{--ring:#a855f7}.rf-card.rf-su.rf-e-verre{--ring:#a5e3ff}.rf-card.rf-su.rf-e-acier{--ring:#d5dbe3}.rf-card.rf-su.rf-e-or{--ring:#fbbf24}.rf-card.rf-su.rf-e-chance{--ring:#22c55e}
.rf-card.rf-su.rf-d-holo{--ring:#f0abfc}.rf-card.rf-su.rf-d-poly{--ring:#a3e635}.rf-card.rf-su.rf-d-brill{--ring:#ffffff}
.rf-card.rf-su[class*="rf-e-"] .rf-cf::before,.rf-card.rf-su[class*="rf-d-"] .rf-cf::before{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 .2em var(--ring),inset 0 0 .9em color-mix(in srgb,var(--ring) 55%,transparent)}
.rf-card.rf-wim .rf-cf,.rf-card.rf-stn .rf-cf{background:#17131c var(--ci) center/cover no-repeat;border-color:#0b0906;border-width:.14em;border-radius:.55em}
.rf-card.rf-wim .rf-cc>svg,.rf-card.rf-stn .rf-cc>svg{display:none}
.rf-card.rf-wim .rf-wn{top:.62em;left:.7em;font-size:1.55em;color:#fff3c4;text-shadow:0 .08em 0 #000,0 0 .35em #000,.06em 0 0 #000,-.06em 0 0 #000}.rf-card.rf-wim.rf-war .rf-wn{color:#dbeafe}
.rf-card.rf-wim .rf-ft,.rf-card.rf-stn .rf-ft{bottom:.75em;left:.6em}
.rf-pb{background:#17131c url(assets/rf/cards/back.webp) center/cover no-repeat;box-shadow:3px 3px 0 -1px #2a2230,3px 3px 0 1px #000,6px 6px 0 -1px #2a2230,6px 6px 0 1px #000}
.rf-cbk{background:#17131c url(assets/rf/cards/back.webp) center/cover no-repeat;border-color:#0b0906;border-width:.14em;border-radius:.55em}
@media (prefers-reduced-motion:reduce){.rf *,.rf{animation-duration:.01s!important;transition-duration:.01s!important}}`;
    document.head.appendChild(s);
  }

  /* ---------- Cartes ---------- */
  function faceHtml(c) {
    if (c.w) return `<span class="rf-cf rf-wf"><span class="rf-cr rf-wn">${esc(nm(ASH[c.w]))}</span><span class="rf-cc">${icoE(AIC[c.w])}</span><span class="rf-ft"><span class="rf-badge" style="background:${isAr(c.w) ? '#1e40af' : '#9a3412'}">${isAr(c.w) ? t('Armure', 'Armor') : t('Arme', 'Weapon')}</span></span><span class="rf-sh"></span><span class="rf-xd">${icoE('x')}</span></span><span class="rf-cbk"></span>`;
    const stn = c.en === 'pierre', rk = stn ? '' : RF.rankTxt(c.r, en()), face = !stn && c.r >= 11 && c.r <= 13;
    /* Un seul symbole d'élément par carte : gros au milieu d'une carte à chiffre, petit à côté de la lettre d'une figure (le portrait prend le milieu). Tout ce qui se lit est à gauche : la carte suivante de la main couvre la droite. */
    const head = stn ? '' : `<span class="rf-cr">${rk}</span>`;   /* 12.242.0 : une figure n'a plus le petit symbole à côté de sa lettre, sa carte dessinée dit déjà son élément */
    const mid = stn ? icoE('gem') : face ? '' : icoE(EI[c.s]);
    const B = {bonus: ['+30', '#0f766e'], mult: ['+4', '#7e22ce'], verre: ['×2', '#0e7490'], acier: ['×1,5', '#475569'], or: ['+3', '#a16207'], chance: ['?', '#15803d'], pierre: ['+50', '#111827']}[c.en];
    const foot = (B ? `<span class="rf-badge" style="background:${B[1]}">${B[0].replace(',', t(',', '.'))}</span>` : '') + (c.pc ? `<span class="rf-pcv">+${c.pc}</span>` : '');
    return `<span class="rf-cf${stn ? ' rf-st' : ''}">${head}<span class="rf-cc">${mid}</span>${foot ? `<span class="rf-ft">${foot}</span>` : ''}${c.sc ? `<span class="rf-seal" style="background:${c.sc === 'rouge' ? '#dc2626' : '#eab308'}"></span>` : ''}<span class="rf-sh"></span><span class="rf-xd">${icoE('x')}</span></span><span class="rf-cbk"></span>`;
  }
  const cardCls = c => c.w ? 'rf-card rf-warm rf-wim' + (isAr(c.w) ? ' rf-war' : '') : ['rf-card', c.en === 'pierre' ? 'rf-stn' : 'rf-su rf-su-' + c.s + (c.r >= 11 && c.r <= 13 ? ' rf-fc' : ''), c.en ? 'rf-e-' + c.en : '', c.ed ? 'rf-d-' + c.ed : ''].filter(Boolean).join(' ');
  const cardLab = c => c.w ? (isAr(c.w) ? t('Carte d’armure', 'Armor card') : `${t('Carte d’arme', 'Weapon card')}${CL()}${nm(RF.ARMS[c.w].n)}`) : c.en === 'pierre' ? t('Pierre', 'Stone') : `${RF.rankTxt(c.r, en())} ${elName(c.s)}${c.en ? ', ' + nm(RF.ENH[c.en].n) : ''}${c.ed ? ', ' + nm(RF.EDI[c.ed].n) : ''}`;
  const cardCol = c => c.w ? (isAr(c.w) ? '#93c5fd' : '#fbbf24') : c.en === 'pierre' ? '#f3f4f6' : SC[c.s];
  /* Une carte posée dans la page (choix d'un Paquet, feuille « Ton paquet ») : le même dessin que dans la main, à n'importe quelle taille */
  /* Carte entière dessinée (12.240.0) : figures, équipement et pierre ont leur propre image ; les cartes à chiffre prennent celle de leur élément par la classe rf-su-<s> */
  const cardImg = c => c.w ? `url(assets/rf/cards/w_${c.w}.webp)` : c.en === 'pierre' ? 'url(assets/rf/cards/stone.webp)' : c.r >= 11 && c.r <= 13 ? `url(assets/rf/cards/${c.s}_${c.r}.webp)` : '';
  function cardHtml(c, {cls = '', style = ''} = {}) { return c ? `<span class="${cardCls(c)} ${cls}" data-cid="${c.id}" style="--sc:${cardCol(c)};${cardImg(c) ? '--ci:' + cardImg(c) + ';' : ''}${style}" aria-label="${esc(cardLab(c))}">${faceHtml(c)}</span>` : ''; }
  const cardSig = c => c.w ? 'w.' + c.w + '.' + c.p : [c.r, c.s, c.en || '', c.ed || '', c.sc || '', c.pc || 0].join('.');
  /* Une carte-sprite (main, table, Paquet de Parchemins) */
  function paint(b, c) {
    const keep = ['rf-sp', 'rf-sel', 'rf-down', 'rf-dim', 'rf-dead', 'rf-held'].filter(k => b.classList.contains(k));
    b.className = cardCls(c) + ' rf-hc ' + keep.join(' '); b.dataset.sg = cardSig(c); b.style.setProperty('--sc', cardCol(c)); if (cardImg(c)) b.style.setProperty('--ci', cardImg(c)); else b.style.removeProperty('--ci'); b.setAttribute('aria-label', cardLab(c)); b.innerHTML = faceHtml(c);
  }
  function cardEl(c, zone) { const b = document.createElement('button'); b.dataset.rf = zone === 'p' ? 'pcard' : 'card'; b.dataset.cid = c.id; b.dataset.zone = zone; paint(b, c); return b; }
  function cardDesc(c) {
    if (c.w) return `${nm(RF.ARMS[c.w].n)} · ${armTxt(c)}`;
    const L = [c.en === 'pierre' ? nm(RF.ENH.pierre.n) : `${RF.rankTxt(c.r, en())} ${t(c.s === 'o' ? 'd’' : 'de ', 'of ')}${elName(c.s)}`];
    if (c.en) L.push((c.en === 'pierre' ? '' : nm(RF.ENH[c.en].n) + CL()) + nm(RF.ENH[c.en].d));
    if (c.ed) L.push(nm(RF.EDI[c.ed].n) + CL() + nm(RF.EDI[c.ed].d)); if (c.sc) L.push(nm(RF.SEAL[c.sc].n) + CL() + nm(RF.SEAL[c.sc].d)); if (c.pc) L.push(t(`+${c.pc} points gagnés`, `+${c.pc} chips gained`));
    return L.join(' · ');
  }

  /* ---------- Morceaux de page ---------- */
  let HC = {};
  const setH = (id, v) => { const x = q(id); if (x && HC[id] !== v) { HC[id] = v; x.innerHTML = v; } return x; };
  const setT = (id, v) => { const x = q(id); v = String(v); if (x && HC[id] !== v) { HC[id] = v; x.textContent = v; } return x; };
  const top = (title, sub, alt) => `<div class="rf-top"><button class="rf-ib" data-rf="close" aria-label="${t('Quitter', 'Leave')}">${ico('x', 18)}</button><b class="rf-tt${alt ? ' rf-t1' : ''}">${title}${sub ? `<small>${sub}</small>` : ''}</b>${alt ? `<b class="rf-tt rf-t2">${alt[0]}<small>${alt[1]}</small></b>` : ''}${run ? `<span class="rf-hpill" aria-label="${t('Points de vie', 'Hit points')}">${ico('heart', 15)}<span id="rf-hpill">${Math.max(0, vv('hp', run.hp))}</span></span><span class="rf-gold">${ico('coins', 15)}<span id="rf-gold">${vv('gold', run.gold)}</span></span>` : ''}${run ? '' : `<button class="rf-ib rf-albb" data-rf="album" aria-label="${t('Album des Runes', 'Rune collection')}">${ico('layout-grid', 17)}<small>${meta().al.length}</small>${(meta().nw || []).length ? '<i class="rf-ndot"></i>' : ''}</button><button class="rf-ib" data-rf="opts" aria-label="${t('Réglages', 'Settings')}">${ico('settings', 18)}</button>`}<button class="rf-ib" data-rf="${run ? 'info' : 'help'}" aria-label="${run ? t('Ma descente', 'My run') : t('Comment jouer', 'How to play')}">${ico(run ? 'list' : 'circle-help', 18)}</button></div>`;
  const consHtml = () => { const C = []; for (let k = 0; k < Math.max(RF.consSlots(run), run.cons.length); k++) { const id = run.cons[k]; C.push(id ? `<button class="rf-con${RF.CONS[id].kind === 'grim' ? ' rf-g' : ''}${pic('cons', id) ? ' rf-pi' : ''}" data-rf="cinfo" data-k="${k}" aria-label="${esc(nm(RF.CONS[id].n))}">${pic('cons', id) || ico(RF.CONS[id].kind === 'grim' ? 'book' : 'scroll', 20)}</button>` : '<span class="rf-con rf-void"></span>'); } return C.join(''); };
  function runesRow() {
    const n = Math.max(RF.slots(run), run.runes.length, anim && anim.runes ? anim.runes.length : 0), L = []; for (let k = 0; k < n; k++) L.push(`<span class="rf-slot" data-slot="${k}"></span>`);
    return `<div class="rf-bar1"><div class="rf-runes" id="rf-runes">${L.join('')}</div><div class="rf-cons" id="rf-cons">${consHtml()}</div><small class="rf-cnt" id="rf-rcnt">${run.runes.length}/${RF.slots(run)}</small><small class="rf-cnt rf-cntr" id="rf-ccnt">${run.cons.length}/${RF.consSlots(run)}</small></div>`;
  }
  const modBox = mod => mod ? `<div class="rf-mod"><b>${esc(nm(RF.MODS[mod].n))}</b> · ${esc(nm(RF.MODS[mod].d))}</div>` : '';
  const INT = {atk: ['sword', ['attaque', 'attack']], big: ['swords', ['gros coup', 'heavy hit']], flee: ['skull', ['coup dans le dos', 'back strike'], ['dans le dos', 'back strike']], guard: ['shield', ['Carapace', 'Carapace']], charge: ['hourglass', ['il charge', 'charging']], rage: ['trending-up', ['Rage', 'Rage']]};
  const isHit = it => it.t === 'atk' || it.t === 'big' || it.t === 'flee';
  function intentHtml(it) {
    const D = INT[it.t], safe = isHit(it) && it.v === 0, val = it.t === 'charge' ? '…' : it.t === 'rage' ? '+30 %' : fmtS(it.v);
    return {cls: 'rf-int rf-i-' + (safe ? 'safe' : it.t), html: `${ico(safe ? 'shield-check' : D[0], 18)}<b${val.length > 5 ? ' class="rf-b3"' : val.length > 3 ? ' class="rf-b2"' : ''}>${val}</b><small>${esc(safe ? t('bloqué', 'blocked') : nm(D[2] || D[1]))}</small>`, lab: `${t('Ce que fera l’ennemi', 'What the enemy will do')}${CL()}${nm(D[1])} ${val}`};
  }
  function resoChip(rs) {
    const col = EC[rs.el];
    if (rs.immune) return `<span class="rf-reso rf-no" style="--ec:${col}">${ico(EI[rs.el], 13)}${esc(elName(rs.el))} ×${rs.n} · ${t('il résiste', 'it resists')}</span>`;
    const v = rs.el === 'f' || rs.el === 'g' ? rs.v + ' %' : '+' + rs.v;
    return `<span class="rf-reso" style="--ec:${col}">${ico(EI[rs.el], 13)}${esc(nm(RF.RESO[rs.el].n))} ${v}</span>${rs.weak ? `<span class="rf-wkx">${t('Faiblesse', 'Weakness')} ×${fmtM(rs.xw)}</span>` : ''}`;
  }

  function fightHtml() {
    const f = run.fight, foe = f.foe, F = fam(), H0 = heroArt(run.cls);
    return `${top(where(), '', [depth(), RKIND(run.kind)])}
      ${runesRow()}
      <div class="rf-foe rf-panel" id="rf-foe" data-col="a"><div class="rf-fart" id="rf-fart"><img src="${foeArt(foe.id)}" alt="" onerror="this.style.visibility='hidden'"></div>
        <div class="rf-fi" data-rf="intent"><div class="rf-fn"><b>${esc(foeName(foe.id))}</b><i style="color:${EC[foe.el]}" aria-label="${esc(elName(foe.el))}">${ico(EI[foe.el], 15)}</i></div>
          <div class="rf-fhp"><div class="rf-bar"><i class="rf-ghost" id="rf-fghost"></i><i class="rf-fill" id="rf-fbar"></i><i class="rf-pend" id="rf-fpend"></i></div><span class="rf-keep"><span id="rf-fhpn"></span><i id="rf-fhpr"></i></span></div>
          <div class="rf-fst" id="rf-fst"></div></div>
        <button class="rf-int" id="rf-int" data-rf="intent"></button></div>
      ${modBox(f.mod).replace('class="rf-mod"', 'class="rf-mod" data-col="a"')}
      <div class="rf-score rf-panel" id="rf-score" data-col="a"><div class="rf-hn" id="rf-hn">&nbsp;</div><button class="rf-minib" data-rf="hands" aria-label="${t('Tes mains', 'Your hands')}">${ico('list', 15)}</button><div class="rf-ch" id="rf-ch" aria-label="${t('Points', 'Chips')}">0</div><div class="rf-x">×</div><div class="rf-mu" id="rf-mu" aria-label="${t('Multi', 'Mult')}">0</div><div class="rf-x">=</div><div class="rf-dm" id="rf-dm" aria-label="${t('Dégâts', 'Damage')}">0</div><div class="rf-tot" id="rf-tot"></div></div>
      <div class="rf-mid"><div class="rf-fart rf-fbig" id="rf-fbig" data-rf="intent"><img src="${foeArt(foe.id)}" alt="" onerror="this.style.visibility='hidden'"></div><div class="rf-table" id="rf-table"><div class="rf-hint" id="rf-hint"></div></div><button class="rf-pile" id="rf-pile" data-rf="deck" aria-label="${t('Ton paquet', 'Your deck')}"><span class="rf-pb"></span><small id="rf-pilen"></small></button></div>
      <div class="rf-hero" id="rf-hero" data-col="a"><button class="rf-av" id="rf-av" data-rf="heroinfo" aria-label="${t('Ton héros', 'Your hero')}">${H0 ? `<img class="rf-hf" src="${H0}" alt="" onerror="this.remove()">` : ico('heart', 18)}</button>
        <div class="rf-hbw"><div class="rf-bar rf-hb" id="rf-hb"><i class="rf-ghost" id="rf-hghost"></i><i class="rf-fill" id="rf-hbar"></i></div><span class="rf-hpn" id="rf-hpn"></span></div>
        <button class="rf-par" id="rf-par" data-rf="parade">${F ? `<img class="rf-pfam" src="${esc(F.img)}" alt="" onerror="this.remove()">` : ico('shield', 15)}<span class="rf-keep rf-kc"><span id="rf-part">${t('Parade', 'Parry')}</span><i>${t('Parade', 'Parry')}</i><i>${t('Prête', 'Ready')}</i></span></button></div>
      <div class="rf-hand" id="rf-hand"></div>
      <div class="rf-btns" data-col="b"><button class="rf-btn rf-gld rf-col" id="rf-bplay" data-rf="play">${t('Frapper', 'Strike')}<small class="rf-keep rf-kc"><span id="rf-nh"></span><i>${t('8 restantes', '8 left')}</i></small></button>
        <div class="rf-sortb"><span>${t('Trier', 'Sort')}</span><div><button data-rf="sort" data-by="r">${t('Valeur', 'Rank')}</button><button data-rf="sort" data-by="s">${t('Élément', 'Element')}</button></div></div>
        <button class="rf-btn rf-sto rf-col" id="rf-bdisc" data-rf="disc">${t('Défausser', 'Discard')}<small class="rf-keep rf-kc"><span id="rf-nd"></span><i>${t('8 restantes', '8 left')}</i></small></button></div>`;
  }
  /* Met à jour les valeurs du combat sans reconstruire la page (rien ne clignote, les animations continuent) */
  function fightSync() {
    if (!el || screen !== 'fight' || !run || !run.fight) return;
    const f = run.fight, foe = f.foe, A = anim, hp = Math.max(0, vv('fhp', foe.hp)), pct = v => clamp(v / foe.max * 100, 0, 100).toFixed(2) + '%';
    const fb = q('#rf-fbar'); if (!fb) return;
    const pend = Math.min(hp, (view && view.pend) || 0); fb.style.width = pct(hp); q('#rf-fghost').style.width = pct(hp);
    const fp = q('#rf-fpend'); fp.style.left = pct(hp - pend); fp.style.width = pct(pend); q('#rf-foe').classList.toggle('rf-fatal', pend > 0 && pend >= hp);
    setT('#rf-fhpn', hp < 1e7 ? fmt(hp) : fmtS(hp)); setT('#rf-fhpr', hpKeep(foe.max));
    const ar = vv('armor', foe.armor), bn = vv('burn', foe.burn);
    setH('#rf-fst', elChip(RF.weakOf(foe.el), t('Faible :', 'Weak:'), 'rf-wk' + (ar > 0 || bn > 0 ? ' rf-short' : '')) + (ar > 0 ? `<span class="rf-chip rf-ar">${ico('shield', 12)}${fmtS(ar)}</span>` : '') + (bn > 0 ? `<span class="rf-chip rf-bn">${ico('flame', 12)}${fmtS(bn)}</span>` : ''));
    const it = vv('int', null) || RF.intent(run, f), ih = intentHtml(it), ib = q('#rf-int'); fartEl().classList.toggle('rf-glow', it.t === 'big' && hp > 0); if (HC.intc !== ih.cls) { HC.intc = ih.cls; ib.className = ih.cls; ib.setAttribute('aria-label', ih.lab); } setH('#rf-int', ih.html);
    if (!A) {
      let hn = '&nbsp;', ch = '0', mu = '0', dm = '0', tot = '';
      if (f.sel.length) {
        const gOff = RF.gemOn(run, f), ev = RF.evalHand(RF.selCards(run, f), RF.flags(run, f)), hv = RF.handVal(run, ev.type), half = f.mod === 'fer', rs = RF.resoOf(run, f); gOff();
        const c0 = half ? Math.ceil(hv.ch / 2) : hv.ch, m0 = half ? Math.max(1, Math.ceil(hv.mu / 2)) : hv.mu;
        const W = RF.armsIn(f, f.sel); let ca = c0, ma = m0; Object.keys(W).forEach(w => { const A0 = RF.ARMS[w]; if (A0.sc) W[w].ps.forEach(pw => { const d = A0.sc(pw, W[w].n); ca += d.ch || 0; ma += d.mu || 0; }); });
        hn = `${esc(nm(RF.HANDS[ev.type].n))}<small>${t('niv.', 'lvl')} ${hv.lv}</small>`; ch = fmt(ca); mu = fmtM(ma); dm = fmtD(Math.floor(ca * ma)); if (rs) tot = resoChip(rs);
        Object.keys(W).forEach(w => { tot += isAr(w) ? `<span class="rf-reso rf-armc rf-arlost" style="--ec:#fca5a5">${ico('shield', 13)}${t('Armure perdue si tu joues', 'Armor lost if you play')}</span>` : `<span class="rf-reso rf-armc" style="--ec:#fbbf24">${ico(AIC[w], 13)}${esc(nm(RF.ARMS[w].n))}${W[w].n > 1 ? ' ×' + W[w].n : ''}</span>`; });
      }
      [['#rf-ch', ch], ['#rf-mu', mu], ['#rf-dm', dm]].forEach(([id, v]) => { const x = setT(id, v); if (x) fitNum(x, v); }); setH('#rf-hn', hn); setH('#rf-tot', tot);
    }
    const nh = vv('hands', f.hands), nd = vv('disc', f.discards);
    setT('#rf-nh', `${nh} ${t(nh > 1 ? 'restantes' : 'restante', 'left')}`); setT('#rf-nd', `${nd} ${t(nd > 1 ? 'restantes' : 'restante', 'left')}`); setT('#rf-pilen', `${vv('pile', f.pile.length)}/${run.deck.length + (run.arms || []).length}`);
    const hh = Math.max(0, vv('hp', run.hp)), w = clamp(hh / run.hpMax * 100, 0, 100).toFixed(2) + '%', sh = vv('shield', f.shield);
    q('#rf-hbar').style.width = w; q('#rf-hghost').style.width = w; q('#rf-hb').classList.toggle('rf-low', hh <= run.hpMax * .3);
    setH('#rf-hpn', `${ico('heart', 13)}<span>${hh}/${run.hpMax}</span>${sh > 0 ? `<span class="rf-chip rf-sh2">${ico('snowflake', 11)}${sh} %</span>` : ''}${RF.armorPct(f) && !anim ? `<span class="rf-chip rf-sh2 rf-arc">${ico('shield', 11)}−${RF.armorPct(f)} %</span>` : ''}${vv('rip', f.rip ? 1 : 0) ? `<span class="rf-chip rf-sh2 rf-ripc">${ico('shield-half', 11)}${t('Riposte', 'Riposte')}</span>` : ''}`); setT('#rf-hpill', hh); setT('#rf-gold', vv('gold', run.gold));
    const on = !!vv('parade', f.parade), pb = q('#rf-par'); pb.classList.toggle('rf-on', on); pb.disabled = (!!vv('pUsed', f.pUsed) && !on) || !!A || busy; setT('#rf-part', on ? t('Prête', 'Ready') : t('Parade', 'Parry'));
    const can = RF.canPlay(run, f); q('#rf-bplay').disabled = !can.ok || !!A || busy; q('#rf-bdisc').disabled = !((f.sel.length || armSel != null) && f.discards > 0) || !!A || busy;
    el.querySelectorAll('.rf-sortb button').forEach(b => b.classList.toggle('rf-on', b.dataset.by === f.sort));
    setH('#rf-cons', consHtml());
    let hint = '';
    if (!A && !busy) {
      const why = f.sel.length && !can.ok ? (can.why === 'psyche' ? t('Le Tyran : joue 5 cartes.', 'The Tyrant: play 5 cards.') : can.why === 'oeil' ? t('Le Veilleur : cette main a déjà été jouée.', 'The Watcher: this hand was already played.') : can.why === 'bouche' ? t('Le Bâillon : rejoue la même sorte de main.', 'The Gag: play the same hand type again.') : '') : '';
      if (armSel != null) { const aS = RF.armOf(run, armSel); hint = `<span class="rf-ahint"><b>${esc(nm(RF.ARMS[aS.w].n))}</b> · ${esc(armTxt(aS))}<br>${isAr(aS.w) ? t('Touche une carte que tu gardes. C’est définitif.', 'Tap a card you keep. It is final.') : t('Touche la carte qui la portera. C’est définitif.', 'Tap the card that will carry it. It is final.')}</span>`; }
      else if (why) hint = `<span style="color:#fca5a5;font-weight:700">${why}</span>`;
      else if (RF.stuck(run, f)) hint = `<span>${t('Aucune main jouable.', 'No playable hand.')}</span><button class="rf-btn rf-sm rf-red" data-rf="retreat">${ico('footprints', 15)} ${t('Fuir le combat', 'Flee the fight')}</button>`;
      else if (!f.sel.length && f.hand.some(i => RF.armOf(run, i))) hint = `<span>${f.hand.some(i => isAr((RF.armOf(run, i) || {}).w)) ? t('Ta carte d’armure est là : touche-la, puis touche une carte que tu vas garder.', 'Your armor card is here: tap it, then tap a card you will keep.') : t('Ta carte d’arme est là : touche-la, puis touche la carte qui la portera.', 'Your weapon card is here: tap it, then tap the card that will carry it.')}</span>`;
      else if (!f.sel.length && f.n === 0 && run.kills === 0) hint = `<span>${t('Touche jusqu’à 5 cartes, puis Frappe. 3 cartes du même élément : une Résonance.', 'Tap up to 5 cards, then Strike. 3 cards of one element: a Resonance.')}</span>`;
    }
    setH('#rf-hint', hint);
  }

  const TAGI = {econ: 'coins', rare: 'gem', peu: 'gem', coupon: 'ticket', relance: 'refresh-cw', grim: 'book', parch: 'scroll', cartes: 'layers', runes: 'gem', orbital: 'sparkles', jongle: 'layers', adresse: 'coins', invest: 'coins', bossr: 'skull', bon: 'ticket', double: 'tag', soin: 'heart-pulse'};
  const tagLine = (k, more = '') => `<p class="rf-pl">${pic('tags', k, 'rf-tgi') || ico('tag', 13)}<span><b>${esc(nm(RF.TAGS[k].n))}</b>${more} · ${esc(nm(RF.TAGS[k].d))}</span></p>`;
  const blindStats = b => `<div class="rf-bst"><span style="color:#fca5a5">${ico('heart', 13)}${fmtS(b.hp)}</span><span style="color:#fdba74">${ico('sword', 13)}${b.atk}</span></div>`;
  function selectHtml() {
    const L = RF.blinds(run), C = ['#60a5fa', '#f59e0b', '#ef4444'], B = RF.biome(run.ante);
    const card3 = b => {
      const art = b.kind === 2 ? foeArt(b.foe) : '', tg = b.tag ? RF.TAGS[b.tag] : null;
      return `<div class="rf-bl${b.now ? ' rf-now' : ''}${b.done ? ' rf-done' : ''}" style="--bc:${C[b.kind]}"><b style="color:${C[b.kind]}">${b.kind === 2 ? esc(foeName(b.foe)) : RKIND(b.kind)}</b>
        ${art ? `<img src="${art}" alt="" onerror="this.style.visibility='hidden'">` : `<span class="rf-pk" style="--pa:${C[b.kind]};--pb:#111">${ico(b.kind ? 'swords' : 'sword', 26)}</span>`}
        ${blindStats(b)}<small>${b.pay ? t(`Gain : ${b.pay} Or`, `Reward: ${b.pay} Gold`) : run.raid && b.kind === 2 ? t('Chaque dégât compte', 'All damage counts') : t('Pas d’Or', 'No Gold')}</small>
        ${b.mod ? `<small style="color:#fecaca"><b>${esc(nm(RF.MODS[b.mod].n))}</b><br>${esc(nm(RF.MODS[b.mod].d))}</small>` : ''}
        ${b.now ? `<button class="rf-btn rf-red" data-rf="fight">${t('Combattre', 'Fight')}</button>${tg ? `<button class="rf-tagc" data-rf="skip">${pic('tags', b.tag, 'rf-tgi') || ico(TAGI[b.tag] || 'tag', 18)}<small><b>${t('Sauter', 'Skip')}</b>${CL()}${esc(nm(tg.n))}</small></button>` : ''}` : tg && !b.done ? `<span class="rf-tagc" style="opacity:.85">${pic('tags', b.tag, 'rf-tgi rf-tg2') || ico(TAGI[b.tag] || 'tag', 16)}<small>${esc(nm(tg.n))}</small></span>` : ''}
      </div>`;
    };
    const cur = L[run.kind], tg = cur.tag ? RF.TAGS[cur.tag] : null;
    return `${run.raid ? top(t('Expédition de raid', 'Raid expedition'), esc(run.raid.name)) : top(`${t('Profondeur', 'Depth')} ${run.ante}${run.ante <= RF.TUNE.antes ? '/' + RF.TUNE.antes : ''}`, esc(nm(B.n)))}
      ${raidSteps()}${runesRow()}
      <div class="rf-biome" data-col="a">${elChip(cur.el, t('Ennemis :', 'Enemies:'))}${elChip(cur.weak, t('Faiblesse :', 'Weakness:'), 'rf-wk')}</div>
      <div class="rf-blinds">${L.map(card3).join('')}</div>
      ${tg ? `<div class="rf-card2 rf-tagd" data-col="a" style="padding:8px 11px"><p class="rf-pl" style="font-size:13px">${pic('tags', cur.tag, 'rf-tgi rf-tg3') || ico('tag', 13)}<span><b>${esc(nm(tg.n))}</b> · ${esc(nm(tg.d))}</span></p></div>` : ''}
      <div class="rf-info" data-col="a"><button data-rf="deck">${ico('layers', 13)} ${t('Paquet', 'Deck')} ${run.deck.length}</button><button data-rf="hands">${ico('list', 13)} ${t('Mains', 'Hands')}</button>${run.dbl ? `<span>${pic('tags', 'double', 'rf-tgi rf-tg1') || ico('tag', 13)} ×${run.dbl + 1}</span>` : ''}</div>`;
  }

  const payTotal = p => (p.base || 0) + (p.left || 0) + (p.interest || 0) + (p.extra || 0);
  function winHtml() {
    const p = run.last || {}, tot = payTotal(p), ready = !tallyOn, row = (a, b, hl) => b ? `<div class="rf-tr${hl ? ' rf-hl' : ''}${ready ? ' rf-in' : ''}" data-v="${b}"${hl ? ' data-hl="1"' : ''}><span>${a}</span><b>+${b}${hl ? ' ' + t('PV', 'HP') : ''}</b></div>` : '';
    return `${top(t('Ennemi vaincu', 'Enemy slain'), depth())}
      ${raidSteps()}
      ${runesRow()}
      <div class="rf-title" data-col="a"><b>${run.kind === 2 ? t('Boss abattu', 'Boss down') : t('Victoire', 'Victory')}</b><small>${t('Plus gros coup', 'Biggest hit')}${CL()}${fmtB(run.best)}</small></div>
      <div class="rf-card2"><h3>${t('Butin', 'Spoils')}</h3><div class="rf-tally" id="rf-tally">${row(KIND(run.kind), p.base)}${row(p.green ? t('Frappes et Défausses gardées', 'Strikes and Discards kept') : t(`Frappes gardées (${p.left})`, `Strikes kept (${p.left})`), p.left)}${row(t('Intérêts', 'Interest'), p.interest)}${row(t('Runes, cartes et classe', 'Runes, cards and class'), p.extra)}${row(t('Tu reprends ton souffle', 'You catch your breath'), p.heal, 1)}${tot || p.heal ? '' : `<p>${t('Pas d’Or pour ce combat.', 'No Gold for this fight.')}</p>`}</div>
      ${(p.gone || []).length ? `<p style="margin-top:8px;color:#fca5a5;font-size:13px">${t('Perdu', 'Lost')}${CL()}${p.gone.map(id => esc(nm(RF.RUNES[id].n))).join(', ')}</p>` : ''}</div>
      <div class="rf-grow"></div>
      <div class="rf-btns"><button class="rf-btn rf-gld" id="rf-cash" data-rf="cash"${ready ? '' : ' disabled'}>${tot ? `${t('Encaisser', 'Cash out')} · ${ico('coins', 16)} +${tot}` : `${t('Continuer', 'Continue')} ${ico('arrow-right', 18)}`}</button></div>`;
  }
  function failHtml() {
    const foe = run.fight.foe;
    return `${top(t('À bout de souffle', 'Out of breath'), depth())}
      ${raidSteps()}
      ${runesRow()}
      <div class="rf-title" data-col="a"><b>${t('Tu dois fuir', 'You must flee')}</b><small>${esc(foeName(foe.id))} ${t(`garde ${fmtS(foe.hp)} de vie.`, `keeps ${fmtS(foe.hp)} health.`)}</small></div>
      <div class="rf-card2"><p>${t(`Plus de Frappes : il t’a frappé dans le dos. Il te reste ${run.hp} PV sur ${run.hpMax}, et pas d’Or pour ce combat.`, `No Strikes left: it hit you in the back. You have ${run.hp} of ${run.hpMax} HP left, and no Gold for this fight.`)} ${run.retry ? t('Le dernier Boss doit tomber : tu le recommences après la boutique.', 'The final Boss must fall: you fight it again after the shop.') : t('Soigne-toi au Feu de camp, monte tes mains avec des Grimoires et cherche des Runes qui multiplient.', 'Heal at the Campfire, level up your hands with Grimoires and look for Runes that multiply.')}</p></div>
      <div class="rf-grow"></div>
      <div class="rf-btns"><button class="rf-btn rf-gld" data-rf="toshop">${t('À la boutique', 'To the shop')} ${ico('arrow-right', 18)}</button></div>`;
  }

  const PKC = {pr: ['#7c3aed', '#3b0764', 'gem'], pg: ['#0e7490', '#083344', 'book'], pp: ['#6d28d9', '#2e1065', 'scroll'], pc: ['#b45309', '#431407', 'layers']};
  const PKS = {pr: ['Runes', 'Runes'], pg: ['Grimoires', 'Grimoires'], pp: ['Parchemins', 'Scrolls'], pc: ['Cartes spéciales', 'Special cards']};
  /* Tuile d'un Parchemin, d'un Grimoire, d'un Paquet, d'un Bon ou du Feu de camp : son image, sinon son icône sur un fond de couleur (px = côté de la tuile) */
  const CONC = {grim: ['#0e7490', '#083344', 'book'], parch: ['#6d28d9', '#2e1065', 'scroll']}, VOC = ['#be185d', '#4a044e', 'ticket'], FEUC = ['#c2410c', '#431407', 'flame-kindling'];
  const pkTile = (fam, id, c, px = 56) => { const im = pic(fam, id); return `<span class="rf-pk${im ? ' rf-pi' : ''}" style="--pa:${c[0]};--pb:${c[1]}${px === 56 ? '' : `;width:${px}px;height:${px}px`}">${im || ico(c[2], px >> 1)}</span>`; };
  const consTile = (id, px) => pkTile('cons', id, CONC[RF.CONS[id].kind] || CONC.parch, px), packTile = (k, px) => pkTile('packs', k, PKC[k], px), vouchTile = (k, px) => pkTile('bons', k, VOC, px);
  const priceTxt = p => p ? `<span class="rf-price">${ico('coins', 14)}${p}</span>` : `<span class="rf-price rf-free">${t('Gratuit', 'Free')}</span>`;
  function shopHtml() {
    const s = run.shop, nk = run.retry ? 2 : run.kind, B = run.boss, bio = RF.biome(run.ante), nb = RF.blinds(run)[nk];
    const items = s.items.map((o, k) => {
      if (o.t === 'rune') { const R0 = RF.RUNES[o.id], col = RF.RAR[R0.r].col; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${col}" data-rf="sitem" data-k="${k}" ${o.sold ? 'disabled' : ''}>${runeTile(o.id, {plain: 1, sz: 56})}<b>${esc(nm(R0.n))}</b><em>${esc(nm(RF.RAR[R0.r].n))}</em>${priceTxt(o.p)}</button>`; }
      const C = RF.CONS[o.id]; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${C.kind === 'grim' ? '#22d3ee' : '#a78bfa'}" data-rf="sitem" data-k="${k}" ${o.sold ? 'disabled' : ''}>${consTile(o.id)}<b>${esc(nm(C.n))}</b><em>${C.kind === 'grim' ? t('Grimoire', 'Grimoire') : t('Parchemin', 'Scroll')}</em>${priceTxt(o.p)}</button>`;
    }).join('');
    const packs = s.packs.map((o, k) => { const P = RF.PACKS[o.k], c = PKC[o.k]; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${c[0]}" data-rf="spack" data-k="${k}" ${o.sold ? 'disabled' : ''}>${packTile(o.k)}<b>${esc(nm(P.n))}</b>${priceTxt(o.p)}</button>`; }).join('');
    const vouch = (run.vOffer || []).map((k, j) => `<button class="rf-it" style="--rc:#f472b6" data-rf="svo" data-k="${j}">${vouchTile(k)}<b>${esc(nm(RF.VOUCH[k].n))}</b>${priceTxt(RF.price(run, RF.TUNE.vouch))}</button>`).join('');
    const r = s.rest, full = run.hp >= run.hpMax;
    const rest = r ? `<div class="rf-card2" id="rf-rest"><div class="rf-line">${pkTile('feu', '', FEUC)}<div><b>${t('Feu de camp', 'Campfire')}</b><p style="font-size:12.5px">${r.used ? t('Tu t’es reposé.', 'You have rested.') : full ? t('Ta vie est pleine.', 'Your health is full.') : t(`Repose-toi : +${RF.TUNE.rest} PV.`, `Rest: +${RF.TUNE.rest} HP.`)}</p></div><button class="rf-btn rf-sm rf-grn" data-rf="rest" ${r.used || full || run.gold < r.p ? 'disabled' : ''}>${ico('coins', 14)} ${r.p}</button></div></div>` : '';
    const nextTxt = nk === 2 ? `${t('Ensuite', 'Next')}${CL()}${esc(foeName(B.foe))} · ${t('Boss', 'Boss')}` : `${t('Ensuite', 'Next')}${CL()}${run.raid ? RKIND(nk) : KIND(nk).toLowerCase()}`;
    const next = cl => cl === 'rf-nextc' ? `<div class="rf-card2 rf-nextc"><h3>${nextTxt}</h3><div class="rf-bst">${blindStats(nb)}${elChip(nb.weak, t('Faible :', 'Weak:'), 'rf-wk')}</div></div>` : `<div class="rf-card2 ${cl}" data-col="a"><h3>${nextTxt}</h3><div class="rf-bst" style="justify-content:flex-start;margin-bottom:6px;flex-wrap:wrap">${blindStats(nb)}${elChip(nb.weak, t('Faible :', 'Weak:'), 'rf-wk')}</div>${nk === 2 ? modBox(B.mod) : `<p style="font-size:12.5px;color:#c9c2b4">${t('Boss de cette Profondeur', 'This Depth’s Boss')}${CL()}${esc(foeName(B.foe))}${RF.MODS[B.mod] ? `, ${esc(nm(RF.MODS[B.mod].n))} (${esc(nm(RF.MODS[B.mod].d))})` : ''}</p>`}</div>`;
    return `${top(t('Boutique', 'Shop'), depth())}
      ${raidSteps()}
      ${next('rf-la')}
      ${runesRow()}
      <div class="rf-scroll"><div class="rf-sgrid${vouch ? '' : ' rf-novo'}">
        <div class="rf-card2 rf-sg1"><h3>${t('À vendre', 'For sale')}</h3><div class="rf-shop" style="--n:${Math.max(2, s.items.length)}">${items}</div>${meta().dg ? '' : `<p class="rf-tip">${ico('hand', 14)} ${t('Tiens un article et glisse-le en haut.', 'Hold an item and drag it to the top.')}</p>`}</div>
        <div class="rf-card2 rf-sg2"><h3>${t('Paquets', 'Packs')}</h3><div class="rf-shop" style="--n:${Math.max(2, s.packs.length)}">${packs}</div></div>
        ${vouch ? `<div class="rf-card2 rf-sg3"><h3>${t('Bon', 'Voucher')}</h3><div class="rf-shop" style="--n:1">${vouch}</div></div>` : ''}
        ${rest}
        ${next('rf-nextc')}
      </div></div>
      <div class="rf-btns"><button class="rf-btn" data-rf="srr" ${run.gold < s.cost ? 'disabled' : ''}>${ico('refresh-cw', 17)} ${t('Relancer', 'Reroll')} · ${s.cost}</button><button class="rf-btn rf-red" data-rf="go">${t('Continuer', 'Continue')} ${ico('arrow-right', 18)}</button></div>`;
  }

  /* Paquet ouvert : on touche un choix pour le lire, puis on confirme. Paquet de Parchemins : une vraie main, qu'on range en glissant. */
  function packInfo() {
    const P = run.pack, D = RF.PACKS[P.k], fo = P.focus, o = fo != null ? P.opts[fo] : null;
    let det = `<p>${esc(nm(D.d))}</p><p style="color:#a39d90;font-size:12.5px">${t('Touche un choix pour le lire, puis confirme.', 'Tap a choice to read it, then confirm.')}${P.hand ? ' ' + t('Les cartes en bas se choisissent en les touchant et se rangent en les glissant.', 'Tap the cards below to select them, drag them to reorder.') : ''}</p>`, ok = false, cta = t('Choisir', 'Choose');
    if (o == null) return {det, ok, cta};
    if (P.k === 'pr') { const R0 = RF.RUNES[o]; ok = run.runes.length < RF.slots(run); cta = t('Prendre', 'Take'); det = `<b>${esc(nm(R0.n))} · <span style="color:${RF.RAR[R0.r].col}">${esc(nm(RF.RAR[R0.r].n))}</span></b><p>${esc(t(...R0.d(run)))}</p>${ok ? '' : `<p style="color:#fca5a5">${t('Plus de place : vends une Rune (touche-la en haut) ou passe.', 'No room: sell a Rune (tap it above) or skip.')}</p>`}`; }
    else if (P.k === 'pc') { ok = true; cta = t('Ajouter au paquet', 'Add to deck'); det = `<b>${esc(cardLab(o))}</b><p>${esc(cardDesc(o))}</p>`; }
    else { const C = RF.CONS[o]; cta = t('Utiliser', 'Use'); det = `<b>${esc(nm(C.n))}</b><p>${esc(t(...C.d(run)))}</p>`;
      if (C.kind === 'grim') ok = true;
      else { const lo = C.sel[0], hi = C.sel[1], n = P.sel.length, room = !(C.ok && !C.ok(run)); ok = n >= lo && n <= hi && room;
        if (hi > 0) det += `<p style="color:#fde68a">${lo === hi ? t(`Choisis ${lo} carte${lo > 1 ? 's' : ''} en bas`, `Pick ${lo} card${lo > 1 ? 's' : ''} below`) : t(`Choisis ${lo} à ${hi} cartes en bas`, `Pick ${lo} to ${hi} cards below`)} (${n}/${hi}).</p>`;
        if (!room) det += `<p style="color:#fca5a5">${t('Plus de place pour une Rune.', 'No room for a Rune.')}</p>`; } }
    return {det, ok, cta};
  }
  function packHtml() {
    const P = run.pack, D = RF.PACKS[P.k], fo = P.focus, I = packInfo(), on = k => fo === k ? ' rf-on' : '';
    let opts;
    if (P.k === 'pr') opts = P.opts.map((id, k) => { const R0 = RF.RUNES[id], col = RF.RAR[R0.r].col; return `<button class="rf-it${on(k)}" style="--rc:${col}" data-rf="popt" data-k="${k}">${runeTile(id, {plain: 1})}<b>${esc(nm(R0.n))}</b><em>${esc(nm(RF.RAR[R0.r].n))}</em></button>`; }).join('');
    else if (P.k === 'pc') opts = P.opts.map((c, k) => `<button class="rf-it${on(k)}" style="--rc:#f59e0b" data-rf="popt" data-k="${k}">${cardHtml(c)}</button>`).join('');
    else opts = P.opts.map((id, k) => { const C = RF.CONS[id]; return `<button class="rf-it${on(k)}" style="--rc:${C.kind === 'grim' ? '#22d3ee' : '#a78bfa'}" data-rf="popt" data-k="${k}">${consTile(id)}<b>${esc(nm(C.n).replace(/^[^:]*:\s*/, ''))}</b></button>`; }).join('');
    return `${top(esc(nm(PKS[P.k])), run.shop ? t('Paquet · Boutique', 'Pack · Shop') : t('Offert par un insigne', 'A Tag’s gift'))}
      ${runesRow()}
      <div class="rf-opts" id="rf-opts">${opts}</div>
      <div class="rf-card2 rf-pdet" id="rf-pdet" data-col="a">${I.det}</div>
      <div class="rf-grow"></div>
      ${P.hand ? '<div class="rf-hand rf-ph" id="rf-phand"></div>' : ''}
      <div class="rf-btns"><button class="rf-btn" data-rf="pskip">${t('Passer', 'Skip')}</button><button class="rf-btn rf-gld" id="rf-pok" data-rf="pok" ${I.ok ? '' : 'disabled'}>${I.cta}</button></div>`;
  }

  const DKC = {braise: ['#c2410c', '#7c2d12'], givre: ['#0369a1', '#0c4a6e'], or: ['#ca8a04', '#713f12'], seve: ['#15803d', '#14532d'], obsidienne: ['#3f3f46', '#09090b'], mage: ['#7e22ce', '#3b0764'], astres: ['#1e40af', '#172554'], damier: ['#c2410c', '#0369a1'], depouille: ['#78716c', '#44403c'], peintre: ['#db2777', '#0891b2'], colosse: ['#b91c1c', '#1c1917']};
  function lockTxt(k) {
    const u = RF.DECKS[k].un, m = metaFor();
    if (u.t === 'gym') return t(`${m.gym}/${u.v} séances d’entraînement`, `${m.gym}/${u.v} workouts`);
    if (u.t === 'ante') return t(`Atteindre la Profondeur ${u.v}`, `Reach Depth ${u.v}`);
    if (u.t === 'win') return t('Gagner une descente', 'Win a run');
    if (u.t === 'wins') return t(`Gagner avec ${u.v} paquets différents`, `Win with ${u.v} different decks`);
    if (u.t === 'level') return t(`Monter une main au niveau ${u.v}`, `Level a hand up to ${u.v}`);
    return '';
  }
  function hallHtml() {
    const m = meta(), mf = metaFor(), k = stored(), C = RF.CLASSES[cls()], wk = week(), F = fam();
    if (!RF.unlocked(pick.deck, mf)) pick.deck = 'braise';
    const smax = stakeMax(pick.deck); pick.stake = Math.min(pick.stake, smax);
    const decks = Object.keys(RF.DECKS).map(d => { const D = RF.DECKS[d], ok = RF.unlocked(d, mf), c = DKC[d], won = m.st[d];
      return `<button class="rf-dk${pick.deck === d ? ' rf-on' : ''}${ok ? '' : ' rf-lock'}" data-rf="dk" data-d="${d}"><span class="rf-back" style="--b1:${c[0]};--b2:${c[1]}">${ok ? (won != null ? `<span class="rf-won">${ico('crown', 14)}</span>` : '') : `<span class="rf-won">${ico('lock', 16)}</span>`}</span><b>${esc(nm(D.n))}</b><small>${ok ? esc(nm(D.d)) : esc(lockTxt(d))}</small></button>`; }).join('');
    const stakes = RF.STAKES.map((S0, s) => `<button class="${pick.stake === s ? 'rf-on' : ''}" data-rf="stk" data-s="${s}" ${s <= smax ? '' : 'disabled'}>${s > smax ? ico('lock', 12) + ' ' : ''}${esc(nm(S0.n))}</button>`).join('');
    const stats = `<div><b>${m.ante || '–'}</b><small>${t('Profondeur record', 'Best depth')}</small></div><div><b>${m.dmg ? fmtS(m.dmg) : '–'}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${m.wins}</b><small>${t(m.wins > 1 ? 'descentes réussies' : 'descente réussie', m.wins === 1 ? 'run won' : 'runs won')}</small></div>`;
    /* Téléphone tenu de côté : les records et un résumé du héros remplissent la colonne de gauche (blocs « rf-la », cachés en portrait) ; leurs versions de la liste sont alors cachées */
    const mini = `<div class="rf-card2 rf-la rf-hmini" data-col="a"><div class="rf-line">${heroArt() ? `<img class="rf-heroimg" src="${heroArt()}" alt="" onerror="this.remove()">` : ''}<div><p><b>${esc(nm(C.n))}</b> · ${esc(nm(C.d))}</p><p>${ico('dumbbell', 12)} +${wk * 3} ${t('PV max', 'max HP')} · ${t(`${wk} séance${wk > 1 ? 's' : ''} en 7 jours`, `${wk} session${wk === 1 ? '' : 's'} in 7 days`)}</p><p>${ico('paw-print', 12)} ${F ? t(`${esc(F.name)} pare une attaque par combat.`, `${esc(F.name)} parries one attack per fight.`) : t('Ta Parade bloque une attaque par combat.', 'Your Parry blocks one attack per fight.')}</p></div></div></div>`;
    /* 12.265.0 : une potion par descente, choisie ici parmi celles du Coffre */
    const PL = (() => { try { return puitsPots(); } catch (x) { return []; } })(); if (pick.pot == null) pick.pot = PL.some(x => x.k === 'dsoin') ? 'dsoin' : ''; /* comme avant : la Potion de soin part d'office si on ne choisit rien */ if (pick.pot && !PL.some(x => x.k === pick.pot)) pick.pot = '';
    const pz = PL.find(x => x.k === pick.pot), potCard = `<div class="rf-card2"><h3>${t('Potion', 'Potion')}${CL()}${pz ? esc(nm(RF.POTIONS[pz.z].n)) : t('aucune', 'none')}</h3>${PL.length ? `<div class="rf-seg rf-pots"><button class="${pick.pot ? '' : 'rf-on'}" data-rf="pot" data-p="">${t('Aucune', 'None')}</button>${PL.map(x => `<button class="${pick.pot === x.k ? 'rf-on' : ''}" data-rf="pot" data-p="${x.k}">${esc(nm(RF.POTIONS[x.z].n).replace(/^Potion d[e’'] ?/i, '').replace(/ potion$/i, '').replace(/^./, c => c.toUpperCase()))} ×${x.n}</button>`).join('')}</div><p class="rf-stkd">${esc(pz ? t(...RF.POTIONS[pz.z].d) : t('Une seule potion par descente. Elle est bue au départ.', 'One potion per run. It is drunk at the start.'))}</p>` : `<p class="rf-stkd">${t('Tu n’as pas de potion. L’Alchimiste du Village en brasse, et les coffres en donnent.', 'You have no potion. The Village Alchemist brews them, and chests drop them.')}</p>`}</div>`;
    const kn = keysN(), kTxt = t(`${kn} Clé${kn > 1 ? 's' : ''}`, `${kn} Key${kn === 1 ? '' : 's'}`), trial = labOn() ? `<button class="rf-btn" data-rf="newfree">${t('Essai', 'Trial')}</button>` : '';
    return `${top(t('Le Puits des Runes', 'The Rune Well'), kn ? t(`${kTxt} · 1 Clé par descente`, `${kTxt} · 1 Key per run`) : t('Plus de Clé : une séance t’en donne une', 'No Key left: a workout earns you one'))}
      <div class="rf-stats rf-la" data-col="a">${stats}</div>${mini}
      <div class="rf-scroll">
      <div class="rf-title"><b>${t('Le Puits des Runes', 'The Rune Well')}</b></div>
      <div class="rf-stats">${stats}</div>
      <div class="rf-card2"><h3>${t('Paquet de départ', 'Starting deck')}</h3><div class="rf-decks">${decks}</div>
        <h3 style="margin-top:4px">${t('Mise', 'Stake')}${CL()}${esc(nm(RF.STAKES[pick.stake].n))}</h3><div class="rf-seg rf-seg3">${stakes}</div><p class="rf-stkd">${esc(RF.STAKES.slice(1, pick.stake + 1).map(x => nm(x.d)).join(' ') || nm(RF.STAKES[0].d))} ${pick.stake < RF.STAKES.length - 1 ? t('Gagne avec ce paquet pour ouvrir la mise suivante.', 'Win with this deck to open the next stake.') : ''}</p></div>
      ${potCard}
      ${mini.replace('rf-card2 rf-la rf-hmini" data-col="a"', 'rf-card2 rf-hmini rf-hfull"')}
      </div>
      <div class="rf-btns${!k && trial ? ' rf-two' : ''}">${k ? `<button class="rf-btn" data-rf="new"${kn ? '' : ' disabled'}>${t('Nouvelle descente', 'New run')} · ${t('1 Clé', '1 Key')}</button><button class="rf-btn rf-red" data-rf="resume">${t('Reprendre', 'Resume')} · ${t('Prof.', 'Depth')} ${k.ante}</button>` : `${trial}<button class="rf-btn rf-red" data-rf="new"${kn ? '' : ' disabled'}>${t('Descendre', 'Descend')} · ${t('1 Clé', '1 Key')}</button>`}</div>`;
  }
  function endHtml() {
    if (run.raid) { const o = run.raid.res || RF.raidOut(run);
      return `${top(t('Expédition terminée', 'Expedition complete'), esc(run.raid.name))}
      ${raidSteps()}${run.runes.length ? runesRow() : ''}
      <div class="rf-title" data-col="a"><b>${o.kill ? t('Le boss vacille', 'The boss staggers') : o.reached ? t('Tu as frappé le boss', 'You hit the boss') : t('Tu es tombé', 'You fell')}</b><small>${esc(run.raid.name)}</small></div>
      <div class="rf-stats"><div><b>${fmtS(run.best)}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${fmtS(o.raw)}</b><small>${t('dégâts dans le Puits', 'damage in the Well')}</small></div><div><b>${fmt(run.raid.dmg || 0)}</b><small>${t('pour ta guilde', 'for your guild')}</small></div></div>
      ${raidHtml()}
      <div class="rf-grow"></div>
      <div class="rf-btns"><button class="rf-btn rf-red" data-rf="raidx">${t('Terminer', 'Finish')}</button></div>`; }
    const w = run.over === 'win', fresh = unl0 ? unlockedNow().filter(d => !unl0.includes(d)) : [];
    return `${top(w ? t('Victoire', 'Victory') : t('Fin de la descente', 'Run over'), where())}
      ${run.runes.length ? runesRow() : ''}
      <div class="rf-title" data-col="a"><b>${w ? t('Le Puits est vaincu', 'The Well is conquered') : t('Tu es tombé', 'You fell')}</b><small>${w ? t('Les 8 Profondeurs sont à toi.', 'All 8 Depths are yours.') : t(`Profondeur ${run.ante}, ${KIND(run.kind).toLowerCase()}.`, `Depth ${run.ante}, ${KIND(run.kind).toLowerCase()}.`)}</small></div>
      <div class="rf-stats"><div><b>${fmtS(run.best)}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${run.kills}</b><small>${t('ennemis vaincus', 'enemies slain')}</small></div><div><b>${fmt(run.hurt || 0)}</b><small>${t('dégâts encaissés', 'damage taken')}</small></div></div>
      ${paidHtml()}
      ${w ? `<div class="rf-card2"><p style="color:#fde68a">${t('Mise suivante débloquée pour ce paquet.', 'Next stake unlocked for this deck.')}</p></div>` : ''}
      ${fresh.length ? `<div class="rf-card2"><h3>${t('Débloqué', 'Unlocked')}</h3>${fresh.map(d => `<p>${ico('layers', 13)} <b>${esc(nm(RF.DECKS[d].n))}</b> · ${esc(nm(RF.DECKS[d].d))}</p>`).join('')}</div>` : ''}
      <div class="rf-grow"></div>
      <div class="rf-btns">${w ? `<button class="rf-btn" data-rf="hall">${t('Terminer', 'Finish')}</button><button class="rf-btn rf-red" data-rf="endless">${t('Mode infini', 'Endless')}</button>` : `<button class="rf-btn" data-rf="hall">${t('Quitter', 'Leave')}</button><button class="rf-btn rf-red" data-rf="again">${t('Rejouer', 'Play again')}${run.free ? '' : ` · ${t('1 Clé', '1 Key')}`}</button>`}</div>`;
  }

  /* ---------- Fenêtres du bas : le contenu défile, les boutons restent en bas ---------- */
  /* own = le pied a déjà son bouton Fermer */
  const sheet = (body, foot = '', own = 0) => `<div class="rf-pop" data-rf="popx"><div class="rf-sheet" data-rf="stay"><div class="rf-shb">${body}</div><div class="rf-shf">${foot}${own ? '' : `<button class="rf-btn" data-rf="popx">${t('Fermer', 'Close')}</button>`}</div></div></div>`;
  /* Pourquoi une Rune ne fait rien en ce moment, en clair (lock = c'est la règle du Boss qui la coupe) */
  function offTxt(id, k) {
    const why = offNow()[id], f = run.fight, M = f && f.mod ? RF.MODS[f.mod] : null; if (!why) return null;
    if (why === 'voleur') return {lock: 1, txt: t(`<b>${esc(nm(M.n))}</b> bloque ta Rune la plus à droite pendant ce combat. Glisse une autre Rune tout à droite : c’est elle qu’il bloquera.`, `<b>${esc(nm(M.n))}</b> blocks your rightmost Rune during this fight. Drag another Rune to the far right: it will block that one instead.`)};
    if (why === 'deb') return {lock: 1, txt: t(`Sans effet pendant ce combat. <b>${esc(nm(M.n))}</b> : ${esc(M.d[0].charAt(0).toLowerCase() + M.d[0].slice(1))}`, `No effect during this fight. <b>${esc(nm(M.n))}</b>: ${esc(M.d[1])}`)};
    return {txt: id === 'miroir' ? t('Rien à copier : place une autre Rune juste à sa droite.', 'Nothing to copy: put another Rune right after it.') : t('Rien à copier : la Rune la plus à gauche doit être une autre Rune.', 'Nothing to copy: the leftmost Rune must be another Rune.')};
  }
  const copyOf = (id, k) => { if (id !== 'miroir' && id !== 'cerveau') return null; if (offNow()[id]) return null; return id === 'miroir' ? run.runes[k + 1] : run.runes[0]; };
  /* Bulle d'information (12.230.0) : collée à l'objet touché (Rune, consommable, article, Paquet, Bon), nom en haut, texte sur parchemin avec les mots-clés en couleur,
     pastille de rareté, boutons d'action dessous. Placée par placeBub() ; un toucher à côté la ferme. Les grandes listes (paquet, mains, « Ma descente ») restent des feuilles. */
  const rich = s0 => { let h = esc(s0);
    h = h.replace(/(×\s?\d+(?:[.,]\d+)?)(\s(?:multi|mult)\b)?/g, '<b class="rf-kx">$1</b><b class="rf-km">$2</b>').replace(/([+−-]\d+(?:[.,]\d+)?)\s(points?|chips?)\b/g, '<b class="rf-kwc">$1 $2</b>').replace(/([+−-]\d+(?:[.,]\d+)?)\s(multi|mult)\b/g, '<b class="rf-km">$1 $2</b>').replace(/(\+?\d+)\s(Or|Gold)\b/g, '<b class="rf-kg">$1 $2</b>').replace(/(\+?\d+)\s(PV|HP)\b/g, '<b class="rf-kh">$1 $2</b>');
    RF.SK.forEach(k => { const n = esc(elName(k)); h = h.replace(new RegExp('(^|[^\\w>])(' + n + ')(?![\\w<])', 'g'), `$1<b style="color:${SC[k]}">$2</b>`); });
    return h; };
  const badge = (txt, col) => `<span class="rf-rar" style="background:${col}">${esc(txt)}</span>`;
  const bubble = (anc, name, body, tag, foot, more = '') => `<div class="rf-pop rf-bub" data-rf="popx" data-anc="${anc}"><div class="rf-sheet rf-bubble" data-rf="stay"><div class="rf-shb"><h2>${name}</h2><div class="rf-bd">${body}</div>${tag}${more}</div>${foot ? `<div class="rf-shf">${foot}</div>` : ''}</div></div>`;
  function placeBub() {
    const pp = el && el.querySelector('.rf-pop.rf-bub'); if (!pp) return; const b = pp.firstElementChild, W = el.clientWidth, H = el.clientHeight, z = safe(), bw = b.offsetWidth, bh = b.offsetHeight;
    let a = null; try { a = pp.dataset.anc ? el.querySelector(pp.dataset.anc) : null; } catch (e) {}
    let x = (W - bw) / 2, y = (H - bh) / 2; const lo = z.t + 6, hi = Math.max(lo, H - z.b - bh - 6);
    if (a) { const r = a.getBoundingClientRect(), e = el.getBoundingClientRect(), top = r.top - e.top, bot = top + r.height, lf = r.left - e.left;
      x = clamp(lf + r.width / 2 - bw / 2, z.l + 8, Math.max(z.l + 8, W - z.r - bw - 8));
      if (bot + 10 + bh <= H - z.b - 6) y = bot + 10; else if (top - 10 - bh >= lo) y = top - 10 - bh;
      else { y = clamp(top + r.height / 2 - bh / 2, lo, hi); x = lf + r.width + 10 + bw <= W - z.r - 8 ? lf + r.width + 10 : Math.max(z.l + 8, lf - bw - 10); } }
    b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(clamp(y, lo, hi)) + 'px';
  }
  /* Fenêtre en pages (12.231.0) : rien ne défile, on tourne les pages avec ‹ › (pop.pg) */
  const pager = (title, pages, foot = '') => { const N = pages.length, g = clamp(pop.pg | 0, 0, N - 1);
    return sheet(`<h2>${title}</h2>${pages[g]}`, `<div class="rf-pgr"><button class="rf-btn" data-rf="pg" data-d="-1" data-n="${N}" aria-label="${t('Page précédente', 'Previous page')}">${ico('chevron-left', 18)}</button><b>${t('Page', 'Page')} ${g + 1}/${N}</b><button class="rf-btn" data-rf="pg" data-d="1" data-n="${N}" aria-label="${t('Page suivante', 'Next page')}">${ico('chevron-right', 18)}</button></div>${foot}`); };
  const rarTxt = R0 => `<em style="color:${RF.RAR[R0.r].col};font-style:normal;font-weight:800;font-size:12px">${esc(nm(RF.RAR[R0.r].n))}</em>`;
  const unkTile = (id, sz) => `<span class="rf-rune rf-unk"${sz ? ` style="--rs:${sz}px"` : ''}><span class="rf-rt">${ico('circle-help', 18)}</span></span>`;
  /* Rune pas encore obtenue : les communes et peu communes disent où les trouver, les rares donnent leur chance, les légendaires gardent le secret */
  const lockHint = R0 => R0.r === 'l' ? t('Très rare : seulement dans les Paquets de Runes. Prends-la une fois pour la lire.', 'Very rare: only in Rune Packs. Take it once to read it.') : R0.r === 'r' ? t('Rare : environ 1 Rune sur 20 en Boutique et dans les Paquets de Runes. Prends-la une fois pour la lire.', 'Rare: about 1 Rune in 20 in the Shop and in Rune Packs. Take it once to read it.') : R0.r === 'u' ? t('Environ 1 Rune sur 4 en Boutique et dans les Paquets de Runes. Prends-la une fois pour la lire.', 'About 1 Rune in 4 in the Shop and in Rune Packs. Take it once to read it.') : t('Souvent en Boutique et dans les Paquets de Runes. Prends-la une fois pour la lire.', 'Often in the Shop and in Rune Packs. Take it once to read it.');
  function albumDet(id) {
    if (!id) return `<p class="rf-dimt">${t('Une Rune entre dans l’album la première fois que tu l’obtiens. Touche une case pour la lire.', 'A Rune enters the collection the first time you get it. Tap a tile to read it.')}</p>`;
    const R0 = RF.RUNES[id], got = meta().al.includes(id), lkd = !got && lockedIds().includes(id);
    return `<div class="rf-row">${got ? runeTile(id, {plain: 1, sz: 48}) : unkTile(id, 48)}<div><b>${got ? esc(nm(R0.n)) : lkd ? t('Bloquée', 'Locked') : t('À trouver', 'Not found yet')}</b> · ${rarTxt(R0)}<p style="font-size:13px">${got ? esc(t(...R0.d(DUMMY))) : lkd ? (RF.CHAL[id].hid ? '?????' : `<b style="color:#fde68a">${t('Défi', 'Challenge')}${CL()}</b>${esc(nm(RF.CHAL[id].d))}`) : lockHint(R0)}</p></div></div>`;
  }
  function popHtml() {
    if (!pop) return '';
    if (pop.t === 'arm') { const a = RF.armOf(run, pop.id); if (!a) return '';
      return bubble('#rf-hand', esc(nm(RF.ARMS[a.w].n)), rich(armTxt(a)) + `<small>${isAr(a.w) ? t('Pose-la sur une carte que tu gardes : c’est définitif, et tu pioches à la place. Si tu joues ou défausses cette carte, l’armure est perdue pour le combat.', 'Place it on a card you keep: it is final, and you draw a replacement. If you play or discard that card, the armor is lost for this fight.') : t('Pose-la sur une carte : c’est définitif, et tu pioches à la place. Elle agit quand cette carte est jouée.', 'Place it on a card: it is final, and you draw a replacement. It acts when that card is played.')}</small>`, isAr(a.w) ? badge(t('Carte d’armure', 'Armor card'), '#1e40af') : badge(t('Carte d’arme', 'Weapon card'), '#9a3412'), '').replace('rf-pop rf-bub', 'rf-pop rf-bub rf-bpass'); }
    if (pop.t === 'rune') { const id = pop.id, k = run.runes.indexOf(id); if (k < 0) return ''; const R0 = RF.RUNES[id], why = offTxt(id, k), cp = copyOf(id, k);
      return bubble(`.rf-stage .rf-sp.rf-rune[data-rid='${id}']`, esc(nm(R0.n)), rich(t(...R0.d(run))) + (cp ? `<small>${t('Elle copie en ce moment', 'Right now it copies')}${CL()}${esc(nm(RF.RUNES[cp].n))}</small>` : ''), badge(nm(RF.RAR[R0.r].n), RF.RAR[R0.r].col),
        `<button class="rf-btn rf-gld" data-rf="sell" ${busy ? 'disabled' : ''}>${t('Vendre', 'Sell')} · ${ico('coins', 15)} +${RF.sellPrice(run, id)}</button>`,
        (why ? `<p class="rf-warn">${ico(why.lock ? 'lock' : 'circle-help', 15)}<span>${why.txt}</span></p>` : '') + `<p class="rf-bnote">${t('Glisse-la pour la déplacer : elles jouent de gauche à droite. Vers le bas pour la vendre.', 'Drag it to move it: they trigger left to right. Drag down to sell.')}</p>`); }
    if (pop.t === 'cons') { const id = run.cons[pop.k]; if (!id) return ''; const C = RF.CONS[id], f = run.fight, inF = screen === 'fight' && f && !f.over, need = C.kind === 'parch' ? C.sel : [0, 0], n = inF ? f.sel.length + (armSel != null && !f.sel.includes(armSel) ? 1 : 0) : 0, ok = need[1] === 0 || (inF && n >= need[0] && n <= need[1]);
      const hint = id === 'p_mort' && inF && f.hand.some(x => RF.armOf(run, x)) ? t(`Cartes choisies : ${n}. Arme à droite : tu gagnes une arme. Arme à gauche : tu la perds. Choisis l’autre carte d’abord, puis l’arme.`, `Cards selected: ${n}. Weapon on the right: you gain a weapon. Weapon on the left: you lose it. Pick the other card first, then the weapon.`) : need[1] > 0 ? (inF ? t(`Cartes choisies dans ta main : ${n}.`, `Cards selected in your hand: ${n}.`) : t('À utiliser pendant un combat, sur des cartes choisies dans ta main.', 'Use it during a fight, on cards selected in your hand.')) : '';
      return bubble(`#rf-cons [data-k='${pop.k}']`, esc(nm(C.n)), rich(t(...C.d(run))) + (hint ? `<small>${hint}</small>` : ''), badge(C.kind === 'grim' ? t('Grimoire', 'Grimoire') : t('Parchemin', 'Scroll'), C.kind === 'grim' ? '#0e7490' : '#6d28d9'),
        `<div class="rf-btns"><button class="rf-btn rf-gld" data-rf="csell" ${busy ? 'disabled' : ''}>${t('Vendre', 'Sell')} +1</button><button class="rf-btn rf-pri" data-rf="cuse" ${ok && !busy ? '' : 'disabled'}>${t('Utiliser', 'Use')}</button></div>`); }
    if (pop.t === 'sitem') { const o = run.shop && run.shop.items[pop.k]; if (!o) return ''; const isR = o.t === 'rune', D = isR ? RF.RUNES[o.id] : RF.CONS[o.id], full = isR ? run.runes.length >= RF.slots(run) : run.cons.length >= RF.consSlots(run), poor = run.gold < o.p;
      return bubble(`.rf-scroll [data-rf='sitem'][data-k='${pop.k}']`, esc(nm(D.n)), rich(t(...D.d(run))), isR ? badge(nm(RF.RAR[D.r].n), RF.RAR[D.r].col) : badge(D.kind === 'grim' ? t('Grimoire', 'Grimoire') : t('Parchemin', 'Scroll'), D.kind === 'grim' ? '#0e7490' : '#6d28d9'),
        `<button class="rf-btn rf-gld" data-rf="buy" ${!poor && !o.sold ? '' : 'disabled'}>${t('Acheter', 'Buy')} · ${o.p ? ico('coins', 15) + ' ' + o.p : t('gratuit', 'free')}</button>`,
        poor ? `<p class="rf-bnote rf-bad">${t(`Il te manque ${o.p - run.gold} Or.`, `You are ${o.p - run.gold} Gold short.`)}</p>` : full ? `<p class="rf-bnote rf-bad">${isR ? t('Tes places de Runes sont pleines : vends-en une d’abord.', 'Your Rune slots are full: sell one first.') : t('Tes places sont pleines : utilise ou vends un Parchemin d’abord.', 'Your slots are full: use or sell a Scroll first.')}</p>` : ''); }
    if (pop.t === 'spack') { const o = run.shop && run.shop.packs[pop.k]; if (!o) return ''; const P = RF.PACKS[o.k], c = PKC[o.k];
      return bubble(`.rf-scroll [data-rf='spack'][data-k='${pop.k}']`, esc(nm(P.n)), rich(nm(P.d)), badge(t('Paquet', 'Pack'), c[0]), `<button class="rf-btn rf-gld" data-rf="open" ${run.gold >= o.p && !o.sold ? '' : 'disabled'}>${t('Ouvrir', 'Open')} · ${ico('coins', 15)} ${o.p}</button>`, run.gold < o.p ? `<p class="rf-bnote rf-bad">${t(`Il te manque ${o.p - run.gold} Or.`, `You are ${o.p - run.gold} Gold short.`)}</p>` : ''); }
    if (pop.t === 'svo') { const k = (run.vOffer || [])[pop.k]; if (!k) return ''; const p = RF.price(run, RF.TUNE.vouch);
      return bubble(`.rf-scroll [data-rf='svo'][data-k='${pop.k}']`, esc(nm(RF.VOUCH[k].n)), rich(nm(RF.VOUCH[k].d)), badge(t('Bon : dure toute la descente', 'Voucher: lasts the whole run'), '#be185d'),
        `<button class="rf-btn rf-gld" data-rf="vbuy" ${run.gold >= p ? '' : 'disabled'}>${t('Acheter', 'Buy')} · ${ico('coins', 15)} ${p}</button>`, run.gold < p ? `<p class="rf-bnote rf-bad">${t(`Il te manque ${p - run.gold} Or.`, `You are ${p - run.gold} Gold short.`)}</p>` : ''); }
    if (pop.t === 'hands') return sheet(`<h2>${t('Tes mains', 'Your hands')}</h2><table class="rf-tbl">${RF.HK.slice().reverse().map(k => { const v = RF.handVal(run, k); return `<tr><td><b>${esc(nm(RF.HANDS[k].n))}</b></td><td>${t('niv.', 'lvl')} ${v.lv}</td><td class="rf-c">${v.ch}</td><td class="rf-m">× ${v.mu}</td><td style="text-align:right;color:#a39d90">${run.hl[k].n}×</td></tr>`; }).join('')}</table><p class="rf-dimt">${t('Les Grimoires montent une main d’un niveau. Dernière colonne : combien de fois tu l’as jouée.', 'Grimoires level up a hand. Last column: how many times you played it.')}</p>`);
    if (pop.t === 'deck') { const f = run.fight && !run.fight.over ? run.fight : null, pile = f ? f.pile : null, gone = c => pile && !pile.includes(c.id) ? 'rf-gone' : '', L0 = land(), z0 = safe(), cw = L0 ? 36 : 42, wS = L0 ? el.clientWidth - z0.l - z0.r - 16 - 150 - 24 - 232 - 52 : Math.min(el.clientWidth, 640) - 32 - 52;
      const row = (lab, cs) => { if (!cs.length) return ''; const st = cs.length > 1 ? Math.min(cw + 3, (wS - cw) / (cs.length - 1)) : cw; return `<div class="rf-drow">${lab}<div class="rf-dfan" style="--cw:${cw}px;--st:${st.toFixed(1)}px">${cs.map(c => cardHtml(c, {cls: gone(c), style: `--cw:${cw}px`})).join('')}</div></div>`; };
      const left = cs => pile ? `${cs.filter(c => pile.includes(c.id)).length}/${cs.length}` : cs.length, stones = run.deck.filter(c => c.en === 'pierre'), arms = run.arms || [];
      const live = c => !pile || pile.includes(c.id), num = run.deck.filter(c => c.en !== 'pierre'), cntR = r => num.filter(c => c.r === r && live(c)).length, grp = (lab, fn) => `<i><b>${lab}</b>${num.filter(c => fn(c) && live(c)).length}</i>`;
      const stat = `<p class="rf-dkn"><b>${esc(nm(RF.DECKS[run.deck0].n))}</b> · ${esc(nm(RF.DECKS[run.deck0].d))}</p><div class="rf-drk">${[14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map(r => { const n = cntR(r); return `<i class="${n ? '' : 'rf-z'}"><b>${RF.rankTxt(r, en())}</b>${n}</i>`; }).join('')}</div><div class="rf-drk rf-drg${(run.arms || []).length ? ' rf-drg4' : ''}">${grp(t('As', 'Aces'), c => c.r === 14)}${grp(t('Figures', 'Faces'), c => c.r >= 11 && c.r <= 13)}${grp(t('Nombres', 'Numbers'), c => c.r <= 10)}${(run.arms || []).length ? `<i class="rf-dka"><b>${[...new Set(run.arms.map(a => a.w))].map(w => esc(nm(ASH[w]))).join(' + ')}</b>${run.arms.filter(a => !pile || pile.includes(a.id)).length}</i>` : ''}</div>`;
      return sheet(`<div class="rf-dk2"><div class="rf-dkl"><h2>${t('Ton paquet', 'Your deck')} · ${run.deck.length + (run.arms || []).length}</h2>${stat}${pile ? `<p style="font-size:13px">${t(`${pile.length} cartes à piocher : les comptes sont ce qu’il reste, les cartes sombres sont déjà sorties.`, `${pile.length} cards left to draw: counts show what remains, dark cards are already out.`)}</p>` : ''}</div><div class="rf-deck">${RF.SK.map(s => { const cs = run.deck.filter(c => c.s === s && c.en !== 'pierre').sort((a, b) => b.r - a.r); return row(`<i style="color:${EC[s]}">${ico(EI[s], 17)}<span>${left(cs)}</span></i>`, cs); }).join('')}${(sp => row(`<i style="color:${arms.length ? (isAr(arms[0].w) ? '#93c5fd' : '#fbbf24') : '#cbd5e1'}">${ico(arms.length ? AIC[arms[0].w] : 'gem', 17)}<span>${left(sp)}</span></i>`, sp))(arms.concat(stones))}</div></div>`); }
    if (pop.t === 'info') { const st = RF.stats(run), vs = run.vo.includes(pop.v) ? pop.v : run.vo[0];
      const p1 = `<p><b>${esc(nm(RF.DECKS[run.deck0].n))}</b> · ${esc(nm(RF.DECKS[run.deck0].d))}</p><p>${t('Mise', 'Stake')} <b>${esc(nm(RF.STAKES[run.stake].n))}</b> · ${t('Classe', 'Class')} <b>${esc(nm(RF.CLASSES[run.cls].n))}</b> (${esc(nm(RF.CLASSES[run.cls].d))})</p>
        <div class="rf-kv"><i><b>${run.hp}/${run.hpMax}</b>${t('PV', 'HP')}</i><i><b>${st.hands}</b>${t('Frappes', 'Strikes')}</i><i><b>${st.discards}</b>${t('Défausses', 'Discards')}</i><i><b>${st.size}</b>${t('cartes en main', 'cards in hand')}</i><i><b>${st.slots}</b>${t('places de Rune', 'Rune slots')}</i><i><b>${st.icap}</b>${t('Or d’intérêts max', 'max interest')}</i></div>
        <h4>${t('Bons', 'Vouchers')}${run.vo.length ? ' · ' + run.vo.length : ''}</h4>${run.vo.length ? `<div class="rf-vts">${run.vo.map(k => `<button class="rf-vt${k === vs ? ' rf-on' : ''}" data-rf="vsel" data-v="${k}" aria-label="${esc(nm(RF.VOUCH[k].n))}">${pic('bons', k) || ico('ticket', 16)}</button>`).join('')}</div><p class="rf-pl">${pic('bons', vs) || ico('ticket', 13)}<span><b>${esc(nm(RF.VOUCH[vs].n))}</b> · ${esc(nm(RF.VOUCH[vs].d))}</span></p>` : `<p class="rf-dimt">${t('Aucun pour l’instant : un Bon est en vente à chaque Profondeur.', 'None yet: one Voucher is on sale each Depth.')}</p>`}
        ${(run.qt || []).length || run.invest || run.nextSize ? `<h4>${t('Insignes en attente', 'Pending tags')}</h4>${run.qt.slice(0, 2).map(k => tagLine(k)).join('')}${run.invest ? tagLine('invest', ` ×${run.invest}`) : ''}${run.nextSize ? tagLine('jongle') : ''}` : ''}`;
      const btn2 = `<div class="rf-btns" style="margin-top:8px"><button class="rf-btn rf-sm" data-rf="help">${ico('circle-help', 14)} ${t('Comment jouer', 'How to play')}</button><button class="rf-btn rf-sm" data-rf="quit">${ico('flag', 14)} ${t('Abandonner la descente', 'Give up this run')}</button></div>`, p2 = prefs() + btn2;
      const cut = p1.indexOf('<h4>');
      return pager(t('Ma descente', 'My run'), land() ? [p1.slice(0, cut), p1.slice(cut), prefs(1), prefs(2) + btn2] : [p1, p2]); }
    if (pop.t === 'opts') return land() ? pager(t('Réglages', 'Settings'), [prefs(1), prefs(2)]) : sheet(`<h2>${t('Réglages', 'Settings')}</h2>${prefs()}`);
    if (pop.t === 'dbg') { const L = logAll(); return sheet(`<h2>${t('Journal de test', 'Test log')}</h2><p class="rf-dimt">${t('Ce que les fenêtres du Puits ont fait sur ce téléphone (rien n’est envoyé). Si une fenêtre se ferme d’elle-même, copie ce journal et envoie-le.', 'What the Well’s windows did on this phone (nothing is sent). If a window closes unexpectedly, copy this log and send it.')}</p><pre class="rf-log" id="rf-log">${L.length ? esc(L.join('\n')) : t('Rien pour l’instant.', 'Nothing yet.')}</pre>`,
      `<div class="rf-btns"><button class="rf-btn rf-gld" data-rf="dbgc">${ico('copy', 15)} ${t('Copier', 'Copy')}</button><button class="rf-btn" data-rf="popx">${t('Fermer', 'Close')}</button></div>`, 1); }
    if (pop.t === 'quit') return sheet(`<h2>${t('Abandonner la descente?', 'Give up this run?')}</h2><p>${t('La descente s’arrête ici. Tes records et ton album sont gardés.', 'The run ends here. Your records and collection are kept.')}</p>`, `<button class="rf-btn rf-red" data-rf="quit2">${t('Oui, abandonner', 'Yes, give up')}</button>`);
    if (pop.t === 'album') { const m = meta(), ids = Object.keys(RF.RUNES), LK = lockedIds();
      return sheet(`<h2>${t('Album des Runes', 'Rune collection')} · ${m.al.length}/${ids.length}<small class="rf-nwn" id="rf-nwn"${(m.nw || []).length ? '' : ' hidden'}>${(m.nw || []).length} ${t((m.nw || []).length > 1 ? 'nouvelles' : 'nouvelle', 'new')}</small></h2><div class="rf-adet" id="rf-adet">${albumDet(pop.id)}</div>${['c', 'u', 'r', 'l'].map(r => { const L = ids.filter(id => RF.RUNES[id].r === r);
        return `<h4 style="color:${RF.RAR[r].col}">${esc(nm(RF.RAR[r].n))} · ${L.filter(id => m.al.includes(id)).length}/${L.length}</h4><div class="rf-alb">${L.map(id => m.al.includes(id) ? runeTile(id, {act: 'alr', plain: 1, cls: (pop.id === id ? 'rf-on' : '') + ((m.nw || []).includes(id) ? ' rf-new' : '')}) : `<button class="rf-rune rf-unk${pop.id === id ? ' rf-on' : ''}" data-rf="alr" data-rid="${id}" aria-label="${t('Rune inconnue', 'Unknown Rune')}"><span class="rf-rt">${ico(LK.includes(id) ? 'lock' : 'circle-help', 18)}</span></button>`).join('')}</div>`; }).join('')}`); }
    if (pop.t === 'intent') { const li = (k, fr, e2) => `<p>${ico(INT[k][0], 14)} <b>${esc(nm(INT[k][1]))}</b> · ${t(fr, e2)}</p>`;
      const i1 = `<p>${t('La case à droite de sa vie annonce ce qu’il fera après ta prochaine Frappe, s’il est encore debout. Défausser ne le fait pas agir.', 'The box next to its health shows what it will do after your next Strike, if it is still standing. Discarding does not make it act.')}</p>${run && run.fight ? `<p>${elChip(run.fight.foe.el, t('Son élément :', 'Its element:'))} ${t('il résiste à ses Résonances.', 'it resists its Resonances.')} ${elChip(RF.weakOf(run.fight.foe.el), t('Sa faiblesse :', 'Its weakness:'), 'rf-wk')} ${t('sa Résonance multiplie ta Frappe.', 'its Resonance multiplies your Strike.')}</p>` : ''}`, i2 = `${li('atk', 'il te fait ce nombre de dégâts.', 'it deals this much damage to you.')}${li('charge', 'il ne fait rien ce tour-ci, puis frappe 2,5 fois plus fort.', 'it does nothing this turn, then hits 2.5 times harder.')}${li('big', 'le coup chargé : pare-le ou tue-le avant.', 'the charged blow: parry it or kill it first.')}${li('guard', 'ta prochaine Frappe perd ce nombre de dégâts (la Foudre la traverse).', 'your next Strike loses this much damage (Storm goes through).')}${li('rage', 'son attaque monte de 30 % pour le reste du combat.', 'its attack rises by 30% for the rest of the fight.')}${li('flee', 'ta dernière Frappe : s’il survit, il te frappe 3 fois plus fort et tu fuis sans Or.', 'your last Strike: if it survives, it hits you 3 times harder and you flee with no Gold.')}`, i3 = `<p class="rf-dimt">${t('Le Rempart (Givre) et la Parade bloquent ses attaques. La Brûlure (Feu) le blesse juste avant qu’il agisse : s’il en meurt, il ne frappe pas.', 'Bulwark (Frost) and the Parry block its attacks. Burn (Fire) hurts it right before it acts: if that kills it, it does not strike.')}</p>`;
      return land() ? pager(t('Ce que fait l’ennemi', 'What the enemy does'), [i1 + i3, i2]) : sheet(`<h2>${t('Ce que fait l’ennemi', 'What the enemy does')}</h2>${i1}${i2}${i3}`); }
    if (pop.t === 'hero') { const F = fam(), f = run.fight;
      return sheet(`<h2>${t('Ton héros', 'Your hero')}</h2><p><b>${esc(nm(RF.CLASSES[run.cls].n))}</b> · ${esc(nm(RF.CLASSES[run.cls].d))}</p><p>${ico('heart', 13)} ${run.hp}/${run.hpMax} ${t('PV', 'HP')}${run.forme ? ' · ' + t(`+${run.forme} grâce à tes séances de la semaine`, `+${run.forme} from this week’s sessions`) : ''}</p>
        ${heroLine(run.hero)}
        <p>${ico('shield', 13)} <b>${t('Parade', 'Parry')}</b> · ${F ? t(`${esc(F.name)} bloque en entier la prochaine attaque. Une fois par Profondeur (ses 3 combats).`, `${esc(F.name)} fully blocks the next attack. Once per Depth (its 3 fights).`) : t('Bloque en entier la prochaine attaque. Une fois par Profondeur (ses 3 combats).', 'Fully blocks the next attack. Once per Depth (its 3 fights).')} ${f && f.pUsed && !f.parade ? t('Déjà utilisée dans cette Profondeur.', 'Already used this Depth.') : ''}</p>
        <p class="rf-dimt">${t('À 0 PV, la descente est finie. Tu te soignes au Feu de camp de la boutique, en battant un Boss, et avec la Résonance d’Ombre.', 'At 0 HP the run is over. You heal at the shop’s Campfire, by beating a Boss, and with Shadow Resonance.')}</p>`); }
    if (pop.t === 'raid') return sheet(`<h2>${t('L’expédition commence', 'The expedition begins')}</h2>${raidSteps()}
      <p>${t('Les deux premiers combats servent à te renforcer : gagne de l’Or, puis achète des Runes et des cartes à la boutique.', 'The first two fights make you stronger: earn Gold, then buy Runes and cards at the shop.')}</p>
      <p>${t('Ensuite, frappe le boss le plus fort possible. Tous tes dégâts sur lui partent à la guilde, même s’il ne tombe pas.', 'Then hit the boss as hard as you can. All your damage to it goes to the guild, even if it does not fall.')}</p>
      <p><b>${esc(run.raid.name)}</b> · ${t('faible à', 'weak to')} ${elChip(RF.weakOf(run.raid.el), '')}</p>
      ${run.raid.broken ? `<p style="color:#fde68a">${t('Posture brisée : tes dégâts comptent 1,5 fois.', 'Posture broken: your damage counts 1.5 times.')}</p>` : ''}${run.raid.relays.includes('mar') ? `<p style="color:#fde68a">${t('Relais de ta guilde : une Frappe de plus contre le boss.', 'Relay from your guild: one more Strike against the boss.')}</p>` : ''}${run.raid.relays.includes('poi') ? `<p style="color:#fde68a">${t('Relais de ta guilde : le boss brûle déjà.', 'Relay from your guild: the boss already burns.')}</p>` : ''}`, `<button class="rf-btn rf-red" data-rf="popx">${t('C’est parti', 'Let’s go')}</button>`, 1);
    if (pop.t === 'drop') return sheet(`<h2>${t('Abandonner la descente en cours?', 'Give up the current run?')}</h2><p>${t('Une nouvelle descente coûte 1 Clé. Celle en cours s’arrête ici et te paie ce qu’elle a gagné.', 'A new run costs 1 Key. The current one ends here and pays what it earned.')}</p>`, `<button class="rf-btn rf-red" data-rf="dropok">${t('Nouvelle descente', 'New run')} · ${t('1 Clé', '1 Key')}</button>`);
    if (pop.t === 'tut') { const li = (k, c, fr, e2) => `<div class="rf-row"><span class="rf-pk" style="--pa:${c};--pb:#111;width:44px;height:44px">${ico(k, 22)}</span><div><p>${t(fr, e2)}</p></div></div>`;
      return `<div class="rf-pop" data-rf="popx"><div class="rf-sheet" data-rf="stay"><div class="rf-shb"><h2>${t('Le duel en 4 lignes', 'The duel in 4 lines')}</h2>
        ${li('sword', '#2563eb', '<b>Frappe</b> avec une main de poker : points × multi = tes dégâts.', '<b>Strike</b> with a poker hand: chips × mult = your damage.')}
        ${li('eye', '#b91c1c', '<b>L’ennemi annonce son coup</b> à côté de sa vie. Il le fait après ta Frappe, s’il est encore debout.', '<b>The enemy shows its move</b> next to its health. It does it after your Strike, if it still stands.')}
        ${li('flame', '#c2410c', '<b>3 cartes du même élément</b> jouées ensemble : une Résonance. L’élément qui bat le sien multiplie tes dégâts.', '<b>3 cards of one element</b> played together: a Resonance. The element that beats its own multiplies your damage.')}
        ${li('shield', '#0369a1', '<b>La Parade</b> bloque une attaque par Profondeur. À 0 PV, la descente est finie.', '<b>The Parry</b> blocks one attack per Depth. At 0 HP the run is over.')}
        </div><div class="rf-shf"><button class="rf-btn rf-red" data-rf="popx">${t('Compris', 'Got it')}</button></div></div></div>`; }
    if (pop.t === 'help') { const P = [`<p>${t('<b>Le duel.</b> Ton ennemi a une vie, toi aussi. À chaque Frappe tu joues de 1 à 5 cartes : la main de poker donne des points × un multi = tes dégâts. S’il est encore debout, il fait ce qu’il annonce à côté de sa vie. À bout de Frappes, il te frappe dans le dos : au moins ' + Math.round(RF.TUNE.fleeHp[0] * 100) + ' % de ta vie max (' + Math.round(RF.TUNE.fleeHp[1] * 100) + ' % pour le gros ennemi, ' + Math.round(RF.TUNE.fleeHp[2] * 100) + ' % pour le Boss), et tu repars sans Or.', '<b>The duel.</b> Your enemy has health, and so do you. Each Strike you play 1 to 5 cards: the poker hand gives chips × mult = your damage. If it still stands, it does what it shows next to its health. Out of Strikes, it strikes you in the back: at least ' + Math.round(RF.TUNE.fleeHp[0] * 100) + '% of your max health (' + Math.round(RF.TUNE.fleeHp[1] * 100) + '% for the big foe, ' + Math.round(RF.TUNE.fleeHp[2] * 100) + '% for the Boss), and you leave with no Gold.')}</p>`, `<p>${t('<b>Les mains.</b> Carte haute, Paire, Double paire, Brelan, Suite (5 valeurs qui se suivent), Couleur (5 du même élément), Full, Carré, Quinte flush. Seules les cartes qui forment la main donnent des points.', '<b>Hands.</b> High card, Pair, Two pair, Three of a kind, Straight (5 ranks in a row), Flush (5 of one element), Full house, Four of a kind, Straight flush. Only the cards that make the hand give chips.')}</p>`, `<p>${t('<b>Les Résonances.</b> 3 cartes jouées du même élément, même hors de la main : <b>Feu</b> = Brûlure (dégâts en plus avant son action), <b>Givre</b> = Rempart (bloque sa prochaine attaque), <b>Foudre</b> = Surcharge (Défausses en plus, traverse la Carapace), <b>Ombre</b> = Drain (te soigne). 4 ou 5 cartes : plus fort.', '<b>Resonances.</b> 3 played cards of one element, even outside the hand: <b>Fire</b> = Burn (extra damage before it acts), <b>Frost</b> = Bulwark (blocks its next attack), <b>Storm</b> = Overload (extra Discards, goes through Carapace), <b>Shadow</b> = Drain (heals you). 4 or 5 cards: stronger.')}</p>`, `<p>${t('<b>Faiblesse.</b> Chaque lieu a son élément. Les ennemis y résistent, et l’élément qui le bat multiplie toute ta Frappe : le Feu bat le Givre, le Givre bat la Foudre, la Foudre bat l’Ombre, l’Ombre bat le Feu.', '<b>Weakness.</b> Each place has its element. Enemies resist it, and the element that beats it multiplies your whole Strike: Fire beats Frost, Frost beats Storm, Storm beats Shadow, Shadow beats Fire.')}</p>`, `<p>${t('<b>Frappes et Défausses.</b> Défausser change tes cartes sans le laisser agir. À ta dernière Frappe, s’il survit, il te frappe 3 fois plus fort et tu fuis sans Or. À 0 PV, la descente est finie.', '<b>Strikes and Discards.</b> Discarding swaps your cards without letting it act. On your last Strike, if it survives, it hits you 3 times harder and you flee with no Gold. At 0 HP the run is over.')}</p>`, `<p>${t('<b>La Parade.</b> Une fois par Profondeur (ses 3 combats), ton familier bloque une attaque en entier. Garde-la pour le Boss ou le gros coup.', '<b>The Parry.</b> Once per Depth (its 3 fights), your familiar fully blocks one attack. Save it for the Boss or the heavy hit.')}</p>`, `<p>${t('<b>Les Runes</b> jouent de gauche à droite : mets celles qui multiplient (×) à droite. Glisse-les pour les ranger, comme tes cartes. Une Rune grise avec un cadenas est bloquée par la règle du Boss : touche-la pour savoir pourquoi.', '<b>Runes</b> trigger left to right: put the ones that multiply (×) on the right. Drag them to reorder, like your cards. A gray Rune with a padlock is blocked by the Boss rule: tap it to see why.')}</p>`, `<p>${t('<b>Entre deux combats.</b> Tu peux sauter le petit ou le gros ennemi contre un insigne. La boutique vend des Runes, des Grimoires (montent une main), des Parchemins (changent tes cartes), des Paquets et un Bon par Profondeur ; le Feu de camp te soigne. Garder de l’Or rapporte des intérêts.', '<b>Between fights.</b> You can skip the small or big foe for a Tag. The shop sells Runes, Grimoires (level up a hand), Scrolls (change your cards), Packs and one Voucher per Depth; the Campfire heals you. Saving Gold earns interest.')}</p>`, `<p>${t('<b>Ton entraînement compte.</b> Chaque séance des 7 derniers jours te donne 3 PV max (15 au plus), et tes séances débloquent des paquets de départ.', '<b>Your training counts.</b> Each session in the last 7 days gives you 3 max HP (15 at most), and your sessions unlock starting decks.')}</p>`], per = land() ? 2 : 3, pages = []; for (let i = 0; i < P.length; i += per) pages.push(P.slice(i, i + per).join(''));
      return pager(t('Comment jouer', 'How to play'), pages); }
    return '';
  }

  /* ---------- Dessiner la page, puis poser les sprites à leur place ---------- */
  const SCR = {hall: hallHtml, select: selectHtml, fight: fightHtml, win: winHtml, fail: failHtml, shop: shopHtml, pack: packHtml, end: endHtml};
  const moodOf = () => !run ? 'hall' : screen === 'shop' ? 'shop' : screen === 'end' && run.over !== 'win' ? 'dead' : RF.biome(run.ante).el;
  /* Largeur de base d'une carte : selon la largeur de l'écran, et réduite sur un écran peu haut pour que les boutons restent visibles */
  /* Téléphone tenu de côté : écran large et bas (la même condition que le bloc CSS « paysage ») */
  const land = () => { const W = el ? el.clientWidth : 0, H = el ? el.clientHeight : 0; return W > H && H > 0 && H <= 560; };
  /* Zones du système (barre d'état, barre de gestes, encoche) : le CSS les connaît (env), pas le JavaScript ; on les lit dans une sonde invisible (.rf-safe) */
  const safe = () => { const p0 = q('.rf-safe'); if (!p0) return {t: 0, r: 0, b: 0, l: 0}; const c = getComputedStyle(p0), n = v => parseFloat(v) || 0; return {t: n(c.paddingTop), r: n(c.paddingRight), b: n(c.paddingBottom), l: n(c.paddingLeft)}; };
  let FH = 0, LOW = false;   /* hauteur vraiment libre, et palier « très bas » du paysage : mis à jour par setCw() */
  const cwBase = () => { const W = el.clientWidth || 390, H = el.clientHeight || 800;
    if (land()) return Math.round(clamp(Math.min(Math.floor(((FH || H) - 172) / 3.1), Math.floor((W * .66 - 30) / 5.3)), 40, 86));   /* la table et la main se partagent la hauteur, à droite */
    return Math.round(clamp(Math.min(Math.floor(Math.min(W - 20, 560) / 5.3), Math.floor((H - 500) / 1.4)), 40, 86)); };
  function setCw() { if (!wrap) return; const z = safe(); FH = (el.clientHeight || 0) - z.t - z.b; LOW = land() && FH < 362; el.classList.toggle('rf-lh', LOW); wrap.style.setProperty('--cw', cwBase() + 'px'); }
  /* Fenêtres (12.229.0). drawPop ne touche à l'écran que si la fenêtre a changé : un redessin du combat, un écran qui change de taille ou une image qui arrive ne la font plus
     clignoter (avant, chacun la reconstruisait et rejouait son arrivée). Une fenêtre déjà ouverte qui change de contenu est remplacée sur place, sans animation, au même défilement.
     Si sa construction échoue, l'ancienne est retirée proprement et l'erreur est notée au journal. */
  let popSig = '', popKind = '', popAt = 0, popWhy = '';
  function drawPop() {
    const pp = el.querySelector('.rf-pop'); let h = '';
    if (pop) { try { h = popHtml(); } catch (e) { dbg(`erreur en dessinant « ${pop.t} » : ${e && e.message}`); if (pp && popKind === pop.t) return; h = ''; } }   /* une erreur en redessinant ne ferme jamais une fenêtre déjà ouverte */
    if (!h) { if (pp) { pp.remove(); dbg(`fermée « ${popKind} »${popWhy ? ' par ' + popWhy : pop ? ' (plus rien à montrer)' : ''}`); } pop = null; popSig = popKind = popWhy = ''; return; }
    if (pp && h === popSig) { placeBub(); return; }
    const d = document.createElement('div'); d.innerHTML = h; const nw = d.firstElementChild; if (!nw) { if (pp) pp.remove(); pop = null; popSig = popKind = ''; return; }
    if (pp && popKind === pop.t) { const s0 = pp.querySelector('.rf-shb'), y = s0 ? s0.scrollTop : 0; nw.classList.add('rf-still'); pp.replaceWith(nw); const s1 = nw.querySelector('.rf-shb'); if (s1 && y) s1.scrollTop = y; }
    else { if (pp) pp.remove(); el.appendChild(nw); popAt = performance.now(); dbg(`ouverte « ${pop.t} »`); }
    popSig = h; popKind = pop.t; popWhy = ''; placeBub();
  }
  let spawn = null, enterT = 0;
  function draw() {
    if (!el) return;
    let sc = run ? screen : 'hall'; if (run && sc === 'hall') sc = run.phase || 'select';
    if (sc === 'fight' && !run.fight) sc = 'select'; if (sc === 'pack' && !run.pack) sc = run.shop ? 'shop' : 'select'; if (sc === 'shop' && !run.shop) sc = 'select'; if ((sc === 'win' || sc === 'fail') && !run.fight) sc = 'select';
    screen = sc; FX.mood(moodOf());
    const old = wrap.querySelector('.rf-scroll'), st = old && lastScreen === sc ? old.scrollTop : 0;
    wrap.className = 'rf-wrap rf-s-' + sc; HC = {}; setCw(); wrap.innerHTML = SCR[sc](); split();
    const ns = wrap.querySelector('.rf-scroll'); if (ns && st) ns.scrollTop = st;
    if (lastScreen !== sc) { FX.fire('score', null); lastScreen = sc; wrap.classList.add('rf-enter'); clearTimeout(enterT); const w0 = wrap; enterT = setTimeout(() => w0.classList.remove('rf-enter'), 320); }
    if (sc === 'fight') fightSync();
    drawPop(); layout(); spawn = null;
  }
  /* Deux colonnes pour le téléphone tenu de côté (bloc CSS « paysage ») : A reçoit la barre du haut, les boutons du bas et les blocs marqués data-col="a" ; B reçoit le reste.
     En portrait les colonnes s'effacent (display:contents) et chaque bloc garde sa place d'origine par « order » : rien ne change. Appelée par draw() après chaque écran. */
  function split() {
    const A = document.createElement('div'), B = document.createElement('div'); A.className = 'rf-colA'; B.className = 'rf-colB';
    [...wrap.children].forEach((k, i) => { k.style.order = i + 1; (k.dataset.col !== 'b' && k.matches('.rf-top, .rf-btns, [data-col="a"]') ? A : B).appendChild(k); });
    wrap.append(A, B);
  }
  function layout() { if (!el || !wrap) return; syncRunes(); syncHand(); syncPack(); sig = sigNow(); placeBub(); cnt(); }
  /* compteurs des places, comme sur une table de jeu : Runes à gauche, consommables à droite */
  function cnt() { if (!run) return; setT('#rf-rcnt', `${run.runes.length}/${RF.slots(run)}`); setT('#rf-ccnt', `${run.cons.length}/${RF.consSlots(run)}`); }
  let sig = '';
  const sigNow = () => ['#rf-runes', '#rf-hand', '#rf-phand', '#rf-table'].map(s => { const r = FX.rect(q(s)); return r ? [r.x, r.y, r.w, r.h].map(Math.round).join(',') : '-'; }).join('|');

  function runeEl(id) { const d = document.createElement('div'); d.innerHTML = runeTile(id, {act: 'rinfo'}); return d.firstElementChild; }
  /* Les Runes qui ne font rien en ce moment, et pourquoi (règle du Boss, rien à copier) */
  const offNow = () => run ? RF.runeOff(run, screen === 'fight' ? run.fight : null) : {};
  /* Taille des Runes : toute la largeur libre, 54 px au plus ; sous 40 px elles se chevauchent un peu plutôt que de rapetisser */
  function fitRunes() {
    const row = q('#rf-runes'), n = row ? row.children.length : 0; if (!n) return;
    const W = row.clientWidth, H = el.clientHeight || 800, cap = land() ? (LOW ? 40 : 46) : H < 620 ? 40 : H < 720 ? 46 : 54; let size = Math.min(cap, Math.floor((W - (n - 1) * 4) / n)), g = 4;
    if (size < 40) { size = Math.min(cap, 40); g = n > 1 ? Math.min(4, (W - n * size) / (n - 1)) : 0; }
    const key = size + '|' + g.toFixed(2); if (row.dataset.fit === key) return;
    row.dataset.fit = key; row.style.setProperty('--rs', size + 'px'); row.style.setProperty('--rg', g.toFixed(2) + 'px');
  }
  function syncRunes() {
    const row = q('#rf-runes'), list = anim && anim.runes ? anim.runes : run ? run.runes : [];
    if (!run || !row) { FX.each('r:', (s, id) => FX.drop('r:' + id, {s: .3, a: 0, ms: 200})); return; }
    fitRunes();
    const slots = [...row.querySelectorAll('.rf-slot')], off = offNow();
    list.forEach((id, k) => {
      const rc = FX.rect(slots[Math.min(k, slots.length - 1)]); if (!rc) return;
      const key = 'r:' + id; let s = FX.get(key);
      if (!s) { const o = spawn && spawn[id]; s = FX.add(key, runeEl(id), {x: o ? o.cx : rc.cx, y: o ? o.cy : rc.cy - 34, s: o ? o.w / rc.w : .3, a: o ? 1 : 0, w: rc.w, h: rc.h, k: 12}); s.el.style.setProperty('--rs', rc.w + 'px'); }
      if (Math.abs(s.w - rc.w) > .5) { s.el.style.setProperty('--rs', rc.w + 'px'); FX.to(s, {w: rc.w, h: rc.h}); }
      s.el.classList.toggle('rf-off', off[id] === 'voleur' || off[id] === 'deb'); s.el.classList.toggle('rf-idle', off[id] === 'copy'); s.el.style.setProperty('--k', k);
      if (!anim) { const v = tagTxt(id); let rv = s.el.querySelector('.rf-rv');
        if (v) { if (!rv) { rv = document.createElement('span'); rv.className = 'rf-rv'; s.el.querySelector('.rf-rt').appendChild(rv); } if (rv.textContent !== v) rv.textContent = v; } else if (rv) rv.remove(); }
      if (!s.held) FX.to(s, {x: rc.cx, y: rc.cy, s: 1, a: 1, r: 0, z: 10 + k, k: 15});
    });
    FX.each('r:', (s, id) => { if (!list.includes(id)) FX.drop('r:' + id, {y: s.y - 30, s: .2, a: 0, ms: 280}); });
  }
  /* Une main en éventail : place, angle et creux selon le nombre de cartes. Les cartes nouvelles arrivent de la pioche (pile) ou montent du bas. */
  /* le portrait de l'ennemi qu'on voit : le grand sur la table (téléphone de côté) ou le petit de sa carte */
  const fartEl = () => { const b = q('#rf-fbig'); return b && b.offsetParent !== null ? b : el.querySelector('#rf-fart'); };
  function fanSync(o) {
    const hr = FX.rect(o.anchor), n = o.list.length, L1 = land(), Wd = Math.min(hr.w, 560), cw = Math.round(clamp(Math.min(cwBase(), Math.floor(Wd / Math.max(5.3, n * .66))), 36, 86)), ch = cw * 1.4;
    const step = n > 1 ? Math.min(L1 ? cw * .8 : cw + 5, (Wd - cw) / (n - 1)) : 0, x0 = hr.x + (hr.w - (step * (n - 1) + cw)) / 2 + cw / 2, mid = (n - 1) / 2, by = hr.y + hr.h - 16 - ch / 2;
    /* l'éventail : 12 px de creux et 8 degrés au plus aux deux bouts, quel que soit le nombre de cartes */
    const arc = Math.min(12, 1.2 * mid * mid), rot = Math.min(8, 1.6 * mid); let fresh = 0;
    o.list.forEach((id, k) => {
      const key = o.prefix + id, c = card(id); if (!c) return; let s = FX.get(key);
      const d = mid ? (k - mid) / mid : 0, sel = o.sel.includes(id), tx = x0 + k * step, ty = by + d * d * arc - (sel ? cw * .34 : 0), tr = d * rot;
      if (!s) {
        const e = cardEl(c, o.zone); e.style.setProperty('--cw', cw + 'px');
        if (o.pile) { e.classList.add('rf-down'); s = FX.add(key, e, {x: o.pile.cx, y: o.pile.cy - 8, r: 22, s: .5, w: cw, h: ch, k: 13, z: 20 + k});
          FX.to(s, {x: tx, y: ty, r: tr, s: 1, delay: 50 + fresh++ * 75, onStart: () => { sfx('card', k); FX.flip(key, () => e.classList.remove('rf-down'), 230); }}); }
        else { s = FX.add(key, e, {x: tx, y: ty + 90, r: tr, s: .8, a: 0, w: cw, h: ch, k: 13, z: 20 + k}); FX.to(s, {y: ty, s: 1, a: 1, delay: fresh++ * 45}); }
      } else {
        if (!busy && s.el.dataset.sg !== cardSig(c)) paint(s.el, c);
        if (Math.abs(s.w - cw) > .5) { s.el.style.setProperty('--cw', cw + 'px'); FX.to(s, {w: cw, h: ch}); }
        if (!s.held) FX.to(s, {x: tx, y: ty, r: tr, s: 1, a: 1, z: 20 + k, k: 16});
      }
      s.el.classList.toggle('rf-sel', sel); s.el.classList.remove('rf-dim'); s.el.style.setProperty('--k', k);
      if (o.mark) o.mark(s.el, c, id);
    });
    return {x0, step, cw, ch, n};
  }
  function tableSync() {
    const tr = FX.rect(q('#rf-table')), m = anim.ids.length; if (!tr || !geo || !m) return;
    const cwT = Math.min(geo.cw, 66, Math.floor((tr.w - 6 * (m - 1)) / m)), sc = cwT / geo.cw, st = cwT + 6, x0 = tr.cx - st * (m - 1) / 2;
    anim.ids.forEach((id, k) => { const s = FX.get('c:' + id); if (!s) return; const on = anim.sc.includes(id); s.el.classList.remove('rf-sel'); s.el.classList.toggle('rf-dim', !on); FX.to(s, {x: x0 + k * st, y: tr.cy + (on ? -5 : 9), r: 0, s: sc, z: 60 + k, k: 14}); });
  }
  /* La marque d'une carte qui porte une ou plusieurs armes (refaite si le dessin de la carte a été repeint) */
  function armMark(e, L) {
    const sg = L.map(a => a.w).join(','), old = e.querySelector('.rf-armb'); if ((e.dataset.am || '') === sg && (!sg || old)) return;
    e.dataset.am = sg; if (old) old.remove(); if (!sg) return;
    const Wp = L.filter(a => !isAr(a.w)), Ar = L.filter(a => isAr(a.w)), bit = (l, cls) => l.length ? `<span class="${cls}">${icoE(AIC[l[0].w])}${l.length > 1 ? `<b>×${l.length}</b>` : ''}</span>` : '';
    const sp = document.createElement('span'); sp.className = 'rf-armb' + (Wp.length ? '' : ' rf-armr'); sp.innerHTML = bit(Wp, 'rf-abw') + bit(Ar, 'rf-aba'); e.appendChild(sp);
  }
  function syncHand() {
    const hz = q('#rf-hand'), f = run && run.fight;
    if (screen !== 'fight' || !f || !hz) { FX.each('c:', (s, id) => FX.drop('c:' + id, {y: s.y + 260, a: 0, ms: 240})); geo = null; return; }
    const list = anim ? anim.hand : f.hand, fl = RF.flags(run, f);
    if (armSel != null && (anim || !f.hand.includes(armSel))) armSel = null;
    geo = fanSync({anchor: hz, list, sel: anim ? [] : armSel != null ? f.sel.concat([armSel]) : f.sel, prefix: 'c:', zone: 'h', pile: FX.rect(q('#rf-pile')), mark: (e, c, id) => { e.classList.toggle('rf-dead', !c.w && RF.debuffed(run, f, c, fl)); armMark(e, c.w ? [] : RF.armsOn(f, id)); }});
    if (anim) tableSync();
    let out = 0; const Wd = FX.size.w;
    FX.each('c:', (s, id) => { id = +id; if (list.includes(id) || (anim && anim.ids.includes(id))) return; s.el.classList.remove('rf-sel'); FX.drop('c:' + id, {x: Wd + 90, y: s.y - 50, r: 40, a: .3, k: 9, ms: 340, delay: out++ * 45, onStart: () => sfx('slide')}); });
  }
  function syncPack() {
    const hz = q('#rf-phand'), P = run && run.pack;
    if (screen !== 'pack' || !P || !P.hand || !hz) { FX.each('p:', (s, id) => FX.drop('p:' + id, {y: s.y + 220, a: 0, ms: 220})); pgeo = null; return; }
    const list = P.hand.filter(id => card(id)), fo = P.focus != null ? P.opts[P.focus] : null, order = list.filter(id => P.sel.includes(id));
    pgeo = fanSync({anchor: hz, list, sel: P.sel, prefix: 'p:', zone: 'p', mark: (e, c, id) => {
      const old = e.querySelector('.rf-tagl'), k = fo === 'p_mort' && order.length === 2 ? order.indexOf(id) : -1, txt = k === 0 ? t('change', 'changes') : k === 1 ? t('modèle', 'model') : '';
      if (old && old.textContent !== txt) old.remove(); if (txt && (!old || old.textContent !== txt)) { const sp = document.createElement('span'); sp.className = 'rf-tagl'; sp.textContent = txt; e.appendChild(sp); } }});
    FX.each('p:', (s, id) => { if (!list.includes(+id)) FX.drop('p:' + id, {s: .2, a: 0, ms: 240}); });
  }

  /* ---------- Petits effets ---------- */
  const spPos = key => { const s = FX.get(key); return s ? {x: s.x, y: s.y, w: s.w * s.s, h: s.h * s.s} : null; };
  const fitNum = (x, v) => { const n = String(v).length; x.style.fontSize = n <= 4 ? '' : n <= 6 ? '19px' : n <= 8 ? '15px' : '12px'; };
  const bump = (id, v, pw = 1) => { const x = setT(id, v); if (!x) return; fitNum(x, v); x.style.setProperty('--bs', 1 + Math.min(.4, .12 * pw)); x.style.setProperty('--br', ((Math.random() - .5) * 6 * pw).toFixed(1) + 'deg'); x.classList.remove('rf-bump'); void x.offsetWidth; x.classList.add('rf-bump'); setTimeout(() => x.classList.remove('rf-bump'), 110); };
  /* 12.244.0 : le compteur roule jusqu'à sa nouvelle valeur au lieu de sauter (4 pas en 110 ms), et saute plus fort quand la chaîne s'allonge */
  const rollV = {}, rollT = {};
  function rollTo(id, n, f, pw = 1) {
    const from = rollV[id] == null ? 0 : rollV[id]; rollV[id] = n; clearInterval(rollT[id]);
    if (!el || from === n || !isFinite(from) || !isFinite(n)) { bump(id, f(n), pw); return; }
    let k = 0; const N = 4; bump(id, f(from + (n - from) / N), pw);
    rollT[id] = setInterval(() => { k++; const v = k >= N - 1 ? n : from + (n - from) * (k + 1) / N, x = q(id); if (!x) { clearInterval(rollT[id]); return; } setT(id, f(v)); fitNum(x, f(v)); if (k >= N - 1) clearInterval(rollT[id]); }, 28);
  }
  const rollReset = () => { Object.keys(rollT).forEach(k => clearInterval(rollT[k])); Object.keys(rollV).forEach(k => { delete rollV[k]; }); };
  /* l'élément qui se déclenche : un éclair de contour bref */
  const trig = (key, again) => { const sp = key && FX.get(key); if (sp && sp.el) { sp.el.classList.remove('rf-trig', 'rf-trig2'); kickCls(sp.el, again ? 'rf-trig2' : 'rf-trig', again ? 260 : 190); } };
  const kickCls = (x, c, ms) => { if (!x) return; x.classList.remove(c); void x.offsetWidth; x.classList.add(c); if (ms) setTimeout(() => x.classList.remove(c), ms); };
  /* Un message au milieu de l'écran, au-dessus de tout (fenêtres comprises) */
  function note(msg, cls = 'rf-l-big', ms = 1500, img = '', top = '') { if (!el) return; const d = document.createElement('div'); d.className = 'rf-lab rf-note ' + cls; d.textContent = msg; if (img) d.insertAdjacentHTML('afterbegin', img); if (top) d.style.top = top; if (msg.length > 24) d.style.setProperty('--ov', '1.07');   /* un long message remplit déjà la largeur : il ne grossit presque pas en arrivant, sinon il sort de l'écran */ d.style.setProperty('--dy', '-18px'); d.style.animationDuration = ms + 'ms'; el.appendChild(d); setTimeout(() => d.remove(), ms + 60); }
  const elLab = (x, y, txt, col, o) => { const l = FX.label(x, y, txt, 'rf-l-el', o || {ms: 1100}); if (l) l.style.setProperty('--lc', col); return l; };
  const morphTxt = (sid, c) => sid === 'p_force' ? RF.rankTxt(c.r, en()) : sid === 'p_mort' ? t('Copie', 'Copy') : sid === 'p_sceau' ? nm(RF.SEAL.rouge.n) : /^p_[fgeo]$/.test(sid) ? elName(c.s) : c.en ? nm(RF.ENH[c.en].n) : '';
  /* Un Parchemin change des cartes sous nos yeux : elles se retournent et reviennent changées ; le Bûcher les brûle ; le Reflet copie de droite à gauche */
  async function morphFx(sid, ids, pre) {
    const cols = sid === 'p_pendu' ? ['#fb923c', '#ef4444', '#fde047'] : ['#c4b5fd', '#fff', '#fde68a'];
    if (sid === 'p_pendu') {
      ids.forEach(id => { const p = spPos(pre + id); if (!p) return; FX.burst(p.x, p.y, 28, cols, {up: 150, g: -40, w: p.w * .6, h: p.h * .6}); FX.label(p.x, p.y - p.h / 2 - 12, t('Détruite', 'Destroyed'), 'rf-l-x'); FX.drop(pre + id, {s: .2, a: 0, r: 30, ms: 430}); });
      sfx('burn'); await W8(500); return;
    }
    if (sid === 'p_mort' && ids.length === 2) { const a = spPos(pre + ids[0]), b = spPos(pre + ids[1]); if (a && b) await FX.shoot(b.x, b.y, a.x, a.y, cols, 230); ids = [ids[0]]; }
    ids.forEach((id, n) => { const key = pre + id, c = card(id), s = FX.get(key); if (!s || !c) return;
      FX.to(s, {delay: n * 120, onStart: () => { sfx('flip'); FX.juice(key, .2, 6); FX.flip(key, () => { paint(s.el, c); const p = spPos(key); FX.burst(p.x, p.y, 22, cols, {spread: 130, w: p.w * .5, h: p.h * .5}); const m = morphTxt(sid, c); if (m) FX.label(p.x, p.y - p.h / 2 - 12, m, 'rf-l-ag'); sfx('pop', 6 + n * 2); }, 330); }}); });
    await W8(470 + ids.length * 120);
  }
  function lvlFx(k) {
    const v = RF.handVal(run, k), H = RF.HANDS[k], z = FX.size;
    FX.label(z.w / 2, z.h * .4, `<b>${esc(nm(H.n))}</b><span>${t('niveau', 'level')} ${v.lv - 1} → ${v.lv}</span><div><i class="c">+${H.up[0]} ${t('points', 'chips')}</i> · <i class="m">+${H.up[1]} ${t('multi', 'mult')}</i></div>`, 'rf-l-lvl', {html: 1, ms: 1700, dy: -14});
    FX.burst(z.w / 2, z.h * .4, 30, ['#67e8f9', '#fff', '#a5f3fc'], {spread: 220}); sfx('levelup');
  }
  const refresh = () => { if (!el) return; if (screen === 'fight' && run && run.fight) { fightSync(); syncHand(); syncRunes(); } else draw(); };

  /* ---------- Une Frappe, coup par coup ---------- */
  const endBusy = () => { busy = false; anim = null; view = null; turbo = 1; setSpeed(); FX.fire('score', null); };
  /* Où en est la descente : sert au retour d'une erreur ou d'une reprise, pour ne jamais rester sur un écran faux */
  function settle() {
    if (!run) { draw(); return; }
    if (run.over) { metaRun(run, run.over === 'win'); store(); screen = 'end'; draw(); return; }
    store(); if (run.phase === 'win' && run.fight) { enterWin(); return; }
    screen = run.pack ? 'pack' : run.phase === 'fight' && run.fight && !run.fight.over ? 'fight' : run.phase; draw();
  }
  async function guard(fn) {
    const me = el;
    let bad = false; try { await fn(me); } catch (e) { bad = true; try { console.error(e); } catch (x) {} }
    /* 23 déc. : après une erreur, on redessine toujours l'écran de la run (avant, il restait sur l'ancien écran si busy était déjà retombé) */
    if (el === me && (busy || bad)) { endBusy(); try { settle(); } catch (x) { try { console.error(x); } catch (y) {} } }
  }
  const snapFight = () => { const f = run.fight, foe = f.foe; return {hp: run.hp, fhp: foe.hp, gold: run.gold, armor: foe.armor, burn: foe.burn, shield: f.shield, disc: f.discards, hands: f.hands, parade: f.parade, pUsed: f.pUsed, rip: f.rip ? 1 : 0, int: RF.intent(run, f), pend: 0, pile: f.pile.length}; };
  function strike() { armSel = null; if (busy || pop || !run || !run.fight || screen !== 'fight' || !RF.canPlay(run, run.fight).ok) return; busy = true; guard(turn); }
  async function turn(me) {
    const f = run.fight, ok = () => el === me, ids = f.hand.filter(id => f.sel.includes(id)), hand0 = f.hand.slice(), runes0 = run.runes.slice(), V = snapFight();
    const res = RF.play(run, f); if (!res) { busy = false; return; }
    store(); turbo = 1; setSpeed();
    view = V; V.hands = V.hands - (res.free ? 0 : 1); anim = {ids, sc: res.scoring, hand: hand0.filter(id => !ids.includes(id)), runes: runes0};
    fightSync(); syncHand(); sfx('slide'); await W8(340); if (!ok()) return;
    let step = 0, lastPass = '', fatal = false; const wall = res.pierce ? 0 : V.armor;
    /* la part de sa vie que la Frappe va lui enlever se dessine sur sa barre ; si elle suffit, le calcul s'enflamme */
    const heat = () => 1 + Math.min(1.6, step * .09), pending = e => { V.pend = Math.max(0, Math.floor(e.ch * e.mu) - wall); rollTo('#rf-dm', Math.floor(e.ch * e.mu), fmtD, .6 * heat()); const fe = fartEl(), pr = Math.min(1, V.pend / Math.max(1, V.fhp));
      if (!fatal && V.pend >= V.fhp) { fatal = true; const r = FX.rect(q('#rf-score')), fr = FX.rect(fe); if (r) FX.fire('score', {x: r.x + 10, y: r.y, w: r.w - 20}, 1.2); sfx('blaze'); sfx('lock'); FX.shake(1.5); FX.flash('#fde68a'); kickCls(fe, 'rf-doom', 520); if (fr) FX.burst(fr.cx, fr.cy, 26, ['#fde047', '#fff', '#f59e0b'], {spread: 190}); }
      else if (fe && step > 0 && V.pend > 0) { fe.style.setProperty('--qk', (1 + pr * 3).toFixed(1) + 'px'); kickCls(fe, fatal ? 'rf-qk2' : 'rf-qk', 170); }
      fightSync(); };
    const lastKey = {}; el.querySelectorAll('#rf-tot .rf-arlost').forEach(x => { x.style.visibility = 'hidden'; });   /* l'avertissement d'armure n'a plus de sens une fois la main jouée, et les étiquettes passaient dessus */
    for (const e of res.ev) {
      if (!ok()) return;
      if (e.t === 'hand') { setH('#rf-hn', `${esc(nm(RF.HANDS[e.type].n))}<small>${t('niv.', 'lvl')} ${e.lv}</small>`); rollReset(); rollTo('#rf-ch', e.ch, fmt); rollTo('#rf-mu', e.mu, fmtM); sfx('pop', 0); pending(e); await W8(360); continue; }
      const d = e.d || {}, isR = e.t === 'rune', under = isR || e.t === 'cons'; let key = null, pos = null, nl = 0;
      if (isR) { key = 'r:' + runes0[e.at]; const p = spPos(key); pos = p ? {x: p.x, y: p.y + p.h / 2 + 4} : null; }   /* 12.246.0 : collée au bas de la Rune, plus sur le nom de l'ennemi */
      else if (e.t === 'cons') { const r = FX.rect(q(`#rf-cons [data-k="${e.at}"]`)); pos = r ? {x: r.cx, y: r.y + r.h + 14} : null; }
      else if (e.t !== 'weak' && e.t !== 'hero') { key = 'c:' + e.id; const p = spPos(key); pos = p ? {x: p.x, y: p.y - p.h / 2 - 30} : null; }   /* bien au-dessus de la carte, même quand elle grossit : l'étiquette ne cache plus sa valeur (12.229.0) */
      /* 12.246.0 : file de lecture : quand une autre carte (ou une autre Rune) se déclenche, les étiquettes de la précédente s'effacent tout de suite */
      if (key && key !== lastKey[key[0]]) { const o = lastKey[key[0]]; lastKey[key[0]] = key; if (o) el.querySelectorAll('.rf-labs .rf-lab').forEach(x => { if ((x.dataset.slot || '').indexOf(o + ':') === 0) { x.classList.add('rf-labout'); setTimeout(() => x.remove(), 110); } }); }
      const slot0 = key || e.t + ':' + (e.at == null ? '' : e.at), lab = (txt, cls) => { if (!pos) return; const k = nl++, d = FX.label(pos.x, pos.y + (e.t === 'cons' ? 24 : -23) * k, txt, cls, {slot: slot0 + ':' + k, ms: 620}); if (d && d.style) d.style.setProperty('--ls', (1 + Math.min(.2, step * .015)).toFixed(2)); };
      if (e.t === 'dead') { FX.juice(key, .06, 12); lab(t('Neutralisée', 'Debuffed'), 'rf-l-x'); sfx('drop'); await W8(240); continue; }
      if (e.t === 'card') { const pk = e.id + ':' + e.pass; if (e.re && lastPass !== pk) { if (pos) { el.querySelectorAll('.rf-labs .rf-lab').forEach(x => { if ((x.dataset.slot || '').indexOf(key + ':') === 0) x.remove(); }); FX.label(pos.x, pos.y, t('Encore!', 'Again!'), 'rf-l-ag', {ms: 520, slot: key + ':0'}); } FX.juice(key, .42, 12); trig(key, 1); if (e.by >= 0 && runes0[e.by]) { FX.juice('r:' + runes0[e.by], .3, 8); trig('r:' + runes0[e.by]); } sfx('retrigger', step); await W8(230); if (!ok()) return; } lastPass = pk; }
      step++;
      if (e.t === 'weak') {
        const r = FX.rect(fartEl()); if (r) { elLab(r.cx + 30, r.cy - 16, `${t('Faiblesse', 'Weakness')} ×${fmtM(d.xm)}`, EC[e.el], {ms: 1200}); FX.burst(r.cx, r.cy, 18, [EC[e.el], '#fff'], {spread: 170}); }
        kickCls(fartEl(), 'rf-hit', 430); rollTo('#rf-mu', e.mu, fmtM, 3); FX.shake(1.6); sfx('xmult', step + 3);
      } else if (e.t === 'hero') {
        const r = FX.rect(fartEl()); if (r) elLab(r.cx - 30, r.cy - 16, `${t('Talent', 'Talent')} ${d.xm ? '×' + fmtM(d.xm) : '+' + fmtM(d.mu)}`, '#f5c542', {ms: 1100});
        rollTo('#rf-mu', e.mu, fmtM, 2); sfx('mult', step + 1);
      } else {
        if (key) { FX.juice(key, d.xm ? .34 : .22, d.xm ? 9 : 5); trig(key); }
        if (e.t === 'arm') lab(nm(RF.ARMS[e.w].n), 'rf-l-ag');
        if (isR && e.id != null) FX.juice('c:' + e.id, .12, 4);
        if (d.ch) { lab('+' + fmt(d.ch), 'rf-l-ch'); rollTo('#rf-ch', e.ch, fmt, heat()); }
        if (d.mu) { lab('+' + fmtM(d.mu), 'rf-l-mu'); rollTo('#rf-mu', e.mu, fmtM, 1.5 * heat()); }
        if (d.xm && d.xm !== 1) { lab('×' + fmtM(d.xm), 'rf-l-xm'); rollTo('#rf-mu', e.mu, fmtM, 3); FX.shake(Math.min(1, .25 + d.xm * .25)); const r = FX.rect(q('#rf-mu')); if (r) FX.burst(r.cx, r.cy, 12, ['#c084fc', '#fde047', '#fff'], {spread: 130}); }
        if (d.go) { lab('+' + d.go + ' ' + t('Or', 'Gold'), 'rf-l-go'); V.gold += d.go; }
        if (d.xm && d.xm !== 1) sfx('xmult', step); else if (d.mu) sfx('mult', step); else if (d.go) sfx('coin', step); else sfx('pop', step);
      }
      pending(e); await W8(Math.max(62, 270 - step * 15));
    }
    if (!ok()) return;
    /* le total monte, puis la Frappe part vers l'ennemi : sa vie ne baisse qu'à l'impact */
    const dmg = res.dmg, ratio = dmg / Math.max(1, V.fhp), kill = !!res.win && !res.foe, big = kill || ratio >= .45;
    FX.kick(Math.min(1.5, .2 + ratio));
    /* la case des dégâts se charge, puis la Frappe part */
    const dmb = q('#rf-dm'); clearInterval(rollT['#rf-dm']); bump('#rf-dm', fmtD(dmg), 2); kickCls(dmb, 'rf-charge'); for (let k = 0; k < 3; k++) { sfx('tick'); await W8(105); }
    if (!ok()) return; sfx('lock'); kickCls(dmb, 'rf-lockd', 260); if (big) FX.shake(1.1); await W8(150);
    if (!ok()) return;
    const src = FX.rect(dmb) || FX.rect(q('#rf-score')), fa = FX.rect(fartEl()), fbar = FX.rect(q('#rf-fbar').parentNode) || fa;
    sfx('slide'); await FX.shoot(src.cx, src.cy, fa.cx, fa.cy, ['#fde047', '#fff', '#f59e0b'], 210); if (!ok()) return;
    dmb.classList.remove('rf-charge');
    /* 12.245.0 : la formule ne s'efface plus d'un coup ; le total brille un battement pendant que le coup tombe, puis tout revient à zéro (zeroScore) */
    const zeroScore = () => { FX.fire('score', null); setH('#rf-tot', ''); setH('#rf-hn', '&nbsp;'); rollReset(); ['#rf-ch', '#rf-mu', '#rf-dm'].forEach(id => { const x = setT(id, '0'); if (x) fitNum(x, '0'); }); if (dmb) dmb.classList.remove('rf-glowd'); };
    if (dmb) dmb.classList.add('rf-glowd'); setTimeout(() => { if (el === me) zeroScore(); }, 520 / Math.max(1, turbo || 1));
    if (res.armor) FX.label(fa.cx, fa.cy - 38, `${t('Carapace', 'Carapace')} −${fmtS(res.armor)}`, 'rf-l-x');
    if (res.smash) elLab(fa.cx, fa.cy - 38, `${t('Carapace brisée', 'Carapace broken')} +${fmtS(res.smash)}`, '#fbbf24');
    else if (res.pierce) elLab(fa.cx, fa.cy - 38, t('Carapace traversée', 'Carapace pierced'), EC.e);
    V.pend = 0; V.armor = 0; V.fhp = Math.max(0, V.fhp - res.hit); fightSync();
    kickCls(fartEl(), 'rf-hit', 430);
    FX.label(fbar.cx, fbar.cy - 4, res.hit > 0 ? '−' + fmtB(res.hit) : t('Absorbé', 'Absorbed'), 'rf-l-dm', {ms: 1000, dy: -40});
    FX.burst(fa.cx, fa.cy, kill ? 40 : big ? 22 : 10, ['#ef4444', '#fca5a5', '#fde047', '#fff'], {spread: big ? 220 : 140});
    sfx(kill ? (run.kind === 2 ? 'doom' : 'crit') : big ? 'slam' : 'impact', .9, step);
    if (big) { FX.shake(kill ? 4.5 : 2.6); FX.flash(); buzz(kill ? [20, 40, 30] : 20); } else FX.shake(.8 + ratio * 2);
    await W8(440); if (!ok()) return;
    if (res.arrow) { V.fhp = Math.max(0, V.fhp - res.arrow); elLab(fa.cx, fa.cy - 30, t('Flèches', 'Arrows'), '#fbbf24'); FX.label(fbar.cx, fbar.cy - 4, '−' + fmtB(res.arrow), 'rf-l-dm', {ms: 950, dy: -40}); FX.burst(fa.cx, fa.cy, 16, ['#fbbf24', '#fff'], {spread: 150}); kickCls(fartEl(), 'rf-hit', 430); sfx('impact'); fightSync(); await W8(400); if (!ok()) return; }
    if (res.rip && !kill) { const h = FX.rect(q('#rf-hb')); V.rip = 1; if (h) elLab(h.cx, h.y - 14, t('Riposte prête', 'Riposte ready'), '#fbbf24'); sfx('shield'); fightSync(); await W8(320); if (!ok()) return; }
    if (res.free && !kill) { const b = FX.rect(q('#rf-bplay')); if (res.dgd) V.disc += res.dgd; if (b) elLab(b.cx, b.y - 14, res.dgd ? `${t('Frappe gratuite', 'Free Strike')} · +${res.dgd} ${t(res.dgd > 1 ? 'Défausses' : 'Défausse', res.dgd > 1 ? 'Discards' : 'Discard')}` : t('Frappe gratuite', 'Free Strike'), '#fbbf24'); sfx('zap'); fightSync(); await W8(320); if (!ok()) return; }
    if (res.reso && res.reso.immune && !kill) { FX.label(fa.cx, fa.cy - 30, `${elName(res.reso.el)}${CL()}${t('il résiste', 'it resists')}`, 'rf-l-x'); await W8(320); }
    if (res.fx && !kill) await resoFx(res.fx, fa, V);
    if (res.heal > 0) { const h = FX.rect(q('#rf-hb')); V.hp = Math.min(run.hpMax, V.hp + res.heal); if (h) FX.label(h.cx, h.y - 14, `+${res.heal} ${t('PV', 'HP')}`, 'rf-l-hl'); sfx('heal'); fightSync(); await W8(260); }
    if (!ok()) return;
    if (res.broke.length) { res.broke.forEach(id => { const p = spPos('c:' + id); if (p) { FX.burst(p.x, p.y, 28, ['#e0f2fe', '#7dd3fc', '#fff'], {spread: 210, g: 700}); FX.label(p.x, p.y - p.h / 2 - 12, t('Brisée', 'Shattered'), 'rf-l-x'); FX.kill('c:' + id); } }); sfx('glass'); await W8(260); if (!ok()) return; }
    anim.ids = []; anim.sc = []; syncHand();
    await aftermath(res, me);
  }
  /* L'effet de la Résonance, montré là où il agit */
  async function resoFx(fx, fa, V) {
    const col = EC[fx.el], N = nm(RF.RESO[fx.el].n), hero = FX.rect(q('#rf-hb'));
    if (fx.el === 'f') { V.burn += fx.v; elLab(fa.cx, fa.cy - 30, `${N} ${fmtS(fx.v)}`, col); FX.burst(fa.cx, fa.cy, 20, ['#fb923c', '#fde047', '#ef4444'], {up: 130, g: -60}); sfx('burn'); }
    else if (fx.el === 'g') { V.shield = Math.max(V.shield, fx.v); elLab(hero.cx, hero.y - 14, `${N} ${fx.v} %`, col); FX.burst(hero.cx, hero.cy, 18, ['#7dd3fc', '#fff'], {w: hero.w * .8, spread: 60}); sfx('shield'); }
    else if (fx.el === 'e') { V.disc += fx.v; const b = FX.rect(q('#rf-bdisc')); elLab(b.cx, b.y - 14, `${N}${CL()}+${fx.v} ${t(fx.v > 1 ? 'Défausses' : 'Défausse', fx.v > 1 ? 'Discards' : 'Discard')}`, col); FX.burst(b.cx, b.cy, 16, ['#facc15', '#fff'], {spread: 100}); sfx('zap'); }
    else if (fx.el === 'o') {
      if (fx.v > 0) { await FX.shoot(fa.cx, fa.cy, hero.cx, hero.cy, ['#a78bfa', '#4ade80', '#fff'], 250); V.hp = Math.min(run.hpMax, V.hp + fx.v); elLab(hero.cx, hero.y - 14, `${N}${CL()}+${fx.v} ${t('PV', 'HP')}`, col); sfx('heal'); }
      else elLab(hero.cx, hero.y - 14, `${N}${CL()}${t('vie pleine', 'full health')}`, col);
    }
    fightSync(); await W8(430);
  }
  /* Une action de l'ennemi : Brûlure, Carapace, charge, Rage, ou un coup qui part vers ta vie */
  async function foeStep(st, V) {
    const art = fartEl(), fa = FX.rect(art), hero = FX.rect(q('#rf-hb')); if (!fa || !hero) return;
    if (st.t === 'burn') { V.burn = 0; V.fhp = Math.max(0, V.fhp - st.v); FX.burst(fa.cx, fa.cy, 26, ['#fb923c', '#fde047', '#ef4444'], {up: 140, g: -80}); { const fb = FX.rect(q('#rf-fbar').parentNode) || fa; FX.label(fb.cx, fb.cy - 4, '−' + fmtB(st.v), 'rf-l-dm', {ms: 950, dy: -40}); } kickCls(art, 'rf-hit', 430); sfx('burn'); fightSync(); await W8(540); return; }
    if (st.t === 'guard') { V.armor = st.v; V.int = null; elLab(fa.cx, fa.cy - 26, `${t('Carapace', 'Carapace')} ${fmtS(st.v)}`, '#cbd5e1'); FX.burst(fa.cx, fa.cy, 14, ['#cbd5e1', '#fff'], {spread: 90}); sfx('shield'); fightSync(); await W8(560); return; }
    if (st.t === 'charge') { V.int = null; elLab(fa.cx, fa.cy - 26, t('Il se prépare…', 'It winds up…'), '#fde047'); sfx('enemy'); fightSync(); await W8(620); return; }
    if (st.t === 'rage') { V.int = null; elLab(fa.cx, fa.cy - 26, `${t('Rage : attaque', 'Rage: attack')} ${st.v}`, '#fdba74'); FX.burst(fa.cx, fa.cy, 22, ['#ef4444', '#fb923c'], {spread: 160}); FX.shake(1.2); sfx('enemy'); fightSync(); await W8(620); return; }
    if (st.t === 'flee') { note(t('À bout de souffle : il te frappe dans le dos', 'Out of breath: it hits you in the back'), 'rf-l-x', 1300); await W8(450); }
    kickCls(art, 'rf-lunge', 520); sfx('enemy'); await W8(250);
    await FX.shoot(fa.cx, fa.cy + 22, hero.cx, hero.cy, ['#ef4444', '#fca5a5', '#7f1d1d'], st.t === 'atk' ? 210 : 270); if (!el) return;
    if (st.arm && !st.parade && !st.rip && !st.first) elLab(hero.cx, hero.y - 34, `${t('Armure', 'Armor')} −${st.arm} %`, '#93c5fd');
    if (st.rip) { V.rip = 0; elLab(hero.cx, hero.y - 16, t('Riposte!', 'Riposte!'), '#fbbf24'); FX.burst(hero.cx, hero.cy, 24, ['#fff', '#fbbf24'], {spread: 170}); sfx('clang'); await FX.shoot(hero.cx, hero.cy, fa.cx, fa.cy, ['#fbbf24', '#fff', '#f97316'], 210); if (!el) return; V.fhp = Math.max(0, V.fhp - st.rip); FX.label(fa.cx + 60, fa.cy, '−' + fmtB(st.rip), 'rf-l-dm', {ms: 900, dy: -38}); kickCls(art, 'rf-hit', 430); sfx('impact'); }
    else if (st.first) { elLab(hero.cx, hero.y - 16, t('Tes familiers bloquent!', 'Your familiars block it!'), '#fde68a'); FX.burst(hero.cx, hero.cy, 26, ['#fff', '#fde68a'], {spread: 170}); kickCls(q('#rf-av'), 'rf-bump', 160); sfx('clang'); }
    else if (st.dodge) { elLab(hero.cx, hero.y - 16, t('Esquivé!', 'Dodged!'), '#a7f3d0'); FX.burst(hero.cx, hero.cy, 18, ['#fff', '#a7f3d0'], {spread: 150}); sfx('slide'); }
    else if (st.parade) { V.parade = 0; V.pUsed = 1; if (st.heal > 0) { V.hp = Math.min(run.hpMax, V.hp + st.heal); FX.label(hero.cx + 40, hero.y - 34, `+${st.heal} ${t('PV', 'HP')}`, 'rf-l-hl'); } elLab(hero.cx, hero.y - 16, t('Paré!', 'Parried!'), '#7dd3fc'); FX.burst(hero.cx, hero.cy, 24, ['#fff', '#7dd3fc'], {spread: 170}); kickCls(q('#rf-av'), 'rf-bump', 160); sfx('clang'); }
    else {
      if (st.block) { V.shield = 0; elLab(hero.cx - 50, hero.y - 16, `${t('Rempart', 'Bulwark')} −${st.block}`, '#7dd3fc'); }
      if (st.v > 0) { V.hp = Math.max(0, V.hp - st.v); FX.label(hero.cx + 30, hero.y - 22, '−' + st.v, 'rf-l-hu', {ms: 1000, dy: -34}); FX.flash('#ef4444'); FX.shake(1 + Math.min(4, st.v / 8)); FX.burst(hero.cx, hero.cy, 16, ['#ef4444', '#fca5a5'], {w: hero.w * .5, spread: 110}); sfx('hurt'); buzz(st.t === 'atk' ? 15 : [25, 30, 25]); }
      else sfx('shield');
    }
    if (st.os) { V.hp = Math.min(10, run.hpMax); note(t('L’Os du héros te sauve', 'The Hero’s bone saves you'), 'rf-l-big', 1500); sfx('heal'); }
    if (st.thorns) { V.fhp = Math.max(0, V.fhp - st.thorns); FX.label(fa.cx + 60, fa.cy, '−' + fmtB(st.thorns), 'rf-l-dm', {ms: 900, dy: -38}); kickCls(art, 'rf-hit', 430); }
    V.int = null; fightSync(); await W8(st.t === 'atk' ? 500 : 640);
  }
  /* Après la Frappe (ou la fuite) : la riposte, puis la suite */
  async function aftermath(res, me) {
    const ok = () => el === me, V = view; if (!ok() || !V) return;
    if (res.win && !res.foe) { await slay(me); return; }
    if (res.foe) for (const st of res.foe.steps) { if (!ok()) return; await foeStep(st, V); }
    if (!ok()) return;
    if (res.win) { await slay(me); return; }
    if (res.dead) { await die(me); return; }
    if (res.fail) { endBusy(); if (!run.over) potionSip(); metaRun(run, false); store(); screen = run.over ? 'end' : 'fail'; draw(); return; }
    (res.gone || []).forEach(id => { const p = spPos('r:' + id); if (p) FX.label(p.x, p.y + p.h / 2 + 14, t('Épuisée', 'Spent'), 'rf-l-x'); });
    endBusy(); fightSync(); syncHand(); syncRunes();
    if (res.lvup) note(`${nm(RF.HANDS[res.lvup].n)}${CL()}${t('niveau', 'level')} ${run.hl[res.lvup].lv}`, 'rf-l-big', 1300);
    if (res.hooked && res.hooked.length) note(t('Le Charognard défausse 2 cartes', 'The Scavenger discards 2 cards'), 'rf-l-x', 1300);
  }
  async function slay(me) {
    const art = fartEl(), fa = FX.rect(art); if (view) { view.fhp = 0; view.pend = 0; } fightSync();
    kickCls(art, 'rf-die'); FX.dive(1); if (fa) FX.burst(fa.cx, fa.cy, 46, ['#fde047', '#f59e0b', '#fff', EC[run.fight.foe.el]], {spread: 260, life: 1});
    await W8(800); if (el !== me) return;
    endBusy(); metaRun(run, run.over === 'win'); store();
    if (run.over === 'raid') { screen = 'end'; sfx('win'); music('victory'); draw(); return; }
    if (run.over === 'win') { screen = 'end'; sfx('win'); music('victory'); draw(); const z = FX.size; FX.burst(z.w / 2, z.h * .3, 70, ['#fde047', '#f59e0b', '#fff', '#a78bfa'], {spread: 320, life: 1.3}); return; }
    enterWin();
  }
  async function die(me) {
    if (view) view.hp = 0; fightSync(); FX.mood('dead'); FX.flash('#7f1d1d'); FX.shake(5); sfx('lose'); note(t('Tu es tombé', 'You fell'), 'rf-l-big', 1600);
    await W8(1300); if (el !== me) return;
    endBusy(); metaRun(run, false); store(); screen = 'end'; music('calm'); draw();
  }
  /* Le butin : chaque ligne arrive avec son tintement, puis on encaisse (l'Or du haut ne monte qu'à ce moment) */
  /* 23 déc. : un écran redessiné pendant ou après le décompte (image qui manque, reprise) gardait un Encaisser désactivé pour toujours :
     le bouton et les lignes suivent maintenant tallyOn (winHtml), et la fin du décompte réactive toujours le bouton affiché. */
  function enterWin() { busy = false; potionSip(); const p = run.last || {}; view = {gold: run.gold - payTotal(p), hp: run.hp - (p.heal || 0)}; screen = 'win'; tallyOn = true; sfx('win'); music('camp'); draw(); tally(); }
  async function tally() {
    const me = el, nRows = el.querySelectorAll('#rf-tally .rf-tr').length; tallyOn = true; let n = 0;
    const done = () => { tallyOn = false; if (el !== me || screen !== 'win') return; el.querySelectorAll('#rf-tally .rf-tr').forEach(r => r.classList.add('rf-in')); const b = q('#rf-cash'); if (b) b.disabled = false; };
    try {
      await W8(380);
      for (let i = 0; i < nRows; i++) {
        if (el !== me || screen !== 'win') return;
        const r = el.querySelectorAll('#rf-tally .rf-tr')[i]; if (!r) continue; /* relue à chaque fois : l'écran a pu être redessiné */
        r.classList.add('rf-in');
        try { if (r.dataset.hl) { if (view) { view.hp = Math.min(run.hp, view.hp + +r.dataset.v); setT('#rf-hpill', view.hp); } sfx('heal'); } else sfx('coin', n++); } catch (e) {}
        if (tallyOn) await W8(270);
      }
    } finally { done(); }
    const b = q('#rf-cash'); if (b && el === me && screen === 'win') { await W8(160); if (el !== me || screen !== 'win') return; b.classList.add('rf-ping'); sfx('lock'); sfx('coin', 8); kickCls(b, 'rf-cashp', 620); const cr = FX.rect(b); if (cr) FX.burst(cr.cx, cr.cy, 18, ['#fde047', '#f59e0b', '#fff'], {spread: 160, w: cr.w * .7}); }
  }
  function cash() {
    if (busy || screen !== 'win') return; busy = true;
    guard(async me => {
      const tot = payTotal(run.last || {}), g0 = run.gold - tot, b = q('#rf-cash'); if (b) { b.disabled = true; b.classList.remove('rf-ping'); }
      if (tot > 0) { const br = FX.rect(b); sfx('buy'); if (br) FX.burst(br.cx, br.y, 26, ['#fde047', '#f59e0b', '#fff'], {spread: 170, up: 170}); let tk = -1; await FX.tween(Math.min(900, 260 + tot * 30), k => { setT('#rf-gold', Math.round(g0 + tot * k)); const n = Math.floor(k * Math.min(tot, 10)); if (n !== tk) { tk = n; sfx('coin', n); } }); }
      if (el !== me) return;
      endBusy(); RF.next(run); screen = 'shop'; music('calm'); store(); draw();
    });
  }
  function doRetreat() {
    const f = run.fight; if (busy || !f || f.over) return; busy = true;
    guard(async me => { const V = snapFight(), res = RF.retreat(run, f); if (!res) { busy = false; return; } store(); view = V; view.hands = 0; anim = {ids: [], sc: [], hand: f.hand.slice(), runes: run.runes.slice()}; fightSync(); await aftermath(res, me); });
  }

  /* ---------- Les étapes de la descente ---------- */
  const moodFight = () => music(run && run.fight && screen === 'fight' ? (run.kind === 2 ? 'boss' : run.kind === 1 ? 'elite' : 'fight') : 'calm');
  function packOpenFx() {
    const o = q('#rf-opts'), r = FX.rect(o); sfx('buy'); if (!r) return;
    const pk = run && run.pack ? 'packs/' + run.pack.k : '', im = pk && picReady(pk);
    if (im) {
      const d = document.createElement('div'), w = 96; d.className = 'rf-pk rf-pi rf-pkfx'; d.style.width = d.style.height = w + 'px'; d.appendChild(picNode(pk));
      FX.add('pack:open', d, {x: r.cx, y: r.cy, w, h: w, z: 300, s: .55, k: 24}); FX.to('pack:open', {s: 1.12}); FX.juice('pack:open', .2, 9);
      setTimeout(() => FX.drop('pack:open', {s: 1.9, a: 0, k: 14, ms: 300}), 230);
      o.classList.add('rf-deal'); setTimeout(() => o.classList.remove('rf-deal'), 1100);
    }
    setTimeout(() => { if (el && screen === 'pack') FX.burst(r.cx, r.cy, 34, ['#c4b5fd', '#fde047', '#fff'], {spread: 240, w: r.w * .6}); }, im ? 230 : 0);
  }
  function goSelect() { screen = 'select'; view = null; if (RF.nextFreePack(run)) screen = 'pack'; store(); music('calm'); draw(); if (screen === 'pack') packOpenFx(); }
  function goFight() { RF.startFight(run); screen = 'fight'; view = null; anim = null; store(); moodFight(); draw(); FX.dive(.4); offNote(); }
  /* Le Boss éteint des Runes : on le dit tout de suite, avec leur nom */
  function offNote() {
    const f = run.fight, off = offNow(), L = run.runes.filter(id => off[id] === 'voleur' || off[id] === 'deb'); if (!f || !f.mod || !L.length) return;
    const names = L.map(id => nm(RF.RUNES[id].n)).join(', ');
    note(t(`${nm(RF.MODS[f.mod].n)} : ${names} sans effet`, `${nm(RF.MODS[f.mod].n)}: ${names} disabled`), 'rf-l-x', 2600); sfx('drop');
  }
  function newRun(free) {
    if (!free) { if (keysN() < 1) { note(t('Plus de Clé : une séance t’en donne une.', 'No Key left: a workout earns you one.'), 'rf-l-big', 1900); return; } tryDo(() => { RogueUI._state().keys = keysN() - 1; RogueUI._state().runs = (+RogueUI._state().runs || 0) + 1; }); }
    const or0 = free ? 0 : +tryDo(() => maisonOr()) || 0; if (or0) tryDo(() => maisonOrPris());
    run = RF.newRun({cls: cls(), deck: pick.deck, stake: pick.stake, free: !!free, forme: week() * 3, arm: armPick(), armor: armorPick(), hero: or0 ? {...(heroPick() || {}), or0} : heroPick(), curse: cursePick(), load: loadPick(), potion: free ? '' : potTake()}); run.free = !!free; run.rid = Date.now().toString(36); armSel = null;
    if (run.potion) run.potK = potKey;
    run.lk = lockedIds(); const m = meta(), first = !m.tut; m.runs++; m.tut = 1; saveS(); pop = first ? {t: 'tut'} : null; unl0 = unlockedNow(); FX.dive(1.2); sfx('slide'); goSelect(); if (or0) setTimeout(() => { if (el) note(t(`Bien reposé : +${or0} Or au départ`, `Well rested: +${or0} Gold to start`), 'rf-l-big', 1900); }, 900); }
  function resume() {
    run = stored(); if (!run) { draw(); return; } run.lk = lockedIds(); view = null; anim = null; pop = null; unl0 = unlockedNow();
    if (run.phase === 'shop' && !run.shop) run.shop = RF.newShop(run);
    settle(); moodFight();
  }
  function backFromPack() { screen = run.shop ? 'shop' : 'select'; if (!run.shop && RF.nextFreePack(run)) screen = 'pack'; store(); draw(); if (screen === 'pack') packOpenFx(); }
  const upd = () => { if (!el) return; if (screen === 'fight' && run && run.fight) { drawPop(); fightSync(); syncHand(); syncRunes(); } else draw(); };
  function doSkip() {
    const tg = RF.skip(run); if (!tg) return; const T0 = RF.TAGS[tg]; let extra = '';
    if (run.lastTag && run.lastTag.tag === 'orbital') { extra = ` (${nm(RF.HANDS[run.lastTag.hand].n)})`; run.lastTag = null; }
    sfx('buy'); FX.dive(.6); goSelect();
    /* Un Tag de Paquet l'ouvre tout de suite : on laisse voir le Paquet qui s'ouvre, le message se fait court et passe en dessous */
    if (screen === 'pack') note(nm(T0.n), 'rf-l-big', 1500, pic('tags', tg, 'rf-tgi'), '64%');
    else note(`${nm(T0.n)}${CL()}${nm(T0.d)}${extra}`, 'rf-l-big', 2000, pic('tags', tg, 'rf-tgi'));
  }
  /* Un consommable gardé dans les places : Grimoire (niveau de main) ou Parchemin (sur les cartes choisies de la main) */
  /* Poser l'arme choisie sur une carte de la main */
  function placeArm(cid) {
    const f = run.fight, wid = armSel, a = RF.armOf(run, wid), tp = spPos('c:' + cid); armSel = null;
    const r = a && RF.armPlace(run, f, wid, cid); if (!r) { syncHand(); fightSync(); return; }
    if (tp) { FX.drop('c:' + wid, {x: tp.x, y: tp.y - tp.h * .2, s: .35, r: 0, a: 0, ms: 230}); FX.burst(tp.x, tp.y, 16, ['#fbbf24', '#fff', '#f97316'], {spread: 110}); FX.label(tp.x, tp.y - tp.h / 2 - 30, `${nm(RF.ARMS[a.w].n)}${CL()}${t('en place', 'set')}`, 'rf-l-ag'); }
    sfx('clang'); FX.juice('c:' + cid, .25, 7); buzz(12); store(); syncHand(); fightSync();
  }
  /* Le Reflet avec une carte d'arme : la carte de gauche (to) prend le dessin de celle de droite (from), comme pour les autres cartes */
  async function armCopyFx(pre, from, to) {
    const a = spPos(pre + from), b = spPos(pre + to), s = FX.get(pre + to), M = card(from); if (a && b) await FX.shoot(a.x, a.y, b.x, b.y, ['#fbbf24', '#fff', '#fde68a'], 230);
    if (s && M) { sfx('flip'); FX.flip(pre + to, () => { paint(s.el, M); armMark(s.el, []); }, 330); FX.burst(s.x, s.y, 22, ['#fbbf24', '#fff'], {spread: 130}); FX.label(s.x, s.y - s.h / 2 - 12, M.w ? t('Arme copiée', 'Weapon copied') : t('L’arme devient cette carte', 'The weapon becomes this card'), 'rf-l-ag'); }
    await W8(620);
  }
  function useCons(k) {
    const id = run.cons[k], C = RF.CONS[id], f = run.fight, inF = screen === 'fight' && f && !f.over, wS = inF && armSel != null && f.hand.includes(armSel) ? armSel : null;
    if (wS != null && !f.sel.includes(wS)) f.sel.push(wS);
    const ids = inF ? f.hand.filter(x => f.sel.includes(x)) : [], r = RF.consUse(run, k);
    if (wS != null) {
      if (r !== 'ok') { f.sel = f.sel.filter(x => x !== wS); note(id === 'p_mort' ? t('Choisis ta carte d’arme et une seule autre carte.', 'Pick your weapon card and just one other card.') : t('Seul le Parchemin Reflet agit sur une carte d’arme.', 'Only the Reflection Scroll works on a weapon card.'), 'rf-l-x'); return; }
      armSel = null; pop = null; drawPop(); metaRun(run, false); store(); busy = true; fightSync();
      guard(async me => { await armCopyFx('c:', ids[1], ids[0]); if (el !== me) return; FX.kill('c:' + ids[0]); busy = false; upd(); }); return;
    }
    if (r !== 'ok') { note(r === 'full' ? t('Plus de place.', 'No room left.') : t('Choisis le bon nombre de cartes dans ta main.', 'Select the right number of cards in your hand.'), 'rf-l-x'); return; }
    pop = null; drawPop(); metaRun(run, false); store();
    if (C.kind === 'grim') { lvlFx(C.hand); upd(); return; }
    if (!ids.length) { sfx('buy'); note(nm(C.n), 'rf-l-big', 1200, pic('cons', id)); upd(); return; }
    busy = true; fightSync(); guard(async me => { await morphFx(id, ids, 'c:'); if (el !== me) return; busy = false; upd(); });
  }
  const packMax = () => { const P = run.pack, o = P && P.focus != null ? P.opts[P.focus] : null, C = typeof o === 'string' ? RF.CONS[o] : null; return C && C.sel ? Math.max(1, C.sel[1]) : 3; };
  function pickPack() {
    const P = run.pack, k = P.focus; if (k == null || busy) return; const o = P.opts[k], kind = P.k, ids = P.hand ? P.hand.filter(id => P.sel.includes(id)) : [];
    const tile = q(`#rf-opts [data-k="${k}"]`), from = FX.rect(kind === 'pr' ? tile && tile.querySelector('.rf-rune') : tile), wP = kind === 'pp' ? ids.find(x => RF.armOf(run, x)) : null, r = RF.packPick(run, k);
    if (r !== 'ok' && wP != null) { note(o === 'p_mort' ? t('Choisis ta carte d’arme et une seule autre carte.', 'Pick your weapon card and just one other card.') : t('Seul le Parchemin Reflet agit sur une carte d’arme.', 'Only the Reflection Scroll works on a weapon card.'), 'rf-l-x'); return; }
    if (r === 'full') { note(t('Plus de place : vends une Rune ou passe.', 'No room: sell a Rune or skip.'), 'rf-l-x'); return; }
    if (r !== 'ok') { note(t('Choisis d’abord le bon nombre de cartes.', 'Pick the right number of cards first.'), 'rf-l-x'); return; }
    metaRun(run, false); store(); busy = true;
    guard(async me => {
      if (kind === 'pp') { if (wP != null) await armCopyFx('p:', ids[1], ids[0]); else if (ids.length) await morphFx(o, ids, 'p:'); else { sfx('buy'); note(nm(RF.CONS[o].n), 'rf-l-big', 1200, pic('cons', o)); } await W8(380); }
      else if (kind === 'pg') { lvlFx(RF.CONS[o].hand); await W8(950); }
      else if (kind === 'pc') { if (from) { FX.burst(from.cx, from.cy, 24, ['#fde047', '#f59e0b', '#fff'], {spread: 170}); FX.label(from.cx, from.y - 6, t('Ajoutée au paquet', 'Added to your deck'), 'rf-l-ag'); } sfx('buy'); await W8(520); }
      else { if (from) spawn = {[o]: from}; sfx('buy'); }
      if (el !== me) return; busy = false; backFromPack();
    });
  }

  /* ---------- Toucher : cartes qui penchent sous le doigt ; glisser une carte ou une Rune la range, les autres lui font place ---------- */
  /* ---------- Achats de la boutique : la fenêtre d'un article et l'article glissé sur le plateau passent par les mêmes fonctions ---------- */
  const whyNot = r => ({gold: t('Pas assez d’Or.', 'Not enough Gold.'), full: t('Tes places de Runes sont pleines : vends-en une d’abord.', 'Your Rune slots are full: sell one first.'), cfull: t('Tes places de consommables sont pleines.', 'Your consumable slots are full.')})[r] || '';
  function buyItem(k, from) {
    const o = run.shop.items[k]; from = from || FX.rect(q(`.rf-shop [data-rf="sitem"][data-k="${k}"] .rf-rune`)); const r = RF.buy(run, k);
    if (r === 'ok') { sfx('buy'); pop = null; metaRun(run, false); if (o.t === 'rune' && from) spawn = {[o.id]: from}; store(); draw(); }
    else if (r === 'full' || r === 'cfull') note(whyNot(r), 'rf-l-x');
    return r;
  }
  function buyPack(k) { const r = RF.openPack(run, k); if (r === 'ok') { pop = null; screen = 'pack'; store(); draw(); packOpenFx(); } return r; }
  function buyVouch(k) {
    const v = run.vOffer[k], r = RF.buyVouch(run, k);
    if (r === 'ok') { pop = null; sfx('levelup'); store(); draw(); note(`${nm(RF.VOUCH[v].n)}${CL()}${nm(RF.VOUCH[v].d)}`, 'rf-l-big', 1900, pic('bons', v)); const z = FX.size; FX.burst(z.w / 2, z.h * .34, 30, ['#f472b6', '#fde047', '#fff'], {spread: 220}); }
    return r;
  }

  /* ---------- Glisser pour acheter (12.224.0) ----------
     Un article de la boutique se prend en le tenant (HOLD ms au doigt ; dès qu'elle bouge, à la souris), puis se glisse sur le plateau des Runes, qui devient la zone
     « Acheter » ou « Ouvrir » : lâché dessus, il est acheté par buyItem, buyPack ou buyVouch. Un toucher simple ouvre toujours sa fenêtre, un balayage fait toujours
     défiler la boutique (le doigt qui part avant HOLD n'est pas un glisser). Lâché ailleurs, l'article retourne à sa place. */
  const HOLD = 180, SHOPK = {sitem: 'item', spack: 'pack', svo: 'vouch'};
  const shopPrice = d => d.shop === 'vouch' ? RF.price(run, RF.TUNE.vouch) : (d.shop === 'pack' ? run.shop.packs : run.shop.items)[d.k].p;
  function shopDown(ev) {
    if (screen !== 'shop' || !run.shop) return;
    const b = ev.target.closest('.rf-scroll [data-rf="sitem"], .rf-scroll [data-rf="spack"], .rf-scroll [data-rf="svo"]'); if (!b || b.disabled) return;
    const p = FX.point(ev), d = drag = {shop: SHOPK[b.dataset.rf], k: +b.dataset.k, el: b, x0: p.x, y0: p.y, on: false, pid: ev.pointerId, mouse: ev.pointerType === 'mouse', far: 0, over: false};
    clearTimeout(lpT); if (!d.mouse) lpT = setTimeout(() => { if (drag === d && !d.on) shopLift(d, p); }, HOLD);
  }
  function shopLift(d, p) {
    const art = d.el.querySelector('.rf-rune, .rf-pk') || d.el, r = FX.rect(art), bar = FX.rect(q('.rf-bar1')); if (!r || !bar) { drag = null; return; }
    const g = document.createElement('div'); g.className = 'rf-ghostit'; g.style.width = r.w + 'px'; g.style.height = r.h + 'px'; g.appendChild(art.cloneNode(true));
    const z = document.createElement('div'); z.className = 'rf-dz'; z.style.width = bar.w + 'px'; z.style.height = bar.h + 'px';
    d.on = true; d.can = RF.canBuy(run, d.shop, d.k); d.bar = bar; d.art = r; d.up = d.mouse ? 0 : 26; d.ox = r.cx - p.x; d.oy = r.cy - p.y;
    d.z = FX.add('shop:zone', z, {x: bar.cx, y: bar.cy, w: bar.w, h: bar.h, z: 350, s: .92, a: 0, k: 30}); FX.to(d.z, {s: 1, a: 1});
    d.s = FX.add('shop:drag', g, {x: r.cx, y: r.cy, w: r.w, h: r.h, z: 400, k: 40}); FX.to(d.s, {s: 1.22, y: r.cy - d.up});
    d.el.classList.add('rf-lifted'); try { d.el.setPointerCapture(d.pid); } catch (e) {}
    shopZone(d); sfx('card', 3);
  }
  function shopZone(d) {
    if (!d.z) return; const pr = shopPrice(d), z = d.z.el;
    z.className = 'rf-dz rf-sp' + (d.can === 'ok' ? '' : ' rf-no') + (d.over ? ' rf-over' : '');
    z.innerHTML = d.can === 'ok' ? `${d.shop === 'pack' ? t('Ouvrir', 'Open') : t('Acheter', 'Buy')} · ${pr ? ico('coins', 17) + ' ' + pr : t('gratuit', 'free')}` : esc(whyNot(d.can) || t('Déjà à toi.', 'Already yours.'));
  }
  function shopMove(d, p) {
    if (!d.on) {
      const far = Math.hypot(p.x - d.x0, p.y - d.y0);
      if (far >= 9) { clearTimeout(lpT); shopLift(d, p); }   /* 12.238.0 : au doigt aussi l'article part dès qu'on le tire, sans appui d'abord (la boutique ne défile plus depuis 12.231.0) */
      if (!d.on) return;
    }
    d.far = Math.max(d.far, Math.hypot(p.x - d.x0, p.y - d.y0));
    const w = FX.size, y = clamp(p.y + d.oy - d.up, 20, w.h - 20); FX.to(d.s, {x: clamp(p.x + d.ox, 20, w.w - 20), y});
    const over = y <= d.bar.y + d.bar.h + 8; if (over !== d.over) { d.over = over; shopZone(d); if (over) sfx('tick'); }
  }
  function shopUp(d, cancel) {
    if (!d.on) return;
    noClick = Date.now(); d.el.classList.remove('rf-lifted'); FX.kill('shop:zone');
    const back = () => FX.drop('shop:drag', {x: d.art.cx, y: d.art.cy, s: 1, a: 0, k: 22, ms: 240});
    if (cancel || !d.over) { back(); if (!cancel && d.far < 8) { openPop({t: {item: 'sitem', pack: 'spack', vouch: 'svo'}[d.shop], k: d.k}); } else sfx('card', 1); return; }   /* tenu sans bouger : comme un toucher, sa fenêtre s'ouvre */
    if (d.can !== 'ok') { back(); note(whyNot(d.can) || t('Déjà à toi.', 'Already yours.'), 'rf-l-x'); sfx('drop'); return; }
    const at = {x: d.s.x - d.art.w / 2, y: d.s.y - d.art.h / 2, w: d.art.w * 1.22, h: d.art.h * 1.22, cx: d.s.x, cy: d.s.y};
    FX.kill('shop:drag'); const m = meta(); if (!m.dg) { m.dg = 1; saveS(); }
    if (d.shop === 'item') { const o = run.shop.items[d.k]; buyItem(d.k, at); if (o.t !== 'rune') FX.burst(at.cx, at.cy, 14, ['#fde047', '#fff'], {spread: 90}); }
    else if (d.shop === 'pack') buyPack(d.k); else buyVouch(d.k);
  }

  /* ---------- Glisser pour vendre (12.229.0) ----------
     Une Rune du plateau, ou un Parchemin / Grimoire gardé, se vend en le glissant hors de la barre : dès qu'on le soulève, la zone « Vendre » apparaît juste sous la barre ;
     lâché dessus, il est vendu (RF.sell, RF.sellCons). Lâché ailleurs (même plus bas que la zone), il retourne à sa place ; glissée de côté dans la barre, une Rune change de place comme avant.
     Un toucher simple ouvre toujours la fenêtre de l'objet, avec son bouton « Vendre ». */
  const SELLH = 56;
  function sellZoneOn(d, price) {
    const bar = FX.rect(q('.rf-bar1')); if (!bar) return; d.bar = bar; d.price = price; d.over = false; d.zy = bar.y + bar.h + 8 + SELLH / 2;
    const z = document.createElement('div'); z.className = 'rf-dz rf-sell'; z.style.width = bar.w + 'px'; z.style.height = SELLH + 'px';
    d.z = FX.add('sell:zone', z, {x: bar.cx, y: d.zy, w: bar.w, h: SELLH, z: 250, s: .92, a: 0, k: 30}); FX.to(d.z, {s: 1, a: 1}); sellZoneDraw(d);
  }
  function sellZoneDraw(d) { if (!d.z) return; const z = d.z.el; z.className = 'rf-dz rf-sp rf-sell' + (d.over ? ' rf-over' : ''); z.innerHTML = `${ico('hand-coins', 19)}<span>${d.over ? t('Lâche pour vendre', 'Drop to sell') : t('Vendre', 'Sell')}</span><b>${ico('coins', 15)} +${d.price}</b>`; }
  /* Sur la zone : le centre de l'objet est sorti de la barre par le bas, sans dépasser la zone */
  const sellOver = (d, y) => !!d.z && y > d.zy - SELLH / 2 - 6 && y < d.zy + SELLH / 2 + 14;
  function sellMove(d) { const over = sellOver(d, d.s.ty); if (over !== d.over) { d.over = over; sellZoneDraw(d); if (over) sfx('tick'); } return over; }
  function sellFx(d, g, at) { if (!g) return; FX.label(d.bar.cx, d.zy, `+${g} ${t('Or', 'Gold')}`, 'rf-l-go'); FX.burst(at.x, at.y, 14, ['#fde047', '#fff'], {spread: 90}); sfx('coin', 4); }
  function consDown(ev) {
    const b = ev.target.closest('#rf-cons .rf-con[data-rf="cinfo"]'); if (!b) return false;
    const p = FX.point(ev); drag = {cons: 1, k: +b.dataset.k, el: b, x0: p.x, y0: p.y, on: false, pid: ev.pointerId, over: false}; return true;
  }
  function consMove(d, p) {
    if (!d.on) {
      if (Math.hypot(p.x - d.x0, p.y - d.y0) < 9) return;
      const r = FX.rect(d.el); if (!r) { drag = null; return; }
      const g = document.createElement('div'), c = d.el.cloneNode(true); g.className = 'rf-ghostit'; g.style.width = r.w + 'px'; g.style.height = r.h + 'px';
      c.removeAttribute('data-rf'); c.style.width = r.w + 'px'; c.style.height = r.h + 'px'; g.appendChild(c);
      d.on = true; d.art = r; d.ox = r.cx - p.x; d.oy = r.cy - p.y; d.s = FX.add('cons:drag', g, {x: r.cx, y: r.cy, w: r.w, h: r.h, z: 400, k: 40}); FX.to(d.s, {s: 1.3});
      d.el.classList.add('rf-lifted'); try { d.el.setPointerCapture(d.pid); } catch (e) {} sellZoneOn(d, 1); sfx('card', 3);
    }
    const w = FX.size; FX.to(d.s, {x: clamp(p.x + d.ox, 16, w.w - 16), y: clamp(p.y + d.oy, 16, w.h - 16)}); sellMove(d);
  }
  function consUp(d, cancel) {
    if (!d.on) return; noClick = Date.now(); d.el.classList.remove('rf-lifted'); FX.kill('sell:zone');
    if (cancel || !d.over) { FX.drop('cons:drag', {x: d.art.cx, y: d.art.cy, s: 1, a: 0, k: 22, ms: 220}); sfx('card', 1); return; }
    const at = {x: d.s.x, y: d.s.y}; FX.kill('cons:drag'); sellFx(d, RF.sellCons(run, d.k), at); store(); upd();
  }
  /* Une bulle ne bloque rien (12.231.0) : le toucher passe à ce qu'il y a dessous. Elle se ferme dès qu'un doigt se pose ailleurs ; si c'est sur un autre objet, sa bulle s'ouvre à la place ;
     si c'est sur le même objet, elle se ferme seulement (bubWas). */
  const popKey = o => o ? o.t + ':' + (o.id != null ? o.id : o.k) : '';
  let bubWas = '', bubAt = 0;
  /* 12.241.0 : toucher la bulle elle-même la ferme aussi (demande du propriétaire) ; seuls ses boutons la gardent ouverte. Le clic qui suit ce toucher est ignoré : il ne doit rien déclencher sous la bulle. */
  function bubOff(ev) { if (!pop || !el.querySelector('.rf-pop.rf-bub')) return; const inB = ev.target.closest && ev.target.closest('.rf-bubble'); if (inB && ev.target.closest('button')) return; if (inB) noClick = Date.now(); bubWas = inB ? '' : popKey(pop); bubAt = Date.now(); popWhy = 'un toucher ailleurs'; pop = null; drawPop(); }
  function openPop(o) { if (bubWas && bubWas === popKey(o) && Date.now() - bubAt < 700) { bubWas = ''; return; } bubWas = ''; pop = o; drawPop(); }
  let drag = null, noClick = 0, lpT = 0, downRf = '', downAt = 0, rzAt = 0;
  /* Copie impossible (pas de presse-papiers) : on sélectionne le journal pour que le joueur le copie lui-même */
  function selLog() { try { const x = q('#rf-log'), r = document.createRange(); r.selectNodeContents(x); const g = getSelection(); g.removeAllRanges(); g.addRange(r); note(t('Sélectionné : copie-le.', 'Selected: copy it.'), 'rf-l-x', 1600); } catch (e) {} }
  function tilt(c, ev) { const r = c.getBoundingClientRect(), cf = c.querySelector('.rf-cf'); if (!cf) return; const px = (ev.clientX - r.left) / r.width - .5, py = (ev.clientY - r.top) / r.height - .5; cf.style.setProperty('--ty', (px * 20).toFixed(1) + 'deg'); cf.style.setProperty('--tx', (-py * 20).toFixed(1) + 'deg'); }
  function untilt() { if (el) el.querySelectorAll('.rf-stage .rf-cf').forEach(cf => { cf.style.removeProperty('--tx'); cf.style.removeProperty('--ty'); }); }
  function onDown(ev) {
    if (!el || busy || pop || !run || (ev.button != null && ev.button > 0)) return;
    const sp = ev.target.closest('.rf-sp'); if (!sp) { if (!consDown(ev)) shopDown(ev); return; }
    const rune = sp.classList.contains('rf-rune'), zone = sp.dataset.zone || '', id = rune ? sp.dataset.rid : +sp.dataset.cid, key = rune ? 'r:' + id : (zone === 'p' ? 'p:' : 'c:') + id, s = FX.get(key); if (!s) return;
    const p = FX.point(ev); drag = {key, s, rune, zone, id, x0: p.x, y0: p.y, ox: s.x - p.x, oy: s.y - p.y, on: false, pid: ev.pointerId, el: sp, tip: false};
    if (!rune) { tilt(sp, ev); clearTimeout(lpT); const d = drag; lpT = setTimeout(() => { if (drag !== d || d.on) return; const c = card(d.id); if (!c) return; d.tip = true; FX.label(s.x, s.y - s.h / 2 - 30, cardDesc(c), 'rf-l-tip', {ms: 2600, dy: -6}); }, 520); }
  }
  function onMove(ev) {
    if (!drag || !run) return; const p = FX.point(ev), d = drag;
    if (d.shop) { shopMove(d, p); return; }
    if (d.cons) { consMove(d, p); return; }
    if (!d.on) {
      if (Math.hypot(p.x - d.x0, p.y - d.y0) < 9) return;
      d.on = true; clearTimeout(lpT); d.s.held = true; d.el.classList.add('rf-held'); untilt(); FX.to(d.s, {z: 300, s: 1.1, r: 0, k: 40}); try { d.el.setPointerCapture(d.pid); } catch (e) {} sfx('card', 3);
      if (d.rune) sellZoneOn(d, RF.sellPrice(run, d.id));
    }
    const z = FX.size; FX.to(d.s, {x: clamp(p.x + d.ox, 16, z.w - 16), y: clamp(p.y + d.oy, 16, z.h - 16)});
    if (d.rune) {
      if (sellMove(d)) return;   /* sur la zone « Vendre » : la Rune garde sa place dans la barre */
      const cx = [...el.querySelectorAll('#rf-runes .rf-slot')].slice(0, run.runes.length).map(x => FX.rect(x).cx), from = run.runes.indexOf(d.id); let to = from, best = 1e9;
      cx.forEach((c, j) => { const dd = Math.abs(c - d.s.tx); if (dd < best) { best = dd; to = j; } });
      if (from >= 0 && to !== from) { RF.moveRune(run, from, to); sfx('tick'); syncRunes(); }
      return;
    }
    const g = d.zone === 'p' ? pgeo : geo; if (!g) return; const to = clamp(Math.round((d.s.tx - g.x0) / Math.max(1, g.step)), 0, g.n - 1);
    if (d.zone === 'p') { const P = run.pack; if (P && P.hand && P.hand.indexOf(d.id) !== to) { RF.packMove(run, d.id, to); sfx('tick'); syncPack(); } }
    else { const f = run.fight; if (f && f.hand.indexOf(d.id) >= 0 && f.hand.indexOf(d.id) !== to) { RF.moveCard(run, f, d.id, to); sfx('tick'); syncHand(); fightSync(); } }
  }
  function onUp(ev) {
    clearTimeout(lpT); untilt(); if (!drag) return; const d = drag; drag = null;
    const cancel = !!ev && ev.type === 'pointercancel';
    if (d.shop) { shopUp(d, cancel); return; }
    if (d.cons) { consUp(d, cancel); return; }
    if (d.tip) noClick = Date.now(); if (!d.on) return;
    noClick = Date.now(); d.s.held = false; d.el.classList.remove('rf-held');
    if (d.rune && d.z) { FX.kill('sell:zone'); if (d.over && !cancel) { const i = run.runes.indexOf(d.id), at = {x: d.s.x, y: d.s.y}; sellFx(d, i >= 0 ? RF.sell(run, i) : 0, at); store(); upd(); return; } }
    sfx('card', 1);
    if (d.rune) syncRunes(); else if (d.zone === 'p') syncPack(); else syncHand();
    store();
  }

  function onClick(ev) {
    if (!el) return; if (tallyOn) tallyOn = false;
    const b = ev.target.closest('[data-rf]'), a = b ? b.dataset.rf : '';
    if (a === 'close') { close(); return; }
    if (busy) { if (anim) { turbo = 3; setSpeed(); } return; }
    if (!b || a === 'stay' || Date.now() - noClick < 350) return;
    const k = +b.dataset.k, show = openPop;
    /* Une fenêtre se ferme par un vrai appui : le doigt s'est posé sur le fond sombre ou sur « Fermer » après son ouverture, puis s'y est levé. Un clic sans appui (clic fantôme de certains
       téléphones, fin du toucher qui a ouvert la fenêtre, glissé parti de la fenêtre et fini sur le fond) est ignoré et noté au journal. Clavier et tests (clic sans pointeur) : toujours acceptés. */
    if (a === 'popx') {
      const fond = b.classList.contains('rf-pop'), real = ev.isTrusted && ev.detail > 0, okDown = downRf === 'popx' && downAt >= popAt;
      if (real && !okDown) { dbg(`toucher sur ${fond ? 'le fond' : '« Fermer »'} ignoré : appui parti de « ${downRf || 'rien'} », ${Math.round(downAt - popAt)} ms après l’ouverture (${ev.pointerType || 'clic'})`); return; }
      popWhy = `${fond ? 'le fond' : '« Fermer »'} (${real ? ev.pointerType || 'pointeur' : 'clavier ou script'}, ${Math.round(performance.now() - popAt)} ms après l’ouverture)`; show(null); return;
    }
    if (a === 'dbg') { show({t: 'dbg'}); return; }
    if (a === 'dbgc') { const txt = logAll().join('\n'); const done = () => note(t('Journal copié', 'Log copied'), 'rf-l-x', 1300); try { navigator.clipboard.writeText(txt).then(done, () => { selLog(); }); } catch (e) { selLog(); } return; }
    if (a === 'help') { show({t: 'help'}); return; }
    if (a === 'pg' && pop) { const N = +b.dataset.n || 1; pop.pg = ((pop.pg | 0) + (+b.dataset.d) + N) % N; sfx('tick'); drawPop(); return; }
    if (a === 'vsel' && pop) { pop.v = b.dataset.v; drawPop(); return; }
    if (a === 'album') { show({t: 'album'}); return; }
    if (a === 'opts') { show({t: 'opts'}); return; }
    if (a === 'spd') { meta().spd = +b.dataset.v; saveS(); setSpeed(); sfx('tick'); drawPop(); return; }
    if (a === 'armsw') { const on = !meta().arm; meta().arm = on ? 1 : 0; saveS(); sfx('tick'); b.classList.toggle('rf-on', on); b.setAttribute('aria-checked', on); return; }
    if (a === 'crt') { const on = !crtOn(); meta().crt = on ? 1 : 0; saveS(); setCrt(); sfx('tick'); b.classList.toggle('rf-on', on); b.setAttribute('aria-checked', on); return; }
    if (a === 'alr' && pop) { pop.id = b.dataset.rid; sfx('tick'); const mN = meta(); if ((mN.nw || []).includes(pop.id)) { mN.nw = mN.nw.filter(x => x !== pop.id); saveS(); b.classList.remove('rf-new'); const nn = q('#rf-nwn'); if (nn) { nn.hidden = !mN.nw.length; nn.textContent = `${mN.nw.length} ${t(mN.nw.length > 1 ? 'nouvelles' : 'nouvelle', 'new')}`; } if (!mN.nw.length) el.querySelectorAll('.rf-ndot').forEach(x => x.remove()); } const d = q('#rf-adet'); if (d) d.innerHTML = albumDet(pop.id); el.querySelectorAll('.rf-alb .rf-rune').forEach(x => x.classList.toggle('rf-on', x.dataset.rid === pop.id)); return; }
    if (!run) {
      const keep = () => { const dk = q('.rf-decks'), sl = dk ? dk.scrollLeft : 0; draw(); const d2 = q('.rf-decks'); if (d2) d2.scrollLeft = sl; };
      if (a === 'dk') { const d = b.dataset.d; if (RF.unlocked(d, metaFor())) { pick.deck = d; pick.stake = Math.min(pick.stake, stakeMax(d)); sfx('tick'); keep(); } else { note(lockTxt(d), 'rf-l-x'); sfx('drop'); } return; }
      if (a === 'stk') { pick.stake = +b.dataset.s; sfx('tick'); keep(); return; }
      if (a === 'pot') { pick.pot = b.dataset.p || ''; sfx('tick'); keep(); return; }
      if (a === 'new' || a === 'newfree') { if (a === 'new' && stored() && !stored().over && !stored().free && !stored().paid) { openPop({t: 'drop'}); return; } newRun(a === 'newfree'); return; }
      if (a === 'dropok') { pop = null; const o = stored(); if (o) { run = o; run.over = 'lose'; metaRun(run, false); run = null; try { localStorage.removeItem(KEY); } catch (e) {} } newRun(false); return; }
      if (a === 'resume') { resume(); return; }
      return;
    }
    if (a === 'raidx' || (a === 'hall' && run && run.raid)) { close(); return; }
    if (a === 'hall') { if (run.over) { try { localStorage.removeItem(KEY); } catch (e) {} } run = null; screen = 'hall'; view = null; pop = null; music('calm'); draw(); return; }
    if (a === 'again') { try { localStorage.removeItem(KEY); } catch (e) {} pick.deck = run.deck0; pick.stake = run.stake; const fr = !!run.free; if (!fr && keysN() < 1) { run = null; screen = 'hall'; view = null; pop = null; music('calm'); draw(); return; } newRun(fr); return; }
    if (a === 'info') { show({t: 'info'}); return; }
    if (a === 'hands') { show({t: 'hands'}); return; }
    if (a === 'deck') { show({t: 'deck'}); return; }
    if (a === 'intent') { show({t: 'intent'}); return; }
    if (a === 'heroinfo') { show({t: 'hero'}); return; }
    if (a === 'rinfo') { show({t: 'rune', id: b.dataset.rid}); return; }
    if (a === 'cinfo') { show({t: 'cons', k}); return; }
    if (a === 'quit') { show({t: 'quit'}); return; }
    if (a === 'quit2') { pop = null; view = null; run.over = 'lose'; metaRun(run, false); store(); screen = 'end'; music('calm'); draw(); return; }
    if (a === 'sell' && pop) { const p = spPos('r:' + pop.id), g = RF.sell(run, run.runes.indexOf(pop.id)); pop = null; if (p && g) FX.label(p.x, p.y + p.h / 2 + 14, `+${g} ${t('Or', 'Gold')}`, 'rf-l-go'); sfx('coin', 4); store(); upd(); return; }
    if (a === 'csell' && pop) { RF.sellCons(run, pop.k); pop = null; sfx('coin', 2); store(); upd(); return; }
    if (a === 'cuse' && pop) { useCons(pop.k); return; }
    if (screen === 'select') {
      if (a === 'fight') { goFight(); return; }
      if (a === 'skip') { doSkip(); return; }
    }
    if (screen === 'fight' && run.fight) {
      const f = run.fight;
      if (a === 'card' && f.hand.includes(+b.dataset.cid)) {
        const id = +b.dataset.cid;
        if (RF.armOf(run, id)) { armSel = armSel === id ? null : id; sfx('card', 5); FX.juice('c:' + id, .1, 3); syncHand(); fightSync(); return; }
        if (armSel != null) { placeArm(id); return; }
      }
      if (a === 'card') { const id = +b.dataset.cid; if (!f.hand.includes(id)) return; const was = f.sel.includes(id); if (RF.toggle(run, f, id)) { sfx('card', was ? 0 : 4 + f.sel.length); FX.juice('c:' + id, .1, 3); } else { FX.juice('c:' + id, .05, 10); sfx('drop'); } syncHand(); fightSync(); return; }
      if (a === 'sort') { RF.sortHand(run, f, b.dataset.by); sfx('card', 2); store(); syncHand(); fightSync(); return; }
      if (a === 'play') { strike(); return; }
      if (a === 'disc') {
        if (armSel != null && f.discards > 0 && f.hand.includes(armSel) && !f.sel.includes(armSel)) f.sel.push(armSel); armSel = null;
        const lost = f.sel.some(i => RF.armsOn(f, i).length);
        if (f.sel.length && f.discards > 0 && RF.discard(run, f)) { if (lost) note(t('Ce que la carte portait part avec elle', 'What the card carried goes with it'), 'rf-l-x', 1300); store(); fightSync(); syncHand(); } return; }
      if (a === 'parade') { if (RF.parade(run, f)) { sfx(f.parade ? 'shield' : 'tick'); const r = FX.rect(q('#rf-av')); if (f.parade && r) FX.burst(r.cx, r.cy, 12, ['#7dd3fc', '#fff'], {spread: 80}); store(); fightSync(); } return; }
      if (a === 'retreat') { doRetreat(); return; }
    }
    if (a === 'cash') { cash(); return; }
    if (a === 'toshop') { RF.next(run); screen = 'shop'; view = null; music('calm'); store(); draw(); return; }
    if (screen === 'shop' && run.shop) {
      if (a === 'sitem') { show({t: 'sitem', k}); return; }
      if (a === 'spack') { show({t: 'spack', k}); return; }
      if (a === 'svo') { show({t: 'svo', k}); return; }
      if (a === 'buy' && pop) { buyItem(pop.k); return; }
      if (a === 'open' && pop) { buyPack(pop.k); return; }
      if (a === 'vbuy' && pop) { buyVouch(pop.k); return; }
      if (a === 'rest') { const h0 = run.hp, rc = FX.rect(q('#rf-rest')); if (RF.rest(run) === 'ok') { sfx('heal'); store(); draw(); if (rc) { FX.burst(rc.cx, rc.cy, 28, ['#fb923c', '#fde047', '#4ade80'], {up: 130, g: -30, w: rc.w * .5}); FX.label(rc.cx, rc.y, `+${run.hp - h0} ${t('PV', 'HP')}`, 'rf-l-hl'); } } return; }
      if (a === 'srr') { if (RF.reroll(run)) { sfx('reroll'); store(); draw(); el.querySelectorAll('.rf-shop [data-rf="sitem"]').forEach((x, j) => { try { x.animate([{transform: 'rotateY(90deg)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 260, delay: j * 70, fill: 'backwards'}); } catch (e) {} }); } return; }
      if (a === 'go') { RF.leaveShop(run); goSelect(); return; }
    }
    if (screen === 'pack' && run.pack) {
      const P = run.pack;
      if (a === 'popt') { P.focus = k; while (P.sel.length > packMax()) P.sel.shift(); sfx('tick'); draw(); return; }
      if (a === 'pcard') { const id = +b.dataset.cid, j = P.sel.indexOf(id); if (j >= 0) P.sel.splice(j, 1); else { P.sel.push(id); while (P.sel.length > packMax()) P.sel.shift(); } sfx('card', 4 + P.sel.length); FX.juice('p:' + id, .1, 3); draw(); return; }
      if (a === 'pok') { pickPack(); return; }
      if (a === 'pskip') { RF.skipPack(run); backFromPack(); return; }
    }
    if (a === 'endless') { RF.goEndless(run); screen = 'shop'; view = null; store(); draw(); return; }
  }

  let tick = 0;
  function open(raid) { pick.pot = null;   /* le choix de potion repart du défaut à chaque ouverture */
    if (el) return; css(); KEY = raid === true ? KEYR : KEY0; raidCb = null;
    el = document.createElement('div'); el.className = 'rf'; el.id = 'rf'; document.body.appendChild(el); setCrt();
    wrap = FX.mount(el).wrap; el.insertAdjacentHTML('beforeend', '<i class="rf-safe" aria-hidden="true"></i>');
    el.addEventListener('pointerdown', ev => { const b0 = ev.target.closest ? ev.target.closest('[data-rf]') : null; downRf = b0 ? b0.dataset.rf : ''; downAt = performance.now(); bubOff(ev); }, true);   /* où le doigt s'est posé : lu par « popx » */
    el.addEventListener('click', onClick); el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp); el.addEventListener('contextmenu', ev => ev.preventDefault());
    ABAD.clear(); warm('packs/pr', 'packs/pg', 'packs/pp', 'packs/pc', 'feu'); el.addEventListener('error', picFail, true); el.addEventListener('load', picLoad, true);   /* « error » et « load » ne remontent pas : on les écoute en capture */
    el.addEventListener('touchmove', ev => { if (drag && (drag.shop || drag.cons) && drag.on && ev.cancelable) ev.preventDefault(); }, {passive: false});   /* un article tenu ne fait plus défiler la boutique */
    try { document.documentElement.classList.add('dnj-on'); } catch (e) {}
    /* L'appli installée depuis le navigateur est verrouillée en portrait (manifeste) : on demande la rotation libre le temps du Puits, on la rend à la fermeture. Refusé sans bruit ailleurs (onglet, APK qui tourne déjà). */
    try { const so = window.screen && screen.orientation; if (so && so.lock) Promise.resolve(so.lock('any')).catch(() => {}); } catch (e) {}
    el._onclose = () => { try { store(); } catch (e) {} try { const so = window.screen && screen.orientation; if (so && so.unlock) so.unlock(); } catch (e) {} clearInterval(tick); FX.unmount(); el = null; wrap = null; run = null; pop = null; busy = false; anim = null; view = null; drag = null; tallyOn = false; screen = 'hall'; lastScreen = ''; try { document.documentElement.classList.remove('dnj-on'); } catch (e) {} try { RogueMusic.stop(); } catch (e) {} try { render(); } catch (e) {} };
    try { modals.push(el); } catch (e) {}
    /* la page peut bouger toute seule (police chargée, barre du navigateur) : les sprites suivent */
    tick = setInterval(() => { if (el && !drag && !busy && sigNow() !== sig) layout(); }, 400);
    screen = 'hall'; run = null; pop = null; view = null; anim = null; busy = false; lastScreen = ''; unl0 = unlockedNow(); setSpeed(); music('calm'); draw();
  }
  function close() { if (!el) return; try { if (modals[modals.length - 1] === el) { closeModal(); return; } const k = modals.indexOf(el); if (k >= 0) modals.splice(k, 1); } catch (e) {} const f = el._onclose; el.remove(); f(); }
  let rzSig = '', rzQ = 0;
  window.addEventListener('resize', () => { if (!el || !wrap || rzQ) return; rzQ = requestAnimationFrame(() => { rzQ = 0; if (!el || !wrap) return; const z = safe(), g = [el.clientWidth, el.clientHeight, z.t, z.b, z.l, z.r].join();
    if (g === rzSig) return; rzSig = g; if (pop) dbg(`écran ${innerWidth}×${innerHeight} pendant « ${pop.t} »`); setCw(); if (pop && pop.t === 'deck') drawPop(); layout(); }); });
  /* Pour les tests */
  return {open, close, raidOpen, raidOn: raidLive, raidKept, raidDrop, _state: () => ({screen, run, busy, pop, view, gl: FX.gl, sprites: FX.count}), _set: (r, sc) => { run = r; view = null; anim = null; screen = sc || (r && r.shop ? 'shop' : 'fight'); draw(); }, _draw: () => draw(), _meta: meta, _settle: () => settle()};
})();
