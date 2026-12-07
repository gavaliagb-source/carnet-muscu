/* Donjon roguelite : journal de run exportable (bêta, pour régler l'équilibrage).
   Module pur et léger : on ne note qu'aux moments clés (une action jouée, une fin de combat, un achat), jamais à chaque image.
   Le journal vit dans run.log : quelques compteurs et une ligne par combat. */
const RogueLog = (() => {
  /* Effets notables comptés pendant un combat : nom de l'événement du moteur -> nom dans le journal */
  const FX = {petrify: 'petrifications', distort: 'melangesBarre', freeze: 'gels', chill: 'engourdissements', temper: 'trempes', siphon: 'siphons', sap: 'sapes', poison: 'poisons', drain: 'drains', break: 'brisures', stunned: 'etourdissements', phenix: 'phenix', perfectParry: 'paradesParfaites', potion: 'potions', cure: 'soins', force: 'relancesForcees', sabotage: 'sabotages', burn: 'brulures', shatter: 'verresBrises', recoil: 'reculsBerserk', steel: 'bonusAcier'};
  const MAX_FIGHTS = 80, MAX_ROWS = 160;
  /* v12.14 : journal d'équilibrage. HEAD premières lignes gardées, le reste tourne (le dernier combat est toujours là) ; les totaux de run, eux, comptent tout. */
  const HEAD = 56, MAX_SHOPS = 40, MAX_SEEN = 24, FORMAT = 2;
  /* PV payés par le joueur lui-même : événement du moteur -> nom dans le journal */
  const COSTS = {force: 'relanceForcee', titan: 'titan', recoil: 'recul', scorch: 'brasier'};
  /* Étapes de calcul qui ne sont pas des Runes */
  const EXTRA = {chain: '(emballement)', rage: '(potion de rage)'};
  const num = x => Number.isFinite(x) ? Math.round(x) : 0;
  const add = (o, k, n) => { o[k] = (o[k] || 0) + n; return o; };
  const blank = () => ({combats: 0, victoires: 0, tours: 0, inflige: 0, parts: {}, subis: {}, couts: {}, runes: {}, base: 0, soins: 0, lancers: 0, relances: 0, crits: 0});
  const fresh = () => ({eco: {depense: 0, achats: 0, relances: 0, epurations: 0, ventes: 0, evenements: 0, ventesOr: 0, evenementsOr: 0, depart: 0}, fights: [], path: [], gets: [], have: null, cur: null, shops: [], picks: [], sum: blank(), cut: 0});
  const ensure = run => {
    if (!run.log || !run.log.eco || !Array.isArray(run.log.fights)) run.log = fresh();
    const l = run.log; l.path = l.path || []; l.gets = l.gets || []; l.shops = l.shops || []; l.picks = l.picks || []; l.sum = l.sum || blank(); l.cut = l.cut || 0;
    for (const k of ['ventesOr', 'evenementsOr', 'depart']) l.eco[k] = l.eco[k] || 0;
    return l;
  };
  /* Chemin : une case par salle visitée */
  function visit(log, floor, type) { if (log.path.length < MAX_ROWS) log.path.push({etage: floor, salle: type}); return log; }
  /* Acquisitions : on compare ce que le joueur possède à la dernière photo, et on note ce qui est nouveau avec son étage */
  function sync(log, floor, runes, relics) {
    const now = {r: (runes || []).slice().sort(), l: (relics || []).slice().sort()};
    if (log.have) for (const [key, kind] of [['r', 'rune'], ['l', 'relique']]) {
      const old = log.have[key].slice();
      for (const id of now[key]) { const k = old.indexOf(id); if (k >= 0) old.splice(k, 1); else if (log.gets.length < MAX_ROWS) log.gets.push({etage: floor, type: kind, id}); }
    }
    log.have = now;
    return log;
  }

  /* Part de chaque Rune dans un total : steps = [{id, op, value, total}], le total court d'une étape à l'autre.
     On donne à chaque étape ce qu'elle a ajouté à sa place dans la barre, ramené au montant réellement appliqué. */
  function share(cur, steps, amount, base, key) {
    const list = steps || [];
    if (!list.length || !(amount > 0)) { if (key === 'd' && amount > 0) cur.base += amount; return; }
    const end = list[list.length - 1].total;
    let prev = base != null ? base : list[0].op === '+' ? list[0].total - list[0].value : list[0].value ? list[0].total / list[0].value : 0;
    const k = end > 0 && Number.isFinite(end) ? amount / end : 0;
    if (key === 'd') cur.base += Math.max(0, prev) * k;
    for (const st of list) {
      const id = EXTRA[st.id] || st.id, r = cur.runes[id] || (cur.runes[id] = {n: 0, d: 0, b: 0});
      r.n++;
      if (st.op !== 'crit') { r[key] += Math.max(0, st.total - prev) * k; prev = st.total; }
    }
  }
  /* Une action vient d'être jouée : on relève les PV de départ au premier appel, puis on compte tout ce que l'action a produit */
  function note(log, events, hpBefore, shield) {
    if (!log.cur) log.cur = {hp0: hpBefore, pris: 0, fx: {}, bmax: 0};
    const cur = log.cur;
    for (const k of ['src', 'cout', 'parts', 'runes', 'hex', 'gold']) cur[k] = cur[k] || {};
    for (const k of ['abs', 'dmg', 'base', 'lancers', 'relances', 'crits', 'soin', 'tour', 'pire', 'maxLancer', 'lancer']) cur[k] = cur[k] || 0;
    cur.pot = cur.pot || [];
    if (shield > (cur.bmax || 0)) cur.bmax = shield;
    const lose = (n, src) => { cur.tour += n; if (cur.tour > cur.pire) cur.pire = cur.tour; if (n > 0) cur.last = {source: src, degats: n}; };
    const deal = (n, part) => { cur.dmg += n; add(cur.parts, part, n); cur.lancer += n; if (cur.lancer > cur.maxLancer) cur.maxLancer = cur.lancer; };
    for (const e of events || []) {
      if (e.t === 'hurt') { const n = e.loss || 0; cur.pris += n; cur.abs += e.absorbed || 0; if (n) add(cur.src, e.source || 'attaque', n); lose(n, e.source || 'attaque'); }
      else if (e.t === 'hit') { const n = e.dmg || 0; deal(n, e.action || 'basic'); if (e.crit) cur.crits++; share(cur, e.steps, n, e.base, 'd'); }
      else if (e.t === 'poisonTick') deal(e.dmg || 0, 'poison');
      else if (e.t === 'bleedTick') { deal(e.dmg || 0, 'saignement'); cur.soin += e.heal || 0; }
      else if (e.t === 'shield') share(cur, e.steps, e.amount || 0, null, 'b');
      else if (e.t === 'heal') cur.soin += e.amount || 0;
      else if (e.t === 'volley') { cur.lancers++; cur.lancer = 0; }
      else if (e.t === 'roll' && !e.first) cur.relances++;
      else if (e.t === 'turn') cur.tour = 0;
      else if (e.t === 'gold') add(cur.gold, e.back ? 'repris' : e.seal ? 'sceau' : 'combat', e.amount || 0);
      else if (e.t === 'curse') { add(cur.hex, e.id, 1); if (e.cost) { add(cur.cout, e.id, e.cost); lose(e.cost, e.id); } }
      if (COSTS[e.t] && e.cost) { add(cur.cout, COSTS[e.t], e.cost); lose(e.cost, COSTS[e.t]); }
      if (e.t === 'potion' && e.id && cur.pot.length < 12) cur.pot.push(e.id);
      if (FX[e.t]) cur.fx[FX[e.t]] = (cur.fx[FX[e.t]] || 0) + 1;
    }
    return log;
  }
  const round = o => Object.fromEntries(Object.entries(o).map(([k, n]) => [k, num(n)]).filter(([, n]) => n));
  const runeStats = o => Object.fromEntries(Object.entries(o).map(([id, r]) => [id, {n: r.n, ...(num(r.d) ? {degats: num(r.d)} : {}), ...(num(r.b) ? {bouclier: num(r.b)} : {})}]));
  /* Fin de combat (ou abandon en plein combat) : une ligne compacte.
     info = {floor, name, id, type, turns, hp, maxHp, maxHit, enemyMaxHp, enemyHp, gold, goldBefore, combos, result, curses[], affix, cycle, bar[]} */
  function fight(log, info) {
    const cur = log.cur || {hp0: info.hp, pris: 0, fx: {}};
    const row = {etage: info.floor, ennemi: info.name, id: info.id, type: info.type, tours: info.turns, pvAvant: cur.hp0, pvApres: Math.max(0, info.hp), pvMax: info.maxHp, degatsSubis: cur.pris, plusGrosCoup: num(info.maxHit || 0), issue: info.result};
    if (info.cycle) row.cycle = info.cycle;
    if ((info.curses || []).filter(Boolean).length) row.maledictions = info.curses.filter(Boolean);
    if (info.affix) row.affixe = info.affix;
    if (info.enemyMaxHp) row.pvEnnemi = num(info.enemyMaxHp);
    if (info.result !== 'victoire' && info.enemyHp > 0) row.pvEnnemiRestant = num(info.enemyHp);
    if (info.gold) row.or = info.gold;
    if (info.goldBefore != null) row.orAvant = info.goldBefore;
    if (cur.bmax) row.bouclierMax = cur.bmax;
    if (cur.dmg) { row.degatsInfliges = num(cur.dmg); row.parSource = round(cur.parts); if (cur.maxLancer) row.plusGrosLancer = num(cur.maxLancer); }
    if (cur.src && Object.keys(cur.src).length) row.subisParSource = round(cur.src);
    if (cur.abs) row.absorbe = num(cur.abs);
    if (cur.cout && Object.keys(cur.cout).length) row.pvPayes = round(cur.cout);
    if (cur.pire) row.pireTour = num(cur.pire);
    if (cur.soin) row.soins = num(cur.soin);
    if (cur.lancers) row.lancers = cur.lancers;
    if (cur.relances) row.relances = cur.relances;
    if (cur.crits) row.crits = cur.crits;
    if (cur.gold && Object.keys(cur.gold).length) row.orSources = round(cur.gold);
    if (cur.hex && Object.keys(cur.hex).length) row.effetsMalediction = {...cur.hex};
    if ((cur.pot || []).length) row.potionsBues = cur.pot.slice();
    if ((info.bar || []).length) row.barre = info.bar.slice();
    if (cur.runes && Object.keys(cur.runes).length) row.runes = runeStats(cur.runes);
    if (num(cur.base)) row.degatsDeBase = num(cur.base);
    if (info.result === 'defaite' && cur.last) row.coupFatal = cur.last;
    /* v11 : combinaisons de dés réalisées dans ce combat */
    if (info.combos && Object.keys(info.combos).length) row.combinaisons = {...info.combos};
    if (Object.keys(cur.fx).length) row.effets = cur.fx;
    /* Totaux de run : ils comptent tous les combats, même ceux que le plafond de lignes fait sortir */
    const s = log.sum || (log.sum = blank());
    s.combats++; if (info.result === 'victoire') s.victoires++;
    s.tours += info.turns || 0; s.inflige += cur.dmg || 0; s.base += cur.base || 0; s.soins += cur.soin || 0; s.lancers += cur.lancers || 0; s.relances += cur.relances || 0; s.crits += cur.crits || 0;
    for (const [k, n] of Object.entries(cur.parts || {})) add(s.parts, k, n);
    for (const [k, n] of Object.entries(cur.src || {})) add(s.subis, k, n);
    for (const [k, n] of Object.entries(cur.cout || {})) add(s.couts, k, n);
    for (const [id, r] of Object.entries(cur.runes || {})) { const t = s.runes[id] || (s.runes[id] = {n: 0, d: 0, b: 0, c: 0}); t.n += r.n; t.d += r.d; t.b += r.b; t.c++; }
    for (const id of new Set((info.bar || []).map(x => String(x).replace(/[+![].*$/, '')))) if (id && id !== '-') { const t = s.runes[id] || (s.runes[id] = {n: 0, d: 0, b: 0, c: 0}); t.p = (t.p || 0) + 1; }
    if (log.fights.length >= MAX_FIGHTS) { log.fights.splice(HEAD, 1); log.cut = (log.cut || 0) + 1; }
    log.fights.push(row);
    log.cur = null;
    return row;
  }
  /* Boutiques : ce qui a été proposé, ce qui a été pris, l'Or à l'entrée et à la sortie (taux de prise et prix) */
  const seen = it => ({id: it.id, prix: it.price, ...(it.ed ? {edition: it.ed} : {}), ...(it.et ? {eternelle: true} : {})});
  function shopOpen(log, floor, kind, shop, gold) {
    if (log.shops.length >= MAX_SHOPS) return log;
    const s = shop || {};
    log.shops.push({etage: floor, type: kind || 'boutique', orEntree: gold, runes: (s.items || []).slice(0, MAX_SEEN).map(seen), ...(s.relic ? {relique: {id: s.relic.id, prix: s.relic.price}} : {}), ...((s.potions || []).length ? {potions: s.potions.map(x => x.id)} : {}), achats: [], relances: 0});
    return log;
  }
  const shopNow = log => log.shops[log.shops.length - 1];
  function shopSee(log, shop) { const row = shopNow(log); if (row) { row.relances++; for (const it of (shop && shop.items) || []) if (row.runes.length < MAX_SEEN) row.runes.push(seen(it)); } return log; }
  function shopBuy(log, what) { const row = shopNow(log); if (row && row.achats.length < MAX_SEEN) row.achats.push(what); return log; }
  function shopEnd(log, gold) { const row = shopNow(log); if (row && row.orSortie == null) row.orSortie = gold; return log; }
  /* Choix du joueur hors boutique : récompense, événement, camp, relique de Boss */
  function pick(log, row) { if (log.picks.length < MAX_ROWS) log.picks.push(row); return log; }
  /* Dépense d'Or de run : kind = achat | relance | epuration | vente | evenement */
  function spend(log, kind, amount) {
    const e = log.eco, n = Math.max(0, Math.round(amount || 0));
    if (kind === 'vente') { e.ventes++; e.ventesOr += n; return log; }
    if (kind === 'gainEvenement') { e.evenementsOr += n; return log; }
    if (kind === 'depart') { e.depart = n; return log; }
    e.depense += n;
    if (kind === 'achat') e.achats++;
    else if (kind === 'relance') e.relances++;
    else if (kind === 'epuration') e.epurations++;
    else if (kind === 'evenement' && n) e.evenements++;
    return log;
  }
  const runeRow = r => ({id: r.id, ...(r.name ? {nom: r.name} : {}), ...(r.plus ? {plus: true} : {}), ...(r.ed ? {edition: r.ed} : {}), ...(r.n ? {compteur: r.n} : {}), ...(r.b ? {gravure: r.b} : {}), ...(r.et ? {eternelle: true} : {})});
  /* Document final. meta = {version, seed, biome, palier, deck, deckRunes, reason, boss, floor, top, infinite, test, goldTotal, gold, runes, relics, mastery, potions, date} */
  function build(meta, log) {
    const l = log && log.eco ? log : fresh(), e = l.eco;
    const type = meta.reason === 'lose' ? 'defaite' : meta.boss ? 'victoire' : meta.reason === 'running' ? 'en cours' : 'abandon';
    const s = l.sum || blank(), last = l.fights[l.fights.length - 1], dead = meta.reason === 'lose' && last && last.issue === 'defaite' ? last : null;
    /* Bilan des Runes : dégâts attribués, part du total, combats où elle était portée et combats où elle a agi */
    const runesBilan = Object.entries(s.runes || {}).map(([id, r]) => ({id, combatsPortee: r.p || 0, combatsActive: r.c || 0, declenchements: r.n || 0, degats: num(r.d), part: s.inflige > 0 ? Math.round(1000 * r.d / s.inflige) / 10 : 0, ...(num(r.b) ? {bouclier: num(r.b)} : {})})).sort((a, b) => b.degats - a.degats || b.declenchements - a.declenchements);
    /* Taux de prise : combien de fois chaque Rune a été proposée (boutique ou récompense) et prise */
    const offers = {}, offer = (id, k) => { if (!id) return; const o = offers[id] || (offers[id] = {vue: 0, prise: 0}); o[k]++; };
    for (const sh of l.shops || []) { for (const it of sh.runes || []) offer(it.id, 'vue'); for (const a of sh.achats || []) if (a.type === 'rune') offer(a.id, 'prise'); }
    for (const p of l.picks || []) if (p.type === 'recompense') { for (const id of p.offre || []) offer(id, 'vue'); if (p.choix !== 'or' && p.choix !== 'passe') offer(p.choix, 'prise'); }
    return {
      jeu: 'Runelift Donjon', format: FORMAT, version: meta.version, date: meta.date || '', seed: meta.seed || '', biome: meta.biome, palier: meta.palier || 1,
      deckDepart: {id: meta.deck, runes: meta.deckRunes || []},
      ...(meta.hero ? {heros: meta.hero} : {}),
      resultat: {type, fin: meta.reason, etageAtteint: meta.floor, etages: meta.top, bossVaincu: !!meta.boss, modeInfini: !!meta.infinite, cleDeTest: !!meta.test, combatsGagnes: Math.max(s.victoires || 0, l.fights.filter(f => f.issue === 'victoire').length), ...(meta.cycle ? {cycle: meta.cycle} : {}), ...(l.cut ? {combatsNonDetailles: l.cut} : {}),
        ...(dead ? {mort: {ennemi: dead.id, type: dead.type, etage: dead.etage, tours: dead.tours, ...(dead.maledictions ? {maledictions: dead.maledictions} : {}), ...(dead.affixe ? {affixe: dead.affixe} : {}), ...(dead.coupFatal ? {coupFatal: dead.coupFatal} : {}), ...(dead.pvEnnemiRestant ? {pvEnnemiRestant: dead.pvEnnemiRestant, pvEnnemi: dead.pvEnnemi} : {}), ...(dead.subisParSource ? {subisParSource: dead.subisParSource} : {}), ...(dead.pvPayes ? {pvPayes: dead.pvPayes} : {})}} : {})},
      economie: {orDepart: e.depart || 0, orGagne: meta.goldTotal || 0, orVentes: e.ventesOr || 0, orEvenements: e.evenementsOr || 0, orDepense: e.depense, orRestant: meta.gold || 0, achats: e.achats, relances: e.relances, epurations: e.epurations, ventes: e.ventes, evenementsPayants: e.evenements},
      bilan: {combats: s.combats, tours: s.tours, toursParCombat: s.combats ? Math.round(10 * s.tours / s.combats) / 10 : 0, degatsInfliges: num(s.inflige), parSource: round(s.parts || {}), degatsDeBase: num(s.base), degatsSubis: round(s.subis || {}), pvPayes: round(s.couts || {}), soins: num(s.soins), lancers: s.lancers, relances: s.relances, crits: s.crits},
      runes: runesBilan,
      offres: offers,
      chemin: l.path || [],
      combinaisons: l.fights.reduce((sum, f) => { for (const [id, n] of Object.entries(f.combinaisons || {})) sum[id] = (sum[id] || 0) + n; return sum; }, {}),
      combats: l.fights,
      boutiques: l.shops || [],
      choix: l.picks || [],
      acquisitions: l.gets || [],
      buildFinal: {runes: (meta.runes || []).filter(Boolean).map(runeRow), barre: (meta.runes || []).map(r => r ? r.id : null), reliques: meta.relics || [], maitrise: meta.mastery || {}, potions: (meta.potions || []).filter(Boolean),
        /* v11 : niveau de chaque combinaison (1 = de base) et les 6 faces de chacun des 5 dés */
        niveauxCombinaisons: Object.fromEntries(['paire', 'double', 'brelan', 'full', 'carre'].map(id => [id, 1 + ((meta.combos || {})[id] | 0)])), des: (meta.dice || []).map(d => d.slice()), materiaux: Array.from({length: 5}, (_, k) => (meta.mats || [])[k] || null),
        /* v12.14 : Matériau et Sceau de chaque face (null = face nue), Arcanes, Chartes et Brassage */
        ...(meta.fmats ? {facesMateriaux: meta.fmats.map(d => (d || []).slice())} : {}), ...(meta.fseals ? {facesSceaux: meta.fseals.map(d => (d || []).slice())} : {}), ...((meta.arcana || []).length ? {arcanes: meta.arcana.slice()} : {}), ...((meta.charters || []).length ? {chartes: meta.charters.slice()} : {}), ...(meta.brew ? {brassage: meta.brew} : {})}
    };
  }
  /* Version lisible, pour coller dans un message */
  function text(d) {
    const fx = f => f.effets ? ' | ' + Object.entries(f.effets).map(([k, n]) => `${k} ${n}`).join(', ') : '';
    const rune = r => (r.nom || r.id) + (r.plus ? '+' : '') + (r.edition ? ` [${r.edition}]` : '') + (r.compteur ? ` (${r.compteur})` : '');
    const kv = o => Object.entries(o || {}).map(([k, n]) => `${k} ${n}`).join(', ');
    const b = d.bilan, dead = d.resultat.mort;
    const m = Object.entries(d.buildFinal.maitrise).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join(', ');
    return [
      `RUNELIFT DONJON - journal de run (v${d.version})${d.date ? ' - ' + d.date : ''}`,
      `Seed ${d.seed || '-'} | Biome ${d.biome} | Palier ${d.palier} | Deck ${d.deckDepart.id} (${d.deckDepart.runes.join(', ') || '-'})`,
      `Resultat : ${d.resultat.type} (${d.resultat.fin}), etage ${d.resultat.etageAtteint}/${d.resultat.etages}${d.resultat.modeInfini ? ' +infini' : ''}, ${d.resultat.combatsGagnes} combats gagnes${d.resultat.cleDeTest ? ', cle de test' : ''}`,
      ...(dead ? [`Mort : ${dead.ennemi} [${dead.type}] etage ${dead.etage}, tour ${dead.tours}${dead.maledictions ? ', maledictions ' + dead.maledictions.join('+') : ''}${dead.affixe ? ', affixe ' + dead.affixe : ''}${dead.coupFatal ? `, coup fatal ${dead.coupFatal.source} ${dead.coupFatal.degats}` : ''}${dead.pvEnnemiRestant ? `, ennemi a ${dead.pvEnnemiRestant}/${dead.pvEnnemi} PV` : ''}${dead.pvPayes ? ' | PV payes : ' + kv(dead.pvPayes) : ''}`] : []),
      ...(d.heros ? [`Heros : ${kv(d.heros)}`] : []),
      `Chemin : ${(d.chemin || []).map(s => `${s.etage}:${s.salle}`).join(' > ') || '-'}`,
      `Economie : Or de depart ${d.economie.orDepart}, ventes ${d.economie.orVentes}, evenements ${d.economie.orEvenements}, gagne ${d.economie.orGagne}, depense ${d.economie.orDepense}, restant ${d.economie.orRestant} | achats ${d.economie.achats}, relances ${d.economie.relances}, epurations ${d.economie.epurations}, ventes ${d.economie.ventes}, evenements payants ${d.economie.evenementsPayants}`,
      ...(b && b.combats ? ['', 'BILAN', `${b.combats} combats, ${b.tours} tours (${b.toursParCombat} par combat) | inflige ${b.degatsInfliges} (${kv(b.parSource) || '-'}) | subis : ${kv(b.degatsSubis) || '-'} | PV payes : ${kv(b.pvPayes) || '-'} | soins ${b.soins} | lancers ${b.lancers}, relances ${b.relances}, crits ${b.crits}`,
        'RUNES (degats attribues, part du total, combats actifs/portes)',
        ...(d.runes || []).map(r => `  ${r.id} : ${r.degats} (${r.part} %)${r.bouclier ? ', bouclier ' + r.bouclier : ''}, ${r.declenchements} declenchements, ${r.combatsActive}/${r.combatsPortee} combats`),
        `  base (sans Rune) : ${b.degatsDeBase}`] : []),
      '', 'COMBATS',
      ...d.combats.map((f, k) => `${String(k + 1).padStart(2, ' ')}. Et.${f.etage} ${f.ennemi} [${f.type}] ${f.issue} | ${f.tours} tours | PV ${f.pvAvant} -> ${f.pvApres}/${f.pvMax} | subis ${f.degatsSubis} | max ${f.plusGrosCoup}${f.maledictions ? ' | maledictions ' + f.maledictions.join('+') : ''}${f.affixe ? ' | affixe ' + f.affixe : ''}${f.degatsInfliges ? ' | inflige ' + f.degatsInfliges : ''}${f.pvPayes ? ' | PV payes ' + kv(f.pvPayes) : ''}${f.pireTour ? ' | pire tour ' + f.pireTour : ''}${f.bouclierMax ? ' | bouclier max ' + f.bouclierMax : ''}${f.orAvant != null ? ' | Or ' + f.orAvant : ''}${f.combinaisons ? ' | ' + Object.entries(f.combinaisons).map(([id, n]) => `${id} ${n}`).join(', ') : ''}${fx(f)}`),
      ...((d.boutiques || []).length ? ['', 'BOUTIQUES', ...d.boutiques.map(sh => `Et.${sh.etage} ${sh.type} | Or ${sh.orEntree} -> ${sh.orSortie == null ? '?' : sh.orSortie} | vues : ${sh.runes.map(x => `${x.id}${x.edition ? '[' + x.edition + ']' : ''}${x.eternelle ? '!' : ''} ${x.prix}`).join(', ') || '-'} | pris : ${sh.achats.map(a => `${a.type}${a.id ? ' ' + a.id : ''} ${a.prix}`).join(', ') || 'rien'}${sh.relances ? ' | relances ' + sh.relances : ''}`)] : []),
      ...((d.choix || []).length ? ['', 'CHOIX', ...d.choix.map(c => `Et.${c.etage} ${c.type}${c.id ? ' ' + c.id : ''}${c.offre ? ' [' + c.offre.join(', ') + ']' : ''} -> ${c.choix}`)] : []),
      '', 'ACQUISITIONS',
      (d.acquisitions || []).map(a => `Et.${a.etage} ${a.type} ${a.id}`).join(', ') || '-',
      '', 'BUILD FINAL',
      `Runes : ${d.buildFinal.runes.map(rune).join(', ') || '-'}`,
      `Reliques : ${d.buildFinal.reliques.join(', ') || '-'}`,
      `Maitrise : ${m || '-'}`,
      `Combinaisons (niveaux) : ${Object.entries(d.buildFinal.niveauxCombinaisons || {}).map(([id, n]) => `${id} ${n}`).join(', ') || '-'}`,
      `Des : ${(d.buildFinal.des || []).map(x => x.join('/')).join(' | ') || '-'}`
    ].join('\n');
  }
  const fileName = (d, ext) => `runelift-run-${String(d.seed || 'sans-seed').replace(/[^A-Za-z0-9-]/g, '')}-${d.biome}-p${d.palier}.${ext}`;
  return {FX, COSTS, FORMAT, HEAD, MAX_FIGHTS, MAX_ROWS, MAX_SHOPS, fresh, ensure, visit, sync, note, fight, shopOpen, shopSee, shopBuy, shopEnd, pick, spend, build, text, fileName};
})();

if (typeof module !== 'undefined') module.exports = RogueLog;
