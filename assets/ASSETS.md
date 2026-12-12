# Runelift : emplacements des images (Phase 6, Dark Fantasy)

Toutes les images sont en WebP, fond transparent sauf les scènes. Ajouter une image = déposer le fichier au bon chemin ; si une entrée de manifeste est demandée, l'ajouter aussi.

## Déjà en place
| Quoi | Chemin | Taille | Code |
|---|---|---|---|
| Héros en pied (20 × 3 teints) | `hero/<classe>-<m\|f>[-1\|-2\|-3].webp` | 768 × 1152 | `pclImg(…, full)`, `PCL_ART` (numéro de l'image sans suffixe) |
| Héros en buste | `hero/b/<même nom>.webp` | 512 × 512 | `pclImg` (recadré automatiquement depuis le corps entier) |
| Familiers (12 × 3 stades) | `fam/<p>-<1\|2\|3>.webp`, yeux fermés `…c.webp`, endormi `…s.webp` | 768 × 768 | `COMP[id].p`, `compPic` |
| Œufs | `fam/<p>-oeuf.webp`, Œuf mystérieux `fam/oeuf.webp` | 768 × 768 | `compEgg` |
| Village (carte) | `assets/village/layers/…` | 1080 × 1920 | `village.js` (`THEMES`, `MAN`) |
| Scènes des 8 intérieurs (Monument, Maison, Forge, Alchimiste, Gemmes, Sanctuaire, Refuge, Barnabé) | `assets/village/interiors/<bâtiment>.webp` | 1920 × 1080 (16:9) | `manifest.json` : `ar`, `pos`, `zone`, `glow` |
| Grimoire : 3 pages | `assets/grimoire/page_attr|page_class|page_combat.webp` | 1080 × 1920 (9:16) | `grimoire.js` (`Grimoire.M` : positions en %) |
| Grimoire : jetons et signet | `assets/grimoire/node_locked|node_open|node_on.webp`, `ribbon.webp` | 256², 160 × 480 | `grimoire.js` |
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

## À venir sur la carte du Village
- Habitants qu'on touche (forgeronne, alchimiste, Barnabé…) : `npc/<bâtiment>.webp`, 768 × 1152, en pied, transparent.
- Entrée du Donjon et tour du Raid : calques 1080 × 1920 posés comme les bâtiments (`assets/village/layers/`).

## Ambiances sonores (12.60.0)
Dossier `assets/amb/`, MP3 de 128 kb/s, boucle de 1 à 3 min : les 9 pistes sont en place (12.60.1) : `village` Cradled by Stone, `house` Beside the Dying Embers, `forge` Breath of the Hearth, `alchemy` Seven Drops of Nightshade, `runes` Altar of the Waning Sun, `sanctuary` Gilded Hall of Stillness, `refuge` Where the Creatures Sleep, `monument` Beneath the High Banner, `barnabe` The Trader's Exchange. Depuis 12.60.2 : boucles de 90 s sans couture (fondu croisé de 6 s fin → début), −14 LUFS, 96 kb/s. Une nouvelle piste suit la même recette. Un fichier absent garde la boucle du Village.
