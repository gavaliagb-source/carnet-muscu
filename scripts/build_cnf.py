"""12.172.0 : foods-ca.json à partir du Fichier canadien sur les éléments nutritifs (Santé Canada).
Usage : python3 scripts/build_cnf.py <dossier du ZIP décompressé>   (ouvert.canada.ca, « Fichier canadien sur les éléments nutritifs, 2026 »)
Conditions de Santé Canada : usage commercial permis, source citée, valeurs NON modifiées (seulement recalculées par portion).
Les valeurs sont donc gardées avec le nombre de décimales officiel (Nutrient_Decimals). Aucune valeur n'est inventée : absente = null."""
import csv, json, re, sys, collections, unicodedata
D = sys.argv[1].rstrip('/') + '/'
rd = lambda f: csv.DictReader(open(D + f, encoding='utf-8-sig'))
# Ordre des valeurs : kcal, protéines, glucides, lipides, puis les clés de FD_NUT (food.js)
NUT = [('k', '208'), ('p', '203'), ('c', '205'), ('f', '204'), ('fi', '291'), ('su', '269'), ('na', '307'), ('sat', '606'), ('chol', '601'), ('pot', '306'), ('calc', '301'), ('iron', '303'), ('mag', '304'), ('vita', '320'), ('vitc', '401'), ('vitd', '328'), ('b12', '418')]
dec = {r['Nutrient_Code']: int(r['Nutrient_Decimals']) for r in rd('Nutrient_Name.csv')}
want = {c for _, c in NUT}; val = collections.defaultdict(dict)
for r in rd('Nutrient_Amount.csv'):
    if r['Nutrient_Code'] in want: val[r['Food_Code']][r['Nutrient_Code']] = round(float(r['Nutrient_Amount']), dec[r['Nutrient_Code']])
num = lambda x: None if x is None else int(x) if x == int(x) else x
norm = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower().replace('œ', 'oe')) if not unicodedata.combining(c))

# Portions : volumes en mesures de cuisine, poids bruts et rendements à l'achat retirés
VOL = {250: ('1 tasse', '1 cup'), 125: ('1/2 tasse', '1/2 cup'), 60: ('1/4 tasse', '1/4 cup'), 15: ('1 c. à soupe', '1 tbsp'), 5: ('1 c. à thé', '1 tsp')}
BAD = re.compile(r"^[\d.]+ ?g\b|achat|achet|rendement|requise|guide alimentaire|\bcru\b|non comestible", re.I)
name = {r['Measure_Code']: (r['Measure_Description_and_Unit_FR'].strip(), r['Measure_Description_and_Unit_EN'].strip()) for r in rd('Measure_Name.csv')}
port = collections.defaultdict(list)
for r in rd('Measure_Weight_Conversion.csv'):
    if r['Measure_Type_Code'] != '6' or r['Measure_Code'] not in name: continue
    fr, en = name[r['Measure_Code']]; g = round(float(r['Measure_Weight_Conversion']), 1)
    if g <= 0 or BAD.search(fr) or not en: continue
    m = re.match(r'^(\d+) ?ml\b\s*(.*)$', fr); e = re.match(r'^(\d+) ?ml\b\s*(.*)$', en)
    if m and e:
        v = int(m[1])
        if v not in VOL: continue
        pr = {250: 2, 15: 3, 125: 4, 5: 5, 60: 6}[v]
        fr = VOL[v][0] + (f' ({v} ml)' if v >= 60 else '') + (', ' + m[2] if m[2] else ''); en = VOL[v][1] + (f' ({v} ml)' if v >= 60 else '') + (', ' + e[2] if e[2] else '')
    else:
        fr = re.sub(r'(\d+(?:[.,]\d+)?) ?cm to (\d)', r'\1 cm à \2', fr); fr = re.sub(r'\bcm long\b', 'cm', fr); fr = fr.replace('cannette / boite de conserve', 'canette ou boîte').replace(' (leaf)', '')
        pr = 1 - (.5 if re.search(r'\bmoyen|\bmedium', fr + en) else 0) + (1.2 if re.search(r'extra|tr[eè]s|\d/', fr) else 0)
    port[r['Food_Code']].append((pr, fr[:60], en[:60], g))

