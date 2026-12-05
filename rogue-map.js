/* Donjon roguelite (V1) : hasard reproductible et carte procédurale.
   Une carte = 12 étages du bas vers le haut. Étage 1 : 2 ou 3 combats. Étage 6 : le Gardien, seul et obligatoire. Étage 12 : le Boss. Les autres : 2 ou 3 cases reliées.
   Tout dépend d'une graine : la même graine redonne exactement la même carte (sauvegarde et tests). */
const RogueMap = (() => {
  const FLOORS = 12, MID = 6, INFINITE_GROWTH = 1.35, INFINITE_DMG = 1.2, FLOOR_GROWTH = .09;
  const MOBS = ['loup', 'golem', 'araignee', 'sentinelle', 'spectre'];
  const ELITES = ['chevalier', 'hydre', 'alchimiste'];
  /* BOSSES : ceux des Catacombes. ALL_BOSSES : tous, pour le Mode Infini (ceux des Biomes compris). */
  const BOSSES = ['givrefer', 'devoreur', 'colosse', 'medusa'];
  const ALL_BOSSES = [...BOSSES, 'blizzard', 'titan_enclume', 'archonte'];
  const TYPES = ['combat', 'elite', 'mystery', 'shop', 'camp', 'boss', 'guardian'];

  /* mulberry32 : l'état est un simple entier, donc il se sauvegarde dans la run */
  function step(state) {
    const a = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
  }
  function rng(seed) {
    let state = seed | 0;
    const next = () => { const [value, after] = step(state); state = after; return value; };
    return {
      next, int: (min, max) => min + Math.floor(next() * (max - min + 1)),
      pick: list => list[Math.floor(next() * list.length)],
      weighted: entries => { let roll = next() * entries.reduce((a, e) => a + e[1], 0); for (const [item, weight] of entries) { if ((roll -= weight) < 0) return item; } return entries[entries.length - 1][0]; },
      get state() { return state; }
    };
  }

  /* Types permis par étage : pas d'Élite ni de Feu de camp trop tôt */
  const WEIGHTS = {combat: 40, mystery: 22, elite: 16, shop: 12, camp: 10};
  const REPEATLESS = ['shop', 'camp'];
  const allowed = floor => floor <= 2 ? ['combat', 'mystery'] : floor === 3 ? ['combat', 'elite', 'mystery', 'shop'] : ['combat', 'elite', 'mystery', 'shop', 'camp'];
  const withEnemy = (node, r) => node.type === 'combat' ? {...node, enemy: r.pick(MOBS)} : node.type === 'elite' ? {...node, enemy: r.pick(ELITES)} : node;

  /* Relie deux étages : chaque case du bas a au moins une sortie, chaque case du haut au moins une entrée, et les chemins peuvent se croiser */
  function link(lower, upper, r) {
    lower.forEach((node, i) => {
      const anchor = lower.length === 1 ? Math.floor((upper.length - 1) / 2) : Math.round(i * (upper.length - 1) / (lower.length - 1));
      const targets = new Set([anchor]);
      if (upper.length > 1 && r.next() < .5) targets.add(Math.max(0, Math.min(upper.length - 1, anchor + (r.next() < .5 ? -1 : 1))));
      node.next = [...targets].sort((a, b) => a - b).map(j => upper[j].id);
    });
    upper.forEach((node, j) => {
      if (lower.some(n => n.next.includes(node.id))) return;
      const from = lower[Math.round(j * (lower.length - 1) / Math.max(1, upper.length - 1))];
      from.next = [...from.next, node.id];
    });
  }

  function floorNodes(floor, r) {
    const n = r.int(2, 3), kinds = allowed(floor), used = new Set();
    return Array.from({length: n}, (_, col) => {
      const options = kinds.filter(k => !((k === 'shop' || k === 'camp') && used.has(k))).map(k => [k, WEIGHTS[k]]);
      const type = floor === 1 ? 'combat' : r.weighted(options);
      used.add(type);
      return {id: `${floor}-${col}`, floor, col, type, next: []};
    });
  }

  function generate(seed) {
    const r = rng(seed), floors = [];
    for (let floor = 1; floor < FLOORS; floor++) floors.push(floor === MID ? [{id: `${MID}-0`, floor: MID, col: 0, type: 'guardian', next: []}] : floorNodes(floor, r));
    const open = () => floors.flat().filter(n => n.type !== 'guardian');
    const swap = (type, okFloors, from) => {
      if (open().some(n => okFloors.includes(n.floor) && n.type === type)) return;
      const pool = open().filter(n => okFloors.includes(n.floor) && from.includes(n.type));
      const fallback = open().filter(n => okFloors.includes(n.floor) && n.type !== 'camp');
      const node = (pool.length ? r.pick(pool) : r.pick(fallback));
      node.type = type;
    };
    /* Garanties : un Feu de camp avant le Gardien et un avant le Boss, une Boutique et une Élite dans chaque moitié */
    for (const k of [MID - 2, FLOORS - 2]) if (!floors[k].some(n => n.type === 'camp')) r.pick(floors[k]).type = 'camp';
    swap('shop', [3, 4], ['combat', 'mystery']);
    swap('elite', [3, 4], ['combat', 'mystery']);
    swap('shop', [8, 9, 10], ['combat', 'mystery']);
    swap('elite', [7, 8, 9, 10], ['combat', 'mystery']);
    floors.forEach((nodes, i) => { floors[i] = nodes.map(n => n.type === 'guardian' ? {...n, enemy: r.pick(ELITES)} : withEnemy(n, r)); });
    /* Le Gardien est unique : les salles d'Élite de la carte tirent un autre ennemi que lui */
    const warden = (floors[MID - 1][0] || {}).enemy;
    floors.forEach(nodes => nodes.forEach(n => { if (n.type === 'elite' && n.enemy === warden) n.enemy = r.pick(ELITES.filter(x => x !== warden)); }));
    const boss = r.pick(BOSSES);
    floors.push([{id: `${FLOORS}-0`, floor: FLOORS, col: 0, type: 'boss', enemy: boss, next: []}]);
    for (let i = 0; i < floors.length - 1; i++) link(floors[i], floors[i + 1], r);
    /* Jamais 2 Boutiques ni 2 Feux de camp d'affilée sur deux salles reliées. On garde la salle promise par les garanties
       (Feu de camp aux étages 5 et 11, Boutique aux étages 3-4 et 8-10) et l'autre devient un combat. */
    const kept = n => n.type === 'camp' ? [MID - 1, FLOORS - 1].includes(n.floor) : [3, 4, 8, 9, 10].includes(n.floor);
    for (let i = 0; i < floors.length - 1; i++) for (const low of floors[i]) for (const id of low.next) {
      const up = floors[i + 1].find(n => n.id === id);
      if (!up || up.type !== low.type || !REPEATLESS.includes(low.type)) continue;
      const out = kept(up) && !kept(low) ? low : up;
      out.type = 'combat'; out.enemy = r.pick(MOBS);
    }
    return {seed: seed | 0, rng: r.state, boss, floors};
  }

  /* Mode Infini : ajoute l'étage suivant. Un Boss revient tous les 3 étages. */
  function extend(map) {
    const r = rng(map.rng), floor = map.floors.length + 1;
    let nodes;
    if ((floor - FLOORS) % 3 === 0) nodes = [{id: `${floor}-0`, floor, col: 0, type: 'boss', enemy: r.pick(ALL_BOSSES), next: []}];
    else nodes = floorNodes(floor, r).map(n => withEnemy(n, r));
    const floors = map.floors.map(list => list.map(n => ({...n, next: [...n.next]})));
    floors.push(nodes);
    link(floors[floors.length - 2], nodes, r);
    for (const low of floors[floors.length - 2]) for (const id of low.next) { const up = nodes.find(n => n.id === id); if (up && up.type === low.type && REPEATLESS.includes(up.type)) { up.type = 'combat'; up.enemy = r.pick(MOBS); } }
    return {...map, rng: r.state, floors};
  }

  /* PV et dégâts des ennemis : +9 % par étage jusqu'au Boss (×2 à l'étage 12), puis +35 % par étage en Mode Infini */
  const scale = floor => floor <= FLOORS ? 1 + FLOOR_GROWTH * (floor - 1)
    : (1 + FLOOR_GROWTH * (FLOORS - 1)) * Math.pow(INFINITE_GROWTH, floor - FLOORS);
  /* Dégâts des ennemis : comme les PV jusqu'au Boss, puis +20 % par étage seulement en Mode Infini (les PV montent plus vite que les coups : on perd à l'usure, pas sur un coup fatal au tour 1) */
  const scaleDmg = floor => floor <= FLOORS ? scale(floor) : scale(FLOORS) * Math.pow(INFINITE_DMG, floor - FLOORS);

  const node = (map, id) => map.floors.flat().find(n => n.id === id) || null;
  const choices = (map, currentId) => currentId ? (node(map, currentId)?.next || []).map(id => node(map, id)) : map.floors[0].slice();

  /* Vérifie les règles de structure. Renvoie la liste des problèmes (vide = carte valide). */
  function validate(map) {
    const problems = [], floors = map.floors;
    if (floors.length < FLOORS) problems.push('floors');
    floors.forEach((nodes, i) => {
      const floor = i + 1, top = (floor >= FLOORS && nodes.length === 1 && nodes[0].type === 'boss') || (floor === MID && nodes.length === 1 && nodes[0].type === 'guardian');
      if (floor === MID && !top) problems.push('guardian-mid');
      if (floor === FLOORS && !(nodes.length === 1 && nodes[0].type === 'boss')) problems.push('boss-top');
      if (floor === 1 && nodes.some(n => n.type !== 'combat')) problems.push('floor1-combat');
      if (!top && (nodes.length < 2 || nodes.length > 3)) problems.push(`count-${floor}`);
      nodes.forEach(n => {
        if (REPEATLESS.includes(n.type) && floors[i + 1] && n.next.some(id => (floors[i + 1].find(x => x.id === id) || {}).type === n.type)) problems.push(`repeat-${n.id}`);
        if (!TYPES.includes(n.type)) problems.push(`type-${n.id}`);
        if ((n.type === 'combat' || n.type === 'elite' || n.type === 'boss' || n.type === 'guardian') && !n.enemy) problems.push(`enemy-${n.id}`);
        if (i < floors.length - 1 && !n.next.length) problems.push(`no-exit-${n.id}`);
        if (n.next.some(id => !floors[i + 1]?.some(m => m.id === id))) problems.push(`bad-link-${n.id}`);
        if (i > 0 && !floors[i - 1].some(m => m.next.includes(n.id))) problems.push(`no-entry-${n.id}`);
      });
    });
    return problems;
  }

  return {FLOORS, MID, MOBS, ELITES, BOSSES, ALL_BOSSES, TYPES, INFINITE_GROWTH, INFINITE_DMG, rng, step, generate, extend, scale, scaleDmg, node, choices, validate};
})();

if (typeof module !== 'undefined') module.exports = RogueMap;
