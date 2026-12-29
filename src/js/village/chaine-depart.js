/* ---------- La chaîne de départ (29 déc. 2026, idée et ordre du propriétaire) ----------
   Un nouveau joueur reçoit un coffre à la fin de sa première séance. Le coffre paie son premier bâtiment ; chaque bâtiment fini dit à quoi il sert,
   fait essayer une chose, puis le coffre paie le suivant. Cinq bâtiments à la première séance, les deux derniers à la deuxième.
   Règles pures : RuneliftV2.CHAIN, chainNext, chainPay (testées dans tests/village.test.js). Gardé : S.chn (1 ou 2 = nombre de coffres reçus).
   Le coffre paie au moment de bâtir, sans passer par la bourse : rien ne peut être dépensé ailleurs par erreur, rien n'est payé deux fois.
   Les joueurs d'avant n'ont pas S.chn : pour eux, rien ne change. */
const CH_LE = {refuge: ['le Refuge', 'the Refuge'], forge: ['la Forge', 'the Forge'], house: ['ta Maison', 'your House'], alchemy: ['l’Alchimiste', 'the Alchemist'], sanctuary: ['le Sanctuaire', 'the Sanctuary'], runes: ['l’Atelier des Gemmes', 'the Gem Workshop'], monument: ['le Monument', 'the Monument']};
const chLe = id => T(...CH_LE[id]);
/* À quoi ça sert (une phrase), puis la chose à essayer : [poste de l'intérieur, bouton] */
const CH_DIT = {
  refuge: {s: ['Tes familiers vivent ici. Celui que tu choisis t’accompagne et grandit quand tu t’entraînes.', 'Your familiars live here. The one you pick follows you and grows when you train.'], k: 'familiars', b: ['Voir mes familiers', 'See my familiars']},
  forge: {s: ['Ici, tu fabriques tes armes et tes armures, puis tu les améliores.', 'Here you craft your weapons and armor, then upgrade them.'], k: 'craft', b: ['Fabriquer une arme', 'Craft a weapon']},
  house: {s: ['Ta Maison garde ton équipement, tes potions et tes trophées. C’est ici que tu t’équipes.', 'Your House keeps your gear, potions and trophies. This is where you gear up.'], k: 'gear', b: ['Voir mon équipement', 'See my gear']},
  alchemy: {s: ['L’Alchimiste brasse des potions pour tes combats, avec des herbes et du bois.', 'The Alchemist brews potions for your fights, with herbs and wood.'], k: 'recipes', b: ['Brasser une potion', 'Brew a potion']},
  sanctuary: {s: ['Le Sanctuaire donne des bénédictions : un bonus pour un jour, au moment où tu en as besoin.', 'The Sanctuary grants blessings: a one-day bonus, right when you need it.'], k: 'blessings', b: ['Choisir une bénédiction', 'Pick a blessing']},
  runes: {s: ['L’Atelier taille des Gemmes. Posée sur ton arme, une Gemme lui donne un pouvoir de plus.', 'The Workshop cuts Gems. Set in your weapon, a Gem gives it one more power.'], k: 'cut', b: ['Tailler une Gemme', 'Cut a Gem']},
  monument: {s: ['Le Monument est la place de ta guilde : les raids, le chat et les classements.', 'The Monument is your guild’s place: raids, chat and rankings.'], k: '', b: ['Entrer', 'Go inside']}
};
/* Tout nouveau dans le jeu : rien de bâti, pas encore de coffre. Un historique importé (Hevy, Strong) n'y change rien ; quelqu'un qui n'a fait que du cardio,
   des étirements ou de la méditation garde sa Maison d'office, puisque le coffre vient à la fin d'une séance de musculation. */
