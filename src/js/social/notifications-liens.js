/* ===================== 12.300.2 : où mène chaque notification =====================
   Avant, un message gardait l'écran où le joueur se trouvait au moment où il arrivait : le toucher ouvrait n'importe quoi. Maintenant c'est le sujet du message qui décide (NTF_LINKS, la première ligne qui
   correspond gagne, français ou anglais), aussi pour les messages déjà reçus. Aucun sujet reconnu = le message est marqué lu et rien ne s'ouvre (pas de flèche).
   Un nouveau notice(…) sans ligne ici fait échouer tests/notifications-liens-browser.js : ajouter son sujet, ou null s'il n'y a rien à ouvrir. */
function vilTo(id) { return {view: 'vint', k: id}; }
function wallTo(k) { return {view: 'trophies', k}; }
const NTF_LINKS = [
  [/d’expédition au Refuge|its expedition at the Refuge/, {run: () => { const id = S.expe && lieuDe(S.expe.to); setRoot('village'); render(); Village.open(id || 'refuge'); hSync(); }}], /* avant « expédition » du raid, plus bas */
  [/^Modération|^Moderation/, {run: () => mdrOpen()}], [/par les joueurs$|reported by players$/, {run: () => brList()}],
  [/bug que tu as signalé|bug you reported|^Mise à jour|^Updating/, null], [/ par erreur : | by mistake: /, null],
  [/[Cc]onflit de synchronisation|Sync conflict|Sauvegarde impossible|Could not save|photos sauvegardées|saved photos limit|saved photos reached/, {view: 'settings'}],
  [/tes amis|your friends|maintenant ton ami|now your friend/, {view: 'friends'}],
  [/Barnabé t’a rendu|Barnaby gave you back|Barnabé t'offre|Barnaby gives you|l[’']ancien raid|[Oo]ld raid/, vilTo('barnabe')],
  [/Œuf parasite|Parasite egg/, {egg: 1}],
  [/Ta guilde a fini|Your guild finished/, {view: 'ranks', tab: 'gl'}],
  [/expédition|expedition|Boss de raid|Raid boss/i, {view: 'graid'}],
  [/guilde|guild|ravitaillement|supply chest/i, {view: 'gguild'}],
  [/[Qq]uête de jeu|[Gg]ame quest/, {view: 'gquests', tab: 'd'}],
  [/Passe de saison|Season pass/, {view: 'gquests'}], /* passe-saison.js */
  [/sont maintenant des trophées|are now trophies/, wallTo('tro')],
  [/record|Plateau|Plan de relance|Relaunch plan|Comeback plan/i, {view: 'st-rec'}],
  [/^Séance terminée|^Workout complete|^Bon retour|^Welcome back/, {view: 'history'}],
  [/^Rituel|^Ritual/, vilTo('sanctuary')], [/^Encens de la forge|^Forge incense/, vilTo('forge')],
  [/^Objectif de la semaine atteint|^Weekly goal reached/, vilTo('house')],
  [/double *!|twin!|Barnabé a retrouvé|Barnaby found/, {view: 'guild'}],
  [/Meilleur ami|Best friend|cœurs à lui donner|hearts to give|cœurs d’amitié|friendship hearts|rituel d’éveil|awakening ritual|forme dorée|golden form|^Doublon|^Duplicate|passe au niveau|reaches level|retour d’expédition|its expedition|familiers (?:passent|sont prêts|ont atteint)|familiars (?:reach|are ready|have reached)/, vilTo('refuge')],
  [/Coffre plein|Chest full| a trouvé une | found a |Gemme trouvée|Gem found|cases dans ton Coffre|slots in your Chest|potion/i, vilTo('house')],
  [/Ta classe évolue|Your class evolves|Tes attributs|Your attributes/, {view: 'ghero'}], [/titre|title|Histoire|Story|Chapitre|Chapter/i, {view: 'profile'}],
  [/ : niveau \d|: level \d/, {view: 'village'}]];
function notifByText(txt) { const r = NTF_LINKS.find(([re]) => re.test(String(txt || ''))); return r ? r[1] || {none: 1} : null; }
function notifDestination(n) {
  const key = n.key || '';
  if (n.type === 'sh') return {view: 'friends'};
  if (n.type === 'req' || n.type === 'acc') return {view: 'friends', target: 'requests'};
  if (n.type === 'reward' && !key.startsWith('raid-tiers:')) { const [, kind, id] = key.split(':'); return RW_KINDS.includes(kind) ? {view: 'trophies', k: 'coll', arm: kind, item: id} : {view: 'profile'}; }
  const challenge = notifChallengeId(n);
  if (challenge || ['ch', 'cha', 'chn', 'chx', 'gg', 'chl'].includes(n.type)) return {view: 'friends', target: 'challenge', id: challenge};
  if (['react', 'cmt'].includes(n.type)) return {view: 'history', target: 'workout', id: notifSid(n)};
  if (n.type === 'raidCombo') return {view: 'graid', target: 'combo'};
  if (['raidEvent', 'raid', 'raide', 'rah'].includes(n.type) || key.startsWith('raid-tiers:')) return {view: 'graid'};
  if (n.type === 'moon') return {view: 'guild'}; /* Aventure : la Lune et les coffres à ouvrir */
  if (n.type === 'league') return {view: 'ranks', tab: 'lg'};
  if (n.type === 'dungeon') return {view: 'gquests', tab: 'w'};
  if (n.type === 'pt') return n.k !== 'c' ? {view: 'mycoach'} : n.uid && ptP() ? {view: 'client', u: n.uid} : {view: 'clients'};
  if (n.type === 'gi') return {view: 'guild', target: 'invite'};
  if (n.type === 'egg') return key.startsWith('glb:') ? {view: 'ranks', tab: 'gl'} : key.startsWith('par:') ? vilTo('refuge') : key.startsWith('rob:') ? {none: 1} : {egg: 1};
  if (n.type === 'cheer' || n.type === 'ty') return {view: 'friends'};
  return notifByText(n.txt) || {none: 1};
}
/* Un écran du jeu s'ouvre par-dessus la carte du Village, les autres par-dessus le Profil : la flèche ← ramène à un endroit logique */
function notifShow(d) {
  if (d.run) { d.run(); return; }
  if (d.egg) { if (S.egg) eggInfo(); else { setRoot('village'); render(); } return; }
  if (d.view === 'profile' || d.view === 'village') { setRoot(d.view); render(); window.scrollTo(0, 0); hSync(); return; }
  if (d.view === 'guild') { setRoot('guild'); render(); window.scrollTo(0, 0); hSync(); return; }
  if (d.view === 'vint') { setRoot('village'); render(); Village.open(d.k); hSync(); return; }
  if (d.view === 'gquests' && d.tab) S.settings.qTab = d.tab;
  if (d.view === 'ranks' && d.tab) S.settings.rkTab = d.tab;
  if (d.arm) armTab = d.arm;
  setRoot(GM_SKIN.includes(d.view) ? 'village' : 'profile'); go(d.view, d.k ? {k: d.k} : d.u ? {u: d.u} : {});
  if (d.item && !focusNotifTarget(`#app .armit[data-id="${CSS.escape(d.item)}"]`)) focusNotifTarget('#app .armbody');
}
