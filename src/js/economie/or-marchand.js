/* ===================== L'Or et le marchand ambulant ===================== */
/* L'Or : la monnaie du jeu (jamais d'argent réel). Gagné en s'entraînant, dépensé chez le marchand. Ne compte dans aucun classement. */
const GOLD = {wo: 15, pr: 5, q: 20, dg: 100, boss: 150, start: 100}, GOLD_CH = [12, 35, 80, 190]; // économie v2 : quêtes, donjon et boss ne donnent plus d'XP, ils paient plus d'Or ; les coffres n'ont plus de fragments
/* 12.56.0 : accueil au fil du jeu. Chaque lieu s'explique la première fois qu'on y entre (une fenêtre courte, une seule fois : S.tips) */
const TIPS = {
  village: [['Le dernier hameau d’Aldrun', 'The last hamlet of Aldrun'], ['La Grande Lassitude a éteint les Runes de force et vidé Aldrun. Ici, une rune s’est rallumée : la tienne. Tes séances rapportent de l’Or et des matériaux : éclats (muscu), bois (cardio) et herbes (étirements, méditation). Touche un bâtiment pour y entrer, garde le doigt dessus pour l’améliorer. Le bouton aux épées, en haut, ouvre l’Aventure : Donjon, quêtes et classement.', 'Your workouts earn Gold and materials: shards (lifting), wood (cardio) and herbs (stretching, meditation). Tap a building to go inside, hold it to upgrade it. The swords button at the top opens the Adventure: Dungeon, quests and leaderboard.']],
  house: [['Ta Maison', 'Your House'], ['Le Miroir change ta classe et ton apparence. Le Grimoire du héros, sur la table, garde tes points d’attribut et tes talents, propres à chaque classe. Ton équipement et tes trophées sont rangés ici aussi. Au niveau 2, un escalier mène au sous-sol.', 'The Mirror changes your class and look. The Hero grimoire, on the table, holds your attribute points and talents, kept per class. Your gear and trophies are stored here too. At level 2, a staircase leads to the cellar.']],
  cellar: [['Le sous-sol', 'The cellar'], ['Quatre vieux coffres dorment ici. Achète-les avec de l’Or et du bois : chacun ajoute 10 cases à ton Coffre, puis 5 de plus par niveau. Un coffre ne dépasse jamais le niveau de ta Maison.', 'Four old chests sleep here. Buy them with Gold and wood: each one adds 10 slots to your Chest, then 5 more per level. A chest never goes above your House level.']], /* 12.138.0 */
  forge: [['La Forge', 'The Forge'], ['Fabrique et améliore armes et armures avec de l’Or et des éclats. Le boss du Donjon donne parfois le matériau rare qui permet de forger un Légendaire. Tu peux aussi recycler les objets dont tu ne veux plus.', 'Craft and upgrade weapons and armour with Gold and shards. The Dungeon boss sometimes drops the rare material needed to forge a Legendary. You can also recycle items you no longer want.']],
  alchemy: [['L’Alchimiste', 'The Alchemist'], ['Prépare des potions pour le Donjon avec des herbes et du bois, et l’Huile qui sert à sertir les Gemmes.', 'Brew potions for the Dungeon with herbs and wood, and the Oil used to set Gems.']],
  runes: [['L’Atelier des Gemmes', 'The Gem Workshop'], ['Taille et sertis des Gemmes dans tes armes, et achète des anneaux à la Vitrine.', 'Cut and set Gems in your weapons, and buy rings at the Showcase.']],
  sanctuary: [['Le Sanctuaire', 'The Sanctuary'], ['Les Pierres d’âme replacent ou déplacent tes points d’attribut entre tes classes. Les bénédictions renforcent tes activités, et le cercle rituel purifie les objets maudits.', 'Soul stones respec or move your attribute points between classes. Blessings boost your activities, and the ritual circle purifies cursed items.']],
  refuge: [['Le Refuge', 'The Refuge'], ['Les familiers viennent de Sombreval, les marches sauvages autour du hameau, là où la Grande Lassitude n’est pas encore entrée. Choisis celui qui t’accompagne. Les nouveaux s’achètent en œuf au Couvoir, et l’autel d’éveil fait grandir ton familier aux niveaux 10 et 20.', 'Familiars come from Sombreval, the wild marches around the hamlet, where the Great Weariness has not reached yet. Choose the one that goes with you. New ones are bought as eggs at the Hatchery, and the awakening altar grows your familiar at levels 10 and 20.']],
  monument: [['Le Monument', 'The Monument'], ['Le cœur de ta guilde : le raid (une expédition par énergie), les membres et leurs rôles, le Ravitaillement, le chat et les règles.', 'The heart of your guild: the raid (one expedition per energy), members and roles, Supplies, chat and rules.']],
  barnabe: [['Barnabé', 'Barnabé'], ['Un marchand ambulant : une pièce rare différente chaque semaine, garantie Rare ou mieux.', 'A travelling merchant: a different rare item every week, guaranteed Rare or better.']]
};
function firstTip(k) {
  try { if (!GAME() || !TIPS[k] || (navigator.webdriver && !window.tipTest)) return; /* tests automatisés : pas de fenêtre surprise */ const D = S.tips = S.tips || {}; if (D[k]) return; D[k] = 1; saveLocal();
    setTimeout(() => { if (document.querySelector('.modal')) { delete D[k]; return; } const t = TIPS[k]; const m = modal(`<div class="tipw"><div class="sysh">[ ${T('PREMIÈRE VISITE', 'FIRST VISIT')} ]</div><h2 style="margin:6px 0">${esc(T(...t[0]))}</h2><p class="small" style="margin:0 0 12px;line-height:1.5">${esc(T(...t[1]))}</p>${k === 'village' && !clsCur() ? `<button class="btn primary block" data-act="tip-cls">${T('Choisir ma classe', 'Choose my class')}</button>` : `<button class="btn primary block" data-act="close">${T('Compris', 'Got it')}</button>`}</div>`); try { m.querySelector('.sheet').classList.add('tipsheet'); } catch (e) {} }, 600);
  } catch (e) {}
}
/* 12.54.0 : quête de jeu du jour (Donjon, raid), en plus de la quête de séance ; paie de l'Or et 2 de chaque matériau, jamais d'XP */
const GQ_GOLD = 20, GQ_LIST = [
  {id: 'run', ic: 'skull', goal: 1, t: ['Termine une run au Donjon', 'Finish a Dungeon run']},
  {id: 'win', ic: 'swords', goal: 5, t: ['Gagne # combats au Donjon', 'Win # Dungeon fights']},
  {id: 'floor', ic: 'flame', goal: 6, t: ['Atteins le combat # au Donjon', 'Reach fight # in the Dungeon']},
  {id: 'raid', ic: 'castle', goal: 1, t: ['Fais un assaut de raid avec ta guilde', 'Make a raid assault with your guild'], guild: 1}];