# Noms : la famille en tête (« Grains céréaliers, », « Poisson, ») passe dans les mots cherchés, pas dans le nom affiché. Les valeurs ne changent pas.
PRE_FR = r"^(Grains céréaliers|Poisson|Crustacés|Mollusques?|Confiseries|Boissons? alcoolisées?|Noix|Graines|Aliments prêts[- ]à[- ]manger|Gibier, viande, autochtone|Gibier, viande|Grignotises|Charcuterie|Huile végétale(?=, huile)|Met surgelé|Céréale(?=, (?:chaude|prête)))(?:, (?:sandwichs et burgers|sucres?|chaude|prête-à-manger))?, +"
PRE_EN = r"^(Grains|Fish|Crustaceans|Mollus[ck]s?|Sweets|Alcoholic beverages?|Alcohol|Nuts|Seeds|Fast foods|Game meat, (?:Indigenous|native)|Game meat|Snacks|Deli-meat|Frozen entree|Cereal(?=, (?:hot|ready)))(?:, (?:sandwiches and burgers|sugars?|hot|ready[- ]to[- ]eat))?, +"
def clean(t, rx):
    u = re.sub(rx, '', t, flags=re.I)
    if len(u) < 4: u = t
    u = re.sub(r'^Poulet à griller', 'Poulet', u); u = re.sub(r'^Chicken, broiler', 'Chicken', u); u = re.sub(r'\s+,', ',', u)
    u = re.sub(r'\bo([eE])uf', lambda m: 'œuf', re.sub(r'^Oeuf', 'Œuf', u)); u = re.sub(r'\bboeuf', 'bœuf', re.sub(r'^Boeuf', 'Bœuf', u))
    return u[:1].upper() + u[1:]

# Classement : le plus courant d'abord (l'appli ajoute la ressemblance avec la recherche)
# Aliments de tous les jours, remontés en premier
TOP = [r'^poulet, poitrine, viande, (roti|cru)', r'^poulet, (haut de cuisse|cuisse), viande seulement, roti', r'^poulet, viande seulement, roti', r'^riz blanc, grain long, ordinaire, cuit', r'^riz brun, grain (long|moyen), cuit', r'^oeuf, poule, entier, (frais|cuit)', r'^oeuf, poule, blanc, frais ou congele, c',
       r'^lait, (partiellement ecreme, liquide|liquide, partiellement ecreme|liquide, ecreme|liquide, entier, homo)', r'^boeuf, hache, (maigre|extra maigre|mi-maigre), (grille|poele|cru)', r'^saumon, atlantique', r'^thon, (pale|blanc)', r'^thon.*conserve', r'^boeuf, (longe|hanche|cuisse).*bifteck.*maigre, (cuit, )?grille', r'^pomme de terre, (chair et pelure|chair), (cuite|crue|bouillie)', r'^pomme de terre, bouillie', r'^pomme de terre, frites?, ',
       r'^patate douce, (crue|cuite au four)', r'^beurre d.arachides?, (cremeux|naturel)', r'^avoine \(gruau\), (rapide|une minute|gros flocons|reguli)', r'^pomme, crue, avec', r'^banane, crue', r'^fraise, crue', r'^brocoli, (cru|bouilli)', r'^fromage (cheddar|mozzarella|cottage|feta|suisse|parmesan)', r'^yogourt, (grec|sans gras|2-3)',
       r'^pain, (ble entier|blanc), commercial$', r'^pates, (ble entier|spaghetti|macaroni|enrichi|fraiche|.*semoule).*cuit', r'^(spaghetti|macaroni).*cuit', r'^(tilapia|morue|truite|sole|aiglefin)', r'^crevette', r'^porc, (longe|filet)', r'^dinde, .*(poitrine|hachee?)', r'^cafe infuse, prepare avec l', r'^the infuse', r'^biere, (ordinaire|legere)', r'^vin(, de table)?, (rouge|blanc)', r'^amandes, (grillees|non blanch|rot)', r'^tofu, (ferme|regulier|mou)', r'^sirop d.erable', r'^(hot-dog|hamburger|hambourgeois|cheeseburger)', r'^pizza avec fromage, croute reguliere']
RARE = r"\boie\b|canard|caille|brebis|chevre|chevreau|pintade|faisan|pigeon|emeu|autruche|beluga|phoque|\bmorse\b|estomac|coeur|\bfoie|rognon|langue|queue|gesier|oreille|pieds?\b|\bgras fondu|glutineux|sauvage|aquatique|germee|cannelle|fleurs|espagnol|pelure, crue|benedictine|de cuisine|lait de poule|babeurre|1/2 volaille"
def base(g, n):
    n = n.replace('œ', 'oe'); s = -len(n) / 45
    if any(re.search(rx, n) for rx in TOP) and not re.search(r'sel ajoute|congelee?,? non|deshydrat|poudre', n): s += 3
    if re.search(RARE, n): s -= 2
    for rx, p in ((r'deshydrat|\bpoudre|non prepar|melange sec|condense|concentre\b', -2.5), (r'autochtone|gibier|abats|cervelle|thymus|\brate\b|pancreas|poumon|sang\b', -2), (r'pelure seulement|feuilles?\b|gras animal|\bpeau seulement|gras separable', -2.5),
                  (r'substitut|simili|imitation|hydrogene', -1.5), (r'\bfarine', -1.2), (r'conserve|marine|saumure', -.8), (r'congele|surgele', -.6), (r'sel ajoute|avec sel\b', -.6), (r'\bsech?e?s?\b', -.8), (r'solides et liquide', -1), (r'bebe|nourrisson', -4)):
        if re.search(rx, n): s += p
    if g in ('9', '11') and re.search(r'\bcrue?s?\b', n): s += 1.5
    if g in ('20', '16') and re.search(r'\bcuite?s?\b|bouilli', n): s += 1.2
    if g in ('5', '10', '13', '15'): s += 1 if re.search(r'\broti|grille|poele|cuite?s?\b', n) else .4 if re.search(r'\bcrue?s?\b', n) else 0
    if 'viande seulement' in n or re.search(r'poitrine, viande,', n): s += .4
    return round(s, 1)