const chMuscu = () => (S.history || []).some(h => (h.exercises || []).some(e => (e.sets || []).some(s => s.u !== 'c')));
const chNeuf = () => !S.chn && !S.welcomeGift && !Object.values(S.village || {}).some(n => +n >= 1) && (chMuscu() || !((S.history || []).length || (S.stretchLog || []).length || (S.medLog || []).length));
/* Fin de séance : le premier coffre à la première séance, le deuxième à la suivante. Rend le numéro du coffre reçu, ou 0. */
function chSeance() {
  if (!GAME()) return 0;
  if (S.chn === 1) { S.chn = 2; return 2; }
  if (S.welcomeGift) return 0;
  S.welcomeGift = 1; if (Object.entries(S.village || {}).some(([k, n]) => +n > (k === 'house' ? 1 : 0))) return 0; /* village déjà commencé : rien */
  S.chn = 1; return 1;
}
/* Carte de la fin de séance */
function chFinSeance(n) {
  const id = n && RuneliftV2.chainNext(S); if (!id) return '';
  return `<div class="finloot chfin"><span class="sysh">[ ${n === 1 ? T('COFFRE DE DÉPART', 'STARTER CHEST') : T('DEUXIÈME COFFRE', 'SECOND CHEST')} ]</span><b>${n === 1 ? T('De quoi bâtir ton village', 'Enough to build your village') : T('De quoi bâtir tes deux derniers bâtiments', 'Enough to build your last two buildings')}</b><small>${n === 1 ? T('Cinq bâtiments, un à la fois. Tu peux arrêter et reprendre quand tu veux.', 'Five buildings, one at a time. Stop and come back whenever you like.') : T(`On continue avec ${chLe(id)}.`, `Next up: ${chLe(id)}.`)}</small><button class="btn primary block" style="margin-top:6px" data-act="vl-open" data-id="${id}" data-build="1">${ic('hammer', 16)} ${T(`Bâtir ${chLe(id)}`, `Build ${chLe(id)}`)}</button></div>`;
}
/* Barre du haut du Village tant que la chaîne n'est pas finie ; '' = la barre d'objectif habituelle */
function chBarre() {
  if (chNeuf()) return `<button class="vlgoal" data-tab="train"><b>${chMuscu() ? T('Un coffre t’attend à la fin de ta prochaine séance', 'A chest awaits you after your next workout') : T('Un coffre t’attend à la fin de ta première séance', 'A chest awaits you after your first workout')}</b><span class="vlgp">${T('de quoi bâtir ton village', 'enough to build your village')}</span></button>`;
  if (!S.chn) return '';
  const id = RuneliftV2.chainNext(S), [n, t] = RuneliftV2.chainStep(S);
  if (id) return `<button class="vlgoal ready" data-act="vl-open" data-id="${id}" data-build="1"><b>${T(`Coffre de départ : bâtis ${chLe(id)}`, `Starter chest: build ${chLe(id)}`)}</b><span class="vlgp">${T(`${n} sur ${t}`, `${n} of ${t}`)}</span></button>`;
  return S.chn === 1 ? `<button class="vlgoal" data-tab="train"><b>${T('Prochaine séance : un deuxième coffre', 'Next workout: a second chest')}</b><span class="vlgp">${T('de quoi bâtir tes deux derniers bâtiments', 'enough for your last two buildings')}</span></button>` : '';
}
/* De quoi essayer le bâtiment qui vient d'être fini : une fois par bâtiment (clé d'Or « ch-… ») */
function chEssai(id) {
  const V = RuneliftV2, h = Math.max(1, hunter().lvl), c = {forge: () => V.craftCost('weapon', 'heavy', h), alchemy: () => ({herb: 5, wood: 3}), sanctuary: () => ({gold: V.BLESS.forge.gold, herb: V.BLESS.forge.herb}), runes: () => V.runeCost(Object.keys(V.RUNES)[0], 1)}[id];
  if (!c) return null;
  const g = c(); if (!goldAdd('ch-' + id, g.gold || 0)) return null;
  for (const k of ['ore', 'wood', 'herb']) if (g[k]) matAdd(k, g[k]);
  return g;
}
/* Fenêtre « Construit » d'un bâtiment de la chaîne (contenu de .vldone ; image et titre viennent de village.js) */
function chFini(id, g) {
  const D = CH_DIT[id], nx = RuneliftV2.chainNext(S), [n, t] = RuneliftV2.chainStep(S);
  const gt = g ? [g.gold ? T(`${g.gold} Or`, `${g.gold} Gold`) : '', ...['ore', 'wood', 'herb'].filter(k => g[k]).map(k => `${g[k]} ${matName(k, g[k])}`)].filter(Boolean).join(', ') : '';
  const fin = nx ? '' : S.chn === 1 ? T('Tes cinq premiers bâtiments sont debout. Après ta prochaine séance, un deuxième coffre paiera les deux derniers.', 'Your first five buildings are up. After your next workout, a second chest pays for the last two.') : T('Tout ton village est debout! Maintenant, c’est à toi de l’améliorer.', 'Your whole village is up! Now it’s yours to upgrade.');
  return `<p style="line-height:1.45">${esc(T(...D.s))}</p>${gt ? `<p class="small" style="margin:0 0 8px;color:#f0d49c">${T('Pour essayer', 'To try it')}${CLN()} ${gt}</p>` : ''}
    <div class="chpas" aria-label="${T(`${n} sur ${t}`, `${n} of ${t}`)}">${Array.from({length: t}, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</div>${fin ? `<p class="small" style="margin:0 0 10px">${fin}</p>` : ''}
    <button class="btn primary block" data-act="vl-essai" data-id="${id}">${id === 'refuge' && !Object.keys((S.comp && S.comp.own) || {}).length ? T('Voir mon œuf mystère', 'See my mystery egg') : T(...D.b)}</button>${nx ? `<button class="btn block" style="margin-top:8px" data-act="vl-open" data-id="${nx}" data-build="1">${ic('hammer', 16)} ${T(`Continuer : bâtir ${chLe(nx)}`, `Keep going: build ${chLe(nx)}`)}</button>` : `<button class="btn block" style="margin-top:8px" data-act="close">${T('Fermer', 'Close')}</button>`}`;
}
/* Ligne de la carte « Bien démarrer » */
function chGuide() {
  if (!GAME() || !S.chn) return null;
  const id = RuneliftV2.chainNext(S), [n, t] = RuneliftV2.chainStep(S);
  return [!id, T('Bâtis ton village', 'Build your village'), id ? T(`${n} sur ${t} : le coffre de départ paie ${chLe(id)}`, `${n} of ${t}: the starter chest pays for ${chLe(id)}`) : T('Tes bâtiments du coffre de départ sont debout', 'Your starter chest buildings are up'), id ? `data-act="vl-open" data-id="${id}" data-build="1"` : ''];
}
