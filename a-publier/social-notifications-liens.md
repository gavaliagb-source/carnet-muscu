type: correctif
fr: Toucher une notification ouvre maintenant l'écran dont elle parle : un record ouvre tes records, une récompense ouvre l'Armurerie sur cet objet, un message du raid ouvre le raid.
fr: Les notifications qui n'ont rien à ouvrir n'affichent plus de flèche.
en: Tapping a notification now opens the screen it is about: a record opens your records, a reward opens the Armory on that item, a raid message opens the raid.
en: Notifications with nothing to open no longer show an arrow.
journal: Cause : chaque notice gardait l'écran ouvert à son arrivée (cur().v). notifications-liens.js décide selon la sorte et le texte (NTF_LINKS, fr et en), aussi pour les messages déjà reçus.
