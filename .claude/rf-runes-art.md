# Images des Runes du Puits des Runes

Le propriétaire les fait avec Gemini : une image carrée par Rune (pixel art dark fantasy, sujet centré sur fond de pierre sombre, sans cadre ni texte).
Mise en place : nommer chaque image `<id>.png`, puis `python3 scripts/rf_runes.py <dossier>` (recadrage sur le sujet, éclaircissement des images trop sombres, 192 x 192, WebP ; pas de filtre pixel, il ternit les couleurs). Retirer l'id de `RNOART` (`rf-ui.js`) s'il y était, et monter `RV` si une image existante est remplacée.

## État au 2026-12-18 (12.221.0) : les 106 Runes ont leur image
- **Premier lot** (zip de 106 images numérotées `NNN_nom.png`) : les images 1 à 76 suivent la liste. De 77 à 106, Gemini a quitté la liste (loup-garou, fantôme, phare, ancre, sirène, harpe…). Six de ces images collent à une autre Rune que celle de leur nom et ont été gardées : 102 → `midas`, 081 → `epines`, 079 → `os`, 077 → `berserker`, 078 → `cerveau`, 105 → `cascadeur`.
- **Second lot** (zip de 24 images, second prompt) : les 24 sont justes, dans l'ordre `fusee`, `lune`, `chat`, `sangsue`, `souffle`, `rancune`, `egide`, `brasier`, `catalyseur`, `prisme`, `miroir`, `duo`, `trinite`, `famille`, `ordre`, `tribu`, `hydre`, `phenix`, `rois`, `sang`, `fruitor`, `eclipse`, `ouroboros`, `titan`.
- Les sources (PNG 1024 × 1024) ne sont pas dans le dépôt : le propriétaire a les deux zips. Pour une nouvelle Rune : lui donner un sujet dans le même style (prompt : un seul sujet centré, pixel art dark fantasy, fond de pierre très sombre, sans texte ni cadre), regarder l'image reçue (le nom du fichier ne suffit pas), puis le script. En attendant son image, mettre son id dans `RNOART` (`rf-ui.js`).

