'use strict';
/* 12.155.0 : menus de restaurants (Canada), valeurs officielles par article et par format.
   Petit fichier de départ : seulement des articles dont deux sources concordent (décembre 2026). Le reste vient de la base partagée
   (Firestore « resto », seulement des fiches lues sur une source officielle) ou d'une capture de la fiche du resto lue par le coach.
   Chaque article : [chaîne, nom fr, nom en, kcal, protéines g, glucides g, lipides g]. Le format est dans le nom, entre parenthèses.
   Rien ici n'appelle index.html au chargement. */
const RESTO_CH = {
  mcd: {n: "McDonald's", s: 'mcdonalds.com', re: /\bmc ?do\b|mcdo|mcdonald|mc donald/i},
  tim: {n: 'Tim Hortons', s: 'timhortons.ca', re: /\btim\b|tim ?hortons?|timmies/i},
  aw: {n: 'A&W', s: 'aw.ca', re: /\ba ?& ?w\b|\ba and w\b/i},
  sub: {n: 'Subway', s: 'subway.com', re: /subway/i}
};
const RESTO_V = '2026-12-16';
const RESTO_IT = [
  ['mcd', 'Big Mac', 'Big Mac', 570, 24, 46, 32],
  ['mcd', 'Double Big Mac', 'Double Big Mac', 740, 38, 48, 44],
  ['mcd', 'Quart de livre avec fromage', 'Quarter Pounder with Cheese', 530, 29, 41, 27],
  ['mcd', 'Double quart de livre avec fromage', 'Double Quarter Pounder with Cheese', 750, 47, 42, 44],
  ['mcd', 'McDouble', 'McDouble', 380, 21, 34, 18],
  ['mcd', 'Cheeseburger', 'Cheeseburger', 290, 14, 32, 12],
  ['mcd', 'Hamburger', 'Hamburger', 240, 12, 32, 8],
  ['mcd', 'McPoulet', 'McChicken', 480, 16, 45, 27],
  ['mcd', 'Poulet Junior', 'Junior Chicken', 380, 12, 36, 21],
  ['mcd', 'McCroustillant', 'McCrispy', 520, 29, 44, 26],
  ['mcd', 'Filet-O-Fish', 'Filet-O-Fish', 400, 14, 40, 20],
  ['mcd', 'Œuf McMuffin', 'Egg McMuffin', 290, 16, 28, 11],
  ['mcd', 'Saucisse McMuffin', 'Sausage McMuffin', 370, 15, 28, 22],
  ['mcd', 'Galette de pommes de terre', 'Hash Browns', 160, 1, 16, 10],
  ['mcd', 'Poutine au poulet Buffalo épicé (Grand)', 'Spicy Buffalo Chicken Poutine (Large)', 2020, 65, 239, 91],
  ['mcd', 'Poutine au poulet Buffalo épicé (Classique)', 'Spicy Buffalo Chicken Poutine (Regular)', 1010, 33, 120, 46],
  ['tim', 'Beigne trempé au miel', 'Honey Dip Donut', 250, 4, 41, 7],
  ['tim', 'Cruller au miel', 'Honey Cruller Donut', 320, 2, 30, 22],
  ['tim', 'Timbits trempé au miel (1)', 'Honey Dip Timbit (1)', 50, 1, 8, 2],
  ['tim', 'Timbits gâteau d’anniversaire (1)', 'Birthday Cake Timbit (1)', 80, 1, 13, 3],
  ['tim', 'Timbits glacé au chocolat (1)', 'Chocolate Glazed Timbit (1)', 80, 1, 11, 4],
  ['tim', 'Timbits à l’ancienne glacé (1)', 'Old Fashioned Glazed Timbit (1)', 80, 1, 12, 4],
  ['tim', 'Timbits à l’ancienne nature (1)', 'Old Fashioned Plain Timbit (1)', 60, 1, 8, 4],
  ['tim', 'Timbits à la crème sure glacé (1)', 'Sour Cream Glazed Timbit (1)', 90, 1, 11, 5]
];
/* Mots de format : le même article en deux formats ne doit jamais se confondre */
const RESTO_SZ = [['grand', /\b(grande?s?|large|lg|xl|extra)\b/i], ['classique', /\b(classiques?|r[ée]guli[eè]re?s?|regular|normale?s?|moyenne?s?|medium)\b/i], ['petit', /\b(petite?s?|small|mini)\b/i]];
const restoNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/[^a-z0-9& ]+/g, ' ').replace(/\s+/g, ' ').trim();
const restoSize = s => { const x = String(s || ''); const m = RESTO_SZ.find(([, re]) => re.test(x)); return m ? m[0] : ''; };
function restoChain(text) { const t = String(text || ''); return Object.keys(RESTO_CH).find(k => RESTO_CH[k].re.test(t)) || ''; }
/* Mots qui changent l'article (« Big Mac bacon », « McPoulet épicé », « sans fromage ») : s'ils ne sont pas dans le nom, on ne reconnaît pas l'article */
const RESTO_MOD = new Set(['sans', 'no', 'without', 'extra', 'double', 'triple', 'bacon', 'epice', 'epicee', 'epices', 'spicy', 'deluxe', 'bbq', 'mega', 'mighty', 'ranch', 'grille', 'grilled', 'croustillant', 'crispy', 'fromage', 'cheese', 'poulet', 'chicken', 'oeuf', 'egg', 'saucisse', 'sausage', 'mini', 'junior', 'jr', 'big', 'grand']);
const RESTO_STOP = new Set(['le', 'la', 'les', 'de', 'du', 'des', 'au', 'aux', 'a', 'un', 'une', 'et', 'avec', 'with', 'the', 'of', 'and', 'chez', 'format', 'size', 'grand', 'grande', 'large', 'classique', 'regulier', 'reguliere', 'regular', 'moyen', 'moyenne', 'medium', 'petit', 'petite', 'small', 'mc', 'do', 'mcdo', 'mcdonald', 'mcdonalds', 'tim', 'hortons']);
const restoWords = s => restoNorm(s).split(' ').filter(w => w.length > 1 && !RESTO_STOP.has(w));
/* Article de départ le plus proche d'un texte (« grande poutine buffalo du mcdo ») : chaîne et format doivent concorder, et tous les mots du nom de l'article doivent être dans le texte (en français ou en anglais) */
function restoFind(text, list) {
  const ch = restoChain(text), sz = restoSize(text), tw = new Set(restoWords(text)); if (!tw.size) return null;
  let best = null, bs = 0;
  const mods = restoNorm(text).split(' ').filter(w => RESTO_MOD.has(w));
  (list || RESTO_IT).forEach(it => { if (ch && it[0] !== ch) return; const isz = restoSize(it[1] + ' ' + it[2]);
    if (isz && sz && isz !== sz) return; if (isz && !sz) return; /* format non dit : on ne devine pas */
    const nmw = new Set(restoNorm(it[1] + ' ' + it[2]).split(' ')); if (!isz && sz && !(sz === 'grand' && nmw.has('grand'))) return; /* « Grand Big Mac » n'est pas le Big Mac */
    if (mods.some(w => !nmw.has(w))) return;
    [it[1], it[2]].forEach(nm => { const ws = restoWords(nm.replace(/\([^)]*\)/g, '')); if (!ws.length) return; const hitN = ws.filter(w => tw.has(w)).length; const r = hitN / ws.length, sc = r + hitN * .01;
      if ((ws.length === 1 ? hitN === 1 : hitN >= 2 && r >= .5) && sc > bs) { bs = sc; best = it; } }); });
  return best;
}
if (typeof module !== 'undefined') module.exports = {RESTO_CH, RESTO_IT, RESTO_V, restoNorm, restoSize, restoChain, restoFind, restoWords};
