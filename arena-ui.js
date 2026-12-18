/* Arène : le Donjon de Runelift depuis 12.102.0 (ancien mode test) : écran du nouveau combat. Règles dans arena-engine.js.
   12.91.0 : run de 10 combats, Runes, récompenses, pouvoirs des ennemis, reprise d'une run en cours.
   Ouverte par RogueUI.open(). Progression et récompenses dans S (S.arena, payRun) ; run en cours gardée sur l'appareil (localStorage :
   runelift-arena = run payée, -day = Défi du jour, -free = essai, -raid = expédition de raid). */
const ArenaUI = (() => {
  'use strict';
  const A = ArenaEngine, t = (fr, en) => T(fr, en), name = n => t(n[0], n[1]);
  /* Icônes Lucide (tracés d'origine) */
  const IP = {
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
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
    key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    snow: '<path d="m10 20-1.25-2.5L6 18"/><path d="M10 4 8.75 6.5 6 6"/><path d="m14 20 1.25-2.5L18 18"/><path d="m14 4 1.25 2.5L18 6"/><path d="m17 21-3-6h-4"/><path d="m17 3-3 6 1.5 3"/><path d="M2 12h6.5L10 9"/><path d="m20 10-1.5 2 1.5 2"/><path d="M22 12h-6.5L14 15"/><path d="m4 10 1.5 2L4 14"/><path d="m7 21 3-6-1.5-3"/><path d="m7 3 3 6h4"/>',
    crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>'
  };
  const i = (k, sz = 16) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k] || ''}</svg>`;
  const KI = {prc: ['sword', '#e5e7eb', '../arena/face_estoc'], dbl: ['swords', '#fca5a5', '../arena/face_double'], atk: ['sword', '#ff6b6b', 'face_epee'], all: ['swords', '#ff9f43', '../arena/face_fauchage'], psn: ['drop', '#8fd05a', 'face_poison'], def: ['shield', '#7dd3fc', 'face_bouclier'], heal: ['heart', '#86efac', '../arena/face_soin'], blank: ['x', '#6b7280', 'face_vide'],
    /* 12.194.0 : faces spéciales, image de leur sorte de base + pastille du 2e effet (images à faire : assets/ASSETS.md) */
    vpn: ['sword', '#a3e635', 'face_epee', 'drop'], vmp: ['sword', '#fb7185', 'face_epee', 'heart'], hsh: ['heart', '#86efac', '../arena/face_soin', 'shield'], fpn: ['swords', '#a3e635', '../arena/face_fauchage', 'drop']};
  /* 12.196.0 : les 11 Runes légendaires ont leur image (faite par le propriétaire) */
  const runePic = id => pic('rune_' + id);
  /* Images propres à l'Arène (12.100.0) : Runes, dés, emblèmes de Style, insignes de Palier, fonds */
  const AD = 'assets/arena/', pic = (f, cls) => `<img class="${cls || ''}" src="${AD}${f}.webp" alt="" draggable="false">`, dieArt = d => pic('die_' + (d.id.startsWith('fam_') ? 'fam' : d.id), 'ar-dart');
  const DIR = 'assets/dungeon/', KEY = 'runelift-arena';
  let el = null, run = null, c = null, sel = -1, undo = [], busy = false, screen = 'intro', confirmEnd = false, forgePick = -1, campSharp = false, pop = null, pickTier = null, pickStyle = 'equilibre', news = [], sage = false, choice = 0, choiceKey = '', newsKeep = '', newsKey = '';

  const stats = () => { try { return RogueUI._sheet(); } catch (e) { return A.playerStats({}); } };
  /* Équipement porté et maîtrise de la classe, lus dans S (jamais écrits) : arme (type, rareté, Gemmes serties), armure (poids, rareté), anneau (rareté) */
  function gearOf(raid) {
    try { const V = RuneliftV2, I = S.inv || {}, E = I.equipped || {}, g = {};
      const w = I.weapons && E.weapon ? I.weapons[E.weapon] : null, ar = I.armors && E.armor ? I.armors[E.armor] : null, rg = I.rings && E.ring ? I.rings[E.ring] : null;
      if (w && w.t) g.weapon = {t: w.t, r: w.r | 0, gems: (Array.isArray(w.runes) ? w.runes.slice(0, V.gemSlots(S, w)) : []).map(V.gemParse).filter(Boolean)};
      if (ar && V.GEAR[ar.k]) g.armor = {wt: V.GEAR[ar.k].wt || 'm', r: ar.r | 0};
      if (rg && V.GEAR[rg.k]) g.ring = {r: rg.r | 0};
      /* bonus chiffrés : équipement et enchantements, bénédiction, talents de combat, titre de combat, passif du familier ; 12.131.0 : attributs, Charge et talents de classe (heroFx) */
      try { let fx = V.gearFx(S), ti = null, fam = null; try { ti = combatTitle(); } catch (e) {} try { if (compOn() && compSt().act) fam = (V.famCombat(S) || {}).fx || null; } catch (e) {} let hf = null; try { hf = typeof heroFx === 'function' ? heroFx() : null; } catch (e) {} g.fx = V.addFx(fx, V.ctFx(attrSt().ct, hunter().lvl), ti ? ti.fx : null, fam, hf, raid ? null : {dmg: A.weaponMul(stats())}); } catch (e) {}
      return g; } catch (e) { return {}; }
  }
  const mastOf = () => { try { return pclMast((S.attr || {}).cls || 'g').lv | 0; } catch (e) { return 0; } };
  const DAYF = {damage: 'panda', heal: 'axolotl', break: 'rhino'}, dayFam = () => { try { const a = run && run.daily && run.allies.find(x => x.id === 'fam'); return (a && COMP[DAYF[a.kind]] && DAYF[a.kind]) || ''; } catch (e) { return ''; } }; /* 12.157.0 : familier du Défi du jour, le même pour tous */
  const heroSrc = () => { try { const a = pclArt((run && run.daily && run.cls) || (S.attr || {}).cls || 'g'); return a ? `hero/${a}.webp` : ''; } catch (e) { return ''; } };
  const famSrc = () => { try { if (dayFam()) return compPic(dayFam(), 1); if (typeof compOn !== 'function' || !compOn()) return ''; const k = compOf(); return k && k.img ? k.img : ''; } catch (e) { return ''; } };
  const famName = () => { try { if (dayFam()) return t(COMP[dayFam()].s[0], COMP[dayFam()].s[1]); const k = compOf(); return (k && k.name) || t('Familier', 'Familiar'); } catch (e) { return t('Familier', 'Familiar'); } };
  const foeDef = id => (A.FOE_INFO[id] || {name: [id, id], art: ''});
  const foeArt = id => DIR + foeDef(id).art + '.webp';
  const sfx = k => { try { RogueSfx.play(k); } catch (e) {} };
  /* Décor et nom du biome de l'acte en cours ; musique du Donjon selon l'écran */
  const BG = {catacombes: 'arena_dungeon_bg2', givre: 'biome_givre_arena2', forge: 'biome_forge_arena2', neant: 'biome_neant_arena2'};
  const biomeName = b => A.BIOME_NAMES[b] ? name(A.BIOME_NAMES[b]) : '';
  function mood() { try { RogueMusic.play(screen === 'combat' && c ? (c.boss ? 'boss' : c.foes.some(f => f.tier === 'elite' && f.hp > 0) ? 'elite' : 'fight') : screen === 'end' && run && run.over === 'win' ? 'victory' : screen === 'rune' || screen === 'forge' ? 'camp' : 'calm'); } catch (e) {} }
  /* Run en cours, gardée hors de S */
  /* Une run gagnée reste gardée tant que le joueur n'a pas choisi : s'arrêter ou passer en Mode infini */
  const keepable = r => !!r && (!r.over || (r.over === 'win' && !r.endless));
  /* 12.102.0 : l'expédition de raid a sa propre place (RKEY), pour ne pas écraser une run du Donjon en cours */
  const RKEY = KEY + '-raid', DKEY = KEY + '-day', FKEY = KEY + '-free', SK = () => !run ? KEY : run.raid ? RKEY : run.daily ? DKEY : run.free ? FKEY : KEY; /* 12.157.0 : Défi du jour et run d'essai ont aussi leur place : ils effaçaient la run payée avec une Clé */
  const store = () => { try { if (keepable(run)) localStorage.setItem(SK(), JSON.stringify({run, c: run.over ? null : c, screen})); else if (run) localStorage.removeItem(SK()); } catch (e) {} };
  const storedRaid = () => { try { const x = JSON.parse(localStorage.getItem(RKEY) || 'null'); return x && x.run && x.run.raid && !x.run.over && Array.isArray(x.run.dice) ? x : null; } catch (e) { return null; } };
  const stored = key => { try { const x = JSON.parse(localStorage.getItem(key || KEY) || 'null'); return x && (key || (!x.run.daily && !x.run.free)) && keepable(x.run) && Array.isArray(x.run.dice) && typeof x.run.stage === 'number' ? x : null; } catch (e) { return null; } };
  const storedDay = () => { const x = stored(DKEY); return x && x.run.daily === today() && !x.run.over ? x : null; };
  /* Progression gardée d'une run à l'autre (Exploits, Palier ouvert, record), hors de S elle aussi */
  /* 12.102.0 : la progression vit dans S.arena (sauvegardée et synchronisée) ; celle du mode test (localStorage) est reprise une fois */
  const meta = () => { try { if (!S.arena) { let old = null; try { old = JSON.parse(localStorage.getItem(KEY + '-meta') || 'null'); } catch (e) {} S.arena = A.cleanMeta(old); try { localStorage.removeItem(KEY + '-meta'); } catch (e) {} } return A.cleanMeta(S.arena); } catch (e) { return A.newMeta(); } };
  const saveMeta = m => { try { S.arena = m; save(); } catch (e) {} };
  /* Clés du Donjon (S.rogue, tenues par RogueUI) */
  const G = () => { try { return RogueUI._state(); } catch (e) { return {keys: 0}; } };
  const labOn = () => { try { return !!S.settings.lab; } catch (e) { return false; } };
  /* Récompenses d'une run (12.102.0, mêmes règles que l'ancien Donjon) : payées une fois quand la run finit (run.paid), puis une fois pour la partie Mode infini (run.paid.inf).
     Jamais pour le Défi du jour, une run d'essai ou une expédition de raid. */
  const PAY = {win: 5, winCap: 30, boss: 50, infinite: 10, cap: 150, tier: .1}; /* 12.137.0 : +10 % d'Or par Palier */
  function payRun() {
    if (!run || !run.over || run.free || run.daily || run.raid) return;
    const k = 1 + PAY.tier * (run.tier || 0), full = run.over === 'win' || !!run.endless, safe = f => { try { return f(); } catch (e) { return null; } };
    if (!run.paid) {
      const wins = Math.min(run.stage, A.STAGES), gold = Math.round((Math.min(PAY.winCap, wins * PAY.win) + (full ? PAY.boss : 0)) * k * (1 + ((run.gx && run.gx.pay) || 0))), mats = Math.min(5, 1 + Math.floor(wins / 2.5));
      run.paid = {gold, mats, ess: full ? 1 : 0, loot: [], wins};
      safe(() => ['ore', 'wood', 'herb'].forEach(m => matAdd(m, mats))); if (full) safe(() => matAdd('bossEss', 1));
      safe(() => { run.paid.loot = Gear.dungeon({tier: (run.tier || 0) + 1, bossDown: full, stats: {wins}, infWins: 0}).map(x => ({it: x.it, sold: x.sold || 0, wait: x.wait || 0})); });
      /* 12.134.0 : une Potion de soin prise au départ et jamais bue revient dans le Coffre */
      safe(() => { if (!run.potion) return; const pk = run.potion === 2 ? 'gsoin' : 'dsoin'; run.potion = 0; run.paid.back = pk; Gear.take({key: 'p:' + pk, nm: t(INV[pk].n[0], INV[pk].n[1]), pic: invImg(pk, 46), add: () => { S.inv[pk] = (+S.inv[pk] || 0) + 1; save(); }}); });
      safe(() => { gqTick('run', 1); gqTick('win', wins); gqTick('floor', Math.min(A.STAGES, wins + (full ? 0 : 1))); }); safe(() => pclWin(wins * 2 + (full ? 20 : 0)));
      safe(() => { if (gold) giveGold('rogue', 'ar' + run.rid, gold); else save(); });
    }
    if (run.endless && run.over === 'lose' && !run.paid.inf) {
      const inf = Math.max(0, run.stage - A.STAGES), gold = Math.max(0, Math.min(Math.round(PAY.cap * k) - run.paid.gold, Math.round(inf * PAY.infinite * k)));
      run.paid.inf = {n: inf, gold, loot: []};
      safe(() => { run.paid.inf.loot = Gear.dungeon({tier: (run.tier || 0) + 1, bossDown: false, stats: {wins: 0}, infWins: inf}).map(x => ({it: x.it, sold: x.sold || 0, wait: x.wait || 0})); });
      safe(() => { gqTick('win', inf); gqTick('floor', run.stage); }); safe(() => pclWin(inf * 2));
      safe(() => { if (gold) giveGold('rogue', 'ar' + run.rid + 'i', gold); else save(); });
    }
  }
  /* Défi du jour : résultat publié à la guilde (champ dj de la fiche, lu par RogueUI.dailyPub) */
  function dailyDone() { try { if (!run || !run.daily || !run.over) return; const reached = run.stage + (run.over === 'lose' ? 1 : 0), st = G(), o = st.daily, n = {d: run.daily, f: Math.min(200, reached), h: run.stats.maxPts || 0, w: run.over === 'win' || run.endless ? 1 : 0}; if (o && o.d === n.d && (o.f > n.f || (o.f === n.f && (+o.h || 0) >= n.h && (o.w || 0) >= n.w))) return; /* 12.157.0 : le meilleur essai du jour */ st.daily = n; save(); setTimeout(() => { try { gldSync(true); } catch (e) {} }, 400); } catch (e) {} }
  /* Expédition de raid en cours : nom et image du boss, et la fonction qui reçoit le résultat (guild.js) */
  let raidCtx = null;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  /* Après un combat fini : met la progression à jour et retient les Exploits gagnés pour les annoncer */
  function progress(done) { if (run.raid) return null; const out = A.metaAfter(meta(), run, done); saveMeta(out.meta); out.earned.forEach(id => news.push(id)); return out; }

  /* Contexte pour chiffrer une face : le combat s'il y en a un, sinon la run (hors combat) */
  const ctx = () => c || {unit: run.unit, runes: run.runes, allies: run.allies, gx: run.gx};
  const amt = (f, d) => A.amount(ctx(), f, d);
  function faceHtml(f, n, big) {
    const [ico, col, art] = KI[f.k];
    return `<span class="ar-face k-${f.k}${big ? ' big' : ''}" style="--fc:${col}">${art ? `<img src="${DIR}${art}.webp" alt="" draggable="false">` : `<i>${i(ico, big ? 30 : 22)}</i>`}${KI[f.k][3] ? `<em class="ar-fbadge">${i(KI[f.k][3], big ? 14 : 11)}</em>` : ''}${f.k === 'blank' ? '' : `<b>${n}</b>`}</span>`;
  }
  /* Pouvoirs annoncés par un ennemi ce tour : [icône, texte court, phrase] */
  function powers(it) {
    const out = [];
    if (it.psn) out.push(['drop', t('Poison', 'Poison'), t(`Son coup t’empoisonne : ${it.psn} de vie perdue par tour pendant ${A.TUNE.psnTurns} tours, même avec un Bouclier.`, `Its hit poisons you: ${it.psn} health lost per turn for ${A.TUNE.psnTurns} turns, even through a Shield.`)]);
    if (it.steal) out.push(['heart', t('Vole la vie', 'Lifesteal'), t('Il se soigne de ce que tu ne bloques pas.', 'It heals for whatever you fail to block.')]);
    if (it.heal) out.push(['heart', t('Soigne', 'Heals'), t(`Il rend ${Math.round(it.heal * 100)} % de sa vie à l’ennemi le plus blessé.`, `It restores ${Math.round(it.heal * 100)}% health to the most wounded enemy.`)]);
    if (it.buff) out.push(['up', t('Se renforce', 'Powers up'), t(`Ses coups font +${Math.round(it.buff * 100)} % jusqu’à la fin du combat.`, `Its hits deal +${Math.round(it.buff * 100)}% until the fight ends.`)]);
    if (it.stone) out.push(['lock', t('Pétrifie', 'Petrifies'), t(`Au prochain tour, ${it.stone} de tes dés sera changé en pierre : ni relancé, ni joué.`, `Next turn, ${it.stone} of your dice turns to stone: no reroll, no play.`)]);
    if (it.chill) out.push(['snow', t('Glace', 'Chills'), t(`Au prochain tour, tu as ${it.chill} Relance de moins.`, `Next turn, you have ${it.chill} fewer Reroll.`)]);
    return out;
  }
  function foeCard(f, can) {
    const dead = f.hp <= 0, it = f.intent || {}, d = f.raid && raidCtx ? {name: [raidCtx.name, raidCtx.name], art: ''} : foeDef(f.id), img = f.raid && raidCtx && raidCtx.art ? raidCtx.art : foeArt(f.id), dealt = f.raid && c.raid ? c.raid.hit + c.raid.psn : 0, who = it.target === 'both' ? `${i('user', 11)}${i('paw', 11)}` : it.target === 'fam' ? i('paw', 12) : i('user', 12), pw = dead ? [] : powers(it);
    const intent = dead ? '' : it.dmg ? `<span class="ar-int atk">${i('sword', 12)}<b>${it.dmg}${it.hits > 1 ? '×' + it.hits : ''}</b>${i('right', 10)}${who}</span>` : it.wait ? `<span class="ar-int wait">${t('Se prépare', 'Winds up')}</span>` : pw.length ? '' : `<span class="ar-int idle">${t('Ne frappe pas', 'No attack')}</span>`;
    return `<div class="ar-fcol ${f.tier}${dead ? ' dead' : ''}">
      <button class="ar-ints" data-ar="finfo" data-n="${f.n}" ${dead ? 'disabled' : ''} aria-label="${t('Ce que fait cet ennemi', 'What this enemy does')}">${intent}${!dead && f.guard > 0 ? `<span class="ar-int grd">${i('shield', 12)}<b>${f.guard}</b></span>` : ''}${pw.map(p => `<span class="ar-int pw">${i(p[0], 11)}${p[1]}</span>`).join('')}</button>
      <button class="ar-foe ${f.tier}${dead ? ' dead' : ''}${can ? ' can' : ''}" data-ar="foe" data-n="${f.n}" ${dead ? 'disabled' : ''} aria-label="${esc(name(d.name))}${f.raid ? '' : `, ${f.hp} ${t('PV', 'HP')}`}${it.dmg ? ', ' + t(`va frapper ${it.dmg * it.hits}`, `will hit for ${it.dmg * it.hits}`) : ''}">
      <span class="ar-pic"><img src="${esc(img)}" alt="" draggable="false"></span>
      <span class="ar-nm">${f.tier === 'boss' ? i('crown', 11) : ''}${esc(name(d.name))}</span>
      ${f.raid ? `<span class="ar-bar foe raid"><u style="width:100%"></u><b>${t('Dégâts', 'Damage')} : ${dealt}</b></span>` : `<span class="ar-bar foe"><u style="width:${Math.max(0, 100 * f.hp / f.maxHp)}%"></u><b>${Math.max(0, f.hp)}</b></span>`}
      ${!dead && f.psn > 0 ? `<span class="ar-psn">${i('drop', 11)}${f.psn}</span>` : ''}${!dead && f.pow > 1 ? `<span class="ar-psn pow">${i('up', 11)}${Math.round((f.pow - 1) * 100)} %</span>` : ''}</button></div>`;
  }
  function allyCard(a, inc, can) {
    const hero = a.id === 'hero', src = hero ? heroSrc() : famSrc(), ko = a.hp <= 0, x = inc[a.id] || {raw: 0, loss: 0, psn: 0};
    const fore = ko ? `<span class="ar-fore ko">K.-O.</span>` : x.raw <= 0 && !x.psn ? `<span class="ar-fore calm">${t('Pas visé', 'Not targeted')}</span>` : x.dead ? `<span class="ar-fore die">${i('skull', 12)} ${hero ? t('Tu meurs', 'You die') : 'K.-O.'}</span>` : x.loss > 0 ? `<span class="ar-fore hurt">${i('sword', 11)} −${x.loss}</span>` : `<span class="ar-fore safe">${i('shield', 11)} ${t('Protégé', 'Safe')}</span>`;
    return `<button class="ar-ally${hero ? ' hero' : ' fam'}${ko ? ' dead' : ''}${can ? ' can' : ''}" data-ar="ally" data-id="${a.id}" ${ko ? 'disabled' : ''} aria-label="${hero ? t('Toi', 'You') : esc(famName())}, ${a.hp} ${t('PV sur', 'HP of')} ${a.maxHp}">
      <span class="ar-apic">${src ? `<img src="${esc(src)}" alt="" draggable="false">` : i(hero ? 'user' : 'paw', 30)}</span>
      <span class="ar-ainfo"><span class="ar-arow"><b>${hero ? t('Toi', 'You') : esc(famName())}</b>${a.psnT > 0 ? `<em class="ar-sh psn">${i('drop', 11)}${a.psn}</em>` : ''}${a.shield > 0 ? `<em class="ar-sh">${i('shield', 12)}${a.shield}</em>` : ''}</span>
        <span class="ar-bar ally"><u style="width:${Math.max(0, 100 * a.hp / a.maxHp)}%"></u>${!ko && x.loss > 0 ? `<s style="left:${Math.max(0, 100 * (a.hp - x.loss) / a.maxHp)}%;width:${100 * x.loss / a.maxHp}%"></s>` : ''}<b>${Math.max(0, a.hp)} / ${a.maxHp}</b></span>
        ${fore}</span></button>`;
  }
  function dieTile(d, k) {
    const f = A.face(d), playable = c.phase === 'use' && A.targets(c, k).length > 0, n = amt(f, d);
    return `<button class="ar-die o-${d.owner}${d.lock ? ' lock' : ''}${d.used ? ' used' : ''}${d.out ? ' out' : ''}${d.stone ? ' stone' : ''}${sel === k ? ' sel' : ''}${c.phase === 'use' && !playable && !d.used && !d.out ? ' dud' : ''}" data-ar="die" data-k="${k}" ${d.out || d.used || d.stone ? 'disabled' : ''} aria-pressed="${c.phase === 'roll' ? !!d.lock : sel === k}" aria-label="${t('Dé', 'Die')} ${k + 1} : ${d.stone ? t('pétrifié', 'petrified') : esc(name(A.KINDS[f.k].name)) + (f.k === 'blank' ? '' : ' ' + n)}${d.lock ? ', ' + t('gardé', 'kept') : ''}">
      <span class="ar-own">${dieArt(d)}</span>${d.out ? `<span class="ar-face k-blank"><i>${i('skull', 20)}</i></span>` : d.stone ? `<span class="ar-face k-blank"><i>${i('lock', 20)}</i></span>` : faceHtml(f, n)}${d.lock ? `<span class="ar-lk">${i('lock', 11)}</span>` : ''}${d.used ? `<span class="ar-lk ok">${i('check', 11)}</span>` : ''}</button>`;
  }
  const playableLeft = () => c.dice.filter((d, k) => A.targets({...c, phase: 'use'}, k).length).length;
  /* Échelle des 10 combats ; en Mode infini elle repart à chaque boucle, avec le numéro de la boucle */
  const ladder = stage => { const R = !!(run && run.raid), N = R ? A.RAID.stages : A.STAGES, at = R ? stage : stage % N, loop = R ? 0 : A.loopOf(stage); return `<span class="ar-lad" aria-label="${t(`Combat ${stage + 1}`, `Fight ${stage + 1}`)}">${(R ? A.PLAN.slice(0, N).map((p, k) => ({boss: k === N - 1})) : A.PLAN).map((p, k) => { const pt = !R && run && run.path ? run.path[loop * N + k] : ''; return `<i class="${k < at ? 'done' : k === at ? 'now' : ''}${p.boss ? ' boss' : ''}${pt === 'e' ? ' el' : pt === 'c' ? ' camp' : ''}"></i>`; }).join('')}${loop ? `<em class="ar-loop">${t('Infini', 'Endless')} ${loop + 1}</em>` : ''}</span>`; };
  const runeTile = (id, k) => { const r = A.RUNES[id]; return `<button class="ar-rune" data-ar="rinfo" data-id="${id}" style="--rc:${r.color}" aria-label="${esc(name(r.name))}">${runePic(id)}</button>`; };
  const top = title => `<div class="ar-top"><button class="ar-x" data-ar="close" aria-label="${t('Quitter', 'Leave')}">${i('x', 18)}</button><b>${title}</b>${run && run.free ? `<span class="ar-tag">${t('Essai', 'Trial')}</span>` : run && run.raid ? `<span class="ar-tag">${t('Raid', 'Raid')}</span>` : ''}<button class="ar-x" data-ar="help" aria-label="${t('Règles', 'Rules')}">${i('help', 18)}</button></div>`;

  function combatHtml() {
    const inc = A.incoming(c), can = sel >= 0 ? A.targets(c, sel) : [], selF = sel >= 0 ? A.face(c.dice[sel]) : null;
    const hint = c.phase === 'roll' ? (c.rolls > 0 ? t('Touche les dés que tu veux garder, puis relance les autres.', 'Tap the dice you want to keep, then reroll the others.') : t('Plus de Relance : joue tes dés.', 'No Rerolls left: play your dice.'))
      : selF ? `${selF.k === 'blank' ? t('Dé de secours : Bouclier', 'Spare Die: Shield') + ' ' + c.unit.def : esc(name(A.KINDS[selF.k].name)) + ' ' + amt(selF, c.dice[sel])} : ${A.KINDS[selF.k].target === 'foe' ? t('touche un ennemi', 'tap an enemy') : t('touche toi ou ton familier', 'tap yourself or your familiar')}`
      : playableLeft() ? t('Touche un dé, puis sa cible.', 'Tap a die, then its target.') : t('Tous tes dés sont joués. Finis le tour.', 'All your dice are played. End the turn.');
    const left = playableLeft();
    /* Première run, premier combat : le guide remplace l'indication et fait briller le bon bouton */
    let coach = '', pz = '';
    if (!sage && !run.raid && meta().runs === 0 && !run.daily && !run.endless && c.stage === 0 && c.turn <= 2) {
      if (c.phase === 'roll' && c.rolls > 0 && !c.dice.some(d => d.lock)) { pz = 'dice'; coach = t('Voici tes 5 dés. Touche ceux que tu veux garder : une Épée frappe, un Bouclier te protège.', 'These are your 5 dice. Tap the ones you want to keep: a Sword hits, a Shield protects you.'); }
      else if (c.phase === 'roll' && c.rolls > 0) { pz = 'roll'; coach = t(`Relance les autres dés (${c.rolls} Relance${c.rolls > 1 ? 's' : ''}). Quand le tirage te plaît, touche « Jouer mes dés ».`, `Reroll the other dice (${c.rolls} Reroll${c.rolls > 1 ? 's' : ''} left). When you like the roll, tap "Play my dice".`); }
      else if (c.phase === 'roll') { pz = 'done'; coach = t('Plus de Relance. Touche « Jouer mes dés ».', 'No Rerolls left. Tap "Play my dice".'); }
      else if (!selF && left) { pz = 'dice'; coach = t('Touche un dé, puis sa cible. Au-dessus de chaque ennemi : le coup qu’il prépare et qui il vise.', 'Tap a die, then its target. Above each enemy: the hit it is preparing and who it targets.'); }
      else if (!selF) { pz = 'end'; coach = t('Finis le tour : les ennemis frappent. Le chiffre rouge sous ta vie est ce que tu vas perdre.', 'End the turn: the enemies strike. The red number under your health is what you will lose.'); }
    }
    const btns = c.phase === 'roll'
      ? `<button class="ar-btn" data-ar="roll" ${c.rolls > 0 && c.dice.some(d => !d.lock && !d.out && !d.stone) ? '' : 'disabled'}>${i('roll', 16)} ${t('Relancer', 'Reroll')} (${c.rolls}/${c.rollsMax})</button><button class="ar-btn primary" data-ar="done">${i('check', 16)} ${t('Jouer mes dés', 'Play my dice')}</button>`
      : `<button class="ar-btn" data-ar="undo" ${undo.length ? '' : 'disabled'}>${i('undo', 16)} ${t('Annuler', 'Undo')}</button><button class="ar-btn primary${confirmEnd ? ' warn' : ''}" data-ar="end">${confirmEnd ? t(`Confirmer (${left} dé${left > 1 ? 's' : ''} non joué${left > 1 ? 's' : ''})`, `Confirm (${left} unplayed ${left > 1 ? 'dice' : 'die'})`) : t('Fin du tour', 'End turn')}</button>`;
    return `${top(c.raid ? `${t('Boss de raid', 'Raid boss')} · ${t(`Tour ${c.turn}/${c.raid.turns}`, `Turn ${c.turn}/${c.raid.turns}`)}` : run.raid ? `${t(`Vague ${c.stage + 1}/${A.RAID.stages - 1}`, `Wave ${c.stage + 1}/${A.RAID.stages - 1}`)} · ${t(`Tour ${c.turn}`, `Turn ${c.turn}`)}` : `${t(`Combat ${c.stage + 1}`, `Fight ${c.stage + 1}`)}${c.boss ? ' · ' + t('Boss', 'Boss') : ''} · ${t(`Tour ${c.turn}`, `Turn ${c.turn}`)}`)}
      <div class="ar-sub">${ladder(c.stage)}${run.daily ? `<em class="ar-loop day">${t('Défi du jour', 'Daily')}</em>` : run.tier ? `<em class="ar-loop tier">${name(A.TIERS[run.tier].name)}</em>` : ''}${run.route === 'elite' && !run.raid ? `<em class="ar-loop elite">${t('Route Élite', 'Elite path')}</em>` : ''}<em class="ar-biome">${esc(biomeName(c.biome))}</em><span class="ar-runes"><button class="ar-rune trait" data-ar="trait" style="--rc:#f3cf7a" aria-label="${t('Ton trait de classe', 'Your class trait')}">${pic('die_cls_' + (A.TRAITS[c.cls] ? c.cls : 'g'))}</button>${c.runes.filter(id => A.RUNES[id]).map(runeTile).join('')}</span></div>
      <div class="ar-foes n${c.foes.length}">${c.foes.map(f => foeCard(f, can.includes('f' + f.n))).join('')}</div>
      <div class="ar-allies">${c.allies.map(a => allyCard(a, inc, can.includes(a.id))).join('')}</div>
      <div class="ar-hint${coach ? ' coach' : ''}" role="status">${coach ? `<span>${i('help', 15)} ${coach}</span>` : sage ? t('Sage : touche le dé dont tu veux choisir la face.', 'Sage: tap the die whose face you want to choose.') : hint}</div>
      ${c.cls === 'ms' && c.phase === 'roll' && !c.first.set ? `<button class="ar-btn ar-sage${sage ? ' on' : ''}" data-ar="sage">${i('star', 15)} ${sage ? t('Annuler', 'Cancel') : t('Sage : choisir la face d’un dé', 'Sage: choose a die’s face')}</button>` : ''}
      <div class="ar-dice${pz === 'dice' ? ' pz' : ''}">${c.dice.map(dieTile).join('')}</div>
      <div class="ar-btns${pz && pz !== 'dice' ? ' pz-' + pz : ''}">${btns}</div>`;
  }
  function introHtml() {
    const st = stats(), keep = stored(), m = meta(), styles = A.unlockedStyles(m), keys = +G().keys || 0, KMAX = (typeof RogueUI === 'object' && RogueUI.KEY_MAX) || 5;
    if (pickTier == null || pickTier > m.tier) pickTier = m.tier; if (!styles.includes(pickStyle)) pickStyle = 'equilibre';
    const T0 = A.TIERS[pickTier], done = A.EXPLOITS.filter(x => m.done[x.id]).length, day = today(), dBest = m.daily.day === day ? m.daily.best || 0 : 0;
    return `${top(t('Arène', 'Arena'))}
      <div class="ar-body">
      <div class="ar-title"><b>${t('L’Arène', 'The Arena')}</b><small>${t('10 combats, puis l’infini', '10 fights, then endless')}</small></div>
      <button class="ar-hub" data-ar="log" aria-label="${t('Tes dernières runs', 'Your last runs')}"><span><b>${m.best || 0}</b>${t('record (combat)', 'best (fight)')}</span><span><b>${m.wins}</b>${t('runs gagnées', 'runs won')}</span><span><b>${done}/${A.EXPLOITS.length}</b>${t('Exploits', 'Feats')}</span></button>
      <div class="ar-card"><h3>${t('Palier', 'Tier')}</h3>
        <div class="ar-tier"><button class="ar-x" data-ar="tier" data-d="-1" ${pickTier > 0 ? '' : 'disabled'} aria-label="${t('Palier plus bas', 'Lower tier')}">${i('undo', 16)}</button>${pic('tier_' + pickTier, 'ar-tpic')}<span><b>${name(T0.name)}</b><small>${pickTier ? t('En plus des Paliers d’avant : ', 'On top of earlier tiers: ') : ''}${name(T0.rule)}${pickTier ? `<br>${t(`En tout : ennemis +${Math.round((A.tierMods(pickTier).hp - 1) * 100)} % de vie, Or de fin de run +${Math.round(PAY.tier * pickTier * 100)} %.`, `In all: enemies +${Math.round((A.tierMods(pickTier).hp - 1) * 100)}% health, end-of-run Gold +${Math.round(PAY.tier * pickTier * 100)}%.`)}` : ''}</small></span><button class="ar-x" data-ar="tier" data-d="1" ${pickTier < m.tier ? '' : 'disabled'} aria-label="${t('Palier plus haut', 'Higher tier')}">${i('right', 16)}</button></div>
        ${m.tier < A.TIERS.length - 1 ? `<small class="ar-dim">${pickTier === m.tier ? t('Gagne une run à ce Palier pour ouvrir le suivant.', 'Win a run at this tier to unlock the next one.') : t(`Paliers ouverts : 0 à ${m.tier}.`, `Tiers unlocked: 0 to ${m.tier}.`)}</small>` : ''}</div>
      <div class="ar-card"><h3>${t('Style de dés', 'Dice style')}</h3>
        <div class="ar-styles">${Object.keys(A.STYLES).map(k => { const S0 = A.STYLES[k], open = styles.includes(k), x = A.EXPLOITS.find(e => e.style === k); return `<button class="ar-style${pickStyle === k ? ' on' : ''}${open ? '' : ' locked'}" data-ar="style" data-k="${k}" ${open ? '' : 'disabled'}>${pic('style_' + k)}<span><b>${open ? '' : i('lock', 12)}${name(S0.name)}</b><small>${open ? name(S0.desc) : t('À débloquer : ', 'To unlock: ') + (x ? name(x.desc) : '')}</small></span></button>`; }).join('')}</div>
        </div>
      <div class="ar-card"><h3>${t('Ton héros', 'Your hero')}</h3>${heroLines(st)}</div>
      <div class="ar-row2"><button class="ar-btn" data-ar="daily">${i('star', 16)} ${storedDay() ? t('Reprendre le Défi', 'Resume the challenge') : t('Défi du jour', 'Daily challenge')}${dBest ? ` · ${t('combat', 'fight')} ${dBest}` : ''}</button><button class="ar-btn" data-ar="feats">${i('crown', 16)} ${t('Exploits', 'Feats')}</button></div>
      <p class="ar-dim">${i('key', 13)} ${t(`Clés : ${keys}/${KMAX}. Une run coûte 1 Clé ; tes séances, ton cardio, tes étirements et tes méditations en donnent. Le Défi du jour est gratuit et ne paie pas ; aujourd’hui : ${dayTxt()}. Ton meilleur essai est montré à ta guilde.`, `Keys: ${keys}/${KMAX}. A run costs 1 Key; your workouts, cardio, stretching and meditation give them. The Daily challenge is free and pays nothing; today: ${dayTxt()}. Your best attempt is shown to your guild.`)}</p>
      ${labOn() && typeof RFUI !== 'undefined' ? `<button class="ar-btn primary" data-ar="rf">${t('Nouveau : le Puits des Runes (mode test)', 'New: the Rune Well (test mode)')}</button>` : ''}${labOn() ? `<button class="ar-btn" data-ar="free">${t('Run d’essai (mode test : sans Clé, sans récompense)', 'Trial run (test mode: no Key, no rewards)')}</button>` : ''}</div>
      <div class="ar-btns">${keep ? `<button class="ar-btn" data-ar="start" ${keys > 0 ? '' : 'disabled'}>${t('Nouvelle run · 1 Clé', 'New run · 1 Key')}</button><button class="ar-btn primary" data-ar="resume">${keep.run.over ? t('Reprendre (run gagnée)', 'Resume (run won)') : t(`Reprendre (combat ${keep.run.stage + 1})`, `Resume (fight ${keep.run.stage + 1})`)}</button>` : `<button class="ar-btn primary" data-ar="start" ${keys > 0 ? '' : 'disabled'}>${keys > 0 ? t('Commencer · 1 Clé', 'Start · 1 Key') : t('Pas de Clé : fais une séance', 'No Key: do a workout')}</button>`}</div>`;
  }
  /* Ce que le héros apporte dans l'Arène : classe (dé et trait), arme, Gemmes, armure, anneau, maîtrise */
  const dayTxt = () => { const s = A.dailyStats(today()), D = typeof COMP === 'object' ? COMP[DAYF[s.familiar]] : null; return name(A.TRAITS[s.classKey].name) + (D ? ' + ' + t(D.s[0], D.s[1]) : ''); };
  function heroLines(st) {
    const k = A.TRAITS[st.classKey] ? st.classKey : 'g', T0 = A.TRAITS[k], g = gearOf(), gx = A.gearFx(g, mastOf()), u = {unit: A.newRun({stats: st, seed: 1}).unit, runes: [], allies: []};
    const row = (ico, title, txt) => `<li>${i(ico, 15)}<span><b>${title}</b> ${txt}</span></li>`;
    const fTxt = f => `${name(A.KINDS[f.k].name)} ${A.amount(u, f)}`;
    return `<ul class="ar-hero">${row('user', name(T0.name) + ' :', name(T0.desc) + ' ' + t(`Ton 4e dé est le ${name(A.DICE['cls_' + k].name).toLowerCase()}.`, `Your 4th die is the ${name(A.DICE['cls_' + k].name).toLowerCase()}.`))}
      ${gx.face ? row('sword', t('Arme :', 'Weapon:'), t(`une face ${fTxt(gx.face)} remplace une face vide de ton premier dé.`, `a ${fTxt(gx.face)} face replaces a blank face on your first die.`)) : row('sword', t('Arme :', 'Weapon:'), t('aucune arme portée.', 'no weapon equipped.'))}
      ${gx.runes.length ? row('star', t('Gemmes :', 'Gems:'), t(`tu commences avec ${gx.runes.map(id => name(A.RUNES[id].name)).join(', ')}. En plus des Runes à gagner.`, `you start with ${gx.runes.map(id => name(A.RUNES[id].name)).join(', ')}. On top of the Runes you win.`)) : row('star', t('Gemmes :', 'Gems:'), t('aucune Gemme sertie. Une Gemme sertie sur ton arme devient une Rune de départ.', 'no Gem socketed. A Gem socketed in your weapon becomes a starting Rune.'))}
      ${(() => { const m = gx.mul; if (!m && !gx.pay && !gx.dr) return ''; const pc = v => (v >= 1 ? '+' : '−') + Math.abs(Math.round((v - 1) * 100)) + ' %', L = []; if (m) { if (m.atk !== 1) L.push(t('Épées', 'Swords') + ' ' + pc(m.atk)); if (m.def !== 1) L.push(t('Boucliers', 'Shields') + ' ' + pc(m.def)); if (m.heal !== 1) L.push(t('Soins', 'Heals') + ' ' + pc(m.heal)); if (m.psn !== 1) L.push(t('Poison', 'Poison') + ' ' + pc(m.psn)); if (m.fam && m.fam !== 1) L.push(t('Familier', 'Familiar') + ' ' + pc(m.fam)); } if (gx.dr) L.push(t('Esquive', 'Dodge') + ' ' + Math.round(gx.dr * 100) + ' %'); if (gx.pay) L.push(t('Or', 'Gold') + ' ' + pc(1 + gx.pay)); return L.length ? row('up', t('Bonus :', 'Bonuses:'), t(`${L.join(', ')} (équipement, attributs, Charge, talents, titre, bénédiction).`, `${L.join(', ')} (gear, attributes, Load, talents, title, blessing).`)) : ''; })()}
      ${(() => { try { return (+S.inv.gsoin || 0) > 0 ? row('heart', t('Potion :', 'Potion:'), t('1 Grande potion de soin sera prise au départ (rendue si elle ne sert pas).', '1 Great healing potion will be taken along (given back if unused).')) : (+S.inv.dsoin || 0) > 0 ? row('heart', t('Potion :', 'Potion:'), t('1 Potion de soin du Donjon sera prise au départ (rendue si elle ne sert pas).', '1 Dungeon healing potion will be taken along (given back if unused).')) : ''; } catch (e) { return ''; } })()}
      ${gx.shield ? row('shield', t('Armure :', 'Armour:'), t(`Bouclier de ${gx.shield * u.unit.def} au premier tour de chaque combat.`, `${gx.shield * u.unit.def} Shield on the first turn of each fight.`)) : g.armor ? row('shield', t('Armure légère :', 'Light armour:'), t('elle donne des Relances au premier tour.', 'it gives Rerolls on the first turn.')) : row('shield', t('Armure :', 'Armour:'), t('aucune armure portée.', 'no armour equipped.'))}
      ${gx.rolls1 ? row('roll', t('Premier tour :', 'First turn:'), gx.rolls1 > 0 ? t(`${gx.rolls1} Relance${gx.rolls1 > 1 ? 's' : ''} de plus à chaque combat.`, `${gx.rolls1} more Reroll${gx.rolls1 > 1 ? 's' : ''} in each fight.`) : t('1 Relance de moins à chaque combat.', '1 less Reroll in each fight.')) : ''}
      ${Math.round(gx.hp * 100) ? row('heart', t('Vie max :', 'Max health:'), t(`${gx.hp > 0 ? '+' : '−'}${Math.abs(Math.round(gx.hp * 100))} % (Endurance, équipement, talents, bénédiction).`, `${gx.hp > 0 ? '+' : '−'}${Math.abs(Math.round(gx.hp * 100))}% (Endurance, gear, talents, blessing).`)) : ''}
      ${gx.mast >= 2 ? row('crown', t('Maîtrise :', 'Mastery:'), t(`ton dé de classe a gagné ${gx.mast >= 4 ? 2 : 1} point.`, `your class die has gained ${gx.mast >= 4 ? 2 : 1} point.`)) : row('crown', t('Maîtrise :', 'Mastery:'), t('au rang Aguerri, puis Maître, ton dé de classe gagne 1 point.', 'at Seasoned rank, then Master, your class die gains 1 point.'))}</ul>
      <small class="ar-dim">${t(`${st.maxHp} PV${st.familiar ? ', avec ton familier' : ', sans familier'}. Le Défi du jour est le même pour tout le monde : même classe, même familier, sans équipement ni bonus.`, `${st.maxHp} HP${st.familiar ? ', with your familiar' : ', no familiar'}. The Daily challenge is the same for everyone: same class, same familiar, no gear or bonuses.`)}</small>`;
  }
  function rulesHtml() {
    const row = (k, txt) => `<li><span class="ar-face k-${k}" style="--fc:${KI[k][1]}">${KI[k][2] ? `<img src="${DIR}${KI[k][2]}.webp" alt="">` : `<i>${i(KI[k][0], 18)}</i>`}${KI[k][3] ? `<em class="ar-fbadge">${i(KI[k][3], 10)}</em>` : ''}</span><span><b>${name(A.KINDS[k].name)}</b> ${txt}</span></li>`;
    return `<ol class="ar-steps"><li><b>1</b> ${t('Tes 5 dés sont lancés. Tu gardes ceux que tu veux et tu relances les autres, jusqu’à 3 fois.', 'Your 5 dice are rolled. Keep the ones you want and reroll the rest, up to 3 times.')}</li>
      <li><b>2</b> ${t('Tu joues tes dés un par un : touche un dé, puis sa cible.', 'Play your dice one at a time: tap a die, then its target.')}</li>
      <li><b>3</b> ${t('Chaque ennemi affiche ce qu’il va faire et qui il vise. Il frappe quand tu finis le tour. Touche son annonce pour le détail.', 'Each enemy shows what it will do and who it targets. It strikes when you end the turn. Tap its banner for details.')}</li></ol>
      <ul class="ar-kinds">${['atk', 'prc', 'dbl', 'all', 'psn', 'def', 'heal', 'blank', 'vpn', 'vmp', 'hsh', 'fpn'].map(k => row(k, name(A.KINDS[k].desc))).join('')}</ul>
      <p class="ar-dim">${t('Après chaque victoire : une Rune ou une face. Chaque choix de Rune contient au moins une Combo. Avant les combats 2, 4, 7 et 9 : trois portes (Combat, Élite ou Feu de camp). Les Runes légendaires arrivent après un Boss, et parfois après une Élite.', 'After each win: a Rune or a face. Every Rune choice holds at least one Combo. Before fights 2, 4, 7 and 9: three doors (Fight, Elite or Campfire). Legendary Runes come after a Boss, and sometimes after an Elite.')}</p>
      <p class="ar-dim">${t('Si ton familier tombe, son dé ne roule plus. Si tu tombes, la run est finie.', 'If your familiar falls, its die stops rolling. If you fall, the run is over.')}</p>`;
  }
  /* Exploits gagnés depuis le dernier écran : annoncés une fois, avec ce qu'ils débloquent */
  function newsHtml() {
    const key = screen + '|' + (run ? run.stage : '');
    if (!news.length) return newsKey === key ? newsKeep : '';
    const out = news.map(id => { const x = A.EXPLOITS.find(e => e.id === id); if (!x) return ''; const got = [x.rune ? t('Rune', 'Rune') + ' ' + name(A.RUNES[x.rune].name) : '', x.style ? t('Style', 'Style') + ' ' + name(A.STYLES[x.style].name) : ''].filter(Boolean).join(' · ');
      return `<div class="ar-news">${pic('feat')}<span><b>${t('Exploit', 'Feat')} : ${name(x.name)}</b><small>${t('Débloqué', 'Unlocked')} : ${got}</small></span></div>`; }).join('');
    news = []; newsKeep = out; newsKey = key; return out;
  }
  /* 12.197.0 : choix dans une image, « toucher puis confirmer » : la zone touchée s'allume, son détail s'affiche dessous, un bouton confirme.
     Le choix revient au premier à chaque nouvel écran. */
  function chosen(n) { const k = screen + '|' + run.stage + '|' + (run.pending ? run.pending.type : ''); if (k !== choiceKey) { choiceKey = k; choice = 0; } return Math.max(0, Math.min(choice, n - 1)); }
  const zone = (on, k, cls, st, label, inner) => `<button class="ar-dz${cls}${on ? ' on' : ''}" data-ar="see" data-k="${k}" style="${st}" aria-pressed="${on}" aria-label="${esc(label)}">${inner || ''}<b>${label}</b></button>`;
  const detail = (col, ico, b, tag, txt, more, leg) => `<div class="ar-rcard ar-det${leg ? ' leg' : ''}" style="--rc:${col}" aria-live="polite"><span class="ar-rune big${ico.startsWith('<svg') ? ' ar-dico' : ''}">${ico}</span><span><b>${b}</b>${tag || ''}<small>${txt}</small>${more || ''}</span></div>`;
  const AX = [64.5, 50, 32.5]; /* centre des socles de l'Autel (21,5 %, 50 %, 77,5 % de l'image), dans chaque tiers */
  const restLine = () => t('Tu as récupéré de la vie.', 'You recovered some health.');
  function runeHtml() {
    const p = run.pending, n = chosen(p.offer.length), id = p.offer[n], r = A.RUNES[id], cb = r.t === 'c' ? [] : A.combosOf(run, id);
    const tag = r.t === 'l' ? `<em class="ar-rtag leg">${i('crown', 12)} ${t('Légendaire', 'Legendary')}</em>` : r.t === 'k' ? `<em class="ar-rtag">${i('star', 12)} ${t('Combo', 'Combo')}</em>` : '';
    return `${top(t('Victoire', 'Victory'))}<div class="ar-sub">${ladder(run.stage)}</div>
      <div class="ar-body">${newsHtml()}<h2>${p.rare ? t('Choisis une Rune rare', 'Pick a rare Rune') : t('Choisis une Rune', 'Pick a Rune')}</h2><p>${t('Touche une Rune pour voir son effet. Il reste actif pour tout le reste de la run.', 'Tap a Rune to see its effect. It stays active for the rest of the run.')} ${restLine()}</p>
      ${/* 12.196.0 : Autel des Runes, chaque Rune posée sur un socle (3 socles ; 2 choix = socles de gauche et de droite) */ ''}<div class="ar-scene">${pic('altar')}${p.offer.map((id, k) => { const x = A.RUNES[id], z = p.offer.length === 3 ? k : p.offer.length === 2 ? k * 2 : 1;
        return zone(k === n, k, ' alt' + (x.t === 'l' ? ' leg' : ''), `--rc:${x.color};left:${z * 33.34}%;--ax:${AX[z]}%;--gx:${AX[z]}%;--gy:36%`, esc(name(x.name)), `<span class="ar-arune">${runePic(id)}</span>`); }).join('')}</div>
      ${detail(r.color, runePic(id), name(r.name), tag, name(r.desc), cb.length ? `<small class="ar-cb">${i('star', 11)} ${t('Combo avec', 'Combos with')} : ${esc(cb.map(name).join(', '))}</small>` : '', r.t === 'l')}</div>
      <div class="ar-btns"><button class="ar-btn" data-ar="skip">${t('Ne rien prendre', 'Take nothing')}</button><button class="ar-btn primary" data-ar="rune" data-k="${n}">${i('check', 16)} ${t('Prendre cette Rune', 'Take this Rune')}</button></div>`;
  }
  function forgeHtml() {
    const p = run.pending, fp = Math.max(0, Math.min(forgePick, p.offer.length - 1)), f = p.offer[fp];
    return `${top(t('Victoire', 'Victory'))}<div class="ar-sub">${ladder(run.stage)}</div>
      <div class="ar-body">${newsHtml()}<h2>${t('Choisis une face', 'Pick a face')}</h2>
      <p>${t('Touche une face, puis celle qu’elle remplace sur tes dés, pour le reste de la run. Une face vide est un bon choix.', 'Tap a face, then the one it replaces on your dice, for the rest of the run. A blank face is a good choice.')} ${restLine()}</p>
      <div class="ar-offer">${p.offer.map((g, k) => `<button class="ar-pick${fp === k ? ' on' : ''}" data-ar="pick" data-k="${k}" aria-pressed="${fp === k}">${faceHtml(g, amt(g), true)}<span>${name(A.KINDS[g.k].name)} ${amt(g)}</span></button>`).join('')}</div>
      <div class="ar-fdet${A.KINDS[f.k].base ? ' sp' : ''}" aria-live="polite"><b>${name(A.KINDS[f.k].name)} ${amt(f)}</b> : ${name(A.KINDS[f.k].desc)}</div>
      <div class="ar-forge">${run.dice.map((d, k) => `<div class="ar-frow o-${d.owner}"><span class="ar-own">${dieArt(d)}</span>${d.faces.map((g, s) => `<button data-ar="put" data-k="${k}" data-s="${s}" aria-label="${t('Dé', 'Die')} ${k + 1}, ${name(A.KINDS[g.k].name)}">${faceHtml(g, amt(g, d))}</button>`).join('')}</div>`).join('')}</div></div>
      <div class="ar-btns"><button class="ar-btn" data-ar="skip">${t('Ne rien prendre', 'Take nothing')}</button></div>`;
  }
  /* 12.194.0 : trois portes avant les combats 2, 4, 7 et 9 */
  function doorHtml() {
    const h = run.allies[0], o = {fight: ['swords', '#ff9f43', t('Combat', 'Fight'), t('Le combat prévu, avec sa récompense habituelle.', 'The planned fight, with its usual reward.'), t('Combattre', 'Fight'), 62],
      elite: ['skull', '#f87171', t('Élite', 'Elite'), t('Une Élite de plus, et des ennemis plus solides (+20 % de vie, +10 % de dégâts). Récompense : une Rune rare, parfois légendaire.', 'One more Elite, and tougher enemies (+20% health, +10% damage). Reward: a rare Rune, sometimes legendary.'), t('Affronter l’Élite', 'Face the Elite'), 53],
      camp: ['flame', '#fbbf24', t('Feu de camp', 'Campfire'), t('Pas de combat : +40 % de vie, ou +1 point à une face de ton choix.', 'No fight: +40% health, or +1 point on a face of your choice.'), t('Aller au feu de camp', 'Go to the campfire'), 43]};
    const off = run.pending.offer, n = chosen(off.length), x = o[off[n]];
    return `${top(t('Choisis ta route', 'Choose your path'))}<div class="ar-sub">${ladder(run.stage)}</div>
      <div class="ar-body">${newsHtml()}<h2>${t(`Avant le combat ${run.stage + 1}`, `Before fight ${run.stage + 1}`)}</h2><p>${t('Touche une porte pour voir où elle mène.', 'Tap a door to see where it leads.')} ${t('Ta vie', 'Your health')} : ${h.hp} / ${h.maxHp}</p>
      ${/* 12.195.0 : image des trois portes (gauche Combat, milieu Élite, droite Feu de camp), chaque tiers se touche */ ''}<div class="ar-scene">${pic('doors')}${['fight', 'elite', 'camp'].map((k, z) => { const m = off.indexOf(k), y = o[k]; return m < 0 ? '' : zone(m === n, m, '', `--rc:${y[1]};left:${z * 33.34}%;--gx:${y[5]}%;--gy:52%`, y[2]); }).join('')}</div>
      ${detail(x[1], i(x[0], 26), x[2], '', x[3])}</div>
      <div class="ar-btns"><button class="ar-btn primary" data-ar="door" data-k="${n}">${x[4]}</button></div>`;
  }
  function campHtml() {
    const h = run.allies[0], hp = Math.min(h.maxHp, Math.max(0, h.hp) + Math.round(h.maxHp * A.CAMP.heal));
    const O = [['rest', 'heart', '#86efac', t('Repos', 'Rest'), h.hp >= h.maxHp ? t('+40 % de vie, pour toi et ton familier. Ta vie est déjà pleine.', '+40% health, for you and your familiar. Your health is already full.') : t(`+40 % de vie, pour toi et ton familier. Ta vie : ${h.hp} → ${hp} / ${h.maxHp}.`, `+40% health, for you and your familiar. Your health: ${h.hp} → ${hp} / ${h.maxHp}.`), t('Se reposer', 'Rest'), 40],
      ['sharpen', 'up', '#fbbf24', t('Affûter', 'Sharpen'), t('+1 point à une face de ton choix, pour le reste de la run.', '+1 point on a face of your choice, for the rest of the run.'), t('Choisir la face', 'Pick the face'), 56]];
    if (campSharp) return `${top(t('Feu de camp', 'Campfire'))}<div class="ar-sub">${ladder(run.stage)}</div>
      <div class="ar-body"><h2>${t('Quelle face affûter ?', 'Which face do you sharpen?')}</h2><p>${t('Touche une face : elle gagne 1 point pour le reste de la run.', 'Tap a face: it gains 1 point for the rest of the run.')}</p>
      <div class="ar-forge">${run.dice.map((d, k) => `<div class="ar-frow o-${d.owner}"><span class="ar-own">${dieArt(d)}</span>${d.faces.map((f, s) => `<button data-ar="sharp" data-k="${k}" data-s="${s}" ${f.k === 'blank' ? 'disabled' : ''} aria-label="${t('Dé', 'Die')} ${k + 1}, ${name(A.KINDS[f.k].name)}">${faceHtml(f, amt(f, d))}</button>`).join('')}</div>`).join('')}</div></div>
      <div class="ar-btns"><button class="ar-btn" data-ar="unsharp">${i('undo', 16)} ${t('Retour', 'Back')}</button></div>`;
    const n = chosen(2), x = O[n];
    return `${top(t('Feu de camp', 'Campfire'))}<div class="ar-sub">${ladder(run.stage)}</div>
      <div class="ar-body"><h2>${t('Repos ou forge ?', 'Rest or forge?')}</h2><p>${t('Touche le lit ou l’enclume.', 'Tap the bed or the anvil.')} ${t('Ta vie', 'Your health')} : ${h.hp} / ${h.maxHp}</p>
      <div class="ar-scene">${pic('camp')}${O.map((y, k) => zone(k === n, k, ' half', `--rc:${y[2]};left:${k * 50}%;--gx:${y[6]}%;--gy:62%`, y[3])).join('')}</div>
      ${detail(x[2], i(x[1], 26), x[3], '', x[4])}</div>
      <div class="ar-btns"><button class="ar-btn primary" data-ar="${x[0]}">${x[5]}</button></div>`;
  }
  const lootLine = L => (L || []).map(x => { try { return `<span>${esc(Gear.name(x.it))}` + (x.wait ? ` (${t('Coffre plein : à prendre en vendant un objet', 'Chest full: take it by selling an item')})` : x.sold ? ` (${t('sac plein : vendu', 'bag full: sold')} ${x.sold})` : '') + `<small>${esc([Gear.rarName(Gear.rarOf(x.it)), ...Gear.fxLines(x.it)].join(' · '))}</small></span>`; } catch (e) { return ''; } }).filter(Boolean);
  function paidHtml() {
    const P = run.paid; if (!P) return run.free ? `<p class="ar-dim">${t('Run d’essai : aucune récompense.', 'Trial run: no rewards.')}</p>` : run.daily ? `<p class="ar-dim">${t('Défi du jour : pas de récompense, ton meilleur essai du jour est montré à ta guilde.', 'Daily challenge: no rewards, your best attempt of the day is shown to your guild.')}</p>` : '';
    const gold = P.gold + (P.inf ? P.inf.gold : 0), loot = lootLine(P.loot).concat(lootLine(P.inf && P.inf.loot));
    return `<div class="ar-paid"><h3>${t('Récompenses', 'Rewards')}</h3><ul><li>${i('star', 14)} <b>+${gold}</b> ${t('Or', 'Gold')}</li><li>${i('up', 14)} <b>+${P.mats}</b> ${t('de chaque matériau', 'of each material')}</li>${P.ess ? `<li>${i('crown', 14)} <b>+1</b> ${t('Essence de boss', 'Boss Essence')}</li>` : ''}${loot.map(x => `<li>${i('sword', 14)} ${x}</li>`).join('')}${P.back ? `<li>${i('heart', 14)} ${t(P.back === 'gsoin' ? 'Grande potion de soin pas bue : rendue à ton Coffre' : 'Potion de soin pas bue : rendue à ton Coffre', P.back === 'gsoin' ? 'Great healing potion not drunk: back in your Chest' : 'Healing potion not drunk: back in your Chest')}</li>` : ''}</ul></div>`;
  }
  function raidEndHtml() {
    const o = run.raidOut || {hit: 0, psn: 0}, dmg = run.raidDmg | 0, reached = run.over === 'raid';
    return `${top(t('Expédition de raid', 'Raid expedition'))}
      <div class="ar-body ar-end"><span class="ar-endico ${reached ? 'win' : ''}">${i(reached ? 'crown' : 'skull', 44)}</span><h2>${reached ? t('Expédition terminée', 'Expedition complete') : t('Tu es tombé avant le boss', 'You fell before the boss')}</h2>
      <p>${reached ? t(`${dmg} dégâts retirés de la vie du boss de ta guilde.`, `${dmg} damage taken off your guild’s boss.`) : t('Aucun dégât au boss cette fois. L’énergie est dépensée.', 'No boss damage this time. The energy is spent.')}</p>
      ${reached ? `<div class="ar-stats"><span><b>${o.hit}</b>${t('par tes coups', 'from your hits')}</span><span><b>${o.psn}</b>${t('par le Poison', 'from Poison')}</span><span><b>${run.runes.length}</b>${t('Runes', 'Runes')}</span></div>` : ''}</div>
      <div class="ar-btns"><button class="ar-btn primary" data-ar="close">${t('Retour au raid', 'Back to the raid')}</button></div>`;
  }
  function endHtml() {
    if (run.raid) return raidEndHtml();
    const win = run.over === 'win', reached = run.stage + (win ? 0 : 1), far = run.endless;
    return `${top(t('Arène', 'Arena'))}
      <div class="ar-body ar-end">${win ? pic(run.daily ? 'feat' : 'tier_' + (run.tier || 0), 'ar-endpic') : `<span class="ar-endico">${i('skull', 44)}</span>`}<h2>${win ? t('Run gagnée', 'Run won') : t('Tu es tombé', 'You fell')}</h2>
      ${run.daily ? `<em class="ar-loop day">${t('Défi du jour', 'Daily')}</em>` : `<em class="ar-loop tier">${name(A.TIERS[run.tier || 0].name)}</em>`}
      <p>${win ? t(`Les ${A.STAGES} combats sont gagnés. Tu peux t’arrêter là, ou continuer en Mode infini : les combats recommencent, de plus en plus durs, jusqu’à ta chute.`, `All ${A.STAGES} fights won. You can stop here, or go on in Endless Mode: the fights start over, harder and harder, until you fall.`) : far ? t(`Mode infini : tu es tombé au combat ${reached}.`, `Endless Mode: you fell at fight ${reached}.`) : t(`Tu es arrivé au combat ${reached} sur ${A.STAGES}.`, `You reached fight ${reached} of ${A.STAGES}.`)}</p>
      <div class="ar-stats"><span><b>${run.stats.kills}</b>${t('ennemis vaincus', 'enemies defeated')}</span><span><b>${run.stats.turns}</b>${t('tours joués', 'turns played')}</span><span><b>${run.runes.length}</b>${t('Runes', 'Runes')}</span></div>
      ${run.runes.length ? `<div class="ar-runes end">${run.runes.map(runeTile).join('')}</div>` : ''}
      ${win && !run.daily && (run.tier || 0) < A.TIERS.length - 1 ? `<p class="ar-next">${i('up', 14)} ${t(`${name(A.TIERS[run.tier + 1].name)} ouvert`, `${name(A.TIERS[run.tier + 1].name)} unlocked`)} : ${name(A.TIERS[run.tier + 1].rule)}</p>` : ''}${paidHtml()}${newsHtml()}</div>
      <div class="ar-btns">${win ? `<button class="ar-btn" data-ar="home">${t('Terminer', 'Finish')}</button><button class="ar-btn primary" data-ar="endless">${t('Mode infini', 'Endless Mode')}</button>` : `<button class="ar-btn" data-ar="close">${t('Quitter', 'Leave')}</button><button class="ar-btn primary" data-ar="home">${t('Rejouer', 'Play again')}</button>`}</div>`;
  }
  function popHtml() {
    if (!pop) return '';
    let body = '';
    if (pop.t === 'help') body = `<h2>${t('Règles', 'Rules')}</h2>${rulesHtml()}`;
    else if (pop.t === 'feats') { const m = meta(); body = `${pic('feat', 'ar-endpic sm')}<h2>${t('Exploits', 'Feats')}</h2><p>${t('Chaque Exploit débloque une Rune ou un Style pour tes prochaines runs.', 'Each Feat unlocks a Rune or a Style for your next runs.')}</p><ul class="ar-feats">${A.EXPLOITS.map(x => { const ok = !!m.done[x.id], got = [x.rune ? name(A.RUNES[x.rune].name) : '', x.style ? t('Style', 'Style') + ' ' + name(A.STYLES[x.style].name) : ''].filter(Boolean).join(' · ');
      return `<li class="${ok ? 'ok' : ''}"><span class="ar-fi">${i(ok ? 'check' : 'lock', 14)}</span><span><b>${name(x.name)}</b><small>${name(x.desc)}</small><em>${got}${ok && x.rune ? ' : ' + name(A.RUNES[x.rune].desc) : ''}</em></span></li>`; }).join('')}</ul>`; }
    else if (pop.t === 'log') { const m = meta(); body = `<h2>${t('Tes dernières runs', 'Your last runs')}</h2>${m.log.length ? `<ul class="ar-feats ar-log">${m.log.map(x => `<li class="${x.w ? 'ok' : ''}"><span class="ar-fi">${i(x.w ? 'crown' : 'skull', 14)}</span><span><b>${name((A.TRAITS[x.c] || A.TRAITS.g).name)} · ${x.d ? t('Défi du jour', 'Daily') : name(A.TIERS[x.t] ? A.TIERS[x.t].name : A.TIERS[0].name)}</b><small>${x.e ? t(`Mode infini : tombé au combat ${x.n}`, `Endless Mode: fell at fight ${x.n}`) : x.w ? t(`Run gagnée, ${A.STAGES} combats`, `Run won, ${A.STAGES} fights`) : t(`Tombé au combat ${x.n} sur ${A.STAGES}`, `Fell at fight ${x.n} of ${A.STAGES}`)}</small><em>${t('Style', 'Style')} ${name((A.STYLES[x.y] || A.STYLES.equilibre).name)}</em></span></li>`).join('')}</ul>` : `<p>${t('Aucune run finie pour l’instant. Elles s’afficheront ici.', 'No finished run yet. They will show up here.')}</p>`}`; }
    else if (pop.t === 'newrun') { const x = stored(), n = x ? x.run.stage + 1 : 1; return `<div class="ar-pop" data-ar="unpop"><div class="ar-popin" role="dialog"><h2>${t('Commencer une nouvelle run ?', 'Start a new run?')}</h2><p>${t(`Ta run en cours s’arrête au combat ${n}. Tu reçois d’abord ses récompenses, puis la nouvelle run coûte 1 Clé.`, `Your current run stops at fight ${n}. You get its rewards first, then the new run costs 1 Key.`)}</p><button class="ar-btn primary" data-ar="startnew">${t('Encaisser et recommencer', 'Collect and start again')}</button><button class="ar-btn" data-ar="unpop">${t('Garder ma run', 'Keep my run')}</button></div></div>`; }
    else if (pop.t === 'trait') { const k = (c && c.cls) || (run && run.cls) || 'g', T0 = A.TRAITS[k] || A.TRAITS.g; body = `<h2 style="color:#f3cf7a">${name(T0.name)}</h2><p>${name(T0.desc)}</p>`; }
    else if (pop.t === 'sage' && c) { const d = c.dice[pop.k]; body = `<h2>${t('Choisis la face', 'Choose the face')}</h2><p>${t('Ce dé montrera cette face ce tour-ci, et il sera gardé.', 'This die will show that face this turn, and it will be kept.')}</p><div class="ar-frow sagef">${d.faces.map((f, s2) => `<button data-ar="setface" data-k="${pop.k}" data-s="${s2}" aria-label="${name(A.KINDS[f.k].name)}">${faceHtml(f, amt(f, d))}</button>`).join('')}</div>`; }
    else if (pop.t === 'rune') { const r = A.RUNES[pop.id]; body = `<span class="ar-rune huge" style="--rc:${r.color}">${runePic(pop.id)}</span><h2 style="color:${r.color}">${name(r.name)}</h2><p>${name(r.desc)}</p>`; }
    else if (pop.t === 'foe' && c) { const f = c.foes[pop.n], it = f.intent || {}, d = foeDef(f.id), times = it.hits > 1 ? t(`, ${it.hits} fois`, `, ${it.hits} times`) : '';
      const hh = A.hitOn(c, 'hero', it.dmg), strike = it.target === 'both' ? (hh !== it.dmg ? t(`il vous frappe tous les deux : ${hh} pour toi (Esquive), ${it.dmg} pour ton familier${times}.`, `it hits you both: ${hh} to you (Dodge), ${it.dmg} to your familiar${times}.`) : t(`il vous frappe tous les deux, toi et ton familier, pour ${it.dmg} chacun${times}.`, `it hits both you and your familiar for ${it.dmg} each${times}.`)) : it.target === 'fam' ? t(`il frappe ton familier pour ${it.dmg}${times}.`, `it hits your familiar for ${it.dmg}${times}.`) : t(`il te frappe pour ${it.dmg}${times}.`, `it hits you for ${it.dmg}${times}.`);
      body = `<h2>${esc(name(d.name))}</h2><p>${f.hp} / ${f.maxHp} ${t('PV', 'HP')}${f.psn > 0 ? ' · ' + t(`empoisonné (${f.psn} par tour)`, `poisoned (${f.psn} per turn)`) : ''}</p>
        <p><b>${t('Ce tour', 'This turn')} :</b> ${it.dmg ? strike : it.wait ? t('il se prépare : son prochain coup sera très fort.', 'it winds up: its next hit will be very strong.') : t('il ne frappe pas.', 'it does not attack.')}${f.guard > 0 ? ' ' + t(`Sa Garde absorbe ${f.guard} de tes dégâts ce tour.`, `Its Guard absorbs ${f.guard} of your damage this turn.`) : ''}</p>
        ${powers(it).map(p => `<p class="ar-pw">${i(p[0], 14)} <b>${p[1]}.</b> ${p[2]}</p>`).join('')}`; }
    return `<div class="ar-pop" data-ar="unpop"><div class="ar-popin" role="dialog">${body}<button class="ar-btn" data-ar="unpop">${t('Fermer', 'Close')}</button></div></div>`;
  }
  function draw() {
    if (!el) return;
    const bg = screen === 'intro' ? '../arena/bg_title' : screen === 'end' && run && run.over === 'win' ? '../arena/bg_win' : screen === 'end' && run && run.over === 'lose' && !run.raid ? '../arena/bg_lose' : BG[screen === 'combat' && c ? c.biome : run && !run.over ? A.biomeAt(run, run.stage) : 'catacombes'] || BG.catacombes;
    if (el.dataset.bg !== bg) { el.dataset.bg = bg; el.style.backgroundImage = `url(${DIR}${bg}.webp)`; }
    mood();
    el.innerHTML = (screen === 'combat' && c ? combatHtml() : screen === 'rune' ? runeHtml() : screen === 'forge' ? forgeHtml() : screen === 'door' ? doorHtml() : screen === 'camp' ? campHtml() : screen === 'end' ? endHtml() : introHtml()) + popHtml();
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function float(q, txt, cls) {
    const n = el && el.querySelector(q); if (!n) return;
    const f = document.createElement('span'); f.className = 'ar-float ' + (cls || ''); f.textContent = txt; n.appendChild(f); setTimeout(() => f.remove(), cls === 'combo' ? 1800 : 900);
    n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit');
  }
  const allyQ = id => `.ar-ally[data-id="${id}"]`, foeQ = n => `.ar-foe[data-n="${n}"]`;
  /* Rejoue les événements d'une action sur l'écran déjà à jour : chiffres qui s'envolent, dans l'ordre */
  async function playback(events, slow) {
    for (const e of events) {
      if (!el) return;
      if (e.t === 'foeHurt') { if (e.loss > 0 || e.blocked > 0) { sfx(e.loss > 0 ? 'clang' : 'shield'); float(foeQ(e.n), e.loss > 0 ? '−' + e.loss : t('Bloqué', 'Blocked'), e.why === 'psn' ? 'psn' : 'dmg'); if (slow) await wait(240); } }
      else if (e.t === 'foeAct') { const n = el.querySelector(foeQ(e.n)); if (n) { n.classList.remove('lunge'); void n.offsetWidth; n.classList.add('lunge'); } await wait(260); }
      else if (e.t === 'allyHurt') { sfx(e.loss > 0 ? 'hurt' : 'shield'); float(allyQ(e.id), e.loss > 0 ? '−' + e.loss : t('Bloqué', 'Blocked'), e.psn ? 'psn' : e.loss > 0 ? 'dmg' : 'safe'); if (e.loss > 0 && e.id === 'hero') { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); try { haptic(20); } catch (x) {} } await wait(300); }
      else if (e.t === 'heal') { sfx('heal'); float(allyQ(e.id), '+' + e.got, 'safe'); }
      else if (e.t === 'shield') { sfx('shield'); float(allyQ(e.id), '+' + (e.total), 'shd'); }
      else if (e.t === 'psn') { sfx('bleed'); float(foeQ(e.n), t('Poison', 'Poison'), 'psn'); }
      else if (e.t === 'allyPsn') { sfx('bleed'); float(allyQ(e.id), t('Empoisonné', 'Poisoned'), 'psn'); await wait(200); }
      else if (e.t === 'foeHeal') { sfx('heal'); float(foeQ(e.n), '+' + e.got, 'safe'); await wait(220); }
      else if (e.t === 'foeBuff') { sfx('ap'); float(foeQ(e.n), t('Plus fort', 'Stronger'), 'dmg'); await wait(220); }
      else if (e.t === 'phenix') { sfx('heal'); float(allyQ('hero'), t('Phénix !', 'Phoenix!'), 'shd'); await wait(400); }
      else if (e.t === 'revive') { sfx('heal'); float(allyQ('fam'), t('Il se relève !', 'Back up!'), 'safe'); await wait(350); }
      else if (e.t === 'ange') { sfx('heal'); float(allyQ('fam'), t('Ange gardien', 'Guardian Angel'), 'shd'); await wait(300); }
      else if (e.t === 'maitre') { float('.ar-dice', t('Maître d’armes', 'Weapon Master'), 'shd'); }
      else if (e.t === 'echo') { float('.ar-dice', t('Écho', 'Echo'), 'shd'); }
      /* 12.194.0 : calcul des gros coups et Runes légendaires */
      else if (e.t === 'calc') { const nm = id => A.RUNES[id] ? name(A.RUNES[id].name) : A.TRAITS[id] ? name(A.TRAITS[id].name) : '', nb = v => String(v).replace('.', t(',', '.'));
        sfx('ap'); float('.ar-foes', `${e.base} ${e.calc.map(q => `${q[0]} ${nb(q[1])} ${nm(q[2])}`).join(' ')} = ${e.total}`, 'combo'); await wait(slow ? 700 : 450); }
      else if (e.t === 'hydre') { sfx('ap'); float('.ar-dice', t('Hydre : rejoue ce dé !', 'Hydra: play this die again!'), 'shd'); }
      else if (e.t === 'lien') { float('.ar-dice', t('Lien d’âme', 'Soul Bond'), 'shd'); }
      else if (e.t === 'tempete') { float('.ar-foes', t('Tempête', 'Tempest'), 'combo'); await wait(250); }
      else if (e.t === 'vide') { float('.ar-foes', t('Vide hurlant', 'Howling Void'), 'combo'); await wait(250); }
      else if (e.t === 'egide') { sfx('shield'); float(allyQ('hero'), t('Égide tranchante', 'Bladed Aegis'), 'shd'); await wait(250); }
      else if (e.t === 'pacte') { float(allyQ('hero'), t('Pacte de sang', 'Blood Pact'), 'dmg'); }
      else if (e.t === 'saved') { float('.ar-dice', t(`${e.n} Relance${e.n > 1 ? 's' : ''} gardée${e.n > 1 ? 's' : ''}`, `${e.n} Reroll${e.n > 1 ? 's' : ''} kept`), 'shd'); }
      else if (e.t === 'stone') { sfx('drop'); float('.ar-dice', t('Pétrifié', 'Petrified'), 'dmg'); }
      else if (e.t === 'foeDie') { sfx('drop'); }
      else if (e.t === 'roll') { sfx('reroll'); e.which.forEach(k => { const n = el.querySelectorAll('.ar-die')[k]; if (n) n.classList.add('rolled'); }); }
    }
  }
  function autoSel() { sel = c && c.phase === 'use' && !c.over ? c.dice.findIndex((d, k) => A.targets(c, k).length > 1) : -1; }
  const pendScreen = p => ({rune: 'rune', face: 'forge', door: 'door', camp: 'camp'})[p.type] || 'forge';
  function nextScreen() { screen = run.over ? 'end' : run.pending ? pendScreen(run.pending) : 'combat'; forgePick = -1; campSharp = false; sel = -1; undo = []; if (screen === 'combat') c = A.startFight(run); else c = null; store(); draw(); }
  async function after(out, slow) {
    if (out.error) return;
    c = out.state; confirmEnd = false; autoSel(); draw();
    busy = true; el.classList.add('busy');
    await playback(out.events, slow);
    busy = false; if (!el) return; el.classList.remove('busy');
    if (c.over) { await wait(450); if (!el) return; const won = c.over === 'win', done = c; run = A.finish(run, c); progress(done); if (run.over) { payRun(); dailyDone(); raidDone(); } else if (run.potion) { const h = run.allies[0]; if (h.hp > 0 && h.hp < h.maxHp / 2) { h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * (run.potion === 2 ? 1 : .35))); const gp = run.potion === 2; run.potion = 0; try { toast(gp ? t('Grande potion de soin bue : toute ta vie est revenue.', 'Great healing potion drunk: your health is full again.') : t('Potion de soin du Donjon bue : +35 % de vie.', 'Dungeon healing potion drunk: +35% health.')); } catch (e) {} } } sfx(won || run.over === 'raid' ? 'gold' : 'drop'); nextScreen(); }
    else store();
  }
  /* Fin d'une expédition de raid : le résultat part une seule fois à guild.js, qui rend les dégâts comptés */
  function raidDone() { if (!run || !run.raid || !run.over || run.raidSent) return; run.raidSent = 1; let dmg = 0; try { if (raidCtx && raidCtx.onDone) dmg = raidCtx.onDone(run.raidOut || {hit: 0, psn: 0, left: []}, run.over === 'raid') | 0; } catch (e) { console.warn('raid', e); } run.raidDmg = dmg; try { localStorage.removeItem(RKEY); } catch (e) {} }
  function begin(daily, free) { const m = meta(); news = [];
    if (!daily && !free) { const st = G(); if (!(st.keys > 0)) return; st.keys--; st.runs = (st.runs || 0) + 1; try { save(); } catch (e) {} }
    run = daily ? A.newRun({stats: A.dailyStats(daily), seed: A.dailySeed(daily), daily}) : A.newRun({stats: stats(), seed: (Date.now() % 1e9) | 0, tier: Math.min(pickTier == null ? m.tier : pickTier, m.tier), style: A.unlockedStyles(m).includes(pickStyle) ? pickStyle : 'equilibre', unlocked: A.unlockedRunes(m), gear: gearOf(), mastery: mastOf()}); if (free) run.free = 1; if (!daily && !free) { try { const pk = (+S.inv.gsoin || 0) > 0 ? 'gsoin' : (+S.inv.dsoin || 0) > 0 ? 'dsoin' : ''; if (pk) { S.inv[pk]--; run.potion = pk === 'gsoin' ? 2 : 1; save(); } } catch (e) {} } sage = false; c = A.startFight(run); sel = -1; undo = []; confirmEnd = false; screen = 'combat'; store(); draw(); }
  /* 12.157.0 : nouvelle run alors qu'une autre est gardée : l'ancienne s'arrête là et paie ce qu'elle a gagné, rien n'est perdu */
  function cashKept() { const x = stored(); if (!x || !(+G().keys > 0)) return; run = x.run; if (!run.over) { run.over = 'lose'; payRun(); const P = run.paid; if (P) try { notice(t(`Run arrêtée : +${P.gold + (P.inf ? P.inf.gold : 0)} Or et ses autres récompenses.`, `Run stopped: +${P.gold + (P.inf ? P.inf.gold : 0)} Gold and its other rewards.`)); } catch (e) {} } try { localStorage.removeItem(KEY); } catch (e) {} run = null; c = null; }
  function resume(y) { const x = y || stored(); if (!x) return begin(); run = x.run; run.runes = (run.runes || []).filter(id => A.RUNES[id]); if (x.c) x.c.runes = (x.c.runes || []).filter(id => A.RUNES[id]); if (run.over) { c = null; screen = 'end'; sel = -1; undo = []; draw(); return; } c = x.c && !x.c.over ? x.c : null; screen = x.screen === 'combat' && c ? 'combat' : run.pending ? pendScreen(run.pending) : 'combat'; if (screen === 'combat' && !c) c = A.startFight(run); sel = -1; undo = []; forgePick = -1; autoSel(); draw(); }
  function use(k, to) { const out = A.act(c, {type: 'use', k, to}); if (out.error) return; undo.push(c); after(out); }
  function onClick(ev) {
    const b = ev.target.closest('[data-ar]'); if (!b || !el) return;
    const a = b.dataset.ar;
    if (a === 'unpop') { if (ev.target.closest('.ar-popin') && !ev.target.closest('button')) return; pop = null; draw(); return; }
    if (a === 'help') { pop = {t: 'help'}; draw(); return; }
    if (a === 'log') { pop = {t: 'log'}; draw(); return; }
    if (a === 'feats') { pop = {t: 'feats'}; draw(); return; }
    if (a === 'tier') { const m = meta(); pickTier = Math.max(0, Math.min(m.tier, (pickTier == null ? m.tier : pickTier) + (+b.dataset.d))); sfx('tick'); draw(); return; }
    if (a === 'style') { pickStyle = b.dataset.k; sfx('tick'); draw(); return; }
    if (a === 'rinfo') { pop = {t: 'rune', id: b.dataset.id}; draw(); return; }
    if (a === 'trait') { pop = {t: 'trait'}; draw(); return; }
    if (a === 'sage') { sage = !sage; sfx('tick'); draw(); return; }
    if (a === 'setface' && c && !busy) { const out = A.act(c, {type: 'set', k: +b.dataset.k, side: +b.dataset.s}); pop = null; sage = false; if (!out.error) { sfx('lock'); after(out); } else draw(); return; }
    if (a === 'finfo') { pop = {t: 'foe', n: +b.dataset.n}; draw(); return; }
    if (a === 'close') { close(); return; }
    if (busy) return;
    if (a === 'start') { sfx('tick'); const x = stored(); if (x && !x.run.over) { pop = {t: 'newrun'}; draw(); } else begin(); }
    else if (a === 'startnew') { sfx('tick'); pop = null; cashKept(); begin(); }
    else if (a === 'rf' && labOn() && typeof RFUI !== 'undefined') { sfx('tick'); close(); setTimeout(() => RFUI.open(), 0); }
    else if (a === 'free' && labOn()) { sfx('tick'); begin(null, true); }
    else if (a === 'home') { try { localStorage.removeItem(SK()); } catch (e) {} run = null; c = null; screen = 'intro'; news = []; draw(); }
    else if (a === 'daily') { sfx('tick'); if (storedDay()) resume(storedDay()); else begin(today()); }
    else if (a === 'resume') { sfx('tick'); resume(); }
    else if (a === 'endless' && run && run.over === 'win') { run = A.goEndless(run); sfx('buy'); nextScreen(); }
    else if (a === 'rune') { run = A.takeRune(run, +b.dataset.k); sfx('buy'); nextScreen(); }
    else if (a === 'pick') { forgePick = +b.dataset.k; sfx('tick'); draw(); }
    else if (a === 'put' && run.pending && run.pending.type === 'face') { run = A.forge(run, Math.max(0, Math.min(forgePick, run.pending.offer.length - 1)), +b.dataset.k, +b.dataset.s); sfx('buy'); nextScreen(); }
    else if (a === 'see') { choice = +b.dataset.k; sfx('tick'); draw(); }
    else if (a === 'skip') { run = run.pending && run.pending.type === 'rune' ? A.takeRune(run, -1) : A.forge(run, -1); nextScreen(); }
    else if (a === 'door') { run = A.door(run, +b.dataset.k); sfx('tick'); nextScreen(); }
    else if (a === 'rest') { run = A.camp(run, 'rest'); sfx('heal'); nextScreen(); }
    else if (a === 'sharpen') { campSharp = true; sfx('tick'); draw(); }
    else if (a === 'unsharp') { campSharp = false; draw(); }
    else if (a === 'sharp') { run = A.camp(run, 'sharpen', +b.dataset.k, +b.dataset.s); sfx('buy'); nextScreen(); }
    else if (!c || c.over) return;
    else if (a === 'roll') after(A.act(c, {type: 'roll'}));
    else if (a === 'done') { sfx('tick'); after(A.act(c, {type: 'done'})); }
    else if (a === 'undo') { if (undo.length) { c = undo.pop(); confirmEnd = false; autoSel(); sfx('tick'); store(); draw(); } }
    else if (a === 'end') { if (playableLeft() && !confirmEnd && c.phase === 'use') { confirmEnd = true; draw(); } else { undo = []; after(A.act(c, {type: 'end'}), true); } }
    else if (a === 'die') { const k = +b.dataset.k;
      if (c.phase === 'roll' && sage) { if (!c.dice[k].out && !c.dice[k].stone) { pop = {t: 'sage', k}; draw(); } }
      else if (c.phase === 'roll') { sfx('tick'); after(A.act(c, {type: 'lock', k})); }
      else { const can = A.targets(c, k); if (!can.length) return; confirmEnd = false;
        if (can[0] === '*' || can.length === 1) use(k, can[0]); else { sel = sel === k ? -1 : k; sfx('tick'); draw(); } } }
    else if (a === 'foe' && sel >= 0) use(sel, 'f' + b.dataset.n);
    else if (a === 'ally' && sel >= 0) use(sel, b.dataset.id);
  }
  function css() {
    if (document.getElementById('ar-css')) return;
    const s = document.createElement('style'); s.id = 'ar-css';
    s.textContent = `