/* 12.157.0 : « Fais un assaut de raid » seulement si c'est possible : boss debout, et de l'énergie ou une expédition en cours */
function gqRaidOk() { try { if (!S.guild || !S.guild.id) return false; if (RaidDice.done(r11State(wkKey(new Date())))) return false; const R = r11S(); return r11ExOn() || !!R.pend || r11Energy().stock > 0; } catch (e) { return true; } }
function gameQuest(tick) {
  if (!GAME()) return null; const k = dkey(new Date()); if (!S.gq || S.gq.k !== k) S.gq = {k, n: 0};
  const G = S.gq; if (!tick && G.id === 'raid' && !G.done && !(+G.n > 0) && !gqRaidOk()) delete G.id; if (!G.id || !GQ_LIST.some(x => x.id === G.id)) { const L = GQ_LIST.filter(x => !x.guild || gqRaidOk()); let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) | 0; G.id = L[Math.abs(h) % L.length].id; }
  const D = GQ_LIST.find(x => x.id === G.id); return {...D, cur: Math.min(D.goal, +G.n || 0), done: !!G.done, text: T(D.t[0], D.t[1]).replace('#', D.goal)};
}
function gqTick(kind, v) {
  try { const q = gameQuest(1); if (!q || q.done || q.id !== kind) return; const G = S.gq; G.n = kind === 'floor' ? Math.max(+G.n || 0, +v || 0) : (+G.n || 0) + (+v || 1);
    if (G.n >= q.goal) { G.done = 1; giveGold('gq', G.k, GQ_GOLD); ['ore', 'wood', 'herb'].forEach(m => matGain(m, 2)); notice(T(`Quête de jeu accomplie : +${GQ_GOLD} Or et des matériaux`, `Game quest complete: +${GQ_GOLD} Gold and materials`)); }
    save(); } catch (e) {}
}
const GOLD2 = {raid: 50, rkill: 15, story: 25, ch: 20, gage: 10, ref: 25, dgh: 40, med: 20, comp: [5, 10], lgw: [60, 40, 20]}, FR_GOLD = 10; // ce qui donnait de l'XP avant l'économie v2 · 1 ancien fragment = 10 Or
const goldN = () => { if (S.gold == null) S.gold = GOLD.start; if (!S.goldVet) goldVet(); return Math.max(0, Math.round(+S.gold || 0)); };
function goldVet() { // une seule fois : 2 Or par séance déjà faite (500 au maximum), pour que les anciens joueurs ne partent pas de zéro
  S.goldVet = 1; const nOld = (S.history || []).filter(h => ecoOld(h.date)).length, b = Math.min(500, 2 * nOld); if (!b) return; /* 9.199 : un nouveau joueur n'a pas de séances d'avant : rien */ S.gold = (+S.gold || 0) + b; (S.gk = S.gk || {}).vet = b;
  setTimeout(() => { try { saveLocal(); if (GAME() && !S.active) notice(T(`Barnabé t'offre ${b} Or pour tes ${nOld} séance${nOld > 1 ? 's' : ''} déjà faite${nOld > 1 ? 's' : ''}!`, `Barnaby gives you ${b} Gold for your ${nOld} past workout${nOld > 1 ? 's' : ''}!`)); } catch (e) {} }, 1500);
}
function goldAdd(key, n) { goldN(); const G = S.gk = S.gk || {}; if (key && G[key] != null) return false; S.gold = goldN() + n; if (key) { G[key] = n; const ks = Object.keys(G); if (ks.length > 500) ks.slice(0, ks.length - 400).forEach(k => delete G[k]); } return true; }
function goldWoOk(exs) { // Or de séance : au moins 3 séries, et 2 séances payées par jour au maximum (le quota est compté au versement)
  if (exs.reduce((a, e) => a + work(e.sets).length, 0) < 3) return false;
  const d = dkey(new Date()), D = S.goldDay && S.goldDay.d === d ? S.goldDay : (S.goldDay = {d, n: 0, w: []}); return D.n < 2;
}
function goldWoPaid(id) { const D = S.goldDay; if (!D) return; D.n = (+D.n || 0) + 1; (D.w = D.w || []).push(id); }
function goldRevert(key) { const G = S.gk || {}; if (G[key] == null) return; S.gold = Math.max(0, goldN() - (+G[key] || 0)); delete G[key];
  const D = S.goldDay, wid = key.startsWith('w') ? key.slice(1) : ''; if (wid && D && Array.isArray(D.w) && D.w.includes(wid)) { D.w = D.w.filter(x => x !== wid); D.n = Math.max(0, (+D.n || 0) - 1); } } // séance supprimée le jour même : le quota d'Or est rendu
