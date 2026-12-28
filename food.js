'use strict';
/* Runelift : journal alimentaire (12.110.0 et suivantes).
   Sorti de index.html en 12.127.0 (audit du 15 déc.) : chargé avant le grand script ; rien ici ne doit appeler index.html au chargement,
   seulement dans des fonctions (T, S, render… existent quand elles sont appelées). */
/* ===================== 12.110.0 : Journal alimentaire (façon MyFitnessPal) =====================
   S.food = {log: {'AAAA-MM-JJ': [entrée]}, mine: [aliment]}.
   Entrée = {id, m (0 déjeuner, 1 dîner, 2 souper, 3 collations), n, b (marque), per {k, p, c, f} pour 100 g/ml, q (quantité), ul (unité), ug (g par unité)}.
   Aliment = {id, n, b, code, per, srv [{l, g}], last} ; « Mes aliments » garde ceux qu'on a utilisés ou écrits à la main.
   Sources : aliments de base (FD_GEN, valeurs moyennes pour 100 g), Open Food Facts (recherche et code-barres, sans clé), entrée à la main.
   Le total du jour va dans S.body (e.n.kcal, e.n.prot, e.n.j = 1) : la dépense réelle (nutriPlan) en profite.
   12.111.0 : per peut avoir fi (fibres g), su (sucres g), na (sodium mg) ; S.food.meals = repas enregistrés [{id, n, it, last}] ; S.food.w = {jour: verres d'eau} ;
   ajout rapide = entrée ref 'q' ; les jours futurs (planifiés) n'écrivent pas S.body (fdCatch le fait le jour venu). */
const FD_MEALS = [['Déjeuner', 'Breakfast'], ['Dîner', 'Lunch'], ['Souper', 'Dinner'], ['Collations', 'Snacks']];
/* [clé, français, anglais, kcal, protéines, glucides, lipides (pour 100 g), portion en g, portion fr, portion en] */
const FD_GEN = [
  ['pomme', 'Pomme', 'Apple', 52, .3, 14, .2, 182, '1 pomme moyenne', '1 medium apple'], ['banane', 'Banane', 'Banana', 89, 1.1, 23, .3, 118, '1 banane moyenne', '1 medium banana'],
  ['orange', 'Orange', 'Orange', 47, .9, 12, .1, 131, '1 orange', '1 orange'], ['fraises', 'Fraises', 'Strawberries', 32, .7, 7.7, .3, 150, '1 tasse', '1 cup'],
  ['bleuets', 'Bleuets', 'Blueberries', 57, .7, 14, .3, 148, '1 tasse', '1 cup'], ['raisins', 'Raisins', 'Grapes', 69, .7, 18, .2, 151, '1 tasse', '1 cup'],
  ['ananas', 'Ananas', 'Pineapple', 50, .5, 13, .1, 165, '1 tasse', '1 cup'], ['mangue', 'Mangue', 'Mango', 60, .8, 15, .4, 165, '1 tasse', '1 cup'],
  ['poire', 'Poire', 'Pear', 57, .4, 15, .1, 178, '1 poire', '1 pear'], ['kiwi', 'Kiwi', 'Kiwi', 61, 1.1, 15, .5, 69, '1 kiwi', '1 kiwi'],
  ['melon', 'Melon d’eau', 'Watermelon', 30, .6, 7.6, .2, 152, '1 tasse', '1 cup'], ['avocat', 'Avocat', 'Avocado', 160, 2, 8.5, 15, 150, '1 avocat', '1 avocado'],
  ['brocoli', 'Brocoli', 'Broccoli', 34, 2.8, 7, .4, 91, '1 tasse', '1 cup'], ['carotte', 'Carotte', 'Carrot', 41, .9, 10, .2, 61, '1 carotte', '1 carrot'],
  ['epinards', 'Épinards', 'Spinach', 23, 2.9, 3.6, .4, 30, '1 tasse', '1 cup'], ['laitue', 'Laitue', 'Lettuce', 15, 1.4, 2.9, .2, 47, '1 tasse', '1 cup'],
  ['tomate', 'Tomate', 'Tomato', 18, .9, 3.9, .2, 123, '1 tomate', '1 tomato'], ['concombre', 'Concombre', 'Cucumber', 15, .7, 3.6, .1, 104, '1/2 concombre', '1/2 cucumber'],
  ['poivron', 'Poivron', 'Bell pepper', 26, 1, 6, .3, 120, '1 poivron', '1 pepper'], ['oignon', 'Oignon', 'Onion', 40, 1.1, 9.3, .1, 110, '1 oignon', '1 onion'],
  ['champignons', 'Champignons', 'Mushrooms', 22, 3.1, 3.3, .3, 70, '1 tasse', '1 cup'], ['haricots-verts', 'Haricots verts', 'Green beans', 31, 1.8, 7, .2, 100, '1 tasse', '1 cup'],
  ['mais', 'Maïs', 'Corn', 86, 3.3, 19, 1.4, 145, '1 tasse', '1 cup'], ['pois', 'Petits pois', 'Green peas', 81, 5.4, 14, .4, 145, '1 tasse', '1 cup'],
  ['patate', 'Pomme de terre cuite', 'Potato, baked', 93, 2.5, 21, .1, 173, '1 moyenne', '1 medium'], ['patate-douce', 'Patate douce cuite', 'Sweet potato, baked', 90, 2, 21, .2, 114, '1 moyenne', '1 medium'],
  ['frites', 'Frites', 'French fries', 312, 3.4, 41, 15, 117, '1 portion moyenne', '1 medium serving'],
  ['riz-blanc', 'Riz blanc cuit', 'White rice, cooked', 130, 2.7, 28, .3, 158, '1 tasse', '1 cup'], ['riz-brun', 'Riz brun cuit', 'Brown rice, cooked', 123, 2.7, 26, 1, 195, '1 tasse', '1 cup'],
  ['pates', 'Pâtes cuites', 'Pasta, cooked', 158, 5.8, 31, .9, 140, '1 tasse', '1 cup'], ['quinoa', 'Quinoa cuit', 'Quinoa, cooked', 120, 4.4, 21, 1.9, 185, '1 tasse', '1 cup'],
  ['avoine', 'Flocons d’avoine (secs)', 'Rolled oats (dry)', 389, 17, 66, 6.9, 40, '1/2 tasse', '1/2 cup'], ['gruau', 'Gruau cuit à l’eau', 'Oatmeal, cooked with water', 71, 2.5, 12, 1.5, 234, '1 tasse', '1 cup'],
  ['pain-blanc', 'Pain blanc', 'White bread', 265, 9, 49, 3.2, 30, '1 tranche', '1 slice'], ['pain-ble', 'Pain de blé entier', 'Whole wheat bread', 247, 13, 41, 3.4, 32, '1 tranche', '1 slice'],
  ['bagel', 'Bagel', 'Bagel', 257, 10, 50, 1.7, 105, '1 bagel', '1 bagel'], ['tortilla', 'Tortilla de blé', 'Flour tortilla', 312, 8.3, 52, 7.7, 45, '1 tortilla', '1 tortilla'],
  ['cereales', 'Céréales sucrées', 'Sweetened cereal', 380, 7, 84, 3, 30, '1 tasse', '1 cup'], ['granola', 'Granola', 'Granola', 471, 10, 64, 20, 55, '1/2 tasse', '1/2 cup'],
  ['oeuf', 'Œuf entier', 'Whole egg', 143, 13, .7, 9.5, 50, '1 gros œuf', '1 large egg'], ['blanc-oeuf', 'Blanc d’œuf', 'Egg white', 52, 11, .7, .2, 33, '1 blanc', '1 white'],
  ['poulet', 'Poitrine de poulet cuite', 'Chicken breast, cooked', 165, 31, 0, 3.6, 120, '1 portion (120 g)', '1 serving (120 g)'], ['poulet-cuisse', 'Cuisse de poulet cuite', 'Chicken thigh, cooked', 209, 26, 0, 11, 100, '1 cuisse', '1 thigh'],
  ['dinde', 'Dinde hachée cuite', 'Ground turkey, cooked', 203, 27, 0, 10, 100, '100 g', '100 g'], ['boeuf-hache', 'Bœuf haché mi-maigre cuit', 'Ground beef, medium, cooked', 254, 26, 0, 17, 100, '100 g', '100 g'],
  ['boeuf-maigre', 'Bœuf haché maigre cuit', 'Lean ground beef, cooked', 218, 27, 0, 12, 100, '100 g', '100 g'], ['steak', 'Steak (surlonge) cuit', 'Sirloin steak, cooked', 206, 30, 0, 9, 170, '1 steak (170 g)', '1 steak (170 g)'],
  ['porc', 'Longe de porc cuite', 'Pork loin, cooked', 242, 27, 0, 14, 120, '1 côtelette', '1 chop'], ['bacon', 'Bacon cuit', 'Bacon, cooked', 541, 37, 1.4, 42, 8, '1 tranche', '1 slice'],
  ['jambon', 'Jambon tranché', 'Sliced ham', 145, 21, 1.5, 6, 28, '1 tranche', '1 slice'], ['saucisse', 'Saucisse de porc cuite', 'Pork sausage, cooked', 301, 17, 1.4, 25, 75, '1 saucisse', '1 sausage'],
  ['saumon', 'Saumon cuit', 'Salmon, cooked', 206, 22, 0, 12, 150, '1 filet', '1 fillet'], ['thon', 'Thon en conserve (eau)', 'Canned tuna (water)', 116, 26, 0, .8, 120, '1 boîte égouttée', '1 can, drained'],
  ['tilapia', 'Poisson blanc cuit', 'White fish, cooked', 128, 26, 0, 2.7, 120, '1 filet', '1 fillet'], ['crevettes', 'Crevettes cuites', 'Shrimp, cooked', 99, 24, .2, .3, 85, '1 portion', '1 serving'],
  ['tofu', 'Tofu ferme', 'Firm tofu', 144, 17, 2.8, 8.7, 100, '100 g', '100 g'], ['lentilles', 'Lentilles cuites', 'Lentils, cooked', 116, 9, 20, .4, 198, '1 tasse', '1 cup'],
  ['pois-chiches', 'Pois chiches cuits', 'Chickpeas, cooked', 164, 8.9, 27, 2.6, 164, '1 tasse', '1 cup'], ['haricots-noirs', 'Haricots noirs cuits', 'Black beans, cooked', 132, 8.9, 24, .5, 172, '1 tasse', '1 cup'],
  ['lait2', 'Lait 2 %', 'Milk 2%', 50, 3.3, 4.8, 2, 250, '1 tasse (250 ml)', '1 cup (250 ml)'], ['lait-ecreme', 'Lait écrémé', 'Skim milk', 34, 3.4, 5, .1, 250, '1 tasse (250 ml)', '1 cup (250 ml)'],
  ['lait-entier', 'Lait 3,25 %', 'Whole milk', 61, 3.2, 4.8, 3.3, 250, '1 tasse (250 ml)', '1 cup (250 ml)'], ['boisson-amande', 'Boisson d’amande non sucrée', 'Unsweetened almond milk', 15, .6, .3, 1.2, 250, '1 tasse (250 ml)', '1 cup (250 ml)'],
  ['yogourt-grec', 'Yogourt grec nature 0 %', 'Plain Greek yogurt 0%', 59, 10, 3.6, .4, 175, '3/4 tasse', '3/4 cup'], ['yogourt', 'Yogourt aux fruits', 'Fruit yogurt', 99, 4, 17, 1.5, 100, '1 pot (100 g)', '1 cup (100 g)'],
  ['cottage', 'Fromage cottage 2 %', 'Cottage cheese 2%', 84, 11, 4.3, 2.3, 113, '1/2 tasse', '1/2 cup'], ['cheddar', 'Fromage cheddar', 'Cheddar cheese', 403, 25, 1.3, 33, 30, '1 portion (30 g)', '1 serving (30 g)'],
  ['mozzarella', 'Mozzarella', 'Mozzarella', 280, 28, 3.1, 17, 30, '1 portion (30 g)', '1 serving (30 g)'], ['beurre', 'Beurre', 'Butter', 717, .9, .1, 81, 14, '1 c. à soupe', '1 tbsp'],
  ['huile', 'Huile d’olive', 'Olive oil', 884, 0, 0, 100, 14, '1 c. à soupe', '1 tbsp'], ['beurre-arachide', 'Beurre d’arachide', 'Peanut butter', 588, 25, 20, 50, 32, '2 c. à soupe', '2 tbsp'],
  ['amandes', 'Amandes', 'Almonds', 579, 21, 22, 50, 28, '1 poignée (28 g)', '1 handful (28 g)'], ['noix', 'Noix de Grenoble', 'Walnuts', 654, 15, 14, 65, 28, '1 poignée (28 g)', '1 handful (28 g)'],
  ['arachides', 'Arachides', 'Peanuts', 567, 26, 16, 49, 28, '1 poignée (28 g)', '1 handful (28 g)'], ['whey', 'Protéine en poudre (whey)', 'Whey protein powder', 400, 80, 8, 6, 30, '1 mesure (30 g)', '1 scoop (30 g)'],
  ['barre-prot', 'Barre protéinée', 'Protein bar', 360, 33, 40, 12, 60, '1 barre', '1 bar'], ['hummus', 'Houmous', 'Hummus', 166, 7.9, 14, 9.6, 30, '2 c. à soupe', '2 tbsp'],
  ['mayonnaise', 'Mayonnaise', 'Mayonnaise', 680, 1, .6, 75, 14, '1 c. à soupe', '1 tbsp'], ['ketchup', 'Ketchup', 'Ketchup', 101, 1, 27, .1, 17, '1 c. à soupe', '1 tbsp'],
  ['sirop-erable', 'Sirop d’érable', 'Maple syrup', 260, 0, 67, .1, 20, '1 c. à soupe', '1 tbsp'], ['sucre', 'Sucre', 'Sugar', 387, 0, 100, 0, 4, '1 c. à thé', '1 tsp'],
  ['miel', 'Miel', 'Honey', 304, .3, 82, 0, 21, '1 c. à soupe', '1 tbsp'], ['confiture', 'Confiture', 'Jam', 278, .4, 69, .1, 20, '1 c. à soupe', '1 tbsp'],
  ['chocolat-noir', 'Chocolat noir 70 %', 'Dark chocolate 70%', 598, 7.8, 46, 43, 20, '2 carrés', '2 squares'], ['croustilles', 'Croustilles', 'Potato chips', 536, 7, 53, 34, 28, '1 petit sac (28 g)', '1 small bag (28 g)'],
  ['popcorn', 'Maïs soufflé nature', 'Plain popcorn', 387, 13, 78, 4.5, 24, '3 tasses', '3 cups'], ['biscuit', 'Biscuit aux brisures de chocolat', 'Chocolate chip cookie', 488, 5, 64, 24, 15, '1 biscuit', '1 cookie'],
  ['muffin', 'Muffin', 'Muffin', 377, 5.5, 54, 16, 113, '1 muffin', '1 muffin'], ['pizza', 'Pizza au fromage', 'Cheese pizza', 266, 11, 33, 10, 107, '1 pointe', '1 slice'],
  ['hamburger', 'Hamburger (restaurant)', 'Hamburger (fast food)', 254, 13, 30, 9, 110, '1 hamburger', '1 burger'], ['poutine', 'Poutine', 'Poutine', 230, 6.5, 25, 12, 350, '1 portion moyenne', '1 medium serving'],
  ['sushi', 'Sushi (maki)', 'Sushi roll', 150, 5, 28, 1.5, 30, '1 morceau', '1 piece'], ['soupe', 'Soupe aux légumes', 'Vegetable soup', 30, 1.2, 5, .6, 250, '1 bol', '1 bowl'],
  ['jus-orange', 'Jus d’orange', 'Orange juice', 45, .7, 10, .2, 250, '1 verre (250 ml)', '1 glass (250 ml)'], ['boisson-gazeuse', 'Boisson gazeuse', 'Soft drink', 41, 0, 10.6, 0, 355, '1 canette', '1 can'],
  ['cafe', 'Café noir', 'Black coffee', 1, .1, 0, 0, 250, '1 tasse', '1 cup'], ['creme-cafe', 'Crème 10 %', 'Half-and-half 10%', 118, 3, 4.3, 10, 15, '1 c. à soupe', '1 tbsp'],
  ['biere', 'Bière', 'Beer', 43, .5, 3.6, 0, 355, '1 bouteille', '1 bottle'], ['vin', 'Vin rouge', 'Red wine', 85, .1, 2.6, 0, 150, '1 verre', '1 glass']
];
const fdGen = g => ({id: 'g:' + g[0], n: T(g[1], g[2]), per: {k: g[3], p: g[4], c: g[5], f: g[6]}, srv: [{l: T(g[8], g[9]), g: g[7]}], gen: 1});
/* ---------- Aliments de Santé Canada (12.172.0) ----------
   foods-ca.json (Fichier canadien sur les éléments nutritifs, 2026, fait par scripts/build_cnf.py) : chargé à l'ouverture du journal, puis gardé hors ligne par le service worker.
   it = [code, fr, en, autres mots, rang de base, valeurs pour 100 g dans l'ordre de nut, portions à plat (n° dans por, grammes)]. Aliment : id « k:<code> ». Les valeurs ne sont jamais modifiées (condition de Santé Canada). */
let caD = null, caP = null, caQ = '', caN = 8;
function caLoad() {
  if (caD) return Promise.resolve(caD);
  return caP = caP || fetch('foods-ca.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { d.by = new Map(d.it.map(x => ['k:' + x[0], x])); return caD = d; }).catch(() => { caP = null; return null; });
}
const caStem = w => w.length > 3 ? w.replace(/(?:s|x)$/, '') : w;
const caWords = s => (norm(s).replace(/œ/g, 'oe').match(/[a-z0-9]+/g) || []).map(caStem);
const CA_STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'a', 'au', 'aux', 'en', 'et', 'd', 'l', 'avec', 'of', 'the', 'with', 'and', 'in']);
const caFood = x => { const d = caD, per = {}; d.nut.forEach((k, i) => { if (x[5][i] != null) per[k] = x[5][i]; }); const srv = []; for (let i = 0; i < x[6].length; i += 2) srv.push({l: T(...d.por[x[6][i]]), g: x[6][i + 1]}); return {id: 'k:' + x[0], n: T(x[1], x[2]), per, srv}; };
const caById = id => { const x = caD && caD.by.get(id); return x ? caFood(x) : null; };
function caSearch(q, max = 40) {
  const ws = [...new Set(caWords(q).filter(w => !CA_STOP.has(w)))]; if (!caD || !ws.length || ws.join('').length < 2) return [];
  const pos = (L, w) => { let b = 0; for (let i = 0; i < L.length; i++) { const s = (L[i] === w ? 3 : w.length >= 2 && L[i].startsWith(w) ? 1.6 : 0) - Math.min(i, 8) * .22; if (s > b) b = s; } return b; };
  const out = [];
  for (const x of caD.it) {
    const k = x.k || (x.k = [caWords(x[1]), caWords(x[2]), caWords(x[3])]); let best = 0;
    for (let l = 0; l < 2; l++) { let s = 0; for (const w of ws) { const v = pos(k[l], w) || (k[2].includes(w) ? 2 : w.length > 3 && k[2].some(y => y.startsWith(w)) ? 1.2 : 0); if (!v) { s = 0; break; } s += v; } if (s) { if (ws.includes(k[l][0])) s += 2; if (s > best) best = s; } }
    if (best) out.push([best + x[4], x]);
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, max).map(y => caFood(y[1]));
}
const FD = () => { const f = S.food = S.food && typeof S.food === 'object' ? S.food : {}; f.log = f.log || {}; f.mine = f.mine || []; return f; };
const fdDay = d => FD().log[d] || [];
/* 12.193.0 : plan de repas : aliments « prévus » (S.food.plan[jour]), jamais comptés tant qu'ils ne sont pas cochés */
const fdNbPl = n => `${n} ${T(n > 1 ? 'aliments prévus' : 'aliment prévu', n > 1 ? 'planned foods' : 'planned food')}`;
/* 12.199.0 : le plan de repas est une option du journal (fdO('plan'), activée par défaut) ; coupée, les prévus restent gardés mais cachés */
const fdPlOn = () => fdO('plan');
const fdPlan = d => fdPlOn() ? ((FD().plan || {})[d]) || [] : [];
function fdPlanSet(d, L) { const P = FD().plan = FD().plan || {}; if (L.length) P[d] = L; else delete P[d]; }
function fdPlEat(d, ids) {
  const P = fdPlan(d), E = P.filter(e => ids.includes(e.id)); if (!E.length) return 0;
  const L = FD().log[d] = FD().log[d] || []; E.forEach(e => L.push({...e})); fdPlanSet(d, P.filter(e => !ids.includes(e.id))); fdSync(d); save(); render();
  toast(E.length > 1 ? T(`${E.length} aliments cochés`, `${E.length} foods checked off`) : T(`Coché : ${E[0].n}`, `Checked off: ${E[0].n}`)); return E.length;
}
const fdPlRow = (e, sel) => sel ? fdEntRow(e, sel, 1) : `<div class="fjrw fjplr"><button class="fjchk fjplc" data-act="fd-plchk" data-id="${e.id}" aria-label="${T(`Cocher : ${esc(e.n)} mangé`, `Check off: ${esc(e.n)} eaten`)}"></button><button class="fjrow" data-act="fd-pled" data-id="${e.id}">${e.ref === 'q' ? fdTl('zap', '#facc15') : fdIco(e.n, e.per)}<span class="fjn"><b>${esc(e.n)}</b><span class="small muted">${T('Prévu', 'Planned')} · ${e.b ? esc(e.b) + ' · ' : ''}${fdQty(e)}</span></span><span class="fjk">${Math.round(fdTot(e).k)}<small> kcal</small></span></button></div>`;
/* 27 déc. 2026 : quand on choisit des aliments (sel), ceux qui sont prévus se cochent comme les autres (demande du propriétaire : préparer une journée, puis déplacer, copier ou retirer) */
const fdPlBlock = (d, m, sel) => { const P = fdPlan(d).filter(e => e.m === m); return P.length ? `<div class="fjpls"><div class="fjplh"><span>${T('Prévu', 'Planned')} · ${fdKc(fdSum(P).k)} kcal</span>${P.length > 1 && !sel ? `<button class="btn sm" data-act="fd-plall" data-d="${d}" data-m="${m}">${ic('check', 14)} ${T('Tout cocher', 'Check off all')}</button>` : ''}</div>${P.map(e => fdPlRow(e, sel)).join('')}</div>` : ''; };
const r1 = x => Math.round(x * 10) / 10;
/* Nutriments suivis : [clé dans per, français, anglais, unité, valeur de référence par jour] */
const FD_NUT = [['fi', 'Fibres', 'Fiber', 'g', 30], ['su', 'Sucres', 'Sugars', 'g', 50], ['na', 'Sodium', 'Sodium', 'mg', 2300], ['sat', 'Gras saturés', 'Saturated fat', 'g', 20], ['chol', 'Cholestérol', 'Cholesterol', 'mg', 300], ['pot', 'Potassium', 'Potassium', 'mg', 3400], ['calc', 'Calcium', 'Calcium', 'mg', 1300], ['iron', 'Fer', 'Iron', 'mg', 18], ['mag', 'Magnésium', 'Magnesium', 'mg', 420], ['vita', 'Vitamine A', 'Vitamin A', 'µg', 900], ['vitc', 'Vitamine C', 'Vitamin C', 'mg', 90], ['vitd', 'Vitamine D', 'Vitamin D', 'µg', 20], ['b12', 'Vitamine B12', 'Vitamin B12', 'µg', 2.4]];
const FD_XK = FD_NUT.map(x => x[0]);
const fdTot = e => { const k = (+e.q || 0) * (+e.ug || 0) / 100, p = e.per && typeof e.per === 'object' ? e.per : {}, o = {k: (+p.k || 0) * k, p: (+p.p || 0) * k, c: (+p.c || 0) * k, f: (+p.f || 0) * k}; /* 12.248.0 : un aliment mal formé (import, synchro) compte 0 au lieu de casser toute la page */ FD_XK.forEach(x => { o[x] = p[x] == null ? null : p[x] * k; }); return o; };
const fdSum = list => list.reduce((a, e) => { const t = fdTot(e); a.k += t.k; a.p += t.p; a.c += t.c; a.f += t.f; FD_XK.forEach(x => { if (t[x] != null) { a[x] += t[x]; a[x + 'n']++; } }); return a; }, FD_XK.reduce((o, x) => { o[x] = 0; o[x + 'n'] = 0; return o; }, {k: 0, p: 0, c: 0, f: 0}));
/* 12.147.0 : « 1 tasse » × 2 s'écrit « 2 tasses » pour les unités des aliments de base ; une unité inconnue (produit scanné, écrite à la main) garde « 2 × … » */
const FD_UL = new Set(FD_GEN.flatMap(g => [g[8], g[9]]));
const fdPl = w => /[sxz.]$|^(tbsp|tsp|medium)$/i.test(w) ? w : /,$/.test(w) ? w.slice(0, -1) + 's,' : w === 'tomato' ? 'tomatoes' : /eau$/.test(w) ? w + 'x' : w + 's';
const fdQl = (q, l) => {
  if (+q === 1) return esc(l); const v = DN(r1(q)), m = /^1 ([^(]+?)( \(.*)?$/.exec(l); if (!m || !FD_UL.has(l)) return `${v} × ${esc(l)}`;
  let w = m[1].split(' '); const en = isEN();
  if (en ? q > 1 : q >= 2) { if (en) { const k = Math.max(w.findIndex(x => /,$/.test(x)), -1), i = k < 0 ? w.length - 1 : k; w[i] = w[i] === 'glass' ? 'glasses' : fdPl(w[i]); } else w = w.map((x, i) => !i || /^(gros|petite?|grande?)$/.test(w[0]) && i === 1 || /^(moyen|moyenne|égouttée)$/.test(x) ? fdPl(x) : x); }
  return `${v} ${esc(w.join(' ') + (m[2] || ''))}`;
};
const fdQty = e => e.ug === 1 ? `${DN(r1(e.q))} ${esc(e.ul)}` : fdQl(e.q, e.ul);
/* 12.147.0 : icône de couleur d'un aliment, d'après son nom (fr et en) ; sinon d'après son macro principal */
const FD_IC = [
  ['dumbbell', '#a78bfa', 'whey|caseine|casein|creatine|barres? prot[a-z]*|protein bars?|proteines? en poudre|protein powder|shake'],
  ['milk', '#93c5fd', "laits? (d.|de |au )|(almond|oat|soy|coconut|chocolate) milk"],
  ['nut', '#d08b4c', "beurre d.?(arachide|amande|noix)|(peanut|almond|nut) butter|amande|almond|noix|nuts?|walnut|cashew|cajou|pistach|arachide|peanut|noisette|hazelnut|graine|seeds?|chia|granola"],
  ['eggfried', '#fbbf24', 'oeufs?|œufs?|blancs? d.(oeuf|œuf)|eggs?|omelette'],
  ['pizza', '#f97316', 'pizza'], ['sandwich', '#f59e0b', 'hamburger|burger|sandwich|wrap|hot.?dog|sous.marin|sub|panini|tacos?|burrito|shawarma|poutine'],
  ['soup', '#fb923c', 'soupe|soup|bouillon|broth|chili|ramen|ragout|stew|hummus|houmous'],
  ['fish', '#38bdf8', 'saumon|salmon|thon|tuna|poisson|fish|tilapia|morue|cod|truite|trout|crevettes?|shrimps?|sushis?|sardines?|crabe|crab|homard|lobster'],
  ['drumstick', '#f0a35e', 'poulet|chicken|dinde|turkey|canard|duck|ailes?|wings?|nuggets?|croquettes?'],
  ['ham', '#fb7185', 'jambon|ham|bacon|porc|pork|saucisses?|sausages?|pepperoni|salami|prosciutto'],
  ['beef', '#ef4444', 'boeuf|bœuf|beef|steak|viande|meat|veau|veal|agneau|lamb|bison'],
  ['cookie', '#c58a55', 'biscuits?|cookies?|craquelins?|crackers?|galettes?|croustilles|chips|bretzels?|pretzels?|popcorn|mais souffle|frites|fries'],
  ['icecreamcone', '#f9a8d4', 'creme glacee|glace|ice cream|sorbet|gelato'], ['cakeslice', '#f472b6', 'gateau|cake|muffin|tarte|pie|brownie|beigne|donut|doughnut|crepe|pancakes?|gaufres?|waffles?'],
  ['candy', '#e879f9', 'chocolat|chocolate|bonbons?|candy|sucre|sugar|sirop|syrup|miel|honey|confiture|jam|nutella|caramel'],
  ['milk', '#93c5fd', 'lait|milk|yogourt|yaourt|yogurt|fromage|cheese|cheddar|mozzarella|cottage|feta|parmesan|kefir|creme|cream|half-and-half'],
  ['coffee', '#b98563', 'cafe|coffee|espresso|latte|cappuccino|the|tea|tisane|matcha'],
  ['beer', '#fbbf24', 'biere|beer|cidre|cider'], ['wine', '#be3b5e', 'vin|wine|vodka|rhum|rum|whisky|gin'],
  ['cupsoda', '#fb7185', 'jus|juice|boisson|drink|soda|coke|cola|pepsi|gatorade|smoothie|limonade|lemonade|liqueur'],
  ['carrot', '#fb923c', 'carottes?|carrots?|patates? douces?|sweet potato(es)?|courge|squash|citrouille|pumpkin'], ['wheat', '#d9b46a', 'pommes? de terre|patates?|potato(es)?|riz|rice|pates|pasta|spaghetti|macaroni|nouilles?|noodles?|quinoa|couscous|avoine|oats?|oatmeal|gruau|cereales?|cereal|mais|corn|orge|barley|farine|flour'],
  ['croissant', '#e0a458', 'pain|bread|bagel|tortilla|croissant|toast|pita|baguette|brioche|naan'],
  ['bean', '#84cc16', 'haricots?|beans?|lentilles?|lentils?|pois|peas?|chickpeas?|tofu|tempeh|edamame|soya|soy'],
  ['banana', '#facc15', 'bananes?|banana'], ['cherry', '#f43f5e', 'fraises?|strawberr(y|ies)|framboises?|raspberr(y|ies)|cerises?|cherr(y|ies)|canneberges?|cranberr(y|ies)|grenade|tomates?|tomato(es)?'],
  ['grape', '#8b5cf6', 'bleuets?|blueberr(y|ies)|raisins?|grapes?|mures?|blackberr(y|ies)|prunes?|plums?|dattes?|dates?'],
  ['citrus', '#f59e0b', 'oranges?|citrons?|lemon|limes?|pamplemousse|grapefruit|clementines?|mandarin|ananas|pineapple|mangues?|mango|peches?|peach|abricots?|apricot|kiwis?|melon|watermelon|cantaloup'],
  ['apple', '#ef4444', 'pommes?|apples?|poires?|pears?|compote|fruits?'],
  ['droplet', '#eab308', 'huile|oil'],
  ['salad', '#22c55e', 'salade|salad|laitue|lettuce|epinards?|spinach|brocoli|broccoli|chou|kale|cabbage|chou-fleur|cauliflower|concombre|cucumber|poivrons?|peppers?|oignons?|onions?|celeri|celery|asperges?|asparagus|champignons?|mushrooms?|courgettes?|zucchini|legumes?|vegetables?|avocats?|avocado|guacamole|olives?'],
  ['droplet', '#eab308', 'beurre|butter|margarine|mayonnaise|mayo|vinaigrette|dressing|sauce|ketchup|moutarde|mustard'], ['droplet', '#38bdf8', 'eau|water']
].map(x => [x[0], x[1], new RegExp('(^|[^a-zœ])(' + x[2] + ')(?:e?s)?(?![a-zœ])')]);
const fdIcC = new Map();
function fdIcoOf(n, per) {
  const key = norm(n); let r = fdIcC.get(key); if (r) return r;
  r = FD_IC.find(x => x[2].test(key)); if (r) { if (fdIcC.size > 800) fdIcC.clear(); fdIcC.set(key, r); return r; }
  const p = per || {}, a = (p.p || 0) * 4, b = (p.c || 0) * 4, c = (p.f || 0) * 9; return ['utensils', a > b && a > c ? '#60a5fa' : c > b ? '#f472b6' : '#34d399'];
}
const fdTl = (i, c, sz = 20) => `<span class="fjti" style="--c:${c}">${ic(i, sz)}</span>`;
const fdIco = (n, per) => { const x = fdIcoOf(n, per); return fdTl(x[0], x[1]); };
const FD_MI = [['sunrise', '#fbbf24'], ['sun', '#fb923c'], ['moon', '#818cf8'], ['apple', '#34d399']], fdMI = m => FD_MI[m] || ['utensils', '#f472b6'];
/* « 1 aliment », « 3 aliments » */
const fdNb = (n, fr, en) => `${n} ${T(n > 1 ? fr + 's' : fr, +n === 1 ? en : en + 's')}`;
const FD_MC = {c: '#34d399', p: '#60a5fa', f: '#f472b6'};
/* Une ligne de la journée, commune à la page du jour et à celle d'un repas */
const fdEntRow = (e, sel, pl) => { const on = sel && sel.includes(e.id);
  return `<button class="fjrow${sel ? ' ch' + (on ? ' on' : '') : ''}"${sel ? ` aria-pressed="${!!on}"` : ''} data-act="${sel ? 'fd-sel' : 'fd-ed'}" data-id="${e.id}">${sel ? `<span class="fjchk${on ? ' on' : ''}">${on ? ic('check', 18) : ''}</span>` : ''}${e.ref === 'q' ? fdTl('zap', '#facc15') : fdIco(e.n, e.per)}<span class="fjn"><b>${fdO('score') ? fdNsB(e.ns) : ''}${esc(e.n)}</b><span class="small muted">${pl ? T('Prévu', 'Planned') + ' · ' : ''}${e.b ? esc(e.b) + ' · ' : ''}${fdQty(e)}</span></span><span class="fjk">${Math.round(fdTot(e).k)}<small> kcal</small></span></button>`; };
/* Total du jour → S.body (la dépense réelle de nutriPlan s'en sert) ; jeu : un peu d'XP et d'Or quand la journée a 3 aliments */
let fdRemT = 0;
function fdSync(d, quiet) {
  const list = fdDay(d), t = fdSum(list);
  if (!list.length) delete FD().log[d];
  try { if (typeof hcNutQueue === 'function') hcNutQueue(d); } catch (e) {} /* 12.169.0 : repas → Health Connect */
  if (d > dkey(new Date())) return; /* jour planifié d'avance : rien dans S.body tant qu'il n'est pas arrivé */
  let e = S.body.find(x => x.d === d);
  if (list.length) { if (!e) { e = {id: uid(), d, w: null, m: {}}; S.body.push(e); } e.n = {...(e.n || {}), kcal: Math.round(t.k), prot: Math.round(t.p), j: 1}; }
  else if (e && e.n && e.n.j) delete e.n;
  if (d === dkey(new Date())) { clearTimeout(fdRemT); fdRemT = setTimeout(() => { try { remindSync(); } catch (e) {} }, 3000); }
  if (!quiet && d === dkey(new Date()) && list.length >= 3 && GAME()) { giveXp('food', d, 15, T('Journée notée : +15 XP', 'Day logged: +15 XP')); giveGold('food', d, 5); }
  if (!quiet && d === dkey(new Date()) && list.length) { try { fdStreakPay(); } catch (er) {} try { fdPayMeals(d); } catch (er) {} }
}
/* ---------- Open Food Facts (sans clé ; réponses gardées en mémoire le temps de la session) ---------- */
const OFF = 'https://world.openfoodfacts.org';
const OFF_F = 'code,product_name,product_name_fr,product_name_en,brands,nutriments,serving_quantity,serving_size,quantity,nutriscore_grade,nova_group';
const offCache = {};
function offMap(p) {
  if (!p) return null; const nu = p.nutriments || {}, k = +nu['energy-kcal_100g'] || (+nu.energy_100g ? nu.energy_100g / 4.184 : 0);
  const n = (isEN() ? p.product_name_en || p.product_name : p.product_name_fr || p.product_name) || p.product_name_en || p.product_name_fr || '';
  if (!n || !(k >= 0) || nu['energy-kcal_100g'] == null && nu.energy_100g == null) return null;
  const sg = +p.serving_quantity, ss = String(p.serving_size || '').trim().slice(0, 30), srv = sg > 0 ? [{l: ss ? (/\d/.test(ss) && !/^\d+(\.\d+)?\s*(g|ml)$/i.test(ss) ? ss : T('1 portion', '1 serving') + ' (' + ss + ')') : T('1 portion', '1 serving') + ' (' + DN(sg) + ' g)', g: sg}] : [];
  return {id: 'o:' + p.code, code: p.code, n: String(n).slice(0, 70), b: String(p.brands || '').split(',')[0].slice(0, 30), per: {k: r1(k), p: r1(+nu.proteins_100g || 0), c: r1(+nu.carbohydrates_100g || 0), f: r1(+nu.fat_100g || 0), ...offMic(nu)}, srv, ...(/^[a-e]$/.test(p.nutriscore_grade || '') ? {ns: p.nutriscore_grade} : {}), ...(+p.nova_group >= 1 && +p.nova_group <= 4 ? {nova: +p.nova_group} : {})};
}
/* Fibres, sucres (g) et sodium (mg) pour 100 g, seulement s'ils sont connus */
function offMic(nu) { const o = {}, g = k => nu[k] == null || nu[k] === '' || isNaN(+nu[k]) ? null : +nu[k];
  if (g('fiber_100g') != null) o.fi = r1(g('fiber_100g')); if (g('sugars_100g') != null) o.su = r1(g('sugars_100g'));
  const na = g('sodium_100g') != null ? g('sodium_100g') : g('salt_100g') != null ? g('salt_100g') / 2.5 : null; if (na != null) o.na = Math.round(na * 1000);
  /* Open Food Facts donne tout en grammes pour 100 g : on convertit en mg ou en µg */
  [['sat', 'saturated-fat_100g', 1, 10], ['chol', 'cholesterol_100g', 1000, 1], ['pot', 'potassium_100g', 1000, 1], ['calc', 'calcium_100g', 1000, 1], ['iron', 'iron_100g', 1000, 100], ['mag', 'magnesium_100g', 1000, 1], ['vita', 'vitamin-a_100g', 1e6, 1], ['vitc', 'vitamin-c_100g', 1000, 10], ['vitd', 'vitamin-d_100g', 1e6, 100], ['b12', 'vitamin-b12_100g', 1e6, 100]].forEach(([k, f, mul, pr]) => { const v = g(f); if (v != null && v >= 0) o[k] = Math.round(v * mul * pr) / pr; });
  return o; }
/* 12.173.0 : le site refuse souvent (503, limite de 10 recherches par minute et par adresse) : tries = essais au total, pause entre deux ; jamais de recherche pendant la frappe */
let offWait = [1500, 3000];
async function offSearch(q, tries = 1) {
  const key = norm(q); if (offCache[key]) return offCache[key];
  let r = null;
  for (let i = 0; i < tries && !(r && r.ok); i++) {
    if (i) await new Promise(ok => setTimeout(ok, offWait[i - 1] || 3000));
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
    try { r = await fetch(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&sort_by=unique_scans_n&fields=${OFF_F}`, {signal: ac.signal}); if (r.ok) { const j = await r.json(); return (offCache[key] = (j.products || []).map(offMap).filter(Boolean).slice(0, 20)); } }
    catch (e) { r = null; if (navigator.onLine === false) break; } finally { clearTimeout(to); }
  }
  throw new Error('OFF ' + (r ? r.status : 0));
}
async function offCode(code) {
  const r = await fetch(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_F}`);
  if (!r.ok) return null; const j = await r.json(); return j.status === 1 || j.product ? offMap({...j.product, code}) : null;
}
/* ---------- Types de repas (4 de base + ceux du joueur, S.food.mt = noms) ---------- */
const FDM = () => [...FD_MEALS, ...(FD().mt || []).map(n => [n, n])];
const fdMN = m => T(...(FDM()[m] || FD_MEALS[3]));
/* ---------- Ajouter un aliment : onglets (récents, favoris, repas, recettes, mes aliments), recherche, plusieurs d'un coup ---------- */
let fdCtx = {d: '', m: 0}, fdRes = [], fdQ = '', fdT = 0, fdOffSt = '', fdTab = 'r', fdBk = new Map();
const fdMealNow = () => { const h = new Date().getHours(); return h < 10 ? 0 : h < 14 ? 1 : h < 20 ? 2 : 3; };
/* 12.169.0 : onces et livres pour les aliments en grammes ; onces liquides et tasses pour les liquides (1 oz = 28,35 g, 1 lb = 453,6 g, 1 oz liq. = 29,57 ml, 1 tasse = 250 ml) */
function T0(fr, en) { try { return T(fr, en); } catch (e) { return fr; } }
const fdUnits = f => { const b = f.u === 'ml' ? 'ml' : 'g'; return [...(f.srv || []).map(s => ({l: s.l, g: s.g})), ...(f.man ? [] : [{l: b, g: 1}, ...(b === 'g' ? [['oz', 28.3495], ['lb', 453.592]] : [[T0('oz liq.', 'fl oz'), 29.5735], [T0('tasse', 'cup'), 250]]).filter(([l]) => !(f.srv || []).some(s => s.l === l)).map(([l, g]) => ({l, g}))])]; }; /* aliment à la main ou recette : en portions seulement */
const fdMine = id => FD().mine.find(x => x.id === id);
/* Portion proposée : la dernière prise de cet aliment, sinon la première portion connue (ou 100 g) */
function fdDefQ(f) {
  const u = fdUnits(f), lq = (fdMine(f.id) || f).lq, i = lq ? u.findIndex(x => x.l === lq.ul && x.g === lq.ug) : -1;
  if (i >= 0) return {ui: i, q: lq.q, units: u};
  return {ui: 0, q: u[0].g === 1 ? 100 : 1, units: u};
}
function fdAdd(d, m, rec, pl) {
  fdCtx = {d: d || fdToday(), m: m == null || m === '' ? fdMealNow() : +m, ...(rec ? {rec} : {})}; if (!rec && fdPlOn() && (pl || fdCtx.d > fdToday())) fdCtx.pl = 1; /* 12.193.0 : un jour à venir se planifie */ fdQ = ''; fdRes = []; fdOffSt = ''; fdBk = new Map(); fdTab = 'r'; caLoad().then(() => { if (fdQ.trim()) fdDraw(); });
  const title = fdCtx.pl ? T(`Prévoir : ${fdMN(fdCtx.m).toLowerCase()}`, `Plan: ${fdMN(fdCtx.m).toLowerCase()}`) : rec ? T('Ajouter un ingrédient', 'Add an ingredient') : fdCtx.m < 3 ? T(`Ajouter au ${fdMN(fdCtx.m).toLowerCase()}`, `Add to ${fdMN(fdCtx.m).toLowerCase()}`) : fdCtx.m === 3 ? T('Ajouter une collation', 'Add a snack') : T('Ajouter : ', 'Add to: ') + fdMN(fdCtx.m);
  modal(`${shHead(esc(title))}<div class="sbd">
    <div class="fjsq">${ic('search', 18)}<input id="fdq" type="search" placeholder="${T('Chercher un aliment', 'Search for a food')}" autocomplete="off"><button data-act="fd-scan" aria-label="${T('Scanner un code-barres', 'Scan a barcode')}">${ic('scan', 20)}</button></div>
    <div class="fjways">${rec ? '' : `<button data-act="fd-ai">${fdTl('camera', '#a78bfa')}<span>${T('Photo ou texte', 'Photo or text')}</span></button>`}<button data-act="fd-man">${fdTl('pencil', '#60a5fa')}<span>${T('Créer un aliment', 'Create a food')}</span></button>${rec ? '' : `<button data-act="fd-quick">${fdTl('zap', '#facc15')}<span>${T('Calories', 'Calories')}</span></button>`}</div>
    <div id="fdlist" style="margin-top:10px"></div></div><div class="sft" id="fdbkbar" hidden></div>`, {fs: true, id: 'fdadd'});
  const q = $('#fdq'); if (q) q.addEventListener('input', () => { fdQ = q.value; fdOffSt = ''; clearTimeout(fdT); fdDraw(); if (norm(fdQ).length >= 3) fdT = setTimeout(fdResto, 600); });
  if (q) q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); fdOnline(); } });
  fdDraw();
}
function fdRow(f, i) {
  const dq = fdDefQ(f), u = dq.units[dq.ui], k = fdTot({per: f.per, q: dq.q, ug: u.g}).k, on = fdBk.has(f.id);
  const lab = u.g === 1 ? `${DN(dq.q)} ${esc(u.l)}` : fdQl(dq.q, u.l);
  return `<div class="fjrw${/^k:/.test(f.id) ? ' lg' : ''}"><button class="fjrow" data-act="fd-pick" data-i="${i}">${f.rec ? fdTl('book', '#a78bfa') : fdIco(f.n, f.per)}<span class="fjn"><b>${(fdMine(f.id) || f).fav ? `<span class="fjstar">${ic('star', 12)}</span>` : ''}${esc(f.n)}</b><span class="small muted">${f.b ? esc(f.b) + ' · ' : ''}${lab}${f.rec ? fdRecRest(f.id) : ''}</span></span><span class="fjk">${Math.round(k)}<small> kcal</small></span></button><button class="fjchk add${on ? ' on' : ''}" data-act="fd-bk" data-i="${i}" aria-pressed="${on}" aria-label="${T('Sélectionner pour en ajouter plusieurs', 'Select to add several')}">${ic(on ? 'check' : 'plus', 17)}</button></div>`;
}
const fdMealRow = r => `<button class="fjrow" data-act="fd-meal" data-id="${r.id}">${fdTl('utensils', '#34d399')}<span class="fjn"><b>${esc(r.n)}</b><span class="small muted">${T('Repas', 'Meal')} · ${fdNb(r.it.length, 'aliment', 'food')}</span></span><span class="fjk">${fdMealKcal(r)}<small> kcal</small></span></button>`;
function fdDraw() {
  const box = $('#fdlist'); if (!box) return;
  const q = norm(fdQ), ws = q.split(/\s+/).filter(Boolean), hit = s => ws.every(w => norm(s).includes(w)), rec = !!fdCtx.rec, m = fdCtx.m;
  const mine = FD().mine.slice().sort((a, b) => (b.last || 0) - (a.last || 0));
  const recs = rec ? [] : fdRecs().map(r => fdRecFood(r));
  let h = '', idx = 0; fdRes = [];
  const rows = L => L.map(f => { fdRes.push(f); return fdRow(f, idx++); }).join('');
  const sec = (t, L) => L.length ? `<div class="fjsec">${t}</div>${rows(L)}` : '';
  if (!ws.length) {
    const tabs = [['r', T('Récents', 'Recent')], ['f', T('Favoris', 'Favorites')], ...(rec ? [] : [['m', T('Mes repas', 'My meals')], ['c', T('Recettes', 'Recipes')]]), ['a', T('Mes aliments', 'My foods')]];
    if (!tabs.some(t => t[0] === fdTab)) fdTab = 'r';
    h = `<div class="chips fjtabs">${tabs.map(([k, l]) => `<button class="chip${fdTab === k ? ' on' : ''}" data-act="fd-tab" data-t="${k}">${l}</button>`).join('')}</div>`;
    if (fdTab === 'r') {
      const hab = rec ? [] : mine.filter(f => ((f.mc || {})[m] || 0) >= 2).sort((a, b) => ((b.mc || {})[m] || 0) - ((a.mc || {})[m] || 0)).slice(0, 8);
      const rest = mine.filter(f => !hab.includes(f)).slice(0, 30);
      h += sec(T(`Souvent au ${fdMN(m).toLowerCase()}`, `Often at ${fdMN(m).toLowerCase()}`), hab) + sec(T('Récents', 'Recent'), rest);
      if (!mine.length) h += `<p class="small muted">${T('Cherche un aliment, scanne un code-barres ou entre-le à la main. Ceux que tu utilises se retrouvent ici, avec ta dernière portion.', 'Search for a food, scan a barcode or enter it manually. The ones you use show up here, with your last portion.')}</p>`;
    } else if (fdTab === 'f') {
      const fav = mine.filter(f => f.fav); h += fav.length ? rows(fav) : `<p class="small muted">${T('Touche l’étoile d’un aliment (quand tu choisis sa portion) pour le mettre ici.', 'Tap a food’s star (when picking its portion) to put it here.')}</p>`;
    } else if (fdTab === 'm') {
      const ML = fdMeals().slice().sort((a, b) => (b.last || 0) - (a.last || 0)); h += ML.length ? ML.map(fdMealRow).join('') : `<p class="small muted">${T('Enregistre un repas depuis le menu ⋯ d’un repas ou avec la sélection : il s’ajoute ensuite d’un seul toucher.', 'Save a meal from a meal’s ⋯ menu or with selection: it then adds in one tap.')}</p>`;
    } else if (fdTab === 'c') {
      h += rows(recs) + `<button class="btn block ghost" data-act="fd-rec-new" style="margin-top:8px">${ic('plus', 15)} ${T('Nouvelle recette', 'New recipe')}</button><button class="btn block ghost" data-act="fd-ai" data-k="rec">${ic('spark', 15)} ${T('Importer une recette avec le coach', 'Import a recipe with the coach')}</button>`;
    } else {
      const my = mine.filter(f => f.man && !f.rec); h += (my.length ? rows(my) : `<p class="small muted">${T('Les aliments que tu crées à la main sont ici.', 'Foods you create manually are here.')}</p>`) + `<button class="btn block ghost" data-act="fd-man" style="margin-top:8px">${ic('plus', 15)} ${T('Créer un aliment', 'Create a food')}</button>`;
    }
  } else {
    const ML = rec ? [] : fdMeals().filter(r => hit(r.n)).slice(0, 5), C = recs.filter(f => hit(f.n)).slice(0, 5);
    const a = mine.filter(f => hit(f.n + ' ' + (f.b || ''))).slice(0, 12), ids = new Set(a.map(f => f.id));
    const g = FD_GEN.filter(x => hit(x[1] + ' ' + x[2] + ' ' + x[0])).map(fdGen).filter(f => !ids.has(f.id)).slice(0, 12);
    if (caQ !== q) { caQ = q; caN = 8; }
    const caA = caSearch(q).filter(f => !ids.has(f.id)), ca = caA.slice(0, caN); /* 12.172.0 : Santé Canada, hors ligne */
    const o = (offCache[q] || []).filter(x => !ids.has(x.id));
    const shp = []; restoWords(q).forEach(w => (fdShQC[w] || []).forEach(f => { if (!ids.has(f.id) && !shp.some(y => y.id === f.id) && hit(f.n + ' ' + (f.b || ''))) shp.push(f); }));
    const rsh = []; restoWords(q).forEach(w => (restoShC[w] || []).forEach(x => rsh.push(x)));
    const rr = [...RESTO_IT, ...rsh].filter(it => hit(it[1] + ' ' + it[2] + ' ' + RESTO_AL(it[0]))).map(restoFood).filter((f, i, L) => !ids.has(f.id) && L.findIndex(y => y.id === f.id) === i).slice(0, 10);
    h = sec(T('Restaurants (valeurs officielles)', 'Restaurants (official values)'), rr) + sec(T('Partagés par les joueurs', 'Shared by players'), shp.slice(0, 8)) + (ML.length ? `<div class="fjsec">${T('Mes repas', 'My meals')}</div>${ML.map(fdMealRow).join('')}` : '') + sec(T('Recettes', 'Recipes'), C) + sec(T('Mes aliments', 'My foods'), a) + sec(T('Aliments de base', 'Basic foods'), g) + (ca.length ? sec(T('Aliments (Santé Canada)', 'Foods (Health Canada)'), ca) + (caA.length > ca.length ? `<button class="btn sm block ghost" data-act="fd-ca-more" style="margin-top:6px">${T('Voir plus', 'Show more')}</button>` : '') + `<p class="small muted" style="margin:6px 2px 0">${T('Données : Santé Canada, Fichier canadien sur les éléments nutritifs, 2026.', 'Data: Health Canada, Canadian Nutrient File, 2026.')}</p>` : '') +
      `<div class="fjsec">${T('Produits de marque (Open Food Facts)', 'Brand products (Open Food Facts)')}</div>` +
      (o.length ? rows(o) + `<p class="small muted" style="margin:6px 2px 0">${T('Données : Open Food Facts (openfoodfacts.org), licence ODbL.', 'Data: Open Food Facts (openfoodfacts.org), ODbL license.')}</p>` : fdOffHtml(q)) +
      `<button class="btn block ghost" data-act="fd-man" style="margin-top:10px">${ic('pencil', 15)} ${T('Pas trouvé? Créer un aliment', 'Not found? Create a food')}</button>`;
  }
  box.innerHTML = h; try { iconize(box); } catch (e) {}
  fdBkBar();
}
function fdBkBar() {
  const b = $('#fdbkbar'); if (!b) return; const n = fdBk.size; b.hidden = !n; if (!n) { b.innerHTML = ''; return; }
  const k = [...fdBk.values()].reduce((a, f) => { const dq = fdDefQ(f); return a + fdTot({per: f.per, q: dq.q, ug: dq.units[dq.ui].g}).k; }, 0);
  b.innerHTML = `<button class="btn primary block" data-act="fd-bk-go">${T(`Ajouter ${n} aliment${n > 1 ? 's' : ''} · ${fdKc(k)} kcal`, `Add ${n} food${n > 1 ? 's' : ''} · ${fdKc(k)} kcal`)}</button>`;
}
/* 12.173.0 : produits de marque cherchés seulement sur demande (bouton ou touche Entrée) */
function fdOffHtml(q) {
  const p = x => `<p class="small muted">${x}</p>`, b = (l, i) => `<button class="btn block" data-act="fd-off" style="margin-top:6px">${ic(i, 15)} ${l}</button>`;
  if (q.length < 3) return p(T('Écris au moins 3 lettres', 'Type at least 3 letters'));
  if (fdOffSt === 'load') return p(T('Recherche des produits… (quelques secondes)', 'Searching products… (a few seconds)'));
  if (fdOffSt === 'off') return p(T('Aucune connexion Internet. La recherche de produits de marque a besoin du réseau.', 'No internet connection. Searching brand products needs one.')) + b(T('Réessayer', 'Try again'), 'search');
  if (fdOffSt === 'err') return p(T('Open Food Facts est surchargé en ce moment. Réessaie dans une minute, ou scanne le code-barres du produit.', 'Open Food Facts is overloaded right now. Try again in a minute, or scan the product’s barcode.')) + b(T('Réessayer', 'Try again'), 'search');
  if (fdOffSt === 'none' || offCache[q]) return p(T('Aucun produit trouvé', 'No product found'));
  return b(T('Chercher les produits de marque', 'Search brand products'), 'search');
}
/* 12.274.0 : base commune cherchée par le nom (champ q = mots du nom et de la marque), pour les produits sans code-barres
   (vrac, maison) comme pour les autres. Un seul mot cherché (le plus long), 10 fiches au plus, gardé par mot. */
const fdShQC = {};
async function fdShSearch(text) {
  if (!fdO('share') || typeof fbDb !== 'function') return; const w = restoWords(text).filter(x => x.length > 3).sort((a, b) => b.length - a.length)[0]; if (!w || w in fdShQC) return;
  const kept = shqGet('rl-fdq', w); if (kept) { fdShQC[w] = kept; return; }
  fdShQC[w] = [];
  try { const u = await fdShWait(fbSignIn(false), 2000); if (!u) return; const r = await fdShWait(fbDb().collection('foods').where('q', 'array-contains', w).limit(10).get(), 3000);
    if (r) { r.forEach(d => { const f = fdShMap(d.id, d.data()); if (f) fdShQC[w].push(f); }); shqSet('rl-fdq', w, fdShQC[w]); } } catch (e) { fbErr(e, 'fdShSearch'); }
}
function fdResto() { const q = fdQ.trim(); if (norm(q).length < 3) return; fdShSearch(q).then(() => { if (q === fdQ.trim()) fdDraw(); }); restoShFor(q).then(() => { if (q === fdQ.trim()) fdDraw(); }); }
async function fdOnline() {
  const q = fdQ.trim(); if (norm(q).length < 3 || fdOffSt === 'load') return; fdOffSt = 'load'; fdDraw();
  try { const r = await offSearch(q, 3); if (q === fdQ.trim()) { fdOffSt = r.length ? '' : 'none'; fdDraw(); } } catch (e) { if (q === fdQ.trim()) { fdOffSt = navigator.onLine === false ? 'off' : 'err'; fdDraw(); } }
}
/* Ajoute des entrées à la journée (ou à la recette en cours), puis referme */
const fdEntry = (f, q, u, m) => ({id: 'f' + uid(), m, n: f.n, ...(f.b ? {b: f.b} : {}), ref: f.id, per: f.per, q: r1(q), ul: u.l, ug: u.g, ...(f.ns ? {ns: f.ns} : {}), ...(f.nova ? {nv: f.nova} : {}), ...(f.cw ? {cw: 1} : {})});
function fdPush(list) {
  if (fdCtx.src) { fdRecSwap(fdCtx.src, list); fdCtx.src = null; return; } /* la portion remplace les ingrédients qu'on vient de cocher */
  /* 12.274.0 : remplacement : le produit choisi prend la place de l'ancien (même id, même repas, même jour, journal ou plan) */
  if (fdCtx.rep && list.length) { const r = fdCtx.rep, L = r.pl ? fdPlan(r.d).slice() : (FD().log[r.d] = FD().log[r.d] || []), i = L.findIndex(x => x.id === r.id), e = {...list[0], id: r.id, m: r.m};
    if (i >= 0) L[i] = e; else L.push(e); if (r.pl) fdPlanSet(r.d, L); else fdSync(r.d); fdCtx.repDone = e.n; fdCtx.rep = null; return; }
  if (fdCtx.rec) { const r = fdRecs().find(x => x.id === fdCtx.rec); if (r) list.forEach(({id, m, ...x}) => r.it.push(x)); return; }
  const d = fdCtx.d || fdToday(); if (fdPlOn() && (fdCtx.pl || d > fdToday())) { fdCtx.pl = 1; fdPlanSet(d, [...fdPlan(d), ...list]); return; } /* 12.198.0 : tout ajout à un jour à venir est prévu, quel que soit le chemin (scan, suggestions, recette…) */
  const L = FD().log[d] = FD().log[d] || []; list.forEach(e => L.push(e)); fdSync(d);
}
function fdDone(msg) { const rec = fdCtx.rec; if (fdCtx.repDone) { msg = T(`Remplacé par : ${fdCtx.repDone}`, `Replaced with: ${fdCtx.repDone}`); fdCtx.repDone = null; fdCtx.pl = 0; } if (msg && fdCtx.pl) msg = T('Ajouté au plan : coche-le quand tu l’auras mangé', 'Added to the plan: check it off once eaten'); save(); closeAll(); if (rec) fdRecOpen(rec); else render(); if (msg) toast(msg); }
function fdBkGo() {
  const L = [...fdBk.values()]; if (!L.length) return;
  const es = L.map(f => { const dq = fdDefQ(f), u = dq.units[dq.ui]; if (!fdCtx.rec) fdRemember(f, fdCtx.m, {q: dq.q, ul: u.l, ug: u.g}); return fdEntry(f, dq.q, u, fdCtx.m); });
  fdPush(es); fdBk = new Map(); fdDone(T(`${es.length} aliment${es.length > 1 ? 's' : ''} ajouté${es.length > 1 ? 's' : ''}`, `${es.length} food${es.length > 1 ? 's' : ''} added`));
}
/* ---------- Portion ---------- */
let fdP = null;
function fdPortion(f, ed) {
  const units = fdUnits(f);
  if (ed) fdP = {f, ed, units: units.some(u => u.l === ed.ul) ? units : [{l: ed.ul, g: ed.ug}, ...units], ui: 0, q: ed.q, m: ed.m, d: fdCtx.d, ...(fdCtx.pl ? {pl: 1} : {})};
  else { const dq = fdDefQ(f); fdP = {f, units: dq.units, ui: dq.ui, q: dq.q, m: fdCtx.m, d: fdCtx.d}; const gr = fdCtx.rep && fdCtx.rep.gr, gi = gr > 0 ? dq.units.findIndex(u => u.g === 1) : -1; if (gi >= 0) { fdP.ui = gi; fdP.q = Math.round(gr); } } /* remplacement : la même quantité en grammes */
  if (ed) fdP.ui = Math.max(0, fdP.units.findIndex(u => u.l === ed.ul));
  modal(`${shHead(esc(f.n))}<div class="sbd" id="fdpbox"></div><div class="sft">${ed && fdCtx.pl ? `<div class="row" style="gap:8px"><button class="btn" style="flex:1" data-act="fd-ok">${T('Enregistrer', 'Save')}</button><button class="btn primary" style="flex:1.4" data-act="fd-pl-eat">${ic('check', 16)} ${T('Mangé', 'Eaten')}</button></div>` : `<button class="btn primary block" data-act="fd-ok">${ed ? T('Enregistrer', 'Save') : fdCtx.rec ? T('Ajouter à la recette', 'Add to recipe') : fdCtx.pl ? T('Ajouter au plan', 'Add to the plan') : T('Ajouter', 'Add')}</button>`}</div>`, {fs: true, id: 'fdport'});
  fdPDraw();
}
function fdPDraw() {
  const b = $('#fdpbox'); if (!b || !fdP) return;
  const u = fdP.units[fdP.ui], f = fdP.f, e = {per: f.per, q: +fdP.q || 0, ug: u.g}, t = fdTot(e), fav = (fdMine(f.id) || {}).fav, canFav = f.id !== 'q' && !f.rec;
  const qs = u.g === 1 ? [50, 100, 150, 200] : u.l === 'oz' || /oz/.test(u.l) ? [2, 4, 6, 8, 12] : u.l === 'lb' ? [.25, .5, .75, 1] : [.5, 1, 1.5, 2, 3];
  b.innerHTML = `<div class="fjpt">${f.id === 'q' ? fdTl('zap', '#facc15', 30) : fdIco(f.n, f.per).replace('width="20" height="20"', 'width="30" height="30"')}<div class="fjpk"><b data-pk="k">${Math.round(t.k).toLocaleString(LOC())}</b><span>kcal</span>${f.b ? `<small>${esc(f.b)}</small>` : ''}</div>${canFav ? `<button class="fjfv${fav ? ' on' : ''}" data-act="fd-fav" aria-pressed="${!!fav}" aria-label="${fav ? T('Retirer des favoris', 'Remove from favorites') : T('Ajouter aux favoris', 'Add to favorites')}">${ic('star', 22)}</button>` : ''}</div>
    <div class="fjmac">${[['p', T('Protéines', 'Protein')], ['c', T('Glucides', 'Carbs')], ['f', T('Lipides', 'Fat')]].map(([k, l]) => `<div style="--c:${FD_MC[k]}"><b><span data-pk="${k}">${DN(r1(t[k]))}</span> g</b><span>${l}</span></div>`).join('')}</div>
    <label>${T('Quantité', 'Amount')}</label><div class="fjqt"><button data-fdstep="-1" aria-label="${T('Moins', 'Less')}">${ic('minus', 18)}</button><input id="fdpq" inputmode="decimal" value="${DN(fdP.q)}" aria-label="${T('Quantité', 'Amount')}"><button data-fdstep="1" aria-label="${T('Plus', 'More')}">${ic('plus', 18)}</button><select id="fdpu" aria-label="${T('Unité', 'Unit')}">${fdP.units.map((x, i) => `<option value="${i}" ${i === fdP.ui ? 'selected' : ''}>${esc(x.l)}</option>`).join('')}</select></div>
    <div class="chips fjqs">${qs.map(x => `<button class="chip${+fdP.q === x ? ' on' : ''}" data-fdqs="${x}">${x === .5 ? '½' : x === 1.5 ? '1 ½' : x === .25 ? '¼' : x === .75 ? '¾' : x}${u.g === 1 || /oz|lb/.test(u.l) ? ' ' + esc(u.l) : ''}</button>`).join('')}</div>
    ${f.rec && !fdP.ed ? fdRecRestBox(f.id) : ''}${fdCtx.rec && !fdP.ed ? '' : `<label>${T('Repas', 'Meal')}</label><div class="chips">${FDM().map((n, i) => `<button class="chip${fdP.m === i ? ' on' : ''}" data-act="fd-pm" data-i="${i}">${T(...n)}</button>`).join('')}</div>`}
    <p class="small muted" style="margin-top:10px">${f.man ? T('Pour 1 portion', 'Per serving') : T('Pour 100 g', 'Per 100 g')} : ${fdKc(f.per.k)} kcal · P ${DN(r1(f.per.p))} · ${T('G', 'C')} ${DN(r1(f.per.c))} · ${T('L', 'F')} ${DN(r1(f.per.f))}${f.per.fi != null ? ` · ${T('Fibres', 'Fiber')} ${DN(r1(f.per.fi))}` : ''}${f.per.su != null ? ` · ${T('Sucres', 'Sugars')} ${DN(r1(f.per.su))}` : ''}${f.per.na != null ? ` · Na ${f.per.na} mg` : ''}${f.est ? ` · <span style="color:#f97316">${T('macros estimées par le coach', 'macros estimated by the coach')}</span>` : f.site ? ` · <span style="color:#22c55e">${T(`selon ${esc(f.site)}`, `from ${esc(f.site)}`)}</span>` : ''}${f.sh ? ` · <span class="muted">${T('fiche créée par un joueur', 'entry created by a player')}</span>` : /^o:/.test(f.id) ? ` · <span class="muted">Open Food Facts</span>` : ''}</p>
    ${canFav ? `<div class="row" style="gap:8px;margin:10px 0 0"><button class="btn sm" style="flex:1" data-act="fd-fix">${ic('pencil', 14)} ${T('Corriger les valeurs', 'Edit the values')}</button>${f.est ? `<button class="btn sm" style="flex:1" data-act="fd-fix-scan">${ic('scan', 14)} ${T('Scanner le produit', 'Scan the product')}</button>` : ''}</div>` : ''}
    ${f.site && /^r:/.test(f.id) && !RESTO_IT.some(it => 'r:' + restoKey(it[0], it[1]) === f.id) && !fdP.ed ? `<button class="btn sm block ghost" data-act="fd-rs-rep">${T('Signaler une erreur sur cette fiche', 'Report an error in this entry')}</button>` : ''}
    ${f.sh && f.code && !fdP.ed ? `<button class="btn sm block ghost" data-act="fd-sh-rep">${T('Signaler une erreur sur cette fiche', 'Report an error in this entry')}</button>` : ''}
    ${fdO('score') && (f.ns || f.nova) ? `<p class="small" style="margin:6px 0 0">${f.ns ? `Nutri-Score ${fdNsB(f.ns)} ` : ''}${f.nova ? `<span class="muted">${T('Transformation (NOVA)', 'Processing (NOVA)')} : <b>${f.nova}</b>/4</span>` : ''}</p>` : ''}
    ${fdP.ed && !fdCtx.rec ? `<button class="btn block" data-act="fd-rep" style="margin-top:8px">${ic('repeat', 15)} ${T('Remplacer par un autre produit', 'Replace with another product')}</button>` : ''}
    ${fdP.ed ? `<button class="btn block ghost" data-act="fd-del" style="margin-top:8px;color:var(--danger,#e5534b)">${fdP.pl ? T('Retirer du plan', 'Remove from the plan') : T('Retirer de la journée', 'Remove from the day')}</button>` : ''}`;
  try { iconize(b); } catch (er) {}
  const q = $('#fdpq'); if (q) q.addEventListener('input', () => { const v = parseFloat(q.value.replace(',', '.')); fdP.q = v > 0 ? v : 0; fdPLive(); });
  const setQ = v => { fdP.q = v; if (q) q.value = DN(v); fdPLive(); };
  b.querySelectorAll('[data-fdqs]').forEach(x => x.addEventListener('click', () => setQ(+x.dataset.fdqs)));
  b.querySelectorAll('[data-fdstep]').forEach(x => x.addEventListener('click', () => { const st = u.g === 1 ? 10 : .5, v = r1((+fdP.q || 0) + st * +x.dataset.fdstep); if (v > 0) setQ(v); }));
  const s = $('#fdpu'); if (s) s.addEventListener('change', () => { const old = fdP.units[fdP.ui]; fdP.ui = +s.value; const nu = fdP.units[fdP.ui]; const gr = (+fdP.q || 0) * old.g; /* 12.169.0 : la même quantité réelle, quelle que soit l'unité */ fdP.q = nu.g === 1 ? Math.round(gr) : (r1(gr / nu.g) || 1); fdPDraw(); });
}
function fdPLive() {
  const u = fdP.units[fdP.ui], t = fdTot({per: fdP.f.per, q: fdP.q, ug: u.g}), b = $('#fdpbox'); if (!b) return;
  b.querySelectorAll('[data-pk]').forEach(x => { const k = x.dataset.pk; x.textContent = k === 'k' ? Math.round(t.k).toLocaleString(LOC()) : DN(r1(t[k])); });
  b.querySelectorAll('[data-fdqs]').forEach(x => x.classList.toggle('on', +x.dataset.fdqs === +fdP.q));
}
/* Mes aliments : récents (300 max, favoris toujours gardés), habitudes par repas (mc), dernière portion (lq) */
function fdRemember(f, m, lq) {
  if (!f || !f.id || f.id === 'q' || f.rec) return;
  const L = FD().mine, i = L.findIndex(x => x.id === f.id), old = i >= 0 ? L[i] : {}, mc = {...(old.mc || {})};
  if (m != null) mc[m] = (mc[m] || 0) + 1;
  const o = {...old, id: f.id, n: f.n, b: f.b || '', code: f.code || '', ...(f.man ? {man: 1} : {}), ...(f.gen ? {gen: 1} : {}), ...(f.sh ? {sh: 1} : {}), ...(f.est ? {est: 1} : {}), ...(f.site ? {site: f.site} : {}), ...(f.u ? {u: f.u} : {}), ...(f.ns ? {ns: f.ns} : {}), ...(f.nova ? {nova: f.nova} : {}), per: f.per, srv: (f.srv || []).slice(0, 3), last: Date.now(), ...(m != null ? {mc} : {}), ...(lq ? {lq} : {})};
  if (f.site) delete o.est; else if (f.est) delete o.site; /* 12.153.0 : source officielle ou estimation, jamais les deux */
  if (i >= 0) L[i] = o; else L.unshift(o);
  if (L.length > 300) { const keep = L.filter(x => x.fav), rest = L.filter(x => !x.fav).sort((a, b) => (b.last || 0) - (a.last || 0)).slice(0, Math.max(0, 300 - keep.length)); FD().mine = [...keep, ...rest]; }
}
function fdFavTog(f) { if (!fdMine(f.id)) fdRemember(f); const x = fdMine(f.id); if (!x) return; if (x.fav) delete x.fav; else x.fav = 1; save(); toast(x.fav ? T('Ajouté aux favoris', 'Added to favorites') : T('Retiré des favoris', 'Removed from favorites')); }
function fdSave() {
  if (!fdP || !(fdP.q > 0)) { toast(T('Entre une quantité', 'Enter an amount')); return; }
  const u = fdP.units[fdP.ui], f = fdP.f, e = {...fdEntry(f, fdP.q, u, fdP.m), ...(fdP.ed ? {id: fdP.ed.id} : {}), ...(f.id === 'q' ? {qa: 1} : {})};
  if (f.rec) { const r = fdRecs().find(x => 'c:' + x.id === f.id); if (r) r.lq = {q: e.q, ul: u.l, ug: u.g}; }
  fdRemember(f, fdCtx.rec && !fdP.ed ? null : fdP.m, {q: e.q, ul: u.l, ug: u.g});
  if (fdP.ed && fdP.pl) { const d = fdP.d, L = fdPlan(d).slice(), i = L.findIndex(x => x.id === fdP.ed.id), eat = fdP.eat; if (i >= 0) L[i] = e; fdPlanSet(d, L); fdP = null; closeAll(); if (eat) fdPlEat(d, [e.id]); else { save(); render(); } return; }
  if (fdP.ed) { const d = fdP.d, L = FD().log[d] || [], i = L.findIndex(x => x.id === fdP.ed.id); if (i >= 0) L[i] = e; fdSync(d); fdP = null; save(); closeAll(); render(); return; }
  fdCtx.m = fdP.m; fdP = null; fdPush([e]); fdDone(T(`Ajouté : ${f.n}`, `Added: ${f.n}`));
}
/* ---------- À la main (ajouter tout de suite, ou seulement créer pour « Mes aliments ») ----------
   12.117.0 : photo de l'étiquette lue par l'IA (fdLabRead → fdManFill), poids de la portion (valeurs gardées pour 100 g),
   code-barres, et partage dans la base commune Runelift (Firestore « foods/{code} », une lecture par scan introuvable). */
let fdMk = false, fdMan = {code: '', x: {}};
const FD_LAB_X = ['sat', 'chol', 'pot', 'calc', 'iron'];
const fdLabPrompt = () => T(`Lis le tableau de valeurs nutritives sur la photo. Réponds avec UNE seule ligne, dans ce format exact :
Nom du produit | marque | portion (ex. 2 biscuits) | poids ou volume de la portion (nombre) | g ou ml | calories | protéines g | glucides g | lipides g | fibres g | sucres g | sodium mg | gras saturés g | cholestérol mg | potassium mg | calcium mg | fer mg
Les valeurs sont celles d'UNE portion, telles qu'écrites sur l'étiquette. Écris seulement cette ligne, en texte brut. Mets ? pour ce qui n'est pas écrit sur la photo : n'invente rien.`,
  `Read the nutrition facts table in the photo. Answer with ONE single line, in this exact format:
Product name | brand | serving (e.g. 2 cookies) | serving weight or volume (number) | g or ml | calories | protein g | carbs g | fat g | fiber g | sugars g | sodium mg | saturated fat g | cholesterol mg | potassium mg | calcium mg | iron mg
Values are for ONE serving, as written on the label. Write only this line, in plain text. Put ? for anything not written in the photo: invent nothing.`);
function fdLabParse(txt) {
  const num = s => { const m = String(s == null ? '' : s).replace(/\s/g, '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? +m[0] : null; }, tx = s => /^[?\-–—]*$/.test(s || '') ? '' : s;
  for (const line of String(txt || '').split(/\r?\n/)) {
    const l = line.trim().replace(/^[-*•]\s+/, '').replace(/\*\*/g, '').replace(/^\|/, '').replace(/\|$/, ''); if (!l.includes('|') || /^[\s|:-]+$/.test(l)) continue;
    const c = l.split('|').map(x => x.trim()); if (c.length < 9 || /^(nom|name)\b/i.test(c[0])) continue; const k = num(c[5]); if (k == null) continue;
    const o = {n: tx(c[0]).slice(0, 60), b: tx(c[1]).slice(0, 30), l: tx(c[2]).slice(0, 30), w: num(c[3]), u: /ml/i.test(c[4] || '') ? 'ml' : 'g', k, p: num(c[6]), c: num(c[7]), f: num(c[8]), fi: num(c[9]), su: num(c[10]), na: num(c[11]), x: {}};
    FD_LAB_X.forEach((key, i) => { const v = num(c[12 + i]); if (v != null) o.x[key] = v; }); return o;
  }
  return null;
}
/* 12.129.0 : corriger les valeurs d'un aliment (scanné, importé ou noté) avec la fiche de « Créer un aliment ». La correction vaut partout pour le joueur :
   sa copie dans « Mes aliments » et toutes les fois où il l'a noté (journal, repas enregistrés, recettes). Fiche de la base commune : copie corrigée + signalement. */
const fdSrvLab = l => String(l || '').replace(/\s*\(\s*[\d.,]+\s*(g|ml)\s*\)\s*$/i, '').trim();
function fdFixPre(f) {
  const per = f.per || {}, s0 = (f.srv || []).find(x => x.g > 1), sc = f.man ? 1 : s0 ? s0.g / 100 : 1, r = x => x == null ? null : Math.round(x * sc * 10) / 10, x = {};
  FD_LAB_X.forEach(k => { if (per[k] != null) x[k] = r(per[k]); });
  return {n: f.n, b: f.b || '', l: f.man ? fdSrvLab((f.srv || [])[0] && f.srv[0].l) : s0 ? fdSrvLab(s0.l) : '100 g', w: f.man ? null : s0 ? s0.g : 100, u: f.u === 'ml' ? 'ml' : 'g',
    k: per.k == null ? null : Math.round(per.k * sc), p: r(per.p), c: r(per.c), f: r(per.f), fi: r(per.fi), su: r(per.su), na: per.na == null ? null : Math.round(per.na * sc), x};
}
function fdFixOpen(f) {
  if (!f || !f.id || f.id === 'q' || f.rec) return; if (!fdMine(f.id)) { fdRemember(f); save(); }
  const m = fdMine(f.id); fdManual(false, m.code || '', fdFixPre(m), m.id);
}
async function fdFixScan(f) { if (!f || !f.id) return; if (!fdMine(f.id)) { fdRemember(f); save(); } fdScanMk = {fix: f.id}; fdScan(); }
/* applique la fiche corrigée (nf) à l'aliment id, partout */
function fdFixApply(id, nf, lab, shr) {
  const old = fdMine(id); if (!old) return 0; const wasSh = !!old.sh || /^s:/.test(id), wasOff = /^o:/.test(id), conv = old.man && !nf.man ? nf.srv[0] : null;
  old.n = nf.n; if (nf.b) old.b = nf.b; else delete old.b; old.per = nf.per; old.srv = nf.srv; if (nf.man) old.man = 1; else delete old.man; if (nf.u) old.u = nf.u; else delete old.u; if (nf.code) old.code = nf.code;
  delete old.est; delete old.site; delete old.sh; delete old.alt;
  const fix = e => { if (!e || e.ref !== id) return 0; e.n = old.n; if (old.b) e.b = old.b; else delete e.b; e.per = old.per; if (conv && e.ug === 100) { e.ug = conv.g; e.ul = conv.l; } return 1; };
  let n = 0; const days = [];
  Object.keys(FD().log).forEach(d => { let c = 0; (FD().log[d] || []).forEach(e => { c += fix(e); }); if (c) { n += c; days.push(d); } });
  fdMeals().forEach(ml => (ml.it || []).forEach(e => { n += fix(e); })); fdRecs().forEach(r => (r.it || []).forEach(e => { n += fix(e); }));
  days.forEach(d => { try { fdSync(d, true); } catch (e) {} });
  if (wasSh && old.code) fdShFlag(old.code); else if (shr && !wasOff && old.code && !old.man) fdShPut(old, lab);
  return n;
}
async function fdShFlag(code) { try { const u = await fdShWait(fbSignIn(false), 5000); if (!u) return; await fbDb().collection('foods').doc(code).update({rp: firebase.firestore.FieldValue.arrayUnion(u.uid)}); delete fdShC[code]; shqClear('rl-fdq'); } catch (e) {} }
function fdManual(make, code, pre, ed) {
  fdMk = !!make && !ed; code = String(code || '').replace(/\D/g, '').slice(0, 14); fdMan = {code, x: {}, ed: ed || null}; const edF = ed && fdMine(ed), edSh = edF && (edF.sh || /^s:/.test(ed)), edOff = edF && /^o:/.test(ed);
  modal(`${shHead(ed ? T('Corriger les valeurs', 'Fix the values') : make ? T('Créer un aliment', 'Create a food') : T('Aliment à la main', 'Manual food'))}<div class="sbd">
    ${ed ? `<p class="small" style="margin:0 0 8px">${T('Corrige les chiffres, ou prends l’étiquette en photo. La correction s’applique partout : dans Mes aliments et toutes les fois où tu l’as noté.', 'Fix the numbers, or take a photo of the label. The fix applies everywhere: in My foods and every time you logged it.')}${edSh ? ' ' + T('La fiche partagée sera signalée pour les autres joueurs.', 'The shared entry will be reported for other players.') : ''}</p>` : ''}
    ${code && !pre ? `<p class="small" style="margin:0 0 8px"><b>${T('Produit introuvable.', 'Product not found.')}</b> ${T('Prends son étiquette en photo : la fiche se remplira automatiquement.', 'Take a photo of its label: the entry fills in automatically.')}</p>` : ''}
    <label style="margin-top:0">${T('Étiquette de valeur nutritive', 'Nutrition facts label')}</label><div class="row" style="gap:8px"><label class="btn${code && !pre ? ' primary' : ''}" style="flex:1;margin:0">${ic('camera', 16)} ${T('Appareil photo', 'Camera')}<input type="file" accept="image/*" capture="environment" data-fdlab="1" hidden></label><label class="btn" style="flex:1;margin:0">${ic('image', 16)} ${T('Photo déjà prise', 'Existing photo')}<input type="file" accept="image/*" data-fdlab="1" data-nopick="1" hidden></label></div>
    <p class="small muted" id="fdlabs" style="margin:6px 0 4px">${T('Le coach lit le tableau et remplit la fiche. Vérifie avant d’enregistrer.', 'The coach reads the table and fills in the entry. Check before saving.')}</p>
    <label>${T('Nom', 'Name')}</label><input id="fdmn" maxlength="60" value="${esc(make || code ? '' : fdQ || '')}">
    <label>${T('Marque (facultatif)', 'Brand (optional)')}</label><input id="fdmb" maxlength="30">
    <label>${T('Pour une portion de', 'For one serving of')}</label><input id="fdmg" maxlength="30" placeholder="${T('ex. 1 bol', 'e.g. 1 bowl')}">
    <label>${T('Poids de la portion (facultatif)', 'Serving weight (optional)')}</label><div class="row" style="gap:8px"><input id="fdmw" inputmode="decimal" placeholder="${T('ex. 30', 'e.g. 30')}" style="flex:1;margin:0"><select id="fdmu" style="width:90px;margin:0"><option value="g">g</option><option value="ml">ml</option></select></div>
    <div class="grid2" style="margin-top:8px"><div><label>${T('Calories', 'Calories')}</label><input id="fdmk" inputmode="decimal"></div><div><label>${T('Protéines (g)', 'Protein (g)')}</label><input id="fdmp" inputmode="decimal"></div><div><label>${T('Glucides (g)', 'Carbs (g)')}</label><input id="fdmc" inputmode="decimal"></div><div><label>${T('Lipides (g)', 'Fat (g)')}</label><input id="fdmf" inputmode="decimal"></div><div><label>${T('Fibres (g)', 'Fiber (g)')}</label><input id="fdmfi" inputmode="decimal"></div><div><label>${T('Sucres (g)', 'Sugars (g)')}</label><input id="fdmsu" inputmode="decimal"></div><div><label>Sodium (mg)</label><input id="fdmna" inputmode="decimal"></div></div>
    <label>${T('Code-barres', 'Barcode')}</label><div class="row" style="gap:8px"><input id="fdmcode" inputmode="numeric" maxlength="14" value="${code}" style="flex:1;margin:0"><button class="btn" data-act="fd-man-scan">${ic('scan', 16)} ${T('Scanner', 'Scan')}</button></div>
    ${code || ed ? '' : `<label class="row" style="gap:10px;margin-top:8px;align-items:center"><input type="checkbox" id="fdmnb" style="width:auto;margin:0"><span>${T('Ce produit n’a pas de code-barres (vrac, maison, restaurant)', 'This product has no barcode (bulk, homemade, restaurant)')}</span></label>`}
    ${fdO('share') && !edSh && !edOff ? `<label class="row" style="gap:10px;margin-top:10px;align-items:flex-start"><input type="checkbox" id="fdmsh" ${code && !ed ? 'checked' : ''} style="width:auto;margin:3px 0 0"><span><b>${T('Partager avec les autres joueurs', 'Share with other players')}</b><br><span class="small muted">${T('Il faut le poids de la portion, et le code-barres s’il y en a un. Les autres joueurs le trouvent en le scannant ou en cherchant son nom. Seule sa fiche est partagée.', 'The serving weight is required, and the barcode if there is one. Other players find it by scanning it or searching its name. Only its entry is shared.')}</span></span></label>` : ''}
    <p class="small muted">${ed ? (edF && !edF.man ? T('Le poids de la portion est obligatoire : cet aliment se note aussi en grammes.', 'The serving weight is required: this food is also logged in grams.') : '') : T('Seuls le nom et les calories sont obligatoires. L’aliment est gardé dans « Mes aliments ».', 'Only the name and calories are required. The food is kept in “My foods”.')}</p></div>
    <div class="sft"><button class="btn primary block" data-act="fd-man-ok">${ed ? T('Enregistrer partout', 'Save everywhere') : make ? T('Créer', 'Create') : T('Continuer', 'Continue')}</button></div>`, {fs: true, id: 'fdman'});
  if (pre) fdManFill(pre);
}
function fdManGet() { const g = id => (($('#' + id) || {}).value || '').trim(), n = id => { const x = parseFloat(g(id).replace(',', '.')); return g(id) && x >= 0 ? x : null; };
  return {n: g('fdmn'), b: g('fdmb'), l: g('fdmg'), w: n('fdmw'), u: g('fdmu') || 'g', k: n('fdmk'), p: n('fdmp'), c: n('fdmc'), f: n('fdmf'), fi: n('fdmfi'), su: n('fdmsu'), na: n('fdmna'), x: {...fdMan.x}}; }
function fdManFill(o) {
  const set = (id, v) => { const e = $('#' + id); if (e && v != null && v !== '') e.value = typeof v === 'number' ? DN(v) : v; };
  set('fdmn', o.n); set('fdmb', o.b); set('fdmg', o.l); set('fdmw', o.w > 0 ? o.w : null); set('fdmu', o.u || 'g'); set('fdmk', o.k); set('fdmp', o.p); set('fdmc', o.c); set('fdmf', o.f); set('fdmfi', o.fi); set('fdmsu', o.su); set('fdmna', o.na);
  fdMan.x = {...(o.x || {})};
}
async function fdLabRead(file) {
  const say = t => { const s = $('#fdlabs'); if (s) s.textContent = t; };
  if (!gemHas()) { const keep = {make: fdMk, code: fdMan.code}; gemSetup(() => { fdManual(keep.make, keep.code); toast(T('Coach activé : reprends la photo de l’étiquette', 'The coach is on: take the label photo again')); }); return; }
  say(T('Lecture de l’étiquette…', 'Reading the label…'));
  try { const img = await shrinkImg(file, 1600, .85), o = fdLabParse(await gemAsk(fdLabPrompt(), {imgs: [img]}));
    if (!$('#fdman')) return;
    if (!o) { say(T('Étiquette illisible. Reprends la photo bien droite, nette, avec tout le tableau.', 'Unreadable label. Retake the photo straight, sharp, with the whole table.')); return; }
    fdManFill(o); say(T('Fiche remplie par le coach. Vérifie les chiffres avec l’étiquette, puis enregistre.', 'Entry filled in by the coach. Check the numbers against the label, then save.')); }
  catch (e) { say(e && e.code ? gemMsg(e) : String((e && e.message) || T('Lecture impossible', 'Couldn’t read it')).slice(0, 160)); }
}
function fdManOk() {
  const g = id => (($('#' + id) || {}).value || '').trim(), v = id => { const x = parseFloat(g(id).replace(',', '.')); return x >= 0 ? x : 0; }, n = g('fdmn').slice(0, 60), k = v('fdmk');
  if (!n || !g('fdmk')) { toast(T('Écris au moins le nom et les calories (0 si le produit n’en a pas)', 'Enter at least the name and calories (0 if the product has none)')); return; }
  const lab = g('fdmg').slice(0, 30) || T('1 portion', '1 serving'), b = g('fdmb').slice(0, 30), w = Math.min(2000, v('fdmw')), u = g('fdmu') === 'ml' ? 'ml' : 'g', cd = g('fdmcode').replace(/\D/g, ''), code = cd.length >= 6 && cd.length <= 14 ? cd : '';
  const per1 = {k, p: v('fdmp'), c: v('fdmc'), f: v('fdmf')}; [['fdmfi', 'fi'], ['fdmsu', 'su'], ['fdmna', 'na']].forEach(([id, k2]) => { if (g(id)) per1[k2] = v(id); }); FD_LAB_X.forEach(x => { if (fdMan.x[x] >= 0) per1[x] = fdMan.x[x]; });
  const shr = fdO('share') && !!($('#fdmsh') || {}).checked, nb = !code && !!($('#fdmnb') || {}).checked;
  if (shr && !code && !nb) { toast(T('Pour partager ce produit, scanne son code-barres, ou coche « Ce produit n’a pas de code-barres ».', 'To share this product, scan its barcode, or tick “This product has no barcode”.')); return; }
  if (shr && !(w > 0)) { toast(T('Pour partager ce produit, entre le poids de la portion (g ou ml). Sinon décoche « Partager ».', 'To share this product, enter the serving weight (g or ml). Otherwise untick “Share”.')); return; }
  if (fdMan.ed) { const old = fdMine(fdMan.ed); if (old && !old.man && !(w > 0)) { toast(T('Entre le poids de la portion (g ou ml) : cet aliment se note aussi en grammes.', 'Enter the serving weight (g or ml): this food is also logged in grams.')); return; } }
  let f; const code2 = code || (nb && shr ? 'nb' + (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).replace(/[^a-z0-9]/g, '') : '');
  if (w > 0) { const per = {}; Object.keys(per1).forEach(x => { per[x] = x === 'na' ? Math.round(per1[x] * 100 / w) : Math.round(per1[x] * 10000 / w) / 100; });
    f = {id: 'm:' + uid(), n, ...(b ? {b} : {}), ...(code2 ? {code: code2} : {}), per, srv: [{l: `${lab} (${DN(w)} ${u})`, g: w}], ...(u === 'ml' ? {u} : {})}; }
  else f = {id: 'm:' + uid(), man: 1, n, ...(b ? {b} : {}), ...(code ? {code} : {}), per: per1, srv: [{l: lab, g: 100}]};
  if (fdMan.ed) { const id = fdMan.ed, n2 = fdFixApply(id, f, lab, shr); fdMan.ed = null; save(); closeAll(); render(); const m = fdMine(id); if (fdP && fdP.ed && m) { const e = (FD().log[fdP.d] || []).find(x => x.id === fdP.ed.id); if (e) { fdCtx.d = fdP.d; fdPortion(m, e); } } toast(n2 > 1 ? T(`Valeurs corrigées partout (${n2} fois)`, `Values fixed everywhere (${n2} times)`) : T('Valeurs corrigées', 'Values fixed')); return; }
  if (shr) fdShPut(f, lab);
  if (fdMk) { fdRemember(f); fdMk = false; save(); closeAll(); render(); toast(T(`Créé : ${n}`, `Created: ${n}`)); return; }
  closeAll(); fdPortion(f);
}
/* ---------- Base commune d'aliments (12.117.0) : « foods/{code-barres} », valeurs pour 100 g. Lue seulement quand Open Food Facts ne connaît pas le code. ---------- */
const FD_SHK = ['k', 'p', 'c', 'f', 'fi', 'su', 'na', 'sat', 'chol', 'pot', 'calc', 'iron'], fdShC = {};
const fdShWait = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(() => ok(null), ms))]);
/* Audit du 2026-12-25 (S7) : une fiche partagée (aliment ou resto) est cachée pour tous quand 2 joueurs différents l'ont signalée ; celui qui la signale
   ne la voit plus tout de suite. Avant, un seul signalement la cachait pour tous : un seul compte pouvait cacher toute la base. */
const SH_RP_HIDE = 2;
function shHidden(x) { const rp = Array.isArray(x && x.rp) ? x.rp : []; let me = null; try { me = typeof fbMe === 'function' ? fbMe() : null; } catch (e) {} /* pas encore connecté : personne n'a pu signaler à mon nom */
  return rp.length >= SH_RP_HIDE || !!(me && rp.includes(me.uid)); }
/* Audit du 2026-12-25 (P7) : résultats des recherches dans les bases partagées gardés 24 h sur l'appareil (60 mots au plus par base) : le même mot retapé ne relit rien */
const SHQ_TTL = 864e5, SHQ_MAX = 60;
function shqGet(k, w) { try { const e = (JSON.parse(localStorage.getItem(k) || '{}') || {})[w]; return e && Date.now() - e.t < SHQ_TTL && Date.now() >= e.t && Array.isArray(e.r) ? e.r : null; } catch (e) { return null; } }
function shqSet(k, w, r) { try { const o = JSON.parse(localStorage.getItem(k) || '{}') || {}; o[w] = {t: Date.now(), r}; Object.keys(o).sort((a, b) => o[b].t - o[a].t).slice(SHQ_MAX).forEach(x => delete o[x]); localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} }
function shqClear(k) { try { localStorage.removeItem(k); } catch (e) {} if (k === 'rl-fdq') Object.keys(fdShQC).forEach(w => delete fdShQC[w]); else Object.keys(restoShC).forEach(w => delete restoShC[w]); }
function fdShMap(code, x) {
  if (!x || !x.per || !(x.per.k >= 0) || !(x.g > 0) || !x.n || shHidden(x)) return null; const per = {}; FD_SHK.forEach(k => { if (typeof x.per[k] === 'number' && x.per[k] >= 0) per[k] = x.per[k]; }); ['p', 'c', 'f'].forEach(k => { if (per[k] == null) per[k] = 0; });
  const u = x.u === 'ml' ? 'ml' : 'g'; return {id: 's:' + code, sh: 1, code, n: String(x.n).slice(0, 60), b: String(x.b || '').slice(0, 30), per, srv: [{l: `${String(x.l || T('1 portion', '1 serving')).slice(0, 30)} (${DN(x.g)} ${u})`, g: x.g}], ...(u === 'ml' ? {u} : {})};
}
async function fdShGet(code) {
  if (!fdO('share') || !/^\d{6,14}$/.test(code)) return null; if (code in fdShC) return fdShC[code];
  try { const u = await fdShWait(fbSignIn(false), 5000); if (!u) return null; const d = await fdShWait(fbDb().collection('foods').doc(code).get(), 6000); if (!d) return null; return (fdShC[code] = d.exists ? fdShMap(code, d.data()) : null); } catch (e) { fbErr(e, 'fdShGet'); return null; }
}
async function fdShPut(f, lab) {
  /* 12.127.0 : personne n'écrase seul la fiche d'un autre. Fiche d'un autre = correction proposée (alt) ; si une proposition
     d'un autre joueur a déjà les mêmes valeurs (à 3 % près), on la confirme et elle remplace la fiche. */
  try { const u = await fdShWait(fbSignIn(false), 5000); if (!u) return; const per = {}; FD_SHK.forEach(k => { if (typeof f.per[k] === 'number' && f.per[k] >= 0) per[k] = r1(f.per[k]); }); if (per.k > 950) return;
    const ref = fbDb().collection('foods').doc(f.code), ts = firebase.firestore.FieldValue.serverTimestamp();
    const mine = {n: String(f.n || '').slice(0, 60), b: String(f.b || '').slice(0, 30), l: String(lab || '').slice(0, 30), g: f.srv[0].g, u: f.u || 'g', per}, q = restoWords((f.n || '') + ' ' + (f.b || '')).slice(0, 10).map(w => w.slice(0, 40));
    let old = null; try { const d = await fdShWait(ref.get(), 6000); old = d && d.exists ? d.data() : null; } catch (e) {}
    const near = (a, b) => ['k', 'p', 'c', 'f'].every(k => Math.abs((+(a || {})[k] || 0) - (+(b || {})[k] || 0)) <= Math.max(1, 0.03 * Math.max(+(a || {})[k] || 0, +(b || {})[k] || 0)));
    let msg = T('Produit partagé avec les autres joueurs', 'Product shared with other players');
    /* audit du 2026-12-25 (S7) : réenregistrer sa propre fiche sans en changer les valeurs n'efface plus les signalements */
    const keep = !!old && old.by === u.uid && (old.rp || []).length > 0 && near(old.per, per) && old.g === mine.g;
    if (!old || old.by === u.uid) { await ref.set({...mine, ...(q.length ? {q} : {}), by: u.uid, rp: keep ? old.rp : [], ts}); if (keep) msg = T('Fiche mise à jour. Elle reste signalée tant que ses valeurs ne changent pas.', 'Entry updated. It stays reported until its values change.'); }
    else if (old.alt && old.alt.by !== u.uid && near(old.alt.per, per)) { const a = old.alt; await ref.set({n: a.n, b: a.b || '', l: a.l || '', g: a.g, u: a.u, per: a.per, ...(q.length ? {q} : {}), by: u.uid, rp: [], ts}); msg = T('Correction confirmée : la fiche partagée est à jour', 'Correction confirmed: the shared entry is updated'); }
    else if (!near(old.per, per) || (old.rp || []).length) { await ref.update({alt: {...mine, by: u.uid, ts}}); msg = T('Correction proposée : elle remplacera la fiche quand un autre joueur entrera les mêmes valeurs', 'Correction proposed: it replaces the entry once another player enters the same values'); }
    else return;
    delete fdShC[f.code]; shqClear('rl-fdq'); toast(msg); } catch (e) {}
}
function restoShReport(id) {
  askConfirm(T('Signaler une erreur sur cette fiche de restaurant? Tu ne la verras plus, et elle sera retirée pour tout le monde si un autre joueur la signale aussi.', 'Report an error in this restaurant entry? You will no longer see it, and it is removed for everyone if another player reports it too.'), async () => {
    try { const u = await fdShWait(fbSignIn(false), 5000); if (!u) { toast(T('Connecte-toi pour signaler', 'Sign in to report')); return; }
      await fbDb().collection('resto').doc(id).update({rp: firebase.firestore.FieldValue.arrayUnion(u.uid)}); shqClear('rl-rsq'); toast(T('Merci, fiche signalée', 'Thanks, entry reported')); }
    catch (e) { toast(T('Déjà signalée, ou signalement impossible pour l’instant', 'Already reported, or can’t report right now')); } });
}
function fdShReport(code) {
  askConfirm(T('Signaler une erreur sur cette fiche? Tu ne la verras plus, et elle sera retirée pour tout le monde si un autre joueur la signale aussi. Pour la corriger, crée l’aliment avec les bonnes valeurs : dès qu’un autre joueur entre les mêmes, la fiche est remplacée.', 'Report an error in this entry? You will no longer see it, and it is removed for everyone if another player reports it too. To fix it, create the food with the right values: as soon as another player enters the same ones, the entry is replaced.'), T('Signaler', 'Report')).then(async yes => { if (!yes) return;
    try { const u = await fdShWait(fbSignIn(false), 5000); if (!u) { toast(T('Connecte-toi pour signaler', 'Sign in to report')); return; }
      await fbDb().collection('foods').doc(code).update({rp: firebase.firestore.FieldValue.arrayUnion(u.uid)}); delete fdShC[code]; shqClear('rl-fdq'); toast(T('Merci, fiche signalée', 'Thanks, entry reported')); }
    catch (e) { toast(T('Déjà signalée, ou signalement impossible pour l’instant', 'Already reported, or can’t report right now')); } });
}
/* Modifier un aliment de « Mes aliments » (les journées déjà notées ne changent pas) */
let fdFE = null;
function fdFoodEdit(id) {
  const f = fdMine(id); if (!f) return; fdFE = id; const p = f.per, val = x => x == null ? '' : DN(x);
  modal(`${shHead(T('Modifier l’aliment', 'Edit food'))}<div class="sbd">
    <label>${T('Nom', 'Name')}</label><input id="fden" maxlength="60" value="${esc(f.n)}"><label>${T('Marque', 'Brand')}</label><input id="fdeb" maxlength="30" value="${esc(f.b || '')}">
    <p class="small muted" style="margin:10px 0 0">${f.man ? T('Valeurs pour 1 portion', 'Values per serving') + (f.srv && f.srv[0] ? ` (${esc(f.srv[0].l)})` : '') : T('Valeurs pour 100 g', 'Values per 100 g')}</p>
    <div class="grid2"><div><label>${T('Calories', 'Calories')}</label><input id="fdek" inputmode="decimal" value="${val(p.k)}"></div><div><label>${T('Protéines (g)', 'Protein (g)')}</label><input id="fdep" inputmode="decimal" value="${val(p.p)}"></div><div><label>${T('Glucides (g)', 'Carbs (g)')}</label><input id="fdec" inputmode="decimal" value="${val(p.c)}"></div><div><label>${T('Lipides (g)', 'Fat (g)')}</label><input id="fdef" inputmode="decimal" value="${val(p.f)}"></div><div><label>${T('Fibres (g)', 'Fiber (g)')}</label><input id="fdefi" inputmode="decimal" value="${val(p.fi)}"></div><div><label>${T('Sucres (g)', 'Sugars (g)')}</label><input id="fdesu" inputmode="decimal" value="${val(p.su)}"></div><div><label>Sodium (mg)</label><input id="fdena" inputmode="decimal" value="${val(p.na)}"></div></div>
    <p class="small muted">${T('Les journées déjà notées gardent les anciennes valeurs.', 'Days already logged keep the old values.')}</p>
    <button class="btn block ghost" data-act="fd-fe-del" style="margin-top:6px;color:var(--danger,#e5534b)">${T('Retirer de Mes aliments', 'Remove from My foods')}</button></div>
    <div class="sft"><button class="btn primary block" data-act="fd-fe-ok">${T('Enregistrer', 'Save')}</button></div>`, {fs: true, id: 'fdfe'});
}
function fdFoodEditOk() {
  const f = fdMine(fdFE); if (!f) return; const g = id => (($('#' + id) || {}).value || '').trim(), v = id => { const x = parseFloat(g(id).replace(',', '.')); return x >= 0 ? r1(x) : null; };
  const n = g('fden').slice(0, 60), k = v('fdek'); if (!n || k == null || !g('fdek')) { toast(T('Écris au moins le nom et les calories', 'Enter at least the name and calories')); return; }
  f.n = n; f.b = g('fdeb').slice(0, 30); delete f.est; delete f.site; const per = {k, p: v('fdep') || 0, c: v('fdec') || 0, f: v('fdef') || 0}; [['fdefi', 'fi'], ['fdesu', 'su'], ['fdena', 'na']].forEach(([id, x]) => { const y = v(id); if (y != null && g(id)) per[x] = y; }); f.per = per;
  save(); closeAll(); render(); toast(T('Aliment modifié', 'Food updated'));
}
/* ---------- Scanner : caméra (BarcodeDetector, sinon ZXing pour iPhone et les navigateurs sans détecteur), photo du code, ou code tapé ---------- */
const FD_ZX = 'assets/lib/zxing.min.js';
let fdCam = null, fdScanT = 0, fdZxP = null, fdZr = null;
function fdScanStop() { clearInterval(fdScanT); fdScanT = 0; if (fdCam) { fdCam.getTracks().forEach(t => t.stop()); fdCam = null; } }
function fdZx() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  if (!fdZxP) fdZxP = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = FD_ZX; s.onload = () => window.ZXing ? ok(window.ZXing) : ko(new Error('zxing')); s.onerror = () => { fdZxP = null; ko(new Error('zxing')); }; document.head.appendChild(s); });
  return fdZxP;
}
function fdZxRead(cv) {
  const Z = window.ZXing; if (!Z) return '';
  if (!fdZr) { fdZr = new Z.MultiFormatReader(); const h = new Map(); h.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]); h.set(Z.DecodeHintType.TRY_HARDER, true); fdZr.setHints(h); }
  try { return fdZr.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(cv)))).getText(); } catch (e) { return ''; } finally { try { fdZr.reset(); } catch (e) {} }
}
async function fdDetector() {
  if (!('BarcodeDetector' in window)) return null;
  try { const F = await BarcodeDetector.getSupportedFormats(), want = ['ean_13', 'ean_8', 'upc_a', 'upc_e'].filter(x => F.includes(x)); return want.length ? new BarcodeDetector({formats: want}) : null; } catch (e) { return null; }
}
const fdNative = () => { try { return typeof isNative === 'function' && isNative(); } catch (e) { return false; } };
/* 12.119.0 : créer un aliment commence par son code-barres (fdScanMk = {make, pre}) : s'il existe déjà on l'ouvre, sinon la fiche s'ouvre avec le code.
   Sans code-barres, la fiche n'est pas partagée (décision du propriétaire). */
let fdScanMk = null;
function fdMakeStart(make, pre) { if (!fdO('share')) { fdManual(make, '', pre); return; } fdScanMk = {make: !!make, pre: pre || null}; fdScan(); }
async function fdScan() {
  const cam = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), mk = fdScanMk;
  modal(`${shHead(mk && (mk.fix || mk.ed) ? T('Scanne le produit', 'Scan the product') : mk ? T('Créer un aliment : son code-barres', 'Create a food: its barcode') : T('Scanner un code-barres', 'Scan a barcode'))}<div class="sbd">${mk && (mk.fix || mk.ed) ? `<p class="small" style="margin:0 0 8px">${T('Scanne le code-barres du produit : ses vraies valeurs remplacent les estimées.', 'Scan the product’s barcode: its real values replace the estimated ones.')}</p>` : mk ? `<p class="small" style="margin:0 0 8px">${T('Scanne d’abord le code-barres du produit. S’il existe déjà, tu l’auras tout de suite. Sinon tu le crées, et les autres joueurs le trouveront en le scannant.', 'First scan the product’s barcode. If it already exists, you get it right away. Otherwise you create it, and other players will find it by scanning.')}</p>` : ''}${cam ? `<div class="fjcam"><video id="fdvid" playsinline muted autoplay poster="data:image/gif;base64,R0lGODlhAQABAAAAACw="></video><i></i></div>` : ''}<p class="small muted" id="fdscs">${cam ? T('Vise le code-barres du produit.', 'Point at the product’s barcode.') : T('Prends une photo du code-barres ou entre ses chiffres.', 'Take a photo of the barcode or type its digits.')}</p>
    <label class="btn block" style="margin-top:4px">${ic('camera', 16)} ${T('Prendre une photo du code-barres', 'Take a photo of the barcode')}<input type="file" accept="image/*" capture="environment" data-fdcode="1" hidden></label>
    <label style="margin-top:12px">${T('Ou entre le code', 'Or type the code')}</label><div class="row" style="gap:8px"><input id="fdcode" inputmode="numeric" style="flex:1;margin:0"><button class="btn primary" data-act="fd-code">OK</button></div>
    ${mk ? `<button class="btn block ghost" data-act="fd-scan-skip" style="margin-top:14px">${mk.fix || mk.ed ? T('Revenir à la fiche', 'Back to the entry') : T('Pas de code-barres (ne sera pas partagé)', 'No barcode (won’t be shared)')}</button>` : ''}</div>`, {fs: true, id: 'fdscan', onclose: () => { fdScanStop(); setTimeout(() => { if (!$('#fdscan')) fdScanMk = null; }, 0); }});
  if (!cam) return;
  const say = t => { const s = $('#fdscs'); if (s) s.textContent = t; };
  try {
    fdCam = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}, audio: false});
    const v = $('#fdvid'); if (!v) { fdScanStop(); return; } v.srcObject = fdCam; await v.play().catch(() => {});
    const det = await fdDetector(); if (!det) { try { await fdZx(); } catch (e) { say(T('Lecture du code impossible ici : prends une photo ou entre le code.', 'Can’t read codes here: take a photo or type the code.')); return; } }
    const cv = document.createElement('canvas'); let busy = false;
    fdScanT = setInterval(async () => {
      if (!$('#fdvid')) { fdScanStop(); return; } if (busy || v.readyState < 2 || !v.videoWidth) return; busy = true;
      try { let c = '';
        if (det) { const r = await det.detect(v); c = r && r[0] ? r[0].rawValue : ''; }
        else { const k = Math.min(1, 960 / v.videoWidth); cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k); cv.getContext('2d', {willReadFrequently: true}).drawImage(v, 0, 0, cv.width, cv.height); c = fdZxRead(cv); }
        if (c && fdScanT) { fdScanStop(); try { navigator.vibrate && navigator.vibrate(60); } catch (e) {} fdByCode(c); }
      } catch (e) {} busy = false;
    }, 300);
  } catch (e) {
    fdScanStop(); const c = document.querySelector('#fdscan .fjcam'); if (c) c.style.display = 'none';
    say(fdNative() ? T('L’appli n’a pas accès à la caméra : installe la dernière version de l’appli (APK), ou prends une photo du code ci-dessous.', 'The app can’t use the camera: install the latest app version (APK), or take a photo of the code below.')
      : T('Caméra refusée ou introuvable : autorise la caméra pour ce site, prends une photo du code ou entre-le plus bas.', 'Camera denied or not found: allow the camera for this site, take a photo of the code or type it below.'));
  }
}
async function fdCodePhoto(file) {
  const s = $('#fdscs'); if (s) s.textContent = T('Lecture de la photo…', 'Reading the photo…');
  try {
    const url = URL.createObjectURL(file), im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const cv = document.createElement('canvas'), k = Math.min(1, 1600 / Math.max(im.width, im.height)); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d', {willReadFrequently: true}).drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
    let c = ''; const det = await fdDetector(); if (det) { try { const r = await det.detect(cv); c = r && r[0] ? r[0].rawValue : ''; } catch (e) {} }
    if (!c) { await fdZx(); c = fdZxRead(cv); }
    if (c) { fdScanStop(); fdByCode(c); return; }
    if (s) s.textContent = T('Aucun code-barres trouvé sur la photo. Reprends-la plus près, bien droite et nette.', 'No barcode found in the photo. Retake it closer, straight and sharp.');
  } catch (e) { if (s) s.textContent = T('Photo illisible : entre le code plus bas.', 'Unreadable photo: type the code below.'); }
}
async function fdByCode(code) {
  code = String(code || '').replace(/\D/g, ''); if (code.length < 6) { toast(T('Code trop court', 'Code too short')); return; }
  const mk = fdScanMk, had = t => { if (mk) toast(t); };
  if (mk && mk.ed) { closeAll(); fdScanMk = null; fdManual(false, code, mk.pre, mk.ed); return; }
  if (mk && mk.fix) { const s0 = $('#fdscs'); if (s0) s0.textContent = T('Recherche du produit…', 'Looking up the product…'); let r = FD().mine.find(x => x.code === code && x.id !== mk.fix && !x.est) || null; if (!r) { try { r = await offCode(code); } catch (e) {} } if (!r) r = await fdShGet(code);
    closeAll(); fdScanMk = null; const old = fdMine(mk.fix); if (!old) return; const pre = r ? {...fdFixPre(r), n: old.n, b: r.b || old.b || ''} : fdFixPre(old);
    fdManual(false, code, pre, mk.fix); const st = $('#fdlabs'); if (st) st.textContent = r ? T('Vraies valeurs du produit trouvées : vérifie le poids d’une portion, puis enregistre.', 'Real product values found: check the weight of one serving, then save.') : T('Produit introuvable : prends son étiquette en photo.', 'Product not found: take a photo of its label.'); return; }
  const mine = FD().mine.find(x => x.code === code); if (mine) { closeAll(); fdScanMk = null; had(T('Ce produit est déjà dans tes aliments', 'This product is already in your foods')); fdPortion(mine); return; }
  const s = $('#fdscs'); if (s) s.textContent = T('Recherche du produit…', 'Looking up the product…');
  let f = null; try { f = await offCode(code); } catch (e) {}
  if (!f) f = await fdShGet(code);
  closeAll(); fdScanMk = null;
  if (!f) { fdManual(mk ? mk.make : false, code, mk && mk.pre); return; }
  if (mk) { fdRemember(f); save(); had(T('Ce produit existe déjà : pas besoin de le créer', 'This product already exists: no need to create it')); }
  fdPortion(mine || fdMine(f.id) || f);
}
/* ---------- Objectifs : calcul du plan nutrition, ou à la main (calories + macros en g ou en %) ---------- */
function fdTarget() {
  let n = null; try { const x = nutriPlan(); n = x.miss ? null : x; } catch (e) {}
  const g = S.settings.fdGoal;
  if (g && g.on && +g.kcal > 0) { const k = +g.kcal, pc = (v, c) => g.mode === '%' ? Math.round(k * (+v || 0) / 100 / c) : Math.round(+v || 0);
    const o = {...(n || {}), kcal: k, prot: pc(g.p, 4), carb: pc(g.c, 4), fat: pc(g.f, 9), man: 1, water: n ? n.water : 0};
    try { if (ojPause()) { const up = n && n.tdee > k ? n.tdee : Math.round(k * 1.15 / 10) * 10; if (up > k) { o.carb += Math.round((up - k) / 4); o.kcal = up; o.pz = 1; } } } catch (e) {} /* semaine de maintien du suivi d'objectif (src/js/coach/suivi-donnees.js) */
    return o; }
  return n;
}
let fdG = null;
function fdGoalOpen() {
  let n = null; try { const x = nutriPlan(); n = x.miss ? null : x; } catch (e) {}
  const g0 = S.settings.fdGoal || {}; fdG = {on: g0.on ? 1 : 0, mode: g0.mode || 'g', kcal: g0.kcal || (n ? n.kcal : 2000), p: g0.p ?? (n ? n.prot : 150), c: g0.c ?? (n ? n.carb : 200), f: g0.f ?? (n ? n.fat : 65), auto: n};
  modal(`${shHead(T('Objectifs', 'Goals'))}<div class="sbd" id="fdgb"></div><div class="sft"><button class="btn primary block" data-act="fd-g-ok">${T('Enregistrer', 'Save')}</button></div>`, {fs: true, id: 'fdgoal'});
  fdGoalDraw();
}
function fdGoalDraw() {
  const b = $('#fdgb'); if (!b || !fdG) return; const n = fdG.auto, pct = fdG.mode === '%', sum = (+fdG.p || 0) + (+fdG.c || 0) + (+fdG.f || 0);
  const kOf = pct ? null : Math.round((+fdG.p || 0) * 4 + (+fdG.c || 0) * 4 + (+fdG.f || 0) * 9);
  b.innerHTML = `<div class="chips"><button class="chip${fdG.on ? '' : ' on'}" data-act="fd-g-on" data-v="0">${T('Automatique', 'Automatic')}</button><button class="chip${fdG.on ? ' on' : ''}" data-act="fd-g-on" data-v="1">${T('À la main', 'Manual')}</button></div>
    ${!fdG.on ? (n ? `<div class="fjgo"><b>${n.kcal.toLocaleString(LOC())}</b><span>${T('kcal par jour', 'kcal per day')}</span></div><div class="fjmac g3">${[['p', T('Protéines', 'Protein'), n.prot], ['c', T('Glucides', 'Carbs'), n.carb], ['f', T('Lipides', 'Fat'), n.fat]].map(([k, l, v]) => `<div style="--c:${FD_MC[k]}"><b>${v} g</b><span>${l}</span></div>`).join('')}</div><p class="small muted" style="margin-top:12px">${T('Calculé avec ton profil et ton objectif. Il s’ajuste chaque semaine selon ton poids.', 'Worked out from your profile and goal. It adjusts weekly with your weight.')}</p><button class="btn block" data-act="ob-edit">${ic('pencil', 16)} ${T('Modifier mon profil', 'Edit my profile')}</button>`
      : `<p class="small muted" style="margin-top:12px">${T('Entre ton poids, ta taille, ton âge et ton sexe : l’appli calcule ton objectif. Ou choisis « À la main ».', 'Enter your weight, height, age and sex, and the app works out your goal. Or choose “Manual”.')}</p><button class="btn primary block fjneed" data-act="ob-edit">${T('Calculer mon objectif', 'Work out my goal')}</button>`)
    : `<label>${T('Calories par jour', 'Calories per day')}</label><input data-fdg="kcal" inputmode="numeric" value="${fdG.kcal}">
    <label>${T('Macros en', 'Macros in')}</label><div class="chips"><button class="chip${pct ? '' : ' on'}" data-act="fd-g-mode" data-v="g">${T('grammes', 'grams')}</button><button class="chip${pct ? ' on' : ''}" data-act="fd-g-mode" data-v="%">%</button></div>
    <div class="grid2" style="grid-template-columns:repeat(3,1fr)"><div><label>${T('Protéines', 'Protein')} (${pct ? '%' : 'g'})</label><input data-fdg="p" inputmode="decimal" value="${fdG.p}"></div><div><label>${T('Glucides', 'Carbs')} (${pct ? '%' : 'g'})</label><input data-fdg="c" inputmode="decimal" value="${fdG.c}"></div><div><label>${T('Lipides', 'Fat')} (${pct ? '%' : 'g'})</label><input data-fdg="f" inputmode="decimal" value="${fdG.f}"></div></div>
    <p class="small ${pct && Math.abs(sum - 100) > .5 ? '' : 'muted'}" id="fdgh" style="margin-top:8px">${pct ? T(`Total : ${sum} % (il faut arriver à 100 %)`, `Total: ${sum}% (must be 100%)`) : T(`Les macros font ${kOf} kcal.`, `The macros add up to ${kOf} kcal.`)}</p>
    <p class="small muted">${T('Seul le journal alimentaire suit ces objectifs. Le plan nutrition du Profil garde son calcul.', 'Only the food diary follows these goals. The Profile nutrition plan keeps its own calculation.')}</p>
    <p class="small muted" style="margin-top:8px">${ic('info', 13)} ${T('Ces objectifs sont des estimations pour un adulte en santé, pas un avis médical. Si tu es enceinte, que tu as une condition médicale ou une relation difficile avec la nourriture, parle-en à un médecin ou à un·e diététiste.', 'These goals are estimates for a healthy adult, not medical advice. If you are pregnant, have a medical condition or a difficult relationship with food, talk to a doctor or a dietitian.')}</p>`}`;
  b.querySelectorAll('[data-fdg]').forEach(i => i.addEventListener('input', () => { const v = parseFloat(i.value.replace(',', '.')); fdG[i.dataset.fdg] = v >= 0 ? v : 0; const h = $('#fdgh'); if (!h) return; const pc = fdG.mode === '%', s2 = (+fdG.p || 0) + (+fdG.c || 0) + (+fdG.f || 0); h.textContent = pc ? T(`Total : ${s2} % (il faut arriver à 100 %)`, `Total: ${s2}% (must be 100%)`) : T(`Les macros font ${fdKc((+fdG.p || 0) * 4 + (+fdG.c || 0) * 4 + (+fdG.f || 0) * 9)} kcal.`, `The macros add up to ${fdKc((+fdG.p || 0) * 4 + (+fdG.c || 0) * 4 + (+fdG.f || 0) * 9)} kcal.`); }));
}
function fdGoalOk() {
  if (!fdG) return;
  if (fdG.on) { if (!(+fdG.kcal >= 800)) { toast(T('Entre au moins 800 kcal', 'Enter at least 800 kcal')); return; }
    if (fdG.mode === '%' && Math.abs((+fdG.p || 0) + (+fdG.c || 0) + (+fdG.f || 0) - 100) > .5) { toast(T('Le total doit être de 100 %', 'The total must be 100%')); return; } }
  S.settings.fdGoal = {on: fdG.on ? 1 : 0, mode: fdG.mode, kcal: Math.round(+fdG.kcal || 0), p: +fdG.p || 0, c: +fdG.c || 0, f: +fdG.f || 0}; fdG = null; save(); closeAll(); render(); toast(T('Objectifs enregistrés', 'Goals saved'));
}
const fdShift = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return dkey(x); };
/* ---------- Eau (ml ; verre et objectif réglables) ---------- */
const fdWc = () => ({ml: 250, goal: 0, ...(FD().wc || {})});
const fdWml = d => { const F = FD(); return F.wm && F.wm[d] != null ? +F.wm[d] : (+((F.w || {})[d]) || 0) * 250; };
const fdWGoalMl = n => { const c = fdWc(); return c.goal > 0 ? +c.goal : n && n.water ? Math.round(n.water * 1000 / 50) * 50 : 2000; };
const fdL = ml => (ml / 1000).toLocaleString(LOC(), {maximumFractionDigits: 2}) + ' L';
function fdWSet() {
  const c = fdWc(), n = fdTarget();
  modal(`${shHead(T('Eau', 'Water'))}<div class="sbd"><label>${T('Taille d’un verre', 'Glass size')}</label><div class="chips">${[150, 200, 250, 330, 500, 750].map(v => `<button class="chip${c.ml === v ? ' on' : ''}" data-act="fd-wml" data-v="${v}">${v} ml</button>`).join('')}</div>
    <label style="margin-top:12px">${T('Objectif par jour (litres)', 'Daily goal (liters)')}</label><input id="fdwg" inputmode="decimal" value="${c.goal ? DN(c.goal / 1000) : ''}" placeholder="${T('Auto', 'Auto')} : ${DN(fdWGoalMl(n && !c.goal ? n : null) / 1000)}">
    <p class="small muted">${T('Vide = calculé selon ton poids (environ 35 ml par kg).', 'Empty = based on your weight (about 35 ml per kg).')}</p></div>
    <div class="sft"><button class="btn primary block" data-act="fd-w-ok">${T('Enregistrer', 'Save')}</button></div>`, {id: 'fdwset'});
}
/* ---------- Pas et exercice du jour (affichés seulement : le plan compte déjà tes séances) ---------- */
const fdStepC = {};
function fdExo(d) { return Math.round(S.history.filter(h => h.date && dkey(h.date) === d).reduce((a, h) => { const e = h.exercises && h.exercises.length === 1 ? h.exercises[0] : null, s = e && e.sets.length === 1 ? e.sets[0] : null; return a + (s && +s.kc ? +s.kc : (typeof hcKcal === 'function' ? hcKcal(h) : 0)); }, 0)); }
/* 27 déc. 2026 (le propriétaire : 2 661 pas ici, 3 607 dans Samsung Health à 18 h 11). La journée ENTIÈRE est demandée, de minuit à minuit, même pour aujourd'hui.
   Health Connect donne à chaque enregistrement la part de sa durée qui tombe dans la période demandée : s'arrêter à « maintenant » ne rendait que les trois quarts
   des pas à 18 h quand une appli (Samsung Health) écrit ceux du jour d'un seul bloc. Rien n'est écrit dans l'avenir, donc rien n'est compté en trop.
   Le jour va jusqu'au minuit suivant (un jour de 25 heures perdait sa dernière heure). Si le téléphone refuse une fin dans l'avenir, on relit jusqu'à maintenant, comme avant. */
function fdStepsRead(d) {
  const a = new Date(d + 'T00:00:00'), b = new Date(a); b.setDate(b.getDate() + 1);
  const lire = fin => { try { return Promise.resolve(HC().readSteps({start: a.toISOString(), end: fin.toISOString()})); } catch (e) { return Promise.reject(e); } };
  return lire(b).catch(e => { const n = new Date(); if (b <= n || n <= a) throw e; return lire(n); });
}
/* 27 déc. 2026 : une seule source de pas à la fois, comme les autres applis. Le module Android (ver 8) donne dans « src » le total de chaque source prise seule :
   on garde la plus grande. Le total de Health Connect (« steps ») additionnait presque les pas comptés par le téléphone et ceux de Samsung Health, écrits d'un seul bloc
   pour la journée, quand le téléphone passait avant dans la priorité réglée par le joueur (7 928 au lieu de 4 790 chez le propriétaire) ; et quand deux sources comptent
   les mêmes minutes, il ne garde que la première de la liste, même si elle a moins de pas. Appli Android plus vieille, ou iPhone (liste vide : Apple Santé retire
   déjà les doublons) : « steps ». */
const fdStepsBest = r => { const a = ((r && r.src) || []).map(x => +(x && x.n) || 0).filter(n => n > 0); return Math.round(a.length ? Math.max(...a) : +(r && r.steps) || 0); };
function fdSteps(d) {
  try { if (typeof hcSteps !== 'function' || !hcSteps() || d > fdToday()) return null; } catch (e) { return null; } /* un jour à venir n'a pas de pas : rien à lire, rien à montrer */
  const c = fdStepC[d]; if (c && (c.busy || Date.now() - c.t < (d === fdToday() ? 2 : 10) * 60000)) return c.n; /* aujourd'hui : relu au plus toutes les 2 minutes (les pas montent) ; un autre jour : 10 */
  fdStepC[d] = {n: c ? c.n : null, t: c ? c.t : 0, busy: 1};
  fdStepsRead(d).then(r => { const n = fdStepsBest(r), old = c ? c.n : null; fdStepC[d] = {n, t: Date.now()}; if (n !== old && ['food', 'foodm'].includes(cur().v)) render(); }, () => { fdStepC[d] = {n: c ? c.n : null, t: Date.now()}; });
  return c ? c.n : null;
}
/* Retour dans l'appli (27 déc. 2026) : le journal resté ouvert montrait les pas de son dernier dessin, parfois vieux de plusieurs heures.
   Ceux du jour affiché sont relus tout de suite, sans attendre les 10 minutes ; l'écran ne se redessine que si le nombre a changé. */
document.addEventListener('visibilitychange', () => {
  try { if (document.visibilityState !== 'visible' || !['food', 'foodm'].includes(cur().v)) return;
    const d = cur().d || fdToday(), c = fdStepC[d]; if (c && !c.busy) c.t = 0; fdSteps(d); } catch (e) {}
});
/* ---------- Pointe de tarte des macros ---------- */
function fdPie(t, sz = 92) {
  const a = [[t.c * 4, '#34d399'], [t.p * 4, '#60a5fa'], [t.f * 9, '#f472b6']].filter(x => x[0] > 0), tot = a.reduce((s, x) => s + x[0], 0);
  if (!tot) return `<svg viewBox="0 0 32 32" width="${sz}" height="${sz}" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="var(--line)"/></svg>`;
  let ang = -Math.PI / 2; const P = th => `${(16 + 15 * Math.cos(th)).toFixed(2)} ${(16 + 15 * Math.sin(th)).toFixed(2)}`;
  return `<svg viewBox="0 0 32 32" width="${sz}" height="${sz}" aria-hidden="true">${a.map(([v, c]) => { const da = v / tot * 2 * Math.PI; if (da > 2 * Math.PI - .001) return `<circle cx="16" cy="16" r="15" fill="${c}"/>`; const s = `<path d="M16 16 L${P(ang)} A15 15 0 ${da > Math.PI ? 1 : 0} 1 ${P(ang + da)} Z" fill="${c}" stroke="var(--card)" stroke-width=".5"/>`; ang += da; return s; }).join('')}</svg>`;
}
function fdPieBlock(t) {
  const kc = t.p * 4 + t.c * 4 + t.f * 9, pc = v => kc ? Math.round(v / kc * 100) : 0, li = (c, l, g, k) => `<span><i style="background:${c}"></i>${l}<b>${Math.round(g)} g</b><small>${pc(k)} %</small></span>`;
  return `<div class="fjpie">${fdPie(t)}<div class="fjleg">${li('#34d399', T('Glucides', 'Carbs'), t.c, t.c * 4)}${li('#60a5fa', T('Protéines', 'Protein'), t.p, t.p * 4)}${li('#f472b6', T('Lipides', 'Fat'), t.f, t.f * 9)}</div></div>`;
}
function fdMicro(t, n, all) {
  const mic = (lab, k, u, lim) => t[k + 'n'] || all ? `<span>${lab} <b>${t[k + 'n'] ? Math.round(t[k]) : '—'}</b> ${u}${lim ? ` <small class="muted">/ ${lim}</small>` : ''}</span>` : '';
  return mic(T('Fibres', 'Fiber'), 'fi', 'g', n ? Math.round(n.kcal / 1000 * 14) : 30) + mic(T('Sucres', 'Sugars'), 'su', 'g', n ? Math.round(n.kcal * .1 / 4) : 50) + mic('Sodium', 'na', 'mg', 2300);
}
/* ---------- Écran d'une journée ---------- */
function fdNav(d, menu) {
  const t0 = fdToday();
  return `<div class="fjnav"><button class="btn sm" data-act="fd-day" data-d="${fdShift(d, -1)}" aria-label="${T('Jour d’avant', 'Previous day')}">${ic('chevl', 18)}</button><label class="fjdl">${ic('calendar', 16)}<span>${esc(fdLbl(d, true))}</span><input type="date" data-fdd="1" data-dots="food" value="${d}" aria-label="${T('Choisir le jour', 'Pick the day')}"></label><button class="btn sm" data-act="fd-day" data-d="${fdShift(d, 1)}" aria-label="${T('Jour d’après', 'Next day')}">${ic('chevr', 18)}</button>${menu || ''}</div>
    `; /* 12.151.0 : « Aujourd'hui » est dans notre calendrier (dpOpen) */
}
function vFood() {
  fdCatch(); caLoad(); try { fdPayScore(); fdPayWeigh(); } catch (e) {} /* 26 déc. 2026 : score-repas.js */
  const c = stack[stack.length - 1], d = c.d || fdToday(), list = fdDay(d), t = fdSum(list), n = fdGoalFor(d), sel = c.sel || null, y = fdDay(fdShift(d, -1));
  const row = e => fdEntRow(e, sel);
  const note = (FD().note || {})[d] || '', w0 = dkey(weekStart(new Date(d + 'T12:00:00'))), wkHas = [0, 1, 2, 3, 4, 5, 6].some(i => fdDay(fdShift(w0, i)).length);
  return `${sel ? fdSelBar(c) : fdNav(d, `<button class="btn sm" data-act="fd-dmenu" data-d="${d}" aria-label="${T('Options de la journée', 'Day options')}">${ic('more', 18)}</button>`)}
    ${d > fdToday() ? `<p class="small muted" style="margin:-4px 0 8px;text-align:center">${fdPlOn() ? T('Jour à venir : ce que tu ajoutes est prévu. Coche-le quand tu l’auras mangé.', 'Upcoming day: what you add is planned. Check it off once eaten.') : T('Journée planifiée d’avance : elle comptera le moment venu.', 'Day planned ahead: it will count once it arrives.')}</p>` : ''}
    ${fdUndo && fdUndo.d === d ? `<div class="fjundo" data-noswipe="1" style="--ut:${fdUndoArm()}ms"><span>${fdUndo.t || T('Aliments retirés', 'Foods removed')}</span><button class="btn sm" data-act="fd-undo">${T('Annuler', 'Undo')}</button><i class="fjut"></i></div>` : ''}
    ${fdDash(d, t, n)}
    ${sel ? '' : fdScoreCard(d)}
    ${sel ? '' : fdPlLine(d, t, n)}
    ${sel ? '' : fdFastCard()}
    ${FDM().map((mn, m) => { const L = list.filter(e => e.m === m), s = fdSum(L), np = fdPh(d, m).length, mi = fdMI(m), g = fdMealGoal(m, n), np2 = fdPlan(d).filter(e => e.m === m).length, hy = !sel && !L.length && !np2 && y.some(e => e.m === m);
      return `<div class="card fjmeal${L.length || np2 ? '' : ' mt'}" data-m="${m}"><div class="fjhd"><button class="fjmt" data-act="fd-mopen" data-d="${d}" data-m="${m}">${fdTl(mi[0], mi[1], 22)}<span class="fjn"><b>${esc(T(...mn))}${np ? ' ' + ic('camera', 13) : ''}</b><span class="small muted">${L.length ? `<span class="fjmk"${g && s.k > g * 1.1 ? ' style="color:#f97316"' : ''}>${Math.round(s.k).toLocaleString(LOC())}${g ? ' / ' + g : ''} kcal</span> · ${Math.round(s.p)} g ${T('prot.', 'protein')}` : np2 ? T('Rien de coché pour l’instant', 'Nothing checked off yet') : g ? T(`Rien de noté · ${g} kcal visées`, `Nothing logged · ${g} kcal target`) : T('Rien de noté', 'Nothing logged')}</span></span></button>${sel ? '' : `${fdMealChip(d, m, L)}<button class="fjdots" data-act="fd-mmenu" data-d="${d}" data-m="${m}" aria-label="${T('Options du repas', 'Meal options')}">${ic('more', 18)}</button><button class="fjplus" data-act="fd-add" data-d="${d}" data-m="${m}" aria-label="${T(`Ajouter : ${mn[0]}`, `Add to ${mn[1]}`)}">${ic('plus', 20)}</button>`}</div>
      ${L.length ? `<div class="fjls">${L.map(row).join('')}</div>` : ''}
      ${fdPlBlock(d, m, sel)}
      ${hy ? `<button class="fjhy" data-act="fd-copy" data-d="${d}" data-m="${m}">${ic('copy', 14)} ${T('Comme hier', 'Same as yesterday')} · ${fdKc(fdSum(y.filter(e => e.m === m)).k)} kcal</button>` : ''}</div>`; }).join('')}
    ${sel ? '<div style="height:72px"></div>' : `${!list.length && y.length ? `<button class="btn block" data-act="fd-copy" data-d="${d}" data-m="-1">${ic('copy', 16)} ${T('Recopier toute la journée d’hier', 'Copy all of yesterday')}</button>` : ''}
    ${fdO('sug') && n && d >= fdToday() && n.kcal - t.k >= 100 ? `<button class="card fjsug" data-act="fd-sug" data-d="${d}">${fdTl('bulb', '#facc15')}<span class="fjn"><b>${T('Quoi manger ensuite?', 'What to eat next?')}</b><span class="small muted">${T(`Des repas complets pour les ${fdKc(n.kcal - t.k)} kcal qu’il te reste`, `Complete meals for your ${fdKc(n.kcal - t.k)} kcal left`)}</span></span>${ic('chevr', 18)}</button>` : ''}
    ${fdWater(d, n)}
    ${wkHas || list.length ? `<h3 class="fjh">${T('Ton bilan', 'Your summary')}</h3>` : ''}
    ${!wkHas && !list.length ? '' : fdWeek(d, fdTarget())}
    ${fdNutCard(d, t, n, list)}
    ${(() => { if (!fdO('ins')) return ''; const I = fdInsights(); return I.length ? `<div class="card"><b>${T('Ce qu’on remarque', 'What we noticed')}</b>${I.map(x => `<div class="fjinr">${fdTl('bulb', '#a78bfa', 16)}<span>${esc(x)}</span></div>`).join('')}<p class="small muted" style="margin:8px 0 0">${T('D’après tes journées notées des 4 dernières semaines.', 'From your logged days of the last 4 weeks.')}</p></div>` : ''; })()}
    <div class="card"><b>${T('Note du jour', 'Day note')}</b><textarea class="fjnote" data-fdnote="${d}" rows="1" maxlength="500" placeholder="${T('ex. restaurant, fête, maladie…', 'e.g. restaurant, party, sick…')}">${esc(note)}</textarea></div>
    <h3 class="fjh">${T('Plus', 'More')}</h3>
    <div class="fjtls">${[['go', 'bookopen', '#fb923c', T('Recettes', 'Recipes'), 'data-v="foodrec"'], ['go', 'book', '#60a5fa', T('Mes aliments', 'My foods'), 'data-v="foodmine"'], ['go', 'calendar', '#34d399', T('Mes journées', 'My days'), 'data-v="foodh"'], ...(fdO('day') ? [['fs-prog', 'chart', '#22c55e', T('Progrès', 'Progress'), '']] : []), ['go', 'package', '#fb923c', T('Épicerie', 'Groceries'), 'data-v="foodshop"'], ['fd-ai', 'spark', '#a78bfa', T('Avec le coach', 'With the coach'), `data-d="${d}"`], ['fd-goal', 'target', '#f472b6', T('Objectifs', 'Goals'), ''], ['fd-optm', 'gear', '#94a3b8', T('Options', 'Options'), '']].map(([a, i, c, l, x]) => `<button data-act="${a}" ${x}>${fdTl(i, c)}<span>${l}</span></button>`).join('')}</div>
    <div style="height:110px"></div>`}`;
}
/* Scan et « Ajouter un aliment » toujours visibles, dans une bande pleine au-dessus du menu (12.286.0 : les anciens boutons ronds cachaient les calories). Hors de #app, sinon ils suivent le défilement.
   27 déc. 2026 (demande du propriétaire) : un appui long sur « Ajouter un aliment » fait apparaître quatre raccourcis en rangée au-dessus (src/js/nutrition/raccourcis.js). */
const fdKc = v => Math.round(v).toLocaleString(LOC());
function fdFab(c) {
  const old = document.getElementById('fdfab'); if (old) old.remove();
  if (!c || c.v !== 'food' || c.sel) { try { fdxFerme(); } catch (e) {} return; } const d = c.d || fdToday(), el = document.createElement('div'); el.id = 'fdfab'; el.className = 'fjfab';
  el.innerHTML = `<button class="fjfb s" data-act="fd-scan0" data-d="${d}" aria-label="${T('Scanner un code-barres', 'Scan a barcode')}">${ic('scan', 22)}</button><button class="fjfb add" data-act="fd-add" data-d="${d}" aria-label="${T('Ajouter un aliment. Appui long : raccourcis', 'Add a food. Press and hold: shortcuts')}">${ic('plus', 20)} ${T('Ajouter un aliment', 'Add a food')}</button>`;
  document.body.appendChild(el); try { iconize(el); } catch (e) {} try { fdxTip(el); } catch (e) {}
}
/* Résumé de la semaine (lundi à dimanche de la journée affichée) */
function fdWeek(d, n) {
  const w0 = dkey(weekStart(new Date(d + 'T12:00:00'))), days = Array.from({length: 7}, (_, i) => fdShift(w0, i)), vals = days.map(x => fdDay(x).length ? fdSum(fdDay(x)).k : null), got = vals.filter(v => v != null);
  const goal = n ? n.kcal : 0, mx = Math.max(goal * 1.25, ...got, 1), avg = got.length ? Math.round(got.reduce((a, b) => a + b, 0) / got.length) : 0, inT = goal ? got.filter(v => Math.abs(v - goal) <= goal * .1).length : 0;
  return `<div class="card"><div class="row between"><b>${T('Cette semaine', 'This week')}</b><span class="small muted">${got.length ? T(`moyenne ${avg} kcal`, `average ${avg} kcal`) : ''}</span></div>
    <div class="fjwk" data-noswipe="1">${goal ? `<em style="bottom:${goal / mx * 100}%"></em>` : ''}${days.map((x, i) => { const v = vals[i], over = goal && v > goal * 1.1; return `<button class="fjwb${x === d ? ' on' : ''}" data-act="fd-day" data-d="${x}"><i style="height:${v ? Math.max(3, v / mx * 100) : 0}%;background:${over ? '#f97316' : '#22c55e'}"></i><span>${new Date(x + 'T12:00:00').toLocaleDateString(LOC(), {weekday: 'narrow'})}</span></button>`; }).join('')}</div>
    ${goal ? `<p class="small muted" style="margin:6px 0 0">${T(`${inT} jour${inT > 1 ? 's' : ''} sur ${got.length} dans l’objectif (à 10 % près)`, `${inT} of ${got.length} day${got.length > 1 ? 's' : ''} on target (within 10%)`)}</p>` : ''}</div>`;
}
/* ---------- Écran d'un repas (aliments, total, tarte, nutriments, photos) ---------- */
const fdPh = (d, m) => (((FD().ph || {})[d] || {})[m] || []);
function vFoodMeal() {
  const c = stack[stack.length - 1], d = c.d || fdToday(), m = Math.min(+c.m || 0, FDM().length - 1), L = fdDay(d).filter(e => e.m === m), t = fdSum(L), n = fdGoalFor(d), y = fdDay(fdShift(d, -1)).filter(e => e.m === m), mg = fdMealGoal(m, n), sel = c.sel || null;
  return `${sel ? fdSelBar(c) : fdNav(d, `<button class="btn sm" data-act="fd-mmenu" data-d="${d}" data-m="${m}" aria-label="${T('Options du repas', 'Meal options')}">${ic('more', 18)}</button>`)}
    <div class="chips fjtabs" data-noswipe="1">${FDM().map((x, i) => `<button class="chip${i === m ? ' on' : ''}" data-act="fd-mtab" data-m="${i}">${esc(T(...x))}</button>`).join('')}<button class="chip" data-act="fd-open" data-d="${d}">${T('Tous les repas', 'All meals')}</button></div>
    <div class="card fjmeal">${L.length ? L.map(e => fdEntRow(e, sel)).join('') : `<p class="small muted" style="margin:4px 0">${T('Rien de noté pour ce repas.', 'Nothing logged for this meal.')}</p>`}${fdPlBlock(d, m, sel)}
      <div class="row between" style="margin-top:8px"><b>${T('Total', 'Total')}</b><b style="font-size:20px;color:${mg && t.k > mg * 1.1 ? '#f97316' : '#22c55e'}">${Math.round(t.k)}${mg ? ' / ' + mg : ''} <small style="font-size:13px">kcal</small></b></div>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn sm primary" style="flex:1" data-act="fd-add" data-d="${d}" data-m="${m}">${ic('plus', 15)} ${T('Ajouter', 'Add')}</button>${d > fdToday() || !fdPlOn() ? '' : `<button class="btn sm" data-act="fd-add" data-d="${d}" data-m="${m}" data-pl="1">${ic('calendar', 15)} ${T('Prévoir', 'Plan')}</button>`}${y.length ? `<button class="btn sm" data-act="fd-copy" data-d="${d}" data-m="${m}">${ic('copy', 15)} ${T('Comme hier', 'Same as yesterday')}</button>` : ''}</div></div>
    <div class="card"><b>${T(`Macros du ${fdMN(m).toLowerCase()}`, `${fdMN(m)} macros`)}</b>${fdPieBlock(t)}</div>
    <div class="card"><div class="row between"><b>${T('Nutriments', 'Nutrients')}</b>${L.length ? `<button class="btn sm" data-act="fd-nut" data-d="${d}" data-m="${m}">${T('Détails', 'Details')}</button>` : ''}</div>${fdNutRows(t, n, L.length)}</div>
    <div class="card"><div class="row between"><b>${T('Photos', 'Photos')}</b><label class="btn sm">${ic('camera', 14)} ${T('Ajouter une photo', 'Add a photo')}<input type="file" accept="image/*" data-fdphoto="1" data-d="${d}" data-m="${m}" hidden></label></div>
      ${fdPh(d, m).length ? `<div class="fjphs">${fdPh(d, m).map(id => `<button data-act="fd-phv" data-d="${d}" data-m="${m}" data-id="${id}"><img data-ph="${id}" alt=""></button>`).join('')}</div>` : `<p class="small muted" style="margin:6px 0 0">${T('Une photo de ton assiette, pour t’en souvenir.', 'A photo of your plate, to remember it.')}</p>`}</div>`;
}
async function fdPhotoAdd(file, d, m) {
  try { const data = await shrinkImg(file, 1280, .82), id = 'fp' + uid(); await phPut(id, data); phCache[id] = data;
    const P = FD().ph = FD().ph || {}, D = P[d] = P[d] || {}; (D[m] = D[m] || []).push(id); save(); render(); setTimeout(phFill, 50); try { cpQueue(2000); } catch (e) {} toast(T('Photo ajoutée', 'Photo added'));
  } catch (e) { toast(e && e.message ? e.message : T('Photo impossible', 'Photo failed')); }
}
function fdPhotoView(d, m, id) {
  modal(`<img data-ph="${id}" alt="" style="width:100%;border-radius:14px;display:block"><div class="row" style="gap:8px;margin-top:10px"><button class="btn" style="flex:1" data-act="close">${T('Fermer', 'Close')}</button><button class="btn danger" data-act="fd-phdel" data-d="${d}" data-m="${m}" data-id="${id}">${ic('trash', 15)} ${T('Supprimer', 'Delete')}</button></div>`, {id: 'fdphv'});
  phFill();
}
async function fdPhotoDel(d, m, id) {
  if (!(await askConfirm(T('Supprimer cette photo?', 'Delete this photo?'), T('Supprimer', 'Delete')))) return;
  const D = ((FD().ph || {})[d] || {}); D[m] = (D[m] || []).filter(x => x !== id); if (!D[m].length) delete D[m]; if (!Object.keys(D).length) delete FD().ph[d];
  try { await phDel(id); } catch (e) {} delete phCache[id]; try { cpGone(id); } catch (e) {} save(); closeAll(); render(); setTimeout(phFill, 50);
}
/* ---------- Toutes les journées (Profil) ---------- */
function fdDays(n) { const out = []; let d = dkey(new Date()); for (let i = 0; i < n; i++) { out.push(d); d = fdShift(d, -1); } return out; }
/* 12.169.0 : tendances sur 7, 30 ou 90 jours : moyennes des jours notés (calories et macros) face à l'objectif du jour, jours dans la cible (± 10 %), jours où les protéines sont atteintes, et une barre par jour avec la ligne de l'objectif */
function fdTrend(np) {
  const days = []; let d = fdToday(); for (let i = 0; i < np; i++) { days.unshift(d); d = fdShift(d, -1); }
  const rows = days.map(x => { const L = fdDay(x), t = fdSum(L), g = fdGoalFor(x); return {d: x, on: L.length > 0, t, g}; }), on = rows.filter(r => r.on), n = on.length;
  const av = k => n ? on.reduce((a, r) => a + (r.t[k] || 0), 0) / n : 0, gv = k => { const L = on.filter(r => r.g && r.g[k]); return L.length ? L.reduce((a, r) => a + r.g[k], 0) / L.length : 0; };
  const inT = on.filter(r => r.g && r.g.kcal && Math.abs(r.t.k - r.g.kcal) <= r.g.kcal * .1).length, pOk = on.filter(r => r.g && r.g.prot && r.t.p >= r.g.prot * .95).length;
  const mx = Math.max(1, ...rows.map(r => Math.max(r.t.k, (r.g && r.g.kcal) || 0))) * 1.08, W = 320, H = 110, bw = W / np, gk = gv('kcal');
  const bars = rows.map((r, i) => { if (!r.on) return ''; const h = r.t.k / mx * H, ok = r.g && r.g.kcal ? Math.abs(r.t.k - r.g.kcal) <= r.g.kcal * .1 : true, over = r.g && r.g.kcal && r.t.k > r.g.kcal * 1.1;
    return `<rect x="${(i * bw + bw * .15).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${Math.max(1, bw * .7).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, bw * .3).toFixed(1)}" fill="${over ? '#f97316' : ok ? '#22c55e' : '#60a5fa'}"/>`; }).join('');
  const gl = gk ? `<line x1="0" x2="${W}" y1="${(H - gk / mx * H).toFixed(1)}" y2="${(H - gk / mx * H).toFixed(1)}" stroke="var(--muted)" stroke-dasharray="4 4" stroke-width="1"/>` : '';
  const cell = (l, v, g, u, c) => `<div class="fjtrc"><small>${l}</small><b style="color:${c}">${Math.round(v).toLocaleString(LOC())}${u}</b>${g ? `<span class="small muted">/ ${Math.round(g).toLocaleString(LOC())}${u}</span>` : ''}</div>`;
  return `<div class="card fjtr"><div class="row between" style="align-items:center"><b>${T('Tendances', 'Trends')}</b><div class="chips" style="margin:0">${[7, 30, 90].map(k => `<button class="chip${k === np ? ' on' : ''}" data-act="fd-tp" data-v="${k}">${T(k + ' j', k + ' d')}</button>`).join('')}</div></div>
    ${n ? `<svg viewBox="0 0 ${W} ${H}" class="fjtrs" preserveAspectRatio="none" role="img" aria-label="${T('Calories par jour', 'Calories per day')}">${gl}${bars}</svg>
    <div class="small muted" style="display:flex;gap:12px;flex-wrap:wrap;margin:4px 0 10px"><span><i class="fjdot" style="--c:#22c55e"></i>${T('dans la cible (± 10 %)', 'on target (± 10%)')}</span><span><i class="fjdot" style="--c:#60a5fa"></i>${T('sous', 'under')}</span><span><i class="fjdot" style="--c:#f97316"></i>${T('au-dessus', 'over')}</span>${gk ? `<span>- - ${T('objectif', 'goal')}</span>` : ''}</div>
    <div class="fjtrg">${cell(T('Calories', 'Calories'), av('k'), gk, '', 'var(--text)')}${cell(T('Protéines', 'Protein'), av('p'), gv('prot'), ' g', FD_MC.p)}${cell(T('Glucides', 'Carbs'), av('c'), gv('carb'), ' g', FD_MC.c)}${cell(T('Lipides', 'Fat'), av('f'), gv('fat'), ' g', FD_MC.f)}</div>
    <p class="small" style="margin:10px 0 0">${T(`Moyenne des <b>${n}</b> jour${n > 1 ? 's' : ''} noté${n > 1 ? 's' : ''} sur ${np}.`, `Average of the <b>${n}</b> day${n > 1 ? 's' : ''} logged out of ${np}.`)}${gk ? T(` Dans la cible : <b>${inT}</b> jour${inT > 1 ? 's' : ''}. Protéines atteintes : <b>${pOk}</b> jour${pOk > 1 ? 's' : ''}.`, ` On target: <b>${inT}</b> day${inT === 1 ? '' : 's'}. Protein reached: <b>${pOk}</b> day${pOk === 1 ? '' : 's'}.`) : ''}</p>`
    : `<p class="muted small" style="margin:10px 0 0">${T('Aucune journée notée sur cette période.', 'No day logged in this period.')}</p>`}</div>`;
}
function vFoodHist() {
  const c = stack[stack.length - 1], n = fdTarget(), t0 = fdToday(), lim = c.more || 60;
  const all = Object.keys(FD().log).filter(d => fdDay(d).length).sort().reverse(), fut = [...new Set([...all.filter(d => d > t0), ...(fdPlOn() ? Object.keys(FD().plan || {}) : []).filter(d => d > t0 && fdPlan(d).length)])].sort(), past = all.filter(d => d <= t0); /* 12.193.0 : jours à venir avec un plan */
  const wk = fdDays(7).filter(d => fdDay(d).length), avg = wk.length ? wk.reduce((a, d) => a + fdSum(fdDay(d)).k, 0) / wk.length : 0;
  const row = d => { const t = fdSum(d > t0 ? [...fdDay(d), ...fdPlan(d)] : fdDay(d)), lbl = new Date(d + 'T12:00:00').toLocaleDateString(LOC(), {weekday: 'short', day: 'numeric', month: 'short'});
    return `<button class="card fjhrow" data-act="fd-open" data-d="${d}"><span class="fjn"><b>${esc(lbl)}</b><span class="small muted">${d > t0 && fdPlan(d).length ? fdNbPl(fdDay(d).length + fdPlan(d).length) : fdNb(fdDay(d).length, 'aliment', 'food')}${fdWml(d) ? ` · ${fdL(fdWml(d))} ${T('d’eau', 'water')}` : ''}</span></span><span class="fjhk"><b>${Math.round(t.k).toLocaleString(LOC())}</b> kcal${n ? `<span class="fjbar" style="--c:${t.k > n.kcal * 1.1 ? '#f97316' : '#22c55e'}"><i style="width:${Math.min(100, t.k / n.kcal * 100)}%"></i></span>` : ''}</span>${ic('chevr', 16)}</button>`; };
  let mo = '', body = '';
  past.slice(0, lim).forEach(d => { const m = d.slice(0, 7); if (m !== mo) { mo = m; const s = new Date(d + 'T12:00:00').toLocaleDateString(LOC(), {month: 'long', year: 'numeric'}); body += `<div class="fjmon">${esc(s)}</div>`; } body += row(d); });
  return `${fdTrend(c.tp || 7)}<p class="small muted" style="margin:6px 2px 10px">${T(`${past.length} journée${past.length > 1 ? 's' : ''} notée${past.length > 1 ? 's' : ''} en tout, toutes gardées dans ta sauvegarde.`, `${past.length} day${past.length > 1 ? 's' : ''} logged in all, all kept in your backup.`)}</p>
    <button class="btn block ghost" data-act="fd-csv">${ic('share', 16)} ${T('Exporter mon journal (CSV)', 'Export my diary (CSV)')}</button>
    ${fut.length ? `<div class="fjmon">${T('Planifiés', 'Planned')}</div>${fut.map(row).join('')}` : ''}
    ${past.length ? body + (past.length > lim ? `<button class="btn block ghost" data-act="fd-more">${T('Voir plus', 'Show more')}</button>` : '') : `<p class="muted">${T('Aucune journée notée pour l’instant. Ajoute tes repas depuis l’écran Jour.', 'No day logged yet. Add your meals from the Today screen.')}</p>`}`;
}
function foodProfileCard() {
  const d = dkey(new Date()), t = fdSum(fdDay(d)), n = fdTarget(), nd = fdDays(30).filter(x => fdDay(x).length).length;
  return `<div class="card" data-act="go" data-v="foodh" role="button" tabindex="0" style="cursor:pointer"><div class="row between"><b>${T('Journal alimentaire', 'Food diary')}</b><span class="small muted">${T(`${nd} jour${nd > 1 ? 's' : ''} sur 30`, `${nd} day${nd === 1 ? '' : 's'} of 30`)} ${ic('chevr', 14)}</span></div><p class="small muted" style="margin:6px 0 0">${T('Aujourd’hui', 'Today')} : <b>${fdKc(t.k)}</b>${n ? ' / ' + fdKc(n.kcal) : ''} kcal</p></div>`;
}
/* Carte de l'écran Jour */
function foodDayCard() {
  fdCatch(); const d = dkey(new Date()), list = fdDay(d), t = fdSum(list), n = fdGoalFor(d);
  return `<div class="card sh-card dyrow"><div class="row" style="gap:12px;align-items:center"><span class="sh-round dyic">${ic('apple', 20)}</span><div style="flex:1;min-width:0" data-act="fd-open" data-d="${d}" role="button" tabindex="0"><span class="sh-sub">${T('Alimentation', 'Food')}</span><b class="dyn">${fdKc(t.k)}${n ? ' / ' + fdKc(n.kcal) : ''} kcal</b>${n ? `<span class="small muted">${n.kcal - t.k >= 0 ? T(`Reste ${fdKc(n.kcal - t.k)} kcal`, `${fdKc(n.kcal - t.k)} kcal left`) : T(`${fdKc(t.k - n.kcal)} kcal de trop`, `${fdKc(t.k - n.kcal)} kcal over`)} · ${T('Eau', 'Water')} ${fdL(fdWml(d))}</span>` : ''}</div><button class="btn sm" data-act="fd-open" data-d="${d}" aria-label="${T('Voir la journée', 'See the day')}">${ic('chevr', 16)}</button></div>
    ${n ? `<div class="fjm3">${[['p', T('Protéines', 'Protein'), t.p, n.prot], ['c', T('Glucides', 'Carbs'), t.c, n.carb], ['f', T('Lipides', 'Fat'), t.f, n.fat]].map(([k, l, v, g]) => `<div style="--c:${FD_MC[k]}"><small>${l}</small><div class="fjbar"><i style="width:${g ? Math.min(100, v / g * 100) : 0}%"></i></div><span><b>${Math.round(v)}</b> / ${g} g</span></div>`).join('')}</div>` : ''}
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" style="flex:1" data-act="fd-add" data-d="${d}">${ic('plus', 16)} ${T('Ajouter un aliment', 'Add a food')}</button><button class="btn" data-act="fd-scan0" data-d="${d}" aria-label="${T('Scanner', 'Scan')}">${ic('scan', 18)}</button></div></div>`;
}
function fdCopy(d, m) {
  const src = fdDay(fdShift(d, -1)).filter(e => m < 0 || e.m === m); if (!src.length) return;
  const es = src.map(e => ({...e, id: 'f' + uid()})); if (fdPlOn() && d > fdToday()) fdPlanSet(d, [...fdPlan(d), ...es]); else { const L = FD().log[d] = FD().log[d] || []; es.forEach(e => L.push(e)); fdSync(d); } save(); closeAll(); render();
  toast(T(`${src.length} aliment${src.length > 1 ? 's' : ''} recopié${src.length > 1 ? 's' : ''}`, `${src.length} food${src.length > 1 ? 's' : ''} copied`));
}
/* ---------- 12.111.0 : écran du jour façon MyNetDiary, copier, sélection, repas enregistrés, ajout rapide, eau ---------- */
const fdToday = () => dkey(new Date());
const fdLbl = (d, long) => { const t = fdToday(); if (d === t) return T('Aujourd’hui', 'Today'); if (d === fdShift(t, -1)) return T('Hier', 'Yesterday'); if (d === fdShift(t, 1)) return T('Demain', 'Tomorrow');
  const s = new Date(d + 'T12:00:00').toLocaleDateString(LOC(), long ? {weekday: 'long', day: 'numeric', month: 'long'} : {weekday: 'short', day: 'numeric'}); return s.charAt(0).toUpperCase() + s.slice(1); };
/* Un jour prévu d'avance devient aujourd'hui : son total part dans S.body sans récompense (elle se gagne en notant) */
function fdCatch() {
  /* 12.198.0 : un aliment noté sur un jour à venir (avant le plan de repas, ou depuis un autre appareil) devient « prévu » : il n'a pas pu être mangé */
  const t0 = fdToday(); let mv = 0; if (fdPlOn()) Object.keys(FD().log).forEach(d => { if (d > t0 && fdDay(d).length) { fdPlanSet(d, [...fdPlan(d), ...fdDay(d)]); delete FD().log[d]; fdSync(d); mv++; } }); if (mv) setTimeout(save, 0);
  const d = t0, L = fdDay(d); if (!L.length) return;
  const e = S.body.find(x => x.d === d), k = Math.round(fdSum(L).k);
  if (!e || !e.n || !e.n.j || e.n.kcal !== k) { fdSync(d, true); setTimeout(save, 0); }
}
/* 12.147.0 : anneau « calories restantes » + 3 macros, puis une ligne de chiffres. L'eau (fdWater) et les nutriments (fdNutCard) ont leur propre carte. */
/* 12.193.0 : ce que donnera la journée si le plan est suivi */
function fdPlLine(d, t, n) {
  const P = fdPlan(d); if (!P.length) return ''; const p = fdSum(P), k = Math.round(t.k + p.k), g = n ? n.kcal : 0, over = g && k > g * 1.1;
  return `<p class="fjplt">${ic('calendar', 14)} ${T(`Avec ton plan : <b${over ? ' style="color:#f97316"' : ''}>${k.toLocaleString(LOC())}${g ? ' / ' + g.toLocaleString(LOC()) : ''} kcal</b> · ${Math.round(t.p + p.p)} g de protéines`, `With your plan: <b${over ? ' style="color:#f97316"' : ''}>${k.toLocaleString(LOC())}${g ? ' / ' + g.toLocaleString(LOC()) : ''} kcal</b> · ${Math.round(t.p + p.p)} g protein`)}</p>`;
}
function fdDash(d, t, n) {
  const goal = n ? n.kcal : 0, left = goal ? Math.round(goal - t.k) : null, over = left != null && left < 0, N = v => Math.round(v).toLocaleString(LOC());
  const R = 54, C = 2 * Math.PI * R, pct = goal ? Math.min(1, t.k / goal) : 0, col = over ? '#f97316' : '#22c55e';
  const ring = `<svg viewBox="0 0 128 128" class="fjring" aria-hidden="true"><circle cx="64" cy="64" r="${R}" fill="none" stroke="var(--line)" stroke-width="12"/>${pct > 0 ? `<circle cx="64" cy="64" r="${R}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 64 64)"/>` : ''}</svg>`;
  const mid = left != null ? `<div class="fjmid"><b${over ? ' style="color:#f97316"' : ''}>${N(Math.abs(left))}</b><span>${over ? T('kcal de trop', 'kcal over') : T('kcal restantes', 'kcal left')}</span></div>` : `<div class="fjmid"><b>${N(t.k)}</b><span>${T('kcal mangées', 'kcal eaten')}</span></div>`;
  const mac = (lab, v, g, c) => { const rest = g ? Math.round(g - v) : null;
    return `<div class="fjmb" style="--c:${c}"><div class="fjmh"><b>${lab}</b><span><b>${Math.round(v)}</b>${g ? ` / ${g}` : ''} g</span></div><div class="fjbar"><i style="width:${g ? Math.min(100, v / g * 100) : 0}%${rest != null && rest < 0 ? ';background:#f97316' : ''}"></i></div>${rest == null ? '' : `<small${rest < 0 ? ' style="color:#f97316"' : ''}>${rest >= 0 ? T(`reste ${rest} g`, `${rest} g left`) : T(`${-rest} g de trop`, `${-rest} g over`)}</small>`}</div>`; };
  const ex = fdExo(d), st = fdSteps(d), stat = (l, v, a) => a ? `<button data-act="${a}"><b>${v}</b><span>${l}</span></button>` : `<div><b>${v}</b><span>${l}</span></div>`;
  const miss = !n && (() => { try { return !!(nutriPlan() || {}).miss; } catch (e) { return true; } })();
  return `<div class="card fjdash">${fdFamLine(d, t, n)}<div class="fjdg"><div class="fjrc">${ring}${mid}</div><div class="fjmacs">${mac(T('Protéines', 'Protein'), t.p, n && n.prot, FD_MC.p)}${mac(T('Glucides', 'Carbs'), t.c, n && n.carb, FD_MC.c)}${mac(T('Lipides', 'Fat'), t.f, n && n.fat, FD_MC.f)}</div></div>
    ${!n ? `<button class="fjset" data-act="${miss ? 'ob-edit' : 'fd-goal'}">${fdTl('target', '#22c55e')}<span class="fjn"><b>${T('Calculer mon objectif', 'Work out my goal')}</b><span class="small muted">${T('Tes calories et tes protéines par jour, en quelques questions.', 'Your daily calories and protein, in a few questions.')}</span></span>${ic('chevr', 18)}</button>` : `<div class="fjst">${stat(T('Mangées', 'Eaten'), N(t.k))}${stat(T('Objectif', 'Goal'), N(goal), 'fd-goal')}${ex ? stat(T('Exercice', 'Exercise'), N(ex)) : ''}${st != null ? stat(T('Pas', 'Steps'), st >= 10000 ? DN(Math.round(st / 100) / 10) + 'k' : N(st)) : ''}</div>`}
    ${n && n.fx ? `<p class="small muted" style="margin:6px 0 0;text-align:center">${[n.fx.cyc ? (n.fx.cyc > 0 ? T(`Jour d’entraînement : +${n.fx.cyc} kcal`, `Training day: +${n.fx.cyc} kcal`) : T(`Jour de repos : ${n.fx.cyc} kcal`, `Rest day: ${n.fx.cyc} kcal`)) : '', n.fx.wk ? (n.fx.wk > 0 ? T(`Report de la semaine : +${n.fx.wk} kcal`, `Weekly carry-over: +${n.fx.wk} kcal`) : T(`Rattrapage de la semaine : ${n.fx.wk} kcal`, `Weekly catch-up: ${n.fx.wk} kcal`)) : '', n.fx.nd ? (n.fx.nd > 0 ? T(`Reste d’hier : +${n.fx.nd} kcal`, `Left from yesterday: +${n.fx.nd} kcal`) : T(`Écart d’hier : ${n.fx.nd} kcal`, `Over yesterday: ${n.fx.nd} kcal`)) : '', n.fx.rz ? T('Report remis à zéro', 'Carry-over reset') : ''].filter(Boolean).join(' · ')}${n.fx.wk || n.fx.nd ? ` <button class="fjrz" data-act="fd-rz" data-d="${d}">${T('Repartir à zéro', 'Reset')}</button>` : n.fx.rz ? ` <button class="fjrz" data-act="fd-rz-off" data-d="${d}">${T('Annuler', 'Undo')}</button>` : ''}</p>` : ''}
    ${fdO('streak') && fdStreak() >= 2 ? `<p class="fjstk">${ic('flame', 15)} ${T(`${fdStreak()} jours notés de suite`, `${fdStreak()} days logged in a row`)}</p>` : ''}</div>`;
}
/* Eau : une barre par verre */
function fdWater(d, n) {
  const ml = fdWml(d), g = fdWGoalMl(n), v = fdWc().ml || 250, nb = Math.max(1, Math.min(12, Math.round(g / v))), L = x => (x / 1000).toLocaleString(LOC(), {maximumFractionDigits: 2});
  return `<div class="card fjwa"><div class="fjhd"><button class="fjmt" data-act="fd-wset">${fdTl('droplet', '#38bdf8', 22)}<span class="fjn"><b>${T('Eau', 'Water')}</b><span class="small muted"><span class="fjmk">${L(ml)} L</span> / ${L(g)} L</span></span></button><button class="fjdots" data-act="fd-w" data-d="${d}" data-v="-1" ${ml > 0 ? '' : 'disabled'} aria-label="${T('Un verre de moins', 'One glass less')}">${ic('minus', 18)}</button><button class="fjplus" style="--pc:#38bdf8" data-act="fd-w" data-d="${d}" data-v="1" aria-label="${T('Un verre d’eau', 'One glass of water')}">${ic('plus', 20)}</button></div>
    <div class="fjgl" aria-hidden="true">${Array.from({length: nb}, (_, i) => `<i style="--p:${Math.round(Math.max(0, Math.min(1, ml / g * nb - i)) * 100)}%"></i>`).join('')}</div></div>`;
}
function fdNutCard(d, t, n, list) {
  if (!list.length) return ''; const micro = fdMicro(t, n), part = Math.max(t.fin, t.sun, t.nan);
  return `<div class="card"><b>${T('D’où viennent tes calories', 'Where your calories come from')}</b>${fdPieBlock(t)}
    ${micro ? `<div class="fjmic">${micro}</div>${part < list.length ? `<p class="small muted" style="margin:2px 0 0">${T(`Connu pour ${part} aliment${part > 1 ? 's' : ''} sur ${list.length} (les produits scannés le donnent souvent).`, `Known for ${part} of ${list.length} foods (scanned products often have it).`)}</p>` : ''}` : ''}
    ${fdO('micro') || fdO('src') || fdO('score') ? `<button class="btn sm block" data-act="fd-nut" data-d="${d}" data-m="-1" style="margin-top:12px">${T('Voir tous les nutriments', 'See all nutrients')}</button>` : ''}</div>`;
}
/* ---------- Copier vers un ou plusieurs jours (planifier d'avance) ---------- */
let fdCp = null;
function fdCopyTo(src, from, pls) {
  if (!src.length) return; fdCp = {src: src.map(e => ({...e})), pls: pls || [], from, m: -1, days: [fdToday()], extra: []}; /* 12.266.0 : Aujourd’hui coché d’avance (demande du propriétaire) */
  modal(`${shHead(T('Copier vers…', 'Copy to…'))}<div class="sbd" id="fdcpb"></div><div class="sft"><button class="btn primary block" data-act="fd-cp-go" id="fdcpgo"></button></div>`, {fs: true, id: 'fdcp'});
  fdCpDraw();
}
function fdCpDraw() {
  const b = $('#fdcpb'); if (!b || !fdCp) return; const t0 = fdToday(), s = fdSum(fdCp.src);
  const near = [-1, 0, 1, 2, 3, 4, 5, 6, 7].map(i => fdShift(t0, i)), all = [...near, ...fdCp.extra.filter(x => !near.includes(x))];
  b.innerHTML = `<p class="small muted" style="margin:0 0 6px">${T(`${fdCp.src.length} aliment(s)`, `${fdCp.src.length} food(s)`)} · ${fdKc(s.k)} kcal · ${T('de', 'from')} ${esc(fdLbl(fdCp.from).toLowerCase())}</p>
    <label>${T('Dans quel repas', 'Into which meal')}</label><div class="chips"><button class="chip${fdCp.m < 0 ? ' on' : ''}" data-act="fd-cp-m" data-i="-1">${T('Le même', 'Same meal')}</button>${FDM().map((n, i) => `<button class="chip${fdCp.m === i ? ' on' : ''}" data-act="fd-cp-m" data-i="${i}">${T(...n)}</button>`).join('')}</div>
    <label style="margin-top:12px">${T('Quels jours (plusieurs possibles)', 'Which days (several allowed)')}</label><div class="chips">${all.map(d => `<button class="chip${fdCp.days.includes(d) ? ' on' : ''}" data-act="fd-cp-d" data-d="${d}">${esc(fdLbl(d))}${fdDay(d).length ? ' •' : ''}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:10px;align-items:center"><span class="small muted">${T('Autre date', 'Other date')}</span><input type="date" data-fdcd="1" data-dots="food" style="flex:1;margin:0"></div>
    <p class="small muted" style="margin-top:10px">${T('Un point (•) veut dire que ce jour a déjà des aliments : la copie s’ajoute, rien n’est effacé.', 'A dot (•) means that day already has foods: the copy is added, nothing is erased.')}</p>`;
  const g = $('#fdcpgo'); if (g) { g.disabled = !fdCp.days.length; g.textContent = fdCp.days.length ? T(`Copier vers ${fdCp.days.length} jour${fdCp.days.length > 1 ? 's' : ''}`, `Copy to ${fdCp.days.length} day${fdCp.days.length > 1 ? 's' : ''}`) : T('Choisis au moins un jour', 'Pick at least one day'); }
}
function fdCpGo() {
  if (!fdCp || !fdCp.days.length) return; const log = FD().log;
  fdCp.days.forEach(d => { const t0 = fdToday(), cp = e => ({...e, id: 'f' + uid(), m: fdCp.m < 0 ? e.m : fdCp.m}), prevu = e => fdPlOn() && (d > t0 || (d === t0 && (fdCp.pls || []).includes(e.id))); /* 12.193.0 : copié vers un jour à venir = prévu ; 27 déc. 2026 : un aliment prévu copié vers aujourd'hui reste prévu */
    const aPrevoir = fdCp.src.filter(prevu).map(cp), aNoter = fdCp.src.filter(e => !prevu(e)).map(cp);
    if (aPrevoir.length) fdPlanSet(d, [...fdPlan(d), ...aPrevoir]); if (aNoter.length) { const L = log[d] = log[d] || []; aNoter.forEach(e => L.push(e)); fdSync(d); } });
  const n = fdCp.days.length; fdCp = null; fdSelEnd(); save(); closeAll(); render();
  toast(T(`Copié vers ${n} jour${n > 1 ? 's' : ''}`, `Copied to ${n} day${n > 1 ? 's' : ''}`));
}
/* ---------- Sélection multiple (copier, déplacer, enregistrer, supprimer) ---------- */
const fdSelOf = () => { const c = stack[stack.length - 1]; return c && (c.v === 'food' || c.v === 'foodm') && c.sel ? c : null; };
function fdSelEnd() { const c = stack[stack.length - 1]; if (c && (c.v === 'food' || c.v === 'foodm')) delete c.sel; }
/* 27 déc. 2026 : le noté et le prévu se choisissent ensemble ; un aliment n'est jamais dans les deux listes à la fois (fdPlEat le déplace avec son identifiant) */
const fdSelAll = d => [...fdDay(d), ...fdPlan(d)];
const fdSelScope = c => { const L = fdSelAll(c.d || fdToday()); return c.v === 'foodm' ? L.filter(e => e.m === Math.min(+c.m || 0, FDM().length - 1)) : L; };
/* parmi ces identifiants, ceux des aliments seulement prévus ce jour-là */
const fdSelPl = (d, ids) => fdPlan(d).filter(e => ids.includes(e.id)).map(e => e.id);
function fdSelList() { const c = fdSelOf(); if (!c) return []; const d = c.d || fdToday(); return fdSelAll(d).filter(e => c.sel.includes(e.id)); }
/* En haut : remplace la ligne de la date et reste visible (« Annuler » écrit, choix du propriétaire, 23 déc. 2026) */
function fdSelBar(c) {
  const L = fdSelList(), n = L.length, all = n && n === fdSelScope(c).length;
  return `<div class="fjselbar"><button class="btn" data-act="fd-sel-end">${T('Annuler', 'Cancel')}</button><div class="fjseln" aria-live="polite"><b>${n ? T(`${n} aliment${n > 1 ? 's' : ''} choisi${n > 1 ? 's' : ''}`, `${n} food${n > 1 ? 's' : ''} selected`) : T('Choisis tes aliments', 'Pick your foods')}</b>${n ? `<small>${fdKc(fdSum(L).k)} kcal</small>` : ''}</div><button class="btn ghost" data-act="fd-sel-all">${all ? T('Aucun', 'None') : T('Tout', 'All')}</button></div>
    ${n <= 1 && c.v === 'food' ? `<p class="small muted" style="margin:-4px 4px 10px">${T('Garde le doigt sur un aliment pour le glisser vers un autre repas.', 'Hold a food to drag it to another meal.')}</p>` : ''}`;
}
/* En bas, à la place du menu et près du pouce : hors de #app (un écran animé garderait la barre collée à la page). Appelé après chaque affichage (ecran-deplie.js) */
function fdSelAct() {
  let el = document.getElementById('fdact'); const c = fdSelOf(); if (!c) { if (el) el.remove(); return; }
  const dis = fdSelList().length ? '' : 'disabled', pl = fdSelPl(c.d || fdToday(), c.sel).length, B = (a, i, l, x = '', off = dis) => `<button class="fjsb${x}" data-act="${a}" ${off}>${ic(i, 24)}<span>${l}</span></button>`;
  if (!el) { el = document.createElement('div'); el.id = 'fdact'; el.className = 'fjsbr'; el.setAttribute('role', 'toolbar'); document.body.appendChild(el); }
  el.setAttribute('aria-label', T('Actions sur les aliments choisis', 'Actions for selected foods')); el.innerHTML = B('fd-sel-mv', 'move', T('Déplacer', 'Move')) + B('fd-sel-cp', 'copy', T('Copier', 'Copy')) + B('fd-sel-save', 'bookmark', T('Repas', 'Meal')) + B('fd-sel-rec', 'book', T('Recette', 'Recipe'), '', pl ? 'disabled' : dis) + B('fd-sel-del', 'trash', T('Supprimer', 'Delete'), ' dg');
}
function fdMoveAsk(ids, d) { fdCp = {mv: ids, d, to: d, m: -1}; modal(`${shHead(T('Déplacer vers', 'Move to'))}<div class="sbd" id="fdmvb"></div><div class="sft"><button class="btn primary block" data-act="fd-mv-go">${T('Déplacer', 'Move')}</button></div>`, {id: 'fdmv'}); fdMvDraw(); }
function fdMvDraw() {
  const b = $('#fdmvb'); if (!b || !fdCp) return; const t0 = fdToday(), days = [...new Set([fdCp.d, fdShift(t0, -1), t0, fdShift(t0, 1), fdCp.to])].sort();
  b.innerHTML = `<p class="small muted" style="margin:0 0 6px">${T(`${fdCp.mv.length} aliment(s)`, `${fdCp.mv.length} food(s)`)}</p><label>${T('Dans quel repas', 'Into which meal')}</label><div class="chips"><button class="chip${fdCp.m < 0 ? ' on' : ''}" data-act="fd-mv-m" data-i="-1">${T('Le même', 'Same meal')}</button>${FDM().map((n, i) => `<button class="chip${fdCp.m === i ? ' on' : ''}" data-act="fd-mv-m" data-i="${i}">${T(...n)}</button>`).join('')}</div>
    <label style="margin-top:12px">${T('Quel jour', 'Which day')}</label><div class="chips">${days.map(x => `<button class="chip${fdCp.to === x ? ' on' : ''}" data-act="fd-mv-d" data-d="${x}">${esc(fdLbl(x))}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:10px;align-items:center"><span class="small muted">${T('Autre date', 'Other date')}</span><input type="date" data-fdmvd="1" data-dots="food" value="${fdCp.to}" style="flex:1;margin:0"></div>`;
}
function fdMvGo() {
  const C = fdCp; if (!C || !C.mv) return; if (C.to === C.d && C.m < 0) { toast(T('Choisis un autre repas ou un autre jour', 'Pick another meal or another day')); return; }
  const src = fdDay(C.d), P = fdPlan(C.d), mv = src.filter(e => C.mv.includes(e.id)), pmv = P.filter(e => C.mv.includes(e.id)); fdUndo = {d: C.d, old: src.map(e => ({...e})), pl: fdPlOn() ? P.map(e => ({...e})) : null, t: T('Aliments déplacés', 'Foods moved'), d2: C.to !== C.d ? C.to : null, old2: C.to !== C.d ? fdDay(C.to).map(e => ({...e})) : null, pl2: C.to !== C.d ? fdPlan(C.to).map(e => ({...e})) : null};
  if (C.to === C.d) [...mv, ...pmv].forEach(e => { e.m = C.m; });
  else { const t0 = fdToday(), cp = e => ({...e, m: C.m < 0 ? e.m : C.m}), aPrevoir = [...(fdPlOn() && C.to > t0 ? mv : []), ...(C.to >= t0 ? pmv : [])].map(cp), aNoter = [...(fdPlOn() && C.to > t0 ? [] : mv), ...(C.to >= t0 ? [] : pmv)].map(cp);
    FD().log[C.d] = src.filter(e => !C.mv.includes(e.id)); if (pmv.length) fdPlanSet(C.d, P.filter(e => !C.mv.includes(e.id)));
    if (aPrevoir.length) fdPlanSet(C.to, [...fdPlan(C.to), ...aPrevoir]); if (aNoter.length) { const L = FD().log[C.to] = FD().log[C.to] || []; aNoter.forEach(e => L.push(e)); fdSync(C.to); } }
  fdSync(C.d); fdCp = null; fdSelEnd(); save(); closeAll(); render(); toast(C.to === C.d ? T(`Déplacé vers ${fdMN(C.m).toLowerCase()}`, `Moved to ${fdMN(C.m).toLowerCase()}`) : T(`Déplacé vers ${fdLbl(C.to).toLowerCase()}`, `Moved to ${fdLbl(C.to).toLowerCase()}`));
}
/* ---------- Repas enregistrés (un groupe d'aliments ajouté d'un toucher) ---------- */
const fdMeals = () => { const f = FD(); f.meals = f.meals || []; return f.meals; };
const fdMealKcal = r => Math.round(fdSum(r.it).k);
function fdSaveMeal(src, def) {
  if (!src.length) return; fdCp = {save: src.map(({id, m, ...x}) => x)};
  modal(`${shHead(T('Enregistrer comme repas', 'Save as meal'))}<div class="sbd"><p class="small muted" style="margin:0 0 8px">${T(`${src.length} aliment(s)`, `${src.length} food(s)`)} · ${fdKc(fdSum(src).k)} kcal</p>
    <label>${T('Nom du repas', 'Meal name')}</label><input id="fdmname" maxlength="50" value="${esc(def || '')}" placeholder="${T('ex. Déjeuner protéiné', 'e.g. Protein breakfast')}">
    <p class="small muted">${T('Tu le retrouves en haut de la recherche, dans « Mes repas ».', 'You’ll find it at the top of the search, under “My meals”.')}</p></div>
    <div class="sft"><button class="btn primary block" data-act="fd-meal-save">${T('Enregistrer', 'Save')}</button></div>`, {id: 'fdmsave'});
}
function fdMealSaveOk() {
  const n = (($('#fdmname') || {}).value || '').trim().slice(0, 50); if (!n) { toast(T('Donne un nom au repas', 'Name the meal')); return; }
  const M = fdMeals(); M.unshift({id: 'r' + uid(), n, it: fdCp.save, last: Date.now()}); if (M.length > 100) M.length = 100;
  fdCp = null; fdSelEnd(); save(); closeAll(); render(); toast(T(`Repas enregistré : ${n}`, `Meal saved: ${n}`));
}
let fdMO = null;
function fdMealOpen(id) {
  const r = fdMeals().find(x => x.id === id); if (!r) return; fdMO = {id, m: fdCtx.m, d: fdCtx.d, ...(fdCtx.pl ? {pl: 1} : {})};
  modal(`${shHead(esc(r.n))}<div class="sbd" id="fdmob"></div><div class="sft"><button class="btn primary block" data-act="fd-meal-add">${T('Ajouter ce repas', 'Add this meal')}</button></div>`, {fs: true, id: 'fdmeal'});
  fdMealDraw();
}
function fdMealDraw() {
  const b = $('#fdmob'), r = fdMO && fdMeals().find(x => x.id === fdMO.id); if (!b || !r) return; const s = fdSum(r.it);
  b.innerHTML = `<div class="fjmac"><div><b>${Math.round(s.k)}</b><span>kcal</span></div><div><b>${r1(s.p)}</b><span>${T('Prot. (g)', 'Prot. (g)')}</span></div><div><b>${r1(s.c)}</b><span>${T('Gluc. (g)', 'Carbs (g)')}</span></div><div><b>${r1(s.f)}</b><span>${T('Lip. (g)', 'Fat (g)')}</span></div></div>
    ${r.it.map(e => `<div class="fjrow"><span class="fjn"><b>${esc(e.n)}</b><span class="small muted">${e.b ? esc(e.b) + ' · ' : ''}${fdQty(e)}</span></span><span class="fjk">${Math.round(fdTot(e).k)}<small> kcal</small></span></div>`).join('')}
    <label>${T('Dans quel repas', 'Into which meal')}</label><div class="chips">${FDM().map((n, i) => `<button class="chip${fdMO.m === i ? ' on' : ''}" data-act="fd-meal-m" data-i="${i}">${T(...n)}</button>`).join('')}</div>
    ${fdShBtn('fd-meal-sh', r.id)}<button class="btn block ghost" data-act="fd-meal-del" style="margin-top:12px;color:var(--danger,#e5534b)">${T('Supprimer ce repas enregistré', 'Delete this saved meal')}</button>`;
}
function fdMealAdd() {
  const r = fdMO && fdMeals().find(x => x.id === fdMO.id); if (!r) return; const d = fdMO.d, es = r.it.map(e => ({...e, id: 'f' + uid(), m: fdMO.m}));
  if (fdMO.pl) fdPlanSet(d, [...fdPlan(d), ...es]); else { const L = FD().log[d] = FD().log[d] || []; es.forEach(e => L.push(e)); fdSync(d); } r.last = Date.now(); save(); closeAll(); render();
  toast(fdMO.pl ? T(`Ajouté au plan : ${r.n}`, `Added to the plan: ${r.n}`) : T(`Ajouté : ${r.n}`, `Added: ${r.n}`)); fdMO = null;
}
/* ---------- Ajout rapide (juste des chiffres) ---------- */
function fdQuick() {
  modal(`${shHead(T('Ajout rapide', 'Quick add'))}<div class="sbd"><p class="small muted" style="margin:0 0 8px">${T('Seulement les chiffres, sans chercher d’aliment. Seules les calories sont obligatoires.', 'Just the numbers, without looking up a food. Only calories are required.')}</p>
    <div class="grid2"><div><label>${T('Calories', 'Calories')}</label><input id="fdqk" inputmode="decimal"></div><div><label>${T('Protéines (g)', 'Protein (g)')}</label><input id="fdqp" inputmode="decimal"></div><div><label>${T('Glucides (g)', 'Carbs (g)')}</label><input id="fdqc" inputmode="decimal"></div><div><label>${T('Lipides (g)', 'Fat (g)')}</label><input id="fdqf" inputmode="decimal"></div></div>
    <label>${T('Nom (facultatif)', 'Name (optional)')}</label><input id="fdqn" maxlength="50" placeholder="${T('ex. Pointe de pizza', 'e.g. Slice of pizza')}">
    <label>${T('Repas', 'Meal')}</label><div class="chips" id="fdqm">${FDM().map((n, i) => `<button class="chip${fdCtx.m === i ? ' on' : ''}" data-act="fd-q-m" data-i="${i}">${T(...n)}</button>`).join('')}</div></div>
    <div class="sft"><button class="btn primary block" data-act="fd-q-ok">${T('Ajouter', 'Add')}</button></div>`, {fs: true, id: 'fdquick'});
}
function fdQuickOk() {
  const v = id => { const x = parseFloat((($('#' + id) || {}).value || '').replace(',', '.')); return x >= 0 ? r1(x) : 0; }, k = v('fdqk');
  if (!(k > 0)) { toast(T('Entre les calories', 'Enter the calories')); return; }
  const n = (($('#fdqn') || {}).value || '').trim().slice(0, 50) || T('Ajout rapide', 'Quick add'), d = fdCtx.d || fdToday(), e = {id: 'f' + uid(), m: fdCtx.m, n, ref: 'q', qa: 1, per: {k, p: v('fdqp'), c: v('fdqc'), f: v('fdqf')}, q: 1, ul: T('1 portion', '1 serving'), ug: 100};
  if (fdCtx.pl) fdPlanSet(d, [...fdPlan(d), e]); else { const L = FD().log[d] = FD().log[d] || []; L.push(e); fdSync(d); } save(); closeAll(); render(); toast(fdCtx.pl ? T(`Ajouté au plan : ${fdKc(k)} kcal`, `Added to the plan: ${fdKc(k)} kcal`) : T(`Ajouté : ${fdKc(k)} kcal`, `Added: ${fdKc(k)} kcal`));
}
/* ---------- Menus (journée, repas) ---------- */
const FD_MCOL = {calendar: '#38bdf8', check: '#60a5fa', copy: '#34d399', bookmark: '#f472b6', zap: '#facc15', camera: '#a78bfa', spark: '#a78bfa', bot: '#a78bfa', image: '#38bdf8', gear: '#94a3b8', target: '#f472b6', droplet: '#38bdf8', bell: '#fb923c', share: '#34d399', undo: '#f97316', trash: '#ef4444', move: '#fb923c', book: '#60a5fa', star: '#facc15'};
function fdMenuBtn(act, icn, lab, attrs = '', sub = '') { return `<button class="fjmi${icn === 'trash' ? ' dg' : ''}" data-act="${act}" ${attrs}>${fdTl(icn, FD_MCOL[icn] || '#94a3b8', 18)}<span class="fjn"><b>${lab}</b>${sub ? `<span class="small muted">${sub}</span>` : ''}</span></button>`; }
const fdGrp = (t, L) => { const x = L.filter(Boolean).join(''); return x ? `${t ? `<div class="fjsec">${t}</div>` : ''}<div class="fjml">${x}</div>` : ''; };
function fdDayMenu(d) {
  const L = fdDay(d), y = fdDay(fdShift(d, -1)), a = `data-d="${d}"`;
  modal(`${shHead(esc(fdLbl(d, true)))}<div class="sbd">
    ${fdGrp(T('Ajouter', 'Add'), [
      fdMenuBtn('fd-quick', 'zap', T('Seulement des calories', 'Just calories'), a, T('Sans chercher d’aliment', 'Without searching for a food')),
      d > fdToday() || !fdPlOn() ? '' : fdMenuBtn('fd-add', 'calendar', T('Prévoir un aliment', 'Plan a food'), a + ' data-pl="1"', T('À cocher quand tu l’auras mangé', 'To check off once eaten')),
      d < fdToday() || !fdPlOn() ? '' : fdMenuBtn('coach-q', 'bot', T('Plan de repas avec le coach', 'Meal plan with the coach'), `data-id="${d}" data-k="fdpl"`, T('Il propose, tu confirmes', 'It suggests, you confirm')),
      fdMenuBtn('fd-ai', 'spark', T('Avec le coach', 'With the coach'), a, T('Photo, description ou étiquette', 'Photo, description or label')),
      y.length ? fdMenuBtn('fd-copy', 'copy', T('La journée d’hier', 'All of yesterday'), a + ' data-m="-1"') : '',
      fdMenuBtn('fd-imp', 'image', T('Importer d’une autre appli', 'Import from another app'), a, T('Fichier ou captures d’écran', 'File or screenshots')), fdFiUndoBtn()])}
    ${fdPlan(d).length ? fdGrp(T('Plan de la journée', 'Day plan'), [fdMenuBtn('fd-plall', 'check', T('Tout cocher', 'Check off all'), a + ' data-m="-1"', fdNbPl(fdPlan(d).length)), L.length ? '' : fdMenuBtn('fd-sel-on', 'check', T('Choisir des aliments', 'Select foods'), a, T('Pour les déplacer, copier ou retirer', 'To move, copy or remove them')), fdMenuBtn('fd-plclr', 'trash', T('Retirer le plan', 'Remove the plan'), a + ' data-m="-1"')]) : ''}
    ${L.length ? fdGrp(T('Cette journée', 'This day'), [
      fdMenuBtn('coach-q', 'bot', T('L’avis du coach', 'The coach’s opinion'), a.replace('data-d', 'data-id') + ' data-k="fd"'),
      fdMenuBtn('fd-sel-on', 'check', T('Choisir des aliments', 'Select foods'), a, T('Pour les déplacer, copier ou retirer', 'To move, copy or remove them')),
      fdMenuBtn('fd-cp-day', 'copy', T('Copier vers d’autres jours', 'Copy to other days'), a),
      fdMenuBtn('fd-sv-day', 'bookmark', T('Enregistrer comme repas', 'Save as a meal'), a),
      fdMenuBtn('fd-clr', 'trash', T('Vider la journée', 'Clear the day'), a + ' data-m="-1"')]) : ''}
    ${fdGrp(T('Réglages', 'Settings'), [
      fdMenuBtn('fd-goal', 'target', T('Objectifs de calories et macros', 'Calorie and macro goals')), fdMenuBtn('fd-wset', 'droplet', T('Eau : verre et objectif', 'Water: glass and goal')),
      fdMenuBtn('fd-rem', 'bell', T('Rappels', 'Reminders')), fdMenuBtn('fd-optm', 'gear', T('Choisir ce qui s’affiche', 'Choose what’s shown')), fdMenuBtn('fd-csv', 'share', T('Exporter mon journal (CSV)', 'Export my diary (CSV)'))])}</div>`, {id: 'fddmenu'});
}
function fdMealMenu(d, m) {
  const L = fdDay(d).filter(e => e.m === m), y = fdDay(fdShift(d, -1)).filter(e => e.m === m), mn = fdMN(m).toLowerCase(), a = `data-d="${d}" data-m="${m}"`;
  modal(`${shHead(esc(fdMN(m)))}<div class="sbd">
    ${fdGrp(T('Ajouter', 'Add'), [
      y.length ? fdMenuBtn('fd-copy', 'copy', T('Comme hier', 'Same as yesterday'), a, `${fdNb(y.length, 'aliment', 'food')} · ${fdKc(fdSum(y).k)} kcal`) : '',
      fdMenuBtn('fd-quick', 'zap', T('Seulement des calories', 'Just calories'), a),
      d > fdToday() || !fdPlOn() ? '' : fdMenuBtn('fd-add', 'calendar', T('Prévoir un aliment', 'Plan a food'), a + ' data-pl="1"', T('À cocher quand tu l’auras mangé', 'To check off once eaten')),
      `<label class="fjmi">${fdTl('camera', '#a78bfa', 18)}<span class="fjn"><b>${T('Une photo de mon assiette', 'A photo of my plate')}</b></span><input type="file" accept="image/*" data-fdphoto="1" data-d="${d}" data-m="${m}" hidden></label>`])}
    ${fdPlan(d).some(e => e.m === m) ? fdGrp(T('Prévu', 'Planned'), [fdMenuBtn('fd-plall', 'check', T('Tout cocher', 'Check off all'), a), fdMenuBtn('fd-plclr', 'trash', T('Retirer ce qui est prévu', 'Remove what’s planned'), a)]) : ''}
    ${L.length ? fdGrp(T('Ce repas', 'This meal'), [fdMenuBtn('fd-sv-meal', 'bookmark', T('Enregistrer comme repas', 'Save as meal'), a, T('Pour l’ajouter d’un seul toucher', 'To add it in one tap')), fdMenuBtn('fd-cp-meal', 'copy', T('Copier vers…', 'Copy to…'), a), fdMenuBtn('fd-mv-meal', 'move', T('Déplacer vers un autre repas', 'Move to another meal'), a),
      fdMenuBtn('fd-msh', 'share', T('Envoyer à un ami', 'Send to a friend'), a, T('Il choisit sa portion', 'They choose their own serving')), fdMenuBtn('fd-mrec', 'book', T('En faire une recette', 'Turn into a recipe'), a), fdMenuBtn('fd-mfav', 'star', T('Ajouter aux favoris', 'Add to favorites'), a), fdMenuBtn('fd-clr', 'trash', T('Vider ce repas', 'Clear this meal'), a)]) : ''}</div>`, {id: 'fdmmenu'});
}
async function fdClear(d, m) {
  const L = fdDay(d), keep = L.filter(e => m >= 0 && e.m !== m); if (keep.length === L.length) return;
  if (!(await askConfirm(m < 0 ? T('Retirer tous les aliments de cette journée?', 'Remove all foods from this day?') : T(`Retirer les aliments du ${fdMN(m).toLowerCase()}?`, `Remove the foods from ${fdMN(m).toLowerCase()}?`), T('Retirer', 'Remove')))) return;
  const old = L.slice(); FD().log[d] = keep; fdSync(d); save(); closeAll(); render();
  fdUndo = {d, old}; toast(T('Retiré. Touche « Annuler » pour revenir.', 'Removed. Tap “Undo” to go back.'));
}
let fdUndo = null;
/* 12.151.0 : la barre « Annuler » part seule après 5 s (petite barre qui se vide) ou en la glissant à gauche ou à droite */
const FD_UNDO_MS = 5000;
function fdUndoArm() { const u = fdUndo; if (!u) return 0; if (!u.at) { u.at = Date.now(); u.tm = setTimeout(() => fdUndoOut(u), FD_UNDO_MS); } return Math.max(0, FD_UNDO_MS - (Date.now() - u.at)); }
function fdUndoOut(u, dir) { if (u && fdUndo !== u) return; fdUndo = null; const el = document.querySelector('.fjundo'); if (!el) return; el.style.transition = 'transform .22s ease, opacity .22s ease'; el.style.transform = `translateX(${(dir || 0) * 110}%)`; el.style.opacity = '0'; setTimeout(() => { if (el.isConnected) el.remove(); }, 230); }
(() => { let st = null;
  document.addEventListener('pointerdown', e => { if (typeof cur !== 'function') return; const el = e.target.closest && e.target.closest('.fjundo'); if (!el || e.target.closest('button')) return; st = {el, x: e.clientX, y: e.clientY, dx: 0}; el.style.transition = 'none'; });
  document.addEventListener('pointermove', e => { if (!st) return; st.dx = e.clientX - st.x; if (Math.abs(e.clientY - st.y) > 30 && Math.abs(st.dx) < 20) { st.el.style.transform = ''; st = null; return; } st.el.style.transform = `translateX(${st.dx}px)`; st.el.style.opacity = String(Math.max(.2, 1 - Math.abs(st.dx) / 260)); });
  const up = () => { if (!st) return; const o = st; st = null; if (Math.abs(o.dx) > 70 && o.el.dataset.sh) { if (fdShUndo) clearTimeout(fdShUndo.tm); fdShUndo = null; o.el.style.transition = 'transform .22s ease, opacity .22s ease'; o.el.style.transform = `translateX(${Math.sign(o.dx) * 110}%)`; o.el.style.opacity = '0'; setTimeout(() => o.el.isConnected && o.el.remove(), 230); } else if (Math.abs(o.dx) > 70) { if (fdUndo) clearTimeout(fdUndo.tm); fdUndoOut(fdUndo, Math.sign(o.dx)); } else { o.el.style.transition = 'transform .18s ease, opacity .18s ease'; o.el.style.transform = ''; o.el.style.opacity = ''; } };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
})();
function fdUndoGo() { if (!fdUndo) return; clearTimeout(fdUndo.tm); FD().log[fdUndo.d] = fdUndo.old; if (fdUndo.pl) fdPlanSet(fdUndo.d, fdUndo.pl); /* pl : le prévu d'avant, seulement si le plan de repas est activé (sinon fdPlan est vide et on effacerait un plan gardé de côté) */ fdSync(fdUndo.d); if (fdUndo.d2) { FD().log[fdUndo.d2] = fdUndo.old2; fdSync(fdUndo.d2); if (fdUndo.pl2) fdPlanSet(fdUndo.d2, fdUndo.pl2); } fdUndo = null; save(); render(); toast(T('Remis', 'Restored')); }
/* ---------- Recettes : ingrédients + nombre de portions ; au journal, une recette s'ajoute en portions ---------- */
const fdRecs = () => { const f = FD(); f.rec = f.rec || []; return f.rec; };
/* La recette comme un aliment. Avec un poids cuit (r.w, en g) : pour 100 g, donc en grammes ou en portions (cw = « au poids »). Sans poids, ou si por : en portions seulement.
   L'écran d'une recette, le reste de la batch et « En faire une recette » : src/js/nutrition/recettes.js */
function fdRecFood(r, por) {
  const s = fdSum(r.it), n = Math.max(1, +r.srv || 1), w = !por && +r.w > 0 ? +r.w : 0, k = w ? w / 100 : n, per = {k: r1(s.k / k), p: r1(s.p / k), c: r1(s.c / k), f: r1(s.f / k)};
  ['fi', 'su', 'na'].forEach(x => { if (s[x + 'n']) per[x] = r1(s[x] / k); });
  return {id: 'c:' + r.id, n: r.n, rec: 1, per, ...(r.lq ? {lq: r.lq} : {}), ...(w ? {cw: 1, srv: n > 1 ? [{l: T('1 portion', '1 serving'), g: r1(w / n)}] : []} : {man: 1, srv: [{l: T('1 portion', '1 serving'), g: 100}]})};
}
/* ---------- Mes aliments, repas, recettes et types de repas ---------- */
function vFoodMine() {
  const c = stack[stack.length - 1], t = c.t || 'a', tabs = [['a', T('Aliments', 'Foods')], ['m', T('Repas', 'Meals')], ['c', T('Recettes', 'Recipes')], ['t', T('Types de repas', 'Meal types')]];
  let h = `<div class="chips fjtabs" data-noswipe="1">${tabs.map(([k, l]) => `<button class="chip${t === k ? ' on' : ''}" data-act="fd-mine-t" data-t="${k}">${l}</button>`).join('')}</div>`;
  if (t === 'a') {
    const L = FD().mine.filter(f => !f.gen || f.fav).slice().sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || norm(a.n).localeCompare(norm(b.n)));
    h += `<button class="btn block primary" data-act="fd-make">${ic('plus', 15)} ${T('Créer un aliment', 'Create a food')}</button><button class="btn block" data-act="fd-imp" style="margin-top:8px">${ic('image', 15)} ${T('Importer depuis une autre appli', 'Import from another app')}</button>
      ${L.length ? `<div class="card" style="margin-top:10px">${L.map(f => { const s = f.srv && f.srv[0]; return `<div class="fjrw"><button class="fjchk${f.fav ? ' on' : ''}" data-act="fd-favi" data-id="${esc(f.id)}" aria-label="${T('Favori', 'Favorite')}">${ic('star', 13)}</button><button class="fjrow" data-act="fd-fe" data-id="${esc(f.id)}">${fdIco(f.n, f.per)}<span class="fjn"><b>${esc(f.n)}</b><span class="small muted">${f.b ? esc(f.b) + ' · ' : ''}${f.man ? T('par portion', 'per serving') : '100 g'}${s && !f.man ? ' · ' + esc(s.l) : ''}${f.est ? ' · ' + T('macros estimées', 'estimated macros') : ''}</span></span><span class="fjk">${Math.round(f.per.k)}<small> kcal</small></span></button></div>`; }).join('')}</div>` : `<p class="muted small">${T('Les aliments que tu utilises, crées ou scannes apparaissent ici.', 'Foods you use, create or scan show up here.')}</p>`}`;
  } else if (t === 'm') {
    const L = fdMeals(); h += L.length ? `<div class="card">${L.map(fdMealRow).join('')}</div>` : `<p class="muted small">${T('Enregistre un repas depuis le menu ⋯ d’un repas, ou en sélectionnant des aliments.', 'Save a meal from a meal’s ⋯ menu, or by selecting foods.')}</p>`;
  } else if (t === 'c') {
    const L = fdRecs(); h += `<button class="btn block primary" data-act="fd-rec-new">${ic('plus', 15)} ${T('Nouvelle recette', 'New recipe')}</button><button class="btn block" data-act="fd-ai" data-k="rec">${ic('spark', 15)} ${T('Importer une recette avec le coach', 'Import a recipe with the coach')}</button>${L.length ? `<div class="card" style="margin-top:10px">${L.map(r => `<button class="fjrow" data-act="fd-rec-open" data-id="${r.id}">${fdTl('book', '#a78bfa')}<span class="fjn"><b>${esc(r.n)}</b><span class="small muted">${fdNb(r.it.length, 'ingrédient', 'ingredient')} · ${DN(+r.srv || 1)} ${T(+r.srv >= 2 ? 'portions' : 'portion', (+r.srv || 1) === 1 ? 'serving' : 'servings')}${fdRecRest('c:' + r.id)}</span></span><span class="fjk">${Math.round(fdRecFood(r, 1).per.k)}<small> kcal</small></span></button>`).join('')}</div>` : ''}`;
  } else {
    const M = FDM(); h += `<div class="card">${M.map((x, i) => `<div class="row between" style="padding:8px 0;border-top:${i ? '1px solid var(--line)' : '0'};gap:8px"><b>${esc(T(...x))}</b>${i < 4 ? `<span class="small muted">${T('de base', 'default')}</span>` : `<span class="row" style="gap:6px"><button class="btn sm" data-act="fd-mt-ren" data-i="${i - 4}" aria-label="${T('Renommer', 'Rename')}">${ic('pencil', 14)}</button><button class="btn sm" data-act="fd-mt-del" data-i="${i - 4}" aria-label="${T('Supprimer', 'Delete')}">${ic('trash', 14)}</button></span>`}</div>`).join('')}</div>
      ${M.length < 10 ? `<button class="btn block" data-act="fd-mt-add">${ic('plus', 15)} ${T('Ajouter un type de repas', 'Add a meal type')}</button>` : ''}<p class="small muted">${T('Ex. pré-entraînement, après-entraînement, collation du soir.', 'E.g. pre-workout, post-workout, evening snack.')}</p>`;
  }
  return h;
}
/* Petite fenêtre « nom » réutilisée (type de repas) */
let fdAskCb = null;
function fdAsk(title, val, cb) { fdAskCb = cb; modal(`${shHead(esc(title))}<div class="sbd"><input id="fdaskv" maxlength="30" value="${esc(val || '')}"></div><div class="sft"><button class="btn primary block" data-act="fd-ask-ok">OK</button></div>`, {id: 'fdask'}); }
async function fdMtDel(i) {
  const M = FD().mt || [], n = M[i]; if (n == null) return;
  if (!(await askConfirm(T(`Supprimer « ${n} »? Ses aliments passent dans les collations.`, `Delete “${n}”? Its foods move to snacks.`), T('Supprimer', 'Delete')))) return;
  const idx = 4 + i; Object.values(FD().log).forEach(L => L.forEach(e => { if (e.m === idx) e.m = 3; else if (e.m > idx) e.m--; }));
  const P = FD().ph || {}; Object.values(P).forEach(D => { const nd = {}; Object.keys(D).forEach(k => { const m = +k; const to = m === idx ? 3 : m > idx ? m - 1 : m; nd[to] = [...(nd[to] || []), ...D[k]]; }); Object.keys(D).forEach(k => delete D[k]); Object.assign(D, nd); });
  M.splice(i, 1); save(); render();
}
/* ---------- Rappel pour noter ses repas (service worker sur le web, tâche de fond dans l'appli Android) ---------- */
function fdRemOpen() {
  const r = {on: 0, h: 20, mh: {}, ...(S.settings.fdRem || {})}, sel = (id, v, hs) => `<select id="${id}"><option value="">${T('Aucun', 'None')}</option>${hs.map(h => `<option value="${h}" ${h === +v ? 'selected' : ''}>${h} h</option>`).join('')}</select>`;
  modal(`${shHead(T('Rappels pour noter', 'Logging reminders'))}<div class="sbd"><label>${T('Si rien n’est noté de la journée', 'If nothing is logged for the day')}</label>
    <div class="chips"><button class="chip${r.on ? '' : ' on'}" data-act="fd-rem-on" data-v="0">${T('Non', 'Off')}</button><button class="chip${r.on ? ' on' : ''}" data-act="fd-rem-on" data-v="1">${T('Oui', 'On')}</button></div>
    <label style="margin-top:12px">${T('Heure', 'Time')}</label><select id="fdremh">${[10, 12, 14, 16, 18, 19, 20, 21, 22].map(h => `<option value="${h}" ${h === +r.h ? 'selected' : ''}>${h} h</option>`).join('')}</select>
    <div class="fjsec">${T('Un rappel par repas (si ce repas est encore vide)', 'One reminder per meal (if that meal is still empty)')}</div>
    <label>${T('Déjeuner', 'Breakfast')}</label>${sel('fdrm0', r.mh[0], [6, 7, 8, 9, 10, 11])}<label>${T('Dîner', 'Lunch')}</label>${sel('fdrm1', r.mh[1], [11, 12, 13, 14, 15])}<label>${T('Souper', 'Dinner')}</label>${sel('fdrm2', r.mh[2], [17, 18, 19, 20, 21, 22])}
    <p class="small muted">${T('Les rappels arrivent dans les 2 heures après l’heure choisie (dans l’appli Android). Dans un navigateur, ils sont moins fiables, et Safari sur iPhone ne les offre pas.', 'Reminders arrive within 2 hours after the chosen time (in the Android app). In a browser they are less reliable, and Safari on iPhone doesn’t offer them.')}</p></div>
    <div class="sft"><button class="btn primary block" data-act="fd-rem-ok">${T('Enregistrer', 'Save')}</button></div>`, {fs: true, id: 'fdrem'});
  fdRemOn = r.on ? 1 : 0;
}
let fdRemOn = 0;
async function fdRemOk() {
  const h = +(($('#fdremh') || {}).value || 20), mh = {}; [0, 1, 2].forEach(i => { const v = (($('#fdrm' + i) || {}).value || ''); if (v) mh[i] = +v; });
  const any = fdRemOn || Object.keys(mh).length;
  if (any && !(typeof isNative === 'function' && isNative())) { const ok = await askNotif(); if (!ok) return; S.settings.notif = true; }
  S.settings.fdRem = {on: fdRemOn, h, mh}; save(); closeAll(); try { remindSync(); } catch (e) {} toast(any ? T('Rappels enregistrés', 'Reminders saved') : T('Rappels désactivés', 'Reminders off'));
}
/* Ce que le service worker et l'appli Android reçoivent pour les rappels du journal */
function fdRemPlan(can) {
  const r = S.settings.fdRem || {}, mh = r.mh || {}, d = fdToday(), L = S.food ? fdDay(d) : [], b = T('Tu n’as encore rien noté aujourd’hui dans ton journal alimentaire.', 'You haven’t logged anything in your food diary today.');
  const ms = Object.keys(mh).map(k => ({m: +k, h: +mh[k], done: L.some(e => e.m === +k), t: T(`Note ton ${T(...FD_MEALS[+k]).toLowerCase()}`, `Log your ${T(...FD_MEALS[+k]).toLowerCase()}`)}));
  return {on: (!!r.on || ms.length > 0) && can, h: r.on ? +r.h || 20 : 99, last: S.food ? fdLastDay() : '', day: d, ms, t: T('Note tes repas de la journée', 'Log your meals for today'), b, mb: T('Ce repas est encore vide dans ton journal alimentaire.', 'This meal is still empty in your food diary.')};
}
/* Dernier jour noté (pour le rappel) */
const fdLastDay = () => { const t = fdToday(); return Object.keys(FD().log).filter(d => d <= t && fdDay(d).length).sort().pop() || ''; };
/* ---------- Export CSV (toutes les journées) ---------- */
async function fdCsv() {
  const sep = ';', q = v => { const s = v == null ? '' : String(v); return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }, num = x => x == null ? '' : isEN() ? String(r1(x)) : String(r1(x)).replace('.', ',');
  const rows = [[T('Date', 'Date'), T('Repas', 'Meal'), T('Aliment', 'Food'), T('Marque', 'Brand'), T('Quantité', 'Amount'), T('Unité', 'Unit'), 'kcal', T('Protéines (g)', 'Protein (g)'), T('Glucides (g)', 'Carbs (g)'), T('Lipides (g)', 'Fat (g)'), T('Fibres (g)', 'Fiber (g)'), T('Sucres (g)', 'Sugars (g)'), 'Sodium (mg)', T('Eau (ml)', 'Water (ml)'), T('Note', 'Note')].map(q).join(sep)];
  const days = [...new Set([...Object.keys(FD().log), ...Object.keys(FD().note || {}), ...Object.keys(FD().wm || {})])].sort();
  days.forEach(d => { const L = fdDay(d), w = fdWml(d) || '', nt = (FD().note || {})[d] || '';
    if (!L.length) { rows.push([d, '', '', '', '', '', '', '', '', '', '', '', '', w, nt].map(q).join(sep)); return; }
    L.forEach((e, i) => { const t = fdTot(e); rows.push([d, fdMN(e.m), e.n, e.b || '', num(e.q), e.ul, Math.round(t.k), num(t.p), num(t.c), num(t.f), num(t.fi), num(t.su), t.na == null ? '' : Math.round(t.na), i ? '' : w, i ? '' : nt].map(q).join(sep)); }); });
  if (rows.length < 2) { toast(T('Rien à exporter pour l’instant', 'Nothing to export yet')); return; }
  const name = `runelift-journal-${fdToday()}.csv`, file = new File(['﻿' + rows.join('\r\n')], name, {type: 'text/csv'});
  const r = await shareOut(file, name); if (r === 'dl') toast(T(`${rows.length - 1} ligne(s) exportée(s)`, `${rows.length - 1} row(s) exported`));
}
/* ---------- 12.148.0 : importer le journal d'une autre appli à partir de son fichier (lecture : food-import.js) ---------- */
let fdFi = null, fdFiU = null;
/* Annulation gardée 7 jours sur l'appareil : le détail dans IndexedDB (clé « fdimp »), un repère {t, nd} dans localStorage « rl-fdimp ». Seulement le dernier import. */
const fdFiMark = () => { try { const o = JSON.parse(localStorage.getItem('rl-fdimp') || 'null'); if (o && Date.now() - o.t < 7 * 864e5) return o; if (o) { localStorage.removeItem('rl-fdimp'); phDel('fdimp').catch(() => {}); } } catch (e) {} return null; };
const fdFiUndoBtn = () => { const o = fdFiMark(); if (!o) return ''; const n = Math.max(1, Math.ceil(7 - (Date.now() - o.t) / 864e5)); return fdMenuBtn('fd-fi-undo', 'undo', T('Annuler le dernier import', 'Undo the last import'), '', `${o.nd ? fdNb(o.nd, 'journée', 'day') + ' · ' : ''}${T(`possible encore ${n} jour${n > 1 ? 's' : ''}`, `${n} day${n > 1 ? 's' : ''} left`)}`); };
const FD_FI_MAX = 4.6e6; /* caractères : la mémoire du navigateur en accepte environ 5 millions */
const FD_FI_APPS = () => [
  ['MyFitnessPal', 'ZIP / CSV', T('Progrès ou Nutrition → Exporter (compte Premium ou essai). Le fichier arrive par courriel. Il donne un total par repas, pas chaque aliment.', 'Progress or Nutrition → Export (Premium or trial). The file comes by email. It gives one total per meal, not each food.')],
  ['Cronometer', 'CSV', T('Sur cronometer.com → Compte → Exporter les données → « Servings ». Prends aussi « Biometrics » pour ton poids.', 'On cronometer.com → Account → Export Data → “Servings”. Also take “Biometrics” for your weight.')],
  ['Lose It!', 'CSV', T('Sur loseit.com → Insights → Weekly Summary → Export to spreadsheet. Un fichier par semaine : choisis-les tous d’un coup.', 'On loseit.com → Insights → Weekly Summary → Export to spreadsheet. One file per week: pick them all at once.')],
  ['MacroFactor', 'XLSX', T('Plus → Data Management → export qui contient le journal des aliments (Food Log).', 'More → Data Management → the export that includes the Food Log.')],
  ['FatSecret', 'CSV', T('Journal → tout en bas → icône d’export → rapport détaillé en CSV.', 'Food Diary → all the way down → export icon → detailed CSV report.')],
  ['KiloTrack', '.ktp', T('Réglages → Sauvegarde. Le format de ce fichier n’est pas public. Essaie-le : Runelift t’indiquera s’il peut le lire.', 'Settings → Backup. This file’s format isn’t public. Try it, and Runelift will tell you if it can read it.')],
  [T('Autre appli', 'Other app'), 'CSV, XLSX, JSON, ZIP', T('Cherche « Exporter mes données ». Il faut au moins la date, l’aliment et les calories.', 'Look for “Export my data”. It needs at least the date, the food and the calories.')]];
function fdFiOpen(d) { fdFi = {d: d || fdToday(), files: null, busy: false, err: '', R: null, dup: 'keep', per: '', ord: 'dmy', w: true, wa: true, fo: true}; modal(`${shHead(T('Importer d’une autre appli', 'Import from another app'))}<div class="sbd" id="fdfib"></div><div class="sft" id="fdfif"></div>`, {fs: true, id: 'fdfi'}); fdFiDraw(); }
const fdFiErr = (R, e) => { const c = e && e.code, b = R && R.bad || [];
  if (c === 'enc' ) return T('Ce ZIP est protégé par un mot de passe. Ouvre-le d’abord, puis choisis les fichiers qu’il contient.', 'This ZIP is password protected. Open it first, then pick the files inside.');
  if (c === 'big') return T('Ce fichier est trop volumineux. Exporte une période plus courte.', 'This file is too big. Export a shorter period.');
  if (b.includes('sqlite') || b.includes('bin')) return T('Ce fichier est une sauvegarde réservée à son appli : Runelift ne peut pas la lire. Cherche plutôt « Exporter » en CSV, Excel ou JSON, ou utilise des captures d’écran.', 'This file is a backup that only its own app can open: Runelift can’t read it. Look for an “Export” to CSV, Excel or JSON instead, or use screenshots.');
  if (b.includes('xls')) return T('C’est un ancien fichier Excel (.xls). Enregistre-le en .xlsx ou en CSV, puis réessaie.', 'This is an old Excel file (.xls). Save it as .xlsx or CSV, then try again.');
  return T('Aucun repas trouvé dans ce fichier. Il faut un export du journal alimentaire, avec la date, l’aliment et les calories.', 'No meals found in this file. It needs to be a food diary export, with the date, the food and the calories.'); };
async function fdFiAdd(files) {
  const I = fdFi; if (!I || I.busy || !files.length) return; I.busy = true; I.err = ''; fdFiDraw();
  try { I.files = []; for (const x of files.slice(0, 120)) { if (x.size > 60e6) throw new FoodImport.ImpErr('big'); I.files.push({name: x.name, buf: await x.arrayBuffer()}); } await fdFiRead(I); }
  catch (e) { I.err = fdFiErr(null, e); I.R = null; }
  if (fdFi !== I) return; I.busy = false; fdFiDraw();
}
async function fdFiRead(I) {
  const R = await FoodImport.read(I.files, {order: I.ord}), t = fdToday(); ['foods', 'weights', 'water'].forEach(k => { R[k] = R[k].filter(x => x.d <= t); });
  if (!R.foods.length && !R.weights.length && !R.water.length) { I.R = null; I.err = fdFiErr(R); return; }
  I.R = R; const lab = {portion: T('1 portion', '1 serving'), meal: T('Repas', 'Meal'), day: T('Journée complète', 'Whole day')};
  I.E = R.foods.map(x => ({d: x.d, e: FoodImport.entry(x, lab)}));
  /* place disponible : périodes trop grosses refusées d'avance */
  const free = FD_FI_MAX - JSON.stringify(S).length, sz = from => I.E.reduce((a, x) => a + (x.d >= from ? 150 + x.e.n.length + x.e.b.length : 0), 0);
  I.pers = [['3', T('3 derniers mois', 'Last 3 months'), fdShift(t, -92)], ['12', T('12 derniers mois', 'Last 12 months'), fdShift(t, -366)], ['all', T('Tout', 'Everything'), '0000']].map(([k, l, from]) => ({k, l, from, n: new Set(I.E.filter(x => x.d >= from).map(x => x.d)).size, ok: sz(from) < free, sz: sz(from)}));
  const good = I.pers.filter(p => p.ok); I.per = (good.filter(p => p.sz < 9e5).pop() || good[0] || {k: ''}).k;
}
const fdFiFrom = I => (I.pers.find(p => p.k === I.per) || {from: '9999'}).from;
function fdFiDraw() {
  const b = $('#fdfib'), ft = $('#fdfif'), I = fdFi; if (!b || !ft || !I) return;
  if (!I.R) {
    b.innerHTML = `<p style="margin:0 0 14px;line-height:1.45">${T('Importe tes repas, ton poids et ton eau depuis une autre appli. Tu vérifies tout avant de confirmer, et rien n’est remplacé sans ton accord.', 'Import your meals, weight and water from another app. You review everything first, and nothing is overwritten without your approval.')}</p>
      <label class="btn primary block" style="margin:0;justify-content:center">${ic('down', 18)} ${I.busy ? T('Lecture du fichier…', 'Reading the file…') : T('Choisir le fichier', 'Choose the file')}<input type="file" multiple data-fdfile="1" hidden ${I.busy ? 'disabled' : ''}></label>
      ${I.err ? `<p class="small" role="alert" style="color:#f97316;margin:10px 0 0;line-height:1.45">${esc(I.err)}</p>` : ''}
      <div class="fjsec" style="margin-top:20px">${T('Pas de fichier?', 'No file?')}</div><div class="fjml">${fdMenuBtn('fd-imp-cap', 'image', T('Avec des captures d’écran', 'With screenshots'), '', T('Une journée à la fois, lue par le coach', 'One day at a time, read by the coach'))}${fdFiUndoBtn()}</div>
      <div class="fjsec" style="margin-top:20px">${T('Où trouver le fichier', 'Where to find the file')}</div><div class="fjml">${FD_FI_APPS().map(([n, f, t]) => `<details class="fjapp"><summary><b>${esc(n)}</b><span>${esc(f)}</span></summary><p>${esc(t)}</p></details>`).join('')}</div>`;
    ft.innerHTML = ''; ft.hidden = true; try { iconize(b); } catch (e) {} return;
  }
  const R = I.R, from = fdFiFrom(I), E = I.E.filter(x => x.d >= from), days = [...new Set(E.map(x => x.d))].sort(), dup = days.filter(d => fdDay(d).length), W = R.weights.filter(x => x.d >= from), A = R.water.filter(x => x.d >= from), lv = Math.min(...E.map(x => x.e.lvl), 9);
  const nk = days.length ? Math.round(E.reduce((a, x) => a + fdTot(x.e).k, 0) / days.length) : 0, vd = days.includes(I.vd) ? I.vd : days[days.length - 1], vi = days.indexOf(vd), last = days[days.length - 1], L = E.filter(x => x.d === vd), ft1 = d => new Date(d + 'T12:00:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: 'numeric'}), chip = (k, v, l, on, off) => `<button class="chip${on ? ' on' : ''}" data-act="fd-fi-set" data-k="${k}" data-v="${v}" ${off ? 'disabled style="opacity:.4"' : ''}>${l}</button>`, sw = (k, i, c, t, s, n) => n ? `<label class="fjmi">${fdTl(i, c, 18)}<span class="fjn"><b>${t}</b><span class="small muted">${s}</span></span><input type="checkbox" class="tgl" data-fdfi="${k}" ${I[k] ? 'checked' : ''}></label>` : '';
  const kOf = {}; E.forEach(x => { kOf[x.d] = (kOf[x.d] || 0) + fdTot(x.e).k; }); const odd = days.filter(x => kOf[x] < 500 || kOf[x] > 6000);
  const foods = new Set(E.filter(x => !x.e.lvl).map(x => norm(x.e.n + '|' + x.e.b))).size, un = W.some(x => !x.u);
  b.innerHTML = `<div class="card fjfis"><b>${R.src ? T(`Fichier ${esc(R.src)} lu`, `${esc(R.src)} file read`) : T('Fichier lu', 'File read')}</b><div class="fjst" style="margin-top:12px"><div><b>${days.length}</b><span>${T(days.length > 1 ? 'journées' : 'journée', days.length === 1 ? 'day' : 'days')}</span></div><div><b>${E.length.toLocaleString(LOC())}</b><span>${lv ? T('repas', 'meals') : T('aliments', 'foods')}</span></div><div><b>${nk.toLocaleString(LOC())}</b><span>${T('kcal par jour', 'kcal per day')}</span></div></div>${days.length ? `<p class="small muted" style="margin:10px 0 0;text-align:center">${T(`Du ${ft1(days[0])} au ${ft1(last)}`, `${ft1(days[0])} to ${ft1(last)}`)}</p>` : ''}</div>
    ${lv === 1 ? `<p class="small muted">${T('Ce fichier donne seulement le total de chaque repas, pas le détail des aliments.', 'This file only gives the total of each meal, not the individual foods.')}</p>` : lv === 2 ? `<p class="small muted">${T('Ce fichier donne seulement le total de chaque journée.', 'This file only gives the total of each day.')}</p>` : ''}
    ${R.amb ? `<label>${T('Dans ce fichier, 05/06 veut dire', 'In this file, 05/06 means')}</label><div class="chips">${chip('ord', 'dmy', T('5 juin', 'June 5'), I.ord === 'dmy')}${chip('ord', 'mdy', T('6 mai', 'May 6'), I.ord === 'mdy')}</div>` : ''}
    ${I.E.length && I.pers[0].n !== I.pers[2].n ? `<label>${T('Période à importer', 'Period to import')}</label><div class="chips">${I.pers.map(p => chip('per', p.k, `${p.l} (${p.n})`, I.per === p.k, !p.ok)).join('')}</div>${I.pers.some(p => !p.ok) ? `<p class="small muted" style="margin:6px 0 0">${T('« Tout » prendrait trop de place sur ce téléphone.', '“Everything” would take too much space on this phone.')}</p>` : ''}` : ''}
    ${dup.length ? `<label>${T(`${dup.length} journée${dup.length > 1 ? 's ont' : ' a'} déjà des aliments dans Runelift`, `${dup.length} day${dup.length > 1 ? 's' : ''} already ${dup.length > 1 ? 'have' : 'has'} foods in Runelift`)}</label><div class="chips">${chip('dup', 'keep', T('Garder les miens', 'Keep mine'), I.dup === 'keep')}${chip('dup', 'rep', T('Remplacer', 'Replace'), I.dup === 'rep')}${chip('dup', 'add', T('Ajouter aux miens', 'Add to mine'), I.dup === 'add')}</div>` : ''}
    <div class="fjml" style="margin-top:14px">${sw('w', 'target', '#f472b6', T('Mon poids', 'My weight'), `${fdNb(W.length, 'pesée', 'weigh-in')}${un ? ' · ' + T(`lues en ${U()}`, `read as ${U()}`) : ''}`, W.length)}${sw('wa', 'droplet', '#38bdf8', T('Mon eau', 'My water'), fdNb(A.length, 'journée', 'day'), A.length)}${sw('fo', 'book', '#60a5fa', T('Mes aliments', 'My foods'), T(`Garder les plus utilisés (${foods} différents)`, `Keep the most used (${foods} different)`), foods)}</div>
    ${L.length ? `<div class="fjsec" style="margin-top:18px">${T('Vérifie avec ton autre appli', 'Check against your other app')}</div>
      ${odd.length ? `<button class="fjset fjodd" data-act="fd-fi-set" data-k="vd" data-v="${odd.find(x => x > vd) || odd[0]}">${fdTl('alert', '#f97316')}<span class="fjn"><b>${T(`${odd.length} journée${odd.length > 1 ? 's' : ''} à vérifier`, `${odd.length} day${odd.length > 1 ? 's' : ''} to check`)}</b><span class="small muted">${T('Moins de 500 ou plus de 6 000 kcal. Touche pour les voir une par une.', 'Under 500 or over 6,000 kcal. Tap to see them one by one.')}</span></span>${ic('chevr', 18)}</button>` : ''}
      <div class="card fjfiv"><div class="fjnav"><button class="btn sm" data-act="fd-fi-set" data-k="vd" data-v="${days[vi - 1] || ''}" ${vi > 0 ? '' : 'disabled'} aria-label="${T('Journée d’avant', 'Previous day')}">${ic('chevl', 18)}</button><label class="fjdl">${ic('calendar', 16)}<span>${ft1(vd)}</span><input type="date" data-fdfid="1" value="${vd}" min="${days[0]}" max="${last}" aria-label="${T('Choisir la journée', 'Pick the day')}"></label><button class="btn sm" data-act="fd-fi-set" data-k="vd" data-v="${days[vi + 1] || ''}" ${vi < days.length - 1 ? '' : 'disabled'} aria-label="${T('Journée d’après', 'Next day')}">${ic('chevr', 18)}</button></div>
      <p class="fjfik"><b>${fdKc(kOf[vd]).toLocaleString(LOC())} kcal</b><span class="small muted">${T('Journée', 'Day')} ${vi + 1} / ${days.length}</span></p>
      ${dup.includes(vd) ? `<p class="small" style="margin:0 0 8px;color:#f97316;text-align:center">${I.dup === 'keep' ? T('Déjà notée dans Runelift : la tienne est gardée, celle-ci n’est pas importée.', 'Already logged in Runelift: yours is kept, this one isn’t imported.') : I.dup === 'rep' ? T('Déjà notée dans Runelift : la tienne sera remplacée par celle-ci.', 'Already logged in Runelift: yours will be replaced by this one.') : T('Déjà notée dans Runelift : ces aliments s’ajoutent aux tiens.', 'Already logged in Runelift: these foods are added to yours.')}</p>` : ''}
      <div class="fjls" style="margin-top:0">${L.slice().sort((a, b) => a.e.m - b.e.m).map(({e}) => `<div class="fjrow">${fdIco(e.n, e.per)}<span class="fjn"><b>${esc(e.n)}</b><span class="small muted">${esc(fdMN(e.m))} · ${fdQty(e)}</span></span><span class="fjk">${Math.round(fdTot(e).k)}<small> kcal</small></span></div>`).join('')}</div></div>` : ''}`;
  const nd = I.dup === 'keep' ? days.length - dup.length : days.length, any = nd || I.w && W.length || I.wa && A.length;
  ft.hidden = false; ft.innerHTML = `<button class="btn primary block" data-act="fd-fi-ok" ${any && !I.busy ? '' : 'disabled'}>${nd ? T(`Importer ${nd} journée${nd > 1 ? 's' : ''}`, `Import ${nd} day${nd > 1 ? 's' : ''}`) : any ? T('Importer', 'Import') : T('Rien de nouveau à importer', 'Nothing new to import')}</button>`;
  try { iconize(b); } catch (e) {}
}
async function fdFiSet(k, v) { const I = fdFi; if (!I || I.busy) return; if (k === 'vd' && !v) return; I[k] = v; if (k === 'ord') { const p = I.per; I.busy = true; try { await fdFiRead(I); if (I.pers && I.pers.some(x => x.k === p && x.ok)) I.per = p; } catch (e) { I.err = fdFiErr(null, e); I.R = null; } I.busy = false; if (fdFi !== I) return; } const sb = $('#fdfib'), y = sb ? sb.scrollTop : 0; fdFiDraw(); if (sb && k !== 'ord') sb.scrollTop = y; }
function fdFiOk() {
  const I = fdFi; if (!I || !I.R || I.busy) return; const from = fdFiFrom(I), F = FD(), by = {}; I.E.forEach(x => { if (x.d >= from) (by[x.d] = by[x.d] || []).push(x.e); });
  const undo = {t: Date.now(), days: {}, old: {}, n: {}, wm: {}, w: {}, mine: []}, key = e => norm(e.n + '|' + e.b) + '|' + e.ul, known = new Map(F.mine.map(f => [norm(f.n + '|' + (f.b || '')), f.id])), M = new Map(); let nd = 0, nf = 0, nw = 0, na = 0, nm = 0;
  const idOf = e => known.get(norm(e.n + '|' + e.b)) || 'i:' + [...key(e)].reduce((a, c) => (a * 33 ^ c.charCodeAt(0)) >>> 0, 5381).toString(36) + key(e).length;
  Object.keys(by).sort().forEach(d => { const old = fdDay(d); if (old.length && I.dup === 'keep') return; const ids = undo.days[d] = []; if (old.length && I.dup === 'rep') undo.old[d] = old.slice(); const L = old.length && I.dup === 'add' ? old.slice() : [];
    by[d].forEach(e => { const id = idOf(e), {man, lvl, b, ...r} = e; const nid = 'f' + uid(); ids.push(nid); L.push({id: nid, ...r, ...(b ? {b} : {}), ref: lvl ? 'q' : id, ...(lvl ? {qa: 1} : {})}); nf++; if (!lvl) { const x = M.get(id) || {e, n: 0, mc: {}, d}; x.e = e; x.d = d; x.n++; x.mc[e.m] = (x.mc[e.m] || 0) + 1; M.set(id, x); } });
    F.log[d] = L; nd++; });
  if (I.fo) { const room = 300 - F.mine.length; [...M].filter(([id]) => !fdMine(id)).sort((a, b) => b[1].n - a[1].n).slice(0, Math.min(200, Math.max(0, room))).forEach(([id, {e, mc, d}]) => { const g = e.ug === 1; F.mine.push({id, n: e.n, b: e.b, code: '', ...(e.man ? {man: 1} : {}), ...(e.ul === 'ml' ? {u: 'ml'} : {}), per: e.per, srv: g ? [] : [{l: e.ul, g: e.ug}], last: Date.parse(d + 'T12:00:00'), mc, lq: {q: e.q, ul: e.ul, ug: e.ug}}); undo.mine.push([id, Date.parse(d + 'T12:00:00')]); nm++; }); }
  if (I.wa) { F.wm = F.wm || {}; I.R.water.forEach(x => { if (x.d >= from && !fdWml(x.d)) { F.wm[x.d] = undo.wm[x.d] = x.ml; na++; } }); }
  if (I.w) { const B = new Map(S.body.map(x => [x.d, x])); I.R.weights.forEach(x => { if (x.d < from) return; let e = B.get(x.d); if (e && e.w != null) return; if (!e) { e = {id: uid(), d: x.d, w: null, m: {}}; S.body.push(e); B.set(x.d, e); } e.w = r1(!x.u || x.u === U() ? x.v : x.u === 'kg' ? x.v * 2.20462 : x.v / 2.20462); undo.w[x.d] = e.w; undo.wu = U(); nw++; }); S.body.sort((a, b) => a.d.localeCompare(b.d)); }
  { const B = new Map(S.body.map(x => [x.d, x])); Object.keys(undo.days).forEach(d => { const b = B.get(d); if (b && b.n && !b.n.j) undo.n[d] = {...b.n}; }); }
  Object.keys(undo.days).forEach(d => fdSync(d, true)); try { bwMemo.clear(); } catch (e) {}
  fdFiU = undo; fdFi = null; try { localStorage.removeItem('rl-fdimp'); } catch (e) {}
  phPut('fdimp', undo).then(() => localStorage.setItem('rl-fdimp', JSON.stringify({t: undo.t, nd}))).catch(() => {});
  save(); closeAll(); render();
  const li = [nd ? fdNb(nd, 'journée', 'day') + ' · ' + fdNb(nf, 'aliment', 'food') : '', nm ? T(`${nm} aliment${nm > 1 ? 's' : ''} dans Mes aliments`, `${nm} food${nm > 1 ? 's' : ''} in My foods`) : '', nw ? fdNb(nw, 'pesée', 'weigh-in') : '', na ? T(`${na} journée${na > 1 ? 's' : ''} d’eau`, `${na} day${na > 1 ? 's' : ''} of water`) : ''].filter(Boolean);
  modal(`<div style="text-align:center;padding:6px 0"><span class="fjti" style="--c:#22c55e;width:60px;height:60px;border-radius:20px;margin:0 auto 12px">${ic('check', 30)}</span><h2 style="margin:0 0 8px">${T('C’est importé', 'All imported')}</h2>${li.map(x => `<p style="margin:3px 0">${x}</p>`).join('')}</div>
    <button class="btn primary block" data-act="fd-fi-see" style="margin-top:14px">${T('Voir mes journées', 'See my days')}</button><button class="btn block ghost" data-act="fd-fi-undo">${T('Annuler cet import', 'Undo this import')}</button><p class="small muted" style="text-align:center;margin:6px 0 0">${T('Tu peux aussi l’annuler pendant 7 jours : menu ⋯ du journal.', 'You can also undo it for 7 days: diary ⋯ menu.')}</p>`, {id: 'fdfir'});
}
/* Retire seulement ce que l'import a ajouté : ce qui a été noté ou changé depuis reste */
async function fdFiUndo(ask) {
  let u = fdFiU; if (!u) { if (!fdFiMark()) return; try { u = await phGet('fdimp'); } catch (e) {} } if (!u || !u.days) { toast(T('Cet import ne peut plus être annulé', 'This import can no longer be undone')); return; }
  if (ask && !(await askConfirm(T('Retirer tout ce que cet import a ajouté? Ce que tu as noté toi-même depuis reste.', 'Remove everything this import added? What you logged yourself since then stays.'), T('Annuler l’import', 'Undo import')))) return;
  const F = FD(), B = new Map(S.body.map(x => [x.d, x]));
  Object.keys(u.days).forEach(d => { const ids = new Set(u.days[d]), L = fdDay(d), keep = L.filter(e => !ids.has(e.id)); if (keep.length === L.length) return;
    (u.old[d] || []).forEach(e => { if (!keep.some(x => x.id === e.id)) keep.push(e); }); F.log[d] = keep; fdSync(d, true); const b = B.get(d) || S.body.find(x => x.d === d); if (!keep.length && u.n[d] && b) b.n = u.n[d]; });
  Object.keys(u.wm).forEach(d => { if (F.wm && F.wm[d] === u.wm[d]) delete F.wm[d]; });
  Object.keys(u.w).forEach(d => { const b = B.get(d); if (b && b.w != null && Math.abs(b.w - (u.wu === U() ? u.w[d] : u.w[d] * (U() === 'kg' ? 1 / 2.20462 : 2.20462))) < .11) b.w = null; });
  const M = new Map(u.mine); F.mine = F.mine.filter(f => !M.has(f.id) || f.fav || f.last !== M.get(f.id));
  const T0 = new Set([...Object.keys(u.days), ...Object.keys(u.w)]); S.body = S.body.filter(b => !T0.has(b.d) || b.w != null || b.n || Object.keys(b).some(k => !['id', 'd', 'w', 'm', 'n'].includes(k)) || b.m && Object.keys(b.m).length);
  fdFiU = null; try { localStorage.removeItem('rl-fdimp'); bwMemo.clear(); } catch (e) {} phDel('fdimp').catch(() => {}); save(); closeAll(); render(); toast(T('Import annulé', 'Import undone'));
}
document.addEventListener('change', e => { if (typeof cur !== 'function') return; const t = e.target; if (!t || !t.dataset) return; if (t.dataset.fdfile && t.files && t.files.length) { const L = [...t.files]; t.value = ''; fdFiAdd(L); } else if (t.dataset.fdfid && fdFi && fdFi.E) { const from = fdFiFrom(fdFi), D = [...new Set(fdFi.E.filter(x => x.d >= from).map(x => x.d))].sort(); fdFiSet('vd', D.includes(t.value) ? t.value : D.find(x => x >= t.value) || D[D.length - 1]); } else if (t.dataset.fdfi && fdFi) { fdFi[t.dataset.fdfi] = t.checked; fdFiDraw(); } });
/* ---------- 12.130.0 : appui long sur un aliment (journal et écran d'un repas) : la sélection s'ouvre avec lui déjà coché ;
   en gardant le doigt, on le glisse (avec les autres choisis) sur un autre repas pour l'y déplacer ---------- */
let fdLpT = 0, fdLp = null, fdLpSk = false;
function fdLpFire() {
  const L = fdLp; if (!L) return; L.on = true; L.tm = 0; const c = cur(); if (!c || (c.v !== 'food' && c.v !== 'foodm')) { fdLp = null; return; }
  if (!c.sel) c.sel = []; if (!c.sel.includes(L.id)) c.sel.push(L.id); try { haptic(25); } catch (e) {} render();
}
function fdDragMove(t) {
  const L = fdLp; if (!L || !L.on) return; const c = cur(); if (!c || c.v !== 'food') return;
  if (!L.g) { const n = (c.sel || []).length || 1, e = fdSelAll(c.d || fdToday()).find(x => x.id === L.id); L.g = document.createElement('div'); L.g.className = 'fjghost';
    L.g.innerHTML = `<b>${esc(e ? e.n : '')}</b>${n > 1 ? `<span>+${n - 1}</span>` : ''}`; document.body.appendChild(L.g); document.body.classList.add('fjdragging'); }
  L.g.style.transform = `translate(${t.clientX - 40}px, ${t.clientY - 30}px)`;
  const over = document.elementFromPoint(t.clientX, t.clientY), card = over && over.closest && over.closest('.fjmeal[data-m]');
  document.querySelectorAll('.fjmeal.fjdrop').forEach(x => { if (x !== card) x.classList.remove('fjdrop'); }); if (card) card.classList.add('fjdrop'); L.to = card ? +card.dataset.m : null;
  const y = t.clientY, h = window.innerHeight; if (y < 90) window.scrollBy(0, -12); else if (y > h - 110) window.scrollBy(0, 12);
}
function fdDragEnd() {
  const L = fdLp; if (!L) return; if (L.g) L.g.remove(); document.body.classList.remove('fjdragging'); document.querySelectorAll('.fjmeal.fjdrop').forEach(x => x.classList.remove('fjdrop'));
  const c = cur(); if (!L.g || L.to == null || !c || c.v !== 'food') return; const d = c.d || fdToday(), ids = (c.sel || []).slice(), all = fdDay(d), P = fdPlan(d), mv = [...all, ...P].filter(e => ids.includes(e.id) && e.m !== L.to); if (!mv.length) return;
  fdUndo = {d, old: all.map(e => ({...e})), pl: fdPlOn() ? P.map(e => ({...e})) : null, t: T('Aliments déplacés', 'Foods moved')}; mv.forEach(e => { e.m = L.to; }); delete c.sel; fdSync(d); save(); render();
  toast(T(`Déplacé vers ${fdMN(L.to).toLowerCase()}`, `Moved to ${fdMN(L.to).toLowerCase()}`));
}
(function () {
  const rowOf = e => { if (typeof cur !== 'function') return null; /* chargé avant index.html */ const c = cur(); if (!c || (c.v !== 'food' && c.v !== 'foodm') || modals.length) return null; const r = e.target.closest && e.target.closest('.fjrow[data-id]'); return r && (r.dataset.act === 'fd-ed' || r.dataset.act === 'fd-sel' || r.dataset.act === 'fd-pled') ? r : null; };
  document.addEventListener('touchstart', e => { const r = rowOf(e); if (!r || e.touches.length !== 1) { fdLp = null; return; } const t = e.touches[0]; fdLp = {id: r.dataset.id, x: t.clientX, y: t.clientY, on: false, tm: setTimeout(fdLpFire, 450)}; }, {passive: true});
  document.addEventListener('touchmove', e => { const L = fdLp; if (!L) return; const t = e.touches[0]; if (!L.on) { if (Math.abs(t.clientX - L.x) > 10 || Math.abs(t.clientY - L.y) > 10) { clearTimeout(L.tm); fdLp = null; } return; } if (e.cancelable) e.preventDefault(); fdDragMove(t); }, {passive: false});
  const end = () => { const L = fdLp; if (!L) return; clearTimeout(L.tm); if (L.on) { fdLpT = Date.now(); fdLpSk = true; fdDragEnd(); } fdLp = null; };
  document.addEventListener('touchend', end, {passive: true}); document.addEventListener('touchcancel', end, {passive: true});
  document.addEventListener('click', e => { const skip = fdLpSk && Date.now() - fdLpT < 700; fdLpSk = false; if (skip && e.target.closest && e.target.closest('.fjrow[data-id]')) { e.stopPropagation(); e.preventDefault(); } }, true); /* seulement le clic qui suit le relâchement de l'appui long */
  document.addEventListener('contextmenu', e => { if (typeof cur !== 'function') return; const c = cur(); if (c && (c.v === 'food' || c.v === 'foodm') && e.target.closest && e.target.closest('.fjrow[data-id]')) e.preventDefault(); });
})();
/* ---------- Glisser à gauche ou à droite pour changer de jour (journal et écran d'un repas) ---------- */
(function () {
  let x0 = 0, y0 = 0, ok = false;
  document.addEventListener('touchstart', e => { if (typeof cur !== 'function') return; /* chargé avant index.html */ const v = cur().v; ok = (v === 'food' || v === 'foodm') && !modals.length && e.touches.length === 1 && !(e.target.closest && e.target.closest('input,textarea,select,[data-noswipe],.fjfab')); if (ok) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, {passive: true});
  document.addEventListener('touchend', e => { if (!ok || !e.changedTouches.length) return; ok = false; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if (Date.now() - fdLpT < 800 || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6) return; const c = cur(); c.d = fdShift(c.d || fdToday(), dx < 0 ? 1 : -1); delete c.sel; render(); }, {passive: true});
})();
/* Champs du journal : note du jour, recette (nom, portions), photos, photo du code-barres */
document.addEventListener('change', e => { if (typeof cur !== 'function') return; /* chargé avant index.html */ const t = e.target; if (!t || !t.dataset) return;
  if (t.dataset.fdnote) { const N = FD().note = FD().note || {}, v = t.value.trim().slice(0, 500); if (v) N[t.dataset.fdnote] = v; else delete N[t.dataset.fdnote]; save(); }
  else if (t.dataset.fdrn) { const r = fdRecs().find(x => x.id === t.dataset.fdrn); if (r && t.value.trim()) { r.n = t.value.trim().slice(0, 50); r.keep = 1; save(); } }
  else if (t.dataset.fdrs) { const r = fdRecs().find(x => x.id === t.dataset.fdrs), v = parseFloat(t.value.replace(',', '.')); if (r && v > 0) { r.srv = Math.min(100, r1(v)); r.keep = 1; save(); fdRecDraw(r.id); } }
  else if (t.dataset.fdrw || t.dataset.fdrwu) fdRecW(t);
  else if (t.dataset.fdrx && fdRecSrc) fdRecSrc.rm = t.checked;
  else if (t.dataset.fdphoto && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; closeAll(); fdPhotoAdd(f, t.dataset.d, +t.dataset.m); }
  else if (t.id === 'fdimd' && fdIm) { if (t.value && t.value <= fdToday()) fdIm.d = t.value; else t.value = fdIm.d; }
  else if (t.dataset.fdimp && t.files && t.files.length) { const fs = [...t.files]; t.value = ''; fdImpAdd(fs); }
  else if (t.dataset.stexph && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; stExPhoto(f); }
  else if (t.dataset.fdlab && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; fdLabRead(f); }
  else if (t.dataset.fdcode && t.files && t.files[0]) { const f = t.files[0]; t.value = ''; fdCodePhoto(f); } });
function fdEdOpen(d, id) {
  const e = fdDay(d).find(x => x.id === id); if (!e) return; fdCtx = {d, m: e.m};
  const r = e.ref && e.ref.startsWith('c:') && fdRecs().find(x => 'c:' + x.id === e.ref), g = e.ref && e.ref.startsWith('g:') && FD_GEN.find(x => 'g:' + x[0] === e.ref);
  const f = e.ref === 'q' ? {id: 'q', man: 1, n: e.n, per: e.per, srv: [{l: e.ul, g: e.ug}]} : r && !!e.cw === +r.w > 0 ? fdRecFood(r) : r ? {id: e.ref, n: e.n, rec: 1, per: e.per, ...(e.cw ? {cw: 1} : {man: 1}), srv: e.ug > 1 ? [{l: e.ul, g: e.ug}] : []} /* notée avant que le poids cuit soit écrit (ou enlevé) */ : fdMine(e.ref) || (g ? fdGen(g) : null) || caById(e.ref) || {id: e.ref, n: e.n, b: e.b, per: e.per, srv: []};
  fdPortion(f, e);
}
/* ===================== 12.113.0 : journal alimentaire, options au choix =====================
   S.settings.fdOpt = {clé: 0|1} (défauts FD_OPT) : chacun active ce qu'il veut. */
const FD_OPT = {day: 1, plan: 1, streak: 1, ins: 1, micro: 1, score: 1, src: 1, sug: 1, share: 1, wk: 0, nd: 0, cyc: 0, mgoal: 0, fast: 0};
const fdO = k => { const o = S.settings.fdOpt || {}; return k in o ? !!o[k] : !!FD_OPT[k]; };
const FD_OPT_TXT = () => [
  ['plan', T('Plan de repas', 'Meal plan'), T('Prévoir ce que tu vas manger, puis le cocher quand c’est mangé. Un jour à venir se planifie. Désactivé : un aliment noté d’avance compte le jour venu', 'Plan what you’ll eat, then check it off once eaten. Upcoming days are planned. When off, food logged ahead counts on that day')],
  ['day', T('Score du jour et notes des repas', 'Daily score and meal scores'), T('Une note sur 100 pour ta journée (manger, protéines, qualité, bouger) et pour chaque repas, avec ce qui l’a fait monter ou baisser, et tes progrès', 'A score out of 100 for your day (eating, protein, quality, moving) and for each meal, with what raised or lowered it, and your progress')],
  ['streak', T('Série de jours notés', 'Logging streak'), T('Compte les jours notés de suite et donne de l’Or à 7, 30 et 100 jours', 'Counts days logged in a row and gives Gold at 7, 30 and 100 days')],
  ['ins', T('Constats', 'Insights'), T('Ce que tes journées montrent (fin de semaine, protéines, repas)', 'What your days show (weekends, protein, meals)')],
  ['sug', T('Quoi manger pour finir la journée', 'What to eat to finish the day'), T('Des repas complets selon ce qui te reste, l’heure et tes goûts', 'Complete meals based on what’s left, the time and your tastes')],
  ['micro', T('Vitamines et minéraux', 'Vitamins and minerals'), T('Gras saturés, cholestérol, potassium, calcium, fer, vitamines, quand le produit les donne', 'Saturated fat, cholesterol, potassium, calcium, iron, vitamins, when the product gives them')],
  ['score', T('Nutri-Score et transformation', 'Nutri-Score and processing'), T('Cote de A à E et niveau NOVA des produits', 'A to E grade and NOVA level of products')],
  ['src', T('Provenance des calories', 'Where it comes from'), T('Les aliments qui apportent le plus de calories, protéines, sucres, sodium', 'The foods that bring the most calories, protein, sugars, sodium')],
  ['share', T('Base commune d’aliments', 'Shared food database'), T('Trouver les produits créés par d’autres joueurs quand tu scannes, et partager les tiens', 'Find products created by other players when you scan, and share yours')],
  ['mgoal', T('Objectifs par repas', 'Per-meal goals'), T('Une part des calories pour chaque repas', 'A share of calories for each meal')],
  ['wk', T('Budget de la semaine', 'Weekly budget'), T('Ce que tu n’as pas mangé se reporte, un écart se rattrape sur les jours qui restent', 'What you didn’t eat carries over, an overage is spread over the remaining days')],
  ['nd', T('Report au lendemain', 'Carry over to the next day'), T('L’écart d’hier passe sur aujourd’hui : 300 de moins hier = +300 aujourd’hui, 300 de trop = −300 (au plus 25 % de l’objectif). Pas en même temps que le budget de la semaine', 'Yesterday’s gap moves to today: 300 under yesterday = +300 today, 300 over = −300 (at most 25% of the goal). Not together with the weekly budget')],
  ['cyc', T('Plus de calories les jours d’entraînement', 'More calories on training days'), T('Plus haut les jours de séance, plus bas au repos, même total sur la semaine', 'Higher on workout days, lower on rest days, same weekly total')],
  ['fast', T('Jeûne intermittent', 'Intermittent fasting'), T('Minuteur 14:10, 16:8, 18:6 ou 20:4', '14:10, 16:8, 18:6 or 20:4 timer')]];
function fdOptOpen() { modal(`${shHead(T('Personnaliser le journal', 'Customize the diary'))}<div class="sbd" id="fdoptb"></div>`, {fs: true, id: 'fdopt', onclose: () => setTimeout(render, 0)}); fdOptDraw(); }
function fdOptDraw() {
  const b = $('#fdoptb'); if (!b) return;
  b.innerHTML = `<p class="small muted" style="margin:0 0 6px">${T('Active seulement ce qui t’est utile. Tu peux tout modifier en tout temps.', 'Turn on only what’s useful to you. You can change it anytime.')}</p>` + FD_OPT_TXT().map(([k, l, s]) => `<button class="fjrow" data-act="fd-opt" data-k="${k}"><span class="fjchk${fdO(k) ? ' on' : ''}">${fdO(k) ? ic('check', 14) : ''}</span><span class="fjn"><b style="white-space:normal">${l}</b><span class="small muted">${s}</span></span></button>`).join('') +
    (fdO('mgoal') ? `<button class="btn block" data-act="fd-mg" style="margin-top:10px">${ic('target', 15)} ${T('Régler la part de chaque repas', 'Set each meal’s share')}</button>` : '');
  try { iconize(b); } catch (e) {}
}
/* ---------- Objectif du jour : cycle entraînement / repos, puis budget de la semaine ---------- */
let fdWpC = {t: 0, v: []};
function fdWp() { if (Date.now() - fdWpC.t > 2000) { let v = []; try { v = weekPlan().map(p => !!(p && p.r && !p.rest)); } catch (e) {} fdWpC = {t: Date.now(), v}; } return fdWpC.v; }
function fdCyc(d, n) {
  if (!fdO('cyc')) return n.kcal; const tr = fdWp(), nT = tr.filter(Boolean).length; if (!nT || nT >= 7 || tr.length !== 7) return n.kcal;
  const i = dayIdx(new Date(d + 'T12:00:00')); return Math.round(n.kcal * (tr[i] ? 1.1 : 1 - .1 * nT / (7 - nT)) / 10) * 10;
}
function fdGoalFor(d, dep = 0) {
  const n = fdTarget(); if (!n) return null; let k = fdCyc(d, n); const fx = {};
  if (k !== n.kcal) fx.cyc = k - n.kcal;
  const rz = FD().rz || {}; /* 12.125.3 : « Repartir à zéro » : jour remis à l'objectif normal, les reports repartent de ce jour */
  if (rz[d] && (fdO('wk') || fdO('nd'))) fx.rz = 1;
  else if (fdO('wk')) { const w0 = dkey(weekStart(new Date(d + 'T12:00:00'))); let bank = 0, left = 0, r0 = '';
    for (let i = 0; i < 7; i++) { const x = fdShift(w0, i); if (x < d && rz[x]) r0 = x; }
    for (let i = 0; i < 7; i++) { const x = fdShift(w0, i); if (x < d) { if (x >= r0 && fdDay(x).length) bank += fdCyc(x, n) - fdSum(fdDay(x)).k; } else left++; }
    const a = Math.round(Math.max(-k * .25, Math.min(k * .25, bank / Math.max(1, left))) / 10) * 10; if (a) { fx.wk = a; k += a; } }
  else if (fdO('nd')) { const y = fdShift(d, -1); /* 12.124.1 : l'écart d'hier par rapport à l'objectif RÉEL d'hier (report compris) passe sur aujourd'hui, au plus 25 % ; jour vide = rien ; chaîne limitée à 14 jours */
    if (fdDay(y).length) { const yk = dep < 14 ? (fdGoalFor(y, dep + 1) || n).kcal : fdCyc(y, n), a = Math.round(Math.max(-k * .25, Math.min(k * .25, yk - fdSum(fdDay(y)).k)) / 10) * 10; if (a) { fx.nd = a; k += a; } } }
  if (k === n.kcal) return fx.rz ? {...n, fx} : n;
  return {...n, kcal: k, carb: Math.max(0, Math.round((k - n.prot * 4 - n.fat * 9) / 4 / 5) * 5), base: n.kcal, fx};
}
/* ---------- Série de jours notés ---------- */
function fdStreak() { let d = fdToday(), n = 0; if (!fdDay(d).length) d = fdShift(d, -1); while (fdDay(d).length && n < 3660) { n++; d = fdShift(d, -1); } return n; }
function fdStreakPay() { if (!fdO('streak') || !GAME()) return; const s = fdStreak(); [[7, 25], [30, 100], [100, 300]].forEach(([m, g]) => { if (s >= m) giveGold('fdstk', 'j' + m, g, T(`${m} jours notés de suite : +${g} Or`, `${m} days logged in a row: +${g} Gold`)); }); }
/* ---------- Nutriments (fibres, sucres, sodium + vitamines et minéraux) ---------- */
function fdDV(k, n) { const x = FD_NUT.find(y => y[0] === k); if (k === 'fi') return n ? Math.round(n.kcal / 1000 * 14) : 30; if (k === 'su') return n ? Math.round(n.kcal * .1 / 4) : 50; return x ? x[4] : 0; }
const FD_LIM = ['su', 'na', 'sat', 'chol']; /* plafonds à ne pas dépasser ; les autres sont des cibles à atteindre */
function fdNutRows(t, n, cnt) {
  const keys = FD_NUT.filter(x => fdO('micro') || ['fi', 'su', 'na'].includes(x[0])), have = keys.filter(x => t[x[0] + 'n']);
  if (!have.length) return `<p class="small muted" style="margin:6px 0 0">${T('Aucun aliment ne fournit ces valeurs. Les produits scannés les indiquent souvent.', 'No food provides these values. Scanned products often do.')}</p>`;
  return have.map(([k, fr, en, u]) => { const v = t[k], dv = fdDV(k, n), pc = dv ? v / dv * 100 : 0, lim = FD_LIM.includes(k), col = lim ? (pc > 100 ? '#f97316' : '#94a3b8') : (pc >= 100 ? '#22c55e' : '#60a5fa');
    return `<div class="fjnut"><div class="fjmh"><span>${T(fr, en)} <small class="muted">${t[k + 'n']}/${cnt}</small></span><span><b>${v >= 10 ? Math.round(v) : r1(v)}</b> ${u}${dv ? ` <small class="muted">/ ${dv}${lim ? ' max' : ''}</small>` : ''}</span></div><div class="ntbar"><i style="width:${Math.min(100, pc)}%;background:${col}"></i></div></div>`; }).join('');
}
const fdNsB = g => g && /^[a-e]$/.test(g) ? `<span class="fjns ns-${g}">${g.toUpperCase()}</span>` : '';
function fdNutOpen(d, m) {
  const L = fdDay(d).filter(e => m == null || m < 0 || e.m === m), t = fdSum(L), n = fdGoalFor(d);
  const top = (lab, f, u) => { const tot = L.reduce((a, e) => a + (f(e) || 0), 0); if (!(tot > 0)) return ''; const R = L.map(e => [e.n, f(e) || 0]).sort((a, b) => b[1] - a[1]).slice(0, 3).filter(x => x[1] > 0);
    return `<div class="fjsec">${lab}</div>${R.map(([nm, v]) => `<div class="fjmh" style="font-size:14px;padding:3px 0"><span style="overflow:hidden;text-overflow:ellipsis">${esc(nm)}</span><span><b>${Math.round(v)}</b> ${u} <small class="muted">${Math.round(v / tot * 100)} %</small></span></div>`).join('')}`; };
  const ns = L.filter(e => e.ns), nv = L.filter(e => e.nv);
  modal(`${shHead(T('Nutriments', 'Nutrients') + (m != null && m >= 0 ? ' · ' + esc(fdMN(m)) : ''))}<div class="sbd">
    <p class="small muted" style="margin:0 0 6px">${T('Le petit chiffre (ex. 2/5) indique combien d’aliments fournissent cette valeur.', 'The small number (e.g. 2/5) shows how many foods provide this value.')}</p>${fdNutRows(t, n, L.length)}
    ${fdO('score') && (ns.length || nv.length) ? `<div class="fjsec">${T('Qualité des produits', 'Product quality')}</div>${ns.length ? `<p style="margin:4px 0">Nutri-Score : ${['a', 'b', 'c', 'd', 'e'].map(g => { const k = ns.filter(e => e.ns === g).length; return k ? fdNsB(g) + ' × ' + k : ''; }).filter(Boolean).join(' &nbsp; ')}</p>` : ''}${nv.length ? `<p class="small" style="margin:4px 0">${T('Ultra-transformés (NOVA 4)', 'Ultra-processed (NOVA 4)')} : <b>${nv.filter(e => +e.nv === 4).length}</b> ${T('sur', 'of')} ${nv.length}</p>` : ''}` : ''}
    ${fdO('src') && L.length ? top(T('Provenance des calories', 'Where your calories come from'), e => fdTot(e).k, 'kcal') + top(T('Protéines', 'Protein'), e => fdTot(e).p, 'g') + top(T('Sucres', 'Sugars'), e => fdTot(e).su, 'g') + top('Sodium', e => fdTot(e).na, 'mg') : ''}</div>`, {fs: true, id: 'fdnut'});
}
/* ---------- Objectifs par repas (part des calories) ---------- */
const fdMg = () => ({0: 25, 1: 30, 2: 30, 3: 15, ...(S.settings.fdMg || {})});
const fdMealGoal = (m, n) => n && fdO('mgoal') ? Math.round(n.kcal * (+fdMg()[m] || 0) / 100) : 0;
function fdMgOpen() {
  const g = fdMg();
  modal(`${shHead(T('Part de chaque repas', 'Each meal’s share'))}<div class="sbd"><p class="small muted" style="margin:0 0 6px">${T('En % des calories de la journée. Le total doit être de 100 %.', 'In % of the day’s calories. The total must be 100%.')}</p>
    ${FDM().map((x, i) => `<div class="row between" style="gap:10px;margin:6px 0"><b>${esc(T(...x))}</b><input data-fdmg="${i}" inputmode="numeric" value="${+g[i] || 0}" style="width:90px;margin:0"></div>`).join('')}</div>
    <div class="sft"><button class="btn primary block" data-act="fd-mg-ok">${T('Enregistrer', 'Save')}</button></div>`, {id: 'fdmg'});
}
/* ---------- Constats (28 derniers jours notés, au moins 7) ---------- */
function fdInsights() {
  const t0 = fdToday(), days = fdDays(28).filter(d => d < t0 && fdDay(d).length), n = fdTarget(), out = []; if (days.length < 7) return out;
  const S0 = days.map(d => ({d, s: fdSum(fdDay(d)), wd: new Date(d + 'T12:00:00').getDay()})), avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const we = S0.filter(x => x.wd === 0 || x.wd === 6).map(x => x.s.k), wk = S0.filter(x => x.wd > 0 && x.wd < 6).map(x => x.s.k);
  if (we.length >= 2 && wk.length >= 3) { const df = Math.round(avg(we) - avg(wk)); if (Math.abs(df) >= 150) out.push(df > 0 ? T(`La fin de semaine, tu manges environ ${df} kcal de plus par jour qu’en semaine.`, `On weekends you eat about ${df} kcal more per day than on weekdays.`) : T(`La fin de semaine, tu manges environ ${-df} kcal de moins par jour qu’en semaine.`, `On weekends you eat about ${-df} kcal less per day than on weekdays.`)); }
  if (n) { const pr = avg(S0.map(x => x.s.p)); if (pr < n.prot * .85) out.push(T(`Tes protéines sont en moyenne à ${Math.round(pr)} g, sous ton objectif de ${n.prot} g.`, `Your protein averages ${Math.round(pr)} g, below your ${n.prot} g goal.`));
    const ov = S0.filter(x => x.s.k > n.kcal * 1.1).length, un = S0.filter(x => x.s.k < n.kcal * .8).length;
    if (ov >= days.length * .4) out.push(T(`Tu dépasses ton objectif de plus de 10 % ${ov} jours sur ${days.length}.`, `You go over your goal by more than 10% on ${ov} of ${days.length} days.`));
    else if (un >= days.length * .4) out.push(T(`Tu manges moins de 80 % de ton objectif ${un} jours sur ${days.length}.`, `You eat under 80% of your goal on ${un} of ${days.length} days.`)); }
  const byM = [0, 1, 2, 3].map(m => avg(days.map(d => fdSum(fdDay(d).filter(e => e.m === m)).k))), tot = byM.reduce((a, b) => a + b, 0);
  if (tot > 0) { const i = byM.indexOf(Math.max(...byM)); if (byM[i] / tot >= .45) out.push(T(`Ton ${fdMN(i).toLowerCase()} fait ${Math.round(byM[i] / tot * 100)} % de tes calories.`, `Your ${fdMN(i).toLowerCase()} is ${Math.round(byM[i] / tot * 100)}% of your calories.`));
    const pm = [0, 1, 2].map(m => avg(days.map(d => fdSum(fdDay(d).filter(e => e.m === m)).p))), j = pm.indexOf(Math.min(...pm)); if (pm[j] < 15 && Math.max(...pm) >= 25) out.push(T(`Peu de protéines au ${fdMN(j).toLowerCase()} : ${Math.round(pm[j])} g en moyenne.`, `Little protein at ${fdMN(j).toLowerCase()}: ${Math.round(pm[j])} g on average.`)); }
  const fib = S0.filter(x => x.s.fin >= fdDay(x.d).length * .6).map(x => x.s.fi); if (fib.length >= 5 && avg(fib) < fdDV('fi', n) * .6) out.push(T(`Tes fibres sont basses : ${Math.round(avg(fib))} g par jour en moyenne.`, `Your fiber is low: ${Math.round(avg(fib))} g a day on average.`));
  return out.slice(0, 4);
}
/* ---------- Quoi manger ensuite (12.175.0) : des repas complets, comme les grandes applis ----------
   FD_IDEA = [français, anglais, repas possibles (0 déjeuner, 1 dîner, 2 souper, 3 collation), étiquettes (q = 10 minutes ou moins, s = sucré), 'clé FD_GEN:portions' ; « * » = portion ajustable (x1,5 ou x2 selon ce qui reste)].
   Tout est calculé ici, sans IA ni réseau. Exclusions gardées dans S.settings.fdEx. */
const FD_IDEA = [
  ['Yogourt grec, banane et amandes', 'Greek yogurt, banana and almonds', '03', 'qs', 'yogourt-grec:1*,banane:1,amandes:1'],
  ['Gruau aux bleuets et beurre d’arachide', 'Oatmeal with blueberries and peanut butter', '0', 'qs', 'gruau:1*,bleuets:0.5,beurre-arachide:0.5'],
  ['Œufs et toasts de blé entier', 'Eggs and whole wheat toast', '0', 'q', 'oeuf:2,pain-ble:2,fraises:1'],
  ['Omelette jambon-fromage', 'Ham and cheese omelet', '012', 'q', 'oeuf:3,jambon:2,cheddar:1,epinards:1'],
  ['Omelette aux légumes', 'Veggie omelet', '012', 'q', 'oeuf:3,poivron:0.5,champignons:1,mozzarella:1'],
  ['Bagel au beurre d’arachide et banane', 'Peanut butter banana bagel', '0', 'qs', 'bagel:1,beurre-arachide:0.5,banane:1'],
  ['Gruau protéiné aux fraises', 'Protein oatmeal with strawberries', '0', 'qs', 'avoine:1*,whey:1,lait2:1,fraises:1'],
  ['Smoothie banane et protéines', 'Banana protein smoothie', '03', 'qs', 'whey:1,lait2:1,banane:1'],
  ['Smoothie aux petits fruits et yogourt', 'Berry yogurt smoothie', '03', 'qs', 'yogourt-grec:1,bleuets:1,fraises:0.5,lait2:0.5'],
  ['Yogourt, granola et petits fruits', 'Yogurt, granola and berries', '03', 'qs', 'yogourt-grec:1*,granola:0.5,bleuets:0.5'],
  ['Toast à l’avocat et œuf', 'Avocado toast with egg', '01', 'q', 'pain-ble:2,avocat:0.5,oeuf:2'],
  ['Toast au beurre d’arachide et pomme', 'Peanut butter toast and apple', '03', 'qs', 'pain-ble:1,beurre-arachide:0.5,pomme:1'],
  ['Céréales, lait et banane', 'Cereal, milk and banana', '0', 'qs', 'cereales:1*,lait2:1,banane:1'],
  ['Poulet, riz et brocoli', 'Chicken, rice and broccoli', '12', '', 'poulet:1*,riz-blanc:1*,brocoli:1'],
  ['Poulet, patate douce et haricots verts', 'Chicken, sweet potato and green beans', '12', '', 'poulet:1*,patate-douce:1*,haricots-verts:1'],
  ['Wrap au poulet', 'Chicken wrap', '12', 'q', 'tortilla:1,poulet:1,laitue:0.5,tomate:0.5,mayonnaise:0.5'],
  ['Pâtes au poulet et tomates', 'Chicken and tomato pasta', '12', '', 'pates:1.5*,poulet:1,tomate:1,mozzarella:1'],
  ['Salade de poulet et avocat', 'Chicken avocado salad', '12', 'q', 'poulet:1*,laitue:2,avocat:0.5,tomate:1,huile:0.5'],
  ['Sauté de poulet aux légumes', 'Chicken veggie stir-fry', '12', '', 'poulet:1*,riz-brun:0.5*,poivron:1,brocoli:1,huile:0.5'],
  ['Cuisse de poulet, pomme de terre et carottes', 'Chicken thigh, potato and carrots', '2', '', 'poulet-cuisse:1*,patate:1,carotte:2'],
  ['Spaghetti à la viande', 'Spaghetti with meat', '12', '', 'pates:1.5*,boeuf-maigre:1,tomate:1,champignons:1'],
  ['Bol burrito au bœuf', 'Beef burrito bowl', '12', '', 'boeuf-maigre:1*,riz-blanc:0.5*,haricots-noirs:0.5,mais:0.5,tomate:0.5'],
  ['Tacos au bœuf maison', 'Homemade beef tacos', '2', '', 'tortilla:2,boeuf-maigre:1,laitue:0.5,tomate:0.5,cheddar:0.5'],
  ['Steak, pomme de terre et légumes', 'Steak, potato and veggies', '2', '', 'steak:1,patate:1,haricots-verts:1'],
  ['Côtelette de porc, patates et pois', 'Pork chop, potato and peas', '2', '', 'porc:1,patate:1,pois:0.5'],
  ['Dinde hachée, riz et poivron', 'Ground turkey, rice and bell pepper', '12', '', 'dinde:1*,riz-brun:0.5*,poivron:1'],
  ['Chili à la dinde', 'Turkey chili', '12', '', 'dinde:1*,haricots-noirs:0.5*,tomate:1,poivron:0.5,mais:0.5'],
  ['Saumon, riz et brocoli', 'Salmon, rice and broccoli', '12', '', 'saumon:1,riz-brun:0.5*,brocoli:1'],
  ['Saumon et salade de quinoa', 'Salmon and quinoa salad', '12', '', 'saumon:1,quinoa:0.5*,concombre:1,epinards:1'],
  ['Poisson blanc, patate et légumes', 'White fish, potato and veggies', '12', '', 'tilapia:1*,patate:1,haricots-verts:1'],
  ['Crevettes, riz et légumes', 'Shrimp, rice and veggies', '12', 'q', 'crevettes:1*,riz-blanc:1*,poivron:1'],
  ['Sandwich au thon', 'Tuna sandwich', '1', 'q', 'pain-ble:2,thon:1,mayonnaise:0.5,laitue:0.5'],
  ['Salade de thon et pois chiches', 'Tuna chickpea salad', '12', 'q', 'thon:1,pois-chiches:0.5*,concombre:1,tomate:1,huile:0.5'],
  ['Sandwich jambon-fromage', 'Ham and cheese sandwich', '1', 'q', 'pain-ble:2,jambon:3,cheddar:1,laitue:0.5'],
  ['Grilled cheese et soupe aux légumes', 'Grilled cheese and vegetable soup', '12', 'q', 'pain-ble:2,cheddar:1.5,beurre:0.5,soupe:1'],
  ['Riz sauté aux œufs', 'Egg fried rice', '12', 'q', 'riz-blanc:1*,oeuf:2,pois:0.5,carotte:0.5,huile:0.5'],
  ['Tofu sauté, riz et brocoli', 'Tofu stir-fry with rice and broccoli', '12', '', 'tofu:1.5*,riz-brun:0.5*,brocoli:1,huile:0.5'],
  ['Lentilles, riz et épinards', 'Lentils, rice and spinach', '12', '', 'lentilles:1*,riz-blanc:0.5*,epinards:2,huile:0.5'],
  ['Salade de quinoa et pois chiches', 'Quinoa chickpea salad', '12', '', 'quinoa:1*,pois-chiches:0.5*,concombre:1,tomate:1,huile:0.5'],
  ['Bol haricots noirs, riz et avocat', 'Black bean, rice and avocado bowl', '12', '', 'haricots-noirs:1*,riz-brun:0.5*,avocat:0.5,mais:0.5,tomate:0.5'],
  ['Pomme de terre au four et cottage', 'Baked potato with cottage cheese', '12', '', 'patate:1.5*,cottage:1.5,brocoli:1'],
  ['Soupe aux légumes et sandwich à la dinde', 'Vegetable soup and turkey sandwich', '1', 'q', 'soupe:1,pain-ble:2,dinde:1,laitue:0.5'],
  ['Cottage et ananas', 'Cottage cheese and pineapple', '3', 'qs', 'cottage:1.5*,ananas:0.5'],
  ['Yogourt grec et fraises', 'Greek yogurt and strawberries', '3', 'qs', 'yogourt-grec:1*,fraises:0.5'],
  ['Yogourt grec, miel et noix', 'Greek yogurt, honey and walnuts', '3', 'qs', 'yogourt-grec:1,miel:0.5,noix:0.5'],
  ['Pomme et beurre d’arachide', 'Apple and peanut butter', '3', 'qs', 'pomme:1,beurre-arachide:0.5*'],
  ['Pomme et cheddar', 'Apple and cheddar', '3', 'q', 'pomme:1,cheddar:1*'],
  ['Œufs durs et carottes', 'Hard-boiled eggs and carrots', '3', 'q', 'oeuf:2,carotte:1'],
  ['Houmous, carottes et concombre', 'Hummus, carrots and cucumber', '3', 'q', 'hummus:1.5*,carotte:1,concombre:1'],
  ['Houmous et tortilla', 'Hummus and tortilla', '3', 'q', 'hummus:1.5*,tortilla:1'],
  ['Shake protéiné au lait', 'Protein shake with milk', '3', 'q', 'whey:1,lait2:1'],
  ['Barre protéinée et fruit', 'Protein bar and fruit', '3', 'qs', 'barre-prot:1,orange:1'],
  ['Maïs soufflé nature', 'Plain popcorn', '3', 'q', 'popcorn:1*'],
  ['Bleuets et amandes', 'Blueberries and almonds', '3', 'qs', 'bleuets:1,amandes:1'],
  ['Chocolat noir et fraises', 'Dark chocolate and strawberries', '3', 'qs', 'chocolat-noir:1,fraises:1'],
  ['Thon sur concombre', 'Tuna on cucumber', '3', 'q', 'thon:1,concombre:1'],
  ['Roulés jambon-fromage', 'Ham and cheese roll-ups', '3', 'q', 'jambon:3,mozzarella:1'],
  ['Toast au cottage et tomate', 'Cottage cheese and tomato toast', '3', 'q', 'pain-ble:1,cottage:1,tomate:0.5'],
  ['Kiwis et yogourt', 'Kiwis and yogurt', '3', 'qs', 'kiwi:2,yogourt-grec:0.5'],
  ['Cubes de tofu grillés', 'Crispy tofu bites', '3', 'q', 'tofu:1']
];
/* Exclusions : [clé, français, anglais, clés FD_GEN, icônes de « Mes aliments »] */
const FD_EXC = [
  ['viande', 'Viande', 'Meat', 'poulet poulet-cuisse dinde boeuf-hache boeuf-maigre steak porc bacon jambon saucisse', 'drumstick ham beef'],
  ['porc', 'Porc', 'Pork', 'porc bacon jambon saucisse', 'ham'],
  ['poisson', 'Poisson et fruits de mer', 'Fish and seafood', 'saumon thon tilapia crevettes sushi', 'fish'],
  ['lait', 'Produits laitiers', 'Dairy', 'lait2 lait-ecreme lait-entier yogourt-grec yogourt cottage cheddar mozzarella beurre whey barre-prot creme-cafe chocolat-noir', 'milk pizza icecreamcone'],
  ['oeuf', 'Œufs', 'Eggs', 'oeuf blanc-oeuf mayonnaise', 'eggfried cakeslice'],
  ['noix', 'Noix et arachides', 'Nuts and peanuts', 'amandes noix arachides beurre-arachide granola barre-prot chocolat-noir', 'nut'],
  ['gluten', 'Gluten', 'Gluten', 'pates pain-blanc pain-ble bagel tortilla avoine gruau cereales granola barre-prot soupe', 'croissant pizza sandwich cookie cakeslice']];
const FD_TREAT = /poutine|burger|hot.?dog|\bfrites?\b|fries|chips|croustille|pizza|nugget|croquette|beigne|donut|doughnut|gateau|\bcake|brownie|biscuit|cookie|bonbon|candy|chocolat|creme glacee|ice cream|mcflurry|milkshake|liqueur|cola\b|coke|pepsi|soda|poulet frit|fried chicken|onion ring|rondelle/;
let fdSg = null;
const fdExc = () => Array.isArray(S.settings.fdEx) ? S.settings.fdEx : [];
/* Ce qui est visé pour ce repas : jamais plus que ce qui reste */
function fdSugTgt(m, n, R, h) {
  const g = fdMealGoal(m, n); if (g) return Math.min(R, g);
  return Math.min(R, m === 0 ? n.kcal * .25 : m === 1 ? n.kcal * .32 : m === 2 ? n.kcal * .38 : h >= 21 ? 220 : 280);
}
/* Idées classées : x = {m, R, P, tgt, h, f (filtre), ex, kn (mots connus du joueur), ate (clés déjà mangées aujourd'hui)} */
function fdIdeas(x) {
  const bad = new Set(); FD_EXC.forEach(e => { if (x.ex.includes(e[0]) || (x.f === 'v' && (e[0] === 'viande' || e[0] === 'poisson'))) e[3].split(' ').forEach(k => bad.add(k)); });
  const ty = String(Math.min(3, x.m)), out = [];
  FD_IDEA.forEach((I, id) => {
    if (!I[2].includes(ty) || (x.f === 'q' && !I[3].includes('q')) || (x.f === 's' && !I[3].includes('s'))) return;
    const base = I[4].split(',').map(s => { const [k, q] = s.split(':'); return {g: FD_GEN.find(y => y[0] === k), q: parseFloat(q), ad: s.endsWith('*')}; });
    if (base.some(b => bad.has(b.g[0]))) return;
    let best = null;
    [1, 1.5, 2].forEach(mu => { const it = base.map(b => ({g: b.g, q: b.ad ? Math.round(b.q * mu * 2) / 2 : b.q})), t = it.reduce((a, i) => { const w = i.q * i.g[7] / 100; return {k: a.k + i.g[3] * w, p: a.p + i.g[4] * w}; }, {k: 0, p: 0});
      const off = Math.abs(t.k - x.tgt) / Math.max(120, x.tgt); if (t.k <= x.R * 1.02 && (!best || off < best.off - .02)) best = {it, k: t.k, p: t.p, off}; });
    if (!best) return; const pc = best.p * 4 / best.k;
    if ((x.f === 'p' && (pc < .28 || best.p < 12)) || (x.f === 'l' && best.k > (x.m < 3 ? 400 : 200))) return;
    const kn = best.it.filter(i => (caWords(i.g[1])[0] && x.kn.has(caWords(i.g[1])[0])) || x.kn.has(caWords(i.g[2])[0])).length / best.it.length;
    const need = x.P > 10 ? Math.min(1, best.p / Math.min(x.P, 45)) : 0, ate = best.it.some(i => x.ate.has(i.g[0]) && i === best.it[0]);
    out.push({id, n: T(I[0], I[1]), tg: I[3], ...best, pc, kn, sc: (1 - Math.min(1, best.off)) * 1.2 + need * 1.3 + kn * .6 - (ate ? .5 : 0)});
  });
  return out.sort((a, b) => b.sc - a.sc || a.id - b.id);
}
/* Portion lisible : « 1/2 tasse », « 3 c. à soupe », « 2 portions (240 g) » */
function fdSugPor(y) {
  const l = T(y.g[8], y.g[9]), g = Math.round(y.q * y.g[7]), r = /^(\d+) (.*)$/.exec(l); if (y.q === 1) return esc(l); if (!r) return g + ' g';
  const fix = s => s.replace(/\(\d+ (g|ml)\)/, (z, u) => `(${g} ${u})`);
  return +r[1] > 1 ? esc(`${DN(r1(+r[1] * y.q))} ${fix(r[2])}`) : y.q === .5 ? esc('1/2 ' + fix(r[2])) : fix(fdQl(y.q, l));
}
/* Une seule raison, la plus utile, toujours vraie d'après les chiffres */
function fdSugWhy(i, x) {
  if (x.P > 10 && i.p >= x.P * .9) return T('Complète tes protéines', 'Completes your protein');
  if (x.P > 10 && i.pc >= .28 && i.p >= 15) return T('Riche en protéines', 'High in protein');
  if (x.h >= 20 && x.m >= 3 && i.k <= 250) return T('Léger pour le soir', 'Light for the evening');
  if (i.it.some(y => /^(lentilles|pois-chiches|haricots-noirs)$/.test(y.g[0]) && y.q >= .5)) return T('Riche en fibres', 'High in fiber');
  if (i.kn >= .6) return T('Des aliments que tu manges déjà', 'Foods you already eat');
  if (i.tg.includes('q')) return T('Prêt en 10 minutes', 'Ready in 10 minutes');
  return T('Repas complet', 'Complete meal');
}
/* « Mes aliments », repas et recettes qui rentrent ; les gâteries sont à part, les entrées de calories seules et l'alcool n'y sont pas */
function fdSugMine(x) {
  const ico = new Set(); FD_EXC.forEach(e => { if (x.ex.includes(e[0]) || (x.f === 'v' && (e[0] === 'viande' || e[0] === 'poisson'))) e[4].split(' ').forEach(k => ico.add(k)); });
  const C = FD().mine.filter(f => !f.rec && f.per && f.per.p + f.per.c + f.per.f > 0).map(f => { const dq = fdDefQ(f), u = dq.units[dq.ui], t = fdTot({per: f.per, q: dq.q, ug: u.g}); return {f, k: t.k, p: t.p, lab: u.g === 1 ? `${DN(dq.q)} ${esc(u.l)}` : fdQl(dq.q, u.l)}; })
    .filter(c => { const i = fdIcoOf(c.f.n, c.f.per)[0]; return c.k >= 60 && c.k <= x.R * 1.02 && !ico.has(i) && i !== 'beer' && i !== 'wine'; });
  C.forEach(c => { c.tr = FD_TREAT.test(norm(c.f.n)); c.sc = (x.P > 10 ? c.p * 4 / c.k * 1.5 : c.p * 4 / c.k * .5) + (c.f.fav ? .5 : 0) + Math.min(.8, ((c.f.mc || {})[x.m] || 0) * .2) + (1 - Math.min(1, Math.abs(c.k - x.tgt) / Math.max(120, x.tgt))) * .6; });
  C.sort((a, b) => b.sc - a.sc); const ok = c => x.f === 'p' ? c.p * 4 / c.k >= .28 : x.f === 'l' ? c.k <= (x.m < 3 ? 400 : 200) : true;
  return {mine: C.filter(c => !c.tr && ok(c)).slice(0, 4), treat: x.f ? [] : C.filter(c => c.tr).slice(0, 3)};
}
function fdSugOpen(d) {
  if (!fdGoalFor(d)) return; fdSg = {d, m: fdMealNow(), f: '', pg: 0, xo: false};
  modal(`${shHead(T('Quoi manger', 'What to eat'))}<div class="sbd" id="fdsgb"></div>`, {fs: true, id: 'fdsug'}); fdSugDraw();
}
function fdSugDraw() {
  const b = $('#fdsgb'); if (!b || !fdSg) return; const {d, m, f, pg} = fdSg, n = fdGoalFor(d), L = fdDay(d), t = fdSum(L), R = n.kcal - t.k, P = Math.max(0, n.prot - t.p), h = new Date().getHours();
  fdCtx = {d, m}; fdRes = []; fdSg.sh = [];
  const x = {m, f, R, P, h, ex: fdExc(), tgt: fdSugTgt(m, n, R, h), kn: new Set(FD().mine.slice().sort((a, c) => (c.last || 0) - (a.last || 0)).slice(0, 80).flatMap(y => caWords(y.n))), ate: new Set(L.map(e => String(e.ref || '').replace(/^g:/, '')))};
  const A = R >= 60 ? fdIdeas(x) : [], mine = R >= 60 ? fdSugMine(x) : {mine: [], treat: []};
  /* Pages de 4, sans répéter le même aliment principal sur une page */
  let rest = A.slice(), pages = []; while (rest.length) { const p = [], mn = new Set(); rest.forEach(i => { if (p.length < 4 && !mn.has(i.it[0].g[0])) { p.push(i); mn.add(i.it[0].g[0]); } }); pages.push(p); rest = rest.filter(i => !p.includes(i)); }
  const sh = pages.length ? pages[pg % pages.length] : []; fdSg.sh = sh;
  const left = R < 60 ? T('Ton objectif de calories est atteint pour aujourd’hui. Si tu as encore faim, écoute-toi : une journée ne change rien.', 'You’ve reached your calorie goal for today. If you’re still hungry, listen to your body: one day changes nothing.')
    : P < 5 ? T(`Tu as atteint ton objectif de protéines. Il te reste ${fdKc(R)} kcal, sans obligation de tout manger.`, `You’ve reached your protein goal. You have ${fdKc(R)} kcal left, but there’s no need to eat it all.`)
    : T(`Il te reste ${fdKc(R)} kcal et ${Math.round(P)} g de protéines.`, `You have ${fdKc(R)} kcal and ${Math.round(P)} g of protein left.`);
  const ch = (on, at, l) => `<button class="chip${on ? ' on' : ''}" aria-pressed="${!!on}" ${at}>${l}</button>`, row = c => { fdRes.push(c.f); return `<button class="fjrow" data-act="fd-pick" data-i="${fdRes.length - 1}">${fdIco(c.f.n, c.f.per)}<span class="fjn fj2"><b>${esc(c.f.n)}</b><span class="small muted">${c.lab} · ${Math.round(c.p)} g ${T('prot.', 'protein')}</span></span><span class="fjk">${Math.round(c.k)}<small> kcal</small></span></button>`; };
  const M = f ? [] : fdMeals().filter(r => { const k = fdMealKcal(r); return k >= 60 && k <= R * 1.02; }).slice(0, 3), RC = f ? [] : fdRecs().filter(r => r.it.length).map(r => fdRecFood(r, 1)).filter(r => r.per.k >= 60 && r.per.k <= R * 1.02).slice(0, 3).map(r => ({f: r, k: r.per.k, p: r.per.p, lab: T('1 portion', '1 serving')}));
  b.innerHTML = `<p class="fjsgl">${left}</p>${R < 60 ? '' : `
    <div class="chips fjsgc">${FDM().map((mn, i) => ch(m === i, `data-act="fd-sg-m" data-i="${i}"`, esc(T(...mn)))).join('')}</div>
    <div class="chips fjsgc">${[['q', T('Rapide', 'Quick')], ['p', T('Protéiné', 'High protein')], ['l', T('Léger', 'Light')], ['s', T('Sucré', 'Sweet')], ['v', T('Végétarientarien', 'Veggie')]].map(([k, l]) => ch(f === k, `data-act="fd-sg-f" data-k="${k}"`, l)).join('')}${ch(x.ex.length, `data-act="fd-sg-xo" aria-expanded="${fdSg.xo}"`, T('Exclure', 'Exclude') + (x.ex.length ? ` (${x.ex.length})` : ''))}</div>
    ${fdSg.xo ? `<div class="fjsgx"><div class="chips">${FD_EXC.map(e => ch(x.ex.includes(e[0]), `data-act="fd-sg-x" data-k="${e[0]}"`, T(e[1], e[2]))).join('')}</div><p class="small muted">${T('Gardé pour les prochaines fois. En cas d’allergie, vérifie toujours les étiquettes.', 'Saved for next time. If you have an allergy, always check labels.')}</p></div>` : ''}
    ${sh.map((i, j) => `<div class="card fjidea"><div class="fjidh">${fdIco(T(i.it[0].g[1], i.it[0].g[2]), {k: i.it[0].g[3], p: i.it[0].g[4], c: i.it[0].g[5], f: i.it[0].g[6]})}<span class="fjn fj2"><b>${esc(i.n)}</b><span class="small fjwhy">${fdSugWhy(i, x)}</span></span><span class="fjk">${Math.round(i.k)}<small> kcal</small><small class="fjpr">${Math.round(i.p)} g ${T('prot.', 'protein')}</small></span></div>
      <ul>${i.it.map(y => `<li><span>${esc(T(y.g[1], y.g[2]))}</span><span>${fdSugPor(y)}</span></li>`).join('')}</ul>
      <button class="btn sm block" data-act="fd-sg-add" data-i="${j}">${ic('plus', 15)} ${T('Ajouter au journal', 'Add to log')}</button></div>`).join('')}
    ${!sh.length ? `<p class="small muted">${T('Aucune suggestion ne correspond à ces choix. Retire un filtre ou change de repas.', 'No suggestions match these choices. Remove a filter or switch meals.')}</p>` : pages.length > 1 ? `<button class="btn block ghost" data-act="fd-sg-more">${ic('refresh', 15)} ${T('D’autres suggestions', 'More ideas')}</button>` : ''}
    ${M.length || RC.length || mine.mine.length ? `<div class="fjsec">${T('Dans tes aliments', 'From your foods')}</div>${M.map(fdMealRow).join('')}${[...RC, ...mine.mine].slice(0, 5).map(row).join('')}` : ''}
    ${mine.treat.length ? `<div class="fjsec">${T('Pour te gâter', 'Treat yourself')}</div>${mine.treat.map(row).join('')}` : ''}`}`;
  try { iconize(b); } catch (e) {}
}
function fdSugAct(a, D) {
  if (!fdSg) return;
  if (a === 'fd-sg-m') { fdSg.m = +D.i; fdSg.pg = 0; } else if (a === 'fd-sg-f') { fdSg.f = fdSg.f === D.k ? '' : D.k; fdSg.pg = 0; } else if (a === 'fd-sg-xo') fdSg.xo = !fdSg.xo;
  else if (a === 'fd-sg-x') { const e = fdExc(); S.settings.fdEx = e.includes(D.k) ? e.filter(k => k !== D.k) : [...e, D.k]; fdSg.pg = 0; save(); }
  else if (a === 'fd-sg-more') { fdSg.pg++; fdSugDraw(); const b = $('#fdsgb'); if (b) b.scrollTop = 0; return; }
  else if (a === 'fd-sg-add') { const i = fdSg.sh[+D.i]; if (!i) return; fdCtx = {d: fdSg.d, m: fdSg.m};
    fdPush(i.it.map(y => { const f = fdGen(y.g), u = f.srv[0]; fdRemember(f, fdSg.m, {q: y.q, ul: u.l, ug: u.g}); return fdEntry(f, y.q, u, fdSg.m); })); fdDone(T(`Ajouté : ${i.n}`, `Added: ${i.n}`)); return; }
  fdSugDraw();
}
/* ---------- Liste d'épicerie (S.food.shop = [{id, n, q, done, g}]) ---------- */
const fdShop = () => { const f = FD(); f.shop = f.shop || []; return f.shop; };
/* 12.166.0 : liste d'épicerie complète : rayons, modifier, supprimer (glisser à gauche ou dans la fiche, Annuler 5 s), tout vider, copier ou envoyer.
   Un article : {id, n, q?, g? (généré), done?, r? (rayon choisi à la main)} */
const FD_AISLE = [['fv', ['Fruits et légumes', 'Produce'], 'carrot banana cherry grape citrus apple salad'], ['vp', ['Viandes et poissons', 'Meat and fish'], 'fish drumstick ham beef'],
  ['lo', ['Produits laitiers et œufs', 'Dairy and eggs'], 'milk eggfried'], ['bo', ['Boulangerie', 'Bakery'], 'croissant cakeslice'], ['ep', ['Épicerie', 'Pantry'], 'wheat bean nut soup candy droplet utensils'],
  ['co', ['Collations et surgelés', 'Snacks and frozen'], 'cookie icecreamcone pizza sandwich'], ['bs', ['Boissons', 'Drinks'], 'coffee beer wine cupsoda'], ['su', ['Suppléments', 'Supplements'], 'dumbbell']];
const fdAisN = a => T(a[1][0], a[1][1]);
const fdAisle = x => { if (x.r && FD_AISLE.some(a => a[0] === x.r)) return x.r; const ico = fdIcoOf(x.n)[0]; if (ico === 'droplet' && /\b(eau|water)\b/i.test(norm(x.n))) return 'bs'; const a = FD_AISLE.find(a => a[2].split(' ').includes(ico)); return a ? a[0] : 'ep'; };
let fdShUndo = null;
function fdShDel(ids, msg) {
  const old = fdShop().slice(); FD().shop = fdShop().filter(x => !ids.includes(x.id)); if (FD().shop.length === old.length) return;
  if (fdShUndo) clearTimeout(fdShUndo.tm); fdShUndo = {old, t: msg}; fdShUndo.tm = setTimeout(() => { const u = fdShUndo; fdShUndo = null; const el = document.querySelector('.fjundo[data-sh]'); if (u && el) { el.style.transition = 'opacity .22s'; el.style.opacity = '0'; setTimeout(() => el.isConnected && el.remove(), 230); } }, FD_UNDO_MS);
  save(); render();
}
function fdShUndoGo() { if (!fdShUndo) return; clearTimeout(fdShUndo.tm); FD().shop = fdShUndo.old; fdShUndo = null; save(); render(); toast(T('Remis', 'Restored')); }
function fdShopGen() {
  const t0 = fdToday(), agg = new Map(), add = (e, k = 1) => { const key = norm(e.n) + '|' + e.ul + '|' + e.ug, a = agg.get(key) || {n: e.n, ul: e.ul, ug: e.ug, q: 0}; a.q += e.q * k; agg.set(key, a); };
  for (let i = 0; i <= 7; i++) fdDay(fdShift(t0, i)).forEach(e => { const r = e.ref && e.ref.startsWith('c:') && fdRecs().find(x => 'c:' + x.id === e.ref); if (r) r.it.forEach(x => add(x, e.cw && r.w > 0 ? e.q * e.ug / r.w : e.q / Math.max(1, +r.srv || 1))); else if (e.ref !== 'q') add(e); });
  /* les lignes générées avant (pas encore cochées) sont refaites ; une ligne à toi du même nom reçoit la quantité en plus */
  const keep = fdShop().filter(x => !x.g || x.done); let n = 0, merged = 0;
  const gen = [...agg.values()].map(a => ({id: 's' + uid(), n: a.n, q: a.ug === 1 ? `${Math.round(a.q)} ${a.ul}` : `${DN(r1(a.q))} × ${a.ul}`, g: 1})).filter(x => {
    const mine = keep.find(y => !y.g && !y.done && norm(y.n) === norm(x.n)); if (mine) { mine.q = mine.q ? mine.q.replace(/\s*\+\s*\(.*\)$/, '') + ' + (' + x.q + ')' : x.q; merged++; return false; }
    if (keep.some(y => y.g && y.done && norm(y.n) === norm(x.n))) return false; n++; return true; });
  FD().shop = [...gen, ...keep].slice(0, 300); save(); render();
  toast(n + merged ? T(`${n} article${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}${merged ? `, ${merged} additionné${merged > 1 ? 's' : ''} à ta liste` : ''}`, `${n} item${n > 1 ? 's' : ''} added${merged ? `, ${merged} added to your lines` : ''}`) : T('Aucun aliment planifié dans les 7 prochains jours', 'No food planned in the next 7 days'));
}
function fdShTxt() {
  const L = fdShop().filter(x => !x.done); return T('Liste d’épicerie', 'Grocery list') + '\n' + FD_AISLE.map(a => { const it = L.filter(x => fdAisle(x) === a[0]); return it.length ? `\n${fdAisN(a)}\n` + it.map(x => `- ${x.n}${x.q ? ' (' + x.q + ')' : ''}`).join('\n') : ''; }).join('');
}
function fdShMenu() {
  const L = fdShop(); modal(`${shHead(T('Liste d’épicerie', 'Grocery list'))}<div class="sbd">
    ${fdMenuBtn('fd-shop-send', 'share', T('Envoyer la liste (texto, Messenger…)', 'Send the list (text, Messenger…)'), '')}
    ${fdMenuBtn('fd-shop-copy', 'copy', T('Copier la liste', 'Copy the list'), '')}
    ${L.some(x => x.done) ? fdMenuBtn('fd-shop-clr', 'check', T('Retirer les articles cochés', 'Remove ticked items'), '') : ''}
    ${L.length ? fdMenuBtn('fd-shop-all', 'trash', T('Tout vider', 'Clear everything'), '') : ''}</div>`);
}
function fdShEd(id) {
  const x = fdShop().find(y => y.id === id); if (!x) return; const cur = fdAisle(x);
  modal(`${shHead(T('Article', 'Item'))}<div class="sbd" id="fdshed" data-id="${x.id}">
    <label class="small muted">${T('Nom', 'Name')}</label><input id="fdshen" maxlength="60" value="${esc(x.n)}">
    <label class="small muted" style="margin-top:10px;display:block">${T('Quantité (facultatif)', 'Amount (optional)')}</label><input id="fdsheq" maxlength="40" value="${esc(x.q || '')}" placeholder="${T('ex. 2 sacs, 1 kg', 'e.g. 2 bags, 1 kg')}">
    <label class="small muted" style="margin-top:10px;display:block">${T('Rayon', 'Aisle')}</label>
    <div class="fjchips" style="flex-wrap:wrap">${FD_AISLE.map(a => `<button class="chip${a[0] === cur ? ' on' : ''}" data-act="fd-shop-r" data-k="${a[0]}">${fdAisN(a)}</button>`).join('')}</div>
    <button class="btn primary block" data-act="fd-shop-ok" style="margin-top:14px">${T('Enregistrer', 'Save')}</button>
    <button class="btn block ghost" data-act="fd-shop-del" style="margin-top:6px;color:#f87171">${ic('trash', 15)} ${T('Supprimer l’article', 'Delete the item')}</button></div>`);
}
function fdShEdOk() {
  const w = $('#fdshed'), x = w && fdShop().find(y => y.id === w.dataset.id); if (!x) return closeModal(); const n = ($('#fdshen').value || '').trim().slice(0, 60); if (!n) { toast(T('Donne un nom', 'Give a name')); return; }
  x.n = n; const q = ($('#fdsheq').value || '').trim().slice(0, 40); if (q) x.q = q; else delete x.q; const r = (w.querySelector('.chip.on') || {}).dataset; if (r && r.k) x.r = r.k; delete x.g; save(); closeModal(); render();
}
function vFoodShop() {
  const L = fdShop(), todo = L.filter(x => !x.done), done = L.filter(x => x.done);
  const row = x => `<div class="fjshr" data-id="${x.id}" data-noswipe="1"><button class="fjshc" data-act="fd-shop-tog" data-id="${x.id}" aria-label="${x.done ? T('Décocher', 'Untick') : T('Cocher', 'Tick')}"><span class="fjchk${x.done ? ' on' : ''}">${x.done ? ic('check', 14) : ''}</span></button><button class="fjrow" data-act="fd-shop-ed" data-id="${x.id}">${fdIco(x.n)}<span class="fjn"><b style="${x.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(x.n)}</b>${x.q ? `<span class="small muted">${esc(x.q)}</span>` : ''}</span></button></div>`;
  return `<div class="row" style="gap:8px"><input id="fdshn" maxlength="60" placeholder="${T('Ajouter un article', 'Add an item')}" style="flex:1;margin:0" enterkeyhint="done"><button class="btn primary" data-act="fd-shop-add" aria-label="${T('Ajouter', 'Add')}">${ic('plus', 16)}</button><button class="btn" data-act="fd-shop-menu" aria-label="${T('Plus d’options', 'More options')}">${ic('more', 18)}</button></div>
    <button class="btn block" data-act="fd-shop-gen" style="margin-top:10px">${ic('calendar', 15)} ${T('Remplir avec mes 7 prochains jours', 'Fill from my next 7 days')}</button>
    <p class="small muted">${T('Touche la case pour cocher, le nom pour modifier. Glisse un article vers la gauche pour le supprimer.', 'Tap the box to tick, the name to edit. Swipe an item left to delete it.')}</p>
    ${fdShUndo ? `<div class="fjundo" data-sh="1" data-noswipe="1"><span>${esc(fdShUndo.t || T('Article supprimé', 'Item deleted'))}</span><button class="btn sm" data-act="fd-shop-undo">${T('Annuler', 'Undo')}</button><i class="fjut"></i></div>` : ''}
    ${todo.length ? FD_AISLE.map(a => { const it = todo.filter(x => fdAisle(x) === a[0]); return it.length ? `<div class="fjmon">${fdAisN(a)} <span class="muted">· ${it.length}</span></div><div class="card">${it.map(row).join('')}</div>` : ''; }).join('') : `<p class="muted small">${T('La liste est vide.', 'The list is empty.')}</p>`}
    ${done.length ? `<div class="fjmon">${T('Dans le panier', 'In the cart')} <span class="muted">· ${done.length}</span></div><div class="card">${done.map(row).join('')}</div><button class="btn block ghost" data-act="fd-shop-clr">${ic('trash', 15)} ${T('Retirer les articles cochés', 'Remove ticked items')}</button>` : ''}`;
}
document.addEventListener('keydown', e => { if (typeof cur !== 'function') return; if (e.key === 'Enter' && e.target && e.target.id === 'fdshn') { e.preventDefault(); const b = document.querySelector('[data-act="fd-shop-add"]'); if (b) b.click(); } });
/* glisser un article vers la gauche = supprimer (Annuler pendant 5 s) */
(() => { let st = null;
  document.addEventListener('pointerdown', e => { if (typeof cur !== 'function') return; const el = e.target.closest && e.target.closest('.fjshr'); if (!el) return; st = {el, x: e.clientX, y: e.clientY, dx: 0, on: false}; });
  document.addEventListener('pointermove', e => { if (!st) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; if (!st.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { st = null; return; } if (dx < -12) { st.on = true; st.el.style.transition = 'none'; } else return; } st.dx = Math.min(0, dx); st.el.style.transform = `translateX(${st.dx}px)`; st.el.style.opacity = String(Math.max(.25, 1 + st.dx / 260)); });
  const up = e => { if (!st) return; const o = st; st = null; if (!o.on) return; e.preventDefault && e.preventDefault(); o.el.dataset.sw = '1'; setTimeout(() => { delete o.el.dataset.sw; }, 350);
    if (o.dx < -80) { o.el.style.transition = 'transform .18s ease, opacity .18s ease'; o.el.style.transform = 'translateX(-110%)'; o.el.style.opacity = '0'; const x = fdShop().find(y => y.id === o.el.dataset.id); setTimeout(() => fdShDel([o.el.dataset.id], x ? T(`« ${x.n} » supprimé`, `“${x.n}” deleted`) : ''), 180); }
    else { o.el.style.transition = 'transform .18s ease, opacity .18s ease'; o.el.style.transform = ''; o.el.style.opacity = ''; } };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('.fjshr[data-sw]'); if (r) { e.stopPropagation(); e.preventDefault(); } }, true); /* pas de clic à la fin d'un glissement */
})();
/* ---------- Jeûne intermittent (S.food.fast = {p: heures, t0, log: [{s, e}]}) ---------- */
const fdFast = () => { const f = FD(); f.fast = f.fast || {p: 16}; return f.fast; };
const fdHm = ms => { const m = Math.max(0, Math.floor(ms / 60000)); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
function fdFastTxt() { const F = fdFast(), el = Date.now() - F.t0, goal = (+F.p || 16) * 3600e3, end = new Date(F.t0 + goal); return {el, goal, pc: Math.min(100, el / goal * 100), txt: `${fdHm(el)} / ${F.p} h`, end: end.toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'}), ok: el >= goal}; }
function fdFastCard() {
  if (!fdO('fast')) return ''; const F = fdFast(), p = +F.p || 16;
  if (!F.t0) { const last = (F.log || [])[0];
    return `<div class="card"><div class="row between"><b>${T('Jeûne intermittent', 'Intermittent fasting')}</b><span class="small muted">${p}:${24 - p}</span></div><div class="chips" style="margin-top:8px" data-noswipe="1">${[14, 16, 18, 20].map(h => `<button class="chip${p === h ? ' on' : ''}" data-act="fd-fast-p" data-v="${h}">${h}:${24 - h}</button>`).join('')}</div>
      <button class="btn block primary" data-act="fd-fast-go" style="margin-top:10px">${T('Commencer le jeûne', 'Start fasting')}</button>${last ? `<p class="small muted" style="margin:6px 0 0">${T('Dernier jeûne', 'Last fast')} : ${fdHm(last.e - last.s)}</p>` : ''}</div>`; }
  const x = fdFastTxt();
  return `<div class="card"><div class="row between"><b>${T('Jeûne en cours', 'Fasting')}</b><span class="small muted">${T('fin à', 'ends at')} ${x.end}</span></div><div style="font-size:22px;font-weight:900;margin-top:6px" id="fdfastt">${x.txt}</div><div class="ntbar" style="margin-top:6px"><i id="fdfastb" style="width:${x.pc}%;background:${x.ok ? '#22c55e' : '#60a5fa'}"></i></div>
    <button class="btn block" data-act="fd-fast-end" style="margin-top:10px">${x.ok ? T('Terminer (objectif atteint)', 'End (goal reached)') : T('Terminer le jeûne', 'End the fast')}</button></div>`;
}
setInterval(() => { if (typeof cur !== 'function') return; /* chargé avant index.html */ const el = document.getElementById('fdfastt'); if (!el || !S.food || !S.food.fast || !S.food.fast.t0) return; const x = fdFastTxt(); el.textContent = x.txt; const b = document.getElementById('fdfastb'); if (b) { b.style.width = x.pc + '%'; b.style.background = x.ok ? '#22c55e' : '#60a5fa'; } }, 30000);
/* ---------- Noter avec ton IA : repas (photo ou description), étiquette, recette ---------- */
let fdAI = null;
const FD_AI_FMT = () => T('Nom | quantité (ex. 150 g, 1 tasse) | calories | protéines g | glucides g | lipides g | fibres g | sucres g | sodium mg', 'Name | amount (e.g. 150 g, 1 cup) | calories | protein g | carbs g | fat g | fiber g | sugars g | sodium mg');
function fdAiPrompt(json) {
  const x = (fdAI.txt || '').trim(), end = json ? T('Réponds dans le JSON demandé, avec ces mêmes informations (quantité en texte, valeurs en nombres, 0 si tu ne sais pas).', 'Answer in the requested JSON, with this same information (amount as text, values as numbers, 0 if you don’t know).') + (fdAI.k === 'meal' && fdAI.img ? ' ' + T('Si une portion est très incertaine sur la photo et change beaucoup les calories (plus de 150 kcal d’écart), ajoute « question » : une question courte, l’index de l’aliment (à partir de 0) et 2 à 4 choix ; « facteur » multiplie ton estimation de cet aliment (1 = ton estimation). Sinon, pas de question.', 'If a portion is very uncertain in the photo and changes the calories a lot (more than 150 kcal apart), add “question”: a short question, the food’s index (from 0) and 2 to 4 choices; “facteur” multiplies your estimate for that food (1 = your estimate). Otherwise, no question.') : '') : T('Écris seulement ces lignes, en texte brut : pas de tableau, pas de phrase avant ou après. Mets ? quand tu ne sais pas.', 'Write only these lines, in plain text: no table, no sentence before or after. Put ? when you don’t know.');
  if (fdAI.k === 'label') return T(`Lis le tableau de valeurs nutritives sur la photo que je joins. Réponds avec UNE seule ligne, dans ce format exact :\nNom du produit | portion (ex. 2 biscuits) | poids de la portion en g | calories | protéines g | glucides g | lipides g | fibres g | sucres g | sodium mg | gras saturés g\nLes valeurs sont celles d'UNE portion. ${end}`, `Read the nutrition facts table in the photo I’m attaching. Answer with ONE single line, in this exact format:\nProduct name | serving (e.g. 2 cookies) | serving weight in g | calories | protein g | carbs g | fat g | fiber g | sugars g | sodium mg | saturated fat g\nValues are for ONE serving. ${end}`);
  if (fdAI.k === 'rec') return T(`Voici une recette${x ? ' : ' + x : ' (je joins le lien, le texte ou la photo)'}.\nRéponds dans ce format exact. Première ligne :\nRECETTE: nom de la recette | nombre de portions\nPuis une ligne par ingrédient (quantité pour TOUTE la recette) :\n${FD_AI_FMT()}\nEnfin, si tu connais la préparation, une ligne courte par étape, dans tes mots :\nETAPE: ce qu'il faut faire\n${end}`, `Here is a recipe${x ? ': ' + x : ' (I’m attaching the link, text or photo)'}.\nAnswer in this exact format. First line:\nRECIPE: recipe name | number of servings\nThen one line per ingredient (amount for the WHOLE recipe):\n${FD_AI_FMT()}\nFinally, if you know the instructions, one short line per step, in your own words:\nSTEP: what to do\n${end}`);
  return T(`Voici ce que j'ai mangé${x ? ' : ' + x : ' (je joins la photo de mon assiette)'}.\nEstime chaque aliment séparément, avec la quantité que tu vois ou que je donne. Réponds avec une ligne par aliment, dans ce format exact :\n${FD_AI_FMT()}\n${end}`, `Here is what I ate${x ? ': ' + x : ' (I’m attaching a photo of my plate)'}.\nEstimate each food separately, with the amount you see or that I give. Answer with one line per food, in this exact format:\n${FD_AI_FMT()}\n${end}`);
}
function fdAiOpen(k, d, m) {
  fdAI = {k: k || 'meal', d: d || fdCtx.d || fdToday(), m: m == null ? (fdCtx.m ?? fdMealNow()) : m, txt: '', img: '', busy: false}; if ((k || 'meal') === 'meal' && fdCtx.pl && fdCtx.d === fdAI.d) fdAI.pl = 1;
  modal(`${shHead(T('Noter avec le coach', 'Log with the coach'))}<div class="sbd" id="fdaib"></div>`, {fs: true, id: 'fdai'});
  fdAiDraw();
}
/* 27 déc. 2026 : le repas où vont les aliments se voit et se change jusqu'à l'ajout (formulaire, vérification d'un resto, question de portion),
   même pendant que le coach regarde. Avant, un raccourci ou « Photo ou texte » prenait le repas de l'heure sans le montrer. */
const fdAiMeal = () => `<label>${T('Repas', 'Meal')}</label><div class="chips" id="fdaim">${FDM().map((n, i) => `<button class="chip${fdAI.m === i ? ' on' : ''}" data-act="fd-ai-m" data-i="${i}" aria-pressed="${fdAI.m === i}">${esc(T(...n))}</button>`).join('')}</div>`;
function fdAiDraw() {
  const b = $('#fdaib'); if (!b || !fdAI) return; const k = fdAI.k, has = gemHas(), open = !!(($('#fdaialt') || {}).open), an0 = ($('#fdaian') || {}).value || '';
  if (fdAI.chk) { const C = fdAI.chk, n = v => v == null ? '' : String(Math.round(v * 10) / 10);
    b.innerHTML = `${C.site ? `<div class="fjvf ok">${ic('check', 16)} <span>${T(`Valeurs officielles lues sur <b>${esc(C.site)}</b>. Vérifie le format, puis ajoute.`, `Official values read on <b>${esc(C.site)}</b>. Check the size, then add.`)}</span></div>`
      : C.rows.every(r => r.site) ? `<div class="fjvf ok">${ic('check', 16)} <span>${T('Valeurs officielles. Vérifie le format et la quantité, puis ajoute.', 'Official values. Check the size and amount, then add.')}</span></div>`
      : `<div class="fjvf est">${ic('alert', 16)} <span>${T('Fiche officielle introuvable pour ce qui n’est pas marqué en vert : ce sont des <b>estimations</b> du coach. Le plus sûr : prends une capture d’écran de la fiche nutritionnelle du restaurant (sur son site ou son appli, avec le bon format choisi).', 'Official facts not found for what isn’t marked green: these are the coach’s <b>estimates</b>. Safest: take a screenshot of the restaurant’s nutrition page (its site or app, with the right size picked).')}</span>
        <label class="btn sm block" style="margin-top:8px">${ic('camera', 15)} ${T('Lire une capture d’écran de la fiche officielle', 'Read a screenshot of the official page')}<input type="file" accept="image/*" data-fdaicap="1" hidden></label>
        <button class="btn sm block ghost" data-act="fd-ai-lnk" style="margin-top:6px">${ic('link', 15)} ${T('Coller le lien de la page', 'Paste the page link')}</button></div>`}
      ${C.rows.map((r, i) => `<div class="card fjchkr" data-i="${i}"><div class="row" style="gap:6px;align-items:center"><input class="fjchkq" type="number" inputmode="decimal" min="0.25" step="0.5" value="${r.q || 1}" aria-label="${T('Quantité', 'Amount')}"><span class="muted">×</span><input class="fjchkn" value="${esc(r.n)}" aria-label="${T('Nom', 'Name')}" style="flex:1"><button class="btn sm ghost" data-act="fd-ai-rm" data-i="${i}" aria-label="${T('Retirer', 'Remove')}">${ic('x', 15)}</button></div>
        ${r.site && r.site !== C.site ? `<div class="small" style="color:#86efac;margin-top:4px">${ic('check', 13)} ${T(`Valeurs officielles · ${esc(r.site)}`, `Official values · ${esc(r.site)}`)}${r.from === 'base' ? ` · <span class="muted">${T('base partagée', 'shared base')}</span>` : ''}</div>` : ''}
        <div class="fjchkg">${[['k', 'kcal'], ['p', T('Prot. g', 'Prot. g')], ['c', T('Gluc. g', 'Carbs g')], ['f', T('Lip. g', 'Fat g')]].map(([x, l]) => `<label><input type="number" inputmode="decimal" data-f="${x}" value="${n(r[x])}"><span>${l}</span></label>`).join('')}</div></div>`).join('')}
      ${fdAiMeal()}
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn" data-act="fd-ai-back">${T('Retour', 'Back')}</button><button class="btn primary" style="flex:1" data-act="fd-ai-chk"${C.rows.length ? '' : ' disabled'}>${ic('plus', 16)} ${T('Ajouter', 'Add')}</button></div>`; return; }
  if (fdAI.q) { const q = fdAI.q, a = fdAI.rows[q.i] || {};
    b.innerHTML = `${fdAI.img ? `<img src="${fdAI.img}" alt="" class="fjaiim">` : ''}<div class="card" style="margin-top:10px"><b>${esc(q.t)}</b><p class="small muted" style="margin:4px 0 10px">${T(`Ça change beaucoup les calories de « ${esc(a.nom || '')} ».`, `This changes the calories of “${esc(a.nom || '')}” a lot.`)}</p>
      ${q.ch.map((c, i) => `<button class="btn block" data-act="fd-ai-q" data-i="${i}" style="margin-top:6px">${esc(c.l)}</button>`).join('')}
      <button class="btn block ghost" data-act="fd-ai-q" data-i="-1" style="margin-top:6px">${T('Garder l’estimation du coach', 'Keep the coach’s estimate')}</button></div>${fdAiMeal()}`; return; }
  b.innerHTML = `<div class="chips fjtabs">${[['meal', T('Repas', 'Meal')], ['label', T('Étiquette', 'Label')], ['rec', T('Recette', 'Recipe')]].map(([x, l]) => `<button class="chip${k === x ? ' on' : ''}" data-act="fd-ai-k" data-k="${x}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:4px 0 8px">${k === 'label' ? T('Prends en photo le tableau de valeurs nutritives du produit.', 'Take a photo of the product’s nutrition facts table.') : k === 'rec' ? T('Colle le texte de la recette (le plus fiable), son lien, ou prends-la en photo.', 'Paste the recipe’s text (most reliable), its link, or take a photo of it.') : T('Prends ton assiette en photo, ou décris ce que tu as mangé : écris-le, ou dicte-le avec le micro. Photo et description ensemble, c’est encore mieux.', 'Take a photo of your plate, or describe what you ate: type it, or dictate it with the mic. A photo and a description together work even better.')}</p>
    ${k === 'label' ? '' : `<div class="fdx-tx${k === 'meal' ? ' repas' : ''}"><textarea id="fdaitx" rows="2" maxlength="1500" placeholder="${k === 'rec' ? T('La recette ou son lien', 'The recipe or its link') : T('ex. 2 œufs, 2 rôties au beurre et un café au lait', 'e.g. 2 eggs, 2 buttered toasts and a latte')}">${esc(fdAI.txt)}</textarea>${typeof fdxMic === 'function' ? fdxMic() : '' /* page d'une version plus vieille que ce fichier */}</div>`}
    <label class="btn block">${ic('camera', 16)} ${fdAI.img ? T('Photo jointe · la changer', 'Photo attached · change it') : T('Prendre ou choisir une photo', 'Take or choose a photo')}<input type="file" accept="image/*" data-fdaiimg="1" hidden></label>
    ${fdAI.img ? `<img src="${fdAI.img}" alt="" class="fjaiim">` : ''}
    ${k === 'meal' ? fdAiMeal() : ''}
    <button class="btn primary block" data-act="${has ? 'fd-ai-go' : 'fd-ai-on'}" style="margin-top:10px" ${fdAI.busy ? 'disabled' : ''}>${ic('spark', 16)} ${fdAI.busy ? T(`${coachNm()} regarde…`, `${coachNm()} is looking…`) : has ? T(`Demander ${coachPer() ? 'à ' + coachNm() : 'au coach'}`, `Ask ${coachPer() ? coachNm() : 'the coach'}`) : T('Activer le coach (gratuit)', 'Turn on the coach (free)')}</button>
    <p id="fdaist" class="small" style="margin:8px 0 0;min-height:18px"></p>
    <p class="small muted">${T('Ce sont des estimations : vérifie les chiffres qui te semblent inexacts.', 'These are estimates: check any number that looks off.')}</p>
    ${!has || open || an0 || fdAI.fail ? `<details id="fdaialt" class="fjalt"${open ? ' open' : ''}><summary>${T('Utiliser une autre IA (copier-coller)', 'Use another AI (copy-paste)')}</summary>
      <p class="small muted" style="margin:8px 0">${T('1. Copie la demande. 2. Colle-la dans ton IA, avec ta photo s’il y en a une. 3. Colle sa réponse ici.', '1. Copy the request. 2. Paste it into your AI, with your photo if any. 3. Paste its answer here.')}</p>
      <button class="btn block" data-act="fd-ai-copy">${ic('copy', 15)} ${T('Copier la demande', 'Copy the request')}</button>
      <label style="margin-top:10px">${T('Réponse de ton IA', 'Your AI’s answer')}</label><textarea id="fdaian" rows="5" placeholder="${T('Colle la réponse ici', 'Paste the answer here')}">${esc(an0)}</textarea>
      <div id="fdaipv" class="small muted"></div>
      <button class="btn primary block" data-act="fd-ai-ok" style="margin-top:8px">${T('Ajouter', 'Add')}</button></details>
    ${has ? `<button class="btn sm block ghost" data-act="gem-key" style="margin-top:6px">${T('Ma clé Gemini', 'My Gemini key')}</button>` : ''}` : ''}`; /* 12.144.0 : options techniques seulement si le coach échoue */
  try { iconize(b); } catch (e) {}
  const tx = $('#fdaitx'); if (tx) tx.addEventListener('input', () => { fdAI.txt = tx.value; });
  const an = $('#fdaian'); if (an) an.addEventListener('input', () => { const pv = $('#fdaipv'), r = fdAiParse(an.value, fdAI.k); if (pv) pv.textContent = r.rows.length ? T(`${r.rows.length} ligne(s) lue(s) · ${fdKc(r.rows.reduce((a, x) => a + x.k, 0))} kcal`, `${r.rows.length} line(s) read · ${fdKc(r.rows.reduce((a, x) => a + x.k, 0))} kcal`) : an.value.trim() ? T('Aucune ligne lisible pour l’instant.', 'No readable line yet.') : ''; });
}
/* 12.135.0 : format strict (JSON imposé à Gemini), puis remis en lignes « a | b | c » pour les mêmes lecteurs que le copier-coller */
const FD_N = {type: 'number'}, FD_S = {type: 'string'};
const FD_AI_ROW = {type: 'object', properties: {nom: FD_S, quantite: FD_S, kcal: FD_N, proteines: FD_N, glucides: FD_N, lipides: FD_N, fibres: FD_N, sucres: FD_N, sodium_mg: FD_N}, required: ['nom', 'quantite', 'kcal', 'proteines', 'glucides', 'lipides']};
const fdAiSchema = k => k === 'label' ? {type: 'object', properties: {nom: FD_S, portion: FD_S, poids_g: FD_N, kcal: FD_N, proteines: FD_N, glucides: FD_N, lipides: FD_N, fibres: FD_N, sucres: FD_N, sodium_mg: FD_N, gras_satures: FD_N}, required: ['nom', 'portion', 'kcal', 'proteines', 'glucides', 'lipides']}
  : k === 'rec' ? {type: 'object', properties: {nom: FD_S, portions: FD_N, aliments: {type: 'array', items: FD_AI_ROW}, etapes: {type: 'array', items: FD_S}}, required: ['nom', 'portions', 'aliments']}
  : {type: 'object', properties: {aliments: {type: 'array', items: FD_AI_ROW}, question: {type: 'object', properties: {texte: FD_S, aliment: {type: 'integer'}, choix: {type: 'array', items: {type: 'object', properties: {libelle: FD_S, facteur: FD_N}, required: ['libelle', 'facteur']}}}, required: ['texte', 'aliment', 'choix']}}, required: ['aliments']};
const fdJ = t => { try { const j = JSON.parse(String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); return j && typeof j === 'object' ? j : null; } catch (e) { return null; } };
const fdJn = x => x == null || x === '' || isNaN(+x) ? '?' : Math.round(+x * 10) / 10, fdJs = x => String(x == null ? '' : x).replace(/[|\n]/g, ' ').trim();
const fdAiRowL = a => [fdJs(a.nom), fdJs(a.quantite), fdJn(a.kcal), fdJn(a.proteines), fdJn(a.glucides), fdJn(a.lipides), fdJn(a.fibres), fdJn(a.sucres), fdJn(a.sodium_mg)].join(' | ');
function fdAiJson(t, k) {
  const j = fdJ(t); if (!j) return {lines: t};
  if (k === 'label') { const a = j.aliment || j; return {lines: [fdJs(a.nom), fdJs(a.portion), fdJn(a.poids_g), fdJn(a.kcal), fdJn(a.proteines), fdJn(a.glucides), fdJn(a.lipides), fdJn(a.fibres), fdJn(a.sucres), fdJn(a.sodium_mg), fdJn(a.gras_satures)].join(' | ')}; }
  const rows = Array.isArray(j.aliments) ? j.aliments.filter(a => a && a.nom) : [], q = j.question;
  const okQ = k === 'meal' && q && q.texte && rows[q.aliment] && Array.isArray(q.choix) && q.choix.filter(c => c && c.libelle && +c.facteur > 0).length >= 2;
  return {lines: (k === 'rec' ? `RECETTE: ${fdJs(j.nom)} | ${fdJn(j.portions) === '?' ? 1 : fdJn(j.portions)}\n` : '') + rows.map(fdAiRowL).join('\n') + (k === 'rec' && Array.isArray(j.etapes) ? j.etapes.slice(0, 40).map(x => '\nETAPE: ' + fdJs(x)).join('') : ''), rows, q: okQ ? {t: String(q.texte).slice(0, 160), i: q.aliment, ch: q.choix.filter(c => c && c.libelle && +c.facteur > 0).slice(0, 4).map(c => ({l: String(c.libelle).slice(0, 40), f: Math.max(.1, Math.min(5, +c.facteur))}))} : null};
}
/* Réponse à la question de portion : l'aliment visé est multiplié par le facteur choisi, sa quantité prend le libellé du choix */
function fdAiPick(i) {
  const A = fdAI; if (!A || !A.q) return; const c = A.q.ch[i], rows = A.rows.map(a => ({...a}));
  if (c && c.f !== 1) { const a = rows[A.q.i]; ['kcal', 'proteines', 'glucides', 'lipides', 'fibres', 'sucres', 'sodium_mg'].forEach(x => { if (a[x] != null && !isNaN(+a[x])) a[x] = +a[x] * c.f; }); a.quantite = c.l; }
  A.q = null; fdAiOk(rows.map(fdAiRowL).join('\n'));
}
/* 12.153.0 : un restaurant ou une marque nommé : le coach cherche d'abord la fiche officielle sur le web (format précis), et dit d'où viennent les chiffres */
const FD_BRAND = /\b(mc ?do|mcdonald|tim ?hortons?|\btim\b|a ?& ?w|a and w|subway|st-?hubert|burger king|\bbk\b|wendy|kfc|poulet frit kentucky|harvey|dairy queen|\bdq\b|starbucks|pizza ?pizza|pizza hut|domino|mikes?\b|cora\b|ben ?& ?florentine|valentine|lafleur|belle province|taco bell|popeyes|five guys|second cup|costco|pita pit|thai express|sushi shop|b[âa]ton rouge|scores|mary brown|chipotle|la cage|boston pizza|east side|quiznos|freshii|panera|chick-?fil|krispy|dunkin|coffee crisp|kraft|pc\b|le choix du pr[ée]sident|sans nom|no name|kirkland|danone|oikos|liberté|quest|kellogg|nestl[ée]|lay'?s|doritos|ruffles|coca|pepsi|red bull|monster|gatorade|marque)/i;
/* 12.155.0 : menus des restos. restoRow : ligne de l'écran de vérification depuis un article connu ; restoShFor : articles de la base partagée « resto » (Firestore, lus seulement ici, 12 au plus par mot cherché, gardés en mémoire) ; restoShPut : partage une fiche lue sur une source officielle */
const restoQty = s => { const m = String(s || '').match(/^\s*(\d+(?:[.,]\d+)?)\s+(?!g\b|ml\b|kcal\b)/i); return m ? Math.min(20, +m[1].replace(',', '.')) : 1; };
function restoRow(it, pt) { const ch = it[0], base = !!it[8]; return {n: T(it[1], it[2]), qty: T('1 portion', '1 serving'), k: it[3], p: it[4], c: it[5], f: it[6], site: it[7] || (RESTO_CH[ch] ? RESTO_CH[ch].s : ''), ch, rid: 'r:' + (it[8] || restoKey(ch, it[1])), from: base ? 'base' : 'file', q: restoQty(pt)}; }
const restoKey = (ch, n) => (ch + '-' + restoNorm(n).replace(/\s+/g, '-')).replace(/[^a-z0-9-]/g, '').slice(0, 90);
const restoShC = {};
const RESTO_AL = ch => { const c = RESTO_CH[ch]; return c ? c.n + ' ' + ({mcd: 'mcdo mcdonalds mc do', tim: 'tim hortons timmies', aw: 'a&w aw', sub: 'subway'}[ch] || '') : String(ch || ''); };
const restoFood = it => ({id: 'r:' + (it[8] || restoKey(it[0], it[1])), man: 1, n: T(it[1], it[2]), b: RESTO_CH[it[0]] ? RESTO_CH[it[0]].n : String(it[0] || ''), per: {k: it[3], p: it[4], c: it[5], f: it[6]}, srv: [{l: T('1 portion', '1 serving'), g: 100}], site: it[7] || (RESTO_CH[it[0]] ? RESTO_CH[it[0]].s : '')});
/* source d'une fiche de resto écrite par un autre joueur : montrée seulement si c'est un nom de site et rien d'autre (sinon, le site officiel de la chaîne) */
const shSite = s => { const t = String(s || '').trim().toLowerCase().replace(/^www\./, ''); return t.length <= 40 && /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(t) ? t : ''; };
async function restoShFor(text) {
  if (!fdO('share') || typeof fbDb !== 'function') return []; const ws = restoWords(text).filter(w => w.length > 3).sort((a, b) => b.length - a.length).slice(0, 2); if (!ws.length) return [];
  const out = [];
  for (const w of ws) { if (!(w in restoShC)) { const kept = shqGet('rl-rsq', w); if (kept) restoShC[w] = kept; else { restoShC[w] = [];
      try { const u = await fdShWait(fbSignIn(false), 2000); if (!u) break; const q = await fdShWait(fbDb().collection('resto').where('q', 'array-contains', w).limit(12).get(), 3000);
        /* audit du 2026-12-25 (S7) : la source affichée (« selon … ») n'est gardée que si c'est un nom de site ; chiffres et textes d'un autre joueur ramenés à leur type */
        if (q) { q.forEach(d => { const x = d.data(); if (!x || shHidden(x) || !x.per || !(x.per.k >= 0)) return; const nb = v => typeof v === 'number' && v >= 0 ? v : 0;
            restoShC[w].push([String(x.ch || '').slice(0, 12), String(x.n || '').slice(0, 70), String(x.n || '').slice(0, 70), nb(x.per.k), nb(x.per.p), nb(x.per.c), nb(x.per.f), shSite(x.s), d.id]); }); shqSet('rl-rsq', w, restoShC[w]); } } catch (e) { fbErr(e, 'restoShFor'); } } }
    out.push(...restoShC[w]); }
  return out;
}
async function restoShPut(f, ch, site) {
  try { if (!fdO('share') || typeof fbDb !== 'function' || !ch || !RESTO_CH[ch] && !/^[a-z0-9]{2,12}$/.test(ch)) return; const u = await fdShWait(fbSignIn(false), 5000); if (!u) return;
    const id = restoKey(ch, f.n); if (id.length < 5) return; const per = {k: Math.round(f.per.k), p: r1(f.per.p || 0), c: r1(f.per.c || 0), f: r1(f.per.f || 0)}; if (!(per.k > 0) || per.k > 5000) return;
    const ref = fbDb().collection('resto').doc(id); let old = null; try { const d = await fdShWait(ref.get(), 5000); old = d && d.exists ? d.data() : null; } catch (e) {}
    if (old && old.by !== u.uid) return; /* la fiche d'un autre ne s'écrase pas */
    /* audit du 2026-12-25 (S7) : réenregistrer sa fiche sans en changer les valeurs n'efface plus les signalements */
    const keep = !!old && (old.rp || []).length > 0 && ['k', 'p', 'c', 'f'].every(k => (+(old.per || {})[k] || 0) === per[k]);
    await ref.set({n: String(f.n).slice(0, 70), ch: String(ch).slice(0, 12), s: String(site).slice(0, 40), per, q: restoWords(f.n).slice(0, 10).map(w => w.slice(0, 40)), by: u.uid, ts: firebase.firestore.FieldValue.serverTimestamp(), rp: keep ? old.rp : []});
    shqClear('rl-rsq'); } catch (e) {}
}
const fdSite = s => { const m = String(s || '').toLowerCase().match(/([a-z0-9-]+\.)+[a-z]{2,}/); return m ? m[0].replace(/^www\./, '') : ''; };
/* 12.155.0 : capture de la fiche officielle (site ou appli du resto) : le coach lit les chiffres affichés, rien n'est deviné */
async function fdAiCap(img) {
  const A = fdAI; if (!A) return; const say = t => { const s = $('#fdaist'); if (s) s.textContent = t; }; const ch = (A.chk && A.chk.ch) || restoChain(A.txt);
  A.busy = true; A.chk = null; fdAiDraw(); say(T('Le coach lit la capture…', 'The coach is reading the screenshot…'));
  try { const raw = await gemAsk(T(`Cette image est une capture d’écran de la fiche nutritionnelle officielle d’un restaurant (son site ou son appli). Lis EXACTEMENT les chiffres affichés, sans rien estimer. Une ligne par article, avec le format sélectionné ou affiché entre parenthèses dans le nom, dans ce format exact :\n${FD_AI_FMT()}\nSi une valeur n’est pas visible, mets 0. Ajoute à la fin une ligne « SOURCE: » suivie du nom du site ou du restaurant visible (ex. mcdonalds.com), ou « SOURCE: aucune » si rien n’est lisible.${A.txt ? '\nCe que j’ai mangé : ' + A.txt : ''}`, `This image is a screenshot of a restaurant’s official nutrition page (its site or app). Read EXACTLY the numbers shown, without estimating anything. One line per item, with the selected or shown size in brackets in the name, in this exact format:\n${FD_AI_FMT()}\nIf a value isn’t visible, put 0. Add a last line “SOURCE:” followed by the site or restaurant name shown (e.g. mcdonalds.com), or “SOURCE: none” if nothing is readable.${A.txt ? '\nWhat I ate: ' + A.txt : ''}`), {imgs: [img]});
    if (fdAI !== A) return; A.busy = false; const sm = String(raw || '').match(/^\s*\**SOURCE\**\s*:\s*(.+)$/im), src = sm && !/aucune|none/i.test(sm[1]) ? (fdSite(sm[1]) || sm[1].trim().slice(0, 30)) : '';
    const rows = fdAiParse(String(raw || '').replace(/^\s*\**SOURCE\**\s*:.*$/gim, ''), 'meal').rows.filter(r => r.k > 0);
    if (!rows.length || !src) { A.fail = 1; fdAiDraw(); say(T('Je ne trouve pas de fiche nutritionnelle sur cette image. Fais la capture d’écran quand les calories sont affichées, avec le bon format choisi.', 'I can’t find any nutrition facts in this image. Take the screenshot when the calories are shown, with the right size picked.')); return; }
    const cch = ch || Object.keys(RESTO_CH).find(k => (src + ' ' + rows.map(r => r.n).join(' ')).toLowerCase().includes(RESTO_CH[k].s.split('.')[0])) || '';
    A.chk = {rows: rows.map(r => ({...r, site: src + ' ' + T('(capture)', '(screenshot)'), ch: cch, q: rows.length === 1 ? restoQty(A.txt) : 1})), site: '', ch: cch}; /* plusieurs articles : la quantité se règle ligne par ligne */ fdAiDraw(); }
  catch (e) { if (fdAI !== A) return; A.busy = false; A.fail = 1; fdAiDraw(); say(gemMsg(e)); }
}
async function fdAiGo() {
  const A = fdAI; if (!A || A.busy) return; const say = t => { const s = $('#fdaist'); if (s) s.textContent = t; };
  if (A.k === 'label' && !A.img) { say(T('Ajoute d’abord la photo de l’étiquette.', 'Add the label photo first.')); return; }
  if (A.k !== 'label' && !A.img && !A.txt.trim()) { say(T('Ajoute une photo ou écris quelque chose.', 'Add a photo or write something.')); return; }
  A.busy = true; fdAiDraw();
  /* 12.132.0 : une recette donnée par un lien doit vraiment être lue (sinon l'IA l'inventerait) */
  const lnk = A.k === 'rec' && /https?:\/\//.test(A.txt) && !A.img;
  /* 12.154.0 : resto, marque ou lien de page : un article = une ligne avec son format exact, recherche web, puis écran de vérification (fdAiChk) */
  const mlnk = A.k === 'meal' && /https?:\/\//.test(A.txt);
  if (A.k === 'meal' && A.txt && (mlnk || FD_BRAND.test(A.txt) || restoChain(A.txt))) {
    /* 12.155.0 : d'abord nos menus (fichier de départ + base partagée) : un article reconnu en entier = valeurs officielles, sans IA */
    const ch = restoChain(A.txt), parts = A.txt.split(/\s*(?:,|\+|\bet\b|\band\b|\n)\s*/i).map(x => x.trim()).filter(Boolean);
    say(T('Le coach cherche dans les menus…', 'The coach is checking the menus…'));
    const sh = (await fdShWait(restoShFor(A.txt), 3000)) || []; if (fdAI !== A) return; /* 3 s au plus (hors ligne) */
    const loc = parts.map(pt => { const it = restoFind(pt + (ch && !restoChain(pt) ? ' ' + RESTO_CH[ch].n : ''), [...RESTO_IT, ...sh]); return it ? restoRow(it, pt) : null; });
    if (!mlnk && loc.length && loc.every(Boolean)) { A.busy = false; A.chk = {rows: loc, site: '', ch}; fdAiDraw(); return; }
    say(T('Le coach cherche la fiche officielle…', 'The coach is looking up the official facts…'));
    const BR = '\n' + T('RÈGLE QUI PASSE AVANT TOUT : un article de menu ou un produit de marque = UNE seule ligne, tel qu’il est vendu (ex. « Poutine au poulet Buffalo épicé (Grand) »), jamais découpé en ingrédients. Mets le format ou la taille dans le nom entre parenthèses et respecte exactement celui que je donne (grand, moyen, classique, petit…) : les calories changent beaucoup d’un format à l’autre. Un trio = une ligne par article (plat, frites, boisson).', 'RULE ABOVE ALL: a menu item or a branded product = ONE line, as sold (e.g. “Spicy Buffalo Chicken Poutine (Large)”), never split into ingredients. Put the format or size in the name in brackets and follow exactly the one I give (large, medium, classic, small…): calories change a lot from one size to another. A combo = one line per item (main, fries, drink).');
    const WEB = '\n' + T('Cherche sur le web les vraies valeurs nutritives, de préférence sur le site officiel canadien, pour ce format exact. Ajoute à la fin une ligne « SOURCE: » suivie de l’adresse du site où tu as lu les chiffres (ex. mcdonalds.com), ou « SOURCE: aucune » si tu as dû estimer.', 'Search the web for the real nutrition facts, ideally on the official Canadian site, for this exact size. Add a last line “SOURCE:” followed by the address of the site where you read the numbers (e.g. mcdonalds.com), or “SOURCE: none” if you had to estimate.');
    const strip = raw => String(raw || '').replace(/^\s*\**SOURCE\**\s*:.*$/gim, '');
    let rows = [], site = '';
    try { const raw = await gemAsk(fdAiPrompt(false) + BR + WEB, {imgs: A.img ? [A.img] : [], web: true, url: mlnk, needWeb: mlnk});
      if (fdAI !== A) return; const sm = String(raw || '').match(/^\s*\**SOURCE\**\s*:\s*(.+)$/im); site = gemLast && gemLast.used > 0 && sm ? fdSite(sm[1]) : ''; rows = fdAiParse(strip(raw), 'meal').rows; }
    catch (e) { if (fdAI !== A) return; }
    if (!rows.length) { say(T('Fiche officielle introuvable : le coach estime…', 'Official facts not found: the coach is estimating…')); site = '';
      try { rows = fdAiParse(strip(await gemAsk(fdAiPrompt(false) + BR, {imgs: A.img ? [A.img] : []})), 'meal').rows; if (fdAI !== A) return; }
      catch (e) { if (fdAI !== A) return; A.busy = false; A.fail = 1; fdAiDraw(); say(gemMsg(e)); return; } }
    A.busy = false; if (!rows.length) { A.fail = 1; fdAiDraw(); say(T('Le coach n’a reconnu aucun aliment. Ajoute le nom exact et le format.', 'The coach didn’t recognize any food. Add the exact name and size.')); return; }
    /* une ligne du coach qui correspond à un article connu prend ses valeurs officielles */
    rows = rows.map((r, i) => { const it = restoFind(r.n + ' ' + (r.qty || '') + (ch ? ' ' + RESTO_CH[ch].n : ''), [...RESTO_IT, ...sh]); return it ? restoRow(it, (parts[i] || r.n)) : r; });
    if (!site && rows.every(r => r.site)) site = ''; A.chk = {rows, site, ch: ch || (site && Object.keys(RESTO_CH).find(k => site.includes(RESTO_CH[k].s.split('.')[0]))) || ''}; fdAiDraw(); return;
  }
  try { const raw = await gemAsk(fdAiPrompt(!lnk), {imgs: A.img ? [A.img] : [], web: lnk, needWeb: lnk, url: lnk, ...(lnk ? {} : {schema: fdAiSchema(A.k)})}); if (fdAI !== A) return; A.busy = false;
    const J = fdAiJson(raw, A.k), t = J.lines;
    if (J.q && fdAiParse(t, A.k).rows.length) { A.q = J.q; A.rows = J.rows; fdAiDraw(); return; }
    if (!fdAiParse(t, A.k).rows.length) { A.fail = 1; fdAiDraw(); say(T('Le coach n’a reconnu aucun aliment. Essaie une photo plus nette ou ajoute une description.', 'The coach didn’t recognize any food. Try a sharper photo or add a description.')); return; }
    fdAiOk(t); }
  catch (e) { if (fdAI !== A) return; A.busy = false; A.fail = 1; fdAiDraw(); if (lnk && e && e.code === 'noweb') { say(gemMsg({code: 'nolink'}) + ' ' + T('Ou ouvre « Utiliser une autre IA » plus bas : l’application Gemini, elle, sait ouvrir les liens.', 'Or open “Use another AI” below: the Gemini app can open links.')); const d = $('#fdaialt'); if (d) d.open = true; return; } say(gemMsg(e) + ' ' + T('Tu peux aussi utiliser une autre IA, plus bas.', 'You can also use another AI, below.')); if (e.code === 'badkey') gemSetup(() => fdAiDraw()); }
}
/* Lit les lignes « a | b | c… » (tolère les tableaux markdown, les puces et les titres) */
function fdAiParse(txt, kind) {
  const num = s => { const m = String(s == null ? '' : s).replace(/\s/g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; }, out = {rows: [], name: '', srv: 1, st: []};
  String(txt || '').split(/\r?\n/).forEach(line => {
    let l = line.trim().replace(/^[-*•]\s+/, '').replace(/\*\*/g, ''); if (!l) return;
    const hd = l.match(/^(?:RECETTE|RECIPE)\s*:\s*(.+)$/i); if (hd) { const c = hd[1].split('|').map(x => x.trim()); out.name = c[0].slice(0, 50); out.srv = Math.max(1, num(c[1]) || 1); return; }
    if (kind === 'rec') { const s = l.match(/^(?:[EÉ]TAPE|STEP)\s*\d*\s*[:.]\s*(.+)$/i); if (s) { if (out.st.length < 40) out.st.push(s[1].slice(0, 400)); return; } }
    if (!l.includes('|') || /^[\s|:-]+$/.test(l)) return;
    const c = l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(x => x.trim()), o = kind === 'label' ? 3 : 2; if (c.length < o + 1) return;
    const k = num(c[o]); if (k == null || !c[0] || /^(nom|name)\b/i.test(c[0])) return;
    const r = {n: c[0].slice(0, 60), qty: (c[1] || '').slice(0, 30), k, p: num(c[o + 1]) || 0, c: num(c[o + 2]) || 0, f: num(c[o + 3]) || 0, fi: num(c[o + 4]), su: num(c[o + 5]), na: num(c[o + 6])};
    if (kind === 'label') { r.g = num(c[2]); r.sat = num(c[10]); }
    else if (/^[PEU]$/i.test(c[o + 7] || '')) r.src = c[o + 7].toLowerCase(); /* 12.154.0 : U = corrigé à la main */ /* 12.135.0 : P = valeurs d'un vrai produit (outil du coach), E = estimé */
    out.rows.push(r);
  });
  return out;
}
const fdAiPer = (r, k = 1) => { const per = {k: r1(r.k * k), p: r1(r.p * k), c: r1(r.c * k), f: r1(r.f * k)}; ['fi', 'su', 'sat'].forEach(x => { if (r[x] != null) per[x] = r1(r[x] * k); }); if (r.na != null) per.na = Math.round(r.na * k); return per; };
function fdAiChkOk() {
  const C = fdAI && fdAI.chk; if (!C) return; const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : 0; };
  const rs = [], qs = [], L = [...document.querySelectorAll('.fjchkr')].map(el => { const r = C.rows[+el.dataset.i], v = {}; el.querySelectorAll('[data-f]').forEach(x => { v[x.dataset.f] = num(x.value); }); const nm = (el.querySelector('.fjchkn').value || r.n).replace(/\|/g, '/').trim();
    const ed = ['k', 'p', 'c', 'f'].some(x => Math.abs(v[x] - (r[x] || 0)) > .05); /* chiffres changés à la main : ni source ni estimation */
    rs.push(r); qs.push(Math.max(.25, num(el.querySelector('.fjchkq').value) || 1));
    return [nm, r.qty || '', v.k, v.p, v.c, v.f, r.fi ?? '', r.su ?? '', r.na ?? '', ed ? 'U' : ''].join(' | '); });
  fdAI.chk = null; fdAiOk(L.join('\n'), C.site, rs.map(r => r.site || ''), qs, rs.map(r => ({id: r.rid || '', ch: r.ch || C.ch || '', share: !!((r.site || C.site) && r.from !== 'file' && r.from !== 'base')})));
}
function fdAiOk(txt, site, sites, qs, rid) {
  const r = fdAiParse(txt != null ? txt : ($('#fdaian') || {}).value, fdAI.k), R = r.rows; if (!R.length) { toast(T('Je ne trouve aucune ligne à lire. Colle la réponse de ton IA telle quelle.', 'I can’t find any line to read. Paste your AI’s answer as is.')); return; }
  const mk = x => ({id: 'm:' + uid(), man: 1, n: x.n, per: fdAiPer(x), srv: [{l: x.qty || T('1 portion', '1 serving'), g: 100}]}), d = fdAI.d, m = fdAI.m;
  if (fdAI.k === 'label') { const x = R[0], f = x.g > 0 ? {id: 'm:' + uid(), n: x.n, per: fdAiPer(x, 100 / x.g), srv: [{l: `${x.qty || T('1 portion', '1 serving')} (${DN(x.g)} g)`, g: x.g}]} : mk(x); fdRemember(f); save(); fdCtx = {d, m}; fdAI = null; closeAll(); fdPortion(fdMine(f.id) || f); return; }
  if (fdAI.k === 'rec') { const it = R.map(x => { const f = mk(x); return fdEntry(f, 1, f.srv[0], 0); }); fdAI = null; closeAll(); const rec = {id: 'c' + uid(), n: r.name || T('Ma recette', 'My recipe'), srv: r.srv, it: it.map(({id, m: _m, ...y}) => y), ...(r.st.length ? {st: r.st.join('\n').slice(0, 4000)} : {}), keep: 1, last: Date.now()}; fdRecs().unshift(rec); save(); fdRecOpen(rec.id); toast(T(`Recette créée : ${rec.it.length} ingrédient(s)`, `Recipe created: ${rec.it.length} ingredient(s)`)); return; }
  /* 12.132.0 : un aliment estimé par l'IA est marqué comme tel, et le même (nom et portion) reprend sa fiche au lieu d'en créer une copie de plus */
  /* 12.155.0 : source par ligne (sites[i]), quantité (qs[i]) et fiche de resto (rid[i] = {id, ch}) : même fiche réutilisée, et partagée si elle vient d'une source officielle */
  /* 12.156.0 : une ligne qui nomme un article connu d'une chaîne (ex. « Big Mac (McDonald's) », venue du Coach) prend ses valeurs officielles */
  if (fdAI.k === 'meal' && !site && !sites) R.forEach((x, i) => { if (x.src === 'u' || !restoChain(x.n + ' ' + (x.qty || ''))) return; const it = restoFind(x.n + ' ' + (x.qty || '')); if (!it) return; const row = restoRow(it, x.qty || '');
    Object.assign(x, {n: row.n, k: row.k, p: row.p, c: row.c, f: row.f, fi: null, su: null, na: null, src: ''}); (sites = sites || [])[i] = row.site; (qs = qs || [])[i] = restoQty(x.qty) || 1; (rid = rid || [])[i] = {id: row.rid, ch: row.ch}; });
  const es = R.map((x, i) => { const st = (sites && sites[i]) || site, q = Math.max(.25, +(qs && qs[i]) || 1), rr = rid && rid[i];
    const f = {...mk(x), ...(x.src === 'u' || x.src === 'p' ? {} : st ? {site: st} : {est: 1}), ...(rr && rr.ch ? {b: RESTO_CH[rr.ch] ? RESTO_CH[rr.ch].n : rr.ch} : {})};
    if (rr && rr.id && x.src !== 'u') f.id = rr.id;
    const old = x.src === 'p' || x.src === 'u' || st ? null : FD().mine.find(y => y.man && y.est && norm(y.n) === norm(f.n) && norm((y.srv[0] || {}).l || '') === norm(f.srv[0].l)); if (old) f.id = old.id;
    fdRemember(f, m, {q, ul: f.srv[0].l, ug: 100}); if (st && x.src !== 'u' && rr && rr.share) restoShPut(f, rr.ch, st); return fdEntry(f, q, f.srv[0], m); });
  fdCtx = {d, m, ...(fdAI.pl ? {pl: 1} : {})}; fdAI = null; const ml = FDM()[m] ? ' · ' + T(...FDM()[m]) : '', pl = es.length > 1 ? 's' : ''; fdPush(es); fdDone(T(`${es.length} aliment${pl} ajouté${pl}${ml}`, `${es.length} food${pl} added${ml}`)); /* 27 déc. 2026 : le message dit dans quel repas */
}
