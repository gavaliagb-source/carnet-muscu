/* Garde du Refuge : avec qui chaque familier va bien (31 déc. 2026, demande du propriétaire : « on a des unités, elles n'ont aucun rapport »).
   Montré dans la fiche, onglet Pouvoir. W : ce que le voisin apporte, en une ligne ; L : trois compagnons par familier.
   Un familier secret n'est jamais nommé ici. Tests : tests/garde.test.js. */
const GardeAmis = (() => {
  const W = {
    pegase: ['Le fait frapper plus fort', 'Makes it hit harder'], ecureuil: ['Le fait attaquer plus vite', 'Makes it attack faster'], axolotl: ['Monte son rang à coup sûr', 'Raises its rank for sure'],
    tortue: ['Paie tes invocations', 'Pays for your summons'], corbeau: ['Affaiblit sa cible', 'Weakens its target'], rhino: ['Change de place avec lui', 'Swaps places with it'],
    sanglier: ['Mange celui de trop', 'Eats the extra one'], abeille: ['Retient les monstres', 'Holds monsters back'], phoque: ['Ralentit tout un paquet', 'Slows a whole pack'],
    ourson: ['Double ses prochains coups', 'Doubles its next hits'], hippocampe: ['Le fait attaquer aussitôt', 'Makes it attack at once'], souris: ['Fige tous les monstres', 'Freezes every monster'],
    araignee: ['Renvoie au départ', 'Sends monsters back'], chevre: ['Repousse les monstres', 'Pushes monsters back'], carpe: ['Repousse tout le monde', 'Pushes everyone back'],
    renard: ['Explose dans le paquet', 'Explodes in the pack'], ours: ['Grandit sans bouger', 'Grows by staying put'], salamandre: ['Fait fondre les boss', 'Melts bosses'], cygne: ['Un monstre de plus par rang', 'One more monster per rank'],
    lion: ['Écrase le plus costaud', 'Crushes the toughest one'], panda: ['Vise plusieurs monstres', 'Targets several monsters'], panthere: ['Les use au poison', 'Wears them down with poison'], herisson: ['Brûle ceux qui traînent', 'Burns the slow ones'],
    taupe: ['Piège ceux qui passent', 'Traps those who pass'], serpent: ['Explose après 6 coups', 'Explodes after 6 hits'], blaireau: ['Frappe fort un coup sur 5', 'One big hit in 5'], lapin: ['Résonne un coup sur 4', 'Booms one hit in 4'],
    grenouille: ['Frappe les plus loin', 'Hits the farthest ones'], boussole: ['Aime la variété', 'Loves variety']};
  const L = Object.fromEntries(`panda rhino axolotl corbeau|renard pegase axolotl rhino|axolotl renard cygne ours|lion axolotl tortue pegase|tortue renard axolotl cygne|panthere sanglier axolotl phoque|pegase renard ours salamandre
rhino panda renard boussole|sanglier tortue panthere pegase|ours pegase ecureuil corbeau|fantome panthere herisson souris|parasite axolotl tortue pegase|lutin cygne lion renard|globelin abeille phoque souris|herisson abeille phoque chevre
chauve rhino sanglier axolotl|araignee salamandre grenouille taupe|salamandre ecureuil corbeau souris|corbeau salamandre cygne serpent|souris renard herisson salamandre|grenouille araignee carpe phoque|lapin ecureuil phoque pegase
loutre pegase corbeau ourson|chevre herisson taupe renard|raton corbeau pegase axolotl|ecureuil salamandre serpent lapin|ourson lion cygne blaireau|phoque renard herisson taupe|roux corbeau pegase axolotl|serpent ecureuil hippocampe souris
abeille herisson renard taupe|blaireau ecureuil ourson corbeau|hippocampe lion cygne blaireau|cygne axolotl pegase corbeau|taupe abeille chevre phoque|dragon phoque pegase corbeau|carpe herisson grenouille abeille|boussole rhino pegase ecureuil
paon cygne lion ours|cameleon pegase ecureuil corbeau`.split(/[|\n]/).map(x => { const [k, ...v] = x.trim().split(' '); return [k, v]; }));
  return {W, L};
})();
if (typeof module !== 'undefined') module.exports = GardeAmis;