function goldIc(sz = 18) { return `<img src="shop/or.webp" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false" style="flex:none;vertical-align:-3px;object-fit:contain">`; }
function keyIc(sz = 40) { return `<img src="shop/cle.webp" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false" style="flex:none;object-fit:contain">`; }
const SHOP_FR = [ // cadres du marchand : 2 différents chaque semaine, partis le dimanche soir
  {id: 'coin', n: ['Pluie de pièces', 'Coin shower'], p: 150, rar: 2},
  {id: 'caravan', n: ['Caravane du désert', 'Desert caravan'], p: 300, rar: 3},
  {id: 'jewel', n: ['Joyaux du colporteur', 'Peddler\'s jewels'], p: 400, rar: 4},
  {id: 'ember', n: ['Braises du forgeron', 'Smith\'s embers'], p: 200, rar: 2},
  {id: 'mint', n: ['Menthe givrée', 'Frosted mint'], p: 200, rar: 2},
  {id: 'velvet', n: ['Velours royal', 'Royal velvet'], p: 300, rar: 3},
  {id: 'sunset', n: ['Couchant des dunes', 'Dune sunset'], p: 250, rar: 3},
  {id: 'venom', n: ['Venin du marais', 'Swamp venom'], p: 250, rar: 3},
  {id: 'ivory', n: ['Ivoire et or', 'Ivory and gold'], p: 400, rar: 4}];
const SHOP_LINES = [
  ["Approche, approche! Tout est fait main. La main de qui, c'est une autre histoire.", "Step up, step up! All handmade. Whose hands, that's another story."],
  ["Mes prix sont honnêtes. Mes histoires, un peu moins.", "My prices are honest. My stories, less so."],
  ["Je reviens lundi. Toi aussi, j'espère : les clients morts paient mal.", "Back on Monday. You too, I hope: dead customers pay poorly."],
  ["Le vrai trésor, c'est l'amitié. Je plaisante. C'est l'or.", "The real treasure is friendship. Kidding. It's gold."],
  ["Ce cadre? Un roi me l'a échangé contre trois potions. Il est mort depuis. Pas à cause des potions. Je crois.", "This frame? A king traded it for three potions. He's dead now. Not from the potions. I think."],
  ["La Clé dorée? Forgée dans un coffre légendaire. Ou trouvée dans une botte. L'un des deux.", "The Golden key? Forged inside a legendary chest. Or found in a boot. One of the two."],
  ["Une fiole par jour éloigne la malchance. Deux par jour éloignent mes dettes.", "A vial a day keeps bad luck away. Two a day keep my debts away."],
  ["Tes bras ont grossi. Ta bourse, pas encore. On peut arranger ça.", "Your arms got bigger. Your purse didn't. We can fix that."],
  ["Pas de remboursement. Pas d'échange. Pas de questions. Surtout pas de questions.", "No refunds. No exchanges. No questions. Especially no questions."],
  ["Le brouillard, c'est mauvais pour les affaires. Les monstres ne paient jamais.", "The fog's bad for business. Monsters never pay."],
  ["Garantie à vie. La mienne, pas la tienne.", "Lifetime warranty. Mine, not yours."],
  ["Tu regardes ou tu achètes? À partir de demain, je fais payer le regard.", "Looking or buying? Starting tomorrow, I charge for looking."],
  ["Ma charrette a survécu à trois dragons. Le quatrième m'a acheté un cadre.", "My cart survived three dragons. The fourth one bought a frame."],
  ["Les héros passent. Les marchands restent. Fais le calcul.", "Heroes come and go. Merchants stay. Do the math."],
  ["Ne touche pas la fiole bleue. Ni la verte. Ni moi.", "Don't touch the blue vial. Or the green one. Or me."]
];
const SHOP_P = {...Object.fromEntries(Object.entries(RaidFamiliars.items).map(([id, item]) => [id, item.price])), force: 70, luck: 60, garde: 90, big: 150, key: 200, ch1: 150, ch2: 300, ch3: 700, pack3: 150, treat: 80, gdie: 120, incense: 90, echo: 110, sleeper: 140, scroll: 80};
const SHOP_MO = ['pack3', 'gdie'];
const pickN = (L, n, seed) => { const a = L.slice(), out = []; let h = seed; while (out.length < n && a.length) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; out.push(a.splice(h % a.length, 1)[0]); } return out; };
function shopWeek() {
  const wk = calendarWeekKey(new Date()), h = hashStr('shop' + wk), r = (h % 1000) / 1000, ch = r < .05 ? 3 : r < .3 ? 2 : 1, key = (hashStr('key' + wk) % 10) < 4;
  const mo = pickN(SHOP_MO, 1, hashStr('mo' + wk)).map(id => ({id, k: 'mo', st: 1, mo: 1}));
  const pot2 = [{id: 'garde', k: 'pot', pot: 'garde', st: 2}, {id: 'big', k: 'pot', pot: 'big', st: 1}, {id: 'garde', k: 'pot', pot: 'garde', st: 2}][hashStr('p2' + wk) % 3];   /* 12.265.0 : plus d'Élixir de force */ // 9.191 : 5 articles par semaine (2 potions, 1 coffre, 1 clé ou article du moment, 1 cadre)
  const items = [{id: 'luck', k: 'pot', pot: 'luck', st: 3}, pot2].concat(key ? [mo[0], {id: 'key', k: 'key', st: 1}] : pickN(SHOP_MO, 2, hashStr('mo2' + wk)).map(id => ({id, k: 'mo', st: 1, mo: 1}))); /* 9.198 : plus de coffre au marchand (payer de l'Or pour gagner de l'Or n'avait pas de sens) */
  /* 10.5.27 : stocks revus. Fiole de chance 3 (un coffre par séance), Garde 2, consommables de raid 3 (un par jour de raid), Encens et Parchemin 2, Écho et Dormeur 1 (effets forts) */
  const ST = {incense: 2, scroll: 2, echo: 1, sleeper: 1};
  items.push(...Object.keys(INV).filter(id => SHOP_P[id] > 0 && !(raidTacGone() && RaidFamiliars.hasItem(id))).map(id => ({id, k: 'mo', st: RaidFamiliars.hasItem(id) ? 3 : ST[id] || 1}))); /* 5.2 : plus de consommables de raid ; 12.126.0 : jamais d'objet sans prix (la Potion de soin et l'Huile remettaient l'Or à zéro) */
  const deal = items[hashStr('deal' + wk) % items.length].id;
  const B = (S.shop && S.shop.wk === wk) ? S.shop.b : {};
  items.forEach(x => { x.p0 = SHOP_P[x.id]; x.deal = x.id === deal; x.p = x.deal ? Math.round(x.p0 * .75 / 5) * 5 : x.p0; if (S.barnDisc === wk) x.p = Math.round(x.p * .85 / 5) * 5; x.left = Math.max(0, x.st - (+B[x.id] || 0)); });
  const frames = pickN(SHOP_FR.map(f => f.id), 1, hashStr('fr' + wk)).map(id => ({...SHOP_FR.find(f => f.id === id), k: 'frame'}));
  return {wk, items, frames, line: SHOP_LINES[hashStr('ln' + dkey(new Date())) % SHOP_LINES.length]};
}
const shopOwn = id => !!(S.shopOwn || {})[id];
const INV = {...RaidFamiliars.items, /* 9.204 : objets qu'on garde dans le sac et qu'on utilise quand on veut */
  incense: {n: ['Encens de la forge', 'Forge incense'], d: ['+50 % d\'éclats de forge à ta prochaine séance (3 séries ou plus).', '+50% forge shards on your next workout (3+ sets).'], img: ['big', 'hue-rotate(-35deg) saturate(1.4)']},
  echo: {n: ['Potion d\'écho', 'Echo potion'], d: ['Ton prochain coffre de séance arrive en double (le double n\'a pas d\'XP).', 'Your next workout chest comes with a twin (the twin has no XP).'], img: ['luck', 'hue-rotate(150deg)']},
  sleeper: {n: ['Fiole du dormeur', 'Sleeper\'s vial'], d: ['Protège ta série de semaines pour la semaine en cours, même sans séance.', 'Protects your week streak for the current week, even without a workout.'], img: ['garde', 'hue-rotate(210deg)']},
  dsoin: {n: RF.POTIONS.soin.n, d: RF.POTIONS.soin.d, img: ['luck', 'hue-rotate(-110deg) saturate(1.3)']},
  fortune: {n: RF.POTIONS.fortune.n, d: RF.POTIONS.fortune.d, img: ['big', 'hue-rotate(20deg) saturate(1.6)']},
  gsoin: {n: ['Grande potion de soin', 'Great healing potion'], d: ['Fusion de 2 Potions de soin : prise au départ de ta prochaine run du Donjon, elle rend toute ta vie après le premier combat que tu finis sous la moitié. Si elle ne sert pas, elle revient dans ton Coffre.', 'Fused from 2 healing potions: taken along on your next Dungeon run, it restores all your health after the first fight you finish below half. If unused, it comes back to your Chest.'], img: ['big', 'hue-rotate(-60deg) saturate(1.5)']},
  rincense: {n: ['Encens royal', 'Royal incense'], d: ['+150 % d\'éclats de forge à ta prochaine séance (3 séries ou plus).', '+150% forge shards on your next workout (3+ sets).'], img: ['big', 'hue-rotate(-35deg) saturate(1.4)']},
  soil: {n: ['Huile de sertissage', 'Setting oil'], d: ['Brassée chez l’Alchimiste : retire une Gemme de ton arme sans lancer le dé, donc sans risque de la casser.', 'Brewed at the Alchemist: removes a Gem from your weapon without rolling the die, so with no risk of breaking it.'], img: ['luck', 'hue-rotate(95deg) saturate(1.3)']},
  scroll: {n: ['Parchemin de raid', 'Raid scroll'], d: ['+2 énergie de raid, dans ton stock de la semaine.', '+2 raid energy, in this week’s stock.'], img: ['big', 'hue-rotate(80deg)']}};
