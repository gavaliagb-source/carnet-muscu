# Runelift : emplacements des images (Phase 6, Dark Fantasy)

> **Provenance (dit par le propriétaire, 2026-12-23)** : musiques et sons faits avec Gemini (Google) ; voix des méditations faites avec Google AI Studio. Les conditions de Google disent que Google ne réclame pas la propriété du contenu généré. Tout nouveau son ou nouvelle musique : noter ici l'outil qui l'a fait.

Toutes les images sont en WebP, fond transparent sauf les scènes. Ajouter une image = déposer le fichier au bon chemin ; si une entrée de manifeste est demandée, l'ajouter aussi.

## Déjà en place
| Quoi | Chemin | Taille | Code |
|---|---|---|---|
| Héros en pied (20 × 3 teints) | `hero/<classe>-<m\|f>[-1\|-2\|-3].webp` | 768 × 1152 | `pclImg(…, full)`, `PCL_ART` (numéro de l'image sans suffixe) |
| Héros en buste | `hero/b/<même nom>.webp` | 512 × 512 | `pclImg` (recadré automatiquement depuis le corps entier) |
| Familiers (12 × 3 stades) | `fam/<p>-<1\|2\|3>.webp`, yeux fermés `…c.webp`, endormi `…s.webp` | 768 × 768 | `COMP[id].p`, `compPic` |
| Six nouveaux familiers (28 déc. 2026, Garde du Refuge seulement pour l'instant) | `fam/infusette|vitrelle|filandre|cirelle|plumencre|tictac-<1|2|3>[c|s].webp` et `-oeuf.webp` | 768 × 768 | `garde-ui.js` (`NEWF`) |
| Œufs | `fam/<p>-oeuf.webp`, Œuf mystérieux `fam/oeuf.webp` | 768 × 768 | `compEgg` |
| Village (carte) | `assets/village/layers/…` | 1080 × 1920 | `village.js` (`THEMES`, `MAN`) |
| Scènes des 8 intérieurs (Monument, Maison, Forge, Alchimiste, Gemmes, Sanctuaire, Refuge, Barnabé) | `assets/village/interiors/<bâtiment>.webp` | 1920 × 1080 (16:9) | `manifest.json` : `ar`, `pos`, `zone`, `glow` |
| Accueil : 4 fonds, 3 héros, boss, familier | `assets/onboard/*.webp` | variées | `obSlides` ; composées par `scripts/onboard_art.py` |
| Grimoire : 3 pages | `assets/grimoire/page_attr|page_class|page_combat.webp` | 1080 × 1920 (9:16) | `grimoire.js` (`Grimoire.M` : positions en %) |
| Grimoire : jetons et signet | `assets/grimoire/node_locked|node_open|node_on.webp`, `ribbon.webp` | 256², 160 × 480 | `grimoire.js` |
| Garde du Refuge : dalles, chemin, portail, porte, 3 monstres (images du propriétaire, 27 déc. 2026) | `assets/garde/dalles|chemin|portail|porte|m-n|m-f|m-e.webp` | 1000 × 600, 384², ≤ 360 | `garde-ui.js` (`paintBack`, `foeImg`) ; sans elles, décor dessiné par le code |
| Habitant (pas encore affiché) | `npc/alchemy.webp` | 768 × 1152 | à brancher sur la carte |

## Intérieurs des bâtiments (scènes avec postes cliquables)
Format : scène plein cadre **3:4** (1080 × 1440), ou **paysage 16:9** (1920 × 1080, panoramique qui défile ; ajouter `"ar": [16, 9]`, `"start"` = position de départ 0 à 1, `"zone"` = zones cliquables `[x, y, largeur, hauteur]` en %, `"glow"` = lueurs `[x, y, largeur]`, `"fx"` = ambiance : `dust`, `shafts` `[x, y, rayon]`, `emit` `[{t: smoke|steam|ember|spark|mote, x, y, w, r, c}]`), 4 états possibles (0 ruines, 1 niveaux 1-2, 2 niveaux 3-4, 3 niveau 5 ; la même image peut servir aux 4).
Chemin conseillé : `assets/village/interiors/<bâtiment>_s<0-3>.webp`.
Activation : `assets/village/interiors/manifest.json` (lu au démarrage par `interiors.js`, rien ne casse tant qu'il manque) :
```json
{
  "monument": {
    "s": ["assets/village/interiors/monument_s0.webp", "assets/village/interiors/monument_s1.webp",
          "assets/village/interiors/monument_s2.webp", "assets/village/interiors/monument_s3.webp"],
    "pos": {"altar": [50, 56], "war": [20, 50], "supply": [18, 82], "board": [82, 60], "stele": [50, 20]}
  }
}
```
`pos` = centre du repère en % (x depuis la gauche, y depuis le haut). Les clés sont celles des postes (`POSTS` dans `interiors.js`).

| Bâtiment | Postes (clé : élément à dessiner) |
|---|---|
| **Monument de guilde** (cour) | `altar` : brasier / autel du Boss (centre) · `war` : table de guerre avec carte (gauche) · `supply` : caisses et chariots (bas gauche) · `board` : feu de camp et panneau d'annonces (droite) · `stele` : stèle gravée (fond) |
| Maison | `mirror` : miroir (fenêtre : `assets/village/mirror.webp`, 1449 × 2576, zones en % dans `heroMirror`) · `skills` : table des talents · `journal` : journal du héros · `gear` : râtelier d'armure · `builds` : râtelier des builds · `storage` : coffre · `trophies` : mur des trophées |
| Forge | `upgrade` : enclume · `craft` : établi · `shop` : étal · `recycle` : fonderie |
| Alchimiste | `recipes` : alambic |
| Atelier des Gemmes | `shop` : vitrine · `sockets` : établi de sertissage · `cut` : meule · `fuse` : creuset |
| Sanctuaire | `stones` : autel des âmes · `ritual` : cercle rituel · `blessings` : bassin |
| Refuge | `familiars` : enclos · `ritual` : autel d'éveil |
| Barnabé | `stall` : étal · `rare` : pièce rare |

Laisser de la place libre autour de chaque poste (le repère, une étiquette, s'y pose) et garder le bas de la scène calme : le tiroir du bas s'ouvre par-dessus.

## Sous-sol de la Maison (12.138.0, images du propriétaire en place depuis 12.143.0)
- Scène du sous-sol : `assets/village/interiors/cellar.webp` (1920 × 1080), entrée `cellar` du manifeste : zones `c1` à `c4` (les 4 coffres, de gauche à droite) et `trap` (l'escalier pour remonter, à gauche). Sans image : bannière et tuiles.
- Maison : `assets/village/interiors/house_stairs.webp` (remplace `house_trap.webp`) : arche du sous-sol dans le mur du fond (zone `cellar`), le lutrin a disparu : le Grimoire du héros (`journal`) est le livre ouvert sur la table, la Table des talents (`skills`) le reste de la table. La trappe du grenier secret est toujours au plafond (zone `attic` inchangée).

## À venir sur la carte du Village
- Habitants qu'on touche (forgeronne, alchimiste, Barnabé…) : `npc/<bâtiment>.webp`, 768 × 1152, en pied, transparent.
- Entrée du Donjon et tour du Raid : calques 1080 × 1920 posés comme les bâtiments (`assets/village/layers/`).

## Ambiances sonores (12.60.0)
Dossier `assets/amb/` : une liste de lecture pour tout le Village (12.60.3), une piste par morceau, nommée d'après son titre (`cradled-by-stone.mp3`, `beside-the-dying-embers.mp3`, `breath-of-the-hearth.mp3`, `seven-drops-of-nightshade.mp3`, `where-the-creatures-sleep.mp3`, `gilded-hall-of-stillness.mp3`, `beneath-the-high-banner.mp3`, `the-traders-exchange.mp3`, `altar-of-the-waning-sun.mp3`). Recette : morceau complet, silences de début et de fin retirés, −14 LUFS, stéréo 96 kb/s (≈ 2 Mo pour 3 min). Ajouter une piste : déposer le fichier et ajouter son nom à `LIST` dans `Amb` (`index.html`).

## Arène (`assets/arena/`, 12.100.0)
Runes `rune_<id>.webp`, faces `face_soin|fauchage|estoc|double.webp`, dés `die_<id>.webp`, Styles `style_<k>.webp`, Paliers `tier_<n>.webp`, médaille `feat.webp`, fonds `bg_title.webp` et `bg_win.webp`. Détail : `.claude/domaines/donjon.md`.
**Portes (12.195.0)** : `doors.webp` (1200 × 800, trois portes en tiers : Combat, Élite, Feu de camp ; chaque tiers se touche, `doorHtml`). **12.196.0 (faites par le propriétaire)** : les 11 Runes légendaires `rune_<id>.webp` (recadrées sur le cadre doré, 192 px), Feu de camp `camp.webp` (1200 × 800 : lit à gauche = Repos, enclume à droite = Affûter), Autel des Runes `altar.webp` (1200 × 800 : 3 socles en tiers, les Runes proposées posées dessus), défaite `bg_lose.webp` (720 × 1280). Faces spéciales (facultatif, aujourd'hui l'image de base + pastille) : `face_venin`, `face_vampire`, `face_soinbouclier`, `face_fauchetox`.

## Équipement (`assets/gear/`, 12.108.0)
Armes `w_<modèle>.webp`, armures et anneaux `g_<clé>.webp`, Gemmes `gem_<sorte>.webp`. Détail : `.claude/domaines/heros.md`.

## Puits des Runes (`assets/rf/`, 12.214.0, Runes en 12.221.0)
Figures `face_<élément>_<11|12|13>.webp` (64 × 85, pixelisées), dos `back.webp`, police `pixelify-sans-*.woff2`.
**Runes `runes/<id>.webp`** (192 × 192) : **les 106 sont faites**, depuis les images Gemini du propriétaire recadrées par `scripts/rf_runes.py` (sans filtre, les trop sombres éclaircies). Sujet de chaque Rune et marche à suivre pour une nouvelle : `.claude/rf-runes-art.md`. Une image remplacée : monter `RV` dans `rf-ui.js`.
**Parchemins et Grimoires `cons/<id>.webp` (28), Bons `bons/<id>.webp` (23), Tags `tags/<id>.webp` (17), Paquets `packs/<pc|pr|pp|pg>.webp` (4), Feu de camp `feu.webp`** (192 × 192, 12.228.0) : les 73 sont faites, depuis les images du propriétaire, par le même script (`--out`, `--fill`, `--keep`). Ids = ceux de `RF.CONS`, `RF.VOUCH`, `RF.TAGS`, `RF.PACKS`. Une forme par famille : parchemin ivoire, grimoire fermé, objet sur coussin violet, médaillon de bronze (montré rond par `.rf-tgi`), colis ficelé. Une image remplacée : monter `AV` dans `rf-ui.js` ; un id ajouté avant son image : `ANOART`. Le test `rf.test.js` exige une image par id et aucune en trop.

## Cartes gravées des boss (`assets/cartes/`, 12.292.0)
`c<0-11>.webp` (450 × 630, sans texte) et bannières `ban/bn-mb<n>.webp` : faites depuis `boss/bc<n>.webp` par le shader de `src/js/jeu-hebdo/cartes-boss.js`. Polices `fell-sc.woff2`, `fell-i.woff2` : IM Fell English, licence SIL OFL 1.1.

## Garde du Refuge, menu et nourriture (`assets/garde/`, `fam/food/`)
`scenes/{n,f,g,c,o}.webp` : le décor de chaque famille ; `refuge.webp` : la cour (783 × 783, images Gemini). `heros/<classe>.webp` : les dix héros approuvés le 29 déc. 2026 (hauteur 640, fond transparent). `lilita.woff2` : Lilita One, licence SIL OFL 1.1. `fam/food/*.webp` : les cinq nourritures. `emotes/*.webp` : six émotes de familiers (260 × 260, images Gemini). `maps/*.webp` : les six maps (756 × 1344) ; `marche/*.webp` : monstres découpés en membres (mesures dans `garde-map.js`) ; `heros/tete/*.webp` : têtes recadrées (256) ; `ui/*.webp` : coffre fermé et ouvert (même cadre, le bas est identique), icônes de dégâts, cadence, visée, Éclat et invocation (images Gemini du 30 déc. 2026, fond vert retiré) ; `metamorphous.woff2` : Metamorphous, licence SIL OFL 1.1.

## Garde du Refuge, boss (`assets/garde/boss/`, 30 déc. 2026)
Huit boss et le Reflet (`reflet`, `reflet-2` quand il est touché), dessins originaux générés avec Gemini, fond retiré, ≤ 360 px. Lus par `GardeMap.boss` et `GardeMap.foe`.
- Allure du 30 déc. 2026 (Gemini, approuvée par le propriétaire) : `assets/garde/plateau/<image>.webp` (40 familiers pour les cases, 240 × 240, pieds en bas), `assets/garde/heros/<classe>.webp` (700 × 760, même hauteur de corps) et `heros/tete/` (192), `assets/garde/maps/<map>.webp` (six maps redessinées, même tracé).
- Runes de la Garde : `assets/garde/runes/<espèce><1a|1b|5a|5b|10a|10b|15>.webp` (280 images, 128 × 128, Gemini, 30 déc. 2026). Style : un seul sujet, gros contour bleu nuit, fond bleu nuit avec une lueur de la couleur de la famille ; montrées dans un rond. `assets/rf/runes` ne sert plus qu'au Puits.
- Objets lancés et états des monstres de la Garde : `assets/garde/tirs/` (128 × 128, fond transparent), découpés des images de Runes (Gemini) avec rembg, 30 déc. 2026.
- Boutique de la Garde : `assets/garde/ui/boutique.webp` (étal) et `assets/garde/scenes/marche.webp` (marché de nuit), Gemini, 30 déc. 2026.
- États posés par les boss de la Garde : `assets/garde/etats/` (168 × 168, fond transparent : glace, cible, chaos, marteau, venin-rond, vent, bouclier), Gemini, 31 déc. 2026.