| N° | id | Nom | Sujet | État |
|---|---|---|---|---|
| 1 | `fureur` | Fureur | une tête de démon cornu qui rugit, rouge braise | image |
| 2 | `braise` | Braise | un charbon ardent fissuré, orange vif | image |
| 3 | `glace` | Glace | un éclat de glace dentelé, bleu clair | image |
| 4 | `orage` | Orage | un nuage noir traversé d'un éclair jaune | image |
| 5 | `nuit` | Nuit | un croissant de lune violet avec trois petites étoiles | image |
| 6 | `jumeaux` | Jumeaux | deux petites idoles de pierre identiques, côte à côte | image |
| 7 | `trio` | Trio | trois corbeaux noirs perchés sur une branche | image |
| 8 | `fous` | Les Fous | un bonnet de bouffon à grelots, rouge et violet | image |
| 9 | `serpent` | Serpent | un serpent vert enroulé, tête dressée | image |
| 10 | `maree` | Marée | une grande vague bleue qui déferle, écume blanche | image |
| 11 | `duelliste` | Duelliste | deux rapières croisées | image |
| 12 | `sournois` | Embusqué | une capuche sombre vide avec deux yeux jaunes qui brillent | image |
| 13 | `ruse` | Stratège | une tête de renard roux au regard malin | image |
| 14 | `devin` | Le Devin | un grand œil ouvert à l'iris doré, entouré de rayons | image |
| 15 | `artisan` | Orfèvre | un marteau et un ciseau de sculpteur croisés | image |
| 16 | `petite` | Petite main | une petite main verte de lutin, trois doigts levés | image |
| 17 | `banniere` | Étendard du camp | une bannière de guerre rouge déchirée sur sa hampe | image |
| 18 | `cime` | Ascète | un pic de montagne enneigé qui perce les nuages | image |
| 19 | `pair` | Symétrie | une hache de guerre à double tranchant, parfaitement symétrique | image |
| 20 | `impair` | Asymétrie | un trident de fer à trois dents | image |
| 21 | `savant` | Maître d’armes | une chouette perchée sur un gros livre fermé | image |
| 22 | `masque` | Gargouille | un masque de théâtre blanc, sans expression | image |
| 23 | `sourire` | Courtisan | un large sourire plein de dents blanches et deux yeux, qui flottent dans le noir | image |
| 24 | `spirale` | Spirale | un coquillage en spirale (ammonite) doré | image |
| 25 | `signal` | Signal | une tour de guet en pierre avec un feu allumé au sommet | image |
| 26 | `agate` | Jais | une pierre d'agate polie, bandes bleues concentriques | image |
| 27 | `pointe` | Éclat de silex | une pointe de flèche en obsidienne noire aux reflets violets | image |
| 28 | `poing` | Poigne de fer | un poing levé, poignet bandé de cuir | image |
| 29 | `avare` | Avare | un gobelin avare qui serre un sac d'or contre lui | image |
| 30 | `bottes` | Bottes ferrées | une paire de bottes de cuir à semelles ferrées | image |
| 31 | `bourse` | Bourse | une bourse de cuir pleine d'où débordent des pièces d'or | image |
| 32 | `patience` | Patience | un sablier en bois, sable doré qui coule | image |
| 33 | `abstrait` | Cercle de runes | un cube, une sphère et une pyramide de couleurs vives qui flottent | image |
| 34 | `fruit` | Fruit mûr | une pêche bien mûre, rouge et orange, avec une feuille | image |
| 35 | `mais` | Feu de paille | un épi de maïs grillé sur une pique, fumant | image |
| 36 | `oeuf` | Œuf de dragon | un œuf de dragon écailleux vert, fissures orange lumineuses | image |
| 37 | `nuage` | Neuvaine | un nuage blanc moelleux traversé de rayons dorés | image |
| 38 | `marchand` | Marchand | une balance de marchand en laiton, pièces d'or sur un plateau | image |
| 39 | `jongleur` | Sac sans fond | trois quilles de jonglage colorées en l'air | image |
| 40 | `ivrogne` | Tavernier | une chope de bois qui déborde de mousse | image |
| 41 | `diligence` | Diligence | un chariot bâché à grandes roues de bois | image |
| 42 | `bougie` | Bougie verte | une bougie verte à flamme verte, cire qui coule | image |
| 43 | `glacon` | Glaçon | un cube de glace qui fond dans une petite flaque | image |
| 44 | `echo` | Écho | une cloche de bronze avec des ondes sonores autour | image |
| 45 | `lance` | Lance | une lance de fer pointe vers le haut, avec un fanion rouge | image |
| 46 | `couronne` | Couronne | une couronne d'or sertie de rubis | image |
| 47 | `quatre` | Griffe | un gantelet de fer à quatre doigts écartés | image |
| 48 | `raccourci` | Sentier caché | une porte secrète entrouverte dans un mur de pierre, lumière dorée derrière | image |
| 49 | `alliage` | Alliage | deux lingots croisés, un d'or et un d'argent, soudés par du métal en fusion | image |
| 50 | `eclaboussure` | Raz-de-marée | une éclaboussure de gouttes rouges, bleues, jaunes et violettes | image |
| 51 | `baron` | Suzerain | une pièce d'échecs : le roi, en ivoire | image |
| 52 | `reine` | Reine de lune | une pièce d'échecs : la reine, en argent, coiffée d'un croissant de lune | image |
| 53 | `constellation` | Carte du ciel | des étoiles reliées par des traits lumineux qui dessinent un loup | image |
| 54 | `devineresse` | Oracle | une boule de cristal violette sur un socle doré | image |
| 55 | `forgeron` | Forgeron | une enclume et un marteau, gerbe d'étincelles | image |
| 56 | `randonneur` | Pèlerin | un sac à dos de voyageur avec une couverture roulée et un bâton | image |
| 57 | `tresor` | Trésor | un coffre au trésor ouvert, rempli d'or, d'où jaillit un éclair jaune | image |
| 58 | `mystere` | Mystère | un coffret fermé par des chaînes, lueur violette qui s'en échappe | image |
| 59 | `acrobate` | Coup de grâce | un acrobate masqué en plein saut périlleux | image |
| 60 | `supernova` | Rémanence | une étoile qui explose, blanc et orange | image |
| 61 | `coureur` | Marathonien | une sandale ailée | image |
| 62 | `ceinture` | Ceinture de champion | une ceinture de champion en cuir, grande plaque d'or | image |
| 63 | `puits` | Puits profond | un vieux puits de pierre avec son seau et sa corde | image |
| 64 | `carriere` | Carrière | une pioche plantée dans un bloc de pierre grise | image |
| 65 | `erosion` | Usure | une colonne de pierre rongée par le vent, sable qui s'envole | image |
| 66 | `portrait` | Effigie | un tableau au cadre doré qui montre le buste d'un noble | image |
| 67 | `sanguine` | Grenat | une gemme rouge sombre taillée en goutte | image |
| 68 | `astrologue` | Astrologue | une longue-vue en laiton pointée vers trois étoiles | image |
| 69 | `cambrioleur` | Pillard | un pied-de-biche et un sac de butin rapiécé | image |
| 70 | `troubadour` | Ménestrel | un luth en bois | image |
| 71 | `tricheur` | Habitué | une manche de veste d'où glisse une carte à jouer vue de dos | image |
| 72 | `tableau` | Nuit noire | une ardoise noire encadrée de bois, couverte de petits traits de craie | image |
| 73 | `bouquet` | Rose des vents | un bouquet de quatre fleurs : rouge, bleue, jaune et violette | image |
| 74 | `double_vue` | Dualité | des lunettes rondes, un verre bleu glace et un verre rouge | image |
| 75 | `elixir` | Élixir | une fiole ronde de potion rose qui bouillonne | image |
| 76 | `vampire` | Strige | une chauve-souris aux ailes déployées, yeux rouges | image |
| 77 | `midas` | Alchimie | un masque en or massif aux yeux vides (image du 1er lot, faite sous un autre nom) | image |
| 78 | `fusee` | Comète | une fusée de feu d'artifice, mèche allumée | image |
| 79 | `lune` | Lune d’argent | une pièce d'argent frappée d'un croissant de lune | image |
| 80 | `chat` | Trèfle | un chat noir assis, une patte levée, grelot doré au cou | image |
| 81 | `os` | Os du héros | un crâne et deux os croisés (image du 1er lot, faite sous un autre nom) | image |
| 82 | `sangsue` | Sangsue | une sangsue noire gonflée, luisante de sang | image |
| 83 | `souffle` | Second souffle | un cœur rouge avec deux petites ailes blanches | image |
| 84 | `rancune` | Rancune | une poupée de chiffon piquée d'aiguilles | image |
| 85 | `egide` | Égide | un grand bouclier rond en bronze, clouté | image |
| 86 | `epines` | Épines | une ronce aux longues épines, goutte de sang (image du 1er lot, faite sous un autre nom) | image |
| 87 | `brasier` | Brasier | un brasero de fer aux hautes flammes orange | image |
| 88 | `catalyseur` | Catalyseur | un alambic de cuivre au long col recourbé, une goutte lumineuse au bout | image |
| 89 | `prisme` | Prisme | une pyramide de verre transparent d'où sortent quatre rayons de couleur : rouge, bleu, jaune, violet | image |
| 90 | `berserker` | Berserker | une tête de loup-garou qui grogne (image du 1er lot, faite sous un autre nom) | image |
| 91 | `cascadeur` | Haltérophile | un funambule sur sa corde (image du 1er lot, faite sous un autre nom ; source recadrée à 66 % et éclaircie de 35 % avant le script) | image |
| 92 | `miroir` | Miroir | un miroir à main ovale au cadre d'argent, reflet brillant | image |
| 93 | `cerveau` | Grand esprit | un fantôme bleuté, bras levés (image du 1er lot, faite sous un autre nom ; nom anglais devenu « Great spirit ») | image |
| 94 | `duo` | Le Couple | deux anneaux entrelacés, un en or et un en argent | image |
| 95 | `trinite` | Le Triskèle | un nœud à trois boucles (triquetra) en or lumineux | image |
| 96 | `famille` | Le Clan | un blason en forme d'écu divisé en quatre quartiers : rouge, bleu, jaune, violet | image |
| 97 | `ordre` | La Procession | un escalier de pierre de cinq marches qui monte vers une lumière | image |
| 98 | `tribu` | La Horde | un totem de bois sculpté à trois visages | image |
| 99 | `hydre` | Hydre | une hydre à trois têtes, écailles violettes, gueules ouvertes | image |
| 100 | `phenix` | Phénix | un phénix de feu, ailes déployées | image |
| 101 | `rois` | Le Trône | un trône de pierre vide à haut dossier, coussin rouge | image |
| 102 | `sang` | Soif de sang | un calice d'argent qui déborde de sang | image |
| 103 | `fruitor` | Fruit d’or | une pomme en or massif, très brillante | image |
| 104 | `eclipse` | Éclipse | un soleil noir cerclé d'une couronne de lumière blanche et violette | image |
| 105 | `ouroboros` | Ouroboros | un serpent doré qui se mord la queue et forme un anneau | image |
| 106 | `titan` | Titan du Puits | un colosse de pierre aux yeux bleus brillants qui sort d'un puits | image |