L, idx, out = [], {}, []
def lab(p):
    if p not in idx: idx[p] = len(L); L.append(list(p))
    return idx[p]
for r in rd('Food_Name.csv'):
    g, fr, en = r['CNF_Food_Group_Code'], r['Food_Description_FR'].strip(), r['Food_Description_EN'].strip()
    v = val[r['Food_Code']]
    if g == '3' or re.search(r'lait maternel|human milk', fr + en, re.I) or any(v.get(c) is None for c in ('208', '203', '205', '204')): continue   # aliments pour bébés : pas pour cette appli
    cf, ce = clean(fr, PRE_FR), clean(en, PRE_EN); nf = norm(cf)
    po = [(pr, re.sub(r'(, )+', ', ', a).replace("d'oeuf", "d'œuf").replace('oeuf', 'œuf'), re.sub(r'(, )+', ', ', b), w) for pr, a, b, w in port[r['Food_Code']] if 'volaille' not in a]
    fat = g == '4' or re.match(r'beurre|sirop|miel|confiture|gelee|margarine|mayonnaise|vinaigrette|ketchup|moutarde|relish|marinades, relish|sauce|huile|tartinade|cretons', nf)
    if fat:   # une cuillère, pas une tasse d'huile (poids calculé avec le volume officiel)
        cup = next((w for _, a, _, w in po if a == '1 tasse (250 ml)'), None)
        if cup and not any(a == '1 c. à soupe' for _, a, _, _ in po): po.append((0, '1 c. à soupe', '1 tbsp', round(cup * 15 / 250, 1)))
        po = [(0 if a == '1 c. à soupe' else pr, a, b, w) for pr, a, b, w in po]
    if 'œuf' in cf.lower() and g == '1': po = [(pr - (1 if re.search(r'\blarge\b', b) and 'extra' not in b else 0), a.replace('1 œufs large (gros)', '1 gros œuf').replace('large (gros)', 'gros'), b, w) for pr, a, b, w in po]
    if nf.startswith('vin ') and g == '14': po.append((.1, '1 verre (150 g)', '1 glass (150 g)', 150))
    if (nf.startswith('fromage') and 'cottage' not in nf and 'ricotta' not in nf) or g == '12': po.append((.2, '1 portion (30 g)', '1 serving (30 g)', 30))
    elif g in ('5', '10', '13', '15', '17', '7') and not any(pr < 2 and 7 < w <= 300 for pr, _, _, w in po): po.append((.2, '1 portion (100 g)', '1 serving (100 g)', 100))
    po = [(pr + (3 if w > 400 and 'ml' not in a else 0), a, b, w) for pr, a, b, w in po]
    seen, ps = set(), []
    for pr, a, b, w in sorted(po, key=lambda x: x[0]):
        if a in seen or len(ps) >= 4: continue
        seen.add(a); ps += [(lab((a, b)), num(w))]
    inn = set(re.findall(r'[a-z0-9]{3,}', norm(cf + ' ' + ce))); alt = [w for w in re.findall(r'[a-z0-9]{3,}', norm(fr + ' ' + en)) if w not in inn]
    if 'bifteck' in nf: alt.append('steak')
    if nf.startswith('pomme de terre, frit'): alt = ['frites'] + alt
    for t in (r['Alternate_Description_FR'].split(',')[:8] + r['Alternate_Description_EN'].split(',')[:8]):
        for w in re.findall(r'[a-z0-9]{3,}', norm(t)):
            if w not in inn and w not in alt and w not in ('sans', 'avec', 'des', 'les', 'aux', 'the', 'and', 'with'): alt.append(w)
    vals = [num(v.get(c)) for _, c in NUT]
    while vals[-1] is None: vals.pop()
    out.append([int(r['Food_Code']), cf, ce, ' '.join(dict.fromkeys(alt[:16])), base(g, nf), vals, [x for p in ps for x in p]])
json.dump({'src': 'Santé Canada, Fichier canadien sur les éléments nutritifs, 2026', 'nut': [k for k, _ in NUT], 'por': L, 'it': out}, open('foods-ca.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'aliments,', len(L), 'portions')
