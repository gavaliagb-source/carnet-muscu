/* ===================== Garde du Refuge : familles, nourriture et niveau propre à chaque familier (30 déc. 2026, idée du propriétaire) =====================
   Cinq familles, chacune sa nourriture. On nourrit un familier avec celle de SA famille : il monte de niveau, lui seul (1 à 15).
   D'où elle vient : une séance finie dans l'appli (celle qui donne un coffre), un coffre gagné, un doublon du Couvoir. Jamais un import, jamais la boutique.
   S.gfam = {v, fd: {famille: portions}, at: {espèce: portions mangées en tout}} : des nombres seulement, réunis entre appareils comme les matériaux (CB_BALANCES de firebase.js).
   Le niveau se lit toujours dans `at` (gfLv) : il n'est écrit nulle part. Tant que la Garde est en mode test, rien n'est donné ni montré hors du mode test (gfOn).
   Le Puits et le raid gardent l'ancien niveau partagé (S.familiars). */
const GF_FAM = {
  n: {n: ['Nature', 'Nature'], c: '#7fce6a', f: ['Baies des bois', 'Wild berries'], i: 'baies'},
  f: {n: ['Feu', 'Fire'], c: '#ff9250', f: ['Piments de braise', 'Ember peppers'], i: 'piments'},
  g: {n: ['Glace', 'Ice'], c: '#7fd6ff', f: ['Poissons givrés', 'Frosted fish'], i: 'poissons'},
  c: {n: ['Ciel', 'Sky'], c: '#ffd76a', f: ['Nuages sucrés', 'Sugar clouds'], i: 'nuages'},
  o: {n: ['Ombre', 'Shadow'], c: '#b893ff', f: ['Champignons de lune', 'Moon mushrooms'], i: 'champignons'}};
const GF_K = Object.keys(GF_FAM);
/* La famille de chaque familier (les 40, même ceux qui ne sont pas encore dans la Garde) */
const GF_OF = {ours: 'n', axolotl: 'n', araignee: 'n', parasite: 'n', grenouille: 'n', ecureuil: 'n', cameleon: 'n', abeille: 'n',
  herisson: 'f', rhino: 'f', sanglier: 'f', salamandre: 'f', fantome: 'f', blaireau: 'f', ourson: 'f', dragon: 'f', lapin: 'f',
  renard: 'g', lion: 'g', souris: 'g', globelin: 'g', loutre: 'g', carpe: 'g', hippocampe: 'g', phoque: 'g',
  panda: 'c', pegase: 'c', chauve: 'c', boussole: 'c', paon: 'c', chevre: 'c', cygne: 'c', roux: 'c',
  panthere: 'o', corbeau: 'o', tortue: 'o', lutin: 'o', serpent: 'o', taupe: 'o', raton: 'o'};
const GF_START = ['panda', 'renard', 'panthere', 'ours', 'herisson']; /* les cinq de départ : un par famille, ouverts à tous */
const GF_COST = [2, 4, 10, 20, 40, 60, 90, 130, 180, 240, 310, 390, 480, 580], GF_MAX = GF_COST.length + 1; /* portions pour passer du niveau 1 au 2, du 2 au 3… */
const GF_WO = 20, GF_CH = [5, 10, 20, 40], GF_DUP = 30, GF_GIFT = 6, GF_SWAP = 3; /* par séance ; par coffre selon sa rareté ; par doublon ; cadeau de départ, de chaque ; échange 3 contre 1 */
const gfOn = () => !!(S.settings && S.settings.lab) && GAME();
function gfSt() {
  const G = S.gfam = S.gfam && typeof S.gfam === 'object' && !Array.isArray(S.gfam) ? S.gfam : {}, neuf = !G.v;
  ['fd', 'at'].forEach(k => { if (!G[k] || typeof G[k] !== 'object') G[k] = {}; });
  GF_K.forEach(f => { G.fd[f] = Math.max(0, Math.floor(+G.fd[f] || 0)) + (neuf ? GF_GIFT : 0); });
  Object.keys(GF_OF).forEach(k => { G.at[k] = Math.max(0, Math.floor(+G.at[k] || 0)); }); /* tous présents dès le départ : sans cela, deux appareils qui nourrissent le même pour la première fois en perdraient un */
  G.v = 1; return G;
}
const gfN = f => gfSt().fd[f] || 0;
const gfOf = k => GF_OF[k] || 'n';
/* {lv, cur, need} : niveau, portions déjà données vers le suivant, portions qu'il demande (0 au niveau maximal) */
function gfInfo(k) { let x = +(S.gfam && S.gfam.at || {})[k] || 0, lv = 1; while (lv < GF_MAX && x >= GF_COST[lv - 1]) { x -= GF_COST[lv - 1]; lv++; } return {lv, cur: lv < GF_MAX ? x : 0, need: lv < GF_MAX ? GF_COST[lv - 1] : 0}; }
const gfLv = k => gfInfo(k).lv;
function gfAdd(f, n) { if (!GF_FAM[f] || !(n > 0)) return 0; const G = gfSt(); G.fd[f] += Math.floor(n); return Math.floor(n); }
const gfRnd = () => GF_K[Math.floor(Math.random() * GF_K.length)];
/* Donne au familier ce qui lui manque pour le niveau suivant, ou tout ce qu'on a. Rend {n, up, lv} ou null. */
function gfFeed(k) {
  const G = gfSt(), f = gfOf(k), i = gfInfo(k), n = Math.min(G.fd[f], i.need - i.cur); if (!GF_OF[k] || !(n > 0)) return null;
  G.fd[f] -= n; G.at[k] += n; const j = gfInfo(k); return {n, up: j.lv > i.lv, lv: j.lv};
}
/* Échange : 3 portions de ce qu'on a le plus (parmi les autres familles) contre 1 */
function gfFrom(f) { const G = gfSt(); return GF_K.filter(x => x !== f && G.fd[x] >= GF_SWAP).sort((a, b) => G.fd[b] - G.fd[a])[0] || ''; }
function gfSwap(f) { const G = gfSt(), x = gfFrom(f); if (!GF_FAM[f] || !x) return ''; G.fd[x] -= GF_SWAP; G.fd[f]++; return x; }
const gfName = f => T(GF_FAM[f].f[0], GF_FAM[f].f[1]);
const gfImg = (f, z = 24) => `<img src="fam/food/${GF_FAM[f].i}.webp" width="${z}" height="${z}" alt="" decoding="async" draggable="false" style="flex:none;object-fit:contain">`;
/* Fin d'une séance qui a donné un coffre (3 séries au moins, 3 par jour au plus) : une seule fois par séance, notée sur le coffre */
function gfWorkout(chest) { if (!gfOn() || !chest || chest.gfw) return null; const f = gfRnd(); chest.gfw = [f, gfAdd(f, GF_WO)]; return chest.gfw; }
/* Ouverture d'un coffre gagné (jamais un coffre acheté) */
function gfChest(c) { if (!gfOn() || !c || c.shop || c.broke || c.gfd) return null; const f = gfRnd(); c.gfd = [f, gfAdd(f, GF_CH[Math.max(0, Math.min(3, c.rar | 0))])]; return c.gfd; }
const gfTxt = x => x ? `+${x[1]} ${gfName(x[0])}` : '';