## Troisième lot (2026-12-18) : Parchemins, Grimoires, Bons, Tags, Paquets, Feu de camp, 73 images, **reçues et intégrées en 12.228.0**
Prompt donné au propriétaire : `.claude/rf-icones-prompt.txt` (même style que les Runes ; une forme par famille : parchemin ivoire, grimoire fermé, objet sur coussin violet, médaillon de bronze, colis ficelé). Les 73 images reçues (`NN_Nom.jpg`, 1024 × 1024) ont été regardées une par une et leur nom comparé au nom de l'objet du jeu : toutes correspondent, aucune à refaire.
Fichiers : `assets/rf/cons/<id>.webp` (Parchemins et Grimoires), `assets/rf/bons/<id>.webp`, `assets/rf/tags/<id>.webp`, `assets/rf/packs/<clé>.webp`, `assets/rf/feu.webp`. Montrés par `pic(famille, id)` dans `rf-ui.js` (version `AV`).
**Pour une nouvelle image (ou en remplacer une)** : la nommer `<id>.jpg|png` dans un dossier à part, puis depuis la racine du dépôt :
- Parchemin ou Grimoire : `python3 scripts/rf_runes.py <dossier> --out assets/rf/cons --fill 0.9 --keep 0.55`
- Bon : `python3 scripts/rf_runes.py <dossier> --out assets/rf/bons --fill 0.92 --keep 0.55`
- Tag (médaillon, montré rond) : `python3 scripts/rf_runes.py <dossier> --out assets/rf/tags --fill 0.97 --keep 0.55`
- Paquet : `python3 scripts/rf_runes.py <dossier> --out assets/rf/packs --fill 0.9 --keep 0.55` ; Feu de camp (`feu.jpg`) : `--out assets/rf`
Image remplacée : monter `AV` dans `rf-ui.js` (le service worker garde l'ancienne). Objet ajouté au jeu avant son image : l'ajouter à `ANOART` (« famille/id »), il garde son icône ; le test `rf.test.js` vérifie une image par id et aucune en trop.
Ordre du prompt :
- 1 à 18, Parchemins (`RF.CONS`) : `p_bonus`, `p_mult`, `p_verre`, `p_acier`, `p_or`, `p_pierre`, `p_chance`, `p_f`, `p_g`, `p_e`, `p_o`, `p_force`, `p_mort` (Reflet), `p_pendu` (Bûcher), `p_sceau`, `p_ermite`, `p_jugement`, `p_etoile`.
- 19 à 28, Grimoires : `g_haute`, `g_paire`, `g_double`, `g_brelan`, `g_suite`, `g_couleur`, `g_full`, `g_carre`, `g_qflush`, `g_cinq`.
- 29 à 51, Bons (`RF.VOUCH`) : `frappe`, `frappe2`, `disc`, `disc2`, `slot`, `slot2`, `cons`, `main`, `main2`, `rabais`, `rabais2`, `relance`, `relance2`, `vitrine`, `vitrine2`, `interet`, `interet2`, `grim`, `grim2`, `parch`, `rare`, `coeur`, `cuirasse`.
- 52 à 68, Tags (`RF.TAGS`) : `econ`, `rare`, `peu`, `coupon`, `relance`, `grim`, `parch`, `cartes`, `runes`, `orbital`, `jongle`, `adresse`, `invest`, `bossr`, `bon`, `double`, `soin`.
- 69 à 72, Paquets (`RF.PACKS`) : `pc` (cartes), `pr` (Runes), `pp` (Parchemins), `pg` (Grimoires).
- 73 : Feu de camp.
