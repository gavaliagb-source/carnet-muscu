type: correctif
fr: Guildes : le code d’invitation de ta guilde n’apparaît plus dans le classement des guildes, et une personne que tu as bloquée ne peut plus t’écrire dans le chat de ta guilde.
en: Guilds: your guild’s invite code no longer shows in the guild ranking, and someone you blocked can no longer write to you in your guild chat.
fr: Sauvegarde en ligne plus légère : seul ce qui a changé est envoyé. Pendant une séance, l’envoi se fait aux 5 minutes, ou tout de suite si un autre de tes appareils est ouvert.
en: Lighter online backup: only what changed is sent. During a workout it uploads every 5 minutes, or right away if another of your devices is open.
fr: Supprimer ton compte efface aussi tes partages par lien. Si le réseau coupe en chemin, ton compte est gardé pour que tu puisses réessayer.
en: Deleting your account now also erases your link shares. If the network drops midway, your account is kept so you can retry.
fr: Nouvel avertissement santé à lire une fois, et conditions d’utilisation et politique de confidentialité mises à jour.
en: New health notice to read once, and updated terms of use and privacy policy.
fr: Plan nutrition : pas de plan de perte de poids avant 18 ans ni quand le poids est déjà bas.
en: Nutrition plan: no weight-loss plan under 18 or when weight is already low.
journal: Audit externe du 25 déc. 2026, lot 1 côté appli : `gldPid` et `pid` (guild.js), blocage dans `gcMsgs`, `gldMemOf` filtré, fiche de membre réécrite seulement si elle change ; sauvegarde par morceaux (`cbSum`, `c.ps`, `accountBody` réordonné, `cbSlow`) ; `fbErr` ; `delAccount` complet ; `hlthNote` version 2 (`S.settings.hlth`, `S.settings.cgu`) ; `nFragile` ; `fsDaily` ; présence des appareils dans la carte `lv`. Android : `bgSync` envoie la liste de blocage (`bl`) et coupe les nouvelles dès la déconnexion, `raRm` vide le nom d'un membre bloqué (côté natif : branche `android`, voir `.claude/domaines/android.md`). Tests : `tests/audit-browser.js`, `tests/sauvegarde-morceaux-browser.js`.
