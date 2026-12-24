/* Runelift 2.0, Phase 3 : l'équipement du héros (armes de butin, armures, anneaux), le butin et l'écran « Équipement ».
   Les règles pures (raretés, types d'armes, effets, tables de butin, revente, recyclage) sont dans runelift-v2.js.
   Ce fichier utilise les outils de index.html (T, ic, modal, S, save…) : il ne s'exécute qu'après leur chargement. */
const Gear = (() => {
  const V2 = RuneliftV2;
  const SLOTS = ['weapon', 'armor', 'ring'];
  const SLOT_N = {weapon: ['Arme', 'Weapon'], armor: ['Armure', 'Armor'], ring: ['Anneau', 'Ring']};
  const SLOT_IC = {weapon: 'sword', armor: 'shield', ring: 'ring'};
  const ARM_IC = 'shield', RING_IC = 'ring';
  const heroLv = () => { try { return hunter().lvl; } catch (e) { return 1; } };
  const I = () => invSt();
  const rarOf = it => Math.max(0, Math.min(4, +((it && it.r) || 0)));
  const rarName = r => T(...V2.RAR[r].n), rarCol = r => V2.RAR[r].c;
  /* Nom d'un objet : sous-type d'arme, ou nom d'armure / d'anneau */
  function name(it) {
    if (!it) return '';
    if (it.t && V2.WTYPE[it.t]) { const M = V2.modelOf(it); if (M) return T(...M.n); const W = V2.WTYPE[it.t]; return T(...(W.n[+it.s || 0] || W.n[0])); }
    const g = V2.GEAR[it.k]; return g ? T(...g.n) : '?';
  }
  const fullName = it => `${name(it)}${+it.lv ? ` +${it.lv}` : ''}`;
  const icon = it => it && it.t ? (V2.WTYPE[it.t] || {}).ic || 'sword' : V2.slotOf(it) === 'armor' ? ARM_IC : RING_IC;
  /* Case de l'objet : couleur de la rareté, icône du type, niveau d'amélioration */
  /* 12.108.0 : image de l'objet (assets/gear/) : w_<modèle> pour une arme, g_<clé> pour une armure ou un anneau, gem_<sorte> pour une Gemme ; sans image connue, l'icône du type */
  const GDIR = 'assets/gear/';
  const artFile = it => { try { if (it && it.t) { const M = V2.modelOf(it), k = M ? Object.keys(V2.MODELS).find(x => V2.MODELS[x] === M) : ''; return k ? 'w_' + k : ''; } return it && V2.GEAR[it.k] ? 'g_' + it.k : ''; } catch (e) { return ''; } };
  const art = (it, sz = 40) => { css(); const f = artFile(it); return `<span class="grart r${rarOf(it)}${f ? ' pic' : ''}" style="--rc:${rarCol(rarOf(it))};width:${sz}px;height:${sz}px">${f ? `<img src="${GDIR}${f}.webp" alt="" draggable="false" decoding="async">` : ic(icon(it), Math.round(sz * .52))}${+it.lv ? `<b>+${it.lv}</b>` : ''}</span>`; };
  const gemArt = (k, sz = 36, r) => { css(); const ok = !!V2.RUNES[k]; return `<span class="grart pic${r != null ? ' r' + (+r || 0) : ''}" style="--rc:${r != null ? rarCol(+r || 0) : '#6b7280'};width:${sz}px;height:${sz}px">${ok ? `<img src="${GDIR}gem_${k}.webp" alt="" draggable="false" decoding="async">` : ic('gem', Math.round(sz * .52))}</span>`; };
  const tag = it => { css(); return `<span class="grtag" style="--rc:${rarCol(rarOf(it))}">${esc(rarName(rarOf(it)))}</span>${V2.curseOf(it) ? ` <span class="grtag grcut">${T('Maudit', 'Cursed')}</span>` : ''}`; };   /* 12.261.0 : les malédictions sont de retour (choix du propriétaire) */
  /* Signe d'un effet (un enchantement Maudit donne des valeurs négatives) */
  const sg = v => v < 0 ? '−' : '+', pa = v => pc(Math.abs(v));
  const pc = v => { const n = Math.round(v * 1000) / 10; return (Number.isInteger(n) ? String(n) : n.toFixed(1)).replace('.', isEN() ? '.' : ','); };
  /* Effets lisibles d'un objet (mêmes chiffres que ceux appliqués au combat) */
  /* Effets lisibles (mêmes chiffres que ceux appliqués au combat) : d'un objet, ou d'une partie de ses effets */
  /* 12.131.0 : une ligne par famille, avec ce que le Donjon applique vraiment (arena-engine.js gearFx) : critique (½), Garde ignorée (⅒) et
     1er coup critique (3 %) comptent dans les Épées et Fauchages ; Bouclier de départ dans les Boucliers ; Saignement dans le Poison. */
  /* 12.256.0 : les effets d'un talent ou d'un titre (écrits pour les dés) ramenés à ce que le Puits des Runes applique vraiment (lu aussi par puitsHero d'index.html) :
     attaque (dmg, critique, bonus d'arme, poison…) → points par carte comptée (1 par tranche de 5 %) ; défense (Boucliers, Soins) → coups de l'ennemi en moins (un tiers) ;
     Relance → Or par combat gagné ; PV max, Esquive, familier et Or de fin de run gardent leur sens. */
  function puits(f) {
    f = f || {}; const v = k => +f[k] || 0, atk = v('dmg') + v('wb') + v('crit') * .5 + v('brk') * .1 + (f.first ? .03 : 0) + (v('poison') + v('bleed')) / 100;
    return {ch: Math.max(0, Math.round(atk / .05)) + (f.cdm ? 1 : 0) + (v('ch') | 0), def: Math.max(0, (v('parry') + v('shield0') + v('heal')) / 3) + v('def'), hp: v('hp'), dodge: v('dodge'), fam: v('fam'), ph: v('ph') | 0, gold: Math.max(0, Math.round(v('roll1'))) + (v('gold') | 0), pay: v('pay')};
  }
  function fxText(f) {
    const P = puits(f), out = [];
    if (P.ch) out.push(T(`+${P.ch} point${P.ch > 1 ? 's' : ''} par carte comptée`, `+${P.ch} chip${P.ch > 1 ? 's' : ''} per scored card`));
    if (P.def >= .0005) out.push(T(`Coups de l’ennemi −${pc(P.def)} %`, `Enemy hits −${pc(P.def)}%`));
    if (P.hp) out.push(T(`PV max ${sg(P.hp)}${pa(P.hp)} %`, `Max HP ${sg(P.hp)}${pa(P.hp)}%`));
    if (P.dodge) out.push(T(`Esquive ${pc(P.dodge)} %`, `Dodge ${pc(P.dodge)}%`));
    if (P.fam) out.push(T(`PV rendus par la Parade +${pa(P.fam)} %`, `HP restored by Parry +${pa(P.fam)}%`));
    if (P.ph) out.push(T(`La Parade rend ${P.ph} PV de plus`, `Parry restores ${P.ph} more HP`));
    if (P.gold) out.push(T(`+${P.gold} Or par combat gagné`, `+${P.gold} Gold per fight won`));
    if (P.pay) out.push(T(`Or de fin de descente au Donjon +${pc(P.pay)} %`, `Gold at the end of a Dungeon run +${pc(P.pay)}%`));
    return out;
  }
  /* 12.256.0 : ce qu'un objet fait dans le Puits des Runes (le seul combat du jeu). Arme et armure = une carte de ton paquet, de puissance rareté + niveau / 5,
     plus 1 par Gemme sertie sur l'arme (3 au plus) ; anneau = puissance en plus pour ces deux cartes. Les anciens bonus en % (dés) ne sont plus montrés. */
  const cardP = it => Math.max(0, Math.min(6, (it.r | 0) + Math.floor((+it.lv || 0) / 5)));
  const gemsOn = it => Math.min(3, ((it && it.runes) || []).reduce((n, e) => { const g = e && V2.gemParse(e); return n + (g ? (g.r >= 2 ? 2 : 1) : 0); }, 0));   /* Commune +1, Rare ou mieux +2, 3 au plus */
  /* 12.261.0 : ce que fait la malédiction d'une arme ou d'une armure dans le Puits */
  const curseLine = it => { try { const c = V2.curseOf(it), C = c && RF.CURSES[c[0]]; if (!C) return ''; return V2.slotOf(it) === 'ring' ? T(`Maudit · ${C.n[0]} : sans effet sur un anneau, purifie-le au Sanctuaire`, `Cursed · ${C.n[1]}: no effect on a ring, purify it at the Sanctuary`) : T(`Maudit · ${C.n[0]} : +2 à la puissance de la carte, mais ${C.d[0].charAt(0).toLowerCase() + C.d[0].slice(1)}`, `Cursed · ${C.n[1]}: +2 card power, but ${C.d[1].charAt(0).toLowerCase() + C.d[1].slice(1)}`); } catch (e) { return ''; } };
  function fxLines(it) {
    try {
      const sl = V2.slotOf(it); if (sl === 'ring') { const R = V2.ringMat(it); return (R ? [T(`Porté : +${Math.round(R.p * 100)} % ${({wood: 'de bois', herb: 'd’herbes', ore: 'd’éclats de forge'})[R.k]} à chaque gain`, `Worn: +${Math.round(R.p * 100)}% ${({wood: 'wood', herb: 'herbs', ore: 'forge shards'})[R.k]} on every gain`)] : []).concat(curseLine(it) ? [curseLine(it)] : []); }
      const A = RF.ARMS[sl === 'armor' ? 'armor' : it.t]; if (!A) return [];
      const cu = curseLine(it), g = sl === 'armor' ? 0 : gemsOn(it), hv = V2.heavyOf(it) ? 1 : 0, p = Math.min(8, cardP(it) + g + hv + (cu ? 2 : 0));
      const gk = sl === 'armor' ? [] : RF.gemsOf(((it && it.runes) || []).map(e => { const q = e && V2.gemParse(e); return q ? q.k : ''; }));
      return [T(`Carte du Puits · puissance ${p}${g ? ` (dont ${g} par ses Gemmes)` : ''}${hv ? ' · +1 car lourde' : ''}`, `Well card · power ${p}${g ? ` (${g} from its Gems)` : ''}${hv ? ' · +1 for being heavy' : ''}`), T(...A.d(p))].concat(gk.length ? [T(`Gemmes : la carte qui porte l’arme copie de la carte jouée à sa droite ${gk.map(k => RF.GEMS[k].n[0]).join(', ')}, le temps de la Frappe`, `Gems: the card carrying the weapon copies from the card played to its right ${gk.map(k => RF.GEMS[k].n[1]).join(', ')}, for that Strike`)] : []).concat(cu ? [cu] : []);
    } catch (e) { return []; }
  }
  /* 12.190.0 : ce que l'amélioration suivante change (« Dégâts d’arme +8,9 % → +9,6 % ») ; les effets qui ne bougent pas ne sont pas listés */
  const fxUp = it => {
    try { const sl = V2.slotOf(it); if (sl === 'ring') return [T('Un anneau ne change pas en montant de niveau : seule sa rareté compte', 'A ring does not change with levels: only its rarity counts')];
      const lv = +it.lv || 0, p = cardP(it), p1 = cardP({...it, lv: lv + 1}), A = RF.ARMS[sl === 'armor' ? 'armor' : it.t], g = sl === 'armor' ? 0 : gemsOn(it);
      if (p1 > p) return [T(`Puissance de la carte ${p + g} → ${p1 + g}`, `Card power ${p + g} → ${p1 + g}`), A ? T(...A.d(Math.min(8, p1 + g))) : ''].filter(Boolean);
      const nx = (Math.floor(lv / 5) + 1) * 5; return [nx <= 10 && p < 6 ? T(`Puissance de la carte ${p + g} : elle monte au niveau +${nx}`, `Card power ${p + g}: it goes up at level +${nx}`) : T(`Puissance de la carte ${p + g} : au maximum pour cette rareté`, `Card power ${p + g}: at the maximum for this rarity`)];
    } catch (e) { return []; }
  };
  /* Phase 3.4 : nom d'une Gemme selon sa rareté (Commune, Rare, Épique, Légendaire) */
  const GEM_RN = {0: ['Commune', 'Common'], 2: ['Rare', 'Rare'], 3: ['Épique', 'Epic'], 4: ['Légendaire', 'Legendary']};
  const gemName = (k, r) => { const R = V2.RUNES[k]; if (!R) return '?'; const q = GEM_RN[+r || 0] || GEM_RN[0]; return T(`${R.n[0]} ${q[0].toLowerCase()}`, `${q[1]} ${R.n[1]}`); };
  const gemTag = r => { css(); return `<span class="grtag" style="--rc:${rarCol(+r || 0)}">${esc(T(...(GEM_RN[+r || 0] || GEM_RN[0])))}</span>`; };
  /* Gemme gagnée au butin (Donjon ou raid) : rangée dans le Coffre (12.134.0 : piles de 8, plus de maximum), avec un avis */
  function giveGem(w, src) {
    const g = V2.rollGem(Math.random, w), gk = V2.gemKey(g.k, g.r), key = 'rune_' + gk;
    const add = () => { const I0 = I(); I0[key] = (+I0[key] || 0) + 1; save(); try { notice(T(`Gemme trouvée ${src[0]} : ${gemName(g.k, g.r)}`, `Gem found ${src[1]}: ${gemName(g.k, g.r)}`)); } catch (e) {} };
    if (!take({key: 'r:' + gk, nm: gemName(g.k, g.r), pic: gemArt(g.k, 52, g.r), add})) try { notice(T(`Coffre plein : ${gemName(g.k, g.r)} t’attend.`, `Chest full: ${gemName(g.k, g.r)} is waiting.`)); } catch (e) {}
    return g;
  }
  /* Phase 3.3 : charge (poids porté / capacité de Force + Endurance) et effets de son palier au Donjon */
  const attr = k => { try { return attrV(k); } catch (e) { return 0; } };
  const load = swap => V2.loadOf(S, attr('f'), attr('e'), swap);
  const LOAD_C = {l: '#5eead4', b: '#a3e635', h: '#fbbf24', o: '#f87171'};
  /* 12.131.0 : effets réels de chaque palier de Charge au Donjon et au raid (LOAD_NUM, ajouté par heroFx d'index.html) */
  const LOAD_NUM = {};   /* 12.263.0 : plus de bonus de dés ; la Charge est un malus de run du Puits (RF.LOADS) */
  const LOAD_FX = {
    l: ['Aucun malus dans le Puits', 'No drawback in the Well'],
    b: ['Aucun malus dans le Puits', 'No drawback in the Well'],
    h: ['Dans le Puits : 1 Défausse de moins par combat', 'In the Well: 1 fewer Discard per fight'],
    o: ['Dans le Puits : 1 Défausse de moins par combat et 1 carte de moins dans ta main', 'In the Well: 1 fewer Discard per fight and 1 fewer card in your hand']
  };

  const loadName = L => T(...L.t.n);
  function loadBox() {
    const L = load();
    return `<div class="grload" style="--lc:${LOAD_C[L.tier]}"><div class="grlt"><b>${T('Charge', 'Load')} : ${esc(loadName(L))}</b><span>${L.w} / ${L.cap} (${L.pct} %)</span></div>
      <div class="grlbar"><i style="width:${Math.min(100, L.pct)}%"></i><s style="left:40%"></s><s style="left:70%"></s></div>
      <small>${esc(T(...LOAD_FX[L.tier]))}</small><small class="grlhelp">${T('C’est le poids de ce que tu portes contre ta capacité (Force et Endurance). Léger jusqu’à 40 %, Équilibré jusqu’à 70 %, Lourd jusqu’à 100 %, Surchargé au-delà. Compte au Donjon et au raid.', 'It is the weight of what you wear against your capacity (Strength and Endurance). Light up to 40%, Balanced up to 70%, Heavy up to 100%, Overloaded beyond. Applies in the Dungeon and the raid.')}</small></div>`;
  }
  const WCLASS = {l: ['Légère', 'Light'], m: ['Moyenne', 'Medium'], h: ['Lourde', 'Heavy']};
  const typeLine = it => { const M = V2.modelOf(it), sl = V2.slotOf(it), kind = it.t ? T(...V2.WTYPE[it.t].g) : sl === 'armor' && M && WCLASS[M.wt] ? `${T(...SLOT_N.armor)} ${T(...WCLASS[M.wt]).toLowerCase()}` : T(...SLOT_N[sl]);
    return `${kind} · ${T(`poids ${V2.weightOf(it)}`, `weight ${V2.weightOf(it)}`)} · ${T(`niv. d’objet ${it.il || 1}`, `item lv. ${it.il || 1}`)}`; };   /* 12.263.0 : le poids compte de nouveau (Charge) */
  /* Arme de butin équipée, sous la forme qu'attendent le raid et la fiche du héros (eqCur) */
  function eqLoot(id) {
    const it = I().weapons[id]; if (!it || !V2.WTYPE[it.t]) return null;
    const f = V2.itemFx(it), W = V2.WTYPE[it.t];
    return {name: name(it), key: id, loot: 1, item: it, el: W.el, rk: 'EDCBAS'[Math.min(5, rarOf(it) + 1)], fl: +it.lv || 0, bon: f.wb || 0};
  }
  /* Objet d'un emplacement porté : {id, it} */
  function worn(slot) {
    const id = I().equipped[slot]; if (!id) return null;
    if (slot === 'weapon') { const L = I().weapons[id]; return L && L.t ? {id, it: L} : null; }
    const it = I()[V2.bagOf(slot)][id]; return it && V2.GEAR[it.k] ? {id, it} : null;
  }
  const items = slot => V2.itemsOf(S).filter(x => !slot || x.slot === slot).sort((a, b) => rarOf(b.it) - rarOf(a.it) || (+b.it.il || 0) - (+a.it.il || 0) || (+b.it.lv || 0) - (+a.it.lv || 0) || (+b.it.at || 0) - (+a.it.at || 0));
  const isWorn = id => Object.values(I().equipped).includes(id);
  const nameOfId = id => { if (!id) return ''; for (const bag of ['weapons', 'armors', 'rings']) { const it = I()[bag][id]; if (it && (it.t || V2.GEAR[it.k])) return fullName(it); } return ''; };
  const exists = id => !!id && (['armors', 'rings'].some(b => I()[b][id]) || !!(I().weapons[id] && I().weapons[id].t));

  /* ---------- Butin ---------- */
  /* Ajoute un objet au Coffre. Rend {id, it} ; Coffre plein (12.134.0) : {it, wait: 1}, l'objet attend dans la fenêtre « Coffre plein ».
     Les achats vérifient fits('g') avant de payer : ils arrivent ici seulement s'il y a la place. */
  function give(it, why) {
    if (!V2.slotOf(it)) return null;
    const label = T(`${why ? 'Butin ' + why[0] : 'Butin'} : ${name(it)} (${rarName(rarOf(it))})`, `Loot${why ? ' ' + why[1] : ''}: ${name(it)} (${rarName(rarOf(it))})`);
    let got = null;
    const add = () => { const r = V2.addItem(S, it, uid()); got = r && r.id; save(); try { (typeof notice === 'function' ? notice : toast)(label); } catch (e) {} };
    if (take({key: 'g', it, nm: name(it), pic: art(it, 52), add})) return {id: got, it};
    try { notice(T(`Coffre plein : ${name(it)} t’attend. Vends un objet pour le prendre.`, `Chest full: ${name(it)} is waiting. Sell an item to take it.`)); } catch (e) {}
    return {it, wait: 1};
  }
  /* Fin de run du Donjon : 1 objet garanti si le Boss tombe (35 % d'en avoir un 2e), sinon une chance selon les combats gagnés ;
     Mode Infini : 1 objet de plus tous les 3 étages (3 au plus). Le Palier améliore les raretés. Aucun butin en run de test. */
  function dungeon(r) {
    if (!r || r.test || !GAME()) return [];
    const rng = Math.random, lv = heroLv(), out = [], tier = r.tier || 1;
    const roll = w => { const x = give(V2.rollItem(rng, {il: V2.dropIl(rng, lv), weights: V2.tierShift(w, tier), curse: 1})   /* 12.261.0 : de nouveau des objets Maudits (malus du Puits, RF.CURSES) */, ['du Donjon', 'from the Dungeon']); if (x) out.push(x); };
    if (r.bossDown) { roll(V2.LOOT.dungeonWin); if (rng() < .35) roll(V2.LOOT.dungeonWin); }
    else if (rng() < Math.min(.6, (r.stats && r.stats.wins || 0) * .06)) roll(V2.LOOT.dungeonLoss);
    for (let k = 0; k < Math.min(3, Math.floor((r.infWins || 0) / 3)); k++) roll(V2.LOOT.endless);
    /* Phase 3.4 : une Gemme (Boss vaincu : 40 % ; sinon 4 % par combat gagné, 30 % au plus) */
    if (rng() < (r.bossDown ? .4 : Math.min(.3, (r.stats && r.stats.wins || 0) * .04))) giveGem(V2.GEM_LOOT.dungeon, ['au Donjon', 'in the Dungeon']);
    return out;
  }
  /* Raid vaincu : 1 objet Rare ou mieux */
  function raid() { if (!GAME()) return null; const rng = Math.random; if (rng() < .5) giveGem(V2.GEM_LOOT.raid, ['au raid', 'in the raid']); return give(V2.rollItem(rng, {il: V2.dropIl(rng, heroLv()) + 2, weights: V2.LOOT.raid, curse: 1}), ['du raid', 'from the raid']); }

  /* ---------- Écran Équipement ---------- */
  const row = (a, title, sub, right = '', attrs = '') => `<div class="grrow"${attrs}>${a}<div class="grrt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`;
  const slotArt = slot => `<span class="grart gremp" style="width:40px;height:40px">${ic(SLOT_IC[slot], 20)}</span>`;
  let tab = 'all';
  function view() {
    const top = SLOTS.map(slot => {
      const x = worn(slot);
      if (!x) return row(slotArt(slot), `${T(...SLOT_N[slot])} : ${T('aucun', 'none')}`, slot === 'weapon' ? T('Une arme de ton butin ou des boutiques du Village.', 'A weapon from your loot or the Village shops.') : T('Gagne-en au Donjon, au raid ou à la Forge.', 'Earn some in the Dungeon, the raid or at the Forge.'), `<button class="btn sm" data-act="gr-tab" data-gt="${slot}">${T('Choisir', 'Pick')}</button>`);
      const fl = fxLines(x.it);
      return row(art(x.it), `${esc(fullName(x.it))} ${tag(x.it)}`, esc([typeLine(x.it), ...fl.slice(0, 2)].join(' · ') + (fl.length > 2 ? ' …' : '')), `<button class="btn sm" data-act="gr-item" data-id="${esc(x.id)}">${T('Voir', 'View')}</button>`);
    }).join('');
    const L = items(tab === 'all' ? '' : tab), n = V2.itemsOf(S).length;
    const tabs = [['all', T('Tout', 'All')], ['weapon', T('Armes', 'Weapons')], ['armor', T('Armures', 'Armor')], ['ring', T('Anneaux', 'Rings')]].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="gr-tab" data-gt="${k}">${l}</button>`).join('');
    const list = L.length ? L.map(x => row(art(x.it), `${esc(fullName(x.it))} ${tag(x.it)}${isWorn(x.id) ? ` <span class="gron">${T('porté', 'worn')}</span>` : ''}`, esc(typeLine(x.it)), `<button class="btn sm${isWorn(x.id) ? '' : ' primary'}" data-act="gr-item" data-id="${esc(x.id)}">${T('Voir', 'View')}</button>`)).join('')
      : `<p class="small muted grp0">${T('Rien ici pour l’instant. Le Donjon, le raid et la Forge donnent de l’équipement.', 'Nothing here yet. The Dungeon, the raid and the Forge give gear.')}</p>`;
    const ars = `<button class="btn block" style="margin-top:8px" data-act="gr-arsenal">${ic('trophy', 16)} ${T('Trophées de tes records', 'Your record trophies')}</button>`;
    return `<div class="grhd">${ic('package', 22)}<h2>${T('Équipement', 'Gear')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
      <div class="grsec"><h3>${T('Porté', 'Worn')}</h3>${loadBox()}${(() => { try { const ti = combatTitle(); return ti ? `<p class="small grp0">${T('Titre de combat', 'Combat title')} : <b>${esc(T(...ti.n))}</b> · ${esc(fxText(ti.fx).join(' · '))}</p>` : ''; } catch (e) { return ''; } })()}${top}</div>
      <div class="grsec"><h3>${(() => { const sp = space(); return T(`Coffre (${sp.used}/${sp.cap} cases)`, `Chest (${sp.used}/${sp.cap} slots)`); })()}</h3><div class="grtabs" role="tablist">${tabs}</div>${list}${ars}</div>`;
  }
  function open(slot) { css(); tab = slot || 'all'; modal(view(), {id: 'gear'}); }
  /* Remet à jour l'écran Équipement et le bâtiment du Village ouverts, sans empiler de fenêtres */
  function refresh() {
    const g = document.getElementById('gear'); if (g) { g.innerHTML = view(); try { iconize(g); } catch (e) {} }
    try { Village.refresh(); } catch (e) {}
  }
  const closeSheet = () => { const t = modals[modals.length - 1]; if (t && t.querySelector('#gearit')) closeModal(); };
  /* Fiche d'un objet : effets, comparaison avec l'objet porté, équiper, améliorer, vendre, recycler */
  function sheet(id) { css(); const h = sheetHtml(id); if (h) modal(h, {id: 'gearit'}); }
  function sheetHtml(id) {
    const x = items().find(y => y.id === id);
    if (!x) return '';
    const F = V2.fx(S), on = isWorn(id), cur = worn(x.slot), lv = +x.it.lv || 0, cap = Math.min(10, F.forgeCap);
    const up = V2.upCost(lv, F.forgeDisc), canUp = lv < cap && Object.entries(up).every(([k, n]) => (k === 'gold' ? goldN() : matN(k)) >= n);
    const L0 = load(), L1 = on ? L0 : load({[x.slot]: x.it});
    const lchg = !on ? `<p class="small grp0 grlnext" style="--lc:${LOAD_C[L1.tier]}">${T('Charge avec cet objet', 'Load with this item')} : <b>${esc(loadName(L1))}</b> (${L1.pct} %)${L1.tier !== L0.tier ? ` · ${T(`au lieu de ${loadName(L0)}`, `instead of ${loadName(L0)}`)}` : ''}</p>` : '';
    const cmp = !on && cur ? `<div class="grcmp"><small>${T('À la place de', 'Instead of')} : <b>${esc(fullName(cur.it))}</b> ${tag(cur.it)}</small><small>${esc(fxLines(cur.it).join(' · ') || '—')}</small></div>` : '';
    const rec = F.recycle ? V2.recycleMats(x.it, F.recycle) : null, recTxt = rec ? Object.entries(rec).map(([k, n]) => `${n} ${esc(matName(k, n))}`).join(', ') : '';
    const W = x.it.t ? V2.WTYPE[x.it.t] : null;
    return `<div class="grhd">${art(x.it, 48)}<h2>${esc(name(x.it))}${lv ? ` +${lv}` : ''}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
      <p class="grp0">${tag(x.it)} <span class="small muted">${esc(typeLine(x.it))}</span></p>
      <ul class="grfx">${fxLines(x.it).map(l => `<li>${esc(l)}</li>`).join('') || `<li>${T('Aucun effet', 'No effect')}</li>`}</ul>
      ${''/* 12.256.0 : modèle, enchantements, effet légendaire et malédiction étaient des bonus de dés : plus montrés */}
      ${lchg}${cmp}
      ${lv < Math.min(10, F.forgeCap || 0) ? `<div class="grpart grnext"><small>${T(`Si tu l’améliores à +${lv + 1}`, `If you upgrade it to +${lv + 1}`)}</small><span>${esc(fxUp(x.it).join(' · '))}</span></div>` : ''}
      <div class="grbtns">
        ${on ? `<button class="btn" data-act="gr-off" data-slot="${x.slot}">${T('Retirer', 'Unequip')}</button>` : `<button class="btn primary" data-act="gr-on" data-id="${esc(id)}" data-slot="${x.slot}">${T('Équiper', 'Equip')}</button>`}
        ${lv >= 10 ? '' : !F.forgeCap ? `<button class="btn" disabled>${ic('lock', 14)} ${T('Forge à construire', 'Build the Forge')}</button>` : lv >= cap ? `<button class="btn" disabled>${T(`Forge : max +${cap}`, `Forge: max +${cap}`)}</button>`
          : `<button class="btn${canUp ? '' : ''}" data-act="gr-up" data-id="${esc(id)}" ${canUp ? '' : 'disabled'}>${ic('hammer', 14)} +${lv + 1} · ${up.ore} ${ic('pickaxe', 12)} ${up.gold} ${goldIc(12)}</button>`}
        <button class="btn" data-act="gr-lock" data-id="${esc(id)}" aria-pressed="${!!x.it.lk}">${ic('lock', 14)} ${x.it.lk ? T('Enlever le cadenas', 'Unlock') : T('Verrouiller', 'Lock')}</button>
        ${on || x.it.lk ? '' : `<button class="btn" data-act="gr-sell" data-id="${esc(id)}">${ic('coins', 14)} ${T(`Vendre ${V2.sellValue(x.it)} Or`, `Sell ${V2.sellValue(x.it)} Gold`)}</button>`}
        ${!on && !x.it.lk && rec && recTxt ? `<button class="btn" data-act="gr-recy" data-id="${esc(id)}">${ic('recycle', 14)} ${T('Détruire', 'Destroy')} : ${recTxt}</button>` : ''}
      </div>
      ${x.it.lk ? `<p class="small muted grp0">${T('Verrouillé : il ne peut être ni vendu ni détruit.', 'Locked: it can’t be sold or destroyed.')}</p>` : !on && !F.recycle ? `<p class="small muted grp0">${T('Détruire un objet rend des matériaux : s’ouvre avec la Forge du Village niveau 2.', 'Destroying an item gives back materials: opens with the Village Forge at level 2.')}</p>` : ''}`;
  }
  /* ---------- Coffre de la Maison (12.123.0) : tout l'inventaire en grille, une fiche par objet, vente et recyclage en lot ----------
     Clé d'une case : « g:<id> » équipement, « p:<sorte> » potion ou objet à utiliser, « r:<gemme> » Gemme, « m:<matériau> ». CF.pick = cases cochées et quantité à vendre (Map, null : pas en mode Choisir) ; CF.q = quantité choisie dans la fiche */
  const CF = {tab: 'all', pick: null, q: 1}, fmt = n => Math.round(n).toLocaleString(LOC());
  const CF_TABS = [['all', 'package', ['Tout', 'All']], ['gear', 'sword', ['Équipement', 'Gear']], ['pot', 'flask', ['Potions', 'Potions']], ['gem', 'gem', ['Gemmes', 'Gems']], ['mat', 'pickaxe', ['Matériaux', 'Materials']]];
  const CF_MATS = ['ore', 'wood', 'herb', 'soulStone', 'raidCore', 'bossEss'];
  const potKeys = () => [...POT_K, 'force', ...Object.keys(INV).filter(k => !RaidFamiliars.hasItem(k))];
  const potHave = k => k === 'force' ? Math.max(0, +S.forceN || 0) : POT[k] ? potN(k) : invN(k);
  const potNm = k => k === 'force' ? T('Élixir de force', 'Strength elixir') : POT[k] ? potName(k) : T(INV[k].n[0], INV[k].n[1]);
  const potDs = k => k === 'force' ? T('+15 % de dégâts au raid de guilde pendant 24 h.', '+15% guild raid damage for 24 hours.') : POT[k] ? T(...POT[k].d) : T(INV[k].d[0], INV[k].d[1]);
  const potIm = (k, sz) => k === 'force' ? forceIc(sz) : POT[k] ? potSvg(k, sz) : invImg(k, sz);
  const potTake = (k, n) => { if (k === 'force') S.forceN = potHave(k) - n; else if (POT[k]) pots()[k] = potHave(k) - n; else S.inv[k] = potHave(k) - n; };
  const gemList = () => Object.keys(V2.RUNES).flatMap(k => V2.GEM_R.map(r => ({k, r, key: V2.gemKey(k, r), n: V2.gemCount(S, k, r)}))).filter(x => x.n > 0).sort((a, b) => b.r - a.r);
  const inBuild = id => Object.values(I().presets).some(p => p && ['w', 'a', 'r'].some(k => p[k] === id));
  /* Pourquoi un équipement ne part pas dans un lot ('' : il peut partir) */
  const cfHeld = x => isWorn(x.id) ? T('Porté : retire-le d’abord.', 'Worn: unequip it first.') : x.it.lk ? T('Verrouillé : ouvre sa fiche pour enlever le cadenas.', 'Locked: open its sheet to unlock it.') : inBuild(x.id) ? T('Il fait partie d’un équipement enregistré.', 'It’s part of a saved build.') : '';
  const cfTile = (key, pic, nm, {n, c = '#6b7280', marks = '', off = '', lab = ''} = {}) => { const on = CF.pick && CF.pick.has(key);
    return `<button class="cfi${on ? ' on' : ''}${CF.pick && off ? ' off' : ''}" style="--rc:${c}" data-act="gr-cf" data-k="${esc(key)}"${CF.pick ? ` aria-pressed="${!!on}"` : ''} aria-label="${esc(nm)}${n != null ? ` ×${n}` : ''}"><span class="cfp">${pic}${n != null ? `<em>${on ? `${CF.pick.get(key)}/${fmt(n)}` : `×${fmt(n)}`}</em>` : ''}${marks ? `<span class="cfm">${marks}</span>` : ''}${on ? `<span class="cfck">${ic('check', 14)}</span>` : ''}</span><small>${esc(lab || nm)}</small></button>`; };
  const cfBox = (icon, sz = 26) => `<span class="grart" style="--rc:#8a7a5c">${ic(icon, sz)}</span>`;
  function cfGroups() {
    const G = [], all = CF.tab === 'all', want = k => all || CF.tab === k, add = (t, L) => { if (L.length) G.push([t, L]); };
    if (want('gear')) for (const [slot, t] of [['weapon', ['Armes', 'Weapons']], ['armor', ['Armures', 'Armor']], ['ring', ['Anneaux', 'Rings']]])
      add(T(...t), items(slot).map(x => cfTile('g:' + x.id, art(x.it, 60), name(x.it), {c: rarCol(rarOf(x.it)), off: cfHeld(x), marks: (isWorn(x.id) ? ic('user', 11) : '') + (inBuild(x.id) ? ic('package', 11) : '') + (x.it.lk ? ic('lock', 11) : '')})));
    if (want('pot')) add(T('Potions et élixirs', 'Potions and elixirs'), potKeys().filter(k => potHave(k) > 0).map(k => cfTile('p:' + k, `<span class="grart" style="--rc:#8a7a5c">${potIm(k, 42)}</span>`, potNm(k), {n: potHave(k)})));
    if (want('gem')) add(T('Gemmes', 'Gems'), gemList().map(x => cfTile('r:' + x.key, gemArt(x.k, 60, x.r), gemName(x.k, x.r), {n: x.n, c: rarCol(x.r), lab: gemShort(x.k, x.r)}))); /* 12.131.0 : sous « Gemmes », le nom court garde la rareté visible */
    if (want('mat') && !(CF.pick && all)) { const K = (() => { try { return RogueUI.status().keys | 0; } catch (e) { return 0; } })();
      add(T('Matériaux et objets spéciaux', 'Materials and special items'), CF_MATS.filter(k => matN(k) > 0).map(k => cfTile('m:' + k, `<span class="grart" style="--rc:#8a7a5c">${Village.resIc(k, 26)}</span>`, cap1(matName(k)), {n: matN(k)})).concat(K ? [cfTile('m:key', cfBox('key'), T('Clés du Donjon', 'Dungeon Keys'), {n: K})] : [])); }
    return G;
  }
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  const gemShort = (k, r) => { const R = V2.RUNES[k], q = GEM_RN[+r || 0] || GEM_RN[0]; return R ? T(`${cap1(R.n[0].replace(/^Gemme d(e |’|')/, ''))} · ${q[0]}`, `${R.n[1].replace(/ Gem$/, '')} · ${q[1]}`) : '?'; };
  /* Pile (potion ou Gemme) : quantité en stock, prix à l'unité, nom */
  const stk = key => { const t = key[0], k = key.slice(2), g = t === 'r' ? V2.gemParse(k) : null; return t === 'r' ? {n: g ? V2.gemCount(S, g.k, g.r) : 0, p: g ? V2.GEM_SELL[g.r] : 0, nm: g ? gemName(g.k, g.r) : '?'} : t === 'p' ? {n: potHave(k), p: V2.POT_SELL[k] || 0, nm: potNm(k)} : {n: 0, p: 0, nm: ''}; };
  /* Compteur − n + et Tout (d = pas, 0 = tout) */
  const stepper = (key, q, n, act) => `<span class="cfst"><button class="btn sm" data-act="${act}" data-k="${esc(key)}" data-d="-1" aria-label="${T('Moins', 'Less')}" ${q <= 1 ? 'disabled' : ''}>−</button><b aria-live="polite">${q}<small>/${n}</small></b><button class="btn sm" data-act="${act}" data-k="${esc(key)}" data-d="1" aria-label="${T('Plus', 'More')}" ${q >= n ? 'disabled' : ''}>+</button><button class="btn sm" data-act="${act}" data-k="${esc(key)}" data-d="0" ${q >= n ? 'disabled' : ''}>${T('Tout', 'All')}</button></span>`;
  const stepTo = (q, n, d) => d === 0 ? n : Math.max(1, Math.min(n, q + d));
  /* Total du lot coché : Or de la vente, matériaux du recyclage (équipement seulement), Gemmes serties perdues */
  function cfSum() {
    const R = {gear: [], pots: [], gems: [], gold: 0, mats: {}, n: 0, set: 0, rare: 0}, F = V2.fx(S);
    for (const [key, q] of CF.pick || []) { const t = key[0], k = key.slice(2);
      if (t === 'g') { const x = items().find(y => y.id === k); if (!x || cfHeld(x)) continue; R.gear.push(x); R.n++; R.gold += V2.sellValue(x.it); R.set += (x.it.runes || []).length; if (rarOf(x.it) >= 3) R.rare++; for (const [m, n] of Object.entries(V2.recycleMats(x.it, F.recycle))) R.mats[m] = (R.mats[m] || 0) + n; }
      else if (t === 'p') { const n = Math.min(q, potHave(k)); if (n > 0 && V2.POT_SELL[k]) { R.pots.push([k, n]); R.n += n; R.gold += n * V2.POT_SELL[k]; } }
      else if (t === 'r') { const g = V2.gemParse(k), n = g ? Math.min(q, V2.gemCount(S, g.k, g.r)) : 0; if (n > 0) { R.gems.push([k, n]); R.n += n; R.gold += n * V2.GEM_SELL[g.r]; } } }
    return R;
  }
  const matTxt = m => Object.entries(m).map(([k, n]) => `${n} ${matName(k, n)}`).join(', ');
  /* ---------- 12.134.0 : Coffre à cases ----------
     Une case = un objet d'équipement non porté, ou une pile de 8 au plus (une sorte de potion ou d'élixir, une Gemme d'une sorte et d'une rareté).
     Matériaux, Clés et Or ne prennent pas de place. Place = 10 × niveau de la Maison + coffres du sous-sol (12.138.0). Plus de maximum par potion ni par Gemme.
     Coffre déjà trop plein : rien n'est enlevé, mais rien n'entre (sauf dans une pile déjà commencée).
     Butin qui ne rentre pas : fenêtre « Coffre plein » (vendre un objet pour le prendre, sinon il est perdu) ; achats, fabrication, Alambic, taille : bloqués avant de payer. */
  const STACK = 8;
  const piles = n => Math.ceil(Math.max(0, +n || 0) / STACK);
  const capOf = () => 10 * Math.max(1, V2.lvOf(S, 'house') | 0) + V2.cellarSlots(S); /* 12.138.0 : + les coffres du sous-sol */
  const gemHave = key => { const g = V2.gemParse(key); return g ? V2.gemCount(S, g.k, g.r) : 0; };
  const keyHave = key => key[0] === 'p' ? potHave(key.slice(2)) : key[0] === 'r' ? gemHave(key.slice(2)) : 0;
  function used() { let n = V2.itemsOf(S).filter(x => !isWorn(x.id)).length; potKeys().forEach(k => { n += piles(potHave(k)); }); gemList().forEach(x => { n += piles(x.n); }); return n; }
  const space = () => { const u = used(), c = capOf(); return {used: u, cap: c, free: c - u}; };
  /* Cases qu'il faut pour ajouter n : 'g' (équipement), 'p:<sorte>' (potion), 'r:<gemme>' (Gemme) */
  const need = (key, n = 1) => key[0] === 'g' ? n : piles(keyHave(key) + n) - piles(keyHave(key));
  /* Ça rentre ? out = unités retirées en même temps (fusion, Alambic) : [[clé, n]] */
  function fits(key, n = 1, out = []) {
    const nd = need(key, n); if (nd <= 0) return true;
    const freed = out.reduce((t, [k, q]) => t + (k[0] === 'g' ? q : piles(keyHave(k)) - piles(keyHave(k) - q)), 0);
    return nd <= space().free + freed;
  }
  const fullTxt = () => { const sp = space(); return T(`Ton Coffre est plein (${sp.used}/${sp.cap} cases) : vends ou recycle un objet, agrandis la Maison ou ajoute un coffre au sous-sol.`, `Your Chest is full (${sp.used}/${sp.cap} slots): sell or recycle an item, upgrade the House or add a chest in the cellar.`); };
  /* Butin : rangé s'il y a la place, sinon proposé dans la fenêtre « Coffre plein ». o = {key, n, nm, pic, add} */
  const OFR = []; let ofT = 0;
  function take(o) { if (fits(o.key, o.n || 1)) { o.add(); return true; } OFR.push(o); ofKick(900); return false; }
  const ofKick = ms => { clearTimeout(ofT); ofT = setTimeout(ofShow, ms); };
  const ofBusy = () => document.documentElement.classList.contains('dnj-on') || !!document.getElementById('chesto') || modals.length > 0 || !GAME();
  /* 12.191.0 : toucher un objet montre ce qu'il fait (OFS = clé choisie) ; il ne se vend qu'avec le bouton de sa fiche */
  let OFS = '';
  const ofFx = it => { const L = fxLines(it), sl = V2.slotOf(it), w = worn(sl); return `<small>${tag(it)} ${esc(typeLine(it))}</small><ul class="grfx cffx">${L.map(l => `<li>${esc(l)}</li>`).join('') || `<li>${T('Aucun effet', 'No effect')}</li>`}</ul>${w ? `<small class="cfworn">${T('Tu portes', 'You wear')} : <b>${esc(fullName(w.it))}</b> · ${esc(fxLines(w.it).join(' · ') || T('aucun effet', 'no effect'))}</small>` : `<small class="cfworn">${T('Tu ne portes rien à cette place.', 'You wear nothing in this slot.')}</small>`}`; };
  function ofSelHtml(t) {
    if (!t) return `<p class="small grp0 cfhint">${T('Touche un objet pour voir ce qu’il fait avant de le vendre.', 'Tap an item to see what it does before selling it.')}</p>`;
    const x = t.k[0] === 'g' ? V2.itemsOf(S).find(y => y.id === t.k.slice(2)) : null, q = t.n ? t.n % STACK || STACK : 1;
    return `<div class="cfnew cfsel"><span class="cfp">${t.pic}</span><div><b>${esc(t.nm)}${t.n ? ` ×${fmt(t.n)}` : ''}</b>${x ? ofFx(x.it) : `<small>${esc(stkFx(t.k))}</small>`}</div></div><button class="btn block primary" data-act="gr-ofsell" data-k="${esc(t.k)}">${ic('coins', 15)} ${t.n > 1 ? T(`Vendre ${q} · ${fmt(t.p)} Or`, `Sell ${q} · ${fmt(t.p)} Gold`) : T(`Le vendre · ${fmt(t.p)} Or`, `Sell it · ${fmt(t.p)} Gold`)}</button>`;
  }
  function ofBody() {
    const o = OFR[0], sp = space();
    const gear = V2.itemsOf(S).filter(x => !isWorn(x.id) && !x.it.lk).map(x => ({k: 'g:' + x.id, pic: art(x.it, 52), nm: name(x.it), c: rarCol(rarOf(x.it)), p: V2.sellValue(x.it)}));
    const pot = potKeys().filter(k => potHave(k) > 0 && V2.POT_SELL[k]).map(k => ({k: 'p:' + k, pic: `<span class="grart" style="--rc:#8a7a5c">${potIm(k, 40)}</span>`, nm: potNm(k), n: potHave(k), p: V2.POT_SELL[k] * (potHave(k) % STACK || STACK)}));
    const gem = gemList().map(x => ({k: 'r:' + x.key, pic: gemArt(x.k, 52, x.r), nm: gemShort(x.k, x.r), c: rarCol(x.r), n: x.n, p: V2.GEM_SELL[x.r] * (x.n % STACK || STACK)}));
    const tile = t => `<button class="cfi${OFS === t.k ? ' on' : ''}" style="--rc:${t.c || '#6b7280'}" data-act="gr-ofpick" aria-pressed="${OFS === t.k}" data-k="${esc(t.k)}"><span class="cfp">${t.pic}${t.n ? `<em>×${fmt(t.n)}</em>` : ''}</span><small>${esc(t.nm)}</small><small class="cfofp">${fmt(t.p)} ${T('Or', 'Gold')}</small></button>`;
    const all = [...gear, ...pot, ...gem];
    return `<div class="grhd">${ic('package', 22)}<h2>${T('Coffre plein', 'Chest full')}</h2></div>
      <div class="cfnew"><span class="cfp">${o.pic}</span><div><b>${esc(o.nm)}</b>${o.it ? ofFx(o.it) : o.key !== 'g' ? `<small>${esc(stkFx(o.key))}</small>` : ''}<small class="cfwhy">${T('Pour le prendre, vends un objet de ton Coffre (une pile : sa dernière case). Sinon il reste ici et il est perdu.', 'To take it, sell an item from your Chest (a stack: its last slot). Otherwise it stays here and is lost.')}</small></div></div>
      <p class="small muted grp0">${T(`Place : ${sp.used}/${sp.cap} cases`, `Space: ${sp.used}/${sp.cap} slots`)}${OFR.length > 1 ? T(` · encore ${OFR.length - 1} objet${OFR.length > 2 ? 's' : ''} après celui-ci`, ` · ${OFR.length - 1} more item${OFR.length > 2 ? 's' : ''} after this one`) : ''}</p>
      <div id="cfofs">${all.length ? ofSelHtml(all.find(t => t.k === OFS)) : ''}</div>
      <div class="cfg cfofg">${all.map(tile).join('') || `<p class="small muted">${T('Rien à vendre : tout est porté ou verrouillé.', 'Nothing to sell: everything is worn or locked.')}</p>`}</div>
      <button class="btn block" style="margin-top:10px" data-act="gr-ofno">${T('Le laisser ici', 'Leave it here')}</button>`;
  }
  function ofShow() {
    if (!OFR.length) return; if (ofBusy()) { ofKick(1500); return; }
    if (fits(OFR[0].key, OFR[0].n || 1)) { const o = OFR.shift(); o.add(); save(); ofKick(300); return; }
    OFS = ''; css(); const m = modal(ofBody(), {id: 'cfofr', onclose: () => ofKick(1500)}); m.addEventListener('click', e => { if (e.target === m) e.stopImmediatePropagation(); }, true);
  }
  const ofRe = () => { const sh = document.getElementById('cfofr'); if (sh) { sh.innerHTML = ofBody(); try { iconize(sh); } catch (e) {} } };
  function ofNext() { const sh = document.getElementById('cfofr'); if (sh) closeModal(); RC = {}; try { refresh(); } catch (e) {} if (OFR.length) ofKick(400); }
  /* Vend un objet (ou la dernière case d'une pile) pour faire de la place ; si le butin rentre, il est rangé */
  function ofSell(key) {
    const t = key[0], k = key.slice(2); let gold = 0;
    if (t === 'g') { const x = V2.itemsOf(S).find(y => y.id === k); if (!x || isWorn(k) || x.it.lk) return; gold = V2.sellValue(x.it); if (!V2.removeItem(S, k)) return; }
    else { const n = keyHave(key), q = n % STACK || STACK; if (!n) return;
      if (t === 'p') { gold = q * (V2.POT_SELL[k] || 0); potTake(k, q); } else { const g = V2.gemParse(k); if (!g) return; gold = q * V2.GEM_SELL[g.r]; I()['rune_' + k] = n - q; } }
    OFS = ''; if (gold) goldAdd(null, gold); RC = {};
    const o = OFR[0]; if (o && fits(o.key, o.n || 1)) { OFR.shift(); o.add(); save(); toast(T(`+${gold} Or · ${o.nm} rangé dans ton Coffre`, `+${gold} Gold · ${o.nm} stored in your Chest`)); ofNext(); return; }
    save(); toast(T(`+${gold} Or`, `+${gold} Gold`)); ofRe();
  }
  function chestBody() {
    const n = V2.itemsOf(S).length, G = cfGroups(), P = CF.pick, F = V2.fx(S), R = P ? cfSum() : null;
    const tabs = CF_TABS.filter(([k]) => !(P && k === 'mat')).map(([k, i, t]) => `<button class="${CF.tab === k ? 'on' : ''}" role="tab" aria-selected="${CF.tab === k}" data-act="gr-cftab" data-k="${k}">${ic(i, 14)} ${T(...t)}</button>`).join('');
    const body = G.length ? G.map(([t, L]) => `<h3 class="cfh">${t}</h3><div class="cfg">${L.join('')}</div>`).join('') : `<p class="small muted grp0" style="padding:18px 0;text-align:center">${T('Rien ici pour l’instant. Le Donjon, le raid, les coffres et les bâtiments du Village remplissent ton Coffre.', 'Nothing here yet. The Dungeon, the raid, chests and the Village buildings fill your Chest.')}</p>`;
    const sp = space(), top = `<div class="cftop"><span class="small${sp.free <= 0 ? ' cffull' : ' muted'}">${T(`Place : ${sp.used}/${sp.cap} cases`, `Space: ${sp.used}/${sp.cap} slots`)}${sp.free <= 0 ? T(' · plein', ' · full') : ''}<small class="cfhow">${T('1 case = 1 objet, ou une pile de 8 potions ou Gemmes · la Maison donne 10 cases par niveau, les coffres du sous-sol en ajoutent', '1 slot = 1 item, or a stack of 8 potions or Gems · the House gives 10 slots per level, cellar chests add more')}</small></span><button class="btn sm${P ? '' : ' primary'}" data-act="gr-cfpick">${P ? T('Annuler', 'Cancel') : `${ic('check', 14)} ${T('Choisir', 'Select')}`}</button></div>`;
    const foot = P ? `<div class="cfft"><div class="cfsum"><b>${R.n ? T(`${R.n} objet${R.n > 1 ? 's' : ''} choisi${R.n > 1 ? 's' : ''}`, `${R.n} item${R.n > 1 ? 's' : ''} selected`) : T('Touche les objets à vendre ou à détruire', 'Tap the items to sell or destroy')}</b><button class="btn sm" data-act="gr-cfcom">${T('+ Communs et Peu communs', '+ Common and Uncommon')}</button></div>
      ${(() => { const L = [...P].filter(([k]) => k[0] !== 'g' && stk(k).n > 1); return L.length ? `<div class="cfqs">${L.map(([k, q]) => `<div class="cfq"><span>${esc(stk(k).nm)}</span>${stepper(k, q, stk(k).n, 'gr-cfq')}</div>`).join('')}</div>` : ''; })()}
      <div class="cfbt"><button class="btn${R.n ? ' primary' : ''}" data-act="gr-cfsell" ${R.n ? '' : 'disabled'}>${ic('coins', 15)} ${T('Vendre', 'Sell')}${R.n ? ` · ${fmt(R.gold)} ${T('Or', 'Gold')}` : ''}</button><button class="btn" data-act="gr-cfrecy" ${R.gear.length && F.recycle ? '' : 'disabled'}>${ic(F.recycle ? 'recycle' : 'lock', 15)} ${T('Détruire', 'Destroy')}${R.gear.length && F.recycle ? ` (${R.gear.length})` : ''}</button></div>
      <small class="muted">${!F.recycle ? T('Détruire rend des matériaux : s’ouvre avec la Forge niveau 2.', 'Destroying gives back materials: opens with the Forge at level 2.') : R.gear.length ? T(`Détruire rend ${matTxt(R.mats)}.`, `Destroying gives back ${matTxt(R.mats)}.`) + (R.pots.length || R.gems.length ? T(' Les potions et les Gemmes se vendent seulement.', ' Potions and Gems can only be sold.') : '') : T('Détruire fonctionne seulement sur l’équipement, contre des matériaux.', 'Destroying only works on gear, for materials.')}</small></div>` : '';
    return `${top}<div class="grtabs cftabs" role="tablist">${tabs}</div>${body}${foot}`;
  }
  /* Contenu du poste Coffre (village.js) ; un Coffre qu'on vient d'ouvrir n'est jamais en mode Choisir */
  function chest() { css(); if (!document.getElementById('cfbox')) { CF.pick = null; CF.tab = 'all'; } return `<div id="cfbox">${chestBody()}</div>`; }
  function chestRe() { const b = document.getElementById('cfbox'); if (b) { b.innerHTML = chestBody(); try { iconize(b); } catch (e) {} } }
  /* Ce que fait une potion ou une Gemme, en une phrase (fiche et fenêtre « Coffre plein ») */
  function stkFx(key) {
    const k = key.slice(2), g = key[0] === 'r' ? V2.gemParse(k) : null;
    return g ? T('Sertie sur ton arme : +1 à la puissance de ta carte d’arme dans le Puits (+2 si elle est Rare ou mieux, 3 au plus). Se sertit à l’Atelier des Gemmes.', 'Set on your weapon: +1 power to your weapon card in the Well (+2 if Rare or better, 3 at most). Set it at the Gem Workshop.') : potDs(k);
  }
  /* Fiche d'une potion ou d'une Gemme : effet, utiliser, vendre */
  function stackHtml(key) {
    const t = key[0], k = key.slice(2), g = t === 'r' ? V2.gemParse(k) : null, n = t === 'r' ? (g ? V2.gemCount(S, g.k, g.r) : 0) : potHave(k), p = t === 'r' ? V2.GEM_SELL[g && g.r] : V2.POT_SELL[k];
    if (!n) return '';
    const q = CF.q = Math.max(1, Math.min(n, CF.q | 0));
    const on = t === 'p' && (k === 'force' ? forceOn() : INV[k] ? invOn(k) : false), use = t === 'p' && (k === 'force' || (INV[k] && !['dsoin', 'gsoin', 'soil'].includes(k)));
    const fx = stkFx(key);
    const auto = t === 'p' && POT[k] ? T('Elle se choisit au moment de lancer le dé d’un coffre de séance.', 'You pick it when rolling the die of a workout chest.') : '';
    return `<div class="grhd">${g ? gemArt(g.k, 48, g.r) : potIm(k, 48)}<h2>${esc(g ? T(...V2.RUNES[g.k].n) : potNm(k))} <small class="muted">×${n}</small></h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
      ${g ? `<p class="grp0">${gemTag(g.r)}</p>` : ''}<p>${esc(fx)}</p>${t === 'p' && V2.MIXES.some(m => m.from.includes(k)) ? `<p class="small muted grp0">${T('Se fusionne à l’Alambic de l’Alchimiste.', 'Can be fused at the Alchemist’s Alembic.')}</p>` : ''}${auto ? `<p class="small muted grp0">${auto}</p>` : ''}
      <div class="grbtns">${on ? `<button class="btn" disabled>${T('Déjà actif', 'Already active')}</button>` : use ? `<button class="btn primary" data-act="${k === 'force' ? 'force-drink' : 'inv-use'}" data-id="${k}">${T('Utiliser', 'Use')}</button>` : ''}
        ${p ? `${n > 1 ? `<div class="cfq"><span>${T('Combien en vendre?', 'How many to sell?')}</span>${stepper(key, q, n, 'gr-cfsq')}</div>` : ''}<button class="btn" data-act="gr-cfs1" data-k="${esc(key)}" data-n="${q}">${ic('coins', 14)} ${T(`Vendre ${q} · ${q * p} Or`, `Sell ${q} · ${q * p} Gold`)}</button>` : ''}</div>`;
  }
  /* Après une utilisation ou une vente : fiche et Coffre à jour ; plus rien en stock, la fiche se ferme */
  function stackRe(only) {
    const el = document.getElementById('gearcf'); if (el) { const h = stackHtml(el.dataset.k || ''); if (h) { el.innerHTML = h; try { iconize(el); } catch (e) {} } else { const t = modals[modals.length - 1]; if (t && t.contains(el)) closeModal(); } }
    if (!only && document.getElementById('cfbox')) refresh();
  }
  function cfTap(key) {
    const t = key[0], k = key.slice(2);
    if (CF.pick && t !== 'm') {
      if (t === 'g') { const x = items().find(y => y.id === k), why = x ? cfHeld(x) : ''; if (!x) return; if (why) { toast(why); return; } }
      if (CF.pick.has(key)) CF.pick.delete(key); else CF.pick.set(key, 1);
      chestRe(); return;
    }
    if (t === 'g') { sheet(k); return; }
    if (t === 'm') { if (k !== 'key') { Village.resInfo(k); return; }
      modal(`<div class="grhd">${ic('key', 22)}<h2>${T('Clés du Donjon', 'Dungeon Keys')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div><p>${T('Une Clé ouvre une descente au Donjon. Tu en gagnes une par séance.', 'One Key opens a Dungeon run. You earn one per workout.')}</p>`); return; }
    CF.q = 1; const h = stackHtml(key); if (h) { modal(h, {id: 'gearcf'}); document.getElementById('gearcf').dataset.k = key; }
  }
  const cfWarn = R => (R.rare ? T(`\nAttention : ${R.rare} objet${R.rare > 1 ? 's' : ''} Épique${R.rare > 1 ? 's' : ''} ou mieux.`, `\nCareful: ${R.rare} Epic or better item${R.rare > 1 ? 's' : ''}.`) : '') + (R.set ? T('\nLes Gemmes serties dessus sont perdues.', '\nThe Gems set on them are lost.') : '');

  /* Choix rapide d'une arme : butin et Arsenal */
  function act(a, b) {
    const id = b.dataset.id, E = I().equipped;
    switch (a) {
      case 'gr-open': open(b.dataset.slot || ''); break;
      case 'gr-tab': tab = b.dataset.gt || 'all'; if (document.getElementById('gear')) refresh(); else open(tab); break;
      case 'gr-item': sheet(id); break;
      case 'gr-arsenal': closeAll(); go('shadows'); break; /* Phase 3.0 : les trophées de records */
      case 'gr-on': {
        const slot = b.dataset.slot; if (!SLOTS.includes(slot) || !exists(id)) break;
        E[slot] = id; save(); RC = {}; closeSheet(); refresh(); toast(T('Équipé', 'Equipped')); break;
      }
      case 'gr-ofpick': { const g = document.querySelector('#cfofr .cfofg'), y = g ? g.scrollTop : 0; OFS = OFS === b.dataset.k ? '' : b.dataset.k || ''; ofRe(); const n = document.querySelector('#cfofr .cfofg'), d = document.getElementById('cfofs'); if (n) n.scrollTop = y; if (d && OFS) d.scrollIntoView({block: 'nearest'}); break; }
      case 'gr-ofsell': ofSell(b.dataset.k || ''); break;
      case 'gr-ofno': { const o = OFR.shift(); if (o) toast(T(`${o.nm} laissé sur place`, `${o.nm} left behind`)); ofNext(); break; }
      case 'gr-off': { const slot = b.dataset.slot; if (!SLOTS.includes(slot)) break; if (E[slot] && !fits('g')) { toast(fullTxt()); break; } E[slot] = ''; save(); RC = {}; closeSheet(); refresh(); toast(T('Retiré', 'Removed')); break; }
      case 'gr-up': {
        const x = items().find(y => y.id === id); if (!x) break;
        const F = V2.fx(S), lv = +x.it.lv || 0, c = V2.upCost(lv, F.forgeDisc);
        if (lv >= Math.min(10, F.forgeCap) || !Object.entries(c).every(([k, n]) => (k === 'gold' ? goldN() : matN(k)) >= n)) break;
        S.gold = goldN() - c.gold; matAdd('ore', -c.ore); x.it.lv = lv + 1; save(); RC = {};
        try { sfx('hammer'); } catch (e) {}
        const el = document.getElementById('gearit'); if (el) { el.innerHTML = sheetHtml(id); try { iconize(el); } catch (e) {} }
        refresh(); toast(fullName(x.it)); break;
      }
      case 'gr-sell': {
        const x = items().find(y => y.id === id); if (!x || isWorn(id) || x.it.lk) break;
        const g = V2.sellValue(x.it);
        const gl = (x.it.runes || []).length ? T(' Ses Gemmes serties sont perdues.', ' Its set Gems are lost.') : '';
        if (!ask(T(`Vendre ${fullName(x.it)} pour ${g} Or?${gl}`, `Sell ${fullName(x.it)} for ${g} Gold?${gl}`))) break;
        if (!V2.removeItem(S, id)) break;
        goldAdd(null, g); save(); RC = {}; closeSheet(); refresh(); toast(T(`+${g} Or`, `+${g} Gold`)); break;
      }
      case 'gr-lock': { const x = items().find(y => y.id === id); if (!x) break; if (x.it.lk) delete x.it.lk; else x.it.lk = 1; save();
        const el = document.getElementById('gearit'); if (el) { el.innerHTML = sheetHtml(id); try { iconize(el); } catch (e) {} } refresh(); toast(x.it.lk ? T('Verrouillé', 'Locked') : T('Déverrouillé', 'Unlocked')); break; }
      /* 12.123.0 : Coffre de la Maison */
      case 'gr-cf': cfTap(b.dataset.k || ''); break;
      case 'gr-cftab': CF.tab = CF_TABS.some(t => t[0] === b.dataset.k) ? b.dataset.k : 'all'; chestRe(); break;
      case 'gr-cfpick': CF.pick = CF.pick ? null : new Map(); if (CF.pick && CF.tab === 'mat') CF.tab = 'all'; chestRe(); break;
      case 'gr-cfcom': { const L = items().filter(x => rarOf(x.it) <= 1 && !cfHeld(x)); if (!CF.pick) break; if (!L.length) { toast(T('Aucun objet Commun ou Peu commun libre.', 'No free Common or Uncommon item.')); break; } L.forEach(x => CF.pick.set('g:' + x.id, 1)); if (!['all', 'gear'].includes(CF.tab)) CF.tab = 'gear'; chestRe(); break; }
      case 'gr-cfq': { const key = b.dataset.k || ''; if (!CF.pick || !CF.pick.has(key)) break; CF.pick.set(key, stepTo(CF.pick.get(key), stk(key).n, +b.dataset.d)); const y = (document.querySelector('.cfqs') || {}).scrollTop; chestRe(); const z = document.querySelector('.cfqs'); if (z) z.scrollTop = y; break; }
      case 'gr-cfsq': CF.q = stepTo(CF.q, stk(b.dataset.k || '').n, +b.dataset.d); stackRe(1); break;
      case 'gr-cfs1': { const key = b.dataset.k || '', t = key[0], k = key.slice(2), g = t === 'r' ? V2.gemParse(k) : null, have = t === 'r' ? (g ? V2.gemCount(S, g.k, g.r) : 0) : potHave(k), n = Math.min(have, Math.max(1, +b.dataset.n || 1)), p = g ? V2.GEM_SELL[g.r] : t === 'p' ? V2.POT_SELL[k] : 0;
        if (!n || !p) break; const nm = g ? gemName(g.k, g.r) : potNm(k);
        if (!ask(T(`Vendre ${n} × ${nm} pour ${n * p} Or?`, `Sell ${n} × ${nm} for ${n * p} Gold?`))) break;
        if (g) I()['rune_' + k] = have - n; else potTake(k, n);
        goldAdd(null, n * p); save(); CF.q = 1; stackRe(); toast(T(`+${n * p} Or`, `+${n * p} Gold`)); break; }
      case 'gr-cfsell': { const R = cfSum(); if (!R.n) break;
        if (!ask(T(`Vendre ${R.n} objet${R.n > 1 ? 's' : ''} pour ${R.gold} Or?`, `Sell ${R.n} item${R.n > 1 ? 's' : ''} for ${R.gold} Gold?`) + cfWarn(R))) break;
        let gold = 0; R.gear.forEach(x => { if (V2.removeItem(S, x.id)) gold += V2.sellValue(x.it); });
        R.pots.forEach(([k, n]) => { potTake(k, n); gold += n * V2.POT_SELL[k]; }); R.gems.forEach(([k, n]) => { I()['rune_' + k] = Math.max(0, (+I()['rune_' + k] || 0) - n); gold += n * V2.GEM_SELL[V2.gemParse(k).r]; });
        goldAdd(null, gold); save(); RC = {}; CF.pick = null; refresh(); toast(T(`+${gold} Or`, `+${gold} Gold`)); break; }
      case 'gr-cfrecy': { const R = cfSum(), F = V2.fx(S); if (!R.gear.length || !F.recycle) break;
        if (!ask(T(`Détruire ${R.gear.length} équipement${R.gear.length > 1 ? 's' : ''} contre ${matTxt(R.mats)}?`, `Destroy ${R.gear.length} gear item${R.gear.length > 1 ? 's' : ''} for ${matTxt(R.mats)}?`) + cfWarn(R))) break;
        const got = {}; R.gear.forEach(x => { if (V2.removeItem(S, x.id)) for (const [m, n] of Object.entries(V2.recycleMats(x.it, F.recycle))) got[m] = (got[m] || 0) + n; });
        for (const [m, n] of Object.entries(got)) matAdd(m, n);
        save(); RC = {}; CF.pick = null; refresh(); toast(`+${matTxt(got)}`); break; }
      case 'gr-recy': {
        const x = items().find(y => y.id === id), F = V2.fx(S); if (!x || isWorn(id) || x.it.lk || !F.recycle) break;
        const m = V2.recycleMats(x.it, F.recycle), txt = Object.entries(m).map(([k, n]) => `${n} ${matName(k, n)}`).join(', ');
        const gl = (x.it.runes || []).length ? T(' Ses Gemmes serties sont perdues.', ' Its set Gems are lost.') : '';
        if (!txt || !ask(T(`Détruire ${fullName(x.it)} contre ${txt}?${gl}`, `Destroy ${fullName(x.it)} for ${txt}?${gl}`))) break;
        if (!V2.removeItem(S, id)) break;
        for (const [k, n] of Object.entries(m)) matAdd(k, n);
        save(); RC = {}; closeSheet(); refresh(); toast(`+${txt}`); break;
      }
    }
  }
  let done = false;
  function css() {
    if (done) return; done = true;
    const st = document.createElement('style');
    st.textContent = `.grhd{display:flex;align-items:center;gap:10px;margin-bottom:8px}.grhd h2{margin:0;flex:1;font-size:19px}
.grsec{margin-top:12px}.grsec h3{margin:0 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.grrow{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #ffffff10}.grrow:last-child{border-bottom:0}
.grrt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.grrt b{font-size:14px;line-height:1.25}.grrt small{font-size:12px;color:var(--muted);line-height:1.3}
.grart{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--rc) 30%,#1b1f27),#12151b);border:1.5px solid var(--rc);color:var(--rc);box-shadow:0 0 0 1px #0006 inset}
.grart.pic img{width:86%;height:86%;object-fit:contain;filter:drop-shadow(0 2px 3px #000a)}
.grart.r4{box-shadow:0 0 10px color-mix(in srgb,var(--rc) 55%,transparent)}.grart.r3{box-shadow:0 0 6px color-mix(in srgb,var(--rc) 40%,transparent)}
.grart.gremp{--rc:#4b5563;border-style:dashed;color:#6b7280;background:#12151b}
.grart b{position:absolute;right:-4px;bottom:-4px;font-size:10px;padding:0 4px;border-radius:6px;background:#0b0d11;color:#f5f5f4;border:1px solid var(--rc)}
.grtag{display:inline-block;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:999px;color:var(--rc);border:1px solid color-mix(in srgb,var(--rc) 60%,transparent);vertical-align:1px}
.gron{font-size:10.5px;color:var(--accent)}
.grtabs{display:flex;gap:4px;margin-bottom:6px;overflow-x:auto;scrollbar-width:none}.grtabs button{border:1px solid #ffffff1f;background:none;color:inherit;border-radius:999px;padding:5px 11px;font-size:12.5px;white-space:nowrap}.grtabs button.on{background:var(--accent);color:#111;border-color:transparent;font-weight:700}
.grp0{margin:4px 0}.grload{--lc:#a3e635;margin:0 0 10px;padding:10px 12px;border-radius:12px;background:#ffffff07;border:1px solid color-mix(in srgb,var(--lc) 35%,transparent);display:flex;flex-direction:column;gap:5px}.grlt{display:flex;justify-content:space-between;gap:8px;font-size:14px}.grlt b{color:var(--lc)}.grlt span{color:var(--muted);font-size:12.5px;font-variant-numeric:tabular-nums}.grlbar{position:relative;height:6px;border-radius:99px;background:#ffffff14;overflow:hidden}.grlbar i{position:absolute;inset:0 auto 0 0;background:var(--lc);border-radius:99px}.grlbar s{position:absolute;top:0;bottom:0;width:2px;background:#0008}.grload small{font-size:12.5px;line-height:1.35}.grload .grlhelp{color:var(--muted);font-size:11.5px}.grlnext b{color:var(--lc)}.grcut{--rc:#f472b6}.grpart.grcu{background:#f472b612;border:1px solid #f472b640}.grcu .grmal{color:#fb7185}.grcu em{font-size:11.5px;font-style:normal;color:var(--muted)}.grparts{display:flex;flex-direction:column;gap:6px;margin:4px 0 8px}.grpart{display:flex;flex-direction:column;gap:1px;padding:6px 10px;border-radius:10px;background:#ffffff07}.grpart small{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}.grpart span{font-size:13px;line-height:1.35}.grfx{margin:8px 0;padding-left:18px;font-size:13.5px;line-height:1.45}.grcmp{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:10px;background:#ffffff08;margin:6px 0}
.cftop{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}.cffull{color:var(--warm)}.cfhow{display:block;font-size:11px;opacity:.75;margin-top:2px}
.cfnew{display:flex;align-items:center;gap:12px;padding:10px;margin:4px 0 8px;border:1.5px solid var(--accent);border-radius:14px;background:#ffffff08}.cfnew .cfp{width:60px;flex:none}.cfnew small{display:block;margin-top:3px;opacity:.85;font-size:12px;line-height:1.3}.cffx{margin:4px 0!important}.cfnew .cfworn,.cfnew .cfwhy{opacity:.7;margin-top:5px}.cfnew{align-items:flex-start}.cfnew>div{min-width:0;flex:1}.cfsel{border-color:var(--line);margin-bottom:6px}.cfhint{margin:0 0 8px!important;color:var(--accent)}#cfofs{margin-bottom:10px}.cfofg{max-height:48vh;overflow:auto;padding:2px}.cfofp{color:var(--accent);font-weight:700}.cftabs button{display:inline-flex;align-items:center;gap:5px;min-height:36px}
.cfh{margin:12px 0 6px;font-size:13px;color:var(--muted)}.cfg{display:grid;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));gap:10px 8px}
.cfi{min-width:0;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:4px;-webkit-tap-highlight-color:transparent}.cfi small{font-size:11px;line-height:1.2;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cfp{position:relative;display:block;width:100%}.cfp .grart{width:100%!important;height:auto!important;aspect-ratio:1}.cfp .grart>b{right:3px;bottom:3px;font-size:11px}.cfp em{position:absolute;right:4px;bottom:4px;font:700 11.5px system-ui,sans-serif;padding:1px 5px;border-radius:7px;background:#0b0d11d9;color:#f5f5f4}
.cfm{position:absolute;left:4px;top:4px;display:flex;gap:3px;padding:2px 4px;border-radius:7px;background:#0b0d11d9;color:#f1e2c2}.cfck{position:absolute;right:4px;top:4px;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--accent);color:#111}
.cfi.on .grart{outline:2.5px solid var(--accent);outline-offset:1px}.cfi.off{opacity:.38}.cfi:active .cfp{transform:scale(.96)}
/* 12.123.2 : hauteur fixe, quel que soit l'onglet ; la barre de vente reste collée en bas */
#vlst:has(#cfbox){height:92vh;height:92dvh;display:flex;flex-direction:column}#vlst:has(#cfbox)>*{flex:none}#vlst:has(#cfbox)>.vlin,#cfbox{flex:1 0 auto;display:flex;flex-direction:column}#cfbox>*{flex:none}#cfbox>.cfft{margin-top:auto}.cfg:last-of-type{margin-bottom:14px}
.cfqs{display:flex;flex-direction:column;gap:6px;max-height:132px;overflow-y:auto}.cfq{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13.5px}.cfq>span:first-child{min-width:0}.cfst{flex:none;display:inline-flex;align-items:center;gap:6px}.cfst .btn{min-width:40px;min-height:40px;padding:0 10px;justify-content:center;font-size:16px}.cfst .btn:last-child{font-size:13px}.cfst b{min-width:38px;text-align:center;font-size:16px;font-variant-numeric:tabular-nums}.cfst b small{font-size:12px;font-weight:500;color:var(--muted)}
.cfft{position:sticky;bottom:calc(-16px - env(safe-area-inset-bottom));z-index:3;margin:14px -16px calc(-16px - env(safe-area-inset-bottom));padding:10px 16px calc(14px + env(safe-area-inset-bottom));background:#1d1610;border-top:1px solid #c9a86a55;display:flex;flex-direction:column;gap:8px}.cfft>small{font-size:12px;line-height:1.35}.cfsum{display:flex;align-items:center;justify-content:space-between;gap:8px}.cfsum b{font-size:13.5px}.cfsum .btn{flex:none}.cfbt{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cfbt .btn{justify-content:center}
.grbtns{display:flex;flex-direction:column;gap:8px;margin-top:10px}.grbtns .btn{justify-content:center}`;
    document.head.appendChild(st);
  }
  return {puits, STACK, space, fits, take, fullTxt, SLOTS, gemName, gemTag, giveGem, load, loadName, LOAD_FX, LOAD_NUM, refresh, name, fullName, art, gemArt, tag, rarName, rarCol, rarOf, fxLines, fxUp, fxText, typeLine, eqLoot, worn, items, isWorn, nameOfId, exists, give, dungeon, raid, open, sheet, act, css, chest, stackRe};
})();
