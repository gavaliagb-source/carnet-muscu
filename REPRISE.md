# Runelift : fiche de reprise

Ce fichier sert à **continuer le projet avec une autre IA** (ChatGPT, par exemple) quand Claude n'a plus de crédits, puis à **revenir avec Claude** sans rien perdre.
Le journal des versions est écrit par `scripts/publier.js`.

---

## 1. Où sont les choses

| Quoi | Où |
|---|---|
| Code de l'appli (web) | dépôt GitHub `gavaliagb-source/carnet-muscu`, branche **main** |
| Appli en ligne | https://gavaliagb-source.github.io/carnet-muscu/ (GitHub Pages, se met à jour après un push sur main si tous les tests passent, environ 7 min) |
| Coquille Android (Capacitor) + montre Wear OS | même dépôt, branche **android** (le code natif est dans `native/`) |
| APK de test | GitHub → Releases → `android-test` (`runelift-test.apk` téléphone, `runelift-montre.apk` montre), recompilés à chaque push sur la branche android |
| Règles Firebase | `firestore.rules` (copie publique, à publier à la main dans la console Firebase) |
| Politique de confidentialité | `privacy.html` |
| Test des traductions | `tests/en-scan.js` |

**Fichiers principaux de la branche main**
- `src/` : toute l'appli, rangée par domaine (`index.html` est fabriqué par `scripts/build.js`).
- `exos.js` : la bibliothèque d'exercices. `exos-fr.json` et `exos-en.json` : les consignes.
- `sw.js` : le service worker (hors ligne, cache, notifications de repos).
- `version.json`, `changelog.json` : la version publiée.
- Dossiers d'images : `boss/`, `cls/` (classes), `comp/` (compagnons), `chest/`, `pot/`, `shop/`, `wp/` (armes), `frm/`, `ban/`, `emb/`, `rd/` (images d'exercices).

## 2. Règles du projet (à respecter par toutes les IA)

- Répondre **en français**.
- Penser à **des milliers d'utilisateurs** : Firebase reste sur le plan gratuit **Spark** (50 000 lectures par jour). Ne jamais activer la facturation. Éviter toute lecture en boucle.
- **Aucun émoji ni icône dessinée à la main dans l'interface.** Les émojis sont permis seulement dans les réactions et les provocations du chat.
- Ne jamais écrire « gratuit » comme promesse. Ne jamais écrire le nom d'un autre jeu vidéo dans l'interface.
- Personnages et créatures **100 % originaux**.
- Prompts d'images (Gemini) : fond uni sombre `#0f1114`, style autocollant de jeu mobile, contours nets. Le fond est retiré ensuite pour obtenir une image webp transparente.
- **Jamais de secrets** dans le dépôt ni dans une conversation : jetons GitHub ou Google, clé privée, clé de signature Android (keystore), courriel privé. Le courriel public est runelift.app@gmail.com.
- Tous les textes passent par `T('français', 'anglais')`. Une traduction mot à mot ne suffit pas : l'anglais doit être naturel, avec des contractions.

## 3. Code, publication, état

Tout est dans `CLAUDE.md` (court). Le code de l'appli est dans `src/`, rangé par domaine ; `index.html` est fabriqué. Journal des versions : `.claude/journal.md`.

## 6. Méthode automatique (recommandée) : Codex de ChatGPT

Codex est l'agent de programmation de ChatGPT. Il travaille directement dans le dépôt GitHub : rien à copier ni à coller.
1. Dans ChatGPT, ouvre **Codex** et connecte ton compte GitHub au dépôt `gavaliagb-source/carnet-muscu`.
2. Écris ta demande en français, comme tu le ferais avec Claude. Codex lit tout seul `AGENTS.md`, qui l'envoie vers cette fiche.
3. Codex propose ses changements sous forme de **demande de fusion** (pull request).
4. GitHub lance tout seul la **Vérification Runelift** (syntaxe et anglais). Un crochet vert veut dire que tu peux fusionner. Une croix rouge : demande à Codex de corriger.
5. Tu fusionnes (bouton « Merge »), même depuis ton téléphone. L'appli se met à jour en ligne environ 1 minute plus tard.

Garde-fou : si un changement est poussé directement sur main et casse la syntaxe, GitHub l'annule automatiquement.