.ar{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;color:#eef0f3;font-family:inherit;background:#0b0c10 url(${DIR}arena_dungeon_bg2.webp) center top / cover no-repeat;padding:calc(max(var(--sat,0px),env(safe-area-inset-top,0px)) + 8px) 10px calc(env(safe-area-inset-bottom,0px) + 10px);gap:7px;overflow:hidden}
.ar:before{content:"";position:absolute;inset:0;background:linear-gradient(#0b0c10d9 0%,#0b0c1059 26%,#0b0c1073 46%,#0b0c10eb 64%,#0b0c10 100%);pointer-events:none}.ar>*{position:relative}
.ar button{font-family:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
.ar.shake{animation:arShake .28s ease}@keyframes arShake{25%{transform:translate(4px,2px)}50%{transform:translate(-4px,-2px)}75%{transform:translate(2px,-1px)}}
.ar-top{display:flex;align-items:center;gap:8px;flex:none}.ar-top b{flex:1;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ar-x{flex:none;width:36px;height:36px;border-radius:10px;border:1px solid #3a3f4a;background:#171a20cc;display:grid;place-items:center}
.ar-tag{flex:none;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:3px 8px;border-radius:99px;background:#facc1522;border:1px solid #facc1566;color:#fde68a}
.ar-sub{flex:none;display:flex;align-items:center;gap:10px;max-width:560px;width:100%;margin:0 auto;min-height:30px}
.ar-lad{display:inline-flex;align-items:center;gap:4px}.ar-lad i{width:10px;height:10px;border-radius:50%;background:#2a2e37;border:1.5px solid #4a4f5a}.ar-lad i.boss{width:13px;height:13px;border-radius:3px;transform:rotate(45deg);margin:0 2px}.ar-lad i.done{background:#86efac;border-color:#86efac}.ar-loop{font-style:normal;margin-left:6px;padding:2px 7px;border-radius:99px;background:#c084fc22;border:1px solid #c084fc88;color:#e9d5ff;font-size:10.5px;font-weight:800;white-space:nowrap}.ar-lad i.now{background:#ffd66b;border-color:#fff;box-shadow:0 0 0 3px #ffd66b44}
.ar-runes{display:flex;flex-wrap:wrap;gap:4px;margin-left:auto;justify-content:flex-end}.ar-runes small{font-size:11px;color:#8d95a3}.ar-runes.end{margin:0 auto;justify-content:center}
.ar-rune{width:28px;height:28px;padding:0;border-radius:8px;border:1.5px solid var(--rc);background:radial-gradient(circle at 30% 25%,color-mix(in srgb,var(--rc) 30%,#15130f),#100e0b);color:var(--rc);display:grid;place-items:center;box-shadow:inset 0 1px 0 #ffffff26,0 2px 4px #000a}.ar-rune.big{flex:none;width:48px;height:48px;border-radius:13px;border-width:2px}
.ar-foes{flex:1 1 0;min-height:0;display:flex;align-items:flex-end;justify-content:center;gap:5px;max-width:560px;width:100%;margin:0 auto}
.ar-fcol{flex:1 1 0;min-width:0;max-width:150px;height:100%;max-height:260px;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;transition:opacity .4s,transform .4s,filter .3s}.ar-fcol.elite{flex-grow:1.3;max-width:185px}.ar-fcol.boss{flex-grow:1.7;max-width:230px;max-height:300px}
.ar-fcol.dead{opacity:.14;filter:grayscale(1);transform:translateY(8px) scale(.82);pointer-events:none}
.ar-foe{position:relative;flex:1 1 0;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;padding:0 0 2px;border:0;background:none}
.ar-pic{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:flex-end;justify-content:center;filter:drop-shadow(0 6px 8px #000c)}.ar-pic img{max-width:118%;max-height:100%;object-fit:contain;object-position:center bottom}.ar-fcol.boss .ar-pic{filter:drop-shadow(0 0 14px #ffb02077) drop-shadow(0 6px 8px #000c)}
.ar-ints{flex:none;display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-end;gap:3px;min-height:24px;padding:0;border:0;background:none;width:100%}
.ar-int{display:inline-flex;align-items:center;gap:3px;padding:3px 7px;border-radius:99px;font-size:12px;font-weight:900;line-height:1;white-space:nowrap;background:#1a0b0be6;border:1.5px solid #ef444488;color:#ffb4a8}
.ar-int.grd{border-color:#7dd3fc88;color:#bfe6fb;background:#0b1620e6}.ar-int.idle,.ar-int.wait{border-color:#6b728088;color:#c9cfd9;background:#14161be6;font-weight:800;font-size:10.5px}.ar-int.wait{border-color:#facc1588;color:#fde68a}
.ar-int.pw{border-color:#c084fc88;color:#e9d5ff;background:#170f22e6;font-size:10px;font-weight:800;padding:3px 6px}
.ar-nm{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:800;line-height:1.1;text-align:center;text-shadow:0 1px 3px #000;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ar-fcol.boss .ar-nm{color:#ffd66b;font-size:12px}
.ar-bar{position:relative;display:block;width:100%;height:16px;border-radius:6px;background:#050506;border:1px solid #6b5b3a;overflow:hidden}.ar-bar u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ef4444,#991b1b);transition:width .25s}
.ar-bar.ally u{background:linear-gradient(#22c55e,#15803d)}.ar-bar b{position:absolute;inset:0;display:grid;place-items:center;font-size:11px;font-weight:900;text-shadow:0 1px 2px #000}
.ar-bar s{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(135deg,#fff 0 3px,#ffffff66 3px 6px);opacity:.75;animation:arGhost 1s ease-in-out infinite;text-decoration:none}@keyframes arGhost{50%{opacity:.25}}
.ar-psn{position:absolute;right:2px;bottom:22px;display:inline-flex;align-items:center;gap:2px;padding:2px 5px;border-radius:99px;background:#0f1a0be6;border:1px solid #8fd05a88;color:#b6ec84;font-size:10.5px;font-weight:900}.ar-psn.pow{right:auto;left:2px;background:#1a0b0be6;border-color:#ef444488;color:#ffb4a8}
.ar-foe.can .ar-pic,.ar-ally.can{animation:arCan 1s ease-in-out infinite}.ar-foe.can:after{content:"";position:absolute;inset:0 -1px 18px;border-radius:14px;border:2px dashed #ffd66b;pointer-events:none}
@keyframes arCan{50%{filter:drop-shadow(0 0 10px #ffd66bcc) brightness(1.15)}}
.ar-allies{flex:none;display:flex;gap:8px;max-width:560px;width:100%;margin:0 auto}
.ar-ally{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:14px;border:1.5px solid #3d372b;background:#14120ee6;text-align:left}.ar-ally.fam{flex-grow:.8}
.ar-ally.can{border-color:#ffd66b;border-style:dashed}.ar-ally.dead{opacity:.45;filter:grayscale(1)}
.ar-apic{flex:none;width:50px;height:64px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}.ar-apic img{height:100%;width:auto;max-width:none;object-fit:contain}.ar-ally.fam .ar-apic{width:44px;height:44px}.ar-ally.fam .ar-apic img{width:100%;height:100%}
.ar-ainfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.ar-arow{display:flex;align-items:center;gap:5px;font-size:12.5px}.ar-arow b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:auto}
.ar-sh{font-style:normal;display:inline-flex;align-items:center;gap:2px;padding:1px 6px;border-radius:99px;background:#0b1620;border:1px solid #7dd3fc88;color:#bfe6fb;font-size:11.5px;font-weight:900}.ar-sh.psn{background:#0f1a0b;border-color:#8fd05a88;color:#b6ec84}
.ar-fore{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;font-weight:900;line-height:1.1}.ar-fore.hurt{color:#ff8a8a}.ar-fore.safe{color:#86efac}.ar-fore.calm{color:#9aa1ab;font-weight:700}.ar-fore.die{color:#fff;background:#dc2626;padding:2px 7px;border-radius:99px;align-self:flex-start;animation:arGhost 1s ease-in-out infinite reverse}.ar-fore.ko{color:#9aa1ab}
.ar-hint{flex:none;text-align:center;font-size:13px;line-height:1.25;font-weight:700;color:#f0d9a0;min-height:32px;display:grid;place-items:center;max-width:560px;width:100%;margin:0 auto}
.ar-dice{position:relative;flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:6px;max-width:560px;width:100%;margin:0 auto;perspective:600px}
.ar-die{position:relative;aspect-ratio:1;padding:0;border-radius:14px;border:2px solid #4a4038;background:linear-gradient(150deg,#3a3630,#15130f);box-shadow:inset 0 2px 0 #ffffff26,inset 0 -5px 6px #000a,0 4px 0 #0a0908,0 7px 10px -3px #000c;display:grid;place-items:center;transition:transform .15s,opacity .2s,border-color .15s}
.ar-die.o-fam{border-color:#a5673a}.ar-die.lock{border-color:#ffd66b;transform:translateY(-6px)}.ar-die.sel{border-color:#ffd66b;box-shadow:0 0 0 3px #ffd66b55,0 7px 10px -3px #000c;transform:translateY(-6px)}
.ar-die.used{opacity:.3}.ar-die.out{opacity:.25}.ar-die.dud{opacity:.5}.ar-die.stone{background:linear-gradient(150deg,#6b7280,#374151);border-color:#9ca3af;opacity:.8}
.ar-die.rolled{animation:arRoll .5s cubic-bezier(.3,1.4,.5,1)}@keyframes arRoll{0%{transform:translateY(-26px) rotateX(360deg) rotateZ(-20deg) scale(.7)}60%{transform:translateY(3px) rotateX(0) rotateZ(6deg) scale(1.06)}}
.ar-own{position:absolute;top:3px;left:4px;color:#c9b99a;display:flex}.ar-die.o-fam .ar-own{color:#f0a060}.ar-lk{position:absolute;top:2px;right:3px;color:#ffd66b;display:flex}.ar-lk.ok{color:#86efac}
.ar-face{position:relative;width:76%;aspect-ratio:1;display:grid;place-items:center;color:var(--fc)}.ar-face img{width:100%;height:100%;object-fit:contain;display:block;border-radius:8px}.ar-face i{display:flex}
.ar-face b{position:absolute;right:-5px;bottom:-5px;min-width:22px;padding:1px 5px;border-radius:99px;background:#0b0c10;border:1.5px solid var(--fc);color:#fff;font-size:13px;font-weight:900;line-height:1.2;text-align:center}
.ar-face.k-blank{opacity:.55}.ar-face.big{width:64px}
.ar-btns{flex:none;display:flex;gap:8px;max-width:560px;width:100%;margin:0 auto}
.ar-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:13px 10px;border-radius:12px;border:1px solid #4a4038;background:linear-gradient(#2a2620,#191612);font-size:15px;font-weight:800}
.ar-btn.primary{flex:1.3;border-color:#b91c1c;background:linear-gradient(#b3202a,#7a1018);box-shadow:inset 0 1px 0 #ffffff33}.ar-btn.warn{border-color:#facc15;background:linear-gradient(#a16207,#713f12)}.ar-btn:disabled{opacity:.4}
.ar.busy .ar-dice,.ar.busy .ar-btns{pointer-events:none;opacity:.6}
.ar-float{position:absolute;left:50%;top:30%;transform:translateX(-50%);font-size:22px;font-weight:900;white-space:nowrap;pointer-events:none;text-shadow:0 2px 4px #000,0 0 2px #000;animation:arFloat .9s ease-out both;z-index:5;color:#ff6b6b}
.ar-float.safe{color:#86efac}.ar-float.shd{color:#7dd3fc}.ar-float.psn{color:#b6ec84}@keyframes arFloat{from{opacity:0;transform:translate(-50%,10px) scale(.7)}25%{opacity:1;transform:translate(-50%,-6px) scale(1.15)}to{opacity:0;transform:translate(-50%,-34px)}}
.ar-float.combo{color:#ffd66b;font-size:16px;top:auto;bottom:42%;width:94%;white-space:normal;text-align:center;line-height:1.25;animation-duration:1.8s;text-shadow:0 2px 6px #000,0 0 3px #000}
.ar-foes{position:relative}
.ar-fbadge{position:absolute;left:0;top:0;width:16px;height:16px;border-radius:50%;background:#100e0be6;border:1px solid var(--fc);color:var(--fc);display:grid;place-items:center;z-index:1}
.ar-face.big .ar-fbadge{width:22px;height:22px}
.ar-rcard.leg{border-color:#fbbf24;box-shadow:0 0 0 1px #fbbf2455,0 0 18px #fbbf2433;background:linear-gradient(135deg,#2a210ee6,#14120ee6)}
.ar-rtag{display:inline-flex;align-items:center;gap:4px;font-style:normal;font-size:11px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:#c4b5fd}.ar-rtag.leg{color:#fbbf24}
.ar-rcard small.ar-cb{color:#ffd66b;display:flex;gap:4px;align-items:flex-start}
.ar-dico svg{width:55%;height:55%}
.ar-lad i.done.el{background:#f87171;border-color:#f87171}.ar-lad i.done.camp{background:#fbbf24;border-color:#fbbf24}
.ar-forge button:disabled{opacity:.35}
.ar-psp{display:block;font-size:11px;line-height:1.25;color:#d6dbe2;max-width:110px;margin-top:2px}
.ar-scene{position:relative;aspect-ratio:3/2;border-radius:14px;overflow:hidden;border:1.5px solid #3d372b;margin:2px 0 12px;box-shadow:0 6px 18px #000a}.ar-scene>img{width:100%;height:100%;object-fit:cover;display:block}
.ar-dz{position:absolute;top:0;bottom:0;width:33.33%;padding:0 0 8px;border:0;background:transparent;display:flex;align-items:flex-end;justify-content:center;cursor:pointer;transition:background .15s}.ar-dz:active,.ar-dz:focus-visible{background:color-mix(in srgb,var(--rc) 22%,transparent);outline:none}
.ar-dz b{font-size:13px;font-weight:800;color:var(--rc);background:#100e0bd9;border:1px solid var(--rc);border-radius:999px;padding:3px 10px;white-space:nowrap}
.ar-dz.half{width:50%}.ar-dz.alt b{max-width:94%;overflow:hidden;text-overflow:ellipsis;font-size:12px;padding:3px 8px}
.ar-arune{position:absolute;left:50%;top:21%;width:45%;aspect-ratio:1;transform:translateX(-50%);border-radius:12px;overflow:hidden;border:2px solid var(--rc);box-shadow:0 0 18px color-mix(in srgb,var(--rc) 55%,transparent),0 4px 10px #000c;animation:arBob 3s ease-in-out infinite}.ar-arune img{width:100%;height:100%;object-fit:cover;display:block}
.ar-dz.alt.leg .ar-arune{border-color:#fbbf24;box-shadow:0 0 22px #fbbf24aa,0 4px 10px #000c}
@keyframes arBob{0%,100%{transform:translate(-50%,0)}50%{transform:translate(-50%,-4px)}}
@media (prefers-reduced-motion:reduce){.ar-arune{animation:none}}
.ar-foe.hit .ar-pic{animation:arHit .3s ease}.ar-ally.hit{animation:arHitA .3s ease}@keyframes arHit{20%{transform:translateX(6px);filter:brightness(2.2)}60%{transform:translateX(-4px)}}@keyframes arHitA{30%{transform:translateX(5px)}60%{transform:translateX(-4px)}}
.ar-foe.lunge .ar-pic{animation:arLunge .3s ease}@keyframes arLunge{45%{transform:translateY(24px) scale(1.1)}}
.ar-body{flex:1;min-height:0;overflow:auto;max-width:560px;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:10px;padding:4px 2px}.ar-body h2{margin:0;font-size:20px}.ar-body p{margin:0;font-size:14px;line-height:1.4;color:#d6dbe2}.ar-dim{color:#9aa1ab!important;font-size:12.5px!important}
.ar-steps,.ar-kinds{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}.ar-steps li{display:flex;gap:9px;align-items:flex-start;font-size:13.5px;line-height:1.35;padding:8px 10px;border-radius:11px;background:#14120ee6;border:1px solid #3d372b}
.ar-steps li>b{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#f3cf7a;color:#1a1206;font-size:12px}
.ar-kinds li{display:flex;gap:9px;align-items:center;font-size:13px;line-height:1.3}.ar-kinds .ar-face{flex:none;width:34px}.ar-kinds b{color:#fff}
.ar-offer{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ar-pick{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 4px;border-radius:14px;border:1.5px solid #3d372b;background:#14120ee6;font-size:12.5px;font-weight:800}.ar-pick.on{border-color:#ffd66b;background:#2a2412}
.ar-forge{display:flex;flex-direction:column;gap:6px}.ar-frow{display:grid;grid-template-columns:18px repeat(6,1fr);gap:5px;align-items:center}.ar-frow .ar-own{position:static}.ar-frow.o-fam .ar-own{color:#f0a060}
.ar-frow button{aspect-ratio:1;padding:0;border-radius:10px;border:1.5px solid #4a4038;background:linear-gradient(150deg,#3a3630,#15130f);display:grid;place-items:center}.ar-frow .ar-face b{font-size:10.5px;min-width:17px;padding:0 3px;right:-4px;bottom:-4px}
.ar-rlist{display:flex;flex-direction:column;gap:9px}.ar-rcard{display:flex;align-items:center;gap:12px;padding:12px;border-radius:15px;border:1.5px solid color-mix(in srgb,var(--rc) 55%,#3d372b);background:#14120ee6;text-align:left}.ar-rcard>span:last-child{display:flex;flex-direction:column;gap:3px;min-width:0}.ar-rcard b{font-size:15px;color:var(--rc)}.ar-rcard small{font-size:13px;line-height:1.35;color:#d6dbe2}
.ar-hub{font:inherit;color:inherit;background:none;border:0;padding:0;width:100%;cursor:pointer;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ar-hub span{display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 4px;border-radius:12px;background:#14120ee6;border:1px solid #3d372b;font-size:11px;color:#b9ae98;text-align:center}.ar-hub b{font-size:21px;color:#fff}
.ar-card{display:flex;flex-direction:column;gap:8px;padding:11px;border-radius:14px;background:#14120ee6;border:1px solid #3d372b}.ar-card h3{margin:0;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#f3cf7a}
.ar-tier{display:flex;align-items:center;gap:8px}.ar-tier>span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;text-align:center}.ar-tier b{font-size:17px}.ar-tier small{font-size:12.5px;line-height:1.3;color:#d6dbe2}.ar-x:disabled{opacity:.3}
.ar-styles{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ar-style{display:flex;flex-direction:column;gap:3px;padding:8px 9px;border-radius:11px;border:1.5px solid #3d372b;background:#0f0d0acc;text-align:left}.ar-style b{display:inline-flex;align-items:center;gap:5px;font-size:13.5px}.ar-style small{font-size:11px;line-height:1.3;color:#b9ae98}
.ar-style.on{border-color:#ffd66b;background:#2a2412}.ar-style.locked{opacity:.55}.ar-row2{display:flex;gap:8px}.ar-row2 .ar-btn{padding:11px 6px;font-size:13.5px}
.ar-biome{font-style:normal;font-size:10.5px;font-weight:700;color:#b9ae98;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.ar-sub{gap:6px}.ar-loop.tier{background:#facc1522;border-color:#facc1588;color:#fde68a}.ar-loop.day{background:#7dd3fc22;border-color:#7dd3fc88;color:#bfe6fb}
.ar-news{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:13px;border:1.5px solid #ffd66b;background:linear-gradient(#3a2f10,#1f190a);color:#ffd66b;text-align:left;animation:arNews .5s ease both}.ar-news span{display:flex;flex-direction:column;gap:2px;min-width:0}.ar-news b{font-size:14px;color:#fff}.ar-news small{font-size:12.5px;color:#fde68a}@keyframes arNews{from{opacity:0;transform:scale(.92)}}
.ar-next{display:flex;align-items:flex-start;gap:6px;text-align:left;padding:9px 11px;border-radius:12px;background:#facc1514;border:1px solid #facc1555;color:#fde68a!important;font-size:13px!important}.ar-next svg{flex:none;margin-top:2px}
.ar-feats{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}.ar-feats li{display:flex;gap:9px;align-items:flex-start;padding:8px 10px;border-radius:11px;background:#0f0d0acc;border:1px solid #3d372b;opacity:.75}.ar-feats li.ok{opacity:1;border-color:#86efac66}
.ar-fi{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#2a2e37;color:#8d95a3}.ar-feats li.ok .ar-fi{background:#14532d;color:#86efac}.ar-feats li>span:last-child{display:flex;flex-direction:column;gap:2px;min-width:0}.ar-feats b{font-size:13.5px}.ar-feats small{font-size:12px;line-height:1.3;color:#d6dbe2}.ar-feats em{font-style:normal;font-size:11.5px;line-height:1.3;color:#f3cf7a}
.ar-hero{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}.ar-hero li{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.35;color:#d6dbe2}.ar-hero svg{flex:none;margin-top:2px;color:#f3cf7a}.ar-hero b{color:#fff}
.ar-sage{flex:none;max-width:560px;width:100%;margin:0 auto;padding:9px 8px;font-size:13.5px;border-color:#c084fc88;color:#e9d5ff}.ar-sage.on{background:#2a1a3a}.ar-frow.sagef{grid-template-columns:repeat(6,1fr)}.ar-rune.trait{border-style:dashed}.ar-rune.trait img{object-fit:contain;padding:2px}
.ar-paid li>span{min-width:0}.ar-paid li small{display:block;color:#b9b1a0;font-size:12px;line-height:1.35}
/* 12.191.0 : centré seulement s'il y a la place (marges auto) ; avec justify-content:center, le haut d'un long bilan sortait de l'écran sans qu'on puisse y remonter. Bords fondus : la lueur du blason n'est plus coupée net */
.ar-end{justify-content:flex-start;padding-top:26px;padding-bottom:16px;-webkit-mask-image:linear-gradient(transparent,#000 24px,#000 calc(100% - 14px),transparent);mask-image:linear-gradient(transparent,#000 24px,#000 calc(100% - 14px),transparent)}.ar-end>*{flex:none}.ar-end>:first-child{margin-top:auto!important}.ar-end>:last-child{margin-bottom:auto!important}.ar-end{text-align:center;align-items:center}.ar-endico{color:#9aa1ab}.ar-endico.win{color:#ffd66b;filter:drop-shadow(0 0 14px #ffd66b88)}
.ar-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%}.ar-stats span{display:flex;flex-direction:column;gap:2px;padding:10px 4px;border-radius:12px;background:#14120ee6;border:1px solid #3d372b;font-size:11.5px;color:#b9ae98}.ar-stats b{font-size:22px;color:#fff}
.ar-pop{position:absolute;inset:0;z-index:9;background:#000b;display:grid;place-items:center;padding:14px}.ar-popin{width:100%;max-width:420px;max-height:88%;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;border:1px solid #5a4d33;background:#16130e}.ar-popin h2{margin:0;font-size:18px}.ar-popin p{margin:0;font-size:14px;line-height:1.4;color:#d6dbe2}.ar-pw{display:flex;gap:6px;align-items:flex-start;color:#e9d5ff!important}.ar-pw svg{flex:none;margin-top:3px}
.ar-hint.coach span{display:flex;gap:7px;align-items:flex-start;text-align:left;padding:8px 11px;border-radius:12px;border:1.5px solid #ffd66b;background:#2b2209f2;color:#fff;font-size:13px;line-height:1.3}.ar-hint.coach svg{flex:none;color:#ffd66b;margin-top:1px}
.ar-dice.pz .ar-die:not(.lock):not(.used):not(:disabled),.ar-btns.pz-roll [data-ar="roll"],.ar-btns.pz-done [data-ar="done"],.ar-btns.pz-end [data-ar="end"]{animation:arPz 1.1s ease-in-out infinite}@keyframes arPz{50%{box-shadow:0 0 0 3px #ffd66b,0 0 16px #ffd66b99}}
.ar-rune img{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}.ar-rune{overflow:hidden;width:32px;height:32px}.ar-rune.big{width:60px;height:60px}.ar-rune.huge{width:112px;height:112px;border-radius:18px;border-width:2px;margin:0 auto}
.ar-own .ar-dart{width:20px;height:20px;display:block;filter:drop-shadow(0 1px 2px #000)}.ar-frow .ar-own .ar-dart{width:26px;height:26px}.ar-frow{grid-template-columns:28px repeat(6,1fr)}.ar-own{top:1px;left:1px}
.ar-tpic{flex:none;width:54px;height:54px;object-fit:contain;filter:drop-shadow(0 3px 6px #000)}.ar-style{flex-direction:row;align-items:center;gap:8px}.ar-style>img{flex:none;width:38px;height:38px}.ar-style>span{display:flex;flex-direction:column;gap:3px;min-width:0}.ar-style.locked>img{filter:grayscale(1) brightness(.6)}
.ar-news>img{flex:none;width:34px;height:34px;object-fit:contain}.ar-endpic{width:120px;height:120px;object-fit:contain;filter:drop-shadow(0 0 18px #ffd66b88)}.ar-endpic.sm{width:64px;height:64px;margin:0 auto;display:block}
.ar-title{flex:none;height:132px;border-radius:16px;border:1px solid #3d372b;background:linear-gradient(#0000 35%,#0b0c10e6),url(${AD}bg_title.webp) center 30% / cover;display:flex;flex-direction:column;justify-content:flex-end;padding:10px 14px;text-shadow:0 2px 6px #000}.ar-title b{font-size:24px;letter-spacing:.5px;color:#ffe9b0}.ar-title small{font-size:12.5px;color:#e8dcc0}
.ar-sub{flex-wrap:wrap;row-gap:5px}.ar-sub>.ar-runes{flex:1 0 100%;margin:0;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;gap:5px}.ar-sub>.ar-runes .ar-rune{flex:none;width:30px;height:30px}
.ar-paid{width:100%;max-width:420px;padding:10px 12px;border-radius:13px;border:1px solid #3d372b;background:#14120ee6;text-align:left}.ar-paid h3{margin:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#f3cf7a}.ar-paid ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px;font-size:13.5px}.ar-paid li{display:flex;gap:7px;align-items:center}.ar-paid svg{flex:none;color:#f3cf7a}.ar-bar.foe.raid u{background:linear-gradient(#7c3aed,#4c1d95)}.ar-btn:disabled{opacity:.45}
/* 12.197.0 : écrans de choix « toucher puis confirmer ». L'image garde sa forme (flex:none : plus écrasée quand l'écran est long), la zone touchée s'allume, les autres s'assombrissent */
.ar-scene,.ar-det,.ar-offer,.ar-fdet,.ar-forge,.ar-rlist,.ar-news{flex:none}
.ar-scene{width:clamp(240px,calc((100dvh - 340px) * 1.5),100%);align-self:center;margin:2px 0 0}
.ar-dz{transition:background .2s}.ar-dz:not(.on){background:#0000004d}.ar-dz.on{background:radial-gradient(ellipse 75% 48% at var(--gx,50%) var(--gy,55%),color-mix(in srgb,var(--rc) 30%,transparent),transparent 72%)}
.ar-dz:active,.ar-dz:focus-visible{background:radial-gradient(ellipse 75% 48% at var(--gx,50%) var(--gy,55%),color-mix(in srgb,var(--rc) 38%,transparent),transparent 72%)}
.ar-dz b,.ar-dz.alt b{display:inline-flex;align-items:center;justify-content:center;gap:3px;max-width:92%;padding:4px 9px;border-radius:11px;font-family:inherit;font-size:12.5px;font-weight:800;letter-spacing:0;text-transform:none;line-height:1.15;white-space:normal;text-align:center;overflow:hidden}
.ar-dz:not(.on) b{opacity:.85}.ar-dz.on b{background:var(--rc);color:#17120a;box-shadow:0 0 0 2px #100e0b,0 0 14px color-mix(in srgb,var(--rc) 75%,transparent)}
.ar-arune{left:var(--ax,50%);top:auto;bottom:53%;width:46%;transition:transform .2s,filter .2s}.ar-dz.alt:not(.on) .ar-arune{filter:brightness(.6) saturate(.8)}
.ar-dz.alt.on .ar-arune{animation:none;transform:translateX(-50%) scale(1.12);box-shadow:0 0 26px color-mix(in srgb,var(--rc) 80%,transparent),0 4px 10px #000c}
.ar-dz.alt.leg.on .ar-arune{box-shadow:0 0 30px #fbbf24cc,0 4px 10px #000c}
.ar-det{padding:10px 12px;gap:11px;cursor:default}.ar-det .ar-rune.big{width:52px;height:52px}
.ar-btns .ar-btn.primary{flex:1.6}
.ar-offer{width:100%;max-width:430px;margin:0 auto}.ar-pick{gap:6px;padding:10px 4px;line-height:1.2;text-align:center}
.ar-fdet{width:100%;max-width:430px;margin:0 auto;box-sizing:border-box;padding:8px 11px;border-radius:12px;border:1px solid #3d372b;background:#14120ee6;font-size:13px;line-height:1.35;color:#d6dbe2}.ar-fdet b{color:#ffd66b}.ar-fdet.sp{border-color:#c084fc88}
.ar-frow{grid-template-columns:28px repeat(6,minmax(0,52px));justify-content:center}
.ar-loop.elite{background:#ef444422;border-color:#ef444488;color:#fecaca}
/* 12.197.0 : nom d'ennemi sur 2 lignes au lieu d'être coupé ; Poison et « plus fort » en haut de l'image, plus sur le nom */
.ar-nm{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow:hidden;line-height:1.1;hyphens:auto;flex:none}.ar-nm svg{vertical-align:-1px;margin-right:2px}
.ar-psn{top:2px;bottom:auto}
/* 12.197.0 : avec 3 ou 4 ennemis, les colonnes étroites gardaient toute leur hauteur : l'annonce flottait loin au-dessus de l'image. Hauteur selon la largeur (cqw) */
.ar-foes{container-type:size}.ar-foes.n4 .ar-fcol{max-height:min(260px,calc(29cqw + 74px))}.ar-foes.n3 .ar-fcol{max-height:min(260px,calc(38cqw + 74px))}
/* l'image et son détail au milieu de la place libre (marges automatiques : rien n'est coupé si l'écran est trop court) */
.ar-body>.ar-scene,.ar-body>.ar-offer{margin-top:auto}.ar-body>.ar-det:last-child,.ar-body>.ar-forge:last-child{margin-bottom:auto}
@media (max-height:680px){.ar{gap:4px}.ar-sub>.ar-runes .ar-rune{width:25px;height:25px}.ar-fcol,.ar-fcol.boss{max-height:150px}.ar-apic{height:44px}.ar-btn{padding:10px 8px}.ar-hint{min-height:26px;font-size:12px}.ar-sub{min-height:24px}}
@media (prefers-reduced-motion:reduce){.ar,.ar *{animation-duration:.01s!important;transition-duration:.01s!important}}`;
    document.head.appendChild(s);
  }
  function mount() {
    css(); el = document.createElement('div'); el.className = 'ar'; el.id = 'arena'; el.addEventListener('click', onClick);
    try { document.documentElement.classList.add('dnj-on'); } catch (e) {}
    /* Fermée par l'appli (bouton Retour, closeAll) ou par close() : la run reste gardée, l'écran derrière se redessine */
    el._onclose = () => { try { store(); } catch (e) {} el = null; run = null; c = null; raidCtx = null; screen = 'intro'; busy = false; try { document.documentElement.classList.remove('dnj-on'); } catch (e) {} try { RogueMusic.stop(); } catch (e) {} try { render(); } catch (e) {} };
    document.body.appendChild(el); try { modals.push(el); } catch (e) {}
    busy = false; news = []; sel = -1; undo = []; confirmEnd = false; pop = null;
  }
  function open() {
    if (el) return; mount(); screen = 'intro'; run = null; c = null; raidCtx = null;
    /* Première visite : les règles s'ouvrent toutes seules */
    pop = meta().runs === 0 && !stored() ? {t: 'help'} : null; draw();
  }
  function close() { if (!el) return; try { if (modals[modals.length - 1] === el) { closeModal(); return; } const k = modals.indexOf(el); if (k >= 0) modals.splice(k, 1); } catch (e) {} const f = el._onclose; el.remove(); f(); }
  /* Expédition de raid (guild.js) : o = {wk, n, seed, boss, name, art, relays, broken, weak, deck, onDone}. Reprend l'expédition gardée si c'est la même (wk, n). */
  function raidOpen(o) {
    if (el) close();
    const x = storedRaid(), same = x && x.run.raidId === o.wk + '|' + o.n; mount(); raidCtx = {name: o.name || '', art: o.art || '', onDone: o.onDone || null};
    if (same) { run = x.run; c = x.c && !x.c.over ? x.c : null; }
    else { run = A.newRun({stats: stats(), seed: o.seed | 0, unlocked: A.unlockedRunes(meta()), gear: gearOf(true), mastery: mastOf(), raid: {boss: o.boss, relays: o.relays, broken: o.broken, weak: o.weak}, deck: o.deck}); run.raidId = o.wk + '|' + o.n; c = null; }
    screen = !c && run.pending ? pendScreen(run.pending) : 'combat'; if (screen === 'combat' && !c) c = A.startFight(run);
    forgePick = -1; autoSel(); store(); draw(); return true;
  }
  const raidOn = () => !!(el && run && run.raid && !run.over), raidKept = () => { const x = storedRaid(); return x ? x.run.raidId : ''; };
  return {open, close, raidOpen, raidOn, raidKept, raidDrop: () => { try { localStorage.removeItem(RKEY); } catch (e) {} }, isOpen: () => !!el, _state: () => ({run, c, screen, sel, meta: meta()}), _begin: begin, _set: (r, cc) => { run = r; if (r.over) { c = null; screen = 'end'; draw(); return; } screen = r.pending && !cc ? pendScreen(r.pending) : 'combat'; c = screen === 'combat' ? cc || A.startFight(r) : null; forgePick = -1; campSharp = false; sel = -1; undo = []; draw(); }};
})();
