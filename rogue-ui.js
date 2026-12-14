/* Donjon roguelite (V1), étape 2 : écrans de carte et de combat.
   Ce fichier ne fait que de l'affichage : toutes les règles sont dans rogue-runes.js, rogue-map.js et rogue-engine.js.
   Il ne lit de l'appli que la fiche du joueur (niveau, attributs, arme, familier, séances du jour) et n'écrit que dans S.rogue.
   L'Or du Donjon est un Or de run séparé : seul un petit montant plafonné est versé en Or réel à la fin d'une run. */
const RogueUI = (() => {
  const R = RogueRunes, M = RogueMap, E = RogueEngine;
  /* Bêta : le Donjon est ouvert à tous les niveaux. Après la bêta, repasser BETA_OPEN à false pour le rouvrir au niveau 5. */
  const BETA_OPEN = true;
  const KEY_MAX = 5, START_KEYS = 3, UNLOCK_LV = BETA_OPEN ? 1 : 5;
  const PAY = {win: 5, winCap: 30, boss: 50, infinite: 10, cap: 150, tier: .05};
  /* Images déjà livrées dans assets/dungeon/ (sans l'extension .webp). Tant qu'une image manque, un dessin de remplacement est affiché, sans requête réseau. */
  const ART = new Set(['arena_dungeon_bg2', 'boss_medusa_c', 'boss_givre_blizzard_c', 'boss_forge_titan_c', 'boss_neant_archonte_c', 'enemy_givre_revenant_c', 'enemy_givre_sentinelle_c', 'enemy_forge_golem_c', 'enemy_forge_forgeron_c', 'enemy_neant_acolyte_c', 'enemy_neant_gardien_c', 'biome_givre_arena2', 'biome_givre_map2', 'biome_forge_arena2', 'biome_forge_map2', 'biome_neant_arena2', 'biome_neant_map2', 'biome_catacombes_map', 'rune_alambic', 'rune_armure', 'rune_avarice', 'rune_banquier', 'rune_berserk', 'rune_cascade', 'rune_catalyseur', 'rune_client', 'rune_collection', 'rune_couronne', 'rune_destin', 'rune_elan', 'rune_erudit', 'rune_execution', 'rune_forgeron', 'rune_frenesie', 'rune_horloge', 'rune_marteau', 'rune_oeil', 'rune_pacte', 'rune_phenix', 'rune_riposte', 'rune_sablier_noir', 'rune_scalpel', 'campfire_bg', 'shop_bg', 'potion_soin', 'potion_energie', 'potion_rage', 'potion_bouclier', 'potion_miroir', 'potion_entrave', 'face_vide', 'face_echo', 'face_croissance', 'face_berserk', 'shop_trempe', 'relic_calice', 'relic_sceau', 'relic_maudite', 'relic_coeurtitan', 'relic_ages', 'relic_roi', 'relic_sablier', 'relic_coeur', 'relic_jeton', 'relic_pierre', 'relic_bandage', 'relic_bourse', 'relic_egide', 'relic_croc', 'boss_colosse_c', 'boss_devoreur_c', 'boss_givrefer_c', 'elite_alchimiste_c', 'elite_chevalier_c', 'elite_hydre_c', 'mob_araignee_c', 'mob_golem_c', 'mob_loup_c', 'mob_sentinelle_c', 'mob_spectre_c', 'rune_bastion', 'rune_belier', 'rune_citadelle', 'rune_contre', 'rune_critique', 'rune_dette', 'rune_echo', 'rune_epines', 'rune_familier', 'rune_faucheuse', 'rune_hemorragie', 'rune_lame', 'rune_lingot', 'rune_metronome', 'rune_midas', 'rune_miroir', 'rune_plaie', 'rune_rempart', 'rune_sanguinaire', 'rune_surcharge', 'rune_tempete', 'rune_tempo', 'rune_titan', 'rune_vampire', 'rune_repeteur', 'rune_ampli', 'rune_souvenir', 'rune_resonance', 'rune_torrent', 'rune_acharnement', 'rune_cambrioleur', 'rune_deferlante', 'rune_ardent', 'face_epee', 'face_bouclier', 'face_surcharge', 'face_or', 'face_poison', 'face_epee2', 'face_epineux', 'face_surcharge2', 'face_lingot', 'face_joker', 'face_poison2', 'shop_booster', 'shop_combo', 'shop_scroll', 'shop_prisme',
    /* v12.9.2 : illustrations des Arcanes, du Sceau de face et des Chartes de Marché */
    'arcane_forge', 'arcane_mue', 'arcane_etoile', 'arcane_fortune', 'arcane_cachet', 'arcane_reflet', 'enemy_givre_stalker_c', 'boss_givre_reine_c', 'enemy_forge_pyromancien_c', 'boss_forge_ignis_c', 'enemy_neant_eclat_c', 'boss_neant_leviathan_c', 'sceau_face', 'charte_etal', 'charte_rabais', 'charte_flair', 'charte_relance',
    /* v12.9 : les 5 Runes Légendaires */
    'rune_souverain', 'rune_ames', 'rune_sablier_eternel', 'rune_architecte', 'rune_briseur',
    /* v12.6 : une illustration plein écran par Événement */
    'event_altar', 'event_mirror', 'event_smith', 'event_ambush', 'event_fontaine', 'event_stele', 'event_ombres', 'event_coffre', 'event_tome', 'event_colporteur', 'event_braises',
    /* v12.15.5 : illustrations des Runes des Vagues 1 et 2, et des Faces Miroir et Sanglante */
    'face_miroir', 'face_sanglante', 'rune_acrobate', 'rune_aimant', 'rune_alchimie', 'rune_arcenciel', 'rune_boussole', 'rune_bucher', 'rune_cadence', 'rune_cavendish', 'rune_chatnoir', 'rune_contagion', 'rune_credit', 'rune_crepuscule', 'rune_dague', 'rune_debordement', 'rune_embuscade', 'rune_etincelle', 'rune_extremes', 'rune_folie', 'rune_grimoire', 'rune_martyr', 'rune_mendiant', 'rune_michel', 'rune_oeuf', 'rune_petillant', 'rune_pivot', 'rune_rempart_vivant', 'rune_repetition', 'rune_reserve', 'rune_sangfroid', 'rune_sculpteur', 'rune_taureau', 'rune_tri', 'rune_venin', 'rune_vide']);
  const ART_DIR = 'assets/dungeon/';
  const t = (fr, en) => T(fr, en);
  /* Une run ou un combat sauvegardé par une version plus ancienne n'a pas encore de sacoche ni de Reliques : on les ajoute, sinon l'écran reste noir */
  function upgrade(G) {
    const pots = list => Array.from({length: E.POTION_SLOTS}, (_, k) => (list || [])[k] || null);
    if (G.run) { G.run.potions = pots(G.run.potions); G.run.relics = G.run.relics || []; G.run.path = G.run.path || []; G.run.mastery = G.run.mastery || {}; G.run.biome = G.run.biome || 'catacombes'; G.run.tier = G.run.tier || 1; G.run.top = G.run.top || (G.run.infinite ? 6 : G.run.map.floors.length); G.run.runes = E.fitRunes(G.run, G.run.runes) || G.run.runes; }
    /* v11 : une run commencée avant les Dés Runiques ne peut pas continuer. On la referme proprement et on rend la Clé. */
    if (G.run && !E.Dice.valid(G.run.dice)) { const test = !!G.run.test; if (G.run.daily && G.daily && G.daily.on) G.daily = null; G.run = null; G.combat = null; G.keys = Math.min(KEY_MAX, (G.keys || 0) + 1); if (test) G.testKeys = (G.testKeys || 0) + 1; G.v11reset = true; }
    if (G.combat && !(G.combat.hand && G.combat.hand.length === E.Dice.DICE)) G.combat = null;
    if (G.run) RogueLog.ensure(G.run);
    G.tiers = G.tiers || {}; G.tierSel = G.tierSel || {}; if (!G.tsr) { G.tierSel = {}; G.tsr = 1; } /* 12.72.0 : une fois, on oublie le Palier choisi avant, pour que le plus haut ouvert soit proposé */ G.seals = G.seals || {};
    if (G.combat) { G.combat.potions = pots(G.combat.potions || (G.run && G.run.potions)); G.combat.relics = G.combat.relics || []; G.combat.rage = !!G.combat.rage; G.combat.mastery = G.combat.mastery || {}; G.combat.biome = G.combat.biome || (G.run && G.run.biome) || 'catacombes'; G.combat.frozen = G.combat.frozen == null ? null : G.combat.frozen; try { E.ensureDice(G.combat); } catch (e) {} }
    return G;
  }
  const st = () => upgrade(S.rogue = S.rogue || {keys: START_KEYS, seen: [], unlocked: [], run: null, combat: null, best: 0, runs: 0});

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
    die: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M16 8h.01"/><path d="M8 8h.01"/><path d="M8 16h.01"/><path d="M16 16h.01"/><path d="M12 12h.01"/>',
    up: '<path d="m18 15-6-6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    repeat: '<path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1M12 6v2m0 8v2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', flask: '<path d="M9 3h6M10 3v6.5L5.2 18a2 2 0 0 0 1.8 3h10a2 2 0 0 0 1.8-3L14 9.5V3M7.5 14h9"/>',
    hourglass: '<path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', close: '<path d="M18 6 6 18M6 6l12 12"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2"/>',
    copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.05Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    weak: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    snow: '<path d="M2 12h20M12 2v20m8-6-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4"/>',
    skull: '<path d="m12.5 17-.5-1-.5 1h1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>', check: '<path d="M20 6 9 17l-5-5"/>', star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>'
  };
  const i = (k, sz = 18) => `<svg class="dnji" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k] || ''}</svg>`;

  const RAR = {common: ['Commune', 'Common', '#9aa4b2'], rare: ['Rare', 'Rare', '#60a5fa'], epic: ['Épique', 'Epic', '#c084fc'], legendary: ['Légendaire', 'Legendary', '#fde68a']};
  const ARCH = {sac: 'bag', echo: 'repeat', fort: 'shield', bleed: 'drop', gold: 'coin', crit: 'target', alch: 'flask', sang: 'heart', legend: 'star'};
  /* Tant que le Donjon est en bêta : bouton « +5 Clés » dans le hall. Passer à false pour le retirer. */
  const BETA_KEYS = true;
  const TIER = {mob: '#7c8798', elite: '#c084fc', boss: '#ffb020'};
  const POT_C = {soin: '#ef4444', energie: '#ffc857', rage: '#fb923c', bouclier: '#7dd3fc', miroir: '#c4b5fd', entrave: '#cbd5e1'};
  /* Potions sans illustration : une icône du jeu à la place de la fiole */
  const POT_I = {miroir: 'copy', entrave: 'ban'};
  /* Dés de l'ennemi : icône et teinte de chaque face */
  const FOE_I = {atk: ['combat', '#ff8080'], guard: ['shield', '#a9bdd1'], charge: ['zap', '#ffc857'], weak: ['weak', '#ffc857'], bleed: ['drop', '#ff6b6b'], poison: ['drop', '#8fd05a'], chill: ['snow', '#9bdcff'], heal: ['heart', '#4ade80'], temper: ['camp', '#fb923c'],
    drain: ['shield', '#c084fc'], sap: ['repeat', '#c084fc'], gust: ['wind', '#9bdcff'], petrify: ['lock', '#cbd5e1'], distort: ['repeat', '#c084fc'], devour: ['lock', '#ef6b6b'], gel: ['snow', '#7dd3fc'], brulure: ['camp', '#fb923c'], malediction: ['skull', '#c4b5fd'], idle: ['', '#6b7280']};
  const REL_I = {sablier: ['hourglass', '#ffc857'], coeur: ['heart', '#ef4444'], jeton: ['coin', '#e8b54a'], pierre: ['combat', '#cbd5e1'], bandage: ['plus', '#4ade80'], bourse: ['coin', '#ffc857'], egide: ['shield', '#7dd3fc'], croc: ['drop', '#ff6b6b'],
    calice: ['drop', '#e11d48'], sceau: ['plus', '#c084fc'], maudite: ['coin', '#a3e635'], coeurtitan: ['heart', '#ffb020'], ages: ['hourglass', '#7dd3fc'], roi: ['combat', '#ffd27a']};
  const ED_C = {or: '#ffc857', prisme: '#7dd3fc', neg: '#c084fc'}, ED_TAG = {or: ['Or', 'Gold'], prisme: ['Prisme', 'Prism'], neg: ['Nég.', 'Neg.']};
  /* Dés Runiques : icône et couleur de chaque famille de face, et petit badge des faces spéciales */
  const KIND_I = {E: ['combat', '#ef6b6b'], B: ['shield', '#7dd3fc'], S: ['zap', '#f5b942'], O: ['coin', '#ffc857'], P: ['drop', '#8fd05a'], H: ['heart', '#4ade80'], F: ['paw', '#f0a060'], J: ['star', '#c084fc'], V: ['skull', '#8b7fa8'], X: ['copy', '#c4b5fd']};
  /* Matériaux des dés : teinte du cadre et nom court affiché sur le dé */
  const MAT_UI = {verre: ['#bfe9ff', 'Verre', 'Glass'], acier: ['#b8c4d0', 'Acier', 'Steel'], lourd: ['#e0b458', 'Lourd', 'Heavy']};
  const matName = m => t(MAT_UI[m][1], MAT_UI[m][2]);
  /* v12.9 : le Matériau et le Sceau d'une face, en combat ou hors combat */
  const faceCtx = () => { const c = combat(), r = run(); return c && c.dice ? c : {fmats: E.Dice.grid(r && r.fmats, E.Dice.MATS, r && r.dice ? r.dice.length : 0), fseals: E.Dice.grid(r && r.fseals, E.Dice.SEALS, r && r.dice ? r.dice.length : 0), mats: (r && r.mats) || []}; };
  /* 12.78.0 : tout le sac de dés (en combat : les 5 dés en jeu remis à leur place dans le sac). where[k] : 'hand' (en jeu), 'pile' (pioche), 'disc' (défausse), ou null hors combat. */
  function bagView() {
    const c = combat(), r = run(), D = E.Dice;
    if (c && c.bag) { const dice = c.bag.map(d => d.slice()), fmats = c.bfmats.map(d => d.slice()), fseals = c.bfseals.map(d => d.slice()), mats = c.bmats.slice();
      (c.slots || []).forEach((i, k) => { dice[i] = c.dice[k]; fmats[i] = c.fmats[k]; fseals[i] = c.fseals[k]; mats[i] = (c.mats || [])[k] || null; });
      return {dice, fmats, fseals, mats, kinds: c.bkinds || [], bag: true, pile: c.pile.length, disc: c.disc.length, where: dice.map((_, k) => (c.slots || []).includes(k) ? 'hand' : c.pile.includes(k) ? 'pile' : 'disc')}; }
    if (c && c.dice) return {dice: c.dice, fmats: c.fmats, fseals: c.fseals, mats: c.mats || [], bag: false, where: c.dice.map(() => null)};
    const dice = r && D.valid(r.dice) ? r.dice : r ? D.forDeck(r.deck) : [];
    return {dice, fmats: D.grid(r && r.fmats, D.MATS, dice.length), fseals: D.grid(r && r.fseals, D.SEALS, dice.length), mats: (r && r.mats) || [], kinds: r ? E.kindsOf(r) : [], bag: dice.length > D.DICE, where: dice.map(() => null)};
  }
  const faceMat = (k, side) => E.matAt(faceCtx(), k, side);
  const faceSeal = (k, side) => { const x = faceCtx().fseals; return (x && x[k] && x[k][side]) || null; };
  const MAT_FACE = {
    verre: ['La valeur de cette face est ×2. Après chaque Lancer de barre où elle est jouée, 15 % de chances de se briser : elle perd son Verre et redevient une face ordinaire.', 'This face is worth ×2. After each Bar launch where it is played, 15% chance to shatter: it loses its Glass and becomes a plain face again.'],
    acier: ['Si le dé est verrouillé sur cette face quand tu lances la barre : +15 Bouclier, en plus de la face.', 'If the die is locked on this face when you launch the bar: +15 Shield, on top of the face.'],
    lourd: ['Cette face vaut +50 %, mais quand elle sort le dé reste dessus : impossible de le relancer ce tour.', 'This face is worth +50%, but when it comes up the die stays on it: it cannot be rerolled this turn.']
  };
  const FACE_TAG = {epee2: '×2', surcharge2: '×2', poison2: '×2', lingot: '×3', berserk: '×2,5', sanglante: '×3'};
  /* Chaque face a son illustration. Sans image, on retombe sur l'icône. */
  /* v12.15.5 : les Faces Miroir et Sanglante ont leurs propres illustrations (plus de copie teintée de l'Écho et de la Berserk) */
  const FACE_ART = {};
  const faceHtml = (f, size = 30) => { const d = E.Dice.FACES[f] || E.Dice.FACES.epee, k = KIND_I[d.kind], file = FACE_ART[f] || 'face_' + f;
    if (ART.has(file)) return `<span class="dnjface img" style="--fc:${k[1]}">${art(file, '')}${FACE_ART[f] && FACE_TAG[f] ? `<u>${FACE_TAG[f]}</u>` : ''}</span>`;
    return `<span class="dnjface${d.curse ? ' void' : ''}" style="--fc:${k[1]}">${i(k[0], size)}${FACE_TAG[f] ? `<u>${FACE_TAG[f]}</u>` : f === 'epineux' ? `<u>${i('combat', 11)}</u>` : ''}</span>`; };
  const kindName = k => k === 'F' ? t('Familier', 'Familiar') : k === 'J' ? name(E.Dice.FACES.joker.name) : name(E.Dice.FACES[E.Dice.KINDS[k]].name);
  const comboText = (id, levels) => name(E.Dice.COMBOS[id].desc).replace('#', num(E.Dice.multOf(levels, id)));
  const ACT_I = {basic: ['combat', '#ef6b6b'], parry: ['shield', '#7dd3fc'], skill: ['star', '#c084fc'], weapon: ['zap', '#ffb020']};
  /* 12.59.0 : une ligne de légende à l'arrivée de chaque Boss (premier tour seulement) */
  const BOSS_LORE = {
    devoreur: ['Il a mangé les premières Runes éteintes d’Aldrun. Chacune de tes Runes lui donne faim.', 'It ate the first Runes to go dark in Aldrun. Every Rune you carry makes it hungry.'],
    givrefer: ['Un chevalier qui a cessé de marcher pour se reposer un instant. Le givre ne l’a jamais relâché.', 'A knight who stopped walking to rest for a moment. The frost never let him go.'],
    colosse: ['Forgé pour garder la Forge du hameau, il garde maintenant une enclume froide. Brise sa garde avant qu’elle ne t’écrase.', 'Forged to guard the hamlet’s Forge, it now guards a cold anvil. Break its guard before it crushes you.'],
    medusa: ['Elle ne pétrifie que ceux qui hésitent. Frappe vite, ou deviens une statue de plus.', 'She only petrifies those who hesitate. Strike fast, or become one more statue.'],
    blizzard: ['La tempête qui a fermé les cols d’Aldrun. Elle souffle plus fort sur ceux qui ralentissent.', 'The storm that closed the passes of Aldrun. It blows harder on those who slow down.'],
    reine_givre: ['Elle a gelé son propre royaume pour que rien n’y change plus jamais. Le changement, c’est toi.', 'She froze her own kingdom so nothing would ever change again. You are the change.'],
    ignis: ['Le dernier fondeur d’Aldrun. Il coule encore des lames pour une armée qui ne s’est jamais levée.', 'The last smelter of Aldrun. He still casts blades for an army that never rose.'],
    titan_enclume: ['Chaque coup qu’il prépare pèse plus lourd que le précédent. Ne le laisse pas finir son élan.', 'Every blow it winds up weighs more than the last. Don’t let it finish its swing.'],
    leviathan: ['Il nage dans le vide laissé par les Runes éteintes. Là où il passe, tout s’inverse.', 'It swims in the void left by the dark Runes. Where it passes, everything turns upside down.'],
    archonte: ['Le cœur de la Grande Lassitude. Il ne frappe pas le corps : il frappe l’envie de continuer.', 'The heart of the Great Weariness. It does not strike the body: it strikes the will to go on.']
  };
  const BIO = {catacombes: ['Catacombes', 'Catacombs', '#d9c39a'], givre: ['Givre', 'Frost', '#7dd3fc'], forge: ['Forge', 'Forge', '#fb923c'], neant: ['Néant', 'Void', '#c084fc'], random: ['Aléatoire', 'Random', '#e8b54a']};
  const NODE_C = {guardian: '#f472b6', combat: '#ef6b6b', elite: '#c084fc', mystery: '#7dd3fc', shop: '#ffc857', camp: '#fb923c', boss: '#ffb020'};
  const NODE = {combat: ['Combat', 'Fight'], elite: ['Élite', 'Elite'], mystery: ['Mystère', 'Mystery'], shop: ['Boutique', 'Shop'], camp: ['Feu de camp', 'Campfire'], boss: ['Boss', 'Boss'], guardian: ['Gardien', 'Guardian']};
  const PLUS_NOTE = {miroir: ['Version + : copie sa voisine en version +.', 'Plus version: copies its neighbour as a plus Rune.'], familier: ['Version + : la prochaine attaque fait ×1,75.', 'Plus version: the next attack deals ×1.75.'],
    critique: ['Version + : les critiques font ×2,3.', 'Plus version: crits deal ×2.3.'],
    destin: ['Version + : +30 % de critique après un échec.', 'Plus version: +30% crit after a miss.'], berserk: ['Version + : +1,5 % par 1 % manquant.', 'Plus version: +1.5% per 1% missing.'],
    phenix: ['Version + : tu te relèves avec 60 % de tes PV.', 'Plus version: you rise with 60% of your HP.'], couronne: ['Version + : +45 Or par victoire.', 'Plus version: +45 Gold per win.'],
    contagion: ['Version + : le dé de droite vaut aussi +25 %.', 'Plus version: the right die is also worth +25%.'], aimant: ['Version + : les dés n° 5 et n° 4 prennent la face du dé n° 1.', 'Plus version: dice no. 5 and no. 4 take the face of die no. 1.'],
    riposte: ['Version + : Saignement plus fort.', 'Plus version: stronger Bleed.'], ampli: ['Version + : +22 % de critique à droite.', 'Plus version: +22% crit to the right.'], forgeron: ['Version + : Parades à +37,5 % de Bouclier.', 'Plus version: Parries give +37.5% Shield.']};
  const GROUPS = [['legend', ['Légendaires', 'Legendary']], ['echo', ['Tempo, Écho et Surcharge', 'Tempo, Echo and Overload']], ['crit', ['Critique et Précision', 'Critical and Precision']], ['fort', ['Garde, Forteresse et Contre', 'Guard, Fortress and Counter']], ['bleed', ['Saignement', 'Bleed']],
    ['sang', ['Sacrifice et Sang', 'Sacrifice and Blood']], ['alch', ['Alchimie et Reliques', 'Alchemy and Relics']], ['sac', ['Sac de dés', 'Dice bag']], ['gold', ['Or, Économie et universelles', 'Gold, Economy and universal']]];

  const num = v => String(v).replace('.', isEN() ? '.' : ',');
  const name = pair => t(pair[0], pair[1]);
  /* Les bonus fixes suivent le héros : on affiche toujours le vrai chiffre, celui du combat */
  function scaleOf() {
    const c = st().combat, r = st().run;
    if (c && r && r.phase === 'combat') return {d: c.kd || 1, s: c.ks || 1};
    const p = r ? r.player : sheet();
    return {d: p.baseDmg / E.TUNE.refDmg, s: p.parry / 22};
  }
  function runeText(rune) {
    const d = R.get(rune.id), sc = scaleOf(), v = R.amount(rune, sc);
    let raw = t(d.desc[0], d.desc[1]);
    if (rune.id === 'citadelle') raw = raw.replace('20', Math.round(R.CITADEL * sc.s));
    const shown = /#\s?%/.test(raw) ? Math.round(v * 100) : v;
    if (rune.id === 'berserk') raw = raw.replace('# ', '1 ').replace('#', '1');
    /* Rempart Ardent : une phrase, le plafond, et le multiplicateur du moment quand on est en combat */
    if (rune.id === 'ardent') { const c = combat(), live = c && run() && run().phase === 'combat', now = live ? 1 + v * (c.player.shield || 0) / Math.max(1, c.player.maxHp) : null;
      return raw.replace('#', num(Math.round((1 + v) * 100) / 100)) + (now != null ? ' ' + t(`(en ce moment : ×${num(Math.round(now * 100) / 100)})`, `(right now: ×${num(Math.round(now * 100) / 100)})`) : ''); }
    const note = !rune.plus ? '' : rune.id === 'metronome' ? t(`Version + : donne aussi ${v} de Bouclier.`, `Plus version: also grants ${v} Shield.`)
      : rune.id === 'bastion' ? t(`Version + : +${v} Bouclier à chaque tour.`, `Plus version: +${v} Shield every turn.`) : PLUS_NOTE[rune.id] ? name(PLUS_NOTE[rune.id]) : '';
    return raw.replace('#', num(shown)) + (note ? ' ' + note : '');
  }
  const runeName = rune => name(R.get(rune.id).name) + (rune.plus ? ' +' : '');
  const edText = ed => { const d = R.EDITIONS[ed]; return name(d.desc).replace('#', Math.round(d.add * scaleOf().d)); };
  const edLine = rune => (rune.ed ? `<small class="dnjedl" style="color:${ED_C[rune.ed]}"><b>${t('Édition', 'Edition')} ${name(R.EDITIONS[rune.ed].name)}</b> : ${esc(edText(rune.ed))}</small>` : '') + (rune.et ? `<small class="dnjedl" style="color:#fca5a5"><b>${t('Éternelle', 'Eternal')}</b> : ${t('une fois achetée, impossible de la vendre, de la remplacer ou de l’épurer.', 'once bought, it cannot be sold, replaced or purged.')}</small>` : '');
  /* v12.4 : préchargement des images (iPhone). WebKit décode une image seulement quand elle s'affiche : un portrait de Boss pouvait apparaître
     avec un temps de retard à l'ouverture du combat. On télécharge et on décode en arrière-plan (new Image() + decode()) ce qui sera montré bientôt,
     et on garde l'objet Image en mémoire pour que le décodage serve encore au moment du rendu. Jamais plus d'une fois par fichier. */
  const PRE = new Map();
  function preload(files) {
    const idle = typeof requestIdleCallback === 'function' ? requestIdleCallback : fn => setTimeout(fn, 60);
    for (const file of files) {
      if (!file || PRE.has(file) || !ART.has(file)) continue;
      const img = new Image(); PRE.set(file, img);
      idle(() => { try { img.decoding = 'async'; img.src = ART_DIR + file + '.webp'; if (img.decode) img.decode().catch(() => {}); } catch (e) {} });
    }
  }
  /* Ce qui sera affiché bientôt : les ennemis des salles accessibles (et le Gardien et le Boss de la carte), les décors du Biome, les faces des dés */
  function preloadRun(r) {
    if (!r || !r.map) return;
    try {
      const files = [r.biome && r.biome !== 'catacombes' ? `biome_${r.biome}_arena2` : 'arena_dungeon_bg2', r.biome && r.biome !== 'catacombes' ? `biome_${r.biome}_map2` : 'biome_catacombes_map', 'campfire_bg', 'shop_bg']; /* 12.82.0 : nouveaux décors (noms changés : le service worker garde les images en cache) */
      const next = r.phase === 'map' ? M.choices(r.map, r.nodeId) : [];
      for (const n of [...next, ...r.map.floors.flat().filter(n => n.type === 'boss' || n.type === 'guardian')]) if (n.enemy) files.push(portrait(n.enemy));
      if (r.pending && r.pending.ante) files.push(portrait(r.pending.ante.enemy));
      for (const d of r.dice || []) for (const f of d) files.push(FACE_ART[f] || 'face_' + f);
      /* les Runes de la barre, et celles qu'on va proposer (récompense, Boutique) */
      const p = r.pending || {};
      /* Événements : celui qui est ouvert, et tous dès qu'une salle Mystère est à portée (on ne sait pas encore lequel sortira) */
      if (p.event) files.push(eventArt(p.event.id));
      if (next.some(n => n.type === 'mystery')) for (const id of Object.keys(EVENT_TEXT)) files.push(eventArt(id));
      for (const id of [...(r.runes || []).filter(Boolean).map(x => x.id), ...(p.offer || []), p.rune, ...((p.shop && p.shop.items) || []).map(x => x.id)]) if (id) files.push('rune_' + id);
      preload(files);
    } catch (e) {}
  }
  const art = (file, fallback) => ART.has(file) ? `<img src="${ART_DIR}${file}.webp" alt="" decoding="async" draggable="false">` : fallback;
  /* Nom d'une Rune sous sa vignette : 2 lignes au plus, jamais de « … ». Les mots longs ont un point de césure discret. */
  const SHY = {Collectionneur: 'Collec\u00adtionneur', Amplificateur: 'Ampli\u00adficateur', Sanguinaire: 'Sangui\u00adnaire', Hémorragie: 'Hémor\u00adragie', Catalyseur: 'Cata\u00adlyseur', Infernale: 'Infer\u00adnale', 'Contre-maître': 'Contre-\u200bmaître', 'Bouclier-Bélier': 'Bouclier-\u200bBélier', 'Marteau-Bouclier': 'Marteau-\u200bBouclier',
    Countermaster: 'Counter\u00admaster', Bloodthirst: 'Blood\u00adthirst', Hemorrhage: 'Hemor\u00adrhage', Hourglass: 'Hour\u00adglass', Amplifier: 'Ampli\u00adfier', Collector: 'Collec\u00adtor', Serrated: 'Serra\u00adted', Critical: 'Criti\u00adcal', Infernal: 'Infer\u00adnal', Customer: 'Custo\u00admer', Familiar: 'Fami\u00adliar', 'Shield-Ram': 'Shield-\u200bRam', 'Shield-Hammer': 'Shield-\u200bHammer'};
  const runeLabel = d => { const short = name(d.name).replace(/^Rune (d’)?/, '').replace(/ Rune$/, ''), long = short.split(/[\s-]/).some(w => w.length > 9) || short.length > 16;
    return `<small class="${long ? 'long' : ''}">${short.split(' ').map(w => esc(SHY[w] || (w.length > 10 ? w.slice(0, Math.ceil(w.length / 2)) + '\u00ad' + w.slice(Math.ceil(w.length / 2)) : w))).join(' ')}</small>`; };
  function runeTile(rune, cls = '') {
    if (!rune) return `<span class="dnjrune vide ${cls}">${i('plus', 20)}</span>`;
    const d = R.get(rune.id), c = RAR[d.rarity][2];
    return `<span class="dnjrune ${cls}${rune.off ? ' off' : ''}${d.rarity === 'legendary' ? ' rar-legendary' : ''}${rune.stone ? ' stone' : ''}${rune.ed ? ' ed-' + rune.ed : ''}${ART.has('rune_' + rune.id) ? ' art' : ''}" style="--rc:${c}">${art('rune_' + rune.id, i(ARCH[d.arch], 26))}${rune.ed ? `<u>${name(ED_TAG[rune.ed])}</u>` : ''}${rune.et ? `<s class="dnjet" aria-label="${t('Éternelle', 'Eternal')}">${i('lock', 10)}</s>` : ''}${rune.plus ? '<em>+</em>' : ''}${counter(rune)}${runeLabel(d)}</span>`;
  }
  /* Compteur visible sur les Runes qui grandissent : 3/5 pour l'Horloge, le nombre de fois pour les autres */
  /* v12.15.3 : le compteur montre la valeur qui compte. ×1,6 pour un multiplicateur qui grandit, +12 pour un bonus qui s'additionne, 2/5 pour l'Horloge.
     En combat, les Runes qui grandissent pendant le combat (Élan, Martyr, Rempart Vivant, Alambic, Acharnement, Rempart Ardent, Réserve) affichent leur cumul. */
  const xTag = m => '×' + num(Math.round(m * 100) / 100);
  function liveCount(rune) {
    const c = combat(), r = run(), live = c && r && r.phase === 'combat' && c.runes && c.runes.includes(rune);
    if (!live) return '';
    const v = R.amount(rune, scaleOf()), p = c.player || {};
    switch (rune.id) {
      case 'elan': return c.swordsPlayed ? '+' + R.fmt(v * c.swordsPlayed) : '';
      case 'martyr': return c.wounds ? xTag(1 + v * c.wounds) : '';
      case 'rempart_vivant': return c.walls ? xTag(1 + v * c.walls) : '';
      case 'alambic': return c.potionsDrunk ? xTag(1 + v * c.potionsDrunk) : '';
      case 'acharnement': return c.rerollsUsed ? xTag(1 + v * c.rerollsUsed) : '';
      case 'ardent': return p.shield > 0 && p.maxHp ? xTag(1 + v * p.shield / p.maxHp) : '';
      case 'tempete': return c.retriggers ? '+' + R.fmt(v * c.retriggers) : '';
    }
    return '';
  }
  function countText(rune) {
    const live = liveCount(rune); if (live) return live;
    if (!R.STACKS.includes(rune.id)) return '';
    const n = rune.n || 0, v = R.amount(rune, scaleOf());
    if (rune.id === 'horloge') return `${n}/${R.CLOCK}`;
    if (rune.id === 'phenix') return rune.on ? xTag(v) : '';
    if (rune.id === 'petillant') return n ? `${Math.max(0, R.FIZZ - n)}` : '';
    if (rune.id === 'sablier_eternel') return n ? `${xTag(1 + Math.floor(n / v))} · ${n % v}/${v}` : '';
    if (!n) return '';
    if (R.GROWERS.includes(rune.id)) return xTag(1 + v * n);
    if (rune.id === 'scalpel') return '+' + num(Math.round(v * n * 100) / 100) + '×';
    if (rune.id === 'dague') return '+' + Math.round(n * scaleOf().d);
    if (rune.id === 'oeuf') return '+' + (v * n);
    if (['sangfroid', 'frenesie', 'client', 'marteau'].includes(rune.id)) return '+' + R.fmt(v * n);
    return String(n);
  }
  const counter = rune => { const x = countText(rune); return x ? `<s class="dnjcnt2${x.length > 5 ? ' long' : ''}">${x}</s>` : ''; };
  const statLine = rune => { const st = R.status(rune, scaleOf()), now = liveCount(rune); return (now ? `<small class="dnjstat">${t(`Ce combat : ${now}`, `This fight: ${now}`)}</small>` : '') + (st ? `<small class="dnjstat">${esc(name(st))}</small>` : '') + (rune.b ? `<small class="dnjstat">${t(`Gravure : +${Math.round(rune.b * scaleOf().d)} dégâts à chaque coup.`, `Engraving: +${Math.round(rune.b * scaleOf().d)} damage on every hit.`)}</small>` : ''); };
  /* Nom du portrait : celui donné par l'ennemi (art), sinon mob_, elite_ ou boss_ suivi de son nom */
  /* 12.83.0 : un ennemi détouré (fond transparent, tourné vers la gauche) a son image en « <nom>_c » : il se pose dans la scène sans cadre (isCut). Les autres gardent leur image carrée. */
  const portrait = id => { const d = E.ENEMIES[id]; if (!d) return ''; const base = d.art || (d.tier === 'mob' ? 'mob_' : d.tier + '_') + id; return ART.has(base + '_c') ? base + '_c' : base; };
  const isCut = id => /_c$/.test(portrait(id));
  const enemyArt = (id, tier) => art(portrait(id), `<span class="dnjph" style="--tc:${TIER[tier]}">${i(tier === 'boss' ? 'boss' : tier === 'elite' ? 'elite' : 'combat', 64)}</span>`);

  /* ---------- Fiche du joueur et bonus de séance du jour ---------- */
  function sheet() {
    const A = attrSt(), eq = eqCur(), lvl = hunter().lvl;
    /* Phase 3.6 : les dégâts suivent l'attribut de l'arme (Force, Agilité ou Esprit) ; sans arme, le meilleur attribut */
    const ev = {f: attrEv(attrV('f')), e: attrEv(attrV('e')), d: attrEv(attrV('d')), s: attrEv(attrV('s'))}, eqIt = eq;
    const power = typeof RuneliftV2 !== 'undefined' ? RuneliftV2.powerOf(eqIt && eqIt.item ? eqIt.item.t : '', ev) : Math.max(ev.f, ev.e, ev.d, ev.s);
    /* Phase 4 : compétence propre au familier actif (action + passif), plus forte à chaque stade */
    let familiar = null, famPow = 1, famFx = null;
    try { if (compOn() && compSt().act) { const k = RuneliftV2.famCombat(S); if (k) { familiar = k.kind; famPow = k.pow; famFx = k.fx; } else { const el = COMP_EL[compSt().act]; familiar = el === 'gla' || el === 'lum' ? 'heal' : el === 'ter' ? 'break' : 'damage'; } } } catch (e) {}
    /* Village et Phase 3 : armure, anneau, arme (type et rareté), Gemmes de l'arme, bénédiction. Sans arme : l'Estoc. */
    let gear = null; try { if (typeof RuneliftV2 !== 'undefined') gear = RuneliftV2.gearFx(S); } catch (e) {}
    /* Phase 3.7 : talents de combat et titre de combat s'ajoutent à l'équipement */
    try { if (gear && typeof combatTitle === 'function') { const ti = combatTitle(); gear = RuneliftV2.addFx(gear, RuneliftV2.ctFx(attrSt().ct, lvl), ti ? ti.fx : null, famFx); } } catch (e) {}
    const weapon = eq && eq.item ? RuneliftV2.atkOf(eq.item) : 'n';
    /* Phase 3.3 : palier de charge (poids porté / capacité de Force + Endurance) */
    let load = ''; try { if (typeof RuneliftV2 !== 'undefined') load = RuneliftV2.loadOf(S, attrV('f'), attrV('e')).tier; } catch (e) {}
    return E.playerStats({level: lvl, endurance: Math.round(attrEv(attrV('e'))), weaponBonus: eq ? eq.bon || 0 : 0, power,
      critChance: .1 + (attrB.crit() || 0), classKey: A.cls || 'g', weapon, familiar, famPow, gear, load, agility: ev.d});
  }
  function todayBonuses() {
    const day = dkey(new Date()), today = S.history.filter(h => dkey(h.date) === day);
    const sets = today.flatMap(h => h.exercises.flatMap(e => work(e.sets)));
    return {pr: hsPR(today) > 0, cardio: sets.some(x => x.u === 'c' && +x.r > 0), heavy: sets.filter(x => x.u !== 'c' && x.u !== 's' && +x.w > 0 && +x.r > 0 && +x.r <= 6).length >= 5};
  }
  const BONUS = {pr: [['Record battu aujourd’hui', 'Record broken today'], ['1er coup de chaque combat : critique garanti', '1st hit of each fight: guaranteed crit']],
    cardio: [['Cardio fait aujourd’hui', 'Cardio done today'], ['+1 Relance au tour 1 de chaque combat', '+1 Reroll on turn 1 of each fight']],
    heavy: [['Séance lourde aujourd’hui', 'Heavy session today'], ['Tes attaques ignorent 50 % de la Garde', 'Your attacks ignore 50% of Guard']]};

  /* ---------- Clés ---------- */
  function onWorkout(session, quiet) {
    const G = st();
    if (!session || G.seen.includes(session.id) || hsSets([session]) < 3) return;
    G.seen = [...G.seen, session.id].slice(-30);
    if (G.keys >= KEY_MAX) return;
    G.keys++; G.testKeys = Math.min(G.testKeys || 0, G.keys - 1);
    if (!quiet) setTimeout(() => (typeof notice === 'function' ? notice : toast)(t(`Clé de Donjon gagnée (${G.keys}/${KEY_MAX})`, `Dungeon Key earned (${G.keys}/${KEY_MAX})`)), 5200);
  }

  function onActivity(id) { /* Runelift 2.0 : cardio, étirements et méditation donnent aussi 1 Clé (une fois par activité) */
    const G = st();
    if (!id || G.seen.includes(id)) return false;
    G.seen = [...G.seen, id].slice(-30);
    if (G.keys >= KEY_MAX) return false;
    G.keys++; G.testKeys = Math.min(G.testKeys || 0, G.keys - 1);
    return true;
  }

  /* ---------- Fenêtre plein écran ---------- */
  let el = null, sel = -1, busy = false, fast = false, view = null, screen = null, tip = null, hall = 'play';
  function open() {
    if (el) return;
    css();
    el = document.createElement('div'); hall = 'play'; el.id = 'rogue'; el.className = 'dnj opening'; try { document.documentElement.classList.add('dnj-on'); } catch (e) {} { const node = el; setTimeout(() => { try { node.classList.remove('opening'); } catch (e) {} }, 320); }
    el._onclose = () => { try { if (raidOn()) raidEnd(true); } catch (e) {} try { document.documentElement.classList.remove('dnj-on'); } catch (e) {} el = null; sel = -1; busy = false; screen = null; tip = null; try { RogueMusic.stop(); } catch (e) {} try { render(); } catch (e) {} };
    el.addEventListener('click', onClick);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('input', e => { if (e.target && e.target.dataset && e.target.dataset.rgSeed != null) st().seedInput = e.target.value; });
    document.body.appendChild(el); modals.push(el);
    try { hSync(); } catch (e) {}
    draw();
  }
  const close = () => { if (el && modals[modals.length - 1] === el) closeModal(); };
  /* ---------- Phase 5.1 : assaut de raid aux 5 dés (3 tours) dans le même écran de combat ----------
     La run et le combat du Donjon en cours sont mis de côté (G.raidStash) puis rendus à la fin ; la run d'assaut porte raid = 1. */
  let raidCb = null, raidMeta = null;
  const raidOn = () => { const c = S.rogue && S.rogue.combat; return !!(c && c.raid11); };
  function raidStart({run: rr, combat: cc, name: nm, art: im, onDone}) {
    const G = st(); if (raidOn()) return false;
    G.raidStash = {run: G.run || null, combat: G.combat || null};
    G.run = {...rr, phase: 'combat', raid: 1}; G.combat = cc; raidCb = onDone || null; raidMeta = {name: nm || '', art: im || ''};
    screen = null; tip = null; aim = null; persist();
    if (el) draw(); else open();
    return true;
  }
  /* Fin de l'assaut (3 tours joués, héros tombé, ou fenêtre fermée) : dégâts comptés, run du Donjon rendue */
  function raidEnd(closing) {
    const G = st(), c = G.combat; if (!c || !c.raid11) return null;
    const dmg = RaidDice.damage(c), stash = G.raidStash || {run: null, combat: null}, cb = raidCb;
    G.run = stash.run; G.combat = stash.combat; delete G.raidStash; raidCb = null; raidMeta = null; persist();
    try { if (cb) cb(dmg, c); } catch (e) { console.warn('raid', e); } /* avant close() : le rendu qui suit ne doit plus voir l'assaut en cours */
    if (!closing) close();
    return {dmg, combat: c};
  }
  /* Après un redémarrage en plein assaut : on termine avec ce qui a été fait (le guild.js envoie les dégâts) */
  function raidRecover() { return raidOn() && !raidCb ? raidEnd(true) : null; }
  const persist = () => { try { const r = S.rogue && S.rogue.run; if (r && !r.raid && r.log && r.runes) RogueLog.sync(r.log, r.floor || 0, r.runes.filter(Boolean).map(x => x.id), r.relics || []); } catch (e) {} try { save(); } catch (e) {} };

  /* ---------- Déroulement d'une run ---------- */
  const run = () => st().run, combat = () => st().combat;
  /* Paliers : par Biome, le Palier N+1 s'ouvre en battant le Boss au Palier N. Aléatoire : le plus haut Palier ouvert dans les 4 Biomes. */
  const tierOpen = b => { const G = st(); return b === 'random' ? Math.min(...Object.keys(E.BIOMES).map(k => G.tiers[k] || 1)) : G.tiers[b] || 1; };
  /* v12.13 : une classe à débloquer s'ouvre quand son Palier est ouvert dans au moins un Biome */
  const bestTier = () => Math.max(1, ...Object.values(st().tiers || {}).map(n => n | 0));
  const deckPick = () => { const d = st().deck; return E.deckOpen(d, bestTier()) ? d : 'aventurier'; };
  const tierPick = b => Math.max(1, Math.min(tierOpen(b), st().tierSel[b] || tierOpen(b))); /* 12.67.0 : sans choix du joueur, le Palier le plus haut ouvert (avant : toujours le 1) */
  /* Seed : un code court que deux joueurs peuvent partager. Le code donne la graine de la run ; chaque salle en tire son propre hasard,
     donc la carte, les ennemis, les boutiques et les récompenses sont les mêmes quels que soient le chemin et le déroulé des combats.
     Une run lancée avec un code tapé (shared) tire ses Runes dans tout le Grimoire, pour que les deux joueurs voient les mêmes offres. */
  const codeOf = text => { const raw = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), body = raw.startsWith('RL') ? raw.slice(2) : raw; return body ? 'RL-' + body.slice(0, 10) : ''; };
  const seedOf = code => hashStr('seed|' + code) | 0;
  const nodeRng = (r, tag) => (r.seed ^ hashStr(tag + '|' + r.nodeId + '|' + r.floor)) | 0;
  const poolFor = r => r && r.shared ? R.CATALOG.map(d => d.id) : pool();
  function copySeed(code) {
    const done = () => toast(t(`Seed ${code} copiée.`, `Seed ${code} copied.`), false, false);
    try { navigator.clipboard.writeText(code).then(done, () => toast(t(`Seed : ${code}`, `Seed: ${code}`), false, false)); } catch (e) { toast(t(`Seed : ${code}`, `Seed: ${code}`), false, false); }
  }
  /* Défi du jour : la même Seed, le même Biome, le même Deck et le même Palier pour tout le monde, une tentative par jour */
  const DAILY_TIERS = 3;
  const dailyOf = (day = dkey(new Date())) => { const h = hashStr('defi|' + day) >>> 0, biomes = Object.keys(E.BIOMES), decks = Object.keys(E.DECKS).filter(d => !E.DECKS[d].unlock);
    return {day, code: 'DJ-' + day.replace(/-/g, ''), biome: biomes[h % biomes.length], deck: decks[(h >>> 4) % decks.length], tier: 1 + (h >>> 8) % DAILY_TIERS}; };
  const dailyMine = () => { const G = st(), d = G.daily; return d && d.d === dailyOf().day ? d : null; };
  /* Ce que la guilde voit : seulement une tentative terminée aujourd'hui */
  const dailyPub = () => { const d = dailyMine(); return d && !d.on ? {d: d.d, f: Math.max(0, Math.min(200, d.f | 0)), h: Math.max(0, Math.round(+d.h || 0)), w: d.w ? 1 : 0} : null; };
  const dailyOrder = (a, b) => b.w - a.w || b.f - a.f || b.h - a.h;
  function dailyRows() {
    const day = dailyOf().day, g = S.guild, me = dailyPub(), rows = [];
    if (g) (g.mem || []).forEach(m => { if (m.uid !== g.me && m.dj && m.dj.d === day) rows.push({n: m.n, f: +m.dj.f || 0, h: +m.dj.h || 0, w: m.dj.w ? 1 : 0}); });
    if (me) rows.push({n: t('Toi', 'You'), f: me.f, h: me.h, w: me.w, me: true});
    return rows.sort(dailyOrder);
  }
  function start(daily) {
    const G = st();
    if (G.run || G.keys < 1) return;
    const dj = daily === true ? dailyOf() : null;
    if (dj && dailyMine()) return;
    /* Clés de test (bêta) : elles partent en premier, et la run ne rapporte pas d'Or réel */
    const test = (G.testKeys || 0) > 0;
    if (test) G.testKeys--;
    G.keys--; G.runs++;
    const typed = dj ? '' : codeOf(G.seedInput), code = dj ? dj.code : typed || 'RL-' + String(1000 + Math.floor(Math.random() * 9000)), seed = seedOf(code);
    if (!dj) G.seedInput = '';
    if (dj) G.daily = {d: dj.day, f: 0, h: 0, w: 0, on: 1};
    G.run = {...E.newRun({seed, player: sheet(), gold: 0, bonuses: todayBonuses(), biome: dj ? dj.biome : G.biome || 'catacombes', tier: dj ? dj.tier : tierPick(G.biome || 'catacombes'), deck: dj ? dj.deck : deckPick(), fam: true}), id: uid(), phase: 'map', pending: null, bossDown: false, infWins: 0, top: M.FLOORS, code, ...(typed || dj ? {shared: true} : {}), ...(dj ? {daily: dj.day} : {}), ...(test ? {test: true} : {}), ...(G.soft ? {} : !dj && !typed && G.runs <= 3 ? {easy: 1} : {vet: 1})}; /* G.soft : règles de base sans vet ni easy, pour les tests navigateur */ /* 12.74.0 : vet = règles complètes (1 Relance par tour, ennemis plus solides, monstres qui frappent plus fort) */ /* 12.58.0 : 3 premières runs, Élites à −15 % de PV */
    try { const pay = RuneliftV2.gearFx(S).pay; if (pay > 0 && !test) G.run.payMul = pay; } catch (e) {} /* anneau ou Bénédiction de Fortune : fixé au départ de la run */
    try { if (!test && +(S.inv || {}).dsoin > 0) { const more = E.addPotion(G.run, 'soin'); if (more) { G.run = more; S.inv.dsoin = +S.inv.dsoin - 1; } } } catch (e) {} /* Potion de soin de l'Alchimiste */
    /* 12.74.0 : première run en règles complètes : on le dit une fois */
    if (G.run.vet && !G.vetSeen) { G.vetSeen = 1; try { toast(t('Fin de l’apprentissage : 1 Relance par tour, et des ennemis plus solides qui frappent plus fort. Chaque combat peut te tuer.', 'Training is over: 1 Reroll per turn, and tougher enemies that hit harder. Any fight can kill you.'), false, false); } catch (e) {} }
    RogueLog.ensure(G.run).start = G.run.runes.filter(Boolean).map(x => x.id);
    RogueLog.spend(G.run.log, 'depart', G.run.gold);
    persist(); draw();
  }
  /* Mode Infini : l'étage suivant. Quand un nouveau cycle commence, le Biome change : on l'annonce. */
  function goDeeper(r) { const was = r.biome, next = E.endless(r); Object.assign(r, {infinite: true, map: next.map, home: next.home, biome: next.biome}); if (next.biome !== was && BIO[next.biome]) toast(t(`Cycle ${M.cycleOf(next.map.floors.length)} : ${name(BIO[next.biome])}`, `Cycle ${M.cycleOf(next.map.floors.length)}: ${name(BIO[next.biome])}`), false, false); }
  function payout(r) { const k = 1 + PAY.tier * ((r.tier || 1) - 1); return Math.round(Math.min(PAY.cap, Math.min(PAY.winCap, r.stats.wins * PAY.win) + (r.bossDown ? PAY.boss : 0) + (r.infWins || 0) * PAY.infinite) * k); }
  /* Journal de run (bêta) : document compact, exportable en fin de run ou en cours de route */
  function logFight(r, c, result) {
    const d = E.ENEMIES[c.enemy.id] || {};
    RogueLog.fight(RogueLog.ensure(r), {floor: c.floor || r.floor, id: c.enemy.id, name: d.name ? d.name[0] : c.enemy.id, type: c.guardian ? 'gardien' : c.enemy.tier === 'mob' ? 'combat' : c.enemy.tier, turns: c.turn, hp: c.player.hp, maxHp: c.player.maxHp, maxHit: c.stats.maxHit, enemyMaxHp: c.enemy.maxHp, gold: c.goldEarned || 0, goldBefore: c.gold, combos: c.stats.combos || null, result,
      /* v12.14 : Malédictions, Affixe, cycle de l'Abîme, PV restants de l'ennemi et barre de Runes dans l'ordre (- = emplacement vide) */
      curses: [c.curse, c.curse2], affix: c.affix || null, cycle: M.cycleOf(c.floor || r.floor), enemyHp: c.enemy.hp, bar: (c.runes || []).map(x => x ? x.id + (x.plus ? '+' : '') + (x.ed ? '[' + x.ed + ']' : '') + (x.et ? '!' : '') : '-')});
  }
  function logDoc(r, reason) {
    return RogueLog.build({version: APP_VERSION, date: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC', seed: r.code || '', biome: r.home || r.biome, palier: r.tier || 1, deck: r.deck || 'aventurier', deckRunes: (r.log && r.log.start) || [], reason, boss: r.bossDown, floor: r.floor, top: r.top || M.FLOORS, infinite: r.infinite, test: r.test, goldTotal: r.goldTotal || 0, gold: r.gold || 0,
      runes: r.runes.filter(Boolean).map(x => ({...x, name: R.get(x.id) ? R.get(x.id).name[0] : x.id})), relics: [...(r.relics || [])], mastery: {...(r.mastery || {})}, potions: r.potions, dice: r.dice, mats: r.mats || [], combos: r.combos || {},
      hero: {pvMax: r.player.maxHp, degats: r.player.baseDmg, parade: r.player.parry, critique: Math.round(100 * (r.player.critChance || 0))}, cycle: M.cycleOf(r.floor), fmats: r.fmats || null, fseals: r.fseals || null, arcana: r.arcana || [], charters: r.charters || [], brew: r.brew || 0}, r.log);
  }
  const curDoc = () => { const G = st(); return G.run ? logDoc(G.run, 'running') : G.last && G.last.log; };
  function exportLog(kind) {
    const d = curDoc();
    if (!d) { toast(t('Aucun journal pour cette run.', 'No log for this run.'), false, false); return; }
    if (kind === 'copy') {
      const txt = RogueLog.text(d), ok = () => toast(t('Journal copié.', 'Log copied.'), false, false);
      const old = () => { const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); let done = false; try { done = document.execCommand('copy'); } catch (e) {} ta.remove(); if (done) ok(); else toast(t('Copie impossible ici.', 'Copy is not possible here.'), false, false); };
      try { navigator.clipboard.writeText(txt).then(ok, old); } catch (e) { old(); }
      return;
    }
    try { shareOut(new File([JSON.stringify(d, null, 1)], RogueLog.fileName(d, 'json'), {type: 'application/json'}), t('Journal de run', 'Run log')); } catch (e) { toast(t('Export impossible ici : utilise Copier.', 'Export is not possible here: use Copy.'), false, false); }
  }
  const logBtns = () => `<button class="dnjbtn" data-rg="exportlog">${t('Exporter le log', 'Export log')}</button><button class="dnjbtn" data-rg="copylog">${t('Copier le log', 'Copy log')}</button>`;
  function endRun(reason) {
    const G = st(), r = G.run;
    if (!r) return;
    if (G.combat && !G.combat.over) logFight(r, G.combat, 'interrompu');
    const doc = logDoc(r, reason);
    const record = r.floor > (G.best || 0), goal = R.CATALOG.find(d => d.locked && !G.unlocked.includes(d.id));
    /* v12.5 : meilleur étage atteint dans l'Abîme (étages après le Boss final) */
    const abyss = r.infinite ? Math.max(0, r.floor - (r.top || M.FLOORS)) : 0, abyssRecord = abyss > (G.abyss || 0);
    if (abyssRecord) G.abyss = abyss;
    /* v12.10 : meilleur lancer de dégâts (le total d'une barre lancée), toutes runs confondues */
    const maxLaunch = Math.round(Math.max(r.stats.maxLaunch || 0, r.stats.maxHit || 0)), launchRecord = !r.test && maxLaunch > (G.bestLaunch || 0);
    if (launchRecord) G.bestLaunch = maxLaunch;
    if (r.daily) { G.daily = {d: r.daily, f: r.floor, h: Math.round(r.stats.maxHit || 0), w: r.bossDown ? 1 : 0}; try { setTimeout(() => { try { gldSync(true); } catch (e) {} }, 400); } catch (e) {} }
    const gold = r.test ? 0 : Math.round(payout(r) * (1 + Math.min(1, +r.payMul || 0)));
    G.best = Math.max(G.best || 0, r.floor);
    G.last = {reason, floor: r.floor, wins: r.stats.wins, maxHit: r.stats.maxHit, gold, runes: r.runes.filter(Boolean), relics: [...(r.relics || [])], biome: r.home || r.biome, maxLaunch, launchRecord, tier: r.tier || 1, boss: r.bossDown,
      code: r.code || '', deck: r.deck || 'aventurier', goldTotal: r.goldTotal || 0, fresh: [...(r.fresh || [])], tierUp: r.tierUp || 0, infinite: !!r.infinite, abyss, abyssRecord, top: r.top || M.FLOORS, test: !!r.test, mastery: {...(r.mastery || {})}, log: doc, killer: reason === 'lose' ? r.killer || null : null, record, goal: goal ? goal.id : '', daily: r.daily || '', sealUp: r.sealUp || 0, dodges: r.dodges || 0};
    /* Phase 3 : butin d'équipement de fin de run (jamais en run de test) */
    try { if (typeof Gear !== 'undefined') G.last.loot = Gear.dungeon(r).map(x => ({it: x.it, sold: x.sold || 0})); } catch (e) {}
    try { if (!r.test && !r.raid && typeof matAdd === 'function') { const n = Math.min(5, 1 + Math.floor((r.floor || 0) / 4)); ['ore', 'wood', 'herb'].forEach(k => matAdd(k, n)); G.last && (G.last.mats = n); } } catch (e) {} /* 12.54.0 : un peu de matériaux au Donjon */
    try { if (!r.test && !r.raid && r.bossDown && typeof matAdd === 'function') { matAdd('bossEss', 1); G.last && (G.last.ess = 1); } } catch (e) {} /* 12.56.0 : Essence de boss */
    try { if (!r.test && !r.raid && typeof gqTick === 'function') { gqTick('run', 1); gqTick('win', r.stats.wins || 0); gqTick('floor', r.floor || 0); } } catch (e) {} /* 12.54.0 : quête de jeu */
    try { if (!r.test && !r.raid && typeof pclWin === 'function') pclWin((r.stats.wins || 0) * 2 + (r.bossDown ? 20 : 0)); } catch (e) {} /* 12.53.0 : maîtrise de classe */
    G.run = null; G.combat = null; screen = 'summary'; tip = null; sel = -1;
    if (gold) giveGold('rogue', r.id, gold); else persist();
    draw();
  }
  function unlockNew(r) {
    const G = st(), fresh = r.earned.filter(id => !G.unlocked.includes(id));
    if (!fresh.length) return;
    G.unlocked = [...G.unlocked, ...fresh]; r.fresh = [...(r.fresh || []), ...fresh];
    fresh.forEach((id, k) => setTimeout(() => (typeof notice === 'function' ? notice : toast)(t(`Rune débloquée pour toujours : ${name(R.get(id).name)}`, `Rune unlocked forever: ${name(R.get(id).name)}`)), 600 + k * 900));
  }
  const pool = () => [...R.starters(), ...st().unlocked];
  /* La fiche suit tes progrès du jour, mais les PV max de la run (Cœur de pierre compris) sont gardés */
  const freshPlayer = r => ({...sheet(), maxHp: r.player.maxHp, ...(r.player.scaleHp ? {scaleHp: r.player.scaleHp} : {})});
  /* v12.14 : Dague Cérémonielle et Folie Pure agissent au début du combat : on dit ce qui a été détruit */
  function introToast(c) {
    const list = (c && c.intro) || []; if (!list.length) return;
    const one = e => { const who = name(R.get(e.by).name), lost = e.lost ? name(R.get(e.lost).name) : null;
      return e.by === 'dague' ? t(`${who} : ${lost} détruite, +${Math.round(e.gain * scaleOf().d)} dégâts pour la run.`, `${who}: ${lost} destroyed, +${Math.round(e.gain * scaleOf().d)} damage for the run.`)
        : lost ? t(`${who} : ${lost} détruite.`, `${who}: ${lost} destroyed.`) : t(`${who} grandit, sans rien détruire.`, `${who} grows, with nothing to destroy.`); };
    try { setTimeout(() => toast(list.map(one).join(' · '), false, false), 500); } catch (e) {}
  }
  function fightNode(enemy, floor, guardian) {
    const G = st(), r = G.run;
    r.player = freshPlayer(r); r.bonuses = todayBonuses(); r.rng = nodeRng(r, 'fight'); r.pending = null;
    G.combat = E.startCombat(r, enemy, floor, {guardian}); r.phase = 'combat'; sel = -1; tip = null; aim = null; foeFresh = true; introToast(G.combat);
  }
  function enter(id) {
    const G = st(), r = G.run, node = M.choices(r.map, r.nodeId).find(n => n.id === id);
    if (!node || r.phase !== 'map') return;
    r.floor = node.floor; r.nodeId = node.id; r.nodeType = node.type;
    RogueLog.visit(RogueLog.ensure(r), node.floor, node.type);
    if (node.enemy && node.type === 'combat' && node.floor <= (r.top || M.FLOORS)) {
      /* Le pari : combattre, ou esquiver contre un Présage */
      r.rng = nodeRng(r, 'omen'); const o = E.omenFor(r); Object.assign(r, {rng: o.run.rng, pending: {ante: {enemy: node.enemy, omen: o.omen}}, phase: 'ante'}); tip = null;
    } else if (node.enemy) fightNode(node.enemy, node.floor, node.type === 'guardian'); else if (node.type === 'camp') r.phase = 'camp';
    else if (node.type === 'mystery') { r.rng = nodeRng(r, 'event'); const out = E.rollEvent(r, poolFor(r)); Object.assign(r, {rng: out.run.rng, pending: {event: out.event}, phase: 'event'}); }
    else { const toll = E.shopToll(r); Object.assign(r, {gold: toll.run.gold, shopDebt: 0}); if (toll.toll) toast(t(`Malédiction du Marchand d’Ombres : −${toll.toll} Or.`, `Shadow Merchant’s curse: −${toll.toll} Gold.`), false, false);
      r.rng = nodeRng(r, 'shop'); const out = E.openShop(r, poolFor(r)); Object.assign(r, {rng: out.run.rng, omenFree: 0, pending: {shop: out.shop}, phase: 'shop'}); RogueLog.shopOpen(RogueLog.ensure(r), r.floor, 'boutique', out.shop, r.gold); }
    persist(); draw();
  }
  function afterNode(hold) {
    const r = run();
    /* Potion gagnée avec la ceinture pleine, sans choix : elle n'est jamais perdue, elle devient de l'Or */
    const lost = r.pending ? (r.pending.potion && r.pending.potionFull ? 1 : 0) + (r.pending.lost || []).length : 0;
    if (lost) { r.gold += E.POTION_CASH * lost; r.goldTotal = (r.goldTotal || 0) + E.POTION_CASH * lost; }
    /* v12.3 : après chaque combat gagné, la Boutique s'ouvre avant le retour à la carte */
    const stall = r.pending && r.pending.stall, last = r.floor >= r.map.floors.length && !r.infinite;
    if (stall && E.STALL[stall] && !last) {
      const toll = E.shopToll(r); Object.assign(r, {gold: toll.run.gold, shopDebt: 0}); if (toll.toll) toast(t(`Malédiction du Marchand d’Ombres : −${toll.toll} Or.`, `Shadow Merchant’s curse: −${toll.toll} Gold.`), false, false);
      r.rng = nodeRng(r, 'shop'); const out = E.openShop(r, poolFor(r), stall); Object.assign(r, {rng: out.run.rng, omenFree: 0, pending: {shop: out.shop}, phase: 'shop'}); RogueLog.shopOpen(RogueLog.ensure(r), r.floor, stall, out.shop, r.gold); tip = null; sel = -1;
      persist(); if (!hold) draw();
      return;
    }
    r.pending = null; r.phase = 'map';
    if (r.floor >= r.map.floors.length) {
      if (!r.infinite) { r.phase = 'bossWin'; } else goDeeper(r);
    }
    persist(); if (!hold) draw();
  }
  /* Feu de camp : le choix est déjà appliqué et sauvegardé, on montre juste son effet 500 ms avant de revenir à la carte.
     Un draw() venu d'ailleurs enlève la classe campfx : rien ne dépend de ce délai. */
  const CAMP_FX = 500;
  function campFx(kind, node) {
    if (!el) return;
    el.classList.add('campfx');
    const halo = document.createElement('div'); halo.className = 'dnjcampfx ' + kind; halo.setAttribute('aria-hidden', 'true'); el.appendChild(halo);
    if (node) {
      node.classList.add('fx' + kind);
      const tile = kind === 'rest' ? null : node.querySelector('.dnjrune');
      if (tile) {
        const burst = document.createElement('span'); burst.className = 'dnjburst ' + kind; burst.setAttribute('aria-hidden', 'true');
        burst.style.left = (tile.offsetLeft + tile.offsetWidth / 2) + 'px'; burst.style.top = (tile.offsetTop + tile.offsetHeight / 2) + 'px';
        /* Forger : gerbe en éventail vers le haut, comme sur une enclume. Épurer : volutes qui montent doucement. */
        burst.innerHTML = Array.from({length: kind === 'forge' ? 14 : 9}, (_, k) => { const a = kind === 'forge' ? -Math.PI * (.08 + .84 * Math.random()) : -Math.PI * (.3 + .4 * Math.random()), d = kind === 'forge' ? 34 + Math.random() * 44 : 22 + Math.random() * 30;
          return `<i style="--bx:${Math.round(Math.cos(a) * d)}px;--by:${Math.round(Math.sin(a) * d)}px;--d:${Math.round(Math.random() * (kind === 'forge' ? 70 : 160))}ms;--s:${(3 + Math.random() * 3).toFixed(1)}px"></i>`; }).join('');
        node.appendChild(burst);
      }
    }
    setTimeout(() => { if (el && el.classList.contains('campfx')) draw(); }, CAMP_FX);
  }
  function combatDone() {
    const G = st(), c = G.combat, before = G.run;
    logFight(before, c, c.over === 'lose' ? 'defaite' : 'victoire');
    const r = {...E.finishCombat(before, c), id: before.id, phase: before.phase, pending: null, bossDown: before.bossDown, infWins: before.infWins, infinite: before.infinite, nodeType: before.nodeType, top: before.top, test: before.test, path: before.path, shopDebt: before.shopDebt, ...(before.home ? {home: before.home} : {})};
    G.run = r; G.combat = null; unlockNew(r);
    if (c.over === 'lose') { r.killer = {id: c.enemy.id, pct: Math.max(1, Math.ceil(100 * c.enemy.hp / Math.max(1, c.enemy.maxHp)))}; endRun('lose'); return; }
    if (r.floor > r.top) r.infWins++;
    if (c.enemy.tier === 'boss' && r.floor === r.top && !r.bossDown) {
      r.bossDown = true;
      /* Boss du Biome battu : le Palier suivant de ce Biome s'ouvre */
      if ((r.tier || 1) === (G.tiers[r.biome] || 1) && (r.tier || 1) < E.TIER_MAX) { G.tiers[r.biome] = (r.tier || 1) + 1; r.tierUp = G.tiers[r.biome]; }
      /* Sceau du Deck : le plus haut Palier battu avec ce Deck dans ce Biome */
      const seal = G.seals[r.deck] = G.seals[r.deck] || {};
      if ((r.tier || 1) > (seal[r.biome] || 0)) { seal[r.biome] = r.tier || 1; r.sealUp = r.tier || 1; }
    }
    r.rng = nodeRng(r, 'loot');
    const out = E.rollReward(r, r.nodeType === 'guardian' ? 'guardian' : c.enemy.tier === 'mob' ? 'combat' : c.enemy.tier, poolFor(r));
    if (r.ambush) { out.reward.gold *= 2; out.reward.double = true; r.ambush = false; }
    if (out.reward.potion) { const w = E.addPotion(r, out.reward.potion); if (w) r.potions = w.potions; else out.reward.potionFull = true; }
    if (out.reward.relic) Object.assign(r, E.addRelic(r, out.reward.relic) || {});
    if (out.reward.scroll) { const up = E.addScroll(r, out.reward.scroll); if (up) r.mastery = up.mastery; else out.reward.scroll = null; }
    out.reward.interest = r.interest || 0; out.reward.interestCap = r.interestCap || E.INTEREST.cap; out.reward.crown = r.crown || 0; out.reward.bank = r.bank || 0;
    /* v12.14 : prime « Combat propre » (déjà comptée dans l'Or du combat) et Runes détruites en fin de combat */
    out.reward.clean = c.clean ? E.CLEAN : 0; out.reward.lost = (r.lost || []).slice(); delete r.lost;
    /* stall : la Boutique qui s'ouvrira en quittant cet écran (sauf après le Boss de la run, qui mène à la fin) */
    out.reward.stall = r.nodeType === 'guardian' ? 'guardian' : c.enemy.tier === 'mob' ? 'combat' : 'elite';
    Object.assign(r, {rng: out.run.rng, omenEd: !!out.run.omenEd, gold: r.gold + out.reward.gold, goldTotal: (r.goldTotal || 0) + out.reward.gold, pending: out.reward, phase: 'reward'});
    persist(); draw();
  }
  function takeRune(id, slot) {
    const r = run(), ed = (r.pending.eds || {})[id] || null;
    const noted = () => { if (r.phase !== 'shop' && (r.pending.offer || []).includes(id)) RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'recompense', offre: r.pending.offer.slice(), choix: id}); };
    if (slot == null) {
      const w = E.addRune(r, id, false, ed);
      if (!w) { r.pending.choose = id; draw(); return; }
      r.runes = w.runes; noted();
    } else {
      if (r.runes[slot] && r.runes[slot].et) { toast(t('Cette Rune est Éternelle : impossible de la remplacer.', 'This Rune is Eternal: it cannot be replaced.'), false, false); return; }
      const list = r.runes.slice(); list[slot] = {id, ...(ed ? {ed} : {})};
      const fitted = E.fitRunes(r, list);
      if (!fitted) { toast(t('Cette Rune Négative porte un emplacement occupé : remplace-en une autre.', 'This Negative Rune holds a slot in use: replace another one.'), false, false); return; }
      r.runes = fitted; noted();
    }
    afterNode();
  }
  /* Applique un résultat du moteur (boutique, événement) : on garde les champs d'affichage de la run */
  function apply(out) {
    if (out.error) return false;
    const G = st(), keep = G.run;
    G.run = {...keep, ...out.run};
    unlockNew(G.run);
    return true;
  }
  function shopDo(kind, k, slot) {
    const r = run(), shop = r.pending.shop;
    tip = null; sel = -1;
    const out = kind === 'die' ? E.shopBuyDie(r, shop) : kind === 'reroll' ? E.shopReroll(r, shop, poolFor(r)) : kind === 'buy' ? E.shopBuy(r, shop, k, slot) : kind === 'potion' ? E.shopBuyPotion(r, shop, k, slot) : kind === 'scroll' ? E.shopBuyScroll(r, shop, k) : kind === 'relic' ? E.shopBuyRelic(r, shop) : kind === 'seal' ? E.shopBuySeal(r, shop, k) : kind === 'booster' ? E.shopBuyBooster(r, shop, k, slot[0], slot[1]) : kind === 'temper' ? E.shopBuyTemper(r, shop, k, slot) : kind === 'combo' ? E.shopBuyCombo(r, shop, k) : kind === 'arcana' ? E.shopBuyArcana(r, shop, k, slot || {}) : kind === 'fseal' ? E.shopBuyFaceSeal(r, shop, slot) : kind === 'charter' ? E.shopBuyCharter(r, shop) : E.shopSell(r, k);
    if (out.error === 'full' && kind === 'die') { toast(t(`Ton sac est plein : ${E.Dice.BAG_MAX} dés au plus.`, `Your bag is full: ${E.Dice.BAG_MAX} dice at most.`)); draw(); return; }
    if (out.error === 'full' && kind === 'buy') { r.pending.pick = k; draw(); return; }
    /* Ceinture pleine : on choisit la potion à remplacer, ou on annule */
    if (out.error === 'full' && kind === 'potion') { r.pending.potPick = k; draw(); return; }
    if (out.error) { toast(out.error === 'eternal' ? t('Cette Rune est Éternelle : impossible de la vendre ou de la remplacer.', 'This Rune is Eternal: it cannot be sold or replaced.') : out.error === 'gold' ? t('Pas assez d’Or de run.', 'Not enough run Gold.') : out.error === 'full' ? t('Ta ceinture est pleine : 3 potions au maximum.', 'Your belt is full: 3 potions max.') : out.error === 'slots' ? t('Cette Rune Négative porte un emplacement occupé : remplace-en une autre.', 'This Negative Rune holds a slot in use: replace another one.') : t('Impossible.', 'Not possible.'), false, false); RogueSfx.play('tick'); return; }
    RogueSfx.play(kind === 'reroll' ? 'reroll' : kind === 'sell' ? 'gold' : 'buy');
    RogueLog.spend(RogueLog.ensure(r), kind === 'reroll' ? 'relance' : kind === 'sell' ? 'vente' : 'achat', kind === 'sell' ? out.run.gold - r.gold : r.gold - out.run.gold);
    /* v12.14 : le journal note ce qui est pris (type, nom, prix) et ce que chaque relance fait voir */
    try {
      const L = RogueLog.ensure(r), paid = r.gold - out.run.gold;
      if (kind === 'reroll') RogueLog.shopSee(L, out.shop);
      else if (kind === 'sell') RogueLog.shopBuy(L, {type: 'vente', id: (r.runes[k] || {}).id, prix: -paid});
      else { const it = kind === 'buy' ? shop.items[k] : kind === 'potion' ? shop.potions[k] : kind === 'scroll' ? shop.scrolls[k] : kind === 'relic' ? shop.relic : kind === 'seal' ? {id: shop.seal && shop.seal.ed} : kind === 'temper' ? {id: shop.temper && shop.temper.offer[k]} : kind === 'combo' ? {id: shop.combo && shop.combo.offer[k]} : null;
        RogueLog.shopBuy(L, {type: kind === 'buy' ? 'rune' : kind, ...(it && it.id ? {id: it.id} : {}), ...(it && it.ed && kind === 'buy' ? {edition: it.ed} : {}), prix: paid}); }
    } catch (e) {}
    apply(out);
    run().pending = {shop: out.shop || shop};
    persist(); draw();
    /* v12.8 : on dit ce que l'Arcane a tiré, et ce que le Scellé Négatif a coûté */
    if (kind === 'temper' && Array.isArray(slot)) toast(t(`${matName(shop.temper.offer[k])} posé sur ${slot.length} face${slot.length > 1 ? 's' : ''} : ${slot.map(x => `dé ${x.die + 1}`).join(', ')}.`, `${matName(shop.temper.offer[k])} set on ${slot.length} face${slot.length > 1 ? 's' : ''}: ${slot.map(x => `die ${x.die + 1}`).join(', ')}.`), false, false);
    if (kind === 'arcana' && out.what) toast(arcSaid(out.what), false, false);
    if (kind === 'arcana' && out.kept) toast(t('Arcane rangé.', 'Arcanum stored.'), false, false);
    if (kind === 'fseal') toast(t(`${name(E.Dice.SEALS[shop.fseal.id].name)} posé sur le dé ${slot.die + 1}.`, `${name(E.Dice.SEALS[shop.fseal.id].name)} set on die ${slot.die + 1}.`), false, false);
    if (kind === 'charter') toast(t('Charte active pour toute la run.', 'Charter active for the whole run.'), false, false);
    if (kind === 'seal' && out.hpLost) toast(t(`Scellé Négatif : −${out.hpLost} PV max`, `Negative seal: −${out.hpLost} max HP`), false, false);
  }
  /* Ce qu'un Arcane vient de faire, en une phrase */
  const arcSaid = w => { const D = E.Dice; return w.copy ? (w.neg ? t(`Reflet : copie Négative de ${name(R.get(w.copy).name)}`, `Mirror: Negative copy of ${name(R.get(w.copy).name)}`) : t(`Reflet : copie de ${name(R.get(w.copy).name)}`, `Mirror: copy of ${name(R.get(w.copy).name)}`)) : w.mat ? t(`Dé ${w.die + 1} : cette face devient ${matName(w.mat)}`, `Die ${w.die + 1}: this face becomes ${matName(w.mat)}`) : w.seal ? t(`Dé ${w.die + 1} : ${name(D.SEALS[w.seal].name)} posé`, `Die ${w.die + 1}: ${name(D.SEALS[w.seal].name)} set`)
    : w.face ? t(`Dé ${w.die + 1} : ${name(D.FACES[w.from].name)} devient ${name(D.FACES[w.face].name)}`, `Die ${w.die + 1}: ${name(D.FACES[w.from].name)} becomes ${name(D.FACES[w.face].name)}`)
    : w.combo ? t(`${name(D.COMBOS[w.combo].name)} passe Niv. ${w.level + 1}`, `${name(D.COMBOS[w.combo].name)} goes to Lv. ${w.level + 1}`) : t(`+${w.gold} Or de run`, `+${w.gold} run Gold`); };
  /* Utiliser un Arcane rangé (Boutique ou Feu de camp) */
  function arcDo(where, target) {
    const r = run(), out = E.useArcana(r, where, target);
    if (out.error) { toast(out.error === 'empty' ? t('Aucune Rune à copier.', 'No Rune to copy.') : out.error === 'max' && E.arcanaOf(r).concat(r.arcanaNeg || []).includes('reflet') ? t('Impossible pour l’instant.', 'Not possible right now.') : t('Impossible.', 'Not possible.'), false, false); RogueSfx.play('tick'); draw(); return; }
    const keep = r.pending; RogueSfx.play('buy'); apply(out); run().pending = keep && Object.keys(keep).length ? keep : null;
    persist(); draw(); toast(arcSaid(out.what), false, false);
  }
  function eventDo(key, slot) {
    const r = run(), event = r.pending.event, out = E.eventChoose(r, event, key, slot);
    if (out.error) { RogueSfx.play('tick'); return; }
    RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'evenement', id: event.id, choix: key});
    if (out.run && out.run.gold < r.gold) RogueLog.spend(RogueLog.ensure(r), 'evenement', r.gold - out.run.gold);
    else if (out.run && out.run.gold > r.gold) RogueLog.spend(RogueLog.ensure(r), 'gainEvenement', out.run.gold - r.gold);
    apply(out);
    const now = run(), res = out.result;
    if (res.type === 'leave') { afterNode(); return; }
    if (res.type === 'fight') {
      const G = st();
      now.player = freshPlayer(now); now.bonuses = todayBonuses(); now.ambush = true; now.pending = null; tip = null;
      G.combat = E.startCombat(now, res.enemy, now.floor, {hard: res.hard}); now.phase = 'combat'; sel = -1; introToast(G.combat);
      persist(); draw(); return;
    }
    if (res.type === 'rune') { now.pending = res.event === 'colporteur' ? {gold: 0, rune: res.rune, title: t('Colporteur de Runes', 'Rune peddler'), text: t(`Tu paies ${res.paid} Or. Le colporteur te tend une Rune.`, `You pay ${res.paid} Gold. The peddler hands you a Rune.`)}
      : res.event === 'stele' ? {gold: 0, rune: res.rune, title: t('Stèle des Anciens', 'Stele of the Ancients'), text: res.paid ? t(`Ton offrande de ${res.paid} Or est acceptée : la stèle te donne une Rune rare.`, `Your offering of ${res.paid} Gold is accepted: the stele gives you a rare Rune.`) : t('Ta prière est entendue : la stèle te donne une Rune rare.', 'Your prayer is heard: the stele gives you a rare Rune.')}
      : {gold: 0, rune: res.rune, title: t('Autel de sang', 'Blood altar'), text: t(`Tu perds ${res.cost} PV. L’autel te donne une Rune épique.`, `You lose ${res.cost} HP. The altar gives you an epic Rune.`)}; now.phase = 'reward'; persist(); draw(); return; }
    if (res.type === 'note') { RogueSfx.play(res.failed ? 'hurt' : 'gold'); const lost = res.potionsLost || []; now.pending = {note: eventNote({...res, potions: [...(res.potions || []), ...lost]}), ev: event.id, ...(lost.length ? {lost: [...lost]} : {})}; now.phase = 'note'; persist(); draw(); return; }
    now.pending = {note: res.type === 'copy' ? t(`Le bassin a copié ${name(R.get(res.rune).name)}.`, `The pool copied ${name(R.get(res.rune).name)}.`) : t(`${name(R.get(res.rune).name)} passe en version +.`, `${name(R.get(res.rune).name)} is now a plus Rune.`), ev: event.id};
    now.phase = 'note'; persist(); draw();
  }

  /* Ce qu'un événement vient de donner, en une phrase */
  function eventNote(res) {
    const pots = list => list.map(id => name(E.POTIONS[id].name)).join(', '), act = k => ({basic: t('Attaque', 'Attack'), parry: t('Parade', 'Parry'), skill: name(E.SKILLS[sheet().classKey].name), weapon: name(E.WEAPONS[sheet().weapon].name)})[k];
    const rn = id => name(R.get(id).name), kd = scaleOf().d, key = res.event + '.' + res.key;
    switch (key) {
      case 'fontaine.drink': return t(`Tu bois : +${res.heal} PV, et +1 Relance à chaque tour de ton prochain combat.`, `You drink: +${res.heal} HP, and +1 Reroll every turn of your next fight.`);
      case 'fontaine.smash': return t(`La fontaine éclate : +${res.gold} Or${res.potions.length ? ', ' + pots(res.potions) : ''}, −${res.cost} PV.`, `The fountain shatters: +${res.gold} Gold${res.potions.length ? ', ' + pots(res.potions) : ''}, −${res.cost} HP.`);
      case 'stele.pray': return t(`La stèle te rejette : −${res.cost} PV.`, `The stele rejects you: −${res.cost} HP.`);
      case 'stele.engrave': return t(`Tu graves ta lame : ${act(res.action)} gagne 1 niveau de Maîtrise.`, `You carve your blade: ${act(res.action)} gains 1 Mastery level.`);
      case 'ombres.deal': return t(`Marché conclu pour ${res.price} Or : ${res.relic ? name(E.RELICS[res.relic].name) : rn(res.rune)}. La prochaine Boutique te prendra ${E.EVENT.curse} Or à l’entrée.`, `Deal struck for ${res.price} Gold: ${res.relic ? name(E.RELICS[res.relic].name) : rn(res.rune)}. The next Shop will take ${E.EVENT.curse} Gold at the door.`);
      case 'coffre.open': return t(`Le piège se déclenche : −${res.cost} PV. Dans le coffre : ${res.potions.length ? pots(res.potions) : 'rien, ta ceinture est pleine'}.`, `The trap goes off: −${res.cost} HP. In the chest: ${res.potions.length ? pots(res.potions) : 'nothing, your belt is full'}.`);
      case 'coffre.disarm': return t(`Piège désamorcé : +${res.gold} Or.`, `Trap disarmed: +${res.gold} Gold.`);
      case 'tome.read': return t(`Les pages brûlent tes yeux : −${res.cost} PV. ${rn(res.rune)} gagne +${Math.round(res.bonus * kd)} dégâts pour toute la run.`, `The pages burn your eyes: −${res.cost} HP. ${rn(res.rune)} gains +${Math.round(res.bonus * kd)} damage for the whole run.`);
      case 'tome.burn': return t(`Le tome brûle : +${res.gold} Or${res.action ? `, et ${act(res.action)} gagne 1 niveau de Maîtrise` : ''}.`, `The tome burns: +${res.gold} Gold${res.action ? `, and ${act(res.action)} gains 1 Mastery level` : ''}.`);
      case 'colporteur.polish': return t(`${rn(res.rune)} passe en version +, pour ${res.price} Or.`, `${rn(res.rune)} is now a plus Rune, for ${res.price} Gold.`);
      case 'braises.warm': return t(`Tu te réchauffes : +${res.heal} PV.`, `You warm up: +${res.heal} HP.`);
      case 'braises.sharpen': return t(`${rn(res.rune)} est affûtée : +${Math.round(res.bonus * kd)} dégâts pour toute la run.`, `${rn(res.rune)} is sharpened: +${Math.round(res.bonus * kd)} damage for the whole run.`);
    }
    return t('C’est fait.', 'Done.');
  }

  /* ---------- Actions de combat et animations ---------- */
  /* Vitesse de combat (×1 ou ×2), réglage partagé avec les Réglages : toutes les attentes et toutes les animations du combat sont divisées par 2 */
  const speed = () => rogueSpeed(S.settings);
  const wait = ms => new Promise(done => setTimeout(done, rogueMs(fast ? Math.min(ms, 30) : ms, S.settings)));
  let hurryUntil = 0, hurrying = false;
  function hurry(ms = 1500) {
    hurryUntil = Math.max(hurryUntil, Date.now() + ms);
    if (hurrying || speed() === 1) return;
    hurrying = true;
    const tick = () => {
      if (!el || speed() === 1 || (!busy && Date.now() > hurryUntil)) { hurrying = false; return; }
      try { el.getAnimations({subtree: true}).forEach(a => { const tm = a.effect && a.effect.getComputedTiming(); if (tm && tm.iterations !== Infinity && a.playbackRate !== speed()) a.playbackRate = speed(); }); } catch (e) {}
      setTimeout(tick, 40);
    };
    tick();
  }
  function float(target, text, cls = '') {
    const host = el && el.querySelector(target);
    if (!host) return;
    const f = document.createElement('b'); f.className = 'dnjfloat ' + cls; f.textContent = text;
    f.style.left = 30 + Math.random() * 40 + '%';
    /* Sur l'ennemi : au centre de son portrait, jamais sur ses intentions */
    if (target === '.dnjenemy') { const port = host.querySelector('.dnjport'); if (port) { f.style.left = 38 + Math.random() * 24 + '%'; f.style.top = Math.round(port.offsetTop + port.offsetHeight * (/\bup\b/.test(cls) ? .2 : .5) - 18) + 'px'; } }
    host.appendChild(f); setTimeout(() => f.remove(), 1100);
    /* v12.15.3 : jamais coupé par le bord de l'écran ; trop long, il passe sur 2 lignes */
    try { const box = el.getBoundingClientRect(), pad = 8, w = Math.min(f.offsetWidth, box.width - pad * 2); if (f.offsetWidth > box.width - pad * 2) { f.style.whiteSpace = 'normal'; f.style.width = w + 'px'; f.style.textAlign = 'center'; }
      f.style.animation = 'none'; const rc = f.getBoundingClientRect(); f.style.animation = ''; const over = Math.max(0, box.left + pad - rc.left) - Math.max(0, rc.right - (box.right - pad)); if (over) f.style.marginLeft = Math.round(over) + 'px'; } catch (e) {}
  }
  /* Cascade : la Rune qui agit s'allume et grossit, les autres s'effacent un instant */
  function light(slot) {
    if (!el) return;
    el.querySelectorAll('.dnjslot.lit').forEach(n => n.classList.remove('lit'));
    const n = slot >= 0 && el.querySelector(`[data-rg-slot="${slot}"]`);
    if (n) { void n.offsetWidth; n.classList.add('lit'); }
  }
  /* Tremblement de l'écran sur les critiques et les gros coups (coupé si le téléphone demande moins d'animations) */
  function quake(strong) {
    if (!el) return;
    el.classList.remove('quake', 'quake2'); void el.offsetWidth; el.classList.add(strong ? 'quake2' : 'quake');
    setTimeout(() => { if (el) el.classList.remove('quake', 'quake2'); }, 420);
  }
  /* 12.77.0 : jauge de Compétence mise à jour pendant l'animation, sans redessiner */
  const skillSync = (total, need) => { const b = el && el.querySelector('.dnjskill'); if (!b) return; b.classList.toggle('ready', total >= need); const n = b.querySelector('[data-rg-sk]'); if (n) n.textContent = `${num(total)}/${need}`; };
  /* 12.80.0 : PV du familier mis à jour pendant l'animation */
  const famSync = (hp, max) => { const b = el && el.querySelector('.dnjfhp'); if (!b) return; b.classList.toggle('ko', hp <= 0); const n = b.querySelector('[data-rg-fhp]'); if (n) n.textContent = hp <= 0 ? t('K.-O.', 'K.O.') : `${hp}/${max}`; };
  const bump = (target, cls) => { const n = el && el.querySelector(target); if (!n) return; n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };
  function bars() {
    if (!el || !view) return;
    const set = (q, cur, max) => { const n = el.querySelector(q); if (n) n.style.width = Math.max(0, Math.min(100, cur / max * 100)) + '%'; };
    const txt = (q, v) => { const n = el.querySelector(q); if (n) n.textContent = v; };
    set('[data-rg-ehp]', view.ehp, view.emax); txt('[data-rg-ehpt]', `${R.fmt(Math.max(0, view.ehp))} / ${R.fmt(view.emax)}`);
    set('[data-rg-php]', view.php, view.pmax); txt('[data-rg-phpt]', `${Math.max(0, view.php)} / ${view.pmax}`);
    txt('[data-rg-sh]', R.fmt(view.sh)); txt('[data-rg-guard]', R.fmt(view.guard)); txt('[data-rg-bleed]', R.fmt(view.bleed));
  }
  /* Badge qui s'envole au-dessus d'une Rune : +20, ×1,5, RETRIGGER ! */
  function badge(slot, text, cls = '') {
    const host = el && el.querySelector(`[data-rg-slot="${slot}"]`);
    if (!host) return;
    host.querySelectorAll('.dnjbadge').forEach(o => o.remove());
    const b = document.createElement('b'); b.className = 'dnjbadge ' + cls + (slot % 2 ? ' hi' : ''); b.textContent = text;
    host.appendChild(b); setTimeout(() => b.remove(), 900);
    /* Jamais coupé par le bord : on le ramène vers l'intérieur s'il dépasse */
    try { const h = host.getBoundingClientRect(), w = el.getBoundingClientRect(), half = b.offsetWidth * 1.25 / 2 + 4, mid = h.left + h.width / 2, over = Math.max(0, w.left + half - mid) - Math.max(0, mid + half - w.right); if (over) b.style.marginLeft = Math.round(over) + 'px'; } catch (e) {}
    bump(`[data-rg-slot="${slot}"]`, 'pop');
  }
  /* Fait réagir toutes les Runes d'un type donné (Miroir compris) */
  function popRune(id, text, cls) {
    const c = st().combat; if (!c) return 0;
    const slots = R.effective(c.runes, c.runes.findIndex(x => x && x.off)).filter(x => x.id === id).map(x => x.slot);
    slots.forEach(k => badge(k, text, cls));
    return slots.length;
  }
  const stepText = s => s.op === 'crit' ? '+' + Math.round(s.value * 100) + ' % ' + t('crit', 'crit') : s.op === '+' ? '+' + R.fmt(s.value) : '×' + num(Math.round(s.value * 100) / 100);
  async function playback(events) {
    let absorbed = 0, hitsShown = 0, lastAction = '', chain = 0, dealt = 0, ghosts = 0, hitN = 0, surge = 0, launch = 0, launched = false;
    /* v12.8 : compteur du lancer. Il additionne les coups du Lancer de barre, défile vers sa nouvelle valeur après chaque impact, grossit et
       chauffe (blanc, or, orange, rouge) à mesure que le total approche puis dépasse les PV de l'ennemi. */
    const meter = () => { let m = el && el.querySelector('.dnjheat'); if (!m && el) { const host = el.querySelector('.dnjenemy'); if (!host) return null; m = document.createElement('div'); m.className = 'dnjheat'; m.innerHTML = `<small>${t('Lancer', 'Launch')}</small><b>0</b><i></i><em></em>`; host.appendChild(m); } return m; };
    const heat = (from, to, hits) => { const m = meter(); if (!m) return; const b = m.querySelector('b'), bar = m.querySelector('i'), ratio = to / Math.max(1, view.emax), tier = ratio >= 1 ? 3 : ratio >= .6 ? 2 : ratio >= .25 ? 1 : 0, ms = Math.max(90, rogueMs(260, S.settings) * pace()), t0 = performance.now();
      m.className = 'dnjheat on t' + tier; m.style.setProperty('--hz', (1 + Math.min(.55, hits * .06 + tier * .08)).toFixed(2)); bar.style.transform = `scaleX(${Math.min(1, ratio).toFixed(3)})`;
      m.classList.remove('kick'); void m.offsetWidth; m.classList.add('kick');
      const tick = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); b.textContent = R.fmt(Math.round(from + (to - from) * e)); if (k < 1 && b.isConnected) requestAnimationFrame(tick); };
      requestAnimationFrame(tick); };
    /* v12.5 : la cascade accélère. Chaque déclenchement (Rune, coup, redéclenchement) raccourcit le suivant de 9 %, jusqu'à 30 % de la durée de départ :
       lisible au début, électrique quand un gros combo s'emballe. Le son monte aussi à chaque coup (impact, n = rang du coup). */
    const PACE = {step: .91, floor: .3}, pace = () => Math.max(PACE.floor, Math.pow(PACE.step, chain));
    const showBreak = async () => { RogueSfx.play('clang', 1); float('.dnjenemy', t('GARDE BRISÉE : étourdi, ×2 dégâts', 'GUARD BROKEN: stunned, ×2 damage'), 'note wide'); bump('.dnjenemy .dnjport', 'slam'); await wait(520); };
    let breakAfterHit = false;
    for (const [at, ev] of events.entries()) {
      if (!el) return;
      if (ev.t === 'guard') { absorbed = ev.absorbed; view.guard -= ev.absorbed; }
      else if (ev.t === 'hit') {
        const total = el.querySelector('[data-rg-total]'), quick = hitsShown >= 3 ? .55 : 1, big = ev.dmg >= view.emax * .25;
        lastAction = ev.action; hitsShown++;
        if (total && ev.steps.length) {
          /* Le chiffre part de la valeur de base, puis chaque Rune saute à son tour, de gauche à droite, et le fait grossir.
             Le « pop » monte d'un ton à chaque Rune, et continue de monter d'un coup à l'autre dans le même tour. */
          total.className = 'dnjtotal on'; total.style.setProperty('--z', 1); total.textContent = R.fmt(ev.base);
          await wait(240 * quick * pace());
          let k = 0;
          const row = el.querySelector('.dnjslots'); if (row) row.classList.add('chain');
          for (const s of ev.steps) {
            light(s.slot);
            if (s.slot >= 0) badge(s.slot, stepText(s), s.op === '×' ? 'mul' : s.op === 'crit' ? 'crit' : 'add'); else if (s.id === 'chain') { surge = s.n; const m = meter(); if (m) { m.querySelector('em').textContent = t('Emballement ×', 'Momentum ×') + num(Math.round(s.value * 100) / 100); m.classList.add('on'); } } else float('.dnjrunes', t('Rage ×2', 'Rage ×2'), 'note');
            RogueSfx.play(s.op === '×' ? 'mult' : 'pop', chain++);
            if (s.op !== 'crit') { total.textContent = R.fmt(s.total); total.style.setProperty('--z', 1 + Math.min(1.3, ++k * .2 + surge * .07)); total.classList.remove('pulse'); void total.offsetWidth; total.classList.add('pulse'); }
            try { haptic(8); } catch (e) {}
            await wait(310 * quick * pace());
          }
          if (ev.crit) { total.textContent = R.fmt(ev.dmg); total.classList.add('crit'); total.classList.remove('pulse'); void total.offsetWidth; total.classList.add('pulse'); { const m = meter(); if (m) { m.querySelector('small').textContent = t('Critique ×', 'Crit ×') + num(ev.critMult || 2); m.classList.add('on', 'critx'); } } RogueSfx.play('mult', chain++); await wait(300 * quick * pace()); }
          light(-1); if (row) row.classList.remove('chain');
          total.classList.add('fly'); await wait(170 * quick * pace());
          total.className = 'dnjtotal';
        }
        view.ehp -= Math.max(0, ev.dmg - absorbed); dealt += Math.max(0, ev.dmg - absorbed); if (ev.overkill) ghosts++;
        if (launched) { const before = launch; launch += ev.dmg; heat(before, launch, hitsShown); }
        float('.dnjenemy', R.fmt(ev.dmg) + (ev.crit ? '!' : ''), (ev.crit ? 'crit' : ev.action === 'riposte' ? 'rip' : '') + (big ? ' big' : '') + (ev.overkill ? ' over' : ''));
        bump('.dnjenemy .dnjport', big ? 'slam' : 'shake');
        if (ev.action === 'riposte') RogueSfx.play('clang', 1);
        RogueSfx.play(ev.crit ? 'crit' : big ? 'slam' : 'impact', absorbed >= ev.dmg ? .45 : .8, hitN++);
        if (absorbed > 0) RogueSfx.play('clang', .5);
        if (ev.crit || big) quake(ev.crit && big);
        try { if (ev.crit || big) haptic(30); } catch (e) {}
        absorbed = 0;
        bars(); chain++; await wait((ev.retrigger ? 240 : 330) * quick * pace());
        if (breakAfterHit) { breakAfterHit = false; await showBreak(); }
      } else if (ev.t === 'retrigger') { RogueSfx.play('retrigger', chain); const tag = ev.resonance ? popRune('resonance', 'RÉSONANCE !', 'retrig') : popRune('echo', 'RETRIGGER !', 'retrig'); if (!tag) float('.dnjrunes', ev.resonance ? t('RÉSONANCE !', 'RESONANCE!') : 'RETRIGGER !', 'note'); popRune('tempete', '+', 'add'); chain++; await wait(340 * pace()); }
      else if (ev.t === 'surge') { const n = ev.amount || 1; RogueSfx.play('ap'); popRune('deferlante', '+' + n, 'add'); float('.dnjdicebox', t(`Déferlante : +${n} Lancer${n > 1 ? 's' : ''} de barre`, `Onslaught: +${n} bar Launch${n > 1 ? 'es' : ''}`), 'note wide'); await wait(260); }
      else if (ev.t === 'pack') { RogueSfx.play('ap'); popRune('meute', '+' + ev.amount, 'add'); float('.dnjme', '+' + ev.amount + ' ' + t(ev.amount > 1 ? 'Relances' : 'Relance', ev.amount > 1 ? 'Rerolls' : 'Reroll'), 'ap'); bump('.dnjdbtns', 'gain'); await wait(240); }
      else if (ev.t === 'reshuffle') { RogueSfx.play('reroll', 3); float('.dnjdicebox', t('Sac remélangé', 'Bag reshuffled'), 'note'); await wait(260); }
      else if (ev.t === 'throw') { RogueSfx.play('reroll'); popRune('cambrioleur', t('Encore !', 'Again!'), 'add'); float('.dnjdicebox', t(`Lancer de barre bonus · encore ${ev.left}`, `Bonus bar Launch · ${ev.left} left`), 'note wide'); await wait(300); }
      else if (ev.t === 'bleed') { view.bleed = ev.total; if (lastAction === 'basic') popRune('lame', '+' + R.fmt(ev.amount), 'add'); if (lastAction === 'weapon') popRune('hemorragie', '×', 'mul'); bars(); }
      else if (ev.t === 'bleedTick') { RogueSfx.play('bleed'); view.ehp -= ev.dmg; view.bleed = ev.left; float('.dnjenemy', R.fmt(ev.dmg), 'bleed'); if (ev.left > ev.dmg) popRune('faucheuse', '+25 %', 'mul'); if (ev.heal) { popRune('vampire', '+' + ev.heal, 'add'); view.php = Math.min(view.pmax, view.php + ev.heal); float('.dnjme', '+' + ev.heal, 'heal'); } bars(); await wait(260); }
      else if (ev.t === 'shield') { view.sh = ev.total; for (const s of ev.steps) badge(s.slot, stepText(s), 'add'); float('.dnjme', '+' + R.fmt(ev.amount), 'shield'); RogueSfx.play('shield'); bars(); await wait(240); }
      else if (ev.t === 'heal') { RogueSfx.play('heal'); view.php = Math.min(view.pmax, view.php + ev.amount); float('.dnjme', '+' + ev.amount, 'heal'); bars(); await wait(200); }
      else if (ev.t === 'ap') { RogueSfx.play('ap'); float('.dnjme', '+' + ev.amount + ' ' + t('Relance', 'Reroll'), 'ap'); bump('.dnjdbtns', 'gain'); await wait(260); }
      else if (ev.t === 'potion') {
        RogueSfx.play('potion');
        if (ev.heal != null) { view.php = Math.min(view.pmax, view.php + ev.heal); float('.dnjme', '+' + ev.heal + ' ' + t('PV', 'HP'), 'heal'); }
        if (ev.brew) float('.dnjdicebox', t(`Alchimiste : +${Math.round(ev.brew * E.DECKS.alchimiste.brew * 100)} % de dégâts pour la run`, `Alchemist: +${Math.round(ev.brew * E.DECKS.alchimiste.brew * 100)}% damage for the run`), 'note wide');
        if (ev.ap) { float('.dnjme', '+' + ev.ap + ' ' + t('Relances', 'Rerolls'), 'ap'); bump('.dnjdbtns', 'gain'); }
        if (ev.shield) { view.sh += ev.shield; float('.dnjme', '+' + ev.shield, 'shield'); }
        if (ev.id === 'miroir') { const dice = el ? [...el.querySelectorAll('.dnjdie')] : [], inner = dice[ev.to] && dice[ev.to].querySelector('.dnjdiein'); if (inner) tumble(dice[ev.to], ev.to, 0, ev.face); float('.dnjdicebox', t('Face copiée', 'Face copied'), 'note'); }
        if (ev.id === 'entrave') { const d = el && el.querySelectorAll('.dnjedie')[ev.die]; if (d) d.classList.add('broken'); RogueSfx.play('clang', .7); float('.dnjenemy', t('Dé brisé', 'Die broken'), 'note'); }
        if (ev.id === 'rage') float('.dnjme', combat().rage === true ? t('Rage : prochain coup ×2', 'Rage: next hit ×2') : t(`Rage : prochain coup ×${num(combat().rage)}`, `Rage: next hit ×${combat().rage}`), 'note');
        if (ev.alambic) popRune('alambic', '+' + t('dégâts', 'dmg'), 'mul');
        bars(); await wait(320);
      }
      else if (ev.t === 'gold') { RogueSfx.play('gold'); popRune(ev.compass ? 'boussole' : ev.refine ? 'tri' : ev.spark ? 'etincelle' : 'midas', '+' + ev.amount, 'gold'); float('.dnjtop', ev.clean ? t(`Combat propre : +${ev.amount} Or`, `Clean fight: +${ev.amount} Gold`) : '+' + ev.amount + ' ' + t('Or', 'Gold'), 'gold'); }
      else if (ev.t === 'dusk') { popRune('crepuscule', t('2e fois', 'Again'), 'add'); }
      else if (ev.t === 'transmute') { RogueSfx.play('buy'); { const d = el && el.querySelectorAll('.dnjdie')[ev.die]; if (d) { d.classList.remove('morph'); void d.offsetWidth; d.classList.add('morph'); setTimeout(() => d.classList.remove('morph'), 700); } } popRune('alchimie', ev.seal ? name(E.Dice.SEALS[ev.seal].name) : matName(ev.mat), 'add'); float('.dnjdicebox', t(`Alchimie Noire : dé ${ev.die + 1}, ${ev.seal ? name(E.Dice.SEALS[ev.seal].name) : matName(ev.mat)}`, `Dark Alchemy: die ${ev.die + 1}, ${ev.seal ? name(E.Dice.SEALS[ev.seal].name) : matName(ev.mat)}`), 'note wide'); await wait(380); }
      else if (ev.t === 'titan') { popRune('titan', '−' + ev.cost + ' ' + t('PV', 'HP'), 'hurt'); view.php -= ev.cost; float('.dnjme', '−' + ev.cost, 'hurt'); bars(); await wait(160); }
      else if (ev.t === 'addHurt') { RogueSfx.play('clang'); const n = el.querySelector(`[data-rg-add="${ev.k}"]`); if (n) { const u = n.querySelector('.dnjaddhp u'), bb = n.querySelector('b'), cc = combat(), mx = cc && cc.adds && cc.adds[ev.k] ? cc.adds[ev.k].maxHp : 1; if (u) u.style.width = Math.max(0, Math.round(100 * ev.hp / mx)) + '%'; if (bb) bb.textContent = R.fmt(ev.hp); } float(`[data-rg-add="${ev.k}"]`, '−' + R.fmt(ev.loss), 'dmg'); bump(`[data-rg-add="${ev.k}"]`, 'shake'); await wait(240 * pace()); }
      else if (ev.t === 'addDie') { RogueSfx.play('drop'); const n = el.querySelector(`[data-rg-add="${ev.k}"]`); if (n) n.classList.add('gone'); await wait(260 * pace()); }
      else if (ev.t === 'addHit') { RogueSfx.play('hurt'); bump(`[data-rg-add="${ev.k}"]`, 'lunge'); await wait(200 * pace()); }
      else if (ev.t === 'addFlee') { el.querySelectorAll('.dnjadd').forEach(n => n.classList.add('gone')); }
      else if (ev.t === 'famHurt') { RogueSfx.play('hurt'); famSync(ev.hp, ev.max); float('.dnjfhp', '−' + ev.dmg, 'dmg'); bump('.dnjfhp', 'gain'); await wait(200); }
      else if (ev.t === 'famKo') { RogueSfx.play('drop'); famSync(0, 1); float('.dnjme', t('Ton familier est K.-O. !', 'Your familiar is down!'), 'note'); await wait(420); }
      else if (ev.t === 'famHeal') { RogueSfx.play('heal'); famSync(ev.hp, ev.max); float('.dnjfhp', '+' + ev.amount, 'heal'); bump('.dnjfhp', 'gain'); await wait(220); }
      else if (ev.t === 'bite') { RogueSfx.play('pop', 6); float('.dnjme', t('Morsure !', 'Bite!'), 'note'); await wait(180); }
      else if (ev.t === 'famGuard') { RogueSfx.play('ap'); float('.dnjme', t('Ton familier te couvre', 'Your familiar covers you'), 'note'); await wait(240); }
      else if (ev.t === 'famIdle') { float('.dnjme', t('Familier K.-O. : la face ne fait rien', 'Familiar down: the face does nothing'), 'note wide'); await wait(240); }
      else if (ev.t === 'familiar') { RogueSfx.play('pop', 6); float('.dnjme', t('Ton familier agit !', 'Your familiar acts!'), 'note'); popRune('familier', '×1,5', 'mul'); await wait(300); }
      else if (ev.t === 'mark') { float('.dnjenemy', t('Marqué', 'Marked'), 'note'); }
      else if (ev.t === 'break') { const nextHit = events.slice(at + 1).find(x => x.t === 'hit' || x.t === 'enemy' || x.t === 'familiar'); if (nextHit && nextHit.t === 'hit') breakAfterHit = true; else await showBreak(); }
      else if (ev.t === 'stunned') { RogueSfx.play('drop'); float('.dnjenemy', t('Étourdi : il saute son tour', 'Stunned: it skips its turn'), 'note wide'); await wait(520); }
      else if (ev.t === 'freeze') { RogueSfx.play('shield'); frozenNote = frozenNote && ev.many ? frozenNote + t(' et ', ' and ') + (ev.die + 1) : ev.die + 1; }
      else if (ev.t === 'scorch') { RogueSfx.play('bleed'); view.php -= ev.cost; float('.dnjme', t(`Brûlure : −${ev.cost} PV`, `Scorch: −${ev.cost} HP`), 'hurt'); bars(); await wait(220); }
      else if (ev.t === 'curse') { const cn = name(E.CURSES[ev.id].name); if (ev.cost) { view.php -= ev.cost; bars(); } RogueSfx.play('drop');
        float(ev.id === 'carapace' ? '.dnjenemy' : '.dnjme', ev.id === 'taxe' ? t(`${cn} : −${ev.cost} PV, aucun Or`, `${cn}: −${ev.cost} HP, no Gold`) : ev.id === 'faim' ? t(`${cn} : −${ev.amount} Bouclier`, `${cn}: −${ev.amount} Shield`) : ev.id === 'carapace' ? t(`${cn} : pas plus de 40 % de ses PV par tour`, `${cn}: no more than 40% of its HP per turn`) : t(`${cn} : une Rune s’éteint`, `${cn}: a Rune goes dark`), 'note wide'); await wait(420); }
      else if (ev.t === 'invert') { RogueSfx.play('drop'); float('.dnjdicebox', t('Inversion : ce tour, tes Épées protègent et tes Boucliers frappent', 'Inversion: this turn your Swords protect and your Shields strike'), 'note wide'); }
      else if (ev.t === 'mnemo') { float('.dnjenemy', t(`Mémoire : ${ev.dmg} dégâts de ton dernier Lancer`, `Memory: ${ev.dmg} damage from your last Launch`), 'note wide'); await wait(380); }
      else if (ev.t === 'loot') { RogueSfx.play('gold'); float('.dnjtop', t(`−${ev.amount} Or volés`, `−${ev.amount} Gold stolen`), 'hurt'); await wait(260); }
      else if (ev.t === 'hunt') { RogueSfx.play('tick'); float('.dnjdicebox', ev.now ? t('Chasseur : +1 Relance', 'Hunter: +1 Reroll') : t('Chasseur : +1 Relance au prochain tour', 'Hunter: +1 Reroll next turn'), 'note wide'); }
      else if (ev.t === 'molten') { float('.dnjenemy', t('Faille : Surcharge +20 %', 'Breach: Overload +20%'), 'note'); }
      else if (ev.t === 'poison') { RogueSfx.play('bleed'); float('.dnjme', t('Venin : −20 % de dégâts jusqu’à ta Parade', 'Venom: −20% damage until you Parry'), 'note wide'); await wait(480); }
      else if (ev.t === 'chill') { RogueSfx.play('shield'); float('.dnjme', t('Glacé : −10 % de dégâts jusqu’à ta Parade', 'Chilled: −10% damage until you Parry'), 'note wide'); await wait(460); }
      else if (ev.t === 'temper') { RogueSfx.play('clang', .8); float('.dnjenemy', t(`Arme trempée : +${ev.total} % de dégâts`, `Weapon tempered: +${ev.total}% damage`), 'note wide'); await wait(520); }
      else if (ev.t === 'siphon') { RogueSfx.play('bleed'); view.sh -= ev.amount; float('.dnjme', '−' + ev.amount + ' ' + t('Bouclier', 'Shield'), 'hurt'); bars(); await wait(300); }
      else if (ev.t === 'sap') { RogueSfx.play('drop'); float('.dnjme', t('−1 Relance au prochain tour', '−1 Reroll next turn'), 'note wide'); await wait(420); }
      else if (ev.t === 'petrify') { RogueSfx.play('clang', .6); badge(ev.slot, t('PIERRE', 'STONE'), 'hurt'); const tile = el && el.querySelector(`[data-rg-slot="${ev.slot}"] .dnjrune`); if (tile) tile.classList.add('stone'); float('.dnjrunes', t('Regard pétrifiant : une Rune changée en pierre', 'Petrifying gaze: a Rune turned to stone'), 'note wide'); await wait(620); }
      else if (ev.t === 'distort') { RogueSfx.play('retrigger'); float('.dnjrunes', t('Distorsion : tes Runes sont mélangées et verrouillées', 'Distortion: your Runes are shuffled and locked'), 'note wide'); bump('.dnjslots', 'shake'); await wait(560); }
      else if (ev.t === 'thaw') { float('.dnjme', t('Froid chassé : dégâts normaux', 'Cold dispelled: normal damage'), 'note wide'); await wait(260); }
      else if (ev.t === 'cure') { RogueSfx.play('heal'); float('.dnjme', t('Venin soigné', 'Venom cured'), 'heal'); await wait(200); }
      else if (ev.t === 'drain') { RogueSfx.play('bleed'); view.ehp += ev.amount; float('.dnjenemy', '+' + R.fmt(ev.amount) + ' ' + t('PV', 'HP'), 'heal'); bars(); await wait(240); }
      else if (ev.t === 'enemy') { lastAction = 'enemy'; chain = 0; launched = false; { const m = el.querySelector('.dnjheat'); if (m) m.classList.add('out'); } RogueSfx.play('enemy'); bump('.dnjenemy .dnjport', 'lunge'); await wait(300); }
      else if (ev.t === 'dodge') { RogueSfx.play('toss'); float('.dnjme', t('Esquive !', 'Dodged!'), 'note'); await wait(260); }
      else if (ev.t === 'hurt') {
        view.php -= ev.loss; view.sh -= ev.absorbed;
        if (ev.absorbed && ev.source === 'attack') popRune('epines', t('Épines', 'Thorns'), 'add');
        float('.dnjme', ev.loss ? '−' + ev.loss : t('Bloqué', 'Blocked'), ev.loss ? 'hurt' : 'shield');
        if (ev.absorbed) RogueSfx.play('clang', ev.loss ? .6 : 1);
        if (ev.loss) { RogueSfx.play('hurt'); bump('.dnjme', 'shake'); try { haptic(40); } catch (e) {} }
        bars(); await wait(330);
      } else if (ev.t === 'perfectParry') { RogueSfx.play('ap'); float('.dnjme', ev.focus ? t('Parade parfaite : Riposte, +1 Relance et Attaque d’arme rechargée', 'Perfect Parry: Riposte, +1 Reroll and Weapon attack recharged') : t('Parade parfaite : Riposte et +1 Relance au prochain tour', 'Perfect Parry: Riposte and +1 Reroll next turn'), 'note wide'); popRune('contre', '×2,5', 'mul'); await wait(520); }
      else if (ev.t === 'devour') { float('.dnjrunes', t('Rune dévorée', 'Rune devoured'), 'hurt'); await wait(300); }
      else if (ev.t === 'stack') { badge(ev.slot, (ev.by < 0 ? '−' : '+') + (ev.id === 'scalpel' || R.GROWERS.includes(ev.id) ? num(R.val(combat().runes[ev.slot] || {id: ev.id})) + '×' : R.fmt(R.amount(combat().runes[ev.slot] || {id: ev.id}, scaleOf()))), 'add'); RogueSfx.play('pop', 4 + Math.min(10, ev.n)); }
      else if (ev.t === 'phenix') { RogueSfx.play('heal'); RogueSfx.play('crit'); view.php = ev.hp; badge(ev.slot, t('RENAISSANCE', 'REBIRTH'), 'retrig'); float('.dnjme', t(`Cendre du Phénix : tu te relèves avec ${ev.hp} PV`, `Phoenix Ash: you rise with ${ev.hp} HP`), 'note wide'); bars(); await wait(900); }
      else if (ev.t === 'pacte') { pactNote = ev; }
      else if (ev.t === 'cascade') { popRune('cascade', '+' + ev.amount, 'retrig'); RogueSfx.play('pop', 7); }
      else if (ev.t === 'famPoint') { popRune('oeil', '+1', 'add'); }
      else if (ev.t === 'metronome') { RogueSfx.play('ap'); if (!popRune('metronome', '+1 ' + t('Relance', 'Reroll'), 'add')) float('.dnjrunes', t('Métronome : +1 Relance', 'Metronome: +1 Reroll'), 'note'); }
      else if (ev.t === 'turn') { /* les Relances en plus sont annoncées par le lancer du nouveau tour */ }
      else if (ev.t === 'volley') {
        chain = 0; surge = 0; launch = 0; launched = true; { const m = el.querySelector('.dnjheat'); if (m) m.remove(); }
        if (ev.combo) { const d = E.Dice.COMBOS[ev.combo]; RogueSfx.play('retrigger'); bump('.dnjcombo', 'gain'); float('.dnjdicebox', `${name(d.name).toUpperCase()} ×${num(ev.mult)}`, 'note wide'); await wait(520); }
        else await wait(140);
      }
      else if (ev.t === 'charge') { const full = ev.total >= ev.need; RogueSfx.play(full ? 'pop' : 'ap', 6); skillSync(ev.total, ev.need); bump('.dnjskill', 'gain');
        float('.dnjme', full ? t('Compétence prête !', 'Skill ready!') : (ev.why === 'hurt' ? t('Coup encaissé : ', 'Hit taken: ') : ev.why === 'renouveau' ? t('Renouveau : ', 'Renewal: ') : '') + t(`Compétence ${num(ev.total)}/${ev.need}`, `Skill ${num(ev.total)}/${ev.need}`), 'note'); await wait(full ? 380 : 240); }
      else if (ev.t === 'skill') { float('.dnjme', esc(name(E.SKILLS[combat().player.classKey].name)) + ' !', 'note'); RogueSfx.play('pop', 8); await wait(300); }
      else if (ev.t === 'weapon') { float('.dnjme', esc(name(E.WEAPONS[combat().player.weapon].name)) + ' !', 'note'); RogueSfx.play('clang', .7); await wait(260); }
      else if (ev.t === 'poisoned') { if (ev.venom) popRune('venin', '+' + R.fmt(ev.amount), 'add'); RogueSfx.play('bleed'); float('.dnjenemy', '+' + R.fmt(ev.amount) + ' ' + t('Poison', 'Poison'), 'bleed'); await wait(280); }
      else if (ev.t === 'poisonTick') { RogueSfx.play(ev.crit ? 'crit' : 'bleed'); if (ev.crit) popRune('venin', t('Critique', 'Crit'), 'crit'); view.ehp -= ev.dmg; float('.dnjenemy', R.fmt(ev.dmg) + (ev.crit ? '!' : ''), ev.crit ? 'crit' : 'bleed'); bars(); await wait(300); }
      else if (ev.t === 'gust') { gustNote = true; }
      else if (ev.t === 'foeRoll') { foeRolled = true; }
      else if (ev.t === 'steel') { view.sh = ev.total; RogueSfx.play('clang', .6); float('.dnjme', '+' + R.fmt(ev.amount) + ' ' + t('Acier', 'Steel'), 'shield'); bars(); await wait(220); }
      else if (ev.t === 'grow') { const d = el && el.querySelectorAll('.dnjdie')[ev.die]; if (d) { let n = d.querySelector('.dnjcnt'); if (!n) { n = document.createElement('i'); n.className = 'dnjcnt'; d.appendChild(n); } n.textContent = '+' + R.fmt(ev.total); } RogueSfx.play('pop', 5); }
      else if (ev.t === 'recoil') { RogueSfx.play('hurt'); view.php -= ev.cost; float('.dnjme', '−' + ev.cost + ' ' + (ev.face === 'sanglante' ? t('Sanglante', 'Bloody') : t('Berserk', 'Berserk')), 'hurt'); bars(); await wait(180); }
      /* v12.15 : Runes de la Vague 2 */
      else if (ev.t === 'martyr') { popRune('martyr', '+' + num(R.val(combat().runes.find(x => x && x.id === 'martyr') || {id: 'martyr'})) + '×', 'mul'); }
      else if (ev.t === 'magnet') { RogueSfx.play('pop', 5); popRune('aimant', t('Aimant', 'Magnet'), 'add'); float('.dnjdicebox', t(`Aimant : le dé ${ev.dice.map(k => k + 1).join(' et ')} prend la face du dé 1`, `Magnet: die ${ev.dice.map(k => k + 1).join(' and ')} takes the face of die 1`), 'note wide'); }
      else if (ev.t === 'spark') { RogueSfx.play('ap'); popRune('etincelle', '+' + num(ev.charge), 'add'); }
      else if (ev.t === 'ambush') { popRune('embuscade', t('Prête', 'Ready'), 'mul'); float('.dnjrunes', t('Embuscade : ton prochain Lancer frappe plus fort', 'Ambush: your next Launch hits harder'), 'note'); }
      else if (ev.t === 'rampart') { RogueSfx.play('clang', .8); popRune('rempart_vivant', '+' + num(R.val(combat().runes.find(x => x && x.id === 'rempart_vivant') || {id: 'rempart_vivant'})) + '×', 'mul'); }
      else if (ev.t === 'overflow') { RogueSfx.play('slam'); popRune('debordement', R.fmt(ev.dmg), 'add'); view.sh = 0; view.ehp -= ev.loss; float('.dnjenemy', R.fmt(ev.dmg), 'rip'); float('.dnjme', t('Débordement', 'Overflow'), 'note'); bars(); await wait(320); }
      else if (ev.t === 'shatter') { const d = el && el.querySelectorAll('.dnjdie')[ev.die]; if (d) { d.classList.remove('mat-verre'); const front = d.querySelector('.dnjdiein'); if (front) { front.classList.remove('fm-verre'); front.dataset.f = ''; } if (ev.side == null) d.querySelectorAll('.dnjcube > *').forEach(x => x.classList.remove('fm-verre')); const tag = d.querySelector('.dnjmatt'); if (tag) tag.remove(); } RogueSfx.play('clang', 1); RogueSfx.play('drop'); float('.dnjdicebox', ev.side == null ? t(`Ton Dé en Verre n° ${ev.die + 1} se brise : il redevient un dé normal`, `Your Glass die no. ${ev.die + 1} shatters: it is a normal die again`) : t(`Dé ${ev.die + 1} : la face en Verre se brise et redevient une face ordinaire`, `Die ${ev.die + 1}: the Glass face shatters and becomes a plain face again`), 'note wide'); await wait(420); }
      else if (ev.t === 'arcane') { RogueSfx.play('gold'); float('.dnjdicebox', ev.beggar ? t(`Mendiant : ${name(E.ARCANA[ev.id].name)} gagné`, `Beggar: ${name(E.ARCANA[ev.id].name)} gained`) : t(`Sceau Violet : ${name(E.ARCANA[ev.id].name)} gagné`, `Purple Seal: ${name(E.ARCANA[ev.id].name)} gained`), 'note wide'); await wait(380); }
      else if (ev.t === 'sabotage') { saboNote = ev; }
      else if (ev.t === 'burn') { RogueSfx.play('hurt'); float('.dnjdicebox', t('Brûlure !', 'Burn!'), 'note'); const d = el && el.querySelectorAll('.dnjdie')[ev.die]; if (d) d.classList.remove('burnt'); await wait(160); }
      else if (ev.t === 'quench') { float('.dnjdicebox', t('Brûlure éteinte', 'Burn put out'), 'note'); }
      else if (ev.t === 'force') { RogueSfx.play('bleed'); RogueSfx.play('hurt'); view.php -= ev.cost; float('.dnjme', '−' + ev.cost + ' ' + t('PV', 'HP'), 'hurt'); bump('.dnjme', 'shake'); if (el) { el.classList.remove('sacrifice'); void el.offsetWidth; el.classList.add('sacrifice'); setTimeout(() => el && el.classList.remove('sacrifice'), 480); } try { haptic([20, 30, 20]); } catch (e) {} bars(); await wait(200); }
      else if (ev.t === 'roll' && ev.first) { { const cb = st().combat, base = E.ROLLS - (cb && cb.vet ? E.TUNE.vetRoll : 0); if (ev.rolls > base) pendingAp = ev.rolls - base; } }
      else if (ev.t === 'roll') {
        /* Roulement : chaque dé relancé décolle l'un après l'autre, et sa nouvelle face apparaît pendant qu'il tourne */
        RogueSfx.play('reroll', ev.rolled.filter(Boolean).length);
        const dice = el ? [...el.querySelectorAll('.dnjdie')] : [];
        dice.forEach(n => n.classList.remove('roll'));
        if (el) void el.offsetWidth;
        /* la nouvelle face est déjà posée sous le cube : elle apparaît à l'atterrissage */
        const total = tumbleAll(dice.map((n, k) => ev.rolled[k] ? [n, k, ev.hand[k]] : null));
        hurry();
        /* on attend la fin du rebond du dernier dé avant de redessiner : aucun lancer n'est coupé en route */
        const real = ms => new Promise(done => setTimeout(done, fast ? Math.min(ms, 30) : ms));
        await real(Math.round(total * .58));
        try { haptic(12); } catch (e) {}
        await real(Math.round(total * .42) + 40);
        /* le lancer est fini : la pose finale est la pose de repos, on peut rendre la classe sans rien voir bouger */
        if (!fast) dice.forEach(n => n.classList.remove('roll'));
      }
      else if (ev.t === 'win') {
        /* v12.4 : la cascade est allée au bout ; on montre les dégâts du tour et le surplus avant la mort de l'ennemi */
        const over = Math.max(0, Math.round(-view.ehp));
        if (dealt > 0 && (ghosts || over > 0)) { float('.dnjenemy', t(`Total ${R.fmt(dealt)}`, `Total ${R.fmt(dealt)}`) + (over > 0 ? ' · ' + t(`Overkill +${R.fmt(over)}`, `Overkill +${R.fmt(over)}`) : ''), 'note wide okill'); RogueSfx.play('mult', chain++); await wait(650); }
        RogueSfx.play('win');
      }
      else if (ev.t === 'lose') RogueSfx.play('lose');
    }
  }
  /* Mort d'un Boss ou d'un Gardien, environ 1,2 s : arrêt sur image et flash, puis le portrait se fissure et se dissout en braises sous le bandeau « VAINCU ! » */
  /* Mort de l'ennemi, selon son rang : normal 400 ms (flash, chute, cendres), Élite 750 ms (secousse, éclat violet, dissolution),
     Gardien et Boss 1,2 s (arrêt sur image, fissures, braises, bannière). */
  const DEATH_MS = {mob: 400, elite: 750, big: 1200};
  async function slainSeq(c) {
    const pause = ms => new Promise(done => setTimeout(done, rogueMs(ms, S.settings)));
    if (!el) return;
    hurry(2000);
    const port = el.querySelector('.dnjport'), stage = el.querySelector('.dnjenemy');
    const rank = c.enemy.tier === 'boss' || c.guardian ? 'big' : c.enemy.tier === 'elite' ? 'elite' : 'mob';
    if (rank !== 'big') {
      const n = rank === 'elite' ? 16 : 9, gap = rank === 'elite' ? 10 : 4;
      if (rank === 'elite') { try { haptic([20, 30, 30]); } catch (e) {} RogueSfx.play('slam'); quake(false); }
      if (port) port.classList.add(rank === 'elite' ? 'shatter' : 'fall');
      if (stage) {
        const embers = document.createElement('div'); embers.className = 'dnjembers ' + (rank === 'elite' ? 'steel' : 'ash');
        embers.innerHTML = Array.from({length: n}, (_, k) => `<i style="--x:${Math.round(22 + Math.random() * 56)}%;--dx:${Math.round(-30 + Math.random() * 60)}px;--d:${k * gap}ms;--s:${(5 + Math.random() * 4).toFixed(1)}px"></i>`).join('');
        stage.appendChild(embers);
      }
      await pause(DEATH_MS[rank]);
      return;
    }
    try { haptic([30, 40, 60]); } catch (e) {}
    el.classList.add('dnjfreeze'); if (port) port.classList.add('fatal');
    RogueSfx.play('slam'); quake(true);
    await pause(150);
    if (!el) return;
    el.classList.remove('dnjfreeze'); RogueSfx.play('doom');
    if (port) { port.classList.remove('fatal'); port.classList.add('dissolve'); }
    if (stage) {
      const embers = document.createElement('div'); embers.className = 'dnjembers';
      embers.innerHTML = Array.from({length: 16}, (_, k) => `<i style="--x:${Math.round(8 + Math.random() * 84)}%;--dx:${Math.round(-34 + Math.random() * 68)}px;--d:${Math.round(k * 38)}ms;--s:${(3 + Math.random() * 4).toFixed(1)}px"></i>`).join('');
      const flag = document.createElement('div'); flag.className = 'dnjslain'; flag.setAttribute('role', 'status');
      flag.textContent = c.guardian ? t('GARDIEN VAINCU !', 'GUARDIAN DEFEATED!') : t('BOSS VAINCU !', 'BOSS DEFEATED!');
      stage.appendChild(embers); stage.appendChild(flag);
    }
    await pause(1050);
  }
  let pendingAp = 0, frozenNote = null, pactNote = null, gustNote = false, saboNote = null, foeRolled = false;
  /* aim : potion à cible en cours ({slot, id, from}). Rien n'est bu tant que la cible n'est pas choisie. */
  let aim = null, foeFresh = false, dtab = 'tour', foeShow = false, pileSeen = null, bagSel = null;
  const grim = {st: 'all', rar: 'all', arch: 'all'};
  async function doAct(action) {
    const G = st();
    if (busy || !G.combat || G.combat.over) return;
    const out = E.act(G.combat, action);
    if (out.error) {
      const why = out.error === 'locked' ? t('Ta barre de Runes est verrouillée pour ce tour.', 'Your Rune bar is locked this turn.') : out.error === 'frozen' ? t('Ce dé est gelé pour ce tour.', 'This die is frozen this turn.') : out.error === 'rolls' ? t('Plus de Relance ce tour.', 'No Reroll left this turn.') : out.error === 'cursed' ? t('Ce dé est maudit pour ce tour : il reste une Face Vide.', 'This die is cursed this turn: it stays a Void face.') : out.error === 'force' ? t('Tu ne peux plus forcer ce tour.', 'You cannot force any more this turn.')
        : out.error === 'target' ? t('Cette cible ne convient pas.', 'That target does not work.') : out.error === 'heavy' ? t('Dé Lourd : il reste sur son premier jet.', 'Heavy die: it stays on its first roll.') : out.error === 'dead' ? t('Ce Dé en Verre est brisé jusqu’à la fin du combat.', 'This Glass die is shattered until the end of the fight.') : '';
      if (why) { toast(why, false, false); RogueSfx.play('tick'); }
      return false;
    }
    aim = null;
    const c0 = G.combat;
    if (G.run && !G.run.raid && action.type !== 'reorder') RogueLog.note(RogueLog.ensure(G.run), out.events, c0.player.hp, Math.max(c0.player.shield || 0, out.state.player.shield || 0));
    G.combat = out.state; persist();
    if (action.type === 'reorder') { RogueSfx.play('drop'); draw(); return; }
    if (action.type === 'lock') { RogueSfx.play('tick'); try { haptic(8); } catch (e) {} draw(); return; }
    busy = true; fast = false; pendingAp = 0; frozenNote = null; pactNote = null; gustNote = false; saboNote = null; foeRolled = false; tip = null; sel = -1;
    view = {ehp: c0.enemy.hp, emax: c0.enemy.maxHp, php: c0.player.hp, pmax: c0.player.maxHp, sh: c0.player.shield, guard: c0.enemy.guard, bleed: c0.enemy.bleed};
    if (el) el.classList.add('busy');
    /* Lancer de barre : les dés sautent de la table au moment du clic */
    if (action.type === 'volley' && el) { RogueSfx.play('toss'); const all = [...el.querySelectorAll('.dnjdie')]; all.forEach(n => n.classList.remove('toss')); void el.offsetWidth; all.forEach((n, k) => { n.style.animationDelay = (k * 22) + 'ms'; n.classList.add('toss'); }); }
    hurry();
    await playback(out.events);
    busy = false; view = null;
    if (!el) return;
    el.classList.remove('busy');
    if (out.state.raid11 && RaidDice.over(out.state)) { draw(); await new Promise(done => setTimeout(done, 650)); if (st().combat === out.state) raidEnd(); return; }
    if (out.state.over) { draw(); if (out.state.over === 'win') await slainSeq(out.state); else await new Promise(done => setTimeout(done, 700)); if (st().combat === out.state) combatDone(); return; }
    draw();
    /* Nouveau tour : l'ennemi lance ses dés en premier (350 ms), les tiens suivent */
    hurry();
    if (foeRolled) rollFoe();
    if (action.type === 'volley') { const c2 = combat(); RogueSfx.play('reroll', 5); if (el && c2) settle = Date.now() + Math.min(900, tumbleAll([...el.querySelectorAll('.dnjdie')].map((n, k) => [n, k, c2.hand[k] && c2.hand[k].f]), rogueMs(160, S.settings), true) * .8); }
    if (saboNote) { const n = saboNote.die + 1; RogueSfx.play(saboNote.k === 'brulure' ? 'hurt' : 'drop');
      float('.dnjdicebox', saboNote.k === 'brulure' ? t(`Brûlure : ton dé n° ${n} te coûtera ${saboNote.dmg} PV si tu ne le relances pas`, `Burn: your die no. ${n} will cost you ${saboNote.dmg} HP unless you reroll it`) : t(`Malédiction : ton dé n° ${n} est une Face Vide ce tour`, `Curse: your die no. ${n} is a Void face this turn`), 'note wide'); saboNote = null; }
    /* Relances bonus du nouveau tour (Parade parfaite, Métronome, Calice) : on le montre, sinon on ne comprend pas pourquoi on en a 3 */
    if (pendingAp > 0) { RogueSfx.play('ap'); float('.dnjdicebox', '+' + pendingAp + ' ' + t(pendingAp > 1 ? 'Relances bonus' : 'Relance bonus', pendingAp > 1 ? 'bonus Rerolls' : 'bonus Reroll'), 'ap'); bump('.dnjdbtns', 'gain'); pendingAp = 0; }
    if (gustNote) { float('.dnjdicebox', t('Tempête : −1 Relance ce tour', 'Storm: −1 Reroll this turn'), 'note wide'); gustNote = false; }
    if (pactNote) { RogueSfx.play('bleed'); popRune('pacte', '+1 ' + t('Relance', 'Reroll'), 'add'); if (pactNote.cost) float('.dnjme', '−' + pactNote.cost + ' ' + t('PV', 'HP'), 'hurt'); pactNote = null; }
    if (frozenNote) { float('.dnjdicebox', t(`Gel : ton dé n° ${frozenNote} ne peut pas être relancé ce tour`, `Frost: your die no. ${frozenNote} cannot be rerolled this turn`), 'note wide'); frozenNote = null; }
  }
  /* v12.7.4 : chaque dé est un vrai cube 3D permanent (.dnjcube, 6 faces). La face avant (.dnjdiein) porte la face tirée ; les 5 autres portent
     les autres faces réelles de ce dé, dans l'ordre de sa liste : ce qu'on voit sur le dessus et le flanc est donc fidèle au dé (faces forgées comprises).
     Le lancer fait tourner ce même cube puis le ramène exactement à sa pose de repos : aucun échange d'élément à l'atterrissage. */
  /* v12.9 : les 6 faces du cube, chacune avec SA face de dé, SON Matériau et SON Sceau. f = la face montrée devant (elle peut différer de la
     face du dé : Malédiction, Huile de Miroir), s = le numéro de la face tirée. Hors combat, on lit la run. */
  function cubeFaces(k, f, s) {
    const c = combat(), r = run(), ctx = c && c.dice ? c : {dice: r && E.Dice.valid(r.dice) ? r.dice : r ? E.Dice.forDeck(r.deck) : [], fmats: E.Dice.grid(r && r.fmats, E.Dice.MATS, r && r.dice ? r.dice.length : 0), fseals: E.Dice.grid(r && r.fseals, E.Dice.SEALS, r && r.dice ? r.dice.length : 0), mats: (r && r.mats) || []};
    const list = (ctx.dice && ctx.dice[k]) || [], at = s != null && s >= 0 && s < list.length ? s : Math.max(0, list.indexOf(f)), sides = E.Dice.cubeSides(list, at);
    return sides.map((side, m) => { const face = m === 0 ? f : list[side] || f, mat = E.matAt(ctx, k, side), seal = (ctx.fseals && ctx.fseals[k] && ctx.fseals[k][side]) || null; return {f: face, mat, seal, key: face + '|' + (mat || '') + '|' + (seal || '')}; });
  }
  const sealDot = seal => seal ? `<em class="dnjsl" style="--sc:${E.Dice.SEALS[seal].color}"></em>` : '';
  const faceInner = x => faceHtml(x.f, 30) + sealDot(x.seal);
  const cubeHtml = (k, f, s) => cubeFaces(k, f, s).map((x, m) => m === 0 ? `<span class="dnjdiein c0${x.mat ? ' fm-' + x.mat : ''}" data-f="${x.key}">${faceInner(x)}</span>` : `<i class="c${m}${x.mat ? ' fm-' + x.mat : ''}" data-f="${x.key}">${faceInner(x)}</i>`).join('');
  /* Une face du cube ne redessine son image que si elle change : pas de travail inutile au départ du lancer */
  const setFace = (node, x, m) => { if (node && x && node.dataset.f !== x.key) { node.dataset.f = x.key; node.className = (m === 0 ? 'dnjdiein c0' : 'c' + m) + (x.mat ? ' fm-' + x.mat : ''); node.innerHTML = faceInner(x); } };
  const rollStep = () => rogueMs(45, S.settings), rollDur = () => Math.max(260, rogueMs(640, S.settings));
  /* Lance d'un coup tous les dés demandés : picks = [[nœud, rang, face finale], …]. Un seul recalcul de style pour toute la rangée, puis tout se joue
     sur le processeur graphique (transform uniquement). base = délai avant le premier dé. Renvoie la durée totale, pour attendre la fin du dernier dé. */
  /* keep : le dessin qui précède montre déjà la main finale (lancer du début de tour, Lancer de barre). Le liseré doré « dans la combinaison »
     est retiré pendant le roulé, puis rendu à l'atterrissage. Sans keep (Relance en cours de lecture), un redessin suit et s'en charge. */
  function tumbleAll(picks, base = 0, keep = false) {
    picks = picks.filter(p => p && p[0]);
    const dur = rollDur(), step = rollStep(), hot = keep ? picks.filter(([n]) => n.classList.contains('hot')).map(([n]) => n) : [];
    for (const [n] of picks) n.classList.remove('roll', 'hot', 'toss');
    if (picks.length) void picks[0][0].offsetWidth;
    picks.forEach(([n, k, final], order) => {
      const delay = base + order * step, cube = n.querySelector('.dnjcube'), dir = (k + order) % 2 ? -1 : 1, set = (key, v) => n.style.setProperty(key, v);
      /* petit saut : le cube ne monte pas jusqu'à la ligne de combinaison */
      set('--rdur', dur + 'ms'); set('--rz', (dir * (4 + Math.random() * 4)).toFixed(1) + 'deg'); set('--rh', -(7 + Math.round(Math.random() * 4)) + 'px'); set('--rx', ((2 - k) * (1 + Math.random())).toFixed(1) + 'px');
      /* le dé prend tout de suite la teinte et les faces de son nouvel état */
      if (final && E.Dice.FACES[final]) set('--fc', KIND_I[E.Dice.FACES[final].kind][1]);
      n.style.animationDelay = delay + 'ms';
      if (cube) { cube.classList.toggle('rev', dir < 0); cube.style.animationDelay = delay + 'ms'; if (final) { const c9 = combat(), side = c9 && c9.hand[k] ? c9.hand[k].s : null; cubeFaces(k, final, side).forEach((x, m) => setFace(cube.querySelector('.c' + m), x, m)); } }
      n.classList.add('roll');
      RogueSfx.play('land', k, (delay + dur * .58) / 1000);
    });
    const total = base + Math.max(0, picks.length - 1) * step + dur;
    if (hot.length) setTimeout(() => hot.forEach(n => { if (n.isConnected) n.classList.add('hot'); }), total);
    return total;
  }
  const tumble = (n, k, delay, final) => tumbleAll([[n, k, final]], delay);
  function rollFoe() { if (!el) return; el.querySelectorAll('.dnjedie').forEach((n, k) => { n.style.animationDelay = (k * 60) + 'ms'; n.classList.remove('roll'); void n.offsetWidth; n.classList.add('roll'); }); RogueSfx.play('tick'); }
  function moveRune(from, to) {
    const G = st(), list = G.combat && G.run.phase === 'combat' ? G.combat.runes : G.run.runes;
    if (from === to || from < 0 || to < 0 || to > list.length - 1) return;
    /* v12.10.5 : sur une case vide, la Rune s'y pose et rien d'autre ne bouge ; sur une autre Rune, les Runes entre les deux se décalent */
    const order = list.map((_, k) => k); if (!list[to]) { order[to] = from; order[from] = to; } else order.splice(to, 0, order.splice(from, 1)[0]);
    sel = -1;
    if (G.combat && G.run.phase === 'combat') doAct({type: 'reorder', order});
    else { G.run.runes = E.moveRune(G.run.runes, from, to); persist(); draw(); }
  }

  /* ---------- Affichage ---------- */
  const hpBar = (cur, max, tag, color) => `<span class="dnjbar ${tag}"><i data-rg-${tag} style="width:${Math.max(0, Math.min(100, cur / max * 100))}%"></i><b data-rg-${tag}t>${tag === 'ehp' ? R.fmt(cur) + ' / ' + R.fmt(max) : cur + ' / ' + max}</b></span>`;
  /* Bulles d'info : une vraie pop-up au-dessus de tout, qui ne décale rien. Un toucher n'importe où la ferme. */
  const tierList = tier => tier < 2 ? `<small>${t('Palier 1 : aucune règle en plus.', 'Tier 1: no extra rule.')}</small>`
    : `<em>${t(`Palier ${tier}`, `Tier ${tier}`)} · ${t(`+${Math.round((E.tierMods(tier).gold - 1) * 100)} % d’Or en combat`, `+${Math.round((E.tierMods(tier).gold - 1) * 100)}% Gold from fights`)}</em>${E.TIER_STEPS.slice(2, tier + 1).map(x => `<small>· ${name(x.text)}</small>`).join('')}`;
  function popHtml() {
    const r = run(), c = combat(), live = !!c && !!r && r.phase === 'combat';
    if (!tip || (!r && tip !== 'tier')) return '';
    const box = (title, color, body, action = '') => `<div class="dnjpop" data-rg="untip"><div class="dnjpopin" role="dialog" aria-label="${title.replace(/<[^>]+>/g, '')}"><b style="color:${color}">${title}</b>${body}<div class="dnjpopf">${action}<button class="dnjbtn" data-rg="untip">${t('Fermer', 'Close')}</button></div></div></div>`;
    if (tip === 'tier' && !r) { const G = st(), bm = G.biome || 'catacombes', pick = tierPick(bm);
      return box(t(`Palier ${pick}`, `Tier ${pick}`), '#e8b54a', `<div class="dnjtierinfo">${tierList(pick)}</div><small>${bm === 'random' ? t('Aléatoire : le Palier le plus haut que tu as ouvert dans les 4 Biomes.', 'Random: the highest tier you have opened in all 4 Biomes.') : t(`${tierOpen(bm)} Paliers sur ${E.TIER_MAX} ouverts dans ce Biome. Bats son Boss pour ouvrir le suivant. L’Or réel de fin de run monte de 5 % par Palier.`, `${tierOpen(bm)} of ${E.TIER_MAX} tiers open in this Biome. Beat its Boss to open the next one. End-of-run real Gold rises by 5% per tier.`)}</small>`); }
    if (!r) return '';
    if (tip === 'bio') { const b = E.BIOMES[r.biome] || E.BIOMES.catacombes;
      return box(esc(name(b.name)), BIO[r.biome][2], `<em>${t('Règle', 'Rule')} : ${esc(name(b.rule))}</em><small>${esc(name(b.desc))}</small>${b.lootText ? `<small>${esc(name(b.lootText))}</small>` : ''}<small>${t('Boss', 'Boss')} : <b>${esc(name(E.ENEMIES[r.map.boss].name))}</b> · ${t('Deck', 'Deck')} : <b>${esc(name((E.DECKS[r.deck] || E.DECKS.aventurier).name))}</b></small>${tierList(r.tier || 1)}`,
        (r.code ? `<button class="dnjbtn" data-rg="copyseed" data-code="${esc(r.code)}">Seed ${esc(r.code)} · ${t('Copier', 'Copy')}</button>` : '') + logBtns()); }
    if (tip === 'dice') { const D = E.Dice, BV = bagView(), dice = BV.dice, levels = live ? c.combos : r.combos || {};
      const faceMat = (k, side) => E.matAt(BV, k, side), faceSeal = (k, side) => (BV.fseals[k] && BV.fseals[k][side]) || null;
      const WHERE = {hand: [t('en jeu', 'in play'), '#f5b942'], pile: [t('pioche', 'draw pile'), '#7dd3fc'], disc: [t('défausse', 'discard'), '#8d95a3']};
      /* v12.15.3 : aide en 3 onglets courts (Tour, Combos et dés, Règles) : des étiquettes et des chiffres clés plutôt qu'un bloc de texte */
      const tabs = [['tour', t('Ton tour', 'Your turn')], ...(BV.bag ? [['sac', t('Sac', 'Bag')]] : []), ['combos', t('Combos', 'Combos')], ['regles', t('Règles', 'Rules')]], tab = tabs.some(x => x[0] === dtab) ? dtab : 'tour';
      const K = (txt, color) => `<i class="dnjk"${color ? ` style="--kc:${color}"` : ''}>${txt}</i>`;
      const row = (label, color, body) => `<div class="dnjkv"><b style="color:${color}">${label}</b><span>${body}</span></div>`;
      const ORDER_K = [['B', t('Bouclier', 'Shield')], ['S', t('Éclair', 'Bolt')], ['E', t('Épée', 'Sword')], ['P', t('Poison', 'Poison')], ['O', t('Or', 'Gold')]];
      const canMove = !live && BV.bag && r && E.bagRun(r) && !(r.pending && r.pending.fp);
      const dieRow = (d, n) => `<span class="${BV.where[n] ? 'w-' + BV.where[n] : ''}"><b>${n + 1}</b><em class="dnjdkind" style="color:${D.TYPES[(BV.kinds && BV.kinds[n]) || 'classique'].color}">${esc(typeShort((BV.kinds && BV.kinds[n]) || 'classique'))}</em>${d.map((f, side) => { const mat = faceMat(n, side), seal = faceSeal(n, side); return `<i class="${mat ? 'm-' + mat : ''}" title="${esc(name(D.FACES[f].name))}${mat ? ', ' + matName(mat) : ''}${seal ? ', ' + esc(name(D.SEALS[seal].name)) : ''}">${faceHtml(f, 17)}${sealDot(seal)}</i>`; }).join('')}${canMove ? `<span class="dnjmv"><button data-rg="diemove" data-k="${n}" data-d="-1" ${n === 0 ? 'disabled' : ''} aria-label="${t('Monter le dé', 'Move die up')} ${n + 1}">${i('up', 14)}</button><button data-rg="diemove" data-k="${n}" data-d="1" ${n === dice.length - 1 ? 'disabled' : ''} aria-label="${t('Descendre le dé', 'Move die down')} ${n + 1}">${i('down', 14)}</button></span>` : ''}</span>`;
      const grouped = live && c.bag, GRP = [['hand', t('En main', 'In hand'), '#f5b942', t('les 5 dés que tu joues ce tour', 'the 5 dice you play this turn')], ['pile', t('Pioche', 'Draw pile'), '#7dd3fc', t('ils sortiront aux prochains tours', 'they come out over the next turns')], ['disc', t('Défausse', 'Discard'), '#a8b0bd', t('déjà joués ; ils reviennent quand la pioche est vide', 'already played; they return when the draw pile is empty')]];
      /* 12.86.0 : dans un sac, chaque dé est un cube (sa face du moment s'il est en main, sinon sa face la plus fréquente) ; on le touche pour voir ses 6 faces. La Défausse n'apparaît qu'avec 10 dés ou plus : en dessous elle est toujours vide quand on la regarde. */
      const cubeFace = (d, n) => { if (live && c.bag) { const k = (c.slots || []).indexOf(n); if (k >= 0 && c.hand && c.hand[k]) return c.hand[k].f; } const cnt = {}; let best = d[0]; d.forEach(f => { cnt[f] = (cnt[f] || 0) + 1; if (cnt[f] > cnt[best]) best = f; }); return best; };
      const kindOf = n => (BV.kinds && BV.kinds[n]) || 'classique';
      const dieCube = (d, n) => `<span class="dnjdcube${BV.where[n] ? ' w-' + BV.where[n] : ''}${bagSel === n ? ' on' : ''}" data-rg="bagdie" data-k="${n}" role="button" tabindex="0" aria-expanded="${bagSel === n}" style="--tc:${D.TYPES[kindOf(n)].color}" aria-label="${t('Dé', 'Die')} ${n + 1}, ${esc(typeShort(kindOf(n)))} : ${t('touche pour voir ses 6 faces', 'tap to see its 6 faces')}"><b>${n + 1}</b><u>${faceHtml(cubeFace(d, n), 34)}</u><em class="dnjdkind">${esc(typeShort(kindOf(n)))}</em></span>`;
      const dieDetail = n => `<div class="dnjddet" data-det="${n}"${bagSel === n ? '' : ' hidden'} style="--tc:${D.TYPES[kindOf(n)].color}"><strong>${t('Dé', 'Die')} ${n + 1} · ${esc(typeShort(kindOf(n)))}</strong><small>${t('Ses 6 faces : une seule sort à chaque lancer.', 'Its 6 faces: only one comes up on each roll.')}</small>${dieRow(dice[n], n)}</div>`;
      const cubes = list => list.map(n => dieCube(dice[n], n)).join('') + list.map(dieDetail).join('');
      const showDisc = grouped && (dice.length >= 10 || BV.disc > 0);
      const diceList = !BV.bag ? `<div class="dnjdlist">${dice.map(dieRow).join('')}</div>`
        : `<div class="dnjdlist cubes">${grouped ? GRP.filter(g => g[0] !== 'disc' || showDisc).map(([w, label, color, sub]) => { const list = dice.map((_, n) => n).filter(n => BV.where[n] === w); return `<div class="dnjdgrp" style="--gc:${color}"><strong>${label}</strong><u>${list.length}</u><small>${sub}</small></div>${cubes(list) || `<small class="dnjdnone">${t('Aucun dé', 'No dice')}</small>`}`; }).join('') : cubes(dice.map((_, n) => n))}</div>`;
      let body = '';
      if (tab === 'sac') body = `${diceList}${row(t('Ton sac', 'Your bag'), '#e0b458', `${K(t(`${dice.length} dés`, `${dice.length} dice`), '#e0b458')} ${t(`À chaque tour tu en piges ${D.DICE}. Les dés joués vont à la défausse ; quand la pioche est vide, ils reviennent tous dedans, mélangés. Touche un dé pour voir ses 6 faces.`, `Each turn you draw ${D.DICE}. Played dice go to the discard; when the draw pile is empty, they all go back in, shuffled. Tap a die to see its 6 faces.`)}`)}${row(t('Ordre', 'Order'), '#c9cfd9', canMove ? t('Les dés pigés se rangent dans l’ordre du sac : le dé n° 1 est toujours le plus à gauche quand il sort. Utile pour les Runes qui visent une position. Range-les avec les flèches.', 'Drawn dice line up in bag order: die no. 1 is always the leftmost when it comes out. Handy for Runes that target a position. Reorder them with the arrows.') : t('Les dés pigés se rangent dans l’ordre du sac. Tu peux changer cet ordre hors combat.', 'Drawn dice line up in bag order. You can change that order outside a fight.'))}`;
      else if (tab === 'tour') body = `<div class="dnjsteps">
          <span><em>1</em><b>${t('Lancer', 'Roll')}</b><small>${BV.bag ? t(`5 dés pigés sur ${dice.length}`, `5 dice drawn of ${dice.length}`) : t('5 dés', '5 dice')}</small></span>
          <span><em>2</em><b>${t('Garder', 'Keep')}</b><small>${t('touche un dé', 'tap a die')} · ${(n => K(t(`${n} Relance${n > 1 ? 's' : ''}`, `${n} Reroll${n === 1 ? '' : 's'}`)))(live ? E.available(c).rollsMax : D.ROLLS - (r && r.vet ? E.TUNE.vetRoll : 0))}</small></span>
          <span><em>3</em><b>${t('Lancer la barre', 'Launch the bar')}</b><small>${t('tout s’applique', 'it all resolves')}</small></span></div>
        <div class="dnjorder" aria-label="${t('Ordre des faces', 'Face order')}">${ORDER_K.map(([k, label]) => `<span style="--fc:${KIND_I[k][1]}">${i(KIND_I[k][0], 14)}<small>${label}</small></span>`).join(`<i>${i('right', 12)}</i>`)}</div>
        ${row(t('Épée', 'Sword'), KIND_I.E[1], t('Une Attaque de base : tes Runes jouent de gauche à droite.', 'One Basic attack: your Runes fire left to right.'))}
        ${row(t('Bouclier', 'Shield'), KIND_I.B[1], t('Une Parade.', 'One Parry.'))}
        ${row(t('Éclair', 'Bolt'), KIND_I.S[1], t(`Ne frappe pas : chaque Éclair joué remplit ta jauge de Compétence, et la jauge se garde d’un tour à l’autre. Encaisser un gros coup la remplit aussi. À ${E.TUNE.dice.skillAt}, le bouton étoile s’allume : lance ta Compétence quand tu veux, avant tes dés.`, `Does not hit: each Bolt you play fills your Skill gauge, and the gauge carries over from turn to turn. Taking a big hit fills it too. At ${E.TUNE.dice.skillAt}, the star button lights up: fire your Skill whenever you like, before your dice.`))}
        ${row(t('Soin', 'Heal'), KIND_I.H[1], t(`Rend ${Math.round(E.FAM.heal * 100)} % de tes PV max. Avec un familier debout, touche le bouton Soin sous tes dés pour choisir qui le reçoit.`, `Restores ${Math.round(E.FAM.heal * 100)}% of your max HP. With a familiar standing, tap the Heal button under your dice to choose who gets it.`))}
        ${row(t('Sbires', 'Minions'), '#ffd66b', t('Certains ennemis viennent avec des sbires. Chaque sbire te frappe à la fin du tour tant qu’il est debout. Touche un ennemi pour le viser : tes coups vont sur lui. Le chef mort, le combat est gagné.', 'Some enemies bring minions. Each minion hits you at the end of the turn while it stands. Tap an enemy to target it: your hits land on it. Kill the leader and the fight is won.'))}
        ${r && r.fam ? row(t('Familier', 'Familiar'), KIND_I.F[1], t('Il a ses PV et prend une part des coups à ta place. Son bouton de posture : À côté, Devant (il encaisse plus, n’agit pas), Derrière (il n’encaisse rien, agit plus vite). Faces de son dé : Morsure, Ordre, Garde.', 'It has its own HP and takes a share of the hits for you. Its stance button: Beside, In front (takes more, does not act), Behind (takes nothing, acts faster). Faces of its die: Bite, Command, Guard.')) : ''}
        ${E.FORCE.max > 0 ? row(t('Relance forcée', 'Forced reroll'), '#fca5a5', `${t('À 0 Relance', 'At 0 Rerolls')} : ${K(`−${Math.round(E.FORCE.cost * 100)} % ${t('PV max', 'max HP')}`, '#fca5a5')} ${K(t(`${E.FORCE.max} fois par tour`, `${E.FORCE.max} per turn`))} ${t('jamais en dessous de 1 PV', 'never below 1 HP')}`) : ''}
        ${row(t('Potions', 'Potions'), '#ffc857', t(`Ta ceinture porte ${E.POTION_SLOTS} potions. Pleine : remplace-en une, ou prends +${E.POTION_CASH} Or.`, `Your belt holds ${E.POTION_SLOTS} potions. When full: replace one, or take +${E.POTION_CASH} Gold.`))}
        <small class="dnjwhy">${t(`Arme (${name(E.WEAPONS[r.player.weapon].name)}) : prête, ta 1re Épée devient l’Attaque d’arme. Bloque tout un tour ennemi après une Parade (Parade parfaite) et elle se recharge tout de suite. Compétence (${name(E.SKILLS[r.player.classKey].name)}) : ${E.TUNE.dice.skillAt} Éclairs dans la jauge, puis le bouton étoile.`, `Weapon (${name(E.WEAPONS[r.player.weapon].name)}): when ready, your 1st Sword becomes the Weapon attack. Block a whole enemy turn after a Parry (Perfect Parry) and it recharges at once. Skill (${name(E.SKILLS[r.player.classKey].name)}): ${E.TUNE.dice.skillAt} Bolts in the gauge, then the star button.`)}</small>`;
      else if (tab === 'combos') body = `<div class="dnjcombos">${D.ORDER.map(id => `<span><b>${esc(name(D.COMBOS[id].name))} <i>${t('Niv.', 'Lv.')} ${D.levelOf(levels, id)}</i></b><em>×${num(D.multOf(levels, id))}</em><small>${esc(comboText(id, levels))}</small></span>`).join('')}</div>
        ${BV.bag ? '' : diceList}
        ${[...new Set(dice.flatMap((d, n) => d.map((_, side) => faceMat(n, side))).filter(Boolean))].map(mat => row(esc(matName(mat)), MAT_UI[mat][0], esc(name(MAT_FACE[mat])))).join('')}
        ${[...new Set(dice.flatMap((d, n) => d.map((_, side) => faceSeal(n, side))).filter(Boolean))].map(seal => row(esc(name(D.SEALS[seal].name)), D.SEALS[seal].color, esc(name(D.SEALS[seal].desc)))).join('')}
        ${[...new Set(dice.flat())].filter(f => !['epee', 'bouclier', 'surcharge', 'or', 'poison'].includes(f)).map(f => row(esc(name(D.FACES[f].name)), KIND_I[D.FACES[f].kind][1], esc(name(D.FACES[f].desc)))).join('')}`;
      else body = `${row(t('Dés de l’ennemi', 'Enemy dice'), '#ff8080', t(`Il lance ses ${E.Dice.DICE} dés avant toi. Faces de 1 à 3 points, mêmes combinaisons que toi : Paire, Double Paire, Brelan, Full, Carré, Quinte. Touche un dé pour le lire.`, `It rolls its ${E.Dice.DICE} dice before you. Faces worth 1 to 3 pips, same combinations as yours: Pair, Two pairs, Three of a kind, Full house, Four of a kind, Five of a kind. Tap a die to read it.`))}
        ${row(t('Sceau d’Entrave', 'Binding seal'), '#cbd5e1', t('Brise un dé ennemi : sa combinaison peut sauter.', 'Breaks an enemy die: its combination can fall apart.'))}
        ${row(t('Sabotages', 'Sabotage'), '#c4b5fd', `${t('Élites, Gardiens et Boss visent un de tes dés, et frappent un peu moins fort ce tour-là.', 'Elites, Guardians and Bosses target one of your dice, and hit a bit softer that turn.')}<span class="dnjks">${K(t('Gel', 'Frost'), '#7dd3fc')}${t('bloqué sur sa face', 'stuck on its face')}</span><span class="dnjks">${K(t('Brûlure', 'Burn'), '#fb923c')}${t('PV perdus, sauf si tu le relances', 'HP lost unless you reroll it')}</span><span class="dnjks">${K(t('Malédiction', 'Curse'), '#a78bfa')}${t('Face Vide ce tour', 'Void face this turn')}</span>`)}
        ${row(t('Matériaux', 'Materials'), '#e0b458', `${t('Trempe de Dé : sur 2 faces, pour la run.', 'Die Tempering: on 2 faces, for the run.')}<span class="dnjks">${K(matName('verre'), MAT_UI.verre[0])}×2 · ${t('15 % de casse', '15% to shatter')}</span><span class="dnjks">${K(matName('acier'), MAT_UI.acier[0])}+15 ${t('Bouclier si verrouillé', 'Shield if locked')}</span><span class="dnjks">${K(matName('lourd'), MAT_UI.lourd[0])}+50 % · ${t('pas de relance', 'no reroll')}</span>`)}
        ${row(t('Sceaux de face', 'Face Seals'), '#ef4444', `${t('Un par face, avec un Matériau.', 'One per face, with a Material.')}<span class="dnjks">${K(t('Rouge', 'Red'), '#ef4444')}${t('1 déclenchement de plus', '1 more trigger')}</span><span class="dnjks">${K(t('Or', 'Gold'), '#ffc857')}+4 ${t('Or', 'Gold')}</span><span class="dnjks">${K(t('Violet', 'Purple'), '#c084fc')}${t('1 Arcane par combat', '1 Arcanum per fight')}</span>`)}
        ${row(t('Faces spéciales', 'Special faces'), '#c4b5fd', `<span class="dnjks">${K(name(D.FACES.echo.name), '#c4b5fd')}${t('copie le dé à gauche', 'copies the die to its left')}</span><span class="dnjks">${K(name(D.FACES.croissance.name), '#ef6b6b')}+6 ${t('par fois jouée', 'each time played')}</span><span class="dnjks">${K(name(D.FACES.berserk.name), '#ef6b6b')}×2,5 · −5 % ${t('PV', 'HP')}</span>`)}`;
      return box(t('Dés Runiques', 'Runic Dice'), '#eef0f3', `<div class="dnjdtabs" role="tablist">${tabs.map(([k, label]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-rg="dtab" data-k="${k}" aria-selected="${tab === k}">${label}</button>`).join('')}</div><div class="dnjdhelp">${body}</div>`); }
    if (tip === 'help') { const K = (txt, color) => `<i class="dnjk"${color ? ` style="--kc:${color}"` : ''}>${txt}</i>`, row = (label, color, body) => `<div class="dnjkv"><b style="color:${color}">${label}</b><span>${body}</span></div>`;
      return box(t('Comment marchent les Runes', 'How Runes work'), '#eef0f3', `<div class="dnjdhelp">
       ${row(t('Ordre', 'Order'), '#e8b54a', `${K(t('de gauche à droite', 'left to right'))} ${t('à chaque coup. Un « + » placé avant un « × » est multiplié aussi.', 'on every hit. A “+” placed before a “×” gets multiplied too.')}`)}
       ${row(t('Gestes', 'Moves'), '#cbd5e1', t('Glisse une Rune pour changer l’ordre, touche-la pour la lire.', 'Drag a Rune to reorder, tap it to read it.'))}
       ${row(t('Emballement', 'Momentum'), '#ffb86b', `${K(`+${Math.round(E.TUNE.dice.chain * 100)} %`, '#ffb86b')} ${t('par coup dans un même Lancer, cumulé.', 'per hit within one Launch, compounding.')}`)}
       ${row(t('Arcanes', 'Arcana'), ARC_C, t('Cartes à usage unique, en Boutique. Effet immédiat.', 'Single-use cards from the Shop. Instant effect.'))}
       ${row(t('Chartes', 'Charters'), CHA_C, t('Après une Élite ou un Gardien : changent toutes les Boutiques suivantes.', 'After an Elite or a Guardian: they change every Shop that follows.'))}
       ${row(t('Éditions', 'Editions'), '#e8b54a', ['or', 'prisme', 'neg'].map(ed => `<span class="dnjks">${K(name(R.EDITIONS[ed].name), ED_C[ed])}${esc(edText(ed))}</span>`).join(''))}</div>`); }
    if (tip === 'fam' && live) {
      const f = E.preview(c).familiar; if (!f) return '';
      const what = f.kind === 'damage' ? t(`Il frappe : ${f.dmg} dégâts.`, `It strikes: ${f.dmg} damage.`) : f.kind === 'heal' ? t(`Il te soigne de ${f.heal} PV.`, `It heals you for ${f.heal} HP.`) : t('Il brise toute la Garde ennemie.', 'It breaks all enemy Guard.');
      const more = c.famMax ? `<small><b>${t('PV', 'HP')} ${c.famHp}/${c.famMax}</b> · ${t('Il prend à ta place une part de ce qui passe ton Bouclier. À 0 PV il est K.-O. jusqu’à la fin du combat, puis revient à la moitié de ses PV. Plus il a de PV, plus il frappe fort.', 'It takes for you a share of what gets past your Shield. At 0 HP it is down until the end of the fight, then comes back at half HP. The more HP it has, the harder it hits.')}</small><small><b>${t('Postures', 'Stances')}</b> (${t('touche le bouton pour changer', 'tap the button to switch')}) : <b>${t('À côté', 'Beside')}</b> ${t(`il prend ${Math.round(E.FAM.guard.side * 100)} % et agit normalement`, `takes ${Math.round(E.FAM.guard.side * 100)}% and acts as usual`)} · <b>${t('Devant', 'In front')}</b> ${t(`il prend ${Math.round(E.FAM.guard.front * 100)} % mais n’agit pas`, `takes ${Math.round(E.FAM.guard.front * 100)}% but does not act`)} · <b>${t('Derrière', 'Behind')}</b> ${t('il ne prend rien et agit 2 fois plus vite', 'takes nothing and acts twice as fast')}.</small>` : '';
      return box(`${t('Ton familier', 'Your familiar')} · ${f.charges}/${f.need}`, '#d8b4fe', `<small>${what}</small><small>${t(`Chaque Attaque de base donne 1 point. À ${f.need} points (ou tous les ${f.every} tours), il agit à la fin de ton tour.`, `Each Basic attack gives 1 point. At ${f.need} points (or every ${f.every} turns), it acts at the end of your turn.`)}</small>${more}`);
    }
    if (tip === 'hex' && live && (c.curse || c.affix)) { const d = c.curse ? E.CURSES[c.curse] : E.AFFIXES[c.affix]; return box(`${c.curse ? t('Malédiction de Boss', 'Boss Curse') : t('Affixe d’Élite', 'Elite Affix')} · ${esc(name(d.name))}`, '#c084fc', `<small>${esc(name(d.desc))}</small>${c.curse2 ? `<small><b>${esc(name(E.CURSES[c.curse2].name))}</b> : ${esc(name(E.CURSES[c.curse2].desc))}</small>` : ''}${c.curse ? `<small>${t('La Rune légendaire Briseur de Sceaux annule les Malédictions.', 'The legendary Sealbreaker Rune cancels Curses.')}</small>` : ''}`); }
    if (tip && tip.startsWith('nz:')) { const n = M.node(run().map, tip.slice(3)), d = n && (n.curse ? E.CURSES[n.curse] : E.AFFIXES[n.affix]); if (d) return box(`${esc(name(E.ENEMIES[n.enemy].name))} · ${esc(name(d.name))}`, '#c084fc', `<small><b>${n.curse ? t('Malédiction de Boss', 'Boss Curse') : t('Affixe d’Élite', 'Elite Affix')}</b> : ${esc(name(d.desc))}</small>${n.curse2 && E.CURSES[n.curse2] ? `<small><b>${t('2e Malédiction', '2nd Curse')} · ${esc(name(E.CURSES[n.curse2].name))}</b> : ${esc(name(E.CURSES[n.curse2].desc))}</small>` : ''}<small>${esc(name(E.ENEMIES[n.enemy].passive.name))} : ${esc(name(E.ENEMIES[n.enemy].passive.desc))}</small>`); }
    if (tip === 'foe' && live) { const d = E.ENEMIES[c.enemy.id]; return box(`${esc(name(d.name))} · ${esc(name(d.passive.name))}`, TIER[c.enemy.tier] === '#7c8798' ? '#cbd5e1' : TIER[c.enemy.tier], `${c.curse || c.affix ? `<small style="color:#e9d5ff"><b>${c.curse ? t('Malédiction', 'Curse') : t('Affixe', 'Affix')} · ${esc(name((c.curse ? E.CURSES[c.curse] : E.AFFIXES[c.affix]).name))}</b> : ${esc(name((c.curse ? E.CURSES[c.curse] : E.AFFIXES[c.affix]).desc))}</small>` : ''}${c.sealBreak ? `<small style="color:#fde68a"><b>${t('Briseur de Sceaux : ce pouvoir est éteint pour ce combat, et l’ennemi ne sabote pas tes dés.', 'Sealbreaker: this power is off for this fight, and the enemy does not sabotage your dice.')}</b></small>` : ''}<small${c.sealBreak ? ' style="opacity:.5;text-decoration:line-through"' : ''}>${esc(name(d.passive.desc))}</small>${`<small>${t(`Fureur : après le tour ${E.TUNE.furyFrom + (c.enemy.tier === 'mob' ? E.TUNE.furyMob : 0)}, il frappe ${Math.round(E.TUNE.fury * 100)} % plus fort à chaque tour. Après ${E.TUNE.furyPierceDelay} tours de Fureur, ${Math.round(E.TUNE.furyPierce * 100)} % de ses dégâts de plus traversent ton Bouclier à chaque tour (${Math.round(E.TUNE.furyPierceMax * 100)} % au maximum).`, `Fury: after turn ${E.TUNE.furyFrom + (c.enemy.tier === 'mob' ? E.TUNE.furyMob : 0)}, it hits ${Math.round(E.TUNE.fury * 100)}% harder every turn. After ${E.TUNE.furyPierceDelay} turns of Fury, ${Math.round(E.TUNE.furyPierce * 100)}% more of its damage goes through your Shield each turn (${Math.round(E.TUNE.furyPierceMax * 100)}% at most).`)}</small>`}`); }
    if (/^e\d$/.test(tip)) { if (!live) return ''; const d = E.enemyDice(c)[+tip[1]]; if (!d) return ''; const [title, body] = foeText(c, d);
      return box(esc(title), FOE_I[d.k][1], `<small>${esc(body)}</small>${d.x ? `<small style="color:#cbd5e1">${t('Brisé par ton Sceau d’Entrave : il ne fait rien ce tour.', 'Broken by your Binding seal: it does nothing this turn.')}</small>` : ''}${d.done ? `<small style="color:#cbd5e1">${t('Ce sabotage ne fait plus effet.', 'This sabotage no longer applies.')}</small>` : ''}${E.SABOTAGE.kinds.includes(d.k) && E.intentView(c).soft ? `<small>${t(`Il y consacre un dé : son attaque de ce tour est ${Math.round(E.SABOTAGE.cost * 100)} % plus faible.`, `It spends a die on this: its attack this turn is ${Math.round(E.SABOTAGE.cost * 100)}% weaker.`)}</small>` : ''}${foeMods(c, d)}`); }
    const shop = r.phase === 'shop' && r.pending && r.pending.shop;
    const buyBtn = (it, act, k) => it.sold ? '' : `<button class="dnjbtn primary" data-rg="${act}" ${k == null ? '' : `data-k="${k}"`} ${E.poor(r, it.price) ? 'disabled' : ''}>${E.poor(r, it.price) ? t(`Il te manque ${it.price - r.gold} Or`, `You need ${it.price - r.gold} more Gold`) : t(`Acheter · ${it.price} Or`, `Buy · ${it.price} Gold`)}</button>`;
    const head = (tile, lines) => `<div class="dnjpoph">${tile}<span>${lines}</span></div>`;
    if (shop && tip[0] === 'b') { const k = +tip.slice(1), it = shop.items[k]; if (!it) return ''; const x = {id: it.id, ...(it.ed ? {ed: it.ed} : {})}, d = R.get(it.id);
      return box(esc(runeName(x)), RAR[d.rarity][2], head(runeTile(x), `<em>${name(RAR[d.rarity])}</em><small>${esc(runeText(x))}</small>`) + edLine(x), buyBtn(it, 'buy', k)); }
    if (shop && tip[0] === 'c') { const k = +tip.slice(1), it = (shop.scrolls || [])[k]; if (!it) return ''; const lv = ((r.mastery || {})[it.id] || 0) + 1;
      return box(esc(name(E.MASTERY[it.id].name)), ACT_I[it.id][1], head(scrollTile(it.id), `<em>${it.sold ? t(`Niv. ${lv}`, `Lv. ${lv}`) : t(`Niv. ${lv} → ${lv + 1}`, `Lv. ${lv} → ${lv + 1}`)}</em><small>${esc(name(E.MASTERY[it.id].desc))}</small>`) + `<small>${t('Pour toute la run, Niv. 5 au plus.', 'For the whole run, Lv. 5 at most.')}</small>`, buyBtn(it, 'buyscroll', k)); }
    if (shop && tip[0] === 'q') { const k = +tip.slice(1), it = (shop.potions || [])[k]; if (!it) return '';
      return box(esc(name(E.POTIONS[it.id].name)), POT_C[it.id], head(potBtn(it.id), `<small>${esc(name(E.POTIONS[it.id].desc))}</small>`) + `<small>${t('3 à ta ceinture au maximum. Si elle est pleine, tu choisis laquelle remplacer. Boire est gratuit en combat.', '3 on your belt at most. If it is full, you pick which one to replace. Drinking is free in a fight.')}</small>`, buyBtn(it, 'buypotion', k)); }
    if (shop && tip === 'z' && shop.seal) { const it = shop.seal, poor = E.poor(r, it.price), list = r.runes.map((x, k) => [x, k]).filter(([x]) => x && !x.ed);
      return box(`${t('Scellé d’Édition', 'Edition seal')} ${name(R.EDITIONS[it.ed].name)}`, ED_C[it.ed], head(sealTile(it.ed), `<small>${esc(edText(it.ed))}</small>`) + (it.ed === 'neg' ? `<small style="color:#ff8a8a"><b>${t(`Contrepartie : −${Math.round(E.SHOP.negCost * 100)} % de PV max pour toute la run.`, `Cost: −${Math.round(E.SHOP.negCost * 100)}% max HP for the whole run.`)}</b></small>` : '') + (it.sold ? '' : `<small>${poor ? t(`Il te manque ${it.price - r.gold} Or (prix : ${it.price}).`, `You need ${it.price - r.gold} more Gold (price: ${it.price}).`) : list.length ? t(`Choisis la Rune qui reçoit l’Édition, pour ${it.price} Or :`, `Pick the Rune that gets the Edition, for ${it.price} Gold:`) : t('Aucune de tes Runes ne peut le recevoir : elles ont déjà une Édition, ou ta barre est vide.', 'None of your Runes can take it: they already have an Edition, or your bar is empty.')}</small>
        ${poor ? '' : `<div class="dnjsealpick">${list.map(([x, k]) => `<button data-rg="buyseal" data-k="${k}" aria-label="${esc(runeName(x))}">${runeTile(x)}</button>`).join('')}</div>`}`)); }
    if (shop && tip[0] === 'k' && (shop.arcana || [])[+tip.slice(1)]) { const k = +tip.slice(1), it = shop.arcana[k], def = E.ARCANA[it.id], poor = E.poor(r, it.price), room = E.arcanaOf(r).includes(null);
      const body = head(arcTile(it.id), `<small>${esc(name(ARC_TEXT[it.id]).replace('#', def.cap || ''))}</small>`) + `<small>${t('Carte à usage unique. Range-la dans un de tes 2 emplacements d’Arcanes pour plus tard (Boutique ou Feu de camp), ou utilise-la tout de suite.', 'Single-use card. Store it in one of your 2 Arcana slots for later (Shop or Campfire), or use it right away.')}</small>`
        + (it.sold ? '' : poor ? `<small>${t(`Il te manque ${it.price - r.gold} Or (prix : ${it.price}).`, `You need ${it.price - r.gold} more Gold (price: ${it.price}).`)}</small>` : '');
      const acts = it.sold || poor ? '' : `<button class="dnjbtn primary" data-rg="buyarcuse" data-k="${k}">${t(`Utiliser · ${it.price} Or`, `Use · ${it.price} Gold`)}</button><button class="dnjbtn" data-rg="buyarc" data-k="${k}" ${room ? '' : 'disabled'}>${room ? t(`Ranger · ${it.price} Or`, `Store · ${it.price} Gold`) : t('Emplacements pleins', 'Slots full')}</button>`;
      return box(esc(name(def.name)), ARC_C, body, acts); }
    /* Arcane rangé (j0, j1) ou copie Négative (jn0, jn1…) */
    if (r && tip[0] === 'j') { const neg = tip[1] === 'n', k = +tip.slice(neg ? 2 : 1), id = neg ? (r.arcanaNeg || [])[k] : E.arcanaOf(r)[k], def = E.ARCANA[id], can = r.phase === 'shop' || r.phase === 'camp';
      if (def) return box(esc(name(def.name)) + (neg ? ' · ' + t('copie Négative', 'Negative copy') : ''), ARC_C, head(arcTile(id), `<small>${esc(name(ARC_TEXT[id]).replace('#', def.cap || ''))}</small>`) + `<small>${can ? t('Carte à usage unique.', 'Single-use card.') : t('Tu pourras l’utiliser en Boutique ou au Feu de camp.', 'You can use it in the Shop or at the Campfire.')}</small>`,
        can ? `<button class="dnjbtn primary" data-rg="usearc" data-k="${k}" ${neg ? 'data-neg="1"' : ''}>${def.face ? t('Choisir la face', 'Pick the face') : t('Utiliser', 'Use')}</button>` : ''); }
    if (shop && tip === 'y' && shop.fseal) { const it = shop.fseal, def = E.Dice.SEALS[it.id], poor = E.poor(r, it.price);
      return box(esc(name(def.name)), def.color, head(fsealTile(it.id), `<small>${esc(name(def.desc))}</small>`) + `<small>${t('Sceau de face : il se pose sur une seule face d’un de tes dés, pour toute la run, et se cumule avec un Matériau.', 'Face Seal: it goes on a single face of one of your dice, for the whole run, and stacks with a Material.')}</small>`,
        it.sold ? '' : `<button class="dnjbtn primary" data-rg="buyfseal" ${poor ? 'disabled' : ''}>${poor ? t(`Il te manque ${it.price - r.gold} Or`, `You need ${it.price - r.gold} more Gold`) : t(`Choisir la face · ${it.price} Or`, `Pick the face · ${it.price} Gold`)}</button>`); }
    if (shop && tip === 'd' && shop.die) { const it = shop.die, T = E.Dice.TYPES[it.id], poor = E.poor(r, it.price), n = (r.dice || []).length, fullBag = n >= E.Dice.BAG_MAX;
      return box(esc(name(T.name)), T.color, head(dieTile(it.id), `${dieFaces(T.faces, 22)}<small>${esc(name(T.desc))}</small>`) + `<small>${t(`Un dé de plus dans ton sac (${n} dés, ${E.Dice.BAG_MAX} au plus). Tu piges toujours 5 dés par tour.`, `One more die in your bag (${n} dice, ${E.Dice.BAG_MAX} at most). You still draw 5 dice a turn.`)}</small>`,
        it.sold ? '' : `<button class="dnjbtn primary" data-rg="buydie" ${poor || fullBag ? 'disabled' : ''}>${fullBag ? t('Sac plein', 'Bag full') : poor ? t(`Il te manque ${it.price - r.gold} Or`, `You need ${it.price - r.gold} more Gold`) : t(`Ajouter au sac · ${it.price} Or`, `Add to bag · ${it.price} Gold`)}</button>`); }
    if (shop && tip === 'h' && shop.charter) { const it = shop.charter, def = E.CHARTERS[it.id];
      return box(esc(name(def.name)), CHA_C, head(chaTile(it.id), `<small>${esc(name(CHA_TEXT[it.id]))}</small>`) + `<small>${t('Charte de Marché : elle vaut dès maintenant et pour toutes les Boutiques de la run. Elle ne prend pas de place.', 'Market Charter: it applies from now on and to every Shop of the run. It takes no slot.')}</small>`, buyBtn(it, 'buycharter')); }
    if (shop && tip === 'x' && shop.relic) { const it = shop.relic;
      return box(esc(name(E.RELICS[it.id].name)), REL_I[it.id][1], head(relBtn(it.id), `<small>${esc(name(E.RELICS[it.id].desc))}</small>`) + `<small>${t('Un bonus pour toute la run, sans prendre de place dans ta barre de Runes.', 'A bonus for the whole run, without taking a Rune slot.')}</small>`, buyBtn(it, 'buyrelic')); }
    if (tip[0] === 'p') {
      const k = +tip.slice(1), id = (live ? c.potions : r.potions || [])[k], d = E.POTIONS[id]; if (!d) return '';
      return box(esc(name(d.name)), POT_C[id], `<small>${esc(name(d.desc))}</small><small>${live ? t('Gratuit : ne coûte aucune Relance.', 'Free: costs no Reroll.') : t('Utilisable pendant un combat.', 'Usable during a fight.')}</small>`, live ? `<button class="dnjbtn primary" data-rg="drink" data-k="${k}">${d.target ? t('Utiliser', 'Use') : t('Boire', 'Drink')}</button>` : '');
    }
    if (tip[0] === 'r') { const d = E.RELICS[tip.slice(1)]; if (!d) return ''; return box(esc(name(d.name)), REL_I[tip.slice(1)][1], head(relBtn(tip.slice(1)), `${d.boss ? `<em>${t('Relique de Boss', 'Boss Relic')}</em>` : ''}<small>${esc(name(d.desc))}</small>`),
      shop && E.relicValue(tip.slice(1)) ? `<button class="dnjbtn sellb" data-rg="sellrelic" data-id="${tip.slice(1)}">${t(`Vendre · +${E.relicValue(tip.slice(1))} Or`, `Sell · +${E.relicValue(tip.slice(1))} Gold`)}</button>` : ''); }
    if (tip[0] === 'n') { const x = (live ? c.runes : r.runes)[+tip.slice(1)]; if (!x) return ''; const d = R.get(x.id);
      return box(esc(runeName(x)), RAR[d.rarity][2], `<em>${name(RAR[d.rarity])}</em><small>${esc(runeText(x))}</small>${statLine(x)}${edLine(x)}${x.off ? `<small style="color:#ff8a8a">${x.stone ? t('Changée en pierre pour ce tour : elle ne se déclenche pas.', 'Turned to stone this turn: it does not trigger.') : t('Éteinte pour ce tour.', 'Switched off this turn.')}</small>` : ''}`,
        shop && !x.et ? `<button class="dnjbtn sellb" data-rg="sell" data-k="${+tip.slice(1)}">${t(`Vendre · +${E.sellValue(x)} Or`, `Sell · +${E.sellValue(x)} Gold`)}</button>` : ''); }
    return '';
  }
  function runeBar(runes, inCombat) {
    const list = runes.map(x => x || null), n = list.length;
    const locked = inCombat && combat() && combat().locked;
    return `<div class="dnjrunes${locked ? ' locked' : ''}${inCombat && !list.some(Boolean) ? ' bare' : ''}">${locked ? `<span class="dnjlock">${i('lock', 13)} ${t('Barre verrouillée ce tour', 'Bar locked this turn')}</span>` : ''}<div class="dnjslots n${n}">${list.map((r, k) => `<button class="dnjslot${sel === k ? ' on' : ''}" data-rg="rune" data-k="${k}" data-rg-slot="${k}" aria-label="${r ? esc(runeName(r)) : t('Emplacement vide', 'Empty slot')}">${runeTile(r)}</button>`).join('<i class="dnjsep"></i>')}
      <button class="dnjhelp" data-rg="tip" data-k="help" aria-label="${t('Comment marchent les Runes', 'How Runes work')}">i</button></div>
      ${inCombat ? '<b class="dnjtotal" data-rg-total></b>' : ''}</div>`;
  }
  /* Ceinture (3 potions) et Reliques de la run */
  /* v12.8 : Arcanes (cartes à usage unique) et Chartes de Marché (elles changent les Boutiques suivantes) */
  const ARC_C = '#c084fc', CHA_C = '#4ade80';
  const ARC_TEXT = {
    forge: ['Choisis une face d’un dé : elle reçoit un Matériau tiré au hasard (Verre, Acier ou Lourd).', 'Pick a face of a die: it gets a random Material (Glass, Steel or Heavy).'],
    mue: ['Choisis une face d’un dé : elle devient une face spéciale tirée au hasard.', 'Pick a face of a die: it becomes a random special face.'],
    cachet: ['Choisis une face d’un dé : elle reçoit un Sceau tiré au hasard (Rouge, Or ou Violet).', 'Pick a face of a die: it gets a random Seal (Red, Gold or Purple).'],
    etoile: ['+1 niveau à une de tes combinaisons, tirée au hasard, pour toute la run.', '+1 level to one of your combinations, chosen at random, for the whole run.'],
    fortune: ['Double ton Or de run restant après l’achat, +# Or au plus.', 'Doubles the run Gold you have left after buying, up to +# Gold.'],
    reflet: ['Très rare. Crée une copie d’une de tes Runes, tirée au hasard. Barre pleine : la copie est Négative, elle apporte son propre emplacement.', 'Very rare. Creates a copy of one of your Runes, picked at random. Full bar: the copy is Negative and brings its own slot.']
  };
  const CHA_TEXT = {
    etal: ['1 Rune de plus en vente dans chaque Boutique, relances comprises.', '1 more Rune for sale in every Shop, rerolls included.'],
    rabais: ['Tous les prix de Boutique baissent de 20 %.', 'All Shop prices drop by 20%.'],
    flair: ['Les Runes rares et épiques sortent plus souvent en Boutique.', 'Rare and epic Runes show up more often in the Shop.'],
    relance: ['La Relance de Boutique coûte moitié prix.', 'The Shop Reroll costs half price.']
  };
  const arcTile = id => `<span class="dnjrune dnjscroll dnjarc dnjpic" style="--rc:${ARC_C}">${art('arcane_' + id, i(E.ARCANA[id].icon, 24))}<u>${t('Arcane', 'Arcanum')}</u></span>`;
  /* Sceau de face : la même illustration, teintée et marquée d'une pastille à la couleur du Sceau (Rouge, Or, Violet) */
  /* 12.80.0 : postures du familier (nom fr, nom en, icône) */
  const FAM_POS = {side: ['À côté', 'Beside', 'paw'], front: ['Devant', 'In front', 'shield'], back: ['Derrière', 'Behind', 'hourglass']};
  /* 12.78.0 : un type de dé du sac (vignette, ses 6 faces, carte de choix) */
  const typeShort = id => { const T = E.Dice.TYPES[id]; return T.fam ? t('Familier', 'Familiar') : name(T.name).replace(/^Dé /, '').replace(/ die$/, '').replace(/^./, x => x.toUpperCase()); };
  const dieTile = id => { const T = E.Dice.TYPES[id]; return `<span class="dnjrune dnjdiet" style="--rc:${T.color}">${i('die', 24)}<u>${esc(name(T.name).replace(/^Dé /, '').replace(/ die$/, ''))}</u></span>`; };
  const dieFaces = (faces, size = 18) => `<span class="dnjdfaces">${faces.map(f => `<i style="--fc:${KIND_I[E.Dice.FACES[f].kind][1]}">${faceHtml(f, size)}</i>`).join('')}</span>`;
  const dieCard = (id, attrs) => { const T = E.Dice.TYPES[id]; return `<button class="dnjoffer dnjdieo" ${attrs} style="--pc:${T.color}">${dieTile(id)}<span><b style="color:${T.color}">${esc(name(T.name))}</b>${dieFaces(T.faces)}<small>${esc(name(T.desc))}</small></span><i class="dnjkind">${t('DÉ', 'DIE')}</i></button>`; };
  const fsealTile = id => `<span class="dnjrune dnjscroll dnjarc dnjfsl dnjpic sl-${id}" style="--rc:${E.Dice.SEALS[id].color}">${art('sceau_face', i('star', 22))}<em class="dnjsl" style="--sc:${E.Dice.SEALS[id].color}"></em><u>${name(E.Dice.SEALS[id].name).replace(/^Sceau /, '').replace(/ Seal$/, '')}</u></span>`;
  /* Les Arcanes que tu gardes : 2 emplacements, puis les copies Négatives */
  const arcBar = r => { const held = E.arcanaOf(r), neg = (r.arcanaNeg || []).filter(x => E.ARCANA[x]); return `<div class="dnjarcwrap"><div class="dnjarcbar"><small>${t('Arcanes', 'Arcana')}</small>${held.map((id, k) => id ? `<button data-rg="tip" data-k="j${k}" aria-label="${esc(name(E.ARCANA[id].name))}">${arcTile(id)}</button>` : `<span class="dnjarcslot" aria-hidden="true">${i('plus', 14)}</span>`).join('')}${neg.map((id, k) => `<button class="neg" data-rg="tip" data-k="jn${k}" aria-label="${esc(name(E.ARCANA[id].name))}">${arcTile(id)}<em>${t('Nég.', 'Neg.')}</em></button>`).join('')}</div><small class="dnjarchint">${t('Touche un Arcane rangé pour l’utiliser.', 'Tap a stored Arcanum to use it.')}</small></div>`; };
  const chaTile = id => `<span class="dnjrune dnjscroll dnjarc dnjcha dnjpic" style="--rc:${CHA_C}">${art('charte_' + id, i(E.CHARTERS[id].icon, 24))}<u>${t('Charte', 'Charter')}</u></span>`;
  const sealTile = ed => `<span class="dnjrune dnjscroll dnjseal dnjpic ed-${ed}" style="--rc:${ED_C[ed]}">${art('shop_prisme', i('star', 24))}<u>${name(ED_TAG[ed])}</u></span>`;
  const scrollTile = k => `<span class="dnjrune dnjscroll dnjpic" style="--rc:${ACT_I[k][1]}">${art('shop_scroll', i(ACT_I[k][0], 26))}<em class="dnjpicb">${i(ACT_I[k][0], 12)}</em></span>`;
  const potBtn = (id, extra = '') => `<span class="dnjpot" style="--pc:${POT_C[id]};color:${POT_C[id]}" ${extra}>${art('potion_' + id, i(POT_I[id] || 'flask', 19))}</span>`;
  const relBtn = (id, extra = '') => `<span class="dnjrel" style="--pc:${REL_I[id][1]}" ${extra}>${art('relic_' + id, i(REL_I[id][0], 17))}</span>`;
  function belt(r) {
    const c = combat(), live = !!c && r.phase === 'combat', pots = live ? c.potions : r.potions || [], rel = r.relics || [];
    return `<div class="dnjbelt"><button class="dnjbtnc dnjdicebtn${tip === 'dice' ? ' on' : ''}" data-rg="tip" data-k="dice" aria-label="${t('Règles des dés et combinaisons', 'Dice rules and combinations')}">${i('book', 17)}</button>${Array.from({length: E.POTION_SLOTS}, (_, k) => k).map(k => pots[k] ? `<button class="dnjbtnc${tip === 'p' + k ? ' on' : ''}" data-rg="tip" data-k="p${k}" aria-label="${esc(name(E.POTIONS[pots[k]].name))}">${potBtn(pots[k])}</button>` : `<span class="dnjpot none">${i('flask', 17)}</span>`).join('')}
      <i class="dnjbsep"></i>${rel.length ? rel.map(id => `<button class="dnjbtnc${tip === 'r' + id ? ' on' : ''}" data-rg="tip" data-k="r${id}" aria-label="${esc(name(E.RELICS[id].name))}">${relBtn(id)}</button>`).join('') : `<small class="dnjnorel">${t('Aucune<br>Relique', 'No<br>Relic')}</small>`}</div>`;
  }
  /* v12.10 : en Mode Infini, un badge discret « Infini N » (N = cycle) suit le titre ; « Étage » s'abrège pour lui laisser la place */
  const infOn = r => !!(r && r.infinite && r.map && r.map.floors.length > M.FLOORS);
  const infCycle = r => Math.max(1, M.cycleOf(r.phase === 'map' ? r.map.floors.length : Math.max(r.floor || 0, M.FLOORS + 1)));
  const infBadge = r => infOn(r) ? `<em class="dnjinf" aria-label="${t(`Mode Infini, cycle ${infCycle(r)}`, `Endless Mode, cycle ${infCycle(r)}`)}">${t('Infini', 'Endless')} ${infCycle(r)}</em>` : '';
  const top = (r, title) => `<div class="dnjtop${infOn(r) ? ' inf' : ''}"><button class="dnjx" data-rg="close" aria-label="${t('Fermer', 'Close')}">${i('close', 20)}</button><b>${infOn(r) ? String(title).replace(/^Étage /, 'Ét. ').replace(/^Floor /, 'Fl. ') : title}${infBadge(r)}</b>${r && r.phase === 'combat' && combat() ? `<button class="dnjspd${speed() > 1 ? ' on' : ''}" data-rg="speed" aria-pressed="${speed() > 1}" aria-label="${t(`Vitesse du combat : ×${speed()}. Toucher pour passer en ×${speed() > 1 ? 1 : 2}`, `Fight speed: ×${speed()}. Tap to switch to ×${speed() > 1 ? 1 : 2}`)}">×${speed()}</button>` : ''}${r && r.biome && BIO[r.biome] ? `<button class="dnjbio" style="--bc:${BIO[r.biome][2]}" data-rg="tip" data-k="bio" aria-label="${t('Règle du Biome', 'Biome rule')}">${name(BIO[r.biome])}${(r.tier || 1) > 1 ? ' · P' + r.tier : ''}</button>` : ''}<span class="dnjgold">${i('coin', 15)} ${R.fmt(r ? r.gold + (combat() ? combat().goldEarned : 0) : 0)}</span></div>`;

  /* Hall en 3 onglets : Jouer (tout ce qu'il faut pour lancer une run, presque sans défiler), Défi & Seed, Progression */
  function lobby() {
    const G = st(), s = sheet(), bonus = todayBonuses(), last = G.last, lvl = hunter().lvl;
    const keys = Array.from({length: KEY_MAX}, (_, k) => `<span class="dnjkey${k < G.keys ? ' on' : ''}">${i('key', 20)}</span>`).join('');
    const skill = E.SKILLS[s.classKey], weapon = E.WEAPONS[s.weapon], deck = deckPick(), biome = G.biome || 'catacombes';
    const dj = dailyOf(), mine = dailyMine(), rows = dailyRows(), typed = codeOf(G.seedInput);
    if (!['play', 'daily', 'prog'].includes(hall)) hall = 'play';
    const tabs = [['play', t('Jouer', 'Play')], ['daily', t('Défi & Seed', 'Challenge & Seed')], ['prog', t('Progression', 'Progress')]];
    const tabBar = `<div class="dnjtabs" role="tablist">${tabs.map(([k, label]) => `<button role="tab" class="${hall === k ? 'on' : ''}" data-rg="htab" data-k="${k}" aria-selected="${hall === k}">${label}</button>`).join('')}</div>`;
    const dailyCard = `<div class="dnjcard dnjdaily"><div class="dnjrow"><b>${t('Défi du jour', 'Daily Challenge')}</b><small>${dj.code}</small></div>
      <small><b>${esc(name(E.BIOMES[dj.biome].name))}</b> · ${t('Deck', 'Deck')} <b>${esc(name(E.DECKS[dj.deck].name))}</b> · ${t('Palier', 'Tier')} <b>${dj.tier}</b>. ${t('La même run pour tout le monde, une seule tentative par jour. Toutes les Runes peuvent apparaître.', 'The same run for everyone, one attempt per day. Every Rune can show up.')}</small>
      ${mine && !mine.on ? `<small>${t(`Ton résultat : étage ${mine.f}${mine.w ? ', Boss vaincu' : ''}, plus gros coup ${R.fmt(mine.h)}.`, `Your result: floor ${mine.f}${mine.w ? ', Boss beaten' : ''}, biggest hit ${R.fmt(mine.h)}.`)}</small>` : ''}
      ${rows.length ? `<div class="dnjrank">${rows.map((x, k) => `<span class="${x.me ? 'me' : ''}"><b>${k + 1}. ${esc(x.n)}</b><em>${x.w ? t('Boss vaincu', 'Boss beaten') + ' · ' : ''}${t('étage', 'floor')} ${x.f} · ${R.fmt(x.h)}</em></span>`).join('')}</div>` : ''}
      <small>${S.guild ? t('Classement de ta guilde pour aujourd’hui : étage atteint, puis plus gros coup.', 'Your guild’s ranking for today: floor reached, then biggest hit.') : t('Rejoins une guilde pour comparer ton résultat avec les autres.', 'Join a guild to compare your result with others.')}</small>
      ${!mine && lvl >= UNLOCK_LV ? `<button class="dnjbtn primary" data-rg="daily" ${G.keys < 1 ? 'disabled' : ''}>${i('key', 16)} ${G.keys < 1 ? t('Plus de Clé', 'No Key left') : t('Lancer le défi (1 Clé)', 'Start the challenge (1 Key)')}</button>` : ''}</div>`;
    let body = '';
    /* 12.59.0 : première descente simplifiée (un seul bouton) ; Défi, Decks, Biomes et Paliers apparaissent après la première run */
    const first = !(G.runs > 0) && lvl >= UNLOCK_LV;
    if (first) { G.biome = 'catacombes';
      return `${top(null, t('Donjon', 'Dungeon'))}<div class="dnjbody dnjhallb"><div class="dnjcard dnjfirst"><b>${t('Ta première descente', 'Your first descent')}</b>
        <small>${t('Sous le hameau dorment les Catacombes d’Aldrun. Les créatures de la Grande Lassitude y montent la garde. Chaque séance te donne une Clé pour y descendre.', 'Beneath the hamlet lie the Catacombs of Aldrun. The creatures of the Great Weariness stand guard there. Every workout gives you a Key to go down.')}</small>
        <small>${t('À chaque tour : lance tes 5 Dés Runiques, garde les faces qui t’arrangent, relance les autres, puis frappe. Deux faces pareilles, trois, une suite : plus la combinaison est belle, plus le coup est fort.', 'Each turn: roll your 5 Runic Dice, keep the faces you like, reroll the others, then strike. Two of a kind, three, a straight: the better the combo, the harder the hit.')}</small>
        <small>${t('Monte d’étage en étage, ramasse des Runes et bats le Boss au sommet. Perdre ne coûte que la Clé.', 'Climb floor by floor, pick up Runes and beat the Boss at the top. Losing only costs the Key.')}</small></div>
        <div class="dnjcard"><b>${t('Ton héros au combat', 'Your hero in battle')}</b><div class="dnjstats"><span>${i('heart', 15)} ${s.maxHp} ${t('PV', 'HP')}</span><span>${i('combat', 15)} ${s.baseDmg} ${t('dégâts', 'damage')}</span><span>${i('shield', 15)} ${s.parry} ${t('Parade', 'Parry')}</span></div>
          <small>${t('Compétence', 'Skill')} : <b>${esc(name(skill.name))}</b> · ${t('Arme', 'Weapon')} : <b>${esc(name(weapon.name))}</b></small></div>
        <div class="dnjcard tight"><div class="dnjrow"><b>${t('Clés', 'Keys')}</b><span class="dnjkeys">${keys}</span></div><small>${t('Decks, Biomes, Paliers et Défi du jour s’ouvrent après cette première run.', 'Decks, Biomes, tiers and the Daily Challenge open after this first run.')}</small></div>
      </div><div class="dnjfoot dnjhallf"><button class="dnjbtn primary" data-rg="start" ${G.keys < 1 ? 'disabled' : ''}>${i('key', 16)} ${G.keys < 1 ? t('Plus de Clé : fais une séance', 'No Key left: do a workout') : t('Entrer dans les Catacombes (1 Clé)', 'Enter the Catacombs (1 Key)')}</button></div>`; }
    if (hall === 'play') {
      const b = E.BIOMES[biome], open = tierOpen(biome), pick = tierPick(biome);
      body = `<div class="dnjstrip"><button class="dnjdstrip${mine ? ' done' : ''}" data-rg="htab" data-k="daily"><b>${t('Défi du jour', 'Daily Challenge')}</b><small>${esc(name(BIO[dj.biome]))} · ${esc(name(E.DECKS[dj.deck].name))} · P${dj.tier}</small><em>${mine && !mine.on ? t(`Fait : étage ${mine.f}`, `Done: floor ${mine.f}`) : mine ? t('En cours', 'In progress') : t('À jouer', 'To play')}</em></button><span class="dnjkeys" aria-label="${t(`${G.keys} Clés sur ${KEY_MAX}`, `${G.keys} Keys out of ${KEY_MAX}`)}">${keys}</span></div>
        <div class="dnjcard tight"><div class="dnjrow"><b>${t('Deck de départ', 'Starting Deck')}</b><small>${esc(name(E.DECKS[deck].tag))}</small></div>
          <div class="dnjdecks four">${Object.entries(E.DECKS).map(([id, d]) => { const open = E.deckOpen(id, bestTier()); return `<button class="dnjdeck${deck === id ? ' on' : ''}${open ? '' : ' locked'}" data-rg="deck" data-id="${id}" aria-pressed="${deck === id}"${open ? '' : ` aria-label="${esc(name(d.name))}, ${t('verrouillée', 'locked')}"`}>${open ? '' : i('lock', 11)}<b>${name(d.name)}</b></button>`; }).join('')}</div>
          <div class="dnjdeckf">${E.Dice.DECK_FACES[deck].map(f => `<i title="${esc(name(E.Dice.FACES[f].name))}">${faceHtml(f, 17)}</i>`).join('')}</div>
          <small>${esc(name(E.DECKS[deck].desc))}${E.DECKS[deck].die && E.Dice.bagFor(deck).length > E.Dice.DICE ? ' ' + esc(t(`Dans ton sac de 8 dés : 1 ${name(E.Dice.TYPES[E.DECKS[deck].die].name)}.`, `In your bag of 8 dice: 1 ${name(E.Dice.TYPES[E.DECKS[deck].die].name)}.`)) : ''}</small></div>
        <div class="dnjcard tight"><div class="dnjrow"><b>${t('Biome', 'Biome')}</b><small>${b ? t('Boss', 'Boss') + ' : ' + (b.boss ? esc(name(E.ENEMIES[b.boss].name)) + (E.BIOME_FOES[biome] && E.BIOME_FOES[biome].boss2 ? t(' ou ', ' or ') + esc(name(E.ENEMIES[E.BIOME_FOES[biome].boss2].name)) : '') : t('au hasard', 'random')) : t(`+${E.RANDOM_BIOME_GOLD} Or de départ`, `+${E.RANDOM_BIOME_GOLD} starting Gold`)}</small></div>
          <div class="dnjbiogrid">${[...Object.keys(E.BIOMES), 'random'].map(id => { const on = biome === id, pic = id === 'catacombes' ? 'arena_dungeon_bg2' : id === 'random' ? '' : `biome_${id}_arena2`;
            return `<button class="dnjbiome${on ? ' on' : ''}" style="--bc:${BIO[id][2]}" data-rg="biome" data-id="${id}" aria-pressed="${on}" aria-label="${E.BIOMES[id] ? esc(name(E.BIOMES[id].name)) : t('Aléatoire', 'Random')}"><span class="dnjbthumb">${pic ? art(pic, i('boss', 22)) : i('mystery', 24)}</span><b>${esc(name(BIO[id]))}</b></button>`; }).join('')}</div>
          <small class="dnjbioinfo"><b style="color:${BIO[biome][2]}">${b ? esc(name(b.rule)) : t('Aléatoire', 'Random')}</b> · ${b ? esc(name(b.short || b.rule)) : t(`un Biome au hasard, +${E.RANDOM_BIOME_GOLD} Or de départ.`, `a random Biome, +${E.RANDOM_BIOME_GOLD} starting Gold.`)}</small>
          <div class="dnjrow dnjtierhead"><b>${t('Palier', 'Tier')} ${pick}</b><button class="dnjtierq" data-rg="tip" data-k="tier" aria-label="${t('Règles de ce Palier', 'Rules of this tier')}">${pick < 2 ? t('Aucune règle en plus', 'No extra rule') : t(`${pick - 1} règle${pick > 2 ? 's' : ''} en plus`, `${pick - 1} extra rule${pick > 2 ? 's' : ''}`)} ${i('mystery', 13)}</button></div>
          <div class="dnjtierrow">${Array.from({length: E.TIER_MAX}, (_, k) => `<button class="dnjtier${k + 1 === pick ? ' on' : ''}" data-rg="tier" data-k="${k + 1}" ${k + 1 > open ? 'disabled' : ''} aria-label="${t('Palier', 'Tier')} ${k + 1}">${k + 1 > open ? i('lock', 13) : k + 1}</button>`).join('')}</div></div>
        ${typed ? `<small class="dnjseedon">${i('copy', 12)} ${t(`Seed ${typed} : elle sera utilisée pour cette run.`, `Seed ${typed}: it will be used for this run.`)}</small>` : ''}`;
    } else if (hall === 'daily') {
      body = `${dailyCard}
        <div class="dnjcard"><b>${t('Seed (défi entre amis)', 'Seed (challenge a friend)')}</b>
          <input class="dnjseedin" data-rg-seed type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="${t('Entrer une Seed, ex. RL-4829', 'Enter a Seed, e.g. RL-4829')}" value="${esc(G.seedInput || '')}" aria-label="${t('Entrer une Seed', 'Enter a Seed')}">
          <small>${t('Facultatif. Avec la même Seed, le même Biome et le même Palier, deux joueurs ont la même carte, les mêmes ennemis, les mêmes boutiques et les mêmes récompenses. Laisse vide pour une run au hasard.', 'Optional. With the same Seed, Biome and tier, two players get the same map, enemies, shops and rewards. Leave empty for a random run.')}</small></div>
        <div class="dnjcard"><div class="dnjrow"><b>${t('Clés de Donjon', 'Dungeon Keys')}</b><span class="dnjkeys">${keys}</span></div><small>${t(`1 Clé par séance de 3 séries ou plus (${KEY_MAX} au maximum). Une run coûte 1 Clé.`, `1 Key per workout of 3 sets or more (${KEY_MAX} max). A run costs 1 Key.`)}</small>
          ${BETA_KEYS ? `<div class="dnjrow dnjbetarow"><small>${t('Test bêta : une run lancée avec une Clé de test ne rapporte pas d’Or réel.', 'Beta test: a run started with a test Key pays no real Gold.')}${G.testKeys ? ' ' + t(`Clés de test : ${G.testKeys}.`, `Test Keys: ${G.testKeys}.`) : ''}</small><button class="dnjbuy" data-rg="testkeys" ${G.keys >= KEY_MAX ? 'disabled' : ''}>${t(`+${KEY_MAX} Clés (Test bêta)`, `+${KEY_MAX} Keys (Beta test)`)}</button></div>` : ''}</div>`;
    } else {
      const bs = Object.keys(E.BIOMES), ds = Object.keys(E.DECKS), sum = ds.reduce((n, d) => n + bs.reduce((m, x) => m + ((G.seals[d] || {})[x] || 0), 0), 0);
      const note11 = !!G.v11reset;
      if (note11) G.v11reset = false;
      body = `<div class="dnjcard"><div class="dnjrow"><b>${t('Sceaux de Deck', 'Deck Seals')}</b><small>${sum} / ${bs.length * ds.length * E.TIER_MAX}</small></div>
          <small>${t('Bats le Boss d’un Biome avec un Deck : son Sceau garde le plus haut Palier réussi.', 'Beat a Biome’s Boss with a Deck: its Seal keeps the highest tier cleared.')}</small>
          <div class="dnjseals"><span></span>${bs.map(x => `<em style="color:${BIO[x][2]}">${esc(name(BIO[x]))}</em>`).join('')}
            ${ds.map(d => `<b>${esc(name(E.DECKS[d].name))}</b>${bs.map(x => { const n = (G.seals[d] || {})[x] || 0; return `<i class="${n ? 'on' : ''}" style="--bc:${BIO[x][2]}">${n ? 'P' + n : '–'}</i>`; }).join('')}`).join('')}</div></div>
        ${last ? `<div class="dnjcard"><b>${last.reason === 'lose' ? t('Dernière run : vaincu', 'Last run: defeated') : last.boss ? t('Dernière run : Boss vaincu', 'Last run: Boss defeated') : t('Dernière run', 'Last run')}</b>
          <small>${t(`Étage ${last.floor} · ${last.wins} combat${last.wins > 1 ? 's' : ''} gagné${last.wins > 1 ? 's' : ''} · plus gros coup ${R.fmt(last.maxHit)}`, `Floor ${last.floor} · ${last.wins} fight${last.wins > 1 ? 's' : ''} won · biggest hit ${R.fmt(last.maxHit)}`)}${last.gold ? ' · ' + t(`+${last.gold} Or`, `+${last.gold} Gold`) : ''}${last.biome && E.BIOMES[last.biome] ? ' · ' + esc(name(E.BIOMES[last.biome].name)) + (last.tier > 1 ? ' · ' + t(`Palier ${last.tier}`, `Tier ${last.tier}`) : '') : ''}</small>
          ${(last.relics || []).filter(id => E.RELICS[id]).length ? `<div class="dnjlastrel">${last.relics.filter(id => E.RELICS[id]).map(id => `<span title="${esc(name(E.RELICS[id].name))}">${relBtn(id)}</span>`).join('')}</div><small>${last.relics.filter(id => E.RELICS[id]).map(id => esc(name(E.RELICS[id].name))).join(' · ')}</small>` : ''}</div>` : ''}
        <div class="dnjcard"><b>${t('Bonus de séance du jour', 'Today’s workout bonuses')}</b>${Object.keys(BONUS).map(k => `<div class="dnjbonus${bonus[k] ? ' on' : ''}">${i(bonus[k] ? 'check' : 'lock', 15)}<span><b>${name(BONUS[k][0])}</b><small>${name(BONUS[k][1])}</small></span></div>`).join('')}</div>
        <div class="dnjcard"><b>${t('Ton héros au combat', 'Your hero in battle')}</b>
          <div class="dnjstats"><span>${i('heart', 15)} ${s.maxHp} ${t('PV', 'HP')}</span><span>${i('combat', 15)} ${s.baseDmg} ${t('dégâts', 'damage')}</span><span>${i('shield', 15)} ${s.parry} ${t('Parade', 'Parry')}</span><span>${i('star', 15)} ${Math.round(s.critChance * 100)} % ${t('critique', 'crit')}</span></div>
          <small>${t('Compétence', 'Skill')} : <b>${esc(name(skill.name))}</b> · ${t('Arme', 'Weapon')} : <b>${esc(name(weapon.name))}</b>${s.familiar ? ' · ' + t('Familier actif', 'Familiar active') : ''}</small></div>
        ${G.best || G.abyss || G.bestLaunch ? `<div class="dnjcard tight dnjrec"><b>${t('Records', 'Records')}</b><div class="dnjsum three"><span><small>${t('Meilleur étage', 'Best floor')}</small><b>${G.best || '—'}</b></span><span><small>${t('Meilleur étage Infini', 'Best Endless floor')}</small><b>${G.abyss || '—'}</b></span><span><small>${t('Meilleur lancer', 'Best launch')}</small><b>${G.bestLaunch ? R.fmt(G.bestLaunch) : '—'}</b></span></div></div>` : ''}
        <div class="dnjcard"><b>${t('Notes', 'Notes')}</b>
          ${note11 ? `<small><b>${t('Version 11 : les Dés Runiques.', 'Version 11: Runic Dice.')}</b> ${t('Le combat a changé : ta run en cours a été refermée et ta Clé t’a été rendue.', 'Combat has changed: your run in progress was closed and your Key was given back.')}</small>` : ''}
          <small>${t('12 étages : un Gardien à mi-parcours, un Boss au sommet, puis le Mode Infini. À chaque tour, lance tes 5 Dés Runiques, garde les bonnes faces, puis lance la barre.', '12 floors: a Guardian halfway, a Boss at the top, then Endless Mode. Each turn, roll your 5 Runic Dice, keep the right faces, then launch the bar.')}</small>
          <small>${t('Perdre une run ne coûte que la Clé : jamais d’XP ni de progression. L’Or trouvé dans le Donjon reste dans la run ; à la fin, tu reçois un peu d’Or réel selon ton parcours.', 'Losing a run only costs the Key: never XP or progress. Gold found in the Dungeon stays in the run; at the end you receive some real Gold based on how far you got.')}</small></div>`;
    }
    return `${top(null, t('Donjon', 'Dungeon'))}${tabBar}<div class="dnjbody dnjhallb" role="tabpanel">${S.settings.lab && typeof ArenaUI === 'object' ? `<button class="dnjbtn dnjarena" data-rg="arena">${i('combat', 16)} ${t('Arène : essayer le nouveau combat (mode test)', 'Arena: try the new combat (test mode)')}</button>` : ''}${body}
    </div><div class="dnjfoot dnjhallf">${lvl < UNLOCK_LV ? `<button class="dnjbtn" data-rg="grimoire">${i('star', 16)} ${t('Grimoire', 'Grimoire')}</button><button class="dnjbtn" disabled>${i('lock', 16)} ${t(`Se débloque au niveau ${UNLOCK_LV}`, `Unlocks at level ${UNLOCK_LV}`)}</button>`
      : `<button class="dnjbtn" data-rg="grimoire" aria-label="${t('Grimoire des Runes', 'Rune Grimoire')}">${i('star', 16)} ${t('Grimoire', 'Grimoire')} ${readable()}/${R.CATALOG.length}</button><button class="dnjbtn primary" data-rg="start" ${G.keys < 1 ? 'disabled' : ''}>${i('key', 16)} ${G.keys < 1 ? t('Fais une séance pour une Clé', 'Do a workout for a Key') : t('Entrer (1 Clé)', 'Enter (1 Key)')}</button>`}</div>`;
  }

  function mapView() {
    const r = run(), floors = r.map.floors, next = M.choices(r.map, r.nodeId).map(n => n.id);
    const W = 340, rowH = 92, top0 = 150, H = top0 + (floors.length - 1) * rowH + 70;
    const wob = (id, amp) => ((hashStr('w' + id + r.seed) % 1000) / 1000 - .5) * 2 * amp;
    const pos = n => { const count = floors[n.floor - 1].length, last = n.floor === floors.length && count === 1;
      return {x: last ? W / 2 : W * (n.col + 1) / (count + 1) + wob(n.id, 12), y: H - 46 - (n.floor - 1) * rowH + (last ? 0 : wob(n.id + 'y', 9))}; };
    const visited = new Set(r.path || []);
    /* Chemins : des courbes qui serpentent, en pointillés ; le trajet parcouru est plein, les choix possibles brillent */
    const lines = floors.flat().flatMap(n => n.next.map(id => { const a = pos(n), b = pos(M.node(r.map, id)), my = (a.y + b.y) / 2, bend = wob(n.id + id, 22);
      const live = n.id === r.nodeId && next.includes(id), done = visited.has(n.id) && visited.has(id);
      return `<path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${(a.x + bend).toFixed(1)} ${my.toFixed(1)} ${(b.x - bend).toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}" class="${live ? 'live' : done ? 'done' : ''}"/>`; })).join('');
    const last = floors[floors.length - 1], bossNode = last.length === 1 && last[0].type === 'boss' ? last[0] : null;
    const nodes = floors.flat().map(n => { const p = pos(n), open = next.includes(n.id), here = n.id === r.nodeId, boss = n.type === 'boss', guard = n.type === 'guardian';
      const inner = (boss || guard) && ART.has(portrait(n.enemy)) ? `<img src="${ART_DIR}${portrait(n.enemy)}.webp" alt="" draggable="false">` : i(guard ? 'elite' : n.type, boss ? 30 : 23);
      return `<button class="dnjnode ${n.type}${open ? ' open' : ''}${here ? ' here' : ''}${visited.has(n.id) && !here ? ' done' : ''}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;--nc:${NODE_C[n.type]}" data-rg="node" data-id="${n.id}" ${open ? '' : 'disabled'} aria-label="${name(NODE[n.type])}"><span>${inner}</span>${boss ? `<em>${i('boss', 18)}</em>` : guard ? `<em>${t('Gardien', 'Guardian')}</em>` : n.affix && E.AFFIXES[n.affix] ? `<em class="afx">${esc(name(E.AFFIXES[n.affix].name))}</em>` : ''}${n.curse && E.CURSES[n.curse] ? `<u class="hexdot">${i('skull', 11)}</u>` : ''}</button>`; }).join('');
    /* v12.11 : menaces annoncées. Malédiction du Boss et du Gardien à venir, Affixes des Élites qu'on peut choisir tout de suite. */
    const ahead = floors.flat().filter(n => n.floor > (r.floor || 0) && ((n.curse && E.CURSES[n.curse]) || (n.affix && E.AFFIXES[n.affix] && next.includes(n.id))));
    const threats = ahead.length ? `<div class="dnjthreats">${ahead.slice(0, 4).map(n => `<button data-rg="tip" data-k="nz:${n.id}">${i(n.curse ? 'skull' : 'star', 12)}<span><small>${n.type === 'boss' ? t('Boss', 'Boss') : n.type === 'guardian' ? t('Gardien', 'Guardian') : t('Élite', 'Elite')}</small>${esc(name((n.curse ? E.CURSES[n.curse] : E.AFFIXES[n.affix]).name))}${n.curse2 && E.CURSES[n.curse2] ? ' + ' + esc(name(E.CURSES[n.curse2].name)) : ''}</span></button>`).join('')}</div>` : '';
    const marks = floors.map((_, k) => `<i style="top:${H - 46 - k * rowH}px">${k + 1}</i>`).join('');
    const bossName = bossNode ? name(E.ENEMIES[bossNode.enemy].name) : name(E.ENEMIES[r.map.boss].name);
    return `${top(r, t(`Étage ${r.floor || 1}`, `Floor ${r.floor || 1}`))}
      <div class="dnjstatus"><span class="dnjhp">${i('heart', 15)}${hpBar(r.hp, r.player.maxHp, 'php', '#ef4444')}</span></div>
      ${belt(r)}${runeBar(r.runes, false)}${threats}
      <div class="dnjmapwrap"><div class="dnjmap" style="width:${W}px;height:${H}px">
        <div class="dnjplaque"><small>${r.infinite && !bossNode ? t('Mode Infini', 'Endless Mode') : r.infinite ? t('Boss du cycle', 'Cycle Boss') : t('Boss du Donjon', 'Dungeon Boss')}</small><b>${esc(bossName)}</b></div>
        <div class="dnjfloors" aria-hidden="true">${marks}</div>
        <svg width="${W}" height="${H}" aria-hidden="true">${lines}</svg>${nodes}</div>
        <div class="dnjlegend">${['combat', 'elite', 'mystery', 'camp', 'guardian', 'boss'].map(k => `<span style="color:${NODE_C[k]}">${i(k === 'guardian' ? 'elite' : k, 14)} <b>${name(NODE[k])}</b></span>`).join('')}</div></div>
      <div class="dnjfoot dnjmapfoot"><small class="dnjpick">${t('Choisis une salle allumée pour avancer.', 'Pick a lit room to move on.')}</small><div class="dnjmbar">${r.code ? `<button class="dnjseedtag" data-rg="copyseed" data-code="${esc(r.code)}" aria-label="${t('Copier la Seed', 'Copy the Seed')}">${i('copy', 13)}<span>Seed ${esc(r.code)}</span></button>` : ''}<button data-rg="exportlog" aria-label="${t('Exporter le log', 'Export log')}">${i('download', 13)}<span>${t('Log', 'Log')}</span></button><button class="quit" data-rg="quit" aria-label="${t('Abandonner la run', 'Abandon the run')}">${i('flag', 13)}<span>${t('Abandonner', 'Abandon')}</span></button></div></div>`;
  }

  /* Ce que dit un dé de l'ennemi quand on le touche : [titre, explication] */
  function foeText(c, d) {
    const n = d.die == null ? 0 : d.die + 1, v = R.fmt(d.v || 0), real = R.fmt(d.hit != null ? d.hit : d.v || 0), view = E.intentView(c);
    const comboLine = d.hot && view.combo && !d.x ? ' ' + t(`Il fait partie de sa combinaison (${name(E.FOE.names[view.combo])}, ×${num(view.comboMult)}) : le briser la casse.`, `It is part of its combination (${name(E.FOE.names[view.combo])}, ×${num(view.comboMult)}): breaking it ruins it.`) : '';
    return ({
      atk: [(d.f ? name(E.FOE.faces[d.f].name) : t('Attaque', 'Attack')) + ' · ' + v, t(`Ce dé ajoute ${real} à son attaque du tour${real !== v ? ` (${v} de base, ×${num(view.comboMult)} par sa combinaison)` : ''}${view.hits > 1 ? `, partagée en ${view.hits} coups` : ''}. Ton Bouclier encaisse d’abord.`, `This die adds ${real} to its attack this turn${real !== v ? ` (${v} base, ×${num(view.comboMult)} from its combination)` : ''}${view.hits > 1 ? `, split into ${view.hits} hits` : ''}. Your Shield takes it first.`) + comboLine],
      guard: [(d.f ? name(E.FOE.faces[d.f].name) : t('Garde', 'Guard')) + ' · ' + v, t(`Ce dé lui donne ${real} de Garde${real !== v ? ` (${v} de base, ×${num(view.comboMult)} par sa combinaison)` : ''} : tes coups devront la traverser.`, `This die gives it ${real} Guard${real !== v ? ` (${v} base, ×${num(view.comboMult)} from its combination)` : ''}: your hits must go through it.`) + comboLine],
      charge: [t('Charge', 'Wind-up'), t('Il prépare un gros coup pour le tour suivant. Garde tes Boucliers pour ce tour-là.', 'It winds up a big hit for next turn. Save your Shields for that turn.')],
      weak: [t('Affaiblissement', 'Weaken'), t(`Tu fais −25 % de dégâts pendant ${d.v} tours.`, `You deal −25% damage for ${d.v} turns.`)],
      bleed: [t('Saignement', 'Bleed') + ' ' + v, t(`Tu saignes : ${v} PV perdus à la fin du tour, puis un peu moins à chaque tour.`, `You bleed: ${v} HP lost at the end of the turn, then a little less each turn.`)],
      poison: [t('Venin', 'Venom'), t('Si son coup te touche : −20 % de dégâts jusqu’à ton prochain Bouclier.', 'If its hit lands: −20% damage until your next Shield.')],
      chill: [t('Froid', 'Chill'), t('Si son coup te touche : −10 % de dégâts jusqu’à ton prochain Bouclier.', 'If its hit lands: −10% damage until your next Shield.')],
      heal: [t('Soin', 'Heal') + ' +' + v, t(`Il récupère ${v} PV.`, `It recovers ${v} HP.`)],
      temper: [t('Trempe', 'Tempering') + ' +' + d.v + ' %', t(`Il trempe son arme : +${d.v} % de dégâts pour tout le reste du combat.`, `It tempers its weapon: +${d.v}% damage for the rest of the fight.`)],
      drain: [t('Siphon', 'Siphon'), t(`Il dissout ${d.v} % de ton Bouclier avant de frapper.`, `It dissolves ${d.v}% of your Shield before hitting.`)],
      sap: [t('Sape', 'Sap'), t(`Si son coup te touche : ${d.v} Relance de moins au tour suivant.`, `If its hit lands: ${d.v} fewer Reroll next turn.`)],
      gust: [t('Tempête', 'Storm'), t(`Le vent t’a pris ${d.v} Relance pour ce tour.`, `The wind took ${d.v} Reroll from you this turn.`)],
      petrify: [t('Regard pétrifiant', 'Petrifying gaze'), t('Une de tes Runes, au hasard, sera changée en pierre pendant le tour suivant.', 'One of your Runes, at random, will be turned to stone for the next turn.')],
      distort: [t('Distorsion', 'Distortion'), t('Il mélangera ta barre de Runes et la verrouillera pendant le tour suivant.', 'It will shuffle your Rune bar and lock it for the next turn.')],
      devour: [t('Dévoration', 'Devouring'), t('Il éteindra ta Rune la plus à gauche pendant le tour suivant.', 'It will switch off your leftmost Rune for the next turn.')],
      gel: [t('Gel', 'Frost'), t(`Ton dé n° ${n} est pris dans la glace : il reste sur sa face, impossible de le relancer ce tour.`, `Your die no. ${n} is caught in ice: it stays on its face and cannot be rerolled this turn.`)],
      brulure: [t('Brûlure', 'Burn') + ' ' + v, t(`Ton dé n° ${n} est en flammes : s’il l’est encore quand tu lances la barre, tu perds ${v} PV, sans que ton Bouclier compte. Le relancer éteint les flammes.`, `Your die no. ${n} is on fire: if it still is when you launch the bar, you lose ${v} HP, ignoring your Shield. Rerolling it puts the fire out.`)],
      malediction: [t('Malédiction', 'Curse'), t(`Ton dé n° ${n} est une Face Vide pour ce tour : il ne fait rien, ne se relance pas et ne compte dans aucune combinaison.`, `Your die no. ${n} is a Void face this turn: it does nothing, cannot be rerolled and counts in no combination.`)],
      idle: ['', '']
    })[d.k] || ['', ''];
  }
  /* Ce qui change la force de ses coups ce tour (Fureur, montée en puissance, Bouclier traversé) */
  function foeModList(c) {
    const v = E.intentView(c), out = [];
    if (v.fury) out.push(['', t(`Fureur +${v.fury} %`, `Fury +${v.fury}%`)]);
    if (v.ramp && v.dmg) out.push(['', t(`Chauffe +${v.ramp} %`, `Heating +${v.ramp}%`)]);
    if (v.through) out.push(['', t(`${Math.round(v.through * 100)} % traverse le Bouclier`, `${Math.round(v.through * 100)}% goes through Shield`)]);
    if (v.pierce) out.push(['', t('Ignore la moitié du Bouclier', 'Ignores half your Shield')]);
    if (v.freezeNext) out.push(['ice', t('Gèlera un de tes dés', 'Will freeze one of your dice')]);
    return out;
  }
  const foeMods = (c, d) => d.k === 'atk' ? foeModList(c).filter(m => !m[0]).map(m => `<small style="color:#ffc857">${esc(m[1])}</small>`).join('') : '';
  const foeVal = d => d.k === 'atk' || d.k === 'guard' || d.k === 'bleed' ? R.fmt(d.v) : d.k === 'heal' ? '+' + R.fmt(d.v) : d.k === 'weak' ? d.v + t(' t.', ' t.') : d.k === 'temper' ? '+' + d.v + '%' : d.k === 'drain' ? '−' + d.v + '%' : d.k === 'sap' || d.k === 'gust' ? '−' + d.v : d.k === 'brulure' ? '−' + R.fmt(d.v) : '';
  /* Les 5 dés de l'ennemi sur une ligne, au-dessus de son portrait, puis le résumé chiffré du tour : combinaison, Attaque, Garde */
  function foeDiceHtml(c) {
    const v = E.intentView(c);
    if (v.stunned) return `<span class="warn">${t('Étourdi : il saute son tour · ×2 dégâts', 'Stunned: skips its turn · ×2 damage')}</span>`;
    const dice = E.enemyDice(c), binding = aim && aim.id === 'entrave';
    if (!dice.length) return intentHtml(c);
    const mods = foeModList(c), blow = v.strikes.length ? v.strikes[v.strikes.length - 1] : 0;
    const sum = [v.combo ? `<b>${esc(name(E.FOE.names[v.combo]))} <span class="dnjemul">×${num(v.comboMult)}</span></b>` : '', v.total ? `<span class="atk">${i('combat', 13)} ${v.hits > 1 ? `${R.fmt(blow)} × ${v.hits}` : R.fmt(v.total)}</span>` : '', v.guard ? `<span class="grd">${i('shield', 13)} ${R.fmt(v.guard)}</span>` : '',
      !v.total && !v.guard ? `<span>${t('Aucune attaque', 'No attack')}</span>` : '', ...mods.map(m => `<i class="${m[0]}">${esc(m[1])}</i>`)].filter(Boolean).join('');
    /* 12.85.0 : par défaut on ne montre que le résumé (ce que l'ennemi fera) ; le toucher déplie ses dés. La potion d'Entrave les déplie d'office. */
    const shown = foeShow || binding || !!globalThis.ROGUE_FOEDICE;
    const sumHtml = `<div class="dnjesum${shown ? '' : ' shut'}" data-rg="foetog" role="button" tabindex="0" aria-expanded="${shown}" aria-label="${t('Ce que l’ennemi fera ce tour. Touche pour voir ses dés.', 'What the enemy will do this turn. Tap to see its dice.')}">${sum}<u class="dnjesumt">${i(shown ? 'up' : 'down', 12)}</u></div>`;
    if (!shown) return sumHtml;
    return dice.map((d, k) => { const [title] = foeText(c, d), val = foeVal(d), open = binding && !d.x && !d.done;
      return `<button class="dnjedie ${d.k}${d.f ? ' ' + d.f.toLowerCase() : ''}${d.hot && !d.x ? ' hot' : ''}${d.x ? ' broken' : ''}${d.done ? ' done' : ''}${open ? ' pick' : ''}${tip === 'e' + k ? ' on' : ''}" style="--ec:${FOE_I[d.k][1]}" data-rg="foedie" data-k="${k}" aria-label="${t('Dé ennemi', 'Enemy die')} ${k + 1} : ${esc(title)}${d.x ? ', ' + t('brisé', 'broken') : ''}">${d.f ? '<i class="dnjpips"><em></em></i>' : ''}${FOE_I[d.k][0] ? i(FOE_I[d.k][0], val ? 17 : 22) : ''}${val ? `<b>${val}</b>` : ''}${d.die != null && !d.x && !d.done ? `<u>${d.die + 1}</u>` : ''}</button>`; }).join('')
      + sumHtml;
  }
  function intentHtml(c) {
    const v = E.intentView(c), parts = [];
    if (v.stunned) return `<span class="warn">${t('Étourdi : il saute son tour · ×2 dégâts', 'Stunned: skips its turn · ×2 damage')}</span>`;
    if (v.charge) parts.push(`<span class="warn">${i('zap', 14)} ${t('Il charge un gros coup', 'Charging a big hit')}</span>`);
    if (v.dmg) parts.push(`<span class="atk">${i('combat', 14)} ${R.fmt(v.dmg)}${v.hits > 1 ? ' × ' + v.hits : ''}</span>`);
    if (v.guard) parts.push(`<span>${i('shield', 14)} ${t('Garde', 'Guard')} ${R.fmt(v.guard)}</span>`);
    if (v.bleed) parts.push(`<span class="atk">${i('drop', 14)} ${t('Saignement', 'Bleed')} ${v.bleed}</span>`);
    if (v.weak) parts.push(`<span class="warn">${i('weak', 14)} ${t('Affaiblit', 'Weakens')}</span>`);
    if (v.heal) parts.push(`<span>${i('heart', 14)} +${R.fmt(v.heal)}</span>`);
    if (v.fury) parts.push(`<span class="warn">${i('camp', 14)} ${t('Fureur', 'Fury')} +${v.fury} %</span>`);
    if (v.devour) parts.push(`<span class="warn">${i('lock', 14)} ${t('Dévore ta Rune de gauche', 'Devours your leftmost Rune')}</span>`);
    if (v.poison) parts.push(`<span class="warn">${i('drop', 14)} ${t('Venin si elle te touche', 'Venom if it lands')}</span>`);
    if (v.temper) parts.push(`<span class="warn">${i('zap', 14)} ${t(`Trempe son arme : +${Math.round(v.temper * 100)} % de dégâts`, `Tempers its weapon: +${Math.round(v.temper * 100)}% damage`)}</span>`);
    if (v.chill) parts.push(`<span class="ice">${t('Te glace s’il te touche', 'Chills you if it lands')}</span>`);
    if (v.drain) parts.push(`<span class="warn">${i('shield', 14)} ${t('Dissout la moitié de ton Bouclier', 'Dissolves half your Shield')}</span>`);
    if (v.gust) parts.push(`<span class="warn">${i('repeat', 14)} ${t('Tempête : −1 Relance ce tour', 'Storm: −1 Reroll this turn')}</span>`);
    if (v.sap) parts.push(`<span class="warn">${i('zap', 14)} ${t('−1 Relance s’il te touche', '−1 Reroll if it lands')}</span>`);
    if (v.through) parts.push(`<span class="warn">${i('shield', 14)} ${t(`${Math.round(v.through * 100)} % traverse le Bouclier`, `${Math.round(v.through * 100)}% goes through your Shield`)}</span>`);
    if (v.pierce) parts.push(`<span class="warn">${i('shield', 14)} ${t('Ignore la moitié du Bouclier', 'Ignores half your Shield')}</span>`);
    if (v.petrify) parts.push(`<span class="warn">${i('lock', 14)} ${t('Va pétrifier une Rune', 'Will petrify a Rune')}</span>`);
    if (v.distort) parts.push(`<span class="warn">${i('repeat', 14)} ${t('Va mélanger et verrouiller tes Runes', 'Will shuffle and lock your Runes')}</span>`);
    if (v.ramp && v.dmg) parts.push(`<span class="warn">${i('camp', 14)} +${v.ramp} %</span>`);
    if (v.freezeNext) parts.push(`<span class="ice">${t('Gèlera un de tes dés', 'Will freeze one of your dice')}</span>`);
    return parts.join('') || `<span>${t('Il attend', 'Waiting')}</span>`;
  }
  function combatView() {
    const c = combat(), r = run(), def = E.ENEMIES[c.enemy.id], can = E.available(c), p = c.player, s = E.SKILLS[p.classKey], w = E.WEAPONS[p.weapon];
    const chips = [c.enemy.guard > 0 && `<span class="dnjchip">${i('shield', 13)} <b data-rg-guard>${R.fmt(c.enemy.guard)}</b></span>`,
      c.inverted && `<span class="dnjchip" style="color:#e9d5ff;border-color:#c084fc88">${i('repeat', 13)} ${t('Inversé : Épées ⇄ Boucliers', 'Inverted: Swords ⇄ Shields')}</span>`, !c.inverted && c.invertSoon && `<span class="dnjchip" style="color:#e9d5ff;border-color:#c084fc55">${i('repeat', 13)} ${t('Inversion au prochain tour', 'Inversion next turn')}</span>`,
      c.stolen > 0 && `<span class="dnjchip">${i('coin', 13)} ${t(`${c.stolen} Or volés`, `${c.stolen} Gold stolen`)}</span>`,
      c.enemy.bleed > 0 && `<span class="dnjchip red">${i('drop', 13)} <b data-rg-bleed>${R.fmt(c.enemy.bleed)}</b></span>`,
      c.enemy.poison > 0 && `<span class="dnjchip green">${i('drop', 13)} <b>${R.fmt(c.enemy.poison)}</b> ${t('Poison', 'Poison')}</span>`,
      c.enemy.marked > 0 && `<span class="dnjchip">${i('target', 13)} +${Math.round(c.enemy.marked * 100)} %</span>`,
      (c.enemy.power || 1) > 1 && `<span class="dnjchip red">${t('Trempe', 'Tempered')} +${Math.round((c.enemy.power - 1) * 100)} %</span>`,
      c.enemy.broken && `<span class="dnjchip gold">${t('Étourdi ×2', 'Stunned ×2')}</span>`,
      E.intentView(c).enraged && `<span class="dnjchip red">${t('Enragé', 'Enraged')}</span>`].filter(Boolean).join('');
    const mine = [E.preview(c).parry.thaw && `<span class="dnjchip ice">${t('Froid −10 %', 'Cold −10%')}</span>`, p.poison && `<span class="dnjchip green">${i('drop', 13)} ${t('Venin −20 %', 'Venom −20%')}</span>`, p.bleed > 0 && `<span class="dnjchip red">${i('drop', 13)} ${p.bleed}</span>`, p.weak > 0 && `<span class="dnjchip">${i('weak', 13)} ${t('Affaibli', 'Weakened')} ${p.weak}</span>`,
      c.famCharge && `<span class="dnjchip">${i('paw', 13)} ×1,5</span>`, c.rage && `<span class="dnjchip red">${t('Rage ×2', 'Rage ×2')}</span>`].filter(Boolean).join('');
    const fam = p.familiar ? `<button class="dnjfam${tip === 'fam' ? ' on' : ''}" data-rg="tip" data-k="fam" aria-label="${t('Ce que fait ton familier', 'What your familiar does')}">${i('paw', 15)}${[0, 1, 2].map(k => `<i class="${k < c.fam.charges ? 'on' : ''}"></i>`).join('')}<u>?</u></button>${c.famMax ? `<span class="dnjfhp${c.famHp <= 0 ? ' ko' : ''}" aria-label="${t('PV du familier', 'Familiar HP')}">${i('heart', 12)}<b data-rg-fhp>${c.famHp <= 0 ? t('K.-O.', 'K.O.') : `${c.famHp}/${c.famMax}`}</b></span>${c.famHp > 0 ? `<button class="dnjfpos p-${c.famPos}" data-rg="fampos" aria-label="${t('Posture du familier', 'Familiar stance')} : ${FAM_POS[c.famPos][0]}">${i(FAM_POS[c.famPos][2], 12)}${esc(t(FAM_POS[c.famPos][0], FAM_POS[c.famPos][1]))}</button>` : ''}` : ''}` : '';
    const v = E.preview(c), dmg = (n, hits) => `${R.fmt(n)}${hits > 1 ? ' × ' + hits : ''} ${t('dégâts', 'dmg')}`, join = list => list.filter(Boolean).join(' · ');
    /* Dés : la combinaison détectée en direct, ce que la volée va faire (avant les Runes), puis les 5 dés et les 2 boutons */
    const D = E.Dice, k = D.combo(c.hand.map(h => h.f), c.combos, E.eased(c)), hand = k.faces, T = E.TUNE.dice, m = kind => k.kinds.includes(kind) ? k.mult : 1;
    /* Matériau du dé : il multiplie la valeur de sa face (Verre ×2, Lourd +50 %) */
    const mats = c.hand.map((h, n) => E.matAt(c, n, h.s)), mx = n => D.matX(mats[n]), fx = n => (D.FACES[hand[n]].kind === 'J' ? 1 : D.FACES[hand[n]].x) * mx(n), grown = n => D.FACES[hand[n]].grow ? (c.grow || [])[n] || 0 : 0;
    const steelOn = n => mats[n] === 'acier' && (c.hand[n].lock || c.frozen === n) && !c.hand[n].dead;
    /* Léviathan du Vide : le tour inversé, une Épée compte comme un Bouclier et l'inverse, dans l'aperçu aussi */
    const asK = n => c.inverted && k.as[n] === 'E' ? 'B' : c.inverted && k.as[n] === 'B' ? 'E' : k.as[n];
    const of = kind => hand.map((f, n) => ({n, x: fx(n)})).filter(d => asK(d.n) === kind), sumx = list => list.reduce((a, d) => a + d.x, 0);
    const HE = of('H'), FA = of('F'), famUp = c.famMax && c.famHp > 0, pv = E.preview(c).familiar || {};
    const healTo = !famUp ? 'me' : c.healTo === 'me' || c.healTo === 'fam' ? c.healTo : c.famHp / c.famMax < p.hp / p.maxHp ? 'fam' : 'me', healAmt = Math.max(1, Math.round((pv.faceHeal || Math.round(p.maxHp * E.FAM.heal)) * sumx(HE) * m('H')));
    const famWhat = n => { const w = D.FACES[hand[n]].fam; return !famUp ? t('K.-O.', 'K.O.') : w === 'bite' ? `${i('paw', 9)}${R.fmt(Math.round((pv.bite || 0) * fx(n) * m('F')))}` : w === 'order' ? t('agit', 'acts') : t('garde', 'guards'); };
    const SW = of('E'), SH = of('B'), OV = of('S'), PO = of('P'), GO = of('O'), over = 1, chargeUp = Math.round(sumx(OV) * m('S') * 100) / 100;
    /* Une Épée : sa face, son Matériau, la combinaison, la Surcharge, et le compteur d'une Face Croissance */
    const swordOf = n => Math.round((v.dice.sword * fx(n) * m('E') + grown(n) * v.basic.dmg / p.baseDmg) * over), swords = SW.map(d => swordOf(d.n)), steel = c.hand.filter((h, n) => steelOn(n)).length * v.dice.steel;
    const plan = [
      SW.length && `<span style="--fc:${KIND_I.E[1]}">${i('combat', 13)} ${swords.every(x => x === swords[0]) ? `${SW.length} × ${R.fmt(swords[0])}` : swords.map(x => R.fmt(x)).join(' + ')}</span>`,
      (SH.length || steel) && `<span style="--fc:${KIND_I.B[1]}">${i('shield', 13)} +${R.fmt(Math.round(v.dice.shield * sumx(SH) * m('B')) + steel)}</span>`,
      OV.length && `<span style="--fc:${KIND_I.S[1]}">${i('zap', 13)} ${t(`Compétence +${num(chargeUp)}`, `Skill +${num(chargeUp)}`)}</span>`,
      HE.length && (famUp ? `<button class="dnjhealto" data-rg="healto" style="--fc:${KIND_I.H[1]}" aria-label="${t('Qui reçoit le Soin ? Touche pour changer', 'Who gets the Heal? Tap to switch')}">${i('heart', 13)} +${healAmt} ${i('right', 11)} ${healTo === 'fam' ? t('familier', 'familiar') : t('toi', 'you')}</button>` : `<span style="--fc:${KIND_I.H[1]}">${i('heart', 13)} +${healAmt}</span>`),
      FA.length && `<span style="--fc:${KIND_I.F[1]}">${i('paw', 13)} ${FA.map(d => famWhat(d.n)).join(' · ')}</span>`,
      PO.length && `<span style="--fc:${KIND_I.P[1]}">${i('drop', 13)} +${R.fmt(Math.max(1, Math.round(p.baseDmg * T.poison * sumx(PO) * m('P'))))}</span>`,
      GO.length && `<span style="--fc:${KIND_I.O[1]}">${i('coin', 13)} +${Math.round(T.gold * sumx(GO) * m('O'))}</span>`,
      SW.length && v.dice.weaponReady && `<b>${esc(name(w.name))}</b>`,
      k.crit && `<b>${t('Critique garanti', 'Guaranteed crit')}</b>`, k.again && `<b>${t('1re Rune ×2', '1st Rune ×2')}</b>`].filter(Boolean).join('');
    const banner = k.id ? `<b>${esc(name(D.COMBOS[k.id].name))} <i>${t('Niv.', 'Lv.')} ${k.level}</i></b><strong>×${num(k.mult)}</strong><small>${k.kinds.map(kindName).join(' + ')}</small>`
      : `<b>${t('Aucune combinaison', 'No combination')}</b><strong>×1</strong><small>${t('Touche pour voir les combinaisons', 'Tap to see the combinations')}</small>`;
    /* Ce que vaut un dé verrouillé en ce moment, avec la combinaison en cours (avant les Runes) */
    const dieValue = n => { const kind = asK(n), x = fx(n), plus = steelOn(n) ? v.dice.steel : 0, also = plus && kind !== 'B' ? ` ${i('shield', 9)}+${R.fmt(plus)}` : '';
      return (kind === 'E' ? `${i('combat', 9)}${R.fmt(swordOf(n))}` : kind === 'B' ? `${i('shield', 9)}+${R.fmt(Math.round(v.dice.shield * x * m('B')) + plus)}` : kind === 'H' ? `${i('heart', 9)}+${Math.max(1, Math.round((pv.faceHeal || 0) * x * m('H')))}` : kind === 'F' ? famWhat(n) : kind === 'S' ? `${i('zap', 9)}+${num(Math.round(x * m('S') * 100) / 100)}`
        : kind === 'P' ? `${i('drop', 9)}+${R.fmt(Math.max(1, Math.round(p.baseDmg * T.poison * x * m('P'))))}` : kind === 'V' ? '—' : `${i('coin', 9)}+${Math.round(T.gold * x * m('O'))}`) + also; };
    const mirroring = aim && aim.id === 'miroir';
    const dice = c.hand.map((h, n) => { const d = D.FACES[h.f], mat = mats[n], real = D.FACES[hand[n]], ice = can.frozen === n || (c.pinned || []).includes(n), fire = can.burnt === n, hex = can.cursed === n, hot = k.id && k.kinds.includes(k.as[n]);
      const pick = mirroring && (aim.from == null ? !hex : aim.from !== n && c.hand[aim.from].f !== h.f);
      return `<button class="dnjdie${h.lock ? ' lock' : ''}${ice ? ' frozen' : ''}${fire ? ' burnt' : ''}${hex ? ' cursed' : ''}${hot ? ' hot' : ''}${mat ? ' mat-' + mat : ''}${h.dead ? ' cracked' : ''}${mirroring && aim.from === n ? ' src' : ''}${pick ? ' pick' : ''}" style="--fc:${KIND_I[real.kind][1]}${mat ? ';--mc:' + MAT_UI[mat][0] : ''}" data-rg="die" data-k="${n}" aria-pressed="${h.lock}" aria-label="${t('Dé', 'Die')} ${n + 1} : ${esc(name(d.name))}${h.lock ? ', ' + t('verrouillé', 'locked') : ''}${ice ? ', ' + t('gelé', 'frozen') : ''}${fire ? ', ' + t('en flammes', 'on fire') : ''}${hex ? ', ' + t('maudit', 'cursed') : ''}${mat ? ', ' + esc(name(D.MATS[mat].name)) : ''}${h.dead ? ', ' + t('brisé', 'shattered') : ''}${d.copy ? ', ' + t('copie', 'copies') + ' ' + esc(name(real.name)) : ''}"><span class="dnjcube" aria-hidden="true">${cubeHtml(n, h.f, h.s)}</span>${c.bkinds && c.bkinds[c.slots ? c.slots[n] : n] && c.bkinds[c.slots ? c.slots[n] : n] !== 'classique' ? `<u class="dnjtype" style="--tc:${D.TYPES[c.bkinds[c.slots ? c.slots[n] : n]].color}">${esc(typeShort(c.bkinds[c.slots ? c.slots[n] : n]))}</u>` : ''}${mat ? `<u class="dnjmatt">${matName(mat)}</u>` : ''}${d.copy ? `<b class="dnjecho">${i(KIND_I[real.kind][0], 12)}</b>` : ''}${real.grow ? `<i class="dnjcnt">+${R.fmt(grown(n))}</i>` : ''}${h.lock || ice ? `<s>${i(ice ? 'snow' : 'lock', 12)}</s>` : ''}${fire ? `<em class="dnjsabo">${i('camp', 11)}−${R.fmt(can.burn)}</em>` : ''}${hex ? `<em class="dnjsabo">${i('skull', 11)}</em>` : ''}${(h.lock || ice) && !hex && !h.dead ? `<q class="dnjdval" style="--fc:${KIND_I[k.as[n]][1]}">${dieValue(n)}</q>` : ''}</button>`; }).join('');
    /* Potion à cible : le bandeau de combinaison laisse la place à la consigne, sans bouger le reste */
    const aimBar = aim ? `<div class="dnjaim" role="status">${potBtn(aim.id)}<span>${aim.id === 'entrave' ? t('Touche un dé de l’ennemi pour le briser.', 'Tap one of the enemy’s dice to break it.') : aim.from == null ? t('Touche le dé à copier.', 'Tap the die to copy.') : t(`Dé n° ${aim.from + 1} choisi. Touche le dé qui prend sa face.`, `Die no. ${aim.from + 1} picked. Tap the die that takes its face.`)}</span><button data-rg="unaim">${t('Annuler', 'Cancel')}</button></div>` : '';
    const rollBtn = can.rolls > 0 || !can.force ? `<button class="dnjbtn" data-rg="roll" ${can.reroll ? '' : 'aria-disabled="true"'}>${i('repeat', 16)} ${t('Relancer', 'Reroll')} (${can.rolls}/${can.rollsMax})</button>`
      : `<button class="dnjbtn force" data-rg="force" aria-label="${t(`Forcer une relance pour ${can.forceCost} PV`, `Force a reroll for ${can.forceCost} HP`)}">${t(`Forcer (−${Math.round(E.FORCE.cost * 100)} % PV)`, `Force (−${Math.round(E.FORCE.cost * 100)}% HP)`)}</button>`;
    const weaponLine = v.dice.weaponReady ? t(`${name(w.name)} prête : ta 1re Épée devient l’Attaque d’arme`, `${name(w.name)} ready: your 1st Sword becomes the Weapon attack`) : t(`${name(w.name)} : prête dans ${v.dice.weaponIn} tour${v.dice.weaponIn > 1 ? 's' : ''}, ou tout de suite après une Parade parfaite`, `${name(w.name)}: ready in ${v.dice.weaponIn} turn${v.dice.weaponIn > 1 ? 's' : ''}, or right after a Perfect Parry`);
    /* 12.81.0 : la scène. À gauche de l'ennemi, ton camp : le héros en pied et, s'il se bat, le familier, placé selon sa posture (devant, à côté, derrière). Toucher le familier change sa posture. */
    const heroSrc = (() => { try { const a = pclArt((S.attr || {}).cls || 'g'); return a ? `hero/${a}.webp` : ''; } catch (e) { return ''; } })();
    const famPic = (() => { try { if (!p.familiar || typeof compOn !== 'function' || !compOn()) return ''; const k = compOf(); return k && k.st >= 0 && k.img ? k.img : ''; } catch (e) { return ''; } })();
    const famUnit = p.familiar && (famPic || c.famMax) ? `<${c.famMax && c.famHp > 0 ? 'button data-rg="fampos"' : 'span'} class="dnjafam${c.famMax && c.famHp <= 0 ? ' ko' : ''}" aria-label="${c.famMax ? t('Familier : touche pour changer de posture', 'Familiar: tap to change stance') : t('Ton familier', 'Your familiar')}">${famPic ? `<img src="${esc(famPic)}" alt="" draggable="false">` : i('paw', 26)}${c.famMax ? `<i class="dnjafhp"><u style="width:${Math.max(0, Math.min(100, Math.round(100 * c.famHp / c.famMax)))}%"></u></i>` : ''}</${c.famMax && c.famHp > 0 ? 'button' : 'span'}>` : '';
    const allies = !heroSrc && !famUnit ? '' : `<div class="dnjallies p-${c.famMax ? c.famPos : 'side'}" aria-hidden="${famUnit && c.famMax ? 'false' : 'true'}">${heroSrc ? `<span class="dnjahero"><img src="${esc(heroSrc)}" alt="" draggable="false"></span>` : ''}${famUnit}</div>`;
    /* 12.77.0 : jauge de Compétence, entre Relancer et Lancer la barre. Pleine, le bouton s'allume et lance la Compétence. */
    const skillBtn = `<button class="dnjbtn dnjskill${can.cast ? ' ready' : ''}" data-rg="cast" aria-label="${esc(name(s.name))} : ${can.cast ? t('prête, touche pour la lancer', 'ready, tap to fire') : t(`jauge ${num(can.charge)} sur ${can.chargeNeed}`, `gauge ${num(can.charge)} of ${can.chargeNeed}`)}">${i('star', 15)}<b data-rg-sk>${num(can.charge)}/${can.chargeNeed}</b></button>`;
    const raid = c.raid11 ? raidMeta || {} : null, raidDmg = raid ? RaidDice.damage(c) : 0;
    /* 12.88.0 : sbires. Posés devant le chef ; on touche un ennemi pour le viser (action aim). La cible porte un repère doré. */
    const packOn = !!c.adds && c.adds.some(a => a.hp > 0), aimK = packOn && c.aim != null && c.adds[c.aim] && c.adds[c.aim].hp > 0 ? c.aim : null;
    const addsHtml = !c.adds ? '' : `<div class="dnjadds n${c.adds.length}">${c.adds.map((a, k) => `<button class="dnjadd${a.hp <= 0 ? ' gone' : ''}${aimK === k ? ' aimed' : ''}" data-rg="aim" data-k="${k}" data-rg-add="${k}" ${a.hp <= 0 ? 'disabled aria-hidden="true"' : ''} aria-pressed="${aimK === k}" aria-label="${t(`Sbire ${k + 1} : ${a.hp} PV sur ${a.maxHp}, frappe ${a.dmg} à chaque tour. Touche pour le viser.`, `Minion ${k + 1}: ${a.hp} of ${a.maxHp} HP, hits for ${a.dmg} each turn. Tap to target it.`)}"><em>${i('combat', 10)}${R.fmt(a.dmg)}</em>${enemyArt(c.enemy.id, 'mob')}<i class="dnjaddhp"><u style="width:${Math.max(0, Math.min(100, Math.round(100 * a.hp / a.maxHp)))}%"></u></i><b>${R.fmt(a.hp)}</b></button>`).join('')}</div>`;
    /* 12.87.0 : bilan du tour. On joue la volée « à blanc » (le moteur est pur et rend un nouvel état) : ce que l'ennemi perd, ce que tu perds après sa riposte. */
    const fore = (() => { if (c.over) return null; try { const o = E.act(c, {type: 'volley'}), n = o && o.state; if (!n || n === c || o.error) return null;
      const ended = n.over || n.turn !== c.turn; return {add: aimK != null ? {loss: Math.max(0, c.adds[aimK].hp - n.adds[aimK].hp), dead: n.adds[aimK].hp <= 0} : null, foe: Math.max(0, Math.round(c.enemy.hp - Math.max(0, n.enemy.hp))), me: Math.round(p.hp - Math.max(0, n.player.hp)), kill: n.over === 'win', dead: n.over === 'lose', ended, fam: c.famMax && ended ? Math.max(0, c.famHp - Math.max(0, n.famHp || 0)) : 0}; } catch (e) { return null; } })();
    const foreHtml = !fore ? '' : `<div class="dnjfore${fore.dead ? ' dead' : ''}" role="status" aria-label="${t('Ce qui arrive si tu lances la barre maintenant', 'What happens if you launch the bar now')}"><small>${t('Si tu lances', 'If you launch')}</small>${fore.kill ? `<b class="win">${i('skull', 13)} ${t('L’ennemi meurt', 'The enemy dies')}</b>` : fore.add && fore.add.dead ? `<b class="win">${i('skull', 13)} ${t('Le sbire meurt', 'The minion dies')}</b>${fore.foe > 0 ? `<b class="hit">${i('combat', 13)} −${R.fmt(fore.foe)} ${t('au chef', 'to the leader')}</b>` : ''}` : fore.add ? `<b class="hit">${i('combat', 13)} −${R.fmt(fore.add.loss)} ${t('au sbire', 'to the minion')}</b>` : `<b class="hit">${i('combat', 13)} ${raid && !c.raid11.wave ? '+' : '−'}${R.fmt(raid && !c.raid11.wave ? Math.max(0, RaidDice.damage(E.act(c, {type: 'volley'}).state) - raidDmg) : fore.foe)} ${raid && !c.raid11.wave ? t('au boss', 'on the boss') : t('à l’ennemi', 'to the enemy')}</b>`}${fore.kill ? '' : fore.dead ? `<b class="die">${i('heart', 13)} ${t('Tu meurs', 'You die')}</b>` : !fore.ended ? `<b class="safe">${t('puis tu rejoues', 'then you play again')}</b>` : fore.me > 0 ? `<b class="hurt">${i('heart', 13)} −${R.fmt(fore.me)} ${t('pour toi', 'for you')}</b>` : `<b class="safe">${i('shield', 13)} ${fore.me < 0 ? '+' + R.fmt(-fore.me) + ' ' + t('PV', 'HP') : t('Tu ne perds rien', 'You lose nothing')}</b>`}${fore.fam > 0 && !fore.kill ? `<b class="hurt">${i('paw', 13)} −${R.fmt(fore.fam)}</b>` : ''}</div>`;
    const ghost = (cur, max, loss) => loss > 0 && max > 0 ? `<u class="dnjghost" style="left:${Math.max(0, Math.min(100, (cur - loss) / max * 100))}%;width:${Math.max(0, Math.min(100, Math.min(cur, loss) / max * 100))}%"></u>` : '';
    const withGhost = (bar, g) => g ? bar.replace('</span>', g + '</span>') : bar;
    return `${top(r, raid ? (c.raid11.wave ? t(`Expédition · Vague ${c.raid11.wave}/${RaidDice.WAVES.length}`, `Expedition · Wave ${c.raid11.wave}/${RaidDice.WAVES.length}`) : t(`Boss de raid · Tour ${Math.min(c.turn, RaidDice.TURNS)}/${RaidDice.TURNS}`, `Raid boss · Turn ${Math.min(c.turn, RaidDice.TURNS)}/${RaidDice.TURNS}`)) : t(`Étage ${c.floor}`, `Floor ${c.floor}`) + ' · ' + t(`Tour ${c.turn}`, `Turn ${c.turn}`))}
      ${belt(r)}${runeBar(c.runes, true)}
      <div class="dnjstage">
        <div class="dnjenemy"><div class="dnjintent">${foeDiceHtml(c)}</div><div class="dnjduel">${allies}<div class="dnjfoes"><div ${packOn ? 'data-rg="aim" data-k="-1" role="button" tabindex="0" ' : ''}class="dnjport${packOn ? ' pick' + (aimK == null ? ' aimed' : '') : ''} ${c.enemy.tier}${(raid && raid.art) || isCut(c.enemy.id) ? ' cut' : ''}${raid && raid.art && !c.raid11.wave ? ' boss' : ''}${c.over === 'win' ? ' slain' : ''}">${raid && raid.art ? `<img src="${esc(raid.art)}" alt="" draggable="false">` : enemyArt(c.enemy.id, c.enemy.tier)}</div>${addsHtml}</div></div>
          <div class="dnjunder"><div class="dnjufoe">          <div class="dnjnamerow"><b class="dnjname">${esc(raid && raid.name ? raid.name : name(def.name))}</b></div>${raid && !c.raid11.wave ? `<div class="dnjraidhit" role="status">${i('combat', 14)} ${t(`Dégâts au boss : <b>${R.fmt(raidDmg)}</b>`, `Boss damage: <b>${R.fmt(raidDmg)}</b>`)}${c.raid11.broken ? ` <small class="dnjraidbrk">${t('Boss brisé × 1,5', 'Boss broken × 1.5')}</small>` : ''}</div>` : withGhost(hpBar(c.enemy.hp, c.enemy.maxHp, 'ehp', '#ef4444'), fore ? ghost(c.enemy.hp, c.enemy.maxHp, fore.foe) : '')}</div><div class="dnjume"><span class="dnjshield${p.shield > 0 ? ' on' : ''}">${i('shield', 15)}<b data-rg-sh>${R.fmt(p.shield)}</b></span><span class="dnjhp">${i('heart', 14)}${withGhost(hpBar(p.hp, p.maxHp, 'php', '#22c55e'), fore && fore.ended && !fore.kill ? ghost(p.hp, p.maxHp, fore.me) : '')}</span></div></div><div class="dnjchips dnjfoechips">${packOn ? `<span class="dnjchip gold dnjaimtip">${i('target', 12)} ${aimK == null ? t('Cible : le chef', 'Target: the leader') : t(`Cible : sbire ${aimK + 1}`, `Target: minion ${aimK + 1}`)} · ${t('touche un ennemi', 'tap an enemy')}</span>` : ''}<button class="dnjpass ${c.enemy.tier}" data-rg="tip" data-k="foe" aria-label="${t('Passif de l’ennemi', 'Enemy passive')}">${c.sealBreak ? `<s>${esc(name(def.passive.name))}</s>` : esc(name(def.passive.name))}<u>?</u></button>${c.curse || c.affix ? `<button class="dnjpass hex" data-rg="tip" data-k="hex" aria-label="${c.curse ? t('Malédiction de Boss', 'Boss Curse') : t('Affixe d’Élite', 'Elite Affix')}">${i(c.curse ? 'skull' : 'star', 12)}${esc(name((c.curse ? E.CURSES[c.curse] : E.AFFIXES[c.affix]).name))}${c.curse2 ? ' +1' : ''}</button>` : ''}${chips}</div>${!raid && c.enemy.tier === 'boss' && c.turn <= 1 && BOSS_LORE[c.enemy.id] ? `<small class="dnjlore">${esc(name(BOSS_LORE[c.enemy.id]))}</small>` : ''}</div>
      </div>
      <div class="dnjme"><div class="dnjrow">${fam}<span class="dnjchips">${mine}</span></div></div>
      <div class="dnjdicebox">
        <div class="dnjpiles">${c.bag ? `<button class="dnjpile dnjbag" data-rg="tip" data-k="dice" data-tab="sac" aria-label="${t(`Pioche : ${c.pile.length} dés. Touche pour voir ton sac.`, `Draw pile: ${c.pile.length} dice. Tap to see your bag.`)}">${i('bag', 15)}<b data-rg-pile>${c.pile.length}</b><small>${t('Pioche', 'Draw')}</small></button>` : ''}${aimBar || `<button class="dnjcombo${k.id ? ' on' : ''}" data-rg="tip" data-k="dice" data-tab="combos" aria-label="${t('Combinaisons et dés', 'Combinations and dice')}">${banner}</button>`}${c.bag && (c.bag.length >= 10 || c.disc.length) ? `<button class="dnjpile dnjdisc" data-rg="tip" data-k="dice" data-tab="sac" aria-label="${t(`Défausse : ${c.disc.length} dés. Touche pour voir ton sac.`, `Discard: ${c.disc.length} dice. Tap to see your bag.`)}">${i('repeat', 15)}<b data-rg-disc>${c.disc.length}</b><small>${t('Défausse', 'Discard')}</small></button>` : ''}</div>
        <div class="dnjdice">${dice}</div>
        <div class="dnjplan">${plan || `<span>${t('Cette volée ne fait rien', 'This volley does nothing')}</span>`}</div>
        ${foreHtml}${v.dice.weaponReady ? `<div class="dnjwline"><small>${esc(weaponLine)}</small></div>` : ''}
        <div class="dnjdbtns">${rollBtn}${skillBtn}<button class="dnjbtn primary" data-rg="volley">${i('zap', 16)} ${t('Lancer la barre', 'Launch the bar')}</button></div>
      </div>`;
  }

  function runeCard(id, act, extra = '', ed = null) {
    const rune = {id, ...(ed ? {ed} : {})}, d = R.get(id);
    return `<button class="dnjoffer" data-rg="${act}" data-id="${id}" ${extra}>${runeTile(rune)}<span><b style="color:${RAR[d.rarity][2]}">${esc(runeName(rune))}</b><em>${name(RAR[d.rarity])}</em><small>${esc(runeText(rune))}</small>${edLine(rune)}</span><i class="dnjkind">${t('RUNE', 'RUNE')}</i></button>`;
  }
  function rewardView() {
    const r = run(), w = r.pending;
    if (w.choose) return `${top(r, t('Barre pleine', 'Bar full'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Quelle Rune remplacer ?', 'Which Rune to replace?')}</b><small>${t(`Tu prends ${name(R.get(w.choose).name)}.`, `You take ${name(R.get(w.choose).name)}.`)}</small></div>
      ${r.runes.map((x, k) => x ? `<button class="dnjoffer" data-rg="replace" data-k="${k}">${runeTile(x)}<span><b>${esc(runeName(x))}</b><small>${esc(runeText(x))}</small></span></button>` : '').join('')}</div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="unchoose">${t('Retour', 'Back')}</button></div>`;
    if (w.bossRelics && w.bossRelics.length) return `${top(r, t('Gardien vaincu', 'Guardian defeated'))}<div class="dnjbody"><div class="dnjtitle"><h2>${t('Relique de Boss', 'Boss Relic')}</h2><p>${t('Choisis-en une. Chacune a un gros bonus et une contrepartie, pour toute la run.', 'Pick one. Each has a big bonus and a drawback, for the whole run.')}</p></div>
      ${w.bossRelics.map(id => `<button class="dnjoffer dnjbossrel" data-rg="bossrelic" data-id="${id}" style="--pc:${REL_I[id][1]}">${relBtn(id)}<span><b style="color:${REL_I[id][1]}">${esc(name(E.RELICS[id].name))}</b><small>${esc(name(E.RELICS[id].desc)).replace(/(Mais|But) /, '<br><u>$1</u> ')}</small></span><i class="dnjkind rel">${t('RELIQUE', 'RELIC')}</i></button>`).join('')}</div>
      <div class="dnjfoot"><button class="dnjlink" data-rg="nobossrelic">${t('N’en prendre aucune', 'Take none')}</button></div>`;
    /* v12.14 : petit Booster de face. On choisit la face d'un dé à remplacer. */
    if (w.facePick && w.face) { const D = E.Dice, dice = D.valid(r.dice) ? r.dice : D.forDeck(r.deck), f = w.face;
      return `${top(r, t('Booster de face', 'Face Booster'))}<div class="dnjbody"><div class="dnjcard"><b>${t(`Sur quelle face poser ${name(D.FACES[f].name)} ?`, `Which face gets ${name(D.FACES[f].name)}?`)}</b><small>${t('La face choisie est remplacée pour toute la run.', 'The chosen face is replaced for the whole run.')}</small>
        <div class="dnjdpick">${dice.map((d, n) => `<div><b>${t('Dé', 'Die')} ${n + 1}</b>${d.map((x, side) => `<button data-rg="giftface" data-k="${n}" data-s="${side}" style="--fc:${KIND_I[D.FACES[x].kind][1]}" aria-label="${t('Dé', 'Die')} ${n + 1}, ${esc(name(D.FACES[x].name))}">${faceHtml(x, 20)}</button>`).join('')}</div>`).join('')}</div></div></div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="giftback">${t('Retour', 'Back')}</button></div>`; }
    const eds = w.eds || {};
    const body = w.rune ? `<div class="dnjcard"><b>${t('Rune trouvée', 'Rune found')}</b></div>${runeCard(w.rune, 'take', '', eds[w.rune])}`
      : w.offer && w.offer.length ? `<p class="dnjsub"><b>${t('Choisis une récompense', 'Pick a reward')}</b> ${w.alt ? t(`1 Rune parmi ${w.offer.length}, ou de l’Or.`, `1 Rune out of ${w.offer.length}, or Gold.`) : t(`1 Rune parmi ${w.offer.length}.`, `1 Rune out of ${w.offer.length}.`)}</p>${w.offer.map(id => runeCard(id, 'take', '', eds[id])).join('')}` : '';
    const head = w.title || t('Victoire', 'Victory');
    const scrollCard = (k, right = '') => `${scrollTile(k)}<span><b style="color:${ACT_I[k][1]}">${esc(name(E.MASTERY[k].name))}</b><small>${esc(name(E.MASTERY[k].desc))}</small></span>${right}`;
    const KF = w.face && E.Dice.FACES[w.face] ? KIND_I[E.Dice.FACES[w.face].kind][1] : '#fff';
    const loot = (w.clean ? `<div class="dnjclean">${i('shield', 16)}<span><b>+${w.clean} ${t('Or : Combat propre', 'Gold: Clean fight')}</b><small>${t('Combat gagné sans perdre un seul PV. Les dégâts bloqués par le Bouclier ne comptent pas.', 'Fight won without losing a single HP. Damage blocked by Shield does not count.')}</small></span></div>` : '')
      + (w.lost || []).map(id => `<div class="dnjoffer grim">${runeTile({id})}<span><b>${t(`${name(R.get(id).name)} s’est détruite`, `${name(R.get(id).name)} destroyed itself`)}</b><small>${id === 'michel' ? t('Cavendish peut maintenant apparaître en Boutique, jusqu’à la fin de la run.', 'Cavendish can now show up in Shops, until the end of the run.') : id === 'petillant' ? t('Ses 10 combats sont passés.', 'Its 10 fights are over.') : ''}</small></span></div>`).join('')
      + (w.face ? `<button class="dnjoffer" data-rg="giftpick"><span class="dnjrune dnjfacet" style="--rc:${KF}">${faceHtml(w.face, 26)}</span><span><b style="color:${KF}">${t('Booster de face', 'Face Booster')} : ${esc(name(E.Dice.FACES[w.face].name))}</b><small>${esc(name(E.Dice.FACES[w.face].desc))} ${t('Touche pour la poser sur un dé.', 'Tap to put it on a die.')}</small></span></button>` : '')
      + (w.faceTaken ? `<div class="dnjoffer grim"><span class="dnjrune dnjfacet" style="--rc:${KIND_I[E.Dice.FACES[w.faceTaken].kind][1]}">${faceHtml(w.faceTaken, 26)}</span><span><b>${t('Face posée', 'Face set')} : ${esc(name(E.Dice.FACES[w.faceTaken].name))}</b></span></div>` : '')
      + (w.interest ? `<div class="dnjinterest">${i('coin', 16)}<span><b>+${w.interest} ${t('Or d’intérêts', 'Gold interest')}</b><small>${t(`+${E.INTEREST.gain} Or par tranche de ${E.INTEREST.per} Or en poche, ${w.interestCap || E.INTEREST.cap} au plus par combat.`, `+${E.INTEREST.gain} Gold per ${E.INTEREST.per} Gold held, ${w.interestCap || E.INTEREST.cap} at most per fight.`)}</small></span></div>` : '')
      + (w.scroll ? `<div class="dnjoffer grim">${scrollCard(w.scroll)}</div>` : '') + (w.relic ? `<div class="dnjoffer grim">${relBtn(w.relic)}<span><b style="color:${REL_I[w.relic][1]}">${esc(name(E.RELICS[w.relic].name))}</b><small>${esc(name(E.RELICS[w.relic].desc))}</small></span><i class="dnjkind rel">${t('RELIQUE', 'RELIC')}</i></div>` : '')
      + (w.comboTaken ? `<div class="dnjoffer grim">${comboTile(w.comboTaken)}<span><b style="color:${COMBO_UI[w.comboTaken][1]}">${t('Sceau de Combinaison', 'Combination Seal')} : ${esc(name(E.Dice.COMBOS[w.comboTaken].name))}</b><small>${t(`Niv. ${E.Dice.levelOf(r.combos, w.comboTaken)} pour toute la run.`, `Lv. ${E.Dice.levelOf(r.combos, w.comboTaken)} for the whole run.`)}</small></span></div>` : '')
      + (w.combos && w.combos.length ? `<p class="dnjsub rule"><b>${t('Sceau de Combinaison', 'Combination Seal')}</b> ${t('Choisis 1 combinaison parmi 3 : +1 niveau pour toute la run.', 'Pick 1 combination out of 3: +1 level for the whole run.')}</p>${w.combos.map(id => comboCard(id, r.combos, `data-rg="takecombo" data-id="${id}"`)).join('')}` : '')
      + (w.dieTaken ? `<div class="dnjoffer grim">${dieTile(w.dieTaken)}<span><b>${t('Dé ajouté au sac', 'Die added to the bag')} : ${esc(name(E.Dice.TYPES[w.dieTaken].name))}</b><small>${t(`${(r.dice || []).length} dés dans ton sac.`, `${(r.dice || []).length} dice in your bag.`)}</small></span></div>` : '')
      + (w.dice && w.dice.length ? `<p class="dnjsub rule"><b>${t('Un dé pour ton sac', 'A die for your bag')}</b> ${t(`Choisis-en 1 parmi ${w.dice.length}, ou aucun : un sac plus gros est moins régulier.`, `Pick 1 out of ${w.dice.length}, or none: a bigger bag is less consistent.`)}</p>${w.dice.map(id => dieCard(id, `data-rg="takedie" data-id="${id}"`)).join('')}` : '')
      + (w.potion ? `<div class="dnjoffer grim">${potBtn(w.potion)}<span><b style="color:${POT_C[w.potion]}">${esc(name(E.POTIONS[w.potion].name))}</b><small>${esc(name(E.POTIONS[w.potion].desc))}</small></span></div>` : '')
      + (w.potion && w.potionFull ? `<div class="dnjpswap"><small>${t(`Ta ceinture est pleine. Touche une de tes 3 potions pour la remplacer, ou convertis la nouvelle en +${E.POTION_CASH} Or.`, `Your belt is full. Tap one of your 3 potions to replace it, or turn the new one into +${E.POTION_CASH} Gold.`)}</small><div>${(r.potions || []).map((id, k) => id ? `<button class="dnjpsw" data-rg="potswap" data-k="${k}" aria-label="${t('Remplacer', 'Replace')} ${esc(name(E.POTIONS[id].name))}">${potBtn(id)}${esc(name(E.POTIONS[id].name))}</button>` : '').join('')}</div><button class="dnjbtn" data-rg="potcash">${i('coin', 15)} ${t(`Convertir en +${E.POTION_CASH} Or`, `Turn into +${E.POTION_CASH} Gold`)}</button></div>` : '')
      + (w.potionCashed ? `<div class="dnjoffer grim">${potBtn(w.potionCashed)}<span><b>${t(`Potion convertie : +${E.POTION_CASH} Or`, `Potion turned into +${E.POTION_CASH} Gold`)}</b></span></div>` : '');
    return `${top(r, w.title ? name(NODE[r.nodeType] || NODE.mystery) : t(`Étage ${r.floor}`, `Floor ${r.floor}`))}<div class="dnjtitle dnjfixed"><h2>${head}</h2><p>${w.text ? esc(w.text) : `+${w.gold} ${t('Or de run', 'run Gold')}${w.double ? ' ' + t('(doublé)', '(doubled)') : ''}${w.interest ? ' · ' + t(`+${w.interest} d’intérêts`, `+${w.interest} interest`) : ''}${w.bank ? ' · ' + t(`+${w.bank} Banquier`, `+${w.bank} Banker`) : ''}${w.crown ? ' · ' + t(`+${w.crown} Couronne d’Or`, `+${w.crown} Golden Crown`) : ''}${w.clean ? ' · ' + t(`+${w.clean} Combat propre`, `+${w.clean} Clean fight`) : ''}`} · ${t('PV', 'HP')} ${r.hp} / ${r.player.maxHp}</p></div><div class="dnjbody">${body}${loot}</div>
      <div class="dnjfoot">${w.alt ? `<button class="dnjbtn" data-rg="alt">${i('coin', 16)} ${t(`Prendre +${w.alt} Or à la place`, `Take +${w.alt} Gold instead`)}</button>` : `<button class="dnjbtn${w.rune || (w.offer && w.offer.length) ? '' : ' primary'}" data-rg="skip">${w.rune ? t('Laisser la Rune', 'Leave the Rune') : w.offer && w.offer.length ? t('Laisser les Runes', 'Leave the Runes') : t('Continuer', 'Continue')}</button>`}</div>`;
  }
  /* Ambiance du Feu de camp : la lueur qui vacille et des braises qui montent lentement. Valeurs fixes : un redessin ne les fait pas sauter. */
  const campAmb = () => `<div class="dnjfire" aria-hidden="true"><i></i><i></i></div><div class="dnjsparks" aria-hidden="true">${Array.from({length: 10}, (_, k) => `<i style="--x:${((k * 37) % 23 - 11) * 4}px;--dx:${((k * 53) % 17 - 8) * 7}px;--d:${-((k * 1.37) % 7).toFixed(2)}s;--t:${(5.5 + (k * 0.83) % 3.5).toFixed(2)}s;--s:${2 + (k % 3)}px"></i>`).join('')}</div>`;
  /* v12.9 : sélecteur de faces. Étape 1 : un de tes 5 dés. Étape 2 : ses 6 faces à plat, avec leur Matériau et leur Sceau. */
  function facePickView() {
    const r = run(), fp = r.pending.fp, D = E.Dice, dice = D.valid(r.dice) ? r.dice : D.forDeck(r.deck), shop = r.pending.shop;
    const mat = fp.kind === 'temper' && shop && shop.temper ? shop.temper.offer[fp.pick] : null, seal = fp.kind === 'fseal' ? fp.id : null;
    const title = fp.kind === 'temper' ? t('Trempe de Dé', 'Die Tempering') : fp.kind === 'fseal' ? name(D.SEALS[fp.id].name) : name(E.ARCANA[fp.id].name);
    const ask = fp.kind === 'temper' ? t(`Quelles faces deviennent ${matName(mat)} ? (${fp.picks.length}/${fp.need})`, `Which faces become ${matName(mat)}? (${fp.picks.length}/${fp.need})`) : fp.kind === 'fseal' ? t('Quelle face reçoit ce Sceau ?', 'Which face gets this Seal?')
      : fp.id === 'forge' ? t('Quelle face reçoit un Matériau au hasard ?', 'Which face gets a random Material?') : fp.id === 'mue' ? t('Quelle face devient une face spéciale ?', 'Which face becomes a special face?') : t('Quelle face reçoit un Sceau au hasard ?', 'Which face gets a random Seal?');
    const tile = (n, side, size) => { const f = dice[n][side], m = faceMat(n, side), sl = faceSeal(n, side); return `<span class="dnjfpt${m ? ' fm-' + m : ''}" style="--fc:${KIND_I[D.FACES[f].kind][1]}">${faceHtml(f, size)}${sealDot(sl)}</span>`; };
    const picked = (n, side) => fp.picks.some(x => x.die === n && x.side === side), ok = fp.picks.length > 0;
    const full = fp.picks.length >= fp.need;
    const foot = `<div class="dnjfoot"><button class="dnjbtn${full ? ' primary' : ''}" data-rg="fpok" ${ok ? '' : 'disabled'}>${ok ? t(`Valider (${fp.picks.length}/${fp.need})`, `Confirm (${fp.picks.length}/${fp.need})`) : fp.die == null ? t('Choisis un dé', 'Pick a die') : t('Choisis une face', 'Pick a face')}</button><button class="dnjbtn" data-rg="${fp.die == null ? 'fpcancel' : 'fpback'}">${fp.die == null ? t('Annuler', 'Cancel') : t('Autre dé', 'Another die')}</button></div>`;
    if (fp.die == null) return `${top(r, title)}<div class="dnjbody"><div class="dnjcard"><b>${ask}</b><small>${t('Choisis d’abord un dé. Ses 6 faces s’afficheront à plat.', 'Pick a die first. Its 6 faces will be laid out flat.')}</small></div>
      <div class="dnjfpdice">${dice.map((d, n) => { const count = fp.picks.filter(x => x.die === n).length; return `<button data-rg="fpdie" data-k="${n}" class="${count ? 'on' : ''}" aria-label="${t('Dé', 'Die')} ${n + 1}"><b>${t('Dé', 'Die')} ${n + 1}${count ? ` · ${count}` : ''}</b><span>${d.map((_, side) => tile(n, side, 30)).join('')}</span></button>`; }).join('')}</div></div>${foot}`;
    const n = fp.die;
    return `${top(r, title)}<div class="dnjbody"><div class="dnjcard"><b>${ask}</b><small>${t(`Dé ${n + 1} : touche la face à modifier.`, `Die ${n + 1}: tap the face to change.`)}${fp.need > 1 ? ' ' + t('Tu peux en prendre sur plusieurs dés.', 'You can pick faces on several dice.') : ''}</small></div>
      <div class="dnjfaces">${dice[n].map((f, side) => { const m = faceMat(n, side), sl = faceSeal(n, side), same = (mat && m === mat) || (seal && sl === seal);
        return `<button data-rg="fpface" data-k="${side}" class="${picked(n, side) ? 'on' : ''}" ${same ? 'disabled' : ''} aria-pressed="${picked(n, side)}" aria-label="${esc(name(D.FACES[f].name))}">${tile(n, side, 40)}<b>${esc(name(D.FACES[f].name))}</b><small>${[m ? matName(m) : '', sl ? name(D.SEALS[sl].name) : ''].filter(Boolean).join(' · ') || (D.FACES[f].special ? t('face spéciale', 'special face') : t('ordinaire', 'plain'))}</small></button>`; }).join('')}</div></div>${foot}`;
  }
  function campView() {
    const r = run(), heal = E.campHeal(r), can = r.runes.some(x => x && !x.plus);
    const some = r.runes.some(Boolean), gain = Math.round(r.player.maxHp * (1 + E.SHOP.purge)) - r.player.maxHp;
    if (r.pending && r.pending.purge) return `${top(r, t('Épurer', 'Purge'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Quelle Rune retirer pour de bon ?', 'Which Rune to remove for good?')}</b><small>${t(`Elle disparaît de ta barre. En échange : +${gain} PV max.`, `It leaves your bar. In return: +${gain} max HP.`)}</small></div>
      ${r.runes.map((x, k) => x ? `<button class="dnjoffer" data-rg="purge" data-k="${k}">${runeTile(x)}<span><b>${esc(runeName(x))}</b><small>${esc(runeText(x))}</small></span></button>` : '').join('')}</div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="unforge">${t('Retour', 'Back')}</button></div>`;
    if (r.pending && r.pending.trim) { const BV = bagView(), kinds = E.kindsOf(r);
      return `${top(r, t('Alléger le sac', 'Trim the bag'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Quel dé retirer pour de bon ?', 'Which die to remove for good?')}</b><small>${t(`Il quitte ton sac avec ses Matériaux et ses Sceaux. Il te restera ${BV.dice.length - 1} dés : tes autres dés reviendront plus souvent.`, `It leaves your bag with its Materials and Seals. You will have ${BV.dice.length - 1} dice left: your other dice will come back more often.`)}</small></div>
      <div class="dnjfpdice">${BV.dice.map((d, n) => `<button data-rg="trim" data-k="${n}" aria-label="${t('Retirer le dé', 'Remove die')} ${n + 1}"><b style="color:${E.Dice.TYPES[kinds[n]].color}">${n + 1} · ${esc(name(E.Dice.TYPES[kinds[n]].name))}</b><span>${d.map((f, side) => { const m = E.matAt(BV, n, side), sl = (BV.fseals[n] && BV.fseals[n][side]) || null; return `<span class="dnjfpt${m ? ' fm-' + m : ''}" style="--fc:${KIND_I[E.Dice.FACES[f].kind][1]}">${faceHtml(f, 30)}${sealDot(sl)}</span>`; }).join('')}</span></button>`).join('')}</div></div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="unforge">${t('Retour', 'Back')}</button></div>`; }
    if (r.pending && r.pending.forge) return `${top(r, t('Forger', 'Forge'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Quelle Rune améliorer ?', 'Which Rune to upgrade?')}</b><small>${t('La version + a un bonus augmenté de 50 %.', 'The plus version has a 50% bigger bonus.')}</small></div>
      ${r.runes.map((x, k) => x && !x.plus ? `<button class="dnjoffer" data-rg="forge" data-k="${k}">${runeTile(x)}<span><b>${esc(runeName(x))} → +</b><small>${esc(runeText({...x, plus: true}))}</small></span></button>` : '').join('')}</div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="unforge">${t('Retour', 'Back')}</button></div>`;
    const after = Math.min(r.player.maxHp, r.hp + heal), pct = n => Math.round(100 * n / r.player.maxHp);
    return `${top(r, t('Feu de camp', 'Campfire'))}${campAmb()}
      <div class="dnjcampbox"><div class="dnjcamphead"><h2>${t('Feu de camp', 'Campfire')}</h2><p>${E.bagRun(r) && (r.dice || []).length > E.Dice.BAG_MIN ? t('Tu es à l’abri. Un seul choix parmi quatre.', 'You are safe here. One choice out of four.') : t('Tu es à l’abri. Un seul choix parmi trois.', 'You are safe here. One choice out of three.')}</p></div>${E.arcanaOf(r).some(Boolean) || (r.arcanaNeg || []).length ? arcBar(r) : ''}
      <div class="dnjcamp">
        <button class="dnjchoice rest" data-rg="rest"><span class="dnjmed">${i('heart', 34)}</span><b>${t('Se reposer', 'Rest')}</b>
          <span class="dnjhpmini"><i style="width:${pct(after)}%"></i><i style="width:${pct(r.hp)}%"></i></span>
          <strong>${r.hp} → ${after} ${t('PV', 'HP')}</strong><small>${t(`+${after - r.hp} PV, sur ${r.player.maxHp} max`, `+${after - r.hp} HP, out of ${r.player.maxHp} max`)}</small></button>
        <button class="dnjchoice forge" data-rg="toforge" ${can ? '' : 'disabled'}><span class="dnjmed">${i('zap', 34)}</span><b>${t('Forger', 'Forge')}</b>
          <strong>${can ? t('Rune → Rune +', 'Rune → Rune +') : t('Rien à forger', 'Nothing to forge')}</strong><small>${can ? t('Améliore une Rune équipée : bonus augmenté de 50 %.', 'Upgrade an equipped Rune: 50% bigger bonus.') + ((E.BIOMES[r.biome] || {}).campHeal ? ' ' + t(`Forge Abyssale : soigne aussi ${E.forgeHeal(r)} PV.`, `Abyssal Forge: also heals ${E.forgeHeal(r)} HP.`) : '') : t('Aucune Rune à améliorer.', 'No Rune to upgrade.')}</small></button>
        <button class="dnjchoice purge" data-rg="topurge" ${some ? '' : 'disabled'}><span class="dnjmed">${i('drop', 34)}</span><b>${t('Épurer', 'Purge')}</b>
          <strong>${some ? t(`+${gain} PV max`, `+${gain} max HP`) : t('Rien à épurer', 'Nothing to purge')}</strong><small>${some ? t('Retire une Rune pour de bon, pour faire de la place.', 'Remove a Rune for good, to make room.') : t('Ta barre est vide.', 'Your bar is empty.')}</small></button>
      </div>${E.bagRun(r) && (r.dice || []).length > E.Dice.BAG_MIN ? `<button class="dnjbtn dnjtrim" data-rg="totrim">${i('bag', 16)}<span><b>${t('Alléger le sac', 'Trim the bag')}</b><small>${t(`Retire un dé pour de bon (${r.dice.length} dés) : les autres reviennent plus souvent.`, `Remove a die for good (${r.dice.length} dice): the others come back more often.`)}</small></span></button>` : ''}</div>`;
  }
  /* Chaque combinaison a sa teinte et son motif, pour ne plus voir 3 vignettes identiques */
  const COMBO_UI = {paire: ['×2', '#7dd3fc', 190], double: ['2+2', '#8fd05a', 85], brelan: ['×3', '#f5b942', 0], full: ['3+2', '#fb923c', -22], carre: ['4/5', '#ef6b6b', -48]};
  const comboTile = id => `<span class="dnjrune dnjpic dnjcseal" style="--rc:${COMBO_UI[id][1]};--hue:${COMBO_UI[id][2]}deg">${art('shop_combo', i('star', 26))}<u class="dnjmotif">${COMBO_UI[id][0]}</u></span>`;
  const comboCard = (id, levels, attrs) => { const D = E.Dice, lv = D.levelOf(levels, id), up = D.levelUp(levels, id) || levels;
    return `<button class="dnjoffer dnjcoffer" ${attrs} style="--rc:${COMBO_UI[id][1]}">${comboTile(id)}<span><b style="color:${COMBO_UI[id][1]}">${esc(name(D.COMBOS[id].name))}</b><em>${t('Niv.', 'Lv.')} ${lv} → ${lv + 1} · ×${num(D.multOf(levels, id))} → ×${num(D.multOf(up, id))}</em><small>${esc(comboText(id, up))}</small></span></button>`; };
  function shopView() {
    const r = run(), shop = r.pending.shop, cost = E.rerollCost(shop);
    if (r.pending.pick != null) { const it = shop.items[r.pending.pick];
      return `${top(r, t('Barre pleine', 'Bar full'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Quelle Rune remplacer ?', 'Which Rune to replace?')}</b><small>${t(`Tu achètes ${name(R.get(it.id).name)} pour ${it.price} Or. La Rune remplacée est revendue à moitié prix.`, `You buy ${name(R.get(it.id).name)} for ${it.price} Gold. The replaced Rune is sold back at half price.`)}</small></div>
        ${r.runes.map((x, k) => x ? `<button class="dnjoffer" data-rg="shopreplace" data-k="${k}">${runeTile(x)}<span><b>${esc(runeName(x))}</b><em>${t(`Revendue +${E.sellValue(x)} Or`, `Sold back +${E.sellValue(x)} Gold`)}</em><small>${esc(runeText(x))}</small></span></button>` : '').join('')}</div>
        <div class="dnjfoot"><button class="dnjbtn" data-rg="shopback">${t('Retour', 'Back')}</button></div>`; }
    if (r.pending.potPick != null) { const it = shop.potions[r.pending.potPick];
      return `${top(r, t('Ceinture pleine', 'Belt full'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Quelle potion remplacer ?', 'Which potion to replace?')}</b><small>${t(`Tu achètes ${name(E.POTIONS[it.id].name)} pour ${it.price} Or. La potion remplacée est perdue.`, `You buy ${name(E.POTIONS[it.id].name)} for ${it.price} Gold. The replaced potion is lost.`)}</small></div>
        ${(r.potions || []).map((id, k) => id ? `<button class="dnjoffer" data-rg="shoppot" data-k="${k}">${potBtn(id)}<span><b style="color:${POT_C[id]}">${esc(name(E.POTIONS[id].name))}</b><small>${esc(name(E.POTIONS[id].desc))}</small></span></button>` : '').join('')}</div>
        <div class="dnjfoot"><button class="dnjbtn" data-rg="shopback">${t('Annuler', 'Cancel')}</button></div>`; }
    const D = E.Dice, bo = r.pending.boost;
    if (bo && bo.pick == null) return `${top(r, t('Booster de Faces', 'Face Booster'))}<div class="dnjbody"><div class="dnjcard"><b>${t(`Choisis 1 face parmi ${bo.faces ? bo.faces.length : (r.pending.shop.booster.faces || []).length || 3}`, `Pick 1 face out of ${bo.faces ? bo.faces.length : (r.pending.shop.booster.faces || []).length || 3}`)}</b><small>${t(`Elle remplacera une face d’un de tes 5 dés. Prix : ${shop.booster.price} Or.`, `It will replace one face of one of your 5 dice. Price: ${shop.booster.price} Gold.`)}</small></div>
      ${shop.booster.faces.map((f, n) => `<button class="dnjoffer" data-rg="boostpick" data-k="${n}"><span class="dnjrune dnjfacet" style="--rc:${KIND_I[D.FACES[f].kind][1]}">${faceHtml(f, 26)}</span><span><b style="color:${KIND_I[D.FACES[f].kind][1]}">${esc(name(D.FACES[f].name))}${D.FACES[f].rare ? ` <em class="dnjrare">${t('Rare', 'Rare')}</em>` : ''}</b><small>${esc(name(D.FACES[f].desc))}</small></span></button>`).join('')}</div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="boostback">${t('Retour', 'Back')}</button></div>`;
    if (bo) { const f = shop.booster.faces[bo.pick], dice = D.valid(r.dice) ? r.dice : D.forDeck(r.deck);
      return `${top(r, t('Booster de Faces', 'Face Booster'))}<div class="dnjbody"><div class="dnjcard"><b>${t(`Quelle face remplacer par ${name(D.FACES[f].name)} ?`, `Which face to replace with ${name(D.FACES[f].name)}?`)}</b><small>${t('Touche une face d’un de tes dés. Le remplacement vaut pour toute la run.', 'Tap a face on one of your dice. The swap lasts for the whole run.')}</small></div>
        <div class="dnjdpick">${dice.map((d, n) => `<div><b>${t('Dé', 'Die')} ${n + 1}</b>${d.map((x, side) => `<button data-rg="boostface" data-k="${n}" data-s="${side}" style="--fc:${KIND_I[D.FACES[x].kind][1]}" aria-label="${t('Dé', 'Die')} ${n + 1}, ${esc(name(D.FACES[x].name))}">${faceHtml(x, 20)}</button>`).join('')}</div>`).join('')}</div></div>
        <div class="dnjfoot"><button class="dnjbtn" data-rg="boostback">${t('Retour', 'Back')}</button></div>`; }
    /* Trempe de Dé : 1 Matériau parmi 3, puis le dé qui le reçoit */
    const tp = r.pending.temper, matTile = mat => `<span class="dnjmatpick dnjmat mat-${mat}" style="--mc:${MAT_UI[mat][0]}">${i(mat === 'verre' ? 'star' : mat === 'acier' ? 'shield' : 'lock', 24)}</span>`;
    if (tp && tp.pick == null) return `${top(r, t('Trempe de Dé', 'Die Tempering'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Choisis 1 Matériau parmi 3', 'Pick 1 Material out of 3')}</b><small>${t(`Tu le poses ensuite sur ${E.SHOP.temperFaces} faces de ton choix, pour toute la run. Prix : ${shop.temper.price} Or.`, `You then set it on ${E.SHOP.temperFaces} faces of your choice, for the whole run. Price: ${shop.temper.price} Gold.`)}</small></div>
      ${shop.temper.offer.map((mat, n) => `<button class="dnjoffer" data-rg="temperpick" data-k="${n}">${matTile(mat)}<span><b style="color:${MAT_UI[mat][0]}">${esc(matName(mat))}</b><small>${esc(name(MAT_FACE[mat]))}</small></span></button>`).join('')}</div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="boostback">${t('Retour', 'Back')}</button></div>`;

    if (r.pending.comboPick) return `${top(r, t('Sceau de Combinaison', 'Combination Seal'))}<div class="dnjbody"><div class="dnjtitle small"><h2>${t('Choisis 1 combinaison parmi 3', 'Pick 1 combination out of 3')}</h2><p>${t(`Elle gagne +1 niveau pour toute la run. Prix : ${shop.combo.price} Or.`, `It gains +1 level for the whole run. Price: ${shop.combo.price} Gold.`)}</p></div>
      ${shop.combo.offer.map((id, n) => comboCard(id, r.combos, `data-rg="combobuy" data-k="${n}"`)).join('')}</div>
      <div class="dnjfoot"><button class="dnjbtn" data-rg="boostback">${t('Retour', 'Back')}</button></div>`;
    const tag = it => `<em class="dnjtag${it.sold ? ' sold' : E.poor(r, it.price) ? ' poor' : ''}">${it.sold ? t('Vendu', 'Sold') : `${i('coin', 12)} ${it.price}`}</em>`;
    const items = shop.items.map((it, k) => { const d = R.get(it.id), rune = {id: it.id, ...(it.ed ? {ed: it.ed} : {})};
      return `<button class="dnjware big${it.sold ? ' sold' : ''}" data-rg="tip" data-k="b${k}" aria-label="${esc(runeName(rune))}">${runeTile(rune)}<b style="color:${RAR[d.rarity][2]}">${esc(name(d.name))}</b>${tag(it)}</button>`; }).join('');
    const diceCard = (it, act, pic, title, desc) => it ? `<button class="dnjdcard${it.sold ? ' sold' : ''}" data-rg="${act}" ${it.sold ? 'disabled' : ''} aria-label="${title}"><span class="dnjdart">${art(pic, i('star', 30))}</span><b>${title}</b><small>${desc}</small>${tag(it)}</button>` : '';
    const diceWares = diceCard(shop.booster, 'boost', 'shop_booster', t('Booster de Faces', 'Face Booster'), t(`1 face spéciale parmi ${shop.booster ? shop.booster.faces.length : 3}, à poser sur un dé.`, `1 special face out of ${shop.booster ? shop.booster.faces.length : 3}, to set on a die.`))
      + diceCard(shop.combo, 'combo', 'shop_combo', t('Sceau de Combinaison', 'Combination Seal'), t('+1 niveau à 1 combinaison parmi 3.', '+1 level to 1 combination out of 3.'))
      + diceCard(shop.temper, 'temper', 'shop_trempe', t('Trempe de Dé', 'Die Tempering'), t('1 Matériau parmi 3, à poser sur 2 faces.', '1 Material out of 3, to set on 2 faces.'));
    const cards = [shop.booster, shop.combo, shop.temper].filter(Boolean).length;
    const cards128 = [
      ...(shop.arcana || []).map((it, k) => `<button class="dnjware${it.sold ? ' sold' : ''}" data-rg="tip" data-k="k${k}" aria-label="${esc(name(E.ARCANA[it.id].name))}">${arcTile(it.id)}${tag(it)}</button>`),
      ...(shop.fseal ? [`<button class="dnjware${shop.fseal.sold ? ' sold' : ''}" data-rg="tip" data-k="y" aria-label="${esc(name(D.SEALS[shop.fseal.id].name))}">${fsealTile(shop.fseal.id)}${tag(shop.fseal)}</button>`] : []),
      ...(shop.die ? [`<button class="dnjware${shop.die.sold ? ' sold' : ''}" data-rg="tip" data-k="d" aria-label="${esc(name(D.TYPES[shop.die.id].name))}">${dieTile(shop.die.id)}${tag(shop.die)}</button>`] : []),
      ...(shop.charter ? [`<button class="dnjware${shop.charter.sold ? ' sold' : ''}" data-rg="tip" data-k="h" aria-label="${esc(name(E.CHARTERS[shop.charter.id].name))}">${chaTile(shop.charter.id)}${tag(shop.charter)}</button>`] : [])].join('');
    const smallOnly = [
      ...(shop.scrolls || []).map((it, k) => `<button class="dnjware${it.sold ? ' sold' : ''}" data-rg="tip" data-k="c${k}" aria-label="${esc(name(E.MASTERY[it.id].name))}">${scrollTile(it.id)}${tag(it)}</button>`),
      ...(shop.relic ? [`<button class="dnjware${shop.relic.sold ? ' sold' : ''}" data-rg="tip" data-k="x" aria-label="${esc(name(E.RELICS[shop.relic.id].name))}">${relBtn(shop.relic.id)}${tag(shop.relic)}</button>`] : []),
      ...(shop.seal ? [`<button class="dnjware${shop.seal.sold ? ' sold' : ''}" data-rg="tip" data-k="z" aria-label="${t('Scellé d’Édition', 'Edition seal')} ${name(R.EDITIONS[shop.seal.ed].name)}">${sealTile(shop.seal.ed)}${tag(shop.seal)}</button>`] : []),
      ...(shop.potions || []).map((it, k) => `<button class="dnjware${it.sold ? ' sold' : ''}" data-rg="tip" data-k="q${k}" aria-label="${esc(name(E.POTIONS[it.id].name))}">${potBtn(it.id)}${tag(it)}</button>`)].join('');
    /* petit étal : les Arcanes rejoignent la rangée des petits articles, pour que tout tienne sans défiler */
    const count = h => (h.match(/class="dnjware/g) || []).length, oneRow = count(smallOnly) + count(cards128) <= 5, small = oneRow ? cards128 + smallOnly : smallOnly;
    return `${top(r, t('Boutique', 'Shop'))}
      <div class="dnjpurse"><span>${belt(r)}</span><b>${i('coin', 20)} ${R.fmt(r.gold)}<small>${t('Or de run', 'run Gold')}</small></b></div>
      ${runeBar(r.runes, false)}${(r.charters || []).length ? `<div class="dnjcharters">${r.charters.filter(id => E.CHARTERS[id]).map(id => `<span title="${esc(name(CHA_TEXT[id]))}">${i(E.CHARTERS[id].icon, 11)} ${esc(name(E.CHARTERS[id].name).replace(/^Charte (de la |de l’|du )/, '').replace(/ Charter$/, ''))}</span>`).join('')}</div>` : ''}${E.arcanaOf(r).some(Boolean) || (r.arcanaNeg || []).length ? arcBar(r) : ''}<small class="dnjshophint">${t('Touche une de tes Runes ou de tes Reliques pour la vendre.', 'Tap one of your Runes or Relics to sell it.')}</small>
      <div class="dnjbody dnjstall">
        <div class="dnjshelf"><div class="dnjwares three n${shop.items.length}">${items}</div></div>
        <button class="dnjbtn dnjreroll" data-rg="reroll" ${E.poor(r, cost) ? 'disabled' : ''}>${i('repeat', 16)} ${cost ? t(`Relancer les Runes · ${cost} Or`, `Reroll the Runes · ${cost} Gold`) : t('Relancer les Runes · gratuit', 'Reroll the Runes · free')}</button>
        ${r.infinite ? `<p class="dnjinfnote">${t('Mode Infini : Trempe, Sceau de face et Arcanes se rachètent, 50 % plus cher à chaque achat.', 'Endless Mode: Tempering, Face Seal and Arcana can be bought again, 50% dearer each time.')}</p>` : ''}
        ${diceWares ? `<div class="dnjshelf low"><div class="dnjwares duo${cards > 2 ? ' trio' : cards === 1 ? ' solo' : ''}">${diceWares}</div></div>` : ''}
        ${cards128 && !oneRow ? `<div class="dnjshelf low"><div class="dnjwares">${cards128}</div></div>` : ''}
        ${small ? `<div class="dnjshelf low"><div class="dnjwares${(small.match(/dnjware/g) || []).length > 5 ? ' many' : ''}">${small}</div></div>` : ''}
      </div><div class="dnjfoot"><button class="dnjbtn primary" data-rg="skip">${shop.stall ? t('Continuer vers la carte', 'Continue to the map') : t('Quitter la boutique', 'Leave the shop')}</button></div>`;
  }
  /* Illustration d'un Événement : assets/dungeon/event_<id>.webp, en 720 × 1280 comme le Feu de camp (le sujet dans la moitié haute : le bas est assombri pour le texte) */
  const eventArt = id => 'event_' + id;
  const EVENT_TEXT = {
    altar: [['Autel de sang', 'Blood altar'], ['Un autel couvert de runes rouges réclame un prix.', 'An altar covered in red runes demands a price.']],
    mirror: [['Bassin miroir', 'Mirror pool'], ['L’eau reflète tes Runes. Elle peut en copier une, mais c’est elle qui choisit.', 'The water reflects your Runes. It can copy one, but it chooses which.']],
    smith: [['Forgeron errant', 'Wandering smith'], ['Un forgeron propose de renforcer une de tes Runes, contre de l’Or.', 'A smith offers to strengthen one of your Runes, for Gold.']],
    ambush: [['Coffre gardé', 'Guarded chest'], ['Un coffre brille au fond de la salle. Quelque chose le surveille.', 'A chest glints at the back of the room. Something is watching it.']],
    fontaine: [['Fontaine d’Éther', 'Aether fountain'], ['Une eau pâle coule d’un bassin fendu. Elle brille sans lumière.', 'Pale water runs from a cracked basin. It glows without light.']],
    stele: [['Stèle des Anciens', 'Stele of the Ancients'], ['Une pierre dressée, couverte de noms effacés. Elle écoute.', 'A standing stone, covered in worn-away names. It listens.']],
    ombres: [['Marchand d’Ombres', 'Shadow merchant'], ['Une silhouette ouvre son manteau : un seul objet, à prix cassé. Rien n’est gratuit avec lui.', 'A figure opens its coat: a single item, at a cut price. Nothing is free with him.']],
    coffre: [['Coffre de l’Alchimiste', 'Alchemist’s chest'], ['Un coffre cerclé de fioles vertes. Le fermoir est relié à un fil.', 'A chest ringed with green vials. The clasp is wired.']],
    tome: [['Tome Interdit', 'Forbidden tome'], ['Un livre enchaîné, dont les pages tournent toutes seules.', 'A chained book whose pages turn on their own.']],
    colporteur: [['Colporteur de Runes', 'Rune peddler'], ['Un vieil homme étale des Runes sur un tapis. Tout se paie comptant.', 'An old man lays Runes out on a rug. Cash only.']],
    braises: [['Carrefour des Braises', 'Ember crossroads'], ['Un brasero encore rouge, et une pierre à affûter posée à côté.', 'A brazier still glowing, and a whetstone left beside it.']]
  };
  /* Les deux choix des nouveaux événements : icône, couleur, titre, texte */
  const EVENT_OPT = {
    drink: (o, r) => ['heart', '#7dd3fc', t('Boire l’eau', 'Drink the water'), o.heal ? t(`+${o.heal} PV, et +1 Relance à chaque tour de ton prochain combat.`, `+${o.heal} HP, and +1 Reroll every turn of your next fight.`) : t('+1 PA à chaque tour de ton prochain combat. Aucun soin : tu ne te soignes plus hors combat.', '+1 AP every turn of your next fight. No healing: you no longer heal outside fights.')],
    smash: o => ['flask', '#ffc857', t('Briser la fontaine', 'Smash the fountain'), t(`Une Potion au hasard et +${o.gold} Or, mais −${o.cost} PV.`, `A random Potion and +${o.gold} Gold, but −${o.cost} HP.`)],
    pray: o => ['star', '#c084fc', t('Prière risquée', 'Risky prayer'), t(`1 chance sur 2 : une Rune rare. Sinon, −${o.cost} PV (jamais mortel).`, `1 chance in 2: a rare Rune. Otherwise, −${o.cost} HP (never lethal).`)],
    offer: o => ['coin', '#ffc857', t(`Faire une offrande · ${o.cost} Or`, `Make an offering · ${o.cost} Gold`), t('Une Rune rare, garantie et sans risque.', 'A rare Rune, guaranteed and risk-free.')],
    buyrune: o => ['star', '#c084fc', t(`Acheter une Rune · ${o.cost} Or`, `Buy a Rune · ${o.cost} Gold`), t('Une Rune rare (7 fois sur 10) ou épique (3 fois sur 10), au hasard, même pas encore débloquée.', 'A rare Rune (7 times in 10) or an epic one (3 in 10), at random, even one you have not unlocked.')],
    polish: o => ['zap', '#ffb020', t(`Faire polir une Rune · ${o.cost} Or`, `Have a Rune polished · ${o.cost} Gold`), t('Une de tes Runes, au hasard, passe en version +.', 'One of your Runes, at random, becomes a plus Rune.')],
    engrave: () => ['combat', '#ffb020', t('Graver ta lame', 'Carve your blade'), t('+1 niveau de Maîtrise sur une de tes 4 actions, au hasard.', '+1 Mastery level on one of your 4 actions, at random.')],
    deal: (o, r, ev) => [ev.offer.kind === 'relic' ? REL_I[ev.offer.id][0] : 'star', '#a78bfa', t(`Acheter ${ev.offer.kind === 'relic' ? name(E.RELICS[ev.offer.id].name) : name(R.get(ev.offer.id).name)} · ${o.cost} Or`, `Buy ${ev.offer.kind === 'relic' ? name(E.RELICS[ev.offer.id].name) : name(R.get(ev.offer.id).name)} · ${o.cost} Gold`),
      `${ev.offer.kind === 'relic' ? name(E.RELICS[ev.offer.id].desc) : runeText({id: ev.offer.id})} ${t(`Prix cassé de 30 %. Malédiction : la prochaine Boutique te prend ${o.curse} Or à l’entrée.`, `30% off. Curse: the next Shop takes ${o.curse} Gold at the door.`)}`],
    open: o => ['flask', '#86efac', t('Ouvrir le coffre piégé', 'Open the trapped chest'), t(`2 Potions au hasard (selon la place dans ta ceinture), mais −${o.cost} PV de poison.`, `2 random Potions (if your belt has room), but −${o.cost} HP from poison.`)],
    disarm: o => ['coin', '#ffc857', t('Désamorcer le piège', 'Disarm the trap'), t(`+${o.gold} Or, sans risque.`, `+${o.gold} Gold, no risk.`)],
    read: o => ['drop', '#ef4444', t('Lire les pages maudites', 'Read the cursed pages'), t(`Une de tes Runes, au hasard, gagne +${Math.round(E.EVENT.readDmg * scaleOf().d)} dégâts pour toute la run. Mais −${o.cost} PV.`, `One of your Runes, at random, gains +${Math.round(E.EVENT.readDmg * scaleOf().d)} damage for the whole run. But −${o.cost} HP.`)],
    burn: o => ['zap', '#fb923c', t('Brûler le tome', 'Burn the tome'), t(`+${o.gold} Or et +1 niveau de Maîtrise sur ta Compétence ou ton Arme.`, `+${o.gold} Gold and +1 Mastery level on your Skill or your Weapon.`)],
    warm: o => ['heart', '#fb923c', t('Te réchauffer', 'Warm yourself'), o.heal ? t(`+${o.heal} PV.`, `+${o.heal} HP.`) : t('Aucun soin : tu ne te soignes plus hors combat.', 'No healing: you no longer heal outside fights.')],
    sharpen: (o, r) => ['combat', '#cbd5e1', t('Affûter tes Runes', 'Sharpen your Runes'), t(`Ta Rune la plus à gauche gagne +${Math.round(E.EVENT.sharpen * scaleOf().d)} dégâts pour toute la run.`, `Your leftmost Rune gains +${Math.round(E.EVENT.sharpen * scaleOf().d)} damage for the whole run.`)]
  };
  function eventView() {
    const r = run(), ev = r.pending.event, tx = EVENT_TEXT[ev.id], opts = E.eventOptions(r, ev), main = opts[0];
    const whyOf = o => ({hp: t('Pas assez de PV.', 'Not enough HP.'), full: t('Ta barre de Runes est pleine.', 'Your Rune bar is full.'), none: t('Tu n’as aucune Rune.', 'You have no Rune.'), gold: t('Pas assez d’Or de run.', 'Not enough run Gold.'), max: t('Tes 4 actions sont déjà au niveau maximum.', 'Your 4 actions are already at max level.')})[o.why] || '';
    const why = {hp: t('Pas assez de PV.', 'Not enough HP.'), full: t('Ta barre de Runes est pleine.', 'Your Rune bar is full.'), none: t('Aucune Rune concernée.', 'No eligible Rune.'), gold: t('Pas assez d’Or de run.', 'Not enough run Gold.')}[main.why] || '';
    const card = (act, icon, color, title, text, ok, extra = '') => `<button class="dnjoffer" data-rg="${act}" ${extra} ${ok ? '' : 'disabled'}><span class="dnjrune" style="--rc:${color}">${i(icon, 26)}</span><span><b>${title}</b><small>${text}</small></span></button>`;
    let body = '';
    if (ev.id === 'altar') body = card('event', 'drop', '#ef4444', t(`Sacrifier ${main.cost} PV`, `Sacrifice ${main.cost} HP`), main.ok ? t(`25 % de tes PV max contre une Rune épique au hasard, même une que tu n’as pas encore débloquée. PV actuels : ${r.hp}.`, `25% of your max HP for a random epic Rune, even one you have not unlocked yet. Current HP: ${r.hp}.`) : why, main.ok, 'data-k="sacrifice"');
    else if (ev.id === 'mirror') body = card('event', 'repeat', '#7dd3fc', t('Plonger une Rune', 'Dip a Rune'), main.ok ? t('Copie une de tes Runes au hasard dans un emplacement libre, avec son +.', 'Copies one of your Runes at random into a free slot, plus included.') : why, main.ok, 'data-k="copy"');
    else if (ev.id === 'smith') body = main.ok ? r.runes.map((x, k) => x && !x.plus ? `<button class="dnjoffer" data-rg="event" data-k="upgrade" data-slot="${k}">${runeTile(x)}<span><b>${esc(runeName(x))} → + <em>(${main.cost} ${t('Or', 'Gold')})</em></b><small>${esc(runeText({...x, plus: true}))}</small></span></button>` : '').join('')
      : card('event', 'zap', '#ffb020', t(`Améliorer une Rune (${main.cost} Or)`, `Upgrade a Rune (${main.cost} Gold)`), why, false);
    else if (ev.id !== 'ambush') body = opts.filter(o => EVENT_OPT[o.key]).map(o => { const [icon, color, title, text] = EVENT_OPT[o.key](o, r, ev); return card('event', icon, color, esc(title), o.ok ? esc(text) : esc(text) + ' <b style="color:#ff8a8a">' + whyOf(o) + '</b>', o.ok, `data-k="${o.key}"`); }).join('');
    else body = card('event', 'combat', '#ef4444', t('Ouvrir le coffre', 'Open the chest'), t(`Combat surprise contre ${name(E.ENEMIES[ev.enemy].name)}, 30 % plus fort. Si tu gagnes, l’Or du combat est doublé.`, `Surprise fight against ${name(E.ENEMIES[ev.enemy].name)}, 30% stronger. If you win, the fight’s Gold is doubled.`), true, 'data-k="fight"');
    return `${top(r, name(NODE.mystery))}<div class="dnjevbox"><div class="dnjcamphead"><h2>${name(tx[0])}</h2><p>${name(tx[1])}</p></div><div class="dnjevlist">${body}</div>
      <button class="dnjbtn" data-rg="event" data-k="leave">${t('Passer mon chemin', 'Walk away')}</button></div>`;
  }
  /* Écran de fin de run : tout le récapitulatif, et Rejouer en un toucher */
  /* 12.76.0 : à la fin d'une run, ton familier (ou Barnabé si tu n'en as pas) dit un mot selon ce qui s'est passé.
     La phrase est choisie d'après la seed et l'étage : elle ne change pas quand l'écran se redessine. */
  const QUIP = {
    first: [['Le premier monstre. On va dire que c’était un échauffement.', 'The first monster. Let’s call that a warm-up.'], ['Déjà ? Je n’avais même pas fini de m’installer.', 'Already? I hadn’t even settled in.'], ['On ne le dira à personne.', 'We won’t tell anyone.']],
    bare: [['Aucune Rune ? Même moi, je n’y serais pas allé les mains vides.', 'No Runes? Even I wouldn’t have gone in empty-handed.'], ['La boutique était ouverte, tu sais.', 'The shop was open, you know.'], ['Tu gardais ton Or pour quoi, au juste ?', 'What exactly were you saving your Gold for?']],
    close: [['Il lui restait un souffle. Un seul.', 'It had one breath left. Just one.'], ['Si près. Je préfère ne pas y penser.', 'So close. I’d rather not think about it.']],
    big: [['On y était presque. Enfin, toi. Moi, je regardais.', 'We almost had it. Well, you did. I was watching.'], ['Celui-là, il ne plaisantait pas.', 'That one wasn’t joking.'], ['Tu l’as fait transpirer. C’est déjà ça.', 'You made it sweat. That’s something.']],
    lost: [['Bon. On dit que c’était la faute des dés ?', 'Right. Shall we blame the dice?'], ['La prochaine fois, garde un Bouclier pour moi.', 'Next time, save a Shield for me.'], ['Je n’ai rien vu. Je me cachais.', 'I saw nothing. I was hiding.'], ['Le Donjon gagne cette fois. Cette fois seulement.', 'The Dungeon wins this time. This time only.']],
    won: [['Je n’ai jamais douté. Presque jamais.', 'I never doubted you. Almost never.'], ['Le Boss est tombé. Je réclame la moitié du butin.', 'The Boss is down. I claim half the loot.'], ['On rentre ? J’ai faim.', 'Shall we head home? I’m hungry.'], ['Raconte-le au Village. En exagérant un peu.', 'Tell the Village. Exaggerate a little.']],
    quit: [['On s’en va ? Bon. Le Donjon ne bouge pas.', 'Leaving? Fine. The Dungeon isn’t going anywhere.'], ['Sage décision. Ou pas. Je ne juge pas.', 'Wise call. Or not. I don’t judge.']],
    barn: {lost: [['Tu reviendras. Ils reviennent toujours.', 'You’ll be back. They always come back.'], ['J’ai des Runes en solde, si jamais.', 'I have Runes on sale, just saying.']], won: [['Belle run. Ça mérite de dépenser un peu chez moi.', 'Fine run. That deserves a little spending at my stall.']], quit: [['Prudent. J’aime les clients vivants.', 'Careful. I like my customers alive.']]}
  };
  function quip(L, won, lost) {
    try {
      const h = [...String(L.code || '') + ':' + (L.floor || 0) + ':' + (L.wins || 0)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
      let who = null; try { if (typeof compOn === 'function' && compOn()) { const k = compOf(); if (k && k.st >= 0 && k.img) who = {img: k.img, name: k.name, col: k.col}; } } catch (e) {}
      const kd = L.killer && E.ENEMIES[L.killer.id];
      const key = won ? 'won' : !lost ? 'quit' : (L.floor || 1) <= 1 ? 'first' : !(L.runes || []).length ? 'bare' : L.killer && L.killer.pct <= 15 ? 'close' : kd && kd.tier !== 'mob' ? 'big' : 'lost';
      const pool = who ? QUIP[key] : QUIP.barn[won ? 'won' : lost ? 'lost' : 'quit'], line = pool[h % pool.length];
      if (!who) who = {img: 'shop/barnabe.webp', name: 'Barnabé', col: '#c9a86a'};
      const pitch = .8 + ([...who.name].reduce((x, ch) => x + ch.charCodeAt(0), 0) % 9) * .09; /* une voix par personnage : de grave à aigu */
      return `<div class="dnjquip" data-qk="${h}" data-pitch="${pitch.toFixed(2)}" style="--cc:${who.col || '#c9a86a'}"><img src="${who.img}" alt="" width="72" height="72"><span><b>${esc(who.name)}</b><i class="dnjqt">${esc(t(line[0], line[1]))}</i></span></div>`;
    } catch (e) { return ''; }
  }
  /* 12.76.1 : la phrase s'écrit lettre par lettre, avec une petite syllabe sonore toutes les 2 ou 3 lettres (comme un personnage qui parle).
     Une seule fois par fin de run (quipKey) ; sans animation si le téléphone demande moins de mouvement. */
  let quipKey = '', quipT = 0;
  function quipTalk() {
    const q = el && el.querySelector('.dnjquip'), box = q && q.querySelector('.dnjqt'); if (!box) return;
    if (quipKey === q.dataset.qk) return; quipKey = q.dataset.qk; clearInterval(quipT);
    let still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {} if (still) return;
    const full = box.textContent, pitch = +q.dataset.pitch || 1; let n = 0; box.textContent = ''; box.setAttribute('aria-label', full);
    quipT = setInterval(() => {
      if (!box.isConnected) { clearInterval(quipT); return; }
      n++; box.textContent = full.slice(0, n);
      const ch = full[n - 1]; if (n % 3 === 1 && ch && /[\p{L}\p{N}]/u.test(ch)) RogueSfx.play('talk', pitch * (.92 + Math.random() * .22));
      if (n >= full.length) clearInterval(quipT);
    }, 34);
  }
  function summaryView() {
    const G = st(), L = G.last, b = E.BIOMES[L.biome] || E.BIOMES.catacombes, won = L.boss, lost = L.reason === 'lose';
    const endl = !!(L.infinite && won), cyc = endl ? M.cycleOf((L.abyss || 0) + M.FLOORS) : 0;
    const title = endl ? t('Fin du Mode Infini', 'End of Endless Mode') : lost ? t('Défaite', 'Defeat') : won ? t('Victoire', 'Victory') : t('Run terminée', 'Run over');
    const sub = endl ? (L.abyss ? t(`Donjon vaincu, puis ${L.abyss} étage${L.abyss > 1 ? 's' : ''} de Mode Infini (cycle ${cyc}).`, `Dungeon beaten, then ${L.abyss} floor${L.abyss > 1 ? 's' : ''} of Endless Mode (cycle ${cyc}).`) : t('Donjon vaincu. Le Mode Infini s’arrête avant son premier étage.', 'Dungeon beaten. Endless Mode ends before its first floor.')) : lost ? t(`Tu es tombé à l’étage ${L.floor}.`, `You fell on floor ${L.floor}.`) : won ? t('Le Boss du Biome est vaincu.', 'The Biome Boss is beaten.') : t(`Tu as quitté le Donjon à l’étage ${L.floor}.`, `You left the Dungeon on floor ${L.floor}.`);
    const stat = (icon, label, value) => `<span><small>${label}</small><b>${value}</b></span>`;
    const lv = Object.entries(L.mastery || {}).filter(([, n]) => n > 0);
    return `${top(null, t('Fin de la run', 'End of run'))}<div class="dnjbody">
      <div class="dnjtitle dnjfin ${endl ? 'won endl' : lost ? 'lost' : won ? 'won' : ''}"><h2>${title}</h2><p>${sub}</p></div>
      ${quip(L, won, lost)}
      ${endl ? `<div class="dnjcard tight dnjendl"><div class="dnjsum four">${stat('boss', t('Étage Infini', 'Endless floor'), L.abyss || 0)}${stat('repeat', t('Cycle', 'Cycle'), cyc || '—')}${stat('zap', t('Lancer max', 'Top launch'), R.fmt(L.maxLaunch || L.maxHit || 0))}${stat('star', t('Record', 'Record'), st().abyss || 0)}</div></div>` : ''}
      ${L.launchRecord ? `<div class="dnjinterest abyss">${i('zap', 16)}<span><b>${t(`Nouveau record : lancer de ${R.fmt(L.maxLaunch)}`, `New record: launch of ${R.fmt(L.maxLaunch)}`)}</b><small>${t('Ton meilleur lancer de dégâts, toutes runs confondues.', 'Your best damage launch, across all runs.')}</small></span></div>` : ''}
      <div class="dnjcard tight"><div class="dnjsum four">
        ${stat('mystery', t('Biome', 'Biome'), `<i style="color:${BIO[L.biome] ? BIO[L.biome][2] : '#d9c39a'}">${esc(name(BIO[L.biome] || BIO.catacombes))}</i>`)}${stat('star', t('Palier', 'Tier'), L.tier || 1)}${stat('boss', t('Étage', 'Floor'), `${L.floor}/${L.top || M.FLOORS}${L.infinite ? '+' : ''}`)}${stat('combat', t('Combats', 'Fights'), L.wins)}
        ${stat('key', t('Deck', 'Deck'), esc(name((E.DECKS[L.deck] || E.DECKS.aventurier).name)))}${stat('zap', t('Coup max', 'Max hit'), R.fmt(L.maxHit))}${stat('coin', t('Or de run', 'Run Gold'), R.fmt(L.goldTotal || 0))}${L.code ? `<span><small>Seed</small><b><button class="dnjseedtag" data-rg="copyseed" data-code="${esc(L.code)}" aria-label="${t('Copier la Seed', 'Copy the Seed')}">${esc(L.code)}</button></b></span>` : stat('star', 'Seed', '—')}
      </div></div>
      <div class="dnjinterest">${i('coin', 16)}<span><b>${L.gold ? t(`+${L.gold} Or réel`, `+${L.gold} real Gold`) : t('Aucun Or réel', 'No real Gold')}</b><small>${L.test ? t('Run lancée avec une Clé de test : elle ne rapporte pas d’Or réel.', 'Run started with a test Key: it pays no real Gold.') : L.gold ? t('Versé sur ton compte de chasseur.', 'Paid to your hunter account.') : t('Gagne au moins un combat pour en recevoir.', 'Win at least one fight to earn some.')}</small></span></div>
      ${L.mats ? `<div class="dnjcard"><b>${t('Matériaux', 'Materials')}</b> <span class="small">+${L.mats} ${t('éclats de forge, bois et herbes', 'forge shards, wood and herbs')}</span></div>` : ''}
      ${L.ess ? `<div class="dnjcard"><b>${t('Essence de boss', 'Boss essence')}</b> <span class="small">${t('+1 : 3 Essences forgent un Légendaire garanti à la Forge.', '+1: 3 essences forge a guaranteed Legendary at the Forge.')}</span></div>` : ''}
      ${(L.loot || []).length && typeof Gear !== 'undefined' ? `<div class="dnjcard"><b>${t('Butin d’équipement', 'Gear loot')}</b>${L.loot.map(x => `<div class="dnjloot">${Gear.art(x.it, 40)}<span><b>${esc(Gear.name(x.it))}</b> ${Gear.tag(x.it)}<small>${esc(x.sold ? t(`Sac plein : vendu ${x.sold} Or`, `Bag full: sold for ${x.sold} Gold`) : Gear.typeLine(x.it))}</small></span></div>`).join('')}<button class="dnjbtn" data-rg="gear">${t('Voir mon équipement', 'See my gear')}</button></div>` : ''}
      ${L.killer && E.ENEMIES[L.killer.id] ? `<div class="dnjinterest">${i('elite', 16)}<span><b>${t(`Tombé contre ${name(E.ENEMIES[L.killer.id].name)}`, `Fell to ${name(E.ENEMIES[L.killer.id].name)}`)}</b><small>${t(`Il lui restait ${L.killer.pct} % de ses PV.`, `It had ${L.killer.pct}% of its HP left.`)}</small></span></div>` : ''}
      ${L.abyssRecord ? `<div class="dnjinterest abyss">${i('boss', 16)}<span><b>${t(`Nouveau record : étage Infini ${L.abyss}`, `New record: Endless floor ${L.abyss}`)}</b><small>${t('Ton meilleur étage du Mode Infini, toutes runs confondues.', 'Your best Endless Mode floor, across all runs.')}</small></span></div>` : ''}
      ${L.record ? `<div class="dnjinterest">${i('boss', 16)}<span><b>${t(`Nouveau record : étage ${L.floor}`, `New record: floor ${L.floor}`)}</b><small>${t('Ton meilleur étage, tous Decks confondus.', 'Your best floor across all Decks.')}</small></span></div>` : ''}
      ${L.sealUp ? `<div class="dnjinterest">${i('key', 16)}<span><b>${t(`Sceau gagné : Palier ${L.sealUp}`, `Seal earned: tier ${L.sealUp}`)}</b><small>${esc(name((E.DECKS[L.deck] || E.DECKS.aventurier).name))} · ${esc(name(b.name))}</small></span></div>` : ''}
      ${L.daily ? `<div class="dnjinterest">${i('star', 16)}<span><b>${t('Défi du jour terminé', 'Daily Challenge done')}</b><small>${t('Ton résultat part au classement de ta guilde. Reviens demain pour le suivant.', 'Your result goes to your guild’s ranking. Come back tomorrow for the next one.')}</small></span></div>` : ''}
      ${L.goal && R.get(L.goal) && R.get(L.goal).unlock ? `<div class="dnjinterest">${i('lock', 16)}<span><b>${t(`Prochain objectif : ${name(R.get(L.goal).name)}`, `Next goal: ${name(R.get(L.goal).name)}`)}</b><small>${esc(name(R.get(L.goal).unlock))}</small></span></div>` : ''}
      ${L.tierUp ? `<div class="dnjinterest">${i('star', 16)}<span><b>${t(`Palier ${L.tierUp} ouvert`, `Tier ${L.tierUp} opened`)}</b><small>${esc(name(b.name))}</small></span></div>` : ''}
      ${(L.fresh || []).length ? `<div class="dnjcard"><b>${t('Runes débloquées pour toujours', 'Runes unlocked forever')}</b><div class="dnjsumrunes">${L.fresh.filter(id => R.get(id)).map(id => `<span>${runeTile({id})}</span>`).join('')}</div><small>${L.fresh.filter(id => R.get(id)).map(id => esc(name(R.get(id).name))).join(' · ')}</small></div>` : ''}
      ${L.runes.length || lv.length ? `<div class="dnjcard"><b>${t('Tes Runes à la fin', 'Your Runes at the end')}</b>${L.runes.length ? `<div class="dnjsumrunes">${L.runes.map(x => `<span>${runeTile(x)}</span>`).join('')}</div>` : ''}
        ${lv.length ? `<small>${t('Maîtrise', 'Mastery')} : ${lv.map(([k, n]) => `${name(E.MASTERY[k].name).replace(/^Parchemin (d’|de )|^| scroll$/g, '')} ${t('Niv.', 'Lv.')} ${n + 1}`).join(' · ')}</small>` : ''}</div>` : ''}
      ${(L.relics || []).filter(id => E.RELICS[id]).length ? `<div class="dnjcard"><b>${t('Tes Reliques', 'Your Relics')}</b><div class="dnjlastrel">${L.relics.filter(id => E.RELICS[id]).map(id => relBtn(id)).join('')}</div><small>${L.relics.filter(id => E.RELICS[id]).map(id => esc(name(E.RELICS[id].name))).join(' · ')}</small></div>` : ''}
      ${L.log ? `<div class="dnjmbar dnjlogc"><button data-rg="exportlog">${i('download', 13)}<span>${t('Exporter le log', 'Export log')}</span></button><button data-rg="copylog">${i('copy', 13)}<span>${t('Copier le log', 'Copy log')}</span></button></div>` : ''}
    </div><div class="dnjfoot"><button class="dnjbtn" data-rg="hall">${t('Retour au hall', 'Back to the hall')}</button><button class="dnjbtn primary" data-rg="replay" ${G.keys < 1 ? 'disabled' : ''}>${i('key', 16)} ${G.keys < 1 ? t('Plus de Clé', 'No Key left') : t('Rejouer (1 Clé)', 'Play again (1 Key)')}</button></div>`;
  }
  /* Runes lisibles dans le Grimoire : débloquées, Légendaires (on tombe dessus) et Runes à jeton */
  const readable = () => { const have = new Set(pool()); return R.CATALOG.filter(d => have.has(d.id) || d.rarity === 'legendary' || !!d.token).length; };
  function grimoireView() {
    const have = new Set(pool());
    /* Les Légendaires se lisent toujours : elles ne se débloquent pas, on tombe dessus (Boutique, Autel de sang, butin d'Élite ou de Gardien) */
    const cardOf = d => { const open = have.has(d.id) || d.rarity === 'legendary' || !!d.token, rune = {id: d.id};
      return `<div class="dnjoffer grim${open ? '' : ' locked'}">${open ? runeTile(rune) : `<span class="dnjrune sil${ART.has('rune_' + d.id) ? ' art' : ''}" style="--rc:#3a4050">${art('rune_' + d.id, i(ARCH[d.arch], 26))}<i>${i('lock', 20)}</i></span>`}
        <span><b style="color:${open ? RAR[d.rarity][2] : '#8d95a3'}">${esc(name(d.name))}</b><em>${name(RAR[d.rarity])} · ${E.runeCost({id: d.id})} ${t('Or', 'Gold')}</em><small>${open ? esc(runeText(rune)) : i('lock', 12) + ' ' + esc(name(d.unlock))}</small></span></div>`; };
    /* v12.15.3 : filtres (statut, rareté, famille), toujours visibles en haut de la liste */
    const got = d => have.has(d.id) || d.rarity === 'legendary' || !!d.token;
    const keep = d => (grim.st === 'all' || (grim.st === 'open') === got(d)) && (grim.rar === 'all' || d.rarity === grim.rar) && (grim.arch === 'all' || d.arch === grim.arch);
    const chip = (f, k, label, color) => `<button class="${grim[f] === k ? 'on' : ''}" data-rg="gfilt" data-f="${f}" data-k="${k}" aria-pressed="${grim[f] === k}"${color ? ` data-c style="--c:${color}"` : ''}>${label}</button>`;
    const nOpen = R.CATALOG.filter(got).length, shown = R.CATALOG.filter(keep).length;
    const filters = `<div class="dnjgfilt"><div>${chip('st', 'all', t(`Toutes ${R.CATALOG.length}`, `All ${R.CATALOG.length}`))}${chip('st', 'open', t(`Débloquées ${nOpen}`, `Unlocked ${nOpen}`))}${chip('st', 'locked', t(`À débloquer ${R.CATALOG.length - nOpen}`, `Locked ${R.CATALOG.length - nOpen}`))}</div>
      <div>${chip('rar', 'all', t('Toutes raretés', 'All rarities'))}${['common', 'rare', 'epic', 'legendary'].map(k => chip('rar', k, name(RAR[k]), RAR[k][2])).join('')}</div>
      <div>${chip('arch', 'all', t('Toutes familles', 'All families'))}${GROUPS.filter(([k]) => k !== 'legend').map(([k, label]) => chip('arch', k, `${i(ARCH[k], 12)} ${esc(name(label).split(/,| et | and /)[0])}`)).join('')}</div></div>`;
    return `${top(null, t('Grimoire des Runes', 'Rune Grimoire'))}<div class="dnjbody dnjgrimb">
      <div class="dnjcard"><div class="dnjrow"><b>${t(`${nOpen} Runes sur ${R.CATALOG.length}`, `${nOpen} of ${R.CATALOG.length} Runes`)}</b><small>${t('Débloquée = pour toujours.', 'Unlocked = forever.')}</small></div>
        <small>${t('Chiffres de ton héros : les bonus fixes suivent tes dégâts et ta Parade.', 'Your hero’s numbers: flat bonuses follow your damage and Parry.')}</small></div>
      ${filters}
      ${GROUPS.map(([key, label]) => { const list = R.CATALOG.filter(d => d.arch === key && keep(d)); return list.length ? `<h3 class="dnjh">${name(label)}</h3>${key === 'legend' ? `<small class="dnjlegnote">${t('Très rares : tirage exceptionnel en Boutique, Autel de sang, butin d’Élite ou de Gardien.', 'Very rare: an exceptional Shop draw, the Blood altar, Elite or Guardian loot.')}</small>` : ''}${list.map(cardOf).join('')}` : ''; }).join('')}
      ${shown ? '' : `<p class="dnjgnone">${t('Aucune Rune avec ces filtres.', 'No Rune matches these filters.')}</p>`}
    </div><div class="dnjfoot"><button class="dnjbtn" data-rg="ungrimoire">${t('Retour', 'Back')}</button></div>`;
  }
  function anteView() {
    const r = run(), a = r.pending.ante, d = E.ENEMIES[a.enemy] || {}, o = E.OMENS[a.omen];
    return `${top(r, t('Combat', 'Fight'))}<div class="dnjbody"><div class="dnjhero mini dnjante"><div class="dnjport mob">${enemyArt(a.enemy, 'mob')}</div><h2>${esc(name(d.name))}</h2>${d.passive ? `<p><b>${esc(name(d.passive.name))}</b> : ${esc(name(d.passive.desc))}</p>` : ''}</div>
      <div class="dnjcamp">
        <button class="dnjchoice fightc" data-rg="fight"><span class="dnjmed">${i('combat', 34)}</span><b>${t('Combattre', 'Fight')}</b><small>${t('Si tu gagnes : de l’Or, tes intérêts, puis la Boutique.', 'If you win: Gold, your interest, then the Shop.')}</small></button>
        <button class="dnjchoice dodgec" data-rg="dodge"><span class="dnjmed">${i('wind', 34)}</span><b>${t('Esquiver', 'Dodge')}</b><strong>${esc(name(o.name))}</strong><small>${esc(name(o.desc))} ${t('Mais ni Or, ni Rune, ni intérêts pour cette salle.', 'But no Gold, no Rune and no interest for this room.')}</small></button>
      </div></div>`;
  }
  /* Ceinture pleine : la potion trouvée, puis le choix (remplacer une des 3, ou +10 Or) */
  const potSwap = (r, id) => `<div class="dnjoffer grim">${potBtn(id)}<span><b style="color:${POT_C[id]}">${esc(name(E.POTIONS[id].name))}</b><small>${esc(name(E.POTIONS[id].desc))}</small></span></div>
    <div class="dnjpswap"><small>${t(`Ta ceinture est pleine. Touche une de tes 3 potions pour la remplacer, ou convertis la nouvelle en +${E.POTION_CASH} Or.`, `Your belt is full. Tap one of your 3 potions to replace it, or turn the new one into +${E.POTION_CASH} Gold.`)}</small><div>${(r.potions || []).map((x, k) => x ? `<button class="dnjpsw" data-rg="potswap" data-k="${k}" aria-label="${t('Remplacer', 'Replace')} ${esc(name(E.POTIONS[x].name))}">${potBtn(x)}${esc(name(E.POTIONS[x].name))}</button>` : '').join('')}</div><button class="dnjbtn" data-rg="potcash">${i('coin', 15)} ${t(`Convertir en +${E.POTION_CASH} Or`, `Turn into +${E.POTION_CASH} Gold`)}</button></div>`;
  const noteView = () => { const r = run();
    /* La suite d'un Événement garde son décor et sa mise en page */
    if (r.pending.ev && EVENT_TEXT[r.pending.ev]) return `${top(r, name(NODE.mystery))}<div class="dnjevbox"><div class="dnjcamphead"><h2>${name(EVENT_TEXT[r.pending.ev][0])}</h2><p>${esc(r.pending.note)}</p></div>${(r.pending.lost || []).length ? `<div class="dnjevlist">${potSwap(r, r.pending.lost[0])}</div>` : ''}<button class="dnjbtn primary" data-rg="skip">${t('Continuer', 'Continue')}</button></div>`;
    return `${top(r, name(NODE[r.nodeType] || NODE.mystery))}<div class="dnjbody"><div class="dnjhero mini">${i(r.nodeType === 'shop' ? 'shop' : 'mystery', 34)}<h2>${name(NODE[r.nodeType] || NODE.mystery)}</h2><p>${esc(r.pending.note)}</p></div>${(r.pending.lost || []).length ? potSwap(r, r.pending.lost[0]) : ''}</div><div class="dnjfoot"><button class="dnjbtn primary" data-rg="skip">${t('Continuer', 'Continue')}</button></div>`; };
  /* v12.10 : après le Boss final, la Victoire est acquise (Palier, Sceau, déblocages). Deux boutons : continuer en Mode Infini, ou retour au menu. */
  const bossWinView = () => { const r = run(), G = st(), best = G.abyss || 0; return `${top(r, t('Victoire', 'Victory'))}<div class="dnjbody"><div class="dnjtitle dnjfin won"><h2>${t('Le Donjon est vaincu', 'The Dungeon is beaten')}</h2><p>${t(`Ta Victoire est validée (+${payout(r)} Or réel au retour). Tu peux t’arrêter là, ou pousser ton build en Mode Infini.`, `Your Victory is locked in (+${payout(r)} real Gold when you return). You can stop here, or push your build in Endless Mode.`)}</p></div>
    <div class="dnjinterest abyss">${i('repeat', 16)}<span><b>${t('Mode Infini', 'Endless Mode')}</b><small>${t(`Des cycles de ${M.CYCLE} étages, clos par un Boss, en changeant de Biome à chaque cycle. Les PV ennemis sont multipliés à chaque étage (×${num(M.growth(1))} au cycle 1, ×${num(M.growth(2))} au cycle 2, ×${num(M.growth(3))} au cycle 3...) ; leurs coups ne prennent que +${Math.round((M.INFINITE_DMG - 1) * 100)} % par cycle. Si tu tombes, tu gardes ta Victoire et ta récompense.`, `Cycles of ${M.CYCLE} floors, closed by a Boss, with a new Biome each cycle. Enemy HP is multiplied on every floor (×${num(M.growth(1))} in cycle 1, ×${num(M.growth(2))} in cycle 2, ×${num(M.growth(3))} in cycle 3...); their hits only gain +${Math.round((M.INFINITE_DMG - 1) * 100)}% per cycle. If you fall, you keep your Victory and your reward.`)}</small></span></div>
    ${best || G.bestLaunch ? `<div class="dnjinterest">${i('star', 16)}<span><b>${t('Tes records', 'Your records')}</b><small>${t(`Meilleur étage Infini : ${best || '—'} · Meilleur lancer : ${G.bestLaunch ? R.fmt(G.bestLaunch) : '—'}`, `Best Endless floor: ${best || '—'} · Best launch: ${G.bestLaunch ? R.fmt(G.bestLaunch) : '—'}`)}</small></span></div>` : ''}${r.tierUp ? `<div class="dnjinterest">${i('star', 16)}<span><b>${t(`Palier ${r.tierUp} ouvert`, `Tier ${r.tierUp} opened`)}</b><small>${t(`Tu peux maintenant lancer ${name(E.BIOMES[r.biome].name)} au Palier ${r.tierUp}.`, `You can now run ${name(E.BIOMES[r.biome].name)} at Tier ${r.tierUp}.`)}</small></span></div>` : ''}</div>
    <div class="dnjfoot"><button class="dnjbtn primary dnjabyss" data-rg="infinite">${i('repeat', 16)} ${t('Continuer en Mode Infini', 'Continue in Endless Mode')}</button><button class="dnjbtn" data-rg="cash">${t('Retour au menu', 'Back to menu')}</button></div>`; };

  /* Barre du haut : si le badge du Biome ne tient pas à côté du titre, on resserre d'un cran, puis de deux. Rien n'est jamais coupé. */
  /* v12.15.3 : ceinture (potions + Reliques) à côté de l'Or de la Boutique. Si elle ne tient pas, on resserre d'un cran, puis on cache
     les places de potion vides, puis on réduit les pastilles : toutes les Reliques restent visibles en entier, sans défiler. */
  function fitBelt() {
    el && el.querySelectorAll('.dnjbelt').forEach(belt => { for (const cls of ['tight', 'tighter', 'tightest']) { if (belt.scrollWidth <= belt.clientWidth + 1) break; belt.classList.add(cls); }
      /* dernier recours, à côté de l'Or de la Boutique : l'étiquette « Or de run » se cache et le chiffre rapetisse */
      const purse = belt.closest('.dnjpurse'); if (purse && belt.scrollWidth > belt.clientWidth + 1) purse.classList.add('tight'); });
  }
  function fitTop() {
    const bar = el && el.querySelector('.dnjtop'), bio = bar && bar.querySelector('.dnjbio');
    if (!bar || !bio) return;
    for (const cls of ['tight', 'tighter']) { if (bio.scrollWidth <= bio.clientWidth + 1) break; bar.classList.add(cls); }
  }
  function draw() {
    if (!el) return;
    const r = run();
    if (aim && !(r && r.phase === 'combat' && combat() && !combat().over)) aim = null;
    let html;
    try {
      html = screen === 'grimoire' ? grimoireView() : !r && screen === 'summary' && st().last ? summaryView() : !r ? lobby() : r.pending && r.pending.fp && (r.phase === 'shop' || r.phase === 'camp') ? facePickView() : r.phase === 'combat' && combat() ? combatView() : r.phase === 'reward' ? rewardView() : r.phase === 'camp' ? campView() : r.phase === 'shop' ? shopView() : r.phase === 'event' ? eventView() : r.phase === 'note' ? noteView() : r.phase === 'ante' && r.pending && r.pending.ante ? anteView() : r.phase === 'bossWin' ? bossWinView() : mapView();
    } catch (err) {
      /* Jamais d'écran noir : si une sauvegarde est illisible, on propose de sortir de la run */
      try { console.error(err); } catch (e) {}
      html = `${top(null, t('Donjon', 'Dungeon'))}<div class="dnjbody"><div class="dnjcard"><b>${t('Cette run ne peut pas être reprise', 'This run cannot be resumed')}</b><small>${t('Elle vient d’une version plus ancienne. Termine-la pour en relancer une : ta Clé t’est rendue.', 'It comes from an older version. End it to start a new one: your Key is refunded.')}</small></div></div><div class="dnjfoot"><button class="dnjbtn primary" data-rg="rescue">${t('Terminer la run', 'End the run')}</button></div>`;
    }
    let pop = '';
    try { pop = popHtml(); } catch (err) { tip = null; }
    /* v12.7.6 : les cubes déjà affichés sont repris tels quels quand leurs 6 faces n'ont pas changé. Le navigateur garde leurs calques 3D :
       pas de clignotement ni d'image sautée quand l'écran se redessine à la fin d'un lancer. */
    const cubeKey = c => [...c.children].map(x => x.dataset.f).join(), keep = [...el.querySelectorAll('.dnjdice .dnjdie')].map(d => { const c = d.querySelector('.dnjcube'); return c && !d.classList.contains('roll') ? c : null; });
    el.innerHTML = html + pop; el.dataset.phase = screen || (r ? r.phase : 'lobby');
    if (!r && screen === 'summary') setTimeout(quipTalk, 600); else quipKey = '';
    /* Boutique : le bas de l'étal s'estompe tant qu'il reste des articles à faire défiler */
    { const stall = el.querySelector('.dnjstall'); if (stall) { const mark = () => stall.classList.toggle('end', stall.scrollHeight - stall.scrollTop - stall.clientHeight < 6); mark(); stall.addEventListener('scroll', mark, {passive: true}); } }
    if (keep.length) el.querySelectorAll('.dnjdice .dnjdie').forEach((d, k) => { const fresh = d.querySelector('.dnjcube'), old = keep[k]; if (fresh && old && cubeKey(fresh) === cubeKey(old)) { old.classList.remove('rev'); old.style.animationDelay = ''; fresh.replaceWith(old); } });
    if (r && r.phase !== 'combat') preloadRun(r);
    /* 12.85.0 : la pioche et la défausse rebondissent quand leur nombre change */
    { const c0 = combat(), now = c0 && c0.bag && r && r.phase === 'combat' ? [c0.pile.length, c0.disc.length] : null; if (now && pileSeen) ['.dnjbag', '.dnjdisc'].forEach((q, k) => { const n = el.querySelector(q); if (n && now[k] !== pileSeen[k]) n.classList.add('pop'); }); pileSeen = now; }
    el.classList.toggle('arena', !!r && r.phase === 'combat' && ART.has('arena_dungeon_bg2'));
    const G0 = st(), lone = !r && screen !== 'grimoire', hallBiome = screen === 'summary' && G0.last ? G0.last.biome : G0.biome;
    el.classList.toggle('ambient', lone || (!!r && !screen && ['event', 'note', 'ante', 'reward', 'bossWin'].includes(r.phase)));
    el.dataset.biome = r && r.biome ? r.biome : lone && hallBiome && E.BIOMES[hallBiome] && hallBiome !== 'catacombes' ? hallBiome : '';
    /* Musique : une piste pour le Gardien, une pour les Boss et tout le Mode Infini, une pour les combats, une pour la fin de run, et l'exploration partout ailleurs */
    try { const c = combat(); RogueMusic.play(!r && screen === 'summary' ? 'victory' : r && !screen && r.phase === 'combat' && c ? (c.guardian ? 'guardian' : c.enemy.tier === 'boss' || r.infinite ? 'boss' : c.enemy.tier === 'elite' ? 'elite' : 'fight') : r && !screen && r.phase === 'camp' ? 'camp' : 'calm'); } catch (e) {}
    el.classList.toggle('camp', !!r && r.phase === 'camp' && screen !== 'grimoire'); el.classList.remove('campfx');
    /* Événement (et sa suite) : son illustration en plein écran si elle est livrée */
    const evId = r && !screen && r.pending ? (r.phase === 'event' && r.pending.event ? r.pending.event.id : r.phase === 'note' ? r.pending.ev : null) : null, evArt = evId && ART.has(eventArt(evId));
    el.classList.toggle('evt', !!evId); el.classList.toggle('evart', !!evArt);
    if (evArt) el.style.setProperty('--evbg', `url(${ART_DIR}${eventArt(evId)}.webp)`); else el.style.removeProperty('--evbg');
    /* Début d'un combat : l'ennemi lance ses dés */
    if (foeFresh && r && r.phase === 'combat' && !screen) { foeFresh = false; hurry(); rollFoe();
      /* lancer initial : tes 5 dés tombent sur la table juste après ceux de l'ennemi */
      const c1 = combat(); if (c1 && el) { RogueSfx.play('reroll', 5); const nodes = [...el.querySelectorAll('.dnjdie')], total = tumbleAll(nodes.map((n, k) => [n, k, c1.hand[k] && c1.hand[k].f]), rogueMs(260, S.settings), true); settle = Date.now() + Math.min(900, total * .8); setTimeout(() => nodes.forEach(n => { try { n.classList.remove('roll'); } catch (e) {} }), total + 120); } }
    el.classList.toggle('shop', !!r && r.phase === 'shop' && screen !== 'grimoire');
    fitTop(); fitBelt();
    /* v12.15.3 : à l'entrée d'une run, la carte montre d'abord le Boss en haut, puis glisse jusqu'aux salles à choisir */
    if (r && r.phase === 'map') { const here = el.querySelector('.dnjnode.open'), wrap = el.querySelector('.dnjmapwrap');
      if (here && wrap && !r.previewed && !(r.path || []).length) { r.previewed = true; wrap.scrollTop = 0; setTimeout(() => { if (here.isConnected) here.scrollIntoView({block: 'center', behavior: 'smooth'}); }, rogueMs(900, S.settings)); }
      else if (here) here.scrollIntoView({block: 'center'}); }
  }

  /* ---------- Entrées ---------- */
  /* v12.15.3 : spam du bouton. Pendant la lecture, toucher un bouton d'action (Lancer la barre, Relancer, un dé, une potion) ne fait rien :
     seul un toucher ailleurs accélère l'animation. Après la lecture, les dés du nouveau tour retombent (settle) avant d'accepter un nouveau geste. */
  const GESTURE = ['volley', 'roll', 'force', 'die', 'drink', 'foedie'];
  let settle = 0, spammed = 0;
  /* v12.15.3 : une face transformée (Booster, Arcane, Événement), trempée (Matériau) ou scellée (Sceau) se révèle à l'écran :
     le dé tourne, flashe, tremble, puis montre sa nouvelle face. On compare les dés de la run avant et après le geste. */
  function diceSnap(r) {
    if (!r || !E.Dice.valid(r.dice)) return null;
    const fm = E.Dice.grid(r.fmats, E.Dice.MATS, r.dice.length), fs = E.Dice.grid(r.fseals, E.Dice.SEALS, r.dice.length), ctx = {fmats: fm, mats: r.mats || []};
    return {run: r, faces: r.dice.map(d => d.slice()), mats: r.dice.map((d, k) => d.map((_, side) => E.matAt(ctx, k, side) || null)), seals: fs};
  }
  function diceDiff(a, b) {
    if (!a || !b) return [];
    const out = [];
    b.faces.forEach((d, k) => d.forEach((f, side) => {
      const was = a.faces[k] && a.faces[k][side], mat = b.mats[k][side], seal = b.seals[k][side];
      const kind = was !== f ? 'face' : (a.mats[k][side] !== mat && mat) ? 'mat' : (a.seals[k][side] !== seal && seal) ? 'seal' : null;
      if (kind) out.push({kind, die: k, side, face: f, mat, seal});
    }));
    return out;
  }
  function reveal(list) {
    if (!el || !list.length) return;
    const shown = list.slice(0, 3), first = shown[0];
    const title = first.kind === 'face' ? t('Face transformée', 'Face transformed') : first.kind === 'mat' ? t(`Trempe : ${matName(first.mat)}`, `Tempered: ${matName(first.mat)}`) : t(`Scellé : ${name(E.Dice.SEALS[first.seal].name)}`, `Sealed: ${name(E.Dice.SEALS[first.seal].name)}`);
    const where = shown.map(x => t(`dé ${x.die + 1}`, `die ${x.die + 1}`)).join(' · ');
    const tone = first.kind === 'mat' ? MAT_UI[first.mat][0] : first.kind === 'seal' ? E.Dice.SEALS[first.seal].color : KIND_I[(E.Dice.FACES[first.face] || E.Dice.FACES.epee).kind][1];
    const sparks = Array.from({length: 12}, (_, n) => { const a = n / 12 * Math.PI * 2, d = 70 + (n % 3) * 16; return `<i class="spark" style="--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;--sc:${tone}"></i>`; }).join('');
    const ov = document.createElement('div'); ov.className = 'dnjreveal'; ov.setAttribute('role', 'status');
    ov.innerHTML = `<div style="--sc:${tone}"><span style="display:flex;gap:14px">${shown.map(x => `<span class="dnjrvdie${x.mat ? ' mat-' + x.mat : ''}" style="--fc:${KIND_I[(E.Dice.FACES[x.face] || E.Dice.FACES.epee).kind][1]}">${faceHtml(x.face, 56)}${x.seal ? `<em class="dnjsl" style="--sc:${E.Dice.SEALS[x.seal].color}"></em>` : ''}</span>`).join('')}</span>${sparks}<b>${esc(title)}</b><small>${esc(where)}${list.length > 3 ? ' …' : ''}</small></div>`;
    el.appendChild(ov);
    RogueSfx.play('retrigger'); setTimeout(() => { RogueSfx.play(first.kind === 'mat' ? 'clang' : 'mult', 1); try { haptic(first.kind === 'mat' ? [20, 30, 20] : 25); } catch (e) {} }, rogueMs(520, S.settings));
    const done = () => { ov.remove(); };
    ov.addEventListener('pointerdown', e => { e.stopPropagation(); done(); }, {once: true});
    setTimeout(done, Math.max(700, rogueMs(1500, S.settings)));
  }
  function onClick(e) {
    const r0 = run(), before = r0 && r0.phase !== 'combat' ? diceSnap(r0) : null;
    onAction(e);
    try { const r1 = run(); if (before && r1 && r1.seed === before.run.seed && r1.phase !== 'combat') reveal(diceDiff(before, diceSnap(r1))); } catch (err) {}
  }
  function onAction(e) {
    const hit = e.target.closest && e.target.closest('[data-rg]');
    if (busy) { if (!hit || !GESTURE.includes(hit.dataset.rg)) fast = true; else spammed = Date.now(); return; }
    /* touché pendant la lecture : on attend que les dés du nouveau tour soient retombés */
    if (hit && GESTURE.includes(hit.dataset.rg) && spammed && Date.now() < settle) { spammed = Date.now(); return; }
    if (hit && GESTURE.includes(hit.dataset.rg)) spammed = 0;
    const b = e.target.closest('[data-rg]');
    if (!b || b.disabled) return;
    const a = b.dataset.rg, r = run();
    if (a === 'close') close();
    else if (a === 'start') start();
    else if (a === 'daily') start(true);
    else if (a === 'fight' && r && r.phase === 'ante') { const x = r.pending.ante; fightNode(x.enemy, r.floor, false); persist(); draw(); }
    else if (a === 'dodge' && r && r.phase === 'ante') { const x = r.pending.ante, out = E.dodge(r, x.omen); if (out) { Object.assign(r, out); const p = RogueLog.ensure(r).path; if (p.length) p[p.length - 1].salle = 'esquive:' + x.omen; RogueSfx.play('drop'); afterNode(); } }
    else if (a === 'tier') { const G = st(); G.tierSel[G.biome || 'catacombes'] = +b.dataset.k; persist(); RogueSfx.play('tick'); const y = el.querySelector('.dnjbody').scrollTop; draw(); el.querySelector('.dnjbody').scrollTop = y; }
    else if (a === 'bossrelic') { RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'reliqueBoss', offre: (r.pending.bossRelics || []).slice(), choix: b.dataset.id}); Object.assign(r, E.addRelic(r, b.dataset.id) || {}); r.pending.bossRelics = null; r.pending.bossTaken = b.dataset.id; RogueSfx.play('win'); persist(); draw(); }
    else if (a === 'deck' && !E.deckOpen(b.dataset.id, bestTier())) { const d = E.DECKS[b.dataset.id], n = d.unlock; RogueSfx.play('tick'); toast(n <= 2 ? t(`${name(d.name)} : bats le Boss d’un Biome pour débloquer cette classe.`, `${name(d.name)}: beat a Biome Boss to unlock this class.`) : t(`${name(d.name)} : ouvre le Palier ${n} dans un Biome (bats le Boss au Palier ${n - 1}).`, `${name(d.name)}: open Tier ${n} in a Biome (beat the Boss on Tier ${n - 1}).`), false, false); }
    else if (a === 'deck') { st().deck = b.dataset.id; persist(); RogueSfx.play('tick'); const y = el.querySelector('.dnjbody').scrollTop; draw(); el.querySelector('.dnjbody').scrollTop = y; }
    else if (a === 'copyseed') copySeed(b.dataset.code);
    else if (a === 'exportlog') exportLog('file');
    else if (a === 'copylog') exportLog('copy');
    else if (a === 'biome') { st().biome = b.dataset.id; persist(); RogueSfx.play('tick'); const y = el.querySelector('.dnjbody').scrollTop; draw(); el.querySelector('.dnjbody').scrollTop = y; }
    else if (a === 'rescue') { const G = st(); if (G.run) { G.keys = Math.min(KEY_MAX, G.keys + 1); G.run = null; G.combat = null; persist(); } screen = null; draw(); }
    else if (a === 'testkeys' && BETA_KEYS) { const G = st(), add = KEY_MAX - G.keys; if (add > 0) { G.keys = KEY_MAX; G.testKeys = (G.testKeys || 0) + add; persist(); RogueSfx.play('gold'); draw(); } }
    else if (a === 'rune') { const k = +b.dataset.k, list = combat() && r.phase === 'combat' ? combat().runes : r.runes; if (!list[k]) return; sel = k; tip = 'n' + k; RogueSfx.play('tick'); draw(); }
    else if (a === 'untip') { tip = null; sel = -1; bagSel = null; draw(); }
    /* Sans redessiner l'écran : le détail de chaque dé est déjà dans la page, on l'affiche ou on le cache */
    else if (a === 'bagdie') { const k = +b.dataset.k; bagSel = bagSel === k ? null : k; RogueSfx.play('tick'); el.querySelectorAll('.dnjdcube').forEach(n => { const on = +n.dataset.k === bagSel; n.classList.toggle('on', on); n.setAttribute('aria-expanded', on); }); el.querySelectorAll('.dnjddet').forEach(n => { n.hidden = +n.dataset.det !== bagSel; }); }
    else if (a === 'buyscroll') shopDo('scroll', +b.dataset.k);
    else if (a === 'boost' && r && r.phase === 'shop') { if (E.poor(r, r.pending.shop.booster.price)) { toast(t('Pas assez d’Or de run.', 'Not enough run Gold.'), false, false); RogueSfx.play('tick'); } else { r.pending.boost = {pick: null}; tip = null; draw(); } }
    else if (a === 'boostpick') { r.pending.boost = {pick: +b.dataset.k}; draw(); }
    else if (a === 'temper' && r && r.phase === 'shop') { if (E.poor(r, r.pending.shop.temper.price)) { toast(t('Pas assez d’Or de run.', 'Not enough run Gold.'), false, false); RogueSfx.play('tick'); } else { r.pending.temper = {pick: null}; tip = null; draw(); } }
    else if (a === 'temperpick') { delete r.pending.temper; r.pending.fp = {kind: 'temper', pick: +b.dataset.k, need: E.SHOP.temperFaces, die: null, picks: []}; draw(); }
    /* v12.9 : sélecteur de faces. On choisit un dé, puis ses 6 faces à plat ; on valide quand le compte y est. */
    else if (a === 'fpdie' && r.pending && r.pending.fp) { r.pending.fp.die = +b.dataset.k; RogueSfx.play('tick'); draw(); }
    else if (a === 'fpback' && r.pending && r.pending.fp) { r.pending.fp.die = null; draw(); }
    else if (a === 'fpcancel' && r.pending) { const was = r.pending.fp; delete r.pending.fp; if (was && was.kind === 'temper') r.pending.temper = {pick: null}; if (!Object.keys(r.pending).length) r.pending = null; draw(); }
    else if (a === 'fpface' && r.pending && r.pending.fp) { const fp = r.pending.fp, side = +b.dataset.k, at = fp.picks.findIndex(x => x.die === fp.die && x.side === side);
      if (at >= 0) fp.picks.splice(at, 1); else { if (fp.picks.length >= fp.need) fp.picks.shift(); fp.picks.push({die: fp.die, side}); } RogueSfx.play('tick'); draw(); }
    else if (a === 'fpok' && r.pending && r.pending.fp && r.pending.fp.picks.length) { const fp = r.pending.fp; delete r.pending.fp;
      if (fp.kind === 'temper') shopDo('temper', fp.pick, fp.picks); else if (fp.kind === 'arcana') shopDo('arcana', fp.k, {use: true, target: fp.picks[0]}); else if (fp.kind === 'fseal') shopDo('fseal', null, fp.picks[0]); else if (fp.kind === 'usearc') arcDo(fp.where, fp.picks[0]); }
    else if (a === 'buyarcuse' && r.pending && r.pending.shop) { const k = +b.dataset.k, it = r.pending.shop.arcana[k]; tip = null; if (E.poor(r, it.price)) { toast(t('Pas assez d’Or de run.', 'Not enough run Gold.'), false, false); draw(); } else if (E.ARCANA[it.id].face) { r.pending.fp = {kind: 'arcana', k, id: it.id, need: 1, die: null, picks: []}; draw(); } else shopDo('arcana', k, {use: true}); }
    else if (a === 'buyfseal' && r.pending && r.pending.shop) { tip = null; r.pending.fp = {kind: 'fseal', id: r.pending.shop.fseal.id, need: 1, die: null, picks: []}; draw(); }
    else if (a === 'usearc' && r) { const neg = !!b.dataset.neg, k = +b.dataset.k, id = neg ? (r.arcanaNeg || [])[k] : E.arcanaOf(r)[k], where = neg ? {neg: k} : {slot: k}; tip = null; if (!E.ARCANA[id]) draw(); else if (E.ARCANA[id].face) { r.pending = r.pending || {}; r.pending.fp = {kind: 'usearc', where, id, need: 1, die: null, picks: []}; draw(); } else arcDo(where); }
    else if (a === 'boostface') shopDo('booster', r.pending.boost.pick, [+b.dataset.k, +b.dataset.s]);
    else if (a === 'boostback') { if (r.pending.temper && r.pending.temper.pick != null) r.pending.temper = {pick: null}; else delete r.pending.temper; delete r.pending.boost; delete r.pending.comboPick; draw(); }
    else if (a === 'combo' && r && r.phase === 'shop') { if (E.poor(r, r.pending.shop.combo.price)) { toast(t('Pas assez d’Or de run.', 'Not enough run Gold.'), false, false); RogueSfx.play('tick'); } else { r.pending.comboPick = true; tip = null; draw(); } }
    else if (a === 'combobuy') shopDo('combo', +b.dataset.k);
    else if (a === 'giftpick' && r && r.phase === 'reward' && r.pending.face) { r.pending.facePick = true; draw(); }
    else if (a === 'giftback' && r && r.phase === 'reward') { delete r.pending.facePick; draw(); }
    else if (a === 'giftface' && r && r.phase === 'reward' && r.pending.face) { const up = E.giftFace(r, r.pending.face, +b.dataset.k, +b.dataset.s);
      if (up) { r.dice = up.dice; r.runes = up.runes; RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'face', id: r.pending.face, choix: `de ${+b.dataset.k + 1} face ${+b.dataset.s + 1}`}); r.pending.faceTaken = r.pending.face; r.pending.face = null; RogueSfx.play('buy'); }
      delete r.pending.facePick; persist(); draw(); }
    else if (a === 'takedie' && r && r.phase === 'reward' && r.pending.dice) { const up = E.addDie(r, b.dataset.id); if (up) { Object.assign(r, {dice: up.dice, kinds: up.kinds, mats: up.mats, fmats: up.fmats, fseals: up.fseals}); r.pending.dieTaken = b.dataset.id; r.pending.dice = null; try { RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'de', id: b.dataset.id}); } catch (e) {} RogueSfx.play('buy'); persist(); draw(); } }
    else if (a === 'takecombo' && r && r.phase === 'reward' && r.pending.combos) { const up = E.addCombo(r, b.dataset.id); if (up) { r.combos = up.combos; r.pending.comboTaken = b.dataset.id; r.pending.combos = null; RogueSfx.play('buy'); persist(); draw(); } }
    else if (a === 'tip') { tip = tip === b.dataset.k ? null : b.dataset.k; if (tip === 'dice') dtab = b.dataset.tab || 'tour'; sel = -1; RogueSfx.play('tick'); draw(); }
    else if (a === 'dtab') { dtab = b.dataset.k; RogueSfx.play('tick'); draw(); }
    else if (a === 'diemove' && r && !combat()) { const k = +b.dataset.k, up = E.moveDie(r, k, k + (+b.dataset.d)); if (up) { Object.assign(r, {dice: up.dice, kinds: up.kinds, mats: up.mats, fmats: up.fmats, fseals: up.fseals}); if (bagSel === k) bagSel = k + (+b.dataset.d); RogueSfx.play('tick'); persist(); draw(); } }
    else if (a === 'drink') { const k = +b.dataset.k, c = combat(), id = c && c.potions[k]; tip = null; if (id && E.POTIONS[id].target) { aim = {slot: k, id, from: null}; RogueSfx.play('tick'); draw(); } else doAct({type: 'potion', slot: k}); }
    else if (a === 'unaim') { aim = null; RogueSfx.play('tick'); draw(); }
    else if (a === 'foetog') { foeShow = !foeShow; tip = null; RogueSfx.play('tick'); draw(); }
    else if (a === 'foedie') { const k = +b.dataset.k; if (aim && aim.id === 'entrave') { const slot = aim.slot; aim = null; doAct({type: 'potion', slot, die: k}).then(ok => { if (ok === false && el) draw(); }); } else { tip = tip === 'e' + k ? null : 'e' + k; sel = -1; RogueSfx.play('tick'); draw(); } }
    else if (a === 'force') doAct({type: 'force'});
    else if (a === 'buypotion') shopDo('potion', +b.dataset.k);
    else if (a === 'buyrelic') shopDo('relic');
    else if (a === 'arena') { try { ArenaUI.open(); } catch (e) {} }
    else if (a === 'grimoire') { screen = 'grimoire'; draw(); const bd = el.querySelector('.dnjbody'); if (bd) bd.scrollTop = 0; }
    else if (a === 'gfilt') { grim[b.dataset.f] = b.dataset.k; RogueSfx.play('tick'); const bd = el.querySelector('.dnjbody'), bar = el.querySelector('.dnjgfilt'), y = bd && bar ? Math.min(bd.scrollTop, bar.offsetTop) : 0; draw(); const nb = el.querySelector('.dnjbody'); if (nb) nb.scrollTop = y; }
    else if (a === 'ungrimoire') { screen = null; draw(); }
    else if (a === 'buy') shopDo('buy', +b.dataset.k);
    else if (a === 'shopreplace') { const k = r.pending.pick; delete r.pending.pick; shopDo('buy', k, +b.dataset.k); }
    else if (a === 'shopback') { delete r.pending.pick; delete r.pending.potPick; draw(); }
    else if (a === 'shoppot') shopDo('potion', r.pending.potPick, +b.dataset.k);
    else if (a === 'potswap' && r && r.phase === 'reward' && r.pending.potionFull) { const w = E.swapPotion(r, +b.dataset.k, r.pending.potion); if (w) { r.potions = w.potions; r.pending.potionFull = false; RogueSfx.play('potion'); persist(); draw(); } }
    else if (a === 'potcash' && r && r.phase === 'reward' && r.pending.potionFull) { r.gold += E.POTION_CASH; r.goldTotal = (r.goldTotal || 0) + E.POTION_CASH; r.pending.potionCashed = r.pending.potion; r.pending.potion = null; r.pending.potionFull = false; RogueSfx.play('gold'); persist(); draw(); }
    /* potions trouvées dans un Événement, une par une */
    else if (a === 'potswap' && r && r.phase === 'note' && (r.pending.lost || []).length) { const w = E.swapPotion(r, +b.dataset.k, r.pending.lost[0]); if (w) { r.potions = w.potions; r.pending.lost.shift(); RogueSfx.play('potion'); persist(); draw(); } }
    else if (a === 'potcash' && r && r.phase === 'note' && (r.pending.lost || []).length) { r.pending.lost.shift(); r.gold += E.POTION_CASH; r.goldTotal = (r.goldTotal || 0) + E.POTION_CASH; RogueSfx.play('gold'); toast(t(`Potion convertie : +${E.POTION_CASH} Or`, `Potion turned into +${E.POTION_CASH} Gold`), false, false); persist(); draw(); }
    else if (a === 'speed') { S.settings.rogueFast = !S.settings.rogueFast; try { save(); } catch (e) {} RogueSfx.play('tick'); draw(); }
    else if (a === 'sell') shopDo('sell', +b.dataset.k);
    else if (a === 'reroll') shopDo('reroll');
    else if (a === 'event') eventDo(b.dataset.k, b.dataset.slot == null ? undefined : +b.dataset.slot);
    else if (a === 'node') { r.path = [...(r.path || []), b.dataset.id]; enter(b.dataset.id); }
    else if (a === 'die' && aim && aim.id === 'miroir') { const k = +b.dataset.k; if (aim.from == null) { if (combat().cursed === k) { toast(t('Une Face Vide ne se copie pas.', 'A Void face cannot be copied.'), false, false); } else aim.from = k; RogueSfx.play('tick'); draw(); } else if (aim.from === k) { aim.from = null; draw(); } else { const {slot, from} = aim; aim = null; doAct({type: 'potion', slot, from, to: k}).then(ok => { if (ok === false && el) draw(); }); } }
    else if (a === 'die') doAct({type: 'lock', k: +b.dataset.k});
    else if (a === 'roll') doAct({type: 'reroll'});
    else if (a === 'volley') doAct({type: 'volley'});
    else if (a === 'aim') { const cc = combat(), k = +b.dataset.k; if (cc && cc.adds && !cc.over && (k < 0 ? cc.aim != null : cc.aim !== k)) { RogueSfx.play('tick'); doAct({type: 'aim', k}); } }
    else if (a === 'fampos') { const cc = combat(); if (cc && cc.famMax && cc.famHp > 0) { const order = E.FAM.POS, next = order[(order.indexOf(cc.famPos) + 1) % order.length]; RogueSfx.play('tick'); doAct({type: 'famPos', pos: next}); } }
    else if (a === 'healto') { const cc = combat(); if (cc && cc.famMax && cc.famHp > 0) { const cur = cc.healTo === 'me' || cc.healTo === 'fam' ? cc.healTo : cc.famHp / cc.famMax < cc.player.hp / cc.player.maxHp ? 'fam' : 'me'; RogueSfx.play('tick'); doAct({type: 'healTo', to: cur === 'me' ? 'fam' : 'me'}); } }
    else if (a === 'cast') { const cc = combat(), av = cc && E.available(cc); if (av && av.cast) doAct({type: 'cast'}); else if (av) { RogueSfx.play('tick'); float('.dnjdicebox', t(`Compétence : ${num(av.charge)}/${av.chargeNeed}. Garde des Éclairs pour la remplir.`, `Skill: ${num(av.charge)}/${av.chargeNeed}. Keep Bolts to fill it.`), 'note wide'); } }
    else if (a === 'take') takeRune(b.dataset.id);
    else if (a === 'nobossrelic') { RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'reliqueBoss', offre: (r.pending.bossRelics || []).slice(), choix: 'passe'}); r.pending.bossRelics = null; persist(); draw(); }
    else if (a === 'replace') takeRune(r.pending.choose, +b.dataset.k);
    else if (a === 'unchoose') { delete r.pending.choose; draw(); }
    else if (a === 'alt') { RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'recompense', offre: (r.pending.offer || []).slice(), choix: 'or'}); r.gold += r.pending.alt; r.goldTotal = (r.goldTotal || 0) + r.pending.alt; afterNode(); }
    else if (a === 'replay') { screen = null; start(); }
    else if (a === 'hall') { screen = null; hall = 'play'; draw(); }
    else if (a === 'gear') { try { Gear.open(); } catch (e) {} } /* Phase 3 : butin de fin de run */
    else if (a === 'htab') { hall = b.dataset.k; tip = null; RogueSfx.play('tick'); draw(); const bd = el.querySelector('.dnjbody'); if (bd) bd.scrollTop = 0; }
    else if (a === 'topurge') { r.pending = {purge: true}; draw(); }
    else if (a === 'totrim') { r.pending = {trim: true}; draw(); }
    else if (a === 'trim') { const k = +b.dataset.k, kind = E.kindsOf(r)[k], up = E.removeDie(r, k); if (up) { try { RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'camp', choix: 'de retire', id: kind}); } catch (e) {} Object.assign(r, {dice: up.dice, kinds: up.kinds, mats: up.mats, fmats: up.fmats, fseals: up.fseals}); RogueSfx.play('drop'); afterNode(true); campFx('purge', b); } }
    else if (a === 'purge') { const out = E.purge(r, +b.dataset.k); if (out) { RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: r.phase === 'shop' ? 'boutique' : 'camp', choix: 'epuration', id: (r.runes[+b.dataset.k] || {}).id}); RogueLog.spend(RogueLog.ensure(r), 'epuration', r.gold - (out.gold == null ? r.gold : out.gold)); Object.assign(r, out); RogueSfx.play('drop'); afterNode(true); campFx('purge', b); } }
    else if (a === 'sellrelic') { const out = E.shopSellRelic(r, b.dataset.id); if (!out.error) { tip = null; RogueLog.spend(RogueLog.ensure(r), 'vente', out.run.gold - r.gold); Object.assign(r, out.run); RogueSfx.play('gold'); persist(); draw(); } }
    else if (a === 'buyseal') shopDo('seal', +b.dataset.k);
    else if (a === 'buyarc') shopDo('arcana', +b.dataset.k, {});
    else if (a === 'buycharter') shopDo('charter');
    else if (a === 'buydie') shopDo('die');
    else if (a === 'skip') {
      if (r.phase === 'shop' && r.pending && r.pending.shop) { RogueLog.shopEnd(RogueLog.ensure(r), r.gold); const out = E.leaveShop(r, r.pending.shop); if (out.crown) { r.runes = out.run.runes; RogueSfx.play('gold'); toast(t('Couronne d’Or : +0,1× dégâts pour la run.', 'Golden Crown: +0.1× damage for the run.'), false, false); }
        if ((out.copies || []).length) { r.arcana = out.run.arcana; r.arcanaNeg = out.run.arcanaNeg; r.potions = out.run.potions; r.rng = out.run.rng; RogueSfx.play('gold'); toast(out.copies.map(x => x.arcana ? t(`L’Architecte : copie Négative de ${name(E.ARCANA[x.arcana].name)}`, `The Architect: Negative copy of ${name(E.ARCANA[x.arcana].name)}`) : t(`L’Architecte : copie de ${name(E.POTIONS[x.potion].name)}`, `The Architect: copy of ${name(E.POTIONS[x.potion].name)}`)).join(' · '), false, false); } }
      else if (r.pending && (r.pending.offer || []).length) RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'recompense', offre: r.pending.offer.slice(), choix: 'passe'});
      afterNode();
    }
    else if (a === 'rest') { RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'camp', choix: 'repos'}); r.hp = Math.min(r.player.maxHp, r.hp + E.campHeal(r)); if (r.fam) delete r.famHp; /* 12.80.0 : le repos remet aussi le familier à pleins PV */ RogueSfx.play('heal'); const bar = b.querySelector('.dnjhpmini i:last-child'); afterNode(true); campFx('rest', b); if (bar) { void bar.offsetWidth; bar.style.width = Math.round(100 * r.hp / r.player.maxHp) + '%'; } }
    else if (a === 'toforge') { r.pending = {forge: true}; draw(); }
    else if (a === 'unforge') { r.pending = null; draw(); }
    else if (a === 'forge') { RogueLog.pick(RogueLog.ensure(r), {etage: r.floor, type: 'camp', choix: 'forge', id: (r.runes[+b.dataset.k] || {}).id}); r.runes[+b.dataset.k] = {...r.runes[+b.dataset.k], plus: true}; r.hp = Math.min(r.player.maxHp, r.hp + E.forgeHeal(r)); RogueSfx.play('clang'); afterNode(true); campFx('forge', b); }
    else if (a === 'cash') endRun('cash');
    else if (a === 'infinite') { goDeeper(r); r.phase = 'map'; persist(); draw(); }
    else if (a === 'quit') askConfirm(t('Abandonner la run ? Ta Clé est déjà dépensée.', 'Abandon the run? Your Key is already spent.')).then(ok => { if (ok && el) endRun('quit'); });
  }
  /* Glisser-déposer : la Rune suit le doigt et les autres glissent en temps réel pour lui faire de la place.
     Un simple toucher, sans glisser, ouvre la description. */
  function onDown(e) {
    const slot = e.target.closest('.dnjslot');
    if (!slot || busy || !run() || (e.button != null && e.button > 0)) return;
    const from = +slot.dataset.k, x0 = e.clientX, slots = [...el.querySelectorAll('.dnjslot')];
    const list = combat() && run().phase === 'combat' ? combat().runes : run().runes;
    /* v12.10.5 : la Rune suit le doigt jusqu'au bout de la barre et se pose où on la lâche, cases vides comprises */
    const last = slots.length - 1;
    if (!list[from] || slots.length < 4) return;
    /* Distorsion de l'Archonte : on peut lire ses Runes, pas les déplacer */
    if (combat() && run().phase === 'combat' && combat().locked) return;
    const rects = slots.map(s => s.getBoundingClientRect()), step = rects[1].left - rects[0].left;
    const lo = rects[0].left - rects[from].left, hi = rects[last].left - rects[from].left, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let dragging = false, to = from;
    const move = ev => {
      const dx = ev.clientX - x0;
      if (!dragging && Math.abs(dx) < 8) return;
      if (!dragging) { dragging = true; slot.classList.add('drag'); el.classList.add('dragging'); RogueSfx.play('tick'); try { haptic(10); } catch (err) {} }
      ev.preventDefault();
      const cx = clamp(dx, lo - 14, hi + 14), target = clamp(Math.round(from + cx / step), 0, last);
      slot.style.transform = `translateX(${cx}px) translateY(-6px) scale(1.14) rotate(${clamp(dx / 10, -7, 7)}deg)`;
      if (target !== to) { to = target; RogueSfx.play('tick'); try { haptic(6); } catch (err) {} }
      slots.forEach((s, k) => { if (k === from) return; const shift = from < to && k > from && k <= to ? -step : from > to && k >= to && k < from ? step : 0; s.style.transform = shift ? `translateX(${shift}px)` : ''; });
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (!dragging) return;
      const swallow = c => { c.stopPropagation(); c.preventDefault(); };
      el.addEventListener('click', swallow, {capture: true, once: true}); setTimeout(() => el && el.removeEventListener('click', swallow, {capture: true}), 80);
      slot.classList.remove('drag'); slot.classList.add('drop'); slot.style.transform = `translateX(${(to - from) * step}px)`;
      setTimeout(() => { if (!el) return; el.classList.remove('dragging'); if (to !== from) moveRune(from, to); else draw(); }, 150);
    };
    window.addEventListener('pointermove', move, {passive: false}); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }

  /* Carte d'entrée dans l'onglet Guilde */
  function summary() {
    try {
      if (!GAME()) return '';
      const G = st(), r = G.run, lvl = hunter().lvl;
      const line = lvl < UNLOCK_LV ? t(`Se débloque au niveau ${UNLOCK_LV}`, `Unlocks at level ${UNLOCK_LV}`) : r ? t(`Run en cours · étage ${r.floor || 1}`, `Run in progress · floor ${r.floor || 1}`) : t(`${+G.keys || 0} Clé${G.keys > 1 ? 's' : ''} · 6 étages, un Boss, des Runes à combiner`, `${+G.keys || 0} Key${G.keys === 1 ? '' : 's'} · 6 floors, a Boss, Runes to combine`);
      return `<div class="card sysw gwin gsum2 grogue" data-act="rogue" role="button"><div class="ghd"><span class="sysh gsh">[ ${t('DONJON', 'DUNGEON')} ]</span><small></small><span class="chev">${CHEV}</span></div>
        <div class="row" style="gap:12px;align-items:center">${sTile('gem', '#c084fc', 22)}<small class="muted" style="flex:1">${line}</small></div></div>`;
    } catch (e) { return ''; }
  }

  let styled = false;
  function css() {
    if (styled) return; styled = true;
    const s = document.createElement('style');
    s.textContent = `
.dnjloot{display:flex;gap:10px;align-items:center;margin:8px 0}.dnjloot span{display:flex;flex-direction:column;gap:2px;min-width:0}.dnjloot small{color:#a8a29e;font-size:12px}
.dnj{position:fixed;inset:0;z-index:15;background:radial-gradient(120% 70% at 50% 0%,#1d1730 0%,#0c0d12 60%);color:#eef0f3;display:flex;flex-direction:column;padding:calc(max(var(--sat,0px),env(safe-area-inset-top,0px)) + 12px) 0 env(safe-area-inset-bottom);font-size:14px;overflow:hidden;touch-action:manipulation;user-select:none;-webkit-user-select:none}
@keyframes dnjIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.dnj *{box-sizing:border-box}.dnj button{font:inherit;color:inherit;cursor:pointer}.dnj small{color:#9aa3b2;font-size:12px;line-height:1.35}.dnj .dnji{flex:none;vertical-align:-3px}
.dnjtop{display:flex;align-items:center;gap:10px;padding:4px 12px 8px;position:relative}.dnjtop>b{flex:1;font-size:16px}.dnjx{background:#ffffff14;border:0;border-radius:10px;width:36px;height:36px;display:grid;place-items:center}
.dnjgold{display:inline-flex;align-items:center;gap:5px;background:#ffb02022;color:#ffc857;border-radius:99px;padding:5px 10px;font-weight:800}.dnjbeta{font-style:normal;font-size:10px;background:#c084fc33;color:#d8b4fe;border-radius:6px;padding:2px 6px;margin-left:6px;vertical-align:2px}
.dnjbody{flex:1;overflow-y:auto;padding:4px 14px 12px;display:flex;flex-direction:column;gap:10px;max-width:560px;width:100%;margin:0 auto}
.dnjfoot{padding:8px 14px 10px;display:flex;flex-direction:column;gap:8px;max-width:560px;width:100%;margin:0 auto}.dnj .dnjfoot .dnjbtn[data-rg="grimoire"]{padding-left:6px;padding-right:6px;gap:5px}
.dnjbtn{border:1px solid #2c313a;background:#20242b;border-radius:12px;padding:13px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px;width:100%}.dnj .dnjbtn.primary{background:#e8b54a;color:#141a00;border-color:#e8b54a}.dnjbtn:disabled{opacity:.45}
.dnjlink{background:none;border:0;color:#8d95a3;text-decoration:underline;padding:6px;font-size:12.5px}
.dnjhero{text-align:center;padding:14px 8px 6px;color:#d8b4fe}.dnjhero h2{margin:6px 0 4px;color:#fff;font-size:22px}.dnjhero p{margin:0;color:#aab2c0;line-height:1.4}.dnjhero.mini{padding:6px 8px 2px}.dnjhero.mini h2{font-size:19px}
.dnjcard{background:#181b20;border:1px solid #2c313a;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:6px}.dnjrow{display:flex;align-items:center;justify-content:space-between;gap:10px}
.dnjkeys{display:flex;gap:4px}.dnjkey{color:#3a4050}.dnjkey.on{color:#ffc857}
.dnjbonus{display:flex;gap:9px;align-items:flex-start;color:#6b7383}.dnjbonus span{display:flex;flex-direction:column}.dnjbonus b{font-size:13px}.dnjbonus.on{color:#e8b54a}.dnjbonus.on b{color:#eef0f3}
.dnjstats{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}.dnjstats span{display:flex;align-items:center;gap:6px;font-weight:700}.dnjnote{color:#8d95a3;font-size:12px;line-height:1.4;margin:0;text-align:center}
.dnjrunes{padding:2px 12px 6px;position:relative;max-width:560px;width:100%;margin:0 auto}.dnjslots{display:flex;align-items:center;justify-content:center;gap:2px}.dnjsep{width:10px;height:2px;background:#3a4050;border-radius:2px}
.dnjslot{background:none;border:0;padding:0;touch-action:none;position:relative;transition:transform .18s cubic-bezier(.2,.9,.3,1.25)}.dnjslot.drag{transition:none;z-index:6;filter:drop-shadow(0 12px 14px #000a)}.dnjslot.drop{transition:transform .14s ease-out;z-index:6}.dnj.dragging .dnjsep{opacity:0}.dnjsep{transition:opacity .12s}.dnjslot.on .dnjrune{box-shadow:0 0 0 2px #fff,0 0 18px -2px var(--rc,#fff)}
.dnjrune{--rc:#3a4050;width:66px;height:66px;border-radius:14px;border:2px solid var(--rc);background:linear-gradient(160deg,color-mix(in srgb,var(--rc) 28%,#14161b),#14161b);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative;color:var(--rc);flex:none;overflow:hidden}
.dnjrune img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}.dnjrune.art small{position:absolute;left:0;right:0;bottom:0;padding:9px 2px 3px;background:linear-gradient(#0000,#000d 55%);font-weight:700;max-height:none;white-space:nowrap;text-overflow:ellipsis}.dnjrune.art em{text-shadow:0 1px 3px #000;z-index:1}.dnjrune small{font-size:9.5px;color:#dfe3ea;line-height:1.05;text-align:center;padding:0 3px;max-height:21px;overflow:hidden;position:relative}.dnjrune em{position:absolute;top:1px;right:5px;font-style:normal;font-weight:900;color:#ffc857;font-size:15px}
.dnjrune.vide{border-style:dashed;color:#3a4050}.dnjrune.vide b{font-size:20px;font-weight:400}.dnjrune.off{filter:grayscale(1) brightness(.5)}
.dnjslot.pop .dnjrune{animation:dnjPop .42s cubic-bezier(.2,.9,.3,1.4)}@keyframes dnjPop{0%{transform:none}30%{transform:translateY(-14px) scale(1.28) rotate(-5deg);box-shadow:0 0 26px 4px var(--rc),0 0 0 2px #fff}60%{transform:translateY(2px) scale(.96) rotate(3deg)}100%{transform:none}}
.dnjbadge{position:absolute;left:50%;top:-6px;transform:translateX(-50%);z-index:8;pointer-events:none;white-space:nowrap;font-size:17px;font-weight:900;padding:2px 9px;border-radius:99px;background:#0b0c10ee;border:1.5px solid currentColor;color:#7dd3fc;text-shadow:0 1px 2px #000;animation:dnjBadge .9s ease-out forwards}.dnjbadge.mul{color:#ff8a5c;font-size:19px}.dnjbadge.crit,.dnjbadge.gold{color:#ffc857}.dnjbadge.retrig{color:#d8b4fe;font-size:15px}.dnjbadge.hurt{color:#ff6b6b;font-size:14px}
@keyframes dnjBadge{0%{opacity:0;top:16px;scale:.5}18%{opacity:1;top:-12px;scale:1.25}34%{scale:1}75%{opacity:1}100%{opacity:0;top:-34px}}
.dnjtotal{--z:1;position:absolute;left:50%;top:100%;margin-top:6px;transform:translateX(-50%) scale(calc(var(--z) * .6));color:#fff;font-size:34px;font-weight:900;line-height:1;opacity:0;white-space:nowrap;z-index:7;pointer-events:none;text-shadow:0 3px 10px #000,0 0 3px #000,0 0 22px #ffc85755;transition:transform .16s cubic-bezier(.2,.9,.3,1.5),opacity .1s,color .15s}.dnjtotal.on{opacity:1;transform:translateX(-50%) scale(var(--z))}.dnjtotal.pulse{animation:dnjPulseN .3s ease-out}.dnjtotal.crit{color:#ffc857}.dnjtotal.fly{transition:transform .17s ease-in,opacity .17s;transform:translate(-50%,120px) scale(.5);opacity:0}
@keyframes dnjPulseN{0%{filter:brightness(2.4)}40%{scale:1.22}100%{scale:1;filter:none}}
.dnjinfo{display:flex;align-items:center;gap:8px;margin-top:7px;min-height:46px;background:#181b20;border:1px solid #2c313a;border-radius:12px;padding:6px 8px}.dnjinfo>span{flex:1;display:flex;flex-direction:column;min-width:0}.dnjinfo.hint{justify-content:center;text-align:center;background:none;border-color:transparent;min-height:30px;padding:2px 8px}

.dnjstage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 14px;position:relative}.dnjstage:before{content:'';position:absolute;left:8%;right:8%;bottom:6%;height:26%;border-radius:50%;background:radial-gradient(closest-side,#7c5cff22,#0000);pointer-events:none}
.dnjenemy{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;width:100%;max-width:330px}
.dnjintent{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;min-height:28px}.dnjintent span{display:inline-flex;align-items:center;gap:5px;background:#181b20;border:1px solid #2c313a;border-radius:99px;padding:4px 10px;font-weight:800;font-size:13px}.dnjintent .atk{color:#ff8a8a;border-color:#ef444466}.dnjintent .warn{color:#ffc857;border-color:#ffc85766}
.dnj{--arena:url(assets/dungeon/arena_dungeon_bg2.webp);--mapbg:url(assets/dungeon/biome_catacombes_map.webp)}.dnj[data-biome=givre]{--arena:url(assets/dungeon/biome_givre_arena2.webp);--p1:#5d8fa8;--p2:#bfe9ff;--mapbg:url(assets/dungeon/biome_givre_map2.webp)}.dnj[data-biome=forge]{--arena:url(assets/dungeon/biome_forge_arena2.webp);--p1:#a85a22;--p2:#ffc48a;--mapbg:url(assets/dungeon/biome_forge_map2.webp)}.dnj[data-biome=neant]{--arena:url(assets/dungeon/biome_neant_arena2.webp);--p1:#7c55b0;--p2:#dcc0ff;--mapbg:url(assets/dungeon/biome_neant_map2.webp)}
.dnj.arena{background:linear-gradient(#0c0d12f2 0,#0c0d1299 20%,#0c0d1233 46%,#0c0d12cc 66%,#0c0d12 80%),var(--arena) center 30%/cover no-repeat,#0c0d12}
/* 12.82.0 : nouveaux décors d'arène : l'image est agrandie et remontée pour que le sol arrive sous les pieds des combattants (écrans en hauteur seulement) */
@media (max-aspect-ratio:62/100){.dnj.arena{background-size:auto,auto 128%;background-position:0 0,center 90%}}.dnj.arena .dnjstage:before{display:none}
.dnjport{box-shadow:0 14px 34px -10px #000;width:min(52vw,210px);aspect-ratio:1;border-radius:22px;overflow:hidden;display:grid;place-items:center;transition:opacity .5s,transform .5s}.dnjport img{width:100%;height:100%;object-fit:cover}.dnjport.mob{border:2px solid #7c879899}.dnjport.elite{border:2px solid #c084fc}.dnjport.boss{border:2px solid #ffb020;box-shadow:0 0 34px -6px #ffb02088,0 14px 34px -10px #000}.dnjport.dead{opacity:0;transform:scale(.7) rotate(8deg)}
.dnjph{width:100%;height:100%;display:grid;place-items:center;color:var(--tc);background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--tc) 30%,#14161b),#14161b 75%);border:2px solid color-mix(in srgb,var(--tc) 55%,#14161b);border-radius:22px}
.dnjport.slam{animation:dnjSlam .42s}@keyframes dnjSlam{0%{transform:none;filter:brightness(3)}20%{transform:translate(-12px,8px) rotate(-5deg) scale(.94)}45%{transform:translate(10px,-4px) rotate(4deg)}70%{transform:translateX(-5px)}100%{transform:none;filter:none}}.dnjfloat.big{font-size:44px}
.dnjport.shake{animation:dnjShake .28s}.dnjme.shake{animation:dnjShake .28s}@keyframes dnjShake{0%,100%{transform:none}25%{transform:translateX(-7px)}60%{transform:translateX(6px)}}.dnjport.lunge{animation:dnjLunge .3s}@keyframes dnjLunge{50%{transform:translateY(16px) scale(1.06)}}
.dnjname{font-size:15px}.dnjlore{display:block;margin:4px 6px 0;font:italic 12px/1.35 Georgia,'Times New Roman',serif;color:#d9c39a;text-align:center;animation:dnjlorein .6s ease both}@keyframes dnjlorein{from{opacity:0;transform:translateY(4px)}}.dnjraidhit{display:flex;align-items:center;gap:6px;justify-content:center;padding:6px 10px;border-radius:10px;background:#ef444422;border:1px solid #ef444455;font-size:13px;margin:4px 0}.dnjraidhit b{font-size:16px;color:#fca5a5}.dnjraidbrk{color:#facc15;font-weight:800}.dnjbar{position:relative;display:block;width:100%;height:18px;border-radius:9px;background:#0008;border:1px solid #2c313a;overflow:hidden}.dnjbar i{position:absolute;inset:0 auto 0 0;transition:width .3s ease}.dnjbar b{position:absolute;inset:0;display:grid;place-items:center;font-size:11.5px;text-shadow:0 1px 2px #000}
.dnjchips{display:flex;gap:5px;flex-wrap:wrap;justify-content:center;min-height:22px}.dnjchip{display:inline-flex;align-items:center;gap:4px;background:#ffffff12;border-radius:99px;padding:2px 8px;font-size:12px;font-weight:700}.dnjchip.red{color:#ff8a8a;background:#ef444422}
.dnjme{position:relative;padding:8px 14px 4px;display:flex;flex-direction:column;gap:7px;max-width:560px;width:100%;margin:0 auto}.dnjhp{display:flex;align-items:center;gap:7px;flex:1;color:#ff8a8a}.dnjstatus{padding:0 14px 6px;max-width:560px;width:100%;margin:0 auto}
.dnjshield{display:inline-flex;align-items:center;gap:5px;color:#5b6474;font-weight:800;min-width:54px;justify-content:flex-end}.dnjshield.on{color:#7dd3fc}
.dnjap{display:inline-flex;align-items:center;gap:5px;color:#ffc857}.dnjap i{width:14px;height:14px;border-radius:50%;border:2px solid #ffc857;opacity:.35}.dnjap i.on{background:#ffc857;opacity:1}.dnjap b{margin-left:4px;font-size:13px}
.dnjfam{display:inline-flex;align-items:center;gap:4px;color:#c084fc}.dnjfam i{width:8px;height:8px;border-radius:50%;background:#3a4050}.dnjfam i.on{background:#c084fc}
.dnjacts{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:6px 14px 10px;max-width:560px;width:100%;margin:0 auto}
.dnjact{position:relative;text-align:left;border:1px solid #2c313a;background:#1b1f26;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-height:58px}.dnjact b{font-size:14.5px;padding-right:42px}.dnjact em{position:absolute;top:9px;right:10px;font-style:normal;font-size:11.5px;font-weight:800;color:#ffc857}
.dnjact.basic{border-color:#ef444477}.dnjact.parry{border-color:#7dd3fc77}.dnjact.skill{border-color:#c084fc77}.dnjact.weapon{border-color:#ffb02077}.dnjact[aria-disabled="true"]{opacity:.42}.dnjact:active{transform:scale(.97)}
.dnj .dnjend{grid-column:1/-1;border:0;border-radius:12px;background:#e8b54a;color:#141a00;font-weight:900;padding:12px}.dnj.busy .dnjacts{opacity:.6}
.dnjfloat{position:absolute;top:34%;font-size:26px;font-weight:900;color:#fff;text-shadow:0 2px 6px #000,0 0 2px #000;pointer-events:none;animation:dnjFloat 1.05s ease-out forwards;z-index:6;white-space:nowrap;transform:translateX(-50%)}
.dnjfloat.crit{color:#ffc857;font-size:36px}.dnjfloat.bleed{color:#ff6b6b;font-size:21px}.dnjfloat.hurt{color:#ff6b6b}.dnjfloat.shield{color:#7dd3fc;font-size:20px}.dnjfloat.heal{color:#4ade80;font-size:20px}.dnjfloat.note{color:#d8b4fe;font-size:16px}.dnjfloat.rip{color:#7dd3fc}.dnjfloat.gold{color:#ffc857;font-size:15px;top:30px;left:auto!important;right:12px;transform:none}
@keyframes dnjFloat{0%{opacity:0;margin-top:14px;scale:.6}15%{opacity:1;scale:1.15}30%{scale:1}100%{opacity:0;margin-top:-46px}}
.dnjmapwrap{flex:1;overflow-y:auto;display:flex;flex-direction:column;align-items:center;gap:6px;padding:4px 10px}.dnjbossline{color:#ffc857;font-size:13px}.dnjmap{position:relative;flex:none}

.dnjnode{position:absolute;transform:translate(-50%,-50%);width:50px;height:50px;border-radius:50%;border:2px solid #3a4050;background:#181b20;color:#8d95a3;display:grid;place-items:center;padding:0}.dnjnode:disabled{opacity:.75}
.dnjnode.elite{color:#c084fc;border-color:#c084fc88}.dnjnode.shop{color:#ffc857;border-color:#ffc85788}.dnjnode.camp{color:#fb923c;border-color:#fb923c88}.dnjnode.mystery{color:#7dd3fc;border-color:#7dd3fc88}.dnjnode.combat{color:#ff8a8a;border-color:#ef444488}
.dnjnode.boss{width:68px;height:68px;color:#ffc857;border-color:#ffc857;background:#2a2110}.dnjnode.open{opacity:1;box-shadow:0 0 0 3px #e8b54a55,0 0 20px #e8b54a66;border-color:#e8b54a;animation:dnjPulse 1.4s ease-in-out infinite}.dnjnode.here{background:#e8b54a;color:#141a00;border-color:#e8b54a;opacity:1}.dnjnode.done{opacity:.4}
@keyframes dnjPulse{50%{box-shadow:0 0 0 6px #e8b54a33,0 0 26px #e8b54a88}}
.dnjlegend{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;color:#8d95a3;font-size:11.5px;padding:2px 0 6px}.dnjlegend span{display:inline-flex;align-items:center;gap:4px}.dnjpick{text-align:center}
.dnjoffer{display:flex;gap:12px;align-items:center;text-align:left;background:#181b20;border:1px solid #2c313a;border-radius:14px;padding:10px;width:100%}.dnjoffer>span:nth-child(2){display:flex;flex-direction:column;gap:2px;min-width:0}.dnjoffer em{font-style:normal;font-size:11px;color:#8d95a3}.dnjoffer:disabled{opacity:.45}.dnjoffer.shopit>span:nth-child(2){flex:1}.dnjoffer.sold{opacity:.4}.dnjbuy{flex:none;border:0;border-radius:10px;background:#ffc857;color:#201600;font-weight:900;padding:9px 11px;display:inline-flex;align-items:center;gap:5px;min-width:64px;justify-content:center}.dnj .dnjbuy{color:#201600}.dnjbuy:disabled{background:#2c313a;color:#8d95a3}.dnj .dnjbuy:disabled{color:#8d95a3}.dnjbuy.sell{background:#20242b;border:1px solid #3a4050}.dnj .dnjbuy.sell{color:#eef0f3}.dnjh{margin:8px 2px 0;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#d8b4fe}.dnjoffer.grim{cursor:default}.dnjoffer.locked{background:#131519}.dnjrune.sil img{filter:grayscale(1) brightness(.3) contrast(1.3) blur(.6px)}.dnjrune.sil>.dnji{opacity:.25}.dnjrune.sil>i{position:absolute;inset:0;display:grid;place-items:center;color:#8d95a3}.dnjoffer:active{transform:scale(.98)}
.dnjbelt{display:flex;align-items:center;gap:7px;padding:0 14px 6px;max-width:560px;width:100%;margin:0 auto;min-height:36px}.dnjbelt small{font-size:11.5px}.dnjbsep{width:1px;height:22px;background:#3a4050;margin:0 3px}
.dnjbtnc{background:none;border:0;padding:0;border-radius:50%}.dnjbtnc.on>span{box-shadow:0 0 0 2px #fff,0 0 14px var(--pc)}
.dnjpot,.dnjrel{--pc:#3a4050;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex:none;color:var(--pc);border:2px solid var(--pc);background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--pc) 32%,#14161b),#14161b 75%);overflow:hidden}.dnjpot img,.dnjrel img{width:100%;height:100%;object-fit:cover}
.dnjrel{border-radius:10px}.dnjpot.none{border-style:dashed;opacity:.5}.dnjoffer>.dnjpot,.dnjoffer>.dnjrel{width:52px;height:52px}.dnjoffer>.dnjpot .dnji,.dnjoffer>.dnjrel .dnji{width:26px;height:26px}
.dnjinfo>.dnjbuy{margin-left:auto}
.dnjact{min-height:74px;gap:1px}.dnjact strong{font-size:13.5px;font-weight:800;color:#eef0f3}.dnjact.basic strong{color:#ff9d9d}.dnjact.parry strong{color:#9bdcff}.dnjact.skill strong{color:#dcc0ff}.dnjact.weapon strong{color:#ffd27a}.dnjact small{font-size:11.5px;line-height:1.25}
.dnjfam{background:#ffffff10;border:1px solid #c084fc55;border-radius:99px;padding:4px 8px 4px 7px;display:inline-flex;align-items:center;gap:4px;color:#c084fc}.dnjfam.on{background:#c084fc33}.dnjfam u{text-decoration:none;font-size:11px;font-weight:900;width:15px;height:15px;border-radius:50%;background:#c084fc;color:#14101d;display:grid;place-items:center;margin-left:2px}
.dnjap i.bonus.on{background:#e8b54a;border-color:#e8b54a;box-shadow:0 0 8px #e8b54a}.dnjap.gain{animation:dnjGain .5s ease-out}@keyframes dnjGain{30%{transform:scale(1.25);filter:brightness(1.6)}}
.dnjfloat.ap{color:#e8b54a;font-size:30px;top:10%}.dnjfloat.wide{font-size:14px;white-space:normal;width:260px;text-align:center;left:50%!important}
.dnjmapwrap{background:#0b0908}.dnjmap{border-radius:18px;border:1px solid #4a3a28;box-shadow:inset 0 0 60px 18px #000c,inset 0 0 0 4px #1b140d,0 10px 30px -12px #000;margin:4px 0 2px;
  background:radial-gradient(120% 80% at 50% 0%,#3a2c1d55,#0000 60%),radial-gradient(90% 60% at 20% 70%,#2d241955,#0000 70%),radial-gradient(70% 50% at 85% 40%,#33271b44,#0000 70%),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .32  0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E"),linear-gradient(#1c1610,#120e0a)}
.dnjmap>svg{position:absolute;inset:0;overflow:visible}.dnjmap>svg path{fill:none;stroke:var(--p1,#7a6548);stroke-width:3.5;stroke-linecap:round;stroke-dasharray:1 9;opacity:.75}.dnjmap>svg path.done{stroke:var(--p2,#d9c39a);stroke-dasharray:7 7;opacity:.95}.dnjmap>svg path.live{stroke:#e8b54a;stroke-dasharray:7 8;opacity:1;animation:dnjDash 1s linear infinite;filter:drop-shadow(0 0 4px #e8b54a99)}@keyframes dnjDash{to{stroke-dashoffset:-15}}
.dnjplaque{position:absolute;left:50%;top:12px;transform:translateX(-50%);text-align:center;padding:5px 22px 7px;white-space:nowrap;background:linear-gradient(#2a1f12,#1a130b);border:1px solid #8a6a2f;border-radius:6px;box-shadow:0 4px 14px #000a,inset 0 0 0 2px #120d07}.dnjplaque:before,.dnjplaque:after{content:'';position:absolute;top:50%;width:18px;height:1px;background:#8a6a2f}.dnjplaque:before{right:100%}.dnjplaque:after{left:100%}
.dnjplaque small{display:block;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:#b8975a}.dnjplaque b{font-size:16px;color:#ffd98a;font-family:Georgia,'Times New Roman',serif;letter-spacing:.02em}
.dnjfloors i{position:absolute;left:8px;transform:translateY(-50%);font-style:normal;font-size:11px;font-family:Georgia,serif;color:#6e5b43}
.dnj .dnjnode{--nc:#8d95a3;position:absolute;transform:translate(-50%,-50%);width:56px;height:56px;padding:0;border-radius:50%;border:2px solid var(--nc);color:var(--nc);display:flex;align-items:center;justify-content:center;opacity:1;
  background:radial-gradient(circle at 35% 28%,color-mix(in srgb,var(--nc) 30%,#2a2118),#15100b 72%);box-shadow:0 0 0 3px #0e0a07,0 0 0 4px color-mix(in srgb,var(--nc) 35%,#0000),0 0 18px -3px var(--nc),inset 0 -5px 9px #000a,0 6px 10px -4px #000}
.dnjnode>span{display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:50%;overflow:hidden}.dnjnode .dnji{display:block;margin:0;vertical-align:0;filter:drop-shadow(0 1px 2px #000)}.dnjnode img{width:100%;height:100%;object-fit:cover}
.dnjnode:disabled{filter:saturate(.75) brightness(.8)}.dnjnode.done{filter:grayscale(.85) brightness(.55);box-shadow:0 0 0 3px #0e0a07}
.dnj .dnjnode.boss{width:84px;height:84px;border-width:3px;background:#1a1208;box-shadow:0 0 0 3px #0e0a07,0 0 0 5px #8a6a2f,0 0 30px -2px #ffb020aa,0 8px 14px -4px #000}.dnjnode.boss:disabled{filter:none}.dnjnode.boss em{position:absolute;top:-17px;left:50%;transform:translateX(-50%);color:#ffd98a;filter:drop-shadow(0 2px 3px #000);font-style:normal}
.dnj .dnjnode.open{filter:none;border-color:#e8b54a;box-shadow:0 0 0 3px #0e0a07,0 0 0 5px #e8b54a88,0 0 22px #e8b54a99,inset 0 -5px 9px #000a;animation:dnjPulse 1.4s ease-in-out infinite}
.dnj .dnjnode.here{filter:none;background:radial-gradient(circle at 35% 28%,#e9ff8a,#9fc81f 75%);color:#141a00;border-color:#f0ffb0}
@keyframes dnjPulse{50%{box-shadow:0 0 0 3px #0e0a07,0 0 0 8px #e8b54a44,0 0 30px #e8b54acc,inset 0 -5px 9px #000a}}
.dnjlegend b{font-weight:600;color:#a89a84}
.dnjslots.n5 .dnjrune{width:58px;height:58px}.dnjslots.n5 .dnjsep{width:5px}.dnjslots.n6 .dnjrune{width:49px;height:49px;border-radius:11px}.dnjslots.n6 .dnjsep{width:3px}.dnjslots.n6 .dnjrune small{font-size:8.5px}
.dnjhelp{flex:none;width:24px;height:24px;margin-left:6px;border-radius:50%;border:1px solid #4a5263;background:#1b1f26;color:#b8c0cc;font:italic 700 13px Georgia,serif;display:grid;place-items:center;padding:0}
.dnjrune u{position:absolute;top:0;left:0;z-index:2;text-decoration:none;font-size:8.5px;font-weight:900;letter-spacing:.02em;padding:1px 5px 2px 4px;border-radius:0 0 8px 0;color:#14161b;background:var(--ec)}
.dnjrune.ed-or{--ec:#ffc857;border-color:#ffc857;box-shadow:0 0 12px -2px #ffc857cc,inset 0 0 0 1px #fff3}.dnjrune.ed-prisme{--ec:#7dd3fc;border-color:#0000;background-clip:padding-box;box-shadow:0 0 0 2px #7dd3fc,0 0 14px -1px #c084fcbb}.dnjrune.ed-neg{--ec:#c084fc;border-color:#c084fc;box-shadow:0 0 12px -2px #c084fc}
.dnjrune.ed-neg img{filter:invert(1) hue-rotate(180deg) contrast(1.05)}
.dnjrune.ed-or:after,.dnjrune.ed-prisme:after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(115deg,#0000 30%,#ffffff70 48%,#0000 62%);background-size:260% 100%;animation:dnjSheen 2.6s linear infinite;mix-blend-mode:screen}
.dnjrune.ed-prisme:after{background:linear-gradient(115deg,#ff5fa255,#ffd86055 25%,#5fffb055 50%,#5fb8ff55 75%,#c57bff55);background-size:300% 100%;animation-duration:3.4s}
@keyframes dnjSheen{from{background-position:130% 0}to{background-position:-130% 0}}
.dnjedl{display:block;margin-top:2px}
.dnjrare{font-style:normal;font-size:10px;font-weight:700;padding:1px 6px;border-radius:6px;background:rgba(192,132,252,.2);color:#e9d5ff;margin-left:4px;vertical-align:1px}
.dnjpop{position:absolute;inset:0;z-index:60;background:#05060acc;display:flex;align-items:center;justify-content:center;padding:22px;animation:dnjIn .14s ease both}
.dnjpopin{width:100%;max-width:340px;background:#1b1f26;border:1px solid #3a4050;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:8px;box-shadow:0 22px 50px -10px #000}.dnjpopin>b{font-size:16px}.dnjpopin small{font-size:13px;line-height:1.4;color:#c9cfd8}.dnjpopin em{font-style:normal;font-size:11.5px;color:#8d95a3}
.dnjpopf{display:flex;gap:8px;margin-top:6px}.dnjpopf .dnjbtn{padding:11px}
.dnjstage{overflow:hidden;padding-top:2px}.dnjenemy{height:100%;min-height:0;justify-content:center}.dnj .dnjport{flex:0 1 210px;min-height:84px;width:auto;height:auto;max-width:100%}.dnjintent,.dnjnamerow,.dnjenemy .dnjbar,.dnjenemy .dnjchips{flex:none}
.dnjnamerow{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.dnjpass{display:inline-flex;align-items:center;gap:5px;border-radius:99px;border:1px solid #7c879888;background:#ffffff10;color:#cbd5e1;font-size:11.5px;font-weight:800;padding:2px 4px 2px 9px}.dnjpass.elite{border-color:#c084fc;color:#dcc0ff}.dnjpass.boss{border-color:#ffb020;color:#ffd27a}
.dnjpass u{text-decoration:none;font-size:10.5px;font-weight:900;width:15px;height:15px;border-radius:50%;background:currentColor;display:grid;place-items:center}.dnjpass u{color:inherit;-webkit-text-fill-color:#14161b}
.dnjintent .ice{color:#9bdcff;border-color:#7dd3fc88}.dnjchip.gold{color:#ffd27a;background:#ffb02022}.dnjchip.green{color:#86efac;background:#22c55e22}
.dnjact b i{font-style:normal;font-size:10.5px;font-weight:800;color:#8d95a3;margin-left:2px;white-space:nowrap}
.dnj .dnjact.frozen{opacity:1;border-color:#7dd3fc;background:linear-gradient(160deg,#17324a,#132030);box-shadow:inset 0 0 18px #7dd3fc33}.dnjact.frozen b,.dnjact.frozen strong,.dnjact.frozen em{opacity:.45}.dnjact.frozen small{color:#9bdcff;font-weight:700}
.dnjquip{display:flex;align-items:center;gap:10px;margin:2px 0 4px;animation:dnjquipIn .5s .25s both}.dnjquip img{width:72px;height:72px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 8px #000a)}
.dnjquip span{position:relative;flex:1;min-width:0;background:#f4ead2;color:#2a1c0e;border-radius:14px;padding:9px 12px;font-size:14px;line-height:1.35;box-shadow:0 4px 12px #0008}.dnjquip span::before{content:'';position:absolute;left:-7px;top:50%;margin-top:-7px;border:7px solid transparent;border-left:0;border-right-color:#f4ead2}
.dnjqt{font-style:normal;display:block;min-height:1.35em}.dnjquip b{display:block;font-size:11.5px;letter-spacing:.3px;text-transform:uppercase;color:color-mix(in srgb,var(--cc) 55%,#2a1c0e);margin-bottom:1px}
@keyframes dnjquipIn{from{opacity:0;transform:translateY(8px) scale(.96)}}@media (prefers-reduced-motion:reduce){.dnjquip{animation:none}}
.dnjinterest,.dnjclean{display:flex;align-items:center;gap:10px;background:#ffc85714;border:1px solid #ffc85755;border-radius:14px;padding:9px 12px;color:#ffc857}.dnjinterest span,.dnjclean span{display:flex;flex-direction:column;gap:1px}.dnjinterest small,.dnjclean small{color:#c9b98f;font-size:11.5px}.dnjclean{background:#5eead414;border-color:#5eead455;color:#5eead4}.dnjclean small{color:#a5c9c2}
.dnjacts{position:relative}.dnjap{flex:none;white-space:nowrap}.dnjme .dnjchips{flex:1;justify-content:flex-end;flex-wrap:nowrap;overflow:hidden;min-width:0}.dnjme .dnjchip{white-space:nowrap}
@media (max-height:680px){.dnjact{min-height:0;padding:6px 9px}.dnjact small{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}.dnjend{padding:10px}.dnjbelt{min-height:30px;padding-bottom:3px}.dnjpot,.dnjrel{width:28px;height:28px}.dnjslots .dnjrune,.dnjslots.n5 .dnjrune{width:48px;height:48px}.dnjslots.n6 .dnjrune{width:44px;height:44px}.dnjme{gap:4px;padding-top:4px}}
.dnj.camp{background:linear-gradient(#0c0d12e6 0,#0c0d1255 16%,#0c0d1200 40%,#0c0d1200 58%,#0c0d12d9 78%,#0c0d12 100%),url(assets/dungeon/campfire_bg.webp) center/cover no-repeat,#0c0d12}
.dnj.shop{background:linear-gradient(#0c0d12f5 0,#0c0d12c2 20%,#0c0d1299 48%,#0c0d1270 74%,#0c0d12e6 100%),url(assets/dungeon/shop_bg.webp) center/cover no-repeat,#0c0d12}
.dnjfire{position:absolute;left:50%;top:60%;width:0;height:0;pointer-events:none;z-index:0}.dnjfire i{position:absolute;left:0;top:0;border-radius:50%;transform:translate(-50%,-50%);mix-blend-mode:screen}
.dnjfire i:first-child{width:min(120vw,620px);height:min(120vw,620px);background:radial-gradient(circle,#ff9a3c3d 0,#ff7a1c1f 34%,#0000 66%);animation:dnjGlow 4.6s ease-in-out infinite}
.dnjfire i:last-child{width:min(52vw,260px);height:min(52vw,260px);background:radial-gradient(circle,#ffd27a52 0,#ff9a3c24 45%,#0000 70%);animation:dnjGlow 2.3s ease-in-out infinite reverse}
@keyframes dnjGlow{0%,100%{opacity:.72;transform:translate(-50%,-50%) scale(.96)}38%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}64%{opacity:.84;transform:translate(-50%,-50%) scale(1)}}
.dnj.camp .dnjtop,.dnjcampbox{position:relative;z-index:1}
.dnjcampbox{margin-top:auto;padding:0 14px 18px;max-width:560px;width:100%;align-self:center;display:flex;flex-direction:column;gap:12px}
.dnjcamphead{text-align:center;text-shadow:0 2px 10px #000}.dnjcamphead h2{margin:0;font:700 24px Georgia,'Times New Roman',serif;color:#ffe2b0}.dnjcamphead p{margin:2px 0 0;font-size:13px;color:#d9c8ab}
.dnjcamp{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.dnj .dnjchoice{--hc:#f5b942;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:16px 10px 14px;min-height:214px;border-radius:18px;border:1.5px solid color-mix(in srgb,var(--hc) 70%,#0000);color:#f3ead9;
  background:radial-gradient(120% 70% at 50% 0,color-mix(in srgb,var(--hc) 30%,#0000),#0000 70%),linear-gradient(#241a12f0,#120e0bf5);box-shadow:0 0 26px -6px var(--hc),inset 0 0 0 1px #ffffff12,0 14px 26px -12px #000;transition:transform .12s}
.dnjchoice:active{transform:scale(.97)}.dnjchoice.rest{--hc:#8fd05a}.dnjchoice.forge{--hc:#ff7a1c}.dnj .dnjchoice:disabled{filter:grayscale(.8) brightness(.7);box-shadow:none}
.dnjmed{width:74px;height:74px;border-radius:50%;display:grid;place-items:center;color:var(--hc);border:2px solid var(--hc);background:radial-gradient(circle at 35% 28%,color-mix(in srgb,var(--hc) 38%,#1a130c),#120d09 74%);box-shadow:0 0 22px -2px var(--hc),inset 0 -6px 10px #000a;animation:dnjMed 3s ease-in-out infinite}
.dnjchoice.rest .dnjmed{box-shadow:0 0 22px -2px #8fd05a,0 0 34px -4px #f5b942,inset 0 -6px 10px #000a}@keyframes dnjMed{50%{filter:brightness(1.22)}}
.dnjchoice b{font:700 19px Georgia,'Times New Roman',serif;color:#fff3dc}.dnjchoice strong{font-size:14px;font-weight:800;color:var(--hc)}.dnjchoice small{font-size:12px;line-height:1.3;color:#cdbfa8}
.dnjhpmini{position:relative;width:86%;height:9px;border-radius:99px;background:#00000080;overflow:hidden;border:1px solid #ffffff1f}.dnjhpmini i{position:absolute;left:0;top:0;bottom:0;border-radius:99px}.dnjhpmini i:first-child{background:#8fd05a66}.dnjhpmini i:last-child{background:#ef4444}
.dnjbelt{overflow-x:auto;scrollbar-width:none}.dnjbelt::-webkit-scrollbar{display:none}.dnjbelt>*{flex:none}
.dnjpurse{display:flex;align-items:center;justify-content:space-between;gap:8px;max-width:560px;width:100%;margin:0 auto;padding-right:14px}.dnjpurse>span{flex:1;min-width:0}.dnjpurse .dnjbelt{padding-bottom:2px}
.dnjpurse>b{display:inline-flex;align-items:center;gap:6px;font-size:22px;font-weight:900;color:#ffd35c;text-shadow:0 0 14px #ffb02088;white-space:nowrap}.dnjpurse>b small{font-size:10.5px;font-weight:700;color:#c9b98f;text-transform:uppercase;letter-spacing:.06em;margin-left:2px}
.dnj.shop .dnjtop .dnjgold{display:none}.dnjshophint{display:block;text-align:center;font-size:11.5px;color:#a89a84;margin:-2px 0 2px}
.dnjstall{gap:12px;padding-top:8px}
.dnjshelf{position:relative;padding:0 6px 13px}.dnjshelf:after{content:'';position:absolute;left:0;right:0;bottom:0;height:11px;border-radius:4px;background:linear-gradient(#8a5a2b,#5b3a1b 55%,#3a2410);box-shadow:0 8px 14px -4px #000d,inset 0 1px 0 #c98d4e99,inset 0 -2px 0 #0006}
.dnjwares{display:flex;justify-content:space-evenly;align-items:flex-end;gap:8px}.dnjwares.three{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.dnj .dnjware{background:none;border:0;padding:0 0 7px;display:flex;flex-direction:column;align-items:center;gap:5px;color:#eef0f3;min-width:0;transition:transform .12s}.dnjware:active{transform:translateY(2px) scale(.97)}
.dnjware.big .dnjrune{width:100%;height:auto;aspect-ratio:1;max-width:124px;border-radius:16px;box-shadow:0 10px 18px -8px #000}.dnjware.big .dnjrune small{display:none}.dnjware.big .dnjrune u{font-size:11px;padding:2px 8px 3px 6px}.dnjware.big .dnjrune .dnji{width:44px;height:44px}
.dnjware.big>b{font-size:12.5px;line-height:1.15;text-align:center;min-height:29px;display:flex;align-items:center;text-shadow:0 1px 4px #000}
.dnjware>.dnjpot,.dnjware>.dnjrel,.dnjware>.dnjscroll{width:54px;height:54px;border-radius:13px;box-shadow:0 8px 14px -8px #000}.dnjware>.dnjpot{border-radius:50%}.dnjware>.dnjscroll small{display:none}
.dnjtag{font-style:normal;display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:900;color:#231700;padding:3px 9px 3px 7px;border-radius:5px 5px 9px 9px;background:linear-gradient(#ffe08a,#f2b23a);box-shadow:0 2px 0 #9a6a12,0 4px 8px -2px #000a;white-space:nowrap}
.dnjware.big .dnjtag{font-size:15px;padding:4px 12px 4px 9px}.dnjtag.poor{background:linear-gradient(#6b6456,#4d483e);color:#d6cdb9;box-shadow:0 2px 0 #2c2922}.dnjtag.sold{background:#20242b;color:#8d95a3;box-shadow:none}
.dnjware.sold>:not(.dnjtag){filter:grayscale(1) brightness(.45)}
.dnjreroll{align-self:center;width:auto;padding:10px 18px;border-radius:99px;background:#1b1f26e6}
.dnjpoph{display:flex;gap:12px;align-items:center}.dnjpoph>span:last-child{display:flex;flex-direction:column;gap:3px;min-width:0}.dnjpoph>.dnjpot,.dnjpoph>.dnjrel{width:64px;height:64px;border-radius:14px}.dnjpoph>.dnjpot{border-radius:50%}
.dnjpopf{flex-wrap:wrap}.dnjpopf .dnjbtn{flex:1 1 120px}.dnj .dnjbtn.sellb{background:#2a2118;border-color:#8a6a2f;color:#ffd98a}
.dnjrune s{position:absolute;top:0;right:0;z-index:2;text-decoration:none;font-size:9.5px;font-weight:900;line-height:1;padding:3px 5px;border-radius:0 0 0 8px;color:#14161b;background:#e8b54a;box-shadow:-1px 1px 4px #0008}.dnjrune em+s{top:15px;border-radius:8px 0 0 8px}
.dnjware.big .dnjrune s{font-size:12px;padding:4px 7px}.dnjstat{display:block;color:#e8b54a!important;font-weight:700}
.dnj .dnjmap{background:linear-gradient(#00000073,#00000073),var(--mapbg) center/100% 100% no-repeat,#120e0a}
.dnj[data-biome=givre] .dnjmap,.dnj[data-biome=forge] .dnjmap,.dnj[data-biome=neant] .dnjmap{background:linear-gradient(#00000073,#00000073),var(--mapbg) center/100% 100% no-repeat,#120e0a;border-color:var(--p1);box-shadow:inset 0 0 0 1px #0008,0 10px 30px -12px #000}
.dnjbio{--bc:#d9c39a;flex:none;border-radius:99px;border:1px solid color-mix(in srgb,var(--bc) 60%,#0000);background:color-mix(in srgb,var(--bc) 14%,#14161b);color:var(--bc);font-size:11.5px;font-weight:800;padding:4px 9px}
.dnjbiomes{gap:8px}.dnj .dnjbiome{--bc:#d9c39a;display:flex;gap:10px;align-items:center;text-align:left;width:100%;padding:8px;border-radius:12px;border:1.5px solid #2c313a;background:#14161b;color:#eef0f3}
.dnj .dnjbiome.on{border-color:var(--bc);background:color-mix(in srgb,var(--bc) 12%,#14161b);box-shadow:0 0 16px -6px var(--bc)}
.dnjbthumb{flex:none;width:54px;height:72px;border-radius:9px;overflow:hidden;display:grid;place-items:center;background:#0c0d12;color:var(--bc);border:1px solid color-mix(in srgb,var(--bc) 50%,#0000)}.dnjbthumb img{width:100%;height:100%;object-fit:cover}
.dnjbiome>span:last-child{display:flex;flex-direction:column;gap:2px;min-width:0}.dnjbiome b{font-size:14.5px;color:var(--bc)}.dnjbiome em{font-style:normal;font-size:11.5px;font-weight:700;color:#c9cfd8}.dnjbiome small{font-size:11.5px;line-height:1.3;color:#8d95a3}
.dnjchip.ice{color:#bfe9ff;background:#7dd3fc22}
.dnj .dnjnode.guardian{width:72px;height:72px;border-width:3px;box-shadow:0 0 0 3px #0e0a07,0 0 0 5px #f472b688,0 0 26px -2px #f472b6aa,0 8px 14px -4px #000}.dnjnode.guardian em{position:absolute;top:-17px;left:50%;transform:translateX(-50%);font-style:normal;font-size:10.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#f9a8d4;text-shadow:0 1px 4px #000;white-space:nowrap}
.dnjtierrow{display:grid;grid-template-columns:repeat(10,1fr);gap:4px}.dnj .dnjtier{height:34px;border-radius:9px;border:1.5px solid #2c313a;background:#14161b;color:#c9cfd8;font-weight:900;font-size:13.5px;padding:0;display:grid;place-items:center}.dnj .dnjtier.on{border-color:#e8b54a;background:#e8b54a22;color:#e8b54a}.dnj .dnjtier:disabled{opacity:.45}
.dnjtierinfo{display:flex;flex-direction:column;gap:2px}.dnjtierinfo em{font-style:normal;font-weight:800;font-size:12.5px;color:#e8b54a}.dnjtierinfo small{color:#c9cfd8}
.dnjlastrel{display:flex;flex-wrap:wrap;gap:6px}.dnjbossrel>.dnjrel{width:64px!important;height:64px!important;border-radius:14px}
.dnjbossrel{border-color:color-mix(in srgb,var(--pc) 55%,#0000)!important;box-shadow:0 0 18px -8px var(--pc)}.dnjbossrel u{text-decoration:none;font-weight:800;color:#ff8a8a}
.dnjact em.up{color:#ff8a8a;font-weight:900}
.dnjcamp{grid-template-columns:repeat(3,1fr);gap:8px}.dnj .dnjchoice{padding:14px 6px 12px;min-height:206px}.dnjchoice.purge{--hc:#c084fc}.dnjchoice b{font-size:16.5px}.dnjchoice strong{font-size:12.5px}.dnjchoice small{font-size:11px}.dnjmed{width:62px;height:62px}
.dnjwares.many{gap:4px}.dnjwares.many .dnjware>.dnjpot,.dnjwares.many .dnjware>.dnjrel,.dnjwares.many .dnjware>.dnjscroll{width:44px;height:44px;border-radius:11px}.dnjwares.many .dnjware>.dnjpot{border-radius:50%}.dnjwares.many .dnjtag{font-size:11.5px;padding:2px 6px 2px 4px;gap:2px}.dnjwares.many .dnjtag .dnji{width:10px;height:10px}
.dnjseal u{font-size:8px}.dnjsealpick{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.dnjsealpick button{background:none;border:0;padding:0}.dnjsealpick .dnjrune{width:58px;height:58px}
.dnjsum{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}.dnjsum span{display:flex;flex-direction:column;gap:2px;min-width:0}.dnjsum small{font-size:11px;color:#8d95a3;text-transform:uppercase;letter-spacing:.05em}.dnjsum b{font-size:15.5px;display:flex;align-items:center;gap:6px}.dnjsum b i{font-style:normal}
.dnjsumrunes{display:flex;flex-wrap:wrap;gap:8px}.dnjsumrunes .dnjrune{width:58px;height:58px}
.dnjfin.won h2{color:#ffd98a}.dnjfin.won{color:#ffb020}.dnjfin.lost h2{color:#ff8a8a}.dnjfin.lost{color:#ef4444}
.dnjrune.stone{border-color:#9aa3ad!important;box-shadow:inset 0 0 0 2px #cfd6dd55,0 0 10px -2px #cfd6dd88!important;background:#8f979f}.dnjrune.stone img,.dnjrune.stone .dnji{filter:grayscale(1) brightness(1.25) contrast(.75);opacity:.75}.dnjrune.stone small{background:#5d646bcc;color:#e9edf1}.dnjrune.stone.off{filter:none}
.dnjslots.chain .dnjslot{transition:opacity .12s,filter .12s;opacity:.5;filter:saturate(.6)}.dnjslots.chain .dnjslot.lit{opacity:1;filter:none;z-index:3;animation:dnjLit .3s cubic-bezier(.2,1.6,.4,1) both}.dnjslot.lit .dnjrune{box-shadow:0 0 0 2px #fff,0 0 22px 4px var(--rc)}
@keyframes dnjLit{0%{transform:scale(1)}45%{transform:scale(1.24) translateY(-5px);filter:brightness(1.7)}100%{transform:scale(1.1) translateY(-2px);filter:brightness(1.15)}}
.dnj.quake{animation:dnjQuake .26s linear}.dnj.quake2{animation:dnjQuake2 .38s linear}
@keyframes dnjQuake{20%{transform:translate(-3px,2px)}40%{transform:translate(3px,-2px)}60%{transform:translate(-2px,-1px)}80%{transform:translate(2px,1px)}}
@keyframes dnjQuake2{10%{transform:translate(-6px,3px) rotate(-.3deg)}25%{transform:translate(6px,-4px) rotate(.3deg)}40%{transform:translate(-5px,-2px)}55%{transform:translate(4px,3px)}70%{transform:translate(-3px,1px)}85%{transform:translate(2px,-1px)}}
@media (prefers-reduced-motion:reduce){.dnj.quake,.dnj.quake2{animation:none}.dnjslots.chain .dnjslot.lit{animation:none}}
.dnjrune.stone:after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;opacity:.9;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64' fill='none' stroke='%231c2126' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M30 0l-4 11 7 8-9 10 5 9-8 12 4 14M26 11l-12-3M33 19l13-5 6 4M24 29L9 33l-6-4M29 38l12 6 3 10 9 4M21 50l-10 6'/%3E%3Cpath stroke='%23f2f5f8' stroke-width='.7' opacity='.7' d='M31 1l-4 10 7 8-9 10 5 9-8 12 4 13'/%3E%3C/svg%3E") center/cover}
.dnjrune.stone{animation:dnjStone .45s ease-out}@keyframes dnjStone{0%{filter:brightness(2.4)}100%{filter:none}}
.dnjrunes.locked .dnjslots{outline:1.5px dashed #c084fc;outline-offset:5px;border-radius:14px}.dnjrunes.locked .dnjslot{cursor:not-allowed}.dnjrunes.locked .dnjsep{background:#c084fc66}
.dnjlock{width:fit-content;margin-left:auto;margin-right:auto;display:flex;align-items:center;gap:5px;font-size:11.5px;font-weight:800;color:#dcc0ff;background:#c084fc26;border:1px solid #c084fc88;border-radius:99px;padding:2px 10px;margin-bottom:6px}
.dnjdecks{display:grid;grid-template-columns:1fr 1fr;gap:8px}.dnj .dnjdeck{display:flex;flex-direction:column;gap:1px;align-items:flex-start;text-align:left;padding:9px 11px;border-radius:12px;border:1.5px solid #2c313a;background:#14161b;color:#eef0f3}.dnj .dnjdeck.on{border-color:#e8b54a;background:#e8b54a18}.dnjdeck b{font-size:14.5px}.dnjdeck.on b{color:#e8b54a}.dnjdeck em{font-style:normal;font-size:11.5px;color:#8d95a3}
.dnj .dnjseedin{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:12px;border:1.5px solid #2c313a;background:#0f1116;color:#eef0f3;font:700 16px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase}.dnj .dnjseedin::placeholder{font-weight:500;letter-spacing:0;text-transform:none;color:#6c7480}.dnj .dnjseedin:focus{outline:none;border-color:#e8b54a}
.dnjchoice.fightc{--hc:#ef4444}.dnjchoice.dodgec{--hc:#7dd3fc}.dnjchoice strong{color:var(--hc)}.dnjante .dnjport{width:132px;margin:0 auto 4px;box-shadow:none}
.dnjdaily{border-color:#f5b94266}.dnjrank{display:grid;gap:4px;margin-top:8px}.dnjrank span{display:flex;justify-content:space-between;gap:10px;padding:6px 10px;border-radius:10px;background:#ffffff0a;font-size:13px}.dnjrank span.me{background:#f5b9421f;color:#ffe2a3}.dnjrank em{font-style:normal;color:#aeb6c2}
.dnjseals{display:grid;grid-template-columns:auto repeat(4,1fr);gap:4px;margin-top:8px;font-size:12px;align-items:center}.dnjseals i{font-style:normal;text-align:center;padding:5px 2px;border-radius:8px;background:#ffffff0a;color:#6f7786;font-weight:800}.dnjseals i.on{background:color-mix(in srgb,var(--bc) 22%,#14161b);color:var(--bc)}.dnjseals em{font-style:normal;color:#aeb6c2;text-align:center;font-size:10.5px}.dnjseals b{font-size:12px}
.dnjdicebox{position:relative;display:flex;flex-direction:column;gap:6px;padding:6px 12px 10px;max-width:560px;width:100%;margin:0 auto}
.dnj .dnjcombo{display:flex;align-items:baseline;gap:8px;padding:7px 12px;border-radius:12px;border:1px solid #2c313a;background:#171a20;color:#aeb6c2;text-align:left;min-height:38px}
.dnjcombo b{font-size:14px;color:#eef0f3;white-space:nowrap}.dnjcombo b i{font-style:normal;font-size:11px;color:#8d95a3;font-weight:800}.dnjcombo strong{font-size:17px;font-weight:900;color:#8d95a3}.dnjcombo small{flex:1;text-align:right;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dnj .dnjcombo.on{border-color:#f5b942;background:linear-gradient(160deg,#3a2c0c,#1d1a12);box-shadow:0 0 18px -6px #f5b942}.dnjcombo.on b{color:#ffe2a3}.dnjcombo.on strong{color:#f5b942}.dnjcombo.gain{animation:dnjGain .5s ease-out}
.dnjdice{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}
.dnj .dnjdie{position:relative;aspect-ratio:1;min-height:52px;padding:0;border:0;border-radius:15px;background:#0c0d10;color:var(--fc);transform:translateY(0);transition:transform .14s cubic-bezier(.3,1.5,.5,1),box-shadow .14s;
  /* relief : tranche sombre sous le dé, ombre portée, puis liseré clair en haut */
  box-shadow:0 5px 0 #06070a,0 9px 14px -3px #000c,0 0 0 1px #000}
.dnjdiein{position:absolute;inset:0;border-radius:15px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:linear-gradient(160deg,color-mix(in srgb,var(--fc) 16%,#1b1f26),#14171c)}
.dnjdiein::after{content:"";position:absolute;inset:0;border-radius:15px;pointer-events:none;box-shadow:inset 0 2px 1px #ffffff38,inset 0 -5px 7px #000b,inset 2px 0 2px #ffffff14,inset -2px 0 3px #0008;background:linear-gradient(155deg,#ffffff1f 0%,#fff0 34%,#0000 62%,#00000059 100%)}
.dnjface.img{display:block;width:100%;height:100%}.dnjface.img img{width:100%;height:100%;object-fit:cover;display:block;border-radius:inherit}.dnjface.img u{right:2px;bottom:2px;font-size:10px;background:#0d0f13e6}
/* cadre doré : dé verrouillé ou dé d'une combinaison */
.dnj .dnjdie.hot,.dnj .dnjdie.lock{box-shadow:0 0 0 2.5px #ffd24a,0 0 0 4px #7a5200,0 0 16px 3px #ffc83d99,0 5px 0 #06070a,0 9px 14px -3px #000c}
.dnj .dnjdie.lock{transform:translateY(-6px);box-shadow:0 0 0 2.5px #ffd24a,0 0 0 4px #7a5200,0 0 18px 4px #ffc83dbb,0 11px 0 -2px #06070a,0 16px 16px -4px #000d}
.dnjdie.hot .dnjdiein::after,.dnjdie.lock .dnjdiein::after{box-shadow:inset 0 0 0 1px #fff3b0aa,inset 0 2px 1px #ffffff55,inset 0 -5px 7px #000a}
.dnjdie s{position:absolute;top:-6px;right:-5px;z-index:2;width:20px;height:20px;border-radius:50%;background:#ffd24a;color:#3a2600;display:flex;align-items:center;justify-content:center;text-decoration:none;line-height:0;box-shadow:0 2px 4px #000a}
.dnj .dnjdie.frozen{box-shadow:0 0 0 2.5px #7dd3fc,0 0 14px 2px #7dd3fc88,0 5px 0 #06070a,0 9px 14px -3px #000c}.dnjdie.frozen .dnjdiein{filter:saturate(.45) brightness(.9)}.dnjdie.frozen .dnjdiein::after{background:linear-gradient(160deg,#bfe9ff66,#7dd3fc22 55%,#0b2a4466)}.dnjdie.frozen s{background:#7dd3fc;color:#06283d}
.dnjdie:active{transform:translateY(2px) scale(.96)}
/* roulement : le dé décolle, tourne sur lui-même et retombe avec un petit rebond */
.dnjdie.roll{animation:dnjRoll .42s cubic-bezier(.3,.7,.3,1)}.dnjdie.roll .dnjdiein{animation:dnjRollIn .42s linear}
@keyframes dnjRoll{0%{transform:translateY(0) rotate(0) scale(1)}30%{transform:translateY(-16px) rotate(-170deg) scale(.82)}62%{transform:translateY(-5px) rotate(-330deg) scale(.96)}82%{transform:translateY(3px) rotate(-366deg) scale(1.05)}100%{transform:translateY(0) rotate(-360deg) scale(1)}}
@keyframes dnjRollIn{0%{filter:blur(0) brightness(1)}35%{filter:blur(2.5px) brightness(1.5)}70%{filter:blur(1.5px) brightness(1.25)}100%{filter:blur(0) brightness(1)}}
@media (prefers-reduced-motion:reduce){.dnjdie.roll,.dnjdie.roll .dnjdiein{animation:none}}
.dnjface{position:relative;display:inline-flex;color:var(--fc);line-height:0}.dnjface u{position:absolute;right:-9px;bottom:-4px;text-decoration:none;font-size:9.5px;font-weight:900;line-height:1;padding:2px 3px;border-radius:6px;background:#0d0f13;color:var(--fc);border:1px solid var(--fc);display:inline-flex}
.dnjdice{padding:8px 3px 6px}.dnjfacet{overflow:hidden;padding:0}.dnjdlist i,.dnjdeckf i,.dnj .dnjdpick button{overflow:hidden;padding:0;position:relative;box-shadow:0 2px 0 #06070a,inset 0 1px 0 #ffffff22}
.dnjplan{display:flex;flex-wrap:wrap;gap:4px 6px;justify-content:center;min-height:22px}.dnjplan span,.dnjplan b{display:inline-flex;align-items:center;gap:3px;font-size:12px;font-weight:800;padding:2px 7px;border-radius:999px;background:#ffffff0d;color:var(--fc,#c9cfd9)}.dnjplan b{color:#ffe2a3;background:#f5b9421f}
.dnjwline{display:flex;align-items:center;justify-content:center;gap:8px;color:#8d95a3;font-size:11px;line-height:1.2}.dnjwline small{font-size:11px;text-align:center}.dnj .dnjbag{flex:none;display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:999px;border:1px solid #e0b45866;background:#e0b4581a;color:#f0d9a0;font-size:12px;font-weight:800}.dnjdlist span.w-disc i{opacity:.45}
/* 12.83.0 : ennemi détouré : plus de cadre, il se tient sur le sol de l'arène, les pieds en bas */
.dnj .dnjport.cut,.dnj .dnjport.cut.elite,.dnj .dnjport.cut.boss{border:0;border-radius:0;box-shadow:none;background:none;overflow:visible}.dnj .dnjport.cut img{object-fit:contain;object-position:center bottom;filter:drop-shadow(0 8px 10px #000d)}.dnj .dnjport.cut.elite img{filter:drop-shadow(0 0 10px #c084fc88) drop-shadow(0 8px 10px #000d)}.dnj .dnjport.cut.dissolve:after{display:none}.dnj .dnjport.cut.boss img{transform:scale(1.14);transform-origin:center bottom;filter:drop-shadow(0 0 12px #ffb02099) drop-shadow(0 8px 10px #000d)}
/* 12.81.0 : la scène de combat. .dnjduel prend la place du portrait dans la colonne de l'ennemi : ton camp à gauche, l'ennemi à droite, même hauteur. */
.dnj .dnjduel{flex:0 1 210px;min-height:64px;max-width:100%;display:flex;align-items:flex-end;justify-content:center;gap:8px}
.dnj .dnjduel .dnjport{flex:none;height:100%;width:auto;aspect-ratio:1;min-height:0}
.dnjallies{flex:none;height:100%;display:flex;align-items:flex-end;position:relative;pointer-events:none}
.dnjahero{height:94%;display:flex;align-items:flex-end;filter:drop-shadow(0 6px 8px #000c);margin-left:-6px}.dnjahero img{height:100%;width:auto;display:block}
.dnj .dnjafam{pointer-events:auto;position:relative;height:48%;aspect-ratio:1;margin-left:-30%;padding:0;border:0;background:none;color:#f0a060;display:flex;align-items:flex-end;justify-content:center;filter:drop-shadow(0 4px 6px #000c);transition:transform .25s,opacity .25s,filter .25s}
.dnjafam img{height:100%;width:100%;object-fit:contain;display:block}
.dnjafhp{position:absolute;left:8%;right:8%;bottom:-7px;height:5px;border-radius:99px;background:#000a;overflow:hidden}.dnjafhp u{display:block;height:100%;background:linear-gradient(#f6b26b,#b45309);border-radius:99px}
.dnjallies.p-front .dnjafam{transform:translate(18%,6%) scale(1.12)}
.dnjallies.p-back .dnjafam{order:-1;margin-left:0;margin-right:-30%;transform:translateY(-40%) scale(.8);opacity:.8}
.dnjafam.ko{filter:grayscale(1) brightness(.6);transform:rotate(80deg) translate(10%,-10%)!important;opacity:.7}.dnjfhp{display:inline-flex;align-items:center;gap:3px;margin-left:6px;padding:3px 7px;border-radius:99px;background:#4ade801f;border:1px solid #4ade8055;color:#86efac;font-size:11.5px;font-variant-numeric:tabular-nums;position:relative}.dnjfhp.ko{background:#ef44441f;border-color:#ef444466;color:#fca5a5}.dnjfhp.gain{animation:dnjGain .5s ease-out}.dnj .dnjfpos{display:inline-flex;align-items:center;gap:3px;margin-left:5px;padding:4px 8px;border-radius:99px;border:1px solid #f0a06066;background:#f0a0601a;color:#f6c79b;font-size:11.5px;font-weight:800}.dnj .dnjfpos.p-front{border-color:#7dd3fc88;background:#7dd3fc1f;color:#bae6fd}.dnj .dnjfpos.p-back{border-color:#c084fc88;background:#c084fc1f;color:#e9d5ff}.dnj .dnjhealto{display:inline-flex;align-items:center;gap:3px;padding:3px 9px;border-radius:99px;border:1px solid #4ade8088;background:#4ade801f;color:#bbf7d0;font-size:12px;font-weight:800}.dnjdlist .dnjmv{margin-left:auto;gap:3px;display:flex}.dnj .dnjmv button{width:28px;height:28px;border-radius:8px;border:1px solid #ffffff22;background:#ffffff0d;color:#c9cfd9;display:inline-flex;align-items:center;justify-content:center;padding:0}.dnj .dnjmv button:disabled{opacity:.3}.dnj .dnjdiet{color:var(--rc);border-color:var(--rc);background:linear-gradient(160deg,color-mix(in srgb,var(--rc) 22%,#14161c),#101218)}.dnjdfaces{display:flex;gap:3px;margin:4px 0 2px}.dnjdfaces i{font-style:normal;width:24px;height:24px;border-radius:6px;background:#ffffff0d;display:inline-flex;align-items:center;justify-content:center;overflow:hidden}.dnj .dnjdieo{border-color:color-mix(in srgb,var(--pc) 55%,transparent)}.dnj .dnjtrim{display:flex;align-items:center;gap:10px;width:100%;margin-top:10px;text-align:left;padding:12px 14px}.dnjtrim span{display:grid;gap:2px}.dnjtrim small{color:#aab1bd;font-size:11.5px;font-weight:500}.dnjdie .dnjtype{position:absolute;top:3px;left:3px;width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 1.5px #0b0c10;z-index:3}.dnjdlist span.w-hand b{color:#f5b942}.dnjdbtns{display:grid;grid-template-columns:1fr auto 1.2fr;gap:6px}.dnjdbtns .dnjbtn{padding:12px 5px;font-size:14px;white-space:nowrap;gap:5px}.dnjdbtns .dnjbtn[aria-disabled="true"]{opacity:.45}.dnj .dnjdbtns .dnjskill{display:flex;align-items:center;gap:4px;padding-left:9px;padding-right:9px;color:#b9a8d6;white-space:nowrap;min-width:58px;justify-content:center}.dnjskill b{font-variant-numeric:tabular-nums;font-size:13.5px}.dnj .dnjdbtns .dnjskill.ready{color:#fff3d6;border-color:#c084fc;background:linear-gradient(#7c3aed 0%,#5b21b6 55%,#3b1578 100%);box-shadow:0 0 14px -2px #c084fc,inset 0 1px 0 #e9d5ff55;animation:dnjSkill 1.4s ease-in-out infinite}.dnjskill.gain{animation:dnjGain .5s ease-out}@keyframes dnjSkill{50%{box-shadow:0 0 22px 0 #c084fc,inset 0 1px 0 #e9d5ff55}}@media (prefers-reduced-motion:reduce){.dnj .dnjdbtns .dnjskill.ready{animation:none}}.dnjdbtns.gain{animation:dnjGain .5s ease-out}
.dnj.busy .dnjdicebox{pointer-events:none}.dnj.busy .dnjdbtns,.dnj.busy .dnjplan,.dnj.busy .dnjwline{opacity:.6}.dnj .dnjdicebtn{color:#c9cfd9}
.dnjcombos{display:grid;gap:5px;margin:8px 0}.dnjcombos span{display:grid;grid-template-columns:1fr auto;gap:0 8px;padding:6px 9px;border-radius:10px;background:#ffffff0a}.dnjcombos b{font-size:13px}.dnjcombos b i{font-style:normal;font-size:11px;color:#8d95a3}.dnjcombos em{font-style:normal;font-weight:900;color:#f5b942}.dnjcombos small{grid-column:1/-1;color:#aeb6c2}
.dnjdeckf{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:8px}.dnjdeckf em{flex:1 1 100%;font-style:normal;font-size:11.5px;color:#8d95a3}.dnjdeckf i{font-style:normal;width:32px;height:32px;border-radius:9px;background:#ffffff0d;display:inline-flex;align-items:center;justify-content:center}
.dnjdlist{display:grid;gap:4px;margin:6px 0}.dnjdlist span{display:flex;align-items:center;gap:5px}.dnjdlist b{width:16px;color:#8d95a3;font-size:12px}.dnjdlist i{font-style:normal;width:30px;height:30px;border-radius:8px;background:#ffffff0d;display:inline-flex;align-items:center;justify-content:center}
.dnjdpick{display:grid;gap:8px}.dnjdpick div{display:flex;align-items:center;gap:6px}.dnjdpick b{width:42px;font-size:12px;color:#aeb6c2}.dnj .dnjdpick button{flex:1;aspect-ratio:1;max-width:52px;min-height:42px;border-radius:10px;border:1.5px solid color-mix(in srgb,var(--fc) 50%,#20242b);background:#1b1f26;display:inline-flex;align-items:center;justify-content:center}
.dnjwares.duo{display:flex;gap:12px;justify-content:center}.dnjwares.duo .dnjware{flex:1;max-width:170px;flex-direction:row;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}.dnj .dnjpopin{max-height:88vh;overflow-y:auto}
.dnjwlab{display:block;font-size:10px;line-height:1.15;color:#c9cfd9;text-align:center}
@media (max-height:680px){.dnjdie{min-height:44px}.dnjwline{display:none}.dnjdbtns .dnjbtn{padding:9px 8px}}
.dnj .dnjlogb{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.dnj .dnjlogb .dnjbtn{flex:1 1 140px}.dnj .dnjpopf{flex-wrap:wrap}
.dnj .dnjseedtag{background:#ffffff10;border:1px solid #3a4050;border-radius:99px;padding:5px 12px;color:#c9cfd8;font:700 12px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em}
@media (max-height:700px){.dnjrune{width:56px;height:56px}.dnjslots.n5 .dnjrune{width:52px;height:52px}.dnjslots.n6 .dnjrune{width:47px;height:47px}.dnjport{width:min(34vw,130px)}.dnjact{min-height:50px;padding:8px 10px}.dnjtotal{font-size:28px}}
/* ================= v11.2 : habillage dark fantasy (or vieilli, rouge sang, fer et pierre) ================= */
.dnj{--gold1:#f3cf7a;--gold2:#d9a441;--gold3:#8a5a16;--iron1:#4b4436;--iron2:#211d17;--blood1:#b3262f;--blood2:#5e0f17;isolation:isolate;box-shadow:0 0 0 80px #0c0d12}
.dnj.opening{animation:dnjIn .22s ease both}
/* Boutons : acier sombre pour les secondaires, or forgé pour l'action principale, rouge sang pour le combat */
.dnj .dnjbtn{border:1px solid #4b4436;border-radius:11px;background:linear-gradient(#2c2a27,#191816);color:#e9e2d2;box-shadow:inset 0 1px 0 #ffffff1c,inset 0 -2px 0 #0007,0 2px 0 #08080a,0 6px 10px -6px #000;text-shadow:0 1px 0 #000a;transition:transform .1s,filter .1s}
.dnj .dnjbtn:active{transform:translateY(2px);filter:brightness(.92);box-shadow:inset 0 1px 0 #ffffff1c,0 0 0 #000}
.dnj .dnjbtn.primary{border:1px solid #f6dc9a;background:linear-gradient(#f1c865 0%,#d39a34 46%,#a66f18 100%);color:#2a1800;text-shadow:0 1px 0 #ffe9a866;box-shadow:inset 0 1px 0 #fff3c9cc,inset 0 -3px 0 #6f4708,0 0 0 1px #4a3006,0 3px 0 #2b1b03,0 8px 14px -6px #000}
.dnj .dnjbtn.primary:disabled,.dnj .dnjbtn:disabled{filter:grayscale(.7) brightness(.75);opacity:.6}
.dnj .dnjdbtns .dnjbtn.primary{border-color:#e0b458;background:linear-gradient(#c5303a 0%,#8f1822 50%,#5a0d14 100%);color:#ffe9d2;text-shadow:0 1px 2px #000c;box-shadow:inset 0 1px 0 #ff9aa066,inset 0 -3px 0 #3a060b,0 0 0 1px #2a0508,0 3px 0 #1c0305,0 0 16px -4px #c5303a,0 8px 14px -6px #000}
.dnj .dnjend{background:linear-gradient(#f1c865,#a66f18);color:#2a1800}
.dnj .dnjx{background:linear-gradient(#2c2a27,#191816);border:1px solid #4b4436;box-shadow:inset 0 1px 0 #ffffff1c}
.dnj .dnjlink{color:#a89b82}
/* Barres de PV : cadre de fer, liquide en dégradé avec reflet */
.dnj .dnjbar{height:20px;border-radius:7px;border:1px solid #6b5b3a;background:linear-gradient(#050506,#17140f);box-shadow:inset 0 2px 5px #000,0 0 0 1px #0b0a08,0 0 0 2px #2e281d,0 2px 4px #000a}
.dnjbar i{border-radius:5px 3px 3px 5px;box-shadow:inset 0 1px 0 #ffffff59,inset 0 -5px 6px #0007,2px 0 6px -1px #000}
.dnjbar.ehp i{background:linear-gradient(#f0525a 0%,#b81c28 42%,#7a0e18 100%)}.dnjbar.php i{background:linear-gradient(#63c97b 0%,#2b8a47 45%,#145a2b 100%)}
.dnjbar i:after{content:"";position:absolute;inset:2px 3px auto 3px;height:4px;border-radius:3px;background:linear-gradient(#ffffff5c,#fff0)}
.dnj .dnjbar b{color:#fff;font-weight:900;letter-spacing:.02em;text-shadow:0 1px 2px #000,0 0 3px #000}
.dnjhp{color:#e0525a}.dnjshield.on{color:#9bdcff}
/* Panneaux : pierre et fer biseauté, liseré doré discret */
.dnj .dnjcard,.dnj .dnjoffer{border:1px solid #4b4436;background:linear-gradient(160deg,#24211d,#15130f);box-shadow:inset 0 1px 0 #ffffff14,inset 0 0 0 1px #0006,0 6px 14px -8px #000}
.dnj .dnjoffer:active{transform:translateY(1px)}
.dnj .dnjcombo{border:1px solid #5a4d33;border-radius:10px;background:linear-gradient(#26231d,#14120e);box-shadow:inset 0 1px 0 #ffffff1a,inset 0 -2px 0 #0008,0 0 0 1px #0b0a08,0 4px 8px -5px #000}
.dnj .dnjcombo.on{border-color:var(--gold2);background:linear-gradient(#3b2d10,#1a140a);box-shadow:inset 0 1px 0 #ffe7a855,inset 0 -2px 0 #0008,0 0 0 1px #2a1c05,0 0 18px -5px var(--gold2)}
.dnjcombo.on b{color:#ffe7b0}.dnjcombo.on strong{color:var(--gold1);text-shadow:0 0 10px #d9a44188}
.dnjslots .dnjrune{box-shadow:inset 0 1px 0 #ffffff33,inset 0 -4px 6px #000a,0 0 0 1px #0b0a08,0 0 0 2px #3a3223,0 4px 8px -3px #000}
.dnjslots .dnjrune:after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(150deg,#ffffff24 0%,#fff0 32%,#0000 66%,#0000004d 100%)}
.dnj .dnjsep{background:linear-gradient(90deg,#3a3223,#8a6a2c,#3a3223);height:2px}
.dnjintent span{border-color:#4b4436;background:linear-gradient(#24211d,#15130f);box-shadow:inset 0 1px 0 #ffffff12}
.dnj .dnjchip{border-color:#4b4436}.dnjplan span,.dnjplan b{box-shadow:inset 0 0 0 1px #ffffff12}
.dnj .dnjpopin{border:1px solid #5a4d33;background:linear-gradient(170deg,#25221d,#131110);box-shadow:inset 0 1px 0 #ffffff1a,0 0 0 1px #0b0a08,0 22px 50px -10px #000}
.dnjbeta{background:#3b2d10!important;color:var(--gold1)!important;border:1px solid #6b5220}
.dnj .dnjdeck.on{border-color:var(--gold2);background:linear-gradient(#3b2d10,#1a140a);box-shadow:0 0 14px -6px var(--gold2)}.dnjdeck.on b{color:#ffe7b0}
/* Boutique : tuiles illustrées et cartes Booster / Sceau jumelles */
.dnjpic{padding:0;overflow:hidden}.dnjpic img{width:100%;height:100%;object-fit:cover;display:block}.dnjpic .dnji{margin:auto}
.dnjpicb{position:absolute;left:3px;top:3px;width:19px;height:19px;border-radius:50%;display:grid;place-items:center;font-style:normal;background:#0d0f13e6;border:1px solid var(--rc);color:var(--rc)}
.dnjseal.ed-or img{filter:sepia(1) saturate(2.4) hue-rotate(-14deg) brightness(1.05)}.dnjseal.ed-neg img{filter:grayscale(1) contrast(1.25) brightness(.8)}
.dnjwares.duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:stretch}
.dnj .dnjdcard{display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 8px 10px;height:100%;border-radius:13px;border:1px solid #5a4d33;background:linear-gradient(165deg,#28241e,#14120e);box-shadow:inset 0 1px 0 #ffffff1a,0 0 0 1px #0b0a08,0 6px 12px -6px #000;color:#eee6d6;text-align:center}
.dnjdart{width:62px;height:62px;border-radius:11px;overflow:hidden;flex:none;border:1px solid #8a6a2c;box-shadow:0 0 12px -3px #d9a44166,inset 0 0 0 1px #0008;display:grid;place-items:center}.dnjdart img{width:100%;height:100%;object-fit:cover;display:block}
.dnjdcard b{font-size:13px;line-height:1.15;color:#ffe7b0}.dnjdcard small{font-size:11px;line-height:1.25;color:#b9ae98;flex:1}.dnjdcard .dnjtag{margin-top:auto}.dnj .dnjdcard.sold{opacity:.55;filter:grayscale(.6)}.dnjdcard:active{transform:translateY(2px)}
@media (max-height:700px){.dnj .dnjdcard{padding:6px 6px 8px;gap:3px}.dnjdart{width:44px;height:44px}.dnjdcard small{display:none}.dnjdcard b{font-size:12px}}
/* Fond d'ambiance du Biome, assombri et un peu flou, sur Événement, Récompense et Avant-combat */
.dnj.ambient:before{content:"";position:absolute;inset:-28px;z-index:-1;background:var(--arena) center 30%/cover no-repeat;filter:blur(5px) brightness(.42) saturate(.85)}
.dnj.ambient:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(#0c0d12e6 0,#0c0d1266 22%,#0c0d1233 55%,#0c0d12cc 100%)}
.dnj.ambient .dnjhero h2,.dnj.ambient .dnjhero p{text-shadow:0 2px 6px #000}
/* Avant-combat : même police que le reste du jeu */
.dnjante+.dnjcamp .dnjchoice b,.dnjchoice.fightc b,.dnjchoice.dodgec b{font-weight:800;font-size:17px;font-family:inherit;letter-spacing:0;color:#fff}
.dnjchoice.fightc{--hc:#d0353f}.dnjchoice.dodgec{--hc:#8fd3e8}.dnjante+.dnjcamp{grid-template-columns:1fr 1fr;gap:10px}.dnjante+.dnjcamp .dnjchoice small{font-size:12px}
/* Bas de la carte : une seule ligne discrète */
.dnjmapfoot{gap:5px;padding-top:5px;padding-bottom:6px}.dnjmapfoot .dnjpick{font-size:11.5px;color:#a89b82}
.dnjmbar{display:flex;gap:6px;justify-content:center;align-items:center}
.dnj .dnjmbar button{flex:0 1 auto;min-width:0;display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:9px;border:1px solid #3d372b;background:#17151299;color:#b9ae98;font-weight:700;font-size:11.5px;font-family:inherit;letter-spacing:0;white-space:nowrap;min-height:32px}
.dnjmbar button span{overflow:hidden;text-overflow:ellipsis}.dnj .dnjmbar button,.dnj .dnjmbar .dnjseedtag{height:34px;min-height:0;box-sizing:border-box;padding:0 11px;border-radius:9px;font-size:11.5px;letter-spacing:0}.dnj .dnjmbar .dnjseedtag{font-family:ui-monospace,Menlo,Consolas,monospace;color:#d8c9a3;background:#17151299;border-color:#3d372b}.dnj .dnjmbar .quit{color:#c98686;border-color:#4a2a2a}
/* Animations de combo : rien ne sort de l'écran, rien ne recouvre les barres */
.dnjslot:first-child,.dnjslot:first-child .dnjrune{transform-origin:left center}.dnjslot:last-child,.dnjslot:last-child .dnjrune{transform-origin:right center}
.dnjme .dnjfloat.note{top:auto;bottom:calc(100% + 2px)}.dnjenemy .dnjfloat.note.up{font-size:17px;color:var(--gold1)}
.dnjfloat.ap{color:var(--gold1)}
/* ================= v11.3 : Hall en onglets, titres sobres, fin de run compacte ================= */
.dnjtabs{display:grid;grid-template-columns:repeat(3,1fr);gap:0;margin:0 14px 8px;max-width:532px;width:calc(100% - 28px);align-self:center;border-radius:11px;border:1px solid #4b4436;background:#12100ecc;padding:3px;box-shadow:inset 0 1px 0 #ffffff12,0 4px 10px -6px #000}
.dnj .dnjtabs button{border:0;background:none;color:#a89b82;font-weight:800;font-size:13px;font-family:inherit;padding:9px 4px;border-radius:8px;min-height:38px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dnj .dnjtabs button.on{color:#2a1800;background:linear-gradient(#f1c865,#b47a1e);box-shadow:inset 0 1px 0 #fff3c9aa,inset 0 -2px 0 #6f4708,0 2px 6px -2px #000}
.dnjhallb{gap:8px;padding-top:0}.dnj .dnjcard.tight{padding:10px 11px;display:flex;flex-direction:column;gap:7px}.dnjcard.tight>small{line-height:1.3;font-size:11.5px}
.dnjstrip{display:flex;align-items:center;gap:10px}.dnj .dnjdstrip{flex:1;min-width:0;display:grid;grid-template-columns:1fr auto;gap:0 8px;align-items:center;text-align:left;padding:8px 11px;border-radius:11px;border:1px solid #7a5e22;background:linear-gradient(#33270f,#191308);color:#eee6d6;box-shadow:inset 0 1px 0 #ffe7a833,0 4px 10px -6px #000}
.dnjdstrip b{font-size:13px;color:#ffe7b0}.dnjdstrip small{grid-column:1;font-size:11px;color:#b9ae98;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dnjdstrip em{grid-row:1/3;grid-column:2;font-style:normal;font-size:11.5px;font-weight:800;color:#2a1800;background:linear-gradient(#f1c865,#b47a1e);padding:5px 9px;border-radius:8px;white-space:nowrap}.dnjdstrip.done em{background:#2c2a27;color:#d8c9a3;border:1px solid #4b4436}
.dnjstrip .dnjkeys{display:flex;gap:1px;flex:none}.dnjstrip .dnjkey{width:19px}.dnjstrip .dnjkey .dnji{width:17px;height:17px}
.dnjdecks.four{grid-template-columns:repeat(4,1fr);gap:5px}.dnj .dnjdecks.four .dnjdeck{padding:8px 2px;min-height:38px;text-align:center;align-items:center}.dnjdecks.four .dnjdeck b{font-size:12px;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.dnjcard.tight .dnjdeckf{margin-top:0;gap:4px}.dnjcard.tight .dnjdeckf i{width:34px;height:34px}
.dnjbiogrid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.dnj .dnjbiogrid .dnjbiome{display:flex;flex-direction:column;align-items:stretch;gap:3px;padding:3px 3px 5px;border-radius:10px;border:1.5px solid #3d372b;background:#17151299;text-align:center;min-width:0}
.dnjbiogrid .dnjbthumb{width:auto;height:auto;aspect-ratio:1.15;border-radius:7px;overflow:hidden;display:grid;place-items:center;background:#0c0d12;color:var(--bc)}.dnjbiogrid .dnjbthumb img{width:100%;height:100%;object-fit:cover}
.dnjfoot.dnjhallf{flex-direction:row;gap:8px}.dnjhallf .dnjbtn{flex:1 1 0;min-width:0;white-space:nowrap;padding-left:8px;padding-right:8px}.dnjhallf .dnjbtn.primary{flex:1.5 1 0}
@media (max-height:700px){.dnjcard.tight>small:not(.dnjbioinfo){display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.dnjcard.tight .dnjdeckf i{width:30px;height:30px}.dnjbioinfo{-webkit-line-clamp:1}}
.dnjbiogrid .dnjbiome b{letter-spacing:-.02em;font-size:9.6px;line-height:1.1;color:#b9ae98;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dnj .dnjbiogrid .dnjbiome.on{border-color:var(--bc);background:color-mix(in srgb,var(--bc) 16%,#14120e);box-shadow:0 0 12px -4px var(--bc)}.dnjbiogrid .dnjbiome.on b{color:#fff}
.dnjbioinfo{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dnjtierhead{margin-top:2px}.dnj .dnjtierq{display:inline-flex;align-items:center;gap:5px;border:0;background:none;color:#b9ae98;font-weight:700;font-size:11.5px;font-family:inherit;padding:4px 0;min-height:26px}
.dnjcard.tight .dnjtierrow{gap:4px}.dnjseedon{display:flex;align-items:center;gap:6px;justify-content:center;color:#d8c9a3;font-size:11.5px}
.dnjbetarow{margin-top:8px;gap:10px;align-items:center}.dnjbetarow small{flex:1}
/* Titre sobre avec filet doré, à la place des icônes génériques */
.dnjtitle{text-align:center;padding:10px 10px 2px}.dnjtitle h2{margin:0;font-size:22px;color:#f3ead9;letter-spacing:.01em;text-shadow:0 2px 6px #000}
.dnjtitle h2:after{content:"";display:block;width:min(64%,210px);height:9px;margin:7px auto 6px;background:linear-gradient(90deg,#0000,#d9a441 30%,#f6dc9a 50%,#d9a441 70%,#0000) center/100% 1.5px no-repeat,radial-gradient(circle,#f6dc9a 0 2.5px,#0000 3.5px) center/9px 9px no-repeat}
.dnjtitle p{margin:0;color:#c9bfa9;line-height:1.4;font-size:13.5px;text-shadow:0 1px 4px #000}.dnjtitle.dnjfin.won h2{color:#ffd98a}.dnjtitle.dnjfin.lost h2{color:#ff9a9a}.dnjtitle.dnjfin.lost h2:after{filter:hue-rotate(-38deg) saturate(1.3)}
.dnjsub{margin:2px 0 0;text-align:center;color:#c9bfa9;font-size:13px}.dnjsub b{color:#ffe7b0;margin-right:4px}
/* Fin de run : grille serrée et boutons de log discrets */
.dnjsum.four{grid-template-columns:repeat(4,minmax(0,1fr));gap:9px 8px}.dnjsum.four small{font-size:9.5px;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dnjsum.four b{font-size:13.5px;gap:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.dnjsum.four i{font-style:normal}
.dnj .dnjsum.four .dnjseedtag{padding:0;border:0;background:none;font-size:12.5px;color:#d8c9a3;text-decoration:underline dotted;min-height:0;height:auto}
.dnjlogc{margin-top:2px}
/* ================= v11.4 : confort, lisibilité et finitions ================= */
/* Valeur d'un dé verrouillé */
.dnjdval{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);z-index:2;display:inline-flex;align-items:center;gap:2px;padding:2px 6px;border-radius:8px;background:#0d0f13f2;border:1px solid var(--fc);color:var(--fc);font-weight:900;font-size:10.5px;line-height:1.1;font-family:inherit;white-space:nowrap;box-shadow:0 2px 5px #000b;quotes:none}.dnjdval .dnji{width:9px;height:9px}
.dnjdice{padding-bottom:11px}
/* Reliques : toujours des médaillons ronds à double cerclage doré. Les Runes restent des tablettes carrées. */
.dnj .dnjrel,.dnj .dnjware>.dnjrel,.dnj .dnjpoph>.dnjrel,.dnj .dnjbossrel>.dnjrel,.dnj .dnjoffer>.dnjrel{border-radius:50%!important;border:2px solid #d9a441;overflow:hidden;box-shadow:0 0 0 1.5px #3a2a08,0 0 0 3px color-mix(in srgb,var(--pc) 70%,#6b4c12),0 3px 8px -2px #000,inset 0 2px 3px #ffffff40,inset 0 -4px 6px #000a}
.dnjrel img{border-radius:50%}
.dnjoffer{position:relative}.dnjkind{position:absolute;top:5px;right:8px;font-weight:800;font-size:8.5px;line-height:1;font-family:inherit;font-style:normal;letter-spacing:.14em;color:#b9ae98;border:1px solid #4b4436;border-radius:5px;padding:2px 5px;background:#12100ecc}.dnjkind.rel{color:#f1c865;border-color:#7a5e22}
.dnjoffer>span:nth-child(2)>b:first-child{padding-right:0}.dnjoffer:has(>.dnjkind)>span:nth-child(2)>b:first-child{padding-right:58px}
/* Sceaux de Combinaison : une teinte et un motif par combinaison */
.dnjcseal{position:relative;box-shadow:0 0 14px -2px var(--rc),inset 0 0 0 1px #0008}.dnjcseal img{filter:hue-rotate(var(--hue)) saturate(1.25)}
.dnj .dnjrune u.dnjmotif{position:absolute;top:auto;left:50%;bottom:3px;transform:translateX(-50%);z-index:2;text-decoration:none;font-weight:900;font-size:12px;line-height:1;font-family:inherit;padding:3px 6px;border-radius:7px;background:#0d0f13f0;color:var(--rc);border:1.5px solid var(--rc);white-space:nowrap;letter-spacing:.02em}
.dnj .dnjcoffer{border-color:color-mix(in srgb,var(--rc) 55%,#4b4436)}
/* Mort d'un Boss ou d'un Gardien */
.dnj.dnjfreeze .dnjstage{filter:contrast(1.25) saturate(1.3)}.dnj.dnjfreeze *{animation-play-state:paused!important}
.dnjport.slain{opacity:1;transition:none}.dnjport.fatal{animation:dnjFatal .15s linear both!important;animation-play-state:running!important}
@keyframes dnjFatal{0%{filter:brightness(1)}35%{filter:brightness(3.2) sepia(1) saturate(4) hue-rotate(-12deg)}100%{filter:brightness(1.7) sepia(.8) saturate(3) hue-rotate(-38deg)}}
.dnjport.dissolve{position:relative;animation:dnjDissolve 1.05s cubic-bezier(.5,0,.8,.4) both}
.dnjport.dissolve:after{content:"";position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply;animation:dnjCrack 1.05s linear both;background:linear-gradient(115deg,#0000 47%,#000 48.5%,#000 50%,#0000 51%) 0 0/62% 100%,linear-gradient(64deg,#0000 47.5%,#000 49%,#000 50.5%,#0000 52%) 30% 0/74% 100%,linear-gradient(158deg,#0000 48%,#000 49.5%,#000 50.5%,#0000 52%) 0 20%/100% 58%}
@keyframes dnjDissolve{0%{opacity:1;transform:scale(1);filter:brightness(1.6) saturate(1.4)}22%{opacity:1;transform:scale(1.03);filter:brightness(.8) saturate(.7)}60%{opacity:.75;transform:scale(.93);filter:brightness(.42) grayscale(.6) blur(.6px)}100%{opacity:0;transform:scale(.8);filter:brightness(.15) grayscale(1) blur(4px)}}
@keyframes dnjCrack{0%{opacity:0}18%{opacity:.85}100%{opacity:1}}
.dnjembers{position:absolute;inset:0;pointer-events:none;z-index:3}.dnjembers i{position:absolute;left:var(--x);top:58%;width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(#fff3c9,#ffb347 45%,#e0452a 80%,#0000);box-shadow:0 0 8px 1px #ff9a3c;opacity:0;animation:dnjEmber .95s ease-out var(--d) both}
@keyframes dnjEmber{0%{opacity:0;transform:translate(0,0) scale(.6)}18%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-150px) scale(.2)}}
.dnjslain{position:absolute;left:50%;top:50%;z-index:4;transform:translate(-50%,-50%);white-space:nowrap;font-weight:900;font-size:23px;line-height:1.1;font-family:inherit;letter-spacing:.06em;color:#ffe7b0;padding:10px 20px;text-shadow:0 2px 0 #3a2a08,0 0 18px #d9a441;background:linear-gradient(90deg,#0000,#000d 16%,#000d 84%,#0000);border-top:1.5px solid #d9a441;border-bottom:1.5px solid #d9a441;animation:dnjSlain 1.05s cubic-bezier(.2,1.4,.4,1) both}
@keyframes dnjSlain{0%{opacity:0;transform:translate(-50%,-50%) scale(1.5)}22%{opacity:1;transform:translate(-50%,-50%) scale(1)}85%{opacity:1}100%{opacity:1;transform:translate(-50%,-50%) scale(1.03)}}
/* Finitions */
.dnjtitle.small h2{font-size:18px}.dnjsub.rule{padding-bottom:9px;margin-bottom:2px;background:linear-gradient(90deg,#0000,#d9a441 35%,#f6dc9a 50%,#d9a441 65%,#0000) bottom center/min(60%,200px) 1.5px no-repeat}
.dnj .dnjcamphead h2,.dnj .dnjchoice b{font-family:inherit;font-weight:800;letter-spacing:0}
.dnj .dnjbuy{border:1px solid #f6dc9a;background:linear-gradient(#f1c865 0%,#d39a34 46%,#a66f18 100%);color:#2a1800;text-shadow:0 1px 0 #ffe9a866;box-shadow:inset 0 1px 0 #fff3c9cc,inset 0 -2px 0 #6f4708,0 0 0 1px #4a3006,0 2px 0 #2b1b03}
.dnj .dnjbuy:disabled{border-color:#4b4436;background:linear-gradient(#2c2a27,#191816);color:#8d8676;text-shadow:none;box-shadow:inset 0 1px 0 #ffffff14}.dnj .dnjbuy.sell{border-color:#4b4436;background:linear-gradient(#2c2a27,#191816);color:#e9e2d2;text-shadow:none;box-shadow:inset 0 1px 0 #ffffff1c,0 2px 0 #08080a}
/* Barre du haut : le titre reste entier sur une ligne, c'est le badge du Biome qui se serre */
.dnjtop{gap:8px}.dnjtop>b{flex:1 0 auto;white-space:nowrap;font-size:clamp(13px,4.1vw,16px);max-width:100%}.dnj .dnjbio{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:clip;padding-left:8px;padding-right:8px}.dnjtop .dnjgold{flex:none;white-space:nowrap}
.dnjtop.tight{gap:6px}.dnjtop.tight>b{font-size:13px}.dnj .dnjtop.tight .dnjbio{font-size:10.5px;padding:5px 7px;letter-spacing:-.01em}.dnjtop.tight .dnjgold{font-size:12px;padding-left:7px;padding-right:7px}.dnjtop.tight .dnjx{width:32px;height:32px}
.dnjtop.tighter>b{font-size:12px;letter-spacing:-.01em}.dnj .dnjtop.tighter .dnjbio{font-size:9.5px;padding:5px 5px}.dnjtop.tighter .dnjgold .dnji{display:none}
.dnjbiogrid .dnjbiome b{font-size:clamp(8px,2.25vw,9.6px);text-overflow:clip}
.dnjsum.four{grid-template-columns:1.38fr .62fr .9fr 1.1fr}.dnjsum.four b{font-size:13px;text-overflow:clip}
/* v11.5 : mort de chaque ennemi selon son rang, Feu de camp vivant */
.dnjport.fall{animation:dnjFall .4s linear both}
@keyframes dnjFall{0%{opacity:1;transform:scale(1.05);filter:brightness(2.8) saturate(.5)}18%{opacity:1;transform:translate(-4px,-4px) scale(1.03) rotate(-3deg);filter:brightness(2) saturate(.7)}42%{opacity:1;transform:translate(1px,3px) scale(.98) rotate(2deg);filter:brightness(.8)}100%{opacity:0;transform:translate(6px,30px) scale(.86) rotate(8deg);filter:brightness(.18) grayscale(.7)}}
.dnjport.shatter{position:relative;animation:dnjShatter .75s cubic-bezier(.5,0,.85,.45) both}
.dnjport.shatter:after{content:"";position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(circle,#ede9fe 0,#a78bfa 34%,#94a3b866 60%,#0000 78%);animation:dnjFlashOut .4s ease-out both}
@keyframes dnjFlashOut{0%{opacity:1}100%{opacity:0}}
@keyframes dnjShatter{0%{opacity:1;transform:scale(1.04);filter:brightness(1.9) saturate(1.2)}10%{transform:translateX(-6px)}20%{transform:translateX(6px)}30%{transform:translateX(-4px)}40%{opacity:1;transform:translateX(3px) scale(1);filter:brightness(.85) saturate(.7)}70%{opacity:.7;transform:scale(.94);filter:brightness(.45) grayscale(.6) blur(.6px)}100%{opacity:0;transform:scale(.82);filter:brightness(.15) grayscale(1) blur(4px)}}
.dnjembers.ash i{top:56%;background:radial-gradient(#fff,#d1d5db 50%,#9ca3af 80%,#0000);box-shadow:0 0 8px 1px #e5e7ebcc;animation:dnjAsh .36s ease-out var(--d) both}
@keyframes dnjAsh{0%{opacity:0;transform:translate(0,0) scale(1)}20%{opacity:1}65%{opacity:.9}100%{opacity:0;transform:translate(var(--dx),-84px) scale(.55)}}
.dnjembers.steel i{background:radial-gradient(#f5f3ff,#a78bfa 45%,#64748b 80%,#0000);box-shadow:0 0 10px 2px #8b5cf6;animation:dnjEmber2 .58s ease-out var(--d) both}
@keyframes dnjEmber2{0%{opacity:0;transform:translate(0,0) scale(1)}15%{opacity:1}65%{opacity:.9}100%{opacity:0;transform:translate(var(--dx),-130px) scale(.5)}}
.dnjfire:before{content:"";position:absolute;left:0;top:0;width:min(30vw,150px);height:min(38vw,190px);border-radius:50%;transform:translate(-50%,-56%);mix-blend-mode:screen;background:radial-gradient(ellipse,#ffe2a05c 0,#ffab4a2e 42%,#0000 70%);animation:dnjFlicker 1.7s steps(1,end) infinite}
@keyframes dnjFlicker{0%{opacity:.75}9%{opacity:1}17%{opacity:.62}26%{opacity:.9}38%{opacity:.7}47%{opacity:1}58%{opacity:.8}66%{opacity:.58}78%{opacity:.95}89%{opacity:.72}100%{opacity:.75}}
.dnjsparks{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
.dnjsparks i{position:absolute;left:calc(50% + var(--x));top:60%;width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(#fff1c4,#ffb347 50%,#e0652a 85%,#0000);box-shadow:0 0 6px #ff9a3c;opacity:0;animation:dnjSpark var(--t) linear var(--d) infinite}
@keyframes dnjSpark{0%{opacity:0;transform:translate(0,0) scale(1)}12%{opacity:.85}55%{opacity:.6;transform:translate(calc(var(--dx)*.7),-22vh) scale(.8)}100%{opacity:0;transform:translate(var(--dx),-40vh) scale(.35)}}
.dnj.campfx .dnjchoice,.dnj.campfx .dnjoffer,.dnj.campfx .dnjfoot{pointer-events:none}
.dnj.campfx .dnjoffer{position:relative;overflow:visible}
.dnjcampfx{position:absolute;inset:0;pointer-events:none;z-index:6;animation:dnjHalo .5s ease-out both}
.dnjcampfx.rest{background:radial-gradient(circle at 50% 62%,#fde68a59 0,#4ade8040 32%,#22c55e1a 55%,#0000 74%)}
.dnjcampfx.forge{background:radial-gradient(circle at 50% 50%,#ffd27a2e 0,#0000 60%)}
.dnjcampfx.purge{background:radial-gradient(circle at 50% 50%,#a78bfa2b 0,#0000 60%)}
@keyframes dnjHalo{0%{opacity:0;transform:scale(.9)}35%{opacity:1}100%{opacity:0;transform:scale(1.12)}}
.dnjchoice.fxrest{border-color:#86efac!important;box-shadow:0 0 0 1px #86efac80,0 0 26px -2px #4ade80aa}
.dnjchoice.fxrest .dnjhpmini i:last-child{transition:width .45s cubic-bezier(.2,.7,.3,1),background .45s;background:#4ade80}
.dnjoffer.fxforge .dnjrune{animation:dnjForged .5s ease-out both}
@keyframes dnjForged{0%{transform:scale(1);filter:brightness(1)}18%{transform:scale(.9);filter:brightness(3) saturate(.5)}45%{transform:scale(1.14);filter:brightness(1.7) drop-shadow(0 0 10px #ffc857)}100%{transform:scale(1);filter:brightness(1.15) drop-shadow(0 0 6px #ffc85799)}}
.dnjoffer.fxpurge .dnjrune{animation:dnjPurged .5s ease-in both}
.dnjoffer.fxpurge>span{transition:opacity .4s;opacity:.35}
@keyframes dnjPurged{0%{opacity:1;transform:scale(1);filter:none}30%{opacity:1;filter:brightness(1.4) hue-rotate(-40deg) drop-shadow(0 0 10px #a78bfa)}100%{opacity:0;transform:translateY(-12px) scale(1.18);filter:blur(5px) hue-rotate(-60deg) drop-shadow(0 0 14px #8b5cf6)}}
.dnjburst{position:absolute;width:0;height:0;pointer-events:none;z-index:3}
.dnjburst i{position:absolute;left:0;top:0;width:var(--s);height:var(--s);margin:calc(var(--s)/-2);border-radius:50%;opacity:0;animation:dnjBurst .5s cubic-bezier(.1,.7,.3,1) var(--d) both}
.dnjburst.forge i{background:radial-gradient(#fffbe6,#ffc857 50%,#f59e0b 85%,#0000);box-shadow:0 0 7px 1px #ffb347}
.dnjburst.purge i{background:radial-gradient(#f5f3ff,#a78bfa 55%,#0000);box-shadow:0 0 8px 1px #8b5cf6;animation-duration:.55s}
@keyframes dnjBurst{0%{opacity:0;transform:translate(0,0) scale(.5)}15%{opacity:1}70%{opacity:.9}100%{opacity:0;transform:translate(var(--bx),var(--by)) scale(.3)}}
@media (prefers-reduced-motion:reduce){.dnjsparks,.dnjfire:before,.dnjcampfx,.dnjburst{display:none}.dnj .dnjfire i{animation:none!important}}
/* v12 : dés de l'ennemi, sabotages, relance forcée, potions à cible */
.dnjintent{gap:7px;align-items:center;min-height:48px}
.dnjedie{position:relative;flex:none;width:46px;height:46px;border-radius:11px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;color:var(--ec);border:1px solid #4a4038;background:radial-gradient(circle at 32% 24%,#3a3331 0,#1d1a1b 55%,#0e0c0d 100%);box-shadow:inset 0 1px 0 #ffffff1f,inset 0 -3px 0 #0009,0 0 0 1px #050405,0 4px 0 #050405,0 7px 10px -3px #000c;padding:0;font-family:inherit}
.dnjedie .dnji{filter:drop-shadow(0 1px 1px #000)}
.dnjedie b{font-weight:900;font-size:13px;line-height:1;color:#f1ece4;text-shadow:0 1px 2px #000;white-space:nowrap;letter-spacing:-.01em}
.dnjedie.atk{border-color:#7a2f2f}.dnjedie.guard{border-color:#44586b}
.dnjedie.gel{border-color:#7dd3fc;box-shadow:inset 0 0 12px #7dd3fc55,0 0 0 1px #050405,0 4px 0 #050405,0 0 12px -2px #7dd3fc}
.dnjedie.brulure{border-color:#fb923c;box-shadow:inset 0 0 12px #fb923c55,0 0 0 1px #050405,0 4px 0 #050405,0 0 12px -2px #fb923c}
.dnjedie.malediction{border-color:#a78bfa;box-shadow:inset 0 0 12px #8b5cf655,0 0 0 1px #050405,0 4px 0 #050405,0 0 12px -2px #8b5cf6}
.dnjedie.idle{opacity:.45}.dnjedie.idle:after{content:"";width:9px;height:9px;border-radius:50%;background:#3d3a3c;box-shadow:inset 0 1px 2px #000}
.dnjedie u{position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:var(--ec);color:#0b0c10;font-weight:900;font-size:11px;line-height:18px;text-align:center;text-decoration:none;box-shadow:0 2px 4px #000a}
.dnjedie.broken,.dnjedie.done{opacity:.4;filter:grayscale(1)}
.dnjedie.broken:before{content:"";position:absolute;left:-3px;right:-3px;top:50%;height:3px;border-radius:2px;background:#e5e7eb;transform:rotate(-38deg);box-shadow:0 0 0 1px #000}
.dnjedie.on{outline:2px solid #e8c56a;outline-offset:2px}
.dnjedie.pick{animation:dnjPick 1s ease-in-out infinite;outline:2px solid #e5e7eb;outline-offset:2px}
@keyframes dnjPick{0%,100%{outline-color:#e5e7eb}50%{outline-color:#e5e7eb33}}
.dnjedie.roll{animation:dnjFoeRoll .35s cubic-bezier(.3,.7,.3,1) both}
@keyframes dnjFoeRoll{0%{transform:translateY(-14px) rotate(140deg) scale(.7);opacity:0;filter:blur(2px)}55%{transform:translateY(3px) rotate(-14deg) scale(1.06);opacity:1;filter:blur(.5px)}100%{transform:none;opacity:1;filter:none}}
.dnjemods{flex-basis:100%;display:flex;flex-wrap:wrap;justify-content:center;gap:4px 8px;font-size:10.5px;line-height:1.15;font-weight:800;color:#ffc857}
.dnjemods i{font-style:normal;white-space:nowrap}.dnjemods .ice{color:#9bdcff}
.dnjintent .dnjemods{margin-top:-1px}
.dnjdie.burnt{box-shadow:0 0 0 2.5px #fb923c,0 0 14px 2px #f9731688,0 5px 0 #06070a,0 9px 14px -3px #000c;animation:dnjBurnt 1.1s ease-in-out infinite}
@keyframes dnjBurnt{0%,100%{box-shadow:0 0 0 2.5px #fb923c,0 0 12px 1px #f9731677,0 5px 0 #06070a,0 9px 14px -3px #000c}50%{box-shadow:0 0 0 2.5px #fdba74,0 0 18px 4px #f97316aa,0 5px 0 #06070a,0 9px 14px -3px #000c}}
.dnjdie.burnt .dnjdiein::after{background:linear-gradient(0deg,#f9731655,#fb923c1a 55%,#0000)}
.dnjdie em.dnjsabo{position:absolute;top:-7px;left:-5px;z-index:2;display:inline-flex;align-items:center;gap:1px;padding:2px 5px 2px 3px;border-radius:9px;font-style:normal;font-weight:900;font-size:10.5px;line-height:1;white-space:nowrap;box-shadow:0 2px 4px #000a}
.dnjdie.burnt em.dnjsabo{background:#fb923c;color:#2a1000}
.dnjdie.cursed{box-shadow:0 0 0 2.5px #a78bfa,0 0 14px 2px #8b5cf688,0 5px 0 #06070a,0 9px 14px -3px #000c}
.dnjdie.cursed .dnjdiein{background:radial-gradient(circle at 50% 40%,#2a2238,#0d0a14 75%)}
.dnjdie.cursed em.dnjsabo{background:#a78bfa;color:#14092a}
.dnjdie.src{outline:2.5px solid #c4b5fd;outline-offset:2px}
.dnjdie.pick{outline:2px dashed #c4b5fd99;outline-offset:2px}
.dnjface.void{color:#8b7fa8}
.dnj .dnjdbtns .dnjbtn.force{border-color:#7f1d1d;background:linear-gradient(#5a1018 0%,#3a0a10 55%,#22060a 100%);color:#fecaca;text-shadow:0 1px 2px #000c;box-shadow:inset 0 1px 0 #ff8a8a33,inset 0 -2px 0 #0009}
.dnj .dnjdbtns .dnjbtn.force{white-space:nowrap;font-size:13.5px;padding-left:4px;padding-right:4px}
.dnj.sacrifice:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:8;background:radial-gradient(circle at 50% 70%,#0000 35%,#7f1d1d99 100%);animation:dnjFlashOut .45s ease-out both}
.dnjaim{display:flex;align-items:center;gap:8px;padding:5px 8px 5px 10px;border-radius:10px;min-height:38px;border:1px solid #8b7fd0;background:linear-gradient(#2a2440,#15121f);color:#e9e5ff;font-size:12.5px;line-height:1.2;font-weight:800}
.dnjaim span{flex:1;min-width:0}.dnjaim .dnjpot{flex:none;width:26px;height:26px}
.dnjaim button{flex:none;border:1px solid #6b62a0;border-radius:8px;background:#0f0d18;color:#d6d0ff;font-weight:800;font-size:12px;padding:6px 9px;font-family:inherit}
@media (max-height:680px){.dnjintent{min-height:40px;gap:6px;flex-wrap:nowrap}.dnjedie{width:38px;height:38px;border-radius:9px}.dnjedie b{font-size:11.5px}.dnjedie .dnji{width:14px;height:14px}.dnjedie u{top:-5px;right:-5px;min-width:16px;height:16px;line-height:16px;font-size:10px}.dnjemods{flex-basis:auto;flex-direction:column;align-items:flex-start;gap:1px;font-size:10px;min-width:0}.dnjintent .dnjemods{margin:0 0 0 2px}.dnjemods i{white-space:normal}}
@media (prefers-reduced-motion:reduce){.dnjedie.roll,.dnjedie.pick,.dnjdie.burnt{animation:none}}
/* v12.1 : Matériaux des dés (cadre posé par-dessus le dé, pour rester lisible avec un verrou ou un sabotage), faces à synergie, Trempe de Dé */
.dnjdie[class*="mat-"]::before,.dnjmat::before{content:"";position:absolute;inset:-1px;border-radius:16px;z-index:1;pointer-events:none}
.dnjdie.mat-verre::before,.dnjmat.mat-verre::before{border:2px solid #d6f2ffcc;background:linear-gradient(135deg,#ffffff66 0,#ffffff00 22%,#ffffff00 68%,#9bdcff55 100%);box-shadow:inset 0 0 9px #9bdcffb0,inset 0 0 0 3px #bfe9ff26}
.dnjdie.mat-acier::before,.dnjmat.mat-acier::before{border:3px solid #96a2af;box-shadow:inset 0 0 0 1px #2a3038,inset 0 1px 0 1px #e5e7eb66;background:radial-gradient(circle at 5px 5px,#f1f5f9 0 1.6px,#39414b 1.7px 2.6px,#0000 2.7px),radial-gradient(circle at calc(100% - 5px) 5px,#f1f5f9 0 1.6px,#39414b 1.7px 2.6px,#0000 2.7px),radial-gradient(circle at 5px calc(100% - 5px),#f1f5f9 0 1.6px,#39414b 1.7px 2.6px,#0000 2.7px),radial-gradient(circle at calc(100% - 5px) calc(100% - 5px),#f1f5f9 0 1.6px,#39414b 1.7px 2.6px,#0000 2.7px)}
.dnjdie.mat-lourd::before,.dnjmat.mat-lourd::before{border:3.5px solid #2a2420;box-shadow:inset 0 0 0 2px #d9a441,inset 0 0 0 3px #5a3d0c,0 2px 0 #000}
.dnjdie.mat-lourd s{background:#d9a441;color:#2a1a00}
.dnjdie u.dnjmatt{position:absolute;left:-4px;top:-8px;z-index:2;padding:1px 5px;border-radius:7px;font-size:9px;line-height:1.25;font-weight:900;letter-spacing:.04em;text-decoration:none;text-transform:uppercase;white-space:nowrap;background:#0d0f13;border:1px solid var(--mc);color:var(--mc);box-shadow:0 2px 4px #000a}
.dnjdie.burnt u.dnjmatt,.dnjdie.cursed u.dnjmatt{display:none}
.dnjdie.cracked{opacity:.75}.dnjdie.cracked .dnjdiein{filter:grayscale(1) brightness(.6)}
.dnjdie.cracked::after{content:"";position:absolute;inset:0;border-radius:15px;z-index:1;pointer-events:none;background:linear-gradient(118deg,#0000 46%,#e5f6ff 47.5%,#0000 49.5%),linear-gradient(64deg,#0000 47%,#e5f6ffb0 48.5%,#0000 50.5%) 30% 0/70% 100% no-repeat,linear-gradient(160deg,#0000 48%,#e5f6ff99 49.5%,#0000 51%) 0 30%/100% 55% no-repeat}
.dnjdie i.dnjcnt{position:absolute;right:3px;bottom:3px;z-index:2;padding:1px 4px;border-radius:6px;font-style:normal;font-weight:900;font-size:10px;line-height:1.15;background:#0d0f13e6;border:1px solid #8fd05a;color:#b6f07a;white-space:nowrap}
.dnjdie.lock i.dnjcnt,.dnjdie.frozen i.dnjcnt{bottom:auto;right:auto;top:4px;left:50%;transform:translateX(-50%)}
.dnjdie b.dnjecho{position:absolute;left:3px;bottom:3px;z-index:2;width:18px;height:18px;border-radius:6px;display:grid;place-items:center;background:#0d0f13e6;border:1px solid var(--fc);color:var(--fc)}
.dnjdie.lock b.dnjecho,.dnjdie.frozen b.dnjecho{bottom:auto;top:3px}
.dnjdlist span.dnjmat{position:static}.dnjdlist em{font-style:normal;font-size:10.5px;font-weight:800;margin-left:2px;white-space:nowrap}
.dnjdlist i.m-verre{box-shadow:0 0 0 1.5px #bfe9ff,inset 0 0 6px #9bdcff88}.dnjdlist i.m-acier{box-shadow:0 0 0 2px #96a2af}.dnjdlist i.m-lourd{box-shadow:0 0 0 2px #2a2420,inset 0 0 0 1.5px #d9a441}
.dnjwares.duo.trio{grid-template-columns:repeat(3,1fr);gap:7px}
.dnjwares.trio .dnjdcard{padding:6px 4px 8px}.dnjwares.trio .dnjdcard b{font-size:11.5px}
.dnjmatpick{position:relative;width:56px;height:56px;border-radius:15px;flex:none;display:grid;place-items:center;background:linear-gradient(160deg,#23272f,#14171c);color:var(--mc)}
.dnjtpick{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:4px}
.dnj .dnjtpick button{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 2px 7px;border-radius:13px;border:1px solid #3a3f4a;background:linear-gradient(160deg,#23272f,#14171c);color:#eef0f3;font-family:inherit;min-height:74px}
.dnjtpick button b{font-size:13px}.dnjtpick button small{font-size:9.5px;line-height:1.15;font-weight:800;color:var(--mc,#8d95a3)}
.dnjtpick button .dnjtf{display:flex;flex-wrap:wrap;justify-content:center;gap:1px;width:100%}.dnjtpick button .dnjtf i{width:14px;height:14px;border-radius:3px;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;font-style:normal}
.dnjtpick button .dnjtf .dnjface{transform:none}.dnjtpick button .dnjtf svg{width:10px;height:10px}
.dnjtpick button[disabled]{opacity:.45}
@media (max-height:680px){.dnjdie u.dnjmatt{font-size:8px;top:-7px;padding:0 4px}}
/* v12.2 : 5 dés ennemis sur une ligne et leur résumé chiffré, ceinture à 3 potions, vitesse ×1 / ×2 */
.dnjintent{gap:5px 6px}
.dnjedie{width:44px;height:44px}
.dnjedie.a1{color:#e0a3a3}.dnjedie.a3{border-color:#c2412d;background:radial-gradient(circle at 32% 24%,#4a2a26 0,#231414 55%,#0e0909 100%)}
.dnjedie.g2{border-color:#7f9bb5;background:radial-gradient(circle at 32% 24%,#2c3a47 0,#161d25 55%,#0a0d11 100%)}
.dnjedie i.dnjpips{position:absolute;left:3px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:2px;font-style:normal}.dnjedie i.dnjpips:before,.dnjedie i.dnjpips:after{content:"";width:4px;height:4px;border-radius:50%;background:currentColor;opacity:.9;display:block}
.dnjedie.a1 i.dnjpips:after,.dnjedie.g1 i.dnjpips:after{display:none}
.dnjedie.hot{box-shadow:inset 0 1px 0 #ffffff1f,inset 0 -3px 0 #0009,0 0 0 1.5px #ffc857,0 4px 0 #050405,0 0 12px -1px #ffc857aa}
.dnjedie.broken.hot{box-shadow:inset 0 1px 0 #ffffff1f,inset 0 -3px 0 #0009,0 0 0 1px #050405,0 4px 0 #050405}
.dnjesum{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:3px 9px;font-size:12.5px;line-height:1.15;font-weight:900;color:#f1ece4;margin-top:1px}
.dnjesum b{color:#ffc857;white-space:nowrap}.dnjesum span{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}.dnjesum .atk{color:#ff8f8f}.dnjesum .grd{color:#a9bdd1}
.dnjesum i{font-style:normal;font-size:10.5px;font-weight:800;color:#ffc857;white-space:nowrap}.dnjesum i.ice{color:#9bdcff}
.dnjspd{flex:none;min-width:34px;height:28px;padding:0 7px;border-radius:9px;border:1px solid #3a3f4a;background:#14171c;color:#aeb6c2;font-weight:900;font-size:12.5px;font-family:inherit;line-height:1}
.dnjspd.on{border-color:#e0b458;color:#ffe7b0;background:linear-gradient(#3a2f18,#1c170c)}
.dnjpswap{display:grid;gap:7px;margin:2px 0 4px;padding:10px;border-radius:13px;border:1px solid #5a4d33;background:linear-gradient(#26231d,#14120e)}
.dnjpswap>small{color:#d7cdb8;font-size:12px;line-height:1.3}.dnjpswap>div{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.dnj .dnjpswap button.dnjpsw{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 3px;border-radius:11px;border:1px solid #3a3f4a;background:#171a20;color:#eef0f3;font-family:inherit;font-size:11px;line-height:1.15;font-weight:800;min-height:72px}
.dnjpswap button.dnjpsw .dnjpot{width:34px;height:34px}
@media (max-height:680px){.dnjintent{flex-wrap:nowrap;gap:4px;justify-content:center}.dnjedie{width:36px;height:36px;border-radius:9px}.dnjedie i.dnjpips{left:2px}.dnjedie i.dnjpips:before,.dnjedie i.dnjpips:after{width:3px;height:3px}
  .dnjedie{flex:none}.dnjesum{flex:1 1 0;min-width:0;max-width:128px;flex-direction:row;flex-wrap:wrap;align-items:center;align-content:center;justify-content:flex-start;gap:1px 5px;font-size:11.5px;margin:0 0 0 2px}.dnjintent .dnjesum span{padding:0;border:0;background:none;box-shadow:none;font-size:11.5px;gap:2px}.dnjesum i{font-size:9px;white-space:normal;line-height:1.05}}
/* v12.3 : Boutique après chaque victoire, correctifs de la v12.2 */
.dnjedie i.dnjpips em{width:4px;height:4px;border-radius:50%;background:currentColor;opacity:.9;display:block;padding:0;border:0;font-style:normal}
.dnjedie.a1 i.dnjpips em,.dnjedie.g1 i.dnjpips em,.dnjedie.a2 i.dnjpips em,.dnjedie.g2 i.dnjpips em{display:none}
.dnjtitle.dnjfixed{flex:none;padding:2px 14px 8px;max-width:560px;width:100%;margin:0 auto}
.dnj .dnjnode.here{filter:none;background:radial-gradient(circle at 35% 28%,color-mix(in srgb,var(--nc) 62%,#fff),color-mix(in srgb,var(--nc) 60%,#15100b) 78%);color:#140d06;border-color:#fff3c9;box-shadow:0 0 0 3px #0e0a07,0 0 0 5px #f6dc9a,0 0 22px -1px var(--nc),inset 0 -5px 9px #0006}
.dnjnode.here:before{content:"";position:absolute;left:50%;top:-13px;width:0;height:0;transform:translateX(-50%);border:6px solid #0000;border-top:8px solid #f6dc9a;filter:drop-shadow(0 1px 2px #000)}
.dnj .dnjrune.art small,.dnj .dnjrune small{white-space:normal;text-overflow:clip;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.04;hyphens:manual;overflow-wrap:normal;word-break:normal;max-height:none;text-wrap:balance}
.dnj .dnjware.big .dnjrune small,.dnj .dnjslots.n6 .dnjrune small.keep{display:none}
.dnjrune.art small{padding:10px 1px 3px;font-size:9px}
.dnjrune small.long{font-size:8.3px;letter-spacing:-.01em}
.dnj .dnjrune:not(.art) small{flex:none;font-size:8.6px;padding:0 1px}.dnj .dnjrune:not(.art) small.long{font-size:8px}
.dnjstallnote{text-align:center;color:#c9bfa9;font-size:12px;line-height:1.3;margin:-2px 0 2px}
/* v12.4 : Boutique centrée. Les rangées s'adaptent au nombre d'articles (2 Runes, 1 ou 2 articles de dés) au lieu de laisser un trou à droite. */
.dnjwares.three.n1,.dnjwares.three.n2{grid-template-columns:repeat(var(--n,2),minmax(0,124px));justify-content:center;gap:10px 26px}.dnjwares.three.n1{--n:1}
.dnjwares.duo:not(.trio){grid-template-columns:repeat(2,minmax(0,172px));justify-content:center}.dnjwares.duo.solo{grid-template-columns:minmax(0,290px)}
.dnj .dnjwares.solo .dnjdcard{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto auto;column-gap:10px;row-gap:3px;align-items:center;text-align:left;padding:8px 10px}
.dnjwares.solo .dnjdcard .dnjdart{grid-row:1/4;width:56px;height:56px}.dnjwares.solo .dnjdcard small{flex:none}.dnjwares.solo .dnjdcard .dnjtag{margin:2px 0 0;justify-self:start}
@media (max-height:700px){.dnjwares.solo .dnjdcard .dnjdart{width:44px;height:44px}.dnj .dnjwares.solo .dnjdcard{padding:6px 10px}}
@media (max-height:680px){.dnjwares.three.n1 .dnjware.big .dnjrune,.dnjwares.three.n2 .dnjware.big .dnjrune{max-width:92px}.dnjwares.three.n1,.dnjwares.three.n2{grid-template-columns:repeat(var(--n,2),minmax(0,104px))}
  .dnj .dnjstall{gap:7px;padding-top:4px}.dnj .dnjreroll{padding:7px 16px}.dnjware.big>b{min-height:0}.dnj .dnjware.big .dnjtag{font-size:13.5px;padding:3px 10px 3px 8px}
  .dnjwares.solo .dnjdcard .dnjdart{width:36px;height:36px}.dnj .dnjwares.solo .dnjdcard{padding:5px 10px}.dnjshelf.low>.dnjwares:not(.duo):not(.many) .dnjware>.dnjpot,.dnjshelf.low>.dnjwares:not(.duo):not(.many) .dnjware>.dnjrel,.dnjshelf.low>.dnjwares:not(.duo):not(.many) .dnjware>.dnjscroll{width:46px;height:46px}}
.dnjshelf.low>.dnjwares:not(.duo):not(.many){justify-content:center;gap:10px 18px}
/* v12.4 : Édition Négative, cadre violet sombre irisé au lieu de l'image inversée toute blanche */
.dnj .dnjrune.ed-neg{--ec:#c084fc;border:2px solid #0000;background:linear-gradient(160deg,#2b1645,#110a1b 78%) padding-box,linear-gradient(125deg,#4c1d95,#a855f7,#38bdf8,#7e22ce,#f0abfc,#4c1d95) border-box;background-size:100% 100%,300% 300%;animation:dnjNeg 6s linear infinite;box-shadow:0 0 14px -3px #a855f7cc,inset 0 0 18px -6px #7c3aed}
.dnjfloat.over{color:#ffd9a8;opacity:.9}
/* v12.5 : « Aucune Relique » sur 2 lignes, jamais coupé à côté de l'Or de run */
/* v12.5 : le bandeau « Total · Overkill » se pose en bas du portrait, sur une pastille, sans recouvrir les dés ni le résumé de l'ennemi */
.dnjenemy .dnjfloat.okill{top:auto;bottom:6px;width:auto;max-width:92%;padding:4px 12px;border-radius:99px;background:#140d08e6;border:1px solid #e8b54a88;color:#ffd9a8;font-size:15px;white-space:nowrap;animation:dnjOkill 1.1s ease-out forwards;z-index:8}
@keyframes dnjOkill{0%{opacity:0;transform:translate(-50%,8px) scale(.9)}15%{opacity:1;transform:translate(-50%,0) scale(1.06)}75%{opacity:1;transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,-6px)}}
/* v12.5 : 7 emplacements au plus (5 de base, Runes Négatives et Sceau du Vide) */
/* v12.8 : jusqu'à 10 emplacements (une Rune Négative = une place de plus) */
.dnjslots.n8 .dnjrune{width:37px;height:37px;border-radius:9px}.dnjslots.n9 .dnjrune{width:33px;height:33px;border-radius:8px}.dnjslots.n10 .dnjrune{width:30px;height:30px;border-radius:7px}
.dnjslots.n8 .dnjsep,.dnjslots.n9 .dnjsep,.dnjslots.n10 .dnjsep{width:1.5px}.dnj .dnjslots.n8 .dnjrune small,.dnj .dnjslots.n9 .dnjrune small,.dnj .dnjslots.n10 .dnjrune small{display:none}
.dnjslots.n7 .dnjrune{width:42px;height:42px;border-radius:10px}.dnjslots.n7 .dnjsep{width:2px}.dnjslots.n7 .dnjrune small{font-size:7.4px}.dnj .dnjslots.n7 .dnjrune small.keep{display:none}
/* v12.5 : multiplicateur de la combinaison ennemie dans le bandeau ; les dés cerclés d'or montrent leur valeur de base */
.dnjesum .dnjemul{color:#ffc857;font-weight:900;margin-left:2px}
.dnj .dnjbelt small.dnjnorel{flex:none;white-space:normal;line-height:1.05;font-size:11px;text-align:left;overflow:visible;text-overflow:clip;max-width:none}
/* v12.5.2 : en Boutique, l'Or de run (jusqu'à 4 chiffres et plus) ne rogne plus « Aucune Relique » : le libellé passe sous le montant et la ceinture se resserre */
.dnjpurse{gap:6px}.dnjpurse>b{flex:none;display:grid;grid-template-columns:auto auto;align-items:center;justify-items:end;column-gap:5px;row-gap:0;line-height:1}.dnjpurse>b small{grid-column:1 / -1;margin:1px 0 0;font-size:9px;letter-spacing:.05em;line-height:1}
.dnjpurse .dnjbelt{gap:5px;padding-right:0}.dnjpurse .dnjbelt .dnjbsep{margin:0 1px}.dnj .dnjpurse .dnjbelt small.dnjnorel{font-size:10.5px;padding-right:2px}
@media (max-width:370px){.dnjpurse>b{font-size:19px}.dnjpurse>b .dnji{width:17px;height:17px}.dnjpurse .dnjbelt{gap:4px;padding-left:10px}.dnj .dnjpurse .dnjbelt small.dnjnorel{font-size:10px}}
/* v12.4 : dés ennemis texturés comme ceux du joueur (pierre gravée, relief, liseré), dans une teinte cramoisie sombre pour les reconnaître d'un coup d'œil */
.dnj .dnjedie{border:1.5px solid #6e2722;border-radius:12px;color:var(--ec);background:linear-gradient(155deg,#ffffff22 0%,#fff0 30%,#0000 62%,#00000070 100%),repeating-linear-gradient(118deg,#ffffff07 0 2px,#0000 2px 6px),repeating-linear-gradient(28deg,#00000022 0 1px,#0000 1px 7px),radial-gradient(circle at 30% 22%,#5e2420 0,#2c1012 52%,#130708 100%);box-shadow:inset 0 2px 1px #ffffff30,inset 0 -5px 7px #000c,inset 2px 0 2px #ffffff14,inset -2px 0 3px #0009,0 0 0 1px #070203,0 4px 0 #1c0809,0 7px 10px -3px #000d}
.dnj .dnjedie.atk.a3{border-color:#d2482f;background:linear-gradient(155deg,#ffffff26 0%,#fff0 30%,#0000 62%,#00000070 100%),repeating-linear-gradient(118deg,#ffffff08 0 2px,#0000 2px 6px),radial-gradient(circle at 30% 22%,#7a2a22 0,#3a1210 52%,#170606 100%)}
.dnj .dnjedie.guard{border-color:#6d4b55;background:linear-gradient(155deg,#ffffff22 0%,#fff0 30%,#0000 62%,#00000070 100%),repeating-linear-gradient(118deg,#ffffff07 0 2px,#0000 2px 6px),radial-gradient(circle at 30% 22%,#45262d 0,#22131a 52%,#0e070a 100%)}
.dnj .dnjedie.guard.g2{border-color:#a07f8c}
.dnj .dnjedie b{color:#fbeee6;text-shadow:0 1px 2px #000,0 0 6px #000c}
.dnj .dnjedie .dnji{filter:drop-shadow(0 1px 1px #000) drop-shadow(0 0 3px #000a)}
.dnj .dnjedie.hot{box-shadow:inset 0 2px 1px #ffffff30,inset 0 -5px 7px #000c,0 0 0 1.5px #ffc857,0 0 0 3px #5a1a0c,0 4px 0 #1c0809,0 0 14px -1px #ffb347bb}
.dnj .dnjedie.broken.hot{box-shadow:inset 0 2px 1px #ffffff30,inset 0 -5px 7px #000c,0 0 0 1px #070203,0 4px 0 #1c0809}
.dnj .dnjedie.gel{border-color:#7dd3fc;box-shadow:inset 0 0 12px #7dd3fc55,0 0 0 1px #050405,0 4px 0 #1c0809,0 0 12px -2px #7dd3fc}
.dnj .dnjedie.brulure{border-color:#fb923c;box-shadow:inset 0 0 12px #fb923c55,0 0 0 1px #050405,0 4px 0 #1c0809,0 0 12px -2px #fb923c}
.dnj .dnjedie.malediction{border-color:#a78bfa;box-shadow:inset 0 0 12px #8b5cf655,0 0 0 1px #050405,0 4px 0 #1c0809,0 0 12px -2px #8b5cf6}
.dnj .dnjedie.on{outline:2px solid #e8c56a;outline-offset:2px}
@keyframes dnjNeg{0%{background-position:0 0,0% 50%}100%{background-position:0 0,300% 50%}}
.dnj .dnjrune.ed-neg img{filter:saturate(1.08) drop-shadow(0 0 5px #a855f799)}
.dnj .dnjrune.ed-neg u{background:linear-gradient(90deg,#3b0f6e,#7e22ce);color:#f6eaff;box-shadow:0 0 8px -1px #c084fc,inset 0 -1px 0 #0006;text-shadow:0 1px 1px #000a}
@media (max-height:680px){.dnjedie i.dnjpips em{width:3px;height:3px}.dnjtitle.dnjfixed{padding:0 14px 4px}.dnjtitle.dnjfixed h2{font-size:18px}.dnjtitle.dnjfixed h2:after{margin:4px auto 3px}.dnjtitle.dnjfixed p{font-size:12.5px}.dnjrune.art small{font-size:8px;padding:8px 1px 2px}.dnjrune small.long{font-size:7.4px}.dnj .dnjrune:not(.art) small{font-size:7.6px}.dnj .dnjrune:not(.art) small.long{font-size:7.2px}.dnjrune:not(.art)>.dnji{width:18px;height:18px}}
/* v12.6 : Événements habillés comme le Feu de camp. Illustration plein écran (event_<id>.webp) quand elle est livrée, sinon le décor du Biome flouté ;
   le titre, le texte, les choix et « Passer mon chemin » sont regroupés en bas de l'écran. */
.dnj.evt .dnjtop{position:relative;z-index:1}
.dnj.evt.evart:before{inset:0;background:var(--evbg) center/cover no-repeat;filter:none}
.dnj.evt.evart:after{background:linear-gradient(#0c0d12e6 0,#0c0d1255 14%,#0c0d1200 34%,#0c0d1200 46%,#0c0d12b8 64%,#0c0d12f2 82%,#0c0d12 100%)}
.dnj.evt:not(.evart):after{background:linear-gradient(#0c0d12e6 0,#0c0d1266 20%,#0c0d1222 42%,#0c0d12b0 66%,#0c0d12f0 100%)}
.dnjevbox{position:relative;z-index:1;margin-top:auto;min-height:0;max-height:78%;padding:0 14px 16px;max-width:560px;width:100%;align-self:center;display:flex;flex-direction:column;gap:10px}
.dnjevbox .dnjcamphead p{font-size:13.5px;line-height:1.35;max-width:34em;margin:4px auto 0;padding:0 6px}
.dnjevlist{display:flex;flex-direction:column;gap:9px;min-height:0;overflow-y:auto;scrollbar-width:none;padding:2px 0}.dnjevlist::-webkit-scrollbar{display:none}
.dnjevlist>*{flex:none;margin:0}
.dnj.evt .dnjevbox .dnjoffer{background:linear-gradient(#1c1f27f2,#12141af2);box-shadow:0 6px 16px -8px #000}
.dnjevbox>.dnjbtn{flex:none;width:100%}
/* v12.6.1 : quand la boîte monte haut (5 Runes, ceinture pleine), un voile sombre la suit pour que le titre reste lisible sur l'illustration */
.dnj.evart .dnjevbox:before{content:"";position:absolute;z-index:-1;left:50%;width:100vw;transform:translateX(-50%);top:-56px;bottom:0;pointer-events:none;background:linear-gradient(#0c0d1200 0,#0c0d12c4 56px,#0c0d12e0 100%)}
/* v12.7.4 : dés du combat = vrais cubes 3D permanents, posés de trois quarts. Tout l'état du dé se lit sur le cube lui-même :
   icônes des faces (inchangées), matériau sur les 6 faces, liseré d'état (combinaison, verrou, gel, brûlure, malédiction) sur les arêtes.
   Le bouton ne dessine plus rien : ::before = halo d'état derrière le cube, ::after = ombre au sol.
   Attention : jamais d'opacity, de filter ni d'overflow sur .dnjcube, sinon le navigateur aplatit le cube. */
.dnjdice{--cell:calc((min(100vw,560px) - 58px) / 5);--cs:calc(var(--cell) * .72);--hz:calc(var(--cs) / 2);--ring:#ffffff3d;--halo:#0000;--pose:perspective(620px) rotateX(-19deg) rotateY(-23deg)}
.dnj .dnjdice .dnjdie{background:none!important;box-shadow:none!important;border-radius:8px;min-height:0;opacity:1}
.dnj .dnjdice .dnjdie::before{content:"";position:absolute;inset:6%;z-index:0;border:0!important;border-radius:50%!important;pointer-events:none;box-shadow:none!important;background:radial-gradient(closest-side,var(--halo) 0,#0000 100%)!important;transform:scale(1.25)}
.dnj .dnjdice .dnjdie::after{content:"";position:absolute;left:4%;right:-6%;bottom:-7%;height:30%;z-index:0;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,#000000e0 0,#00000099 38%,#0000 100%)!important;transition:transform .14s,opacity .14s}
.dnjcube{position:absolute;left:50%;top:50%;width:var(--cs);height:var(--cs);margin:calc(var(--cs) / -2 + 1px) 0 0 calc(var(--cs) / -2 - 2px);z-index:1;pointer-events:none;transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transform:var(--pose);will-change:transform}
/* v12.7.5 : cube plein. Coins nets (les 3 faces visibles se rejoignent sans jour), et l'illustration est agrandie pour que son cadre de pierre
   sorte de la face : on ne voit plus un cadre autour d'une face creuse, mais un bloc de pierre gravé d'une icône. */
.dnjcube>*{position:absolute;inset:0;border-radius:1px;overflow:hidden;display:flex;align-items:center;justify-content:center;font-style:normal;backface-visibility:hidden;-webkit-backface-visibility:hidden;
  background:linear-gradient(155deg,color-mix(in srgb,var(--fc) 18%,#23272f),#14171c 78%);box-shadow:none}
.dnjcube>* .dnjface.img,.dnjcube>* .dnjface.img img{border-radius:0}.dnjcube>* .dnjface.img img{transform:scale(1.24)}
.dnjcube .c0{transform:translateZ(var(--hz))}.dnjcube .c1{transform:rotateY(180deg) translateZ(var(--hz))}.dnjcube .c2{transform:rotateY(90deg) translateZ(var(--hz))}
.dnjcube .c3{transform:rotateY(-90deg) translateZ(var(--hz))}.dnjcube .c4{transform:rotateX(90deg) translateZ(var(--hz))}.dnjcube .c5{transform:rotateX(-90deg) translateZ(var(--hz))}
/* ::before = matériau (cadre sur chaque face), ::after = arêtes, lumière et liseré d'état. Les deux passent au-dessus de l'illustration. */
.dnjcube>*::before,.dnjcube>*::after{content:"";position:absolute;inset:0;border-radius:1px;pointer-events:none;z-index:1}
/* arêtes franches : un filet clair d'un pixel sur le bord de chaque face (deux faces voisines dessinent ensemble l'arête), sans assombrir l'intérieur */
.dnjcube>*::after{z-index:2;box-shadow:inset 0 0 0 1px var(--ring);background:none}
/* chaque face déborde d'un tiers de pixel : les arêtes se recouvrent, aucun jour entre deux faces */
.dnjcube>*,.dnjcube .dnjdiein{inset:-.3px}
/* lumière venue du haut à droite : devant à peine éclairé, dessus clair, flanc dans l'ombre. Chaque face est unie : c'est ce qui donne le volume. */
.dnjcube .c0::after{background:linear-gradient(200deg,#ffffff1f 0,#fff0 38%,#0000 70%,#00000038 100%)}
.dnjcube .c4::after{background:linear-gradient(0deg,#ffffff40 0,#ffffff24 100%)}
.dnjcube .c2::after,.dnjcube .c3::after{background:linear-gradient(90deg,#0000006b 0,#0000009e 100%)}.dnjcube .c1::after,.dnjcube .c5::after{background:#00000099}
.dnjcube .dnjdiein{position:absolute;inset:0;border-radius:1px;animation:none}
/* états : même liseré sur toutes les arêtes, halo derrière */
.dnjdie.hot{--ring:#ffd24a;--halo:#ffc83d47}.dnjdie.lock{--ring:#ffd24a;--halo:#ffc83d80}.dnjdie.frozen{--ring:#7dd3fc;--halo:#7dd3fc66}.dnjdie.burnt{--ring:#fb923c;--halo:#f9731680}.dnjdie.cursed{--ring:#a78bfa;--halo:#8b5cf673}
.dnjdie.hot .dnjcube>*::after,.dnjdie.lock .dnjcube>*::after,.dnjdie.frozen .dnjcube>*::after,.dnjdie.burnt .dnjcube>*::after,.dnjdie.cursed .dnjcube>*::after{box-shadow:inset 0 0 0 2px var(--ring)}
.dnj .dnjdice .dnjdie.lock::after{transform:translateY(7px) scale(.8);opacity:.6}
.dnjdie.frozen .dnjcube>*>*{filter:saturate(.6)}.dnj .dnjdice .dnjdie.frozen .dnjdiein{filter:none}.dnj .dnjdice .dnjdie.frozen .dnjdiein::after{background:linear-gradient(160deg,#bfe9ff38,#7dd3fc12 55%,#0b2a4433)}.dnjdie.cracked .dnjcube>*>*{filter:grayscale(1) brightness(.8)}.dnj .dnjdice .dnjdie.cracked .dnjdiein{filter:none}
.dnj .dnjdice .dnjdie.burnt{animation:none}.dnj .dnjdice .dnjdie.burnt::before{animation:dnjHalo 1.1s ease-in-out infinite}@keyframes dnjHalo{0%,100%{opacity:.55}50%{opacity:1}}
.dnjdie.cracked .dnjdiein::before{background:linear-gradient(118deg,#0000 46%,#e5f6ff 47.5%,#0000 49.5%),linear-gradient(64deg,#0000 47%,#e5f6ffb0 48.5%,#0000 50.5%) 30% 0/70% 100% no-repeat}
/* v12.9 : le Matériau est porté par la face concernée (classe fm-…), plus par le dé entier */
.dnjcube>.fm-verre::before{border:2px solid #d6f2ffe6;background:linear-gradient(135deg,#dff4ff70 0,#bfe9ff24 30%,#9bdcff14 60%,#9bdcff4d 100%)}
.dnjcube>.fm-acier::before{border:2px solid #aab4c0;background:linear-gradient(180deg,#c9d2dc2e,#5b667226),repeating-linear-gradient(90deg,#ffffff0a 0 1px,#0000 1px 3px),radial-gradient(circle at 5px 5px,#f1f5f9 0 1.3px,#0000 1.5px),radial-gradient(circle at calc(100% - 5px) 5px,#f1f5f9 0 1.3px,#0000 1.5px),radial-gradient(circle at 5px calc(100% - 5px),#f1f5f9 0 1.3px,#0000 1.5px),radial-gradient(circle at calc(100% - 5px) calc(100% - 5px),#f1f5f9 0 1.3px,#0000 1.5px)}
.dnjcube>.fm-lourd::before{border:3px solid #d9a441;background:linear-gradient(180deg,#00000047,#00000073)}
.dnj .dnjdice .dnjdie s{top:-4px;right:-4px}.dnj .dnjdice .dnjdie s,.dnj .dnjdice .dnjdie u.dnjmatt,.dnj .dnjdice .dnjdie em.dnjsabo,.dnj .dnjdice .dnjdie i.dnjcnt,.dnj .dnjdice .dnjdie b.dnjecho{z-index:3}
/* le lancer : le bouton fait l'arc et le rebond, le cube tourne sur lui-même et revient pile à sa pose de repos */
.dnjdie.roll{animation:dnjRoll var(--rdur,.64s) linear both;z-index:3}
@keyframes dnjRoll{0%{transform:translate(0,0) rotate(0) scale(1);animation-timing-function:cubic-bezier(.2,.7,.4,1)}26%{transform:translate(var(--rx,2px),var(--rh,-9px)) rotate(var(--rz,6deg)) scale(1);animation-timing-function:cubic-bezier(.6,0,.9,.5)}
  58%{transform:translate(0,2px) rotate(0) scale(1.07,.9);animation-timing-function:cubic-bezier(.2,.7,.4,1)}72%{transform:translate(0,-4px) rotate(calc(var(--rz,6deg) * -.2)) scale(.99,1.02);animation-timing-function:cubic-bezier(.6,0,.9,.5)}
  85%{transform:translate(0,1px) rotate(0) scale(1.04,.96)}93%{transform:translate(0,-2px) scale(1)}100%{transform:translate(0,0) rotate(0) scale(1)}}
.dnjdie.roll .dnjcube{animation:dnjCube var(--rdur,.64s) linear both}.dnjdie.roll .dnjcube.rev{animation-name:dnjCubeRev}
.dnj .dnjdice .dnjdie.roll::after{animation:dnjShade var(--rdur,.64s) linear both;animation-delay:inherit}@keyframes dnjShade{0%{transform:scale(1);opacity:1}26%{transform:scale(.55);opacity:.45}58%,100%{transform:scale(1);opacity:1}}
@keyframes dnjCube{0%{transform:perspective(620px) scale3d(1,1,1) rotateX(-19deg) rotateY(-23deg)}14%{transform:perspective(620px) scale3d(.8,.8,.8) rotateX(-150deg) rotateY(60deg)}44%{transform:perspective(620px) scale3d(.8,.8,.8) rotateX(-590deg) rotateY(280deg)}58%,100%{transform:perspective(620px) scale3d(1,1,1) rotateX(-739deg) rotateY(337deg)}}
@keyframes dnjCubeRev{0%{transform:perspective(620px) scale3d(1,1,1) rotateX(-19deg) rotateY(-23deg)}14%{transform:perspective(620px) scale3d(.8,.8,.8) rotateX(130deg) rotateY(-110deg)}44%{transform:perspective(620px) scale3d(.8,.8,.8) rotateX(560deg) rotateY(-300deg)}58%,100%{transform:perspective(620px) scale3d(1,1,1) rotateX(701deg) rotateY(-383deg)}}
.dnjdie.toss{animation:dnjToss .26s cubic-bezier(.3,.7,.4,1) both}
@keyframes dnjToss{0%{transform:translateY(0) scale(1)}40%{transform:translateY(-6px) scale(1.03) rotate(-3deg)}75%{transform:translateY(1px) scale(1.05,.93)}100%{transform:translateY(0) scale(1)}}
@media (prefers-reduced-motion:reduce){.dnjdie.roll,.dnjdie.roll .dnjcube,.dnjdie.toss,.dnj .dnjdice .dnjdie.roll::after{animation:none}}
/* v12.13 : classes à débloquer, débouché d'Or du Mode Infini */
.dnj .dnjdecks.four .dnjdeck.locked{opacity:.55;flex-direction:row;justify-content:center;gap:3px}.dnj .dnjdeck.locked svg{flex:none;color:#9aa3b2}
@media (max-height:700px){.dnj .dnjdecks.four .dnjdeck{min-height:30px;padding:5px 2px}.dnj .dnjdecks.four{gap:4px}}
.dnjinfnote{text-align:center;color:#e9d5ff;font-size:11.5px;line-height:1.3;margin:-2px 0 0}
/* v12.11 : Malédictions de Boss et Affixes d'Élites */
.dnjrune s.dnjet{position:absolute;left:2px;top:2px;width:15px;height:15px;border-radius:50%;display:grid;place-items:center;background:#450a0a;border:1px solid #fca5a5;color:#fecaca;text-decoration:none;z-index:2}
.dnjthreats{display:flex;gap:6px;padding:0 12px 6px;overflow-x:auto;scrollbar-width:none}.dnjthreats::-webkit-scrollbar{display:none}
.dnjthreats button{flex:none;display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:99px;border:1px solid #c084fc66;background:#1d1230;color:#e9d5ff;font:inherit;font-size:11.5px;font-weight:800;white-space:nowrap}
.dnjthreats button svg{color:#c084fc;flex:none}.dnjthreats small{display:inline;margin-right:4px;font-size:9.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#a78bfa}
.dnj .dnjnode em.afx{position:absolute;left:50%;top:auto;bottom:-10px;transform:translateX(-50%);white-space:nowrap;font-style:normal;font-weight:800;color:#e9d5ff;background:#2a1440;border:1px solid #c084fc88;font-size:9px;line-height:1.2;padding:1px 5px;border-radius:99px;z-index:2}.dnjnode u.hexdot{position:absolute;right:-5px;top:-5px;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;background:#2a1440;border:1px solid #c084fc;color:#e9d5ff;text-decoration:none}
.dnj .dnjpass.hex{display:inline-flex;align-items:center;gap:3px;margin-left:5px;color:#e9d5ff;border-color:#c084fc88;background:#2a1440;max-width:72%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dnjpass.hex svg{flex:none;color:#c084fc}
/* v12.10 : Mode Infini */
.dnjinf{font-style:normal;margin-left:6px;padding:2px 7px;border-radius:99px;font-size:10.5px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;color:#f0abfc;background:#2a1440;border:1px solid #c084fc88;vertical-align:middle;white-space:nowrap}
.dnjtop.inf>b{font-size:clamp(12px,3.7vw,15px)}.dnj .dnjsum.three{grid-template-columns:repeat(3,1fr)}.dnjrec .dnjsum b{font-size:15px}.dnjendl{border-color:#c084fc66}.dnj .dnjendl .dnjsum.four{grid-template-columns:repeat(4,minmax(0,1fr))}.dnjfin.endl h2{color:#f0abfc}
/* v12.9.2 : illustrations de Boutique, bannière Total compacte, popups de cascade espacés, Boutique plus compacte */
.dnj .dnjrune.dnjarc.dnjpic{padding:0;overflow:hidden}.dnj .dnjrune.dnjarc.dnjpic img{width:100%;height:100%;object-fit:cover;display:block;border-radius:inherit}
.dnj .dnjrune.dnjarc.dnjpic u{top:0;bottom:auto;height:auto;padding:3px 0 8px;background:linear-gradient(#0b0c10e0 40%,#0000);color:#fff;text-shadow:0 1px 2px #000}
.dnj .dnjrune.dnjfsl{border-color:var(--rc);box-shadow:inset 0 0 0 1px #0008,0 0 10px -2px var(--rc)}.dnj .dnjrune.dnjfsl img{filter:none}
.dnj .dnjrune.dnjfsl.sl-or img{filter:hue-rotate(48deg) saturate(1.15) brightness(1.08)}.dnj .dnjrune.dnjfsl.sl-violet img{filter:hue-rotate(-78deg) saturate(1.1)}
.dnj .dnjrune.dnjfsl .dnjsl{right:4px;top:4px;bottom:auto;width:11px;height:11px}
.dnjarcwrap{display:flex;flex-direction:column;align-items:center;gap:1px}.dnjarchint{font-size:10.5px;color:#b9a8d6;line-height:1.2}
.dnj .dnjenemy .dnjfloat.okill{left:50%!important;top:auto!important;bottom:-17px;width:auto;max-width:86%;height:auto;white-space:nowrap;padding:4px 12px;border-radius:99px;font-size:13.5px;line-height:1.2;background:#140d08f2;border:1px solid #e8b54a88;transform:translateX(-50%)}
/* Critique : sous le portrait plutôt que sur son sommet ; les badges de Runes montent au-dessus de la barre au lieu de la couvrir */
.dnj .dnjenemy .dnjfloat.note.up{top:auto;bottom:38px;font-size:15px;padding:2px 10px}
/* v12.12 : les badges ne débordent plus sur la ligne des Reliques. Ils se posent sur le haut de la Rune ; d'une Rune à l'autre, un cran plus bas pour ne pas se chevaucher. */
.dnj .dnjbadge{top:4px;font-size:13px;padding:1px 6px;animation:dnjBadge2 .9s ease-out forwards}.dnj .dnjbadge.hi{top:24px}.dnj .dnjbadge.mul{font-size:14.5px}.dnj .dnjbadge.retrig{font-size:12.5px}
@keyframes dnjBadge2{0%{opacity:0;transform:translate(-50%,14px) scale(.5)}18%{opacity:1;transform:translate(-50%,0) scale(1.12)}34%{transform:translate(-50%,0) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,0) scale(1)}}
.dnjheat.critx small{color:#ffc857;font-size:10.5px;letter-spacing:.06em}
@media (max-height:700px){.dnj .dnjheat{top:26%}}
.dnjheat em{font-style:normal;font-size:10.5px;font-weight:900;color:#ffb86b;white-space:normal;text-align:right;max-width:78px;line-height:1.12;min-height:13px}
.dnj.shop .dnjfoot{padding:6px 14px 8px}.dnj.shop .dnjfoot .dnjbtn{padding:10px}.dnj.shop .dnjstall{gap:9px;padding-bottom:10px}
/* repère de défilement : le bas de l'étal s'estompe tant qu'il reste des articles en dessous */
.dnj.shop .dnjstall{-webkit-mask-image:linear-gradient(#000 calc(100% - 22px),#0000);mask-image:linear-gradient(#000 calc(100% - 22px),#0000)}.dnj.shop .dnjstall.end{-webkit-mask-image:none;mask-image:none}
html.dnj-on #toast{top:calc(var(--sat,0px) + 10px);max-width:86vw;padding:8px 14px;font-size:14px}
/* v12.9 : Sceau de face (pastille dans un coin), sélecteur de faces, emplacements d'Arcanes, rareté Légendaire */
.dnjsl{position:absolute;right:3px;bottom:3px;z-index:3;width:9px;height:9px;border-radius:50%;background:var(--sc);border:1.5px solid #0b0c10;box-shadow:0 0 0 1px #ffffff40,0 0 5px var(--sc);pointer-events:none}
.dnjdlist i{position:relative}.dnjdlist i .dnjsl{right:-2px;bottom:-2px;width:7px;height:7px;border-width:1px}
.dnjfpdice{display:grid;gap:7px}.dnj .dnjfpdice button{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;border:1px solid #4b4436;background:linear-gradient(160deg,#24211d,#15130f);color:#eef0f3;text-align:left}
.dnjfpdice button b{flex:none;width:64px;font-size:13.5px}.dnjfpdice button>span{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;flex:1}.dnj .dnjfpdice button.on{border-color:#ffd24a;box-shadow:0 0 0 1px #ffd24a66}
.dnjfpt{position:relative;display:flex;align-items:center;justify-content:center;aspect-ratio:1;border-radius:6px;overflow:hidden;background:#14171c;box-shadow:inset 0 0 0 1px #ffffff26;color:var(--fc)}
.dnjfpt .dnjface.img,.dnjfpt .dnjface.img img{width:100%;height:100%;border-radius:0}/* le cadre du Matériau passe par-dessus l'illustration (outline), sinon l'image le cache */
.dnjfpt.fm-verre{outline:2px solid #d6f2ff;outline-offset:-2px}.dnjfpt.fm-acier{outline:2px solid #aab4c0;outline-offset:-2px}.dnjfpt.fm-lourd{outline:2.5px solid #d9a441;outline-offset:-2.5px}.dnjfpt.fm-verre::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(135deg,#dff4ff59 0,#bfe9ff14 40%,#9bdcff40 100%)}
.dnjfaces{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.dnj .dnjfaces button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 4px 7px;border-radius:13px;border:1.5px solid #4b4436;background:linear-gradient(160deg,#24211d,#15130f);color:#eef0f3;min-width:0}
.dnjfaces button .dnjfpt{width:min(100%,74px)}.dnjfaces button b{font-size:12px;line-height:1.15;text-align:center}.dnjfaces button small{font-size:10px;color:#a89a84;line-height:1.1;text-align:center}
.dnj .dnjfaces button.on{border-color:#ffd24a;background:linear-gradient(160deg,#3a2c0c,#1d1a12);box-shadow:0 0 14px -4px #ffd24a}.dnj .dnjfaces button:disabled{opacity:.4}
.dnjarcbar{display:flex;align-items:center;justify-content:center;gap:6px;margin:3px 10px 0}.dnjarcbar>small{font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#b9a8d6}
.dnj .dnjarcbar button{position:relative;padding:0;border:0;background:none}.dnjarcbar .dnjrune{width:36px;height:36px;border-radius:9px}.dnjarcbar .dnjrune u{display:none}.dnjarcbar .dnjrune .dnji{transform:none}
.dnjarcslot{width:36px;height:36px;border-radius:9px;border:1.5px dashed #c084fc55;display:grid;place-items:center;color:#c084fc66}.dnjarcbar button.neg em{position:absolute;left:50%;bottom:-5px;transform:translateX(-50%);font-style:normal;font-size:7.5px;font-weight:900;padding:1px 4px;border-radius:5px;background:#c084fc;color:#1a0f2a}
.dnj .dnjrune.dnjfsl{color:var(--rc)}.dnjpass s{opacity:.55}.dnjlegnote{display:block;color:#e9d5a5;font-size:11.5px;margin:-2px 2px 6px}
/* Légendaire : liseré irisé qui tourne lentement, nom doré */
.dnjrune.rar-legendary{--rc:#fde68a;box-shadow:0 0 0 1.5px #fde68a,0 0 0 3px #f0abfc88,0 0 14px 2px #fde68a66}
.dnjrune.rar-legendary::after{content:"";position:absolute;inset:-2px;border-radius:inherit;pointer-events:none;background:conic-gradient(from var(--la,0deg),#fde68a,#f0abfc,#7dd3fc,#86efac,#fde68a);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;padding:2px;animation:dnjLegend 4s linear infinite}
@property --la{syntax:"<angle>";initial-value:0deg;inherits:false}@keyframes dnjLegend{to{--la:360deg}}
/* v12.8 : Arcanes et Chartes en Boutique, compteur du lancer, Emballement */
.dnj .dnjrune.dnjarc{background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--rc) 34%,#14101c),#0e0b14 78%);border-color:var(--rc);color:var(--rc);box-shadow:inset 0 0 0 1px #0008,inset 0 0 12px color-mix(in srgb,var(--rc) 30%,#0000)}
.dnj .dnjrune.dnjarc u{position:absolute;left:0;right:0;bottom:2px;text-align:center;text-decoration:none;font-size:8px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--rc)}
.dnj .dnjrune.dnjarc .dnji{transform:translateY(-4px)}
.dnjarcpick{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px}.dnj .dnjarcpick button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 2px;border-radius:10px;border:1px solid #c084fc88;background:#1a1424;color:#eef0f3}
.dnjarcpick button b{font-size:13px}.dnjarcpick button small{font-size:9.5px;color:#b9a8d6;line-height:1.1;text-align:center}
.dnjcharters{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 6px;margin:2px 10px 0}.dnjcharters span{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:800;color:#86efac;border:1px solid #4ade8066;border-radius:99px;padding:2px 8px;background:#0f1a1380}
.dnjheat{--hz:1;position:absolute;right:8px;top:42%;z-index:6;display:flex;flex-direction:column;align-items:flex-end;gap:1px;pointer-events:none;opacity:0;transform:scale(var(--hz));transform-origin:100% 50%;transition:opacity .15s,transform .2s cubic-bezier(.2,.9,.3,1.4);color:#fff;text-shadow:0 2px 6px #000,0 0 2px #000}
.dnjheat.on{opacity:1}.dnjheat.out{opacity:0;transition:opacity .5s .5s}
.dnjheat small{font-size:9px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#c9bfa9}.dnjheat b{font-size:22px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums}
.dnjheat i{display:block;width:64px;height:3px;border-radius:2px;background:currentColor;transform-origin:100% 50%;transform:scaleX(0);transition:transform .25s ease-out;opacity:.85}
.dnjheat.t1{color:#ffd24a}.dnjheat.t2{color:#fb923c}.dnjheat.t3{color:#ff5a4a}.dnjheat.t3 b{text-shadow:0 0 14px #ff5a4a,0 0 4px #fff,0 2px 6px #000}
.dnjheat.kick b{animation:dnjKick .22s ease-out}@keyframes dnjKick{0%{transform:scale(1.35)}100%{transform:scale(1)}}
.dnj .dnjfloat.note.chainx{color:#ffb86b;background:#1c1208e6;border:1px solid #fb923c88;font-size:13.5px}
@media (max-height:700px){.dnjheat b{font-size:19px}.dnjheat{top:38%}}
/* v12.7.7 : finitions. La face jouée (devant) ressort : contour net à la couleur du dé et léger éclat, pendant que le dessus et le flanc passent
   au second plan sous un voile uni. Le flanc droit n'est plus presque noir : son icône se lit. Aucun filtre : tout est fait de calques. */
.dnjdice{--ring:#ffffff26;--edge:color-mix(in srgb,var(--fc) 62%,#ffffff 38%)}
.dnj .dnjdice .dnjdie{--edge:color-mix(in srgb,var(--fc) 62%,#ffffff 38%)}
.dnjcube .c0::after{box-shadow:inset 0 0 0 1.5px var(--edge),inset 0 0 0 2.5px #0000004d,inset 0 0 14px color-mix(in srgb,var(--fc) 26%,#0000);background:linear-gradient(200deg,#ffffff24 0,#fff0 36%,#0000 72%,#00000030 100%)}
.dnjcube .c4::after{background:linear-gradient(0deg,#1a1d2452 0,#1a1d2470 100%),linear-gradient(0deg,#ffffff2e 0,#ffffff14 100%)}
.dnjcube .c2::after,.dnjcube .c3::after{background:linear-gradient(90deg,#0c0d1259 0,#0c0d1285 100%)}
/* verrouillé et combinaison : or plus doux et plus fin. Contour plein sur la face jouée, simple filet sur le dessus et le flanc, halo discret. */
.dnjdie.hot{--ring:#ffd24a8c;--halo:#ffc83d2b}.dnjdie.lock{--ring:#ffd24a99;--halo:#ffc83d47}
.dnjdie.hot .dnjcube>*::after,.dnjdie.lock .dnjcube>*::after{box-shadow:inset 0 0 0 1px var(--ring)}
.dnjdie.hot .dnjcube .c0::after{box-shadow:inset 0 0 0 1.5px #ffd24ae0,inset 0 0 0 2.5px #0000004d,inset 0 0 12px #ffc83d33}
.dnjdie.lock .dnjcube .c0::after{box-shadow:inset 0 0 0 2px #ffd24aeb,inset 0 0 0 3px #0000004d,inset 0 0 12px #ffc83d40}
.dnjdie.frozen .dnjcube .c0::after,.dnjdie.burnt .dnjcube .c0::after,.dnjdie.cursed .dnjcube .c0::after{box-shadow:inset 0 0 0 2px var(--ring),inset 0 0 0 3px #0000004d}
/* messages : la bulle d'alerte descend sous la barre du haut du Donjon, les chiffres et étiquettes de cascade sont un peu plus petits et montent moins haut */
.dnj .dnjfloat{font-size:24px;text-shadow:0 2px 5px #000,0 0 2px #000,0 0 1px #000}.dnj .dnjfloat.crit{font-size:32px}.dnj .dnjfloat.big{font-size:38px}.dnj .dnjfloat.bleed{font-size:19px}.dnj .dnjfloat.shield,.dnj .dnjfloat.heal{font-size:19px}
.dnj .dnjfloat.note{font-size:14.5px;padding:2px 9px;border-radius:99px;background:#0d0f13cc}.dnj .dnjfloat.note.wide{font-size:13.5px;padding:5px 10px;border-radius:10px}.dnj .dnjfloat.ap{font-size:26px}.dnj .dnjfloat.gold{font-size:15px;padding:0;background:none}
.dnj .dnjenemy .dnjfloat.okill{font-size:15px;padding:4px 12px;background:#140d08e6}
@keyframes dnjFloat{0%{opacity:0;margin-top:10px;scale:.7}15%{opacity:1;scale:1.1}30%{scale:1}100%{opacity:0;margin-top:-36px}}
.dnjtotal{margin-top:10px;font-size:32px}
@media (max-height:700px){.dnjtotal{font-size:26px}.dnj .dnjfloat{font-size:22px}.dnj .dnjfloat.crit{font-size:28px}.dnj .dnjfloat.big{font-size:32px}}
@media (max-height:680px){.dnjevbox{gap:7px;padding-bottom:10px;max-height:82%}.dnjevbox .dnjcamphead h2{font-size:20px}.dnjevbox .dnjcamphead p{font-size:12.5px;line-height:1.28}.dnjevlist{gap:7px}}
/* v12.15.3 : test réel sur mobile */
/* Ceinture : les anneaux des Reliques et des potions ne sont plus rognés par le défilement horizontal (haut et gauche) */
.dnj .dnjbelt{padding-top:5px;padding-bottom:7px;padding-left:16px;gap:9px;scroll-padding-left:16px}.dnj .dnjpurse .dnjbelt{padding-top:5px;padding-bottom:5px;gap:8px}
.dnj .dnjbelt>.dnjbtnc{overflow:visible}.dnj .dnjbelt .dnjrel{margin:0 1px}
/* Halo des dés dans la combinaison : bien visible, même sur une face Or ou Surcharge (déjà dorée) */
.dnj .dnjdice .dnjdie.hot{--halo:#ffc83dcc}
.dnj .dnjdice .dnjdie.hot::before{transform:scale(1.42);animation:dnjHot 1.6s ease-in-out infinite}
.dnj .dnjdice .dnjdie.hot.lock::before{animation:none}
.dnj .dnjdice .dnjdie.roll::before{animation:none;opacity:0}
@keyframes dnjHot{0%,100%{opacity:.75}50%{opacity:1}}
/* Carte Biome : hauteur fixe, quel que soit le Biome choisi */
.dnjbioinfo{min-height:calc(2 * 1.38em);line-height:1.38}.dnj .dnjcard.tight>.dnjrow>small{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dnj .dnjcard.tight>.dnjrow>b{flex:none}
@media (max-height:700px){.dnjbioinfo{min-height:1.38em}}
/* Combat : texte des PV et compteurs jamais coupés */
.dnj .dnjbar b{white-space:nowrap;overflow:hidden;text-overflow:clip;max-width:100%;font-variant-numeric:tabular-nums}
.dnj .dnjshield{flex:none;min-width:0;white-space:nowrap}.dnj .dnjme .dnjhp{min-width:0}.dnj .dnjchip{white-space:nowrap}.dnj .dnjchips{flex-wrap:wrap;row-gap:4px;justify-content:center}
.dnj .dnjenemy .dnjport{min-height:64px}.dnj .dnjdval{white-space:nowrap;max-width:calc(var(--cell) + 6px);overflow:hidden;text-overflow:clip}
/* Compteur vivant des Runes : ×1,6, +12, 2/5 */
.dnj .dnjrune s.dnjcnt2{font-variant-numeric:tabular-nums;white-space:nowrap;max-width:100%;overflow:hidden}.dnj .dnjrune s.dnjcnt2.long{font-size:8px;padding:3px 3px}
/* Aide des dés et des Runes : onglets, étiquettes, chiffres clés */
.dnjdtabs{display:flex;gap:4px;padding:3px;border-radius:12px;background:#0d0c0acc;border:1px solid #3d372b}
.dnjdtabs button{flex:1;padding:7px 4px;border-radius:9px;font-size:12.5px;font-weight:800;color:#b9ae98;background:none;border:0}
.dnjdtabs button.on{color:#1a1206;background:linear-gradient(180deg,var(--gold1,#f3cf7a),var(--gold2,#d9a441))}
.dnjdhelp{display:flex;flex-direction:column;gap:8px}
.dnjkv{display:grid;grid-template-columns:minmax(70px,24%) 1fr;gap:8px;align-items:start;padding:7px 9px;border-radius:10px;background:#ffffff08;border:1px solid #ffffff0f}
.dnjkv>b{font-size:12.5px;line-height:1.25}.dnjkv>span{font-size:12.5px;line-height:1.38;color:#d6dbe2;display:flex;flex-wrap:wrap;gap:4px 5px;align-items:center}
.dnjk{--kc:#e8b54a;display:inline-flex;align-items:center;font-style:normal;font-weight:900;font-size:11.5px;line-height:1;padding:3px 7px;border-radius:99px;color:#14110c;background:var(--kc);white-space:nowrap}
.dnjks{display:flex;flex-wrap:wrap;align-items:flex-start;gap:3px 6px;width:100%}.dnjks>.dnjk{flex:none;margin-top:1px}
.dnjsteps{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.dnjsteps>span{display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;padding:8px 4px;border-radius:11px;background:#ffffff0a;border:1px solid #e8b54a33}
.dnjsteps em{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:900;font-size:12px!important;color:#1a1206!important;background:var(--gold1,#f3cf7a)}
.dnjsteps b{font-size:12.5px;color:#fff}.dnjsteps small{font-size:11px!important;line-height:1.3!important;color:#b9ae98!important;display:flex;flex-direction:column;align-items:center;gap:3px}
.dnjorder{display:flex;align-items:center;justify-content:space-between;gap:2px;padding:6px 4px}
.dnjorder>span{display:flex;flex-direction:column;align-items:center;gap:2px;color:var(--fc)}.dnjorder>span small{font-size:10px!important;color:#c9cfd8!important}.dnjorder>i{color:#6b6458;display:grid}
.dnjwhy{font-size:12px!important;color:#9aa1ab!important}
.dnj .dnjpopin:has(.dnjdtabs){max-width:380px;min-height:min(80vh,640px)}.dnj .dnjpopin:has(.dnjdtabs) .dnjpopf{margin-top:auto}
/* Animation : face transformée, trempée ou scellée */
.dnjreveal{position:fixed;inset:0;z-index:50;display:grid;place-items:center;pointer-events:auto;background:#05060acc;animation:dnjRvIn .18s ease-out}
.dnjreveal>div{display:flex;flex-direction:column;align-items:center;gap:12px;animation:dnjRvShake .42s .52s}
.dnjrvdie{--fc:#e8b54a;position:relative;width:96px;height:96px;border-radius:16px;display:grid;place-items:center;background:linear-gradient(155deg,color-mix(in srgb,var(--fc) 24%,#23272f),#14171c 80%);box-shadow:0 0 0 2px var(--fc),0 0 0 4px #0008,0 18px 30px -10px #000;transform-style:preserve-3d;animation:dnjRvFlip .62s cubic-bezier(.2,.9,.3,1.2) both}
.dnjrvdie .dnjface,.dnjrvdie .dnjface img{width:84px!important;height:84px!important;border-radius:12px}
.dnjrvdie::after{content:"";position:absolute;inset:-4px;border-radius:18px;pointer-events:none;background:radial-gradient(closest-side,#fff,#fff0);opacity:0;animation:dnjRvFlash .5s .5s ease-out}
.dnjrvdie.mat-verre{box-shadow:0 0 0 2px #bfe9ff,0 0 22px 2px #bfe9ff88,0 18px 30px -10px #000}.dnjrvdie.mat-acier{box-shadow:0 0 0 3px #b8c4d0,0 0 18px 2px #b8c4d066,0 18px 30px -10px #000}.dnjrvdie.mat-lourd{box-shadow:0 0 0 3px #e0b458,0 0 22px 2px #e0b45888,0 18px 30px -10px #000}
.dnjrvdie .dnjsl{position:absolute;right:-6px;bottom:-6px;width:22px;height:22px;border-radius:50%;background:var(--sc);box-shadow:0 0 0 2px #0b0a08,0 0 14px var(--sc);animation:dnjRvSeal .5s .55s cubic-bezier(.2,1.6,.4,1) both}
.dnjreveal b{font-size:17px;font-weight:900;color:#fff;text-shadow:0 2px 6px #000;letter-spacing:.02em;animation:dnjRvTxt .4s .5s both}
.dnjreveal small{font-size:12.5px;color:#d6dbe2;text-shadow:0 1px 4px #000;animation:dnjRvTxt .4s .6s both}
.dnjreveal i.spark{position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:50%;background:var(--sc,#ffe27a);opacity:0;animation:dnjRvSpark .7s .5s ease-out forwards}
@keyframes dnjRvIn{from{opacity:0}}
@keyframes dnjRvFlip{0%{transform:rotateY(0) scale(.6);opacity:0}45%{transform:rotateY(200deg) scale(1.05);opacity:1}100%{transform:rotateY(360deg) scale(1)}}
@keyframes dnjRvFlash{0%{opacity:.95}100%{opacity:0;transform:scale(1.5)}}
@keyframes dnjRvShake{0%,100%{transform:none}25%{transform:translateX(-5px) rotate(-2deg)}50%{transform:translateX(5px) rotate(2deg)}75%{transform:translateX(-2px)}}
@keyframes dnjRvSeal{from{transform:scale(0) rotate(-90deg)}to{transform:none}}
@keyframes dnjRvTxt{from{opacity:0;transform:translateY(6px)}}
@keyframes dnjRvSpark{0%{opacity:1;transform:translate(-50%,-50%)}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.4)}}
/* Combat : un dé qui change (Alchimie Noire) flashe et tremble */
.dnj .dnjdice .dnjdie.morph .dnjcube{animation:dnjMorph .6s ease-out}.dnj .dnjdice .dnjdie.morph::before{--halo:#ffffffcc;animation:dnjRvFlash .6s ease-out}
@keyframes dnjMorph{0%{filter:brightness(2.6)}20%{transform:var(--pose) translateX(-4px) rotateZ(-4deg)}45%{transform:var(--pose) translateX(4px) rotateZ(4deg)}70%{transform:var(--pose) translateX(-2px)}100%{filter:none;transform:var(--pose)}}
.dnj .dnjpurse .dnjbelt{padding-right:5px}.dnj .dnjbelt.tight{gap:5px}.dnj .dnjbelt.tight .dnjpot,.dnj .dnjbelt.tight .dnjrel{width:30px;height:30px}
.dnj .dnjbelt.tighter .dnjpot.none{display:none}.dnj .dnjbelt.tightest{gap:3px}.dnj .dnjbelt.tightest .dnjpot,.dnj .dnjbelt.tightest .dnjrel{width:25px;height:25px}.dnj .dnjbelt.tightest .dnjbsep{margin:0}
.dnj .dnjpurse.tight{gap:3px}.dnj .dnjpurse.tight>b{font-size:16px;column-gap:3px}.dnj .dnjpurse.tight>b small{display:none}.dnj .dnjpurse.tight>b .dnji{width:15px;height:15px}
/* v12.15.5 : les noms longs sur une tuile illustrée (Dague Cérémonielle) se serrent un peu pour tenir sur 2 lignes */
.dnj .dnjrune.art small.long{letter-spacing:-.035em;padding-left:0;padding-right:0}
/* Grimoire : filtres */
.dnjgfilt{position:sticky;top:-1px;z-index:3;display:flex;flex-direction:column;gap:6px;padding:8px 0 8px;margin:-4px 0 2px;background:linear-gradient(180deg,#0d0e13 80%,#0d0e1300)}
.dnjgfilt>div{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none}.dnjgfilt>div::-webkit-scrollbar{display:none}
.dnjgfilt button{flex:none;padding:6px 11px;border-radius:99px;font-size:12px;font-weight:800;color:#b9ae98;background:#17151299;border:1.5px solid #3d372b;white-space:nowrap}
.dnjgfilt button.on{color:#1a1206;background:linear-gradient(180deg,var(--gold1,#f3cf7a),var(--gold2,#d9a441));border-color:#f3cf7a}
.dnjgfilt button[data-c]{border-color:color-mix(in srgb,var(--c) 55%,#3d372b)}.dnjgfilt button[data-c].on{background:var(--c);border-color:var(--c)}
.dnjgnone{text-align:center;color:#8d95a3;padding:24px 8px}
/* 12.85.0 : scène agrandie. Les barres de vie passent sous les unités (.dnjunder : la tienne à gauche, celle de l'ennemi à droite), les dés de l'ennemi sont repliés dans son résumé, les Runes vides tiennent en une ligne mince, la pioche et la défausse encadrent le bandeau de combinaison. */
.dnj .dnjenemy{max-width:560px;gap:4px}
.dnj .dnjduel{flex:1 1 auto;max-height:min(224px,57vw);min-height:84px;width:100%;gap:0;justify-content:center;margin-bottom:9px}
.dnj .dnjduel .dnjport{margin-left:-9%}.dnj .dnjahero{height:88%;margin-left:0}.dnj .dnjafam{height:42%;margin-left:-50px}.dnj .dnjallies.p-back .dnjafam{margin-left:0;margin-right:-50px}
.dnjunder{flex:none;width:100%;display:flex;flex-direction:row-reverse;align-items:flex-end;gap:12px}
.dnjufoe{flex:1.3 1 0;min-width:0;display:flex;flex-direction:column;gap:3px}.dnjume{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:3px}
.dnjufoe .dnjnamerow{flex-wrap:nowrap;min-width:0}.dnj .dnjufoe .dnjname{font-size:13.5px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;text-shadow:0 1px 3px #000}
.dnjufoe .dnjbar{width:100%}.dnjume .dnjbar{flex:1;min-width:0;width:auto}.dnjufoe .dnjraidhit{margin:0;padding:3px 8px;font-size:12px}
.dnj .dnjume .dnjshield{justify-content:flex-start;font-size:13px;line-height:1.2;gap:4px;text-shadow:0 1px 3px #000}.dnjume .dnjhp{display:flex;align-items:center;gap:5px;min-width:0}
.dnj .dnjfoechips{width:100%;min-height:0}.dnj .dnjme{padding-top:4px}
.dnj .dnjintent:has(.dnjesum.shut){min-height:0}.dnjesum{cursor:pointer}.dnj .dnjintent .dnjesumt{padding:0;border:0;background:none;text-decoration:none;color:#b9a9a9;display:inline-flex}
.dnj .dnjintent .dnjesum.shut{flex:none;margin:0;padding:5px 12px;gap:3px 10px;border-radius:99px;border:1.5px solid #ef444477;background:#1a0b0bd9;box-shadow:0 3px 8px -3px #000;font-size:14px}
.dnj .dnjintent .dnjesum.shut span{padding:0;border:0;background:none;box-shadow:none;font-size:14px}
.dnj .dnjrunes.bare{padding-bottom:2px}.dnj .dnjrunes.bare .dnjslots .dnjrune{height:18px;border-radius:6px;opacity:.7}.dnj .dnjrunes.bare .dnjrune svg{width:10px;height:10px}.dnj .dnjrunes.bare .dnjhelp{width:20px;height:20px;font-size:11px}
.dnjpiles{display:flex;align-items:stretch;gap:6px}.dnjpiles>.dnjcombo,.dnjpiles>.dnjaim{flex:1;min-width:0}
.dnj .dnjpile{flex:none;width:52px;display:grid;grid-template-columns:auto auto;align-items:center;justify-content:center;gap:1px 4px;padding:3px 2px;border-radius:10px;border:1.5px solid #7dd3fc77;background:linear-gradient(#17252f,#0d1419);color:#c5e9fb;font-size:15px;font-weight:900;line-height:1;box-shadow:inset 0 1px 0 #ffffff1a,0 3px 6px -4px #000}
.dnj .dnjpile b{font-size:16px;font-variant-numeric:tabular-nums}.dnj .dnjpile small{grid-column:1 / 3;font-size:8.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;opacity:.85;text-align:center}
.dnj .dnjpile.dnjdisc{border-color:#a8b0bd66;background:linear-gradient(#202329,#111215);color:#cfd4dc}
.dnjpile.pop{animation:dnjpilepop .45s ease}@keyframes dnjpilepop{35%{transform:scale(1.16);filter:brightness(1.6)}}
.dnj .dnjtype{top:-7px;left:50%;transform:translateX(-50%);width:auto;height:auto;padding:2px 6px;border-radius:99px;font-size:8.5px;font-weight:900;line-height:1.1;letter-spacing:.02em;text-decoration:none;white-space:nowrap;color:#14110c;background:var(--tc);box-shadow:0 0 0 1.5px #0b0c10}
.dnjdlist.grp{gap:5px}.dnjdlist .dnjdgrp{display:flex;align-items:baseline;gap:7px;margin-top:9px;padding-bottom:4px;border-bottom:1.5px solid color-mix(in srgb,var(--gc) 50%,#0000)}
.dnjdlist .dnjdgrp strong{color:var(--gc);font-size:14px}.dnjdlist .dnjdgrp u{text-decoration:none;font-weight:900;font-size:12px;padding:1px 7px;border-radius:99px;color:#14110c;background:var(--gc)}.dnjdlist .dnjdgrp small{font-size:10.5px;line-height:1.2;color:#9aa1ab}
.dnjdlist .dnjdkind{flex:none;width:56px;margin:0;overflow:hidden;text-overflow:ellipsis}.dnjdlist.grp span.w-disc i{opacity:.6}.dnjdnone{color:#7a818c;font-size:11.5px;padding:1px 0 1px 21px}
@media (max-height:680px){.dnj .dnjpile{width:46px}.dnj .dnjpile small{display:none}}
.dnj .dnjintent{position:relative;z-index:3}.dnj .dnjintent .dnjesum.shut{flex-wrap:nowrap;white-space:nowrap;max-width:none}
@media (max-height:680px){.dnj .dnjlore{display:none}}
/* 12.86.0 : le sac en cubes */
.dnjdlist.cubes{grid-template-columns:repeat(5,1fr);gap:7px 4px}.dnjdlist.cubes>.dnjdgrp,.dnjdlist.cubes>.dnjddet,.dnjdlist.cubes>.dnjdnone{grid-column:1 / -1}
.dnjdlist .dnjdcube{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px 5px;border-radius:12px;border:1.5px solid #ffffff14;background:#ffffff08;cursor:pointer}
.dnjdlist .dnjdcube.on{border-color:var(--tc);background:color-mix(in srgb,var(--tc) 14%,#0000)}
.dnjdlist .dnjdcube>b{position:absolute;top:3px;left:6px;width:auto;font-size:10.5px;color:#8d95a3}
.dnjdlist .dnjdcube>u{text-decoration:none;width:44px;height:44px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(150deg,#3a3630,#15130f);border:2px solid var(--tc);box-shadow:inset 0 2px 0 #ffffff26,inset 0 -5px 6px #000a,3px 4px 0 -1px color-mix(in srgb,var(--tc) 35%,#000),0 6px 8px -3px #000}
.dnjdlist .dnjdcube .dnjdkind{width:auto;max-width:100%;color:var(--tc);font-size:10px}.dnjdlist .dnjdcube.w-disc>u{opacity:.6}
.dnjdlist .dnjddet{display:flex;flex-direction:column;gap:4px;padding:8px 9px;border-radius:12px;border:1.5px solid var(--tc);background:#0d0c0acc}.dnjdlist .dnjddet strong{color:var(--tc);font-size:13px}.dnjdlist .dnjddet small{font-size:11px;color:#9aa1ab}
.dnjdlist .dnjddet>span>b,.dnjdlist .dnjddet>span>.dnjdkind{display:none}.dnjdlist .dnjddet>span{flex-wrap:wrap}
.dnjdlist .dnjddet[hidden]{display:none}
/* 12.87.0 : bilan du tour et part de vie qui va partir */
.dnjfore{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 8px;padding:6px 10px;border-radius:11px;border:1.5px solid #5a4d33;background:#12100cdd;font-size:13.5px;line-height:1.15}
.dnjfore small{font-size:10.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;color:#b9ae98}.dnjfore b{display:inline-flex;align-items:center;gap:4px;font-weight:900;white-space:nowrap}
.dnjfore .hit{color:#ffb4a8}.dnjfore .hurt{color:#ff7b7b}.dnjfore .safe{color:#86efac}.dnjfore .win{color:#ffd66b}.dnjfore .die{color:#fff;background:#dc2626;padding:2px 8px;border-radius:99px}
.dnjfore.dead{border-color:#ef4444;animation:dnjforedead 1s ease-in-out infinite}@keyframes dnjforedead{50%{box-shadow:0 0 0 3px #ef444455}}
.dnj .dnjbar{position:relative}.dnj .dnjbar .dnjghost{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(135deg,#fff 0 3px,#ffffff66 3px 6px);opacity:.75;animation:dnjghost 1s ease-in-out infinite;pointer-events:none;text-decoration:none}@keyframes dnjghost{50%{opacity:.25}}
.dnj.busy .dnjfore{opacity:.35}.dnj.busy .dnjghost{display:none}
@media (max-height:680px){.dnj .dnjdicebox:has(.dnjfore) .dnjplan{height:0;min-height:0;overflow:hidden;margin-top:-6px}.dnjfore{padding:4px 8px;font-size:12.5px}}
/* 12.88.0 : sbires et cible */
.dnjfoes{position:relative;flex:none;height:100%;display:flex;align-items:flex-end}.dnj .dnjduel .dnjfoes .dnjport{height:100%}
.dnjadds{position:absolute;left:-6%;right:0;bottom:-2%;height:46%;display:flex;align-items:flex-end;justify-content:flex-start;gap:2%;pointer-events:none;z-index:2}.dnjadds.n1{left:2%}
.dnj .dnjadd{pointer-events:auto;position:relative;height:100%;aspect-ratio:1;padding:0;border:0;background:none;display:flex;align-items:flex-end;justify-content:center;transition:opacity .35s,transform .35s;filter:drop-shadow(0 4px 5px #000d)}
.dnjadd img{width:100%;height:100%;object-fit:contain;object-position:center bottom;display:block}.dnjadd .dnjph{transform:scale(.4)}
.dnjadd em{position:absolute;top:-14px;left:50%;transform:translateX(-50%);display:inline-flex;align-items:center;gap:2px;padding:2px 6px;border-radius:99px;background:#1a0b0be6;border:1px solid #ef444477;color:#ffb4a8;font-style:normal;font-weight:900;font-size:11px;line-height:1.1;white-space:nowrap;z-index:1}
.dnjaddhp{position:absolute;left:10%;right:10%;bottom:-6px;height:5px;border-radius:99px;background:#000c;overflow:hidden}.dnjaddhp u{display:block;height:100%;border-radius:99px;background:linear-gradient(#f87171,#b91c1c);transition:width .25s}
.dnjadd>b{position:absolute;bottom:-19px;left:50%;transform:translateX(-50%);font-size:10px;font-weight:900;color:#ffd0d0;text-shadow:0 1px 2px #000}
.dnjadd.gone{opacity:0;transform:translateY(12px) scale(.7);pointer-events:none}
.dnjadd.aimed::before,.dnjport.pick.aimed::before{content:"";position:absolute;inset:-2px;border-radius:14px;pointer-events:none;background:linear-gradient(#ffd66b,#ffd66b) top left / 14px 3px no-repeat,linear-gradient(#ffd66b,#ffd66b) top left / 3px 14px no-repeat,linear-gradient(#ffd66b,#ffd66b) top right / 14px 3px no-repeat,linear-gradient(#ffd66b,#ffd66b) top right / 3px 14px no-repeat,linear-gradient(#ffd66b,#ffd66b) bottom left / 14px 3px no-repeat,linear-gradient(#ffd66b,#ffd66b) bottom left / 3px 14px no-repeat,linear-gradient(#ffd66b,#ffd66b) bottom right / 14px 3px no-repeat,linear-gradient(#ffd66b,#ffd66b) bottom right / 3px 14px no-repeat;animation:dnjaimk 1.1s ease-in-out infinite;z-index:3}
@keyframes dnjaimk{50%{inset:-6px;opacity:.6}}.dnjport.pick{position:relative;cursor:pointer}.dnjport.pick.aimed::before{inset:6%}.dnj .dnjduel:has(.dnjadds) {margin-bottom:22px}
.dnjadd.lunge{animation:dnjaddlunge .3s ease}@keyframes dnjaddlunge{40%{transform:translateX(-26px) scale(1.1)}}
.dnj .dnjarena{width:100%;margin-bottom:8px;border-color:#facc1588;color:#fde68a;justify-content:center}
@media (prefers-reduced-motion:reduce){.dnj,.dnj *{animation-duration:.01s!important;transition-duration:.01s!important}}`;
    document.head.appendChild(s);
  }

  /* 12.63.0 : état du Donjon pour le bouton « Donjon » de la carte du Village */
  const status = () => { try { const G = st(), lvl = hunter().lvl; return {lock: lvl < UNLOCK_LV ? UNLOCK_LV : 0, run: G.run ? (G.run.floor || 1) : 0, keys: +G.keys || 0}; } catch (e) { return {lock: 0, run: 0, keys: 0}; } };
  return {status, runeInfo: id => { try { return runeText({id}); } catch (e) { return ''; } }, raidStart, raidEnd, raidRecover, raidOn, open, close, onWorkout, onActivity, summary, draw, payout, KEY_MAX, EVENTS: () => Object.keys(EVENT_TEXT).map(id => ({id, file: eventArt(id) + '.webp', name: EVENT_TEXT[id][0], text: EVENT_TEXT[id][1]})), _art: ART, _pre: PRE, DEATH_MS, _aim: () => aim, _speed: () => speed(), dailyPub, dailyOf, _state: st, _endRun: endRun, _sheet: () => sheet(), _act: action => { doAct(action); }, _fitTop: () => { const bar = el && el.querySelector('.dnjtop'); if (bar) bar.classList.remove('tight', 'tighter'); fitTop(); }};
})();
function rogueKey(session, quiet) { try { RogueUI.onWorkout(session, quiet); } catch (e) {} }
function rogueSum() { return RogueUI.summary(); }