const invN = k => {
  const total = +S.inv?.[k] || 0;
  return RaidFamiliars.hasItem(k)
    ? total : total; /* 12.128.0 : réclamations de l'ancien raid retirées */
};
function invAdd(k) {
  if (invN(k) >= potionMax(k)) return false;
  const inventory = S.inv ||= {};
  inventory[k] = (+inventory[k] || 0) + 1;
  return true;
}
const INV_NOIMG = ['dsoin', 'soil']; /* 12.131.0 : pas encore d'image propre : la potion de repli teintée, sans demande au réseau */
const invImg = (k, sz) => {
  const [fallback, filter] = INV[k].img;
  const tactical = RaidFamiliars.hasItem(k) || INV_NOIMG.includes(k);
  return `<img src="pot/${tactical ? fallback : k}.webp${k === 'sleeper' ? '?v=2' : ''}" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false" style="flex:none;object-fit:contain${tactical ? ';filter:' + filter : ''}" onerror="this.onerror=null;this.src='pot/${fallback}.webp';this.style.filter='${filter}'">`;
};
const invOn = k => k === 'incense' || k === 'rincense' ? !!S.incense : k === 'echo' ? !!S.echo : false;
function matsRow() { const L = ['ore', 'wood', 'herb', 'raidCore', 'soulStone', 'bossEss'].filter(k => matN(k) > 0); return L.length ? `<div class="potrow"><span class="qic" style="width:46px;display:grid;place-items:center">${ic('hammer', 26)}</span><div class="potrt"><b>${T('Matériaux', 'Materials')}</b><small>${L.map(k => `${matN(k)} ${esc(matName(k, matN(k)))}`).join(' · ')}</small></div></div>` : ''; }
function invRows() { return Object.keys(INV).filter(k => !(raidTacGone() && RaidFamiliars.hasItem(k))).map(k => `<div class="potrow${invN(k) || invOn(k) ? '' : ' none'}">${invImg(k, 46)}<div class="potrt"><b>${T(INV[k].n[0], INV[k].n[1])}</b><small>${invOn(k) ? `<span style="color:var(--accent);font-weight:700">${T('Actif : à ta prochaine séance', 'Active: on your next workout')}</span>` : T(INV[k].d[0], INV[k].d[1])}</small></div><b class="potn">×${invN(k)}</b>${invN(k) && !invOn(k) && !RaidFamiliars.hasItem(k) && !['dsoin', 'gsoin', 'soil'].includes(k) ? `<button class="btn sm primary" data-act="inv-use" data-id="${k}">${T('Utiliser', 'Use')} ×${invN(k)}</button>` : ''}</div>`).join(''); }
const MO_N = {pack3: ['Pack de 3 Fioles de chance', 'Pack of 3 Luck vials'], treat: ['Friandise du compagnon', 'Companion treat'], gdie: ['Dé doré', 'Golden die']};
Object.keys(INV).forEach(k => { MO_N[k] = INV[k].n; });
const MO_D = {pack3: ['3 fioles pour le prix de 2,5.', '3 vials for the price of 2.5.'], treat: ['+10 cœurs pour ton compagnon, en plus de la limite du jour.', '+10 hearts for your companion, on top of the daily limit.'], gdie: ['Au dé d\'un coffre : si tu rates, il relance tout seul une fois.', 'On a chest roll: if you miss, it rerolls once by itself.']};
Object.keys(INV).forEach(k => { MO_D[k] = INV[k].d; });
const itName = x => x.k === 'force' ? T('Élixir de force', 'Strength elixir') : x.k === 'mo' ? T(MO_N[x.id][0], MO_N[x.id][1]) : x.k === 'pot' ? potName(x.pot) : x.k === 'key' ? T('Clé dorée', 'Golden key') : x.k === 'chest' ? T(`Coffre ${CHR[x.rar][0].toLowerCase()}`, `${CHR[x.rar][1]} chest`) : T(x.n[0], x.n[1]);
const itDesc = x => x.k === 'force' ? T('+15 % de dégâts au raid de guilde pendant 24 h.', '+15% guild raid damage for 24 h.') : x.k === 'mo' ? T(MO_D[x.id][0], MO_D[x.id][1]) : x.k === 'pot' ? T(POT[x.pot].d[0], POT[x.pot].d[1]) : x.k === 'key' ? T('Ton prochain coffre de séance sera au moins Rare.', 'Your next workout chest will be at least Rare.') : x.k === 'chest' ? T('Il va dans tes coffres : ouvre-le quand tu veux, avec le dé si tu veux. Il contient de l\'Or et parfois une potion, mais pas d\'XP : l\'XP vient de tes séances.', 'It goes to your chests: open it whenever you want, with the dice if you like. It holds Gold and sometimes a potion, but no XP: XP comes from your workouts.') : T('Cadre de profil, en vente cette semaine seulement. Il reviendra peut-être… un jour.', 'Profile frame, on sale this week only. It may come back… someday.');
function shopEffect(x) {
  if (x.k === 'force') return T('+15 % dégâts de raid · 24 h', '+15% raid damage · 24 h');
  if (x.id === 'scroll') return T('+2 énergie de raid · cette semaine', '+2 raid energy · this week');
  if (x.id === 'incense') return T('+50 % éclats de forge · prochaine séance (3 séries ou plus)', '+50% forge shards · next workout (3+ sets)');
  if (x.k === 'chest') return T('Or et parfois une potion', 'Gold and sometimes a potion');
  if (x.k === 'frame') return T('Cadre de profil', 'Profile frame');
  return itDesc(x);
}
const IT_LORE = {...Object.fromEntries(Object.entries(RaidFamiliars.items).map(([id, item]) => [id, item.lore])), /* 9.201 : une légende par objet ; la règle est dans le petit i */
  incense: ["Les forgerons de Brasmont en brûlent un bâton avant les grosses commandes. Le métal, dit-on, écoute mieux.", "Brasmont's smiths burn a stick before big orders. Metal, they say, listens better."],
  echo: ["Une goutte, et chaque trésor que tu trouves a un double qui t'attend juste à côté. Barnabé refuse d'expliquer d'où vient l'écho.", "One drop, and every treasure you find has a twin waiting right beside it. Barnaby won't say where the echo comes from."],
  sleeper: ["Les Moines de Kael la boivent les semaines où le corps dit non. La série dort, mais elle ne meurt pas.", "The Kael Monks drink it on weeks when the body says no. The streak sleeps, but it doesn't die."],
  scroll: ["Un vieux cri de guerre recopié à l'encre de forge. Le lire à voix haute donne envie de frapper quelque chose.", "An old war cry copied in forge ink. Reading it aloud makes you want to hit something."],
  luck: ["La légende raconte qu'on la remplit à la source où tomba la première pièce d'Aldrun. Elle sent la menthe, et un peu la chance.", "Legend says it's filled at the spring where Aldrun's first coin fell. It smells of mint, and a little of luck."],
  big: ["Trois fioles réduites sur un feu de sauge, un soir de pleine lune. Barnabé jure que c'est sa recette. Personne ne le croit.", "Three vials boiled down over a sage fire on a full-moon night. Barnaby swears it's his recipe. Nobody believes him."],
  garde: ["Les gardes de Brasmont en buvaient avant la relève de nuit. Sous leur garde, rien ne se perdait. Pas même un coffre.", "Brasmont's guards drank it before the night watch. Nothing got lost on their watch. Not even a chest."],
  force: ["La légende raconte qu'Orvan en but une seule gorgée avant de relever à mains nues les portes tombées de Brasmont. Le goût de fer reste trois jours.", "Legend says Orvan took a single sip before lifting Brasmont's fallen gates with his bare hands. The taste of iron lingers for three days."],
  gdie: ["Volé à un roi joueur qui ne perdait jamais. Il a fini par perdre ce dé.", "Stolen from a gambler king who never lost. He lost this die in the end."],
  key: ["Elle n'ouvre aucune porte connue. Mais les coffres, eux, semblent la reconnaître.", "It opens no known door. Chests, though, seem to recognize it."],
  pack3: ["Trois fioles ficelées ensemble. Barnabé appelle ça une affaire. Pour une fois, il a raison.", "Three vials tied together. Barnaby calls it a deal. For once, he's right."],
  frame: ["Un cadre que Barnabé ne ramène qu'au hasard de ses routes. Quand il repart, personne ne sait s'il reviendra.", "A frame Barnaby only brings back by chance on his travels. When he leaves, nobody knows if it'll return."]};
