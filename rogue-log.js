/* Donjon roguelite : journal de run exportable (bêta, pour régler l'équilibrage).
   Module pur et léger : on ne note qu'aux moments clés (une action jouée, une fin de combat, un achat), jamais à chaque image.
   Le journal vit dans run.log : quelques compteurs et une ligne par combat. */
const RogueLog = (() => {
  /* Effets notables comptés pendant un combat : nom de l'événement du moteur -> nom dans le journal */
  const FX = {petrify: 'petrifications', distort: 'melangesBarre', freeze: 'gels', chill: 'engourdissements', temper: 'trempes', siphon: 'siphons', sap: 'sapes', poison: 'poisons', drain: 'drains', break: 'brisures', stunned: 'etourdissements', phenix: 'phenix', perfectParry: 'paradesParfaites', potion: 'potions', cure: 'soins'};
  const MAX_FIGHTS = 80;
  const fresh = () => ({eco: {depense: 0, achats: 0, relances: 0, epurations: 0, ventes: 0, evenements: 0}, fights: [], cur: null});
  const ensure = run => { if (!run.log || !run.log.eco || !Array.isArray(run.log.fights)) run.log = fresh(); return run.log; };

  /* Une action vient d'être jouée : on relève les PV de départ au premier appel, puis on compte les effets */
  function note(log, events, hpBefore) {
    if (!log.cur) log.cur = {hp0: hpBefore, pris: 0, fx: {}};
    const cur = log.cur;
    for (const e of events || []) {
      if (e.t === 'hurt') cur.pris += e.loss || 0;
      else if (FX[e.t]) cur.fx[FX[e.t]] = (cur.fx[FX[e.t]] || 0) + 1;
    }
    return log;
  }
  /* Fin de combat (ou abandon en plein combat) : une ligne compacte */
  function fight(log, info) {
    const cur = log.cur || {hp0: info.hp, pris: 0, fx: {}};
    const row = {etage: info.floor, ennemi: info.name, id: info.id, type: info.type, tours: info.turns, pvAvant: cur.hp0, pvApres: Math.max(0, info.hp), pvMax: info.maxHp, degatsSubis: cur.pris, plusGrosCoup: info.maxHit || 0, issue: info.result};
    if (info.enemyMaxHp) row.pvEnnemi = info.enemyMaxHp;
    if (info.gold) row.or = info.gold;
    if (Object.keys(cur.fx).length) row.effets = cur.fx;
    if (log.fights.length < MAX_FIGHTS) log.fights.push(row);
    log.cur = null;
    return row;
  }
  /* Dépense d'Or de run : kind = achat | relance | epuration | vente | evenement */
  function spend(log, kind, amount) {
    const e = log.eco, n = Math.max(0, Math.round(amount || 0));
    if (kind === 'vente') { e.ventes++; return log; }
    e.depense += n;
    if (kind === 'achat') e.achats++;
    else if (kind === 'relance') e.relances++;
    else if (kind === 'epuration') e.epurations++;
    else if (kind === 'evenement' && n) e.evenements++;
    return log;
  }
  const runeRow = r => ({id: r.id, ...(r.name ? {nom: r.name} : {}), ...(r.plus ? {plus: true} : {}), ...(r.ed ? {edition: r.ed} : {}), ...(r.n ? {compteur: r.n} : {}), ...(r.b ? {gravure: r.b} : {})});
  /* Document final. meta = {version, seed, biome, palier, deck, deckRunes, reason, boss, floor, top, infinite, test, goldTotal, gold, runes, relics, mastery, potions, date} */
  function build(meta, log) {
    const l = log && log.eco ? log : fresh(), e = l.eco;
    const type = meta.reason === 'lose' ? 'defaite' : meta.boss ? 'victoire' : meta.reason === 'running' ? 'en cours' : 'abandon';
    return {
      jeu: 'Runelift Donjon', version: meta.version, date: meta.date || '', seed: meta.seed || '', biome: meta.biome, palier: meta.palier || 1,
      deckDepart: {id: meta.deck, runes: meta.deckRunes || []},
      resultat: {type, fin: meta.reason, etageAtteint: meta.floor, etages: meta.top, bossVaincu: !!meta.boss, modeInfini: !!meta.infinite, cleDeTest: !!meta.test, combatsGagnes: l.fights.filter(f => f.issue === 'victoire').length},
      economie: {orGagne: meta.goldTotal || 0, orDepense: e.depense, orRestant: meta.gold || 0, achats: e.achats, relances: e.relances, epurations: e.epurations, ventes: e.ventes, evenementsPayants: e.evenements},
      combats: l.fights,
      buildFinal: {runes: (meta.runes || []).filter(Boolean).map(runeRow), reliques: meta.relics || [], maitrise: meta.mastery || {}, potions: (meta.potions || []).filter(Boolean)}
    };
  }
  /* Version lisible, pour coller dans un message */
  function text(d) {
    const fx = f => f.effets ? ' | ' + Object.entries(f.effets).map(([k, n]) => `${k} ${n}`).join(', ') : '';
    const rune = r => (r.nom || r.id) + (r.plus ? '+' : '') + (r.edition ? ` [${r.edition}]` : '') + (r.compteur ? ` (${r.compteur})` : '');
    const m = Object.entries(d.buildFinal.maitrise).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`).join(', ');
    return [
      `RUNELIFT DONJON - journal de run (v${d.version})${d.date ? ' - ' + d.date : ''}`,
      `Seed ${d.seed || '-'} | Biome ${d.biome} | Palier ${d.palier} | Deck ${d.deckDepart.id} (${d.deckDepart.runes.join(', ') || '-'})`,
      `Resultat : ${d.resultat.type} (${d.resultat.fin}), etage ${d.resultat.etageAtteint}/${d.resultat.etages}${d.resultat.modeInfini ? ' +infini' : ''}, ${d.resultat.combatsGagnes} combats gagnes${d.resultat.cleDeTest ? ', cle de test' : ''}`,
      `Economie : Or gagne ${d.economie.orGagne}, depense ${d.economie.orDepense}, restant ${d.economie.orRestant} | achats ${d.economie.achats}, relances ${d.economie.relances}, epurations ${d.economie.epurations}, ventes ${d.economie.ventes}, evenements payants ${d.economie.evenementsPayants}`,
      '', 'COMBATS',
      ...d.combats.map((f, k) => `${String(k + 1).padStart(2, ' ')}. Et.${f.etage} ${f.ennemi} [${f.type}] ${f.issue} | ${f.tours} tours | PV ${f.pvAvant} -> ${f.pvApres}/${f.pvMax} | subis ${f.degatsSubis} | max ${f.plusGrosCoup}${fx(f)}`),
      '', 'BUILD FINAL',
      `Runes : ${d.buildFinal.runes.map(rune).join(', ') || '-'}`,
      `Reliques : ${d.buildFinal.reliques.join(', ') || '-'}`,
      `Maitrise : ${m || '-'}`
    ].join('\n');
  }
  const fileName = (d, ext) => `runelift-run-${String(d.seed || 'sans-seed').replace(/[^A-Za-z0-9-]/g, '')}-${d.biome}-p${d.palier}.${ext}`;
  return {FX, MAX_FIGHTS, fresh, ensure, note, fight, spend, build, text, fileName};
})();

if (typeof module !== 'undefined') module.exports = RogueLog;
