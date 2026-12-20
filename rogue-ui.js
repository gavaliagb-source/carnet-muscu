/* Donjon : depuis 12.253.0 c'est le Puits des Runes (rf-*.js) ; l'écran de l'Arène aux dés (arena-ui.js) est retiré en 12.254.0, arena-engine.js reste comme données (noms et images des ennemis, textes de l'équipement).
   Avant (12.102.0) : le Donjon se jouait dans l'Arène.
   Ce fichier garde seulement le lien avec l'appli : Clés (S.rogue), fiche du héros lue par l'Arène et le raid, carte « Donjon » de l'écran Aventure, bouton du Village.
   L'ancien combat (sac de dés, carte, boutique, Compétence) et ses fichiers rogue-engine, rogue-dice, rogue-runes, rogue-map et rogue-log sont retirés. */
const RogueUI = (() => {
  /* Bêta : le Donjon est ouvert à tous les niveaux. Après la bêta, repasser BETA_OPEN à false pour le rouvrir au niveau 5. */
  const BETA_OPEN = true;
  const KEY_MAX = 5, START_KEYS = 3, UNLOCK_LV = BETA_OPEN ? 1 : 5;
  const t = (fr, en) => T(fr, en);
  /* État gardé : Clés, séances déjà comptées, nombre de runs, Défi du jour. Une run de l'ancien Donjon restée en cours est refermée et sa Clé rendue ; les restes de l'ancien jeu sont retirés de la sauvegarde. */
  function tidy(G) {
    if (G.v101) return G;
    if (G.run && !G.run.raid && !G.run.test) G.keys = Math.min(KEY_MAX, (+G.keys || 0) + 1);
    ['run', 'combat', 'raidStash', 'last', 'unlocked', 'tiers', 'tierSel', 'tsr', 'seals', 'testKeys', 'seedInput', 'v11reset', 'abyss', 'bestLaunch'].forEach(k => { delete G[k]; });
    if (G.daily && G.daily.on) G.daily = null;
    G.keys = Math.max(0, Math.min(KEY_MAX, +G.keys || 0)); G.seen = Array.isArray(G.seen) ? G.seen : []; G.runs = +G.runs || 0; G.v101 = 1;
    return G;
  }
  const st = () => tidy(S.rogue = S.rogue && typeof S.rogue === 'object' ? S.rogue : {keys: START_KEYS, seen: [], runs: 0, v101: 1});

  /* ---------- Fiche du héros : niveau, Endurance, arme (bonus et attribut), classe, familier actif ---------- */
  function sheet() {
    const A = attrSt(), eq = eqCur(), lvl = hunter().lvl;
    const ev = {f: attrEv(attrV('f')), e: attrEv(attrV('e')), d: attrEv(attrV('d')), s: attrEv(attrV('s'))};
    const power = typeof RuneliftV2 !== 'undefined' ? RuneliftV2.powerOf(eq && eq.item ? eq.item.t : '', ev) : Math.max(ev.f, ev.e, ev.d, ev.s);
    let familiar = null, famPow = 1;
    try { if (compOn() && compSt().act) { const k = RuneliftV2.famCombat(S); if (k) { familiar = k.kind; famPow = k.pow; } else { const el = COMP_EL[compSt().act]; familiar = el === 'gla' || el === 'lum' ? 'heal' : el === 'ter' ? 'break' : 'damage'; } } } catch (e) {}
    return ArenaEngine.playerStats({level: lvl, endurance: Math.round(ev.e), weaponBonus: eq ? eq.bon || 0 : 0, power, classKey: A.cls || 'g', familiar, famPow});
  }

  /* ---------- Clés : 1 par séance de 3 séries ou plus, 1 par activité récompensée ---------- */
  function onWorkout(session, quiet) {
    const G = st();
    if (!session || G.seen.includes(session.id) || hsSets([session]) < 3) return;
    G.seen = [...G.seen, session.id].slice(-30);
    if (G.keys >= KEY_MAX) return;
    G.keys++;
    if (!quiet) setTimeout(() => (typeof notice === 'function' ? notice : toast)(t(`Clé de Donjon gagnée (${G.keys}/${KEY_MAX})`, `Dungeon Key earned (${G.keys}/${KEY_MAX})`)), 5200);
  }
  function onActivity(id) {
    const G = st();
    if (!id || G.seen.includes(id)) return false;
    G.seen = [...G.seen, id].slice(-30);
    if (G.keys >= KEY_MAX) return false;
    G.keys++;
    return true;
  }

  /* 12.253.0 : le Donjon est le Puits des Runes. Run gardée par le Puits sur cet appareil : sa Profondeur, 0 s'il n'y en a pas */
  const kept = () => { try { const x = JSON.parse(localStorage.getItem('runelift-rf') || 'null'); return x && !x.over && x.ante ? x.ante | 0 : 0; } catch (e) { return 0; } };
  const status = () => { try { const G = st(), lvl = hunter().lvl; return {lock: lvl < UNLOCK_LV ? UNLOCK_LV : 0, run: kept(), keys: +G.keys || 0}; } catch (e) { return {lock: 0, run: 0, keys: 0}; } };
  /* Défi du jour : ce que la guilde voit, seulement une tentative terminée aujourd'hui */
  const dailyPub = () => { try { const d = st().daily, day = dkey(new Date()); return d && d.d === day ? {d: d.d, f: Math.max(0, Math.min(200, d.f | 0)), h: Math.max(0, Math.round(+d.h || 0)), w: d.w ? 1 : 0} : null; } catch (e) { return null; } };
  /* Carte « Donjon » de l'écran Aventure */
  function summary() {
    try {
      if (!GAME()) return '';
      const d = status();
      const line = d.lock ? t(`Se débloque au niveau ${d.lock}`, `Unlocks at level ${d.lock}`) : d.run ? t(`Run en cours · Profondeur ${d.run}`, `Run in progress · Depth ${d.run}`) : t(`${d.keys} Clé${d.keys > 1 ? 's' : ''} · le Puits des Runes : 8 Profondeurs, des cartes et des Runes à combiner`, `${d.keys} Key${d.keys === 1 ? '' : 's'} · the Rune Well: 8 Depths, cards and Runes to combine`);
      return `<div class="card sysw gwin gsum2 grogue" data-act="rogue" role="button"><div class="ghd"><span class="sysh gsh">[ ${t('DONJON', 'DUNGEON')} ]</span><small></small><span class="chev">${CHEV}</span></div>
        <div class="row" style="gap:12px;align-items:center">${sTile('gem', '#c084fc', 22)}<small class="muted" style="flex:1">${line}</small></div></div>`;
    } catch (e) { return ''; }
  }
  function open() { try { if (status().lock) { toast(t(`Le Donjon s’ouvre au niveau ${UNLOCK_LV}.`, `The Dungeon unlocks at level ${UNLOCK_LV}.`)); return; } st(); RFUI.open(); } catch (e) { console.warn('donjon', e); } }
  const close = () => { try { RFUI.close(); } catch (e) {} };
  /* Runes du Puits (12.254.0) : nom et texte, pour le deck du raid */
  let R0 = null;
  const runeInfo = id => { try { const r = RF.RUNES[id]; if (!r) return ''; R0 = R0 || RF.newRun({seed: 1}); const d = r.d(R0); return t(d[0], d[1]); } catch (e) { return ''; } };
  const runeName = id => { try { const r = RF.RUNES[id]; return r ? t(r.n[0], r.n[1]) : id; } catch (e) { return id; } };
  return {status, summary, open, close, onWorkout, onActivity, dailyPub, runeInfo, runeName, raidOn: () => { try { return RFUI.raidOn(); } catch (e) { return false; } }, KEY_MAX, _state: st, _sheet: () => sheet()};
})();
function rogueKey(session, quiet) { try { RogueUI.onWorkout(session, quiet); } catch (e) {} }
function rogueSum() { return RogueUI.summary(); }