const itLore = x => { const L = IT_LORE[x.k === 'pot' ? x.pot : x.k === 'mo' ? x.id : x.k === 'force' || x.k === 'key' || x.k === 'frame' ? x.k : ''] || IT_LORE.frame; return T(L[0], L[1]); };
const itImg = (x, sz) => x.k === 'force' ? forceIc(sz) : x.k === 'mo' ? (INV[x.id] ? invImg(x.id, sz) : x.id === 'pack3' ? `<span class="shpack">${potSvg('luck', sz * .62)}${potSvg('luck', sz * .74)}${potSvg('luck', sz * .62)}</span>` : x.id === 'frag' ? fragSvg('mimic', sz * .8) : x.id === 'treat' ? `<img src="${compOf().img}" width="${sz}" height="${sz}" alt="" style="object-fit:contain">` : `<span class="gdie">${diceSvg(6, sz * .78)}</span>`) : x.k === 'pot' ? potSvg(x.pot, sz) : x.k === 'key' ? keyIc(sz) : x.k === 'chest' ? chestSvg(x.rar, sz) : `<span class="frav rkf frm-${x.id}" style="--rkc:#888;width:${sz}px;height:${sz}px;font-size:${Math.round(sz * .4)}px">${esc(((S.settings.name || 'M').trim()[0] || 'M').toUpperCase())}</span>`;
function shopHot() { if (!GAME()) return false; const w = shopWeek(), d = w.items.find(x => x.deal); return !!(d && d.left && goldN() >= d.p && !(S.shopSeen === w.wk)); }
function shopPotionFull(x) { /* 12.134.0 : Coffre plein (cases) */
  if (x.id === 'pack3') return !potFits('luck', 3);
  if (x.k === 'pot') return !potFits(x.pot);
  if (x.k === 'force') return !potFits('force');
  return Object.hasOwn(INV, x.id) && !potFits(x.id);
}
function shopExtra(x) {
  if (RaidFamiliars.hasItem(x.id)) return T('Un seul consommable tactique par jour, à choisir dans l’aperçu d’une attaque de raid.', 'One tactical consumable per day. Pick it on the raid attack preview.');
  if (x.k === 'force') return T('Active l’élixir depuis ton sac ou le raid. Un seul élixir peut être actif à la fois.', 'Activate it from your bag or the raid. Only one elixir can be active at a time.');
  if (x.id === 'echo') return T('S’active depuis le sac. Les coffres achetés, de défi et de raid ne déclenchent pas le double.', 'Activate it from your bag. Purchased, weekly challenge and raid chests do not trigger the duplicate.');
  if (x.id === 'pack3') return T('Il te faut trois places libres pour acheter le pack.', 'You need three free slots to buy the pack.');
  return '';
}
function shopHtml() {
  const w = shopWeek(), g = goldN();
  const card = (x, fr) => { const extra = shopExtra(x), own = fr && shopOwn(x.id), full = shopPotionFull(x) || (x.id === 'treat' && !compSt().own[compSt().act]), noRaid = (x.k === 'force' && !FRS().list.length && !S.guild) || (x.id === 'scroll' && !(S.guild && S.guild.id)) /* 12.134.0 : Parchemin = raid de guilde */, out = !fr && !x.left, can = !own && !out && !full && !noRaid && g >= x.p;
    return `<div class="shit${x.deal ? ' deal' : ''}${own || out ? ' sold' : ''}" style="--rr:${RAR[x.rar != null ? x.rar : x.k === 'force' ? 2 : x.k === 'key' ? 3 : x.pot === 'big' ? 3 : x.pot === 'garde' ? 2 : 1][2]}">${x.deal && !out ? `<span class="shdeal">${T('Bonne affaire −25 %', 'Deal −25%')}</span>` : x.mo && !out ? `<span class="shdeal mo">${T('Du moment', 'This week only')}</span>` : ''}<span class="shimg">${itImg(x, 56)}</span><b class="shnm">${esc(itName(x))}${extra ? ib(itName(x), esc(extra)) : ''}</b><small class="shlore">${esc(itLore(x))}</small><small class="sheffect">${esc(shopEffect(x))}</small>
      <span class="shpr">${x.deal ? `<s>${x.p0}</s> ` : ''}${goldIc(15)} ${x.p}</span>${!fr ? `<small class="shst">${T(`Stock : ${x.left}/${x.st}`, `Stock: ${x.left}/${x.st}`)}</small>` : ''}
      <button class="btn sm${can ? ' primary' : ''}" data-act="shop-ask" data-id="${x.id}" ${can ? '' : 'disabled'}>${own ? T('Acheté', 'Owned') : out ? T('Épuisé', 'Sold out') : noRaid ? T('Raid requis', 'Needs a raid') : full ? (x.id === 'treat' ? T('Pas de compagnon', 'No companion') : T('Coffre plein', 'Chest full')) : g < x.p ? T(`Encore ${x.p - g}`, `${x.p - g} more`) : T('Acheter', 'Buy')}</button></div>`; };
  return `<div class="shhead"><img class="shman" data-act="barn-tap" src="shop/barnabe.webp" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="shmanph" style="display:none">${goldIc(64)}</span>
      <div class="shbub"><b>${T('Barnabé le colporteur', 'Barnaby the peddler')}</b><span>« ${esc(T(w.line[0], w.line[1]))} »</span></div><button class="btn sm shx" data-act="close">✕</button></div>
    <div class="shgold">${goldIc(26)}<b>${g.toLocaleString(LOC())}</b><span>${T('Or', 'Gold')}</span>${ib(T('L\'Or', 'Gold'), T(`L'Or se gagne en t'entraînant : +${GOLD.wo} par séance d'au moins 3 séries, 2 par jour au maximum (+${GOLD.pr} par record, 3 au maximum), +${GOLD.q} par quête du jour, de 50 à 150 au bout du défi de la semaine, 150 à 400 pour un boss du mois si tu choisis l'Or, +${GOLD2.raid} par raid réussi, +${GOLD2.ch} par défi gagné, +${GOLD2.med} par médaille, +${GOLD2.story} par chapitre d'histoire, et dans chaque coffre (plus il est rare, plus il y en a). Il ne compte dans aucun classement, et il ne s'achète jamais avec de l'argent réel.`, `Gold is earned by training: +${GOLD.wo} per workout of at least 3 sets, 2 per day max (+${GOLD.pr} per record, 3 max), +${GOLD.q} per daily quest, 50 to 150 at the end of the weekly challenge, 150 to 400 for a monthly boss if you pick the Gold, +${GOLD2.raid} per cleared raid, +${GOLD2.ch} per challenge won, +${GOLD2.med} per medal, +${GOLD2.story} per story chapter, and in every chest (the rarer, the more). It counts in no ranking, and can never be bought with real money.`))}${(+S.gkey || 0) ? `<span class="shkey">${keyIc(20)} ×${S.gkey}</span>` : ''}</div>
    ${chestsPending().length ? `<button class="btn block chbtn" style="--cc:${CHR[chestsPending()[0].rar][2]};margin-top:10px;display:flex;align-items:center;justify-content:center;gap:8px" data-act="chest-open" data-id="${chestsPending()[0].id}"><span style="width:30px;height:30px;display:inline-flex">${chestSvg(chestsPending()[0].rar, 30)}</span> ${T(`Ouvrir mes coffres (${chestsPending().length})`, `Open my chests (${chestsPending().length})`)}</button>` : ''}
    <div class="sec-t" style="margin:14px 0 8px">${T('CETTE SEMAINE', 'THIS WEEK')} <span class="muted" style="font-weight:600;letter-spacing:0">· ${T('nouveau stock lundi', 'new stock Monday')}</span></div>
    <div class="shgrid">${w.items.filter(x => !INV[x.id]).map(x => card(x)).join('')}</div>
    <div class="sec-t" style="margin:16px 0 8px">${T('OBJETS SPÉCIAUX', 'SPECIAL ITEMS')}</div>
    <div class="shgrid">${w.items.filter(x => INV[x.id]).map(x => card(x)).join('')}</div>
    <div class="sec-t" style="margin:16px 0 8px">${T('CADRE DE LA SEMAINE', 'FRAME OF THE WEEK')} <span class="muted" style="font-weight:600;letter-spacing:0">· ${T(`partis ${shopLeft()}`, `gone ${shopLeft()}`)}</span></div>
    <div class="shgrid">${w.frames.map(f => card(f, true)).join('')}</div>
    <p class="muted" style="font-size:11.5px;margin:8px 0 0">${T(`Chaque semaine, Barnabé apporte un cadre parmi ${SHOP_FR.length}. Une fois achetés, ils sont à toi pour toujours. Sinon… il faudra attendre qu'il les ramène.`, `Each week, Barnaby brings one frame out of ${SHOP_FR.length}. Once bought, they're yours forever. Otherwise… you'll have to wait for him to bring them back.`)}${(() => { const n = SHOP_FR.filter(f => shopOwn(f.id)).length; return n ? T(` Ta collection : ${n}/${SHOP_FR.length}.`, ` Your collection: ${n}/${SHOP_FR.length}.`) : ''; })()}</p>`;
}
function shopIntro() { // une seule fois : le marchand se présente en haut de la Guilde
  if (!GAME() || S.shopIntro) return '';
  return `<div class="card shintro"><img class="shiman" src="shop/barnabe.webp" alt=""><div style="flex:1;min-width:0"><div class="sysh" style="margin:0 0 2px;color:#f8cf4a;text-align:left;justify-content:flex-start">[ ${T('NOUVEAU', 'NEW')} ]</div><b>${T('Un marchand est arrivé!', 'A merchant has arrived!')}</b><p class="small muted" style="margin:3px 0 8px">${T('Barnabé vend des potions, des objets pour le dé des coffres et des cadres qui changent chaque semaine, contre de l\'Or. Tu gagnes de l\'Or en t\'entraînant.', 'Barnaby sells potions, items for the chest dice and frames that change every week, for Gold. You earn Gold by training.')}</p><div class="row" style="gap:8px"><button class="btn sm primary" data-act="shop">${goldIc(16)} ${T('Voir sa boutique', 'See his shop')}</button><button class="btn sm" data-act="shop-intro-x">${T('Plus tard', 'Later')}</button></div></div></div>`;
}
function shopLeft() { const d = new Date(), left = 7 - dayIdx(d); return left <= 1 ? T('ce soir', 'tonight') : T(`dans ${left} jours`, `in ${left} days`); }
function shopOpen() { useMark('shop'); if (GAME()) { const wk = shopWeek().wk; if (!S.shopIntro || S.shopSeen !== wk) { S.shopSeen = wk; S.shopIntro = 1; save(); } } closeAll(); modal(shopHtml(), {id: 'shopm', onclose: () => { RC = {}; DV++; render(); }}); }
function shopRe() { const sh = document.getElementById('shopm'); if (sh) { const y = sh.scrollTop; sh.innerHTML = shopHtml(); try { iconize(sh); } catch (e) {} sh.scrollTop = y; } }
function shopItem(id) { const w = shopWeek(); return w.items.find(y => y.id === id) || w.frames.find(y => y.id === id) || null; }
function shopAsk(id) {
  const x = shopItem(id); if (!x) return;
  modal(`<div class="shask"><span class="shimg">${itImg(x, 84)}</span><h3 style="margin:8px 0 2px">${esc(itName(x))}</h3><p class="small muted" style="margin:0 0 12px">${esc(itDesc(x))}</p>
    <div class="row" style="gap:8px"><button class="btn" style="flex:1" data-act="close">${T('Annuler', 'Cancel')}</button><button class="btn primary" style="flex:1.4" data-act="shop-buy" data-id="${x.id}">${T('Acheter pour', 'Buy for')} ${goldIc(16)} ${x.p}</button></div>
    <p class="muted center" style="font-size:11.5px;margin:8px 0 0">${T(`Il te restera ${Math.max(0, goldN() - x.p)} Or.`, `You'll have ${Math.max(0, goldN() - x.p)} Gold left.`)}</p></div>`, {id: 'shopask'});
}
function shopChestFix() { // 9.194 : de la 9.188 à la 9.193, un coffre acheté chez Barnabé n'arrivait pas dans les coffres. On livre ceux qui manquent (semaine en cours).
  if (S.fixShop1) return; S.fixShop1 = 1; const w = shopWeek(); if (!S.shop || S.shop.wk !== w.wk || !S.shop.b) return;
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const t0 = +d; let n = 0;
  Object.entries(S.shop.b).forEach(([k, v]) => { const m = /^ch(\d)$/.exec(k); if (!m) return; const rar = +m[1], have = (S.chests || []).filter(c => c && c.shop && c.rar === rar && (+c.t || 0) >= t0).length;
    for (let i = have; i < +v; i++) { (S.chests = S.chests || []).push(chestFill({id: 'shop' + Date.now() + 'f' + i + rar, t: Date.now(), open: false, shop: 1}, rar)); n++; } });
  if (n) { save(); setTimeout(() => notice(T(`Barnabé a retrouvé ${n} coffre${n > 1 ? 's' : ''} que tu avais acheté${n > 1 ? 's' : ''} : ${n > 1 ? 'ils sont' : 'il est'} dans tes coffres`, `Barnaby found ${n} chest${n > 1 ? 's' : ''} you had bought: ${n > 1 ? 'they are' : 'it is'} in your chests`)), 3000); }
}
function shopBuy(id) {
  const x = shopItem(id); if (!x || !(x.p > 0)) return; const g = goldN();
  if (g < x.p) { toast(T('Pas assez d\'Or', 'Not enough Gold')); return; }
  if (shopPotionFull(x)) { toast(Gear.fullTxt()); return; }
  if (x.id === 'scroll' && !(S.guild && S.guild.id)) { toast(T('Le Parchemin sert au raid de ta guilde : rejoins une guilde d’abord.', 'The Scroll is for your guild raid: join a guild first.')); return; }
  if (x.k === 'frame') { if (shopOwn(x.id)) return; (S.shopOwn = S.shopOwn || {})[x.id] = 1; RC = {}; }
  else { if (!x.left) return; const w = shopWeek(); if (!S.shop || S.shop.wk !== w.wk) S.shop = {wk: w.wk, b: {}}; S.shop.b[x.id] = (+S.shop.b[x.id] || 0) + 1; }
  S.gold = g - x.p; closeModal();
  if (x.k === 'force') { S.forceN = (+S.forceN || 0) + 1; save(); toast(T('+1 Élixir de force : bois-le depuis ton sac ou le raid', '+1 Strength elixir: drink it from your bag or the raid')); shopRe(); return; }
  if (x.k === 'mo') {
    if (x.id === 'pack3') { for (let i = 0; i < 3; i++) potAdd('luck'); toast(T(`+3 ${potName('luck')}`, `+3 ${potName('luck')}`)); }
    else if (x.id === 'treat') { const c = compSt(), me = c.own[c.act]; if (me) { me.pd = (+me.pd || 0) + 10; toast(T(`Friandise prête : caresse ${compOf().name} pour lui donner ses 10 cœurs`, `Treat ready: pet ${compOf().name} to give it 10 hearts`)); } }
    else if (INV[x.id]) { invAdd(x.id);
      if (RaidFamiliars.hasItem(x.id)) toast(T(`+1 ${INV[x.id].n[0]} · à choisir avant une attaque de raid`, `+1 ${INV[x.id].n[1]} · select before a raid attack`));
      else toast(T(`+1 ${INV[x.id].n[0]} : utilise-le depuis ton sac de potions`, `+1 ${INV[x.id].n[1]}: use it from your potion bag`)); }
    else if (x.id === 'gdie') { S.gdie = (+S.gdie || 0) + 1; toast(T('+1 Dé doré : choisis-le avant de lancer le dé d\'un coffre', '+1 Golden die: pick it before a chest roll')); }
    save(); shopRe(); return; }
  if (x.k === 'pot') { potAdd(x.pot); save(); toast(T(`+1 ${potName(x.pot)}`, `+1 ${potName(x.pot)}`)); shopRe(); return; }
  if (x.k === 'key') { S.gkey = (+S.gkey || 0) + 1; save(); toast(T('Clé dorée : ton prochain coffre sera au moins Rare', 'Golden key: your next chest will be at least Rare')); shopRe(); return; }
  if (x.k === 'frame') { save(); confetti(80); toast(T(`Cadre « ${itName(x)} » débloqué : équipe-le dans l'Armurerie`, `“${itName(x)}” frame unlocked: equip it in the Armory`)); shopRe(); return; }
  const c = chestFill({id: 'shop' + Date.now(), t: Date.now(), open: false, shop: 1}, x.rar); /* shop : 1 → pas d'XP (économie v2) */ (S.chests = S.chests || []).push(c); save(); toast(T(`${itName(x)} ajouté à tes coffres : ouvre-le quand tu veux`, `${itName(x)} added to your chests: open it whenever you want`)); shopRe();
}
/* Élixir de force : +15 % aux dégâts d'une expédition de raid (guild.js, r11After) */
const FORCE_B = .15, FORCE_H = 24;
const forceOn = () => (+S.forceU || 0) > Date.now();
function forceIc(sz = 40) { return `<img src="pot/force.webp" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false" style="flex:none;object-fit:contain" onerror="this.onerror=null;this.src='pot/big.webp';this.style.filter='hue-rotate(-50deg) saturate(1.6)'">`; }
function forceLeft() { const m = Math.max(0, Math.round(((+S.forceU || 0) - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; }
function forceRow() {
  const pct = Math.round(FORCE_B * 100);
  const n = +S.forceN || 0; if (!n && !forceOn()) return '';
  return `<div class="potrow forcerow">${forceIc(46)}<div class="potrt"><b>${T('Élixir de force', 'Strength elixir')}</b><small>${forceOn() ? `<span style="color:#f87171;font-weight:700">${T(`Actif · +${pct} % dégâts de raid · encore ${forceLeft()}`, `Active · +${pct}% raid damage · ${forceLeft()} left`)}</span>` : T(`+${pct} % de dégâts au raid pendant 24 h`, `+${pct}% raid damage for 24 h`)}</small></div>${n && !forceOn() ? `<button class="btn sm primary" data-act="force-drink">${T('Boire', 'Drink')} ×${n}</button>` : `<b class="potn">×${n}</b>`}</div>`;
}
